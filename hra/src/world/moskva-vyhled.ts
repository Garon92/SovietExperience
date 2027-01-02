// POZOR, PROZRAZUJE: Moskva. Co je vidět z patra věže: město hluboko dole, mraky a ostatní věže.
// Kamera je bez perspektivy, výšku proto dělá zmenšené město hluboko pod podlahou, mlha nad ním a posun při chůzi.
// Díváme se na opačnou stranu, než kam vede hlavní vchod, tak leží celá čtvrť před námi a ne za okrajem obrazu.
import * as THREE from 'three';
import { rng, clamp, lerp } from '../core/rng';
import type { Estate } from './estate';
import { GB, GO } from '../render/geo';
import { wmat, WU } from '../render/materials';
import { auticko, BARVY_AUT, jehlican, Kvartal, kvartal, listnac, Okenko, postavKvartal } from './mesto-dole';
import { modelVeze, Okno3, plastVeze, skloLucerny, VEZ_D, VEZ_H, VEZ_L } from './moskva-vez';
import { CTVRTI_M } from '../data/moskva';
type V3 = [number, number, number];
type C3 = [number, number, number];
/** sklon kamery: kolik z hloubky a kolik z výšky je v obraze vidět */
/** sklon pohledu: o kolik výš se vidí na metr do dálky */
const SKLON = 0.92,
  SIN = SKLON / Math.hypot(1, SKLON, 1),
  COS = Math.sqrt(1 - SIN * SIN);
/** Kde věže opravdu stojí: kilometry na východ a na jih od středu. */
export const MAPA_VEZI: [number, number][] = [
  [2.7, -2.1],
  [1.6, -1.2],
  [1.7, 1.5],
  [-2, -1.3],
  [-3.4, 0.3],
  [-3.6, 4.6],
  [-1.5, 0.9]
];
/** Vysílač na severu. */
export const MAPA_OSTANKINO: [number, number] = [0.2, -6.2];
const REKA: [number, number][] = [
  [-8, -2.6],
  [-5.4, -1.6],
  [-4.2, 0.2],
  [-2.8, 0.9],
  [-3, 2.4],
  [-4.4, 3.4],
  [-3.4, 5.4],
  [-1.6, 4],
  [-1, 2],
  [-0.2, 0.7],
  [0.9, 0.9],
  [1.4, 2],
  [2.4, 3.4],
  [4.6, 4.4],
  [8, 7]
];
const c3 = (c: string | number, k = 1): C3 => {
  const q = new THREE.Color(c as any);
  return [q.r * k, q.g * k, q.b * k];
};
/** Rozsvícená okna: plošky s barvou a vzdáleností od věže. */
class Plat {
  p: number[] = [];
  c: number[] = [];
  m: number[] = [];
  q(a: V3, b: V3, c: V3, d: V3, col: C3, m: number) {
    for (const v of [a, b, c, a, c, d]) {
      this.p.push(...v);
      this.c.push(...col);
      this.m.push(m);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('m', new THREE.Float32BufferAttribute(this.m, 1));
    return g;
  }
}
export const kourTex = (() => {
  let t: THREE.Texture;
  return () => {
    if (t) return t;
    const n = 128,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d')!,
      r = rng(77);
    for (let i = 0; i < 26; i++) {
      const a = r.f(n * 0.24, n * 0.76),
        b = r.f(n * 0.36, n * 0.64),
        q = r.f(12, 32),
        g = x.createRadialGradient(a, b, 0, a, b, q);
      g.addColorStop(0, 'rgba(255,255,255,.2)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, n, n);
    }
    return (t = new THREE.CanvasTexture(c));
  };
})();
export const zareTex = (() => {
  let t: THREE.Texture;
  return () => {
    if (t) return t;
    const n = 128,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d')!,
      g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(255,255,255,.7)');
    g.addColorStop(0.4, 'rgba(255,255,255,.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, n, n);
    return (t = new THREE.CanvasTexture(c));
  };
})();
/** Kužel majáku: dva protilehlé světelné klíny ve vodorovné rovině, do ztracena. */
/** Rozsvícené sklo lucerny: totéž zvenku i na střeše. */
export function skloMajaku(c: number, barva: number): THREE.Mesh {
  const [r, h] = skloLucerny(c);
  return new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(barva).lerp(new THREE.Color(0xfff2d0), 0.55) })
  );
}
export function kuzelMajaku(R: number, barva: number, sila = 0.5): THREE.Mesh {
  const P: number[] = [],
    A: number[] = [],
    n = 10;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.075, 0.075, i / n),
        b = lerp(-0.075, 0.075, (i + 1) / n),
        k = (q: number) => Math.cos((q / 0.075) * Math.PI * 0.5);
      for (const [q, r] of [
        [a, 0.6],
        [a, R],
        [b, R],
        [a, 0.6],
        [b, R],
        [b, 0.6]
      ]) {
        P.push(Math.cos(q) * r * s, 0, Math.sin(q) * r * s);
        A.push(r < 1 ? k(q) : 0);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('a', new THREE.Float32BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(barva) }, k: { value: sila } },
    vertexShader: `attribute float a; varying float A; void main(){ A=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 c; uniform float k; varying float A; void main(){ gl_FragColor=vec4(c*A*A*k,1.); }`
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  return o;
}
export interface VyhledO {
  c: number;
  f: number;
  /** kde v místnosti je osa věže a jak vysoko je podlaha */ x: number;
  z: number;
  y: number;
  E: Estate;
  /** domy čtvrti, jak stojí v ulicích */ domy: Skorapka3[];
  /** políčko věže ve městě */ vx: number;
  vz: number;
  maj: Record<number, number>;
  vysila: boolean;
  /** díváš se z mostu nad řekou, ne z věže */ most?: boolean;
}
/** Mlha nad městem: u země hustá a potrhaná, s dálkou přibývá. Vrací 0–1 pro bod ve světě. */
const MLHA = `uniform vec4 uVyh; uniform vec3 uMlha; uniform float uSila;
  float mlhaD(vec3 w){ float hl=clamp((uVyh.z-w.y)/uVyh.w,0.,1.2), dal=-dot(w.xz-uVyh.xy,vec2(.7071));
    float n=texture2D(uNoise,w.xz*.0105+vec2(uTime*.0016,uTime*.0007)).r*.62+texture2D(uNoise,w.xz*.031-vec2(uTime*.0021,0.)).g*.38;
    float dole=smoothstep(.42+n*.55,1.32,hl), vzadu=1.-exp(-max(0.,dal+2.)/62.);
    return 1.-(1.-clamp(dole*1.1,0.,.72)*uSila)*(1.-vzadu*(.35+.45*uSila)*smoothstep(.1,.8,hl)); }`;
/** Dům ve městě, jak ho už má postavený ulice: tvar a okna se jen půjčují. */
export interface Skorapka3 {
  b: { x: number; z: number; L: number; D: number; dir: number; vez?: number };
  mesh: THREE.Mesh;
  wins: { x: number; y: number; z: number; n: 0 | 1; w: number; h: number }[];
}
/** Půl šířky řeky pod mostem. */
const POD_MOSTEM = 13;
export class Vyhled {
  root = new THREE.Group();
  /** jak velké je město dole a jak hluboko */ s: number;
  h: number;
  private mesto = new THREE.Group();
  private u = {
    uNoise: WU.uNoise,
    uTime: WU.uTime,
    uVyh: { value: new THREE.Vector4() },
    uMlha: { value: new THREE.Color(0, 0, 0) },
    uSila: { value: 1 },
    uDen: { value: 0 },
    noc: { value: 1 },
    R: { value: -1 }
  };
  private mraky: { o: THREE.Sprite; x: number; z: number; v: number; h: number }[] = [];
  private kuzely: { o: THREE.Mesh; v: number; f: number }[] = [];
  /** tvary vypůjčené z ulice: ty se s výhledem neuklízejí */ private cizi = new Set<THREE.BufferGeometry>();
  private t = 0;
  /** jak se teď věž kýve: hra podle toho pohupuje lampami */ hou = 0;
  constructor(public o: VyhledO) {
    const k = clamp(o.f / 9, 0, 1);
    this.s = lerp(0.6, 0.17, Math.pow(k, 0.62));
    this.h = lerp(9, 21, Math.pow(k, 0.8));
    this.root.add(this.mesto);
    this.mesto.scale.setScalar(this.s);
    this.root.position.set(o.x, o.y, o.z);
    this.u.uVyh.value.set(o.x, o.z, o.y, this.h);
    this.postav();
    if (o.most) this.reka();
    else this.stena();
    this.mlhy();
  }
  /** Místo ve městě → místo ve výhledu v metrech města. Otočené o půl kruhu. */
  private kam(x: number, z: number): [number, number] {
    return [-(x - this.o.vx), -(z - this.o.vz)];
  }
  /** Může být kruh o poloměru `R` metrů města vůbec v záběru? Co nemůže, to se nestaví. */
  private videt(X: number, Z: number, R: number) {
    // pod mostem teče řeka: domy začínají až na nábřeží
    if (this.o.most && Math.abs(X * this.s) < POD_MOSTEM + 3) return false;
    const s = this.s,
      sx = (X - Z) * 0.7071 * s,
      sy = -(X + Z) * 0.7071 * s * SIN - this.h * COS;
    return Math.abs(sx) < 46 + R * s && sy > -34 - R * s && sy < 36 + R * s * 1.4;
  }
  /**
   * Jak vysoký smí být dům ve výhledu, aby nezakryl podlahu, po které hráč chodí. Zakrýt ji může jen ten, který stojí před věží;
   * čím je dál, tím výš smí.
   */
  strop(x: number, z: number, w: number, d: number): number {
    const s = this.s,
      a = VEZ_L / 2 + 1,
      b = VEZ_D / 2 + 1,
      t = Math.max((x - w / 2) * s - a, (z - d / 2) * s - b, 0);
    if ((x + w / 2) * s - t < -a || (z + d / 2) * s - t < -b) return Infinity;
    return (this.h + t * SKLON - 0.7) / s;
  }
  private latka(snow: number, o: { double?: boolean } = {}) {
    return wmat({
      snow,
      double: o.double,
      key: 'vyhled',
      uni: { uVyh: this.u.uVyh, uMlha: this.u.uMlha, uSila: this.u.uSila, uDen: this.u.uDen },
      decl: 'uniform float uDen;' + MLHA,
      // světlo pokoje je měkké ze všech stran: zdem se přidá tvar, ať město nesplyne
      zaver: 'outgoingLight*=vWn.y>.5?1.:mix(.92,abs(vWn.x)>.5?.52:.78,uDen); outgoingLight=mix(outgoingLight,uMlha,mlhaD(vWp));'
    });
  }
  private postav() {
    const { E, c, maj } = this.o,
      r = rng(E.seed ^ 0x77a1),
      W = new Plat(),
      dum = new GB(E.seed ^ 3),
      zem = new GB(5),
      cesty = new GB(7),
      snih = clamp(E.biome.snow, 0, 1),
      zima = snih > 0.4,
      { vx, vz } = this.o,
      km = 78,
      // ostatní věže ve směru, kde opravdu stojí
      veze = MAPA_VEZI.map(([a, b], i) => {
        const dx = (a - MAPA_VEZI[c][0]) * km,
          dz = (b - MAPA_VEZI[c][1]) * km,
          d = Math.hypot(dx, dz) || 1,
          D = clamp(d, 205, 420);
        return { i, x: -(dx / d) * D, z: -(dz / d) * D };
      }).filter(q => q.i !== c),
      sviti = (x: number, z: number) => veze.some(v => maj[v.i] && Math.hypot(v.x - x, v.z - z) < 95),
      /** pod patou vlastní věže nic nestojí */ px = (VEZ_L / 2 + 1.5) / this.s,
      pz = (VEZ_D / 2 + 1.5) / this.s,
      podVezi = (x: number, z: number, w: number, d: number) => Math.abs(x) < px + w / 2 && Math.abs(z) < pz + d / 2,
      /** rozsvícené okno: hned, nebo až k němu doběhne světlo z majáku */ okno = (q: Okenko, sv: number, stale: number) => {
        const hned = r.ch(stale);
        if (!hned && !r.ch(sv)) return;
        const [x, y, z, w, h, bok] = q,
          a = w / 2,
          b = h / 2,
          e = 0.22,
          t = r(),
          C = t < 0.7 ? c3('#ffb45a') : t < 0.88 ? c3('#ffd9a0') : c3('#8fc0ff', 0.8),
          m = hned ? -1 : Math.hypot(x, z);
        if (bok) W.q([x + e, y - b, z + a], [x + e, y - b, z - a], [x + e, y + b, z - a], [x + e, y + b, z + a], C, m);
        else W.q([x - a, y - b, z + e], [x + a, y - b, z + e], [x + a, y + b, z + e], [x - a, y + b, z + e], C, m);
      },
      pas = (g: GB, x0: number, z0: number, x1: number, z1: number, col: string, y: number, o: GO = {}) =>
        g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, { j: 0, ...o }),
      /** odhrnutý sníh: hřeben, který se na koncích ztrácí */ zavej = (x: number, z: number, L: number, w: number, h: number, sv: boolean) =>
        zem.at(
          x,
          0,
          z,
          g => {
            const t = Math.min(2, L * 0.3),
              C = '#c9d2da';
            g.quad([0, 0, w / 2], [L, 0, w / 2], [L - t, h, 0], [t, h, 0], C, { j: 0.02 });
            g.quad([L, 0, -w / 2], [0, 0, -w / 2], [t, h, 0], [L - t, h, 0], C, { j: 0.02 });
            g.tri([L, 0, w / 2], [L, 0, -w / 2], [L - t, h, 0], C);
            g.tri([0, 0, -w / 2], [0, 0, w / 2], [t, h, 0], C);
          },
          sv ? -Math.PI / 2 : 0
        ),
      silnice = (x0: number, z0: number, x1: number, z1: number) => {
        const sv = x1 - x0 < z1 - z0;
        pas(cesty, x0, z0, x1, z1, '#4a4c4c', 0.16);
        // vyjeté koleje a odhrnutý sníh u krajnic
        if (sv) for (const q of [-1, 1]) pas(cesty, (x0 + x1) / 2 + q * 1.5 - 0.5, z0, (x0 + x1) / 2 + q * 1.5 + 0.5, z1, '#34363a', 0.2);
        else for (const q of [-1, 1]) pas(cesty, x0, (z0 + z1) / 2 + q * 1.5 - 0.5, x1, (z0 + z1) / 2 + q * 1.5 + 0.5, '#34363a', 0.2);
        if (zima)
          for (const q of [-1, 1])
            for (let a = (sv ? z0 : x0) + 5, b = (sv ? z1 : x1) - 5; a < b;) {
              const L = Math.min(b - a, r.f(5, 16)),
                k = (sv ? (q < 0 ? x0 : x1) : q < 0 ? z0 : z1) + q * 0.6;
              if (r.ch(0.72)) zavej(sv ? k : a, sv ? a : k, L, r.f(0.9, 1.7), r.f(0.3, 0.7), sv);
              a += L + r.f(1, 6);
            }
      };
    pas(zem, -720, -720, 720, 720, zima ? '#7c7a70' : '#5d5f45', 0);
    /** obsazená místa: vlastní čtvrť podle skutečné mapy */
    const [qx1, qz1] = this.kam(0, 0),
      [qx0, qz0] = this.kam(E.w, E.h),
      stromy: [number, number, number, 0 | 1][] = [],
      auta: Kvartal['auta'] = [];
    // ——— vlastní čtvrť: tytéž domy jako v ulicích ———
    for (const [x0, z0, x1, z1] of E.voda || []) {
      const [a, b] = this.kam(x1, z1),
        [d, e] = this.kam(x0, z0);
      pas(E.led ? zem : cesty, a, b, d, e, E.led ? '#8fa6b6' : '#1d2f3c', 0.1);
    }
    for (const [x0, z0, x1, z1] of E.roads) {
      const [a, b] = this.kam(x1, z1),
        [d, e] = this.kam(x0, z0);
      silnice(a, b, d, e);
    }
    const kolej = (a: number, b: number, d: number, e: number) => {
      pas(cesty, a, b, d, e, '#4b443c', 0.14);
      const sv = d - a < e - b;
      for (const q of [0.3, 0.7])
        sv
          ? cesty.at(lerp(a, d, q), 0.14, (b + e) / 2, g => g.box(0.22, 0.2, e - b, '#8d8a84', { j: 0 }))
          : cesty.at((a + d) / 2, 0.14, lerp(b, e, q), g => g.box(d - a, 0.2, 0.22, '#8d8a84', { j: 0 }));
    };
    for (const [x0, z0, x1, z1] of E.koleje || []) {
      const [a, b] = this.kam(Math.max(x0, x1) + 1.4, Math.max(z0, z1) + 1.4),
        [d, e] = this.kam(Math.min(x0, x1) - 1.4, Math.min(z0, z1) - 1.4);
      kolej(a, b, d, e);
    }
    const domy = this.latka(snih * 0.95);
    for (const { b, mesh, wins } of this.o.domy) {
      if (b.vez != null) continue;
      const w = b.dir ? b.D : b.L,
        d = b.dir ? b.L : b.D,
        [X, Z] = this.kam(b.x + w, b.z + d);
      if (podVezi(X + w / 2, Z + d / 2, w, d) || !this.videt(X + w / 2, Z + d / 2, 40)) continue;
      const m = new THREE.Mesh(mesh.geometry, domy);
      this.cizi.add(mesh.geometry);
      // vyšší dům před věží se zanoří: spodní patra zmizí pod zemí a střecha zůstane pod podlahou
      mesh.geometry.boundingBox || mesh.geometry.computeBoundingBox();
      const dolu = Math.max(0, mesh.geometry.boundingBox!.max.y - this.strop(X + w / 2, Z + d / 2, w, d));
      m.position.set(X, -dolu, b.dir ? Z + b.L : Z);
      if (b.dir) m.rotation.y = Math.PI / 2;
      m.castShadow = m.receiveShadow = true;
      this.mesto.add(m);
      const px = X - b.x,
        pz = Z - b.z;
      for (const q of wins) if (q.y - q.h / 2 > dolu) okno([q.x + px, q.y - dolu, q.z + pz, q.w, q.h, q.n], maj[c] ? 0 : 0.42, maj[c] ? 0.42 : 0.012);
    }
    for (const p of E.props) {
      if (p.off) continue;
      const [x, z] = this.kam(p.x, p.z);
      if (podVezi(x, z, 2, 2)) continue;
      if (/^(borovice|smrk|briza|topol)$/.test(p.k)) stromy.push([x, z, p.s ?? 1.1, /^(borovice|smrk)$/.test(p.k) ? 1 : 0]);
      else if (/^(zigulik|vrak|uaz|volha|zavej_auto)$/.test(p.k)) auta.push([x, z, p.ry, p.seed % BARVY_AUT.length, 0]);
      else if (/^(autobus|trolejbus|tramvaj)$/.test(p.k)) auta.push([x, z, p.ry, p.seed % BARVY_AUT.length, 1]);
      else if (p.k === 'lampa_ulice') {
        dum.at(x, 0, z, g => g.box(0.18, 6.4, 0.18, '#3a3d40'));
        const e = 0.75,
          C = c3(CTVRTI_M[c].svetlo, 1.6);
        W.q([x - e, 6.5, z + e], [x + e, 6.5, z + e], [x + e, 6.5, z - e], [x - e, 6.5, z - e], C, maj[c] ? -1 : Math.hypot(x, z));
      }
    }
    // ——— řeka přes celé město ———
    const reka: [number, number, number, number][] = [];
    for (let i = 0; i < REKA.length - 1; i++) {
      const P = (q: [number, number]): [number, number] => [-(q[0] - MAPA_VEZI[c][0]) * km, -(q[1] - MAPA_VEZI[c][1]) * km],
        [ax, az] = P(REKA[i]),
        [bx, bz] = P(REKA[i + 1]),
        n = 8,
        L = Math.hypot(bx - ax, bz - az) || 1,
        nx = (-(bz - az) / L) * 12,
        nz = ((bx - ax) / L) * 12;
      for (let k = 0; k < n; k++) {
        const x0 = lerp(ax, bx, k / n),
          z0 = lerp(az, bz, k / n),
          x1 = lerp(ax, bx, (k + 1.05) / n),
          z1 = lerp(az, bz, (k + 1.05) / n);
        // vlastní čtvrť už řeku má nakreslenou podle mapy
        if (x0 > qx0 - 20 && x0 < qx1 + 20 && z0 > qz0 - 20 && z0 < qz1 + 20) continue;
        reka.push([x0, z0, x1, z1]);
        const pruh = (q: number, y: number, col: string) => {
          const A: V3[] = [
            [x0 - nx * q, y, z0 - nz * q],
            [x0 + nx * q, y, z0 + nz * q],
            [x1 + nx * q, y, z1 + nz * q],
            [x1 - nx * q, y, z1 - nz * q]
          ];
          // směr toku je různý, tak se kreslí z obou stran
          cesty.quad(A[0], A[1], A[2], A[3], col, { j: 0 }).quad(A[3], A[2], A[1], A[0], col, { j: 0 });
        };
        pruh(1.2, 0.09, '#6f6d64');
        pruh(1, 0.12, E.led ? '#6d8798' : '#1b2d3a');
      }
    }
    const uReky = (x: number, z: number, o: number) => reka.some(([a, b, d, e]) => Math.hypot((a + d) / 2 - x, (b + e) / 2 - z) < 16 + o);
    // ——— město kolem dokola: bloky mezi ulicemi, dům vedle domu ———
    const BW = 74,
      BH = 62,
      ox = ((qx0 % BW) + BW) % BW,
      oz = ((qz0 % BH) + BH) % BH;
    for (let i = -10; i <= 10; i++)
      for (let j = -12; j <= 12; j++) {
        const x = i * BW + ox - BW,
          z = j * BH + oz - BH,
          cx = x + BW / 2,
          cz = z + BH / 2;
        if (!this.videt(cx, cz, 60)) continue;
        const uvnitr = cx > qx0 && cx < qx1 && cz > qz0 && cz < qz1;
        if (uvnitr) continue;
        const rr = rng((E.seed ^ (i * 7919 + j * 104729)) >>> 0),
          hl = i % 3 === 0 ? 6 : 3.6;
        silnice(x - hl, z + 4, x + hl, z + BH - 4);
        silnice(x - 4, z - 3.6, x + BW - 4, z + 3.6);
        if (veze.some(v => Math.hypot(v.x - cx, v.z - cz) < 50)) continue;
        // blok, který zasahuje do vlastní čtvrti, se o ni zkrátí
        let x0 = x + hl + 3,
          x1 = x + BW - 9,
          z0 = z + 7,
          z1 = z + BH - 7;
        if (x1 > qx0 && x0 < qx1 && z1 > qz0 && z0 < qz1) {
          if (cx < qx0) x1 = Math.min(x1, qx0 - 3);
          else if (cx > qx1) x0 = Math.max(x0, qx1 + 3);
          else if (cz < qz0) z1 = Math.min(z1, qz0 - 3);
          else z0 = Math.max(z0, qz1 + 3);
        }
        if (x1 - x0 < 14 || z1 - z0 < 14) continue;
        const K = kvartal(rr, x0, z0, x1, z1);
        K.domy = K.domy.filter(q => !podVezi(q.x, q.z, q.w, q.d) && !uReky(q.x, q.z, Math.max(q.w, q.d) / 2) && this.videt(q.x, q.z, 40));
        for (const q of K.domy)
          if (typeof q.co !== 'string') q.co.pater = Math.max(1, Math.min(q.co.pater, Math.floor((this.strop(q.x, q.z, q.w, q.d) - 1.5) / 2.8)));
        K.domy = K.domy.filter(q => this.strop(q.x, q.z, q.w, q.d) > (typeof q.co === 'string' ? 26 : 4.5));
        const sv = sviti(cx, cz);
        postavKvartal(dum, rr, K, q => okno(q, 0, sv ? 0.34 : 0.006));
        for (const q of K.stromy) if (!podVezi(q[0], q[1], 3, 3) && !uReky(q[0], q[1], 0)) stromy.push(q);
        for (const q of K.auta) if (!podVezi(q[0], q[1], 3, 3) && !uReky(q[0], q[1], 0)) auta.push(q);
        // auta, která zůstala stát v ulici
        for (let k = rr.int(1, 4); k--;) {
          const po = rr.ch(0.5),
            ax = po ? x + rr.pick([-1.8, 1.8]) : x + rr.f(6, BW - 10),
            az = po ? z + rr.f(6, BH - 6) : z + rr.pick([-1.7, 1.7]);
          if (!podVezi(ax, az, 5, 5) && !uReky(ax, az, 0))
            auta.push([ax, az, (po ? Math.PI / 2 : 0) + rr.f(-0.12, 0.12), rr.int(0, 5), rr.ch(0.14) ? 1 : 0]);
        }
      }
    // pár lidí u ohně: i zhaslé město není prázdné
    for (let i = 0; i < 9; i++) {
      const x = r.f(-190, 90),
        z = r.f(-190, 90),
        mx = vx - x,
        mz = vz - z;
      if (podVezi(x, z, 6, 6)) continue;
      if (E.lvl.in(Math.floor(mx), Math.floor(mz)) && !E.lvl.free(Math.floor(mx), Math.floor(mz))) continue;
      const e = 0.8;
      W.q([x - e, 1.2, z + e], [x + e, 1.2, z + e], [x + e, 1.2, z - e], [x - e, 1.2, z - e], c3('#ff8a3a', 1.3), -1);
      this.zar(x, 1.6, z, 1.2 / this.s + 5, '#ff8a3a', 0.36);
    }
    // ——— ostatní věže: opravdové, rozsvícené mají záři a kužel ———
    for (const v of veze) {
      if (!this.videt(v.x, v.z, 110)) continue;
      const hor = !!maj[v.i];
      dum.at(v.x - VEZ_L / 2, 0, v.z - VEZ_D / 2, g => {
        const O: Okno3[] = [];
        modelVeze(g, v.i, rng(v.i + 5), O);
        for (const [x, y, z, w, h, bok] of O) okno([x + v.x - VEZ_L / 2, y, z + v.z - VEZ_D / 2, w, h, bok as 0 | 1], 0, hor ? 0.45 : 0.004);
      });
      if (hor) {
        const y = VEZ_H * 0.84;
        this.zar(v.x, y, v.z, 5.5 / this.s, CTVRTI_M[v.i].svetlo, 0.95);
        this.zar(v.x, y, v.z, 1.4 / this.s, '#fff2d8', 1);
        const o = kuzelMajaku(34 / this.s, parseInt(CTVRTI_M[v.i].svetlo.slice(1), 16), 0.34);
        o.position.set(v.x, y, v.z);
        this.mesto.add(o);
        this.kuzely.push({ o, v: 0.32 + v.i * 0.03, f: v.i * 1.3 });
      }
    }
    // vysílač na severu: tenká jehla
    {
      const dx = (MAPA_OSTANKINO[0] - MAPA_VEZI[c][0]) * km,
        dz = (MAPA_OSTANKINO[1] - MAPA_VEZI[c][1]) * km,
        d = Math.hypot(dx, dz),
        x = -(dx / d) * 400,
        z = -(dz / d) * 400;
      if (this.videt(x, z, 210)) {
        dum.at(x, 0, z, g => {
          g.cyl(5.5, 15, 28, '#a3a8aa', { seg: 12 });
          g.at(0, 28, 0, g => g.cyl(3.4, 5.5, 62, '#a3a8aa', { seg: 12 }));
          g.at(0, 90, 0, g => g.cyl(7.5, 6.5, 11, '#6c757b', { seg: 14 }));
          g.at(0, 101, 0, g => g.cyl(2.2, 3.2, 50, '#a3a8aa', { seg: 10 }));
          for (let i = 0; i < 5; i++)
            g.at(0, 151 + i * 11, 0, g => g.cyl(0.8 - i * 0.12, 1 - i * 0.12, 11, i % 2 ? '#b8b2a6' : '#9a4436', { seg: 6 }));
        });
        if (this.o.vysila)
          for (const [y, q] of [
            [95, 3],
            [150, 2],
            [205, 3.4]
          ])
            this.zar(x, y, z, q / this.s, '#ff5a3a', 0.9);
      }
    }
    const pridej = (g: GB, m: THREE.Material, stin = true) => {
      const o = new THREE.Mesh(g.build(), m);
      o.castShadow = stin;
      o.receiveShadow = true;
      this.mesto.add(o);
    };
    pridej(zem, domy, false);
    pridej(cesty, this.latka(snih * 0.34), false);
    pridej(dum, domy);
    // stromy a auta jsou kopie několika předloh
    const porost = this.latka(snih * 0.7, { double: true }),
      kopie = (g: GB, m: THREE.Material, L: [number, number, number, number][]) => {
        const V = L.filter(q => this.videt(q[0], q[1], 14));
        if (!V.length) return;
        const im = new THREE.InstancedMesh(g.build(), m, V.length),
          M = new THREE.Matrix4(),
          Q = new THREE.Quaternion(),
          up = new THREE.Vector3(0, 1, 0),
          P = new THREE.Vector3(),
          S = new THREE.Vector3();
        V.forEach(([x, z, k, a], i) => im.setMatrixAt(i, M.compose(P.set(x, 0, z), Q.setFromAxisAngle(up, a), S.setScalar(k))));
        im.castShadow = im.receiveShadow = true;
        im.computeBoundingSphere();
        this.mesto.add(im);
      },
      predloha = (f: (g: GB) => void, s = 1) => {
        const g = new GB(s);
        f(g);
        return g;
      };
    kopie(
      predloha(jehlican),
      porost,
      stromy.filter(q => q[3]).map(q => [q[0], q[1], q[2], q[0] * 3])
    );
    for (const i of [0, 1])
      kopie(
        predloha(g => listnac(g, rng(3 + i), zima), i),
        porost,
        stromy.filter((q, k) => !q[3] && k % 2 === i).map(q => [q[0], q[1], q[2], q[0] * 3])
      );
    BARVY_AUT.forEach((b, i) => {
      for (const v of [0, 1])
        kopie(
          predloha(g => auticko(g, b, !!v)),
          domy,
          auta.filter(q => q[3] === i && q[4] === v).map(q => [q[0], q[1], 1, q[2]])
        );
    });
    const wm = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      // m: záporné = svítí pořád, jinak vzdálenost od věže v metrech města
      vertexShader: `attribute vec3 color; attribute float m; uniform float R,noc,uTime; varying vec3 C,P; void main(){ float d=m; P=(modelMatrix*vec4(position,1.)).xyz;
        float zap=smoothstep(R,R-14.,d); float bl=1.+2.4*smoothstep(R-60.,R-8.,d)*step(0.,d)*step(d,R); C=color*(m<0.?1.:zap*bl)*(.32+.68*noc)*(.93+.07*sin(uTime*2.+d*7.+position.x)); if(m>=0.&&zap<.01) gl_Position=vec4(2.,2.,2.,1.); else gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime; ${MLHA} varying vec3 C,P; void main(){ float F=mlhaD(P); gl_FragColor=vec4(C*3.4*(1.-F*.75)+uMlha*F,1.); }`
    });
    const b = new THREE.Mesh(W.geo(), wm);
    b.frustumCulled = false;
    this.mesto.add(b);
  }
  /** Záře kolem světla; `q` je průměr v metrech města. */
  private zar(x: number, y: number, z: number, q: number, barva: string, a: number) {
    const o = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: zareTex(),
        color: barva,
        transparent: true,
        opacity: a,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false
      })
    );
    o.position.set(x, y, z);
    o.scale.set(q, q, 1);
    this.mesto.add(o);
  }
  /** Řeka pod mostem: tmavá voda nebo led, kamenná nábřeží s lampami a dva pilíře, na kterých most stojí. */
  private reka() {
    const g = new GB(this.o.c * 31 + 7),
      led = !!this.o.E.led,
      y = -this.h,
      Z0 = -46,
      Z1 = 30,
      kv = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string) =>
        g.at((x0 + x1) / 2, y0, (z0 + z1) / 2, g => g.box(x1 - x0, y1 - y0, z1 - z0, c, { j: 0.05 }));
    for (let z = Z0; z < Z1; z += 4)
      for (let x = -POD_MOSTEM; x < POD_MOSTEM; x += 4)
        g.quad([x, y + 0.12, z + 4], [x + 4, y + 0.12, z + 4], [x + 4, y + 0.12, z], [x, y + 0.12, z], led ? '#8fa6b6' : '#1b2d38', {
          j: led ? 0.07 : 0.1
        });
    for (const s of [-1, 1]) {
      const a = s * POD_MOSTEM,
        b = s * (POD_MOSTEM + 2.4);
      kv(Math.min(a, b), y, Z0, Math.max(a, b), y + 0.8, Z1, '#5c5a54');
      for (let z = Z0 + 3; z < Z1; z += 9) {
        kv(s * (POD_MOSTEM + 0.6) - 0.05, y + 0.8, z - 0.05, s * (POD_MOSTEM + 0.6) + 0.05, y + 2.3, z + 0.05, '#34383a');
        if ((z + 90) % 2 < 1) g.at(s * (POD_MOSTEM + 0.6), y + 2.35, z, g => g.sph(0.16, '#ffbe6a', { e: 2.2, seg: 7 }));
      }
      // pilíř nese dva oblouky
      kv(s * 8 - 1.1, y - 1, -4.2, s * 8 + 1.1, -0.9, 1.2, '#4b4a46');
      kv(s * 8 - 1.7, y - 1, -5, s * 8 + 1.7, y + 1.5, 2, '#575650');
    }
    const m = new THREE.Mesh(g.build(), this.latka(clamp(this.o.E.biome.snow, 0, 1) * 0.4));
    m.receiveShadow = true;
    m.frustumCulled = false;
    this.root.add(m);
  }
  /** Stěna vlastní věže: padá rovně dolů a ztrácí se v mlze. */
  private stena() {
    const { c, f, maj } = this.o,
      g = new GB(c * 31 + f),
      O: Okno3[] = [],
      W = new Plat(),
      r = rng(c * 31 + f);
    plastVeze(g, c, this.h + 4, O);
    const m = new THREE.Mesh(g.build(), this.latka(clamp(this.o.E.biome.snow, 0, 1) * 0.5));
    m.receiveShadow = true;
    for (const [x, y, z, w, h, bok] of O) {
      if (!r.ch(maj[c] ? 0.42 : 0.05)) continue;
      const a = w / 2,
        b = h / 2,
        C = c3(r.ch(0.8) ? '#ffb45a' : '#ffd9a0');
      if (bok) W.q([x, y - b, z + a], [x, y - b, z - a], [x, y + b, z - a], [x, y + b, z + a], C, -1);
      else W.q([x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z], C, -1);
    }
    const w = new THREE.Mesh(
      W.geo(),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: `attribute vec3 color; uniform float noc; varying vec3 C,P; void main(){ P=(modelMatrix*vec4(position,1.)).xyz; C=color*(.32+.68*noc); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
        fragmentShader: `uniform sampler2D uNoise; uniform float uTime; ${MLHA} varying vec3 C,P; void main(){ float F=mlhaD(P); gl_FragColor=vec4(C*2.6*(1.-F*.75)+uMlha*F,1.); }`
      })
    );
    w.frustumCulled = false;
    this.root.add(m, w);
  }
  private mlhy() {
    const f = this.o.f;
    if (f < 3) return;
    const r = rng(f * 7 + this.o.c),
      n = 5 + f;
    for (let i = 0; i < n; i++) {
      const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: kourTex(), color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
      const q = r.f(9, 20);
      o.scale.set(q * 1.7, q * 0.62, 1);
      const h = -r.f(3.5, this.h * 0.8);
      this.mraky.push({ o, x: r.f(-30, 30), z: r.f(-34, 12), v: r.f(0.25, 0.8), h });
      this.root.add(o);
    }
  }
  /** Rozsvěcení: jak daleko od věže už světla doběhla. */
  vlna(R: number) {
    this.u.R.value = R;
  }
  /** cx, cz = kam se dívá kamera; noc 0–1; vítr 0–1. */
  tik(dt: number, cx: number, cz: number, noc: number, vitr: number, mlha: C3) {
    const { x, z, f } = this.o,
      k = 1 - this.s;
    this.t += dt;
    const t = this.t,
      a = (f / 9) * (0.1 + 0.42 * vitr);
    this.hou = Math.sin(t * 0.62) * a + Math.sin(t * 1.07 + 1) * a * 0.35;
    // město se při chůzi hýbe míň než podlaha, tím je hluboko
    this.mesto.position.set((cx - x) * k * 0.5 + this.hou, -this.h, (cz - z) * k * 0.5 - this.hou * 0.7);
    this.u.noc.value = noc;
    this.u.uDen.value = 1 - noc;
    this.u.uSila.value = lerp(0.3, 0.85, noc * noc);
    this.u.uMlha.value.setRGB(...mlha);
    for (const q of this.mraky) {
      q.x += dt * q.v * (0.6 + vitr * 3);
      if (q.x > 34) q.x = -34;
      q.o.position.set(q.x * 0.72 + (cx - x) * 0.6, q.h, q.z - q.x * 0.72 + (cz - z) * 0.6);
      const m = q.o.material;
      m.color.setRGB(mlha[0] * 1.9 + 0.02, mlha[1] * 1.9 + 0.024, mlha[2] * 1.9 + 0.03);
      m.opacity = 0.42 * (1 - Math.abs(q.x) / 36);
    }
    for (const q of this.kuzely) q.o.rotation.y = t * q.v + q.f;
  }
  dispose() {
    this.root.removeFromParent();
    this.root.traverse((o: any) => {
      if (!o.isSprite && !this.cizi.has(o.geometry)) o.geometry?.dispose();
      o.material?.dispose?.();
    });
  }
}

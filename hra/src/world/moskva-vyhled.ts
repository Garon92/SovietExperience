// POZOR, PROZRAZUJE: Moskva. Co je vidět z patra věže: město hluboko dole, mraky a ostatní věže.
// Kamera je bez perspektivy, výšku proto dělá zmenšené město pod podlahou, zužující se stěna věže a posun při chůzi.
// Díváme se na opačnou stranu, než kam vede hlavní vchod, tak leží celá čtvrť před námi a ne za okrajem obrazu.
import * as THREE from 'three';
import { rng, clamp, lerp } from '../core/rng';
import type { Estate } from './estate';
import { FH } from './panelak';
import { barvyVeze, kridlaVeze, obrysVeze, VEZ_D, VEZ_H, VEZ_L } from './moskva-vez';
import { CTVRTI_M } from '../data/moskva';
type V3 = [number, number, number];
type C3 = [number, number, number];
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
/** Plošky s barvou, mlhou a vzdáleností od věže. */
class Plat {
  p: number[] = [];
  c: number[] = [];
  m: number[] = [];
  q(a: V3, b: V3, c: V3, d: V3, col: C3, ma: number, mc = ma, k = 1) {
    for (const [v, m, j] of [
      [a, ma, k],
      [b, ma, k],
      [c, mc, 1],
      [a, ma, k],
      [c, mc, 1],
      [d, mc, 1]
    ] as [V3, number, number][]) {
      this.p.push(...v);
      this.c.push(col[0] * j, col[1] * j, col[2] * j);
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
  /** políčko věže ve městě */ vx: number;
  vz: number;
  maj: Record<number, number>;
  vysila: boolean;
  strecha: boolean;
}
export class Vyhled {
  root = new THREE.Group();
  /** jak velké je město dole a jak hluboko */ s: number;
  h: number;
  private mesto = new THREE.Group();
  private u = {
    svit: { value: new THREE.Color(1, 1, 1) },
    mlha: { value: new THREE.Color(0, 0, 0) },
    noc: { value: 1 },
    R: { value: -1 },
    t: { value: 0 }
  };
  private mraky: { o: THREE.Sprite; x: number; z: number; v: number; h: number }[] = [];
  private zare: THREE.Sprite[] = [];
  private kuzely: { o: THREE.Mesh; v: number; f: number }[] = [];
  private t = 0;
  /** jak se teď věž kýve: hra podle toho pohupuje lampami */ hou = 0;
  constructor(public o: VyhledO) {
    const k = clamp(o.f / 9, 0, 1);
    this.s = lerp(0.6, 0.17, Math.pow(k, 0.62));
    this.h = lerp(7, 15.5, Math.pow(k, 0.8));
    this.root.add(this.mesto);
    this.postav();
    this.stena();
    this.mlhy();
    this.root.position.set(o.x, o.y, o.z);
  }
  /** Místo ve městě → místo ve výhledu. Otočené o půl kruhu. */
  private kam(x: number, y: number, z: number): V3 {
    const s = this.s;
    return [-(x - this.o.vx) * s, y * s - this.h, -(z - this.o.vz) * s];
  }
  private postav() {
    const { E, c, maj } = this.o,
      r = rng(E.seed ^ 0x77a1),
      G = new Plat(),
      W = new Plat(),
      snih = clamp(E.biome.snow, 0, 1),
      zem = c3(snih > 0.4 ? '#76818e' : '#4c4e3c'),
      cesta = c3(snih > 0.4 ? '#454c56' : '#333433'),
      vx = this.o.vx,
      vz = this.o.vz,
      dal = (x: number, z: number) => Math.hypot(x - vx, z - vz),
      mlha = (x: number, z: number, y = 0) => clamp(1 - Math.exp(-Math.pow(dal(x, z) / 430, 1.5)) + 0.1 - y / 260, 0, 0.97),
      // rozsvícená čtvrť kolem cizí věže
      km = 78,
      veze = MAPA_VEZI.map(([a, b], i) => {
        const dx = (a - MAPA_VEZI[c][0]) * km,
          dz = (b - MAPA_VEZI[c][1]) * km,
          d = Math.hypot(dx, dz) || 1,
          D = clamp(d, 205, 420);
        return { i, x: vx + (dx / d) * D, z: vz + (dz / d) * D };
      }).filter(q => q.i !== c),
      sviti = (x: number, z: number) => veze.some(v => maj[v.i] && Math.hypot(v.x - x, v.z - z) < 95);
    // země po políčkách, ať se rovnoměrně ztrácí v mlze
    const B = 34,
      N = 20;
    for (let i = -N; i < N; i++)
      for (let j = -N; j < N; j++) {
        const x = vx + i * B,
          z = vz + j * B;
        if (Math.hypot(i, j) > N) continue;
        const q = r.f(0.86, 1.1),
          m = (a: number, b: number) => mlha(a, b);
        G.q(
          this.kam(x + B, 0, z),
          this.kam(x, 0, z),
          this.kam(x, 0, z + B),
          this.kam(x + B, 0, z + B),
          [zem[0] * q, zem[1] * q, zem[2] * q],
          m(x, z),
          m(x, z + B)
        );
      }
    const pruh = (x0: number, z0: number, x1: number, z1: number, col: C3, y = 0.4) => {
      const n = Math.max(1, Math.ceil(Math.max(x1 - x0, z1 - z0) / 60)),
        sv = x1 - x0 < z1 - z0;
      for (let i = 0; i < n; i++) {
        const a0 = sv ? x0 : lerp(x0, x1, i / n),
          a1 = sv ? x1 : lerp(x0, x1, (i + 1) / n),
          b0 = sv ? lerp(z0, z1, i / n) : z0,
          b1 = sv ? lerp(z0, z1, (i + 1) / n) : z1;
        G.q(this.kam(a1, y, b0), this.kam(a0, y, b0), this.kam(a0, y, b1), this.kam(a1, y, b1), col, mlha((a0 + a1) / 2, (b0 + b1) / 2));
      }
    };
    // řeka přes celé město
    const reka = c3('#1d2f3c'),
      led = c3('#a4b4c0');
    for (let i = 0; i < REKA.length - 1; i++) {
      const P = (q: [number, number]): [number, number] => [vx + (q[0] - MAPA_VEZI[c][0]) * km, vz + (q[1] - MAPA_VEZI[c][1]) * km],
        [ax, az] = P(REKA[i]),
        [bx, bz] = P(REKA[i + 1]),
        n = 6,
        L = Math.hypot(bx - ax, bz - az) || 1,
        nx = (-(bz - az) / L) * 11,
        nz = ((bx - ax) / L) * 11;
      for (let k = 0; k < n; k++) {
        const x0 = lerp(ax, bx, k / n),
          z0 = lerp(az, bz, k / n),
          x1 = lerp(ax, bx, (k + 1.05) / n),
          z1 = lerp(az, bz, (k + 1.05) / n);
        // vlastní čtvrť už řeku má nakreslenou podle mapy
        if (x0 > -20 && x0 < E.w + 20 && z0 > -20 && z0 < E.h + 20) continue;
        const col = E.led && r.ch(0.7) ? led : reka;
        G.q(
          this.kam(x0 - nx, 0.3, z0 - nz),
          this.kam(x0 + nx, 0.3, z0 + nz),
          this.kam(x1 + nx, 0.3, z1 + nz),
          this.kam(x1 - nx, 0.3, z1 - nz),
          col,
          mlha(x0, z0)
        );
        G.q(
          this.kam(x1 - nx, 0.3, z1 - nz),
          this.kam(x1 + nx, 0.3, z1 + nz),
          this.kam(x0 + nx, 0.3, z0 + nz),
          this.kam(x0 - nx, 0.3, z0 - nz),
          col,
          mlha(x0, z0)
        );
      }
    }
    for (const [x0, z0, x1, z1] of E.voda || []) pruh(x0, z0, x1, z1, E.led ? led : reka, 0.3);
    for (const [x0, z0, x1, z1] of E.roads) pruh(x0, z0, x1, z1, cesta);
    for (const [x0, z0, x1, z1] of E.koleje || [])
      pruh(Math.min(x0, x1) - 1.4, Math.min(z0, z1) - 1.4, Math.max(x0, x1) + 1.4, Math.max(z0, z1) + 1.4, c3('#2c2723'), 0.5);
    /** Dům jako kvádr: vidět je střecha a dvě stěny, na nich řady oken. `kdy` = v kolika metrech od věže se rozsvítí, −1 svítí pořád. */
    const dum = (
      x0: number,
      z0: number,
      x1: number,
      z1: number,
      h: number,
      col: C3,
      o: { sv: number; stale: number; y0?: number; strecha?: C3; okna?: boolean }
    ) => {
      const cx = (x0 + x1) / 2,
        cz = (z0 + z1) / 2,
        d = dal(cx, cz),
        m0 = mlha(cx, cz, o.y0 || 0),
        m1 = mlha(cx, cz, h),
        y0 = o.y0 || 0,
        K = (k: number): C3 => [col[0] * k, col[1] * k, col[2] * k],
        // po otočení jsou vidět severní a západní stěny
        a = this.kam(x1, y0, z0),
        b = this.kam(x0, y0, z0),
        e = this.kam(x0, y0, z1),
        dy = (h - y0) * this.s,
        up = (v: V3): V3 => [v[0], v[1] + dy, v[2]];
      G.q(a, b, up(b), up(a), K(0.78), m0, m1, 0.6);
      G.q(b, e, up(e), up(b), K(0.52), m0, m1, 0.6);
      const S = o.strecha || (snih > 0.4 ? c3('#b4c0cc') : K(0.9));
      G.q(up(a), up(b), up(e), up(this.kam(x1, y0, z1)), S, m1);
      // střecha zblízka: okraj, komíny a budka výtahu, ať to není holý kvádr
      if (d < 300 && h - y0 > 8 && x1 - x0 > 8 && z1 - z0 > 8) {
        const t = (i: number, y: number, k: number) =>
          G.q(
            this.kam(x1 - i, y, z0 + i),
            this.kam(x0 + i, y, z0 + i),
            this.kam(x0 + i, y, z1 - i),
            this.kam(x1 - i, y, z1 - i),
            [S[0] * k, S[1] * k, S[2] * k],
            m1
          );
        t(0.7, h + 0.1, 0.62);
        t(1.15, h + 0.16, r.f(0.86, 1.04));
        for (let i = r.int(1, 3); i--;) {
          const w = r.f(1.4, 3.4),
            bx = r.f(x0 + 1.5, x1 - 1.5 - w),
            bz = r.f(z0 + 1.5, z1 - 1.5 - w);
          dum(bx, bz, bx + w, bz + w * 0.8, h + r.f(1.4, 3), K(0.85), { sv: 0, stale: 0, y0: h, okna: false });
        }
      }
      if (o.okna === false) return;
      const rad = Math.max(1, Math.floor((h - y0) / FH));
      for (const bok of [0, 1]) {
        const L = bok ? z1 - z0 : x1 - x0,
          n = Math.max(1, Math.floor(L / 3.4)),
          P = (u: number, v: number, w: number): V3 =>
            bok ? this.kam(x0 - w, y0 + v, z0 + (z1 - z0) * u) : this.kam(x1 - (x1 - x0) * u, y0 + v, z0 - w);
        for (let f = 0; f < rad; f++) {
          const v = f * FH + 0.95;
          if (d < 260) G.q(P(0.03, v, 0.12), P(0.97, v, 0.12), P(0.97, v + 1.25, 0.12), P(0.03, v + 1.25, 0.12), K(0.2), m0, m1);
          for (let i = 0; i < n; i++) {
            const stale = r.ch(o.stale);
            if (!stale && !r.ch(o.sv)) continue;
            const u = (i + 0.5) / n,
              q = 0.36 / Math.max(1, n),
              t = r();
            W.q(
              P(u - q, v, 0.3),
              P(u + q, v, 0.3),
              P(u + q, v + 1.35, 0.3),
              P(u - q, v + 1.35, 0.3),
              t < 0.7 ? c3('#ffb45a', 1) : t < 0.88 ? c3('#ffd9a0', 1) : c3('#8fc0ff', 0.8),
              stale ? -1 - m0 : d + 1000 * Math.floor(m0 * 100)
            );
          }
        }
      }
    };
    /** Strom jako jehlan: tmavý a na jedné straně bílý. */
    const strom = (x: number, z: number) => {
      const q = r.f(1.3, 2.4),
        h = r.f(5, 10),
        m = mlha(x, z),
        S = this.kam(x, h, z),
        a = this.kam(x + q, 0.3, z - q),
        b = this.kam(x - q, 0.3, z - q),
        e = this.kam(x - q, 0.3, z + q);
      G.q(a, b, S, S, snih > 0.4 ? c3('#66727a') : c3('#4a5436'), m);
      G.q(b, e, S, S, c3('#252d2a'), m);
    };
    const BARVY = ['#8d897c', '#7f8278', '#978b76', '#74797c', '#8a8172', '#a08a6a', '#8c6a50'].map(q => c3(q));
    for (const b of E.blds) {
      if (b.vez != null) continue;
      const w = b.dir ? b.D : b.L,
        h = b.dir ? b.L : b.D;
      dum(b.x, b.z, b.x + w, b.z + h, b.floors * FH + 1.2, BARVY[b.seed % BARVY.length], { sv: maj[c] ? 0 : 0.42, stale: maj[c] ? 0.42 : 0.012 });
    }
    for (const p of E.props) if (/^(borovice|smrk|briza|topol)$/.test(p.k)) strom(p.x, p.z);
    // pár lidí u ohně: i zhaslé město není prázdné
    for (let i = 0; i < 7; i++) {
      const x = vx + r.f(-170, 170),
        z = vz + r.f(-170, 170),
        P = this.kam(x, 1.2, z),
        e = Math.max(0.16, 0.7 * this.s),
        m = mlha(x, z);
      if (E.lvl.in(Math.floor(x), Math.floor(z)) && !E.lvl.free(Math.floor(x), Math.floor(z))) continue;
      W.q([P[0] - e, P[1], P[2] + e], [P[0] + e, P[1], P[2] + e], [P[0] + e, P[1], P[2] - e], [P[0] - e, P[1], P[2] - e], c3('#ff8a3a', 1.3), -1 - m);
      this.zar(P[0], P[1] + 0.2, P[2], 1.2 + 5 * this.s, '#ff8a3a', 0.42 * (1 - m));
    }
    // lampy podél vlastních ulic
    for (const p of E.props)
      if (p.k === 'lampa_ulice' && !p.off) {
        const d = dal(p.x, p.z),
          m = mlha(p.x, p.z),
          q = 1.1,
          A = this.kam(p.x, 6.4, p.z),
          e = q * Math.max(this.s, 0.24);
        W.q(
          [A[0] - e, A[1], A[2] + e],
          [A[0] + e, A[1], A[2] + e],
          [A[0] + e, A[1], A[2] - e],
          [A[0] - e, A[1], A[2] - e],
          c3(CTVRTI_M[c].svetlo, 1.6),
          maj[c] ? -1 - m : d + 1000 * Math.floor(m * 100)
        );
      }
    // město za okrajem mapy: bloky v pravidelné síti, čím dál řidší v mlze
    const BW = 68,
      BH = 58;
    for (let i = -9; i <= 9; i++)
      for (let j = -11; j <= 11; j++) {
        const x = Math.round(vx / BW) * BW + i * BW,
          z = Math.round(vz / BH) * BH + j * BH;
        if (x > -BW && x < E.w && z > -BH && z < E.h) continue;
        const D = dal(x + BW / 2, z + BH / 2);
        if (D > 560) continue;
        pruh(x - 4, z, x + 4, z + BH, cesta);
        pruh(x, z - 4, x + BW, z + 4, cesta);
        if (veze.some(v => Math.hypot(v.x - x - BW / 2, v.z - z - BH / 2) < 48)) continue;
        if (D < 330) for (let k = r.int(1, 5); k--;) strom(x + r.f(7, BW - 7), z + r.f(7, BH - 7));
        const n = r.int(2, 4),
          sv = sviti(x + BW / 2, z + BH / 2);
        for (let k = 0; k < n; k++) {
          const L = r.f(16, 44),
            sx = r.ch(0.6),
            w = sx ? L : 12,
            h = sx ? 12 : L * 0.8,
            px = x + r.f(7, Math.max(8, BW - 7 - w)),
            pz = z + 7 + ((BH - 14) * k) / n;
          dum(px, pz, px + w, pz + Math.min(h, BH - 14), r.pick([15, 15, 23, 26, 26, 34]), r.pick(BARVY), { sv: 0, stale: sv ? 0.34 : 0.006 });
        }
      }
    // ostatní věže: vidět jsou i přes mlhu, rozsvícené mají záři a kužel
    for (const v of veze) {
      const hor = !!maj[v.i],
        kr = kridlaVeze(v.i),
        zv = 1.25;
      for (const [kde, w, d, y0, y1] of obrysVeze(v.i)) {
        const bok = w === d || w > 14 || y0 > 0 ? [0] : [-kr, kr];
        for (const dx of kr && d >= 14 && y0 === 0 && w < 14 ? bok : [0])
          dum(v.x + dx - (w * zv) / 2, v.z - (d * zv) / 2, v.x + dx + (w * zv) / 2, v.z + (d * zv) / 2, y1 * zv, c3(kde), {
            sv: 0,
            stale: hor ? 0.45 : 0.004,
            y0: y0 * zv,
            okna: w > 8
          });
      }
      if (hor) {
        const [x, y, z] = this.kam(v.x, VEZ_H * 0.84 * zv, v.z);
        this.zar(x, y, z, 5.5, CTVRTI_M[v.i].svetlo, 0.95);
        this.zar(x, y, z, 1.4, '#fff2d8', 1);
        const o = kuzelMajaku(34, parseInt(CTVRTI_M[v.i].svetlo.slice(1), 16), 0.34);
        o.position.set(x, y, z);
        this.mesto.add(o);
        this.kuzely.push({ o, v: 0.32 + v.i * 0.03, f: v.i * 1.3 });
      }
    }
    // vysílač na severu: tenká jehla
    {
      const dx = (MAPA_OSTANKINO[0] - MAPA_VEZI[c][0]) * km,
        dz = (MAPA_OSTANKINO[1] - MAPA_VEZI[c][1]) * km,
        d = Math.hypot(dx, dz),
        x = vx + (dx / d) * 400,
        z = vz + (dz / d) * 400;
      for (const [w, y0, y1] of [
        [16, 0, 26],
        [9, 26, 90],
        [15, 90, 100],
        [6, 100, 150],
        [2, 150, 205]
      ])
        dum(x - w / 2, z - w / 2, x + w / 2, z + w / 2, y1, c3('#9aa0a4'), { sv: 0, stale: 0, y0, okna: false });
      if (this.o.vysila) {
        for (const [y, q] of [
          [95, 3],
          [150, 2],
          [205, 3.4]
        ]) {
          const P = this.kam(x, y, z);
          this.zar(...P, q, '#ff5a3a', 0.9);
        }
      }
    }
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 color; attribute float m; varying vec3 C; varying float F; void main(){ C=color; F=m; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 svit,mlha; varying vec3 C; varying float F; void main(){ gl_FragColor=vec4(mix(C*svit,mlha,F),1.); }`
    });
    const a = new THREE.Mesh(G.geo(), mat);
    a.frustumCulled = false;
    const wm = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      // m: záporné = svítí pořád (−1 − mlha), jinak vzdálenost od věže a v tisících mlha
      vertexShader: `attribute vec3 color; attribute float m; uniform float R,noc,t; varying vec3 C; varying float F; void main(){ float d=m<0.?-1.:mod(m,1000.), f=m<0.?-1.-m:floor(m/1000.)/100.; F=clamp(f,0.,.95);
        float zap=smoothstep(R,R-14.,d); float bl=1.+2.4*smoothstep(R-60.,R-8.,d)*step(0.,d)*step(d,R); C=color*(m<0.?1.:zap*bl)*(.25+.75*noc)*(.93+.07*sin(t*2.+d*7.)); if(m>=0.&&zap<.01) gl_Position=vec4(2.,2.,2.,1.); else gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 mlha; varying vec3 C; varying float F; void main(){ gl_FragColor=vec4(C*3.4*(1.-F*.75)+mlha*F,1.); }`
    });
    const b = new THREE.Mesh(W.geo(), wm);
    b.frustumCulled = false;
    this.mesto.add(a, b);
  }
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
    this.zare.push(o);
    this.mesto.add(o);
  }
  /** Stěna vlastní věže: od okraje podlahy se zužuje k patě hluboko dole. */
  private stena() {
    const { c, f, strecha } = this.o,
      P = new Plat(),
      B = barvyVeze(c),
      K = c3(B.k),
      K2 = c3(B.k2),
      SK = c3('#141c24'),
      s = this.s,
      h = this.h,
      r = rng(c * 31 + f),
      x1 = VEZ_L / 2 + 0.28,
      z1 = VEZ_D / 2 + 0.28,
      // hloubka v obraze → jak je tam stěna úzká
      zuz = (k: number) => lerp(1, s, k),
      T = (u: number, k: number, bok: boolean): V3 => {
        const q = zuz(k);
        return bok ? [x1 * q, -h * k - 0.06, -u * z1 * q] : [u * x1 * q, -h * k - 0.06, z1 * q];
      },
      n = Math.round(4 + f * 2.4);
    // řady jsou v perspektivě: čím níž, tím hustší
    const kr = (i: number) => {
      const a = 1 / s - 1;
      return i / n / (1 / s - (a * i) / n) / 1;
    };
    for (const bok of [false, true]) {
      const L = bok ? VEZ_D : VEZ_L,
        m = Math.floor(L / 2.3);
      for (let i = 0; i < n; i++) {
        const k0 = clamp(1 - kr(n - i), 0, 1),
          k1 = clamp(1 - kr(n - i - 1), 0, 1);
        const a = Math.min(k0, k1),
          b = Math.max(k0, k1);
        const j = bok ? 0.55 : 0.85,
          fg = (k: number) => clamp(k * k * 0.55, 0, 0.6);
        P.q(T(-1, b, bok), T(1, b, bok), T(1, a, bok), T(-1, a, bok), [K[0] * j, K[1] * j, K[2] * j], fg(b), fg(a));
        for (let w = 0; w <= m; w++) {
          const u = -1 + (2 * w) / m,
            q = 0.16 / m;
          P.q(T(u - q, b, bok), T(u + q, b, bok), T(u + q, a, bok), T(u - q, a, bok), [K2[0] * j, K2[1] * j, K2[2] * j], fg(b), fg(a));
          if (w === m) continue;
          const v = u + 1 / m,
            e = 0.55 / m,
            c0 = lerp(a, b, 0.24),
            c1 = lerp(a, b, 0.76),
            sv = r.ch(this.o.maj[c] ? 0.4 : 0.05);
          P.q(T(v - e, c1, bok), T(v + e, c1, bok), T(v + e, c0, bok), T(v - e, c0, bok), sv ? c3('#ffb45a', 9) : SK, sv ? 0 : fg(b), sv ? 0 : fg(a));
        }
      }
      // římsa pod nohama
      const R: C3 = [K2[0] * 1.1, K2[1] * 1.1, K2[2] * 1.1];
      const o = 0.42;
      if (bok) {
        P.q([x1 + o, -0.62, z1 + o], [x1 + o, -0.62, -z1], [x1 + o, -0.02, -z1], [x1 + o, -0.02, z1 + o], [R[0] * 0.6, R[1] * 0.6, R[2] * 0.6], 0);
        P.q([x1 - 0.3, -0.015, z1 + o], [x1 + o, -0.015, z1 + o], [x1 + o, -0.015, -z1], [x1 - 0.3, -0.015, -z1], R, 0);
      } else {
        P.q([-x1, -0.62, z1 + o], [x1 + o, -0.62, z1 + o], [x1 + o, -0.02, z1 + o], [-x1, -0.02, z1 + o], [R[0] * 0.9, R[1] * 0.9, R[2] * 0.9], 0);
        P.q([-x1, -0.015, z1 + o], [x1 + o, -0.015, z1 + o], [x1 + o, -0.015, z1 - 0.3], [-x1, -0.015, z1 - 0.3], R, 0);
      }
    }
    const mat = new THREE.ShaderMaterial({
        uniforms: this.u,
        side: THREE.DoubleSide,
        vertexShader: `attribute vec3 color; attribute float m; varying vec3 C; varying float F; void main(){ C=color; F=m; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 svit,mlha; varying vec3 C; varying float F; void main(){ vec3 c=C.r>2.?C*.4:C*svit*1.15; gl_FragColor=vec4(mix(c,mlha,F),1.); }`
      }),
      o = new THREE.Mesh(P.geo(), mat);
    o.frustumCulled = false;
    this.paten.add(o);
    this.root.add(this.paten);
  }
  private paten = new THREE.Group();
  private mlhy() {
    const f = this.o.f;
    if (f < 3) return;
    const r = rng(f * 7 + this.o.c),
      n = 5 + f;
    for (let i = 0; i < n; i++) {
      const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: kourTex(), color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
      const q = r.f(9, 20);
      o.scale.set(q * 1.7, q * 0.62, 1);
      const h = -r.f(2.5, this.h * 0.8);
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
    const { x, z, y, f } = this.o,
      k = 1 - this.s;
    this.t += dt;
    const t = this.t,
      a = (f / 9) * (0.1 + 0.42 * vitr);
    this.hou = Math.sin(t * 0.62) * a + Math.sin(t * 1.07 + 1) * a * 0.35;
    // město se při chůzi hýbe míň než podlaha, tím je hluboko
    this.mesto.position.set((cx - x) * k + this.hou, 0, (cz - z) * k - this.hou * 0.7);
    this.paten.position.set(0, 0, 0);
    const u = this.u;
    u.t.value = t;
    u.noc.value = noc;
    const d = 1 - noc;
    u.svit.value.setRGB(lerp(0.125, 1.05, d), lerp(0.158, 1.02, d), lerp(0.222, 0.98, d));
    u.mlha.value.setRGB(...mlha);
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
      if (!o.isSprite) o.geometry?.dispose();
      o.material?.dispose?.();
    });
  }
}

// POZOR, PROZRAZUJE: co je vidět z okna a z posledního vagonu.
// Pohledy z očí do skutečného města: z okna bytu, první svíčka, ohlédnutí za domovem.
import { SVICKA } from './props-domov';
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Kuzel, Lamp, Mood } from '../render/engine';
import { MOODS, mixMood } from '../render/engine';
import { GB } from '../render/geo';
import { S, temp, pocasi } from '../core/state';
import { clamp, hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { Unit } from '../game/units';
import { podoba } from '../game/podoba';
import { naladaVenku, tma } from '../game/nebe';
import { FH, Win } from './panelak';
import type { Bld } from './panelak';
import type { VolbyPohledu, Zaber } from './oci';
import { hladce, hladceji, hlava, kus, li, mezi, ramOkna, uklid, V3, zareTex } from './pohled-ramy';

const noc = () => clamp(tma() * 1.15 - 0.1, 0, 1);
/** Nálada očí v noci: víc vidět zblízka, méně oparu. Kraj a počasí zůstávají znát. */
const OCI: Mood = {
  ...MOODS.noc,
  sunI: 0.95,
  hemI: 0.8,
  sky: 0x2c486a,
  gnd: 0x080a0f,
  haze: 0x122031,
  hazeA: 0.98,
  bg: 0x070c13,
  expo: 1.75,
  sat: 0.86,
  cold: 0.24,
  warm: 0.02,
  vig: 0.62,
  fog: 0.05,
  vol: 1,
  snow: 0.95
};
export function naladaOci(o: Partial<Mood> = {}, kolik = 0.78, tm = noc()): Mood {
  const v = naladaVenku(),
    m = mixMood(v, OCI, tm * kolik);
  m.hazeA = Math.max(0.9, m.hazeA);
  // mlha by před očima udělala bílou zeď
  m.fog = Math.min(m.fog, 0.05 + v.fog * 0.35);
  m.snow = v.snow < 0.05 ? v.snow : Math.max(v.snow, tm * 0.8);
  return { ...m, ...o };
}
/** Jak je dům vysoký i se střechou. */
const vyska = (b: Bld) => b.floors * FH + 1.2 + (b.y0 || 0);
/** Kolik metrů je z výšky y vidět daným směrem, než pohled zastaví dům nebo, dole u země, to, co stojí na dvoře. */
export function dohledej(G: Game, x: number, z: number, y: number, a: number, ja: number, dal = 46): number {
  const dx = Math.sin(a),
    dz = Math.cos(a),
    B = G.city.blds;
  for (let d = 1.5; d < dal; d += 1) {
    const X = x + dx * d,
      Z = z + dz * d;
    for (const b of B) {
      if (b.id === ja && d < 2.2) continue;
      if (X > b.x && X < b.x + (b.dir ? b.D : b.L) && Z > b.z && Z < b.z + (b.dir ? b.L : b.D) && vyska(b) > y - d * 0.04 - 0.4) return d;
    }
    if (y < 3.6 && d < 14 && G.city.lvl.in(X | 0, Z | 0) && G.yard?.zabrano(Math.floor(X), Math.floor(Z))) return d;
  }
  return dal;
}
interface Vyhled {
  w: Win;
  /** směr ven a směr, kterým je nejvíc vidět */ a: number;
  ah: number;
  volno: number;
}
/** Okno bytu, ze kterého je nejlíp vidět ven; když je zadané místo, tak na ně. Kdo stojí přímo u okna, dívá se z něj. `jen` = která okna přicházejí v úvahu. */
export function vyber(G: Game, na?: { x: number; z: number }, jen = (_: Win) => true): Vyhled | null {
  const c = G.c,
    b = c.base,
    F = G.floor,
    sh = G.view.shells.find(s => s.b.id === (F?.b.id ?? b.b));
  if (!sh || (F && F.f < 0)) return null;
  const doma = sh.b.id === b.b,
    W = sh.wins.filter(w => (doma ? w.sec === b.sec && w.floor === b.floor && w.flat === b.flat : w.sec === F!.sec && w.floor === F!.f) && jen(w)),
    dal = (w: Win) => Math.hypot(na!.x - w.x, na!.z - w.z),
    u = na && W.filter(w => dal(w) < 1.7).sort((p, q) => dal(p) - dal(q))[0];
  const L: { v: Vyhled; s: number }[] = [];
  for (const w of u ? [u] : W) {
    const a = w.n ? Math.PI / 2 : 0,
      U = [-0.5, -0.25, 0, 0.25, 0.5].map(q => dohledej(G, w.x, w.z, w.y, a + q, w.b)),
      volno = U.reduce((s, q) => s + q, 0) / 5,
      i = U.indexOf(Math.max(...U)),
      k = na ? Math.cos(Math.atan2(na.x - w.x, na.z - w.z) - a) : 0,
      s = volno * (w.bal ? 0.7 : 1) * (1 + 0.6 * k);
    L.push({ v: { w, a, ah: a + clamp((i - 2) * 0.12, -0.25, 0.25), volno }, s });
  }
  L.sort((p, q) => q.s - p.s);
  // u širokého okna se dá popojít stranou, když venku na domě něco visí nebo na balkoně stojí
  let nej: Vyhled | null = null,
    nejS = 0;
  for (const { v, s } of L.slice(0, 2)) {
    const w = v.w,
      T = blizko(G, w, v.a),
      kam = Math.max(0, w.w / 2 - 0.95);
    for (const u of kam > 0.5 ? [0, kam * 0.5, -kam * 0.5, kam, -kam] : [0]) {
      const q = s * (1 - 0.8 * zacloni(T, w, v.a, u)) - Math.abs(u) * 0.05;
      if (q > nejS || !nej) {
        nejS = q;
        nej = { ...v, w: { ...w, x: w.x + Math.cos(v.a) * u, z: w.z - Math.sin(v.a) * u } };
      }
    }
  }
  return nej;
}
/** Trojúhelníky, které jsou hned za oknem: po devíti číslech. */
function blizko(G: Game, w: Win, a: number): number[] {
  const T: number[] = [],
    s = new THREE.Sphere(),
    okno = new THREE.Vector3(w.x, w.y, w.z),
    P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    vx = Math.sin(a),
    vz = Math.cos(a);
  for (const r of [G.view.root, G.yv.root])
    r.traverse((q: any) => {
      if (!q.isMesh || q.isInstancedMesh || q.material.transparent) return;
      const g = q.geometry as THREE.BufferGeometry,
        A = g.attributes.position;
      if (!A) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      s.copy(g.boundingSphere!).applyMatrix4(q.matrixWorld);
      if (s.center.distanceTo(okno) > s.radius + 4.5) return;
      const I = g.index,
        n = I ? I.count : A.count;
      for (let i = 0; i + 2 < n; i += 3) {
        let bliz = false,
          venku = true;
        for (let j = 0; j < 3; j++) {
          const p = P[j].fromBufferAttribute(A as THREE.BufferAttribute, I ? I.getX(i + j) : i + j).applyMatrix4(q.matrixWorld),
            d = (p.x - w.x) * vx + (p.z - w.z) * vz;
          // rám a sklo vlastního okna se nepočítají
          if (d < 0.2) venku = false;
          if (d < 4.5 && Math.abs(p.y - w.y) < 2.5 && Math.hypot(p.x - w.x, p.z - w.z) < 6) bliz = true;
        }
        if (bliz && venku) for (const p of P) T.push(p.x, p.y, p.z);
      }
    });
  return T;
}
/** Jak velký díl výhledu (0–1) zakrývá něco těsně za oknem. */
function zacloni(T: number[], w: Win, a: number, bok: number): number {
  const [ox, oy, oz] = V(w, a, bok, 0.06, -1.1);
  let n = 0,
    N = 0;
  for (let q = -0.6; q < 0.61; q += 0.12)
    for (const y of [-0.05, -0.2]) {
      const dx = Math.sin(a + q),
        dz = Math.cos(a + q),
        vaha = Math.cos(q * 1.6);
      N += vaha;
      let nej = 9;
      for (let i = 0; i < T.length; i += 9) {
        // průsečík paprsku s trojúhelníkem, z obou stran: domy nemají stěny, které shora nejsou vidět
        const e1x = T[i + 3] - T[i],
          e1y = T[i + 4] - T[i + 1],
          e1z = T[i + 5] - T[i + 2],
          e2x = T[i + 6] - T[i],
          e2y = T[i + 7] - T[i + 1],
          e2z = T[i + 8] - T[i + 2],
          px = y * e2z - dz * e2y,
          py = dz * e2x - dx * e2z,
          pz = dx * e2y - y * e2x,
          det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-9) continue;
        const sx = ox - T[i],
          sy = oy - T[i + 1],
          sz = oz - T[i + 2],
          u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y,
          qy = sz * e1x - sx * e1z,
          qz = sx * e1y - sy * e1x,
          v = (dx * qx + y * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det;
        if (t > 0.2 && t < nej) nej = t;
      }
      // zábradlí balkonu nevadí tolik jako krabice hned za sklem
      if (nej < 5) n += vaha * (nej < 2.2 ? 1 : nej < 2.9 ? 0.35 : 0.6);
    }
  return n / N;
}
const V = (w: Win, a: number, bok: number, y: number, ven: number): V3 => [
  // bok = doleva při pohledu ven
  w.x + Math.sin(a) * ven + Math.cos(a) * bok,
  w.y + y,
  w.z + Math.cos(a) * ven - Math.sin(a) * bok
];

/** Z okna bytu: ve tmě a sněhu se rozsvěcují baterky. Kdo přichází, ten nakonec namíří na tebe. */
export function okno(G: Game, o: VolbyPohledu): Zaber | null {
  if (!G.isHome()) return null;
  const v = vyber(G, o.x != null && o.z != null ? { x: o.x, z: o.z } : undefined);
  if (!v || v.volno < 13) return null;
  const { w, a } = v,
    e = G.e,
    r = rng(hash('okno' + S.t)),
    L = G.city.lvl,
    oko = V(w, a, 0, 0, -1.1),
    // odkud kam jdou: jen místa, na která je z okna opravdu vidět
    M: { a: number; d: number; x: number; z: number }[] = [];
  for (let q = -0.52; q <= 0.52; q += 0.08) {
    const vidim = dohledej(G, w.x, w.z, w.y, a + q, w.b);
    for (let d = Math.max(9, w.y * 1.5); d < Math.min(38, vidim - 1); d += 2.5) {
      const x = Math.floor(w.x + Math.sin(a + q) * d),
        z = Math.floor(w.z + Math.cos(a + q) * d);
      if (L.in(x, z) && L.free(x, z) && !G.yard?.zabrano(x, z)) M.push({ a: q, d, x: x + 0.5, z: z + 0.5 });
    }
  }
  if (!M.length) return null;
  const kdo: { u: Unit; od: P2; k: P2; sv: number; f: number; cocka: THREE.Sprite }[] = [],
    skup = new THREE.Group(),
    // jdou od nejvzdálenějšího místa, na které je vidět, a rozejdou se do stran; první jde prostředkem skla
    dal = M.slice().sort((p, q) => q.d - Math.abs(q.a - 0.08) * 14 - (p.d - Math.abs(p.a - 0.08) * 14));
  for (const m of dal) {
    if (kdo.length === 3) break;
    if (kdo.some(q => Math.hypot(q.od[0] - m.x, q.od[1] - m.z) < 4.5)) continue;
    // dojdou kus blíž k oknu, ale ne tam, kde by prošli zdí
    let k: P2 = [m.x, m.z];
    const dx = w.x - m.x,
      dz = w.z - m.z,
      dl = Math.hypot(dx, dz) || 1;
    for (let q = 1; q <= Math.min(9, dl - 6); q++) {
      const x = m.x + (dx / dl) * q,
        z = m.z + (dz / dl) * q;
      if (!L.in(x | 0, z | 0) || !L.free(Math.floor(x), Math.floor(z)) || G.yard?.zabrano(Math.floor(x), Math.floor(z))) break;
      k = [x, z];
    }
    const i = kdo.length,
      u = new Unit('oci' + i, podoba(['maskovany', 'najemnik', 'lupic'][i], 7 + i), Math.floor(m.x), Math.floor(m.z), 0, 'npc'),
      cocka = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: zareTex(), color: 0xffe9c4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
    u.spd = 1.5;
    u.a.root.visible = cocka.visible = false;
    skup.add(u.a.root, cocka);
    kdo.push({ u, od: [m.x, m.z], k, sv: 0.22 + i * 0.16 + r.f(0, 0.04), f: r.f(0, 6), cocka });
  }
  const mrzne = temp() < 1 && pocasi().druh !== 'dest',
    ram = ramOkna({ mrzne, prsi: pocasi().druh === 'dest', seed: 7 + (G.c.seed % 90) });
  ram.g.position.set(...V(w, a, 0, 0, -0.05));
  ram.g.rotation.y = a;
  ram.g.visible = false;
  e.scene.add(skup, ram.g);
  const lampy = [...G.city.lamps, ...G.yv.lamps].map(l => ({ ...l })),
    /** lampy venku, jak jdou od nejvzdálenější: ty postupně zhasnou */
    venku = lampy
      .filter(l => {
        const q = Math.atan2(l.x - w.x, l.z - w.z) - a,
          d = Math.hypot(l.x - w.x, l.z - w.z);
        return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < 0.75 && d < 60;
      })
      .sort((p, q) => Math.hypot(q.x - w.x, q.z - w.z) - Math.hypot(p.x - w.x, p.z - w.z)),
    sila = venku.map(l => l.int),
    kam = V(w, a, Math.sin(clamp(v.ah - a, -0.14, 0.14)) * 30, 0, 26),
    n = naladaOci(),
    zhasina = postupne(G, w);
  kam[1] = Math.max(0.6, w.y - 9);
  let krok = 0,
    zni = 0;
  return {
    s: [7.6, 5.2],
    sklo: { p: V(w, a, 0, 0.02, 0), ven: [Math.sin(a), 0, Math.cos(a)] },
    nalada: n,
    lampy,
    kraj: [1, 0.06],
    sjezd: zhasina.sjezd,
    tik(t, p, dt) {
      ram.g.visible = true;
      if (G.floor) G.view.tick(dt);
      const h = hlava(t),
        dychani = Math.max(0, Math.sin(t * 1.85 - 0.6)) ** 2,
        osl = hladceji(0.86, 0.985, p);
      ram.svit(osl, dychani);
      zhasina.ven(p);
      // oko si na tmu zvyká: jak lampy zhasínají, je vidět dál
      n.expo = li(1.25, 1.75, hladce(0.05, 0.4, p));
      venku.forEach((l, i) => {
        const z = 0.04 + (0.22 * i) / Math.max(1, venku.length),
          q = clamp((p - z) / 0.05, 0, 1);
        l.int = q >= 1 ? 0 : q > 0 ? sila[i] * (Math.sin(t * 61 + i * 2) > -0.1 && Math.sin(t * 23 + i) > -0.35 ? 1 : 0.08) : sila[i];
      });
      const K: Kuzel[] = [];
      kdo.forEach((q, i) => {
        const jde = p > q.sv - 0.12,
          sv = p > q.sv,
          { u } = q;
        u.a.root.visible = jde;
        q.cocka.visible = sv;
        if (!jde) return;
        const k = clamp((p - q.sv + 0.12) / 0.8, 0, 1);
        u.px = li(q.od[0], q.k[0], k);
        u.pz = li(q.od[1], q.k[1], k);
        u.ry = u.tr = Math.atan2(q.k[0] - q.od[0] || w.x - u.px, q.k[1] - q.od[1] || w.z - u.pz);
        const stoji = Math.hypot(q.k[0] - q.od[0], q.k[1] - q.od[1]) < 1.2 || k >= 1;
        u.a.play(stoji ? 'idle' : 'walk', { speed: 1 });
        u.a.root.position.set(u.px, 0, u.pz);
        u.a.root.rotation.y = u.ry;
        u.a.update(dt);
        if (!sv) return;
        // první z nich nakonec zvedne světlo přímo k oknu
        const najde = i === 0 ? hladceji(0.78, 0.9, p) : 0,
          c = (p - q.sv) * 9,
          H = u.ry,
          ruka: V3 = [
            u.px + Math.sin(H) * 0.42 + Math.cos(H) * 0.22,
            1.25 + Math.sin(t * 7.4 + i * 2) * 0.04,
            u.pz + Math.cos(H) * 0.42 - Math.sin(H) * 0.22
          ],
          zem: V3 = [
            u.px + Math.sin(H) * 11 + Math.cos(H) * (Math.sin(c * 0.9 + q.f) * 7 + Math.sin(c * 2.3 + i) * 1.6),
            0.1,
            u.pz + Math.cos(H) * 11 - Math.sin(H) * (Math.sin(c * 0.9 + q.f) * 7 + Math.sin(c * 2.3 + i) * 1.6)
          ],
          cil = mezi(zem, [oko[0] + Math.sin(t * 5) * 0.05, oko[1], oko[2]], najde),
          blik = (p - q.sv) * 7 < 0.25 ? (Math.sin(t * 90) > 0 ? 1 : 0.2) : 1,
          D = Math.hypot(cil[0] - ruka[0], cil[1] - ruka[1], cil[2] - ruka[2]) || 1,
          O = Math.hypot(oko[0] - ruka[0], oko[1] - ruka[1], oko[2] - ruka[2]) || 1,
          primo = Math.max(
            0,
            ((oko[0] - ruka[0]) * (cil[0] - ruka[0]) + (oko[1] - ruka[1]) * (cil[1] - ruka[1]) + (oko[2] - ruka[2]) * (cil[2] - ruka[2])) / D / O
          );
        K.push({ p: ruka, l: cil, barva: 0xffe9c4, int: li(30, 60, najde) * blik, uhel: 0.23, dal: 44, mlha: blik * li(0.5, 0.6, najde) });
        const jas = blik * (0.5 + 9 * primo ** 60 + 1.4 * primo ** 5);
        q.cocka.position.set(...ruka);
        q.cocka.scale.setScalar(0.35 + 2.6 * primo ** 30);
        (q.cocka.material as THREE.SpriteMaterial).color.setRGB(jas, jas * 0.9, jas * 0.72);
        if (i === 0 && (krok += dt) > 0.46) {
          krok = 0;
          audio.sfx('step_snow', { vol: 0.25 + 0.3 * p, rate: 0.85 });
        }
      });
      e.kuzely = K;
      if (p > 0.1 && zni < 1) {
        zni = 1;
        audio.sfx('pojistky', { vol: 0.18, rate: 0.7 });
      }
      if (p > 0.5 && zni < 2) {
        zni = 2;
        audio.sfx('breath', { vol: 0.35, rate: 0.8 });
        audio.srdce(0.6, 4);
      }
      return {
        p: V(w, a, h.x - hladce(0.1, 0.9, p) * 0.05, 0.08 + h.y, -1.1 + hladce(0, 0.8, p) * 0.14),
        l: [kam[0] + h.lx * Math.cos(a), kam[1] + h.ly, kam[2] - h.lx * Math.sin(a)],
        f: 52,
        roll: h.roll,
        near: 0.28,
        opar: 16,
        dal: 90,
        vlocky: 1.5
      };
    },
    konec() {
      e.scene.remove(skup, ram.g);
      zhasina.konec();
      for (const q of kdo) {
        q.u.dispose();
        q.cocka.material.dispose();
      }
      uklid(ram.g);
    }
  };
}
type P2 = [number, number];
/** Okna v domech zhasínají jedno po druhém: během sjezdu ta na domě, ke kterému kamera letí, při pohledu ven i ostatní. */
function postupne(G: Game, w: Win) {
  const bylo = new Map(G.view.lit),
    klic = [w.b, w.sec, w.floor, w.flat].join('/'),
    // z okna, do kterého se dívá kamera, by jinak byl vidět rozsvícený pokoj
    L = [...bylo.keys()].filter(k => !(k + '/').startsWith(klic + '/')).sort((p, q) => hash(p) - hash(q)),
    muj = L.filter(k => +k.split('/')[0] === w.b).slice(0, 8),
    jine = L.filter(k => +k.split('/')[0] !== w.b);
  let ted = '';
  const nastav = (m: number, j: number) => {
    // přestavba oken něco stojí, stačí jich pár najednou
    const n = Math.ceil(muj.length * m),
      i = Math.ceil((jine.length * Math.ceil(j * 6)) / 6),
      k = n + '|' + i;
    if (k === ted) return;
    if (ted) audio.sfx('pojistky', { vol: 0.12, rate: 0.75 + n * 0.04 });
    ted = k;
    G.view.setLit(new Map([...jine.slice(0, i), ...muj.slice(0, n)].map(k => [k, bylo.get(k)!])));
  };
  return {
    sjezd: (p: number) => nastav(1 - hladce(0.05, 0.62, p), 1),
    ven: (p: number) => nastav(0, 1 - 0.84 * hladce(0.02, 0.34, p)),
    /** svítí už jen jedno okno, daleko a co nejvíc uprostřed výhledu */
    jedno() {
      const a = w.n ? Math.PI / 2 : 0,
        kde = new Map(G.view.shells.flatMap(s => s.wins).map(q => [[q.b, q.sec, q.floor, q.flat].join('/'), q])),
        L = jine
          .map(k => ({ k, q: kde.get(k.split('/').slice(0, 4).join('/')) }))
          .filter(x => x.q)
          .map(x => {
            const dx = x.q!.x - w.x,
              dz = x.q!.z - w.z,
              u = Math.atan2(dx, dz) - a;
            return { k: x.k, d: Math.hypot(dx, dz), u: Math.abs(Math.atan2(Math.sin(u), Math.cos(u)) - 0.12) };
          })
          .filter(x => x.d > 18 && x.d < 90 && x.u < 0.45)
          .sort((p, q) => p.u + Math.abs(p.d - 45) / 90 - q.u - Math.abs(q.d - 45) / 90);
      G.view.setLit(new Map(L.slice(0, 1).map(x => [x.k, bylo.get(x.k)!])));
    },
    konec: () => G.lit()
  };
}
/** Pravá ruka v rukavici bez prstů, jak mezi palcem a ukazovákem drží sirku. Zápěstí v počátku, prsty míří k +X. */
function ruka(g: GB) {
  const KUZE = '#b07f62',
    VLNA = '#3d3a34',
    RUKAV = '#4a4636',
    prst = (P: V3[], R: number, od: number) => {
      for (let i = 0; i < P.length - 1; i++) {
        const c = i < od ? VLNA : KUZE,
          q = R * (i < od ? 1.16 : 1) * (1 - i * 0.05);
        g.tube([P[i], P[i + 1]], q, c, { seg: 8, j: 0.03 });
        g.at(...P[i + 1], g => g.sph(q * 1.03, c, { seg: 8, j: 0.03, ao: 0 }));
      }
    };
  // rukáv vaťáku a pletený okraj rukavice
  g.push()
    .t(-0.02, 0, 0)
    .rz(Math.PI / 2);
  g.lathe(
    [
      [0.034, 0],
      [0.037, 0.03],
      [0.052, 0.034],
      [0.058, 0.09],
      [0.055, 0.16],
      [0.064, 0.3],
      [0.07, 0.62]
    ],
    RUKAV,
    { seg: 14, j: 0.06, ao: 0 }
  );
  g.pop();
  g.at(0.045, 0, 0, g => {
    g.s(1.25, 0.6, 1.02);
    g.sph(0.043, VLNA, { seg: 12, j: 0.05, ao: 0.1 });
  });
  for (let i = 0; i < 3; i++) {
    const z = 0.004 + i * 0.019,
      k = 1 - i * 0.07;
    prst(
      [
        [0.075, 0.008, z],
        [0.112 * k, 0.012, z],
        [0.132 * k, -0.016, z - 0.002],
        [0.112 * k, -0.034, z - 0.004]
      ],
      0.0098 - i * 0.0006,
      1
    );
  }
  prst(
    [
      [0.075, 0.01, -0.017],
      [0.118, 0.022, -0.018],
      [0.15, 0.008, -0.016],
      [0.168, -0.012, -0.012]
    ],
    0.0098,
    1
  );
  prst(
    [
      [0.03, -0.004, -0.03],
      [0.075, -0.016, -0.038],
      [0.12, -0.022, -0.028],
      [0.158, -0.022, -0.014]
    ],
    0.0112,
    1
  );
}
/** Plamen, který jde zvětšovat a hýbat s ním. */
function plamen(w: number, h: number, seed: number) {
  const g = new GB(seed);
  g.plamen(0, 0, 0, w, h, seed);
  const m = kus(g, { stin: false }),
    I = new THREE.InstancedMesh(m.geometry, m.material, 1);
  I.frustumCulled = false;
  return I;
}
const mat4 = new THREE.Matrix4();
/** První svíčka: ve tmě škrtne sirka a z okna je najednou kus domova. */
export function svicka(G: Game, o: VolbyPohledu): Zaber | null {
  const v = vyber(G, o.x != null && o.z != null ? { x: o.x, z: o.z } : undefined);
  if (!v) return null;
  const { w, a } = v,
    e = G.e,
    mrzne = temp() < 1,
    ram = new THREE.Group(),
    g = new GB(31),
    BILA = '#a9a291',
    ZED = '#6f7262';
  // rám, parapet, zeď s tapetou; střed skla je v počátku, ven se jde ve směru +Z
  for (const [x, y, W, H] of [
    [-1.92, -1.4, 2.1, 3],
    [1.92, -1.4, 2.1, 3],
    [0, 0.63, 1.8, 0.9],
    [0, -1.9, 1.8, 1.3]
  ])
    g.at(x, y, 0, g => {
      g.box(W, H, 0.1, ZED, { j: 0.02, ao: 0 });
      // pruhy na tapetě
      for (let i = -Math.floor(W / 0.26); i <= W / 0.26; i++)
        if (Math.abs(i * 0.13) < W / 2 - 0.02)
          g.at(i * 0.13, 0, -0.051, g => g.box(0.034, H, 0.002, i % 2 ? '#7f8069' : '#5f6456', { j: 0.05, ao: 0 }));
    });
  const lat = (x: number, y: number, W: number, H: number, D = 0.07, z = 0) => g.at(x, y, z, g => g.box(W, H, D, BILA, { j: 0.05, ao: 0.05 }));
  lat(0, 0.6, 1.8, 0.07);
  lat(0, -0.63, 1.8, 0.08);
  lat(-0.87, -0.6, 0.07, 1.25);
  lat(0.87, -0.6, 0.07, 1.25);
  lat(0.29, -0.6, 0.055, 1.25);
  lat(0.58, 0.18, 0.56, 0.045);
  // klička
  g.at(0.29, -0.06, -0.05, g => g.box(0.016, 0.09, 0.016, '#8a7a4a', { ao: 0 }));
  // parapet s popraskanou barvou
  g.at(0, -0.66, -0.2, g => g.box(2.1, 0.035, 0.34, BILA, { j: 0.03, top: '#b6ae9c' }));
  const r = rng(5);
  for (let i = 0; i < 26; i++)
    g.at(r.f(-0.95, 0.95), -0.6249, r.f(-0.35, -0.06), g => g.box(r.f(0.01, 0.05), 0.0012, r.f(0.003, 0.016), '#7c705c', { ao: 0 }), r.f(-0.4, 0.4));
  const SX = -0.2,
    SZ = -0.19,
    SY = -0.624;
  // talířek, svíčka, stekliny, krabička sirek: stejně velké jako věc, která na parapetu opravdu stojí
  const KS = SVICKA.r / 0.0155;
  g.at(SX, SY, SZ, g => {
    g.s(KS);
    g.lathe(
      [
        [0.028, 0],
        [0.034, 0.004],
        [0.052, 0.011],
        [0.056, 0.014],
        [0.05, 0.0125],
        [0.03, 0.006],
        [0, 0.006]
      ],
      '#b9b6a8',
      { seg: 22, j: 0.02 },
      false
    );
    g.at(0, 0.006, 0, g =>
      g.lathe(
        [
          [0.019, 0],
          [0.0165, 0.005],
          [0.0152, 0.04],
          [0.0155, 0.102],
          [0.0138, 0.107],
          [0.0095, 0.1035],
          [0, 0.1032]
        ],
        '#d9cba6',
        { seg: 16, j: 0.02, ao: 0.1 },
        false
      )
    );
    for (const [q, L] of [
      [0.4, 0.05],
      [2.3, 0.032],
      [3.9, 0.066]
    ])
      g.at(Math.cos(q) * 0.0152, 0.106 - L, Math.sin(q) * 0.0152, g => {
        g.cyl(0.0024, 0.0034, L, '#dfd2ae', { seg: 6 });
        g.sph(0.0042, '#dfd2ae', { seg: 6 });
      });
    g.at(0, 0.108, 0, g => g.cyl(0.0011, 0.0014, 0.012, '#1c1512', { seg: 5 }));
  });
  g.at(
    SX - 0.17,
    SY,
    SZ - 0.02,
    g => {
      g.s(1.3);
      g.box(0.054, 0.015, 0.036, '#8a5a34', { top: '#b8482f', j: 0.02, ao: 0 });
      g.at(0, 0.0152, 0, g => g.box(0.042, 0.0006, 0.026, '#d9c48a', { ao: 0 }));
      g.at(0, 0.0159, 0, g => g.box(0.018, 0.0006, 0.018, '#2f4f6b', { ao: 0 }));
    },
    0.5
  );
  // hrnek, který tu někdo nechal
  g.at(0.5, SY, -0.17, g => {
    g.lathe(
      [
        [0.034, 0],
        [0.04, 0.006],
        [0.041, 0.085],
        [0.043, 0.088],
        [0.038, 0.086],
        [0.036, 0.02],
        [0, 0.018]
      ],
      '#5b7f88',
      { seg: 18, j: 0.03 },
      false
    );
    g.tube(
      [
        [0.04, 0.07, 0],
        [0.066, 0.066, 0],
        [0.07, 0.044, 0],
        [0.06, 0.024, 0],
        [0.04, 0.02, 0]
      ],
      0.0052,
      '#5b7f88',
      { seg: 7 }
    );
  });
  ram.add(kus(g, { grunge: 0.12 }));
  const gR = new GB(8);
  ruka(gR);
  gR.at(0.176, -0.005, -0.013, g => g.rz(-0.95).rx(0.2).t(0, -0.02, 0).cyl(0.0013, 0.0013, 0.052, '#caa36a', { seg: 5, j: 0 }));
  const R = new THREE.Group(),
    hlavicka: V3 = [0.202, 0.013, -0.02],
    knot: V3 = [SX, SY + 0.127 * KS, SZ],
    sirka = plamen(0.03, 0.062, 3),
    svetlo = plamen(0.026 * KS, SVICKA.plamen, 9),
    odraz = plamen(0.022 * KS, SVICKA.plamen * 0.9, 9),
    zar = (k: number) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: zareTex(), color: k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
      );
      ram.add(s);
      return s;
    },
    z1 = zar(0xff9a45),
    z2 = zar(0xffa04a),
    m = mrzne ? ramOkna({ mrzne: true, prsi: false, seed: 23 }) : null;
  R.add(kus(gR, { grunge: 0.1 }));
  ram.add(R, sirka, svetlo, odraz);
  // z hotového rámu se hodí jen námraza a dech
  if (m) {
    for (const q of [...m.g.children]) if ((q as THREE.Mesh).renderOrder < 60) q.removeFromParent();
    m.g.position.z = 0.02;
    ram.add(m.g);
  }
  ram.position.set(...V(w, a, 0, 0, -0.12));
  ram.rotation.y = a;
  ram.visible = false;
  e.scene.add(ram);
  const l1: Lamp = { x: 0, y: 0, z: 0, color: 0xffa24c, int: 0, dist: 5, flicker: 0.1, prio: 200, plamen: true, quiet: true },
    // venku je tma: jediné teplé světlo široko daleko je tohle
    lampy = [l1],
    svet = new THREE.Vector3(),
    n = { ...mixMood(naladaVenku(), OCI, 0.86), hazeA: 0.95, fog: 0.05, vol: 0.32, vig: 0.7, expo: 1.5, snow: naladaOci().snow };
  const okna = postupne(G, w);
  let zni = 0;
  return {
    s: [9, 6],
    nalada: n,
    lampy,
    pred: 0.4,
    kus: 9,
    kraj: [1.6, 0.8],
    tik(t, p, dt) {
      if (!ram.visible) okna.jedno();
      ram.visible = true;
      if (G.floor) G.view.tick(dt);
      const T = p * 9,
        h = hlava(t, 0.7),
        // sirka chytne, dojde ke svíčce a zhasne
        skrt = hladce(1.7, 1.86, T),
        jde = hladceji(2.5, 3.6, T),
        pryc = hladceji(4.3, 5.4, T),
        hori1 = skrt * (1 - hladce(4.45, 4.6, T)),
        hori2 = hladce(3.55, 4.5, T),
        mih = 1 + Math.sin(t * 17) * 0.05 + Math.sin(t * 29 + 1) * 0.04,
        vzplan = 1 + 1.5 * Math.exp(-Math.max(0, T - 1.8) * 5) * skrt;
      if (T > 1.62 && zni < 1) {
        zni = 1;
        audio.sfx('zapalka', { vol: 0.9 });
      }
      if (T > 5.2 && zni < 2) {
        zni = 2;
        audio.sfx('breath', { vol: 0.3, rate: 0.9 });
      }
      // ruka: nejdřív u krabičky, pak ke knotu, pak z obrazu
      const od: V3 = [SX - 0.15, SY + 0.05, SZ - 0.03],
        skok = hladce(1.55, 1.74, T) * 0.05,
        nad: V3 = [SX - 0.1, SY + 0.17 * KS, SZ - 0.07],
        spicka =
          T < 2.5
            ? mezi([od[0] - 0.04 + skok, od[1] - 0.012, od[2]], nad, hladceji(1.74, 2.4, T))
            : mezi(mezi(nad, [knot[0], knot[1] + 0.004, knot[2] - 0.002], jde), [SX - 0.5, SY - 0.02, SZ - 0.3], pryc);
      // ruka přichází zprava zdola; hrot sirky je tam, kde má být plamen
      R.rotation.set(0.2, -0.72 + 0.1 * jde, 0.16 + 0.2 * jde);
      R.updateMatrix();
      svet.set(...hlavicka).applyEuler(R.rotation);
      R.position.set(spicka[0] - svet.x + Math.sin(t * 9) * 0.0012, spicka[1] - svet.y + Math.sin(t * 7 + 1) * 0.0014, spicka[2] - svet.z);
      R.visible = T > 0.9 && pryc < 1;
      const S1 = hori1 * vzplan * (0.94 + 0.06 * mih),
        S2 = hori2 * (0.93 + 0.07 * mih);
      sirka.visible = S1 > 0.02;
      svetlo.visible = odraz.visible = S2 > 0.02;
      sirka.setMatrixAt(0, mat4.makeScale(S1 || 1, S1 || 1, 1).setPosition(...spicka));
      svetlo.setMatrixAt(0, mat4.makeScale(S2 || 1, S2 || 1, 1).setPosition(...knot));
      // ve skle se plamen odráží
      odraz.setMatrixAt(0, mat4.makeScale(S2 * 0.8 || 1, S2 * 0.8 || 1, 1).setPosition(knot[0] + 0.02, knot[1] + 0.01, 0.42));
      sirka.instanceMatrix.needsUpdate = svetlo.instanceMatrix.needsUpdate = odraz.instanceMatrix.needsUpdate = true;
      const sila = Math.max(hori1 * vzplan * 0.75, hori2),
        kde = mezi(spicka, knot, hori1 > 0.4 && hori2 < 0.5 ? 0 : hladce(0.3, 0.8, hori2));
      z1.position.set(kde[0], kde[1] + 0.03, kde[2] - 0.01);
      z1.scale.setScalar(0.34 + 0.12 * sila);
      z1.material.opacity = 0.34 * sila * mih;
      z2.position.set(kde[0] + 0.02, kde[1] + 0.04, 0.05);
      z2.scale.setScalar(0.85);
      z2.material.opacity = 0.1 * sila * mih;
      // skutečné světlo je kousek před plamenem, ať nepřepálí parapet
      svet.set(kde[0] + 0.02, kde[1] + 0.12, kde[2] - 0.14);
      ram.updateMatrixWorld();
      ram.localToWorld(svet);
      l1.x = svet.x;
      l1.y = svet.y;
      l1.z = svet.z;
      l1.int = 0.95 * sila * mih;
      m?.svit(sila * 0.055, Math.max(0, Math.sin(t * 1.85 - 0.6)) ** 2 * (0.6 + 0.4 * sila));
      const zpet = hladce(4.6, 9, T);
      return {
        p: V(w, a, h.x * 0.6 - 0.03, -0.3 + h.y + 0.15 * zpet, -0.98 - 0.3 * zpet),
        l: V(w, a, -0.1 + h.lx * 0.02 + 0.03 * zpet, -0.45 + 0.13 * zpet + h.ly * 0.02, -0.12),
        f: 44,
        roll: h.roll,
        near: 0.12,
        opar: 14,
        dal: 90,
        vlocky: 1.4
      };
    },
    konec() {
      okna.konec();
      e.scene.remove(ram);
      uklid(ram);
    }
  };
}

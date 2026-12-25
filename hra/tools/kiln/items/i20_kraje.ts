// Krajové zboží: co má jen jeden kraj, a čtyři věci, které z něj doma cestou vznikají.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, steel, brass, copper, alu, chrome, paint as pmet, wood, cloth, rubber, bake, paper } from './mats';
import {
  grp,
  put,
  sub,
  lathe,
  ext,
  sweep,
  rbox,
  surf,
  sdf,
  sd,
  warp,
  cyl,
  sph,
  tor,
  cr,
  cnv,
  txt,
  age,
  fb,
  n3,
  ss,
  rng,
  F,
  TAU,
  PI,
  type P3
} from './kit';
import { pl } from './i05_pristroje';
import { bod, rot, tah, kv, kvh, dira, raw } from './i14_zbrane2';
import { kus } from './i08_vyroba';
import { list, roj } from './i10_suroviny';

const osa = (g: THREE.Object3D, s: string, m: any, p: P3 = [0, 0, 0], seg = 48, o: any = {}) => put(g, rot(s, seg, o), m, p, [0, 0, -PI / 2]);
const prkno = (o: any = {}) => wood('#9c7446', '#5f4224', { ps: [0.9, 6, 6], bs: [24, 24, 24], w: 0.5, d: 0.7, r: 0.8, wc: '#cfa877', ...o });
const uhel = (i: number, o: any = {}) =>
  M({ c: ['#0f1013', '#17181c', '#1d1e23'][i % 3], r: 0.4, coat: 0.7, coatR: 0.14, va: 0.5, b: 1, bs: 6, ba: 0.14, w: 0.55, wc: '#aab6c6', wm: 0, wr: 0.24, d: 0.04, sh: 0.4, shc: '#a6bfdb', ...o }); // prettier-ignore
/** Lesklá černá kaluž: ropa, mazut, dehet. */
const cerna = (c = '#0b0a0c', o: any = {}) => M({ c, r: 0.08, coat: 1, coatR: 0.03, va: 0.1, d: 0, ...o });
const kaluz = (g: THREE.Object3D, m: any, B: [number, number, number][]) =>
  put(
    g,
    sdf(
      (x, y, z) => {
        let d = 9;
        for (const [a, b, r] of B) d = sd.u(d, sd.ell(x - a, y, z - b, r, 0.05, r * 0.8), 0.16);
        return Math.max(d, -y);
      },
      [Math.min(...B.map(q => q[0] - q[2])) - 0.1, -0.02, Math.min(...B.map(q => q[1] - q[2])) - 0.1, Math.max(...B.map(q => q[0] + q[2])) + 0.1, 0.09, Math.max(...B.map(q => q[1] + q[2])) + 0.1],
      110
    ),
    m
  ); // prettier-ignore
const cedule = (w: number, h: number, pod: string, f: (c: any, w: number, h: number) => void, seed: number, o: any = {}) =>
  cnv(w, h, (c, W, H) => {
    c.fillStyle = pod;
    c.fillRect(0, 0, W, H);
    f(c, W, H);
    age(c, W, H, seed, { st: 3, scr: 40, fade: 0.4, edge: 0.5, holes: 20, ...o });
  });

// ——— sever: důlní vozík s lesklým uhlím ———
I.vorkut = () => {
  const g = grp(),
    ko = pmet('#7d2f1d', { w: 0.8, ru: 0.55, d: 0.7, sc: 0.8, wc: '#a9a196' }),
    ram = raw({ c: '#4c4a48', ru: 0.5 }),
    K = [kus(1, 1.1, 0.9, 1), kus(2, 1, 1, 1.1), kus(3, 1.15, 0.85, 0.95), kus(4), kus(5, 0.95, 1.05, 1.05)],
    r = rng(18);
  // korba rozšířená nahoru, s obrubou a nýty
  const B = ext('M -.62 0 L .62 0 L .92 .82 L -.92 .82 Z', 1.06, 0.03);
  put(g, B, ko, [0, 0.46, 0], [0, 0, 0], 1, { seed: 4 });
  for (const z of [-0.53, 0.53]) put(g, kvh(1.92, 0.09, 0.07, 0.014), ko, [0, 1.27, z]);
  for (const x of [-0.93, 0.93]) put(g, kvh(0.07, 0.09, 1.1, 0.014), ko, [x, 1.27, 0]);
  for (const x of [-0.42, 0, 0.42]) put(g, kvh(0.09, 0.78, 0.05, 0.012), ko, [x, 0.86, 0.545]);
  for (const x of [-0.72, -0.24, 0.24, 0.72]) for (const y of [0.62, 1.14]) put(g, sph(0.026, 14), ko, [x * (0.82 + y * 0.2), y, 0.54]);
  // rám, nárazník, kola se spicemi
  for (const z of [-0.36, 0.36]) put(g, kvh(1.9, 0.12, 0.1, 0.014), ram, [0, 0.4, z]);
  for (const x of [-0.98, 0.98]) put(g, rbox(0.07, 0.2, 0.5, 0.03, 2), ram, [x, 0.42, 0]);
  for (const x of [-0.5, 0.5]) {
    put(g, cyl(0.045, 1.24, 0.01, { seg: 20 }), ram, [x, 0.25, 0], [PI / 2, 0, 0]);
    for (const z of [-0.5, 0.5]) {
      const q = sub(g, [x, 0.25, z], [PI / 2, 0, 0]);
      put(q, rot(`.17 -.05, .2 -.05 .01, .2 .03 .01, .25 .05 .01, .25 .09 .01, .17 .09, .17 -.05`, 44), raw({ c: '#8b8c8c', ru: 0.25 }));
      put(q, cyl(0.075, 0.18, 0.02, { seg: 24 }), ram);
      for (let i = 0; i < 5; i++)
        put(
          q,
          kv(0.045, 0.05, 0.3),
          ram,
          [Math.sin((i * TAU) / 5) * 0.11, 0.02, Math.cos((i * TAU) / 5) * 0.11],
          [0, (i * TAU) / 5, 0],
          [1, 1, 0.62]
        );
    }
  }
  let n = 0;
  const u = (x: number, y: number, z: number, s: number) => put(g, K[n++ % 5], uhel(n), [x, y, z], [r() * 6, r() * 6, r() * 6], s);
  put(g, kv(1.7, 0.02, 0.98), M({ c: '#0b0b0d', r: 1 }), [0, 1.2, 0]);
  for (let i = 0; i < 16; i++)
    u(-0.72 + (i % 6) * 0.29 + r.f(-0.05, 0.05), 1.3 + r.f(0, 0.05), -0.34 + Math.floor(i / 6) * 0.34 + r.f(-0.04, 0.04), r.f(0.42, 0.54));
  for (let i = 0; i < 9; i++) u(-0.5 + (i % 5) * 0.26, 1.52 + r.f(-0.03, 0.05), -0.16 + Math.floor(i / 5) * 0.32, r.f(0.42, 0.54));
  for (const x of [-0.2, 0.16]) u(x, 1.74, 0.02, 0.5);
  u(1.0, 0.16, 0.78, 0.46);
  u(-0.86, 0.12, 0.86, 0.34);
  u(0.66, 0.07, 0.94, 0.18);
  return { g, v: { az: 24, el: 20, rim: 2.6, edge: 0.16, fil: 1.9, env: 1.25, ground: '#8f8a80' } };
};
// ——— koks: šedé porézní kusy, dva ještě žhnou ———
const kok = (seed: number) => {
  const r = rng(seed * 31 + 2),
    D = Array.from({ length: 26 }, () => {
      const a = r() * TAU,
        y = r.f(-0.95, 0.95),
        q = Math.sqrt(1 - y * y) * r.f(0.44, 0.52);
      return [Math.cos(a) * q, y * 0.48, Math.sin(a) * q, r.f(0.03, 0.1)] as const;
    });
  return sdf(
    (x, y, z) => {
      let d = Math.hypot(x, y * 1.1, z) - 0.45 + 0.24 * (fb(x * 3 + seed, y * 3, z * 3, 3) - 0.5);
      for (const [a, b, c, q] of D) d = sd.s(d, sd.sph(x - a, y - b, z - c, q), 0.02);
      return d;
    },
    [-0.6, -0.6, -0.6, 0.6, 0.6, 0.6],
    62
  );
};
I.koks = () => {
  const g = grp(),
    K = [kok(1), kok(2), kok(3), kok(4)],
    r = rng(5),
    se = (i: number) =>
      M({ c: ['#6f7276', '#82868b', '#5f6266'][i % 3], m: 0.35, r: 0.5, va: 0.5, b: 1, bs: 24, ba: 0.4, b2: 13, bs2: 40, ba2: 0.25, w: 0.5, wc: '#dfe4ea', wr: 0.3, d: 0.5, dc: '#121214' }), // prettier-ignore
    zar = M({ c: '#ff7a2a', r: 0.8, b: 1, bs: 20, ba: 0.3, e: '#ff4a08', ei: 0.32, va: 0.6 });
  let n = 0;
  const u = (x: number, y: number, z: number, s: number, m?: any) => put(g, K[n++ % 4], m || se(n), [x, y, z], [r() * 6, r() * 6, r() * 6], s);
  for (let i = 0; i < 7; i++) u(Math.sin((i / 7) * TAU) * 0.66, 0.28, Math.cos((i / 7) * TAU) * 0.5, r.f(0.62, 0.78), i === 1 ? zar : 0);
  for (let i = 0; i < 4; i++) u(Math.sin((i / 4) * TAU + 0.5) * 0.36, 0.7, Math.cos((i / 4) * TAU + 0.5) * 0.28, r.f(0.6, 0.74), i === 0 ? zar : 0);
  u(0.02, 1.08, 0, 0.66);
  u(1.04, 0.14, 0.56, 0.34);
  u(-0.96, 0.12, 0.66, 0.28);
  u(0.36, 0.09, 1.0, 0.2, zar);
  u(-0.3, 0.07, 1.02, 0.17);
  return { g, v: { az: 14, el: 24, rim: 2.4, edge: 0.3, env: 1.2 } };
};
// ——— dehet: dřevěný soudek se štětkou ———
I.dehet = () => {
  const g = grp(),
    dr = wood('#7a5130', '#3c2412', { ps: [6, 0.9, 6], w: 0.5, d: 0.8, r: 0.62 }),
    ob = raw({ c: '#5b5a58', ru: 0.4 }),
    R = (y: number) => 0.5 + 0.12 * Math.sin((y / 1.1) * PI),
    de = cerna('#120c09');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      w = (TAU / 16) * 0.47;
    put(g, surf((u, v) => [Math.sin(a + (u - 0.5) * 2 * w) * (R(v * 1.1) + 0.02), v * 1.1, Math.cos(a + (u - 0.5) * 2 * w) * (R(v * 1.1) + 0.02)], 5, 14, { th: 0.06 }), dr, [0, 0, 0], [0, 0, 0], 1, { seed: i }); // prettier-ignore
  }
  put(g, lathe([[0, 0.04], [0.48, 0.04], ...Array.from({ length: 9 }, (_, i) => [R((i / 8) * 1.02) - 0.03, 0.04 + (i / 8) * 1.0]), [0, 1.0]], { seg: 60 }), dira); // prettier-ignore
  for (const y of [0.14, 0.4, 0.7, 0.97]) put(g, lathe([[R(y - 0.035) + 0.03, y - 0.035], [R(y - 0.035) + 0.055, y - 0.035, 0.008], [R(y + 0.035) + 0.055, y + 0.035, 0.008], [R(y + 0.035) + 0.03, y + 0.035]], { seg: 80 }), ob); // prettier-ignore
  put(g, cyl(0.5, 0.05, 0.01), de, [0, 0.98, 0]);
  // stékající pramínky
  for (const [a, l, q] of [
    [0.5, 0.52, 0.05],
    [0.24, 0.8, 0.06],
    [-0.32, 0.4, 0.045],
    [0.9, 0.66, 0.05]
  ] as const) {
    const P: P3[] = [[Math.sin(a) * 0.46, 1.03, Math.cos(a) * 0.46]];
    for (let i = 0; i <= 5; i++)
      P.push([Math.sin(a) * (R(1.1 - (i / 5) * l) + 0.075), 1.09 - (i / 5) * l, Math.cos(a) * (R(1.1 - (i / 5) * l) + 0.075)]);
    put(g, tah(P, q, { rs: 16, cap: 'round', s: (t: number) => 0.7 + 0.6 * ss(0.8, 1, t) }, 40), de);
  }
  // štětka
  const s = sub(g, [0.04, 1.0, -0.02], [0.24, 0, -0.42]);
  put(s, tah('0 .0 0, 0 .6 0, .01 1.05 0', 0.045, { rs: 16, cap: 'round' }, 20), prkno());
  put(s, cyl(0.12, 0.16, 0.02, { seg: 30 }), ob, [0, 0.16, 0]);
  put(s, rot('0 -.2, .13 -.18 .03, .11 .1 .02, 0 .1', 30), de);
  const T = cedule(700, 340, '#d8c79a', (c, w, h) => txt(c, 'ДЁГОТЬ', w / 2, h * 0.53, 170, '#2a1a0e', { f: F.r, max: 600 }), 9);
  put(g, surf((u, v) => { const a = (u - 0.5) * 1.05 - 0.06, y = 0.42 + v * 0.28; return [Math.sin(a) * (R(y) + 0.05), y, Math.cos(a) * (R(y) + 0.05)]; }, 40, 8), mod(paper('#d8c79a'), { tex: T, tm: 0 })); // prettier-ignore
  kaluz(g, de, [[0.42, 0.62, 0.36], [0.72, 0.44, 0.2]]); // prettier-ignore
  return { g, v: { az: 16, el: 24, env: 1.2 } };
};
// ——— mazut: nízký černý sud s červeným pásem a víkem na zemi ———
I.mazut = () => {
  const g = grp(),
    R = 0.74,
    H = 0.98,
    pt = pmet('#2a2a2c', { w: 0.7, ru: 0.4, d: 0.6, sc: 0.9, wc: '#8f8c86' }),
    de = cerna('#0d0909');
  put(g, lathe([[0, 0.02], [R - 0.02, 0.02, 0.01], [R, 0.05, 0.01], [R, 0.3, 0.01], [R + 0.035, 0.34, 0.02], [R, 0.38, 0.01], [R, 0.64, 0.01], [R + 0.035, 0.68, 0.02], [R, 0.72, 0.01], [R, H], [R - 0.03, H], [R - 0.03, 0.1], [0, 0.1]], { seg: 120, k: 4 }), pt, [0, 0, 0], [0, 0, 0], 1, { seed: 6 }); // prettier-ignore
  for (const y of [0.035, H]) {
    const t = tor(R, 0.028, 120, 12);
    t.rotateX(PI / 2).translate(0, y, 0);
    put(g, t, mod(pt, { w: 0.9 }));
  }
  put(g, cyl(R - 0.03, 0.06, 0.01, { seg: 80 }), de, [0, H - 0.1, 0]);
  put(g, sdf((x, y, z) => sd.u(sd.ell(x - 0.1, y, z - 0.04, 0.3, 0.07, 0.26), sd.ell(x + 0.24, y, z + 0.2, 0.16, 0.05, 0.15), 0.1), [-0.5, -0.1, -0.45, 0.5, 0.1, 0.4], 70), de, [0, H - 0.08, 0]); // prettier-ignore
  for (const [a, l, q] of [
    [1.12, 0.5, 0.055],
    [1.36, 0.86, 0.065],
    [-0.62, 0.36, 0.05]
  ] as const) {
    const P: P3[] = [
      [Math.sin(a) * (R - 0.12), H - 0.06, Math.cos(a) * (R - 0.12)],
      [Math.sin(a) * R, H + 0.04, Math.cos(a) * R]
    ];
    for (let i = 1; i <= 4; i++) P.push([Math.sin(a) * (R + 0.04), H - (i / 4) * l, Math.cos(a) * (R + 0.04)]);
    put(g, tah(P, q, { rs: 16, cap: 'round', s: (t: number) => 0.75 + 0.55 * ss(0.8, 1, t) }, 40), de);
  }
  const T = cedule(1300, 300, '#a92c1c', (c, w, h) => { c.fillStyle = '#e8dcc0'; c.fillRect(0, 14, w, 12); c.fillRect(0, h - 26, w, 12); txt(c, 'МАЗУТ М-100', w / 2, h * 0.53, 170, '#efe3c6', { f: F.r, max: 1000 }); }, 12, { holes: 40, scr: 90 }); // prettier-ignore
  put(g, surf((u, v) => { const a = (u - 0.5) * 2.1 + 0.24, y = 0.4 + v * 0.22; return [Math.sin(a) * (R + 0.005), y, Math.cos(a) * (R + 0.005)]; }, 90, 6), mod(pt, { tex: T, tm: 0, w: 0.2 })); // prettier-ignore
  // víko opřené o bok
  const v = sub(g, [-0.98, 0.0, 0.36], [0, 0.5, 0]);
  put(v, rot('0 0, .7 0 .02, .74 .05 .02, .7 .06 .01, .66 .03 .01, 0 .03', 80), mod(pt, { ru: 0.55 }), [0, 0.58, 0.0], [0, 0, 1.2], 0.82);
  kaluz(g, de, [[0.56, 0.78, 0.38], [0.94, 0.52, 0.26], [0.2, 0.96, 0.22]]); // prettier-ignore
  return { g, v: { az: 14, el: 30, env: 1.25 } };
};
// ——— surová ropa: ležící sud na lyžinách, z kohoutu teče ———
I.surova = () => {
  const g = grp(),
    R = 0.56,
    L = 1.7,
    pt = pmet('#c08a22', { w: 0.75, ru: 0.45, d: 0.7, sc: 0.9 }),
    de = cerna('#0c0b0b'),
    s = sub(g, [0, 0.86, -0.1], [0, 0, 0]);
  const rib = (y: number) => `${R} ${y - 0.045} .015, ${R + 0.035} ${y} .025, ${R} ${y + 0.045} .015`;
  osa(s, `0 ${-L / 2}, ${R - 0.03} ${-L / 2} .01, ${R} ${-L / 2 + 0.03} .01, ${rib(-0.3)}, ${rib(0.3)}, ${R} ${L / 2 - 0.03} .01, ${R - 0.03} ${L / 2} .01, 0 ${L / 2}`, pt, [0, 0, 0], 120); // prettier-ignore
  for (const x of [-L / 2, L / 2]) {
    const t = tor(R + 0.004, 0.026, 110, 12);
    t.rotateY(PI / 2).translate(x, 0, 0);
    put(s, t, mod(pt, { w: 0.9 }));
  }
  // sedla z trámků
  for (const x of [-0.52, 0.52]) {
    put(g, kvh(0.16, 0.26, 1.2, 0.02), prkno(), [x, 0.2, -0.1], [0, 0, 0], 1, { seed: x * 9 });
    for (const z of [-0.6, 0.42])
      put(g, ext('M -.12 0 L .12 0 L .12 .1 L -.12 .24 Z', 0.16, 0.01), prkno(), [x, 0.32, z], [0, z < 0 ? -PI / 2 : PI / 2, 0]);
  }
  for (const z of [-0.52, 0.32]) put(g, kvh(1.9, 0.12, 0.16, 0.02), prkno(), [0, 0.06, z]);
  // kohout v čele a pramen
  const k = sub(g, [L / 2, 0.52, -0.1]);
  osa(k, '0 0, .09 0 .01, .09 .05 .01, .055 .06, .055 .28, .07 .29 .01, .07 .36 .01, 0 .36', brass, [0, 0, 0], 30);
  put(k, cyl(0.07, 0.18, 0.02, { seg: 24 }), brass, [0.2, 0.02, 0]);
  put(k, tah('.2 .1 -.13, .2 .16 0, .2 .1 .13', 0.024, { rs: 12, cap: 'round' }, 20), pmet('#a92c1c'));
  put(k, tah('.35 .0 0, .42 -.02 0, .43 -.14 0, .43 -.5 0', 0.045, { rs: 16, cap: 'round', s: (t: number) => 1 - 0.35 * t }, 30), de);
  kaluz(g, de, [[1.3, -0.05, 0.44], [0.98, 0.42, 0.34], [1.62, 0.3, 0.24]]); // prettier-ignore
  const T = cedule(900, 420, '#e2d3a6', (c, w, h) => { txt(c, 'СЫРАЯ', w / 2, h * 0.3, 150, '#1d1a14', { f: F.r, max: 760 }); txt(c, 'НЕФТЬ', w / 2, h * 0.7, 170, '#1d1a14', { f: F.r, max: 780 }); }, 21); // prettier-ignore
  put(s, surf((u, v) => { const a = 1.62 - v * 0.84; return [(u - 0.5) * 0.52, Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006)]; }, 10, 30), mod(pt, { tex: T, tm: 0, w: 0.2 }), [0, 0, 0]); // prettier-ignore
  return { g, v: { az: 32, el: 20, env: 1.2 } };
};
// ——— stred: hlaveň s děrovaným pláštěm na dřevěných kozlících ———
I.hlaven = () => {
  const g = grp(),
    o = sub(g, [-1.06, 0.36, 0], [0, 0, 0.46], [0.74, 1.5, 1.5]),
    br = M({ c: '#59616b', m: 1, r: 0.28, va: 0.3, sc: 0.5, w: 0.6, wc: '#d6dadd', wr: 0.24, d: 0.3, ru: 0.06, b: 1, bs: 60, ba: 0.03 });
  osa(
    o,
    '0 0, .1 0 .01, .1 .1 .01, .16 .12 .01, .16 .42 .02, .12 .46 .01, .09 .48, .085 2.7, .13 2.76 .02, .15 3.05 .02, .12 3.08 .01, .05 3.08, .05 2.9, 0 2.9',
    br,
    [0, 0, 0],
    60
  );
  // plášť s otvory
  const S = new THREE.Shape();
  S.moveTo(0, 0)
    .lineTo(1.72, 0)
    .lineTo(1.72, TAU * 0.2)
    .lineTo(0, TAU * 0.2)
    .closePath();
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 6; j++) {
      const x = 0.14 + i * 0.205 + (j % 2) * 0.1;
      if (x > 1.62) continue;
      const q = new THREE.Path();
      q.absellipse(x, ((j + 0.5) / 6) * TAU * 0.2, 0.078, 0.062, 0, TAU, true);
      S.holes.push(q);
    }
  put(
    o,
    warp(ext(S, 0.024, 0.004, { bs: 1, cs: 10 }), (x, y, z) => {
      const a = y / 0.2;
      return [x + 0.56, Math.cos(a) * (0.2 + z), Math.sin(a) * (0.2 + z)];
    }),
    mod(br, { c: '#474d55' })
  );
  put(o, cyl(0.13, 1.7, 0.01), dira, [1.42, 0, 0], [0, 0, PI / 2]);
  for (const x of [0.54, 2.3]) osa(o, '.09 -.03, .225 -.03 .01, .225 .03 .01, .09 .03', br, [x, 0, 0], 50);
  // ucho a muška
  put(o, kvh(0.07, 0.12, 0.03, 0.006), br, [2.9, 0.18, 0]);
  put(o, tah('.98 .2 0, 1.02 .33 0, 1.3 .38 0, 1.58 .33 0, 1.62 .2 0', 0.026, { rs: 14 }, 40), br);
  // kozlíky
  for (const [x, h] of [
    [-0.62, 0.3],
    [0.62, 0.92]
  ] as const) {
    for (const z of [-0.42, 0.42]) for (const s of [-1, 1]) put(g, tah([[x + s * 0.26, 0, z], [x, h + 0.14, z * 0.8]], 0.06, { rs: 4 }, 2), prkno(), [0, 0, 0], [0, 0, 0], 1, { seed: x + z + s }); // prettier-ignore
    put(g, kvh(0.16, 0.12, 0.96, 0.012), prkno(), [x, h, 0]);
  }
  const T = cedule(420, 260, '#e2d3a8', (c, w, h) => { txt(c, 'ТУЛА', w / 2, h * 0.42, 130, '#7a1f14', { f: F.r }); txt(c, 'ОТК', w / 2, h * 0.78, 60, '#2a2118', { f: F.o }); }, 4); // prettier-ignore
  put(g, surf((u, v) => [(u - 0.5) * 0.62, (v - 1) * 0.38, 0.02 * Math.sin(u * 4)], 14, 10, { th: 0.012 }), mod(paper(), { tex: T, tm: 0 }), [0.14, 0.62, 0.5], [0.05, 0.1, -0.12]); // prettier-ignore
  put(g, tah('0 .62 .5, -.02 .8 .42, .0 .98 .24', 0.014, { rs: 6 }, 16), cloth('#b09a6a'));
  return { g, v: { az: 16, el: 20, env: 1.2 } };
};
// ——— povolzi: rám se dvěma nápravami ———
I.podvozek = () => {
  const g = grp(),
    ra = pmet('#8f2f1c', { w: 0.6, ru: 0.25, d: 0.6 }),
    ko = pmet('#c9c4b0', { w: 0.5, ru: 0.2, d: 0.6 }),
    gu = rubber('#242322', { d: 0.6 });
  for (const z of [-0.34, 0.34]) put(g, ext('M -1.6 0 L -.9 0 L -.7 .1 L .75 .1 L .95 0 L 1.7 0 L 1.7 .2 L .95 .2 L .75 .3 L -.7 .3 L -.9 .2 L -1.6 .2 Z', 0.1, 0.012), ra, [0, 0.48, z]); // prettier-ignore
  for (const x of [-1.5, -0.5, 0.35, 1.6]) put(g, kvh(0.1, 0.16, 0.62, 0.012), ra, [x, x === -1.5 || x === 1.6 ? 0.58 : 0.68, 0]);
  put(g, kvh(0.12, 0.26, 1.16, 0.03), ra, [1.78, 0.58, 0]);
  const kolo = (x: number, z: number, dv = false) => {
    const q = sub(g, [x, 0.42, z], [z > 0 ? PI / 2 : -PI / 2, 0, 0]);
    for (const h of dv ? [-0.13, 0.13] : [0]) {
      const p = sub(q, [0, h, 0]);
      put(p, rot('.24 -.11, .3 -.12 .02, .4 -.115 .03, .42 -.06 .02, .42 .06 .02, .4 .115 .03, .3 .12 .02, .24 .11, .24 -.11', 60), gu);
      put(p, roj(kv(0.03, 0.2, 0.05), 26, i => [[Math.sin((i / 26) * TAU) * 0.418, 0, Math.cos((i / 26) * TAU) * 0.418], [0, (i / 26) * TAU, i % 2 ? 0.3 : -0.3], 1]), gu); // prettier-ignore
    }
    put(
      q,
      rot(
        `.25 -.1, .27 ${dv ? 0.2 : 0.09} .01, .22 ${dv ? 0.14 : 0.04} .02, .12 ${dv ? 0.17 : 0.08} .02, .1 ${dv ? 0.26 : 0.16} .02, 0 ${dv ? 0.26 : 0.16}`,
        44
      ),
      ko
    );
    for (let i = 0; i < 6; i++)
      put(q, cyl(0.02, 0.05, 0.006, { seg: 6 }), steel, [Math.sin((i / 6) * TAU) * 0.17, dv ? 0.17 : 0.08, Math.cos((i / 6) * TAU) * 0.17]);
  };
  for (const z of [-0.72, 0.72]) {
    kolo(1.12, z);
    kolo(-0.94, z * 0.98, true);
  }
  put(g, cyl(0.06, 1.3, 0.01, { seg: 24 }), raw({ c: '#4c4d4e' }), [1.12, 0.42, 0], [PI / 2, 0, 0]);
  put(g, cyl(0.09, 1.2, 0.01, { seg: 24 }), raw({ c: '#4c4d4e' }), [-0.94, 0.42, 0], [PI / 2, 0, 0]);
  put(g, sph(0.24, 36), raw({ c: '#565758' }), [-0.94, 0.42, 0], [0, 0, 0], [1, 0.95, 0.9]);
  put(g, tah('-.7 .44 0, 0 .56 0, .5 .62 0', 0.05, { rs: 18 }, 12), raw({ c: '#8a8b8b' }));
  // péra
  for (const [x, z] of [[1.12, 0.34], [1.12, -0.34], [-0.94, 0.34], [-0.94, -0.34]] as const)
    for (let i = 0; i < 4; i++) put(g, tah([[x - 0.46 + i * 0.09, 0.5 - i * 0.03, z], [x, 0.44 - i * 0.035, z], [x + 0.46 - i * 0.09, 0.5 - i * 0.03, z]], 0.02, { rs: 6, s: () => [2.4, 1] }, 12), raw({ c: '#3c3c3d' })); // prettier-ignore
  // nádrž
  osa(g, '0 -.3, .16 -.3 .02, .17 -.26 .01, .17 .26 .01, .16 .3 .02, 0 .3', pmet('#4d5a3a'), [0.1, 0.44, 0.52], 44);
  return { g, v: { az: 34, el: 27 } };
};
// ——— ural: silný pancéřový plát se šrouby a jedním důlkem, který ho neprošel ———
I.plat = () => {
  const g = grp(),
    ze = pmet('#45503a', { w: 0.75, ru: 0.22, d: 0.6, sc: 0.9, r: 0.45, coat: 0.2, wc: '#b2b0a6' }),
    ho = raw({ c: '#8d9294', ru: 0.12 }),
    q = sub(g, [0, 0.0, 0], [-0.2, 0, 0]),
    S = new THREE.Shape();
  S.moveTo(-0.92, 0)
    .lineTo(0.92, 0)
    .lineTo(1.06, 0.2)
    .lineTo(1.06, 1.24)
    .lineTo(0.7, 1.62)
    .lineTo(-0.7, 1.62)
    .lineTo(-1.06, 1.24)
    .lineTo(-1.06, 0.2)
    .closePath();
  const SR: [number, number][] = [[-0.84, 0.2], [0.84, 0.2], [-0.88, 1.12], [0.88, 1.12], [-0.6, 1.44], [0.6, 1.44], [0, 1.46], [0, 0.14], [-0.92, 0.66], [0.92, 0.66]]; // prettier-ignore
  put(
    q,
    warp(ext(S, 0.22, 0.03, { cs: 8 }), (x, y, z) => [x, y, z - 0.08 * x * x]),
    ze,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 3 }
  );
  for (const [x, y] of SR) {
    const z = 0.11 - 0.08 * x * x;
    put(q, cyl(0.095, 0.03, 0.008, { seg: 30 }), ho, [x, y, z + 0.012], [PI / 2, 0, 0]);
    put(q, cyl(0.066, 0.07, 0.014, { seg: 6 }), ho, [x, y, z + 0.05], [PI / 2, 0.3 + x, 0]);
  }
  // důlky po střelách: rozstříknutý lem, holý kov
  for (const [x, y, s] of [
    [0.74, 0.86, 1],
    [0.5, 0.4, 0.7],
    [-0.5, 0.36, 0.8]
  ] as const) {
    const z = 0.11 - 0.08 * x * x;
    put(
      q,
      rot('0 -.02, .05 -.01 .02, .085 .03 .012, .13 .004 .02, .15 0, 0 -.03', 40),
      mod(ho, { c: '#c6c9ca', ru: 0.02 }),
      [x, y, z + 0.004],
      [PI / 2, 0, 0],
      s
    );
    put(q, cyl(0.05, 0.006, 0.001, { seg: 24 }), dira, [x, y, z + 0.004], [PI / 2, 0, 0], s);
  }
  const T = cnv(900, 500, (c, w, h) => {
    txt(c, 'УРАЛ', w / 2, h * 0.36, 260, '#e9dfc2', { f: F.r, max: 760 });
    txt(c, '45 ММ', w / 2, h * 0.78, 130, '#e9dfc2', { f: F.o });
    age(c, w, h, 14, { st: 2, scr: 70, holes: 60, fade: 0.3, edge: 0 });
  });
  put(q, pl(-0.12, 0.92, 0.98, 0.54, 0.122), M({ c: '#e9dfc2', tex: T, tm: 2, r: 0.7, w: 0 }));
  // podpěra a trámek pod ním
  put(g, kvh(2.4, 0.12, 0.3, 0.02), prkno(), [0, 0.0, 0.06]);
  for (const x of [-0.5, 0.5])
    put(
      g,
      tah(
        [
          [x, 0.02, -0.95],
          [x, 1.1, -0.3]
        ],
        0.06,
        { rs: 4 },
        2
      ),
      prkno(),
      [0, 0, 0],
      [0, 0, 0],
      1,
      { seed: x * 8 }
    );
  return { g, v: { az: 20, el: 14 } };
};
// ——— vsibir: cihlově červené zrnité balvany ———
I.bauxit = () => {
  const g = grp(),
    K = [kus(21, 1.15, 0.95, 1), kus(22, 1, 1.05, 1.05), kus(23, 1.2, 0.85, 0.95), kus(24, 0.95, 1.1, 1)],
    m = (i: number) =>
      M({ c: ['#a8442a', '#b9593a', '#93361f'][i % 3], c2: ['#c9764e', '#6e2413', '#cf8a62'][i % 3], pat: 1, ps: [5, 5, 5], pa: 0.7, r: 0.92, va: 0.5, b: 13, bs: 10, ba: 0.5, b2: 1, bs2: 34, ba2: 0.25, w: 0.4, wc: '#f0c7a4', wm: 0, d: 0.4, dc: '#3c140b' }), // prettier-ignore
    r = rng(41);
  let n = 0;
  const u = (x: number, y: number, z: number, s: number) => put(g, K[n++ % 4], m(n), [x, y, z], [r() * 6, r() * 6, r() * 6], s);
  u(-0.1, 0.62, -0.1, 1.5);
  u(0.82, 0.38, 0.32, 0.98);
  u(-0.92, 0.34, 0.42, 0.9);
  u(0.1, 0.24, 0.9, 0.62);
  u(0.52, 1.12, -0.12, 0.62);
  u(-0.62, 1.12, 0.06, 0.5);
  u(1.24, 0.15, 0.86, 0.36);
  u(-0.62, 0.13, 1.06, 0.32);
  // kuličky, které se z rudy drolí
  put(g, roj(sph(0.05, 10), 34, () => { const a = r() * TAU, d = r.f(0.7, 1.36); return [[Math.sin(a) * d, 0.03, 0.3 + Math.cos(a) * d * 0.8], [0, 0, 0], r.f(0.5, 1.3)]; }), m(1)); // prettier-ignore
  return { g, v: { az: 16, el: 26, env: 1.15, fil: 1.3 } };
};
// ——— jakut: osmistěn v kimberlitu a dva broušené ———
I.diamant = () => {
  const g = grp(),
    dia = M({ c: '#f2f8ff', t: 1, ior: 2.0, r: 0.005, va: 0, d: 0, w: 0, ab: [0.1, 0.03, 0.0] }),
    kim = M({
      c: '#3f4c55',
      c2: '#25303a',
      pat: 1,
      ps: [4, 4, 4],
      pa: 0.7,
      r: 0.8,
      va: 0.5,
      b: 1,
      bs: 10,
      ba: 0.35,
      b2: 13,
      bs2: 26,
      ba2: 0.3,
      w: 0.45,
      wc: '#9fb2bf',
      wm: 0,
      d: 0.35
    });
  const bri = lathe(
    [
      [0, -0.43],
      [0.5, 0],
      [0.5, 0.03],
      [0.28, 0.17],
      [0, 0.17]
    ],
    { seg: 12, raw: true, cr: 12 }
  );
  put(g, bri, dia, [0.02, 1.3, 0.1], [0.02, 0.3, 0.1], 1.55);
  put(g, kus(31, 1.25, 0.8, 1.05), kim, [-0.16, 0.34, -0.06], [0.2, 0.7, 0.1], 1.5);
  put(g, kus(33, 1, 0.9, 1), kim, [0.74, 0.28, 0.1], [1.2, 0.3, 0.5], 0.82);
  put(g, kus(34), kim, [-0.92, 0.18, 0.42], [0.4, 1.4, 0.2], 0.52);
  put(g, bri, dia, [0.42, 0.22, 0.96], [1.0, 0.2, 0.5], 0.46);
  put(g, bri, dia, [-0.36, 0.16, 1.02], [2.0, 0.6, -0.5], 0.34);
  put(g, bri, dia, [0.98, 0.14, 0.72], [1.4, 0.3, 0.2], 0.28);
  return { g, v: { az: 12, el: 22, env: 1.7, rim: 2.8, key: 1.2 } };
};
// ——— dalny: lodní kontejner ———
I.lodnik = () => {
  const g = grp(),
    L = 2.9,
    H = 1.24,
    D = 1.16,
    mo = pmet('#1f5a86', { w: 0.65, ru: 0.38, d: 0.6, sc: 0.7 }),
    ra = pmet('#1a4a70', { w: 0.8, ru: 0.45, d: 0.6 }),
    vl = (w: number, h: number, n: number) =>
      surf(
        (u, v) => {
          const t = (u * n) % 1;
          return [(u - 0.5) * w, (v - 0.5) * h, 0.035 * (ss(0.08, 0.2, t) - ss(0.5, 0.62, t))];
        },
        n * 16,
        1,
        { cr: 24 }
      );
  put(g, kv(L - 0.06, H - 0.06, D - 0.08), mo, [0, H / 2 + 0.05, 0]);
  put(g, vl(L - 0.14, H - 0.16, 15), mo, [0, H / 2 + 0.05, D / 2 - 0.045]);
  put(g, vl(L - 0.14, D - 0.12, 15), mo, [0, H + 0.02, 0], [-PI / 2, 0, 0]);
  for (const y of [0.09, H + 0.01]) for (const z of [-D / 2, D / 2]) put(g, kvh(L, 0.09, 0.09, 0.012), ra, [0, y, z]);
  for (const x of [-L / 2, L / 2]) {
    for (const z of [-D / 2, D / 2]) {
      put(g, kvh(0.1, H, 0.1, 0.012), ra, [x, H / 2 + 0.05, z]);
      for (const y of [0.07, H + 0.03]) put(g, kvh(0.15, 0.12, 0.15, 0.016), raw({ c: '#5d6368', ru: 0.4 }), [x, y, z]);
    }
    for (const y of [0.09, H + 0.01]) put(g, kvh(0.09, 0.09, D, 0.012), ra, [x, y, 0]);
  }
  // vrata: dvě křídla se závorami
  for (const z of [-0.27, 0.27]) {
    put(g, kvh(0.05, H - 0.16, 0.5, 0.012), mo, [L / 2 + 0.03, H / 2 + 0.05, z]);
    for (const q of [-0.13, 0.13]) {
      put(g, cyl(0.018, H - 0.12, 0.004, { seg: 12 }), raw({ c: '#a5a8a8', ru: 0.2 }), [L / 2 + 0.085, H / 2 + 0.05, z + q]);
      for (const y of [0.24, 0.62, 1.02]) put(g, kvh(0.05, 0.05, 0.08, 0.008), raw({ c: '#7c8082' }), [L / 2 + 0.08, y, z + q]);
    }
    put(g, kvh(0.03, 0.03, 0.22, 0.008), raw({ c: '#c2c4c4' }), [L / 2 + 0.11, 0.56, z]);
  }
  const T = cnv(1500, 520, (c, w, h) => {
    txt(c, 'ВЛАДИВОСТОК', w / 2, h * 0.36, 190, '#f0e8d2', { f: F.r, max: 1380 });
    txt(c, 'МОРСКОЙ ПОРТ', w / 2, h * 0.76, 110, '#f0e8d2', { f: F.o, sp: 6, max: 900 });
    age(c, w, h, 24, { st: 2, scr: 90, holes: 90, fade: 0.3, edge: 0 });
  });
  put(g, pl(-0.1, H / 2 + 0.1, 2.1, 0.72, D / 2 + 0.002), M({ c: '#f0e8d2', tex: T, tm: 2, r: 0.7, w: 0 }));
  return { g, v: { az: 36, el: 22 } };
};
// ——— jih: žací lišta s prsty a noži ———
I.lista = () => {
  const g = grp(),
    q = sub(g, [0, 0.3, 0], [0, 0, 0]),
    ce = pmet('#b5321e', { w: 0.6, ru: 0.2, d: 0.55 }),
    no = raw({ c: '#c3c8ca', ru: 0.08, r: 0.24 }),
    N = 11,
    W = 3.1;
  put(q, kvh(W, 0.16, 0.26, 0.02), ce, [0, 0, -0.1]);
  put(q, kvh(W, 0.05, 0.4, 0.01), raw({ c: '#6c6f71', ru: 0.2 }), [0, 0.06, 0.1]);
  const pr = ext('M -.055 0 L .055 0 L .04 .42 L .012 .66 L -.012 .66 L -.04 .42 Z', 0.1, 0.02),
    nz = ext('M -.135 0 L .135 0 L .05 .4 L -.05 .4 Z', 0.02, 0.008, { bs: 1 });
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) - 0.5) * (W - 0.2);
    put(q, pr, ce, [x, 0.03, 0.16], [PI / 2, 0, 0], 1, { seed: i });
    if (i < N - 1) put(q, nz, no, [x + (W - 0.2) / (N - 1) / 2, 0.105, 0.2], [PI / 2, 0, 0], 1, { seed: i + 40 });
    put(q, cyl(0.032, 0.05, 0.008, { seg: 6 }), steel, [x, 0.1, 0.05]);
  }
  put(q, kvh(W - 0.1, 0.025, 0.07, 0.005), no, [0, 0.12, 0.2]);
  // pohon: setrvačník s ojnicí, rukojeť pera
  const s = sub(q, [-W / 2 - 0.06, 0.24, -0.22]);
  osa(s, '0 -.05, .32 -.05 .02, .34 0 .02, .32 .05 .02, .24 .03 .01, .1 .03 .01, .09 .1 .01, 0 .1', ce, [0, 0.06, 0], 50);
  put(s, tah('-.1 .2 .1, .12 .06 .3, .3 -.1 .42', 0.03, { rs: 14 }, 10), no);
  put(q, tah(`${W / 2} 0 -.1, ${W / 2 + 0.1} .3 -.06, ${W / 2 + 0.05} .62 .1`, 0.04, { rs: 16, cap: 'round' }, 24), ce);
  // klasy, které na liště zůstaly
  const kl = M({ c: '#dcae4c', c2: '#a97a28', pat: 1, ps: 6, pa: 0.4, r: 0.75, va: 0.3, d: 0.2, sh: 0.2, shc: '#ffe6a0' });
  const r = rng(12);
  for (let i = 0; i < 7; i++) {
    const x = r.f(-1.1, 1.2),
      a = r.f(-0.6, 0.6),
      k = sub(q, [x, 0.14, 0.1], [r.f(0.6, 1.1), a, r.f(-0.5, 0.5)]);
    put(k, tah('0 0 0, .02 .4 0, .06 .74 0', 0.013, { rs: 6 }, 10), kl);
    put(
      k,
      roj(sph(0.05, 10), 14, j => [
        [0.06 + (j % 2 ? 0.032 : -0.032), 0.74 + j * 0.026, 0.01],
        [0, 0, 0],
        [0.75, 1.15, 0.75]
      ]),
      kl
    );
  }
  // podložené trámky
  for (const x of [-1.0, 1.0]) put(g, kvh(0.2, 0.2, 0.7, 0.02), prkno(), [x, 0.1, -0.05], [0, 0.1 * x, 0], 1, { seed: x * 5 });
  return { g, v: { az: 24, el: 32 } };
};
// ——— ukraj: hvězdicový motor na stojanu ———
I.letmotor = () => {
  const g = grp(),
    N = 9,
    q = sub(g, [0, 1.28, 0]),
    al = mod(alu, { c: '#b2b6b8', r: 0.38, d: 0.55 }),
    ce = pmet('#25282b', { w: 0.45, ru: 0.06 }),
    vy = raw({ c: '#8a6a52', ru: 0.4 });
  const zf = (s: string, m: any, z = 0, seg = 50) => put(q, rot(s, seg), m, [0, 0, z], [PI / 2, 0, 0]);
  zf('0 -.36, .34 -.36 .03, .4 -.26 .03, .4 .2 .04, .34 .3 .05, .26 .42 .05, .16 .56 .04, 0 .56', al);
  for (let i = 0; i < N; i++) {
    const c = sub(q, [0, 0, 0], [0, 0, (i / N) * TAU]);
    put(c, cyl(0.15, 0.34, 0.01, { seg: 30 }), ce, [0, 0.56, 0]);
    for (let j = 0; j < 8; j++) put(c, cyl(0.2, 0.014, 0.004, { seg: 34 }), ce, [0, 0.44 + j * 0.042, 0]);
    put(c, rbox(0.38, 0.2, 0.36, 0.07, 3), al, [0, 0.86, 0]);
    for (let j = 0; j < 4; j++) put(c, rbox(0.42, 0.014, 0.38, 0.006, 1), al, [0, 0.8 + j * 0.045, 0]);
    // tyčky rozvodu, víčka ventilů, svíčky
    for (const s of [-1, 1]) {
      put(
        c,
        tah(
          [
            [s * 0.06, 0.34, 0.26],
            [s * 0.13, 0.84, 0.24]
          ],
          0.02,
          { rs: 10 },
          2
        ),
        chrome
      );
      put(c, rbox(0.1, 0.12, 0.17, 0.03, 2), ce, [s * 0.13, 0.98, 0.1]);
    }
    put(c, cyl(0.026, 0.12, 0.006, { seg: 12 }), brass, [0, 0.86, 0.22], [PI / 2, 0, 0]);
    put(
      c,
      tah(
        [
          [0, 0.86, 0.28],
          [0.07, 0.66, 0.4],
          [0.1, 0.42, 0.36]
        ],
        0.014,
        { rs: 8 },
        14
      ),
      rubber('#7a2a1a')
    );
    put(
      c,
      tah(
        [
          [0.12, 0.9, -0.18],
          [0.16, 0.78, -0.34],
          [0.2, 0.6, -0.4]
        ],
        0.055,
        { rs: 14 },
        14
      ),
      vy
    );
  }
  put(q, tor(0.62, 0.075, 80, 14), vy, [0, 0, -0.42]);
  // hřídel vrtule
  zf('0 .5, .1 .5 .01, .1 .78 .01, .07 .8, .07 .96 .01, 0 .96', chrome);
  for (let i = 0; i < 8; i++)
    put(q, cyl(0.022, 0.04, 0.004, { seg: 6 }), steel, [Math.sin((i / 8) * TAU) * 0.27, Math.cos((i / 8) * TAU) * 0.27, 0.42], [PI / 2, 0, 0]);
  const T = cnv(300, 300, (c, w, h) => { c.fillStyle = '#c23a22'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, TAU); c.fill(); txt(c, 'АИ', w / 2, h * 0.54, 150, '#f2e6c4', { f: F.r }); }); // prettier-ignore
  put(q, pl(0, -0.17, 0.17, 0.17, 0.37), M({ c: '#c23a22', tex: T, tm: 2, r: 0.4, coat: 0.4 }));
  // stojan
  for (const x of [-0.62, 0.62]) {
    put(
      g,
      tah(
        [
          [x, 0.05, 0.62],
          [x * 0.52, 1.0, -0.36]
        ],
        0.05,
        { rs: 4 },
        2
      ),
      pmet('#d39a22')
    );
    put(
      g,
      tah(
        [
          [x, 0.05, -0.82],
          [x * 0.52, 1.0, -0.4]
        ],
        0.05,
        { rs: 4 },
        2
      ),
      pmet('#d39a22')
    );
    put(g, kvh(0.1, 0.08, 1.7, 0.012), pmet('#d39a22'), [x, 0.05, -0.1]);
  }
  put(g, kvh(1.4, 0.08, 0.1, 0.012), pmet('#d39a22'), [0, 0.05, 0.6]);
  return { g, v: { az: 24, el: 12 } };
};
// ——— pobalti: křemenný krystal v držáku ———
I.krystal = () => {
  const g = grp(),
    kr = M({ c: '#dff1ff', t: 1, ior: 1.55, r: 0.01, va: 0, d: 0, w: 0, ab: [0.34, 0.1, 0.02] }),
    kr2 = mod(kr, { ab: [0.5, 0.16, 0.03] });
  const spi = (h: number, r: number) =>
    lathe([[0, 0], [r * 0.96, 0], [r, h * 0.12], [r * 0.94, h * 0.72], [0.02, h], [0, h]], { seg: 6, raw: true, cr: 10 }); // prettier-ignore
  put(g, spi(1.7, 0.33), kr, [0.0, 0.36, 0], [0.05, 0.3, 0.06]);
  put(g, spi(1.15, 0.23), kr2, [0.3, 0.36, 0.1], [0.2, 0.1, -0.42]);
  put(g, spi(1.0, 0.22), kr, [-0.3, 0.36, 0.08], [0.16, 0.7, 0.46]);
  put(g, spi(0.72, 0.17), kr2, [0.1, 0.36, 0.26], [0.6, 0.2, -0.12]);
  put(g, spi(0.6, 0.14), kr, [-0.14, 0.36, 0.28], [0.7, 0.4, 0.3]);
  // mosazná objímka s bakelitovou paticí a dvěma kolíky
  put(g, rot('0 .2, .56 .2 .02, .58 .26 .02, .5 .4 .03, .42 .44 .02, .3 .38, 0 .38', 70), mod(brass, { ru: 0 }));
  put(g, rot('0 .02, .62 .02 .03, .66 .08 .03, .62 .2 .03, 0 .2', 70), bake('#2a1a14'));
  for (let i = 0; i < 6; i++)
    put(g, cyl(0.036, 0.04, 0.008, { seg: 18 }), brass, [Math.sin((i / 6) * TAU) * 0.53, 0.26, Math.cos((i / 6) * TAU) * 0.53]);
  const T = cedule(500, 170, '#e7dcc0', (c, w, h) => txt(c, 'КВАРЦ  Рига', w / 2, h * 0.55, 88, '#23303c', { f: F.o, max: 440 }), 7, { scr: 8 });
  put(g, surf((u, v) => { const a = (u - 0.5) * 0.95; return [Math.sin(a) * 0.665, 0.055 + v * 0.11, Math.cos(a) * 0.665]; }, 30, 4), mod(paper('#e7dcc0'), { tex: T, tm: 0 })); // prettier-ignore
  for (const x of [-0.24, 0.24])
    put(
      g,
      tah(
        [
          [x + 0.6, 0.05, 0.5],
          [x + 0.9, 0.03, 0.72],
          [x + 1.02, 0.03, 0.5]
        ],
        0.022,
        { rs: 10, cap: 'round' },
        24
      ),
      copper
    );
  return { g, v: { az: 8, el: 18, env: 1.6, rim: 2.8 } };
};
// ——— kavkaz: bednička sazenic ———
I.sazenice = () => {
  const g = grp(),
    dr = prkno(),
    ze = M({ c: '#3b2616', c2: '#5a3c22', pat: 1, ps: 8, pa: 0.6, r: 1, va: 0.4, b: 1, bs: 14, ba: 0.6, b2: 13, bs2: 30, ba2: 0.4, d: 0.2 }),
    li = (i: number) => M({ c: ['#3f8a34', '#57a53f', '#2f7430'][i % 3], c2: '#1f5426', pat: 1, ps: 4, pa: 0.35, r: 0.34, coat: 0.3, coatR: 0.2, va: 0.3, sh: 0.15, shc: '#d6f2a0', d: 0.1, w: 0 }), // prettier-ignore
    st = M({ c: '#6b4a2a', r: 0.8, b: 1, bs: 20, ba: 0.3 }),
    r = rng(33);
  put(g, kvh(2.3, 0.06, 1.1, 0.01), dr, [0, 0.05, 0]);
  for (const z of [-0.55, 0.55])
    for (const y of [0.17, 0.39]) put(g, kvh(2.36, 0.19, 0.05, 0.012), dr, [0, y, z], [0, 0, 0.004], 1, { seed: y * 30 + z });
  for (const x of [-1.15, 1.15]) for (const y of [0.17, 0.39]) put(g, kvh(0.05, 0.19, 1.1, 0.012), dr, [x, y, 0], [0, 0, 0], 1, { seed: y * 20 + x });
  for (const x of [-1.12, 1.12]) for (const z of [-0.52, 0.52]) put(g, kvh(0.08, 0.5, 0.08, 0.01), dr, [x, 0.25, z]);
  put(
    g,
    warp(rbox(2.24, 0.12, 1.04, 0.03, 12), (x, y, z) => [x, y + (y > 0 ? 0.05 * (n3(x * 5, z * 5, 2) - 0.5) : 0), z]),
    ze,
    [0, 0.42, 0]
  );
  let n = 0;
  const ker = (x: number, z: number, h: number, m: number) => {
    const k = sub(g, [x, 0.46, z], [r.f(-0.08, 0.08), r() * 6, r.f(-0.08, 0.08)]);
    put(k, tah(`0 0 0, .02 ${h * 0.4} .01, -.01 ${h} 0`, 0.028, { rs: 8, s: (t: number) => 1 - 0.5 * t }, 14), st);
    for (let i = 0; i < m; i++) {
      const a = i * 2.4,
        y = h * (0.28 + (i / m) * 0.74),
        l = 0.42 - 0.16 * (i / m);
      put(k, list([[0, y, 0], [Math.sin(a) * l * 0.5, y + 0.14, Math.cos(a) * l * 0.5], [Math.sin(a) * l, y + 0.1, Math.cos(a) * l]], 0.115 - 0.03 * (i / m), { up: [0, 1, 0], lo: 0.22 }), li(n++), [0, 0, 0], [0, 0, 0], 1, { seed: n }); // prettier-ignore
    }
  };
  ker(-0.78, -0.2, 0.72, 9);
  ker(-0.3, 0.22, 0.58, 8);
  ker(-0.2, -0.3, 0.86, 10);
  ker(-0.86, 0.3, 0.5, 7);
  ker(0.18, 0.28, 0.5, 7);
  // réva u tyčky s hroznem
  put(g, tah('.62 .4 -.1, .62 1.86 -.1', 0.035, { rs: 12 }, 2), dr);
  put(g, tah('.72 .44 .06, .56 .7 -.02, .7 .95 -.04, .52 1.2 -.12, .7 1.45 -.1, .58 1.72 -.08', 0.03, { rs: 10 }, 60), st);
  for (const [x, y, z, a] of [
    [0.7, 0.82, 0.02, 0.9],
    [0.5, 1.1, 0, -0.9],
    [0.74, 1.34, 0, 0.7],
    [0.52, 1.56, 0, -0.6],
    [0.64, 1.78, 0, 0.3]
  ] as const) {
    // list révy: pět laloků
    for (const b of [-1.15, -0.55, 0, 0.55, 1.15]) {
      const c = a * 0.7 + b,
        l = 0.3 - Math.abs(b) * 0.07;
      put(g, list([[x, y, z], [x + Math.sin(c) * l * 0.5, y + Math.cos(c) * l * 0.42, z + 0.09], [x + Math.sin(c) * l, y + Math.cos(c) * l * 0.8, z + 0.07]], 0.1, { up: [0, 0, 1], lo: 0.12 }), li(n++), [0, 0, 0], [0, 0, 0], 1, { seed: n }); // prettier-ignore
    }
  }
  const hr = M({ c: '#5a1f4c', r: 0.24, coat: 0.5, coatR: 0.1, va: 0.4, sh: 0.3, shc: '#c9a8d6', d: 0 });
  put(g, roj(sph(0.062, 16), 30, i => { const t = i / 30, a = i * 2.4, q = 0.15 * Math.sqrt(1 - t); return [[0.82 + Math.sin(a) * q, 1.12 - t * 0.4, 0.14 + Math.cos(a) * q], [0, 0, 0], r.f(0.85, 1.1)]; }), hr); // prettier-ignore
  return { g, v: { az: 16, el: 22, env: 1.2, fil: 1.4 } };
};
// ——— kazach: raketový motor naležato na kolébce ———
I.tryska = () => {
  const g = grp(),
    q = sub(g, [0.1, 0.82, 0], [0, 0, -0.06]),
    bi = pmet('#e6e0d0', { w: 0.45, ru: 0.12, d: 0.5 }),
    ce = pmet('#b5321e', { w: 0.4, ru: 0.06 }),
    me = mod(copper, { c: '#c9773f', r: 0.26, d: 0.35, w: 0.5, wc: '#ffd0a0' });
  // zvon
  const zv: P3[] = [
    [0.2, 0, 0],
    [0.26, 0.16, 0],
    [0.42, 0.44, 0],
    [0.58, 0.82, 0],
    [0.66, 1.2, 0]
  ];
  put(q, lathe([...cr(zv, 30).map(p => [p.x, p.y]), ...cr(zv, 30).reverse().map(p => [p.x - 0.03, p.y + 0.001])], { seg: 100, raw: true }), me, [0.32, 0, 0], [0, 0, -PI / 2]); // prettier-ignore
  for (const t of [0.24, 0.5, 0.76, 1]) {
    const p = cr(zv, 30)[Math.round(t * 30)],
      o = tor(p.x + 0.01, 0.022, 90, 10);
    o.rotateY(PI / 2).translate(0.32 + p.y, 0, 0);
    put(q, o, raw({ c: '#8a8d8f' }));
  }
  // chladicí trubičky po zvonu
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU;
    put(
      q,
      tah(
        cr(zv, 9).map(p => [0.32 + p.y, Math.cos(a) * (p.x + 0.006), Math.sin(a) * (p.x + 0.006)] as P3),
        0.016,
        { rs: 6 },
        12
      ),
      me
    );
  }
  // komora, čerpadlo, potrubí
  osa(q, '0 -.72, .2 -.7 .08, .34 -.56 .08, .36 -.1 .06, .24 .22 .06, .2 .34, 0 .34', bi, [0, 0, 0], 70);
  osa(q, '.3 -.06, .375 -.06 .01, .375 .04 .01, .3 .04', ce, [-0.3, 0, 0], 70);
  osa(q, '0 -.3, .24 -.3 .02, .26 -.2 .02, .26 .1 .03, .16 .2 .03, 0 .2', raw({ c: '#7d8386', ru: 0.1 }), [-0.36, 0.5, 0.1], 44);
  put(q, tah('-.2 .5 .1, .1 .56 .14, .34 .5 .2, .46 .34 .2', 0.075, { rs: 18 }, 40), raw({ c: '#b0b4b6', ru: 0.05 }));
  put(q, tah('-.66 .5 .1, -.86 .4 .1, -.9 .14 .06, -.72 .02 0', 0.07, { rs: 18 }, 40), raw({ c: '#b0b4b6', ru: 0.05 }));
  put(q, tah('-.5 .3 .24, -.3 .12 .42, .1 .02 .44, .4 -.1 .36', 0.035, { rs: 12 }, 40), ce);
  for (let i = 0; i < 8; i++)
    put(q, cyl(0.026, 0.05, 0.005, { seg: 6 }), steel, [0.36, Math.cos((i / 8) * TAU) * 0.25, Math.sin((i / 8) * TAU) * 0.25], [0, 0, PI / 2]);
  const T = cnv(700, 260, (c, w, h) => { txt(c, 'РД-0200', w / 2, h * 0.5, 170, '#9c2414', { f: F.r, max: 640 }); age(c, w, h, 3, { st: 1, scr: 24, holes: 20, fade: 0.2, edge: 0 }); }); // prettier-ignore
  put(q, surf((u, v) => { const a = (v - 0.5) * 0.72 + 0.1; return [-0.5 + u * 0.42, Math.sin(a) * 0.366, Math.cos(a) * 0.366]; }, 10, 14), M({ c: '#9c2414', tex: T, tm: 2, r: 0.5, w: 0 })); // prettier-ignore
  // kolébka
  for (const x of [-0.42, 0.62]) {
    put(g, ext('M -.62 0 L .62 0 L .62 .5 L .44 .5 Q 0 .06 -.44 .5 L -.62 .5 Z', 0.12, 0.012), prkno(), [x, 0.0, 0], [0, PI / 2, 0], 1, {
      seed: x * 7
    });
  }
  for (const z of [-0.5, 0.5]) put(g, kvh(1.9, 0.12, 0.1, 0.012), prkno(), [0.08, 0.1, z]);
  return { g, v: { az: 28, el: 20 } };
};
// ——— asie: větvička dlouhovlákné bavlny ———
I.dlbavlna = () => {
  const g = grp(),
    st = M({ c: '#6a4526', c2: '#3f2614', pat: 2, ps: [2, 9, 9], pa: 0.5, r: 0.8, b: 1, bs: 24, ba: 0.25, d: 0.3 }),
    ba = cloth('#fbf7ec', { va: 0.08, b: 1, bs: 60, ba: 0.5, b2: 1, bs2: 120, ba2: 0.4, sh: 0.8, shc: '#ffffff', d: 0.06, dc: '#a08a60' }),
    sl = M({ c: '#7a4a26', c2: '#4a2812', pat: 1, ps: 5, pa: 0.5, r: 0.62, b: 1, bs: 16, ba: 0.2, d: 0.3 }),
    li = M({ c: '#5c8a34', c2: '#33561e', pat: 1, ps: 4, pa: 0.4, r: 0.5, va: 0.3, sh: 0.12, shc: '#d6f2a0', d: 0.15 });
  const ch = (s: number) =>
    sdf(
      (x, y, z) => {
        let d = 9;
        // čtyři laloky v tobolce a dlouhá vlákna dolů
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.4;
          d = sd.u(d, sd.ell(x - Math.sin(a) * 0.23, y - 0.02, z - Math.cos(a) * 0.23, 0.25, 0.27, 0.25), 0.05);
          d = sd.u(
            d,
            sd.cap(
              x,
              y,
              z,
              [Math.sin(a) * 0.3, -0.1, Math.cos(a) * 0.3],
              [Math.sin(a) * 0.36, -0.48 - 0.12 * (i % 2), Math.cos(a) * 0.36],
              0.15,
              0.05
            ),
            0.1
          );
        }
        return d - 0.11 * (fb(x * 6 + s, y * 6, z * 6, 4) - 0.45);
      },
      [-0.7, -0.75, -0.7, 0.7, 0.46, 0.7],
      110
    );
  const A = ch(1),
    B = ch(5);
  const tob = (p: P3, r: P3, s: number, m = A) => {
    const q = sub(g, p, r, s);
    put(q, m, ba, [0, 0.1, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      put(q, list([[0, -0.3, 0], [Math.sin(a) * 0.36, -0.24, Math.cos(a) * 0.36], [Math.sin(a) * 0.62, 0.02, Math.cos(a) * 0.62], [Math.sin(a) * 0.66, 0.2, Math.cos(a) * 0.66]], 0.15, { up: [0, 1, 0], lo: -0.35 }), sl); // prettier-ignore
    }
  };
  put(
    g,
    tah('-.72 0.06 .1, -.4 .56 .02, -.1 1.0 0, .1 1.5 -.04, .2 1.86 -.06', 0.05, { rs: 12, cap: 'round', s: (t: number) => 1.1 - 0.5 * t }, 50),
    st
  );
  put(g, tah('-.3 .7 .02, .2 .82 .1, .62 .86 .16', 0.034, { rs: 10 }, 20), st);
  put(g, tah('-.05 1.1 0, -.4 1.3 .04, -.66 1.36 .08', 0.034, { rs: 10 }, 20), st);
  tob([0.24, 2.02, -0.02], [0.2, 0.4, -0.1], 0.92);
  tob([0.86, 0.98, 0.22], [0.35, 1.2, -0.5], 0.86, B);
  tob([-0.86, 1.48, 0.12], [0.3, 2.2, 0.5], 0.8, B);
  for (const [P, w] of [[[[0.0, 1.24, 0], [0.4, 1.36, 0.14], [0.72, 1.3, 0.2]], 0.2], [[[-0.34, 0.62, 0], [-0.76, 0.76, 0.16], [-1.06, 0.66, 0.24]], 0.22]] as [P3[], number][]) put(g, list(P, w, { up: [0, 1, 0.3], lo: 0.2, vl: 0.2 }), li); // prettier-ignore
  // přízený pramen vedle: z čeho je plátno
  const cv = sub(g, [0.62, 0.0, 0.62]);
  put(cv, rot('0 0, .26 0 .02, .26 .06 .02, .1 .08 .02, .1 .52 .02, .26 .54 .02, .26 .6 .02, 0 .6', 44), prkno());
  put(cv, sweep(Array.from({ length: 420 }, (_, i) => { const a = i * 0.42, t = i / 420; return [Math.sin(a) * (0.19 + 0.02 * Math.sin(t * 40)), 0.1 + Math.abs(((t * 6) % 2) - 1) * 0.4, Math.cos(a) * (0.19 + 0.02 * Math.sin(t * 40))] as P3; }), 0.016, { rs: 6 }), cloth('#f3ead2')); // prettier-ignore
  return { g, v: { az: 8, el: 14, env: 1.15 } };
};
// ——— diamantová korunka na vrtnou trubku ———
I.vrtak = () => {
  const g = grp(),
    q = sub(g, [0, 0.98, 0], [0.0, 0, 0.62]),
    oc = raw({ c: '#878c8f', ru: 0.12, r: 0.3 }),
    zl = mod(brass, { c: '#c99a3a', ru: 0 }),
    dia = M({ c: '#dff0ff', r: 0.04, coat: 1, coatR: 0.02, d: 0, w: 0, va: 0, e: '#9fd0ff', ei: 0.3 });
  put(q, rot('.3 -.9, .42 -.9 .02, .42 -.36 .02, .46 -.32 .01, .46 .3 .02, .4 .34 .01, .38 .36, .36 .9 .01, .28 .9, .28 -.9, .3 -.9', 90), oc);
  // závit
  put(q, sweep(Array.from({ length: 300 }, (_, i) => { const a = (i / 300) * TAU * 7; return [Math.sin(a) * 0.372, 0.4 + (i / 300) * 0.46, Math.cos(a) * 0.372] as P3; }), 0.022, { rs: 6 }), oc); // prettier-ignore
  // korunka: osm zubů s výplachovými drážkami
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU,
      c = sub(q, [0, 0, 0], [0, a, 0]);
    put(c, surf((u, v) => { const b = (u - 0.5) * 0.6; return [Math.sin(b) * (0.29 + v * 0.2), -1.08, Math.cos(b) * (0.29 + v * 0.2)]; }, 10, 4, { th: 0.02 }), zl); // prettier-ignore
    put(c, surf((u, v) => { const b = (u - 0.5) * 0.6; return [Math.sin(b) * 0.49, -1.08 + v * 0.36, Math.cos(b) * 0.49]; }, 10, 4, { th: 0.09 }), zl); // prettier-ignore
    for (const [b, y] of [
      [-0.18, -0.84],
      [0.06, -0.92],
      [0.2, -0.8],
      [-0.04, -0.78]
    ] as const)
      put(c, new THREE.OctahedronGeometry(0.066), dia, [Math.sin(b) * 0.51, y, Math.cos(b) * 0.51], [0.4, b * 3, 0.2]);
    for (const b of [-0.16, 0.1]) put(c, new THREE.OctahedronGeometry(0.066), dia, [Math.sin(b) * 0.4, -1.1, Math.cos(b) * 0.4], [0.2, b * 5, 0.5]);
  }
  put(q, rot('.0 -.86, .29 -.86', 40, { raw: true }), dira);
  // dřevěný klín, ať neujede
  put(g, ext('M -.3 0 L .3 0 L .3 .34 L -.3 .1 Z', 0.62, 0.02), prkno(), [-0.62, 0, 0], [0, PI, 0]);
  put(g, ext('M -.3 0 L .3 0 L .3 .5 L -.3 .12 Z', 0.62, 0.02), prkno(), [0.62, 0, 0]);
  return { g, v: { az: 20, el: 22, env: 1.3 } };
};

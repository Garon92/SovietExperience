// Kolos: těžká obrněná dieselelektrická lokomotiva o dvou dílech. Vpředu klín se svítící škvírou, vzadu strojní díl s dělovou věží.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { PI, TAU, dk, lp, nz, pn, q4, sst, type C3, type V3 } from './props-street';
import { napis, rot, zar } from './dominanty';
import {
  B2,
  KOV,
  OCEL,
  TMA,
  antena,
  cara,
  dil,
  had,
  kolejX,
  lak,
  lat,
  naBok,
  obe,
  pancir,
  reflektor,
  rotX,
  stav,
  svetylko,
  tyc,
  type AutoOpt
} from './auta-dily';
import { lakN, natPancir, natV } from './nater3d';
import { celnik, podvozekX, trup, vez } from './trat-dily';
import { vybava, vezicka } from './vlak-vybava';

export function kolos(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    N = natV(o.up, 'L', '#3b3f3c', '#8a8470', '#292c2a', 'nahoz'),
    NP = natPancir(N),
    P = lakN(NP, q, { k: 1.05, y: [0.8, 3.8] }),
    P2 = lakN({ ...NP, a: dk(NP.a, 1.14), b: dk(NP.b, 1.14) }, q, { k: 0.95, s: 4, y: [0.8, 4.2] }),
    CK = lak('#262826', q, { bl: 0, f: 1.3, k: 0.9, s: 6 }),
    KR = lak(N.z, q, { bl: 0, f: 2, k: 0.9, s: 3 }),
    [zl, zle] = q.on ? zar('#ffa040', 1.25) : [TMA, 0],
    x0 = 0.9,
    x1 = 10.9;
  if (!o.bezKoleji) kolejX(g, r, o.jen ? 0.3 : -13, 13.2, q);
  g.push();
  if (V) g.t(0, -0.06, 0.04).rx(-0.02);
  // ═══ čelní díl ═══
  dil(g, (x0 + x1) / 2, 0.92, 0, x1 - x0, 0.26, 2.4, p => dk(CK(p), 0.9), { rovny: true });
  podvozekX(g, 3.0, [-1.08, 0, 1.08], 0.47, CK, V ? 1 : -1);
  podvozekX(g, 8.7, [-1.08, 0, 1.08], 0.47, CK);
  obe(g, sd => {
    const n = 5,
      R = (p: V3): C3 => P([p[0], p[1], p[2] * sd]);
    for (let i = 0; i < n; i++) {
      const a = lp(x0, x1, i / n) + 0.015,
        b = lp(x0, x1, (i + 1) / n) - 0.015;
      // bok má dole zástěru přes kola, uprostřed svislý plát a nahoře zkosení
      pancir(g, [a, 0.62, 1.5, b, 0.62, 1.5, b, 1.12, 1.55, a, 1.12, 1.55], q, { ny: 6, c: p => dk(R(p), 0.84), t: 0.04 });
      pancir(g, [a, 1.13, 1.55, b, 1.13, 1.55, b, 2.16, 1.5, a, 2.16, 1.5], q, { ny: 6, c: R, t: 0.04 });
      pancir(g, [a, 2.17, 1.5, b, 2.17, 1.5, b - (i === n - 1 ? 0.04 : 0), 3.36, 0.98, a, 3.36, 0.98], q, { ny: 6, c: P2, t: 0.04 });
      if (i) lat(g, [a - 0.015, 0.64, 1.57, a - 0.015, 2.14, 1.53], 0.03, 0.11, p => dk(P(p), 0.66), { cap: false, up: [1, 0, 0] });
      if (i < 4) {
        // žaluzie ve zkosení, za nimi rudý žár strojovny
        const m = (a + b) / 2,
          F = (y: number): number => lp(1.5, 0.98, (y - 2.17) / 1.19) + 0.03,
          [k, e] = q.on ? zar('#d8401c', 0.55) : [TMA, 0];
        q4(
          g,
          [m - 0.62, 2.42, F(2.42)],
          [m + 0.62, 2.42, F(2.42)],
          [m + 0.62, 3.08, F(3.08)],
          [m - 0.62, 3.08, F(3.08)],
          i % 2 ? k : TMA,
          undefined,
          undefined,
          undefined,
          i % 2 ? e : 0
        );
        for (let j = 0; j < 5; j++) lat(g, [m - 0.66, 2.45 + j * 0.15, F(2.45 + j * 0.15) + 0.05, m + 0.66, 2.45 + j * 0.15, F(2.45 + j * 0.15) + 0.05], 0.09, 0.05, p => dk(P2(p), 0.8), { cap: false, up: [0, 0.8, 0.6] }); // prettier-ignore
      }
    }
    // boční škvíry kabiny a těžké dveře
    dil(g, 10.0, 2.62, 1.31, 1.3, 0.2, 0.12, p => dk(P(p), 0.7), { rovny: true, rx: -0.41 });
    dil(g, 10.0, 2.69, 1.35, 1.1, 0.075, 0.05, zl, { rovny: true, ao: 0, e: zle, rx: -0.41 });
    pancir(g, [9.0, 0.94, 1.6, 9.82, 0.94, 1.6, 9.82, 2.1, 1.555, 9.0, 2.1, 1.555], q, { ny: 4, c: P2, t: 0.06 });
    dil(g, 9.62, 1.46, 1.61, 0.04, 0.26, 0.07, OCEL, { rovny: true, e: KOV });
    for (const y of [0.36, 0.64]) dil(g, 9.4, y, 1.5, 0.64, 0.035, 0.26, CK, { rovny: true });
    for (const X of [8.94, 9.9]) tyc(g, [X, 1.0, 1.64, X, 2.12, 1.6], 0.02, OCEL, { seg: 4, e: KOV });
    // líce klínu
    const A0: V3 = [x1, 0.62, 1.5],
      A1: V3 = [x1, 2.16, 1.5],
      A2: V3 = [x1 - 0.04, 3.36, 0.98],
      B0: V3 = [12.55, 0.66, 1.12],
      B1: V3 = [13.0, 1.5, 0.96],
      G2: V3 = [11.42, 2.86, 0.92];
    pancir(g, [...A0, ...B0, ...B1, ...A1], q, { ny: 6, c: R, t: 0.04 });
    pancir(g, [...A1, ...B1, ...G2, ...A2], q, { ny: 5, c: P2, t: 0.04 });
    // světlomet v pancéřovém pouzdře
    dil(g, 12.42, 1.62, 0.78, 0.62, 0.5, 0.5, p => dk(P(p), 0.78), { b: 0.06 });
    reflektor(g, 12.74, 1.87, 0.78, 0.2, q, { pryc: V, kruh: '#33352f', hl: 0.04, seg: 16 });
    for (const z of [-0.09, 0.09]) lat(g, [12.79, 1.66, 0.78 + z, 12.79, 2.08, 0.78 + z], 0.02, 0.025, '#1c1d1a', { cap: false });
    if (!o.up?.some(u => u.startsWith('j:'))) naBok(g, sd, 6.0, 1.42, 1.585, () => napis(g, '0-13', 0.42, p => KR(p), { t: 0.075 }));
    // potrubí podél střechy
    had(g, [1.4, 3.3, 0.86, 3.2, 3.5, 0.8, 6.2, 3.5, 0.8, 8.0, 3.32, 0.86], 12, 0.06, '#3b3732', { seg: 6 });
  });
  // přední pláty, čelní škvíra a kšilt
  pancir(g, [12.55, 0.66, 1.12, 12.55, 0.66, -1.12, 13.0, 1.5, -0.96, 13.0, 1.5, 0.96], q, { ny: 8, c: P, t: 0.05 });
  pancir(g, [13.0, 1.52, 0.96, 13.0, 1.52, -0.96, 11.42, 2.86, -0.92, 11.42, 2.86, 0.92], q, { ny: 8, c: P2, t: 0.05 });
  q4(g, [11.42, 2.88, 0.92], [11.42, 2.88, -0.92], [11.3, 3.16, -0.9], [11.3, 3.16, 0.9], '#0c0b0a');
  for (const z of [-0.6, 0, 0.6])
    q4(g, [11.44, 2.93, z + 0.24], [11.44, 2.93, z - 0.24], [11.36, 3.1, z - 0.24], [11.36, 3.1, z + 0.24], zl, undefined, undefined, undefined, zle);
  pancir(g, [11.52, 3.2, 1.0, 11.52, 3.2, -1.0, 10.7, 3.42, -1.0, 10.7, 3.42, 1.0], q, { ny: 6, c: P2, t: 0.09 });
  // spodní rudá světla a řetězové kotvení na nose
  for (const s of [1, -1]) svetylko(g, 12.66, 0.84, s * 0.86, 0.13, 0.2, '#c22a18', q.on, 1, 0.04);
  celnik(g, 12.62, 0.78, 1, CK, q, { bez: V });
  // střecha: hřbet, výfuky, větráky
  pn(g, [x0, 3.36, 0.98], [x1, 3.36, 0.98], [x1, 3.36, -0.98], [x0, 3.36, -0.98], 20, 4, p => dk(P(p), 1.05));
  pn(g, [x0, 0.94, -1.5], [x0, 0.94, 1.5], [x0, 3.36, 0.98], [x0, 3.36, -0.98], 6, 5, p => dk(P(p), 0.7));
  dil(g, 4.7, 3.34, 0, 6.6, 0.24, 1.1, p => dk(CK(p), 1.25), { b: 0.06 });
  for (let i = 0; i < 4; i++) {
    const X = 3.0 + i * 0.62;
    g.at(X, 3.5, i % 2 ? 0.26 : -0.26, g => {
      rot(g, B2([0.2, 0, 0.16, 0.1, 0.15, 0.44, 0.19, 0.5, 0.19, 0.58, 0.14, 0.58]), p => dk('#2b2624', 0.8 + 0.7 * nz(p[1] * 6, X)), {
        seg: 12,
        e: KOV * 0.4
      });
      rot(g, B2([0.14, 0.5, 0, 0.5]), q.on ? zar('#ff5a1c', 0.8)[0] : TMA, { seg: 10, e: q.on ? zar('#ff5a1c', 0.8)[1] : 0 });
    });
  }
  for (const X of [1.75, 7.1])
    g.at(X, 3.38, 0, g => {
      rot(g, B2([0.72, 0, 0.72, 0.16, 0.65, 0.19, 0.62, 0.05, 0, 0.05]), CK, { seg: 18 });
      for (let i = 0; i < 6; i++) (g.push().ry((i / 6) * PI), g.at(0, 0.13, 0, g => g.box(1.28, 0.025, 0.06, '#43463f', { ao: 0 })), g.pop());
    });
  // dvojče kulometů za kabinou
  if (!V) vezicka(g, 9.3, 3.4, 0.62, false, P2);
  antena(g, 8.5, 3.36, -0.7, 1.9);
  if (o.jen) {
    celnik(g, x0 - 0.02, 0.92, -1, CK, q);
    g.pop();
    return vybava(g, 'kolos', q, o.up, N, N, true);
  }
  // ═══ strojní díl ═══
  const b0 = -12.6,
    b1 = 0.2;
  dil(g, (b0 + b1) / 2, 0.92, 0, b1 - b0, 0.26, 2.4, p => dk(CK(p), 0.9), { rovny: true });
  podvozekX(g, -2.2, [-1.08, 0, 1.08], 0.47, CK);
  podvozekX(g, -10.2, [-1.08, 0, 1.08], 0.47, CK);
  trup(g, q, b0, b1, {
    hz: 1.5,
    hv: 1.02,
    y0: 0.66,
    y1: 2.2,
    y2: 3.2,
    n: 6,
    c: P,
    zk: 0.4,
    pr: i => (i === 1 || i === 4 ? [0.3, 0.62, 0.7, 0.74] : undefined)
  });
  obe(g, () => {
    for (const i of [0, 2, 3, 5]) {
      const m = lp(b0, b1, (i + 0.5) / 6);
      for (let j = 0; j < 6; j++)
        lat(g, [m - 0.66, 1.24 + j * 0.12, 1.56, m + 0.66, 1.24 + j * 0.12, 1.56], 0.07, 0.05, p => dk(P2(p), 0.8), { cap: false });
    }
    cara(g, [b0 + 0.2, 0.74, 1.54, b1 - 0.2, 0.74, 1.54], 0.04, [0, 0, 1], dk(N.z, 0.55));
  });
  vez(g, q, -4.1, 3.2, 0, 1.12, 3.2, 0.08, P2);
  vez(g, q, -10.9, 3.2, 0, 0.66, 1.3, PI - 0.4, P2);
  for (const X of [-7.0, -8.7])
    g.at(X, 3.22, 0, g => {
      rot(g, B2([0.68, 0, 0.68, 0.16, 0.6, 0.19, 0.58, 0.05, 0, 0.05]), CK, { seg: 18 });
      for (let i = 0; i < 6; i++) (g.push().ry((i / 6) * PI), g.at(0, 0.13, 0, g => g.box(1.2, 0.025, 0.06, '#43463f', { ao: 0 })), g.pop());
    });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    void a;
  }
  // přechod mezi díly: měch a kabely
  for (let i = 0; i < 4; i++)
    dil(g, 0.32 + i * 0.15, 1.05, 0, 0.13, 1.95 + 0.1 * (i % 2), 1.3 + 0.1 * (i % 2), i % 2 ? '#1a1918' : '#262422', { rovny: true });
  for (const z of [-1, 1]) had(g, [0.1, 2.3, z, 0.55, 1.95, z * 1.05, 1.0, 2.3, z], 8, 0.05, '#1a1918', { seg: 6 });
  celnik(g, b0 - 0.02, 0.86, -1, CK, q);
  for (const s of [1, -1]) for (const y of [1.3, 1.7]) svetylko(g, b0 - 0.05, y, s * 1.05, 0.16, 0.16, '#c22a18', q.on, -1, 0.06);
  if (up('skrys')) dil(g, -6.2, 0.36, 0, 1.8, 0.46, 1.8, p => dk(CK(p), 1.2), { b: 0.05 });
  void sst;
  g.pop();
  vybava(g, 'kolos', q, o.up, N, N);
}

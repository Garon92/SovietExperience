// Věci do vnitřků zvláštních budov: nemocnice, škola, úřad, továrna, metro, důl, bunkr, kasárna, hotel, kostel, medresa,
// knihovna, nádraží, obchod, loď, elektrárna, laboratoř, venkov, krypta, vězení. Tvary berou ze stavebnic props-street.ts
// a dominanty.ts. Počátek = střed půdorysu na podlaze, záda k −Z (zeď), čelo k +Z. Jen barvy vrcholů a svit.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import {
  V2,
  V3,
  C3,
  Cl,
  CF,
  PI,
  TAU,
  C,
  mx,
  dk,
  hx,
  sst,
  lp,
  nz,
  nz2,
  worn,
  sub,
  add,
  crs,
  nrm,
  len,
  q4,
  t3,
  patch,
  pn,
  rb,
  tiles,
  rug,
  pipe,
  crv,
  arc,
  ext,
  ln,
  disc,
  blob,
  mound,
  chunk,
  debris,
  fire
} from './props-street';
import { Kresli, Svetlo, slovnik, strana, zar, nos, napis, lano, zebrik, kv, rot, valec, sud, svitidlo, kolo, pas, klenba } from './dominanty';

// ═════════════ společné díly ═════════════
const MOS = '#b48c3a',
  CHR = '#a8aaa6',
  SMA = '#d2cebe',
  TMA = '#1a1714',
  KOV = '#66645e',
  PAP = '#cfc6a8',
  LESK = -0.35;
/** Dřevo s kresbou podél osy (0 = x, 1 = y, 2 = z) a zbytky laku. */
const fosna =
  (c: Cl, s = 0, osa = 0, lak = 0.16) =>
  (p: V3): C3 => {
    const q = [p[0] * 11 + s, p[1] * 11 + s * 0.7, p[2] * 11];
    q[osa] *= 0.1;
    return mx(dk(c, 0.72 + 0.54 * nz(q[0], q[1], q[2])), '#d9a56a', lak * sst(0.4, 0.9, nz(p[0] * 1.7 + s, p[1] * 1.7, p[2] * 1.7)));
  };
/** Nátěr nebo smalt: zašlý, u podlahy a na hranách rez. */
const nater = (c: Cl, s = 0, k = 0.14, low = 0.3) => worn(c, k, { s, low, f: 3.8 });
/** Obdélník čelem k +Z (dole o něco tmavší). */
const ob = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: Cl, e = 0, k = 0.85) =>
  q4(g, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], dk(c, k), dk(c, k), c, c, e);
/** Obdélník na vodorovné ploše (líc nahoru). */
const vod = (g: GB, x0: number, z0: number, x1: number, z1: number, y: number, c: Cl, e = 0) =>
  q4(g, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, c, c, c, e);
/** Prostá krabička se spodkem v y. */
const kr = (
  g: GB,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: Cl,
  o: { ry?: number; rz?: number; rx?: number; top?: Cl; e?: number; ao?: number } = {}
) => kv(g, x, y, z, w, h, d, c, { plain: true, ...o });
/** Kontrolka, okénko: svítí při on, jinak zhaslé sklo. */
const kontr = (g: GB, x: number, y: number, z: number, w: number, h: number, c: Cl, on: boolean, e = 0.9) => {
  const [k, q] = zar(c, e);
  q4(
    g,
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    on ? k : dk(c, 0.22),
    undefined,
    undefined,
    undefined,
    on ? q : -0.6,
    0
  );
};
/** Kulatý měřák čelem k +Z: lem, ciferník, ručička pod úhlem a. */
function merak(
  g: GB,
  x: number,
  y: number,
  z: number,
  R: number,
  a: number,
  o: { on?: boolean; c?: Cl; lem?: Cl; seg?: number; cerv?: boolean } = {}
) {
  const n = o.seg ?? 10,
    [k, e] = zar(o.c ?? '#ffe2ae', 0.42);
  g.push().t(x, y, z);
  disc(g, R, o.lem ?? '#24211e', { seg: n, e: LESK });
  g.t(0, 0, 0.012);
  disc(g, R * 0.82, o.on ? k : '#cfc7ae', { seg: n, e: o.on ? e : 0 });
  if (o.cerv !== false)
    pas(g, [Math.cos(0.6) * R * 0.62, Math.sin(0.6) * R * 0.62], [Math.cos(1.1) * R * 0.62, Math.sin(1.1) * R * 0.62], R * 0.2, 0.004, '#a8322a');
  pas(
    g,
    [-Math.sin(a) * R * -0.15, -Math.cos(a) * R * 0.15],
    [Math.sin(a) * R * 0.7, Math.cos(a) * R * 0.7],
    Math.max(0.012, R * 0.14),
    0.008,
    '#16120f'
  );
  g.pop();
}
/** Obruč z trubky v rovině XZ. */
const obruc = (g: GB, y: number, R: number, t: number, c: CF, o: { seg?: number; n?: number; e?: number; z?: number } = {}) => {
  const n = o.n ?? 16;
  pipe(
    g,
    Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU) * R, y, Math.sin((i / n) * TAU) * (o.z ?? R)] as V3),
    t,
    c,
    { seg: o.seg ?? 4, e: o.e }
  );
};
/** Ruční kolo ventilu v rovině XY, osa +Z. */
const ventil = (g: GB, R: number, c: Cl, n = 4) => {
  pipe(
    g,
    Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * TAU) * R, Math.sin((i / 10) * TAU) * R, 0] as V3),
    R * 0.16,
    c,
    { seg: 4 }
  );
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.4;
    pas(g, [0, 0], [Math.cos(a) * R, Math.sin(a) * R], R * 0.22, 0, dk(c, 0.8));
  }
  valec(g, [0, 0, -0.05], [0, 0, 0.03], R * 0.24, dk(c, 0.6), 5);
};
/** Láhev: spodek v y, výška h. */
const lahev = (g: GB, x: number, y: number, z: number, h: number, c: Cl, o: { r?: number; seg?: number; vicko?: Cl; e?: number } = {}) => {
  const R = o.r ?? h * 0.17;
  g.push().t(x, y, z);
  rot(
    g,
    [
      [R, 0],
      [R, h * 0.6],
      [R * 0.38, h * 0.76],
      [R * 0.36, h]
    ],
    (p, u, v) => dk(c, 0.72 + 0.5 * v),
    { seg: o.seg ?? 5, e: o.e ?? -0.6 }
  );
  if (o.vicko) kr(g, 0, h * 0.94, 0, R * 0.8, h * 0.09, R * 0.8, o.vicko);
  g.pop();
};
/** Zavařovačka s víčkem. */
const sklenice = (g: GB, x: number, y: number, z: number, h: number, c: Cl, v: Cl, seg = 6) => {
  const R = h * 0.34;
  g.push().t(x, y, z);
  rot(
    g,
    [
      [R * 0.94, 0],
      [R, h * 0.12],
      [R, h * 0.72],
      [R * 0.8, h * 0.84]
    ],
    p => dk(c, 0.7 + (0.55 * p[1]) / h),
    { seg, e: -0.55 }
  );
  rot(
    g,
    [
      [R * 0.84, h * 0.84],
      [R * 0.84, h],
      [0, h]
    ],
    v,
    { seg, flat: true }
  );
  g.pop();
};
/** Svíčka s plamínkem. */
const svicka = (g: GB, x: number, y: number, z: number, h: number, on: boolean, r = 0.013, c: Cl = '#d9c48e') => {
  pipe(
    g,
    [
      [x, y, z],
      [x, y + h, z]
    ],
    r,
    p => mx(dk(c, 0.8), '#ffd890', on ? sst(y, y + h, p[1]) * 0.6 : 0),
    { seg: 4, cap: true }
  );
  if (!on) return;
  const [k, e] = zar('#ffc258', 1.1);
  g.push().t(x, y + h, z);
  rot(
    g,
    [
      [0, 0],
      [r * 1.05, 0.016],
      [r * 0.7, 0.04],
      [0, 0.075]
    ],
    k,
    { seg: 4, e, j: 0 }
  );
  g.pop();
};
/** Polštář, čalounění: zaoblený kvádr. */
const polstar = (
  g: GB,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: CF,
  o: { ry?: number; rx?: number; rz?: number; r?: number; e?: number } = {}
) => {
  g.push().t(x, y, z);
  if (o.ry) g.ry(o.ry);
  if (o.rx) g.rx(o.rx);
  if (o.rz) g.rz(o.rz);
  const r = o.r ?? Math.min(h * 0.45, w * 0.2, d * 0.2);
  rb(g, w, h, d, r, c, { t: r, n: 2, m: 2, e: o.e });
  g.pop();
};
/** Těleso s obrysem zaobleného obdélníku w×d: profil [odsazení od kraje, výška]; p = hranatost (2 elipsa, 6 skoro obdélník). */
const nadoba = (g: GB, w: number, d: number, pts: V2[], c: CF, o: { seg?: number; p?: number; e?: number; j?: number; flat?: boolean } = {}) => {
  const n = pts.length - 1,
    P = o.p ?? 3.4;
  patch(
    g,
    o.seg ?? 18,
    n,
    (u, v) => {
      const [q, y] = pts[Math.round(v * n)],
        a = -u * TAU,
        k = Math.cos(a),
        s = Math.sin(a),
        R = (Math.abs(k) ** P + Math.abs(s) ** P) ** (-1 / P);
      return [k * R * Math.max(0, w / 2 - q), y, s * R * Math.max(0, d / 2 - q)];
    },
    c,
    { wrap: true, e: o.e, j: o.j, flat: o.flat }
  );
};
/** Vodorovné přepážky uvnitř zavřené věci: když ji hra uřízne, není uvnitř prázdno. */
const vypln = (g: GB, x: number, z: number, w: number, d: number, y0: number, y1: number, c: Cl = '#2b2622', krok = 0.24) => {
  const n = Math.max(1, Math.round((y1 - y0) / krok));
  for (let i = 0; i < n; i++) vod(g, x - w / 2, z - d / 2, x + w / 2, z + d / 2, lp(y0, y1, i / n), dk(c, 0.8 + 0.4 * ((i * 7) % 3) * 0.5));
};
/** Knihy nebo šanony v řadě: hřbet k +Z a ořízka nahoře. */
const knihy = (
  g: GB,
  r: Rng,
  x0: number,
  x1: number,
  y: number,
  z: number,
  H: number,
  D: number,
  cs: Cl[],
  o: { w?: [number, number]; mezera?: number; plna?: boolean } = {}
) => {
  let x = x0;
  while (x < x1 - 0.03) {
    if (!o.plna && r.ch(o.mezera ?? 0.05)) {
      x += r.f(0.05, 0.16);
      continue;
    }
    const n = r.ch(0.4) ? r.int(2, 5) : 1,
      w = r.f(...(o.w ?? [0.035, 0.07])),
      h = H * r.f(0.68, 0.98),
      c = dk(r.pick(cs), r.f(0.85, 1.15));
    // nevejde se ani nejužší hřbet: řada je plná (jinak by se tu točilo donekonečna)
    if (x + (o.w ?? [0.035, 0.07])[0] >= x1) break;
    for (let i = 0; i < n && x + w < x1; i++, x += w) {
      const X = x + w - 0.004;
      q4(g, [x, y, z], [X, y, z], [X, y + h, z], [x, y + h, z], dk(c, 0.6), undefined, c, c);
      q4(g, [x, y + h, z], [X, y + h, z], [X, y + h, z - D], [x, y + h, z - D], '#b9ab88');
      if (i == n - 1 && h > H * 0.8) q4(g, [X, y + H * 0.4, z], [X, y + H * 0.4, z - D], [X, y + h, z - D], [X, y + h, z], dk(c, 0.55));
      if (n > 1 || r.ch(0.25)) ob(g, x, y + h * 0.7, X, y + h * 0.8, z + 0.003, '#c2a052');
    }
  }
};
/** Pojezdové kolečko. */
const kolecko = (g: GB, x: number, z: number, R = 0.05, a = 0) => {
  g.push().t(x, R, z).ry(a);
  valec(g, [-0.016, 0, 0], [0.016, 0, 0], R, '#23211f', 7);
  g.pop();
};
/** Papír ležící na desce: list s řádky písma. */
const list = (g: GB, x: number, y: number, z: number, w: number, d: number, a: number, c: Cl = PAP, radky = 3) => {
  g.push().t(x, y, z).ry(a);
  vod(g, -w / 2, -d / 2, w / 2, d / 2, 0, c);
  for (let i = 0; i < radky; i++)
    vod(g, -w * 0.38, -d * 0.32 + (i * d * 0.64) / radky, w * (0.38 - 0.2 * (i % 2)), -d * 0.32 + (i * d * 0.64) / radky + 0.012, 0.002, '#6a6250');
  g.pop();
};
/** Látka mezi čtyřmi rohy s prověšením. */
const latka = (
  g: GB,
  a: V3,
  b: V3,
  c: V3,
  d: V3,
  nu: number,
  nv: number,
  col: CF,
  o: { pruves?: number; zah?: number; s?: number; both?: boolean } = {}
) =>
  patch(
    g,
    nu,
    nv,
    (u, v) => {
      const p = [0, 1, 2].map(i => lp(lp(a[i], b[i], u), lp(d[i], c[i], u), v)) as V3;
      p[1] -= (o.pruves ?? 0) * 16 * u * (1 - u) * v * (1 - v) + (nz(u * nu * 0.7 + (o.s ?? 0), v * nv * 0.7) - 0.5) * (o.zah ?? 0);
      return p;
    },
    col,
    { both: o.both }
  );

/** Zužující se hranol se čtvercovým půdorysem: spodek y0 (šířka w0), vršek y1 (šířka w1). */
const krHran = (g: GB, y0: number, y1: number, w0: number, w1: number, c: CF, n = 4, d0 = w0, d1 = w1) => {
  for (let S = 0; S < 4; S++) {
    const [a0, b0, a1, b1] = S % 2 ? [d0, w0, d1, w1] : [w0, d0, w1, d1];
    g.push().ry((S * PI) / 2);
    pn(g, [-a0 / 2, y0, b0 / 2], [a0 / 2, y0, b0 / 2], [a1 / 2, y1, b1 / 2], [-a1 / 2, y1, b1 / 2], 2, n, c);
    g.pop();
  }
  vod(g, -w1 / 2, -d1 / 2, w1 / 2, d1 / 2, y1, typeof c === 'function' ? c([0, y1, 0], 0, 0) : c);
};

/** Skála přitisknutá ke zdi 1×1: bod na povrchu, u zleva doprava, v zdola nahoru, H = výška. */
const skalaBod = (s: number, H: number, u: number, v: number): V3 => {
  const a = lp(-0.06, PI + 0.06, u),
    q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.6,
    R = (1 - 0.34 * v ** 2.2) * (0.84 + 0.3 * nz2(u * 7 + s, v * 5.5)) * (1 + 0.05 * Math.sin(v * 15 + s)),
    z = Math.min(0.9, (0.74 * R) / q);
  return [-Math.cos(a) * Math.min(0.485, (0.48 * R) / q), v * H * (1 - 0.05 * nz(u * 6, s)), -0.47 + Math.max(0, Math.sin(a)) * z];
};
/** Skála přitisknutá ke zdi: hranatý výchoz s uzavřeným vrškem a rovnými zády. */
const skala = (g: GB, s: number, H: number, c: CF, nu = 20, nv = 13) => {
  patch(g, nu, nv, (u, v) => skalaBod(s, H, u, v), c, { flat: true, j: 0.16, e: -0.22 });
  const T = Array.from({ length: nu + 1 }, (_, i) => skalaBod(s, H, i / nu, 1)),
    ce: V3 = [0, H * 1.0, -0.3],
    f = (p: V3) => (typeof c === 'function' ? c(p, 0, 1) : C(c));
  for (let i = 0; i < nu; i++) t3(g, ce, T[i], T[i + 1], f(ce), f(T[i]), f(T[i + 1]), -0.2, 0.16);
  t3(g, ce, T[nu], T[0], f(ce), f(T[nu]), f(T[0]), 0, 0.1);
  // vodorovné plochy uvnitř: uříznutá skála není dutá
  for (const v of [0.42, 0.6, 0.74, 0.84, 0.92])
    for (let i = 0; i < nu; i += 2) {
      const a = skalaBod(s, H, i / nu, v),
        b = skalaBod(s, H, Math.min(1, (i + 2) / nu), v);
      t3(g, [0, v * H, -0.3], [a[0] * 0.97, v * H, a[2] - 0.01], [b[0] * 0.97, v * H, b[2] - 0.01], '#4a4238', '#5f564a', '#5f564a', 0, 0.12);
    }
  q4(g, [0.47, 0, -0.474], [-0.47, 0, -0.474], [T[0][0], H * 0.96, -0.474], [T[nu][0], H * 0.96, -0.474], '#3a342c');
};

/** Rozlitá kaluž s nepravidelným okrajem: střed (x,y,z), poloměry rx, rz. */
const kaluz = (g: GB, x: number, y: number, z: number, rx: number, rz: number, c: Cl, s = 0, e = -0.3, n = 11) => {
  const P = (k: number): V3 => {
    const a = (k / n) * TAU,
      q = 0.62 + 0.6 * nz((k % n) * 1.3, s);
    return [x + Math.cos(a) * rx * q, y, z - Math.sin(a) * rz * q];
  };
  for (let i = 0; i < n; i++) t3(g, [x, y, z], P(i), P(i + 1), c, undefined, undefined, e);
};
/** Šikmá deska od bodu (y0,z0) k (y1,z1): f kreslí v rovině, +Y vzhůru po desce, +Z kolmo ven, L = délka. */
const svah = (g: GB, y0: number, z0: number, y1: number, z1: number, f: (g: GB, L: number) => void) => {
  g.push()
    .t(0, y0, z0)
    .rx(Math.atan2(z1 - z0, y1 - y0));
  f(g, Math.hypot(z1 - z0, y1 - y0));
  g.pop();
};
/** Těleso s bočním profilem [z,y] protažené podél X (střed x, šířka w). */
const profil = (g: GB, x: number, w: number, P: V2[], c: CF, bok: CF = c) => {
  g.push()
    .t(x + w / 2, 0, 0)
    .ry(PI / 2);
  ext(
    g,
    P.map(([z, y]) => [-z, y] as V2),
    w,
    bok,
    c
  );
  g.pop();
};
/** Obrys země v kuželovém zobrazení (šířka 2,5 m) a ostrovy: jen na svítící mapu. */
const ZEME: number[][] = [
  [
    -46, -75, -45, -83, -54, -82, -54, -76, -60, -79, -68, -73, -80, -77, -88, -60, -97, -58, -94, -48, -88, -49, -88, -44, -92, -45, -91, -33, -83,
    -34, -80, -30, -83, -27, -97, -27, -99, -44, -107, -47, -105, -42, -112, -39, -113, -9, -104, -8, -112, -3, -114, -8, -120, -5, -115, 5, -125, 6,
    -119, 16, -124, 25, -108, 30, -109, 40, -97, 41, -96, 36, -91, 41, -83, 33, -84, 37, -74, 37, -56, 52, -52, 38, -59, 36, -62, 46, -65, 32, -63,
    36, -61, 32, -54, 34, -53, 31, -48, 38, -49, 31, -37, 31, -32, 25, -28, 29, -22, 20, -15, 35, -16, 19, -23, 14, -20, 12, -14, 19, -10, 14, -15,
    21, -10, 33, -10, 27, -7, 25, -7, 30, -2, 27, -3, 21, -3, 34, 2, 31, 4, 38, 15, 40, 18, 48, 25, 44, 27, 40, 21, 30, 26, 36, 30, 32, 31, 36, 43,
    40, 51, 33, 50, 37, 57, 41, 55, 45, 69, 48, 75, 54, 82, 51, 80, 55, 87, 61, 83, 64, 87, 70, 103, 78, 101, 81, 105, 83, 109, 79, 101, 72, 105, 66,
    103, 61, 106, 65, 113, 64, 114, 48, 108, 38, 118, 31, 125, 10, 109, 21, 103, 45, 103, 35, 100, 37, 97, 33, 102, 25, 86, 10, 84, -9, 90, -11, 93,
    -6, 100, -10, 105, -21, 104, -45, 96, -50, 95, -29, 89, -35, 66, -24, 61, -29, 60, -41, 44, -47, 29, -46, 19, -40, 16, -49, 5, -45, -7, -50, -11,
    -56, -16, -55, -19, -62, -25, -61, -27, -71
  ],
  [97, -2, 112, -14, 116, -22, 112, -24, 100, -9],
  [-12, 46, -26, 42, -28, 43, -25, 46, -17, 49],
  [-27, 43, -30, 34, -33, 37, -33, 41],
  [48, 53, 53, 55, 52, 52, 49, 49, 46, 52]
];

/** Klíček v zámku na desce: kulatá rozeta, plochý klíč pod úhlem a. */
const merakKlic = (g: GB, x: number, y: number, a: number) => {
  g.push().t(x, y, 0.006);
  disc(g, 0.055, '#2a2826', { seg: 10 });
  g.t(0, 0, 0.004);
  disc(g, 0.036, MOS, { seg: 9, e: LESK });
  g.rz(a);
  kr(g, 0, -0.035, 0.02, 0.022, 0.07, 0.03, '#d8dad4', { e: LESK });
  g.pop();
};

/** Tordovaný sloupek mezi výškami y0 a y1 v bodě [x,z]. */
const rot2 = (g: GB, x: number, z: number, y0: number, y1: number, R: number, n: number, c: CF) =>
  pipe(
    g,
    Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i * 1.7) * R * 0.22, lp(y0, y1, i / n), z + Math.sin(i * 1.7) * R * 0.22] as V3),
    Array.from({ length: n + 1 }, (_, i) => R * (i % 2 ? 1.18 : 0.8)),
    c,
    { seg: 6, e: LESK }
  );
/** Obraz na desce dveří: plášť a zář bez tváře. */
const obraz2 = (g: GB, x: number, y: number, w: number, h: number, z: number, c: Cl) => {
  ob(g, x - w / 2, y, x + w / 2, y + h, z, '#c49a42', LESK, 0.8);
  q4(
    g,
    [x - w * 0.36, y, z + 0.004],
    [x + w * 0.36, y, z + 0.004],
    [x + w * 0.15, y + h * 0.7, z + 0.004],
    [x - w * 0.15, y + h * 0.7, z + 0.004],
    dk(c, 0.7),
    undefined,
    dk(c, 1.2),
    undefined
  );
  g.push().t(x, y + h * 0.77, z + 0.008);
  disc(g, w * 0.22, '#e0b850', { seg: 9, e: -0.5 });
  g.t(0, -0.005, 0.004);
  disc(g, w * 0.11, '#6a4428', { seg: 7 });
  g.pop();
};
/** Poloviční šířka oblouku K ve výšce y. */
const vysSirka = (K: V2[], y: number) => {
  if (y <= K[1][1]) return K[1][0];
  for (let i = 1; i < K.length / 2; i++)
    if (y >= K[i][1] && y <= K[i + 1][1]) return Math.max(0.004, lp(K[i][0], K[i + 1][0], (y - K[i][1]) / (K[i + 1][1] - K[i][1] || 1)));
  return 0.004;
};

/** Čalouněná deska nastojato: záda v rovině z, vypouklá k +Z, spodek y, tloušťka h. */
const rb2 = (g: GB, x: number, y: number, z: number, w: number, H: number, h: number, c: CF, e = 0) =>
  patch(
    g,
    6,
    5,
    (u, v) => {
      const a = Math.min(u, 1 - u) * 6,
        b = Math.min(v, 1 - v) * 5,
        k = Math.min(1, a) * Math.min(1, b) * (a > 1.5 && b > 1.5 ? 1 : 0.8);
      return [x + (u - 0.5) * w, y + v * H, z + h * k];
    },
    c,
    { e }
  );

/** Kulatý mosazný střed čelem k +Z. */
const rot2kol = (g: GB, R: number, c: Cl) => {
  g.push().rx(PI / 2);
  rot(
    g,
    [
      [R, -0.02],
      [R, 0.02],
      [R * 0.7, 0.035],
      [R * 0.3, 0.06],
      [0, 0.065]
    ],
    c,
    { seg: 12, e: LESK }
  );
  g.pop();
};
/** Obruč v rovině XZ kolem svislé trubky v bodě [x,y,z]. */
const obruc2 = (g: GB, x: number, y: number, z: number, R: number, t: number, c: CF) => {
  g.push().t(x, y, z);
  obruc(g, 0, R, t, c, { n: 12, seg: 4 });
  g.pop();
};

/** Svislé chladicí žebro: tenká deska s ošuntělým nátěrem a světlou horní hranou. */
const zebro = (g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: CF) => {
  const f = typeof c === 'function' ? c : () => C(c),
    t = f([x, y + h, z], 0, 1);
  for (let S = 0; S < 4; S++) {
    const [a, n] = S % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
    if (a < 0.03 && S == 2) continue;
    g.push()
      .t(x, y, z)
      .ry((S * PI) / 2);
    q4(
      g,
      [-a, 0, n],
      [a, 0, n],
      [a, h, n],
      [-a, h, n],
      dk(f([x - a, y, z + n], 0, 0), 0.7),
      dk(f([x + a, y, z + n], 1, 0), 0.7),
      f([x + a, y + h, z + n], 1, 1),
      f([x - a, y + h, z + n], 0, 1)
    );
    g.pop();
  }
  vod(g, x - w / 2, z - d / 2, x + w / 2, z + d / 2, y + h, mx(t, '#d2cbb4', 0.35));
};

/** Sedlový hranol víka: spodek w0×d0 ve výšce y0, vršek w1×d1 ve výšce y1. */
const krHranZ = (g: GB, y0: number, y1: number, w0: number, w1: number, d0: number, d1: number, c: CF) => krHran(g, y0, y1, w0, w1, c, 2, d0, d1);
/** Hlava nýtu čelem k +Z. */
const nyt = (g: GB, x: number, y: number, z: number, R: number, c: Cl) => {
  g.push()
    .t(x, y, z)
    .rx(PI / 2);
  rot(
    g,
    [
      [R, 0],
      [R * 0.75, R * 0.6],
      [0, R * 0.8]
    ],
    c,
    { seg: 6, e: LESK }
  );
  g.pop();
};
/** Oboustranná deska čelem k ose Z (z > 0 dopředu, z < 0 dozadu). */
const ob2 = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: CF) =>
  z > 0 ? pn(g, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], 4, 3, c) : pn(g, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], 4, 3, c);

// ═════════════ seznam ═════════════
export const DEF_VNITREK = slovnik({
  // ——— nemocnice ———
  luzko: { w: 1, d: 2, h: 1, solid: true, box: 'postel', cs: 'Nemocniční lůžko' },
  operacni_stul: { w: 1, d: 2, h: 1.2, solid: true, cs: 'Operační stůl' },
  lampa_operacni: { w: 1, d: 1, h: 2, solid: true, cs: 'Operační lampa' },
  skrin_leky: { w: 1, d: 1, h: 1.9, solid: true, box: 'lekar', cs: 'Skříň léků' },
  kapacka: { w: 1, d: 1, h: 1.8, solid: true, cs: 'Kapačka' },
  rentgen: { w: 2, d: 1, h: 2, solid: true, cs: 'Rentgen' },
  vana_lecebna: { w: 1, d: 2, h: 0.8, solid: true, cs: 'Léčebná vana' },
  // ——— škola ———
  lavice_skolni: { w: 1, d: 1, h: 0.8, solid: true, cs: 'Školní lavice' },
  tabule: { w: 3, d: 1, h: 1.9, solid: true, box: 'trida', cs: 'Školní tabule' },
  globus: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Glóbus' },
  skrinky: { w: 2, d: 1, h: 1.9, solid: true, box: 'skrinka', cs: 'Šatní skříňky' },
  koza: { w: 2, d: 1, h: 1.2, solid: true, cs: 'Tělocvičná koza' },
  // ——— úřad ———
  prepazka: { w: 3, d: 1, h: 1.3, solid: true, box: 'kancelar', cs: 'Úřední přepážka' },
  kartoteka: { w: 1, d: 1, h: 1.5, solid: true, box: 'archiv', cs: 'Kartotéka' },
  psaci_stul: { w: 2, d: 1, h: 0.9, solid: true, box: 'kancelar', cs: 'Psací stůl' },
  busta: { w: 1, d: 1, h: 1.7, solid: true, cs: 'Busta učence' },
  prapory: { w: 1, d: 1, h: 2.1, solid: true, cs: 'Složené prapory' },
  // ——— továrna ———
  soustruh: { w: 2, d: 1, h: 1.4, solid: true, box: 'stroj', cs: 'Soustruh' },
  lis: { w: 2, d: 2, h: 2.8, solid: true, box: 'stroj', cs: 'Tovární lis' },
  dopravnik: { w: 3, d: 1, h: 1, solid: true, cs: 'Dopravník' },
  pec_tavici: { w: 2, d: 2, h: 2.4, solid: true, cs: 'Tavicí pec' },
  regal_dily: { w: 2, d: 1, h: 2, solid: true, box: 'dilna', cs: 'Regál dílů' },
  rozvadec: { w: 1, d: 1, h: 2, solid: true, cs: 'Rozvaděč' },
  ventilator: { w: 2, d: 1, h: 2, solid: true, cs: 'Tovární ventilátor' },
  // ——— metro ———
  sloup_metro: { w: 1, d: 1, h: 2.8, solid: true, cs: 'Mramorový sloup' },
  lavicka_metro: { w: 2, d: 1, h: 0.9, solid: true, cs: 'Lavička metra' },
  vagon: { w: 10, d: 3, h: 2.9, solid: true, box: 'kufr', cs: 'Vagon metra' },
  turniket: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Turniket' },
  koleje_metro: { w: 1, d: 2, h: 0.1, solid: false, cs: 'Koleje metra' },
  // ——— důl ———
  vzpera: { w: 1, d: 1, h: 2.5, solid: true, cs: 'Důlní výdřeva' },
  zila_uhli: { w: 1, d: 1, h: 1.6, solid: true, box: 'dul', cs: 'Uhelná sloj' },
  zila_ruda: { w: 1, d: 1, h: 1.6, solid: true, box: 'zila', cs: 'Rudná žíla' },
  vrtacka: { w: 1, d: 1, h: 1.3, solid: true, cs: 'Důlní vrtačka' },
  klec: { w: 2, d: 2, h: 2.6, solid: true, cs: 'Důlní klec' },
  koleje_dul: { w: 1, d: 1, h: 0.1, solid: false, cs: 'Důlní koleje' },
  // ——— bunkr ———
  pult: { w: 3, d: 1, h: 1.3, solid: true, box: 'pocitac', cs: 'Řídicí pult' },
  salovy_pocitac: { w: 2, d: 1, h: 2, solid: true, box: 'pocitac', cs: 'Sálový počítač' },
  mapa_stena: { w: 3, d: 1, h: 2.2, solid: true, cs: 'Svítící mapa' },
  bedna_munice: { w: 1, d: 1, h: 0.7, solid: true, box: 'zbrane', cs: 'Bedny munice' },
  stojan_zbrani: { w: 2, d: 1, h: 1.7, solid: true, box: 'zbrane', cs: 'Stojan zbraní' },
  raketa_uvnitr: { w: 3, d: 3, h: 2.9, solid: true, cs: 'Bojová raketa' },
  // ——— kasárna ———
  palanda_voj: { w: 1, d: 2, h: 1.7, solid: true, box: 'postel', cs: 'Vojenská palanda' },
  stul_dlouhy: { w: 3, d: 1, h: 0.9, solid: true, cs: 'Jídelní stůl' },
  kotel_kuchyn: { w: 1, d: 1, h: 1.2, solid: true, box: 'kotel', cs: 'Varný kotel' },
  // ——— hotel, lázně ———
  recepce: { w: 3, d: 1, h: 1.9, solid: true, box: 'kancelar', cs: 'Recepce' },
  bazen: { w: 4, d: 3, h: 0.6, solid: true, cs: 'Bazén' },
  kulecnik: { w: 3, d: 2, h: 0.9, solid: true, cs: 'Kulečník' },
  palma: { w: 1, d: 1, h: 2, solid: true, cs: 'Suchá palma' },
  bar: { w: 3, d: 1, h: 1.9, solid: true, box: 'pult', cs: 'Hotelový bar' },
  // ——— kostel ———
  ikonostas: { w: 5, d: 1, h: 2.9, solid: true, box: 'oltar', cs: 'Ikonostas' },
  oltar: { w: 2, d: 1, h: 1.1, solid: true, box: 'oltar', cs: 'Oltář' },
  svicny: { w: 1, d: 1, h: 1.3, solid: true, cs: 'Svícny' },
  lavice_kostel: { w: 3, d: 1, h: 1, solid: true, cs: 'Kostelní lavice' },
  zvon: { w: 2, d: 2, h: 1.8, solid: true, cs: 'Spadlý zvon' },
  // ——— medresa, čajovna ———
  mihrab: { w: 2, d: 1, h: 2.8, solid: true, cs: 'Mihráb' },
  koberec_dlouhy: { w: 1, d: 3, h: 0.02, solid: false, cs: 'Dlouhý koberec' },
  stojan_kniha: { w: 1, d: 1, h: 0.8, solid: true, box: 'knihy', cs: 'Čtecí stojan' },
  stul_caj: { w: 2, d: 2, h: 0.7, solid: true, cs: 'Čajový stolek' },
  // ——— knihovna, kulturák ———
  regal_knihy: { w: 3, d: 1, h: 2.1, solid: true, box: 'knihy', cs: 'Regál knih' },
  sedadla: { w: 3, d: 1, h: 1.1, solid: true, cs: 'Sklápěcí sedadla' },
  promitacka: { w: 1, d: 1, h: 1.5, solid: true, cs: 'Promítačka' },
  podium: { w: 4, d: 2, h: 0.6, solid: true, cs: 'Pódium' },
  bubny: { w: 2, d: 2, h: 1.3, solid: true, cs: 'Bicí souprava' },
  // ——— nádraží ———
  lavice_cekarna: { w: 3, d: 1, h: 1, solid: true, cs: 'Nádražní lavice' },
  kufry: { w: 2, d: 1, h: 1, solid: true, box: 'kufr', cs: 'Hromada kufrů' },
  pokladna: { w: 2, d: 1, h: 2.1, solid: true, box: 'kasa', cs: 'Pokladna' },
  vaha: { w: 1, d: 1, h: 1.4, solid: true, cs: 'Nádražní váha' },
  // ——— obchod ———
  pult_obchod: { w: 3, d: 1, h: 1.1, solid: true, box: 'pult', cs: 'Prodejní pult' },
  mrazak: { w: 2, d: 1, h: 1, solid: true, box: 'mrazak', cs: 'Mrazicí pult' },
  kasa: { w: 1, d: 1, h: 1.2, solid: true, box: 'kasa', cs: 'Kasa' },
  // ——— loď ———
  kormidlo: { w: 1, d: 1, h: 1.4, solid: true, cs: 'Kormidlo' },
  kajuta_postel: { w: 1, d: 2, h: 1.7, solid: true, box: 'postel', cs: 'Lodní kóje' },
  hromada_siti: { w: 2, d: 1, h: 0.8, solid: true, box: 'site', cs: 'Hromada sítí' },
  motor_lod: { w: 3, d: 2, h: 1.7, solid: true, box: 'stroj', cs: 'Lodní motor' },
  // ——— elektrárna ———
  turbina: { w: 4, d: 3, h: 2.4, solid: true, box: 'stroj', cs: 'Parní turbína' },
  transformator: { w: 2, d: 2, h: 2.2, solid: true, cs: 'Transformátor' },
  kotel_parni: { w: 3, d: 2, h: 2.7, solid: true, box: 'stroj', cs: 'Parní kotel' },
  rozvodna: { w: 3, d: 1, h: 2.2, solid: true, cs: 'Rozvodný panel' },
  // ——— laboratoř ———
  stul_lab: { w: 2, d: 1, h: 1.3, solid: true, box: 'laborator', cs: 'Laboratorní stůl' },
  mraznicka_lab: { w: 1, d: 1, h: 1.9, solid: true, box: 'laborator', cs: 'Laboratorní mraznička' },
  // ——— venkov, sklep, jurta ———
  pec_ruska: { w: 2, d: 2, h: 1.9, solid: true, box: 'sporak', cs: 'Ruská pec' },
  truhla_malovana: { w: 2, d: 1, h: 0.8, solid: true, box: 'truhla', cs: 'Malovaná truhla' },
  police_kompoty: { w: 2, d: 1, h: 1.9, solid: true, box: 'kompoty', cs: 'Police kompotů' },
  hromada_brambor: { w: 1, d: 1, h: 0.6, solid: true, box: 'brambory', cs: 'Hromada brambor' },
  hromada_uhli: { w: 2, d: 2, h: 0.9, solid: true, box: 'uhlak', cs: 'Hromada uhlí' },
  ohniste_jurta: { w: 1, d: 1, h: 0.6, solid: true, cs: 'Otevřené ohniště' },
  lehatko_jurta: { w: 2, d: 1, h: 0.6, solid: true, box: 'postel', cs: 'Pestré lehátko' },
  tkalcovsky_stav: { w: 2, d: 1, h: 1.5, solid: true, box: 'siti', cs: 'Tkalcovský stav' },
  // ——— krypta, trezor ———
  sarkofag: { w: 2, d: 1, h: 0.9, solid: true, box: 'sarkofag', cs: 'Kamenná rakev' },
  trezor_velky: { w: 2, d: 1, h: 2, solid: true, box: 'trezor', cs: 'Velký trezor' },
  // ——— vězení, tábor ———
  pricna: { w: 1, d: 2, h: 0.6, solid: true, box: 'pricna', cs: 'Vězeňská pryčna' },
  mriz: { w: 2, d: 1, h: 2.6, solid: true, cs: 'Mříž' },
  kamna_plech: { w: 1, d: 1, h: 1.2, solid: true, cs: 'Plechová kamna' }
});
export type VecVnitrek = keyof typeof DEF_VNITREK;

/** Světla věcí do vnitřků (stejný tvar jako LIGHTS v props.ts), svítí při on. */
export const SVETLA_VNITREK: Partial<Record<VecVnitrek, Svetlo>> = {
  lampa_operacni: { color: 0xd4ecff, int: 3.4, dist: 6.5, y: 1.25, z: 0.85 },
  rentgen: { color: 0x8fe8d0, int: 1.5, dist: 4, y: 1.3, z: 0.75 },
  psaci_stul: { color: 0xd0f0b0, int: 1.7, dist: 4.5, y: 1.55, z: 0.3 },
  pec_tavici: { color: 0xff7a2a, int: 5, dist: 8.5, y: 1.3, z: 1.35, flicker: 0.25 },
  lis: { color: 0xff7a30, int: 1.6, dist: 3.5, y: 0.95, z: 0.75 },
  rozvadec: { color: 0xb8ffc0, int: 0.8, dist: 2.8, y: 1.5, z: 0.75 },
  sloup_metro: { color: 0xffd9a0, int: 2, dist: 6.5, y: 1.9, z: 1.25 },
  vagon: { color: 0xffc27a, int: 4.5, dist: 9, y: 2.1, z: 2.4 },
  turniket: { color: 0x8affa0, int: 0.4, dist: 2.6, y: 1.35, z: 0.5 },
  zila_ruda: { color: 0x7dff6a, int: 0.9, dist: 4, y: 0.95, z: 0.95 },
  klec: { color: 0xffc27a, int: 4, dist: 6, y: 2.1 },
  pult: { color: 0x9ae8c0, int: 2.2, dist: 4.5, y: 1.35, z: 0.6 },
  salovy_pocitac: { color: 0xffc890, int: 1.2, dist: 3, y: 1.5, z: 0.65 },
  mapa_stena: { color: 0xffa060, int: 1.6, dist: 5.5, y: 1.5, z: 1.1 },
  raketa_uvnitr: { color: 0xffa050, int: 3.2, dist: 7.5, y: 1.4, z: 2 },
  kotel_kuchyn: { color: 0xff8a3a, int: 1.6, dist: 3.4, y: 0.3, z: 0.6, flicker: 0.3 },
  recepce: { color: 0xffc27a, int: 2, dist: 5.5, y: 1.95, z: 0.8 },
  bar: { color: 0xffb45a, int: 2.2, dist: 6, y: 2.05, z: 0.75 },
  ikonostas: { color: 0xffb860, int: 2.8, dist: 7.5, y: 1.6, z: 1.45, flicker: 0.12 },
  oltar: { color: 0xffb050, int: 1.9, dist: 5.5, y: 1.85, z: 0.75, flicker: 0.2 },
  svicny: { color: 0xffa84a, int: 3.2, dist: 7.5, y: 2.05, flicker: 0.25 },
  mihrab: { color: 0xffd9a0, int: 1.6, dist: 5, y: 1.7, z: 0.95 },
  podium: { color: 0xffc27a, int: 2, dist: 5.5, y: 1.3, z: 0.4 },
  promitacka: { color: 0xe8f0ff, int: 2.2, dist: 6.5, y: 1, z: 1.3, flicker: 0.3 },
  pokladna: { color: 0xffc27a, int: 2.2, dist: 5.5, y: 1.55, z: 1.15 },
  mrazak: { color: 0xa8d8ff, int: 1, dist: 4, y: 1.75, z: 0.45 },
  turbina: { color: 0xffc890, int: 2.6, dist: 5, y: 1.6, z: 1.7 },
  kotel_parni: { color: 0xff7a30, int: 3.4, dist: 7.5, y: 0.95, z: 1.45, flicker: 0.3 },
  rozvodna: { color: 0xffd9a0, int: 1.9, dist: 5.5, y: 1.7, z: 1.05 },
  stul_lab: { color: 0xa8ffd8, int: 0.8, dist: 4, y: 1.85, z: 0.55 },
  mraznicka_lab: { color: 0x6ab8ff, int: 1.5, dist: 5, y: 1.05, z: 1.25 },
  pec_ruska: { color: 0xff8a3a, int: 3, dist: 7, y: 1, z: 1.6, flicker: 0.3 },
  ohniste_jurta: { color: 0xff8436, int: 3.4, dist: 8, y: 1.5, flicker: 0.4 },
  kamna_plech: { color: 0xff7a30, int: 2.4, dist: 6, y: 0.6, z: 1.05, flicker: 0.3 }
};

export const VNITREK: Record<VecVnitrek, Kresli> = {
  // ═════════════ nemocnice ═════════════
  luzko(g, r, o) {
    const s = r.f(0, 40),
      R = nater('#c9c7ba', s, 0.16, 0.4),
      T = (P: V3[], q = 0.02) => pipe(g, P, q, R, { seg: 5 }),
      DE = r.pick(['#5d6b58', '#6b5a48', '#56667a']);
    // čela: oblouk z trubky, příčky a plechová výplň s číslem
    for (const [z, H] of [
      [-0.92, 0.98],
      [0.92, 0.74]
    ]) {
      T(
        crv(
          [
            [-0.42, 0.06, z],
            [-0.42, H * 0.6, z],
            [-0.4, H - 0.08, z],
            [-0.3, H, z],
            [0.3, H, z],
            [0.4, H - 0.08, z],
            [0.42, H * 0.6, z],
            [0.42, 0.06, z]
          ],
          11
        ),
        0.024
      );
      kv(g, 0, 0.42, z, 0.8, H - 0.56, 0.02, R, { b: 0.008 });
      for (const x of [-0.42, 0.42]) kolecko(g, x, z, 0.045, 0.3);
    }
    for (const x of [-0.41, 0.41]) nos(g, [x, 0.36, -0.9], [x, 0.36, 0.9], 0.03, 0.06, R, { cap: false });
    // matrace, prostěradlo, přikrývka přehnutá u hlavy
    kv(g, 0, 0.38, 0, 0.82, 0.13, 1.76, p => dk(SMA, 0.86 + 0.2 * nz(p[0] * 5, p[2] * 5, s)), { b: 0.035 });
    for (let i = 0; i < 5; i++) kr(g, 0.412, 0.395, -0.8 + i * 0.12, 0.004, 0.09, 0.03, '#6f8596');
    polstar(g, 0.02, 0.5, -0.66, 0.6, 0.13, 0.36, p => dk('#d8d5c8', 0.8 + 0.35 * nz(p[0] * 7 + s, p[2] * 7)), { ry: r.f(-0.12, 0.12), rx: -0.08 });
    const kryt = (z0: number, z1: number, y: number, c: (v: number) => Cl, pad: number, w = 0.45) =>
      patch(
        g,
        8,
        6,
        (u, v) => {
          const x = lp(-1, 1, u),
            q = Math.abs(x) > 0.86 ? 1 : 0;
          return [
            x * w,
            y - (q ? pad * (1 + 0.25 * Math.sin(v * 9 + s + x)) : 0) + 0.025 * nz(u * 6 + s, v * 6) * (1 - q),
            lp(z1, z0, v) + (q ? 0.012 * Math.sin(v * 11) : 0)
          ];
        },
        (p, u, v) => dk(c(v), 0.84 + 0.3 * nz(p[0] * 6 + s, p[2] * 6)),
        {}
      );
    if (o.broken) {
      kryt(0.1, 0.86, 0.53, v => (v < 0.17 ? '#b9ad84' : DE), 0.34);
      for (const [x, z, a] of [
        [0.05, -0.2, 0.14],
        [-0.12, -0.05, 0.08],
        [0.18, -0.02, 0.05]
      ]) {
        g.push()
          .t(x, 0.514, z)
          .rx(-PI / 2);
        disc(g, a, '#5a211b', { seg: 8, ry: a * 0.7 });
        g.pop();
      }
    } else {
      kryt(-0.3, 0.86, 0.53, v => (v < 0.17 ? '#b9ad84' : DE), 0.2);
      kryt(-0.42, -0.18, 0.55, () => '#d8d5c8', 0.13);
    }
    // teplotní karta u nohou, bažant pod postelí
    kr(g, 0.12, 0.36, 0.945, 0.24, 0.32, 0.012, '#6b4a30');
    ob(g, 0.02, 0.38, 0.22, 0.65, 0.953, '#d8d0b6');
    for (let i = 0; i < 4; i++)
      pas(g, [0.035 + i * 0.045, 0.46 + (i % 2 ? 0.1 : 0)], [0.08 + i * 0.045, 0.46 + (i % 2 ? 0 : 0.1)], 0.016, 0.956, '#b0352a');
    ob(g, -0.3, 0.52, -0.14, 0.64, 0.932, '#4f6d80');
    g.push().t(-0.22, 0.54, 0.935);
    napis(g, String(r.int(2, 9)), 0.08, '#e0dccb', { t: 0.018 });
    g.pop();
    g.push().t(0.24, 0, 0.42);
    rot(
      g,
      [
        [0.09, 0],
        [0.13, 0.1],
        [0.15, 0.12],
        [0.12, 0.11],
        [0, 0.05]
      ],
      p => (p[1] > 0.105 ? C('#3f5f86') : C('#cfccc0')),
      { seg: 9 }
    );
    g.pop();
  },
  operacni_stul(g, r, o) {
    const s = r.f(0, 40),
      KU = (p: V3): C3 => dk('#2b3230', 0.8 + 0.5 * nz(p[0] * 5 + s, p[1] * 5, p[2] * 5)),
      N = (a: V3, b: V3, w = 0.03) => nos(g, a, b, w, w, CHR, { e: LESK, cap: false });
    // noha: litinová pata, sloup s hydraulikou, šlapka
    kv(g, 0, 0.0, 0.05, 0.56, 0.12, 0.86, nater('#8d9a92', s, 0.18, 0.2), { b: 0.04 });
    kv(g, 0, 0.12, 0.05, 0.34, 0.3, 0.4, nater('#a6b0a6', s, 0.12), { b: 0.03 });
    valec(g, [0, 0.42, 0.05], [0, 0.74, 0.05], 0.1, CHR, 10, { e: LESK });
    kv(g, 0, 0.7, 0.05, 0.36, 0.1, 0.56, nater('#a6b0a6', s, 0.12), { b: 0.02 });
    nos(g, [0.2, 0.1, 0.3], [0.44, 0.05, 0.42], 0.07, 0.03, TMA);
    // deska ze čtyř dílů: záda zvednutá, nohy sklopené
    const dil = (z0: number, y0: number, z1: number, y1: number, w: number) => {
      const L = Math.hypot(z1 - z0, y1 - y0);
      g.push()
        .t(0, (y0 + y1) / 2, (z0 + z1) / 2)
        .rx(Math.atan2(y0 - y1, z1 - z0));
      kr(g, 0, -0.04, 0, w * 0.96, 0.04, L * 0.98, CHR, { e: LESK });
      polstar(g, 0, 0, 0, w, 0.075, L * 0.96, KU, { r: 0.03, e: -0.3 });
      for (const x of [-1, 1]) kr(g, x * (w / 2 + 0.02), -0.035, 0, 0.022, 0.03, L * 0.92, CHR, { e: LESK });
      g.pop();
    };
    if (!o.broken) dil(-0.92, 1.0, -0.66, 0.99, 0.32);
    dil(-0.64, 0.98, 0.0, 0.84, 0.52);
    dil(0.02, 0.84, 0.44, 0.84, 0.52);
    if (o.broken) dil(0.47, 0.8, 0.6, 0.38, 0.48);
    else dil(0.46, 0.83, 0.92, 0.68, 0.48);
    // opěrka ruky a kožené popruhy
    g.push().t(0.36, 0.93, -0.42).rz(0.06).ry(0.12);
    kr(g, 0, -0.03, 0, 0.24, 0.025, 0.12, CHR, { e: LESK });
    polstar(g, 0.01, 0, 0, 0.24, 0.05, 0.13, KU, { r: 0.02, e: -0.3 });
    kr(g, 0.05, 0.02, 0, 0.05, 0.05, 0.15, '#7d4a28');
    g.pop();
    for (const [z, y] of [
      [o.broken ? 0.3 : 0.62, o.broken ? 0.925 : 0.86],
      [0.12, 0.925]
    ])
      (kr(g, 0, y - 0.01, z, 0.54, 0.015, 0.07, '#7d4a28'), kr(g, 0.1, y, z, 0.06, 0.014, 0.085, MOS, { e: LESK }));
    // zelené plátno s otvorem a skvrnou
    const PL = r.pick(['#4d8a72', '#4f7f8a']);
    latka(g, [-0.31, 0.62, 0.34], [0.33, 0.56, 0.36], [0.33, 0.66, -0.34], [-0.31, 0.72, -0.34], 1, 1, PL);
    patch(
      g,
      10,
      7,
      (u, v) => {
        const x = lp(-1, 1, u),
          q = Math.max(0, Math.abs(x) - 0.8) / 0.2,
          z = lp(0.36, -0.36, v),
          y = z > 0 ? 0.918 : lp(0.918, 0.998, -z / 0.36);
        return [
          x * 0.29 + (q ? Math.sign(x) * 0.03 : 0),
          y + 0.014 + 0.014 * nz(u * 7 + s, v * 7) - (q ? 0.26 + 0.05 * Math.sin(v * 9 + x) : 0),
          z + (q ? 0.02 * Math.sin(v * 13) : 0)
        ];
      },
      p =>
        mx(
          dk(PL, 0.8 + 0.35 * nz(p[0] * 7 + s, p[2] * 7)),
          '#5c1f1a',
          o.broken || r.seed % 2 ? sst(0.15, 0.09, Math.hypot(p[0] - 0.04, p[2] + 0.08)) * 0.9 : 0
        ),
      {}
    );
    if (o.broken) {
      // utržená opěrka hlavy na zemi, převržený tác a rozsypané nástroje
      g.push().t(-0.25, 0.05, -0.62).ry(0.5).rz(0.12);
      polstar(g, 0, 0, 0, 0.32, 0.075, 0.25, KU, { r: 0.03, e: -0.3 });
      g.pop();
      g.push().t(0.2, 0.0, 0.76).ry(-0.35).rx(-0.16);
      kv(g, 0, 0.02, 0, 0.46, 0.025, 0.34, '#b9bcb6', { b: 0.008, e: -0.45 });
      vod(g, -0.2, -0.14, 0.2, 0.14, 0.049, '#7fa695');
      g.pop();
      for (let i = 0; i < 7; i++) {
        const x = r.f(-0.42, 0.2),
          z = r.f(0.62, 0.92),
          a = r() * 6;
        nos(
          g,
          [x, 0.012, z],
          [x + Math.cos(a) * 0.13 * (x < -0.3 ? 0.4 : 1), 0.012, z + Math.sin(a) * 0.06],
          0.02,
          0.014,
          i == 4 ? '#8f3a2a' : '#d6d8d2',
          { e: -0.5 }
        );
      }
      kaluz(g, -0.2, 0.005, 0.72, 0.2, 0.13, '#5c1f1a', s, -0.2);
      return;
    }
    // stolek s nástroji
    for (const x of [-0.12, 0.12]) N([x - 0.22, 0.02, 0.86], [x - 0.22, 1.06, 0.86], 0.02);
    nos(g, [-0.42, 0.02, 0.86], [0.0, 0.02, 0.86], 0.03, 0.03, KOV);
    kv(g, -0.22, 1.06, 0.76, 0.46, 0.025, 0.4, '#b9bcb6', { b: 0.008, e: -0.45 });
    vod(g, -0.42, 0.59, -0.02, 0.93, 1.088, '#7fa695');
    for (let i = 0; i < 6; i++) {
      const x = -0.37 + i * 0.06;
      nos(g, [x, 1.097, 0.64 + (i % 3) * 0.02], [x + 0.012, 1.097, 0.86 - (i % 2) * 0.04], 0.018, 0.012, i == 4 ? '#8f3a2a' : '#d6d8d2', { e: -0.6 });
    }
  },
  lampa_operacni(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#c4c7bc', s, 0.12, 0.3);
    // kříž s kolečky a závažím
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4,
        c = Math.cos(a),
        q = Math.sin(a);
      nos(g, [c * 0.04, 0.12, q * 0.04 - 0.1], [c * 0.42, 0.09, q * 0.42 - 0.02], 0.07, 0.05, B);
      kolecko(g, c * 0.42, q * 0.42 - 0.02, 0.045, a);
    }
    g.push().t(0, 0.1, -0.1);
    rot(
      g,
      [
        [0.17, 0],
        [0.17, 0.12],
        [0.13, 0.18],
        [0.05, 0.2]
      ],
      B,
      { seg: 12 }
    );
    g.pop();
    pipe(
      g,
      crv(
        [
          [0, 0.28, -0.1],
          [0, 1.0, -0.12],
          [0, 1.62, -0.16],
          [0, 1.88, -0.1],
          [0, 1.9, 0.06]
        ],
        10
      ),
      0.028,
      CHR,
      { seg: 7, e: LESK }
    );
    valec(g, [0, 0.86, -0.12], [0, 0.98, -0.12], 0.05, TMA, 8);
    kr(g, 0.06, 0.9, -0.12, 0.09, 0.03, 0.03, TMA);
    // vidlice a talíř s čočkami, natočený do místnosti
    g.push()
      .t(0, 1.52, 0.1)
      .ry(0.42)
      .rx(o.broken ? 0.95 : 0.32);
    pipe(
      g,
      [
        [-0.42, 0, 0],
        [-0.36, 0.3, -0.06],
        [0, 0.42, -0.08],
        [0.36, 0.3, -0.06],
        [0.42, 0, 0]
      ],
      0.017,
      CHR,
      { seg: 5, e: LESK }
    );
    g.push().rx(PI / 2);
    rot(
      g,
      [
        [0, -0.24],
        [0.14, -0.22],
        [0.29, -0.14],
        [0.38, -0.02],
        [0.4, 0.05],
        [0.37, 0.06],
        [0.35, 0.03]
      ],
      p => mx(B(p), '#8fa39a', 0.35 * sst(-0.1, -0.2, p[1])),
      { seg: 20 }
    );
    g.pop();
    g.t(0, 0, 0.034);
    disc(g, 0.355, on ? '#4f626b' : '#4a5452', { seg: 20, e: -0.4 });
    const [k, e] = zar('#cfe9ff', 0.42, 0.42);
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * TAU,
        q = i == 6 ? 0 : 0.232,
        rad = i == 6 ? 0.1 : 0.088,
        zh = !on || (i == 4 && r.seed % 3 == 0);
      g.push().t(Math.cos(a) * q, Math.sin(a) * q, 0.01);
      disc(g, rad + 0.018, '#c9cdc8', { seg: 11, e: LESK });
      g.t(0, 0, 0.008);
      disc(g, rad, zh ? '#39464a' : k, { seg: 11, e: zh ? -0.9 : e, mid: zh ? '#6f8085' : k });
      if (o.broken && i % 2) for (let j = 0; j < 3; j++) pas(g, [0, 0], [Math.cos(j * 2.1) * rad, Math.sin(j * 2.1) * rad], 0.012, 0.004, '#c5d0d0');
      g.pop();
    }
    valec(g, [0, 0, 0.02], [0, 0, 0.13], 0.022, '#3a3d3b', 7);
    g.pop();
  },
  skrin_leky(g, r, o) {
    const s = r.f(0, 40),
      B = nater('#cfcdbf', s, 0.1, 0.35),
      z = -0.24,
      D = 0.44,
      zF = z + D / 2;
    // korpus: plná záda a boky, nahoře police za sklem, dole plechová dvířka
    for (const x of [-0.4, 0.4]) for (const q of [-0.17, 0.17]) kr(g, x, 0, z + q, 0.04, 0.12, 0.04, '#8f8c80');
    kv(g, 0, 0.12, z, 0.92, 0.62, D, B, { b: 0.014 });
    for (const x of [-0.45, 0.45]) kv(g, x, 0.74, z, 0.022, 1.1, D, B, { b: 0.006 });
    ob(g, -0.44, 0.74, 0.44, 1.84, z - D / 2 + 0.01, '#4a605a');
    q4(
      g,
      [0.46, 0.12, z - D / 2 - 0.004],
      [-0.46, 0.12, z - D / 2 - 0.004],
      [-0.46, 1.86, z - D / 2 - 0.004],
      [0.46, 1.86, z - D / 2 - 0.004],
      '#8d8b7e'
    );
    kv(g, 0, 1.82, z, 0.94, 0.06, D + 0.02, B, { b: 0.014 });
    const cs = ['#7a4a22', '#8a5a2a', '#55707e', '#c9c5b2', '#5f7a4a', '#8f3a2e', '#3f6a78'];
    for (const [i, y] of [0.75, 1.1, 1.46].entries()) {
      if (i) kr(g, 0, y - 0.016, z, 0.87, 0.016, D - 0.04, '#9fb0aa', { e: -0.5 });
      if (o.broken && i == 1) continue;
      let x = -0.38;
      while (x < 0.36) {
        const b = r.f(0.032, 0.052),
          c = r.pick(cs);
        if (r.ch(0.85)) {
          if (r.ch(0.7)) lahev(g, x + b, y, z + r.f(0.02, 0.12), r.f(0.17, 0.28), c, { r: b, vicko: r.pick(['#c9c5b2', '#2c2a27', '#8f3a2e']) });
          else kr(g, x + b, y, z + 0.08, b * 2, r.f(0.06, 0.13), 0.12, r.pick(['#c9c5b2', '#b56a4a', '#7f95a0']));
        }
        x += b * 2 + 0.018;
      }
    }
    // dvířka se sklem: rám, odlesk; pravá pootevřená
    const dv = (L: number, sm: number) => {
      const t = 0.035;
      for (const [a, b] of [
        [0, t],
        [L - t, L]
      ])
        ob(g, sm > 0 ? a : -b, 0.02, sm > 0 ? b : -a, 1.06, 0.004, SMA);
      for (const y of [0.02, 1.025]) ob(g, sm > 0 ? 0 : -L, y, sm > 0 ? L : 0, y + t, 0.005, SMA);
      if (!o.broken)
        for (const q of [0.1, 0.17]) pas(g, [sm * q, 0.2 + q], [sm * (q + 0.2), 0.75 + q], q > 0.12 ? 0.012 : 0.035, 0.002, '#a9c0c0', -1);
      kr(g, sm * (L - 0.02), 0.45, 0.012, 0.02, 0.12, 0.025, CHR, { e: LESK });
    };
    g.push().t(-0.44, 0.74, zF);
    dv(0.44, 1);
    g.pop();
    g.push().t(0.44, 0.74, zF).ry(1.38);
    dv(0.44, -1);
    g.pop();
    if (o.broken) debris(g, r, 9, 0.35, 0.12, 0.06, ['#9fb4b0', '#7a4a22', '#c9c5b2']);
    // dolní dvířka s červeným křížem
    ob(g, -0.43, 0.16, 0.43, 0.7, zF + 0.003, '#8f8d80');
    for (const x of [-0.215, 0.215]) kv(g, x, 0.17, zF, 0.415, 0.52, 0.02, B, { b: 0.008 });
    g.push().t(0, 0.43, zF + 0.024);
    ob(g, -0.13, -0.045, 0.13, 0.045, 0, '#b3281f', 0, 1);
    ob(g, -0.045, -0.13, 0.045, 0.13, 0.002, '#b3281f', 0, 1);
    g.pop();
    for (const x of [-0.05, 0.05]) kr(g, x, 0.6, zF + 0.02, 0.016, 0.07, 0.02, CHR, { e: LESK });
    // nahoře krabice a vata ve skle
    kv(g, -0.2, 1.88, z, 0.34, 0.07, 0.24, '#b7a27a', { b: 0.008, ry: 0.1 });
    lahev(g, 0.24, 1.88, z + 0.02, 0.1, '#c5d2cc', { r: 0.055, seg: 7 });
  },
  kapacka(g, r, o) {
    const s = r.f(0, 40),
      T = (P: V3[], q = 0.013) => pipe(g, P, q, CHR, { seg: 5, e: LESK });
    g.push()
      .t(-0.16, o.broken ? 0.034 : 0, -0.12)
      .rz(o.broken ? -0.13 : 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5;
      nos(g, [0, 0.13, 0], [Math.cos(a) * 0.29, 0.075, Math.sin(a) * 0.29], 0.035, 0.03, '#8f918c', { e: LESK });
      kolecko(g, Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.036, a);
    }
    T(
      [
        [0, 0.1, 0],
        [0, 1.0, 0]
      ],
      0.02
    );
    T([
      [0, 1.0, 0],
      [0, 1.74, 0]
    ]);
    valec(g, [0, 0.96, 0], [0, 1.06, 0], 0.035, TMA, 7);
    // ramínka a láhve dnem vzhůru
    T(
      crv(
        [
          [-0.2, 1.68, 0.02],
          [-0.2, 1.75, 0.02],
          [0, 1.79, 0],
          [0.2, 1.75, 0.02],
          [0.2, 1.68, 0.02]
        ],
        8
      )
    );
    const flak = (x: number, c: Cl, hl: number, L: number) => {
      g.push().t(x, 1.38, 0.02);
      rot(
        g,
        [
          [0.02, 0],
          [0.024, 0.05],
          [0.078, 0.1],
          [0.08, 0.1 + L * 0.5],
          [0.08, 0.1 + L],
          [0.06, 0.12 + L],
          [0, 0.12 + L]
        ],
        p => (p[1] < hl ? dk(c, 0.75 + p[1]) : mx('#c4d2cf', c, 0.12)),
        { seg: 9, e: -0.9 }
      );
      rot(
        g,
        [
          [0.083, 0.17],
          [0.083, 0.24]
        ],
        '#d8d2bd',
        { seg: 9 }
      );
      kr(g, 0, -0.03, 0, 0.045, 0.04, 0.045, '#8f3a2a');
      T(
        [
          [0, 0.12 + L, 0],
          [0, 0.19 + L, 0]
        ],
        0.008
      );
      g.pop();
    };
    flak(-0.2, '#c99a35', 0.2, 0.15);
    if (!o.broken) flak(0.2, '#8f1f1c', 0.24, 0.17);
    // hadičky: komůrka, tlačka, konec visí přes stoličku
    for (const [x, c] of [
      [-0.2, '#cdb272'],
      [0.2, '#a5302a']
    ] as [number, Cl][]) {
      if (o.broken && x > 0) continue;
      kr(g, x, 1.22, 0.02, 0.028, 0.075, 0.028, '#c9d4cf', { e: -0.7 });
      pipe(
        g,
        crv(
          [
            [x, 1.36, 0.02],
            [x, 1.2, 0.03],
            [x * 1.2 + 0.1, 0.85, 0.18],
            [0.22 + x * 0.3, 0.55, 0.34],
            [0.36 + x * 0.2, 0.62, 0.36]
          ],
          10
        ),
        0.009,
        c,
        { seg: 4 }
      );
    }
    g.pop();
    if (o.broken) {
      // spadlá láhev: kaluž, střepy, utržená hadička
      kaluz(g, 0.2, 0.006, 0.36, 0.26, 0.12, '#6a1512', s, -0.35);
      for (let i = 0; i < 9; i++) {
        const x = r.f(0, 0.42),
          z = r.f(0.24, 0.46),
          q = r.f(0.03, 0.06);
        t3(g, [x, 0.012, z], [x + q, 0.02, z + 0.01], [x + q * 0.4, 0.05, z - q], '#c4d2cf', undefined, undefined, -0.8);
      }
      pipe(
        g,
        crv(
          [
            [0.02, 0.012, 0.44],
            [-0.12, 0.012, 0.34],
            [-0.26, 0.012, 0.42],
            [-0.4, 0.012, 0.3]
          ],
          7
        ),
        0.009,
        '#a5302a',
        { seg: 4 }
      );
    }
    // stolička s emitní miskou
    g.push().t(0.2, 0, 0.18);
    for (const [x, z] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [0.17, 0.17],
      [-0.17, 0.17]
    ])
      nos(g, [x * 1.15, 0, z * 1.15], [x, 0.46, z], 0.026, 0.026, '#b9b7aa', { cap: false });
    kv(g, 0, 0.45, 0, 0.42, 0.035, 0.42, nater('#d0cdbf', s, 0.12, 0), { b: 0.012 });
    nadoba(
      g,
      0.27,
      0.17,
      [
        [0.03, 0.487],
        [0, 0.53],
        [0.012, 0.53],
        [0.04, 0.5],
        [0.2, 0.5]
      ],
      p => (p[1] > 0.52 ? C('#3f5f86') : C('#d6d4ca')),
      { seg: 12, p: 2.4 }
    );
    nos(g, [-0.1, 0.52, 0.02], [0.13, 0.54, -0.03], 0.024, 0.024, '#c9d6d6', { e: -0.8 });
    nos(g, [0.13, 0.54, -0.03], [0.19, 0.545, -0.043], 0.008, 0.008, KOV);
    kr(g, 0.1, 0.485, 0.15, 0.1, 0.03, 0.06, '#d8d6cc', { ry: 0.4 });
    g.pop();
  },
  rentgen(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      Z = nater('#7d9488', s, 0.18, 0.35),
      T = (P: V3[], q = 0.02) => pipe(g, P, q, CHR, { seg: 6, e: LESK });
    // stupátko a dva sloupy s kladkami
    kv(g, -0.38, 0, -0.06, 1.12, 0.12, 0.8, nater('#5d6660', s, 0.25, 0.2), { b: 0.03 });
    vod(g, -0.72, 0.02, -0.04, 0.3, 0.124, '#2c2a28');
    for (const x of [-0.82, 0.06]) {
      kv(g, x, 0.12, -0.3, 0.12, 1.84, 0.16, Z, { b: 0.02 });
      vypln(g, x, -0.3, 0.1, 0.14, 0.3, 1.9);
      ob(g, x - 0.02, 0.2, x + 0.02, 1.9, -0.215, CHR, LESK);
    }
    kv(g, -0.38, 1.86, -0.3, 1.06, 0.12, 0.2, Z, { b: 0.02 });
    // rentgenka za štítem: válec s olejem a kabely
    valec(g, [-0.62, 1.5, -0.34], [-0.14, 1.5, -0.34], 0.1, '#a7a99e', 9);
    for (const x of [-0.5, -0.26])
      pipe(
        g,
        crv(
          [
            [x, 1.58, -0.34],
            [x, 1.8, -0.36],
            [0.3 + x * 0.2, 1.93, -0.38],
            [0.62 + x * 0.1, 1.6, -0.36],
            [0.62 + x * 0.1, 1.04, -0.3]
          ],
          12
        ),
        0.026,
        '#1d1b1a',
        { seg: 5 }
      );
    // štít: na zeleném stínítku svítí hrudník
    const X = -0.38,
      Y = 1.34,
      zS = -0.1;
    kv(g, X, Y - 0.42, zS - 0.09, 0.78, 0.84, 0.09, Z, { b: 0.025 });
    for (const x of [-0.44, 0.44]) nos(g, [X + x, Y, -0.3], [X + x, Y, zS - 0.04], 0.05, 0.08, KOV);
    const [k, e] = zar('#3fae92', 0.16, 0.4),
      [k2, e2] = zar('#c8ffe8', 0.5, 0.5);
    q4(
      g,
      [X - 0.33, Y - 0.36, zS + 0.004],
      [X + 0.33, Y - 0.36, zS + 0.004],
      [X + 0.33, Y + 0.36, zS + 0.004],
      [X - 0.33, Y + 0.36, zS + 0.004],
      on ? dk(k, 0.5) : '#1f3a34',
      on ? dk(k, 0.6) : '#1f3a34',
      on ? k : '#35544a',
      on ? k : '#35544a',
      on ? e : -0.7
    );
    {
      const c = on ? k2 : '#6f8a80',
        q = on ? e2 : 0,
        z = zS + 0.009,
        P = (a: V2, b: V2, w: number) => pas(g, [X + a[0], Y + a[1]], [X + b[0], Y + b[1]], w, z, c, q);
      // srdce a plíce tmavší, žebra a páteř světlé
      for (const m of [-1, 1]) {
        g.push().t(X + m * 0.135, Y + 0.02, zS + 0.006);
        disc(g, 0.105, on ? dk('#0d2a22', 1) : '#152620', { seg: 10, ry: 0.23 });
        g.pop();
        P([m * 0.02, 0.27], [m * 0.25, 0.3], 0.026);
        for (let i = 0; i < 5; i++) {
          const y = 0.2 - i * 0.088;
          P([m * 0.02, y], [m * 0.13, y + 0.02], 0.022);
          P([m * 0.13, y + 0.02], [m * (0.235 + i * 0.006), y - 0.035], 0.022);
          P([m * (0.235 + i * 0.006), y - 0.035], [m * 0.17, y - 0.09], 0.016);
        }
      }
      for (let i = 0; i < 8; i++) ob(g, X - 0.02, Y - 0.33 + i * 0.082, X + 0.02, Y - 0.33 + i * 0.082 + 0.06, z + 0.002, c, q, 1);
    }
    for (const x of [-0.41, 0.41])
      T([
        [X + x, Y - 0.2, zS + 0.05],
        [X + x, Y + 0.2, zS + 0.05]
      ]);
    // ovládací pult s měřáky a výstražným trojlístkem
    g.push().t(0.62, 0, -0.06);
    kv(g, 0, 0, 0, 0.62, 0.84, 0.66, Z, { b: 0.025 });
    vypln(g, 0, 0, 0.56, 0.6, 0.2, 0.8);
    g.push().t(0, 0.84, 0);
    const S = [
      [-0.31, 0, 0.33],
      [0.31, 0, 0.33],
      [0.31, 0.22, -0.2],
      [-0.31, 0.22, -0.2]
    ] as V3[];
    q4(g, S[0], S[1], S[2], S[3], '#a5aa9c', '#a5aa9c', '#b9bcae', '#b9bcae');
    for (const m of [-1, 1]) t3(g, [m * 0.31, 0, 0.33], [m * 0.31, 0, -0.33], [m * 0.31, 0.22, -0.2], '#6d8278');
    q4(g, [0.31, 0, -0.33], [-0.31, 0, -0.33], [-0.31, 0.22, -0.2], [0.31, 0.22, -0.2], '#5d6f66');
    g.push()
      .t(0, 0.115, 0.072)
      .rx(-PI / 2 + Math.atan2(0.22, 0.53));
    for (const x of [-0.17, 0.17]) merak(g, x, 0.14, 0.006, 0.1, x > 0 ? 0.5 : -0.6, { on, seg: 12 });
    for (let i = 0; i < 4; i++) kontr(g, -0.2 + i * 0.13, -0.03, 0.008, 0.055, 0.045, ['#ff5a3a', '#ffc04a', '#7affa0', '#7affa0'][i], on && i != 1);
    for (const x of [-0.18, 0, 0.18]) valec(g, [x, -0.16, 0], [x, -0.16, 0.035], 0.04, TMA, 8);
    g.pop();
    g.pop();
    ob(g, -0.2, 0.3, 0.2, 0.7, 0.334, '#d0a12c', 0, 1);
    g.push().t(0, 0.5, 0.338);
    disc(g, 0.032, TMA, { seg: 8 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + PI / 2,
        A = (b: number, q: number): V3 => [Math.cos(a + b) * q, Math.sin(a + b) * q, 0.001];
      for (const b of [-0.52, 0]) q4(g, A(b, 0.055), A(b, 0.155), A(b + 0.52, 0.155), A(b + 0.52, 0.055), TMA);
    }
    g.pop();
    g.pop();
    if (o.broken)
      for (let i = 0; i < 5; i++)
        t3(
          g,
          [X + r.f(-0.3, 0.1), Y + r.f(-0.3, 0.1), zS + 0.014],
          [X + r.f(0.1, 0.3), Y + r.f(-0.3, 0.3), zS + 0.014],
          [X + r.f(-0.1, 0.2), Y + r.f(0.1, 0.34), zS + 0.014],
          '#0d0f0e'
        );
  },
  vana_lecebna(g, r, o) {
    const s = r.f(0, 40),
      B = nater('#d3d0c3', s, 0.1, 0.16),
      ME = '#b0703a';
    // podezdívka s modrými kachlíky a smaltovaná vana
    nadoba(
      g,
      0.94,
      1.72,
      [
        [0.05, 0],
        [0.05, 0.1],
        [0.02, 0.36],
        [0, 0.62],
        [0, 0.68],
        [0.05, 0.7],
        [0.09, 0.66],
        [0.13, 0.5]
      ],
      p => (p[1] < 0.05 ? C('#5f6f74') : B(p)),
      { seg: 22, p: 4 }
    );
    // voda: zelená minerálka, u okraje tmavší; rozbitá vana je vyteklá a prasklá
    if (o.broken) {
      nadoba(
        g,
        0.94,
        1.72,
        [
          [0.13, 0.5],
          [0.17, 0.24],
          [0.24, 0.17],
          [0.47, 0.16]
        ],
        p => mx(dk('#b5b09c', 0.6 + 0.5 * sst(0.14, 0.5, p[1])), '#5a4a2e', 0.8 * sst(0.45, 0.2, p[1] + 0.14 * nz(p[0] * 7 + s, p[2] * 5))),
        { seg: 22, p: 4 }
      );
      kaluz(g, 0.06, 0.175, 0.2, 0.17, 0.4, '#3a4a2e', s, -0.5);
      for (const [a, b] of [
        [
          [0.3, 0.68],
          [0.22, 0.5]
        ],
        [
          [0.22, 0.5],
          [0.36, 0.34]
        ],
        [
          [0.36, 0.34],
          [0.26, 0.1]
        ],
        [
          [0.22, 0.5],
          [0.06, 0.38]
        ]
      ] as [V2, V2][]) {
        g.push().ry(PI / 2);
        pas(g, a, b, 0.024, 0.474, '#2a2620');
        g.pop();
      }
      kaluz(g, 0.35, 0.005, -0.42, 0.115, 0.42, '#2f4a40', s + 3, -0.4);
    } else
      nadoba(
        g,
        0.72,
        1.5,
        [
          [0, 0.52],
          [0.1, 0.523],
          [0.36, 0.525]
        ],
        p => mx('#2f7f78', '#66b9a8', sst(0.35, 0.05, Math.hypot(p[0], p[2] * 0.6)) * 0.8 + 0.2 * nz(p[0] * 9 + s, p[2] * 9)),
        { seg: 22, p: 4, e: -1 }
      );
    // výztuhy a nápis hloubky
    for (const z of [-0.5, 0, 0.5]) kr(g, 0.455, 0.05, z, 0.03, 0.5, 0.05, '#8fa3a0');
    // měděné rozvody u hlavy: dva kohouty, teploměr, hadice s tryskou
    pipe(
      g,
      [
        [-0.3, 0, -0.93],
        [-0.3, 0.78, -0.93],
        [0.3, 0.78, -0.93],
        [0.3, 0, -0.93]
      ],
      0.03,
      ME,
      { seg: 7, e: -0.45 }
    );
    pipe(
      g,
      crv(
        [
          [0, 0.76, -0.92],
          [0, 0.8, -0.82],
          [0, 0.76, -0.7],
          [0, 0.66, -0.67]
        ],
        7
      ),
      0.032,
      ME,
      { seg: 7, e: -0.45 }
    );
    for (const [x, c] of [
      [-0.2, '#a5322a'],
      [0.2, '#2f5f8a']
    ] as [number, Cl][]) {
      g.push().t(x, 0.8, -0.86).rx(-0.9);
      ventil(g, 0.065, c);
      g.pop();
    }
    merak(g, 0.4, 0.72, -0.86, 0.07, 0.4);
    pipe(
      g,
      crv(
        [
          [0.3, 0.6, -0.9],
          [0.42, 0.72, -0.6],
          [0.36, 0.71, -0.2],
          [0.18, 0.56, 0.05],
          [0.05, 0.5, 0.2]
        ],
        12
      ),
      0.024,
      '#2a2523',
      { seg: 6 }
    );
    // madlo, dřevěný rošt přes vanu s ručníkem, stupínek
    pipe(
      g,
      [
        [-0.44, 0.64, 0.05],
        [-0.44, 0.78, 0.05],
        [-0.44, 0.78, 0.5],
        [-0.44, 0.64, 0.5]
      ],
      0.017,
      CHR,
      { seg: 5, e: LESK }
    );
    for (let i = 0; i < 4; i++) kr(g, 0, 0.7, 0.3 + i * 0.09, 0.92, 0.025, 0.07, dk('#8a6238', r.f(0.8, 1.15)), { ry: r.f(-0.02, 0.02) });
    latka(
      g,
      [-0.1, 0.735, 0.64],
      [0.24, 0.735, 0.62],
      [0.26, 0.735, 0.26],
      [-0.08, 0.735, 0.28],
      4,
      3,
      p => (Math.abs(p[2] - 0.55) < 0.05 ? C('#a5483a') : C('#cfcab8')),
      { zah: 0.02, s }
    );
    latka(g, [0.24, 0.42, 0.485 + 0.14], [0.26, 0.42, 0.26], [0.26, 0.73, 0.26], [0.24, 0.73, 0.62], 3, 2, '#b9b4a2', { zah: 0.02 });
    kv(g, 0, 0, 0.9, 0.62, 0.17, 0.18, fosna('#7a5a38', s), { b: 0.015 });
  },
  // ═════════════ škola ═════════════
  lavice_skolni(g, r, o) {
    const s = r.f(0, 40),
      Z = nater(r.pick(['#4f7d64', '#4f7488']), s, 0.16, 0.25),
      D = fosna('#9a6a3a', s, 0),
      H = (x: number, z: number, y = 0) => lp(0.62, 0.74, sst(0.02, -0.42, z)) + y + x * 0;
    // bočnice na lyžinách: žák sedí u diváka a kouká k tabuli
    for (const x of [-0.42, 0.42]) {
      kr(g, x, 0, 0, 0.06, 0.06, 0.94, '#3a463c');
      nos(g, [x, 0.05, -0.36], [x, 0.66, -0.3], 0.045, 0.3, Z, { cap: false });
      nos(g, [x, 0.05, 0.3], [x, 0.4, 0.28], 0.045, 0.22, Z, { cap: false });
      nos(g, [x, 0.34, 0.4], [x, 0.76, 0.45], 0.045, 0.07, Z);
      nos(g, [x, 0.3, -0.25], [x, 0.3, 0.3], 0.04, 0.06, Z, { cap: false });
    }
    // čelní deska, přihrádka, šikmá černá deska a rovná lišta s kalamářem
    kv(g, 0, 0.24, -0.4, 0.86, 0.44, 0.025, Z, { b: 0.008 });
    kr(g, 0, 0.47, -0.22, 0.84, 0.02, 0.36, '#7a5230');
    const P = (x: number, z: number, y: number): V3 => [x, H(x, z, y), z];
    const deska = (x0: number, x1: number) => {
      const a = P(x0, 0.03, 0),
        b = P(x1, 0.03, 0),
        c = P(x1, -0.33, 0),
        d = P(x0, -0.33, 0),
        c0 = '#26282a';
      q4(g, a, b, c, d, dk(c0, 1.25), c0, dk(c0, 1.1), dk(c0, 1.3), -0.5);
      for (const [p, q] of [
        [a, b],
        [b, c],
        [d, a]
      ])
        q4(g, [p[0], p[1] - 0.03, p[2]], [q[0], q[1] - 0.03, q[2]], q, p, '#7a5230');
    };
    deska(-0.455, -0.005);
    deska(0.005, 0.455);
    kv(g, 0, 0.71, -0.4, 0.92, 0.03, 0.14, D, { b: 0.008 });
    g.push().t(0.02, 0.74, -0.4);
    rot(
      g,
      [
        [0.035, 0],
        [0.042, 0.035],
        [0.02, 0.04],
        [0, 0.03]
      ],
      p => (Math.hypot(p[0], p[2]) < 0.025 ? C('#1c2a5a') : C('#d8d4c4')),
      { seg: 8 }
    );
    g.pop();
    nos(g, [-0.3, 0.752, -0.41], [-0.12, 0.752, -0.39], 0.02, 0.018, '#c98a2a');
    // otevřený sešit a čítanka
    const sesit = (x: number, z: number, a: number, L: Cl, w: number) => {
      g.push()
        .t(x, H(x, z, 0.008), z)
        .ry(a)
        .rx(Math.atan2(0.12, 0.36) * 1.25);
      for (const m of [-1, 1]) {
        q4(
          g,
          [m < 0 ? -w : 0, m < 0 ? 0.006 : 0.016, 0.12],
          [m < 0 ? 0 : w, m < 0 ? 0.016 : 0.006, 0.12],
          [m < 0 ? 0 : w, m < 0 ? 0.016 : 0.006, -0.12],
          [m < 0 ? -w : 0, m < 0 ? 0.006 : 0.016, -0.12],
          L
        );
        for (let i = 0; i < 4; i++)
          vod(
            g,
            m * w * 0.5 - w * 0.38,
            -0.08 + i * 0.045,
            m * w * 0.5 + w * (0.38 - 0.15 * ((i + 1) % 2)),
            -0.066 + i * 0.045,
            0.02,
            m > 0 && i < 2 ? '#a5483a' : '#4a5a8a'
          );
      }
      vod(g, -w - 0.01, -0.13, w + 0.01, 0.13, 0.002, '#a5483a');
      g.pop();
    };
    sesit(-0.22, -0.13, 0.12, '#d8d2ba', 0.15);
    if (!o.broken) sesit(0.24, -0.16, -0.2, '#cfc49c', 0.12);
    // sedák s opěradlem, aktovka na háčku
    for (const z of [0.21, 0.33]) kr(g, 0, 0.41, z, 0.9, 0.03, 0.11, hx(D([0, 0.4, z * 9])));
    if (!o.broken) kv(g, 0, 0.62, 0.435, 0.9, 0.13, 0.026, D, { b: 0.01, rx: 0.1 });
    else kv(g, 0.03, 0.02, 0.42, 0.88, 0.026, 0.1, D, { b: 0.01, ry: 0.04 });
    g.push().t(0.475, 0.3, -0.16).rz(0.03);
    kv(g, -0.015, 0, 0, 0.07, 0.26, 0.34, '#8a3f22', { b: 0.02 });
    kv(g, 0.004, 0.13, 0, 0.034, 0.14, 0.35, '#a04e2a', { b: 0.014 });
    for (const z of [-0.09, 0.09]) kr(g, 0.014, 0.08, z, 0.02, 0.1, 0.03, MOS);
    g.pop();
  },
  tabule(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7d5230', s, 0),
      TB = (p: V3): C3 =>
        mx(dk('#2f4f40', 0.85 + 0.3 * nz(p[0] * 2 + s, p[1] * 2)), '#93a89a', 0.42 * sst(0.52, 0.8, nz2(p[0] * 1.7 + s, p[1] * 3.4, 2))),
      kr1 = '#e2e2d6';
    // stupínek z prken
    for (let i = 0; i < 5; i++) kr(g, 0, 0, -0.4 + i * 0.2, 2.94, 0.12, 0.192, hx(D([i, 0, i * 3])));
    for (let i = 0; i < 6; i++) kr(g, -1.3 + i * 0.52, 0.0, 0.485, 0.03, 0.115, 0.022, '#4a301c');
    // nohy a hlavní deska s rámem
    for (const x of [-0.72, 0.72]) kr(g, x, 0.12, -0.42, 0.07, 1.74, 0.06, '#5f3d24');
    const kridlo = (w: number, h: number) => {
      kv(g, 0, 0, -0.03, w, h, 0.03, '#5a3a24', { b: 0.008 });
      pn(
        g,
        [-w / 2 + 0.035, 0.035, 0.004],
        [w / 2 - 0.035, 0.035, 0.004],
        [w / 2 - 0.035, h - 0.035, 0.004],
        [-w / 2 + 0.035, h - 0.035, 0.004],
        Math.round(w * 5),
        4,
        TB
      );
    };
    const c = (a: V2, b: V2, w = 0.02, col: Cl = kr1) => pas(g, a, b, w, 0.009, col);
    g.push().t(0, 0.86, -0.38);
    kridlo(1.62, 0.98);
    // Pythagorova věta: trojúhelník a čtverce nad stranami
    g.push().t(-0.36, 0.24, 0).s(0.92);
    const A: V2 = [0, 0],
      B: V2 = [0.42, 0],
      E: V2 = [0, 0.3];
    for (const [p, q] of [
      [A, B],
      [B, E],
      [E, A]
    ])
      c(p, q, 0.028);
    for (const [p, q] of [
      [A, [0, -0.16]],
      [
        [0, -0.16],
        [0.42, -0.16]
      ],
      [[0.42, -0.16], B],
      [E, [-0.24, 0.3]],
      [
        [-0.24, 0.3],
        [-0.24, 0]
      ],
      [[-0.24, 0], A],
      [B, [0.64, 0.3]],
      [
        [0.64, 0.3],
        [0.22, 0.6]
      ],
      [[0.22, 0.6], E]
    ] as V2[][])
      c(p, q, 0.018, '#e8c45a');
    g.pop();
    g.push().t(0.52, 0.66, 0.01);
    napis(g, '5-3', 0.17, kr1, { t: 0.024 });
    g.pop();
    for (let i = 0; i < 3; i++) c([0.32, 0.5 - i * 0.12], [0.72 - i * 0.12, 0.505 - i * 0.12], 0.022);
    g.pop();
    // křídla natočená ke třídě: vlevo řádky, vpravo barevná kresba
    g.push().t(-0.83, 0.86, -0.38).ry(0.42).t(-0.31, 0, 0);
    kridlo(0.6, 0.98);
    g.push().t(0, 0.74, 0.01);
    napis(g, 'УРОК', 0.13, kr1, { t: 0.02, gap: 1.4 });
    g.pop();
    for (let i = 0; i < 5; i++) c([-0.22, 0.62 - i * 0.11], [0.2 - (i % 3) * 0.09, 0.62 - i * 0.11], 0.02);
    g.pop();
    g.push().t(0.83, 0.86, -0.38).ry(-0.42).t(0.31, 0, 0);
    kridlo(0.6, 0.98);
    if (!o.broken) {
      for (const [p, q, k] of [
        [[-0.16, 0.2], [0.1, 0.2], '#e2e2d6'],
        [[-0.16, 0.2], [-0.16, 0.42], '#e2e2d6'],
        [[0.1, 0.2], [0.1, 0.42], '#e2e2d6'],
        [[-0.2, 0.41], [-0.03, 0.58], '#e06a4a'],
        [[-0.03, 0.58], [0.14, 0.41], '#e06a4a'],
        [[-0.2, 0.42], [0.14, 0.42], '#e06a4a'],
        [[0.2, 0.2], [0.2, 0.34], '#a87a4a']
      ] as [V2, V2, Cl][])
        c(p, q, 0.024, k);
      for (const [x, y, R, k] of [
        [0.17, 0.77, 0.06, '#e8c45a'],
        [0.2, 0.4, 0.07, '#7fb06a']
      ] as [number, number, number, Cl][])
        for (let i = 0; i < 7; i++)
          c(
            [x + Math.cos((i / 7) * TAU) * R, y + Math.sin((i / 7) * TAU) * R],
            [x + Math.cos(((i + 1) / 7) * TAU) * R, y + Math.sin(((i + 1) / 7) * TAU) * R],
            0.022,
            k
          );
    } else for (let i = 0; i < 6; i++) c([-0.2 + i * 0.05, 0.7 - i * 0.02], [-0.1 + i * 0.06, 0.2 + i * 0.03], 0.03, '#7d9184');
    g.pop();
    // žlábek s křídami a houbou
    kr(g, 0, 0.82, -0.32, 1.6, 0.03, 0.12, '#6b4528');
    for (let i = 0; i < 4; i++)
      nos(g, [-0.6 + i * 0.13, 0.862, -0.32], [-0.53 + i * 0.13, 0.862, -0.31], 0.022, 0.022, ['#e2e2d6', '#e8c45a', '#e2e2d6', '#d9826a'][i]);
    kv(g, 0.45, 0.85, -0.31, 0.16, 0.05, 0.08, '#c9a24a', { b: 0.012 });
    // skříňka s pomůckami, svinuté mapy, trojúhelník a kbelík
    kv(g, -1.14, 0.12, -0.27, 0.56, 0.56, 0.36, D, { b: 0.012 });
    vypln(g, -1.14, -0.27, 0.5, 0.32, 0.3, 0.6);
    for (const x of [-0.13, 0.13])
      (kv(g, -1.14 + x, 0.16, -0.09, 0.25, 0.48, 0.014, fosna('#946238', s, 1), { b: 0.006 }),
        kr(g, -1.14 + x * 0.3, 0.4, -0.074, 0.02, 0.05, 0.02, MOS));
    for (let i = 0; i < 4; i++)
      valec(
        g,
        [-1.38, 0.72 + (i > 2 ? 0.08 : 0), -0.38 + (i % 3) * 0.09],
        [-0.9, 0.72 + (i > 2 ? 0.08 : 0), -0.37 + (i % 3) * 0.09],
        0.04,
        ['#cfc6a8', '#a8b8b0', '#c9b48a', '#cfc6a8'][i],
        6
      );
    g.push().t(0.96, 0.13, -0.16).rx(-0.2).rz(0.02);
    ext(
      g,
      [
        [0, 0],
        [0.44, 0],
        [0, 0.6]
      ],
      0.02,
      '#c08a42',
      '#8a5e2c',
      {
        holes: [
          [
            [0.08, 0.08],
            [0.26, 0.08],
            [0.08, 0.32]
          ]
        ]
      }
    );
    g.pop();
    g.push().t(1.3, 0.12, 0.22);
    rot(
      g,
      [
        [0.09, 0],
        [0.125, 0.22],
        [0.115, 0.22],
        [0.1, 0.12],
        [0, 0.12]
      ],
      p => (p[1] < 0.13 && Math.hypot(p[0], p[2]) < 0.105 ? C('#8fa0a0') : C('#7d8f98')),
      { seg: 10 }
    );
    g.pop();
  },
  globus(g, r, o) {
    const s = r.f(0, 40),
      W = fosna('#6b3a1e', s, 1, 0.3),
      R = 0.35,
      Y = 0.7,
      // hrubá mapa světa po 15° (# pevnina, * led)
      M = [
        '......**................',
        '##.####.**..#.##########',
        '...######...############',
        '....####...##.#########.',
        '.....##...######.#.###..',
        '.......#..######...##.#.',
        '.......###..####.....###',
        '........##..###.......##',
        '........#....#........##',
        '.......##..............#',
        '......*.....******.*****',
        '************************'
      ];
    // tři soustružené nohy do kříže a obruč horizontu
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4,
        c = Math.cos(a),
        q = Math.sin(a);
      pipe(
        g,
        [
          [c * 0.44, 0, q * 0.44],
          [c * 0.41, 0.12, q * 0.41],
          [c * 0.42, 0.3, q * 0.42],
          [c * 0.41, 0.5, q * 0.41],
          [c * 0.42, 0.66, q * 0.42]
        ],
        [0.022, 0.038, 0.022, 0.036, 0.03],
        W,
        { seg: 7 }
      );
      nos(g, [c * 0.4, 0.16, q * 0.4], [0, 0.2, 0], 0.035, 0.04, W, { cap: false });
    }
    valec(g, [0, 0.16, 0], [0, 0.3, 0], 0.045, W, 8);
    rot(
      g,
      [
        [0.39, 0.66],
        [0.47, 0.665],
        [0.47, 0.7],
        [0.385, 0.705]
      ],
      p => (p[1] > 0.69 && Math.hypot(p[0], p[2]) < 0.4 ? C('#cdb98a') : W(p)),
      { seg: 24, flat: true }
    );
    // koule nakloněná o 23°, poledník z mosazi
    g.push().t(0, Y, 0).rz(-0.41);
    pipe(
      g,
      Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * (R + 0.025), Math.sin((i / 24) * TAU) * (R + 0.025), 0] as V3),
      0.014,
      MOS,
      { seg: 4, e: LESK }
    );
    g.ry(o.broken ? 2 : r.f(-0.5, 0.3));
    tiles(
      g,
      36,
      16,
      (u, v) => {
        const a = -u * TAU,
          b = (v - 0.5) * PI;
        return [Math.cos(b) * Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * Math.sin(a) * R];
      },
      (i, k) => {
        const u = (i + 0.5) / 36 + 0.03 * (nz(i * 0.7, k * 0.7, s) - 0.5),
          v = 1 - (k + 0.5) / 16 + 0.05 * (nz(i * 0.7 + 9, k * 0.7, s) - 0.5),
          m = M[Math.max(0, Math.min(11, Math.floor(v * 12)))][Math.max(0, Math.min(23, Math.floor(u * 24)))],
          n = nz(i * 0.45, k * 0.45, 3);
        if (o.broken && i > 6 && i < 12 && k > 8) return '#14100d';
        return m == '#'
          ? mx('#c2a24f', n > 0.5 ? '#7d8f48' : '#a8683a', 0.75 * Math.abs(n - 0.5) * 2)
          : m == '*'
            ? '#d5dad6'
            : mx('#2f6f94', '#4a92a8', n);
      },
      { j: 0.05 }
    );
    g.pop();
    for (const y of [Y - R - 0.05, Y + R + 0.02]) {
      const q = y > Y ? 1 : -1;
      kr(g, q * 0.15, y - 0.02 - (q > 0 ? 0.03 : -0.03), 0, 0.04, 0.05, 0.04, MOS, { e: LESK });
    }
  },
  skrinky(g, r, o) {
    const s = r.f(0, 40),
      B = r.pick(['#5a7f8c', '#6b8a74', '#7f8a90']),
      P = nater(B, s, 0.2, 0.35),
      z = -0.24,
      D = 0.46,
      zF = z + D / 2,
      n = 6,
      w = 1.92 / n,
      H = 1.62,
      otev = r.int(1, 2),
      chybi = 4;
    // korpus na soklu; za otevřenými dvířky je vidět dovnitř
    kr(g, 0, 0, z, 1.88, 0.1, D - 0.06, '#2f302e');
    kv(g, 0, 0.1 + H, z, 1.94, 0.04, D + 0.02, P, { b: 0.01 });
    kr(g, 0, 0.1, z, 1.92, 0.03, D, hx(dk(B, 0.6)));
    q4(g, [0.96, 0.1, z - D / 2], [-0.96, 0.1, z - D / 2], [-0.96, 0.1 + H, z - D / 2], [0.96, 0.1 + H, z - D / 2], dk(B, 0.6));
    ob(g, -0.95, 0.12, 0.95, 0.1 + H, z - D / 2 + 0.012, dk(B, 0.35));
    for (let i = 0; i <= n; i++) kv(g, -0.96 + i * w, 0.12, z, 0.018, H - 0.02, D - 0.004, P, { b: 0.005 });
    vypln(g, 0, z, 1.9, D - 0.03, 0.4, 0.1 + H, dk(B, 0.3), 0.3);
    const dv = (i: number) => {
      const W = w - 0.02,
        c = nater(i == 3 ? '#a56a3a' : dk(B, [1.05, 0.95, 1.1, 1, 0.92, 1.02][i]), s + i * 3, 0.2, 0.4);
      kv(g, W / 2, 0, 0, W, H - 0.05, 0.018, c, { b: 0.006 });
      for (let k = 0; k < 3; k++) for (const y of [1.36, 0.16]) kr(g, W / 2, y + k * 0.045, 0.012, W * 0.55, 0.018, 0.012, '#1d2224');
      ob(g, W / 2 - 0.055, 1.16, W / 2 + 0.055, 1.25, 0.022, '#d2ccb4');
      g.push().t(W / 2, 1.175, 0.025);
      napis(g, String(11 + i), 0.06, '#26221d', { t: 0.014 });
      g.pop();
      kr(g, W - 0.045, 0.78, 0.02, 0.022, 0.1, 0.028, CHR, { e: LESK });
    };
    for (let i = 0; i < n; i++) {
      const x = -0.96 + i * w + 0.01;
      if (i == chybi && o.broken) continue;
      g.push().t(x, 0.125, zF - 0.004);
      if (i == otev) g.ry(-1.25);
      if (i == chybi) g.ry(-0.28).rz(-0.02);
      dv(i);
      g.pop();
    }
    // v otevřené visí kabát, dole boty, na zemi šála
    {
      const x = -0.96 + (otev + 0.5) * w;
      g.push().t(x, 0, z);
      nadoba(
        g,
        0.25,
        0.22,
        [
          [0.0, 0.5],
          [0.015, 1.1],
          [0.04, 1.3],
          [0.1, 1.4]
        ],
        p => dk('#a5483a', 0.75 + 0.5 * nz(p[0] * 24 + s, p[1] * 3)),
        { seg: 10, p: 2.5 }
      );
      for (const q of [-0.06, 0.06]) (kr(g, q, 0.13, 0.08, 0.08, 0.08, 0.22, '#2a211b'), kr(g, q, 0.2, 0.02, 0.08, 0.14, 0.1, '#33291f'));
      g.pop();
    }
    // nahoře míč, vak a krabice
    g.push().t(-0.62, 0.14 + H + 0.12, z);
    blob(g, 0.12, 0.12, 0.12, p => (Math.abs(p[0]) < 0.014 || Math.abs(p[1] - 0.02) < 0.014 ? C('#2a1a10') : C('#b8622c')), { seg: 12, n: 8 });
    g.pop();
    kv(g, 0.52, 0.14 + H, z, 0.42, 0.13, 0.3, '#9a7a4e', { b: 0.01, ry: 0.12 });
    polstar(g, 0.06, 0.14 + H, z, 0.42, 0.15, 0.24, '#3f5670', { ry: -0.15 });
    for (const x of [-0.08, 0.1]) kr(g, 0.06 + x, 0.15 + H, z, 0.03, 0.15, 0.25, '#c9b27a', { ry: -0.15 });
  },
  koza(g, r, o) {
    const s = r.f(0, 40),
      KU = (p: V3): C3 =>
        mx(
          dk('#8a4a26', 0.75 + 0.5 * nz2(p[0] * 5 + s, p[1] * 6, p[2] * 6)),
          '#c9905a',
          0.65 * sst(1.06, 1.16, p[1]) * (0.5 + nz(p[0] * 4, p[2] * 5, s))
        ),
      T = (a: V3, b: V3, q = 0.026) => pipe(g, [a, b], q, nater('#5a6a70', s, 0.2, 0.3), { seg: 6 });
    // žíněnka
    kv(g, 0, 0, 0.02, 1.94, 0.07, 0.92, p => dk('#3f6078', 0.8 + 0.35 * nz(p[0] * 3 + s, p[2] * 3)), { b: 0.03 });
    for (const x of [-0.65, 0, 0.65]) vod(g, x - 0.012, -0.43, x + 0.012, 0.47, 0.073, '#26394a');
    for (const x of [-0.8, 0.8]) kr(g, x, 0.02, 0.475, 0.16, 0.025, 0.02, '#a08a5a');
    // nohy do rozkroku se stavěcími koly
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        T([x * 0.52, 0.07, z * 0.34], [x * 0.4, 0.86, z * 0.12]);
        T([x * 0.545, 0.07, z * 0.37], [x * 0.47, 0.46, z * 0.23], 0.034);
        valec(g, [x * 0.55, 0.07, z * 0.37], [x * 0.55, 0.1, z * 0.37], 0.055, TMA, 8);
        g.push().t(x * 0.5, 0.47, z * 0.25);
        kr(g, x * 0.04, -0.012, 0, 0.09, 0.024, 0.024, MOS, { e: LESK });
        g.pop();
      }
    for (const x of [-0.44, 0.44]) T([x, 0.3, -0.27], [x, 0.3, 0.27], 0.016);
    T([-0.45, 0.4, 0], [0.45, 0.4, 0], 0.016);
    kv(g, 0, 0.82, 0, 1.0, 0.06, 0.26, fosna('#7a5230', s), { b: 0.01 });
    // kožené tělo: ležatý sud se zašitými čely
    const L = [
      [-0.62, 0.02],
      [-0.6, 0.13],
      [-0.53, 0.175],
      [-0.2, 0.185],
      [0.2, 0.185],
      [0.53, 0.175],
      [0.6, 0.13],
      [0.62, 0.02]
    ];
    patch(
      g,
      14,
      7,
      (u, v) => {
        const [x, R] = L[Math.round(v * 7)],
          a = u * TAU,
          y = Math.sin(a);
        return [x, 1.0 + (y > 0 ? y * R * 0.98 : y * R * 0.75), Math.cos(a) * R];
      },
      KU,
      { wrap: true, e: -0.2, flip: false }
    );
    for (const x of [-0.53, -0.18, 0.18, 0.53])
      pipe(
        g,
        Array.from({ length: 11 }, (_, i) => {
          const a = lp(-0.2, PI + 0.2, i / 10);
          return [x, 1.0 + Math.sin(a) * 0.188, Math.cos(a) * 0.19] as V3;
        }),
        0.007,
        '#4a2412',
        { seg: 3 }
      );
    if (o.broken) {
      g.push().t(0.1, 1.16, 0.09).rx(-0.6);
      disc(g, 0.09, '#cbb98a', { seg: 7, ry: 0.05 });
      g.pop();
      debris(g, r, 6, 0.4, 0.4, 0.06, ['#cbb98a', '#b8a474'], 0.07);
    }
    // medicinbal a švihadlo
    g.push().t(0.78, 0.2, 0.24);
    blob(g, 0.13, 0.13, 0.13, p => (Math.abs(p[0] + p[1] * 0.4) < 0.016 || Math.abs(p[2]) < 0.014 ? C('#4a2412') : C('#b06a34')), { seg: 10, n: 7 });
    g.pop();
    pipe(
      g,
      crv(
        [
          [-0.88, 0.085, 0.36],
          [-0.72, 0.085, 0.18],
          [-0.5, 0.085, 0.38],
          [-0.72, 0.085, 0.42],
          [-0.82, 0.085, 0.1],
          [-0.86, 0.085, -0.2]
        ],
        14
      ),
      0.012,
      '#cdbb8a',
      { seg: 4 }
    );
  },
  // ═════════════ úřad ═════════════
  prepazka(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7a4a28', s, 1, 0.26),
      DT = fosna('#8f5a30', s + 5, 0, 0.3),
      zF = 0.12;
    // pult: obklad z kazet, soklová lišta, deska a nižší pracovní plocha úřednice
    kv(g, 0, 0.0, -0.02, 2.94, 0.92, 0.28, D, { b: 0.012 });
    vypln(g, 0, -0.02, 2.9, 0.24, 0.3, 0.9);
    kr(g, 0, 0, 0.03, 2.96, 0.1, 0.3, '#33201a');
    for (let i = 0; i < 6; i++) {
      const x = -1.21 + i * 0.484;
      kv(g, x, 0.16, zF, 0.4, 0.64, 0.02, dk('#8f5a30', 0.9 + 0.2 * (i % 2)), { b: 0.018 });
      ob(g, x - 0.14, 0.24, x + 0.14, 0.72, zF + 0.023, '#5a321c', 0, 0.7);
    }
    kv(g, 0, 0.92, 0.06, 2.98, 0.045, 0.5, DT, { b: 0.012 });
    kv(g, 0, 0.7, -0.32, 2.94, 0.035, 0.32, DT, { b: 0.01 });
    for (const x of [-1.42, -0.48, 0.48, 1.42]) kr(g, x, 0, -0.32, 0.05, 0.7, 0.3, '#5f3a22');
    // tři okénka: sloupky, sklo s výřezem, mosazná lišta a číslo
    for (let i = 0; i <= 3; i++) kv(g, -1.44 + i * 0.96, 0.96, -0.02, 0.06, 0.36, 0.07, D, { b: 0.012 });
    kr(g, 0, 1.29, -0.02, 2.94, 0.035, 0.05, MOS, { e: LESK });
    for (let i = 0; i < 3; i++) {
      const x = -0.96 + i * 0.96,
        zav = i == 2;
      if (o.broken && i == 1) {
        for (let k = 0; k < 4; k++)
          t3(
            g,
            [x - 0.4 + k * 0.2, 0.965, -0.02],
            [x - 0.25 + k * 0.2, 0.965, -0.02],
            [x - 0.36 + k * 0.22, 1.06 + 0.07 * (k % 2), -0.02],
            '#8fa9a8',
            undefined,
            undefined,
            -1
          );
        continue;
      }
      if (zav) kv(g, x, 0.965, -0.02, 0.88, 0.32, 0.02, '#5a7f74', { b: 0.004 });
      else {
        const P: V2[] = [
          [x - 0.44, 0.965],
          [x - 0.15, 0.965],
          [x - 0.13, 1.07],
          [x, 1.12],
          [x + 0.13, 1.07],
          [x + 0.15, 0.965],
          [x + 0.44, 0.965],
          [x + 0.44, 1.29],
          [x - 0.44, 1.29]
        ];
        g.push().t(0, 0, -0.02);
        ext(g, P, 0.008, '#5f7f80', '#9fc0bc', { e: -1 });
        for (const q of [-0.3, 0.2]) pas(g, [x + q, 1.0], [x + q + 0.1, 1.27], 0.03, 0.003, '#a5c4c2', -1);
        pas(g, [x - 0.14, 0.965], [x - 0.13, 1.07], 0.018, 0.004, MOS, LESK);
        pas(g, [x - 0.13, 1.07], [x, 1.12], 0.018, 0.004, MOS, LESK);
        pas(g, [x, 1.12], [x + 0.13, 1.07], 0.018, 0.004, MOS, LESK);
        pas(g, [x + 0.13, 1.07], [x + 0.14, 0.965], 0.018, 0.004, MOS, LESK);
        g.pop();
      }
      kv(g, x, 1.14, 0.0, 0.16, 0.14, 0.02, '#d8d0b8', { b: 0.006 });
      g.push().t(x, 1.16, 0.024);
      napis(g, String(i + 1), 0.1, '#8f2a20', { t: 0.024 });
      g.pop();
    }
    // na pultu: podložka s perem, razítka, štos formulářů, počítadlo u úřednice
    for (let i = 0; i < 2; i++) list(g, -1.05 + i * 0.95, 0.97 + i * 0.001, 0.2, 0.2, 0.15, r.f(-0.4, 0.4));
    kr(g, 0.98, 0.965, 0.18, 0.24, 0.07, 0.17, '#cfc6a8', { ry: 0.15 });
    for (let i = 0; i < 3; i++) {
      const x = 0.32 + i * 0.07;
      kr(g, x, 0.965, 0.16, 0.05, 0.03, 0.05, '#8f2a20');
      kr(g, x, 0.995, 0.16, 0.022, 0.06, 0.022, '#2a1a12');
    }
    kv(g, -0.9, 0.735, -0.34, 0.4, 0.03, 0.22, '#6b3f22', { b: 0.006 });
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 5; k++)
        kr(g, -1.06 + k * 0.045 + (k > 2 ? 0.1 : 0), 0.765, -0.42 + i * 0.05, 0.034, 0.03, 0.036, k == 2 ? '#1a1612' : '#c08a4a');
    for (let i = 0; i < 4; i++)
      kr(g, 0.1 + (i % 2) * 0.02, 0.735 + i * 0.05, -0.33, 0.32, 0.05, 0.22, ['#7a3228', '#6b7a5a', '#a08a5a', '#4a6074'][i], { ry: r.f(-0.1, 0.1) });
    kr(g, 0.95, 0.735, -0.33, 0.2, 0.08, 0.2, '#17150f');
    nos(g, [0.83, 0.86, -0.33], [1.07, 0.86, -0.33], 0.05, 0.045, '#17150f');
  },
  kartoteka(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#8a5a2e', s, 0, 0.3),
      z = -0.18,
      d = 0.58,
      zF = z + d / 2,
      nx = 4,
      ny = 7,
      W = 0.92,
      y0 = 0.14,
      sw = (W - 0.06) / nx,
      sh = 0.172;
    kr(g, 0, 0, z, W - 0.06, 0.14, d - 0.06, '#3a2416');
    kv(g, 0, y0, z, W, ny * sh + 0.05, d, D, { b: 0.012 });
    kv(g, 0, y0 + ny * sh + 0.05, z, W + 0.04, 0.03, d + 0.03, fosna('#a06a38', s, 0, 0.3), { b: 0.01 });
    vypln(g, 0, z, W - 0.05, d - 0.05, 0.4, 1.35, '#3a2416', 0.172);
    ob(g, -W / 2 + 0.02, y0 + 0.02, W / 2 - 0.02, y0 + ny * sh + 0.03, zF + 0.002, '#2a1a10');
    const otev: Record<number, number> = { [r.int(9, 11)]: 0.34, [r.int(20, 22)]: 0.2, 2: 0.07 };
    for (let i = 0; i < nx * ny; i++) {
      const x = -W / 2 + 0.03 + ((i % nx) + 0.5) * sw,
        y = y0 + 0.025 + Math.floor(i / nx) * sh,
        L = otev[i] ?? 0,
        k = 0.85 + 0.35 * nz(i * 1.7, s);
      if (o.broken && i == 13) continue;
      g.push().t(x, y, zF + L);
      kr(g, 0, 0.006, 0, sw - 0.014, sh - 0.016, 0.03, dk('#9a6634', k));
      ob(g, -0.055, 0.075, 0.055, 0.125, 0.018, MOS, LESK, 1);
      ob(g, -0.046, 0.082, 0.046, 0.118, 0.021, '#ded4b4', 0, 1);
      kr(g, 0, 0.035, 0.024, 0.05, 0.022, 0.024, MOS, { e: LESK });
      if (L > 0.1) {
        // vytažená zásuvka s kartami
        for (const m of [-1, 1]) kr(g, m * (sw / 2 - 0.014), 0.012, -L / 2, 0.012, sh * 0.62, L, '#7a4c26');
        kr(g, 0, 0.012, -L / 2, sw - 0.03, 0.012, L, '#5f3a1e');
        for (let q = 0; q < Math.round(L / 0.03); q++) {
          const v = 0.1 + 0.018 * nz(q * 1.3, i);
          kr(
            g,
            r.f(-0.004, 0.004),
            0.02,
            -0.03 - q * 0.03,
            sw - 0.05,
            v + (q % 4 == 1 ? 0.022 : 0),
            0.012,
            q % 4 == 1 ? '#a5483a' : q % 5 == 3 ? '#8fa8a0' : '#d8ceb0',
            { rx: -0.08 }
          );
        }
      }
      g.pop();
    }
    // svazky spisů převázané provázkem, padlá karta
    const Y = y0 + ny * sh + 0.08;
    g.push().t(-0.18, Y, z).ry(0.18);
    for (let i = 0; i < 3; i++) kr(g, r.f(-0.01, 0.01), i * 0.045, r.f(-0.01, 0.01), 0.3, 0.043, 0.38, ['#a08a5a', '#b7a27a', '#8f7a50'][i]);
    kr(g, 0, 0, 0, 0.018, 0.139, 0.39, '#5a3a24');
    kr(g, 0, 0, 0, 0.31, 0.139, 0.018, '#5a3a24');
    g.pop();
    kv(g, 0.24, Y, z + 0.04, 0.2, 0.09, 0.3, '#5a6b5a', { b: 0.008, ry: -0.2 });
    list(g, 0.2, 0.004, 0.4, 0.13, 0.09, 0.5);
    list(g, -0.24, 0.004, 0.42, 0.13, 0.09, -0.3);
  },
  psaci_stul(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      D = fosna('#6b3c1e', s, 0, 0.34),
      DV = fosna('#744220', s + 3, 1, 0.34),
      z = -0.08,
      d = 0.78,
      zF = z + d / 2,
      Y = 0.7;
    // dva sloupky zásuvek, záda, zásuvka uprostřed, deska se zeleným suknem
    for (const x of [-0.66, 0.66]) {
      kv(g, x, 0.05, z, 0.5, Y - 0.05, d - 0.06, DV, { b: 0.014 });
      vypln(g, x, z, 0.44, d - 0.12, 0.2, 0.68);
      kr(g, x, 0, z, 0.44, 0.06, d - 0.12, '#24150e');
      for (let i = 0; i < 3; i++) {
        kv(g, x, 0.1 + i * 0.2, zF - 0.03, 0.43, 0.18, 0.022, D, { b: 0.014 });
        kr(g, x, 0.185 + i * 0.2, zF - 0.004, 0.11, 0.022, 0.024, MOS, { e: LESK });
      }
    }
    kv(g, 0, 0.12, z - 0.24, 0.84, 0.56, 0.03, DV, { b: 0.006 });
    kv(g, 0, 0.58, z + 0.02, 0.82, 0.12, d - 0.08, D, { b: 0.01 });
    kr(g, 0, 0.63, zF - 0.012, 0.12, 0.02, 0.024, MOS, { e: LESK });
    kv(g, 0, Y, z, 1.92, 0.045, d + 0.08, D, { b: 0.014 });
    const yT = Y + 0.046;
    vod(g, -0.84, z - 0.3, 0.84, z + 0.34, yT + 0.001, '#3f6b4c');
    for (const [a, b, c2, e] of [
      [-0.86, -0.38, 0.86, -0.36],
      [-0.86, 0.26, 0.86, 0.28],
      [-0.86, -0.38, -0.84, 0.28],
      [0.84, -0.38, 0.86, 0.28]
    ])
      vod(g, a, b, c2, e, yT + 0.002, '#a8843c');
    // lampa se zeleným stínidlem
    g.push()
      .t(-0.56, yT, z - 0.12)
      .ry(0.25);
    if (o.broken) g.rz(PI / 2 - 0.1).t(0.08, 0.05, 0);
    kv(g, 0, 0, 0, 0.2, 0.026, 0.14, MOS, { b: 0.01, e: LESK });
    pipe(
      g,
      [
        [0, 0.02, 0],
        [0, 0.2, -0.02],
        [0, 0.29, 0.02]
      ],
      0.014,
      MOS,
      { seg: 6, e: LESK }
    );
    {
      const [k, e] = zar('#5fd07a', 0.42),
        n = 8;
      patch(
        g,
        2,
        n,
        (u, v) => {
          const a = lp(0.12, PI - 0.12, v);
          return [(u - 0.5) * 0.38, 0.2 + Math.sin(a) * 0.11, 0.03 + Math.cos(a) * 0.115];
        },
        (p, u, v) => (on ? dk(k, 0.65 + 0.6 * Math.abs(v - 0.5) * 2) : dk('#2f7a4a', 0.8 + 0.6 * v)),
        { e: on ? e : -0.8, both: true }
      );
      for (const m of [-1, 1]) {
        g.push()
          .t(m * 0.19, 0.2, 0.03)
          .ry((m * PI) / 2);
        ext(g, arc(0, 0, 0.112, 0.1, PI - 0.1, 7), 0, on ? dk(k, 0.6) : '#245c38', undefined, { e: on ? e : -0.6 });
        g.pop();
      }
      const [w, q] = zar('#fff0c0', 1);
      valec(g, [-0.13, 0.235, 0.03], [0.13, 0.235, 0.03], 0.022, on ? w : '#c9c4b0', 6, { e: on ? q : -0.5 });
    }
    nos(g, [0.1, 0.2, 0.06], [0.1, 0.12, 0.06], 0.008, 0.008, MOS);
    g.pop();
    // telefon, psací stroj, spisy, kalamář
    g.push()
      .t(0.66, yT, z - 0.14)
      .ry(-0.3);
    kv(g, 0, 0, 0, 0.2, 0.09, 0.2, '#191714', { b: 0.03, e: -0.6 });
    nos(g, [-0.13, 0.135, -0.02], [0.13, 0.135, -0.02], 0.045, 0.04, '#191714', { e: -0.6 });
    for (const m of [-1, 1])
      (kr(g, m * 0.115, 0.1, -0.02, 0.065, 0.045, 0.07, '#191714', { e: -0.6 }), kr(g, m * 0.05, 0.08, -0.02, 0.03, 0.05, 0.05, '#191714'));
    g.push()
      .t(0, 0.092, 0.055)
      .rx(-PI / 2 + 0.5);
    disc(g, 0.055, '#d8d2bd', { seg: 9 });
    g.t(0, 0, 0.004);
    disc(g, 0.028, '#8f2a20', { seg: 7 });
    g.pop();
    g.pop();
    g.push()
      .t(0.12, yT, z - 0.06)
      .ry(r.f(-0.08, 0.08));
    kv(g, 0, 0, 0, 0.38, 0.06, 0.34, '#33403c', { b: 0.02 });
    kv(g, 0, 0.06, -0.07, 0.36, 0.09, 0.17, '#3a4a45', { b: 0.03 });
    valec(g, [-0.22, 0.17, -0.1], [0.22, 0.17, -0.1], 0.028, TMA, 7);
    for (const m of [-1, 1]) valec(g, [m * 0.22, 0.17, -0.1], [m * 0.245, 0.17, -0.1], 0.036, '#8a8c86', 7);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 8; i++) kr(g, -0.14 + i * 0.04 + k * 0.01, 0.058 + (2 - k) * 0.012, 0.06 + k * 0.042, 0.028, 0.014, 0.028, '#d2cbb2');
    patch(g, 1, 4, (u, v) => [(u - 0.5) * 0.24, 0.17 + v * 0.13, -0.1 + 0.03 * Math.cos(v * 2) - v * 0.05], '#ded8c4', { both: true });
    g.pop();
    list(g, 0.12, yT + 0.004, z + 0.24, 0.22, 0.14, 0.1);
    for (let i = 0; i < 3; i++)
      kr(g, 0.6 + r.f(-0.01, 0.01), yT + i * 0.032, z + 0.2, 0.3, 0.031, 0.2, ['#a08a5a', '#7a3228', '#b7a27a'][i], { ry: r.f(-0.15, 0.15) });
    kr(g, -0.56, yT, z + 0.2, 0.28, 0.012, 0.2, '#2f3a30', { ry: 0.05 });
    list(g, -0.56, yT + 0.014, z + 0.2, 0.24, 0.17, 0.05);
    kr(g, -0.24, yT, z - 0.2, 0.18, 0.02, 0.09, '#8f8a80');
    for (const x of [-0.29, -0.19]) valec(g, [x, yT + 0.02, z - 0.2], [x, yT + 0.065, z - 0.2], 0.028, '#22304a', 6, { e: -0.8 });
  },
  busta(g, r, o) {
    const s = r.f(0, 40),
      ZU = (p: V3): C3 =>
        mx(
          dk('#7a3f34', 0.75 + 0.5 * nz2(p[0] * 7 + s, p[1] * 7, p[2] * 7)),
          '#c49a86',
          0.35 * sst(0.66, 0.78, nz(p[0] * 26, p[1] * 26, p[2] * 26 + s))
        ),
      M =
        (c: Cl) =>
        (p: V3): C3 =>
          mx(dk(c, 0.86 + 0.24 * nz(p[0] * 9 + s, p[1] * 9, p[2] * 9)), '#6f6a5c', 0.4 * sst(0.55, 0.8, nz2(p[0] * 5 + s, p[1] * 2.4, p[2] * 5))),
      SA = M('#cfc9b6'),
      VO = M('#a39c86'),
      KA = M('#b3ad99');
    // žulový podstavec s mosaznou deskou
    kv(g, 0, 0, 0, 0.78, 0.1, 0.78, ZU, { b: 0.02 });
    kv(g, 0, 0.1, 0, 0.64, 0.08, 0.64, ZU, { b: 0.025 });
    krHran(g, 0.18, 0.84, 0.5, 0.44, ZU);
    vypln(g, 0, 0, 0.42, 0.42, 0.3, 0.84, '#5a2f28');
    kv(g, 0, 0.84, 0, 0.52, 0.05, 0.52, ZU, { b: 0.015 });
    kv(g, 0, 0.89, 0, 0.6, 0.05, 0.6, ZU, { b: 0.015 });
    g.push().t(0, 0.42, 0.244).rx(-0.045);
    kr(g, 0, 0, 0, 0.32, 0.22, 0.02, MOS, { e: LESK });
    for (let i = 0; i < 3; i++)
      ob(g, -0.11 + (i == 2 ? 0.05 : 0), 0.155 - i * 0.055, 0.11 - (i == 2 ? 0.05 : 0), 0.175 - i * 0.055, 0.013, '#4a3414');
    g.pop();
    // poprsí v kabátě s klopami, hlava pootočená ke dveřím
    g.push()
      .t(0, 0.94, 0)
      .ry(o.broken ? 0.3 : 0.4)
      .s(1.18);
    kv(g, 0, 0, 0, 0.24, 0.05, 0.22, SA, { b: 0.012 });
    patch(
      g,
      16,
      6,
      (u, v) => {
        const q = (
            [
              [0.09, 0.05, 0.075],
              [0.13, 0.08, 0.1],
              [0.215, 0.15, 0.12],
              [0.25, 0.215, 0.125],
              [0.21, 0.265, 0.11],
              [0.1, 0.3, 0.085],
              [0.062, 0.33, 0.065]
            ] as V3[]
          )[Math.round(v * 6)],
          a = -u * TAU;
        return [Math.cos(a) * q[0], q[1], Math.sin(a) * q[2] + (v > 0.3 && v < 0.8 ? 0.015 : 0)];
      },
      KA,
      { wrap: true }
    );
    for (const m of [-1, 1]) nos(g, [m * 0.075, 0.285, 0.1], [m * 0.02, 0.12, 0.142], 0.07, 0.02, p => dk(SA(p), 1.1), { up: [0, 0, 1] });
    if (!o.broken) {
      g.t(0, 0.425, 0.015);
      // lebka, tváře, nos, obočí, tmavé oči
      g.push().t(0, 0.045, -0.005);
      blob(g, 0.1, 0.115, 0.115, SA, { seg: 14, n: 9 });
      g.pop();
      t3(g, [-0.022, 0.0, 0.112], [0, -0.012, 0.155], [0, 0.066, 0.108], '#dcd6c4', '#efe9d8', '#d5cfbd');
      t3(g, [0, -0.012, 0.155], [0.022, 0.0, 0.112], [0, 0.066, 0.108], '#8f8977', '#8f8977', '#a8a291');
      t3(g, [-0.022, 0.0, 0.112], [0.022, 0.0, 0.112], [0, -0.012, 0.155], '#7a7464');
      for (const m of [-1, 1]) {
        nos(g, [m * 0.014, 0.056, 0.118], [m * 0.078, 0.052, 0.088], 0.026, 0.022, VO);
        kr(g, m * 0.046, 0.016, 0.1, 0.042, 0.022, 0.01, '#4f4a3e');
        // vlasy přes uši a knír
        g.push().t(m * 0.1, 0.0, -0.015);
        blob(g, 0.034, 0.075, 0.075, VO, { seg: 7, n: 5, amp: 0.35, s });
        g.pop();
        nos(g, [m * 0.004, -0.032, 0.132], [m * 0.082, -0.066, 0.1], 0.036, 0.036, VO);
      }
      // široký vous až na prsa, prameny
      patch(
        g,
        11,
        6,
        (u, v) => {
          const a = lp(-1.7, 1.7, u),
            q = [0.1, 0.122, 0.13, 0.12, 0.092, 0.05, 0][Math.round(v * 6)] * (Math.round(u * 11) % 2 ? 1.13 : 0.95);
          return [Math.sin(a) * q, -0.03 - v * 0.24 + 0.02 * Math.cos(a), Math.cos(a) * q * 0.95 + 0.035 + 0.03 * Math.sin(v * 2.4)];
        },
        (p, u, v) => dk(VO(p), (Math.round(u * 11) % 2 ? 1.18 : 0.6) * lp(0.8, 1.12, v)),
        { flip: true }
      );
      // akademická čapka
      g.push().t(0, 0.1, -0.012).rx(-0.12);
      rot(
        g,
        [
          [0.106, 0],
          [0.108, 0.035],
          [0.085, 0.062],
          [0, 0.07]
        ],
        p => dk('#6f6858', 0.85 + 0.3 * nz(p[0] * 12, p[2] * 12, s)),
        { seg: 14 }
      );
      g.pop();
    } else
      rot(
        g,
        [
          [0.066, 0.33],
          [0.03, 0.35],
          [0, 0.34]
        ],
        '#e6e2d6',
        { seg: 8, flat: true, j: 0.12 }
      );
    g.pop();
    if (o.broken) {
      g.push().t(0.3, 0.12, 0.33).ry(0.9).rx(-1.2);
      blob(g, 0.11, 0.12, 0.12, SA, { seg: 12, n: 8 });
      g.push().t(0, -0.09, 0.06);
      blob(g, 0.1, 0.13, 0.07, p => dk(VO(p), 0.8), { seg: 8, n: 5, amp: 0.35, s });
      g.pop();
      t3(g, [-0.02, 0, 0.115], [0.02, 0, 0.115], [0, 0.05, 0.12], '#efe9d8');
      g.pop();
      debris(g, r, 7, 0.36, 0.36, 0.06, ['#cbc5b2', '#a8a291']);
    } else {
      // věneček se stuhou opřený o sokl
      g.push().t(-0.1, 0.2, 0.36).rx(-0.32);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        kr(g, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, 0.075, 0.05, 0.035, i % 2 ? '#3f5a34' : '#5f7d45', { rz: a + 0.6 });
      }
      for (const m of [-1, 1])
        q4(
          g,
          [m * 0.03 - 0.025, -0.19, 0.035],
          [m * 0.03 + 0.025, -0.19, 0.035],
          [m * 0.01 + 0.02, -0.08, 0.035],
          [m * 0.01 - 0.02, -0.08, 0.035],
          '#a8281f'
        );
      g.pop();
    }
  },
  prapory(g, r, o) {
    const s = r.f(0, 40);
    // stojan: dřevěný kužel s mosaznou obručí
    rot(
      g,
      [
        [0.3, 0],
        [0.31, 0.06],
        [0.24, 0.1],
        [0.17, 0.3],
        [0.18, 0.36],
        [0.12, 0.38]
      ],
      fosna('#5a321c', s, 1, 0.3),
      { seg: 16 }
    );
    rot(
      g,
      [
        [0.185, 0.29],
        [0.19, 0.36],
        [0, 0.37]
      ],
      MOS,
      { seg: 16, e: LESK }
    );
    const V: [Cl, Cl, number, number][] = [
      ['#8f1f1c', MOS, -0.55, 0.1],
      ['#274a74', '#d2cbb4', 0.5, 0.05],
      ['#a8842f', '#8f1f1c', 0.05, 0.55],
      ['#2f5a3c', MOS, 0.0, -0.5]
    ];
    for (const [i, [c, tr, ax, az]] of V.entries()) {
      if (o.broken && i == 1) continue;
      const L = 1.62 - i * 0.05,
        sk = 0.21;
      g.push()
        .t(ax * 0.16, 0.34, az * 0.16)
        .rz(-ax * sk * 1.2)
        .rx(az * sk * 1.2)
        .ry(i * 1.3 + s);
      pipe(
        g,
        [
          [0, -0.1, 0],
          [0, L, 0]
        ],
        0.016,
        fosna('#8a5a2e', s + i, 1, 0.3),
        { seg: 6 }
      );
      // hrot
      rot(
        g,
        [
          [0.022, L - 0.03],
          [0.026, L],
          [0.012, L + 0.025],
          [0.032, L + 0.07],
          [0, L + 0.15]
        ],
        MOS,
        { seg: 6, e: LESK }
      );
      // svinutá látka: záhyby kolem žerdi, dole se rozšiřuje, okraj s třásněmi
      const n = 14,
        P = [
          [0.02, L - 0.04],
          [0.06, L - 0.12],
          [0.085, L - 0.4],
          [0.12, L - 0.75],
          [0.13, L - 1.0],
          [0.085, L - 1.16]
        ];
      patch(
        g,
        n,
        5,
        (u, v) => {
          const k = 5 - Math.round(v * 5),
            [R, y] = P[k],
            j = Math.round(u * n) % 2,
            a = -u * TAU + k * 0.16;
          return [
            Math.cos(a) * R * (j ? 1.2 : 0.62) + 0.03 * k * 0.4,
            y + (k == 5 ? 0.07 * Math.sin(u * TAU + i) : 0),
            Math.sin(a) * R * (j ? 1.2 : 0.62)
          ];
        },
        (p, u, v) => mx(dk(c, (Math.round(u * n) % 2 ? 1.25 : 0.5) * (0.8 + 0.25 * v)), tr, v < 0.05 ? 0.9 : 0),
        { wrap: true, j: 0.06 }
      );
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        nos(
          g,
          [Math.cos(a) * 0.095 + 0.06, L - 1.14 + 0.06 * Math.sin(-a + i), Math.sin(a) * 0.095],
          [Math.cos(a) * 0.1 + 0.06, L - 1.22 + 0.06 * Math.sin(-a + i), Math.sin(a) * 0.1],
          0.035,
          0.012,
          tr,
          { cap: false }
        );
      }
      // stuha se střapcem
      pipe(
        g,
        crv(
          [
            [0.03, L - 0.08, 0.03],
            [0.12, L - 0.25, 0.08],
            [0.14, L - 0.5, 0.1]
          ],
          4
        ),
        0.01,
        tr,
        { seg: 4 }
      );
      kr(g, 0.14, L - 0.62, 0.1, 0.04, 0.12, 0.04, tr);
      g.pop();
    }
  },
  // ═════════════ továrna ═════════════
  soustruh(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      Z = nater('#5a7d68', s, 0.16, 0.3),
      ZT = nater('#48665a', s + 4, 0.2, 0.3),
      OC = (a: V3, b: V3, R: number, seg = 9, c: Cl = CHR) => valec(g, a, b, R, c, seg, { e: -0.5 }),
      yO = 1.02,
      zO = -0.06;
    // podstavce, vana na špony, lože s vodicími lištami
    kv(g, -0.66, 0, -0.04, 0.6, 0.66, 0.66, ZT, { b: 0.03 });
    kv(g, 0.7, 0, -0.04, 0.42, 0.66, 0.58, ZT, { b: 0.03 });
    vypln(g, -0.66, -0.04, 0.54, 0.6, 0.2, 0.64);
    ob(g, -0.88, 0.12, -0.46, 0.52, 0.294, dk('#48665a', 0.75));
    for (const y of [0.2, 0.27, 0.34]) kr(g, -0.67, y, 0.296, 0.3, 0.025, 0.012, '#161a17');
    kr(g, 0.12, 0.3, -0.02, 0.78, 0.03, 0.6, '#2b2d2b');
    for (let i = 0; i < 26; i++) {
      const x = r.f(-0.22, 0.46),
        z = r.f(-0.22, 0.24),
        a = r() * 6;
      t3(
        g,
        [x, 0.335 + r() * 0.03, z],
        [x + Math.cos(a) * 0.09, 0.34, z + Math.sin(a) * 0.09],
        [x + Math.cos(a + 0.5) * 0.05, 0.38 + r() * 0.03, z + Math.sin(a + 0.5) * 0.05],
        r.pick(['#c9cdd0', '#8f9aa5', '#b89a5a']),
        undefined,
        undefined,
        -0.8
      );
    }
    kv(g, 0.12, 0.64, zO, 1.72, 0.13, 0.42, Z, { b: 0.02 });
    for (const z of [-0.17, -0.06, 0.12]) nos(g, [-0.36, 0.785, z + zO], [0.96, 0.785, z + zO], 0.05, 0.035, '#a9adaa', { e: -0.5 });
    // vřeteník: páky s koulemi, štítek, kryt řemene
    g.push().t(-0.67, 0.66, zO);
    rb(g, 0.5, 0.62, 0.52, 0.09, Z, { t: 0.07, n: 2, m: 2 });
    g.pop();
    vypln(g, -0.67, zO, 0.42, 0.46, 0.8, 1.25);
    kv(g, -0.945, 0.5, zO, 0.07, 0.72, 0.4, ZT, { b: 0.03 });
    kv(g, -0.67, 0.86, zO + 0.255, 0.4, 0.3, 0.016, dk('#48665a', 0.8), { b: 0.01 });
    kr(g, -0.73, 1.05, zO + 0.27, 0.2, 0.08, 0.008, MOS, { e: LESK });
    for (const [x, y, a, c] of [
      [-0.8, 0.94, 0.5, '#a5281f'],
      [-0.66, 0.94, -0.4, TMA],
      [-0.54, 0.94, 0.2, TMA]
    ] as [number, number, number, Cl][]) {
      valec(g, [x, y, zO + 0.26], [x, y, zO + 0.31], 0.035, '#8a8c86', 8);
      nos(g, [x, y, zO + 0.3], [x + Math.sin(a) * 0.14, y + Math.cos(a) * 0.14, zO + 0.32], 0.016, 0.016, CHR, { e: LESK });
      svitidlo(g, x + Math.sin(a) * 0.15, y + Math.cos(a) * 0.15, zO + 0.32, 0.028, dk(c, 2.8), false);
    }
    // sklíčidlo se třemi čelistmi, obrobek, koník s ručním kolem
    OC([-0.43, yO, zO], [-0.37, yO, zO], 0.12, 12, '#6f716c');
    OC([-0.37, yO, zO], [-0.24, yO, zO], 0.175, 14, '#9a9d99');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      g.push().t(-0.21, yO, zO).rx(a);
      kr(g, 0, 0.05, 0, 0.07, 0.11, 0.055, '#5a5c58', { e: LESK });
      g.pop();
    }
    if (!o.broken) {
      OC([-0.2, yO, zO], [0.14, yO, zO], 0.058, 10, '#c2c6c8');
      OC([0.14, yO, zO], [0.5, yO, zO], 0.036, 9, '#b0b4b6');
      OC([0.02, yO, zO], [0.07, yO, zO], 0.085, 10, '#c9cdd0');
    }
    kv(g, 0.74, 0.79, zO, 0.24, 0.14, 0.34, ZT, { b: 0.02 });
    valec(g, [0.6, yO, zO], [0.88, yO, zO], 0.1, Z, 10);
    OC([0.52, yO, zO], [0.62, yO, zO], 0.04);
    valec(g, [0.47, yO, zO], [0.53, yO, zO], 0.008, '#c9cdd0', 7, { R2: 0.034 });
    g.push()
      .t(0.92, yO, zO)
      .ry(PI / 2);
    kolo(g, 0.13, 0.022, CHR, { lou: 4, seg: 14, naboj: 0.03 });
    g.pop();
    // suport: saně, nožová hlava, zástěra s kolem, vodicí šroub
    kv(g, 0.22, 0.8, zO, 0.34, 0.06, 0.48, '#7f827d', { b: 0.014, e: -0.3 });
    kv(g, 0.22, 0.86, zO + 0.12, 0.2, 0.07, 0.2, '#8a8d88', { b: 0.012, e: -0.3 });
    kv(g, 0.21, 0.93, zO + 0.13, 0.13, 0.09, 0.13, '#4a4c49', { b: 0.012, ry: 0.2 });
    nos(g, [0.2, 0.985, zO + 0.1], [0.18, 1.0, zO + 0.05], 0.03, 0.025, '#c9cdd0', { e: -0.5 });
    nos(g, [0.21, 1.03, zO + 0.13], [0.3, 1.09, zO + 0.18], 0.014, 0.014, CHR);
    svitidlo(g, 0.31, 1.1, zO + 0.185, 0.022, '#a5281f', false);
    kv(g, 0.22, 0.52, zO + 0.27, 0.36, 0.28, 0.08, Z, { b: 0.02 });
    g.push().t(0.13, 0.65, zO + 0.35);
    kolo(g, 0.105, 0.02, CHR, { lou: 4, seg: 14, naboj: 0.028 });
    g.pop();
    OC([-0.42, 0.72, zO + 0.27], [0.92, 0.72, zO + 0.27], 0.017, 6);
    OC([-0.42, 0.6, zO + 0.27], [0.92, 0.6, zO + 0.27], 0.013, 6);
    // lampička na husím krku
    pipe(
      g,
      crv(
        [
          [-0.5, 1.26, zO - 0.16],
          [-0.42, 1.36, zO - 0.18],
          [-0.2, 1.38, zO - 0.1],
          [-0.08, 1.33, zO + 0.02]
        ],
        8
      ),
      0.013,
      '#3a3c39',
      { seg: 5 }
    );
    g.push()
      .t(-0.06, 1.25, zO + 0.04)
      .rx(0.25);
    rot(
      g,
      [
        [0.085, 0],
        [0.04, 0.075],
        [0.025, 0.1],
        [0, 0.1]
      ],
      Z,
      { seg: 10, both: true }
    );
    svitidlo(g, 0, 0.015, 0, 0.04, '#ffdc9a', on, 0.9);
    g.pop();
    // olejnička a hadr
    lahev(g, 0.86, 0.79, zO + 0.13, 0.11, '#a5281f', { r: 0.035, seg: 7 });
    latka(g, [-0.55, 1.285, 0.1], [-0.42, 1.285, 0.12], [-0.42, 1.285, -0.04], [-0.55, 1.285, -0.04], 3, 3, '#a59a80', { zah: 0.04, s });
  },
  lis(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      Z = nater('#6f7f5c', s, 0.18, 0.4),
      ZT = nater('#5a684c', s + 5, 0.22, 0.5),
      sl = 0.58;
    // základ, stůl, dva stojany a příčník se zaplněným vnitřkem
    kv(g, 0, 0, 0, 1.72, 0.52, 1.24, ZT, { b: 0.05 });
    vypln(g, 0, 0, 1.6, 1.14, 0.2, 0.5);
    kv(g, 0, 0.52, 0, 0.84, 0.16, 0.9, '#7a7d78', { b: 0.02, e: -0.3 });
    for (const x of [-sl, sl]) {
      kv(g, x, 0.52, -0.02, 0.32, 1.48, 0.84, Z, { b: 0.04 });
      vypln(g, x, -0.02, 0.28, 0.78, 0.7, 2.0);
      for (const y of [0.72, 1.62]) for (const z of [-0.26, 0.24]) valec(g, [x, y, z + 0.17], [x, y, z + 0.2], 0.035, '#3a3d36', 6);
      nos(g, [x * 0.72, 0.68, -0.02], [x * 0.72, 1.98, -0.02], 0.06, 0.12, '#a9adaa', { e: -0.5, cap: false });
    }
    kv(g, 0, 2.0, -0.02, 1.54, 0.56, 0.96, Z, { b: 0.06 });
    vypln(g, 0, -0.02, 1.44, 0.86, 2.05, 2.5, '#2b2622', 0.15);
    kv(g, 0, 2.08, 0.46, 1.3, 0.4, 0.03, '#d2c7a0', { b: 0.01 });
    g.push().t(0, 2.17, 0.495);
    napis(g, 'ПРЕСС', 0.22, '#7a2018', { t: 0.045 });
    g.pop();
    // beran: píst, blok, kovadlo; mezi nimi žhavý ingot
    const yB = on ? 1.16 : 1.28;
    valec(g, [0, yB + 0.4, 0], [0, 2.02, 0], 0.16, CHR, 12, { e: -0.5 });
    kv(g, 0, yB, 0, 0.8, 0.42, 0.74, '#8f3a26', { b: 0.03 });
    vypln(g, 0, 0, 0.7, 0.66, yB + 0.05, yB + 0.4);
    kv(g, 0, yB - 0.1, 0, 0.46, 0.1, 0.5, '#5f625d', { b: 0.02, e: -0.3 });
    kv(g, 0, 0.68, 0, 0.5, 0.1, 0.54, '#5f625d', { b: 0.02, e: -0.3 });
    {
      const [k, e] = zar('#ff7a2a', 1);
      if (!o.broken) kv(g, 0, 0.78, 0, 0.3, 0.13, 0.34, on ? k : '#4a4643', { b: 0.03, e: on ? e : 0 });
      else debris(g, r, 8, 0.3, 0.3, 0.07, ['#6b6863', '#4a4643'], 0.7);
    }
    // výstražné pruhy
    const pruh = (y: number, h: number, w: number, z: number, n: number) => {
      ob(g, -w / 2, y, w / 2, y + h, z, '#c99a26', 0, 1);
      for (let i = 0; i < n; i++) {
        const a = -w / 2 + (i * w) / n,
          b = w / n / 2;
        q4(
          g,
          [a, y, z + 0.004],
          [a + b, y, z + 0.004],
          [Math.min(a + b + h * 0.7, w / 2), y + h, z + 0.004],
          [Math.min(a + h * 0.7, w / 2), y + h, z + 0.004],
          '#1d1a16'
        );
      }
    };
    pruh(0.36, 0.12, 1.6, 0.626, 9);
    pruh(yB + 0.02, 0.1, 0.74, 0.376, 6);
    // setrvačník na pravém boku s řemenem k motoru
    g.push()
      .t(0.86, 1.92, -0.04)
      .ry(PI / 2);
    kolo(g, 0.56, 0.085, '#a5382a', { lou: 5, seg: 22, naboj: 0.1 });
    g.pop();
    valec(g, [0.62, 1.92, -0.04], [0.9, 1.92, -0.04], 0.07, CHR, 9, { e: LESK });
    kv(g, 0.82, 0.52, -0.3, 0.3, 0.05, 0.42, '#3a3d36', { b: 0.01 });
    valec(g, [0.68, 0.7, -0.3], [0.94, 0.7, -0.3], 0.15, '#4a6474', 11);
    for (const m of [-1, 1]) nos(g, [0.9, 0.72, -0.3 + m * 0.09], [0.9, 1.9, -0.04 + m * 0.5], 0.05, 0.014, '#1c1a18', { cap: false });
    // tlakoměr, hadice, ovládání dvěma tlačítky, šlapka
    merak(g, -0.58, 1.72, 0.41, 0.12, on ? 0.6 : -1.6, { on: false, seg: 12 });
    pipe(
      g,
      crv(
        [
          [-0.58, 1.86, 0.4],
          [-0.5, 1.95, 0.48],
          [-0.2, 1.8, 0.3],
          [-0.05, 1.55, 0.2]
        ],
        8
      ),
      0.022,
      '#2a2523',
      { seg: 5 }
    );
    kv(g, -0.58, 1.06, 0.42, 0.22, 0.34, 0.1, '#b9b5a2', { b: 0.015 });
    kontr(g, -0.58, 1.31, 0.472, 0.07, 0.07, '#ff5a3a', !on && !o.broken);
    kontr(g, -0.58, 1.2, 0.472, 0.07, 0.07, '#7affa0', on);
    valec(g, [-0.58, 1.11, 0.46], [-0.58, 1.11, 0.5], 0.04, '#a5281f', 8);
    pipe(
      g,
      [
        [-0.58, 1.06, 0.44],
        [-0.58, 0.56, 0.46]
      ],
      0.018,
      KOV,
      { seg: 5 }
    );
    kv(g, -0.3, 0, 0.78, 0.3, 0.08, 0.26, '#3a3d36', { b: 0.02 });
    kv(g, -0.3, 0.07, 0.76, 0.22, 0.03, 0.2, '#a5382a', { b: 0.01, rx: -0.2 });
    // výlisky v bedně
    kv(g, 0.52, 0, 0.8, 0.62, 0.26, 0.34, fosna('#7a5e3c', s), { b: 0.012, top: '#241c14' });
    for (let i = 0; i < 7; i++)
      valec(g, [0.3 + i * 0.075, 0.27 + (i % 2) * 0.03, 0.72 + (i % 3) * 0.05], [0.33 + i * 0.075, 0.33, 0.78 + (i % 3) * 0.05], 0.07, '#9a9d99', 8, {
        e: -0.5
      });
  },
  dopravnik(g, r, o) {
    const s = r.f(0, 40),
      Z = nater('#6b7f8a', s, 0.2, 0.3),
      L = 1.4,
      y = 0.74,
      R = 0.09;
    // nohy s křížem, bočnice
    for (const x of [-1.15, -0.1, 0.95]) {
      for (const z of [-0.34, 0.34]) nos(g, [x, 0, z], [x, y - 0.1, z], 0.06, 0.06, Z, { cap: false });
      nos(g, [x, 0.2, -0.34], [x, 0.2, 0.34], 0.04, 0.04, Z, { cap: false });
      for (const z of [-0.34, 0.34]) kr(g, x, 0, z, 0.12, 0.02, 0.12, '#3a3d3c');
    }
    for (const x of [-0.62, 0.42])
      (nos(g, [x - 0.5, 0.1, 0.34], [x + 0.5, y - 0.12, 0.34], 0.03, 0.04, Z, { cap: false }),
        nos(g, [x + 0.5, 0.1, 0.34], [x - 0.5, y - 0.12, 0.34], 0.03, 0.04, Z, { cap: false }));
    for (const z of [-0.36, 0.36]) nos(g, [-L - 0.04, y - 0.05, z], [L + 0.04, y - 0.05, z], 0.05, 0.16, Z, { n: 6 });
    // pás se spoji: horní větev, bubny na koncích, spodní prověšená
    const PA = (p: V3): C3 => {
      const t = Math.abs((((p[0] * 1.6 + s) % 1) + 1) % 1);
      return mx(
        dk('#383431', 0.8 + 0.5 * nz(p[0] * 6 + s, p[2] * 5)),
        '#7a5a3a',
        0.35 * sst(0.5, 0.8, nz(p[0] * 2.3, p[2] * 3, s)) + (t < 0.04 ? 0.3 : 0)
      );
    };
    patch(
      g,
      22,
      4,
      (u, v) => [lp(-L, L, u), y + R * 0.4 + 0.03 * Math.abs(v - 0.5) * 2 - 0.008 * Math.abs(Math.sin(u * 22)), lp(0.3, -0.3, v)],
      PA,
      {}
    );
    for (const x of [-L, L]) {
      valec(g, [x, y - 0.055, -0.31], [x, y - 0.055, 0.31], R + 0.012, '#2c2927', 12);
      valec(g, [x, y - 0.055, -0.4], [x, y - 0.055, 0.4], 0.035, CHR, 7, { e: LESK });
    }
    if (!o.broken) patch(g, 10, 1, (u, v) => [lp(-L, L, u), y - 0.15 - 0.05 * Math.sin(u * PI), lp(0.3, -0.3, v)], '#2c2927', { both: true });
    else latka(g, [-0.4, 0.02, 0.34], [0.3, 0.02, 0.4], [0.35, 0.03, -0.2], [-0.35, 0.02, -0.25], 6, 2, '#2c2927', { zah: 0.07, both: true, s });
    for (let i = 0; i < 6; i++) valec(g, [-1.1 + i * 0.44, y - 0.02, -0.33], [-1.1 + i * 0.44, y - 0.02, 0.33], 0.035, '#8a8d88', 6);
    // díly na pásu: ozubená kola, plechovky, bedýnka
    const Y = y + R * 0.4 + 0.02,
      ozub = (x: number, z: number, q: number, c: Cl, a: number) => {
        g.push().t(x, Y, z).ry(a);
        const n = 10,
          P: V2[] = [];
        for (let i = 0; i < n; i++)
          for (const [d, k] of [
            [-0.3, 0.82],
            [-0.18, 1],
            [0.18, 1],
            [0.3, 0.82]
          ])
            P.push([Math.cos(((i + d) / n) * TAU) * q * k, Math.sin(((i + d) / n) * TAU) * q * k]);
        g.push()
          .t(0, 0.075, 0)
          .rx(-PI / 2);
        ext(g, P, 0.075, c, dk(c, 0.6), { back: false, e: -0.4 });
        g.t(0, 0, 0.004);
        disc(g, q * 0.3, '#1d1a18', { seg: 8 });
        g.pop();
        g.pop();
      };
    ozub(-1.12, 0.03, 0.17, '#a9adaa', 0.2);
    ozub(-0.62, -0.05, 0.15, '#b08a4a', 0.5);
    if (!o.broken) ozub(0.92, 0.04, 0.17, '#a9adaa', 1);
    for (const [x, z, h] of [
      [-0.22, 0.05, 0.2],
      [0.02, -0.12, 0.2],
      [0.06, 0.1, 0.2]
    ]) {
      g.push().t(x, Y, z);
      sud(g, 0.075, h, nater('#a5482a', s + x * 9, 0.15), 9);
      g.pop();
    }
    kv(g, 0.48, Y, 0, 0.32, 0.2, 0.3, fosna('#8f6d42', s), { b: 0.012, ry: 0.12 });
    for (const m of [-1, 1]) kr(g, 0.48 + m * 0.1, Y, 0, 0.03, 0.205, 0.31, '#5a4228', { ry: 0.12 });
    // motor s řetězovým krytem, stojánek s červeným hřibem
    kv(g, 1.28, 0.16, 0.3, 0.3, 0.05, 0.3, '#3a3d3c', { b: 0.01 });
    nos(g, [1.28, 0.0, 0.3], [1.28, 0.16, 0.3], 0.1, 0.1, '#3a3d3c', { cap: false });
    valec(g, [1.14, 0.34, 0.3], [1.42, 0.34, 0.3], 0.13, '#4a7a5e', 11);
    for (let i = 0; i < 4; i++) valec(g, [1.17 + i * 0.06, 0.34, 0.3], [1.19 + i * 0.06, 0.34, 0.3], 0.143, '#3a6650', 11);
    kv(g, 1.4, 0.26, 0.42, 0.18, 0.52, 0.07, '#c99a26', { b: 0.03 });
    nos(g, [-1.36, 0, 0.44], [-1.36, 0.86, 0.44], 0.05, 0.05, Z);
    kv(g, -1.36, 0.8, 0.44, 0.13, 0.16, 0.1, '#c9b84a', { b: 0.012 });
    valec(g, [-1.36, 0.88, 0.48], [-1.36, 0.88, 0.495], 0.03, '#b3281f', 8);
    g.push().t(-1.36, 0.955, 0.44);
    rot(
      g,
      [
        [0.05, 0],
        [0.055, 0.02],
        [0.03, 0.04],
        [0, 0.045]
      ],
      '#c22f22',
      { seg: 9, e: -0.4 }
    );
    g.pop();
  },
  pec_tavici(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      cz = -0.16,
      PL = (p: V3): C3 => {
        const h = Math.hypot(p[0], p[2] - 0.6);
        return mx(
          nater('#6d6a64', s, 0.3, 0.7)(p),
          on ? '#a8482a' : '#3a3029',
          (on ? 0.55 : 0.4) * sst(0.75, 0.35, Math.hypot(h * 0.8, p[1] - 0.95))
        );
      },
      [zl, ez] = zar('#ffa63c', 0.55, 0.42),
      [or, eo] = zar('#ff5a18', 0.42, 0.4),
      N = 24;
    g.push().t(0, 0, cz);
    // nohy z nosníků a podlahový plát
    kv(g, 0, 0, 0, 1.62, 0.06, 1.56, '#3a3836', { b: 0.02 });
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) kv(g, x, 0.06, z, 0.16, 0.3, 0.16, '#4a4743', { b: 0.02 });
    // plášť s obručemi, vpředu tavicí otvor
    const PR: V2[] = [
      [0.7, 0.32],
      [0.8, 0.38],
      [0.8, 0.52],
      [0.75, 0.56],
      [0.75, 0.76],
      [0.75, 1.16],
      [0.75, 1.36],
      [0.8, 1.4],
      [0.8, 1.52],
      [0.74, 1.57],
      [0.56, 1.76],
      [0.3, 1.9],
      [0.24, 1.94]
    ];
    rot(g, PR, PL, { seg: N, hole: (i, k) => k == 4 && Math.abs(i + 0.5 - N * 0.75) < 2 });
    for (let i = 0; i < 16; i++)
      for (const y of [0.45, 1.46]) {
        const a = ((i + 0.5) / 16) * TAU;
        kr(g, Math.cos(a) * 0.8, y, Math.sin(a) * 0.8, 0.04, 0.04, 0.04, '#8a8378', { ry: -a });
      }
    // vyzdívka: prstence cihel (řez není prázdný) a lázeň kovu
    for (const y of [0.98, 1.2, 1.42])
      rot(
        g,
        [
          [0.76, y],
          [0.58, y]
        ],
        p => dk('#a5694a', 0.6 + 0.6 * nz(Math.atan2(p[2], p[0]) * 9, y * 9)),
        { seg: N, flat: true, j: 0.2 }
      );
    rot(
      g,
      [
        [0.58, 1.44],
        [0.58, 0.74]
      ],
      (p, u, v) => (on ? dk(mx(or, zl, v), 0.4 + 0.6 * v) : C('#2a1d17')),
      { seg: N, e: on ? eo : 0 }
    );
    g.push()
      .t(0, 0.78, 0)
      .rx(-PI / 2);
    disc(g, 0.6, on ? zl : '#4a4541', { seg: 18, e: on ? ez : -0.3, mid: on ? '#6b5a30' : '#5a544f' });
    g.pop();
    rot(
      g,
      [
        [0.55, 1.6],
        [0.0, 1.62]
      ],
      '#3a2a22',
      { seg: 12 }
    );
    // komín s klapkou
    rot(
      g,
      [
        [0.24, 1.9],
        [0.24, 2.36],
        [0.27, 2.36],
        [0.27, 2.4],
        [0.2, 2.4],
        [0.2, 2.2]
      ],
      nater('#5a5650', s, 0.35),
      { seg: 14 }
    );
    rot(
      g,
      [
        [0.2, 2.2],
        [0, 2.21]
      ],
      on ? '#3a1408' : '#1a1614',
      { seg: 14, e: on ? 0.5 : 0 }
    );
    obruc(g, 2.1, 0.26, 0.025, '#8a8378', { n: 14 });
    nos(g, [0.24, 2.1, 0], [0.46, 2.06, 0.1], 0.03, 0.03, '#8a8378');
    g.pop();
    // rám otvoru, žlab a pramen kovu do formy
    const zf = cz + 0.75;
    for (const x of [-0.42, 0.42]) nos(g, [x, 0.68, zf - 0.03], [x, 1.2, zf - 0.03], 0.1, 0.12, '#4a4541', { up: [0, 0, 1] });
    nos(g, [-0.46, 1.23, zf - 0.02], [0.46, 1.23, zf - 0.02], 0.12, 0.14, '#4a4541');
    nos(g, [-0.46, 0.7, zf - 0.02], [0.46, 0.7, zf - 0.02], 0.14, 0.12, '#4a4541');
    for (let i = 0; i < 5; i++)
      ob(g, -0.36 + i * 0.15, 0.78, -0.23 + i * 0.15, 0.78 + 0.05 * (i % 2 ? 1 : 1.6), zf - 0.05, on ? zl : '#4a4541', on ? ez : 0, 1);
    kv(g, 0, 0.62, zf + 0.12, 0.28, 0.1, 0.24, '#7a5a48', { b: 0.02, rx: 0.2 });
    q4(
      g,
      [-0.08, 0.695, zf + 0.235],
      [0.08, 0.695, zf + 0.235],
      [0.1, 0.765, zf - 0.04],
      [-0.1, 0.765, zf - 0.04],
      on ? zl : '#3a3532',
      undefined,
      undefined,
      undefined,
      on ? ez : 0
    );
    g.push().t(0, 0, zf + 0.24);
    if (on)
      pipe(
        g,
        [
          [0, 0.7, -0.01],
          [0, 0.62, 0.015],
          [0, 0.3, 0.02]
        ],
        [0.07, 0.045, 0.035],
        zl,
        { seg: 6, e: ez }
      );
    rot(
      g,
      [
        [0.13, 0],
        [0.165, 0.28],
        [0.165, 0.34],
        [0.13, 0.34],
        [0.125, 0.28]
      ],
      nater('#5a5650', s, 0.3),
      { seg: 12 }
    );
    rot(
      g,
      [
        [0.128, 0.3],
        [0, 0.305]
      ],
      on ? zl : '#4a4541',
      { seg: 12, e: on ? ez : 0 }
    );
    for (const m of [-1, 1]) nos(g, [m * 0.16, 0.24, 0], [m * 0.24, 0.24, 0], 0.05, 0.05, KOV);
    g.pop();
    // jiskry a strusková drť
    if (on)
      for (let i = 0; i < 14; i++) {
        const a = r() * PI,
          q = r.f(0.12, 0.45),
          p: V3 = [Math.cos(a) * q, r.f(0.05, 0.75), Math.min(0.96, zf + 0.1 + Math.sin(a) * q * 0.6)];
        t3(g, p, [p[0] + 0.022, p[1] + 0.01, p[2]], [p[0] + 0.005, p[1] + 0.04, p[2]], or, undefined, undefined, eo * 1.4);
      }
    debris(g, r, 9, 0.7, 0.2, 0.07, ['#3a3430', '#5a4a40']);
    // naklápěcí kolo na pravém boku a pult s měřákem
    g.push()
      .t(0.8, 1.0, -0.2)
      .ry(PI / 2);
    valec(g, [0, 0, -0.1], [0, 0, 0.06], 0.13, '#4a4541', 10);
    g.t(0, 0, 0.09);
    ventil(g, 0.24, '#a5382a', 5);
    g.pop();
    nos(g, [-0.78, 0, 0.72], [-0.78, 1.0, 0.72], 0.06, 0.06, '#4a6474');
    kv(g, -0.78, 0.96, 0.72, 0.28, 0.3, 0.12, '#4a6474', { b: 0.02 });
    merak(g, -0.78, 1.13, 0.784, 0.095, on ? 1.1 : -1.8, { on });
    kontr(g, -0.85, 1.0, 0.784, 0.04, 0.035, '#ff5a3a', on);
    kontr(g, -0.72, 1.0, 0.784, 0.04, 0.035, '#7affa0', on);
  },
  regal_dily(g, r, o) {
    const s = r.f(0, 40),
      K = nater('#5f7078', s, 0.25, 0.4),
      z = -0.2,
      D = 0.56,
      pol = [0.12, 0.62, 1.1, 1.56];
    for (const x of [-0.96, 0.96]) for (const q of [-D / 2 + 0.02, D / 2 - 0.02]) nos(g, [x, 0, z + q], [x, 1.98, z + q], 0.05, 0.05, K, { n: 4 });
    for (const [i, y] of pol.entries())
      kv(g, 0, y - 0.035, z, 1.94, 0.035, D, i == 2 && o.broken ? nater('#7d3f1d', s) : K, { b: 0.008, rz: i == 2 && o.broken ? 0.05 : 0 });
    // plechová záda a křížová výztuha boku
    ob(g, -0.94, 0.12, 0.94, 1.95, z - D / 2 + 0.01, '#3f4a4e');
    q4(
      g,
      [0.94, 0.12, z - D / 2 - 0.004],
      [-0.94, 0.12, z - D / 2 - 0.004],
      [-0.94, 1.95, z - D / 2 - 0.004],
      [0.94, 1.95, z - D / 2 - 0.004],
      '#4a565a'
    );
    for (const x of [-0.96, 0.96])
      (nos(g, [x, 0.15, z - D / 2], [x, 1.55, z + D / 2], 0.012, 0.035, K, { cap: false }),
        nos(g, [x, 0.15, z + D / 2], [x, 1.55, z - D / 2], 0.012, 0.035, K, { cap: false }));
    const zub = (x: number, y: number, q: number, c: Cl, a: number, L = 0.09) => {
      const n = 10,
        P: V2[] = [];
      for (let i = 0; i < n; i++)
        for (const [d, k] of [
          [-0.3, 0.84],
          [-0.17, 1],
          [0.17, 1],
          [0.3, 0.84]
        ])
          P.push([Math.cos(((i + d) / n) * TAU) * q * k, Math.sin(((i + d) / n) * TAU) * q * k]);
      g.push()
        .t(x, y + q, z + 0.12)
        .ry(a)
        .rx(-0.12);
      ext(g, P, L, c, dk(c, 0.6), { back: false, e: -0.4 });
      g.t(0, 0, 0.005);
      disc(g, q * 0.55, dk(c, 0.7), { seg: 10 });
      g.t(0, 0, 0.005);
      disc(g, q * 0.22, '#14110f', { seg: 8 });
      g.pop();
    };
    // dole: velká ozubená kola a elektromotor
    zub(-0.68, pol[0], 0.23, '#a59a86', 0.15);
    zub(-0.32, pol[0], 0.17, '#a87a3a', -0.1);
    valec(g, [0.2, pol[0] + 0.19, z], [0.66, pol[0] + 0.19, z], 0.17, '#4f7f66', 12);
    for (let i = 0; i < 4; i++) valec(g, [0.26 + i * 0.1, pol[0] + 0.19, z], [0.3 + i * 0.1, pol[0] + 0.19, z], 0.188, '#3f6a54', 10);
    valec(g, [0.66, pol[0] + 0.19, z], [0.84, pol[0] + 0.19, z], 0.035, CHR, 7, { e: LESK });
    kr(g, 0.43, pol[0], z, 0.34, 0.05, 0.36, '#2f3a34');
    kr(g, 0.43, pol[0] + 0.35, z, 0.14, 0.07, 0.12, '#3f6a54');
    // trubky čelem ven (vlevo) a barevné přepravky (vpravo)
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 5 - k; i++) {
        const x = -0.84 + i * 0.125 + k * 0.0625,
          y = pol[1] + 0.06 + k * 0.106,
          c = dk(r.pick(['#8a8d88', '#7a5a42', '#a9adaa']), r.f(0.85, 1.1));
        pipe(
          g,
          [
            [x, y, z - 0.25],
            [x, y, z + 0.27]
          ],
          0.058,
          c,
          { seg: 7 }
        );
        g.push().t(x, y, z + 0.27);
        disc(g, 0.058, dk(c, 1.2), { seg: 7 });
        g.t(0, 0, 0.004);
        disc(g, 0.04, '#0f0d0c', { seg: 7 });
        g.pop();
      }
    for (let i = 0; i < 3; i++) {
      const x = 0.05 + i * 0.31,
        c = ['#a5382a', '#3f6f9a', '#c99a26'][i];
      for (const yy of i == 1 ? [pol[1]] : [pol[1], pol[1] + 0.2]) {
        kv(g, x, yy, z + 0.04, 0.27, 0.17, 0.42, nater(c, s + i, 0.12), { b: 0.012, top: '#1f1a16' });
        ob(g, x - 0.06, yy + 0.05, x + 0.06, yy + 0.11, z + 0.252, '#d8d0b8');
        for (let k = 0; k < 3; k++)
          kr(g, x - 0.08 + k * 0.08, yy + 0.165, z + 0.12 - (k % 2) * 0.1, 0.045, 0.03, 0.045, ['#b9bcb6', '#b08a4a'][k % 2], { ry: k });
      }
    }
    // cívky drátu, ložiska, pružina
    for (const [x, c] of [
      [-0.74, '#b8692e'],
      [-0.42, '#a9adaa']
    ] as [number, Cl][]) {
      g.push().t(x, pol[2] + 0.02, z);
      rot(
        g,
        [
          [0.15, 0],
          [0.15, 0.03],
          [0.12, 0.035],
          [0.125, 0.12],
          [0.12, 0.2],
          [0.15, 0.205],
          [0.15, 0.235],
          [0.05, 0.235],
          [0.05, 0.1]
        ],
        p => (Math.hypot(p[0], p[2]) < 0.13 && p[1] > 0.03 && p[1] < 0.204 ? dk(c, 0.75 + 0.5 * ((p[1] * 40) % 1)) : C('#5a4632')),
        { seg: 11 }
      );
      g.pop();
    }
    for (let i = 0; i < 4; i++) {
      const q = 0.1 - i * 0.012;
      g.push()
        .t(-0.02 + i * 0.19, pol[2] + q, z + 0.16)
        .rx(-0.15);
      disc(g, q, '#c2c6c8', { seg: 11, e: -0.6 });
      g.t(0, 0, 0.006);
      disc(g, q * 0.78, '#4a4c49', { seg: 11 });
      g.t(0, 0, 0.006);
      disc(g, q * 0.56, '#b9bcb6', { seg: 10, e: -0.6 });
      g.t(0, 0, 0.006);
      disc(g, q * 0.36, '#14110f', { seg: 8 });
      g.pop();
    }
    pipe(
      g,
      Array.from(
        { length: 23 },
        (_, i) => [0.64 + (i / 22) * 0.24, pol[2] + 0.07 + Math.cos(i * 1.25) * 0.06, z + 0.06 + Math.sin(i * 1.25) * 0.06] as V3
      ),
      0.013,
      '#a9adaa',
      { seg: 3, e: LESK }
    );
    // nahoře bedny, kanystr a svěrák
    kv(g, -0.62, pol[3], z, 0.52, 0.28, 0.4, fosna('#8f6d42', s), { b: 0.012, ry: 0.06 });
    for (const m of [-1, 1]) kr(g, -0.62 + m * 0.18, pol[3], z, 0.05, 0.285, 0.41, '#5a4228', { ry: 0.06 });
    kv(g, -0.08, pol[3], z, 0.34, 0.2, 0.3, '#9a8a6a', { b: 0.01, ry: -0.1 });
    kv(g, 0.36, pol[3], z, 0.16, 0.36, 0.3, nater('#5f7a4a', s, 0.18), { b: 0.03 });
    kr(g, 0.36, pol[3] + 0.36, z, 0.04, 0.05, 0.16, '#4a5f3a');
    kv(g, 0.72, pol[3], z, 0.2, 0.1, 0.24, '#3f5a78', { b: 0.02 });
    kv(g, 0.67, pol[3] + 0.1, z, 0.08, 0.13, 0.2, '#3f5a78', { b: 0.015 });
    kv(g, 0.79, pol[3] + 0.1, z, 0.06, 0.13, 0.2, '#4a688a', { b: 0.015 });
    valec(g, [0.8, pol[3] + 0.14, z], [0.94, pol[3] + 0.14, z], 0.018, CHR, 6);
    if (o.broken) debris(g, r, 10, 0.8, 0.14, 0.08, ['#8a8d88', '#b08a4a', '#a5382a']);
  },
  rozvadec(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#7d9098', s, 0.16, 0.4),
      z = -0.22,
      D = 0.46,
      zF = z + D / 2,
      H = 1.72;
    kv(g, 0, 0, z, 0.84, 0.1, D - 0.04, '#2c2e2d', { b: 0.01 });
    // plechové těleso; levá půlka otevřená: pojistky a dráty
    kv(g, 0, 0.1 + H, z, 0.92, 0.05, D + 0.03, B, { b: 0.014 });
    for (const x of [-0.44, 0.44]) kv(g, x, 0.1, z, 0.02, H, D, B, { b: 0.006 });
    kr(g, 0, 0.1, z, 0.88, 0.02, D, '#3f4a4e');
    q4(g, [0.45, 0.1, z - D / 2], [-0.45, 0.1, z - D / 2], [-0.45, 0.1 + H, z - D / 2], [0.45, 0.1 + H, z - D / 2], '#5a676b');
    ob(g, -0.43, 0.12, 0.43, 0.1 + H, zF - 0.14, '#4f5c58');
    vypln(g, 0, z - 0.08, 0.86, D - 0.18, 0.3, 1.8, '#2b302f', 0.3);
    for (let k = 0; k < 4; k++) {
      kr(g, -0.22, 1.4 - k * 0.2, zF - 0.13, 0.38, 0.1, 0.03, '#2a2d2c');
      for (let i = 0; i < 4; i++) {
        const x = -0.36 + i * 0.094,
          y = 1.45 - k * 0.2;
        if (o.broken && (i + k) % 3 == 0) continue;
        valec(g, [x, y, zF - 0.12], [x, y, zF - 0.03], 0.036, k == 3 ? '#a5522e' : '#e0dccd', 7);
      }
    }
    for (let i = 0; i < 7; i++) {
      const c = ['#c22f22', '#d9a82c', '#3f8f4a', '#2f65aa', '#1d1a18', '#d2cdb8', '#c9743a'][i];
      pipe(
        g,
        crv(
          [
            [-0.37 + i * 0.05, 0.78, zF - 0.1],
            [-0.38 + i * 0.055, 0.56, zF - 0.03],
            [-0.33 + i * 0.03, 0.32, zF - 0.05],
            [-0.24 + i * 0.012, 0.12, zF - 0.08]
          ],
          5
        ),
        0.014,
        c,
        { seg: 4 }
      );
    }
    for (const y of [1.6, 1.68]) kr(g, -0.22, y, zF - 0.12, 0.38, 0.03, 0.05, '#c9743a', { e: LESK });
    // pravé dveře s kontrolkami, měřáky a bleskem
    kv(g, 0.215, 0.13, zF, 0.43, H - 0.05, 0.024, B, { b: 0.01 });
    for (const [i, x] of [0.115, 0.315].entries()) merak(g, x, 1.62, zF + 0.026, 0.08, on ? 0.7 - i * 1.2 : -2, { on, seg: 11 });
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 4; i++)
        kontr(
          g,
          0.08 + i * 0.09,
          1.44 - k * 0.09,
          zF + 0.028,
          0.056,
          0.056,
          ['#ff5a3a', '#ffc04a', '#7affa0', '#7affa0', '#7affa0', '#ffc04a', '#7affa0', '#ff5a3a'][k * 4 + i],
          on && (i * 3 + k + r.seed) % 4 != 0,
          0.6
        );
    const blesk = (x: number, y: number, q: number, Z: number) => {
      t3(g, [x - q, y, Z], [x + q, y, Z], [x, y + q * 1.75, Z], '#d9b02c');
      for (const [a, b] of [
        [
          [x - q, y],
          [x + q, y]
        ],
        [
          [x + q, y],
          [x, y + q * 1.75]
        ],
        [
          [x, y + q * 1.75],
          [x - q, y]
        ]
      ] as [V2, V2][])
        pas(g, a, b, q * 0.16, Z + 0.003, '#1d1a16');
      t3(g, [x + q * 0.12, y + q * 1.2, Z + 0.004], [x - q * 0.34, y + q * 0.6, Z + 0.004], [x + q * 0.06, y + q * 0.68, Z + 0.004], '#1d1a16');
      t3(g, [x - q * 0.08, y + q * 0.78, Z + 0.004], [x + q * 0.06, y + q * 0.16, Z + 0.004], [x + q * 0.34, y + q * 0.82, Z + 0.004], '#1d1a16');
    };
    blesk(0.215, 0.82, 0.16, zF + 0.028);
    for (let i = 0; i < 4; i++) kr(g, 0.215, 0.28 + i * 0.06, zF + 0.024, 0.26, 0.025, 0.012, '#2c3436');
    kr(g, 0.05, 0.7, zF + 0.024, 0.03, 0.1, 0.03, CHR, { e: LESK });
    // levé dveře dokořán, zevnitř schéma
    g.push().t(-0.43, 0.13, zF).ry(-1.42);
    kv(g, 0.21, 0, 0, 0.42, H - 0.05, 0.02, B, { b: 0.008 });
    ob(g, 0.08, 0.95, 0.34, 1.4, 0.013, '#d8d0b6');
    for (let i = 0; i < 4; i++)
      (pas(g, [0.12 + i * 0.06, 1.0], [0.12 + i * 0.06, 1.34], 0.012, 0.016, '#4a4436'),
        pas(g, [0.1, 1.05 + i * 0.09], [0.32, 1.05 + i * 0.09], 0.012, 0.017, i == 2 ? '#a5382a' : '#4a4436'));
    g.pop();
    // hlavní vypínač na pravém boku, trubky s kabely vzhůru
    g.push()
      .t(0.45, 1.05, z)
      .ry(PI / 2);
    kv(g, 0, -0.2, 0, 0.2, 0.42, 0.03, '#33383a', { b: 0.01 });
    for (const y of [-0.08, 0.12]) kr(g, 0, y, 0.02, 0.12, 0.05, 0.02, '#c9743a');
    g.pop();
    kr(g, 0.485, on ? 1.02 : 0.86, z, 0.02, 0.24, 0.05, '#b9bcb6', { e: LESK });
    for (const [x, c] of [
      [-0.3, '#6b6f6c'],
      [-0.16, '#6b6f6c'],
      [0.2, '#8a5a3a']
    ] as [number, Cl][]) {
      valec(g, [x, 0.1 + H + 0.04, z - 0.05], [x, 2.02, z - 0.05], 0.045, c, 8);
      valec(g, [x, 0.1 + H + 0.05, z - 0.05], [x, 0.1 + H + 0.1, z - 0.05], 0.06, '#4a4d4b', 8);
    }
    svitidlo(g, 0.47, on ? 1.28 : 0.84, z, 0.038, '#e0382a', false);
    if (o.broken) {
      // ohořelá půlka
      g.push().t(-0.24, 1.2, zF - 0.02);
      disc(g, 0.17, '#0d0b0a', { seg: 9, ry: 0.3 });
      g.pop();
      debris(g, r, 6, 0.34, 0.12, 0.05, ['#d8d4c6', '#1d1a18']);
    }
  },
  ventilator(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#7f8f7a', s, 0.18, 0.3),
      T = nater('#3f4742', s, 0.25, 0.3),
      R = 0.86,
      Y = 1.08,
      zc = -0.08,
      hl = 0.3;
    // podstavec na lyžinách
    for (const x of [-0.62, 0.62]) {
      kv(g, x, 0, zc, 0.16, 0.08, 0.86, T, { b: 0.02 });
      nos(g, [x, 0.06, zc + 0.3], [x * 0.94, 0.62, zc + 0.12], 0.08, 0.06, T, { cap: false });
      nos(g, [x, 0.06, zc - 0.3], [x * 0.94, 0.62, zc - 0.12], 0.08, 0.06, T, { cap: false });
    }
    nos(g, [-0.62, 0.14, zc], [0.62, 0.14, zc], 0.1, 0.1, T, { cap: false });
    g.push().t(0, Y, zc);
    // prstenec: vnější plášť, přední a zadní příruba, vnitřek
    const N = 28,
      kruh = (q: number, z: number, i: number): V3 => [Math.cos((i / N) * TAU) * q, Math.sin((i / N) * TAU) * q, z],
      prst = (P: V2[], c: CF, flip = false) =>
        patch(g, N, P.length - 1, (u, v) => kruh(P[Math.round(v * (P.length - 1))][0], P[Math.round(v * (P.length - 1))][1], u * N), c, {
          wrap: true,
          flip
        });
    prst(
      [
        [0.8, hl * 0.6],
        [R + 0.04, hl * 0.6],
        [R + 0.04, hl * 0.5],
        [R, hl * 0.45],
        [R, -hl * 0.45],
        [R + 0.04, -hl * 0.5],
        [R + 0.04, -hl * 0.6],
        [0.8, -hl * 0.6]
      ],
      B,
      true
    );
    prst(
      [
        [0.8, -hl * 0.6],
        [0.8, hl * 0.6]
      ],
      '#2a2f2b',
      true
    );
    // lopatky: zkroucené, žluté konce; náboj
    const zk = on ? 0.35 : 0;
    for (let i = 0; i < 6; i++) {
      if (o.broken && i == 2) continue;
      const a = (i / 6) * TAU + zk,
        c = Math.cos(a),
        q = Math.sin(a);
      patch(
        g,
        2,
        3,
        (u, v) => {
          const R0 = lp(0.14, 0.76, v),
            w = lp(0.1, 0.23, Math.sin(v * 1.9)) * (u - 0.5) * 2,
            k = lp(0.62, 0.3, v);
          return [c * R0 - q * w * Math.cos(k), q * R0 + c * w * Math.cos(k), -w * Math.sin(k)];
        },
        (p, u, v) => (v > 0.9 ? C('#e0b030') : dk('#c2c9be', 0.72 + 0.4 * nz(p[0] * 5 + s, p[1] * 5))),
        { both: true }
      );
    }
    valec(g, [0, 0, -0.1], [0, 0, 0.09], 0.17, '#a5382a', 12);
    valec(g, [0, 0, 0.09], [0, 0, 0.14], 0.12, '#8f2f24', 12, { R2: 0.05 });
    // motor vzadu na křížové vzpěře
    valec(g, [0, 0, -0.34], [0, 0, -0.1], 0.2, '#4a6474', 12);
    for (let i = 0; i < 3; i++)
      nos(
        g,
        [Math.cos(i * 2.094 + 0.5) * 0.18, Math.sin(i * 2.094 + 0.5) * 0.18, -0.2],
        [Math.cos(i * 2.094 + 0.5) * 0.82, Math.sin(i * 2.094 + 0.5) * 0.82, -0.15],
        0.06,
        0.05,
        T,
        { cap: false }
      );
    // přední koš: paprsky a tři kruhy, červené stužky ukazují proud vzduchu
    const zk2 = hl * 0.6 + 0.02;
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      nos(g, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, zk2 + 0.05], [Math.cos(a) * 0.86, Math.sin(a) * 0.86, zk2], 0.014, 0.014, '#8f958a', {
        cap: false
      });
    }
    for (const q of [0.14, 0.5])
      pipe(
        g,
        Array.from({ length: 19 }, (_, i) => [Math.cos((i / 18) * TAU) * q, Math.sin((i / 18) * TAU) * q, zk2 + 0.05 - q * 0.05] as V3),
        0.009,
        '#8f958a',
        { seg: 3 }
      );
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + i * 1.35,
        x = Math.cos(a) * 0.5,
        y = Math.sin(a) * 0.5,
        L = 0.24;
      patch(
        g,
        5,
        1,
        (u, v) =>
          on
            ? [x + (v - 0.5) * 0.035, y + 0.045 * Math.sin(u * 6 + i) - u * u * 0.07, zk2 + 0.03 + u * L]
            : [x + (v - 0.5) * 0.035, y - u * L, zk2 + 0.05 + 0.012 * Math.sin(u * 7 + i)],
        i % 2 ? '#c2342a' : '#d9d2bc',
        { both: true }
      );
    }
    g.pop();
    // spínací skříňka a kabel
    kv(g, 0.72, 0.42, zc + 0.24, 0.16, 0.24, 0.1, '#33383a', { b: 0.015 });
    kontr(g, 0.72, 0.6, zc + 0.292, 0.05, 0.05, '#7affa0', on);
    kontr(g, 0.72, 0.5, zc + 0.292, 0.05, 0.05, '#ff5a3a', !on && !o.broken);
    pipe(
      g,
      crv(
        [
          [0.72, 0.42, zc + 0.24],
          [0.76, 0.15, zc + 0.3],
          [0.5, 0.02, zc + 0.42],
          [0.1, 0.02, zc + 0.36],
          [-0.3, 0.02, zc + 0.46]
        ],
        9
      ),
      0.016,
      '#1a1816',
      { seg: 4 }
    );
  },
  // ═════════════ metro ═════════════
  sloup_metro(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      zila =
        (c: Cl, z: Cl, k = 1) =>
        (p: V3): C3 => {
          const a = nz2(p[0] * 2.6 * k + s, p[1] * 1.7 * k + p[0] * 1.3, p[2] * 2.6 * k),
            b = nz2(p[0] * 4 * k + 9 + s, p[1] * 3 * k, p[2] * 4 * k + 3);
          return mx(mx(dk(c, 0.88 + 0.24 * b), z, 0.75 * sst(0.055, 0.0, Math.abs(a - 0.5))), '#5a4634', 0.3 * sst(0.35, 0, p[1]));
        },
      MR = zila('#cdbfae', '#8a4a34'),
      ZU = zila('#4a3630', '#8a6a5a', 1.6);
    // žulový sokl s mosaznou lištou
    kv(g, 0, 0, 0, 0.9, 0.2, 0.9, ZU, { b: 0.02 });
    kv(g, 0, 0.2, 0, 0.8, 0.08, 0.8, ZU, { b: 0.02 });
    kv(g, 0, 0.28, 0, 0.74, 0.05, 0.74, MOS, { b: 0.015, e: LESK });
    // mramorový dřík se sraženými rohy; v rozích mosazné pruty
    const W = 0.66,
      b = 0.09,
      y0 = 0.33,
      y1 = 2.3;
    for (let S = 0; S < 4; S++)
      strana(g, W, W, S, g => {
        pn(g, [-W / 2 + b, y0, 0], [W / 2 - b, y0, 0], [W / 2 - b, y1, 0], [-W / 2 + b, y1, 0], 4, 14, p => MR([p[0] + S * 3.1, p[1], S * 1.7]));
        q4(g, [W / 2 - b, y0, 0], [W / 2, y0, -b], [W / 2, y1, -b], [W / 2 - b, y1, 0], '#7a6a5a', '#7a6a5a', '#9a8a78', '#9a8a78');
        for (const y of [0.92, 1.56]) ob(g, -W / 2 + b, y, W / 2 - b, y + 0.012, 0.002, '#6a5444');
      });
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        nos(g, [x * (W / 2 - 0.03), y0, z * (W / 2 - 0.03)], [x * (W / 2 - 0.03), y1, z * (W / 2 - 0.03)], 0.035, 0.035, MOS, {
          cap: false,
          e: LESK
        });
    vypln(g, 0, 0, W - 0.04, W - 0.04, 0.5, 2.7, '#6a6058', 0.26);
    // hlavice: mosazný věnec, stupně, štuková deska
    kv(g, 0, y1, 0, 0.72, 0.06, 0.72, MOS, { b: 0.02, e: LESK });
    krHran(g, y1 + 0.06, y1 + 0.28, 0.68, 0.88, p => dk('#d2c8b2', 0.85 + 0.25 * nz(p[0] * 5 + s, p[1] * 5, p[2] * 5)), 2);
    for (let S = 0; S < 4; S++)
      strana(g, 0.7, 0.7, S, g => {
        for (let i = 0; i < 5; i++)
          nos(g, [-0.28 + i * 0.14, y1 + 0.08, 0.0], [-0.31 + i * 0.155, y1 + 0.26, 0.075], 0.05, 0.03, MOS, { cap: false, e: LESK });
      });
    kv(g, 0, y1 + 0.28, 0, 0.94, 0.09, 0.94, '#cfc5b0', { b: 0.02 });
    kv(g, 0, y1 + 0.37, 0, 0.98, 0.1, 0.98, '#b8ae9a', { b: 0.02 });
    // nástěnná svítidla: mosazné rameno, mléčný válec
    const [k, e] = zar('#ffe2b0', 0.5, 0.42);
    for (let S = 0; S < 4; S++)
      strana(g, W, W, S, g => {
        const zh = !on || (o.broken && S % 2 == 0);
        kv(g, 0, 1.62, 0, 0.13, 0.34, 0.025, MOS, { b: 0.012, e: LESK });
        nos(g, [0, 1.7, 0], [0, 1.72, 0.1], 0.04, 0.04, MOS, { e: LESK });
        g.push().t(0, 1.72, 0.1);
        rot(
          g,
          [
            [0.03, -0.05],
            [0.06, -0.02],
            [0.065, 0.02]
          ],
          MOS,
          { seg: 9, e: LESK }
        );
        if (!(o.broken && S == 1))
          rot(
            g,
            [
              [0.052, 0.02],
              [0.068, 0.1],
              [0.068, 0.24],
              [0.05, 0.28],
              [0, 0.28]
            ],
            zh ? '#8a8576' : k,
            { seg: 9, e: zh ? -0.5 : e, j: 0 }
          );
        g.pop();
      });
    // smaltovaná směrovka
    for (const S of [0, 1])
      strana(g, W, W, S, g => {
        kv(g, 0, 1.2, 0, 0.5, 0.19, 0.02, '#26507a', { b: 0.008 });
        g.push().t(-0.035, 1.25, 0.024);
        napis(g, 'ВЫХОД', 0.09, '#e2ddca', { t: 0.018, gap: 1.6 });
        g.pop();
        t3(g, [0.18, 1.255, 0.024], [0.225, 1.295, 0.024], [0.18, 1.335, 0.024], '#e2ddca');
      });
    if (o.broken) {
      debris(g, r, 8, 0.44, 0.44, 0.05, ['#cdbfae', '#8a7a6a']);
      strana(g, W, W, 0, g => {
        for (const [a, c] of [
          [
            [-0.1, 0.4],
            [0.02, 0.62]
          ],
          [
            [0.02, 0.62],
            [-0.03, 0.8]
          ],
          [
            [-0.03, 0.8],
            [0.12, 1.05]
          ]
        ] as [V2, V2][])
          pas(g, a, c, 0.018, 0.004, '#241c18');
      });
    }
  },
  lavicka_metro(g, r, o) {
    const s = r.f(0, 40),
      MR = (p: V3): C3 =>
        mx(
          dk('#c2b6a8', 0.85 + 0.3 * nz(p[0] * 6 + s, p[1] * 6, p[2] * 6)),
          '#e0d8cc',
          0.7 * sst(0.05, 0, Math.abs(nz2(p[0] * 3 + s, p[1] * 3, p[2] * 3 + 2) - 0.5))
        ),
      D = fosna('#8f5a2c', s, 0, 0.4);
    // mramorové bočnice s mosaznou hranou
    for (const x of [-0.86, 0, 0.86]) {
      const vel = x ? 1 : 0.8;
      g.push()
        .t(x + 0.05, 0, 0)
        .ry(PI / 2);
      ext(
        g,
        (
          [
            [0.4, 0],
            [0.4, 0.4 * vel],
            [0.34, 0.45 * vel],
            [-0.16, 0.45 * vel],
            [-0.3, 0.84 * vel],
            [-0.42, 0.84 * vel],
            [-0.42, 0]
          ] as V2[]
        ).map(p => [-p[0], p[1]] as V2),
        0.1,
        p => MR([p[0], p[1], x * 2]),
        '#9a8e82'
      );
      g.pop();
    }
    for (const x of [-0.86, 0.86]) nos(g, [x, 0.862, -0.42], [x, 0.862, -0.29], 0.11, 0.025, MOS, { e: LESK });
    // latě sedáku a opěradla
    for (let i = 0; i < 5; i++)
      if (!(o.broken && i == 3)) kv(g, 0, 0.44, 0.33 - i * 0.105, 1.9, 0.035, 0.085, p => D([p[0] + i * 7, p[1], p[2]]), { b: 0.01 });
    for (let i = 0; i < 4; i++) {
      const v = i / 3,
        y = lp(0.53, 0.83, v),
        z = lp(-0.17, -0.285, v);
      if (o.broken && i == 1) kv(g, 0.2, 0.02, 0.36, 1.5, 0.03, 0.08, D, { b: 0.01, ry: 0.14 });
      else kv(g, 0, y, z, 1.9, 0.08, 0.03, p => D([p[0] + i * 5, p[1], p[2]]), { b: 0.01, rx: -0.35 });
    }
    // zapomenuté noviny a síťovka s lahví a chlebem
    g.push().t(-0.5, 0.48, 0.12).ry(0.35);
    kr(g, 0, 0, 0, 0.3, 0.014, 0.22, '#c9c2aa');
    vod(g, -0.13, -0.095, 0.13, -0.055, 0.0165, '#2a2723');
    for (let i = 0; i < 4; i++)
      vod(
        g,
        -0.13 + (i % 2) * 0.14,
        -0.03 + Math.floor(i / 2) * 0.06,
        -0.01 + (i % 2) * 0.14,
        0.015 + Math.floor(i / 2) * 0.06,
        0.0165,
        i == 1 ? '#6a655a' : '#9a9482'
      );
    g.pop();
    if (!o.broken) {
      g.push().t(0.48, 0.478, 0.1);
      lahev(g, -0.05, 0, 0.02, 0.27, '#d8dcd0', { r: 0.042, seg: 8, vicko: '#8aa0a8' });
      polstar(g, 0.07, 0.0, 0, 0.13, 0.11, 0.24, '#9a5f2c', { ry: 0.3 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        pipe(
          g,
          [
            [0.01 + Math.cos(a) * 0.15, 0.01, 0.01 + Math.sin(a) * 0.14],
            [0.01 + Math.cos(a + 0.35) * 0.14, 0.13, 0.01 + Math.sin(a + 0.35) * 0.13],
            [0.01 + Math.cos(a + 0.7) * 0.03, 0.3, 0.01]
          ],
          0.006,
          '#b0463a',
          { seg: 3 }
        );
      }
      g.pop();
    }
  },
  vagon(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      L = 9.86,
      W = 2.56,
      yP = 0.52,
      yS = 1.18,
      yO = 1.98,
      yR = 2.3,
      YR = 2.86,
      hw = W / 2,
      B1 = nater('#24507c', s, 0.14, 0),
      B2 = nater('#3a78a6', s + 3, 0.12, 0),
      KR = '#d8cba4',
      dv = [-3.35, -0.35, 2.65], // středy dveří
      dw = 1.16,
      VN = (p: V3): C3 => dk('#c2b590', (0.7 + 0.25 * nz(p[0] * 2 + s, p[1] * 3, p[2])) * lp(0.75, 1.05, sst(0.5, 1.6, p[1])));
    // podvozky: rámy, kola, motory, brzdové válce
    for (const x of [-3.3, 3.3]) {
      for (const z of [-1, 1]) {
        kv(g, x, 0.24, z * 1.0, 2.1, 0.22, 0.14, '#2f2d2b', { b: 0.03 });
        for (const q of [-0.68, 0.68]) {
          valec(g, [x + q, 0.33, z * 0.86], [x + q, 0.33, z * 0.97], 0.33, '#4a4541', 14);
          valec(g, [x + q, 0.33, z * 0.97], [x + q, 0.33, z * 1.1], 0.1, '#7a746a', 8);
        }
        for (const q of [-0.2, 0, 0.2]) valec(g, [x + q, 0.2, z * 1.06], [x + q, 0.44, z * 1.06], 0.055, '#5a4a3a', 6);
      }
      for (const q of [-0.68, 0.68]) valec(g, [x + q, 0.33, -0.9], [x + q, 0.33, 0.9], 0.07, '#4a4541', 6);
      kv(g, x, 0.2, 0, 1.0, 0.28, 1.4, '#24211f', { b: 0.04 });
    }
    for (const [x, w] of [
      [-1.1, 1.0],
      [0.25, 0.7],
      [1.25, 0.6]
    ])
      for (const z of [-0.85, 0.85]) kv(g, x, 0.16, z, w, 0.36, 0.5, nater('#3a3734', s + x, 0.3, 0.4), { b: 0.03 });
    // rám a podlaha: linoleum, u dveří mosazné prahy
    kv(g, 0, yP - 0.08, 0, L - 0.04, 0.1, W - 0.04, '#2f2c29', { b: 0.02 });
    pn(
      g,
      [-L / 2 + 0.08, yP + 0.03, hw - 0.06],
      [L / 2 - 0.08, yP + 0.03, hw - 0.06],
      [L / 2 - 0.08, yP + 0.03, -hw + 0.06],
      [-L / 2 + 0.08, yP + 0.03, -hw + 0.06],
      22,
      5,
      p => mx(dk('#7a4632', 0.75 + 0.4 * nz(p[0] * 2 + s, p[2] * 2)), '#a58a6a', 0.35 * sst(0.7, 0.2, Math.abs(p[2])))
    );
    // boky: díly mezi dveřmi, okna, pruh; zevnitř béžový obklad
    const okna: [number, number, number][] = [];
    for (const [a, b] of [
      [-L / 2 + 0.62, dv[0] - dw / 2],
      [dv[0] + dw / 2, dv[1] - dw / 2],
      [dv[1] + dw / 2, dv[2] - dw / 2],
      [dv[2] + dw / 2, L / 2 - 1.0]
    ]) {
      const w = b - a,
        n = w > 1.3 ? 2 : 1,
        m = 0.1;
      for (let i = 0; i < n; i++) okna.push([a + m + (i * (w - m)) / n, a + (i + 1) * ((w - m) / n), i]);
    }
    const X = [-L / 2 + 0.06],
      stop = (x: number) => X.push(x);
    for (const [a, b] of okna) (stop(a), stop(b));
    for (const d of dv) (stop(d - dw / 2), stop(d + dw / 2));
    stop(L / 2 - 0.86);
    stop(L / 2 - 0.3);
    stop(L / 2 - 0.06);
    X.sort((a, b) => a - b);
    const jeO = (x: number) => okna.some(([a, b]) => x > a && x < b),
      jeD = (x: number) => dv.some(d => Math.abs(x - d) < dw / 2),
      jeK = (x: number) => x > L / 2 - 0.86 && x < L / 2 - 0.3;
    for (const S of [1, -1]) {
      const P = (x: number, y: number, d = 0): V3 => {
          const sk = y > yR ? 0 : y < yS ? 0 : 0.05 * sst(yS, yR, y);
          return [x * S, y, S * (hw - sk - d)];
        },
        pl = (x0: number, x1: number, y0: number, y1: number, c: CF, d = 0, e = 0, n = 1) => {
          for (let i = 0; i < n; i++) {
            const a = lp(x0, x1, i / n),
              b = lp(x0, x1, (i + 1) / n),
              Q = [P(a, y0, d), P(b, y0, d), P(b, y1, d), P(a, y1, d)],
              F = (p: V3) => (typeof c === 'function' ? c(p, 0, 0) : C(c));
            q4(g, Q[0], Q[1], Q[2], Q[3], F(Q[0]), F(Q[1]), F(Q[2]), F(Q[3]), e);
          }
        };
      for (let i = 0; i < X.length - 1; i++) {
        const a = S > 0 ? X[i] : -X[i + 1],
          b = S > 0 ? X[i + 1] : -X[i],
          m = ((a + b) / 2) * 1,
          xm = m,
          n = Math.max(1, Math.round((b - a) / 0.7));
        if (S > 0 ? jeD(xm) : jeD(-xm)) continue;
        const ok = S > 0 ? jeO(xm) : jeO(-xm),
          kb = S > 0 && jeK(xm);
        pl(a, b, yP - 0.1, yS - 0.14, B1, 0, 0, n);
        pl(a, b, yS - 0.14, yS - 0.02, KR, -0.004, 0, 1);
        pl(a, b, yS - 0.02, yS + 0.08, B2, 0, 0, 1);
        if (!ok && !kb) pl(a, b, yS + 0.08, yO, B2, 0, 0, 1);
        pl(a, b, yO, yR, B2, 0, 0, n);
        // vnitřek stěny
        const Vn = (x0: number, x1: number, y0: number, y1: number, c: CF) => {
          const Q = [P(x1, y0, 0.07), P(x0, y0, 0.07), P(x0, y1, 0.07), P(x1, y1, 0.07)],
            F = (p: V3) => (typeof c === 'function' ? c(p, 0, 0) : C(c));
          q4(g, Q[0], Q[1], Q[2], Q[3], F(Q[0]), F(Q[1]), F(Q[2]), F(Q[3]));
        };
        Vn(a, b, yP, yS + 0.08, VN);
        if (!ok && !kb) Vn(a, b, yS + 0.08, yO, VN);
        Vn(a, b, yO, yR, VN);
      }
      // okna: některá svítí, jedno rozbité, gumové rámy
      for (const [i, [a0, b0]] of okna.entries()) {
        const a = S > 0 ? a0 : -b0,
          b = S > 0 ? b0 : -a0,
          sv = on && (i * 5 + r.seed + (S > 0 ? 0 : 3)) % 7 < 4,
          roz = !sv && (i + (S > 0 ? 0 : 2)) % 4 == 1,
          [k, e] = zar('#ffd08a', 0.34, 0.4),
          y0 = yS + 0.08;
        if (roz) {
          const c = '#8fa9b0';
          for (let q = 0; q < 4; q++) {
            const x = lp(a, b, 0.1 + q * 0.24);
            t3(
              g,
              P(x - 0.12, y0, 0.03),
              P(x + 0.14, y0, 0.03),
              P(x + (q % 2 ? 0.08 : -0.06), y0 + 0.14 + 0.12 * (q % 3), 0.03),
              c,
              undefined,
              undefined,
              -0.9
            );
            if (q % 2) t3(g, P(x + 0.12, yO, 0.03), P(x - 0.1, yO, 0.03), P(x + 0.02, yO - 0.24, 0.03), c, undefined, undefined, -0.9);
          }
        } else {
          const Q = [P(a, y0, 0.03), P(b, y0, 0.03), P(b, yO, 0.03), P(a, yO, 0.03)];
          q4(
            g,
            Q[0],
            Q[1],
            Q[2],
            Q[3],
            sv ? dk(k, 0.75) : '#1d2a30',
            sv ? dk(k, 0.75) : '#1d2a30',
            sv ? k : '#4a6068',
            sv ? k : '#33464e',
            sv ? e : -0.95
          );
          if (!sv)
            for (const q of [0.25, 0.4])
              q4(
                g,
                P(lp(a, b, q), y0, 0.026),
                P(lp(a, b, q + 0.08), y0, 0.026),
                P(lp(a, b, q + 0.26), yO, 0.026),
                P(lp(a, b, q + 0.18), yO, 0.026),
                '#6f8a94',
                undefined,
                undefined,
                undefined,
                -0.9
              );
        }
        const t = 0.035;
        for (const [x0, x1, u0, u1] of [
          [a, b, y0, y0 + t],
          [a, b, yO - t, yO],
          [a, a + t, y0, yO],
          [b - t, b, y0, yO],
          [a, b, yO - 0.2, yO - 0.17]
        ])
          pl(x0, x1, u0, u1, '#a9adaa', 0.012, LESK);
      }
      // dveře: dvě křídla s okny, jedny napůl otevřené
      for (const [i, d0] of dv.entries()) {
        const d = S > 0 ? d0 : -d0,
          otv = S > 0 && i == (r.seed % 2 ? 1 : 2) ? 0.42 : S < 0 && i == 0 ? 0.2 : 0,
          sv = on && (i + (S > 0 ? 0 : 1) + r.seed) % 3 == 0,
          [k, e] = zar('#ffd08a', 0.34, 0.4);
        for (const m of [-1, 1]) {
          const x0 = d + (m < 0 ? -dw / 2 : 0) + m * otv,
            x1 = x0 + dw / 2,
            c0 = Math.max(x0, d - dw / 2),
            c1 = Math.min(x1, d + dw / 2);
          if (c1 - c0 < 0.05) continue;
          const D = (p: V3) => dk(B2(p), 0.86);
          pl(c0, c1, yP, yS + 0.05, D, 0.05, 0, 1);
          pl(c0, c1, yO + 0.02, yR - 0.06, D, 0.05);
          const g0 = Math.max(c0, x0 + 0.1),
            g1 = Math.min(c1, x1 - 0.1);
          pl(c0, g0, yS + 0.05, yO + 0.02, D, 0.05);
          pl(g1, c1, yS + 0.05, yO + 0.02, D, 0.05);
          if (g1 > g0) pl(g0, g1, yS + 0.05, yO + 0.02, sv ? k : '#2c3e46', 0.062, sv ? e : -0.95);
          pl(m < 0 ? x1 - 0.03 : x0, m < 0 ? x1 : x0 + 0.03, yP, yR - 0.06, '#1a1816', 0.044);
          // rub křídla
          const Q = [P(c1, yP, 0.075), P(c0, yP, 0.075), P(c0, yR - 0.06, 0.075), P(c1, yR - 0.06, 0.075)];
          if (!o.broken) q4(g, Q[0], Q[1], Q[2], Q[3], '#8a8064', '#8a8064', '#a59a78', '#a59a78');
        }
        pl(d - dw / 2, d + dw / 2, yR - 0.06, yR, B1, 0.0);
        for (const x of [d - dw / 2 - 0.02, d + dw / 2]) pl(x, x + 0.025, yP - 0.02, yR, '#c9cdc8', -0.006, LESK);
        nos(g, [(d - dw / 2) * S, yP + 0.02, S * (hw - 0.02)], [(d + dw / 2) * S, yP + 0.02, S * (hw - 0.02)], 0.1, 0.03, MOS, { e: LESK });
        // výstražné světlo nade dveřmi
        const [ck, ce] = zar('#ff8a3a', 0.6, 0.4);
        g.push().t(d * S, yR + 0.02, S * (hw - 0.04));
        rot(
          g,
          [
            [0.05, -0.03],
            [0.05, 0.03],
            [0.03, 0.06],
            [0, 0.065]
          ],
          on && otv ? ck : '#8a4a2a',
          { seg: 7, e: on && otv ? ce : -0.3 }
        );
        g.pop();
      }
      // kabina strojvůdce: malé dveře s oknem
      if (S > 0) {
        const a = L / 2 - 0.86,
          b = L / 2 - 0.3;
        pl(a, b, yS + 0.08, yO, on ? '#4a3a22' : '#1d2a30', 0.03, on ? 0.35 : -0.95);
        for (const [x0, x1, u0, u1] of [
          [a, b, yS + 0.08, yS + 0.115],
          [a, b, yO - 0.035, yO],
          [a, a + 0.035, yP, yR],
          [b - 0.035, b, yP, yR]
        ])
          pl(x0, x1, u0, u1, '#a9adaa', 0.006, LESK);
        pl(a + 0.07, a + 0.1, yS - 0.12, yS + 0.02, CHR, -0.02, LESK);
      }
    }
    // střecha: oblouk se žebry a větracími lapači
    const ST = nater('#5a6266', s + 7, 0.2, 0);
    patch(
      g,
      16,
      7,
      (u, v) => {
        const a = lp(0, PI, v),
          x = lp(-L / 2 + 0.05, L / 2 - 0.05, u);
        return [x, yR + Math.sin(a) ** 0.7 * (YR - yR - 0.1), Math.cos(a) * (hw - 0.04)];
      },
      (p, u) => dk(ST(p), Math.round(u * 16) % 2 ? 1.06 : 0.9),
      {}
    );
    patch(
      g,
      8,
      5,
      (u, v) => {
        const a = lp(PI, 0, v),
          x = lp(-L / 2 + 0.1, L / 2 - 0.1, u);
        return [x, yR - 0.03 + Math.sin(a) ** 0.7 * (YR - yR - 0.16), Math.cos(a) * (hw - 0.1)];
      },
      '#b5aa8c',
      {}
    );
    for (let i = 0; i < 7; i++)
      for (const z of [-0.42, 0.42]) {
        const x = -4.1 + i * 1.32;
        kv(g, x, YR - 0.2, z, 0.5, 0.16, 0.3, nater('#6f787a', s + i, 0.2, 0), { b: 0.05 });
        ob(g, x - 0.18, YR - 0.17, x + 0.18, YR - 0.09, z + 0.153, '#16181a');
      }
    // čela: vpravo kabina se světlomety, vlevo přechodové dveře
    for (const S of [1, -1]) {
      g.push().ry((S * PI) / 2);
      g.t(0, 0, L / 2 - 0.06);
      const w = hw - 0.02,
        pl = (x0: number, x1: number, y0: number, y1: number, z: number, c: CF, e = 0) => {
          const Q: V3[] = [
              [x0, y0, z],
              [x1, y0, z],
              [x1, y1, z],
              [x0, y1, z]
            ],
            F = (p: V3) => (typeof c === 'function' ? c(p, 0, 0) : C(c));
          q4(g, Q[0], Q[1], Q[2], Q[3], F(Q[0]), F(Q[1]), F(Q[2]), F(Q[3]), e);
        };
      const cel: V2[] = [];
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * PI;
        cel.push([Math.cos(a) * (hw - 0.04), yR + Math.sin(a) ** 0.7 * (YR - yR - 0.1)]);
      }
      g.push().t(0, 0, 0.0);
      ext(g, [...cel, [-w, yR - 0.02], [w, yR - 0.02]], 0, B2, B2, { back: false });
      g.pop();
      pl(-w, w, yP - 0.1, yS - 0.14, 0, B1);
      pl(-w, w, yS - 0.14, yS - 0.02, 0.004, KR);
      pl(-w, w, yS - 0.02, yS + 0.1, 0, B2);
      pl(-w, w, yO + 0.04, yR, 0, B2);
      for (const [a, b] of [
        [-w, -w + 0.12],
        [-0.42, -0.34],
        [0.34, 0.42],
        [w - 0.12, w]
      ])
        pl(a, b, yS + 0.1, yO + 0.04, 0, B2);
      // čelní okna a dveře uprostřed
      for (const m of [-1, 1]) {
        const a = m < 0 ? -w + 0.12 : 0.42,
          b = m < 0 ? -0.42 : w - 0.12;
        pl(a, b, yS + 0.1, yO + 0.04, -0.03, '#22323a', -0.95);
        q4(
          g,
          [lp(a, b, 0.2), yS + 0.1, -0.026],
          [lp(a, b, 0.32), yS + 0.1, -0.026],
          [lp(a, b, 0.72), yO + 0.04, -0.026],
          [lp(a, b, 0.6), yO + 0.04, -0.026],
          '#6f8a94',
          undefined,
          undefined,
          undefined,
          -0.9
        );
        for (const [x0, x1, y0, y1] of [
          [a, b, yS + 0.1, yS + 0.135],
          [a, b, yO + 0.005, yO + 0.04],
          [a, a + 0.035, yS + 0.1, yO + 0.04],
          [b - 0.035, b, yS + 0.1, yO + 0.04]
        ])
          pl(x0, x1, y0, y1, 0.003, '#a9adaa', LESK);
        if (S > 0) nos(g, [lp(a, b, 0.5), yS + 0.12, 0.02], [lp(a, b, 0.5 + m * 0.3), yS + 0.55, 0.02], 0.02, 0.016, '#161412');
      }
      pl(-0.34, 0.34, yP, yR - 0.05, 0.012, p => dk(B2(p), 0.82));
      pl(-0.22, 0.22, yS + 0.12, yO + 0.02, 0.018, '#22323a', -0.95);
      for (const x of [-0.35, 0.33]) pl(x, x + 0.02, yP, yR - 0.05, 0.016, '#a9adaa', LESK);
      kr(g, 0.26, yS - 0.02, 0.02, 0.03, 0.14, 0.03, CHR, { e: LESK });
      if (S > 0) {
        const [k, e] = zar('#fff0c8', 0.75, 0.5);
        for (const x of [-0.86, 0.86]) {
          g.push().t(x, 0.84, 0.0);
          valec(g, [0, 0, 0], [0, 0, 0.035], 0.15, '#c9cdc8', 12, { e: LESK });
          g.t(0, 0, 0.04);
          disc(g, 0.115, on && !(o.broken && x > 0) ? k : '#5a625f', { seg: 12, e: on && !(o.broken && x > 0) ? e : -0.9 });
          g.pop();
        }
        const [kr2, er2] = zar('#ff4a34', 0.6, 0.45);
        for (const x of [-0.98, 0.98]) {
          g.push().t(x, yR + 0.1, 0.012);
          disc(g, 0.055, on ? kr2 : '#5a201a', { seg: 8, e: on ? er2 : -0.6 });
          g.pop();
        }
        // číslo vozu a cílová tabulka
        g.push().t(0, 0.9, 0.02);
        napis(g, String(1000 + (r.seed % 8999)).slice(0, 4), 0.17, KR, { t: 0.034 });
        g.pop();
        kv(g, 0, yR - 0.02, 0.0, 0.86, 0.2, 0.03, '#17140f', { b: 0.01 });
        g.push().t(0, yR + 0.02, 0.034);
        napis(g, 'ДЕПО', 0.12, on ? zar('#ffc060', 0.5, 0.5)[0] : '#8a7a50', { t: 0.024, e: on ? 1 : 0 });
        g.pop();
      }
      // spřáhlo a hadice
      nos(g, [0, 0.42, 0], [0, 0.42, 0.07], 0.26, 0.2, '#2f2d2b');
      valec(g, [0, 0.42, 0.05], [0, 0.42, 0.075], 0.13, '#5a544c', 10);
      g.pop();
    }
    // uvnitř: hnědé lavice mezi dveřmi, tyče, sloupky; vidět v řezu a okny
    const SE = (p: V3): C3 => dk('#7a3f26', 0.8 + 0.4 * nz(p[0] * 3 + s, p[1] * 5, p[2] * 3));
    for (const [a, b] of [
      [dv[0] + dw / 2 + 0.08, dv[1] - dw / 2 - 0.08],
      [dv[1] + dw / 2 + 0.08, dv[2] - dw / 2 - 0.08],
      [-L / 2 + 0.16, dv[0] - dw / 2 - 0.08]
    ])
      for (const S of [-1, 1]) {
        const x = (a + b) / 2,
          w = b - a;
        kr(g, x, yP + 0.03, S * (hw - 0.3), w - 0.06, 0.28, 0.36, '#4a3a2c');
        polstar(g, x, yP + 0.31, S * (hw - 0.34), w, 0.11, 0.48, SE, { r: 0.05, e: -0.25 });
        kv(g, x, yP + 0.42, S * (hw - 0.13), w, 0.46, 0.09, SE, { b: 0.03, e: -0.25 });
        for (const X2 of [a - 0.03, b + 0.03])
          pipe(
            g,
            [
              [X2, yP + 0.03, S * (hw - 0.6)],
              [X2, yR + 0.15, S * (hw - 0.6)]
            ],
            0.02,
            '#c9cdc8',
            { seg: 5, e: LESK }
          );
      }
    // přepážka kabiny, pult strojvůdce
    kv(g, L / 2 - 0.98, yP + 0.03, 0, 0.05, yR - yP - 0.05, W - 0.2, VN, { b: 0.01 });
    kv(g, L / 2 - 0.36, yP + 0.03, 0.1, 0.44, 0.62, W - 0.5, '#4f5c55', { b: 0.03 });
    // zapomenuté věci na podlaze
    g.push()
      .t(-1.9, yP + 0.045, 0.2)
      .ry(0.4);
    kr(g, 0, 0, 0, 0.3, 0.012, 0.22, '#c9c2aa');
    g.pop();
    kv(g, 1.2, yP + 0.03, -0.35, 0.5, 0.34, 0.2, '#6b4028', { b: 0.03, ry: 0.3 });
  },
  turniket(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      N = nater('#a9aca4', s, 0.1, 0.25),
      M = nater('#2f6284', s + 3, 0.14, 0.25),
      x = -0.26;
    // skříň: nerezové tělo, modré boky, zaoblený vršek
    kv(g, x, 0, 0, 0.4, 0.08, 0.92, '#23211f', { b: 0.02 });
    g.push().t(x, 0.08, 0);
    rb(g, 0.38, 0.92, 0.9, 0.09, N, { t: 0.08, n: 2, m: 2, e: -0.25 });
    g.pop();
    vypln(g, x, 0, 0.32, 0.8, 0.3, 0.95);
    for (const m of [-1, 1]) {
      g.push()
        .t(x, 0, 0)
        .ry((m * PI) / 2);
      ob(g, -0.35, 0.16, 0.35, 0.8, 0.194, M([m * 3, 0.5, s]), 0, 0.8);
      ob(g, -0.35, 0.74, 0.35, 0.78, 0.197, '#d8cba4');
      g.pop();
    }
    // čelo: světla stůj/jeď, štěrbina na mince, cena
    ob(g, x - 0.13, 0.42, x + 0.13, 0.9, 0.453, '#26292a');
    kontr(g, x - 0.055, 0.84, 0.458, 0.085, 0.085, '#ff4a34', !on && !o.broken, 0.5);
    kontr(g, x + 0.055, 0.84, 0.458, 0.085, 0.085, '#6affa0', on, 0.4);
    ob(g, x - 0.08, 0.62, x + 0.08, 0.76, 0.457, MOS, LESK);
    kr(g, x, 0.65, 0.458, 0.018, 0.08, 0.004, '#0d0b0a');
    g.push().t(x, 0.48, 0.459);
    napis(g, '5', 0.11, '#e2ddca', { t: 0.026 });
    g.pop();
    // nahoře svítící šipka (nebo křížek) a mosazná miska na mince
    g.push()
      .t(x, 1.003, 0.16)
      .rx(-PI / 2);
    disc(g, 0.13, '#23211f', { seg: 12 });
    {
      const [k, e] = on ? zar('#6affa0', 0.4, 0.4) : zar('#ff4a34', o.broken ? 0 : 0.45, 0.4);
      if (on)
        (t3(g, [-0.09, 0.01, 0.004], [0.09, 0.01, 0.004], [0, 0.1, 0.004], k, k, k, e),
          q4(g, [-0.035, -0.09, 0.004], [0.035, -0.09, 0.004], [0.035, 0.01, 0.004], [-0.035, 0.01, 0.004], k, k, k, k, e));
      else
        (pas(g, [-0.07, -0.07], [0.07, 0.07], 0.045, 0.004, o.broken ? '#4a201a' : k, e),
          pas(g, [-0.07, 0.07], [0.07, -0.07], 0.045, 0.005, o.broken ? '#4a201a' : k, e));
    }
    g.pop();
    // trojramenný kříž, sklopený náboj
    g.push()
      .t(x + 0.19, 0.86, -0.02)
      .rz(-0.62);
    valec(g, [-0.02, 0, 0], [0.07, 0, 0], 0.095, '#5f6460', 11);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + (o.broken ? 0.9 : PI);
      if (o.broken && i == 1) continue;
      pipe(
        g,
        [
          [0.05, 0, 0],
          [0.05 + 0.62 * 0.62, Math.cos(a) * 0.4, Math.sin(a) * 0.4]
        ],
        0.024,
        '#d2d6d0',
        { seg: 7, cap: true, e: -0.5 }
      );
    }
    g.pop();
    // protější sloupek s červenou lampou
    kv(g, 0.42, 0, 0, 0.1, 0.92, 0.34, N, { b: 0.025, e: -0.25 });
    kv(g, 0.42, 0.92, 0, 0.11, 0.04, 0.36, M, { b: 0.012 });
    for (const y of [0.35, 0.62]) kontr(g, 0.42, y, 0.174, 0.055, 0.055, '#ffb04a', on, 0.5);
    if (o.broken) debris(g, r, 9, 0.3, 0.4, 0.035, ['#b08a4a', '#8a8d88', '#26292a']);
    else for (let i = 0; i < 3; i++) valec(g, [0.08 + i * 0.09, 0.002, 0.3 - i * 0.13], [0.08 + i * 0.09, 0.008, 0.3 - i * 0.13], 0.02, '#c29a4a', 6);
  },
  koleje_metro(g, r, o) {
    const s = r.f(0, 40);
    // betonové lože se žlábkem a mastnou stopou
    pn(g, [-0.5, 0.004, 1], [0.5, 0.004, 1], [0.5, 0.004, -1], [-0.5, 0.004, -1], 6, 10, p =>
      mx(dk('#5f5a52', 0.75 + 0.4 * nz(p[0] * 5 + s, p[2] * 5)), '#1d1814', 0.75 * sst(0.2, 0.04, Math.abs(p[0])))
    );
    for (let i = 0; i < 4; i++) {
      const z = -0.75 + i * 0.5;
      for (const x of [-0.36, 0.36]) {
        if (o.broken && x > 0 && i == 2) {
          kv(g, 0.1, 0.0, z + 0.1, 0.26, 0.05, 0.2, '#4f3a28', { b: 0.012, ry: 0.9 });
          continue;
        }
        kv(g, x, 0.0, z, 0.26, 0.05, 0.22, dk('#4f3a28', r.f(0.75, 1.15)), { b: 0.012 });
        kr(g, x, 0.05, z, 0.17, 0.018, 0.12, '#5a4a40');
        for (const m of [-1, 1]) valec(g, [x + m * 0.06, 0.06, z], [x + m * 0.06, 0.084, z], 0.014, '#8a7a68', 5);
      }
    }
    const LE = (x: number) => (p: V3) => dk('#a8a49a', 0.85 + 0.3 * nz(p[2] * 3, x + s));
    for (const x of [-0.36, 0.36]) {
      const z1 = o.broken && x > 0 ? 0.06 : 1;
      nos(g, [x, 0.058, -1], [x, 0.058, z1], 0.028, 0.05, '#5b3a26', { cap: z1 < 1, n: 4 });
      nos(g, [x, 0.092, -1], [x, 0.092, z1], 0.058, 0.024, LE(x), { cap: z1 < 1, n: 4, e: -0.6 });
    }
    if (o.broken) {
      // prasklá kolejnice: utržený konec trčí stranou
      nos(g, [0.3, 0.05, 0.14], [0.45, 0.1, 0.96], 0.028, 0.05, '#5b3a26', { n: 3 });
      nos(g, [0.3, 0.084, 0.14], [0.45, 0.134, 0.96], 0.058, 0.024, LE(2), { n: 3, e: -0.6 });
      debris(g, r, 9, 0.4, 0.5, 0.06, ['#6b665c', '#4f3a28'], 0.004);
    }
    // drobné kamení a šroub
    for (let i = 0; i < 5; i++) {
      g.push()
        .t(r.f(-0.2, 0.2), 0.004, r.f(-0.9, 0.9))
        .ry(r() * 6);
      chunk(g, r.f(0.03, 0.06), 0.03, 0.04, '#6b665c', r);
      g.pop();
    }
  },
  // ═════════════ důl ═════════════
  vzpera(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      KU = (p: V3): C3 =>
        mx(
          dk('#7d5a36', 0.6 + 0.65 * nz(Math.atan2(p[2], p[0]) * 3 + s, p[1] * 0.7, p[0] * 5)),
          '#3a2a1c',
          0.55 * sst(0.55, 0.8, nz2(p[0] * 9 + s, p[1] * 2, p[2] * 9))
        ),
      KA = (p: V3): C3 => dk('#8a8072', 0.65 + 0.6 * nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4));
    const kul = (a: V3, b: V3, R: number, seg = 9) => {
      const n = 5,
        P = Array.from({ length: n + 1 }, (_, i) => {
          const t = i / n;
          return [
            lp(a[0], b[0], t) + 0.022 * (nz(i * 1.3, a[0] * 5 + s) - 0.5),
            lp(a[1], b[1], t) + 0.022 * (nz(i * 1.7, a[1] * 5 + s) - 0.5),
            lp(a[2], b[2], t) + 0.03 * (nz(i * 1.9 + 3, s) - 0.5)
          ] as V3;
        });
      pipe(
        g,
        P,
        P.map((_, i) => R * (0.93 + 0.14 * nz(i * 2.1, s + a[0]))),
        KU,
        { seg, cap: true }
      );
      // světlá řezná čela s letokruhy
      const T = nrm(sub(b, a));
      for (const [p, k] of [
        [a, -1],
        [b, 1]
      ] as [V3, number][])
        for (const [q, c] of [
          [0.92, '#b08a58'],
          [0.5, '#8f6a40'],
          [0.2, '#5f4428']
        ] as [number, Cl][])
          valec(g, add(p, T, k * 0.001), add(p, T, k * (0.012 - q * 0.004)), R * q, c, 7);
    };
    // stojky na kamenech, stropnice, klíny a rozpěra
    for (const x of [-0.37, 0.37]) {
      kv(g, x * 0.96, 0, 0, 0.22, 0.09, 0.28, KA, { b: 0.03, ry: x * 0.3 });
      if (o.broken && x > 0) {
        // stojka přelomená v půli, v lomu světlé třísky
        kul([0.385, 0.08, 0], [0.35, 1.02, 0.26], 0.095);
        kul([0.36, 0.98, 0.27], [0.34, 1.8, -0.02], 0.09);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05;
          pipe(
            g,
            [
              [0.355 + Math.cos(a) * 0.07, 0.96, 0.26 + Math.sin(a) * 0.07],
              [0.355 + Math.cos(a) * 0.1, 1.08 + 0.05 * (i % 2), 0.29 + Math.sin(a) * 0.1]
            ],
            [0.024, 0.002],
            '#d2a868',
            { seg: 3 }
          );
        }
        continue;
      }
      kul([x * 1.05, 0.08, 0], [x * 0.98, 2.12, 0], 0.095);
      kv(g, x * 0.98, 2.08, 0.05, 0.22, 0.07, 0.16, '#a5804e', { b: 0.01, rz: x > 0 ? 0.12 : -0.12 });
      // skoby
      pipe(
        g,
        [
          [x * 0.98, 1.98, 0.1],
          [x * 0.98, 2.0, 0.13],
          [x * 0.92, 2.2, 0.13],
          [x * 0.92, 2.22, 0.1]
        ],
        0.012,
        '#6b625a',
        { seg: 4 }
      );
    }
    if (o.broken) kul([-0.44, 2.235, 0], [0.45, 1.86, 0], 0.1);
    else {
      kul([-0.485, 2.24, 0], [0.485, 2.24, 0], 0.105);
      kul([0.32, 1.78, 0.04], [0.05, 2.14, 0.02], 0.045, 7);
    }
    kul([-0.32, 1.78, 0.04], [-0.05, o.broken ? 2.02 : 2.14, 0.02], 0.045, 7);
    // prkna pod stropem a hornina na nich
    g.push();
    if (o.broken) g.t(-0.47, 2.3, 0).rz(-0.4).t(0.47, -2.3, 0);
    for (let i = 0; i < 6; i++)
      if (!(o.broken && i == 3))
        kv(
          g,
          -0.41 + i * 0.165,
          2.34,
          r.f(-0.02, 0.02),
          0.145,
          0.035,
          r.f(0.88, 0.96),
          p => dk('#8a6a42', 0.7 + 0.5 * nz(p[0] * 9 + i * 3, p[2] * 1.5)),
          { b: 0.006, rz: r.f(-0.03, 0.03) }
        );
    for (let i = 0; i < 7; i++) {
      if (o.broken && i % 4 > 1) continue;
      g.push()
        .t(-0.32 + (i % 4) * 0.21, 2.36, r.f(-0.3, 0.3))
        .ry(r() * 6);
      chunk(g, r.f(0.18, 0.28), r.f(0.1, 0.13), r.f(0.16, 0.26), KA, r);
      g.pop();
    }
    g.pop();
    if (o.broken)
      for (let i = 0; i < 9; i++) {
        const q = r.f(0.1, 0.24);
        g.push()
          .t(r.f(-0.2, 0.29), 0, r.f(-0.3, 0.3))
          .ry(r() * 6);
        chunk(g, q, q * 0.7, q * 0.9, KA, r);
        g.pop();
      }
    // důlní lampa na hřebíku
    const [k, e] = zar('#ffd08a', 0.75, 0.4);
    if (o.broken) g.push().t(-0.18, 0.06, 0.22).rx(1.3);
    else g.push().t(0.36, 1.42, 0.17);
    pipe(
      g,
      arc(0, 0.2, 0.07, 0.2, PI - 0.2, 6).map(([x, y]) => [x, y, 0] as V3),
      0.009,
      '#8a8378',
      { seg: 4 }
    );
    rot(
      g,
      [
        [0.055, 0],
        [0.06, 0.05],
        [0.045, 0.06]
      ],
      MOS,
      { seg: 9, e: LESK }
    );
    rot(
      g,
      [
        [0.043, 0.055],
        [0.047, 0.15]
      ],
      on ? k : '#5a5a4e',
      { seg: 9, e: on ? e : -0.9 }
    );
    rot(
      g,
      [
        [0.055, 0.15],
        [0.058, 0.18],
        [0.02, 0.215],
        [0, 0.215]
      ],
      '#4a4541',
      { seg: 9 }
    );
    g.pop();
    if (!o.broken) nos(g, [0.36, 1.66, 0.08], [0.36, 1.69, 0.2], 0.014, 0.014, '#8a8378');
    // sekerka opřená o stojku, piliny
    nos(g, [-0.2, 0.02, 0.3], [-0.31, 0.62, 0.12], 0.032, 0.026, '#a5804e');
    g.push().t(-0.31, 0.6, 0.13).rz(0.18);
    ext(
      g,
      [
        [-0.03, -0.045],
        [0.05, -0.04],
        [0.15, -0.085],
        [0.15, 0.075],
        [0.05, 0.035],
        [-0.03, 0.03]
      ],
      0.03,
      '#8a8d88',
      '#5f625d',
      { e: -0.4 }
    );
    g.pop();
  },
  zila_uhli(g, r, o) {
    const s = r.f(0, 40),
      sloj = (y: number, x: number) => {
        const q = y + 0.14 * (nz(x * 2 + s, 3) - 0.5) + x * 0.16;
        return (q > 0.12 && q < 0.88) || (q > 1.02 && q < 1.3);
      };
    // skalní výchoz u stěny: hornina a mezi ní mocná černá sloj s lesklými lomy
    skala(g, s, 1.56, p => {
      if (sloj(p[1], p[0])) return mx('#15151a', '#66738a', sst(0.52, 0.85, nz(p[0] * 8 + s, p[1] * 8, p[2] * 8)));
      return dk(p[1] > 1.1 ? '#8a7862' : '#96826a', 0.55 + 0.65 * nz2(p[0] * 6 + s, p[1] * 9, p[2] * 6));
    });
    // jednotlivé vystouplé kusy ve sloji
    for (let i = 0; i < 12; i++) {
      const u = r.f(0.12, 0.88),
        v = r.pick([0.2, 0.27, 0.34, 0.42, 0.48, 0.7]) + r.f(-0.03, 0.03),
        p = skalaBod(s, 1.56, u, v),
        q = r.f(0.09, 0.17);
      g.push()
        .t(p[0] * 0.86, p[1] - q * 0.4, -0.47 + (p[2] + 0.47) * 0.93)
        .ry(r() * 6)
        .rz(r.f(-0.5, 0.5));
      chunk(g, q, q * 0.8, q, (P: V3) => mx('#1a1a1f', '#5d6678', sst(0.55, 0.9, nz(P[0] * 26 + i, P[1] * 26, P[2] * 26))), r);
      g.pop();
    }
    vypln(g, 0, -0.24, 0.6, 0.42, 0.3, 1.35, '#17171b');
    // vylomené uhlí na zemi a krumpáč opřený o skálu
    for (let i = 0; i < 13; i++) {
      const q = r.f(0.07, 0.15);
      g.push()
        .t(r.f(-0.36, 0.36), i > 9 ? 0.06 : 0.02, r.f(0.24, 0.38))
        .ry(r() * 6)
        .rz(r.f(-0.4, 0.4));
      chunk(g, q, q * 0.8, q * 0.9, (P: V3) => mx('#141418', '#5a6478', sst(0.5, 0.9, nz(P[0] * 30 + i, P[1] * 30, P[2] * 30))), r);
      g.pop();
    }
    if (o.broken) return;
    g.push().t(-0.22, 0, 0.42).rx(-0.26).rz(-0.1);
    nos(g, [0, 0.0, 0], [0, 0.86, 0], 0.04, 0.034, '#c29a62');
    pipe(
      g,
      [
        [-0.22, 0.78, 0],
        [-0.12, 0.84, 0],
        [0, 0.86, 0],
        [0.12, 0.84, 0],
        [0.24, 0.78, 0]
      ],
      [0.006, 0.024, 0.036, 0.024, 0.006],
      '#b9bcb6',
      { seg: 5, e: -0.45 }
    );
    g.pop();
  },
  zila_ruda(g, r, o) {
    const s = r.f(0, 40),
      on = o.on !== false,
      tez = !!o.broken, // vytěžená: zbyly jen vysekané jamky
      [k, e] = tez ? (['#2a2d26', 0] as [Cl, number]) : zar('#6cf05a', on ? 0.2 : 0.1, 0.42);
    skala(g, s, 1.52, p => dk(mx('#6b6568', '#8a7358', nz(p[1] * 3 + s, p[0] * 2)), 0.5 + 0.7 * nz2(p[0] * 6 + s, p[1] * 7, p[2] * 6)));
    vypln(g, 0, -0.24, 0.6, 0.42, 0.3, 1.35, '#3a3a36');
    // žíly: tenké klikaté pruhy s odbočkami kopírují skálu
    const vylez = (u: number, v: number): V3 => {
      const p = skalaBod(s, 1.52, u, v),
        d = nrm(sub(p, [0, p[1], -0.47]));
      return add(p, d, 0.012);
    };
    const zilka = (u0: number, v0: number, u1: number, v1: number, w: number, n: number) => {
      const P = Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return [lp(u0, u1, t) + 0.07 * (nz(i * 1.9, s + v0 * 9) - 0.5), lp(v0, v1, t) + 0.14 * (nz(i * 1.5 + 7, s + u0 * 9) - 0.5)] as V2;
      });
      const W = (j: number) => (j == 0 || j == n ? 0.004 : w * (0.35 + 1.2 * nz(j * 2.3, s + w * 90)));
      for (let i = 0; i < n; i++) {
        const A = (j: number, m: number) => vylez(Math.min(0.97, Math.max(0.03, P[j][0])), Math.min(0.94, Math.max(0.02, P[j][1] + m * W(j)))),
          c = tez ? dk('#1a1714', 0.8 + 0.5 * nz(i * 3, s)) : mx(k, '#8ab060', 0.35 * nz(i * 3, s));
        q4(g, A(i, -1), A(i + 1, -1), A(i + 1, 1), A(i, 1), c, undefined, undefined, undefined, e * lp(0.6, 1.1, nz(i * 5, s)));
      }
      return P;
    };
    const H = zilka(0.16, 0.82, 0.86, 0.2, 0.03, 13);
    zilka(H[4][0], H[4][1], 0.72, 0.8, 0.02, 8);
    zilka(H[7][0], H[7][1], 0.36, 0.06, 0.022, 8);
    zilka(H[10][0], H[10][1], 0.94, 0.52, 0.016, 6);
    // shluky šestibokých krystalů
    const krystal = (p: V3, d: V3, L: number, R: number) => {
      const q = add(p, d, L * 0.7),
        t = add(p, d, L);
      pipe(g, [p, q, t], [R, R * 0.9, 0.0005], (P: V3) => mx(dk(k, 0.45), '#b8ff9a', 0.3 * sst(0, L, len(sub(P, p)))), {
        seg: 5,
        e: e * 0.95,
        j: 0.25
      });
    };
    for (const [j, n, L] of [
      [3, 5, 0.25],
      [8, 6, 0.3],
      [11, 4, 0.2]
    ]) {
      const p = skalaBod(s, 1.52, H[j][0], H[j][1]),
        d0 = nrm(sub(p, [0, p[1] - 0.3, -0.5]));
      if (tez) {
        // vysekaná jamka s otlučeným okrajem
        g.push()
          .t(...add(p, d0, 0.012))
          .ry(Math.atan2(d0[0], d0[2]));
        disc(g, L * 0.62, '#8a7f6c', { seg: 7, ry: L * 0.5 });
        g.t(0, 0, 0.006);
        disc(g, L * 0.46, '#0f0d0c', { seg: 7, ry: L * 0.36 });
        g.pop();
        continue;
      }
      for (let i = 0; i < n; i++) {
        const d = nrm(add(add(d0, [1, 0, 0], r.f(-0.7, 0.7)), [0, 1, 0], r.f(-0.2, 0.9)));
        krystal(add(add(p, d0, -0.04), [1, 0, 0], r.f(-0.06, 0.06)), d, L * r.f(0.5, 1.05), r.f(0.024, 0.042));
      }
    }
    for (let i = 0; i < 10; i++) {
      const q = r.f(0.06, 0.13);
      g.push()
        .t(r.f(-0.4, 0.4), 0, r.f(0.28, 0.42))
        .ry(r() * 6);
      if (i % 4 == 1 && !tez) krystal([0, 0.01, 0], nrm([r.f(-0.6, 0.6), 1, r.f(-0.4, 0.4)]), 0.12, 0.028);
      else chunk(g, q, q * 0.8, q * 0.9, dk('#7a7068', r.f(0.7, 1.15)), r);
      g.pop();
    }
  },
  vrtacka(g, r, o) {
    const s = r.f(0, 40),
      OC = (a: V3, b: V3, R: number, seg = 8, c: Cl = '#8f928c', R2 = R) => valec(g, a, b, R, c, seg, { e: LESK, R2 }),
      A: V3 = o.broken ? [0.14, 0.12, 0.27] : [0.1, 0.86, 0.155],
      d = nrm(o.broken ? [-1, 0.02, -0.12] : [-0.16, 0.16, -0.75]),
      P = (t: number, u = 0): V3 => add(A, d, t).map((q, i) => q + (i == 1 ? u : 0)) as V3;
    // kus stěny s vyvrtanými dírami, vrták je v ní zapřený
    g.push().t(0, 0, -0.02).s(0.98, 1, 0.55);
    skala(g, s, 1.24, p => dk('#857868', 0.5 + 0.7 * nz2(p[0] * 6 + s, p[1] * 7, p[2] * 6)));
    g.pop();
    for (const [u, v] of [
      [0.36, 0.5],
      [0.62, 0.42],
      [0.7, 0.68]
    ]) {
      const p = skalaBod(s, 1.24, u, v);
      g.push().t(p[0] * 0.98, p[1], p[2] * 0.55 - 0.004);
      disc(g, 0.05, '#c9bba2', { seg: 8 });
      g.t(0, 0, 0.006);
      disc(g, 0.032, '#0d0b0a', { seg: 7 });
      g.pop();
    }
    // vrtací kladivo: žluté tělo s chladicími žebry, sklíčidlo, vrták
    OC(P(-0.3), P(0.08), 0.095, 10, '#d0a02c');
    for (let i = 0; i < 4; i++) OC(P(-0.24 + i * 0.075), P(-0.2 + i * 0.075), 0.115, 10, '#8a6a1e');
    OC(P(0.08), P(0.2), 0.075, 10, '#5f625d', 0.052);
    OC(P(0.2), P(0.27), 0.046, 8, '#3a3d3a');
    OC(P(0.27), P(o.broken ? 0.36 : 0.62), 0.021, 6, '#c9cdc8');
    const sd = nrm(crs(d, o.broken ? [0.1, 1, 0.9] : [0, 1, 0]));
    for (const m of [-1, 1]) {
      if (o.broken && m < 0) continue;
      const a = add(P(-0.24), sd, m * 0.08),
        b = add(P(-0.27), sd, m * (o.broken ? 0.14 : 0.2));
      OC(a, b, 0.022, 6, '#5f625d');
      OC(add(b, sd, -m * 0.07), add(b, sd, m * 0.05), 0.034, 7, '#1d1a18');
    }
    nos(g, P(-0.22, 0.09), P(-0.32, 0.18), 0.036, 0.016, '#b5281f');
    // teleskopická pneumatická noha
    const pata: V3 = [0.3, 0.02, 0.38];
    if (o.broken) {
      OC([0.33, 0.5, 0.12], [0.3, 0.98, -0.02], 0.055, 9, '#3f7a9a');
      OC([0.36, 0.03, 0.26], [0.33, 0.52, 0.115], 0.028, 7, '#c9cdc8');
    } else {
      OC(P(-0.05, -0.08), [lp(0.12, 0.3, 0.55), 0.42, lp(0.2, 0.38, 0.55)], 0.055, 9, '#3f7a9a');
      OC([lp(0.12, 0.3, 0.52), 0.45, lp(0.2, 0.38, 0.52)], pata, 0.028, 7, '#c9cdc8');
    }
    kv(g, pata[0], 0, pata[2], 0.17, 0.04, 0.17, '#3a3d3a', { b: 0.01, ry: 0.5 });
    // hadice v kotoučích, přilba s čelovkou
    pipe(
      g,
      crv(
        [
          P(-0.3),
          [0.22, 0.66, 0.44],
          [0.42, 0.3, 0.42],
          [0.38, 0.03, 0.24],
          [0.12, 0.03, 0.4],
          [-0.12, 0.03, 0.34],
          [-0.02, 0.05, 0.16],
          [0.16, 0.05, 0.26],
          [0.02, 0.06, 0.42],
          [-0.28, 0.03, 0.42],
          [-0.45, 0.03, 0.24]
        ],
        26
      ),
      0.026,
      p => dk('#b03a2c', 0.75 + 0.4 * nz(p[0] * 9, p[2] * 9)),
      { seg: 5 }
    );
    g.push().t(-0.3, 0, 0.27).ry(-0.4);
    rot(
      g,
      [
        [0.15, 0],
        [0.125, 0.012],
        [0.12, 0.06],
        [0.09, 0.11],
        [0, 0.125]
      ],
      '#d8b23a',
      { seg: 11 }
    );
    nos(g, [0, 0.12, -0.1], [0, 0.12, 0.09], 0.025, 0.02, '#b08a24');
    kv(g, 0, 0.045, 0.115, 0.06, 0.055, 0.04, '#26292a', { b: 0.01 });
    kontr(g, 0, 0.073, 0.158, 0.045, 0.045, '#ffe2ae', !!o.on && !o.broken, 0.5);
    g.pop();
    for (let i = 0; i < 6; i++) {
      const q = r.f(0.05, 0.11);
      g.push()
        .t(r.f(-0.44, 0.1), 0, r.f(0.06, 0.18))
        .ry(r() * 6);
      chunk(g, q, q * 0.7, q, dk('#857868', r.f(0.7, 1.1)), r);
      g.pop();
    }
  },
  klec(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      K = nater('#7a6a3a', s, 0.3, 0.5),
      T = nater('#5a5f5c', s + 4, 0.35, 0.4),
      q = 0.88,
      H = 2.08;
    // podlaha z ryhovaného plechu s kolejí, rám
    kv(g, 0, 0, 0, 1.86, 0.1, 1.86, '#3a3734', { b: 0.02 });
    pn(
      g,
      [-0.86, 0.105, 0.86],
      [0.86, 0.105, 0.86],
      [0.86, 0.105, -0.86],
      [-0.86, 0.105, -0.86],
      7,
      7,
      p => dk('#5a554e', 0.7 + 0.5 * nz(p[0] * 4 + s, p[2] * 4)),
      { j: 0.12 }
    );
    for (const x of [-0.3, 0.3]) nos(g, [x, 0.13, -0.9], [x, 0.13, 0.9], 0.05, 0.05, '#8a7a68', { cap: true, e: -0.3 });
    for (const x of [-q, q]) for (const z of [-q, q]) nos(g, [x, 0.08, z], [x, H, z], 0.1, 0.1, K, { n: 5, cap: false });
    for (const y of [0.16, 1.1, H]) {
      for (const z of [-q, q]) if (z < 0 || y > 1.5 || y < 0.2) nos(g, [-q, y, z], [q, y, z], 0.07, 0.09, K, { n: 3, cap: false });
      for (const x of [-q, q]) nos(g, [x, y, -q], [x, y, q], 0.07, 0.09, K, { n: 3, cap: false });
    }
    // boky a záda: plný plech dole, nahoře pletivo ze šikmých prutů
    for (const S of [1, 2, 3])
      strana(g, q * 2, q * 2, S, g => {
        pn(g, [-q, 0.18, 0], [q, 0.18, 0], [q, 1.06, 0], [-q, 1.06, 0], 5, 3, T);
        pn(g, [q, 0.18, -0.02], [-q, 0.18, -0.02], [-q, 1.06, -0.02], [q, 1.06, -0.02], 5, 3, p => dk(T(p), 0.7));
        const n = 9;
        for (let i = 0; i < n; i++) {
          const x = -q + ((i + 0.5) * 2 * q) / n;
          if (o.broken && S == 1 && i > 3 && i < 6) continue;
          nos(g, [Math.max(-q, x - 0.3), 1.12, 0], [Math.min(q, x + 0.3), H - 0.04, 0], 0.012, 0.016, T, { cap: false });
          nos(g, [Math.min(q, x + 0.3), 1.12, 0], [Math.max(-q, x - 0.3), H - 0.04, 0], 0.012, 0.016, T, { cap: false });
        }
      });
    // mříž vchodu shrnutá nalevo, zvonec a cedule
    for (let i = 0; i < 5; i++) {
      const x = -q + 0.09 + i * 0.085,
        z = q + (i % 2 ? 0.045 : -0.02);
      nos(g, [x, 0.14, z], [x, H - 0.05, z], 0.03, 0.03, '#a5382a', { cap: false });
      if (i < 4)
        for (const y of [0.5, 1.1, 1.7])
          nos(g, [x, y, z], [x + 0.085, y + 0.09, q + (i % 2 ? -0.02 : 0.045)], 0.016, 0.02, '#8f2f24', { cap: false });
    }
    // střecha se závěsem: deska, vzpěry, oko, lano a vodicí botky
    kv(g, 0, H + 0.04, 0, 1.9, 0.06, 1.9, T, { b: 0.02 });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) nos(g, [x * 0.66, H + 0.1, z * 0.66], [x * 0.06, H + 0.36, z * 0.06], 0.07, 0.07, K, { cap: false });
    kv(g, 0, H + 0.3, 0, 0.26, 0.12, 0.26, '#3a3734', { b: 0.03 });
    pipe(
      g,
      Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * TAU) * 0.07, H + 0.44 + Math.sin((i / 10) * TAU) * 0.07, 0] as V3),
      0.022,
      '#8a8d88',
      { seg: 5, e: LESK }
    );
    for (const m of [-0.04, 0.04]) valec(g, [m, H + 0.42, 0], [m, 2.6, 0], 0.018, '#2a2725', 5);
    for (const x of [-1, 1]) kv(g, x * 0.93, H - 0.1, 0, 0.1, 0.24, 0.2, '#3a3734', { b: 0.02 });
    // lampa v drátěném koši pod střechou, tabulka s nosností
    const [k, e] = zar('#ffd08a', 0.6, 0.42);
    g.push().t(0, H - 0.26, 0);
    rot(
      g,
      [
        [0.075, 0.2],
        [0.09, 0.16],
        [0.075, 0.14]
      ],
      '#4a4541',
      { seg: 9 }
    );
    rot(
      g,
      [
        [0.075, 0.14],
        [0.08, 0.05],
        [0.05, 0],
        [0, -0.01]
      ],
      on ? k : '#6a6a5c',
      { seg: 9, e: on ? e : -0.8, flip: true }
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      nos(g, [Math.cos(a) * 0.09, 0.15, Math.sin(a) * 0.09], [Math.cos(a) * 0.06, -0.03, Math.sin(a) * 0.06], 0.01, 0.01, '#3a3734', { cap: false });
    }
    g.pop();
    kv(g, 0.52, H - 0.13, q + 0.04, 0.56, 0.22, 0.02, '#d2c49a', { b: 0.006 });
    g.push().t(0.52, H - 0.08, q + 0.064);
    napis(g, '8 ЧЕЛ', 0.12, '#7a2018', { t: 0.024, gap: 1.5 });
    g.pop();
    g.push().t(q + 0.01, 1.5, q - 0.02);
    rot(
      g,
      [
        [0.075, 0],
        [0.06, 0.05],
        [0.035, 0.08],
        [0, 0.09]
      ],
      MOS,
      { seg: 9, e: LESK }
    );
    g.pop();
    // hrouda rudy a lopata uvnitř
    for (let i = 0; i < 5; i++) {
      g.push()
        .t(0.55 + r.f(-0.15, 0.15), 0.1, -0.5 + r.f(-0.2, 0.2))
        .ry(r() * 6);
      chunk(g, r.f(0.12, 0.22), r.f(0.1, 0.16), r.f(0.12, 0.2), dk('#5f564c', r.f(0.75, 1.1)), r);
      g.pop();
    }
    nos(g, [-0.5, 0.12, -0.45], [-0.74, 1.32, -0.76], 0.036, 0.036, '#a5804e');
    g.push().t(-0.49, 0.12, -0.42).rx(-0.3);
    ext(
      g,
      [
        [-0.1, 0.26],
        [-0.11, 0.05],
        [0, -0.01],
        [0.11, 0.05],
        [0.1, 0.26]
      ],
      0.012,
      '#7a7d78',
      '#5f625d',
      { e: -0.3 }
    );
    g.pop();
  },
  koleje_dul(g, r, o) {
    const s = r.f(0, 40);
    // udusaná hlína, dřevěné pražce, úzké kolejnice s hřeby
    pn(g, [-0.5, 0.004, 0.5], [0.5, 0.004, 0.5], [0.5, 0.004, -0.5], [-0.5, 0.004, -0.5], 6, 6, p =>
      mx(dk('#4f463c', 0.7 + 0.5 * nz(p[0] * 6 + s, p[2] * 6)), '#201c1a', 0.6 * sst(0.55, 0.8, nz(p[0] * 3 + s, p[2] * 3 + 5)))
    );
    for (const z of [-0.25, 0.25]) {
      if (o.broken && z > 0) {
        // zlomený pražec
        for (const m of [-1, 1]) kv(g, m * 0.23, 0, z + m * 0.05, 0.4, 0.05, 0.15, '#5f432b', { b: 0.014, ry: m * 0.35 + 0.1, rz: m * 0.06 });
        continue;
      }
      kv(g, r.f(-0.02, 0.02), 0, z, 0.84, 0.05, 0.16, p => dk('#6a4a2e', 0.65 + 0.6 * nz(p[0] * 1.4 + z * 9 + s, p[2] * 16)), {
        b: 0.014,
        ry: r.f(-0.05, 0.05)
      });
      for (const x of [-0.28, 0.28]) for (const m of [-1, 1]) kr(g, x + m * 0.045, 0.045, z + m * 0.02, 0.03, 0.022, 0.03, '#8a7a68');
    }
    for (const x of [-0.28, 0.28]) {
      const q = o.broken && x > 0 ? 0.15 : 0;
      nos(g, [x, 0.066, -0.5], [x + q, 0.066 + q * 0.3, 0.5], 0.024, 0.04, '#5b3a26', { cap: false, n: 2 });
      nos(g, [x, 0.092, -0.5], [x + q, 0.092 + q * 0.3, 0.5], 0.048, 0.018, p => mx('#9a948a', '#7d4a2a', 0.6 * nz(p[2] * 4, x + s)), {
        cap: false,
        n: 3,
        e: -0.5
      });
    }
    for (let i = 0; i < 6; i++) {
      g.push()
        .t(r.f(-0.45, 0.45), 0, r.f(-0.42, 0.42))
        .ry(r() * 6);
      chunk(g, r.f(0.03, 0.08), r.f(0.02, 0.05), r.f(0.03, 0.06), dk(r.pick(['#1b1b1f', '#6b6054', '#5a5046']), r.f(0.8, 1.2)), r);
      g.pop();
    }
  },
  // ═════════════ bunkr ═════════════
  pult(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      T = nater('#6f8078', s, 0.1, 0.25),
      P = nater('#a9ab98', s + 3, 0.1, 0),
      SV = ['#ff5a3a', '#ffc04a', '#7affa0', '#7ad0ff', '#f0ead0'];
    // tři díly: skříňka, šikmá pracovní deska, nakloněný panel
    for (const [i, x] of [-0.98, 0, 0.98].entries()) {
      const w = 0.96;
      profil(
        g,
        x,
        w,
        [
          [0.2, 0.08],
          [0.24, 0.66],
          [0.44, 0.7],
          [0.44, 0.76],
          [0.02, 0.88],
          [-0.16, 1.26],
          [-0.46, 1.26],
          [-0.46, 0.08]
        ],
        T,
        dk('#5d6d66', 1)
      );
      kr(g, x, 0, -0.14, w - 0.06, 0.08, 0.6, '#1f211f');
      vypln(g, x, -0.24, w - 0.04, 0.4, 0.2, 1.2, '#2b302d');
      // plechová dvířka s větráním
      kv(g, x, 0.12, 0.2, w - 0.1, 0.5, 0.03, dk('#7d8e86', 0.95), { b: 0.01, rx: 0.06 });
      for (let k = 0; k < 4; k++) kr(g, x, 0.2 + k * 0.06, 0.244 + k * 0.003, 0.4, 0.025, 0.012, '#232826');
      // pracovní deska: světlý plech, tlačítka, přepínače
      svah(g, 0.765, 0.43, 0.88, 0.024, (g, L) => {
        q4(
          g,
          [x - w / 2 + 0.02, 0.01, 0.004],
          [x + w / 2 - 0.02, 0.01, 0.004],
          [x + w / 2 - 0.02, L - 0.01, 0.004],
          [x - w / 2 + 0.02, L - 0.01, 0.004],
          P([x, 0.8, 0.2]),
          P([x + 0.4, 0.8, 0.2]),
          P([x + 0.4, 0.9, 0]),
          P([x, 0.9, 0])
        );
        if (i != 1) {
          for (let k = 0; k < 3; k++)
            for (let q = 0; q < 8; q++) {
              const c = SV[(q * 7 + k * 3 + i + (r.seed % 5)) % 5],
                sv = (q * 5 + k * 3 + i * 2 + r.seed) % 7 < 4;
              kontr(g, x - 0.37 + q * 0.105, 0.12 + k * 0.105, 0.012, 0.072, 0.066, c, on && sv, 0.42);
            }
          for (let q = 0; q < 6; q++)
            nos(
              g,
              [x - 0.32 + q * 0.13, 0.045, 0.004],
              [x - 0.32 + q * 0.13, 0.045 + (q % 2 ? 0.02 : -0.012), 0.05],
              0.02,
              0.02,
              q == 2 ? '#c2342a' : '#1d1b19'
            );
        } else {
          // červené tlačítko pod odklopeným krytem, dva klíče
          ob(g, -0.17, 0.09, 0.17, 0.35, 0.008, '#c99a26', 0, 1);
          for (let q = 0; q < 6; q++)
            q4(
              g,
              [-0.17 + q * 0.057, 0.09, 0.011],
              [-0.142 + q * 0.057, 0.09, 0.011],
              [Math.min(0.17, -0.1 + q * 0.057), 0.13, 0.011],
              [Math.min(0.17, -0.128 + q * 0.057), 0.13, 0.011],
              '#1d1a16'
            );
          valec(g, [0, 0.23, 0.0], [0, 0.23, 0.03], 0.085, '#2a2826', 12);
          const [k, e] = zar('#ff2a1a', 0.42, 0.55);
          valec(g, [0, 0.23, 0.02], [0, 0.23, 0.07], 0.06, on ? k : '#a5241a', 12, { e: on ? e : -0.5 });
          g.push().t(0, 0.345, 0.02).rx(0.5);
          kr(g, 0, 0, 0, 0.24, 0.19, 0.012, '#9a4438');
          g.pop();
          for (const m of [-1, 1]) {
            merakKlic(g, m * 0.31, 0.2, m * 0.6);
            for (let q = 0; q < 3; q++) kontr(g, m * (0.25 + q * 0.07), 0.33, 0.012, 0.05, 0.045, SV[q + 1], on, 0.42);
          }
        }
      });
      // panel: obrazovky a měřáky
      svah(g, 0.88, 0.018, 1.26, -0.162, (g, L) => {
        q4(
          g,
          [x - w / 2 + 0.02, 0.01, 0.003],
          [x + w / 2 - 0.02, 0.01, 0.003],
          [x + w / 2 - 0.02, L - 0.01, 0.003],
          [x - w / 2 + 0.02, L - 0.01, 0.003],
          '#4a5a54',
          undefined,
          '#5d6d66'
        );
        const obraz = (cx: number, w: number, h: number, druh: number) => {
          kv(g, cx, L / 2 - h / 2 - 0.025, 0, w + 0.05, h + 0.05, 0.03, '#c2c0aa', { b: 0.014 });
          const [k, e] = zar(druh ? '#5dff9a' : '#5ad8ff', 0.22, 0.35),
            [k2, e2] = zar('#c8ffd8', 0.6, 0.5),
            y = L / 2 - h / 2,
            z = 0.034;
          q4(
            g,
            [cx - w / 2, y, z],
            [cx + w / 2, y, z],
            [cx + w / 2, y + h, z],
            [cx - w / 2, y + h, z],
            on ? dk(k, 0.45) : '#141c1a',
            on ? dk(k, 0.6) : '#141c1a',
            on ? dk(k, 0.75) : '#2a3a36',
            on ? dk(k, 0.55) : '#1c2624',
            on ? e : -0.95,
            0
          );
          if (!on) {
            if (o.broken)
              for (let q = 0; q < 4; q++)
                pas(g, [cx, y + h * 0.4], [cx + Math.cos(q * 1.7) * w * 0.4, y + h * 0.4 + Math.sin(q * 1.7) * h * 0.4], 0.01, z + 0.002, '#5a6a66');
            return;
          }
          if (druh) {
            // radar: soustředné kruhy, paprsek, cíle
            const R = h * 0.44;
            for (const q of [1, 0.55])
              for (let a = 0; a < 12; a++)
                pas(
                  g,
                  [cx + Math.cos((a / 12) * TAU) * R * q, y + h / 2 + Math.sin((a / 12) * TAU) * R * q],
                  [cx + Math.cos(((a + 1) / 12) * TAU) * R * q, y + h / 2 + Math.sin(((a + 1) / 12) * TAU) * R * q],
                  0.008,
                  z + 0.002,
                  k2,
                  e2 * 0.6
                );
            pas(g, [cx, y + h / 2], [cx + R * 0.7, y + h / 2 + R * 0.7], 0.014, z + 0.003, k2, e2);
            for (const [a, b] of [
              [-0.4, 0.3],
              [0.3, -0.5],
              [-0.2, -0.3]
            ])
              kontr(g, cx + a * R, y + h / 2 + b * R, z + 0.004, 0.02, 0.02, '#e8ffe0', true, 0.6);
          } else
            for (let q = 0; q < 5; q++)
              pas(
                g,
                [cx - w * 0.42, y + h * (0.16 + q * 0.17)],
                [cx - w * 0.42 + w * 0.84 * nz(q * 2.7, s), y + h * (0.16 + q * 0.17)],
                h * 0.07,
                z + 0.002,
                k2,
                e2 * 0.6
              );
        };
        if (i == 1) obraz(0, 0.46, 0.3, 1);
        else {
          obraz(x + (i ? 0.2 : -0.2), 0.36, 0.28, i ? 0 : 1);
          for (let k = 0; k < 2; k++)
            merak(g, x + (i ? -0.12 : 0.12) + (i ? -1 : 1) * k * 0.2, L * 0.66, 0.004, 0.082, on ? k * 1.4 - 0.5 : -2, { on, seg: 12 });
          for (let k = 0; k < 4; k++)
            kontr(g, x + (i ? -1 : 1) * (0.06 + k * 0.1), L * 0.25, 0.012, 0.065, 0.05, SV[(k + i) % 5], on && k != 2, 0.42);
        }
        if (i == 1)
          for (const m of [-1, 1])
            for (let k = 0; k < 3; k++) kontr(g, m * 0.37, L * (0.24 + k * 0.26), 0.012, 0.09, 0.07, SV[k], on && k != 1, 0.42);
      });
      kv(g, x, 1.26, -0.3, w, 0.03, 0.32, dk('#8a9a90', 0.95), { b: 0.01 });
    }
    // mikrofon, zápisník s tužkou, hrnek
    pipe(
      g,
      crv(
        [
          [0.4, 0.8, 0.28],
          [0.42, 0.98, 0.22],
          [0.36, 1.06, 0.34]
        ],
        6
      ),
      0.01,
      '#1d1b19',
      { seg: 4 }
    );
    valec(g, [0.37, 1.045, 0.32], [0.34, 1.085, 0.39], 0.028, '#8a8d88', 7);
    list(g, -0.62, 1.295, -0.3, 0.24, 0.18, 0.2);
    valec(g, [0.9, 1.29, -0.28], [0.9, 1.38, -0.28], 0.042, '#d6d2c4', 8);
    if (o.broken) debris(g, r, 8, 1.2, 0.1, 0.05, ['#26302c', '#a9ab98', '#8f3a2e']);
  },
  salovy_pocitac(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      z = -0.17,
      D = 0.6,
      zF = z + D / 2,
      H = 1.86,
      K = nater('#c4c2b2', s, 0.08, 0.25),
      M = nater('#3f6a86', s, 0.1, 0);
    kr(g, 0, 0, z, 1.9, 0.08, D - 0.05, '#1d1e1d');
    // dvě páskové jednotky a procesor uprostřed
    for (const [i, x] of [-0.655, 0, 0.655].entries()) {
      const w = i == 1 ? 0.62 : 0.66;
      kv(g, x, 0.08, z, w - 0.012, H - 0.08, D, K, { b: 0.018 });
      vypln(g, x, z, w - 0.05, D - 0.05, 0.3, H, '#2b2c2a');
      kr(g, x, H - 0.18, zF, w - 0.04, 0.14, 0.012, hx(M([x, 1, 0])));
      if (i != 1) {
        // okno s kotouči pásek
        ob(g, x - 0.27, 0.98, x + 0.27, H - 0.21, zF + 0.004, '#17191a', -0.7);
        for (const [q, m] of [-0.135, 0.135].entries()) {
          g.push().t(x + m, 1.46, zF + 0.02);
          const c = q ? '#8a5a34' : '#7a4c2c',
            R = q ? 0.125 : 0.1;
          disc(g, 0.13, '#b9bcb6', { seg: 14, e: -0.5 });
          g.t(0, 0, 0.012);
          disc(g, R, c, { seg: 14, e: -0.4 });
          g.t(0, 0, 0.012);
          disc(g, 0.056, '#d8d4c4', { seg: 9 });
          for (let k = 0; k < 3; k++)
            pas(
              g,
              [Math.cos(k * 2.094 + q + i) * 0.02, Math.sin(k * 2.094 + q + i) * 0.02],
              [Math.cos(k * 2.094 + q + i) * 0.12, Math.sin(k * 2.094 + q + i) * 0.12],
              0.03,
              0.003,
              '#d8d4c4'
            );
          g.t(0, 0, 0.006);
          disc(g, 0.02, '#2a2826', { seg: 6 });
          g.pop();
        }
        // páska dolů ke hlavám a vakuové sloupce
        for (const m of [-1, 1]) {
          pas(g, [x + m * 0.25, 1.44], [x + m * 0.06, 1.18], 0.016, zF + 0.03, '#a06a3e', -0.4);
          ob(g, x + m * 0.17 - 0.05, 1.0, x + m * 0.17 + 0.05, 1.22, zF + 0.012, '#4a5254', -0.8);
        }
        kv(g, x, 1.1, zF, 0.14, 0.1, 0.04, '#b9bcb6', { b: 0.01, e: -0.4 });
        for (let k = 0; k < 4; k++)
          kontr(
            g,
            x - 0.12 + k * 0.08,
            H - 0.11,
            zF + 0.016,
            0.05,
            0.045,
            ['#7affa0', '#ffc04a', '#ff5a3a', '#7ad0ff'][k],
            on && (k + i) % 3 != 1,
            0.45
          );
        // dole dvířka s mřížkou
        kv(g, x, 0.14, zF, w - 0.08, 0.76, 0.016, dk('#c4c2b2', 0.92), { b: 0.01 });
        for (let k = 0; k < 6; k++) kr(g, x, 0.24 + k * 0.055, zF + 0.016, 0.4, 0.024, 0.01, '#2c302e');
        kr(g, x + 0.24, 0.66, zF + 0.014, 0.022, 0.12, 0.02, CHR, { e: LESK });
      } else {
        // panel s poli světýlek a řadou klíčů
        ob(g, -0.26, 1.06, 0.26, H - 0.21, zF + 0.004, '#17191a', -0.4);
        for (let k = 0; k < 7; k++)
          for (let q = 0; q < 10; q++) {
            const sv = on && nz(q * 3.1 + s, k * 2.7) > 0.44;
            kontr(g, -0.225 + q * 0.05, 1.12 + k * 0.077, zF + 0.01, 0.034, 0.044, k == 6 ? '#7affa0' : k == 3 ? '#ff6a3a' : '#ffc870', sv, 0.42);
          }
        // výklopný stolek s klávesnicí a sjetinou
        kv(g, 0, 0.8, zF + 0.1, 0.56, 0.05, 0.24, M, { b: 0.014 });
        for (const m of [-1, 1]) nos(g, [m * 0.22, 0.62, zF], [m * 0.22, 0.79, zF + 0.17], 0.03, 0.03, '#8a8d88', { cap: false });
        for (let k = 0; k < 3; k++)
          for (let q = 0; q < 7; q++) kr(g, -0.15 + q * 0.05, 0.85, zF + 0.09 + k * 0.045, 0.036, 0.018, 0.032, q == 6 ? '#c2342a' : '#e0dcc8');
        kv(g, 0, 0.9, zF, 0.5, 0.12, 0.05, '#8a8d88', { b: 0.012 });
        patch(
          g,
          1,
          9,
          (u, v) => {
            const y = lp(0.95, 0.03, v);
            return [(u - 0.5) * 0.34, v > 0.88 ? 0.02 : y, zF + 0.055 + (v < 0.12 ? v * 1.7 : 0.2) + (v > 0.88 ? 0.07 : 0.012 * Math.sin(v * 9))];
          },
          (p, u, v) => (Math.round(v * 9) % 2 ? C('#d8dcc8') : C('#a9c2a8')),
          { both: true, flat: true }
        );
      }
    }
    kv(g, 0, H, z, 1.94, 0.05, D + 0.02, K, { b: 0.014 });
    // nahoře kabelový žlab a cívky
    kv(g, 0.1, H + 0.05, z - 0.16, 1.3, 0.07, 0.14, '#5a5f5c', { b: 0.012 });
    for (let i = 0; i < 3; i++) {
      g.push().t(-0.62 + i * 0.015, H + 0.055 + i * 0.026, z + 0.08);
      rot(
        g,
        [
          [0.13, 0],
          [0.13, 0.022],
          [0, 0.022]
        ],
        ['#b9bcb6', '#c2342a', '#b9bcb6'][i],
        { seg: 12 }
      );
      g.pop();
    }
    if (o.broken) {
      pipe(
        g,
        crv(
          [
            [-0.75, 1.3, zF + 0.03],
            [-0.6, 0.7, zF + 0.16],
            [-0.8, 0.1, zF + 0.14],
            [-0.4, 0.02, zF + 0.3],
            [-0.7, 0.02, zF + 0.34],
            [-0.2, 0.03, zF + 0.26]
          ],
          18
        ),
        0.012,
        '#a06a3e',
        { seg: 3 }
      );
      debris(g, r, 7, 0.7, 0.1, 0.05, ['#17191a', '#c4c2b2']);
    }
  },
  mapa_stena(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      K = nater('#5f6c66', s, 0.14, 0.3),
      zF = -0.3,
      Y = 1.33,
      Q = 1.1;
    // skříň s ocelovým rámem, tmavé sklo a síť čar
    kv(g, 0, 0.42, zF - 0.1, 2.94, 1.76, 0.16, K, { b: 0.03 });
    vypln(g, 0, zF - 0.1, 2.84, 0.1, 0.6, 2.1);
    for (const x of [-1.2, 1.2]) kv(g, x, 0, zF - 0.1, 0.14, 0.44, 0.2, K, { b: 0.02 });
    for (const [x, y, w, h] of [
      [0, 0.42, 2.96, 0.07],
      [0, 2.11, 2.96, 0.07],
      [-1.44, 0.42, 0.07, 1.76],
      [1.44, 0.42, 0.07, 1.76]
    ])
      kv(g, x, y, zF - 0.01, w, h, 0.09, '#8a9288', { b: 0.018, e: -0.3 });
    const z = zF + 0.0;
    q4(g, [-1.4, 0.49, z], [1.4, 0.49, z], [1.4, 2.11, z], [-1.4, 2.11, z], '#0b1416', '#0b1416', '#18282b', '#122124', -0.15, 0);
    for (let i = 1; i < 10; i++) pas(g, [-1.4 + i * 0.28, 0.49], [-1.4 + i * 0.28, 2.11], 0.007, z + 0.004, '#1f4a48', on ? 0.3 : 0);
    for (let i = 1; i < 6; i++) pas(g, [-1.4, 0.49 + i * 0.27], [1.4, 0.49 + i * 0.27], 0.007, z + 0.004, '#1f4a48', on ? 0.3 : 0);
    // země: tlumená výplň a jasný obrys
    const [k1, e1] = zar('#b8501c', on ? 0.1 : 0, 0.3),
      [k2, e2] = zar('#ffb050', on ? 0.42 : 0, 0.45);
    for (const L of ZEME) {
      const P: V2[] = [];
      for (let i = 0; i < L.length; i += 2) P.push([(L[i] / 100) * Q, Y + (L[i + 1] / 100) * Q * 0.92]);
      g.push().t(0, 0, z + 0.008);
      ext(g, P, 0, on ? (p: V3) => dk(k1, 0.75 + 0.5 * nz(p[0] * 3 + s, p[1] * 3)) : '#3a3026', undefined, { back: false, e: e1, j: 0.04 });
      g.pop();
      for (let i = 0; i < P.length; i++) pas(g, P[i], P[(i + 1) % P.length], 0.017, z + 0.012, on ? k2 : '#6a5a40', e2);
    }
    // města, spojnice z centra, tři místa bijí na poplach
    const M: V2[] = [
        [-0.85, 0.14],
        [-0.83, 0.33],
        [-1.08, 0.13],
        [-0.5, -0.1],
        [-0.12, -0.29],
        [-0.54, -0.65],
        [0.64, 0.06],
        [0.99, -0.45],
        [0.3, -0.39],
        [0.03, 0.18],
        [-1.06, -0.31],
        [-0.61, -0.45],
        [0.96, 0.2],
        [-0.57, 0.47],
        [-0.3, -0.25],
        [-0.92, -0.13],
        [0.95, -0.28]
      ],
      B = M.map(([x, y]) => [x * Q, Y + y * Q * 0.92] as V2),
      [b1, f1] = zar('#a8fff0', 0.6, 0.5),
      [b2, f2] = zar('#ff3a22', 0.75, 0.5);
    for (const i of [1, 3, 5, 7, 9, 12]) {
      const a = B[0],
        c = B[i],
        n = 7,
        L = Math.hypot(c[0] - a[0], c[1] - a[1]),
        f = (t: number): V2 => [lp(a[0], c[0], t), lp(a[1], c[1], t) + L * 0.22 * 4 * t * (1 - t) * 0.6];
      for (let q = 0; q < n; q++) pas(g, f(q / n), f((q + 0.62) / n), 0.013, z + 0.017, on ? dk(b1, 0.7) : '#3a4a48', on ? f1 * 0.6 : 0);
    }
    for (const [i, p] of B.entries()) {
      const pop = i == 4 || i == 11 || i == 6;
      g.push().t(p[0], p[1], z + 0.02);
      disc(g, i ? 0.026 : 0.042, on ? (pop ? b2 : b1) : '#8a8a78', { seg: 7, e: on ? (pop ? f2 : f1) : 0 });
      if (pop && on)
        for (let a = 0; a < 10; a++)
          pas(
            g,
            [Math.cos((a / 10) * TAU) * 0.075, Math.sin((a / 10) * TAU) * 0.075],
            [Math.cos(((a + 1) / 10) * TAU) * 0.075, Math.sin(((a + 1) / 10) * TAU) * 0.075],
            0.014,
            0.001,
            b2,
            f2
          );
      g.pop();
    }
    if (o.broken)
      for (let i = 0; i < 7; i++)
        pas(g, [0.55, 1.2], [0.55 + Math.cos(i * 0.9) * r.f(0.2, 0.5), 1.2 + Math.sin(i * 0.9) * r.f(0.2, 0.45)], 0.01, z + 0.024, '#7a8a88');
    // pult pod mapou s kontrolkami, na boku hodiny
    profil(
      g,
      0,
      2.7,
      [
        [0.22, 0.0],
        [0.22, 0.62],
        [-0.12, 0.76],
        [-0.12, 0.0]
      ],
      K,
      dk('#5f6c66', 0.8)
    );
    vypln(g, 0, 0.05, 2.6, 0.3, 0.2, 0.6);
    svah(g, 0.62, 0.225, 0.76, -0.115, (g, L) => {
      for (let i = 0; i < 18; i++)
        kontr(
          g,
          -1.24 + i * 0.146,
          L * 0.64,
          0.008,
          0.09,
          0.07,
          ['#ffc04a', '#7affa0', '#ff5a3a'][(i * 5 + (r.seed % 3)) % 3],
          on && (i * 7 + r.seed) % 5 < 3,
          0.42
        );
      for (let i = 0; i < 12; i++)
        nos(
          g,
          [-1.15 + i * 0.21, L * 0.28, 0],
          [-1.15 + i * 0.21, L * 0.28 + (i % 3 ? 0.02 : -0.02), 0.05],
          0.022,
          0.022,
          i % 4 == 1 ? '#c2342a' : '#1d1b19'
        );
    });
    for (let i = 0; i < 3; i++) kv(g, -0.9 + i * 0.9, 0.08, 0.222, 0.8, 0.46, 0.012, dk('#77857d', 0.95), { b: 0.01 });
  },
  bedna_munice(g, r, o) {
    const s = r.f(0, 40),
      Z = (p: V3): C3 =>
        mx(
          dk('#5d6b3c', 0.72 + 0.5 * nz(p[0] * 1.6 + s, p[1] * 14, p[2] * 1.6)),
          '#8a7048',
          0.5 * sst(0.62, 0.8, nz(p[0] * 5 + s, p[1] * 5, p[2] * 5))
        ),
      bedna = (w: number, h: number, d: number, vik: boolean) => {
        kv(g, 0, 0, 0, w, h, d, Z, { b: 0.012, top: vik ? Z : '#1d1812' });
        for (const x of [-w * 0.34, w * 0.34]) {
          kr(g, x, 0.0, 0, 0.06, h + (vik ? 0.025 : 0.004), d + 0.03, '#4d5a32');
          for (const m of [0.25, 0.75]) kr(g, x, h * m, d / 2 + 0.015, 0.022, 0.022, 0.008, '#2a2620');
        }
        // černé cejchy na čele a provazová držadla
        g.push().t(0, h * 0.34, d / 2 + 0.004);
        napis(g, '7-62', h * 0.4, '#d8d0b0', { t: 0.018, gap: 1.6 });
        g.pop();
        for (const m of [-1, 1])
          pipe(
            g,
            crv(
              [
                [m * (w / 2), h * 0.72, d * 0.2],
                [m * (w / 2 + 0.035), h * 0.45, d * 0.08],
                [m * (w / 2 + 0.035), h * 0.45, -d * 0.08],
                [m * (w / 2), h * 0.72, -d * 0.2]
              ],
              5
            ),
            0.014,
            '#b09a6a',
            { seg: 4 }
          );
      };
    g.push().t(0, 0, -0.16);
    bedna(0.86, 0.27, 0.5, true);
    g.pop();
    // horní bedna otevřená: řady mosazných nábojů, víko opřené vzadu
    g.push().t(-0.04, 0.275, -0.11).ry(0.08);
    bedna(0.8, 0.25, 0.44, false);
    kr(g, 0, 0.17, 0, 0.74, 0.02, 0.38, '#2a2218');
    if (!o.broken)
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 8; i++) {
          const x = -0.315 + i * 0.09,
            zz = -0.14 + k * 0.093;
          valec(g, [x, 0.18, zz], [x, 0.268, zz], 0.036, '#d8ae52', 6, { e: -0.5 });
          g.push().t(x, 0.268, zz);
          rot(
            g,
            [
              [0.022, 0],
              [0.016, 0.026],
              [0, 0.045]
            ],
            '#7a4426',
            { seg: 5, e: -0.3 }
          );
          g.pop();
        }
    g.push().t(0, 0.24, -0.25).rx(-0.36);
    kv(g, 0, 0, 0, 0.8, 0.24, 0.03, Z, { b: 0.01 });
    g.pop();
    g.pop();
    // plechovka s pásem nábojů a pár kusů na zemi
    g.push().t(0.2, 0, 0.26).ry(-0.2);
    kv(g, 0, 0, 0, 0.34, 0.22, 0.17, nater('#4f5f3a', s, 0.15), { b: 0.02, top: '#1d1812' });
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        x = lp(0.1, -0.24, t),
        y = t < 0.5 ? 0.24 + 0.03 * Math.sin(t * 6) : lp(0.24, 0.03, (t - 0.5) * 2);
      valec(g, [x, y, -0.05], [x, y, 0.045], 0.018, '#c9a04a', 5, { e: -0.5 });
      valec(g, [x, y, 0.045], [x, y, 0.085], 0.014, '#a5583a', 5, { R2: 0.002 });
    }
    g.pop();
    for (let i = 0; i < 6; i++) {
      const x = r.f(-0.42, -0.1),
        zz = r.f(0.2, 0.42),
        a = r() * 6;
      valec(g, [x, 0.015, zz], [x + Math.cos(a) * 0.08, 0.015, zz + Math.sin(a) * 0.08], 0.015, '#c9a04a', 5, { e: -0.5 });
    }
  },
  stojan_zbrani(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7a5a38', s, 0, 0.1),
      z = -0.2;
    // rám: podstavec s lůžky, příčka s výřezy, police, záda
    kv(g, 0, 0, z + 0.06, 1.92, 0.12, 0.6, D, { b: 0.015 });
    for (const x of [-0.93, 0.93]) kv(g, x, 0.1, z, 0.07, 1.3, 0.44, D, { b: 0.012 });
    kv(g, 0, 0.12, z - 0.2, 1.84, 1.26, 0.03, nater('#a3a184', s + 3, 0.1, 0.3), { b: 0.006 });
    kv(g, 0, 0.86, z - 0.06, 1.82, 0.05, 0.16, D, { b: 0.01 });
    kv(g, 0, 1.38, z, 1.96, 0.045, 0.46, D, { b: 0.012 });
    // šest karabin opřených hlavněmi nahoru
    for (let i = 0; i < 6; i++) {
      if (i == 4 || (o.broken && i % 2)) continue;
      const W = fosna('#8f4f26', s + i * 3, 1, 0.35),
        OC2 = '#262928';
      g.push()
        .t(-0.74 + i * 0.295, 0.12, z + 0.16)
        .rx(-0.13)
        .ry(0.5);
      // pažba, krk, předpažbí ze dřeva
      ext(
        g,
        [
          [-0.075, 0],
          [0.065, 0.0],
          [0.04, 0.3],
          [0.03, 0.4],
          [-0.03, 0.4],
          [-0.035, 0.26]
        ],
        0.045,
        W,
        dk('#6f3a1c', 0.9),
        {}
      );
      kr(g, 0, 0.37, -0.022, 0.08, 0.26, 0.05, OC2, { e: LESK });
      kr(g, 0.012, 0.62, -0.022, 0.066, 0.24, 0.052, hx(W([0.1, i, 0])));
      // hlaveň, muška, zásobník do oblouku, rukojeť
      pipe(
        g,
        [
          [-0.008, 0.6, -0.022],
          [-0.008, 1.12, -0.022]
        ],
        0.014,
        OC2,
        { seg: 5, cap: true, e: LESK }
      );
      kr(g, 0.022, 0.6, -0.022, 0.02, 0.34, 0.02, OC2, { e: LESK });
      kr(g, -0.02, 1.05, -0.022, 0.03, 0.045, 0.02, OC2);
      ext(
        g,
        [
          [0.035, 0.47],
          [0.13, 0.42],
          [0.2, 0.45],
          [0.215, 0.5],
          [0.13, 0.49],
          [0.035, 0.545]
        ],
        0.032,
        '#383b3a',
        '#1d1f1e',
        { e: LESK }
      );
      ext(
        g,
        [
          [0.03, 0.39],
          [0.12, 0.33],
          [0.13, 0.37],
          [0.04, 0.435]
        ],
        0.032,
        W,
        '#5f3218'
      );
      // řemen
      patch(g, 1, 5, (u, v) => [-0.05 - 0.05 * Math.sin(v * PI), 0.12 + v * 0.74, -0.022 + (u - 0.5) * 0.03], '#7a6a42', { both: true });
      g.pop();
    }
    // přilby na polici, torna s maskou, bedýnka
    for (const [i, x] of [-0.72, -0.4, -0.06].entries()) {
      g.push()
        .t(x, 1.425, z + 0.02)
        .ry(0.3 * (i - 1))
        .s(1, 1, 1.15);
      if (i == 2) g.t(0, 0.02, 0).rz(0.12);
      rot(
        g,
        [
          [0.155, 0],
          [0.145, 0.02],
          [0.14, 0.09],
          [0.115, 0.16],
          [0.06, 0.2],
          [0, 0.21]
        ],
        p => dk('#6f7d52', (p[1] < 0.03 ? 0.65 : 0.85) + 0.3 * nz(p[0] * 9 + i * 5, p[1] * 9, p[2] * 9)),
        { seg: 13 }
      );
      g.pop();
    }
    polstar(g, 0.32, 1.425, z, 0.28, 0.2, 0.26, '#8a7a4e', { ry: 0.2 });
    kr(g, 0.32, 1.5, z + 0.135, 0.2, 0.09, 0.02, '#6f6240', { ry: 0.2 });
    kv(g, 0.7, 1.425, z, 0.36, 0.17, 0.28, nater('#4f5f3a', s, 0.15), { b: 0.02 });
    kr(g, 0.7, 1.595, z, 0.12, 0.02, 0.03, '#2a2c2b');
    // opasek s pouzdrem na boku, zásobníky dole, řetěz se zámkem
    for (let i = 0; i < 5; i++) kr(g, 0.42 + i * 0.075, 0.12, z + 0.27, 0.05, 0.17, 0.09, dk('#4a4d4b', 0.9 + 0.1 * (i % 2)), { rx: -0.12, e: LESK });
    if (!o.broken) {
      lano(g, [-0.88, 0.74, z + 0.12], [0.88, 0.74, z + 0.12], 0.07, 0.012, '#9a9d98', 12, 3);
      kr(g, 0.86, 0.62, z + 0.14, 0.07, 0.08, 0.04, MOS, { e: LESK });
    } else debris(g, r, 7, 0.8, 0.15, 0.05, ['#c9a04a', '#4a4d4b']);
  },
  raketa_uvnitr(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      R = 0.86,
      Y0 = 1.02,
      Y1 = 2.88,
      TE = nater('#c2c4b4', s, 0.05, 0),
      ZE = nater('#56684a', s + 2, 0.1, 0),
      OC = nater('#5f615c', s + 5, 0.3, 0.4),
      N = 28;
    // betonová šachta: odpalovací stůl na čtyřech nohách, žlab spalin, výstražný kruh na podlaze
    g.push()
      .t(0, 0.006, 0)
      .rx(-PI / 2);
    disc(g, 1.44, p => dk('#4a4640', 0.7 + 0.5 * nz(p[0] * 3 + s, p[1] * 3)), { seg: 28 });
    g.pop();
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * TAU,
        a1 = ((i + 1) / 24) * TAU,
        P = (a: number, q: number): V3 => [Math.cos(a) * q, 0.012, -Math.sin(a) * q];
      q4(g, P(a0, 1.3), P(a0, 1.43), P(a1, 1.43), P(a1, 1.3), i % 2 ? '#c99a26' : '#1d1a16');
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + PI / 4,
        c = Math.cos(a),
        q = Math.sin(a);
      kv(g, c * 1.02, 0, q * 1.02, 0.34, 0.1, 0.34, '#4a4844', { b: 0.03, ry: -a });
      nos(g, [c * 1.02, 0.08, q * 1.02], [c * 0.94, 0.86, q * 0.94], 0.2, 0.2, OC, { n: 3 });
      nos(g, [c * 1.1, 0.12, q * 1.1], [c * 0.62, 0.74, q * 0.62], 0.08, 0.1, OC, { cap: false });
    }
    rot(
      g,
      [
        [0.7, 0.8],
        [1.08, 0.8],
        [1.1, 0.86],
        [1.1, 0.96],
        [0.92, 1.0],
        [0.72, 1.0]
      ],
      p => (Math.hypot(p[0], p[2]) > 1.05 && p[1] < 0.98 && Math.floor((Math.atan2(p[2], p[0]) / TAU) * 36 + 36) % 2 ? C('#c99a26') : OC(p)),
      { seg: 36, flat: true }
    );
    // čtyři trysky a potrubí mezi nimi
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU,
        x = Math.cos(a) * 0.4,
        z = Math.sin(a) * 0.4;
      g.push().t(x, 0, z);
      rot(
        g,
        [
          [0.25, 0.3],
          [0.235, 0.4],
          [0.2, 0.54],
          [0.14, 0.7],
          [0.1, 0.8],
          [0.13, 0.88],
          [0.14, 1.0]
        ],
        p => mx('#7a5a48', '#b9a08a', sst(0.3, 0.75, p[1]) * 0.8 + 0.2 * nz(p[0] * 9 + s, p[1] * 9)),
        { seg: 14, e: -0.5 }
      );
      rot(
        g,
        [
          [0.12, 0.72],
          [0.19, 0.54],
          [0.235, 0.3]
        ],
        '#1a1412',
        { seg: 14 }
      );
      for (const y of [0.42, 0.58]) obruc(g, y, y < 0.5 ? 0.236 : 0.19, 0.012, '#4a3a30', { n: 12, seg: 3 });
      g.pop();
    }
    valec(g, [0, 0.6, 0], [0, 1.0, 0], 0.13, '#8a5a3a', 10, { e: LESK });
    // trup: pláty s nýty, tmavé pásy, dvířka, kabelové žlaby
    const PR: V2[] = [
      [R * 0.95, Y0],
      [R, Y0 + 0.05],
      [R, Y0 + 0.3],
      [R * 1.012, Y0 + 0.31],
      [R * 1.012, Y0 + 0.37],
      [R, Y0 + 0.38],
      [R, Y0 + 0.78],
      [R, Y0 + 1.18],
      [R * 1.012, Y0 + 1.19],
      [R * 1.012, Y0 + 1.25],
      [R, Y0 + 1.26],
      [R, Y1]
    ];
    rot(
      g,
      PR,
      p => {
        const t = p[1] - Y0,
          a = Math.floor((Math.atan2(p[2], p[0]) / TAU) * N + N + 0.01);
        if (t < 0.33) return ZE(p);
        if (t > 1.185 && t < 1.255) return C('#8f2a22');
        if (t > 0.76 && t < 0.8) return dk(TE(p), 0.86);
        return dk(TE(p), a % 4 == 0 ? 0.86 : 1);
      },
      { seg: N, e: -0.3 }
    );
    for (let i = 0; i < N; i++)
      for (const y of [Y0 + 0.34, Y0 + 1.22]) {
        const a = ((i + 0.5) / N) * TAU;
        kr(g, Math.cos(a) * R * 1.016, y - 0.012, Math.sin(a) * R * 1.016, 0.022, 0.024, 0.024, '#9a9c8e', { ry: -a });
      }
    // svislé číslo a poklop s mřížkou na čelní i pravé straně
    for (const [S, txt2] of [
      [0, '07'],
      [1, '07']
    ] as [number, string][]) {
      const kolem = (x: number, y: number, k = 1.014): V3 => {
        const a = PI / 2 - x / R - (S * PI) / 2;
        return [Math.cos(a) * R * k, y, Math.sin(a) * R * k];
      };
      napis(g, txt2, 0.34, '#8f2a22', { t: 0.075, n: 2, f: (x, y) => kolem(x - 0.02, Y0 + 1.36 + y), gap: 1.7 });
      const X = 0.42;
      patch(g, 5, 1, (u, v) => kolem(X + (u - 0.5) * 0.36, Y0 + 0.5 + v * 0.42, 1.02), '#a9ab9a', { flat: true });
      for (let i = 0; i < 4; i++) patch(g, 4, 1, (u, v) => kolem(X + (u - 0.5) * 0.24, Y0 + 0.58 + i * 0.07 + v * 0.03, 1.026), '#2c302c', {});
      patch(g, 6, 1, (u, v) => kolem(-0.36 + (u - 0.5) * 0.5, Y0 + 0.62 + v * 0.13, 1.016), '#c99a26', {});
      for (let i = 0; i < 5; i++)
        q4(
          g,
          kolem(-0.59 + i * 0.1, Y0 + 0.62, 1.02),
          kolem(-0.54 + i * 0.1, Y0 + 0.62, 1.02),
          kolem(-0.51 + i * 0.1, Y0 + 0.75, 1.02),
          kolem(-0.56 + i * 0.1, Y0 + 0.75, 1.02),
          '#1d1a16'
        );
    }
    for (const a of [PI / 4, PI / 4 + PI, (3 * PI) / 4])
      nos(
        g,
        [Math.cos(a) * (R + 0.03), Y0 + 0.05, Math.sin(a) * (R + 0.03)],
        [Math.cos(a) * (R + 0.03), Y1, Math.sin(a) * (R + 0.03)],
        0.13,
        0.07,
        TE,
        { n: 3, up: [Math.cos(a), 0, Math.sin(a)] }
      );
    // vnitřek pro řez: přepážky s žebry, nádrž, potrubí
    for (let y = Y0 + 0.12, i = 0; y < Y1 - 0.02; y += 0.23, i++) {
      rot(
        g,
        [
          [R - 0.01, y],
          [R * 0.72, y]
        ],
        i % 2 ? '#8a7a5a' : '#6f7a6c',
        { seg: 20, flat: true, j: 0.14 }
      );
      rot(
        g,
        [
          [R * 0.72, y - 0.015],
          [0.16, y - 0.015]
        ],
        p => dk('#5d8a8e', 0.6 + 0.5 * nz(p[0] * 5, p[2] * 5 + i)),
        { seg: 16, flat: true, e: -0.4 }
      );
      rot(
        g,
        [
          [0.17, y],
          [0, y + 0.01]
        ],
        '#b8692e',
        { seg: 9 }
      );
      for (let k = 0; k < 6; k++)
        nos(
          g,
          [Math.cos(k * 1.047) * 0.17, y, Math.sin(k * 1.047) * 0.17],
          [Math.cos(k * 1.047) * R * 0.97, y, Math.sin(k * 1.047) * R * 0.97],
          0.035,
          0.03,
          '#a9ab9a',
          { cap: false }
        );
    }
    rot(
      g,
      [
        [R, Y1],
        [0.0, Y1 + 0.005]
      ],
      '#5f6a5c',
      { seg: 20 }
    );
    // plnicí hadice se jinovatkou, sloup s výstražnými majáky, žebřík
    for (const [a, c, y] of [
      [0.35, '#d2d8d6', 1.5],
      [0.62, '#a5382a', 1.36]
    ] as [number, Cl, number][]) {
      const x = Math.cos(a),
        z = Math.sin(a);
      valec(g, [x * R, y, z * R], [x * (R + 0.09), y, z * (R + 0.09)], 0.085, '#8a8d88', 9, { e: LESK });
      pipe(
        g,
        crv(
          [
            [x * (R + 0.08), y, z * (R + 0.08)],
            [x * 1.22, y - 0.1, z * 1.22],
            [x * 1.36, 0.7, z * 1.36],
            [x * 1.38, 0.2, z * 1.38],
            [x * 1.42, 0.05, z * 1.42 + 0.02]
          ],
          9
        ),
        0.05,
        p => mx(dk(c, 0.75 + 0.4 * nz(p[1] * 9, a)), '#e8f0f2', 0.6 * sst(0.6, 0.8, nz(p[1] * 6, a + s))),
        { seg: 7 }
      );
    }
    const [mk, me] = zar('#ff9a2a', 0.7, 0.45);
    for (const [x, z] of [
      [-1.26, 1.26],
      [1.26, 1.26],
      [1.26, -1.26]
    ]) {
      kv(g, x, 0, z, 0.24, 0.05, 0.24, '#3a3836', { b: 0.02 });
      nos(g, [x, 0.04, z], [x, 1.3, z], 0.07, 0.07, '#c99a26', { n: 4 });
      for (let i = 0; i < 4; i++) nos(g, [x, 0.2 + i * 0.3, z], [x, 0.32 + i * 0.3, z], 0.076, 0.076, '#1d1a16', { cap: false });
      g.push().t(x, 1.3, z);
      rot(
        g,
        [
          [0.075, 0],
          [0.08, 0.02],
          [0.066, 0.03]
        ],
        '#3a3836',
        { seg: 8 }
      );
      rot(
        g,
        [
          [0.062, 0.03],
          [0.066, 0.1],
          [0.045, 0.15],
          [0, 0.16]
        ],
        on ? mk : '#6a4a20',
        { seg: 8, e: on ? me : -0.7, j: 0 }
      );
      g.pop();
    }
    for (const [a, b] of [
      [
        [-1.26, 1.26],
        [1.26, 1.26]
      ],
      [
        [1.26, 1.26],
        [1.26, -1.26]
      ]
    ] as [V2, V2][])
      lano(g, [a[0], 0.98, a[1]], [b[0], 0.98, b[1]], 0.16, 0.014, '#c2342a', 8, 3);
    zebrik(g, [-1.0, 0.0, 0.62], [-0.76, 1.9, 0.47], 0.34, 7, '#c99a26', nrm([0.53, 0, 0.85]), 0.04);
    if (o.broken) debris(g, r, 10, 1.1, 1.1, 0.08, ['#c2c4b4', '#5f615c']);
  },
  // ═════════════ kasárna ═════════════
  palanda_voj(g, r, o) {
    const s = r.f(0, 40),
      K = nater('#6f7f78', s, 0.2, 0.3),
      T = (P: V3[], q = 0.022) => pipe(g, P, q, K, { seg: 5 });
    // čtyři stojky, čela z trubek
    for (const z of [-0.92, 0.92]) {
      for (const x of [-0.43, 0.43]) {
        T(
          [
            [x, 0, z],
            [x, 1.68, z]
          ],
          0.026
        );
        kr(g, x, 0, z, 0.07, 0.03, 0.07, '#1d1b19');
        svitidlo(g, x, 1.68, z, 0.032, dk('#6f7f78', 2.6), false);
      }
      for (const y of [0.62, 0.78, 1.4, 1.58])
        T(
          [
            [-0.43, y, z],
            [0.43, y, z]
          ],
          0.016
        );
      for (const x of [-0.2, 0, 0.2])
        for (const y of [0.62, 1.4])
          T(
            [
              [x, y, z],
              [x, y + 0.17, z]
            ],
            0.011
          );
    }
    const lozko = (y: number, dek: Cl, pr: Cl, ust: boolean) => {
      for (const x of [-0.42, 0.42]) nos(g, [x, y, -0.92], [x, y, 0.92], 0.035, 0.05, K, { cap: false });
      kv(
        g,
        0,
        y + 0.02,
        0,
        0.82,
        0.11,
        1.78,
        p => dk('#8f8a74', (0.8 + 0.2 * nz(p[0] * 5, p[2] * 5, s)) * (Math.abs((((p[2] * 7) % 1) + 1) % 1) < 0.3 ? 0.7 : 1)),
        { b: 0.03 }
      );
      // deka se dvěma pruhy, u hlavy prostěradlo a polštář
      const dk2 = (z0: number, z1: number, h: number, c: (v: number) => Cl, w = 0.435) =>
        patch(
          g,
          6,
          8,
          (u, v) => {
            const x = lp(-1, 1, u),
              q = Math.abs(x) > 0.9 ? 1 : 0;
            return [x * w, y + h - (q ? 0.13 + 0.02 * Math.sin(v * 9 + s) : 0) + 0.018 * nz(u * 5 + s, v * 7) * (1 - q), lp(z1, z0, v)];
          },
          (p, u, v) => dk(c(v), 0.84 + 0.3 * nz(p[0] * 6 + s, p[2] * 6)),
          {}
        );
      if (ust) {
        dk2(-0.5, 0.88, 0.14, v => (v > 0.1 && v < 0.24 ? pr : dek));
        dk2(-0.62, -0.42, 0.15, () => '#d2cfc0');
      } else {
        kv(g, 0, y + 0.13, 0.62, 0.62, 0.12, 0.36, p => (Math.abs(p[2]) < 0.05 ? C(pr) : dk(dek, 0.9 + 0.2 * nz(p[0] * 7, p[2] * 7))), { b: 0.04 });
      }
      polstar(g, 0, y + 0.13, -0.72, 0.6, 0.12, 0.3, p => dk('#d2cfc0', 0.84 + 0.25 * nz(p[0] * 7 + s, p[2] * 7)), { ry: 0.05 });
    };
    lozko(0.4, '#64727a', '#c9c4a8', true);
    lozko(1.2, '#64727a', '#c9c4a8', !o.broken);
    // žebřík na čele, ručník, kožená brašna
    for (const x of [0.12, 0.38])
      T(
        [
          [x, 0.44, 0.955],
          [x, 1.42, 0.955]
        ],
        0.014
      );
    for (const y of [0.62, 0.86, 1.1])
      T(
        [
          [0.12, y, 0.955],
          [0.38, y, 0.955]
        ],
        0.013
      );
    patch(
      g,
      4,
      6,
      (u, v) => [
        -0.34 + u * 0.3,
        v < 0.5 ? 1.12 + v * 0.96 : 1.6 - (v - 0.5) * 0.7,
        0.92 + (v < 0.45 ? 0.028 : v > 0.55 ? -0.028 : 0) + 0.008 * Math.sin(u * 12)
      ],
      (p, u, v) => (v > 0.06 && v < 0.14 ? C('#a5382a') : dk('#d2cfc0', 0.9 + 0.15 * Math.sin(u * 12))),
      { both: true }
    );
    // pod postelí kufřík a boty srovnané do řady
    kv(g, 0.02, 0, -0.4, 0.6, 0.24, 0.44, fosna('#5f6b48', s, 0, 0), { b: 0.015 });
    for (const m of [-0.18, 0.2]) kr(g, 0.02 + m, 0.1, -0.175, 0.05, 0.07, 0.016, MOS);
    for (const m of [0, 1])
      for (const q of [0, 1]) {
        const x = -0.22 + m * 0.34 + q * 0.12;
        kv(g, x, 0, 0.62, 0.085, 0.07, 0.25, '#241d18', { b: 0.02, e: -0.4 });
        valec(g, [x, 0.05, 0.54], [x, 0.3, 0.53], 0.05, '#2b231d', 8, { e: -0.3 });
        g.push()
          .t(x, 0.302, 0.53)
          .rx(-PI / 2);
        disc(g, 0.04, '#0f0c0a', { seg: 7 });
        g.pop();
      }
  },
  stul_dlouhy(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#8f6d46', s, 0, 0.22),
      N = nater('#4f6a6a', s, 0.18, 0.3);
    // stůl na třech kozách, dvě lavice
    for (const x of [-1.2, 0, 1.2]) {
      nos(g, [x, 0, -0.22], [x, 0.7, -0.14], 0.07, 0.07, N, { cap: false });
      nos(g, [x, 0, 0.22], [x, 0.7, 0.14], 0.07, 0.07, N, { cap: false });
      nos(g, [x, 0.26, -0.2], [x, 0.26, 0.2], 0.05, 0.06, N, { cap: false });
      kr(g, x, 0.66, 0, 0.08, 0.05, 0.5, '#3f5656');
    }
    nos(g, [-1.2, 0.3, 0], [1.2, 0.3, 0], 0.05, 0.07, N, { cap: false });
    for (let i = 0; i < 3; i++) kv(g, 0, 0.71, -0.18 + i * 0.18, 2.92, 0.045, 0.172, p => D([p[0] + i * 5, p[1], p[2]]), { b: 0.01 });
    for (const m of [-1, 1]) {
      if (o.broken && m > 0) {
        kv(g, 0.1, 0.0, 0.42, 2.5, 0.14, 0.035, D, { b: 0.008, ry: 0.02 });
        continue;
      }
      kv(g, 0, 0.4, m * 0.4, 2.86, 0.04, 0.17, p => D([p[0] + m * 9, p[1], p[2]]), { b: 0.01 });
      for (const x of [-1.15, 0, 1.15]) (kr(g, x, 0, m * 0.4, 0.05, 0.4, 0.15, '#4f6a6a'), kr(g, x, 0, m * 0.4, 0.09, 0.03, 0.18, '#3a4a4a'));
    }
    // hliníkové misky s kaší, lžíce, hrnky
    const AL = '#c4c8c4';
    for (let i = 0; i < 6; i++) {
      const x = -1.18 + i * 0.47 + r.f(-0.04, 0.04),
        z = i % 2 ? 0.14 : -0.13,
        pre = o.broken && i % 3 == 0;
      g.push().t(x, 0.757, z);
      if (pre) g.t(0, 0.05, 0).rz(2.4);
      rot(
        g,
        [
          [0.055, 0],
          [0.1, 0.035],
          [0.115, 0.05],
          [0.1, 0.045],
          [0.085, 0.03]
        ],
        AL,
        { seg: 11, e: -0.4 }
      );
      if (!pre)
        rot(
          g,
          [
            [0.09, 0.034],
            [0.03, 0.045],
            [0, 0.047]
          ],
          ['#c9b06a', '#8a4a2a', '#c9b06a'][i % 3],
          { seg: 9 }
        );
      g.pop();
      nos(g, [x + 0.14, 0.764, z - 0.06], [x + 0.145, 0.764, z + 0.08], 0.018, 0.008, '#d8dcd8', { e: -0.6 });
      if (i % 2 == 0) {
        g.push().t(x + 0.2, 0.757, z + 0.1);
        rot(
          g,
          [
            [0.034, 0],
            [0.038, 0.08],
            [0.032, 0.08],
            [0.03, 0.055],
            [0, 0.055]
          ],
          p => (p[1] < 0.07 && Math.hypot(p[0], p[2]) < 0.031 ? C('#5a2f18') : C('#4a6f94')),
          { seg: 8 }
        );
        g.pop();
      }
    }
    // velký hrnec s naběračkou, bochník krájený na prkně, konvice, solnička
    g.push().t(0.06, 0.757, 0);
    rot(
      g,
      [
        [0.125, 0],
        [0.135, 0.02],
        [0.135, 0.15],
        [0.145, 0.158],
        [0.125, 0.158],
        [0.122, 0.12],
        [0, 0.125]
      ],
      p => (p[1] > 0.115 && Math.hypot(p[0], p[2]) < 0.12 ? C('#a5481f') : p[1] > 0.14 ? C('#1d1b19') : C('#3f7a62')),
      { seg: 13, e: -0.35 }
    );
    nos(g, [-0.02, 0.13, 0.02], [-0.16, 0.14, 0.13], 0.014, 0.014, AL);
    for (const m of [-1, 1]) kr(g, m * 0.15, 0.1, 0, 0.04, 0.025, 0.07, '#1d1b19');
    g.pop();
    kr(g, -0.72, 0.757, 0.02, 0.34, 0.018, 0.2, '#b08a58', { ry: 0.12 });
    polstar(g, -0.77, 0.775, 0.02, 0.2, 0.095, 0.13, p => mx('#6a3a1c', '#a5682f', sst(0.03, 0.09, p[1])), { ry: 0.12, r: 0.045 });
    for (let i = 0; i < 3; i++) kv(g, -0.63 + i * 0.035, 0.775, 0.03 + i * 0.008, 0.018, 0.085, 0.12, '#b98a54', { b: 0.006, ry: 0.12, rz: -0.35 });
    g.push().t(1.02, 0.757, 0.02);
    rot(
      g,
      [
        [0.085, 0],
        [0.1, 0.04],
        [0.085, 0.11],
        [0.05, 0.135],
        [0.045, 0.145],
        [0, 0.15]
      ],
      '#d2cebc',
      { seg: 11, e: -0.4 }
    );
    pipe(
      g,
      crv(
        [
          [0.08, 0.05, 0],
          [0.14, 0.09, 0],
          [0.155, 0.13, 0]
        ],
        4
      ),
      [0.022, 0.018, 0.012],
      '#d2cebc',
      { seg: 5 }
    );
    pipe(
      g,
      arc(0, 0.13, 0.075, 0.2, PI - 0.2, 6).map(([x, y]) => [x, y, 0] as V3),
      0.008,
      '#1d1b19',
      { seg: 4 }
    );
    svitidlo(g, 0, 0.16, 0, 0.016, dk('#a5382a', 2.8), false);
    g.pop();
  },
  kotel_kuchyn(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      Z = nater('#6f8f7f', s, 0.14, 0.4),
      N = '#c4c8c2',
      [ko, eo] = zar('#ff7a2a', 0.45, 0.42);
    // ohřívací plášť s obručemi na soklu s topeništěm
    kv(g, 0, 0, -0.01, 0.9, 0.34, 0.86, nater('#4a4f4a', s + 3, 0.22, 0.3), { b: 0.04 });
    g.push().t(0, 0.34, 0.03);
    rot(
      g,
      [
        [0.4, 0],
        [0.43, 0.03],
        [0.43, 0.1],
        [0.415, 0.12],
        [0.415, 0.36],
        [0.43, 0.38],
        [0.43, 0.44],
        [0.44, 0.47],
        [0.4, 0.485]
      ],
      Z,
      { seg: 20 }
    );
    // nerezový kotel, uvnitř hustý boršč, okraj
    rot(
      g,
      [
        [0.4, 0.485],
        [0.4, 0.51],
        [0.36, 0.51],
        [0.345, 0.4]
      ],
      N,
      { seg: 20, e: -0.5 }
    );
    if (o.broken)
      rot(
        g,
        [
          [0.35, 0.42],
          [0.3, 0.3],
          [0, 0.28]
        ],
        p => dk('#2a1c14', 0.6 + 0.9 * nz(p[0] * 11 + s, p[2] * 11)),
        { seg: 20 }
      );
    else
      rot(
        g,
        [
          [0.35, 0.42],
          [0.2, 0.428],
          [0, 0.43]
        ],
        p => mx('#9a3a1c', '#d8803a', 0.7 * sst(0.45, 0.75, nz(p[0] * 14 + s, p[2] * 14))),
        { seg: 20, e: -0.7 }
      );
    if (!o.broken)
      for (const [x, z, c] of [
        [0.12, 0.1, '#d8c070'],
        [-0.14, 0.05, '#7f9a4a'],
        [0.02, -0.14, '#d8c070'],
        [-0.05, 0.18, '#c9803a'],
        [0.2, -0.05, '#7f9a4a']
      ] as [number, number, Cl][])
        kr(g, x, 0.42, z, 0.055, 0.022, 0.045, c, { ry: x * 9 });
    // naběračka, odklopené víko na čepu
    if (!o.broken) nos(g, [0.1, 0.44, 0.02], [0.33, 0.8, 0.12], 0.02, 0.02, N, { e: LESK });
    if (o.broken) g.push().t(-0.05, 0.545, -0.06).rz(0.17).rx(-0.1);
    else g.push().t(0, 0.6, -0.445).rx(-1.42);
    rot(
      g,
      [
        [0.36, 0],
        [0.365, 0.02],
        [0.28, 0.045],
        [0.08, 0.06],
        [0, 0.06]
      ],
      N,
      { seg: 18, e: -0.5 }
    );
    rot(
      g,
      [
        [0.355, 0.004],
        [0, 0.01]
      ],
      '#a9ada6',
      { seg: 14, flip: true }
    );
    g.pop();
    for (const m of [-1, 1]) kr(g, m * 0.14, 0.42, -0.42, 0.05, 0.12, 0.05, '#5f625d');
    g.pop();
    // dvířka s ohněm za mřížkou, popelník
    kv(g, -0.12, 0.09, 0.42, 0.42, 0.21, 0.03, '#2d2f2d', { b: 0.012 });
    ob(g, -0.27, 0.125, 0.03, 0.265, 0.454, on ? ko : '#120f0d', on ? eo : 0);
    if (on) ob(g, -0.2, 0.125, -0.04, 0.2, 0.456, dk('#ffc050', 0.45), 1.2);
    for (let i = 0; i < 4; i++) kr(g, -0.225 + i * 0.07, 0.12, 0.458, 0.022, 0.15, 0.01, '#1d1b19');
    kv(g, 0.29, 0.09, 0.42, 0.2, 0.13, 0.03, '#2d2f2d', { b: 0.01 });
    // výpustný kohout nad kbelíkem, teploměr, pojistný ventil
    valec(g, [0.18, 0.5, 0.36], [0.18, 0.5, 0.46], 0.035, MOS, 8, { e: LESK });
    valec(g, [0.18, 0.5, 0.45], [0.18, 0.42, 0.46], 0.025, MOS, 7, { e: LESK });
    nos(g, [0.18, 0.53, 0.43], [0.27, 0.58, 0.43], 0.02, 0.016, '#a5281f');
    merak(g, -0.17, 0.6, 0.45, 0.075, on ? 0.8 : -1.8, { seg: 11 });
    pipe(
      g,
      [
        [0.41, 0.62, -0.1],
        [0.445, 0.62, -0.1],
        [0.445, 0.94, -0.1]
      ],
      0.02,
      MOS,
      { seg: 5, e: LESK }
    );
    g.push()
      .t(0.445, 0.95, -0.1)
      .rx(-PI / 2);
    ventil(g, 0.048, '#a5281f', 3);
    g.pop();
  },
  // ═════════════ hotel, lázně ═════════════
  recepce(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      D = fosna('#7a4526', s, 1, 0.32),
      DS = fosna('#9a6434', s + 4, 1, 0.3),
      MR = (p: V3): C3 =>
        mx(
          dk('#46564e', 0.85 + 0.3 * nz(p[0] * 5 + s, p[2] * 5)),
          '#c2ccb8',
          0.6 * sst(0.045, 0, Math.abs(nz2(p[0] * 2.4 + s, p[1] * 3, p[2] * 4) - 0.5))
        );
    // zadní stěna s přihrádkami: klíče na háčcích, dopisy
    kv(g, 0, 0, -0.44, 2.9, 1.84, 0.07, D, { b: 0.01 });
    kv(g, 0, 1.83, -0.42, 2.98, 0.06, 0.14, DS, { b: 0.015 });
    kv(g, 0, 0.0, -0.42, 2.96, 0.12, 0.12, '#3a2216', { b: 0.012 });
    vod(g, -1.42, -0.47, 1.42, -0.41, 1.7, '#2b1a10');
    const nx = 13,
      ny = 4,
      W = 0.2,
      X0 = -1.3,
      Yp = 0.98;
    ob(g, X0 - 0.02, Yp, X0 + nx * W + 0.02, Yp + ny * W + 0.02, -0.402, '#e0c690', on ? 0.05 : 0, 0.8);
    for (let i = 0; i <= nx; i++) kr(g, X0 + i * W, Yp, -0.375, 0.016, ny * W + 0.02, 0.06, '#8a5a30');
    for (let k = 0; k <= ny; k++) kr(g, 0, Yp + k * W, -0.375, nx * W + 0.03, 0.016, 0.06, '#8a5a30');
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++) {
        const x = X0 + (i + 0.5) * W,
          y = Yp + k * W,
          q = nz(i * 3.7 + s, k * 5.1);
        if (o.broken && q > 0.35) continue;
        if (q < 0.7) {
          // klíč s mosaznou hruškou a červeným střapcem
          ob(g, x - 0.006, y + 0.115, x + 0.006, y + 0.165, -0.365, '#d8dad4');
          g.push().t(x, y + 0.045, -0.355);
          rot(
            g,
            [
              [0.0, 0],
              [0.034, 0.026],
              [0.01, 0.078]
            ],
            '#e0b04a',
            { seg: 4, e: -0.5 }
          );
          g.pop();
          ob(g, x - 0.012, y + 0.018, x + 0.012, y + 0.05, -0.345, '#b3281f');
        } else kr(g, x + 0.01, y + 0.02, -0.38, 0.1, 0.13, 0.02, q > 0.8 ? '#d8d0b4' : '#a9b8c2', { rz: 0.16 });
      }
    // hodiny uprostřed nad přihrádkami nesahají přes okraj, cedule „míst není“
    kv(g, 0.92, 0.6, -0.395, 0.72, 0.22, 0.02, '#2a4a6a', { b: 0.008 });
    // pult: kazetové čelo, mramorová deska, mosazná lišta u nohou
    kv(g, 0, 0, 0.2, 2.92, 1.0, 0.36, D, { b: 0.015 });
    vypln(g, 0, 0.2, 2.86, 0.3, 0.3, 0.98);
    for (let i = 0; i < 5; i++) {
      const x = -1.16 + i * 0.58;
      kv(g, x, 0.18, 0.38, 0.5, 0.7, 0.02, DS, { b: 0.02 });
      ob(g, x - 0.17, 0.27, x + 0.17, 0.79, 0.404, '#5f341c', 0, 0.75);
      g.push().t(x, 0.53, 0.407);
      ext(
        g,
        [
          [0, -0.15],
          [0.085, 0],
          [0, 0.15],
          [-0.085, 0]
        ],
        0,
        '#a8743e',
        undefined,
        { back: false }
      );
      g.pop();
    }
    kv(g, 0, 1.0, 0.2, 3.0, 0.05, 0.5, MR, { b: 0.014, e: -0.5 });
    nos(g, [-1.44, 0.12, 0.44], [1.44, 0.12, 0.44], 0.03, 0.03, MOS, { e: LESK });
    kr(g, 0, 0, 0.21, 2.94, 0.1, 0.37, '#2b1a10');
    // stolní lampa, zvonek, kniha hostů, telefon, cedulka
    const y = 1.052;
    g.push().t(-1.18, y, 0.12);
    rot(
      g,
      [
        [0.075, 0],
        [0.07, 0.02],
        [0.02, 0.035],
        [0.028, 0.1],
        [0.016, 0.2],
        [0.02, 0.24]
      ],
      MOS,
      { seg: 9, e: LESK }
    );
    {
      const [k, e] = zar('#ffc878', 0.42, 0.45);
      rot(
        g,
        [
          [0.165, 0.2],
          [0.09, 0.4],
          [0.085, 0.4]
        ],
        p => (on ? dk(k, 0.75 + 0.5 * sst(0.4, 0.22, p[1])) : dk('#c9a86a', 0.9)),
        { seg: 12, e: on ? e : 0, both: true }
      );
      for (let i = 0; i < 12; i++) kr(g, Math.cos((i / 12) * TAU) * 0.163, 0.175, Math.sin((i / 12) * TAU) * 0.163, 0.014, 0.032, 0.014, '#a5382a');
    }
    g.pop();
    g.push().t(-0.72, y, 0.24);
    rot(
      g,
      [
        [0.07, 0],
        [0.072, 0.012],
        [0.06, 0.02]
      ],
      '#2a1a12',
      { seg: 11 }
    );
    rot(
      g,
      [
        [0.058, 0.02],
        [0.052, 0.045],
        [0.03, 0.062],
        [0, 0.066]
      ],
      '#e0b04a',
      { seg: 11, e: -0.6 }
    );
    kr(g, 0, 0.066, 0, 0.018, 0.02, 0.018, '#d8dad4');
    g.pop();
    g.push().t(-0.18, y, 0.22).ry(0.08);
    vod(g, -0.27, -0.16, 0.27, 0.16, 0.008, '#6a2a20');
    for (const m of [-1, 1]) {
      q4(
        g,
        [m < 0 ? -0.25 : 0, m < 0 ? 0.016 : 0.032, 0.145],
        [m < 0 ? 0 : 0.25, m < 0 ? 0.032 : 0.016, 0.145],
        [m < 0 ? 0 : 0.25, m < 0 ? 0.032 : 0.016, -0.145],
        [m < 0 ? -0.25 : 0, m < 0 ? 0.016 : 0.032, -0.145],
        '#ded6bc'
      );
      for (let i = 0; i < 5; i++)
        vod(g, m * 0.125 - 0.09, -0.11 + i * 0.05, m * 0.125 + 0.09 - 0.03 * ((i + 1) % 3), -0.1 + i * 0.05, 0.033, '#5a6488');
    }
    nos(g, [0.06, 0.05, -0.02], [0.2, 0.04, 0.08], 0.014, 0.014, '#1d1b19');
    g.pop();
    g.push().t(0.46, y, 0.1).ry(-0.2);
    kv(g, 0, 0, 0, 0.2, 0.09, 0.19, '#8f2a20', { b: 0.03, e: -0.6 });
    nos(g, [-0.13, 0.13, -0.02], [0.13, 0.13, -0.02], 0.045, 0.04, '#8f2a20', { e: -0.6 });
    for (const m of [-1, 1]) kr(g, m * 0.115, 0.095, -0.02, 0.06, 0.045, 0.065, '#8f2a20');
    g.push()
      .t(0, 0.094, 0.05)
      .rx(-PI / 2 + 0.5);
    disc(g, 0.052, '#e0dcc8', { seg: 9 });
    g.t(0, 0, 0.004);
    disc(g, 0.024, '#2a1a12', { seg: 7 });
    g.pop();
    g.pop();
    g.push().t(1.08, y, 0.26).ry(-0.12).rx(-0.18);
    kv(g, 0, 0, 0, 0.56, 0.19, 0.025, '#e0d8bc', { b: 0.008 });
    g.push().t(0, 0.05, 0.029);
    napis(g, 'МЕСТ НЕТ', 0.095, '#a5281f', { t: 0.022, gap: 1.5 });
    g.pop();
    g.pop();
  },
  bazen(g, r, o) {
    const s = r.f(0, 40),
      W = 4,
      Dd = 3,
      H = 0.56,
      B = 0.36,
      w = W - 2 * B,
      d = Dd - 2 * B,
      yD = 0.05,
      T1 = ['#3f9a9a', '#4aa8a6', '#368c90', '#58b4ae'],
      kach = (i: number, k: number, f: number): Cl | null => {
        const n = nz(i * 2.3 + f * 7 + s, k * 2.9);
        if (n < 0.17) return '#7a7468'; // odpadlá kachlička, holá malta
        return dk(T1[Math.floor(nz(i * 5.1 + f, k * 7.3 + s) * 3.99)], 0.85 + 0.3 * n);
      };
    // vnější stěna obložená bílými pásky s modrou linkou
    for (let S = 0; S < 4; S++)
      strana(g, W - 0.02, Dd - 0.02, S, g => {
        const L = (S % 2 ? Dd : W) - 0.02,
          n = Math.round(L / 0.25);
        tiles(
          g,
          n,
          3,
          (u, v) => [(u - 0.5) * L, v * H, 0],
          (i, k) => (k == 1 ? '#2f6f86' : dk('#c2c4b4', 0.82 + 0.26 * nz(i * 3 + S * 9, k * 3 + s))),
          { j: 0.05 }
        );
      });
    // široký okraj z bílých dlaždic a tyrkysový lem s přelivem
    const ok = (x0: number, z0: number, x1: number, z1: number, nx: number, nz2_: number) =>
      tiles(
        g,
        nx,
        nz2_,
        (u, v) => [lp(x0, x1, u), H, lp(z1, z0, v)],
        (i, k) => dk((i + k) % 2 ? '#cfd0c0' : '#bfc2b4', 0.86 + 0.24 * nz(i * 2.1 + x0 * 3 + s, k * 2.1 + z0 * 3)),
        { j: 0.05 }
      );
    ok(-W / 2 + 0.01, Dd / 2 - B, W / 2 - 0.01, Dd / 2 - 0.01, 16, 2);
    ok(-W / 2 + 0.01, -Dd / 2 + 0.01, W / 2 - 0.01, -Dd / 2 + B, 16, 2);
    ok(-W / 2 + 0.01, -Dd / 2 + B, -W / 2 + B, Dd / 2 - B, 2, 9);
    ok(W / 2 - B, -Dd / 2 + B, W / 2 - 0.01, Dd / 2 - B, 2, 9);
    for (const [a, b] of [
      [
        [-w / 2, d / 2],
        [w / 2, d / 2]
      ],
      [
        [-w / 2, -d / 2],
        [w / 2, -d / 2]
      ],
      [
        [-w / 2, -d / 2],
        [-w / 2, d / 2]
      ],
      [
        [w / 2, -d / 2],
        [w / 2, d / 2]
      ]
    ] as [V2, V2][])
      nos(g, [a[0], H + 0.012, a[1]], [b[0], H + 0.012, b[1]], 0.09, 0.05, '#2f7f8a', { n: 4, e: -0.4 });
    // vnitřní stěny a dno: tyrkysové kachlíky, dráhy tmavší
    for (let S = 0; S < 4; S++) {
      const L = S % 2 ? d : w,
        N = (S % 2 ? w : d) / 2;
      g.push().ry((S * PI) / 2);
      tiles(
        g,
        Math.round(L / 0.2),
        3,
        (u, v) => [(u - 0.5) * L, lp(yD, H, v), -N],
        (i, k) => (k == 2 ? dk('#24566a', 0.9 + 0.2 * nz(i, S)) : kach(i, k, S)),
        { j: 0.06 }
      );
      g.pop();
    }
    const nx = 16,
      nk = 11;
    tiles(
      g,
      nx,
      nk,
      (u, v) => [(u - 0.5) * w, yD, (0.5 - v) * d],
      (i, k) => (i == 5 || i == 10 ? dk('#1f4f66', 0.9 + 0.2 * nz(i, k)) : kach(i, k, 11)),
      { j: 0.06 }
    );
    // napuštěný má teplou hladinu, prázdný led na dně: bledé kry s prasklinami, sníh v rohu
    const voda = !!o.on && !o.broken;
    if (voda)
      patch(
        g,
        18,
        12,
        (u, v) => [(u - 0.5) * w, 0.41 + 0.008 * Math.sin(u * 23 + v * 7) + 0.007 * Math.sin(v * 19 - u * 5), (0.5 - v) * d],
        (p, u, v) => {
          const q = nz(p[0] * 2.6 + s, p[2] * 2.6);
          return mx(mx('#2f8f95', '#1d6470', Math.min(1, 1.5 * Math.abs(u - 0.5) + v * 0.3)), '#a8e0dc', q > 0.66 ? (q - 0.66) * 2 : 0);
        },
        { e: -0.8 }
      );
    for (const [x, z, a, b] of voda
      ? []
      : [
          [-0.72, 0.3, 0.72, 0.42],
          [0.72, -0.4, 0.5, 0.36],
          [0.62, 0.62, 0.34, 0.24]
        ]) {
      const n = 14,
        P = (q: number, k: number, y: number): V3 => {
          const u = (q / n) * TAU,
            R = 0.78 + 0.4 * nz(q * 1.3 + x * 9, s);
          return [x + Math.cos(u) * a * k * R, y, z - Math.sin(u) * b * k * R];
        };
      for (let i = 0; i < n; i++) {
        const c = (k: number): C3 => mx('#6fa9b8', '#cfe2e6', k * 0.75 + 0.25 * nz(i * 2, k * 5));
        t3(g, [x, yD + 0.05, z], P(i, 0.6, yD + 0.05), P((i + 1) % n, 0.6, yD + 0.05), c(0.2), c(0.5), c(0.5), -0.9);
        q4(
          g,
          P(i, 0.6, yD + 0.05),
          P(i, 1, yD + 0.045),
          P((i + 1) % n, 1, yD + 0.045),
          P((i + 1) % n, 0.6, yD + 0.05),
          c(0.5),
          c(1),
          c(1),
          c(0.5),
          -0.9
        );
        q4(g, P(i, 1, yD + 0.045), P(i, 1.03, yD), P((i + 1) % n, 1.03, yD), P((i + 1) % n, 1, yD + 0.045), '#8fb4c2');
      }
      for (let i = 0; i < 5; i++) {
        const u = i * 1.3 + x;
        ln(g, [x, yD + 0.056, z], [x + Math.cos(u) * a * 0.8, yD + 0.056, z + Math.sin(u) * b * 0.8], 0.018, [0, 1, 0], '#5f8a9a');
      }
    }
    // nerezové schůdky, startovní blok, záchranný kruh, zapomenutá bota
    for (const z of [-0.62, -0.22])
      pipe(
        g,
        crv(
          [
            [w / 2 + 0.24, H, z],
            [w / 2 + 0.2, H + 0.0, z],
            [w / 2 + 0.1, H + 0.02, z],
            [w / 2 - 0.06, H - 0.05, z],
            [w / 2 - 0.08, 0.1, z]
          ],
          8
        ),
        0.024,
        CHR,
        { seg: 6, e: LESK }
      );
    for (const y of [0.16, 0.32, 0.46]) nos(g, [w / 2 - 0.08, y, -0.62], [w / 2 - 0.08, y, -0.22], 0.07, 0.025, CHR, { e: LESK });
    g.push()
      .t(-W / 2 + 0.3, H + 0.03, 0.75)
      .ry(0.4);
    pipe(
      g,
      Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * TAU) * 0.2, 0.015, Math.sin((i / 16) * TAU) * 0.2] as V3),
      0.045,
      (p, u) => (Math.floor(u * 8) % 2 ? C('#c2342a') : C('#d8d4c4')),
      { seg: 6 }
    );
    g.pop();
    // prasklina přes dno a kus odpadlého obkladu
    for (const [a, b] of [
      [
        [-1.5, 0.95],
        [-1.1, 0.55]
      ],
      [
        [-1.1, 0.55],
        [-1.2, 0.2]
      ],
      [
        [-1.2, 0.2],
        [-0.9, -0.3]
      ],
      [
        [-0.9, -0.3],
        [-1.0, -0.9]
      ]
    ] as [V2, V2][])
      ln(g, [a[0], yD + 0.004, a[1]], [b[0], yD + 0.004, b[1]], 0.03, [0, 1, 0], '#14201f');
    if (o.broken) {
      g.push().t(-0.85, yD, -0.45);
      debris(g, r, 20, 0.62, 0.52, 0.2, ['#8a857a', '#a09a8c', '#6a655c', '#3f9a9a'], 0);
      for (const [x, z, a] of [
        [0.1, 0.05, 0.6],
        [-0.3, 0.2, -0.5]
      ])
        kv(g, x, 0.1, z, 0.62, 0.09, 0.34, '#9a9486', { b: 0.012, ry: a, rz: 0.24 });
      for (let i = 0; i < 3; i++) nos(g, [0.1 + i * 0.09, 0.14, -0.1], [0.34 + i * 0.1, 0.42 + i * 0.03, -0.16 + i * 0.1], 0.016, 0.016, '#6a3f26');
      g.pop();
    }
    for (let i = 0; i < 12; i++)
      kr(g, r.f(-w / 2 + 0.15, w / 2 - 0.15), yD, r.f(-d / 2 + 0.12, d / 2 - 0.12), 0.09, 0.018, 0.09, r.pick(T1), { ry: r() * 6 });
  },
  kulecnik(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#6b3216', s, 0, 0.4),
      DV = fosna('#5a2a12', s + 2, 1, 0.4),
      W = 2.8,
      d = 1.62,
      Y = 0.78;
    // šest soustružených nohou, skříň s lištou
    for (const x of [-1.16, 0, 1.16])
      for (const z of [-0.6, 0.6]) {
        g.push().t(x, 0, z);
        rot(
          g,
          [
            [0.075, 0],
            [0.085, 0.05],
            [0.055, 0.09],
            [0.085, 0.2],
            [0.1, 0.32],
            [0.07, 0.42],
            [0.095, 0.46],
            [0.095, 0.56]
          ],
          DV,
          { seg: 9 }
        );
        g.pop();
      }
    kv(g, 0, 0.52, 0, W - 0.2, 0.2, d - 0.2, D, { b: 0.025 });
    kv(g, 0, 0.7, 0, W, 0.06, d, D, { b: 0.02 });
    // zelené sukno, mantinely a dřevěný rám s bílými značkami
    const SU = (p: V3): C3 =>
      mx(dk('#2f8a56', 0.84 + 0.28 * nz(p[0] * 2 + s, p[2] * 2)), '#8fae7a', 0.4 * sst(0.7, 0.85, nz(p[0] * 5 + s, p[2] * 5, 3)));
    pn(
      g,
      [-W / 2 + 0.18, Y, d / 2 - 0.18],
      [W / 2 - 0.18, Y, d / 2 - 0.18],
      [W / 2 - 0.18, Y, -d / 2 + 0.18],
      [-W / 2 + 0.18, Y, -d / 2 + 0.18],
      12,
      7,
      SU
    );
    const mant = (a: V3, b: V3, n: V3) => {
      // prkno rámu a k němu šikmá gumová hrana pod suknem
      nos(g, a, b, 0.13, 0.09, D, { n: 4 });
      const u = add([0, 0, 0], n, 0.065),
        v = add([0, 0, 0], n, 0.12);
      const P = (p: V3, q: V3, y: number): V3 => [p[0] + q[0], y, p[2] + q[2]];
      q4(g, P(a, u, Y + 0.085), P(b, u, Y + 0.085), P(b, v, Y + 0.055), P(a, v, Y + 0.055), '#3a9a62');
      q4(g, P(a, v, Y + 0.055), P(b, v, Y + 0.055), P(b, v, Y), P(a, v, Y), '#1f5f3c');
      q4(g, P(b, u, Y + 0.085), P(a, u, Y + 0.085), P(a, v, Y + 0.055), P(b, v, Y + 0.055), '#3a9a62');
      q4(g, P(b, v, Y + 0.055), P(a, v, Y + 0.055), P(a, v, Y), P(b, v, Y), '#1f5f3c');
    };
    const xm = W / 2 - 0.065,
      zm = d / 2 - 0.065,
      yr = Y + 0.05;
    for (const m of [-1, 1]) {
      for (const [a, b] of [
        [-xm + 0.12, -0.09],
        [0.09, xm - 0.12]
      ])
        mant([a, yr, m * zm], [b, yr, m * zm], [0, 0, -m]);
      mant([m * xm, yr, -zm + 0.12], [m * xm, yr, zm - 0.12], [-m, 0, 0]);
      for (let i = 0; i < 6; i++) vod(g, -1.05 + i * 0.42 - 0.012, m * zm - 0.012, -1.05 + i * 0.42 + 0.012, m * zm + 0.012, yr + 0.047, '#e0d8bc');
    }
    // šest otvorů s mosaznými rohy a síťkami
    for (const x of [-1, 0, 1])
      for (const z of [-1, 1]) {
        const X = x * (xm - 0.01),
          Z = z * (zm + (x ? -0.01 : 0.015));
        g.push()
          .t(X, Y + 0.098, Z)
          .rx(-PI / 2);
        disc(g, 0.1, MOS, { seg: 11, e: LESK });
        g.t(0, 0, 0.004);
        disc(g, 0.074, '#0b0908', { seg: 11 });
        g.pop();
        g.push().t(X, 0.5, Z);
        rot(
          g,
          [
            [0.03, 0],
            [0.065, 0.04],
            [0.07, 0.2]
          ],
          (p, u, v) => (Math.round(u * 8) % 2 ? C('#b09a6a') : dk('#6a5a3a', 0.8)),
          { seg: 8 }
        );
        g.pop();
      }
    // koule: trojúhelník bílých a jedna žlutá, tágo, křída
    const kou = (x: number, z: number, c: Cl) => {
      g.push().t(x, Y + 0.036, z);
      blob(g, 0.036, 0.036, 0.036, c, { seg: 8, n: 5 });
      g.pop();
    };
    if (!o.broken) for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) kou(0.52 + k * 0.064, (i - k / 2) * 0.074, '#ece6d2');
    else for (let i = 0; i < 6; i++) kou(r.f(-0.9, 0.9), r.f(-0.4, 0.4), '#ece6d2');
    kou(-0.62, 0.08, '#d8a02c');
    kou(-0.1, -0.32, '#ece6d2');
    nos(g, [-1.22, Y + 0.115, 0.7], [-0.16, Y + 0.03, 0.16], 0.024, 0.024, '#d2a868', { n: 2 });
    nos(g, [-1.24, Y + 0.118, 0.71], [-0.86, Y + 0.088, 0.52], 0.034, 0.034, '#2a1a12');
    kr(g, 0.78, Y + 0.096, zm, 0.045, 0.03, 0.045, '#3f7ab0');
    if (o.broken) {
      // roztržené sukno
      patch(g, 4, 3, (u, v) => [0.2 + u * 0.5, Y + 0.004 + 0.06 * Math.sin(v * PI) * u, 0.1 + v * 0.3], '#1d5236', { both: true });
      vod(g, 0.2, 0.05, 0.68, 0.12, Y + 0.004, '#7a7468');
    }
  },
  palma(g, r, o) {
    const s = r.f(0, 40),
      ZE = ['#5f7a3a', '#74863f', '#8a8a44', '#a5803f', '#8f6434'];
    // dubový škopek s obručemi, hlína s nedopalky
    rot(
      g,
      [
        [0.27, 0],
        [0.29, 0.02],
        [0.345, 0.42],
        [0.35, 0.44],
        [0.31, 0.44],
        [0.3, 0.38]
      ],
      (p, u) => dk('#7a5230', 0.7 + 0.45 * nz(Math.floor(u * 18) * 3.1, s) + 0.1 * nz(p[1] * 3, u * 40)),
      { seg: 18, flat: true }
    );
    for (const [y, R] of [
      [0.1, 0.312],
      [0.33, 0.342]
    ])
      rot(
        g,
        [
          [R, y - 0.025],
          [R + 0.008, y - 0.02],
          [R + 0.01, y + 0.02],
          [R + 0.004, y + 0.025]
        ],
        MOS,
        { seg: 18, e: LESK }
      );
    rot(
      g,
      [
        [0.305, 0.385],
        [0.16, 0.41],
        [0, 0.42]
      ],
      p => dk('#3a2a1e', 0.7 + 0.6 * nz(p[0] * 12 + s, p[2] * 12)),
      { seg: 12 }
    );
    for (let i = 0; i < 4; i++)
      nos(g, [0.14 + i * 0.03, 0.405, 0.12 - i * 0.05], [0.18 + i * 0.03, 0.42, 0.14 - i * 0.05], 0.014, 0.014, i % 2 ? '#d8d0b4' : '#c9803a');
    // vláknitý kmen s jizvami po listech
    const os = (t: number): V3 => [0.07 * Math.sin(t * 2.4 + s), lp(0.38, 1.36, t), 0.05 * Math.cos(t * 2 + s) - 0.03];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = os(i / n),
        b = os((i + 1) / n);
      pipe(
        g,
        [a, add(b, [0, 1, 0], 0.02)],
        [lp(0.085, 0.07, i / n), lp(0.105, 0.085, i / n)],
        p => dk('#6f5234', 0.6 + 0.6 * nz(Math.atan2(p[2], p[0]) * 6, p[1] * 30)),
        { seg: 8 }
      );
    }
    // listy: prohnutý řapík a dvě řady lístků; dole suché a svěšené
    const V = os(1),
      N = o.broken ? 7 : 11;
    for (let i = 0; i < N; i++) {
      const a = i * 2.4 + s,
        st = i / N, // 0 staré dole, 1 mladé nahoře
        c0 = ZE[Math.min(4, Math.max(0, Math.round(4 - st * 4.4 + r.f(-0.6, 0.6))))],
        L = lp(0.44, 0.5, st),
        nah = lp(0.02, 0.62, st ** 1.2),
        pad = lp(0.85, 0.28, st),
        P = (t: number): V3 => {
          const q = L * (1 - 0.18 * t * t) * t;
          return [V[0] + Math.cos(a) * q, V[1] + 0.02 + nah * Math.sin(t * 2.1) * 0.95 - pad * t * t * 0.62, V[2] + Math.sin(a) * q];
        },
        m = 8;
      pipe(
        g,
        Array.from({ length: 6 }, (_, k) => P(k / 5)),
        [0.016, 0.013, 0.011, 0.008, 0.006, 0.003],
        dk(c0, 0.8),
        { seg: 3 }
      );
      const bok: V3 = [-Math.sin(a), 0, Math.cos(a)];
      for (let k = 1; k <= m; k++) {
        const t = k / m,
          p = P(t),
          dd = nrm(sub(P(Math.min(1, t + 0.08)), P(t - 0.1))),
          l = 0.21 * Math.sin((0.16 + 0.84 * (1 - t * 0.72)) * PI * 0.56) * (t > 0.98 ? 0.7 : 1),
          c = dk(c0, r.f(0.75, 1.25));
        for (const m2 of [-1, 1]) {
          const kon = add(add(add(p, bok, m2 * l * 0.8), dd, l * 0.62), [0, 1, 0], -l * (0.3 + 0.5 * (1 - st))),
            w = add(p, dd, 0.045),
            w2 = add(p, dd, -0.012);
          const T: [V3, V3, V3] = m2 > 0 ? [w2, w, kon] : [w, w2, kon];
          t3(g, T[0], T[1], T[2], c, c, mx(c, '#a5743a', 0.5), 0, 0.08);
          t3(g, T[1], T[0], T[2], dk(c, 0.75), dk(c, 0.75), dk(c, 0.7), 0, 0.08);
        }
      }
    }
    // spadlý suchý list u škopku
    g.push()
      .t(0.33, 0.012, 0.35)
      .ry(PI / 4);
    pipe(
      g,
      [
        [-0.2, 0.012, 0],
        [0, 0.035, 0],
        [0.2, 0.012, 0]
      ],
      0.009,
      '#7a5230',
      { seg: 3 }
    );
    for (let k = 0; k < 7; k++)
      for (const m of [-1, 1]) {
        const x = -0.15 + k * 0.046,
          l = 0.09 * Math.sin((0.3 + k * 0.1) * PI),
          a: V3 = [x, 0.03, 0.004],
          b: V3 = [x + 0.04, 0.03, 0.004],
          e: V3 = [x + 0.075, 0.008, m * (0.02 + l)];
        t3(g, a, m > 0 ? e : b, m > 0 ? b : e, dk('#b07f42', r.f(0.8, 1.2)), undefined, undefined, 0, 0.1);
      }
    g.pop();
  },
  bar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      D = fosna('#5a2f1a', s, 0, 0.35),
      DV = fosna('#6b3a20', s + 2, 1, 0.35),
      [zz, ez] = zar('#ffb050', 0.24, 0.35);
    // zadní stěna: zrcadlo a prosvícené police s lahvemi
    kv(g, 0, 0, -0.46, 2.94, 1.84, 0.05, DV, { b: 0.01 });
    kv(g, 0, 0, -0.35, 2.9, 0.72, 0.22, DV, { b: 0.012 });
    vypln(g, 0, -0.35, 2.84, 0.18, 0.2, 0.7);
    kv(g, 0, 0.72, -0.34, 2.94, 0.035, 0.26, D, { b: 0.01 });
    kv(g, 0, 1.8, -0.38, 2.98, 0.08, 0.2, D, { b: 0.02 });
    for (const x of [-1.44, -0.48, 0.48, 1.44]) kv(g, x, 0.75, -0.38, 0.07, 1.06, 0.17, D, { b: 0.015 });
    for (let i = 0; i < 3; i++) {
      const x = -0.96 + i * 0.96;
      ob(g, x - 0.45, 0.76, x + 0.45, 1.8, -0.43, on ? zz : i == 1 ? '#3f5054' : '#4a3a26', on ? ez * (i == 1 ? 0.55 : 1) : -0.6, 0.6);
    }
    const CB: Cl[] = ['#c97a1f', '#3f8f4a', '#d8c9a0', '#a5281f', '#2f6f9a', '#e0a030', '#6a3a1c', '#7ab08a'];
    for (const [k, y] of [0.76, 1.1, 1.44].entries()) {
      if (k) for (let i = 0; i < 3; i++) kr(g, -0.96 + i * 0.96, y - 0.018, -0.355, 0.88, 0.018, 0.14, k == 1 ? '#9fb0a8' : '#8a9a94', { e: -0.6 });
      for (let i = 0; i < 3; i++) {
        const x0 = -0.96 + i * 0.96 - 0.38;
        for (let q = 0; q < 7; q++) {
          const x = x0 + q * 0.127,
            n = nz(q * 3.3 + i * 7 + s, k * 5.7);
          if (n < (o.broken ? 0.55 : 0.2)) continue;
          const c = CB[Math.floor(nz(q * 7.7 + i, k * 9.1 + s) * 7.99)],
            [kb, eb] = zar(c, 0.13, 0.55),
            h = lp(0.2, 0.29, nz(q * 2.1, i * 4 + k));
          if (k == 2 && q % 4 == 3) {
            // poháry dnem vzhůru
            g.push().t(x, y, -0.36);
            rot(
              g,
              [
                [0.036, 0],
                [0.03, 0.06],
                [0.007, 0.075],
                [0.007, 0.12],
                [0.028, 0.125]
              ],
              '#c9d6d2',
              { seg: 4, a0: -PI, a1: 0, e: -0.9 }
            );
            g.pop();
          } else {
            // jen přední půlka lahve, záda jsou u stěny
            g.push().t(x, y, -0.36);
            rot(
              g,
              [
                [0.04, 0],
                [0.04, h * 0.6],
                [0.014, h * 0.78],
                [0.014, h]
              ],
              (p, u, v) => (v > 0.9 ? C(q % 3 ? '#c9a04a' : '#2a1a12') : dk(on ? kb : dk(c, 0.7), 0.75 + 0.5 * v)),
              { seg: 4, a0: -PI, a1: 0, e: on ? eb : -0.7 }
            );
            g.pop();
            if (q % 2) ob(g, x - 0.022, y + h * 0.2, x + 0.022, y + h * 0.45, -0.316, '#e0d8bc');
          }
        }
      }
    }
    // pult: čalouněné čelo s knoflíky, měděná deska, nožní tyč
    kv(g, 0, 0, 0.16, 2.9, 1.0, 0.32, DV, { b: 0.02 });
    vypln(g, 0, 0.16, 2.84, 0.26, 0.3, 0.98);
    kr(g, 0, 0, 0.17, 2.92, 0.09, 0.33, '#22130c');
    patch(
      g,
      16,
      4,
      (u, v) => {
        const a = u * 16,
          b = v * 4,
          ko = Math.round(a) % 2 == Math.round(b) % 2;
        return [(u - 0.5) * 2.76, 0.18 + v * 0.7, 0.33 + (ko ? 0.045 : 0.0)];
      },
      (p, u, v) => (Math.round(u * 16) % 2 == Math.round(v * 4) % 2 ? C('#a83a2a') : C('#4a1410')),
      { e: -0.25 }
    );
    for (const y of [0.13, 0.9]) nos(g, [-1.42, y, 0.345], [1.42, y, 0.345], 0.05, 0.05, D, { n: 4 });
    kv(g, 0, 1.0, 0.17, 3.0, 0.05, 0.46, p => mx('#b8703a', '#d8a060', nz(p[0] * 2 + s, p[2] * 4)), { b: 0.02, e: -0.45 });
    nos(g, [-1.4, 0.16, 0.45], [1.4, 0.16, 0.45], 0.032, 0.032, MOS, { e: LESK });
    for (const x of [-1.3, 0, 1.3]) nos(g, [x, 0.16, 0.45], [x, 0.16, 0.33], 0.024, 0.024, MOS, { e: LESK });
    // na pultu: výčep, tácek s poháry, popelník, miska
    g.push().t(-0.86, 1.05, 0.12);
    kv(g, 0, 0, 0, 0.3, 0.03, 0.2, '#8a8d88', { b: 0.008, e: LESK });
    valec(g, [0, 0.03, -0.03], [0, 0.26, -0.03], 0.032, MOS, 8, { e: LESK });
    nos(g, [-0.13, 0.27, -0.03], [0.13, 0.27, -0.03], 0.06, 0.06, MOS, { e: LESK });
    for (const m of [-1, 1])
      (nos(g, [m * 0.09, 0.26, -0.03], [m * 0.09, 0.2, 0.05], 0.022, 0.022, CHR, { e: LESK }),
        nos(g, [m * 0.09, 0.3, -0.03], [m * 0.09, 0.4, -0.01], 0.022, 0.022, m > 0 ? '#1d1b19' : '#a5281f'));
    g.pop();
    for (const [x, z, plny] of [
      [-0.52, 0.2, 1],
      [0.16, 0.22, 0],
      [0.3, 0.12, 1]
    ]) {
      g.push().t(x, 1.05, z);
      rot(
        g,
        [
          [0.034, 0],
          [0.042, 0.13],
          [0.036, 0.13],
          [0.033, plny ? 0.1 : 0.03],
          [0, plny ? 0.102 : 0.03]
        ],
        p => (plny && p[1] > 0.09 && Math.hypot(p[0], p[2]) < 0.036 ? C('#efe6cc') : plny ? C('#c98a2a') : C('#a9bab4')),
        { seg: 8, e: -0.7 }
      );
      g.pop();
    }
    g.push().t(0.86, 1.05, 0.16);
    rot(
      g,
      [
        [0.05, 0],
        [0.12, 0.05],
        [0.11, 0.05],
        [0.07, 0.02]
      ],
      '#3f6a86',
      { seg: 11, e: -0.5 }
    );
    for (let i = 0; i < 9; i++) kr(g, r.f(-0.06, 0.06), 0.02, r.f(-0.06, 0.06), 0.035, 0.03, 0.03, '#c9a05a', { ry: r() * 6 });
    g.pop();
    list(g, 0.55, 1.053, 0.2, 0.16, 0.2, 0.3);
  },
  // ═════════════ kostel ═════════════
  ikonostas(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      ZL = (p: V3): C3 => dk('#c4922f', 0.72 + 0.55 * nz(p[0] * 9 + s, p[1] * 9, p[2] * 9)),
      MO = (p: V3): C3 => dk('#1f4a58', 0.8 + 0.35 * nz(p[0] * 3 + s, p[1] * 3)),
      z = -0.24,
      zF = z + 0.12,
      W = 4.84,
      Zl = (a: V3, b: V3, w: number, h: number) => nos(g, a, b, w, h, ZL, { up: [0, 0, 1], cap: false, e: LESK });
    // stěna s výplní, stupeň s červeným běhounem
    kv(g, 0, 0, z, W, 2.42, 0.22, MO, { b: 0.02 });
    vypln(g, 0, z, W - 0.06, 0.18, 0.3, 2.4, '#3a2a1c', 0.2);
    kv(g, 0, 0, 0.14, 4.94, 0.1, 0.7, fosna('#6b4a30', s), { b: 0.015 });
    vod(g, -0.42, -0.1, 0.42, 0.49, 0.103, '#8f2a22');
    for (const m of [-1, 1]) vod(g, m * 0.42 - 0.03, -0.1, m * 0.42 + 0.03, 0.49, 0.105, '#c4922f');
    // tři patra: zlaté římsy
    for (const [y, h, d] of [
      [0.1, 0.12, 0.05],
      [0.42, 0.05, 0.04],
      [1.46, 0.06, 0.05],
      [1.52, 0.07, 0.09],
      [2.04, 0.05, 0.05],
      [2.09, 0.06, 0.09],
      [2.4, 0.06, 0.07]
    ])
      if (y < 0.5) for (const m of [-1, 1]) kv(g, m * (W / 4 + 0.24), y, zF + d / 2, W / 2 - 0.48, h, d, ZL, { b: 0.012, e: LESK });
      else kv(g, 0, y, zF + d / 2 - 0.02, W + d, h, d + 0.04, ZL, { b: 0.014, e: LESK });
    // obraz: podklad, plášť a zlatá zář, žádná tvář; zlatý rám s obloukem
    const PLA: Cl[] = ['#8f2a22', '#2f5a7a', '#5a7a3a', '#7a3a5a', '#a5602a', '#3a6a6a'],
      obraz = (x: number, y: number, w: number, h: number, i: number, ob2 = true) => {
        const q = zF + 0.012,
          c = PLA[i % 6],
          pod = i % 3 ? '#b08a3a' : '#5a3a24',
          R = w * 0.17,
          hy = y + h * 0.7;
        ob(g, x - w / 2, y, x + w / 2, y + h, q, pod, -0.25, 0.8);
        q4(
          g,
          [x - w * 0.36, y, q + 0.004],
          [x + w * 0.36, y, q + 0.004],
          [x + w * 0.13, hy - R * 0.3, q + 0.004],
          [x - w * 0.13, hy - R * 0.3, q + 0.004],
          dk(c, 0.7),
          undefined,
          dk(c, 1.25),
          undefined
        );
        t3(g, [x - w * 0.07, y, q + 0.007], [x + w * 0.2, y, q + 0.007], [x + w * 0.05, hy - R * 0.8, q + 0.007], PLA[(i + 2) % 6]);
        g.push().t(x, hy, q + 0.008);
        disc(g, R * 1.25, '#e0b850', { seg: 9, e: -0.5 });
        g.t(0, -R * 0.1, 0.004);
        disc(g, R * 0.62, '#6a4428', { seg: 7, ry: R * 0.78 });
        g.pop();
        if (o.broken && i % 4 == 1) ob(g, x - w / 2, y, x + w / 2, y + h, q + 0.02, '#17110c');
        for (const m of [-1, 1])
          Zl([x + m * (w / 2 + 0.015), y - 0.02, q + 0.01], [x + m * (w / 2 + 0.015), y + h - (ob2 ? w * 0.42 : -0.02), q + 0.01], 0.04, 0.04);
        Zl([x - w / 2, y - 0.01, q + 0.01], [x + w / 2, y - 0.01, q + 0.01], 0.04, 0.04);
        if (ob2) {
          const K = klenba(w + 0.03, h + 0.02, 0, 3);
          for (let k = 1; k < K.length - 2; k++) Zl([x + K[k][0], y + K[k][1], q + 0.01], [x + K[k + 1][0], y + K[k + 1][1], q + 0.01], 0.045, 0.04);
          // cípy nad obloukem
          for (const m of [-1, 1])
            t3(
              g,
              m < 0 ? [x - w / 2, y + h, q + 0.012] : [x + w / 2, y + h - w * 0.4, q + 0.012],
              m < 0 ? [x - w / 2, y + h - w * 0.4, q + 0.012] : [x + w / 2, y + h, q + 0.012],
              [x + m * w * 0.2, y + h, q + 0.012],
              '#1f4a58'
            );
        } else Zl([x - w / 2, y + h + 0.01, q + 0.01], [x + w / 2, y + h + 0.01, q + 0.01], 0.04, 0.04);
      },
      sloupek = (x: number, y0: number, y1: number, R: number) => {
        const n = 7;
        rot2(g, x, zF + 0.035, y0, y1, R, n, ZL);
        kr(g, x, y0 - 0.03, zF + 0.035, R * 3, 0.05, R * 3, '#c4922f', { e: LESK });
        kr(g, x, y1 - 0.02, zF + 0.035, R * 3.2, 0.05, R * 3.2, '#d8a840', { e: LESK });
      };
    // spodní patro: dva velké obrazy a boční dveře po stranách královských dveří
    for (const m of [-1, 1]) {
      obraz(m * 0.86, 0.52, 0.5, 0.88, m > 0 ? 0 : 1);
      obraz(m * 2.08, 0.52, 0.5, 0.88, m > 0 ? 2 : 3);
      // boční dveře až k podlaze
      ob(g, m * 1.47 - 0.24, 0.12, m * 1.47 + 0.24, 1.42, zF + 0.055, '#5a2018', 0, 0.7);
      obraz2(g, m * 1.47, 0.5, 0.36, 0.72, zF + 0.06, PLA[m > 0 ? 4 : 5]);
      for (const q of [-1, 1]) Zl([m * 1.47 + q * 0.25, 0.12, zF + 0.06], [m * 1.47 + q * 0.25, 1.42, zF + 0.06], 0.04, 0.05);
      for (const q of [0.2, 0.34]) ob(g, m * 1.47 - 0.15, q, m * 1.47 + 0.15, q + 0.07, zF + 0.06, '#c4922f', LESK);
      for (const x of [0.5, 1.17, 1.77, 2.37]) sloupek(m * x, 0.5, 1.45, 0.034);
      for (const x of [0.86, 2.08]) for (const q of [-0.13, 0.13]) kr(g, m * x + q, 0.16, zF + 0.02, 0.2, 0.22, 0.02, '#8f2a22');
    }
    // královské dveře: mřížoví ze zlata, za ním teplé světlo
    {
      const [k, e] = zar('#ffb050', 0.4, 0.42),
        K = klenba(0.84, 1.36, 0, 5);
      g.push().t(0, 0.1, zF + 0.012);
      ext(g, K, 0, on ? (p: V3) => dk(k, 0.55 + 0.55 * sst(0.9, 0.1, Math.hypot(p[0], p[1] - 0.8))) : '#3a1a14', undefined, {
        back: false,
        e: on ? e : 0
      });
      for (let i = 0; i < K.length - 1; i++)
        nos(g, [K[i][0], K[i][1], 0.02], [K[i + 1][0], K[i + 1][1], 0.02], 0.07, 0.06, ZL, { up: [0, 0, 1], cap: false, e: LESK });
      for (const m of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const y = 0.06 + i * 0.19,
            h2 = Math.min(0.19, 1.24 - y);
          for (const q of [-1, 1])
            pas(g, [m * 0.21 - q * 0.19, y], [m * 0.21 + q * 0.19 * (i > 4 ? 0.6 : 1), y + h2], 0.026, 0.02, dk('#d8a840', q > 0 ? 1 : 0.85), LESK);
          if (i < 5) pas(g, [m * 0.21 - 0.19, y], [m * 0.21 + 0.19, y], 0.02, 0.022, '#b8862c', LESK);
        }
        for (const y of [0.35, 0.73, 1.05]) {
          g.push().t(m * 0.21, y, 0.026);
          disc(g, 0.078, '#d8a840', { seg: 9, e: LESK });
          g.t(0, 0, 0.004);
          disc(g, 0.058, PLA[(m > 0 ? 0 : 3) + (y > 1 ? 2 : y > 0.5 ? 1 : 0)], { seg: 9 });
          g.t(0, 0.012, 0.004);
          disc(g, 0.024, '#e0b850', { seg: 7, e: -0.5 });
          g.pop();
        }
      }
      nos(g, [0, 0.02, 0.03], [0, 1.34, 0.03], 0.045, 0.05, ZL, { up: [0, 0, 1], e: LESK });
      g.pop();
    }
    // druhé patro: devět obrazů s oblouky; třetí: pět v kokošnících
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.52;
      obraz(x, 1.63, i == 4 ? 0.36 : 0.32, 0.38, i + 1, i % 2 == 0);
      if (i < 8) sloupek(x + 0.26, 1.62, 2.04, 0.022);
    }
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.66;
      obraz(x, 2.17, 0.34, 0.21, i * 2 + 1, false);
    }
    // štít: zlaté kokošníky a kříž uprostřed
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.66,
        q = i == 3 ? 0.36 : 0.26,
        h = i == 3 ? 0.3 : 0.2;
      g.push().t(x, 2.44, zF - 0.02);
      ext(
        g,
        [
          [-q, 0],
          [q, 0],
          [q * 0.94, h * 0.45],
          [q * 0.5, h * 0.78],
          [0, h * 1.12],
          [-q * 0.5, h * 0.78],
          [-q * 0.94, h * 0.45]
        ],
        0.07,
        ZL,
        '#8a6420',
        { e: LESK }
      );
      g.t(0, h * 0.42, 0.006);
      disc(g, h * 0.36, PLA[(i * 2) % 6], { seg: 10 });
      g.t(0, 0, 0.004);
      disc(g, h * 0.15, '#e0b850', { seg: 8, e: -0.5 });
      g.pop();
    }
    if (!o.broken) {
      for (const [a, b] of [
        [
          [0, 2.7],
          [0, 2.89]
        ],
        [
          [-0.06, 2.84],
          [0.06, 2.84]
        ],
        [
          [-0.035, 2.77],
          [0.035, 2.745]
        ]
      ] as [V2, V2][])
        nos(g, [a[0], a[1], zF - 0.05], [b[0], b[1], zF - 0.05], 0.024, 0.024, '#d8a840', { e: LESK, up: [0, 0, 1] });
    }
    // lampičky z rubínového skla na řetízcích
    const [lk, le] = zar('#ff5a34', 0.8, 0.45);
    for (const x of [-2.08, -0.86, 0.86, 2.08]) {
      if (o.broken && x > 0) continue;
      nos(g, [x, 1.47, zF + 0.06], [x, 1.47, zF + 0.2], 0.018, 0.018, '#b8862c', { cap: false });
      for (const m of [-1, 1]) nos(g, [x, 1.46, zF + 0.2], [x + m * 0.04, 1.31, zF + 0.2], 0.007, 0.007, '#d8a840', { cap: false });
      g.push().t(x, 1.22, zF + 0.2);
      rot(
        g,
        [
          [0, 0],
          [0.03, 0.03],
          [0.045, 0.07],
          [0.04, 0.09]
        ],
        '#d8a840',
        { seg: 7, e: LESK }
      );
      rot(
        g,
        [
          [0.036, 0.085],
          [0.042, 0.13],
          [0.03, 0.135],
          [0, 0.12]
        ],
        on ? lk : '#6a1f16',
        { seg: 7, e: on ? le : -0.7 }
      );
      g.pop();
    }
    if (o.broken) debris(g, r, 9, 1.6, 0.16, 0.06, ['#c4922f', '#1f4a58', '#8f2a22'], 0.1);
  },
  oltar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      w = 1.62,
      d = 0.78,
      H = 0.8;
    // stupeň a stůl celý pod brokátem se zlatým lemem
    kv(g, 0, 0, 0, 1.94, 0.08, 0.96, fosna('#6b4a30', s), { b: 0.012 });
    vypln(g, 0, 0, w - 0.1, d - 0.1, 0.2, H);
    const BR =
      (S: number) =>
      (p: V3, u: number, v: number): C3 => {
        const L = S % 2 ? d : w,
          x = (u - 0.5) * L,
          y = v * (H - 0.08),
          lem = Math.min(L / 2 - Math.abs(x), y),
          k = Math.floor(x / 0.09 + 50) + Math.floor(y / 0.09),
          c = lem < 0.05 ? C('#d8a840') : lem < 0.075 ? C('#5a1814') : k % 2 ? C('#9a2a22') : C('#7d2019');
        return dk(c, 0.82 + 0.3 * Math.sin(x * 23 + s) * 0.5 + 0.12 * v);
      };
    for (let S = 0; S < 4; S++) {
      const L = S % 2 ? d : w,
        N = (S % 2 ? w : d) / 2,
        n = S % 2 ? 10 : 20;
      g.push().ry((S * PI) / 2);
      patch(
        g,
        n,
        9,
        (u, v) => {
          const zv = (1 - v) * 0.022 * Math.sin(u * L * 26 + S * 2);
          return [(u - 0.5) * (L + 0.05 * (1 - v)), 0.08 + v * (H - 0.08), N + 0.025 * (1 - v) + zv];
        },
        BR(S),
        { flat: true }
      );
      g.pop();
    }
    pn(g, [-w / 2, H, d / 2], [w / 2, H, d / 2], [w / 2, H, -d / 2], [-w / 2, H, -d / 2], 10, 5, p =>
      Math.min(w / 2 - Math.abs(p[0]), d / 2 - Math.abs(p[2])) < 0.06 ? C('#d8a840') : dk('#8f261e', 0.85 + 0.3 * nz(p[0] * 5 + s, p[2] * 5))
    );
    // velký zlatý kříž na čele
    g.push().t(0, 0.44, d / 2 + 0.05);
    for (const [a, b, q] of [
      [[0, -0.24], [0, 0.26], 0.06],
      [[-0.17, 0.09], [0.17, 0.09], 0.06],
      [[-0.09, 0.19], [0.09, 0.19], 0.04],
      [[-0.1, -0.08], [0.1, -0.15], 0.04]
    ] as [V2, V2, number][])
      pas(g, a, b, q, 0.001 * q, '#e0b850', LESK);
    g.pop();
    // evangeliář se zlatým kováním a kameny, schránka v podobě kostelíka
    g.push().t(-0.02, H, 0.14).rx(0.06);
    kv(g, 0, 0, 0, 0.36, 0.075, 0.27, '#d8c9a0', { b: 0.008 });
    kv(g, 0, 0.066, 0, 0.38, 0.02, 0.29, '#d8a840', { b: 0.008, e: -0.45 });
    for (const [x, z, c] of [
      [0, 0, '#b3281f'],
      [-0.13, -0.09, '#2f6f9a'],
      [0.13, -0.09, '#2f6f9a'],
      [-0.13, 0.09, '#3f8f4a'],
      [0.13, 0.09, '#3f8f4a']
    ] as [number, number, Cl][])
      kr(g, x, 0.086, z, x ? 0.036 : 0.07, 0.014, x ? 0.036 : 0.07, c, { e: -0.8, ry: PI / 4 });
    g.pop();
    if (!o.broken) {
      g.push().t(0, H, -0.18);
      kv(g, 0, 0, 0, 0.2, 0.14, 0.15, '#d8a840', { b: 0.012, e: LESK });
      ob(g, -0.035, 0.0, 0.035, 0.1, 0.078, '#5a1814');
      krHran(g, 0.14, 0.2, 0.2, 0.08, '#b8862c', 1, 0.15, 0.07);
      g.push().t(0, 0.2, 0);
      rot(
        g,
        [
          [0.03, 0],
          [0.03, 0.03],
          [0.045, 0.05],
          [0.03, 0.08],
          [0, 0.115]
        ],
        '#e0b850',
        { seg: 8, e: LESK }
      );
      g.pop();
      for (const [a, b] of [
        [
          [0, 0.3],
          [0, 0.39]
        ],
        [
          [-0.03, 0.36],
          [0.03, 0.36]
        ]
      ] as [V2, V2][])
        nos(g, [a[0], a[1], 0], [b[0], b[1], 0], 0.014, 0.014, '#e0b850', { e: LESK });
      g.pop();
    }
    // dva trojramenné svícny
    for (const m of [-1, 1]) {
      g.push().t(m * 0.56, H, -0.1);
      if (o.broken && m > 0) g.t(0, 0.06, 0.1).rz(PI / 2);
      rot(
        g,
        [
          [0.085, 0],
          [0.08, 0.02],
          [0.025, 0.04],
          [0.035, 0.08],
          [0.014, 0.12],
          [0.014, 0.2]
        ],
        MOS,
        { seg: 9, e: LESK }
      );
      pipe(
        g,
        crv(
          [
            [-0.13, 0.2, 0],
            [-0.1, 0.14, 0],
            [0, 0.12, 0],
            [0.1, 0.14, 0],
            [0.13, 0.2, 0]
          ],
          8
        ),
        0.012,
        MOS,
        { seg: 5, e: LESK }
      );
      for (const x of [-0.13, 0, 0.13]) {
        g.push().t(x, 0.2, 0);
        rot(
          g,
          [
            [0.012, -0.01],
            [0.034, 0.012],
            [0, 0.012]
          ],
          MOS,
          { seg: 7, e: LESK }
        );
        g.pop();
        svicka(g, x, 0.21, 0, x ? 0.1 : 0.14, on, 0.014);
      }
      g.pop();
    }
  },
  svicny(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      stoj = (x: number, z: number, H: number, R: number, kruhy: [number, number][], pad: boolean) => {
        g.push().t(x, 0, z);
        if (pad) g.t(-0.02, 0.16, 0.02).rz(-1.45);
        // tři lví nohy, soustružený dřík, mísa s pískem
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * TAU + 0.5;
          pipe(
            g,
            [
              [Math.cos(a) * 0.03, 0.17, Math.sin(a) * 0.03],
              [Math.cos(a) * R * 0.45, 0.13, Math.sin(a) * R * 0.45],
              [Math.cos(a) * R * 0.78, 0.025, Math.sin(a) * R * 0.78]
            ],
            [0.03, 0.022, 0.026],
            MOS,
            { seg: 5, e: LESK, cap: true }
          );
        }
        rot(
          g,
          [
            [0.03, 0.1],
            [0.05, 0.17],
            [0.022, 0.24],
            [0.022, H * 0.42],
            [0.052, H * 0.47],
            [0.052, H * 0.51],
            [0.022, H * 0.56],
            [0.022, H - 0.14],
            [0.06, H - 0.09],
            [0.05, H - 0.06]
          ],
          p => dk(MOS, 0.8 + 0.4 * nz(p[1] * 9 + s, p[0] * 9)),
          { seg: 9, e: LESK }
        );
        rot(
          g,
          [
            [0.05, H - 0.06],
            [R * 0.7, H - 0.04],
            [R, H],
            [R * 1.03, H + 0.035],
            [R * 0.95, H + 0.03],
            [R * 0.93, H + 0.005]
          ],
          MOS,
          { seg: 18, e: -0.45 }
        );
        rot(
          g,
          [
            [R * 0.94, H + 0.008],
            [0, H + 0.016]
          ],
          p => dk('#b59a62', 0.75 + 0.5 * nz(p[0] * 20 + s, p[2] * 20)),
          { seg: 14 }
        );
        if (!pad)
          for (const [q, n] of kruhy)
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + q * 9,
                k = nz(i * 3.3 + q * 40, s);
              if (k < 0.16) continue;
              const cx = Math.cos(a) * q * R,
                cz = Math.sin(a) * q * R;
              svicka(g, cx, H + 0.012, cz, lp(0.05, 0.25, k), on && k > 0.24, 0.0125, i % 3 ? '#d9c48e' : '#b88a4a');
            }
        // stékající vosk
        for (let i = 0; i < 5; i++) {
          const a = i * 1.4 + s;
          nos(
            g,
            [Math.cos(a) * R * 1.02, H + 0.03, Math.sin(a) * R * 1.02],
            [Math.cos(a) * R * 1.03, H - 0.03 - 0.02 * (i % 3), Math.sin(a) * R * 1.03],
            0.022,
            0.014,
            '#d9c48e'
          );
        }
        g.pop();
      };
    stoj(
      0.12,
      -0.16,
      0.96,
      0.3,
      [
        [0.8, 11],
        [0.44, 6],
        [0, 1]
      ],
      false
    );
    stoj(
      -0.24,
      0.24,
      0.64,
      0.2,
      [
        [0.75, 7],
        [0.25, 3]
      ],
      !!o.broken
    );
  },
  lavice_kostel(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#6b4022', s, 0, 0.3),
      DB = fosna('#7a4a28', s + 3, 1, 0.3);
    // vyřezávané bočnice s volutou
    for (const x of [-1.41, 1.41]) {
      profil(
        g,
        x,
        0.09,
        [
          [0.42, 0],
          [0.42, 0.1],
          [0.36, 0.14],
          [0.38, 0.36],
          [0.44, 0.44],
          [0.43, 0.56],
          [0.33, 0.62],
          [0.2, 0.56],
          [0.06, 0.6],
          [-0.1, 0.72],
          [-0.2, 0.9],
          [-0.3, 0.98],
          [-0.42, 0.95],
          [-0.46, 0.84],
          [-0.42, 0.6],
          [-0.42, 0]
        ],
        '#5a3218',
        DB
      );
      // vyrytá růžice a kříž na viditelné straně
      for (const m of [-1, 1]) {
        g.push()
          .t(x + m * 0.047, 0, 0)
          .ry((m * PI) / 2);
        g.push().t(m * 0.28, 0.8, 0.002);
        disc(g, 0.1, '#4a2814', { seg: 10 });
        for (let k = 0; k < 6; k++) pas(g, [0, 0], [Math.cos((k / 6) * TAU) * 0.085, Math.sin((k / 6) * TAU) * 0.085], 0.03, 0.003, '#a06a3a');
        g.pop();
        const X = m > 0 ? -0.05 : 0.05;
        for (const [a, b] of [
          [
            [X, 0.2],
            [X, 0.5]
          ],
          [
            [X - 0.09, 0.4],
            [X + 0.09, 0.4]
          ]
        ] as [V2, V2][])
          pas(g, a, b, 0.045, 0.003, '#a06a3a');
        g.pop();
      }
    }
    // sedák, opěradlo z kazet, madlo, klekátko
    kv(g, 0, 0.42, 0.08, 2.74, 0.05, 0.46, D, { b: 0.014 });
    kr(g, 0, 0.3, 0.26, 2.72, 0.12, 0.03, '#5a3218');
    g.push().t(0, 0.46, -0.17).rx(-0.16);
    kr(g, 0, 0, -0.02, 2.74, 0.44, 0.022, '#5a3218');
    for (let i = 0; i < 6; i++) {
      const x = -1.14 + i * 0.456;
      kv(g, x, 0.06, 0, 0.4, 0.3, 0.02, DB, { b: 0.02 });
      kv(g, x, 0.06, -0.05, 0.4, 0.3, 0.02, DB, { b: 0.02 });
    }
    kv(g, 0, 0.42, -0.01, 2.78, 0.06, 0.09, D, { b: 0.02 });
    g.pop();
    kv(g, 0, 0.0, -0.32, 2.72, 0.42, 0.04, DB, { b: 0.01 });
    if (o.broken) kv(g, 0.4, 0.02, 0.32, 1.7, 0.05, 0.16, D, { b: 0.014, ry: 0.08 });
    else kv(g, 0, 0.1, 0.33, 2.72, 0.05, 0.15, D, { b: 0.014 });
    // modlitební knížky, podušky, šátek
    kv(g, -0.7, 0.47, 0.12, 0.17, 0.04, 0.23, '#2a1a14', { b: 0.008, ry: 0.4 });
    vod(g, -0.73, 0.1, -0.67, 0.14, 0.512, '#d8a840');
    polstar(g, 0.55, 0.47, 0.08, 0.46, 0.06, 0.38, p => dk('#7a2a2e', 0.8 + 0.35 * nz(p[0] * 6 + s, p[2] * 6)), { ry: 0.05 });
    patch(
      g,
      4,
      5,
      (u, v) => [
        1.02 + u * 0.22,
        v < 0.4 ? 0.475 + v * 0.02 : lp(0.48, 0.2, (v - 0.4) / 0.6),
        v < 0.4 ? 0.1 + v * 0.52 : 0.322 + 0.01 * Math.sin(u * 9)
      ],
      (p, u, v) => ((Math.floor(u * 4) + Math.floor(v * 5)) % 2 ? C('#d8cfb4') : C('#4a6a8a')),
      { both: true, flat: true }
    );
  },
  zvon(g, r, o) {
    const s = r.f(0, 40),
      BR = (p: V3): C3 => {
        const n = nz2(p[0] * 3 + s, p[1] * 1.6, p[2] * 3);
        return mx(dk('#8a6a36', 0.75 + 0.45 * nz(p[0] * 6, p[1] * 6 + s, p[2] * 6)), '#4f9a86', 0.85 * sst(0.48, 0.72, n));
      };
    // dva trámy a podkládací špalky
    for (const z of [-0.42, 0.42]) kv(g, 0, 0, z, 1.92, 0.17, 0.22, fosna('#5f4630', s + z * 9, 0, 0.05), { b: 0.02 });
    for (const x of [-0.72, 0.7]) kv(g, x, 0, 0, 0.16, 0.12, 1.5, fosna('#6b4f36', s + x, 2, 0.05), { b: 0.015 });
    g.push()
      .t(0, 0.2, 0)
      .rz(o.broken ? -0.07 : 0.045);
    // plášť: široký věnec, pás ornamentů, koruna; uražený kus dole
    const P: V2[] = [
        [0.8, 0],
        [0.83, 0.05],
        [0.8, 0.14],
        [0.7, 0.3],
        [0.615, 0.5],
        [0.56, 0.74],
        [0.53, 0.98],
        [0.5, 1.12],
        [0.4, 1.24],
        [0.2, 1.31],
        [0.0, 1.32]
      ],
      N = 28,
      dira = (i: number, k: number) => (k < 2 && i >= 19 && i <= 22) || (k == 2 && i >= 20 && i <= 21);
    rot(g, P, BR, { seg: N, e: -0.35, hole: dira });
    rot(
      g,
      [
        [0.76, 0.0],
        [0.68, 0.14],
        [0.6, 0.32],
        [0.52, 0.6],
        [0.47, 1.0],
        [0.3, 1.18],
        [0, 1.22]
      ],
      p => dk('#3f5f54', 0.6 + 0.5 * nz(p[0] * 5 + s, p[1] * 5)),
      { seg: 20, flip: true }
    );
    rot(
      g,
      [
        [0.8, 0],
        [0.76, 0.0]
      ],
      '#a5824a',
      { seg: N, hole: i => i >= 19 && i <= 22, flip: true }
    );
    // vystouplé pásky a řada medailonů
    for (const [q, y] of [
      [0.762, 0.2],
      [0.6, 0.56],
      [0.535, 0.96],
      [0.52, 1.06]
    ])
      obruc(g, y, q, 0.018, '#a5824a', { n: 26, seg: 4, e: LESK });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.2,
        c = Math.cos(a),
        q = Math.sin(a);
      g.push()
        .t(c * 0.578, 0.76, q * 0.578)
        .ry(PI / 2 - a)
        .rx(-0.14);
      if (i % 2) disc(g, 0.062, '#b8925a', { seg: 9, e: LESK });
      else {
        t3(g, [-0.05, -0.05, 0], [0.05, -0.05, 0], [0, 0.07, 0], '#b8925a', undefined, undefined, LESK);
      }
      g.pop();
    }
    // prasklina od uražené hrany vzhůru
    const kolem = (u: number, y: number): V3 => {
      const a = -(u / N) * TAU;
      let R = 0;
      for (let i = 0; i < P.length - 1; i++)
        if (y >= P[i][1] && y <= P[i + 1][1]) R = lp(P[i][0], P[i + 1][0], (y - P[i][1]) / (P[i + 1][1] - P[i][1] || 1));
      return [Math.cos(a) * (R + 0.012), y, Math.sin(a) * (R + 0.012)];
    };
    const T: V2[] = [
      [21, 0.28],
      [21.5, 0.42],
      [20.9, 0.55],
      [21.6, 0.7],
      [21.2, 0.86],
      [21.7, 1.0]
    ];
    for (let i = 0; i < T.length - 1; i++) {
      const w = 0.32 - i * 0.05;
      q4(
        g,
        kolem(T[i][0] + w, T[i][1]),
        kolem(T[i][0] - w, T[i][1]),
        kolem(T[i + 1][0] - w * 0.8, T[i + 1][1]),
        kolem(T[i + 1][0] + w * 0.8, T[i + 1][1]),
        '#14100c'
      );
    }
    // koruna z uší
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      pipe(
        g,
        [
          [Math.cos(a) * 0.17, 1.28, Math.sin(a) * 0.17],
          [Math.cos(a) * 0.16, 1.43, Math.sin(a) * 0.16],
          [Math.cos(a) * 0.05, 1.5, Math.sin(a) * 0.05],
          [0, 1.5, 0]
        ],
        0.036,
        BR,
        { seg: 5 }
      );
    }
    valec(g, [0, 1.3, 0], [0, 1.53, 0], 0.055, BR, 8);
    g.pop();
    // odlomený kus opřený vpředu a srdce zvonu na zemi
    g.push().t(0.28, 0.04, 0.84).rx(-0.55).ry(0.1);
    patch(g, 5, 2, (u, v) => [(u - 0.5) * lp(0.52, 0.28, v) + 0.03 * Math.sin(v * 5), v * 0.27, 0.05 * Math.cos((u - 0.5) * 2.6)], BR, {
      both: true,
      e: -0.3
    });
    g.pop();
    pipe(
      g,
      [
        [-0.82, 0.05, 0.72],
        [-0.5, 0.05, 0.82],
        [-0.3, 0.09, 0.88],
        [-0.2, 0.09, 0.91],
        [-0.13, 0.06, 0.93]
      ],
      [0.026, 0.034, 0.05, 0.085, 0.04],
      '#4a3f36',
      { seg: 8, cap: true, e: -0.25 }
    );
    // lano uvázané na koruně
    pipe(
      g,
      crv(
        [
          [0.1, 1.66, 0.06],
          [0.42, 1.36, 0.36],
          [0.66, 0.9, 0.56],
          [0.86, 0.2, 0.5],
          [0.72, 0.03, 0.72],
          [0.9, 0.03, 0.8]
        ],
        14
      ),
      0.022,
      '#b09a6a',
      { seg: 5 }
    );
  },
  // ═════════════ medresa, čajovna ═════════════
  mihrab(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      W = 1.92,
      H = 2.72,
      zF = -0.12,
      hl = 0.32,
      w = 0.94,
      h = 1.86,
      TY = ['#2aa5a8', '#1f8f9a', '#38b8b0'],
      KO = '#1d3f86',
      BI = '#e6e2d0',
      ZL = '#d0a040',
      opad = (i: number, k: number, f: number) => (o.broken ? nz(i * 1.7 + f, k * 1.7 + s) < 0.34 : nz(i * 2.7 + f, k * 2.7 + s) < 0.1),
      mz = (c: Cl, i: number, k: number, f = 0): Cl => (opad(i, k, f) ? '#a58a64' : dk(c, 0.84 + 0.3 * nz(i * 3.1 + f, k * 4.3)));
    // zděný blok za obkladem: dva pilíře, překlad a záda, nika zůstává volná
    {
      const CI = (p: V3): C3 => dk('#b59a70', 0.8 + 0.3 * nz(p[0] * 5 + s, p[1] * 5)),
        zs = zF - hl / 2 - 0.01,
        bw = (W - w) / 2 - 0.02;
      for (const x of [-1, 1])
        (kv(g, x * (W / 2 - bw / 2), 0, zs, bw, H, hl - 0.02, CI, { b: 0.015 }),
          vypln(g, x * (W / 2 - bw / 2), zs, bw - 0.04, hl - 0.06, 0.3, H, '#a58a64', 0.3));
      kv(g, 0, h - 0.02, zs, w + 0.1, H - h + 0.02, hl - 0.02, CI, { b: 0.01 });
      kr(g, 0, 0, zF - hl - 0.01, W, H, 0.03, '#a58a64');
    }
    kv(g, 0, H, zF - 0.16, W + 0.04, 0.06, 0.38, '#c9a868', { b: 0.015 });
    kv(g, 0, 0, zF - 0.1, W, 0.16, 0.5, '#8f7650', { b: 0.02 });
    // čelo: vnější pás hvězd, úzký bílý, kobaltový pás, vnitřní pole; niku vynechat
    const n = 24,
      m = 32,
      K = klenba(w, h, 0.32, 7),
      vys = (x: number) => {
        for (let i = 1; i < K.length - 2; i++) {
          const [a, b] = [K[i], K[i + 1]];
          if ((a[0] - x) * (b[0] - x) <= 0) return lp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1));
        }
        return 0;
      },
      q = W / n,
      vy = (H - 0.16) / m;
    tiles(
      g,
      n,
      m,
      (u, v) => [(u - 0.5) * W, 0.16 + v * (H - 0.16), zF + 0.004],
      (i, k) => {
        const e = Math.min(i, n - 1 - i, m - 1 - k),
          x = -W / 2 + (i + 0.5) * q,
          y = 0.16 + (k + 0.5) * vy;
        if (Math.abs(x) < w / 2 + 0.02 && y < vys(Math.min(w / 2 - 0.02, Math.abs(x))) + 0.02) return null;
        if (e == 0) return mz(ZL, i, k);
        if (e == 1) return mz(BI, i, k);
        if (e < 5) {
          // geometrický pás: kosočtverce tyrkys, kobalt a bílé středy
          const t = m - 1 - k == e ? i : k,
            a = Math.abs((((t % 6) + 6) % 6) - 3),
            b = Math.abs(e - 3);
          return mz(a + b < 1 ? ZL : a + b < 2 ? BI : a + b < 3 ? KO : TY[(t + e) % 3], i, k);
        }
        if (e == 5) return mz(ZL, i, k);
        const c = (i + k) % 4 == 0 ? BI : (i - k + 40) % 4 == 0 ? KO : TY[(i * 3 + k) % 3];
        return mz(c, i, k, 5);
      },
      { j: 0.05 }
    );
    // zlatý lem oblouku a dva tyrkysové sloupky
    for (let i = 1; i < K.length - 2; i++)
      nos(g, [K[i][0], K[i][1], zF + 0.02], [K[i + 1][0], K[i + 1][1], zF + 0.02], 0.075, 0.06, ZL, { up: [0, 0, 1], cap: false, e: LESK });
    for (const x of [-1, 1]) {
      g.push().t(x * (w / 2 + 0.035), 0.16, zF + 0.05);
      rot(
        g,
        [
          [0.075, 0],
          [0.075, 0.06],
          [0.045, 0.1],
          [0.048, 0.5],
          [0.045, 0.92],
          [0.075, 0.98],
          [0.08, 1.04]
        ],
        (p, u, v) => (v < 0.2 || v > 0.75 ? C(ZL) : Math.round(u * 8 + p[1] * 12) % 2 ? C('#2aa5a8') : C(KO)),
        { seg: 8, e: -0.4 }
      );
      g.pop();
    }
    // nika: půlválec s mozaikou, lomená konška se zlatou hvězdou
    const y1 = K[1][1],
      D = 0.27,
      nu = 12,
      nika = (u: number, y: number): V3 => {
        const a = lp(PI, TAU, u),
          X = Math.min(1, vysSirka(K, y) / (w / 2));
        return [Math.cos(a) * (w / 2) * X, y, zF + Math.sin(a) * D * X];
      };
    tiles(
      g,
      nu,
      12,
      (u, v) => nika(u, 0.16 + v * (y1 - 0.16)),
      (i, k) => {
        if (k > 9) return mz(k == 10 ? ZL : BI, i, k, 9);
        const a = Math.abs((i % 6) - 3) + Math.abs((k % 6) - 3);
        return mz(a < 1 ? ZL : a == 1 ? BI : a == 3 ? KO : TY[(i + k * 2) % 3], i, k, 9);
      },
      { j: 0.05 }
    );
    tiles(
      g,
      nu,
      8,
      (u, v) => nika(u, y1 + Math.min(0.985, v) * (h - y1)),
      (i, k) => mz(k % 3 == 0 ? ZL : (i + k) % 2 ? KO : '#2f5fa8', i, k, 17),
      { j: 0.05 }
    );
    vod(g, -w / 2, zF - D, w / 2, zF, 0.165, '#8a7250');
    // lampa na řetízku
    const [k2, e2] = zar('#ffd08a', 0.6, 0.45),
      zL = zF - 0.02;
    nos(g, [0, 1.36, zL], [0, h - 0.06, zL], 0.01, 0.01, ZL, { cap: false });
    g.push().t(0, 1.1, zL);
    rot(
      g,
      [
        [0.03, 0],
        [0.05, 0.02],
        [0.078, 0.08],
        [0.07, 0.13],
        [0.036, 0.17]
      ],
      on ? k2 : '#7ab0a8',
      { seg: 9, e: on ? e2 : -0.8 }
    );
    rot(
      g,
      [
        [0.04, 0.165],
        [0.06, 0.24],
        [0.052, 0.24]
      ],
      ZL,
      { seg: 9, e: LESK }
    );
    for (const a of [-1, 1]) nos(g, [a * 0.055, 0.24, 0], [0, 0.29, 0], 0.008, 0.008, ZL, { cap: false });
    g.pop();
    // malý modlitební kobereček před nikou
    tiles(
      g,
      10,
      5,
      (u, v) => [(u - 0.5) * 0.8, 0.012, lp(0.47, 0.17, v)],
      (i, k) => (i == 0 || i == 9 || k == 0 || k == 4 ? '#d8cfa8' : Math.abs(i - 4.5) + Math.abs(k - 2) < 2 ? '#1d3f6a' : '#8f2a22'),
      { j: 0.08 }
    );
    if (o.broken) debris(g, r, 14, 0.8, 0.16, 0.06, [TY[0], KO, '#b59a70']);
  },
  koberec_dlouhy(g, r, o) {
    const s = r.f(0, 40),
      n = 20,
      m = 60,
      P = [
        ['#8f2620', '#1f3358', '#d8c08a', '#3f6a5a'],
        ['#1f4a58', '#7d2a20', '#d2b878', '#a5602a'],
        ['#7a2434', '#24423a', '#cfae72', '#2f4f7a']
      ][Math.floor(s) % 3],
      [zak, tma, sv, ak] = P;
    // řada modlitebních oblouků v bordurách
    tiles(
      g,
      n,
      m,
      (u, v) => {
        const vl = 0.004 * Math.sin(v * 19 + s) + (o.broken && v < 0.12 ? (0.12 - v) * 0.5 : 0);
        return [(u - 0.5) * 0.92 + 0.006 * Math.sin(v * 8 + s), 0.012 + vl, lp(1.42, -1.42, v)];
      },
      (i, k) => {
        const e = Math.min(i, n - 1 - i),
          f = Math.min(k, m - 1 - k);
        if (o.broken) {
          const h = Math.hypot((i - 13) * 0.046, (k - 24) * 0.047) + 0.07 * nz(i * 0.9 + s, k * 0.9);
          if (h < 0.17) return '#15110e';
          if (h < 0.22) return '#4a3222';
        }
        if (e == 0 || f == 0) return dk(tma, 0.8);
        if (e == 1 || f == 1) return (i + k) % 2 ? sv : ak;
        if (e == 2 || f == 2) return tma;
        const K = (k - 3) % 18,
          x = Math.abs(i - 9.5),
          vr = K < 12 ? 6 : 6 - (K - 11) * 1.15; // poloviční šířka oblouku
        if (K == 17) return sv;
        const o2 = Math.abs(x - vr);
        if (x < vr) {
          if (vr - x < 1) return sv;
          if (x < 1 && K > 2 && K < 14) return K % 3 == 1 ? sv : ak;
          if (Math.abs(x - 2.5) < 0.6 && K > 3 && K < 11 && K % 2) return ak;
          return K < 1 ? ak : tma;
        }
        return o2 < 1 ? zak : (i * 3 + K * 2) % 7 == 0 ? sv : zak;
      },
      { merge: true, j: 0.07 }
    );
    for (const m2 of [-1, 1])
      for (let i = 0; i < 23; i++) {
        const x = -0.45 + i * 0.041;
        t3(
          g,
          m2 > 0 ? [x, 0.01, 1.42] : [x + 0.032, 0.01, -1.42],
          m2 > 0 ? [x + 0.016 + r.f(-0.01, 0.01), 0.006, 1.49] : [x + 0.016 + r.f(-0.01, 0.01), 0.006, -1.49],
          m2 > 0 ? [x + 0.032, 0.01, 1.42] : [x, 0.01, -1.42],
          '#d8cca4',
          undefined,
          undefined,
          0,
          0.2
        );
      }
  },
  stojan_kniha(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#8a5226', s, 1, 0.4);
    // kobereček a zkřížené vyřezávané desky
    tiles(
      g,
      14,
      14,
      (u, v) => [(u - 0.5) * 0.92, 0.01, (0.5 - v) * 0.92],
      (i, k) => {
        const e = Math.min(i, 13 - i, k, 13 - k),
          a = Math.abs(i - 6.5) + Math.abs(k - 6.5);
        return e == 0 ? '#d8cca4' : e == 1 ? '#1f3358' : a < 2.2 ? '#d8c08a' : a < 4.2 ? '#1f3358' : (i + k) % 5 == 0 ? '#c9803a' : '#8f2620';
      },
      { merge: true, j: 0.08 }
    );
    g.push().t(0, 0, -0.04);
    for (const m of [-1, 1]) {
      // deska od podlahy vpředu/vzadu nahoru na opačnou stranu; nohy s obloukem
      g.push()
        .t(0, 0.36, 0)
        .rx(m * 0.62);
      const P: V2[] = [
        [-0.29, -0.42],
        [-0.17, -0.42],
        [-0.12, -0.3],
        [0, -0.23],
        [0.12, -0.3],
        [0.17, -0.42],
        [0.29, -0.42],
        [0.29, 0.36],
        [0.2, 0.42],
        [-0.2, 0.42],
        [-0.29, 0.36]
      ];
      ext(g, P, 0.035, D, dk('#5a3218', 1), {
        holes: [
          [
            [-0.14, -0.12],
            [-0.05, -0.2],
            [0.05, -0.2],
            [0.14, -0.12],
            [0, 0.0]
          ]
        ]
      });
      for (const z of [0.004, -0.039]) {
        g.push().t(0, 0.02, z);
        if (z < 0) g.ry(PI);
        for (const x of [-0.2, 0.2]) pas(g, [x, -0.32], [x, 0.02], 0.03, 0.002, '#d8a850');
        for (let i = 0; i < 6; i++)
          pas(
            g,
            [Math.cos((i / 6) * TAU) * 0.03, 0.12 + Math.sin((i / 6) * TAU) * 0.03],
            [Math.cos((i / 6) * TAU) * 0.085, 0.12 + Math.sin((i / 6) * TAU) * 0.085],
            0.024,
            0.002,
            '#d8a850'
          );
        g.pop();
      }
      g.pop();
    }
    valec(g, [-0.31, 0.36, -0.015], [0.31, 0.36, -0.015], 0.03, '#5a3218', 8);
    // otevřená kniha v sedle: zlaté rámy, řádky, červená záložka
    for (const m of [-1, 1]) {
      g.push()
        .t(0, 0.44, -0.012)
        .rx(m > 0 ? 0.92 : -0.92);
      // strana leží na desce: x = šířka knihy, y vzhůru po desce
      g.t(0, 0.0, m > 0 ? -0.03 : 0.03);
      if (m > 0) g.ry(PI);
      const L = 0.33;
      patch(g, 2, 4, (u, v) => [(u - 0.5) * 0.42, v * L, 0.035 + 0.03 * Math.sin(v * PI * 0.9)], '#e0d8ba', {});
      q4(g, [0.21, 0, 0], [0.21, L, 0], [0.21, L, 0.04], [0.21, 0, 0.035], '#b9ab88');
      q4(g, [-0.21, 0, 0.035], [-0.21, L, 0.04], [-0.21, L, 0], [-0.21, 0, 0], '#b9ab88');
      q4(g, [-0.21, L, 0.04], [0.21, L, 0.04], [0.21, L, 0], [-0.21, L, 0], '#c9bb94');
      kr(g, 0, -0.01, -0.012, 0.46, L + 0.03, 0.014, '#2a5a4a');
      const f = (y: number) => 0.04 + 0.03 * Math.sin((y / L) * PI * 0.9);
      for (let i = 0; i < 6; i++) {
        const y = 0.055 + i * 0.043;
        q4(
          g,
          [-0.15, y, f(y)],
          [0.15 - 0.06 * (i % 3 == 1 ? 1 : 0), y, f(y)],
          [0.15 - 0.06 * (i % 3 == 1 ? 1 : 0), y + 0.018, f(y + 0.018)],
          [-0.15, y + 0.018, f(y + 0.018)],
          '#3a3426'
        );
      }
      for (const x of [-0.185, 0.175])
        q4(g, [x, 0.03, f(0.03)], [x + 0.012, 0.03, f(0.03)], [x + 0.012, L - 0.03, f(L - 0.03)], [x, L - 0.03, f(L - 0.03)], '#c9952f');
      g.pop();
    }
    ln(g, [0.02, 0.5, -0.01], [0.02, 0.62, 0.2], 0.022, [0, 0.8, -0.5], '#b3281f');
    if (o.broken) for (let i = 0; i < 4; i++) list(g, r.f(-0.38, 0.38), 0.02, r.f(0.2, 0.42), 0.18, 0.14, r() * 6, '#e0d8ba');
    g.pop();
    // růženec z tyrkysových korálků
    if (!o.broken)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        g.push().t(0.32 + Math.cos(a) * 0.075, 0.026, 0.32 + Math.sin(a) * 0.055);
        blob(g, 0.014, 0.014, 0.014, '#2aa5a8', { seg: 4, n: 3 });
        g.pop();
      }
  },
  stul_caj(g, r, o) {
    const s = r.f(0, 40),
      R2 = rug(22, 22, Math.floor(s)),
      D = fosna('#7a4424', s, 0, 0.35),
      BM = '#24559a';
    tiles(g, 22, 22, (u, v) => [(u - 0.5) * 1.94, 0.01, (0.5 - v) * 1.94], R2, { merge: true, j: 0.07 });
    // osmiboký stolek s vykládaným okrajem
    const okt = (q: number): V2[] =>
      Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) / 8) * TAU) * q, Math.sin(((i + 0.5) / 8) * TAU) * q] as V2);
    g.push()
      .t(0, 0.34, 0)
      .rx(-PI / 2);
    ext(g, okt(0.52), 0.05, D, '#5a2f18');
    g.t(0, 0, 0.003);
    const A = okt(0.485),
      B = okt(0.43);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      q4(g, [B[i][0], B[i][1], 0], [A[i][0], A[i][1], 0], [A[j][0], A[j][1], 0], [B[j][0], B[j][1], 0], '#d8c9a0');
      for (const t of [0.2, 0.5, 0.8]) {
        const x = lp((A[i][0] + B[i][0]) / 2, (A[j][0] + B[j][0]) / 2, t),
          y = lp((A[i][1] + B[i][1]) / 2, (A[j][1] + B[j][1]) / 2, t);
        q4(g, [x - 0.018, y, 0.003], [x, y - 0.018, 0.003], [x + 0.018, y, 0.003], [x, y + 0.018, 0.003], '#1f8f8a');
      }
    }
    g.pop();
    for (let i = 0; i < 8; i++) {
      const [x, y] = okt(0.4)[i];
      g.push()
        .t(x, 0, -y)
        .ry(((i + 0.5) / 8) * TAU + PI / 2);
      kr(g, 0, 0, 0, 0.06, 0.3, 0.05, i % 2 ? '#6b3a1e' : '#7a4424');
      g.pop();
    }
    // mosazný samovar
    const Y = 0.342;
    g.push().t(-0.06, Y, -0.16);
    kv(g, 0, 0, 0, 0.15, 0.03, 0.15, MOS, { b: 0.01, e: LESK });
    rot(
      g,
      [
        [0.05, 0.03],
        [0.04, 0.05],
        [0.085, 0.08],
        [0.12, 0.15],
        [0.125, 0.22],
        [0.1, 0.25],
        [0.105, 0.265],
        [0.05, 0.28],
        [0.045, 0.32],
        [0.06, 0.33]
      ],
      p => dk('#d0a244', 0.8 + 0.4 * nz(Math.atan2(p[2], p[0]) * 3, p[1] * 12)),
      { seg: 14, e: -0.5 }
    );
    for (const m of [-1, 1])
      pipe(
        g,
        [
          [m * 0.115, 0.2, 0],
          [m * 0.165, 0.21, 0],
          [m * 0.165, 0.15, 0],
          [m * 0.12, 0.13, 0]
        ],
        0.012,
        '#2a1a12',
        { seg: 4 }
      );
    valec(g, [0, 0.11, 0.1], [0, 0.1, 0.18], 0.014, MOS, 6, { e: LESK });
    kr(g, 0, 0.11, 0.155, 0.045, 0.03, 0.012, MOS, { e: LESK });
    g.pop();
    // konvice s bavlníkovým vzorem, misky, plochý chléb, sušené ovoce
    const konv = (x: number, z: number, a: number) => {
      g.push().t(x, Y, z).ry(a);
      rot(
        g,
        [
          [0.05, 0],
          [0.085, 0.03],
          [0.09, 0.07],
          [0.06, 0.11],
          [0.045, 0.115],
          [0.04, 0.13],
          [0, 0.14]
        ],
        (p, u) => (p[1] > 0.02 && p[1] < 0.1 ? (Math.round(u * 12) % 3 ? C(BM) : C('#e8e4d4')) : C(p[1] > 0.1 ? '#d8a840' : '#e8e4d4')),
        { seg: 12, e: -0.6 }
      );
      pipe(
        g,
        crv(
          [
            [0.08, 0.05, 0],
            [0.13, 0.07, 0],
            [0.15, 0.12, 0]
          ],
          4
        ),
        [0.02, 0.016, 0.011],
        '#e8e4d4',
        { seg: 5, e: -0.5 }
      );
      pipe(
        g,
        crv(
          [
            [-0.07, 0.09, 0],
            [-0.13, 0.1, 0],
            [-0.13, 0.04, 0],
            [-0.08, 0.03, 0]
          ],
          6
        ),
        0.009,
        BM,
        { seg: 4 }
      );
      svitidlo(g, 0, 0.145, 0, 0.014, dk('#d8a840', 2.6), false);
      g.pop();
    };
    if (!o.broken) konv(0.2, 0.05, 0.6);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.35;
      g.push().t(Math.cos(a) * 0.33, Y, Math.sin(a) * 0.33);
      if (o.broken && i % 2) g.t(0, 0.03, 0).rz(1.9);
      rot(
        g,
        [
          [0.026, 0],
          [0.03, 0.012],
          [0.058, 0.05],
          [0.05, 0.05],
          [0.04, 0.034]
        ],
        p => (Math.hypot(p[0], p[2]) > 0.045 && p[1] > 0.04 ? C(BM) : C('#e8e4d4')),
        { seg: 9, e: -0.6 }
      );
      rot(
        g,
        [
          [0.043, 0.036],
          [0, 0.038]
        ],
        '#a5682a',
        { seg: 7, e: -0.7 }
      );
      g.pop();
    }
    g.push().t(-0.04, Y, 0.14);
    rot(
      g,
      [
        [0.11, 0],
        [0.13, 0.03],
        [0.1, 0.042],
        [0.055, 0.026],
        [0, 0.024]
      ],
      p => mx('#c98f4a', '#8a5426', nz(p[0] * 22 + s, p[2] * 22)),
      { seg: 13 }
    );
    g.pop();
    // čtyři pestré polštáře kolem
    const PC: [Cl, Cl][] = [
      ['#a5281f', '#d8a840'],
      ['#1f6a72', '#e0c98a'],
      ['#7a2a5a', '#d8a840'],
      ['#c9782a', '#1f4a6a']
    ];
    for (let i = 0; i < 4; i++) {
      const a = i * (PI / 2) + 0.78;
      g.push()
        .t(Math.cos(a) * 0.92, 0.02, Math.sin(a) * 0.92)
        .ry(-a + PI / 2 + r.f(-0.15, 0.15))
        .s(0.9);
      polstar(
        g,
        0,
        0,
        0,
        0.44,
        0.15,
        0.36,
        p => {
          const k = Math.max(Math.abs(p[0]) / 0.22, Math.abs(p[2]) / 0.18);
          return dk(C(k < 0.36 ? PC[i][1] : k < 0.62 ? PC[i][0] : k < 0.78 ? PC[i][1] : PC[i][0]), 0.86 + 0.25 * nz(p[0] * 9 + i, p[2] * 9));
        },
        { r: 0.07 }
      );
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ])
        kr(g, x * 0.2, 0.05, z * 0.16, 0.035, 0.03, 0.035, PC[i][1], { ry: PI / 4 });
      g.pop();
    }
  },
  // ═════════════ knihovna, kulturák ═════════════
  regal_knihy(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#6b4226', s, 0, 0.25),
      DB = fosna('#5a3620', s + 3, 1, 0.25),
      z = -0.27,
      d = 0.4,
      zF = z + d / 2,
      pol = [0.1, 0.5, 0.88, 1.26, 1.64],
      CK: Cl[] = ['#8f2a22', '#2f4f7a', '#3f6a4a', '#b08a4a', '#5a3a5a', '#c9b98a', '#2a2622', '#a5602a', '#4a6a72'];
    kr(g, 0, 0, z + 0.01, 2.9, 0.1, d - 0.04, '#33201a');
    kv(g, 0, 0.0, z - d / 2 + 0.015, 2.94, 2.0, 0.03, DB, { b: 0.006 });
    ob(g, -1.44, 0.1, 1.44, 1.98, z - d / 2 + 0.035, '#2b1c14');
    for (const x of [-1.47, -0.49, 0.49, 1.47]) kv(g, x, 0, z, 0.05, 2.0, d, DB, { b: 0.01 });
    for (const y of pol) kr(g, 0, y - 0.03, z, 2.9, 0.03, d, hx(D([0, y * 5, 1])));
    kv(g, 0, 2.0, z, 3.0, 0.07, d + 0.06, D, { b: 0.02 });
    // pět polic po třech polích; jedno pole poloprázdné, knihy zhroucené
    for (let i = 0; i < 3; i++)
      for (const [k, y] of pol.entries()) {
        const x0 = -1.44 + i * 0.98,
          x1 = x0 + 0.9,
          H = (pol[k + 1] ?? 2.0) - y - 0.05;
        if (o.broken && (i * 2 + k) % 4 == 1) {
          for (let q = 0; q < 3; q++) kr(g, x0 + 0.2 + q * 0.05, y + q * 0.04, zF - 0.14, 0.26, 0.04, 0.2, r.pick(CK), { ry: r.f(-0.4, 0.4) });
          continue;
        }
        const mez = (i + k + (r.seed % 3)) % 5 == 2;
        knihy(g, r, x0, mez ? x1 - 0.36 : x1, y, zF - r.f(0.03, 0.06), H, 0.2, CK, { w: [0.045, 0.085], mezera: 0.04 });
        if (mez) {
          // opřené a naskládané svazky, sádrová hlavička
          g.push()
            .t(x1 - 0.3, y, zF - 0.14)
            .rz(0.28);
          kr(g, 0, 0, 0, 0.05, H * 0.8, 0.2, r.pick(CK));
          g.pop();
          for (let q = 0; q < 3; q++) kr(g, x1 - 0.13, y + q * 0.045, zF - 0.14, 0.22, 0.043, 0.19, dk(r.pick(CK), 1.05), { ry: r.f(-0.1, 0.1) });
        }
      }
    // štítky oddělení, žebřík na kolejničce, stoh na zemi
    for (let i = 0; i < 3; i++) {
      ob(g, -1.16 + i * 0.98, 2.013, -0.78 + i * 0.98, 2.057, zF + 0.036, '#d8d0b0');
      g.push().t(-0.97 + i * 0.98, 2.02, zF + 0.039);
      napis(g, ['А-К', 'Л-Р', 'С-Я'][i], 0.032, '#3a2a1c', { t: 0.007 });
      g.pop();
    }
    nos(g, [-1.46, 1.93, zF + 0.04], [1.46, 1.93, zF + 0.04], 0.022, 0.022, MOS, { e: LESK });
    if (!o.broken) {
      zebrik(g, [0.86, 0.0, 0.4], [0.86, 1.98, zF + 0.05], 0.36, 6, fosna('#a5743e', s + 9, 1, 0.3), [1, 0, 0], 0.05);
      for (const m of [-0.18, 0.18]) kolecko(g, 0.86 + m, 0.4, 0.045);
    }
    for (let q = 0; q < 6; q++)
      kr(g, -0.72 + r.f(-0.02, 0.02), q * 0.05, 0.16, 0.28, 0.048, 0.2, CK[(q * 5 + (r.seed % 4)) % 9], { ry: r.f(-0.25, 0.25) });
    g.push().t(-0.72, 0.3, 0.16).ry(0.3);
    for (const m of [-1, 1])
      q4(
        g,
        [m < 0 ? -0.17 : 0, m < 0 ? 0.014 : 0.03, 0.12],
        [m < 0 ? 0 : 0.17, m < 0 ? 0.03 : 0.014, 0.12],
        [m < 0 ? 0 : 0.17, m < 0 ? 0.03 : 0.014, -0.12],
        [m < 0 ? -0.17 : 0, m < 0 ? 0.014 : 0.03, -0.12],
        '#d8d0b8'
      );
    g.pop();
  },
  sedadla(g, r, o) {
    const s = r.f(0, 40),
      n = 5,
      w = 0.56,
      ZE = nater('#2f3a36', s, 0.16, 0.2),
      SA = (p: V3): C3 => dk('#97262a', 0.78 + 0.4 * nz(p[0] * 5 + s, p[1] * 5, p[2] * 5)),
      D = fosna('#8a5a30', s, 1, 0.35);
    for (let i = 0; i <= n; i++) {
      const x = -((n * w) / 2) + i * w;
      // litinová bočnice s dřevěnou područkou a číslem řady
      profil(
        g,
        x,
        0.035,
        [
          [0.14, 0],
          [0.06, 0.06],
          [0.04, 0.34],
          [0.24, 0.52],
          [0.24, 0.6],
          [-0.1, 0.62],
          [-0.26, 0.96],
          [-0.32, 0.96],
          [-0.2, 0.44],
          [-0.12, 0.06],
          [-0.22, 0]
        ],
        ZE
      );
      kv(g, x, 0.6, 0.07, 0.07, 0.035, 0.36, D, { b: 0.012 });
      kr(g, x, 0, -0.04, 0.09, 0.02, 0.42, '#1d2421');
    }
    for (let i = 0; i < n; i++) {
      const x = -((n * w) / 2) + (i + 0.5) * w,
        dole = (i * 3 + r.seed) % 5 < 2,
        zn = o.broken && i == 3;
      // opěradlo: překližka zezadu, čalounění vpředu
      g.push().t(x, 0.46, -0.17).rx(-0.3);
      kv(g, 0, 0, -0.035, w - 0.06, 0.58, 0.022, D, { b: 0.008 });
      if (!zn) {
        rb2(g, 0, 0.04, 0.005, w - 0.1, 0.48, 0.07, SA);
        for (const y of [0.18, 0.36]) kr(g, 0, y, 0.043, w - 0.14, 0.012, 0.006, '#5a1418');
      } else for (let q = 0; q < 3; q++) pas(g, [-0.18 + q * 0.12, 0.06], [-0.1 + q * 0.12, 0.5], 0.05, 0.0, '#c9b88a');
      ob(g, -0.035, 0.53, 0.035, 0.57, 0.0, MOS, LESK);
      g.pop();
      // sedák sklopený dolů, nebo zvednutý k opěradlu
      if (zn) {
        kv(g, x - 0.02, 0.0, 0.23, w - 0.1, 0.06, 0.36, SA, { b: 0.025, ry: 0.3 });
        continue;
      }
      if (dole) {
        polstar(g, x, 0.4, 0.09, w - 0.07, 0.085, 0.42, SA, { rx: -0.06, r: 0.035 });
        kr(g, x, 0.375, 0.09, w - 0.1, 0.03, 0.38, '#6b4426', { rx: -0.06 });
      } else {
        g.push().t(x, 0.46, 0.0).rx(-0.28);
        rb2(g, 0, 0, -0.02, w - 0.08, 0.4, 0.075, SA);
        kv(g, 0, 0.005, 0.055, w - 0.1, 0.38, 0.02, D, { b: 0.01 });
        ob(g, -0.05, 0.27, 0.05, 0.34, 0.078, '#e0d8bc');
        g.push().t(0, 0.28, 0.081);
        napis(g, String(11 + i), 0.048, '#2a1a12', { t: 0.011 });
        g.pop();
        g.pop();
      }
    }
    // zapomenutý program a rukavice
    list(g, -0.3, 0.012, 0.34, 0.2, 0.14, 0.6, '#d8c98a');
  },
  promitacka(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#5f7a72', s, 0.1, 0.2),
      T = '#23211f';
    // těžký podstavec se sloupem
    kv(g, 0, 0, -0.06, 0.66, 0.08, 0.72, nater('#3a403d', s, 0.2, 0.1), { b: 0.03 });
    krHran(g, 0.08, 0.62, 0.42, 0.28, B, 3, 0.46, 0.32);
    vypln(g, 0, 0, 0.26, 0.3, 0.2, 0.6);
    // tělo a lampová skříň s komínem
    kv(g, 0.02, 0.62, 0.02, 0.24, 0.42, 0.44, B, { b: 0.03 });
    vypln(g, 0.02, 0.02, 0.2, 0.4, 0.7, 1.02);
    kv(g, 0.02, 0.66, -0.34, 0.34, 0.36, 0.3, nater('#4a5f58', s + 2, 0.12, 0), { b: 0.04 });
    for (let i = 0; i < 5; i++) kr(g, 0.194, 0.72 + i * 0.05, -0.34, 0.012, 0.024, 0.2, '#1a1d1b');
    if (on) kr(g, 0.196, 0.745, -0.34, 0.01, 0.02, 0.18, dk('#ffd08a', 0.45), { e: 1.2 });
    valec(g, [0.02, 1.02, -0.36], [0.02, 1.16, -0.36], 0.07, '#33302c', 10);
    g.push().t(0.02, 1.16, -0.36);
    rot(
      g,
      [
        [0.1, 0],
        [0.1, 0.02],
        [0, 0.05]
      ],
      '#33302c',
      { seg: 10 }
    );
    g.pop();
    // objektiv svítí do místnosti
    valec(g, [0.02, 0.84, 0.24], [0.02, 0.84, 0.36], 0.075, T, 12, { e: LESK });
    valec(g, [0.02, 0.84, 0.34], [0.02, 0.84, 0.42], 0.09, '#8a8d88', 12, { e: LESK });
    {
      const [k, e] = zar('#f0f4ff', 0.9, 0.55);
      g.push().t(0.02, 0.84, 0.424);
      disc(g, 0.068, on ? k : '#2f4250', { seg: 12, e: on ? e : -0.95 });
      g.pop();
      if (on)
        for (let i = 0; i < 5; i++) {
          // krátké paprsky u čočky
          const a = (i / 5) * TAU + 0.3;
          pas(
            g,
            [0.02 + Math.cos(a) * 0.1, 0.84 + Math.sin(a) * 0.1],
            [0.02 + Math.cos(a) * 0.14, 0.84 + Math.sin(a) * 0.14],
            0.012,
            0.43,
            k,
            e * 0.5
          );
        }
    }
    // dva velké kotouče na ramenech, film mezi nimi
    const kot = (y: number, z: number, R: number, pln: number, a: number) => {
      g.push()
        .t(0.2, y, z)
        .ry(PI / 2);
      if (o.broken && pln > 0.7) g.rx(0.25);
      for (const q of [-0.03, 0.03]) {
        g.push().t(0, 0, q);
        const n = 18;
        pipe(
          g,
          Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU) * R, Math.sin((i / n) * TAU) * R, 0] as V3),
          0.011,
          '#a9ada6',
          { seg: 4, e: LESK }
        );
        for (let i = 0; i < 5; i++) {
          const b = (i / 5) * TAU + a;
          pas(g, [Math.cos(b) * 0.03, Math.sin(b) * 0.03], [Math.cos(b) * R, Math.sin(b) * R], 0.036, q > 0 ? 0.002 : -0.002, '#a9ada6', LESK);
        }
        g.pop();
      }
      valec(g, [0, 0, -0.026], [0, 0, 0.026], R * pln, (p: V3) => dk('#4a2f20', Math.round(Math.hypot(p[0], p[1]) * 40) % 2 ? 1.1 : 0.8), 16);
      valec(g, [0, 0, -0.05], [0, 0, 0.05], 0.035, '#5f625d', 8);
      g.pop();
    };
    nos(g, [0.1, 1.0, 0.1], [0.14, 1.22, 0.16], 0.05, 0.05, T);
    nos(g, [0.1, 0.7, -0.1], [0.14, 0.5, -0.18], 0.05, 0.05, T);
    kot(1.22, 0.17, 0.235, 0.78, 0.3);
    kot(0.44, -0.2, 0.235, 0.42, 1);
    for (const [a, b] of [
      [
        [1.04, 0.34],
        [0.95, 0.12]
      ],
      [
        [0.95, 0.12],
        [0.72, 0.12]
      ],
      [
        [0.72, 0.12],
        [0.5, -0.02]
      ]
    ] as [V2, V2][])
      nos(g, [0.17, a[0], a[1]], [0.17, b[0], b[1]], 0.05, 0.008, '#4a3426', { up: [1, 0, 0], e: -0.6 });
    for (const [y, z] of [
      [0.95, 0.12],
      [0.72, 0.12]
    ])
      valec(g, [0.13, y, z], [0.21, y, z], 0.035, '#c9ccc6', 9, { e: LESK });
    valec(g, [0.14, 0.84, -0.03], [0.17, 0.84, -0.03], 0.06, MOS, 10, { e: LESK });
    // krabice s filmy na zemi, uvolněná smyčka
    for (let i = 0; i < 3; i++)
      valec(g, [-0.3, 0.0 + i * 0.045, 0.28], [-0.3, 0.042 + i * 0.045, 0.28], 0.17 - (i == 2 ? 0.02 : 0), ['#8a8d88', '#a5482a', '#8a8d88'][i], 14, {
        e: -0.3
      });
    if (o.broken)
      pipe(
        g,
        crv(
          [
            [0.2, 0.3, 0],
            [0.34, 0.1, 0.2],
            [0.1, 0.02, 0.36],
            [0.3, 0.02, 0.44],
            [0.42, 0.03, 0.1],
            [0.2, 0.02, 0.24]
          ],
          16
        ),
        0.014,
        '#4a3426',
        { seg: 3 }
      );
  },
  podium(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      W = 3.96,
      d = 1.72,
      z0 = -0.12,
      H = 0.42,
      zF = z0 + d / 2;
    // prkna podél, lepicí páskou vyznačená místa, díra v rozbitém
    for (let i = 0; i < 11; i++) {
      const z = z0 - d / 2 + 0.08 + i * 0.156;
      for (let k = 0; k < 2; k++) {
        const L = k ? W / 2 - 0.6 * ((i % 3) - 1) * 0.5 : W / 2 + 0.6 * ((i % 3) - 1) * 0.5;
        if (o.broken && k && i > 5 && i < 8) continue;
        kv(
          g,
          k ? W / 2 - L / 2 : -W / 2 + L / 2,
          H - 0.05,
          z,
          L - 0.012,
          0.05,
          0.148,
          p => fosna('#a0703e', s + i * 3 + k * 7, 0, 0.3)([p[0], p[1], p[2]]),
          { b: 0.006 }
        );
      }
    }
    vod(g, -W / 2 + 0.03, z0 - d / 2 + 0.02, W / 2 - 0.03, zF - 0.02, H - 0.055, '#17110d');
    for (let S = 1; S < 4; S++)
      strana(g, W - 0.02, d - 0.02, S, g => {
        const L = (S % 2 ? d : W) - 0.02;
        g.t(0, 0, S % 2 ? 0 : z0 * (S == 2 ? -1 : 1));
        if (S % 2) g.t(S == 1 ? -z0 : z0, 0, 0);
        pn(g, [-L / 2, 0, 0], [L / 2, 0, 0], [L / 2, H - 0.05, 0], [-L / 2, H - 0.05, 0], Math.round(L * 4), 1, (p: V3) =>
          dk('#5f3f26', 0.7 + 0.5 * nz(p[0] * 3 + S * 7, s))
        );
      });
    // červená sukně s řasením a zlatými třásněmi vpředu
    patch(
      g,
      56,
      3,
      (u, v) => [(u - 0.5) * (W - 0.02), v * (H - 0.03), zF + 0.024 + (Math.round(u * 56) % 2 ? 0.026 : -0.012) * (1.2 - v * 0.9)],
      (p, u, v) => (v < 0.05 ? C('#5a1014') : dk('#b8282e', (Math.round(u * 56) % 2 ? 1.3 : 0.6) * lp(0.85, 1.05, v))),
      { flat: true }
    );
    for (let i = 0; i < 8; i++) {
      const x = -W / 2 + (i + 0.5) * (W / 8);
      patch(
        g,
        6,
        1,
        (u, v) => [x + (u - 0.5) * (W / 8), H - 0.02 - (1 - v) * (0.1 + 0.07 * Math.sin(u * PI)), zF + 0.066],
        (p, u, v) => (v < 0.5 ? C('#d8a840') : C('#b8282e')),
        { flat: true }
      );
    }
    nos(g, [-W / 2, H - 0.012, zF + 0.03], [W / 2, H - 0.012, zF + 0.03], 0.08, 0.05, '#d0a040', { e: -0.3 });
    // rampa: plechové mušle s žárovkami
    const [k, e] = zar('#ffd690', 0.65, 0.45);
    for (let i = 0; i < 7; i++) {
      const x = -1.62 + i * 0.54,
        zh = !on || i == 4;
      if (o.broken && i % 3 == 1) continue;
      g.push().t(x, H + 0.01, zF - 0.08);
      patch(
        g,
        6,
        3,
        (u, v) => {
          const a = lp(0.1, PI - 0.1, u),
            b = v * 1.5;
          return [Math.cos(a) * 0.11 * Math.cos(b * 0.55), Math.sin(b) * 0.125, Math.sin(a) * 0.085 * Math.cos(b * 0.75) - 0.01];
        },
        (p, u, v) => dk('#5f665e', 0.8 + 0.3 * v),
        { both: true, e: -0.3 }
      );
      g.t(0, 0.045, -0.005);
      rot(
        g,
        [
          [0.02, -0.03],
          [0.038, 0],
          [0.03, 0.03],
          [0, 0.045]
        ],
        zh ? '#6a6a5a' : k,
        { seg: 7, e: zh ? -0.8 : e, j: 0 }
      );
      g.pop();
    }
    // schůdky vlevo vpředu, suflérská budka uprostřed, křížky z pásky
    for (let i = 0; i < 2; i++) kv(g, -1.5, 0, zF + 0.175 - i * 0.09, 0.62, 0.14 * (i + 1), 0.16, fosna('#7a5230', s + i, 0, 0.2), { b: 0.012 });
    g.push().t(0.3, H, zF - 0.12);
    patch(
      g,
      8,
      1,
      (u, v) => {
        const a = lp(0, PI, u);
        return [Math.cos(a) * 0.3, Math.sin(a) * 0.17, lp(-0.24, 0.12, v)];
      },
      fosna('#7a4a2a', s, 2, 0.2),
      { both: true, flip: true }
    );
    g.push().t(0, 0, 0.12);
    ext(
      g,
      arc(0, 0, 0.3, 0, PI, 8).map(([x, y]) => [x, y * 0.57] as V2),
      0,
      '#8f5a32'
    );
    for (let i = 0; i < 8; i++)
      nos(
        g,
        [Math.cos((i / 8) * PI) * 0.3, Math.sin((i / 8) * PI) * 0.17, 0.004],
        [Math.cos(((i + 1) / 8) * PI) * 0.3, Math.sin(((i + 1) / 8) * PI) * 0.17, 0.004],
        0.026,
        0.026,
        '#d0a040',
        { cap: false }
      );
    g.pop();
    g.pop();
    for (const [x, z] of [
      [-0.6, -0.4],
      [1.2, -0.5]
    ])
      for (const m of [-1, 1]) ln(g, [x - 0.1, H + 0.004, z - 0.1 * m], [x + 0.1, H + 0.004, z + 0.1 * m], 0.036, [0, 1, 0], '#d8d2ba');
    // svinuté lano a kus dekorace: papírový měsíc
    g.push().t(-1.62, H, -0.62);
    for (let i = 0; i < 3; i++) obruc(g, 0.02 + i * 0.03, 0.17 - i * 0.012, 0.018, '#b09a6a', { n: 12, seg: 4 });
    g.pop();
  },
  bubny(g, r, o) {
    const s = r.f(0, 40),
      CV = (p: V3): C3 => dk('#a5242a', 0.75 + 0.5 * nz(p[0] * 14 + s, p[1] * 14, p[2] * 14)),
      BL = '#d8d2bc',
      T = (P: V3[], q = 0.013) => pipe(g, P, q, CHR, { seg: 5, e: LESK });
    // koberec, velký buben s nápisem
    tiles(g, 16, 14, (u, v) => [(u - 0.5) * 1.86, 0.01, (0.5 - v) * 1.7], rug(16, 14, Math.floor(s) + 1), { merge: true, j: 0.08 });
    const buben = (R: number, h: number, seg: number, blana = true) => {
      // osa Y, spodek v 0
      rot(
        g,
        [
          [R * 1.04, 0],
          [R * 1.04, 0.035],
          [R, 0.04],
          [R, h - 0.04],
          [R * 1.04, h - 0.035],
          [R * 1.04, h],
          [R * 0.97, h - 0.012]
        ],
        (p, u, v) => (v < 0.3 || v > 0.7 ? C('#c2c6c0') : CV(p)),
        { seg, e: -0.3 }
      );
      if (blana)
        rot(
          g,
          [
            [R * 0.97, h - 0.012],
            [R * 0.3, h - 0.01],
            [0, h - 0.01]
          ],
          p => dk(BL, 1.02 - 0.2 * sst(R * 0.5, 0, Math.hypot(p[0], p[2])) - 0.08 * nz(p[0] * 9, p[2] * 9)),
          { seg }
        );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        nos(
          g,
          [Math.cos(a) * R * 1.05, 0.02, Math.sin(a) * R * 1.05],
          [Math.cos(a) * R * 1.05, h - 0.02, Math.sin(a) * R * 1.05],
          0.014,
          0.014,
          '#d2d6d0',
          { cap: false, e: LESK }
        );
      }
    };
    g.push()
      .t(0, 0.34, 0.02)
      .rx(PI / 2);
    buben(0.33, 0.42, 20);
    g.pop();
    if (o.broken) {
      g.push().t(0.06, 0.34, 0.432);
      disc(g, 0.13, '#120d0b', { seg: 7, ry: 0.17 });
      g.pop();
    } else {
      g.push().t(0, 0.25, 0.436);
      napis(g, 'ДЖАЗ', 0.17, '#a5242a', { t: 0.034, gap: 1.5 });
      g.pop();
    }
    for (const m of [-1, 1])
      T(
        [
          [m * 0.3, 0.3, 0.36],
          [m * 0.4, 0.02, 0.5]
        ],
        0.015
      );
    // dva přechody na velkém bubnu, kotel vpravo, virbl vlevo na stojánku
    for (const m of [-1, 1]) {
      T(
        [
          [m * 0.05, 0.62, 0.2],
          [m * 0.16, 0.8, 0.16]
        ],
        0.016
      );
      g.push()
        .t(m * 0.2, 0.74, 0.18)
        .rx(-0.32)
        .rz(m * 0.12);
      buben(m < 0 ? 0.155 : 0.17, 0.2, 14);
      g.pop();
    }
    g.push().t(0.58, 0.14, -0.28);
    buben(0.23, 0.4, 14);
    for (let i = 0; i < 3; i++)
      T(
        [
          [Math.cos(i * 2.09 + 0.4) * 0.24, 0.2, Math.sin(i * 2.09 + 0.4) * 0.24],
          [Math.cos(i * 2.09 + 0.4) * 0.27, -0.13, Math.sin(i * 2.09 + 0.4) * 0.27]
        ],
        0.011
      );
    g.pop();
    const stojan = (x: number, z: number, h: number) => {
      for (let i = 0; i < 3; i++)
        T(
          [
            [x, 0.26, z],
            [x + Math.cos(i * 2.09 + x) * 0.2, 0.015, z + Math.sin(i * 2.09 + x) * 0.2]
          ],
          0.01
        );
      T(
        [
          [x, 0.1, z],
          [x, h, z]
        ],
        0.012
      );
    };
    stojan(-0.5, -0.22, 0.54);
    g.push().t(-0.5, 0.54, -0.22).rx(0.08);
    buben(0.19, 0.13, 14);
    for (const [a, b] of [
      [-0.12, 0.05],
      [-0.02, 0.1]
    ])
      nos(g, [a, 0.145, b], [a + 0.26, 0.15, b - 0.2], 0.018, 0.018, '#d2a868');
    g.pop();
    // činely: dva na stojanech, hajtka z dvojice
    const cinel = (x: number, y: number, z: number, R: number, nk: number, nz3: number) => {
      g.push().t(x, y, z).rx(nk).rz(nz3);
      rot(
        g,
        [
          [R, 0],
          [R * 0.62, 0.018],
          [R * 0.24, 0.028],
          [0, 0.062]
        ],
        (p, u, v) => dk('#d8a63a', v < 0.2 ? 0.8 : v < 0.5 ? 1.12 : 0.85),
        { seg: 14, e: -0.5 }
      );
      rot(
        g,
        [
          [R, 0],
          [0, 0.02]
        ],
        '#8a6a24',
        { seg: 14, flip: true }
      );
      g.pop();
    };
    stojan(-0.74, 0.24, 1.2);
    cinel(-0.74, 1.2, 0.24, 0.24, -0.22, 0.18);
    stojan(0.72, 0.22, 1.12);
    if (!o.broken) cinel(0.72, 1.12, 0.22, 0.26, -0.2, -0.2);
    else cinel(0.7, 0.06, 0.62, 0.26, 0.1, 0.05);
    stojan(-0.76, -0.38, 0.84);
    cinel(-0.76, 0.8, -0.38, 0.16, 0, 0);
    cinel(-0.76, 0.84, -0.38, 0.16, 0.05, 0.03);
    // kulatá stolička
    for (let i = 0; i < 3; i++)
      T(
        [
          [0, 0.3, -0.62],
          [Math.cos(i * 2.09 + 0.5) * 0.19, 0.015, -0.62 + Math.sin(i * 2.09 + 0.5) * 0.19]
        ],
        0.014
      );
    T(
      [
        [0, 0.25, -0.62],
        [0, 0.46, -0.62]
      ],
      0.02
    );
    g.push().t(0, 0.45, -0.62);
    rot(
      g,
      [
        [0.15, 0],
        [0.17, 0.03],
        [0.16, 0.07],
        [0, 0.085]
      ],
      '#1f1c1a',
      { seg: 14, e: -0.4 }
    );
    g.pop();
  },
  // ═════════════ nádraží ═════════════
  lavice_cekarna(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#a06a34', s, 0, 0.4),
      // ohýbaná překližka: sedák přechází do vysokého opěradla
      P: V2[] = [
        [0.4, 0.36],
        [0.41, 0.42],
        [0.34, 0.455],
        [0.16, 0.43],
        [-0.04, 0.4],
        [-0.13, 0.43],
        [-0.19, 0.54],
        [-0.27, 0.78],
        [-0.33, 0.95],
        [-0.38, 0.985],
        [-0.42, 0.96]
      ];
    const deska = (x0: number, x1: number, dira: boolean) => {
      const n = Math.round((x1 - x0) / 0.24);
      for (const q of [0, 1])
        patch(
          g,
          n,
          P.length - 1,
          (u, v) => {
            const [z, y] = P[Math.round(v * (P.length - 1))];
            return [lp(x0, x1, u), y - q * 0.022, z - (q ? 0.012 : 0)];
          },
          (p, u, v) => dk(D(p), q ? 0.55 : Math.abs(v - 0.45) < 0.06 ? 0.8 : 1),
          { flip: !!q, hole: dira ? (i, k) => i > n - 4 && i < n - 1 && k > 5 && k < 9 : undefined }
        );
    };
    // tři díly mezi čtyřmi bočnicemi s područkami
    for (let i = 0; i < 3; i++) deska(-1.42 + i * 0.95, -0.52 + i * 0.95, !!o.broken && i == 1);
    for (let i = 0; i < 4; i++) {
      const x = -1.45 + i * 0.965;
      profil(
        g,
        x,
        0.06,
        [
          [0.4, 0],
          [0.42, 0.62],
          [0.36, 0.68],
          [0.3, 0.64],
          [0.28, 0.4],
          [-0.04, 0.36],
          [-0.12, 0.38],
          [-0.2, 0.52],
          [-0.36, 1.0],
          [-0.44, 1.0],
          [-0.44, 0]
        ],
        '#5a3a1e',
        fosna('#7a4c26', s + i, 1, 0.3)
      );
      kv(g, x, 0.66, 0.14, 0.09, 0.04, 0.6, fosna('#8a5a2e', s + i, 2, 0.35), { b: 0.014 });
      nos(g, [x, 0.66, -0.14], [x, 0.62, -0.24], 0.06, 0.05, '#5a3a1e', { cap: false });
    }
    // vypálený znak dráhy: okřídlené kolo v kruhu na každém opěradle
    for (let i = 0; i < 3; i++) {
      g.push()
        .t(-0.97 + i * 0.95, 0.74, -0.243)
        .rx(-0.32);
      disc(g, 0.085, '#5a3418', { seg: 12 });
      g.t(0, 0, 0.004);
      disc(g, 0.066, '#a06a34', { seg: 12 });
      g.t(0, 0, 0.004);
      disc(g, 0.03, '#5a3418', { seg: 8 });
      for (const m of [-1, 1])
        for (let k = 0; k < 3; k++) pas(g, [m * 0.09, 0.02 - k * 0.022], [m * (0.21 - k * 0.03), 0.05 - k * 0.028], 0.016, 0, '#5a3418');
      g.pop();
    }
    // uzlík, kabelka, zmuchlané noviny
    g.push().t(-1.0, 0.44, 0.1);
    blob(g, 0.17, 0.14, 0.15, p => ((Math.floor(p[0] * 14 + 40) + Math.floor(p[2] * 14 + 40)) % 2 ? C('#8f2a2e') : C('#c9b48a')), {
      seg: 10,
      n: 7,
      amp: 0.16,
      s
    });
    g.pop();
    for (const m of [-1, 1]) nos(g, [-1.0, 0.68, 0.1], [-1.0 + m * 0.09, 0.74, 0.12], 0.045, 0.03, '#c9b48a');
    if (!o.broken) {
      kv(g, 0.28, 0.43, 0.06, 0.32, 0.2, 0.12, '#3a2a1e', { b: 0.03, ry: 0.15, e: -0.3 });
      pipe(
        g,
        arc(0, 0, 0.1, 0.1, PI - 0.1, 6).map(([x, y]) => [0.28 + x, 0.62 + y, 0.06] as V3),
        0.011,
        '#3a2a1e',
        { seg: 4 }
      );
      kr(g, 0.28, 0.6, 0.12, 0.05, 0.03, 0.02, MOS, { ry: 0.15 });
    }
    list(g, 1.0, 0.455, 0.14, 0.32, 0.22, 0.3, '#c9c2aa', 4);
  },
  kufry(g, r, o) {
    const s = r.f(0, 40),
      kufr = (x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, ry: number, druh: number) => {
        g.push().t(x, y, z).ry(ry);
        const K = (p: V3): C3 =>
          mx(dk(c, 0.8 + 0.35 * nz(p[0] * 6 + s, p[1] * 6 + x * 9, p[2] * 6)), '#d8b88a', 0.3 * sst(0.7, 0.85, nz(p[0] * 9, p[1] * 9 + s, p[2] * 9)));
        kv(g, 0, 0, 0, w, h, d, K, { b: 0.025 });
        // spára víka, kovové rohy, zámky, držadlo; popruhy nebo dřevěné lišty
        kr(g, 0, h * 0.6, 0, w + 0.006, 0.014, d + 0.006, dk(c, 0.45));
        for (const m of [-1, 1])
          for (const q of [-1, 1])
            for (const v of [0, 1])
              kr(g, m * (w / 2 - 0.025), v ? h - 0.045 : 0, q * (d / 2 - 0.025), 0.056, 0.05, 0.056, druh == 1 ? MOS : dk(c, 0.55), {
                e: druh == 1 ? LESK : 0
              });
        for (const m of [-1, 1]) kr(g, m * w * 0.27, h * 0.52, d / 2 + 0.006, 0.045, 0.06, 0.014, MOS, { e: LESK });
        pipe(
          g,
          [
            [-0.075, h * 0.6, d / 2],
            [-0.06, h * 0.62, d / 2 + 0.04],
            [0.06, h * 0.62, d / 2 + 0.04],
            [0.075, h * 0.6, d / 2]
          ],
          0.013,
          dk(c, 0.45),
          { seg: 4 }
        );
        if (druh == 0) for (const m of [-1, 1]) kr(g, m * w * 0.36, 0, 0, 0.04, h + 0.008, d + 0.012, '#4a2e1a');
        if (druh == 2) for (const m of [-1, 0, 1]) kr(g, m * w * 0.3, 0, 0, 0.05, h + 0.01, d + 0.014, '#a5804e');
        // nálepky z cest
        for (let i = 0; i < 2; i++)
          ob(
            g,
            -w * 0.18 + i * w * 0.2,
            h * 0.16,
            -w * 0.04 + i * w * 0.2,
            h * 0.42,
            d / 2 + 0.008,
            ['#c9b98a', '#3f7a8a', '#b5482a'][(i + druh) % 3]
          );
        g.pop();
      };
    kufr(-0.42, 0, -0.1, 0.92, 0.34, 0.56, '#7a4a28', 0.04, 2);
    kufr(0.5, 0, -0.14, 0.78, 0.3, 0.48, '#3f5a4a', -0.08, 0);
    kufr(-0.36, 0.352, -0.1, 0.74, 0.25, 0.46, '#8a5a34', -0.1, 0);
    if (!o.broken) {
      kufr(0.44, 0.31, -0.13, 0.62, 0.22, 0.4, '#a5743e', 0.16, 1);
      kufr(-0.4, 0.612, -0.1, 0.56, 0.19, 0.36, '#4a2a24', 0.12, 1);
    } else {
      // otevřený kufr s vysypaným prádlem
      kv(g, 0.42, 0.02, 0.28, 0.6, 0.1, 0.36, '#a5743e', { b: 0.015, top: '#c9b48a', ry: 0.1 });
      for (let i = 0; i < 5; i++)
        polstar(g, 0.3 + r.f(-0.24, 0.3), 0.1, 0.28 + r.f(-0.12, 0.12), 0.2, 0.05, 0.14, r.pick(['#c9c4b0', '#8f2a2e', '#4a6a8a']), { ry: r() * 3 });
    }
    // proutěný koš s plátnem, svázaný ranec, klobouk
    g.push().t(0.62, o.broken ? 0.31 : 0.54, -0.14);
    rot(
      g,
      [
        [0.12, 0],
        [0.155, 0.08],
        [0.165, 0.16],
        [0.18, 0.17],
        [0.15, 0.17]
      ],
      (p, u, v) => ((Math.round(u * 16) + Math.round(v * 4)) % 2 ? C('#a5804a') : C('#7a5a30')),
      { seg: 16, flat: true }
    );
    rot(
      g,
      [
        [0.15, 0.155],
        [0.08, 0.2],
        [0, 0.215]
      ],
      p => (Math.floor(p[0] * 26 + 40) % 3 ? C('#d2cbb4') : C('#b5382e')),
      { seg: 10 }
    );
    pipe(
      g,
      arc(0, 0, 0.165, 0, PI, 8).map(([x, y]) => [x, 0.16 + y * 0.9, 0] as V3),
      0.011,
      '#7a5a30',
      { seg: 4 }
    );
    g.pop();
    if (!o.broken) {
      g.push().t(-0.42, 0.805, -0.1).ry(0.4);
      rot(
        g,
        [
          [0.17, 0],
          [0.175, 0.012],
          [0.1, 0.02],
          [0.095, 0.09],
          [0.06, 0.105],
          [0, 0.09]
        ],
        (p, u, v) => (p[1] > 0.018 && p[1] < 0.05 ? C('#1d1a18') : C('#5f5a4a')),
        { seg: 12, both: true }
      );
      g.pop();
    }
    g.push().t(0.02, 0, 0.32);
    blob(g, 0.24, 0.21, 0.17, p => dk('#8a7a5a', 0.75 + 0.45 * nz(p[0] * 6 + s, p[1] * 5, p[2] * 6)), { seg: 11, n: 7, amp: 0.2, s, half: true });
    for (const a of [0.2, 1.7])
      pipe(
        g,
        Array.from({ length: 9 }, (_, i) => {
          const t = (i / 8) * PI;
          return [Math.cos(t) * 0.25 * Math.cos(a), Math.sin(t) * 0.22, Math.cos(t) * 0.18 * Math.sin(a)] as V3;
        }),
        0.012,
        '#4a3420',
        { seg: 4 }
      );
    g.pop();
    // jmenovka na provázku
    ob(g, 0.3, 0.1, 0.42, 0.17, 0.12, '#d8cfae');
  },
  pokladna(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      D = fosna('#74452a', s, 1, 0.3),
      DS = fosna('#8f5c34', s + 3, 1, 0.3),
      z = -0.08,
      d = 0.74,
      W = 1.9,
      zF = z + d / 2,
      H = 1.96;
    // budka: sokl, kazetové dřevo, plná záda a boky, římsa
    kr(g, 0, 0, z, W + 0.02, 0.1, d + 0.02, '#2b1a12');
    kv(g, 0, 0.1, z, W, 0.86, d, D, { b: 0.015 });
    vypln(g, 0, z, W - 0.06, d - 0.06, 0.25, 0.95);
    kv(g, 0, 0.1, z - d / 2 + 0.03, W, H - 0.1, 0.05, D, { b: 0.01 });
    for (const x of [-1, 1]) {
      kv(g, x * (W / 2 - 0.03), 0.96, z, 0.06, H - 0.96, d, D, { b: 0.012 });
      g.push()
        .t(x * (W / 2 + 0.002), 0, z)
        .ry((x * PI) / 2);
      for (const y of [0.2, 1.08])
        (ob(g, -0.27, y, 0.27, y + (y < 1 ? 0.62 : 0.74), 0.0, '#8f5c34', 0, 0.8),
          ob(g, -0.2, y + 0.07, 0.2, y + (y < 1 ? 0.55 : 0.67), 0.004, '#5a321c', 0, 0.8));
      g.pop();
    }
    kv(g, 0, H - 0.02, z + 0.02, W + 0.08, 0.1, d + 0.1, DS, { b: 0.03 });
    kr(g, 0, H - 0.05, z, W - 0.06, 0.03, d - 0.04, '#33201a');
    for (let i = 0; i < 4; i++) kv(g, -0.705 + i * 0.47, 0.2, zF, 0.42, 0.68, 0.02, DS, { b: 0.02 });
    for (let i = 0; i < 4; i++) ob(g, -0.705 + i * 0.47 - 0.13, 0.3, -0.705 + i * 0.47 + 0.13, 0.78, zF + 0.024, '#5a321c', 0, 0.75);
    // čelo nad pultem: dvě okna, uprostřed sloupek; uvnitř teplé světlo
    const [k, e] = zar('#ffc878', 0.3, 0.38);
    ob(g, -W / 2 + 0.05, 0.97, W / 2 - 0.05, 1.6, zF - 0.24, on ? dk(k, 0.75) : '#3a2c20', on ? e : 0);
    for (const x of [-0.92, 0, 0.92]) kv(g, x, 0.96, zF - 0.03, 0.08, 0.68, 0.06, DS, { b: 0.012 });
    kv(g, 0, 1.6, zF - 0.04, W, 0.36, 0.08, D, { b: 0.012 });
    // mosazná mříž levého okna s půlkruhovým otvorem, pravé zatažené záclonkou
    for (let i = 0; i < 7; i++) {
      const x = -0.86 + i * 0.133,
        a = Math.abs(x + 0.46) < 0.16;
      nos(g, [x, a ? 1.17 : 0.97, zF - 0.03], [x, 1.6, zF - 0.03], 0.016, 0.016, MOS, { cap: false, e: LESK });
    }
    for (const y of [1.3, 1.45]) nos(g, [-0.88, y, zF - 0.03], [-0.04, y, zF - 0.03], 0.014, 0.014, MOS, { cap: false, e: LESK });
    pipe(
      g,
      arc(-0.46, 0.99, 0.18, 0, PI, 8).map(([x, y]) => [x, y, zF - 0.025] as V3),
      0.016,
      MOS,
      { seg: 5, e: LESK }
    );
    if (o.broken)
      for (let i = 0; i < 5; i++)
        t3(
          g,
          [0.1 + i * 0.15, 0.97, zF - 0.04],
          [0.24 + i * 0.15, 0.97, zF - 0.04],
          [0.15 + i * 0.16, 1.1 + 0.12 * (i % 2), zF - 0.04],
          '#8fa9a8',
          undefined,
          undefined,
          -0.9
        );
    else
      patch(
        g,
        14,
        2,
        (u, v) => [0.05 + u * 0.82, 0.98 + v * 0.62, zF - 0.06 + (Math.round(u * 14) % 2 ? 0.02 : -0.012)],
        (p, u, v) => dk('#7a8f7a', (Math.round(u * 14) % 2 ? 1.1 : 0.6) * lp(0.85, 1.05, v)),
        { flat: true, both: true }
      );
    ob(g, 0.24, 1.18, 0.68, 1.34, zF - 0.025, '#d8d0b4');
    g.push().t(0.46, 1.215, zF - 0.02);
    napis(g, 'ОБЕД', 0.09, '#8f2a20', { t: 0.02, gap: 1.5 });
    g.pop();
    // kde se odbavuje teď: karton přivázaný na mříž, psaný rukou
    if (o.txt) {
      g.push()
        .t(-0.45, 1.06, zF + 0.012)
        .rz(-0.045);
      kv(g, 0, 0, 0, 0.78, 0.46, 0.012, '#a98d62');
      ob(g, -0.37, 0.02, 0.37, 0.44, 0.0135, '#c2a679');
      for (const x of [-0.3, 0.3]) nos(g, [x, 0.43, 0.004], [x * 0.93, 0.55, -0.03], 0.008, 0.008, '#5a4a34', { cap: false });
      g.push().t(0, 0.29, 0.016);
      napis(g, 'КАССА', 0.085, '#2a2420', { t: 0.017, gap: 1.3 });
      g.pop();
      g.push().t(0, 0.165, 0.016);
      napis(g, o.txt, 0.085, '#2a2420', { t: 0.017, gap: 1.2 });
      g.pop();
      if (o.txt === 'ТАМ') {
        nos(g, [-0.24, 0.085, 0.016], [0.24, 0.085, 0.016], 0.018, 0.004, '#8f2a20', { cap: false });
        for (const y of [0.03, 0.14]) nos(g, [0.14, y, 0.016], [0.25, 0.085, 0.016], 0.018, 0.004, '#8f2a20', { cap: false });
      }
      g.pop();
    }
    // pult s mosaznou miskou na peníze, jízdenky, vývěsní štít
    kv(g, 0, 0.93, zF + 0.06, W + 0.04, 0.045, 0.22, fosna('#9a6a3c', s, 0, 0.4), { b: 0.014 });
    g.push().t(-0.46, 0.976, zF + 0.07);
    rot(
      g,
      [
        [0.09, 0],
        [0.1, 0.012],
        [0.06, 0.004],
        [0, 0.003]
      ],
      MOS,
      { seg: 12, e: LESK }
    );
    for (let i = 0; i < 3; i++) kr(g, -0.02 + i * 0.022, 0.006, 0.01 - i * 0.01, 0.02, 0.006, 0.02, '#e0c060');
    g.pop();
    for (let i = 0; i < 3; i++)
      kr(g, 0.3 + i * 0.05, 0.976, zF + 0.09 + (i % 2) * 0.02, 0.07, 0.006, 0.035, ['#c9a86a', '#7ab0a8', '#d89a8a'][i], { ry: 0.4 * i });
    const [bk, be] = zar('#ffe0a0', 0.34, 0.42);
    kv(g, 0, 1.64, zF, 1.5, 0.28, 0.05, '#1f3f5a', { b: 0.015 });
    ob(g, -0.71, 1.67, 0.71, 1.89, zF + 0.053, on ? '#17324a' : '#1f3f5a');
    g.push().t(0, 1.7, zF + 0.058);
    napis(g, 'КАССА', 0.16, on ? bk : '#d8d0b0', { t: 0.036, gap: 2.6, e: on ? be : 0 });
    g.pop();
  },
  vaha(g, r, o) {
    const s = r.f(0, 40),
      Z = nater('#3f6a5a', s, 0.16, 0.3),
      ZL = '#c9a040';
    // plošina s ryhovaným plechem, litinový sloup s hlavicí
    kv(g, 0, 0.03, 0.08, 0.72, 0.13, 0.78, Z, { b: 0.03 });
    for (const x of [-0.3, 0.3]) for (const z of [-0.24, 0.4]) kr(g, x, 0, z, 0.09, 0.04, 0.09, '#1d211f');
    kv(g, 0, 0.16, 0.14, 0.6, 0.025, 0.56, '#7a7d76', { b: 0.008, e: -0.3 });
    for (let i = 0; i < 7; i++) kr(g, 0, 0.185, -0.08 + i * 0.075, 0.54, 0.008, 0.022, '#a5a89f');
    krHran(g, 0.16, 0.32, 0.34, 0.2, Z, 2, 0.24, 0.16);
    g.push().t(0, 0, -0.24);
    krHran(g, 0.1, 0.34, 0.3, 0.2, Z, 2);
    rot(
      g,
      [
        [0.1, 0.34],
        [0.115, 0.36],
        [0.08, 0.4],
        [0.065, 0.5],
        [0.055, 0.8],
        [0.07, 0.86],
        [0.1, 0.89],
        [0.1, 0.92]
      ],
      (p, u) => dk(Z(p), Math.round(u * 12) % 2 ? 1.08 : 0.8),
      { seg: 12 }
    );
    for (const y of [0.37, 0.875]) obruc(g, y, 0.112, 0.012, ZL, { n: 12, e: LESK });
    g.pop();
    // kulatý ciferník čelem do haly, vzadu plechový kryt
    g.push().t(0, 1.14, -0.2);
    valec(g, [0, 0, -0.1], [0, 0, 0.05], 0.27, Z, 22);
    pipe(
      g,
      Array.from({ length: 23 }, (_, i) => [Math.cos((i / 22) * TAU) * 0.262, Math.sin((i / 22) * TAU) * 0.262, 0.05] as V3),
      0.022,
      ZL,
      { seg: 5, e: LESK }
    );
    g.t(0, 0, 0.055);
    disc(g, 0.245, o.broken ? '#8a8672' : '#e0d8bc', { seg: 22 });
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU,
        d = i % 5 == 0;
      pas(
        g,
        [Math.cos(a) * (d ? 0.165 : 0.195), Math.sin(a) * (d ? 0.165 : 0.195)],
        [Math.cos(a) * 0.225, Math.sin(a) * 0.225],
        d ? 0.02 : 0.01,
        0.003,
        d ? '#8f2a20' : '#2a241c'
      );
    }
    const a = o.broken ? 2.6 : 0.9 + (r.seed % 5) * 0.3;
    pas(g, [-Math.sin(a) * 0.06, -Math.cos(a) * 0.06], [Math.sin(a) * 0.19, Math.cos(a) * 0.19], 0.02, 0.008, '#a5281f');
    g.push().t(0, 0, 0.01);
    disc(g, 0.028, ZL, { seg: 8, e: LESK });
    g.pop();
    if (o.broken)
      for (let i = 0; i < 5; i++) pas(g, [0.05, 0.03], [0.05 + Math.cos(i * 1.3) * 0.18, 0.03 + Math.sin(i * 1.3) * 0.18], 0.008, 0.012, '#3a382f');
    g.pop();
    // ozdobný štítek nahoře, madlo, otvor na mince, bedýnka na plošině
    g.push().t(0, 1.4, -0.21);
    ext(
      g,
      [
        [-0.13, 0],
        [0.13, 0],
        [0.1, 0.03],
        [0, 0.05],
        [-0.1, 0.03]
      ],
      0.04,
      ZL,
      '#8a6a24',
      { e: LESK }
    );
    g.pop();
    for (const m of [-1, 1])
      pipe(
        g,
        [
          [m * 0.05, 0.72, -0.2],
          [m * 0.21, 0.74, -0.18],
          [m * 0.21, 0.74, -0.06]
        ],
        0.014,
        ZL,
        { seg: 5, e: LESK }
      );
    kv(g, 0, 0.58, -0.17, 0.12, 0.1, 0.05, ZL, { b: 0.01, e: LESK });
    kr(g, 0, 0.605, -0.142, 0.05, 0.012, 0.006, '#14110d');
    if (!o.broken) {
      kv(g, 0.02, 0.195, 0.16, 0.36, 0.22, 0.28, fosna('#9a7444', s), { b: 0.012, ry: 0.2 });
      for (const m of [-1, 1]) kr(g, 0.02 + m * 0.1, 0.195, 0.16, 0.035, 0.225, 0.29, '#5a4228', { ry: 0.2 });
    }
  },
  // ═════════════ obchod ═════════════
  pult_obchod(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7f5a38', s, 0, 0.25),
      zF = 0.24,
      zB = -0.36,
      H = 0.9,
      W = 2.9;
    // sokl, plná záda s poličkami, prosklené čelo v kovovém rámu
    kr(g, 0, 0, -0.06, W - 0.04, 0.12, 0.56, '#2a2622');
    kv(g, 0, 0.12, -0.06, W, 0.16, 0.6, nater('#c2bda6', s, 0.1, 0.25), { b: 0.012 });
    kv(g, 0, 0.12, zB, W, H - 0.12, 0.03, D, { b: 0.006 });
    for (const x of [-W / 2 + 0.02, W / 2 - 0.02]) kv(g, x, 0.28, -0.06, 0.04, H - 0.28, 0.6, D, { b: 0.01 });
    for (const x of [-0.48, 0.48]) kr(g, x, 0.28, -0.06, 0.02, H - 0.28, 0.56, '#8a8d88');
    kr(g, 0, 0.58, -0.08, W - 0.06, 0.02, 0.5, '#8fa5a2', { e: -0.6 });
    vod(g, -W / 2 + 0.04, zB + 0.02, W / 2 - 0.04, zF - 0.02, 0.285, '#b5b09a');
    ob(g, -W / 2 + 0.04, 0.28, W / 2 - 0.04, H, zB + 0.034, '#8a7a5a');
    for (let i = 0; i <= 3; i++)
      nos(g, [-W / 2 + 0.03 + (i * (W - 0.06)) / 3, 0.28, zF], [-W / 2 + 0.03 + (i * (W - 0.06)) / 3, H, zF], 0.035, 0.035, CHR, {
        cap: false,
        e: LESK
      });
    for (const y of [0.29, H - 0.01]) nos(g, [-W / 2, y, zF], [W / 2, y, zF], 0.035, 0.035, CHR, { cap: false, e: LESK });
    // jedno sklo rozbité, na celých jen odlesky, ať je vidět dovnitř
    for (let i = 0; i < 3; i++) {
      const x = -0.965 + i * 0.965;
      if (o.broken && i == 1) {
        for (let q = 0; q < 5; q++)
          t3(
            g,
            [x - 0.44 + q * 0.18, 0.3, zF],
            [x - 0.3 + q * 0.18, 0.3, zF],
            [x - 0.4 + q * 0.19, 0.4 + 0.1 * (q % 2), zF],
            '#a5bcba',
            undefined,
            undefined,
            -0.9
          );
        continue;
      }
      for (const [q, w2] of [
        [-0.28, 0.07],
        [-0.16, 0.025]
      ])
        pas(g, [x + q, 0.31], [x + q + 0.2, 0.88], w2, zF + 0.004, '#a9c2c0', -0.95);
    }
    // zboží: pyramida konzerv, mýdla, chleby, láhve mléka
    const kon = (x: number, y: number, z: number, c: Cl) => {
      valec(g, [x, y, z], [x, y + 0.11, z], 0.045, '#c2c6c0', 7, { e: LESK });
      rot(
        g.push().t(x, y, z),
        [
          [0.047, 0.02],
          [0.047, 0.09]
        ],
        c,
        { seg: 7 }
      );
      g.pop();
    };
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 4 - k; i++) kon(-1.24 + i * 0.105 + k * 0.052, 0.6 + k * 0.112, 0.06, ['#3f7a9a', '#c2342a'][(i + k) % 2]);
    for (let i = 0; i < 6; i++) kon(-1.3 + i * 0.13, 0.288, 0.04 - (i % 2) * 0.12, '#b8862c');
    for (let i = 0; i < 4; i++)
      polstar(g, -0.32 + i * 0.2, 0.6, 0.02, 0.16, 0.11, 0.32, p => mx('#6a3a1c', '#b8743a', sst(0.02, 0.1, p[1])), { r: 0.05 });
    for (let i = 0; i < 5; i++) kr(g, -0.36 + i * 0.17, 0.288, 0.05, 0.13, 0.07 + 0.07 * (i % 2), 0.12, ['#d8b0a0', '#a9c2a0', '#d8cf9a'][i % 3]);
    for (let i = 0; i < 6; i++)
      lahev(g, 0.62 + i * 0.13, 0.288, 0.04 - (i % 2) * 0.1, 0.25, '#dcdcd0', { r: 0.042, seg: 7, vicko: i % 2 ? '#8aa8b8' : '#c9b04a' });
    for (let i = 0; i < 3; i++) kv(g, 0.72 + i * 0.28, 0.6, 0.02, 0.22, 0.13, 0.2, ['#c9803a', '#4a7a5a', '#b8b09a'][i], { b: 0.01, ry: 0.1 });
    // dřevěná deska pultu
    kv(g, 0, H, -0.06, W + 0.06, 0.045, 0.68, D, { b: 0.014 });
    const Y = H + 0.046;
    // miskové váhy: smaltované tělo, ručičkový štít, dvě mosazné misky, závaží
    g.push().t(-0.86, Y, -0.04);
    kv(g, 0, 0, 0, 0.42, 0.07, 0.2, '#3f7a8a', { b: 0.03, e: -0.4 });
    ext(
      g.push().t(0, 0.06, 0.04),
      [
        [-0.1, 0],
        [0.1, 0],
        [0.13, 0.17],
        [0, 0.22],
        [-0.13, 0.17]
      ],
      0.07,
      '#3f7a8a',
      '#2f5f6a'
    );
    ob(g, -0.085, 0.08, 0.085, 0.17, 0.004, '#e0d8bc');
    pas(g, [0, 0.05], [0.03, 0.165], 0.01, 0.008, '#a5281f');
    g.pop();
    for (const m of [-1, 1]) {
      nos(g, [m * 0.16, 0.06, 0], [m * 0.16, 0.14 + m * 0.014, 0], 0.03, 0.03, CHR, { e: LESK });
      g.push().t(m * 0.2, 0.145 + m * 0.014, 0);
      rot(
        g,
        [
          [0.03, 0],
          [0.12, 0.02],
          [0.135, 0.035],
          [0.11, 0.026],
          [0, 0.012]
        ],
        MOS,
        { seg: 13, e: -0.5 }
      );
      g.pop();
    }
    for (let i = 0; i < 3; i++)
      valec(g, [0.34 + i * 0.065, 0, 0.05], [0.34 + i * 0.065, 0.075 - i * 0.016, 0.05], 0.028 - i * 0.004, '#8a8d88', 7, { e: LESK });
    valec(g, [0.2, 0.175, 0], [0.2, 0.235, 0], 0.032, '#8a8d88', 7, { e: LESK });
    for (let i = 0; i < 4; i++) kr(g, -0.24 + i * 0.03, 0.15 + (i % 2) * 0.02, -0.03 + (i % 3) * 0.03, 0.05, 0.035, 0.045, '#c9a04a', { ry: i });
    g.pop();
    // počítadlo, balicí papír v roli, zabalený balíček
    g.push().t(0.1, Y, 0.06).ry(0.12);
    for (const z of [-0.12, 0.12]) kr(g, 0, 0, z, 0.42, 0.035, 0.02, '#5a3218');
    for (const x of [-0.2, 0.2]) kr(g, x, 0, 0, 0.02, 0.035, 0.24, '#5a3218');
    for (let i = 0; i < 5; i++) {
      const z = -0.08 + i * 0.04;
      nos(g, [-0.19, 0.02, z], [0.19, 0.02, z], 0.006, 0.006, '#8a8d88', { cap: false });
      // korálky po hromádkách: vlevo, uprostřed tmavé, vpravo
      const L = 0.05 + 0.03 * ((i * 3) % 4);
      kr(g, -0.185 + L / 2, 0.004, z, L, 0.032, 0.03, '#c98a4a');
      kr(g, -0.0, 0.004, z, 0.05, 0.032, 0.03, '#1d1613');
      kr(g, 0.185 - (0.2 - L) / 2, 0.004, z, 0.2 - L, 0.032, 0.03, '#c98a4a');
    }
    g.pop();
    valec(g, [0.62, Y + 0.075, -0.2], [1.12, Y + 0.075, -0.2], 0.065, '#b59a6a', 10);
    vod(g, 0.64, -0.14, 1.1, 0.12, Y + 0.004, '#c2a878');
    kv(g, 1.24, Y, 0.06, 0.24, 0.12, 0.17, '#b59a6a', { b: 0.012, ry: -0.2 });
    kr(g, 1.24, Y, 0.06, 0.014, 0.124, 0.176, '#e0d8c0', { ry: -0.2 });
    kr(g, 1.24, Y, 0.06, 0.246, 0.124, 0.012, '#e0d8c0', { ry: -0.2 });
    if (o.broken) debris(g, r, 9, 0.6, 0.12, 0.05, ['#a5bcba', '#c2c6c0']);
  },
  mrazak(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#d2d6d2', s, 0.07, 0.25),
      W = 1.92,
      d = 0.88,
      H = 0.86;
    // bílá truhla s modrým pruhem, mřížka agregátu, jinovatka u okraje
    kr(g, 0, 0, 0, W - 0.1, 0.09, d - 0.1, '#1d2022');
    for (let S = 0; S < 4; S++)
      strana(g, W, d, S, g => {
        const L = S % 2 ? d : W;
        pn(g, [-L / 2, 0.09, 0], [L / 2, 0.09, 0], [L / 2, H, 0], [-L / 2, H, 0], Math.round(L * 5), 5, p =>
          mx(B(p), '#e8f0f2', 0.7 * sst(0.72, 0.86, p[1] + 0.1 * nz(p[0] * 6 + S, s)))
        );
        ob(g, -L / 2 + 0.004, 0.58, L / 2 - 0.004, 0.7, 0.003, '#2f7aa5');
        if (S % 2 == 0) {
          for (let i = 0; i < 5; i++) ob(g, L / 2 - 0.62, 0.16 + i * 0.05, L / 2 - 0.12, 0.185 + i * 0.05, 0.004, '#2a3032');
          g.push().t(-0.38, 0.6, 0.007);
          napis(g, 'РЫБА', 0.08, '#e8ecea', { t: 0.018, gap: 1.6 });
          g.pop();
        }
      });
    // okraj, vnitřek: studené světlo ode dna, ryby a balíčky pod ledem
    const t = 0.09,
      iw = W - 2 * t,
      id = d - 2 * t,
      [k, e] = zar('#8fd0ff', 0.26, 0.4);
    for (const [x, z, w2, d2] of [
      [0, d / 2 - t / 2, W, t],
      [0, -d / 2 + t / 2, W, t],
      [-W / 2 + t / 2, 0, t, id],
      [W / 2 - t / 2, 0, t, id]
    ])
      kv(g, x, H - 0.02, z, w2, 0.05, d2, '#c9d2d2', { b: 0.01, e: -0.3 });
    for (let S = 0; S < 4; S++) {
      const L = S % 2 ? id : iw,
        N = (S % 2 ? iw : id) / 2;
      g.push().ry((S * PI) / 2);
      q4(
        g,
        [-L / 2, 0.42, -N],
        [L / 2, 0.42, -N],
        [L / 2, H, -N],
        [-L / 2, H, -N],
        on ? k : '#4a6068',
        undefined,
        on ? dk(k, 0.5) : '#7f9298',
        undefined,
        on ? e : 0
      );
      g.pop();
    }
    vod(g, -iw / 2, -id / 2, iw / 2, id / 2, 0.44, on ? k : '#3f545c', on ? e : 0);
    vypln(g, 0, 0, iw, id, 0.12, 0.42, '#5a6a70', 0.15);
    const ryba = (x: number, y: number, z: number, L: number, a: number, c: Cl) => {
      g.push().t(x, y, z).ry(a);
      patch(
        g,
        6,
        5,
        (u, v) => {
          const q = [0.05, 0.62, 1, 0.8, 0.3, 0.16][Math.round(v * 5)],
            b = u * TAU;
          return [(v - 0.5) * L, Math.sin(b) * 0.035 * q + 0.03, Math.cos(b) * L * 0.13 * q];
        },
        p => mx(c, '#dfe6e6', sst(0.03, 0.0, p[1])),
        { wrap: true, e: -0.6 }
      );
      for (const m of [-1, 1])
        t3(g, [L * 0.42, 0.035, 0], [L * 0.6, 0.035, m * L * 0.12 + L * 0.06 * m], [L * 0.6, 0.035, 0], dk(c, 0.8), undefined, undefined, -0.4);
      kr(g, -L * 0.36, 0.045, L * 0.05, 0.014, 0.014, 0.014, '#14181a');
      g.pop();
    };
    for (let i = 0; i < 6; i++)
      ryba(-0.62 + i * 0.13, 0.45 + (i % 2) * 0.035, r.f(-0.12, 0.12), r.f(0.36, 0.46), 1.35 + r.f(-0.3, 0.3), i % 3 ? '#7a929a' : '#a56a5a');
    for (let i = 0; i < 6; i++)
      kv(
        g,
        0.34 + (i % 3) * 0.2,
        0.45 + (i > 2 ? 0.1 : 0),
        -0.14 + (i % 2) * 0.26 - (i > 2 ? 0.03 : 0),
        0.18,
        0.1,
        0.22,
        ['#c2d0d8', '#d8a0a0', '#e0dcc8'][i % 3],
        { b: 0.012, ry: r.f(-0.2, 0.2) }
      );
    // posuvná skla: jedno odsunuté, druhé popraskané námrazou
    const sklo = (x0: number, x1: number, y: number) => {
      for (const [a, b, c, f] of [
        [x0, -id / 2, x1, -id / 2 + 0.03],
        [x0, id / 2 - 0.03, x1, id / 2],
        [x0, -id / 2, x0 + 0.035, id / 2],
        [x1 - 0.035, -id / 2, x1, id / 2]
      ])
        kr(g, (a + c) / 2, y, (b + f) / 2, c - a, 0.022, f - b, '#a9b2b0', { e: LESK });
      for (let i = 0; i < 3; i++)
        q4(
          g,
          [x0 + 0.1 + i * 0.13, y + 0.018, id / 2 - 0.04],
          [x0 + 0.14 + i * 0.13, y + 0.018, id / 2 - 0.04],
          [x0 + 0.34 + i * 0.13, y + 0.018, -id / 2 + 0.04],
          [x0 + 0.3 + i * 0.13, y + 0.018, -id / 2 + 0.04],
          '#c2dbe4',
          undefined,
          undefined,
          undefined,
          -1
        );
      // jinovatka v rozích
      for (const [cx, cz, sx, sz] of [
        [x0 + 0.035, id / 2 - 0.03, 1, -1],
        [x1 - 0.035, -id / 2 + 0.03, -1, 1],
        [x0 + 0.035, -id / 2 + 0.03, 1, 1]
      ])
        for (let i = 0; i < 3; i++) {
          const A: V3 = [cx, y + 0.017, cz],
            B: V3 = [cx + sx * r.f(0.08, 0.2), y + 0.017, cz + sz * 0.05 * i],
            Q: V3 = [cx + sx * 0.05 * i, y + 0.017, cz + sz * r.f(0.08, 0.2)];
          sx * sz > 0 ? t3(g, A, Q, B, '#e4eef2') : t3(g, A, B, Q, '#e4eef2');
        }
    };
    if (!o.broken) sklo(-iw / 2, 0.0, H + 0.006);
    sklo(0.12, iw / 2, H + 0.03);
    // rampouchy a cenovka
    for (let i = 0; i < 9; i++) {
      const x = -0.85 + i * 0.2 + r.f(-0.04, 0.04),
        l = r.f(0.04, 0.12);
      t3(
        g,
        [x - 0.018, H - 0.01, d / 2 + 0.012],
        [x, H - 0.01 - l, d / 2 + 0.016],
        [x + 0.018, H - 0.01, d / 2 + 0.012],
        '#d2e6ee',
        undefined,
        undefined,
        -0.9
      );
    }
    kv(g, 0.62, 0.36, d / 2, 0.2, 0.13, 0.012, '#e0d8bc', { b: 0.004 });
  },
  kasa(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7a5230', s, 1, 0.25),
      K = nater('#a9b0a0', s, 0.08, 0),
      Y = 0.8;
    // dřevěná kabinka s poličkou
    kv(g, 0, 0, 0, 0.88, 0.09, 0.76, '#2a1c14', { b: 0.01 });
    kv(g, 0, 0.09, 0, 0.86, Y - 0.12, 0.74, D, { b: 0.016 });
    vypln(g, 0, 0, 0.8, 0.68, 0.2, 0.75);
    for (const x of [-0.215, 0.215])
      (kv(g, x, 0.16, 0.37, 0.38, 0.52, 0.018, fosna('#946238', s, 1, 0.3), { b: 0.016 }),
        ob(g, x - 0.12, 0.24, x + 0.12, 0.6, 0.392, '#5f3a20', 0, 0.8));
    kv(g, 0, Y - 0.03, 0, 0.96, 0.045, 0.84, fosna('#9a6e40', s, 0, 0.3), { b: 0.014 });
    // mechanická kasa: zásuvka na peníze, klávesy v řadách, okénka s čísly, klika
    g.push()
      .t(0.02, Y + 0.015, -0.06)
      .ry(0.06);
    kv(g, 0, 0, 0, 0.56, 0.1, 0.5, K, { b: 0.014 });
    kv(g, 0, 0.012, o.broken ? 0.4 : 0.254, 0.48, 0.075, o.broken ? 0.3 : 0.014, dk('#a9b0a0', 0.8), { b: 0.006, top: '#2a2622' });
    valec(g, [0, 0.05, o.broken ? 0.55 : 0.268], [0, 0.05, o.broken ? 0.565 : 0.283], 0.02, CHR, 7, { e: LESK });
    profil(
      g,
      0,
      0.54,
      [
        [0.24, 0.1],
        [0.23, 0.14],
        [0.04, 0.26],
        [0.0, 0.38],
        [-0.12, 0.4],
        [-0.24, 0.38],
        [-0.24, 0.1]
      ],
      K,
      dk('#a9b0a0', 0.85)
    );
    svah(g, 0.14, 0.232, 0.26, 0.042, (g, L) => {
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 7; i++) {
          const c: Cl = i == 6 ? (k ? '#c2342a' : '#c99a26') : (i + k) % 2 ? '#e0dcc8' : '#26282a';
          valec(g, [-0.195 + i * 0.063, L * (0.14 + k * 0.23), 0.0], [-0.195 + i * 0.063, L * (0.14 + k * 0.23) + 0.006, 0.026], 0.021, c, 6);
        }
    });
    svah(g, 0.262, 0.038, 0.38, 0.0, (g, L) => {
      ob(g, -0.2, L * 0.18, 0.2, L * 0.82, 0.005, '#14171a', -0.8);
      for (let i = 0; i < 4; i++) {
        ob(g, -0.17 + i * 0.09, L * 0.24, -0.1 + i * 0.09, L * 0.76, 0.008, i > 1 ? '#b3281f' : '#e8e2cc');
        g.push().t(-0.135 + i * 0.09, L * 0.3, 0.011);
        napis(g, String((r.seed * (i + 3) + i) % 10), L * 0.38, i > 1 ? '#e8e2cc' : '#1a1714', { t: 0.012 });
        g.pop();
      }
    });
    kv(g, 0, 0.395, -0.12, 0.44, 0.045, 0.14, dk('#a9b0a0', 0.9), { b: 0.015 });
    // klika vpravo, páska účtenky
    valec(g, [0.27, 0.2, -0.06], [0.33, 0.2, -0.06], 0.05, '#5f625d', 9);
    nos(g, [0.325, 0.2, -0.06], [0.325, 0.33, 0.03], 0.022, 0.03, CHR, { e: LESK });
    valec(g, [0.325, 0.33, 0.03], [0.4, 0.33, 0.03], 0.022, '#1d1a18', 7);
    patch(
      g,
      1,
      7,
      (u, v) => [
        -0.2 + u * 0.07,
        v < 0.4 ? 0.36 + 0.05 * Math.sin(v * 6) : lp(0.4, 0.13, (v - 0.4) / 0.6),
        v < 0.4 ? -0.02 + v * 0.35 : 0.12 + (v - 0.4) * 0.26
      ],
      (p, u, v) => (Math.round(v * 7) % 2 ? C('#e0dac6') : C('#c9c3ae')),
      { both: true, flat: true }
    );
    g.pop();
    // miska s drobnými, hřebík s účtenkami, blok
    g.push().t(-0.36, Y + 0.015, 0.28);
    rot(
      g,
      [
        [0.05, 0],
        [0.09, 0.02],
        [0.08, 0.02],
        [0, 0.006]
      ],
      '#3f7a8a',
      { seg: 10 }
    );
    for (let i = 0; i < 4; i++) kr(g, -0.02 + i * 0.016, 0.012, 0.01 * (i % 2), 0.024, 0.008, 0.024, '#c9a04a');
    g.pop();
    nos(g, [0.4, Y + 0.015, 0.3], [0.4, Y + 0.17, 0.3], 0.008, 0.008, CHR);
    for (let i = 0; i < 4; i++) kr(g, 0.4, Y + 0.03 + i * 0.02, 0.3, 0.07, 0.006, 0.05, '#d8d2ba', { ry: i * 0.7 });
  },
  // ═════════════ loď ═════════════
  kormidlo(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      D = fosna('#7a4626', s, 1, 0.35),
      DT = fosna('#a5703a', s + 4, 1, 0.45);
    // dřevěný rošt na podlaze
    vod(g, -0.46, -0.46, 0.46, 0.46, 0.008, '#1c1511');
    for (let i = 0; i < 7; i++) {
      const k = -0.42 + i * 0.14;
      kr(g, k, 0, 0, 0.05, 0.034, 0.94, hx(fosna('#8a6038', s + i, 2)([k, 0.03, 0.1])));
      if (i % 2 == 0) kr(g, 0, 0.012, k, 0.94, 0.034, 0.05, hx(fosna('#9a6c40', s + i + 9, 0)([0.1, 0.03, k])));
    }
    // stojan kormidla s mosaznými pásy a hřídelí
    kv(g, 0, 0.045, 0.02, 0.27, 0.93, 0.2, D, { b: 0.025 });
    vypln(g, 0, 0.02, 0.22, 0.16, 0.2, 0.9);
    for (const y of [0.09, 0.62]) kv(g, 0, y, 0.02, 0.292, 0.045, 0.222, MOS, { b: 0.008, e: LESK });
    g.push()
      .t(0, 0.86, o.broken ? 0.27 : 0.26)
      .rz(o.broken ? 0.5 : 0.12 + (r.seed % 5) * 0.12);
    if (o.broken) g.rx(-0.12);
    valec(g, [0, 0, -0.16], [0, 0, 0.055], 0.05, MOS, 9, { e: LESK });
    // věnec z dřevěných loukotí: dvě mosazné obruče na dřevěném prstenci
    const kruh = (R: number, z: number): V3[] =>
      Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * TAU) * R, Math.sin((i / 20) * TAU) * R, z]);
    pipe(g, kruh(0.315, 0), 0.036, (p: V3) => DT([p[0], p[1], 0]), { seg: 5 });
    pipe(g, kruh(0.315, 0.034), 0.013, '#d0a040', { seg: 4, e: LESK });
    for (let i = 0; i < 8; i++) {
      if (o.broken && i == 5) continue;
      const a = (i / 8) * TAU + PI / 2,
        P = (q: number): V3 => [Math.cos(a) * q, Math.sin(a) * q, 0];
      pipe(g, [P(0.05), P(0.13), P(0.2), P(0.3), P(0.36), P(0.41), P(0.465)], [0.02, 0.03, 0.018, 0.024, 0.017, 0.032, 0.02], i ? DT : '#d8d2bc', {
        seg: 5,
        cap: true
      });
    }
    g.push().t(0, 0, 0.03);
    rot2kol(g, 0.085, MOS);
    g.pop();
    g.pop();
    // kompas za kormidlem: osmiboký sloupek, červená a zelená koule, růžice pod sklem
    g.push().t(0, 0.045, -0.25);
    rot(
      g,
      [
        [0.19, 0],
        [0.19, 0.06],
        [0.14, 0.1],
        [0.125, 0.5],
        [0.14, 0.86],
        [0.18, 0.93]
      ],
      D,
      { seg: 8, flat: true }
    );
    for (const y of [0.12, 0.84]) obruc(g, y, 0.143, 0.012, MOS, { n: 10, e: LESK });
    for (const m of [-1, 1]) {
      nos(g, [m * 0.14, 0.96, 0], [m * 0.27, 0.96, 0], 0.035, 0.03, MOS, { e: LESK });
      g.push().t(m * 0.3, 1.03, 0);
      blob(g, 0.085, 0.085, 0.085, p => dk(m < 0 ? '#b3281f' : '#2f8a4a', 0.8 + p[1] * 4), { seg: 10, n: 6 });
      g.pop();
    }
    rot(
      g,
      [
        [0.18, 0.93],
        [0.2, 0.96],
        [0.2, 1.07],
        [0.185, 1.09],
        [0.165, 1.07]
      ],
      p => dk('#d0a040', 0.8 + 0.35 * nz(Math.atan2(p[2], p[0]) * 3, p[1] * 12, s)),
      { seg: 16, e: -0.45 }
    );
    {
      // růžice nakloněná k obsluze, svítí zeleně
      const [k, e] = zar('#c8ffd8', 0.34, 0.45);
      g.push()
        .t(0, 1.066, 0)
        .rx(-PI / 2);
      disc(g, 0.168, on ? k : '#d2cbb0', { seg: 16, e: on ? e : 0 });
      g.t(0, 0, 0.003).rz(0.5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          L = i % 2 ? 0.09 : 0.15,
          w = 0.028;
        t3(
          g,
          [Math.cos(a + PI / 2) * w, Math.sin(a + PI / 2) * w, 0],
          [Math.cos(a - PI / 2) * w, Math.sin(a - PI / 2) * w, 0],
          [Math.cos(a) * L, Math.sin(a) * L, 0],
          i == 0 ? '#c2342a' : '#1c2a2e'
        );
      }
      g.pop();
    }
    // mosazná poklice odklopená dozadu
    g.push().t(0, 1.08, -0.08).rx(-0.18);
    rot(
      g,
      [
        [0.165, 0],
        [0.145, 0.09],
        [0.08, 0.155],
        [0, 0.175]
      ],
      MOS,
      { seg: 12, e: -0.45, a0: 0, a1: PI, both: true }
    );
    g.pop();
    g.pop();
  },
  kajuta_postel(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      D = fosna('#74401f', s, 2, 0.35),
      DV = fosna('#8a5028', s + 3, 1, 0.35),
      BI = nater('#cfcdbd', s, 0.12, 0.25),
      L = 1.8;
    // skříň lůžka se zásuvkami z obou stran
    kr(g, 0, 0, 0, 0.84, 0.08, L - 0.06, '#1d1512');
    kv(g, 0, 0.08, 0, 0.92, 0.46, L, D, { b: 0.015 });
    vypln(g, 0, 0, 0.86, L - 0.08, 0.2, 0.54, '#3a2418', 0.2);
    for (const m of [-1, 1]) {
      g.push()
        .ry((m * PI) / 2)
        .t(0, 0, 0.46);
      for (let i = 0; i < 2; i++) {
        const x = (i - 0.5) * 0.86,
          ven = o.broken && m > 0 && i == 0;
        if (ven) {
          ob(g, x - 0.37, 0.14, x + 0.37, 0.46, 0.004, '#17100c');
          continue;
        }
        kv(g, x, 0.13, 0.008, 0.78, 0.34, 0.025, DV, { b: 0.012 });
        kv(g, x, 0.27, 0.024, 0.17, 0.045, 0.022, MOS, { b: 0.008, e: LESK });
      }
      // zábrana s prohnutým výkrojem
      g.t(0, 0.5, 0.0);
      ext(
        g,
        [
          [-0.9, 0],
          [0.9, 0],
          [0.9, 0.3],
          [0.62, 0.29],
          [0.48, 0.13],
          [-0.48, 0.13],
          [-0.62, 0.29],
          [-0.9, 0.3]
        ],
        0.035,
        D,
        '#5a3018'
      );
      g.pop();
    }
    // matrace, polštář, námořnická deka s pruhy
    polstar(g, 0, 0.53, 0, 0.82, 0.13, 1.76, '#c9c4ae', { r: 0.045 });
    polstar(g, 0, 0.655, -0.66, 0.6, 0.12, 0.34, p => dk('#e0dcca', 0.9 + 0.18 * nz(p[0] * 8 + s, p[2] * 8)), { r: 0.055 });
    if (o.broken) {
      const DE = (p: V3): C3 =>
        nz(p[0] * 5 + s, p[1] * 5, p[2] * 5) > 0.72 ? C('#b3322a') : dk('#24406a', 0.6 + 0.8 * nz(p[0] * 8, p[1] * 9, p[2] * 8 + s));
      g.push().t(-0.06, 0.65, 0.46);
      blob(g, 0.36, 0.14, 0.3, DE, { seg: 13, n: 6, amp: 0.34, s, half: true });
      g.pop();
      patch(
        g,
        6,
        6,
        (u, v) => [
          lp(0.1, 0.475, Math.min(1, v * 2)) + 0.014 * Math.sin(u * 9),
          v < 0.5 ? 0.73 - v * 0.04 : lp(0.7, 0.16, (v - 0.5) * 2),
          lp(-0.1, 0.36, u) + v * 0.05
        ],
        DE,
        { both: true }
      );
    } else {
      patch(
        g,
        12,
        9,
        (u, v) => {
          const x = (u - 0.5) * 0.92,
            z = lp(0.87, -0.42, v),
            k = Math.max(0, Math.abs(x) - 0.4);
          return [x > 0 ? Math.min(0.425, x) : Math.max(-0.425, x), 0.672 + 0.02 * nz(x * 6 + s, z * 5) - k * 1.7, z];
        },
        (p, u, v) => {
          const z = Math.round(v * 9);
          return z > 8 ? C('#d8d2bc') : z == 7 ? C('#b3322a') : dk('#24406a', 0.8 + 0.4 * nz(p[0] * 7 + s, p[2] * 7));
        }
      );
      // bílá kotva na dece
      g.push()
        .t(0, 0.698, 0.26)
        .rx(-PI / 2);
      for (const [a, b, w] of [
        [[0, -0.17], [0, 0.15], 0.035],
        [[-0.08, 0.1], [0.08, 0.1], 0.03],
        [[-0.13, -0.08], [-0.06, -0.16], 0.035],
        [[-0.06, -0.16], [0.06, -0.16], 0.035],
        [[0.06, -0.16], [0.13, -0.08], 0.035]
      ] as [V2, V2, number][])
        pas(g, a, b, w, 0, '#d8d2bc');
      g.pop();
    }
    // čelní přepážka s kulatým oknem a poličkou
    kv(g, 0, 0, -0.95, 0.98, 1.66, 0.07, BI, { b: 0.014 });
    for (const y of [0.62, 1.58]) kr(g, 0, y, -0.91, 0.96, 0.035, 0.02, '#74401f');
    for (const x of [-0.45, 0.45]) for (let i = 0; i < 4; i++) kr(g, x, 0.72 + i * 0.27, -0.912, 0.03, 0.03, 0.012, '#a5a290');
    for (const q of [1, -1]) {
      g.push().t(0, 1.2, q > 0 ? -0.912 : -0.988);
      if (q < 0) g.ry(PI).s(1, 1, 0.3);
      disc(g, 0.2, '#1d3a4a', { seg: 16, mid: on ? '#5f9ab0' : '#3f6a7a', e: -0.7 });
      t3(g, [-0.13, -0.05, 0.003], [0.02, 0.14, 0.003], [-0.08, 0.13, 0.003], '#8fb9c4', undefined, undefined, -0.8);
      pipe(
        g,
        Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * TAU) * 0.205, Math.sin((i / 16) * TAU) * 0.205, 0.012] as V3),
        0.026,
        MOS,
        { seg: 5, e: LESK }
      );
      if (q > 0)
        for (let i = 0; i < 4; i++)
          kr(g, Math.cos(i * 1.57 + 0.78) * 0.225, Math.sin(i * 1.57 + 0.78) * 0.225 - 0.025, 0.02, 0.05, 0.05, 0.03, '#d0a040', { e: LESK });
      g.pop();
    }
    kv(g, 0, 0.86, -0.85, 0.9, 0.03, 0.13, D, { b: 0.008 });
    knihy(g, r, -0.42, -0.14, 0.89, -0.8, 0.17, 0.1, ['#8f2a22', '#2f4f7a', '#b08a4a'], { plna: true });
    {
      const [k, e] = zar('#ffd890', 0.55, 0.45);
      nos(g, [0.32, 0.89, -0.84], [0.32, 1.02, -0.84], 0.03, 0.03, MOS, { e: LESK });
      g.push().t(0.32, 1.01, -0.84);
      rot(
        g,
        [
          [0.075, 0],
          [0.04, 0.1],
          [0, 0.11]
        ],
        on ? k : '#c9b88a',
        { seg: 9, e: on ? e : 0 }
      );
      g.pop();
    }
    // nožní stěna se záchranným kruhem
    kv(g, 0, 0, 0.9, 0.98, 0.86, 0.06, D, { b: 0.018 });
    kv(g, 0, 0.84, 0.9, 1.0, 0.05, 0.09, '#8a5028', { b: 0.018 });
    g.push().t(0, 0.46, 0.94);
    const N = 20;
    pipe(
      g,
      Array.from({ length: N + 1 }, (_, i) => [Math.cos((i / N) * TAU) * 0.225, Math.sin((i / N) * TAU) * 0.225, 0] as V3),
      0.062,
      (p: V3) => (Math.floor((Math.atan2(p[1], p[0]) / TAU + 1.0625) * 8) % 2 ? C('#e0dcca') : C('#c2342a')),
      { seg: 7 }
    );
    for (let i = 0; i < 4; i++) {
      const a = i * (PI / 2) + 0.4,
        b = a + 0.9;
      pipe(
        g,
        [
          [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.02],
          [Math.cos((a + b) / 2) * 0.315, Math.sin((a + b) / 2) * 0.315, 0.0],
          [Math.cos(b) * 0.28, Math.sin(b) * 0.28, 0.02]
        ],
        0.011,
        '#c9b88a',
        { seg: 3 }
      );
    }
    g.pop();
    // mosazná tyč se staženým závěsem
    pipe(
      g,
      [
        [-0.42, 0.86, 0.92],
        [-0.42, 1.55, 0.92],
        [-0.42, 1.55, -0.92]
      ],
      0.016,
      MOS,
      { seg: 5, e: LESK }
    );
    patch(
      g,
      16,
      4,
      (u, v) => [
        -0.42 + (Math.round(u * 16) % 2 ? 0.035 : -0.035) * (1.1 - 0.4 * v),
        lp(0.78, 1.53, v),
        lp(-0.89, -0.3 - 0.16 * Math.sin((1 - v) * PI), u)
      ],
      (p, u, v) => dk('#3a7a5a', (Math.round(u * 16) % 2 ? 1.15 : 0.62) * lp(0.8, 1.05, v)),
      { flat: true, both: true }
    );
    nos(g, [-0.46, 1.06, -0.88], [-0.46, 1.06, -0.46], 0.02, 0.05, '#d0a040');
  },
  hromada_siti(g, r, o) {
    const s = r.f(0, 40),
      // povrch hromady: u kolem dokola, v ke špičce
      P = (u: number, v: number, q = 0): V3 => {
        const a = -u * TAU,
          c = Math.cos(a),
          t = Math.sin(a),
          k = (Math.abs(c) ** 2.6 + Math.abs(t) ** 2.6) ** (-1 / 2.6),
          R = (1 - v ** 1.7) * k * (0.8 + 0.36 * nz(c * 2.6 + s, t * 2.6, v * 2)),
          H = 0.56 * Math.sin((Math.min(1, v * 1.05) * PI) / 2) * (0.62 + 0.72 * nz(c * R * 3.4 + s, t * R * 2.6 + 3));
        return [Math.max(-0.96, Math.min(0.96, c * R * 0.9)) + q * c, H + q, Math.max(-0.45, Math.min(0.45, t * R * 0.43)) + q * t];
      };
    patch(
      g,
      22,
      7,
      (u, v) => P(u, v),
      (p, u, v) => dk('#2c4a48', 0.55 + 0.9 * nz(p[0] * 5 + s, p[1] * 6, p[2] * 5) + 0.25 * v),
      { wrap: true, j: 0.08 }
    );
    // oka sítě: dva svazky šikmých provazů přes hromadu
    for (const m of [-1, 1])
      for (let i = 0; i < 17; i++) {
        const c = dk(i % 5 ? '#8fa58a' : '#c9b886', 0.8 + 0.4 * nz(i * 2.3, s));
        for (let k = 0; k < 7; k++) {
          const A = P(i / 17 + m * k * 0.032, (k / 7) * 0.93, 0.012),
            B = P(i / 17 + m * (k + 1) * 0.032, ((k + 1) / 7) * 0.93, 0.012);
          ln(g, A, B, 0.021, [A[0], 0.7, A[2] * 2.4], c);
        }
      }
    // provaz s oranžovými plováky přes hřbet a dolů k zemi
    const L: V3[] = crv(
      [
        [-0.92, 0.05, 0.4],
        [-0.6, 0.38, 0.28],
        [-0.25, 0.6, 0.12],
        [0.15, 0.62, 0.12],
        [0.5, 0.42, 0.26],
        [0.72, 0.16, 0.38],
        [0.92, 0.05, 0.3]
      ],
      22
    );
    pipe(g, L, 0.017, '#c9b886', { seg: 4 });
    for (let i = 0; i < 10; i++) {
      if (o.broken && i % 3 == 1) continue;
      const p = L[1 + i * 2],
        q = L[2 + i * 2];
      g.push()
        .t(p[0], p[1] + 0.03, p[2] + 0.03)
        .ry(-Math.atan2(q[2] - p[2], q[0] - p[0]))
        .rz(Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])) - PI / 2);
      rot(
        g,
        [
          [0.02, -0.08],
          [0.062, -0.055],
          [0.076, 0],
          [0.062, 0.055],
          [0.02, 0.08]
        ],
        p => dk(i % 4 == 3 ? '#e0d6b8' : '#e0672a', 0.75 + 0.5 * nz(p[0] * 20 + i, p[1] * 20)),
        { seg: 8 }
      );
      g.pop();
    }
    // červenobílá bóje s tyčí, svinuté lano, kotvička
    g.push().t(-0.5, 0.52, -0.06).rz(0.45).rx(0.2);
    rot(
      g,
      [
        [0, -0.12],
        [0.12, -0.09],
        [0.17, 0.0],
        [0.15, 0.09],
        [0.05, 0.17],
        [0.03, 0.2]
      ],
      p => (p[1] > -0.02 && p[1] < 0.075 ? C('#e0dcca') : C('#c2342a')),
      { seg: 12 }
    );
    valec(g, [0, 0.18, 0], [0, 0.3, 0], 0.016, '#4a4640', 5);
    g.pop();
    g.push().t(0.66, 0, 0.3);
    for (let i = 0; i < 4; i++)
      obruc(
        g,
        0.025 + i * 0.037,
        0.15 - (i % 2) * 0.012,
        0.022,
        (p: V3) => dk('#c2a46a', 0.8 + 0.4 * (Math.round(Math.atan2(p[2], p[0]) * 9) % 2 ? 1 : 0) * 0.6),
        { n: 14, seg: 4 }
      );
    vod(g, -0.12, -0.12, 0.12, 0.12, 0.02, '#17120e');
    g.pop();
    g.push().t(0.36, 0.56, 0.0).rx(-0.95).rz(0.6);
    for (const [a, b, w] of [
      [[0, -0.2], [0, 0.2], 0.04],
      [[-0.11, 0.13], [0.11, 0.13], 0.03],
      [[-0.18, -0.08], [-0.08, -0.19], 0.045],
      [[-0.08, -0.19], [0.08, -0.19], 0.045],
      [[0.08, -0.19], [0.18, -0.08], 0.045]
    ] as [V2, V2, number][])
      nos(g, [a[0], a[1], 0], [b[0], b[1], 0], w, w, '#6a4a38', { up: [0, 0, 1] });
    pipe(
      g,
      Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * TAU) * 0.045, 0.245 + Math.sin((i / 8) * TAU) * 0.045, 0] as V3),
      0.012,
      '#6a4a38',
      { seg: 4 }
    );
    g.pop();
    // zapomenutá ryba
    g.push().t(-0.72, 0.03, 0.4).ry(0.4);
    patch(
      g,
      6,
      4,
      (u, v) => {
        const q = [0.05, 0.8, 1, 0.55, 0.14][Math.round(v * 4)],
          b = u * TAU;
        return [(v - 0.5) * 0.3, Math.sin(b) * 0.022 * q + 0.01, Math.cos(b) * 0.045 * q];
      },
      '#a9bcc0',
      { wrap: true, e: -0.5 }
    );
    t3(g, [0.12, 0.014, 0], [0.2, 0.014, 0.045], [0.2, 0.014, -0.045], '#8fa5aa', undefined, undefined, -0.3);
    g.pop();
  },
  motor_lod(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      Z = nater('#4a7a72', s, 0.14, 0.35),
      ZS = nater('#5f8f84', s + 3, 0.1, 0),
      SE = '#8a8d88',
      X = (i: number) => -0.98 + i * 0.335;
    // olejová vana, dva nosníky základu
    kr(g, -0.02, 0, 0, 2.86, 0.045, 1.5, '#33312d');
    vod(g, -1.4, -0.7, 1.36, 0.7, 0.05, '#1d1a17', -0.2);
    for (const z of [-0.42, 0.42]) kv(g, -0.05, 0.045, z, 2.66, 0.12, 0.17, nater('#5f3a2c', s + z, 0.2), { b: 0.015 });
    // kliková skříň s víky, mosazné kliky
    kv(g, -0.14, 0.16, 0, 2.08, 0.58, 0.86, Z, { b: 0.05 });
    vypln(g, -0.14, 0, 2.0, 0.78, 0.3, 0.72);
    kv(g, -0.14, 0.7, 0, 2.16, 0.07, 0.94, ZS, { b: 0.018 });
    for (let i = 0; i < 6; i++) {
      g.push().t(X(i), 0.42, 0.432);
      disc(g, 0.135, '#33564f', { seg: 8 });
      g.t(0, 0, 0.012);
      disc(g, 0.108, '#6a9a8e', { seg: 8, e: -0.2 });
      nos(g, [-0.045, 0, 0.016], [0.045, 0, 0.016], 0.03, 0.022, MOS, { up: [0, 0, 1], e: LESK });
      g.pop();
    }
    // šest válců s hlavami a červenými víky ventilů
    for (let i = 0; i < 6; i++) {
      const x = X(i),
        bez = o.broken && i == 3;
      g.push().t(x, 0.76, 0);
      rot(
        g,
        [
          [0.15, 0],
          [0.15, 0.08],
          [0.165, 0.1],
          [0.165, 0.13],
          [0.15, 0.15],
          [0.15, 0.31]
        ],
        (p: V3, u, v) => dk(ZS([p[0] + x, p[1], p[2]]), v > 0.3 && v < 0.7 ? 0.72 : 1),
        { seg: 9, e: -0.15 }
      );
      g.pop();
      if (bez) {
        // bez hlavy: díra válce a píst
        g.push()
          .t(x, 1.072, 0)
          .rx(-PI / 2);
        disc(g, 0.115, '#0f0d0c', { seg: 10 });
        g.t(0, 0, 0.004);
        disc(g, 0.07, '#8a8d88', { seg: 9, e: -0.3 });
        g.pop();
        continue;
      }
      kr(g, x, 1.06, 0, 0.3, 0.13, 0.46, SE, { e: -0.25 });
      kv(g, x, 1.18, 0.04, 0.2, 0.1, 0.25, dk('#b3322a', 0.9 + 0.2 * nz(i * 3.1, s)), { b: 0.035 });
      for (const a of [-0.115, 0.115]) kr(g, x + a, 1.19, 0.19, 0.045, 0.035, 0.045, '#c9ccc6');
      valec(g, [x, 1.18, -0.13], [x, 1.33, -0.13], 0.028, MOS, 5, { e: LESK });
      nos(g, [x, 1.32, -0.15], [x, 1.32, 0.02], 0.035, 0.03, SE, { e: LESK, cap: false });
    }
    // výfuk v bílé izolaci vzadu, vyvedený komínem vzhůru
    const VY = (p: V3): C3 =>
      Math.abs((((p[0] + 9) / 0.335) % 1) - 0.5) < 0.09 ? C('#8a8d88') : dk('#cfc6ac', 0.8 + 0.3 * nz(p[0] * 7 + s, p[1] * 7, p[2] * 7));
    pipe(
      g,
      [
        ...Array.from({ length: 7 }, (_, i) => [1.0 - i * 0.335, 1.18, -0.42] as V3),
        [-1.12, 1.2, -0.42],
        [-1.22, 1.3, -0.42],
        [-1.24, 1.52, -0.42],
        [-1.24, 1.68, -0.42]
      ],
      0.115,
      VY,
      { seg: 8, cap: true }
    );
    g.push()
      .t(-1.24, 1.683, -0.42)
      .rx(-PI / 2);
    disc(g, 0.085, on ? dk('#ff8a3a', 0.3) : '#14100d', { seg: 9, e: on ? 1 : 0 });
    g.pop();
    for (const y of [1.36, 1.6]) kv(g, -1.24, y - 0.02, -0.42, 0.27, 0.045, 0.27, '#7a5a3a', { b: 0.07 });
    for (let i = 0; i < 6; i++)
      if (!(o.broken && i == 3))
        pipe(
          g,
          [
            [X(i), 1.12, -0.2],
            [X(i), 1.17, -0.38]
          ],
          0.055,
          '#a5673a',
          { seg: 6 }
        );
    // modré chlazení a mosazné vstřikování vpředu
    pipe(
      g,
      [
        [-1.2, 0.5, 0.52],
        [-1.2, 0.93, 0.36],
        [-1.05, 0.98, 0.32],
        [0.86, 0.98, 0.32],
        [0.98, 0.9, 0.36],
        [0.98, 0.3, 0.46]
      ],
      0.045,
      nater('#3f6f9a', s, 0.08, 0),
      { seg: 6, cap: true }
    );
    for (let i = 0; i < 6; i++)
      pipe(
        g,
        [
          [X(i) + 0.08, 0.98, 0.32],
          [X(i) + 0.08, 1.1, 0.22]
        ],
        0.03,
        '#3f6f9a',
        { seg: 4 }
      );
    kv(g, -0.5, 0.765, 0.36, 0.62, 0.13, 0.15, MOS, { b: 0.02, e: LESK });
    for (let i = 0; i < 6; i++)
      pipe(
        g,
        crv(
          [
            [-0.74 + i * 0.096, 0.89, 0.36],
            [-0.74 + i * 0.096, 1.02 + (i % 2) * 0.03, 0.4],
            [X(i) - 0.05, 1.12, 0.36],
            [X(i) - 0.05, 1.3, 0.13]
          ],
          4
        ),
        0.012,
        '#d8a840',
        { seg: 3, e: LESK }
      );
    // setrvačník s červeným věncem na pravém konci, hřídel s přírubou
    g.push()
      .t(1.06, 0.62, 0)
      .ry(PI / 2);
    pipe(
      g,
      [
        [0, 0, -0.08],
        [0, 0, 0.08]
      ],
      0.55,
      (p: V3) => dk('#5f625d', Math.round(Math.atan2(p[1], p[0]) * 10) % 2 ? 0.7 : 1.15),
      { seg: 20 }
    );
    disc(g.push().t(0, 0, -0.08).ry(PI), 0.55, '#4a4d48', { seg: 14 });
    g.pop();
    g.t(0, 0, 0.084);
    disc(g, 0.55, '#3a3d3a', { seg: 20, e: -0.2 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.2;
      pas(g, [Math.cos(a) * 0.1, Math.sin(a) * 0.1], [Math.cos(a) * 0.47, Math.sin(a) * 0.47], 0.11, 0.005, '#a83a2e');
    }
    g.t(0, 0, 0.004);
    valec(g, [0, 0, 0], [0, 0, 0.1], 0.13, SE, 9, { e: LESK });
    valec(g, [0, 0, 0.1], [0, 0, 0.26], 0.075, '#a9aca6', 8, { e: LESK });
    valec(g, [0, 0, 0.2], [0, 0, 0.255], 0.13, SE, 9, { e: LESK });
    g.pop();
    // deska s přístroji a červené spouštěcí kolo
    nos(g, [0.52, 0.72, 0.5], [0.52, 1.0, 0.56], 0.05, 0.05, '#2a2d2b');
    g.push().t(0.52, 1.0, 0.56).rx(-0.35);
    kv(g, 0, 0, 0, 0.68, 0.28, 0.05, '#24302e', { b: 0.015 });
    for (let i = 0; i < 3; i++) merak(g, -0.21 + i * 0.21, 0.15, 0.03, 0.085, -0.8 + i * 0.7 + (on ? 0.5 : 0), { on, seg: 12, lem: MOS });
    g.pop();
    g.push().t(-0.98, 0.42, 0.56);
    valec(g, [0, 0, -0.12], [0, 0, 0], 0.035, SE, 6);
    ventil(g, 0.17, '#c2342a', 5);
    g.pop();
    // olejnička, klíč, hadr
    g.push().t(0.2, 0.05, 0.6);
    rot(
      g,
      [
        [0.07, 0],
        [0.07, 0.05],
        [0.015, 0.12]
      ],
      '#b48c3a',
      { seg: 8, e: LESK }
    );
    nos(g, [0, 0.11, 0], [0.1, 0.18, 0.03], 0.012, 0.012, MOS);
    g.pop();
    nos(g, [-0.5, 0.06, 0.62], [-0.2, 0.06, 0.66], 0.035, 0.02, SE, { e: LESK });
    if (o.broken) {
      kv(g, -0.05, 0.05, 0.64, 0.3, 0.13, 0.2, SE, { b: 0.02, ry: 0.4 });
      debris(g, r, 4, 0.9, 0.62, 0.06, ['#5f625d', '#b3322a']);
    }
  },
  // ═════════════ elektrárna ═════════════
  kotel_parni(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      X = 1.42,
      Z0 = -0.92,
      Z1 = 0.42,
      H = 1.2,
      CY = 1.24,
      RB = 0.98,
      CIH: Cl[] = ['#7a4634', '#6a3c2d', '#874f3a', '#5c362a', '#734132', '#4c2f27'],
      cihla = (i: number, k: number): Cl => CIH[Math.min(5, Math.floor(nz(Math.floor((i + (k % 2)) / 2) * 3.71 + s, k * 2.3 + s, 4.1) * 6))],
      OC = nater('#46504c', s, 0.17, 0.2),
      PL = nater('#566660', s + 6, 0.2, 0),
      LI = '#2b2d2b',
      UH = '#444e4a',
      [ko, eo] = zar('#ff7a2a', 0.55, 0.42);
    // vyzdívka: v ní válec leží do půlky, hrany drží ocelové úhelníky
    kr(g, 0, 0, (Z0 + Z1) / 2, 2 * X - 0.04, H - 0.02, Z1 - Z0 - 0.04, '#4a2c22');
    tiles(g, 26, 14, (u, v) => [(u - 0.5) * 2 * X, v * H, Z1], cihla, { merge: true, j: 0.05 });
    tiles(g, 12, 14, (u, v) => [X, v * H, Z1 - u * (Z1 - Z0)], cihla, { merge: true, j: 0.05 });
    tiles(g, 12, 14, (u, v) => [-X, v * H, Z0 + u * (Z1 - Z0)], cihla, { merge: true, j: 0.05 });
    pn(g, [-X, H, Z1], [X, H, Z1], [X, H, Z0], [-X, H, Z0], 10, 5, p => dk('#6d665a', 0.6 + 0.5 * nz(p[0] * 4 + s, p[2] * 4)));
    for (const m of [-1, 1]) {
      kr(g, m * (X - 0.03), 0, Z1 - 0.02, 0.1, H + 0.03, 0.08, UH);
      kr(g, m * (X - 0.03), 0, Z0 + 0.03, 0.1, H + 0.03, 0.08, UH);
      kr(g, m * (X + 0.005), H * 0.55, (Z0 + Z1) / 2, 0.04, 0.09, Z1 - Z0, UH);
    }
    // válec v izolaci, obruče s nýty
    g.push()
      .t(0, CY, Z0)
      .rx(PI / 2);
    const L = Z1 - Z0 + 0.13;
    rot(
      g,
      [
        [0, 0],
        [RB, 0.03],
        [RB, L * 0.32],
        [RB + 0.03, L * 0.32],
        [RB + 0.03, L * 0.32 + 0.09],
        [RB, L * 0.32 + 0.09],
        [RB, L * 0.72],
        [RB + 0.03, L * 0.72],
        [RB + 0.03, L * 0.72 + 0.09],
        [RB, L * 0.72 + 0.09],
        [RB, L - 0.07],
        [RB + 0.05, L - 0.07],
        [RB + 0.05, L],
        [RB - 0.06, L + 0.015]
      ],
      PL,
      { seg: 34, e: -0.12 }
    );
    g.pop();
    // čelo: litinová deska, po obvodu šrouby
    const F = Z1 + 0.14;
    g.push().t(0, CY, F);
    disc(g, RB - 0.05, p => dk('#3b4240', 0.8 + 0.4 * nz(p[0] * 5 + s, p[1] * 5)), { seg: 30, e: -0.2 });
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      kr(g, Math.cos(a) * (RB - 0.005), Math.sin(a) * (RB - 0.005) - 0.022, 0.0, 0.045, 0.045, 0.05, '#7a7a72');
    }
    g.pop();
    // dvě topeniště: levé zavřené, za mřížkou žár, pravé otevřené dokořán
    for (const m of [-1, 1]) {
      const cx = m * 0.44,
        cy = CY - 0.2;
      g.push().t(cx, cy, F);
      g.push().rx(PI / 2);
      rot(
        g,
        [
          [0.35, 0],
          [0.35, 0.09],
          [0.29, 0.1],
          [0.28, 0.03]
        ],
        OC,
        { seg: 20 }
      );
      g.pop();
      g.t(0, 0, 0.035);
      disc(g, 0.29, on ? p => dk(ko, 0.55 + 0.9 * sst(0.16, -0.24, p[1]) * nz(p[0] * 14 + s, p[1] * 14)) : '#0e0c0b', { seg: 18, e: on ? eo : 0 });
      if (m < 0) {
        g.t(0, 0, 0.07);
        disc(g, 0.27, LI, { seg: 18, e: -0.25 });
        for (let i = 0; i < 5; i++) ob(g, -0.15, -0.14 + i * 0.055, 0.15, -0.112 + i * 0.055, 0.006, on ? ko : '#0b0a09', on ? eo : 0, 1);
        kr(g, 0.17, -0.02, 0.02, 0.05, 0.16, 0.04, '#8a8a80');
        kr(g, -0.27, -0.13, 0.01, 0.06, 0.26, 0.05, UH);
      } else {
        // dvířka visí stranou na pantech, na roštu žhne uhlí
        for (let i = 0; i < 7; i++) {
          g.push().t(-0.17 + i * 0.056, -0.2 + 0.02 * (i % 2), 0.02);
          chunk(g, 0.07, 0.07, 0.06, on && i % 3 ? ko : '#191614', r);
          g.pop();
        }
        g.push().t(0.32, 0, 0.09).ry(-1.15).t(0.27, 0, 0);
        disc(g, 0.27, LI, { seg: 18, e: -0.25 });
        g.push().ry(PI);
        disc(g, 0.27, '#4b2f24', { seg: 18 });
        g.pop();
        g.pop();
      }
      g.pop();
      // popelník
      kr(g, cx, 0.12, Z1 + 0.03, 0.56, 0.24, 0.06, LI);
      ob(g, cx - 0.2, 0.17, cx + 0.2, 0.31, Z1 + 0.066, on ? dk(ko, 0.6) : '#0d0b0a', on ? eo * 0.5 : 0);
      for (let i = 0; i < 4; i++) kr(g, cx - 0.15 + i * 0.1, 0.16, Z1 + 0.068, 0.025, 0.16, 0.012, UH);
    }
    // budíky a vodoznak
    merak(g, 0, CY + 0.58, F + 0.05, 0.15, o.broken ? -2 : 0.7, { on, seg: 16 });
    merak(g, -0.36, CY + 0.43, F + 0.04, 0.095, on ? 0.2 : -2, { on });
    merak(g, 0.36, CY + 0.43, F + 0.04, 0.095, on ? -0.4 : -2, { on });
    kr(g, 0, CY + 0.02, F + 0.03, 0.05, 0.34, 0.04, '#9fc4bc', { e: on ? 0.25 : -0.5 });
    for (const y of [0, 0.34]) kr(g, 0, CY + y, F + 0.02, 0.13, 0.04, 0.06, MOS);
    // parní dóm, pojistné ventily, potrubí pod strop
    g.push().t(0.1, CY + RB - 0.05, -0.18);
    rot(
      g,
      [
        [0.27, 0],
        [0.27, 0.2],
        [0.31, 0.2],
        [0.31, 0.25],
        [0.22, 0.31],
        [0, 0.34]
      ],
      OC,
      { seg: 16 }
    );
    g.pop();
    pipe(
      g,
      crv(
        [
          [-0.18, CY + RB - 0.02, -0.5],
          [-0.18, 2.44, -0.5],
          [-0.3, 2.58, -0.52],
          [-0.9, 2.6, -0.54],
          [-1.32, 2.6, -0.54]
        ],
        12
      ),
      0.075,
      nater('#8d8a7c', s + 9, 0.12, 0),
      { seg: 8 }
    );
    g.push().t(-0.62, 2.6, -0.43);
    ventil(g, 0.13, '#a8322a', 5);
    g.pop();
    valec(g, [0.62, CY + RB * 0.7, -0.35], [0.62, 2.35, -0.35], 0.04, MOS, 6);
    kr(g, 0.62, 2.3, -0.35, 0.16, 0.05, 0.08, '#7a7a72');
    // kouřovod vzadu
    kr(g, 1.02, H, Z0 + 0.3, 0.46, 0.5, 0.46, UH);
    valec(g, [1.02, H + 0.48, Z0 + 0.3], [1.02, 2.68, Z0 + 0.3], 0.17, nater('#5a4438', s + 12, 0.3, 0), 12);
    // hromádka uhlí před čelem a opřená lopata
    g.push().t(-1.02, 0, 0.74);
    mound(g, 0.34, 0.2, 0.2, p => dk('#1c1a19', 0.7 + 1.1 * nz(p[0] * 17 + s, p[2] * 17)), { seg: 12, n: 4, s, amp: 0.4 });
    for (let i = 0; i < 9; i++) {
      g.push().t(r.f(-0.34, 0.36), r.f(0, 0.05), r.f(-0.12, 0.2));
      chunk(g, 0.08, 0.07, 0.07, i % 3 ? '#1d1b1a' : '#34302c', r);
      g.pop();
    }
    g.pop();
    pipe(
      g,
      [
        [1.2, 0.16, 0.72],
        [1.3, 1.08, 0.5]
      ],
      0.02,
      fosna('#8a6a42', s, 1),
      { seg: 5 }
    );
    g.push().t(1.18, 0.0, 0.76).rx(-0.22);
    kr(g, 0, 0, 0, 0.24, 0.26, 0.025, '#5c5f5b');
    g.pop();
  },
  turbina(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      ZE = nater('#5f8a7c', s, 0.1, 0),
      ZT = nater('#48706a', s + 3, 0.12, 0),
      MO = nater('#4a6480', s + 5, 0.1, 0),
      IZ = (p: V3): C3 => dk('#cfc7b2', 0.82 + 0.28 * nz(p[0] * 6 + s, p[1] * 6, p[2] * 6)),
      Y = 1.12,
      Zo = -0.12,
      F = 0.26;
    // základ z betonu, plechová podlaha s ryhováním, výstražná hrana
    kv(g, 0, 0, 0, 3.94, F - 0.03, 2.84, p => dk('#8b877b', 0.75 + 0.35 * nz(p[0] * 3 + s, p[1] * 3, p[2] * 3)), { b: 0.03 });
    pn(
      g,
      [-1.95, F, 1.4],
      [1.95, F, 1.4],
      [1.95, F, -1.4],
      [-1.95, F, -1.4],
      16,
      11,
      (p, u, v) => dk('#5a5f5c', ((Math.round(u * 16) + Math.round(v * 11)) % 2 ? 0.8 : 1.02) + 0.2 * nz(p[0] * 2 + s, p[2] * 2)),
      { e: -0.15 }
    );
    for (let i = 0; i < 26; i++)
      q4(
        g,
        [-1.95 + i * 0.15, F - 0.09, 1.423],
        [-1.8 + i * 0.15, F - 0.09, 1.423],
        [-1.8 + i * 0.15 + (i < 25 ? 0.05 : 0), F, 1.408],
        [-1.95 + i * 0.15 + (i ? 0.05 : 0), F, 1.408],
        i % 2 ? '#1f1d1a' : '#d2a02a'
      );
    for (let i = 0; i < 18; i++) {
      const z = 1.38 - i * 0.153;
      q4(g, [1.973, F - 0.09, z], [1.973, F - 0.09, z - 0.153], [1.958, F, z - 0.153], [1.958, F, z], i % 2 ? '#1f1d1a' : '#d2a02a');
    }
    // osa stroje leží podél X
    const OS = (f: () => void) => {
        g.push()
          .t(0, Y, Zo)
          .rz(-PI / 2);
        f();
        g.pop();
      },
      PR = (x: number, R: number, L: number, c: Cl, seg = 24) => OS(() => valec(g, [0, x - L / 2, 0], [0, x + L / 2, 0], R, c, seg, { e: -0.25 }));
    // ——— nízkotlaký díl: hranatý spodek, velký dvojitý klenutý vršek
    kv(g, -0.24, F, Zo, 1.3, Y - F, 1.6, ZT, { b: 0.04 });
    vypln(g, -0.24, Zo, 1.2, 1.5, F + 0.1, Y);
    for (let i = 0; i < 4; i++) kr(g, -0.72 + i * 0.32, F + 0.05, Zo + 0.8, 0.05, Y - F - 0.12, 0.05, '#3d625c');
    const dira = !!o.broken;
    const N = 22;
    OS(() => {
      const P: V2[] = [
        [0.0, -0.9],
        [0.46, -0.9],
        [0.58, -0.86],
        [0.8, -0.66],
        [0.86, -0.56],
        [0.86, -0.46],
        [0.72, -0.34],
        [0.66, -0.24],
        [0.72, -0.14],
        [0.86, -0.02],
        [0.86, 0.08],
        [0.8, 0.18],
        [0.58, 0.38],
        [0.46, 0.42],
        [0.0, 0.42]
      ];
      // horní polovina: v otočené soustavě je vzhůru −X
      rot(g, P, (p: V3) => ZE([p[1], -p[0], p[2]]), {
        seg: dira ? 18 : N,
        a0: PI / 2,
        a1: (3 * PI) / 2,
        e: -0.3,
        hole: dira ? (i, k) => i > 7 && i < 16 && k > 2 && k < 11 : undefined
      });
      for (const x of [-0.76, -0.51, 0.03, 0.28]) {
        const R = x == -0.51 || x == 0.03 ? 0.885 : 0.76;
        pipe(
          g,
          Array.from({ length: 13 }, (_, i) => [-Math.sin((i / 12) * PI) * R, x, Math.cos((i / 12) * PI) * R] as V3),
          0.028,
          '#3d625c',
          { seg: 4 }
        );
      }
    });
    if (dira) {
      // odkrytý rotor: kotouče s lopatkami
      OS(() => {
        valec(g, [0, -0.88, 0], [0, 0.4, 0], 0.16, '#6a6d68', 8);
        for (let k = 0; k < 5; k++) {
          const x = -0.62 + k * 0.19,
            R = [0.74, 0.64, 0.54, 0.64, 0.74][k];
          valec(g, [0, x - 0.02, 0], [0, x + 0.02, 0], R * 0.62, '#5f625d', 12);
          for (let i = 0; i < 18; i++) {
            if (nz(i * 1.7, k * 3.1 + s) < 0.24) continue;
            const a = (i / 18) * TAU,
              b = a + 0.17;
            q4(
              g,
              [Math.cos(a) * R * 0.6, x + 0.03, Math.sin(a) * R * 0.6],
              [Math.cos(b) * R * 0.6, x - 0.03, Math.sin(b) * R * 0.6],
              [Math.cos(b) * R, x - 0.045, Math.sin(b) * R],
              [Math.cos(a) * R, x + 0.045, Math.sin(a) * R],
              '#8a8d86',
              '#a9ada5',
              '#d2d6ce',
              '#a9ada5',
              -0.4
            );
            q4(
              g,
              [Math.cos(a) * R, x + 0.045, Math.sin(a) * R],
              [Math.cos(b) * R, x - 0.045, Math.sin(b) * R],
              [Math.cos(b) * R * 0.6, x - 0.03, Math.sin(b) * R * 0.6],
              [Math.cos(a) * R * 0.6, x + 0.03, Math.sin(a) * R * 0.6],
              '#7a7d76',
              undefined,
              undefined,
              undefined,
              -0.3
            );
          }
        }
      });
    }
    // dělicí roviny se šrouby
    const PRI = (x: number, w: number, d: number, n: number) => {
      kv(g, x, Y - 0.05, Zo, w, 0.1, d, '#6f9a8c', { b: 0.02, e: -0.2 });
      for (const m of [-1, 1])
        for (let i = 0; i < n; i++)
          valec(
            g,
            [x - w / 2 + ((i + 0.5) * w) / n, Y + 0.05, Zo + m * (d / 2 - 0.05)],
            [x - w / 2 + ((i + 0.5) * w) / n, Y + 0.105, Zo + m * (d / 2 - 0.05)],
            0.03,
            '#c2c6be',
            6,
            { e: LESK }
          );
    };
    PRI(-0.24, 1.42, 1.86, 9);
    // ——— vysokotlaký díl vlevo: menší stupňovaný válec
    kv(g, -1.42, F, Zo, 0.62, Y - F, 0.72, ZT, { b: 0.04 });
    OS(() => {
      const P: V2[] = [
        [0, -1.86],
        [0.24, -1.86],
        [0.27, -1.8],
        [0.27, -1.72],
        [0.4, -1.66],
        [0.44, -1.5],
        [0.5, -1.42],
        [0.5, -1.14],
        [0.4, -1.08],
        [0.3, -1.06],
        [0.3, -0.92]
      ];
      rot(g, P, (p: V3) => ZE([p[1], -p[0], p[2]]), { seg: 18, e: -0.3 });
    });
    PRI(-1.4, 0.7, 1.16, 5);
    // ——— přepouštěcí roura přes vršek v bílé izolaci s plechovými pásy
    pipe(
      g,
      crv(
        [
          [-1.32, 1.5, Zo],
          [-1.32, 1.86, Zo],
          [-1.18, 2.14, Zo],
          [-0.86, 2.24, Zo],
          [-0.52, 2.2, Zo],
          [-0.3, 2.02, Zo],
          [-0.24, 1.72, Zo]
        ],
        16
      ),
      0.165,
      (p: V3, u, v) => (Math.round(v * 16) % 4 == 2 ? C('#8a8d88') : IZ(p)),
      { seg: 11 }
    );
    for (const [x, y] of [
      [-1.32, 1.6],
      [-0.245, 1.84]
    ])
      obruc2(g, x, y, Zo, 0.2, 0.034, '#5f8a7c');
    // přívod páry zezadu, hlavní ventil vpředu s velkým červeným kolem
    pipe(
      g,
      crv(
        [
          [-1.72, F, -1.16],
          [-1.72, 0.9, -1.16],
          [-1.68, 1.3, -1.02],
          [-1.52, 1.42, -0.62],
          [-1.42, 1.38, -0.4]
        ],
        10
      ),
      0.13,
      IZ,
      { seg: 9 }
    );
    g.push().t(-1.42, F, 0.94);
    rot(
      g,
      [
        [0.2, 0],
        [0.2, 0.05],
        [0.12, 0.08],
        [0.12, 0.28],
        [0.22, 0.36],
        [0.24, 0.5],
        [0.18, 0.62],
        [0.2, 0.64],
        [0.2, 0.7],
        [0.08, 0.74],
        [0.06, 0.98]
      ],
      ZT,
      { seg: 14, e: -0.25 }
    );
    valec(g, [0, 0.9, 0], [0, 1.18, 0], 0.03, '#c2c6be', 7, { e: LESK });
    g.push()
      .t(0, 1.12, 0)
      .rx(-PI / 2);
    ventil(g, 0.27, '#c2342a', 5);
    g.pop();
    g.pop();
    pipe(
      g,
      crv(
        [
          [-1.42, 0.7, 0.8],
          [-1.42, 0.74, 0.62],
          [-1.42, 0.86, 0.42],
          [-1.42, 0.98, 0.3]
        ],
        5
      ),
      0.12,
      IZ,
      { seg: 9 }
    );
    // ——— žlutý kryt spojky a generátor vpravo s chladicími žebry
    kv(g, 0.57, F, Zo, 0.24, 0.6, 0.5, ZT, { b: 0.02 });
    OS(() =>
      rot(
        g,
        [
          [0.0, 0.47],
          [0.31, 0.47],
          [0.31, 0.68],
          [0.0, 0.68]
        ],
        (p: V3) => dk('#d2a02a', 0.8 + 0.3 * nz(p[1] * 7, p[2] * 7 + s)),
        { seg: 12, a0: PI / 2, a1: (3 * PI) / 2 }
      )
    );
    kv(g, 1.2, F, Zo, 0.96, Y - F, 1.24, MO, { b: 0.04 });
    vypln(g, 1.2, Zo, 0.88, 1.16, F + 0.1, Y);
    OS(() => {
      rot(
        g,
        [
          [0, 0.7],
          [0.5, 0.7],
          [0.62, 0.76],
          [0.62, 1.64],
          [0.5, 1.7],
          [0, 1.7]
        ],
        (p: V3) => MO([p[1], -p[0], p[2]]),
        { seg: 18, a0: PI / 2, a1: (3 * PI) / 2, e: -0.25 }
      );
      for (let i = 0; i < 8; i++)
        pipe(
          g,
          Array.from({ length: 11 }, (_, k) => [-Math.sin((k / 10) * PI) * 0.635, 0.82 + i * 0.108, Math.cos((k / 10) * PI) * 0.635] as V3),
          0.024,
          i % 7 ? '#5f7d9c' : '#c2a040',
          { seg: 4 }
        );
    });
    for (let i = 0; i < 6; i++) kr(g, 1.2, F + 0.18 + i * 0.09, Zo + 0.625, 0.6, 0.04, 0.02, '#1d242c');
    kv(g, 1.2, Y - 0.04, Zo, 1.02, 0.08, 1.36, '#5f7d9c', { b: 0.02 });
    // budič s mosaznými kroužky na konci hřídele
    OS(() =>
      rot(
        g,
        [
          [0.2, 1.7],
          [0.26, 1.72],
          [0.26, 1.86],
          [0.2, 1.88],
          [0, 1.88]
        ],
        '#3a4d62',
        { seg: 14 }
      )
    );
    for (const x of [1.74, 1.8]) PR(x, 0.272, 0.022, '#d0a040', 14);
    kv(g, 1.8, F, Zo, 0.22, 0.64, 0.34, MO, { b: 0.02 });
    // ——— stojan s přístroji vpředu
    nos(g, [0.16, F, 1.12], [0.16, 0.86, 1.12], 0.07, 0.07, '#2a2d2b');
    g.push().t(0.16, 0.84, 1.13).rx(-0.5);
    kv(g, 0, 0, 0, 0.86, 0.34, 0.07, '#26332f', { b: 0.02 });
    for (let i = 0; i < 3; i++) merak(g, -0.27 + i * 0.27, 0.19, 0.04, 0.115, -0.9 + i * 0.6 + (on ? 0.6 : 0), { on, seg: 14, lem: MOS });
    for (let i = 0; i < 4; i++) kontr(g, -0.21 + i * 0.14, 0.035, 0.04, 0.05, 0.035, i == 2 ? '#ff5a3a' : '#7dff8a', on && i != 2);
    g.pop();
    // schůdky a zábradlí
    kv(g, 1.2, 0, 1.44, 0.8, 0.13, 0.1, '#5a5f5c', { b: 0.01 });
    for (const [a, b] of [
      [
        [0.72, 1.34],
        [0.72, 0.98]
      ],
      [
        [1.68, 1.34],
        [1.9, 1.34]
      ],
      [
        [1.9, 1.34],
        [1.9, 0.7]
      ]
    ] as [V2, V2][]) {
      for (const p of [a, b]) nos(g, [p[0], F, p[1]], [p[0], F + 0.72, p[1]], 0.034, 0.034, '#c2a02e', { cap: false });
      for (const y of [0.4, 0.72]) nos(g, [a[0], F + y, a[1]], [b[0], F + y, b[1]], 0.03, 0.03, '#c2a02e', { cap: false });
    }
    // mazací potrubí a olejové skvrny
    pipe(
      g,
      crv(
        [
          [-0.9, F + 0.06, 0.92],
          [-0.3, F + 0.06, 0.92],
          [0.5, F + 0.06, 0.92],
          [0.62, F + 0.06, 0.7],
          [0.62, 0.62, 0.34]
        ],
        12
      ),
      0.032,
      '#b48c3a',
      { seg: 5, e: LESK }
    );
    if (o.broken) {
      debris(g, r, 5, 1.2, 0.3, 0.08, ['#5f8a7c', '#8a8d88', '#cfc7b2'], F);
      g.push()
        .t(0.1, F + 0.02, 1.0)
        .rx(-0.3)
        .ry(0.5);
      patch(g, 6, 3, (u, v) => [(u - 0.5) * 0.6, 0.1 * Math.sin(u * PI), (v - 0.5) * 0.34], ZE, { both: true, e: -0.2 });
      g.pop();
    }
  },
  transformator(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      T = nater('#6f7a72', s, 0.16, 0.5),
      TS = nater('#5f6a62', s + 3, 0.18, 0.5),
      Y0 = 0.2,
      Y1 = 1.12;
    // betonový základ, kolejničky, olejová louže
    kv(g, 0, 0, 0, 1.9, 0.1, 1.8, p => dk('#8b877b', 0.7 + 0.45 * nz(p[0] * 4 + s, p[2] * 4)), { b: 0.02 });
    for (const x of [-0.34, 0.34]) nos(g, [x, 0.13, -0.8], [x, 0.13, 0.8], 0.07, 0.06, '#6a4a38');
    for (const x of [-0.34, 0.34]) for (const z of [-0.24, 0.24]) valec(g, [x - 0.04, 0.2, z], [x + 0.04, 0.2, z], 0.07, '#2a2826', 9);
    kaluz(g, 0.46, 0.104, 0.5, o.broken ? 0.42 : 0.26, o.broken ? 0.32 : 0.19, '#14110e', s);
    // nádoba s víkem na šroubech
    kv(g, 0, Y0, 0, 0.98, Y1 - Y0, 0.66, T, { b: 0.05 });
    vypln(g, 0, 0, 0.9, 0.58, 0.4, Y1, '#3a2f22');
    kv(g, 0, Y1, 0, 1.08, 0.055, 0.76, TS, { b: 0.012 });
    for (const m of [-1, 1]) for (let i = 0; i < 4; i++) kr(g, -0.45 + i * 0.3, Y1 + 0.05, m * 0.33, 0.05, 0.03, 0.05, '#a5a89f');
    // chladicí žebra: po stranách svislé desky, vpředu dvě skupiny
    for (const m of [-1, 1]) {
      for (let i = 0; i < 6; i++) zebro(g, m * 0.68, 0.3, -0.27 + i * 0.108, 0.32, 0.72, 0.042, nater('#7a867c', s + i, 0.2, 0.5));
      for (const y of [0.36, 0.94]) valec(g, [m * 0.6, y, -0.32], [m * 0.6, y, 0.32], 0.045, TS, 7);
      for (let i = 0; i < 4; i++) zebro(g, m * (0.25 + i * 0.075), 0.3, 0.44, 0.03, 0.72, 0.2, nater('#7a867c', s + i + 9, 0.2, 0.5));
      for (let i = 0; i < 5; i++) kr(g, m * (0.12 + i * 0.085), 0.3, -0.42, 0.03, 0.72, 0.18, '#66726a', { ao: 0.3 });
    }
    // výstražná tabulka s bleskem
    g.push().t(0, 0.52, 0.345);
    kr(g, 0, -0.03, 0, 0.36, 0.38, 0.02, '#d8d2ba');
    ext(
      g.push().t(0, 0, 0.026),
      [
        [-0.155, 0],
        [0.155, 0],
        [0, 0.29]
      ],
      0.012,
      '#e0a82a',
      '#1d1a17'
    );
    for (const [a, b, w] of [
      [[0.03, 0.2], [-0.03, 0.12], 0.036],
      [[-0.03, 0.12], [0.03, 0.12], 0.03],
      [[0.03, 0.12], [-0.02, 0.03], 0.036]
    ] as [V2, V2, number][])
      pas(g, a, b, w, 0.004, '#1d1a17');
    g.pop();
    g.pop();
    // tři velké izolátory z hnědého porcelánu
    const izol = (x: number, z: number, H: number, R: number, n: number, c: Cl, lom: boolean) => {
      g.push()
        .t(x, Y1 + 0.05, z)
        .rx(z < -0.05 ? -0.16 : 0.1)
        .rz(-x * 0.32);
      const P: V2[] = [
        [R * 0.75, 0],
        [R * 0.75, 0.06]
      ];
      const m = lom ? 2 : n;
      for (let i = 0; i < m; i++) P.push([R * (1.0 - i * 0.045), 0.085 + (i * (H - 0.16)) / n], [R * 0.5, 0.115 + (i * (H - 0.16)) / n]);
      if (lom) P.push([0, 0.16 + (H * 2) / n]);
      else P.push([R * 0.42, H - 0.04]);
      rot(g, P, (p: V3) => (p[1] < 0.07 ? C('#8a8d88') : dk(c, 0.62 + 0.7 * sst(R * 0.4, R, Math.hypot(p[0], p[2])))), {
        seg: n > 4 ? 10 : 7,
        e: -0.35
      });
      if (!lom) {
        rot(
          g,
          [
            [R * 0.52, H - 0.05],
            [R * 0.5, H],
            [R * 0.2, H + 0.02],
            [0, H + 0.085]
          ],
          MOS,
          { seg: 6, e: LESK }
        );
        if (on && n > 4) svitidlo(g, 0, H + 0.1, 0, 0.018, '#a8d0ff', true, 0.9);
      }
      g.pop();
    };
    for (let i = 0; i < 3; i++) izol((i - 1) * 0.33, 0.12, 0.84, 0.12, 5, '#8a4226', !!o.broken && i == 2);
    for (let i = 0; i < 3; i++) izol((i - 1) * 0.3, -0.17, 0.42, 0.075, 2, '#cfc8b2', false);
    // vodiče ke zdi
    for (let i = 0; i < 3; i++)
      if (!(o.broken && i == 2))
        lano(g, [(i - 1) * 0.425, 2.07, 0.21], [(i - 1) * 0.42, 2.0, -0.95], 0.1, 0.018, ['#b3322a', '#c2a02e', '#3f8a4a'][i], 7, 4);
    // olejový konzervátor na konzolách
    g.push()
      .t(0, 1.66, -0.56)
      .rz(PI / 2);
    rot(
      g,
      [
        [0, -0.52],
        [0.13, -0.51],
        [0.175, -0.46],
        [0.175, 0.46],
        [0.13, 0.51],
        [0, 0.52]
      ],
      (p: V3) => T([p[1], p[0] + 0.9, p[2]]),
      { seg: 14, e: -0.2 }
    );
    for (const x of [-0.3, 0.3])
      rot(
        g,
        [
          [0.182, x - 0.024],
          [0.182, x + 0.024]
        ],
        '#4a524c',
        { seg: 14 }
      );
    g.pop();
    for (const x of [-0.3, 0.3]) nos(g, [x, 1.14, -0.36], [x, 1.52, -0.54], 0.05, 0.05, '#4a524c');
    pipe(
      g,
      [
        [0.44, 1.52, -0.54],
        [0.44, 1.36, -0.42],
        [0.44, 1.18, -0.3]
      ],
      0.03,
      '#4a524c',
      { seg: 6 }
    );
    g.push()
      .t(0.53, 1.66, -0.56)
      .ry(PI / 2);
    disc(g, 0.09, '#d8d2ba', { seg: 10 });
    pas(g, [0, -0.02], [0.03, 0.07], 0.016, 0.004, '#a8322a');
    g.pop();
    // kapky oleje
    for (const [x, L] of [
      [0.06, 0.2],
      [0.14, 0.32],
      [-0.18, 0.14]
    ])
      ob(g, x - 0.012, Y1 - L, x + 0.012, Y1, 0.337, '#1d1712', -0.2);
    if (o.broken) {
      g.push()
        .t(0.34, Y1 + 0.056, 0.12)
        .rx(-PI / 2);
      disc(g, 0.26, '#16120f', { seg: 10, ry: 0.2 });
      g.pop();
      debris(g, r, 7, 0.6, 0.62, 0.06, ['#8a4226', '#5a2a18'], 0.1);
    }
  },
  rozvodna(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      W = 2.9,
      zF = -0.08,
      zB = -0.44,
      MR =
        (i: number) =>
        (p: V3): C3 => {
          const a = nz2(p[0] * 2.6 + s + i * 5, p[1] * 2.6, 3),
            z = Math.abs(nz(p[0] * 2.2 + p[1] * 1.7 + i * 7 + s, p[1] * 1.3) - 0.5);
          return mx(dk('#b9b6a8', 0.8 + 0.3 * a), '#6a6f6a', 0.6 * sst(0.07, 0.0, z));
        };
    // železná skříň: plná záda a boky, sokl
    kr(g, 0, 0, (zF + zB) / 2, W, 0.12, zF - zB + 0.04, '#1d1f1e');
    kr(g, 0, 0.12, zB, W, 1.82, 0.04, '#2f3633');
    for (const m of [-1, 1]) {
      kv(g, m * (W / 2 - 0.02), 0.12, (zF + zB) / 2, 0.05, 1.86, zF - zB + 0.06, nater('#3a4540', s + m, 0.14, 0.4), { b: 0.01 });
      if (m > 0) for (let i = 0; i < 7; i++) kr(g, W / 2 + 0.008, 1.34 + i * 0.06, (zF + zB) / 2, 0.012, 0.028, 0.26, '#171a19');
    }
    vypln(g, 0, (zF + zB) / 2, W - 0.1, zF - zB - 0.04, 0.4, 1.9, '#2a2522', 0.3);
    kv(g, 0, 1.94, (zF + zB) / 2, W + 0.06, 0.05, zF - zB + 0.12, nater('#3a4540', s, 0.12, 0), { b: 0.012 });
    // pět mramorových desek v rámech
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.572,
        prask = o.broken && i == 3;
      pn(g, [x - 0.27, 0.52, zF], [x + 0.27, 0.52, zF], [x + 0.27, 1.93, zF], [x - 0.27, 1.93, zF], 4, 9, MR(i), { e: -0.12 });
      ob(g, x - 0.27, 0.13, x + 0.27, 0.5, zF - 0.02, '#26302c');
      for (let k = 0; k < 4; k++) ob(g, x - 0.2, 0.19 + k * 0.07, x + 0.2, 0.22 + k * 0.07, zF - 0.016, '#14181a');
      nos(g, [x + 0.286, 0.12, zF + 0.005], [x + 0.286, 1.94, zF + 0.005], 0.034, 0.03, '#2a322f', { cap: false });
      nos(g, [x - 0.27, 0.51, zF + 0.005], [x + 0.27, 0.51, zF + 0.005], 0.03, 0.03, '#2a322f', { cap: false });
      // velký svítící měřák, dvě kontrolky
      merak(g, x, 1.64, zF + 0.02, 0.2, -0.9 + ((i * 7 + r.seed) % 5) * 0.4, { on: on && i != 3, seg: 18, lem: '#1c1a18' });
      for (const m of [-1, 1]) {
        g.push().t(x + m * 0.12, 1.34, zF + 0.01);
        disc(g, 0.045, '#1c1a18', { seg: 9 });
        g.t(0, 0, 0.01);
        const zap = on && (m > 0 ? i % 2 == 0 : i % 2 == 1),
          [k, e] = zar(m > 0 ? '#ff4a30' : '#5cff7a', 0.5, 0.45);
        disc(g, 0.032, zap ? k : m > 0 ? '#5a1a14' : '#1f4a2a', { seg: 9, e: zap ? e : -0.4 });
        g.pop();
      }
      // nožový vypínač: měděné čelisti, tři nože, dřevěné madlo
      if (prask) {
        g.push().t(x, 0.94, zF + 0.012);
        disc(g, 0.24, '#14100e', { seg: 9, ry: 0.28 });
        g.pop();
        for (const [a, b] of [
          [
            [-0.2, 0.62],
            [0.02, 0.98]
          ],
          [
            [0.02, 0.98],
            [-0.06, 1.3]
          ],
          [
            [0.02, 0.98],
            [0.24, 1.18]
          ]
        ] as [V2, V2][])
          pas(g, [x + a[0], a[1]], [x + b[0], b[1]], 0.018, zF + 0.016, '#14100e');
        for (let k = 0; k < 3; k++)
          pipe(
            g,
            crv(
              [
                [x - 0.12 + k * 0.12, 0.96, zF],
                [x - 0.1 + k * 0.1, 0.9, zF + 0.16],
                [x - 0.16 + k * 0.17, 0.62 - k * 0.07, zF + 0.12]
              ],
              6
            ),
            0.012,
            ['#b3322a', '#c2a02e', '#1d1a17'][k],
            { seg: 4 }
          );
        continue;
      }
      const zav = (i + r.seed) % 3 != 1,
        a = zav ? 0 : 0.95;
      for (const q of [-0.13, 0, 0.13]) {
        for (const y of [0.74, 1.13]) kr(g, x + q, y, zF + 0.035, 0.05, 0.06, 0.07, '#c97a3a', { e: LESK });
        g.push()
          .t(x + q, 0.77, zF + 0.06)
          .rx(a);
        kr(g, 0, 0, 0, 0.026, 0.42, 0.03, '#d8954a', { e: LESK });
        g.pop();
      }
      g.push()
        .t(x, 0.77, zF + 0.06)
        .rx(a);
      kr(g, 0, 0.4, 0.01, 0.34, 0.045, 0.05, '#2a1a12');
      valec(g, [0, 0.42, 0.03], [0, 0.42, 0.15], 0.026, '#7a2a1e', 6);
      g.pop();
      // černý otočný regulátor
      valec(g, [x, 0.6, zF], [x, 0.6, zF + 0.05], 0.05, '#1c1a18', 9);
      pas(g, [x, 0.6], [x + 0.03, 0.64], 0.014, zF + 0.053, '#d8d2ba');
    }
    // štít s kulatým synchronoskopem uprostřed
    g.push().t(0, 1.93, zF + 0.04);
    ext(
      g,
      [[0.34, 0], [0.33, 0.1], ...arc(0, 0.06, 0.24, 0.35, PI - 0.35, 8).map(([x, y]) => [x, Math.min(0.265, y)] as V2), [-0.33, 0.1], [-0.34, 0]],
      0.07,
      '#3a4540',
      '#26302c'
    );
    g.pop();
    merak(g, 0, 2.05, zF + 0.05, 0.115, 0.4, { on, c: '#d8ffe0', seg: 14, lem: MOS });
    // tři sběrnice na porcelánových izolátorech, vidět shora
    for (const [k, z] of [
      [0, -0.36],
      [1, -0.26],
      [2, -0.16]
    ]) {
      for (const m of [-1, 1])
        for (const x of k == 2 ? [0.62, 1.3] : [0.42, 1.3]) {
          g.push().t(m * x, 1.985, z);
          rot(
            g,
            [
              [0.03, 0],
              [0.045, 0.035],
              [0.02, 0.05],
              [0.03, 0.09]
            ],
            '#d2cbb4',
            { seg: 6, e: -0.3 }
          );
          g.pop();
        }
      const c = ['#c2a02e', '#3f8a4a', '#b3322a'][k];
      for (const [a, b] of k == 2
        ? [
            [-1.42, -0.42],
            [0.42, 1.42]
          ]
        : [[-1.42, 1.42]])
        nos(g, [a, 2.075, z], [b, 2.075, z], 0.045, 0.02, c, { e: -0.2 });
    }
    // gumový koberec před panelem
    kr(g, 0, 0, 0.24, W - 0.1, 0.018, 0.44, '#1f1d1c');
    for (let i = 0; i < 6; i++) vod(g, -W / 2 + 0.1, 0.06 + i * 0.068, W / 2 - 0.1, 0.085 + i * 0.068, 0.02, '#33302d');
  },
  // ═════════════ laboratoř ═════════════
  stul_lab(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#c2c8b8', s, 0.08, 0.2),
      W = 1.9,
      Y = 0.86;
    // skříňky s dvířky a zásuvkami, sokl
    kr(g, 0, 0, -0.06, W - 0.06, 0.09, 0.66, '#23211f');
    kv(g, 0, 0.09, -0.06, W, 0.71, 0.74, B, { b: 0.012 });
    vypln(g, 0, -0.06, W - 0.06, 0.68, 0.25, 0.78);
    for (let i = 0; i < 4; i++) {
      const x = -0.7 + i * 0.467,
        ote = o.broken && i == 1;
      kv(g, x, 0.62, 0.31, 0.43, 0.15, 0.02, '#d2d6c6', { b: 0.012 });
      if (ote) {
        ob(g, x - 0.2, 0.13, x + 0.2, 0.59, 0.312, '#1a1714');
        kv(g, x - 0.2, 0.13, 0.41, 0.02, 0.46, 0.2, '#c2c8b8', { b: 0.006 });
      } else kv(g, x, 0.13, 0.31, 0.43, 0.46, 0.02, '#d2d6c6', { b: 0.012 });
      for (const y of ote ? [0.69] : [0.5, 0.69]) kr(g, x, y, 0.336, 0.12, 0.02, 0.02, CHR, { e: LESK });
    }
    // deska z bílých kachlíků v tmavém rámu
    kv(g, 0, 0.8, -0.05, W + 0.06, 0.045, 0.82, '#2f3a38', { b: 0.012 });
    tiles(
      g,
      18,
      7,
      (u, v) => [(u - 0.5) * (W - 0.02), Y - 0.012, lp(0.33, -0.43, v)],
      (i, k) => (nz(i * 1.9 + s, k * 2.3) < 0.08 ? '#8f8a78' : (i + k) % 2 ? '#d2d4c8' : '#bcc2b8'),
      { merge: true, j: 0.03 }
    );
    // police na reagencie vzadu
    for (const x of [-0.92, 0, 0.92]) kv(g, x, Y - 0.02, -0.36, 0.035, 0.32, 0.17, '#7a8a84', { b: 0.006 });
    kv(g, 0, Y + 0.28, -0.36, W, 0.03, 0.2, '#8a9a92', { b: 0.008 });
    for (let i = 0; i < 9; i++) {
      if (nz(i * 2.1, s) < 0.16) continue;
      const x = -0.84 + i * 0.21,
        c = ['#7a4418', '#2f5f9a', '#7a4418', '#3f7a4a', '#8f2a4a'][i % 5];
      lahev(g, x, Y + 0.31, -0.36, i % 3 ? 0.15 : 0.13, c, { r: i % 3 ? 0.042 : 0.052, seg: 6, vicko: '#1d1a18', e: -0.35 });
      ob(g, x - 0.028, Y + 0.34, x + 0.028, Y + 0.385, -0.36 + 0.05, '#d8d2ba');
    }
    for (let i = 0; i < 4; i++)
      kv(g, -0.72 + i * 0.16, Y - 0.01, -0.37, 0.13, 0.1 + 0.05 * (i % 2), 0.12, ['#a5805a', '#d8d2ba', '#6a7a8a', '#d8d2ba'][i], { b: 0.008 });
    // destilace: stojan, kahan s modrým plamenem, baňka, chladič do kuželky
    const [gz, ge] = zar('#4dffb0', 0.42, 0.42),
      [mz, me] = zar('#58a8ff', 0.5, 0.42),
      banka = (x: number, y: number, z: number, R: number, c: Cl, e: number, H: number) => {
        g.push().t(x, y, z);
        // kapalina vyplňuje spodek, nahoře světlé sklo a hrdlo
        rot(
          g,
          [
            [0, 0],
            [R * 0.7, R * 0.22],
            [R, R],
            [R * 0.72, R * 1.7],
            [R * 0.26, R * 2.1],
            [R * 0.24, H],
            [R * 0.34, H + 0.008]
          ],
          (p: V3) => (p[1] < R * 1.25 ? C(c) : C('#b9d0cc')),
          { seg: 10, e: e > 0 ? e : -0.4 }
        );
        g.pop();
      };
    if (!o.broken) {
      kr(g, -0.6, Y - 0.01, 0.0, 0.26, 0.02, 0.17, '#1d1f1e');
      nos(g, [-0.7, Y, 0.0], [-0.7, Y + 0.42, 0.0], 0.017, 0.017, CHR, { e: LESK });
      nos(g, [-0.7, Y + 0.33, 0.0], [-0.56, Y + 0.33, 0.0], 0.02, 0.02, MOS);
      valec(g, [-0.56, Y, 0.0], [-0.56, Y + 0.085, 0.0], 0.022, MOS, 7, { e: LESK });
      if (on) {
        g.push().t(-0.56, Y + 0.085, 0.0);
        rot(
          g,
          [
            [0, 0],
            [0.024, 0.02],
            [0.014, 0.05],
            [0, 0.085]
          ],
          mz,
          { seg: 5, e: me }
        );
        g.pop();
      }
      obruc2(g, -0.56, Y + 0.165, 0, 0.055, 0.007, '#5f625d');
      banka(-0.56, Y + 0.165, 0, 0.075, on ? dk('#ffae4a', 0.42) : '#b8743a', on ? 0.85 : 0, 0.25);
      pipe(
        g,
        [
          [-0.56, Y + 0.41, 0],
          [-0.52, Y + 0.45, 0.01],
          [-0.44, Y + 0.42, 0.02]
        ],
        0.014,
        '#c2dcd8',
        { seg: 5 }
      );
      nos(g, [-0.45, Y + 0.425, 0.02], [-0.1, Y + 0.2, 0.05], 0.05, 0.05, '#a9ccd0', { e: -0.4 });
      for (let i = 0; i < 5; i++) {
        const t = 0.12 + i * 0.19;
        kr(g, lp(-0.45, -0.1, t), Y + lp(0.425, 0.2, t) - 0.03, lp(0.02, 0.05, t), 0.022, 0.06, 0.06, '#5f93b0', { rz: -0.57 });
      }
      pipe(
        g,
        [
          [-0.11, Y + 0.205, 0.05],
          [-0.06, Y + 0.18, 0.05],
          [-0.05, Y + 0.14, 0.05]
        ],
        0.011,
        '#c2dcd8',
        { seg: 4 }
      );
    } else {
      debris(g, r, 9, 0.5, 0.1, 0.04, ['#b9d0cc', '#7a4418'], Y);
      kaluz(g, -0.5, Y + 0.003, 0.08, 0.24, 0.17, '#4a7a3f', s, -0.3);
    }
    // kuželová baňka se svítící zelenou kapalinou, zkumavky ve stojánku
    g.push().t(-0.05, Y, 0.05);
    rot(
      g,
      [
        [0.085, 0],
        [0.09, 0.012],
        [0.05, 0.085]
      ],
      on ? gz : '#2f7a56',
      { seg: 10, e: on ? ge : -0.3 }
    );
    rot(
      g,
      [
        [0.05, 0.085],
        [0.026, 0.125],
        [0.026, 0.15],
        [0.034, 0.155]
      ],
      '#b9d0cc',
      { seg: 10, e: -0.4 }
    );
    g.pop();
    g.push().t(0.24, Y, 0.16).ry(0.12);
    for (const y of [0, 0.075]) kr(g, 0, y, 0, 0.32, 0.016, 0.075, '#9a6a3a');
    for (const x of [-0.155, 0.155]) kr(g, x, 0, 0, 0.016, 0.1, 0.075, '#8a5a2e');
    for (let i = 0; i < 6; i++) {
      const c = ['#b3281f', '#d8a02a', '#3f9a5a', '#3f7ac2', '#8a4aa5', '#d8d2ba'][(i + r.seed) % 6];
      valec(g, [-0.12 + i * 0.048, 0.012, 0], [-0.12 + i * 0.048, 0.14, 0], 0.016, (p: V3) => (p[1] < 0.1 ? C(c) : C('#c2dcd8')), 5, { e: -0.3 });
      kr(g, -0.12 + i * 0.048, 0.095, 0, 0.034, 0.03, 0.034, c);
    }
    g.pop();
    // mikroskop: černé tělo, mosazný tubus
    g.push().t(0.66, Y, 0.04).ry(-0.5);
    kv(g, 0, 0, 0, 0.17, 0.03, 0.24, '#1d1f20', { b: 0.01 });
    kv(g, 0, 0.03, -0.08, 0.055, 0.22, 0.05, '#1d1f20', { b: 0.01 });
    kv(g, 0, 0.1, 0.02, 0.15, 0.018, 0.14, '#33373a', { b: 0.004 });
    nos(g, [0, 0.24, -0.08], [0, 0.27, 0.03], 0.05, 0.05, '#1d1f20');
    g.push().t(0, 0.26, 0.03).rx(0.32);
    valec(g, [0, -0.12, 0], [0, 0.0, 0], 0.024, '#8a8d88', 8, { e: LESK });
    valec(g, [0, 0.0, 0], [0, 0.14, 0], 0.034, MOS, 9, { e: LESK });
    valec(g, [0, 0.14, 0], [0, 0.18, 0], 0.026, '#1d1f20', 8);
    g.pop();
    for (const m of [-1, 1]) valec(g, [m * 0.028, 0.09, -0.08], [m * 0.055, 0.09, -0.08], 0.026, MOS, 7, { e: LESK });
    g.pop();
    // sešit s měřením, pero, miska
    list(g, 0.36, Y + 0.004, -0.16, 0.24, 0.17, 0.2, '#e0dac2', 4);
    nos(g, [0.42, Y + 0.012, -0.08], [0.56, Y + 0.012, -0.13], 0.012, 0.012, '#8f2a22');
    g.push().t(-0.3, Y, 0.24);
    rot(
      g,
      [
        [0.06, 0],
        [0.07, 0.022],
        [0.062, 0.022],
        [0, 0.01]
      ],
      '#c2dcd8',
      { seg: 10, e: -0.4 }
    );
    g.pop();
    g.push()
      .t(-0.3, Y + 0.012, 0.24)
      .rx(-PI / 2);
    disc(g, 0.05, '#c2742a', { seg: 9 });
    g.pop();
  },
  mraznicka_lab(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      B = nater('#cfd4d0', s, 0.07, 0.2),
      W = 0.86,
      zF = 0.3,
      zB = -0.44,
      H = 1.74,
      [k, e] = zar('#6ab4f0', 0.13, 0.34);
    // skříň: záda, boky, strop a dno, uvnitř dutina
    kr(g, 0, 0, (zF + zB) / 2, W - 0.06, 0.08, zF - zB - 0.06, '#1d2022');
    kv(g, 0, 0.08, zB + 0.035, W, H - 0.08, 0.07, B, { b: 0.012 });
    for (const m of [-1, 1]) kv(g, m * (W / 2 - 0.04), 0.08, (zF + zB) / 2, 0.08, H - 0.08, zF - zB, B, { b: 0.02 });
    kv(g, 0, 0.08, (zF + zB) / 2, W - 0.1, 0.26, zF - zB, B, { b: 0.01 });
    kv(g, 0, H - 0.2, (zF + zB) / 2, W, 0.2, zF - zB, B, { b: 0.025 });
    for (let i = 0; i < 4; i++) ob(g, -0.3, 0.13 + i * 0.04, 0.3, 0.152 + i * 0.04, zF + 0.002, '#2a3032');
    // namodralý vnitřek se svitem, police s krabičkami a ampulemi
    ob(g, -W / 2 + 0.08, 0.34, W / 2 - 0.08, H - 0.2, -0.16, on ? k : '#33454e', on ? e : 0, 0.7);
    for (const m of [-1, 1]) {
      g.push()
        .t(m * (W / 2 - 0.082), 0, 0)
        .ry((-m * PI) / 2);
      ob(g, -zF, 0.34, 0.16, H - 0.2, 0, on ? dk(k, 0.6) : '#2f4048', on ? e : 0, 0.7);
      g.pop();
    }
    const CA: Cl[] = ['#b3281f', '#3f9a5a', '#d8a02a', '#3f6ac2', '#d8dcd8'];
    for (let q = 0; q < 4; q++) {
      const y = 0.36 + q * 0.3;
      kr(g, 0, y, 0.06, W - 0.17, 0.018, 0.4, '#b9c6ca', { e: -0.3 });
      for (let i = 0; i < 3; i++) {
        const x = -0.23 + i * 0.23;
        if (nz(i * 3.3 + q * 1.7, s) < 0.14) continue;
        if ((i + q) % 2) {
          // stojánek s ampulemi
          kr(g, x, y + 0.018, 0.12, 0.19, 0.05, 0.14, '#5f7f8f');
          for (let j = 0; j < 4; j++) {
            valec(g, [x - 0.068 + j * 0.045, y + 0.05, 0.15], [x - 0.068 + j * 0.045, y + 0.135, 0.15], 0.017, '#c9dce4', 5, { e: -0.4 });
            kr(g, x - 0.068 + j * 0.045, y + 0.12, 0.15, 0.036, 0.032, 0.036, CA[(q + i) % 5]);
          }
        } else {
          kv(g, x, y + 0.018, 0.1, 0.18, 0.13 + 0.04 * (q % 2), 0.2, i ? '#c2cdd2' : '#8fa9b8', { b: 0.01 });
          ob(g, x - 0.05, y + 0.06, x + 0.05, y + 0.1, 0.204, CA[(q * 2 + i) % 5]);
        }
      }
    }
    // dveře: kovový rám, šikmé odlesky skla, jinovatka v rozích
    g.push();
    if (o.broken)
      g.t(-W / 2 + 0.02, 0, zF)
        .ry(-0.12)
        .t(W / 2 - 0.02, 0, -zF);
    const D = zF + 0.02;
    for (const [x0, y0, x1, y1] of [
      [-W / 2 + 0.02, 0.3, W / 2 - 0.02, 0.37],
      [-W / 2 + 0.02, H - 0.23, W / 2 - 0.02, H - 0.16],
      [-W / 2 + 0.02, 0.3, -W / 2 + 0.1, H - 0.16],
      [W / 2 - 0.1, 0.3, W / 2 - 0.02, H - 0.16]
    ])
      kr(g, (x0 + x1) / 2, y0, D, x1 - x0, y1 - y0, 0.045, '#a9b0ae', { e: LESK });
    for (const [a, w] of [
      [-0.12, 0.07],
      [0.02, 0.028]
    ])
      pas(g, [a, 0.6], [a + 0.24, 1.24], w * 0.7, D + 0.018, '#8fb9cc', -0.3);
    const RO: [number, number, number, number][] = [
      [-W / 2 + 0.1, 0.37, 1, 1],
      [W / 2 - 0.1, 0.37, -1, 1],
      [-W / 2 + 0.1, H - 0.23, 1, -1],
      [W / 2 - 0.1, H - 0.23, -1, -1]
    ];
    for (const [x, y, a, b] of RO)
      for (let i = 0; i < 4; i++) {
        const A: V3 = [x, y, D + 0.016],
          P: V3 = [x + a * (0.05 + 0.055 * (3 - i)) * r.f(0.7, 1.1), y + b * 0.045 * i, D + 0.016],
          Q: V3 = [x + a * 0.035 * (3 - i), y + b * (0.05 + 0.06 * i) * r.f(0.7, 1.1), D + 0.016];
        a * b > 0 ? t3(g, A, P, Q, '#e4eff4') : t3(g, A, Q, P, '#e4eff4');
      }
    pipe(
      g,
      [
        [W / 2 - 0.06, 0.82, D + 0.02],
        [W / 2 - 0.06, 0.84, D + 0.075],
        [W / 2 - 0.06, 1.12, D + 0.075],
        [W / 2 - 0.06, 1.14, D + 0.02]
      ],
      0.017,
      '#d2d6d2',
      { seg: 5, e: LESK }
    );
    g.pop();
    // displej s teplotou, výstražný trojúhelník, vývod chlazení nahoře
    kv(g, -0.18, H - 0.14, zF + 0.0, 0.32, 0.1, 0.02, '#14181a', { b: 0.004 });
    {
      const [rk, re] = zar('#ff5a3a', 0.7, 0.45);
      g.push().t(-0.18, H - 0.125, zF + 0.013);
      napis(g, '-80', 0.066, on ? rk : '#4a1a14', { t: 0.015, e: on ? re : 0 });
      g.pop();
      kontr(g, 0.1, H - 0.09, zF + 0.004, 0.04, 0.04, '#5cff8a', on);
    }
    g.push().t(0.28, H - 0.15, zF + 0.004);
    t3(g, [-0.06, 0, 0], [0.06, 0, 0], [0, 0.11, 0], '#d8a82a');
    kr(g, 0, 0.03, 0.002, 0.014, 0.045, 0.004, '#1d1a17');
    g.pop();
    kv(g, 0, H, -0.12, 0.62, 0.1, 0.42, '#8a9492', { b: 0.02 });
    for (let i = 0; i < 6; i++) kr(g, -0.24 + i * 0.096, H + 0.1, -0.12, 0.05, 0.012, 0.34, '#2a3032');
    // námraza na hraně stropu, zápisník na boku
    for (let i = 0; i < 8; i++) {
      const x = -0.4 + i * 0.1 + r.f(-0.02, 0.02);
      t3(g, [x - 0.03, H - 0.2, zF + 0.003], [x, H - 0.2 - r.f(0.03, 0.08), zF + 0.003], [x + 0.03, H - 0.2, zF + 0.003], '#e4eff4');
    }
    g.push()
      .t(W / 2 + 0.004, 0.98, 0.0)
      .ry(PI / 2);
    kv(g, 0, 0, 0, 0.22, 0.32, 0.016, '#8a5a30', { b: 0.004 });
    ob(g, -0.09, 0.02, 0.09, 0.27, 0.019, '#e0dac2');
    for (let i = 0; i < 5; i++) ob(g, -0.07, 0.06 + i * 0.038, 0.07 - 0.03 * (i % 2), 0.072 + i * 0.038, 0.021, '#5a5444');
    kr(g, 0, 0.28, 0.02, 0.08, 0.035, 0.014, CHR);
    g.pop();
    if (o.broken) kaluz(g, 0.02, 0.006, 0.4, 0.4, 0.09, '#3f5a66', s, -0.4);
  },
  // ═════════════ venkov, sklep, jurta ═════════════
  pec_ruska(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      BI = (p: V3): C3 => {
        const n = nz2(p[0] * 2.6 + s, p[1] * 2.6, p[2] * 2.6);
        return mx(
          mx(dk('#d6cfba', 0.84 + 0.2 * nz(p[0] * 7, p[1] * 7 + s, p[2] * 7)), '#8a7a5e', 0.55 * sst(0.35, 0, p[1])),
          '#a5583a',
          0.85 * sst(0.7, 0.76, n)
        );
      },
      SA = (p: V3): C3 => mx(BI(p), '#1d1815', sst(0.42, 0.05, Math.hypot((p[0] + 0.32) * 0.95, Math.max(0, p[1] - 1.05) * 0.75))),
      ZP = 0.62; // líc čela pece
    // podezdívka s výklenkem na dříví, dřevěná hrana
    kv(g, 0, 0, -0.14, 1.88, 0.12, 1.56, '#7a6a52', { b: 0.02 });
    for (const [x, w] of [
      [-0.86, 0.16],
      [0.42, 1.02]
    ])
      kv(g, x, 0.1, -0.14, w, 0.62, 1.5, BI, { b: 0.03 });
    kr(g, -0.5, 0.1, -0.46, 0.62, 0.6, 0.72, '#2b2019');
    kv(g, -0.44, 0.1, -0.86, 0.72, 0.62, 0.06, BI, { b: 0.01 });
    kv(g, 0, 0.7, -0.14, 1.88, 0.09, 1.54, BI, { b: 0.03 });
    for (let i = 0; i < 7; i++) {
      const y = 0.17 + Math.floor(i / 3) * 0.11 + (i % 3 == 1 ? 0.01 : 0),
        x = -0.68 + (i % 3) * 0.15 + (Math.floor(i / 3) % 2) * 0.07;
      valec(g, [x, y, -0.1], [x + r.f(-0.02, 0.02), y, 0.6], 0.06, (p: V3) => (p[2] > 0.55 ? C('#c9a06a') : C('#5f4630')), 6);
    }
    // tělo pece s klenutým ústím; vzadu nižší s lůžkem
    vypln(g, 0, -0.3, 1.78, 1.1, 0.2, 1.32, '#6a4a34', 0.2);
    for (const S of [1, 2, 3]) {
      g.push()
        .t(0, 0, -0.14)
        .ry((S * PI) / 2);
      const L = S % 2 ? 1.5 : 1.84,
        n = S % 2 ? 0.92 : 0.75;
      pn(g, [-L / 2, 0.78, n], [L / 2, 0.78, n], [L / 2, 1.34, n], [-L / 2, 1.34, n], 8, 5, BI);
      g.pop();
    }
    {
      // čelo s otvorem
      const K = klenba(0.66, 0.46, 0, 7).map(([x, y]) => [x - 0.32, y + 0.82] as V2);
      g.push().t(0, 0, ZP);
      ext(
        g,
        [
          [-0.92, 0.78],
          [0.92, 0.78],
          [0.92, 1.34],
          [-0.92, 1.34]
        ],
        0.02,
        SA,
        undefined,
        { holes: [K] }
      );
      g.pop();
      // klenutá pec uvnitř: žár na dně, saze nahoře
      const [ck, ce] = zar('#ff7a22', 0.5, 0.45),
        P = klenba(0.66, 0.46, 0, 7);
      patch(
        g,
        P.length - 1,
        4,
        (u, v) => {
          const [x, y] = P[Math.round(u * (P.length - 1))];
          return [x * (1 - v * 0.12) - 0.32, 0.82 + y * (1 - v * 0.1), ZP - v * 0.8];
        },
        (p, u, v) => (on ? dk(mx(ck, '#ffb040', 0.2), 0.12 + 0.75 * v * sst(1.3, 0.85, p[1])) : dk('#2a211c', 0.8)),
        { flip: true, e: on ? ce : 0 }
      );
      ob(g, -0.62, 0.82, -0.02, 1.24, ZP - 0.78, on ? dk(ck, 0.7) : '#1a1512', on ? ce : 0, 1.2);
      vod(g, -0.62, ZP - 0.8, -0.02, ZP, 0.822, on ? dk(ck, 0.5) : '#2f2822', on ? ce * 0.7 : 0);
      if (on) {
        g.push().t(-0.36, 0.83, ZP - 0.42);
        for (const a of [0.3, 1.7, 2.8])
          nos(g, [-Math.cos(a) * 0.16, 0.03, -Math.sin(a) * 0.12], [Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.12], 0.05, 0.05, '#2b1a12');
        fire(g, r, 0.13, 0.24, 5);
        g.pop();
      }
      // cihlový oblouk kolem ústí
      for (let i = 1; i < K.length - 2; i++)
        nos(g, [K[i][0], K[i][1], ZP + 0.012], [K[i + 1][0], K[i + 1][1], ZP + 0.012], 0.075, 0.035, dk('#a5583a', i % 2 ? 0.95 : 0.72), {
          up: [0, 0, 1],
          cap: false
        });
      for (const x of [K[0][0], K[K.length - 1][0]]) kr(g, x, 0.8, ZP + 0.01, 0.07, 0.17, 0.04, '#8f4a30');
    }
    // předpecí s hrnci, příklop opřený vedle
    kv(g, -0.32, 0.76, 0.76, 1.0, 0.06, 0.3, '#b5a88c', { b: 0.02 });
    kv(g, -0.32, 0.1, 0.74, 0.96, 0.05, 0.2, '#8a7a5e', { b: 0.015 });
    for (const x of [-0.78, 0.14]) kv(g, x, 0.1, 0.72, 0.09, 0.67, 0.18, BI, { b: 0.02 });
    const hrnec = (x: number, z: number, R: number, c: Cl) => {
      g.push().t(x, 0.82, z);
      rot(
        g,
        [
          [R * 0.55, 0],
          [R * 0.95, R * 0.75],
          [R, R * 1.15],
          [R * 0.72, R * 1.7],
          [R * 0.82, R * 1.85],
          [R * 0.66, R * 1.8]
        ],
        (p: V3) => dk(c, 0.7 + 0.5 * nz(p[0] * 14 + s, p[1] * 14, p[2] * 14)),
        { seg: 10, e: -0.2 }
      );
      g.pop();
      g.push()
        .t(x, 0.82 + R * 1.7, z)
        .rx(-PI / 2);
      disc(g, R * 0.7, '#7a4a24', { seg: 9 });
      g.pop();
    };
    hrnec(-0.62, 0.78, 0.095, '#5a3a28');
    if (!o.broken) hrnec(-0.06, 0.8, 0.075, '#a5562e');
    // komín nad ústím: zužující se plášť s římsami a malovanými květy
    g.push().t(-0.42, 0, 0.12);
    krHran(g, 1.32, 1.62, 0.98, 0.62, SA, 3, 0.98, 0.62);
    krHran(g, 1.62, 1.86, 0.62, 0.62, BI, 2, 0.62, 0.62);
    kv(g, 0, 1.58, 0, 0.7, 0.06, 0.7, BI, { b: 0.02 });
    kv(g, 0, 1.83, 0, 0.7, 0.06, 0.7, BI, { b: 0.02 });
    vod(g, -0.2, -0.2, 0.2, 0.2, 1.893, '#1a1512');
    g.pop();
    // lidová malba: květy na čele a na boku
    const kvet = (R: number, a: Cl, b: Cl) => {
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * TAU;
        g.push().t(Math.cos(q) * R * 0.6, Math.sin(q) * R * 0.6, 0);
        disc(g, R * 0.42, a, { seg: 5 });
        g.pop();
      }
      g.push().t(0, 0, 0.003);
      disc(g, R * 0.34, b, { seg: 6 });
      g.pop();
      for (const m of [-1, 1])
        t3(
          g,
          [m * R * 0.8, -R * 0.7, 0],
          m > 0 ? [m * R * 2.0, -R * 0.5, 0] : [m * R * 1.2, -R * 1.3, 0],
          m > 0 ? [m * R * 1.2, -R * 0.1 - R * 0.2, 0] : [m * R * 2.0, -R * 0.5, 0],
          '#3f7a4a'
        );
    };
    g.push().t(0.5, 1.09, ZP + 0.004);
    kvet(0.13, '#2f5f9a', '#d8a02a');
    g.pop();
    g.push()
      .t(0.924, 0, -0.14)
      .ry(PI / 2);
    for (const [x, c] of [
      [-0.45, '#b3322a'],
      [0.0, '#2f5f9a'],
      [0.45, '#b3322a']
    ] as [number, Cl][]) {
      g.push().t(x, 1.08, 0);
      kvet(0.11, c, '#d8a02a');
      g.pop();
    }
    ob(g, -0.74, 1.27, 0.74, 1.3, 0.001, '#2f5f9a');
    g.pop();
    ob(g, 0.18, 1.27, 0.9, 1.3, ZP + 0.004, '#2f5f9a');
    // lůžko nahoře: pestrá deka, dva polštáře, kocour
    kv(g, 0.0, 1.33, -0.14, 1.9, 0.055, 1.56, fosna('#8a6038', s, 0, 0.2), { b: 0.015 });
    if (!o.broken) {
      tiles(
        g,
        11,
        9,
        (u, v) => [lp(0.14, 0.9, u), 1.415 + 0.022 * nz(u * 5 + s, v * 5), lp(0.55, -0.62, v)],
        (i, k) =>
          i % 3 == 2 || k % 3 == 2 ? '#8f2a26' : ['#d8a83a', '#2f5f8a', '#d2cab0', '#3f7a4a'][(Math.floor(i / 3) + Math.floor(k / 3) * 3) % 4],
        { j: 0.05 }
      );
      q4(g, [0.9, 1.39, 0.55], [0.9, 1.39, -0.62], [0.9, 1.43, -0.62], [0.9, 1.43, 0.55], '#7a2a22');
      for (const [x, z, c] of [
        [0.32, -0.72, '#d2cab0'],
        [0.7, -0.7, '#b3322a']
      ] as [number, number, Cl][])
        polstar(g, x, 1.4, z, 0.36, 0.14, 0.28, p => dk(c, 0.85 + 0.25 * nz(p[0] * 9 + s, p[2] * 9)), { ry: x > 0.5 ? 0.15 : -0.1, r: 0.06 });
      // kocour stočený do klubíčka
      g.push().t(0.58, 1.43, 0.16).s(1.25);
      blob(g, 0.17, 0.095, 0.13, p => (Math.floor(Math.atan2(p[2], p[0]) * 4 + 20) % 2 ? C('#2e2c2f') : C('#454247')), { seg: 10, n: 5, half: true });
      g.push().t(0.09, 0.045, 0.1);
      blob(g, 0.058, 0.05, 0.05, p => (p[2] > 0.02 ? C('#d8d2c4') : C('#38353a')), { seg: 7, n: 4 });
      for (const m of [-1, 1]) t3(g, [m * 0.035 - 0.018, 0.035, 0.01], [m * 0.035 + 0.018, 0.035, 0.01], [m * 0.04, 0.085, 0], '#2e2c2f');
      g.pop();
      pipe(
        g,
        [
          [-0.13, 0.03, 0.05],
          [-0.08, 0.035, 0.135],
          [0.03, 0.03, 0.155]
        ],
        [0.028, 0.025, 0.014],
        (p: V3) => (p[0] > 0.0 ? C('#d8d2c4') : C('#2e2c2f')),
        { seg: 5, cap: true }
      );
      g.pop();
    } else debris(g, r, 10, 0.7, 0.6, 0.09, ['#d6cfba', '#a5583a'], 1.39);
    // pohrabáč a vidlice opřené o roh
    nos(g, [0.3, 0.02, 0.92], [0.42, 1.24, 0.66], 0.028, 0.028, '#7a5a38');
    nos(g, [0.46, 0.02, 0.9], [0.52, 1.1, 0.66], 0.024, 0.024, '#3a3632');
  },
  truhla_malovana(g, r, o) {
    const s = r.f(0, 40),
      TY = (p: V3): C3 =>
        mx(dk('#1f6a72', 0.78 + 0.4 * nz(p[0] * 5 + s, p[1] * 5, p[2] * 5)), '#6b4a30', 0.8 * sst(0.7, 0.8, nz(p[0] * 8 + s, p[1] * 8, p[2] * 8))),
      ZE = '#3a3632',
      W = 1.66,
      D = 0.78,
      H = 0.46;
    for (const x of [-0.72, 0.72]) for (const z of [-0.28, 0.3]) kv(g, x, 0, z, 0.16, 0.08, 0.16, '#5a3a22', { b: 0.02 });
    kv(g, 0, 0.07, 0, W, H - 0.07, D, TY, { b: 0.015 });
    vypln(g, 0, 0, W - 0.08, D - 0.08, 0.2, 0.44, '#8f2a2e', 0.1);
    // klenuté víko: oblouk podél X s červenými poli
    const A = o.broken ? -0.17 : 0;
    g.push()
      .t(0, H + 0.005, -D / 2 - 0.01)
      .rx(A);
    const n = 8,
      Q = (u: number): V2 => [0.02 + (D + 0.02) * (0.5 + 0.5 * Math.cos(PI * (1 - u))), 0.055 + Math.sin(u * PI) * 0.22];
    patch(
      g,
      14,
      n,
      (u, v) => {
        const [z, y] = Q(1 - v);
        return [(u - 0.5) * (W + 0.06), y, z];
      },
      (p, u) => {
        const k = Math.round(u * 14);
        return k % 5 == 2 ? dk('#a5322a', 0.85 + 0.3 * nz(p[0] * 7, p[2] * 7 + s)) : TY(p);
      }
    );
    for (const m of [-1, 1]) {
      const P = Array.from({ length: n + 1 }, (_, i) => Q(i / n));
      g.push()
        .t((m * (W + 0.06)) / 2, 0, 0)
        .ry((m * PI) / 2);
      ext(
        g,
        P.map(([z, y]): V2 => [m > 0 ? -z : z, y]),
        0.02,
        '#1a5a62',
        undefined,
        { back: false }
      );
      g.pop();
    }
    kv(g, 0, 0, D / 2 + 0.01, W + 0.08, 0.06, D + 0.05, TY, { b: 0.012 });
    // železné pásy přes víko
    for (const x of [-0.56, 0, 0.56])
      for (let i = 0; i < n; i++) {
        const a = Q(i / n),
          b = Q((i + 1) / n);
        nos(g, [x, a[1] + 0.008, a[0]], [x, b[1] + 0.008, b[0]], 0.07, 0.014, ZE, { cap: false, e: -0.3 });
      }
    g.pop();
    // malovaná pole vpředu a na bocích: světlá deska s kyticí
    const kyt = (x: number, w: number) => {
      g.push().t(x, 0.265, 0);
      ob(g, -w / 2, -0.15, w / 2, 0.15, 0, '#d8c48a');
      ob(g, -w / 2 + 0.022, -0.128, w / 2 - 0.022, 0.128, 0.003, '#8f2a26');
      for (const m of [-1, 1])
        for (const [a, b] of [
          [0.06, -0.04],
          [0.13, 0.05]
        ])
          t3(
            g,
            [m * 0.01, -0.1, 0.006],
            m > 0 ? [m * (a + 0.05), b - 0.02, 0.006] : [m * a, b + 0.03, 0.006],
            m > 0 ? [m * a, b + 0.03, 0.006] : [m * (a + 0.05), b - 0.02, 0.006],
            '#4a9a5a'
          );
      for (const [a, b, R, c] of [
        [0, 0.03, 0.075, '#e8e0c4'],
        [-0.14, 0.0, 0.05, '#3f8ac2'],
        [0.14, 0.0, 0.05, '#3f8ac2'],
        [-0.1, 0.09, 0.032, '#e0a02a'],
        [0.1, 0.09, 0.032, '#e0a02a']
      ] as [number, number, number, Cl][]) {
        if (Math.abs(a) > w / 2 - 0.06) continue;
        for (let i = 0; i < 5; i++) {
          g.push().t(a + Math.cos(i * 1.257 + 0.3) * R * 0.55, b + Math.sin(i * 1.257 + 0.3) * R * 0.55, 0.008 + i * 0.0004);
          disc(g, R * 0.5, c, { seg: 5 });
          g.pop();
        }
        g.push().t(a, b, 0.013);
        disc(g, R * 0.32, c == '#e0a02a' ? '#8f2a26' : '#e0a02a', { seg: 5 });
        g.pop();
      }
      g.pop();
    };
    strana(g, W, D, 0, () => {
      g.t(0, 0, 0.004);
      kyt(-0.32, 0.4);
      kyt(0.32, 0.4);
      for (const x of [-0.56, 0.56]) kv(g, x, 0.08, 0.0, 0.07, H - 0.09, 0.014, ZE, { b: 0.004, e: -0.3 });
      // zámek s petlicí
      kv(g, 0, 0.24, 0.0, 0.15, 0.17, 0.02, ZE, { b: 0.006, e: -0.3 });
      if (!o.broken) {
        kv(g, 0, 0.36, 0.014, 0.06, 0.13, 0.018, '#5a544c', { b: 0.005, e: -0.3 });
        kv(g, 0, 0.27, 0.026, 0.1, 0.085, 0.03, MOS, { b: 0.012, e: LESK });
      }
    });
    for (const S of [1, 3])
      strana(g, W, D, S, () => {
        g.t(0, 0, 0.004);
        kyt(0, 0.46);
        pipe(
          g,
          [
            [-0.09, 0.4, 0],
            [-0.08, 0.36, 0.035],
            [0.08, 0.36, 0.035],
            [0.09, 0.4, 0]
          ],
          0.014,
          ZE,
          { seg: 4 }
        );
      });
    if (o.broken) {
      // vytažené vyšívané plátno
      vod(g, -W / 2 + 0.05, -D / 2 + 0.05, W / 2 - 0.05, D / 2 - 0.05, H + 0.004, '#2a1a14');
      patch(
        g,
        6,
        8,
        (u, v) => [
          -0.42 + u * 0.4 + 0.03 * Math.sin(v * 6),
          v < 0.45 ? H + 0.03 + 0.05 * Math.sin(v * 7) : lp(H + 0.02, 0.14, (v - 0.45) / 0.55),
          v < 0.45 ? lp(-0.1, D / 2 + 0.01, v / 0.45) : D / 2 + 0.03 + 0.01 * Math.sin(u * 11)
        ],
        (p, u, v) => (Math.round(v * 8) == 7 || Math.round(v * 8) == 5 ? C('#b3322a') : C('#d8d2bc')),
        { both: true, flat: true }
      );
      for (let i = 0; i < 4; i++)
        polstar(g, 0.12 + i * 0.15, H, r.f(-0.15, 0.15), 0.24, 0.07, 0.24, r.pick(['#b3322a', '#d8a83a', '#2f5f8a']), { ry: r() * 3 });
    }
  },
  police_kompoty(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7a5a3a', s, 0, 0.1),
      DS = fosna('#6b4c30', s + 3, 1, 0.1),
      W = 1.86,
      z = -0.2,
      d = 0.44,
      pol = [0.28, 0.72, 1.16, 1.58];
    for (const x of [-W / 2 + 0.035, W / 2 - 0.035]) for (const q of [-1, 1]) kv(g, x, 0, z + q * (d / 2 - 0.03), 0.07, 1.86, 0.06, DS, { b: 0.01 });
    for (let i = 0; i < 5; i++) kr(g, 0, 0.12 + i * 0.36, z - d / 2 + 0.01, W, 0.3, 0.018, hx(dk('#5a4430', 0.7 + 0.12 * (i % 3))));
    // obsah řad: jeden druh vedle druhého, každý drží barvu
    const DR: [Cl, Cl][] = [
        ['#a81f1c', '#c2a040'],
        ['#d8842a', '#a83a2a'],
        ['#4f7a34', '#b9b6a8'],
        ['#6a2350', '#c2a040'],
        ['#d8b83a', '#b9b6a8'],
        ['#8f3a1c', '#3f6a8a']
      ],
      p0 = Math.floor(s);
    for (const [k, y] of pol.entries()) {
      const pad = o.broken && k == 2;
      kv(g, 0, y - 0.035, z, W - 0.02, 0.035, d, D, { b: 0.008, rz: pad ? -0.06 : 0 });
      let i = 0;
      for (let x = -0.79; x < 0.84; x += 0.197, i++) {
        const [c, v] = DR[(Math.floor(i / 3) + k * 2 + p0) % 6];
        if (nz(i * 2.7 + s, k * 3.1) < (o.broken ? 0.42 : 0.2)) continue;
        const h = k == 3 ? 0.22 : 0.27 - 0.03 * (Math.floor(i / 3) % 2);
        if (pad && x > 0) continue;
        sklenice(g, x, y + (pad ? -x * 0.06 : 0), z + 0.1, h * 1.04, dk(c, 1.15), v, 5);
        // zadní řada jen naznačená tmavším válcem
        if (k < 3 && i % 2 == 0 && x < 0.6) kr(g, x + 0.09, y, z - 0.09, 0.13, h, 0.12, hx(dk(c, 0.6)), { ry: 0.4 });
        if (i % 3 == 1) ob(g, x - 0.045, y + h * 0.3, x + 0.045, y + h * 0.55, z + 0.1 + h * 0.355, '#d8d0b0');
      }
    }
    // dole bedýnka s jablky, soudek; na boku pletenec česneku a cibule
    for (const [y, q] of [
      [0, 0.2],
      [0.09, 0.2],
      [0, -0.16],
      [0.09, -0.16]
    ])
      kr(g, -0.46, y + 0.01, z + 0.02 + q, 0.72, 0.075, 0.02, '#8a6a42');
    for (const m of [-1, 1]) kr(g, -0.46 + m * 0.36, 0.01, z + 0.04, 0.03, 0.17, 0.4, '#7a5a38');
    for (let i = 0; i < 7; i++) {
      g.push().t(-0.72 + (i % 5) * 0.13, 0.15 + (i > 4 ? 0.03 : 0), z + (i > 4 ? 0.12 : -0.02));
      blob(g, 0.062, 0.056, 0.062, i % 3 ? '#b3322a' : '#c9a83a', { seg: 5, n: 3 });
      g.pop();
    }
    g.push().t(0.42, 0, z + 0.03);
    rot(
      g,
      [
        [0.15, 0],
        [0.165, 0.04],
        [0.17, 0.07],
        [0.18, 0.12],
        [0.165, 0.17],
        [0.15, 0.225]
      ],
      (p, u, v) =>
        Math.round(v * 5) == 1 || Math.round(v * 5) == 4 ? C('#4a4640') : dk('#8a5c34', 0.75 + 0.4 * nz(Math.atan2(p[2], p[0]) * 6 + s, 1)),
      { seg: 9, flat: true }
    );
    rot(
      g,
      [
        [0.15, 0.215],
        [0, 0.215]
      ],
      '#c9c0a0',
      { seg: 10 }
    );
    g.pop();
    for (const [z2, c] of [
      [z + 0.12, '#e0d8c4'],
      [z - 0.08, '#b8742e']
    ] as [number, Cl][]) {
      nos(g, [W / 2 + 0.01, 1.74, z2], [W / 2 + 0.03, 1.12, z2], 0.022, 0.022, '#a5905a');
      for (let i = 0; i < 6; i++) {
        g.push().t(W / 2 + 0.028 + (i % 2) * 0.012, 1.66 - i * 0.095, z2 + (i % 2 ? 0.03 : -0.03));
        blob(g, 0.034, 0.042, 0.042, c, { seg: 5, n: 3 });
        g.pop();
      }
    }
    if (o.broken) {
      kaluz(g, 0.42, 0.006, 0.26, 0.4, 0.2, '#6a1716', s, -0.35);
      debris(g, r, 10, 0.34, 0.12, 0.05, ['#a9c0b8', '#c2a040'], 0.01);
    }
  },
  hromada_brambor(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7a5c3a', s, 0, 0.1),
      BR: Cl[] = ['#b58a4e', '#a5763c', '#c29a5e', '#8f6838'];
    // prkenná ohrada: záda a boky, vpředu jen nízké prkno
    for (let i = 0; i < 3; i++) {
      kr(g, 0, 0.02 + i * 0.17, -0.46, 0.96, 0.155, 0.03, hx(D([0.1, i * 3, 0])));
      if (i < 2) for (const m of [-1, 1]) kr(g, m * 0.465, 0.02 + i * 0.17, -0.1, 0.03, 0.155, 0.72, hx(dk('#7a5c3a', 0.8 + 0.2 * ((i + m) % 2))));
    }
    for (const m of [-1, 1]) for (const z of [-0.43, 0.24]) kv(g, m * 0.44, 0, z, 0.06, z < 0 ? 0.58 : 0.4, 0.06, '#5f452c', { b: 0.01 });
    kr(g, 0, 0.01, 0.24, 0.86, 0.13, 0.03, '#8a6a42');
    // jádro hromady a brambory na povrchu
    const V = (x: number, z: number) => 0.44 * (1 - (x / 0.62) ** 2) * sst(0.62, -0.32, z) + 0.05;
    patch(
      g,
      12,
      9,
      (u, v) => {
        const x = (u - 0.5) * 0.86,
          z = lp(0.46, -0.44, v);
        return [x, Math.max(0.006, V(x, z) - 0.03 + 0.05 * nz(x * 9 + s, z * 9)), z];
      },
      p => dk('#7a5a34', 0.45 + 0.75 * nz(p[0] * 13 + s, p[2] * 13)),
      { j: 0.08 }
    );
    const n = 74;
    for (let i = 0; i < n; i++) {
      const u = (i * 0.618 + s) % 1,
        v = (i + 0.5) / n,
        x = (u - 0.5) * 0.8,
        z = lp(0.4, -0.38, v);
      if (z > 0.2 && Math.abs(x) > 0.3) continue;
      g.push()
        .t(x, V(x, z) + 0.012, z)
        .ry(i * 2.4)
        .rz(0.3 * Math.sin(i));
      blob(g, r.f(0.066, 0.09), r.f(0.046, 0.058), r.f(0.052, 0.064), p => dk(BR[i % 4], 0.8 + 0.5 * nz(p[0] * 26 + i, p[1] * 26, p[2] * 26)), {
        seg: 6,
        n: 3,
        amp: 0.1,
        s: i
      });
      g.pop();
      // klíčky
      if (o.broken ? i % 3 == 0 : i % 11 == 4)
        for (const a of [0, 2])
          nos(g, [x, V(x, z) + 0.05, z], [x + Math.cos(a + i) * 0.03, V(x, z) + 0.1, z + Math.sin(a + i) * 0.03], 0.01, 0.01, '#c9cf9a', {
            cap: false
          });
    }
    // plechové vědro s bramborami vpředu
    if (!o.broken) {
      g.push().t(0.27, 0, 0.36);
      rot(
        g,
        [
          [0.085, 0],
          [0.115, 0.17],
          [0.123, 0.178],
          [0.11, 0.17],
          [0.1, 0.13]
        ],
        '#8a8f8c',
        { seg: 11, e: -0.3 }
      );
      for (const [x, z] of [
        [0, 0],
        [0.05, 0.03],
        [-0.045, 0.02],
        [0.01, -0.05]
      ]) {
        g.push().t(x, 0.15, z);
        blob(g, 0.05, 0.036, 0.042, BR[Math.abs(Math.round(x * 40)) % 4], { seg: 6, n: 4 });
        g.pop();
      }
      pipe(
        g,
        arc(0, 0, 0.118, 0.1, PI - 0.1, 8).map(([x, y]) => [x, 0.17 + y * 0.35, y * 0.85] as V3),
        0.008,
        '#5f625d',
        { seg: 3 }
      );
      g.pop();
    }
  },
  hromada_uhli(g, r, o) {
    const s = r.f(0, 40),
      UH = (p: V3): C3 => dk('#182233', 0.3 + 0.9 * nz(p[0] * 7 + s, p[1] * 7, p[2] * 7)),
      V = (x: number, z: number) => {
        const q = Math.hypot((x + 0.08) / 0.86, (z + 0.1) / 0.8) * (0.88 + 0.28 * nz(x * 2.4 + s, z * 2.4));
        return Math.max(0, 0.74 * (1 - q * q) * (0.86 + 0.3 * nz(x * 4 + s, z * 4 + 7)));
      };
    // hranatá hromada
    patch(
      g,
      17,
      17,
      (u, v) => {
        const x = (u - 0.5) * 1.9 + 0.03 * (nz(u * 19, v * 17) - 0.5),
          z = (0.5 - v) * 1.86;
        return [x, V(x, z) - 0.004, z];
      },
      UH,
      {
        flat: true,
        j: 0.3,
        e: -0.12,
        hole: (i, k) => {
          const x = ((i + 0.5) / 17 - 0.5) * 1.9,
            z = (0.5 - (k + 0.5) / 17) * 1.86;
          return V(x, z) < 0.004;
        }
      }
    );
    // velké kusy s lesklými ploškami, u kraje rozházené
    for (let i = 0; i < 124; i++) {
      const a = i * 2.39996 + s,
        q = Math.sqrt((i + 0.6) / 124) * 0.92,
        x = Math.max(-0.88, Math.min(0.88, Math.cos(a) * q * 0.94 - 0.05)),
        z = Math.max(-0.86, Math.min(0.86, Math.sin(a) * q * 0.9 - 0.05)),
        w = r.f(0.1, 0.2) * (q > 0.78 ? 0.6 : 1);
      g.push()
        .t(x, V(x, z) > 0.08 ? V(x, z) - w * 0.1 : 0, z)
        .ry(r() * 6)
        .rx(V(x, z) > 0.08 ? r.f(-0.4, 0.4) : 0);
      chunk(g, w, w * r.f(0.6, 0.85), w * r.f(0.7, 1), dk('#434956', r.f(0.45, 1.05) + (i % 7 == 3 ? 0.8 : 0)), r, 0.35);
      g.pop();
    }
    // prkna ohrady vzadu, lopata zabodnutá do hromady, vědro
    for (let i = 0; i < 2; i++) kr(g, 0, 0.02 + i * 0.23, -0.95, 1.9, 0.21, 0.035, hx(dk('#6b4c30', 0.8 + 0.25 * i)));
    for (const x of [-0.8, 0, 0.8]) kv(g, x, 0, -0.92, 0.08, 0.54, 0.07, '#4f3822', { b: 0.012 });
    // lopata opřená o hromadu listem dolů
    {
      const A: V3 = [-0.5, 0.2, 0.84],
        B: V3 = [-0.2, 0.86, 0.3];
      nos(g, A, B, 0.036, 0.036, '#b88a56');
      nos(g, add(B, [-0.075, 0.0, -0.03]), add(B, [0.075, 0, 0.03]), 0.038, 0.038, '#b88a56');
      g.push().t(-0.52, 0.16, 0.87).rx(-0.62).rz(0.24);
      patch(
        g,
        4,
        3,
        (u, v) => [(u - 0.5) * 0.27 * (0.62 + 0.38 * Math.min(1, v * 1.6)), lp(-0.17, 0.12, v), 0.035 * Math.cos((u - 0.5) * PI)],
        (p, u, v) => dk('#9aa0a4', 0.7 + 0.4 * v),
        { both: true, e: -0.3 }
      );
      g.pop();
    }
    g.push().t(0.66, 0, 0.68);
    if (o.broken) g.t(0, 0.13, 0).rz(1.45);
    rot(
      g,
      [
        [0.11, 0],
        [0.15, 0.24],
        [0.16, 0.25],
        [0.145, 0.24],
        [0.13, 0.17]
      ],
      nater('#7a8088', s, 0.25, 0.2),
      { seg: 12, e: -0.25 }
    );
    if (!o.broken) {
      for (let i = 0; i < 5; i++) {
        g.push()
          .t(Math.cos(i * 1.26) * 0.065, 0.16, Math.sin(i * 1.26) * 0.065)
          .ry(i);
        chunk(g, 0.1, 0.09, 0.1, '#3a3d46', r, 0.3);
        g.pop();
      }
      pipe(
        g,
        arc(0, 0, 0.15, 0.1, PI - 0.1, 8).map(([x, y]) => [x, 0.24 + y * 0.3, y * 0.9] as V3),
        0.009,
        '#3a3d3f',
        { seg: 3 }
      );
    }
    g.pop();
  },
  ohniste_jurta(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      ZE = '#3a3532';
    // kruh kamenů na udusané hlíně a popelu
    mound(g, 0.44, 0.44, 0.05, p => mx('#8a8272', '#3a332c', sst(0.12, 0.36, Math.hypot(p[0], p[2])) * 0.8 + 0.2 * nz(p[0] * 12, p[2] * 12 + s)), {
      seg: 14,
      n: 4,
      s,
      amp: 0.15
    });
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + 0.1,
        w = 0.15 + 0.05 * nz(i * 2.3, s);
      g.push()
        .t(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4)
        .ry(-a);
      chunk(g, w * 0.8, 0.12 + 0.05 * nz(i * 1.7, s + 3), w * 1.25, dk(['#8a8478', '#76706a', '#9a9082'][i % 3], 0.95), r, 0.22);
      g.pop();
    }
    // polena do hvězdy a oheň
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.3;
      nos(g, [Math.cos(a) * 0.29, 0.05, Math.sin(a) * 0.29], [Math.cos(a) * 0.03, 0.12, Math.sin(a) * 0.03], 0.055, 0.055, (p: V3) =>
        mx('#1c1411', '#6b4a30', sst(0.1, 0.24, Math.hypot(p[0], p[2])))
      );
    }
    if (on) {
      const [k, e] = zar('#ff6a1c', 0.65, 0.45);
      g.push()
        .t(0, 0.045, 0)
        .rx(-PI / 2);
      disc(g, 0.21, dk(k, 0.35), { seg: 11, e, mid: k });
      g.pop();
      g.push().t(0, 0.08, 0);
      fire(g, r, 0.17, 0.13, 7);
      g.pop();
    }
    // železný trojnohý stojan s obručí a kotel s vývarem
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      pipe(
        g,
        [
          [Math.cos(a) * 0.31, 0.02, Math.sin(a) * 0.31],
          [Math.cos(a) * 0.27, 0.16, Math.sin(a) * 0.27],
          [Math.cos(a) * 0.255, 0.29, Math.sin(a) * 0.255]
        ],
        0.018,
        ZE,
        { seg: 5, cap: true }
      );
    }
    obruc(g, 0.28, 0.25, 0.017, ZE, { n: 18, seg: 5 });
    g.push().t(0, o.broken ? 0.25 : 0.22, 0);
    if (o.broken) g.rz(0.35);
    rot(
      g,
      [
        [0.02, 0],
        [0.13, 0.03],
        [0.2, 0.1],
        [0.225, 0.19],
        [0.215, 0.25],
        [0.25, 0.27],
        [0.25, 0.285],
        [0.205, 0.275],
        [0.195, 0.24]
      ],
      (p: V3) => dk('#4a4643', 0.6 + 0.5 * sst(0, 0.26, p[1]) + 0.3 * nz(p[0] * 12 + s, p[1] * 12, p[2] * 12)),
      { seg: 16 }
    );
    rot(
      g,
      [
        [0.2, 0.235],
        [0.1, 0.24],
        [0, 0.24]
      ],
      (p: V3) => mx('#c98a3a', '#8a4f20', nz(p[0] * 16 + s, p[2] * 16)),
      { seg: 14, e: -0.25 }
    );
    for (let i = 0; i < 7; i++)
      kr(
        g,
        Math.cos(i * 2.4) * 0.06 * Math.sqrt(i),
        0.235,
        Math.sin(i * 2.4) * 0.06 * Math.sqrt(i),
        0.05,
        0.02,
        0.045,
        ['#8a3a24', '#d8a83a', '#5a8a3a', '#d8c9a0'][i % 4],
        { ry: i }
      );
    for (const m of [-1, 1])
      pipe(
        g,
        [
          [m * 0.245, 0.27, -0.05],
          [m * 0.285, 0.3, -0.03],
          [m * 0.285, 0.3, 0.03],
          [m * 0.245, 0.27, 0.05]
        ],
        0.012,
        ZE,
        { seg: 4 }
      );
    // naběračka opřená v kotli
    nos(g, [0.04, 0.24, 0.02], [0.18, 0.3, 0.22], 0.024, 0.016, '#a5774a');
    g.pop();
  },
  lehatko_jurta(g, r, o) {
    const s = r.f(0, 40),
      OR = nater('#c2561f', s, 0.05, 0),
      W = 1.9,
      D = 0.86,
      MO = '#1f5a8a',
      ZL = '#e0b03a';
    // malované lůžko: nohy, bočnice s poli a spirálami
    for (const x of [-0.88, 0.88]) for (const z of [-0.36, 0.36]) kv(g, x, 0, z, 0.1, 0.3, 0.1, MO, { b: 0.015 });
    kv(g, 0, 0.1, 0, W, 0.18, D, OR, { b: 0.015 });
    vypln(g, 0, 0, W - 0.1, D - 0.1, 0.12, 0.27, '#5a2a14', 0.08);
    for (let S = 0; S < 4; S++)
      strana(g, W, D, S, () => {
        const L = S % 2 ? D : W,
          n = S % 2 ? 2 : 5;
        for (const y of [0.112, 0.262]) ob(g, -L / 2 + 0.02, y, L / 2 - 0.02, y + 0.014, 0.004, ZL);
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * (L / n) * 0.96;
          g.push().t(x, 0.194, 0.004);
          ob(g, -0.14, -0.058, 0.14, 0.058, 0, i % 2 ? '#2f7a5a' : MO);
          // beraní rohy: dvě protilehlé spirály z tahů
          for (const m of [-1, 1]) {
            const P: V2[] = [
              [0, -0.04],
              [m * 0.05, -0.02],
              [m * 0.085, 0.015],
              [m * 0.065, 0.042],
              [m * 0.035, 0.028],
              [m * 0.045, 0.006]
            ];
            for (let k = 0; k < 5; k++) pas(g, P[k], P[k + 1], 0.016, 0.003, ZL);
          }
          g.pop();
        }
      });
    // čelo postele s malovaným štítem vlevo
    g.push()
      .t(-W / 2 - 0.0, 0.27, 0)
      .ry(PI / 2);
    ext(
      g,
      [
        [-D / 2, 0],
        [D / 2, 0],
        [D / 2, 0.16],
        [D * 0.3, 0.2],
        [0, 0.3],
        [-D * 0.3, 0.2],
        [-D / 2, 0.16]
      ],
      0.045,
      OR,
      MO
    );
    g.t(0, 0.12, 0.004);
    disc(g, 0.075, ZL, { seg: 10 });
    g.t(0, 0, 0.003);
    disc(g, 0.05, MO, { seg: 8 });
    g.pop();
    // plstěná matrace a patchworková přikrývka
    polstar(g, 0.02, 0.27, 0, W - 0.1, 0.075, D - 0.06, '#cfc6ae', { r: 0.03 });
    const PA: Cl[] = ['#b3281f', '#e0a83a', '#1f5a8a', '#2f8a6a', '#d8d0b4', '#8a2a5a'];
    tiles(
      g,
      14,
      8,
      (u, v) => {
        const x = lp(-0.34, 0.9, u);
        return [x, 0.355 + 0.02 * nz(u * 6 + s, v * 5) + (o.broken && u > 0.7 ? (u - 0.7) * 0.2 : 0), lp(0.42, -0.4, v)];
      },
      (i, k) => {
        const a = i % 4,
          b = k % 4,
          q = PA[(Math.floor(i / 4) * 2 + Math.floor(k / 4) * 3 + 1) % 6];
        return (a == 1 || a == 2) && (b == 1 || b == 2) ? q : PA[(Math.floor(i / 4) + Math.floor(k / 4) * 2) % 6];
      },
      { j: 0.06 }
    );
    // převis přikrývky přes přední hranu s třásněmi
    patch(
      g,
      14,
      1,
      (u, v) => [lp(-0.34, 0.9, u), lp(0.17, 0.36, v), 0.44 + 0.012 * Math.sin(u * 40) * (1 - v)],
      (p, u, v) => dk(v > 0.5 ? '#b3281f' : '#8f1f1a', 0.85 + 0.25 * (Math.round(u * 14) % 2)),
      { flat: true }
    );
    for (let i = 0; i < 15; i++) kr(g, -0.32 + i * 0.086, 0.12, 0.445, 0.03, 0.055, 0.012, ZL);
    // komínek složených dek a dva válcové polštáře u čela
    const DE: Cl[] = ['#8a2a5a', '#e0a83a', '#1f5a8a', '#b3281f'];
    for (let i = 0; i < 4; i++)
      polstar(
        g,
        -0.66 + (i % 2) * 0.012,
        0.345 + i * 0.058,
        -0.02,
        0.48 - i * 0.02,
        0.06,
        0.72 - i * 0.03,
        p => (Math.abs(p[2]) < 0.05 || Math.abs(p[2]) > 0.27 ? dk(DE[(i + 1) % 4], 0.95) : dk(DE[i], 0.85 + 0.3 * nz(p[0] * 9, p[2] * 9 + i))),
        { r: 0.026 }
      );
    for (const [z, c] of [
      [-0.2, '#2f8a6a'],
      [0.2, '#b3281f']
    ] as [number, Cl][]) {
      const y = 0.42;
      if (o.broken && z > 0) continue;
      valec(
        g,
        [-0.31, y, z - 0.17],
        [-0.31, y, z + 0.17],
        0.075,
        (p: V3) => (Math.abs(Math.abs(p[2] - z) - 0.17) < 0.02 ? C(ZL) : dk(c, 0.9 + 0.2 * nz(p[0] * 9, p[2] * 9))),
        10
      );
    }
  },
  tkalcovsky_stav(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#7a5230', s, 1, 0.12),
      DX = fosna('#8a6038', s + 4, 0, 0.12),
      zK = -0.12,
      W = 1.86;
    // svislý rám na ližinách, horní a dolní vál
    for (const m of [-1, 1]) {
      const x = m * (W / 2 - 0.05);
      kv(g, x, 0, -0.04, 0.11, 0.09, 0.86, fosna('#6b4628', s + m, 2, 0.1), { b: 0.018 });
      kv(g, x, 0.08, zK, 0.1, 1.38, 0.12, D, { b: 0.016 });
      nos(g, [x, 0.09, 0.3], [x, 0.62, zK + 0.05], 0.06, 0.07, '#6b4628');
      nos(g, [x, 0.09, -0.4], [x, 0.7, zK - 0.05], 0.05, 0.06, '#5a3a22');
    }
    for (const [y, R] of [
      [0.24, 0.065],
      [1.38, 0.075]
    ]) {
      valec(g, [-W / 2 + 0.02, y, zK], [W / 2 - 0.02, y, zK], R, DX, 9);
      for (const m of [-1, 1]) valec(g, [m * (W / 2 - 0.03), y, zK], [m * (W / 2 + 0.03), y, zK], R * 1.35, '#5a3a22', 8);
    }
    // osnova: světlé nitě mezi vály (dvě vrstvy: záda plná)
    const x0 = -0.74,
      x1 = 0.74,
      zN = zK + 0.075;
    q4(g, [x1, 0.24, zK - 0.06], [x0, 0.24, zK - 0.06], [x0, 1.38, zK - 0.07], [x1, 1.38, zK - 0.07], '#8a7c5e', undefined, '#a5967a', undefined);
    q4(g, [x0, 0.24, zK + 0.05], [x1, 0.24, zK + 0.05], [x1, 1.38, zK + 0.055], [x0, 1.38, zK + 0.055], '#4a4032', undefined, '#6a5c46', undefined);
    for (let i = 0; i < 34; i++) {
      if (o.broken && nz(i * 1.3, s) < 0.35) continue;
      const x = lp(x0, x1, (i + 0.5) / 34);
      pas(g, [x, 0.8], [x + (o.broken ? r.f(-0.03, 0.03) : 0), 1.4], 0.018, zN, i % 2 ? '#d8cfb2' : '#c2b690');
    }
    // hotová část koberce: medailony v bordurách, horní okraj nerovný
    const nx = 26,
      ny = 13,
      R2 = rug(nx, 25, Math.floor(s) + 2);
    tiles(
      g,
      nx,
      ny,
      (u, v) => [lp(x0, x1, u), 0.27 + v * 0.58, zN + 0.012 + (o.broken && v < 0.2 ? 0.03 : 0)],
      (i, k) => (k == ny - 1 && (i * 7 + Math.floor(s)) % 5 < 2 ? null : R2(i, k)),
      { merge: true, j: 0.06 }
    );
    // brdo a hřeben, visící klubka barevné vlny
    kv(g, 0, 1.06, zN + 0.02, W - 0.24, 0.035, 0.04, DX, { b: 0.008 });
    const VL: Cl[] = ['#b3281f', '#1f4a7a', '#d8a83a', '#2f7a5a', '#d8d0b4', '#7a2a5a', '#c9642a'];
    for (let i = 0; i < 7; i++) {
      const x = -0.66 + i * 0.22,
        y = 1.2 - (i % 3) * 0.045;
      nos(g, [x, 1.4, zN + 0.05], [x, y + 0.05, zN + 0.07], 0.01, 0.01, VL[i], { cap: false });
      g.push().t(x, y, zN + 0.08);
      blob(g, 0.058, 0.068, 0.055, p => dk(VL[i], Math.round(p[1] * 90 + p[0] * 40) % 2 ? 0.82 : 1.12), { seg: 8, n: 5 });
      g.pop();
      if (i % 2) pas(g, [x, y - 0.06], [x + 0.01, 0.86], 0.012, zN + 0.03, VL[i]);
    }
    // lavička, proutěný koš s vlnou, nůžky
    if (!o.broken) {
      kv(g, -0.14, 0.24, 0.3, 0.96, 0.045, 0.24, fosna('#9a6c40', s, 0, 0.2), { b: 0.012 });
      for (const x of [-0.54, 0.26]) kv(g, x, 0, 0.3, 0.06, 0.245, 0.2, '#6b4628', { b: 0.01 });
      polstar(g, -0.14, 0.285, 0.3, 0.42, 0.05, 0.22, '#8f2a26', { r: 0.02 });
    } else kv(g, -0.1, 0.0, 0.32, 0.96, 0.24, 0.045, '#9a6c40', { b: 0.012, ry: 0.2 });
    g.push().t(0.62, 0, 0.26);
    rot(
      g,
      [
        [0.11, 0],
        [0.15, 0.1],
        [0.16, 0.18],
        [0.14, 0.18]
      ],
      (p, u, v) => ((Math.round(u * 14) + Math.round(v * 3)) % 2 ? C('#a5804a') : C('#7a5a30')),
      { seg: 14, flat: true }
    );
    for (let i = 0; i < 5; i++) {
      g.push().t(Math.cos(i * 1.26) * (i ? 0.07 : 0), 0.17 + (i ? 0 : 0.05), Math.sin(i * 1.26) * (i ? 0.07 : 0));
      blob(g, 0.062, 0.058, 0.062, VL[(i * 3) % 7], { seg: 7, n: 4 });
      g.pop();
    }
    g.pop();
  },
  // ═════════════ krypta, trezor ═════════════
  sarkofag(g, r, o) {
    const s = r.f(0, 40),
      KA = (p: V3): C3 => {
        const n = nz2(p[0] * 3 + s, p[1] * 3, p[2] * 3);
        return mx(dk('#a09a88', 0.7 + 0.45 * nz(p[0] * 7 + s, p[1] * 7, p[2] * 7)), '#5f7a4a', 0.75 * sst(0.55, 0.8, n) * sst(0.5, 0, p[1]));
      },
      ST = (k: number) => (p: V3) => dk(KA(p), k),
      W = 1.72,
      D = 0.72;
    // stupeň, vana s profilovanými lištami
    kv(g, 0, 0, 0, 1.94, 0.09, 0.94, ST(0.85), { b: 0.02 });
    kv(g, 0, 0.09, 0, W + 0.1, 0.07, D + 0.1, KA, { b: 0.025 });
    kv(g, 0, 0.16, 0, W, 0.44, D, ST(0.92), { b: 0.015 });
    kr(g, 0, 0.58, 0, W + 0.05, 0.05, D + 0.05, hx(dk('#a09a88', 0.95)));
    // arkády na bocích: sloupky a tmavé niky s vytesanými růžicemi a křížem uprostřed
    for (let S = 0; S < 4; S++)
      strana(g, W, D, S, () => {
        const L = S % 2 ? D : W,
          n = S % 2 ? 2 : 5;
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * (L / n) * 0.97,
            w = (L / n) * 0.72,
            K = klenba(w, 0.34, 0, 4);
          g.push().t(x, 0.2, 0.004);
          ext(g, K, 0, (p: V3) => dk('#4f4a40', 0.6 + 0.7 * p[1]), undefined, { back: false });
          for (let k = 0; k < K.length - 1; k++)
            nos(g, [K[k][0], K[k][1], 0.012], [K[k + 1][0], K[k + 1][1], 0.012], 0.034, 0.03, dk('#b5ae9a', 0.9 + 0.15 * nz(k, i + S)), {
              up: [0, 0, 1],
              cap: false
            });
          if (S % 2 == 0 && i == 2)
            for (const [a, b] of [
              [
                [0, 0.04],
                [0, 0.28]
              ],
              [
                [-0.075, 0.2],
                [0.075, 0.2]
              ]
            ] as [V2, V2][])
              nos(g, [a[0], a[1], 0.014], [b[0], b[1], 0.014], 0.045, 0.03, '#c2bba5', { up: [0, 0, 1] });
          else {
            g.push().t(0, 0.17, 0.01);
            disc(g, 0.075, '#b5ae9a', { seg: 9 });
            for (let q = 0; q < 5; q++)
              pas(g, [0, 0], [Math.cos((q / 5) * TAU + 0.3) * 0.07, Math.sin((q / 5) * TAU + 0.3) * 0.07], 0.02, 0.004, '#6a6456');
            g.pop();
          }
          g.pop();
        }
      });
    // temný vnitřek, v něm cíp purpurové látky a zlatý lesk
    vod(g, -W / 2 + 0.06, -D / 2 + 0.06, W / 2 - 0.06, D / 2 - 0.06, 0.635, '#0c0a09');
    {
      latka(
        g,
        [0.28, 0.645, 0.27],
        [0.76, 0.642, 0.29],
        [0.8, 0.65, -0.05],
        [0.42, 0.645, 0.02],
        6,
        4,
        p => dk('#5a1f3a', 0.6 + 0.8 * nz(p[0] * 12 + s, p[2] * 12)),
        { zah: 0.03, s }
      );
      for (let i = 0; i < 6; i++)
        kr(g, 0.44 + (i % 3) * 0.09, 0.655, 0.12 + Math.floor(i / 3) * 0.07, 0.045, 0.014, 0.045, '#d8a83a', { ry: i, e: LESK });
    }
    // odsunuté víko s vytesaným mečem a věncem; rozbité je puklé
    const viko = (x0: number, x1: number) => {
      const w = x1 - x0;
      g.push().t((x0 + x1) / 2, 0, 0);
      kv(g, 0, 0, 0, w, 0.07, 0.8, KA, { b: 0.02 });
      krHranZ(g, 0.07, 0.19, w - 0.04, w - 0.16, 0.76, 0.28, KA);
      g.pop();
    };
    g.push().t(-0.085, 0.632, -0.02).ry(0.09);
    if (o.broken) {
      viko(-0.88, 0.02);
      g.push().t(0.52, -0.29, 0.435).rx(1.42).ry(0.06);
      kv(g, 0, 0, 0, 0.66, 0.07, 0.5, KA, { b: 0.02 });
      kr(g, 0.05, 0.07, 0, 0.5, 0.02, 0.05, '#c2bba5');
      g.pop();
    } else {
      viko(-0.88, 0.88);
      g.push().t(0, 0.192, 0);
      kr(g, 0.05, 0, 0, 1.05, 0.022, 0.05, '#c2bba5');
      kr(g, -0.36, 0, 0, 0.05, 0.024, 0.24, '#c2bba5');
      kr(g, -0.5, 0, 0, 0.09, 0.03, 0.075, '#c2bba5');
      g.pop();
      // tesaný provazec podél šikmých ploch
      for (const m of [-1, 1]) {
        nos(g, [-0.76, 0.103, m * 0.32], [0.76, 0.103, m * 0.32], 0.03, 0.03, '#c2bba5');
        nos(g, [-0.74, 0.165, m * 0.2], [0.74, 0.165, m * 0.2], 0.022, 0.022, '#7f7969');
      }
    }
    g.pop();
    // dohořelé svíčky na schodu, mech, pavučina v koutě
    for (const [x, z, h] of [
      [0.9, 0.4, 0.09],
      [0.83, 0.42, 0.05],
      [-0.9, 0.41, 0.07]
    ]) {
      g.push().t(x, 0.09, z);
      rot(
        g,
        [
          [0.05, 0],
          [0.028, 0.012],
          [0.022, h],
          [0, h]
        ],
        '#cfc09a',
        { seg: 7 }
      );
      g.pop();
      if (o.on && !o.broken) svicka(g, x, 0.09 + h, z, 0.012, true, 0.014);
    }
    for (let i = 0; i < 5; i++) {
      g.push().t(-0.86 + i * 0.13, 0.09, 0.43 - (i % 2) * 0.03);
      blob(g, 0.07, 0.025, 0.045, p => dk('#5f7a3f', 0.7 + 0.6 * nz(p[0] * 20 + i, p[2] * 20)), { seg: 6, n: 3, half: true, amp: 0.3, s: i });
      g.pop();
    }
    if (o.broken) debris(g, r, 9, 0.8, 0.36, 0.08, ['#a09a88', '#8a8474'], 0.02);
  },
  trezor_velky(g, r, o) {
    const s = r.f(0, 40),
      OC = nater('#5f6a70', s, 0.08, 0.15),
      OT = nater('#3f484e', s + 3, 0.1, 0.2),
      LE = '#a9b0b2',
      zF = 0.1,
      Y = 0.98,
      R = 0.7;
    // ocelové čelo s hlubokým rámem a výplní
    kr(g, 0, 0, -0.17, 1.92, 0.08, 0.62, '#23272a');
    kv(g, 0, 0.06, -0.18, 1.94, 1.9, 0.54, OT, { b: 0.04 });
    vypln(g, 0, -0.18, 1.84, 0.46, 0.3, 1.94, '#4a4038', 0.2);
    // rohové desky a řada nýtů kolem
    for (const x of [-1, 1]) for (const y of [0.12, 1.66]) kv(g, x * 0.82, y, zF - 0.01, 0.24, 0.24, 0.03, OC, { b: 0.02 });
    for (let i = 0; i < 9; i++) for (const y of [0.13, 1.89]) if (Math.abs(i - 4) < 3) nyt(g, -0.86 + i * 0.215, y, zF, 0.024, LE);
    for (const x of [-0.9, 0.9]) for (let i = 0; i < 5; i++) nyt(g, x, 0.52 + i * 0.24, zF, 0.024, LE);
    // stupňovité ostění: tři prstence do hloubky
    const prst = (R0: number, z0: number, R1: number, z1: number, c: CF, e = LESK) =>
      patch(g, 32, 1, (u, v) => [Math.cos(u * TAU) * lp(R0, R1, v), Y + Math.sin(u * TAU) * lp(R0, R1, v), lp(z0, z1, v)], c, { wrap: true, e });
    prst(R + 0.17, zF + 0.002, R + 0.15, zF + 0.07, '#c2a03a');
    prst(R + 0.15, zF + 0.07, R + 0.06, zF + 0.07, (p, u) => (Math.round(u * 32) % 4 < 2 ? C('#c9982e') : C('#1f1d1a')), 0);
    prst(R + 0.06, zF + 0.07, R + 0.04, zF + 0.02, '#2a2f33');
    // kulaté dveře: pootevřené v rozbitém stavu
    g.push();
    if (o.broken) {
      g.push().t(0, Y, zF + 0.022);
      disc(g, R + 0.04, '#0d0c0b', { seg: 26 });
      g.pop();
      g.t(-R, 0, zF + 0.03)
        .ry(-0.085)
        .t(R, 0, -zF - 0.03);
    }
    prst(R + 0.03, zF + 0.03, R, zF + 0.1, LE);
    prst(R, zF + 0.1, R * 0.86, zF + 0.13, (p: V3) => dk('#8a9296', 0.8 + 0.4 * nz(p[0] * 5 + s, p[1] * 5)));
    prst(R * 0.86, zF + 0.13, R * 0.84, zF + 0.11, '#33393d');
    prst(R * 0.84, zF + 0.11, 0.001, zF + 0.115, (p: V3) => dk('#6a7478', 0.78 + 0.4 * nz(p[0] * 4 + s, p[1] * 4)), -0.25);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      nyt(g, Math.cos(a) * R * 0.93, Y + Math.sin(a) * R * 0.93, zF + 0.112, 0.026, '#c9d0d2');
    }
    // osm závor se sbíhá k mosaznému středu
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8,
        P = (q: number): V3 => [Math.cos(a) * q, Y + Math.sin(a) * q, zF + 0.145];
      valec(g, P(0.24), P(R * 0.8), 0.033, LE, 6, { e: LESK });
      nos(g, P(0.42), P(0.5), 0.1, 0.075, '#3a4247', { up: [0, 0, 1] });
    }
    g.push().t(0, Y, zF + 0.12);
    disc(g, 0.27, '#3a4247', { seg: 18 });
    valec(g, [0, 0, 0.0], [0, 0, 0.06], 0.23, '#4f595e', 16, { e: -0.25 });
    // velké mosazné kolo s pěti rameny
    g.t(0, 0, 0.17).rz(0.3 + (r.seed % 7) * 0.2);
    valec(g, [0, 0, -0.12], [0, 0, 0.05], 0.06, MOS, 9, { e: LESK });
    pipe(
      g,
      Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * TAU) * 0.27, Math.sin((i / 20) * TAU) * 0.27, 0] as V3),
      0.028,
      '#d0a040',
      { seg: 6, e: LESK }
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      pipe(
        g,
        [
          [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.01],
          [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0],
          [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0]
        ],
        [0.026, 0.02, 0.026],
        '#d0a040',
        { seg: 5, cap: true, e: LESK }
      );
    }
    g.pop();
    // dva číselníky nad kolem
    for (const x of [-0.17, 0.17]) {
      g.push().t(x, Y + 0.43, zF + 0.125);
      valec(g, [0, 0, 0], [0, 0, 0.05], 0.08, '#1d2022', 14);
      g.t(0, 0, 0.052);
      disc(g, 0.066, '#d8d2ba', { seg: 14 });
      for (let i = 0; i < 8; i++)
        pas(
          g,
          [Math.cos((i / 8) * TAU) * 0.042, Math.sin((i / 8) * TAU) * 0.042],
          [Math.cos((i / 8) * TAU) * 0.062, Math.sin((i / 8) * TAU) * 0.062],
          0.009,
          0.002,
          '#1d2022'
        );
      valec(g, [0, 0, 0], [0, 0, 0.035], 0.026, MOS, 8, { e: LESK });
      g.pop();
    }
    g.pop();
    // mohutné panty vlevo
    for (const y of [0.56, 1.24]) {
      kv(g, -0.84, y, zF + 0.05, 0.2, 0.17, 0.1, OC, { b: 0.02 });
      valec(g, [-0.76, y - 0.03, zF + 0.1], [-0.76, y + 0.2, zF + 0.1], 0.05, LE, 9, { e: LESK });
    }
    // bednička na schránky na vršku: horní hrana není prázdná
    kv(g, 0, 1.95, -0.18, 1.7, 0.03, 0.4, OC, { b: 0.01 });
  },
  // ═════════════ vězení, tábor ═════════════
  pricna(g, r, o) {
    const s = r.f(0, 40),
      Y = 0.36;
    // prkna na dvou kozách, vyřezané čárky dnů na bočnici
    for (const z of [-0.72, 0.72]) {
      kv(g, 0, Y - 0.1, z, 0.88, 0.09, 0.1, fosna('#5a4330', s + z, 0, 0.05), { b: 0.015 });
      for (const m of [-1, 1]) nos(g, [m * 0.44, 0, z + 0.07], [m * 0.36, Y - 0.05, z], 0.075, 0.075, '#4f3a28');
      for (const m of [-1, 1]) nos(g, [m * 0.44, 0, z - 0.07], [m * 0.36, Y - 0.05, z], 0.065, 0.065, '#453222');
    }
    for (let i = 0; i < 6; i++) {
      if (o.broken && i == 4) continue;
      kv(
        g,
        -0.375 + i * 0.15,
        Y - 0.012,
        r.f(-0.02, 0.02),
        0.142,
        0.042,
        1.86,
        fosna(dk('#7a6248', 0.85 + 0.25 * nz(i * 2.1, s)), s + i * 3, 2, 0.05),
        { b: 0.01 }
      );
    }
    // hlavové prkno s čárkami
    kv(g, 0, Y, -0.93, 0.92, 0.22, 0.05, fosna('#6b5238', s, 0, 0.05), { b: 0.012 });
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 5; k++) {
        const x = -0.36 + i * 0.19 + k * 0.026;
        if (k < 4) pas(g, [x, Y + 0.08], [x + 0.004, Y + 0.17], 0.01, -0.902, '#d8c9a0');
        else pas(g, [x - 0.115, Y + 0.09], [x - 0.015, Y + 0.16], 0.01, -0.901, '#d8c9a0');
      }
    // tenký slamník s vylézající slámou, deka, polínko pod hlavu
    polstar(
      g,
      0.0,
      Y + 0.028,
      0.08,
      0.74,
      0.085,
      1.58,
      p => {
        const k = Math.floor((p[0] + 0.4) * 11);
        return dk(k % 3 == 0 ? '#6a7480' : '#b5ab8c', 0.75 + 0.35 * nz(p[0] * 6 + s, p[2] * 6));
      },
      { r: 0.035 }
    );
    for (let i = 0; i < 16; i++) {
      const a = r.f(-0.6, 0.6);
      nos(
        g,
        [0.3 + r.f(0, 0.06), Y + 0.05, 0.86 - i * 0.012],
        [0.36 + r.f(0.02, 0.1), Y + 0.04 - r.f(0, 0.05), 0.87 + a * 0.1],
        0.008,
        0.008,
        i % 2 ? '#d8b85a' : '#b8963e',
        { cap: false }
      );
    }
    if (o.broken) {
      // zmuchlaná deka u nohou, cíp visí přes okraj k zemi
      const DE = (p: V3): C3 => dk('#5a625c', 0.55 + 0.75 * nz(p[0] * 9 + s, p[1] * 9, p[2] * 9));
      g.push().t(-0.02, Y + 0.1, 0.5);
      blob(g, 0.33, 0.13, 0.27, DE, { seg: 13, n: 6, amp: 0.34, s, half: true });
      g.pop();
      patch(
        g,
        5,
        5,
        (u, v) => [
          lp(0.2, 0.455, Math.min(1, v * 2)) + 0.02 * Math.sin(u * 8),
          v < 0.5 ? Y + 0.15 - v * 0.05 : lp(Y + 0.12, 0.03, (v - 0.5) * 2),
          lp(0.3, 0.72, u) + v * 0.06
        ],
        DE,
        { both: true }
      );
    } else
      patch(
        g,
        10,
        7,
        (u, v) => {
          const x = (u - 0.5) * 0.96,
            k = Math.max(0, Math.abs(x) - 0.36);
          return [
            Math.sign(x) * Math.min(Math.abs(x), 0.385 + k * 0.35),
            Y + 0.125 + 0.035 * nz(x * 6 + s, v * 7) - k * 1.7,
            lp(0.88, 0.02, v) + 0.03 * nz(u * 7, s)
          ];
        },
        (p, u, v) => (Math.round(v * 7) == 1 ? C('#8f8a76') : dk('#5a625c', 0.7 + 0.5 * nz(p[0] * 6 + s, p[2] * 6))),
        { both: true }
      );
    g.push()
      .t(-0.04, Y + 0.13, -0.56)
      .ry(0.12);
    polstar(g, 0, 0, 0, 0.46, 0.1, 0.24, p => dk('#8a8674', 0.8 + 0.35 * nz(p[0] * 9 + s, p[2] * 9)), { r: 0.045 });
    g.pop();
    // plechový hrnek, kus chleba na okraji
    g.push().t(0.36, Y + 0.03, -0.78);
    rot(
      g,
      [
        [0.045, 0],
        [0.05, 0.085],
        [0.044, 0.085],
        [0.04, 0.05],
        [0, 0.05]
      ],
      '#8f9698',
      { seg: 9, e: -0.3 }
    );
    g.pop();
    kv(g, 0.2, Y + 0.03, -0.82, 0.12, 0.05, 0.08, '#4a2c18', { b: 0.012, top: '#8a6238', ry: 0.3 });
    // řetěz s okovem na noze lůžka
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      g.push()
        .t(0.44 + 0.03 * Math.sin(i), lp(0.24, 0.02, Math.min(1, t * 1.6)), 0.74 - t * 0.34)
        .ry(i % 2 ? 0.4 : 1.7)
        .rz(0.5);
      nos(g, [-0.022, 0, 0], [0.022, 0, 0], 0.022, 0.012, '#5f5a54', { cap: false });
      g.pop();
    }
    obruc2(g, 0.42, 0.03, 0.34, 0.05, 0.013, '#6a645c');
  },
  mriz(g, r, o) {
    const s = r.f(0, 40),
      ZE = nater('#7f8d86', s, 0.16, 0.35),
      ZD = nater('#93a199', s + 4, 0.14, 0.3),
      H = 2.5,
      z = 0,
      T = (x: number, y0: number, y1: number, R: number, c: CF) =>
        pipe(
          g,
          [
            [x, y0, z],
            [x, (y0 + y1) / 2, z],
            [x, y1, z]
          ],
          R,
          c,
          { seg: 6 }
        );
    // práh, překlad a dva sloupy
    kv(g, 0, 0, z, 1.98, 0.07, 0.2, '#6a665a', { b: 0.015 });
    kv(g, 0, H, z, 1.98, 0.1, 0.16, ZE, { b: 0.015 });
    for (const x of [-0.95, 0.18, 0.95]) kv(g, x, 0.05, z, 0.085, H - 0.03, 0.1, ZE, { b: 0.012 });
    // pevné pole vlevo: osm prutů a tři příčky
    for (let i = 0; i < 8; i++) if (!(o.broken && (i == 3 || i == 4))) T(-0.83 + i * 0.126, 0.06, H, 0.019, ZE);
    if (o.broken)
      for (const [i, m] of [
        [3, -1],
        [4, 1]
      ]) {
        // vyhnuté pruty
        const x = -0.83 + i * 0.126;
        pipe(
          g,
          crv(
            [
              [x, 0.06, z],
              [x, 0.7, z],
              [x + m * 0.11, 1.15, z + 0.03],
              [x, 1.62, z],
              [x, H, z]
            ],
            10
          ),
          0.019,
          ZE,
          { seg: 6 }
        );
      }
    for (const y of [0.42, 1.28, 2.14]) kr(g, -0.385, y, z, 1.06, 0.05, 0.035, hx(ZE([0, y, 0])));
    // dveře vpravo: rám, pruty, plech se zámkem, pootevřené v rozbitém stavu
    g.push().t(0.9, 0, z);
    if (o.broken) g.ry(-0.55);
    const X = (q: number) => -0.68 + q;
    for (const q of [0.02, 0.66]) kv(g, X(q), 0.1, 0, 0.055, H - 0.14, 0.05, ZD, { b: 0.01 });
    for (const y of [0.1, 0.86, 1.32, H - 0.1]) kv(g, X(0.34), y, 0, 0.64, 0.055, 0.045, ZD, { b: 0.01 });
    for (let i = 0; i < 4; i++) {
      const x = X(0.145 + i * 0.13);
      for (const [a, b] of [
        [0.14, 0.88],
        [1.36, H - 0.08]
      ])
        pipe(
          g,
          [
            [x, a, 0],
            [x, b, 0]
          ],
          0.018,
          ZD,
          { seg: 6 }
        );
    }
    for (const q of [0.022, -0.022]) ob2(g, X(0.05), 0.9, X(0.64), 1.33, q, ZD);
    // podávací okénko, velký zámek s klíčovou dírkou, závora
    kv(g, X(0.38), 1.05, 0.02, 0.3, 0.16, 0.02, '#33393a', { b: 0.008 });
    kr(g, X(0.38), 1.03, 0.045, 0.34, 0.025, 0.07, '#6a7470');
    kv(g, X(0.09), 0.94, 0.01, 0.17, 0.28, 0.1, '#7a6a4a', { b: 0.015, e: -0.25 });
    g.push().t(X(0.09), 1.1, 0.062);
    disc(g, 0.05, MOS, { seg: 10, e: LESK });
    g.t(0, 0, 0.004);
    disc(g, 0.018, '#0f0d0c', { seg: 7 });
    kr(g, 0, -0.035, 0, 0.014, 0.03, 0.004, '#0f0d0c');
    g.pop();
    if (!o.broken) {
      nos(g, [X(-0.1), 0.99, 0.035], [X(0.12), 0.99, 0.035], 0.035, 0.03, '#a5a89f', { e: LESK });
      // svazek klíčů zapomenutý v zámku
      nos(g, [X(0.09), 1.1, 0.07], [X(0.09), 1.1, 0.13], 0.014, 0.014, MOS);
      for (let i = 0; i < 3; i++)
        nos(g, [X(0.09), 1.09, 0.125], [X(0.09) + (i - 1) * 0.035, 0.98, 0.13], 0.018, 0.008, i % 2 ? '#a5a89f' : MOS, { e: LESK });
    }
    for (const y of [0.4, 2.0]) valec(g, [0.01, y, 0.03], [0.01, y + 0.16, 0.03], 0.035, '#3a4240', 7);
    g.pop();
    // číslo cely na překladu
    kv(g, 0.56, H + 0.01, z + 0.08, 0.26, 0.085, 0.012, '#d8d2ba', { b: 0.003 });
    g.push().t(0.56, H + 0.022, z + 0.096);
    napis(g, String(11 + (r.seed % 80)), 0.06, '#1d1a17', { t: 0.014 });
    g.pop();
  },
  kamna_plech(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on && !o.broken,
      PL = (p: V3): C3 => {
        const h = on ? 0.55 * sst(0.34, 0.05, Math.hypot(p[0], (p[1] - 0.38) * 1.2)) * sst(-0.05, 0.2, p[2]) : 0;
        return mx(worn('#4f4a46', 0.4, { s, f: 5 })(p), '#c2451a', h);
      };
    // plech na podlaze, nožky, ležatý sud
    kr(g, 0, 0, 0.04, 0.94, 0.016, 0.88, '#5a5650');
    for (const x of [-0.17, 0.17]) for (const z of [-0.24, 0.24]) nos(g, [x * 1.3, 0.01, z * 1.05], [x, 0.24, z], 0.035, 0.035, '#2f2b28');
    const R = 0.235,
      Y = 0.4;
    g.push()
      .t(0, Y, 0)
      .rx(PI / 2);
    rot(
      g,
      [
        [0, -0.36],
        [R * 0.93, -0.36],
        [R, -0.34],
        [R * 0.985, -0.13],
        [R * 1.04, -0.115],
        [R * 0.985, -0.1],
        [R * 0.985, 0.12],
        [R * 1.04, 0.135],
        [R * 0.985, 0.15],
        [R, 0.34],
        [R * 0.93, 0.36],
        [0, 0.36]
      ],
      (p: V3) => PL([p[0], Y - p[2], p[1]]),
      { seg: 18, e: -0.15 }
    );
    g.pop();
    vypln(g, 0, 0, 0.34, 0.6, 0.26, 0.6, '#3a1a10', 0.08);
    // dvířka: žhnoucí štěrbiny, petlice, popelník
    g.push().t(0, Y, 0.365);
    ext(
      g,
      klenba(0.29, 0.25, 0, 4).map(([x, y]) => [x, y - 0.11] as V2),
      0.02,
      '#2b2725',
      '#1d1a18'
    );
    {
      const [k, e] = zar('#ff7a22', 0.72, 0.45);
      for (let i = 0; i < 4; i++)
        ob(g, -0.095, -0.07 + i * 0.043, 0.095, -0.047 + i * 0.043, 0.004, on ? dk(k, 1.1 - i * 0.12) : '#100d0b', on ? e : 0);
      ob(g, -0.13, -0.165, 0.13, -0.13, 0.002, on ? dk(k, 0.8) : '#100d0b', on ? e : 0);
      if (on) {
        // škvíra pootevřených dvířek svítí na boku
        ob(g, 0.146, -0.1, 0.16, 0.08, 0.003, dk(k, 0.9), e);
      }
    }
    kv(g, 0.1, 0.0, 0.004, 0.09, 0.022, 0.03, '#a5a29a', { b: 0.005, e: LESK });
    for (const y of [-0.06, 0.06]) kr(g, -0.155, y, 0.0, 0.03, 0.035, 0.03, '#5f5a54');
    g.pop();
    kv(g, 0, 0.17, 0.35, 0.3, 0.045, 0.12, '#33302d', { b: 0.01, top: '#8a8478' });
    // roura s kolenem ke zdi a vzhůru
    g.push();
    if (o.broken) g.t(0.02, -0.02, -0.02).rz(-0.12);
    pipe(
      g,
      [
        [0, 0.6, -0.2],
        [0, 0.86, -0.2],
        [0, 0.94, -0.21],
        [0, 1.0, -0.26],
        [0, 1.03, -0.34],
        [0, 1.03, -0.47]
      ],
      0.066,
      (p: V3) => mx(dk('#6a6660', 0.7 + 0.5 * nz(p[0] * 8 + s, p[1] * 8, p[2] * 8)), '#8a3a1c', on ? sst(0.85, 0.6, p[1]) * 0.7 : 0.15),
      { seg: 10, e: -0.25 }
    );
    for (const [y, z] of [
      [0.7, -0.2],
      [0.87, -0.2]
    ])
      obruc2(g, 0, y, z, 0.07, 0.011, '#3a3632');
    for (const z of [-0.33, -0.43]) {
      g.push()
        .t(0, 1.03, z)
        .rx(PI / 2);
      obruc(g, 0, 0.07, 0.011, '#3a3632', { n: 10 });
      g.pop();
    }
    kr(g, 0.075, 0.77, -0.2, 0.05, 0.02, 0.014, '#a5a29a');
    g.pop();
    // konvice a plechová plotýnka nahoře
    kv(g, 0, 0.615, 0.13, 0.32, 0.022, 0.3, '#2f2b28', { b: 0.006 });
    if (!o.broken) {
      g.push().t(0.0, 0.638, 0.13).ry(-0.7);
      rot(
        g,
        [
          [0.1, 0],
          [0.112, 0.035],
          [0.098, 0.1],
          [0.055, 0.135],
          [0.05, 0.145],
          [0, 0.155]
        ],
        p => mx('#3f6a8a', '#1d1f22', sst(0.05, 0.0, p[1]) * 0.8 + 0.6 * sst(0.7, 0.8, nz(p[0] * 20 + s, p[1] * 20))),
        { seg: 12, e: -0.1 }
      );
      pipe(
        g,
        [
          [0.09, 0.04, 0],
          [0.14, 0.075, 0],
          [0.16, 0.125, 0]
        ],
        [0.024, 0.017, 0.012],
        '#3f6a8a',
        { seg: 6, e: -0.4 }
      );
      pipe(
        g,
        arc(0, 0.09, 0.105, 0.35, PI - 0.35, 7).map(([x, y]) => [x, y + 0.01, 0] as V3),
        0.009,
        '#1d1f22',
        { seg: 4 }
      );
      kr(g, 0, 0.15, 0, 0.03, 0.03, 0.03, '#1d1f22');
      g.pop();
    }
    // polínka a pohrabáč
    for (let i = 0; i < 6; i++) {
      const y = i < 3 ? 0.055 : i < 5 ? 0.135 : 0.21,
        x = 0.32 + (i < 3 ? i * 0.07 : i < 5 ? (i - 3) * 0.07 + 0.035 : 0.07);
      valec(
        g,
        [x - 0.02, y, -0.16],
        [x - 0.02, y, 0.2],
        0.042,
        (p: V3) => (Math.abs(p[2] - 0.02) > 0.17 ? C('#c9a06a') : dk('#6b4c30', 0.7 + 0.5 * nz(p[0] * 20, p[1] * 20, i))),
        6
      );
    }
    nos(g, [-0.36, 0.02, 0.36], [-0.24, 0.62, 0.2], 0.018, 0.018, '#6a645c');
    nos(g, [-0.4, 0.024, 0.37], [-0.33, 0.024, 0.37], 0.02, 0.02, '#6a645c');
  }
};
// stavebnice pro byty (props-byty.ts)
export { fosna, nater, ob, vod, kr, kontr, lahev, sklenice, svicka, polstar, nadoba, knihy, list, latka, merak, obruc, vypln };

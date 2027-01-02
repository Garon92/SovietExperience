// Venkovní věci druhé várky: zahrady, stromy a pole, sídliště a náměstí, technika a průmysl. Tvary berou ze stavebnic
// props-street.ts a dominanty.ts. Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z. Jen barvy vrcholů a svit;
// sníh a špínu přidává materiál sám. Rostliny si roční období čtou ze SEZ (sezona.ts) při stavbě.
import { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { SEZ } from './sezona';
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
  pipe,
  crv,
  arc,
  ext,
  ln,
  blob,
  mound,
  chunk,
  stone,
  debris,
  tyre,
  disc,
  star,
  fire
} from './props-street';
import {
  Kresli,
  Svetlo,
  slovnik,
  zar,
  zatek,
  nos,
  mezi,
  roh,
  mriz,
  zed,
  krabice,
  strana,
  okno,
  napis,
  lano,
  zebrik,
  zabradli,
  kv,
  rot,
  valec,
  svitidlo,
  cihly,
  kolo,
  pas,
  klenba,
  oblouk,
  priruba,
  bezSnehu
} from './dominanty';

// ═════════════ společné díly ═════════════
const TM = '#2a2623',
  KOV = '#66645e',
  cos = Math.cos,
  sin = Math.sin;
/** Barva z funkce nebo pevná. */
const bar = (c: CF, p: V3): C3 => (typeof c === 'function' ? c(p, 0, 0) : C(c));
/** Dřevo a jiné nestejné povrchy: jemné skvrny kolem základní barvy. */
const drev =
  (c: Cl, s = 0, k = 0.42) =>
  (p: V3): C3 =>
    dk(c, 1 - k / 2 + k * nz2(p[0] * 3.1 + s, p[1] * 3.1 + s * 1.7, p[2] * 3.1));
/** Kláda z a do b: kůra a na koncích světlé řezy s letokruhy. */
function klada(g: GB, a: V3, b: V3, R: number, s: number, o: { seg?: number; kura?: Cl; rez?: Cl; R2?: number; n?: number; uhel?: boolean } = {}) {
  const seg = o.seg ?? 8,
    R2 = o.R2 ?? R,
    n = o.n ?? 2,
    KU = o.kura ?? '#54402f',
    RZ = o.rez ?? '#c39b68',
    L = Array.from({ length: n + 1 }, (_, i) => i / n);
  pipe(
    g,
    L.map(t => [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)] as V3),
    L.map(t => lp(R, R2, t)),
    p => {
      const q = nz2(p[0] * 2.2 + s, p[1] * 2.2, p[2] * 2.2 + s);
      return mx(dk(KU, 0.7 + 0.6 * q), o.uhel ? '#0f0d0c' : '#9c7b55', sst(0.6, 0.72, q));
    },
    { seg }
  );
  const T = nrm(sub(b, a)),
    U = nrm(crs(T, Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    W = crs(T, U);
  for (const d of [-1, 1]) {
    const q = d > 0 ? b : a,
      Q = d > 0 ? R2 : R,
      P = (i: number, k: number): V3 => {
        const w = (i / seg) * TAU * d;
        return add(add(q, U, cos(w) * Q * k), W, sin(w) * Q * k);
      };
    for (let i = 0; i < seg; i++) t3(g, q, P(i, 1), P(i + 1, 1), RZ, dk(RZ, 0.6), dk(RZ, 0.6));
  }
}
/** Ležící pytel. */
const pytel = (g: GB, x: number, y: number, z: number, c: Cl, s: number, seg = 10, n = 6) =>
  blob(g, x, y, z, p => dk(c, 0.72 + 0.45 * nz2(p[0] * 4 + s, p[1] * 5, p[2] * 4) + p[1] * 0.5), { seg, n, pow: 0.72, amp: 0.14, s });
/** Louže na zemi (olej, voda) s leskem. */
const louze = (g: GB, x: number, z: number, c: CF, s: number, e = -1, y = 0.012, seg = 12) => {
  const od = g.nor.length;
  patch(
    g,
    seg,
    1,
    (u, v) => {
      const a = -u * TAU,
        q = (1 - v) * (0.72 + 0.5 * nz(cos(a) * 1.5 + s, sin(a) * 1.5 + s));
      return [cos(a) * q * x, y + v * 0.004, sin(a) * q * z];
    },
    c,
    { wrap: true, e }
  );
  bezSnehu(g, od);
};
/** Kus látky mezi čtyřmi rohy s prověšením a záhyby. */
const plachta = (
  g: GB,
  a: V3,
  b: V3,
  c: V3,
  d: V3,
  nu: number,
  nv: number,
  col: CF,
  o: { pruves?: number; zah?: number; s?: number; hole?: (i: number, k: number) => boolean; e?: number } = {}
) =>
  patch(
    g,
    nu,
    nv,
    (u, v) => {
      const p = [0, 1, 2].map(i => lp(lp(a[i], b[i], u), lp(d[i], c[i], u), v)) as V3;
      p[1] -= (o.pruves ?? 0.1) * 16 * u * (1 - u) * v * (1 - v) + (nz(u * nu * 0.7 + (o.s ?? 0), v * nv * 0.7) - 0.5) * (o.zah ?? 0.04);
      return p;
    },
    col,
    { hole: o.hole, e: o.e }
  );
/** Barva trávy podle období. */
const travni = () => ['#8f7f58', '#7f9446', '#5f7638', '#9a8748'][SEZ.rost];
/** Trs trávy u paty věci: n stébel výšky h kolem bodu. */
function trs(g: GB, r: Rng, x: number, z: number, h: number, n = 5, c: Cl = travni()) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      b = r() * TAU,
      q = r.f(0.01, 0.07),
      w = r.f(0.012, 0.026) + h * 0.03,
      l = h * r.f(0.6, 1.15),
      X = x + cos(a) * q,
      Z = z + sin(a) * q;
    t3(
      g,
      [X - cos(b) * w, 0, Z - sin(b) * w],
      [X + cos(b) * w, 0, Z + sin(b) * w],
      [X + cos(a) * l * 0.45, l, Z + sin(a) * l * 0.45],
      dk(c, 0.62),
      dk(c, 0.62),
      dk(c, r.f(1, 1.45))
    );
  }
}
/** Stěna ze svislých prken na rovině z=0 (čelo k +Z): každé jiný odstín, nahoře podle yt(x), dole ohnilá. */
function prkna(
  g: GB,
  r: Rng,
  x0: number,
  x1: number,
  yt: (x: number) => number,
  c: CF,
  o: { w?: number; y0?: number; dira?: (i: number, n: number) => boolean; tma?: Cl | null; hnij?: number } = {}
) {
  const n = Math.max(2, Math.round((x1 - x0) / (o.w ?? 0.17))),
    w = (x1 - x0) / n,
    y0 = o.y0 ?? 0,
    h = o.hnij ?? 0.05;
  if (o.tma !== null) q4(g, [x0, y0, -0.04], [x1, y0, -0.04], [x1, yt(x1), -0.04], [x0, yt(x0), -0.04], o.tma ?? '#15110d');
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w + 0.004,
      b = a + w - 0.012,
      z = r.f(-0.008, 0.012),
      lo = y0 + (r.ch(0.3) ? r.f(0, h * 2) : r.f(0, h * 0.5)),
      k = r.f(0.76, 1.16),
      A = yt(a),
      B = yt(b),
      m = lp(lo, A, 0.4),
      K = (x: number, y: number, q: number) => dk(bar(c, [x, y, 0]), k * q);
    if (o.dira?.(i, n)) continue;
    q4(g, [a, lo, z], [b, lo, z], [b, m, z], [a, m, z], K(a, lo, 0.55), K(b, lo, 0.55), K(b, m, 0.95), K(a, m, 0.95));
    q4(g, [a, m, z], [b, m, z], [b, B, z], [a, A, z], K(a, m, 0.95), K(b, m, 0.95), K(b, B, 1.05), K(a, A, 1.05));
    q4(g, [b, lo, z], [b, lo, z - 0.03], [b, B, z - 0.03], [b, B, z], K(b, lo, 0.35), undefined, K(b, B, 0.5));
  }
}
/** Násada s hlavou: opřené nářadí. druh: lopata, hrábě, vidle, kosa. a = pata, b = konec násady. */
function naradi(g: GB, a: V3, b: V3, druh: 'lopata' | 'hrabe' | 'vidle' | 'kosa', dolu = true) {
  const T = nrm(sub(b, a)),
    hl = dolu ? a : b,
    d: V3 = dolu ? T : [-T[0], -T[1], -T[2]];
  nos(g, a, b, 0.035, 0.035, '#9a7a50', { cap: false, n: 2 });
  const S: V3 = nrm(crs(d, [0, 0, 1])),
    P = (l: number, s: number, z = 0): V3 => add(add([hl[0], hl[1], hl[2] + z], d, l), S, s);
  if (druh == 'lopata')
    (ext(
      g.push().t(0, 0, 0.02),
      [P(0, -0.02), P(-0.02, 0.1), P(0.2, 0.12), P(0.3, 0.04), P(0.3, -0.04), P(0.2, -0.12), P(-0.02, -0.1)].map(p => [p[0], p[1]] as V2),
      0.02,
      '#77746c',
      '#4a4844',
      { e: -0.3 }
    ),
      g.pop());
  else if (druh == 'kosa') {
    const L: V3[] = [P(0.02, 0, 0.03), P(-0.03, 0.25, 0.05), P(-0.02, 0.5, 0.05), P(0.08, 0.72, 0.03)];
    for (let i = 0; i < 3; i++) {
      const w = [0.09, 0.08, 0.06, 0][i],
        w1 = [0.09, 0.08, 0.06, 0][i + 1];
      q4(g, L[i], L[i + 1], add(L[i + 1], d, w1), add(L[i], d, w), '#a5a7a4', undefined, '#6f706c', undefined, -0.5);
    }
    nos(g, add(a, T, 0.7), add(add(a, T, 0.7), [0, 0, 1], 0.16), 0.03, 0.03, '#9a7a50');
  } else {
    const n = druh == 'hrabe' ? 7 : 4,
      w = druh == 'hrabe' ? 0.46 : 0.2;
    nos(g, P(0, -w / 2), P(0, w / 2), 0.04, 0.035, druh == 'hrabe' ? '#8a6d4a' : KOV);
    for (let i = 0; i < n; i++) {
      const s = lp(-w / 2 + 0.02, w / 2 - 0.02, i / (n - 1));
      nos(g, P(0, s), P(druh == 'hrabe' ? -0.1 : -0.3, s, druh == 'hrabe' ? 0.03 : 0.04), 0.018, 0.018, druh == 'hrabe' ? '#75604a' : KOV, {
        cap: false
      });
    }
  }
}
/** Kbelík se dnem a držadlem. */
function kbelik(g: GB, x: number, y: number, z: number, c: Cl, o: { R?: number; h?: number; rz?: number; uvnitr?: Cl } = {}) {
  const R = o.R ?? 0.14,
    h = o.h ?? 0.26;
  g.push().t(x, y, z);
  if (o.rz) g.rz(o.rz).t(0, 0, 0);
  rot(
    g,
    [
      [R * 0.72, 0],
      [R, h],
      [R * 1.07, h],
      [R * 1.07, h - 0.02]
    ],
    worn(c, 0.18, { s: x * 7 }),
    { seg: 9 }
  );
  rot(
    g,
    [
      [R * 0.95, h - 0.005],
      [R * 0.86, h * 0.75],
      [0, h * 0.72]
    ],
    o.uvnitr ?? dk(c, 0.4),
    { seg: 9, flip: false }
  );
  pipe(
    g,
    arc(0, h, R, 0.25, PI - 0.25, 5).map(([a, b]) => [a, b, R * 0.3] as V3),
    0.009,
    '#4a4844',
    { seg: 3 }
  );
  g.pop();
}
/** Slepice: tělo, ocas, hlava s hřebínkem. */
function slepice(g: GB, x: number, y: number, z: number, ry: number, c: Cl, sedi = false) {
  g.push().t(x, y, z).ry(ry);
  const T = (p: V3) => dk(c, 0.72 + 0.5 * nz(p[0] * 9, p[1] * 9, p[2] * 9) + p[1] * 0.8),
    h = sedi ? 0.1 : 0.2;
  g.push().t(0, h, 0).rz(0.18);
  blob(g, 0.17, 0.12, 0.105, T, { seg: 7, n: 4 });
  g.pop();
  // ocas
  for (const q of [-0.02, 0.03])
    t3(g, [-0.1, h + 0.03, q - 0.04], [-0.12, h + 0.06, q + 0.04], [-0.27, h + 0.21, q], dk(c, 0.7), dk(c, 0.7), dk(c, 0.45));
  t3(g, [-0.08, h, -0.02], [-0.1, h + 0.11, 0], [-0.29, h + 0.12, 0.02], dk(c, 0.8), dk(c, 0.8), dk(c, 0.5));
  // krk, hlava, hřebínek, zobák
  pipe(
    g,
    [
      [0.09, h + 0.04, 0],
      [0.16, h + 0.13, 0],
      [0.17, h + 0.2, 0]
    ],
    [0.075, 0.045, 0.036],
    T,
    { seg: 5, cap: true }
  );
  t3(g, [0.13, h + 0.2, 0], [0.21, h + 0.2, 0], [0.16, h + 0.28, 0], '#b52a1c');
  t3(g, [0.18, h + 0.17, 0], [0.19, h + 0.19, 0], [0.25, h + 0.165, 0], '#d0a040');
  t3(g, [0.18, h + 0.16, 0.012], [0.21, h + 0.15, 0.012], [0.19, h + 0.1, 0.012], '#b52a1c');
  if (!sedi) for (const q of [-0.04, 0.04]) nos(g, [0.02, 0, q], [0.02, 0.12, q], 0.014, 0.014, '#c09a4a', { cap: false });
  g.pop();
}

// ═════════════ zahrady a vesnice ═════════════
/** Růžice zelí: velké listy se žebrem a světlé srdce. */
function zeli(g: GB, r: Rng, x: number, y: number, z: number, k: number, c: Cl, srdce: Cl | null, n = 7) {
  const a0 = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + r.f(-0.15, 0.15),
      L = k * r.f(0.85, 1.12),
      w = L * 0.44,
      ca = cos(a),
      sa = sin(a),
      P = (d: number, h: number, b: number): V3 => [x + ca * d - sa * b, y + h * k, z + sa * d + ca * b],
      A = P(0.03, 0.05, 0),
      M = P(L * 0.62, 0.3, 0),
      B = P(L * 0.55, 0.52, w),
      D = P(L * 0.55, 0.52, -w),
      T = P(L, 0.34, 0),
      q = dk(c, r.f(0.8, 1.2)),
      zb = mx(q, '#cdd7a8', 0.45);
    t3(g, A, B, M, zb, q, zb);
    t3(g, A, M, D, zb, zb, q);
    t3(g, M, B, T, zb, q, dk(q, 1.2));
    t3(g, M, T, D, zb, dk(q, 1.2), q);
  }
  if (srdce !== null) {
    g.push().t(x, y + k * 0.42, z);
    blob(g, k * 0.52, k * 0.44, k * 0.52, p => mx(dk(srdce, 0.72), srdce, 0.5 + p[1] / k), { seg: 6, n: 3, amp: 0.1, s: x * 3 });
    g.pop();
  }
}
/** Mrkvová nať: zpeřené listy a oranžová hlavička nad hlínou. */
function mrkev(g: GB, r: Rng, x: number, y: number, z: number, k: number, c: Cl, hlava = true) {
  if (hlava)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      t3(
        g,
        [x + cos(a) * 0.045, y - 0.01, z + sin(a) * 0.045],
        [x + cos(a + 2.1) * 0.045, y - 0.01, z + sin(a + 2.1) * 0.045],
        [x, y + 0.05, z],
        '#d06a22',
        '#c25a1a',
        '#e08a3a'
      );
    }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + x * 5 + r.f(-0.3, 0.3),
      l = k * r.f(0.75, 1.15),
      M: V3 = [x + cos(a) * l * 0.42, y + l * 0.8, z + sin(a) * l * 0.42],
      T: V3 = [x + cos(a) * l * 0.95, y + l * 0.62, z + sin(a) * l * 0.95],
      w = l * 0.2,
      B: V3 = [M[0] - sin(a) * w, M[1], M[2] + cos(a) * w],
      D: V3 = [M[0] + sin(a) * w, M[1], M[2] - cos(a) * w],
      q = dk(c, r.f(0.8, 1.25));
    q4(g, [x, y, z], B, T, D, dk(q, 0.6), q, dk(q, 1.3), q);
  }
}
/** Konev s růžicí. */
function konev(g: GB, r: Rng, c: Cl) {
  const W = worn(c, 0.25, { s: r.f(0, 30) });
  rot(
    g,
    [
      [0.13, 0],
      [0.135, 0.26],
      [0.1, 0.27],
      [0, 0.262]
    ],
    W,
    { seg: 9 }
  );
  pipe(
    g,
    [
      [0.1, 0.07, 0],
      [0.24, 0.2, 0],
      [0.34, 0.33, 0],
      [0.38, 0.36, 0]
    ],
    [0.034, 0.024, 0.02, 0.05],
    W,
    { seg: 5, cap: true }
  );
  pipe(
    g,
    [
      [-0.12, 0.05, 0],
      [-0.24, 0.16, 0],
      [-0.16, 0.33, 0],
      [0.05, 0.36, 0],
      [0.1, 0.27, 0]
    ],
    0.013,
    W,
    { seg: 3 }
  );
}

/** Popínavá rostlina na tyčce (rajče): stonek a natočené listy; c = barva listů. */
function sazenice(g: GB, r: Rng, x: number, y: number, z: number, h: number, c: Cl, n = 8, plod: Cl | null = null) {
  nos(g, [x, y, z], [x + 0.02, y + h * 1.08, z], 0.02, 0.02, '#8a7352', { cap: false });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / n,
      a = i * 2.4 + x * 9,
      l = r.f(0.16, 0.26) * (1.15 - t * 0.5),
      Y = y + h * t,
      ca = cos(a),
      sa = sin(a),
      q = dk(c, r.f(0.75, 1.25));
    q4(
      g,
      [x, Y, z],
      [x + ca * l * 0.6 + sa * l * 0.35, Y + 0.05, z + sa * l * 0.6 - ca * l * 0.35],
      [x + ca * l * 1.2, Y - 0.05, z + sa * l * 1.2],
      [x + ca * l * 0.6 - sa * l * 0.35, Y + 0.04, z + sa * l * 0.6 + ca * l * 0.35],
      dk(q, 0.7),
      q,
      dk(q, 1.2),
      q
    );
    if (plod !== null && i % 3 == 1)
      (g.push().t(x + ca * 0.09, Y - 0.05, z + sa * 0.09), blob(g, 0.05, 0.045, 0.05, plod, { seg: 5, n: 3 }), g.pop());
  }
}
/** Úl: nožky, tělo s nástavkem, česno s prkénkem, plechová stříška. */
function ul(g: GB, r: Rng, c: Cl, c2: Cl, nast: number, cis: string) {
  const s = r.f(0, 40),
    N = (q: Cl) => worn(q, 0.16, { s, rust: '#9a8a70', dirt: 0.25 });
  for (const x of [-0.19, 0.19]) for (const z of [-0.17, 0.19]) nos(g, [x * 1.12, 0, z * 1.1], [x, 0.24, z], 0.045, 0.045, '#6b5a46', { cap: false });
  kv(g, 0, 0.23, 0.03, 0.5, 0.05, 0.54, '#6b5a46', { b: 0.01 });
  kv(g, 0, 0.28, 0, 0.47, 0.3, 0.44, N(c), { b: 0.014 });
  let y = 0.58;
  for (let i = 0; i < nast; i++) (kv(g, r.f(-0.008, 0.008), y, 0, 0.47, 0.17, 0.44, N(i % 2 ? c : c2), { b: 0.014 }), (y += 0.17));
  // stříška s pozinkovaným plechem a kamenem
  kv(g, 0, y, 0, 0.54, 0.05, 0.52, '#7d6b55', { b: 0.01 });
  kv(g, 0, y + 0.05, 0, 0.56, 0.05, 0.54, zatek('#aeb4b2', { s, f: 3, k: 0.4 }), { b: 0.02 });
  (g.push().t(r.f(-0.1, 0.1), y + 0.1, r.f(-0.08, 0.08)), stone(g, r, 0.17, 0.09, 0.14, '#8a857a'), g.pop());
  // česno, letáček, číslo
  g.push().t(0, 0, 0.222);
  q4(g, [-0.13, 0.3, 0], [0.13, 0.3, 0], [0.13, 0.335, 0], [-0.13, 0.335, 0], '#120e0a');
  nos(g, [-0.17, 0.29, 0.05], [0.17, 0.29, 0.05], 0.12, 0.018, '#c9b48a');
  napis(g.push().t(0, 0.4, 0.002), cis, 0.12, '#ece4cc', { t: 0.024 });
  g.pop();
  g.pop();
  return y;
}

// ═════════════ stromy ═════════════
/** Bod na lomené čáře v poměrné délce t. */
const naOse = (P: V3[], t: number): V3 => {
  const m = P.length - 1,
    q = Math.max(0, Math.min(m - 1e-6, t * m)),
    i = Math.floor(q);
  return [0, 1, 2].map(k => lp(P[i][k], P[i + 1][k], q - i)) as V3;
};
/** Větev z bodu a směrem az do délky L, zdvih up (na konci), zkroucená; vrací osu. */
function vetev(
  g: GB,
  r: Rng,
  a: V3,
  az: number,
  L: number,
  up: number,
  R: number,
  c: CF,
  o: { n?: number; kr?: number; seg?: number; prohyb?: number } = {}
): V3[] {
  const n = o.n ?? 4,
    s = r.f(0, 50),
    kr = o.kr ?? 0.35,
    P: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      w = (nz(t * 3 + s, 2) - 0.5) * kr * L * t * 2,
      h = (nz(t * 3 + s, 9) - 0.5) * kr * L * t,
      d = L * t;
    P.push([a[0] + cos(az) * d - sin(az) * w, a[1] + up * (t - (o.prohyb ?? 0) * t * t) + h, a[2] + sin(az) * d + cos(az) * w]);
  }
  pipe(
    g,
    P,
    P.map((_, i) => lp(R, R * 0.16, i / n)),
    c,
    { seg: o.seg ?? 4 }
  );
  return P;
}
/** Proutek: úzký trojúhelník z a do b, natočený náhodně. */
function proutek(g: GB, a: V3, b: V3, w: number, k: number, c: Cl) {
  const x = cos(k) * w * 0.5,
    z = sin(k) * w * 0.5;
  t3(g, [a[0] - x, a[1], a[2] - z], [a[0] + x, a[1], a[2] + z], b, c, c, dk(c, 1.35));
}
/** Listí na povrchu koruny: šupiny natočené ven po elipsoidu [x,y,z] kolem p, dole tmavší; duti = tmavá výplň uvnitř. */
function listy(
  g: GB,
  r: Rng,
  p: V3,
  [X, Y, Z]: V3,
  n: number,
  o: { l?: [number, number]; barvy?: Cl[]; dole?: number; vypln?: Cl | null; s?: number } = {}
) {
  const B = o.barvy ?? SEZ.barvy,
    [l0, l1] = o.l ?? [0.13, 0.22],
    y0 = o.dole ?? -0.5;
  if (o.vypln !== null) {
    const c = o.vypln ?? dk(B[0], 0.42);
    g.push().t(p[0], p[1], p[2]);
    blob(g, X * 0.78, Y * 0.76, Z * 0.78, q => dk(c, lp(0.6, 1.25, sst(-Y, Y, q[1]))), { seg: 6, n: 3, amp: 0.3, s: o.s ?? p[0] * 7, j: 0.08 });
    g.pop();
  }
  for (let i = 0; i < n; i++) {
    const y = lp(y0, 1, (i + r()) / n),
      a = i * 2.4 + r.f(-0.5, 0.5),
      h = Math.sqrt(Math.max(0, 1 - y * y)),
      k = r.f(0.78, 1.1),
      d: V3 = [cos(a) * h, y, sin(a) * h],
      M: V3 = [p[0] + d[0] * X * k, p[1] + d[1] * Y * k, p[2] + d[2] * Z * k],
      N = nrm([d[0] / X + r.f(-0.7, 0.7), d[1] / Y + r.f(-0.4, 0.9), d[2] / Z + r.f(-0.7, 0.7)]),
      T = nrm(crs(N, [r.f(-1, 1), r.f(-0.6, 0.6), r.f(-1, 1)])),
      U = crs(N, T),
      l = r.f(l0, l1),
      c = dk(B[r.int(0, B.length - 1)], r.f(0.8, 1.22) * lp(0.62, 1.2, sst(-0.5, 0.9, y)));
    q4(
      g,
      add(add(M, T, -l), N, -l * 0.25),
      add(M, U, -l * 0.55),
      add(add(M, T, l), N, -l * 0.25),
      add(M, U, l * 0.55),
      dk(c, 0.85),
      c,
      dk(c, 1.18),
      c
    );
  }
}
/** Normály bodů od indexu od nakloní do směru d (místní osy): sníh tam nedrží a trs se stínuje jako celek. */
function smerem(g: GB, od: number, d: V3) {
  const e = g.M.elements,
    n = nrm([e[0] * d[0] + e[4] * d[1] + e[8] * d[2], e[1] * d[0] + e[5] * d[1] + e[9] * d[2], e[2] * d[0] + e[6] * d[1] + e[10] * d[2]]);
  for (let i = od; i < g.nor.length; i += 3) ((g.nor[i] = n[0]), (g.nor[i + 1] = n[1]), (g.nor[i + 2] = n[2]));
}
/** Chvojí borovice: vějíř jehličnatých prstů ve dvou patrech, zespodu tmavý. */
function chvoj(g: GB, r: Rng, p: V3, R: number, c: Cl, n = 9) {
  const f = r() * 6;
  for (let k = 0; k < 2; k++) {
    const m = k ? Math.round(n * 0.7) : n;
    for (let i = 0; i < m; i++) {
      const a = f + (i / m) * TAU + r.f(-0.16, 0.16) + k * 0.4,
        L = R * (k ? r.f(0.6, 0.82) : r.f(0.86, 1.14)),
        w = L * r.f(0.24, 0.34),
        y = p[1] + k * R * 0.2,
        up = R * (k ? r.f(0.22, 0.4) : r.f(-0.06, 0.12)),
        ca = cos(a),
        sa = sin(a),
        A: V3 = [p[0], y + R * 0.2, p[2]],
        M: V3 = [p[0] + ca * L * 0.55, y + up * 0.6 + R * 0.13, p[2] + sa * L * 0.55],
        T: V3 = [p[0] + ca * L, y + up, p[2] + sa * L],
        b: V3 = [M[0] - sa * w, M[1] - R * 0.13, M[2] + ca * w],
        d: V3 = [M[0] + sa * w, M[1] - R * 0.13, M[2] - ca * w],
        q = dk(c, r.f(0.82, 1.2) * (k ? 1.15 : 0.9)),
        od = g.nor.length;
      t3(g, A, b, T, dk(q, 0.6), q, dk(q, 1.45));
      t3(g, A, T, d, dk(q, 0.6), dk(q, 1.45), q);
      if (!k || i % 3 == 0) smerem(g, od, [ca * 0.86, k ? 0.5 : 0.36, sa * 0.86]);
    }
  }
}
/** Spadané listí pod stromem. */
function spadane(g: GB, r: Rng, n: number, R: number, B: Cl[] = SEZ.barvy) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = R * Math.sqrt(r.f(0.03, 1)),
      l = r.f(0.06, 0.13),
      x = cos(a) * q,
      z = sin(a) * q;
    q4(g, [x - l, 0.03, z], [x, 0.03, z + l], [x + l, 0.035, z], [x, 0.03, z - l], dk(B[i % B.length], r.f(0.75, 1.05)));
  }
}
/** Plod na zemi i na větvi. */
const jablko = (g: GB, p: V3, R: number, c: Cl) => {
  g.push().t(p[0], p[1], p[2]);
  patch(
    g,
    5,
    3,
    (u, v) => [cos(-u * TAU) * sin(v * PI) * R, -cos(v * PI) * R, sin(-u * TAU) * sin(v * PI) * R],
    (_, u, v) => dk(c, lp(0.6, 1.25, v)),
    { wrap: true, j: 0.06 }
  );
  g.pop();
};
/** Zlámaný a ohořelý strom (rozbité čtvrti): pahýl s roztřepeným koncem. */
function pahyl(g: GB, r: Rng, P: V3[], R: number[], c: CF, h: number) {
  const top = P[P.length - 1];
  pipe(g, P, R, p => mx(bar(c, p), '#15110e', 0.75 * sst(h * 0.35, h * 0.95, p[1])), { seg: 8 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      q = R[R.length - 1];
    t3(
      g,
      [top[0] + cos(a) * q, top[1] - 0.05, top[2] + sin(a) * q],
      [top[0] + cos(a + 0.9) * q, top[1] - 0.05, top[2] + sin(a + 0.9) * q],
      [top[0] + cos(a + 0.4) * q * 0.6, top[1] + r.f(0.1, 0.42), top[2] + sin(a + 0.4) * q * 0.6],
      i % 2 ? '#c9a064' : '#6b4a2e',
      '#8a6238',
      '#d8b27a'
    );
  }
  for (let i = 0; i < 6; i++)
    (g
      .push()
      .t(cos(i * 2.4) * r.f(0.3, 0.8), 0.02, sin(i * 2.4) * r.f(0.3, 0.8))
      .ry(r() * 6),
      kv(g, 0, 0, 0, r.f(0.15, 0.4), 0.04, 0.06, dk(i % 2 ? '#2a211b' : '#8a6a48', r.f(0.8, 1.2)), { plain: true }),
      g.pop());
}

/** Úzký list se zlomem: z a obloukem ven do az, délka L, nahoru up, pak dolů; w = šířka. */
function pas_list(g: GB, a: V3, az: number, L: number, up: number, dol: number, w: number, c: Cl) {
  const ca = cos(az),
    sa = sin(az),
    M: V3 = [a[0] + ca * L * 0.5, a[1] + up, a[2] + sa * L * 0.5],
    T: V3 = [a[0] + ca * L, a[1] + up - dol, a[2] + sa * L],
    x = -sa * w * 0.5,
    z = ca * w * 0.5;
  t3(g, a, [M[0] + x, M[1], M[2] + z], [M[0] - x, M[1], M[2] - z], dk(c, 0.6), c, dk(c, 1.12));
  t3(g, [M[0] - x, M[1], M[2] - z], [M[0] + x, M[1], M[2] + z], T, dk(c, 1.12), c, dk(c, 1.3));
}
/** Balvan: rozlámaná koule s vrstvami, lomené plochy; nahoře mech, na bocích lišejník. */
function balvan(
  g: GB,
  x: number,
  y: number,
  z: number,
  X: number,
  Y: number,
  Z: number,
  s: number,
  c: Cl,
  o: { ry?: number; seg?: number; n?: number; mech?: number; rz?: number } = {}
) {
  const seg = o.seg ?? 9,
    n = o.n ?? 6;
  g.push()
    .t(x, y, z)
    .ry(o.ry ?? s);
  if (o.rz) g.rz(o.rz);
  patch(
    g,
    seg,
    n,
    (u, v) => {
      const i = Math.round(u * seg) % seg,
        a = -((i + (Math.round(v * n) % 2) * 0.5) / seg) * TAU,
        b = lp(-0.42, 1, v) * (PI / 2),
        cb = Math.max(0, cos(b)) ** 0.62,
        sb = Math.sign(sin(b)) * Math.abs(sin(b)) ** 0.8,
        k = 0.74 + 0.52 * nz(cos(a) * cb * 1.5 + s, sb * 1.7 + s * 2.1, sin(a) * cb * 1.5),
        // vodorovné vrstvy, které kámen odlamují do schodů
        t = 1 - 0.09 * (Math.floor((sb + 1) * 3.2 + s) % 2);
      return [cos(a) * cb * X * k * t, sb * Y * (0.86 + 0.28 * nz(i * 1.3 + s, 7)), sin(a) * cb * Z * k * t];
    },
    p => {
      const q = nz2(p[0] * 1.5 + s, p[1] * 2.6, p[2] * 1.5),
        k = dk(c, lp(0.62, 1.12, sst(-Y * 0.4, Y * 0.9, p[1])) * (0.78 + 0.5 * q));
      return mx(
        mx(k, '#b59a4a', 0.5 * sst(0.66, 0.76, nz2(p[0] * 2.3 + s * 3, p[1] * 2.3, p[2] * 2.3))),
        '#5f6f3a',
        (o.mech ?? 0.6) * sst(0.5, 0.95, p[1] / Y) * sst(0.4, 0.6, nz2(p[0] * 1.1 + 4, p[2] * 1.1 + s))
      );
    },
    { flat: true, j: 0.1 }
  );
  g.pop();
}

/** Panel s okenním otvorem ležící v rovině XY (líc +Z), střed dole; ob = obklad. */
function panel(g: GB, w: number, h: number, t: number, okna: [number, number, number, number][], c: CF, side: CF) {
  ext(
    g,
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, h],
      [-w / 2, h]
    ],
    t,
    c,
    side,
    {
      holes: okna.map(
        ([x, y, a, b]) =>
          [
            [x - a / 2, y],
            [x + a / 2, y],
            [x + a / 2, y + b],
            [x - a / 2, y + b]
          ] as V2[]
      )
    }
  );
}
/** Míchačka betonu: hruškovitý buben na dvoukolovém podvozku. */
function michacka(g: GB, r: Rng, c: Cl) {
  const s = r.f(0, 40),
    N = worn(c, 0.3, { s }),
    B = worn('#8d897c', 0.25, { s: s + 3, rust: '#5a5348' });
  for (const z of [-0.3, 0.3]) {
    nos(g, [-0.42, 0.05, z], [-0.05, 0.78, z * 0.9], 0.05, 0.05, N, { cap: false });
    nos(g, [0.42, 0.05, z], [0.05, 0.78, z * 0.9], 0.05, 0.05, N, { cap: false });
    nos(g, [-0.44, 0.24, z], [0.44, 0.24, z], 0.05, 0.05, N, { cap: false });
  }
  for (const z of [-0.38, 0.38]) (g.push().t(-0.4, 0.2, z), tyre(g, 0.2, 0.08, c, { seg: 9 }), g.pop());
  kv(g, 0.42, 0.24, -0.1, 0.24, 0.26, 0.3, '#5f6a62');
  g.push().t(0, 0.86, 0).rz(-0.62).t(0, -0.42, 0);
  rot(
    g,
    [
      [0, 0],
      [0.2, 0.02],
      [0.36, 0.2],
      [0.38, 0.46],
      [0.24, 0.8],
      [0.23, 0.84],
      [0.2, 0.83],
      [0.16, 0.6],
      [0, 0.5]
    ],
    p =>
      p[1] < 0.55 && p[1] > 0.12
        ? mx(N(p), B(p), sst(0.35, 0.65, nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)))
        : p[1] > 0.55 && Math.hypot(p[0], p[2]) < 0.21
          ? C('#3a3631')
          : N(p),
    { seg: 12 }
  );
  rot(
    g,
    [
      [0.385, 0.38],
      [0.42, 0.4],
      [0.42, 0.45],
      [0.385, 0.47]
    ],
    '#4a4640',
    { seg: 12 }
  );
  g.pop();
  // kolo na naklápění
  g.push().t(0, 0.82, 0.42);
  kolo(g, 0.2, 0.025, '#4a4640', { lou: 4, seg: 10 });
  g.pop();
}
/** Potrhaná vlajka na stožáru: žerď v x=0, vlaje k +X; hustota vln podle s. */
function vlajka(g: GB, w: number, h: number, c: CF, s: number, o: { trh?: number; mez?: number } = {}) {
  const nu = 11,
    nv = 7,
    tr = o.trh ?? 0.4,
    dira = (i: number, k: number) => i > nu * 0.4 && nz(i * 1.15 + s, k * 1.9) < tr * (0.16 + 0.95 * ((i + 1) / nu) ** 3),
    f = (u: number, v: number): V3 => [
      w * u * (0.94 - 0.04 * cos(v * 3)),
      h * (v - 1) - 0.32 * w * u * u + 0.05 * sin(u * 7 + s),
      0.13 * u * sin(u * 8.5 + s + v * 1.6) * w
    ];
  patch(g, nu, nv, f, (p, u, v) => dk(bar(c, [p[0], v, s]), (0.8 + 0.45 * nz(p[0] * 3 + s, v * 3)) * (1 + 0.28 * cos(u * 8.5 + s + v * 1.6))), {
    hole: dira,
    j: 0.04
  });
  // roztřepený okraj
  for (let k = 0; k < nv; k++) {
    const a = f(1, k / nv),
      b = f(1, (k + 1) / nv),
      l = 0.1 + 0.28 * nz(k * 3.1 + s, 2);
    if (dira(nu - 1, k)) continue;
    t3(
      g,
      a,
      [a[0] + l * w * 0.5, a[1] - 0.04 - l * 0.2, a[2] + 0.03],
      b,
      dk(bar(c, [w, k / nv, s]), 0.8),
      dk(bar(c, [w, k / nv, s]), 0.6),
      dk(bar(c, [w, k / nv, s]), 0.8)
    );
  }
}

// ——— mozaika: kamínky v soustředných řadách podél obrysu, pásy kamínků, malé díry po opadaných ———
type Dira = (x: number, y: number) => boolean;
/** Lesk kamínků; nasvícená mozaika místo toho mírně svítí sama. */
let lesk = -0.25;
/** Tvar vyplněný řadami kamínků od obrysu ke středu m; barvy střídá po řadách, obrys = barva krajní řady. */
function kaminky(
  g: GB,
  r: Rng,
  pts: V2[],
  m: V2,
  z: number,
  barvy: Cl[],
  o: { rad?: number; krok?: number; obrys?: Cl; dira?: Dira; ob?: number } = {}
) {
  const K = o.krok ?? 0.2,
    n = o.rad ?? 3,
    B: V2[] = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length],
      k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / K));
    for (let j = 0; j < k; j++) B.push([lp(a[0], b[0], j / k), lp(a[1], b[1], j / k)]);
  });
  const L =
      o.obrys !== undefined
        ? [1, 1 - (o.ob ?? 0.12), ...Array.from({ length: n }, (_, i) => (1 - (o.ob ?? 0.12)) * (1 - (i + 1) / n))]
        : Array.from({ length: n + 1 }, (_, i) => 1 - i / n),
    P = (p: V2, k: number): V3 => [lp(m[0], p[0], k), lp(m[1], p[1], k), z];
  for (let j = 0; j < L.length - 1; j++)
    for (let i = 0; i < B.length; i++) {
      const a = B[i],
        b = B[(i + 1) % B.length],
        A = P(a, L[j]),
        D = P(b, L[j]),
        q = P(b, L[j + 1]),
        w = P(a, L[j + 1]);
      if (o.dira?.((A[0] + q[0]) / 2, (A[1] + q[1]) / 2)) continue;
      const c = dk(o.obrys !== undefined && !j ? o.obrys : barvy[(o.obrys !== undefined ? j - 1 : j) % barvy.length], r.f(0.78, 1.2));
      if (L[j + 1] < 0.01) t3(g, A, D, w, c, undefined, undefined, lesk, 0);
      else q4(g, A, D, q, w, c, undefined, undefined, undefined, lesk, 0);
    }
}
/** Pás kamínků šířky w podél lomené čáry. */
function pasek(g: GB, r: Rng, P: V2[], w: number | ((t: number) => number), z: number, barvy: Cl[], o: { krok?: number; dira?: Dira } = {}) {
  const Q: V2[] = [P[0]];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = [P[i], P[i + 1]],
      k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (o.krok ?? 0.2)));
    for (let j = 1; j <= k; j++) Q.push([lp(a[0], b[0], j / k), lp(a[1], b[1], j / k)]);
  }
  const n = Q.length - 1,
    N = (i: number): V2 => {
      const a = Q[Math.max(0, i - 1)],
        b = Q[Math.min(n, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    },
    W = (i: number) => (typeof w === 'number' ? w : w(i / n)) / 2;
  for (let i = 0; i < n; i++) {
    const a = Q[i],
      b = Q[i + 1],
      u = N(i),
      v = N(i + 1),
      p = W(i),
      q = W(i + 1);
    if (o.dira?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
    const c = dk(barvy[i % barvy.length], r.f(0.8, 1.2));
    q4(
      g,
      [a[0] - u[0] * p, a[1] - u[1] * p, z],
      [b[0] - v[0] * q, b[1] - v[1] * q, z],
      [b[0] + v[0] * q, b[1] + v[1] * q, z],
      [a[0] + u[0] * p, a[1] + u[1] * p, z],
      c,
      undefined,
      undefined,
      undefined,
      lesk,
      0
    );
  }
}
const kruh2 = (x: number, y: number, a: number, b = a, n = 14, a0 = 0): V2[] =>
  Array.from({ length: n }, (_, i) => [x + cos(a0 + (i / n) * TAU) * a, y + sin(a0 + (i / n) * TAU) * b] as V2);
/** Letící jeřáb (pták): dvě křídla, tělo, dlouhý krk a nohy. */
function jerabek(g: GB, r: Rng, x: number, y: number, k: number, z: number, c: Cl[], tm: Cl, d: Dira) {
  const T = (p: V2[]): V2[] => p.map(([a, b]) => [x + a * k, y + b * k]);
  kaminky(
    g,
    r,
    T([
      [-0.1, 0.02],
      [0.12, 0.1],
      [-0.12, 0.62],
      [-0.62, 0.95],
      [-0.42, 0.45]
    ]),
    T([[-0.18, 0.42]])[0],
    z,
    c,
    { rad: 2, krok: 0.2, obrys: tm, dira: d, ob: 0.2 }
  );
  kaminky(
    g,
    r,
    T([
      [0.02, 0.04],
      [0.26, 0.08],
      [0.62, 0.42],
      [1.12, 0.52],
      [0.72, 0.16],
      [0.3, -0.06]
    ]),
    T([[0.48, 0.2]])[0],
    z + 0.003,
    c,
    { rad: 2, krok: 0.2, obrys: tm, dira: d, ob: 0.2 }
  );
  pasek(
    g,
    r,
    T([
      [-0.42, -0.24],
      [-0.1, -0.04],
      [0.2, 0.02],
      [0.5, -0.02],
      [0.82, -0.1],
      [1.02, -0.06]
    ]),
    t => k * lp(0.05, 0.2, sin(PI * Math.min(1, t * 1.25)) ** 0.8) * (t > 0.7 ? 0.55 : 1),
    z + 0.006,
    [c[0]],
    { krok: 0.16, dira: d }
  );
  kaminky(g, r, kruh2(...T([[1.06, -0.05]])[0], 0.09 * k, 0.09 * k, 6), T([[1.06, -0.05]])[0], z + 0.008, ['#b5301f'], { rad: 1, dira: d });
  t3(g, [...T([[1.12, -0.01]])[0], z + 0.008] as V3, [...T([[1.12, -0.09]])[0], z + 0.008] as V3, [...T([[1.34, -0.1]])[0], z + 0.008] as V3, tm);
}
type Motiv = { bg: (x: number, y: number) => Cl; kr: (g: GB, r: Rng, d: Dira) => void };
const paprsky =
  (x0: number, y0: number, n: number, A: Cl[], B: Cl[], s = 0) =>
  (x: number, y: number): Cl => {
    const k = Math.floor((Math.atan2(y - y0, x - x0) / TAU) * n + s + 100) % 2,
      P = k ? A : B;
    return P[Math.min(P.length - 1, Math.floor(Math.hypot(x - x0, y - y0) / 1.5))];
  };
const MOTIVY: Motiv[] = [
  // kosmonaut mezi drahami planet
  {
    bg: (x, y) => (nz(x * 0.8, y * 0.8, 4) > 0.55 ? '#1f4a72' : y < 0.8 + 0.25 * sin(x) ? '#2f7a8a' : '#23386a'),
    kr: (g, r, d) => {
      kaminky(g, r, kruh2(-2.45, 2.35, 0.78, 0.78, 16), [-2.45, 2.35], 0.012, ['#d9602a', '#e08a2e', '#f0c050'], {
        rad: 3,
        obrys: '#a83420',
        dira: d
      });
      for (let i = 0; i < 12; i++)
        pasek(
          g,
          r,
          [
            [-2.45 + cos(i * 0.5236) * 0.9, 2.35 + sin(i * 0.5236) * 0.9],
            [-2.45 + cos(i * 0.5236) * (i % 2 ? 1.2 : 1.42), 2.35 + sin(i * 0.5236) * (i % 2 ? 1.2 : 1.42)]
          ],
          t => lp(0.2, 0.04, t),
          0.012,
          ['#e8a83c'],
          { krok: 0.25, dira: d }
        );
      for (const [a, b, q] of [
        [2.5, 0.85, 0.5],
        [2.9, 1.25, 0.5]
      ])
        pasek(
          g,
          r,
          Array.from({ length: 24 }, (_, i) => {
            const w = (i / 23) * TAU * 0.86 + q;
            return [0.8 + cos(w) * a * cos(0.3) - sin(w) * b * sin(0.3), 1.7 + cos(w) * a * sin(0.3) + sin(w) * b * cos(0.3)] as V2;
          }),
          0.075,
          0.01,
          ['#c9d0c4', '#8fb4c0'],
          { krok: 0.28, dira: (x, y) => d(x, y) || y < 0.12 || y > 3.45 || Math.abs(x) > 3.6 }
        );
      kaminky(g, r, kruh2(3.05, 2.85, 0.3, 0.3, 9), [3.05, 2.85], 0.014, ['#7fb0a0', '#5a8f8a'], { rad: 2, obrys: '#e2dac2', dira: d });
      // skafandr: trup, nohy, paže, přilba
      const B: Cl[] = ['#e8e2cf', '#cfcab8', '#dcd5c0'],
        O = '#c9502c';
      kaminky(
        g,
        r,
        [
          [0.45, 1.05],
          [1.2, 1.15],
          [1.42, 1.9],
          [1.18, 2.35],
          [0.62, 2.3],
          [0.38, 1.8]
        ],
        [0.88, 1.7],
        0.018,
        B,
        { rad: 3, obrys: O, dira: d, ob: 0.1 }
      );
      pasek(
        g,
        r,
        [
          [0.62, 1.15],
          [0.2, 0.72],
          [-0.32, 0.62]
        ],
        t => lp(0.36, 0.27, t),
        0.02,
        B,
        { krok: 0.15, dira: d }
      );
      pasek(
        g,
        r,
        [
          [1.02, 1.12],
          [0.98, 0.62],
          [0.72, 0.22]
        ],
        t => lp(0.36, 0.28, t),
        0.022,
        B,
        { krok: 0.15, dira: d }
      );
      kaminky(g, r, kruh2(-0.42, 0.6, 0.16, 0.22, 7), [-0.42, 0.6], 0.024, [O], { rad: 1, dira: d });
      kaminky(g, r, kruh2(0.62, 0.18, 0.22, 0.13, 7), [0.62, 0.18], 0.024, [O], { rad: 1, dira: d });
      pasek(
        g,
        r,
        [
          [1.22, 2.12],
          [1.75, 2.25],
          [2.15, 2.62]
        ],
        t => lp(0.32, 0.22, t),
        0.02,
        B,
        { krok: 0.14, dira: d }
      );
      pasek(
        g,
        r,
        [
          [0.55, 2.12],
          [0.05, 1.95],
          [-0.42, 2.12]
        ],
        t => lp(0.32, 0.22, t),
        0.02,
        B,
        { krok: 0.14, dira: d }
      );
      for (const [x, y] of [
        [2.24, 2.72],
        [-0.5, 2.18]
      ])
        kaminky(g, r, kruh2(x, y, 0.13, 0.13, 6), [x, y], 0.024, [O], { rad: 1, dira: d });
      kaminky(g, r, kruh2(0.92, 2.72, 0.46, 0.46, 14), [0.92, 2.72], 0.026, ['#d9b04a', '#e8e2cf'], { rad: 2, obrys: '#e8e2cf', dira: d });
      kaminky(g, r, kruh2(0.97, 2.72, 0.31, 0.27, 11), [0.97, 2.72], 0.03, ['#4a8aa0', '#2f5a72'], { rad: 2, obrys: '#17304a', dira: d });
      pasek(
        g,
        r,
        [
          [0.62, 1.32],
          [1.24, 1.42]
        ],
        0.12,
        0.024,
        [O, '#e2b04a'],
        { krok: 0.12, dira: d }
      );
      for (const [x, y, k] of [
        [-1.0, 3.05, 0.17],
        [2.0, 0.6, 0.14],
        [-0.9, 1.3, 0.11],
        [2.35, 3.2, 0.12],
        [-3.3, 0.7, 0.14]
      ])
        for (const a of [0, PI / 2])
          pasek(
            g,
            r,
            [
              [x - cos(a) * k, y - sin(a) * k],
              [x, y],
              [x + cos(a) * k, y + sin(a) * k]
            ],
            t => 0.09 * sin(PI * lp(0.12, 0.88, t)),
            0.016,
            ['#f2e6c2'],
            { krok: 0.2, dira: d }
          );
    }
  },
  // jeřábi letí přes slunce
  {
    bg: (x, y) => {
      const q = y - 0.55 - 0.28 * sin(x * 1.1);
      return q < 0
        ? q < -0.3
          ? '#2a4a5a'
          : '#3f7a7a'
        : paprsky(-0.9, 1.6, 26, ['#e0a83c', '#d98f34', '#cf7a30'], ['#e8c878', '#e0b45c', '#d99a48'])(x, y);
    },
    kr: (g, r, d) => {
      kaminky(g, r, kruh2(-0.9, 1.75, 1.18, 1.18, 22), [-0.9, 1.75], 0.012, ['#c23a24', '#b02c1c', '#d0502c', '#c23a24'], {
        rad: 4,
        obrys: '#f0d890',
        dira: d,
        ob: 0.09
      });
      const B: Cl[] = ['#f2ecdc', '#c9d8da'];
      jerabek(g, r, -1.05, 1.35, 1.25, 0.018, B, '#24384a', d);
      jerabek(g, r, 1.2, 2.05, 1.05, 0.018, B, '#24384a', d);
      jerabek(g, r, -3.0, 2.3, 0.85, 0.018, B, '#24384a', d);
      for (let i = 0; i < 3; i++)
        pasek(
          g,
          r,
          Array.from({ length: 15 }, (_, k) => [-3.6 + k * 0.514, 0.16 + i * 0.16 + 0.1 * sin(k * 1.1 + i * 2)] as V2),
          0.085,
          0.014,
          [i % 2 ? '#8fc0b8' : '#dfe6d8'],
          { krok: 0.26, dira: d }
        );
    }
  },
  // moře: velká ryba, hejno, vlny
  {
    bg: (x, y) => {
      const k = Math.floor((y + 0.22 * sin(x * 1.5) + 0.1 * sin(x * 3.1 + 2)) / 0.42);
      return y > 2.95 + 0.14 * sin(x * 1.5)
        ? '#e6c680'
        : ['#17394f', '#1f5268', '#2a6f80', '#3a8a92', '#5aa6a2', '#7fbcae', '#a3ccba', '#c9dcc4'][Math.max(0, Math.min(7, k + (x < 0 ? 0 : 0)))];
    },
    kr: (g, r, d) => {
      kaminky(g, r, kruh2(2.5, 2.95, 0.72, 0.72, 16), [2.5, 2.95], 0.01, ['#d9602a', '#e8963a', '#f0c050'], {
        rad: 3,
        obrys: '#b8402a',
        dira: (x, y) => d(x, y) || y > 3.48
      });
      const T: V2[] = [
        [-2.25, 1.45],
        [-1.6, 2.02],
        [-0.6, 2.32],
        [0.5, 2.15],
        [1.25, 1.62],
        [0.5, 1.12],
        [-0.6, 0.92],
        [-1.6, 1.08]
      ];
      kaminky(g, r, T, [-0.55, 1.62], 0.018, ['#d9882e', '#c9502c', '#e8b04a', '#c9502c'], {
        rad: 4,
        krok: 0.18,
        obrys: '#f2e2b0',
        dira: d,
        ob: 0.1
      });
      kaminky(
        g,
        r,
        [
          [1.1, 1.62],
          [1.95, 2.35],
          [1.72, 1.62],
          [1.95, 0.9]
        ],
        [1.5, 1.62],
        0.016,
        ['#c9502c', '#d9882e'],
        { rad: 2, krok: 0.2, obrys: '#f2e2b0', dira: d, ob: 0.2 }
      );
      kaminky(
        g,
        r,
        [
          [-0.9, 2.28],
          [0.1, 2.9],
          [0.45, 2.2]
        ],
        [-0.1, 2.42],
        0.016,
        ['#c9502c', '#d9882e'],
        { rad: 2, krok: 0.2, obrys: '#f2e2b0', dira: d, ob: 0.2 }
      );
      kaminky(g, r, kruh2(-1.55, 1.68, 0.17, 0.17, 8), [-1.55, 1.68], 0.024, ['#17202a', '#f2ecdc'], { rad: 1, obrys: '#f2ecdc', dira: d, ob: 0.4 });
      pasek(
        g,
        r,
        [
          [-1.12, 2.1],
          [-0.98, 1.6],
          [-1.15, 1.1]
        ],
        0.09,
        0.024,
        ['#7a2a1c'],
        { dira: d }
      );
      for (const [x, y, k] of [
        [-3.1, 0.85, 0.34],
        [-2.6, 0.42, 0.28],
        [2.75, 1.5, 0.32],
        [3.2, 1.0, 0.26],
        [-3.2, 2.5, 0.26]
      ])
        (kaminky(
          g,
          r,
          [
            [x - k, y],
            [x, y + k * 0.42],
            [x + k * 0.7, y],
            [x, y - k * 0.42]
          ],
          [x, y],
          0.016,
          ['#e2e6d0'],
          { rad: 1, dira: d }
        ),
          kaminky(
            g,
            r,
            [
              [x + k * 0.6, y],
              [x + k * 1.15, y + k * 0.4],
              [x + k * 1.15, y - k * 0.4]
            ],
            [x + k, y],
            0.016,
            ['#c9502c'],
            { rad: 1, dira: d }
          ));
      for (let i = 0; i < 2; i++)
        pasek(
          g,
          r,
          Array.from({ length: 13 }, (_, k) => [-3.6 + k * 0.6, 0.2 + i * 0.3 + 0.13 * sin(k * 1.7 + i)] as V2),
          0.08,
          0.014,
          ['#a3d0c4', '#dfe6d8'],
          { krok: 0.27, dira: d }
        );
    }
  },
  // věda: atom, paprsky a vzlétající raketa
  {
    bg: paprsky(-0.9, 1.75, 22, ['#2f6a7a', '#28586e', '#214562'], ['#3f8a8a', '#33707c', '#2a5470'], 0.4),
    kr: (g, r, d) => {
      for (let k = 0; k < 3; k++) {
        const a = (k * PI) / 3 + 0.15;
        pasek(
          g,
          r,
          Array.from({ length: 25 }, (_, i) => {
            const w = (i / 24) * TAU;
            return [-0.9 + cos(w) * 1.62 * cos(a) - sin(w) * 0.55 * sin(a), 1.75 + cos(w) * 1.62 * sin(a) + sin(w) * 0.55 * cos(a)] as V2;
          }),
          0.12,
          0.014 + k * 0.002,
          [
            ['#f0d080', '#e0a83c'],
            ['#f2ecdc', '#d8ccaa'],
            ['#e08a4a', '#d0602c']
          ][k],
          { krok: 0.24, dira: (x, y) => d(x, y) || y > 3.46 || y < 0.12 }
        );
        const w = 0.7 + k * 1.4,
          p: V2 = [-0.9 + cos(w) * 1.62 * cos(a) - sin(w) * 0.55 * sin(a), 1.75 + cos(w) * 1.62 * sin(a) + sin(w) * 0.55 * cos(a)];
        kaminky(g, r, kruh2(p[0], Math.min(3.25, p[1]), 0.17, 0.17, 8), [p[0], Math.min(3.25, p[1])], 0.022, ['#f2ecdc'], {
          rad: 1,
          obrys: '#b8402a',
          dira: d,
          ob: 0.35
        });
      }
      kaminky(g, r, kruh2(-0.9, 1.75, 0.46, 0.46, 12), [-0.9, 1.75], 0.022, ['#d9602a', '#f0c050'], { rad: 2, obrys: '#a83420', dira: d, ob: 0.2 });
      // raketa s ohonem
      kaminky(
        g,
        r,
        [
          [2.2, 1.3],
          [2.75, 1.3],
          [2.82, 2.2],
          [2.48, 3.15],
          [2.12, 2.2]
        ],
        [2.48, 2.0],
        0.018,
        ['#e8e2cf', '#cfcab8', '#e8e2cf'],
        { rad: 3, obrys: '#24384a', dira: d, ob: 0.12 }
      );
      for (const q of [-1, 1])
        kaminky(
          g,
          r,
          [
            [2.48 + q * 0.26, 1.3],
            [2.48 + q * 0.62, 1.02],
            [2.48 + q * 0.32, 1.95]
          ],
          [2.48 + q * 0.36, 1.45],
          0.02,
          ['#c23a24'],
          { rad: 1, dira: d }
        );
      kaminky(g, r, kruh2(2.48, 2.3, 0.16, 0.16, 8), [2.48, 2.3], 0.024, ['#2f6a86'], { rad: 1, obrys: '#e0a83c', dira: d, ob: 0.35 });
      for (let i = 0; i < 5; i++)
        pasek(
          g,
          r,
          [
            [2.48 + (i - 2) * 0.1, 1.22],
            [2.48 + (i - 2) * 0.24, i == 2 ? 0.16 : 0.42]
          ],
          t => lp(0.13, 0.03, t),
          0.016,
          [i % 2 ? '#f0c050' : '#d9602a', '#e08a2e'],
          { krok: 0.2, dira: d }
        );
      for (const [x, y] of [
        [-3.2, 0.6],
        [-2.85, 1.0],
        [-3.3, 1.35],
        [1.35, 0.5],
        [3.3, 0.7]
      ])
        kaminky(g, r, kruh2(x, y, 0.14, 0.14, 6), [x, y], 0.014, ['#f0d080'], { rad: 1, obrys: '#214562', dira: d, ob: 0.3 });
      pasek(
        g,
        r,
        [
          [-3.2, 0.6],
          [-2.85, 1.0],
          [-3.3, 1.35]
        ],
        0.05,
        0.012,
        ['#f0d080'],
        { dira: d }
      );
    }
  },
  // sklizeň: klasy, slunce a holubice
  {
    bg: (x, y) =>
      y < 0.62 + 0.18 * sin(x * 0.9 + 1)
        ? Math.floor(x * 3 + y * 5 + 50) % 2
          ? '#a5602a'
          : '#8f4a24'
        : y < 1.15 + 0.2 * sin(x * 0.7)
          ? '#7f8a3c'
          : paprsky(0, 1.35, 30, ['#7ab0b8', '#5a98a8', '#3f7f96'], ['#94c0c0', '#74a8b0', '#5490a2'])(x, y),
    kr: (g, r, d) => {
      kaminky(g, r, kruh2(0, 1.5, 0.92, 0.92, 18), [0, 1.5], 0.012, ['#e8b03c', '#e08a2e', '#f0cc6a'], {
        rad: 3,
        obrys: '#c9502c',
        dira: d,
        ob: 0.1
      });
      for (let i = 0; i < 13; i++) {
        const a = 0.1 + i * 0.245;
        pasek(
          g,
          r,
          [
            [cos(a) * 1.05, 1.5 + sin(a) * 1.05],
            [cos(a) * (i % 2 ? 1.35 : 1.6), 1.5 + sin(a) * (i % 2 ? 1.35 : 1.6)]
          ],
          t => lp(0.17, 0.04, t),
          0.012,
          ['#e8b03c'],
          { krok: 0.26, dira: d }
        );
      }
      for (const q of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const x0 = q * (2.0 + k * 0.52),
            y1 = 2.75 - k * 0.3 + (q > 0 ? 0.12 : 0),
            X = (y: number) => x0 + q * 0.26 * ((y - 0.2) / 2.5) ** 2;
          pasek(
            g,
            r,
            [0.2, 0.9, 1.6, y1].map(y => [X(y), y] as V2),
            0.06,
            0.014,
            ['#c98f34'],
            { krok: 0.3, dira: d }
          );
          for (let i = 0; i < 6; i++) {
            const y = y1 - 0.92 + i * 0.17;
            for (const w of [-1, 1])
              kaminky(
                g,
                r,
                [
                  [X(y), y],
                  [X(y) + w * 0.17, y + 0.1],
                  [X(y) + w * 0.13, y + 0.28],
                  [X(y) + w * 0.02, y + 0.17]
                ],
                [X(y) + w * 0.08, y + 0.14],
                0.018,
                [w > 0 ? '#e8b84a' : '#d99a34'],
                { rad: 1, krok: 0.4, dira: d }
              );
          }
          pasek(
            g,
            r,
            [
              [X(y1), y1 + 0.1],
              [X(y1) + q * 0.05, y1 + 0.42]
            ],
            t => lp(0.07, 0.02, t),
            0.016,
            ['#f0cc6a'],
            { dira: d }
          );
        }
      jerabek(g, r, -0.32, 1.45, 0.9, 0.022, ['#f2ecdc', '#dfe6e2'], '#3a5a6a', d);
    }
  }
];
/** Povrch bronzové sochy: hnědá, zelené zatekliny. */
const bronz =
  (s: number) =>
  (p: V3): C3 => {
    const a = nz2(p[0] * 4 + s, p[1] * 1.3, p[2] * 4),
      b = nz2(p[0] * 2.2 + 7, p[1] * 2.2 + s, p[2] * 2.2);
    return mx(dk('#8a6a3e', 0.6 + 0.75 * b), '#5f9080', 0.75 * sst(0.5, 0.74, a));
  };
/** Žula se žilkami. */
const zula =
  (c: Cl, s: number) =>
  (p: V3): C3 =>
    dk(c, 0.74 + 0.34 * nz2(p[0] * 1.6 + s, p[1] * 1.1, p[2] * 1.6) + 0.18 * nz(p[0] * 13, p[1] * 13 + s, p[2] * 13));
/** Kytice karafiátů na soklu. */
function karafiaty(g: GB, r: Rng, x: number, y: number, z: number, n: number, c: Cl = '#b52a1c') {
  for (let i = 0; i < n; i++) {
    const a = r.f(-0.5, 0.5),
      l = r.f(0.24, 0.34),
      T: V3 = [x + r.f(-0.12, 0.12) + sin(a) * l, y + 0.06, z - cos(a) * l * 0.6];
    nos(g, [T[0] - sin(a) * l, y + 0.02, T[2] + cos(a) * l], T, 0.014, 0.014, '#4f6038', { cap: false });
    g.push().t(T[0], T[1], T[2]);
    blob(g, 0.045, 0.035, 0.045, dk(c, r.f(0.7, 1.15)), { seg: 5, n: 3 });
    g.pop();
  }
}
/** Symbol kraje na stéle, vejde se do výšky 1,5 m od y=0. */
const SYMBOLY: ((g: GB, c: CF, on: boolean) => void)[] = [
  // ryba nad vlnou
  (g, c) => {
    g.push().t(0, 0.86, 0.09).rz(0.16);
    ext(
      g,
      [
        [-0.95, 0.02],
        [-0.7, 0.24],
        [-0.25, 0.4],
        [0.02, 0.62],
        [0.14, 0.36],
        [0.5, 0.16],
        [0.68, 0.06],
        [1.0, 0.36],
        [0.92, 0],
        [1.0, -0.36],
        [0.68, -0.05],
        [0.4, -0.16],
        [0.12, -0.27],
        [-0.05, -0.44],
        [-0.2, -0.29],
        [-0.65, -0.22]
      ],
      0.18,
      c
    );
    for (const z of [0.012, -0.192]) (g.push().t(-0.66, 0.08, z), disc(g, 0.07, '#17202a', { seg: 7 }), g.pop());
    pas(g, [-0.42, 0.26], [-0.38, -0.2], 0.05, 0.012, '#4a3a24');
    for (let i = 0; i < 3; i++) pas(g, [-0.12 + i * 0.24, 0.2 - i * 0.04], [-0.06 + i * 0.24, -0.12 + i * 0.03], 0.035, 0.012, '#4a3a24');
    g.pop();
    for (const k of [0, 1])
      pipe(
        g,
        Array.from({ length: 11 }, (_, i) => [-1 + i * 0.2, 0.16 + k * 0.17 + 0.07 * sin(i * 1.5 + k * 2), k ? -0.04 : 0.06] as V3),
        0.045,
        '#5f97a6',
        { seg: 4 }
      );
  },
  // hornický kahan
  (g, c, on) => {
    rot(
      g,
      [
        [0, 0],
        [0.4, 0],
        [0.42, 0.08],
        [0.36, 0.14],
        [0.36, 0.34],
        [0.42, 0.38],
        [0.42, 0.44],
        [0.3, 0.46]
      ],
      c,
      { seg: 12 }
    );
    const [k, e] = zar('#ffa030', 0.9);
    rot(
      g,
      [
        [0.25, 0.44],
        [0.27, 0.6],
        [0.24, 0.84]
      ],
      on ? k : '#8a6a3a',
      { seg: 9, e: on ? e : -0.7 }
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      nos(g, [cos(a) * 0.33, 0.44, sin(a) * 0.33], [cos(a) * 0.33, 0.86, sin(a) * 0.33], 0.05, 0.05, c, { cap: false });
    }
    rot(
      g,
      [
        [0.4, 0.84],
        [0.42, 0.9],
        [0.32, 1.02],
        [0.2, 1.1],
        [0.2, 1.18],
        [0, 1.2]
      ],
      c,
      { seg: 12 }
    );
    pipe(
      g,
      arc(0, 1.14, 0.27, 0.1, PI - 0.1, 7).map(([a, b]) => [a, b, 0] as V3),
      0.04,
      c,
      { seg: 5 }
    );
  },
  // klas
  (g, c) => {
    const Z = '#e0ac42';
    g.push().s(0.9, 0.88, 0.9);
    pipe(
      g,
      [
        [-0.12, 0, 0],
        [-0.02, 0.4, 0],
        [0.08, 0.86, 0]
      ],
      [0.06, 0.05, 0.04],
      c,
      { seg: 5 }
    );
    for (let i = 0; i < 5; i++)
      for (const q of i < 4 ? [-1, 1, 0] : [0]) {
        const y = 0.46 + i * 0.185 + (q ? 0 : 0.07);
        g.push()
          .t(-0.01 + y * 0.12 + q * 0.13, y, q ? 0 : 0.1)
          .rz(-q * 0.5 - 0.12);
        blob(g, 0.1, 0.17, 0.1, dk(Z, 0.86 + 0.07 * i + (q ? 0 : 0.12)), { seg: 6, n: 4 });
        if (q || i == 4) nos(g, [0, 0.12, 0], [q * 0.02, 0.44, 0], 0.022, 0.022, Z, { cap: false });
        g.pop();
      }
    for (const q of [-1, 1])
      patch(g, 4, 1, (u, v) => [-0.05 + q * 0.6 * u, 0.1 + 0.72 * u - 0.55 * u * u + (v - 0.5) * 0.2 * sin(PI * lp(0.15, 1, u)), 0.03], '#8aa552', {
        flat: true
      });
    g.pop();
  },
  // atom
  (g, c) => {
    for (let k = 0; k < 3; k++) {
      g.push()
        .t(0, 0.76, 0)
        .rz((k * PI) / 3 + 0.25);
      pipe(
        g,
        Array.from({ length: 21 }, (_, i) => [cos((i / 20) * TAU) * 0.78, sin((i / 20) * TAU) * 0.27, 0.08 * sin((i / 20) * TAU + k)] as V3),
        0.036,
        c,
        { seg: 5 }
      );
      (g.push().t(cos(0.8 + k * 2) * 0.78, sin(0.8 + k * 2) * 0.27, 0.05), blob(g, 0.085, 0.085, 0.085, '#d8d2c0', { seg: 7, n: 4 }), g.pop());
      g.pop();
    }
    (g.push().t(0, 0.76, 0), blob(g, 0.19, 0.19, 0.19, '#c9502c', { seg: 9, n: 6 }), g.pop());
    nos(g, [0, 0, 0], [0, 0.3, 0], 0.1, 0.1, c);
  },
  // raketa
  (g, c) => {
    g.push().rz(-0.14);
    rot(
      g,
      [
        [0.12, 0.24],
        [0.2, 0.3],
        [0.24, 0.6],
        [0.21, 1.0],
        [0.1, 1.34],
        [0, 1.52]
      ],
      p => (p[1] > 1.08 ? C('#c23a24') : bar(c, p)),
      { seg: 10 }
    );
    for (let i = 0; i < 4; i++)
      (g.push().ry((i * PI) / 2),
        ext(
          g.push().t(0, 0, 0.02),
          [
            [0.18, 0.3],
            [0.5, 0.08],
            [0.46, 0.4],
            [0.21, 0.74]
          ],
          0.04,
          '#c23a24'
        ),
        g.pop(),
        g.pop());
    rot(
      g,
      [
        [0.1, 0.24],
        [0.17, 0.1],
        [0, -0.02]
      ],
      '#e0a03c',
      { seg: 7 }
    );
    (g.push().t(0, 0.82, 0.215).rx(-0.12), disc(g, 0.09, '#2f6a86', { seg: 8, e: -0.8 }), g.pop());
    g.pop();
  },
  // ozubené kolo
  (g, c) => {
    const L: V2[] = [];
    for (let i = 0; i < 12; i++)
      for (const [q, a] of [
        [0.58, -0.17],
        [0.74, -0.1],
        [0.74, 0.1],
        [0.58, 0.17]
      ])
        L.push([cos((i / 12) * TAU + a) * q, sin((i / 12) * TAU + a) * q]);
    g.push().t(0, 0.76, 0.1);
    ext(g, L, 0.2, c, c, { holes: [kruh2(0, 0, 0.4, 0.4, 12)] });
    g.t(0, 0, -0.1);
    for (let i = 0; i < 6; i++)
      nos(g, [cos(i * 1.047) * 0.08, sin(i * 1.047) * 0.08, 0], [cos(i * 1.047) * 0.44, sin(i * 1.047) * 0.44, 0], 0.1, 0.09, c, {
        cap: false,
        up: [0, 0, 1]
      });
    priruba(g, [0, 0, 0], [0, 0, 1], 0.14, 0.26, '#c9502c', 9);
    g.pop();
  },
  // letící jeřáb
  (g, c) => {
    nos(g, [0, 0, 0], [0.05, 0.6, 0], 0.07, 0.07, KOV);
    g.push().t(0, 0.62, 0).rz(0.12);
    pipe(
      g,
      [
        [-0.62, -0.12, 0],
        [-0.3, -0.03, 0],
        [0, 0.02, 0],
        [0.32, 0.03, 0],
        [0.62, 0.14, 0],
        [0.86, 0.2, 0]
      ],
      [0.015, 0.05, 0.13, 0.09, 0.04, 0.035],
      c,
      { seg: 7 }
    );
    t3(g, [0.84, 0.24, 0], [0.84, 0.16, 0], [1.08, 0.2, 0], '#4a3a24');
    for (const q of [-1, 1]) {
      const W: V3[] = [
        [0.2, 0.05, q * 0.08],
        [0.16, 0.42, q * 0.34],
        [-0.06, 0.86, q * 0.5],
        [-0.42, 0.72, q * 0.46],
        [-0.28, 0.34, q * 0.28],
        [-0.16, 0.03, q * 0.07]
      ];
      for (const [a, b, d, f] of [
        [0, 1, 4, 5],
        [1, 2, 3, 4]
      ])
        q4(g, W[a], W[b], W[d], W[f], bar(c, W[a]), dk(bar(c, W[b]), 1.1), dk(bar(c, W[d]), 0.9), dk(bar(c, W[f]), 0.75));
      for (let i = 0; i < 3; i++) t3(g, W[3], W[2], [-0.55 - i * 0.05, 0.98 - i * 0.12, q * (0.52 - i * 0.02)], '#4a4a44');
    }
    g.pop();
  }
];

/** Hranol mezi dvěma mnohoúhelníky v rovině XZ (dole P, nahoře Q; pořadí −X+Z → +X+Z → +X−Z), s víkem. */
function hranol(g: GB, P: V2[], Q: V2[], y0: number, y1: number, c: CF, o: { viko?: CF; e?: number; bez?: number[] } = {}) {
  const n = P.length;
  for (let i = 0; i < n; i++) {
    if (o.bez?.includes(i)) continue;
    const k = (i + 1) % n,
      a: V3 = [P[i][0], y0, P[i][1]],
      b: V3 = [P[k][0], y0, P[k][1]],
      d: V3 = [Q[k][0], y1, Q[k][1]],
      f: V3 = [Q[i][0], y1, Q[i][1]];
    q4(g, a, b, d, f, bar(c, a), bar(c, b), bar(c, d), bar(c, f), o.e ?? 0);
  }
  for (let i = 1; i < n - 1; i++) {
    const a: V3 = [Q[0][0], y1, Q[0][1]],
      b: V3 = [Q[i][0], y1, Q[i][1]],
      d: V3 = [Q[i + 1][0], y1, Q[i + 1][1]],
      k = o.viko ?? c;
    t3(g, a, b, d, bar(k, a), bar(k, b), bar(k, d), o.e ?? 0);
  }
}
const obd4 = (x0: number, x1: number, z: number): V2[] => [
  [x0, z],
  [x1, z],
  [x1, -z],
  [x0, -z]
];
/** Oblé tělo z vodorovných řezů [střed, poloměr x, poloměr z]. */
function telo(g: GB, R: [V3, number, number][], c: CF, seg = 9, e = 0) {
  patch(
    g,
    seg,
    R.length - 1,
    (u, v) => {
      const [P, a, b] = R[Math.round(v * (R.length - 1))],
        w = u * TAU;
      return [P[0] + sin(w) * a, P[1], P[2] + cos(w) * b];
    },
    c,
    { wrap: true, e }
  );
}
/** Pásový podvozek: smyčka pásu, kola, napínák; líc +Z, vnější bok v z=0. */
function pasovy(g: GB, L: number, H: number, w: number, kol: number, c: CF, s: number) {
  const R = H * 0.42,
    P: V2[] = [];
  for (let i = 0; i <= 5; i++) P.push([L / 2 - R + cos(-1.15 + i * 0.54) * R, H - R + sin(-1.15 + i * 0.54) * R]);
  for (let i = 0; i <= 5; i++) P.push([-L / 2 + R + cos(1.55 + i * 0.54) * R, H - R + sin(1.55 + i * 0.54) * R]);
  P.push([-L / 2 + R * 1.45, 0], [L / 2 - R * 1.45, 0]);
  const T = (p: V3) => dk('#57514a', 0.55 + 0.6 * nz(Math.floor(p[0] * 6) + s, Math.floor(p[1] * 6)));
  ext(g, P, w, () => C('#26231f'), T);
  // články pásu
  for (let i = 0; i < 10; i++)
    kv(
      g,
      lp(-L / 2 + R, L / 2 - R, (i + 0.5) / 10),
      H - 0.005 - 0.03 * sin((PI * (i + 0.5)) / 10),
      -w / 2,
      0.09,
      0.035,
      w + 0.03,
      dk('#6b645a', 0.8 + 0.3 * nz(i, s)),
      { plain: true }
    );
  for (let i = 0; i < 3; i++)
    for (const q of [-1, 1]) {
      const a = 0.2 + i * 0.5;
      g.push()
        .t(q * (L / 2 - R + sin(a) * (R + 0.015)), H - R + cos(a) * (R + 0.015), -w / 2)
        .rz(-q * a);
      kv(g, 0, -0.02, 0, 0.09, 0.035, w + 0.03, '#6b645a', { plain: true });
      g.pop();
    }
  const W = H * 0.4;
  for (let i = 0; i < kol; i++) {
    const x = lp(-L / 2 + R * 1.75, L / 2 - R * 1.75, i / (kol - 1));
    valec(g, [x, W + 0.03, -0.02], [x, W + 0.03, 0.05], W, c, 10);
    (g.push().t(x, W + 0.03, 0.056),
      disc(g, W * 0.74, p => dk(bar(c, p), 0.62), { seg: 8 }),
      disc(g.push().t(0, 0, 0.012), W * 0.3, c, { seg: 6 }),
      g.pop(),
      g.pop());
  }
  for (const q of [-1, 1]) valec(g, [q * (L / 2 - R), H - R, -0.06], [q * (L / 2 - R), H - R, 0.04], R * 0.74, c, 9);
}
/** Světlomet mířící na bod T. */
function reflektorek(g: GB, p: V3, T: V3, R: number, on: boolean) {
  const [c, e] = zar('#ffe2b0', 1),
    d = sub(T, p),
    v = Math.hypot(d[0], d[2]);
  g.push().t(p[0], p[1], p[2]).ry(Math.atan2(d[0], d[2])).rx(-Math.atan2(d[1], v));
  pipe(
    g,
    [
      [0, 0, -R * 0.9],
      [0, 0, R * 0.8]
    ],
    [R * 0.5, R],
    '#4a4640',
    { seg: 8 }
  );
  disc(g.push().t(0, 0, R * 0.7), R * 0.9, on ? c : '#6d7a7c', { seg: 8, e: on ? e : -0.8 });
  g.pop();
  g.pop();
}
/** Upražená židle ze sálu, čelem k +Z. */
function zidle(g: GB, r: Rng, c: Cl) {
  const D = drev(c, r.f(0, 40), 0.6);
  kv(g, 0, 0.42, 0, 0.42, 0.04, 0.4, D, { plain: true });
  for (const x of [-0.18, 0.18]) {
    nos(g, [x, 0, 0.17], [x, 0.42, 0.16], 0.035, 0.035, D, { cap: false });
    nos(g, [x, 0, -0.2], [x, 0.44, -0.17], 0.035, 0.035, D, { cap: false });
    nos(g, [x, 0.44, -0.17], [x, 0.88, -0.23], 0.035, 0.035, D, { cap: false });
  }
  for (const y of [0.62, 0.8]) nos(g, [-0.2, y, -0.2], [0.2, y, -0.2], 0.02, 0.1, D, { cap: false, up: [0, 1, 0] });
}
/** Obrys v rovině XY vyplněný vějířem z prvního bodu. */
function silueta(g: GB, P: V2[], z: number, c: Cl, e = 0) {
  for (let i = 1; i < P.length - 1; i++)
    t3(g, [P[0][0], P[0][1], z], [P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z], c, undefined, undefined, e, 0);
}

/** Šachová figura: 0 pěšec, 1 věž, 2 jezdec, 3 střelec, 4 dáma, 5 král; v = výška. */
function figura(g: GB, k: number, v: number, c: Cl) {
  const R = v * 0.27,
    P: [number, number][] = [
      [
        [R, 0],
        [R * 0.95, v * 0.12],
        [R * 0.42, v * 0.26],
        [R * 0.36, v * 0.52],
        [R * 0.62, v * 0.7],
        [R * 0.5, v * 0.92],
        [0, v]
      ],
      [
        [R, 0],
        [R * 0.95, v * 0.14],
        [R * 0.58, v * 0.28],
        [R * 0.55, v * 0.7],
        [R * 0.85, v * 0.78],
        [R * 0.85, v],
        [0, v]
      ],
      [
        [R, 0],
        [R * 0.95, v * 0.14],
        [R * 0.5, v * 0.3],
        [R * 0.45, v * 0.45],
        [0, v * 0.5]
      ],
      [
        [R, 0],
        [R * 0.95, v * 0.12],
        [R * 0.4, v * 0.28],
        [R * 0.34, v * 0.6],
        [R * 0.6, v * 0.74],
        [R * 0.2, v * 0.95],
        [0, v]
      ],
      [
        [R, 0],
        [R * 0.98, v * 0.12],
        [R * 0.44, v * 0.26],
        [R * 0.4, v * 0.66],
        [R * 0.8, v * 0.88],
        [R * 0.3, v * 0.92],
        [0, v]
      ],
      [
        [R, 0],
        [R * 0.98, v * 0.12],
        [R * 0.46, v * 0.26],
        [R * 0.42, v * 0.64],
        [R * 0.72, v * 0.82],
        [R * 0.3, v * 0.86],
        [0, v * 0.88]
      ]
    ][k] as [number, number][];
  rot(g, P, c, { seg: 6, e: -0.2 });
  if (k == 2)
    (nos(g, [0, v * 0.4, 0], [v * 0.06, v * 0.86, 0], v * 0.2, v * 0.24, c, { up: [1, 0, 0] }),
      nos(g, [v * 0.02, v * 0.86, 0], [v * 0.3, v * 0.66, 0], v * 0.17, v * 0.17, c));
  if (k == 5)
    (kv(g, 0, v * 0.84, 0, v * 0.07, v * 0.2, v * 0.07, c, { plain: true }), kv(g, 0, v * 0.92, 0, v * 0.17, v * 0.06, v * 0.07, c, { plain: true }));
}
/** Jasné věci bez sněhu: normály bodů od indexu od se natočí ke slunci (papírové květy, solný kužel). */
function svetly(g: GB, od: number) {
  for (let i = od; i < g.nor.length; i += 3) ((g.nor[i] = -0.3), (g.nor[i + 1] = 0.42), (g.nor[i + 2] = 0.86));
}
/** Papírová květina. */
function kvet(g: GB, p: V3, R: number, c: Cl, st: Cl = '#d9b04a') {
  g.push().t(p[0], p[1], p[2]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU,
      b = a + 0.62;
    q4(
      g,
      [0, 0, 0],
      [cos(b) * R * 0.8, R * 0.3, sin(b) * R * 0.8],
      [cos((a + b) / 2) * R * 1.15, R * 0.38, sin((a + b) / 2) * R * 1.15],
      [cos(a) * R * 0.8, R * 0.3, sin(a) * R * 0.8],
      c,
      dk(c, 1.1),
      dk(c, 1.2),
      dk(c, 1.05)
    );
  }
  kv(g, 0, R * 0.12, 0, R * 0.4, R * 0.2, R * 0.4, st, { plain: true });
  g.pop();
}
/** Telefonní automat na zadní stěně budky (líc +Z), visi = sluchátko visí na šňůře. */
function automat(g: GB, visi: boolean, s: number) {
  const CE = worn('#23262a', 0.2, { s, rust: '#5a5048' });
  kv(g, 0, 1.02, 0.09, 0.34, 0.5, 0.17, CE, { b: 0.02 });
  (g.push().t(0.03, 1.3, 0.18), disc(g, 0.095, '#c9c7ba', { seg: 12, e: -0.5 }), disc(g.push().t(0, 0, 0.006), 0.04, '#23262a', { seg: 8 }), g.pop());
  for (let i = 0; i < 8; i++)
    (g.push().t(cos(i * 0.72 - 0.5) * 0.068, sin(i * 0.72 - 0.5) * 0.068, 0.004), disc(g, 0.014, '#23262a', { seg: 5 }), g.pop());
  g.pop();
  kv(g, -0.02, 1.44, 0.185, 0.1, 0.022, 0.02, '#c9c7ba', { plain: true });
  kv(g, 0.06, 1.07, 0.185, 0.12, 0.07, 0.02, '#8d9088', { plain: true });
  nos(g, [-0.2, 1.38, 0.1], [-0.2, 1.38, 0.2], 0.03, 0.05, '#8d9088');
  // sluchátko
  const S = (x: number, y: number, z: number, a: number) => {
    g.push().t(x, y, z).rz(a);
    nos(g, [0, -0.11, 0.02], [0, 0.11, 0.02], 0.045, 0.045, '#1b1d20', { e: -0.4 });
    for (const q of [-1, 1]) valec(g, [0, q * 0.11, -0.01], [0, q * 0.11, 0.045], 0.044, '#1b1d20', 7);
    g.pop();
  };
  if (visi)
    (pipe(
      g,
      [
        [-0.12, 1.04, 0.16],
        [-0.17, 0.86, 0.22],
        [-0.2, 0.68, 0.24],
        [-0.19, 0.6, 0.24]
      ],
      0.011,
      '#8d9088',
      { seg: 4 }
    ),
      S(-0.19, 0.47, 0.24, 0.25));
  else
    (pipe(
      g,
      [
        [-0.12, 1.04, 0.16],
        [-0.2, 0.92, 0.22],
        [-0.24, 1.1, 0.24],
        [-0.21, 1.26, 0.23]
      ],
      0.011,
      '#8d9088',
      { seg: 4 }
    ),
      S(-0.21, 1.38, 0.21, 0.06));
}

/** Izolátor z porcelánových talířů od a k b. */
function izolator(g: GB, a: V3, b: V3, R: number, n: number, c: Cl = '#a8604a', seg = 7) {
  const P: V3[] = [],
    Q: number[] = [];
  for (let i = 0; i <= n * 2; i++)
    (P.push([lp(a[0], b[0], i / (n * 2)), lp(a[1], b[1], i / (n * 2)), lp(a[2], b[2], i / (n * 2))]), Q.push(i % 2 ? R : R * 0.42));
  pipe(g, P, Q, c, { seg, e: -0.6 });
}
/** Žlutý trojúhelník s bleskem, líc +Z. */
function blesk(g: GB, k: number) {
  t3(g, [-0.24 * k, 0, 0], [0.24 * k, 0, 0], [0, 0.42 * k, 0], '#1c1815');
  t3(g, [-0.2 * k, 0.024 * k, 0.004], [0.2 * k, 0.024 * k, 0.004], [0, 0.375 * k, 0.004], '#e8b52c');
  for (const T of [
    [
      [0.035, 0.29],
      [-0.06, 0.16],
      [0.0, 0.165]
    ],
    [
      [0.0, 0.165],
      [-0.02, 0.15],
      [0.06, 0.17]
    ],
    [
      [0.06, 0.17],
      [-0.01, 0.15],
      [-0.025, 0.045]
    ]
  ] as V2[][])
    t3(g, [T[0][0] * k, T[0][1] * k, 0.008], [T[1][0] * k, T[1][1] * k, 0.008], [T[2][0] * k, T[2][1] * k, 0.008], '#1c1815');
}
/** Elektrický oblouk: klikatá svítící čára. */
function jiskra(g: GB, r: Rng, a: V3, b: V3, w: number) {
  const [c, e] = zar('#8fd0ff', 1.5),
    P: V3[] = Array.from({ length: 7 }, (_, i) => {
      const t = i / 6,
        k = Math.sin(PI * t) * 0.09;
      return [lp(a[0], b[0], t) + r.f(-k, k), lp(a[1], b[1], t) + r.f(-k, k) + 0.5 * k, lp(a[2], b[2], t) + r.f(-k, k)];
    });
  pipe(g, P, w, c, { seg: 3, e });
}
/** Traktorové kolo s disky na obou stranách; osa Z, střed v počátku. */
function pneu(g: GB, R: number, w: number, c: Cl, seg = 12) {
  const n = seg;
  patch(
    g,
    n,
    4,
    (u, v) => {
      const a = u * TAU,
        q = [R * 0.62, R * 0.95, R, R * 0.95, R * 0.62][Math.round(v * 4)],
        z = [-w / 2, -w / 2, 0, w / 2, w / 2][Math.round(v * 4)];
      return [sin(a) * q, cos(a) * q, z];
    },
    p => dk('#35312d', 0.7 + 0.5 * nz(p[0] * 9, p[1] * 9)),
    { wrap: true, flat: true }
  );
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    for (const q of [-1, 1])
      nos(
        g,
        [sin(a) * R, cos(a) * R, 0],
        [sin(a + q * 0.16) * R * 0.99, cos(a + q * 0.16) * R * 0.99, (q * w) / 2.1],
        0.05 * R * 1.6,
        0.05,
        '#2a2623',
        { cap: false, up: [sin(a), cos(a), 0] }
      );
  }
  for (const q of [1, -1]) {
    g.push();
    if (q < 0) g.ry(PI);
    g.t(0, 0, w / 2 - 0.05);
    disc(g, R * 0.64, c, { seg: 10, mid: dk(c, 0.55) });
    disc(g.push().t(0, 0, 0.03), R * 0.24, dk(c, 0.8), { seg: 7 });
    g.pop();
    g.pop();
  }
}
/** Zemina kolem patky. */
function nasyp(g: GB, R: number, h: number, s: number) {
  const Z = travni();
  mound(g, R, R, h, p => mx(dk('#6b5a46', 0.75 + 0.4 * nz(p[0] * 5 + s, p[2] * 5)), Z, sst(0.4, 0.65, nz2(p[0] * 2 + s, p[2] * 2))), {
    seg: 14,
    n: 4,
    s,
    amp: 0.12
  });
}

/** Žok bavlny: pytlovina stažená provazy, x podél délky L; povolený šev ukáže bílou. */
function zok(
  g: GB,
  r: Rng,
  x: number,
  y: number,
  z: number,
  ry: number,
  L: number,
  R: number,
  H: number,
  s: number,
  o: { otev?: boolean; c?: Cl } = {}
) {
  const c = o.c ?? '#b0946a',
    n = 8,
    m = 9,
    BA = '#efeadc',
    f = (u: number, v: number, k = 1): V3 => {
      const a = v * TAU,
        q = Math.abs(cos(a)) ** 0.62 * Math.sign(cos(a)),
        w = Math.abs(sin(a)) ** 0.62 * Math.sign(sin(a)),
        t = u * 2 - 1,
        ko = Math.pow(Math.max(0, 1 - Math.abs(t) ** 7), 0.4),
        pas = 1 - 0.075 * Math.exp(-(((Math.abs(t) - 0.42) * 9) ** 2)),
        b = 1 + 0.1 * (nz(u * 5 + s, cos(a) * 1.5, sin(a) * 1.5) - 0.5);
      return [t * L * 0.5 * (1 + 0.03 * nz(v * 5, s)), H * 0.5 + w * H * 0.5 * ko * pas * b * k, -q * R * ko * pas * b * k];
    };
  g.push().t(x, y, z).ry(ry);
  patch(
    g,
    n,
    m,
    (u, v) => f(u, v),
    (p, u, v) => {
      const sv = o.otev && Math.abs(v - 0.27) < 0.09 && u > 0.2 && u < 0.85;
      return sv
        ? dk(BA, 0.95 + 0.1 * nz(p[0] * 9, p[2] * 9))
        : dk(c, (0.66 + 0.5 * nz(p[0] * 4 + s, p[1] * 5, p[2] * 4)) * (0.82 + 0.25 * sst(0, H * 0.4, p[1])));
    },
    {}
  );
  for (const u of [0.29, 0.71])
    pipe(
      g,
      Array.from({ length: 8 }, (_, i) => f(u, i / 7, 1.03)),
      0.02,
      '#6b5436',
      { seg: 3 }
    );
  if (o.otev)
    for (let i = 0; i < 7; i++) {
      const u = 0.24 + i * 0.09,
        p = f(u, 0.27 + 0.05 * (i % 2 ? 1 : -1), 0.98);
      g.push().t(p[0], p[1], p[2]);
      blob(g, r.f(0.1, 0.16), r.f(0.08, 0.13), r.f(0.1, 0.15), q => dk(BA, 0.86 + 0.2 * nz(q[0] * 20, q[1] * 20, q[2] * 20)), {
        seg: 6,
        n: 3,
        amp: 0.3,
        s: s + i
      } as any);
      g.pop();
    }
  g.pop();
}
/** Chomáče bavlny na zemi. */
function chomace(g: GB, r: Rng, n: number, X: number, Z: number) {
  for (let i = 0; i < n; i++) {
    g.push().t(r.f(-X, X), 0.03, r.f(-Z, Z));
    blob(g, r.f(0.05, 0.1), r.f(0.04, 0.07), r.f(0.05, 0.1), dk('#efeadc', r.f(0.85, 1.05)), { seg: 5, n: 3, amp: 0.3, s: i } as any);
    g.pop();
  }
}
/** Kulomet na trojnožce, ústí k +Z. */
function kulomet(g: GB, s: number) {
  const O = worn('#3a3d3c', 0.18, { s }),
    Z = '#4d5640';
  for (const [x, z] of [
    [-0.3, 0.32],
    [0.3, 0.32],
    [0, -0.55]
  ] as V2[])
    nos(g, [0, 0, 0], [x, -0.5, z], 0.045, 0.045, Z, { cap: false });
  kv(g, 0, -0.04, 0, 0.12, 0.12, 0.16, Z, { plain: true });
  g.push().t(0, 0.16, 0).rx(-0.04);
  kv(g, 0, -0.08, -0.12, 0.13, 0.17, 0.62, O, { b: 0.015 });
  pipe(
    g,
    [
      [0, 0, 0.18],
      [0, 0, 0.5],
      [0, 0, 0.52],
      [0, 0, 1.02],
      [0, 0, 1.02],
      [0, 0, 1.16]
    ],
    [0.052, 0.052, 0.026, 0.024, 0.045, 0.045],
    O,
    { seg: 7, cap: true }
  );
  for (let i = 0; i < 5; i++)
    (rot(
      g
        .push()
        .t(0, 0, 0.22 + i * 0.06)
        .rx(PI / 2),
      [
        [0.05, -0.012],
        [0.07, 0],
        [0.05, 0.012]
      ],
      O,
      { seg: 7 }
    ),
      g.pop());
  for (const q of [-0.05, 0.05]) nos(g, [q, 0.02, -0.43], [q, -0.1, -0.52], 0.03, 0.04, '#6b4a30');
  nos(g, [0, 0.09, -0.3], [0, 0.16, -0.3], 0.02, 0.02, O);
  nos(g, [0, 0.02, 1.0], [0, 0.09, 1.0], 0.014, 0.02, O);
  // schránka a pás nábojů
  g.pop();
  kv(g, 0.22, -0.06, -0.06, 0.24, 0.2, 0.32, '#56613f', { b: 0.015 });
  for (let i = 0; i < 6; i++)
    nos(g, [0.17 - i * 0.02, 0.17 + 0.03 * sin(i), -0.12], [0.17 - i * 0.02, 0.17 + 0.03 * sin(i), 0.02], 0.016, 0.016, '#c9a03c', { cap: false });
}
/** Šikmé pruhy v obdélníku x0..x1, y0..y1 na rovině z (ořezané), krok = rozteč. */
function pruhy(g: GB, x0: number, x1: number, y0: number, y1: number, krok: number, c: CF, z: number) {
  for (let k = Math.floor((x0 + y0) / krok) - 1; k * krok < x1 + y1; k++) {
    let P: V2[] = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1]
    ];
    for (const [m, q] of [
      [k * krok, 1],
      [k * krok + krok / 2, -1]
    ] as V2[]) {
      const D = (p: V2) => (p[0] + p[1] - m) * q,
        N: V2[] = [];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length],
          u = D(a),
          v = D(b);
        if (u >= 0) N.push(a);
        if (u >= 0 !== v >= 0) N.push([lp(a[0], b[0], u / (u - v)), lp(a[1], b[1], u / (u - v))]);
      });
      P = N;
    }
    for (let i = 1; i < P.length - 1; i++) {
      const T = [P[0], P[i], P[i + 1]].map(p => [p[0], p[1], z] as V3);
      t3(g, T[0], T[1], T[2], bar(c, T[0]), bar(c, T[1]), bar(c, T[2]));
    }
  }
}
/** Zvířecí lebka s rohy, líc +Z; k = šířka lebky. */
function lebka(g: GB, k: number, roh = true) {
  const K = (p: V3) => dk('#ddd3b8', 0.78 + 0.35 * nz(p[0] * 12, p[1] * 12, p[2] * 12));
  telo(
    g,
    [
      [[0, -0.62 * k, 0.16 * k], 0.12 * k, 0.08 * k],
      [[0, -0.5 * k, 0.16 * k], 0.19 * k, 0.12 * k],
      [[0, -0.2 * k, 0.1 * k], 0.22 * k, 0.17 * k],
      [[0, 0.08 * k, 0.02 * k], 0.38 * k, 0.2 * k],
      [[0, 0.32 * k, -0.02 * k], 0.36 * k, 0.17 * k],
      [[0, 0.42 * k, -0.04 * k], 0.12 * k, 0.08 * k]
    ],
    K,
    8
  );
  for (const q of [-1, 1]) {
    (g
      .push()
      .t(q * 0.23 * k, 0.08 * k, 0.19 * k)
      .ry(q * 0.5),
      disc(g, 0.095 * k, '#1c1512', { seg: 7 }),
      g.pop());
    (g.push().t(q * 0.055 * k, -0.42 * k, 0.285 * k), disc(g, 0.035 * k, '#1c1512', { seg: 5, ry: 0.06 * k }), g.pop());
    if (roh)
      pipe(
        g,
        [
          [q * 0.3 * k, 0.28 * k, 0],
          [q * 0.68 * k, 0.36 * k, 0.03 * k],
          [q * 1.0 * k, 0.56 * k, 0.1 * k],
          [q * 1.08 * k, 0.86 * k, 0.12 * k],
          [q * 0.94 * k, 1.1 * k, 0.08 * k]
        ],
        [0.1 * k, 0.095 * k, 0.075 * k, 0.045 * k, 0.008 * k],
        p => mx('#5a4a38', '#c9b58a', sst(0.4 * k, 1 * k, p[1])),
        { seg: 6 }
      );
  }
}
/** Cár látky visící z bodů a–b dolů o délku h. */
function hadr(g: GB, a: V3, b: V3, h: number, c: Cl, s: number, n = 4) {
  const nu = 3;
  patch(
    g,
    nu,
    n,
    (u, v) => {
      const k = 1 - v,
        w = 1 - 0.35 * k * nz(u * 3 + s, 2);
      return [
        lp(a[0], b[0], 0.5 + (u - 0.5) * w) + 0.05 * sin(k * 5 + s),
        lp(a[1], b[1], u) - h * k * (0.7 + 0.45 * nz(u * 7 + s, 5)),
        lp(a[2], b[2], u) + 0.09 * sin(k * 4 + s + u * 5) * k + 0.05 * k
      ];
    },
    (p, u, v) => dk(c, 0.7 + 0.5 * nz(u * 4 + s, v * 4)),
    { hole: (i, k) => k < 1 && nz(i * 2.3 + s, k * 3.1) < 0.35 }
  );
}

/** Osobní vůz na přání: hráčovy vagony mají svoje barvy, okna i nápis. */
export interface VuzO {
  L: number;
  ba: string;
  pruh: string;
  okna: number[];
  txt: string;
}
// ——— vlaky: stojí na kolejích podél X (kolejnice z = ±0,76, temeno y = 0,28), délka i se spřáhly ———
/** Vlastní kus koleje pod vozem: na hotové trati zmizí v jejích kolejnicích a pražcích. */
function trat(g: GB, r: Rng, L: number, o: object) {
  // vůz, který po trati jede, si svoje koleje s sebou nevozí
  if ('bezKoleji' in o) return;
  for (const z of [-0.76, 0.76]) nos(g, [-L / 2, 0.2, z], [L / 2, 0.2, z], 0.065, 0.145, '#8a6a55', { n: 4, e: -0.3 });
  const n = Math.round(L / 0.74);
  for (let i = 0; i < n; i++)
    kv(g, lp(-L / 2 + 0.3, L / 2 - 0.3, i / (n - 1)), 0, 0, 0.24, 0.1, 2.16, dk('#4a3a2c', r.f(0.75, 1.15)), { plain: true });
}
/** Podvozek na x: nápravy na N, kola R, rám, ložiskové skříně a pružiny. */
function podvozek(g: GB, x: number, N: number[], R: number, c: CF, s: number) {
  const y = 0.28 + R,
    a = N[0] - R - 0.12,
    b = N[N.length - 1] + R + 0.12;
  for (const q of N) {
    nos(g, [x + q, y, -0.68], [x + q, y, 0.68], 0.13, 0.13, TM, { cap: false });
    for (const d of [-1, 1]) {
      g.push().t(x + q, y, 0);
      g.kolo(R, () => {
        valec(g, [0, 0, d * 0.69], [0, 0, d * 0.82], R, '#b5b0a4', 13);
        g.t(0, 0, d * 0.824);
        if (d < 0) g.ry(PI);
        disc(g, R * 0.86, p => dk('#7a6350', 0.7 + 0.5 * nz(p[0] * 7 + s, p[1] * 7)), { seg: 11 });
        // otvory v kotouči: podle nich je vidět, že se kolo točí
        for (let i = 0; i < 4; i++)
          g.at(Math.cos(i * 1.571 + 0.6) * R * 0.58, Math.sin(i * 1.571 + 0.6) * R * 0.58, 0.006, g => disc(g, R * 0.15, '#14110f', { seg: 7 }));
      });
      g.pop();
      kv(g, x + q, y - 0.15, d * 0.97, 0.27, 0.32, 0.2, c, { b: 0.025 });
      g.push().t(x + q, y, d * 1.075);
      if (d < 0) g.ry(PI);
      disc(g, 0.1, '#8d8a82', { seg: 7, e: -0.4 });
      g.pop();
    }
  }
  for (const d of [-1, 1]) {
    nos(g, [x + a, y + 0.24, d * 0.98], [x + b, y + 0.24, d * 0.98], 0.13, 0.17, c, { n: 2 });
    for (let i = 0; i < N.length - 1; i++) {
      const m = x + (N[i] + N[i + 1]) / 2;
      kv(g, m, y - 0.22, d * 0.97, 0.5, 0.12, 0.17, c, { b: 0.02 });
      for (const k of [-0.13, 0.13])
        pipe(
          g,
          [
            [m + k, y - 0.1, d * 0.98],
            [m + k, y - 0.02, d * 0.98],
            [m + k, y + 0.07, d * 0.98],
            [m + k, y + 0.16, d * 0.98]
          ],
          [0.085, 0.07, 0.085, 0.07],
          '#6b5a48',
          { seg: 6 }
        );
    }
  }
  nos(g, [x, y + 0.1, -0.95], [x, y + 0.1, 0.95], 0.34, 0.26, TM, { cap: false });
}
/** Samočinné spřáhlo na čele x (d = směr) s brzdovou hadicí. */
function sprahlo(g: GB, x: number, d: number) {
  nos(g, [x - d * 0.42, 1.08, 0], [x + d * 0.1, 1.08, 0], 0.18, 0.2, '#4a443c', { cap: false });
  hranol(
    g,
    obd4(Math.min(x + d * 0.06, x + d * 0.34), Math.max(x + d * 0.06, x + d * 0.34), 0.2),
    obd4(Math.min(x + d * 0.06, x + d * 0.3), Math.max(x + d * 0.06, x + d * 0.3), 0.17),
    0.9,
    1.28,
    '#5a5248'
  );
  kv(g, x + d * 0.4, 0.95, -0.12, 0.12, 0.26, 0.14, '#5a5248', { plain: true });
  pipe(
    g,
    [
      [x - d * 0.12, 1.1, 0.5],
      [x + d * 0.16, 0.98, 0.52],
      [x + d * 0.2, 0.72, 0.46],
      [x + d * 0.08, 0.6, 0.38]
    ],
    0.035,
    TM,
    { seg: 4 }
  );
}
/** Prkna po řadách: každé pole jedna barva, dole tmavší hrana. */
function prkenna(g: GB, X: number[], Y: number[], c: (i: number, j: number) => Cl | null, z = 0) {
  for (let j = 0; j < Y.length - 1; j++)
    for (let i = 0; i < X.length - 1; i++) {
      const q = c(i, j);
      if (q === null) continue;
      const d = dk(q, 0.7);
      q4(g, [X[i], Y[j], z], [X[i + 1], Y[j], z], [X[i + 1], Y[j + 1] - 0.012, z], [X[i], Y[j + 1] - 0.012, z], d, d, q, q);
    }
}
/** Klenutá střecha podél X: polovina šířky w, od y0 k y1. */
function strechaVozu(g: GB, L: number, w: number, y0: number, y1: number, n: number, m: number, c: CF) {
  const P = (u: number): V2 => {
    const t = 1 - 2 * u;
    return [w * t, y0 + (y1 - y0) * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.3), 0.72)];
  };
  patch(
    g,
    n,
    m,
    (u, v) => {
      const [z, y] = P(u);
      return [lp(L / 2, -L / 2, v), y, z];
    },
    c
  );
  for (const d of [-1, 1]) {
    // čela pod střechou
    for (let i = 0; i < n; i++) {
      const a = P(i / n),
        b = P((i + 1) / n);
      const k = dk(bar(c, [d * L * 0.5, y0, a[0]]), 0.82);
      if (d > 0) t3(g, [L / 2, y0, 0], [L / 2, a[1], a[0]], [L / 2, b[1], b[0]], k);
      else t3(g, [-L / 2, y0, 0], [-L / 2, b[1], b[0]], [-L / 2, a[1], a[0]], k);
    }
  }
  return P;
}
const rada = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lp(a, b, i / n));

// ═════════════ seznam ═════════════
export const DEF_VENKU = slovnik({
  // zahrady a vesnice
  zelnik: { w: 4, d: 2, h: 0.5, solid: false, cs: 'Zelný záhon' },
  kolna: { w: 3, d: 3, h: 2.6, solid: true, box: 'sklep', cs: 'Kolna' },
  sklenik: { w: 5, d: 3, h: 2.2, solid: true, cs: 'Skleník' },
  plot_latkovy: { w: 3, d: 1, h: 1.1, solid: true, cs: 'Laťkový plot' },
  plot_proutek: { w: 3, d: 1, h: 1.2, solid: true, cs: 'Proutěný plot' },
  zed_hlina: { w: 3, d: 1, h: 1.6, solid: true, cs: 'Hliněná zeď' },
  drevnik: { w: 3, d: 1, h: 1.6, solid: true, cs: 'Dřevník' },
  kadibudka: { w: 1, d: 1, h: 2.2, solid: true, cs: 'Kadibudka' },
  psi_bouda: { w: 2, d: 1, h: 1.1, solid: true, cs: 'Psí bouda' },
  kurnik: { w: 3, d: 2, h: 1.7, solid: true, cs: 'Kurník' },
  vcelin: { w: 3, d: 1, h: 1.2, solid: true, cs: 'Včelí úly' },
  ruina_domu: { w: 8, d: 6, h: 5, solid: true, box: 'spaleniste', cs: 'Vyhořelý dům' },
  // stromy a pole
  jablon: { w: 1, d: 1, h: 3.2, solid: true, cs: 'Jabloň' },
  borovice: { w: 1, d: 1, h: 9, solid: true, cs: 'Borovice' },
  cypris: { w: 1, d: 1, h: 7, solid: true, cs: 'Cypřiš' },
  palma_venku: { w: 1, d: 1, h: 5, solid: true, cs: 'Palma' },
  moruse: { w: 1, d: 1, h: 4, solid: true, cs: 'Moruše' },
  vrba: { w: 1, d: 1, h: 5, solid: true, cs: 'Vrba' },
  kukurice: { w: 4, d: 2, h: 2, solid: false, cs: 'Kukuřice' },
  slunecnice: { w: 4, d: 2, h: 1.8, solid: false, cs: 'Slunečnice' },
  vinice: { w: 4, d: 1, h: 1.6, solid: true, cs: 'Vinice' },
  bavlnik: { w: 4, d: 2, h: 0.9, solid: false, cs: 'Bavlníkové pole' },
  cajovnik: { w: 4, d: 2, h: 0.9, solid: true, cs: 'Čajovník' },
  rakosi: { w: 2, d: 2, h: 1.8, solid: false, cs: 'Rákosí' },
  skala: { w: 4, d: 3, h: 2.6, solid: true, cs: 'Skála' },
  kamen_velky: { w: 2, d: 2, h: 1.4, solid: true, cs: 'Velký kámen' },
  // sídliště a náměstí
  jerab_vez: { w: 5, d: 5, h: 26, solid: true, cs: 'Věžový jeřáb' },
  staveniste: { w: 8, d: 6, h: 6, solid: true, box: 'stavba', cs: 'Staveniště' },
  panely_hromada: { w: 4, d: 2, h: 1.6, solid: true, cs: 'Složené panely' },
  tabule_cti: { w: 4, d: 1, h: 2.4, solid: true, cs: 'Tabule cti' },
  plakatovaci_sloup: { w: 1, d: 1, h: 2.8, solid: true, cs: 'Plakátovací sloup' },
  automat_voda: { w: 2, d: 1, h: 1.9, solid: true, cs: 'Automat sodovky' },
  rozhlas: { w: 1, d: 1, h: 5, solid: true, cs: 'Pouliční rozhlas' },
  vlajky: { w: 3, d: 1, h: 6, solid: true, cs: 'Potrhané vlajky' },
  mozaika_zed: { w: 8, d: 1, h: 4.2, solid: true, cs: 'Mozaika' },
  stela_mesto: { w: 6, d: 2, h: 4.6, solid: true, cs: 'Městská stéla' },
  pomnik_raketa: { w: 4, d: 4, h: 11, solid: true, cs: 'Pomník rakety' },
  pomnik_tank: { w: 6, d: 4, h: 4, solid: true, cs: 'Pomník tanku' },
  pomnik_delnik: { w: 3, d: 3, h: 7, solid: true, cs: 'Pomník kováře' },
  jeviste: { w: 10, d: 6, h: 5, solid: true, cs: 'Letní jeviště' },
  letni_kino: { w: 9, d: 2, h: 6, solid: true, cs: 'Letní kino' },
  sachy: { w: 2, d: 2, h: 0.9, solid: true, cs: 'Šachový stolek' },
  stul_pingpong: { w: 3, d: 2, h: 0.9, solid: true, cs: 'Pingpongový stůl' },
  telefon_boudy: { w: 2, d: 1, h: 2.3, solid: true, cs: 'Telefonní budky' },
  hrob: { w: 1, d: 2, h: 1.3, solid: true, box: 'hrob', cs: 'Hrob' },
  // technika a průmysl
  trafostanice: { w: 3, d: 3, h: 3.4, solid: true, box: 'trafo', cs: 'Trafostanice' },
  stozar_vn: { w: 3, d: 3, h: 16, solid: true, cs: 'Stožár vedení' },
  radar: { w: 5, d: 5, h: 7, solid: true, cs: 'Pojízdný radar' },
  vodojem: { w: 4, d: 4, h: 13, solid: true, cs: 'Vodojem' },
  lokomotiva: { w: 14, d: 3, h: 4.4, solid: true, box: 'stroj', cs: 'Lokomotiva' },
  vagon_nakladni: { w: 12, d: 3, h: 4, solid: true, box: 'naklad', cs: 'Nákladní vagon' },
  vagon_osobni: { w: 16, d: 3, h: 4, solid: true, box: 'kufr', cs: 'Osobní vagon' },
  vlecka: { w: 4, d: 3, h: 0.1, solid: false, cs: 'Zarostlá vlečka' },
  zarazedlo: { w: 2, d: 3, h: 1.5, solid: true, cs: 'Zarážedlo' },
  vagon_cisterna: { w: 11, d: 3, h: 4, solid: true, cs: 'Cisternový vagon' },
  kombajn: { w: 6, d: 4, h: 3.6, solid: true, box: 'kombajn', cs: 'Kombajn' },
  sul_hromada: { w: 3, d: 3, h: 1.9, solid: true, cs: 'Hromada soli' },
  pytle_bavlny: { w: 3, d: 2, h: 1.8, solid: true, box: 'bavlna', cs: 'Pytle bavlny' },
  sudy_voda: { w: 2, d: 1, h: 1.1, solid: true, cs: 'Sudy vody' },
  boudicka_straz: { w: 2, d: 2, h: 2.6, solid: true, box: 'straz', cs: 'Strážní budka' },
  hnizdo: { w: 3, d: 2, h: 1.3, solid: true, box: 'zbrane', cs: 'Kulometné hnízdo' },
  stan_voj: { w: 5, d: 4, h: 2.9, solid: true, box: 'vojsko', cs: 'Vojenský stan' },
  klec_ven: { w: 3, d: 3, h: 2.4, solid: true, cs: 'Klec' },
  sibenice_vlajka: { w: 1, d: 1, h: 6, solid: true, cs: 'Znamení lupičů' }
});
export type VecVenku = keyof typeof DEF_VENKU;

/** Světla venkovních věcí (stejný tvar jako LIGHTS v props.ts), svítí při on. */
export const SVETLA_VENKU: Partial<Record<VecVenku, Svetlo & { x?: number }>> = {
  sklenik: { color: 0xffb866, int: 3, dist: 7, y: 1.1, z: 2 },
  kolna: { color: 0xffb35a, int: 2.8, dist: 6, y: 1.8, z: 1.35, x: 0.2 },
  kurnik: { color: 0xffa94d, int: 2, dist: 5, y: 1.15, z: 0.95, x: -0.9 },
  jerab_vez: { color: 0xffc27a, int: 7, dist: 12, y: 1.9, z: 2.7, x: 1.3 },
  staveniste: { color: 0xffc27a, int: 6.5, dist: 10, y: 1.9, z: 2.1, x: -1.2 },
  tabule_cti: { color: 0xffd9a0, int: 3, dist: 7, y: 1.9, z: 0.95 },
  plakatovaci_sloup: { color: 0xffd9a0, int: 2.7, dist: 7, y: 2.15, z: 0.9 },
  automat_voda: { color: 0xffd9a0, int: 2, dist: 5.5, y: 1.45, z: 0.95 },
  mozaika_zed: { color: 0xffd9a0, int: 7, dist: 11, y: 1.6, z: 2.2 },
  stela_mesto: { color: 0xffd9a0, int: 5, dist: 10, y: 1.1, z: 1.9 },
  pomnik_raketa: { color: 0xffe0b0, int: 8.5, dist: 13, y: 1.7, z: 2.3 },
  pomnik_tank: { color: 0xffe0b0, int: 7, dist: 10, y: 1.5, z: 2.4 },
  pomnik_delnik: { color: 0xffc08a, int: 5.5, dist: 10, y: 3.7, z: 1.5, x: 0.8 },
  jeviste: { color: 0xffc27a, int: 11, dist: 12, y: 2.7, z: 0.4 },
  letni_kino: { color: 0xa9c8ff, int: 6, dist: 12, y: 3.5, z: 1.5, flicker: 0.35 },
  telefon_boudy: { color: 0xffd9a0, int: 2.2, dist: 6, y: 1.9, z: 0.9 },
  hrob: { color: 0xff9a4a, int: 2.6, dist: 5, y: 0.45, z: 0.95, x: 0.25, flicker: 0.35 },
  trafostanice: { color: 0xffd08a, int: 3.6, dist: 8, y: 2.2, z: 1.95, x: -0.3, flicker: 0.12 },
  radar: { color: 0xff6a4a, int: 2.8, dist: 8, y: 3.3, z: 0.95, x: 1.35 },
  vodojem: { color: 0xffb35a, int: 3, dist: 8, y: 1.9, z: 0.95, x: 0.95 },
  lokomotiva: { color: 0xffe2b0, int: 10, dist: 15, y: 1.8, x: 8 },
  vagon_osobni: { color: 0xffb35a, int: 5, dist: 11, y: 2.1, z: 2.2 },
  kombajn: { color: 0xffe2b0, int: 5, dist: 10, y: 2.6, z: 1.5, x: 2.2 },
  boudicka_straz: { color: 0xffb35a, int: 2.6, dist: 6, y: 1.8, z: 1.3 },
  stan_voj: { color: 0xffa94d, int: 3.4, dist: 8, y: 1.2, z: 2.2 },
  sibenice_vlajka: { color: 0xff8436, int: 2.8, dist: 7, y: 1.95, z: 0.65, x: 0.12, flicker: 0.4 }
};

export const VENKU: Record<VecVenku, Kresli> = {
  zelnik(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const s = r.f(0, 40),
      O = SEZ.rost,
      hl = O == 1 ? '#3f3226' : '#4a3c2c';
    for (let j = 0; j < 4; j++) {
      const z0 = -0.72 + j * 0.48;
      patch(
        g,
        11,
        3,
        (u, v) => {
          const k = sst(0, 0.07, u) * sst(1, 0.93, u),
            n = nz(u * 9 + s, j * 3.1, v * 2);
          return [
            lp(-1.93, 1.93, u),
            [0, 0.15, 0.16, 0][Math.round(v * 3)] * k * (0.6 + 0.8 * n),
            z0 + [0.23, 0.085, -0.085, -0.23][Math.round(v * 3)] * (0.8 + 0.3 * n)
          ];
        },
        p => dk(hl, 0.62 + 0.75 * nz2(p[0] * 4 + s, p[1] * 5, p[2] * 4)),
        { flat: O > 0, j: 0.1 }
      );
    }
    const rada = [0, 1, 0, 1];
    rada.forEach((druh, j) => {
      const z = -0.72 + j * 0.48,
        n = druh ? 10 : 6;
      for (let i = 0; i < n; i++) {
        const x = lp(-1.7, 1.7, i / (n - 1)) + r.f(-0.05, 0.05),
          y = 0.13,
          Z = z + r.f(-0.03, 0.03);
        if (O == 0) {
          // zmrzlé košťály a hrudky
          if (druh) {
            if (r.ch(0.45)) mrkev(P_, r, x, y, Z, 0.16, '#6d5c3a', false);
            else
              (g
                .push()
                .t(x, 0.08, Z)
                .ry(r() * 3),
                chunk(g, r.f(0.1, 0.2), r.f(0.07, 0.12), r.f(0.1, 0.16), dk('#54452f', r.f(0.8, 1.3)), r, 0.4),
                g.pop());
          } else if (r.ch(0.22)) zeli(P_, r, x, y - 0.02, Z, 0.2, '#7d8468', '#b4b88e', 5);
          else {
            const a = r() * TAU,
              h = r.f(0.13, 0.24);
            valec(g, [x, 0.08, Z], [x + cos(a) * 0.05, 0.1 + h, Z + sin(a) * 0.05], 0.035, '#9a9068', 5, { R2: 0.045 });
            for (let k = 0; k < 3; k++) {
              const b = a + k * 2.1;
              t3(
                g,
                [x, 0.1 + h * 0.8, Z],
                [x + cos(b) * 0.1, 0.12 + h * 0.7, Z + sin(b) * 0.1],
                [x + cos(b + 0.6) * 0.17, 0.12, Z + sin(b + 0.6) * 0.17],
                '#8a8258',
                '#6b5f45',
                '#4f4636'
              );
            }
          }
        } else if (O == 1) {
          if (druh) mrkev(P_, r, x, y, Z, 0.1, '#8aa84e', false);
          else zeli(P_, r, x, y, Z, 0.13, '#86ab66', null, 5);
        } else if (druh) mrkev(P_, r, x, y, Z, r.f(0.24, 0.31), O == 2 ? '#5f8a34' : '#a39a44');
        else if (O == 3 && r.ch(0.3)) valec(g, [x, 0.08, Z], [x + 0.02, 0.24, Z], 0.035, '#a9a070', 5, { R2: 0.05 });
        else zeli(P_, r, x, y, Z, r.f(0.25, 0.31), O == 2 ? '#5b8a68' : '#7a8f5e', O == 2 ? '#b4cf8a' : '#c2c988', i % 3 ? 6 : 5);
      }
    });
    // konev; v zimě převržená
    g.push()
      .t(1.66, O ? 0 : 0.1, 0.02)
      .ry(2.4);
    if (!O) g.rx(1.35);
    konev(g, r, '#5f86a0');
    g.pop();
  },
  kolna(g, r, o) {
    const s = r.f(0, 40),
      W = 2.55,
      H = 2.1,
      yF = 1.92,
      yB = 2.42,
      D = drev(r.pick(['#8a7760', '#7d6b55', '#9a8a70', '#6f6254']), s, 0.55),
      DV = r.pick(['#6f97a6', '#7fa078', '#b8924f', '#a85f42']),
      SV = dk(DV, 0.78),
      on = !!o.on,
      [sv, se] = zar('#ffb35a', 0.62);
    g.push().t(0, 0, -0.29);
    for (const x of [-1.2, 1.2]) for (const z of [-0.97, 0.97]) (g.push().t(x, 0, z), stone(g, r, 0.4, 0.2, 0.4, '#7d776b'), g.pop());
    // stěny z prken; ve štítech se svažují k čelu
    strana(g, W, H, 2, g => prkna(g, r, -W / 2, W / 2, () => yB, D, { y0: 0.08 }));
    strana(g, W, H, 1, g => prkna(g, r, -H / 2, H / 2, x => lp(yF, yB, (x + H / 2) / H), D, { y0: 0.08, dira: (i, n) => !!o.broken && i > n - 4 }));
    strana(g, W, H, 3, g => prkna(g, r, -H / 2, H / 2, x => lp(yB, yF, (x + H / 2) / H), D, { y0: 0.08 }));
    strana(g, W, H, 0, g => {
      const a = -0.2,
        b = 0.72;
      prkna(g, r, -W / 2, a, () => yF, D, { y0: 0.08 });
      prkna(g, r, b, W / 2, () => yF, D, { y0: 0.08 });
      prkna(g, r, a, b, () => yF, D, { y0: 1.72, tma: null });
      // tma uvnitř, nebo lucerna
      q4(
        g,
        [a, 0.05, -0.3],
        [b, 0.05, -0.3],
        [b, 1.74, -0.3],
        [a, 1.74, -0.3],
        on ? dk(sv, 0.25) : '#0f0c0a',
        undefined,
        on ? sv : '#0f0c0a',
        undefined,
        on ? se : 0
      );
      for (const x of [a, b]) nos(g, [x, 0.05, 0.02], [x, 1.78, 0.02], 0.08, 0.07, '#5c4b39');
      nos(g, [a - 0.06, 1.77, 0.03], [b + 0.06, 1.77, 0.03], 0.09, 0.09, '#5c4b39');
      if (on) (svitidlo(g, 0.3, 1.32, -0.2, 0.08, '#ffb35a', true, 1.3), nos(g, [0.3, 1.4, -0.2], [0.3, 1.72, -0.2], 0.012, 0.012, TM));
      else
        for (const [x, h, w] of [
          [0.1, 0.62, 0.3],
          [0.46, 0.4, 0.36]
        ])
          kv(g, x, 0.05, -0.24, w, h, 0.1, '#2f2822', { plain: true });
      // dveře dokořán: vybledlá modř, svlaky, závěsy
      g.push()
        .t(a - 0.02, 0.07, 0.06)
        .ry(0.3);
      prkna(g, r, -0.88, 0, () => 1.64, worn(DV, 0.26, { s, dirt: 0.3 }), { w: 0.145 });
      for (const y of [0.3, 1.34])
        (nos(g, [-0.86, y, 0.025], [-0.02, y, 0.025], 0.03, 0.1, SV), nos(g, [-0.32, y, 0.045], [0.02, y, 0.045], 0.012, 0.045, TM));
      nos(g, [-0.8, 0.34, 0.025], [-0.08, 1.3, 0.025], 0.03, 0.09, SV);
      kv(g, -0.8, 0.78, 0.03, 0.07, 0.1, 0.04, '#a88a42');
      g.pop();
      // nářadí opřené o stěnu
      naradi(g, [0.9, 0.04, 0.24], [0.84, 1.5, 0.06], 'lopata');
      naradi(g, [1.12, 1.6, 0.06], [1.16, 0.04, 0.22], 'hrabe');
    });
    // plechová vana a okénko na boku
    strana(g, W, H, 1, g => {
      g.push()
        .t(0.36, 0.95, 0.03)
        .rx(PI / 2)
        .s(1.38, 1, 1);
      const Z = zatek('#c3cac8', { k: 0.35, s, f: 3 });
      rot(
        g,
        [
          [0.31, 0],
          [0.4, 0.23],
          [0.425, 0.25],
          [0.4, 0.265],
          [0.375, 0.24],
          [0.3, 0.05],
          [0, 0.03]
        ],
        p => dk(Z(p), Math.hypot(p[0], p[2]) < 0.35 && p[1] < 0.2 ? 0.62 : 1.05),
        { seg: 14, e: -0.35 }
      );
      g.pop();
      for (const x of [-0.06, 0.78])
        pipe(
          g,
          [
            [x, 0.86, 0.22],
            [x + (x > 0 ? 0.1 : -0.1), 0.95, 0.24],
            [x, 1.04, 0.22]
          ],
          0.016,
          '#7d827f',
          { seg: 3 }
        );
      nos(g, [0.36, 1.5, 0.02], [0.36, 1.34, 0.05], 0.02, 0.02, TM);
      g.push().t(-0.62, 1.05, 0.005);
      okno(g, r, 0.62, 0.52, { sv: on, hl: 0.05, ram: '#c9c6b2', c: '#ffb35a', parapet: null, t: 0.07 });
      g.pop();
    });
    // pultová střecha z lepenky s latěmi, záplata z rezavého plechu
    const R = (x: number, t: number, q = 0): V3 => [
        x,
        lp(yF - 0.08, yB + 0.1, t) + q + 0.05 - 0.05 * sin(PI * t) * cos(x),
        lp(H / 2 + 0.24, -H / 2 - 0.16, t)
      ],
      LE = zatek(r.pick(['#4b4a47', '#6f6c62', '#5c4a3a']), { s, k: 0.5, f: 2 });
    patch(
      g,
      8,
      5,
      (u, v) => R(lp(-1.46, 1.46, u), v),
      (p, u) => dk(LE(p), 0.82 + 0.4 * nz(Math.floor(u * 8 - 0.01) * 1.7, s)),
      { flat: true }
    );
    patch(g, 4, 1, (u, v) => R(lp(-1.46, 1.46, u), v, -0.09), '#2b241e', { flat: true, flip: true });
    nos(g, R(-1.48, 0, -0.04), R(1.48, 0, -0.04), 0.05, 0.13, '#5a4a3a', { n: 3 });
    for (const x of [-1.47, 1.47]) nos(g, R(x, 0, -0.04), R(x, 1, -0.04), 0.05, 0.13, '#5a4a3a', { n: 2 });
    for (const x of [-0.95, -0.2, 0.62]) nos(g, R(x, 0.01, 0.03), R(x, 0.99, 0.03), 0.06, 0.035, dk('#6b5a46', r.f(0.8, 1.1)), { n: 2 });
    g.push();
    const A = R(0.75, 0.16, 0.03),
      B = R(0.75, 0.72, 0.03);
    patch(
      g,
      9,
      2,
      (u, v) => [0.2 + u * 1.05, lp(A[1], B[1], v) + (Math.round(u * 9) % 2 ? 0.035 : 0), lp(A[2], B[2], v) + u * 0.12],
      worn(r.pick(['#8a5a3a', '#6f8a90', '#8f8a72']), 0.65, { s }),
      { flat: true }
    );
    g.pop();
    // pneumatika a cihly, ať střecha neuletí
    (g
      .push()
      .t(...R(r.f(-0.8, -0.45), r.f(0.35, 0.62), 0.1))
      .rx(-PI / 2 + 0.2),
      tyre(g, 0.31, 0.16, null, { seg: 10 }),
      g.pop());
    for (const [x, t] of [
      [0.42, 0.24],
      [1.02, 0.6]
    ])
      (g
        .push()
        .t(...R(x, t, 0.06))
        .ry(r.f(-0.5, 0.5)),
        kv(g, 0, 0, 0, 0.26, 0.09, 0.13, '#94503a'),
        g.pop());
    g.pop();
    kbelik(g, 1.22, 0, 1.12, '#5f86a0', { R: 0.12, h: 0.22 });
    trs(g, r, -1.34, 0.9, 0.3);
    trs(g, r, 1.36, -0.6, 0.3);
    trs(g, r, 1.38, 0.5, 0.24);
  },
  sklenik(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const s = r.f(0, 40),
      W = 4.7,
      D = 2.7,
      y0 = 0.42,
      y1 = 1.24,
      yH = 2.12,
      nx = 8,
      on = !!o.on,
      zima = SEZ.rost == 0,
      LI = zima ? '#8a7a48' : ['#6b8a3c', '#7fa04a', '#5f8a38', '#a08a3e'][SEZ.rost],
      chyb = o.broken ? 0.5 : 0.2,
      RA = worn(r.pick(['#c6cbbf', '#c6cbbf', '#9fbfc0', '#a3b894']), 0.2, { s, rust: '#7d6f5c', dirt: 0.3 });
    // podezdívka
    krabice(g, W, D, 0, y0, zatek('#9a7460', { s, f: 1.6, low: 0.3 }), { krok: 0.9 });
    for (const S of [0, 1])
      strana(g, W, D, S, g =>
        cihly(g, r, S ? 9 : 15, S ? -1.3 : -2.3, S ? 1.3 : 2.3, 0.03, 0.4, ['#8f5540', '#a5644a', '#7a4a3a'], { w: 0.25, h: 0.075 })
      );
    q4(
      g,
      [-W / 2 + 0.05, 0.3, D / 2 - 0.05],
      [W / 2 - 0.05, 0.3, D / 2 - 0.05],
      [W / 2 - 0.05, 0.3, -D / 2 + 0.05],
      [-W / 2 + 0.05, 0.3, -D / 2 + 0.05],
      on ? '#4a3420' : '#2a2018',
      undefined,
      undefined,
      undefined,
      on ? 0.25 : 0
    );
    // sklo: dole prosvítá zeleň, nahoře odlesk; při světle teplá záře
    const sklo = (P: V3[], Y: number[], st: number, k: number) => {
      if (st < chyb * 0.75) return;
      if (st < chyb) return q4(g, P[0], P[1], P[2], P[3], dk('#8d7a5c', 0.7), undefined, dk('#8d7a5c', 0.95));
      const od = g.nor.length;
      if (on) {
        const K = Y.map(t => zar(mx(mx('#c8741f', LI, zima ? 0.15 : 0.35), '#ffc777', sst(0.1, 1, t) * k), 0.26 * lp(0.6, 1, t)));
        q4(g, P[0], P[1], P[2], P[3], K[0][0], K[1][0], K[2][0], K[3][0], K[2][1], 0.14);
        bezSnehu(g, od);
      } else {
        const K = Y.map(t => mx(mx('#3f5148', LI, 0.4), '#7f9c9e', sst(0.15, 1, t) * k));
        q4(g, P[0], P[1], P[2], P[3], K[0], K[1], K[2], K[3], Y[0] > 0.4 ? -0.3 : -0.9, 0.12);
      }
    };
    const pole = (x: number) => -W / 2 + (W * x) / nx;
    for (const d of [1, -1]) {
      const X = (i: number) => pole(i) * d;
      for (let i = 0; i < nx; i++) {
        const F = (a: number, b: number, c: number, e: number, Y: number[]) =>
          sklo(
            [
              [X(i), a, b * d],
              [X(i + 1), a, b * d],
              [X(i + 1), c, e * d],
              [X(i), c, e * d]
            ],
            Y,
            nz(i * 2.7 + d * 4, a * 5, s) * 1.25 - 0.12,
            r.f(0.6, 1)
          );
        F(y0, D / 2, y1, D / 2, [0, 0, 0.6, 0.6]);
        for (let k = 0; k < 3; k++)
          F(lp(y1, yH, k / 3), lp(D / 2, 0, k / 3), lp(y1, yH, (k + 1) / 3), lp(D / 2, 0, (k + 1) / 3), [
            0.5 + k * 0.17,
            0.5 + k * 0.17,
            0.67 + k * 0.17,
            0.67 + k * 0.17
          ]);
      }
      for (let i = 0; i <= nx; i++) {
        const t = i % 4 == 0 ? 0.075 : 0.042;
        nos(g, [X(i), y0, (D / 2) * d], [X(i), y1, (D / 2) * d], t, 0.06, RA, { cap: false });
        nos(g, [X(i), y1, (D / 2) * d], [X(i), yH, 0], t, 0.06, RA, { cap: false, n: 2 });
      }
      for (const k of [1, 2])
        nos(
          g,
          [-W / 2, lp(y1, yH, k / 3) + 0.01, lp(D / 2, 0, k / 3) * d],
          [W / 2, lp(y1, yH, k / 3) + 0.01, lp(D / 2, 0, k / 3) * d],
          0.04,
          0.05,
          RA,
          { cap: false, n: 2 }
        );
      nos(g, [-W / 2 - 0.04, y1, (D / 2) * d], [W / 2 + 0.04, y1, (D / 2) * d], 0.08, 0.08, RA, { n: 3 });
      nos(g, [-W / 2 - 0.04, y0 + 0.02, (D / 2) * d], [W / 2 + 0.04, y0 + 0.02, (D / 2) * d], 0.1, 0.06, RA, { n: 3 });
    }
    nos(g, [-W / 2 - 0.05, yH + 0.03, 0], [W / 2 + 0.05, yH + 0.03, 0], 0.13, 0.07, RA, { n: 3 });
    // štíty; vpravo dveře dokořán
    for (const S of [1, 3])
      strana(g, W, D, S, g => {
        const H = (x: number) => lp(yH, y1, Math.abs(x) / (D / 2)),
          L = [-D / 2, -0.42, 0.42, D / 2];
        for (let i = 0; i < 3; i++) {
          if (i == 1 && S == 1) continue;
          sklo(
            [
              [L[i], y0, 0],
              [L[i + 1], y0, 0],
              [L[i + 1], y1, 0],
              [L[i], y1, 0]
            ],
            [0, 0, 0.6, 0.6],
            S == 1 ? 0.9 : r(),
            0.8
          );
        }
        sklo(
          [
            [-0.42, 1.72, 0],
            [0.42, 1.72, 0],
            [0.42, H(0.42), 0],
            [-0.42, H(0.42), 0]
          ],
          [0.6, 0.6, 1, 1],
          0.9,
          0.8
        );
        for (const d of [-1, 1])
          t3(
            g,
            [L[d < 0 ? 0 : 2], y1, 0],
            [L[d < 0 ? 1 : 3], y1, 0],
            [0.42 * d, H(0.42), 0],
            ...((on ? [dk('#c8741f', 0.3), undefined, dk('#ffc777', 0.3), 0.75] : ['#6d827c', undefined, '#8fa9ab', -0.9]) as [Cl, Cl, Cl, number])
          );
        for (const x of L) nos(g, [x, y0, 0], [x, H(x), 0], 0.06, 0.06, RA, { cap: false });
        for (const y of S == 1 ? [1.72] : [y1, 1.72]) nos(g, [-0.42, y, 0], [0.42, y, 0], 0.06, 0.06, RA, { cap: false });
        for (const d of [-1, 1])
          (nos(g, [(d * D) / 2, y1, 0], [0.42 * d, y1, 0], 0.06, 0.06, RA, { cap: false }),
            nos(g, [(d * D) / 2, y1 + 0.02, 0.03], [0, yH + 0.02, 0.03], 0.09, 0.07, RA, { cap: false }));
        if (S == 1) {
          q4(g, [-0.4, 0.02, 0.004], [0.4, 0.02, 0.004], [0.4, 0.46, 0.004], [-0.4, 0.46, 0.004], '#1a140f');
          q4(
            g,
            [-0.42, 0.3, -0.6],
            [0.42, 0.3, -0.6],
            [0.42, 1.72, -0.6],
            [-0.42, 1.72, -0.6],
            ...((on ? [dk('#ffb35a', 0.12), undefined, dk('#ffb35a', 0.26), undefined, 1.5] : ['#1c2018', undefined, '#33402f', undefined, 0]) as [
              Cl,
              Cl,
              Cl,
              Cl,
              number
            ])
          );
        }
      });
    // sazenice: uvnitř a trčí rozbitými tabulkami
    const n = zima ? 7 : 11;
    for (let i = 0; i < n; i++)
      sazenice(
        P_,
        r,
        lp(-2, 2.05, i / (n - 1)),
        0.3,
        i % 2 ? 0.75 : -0.35,
        r.f(0.95, 1.35),
        LI,
        zima ? 4 : 7,
        SEZ.rost == 2 ? '#c23a20' : SEZ.rost == 3 ? '#cf6a24' : null
      );
    if (!zima) for (const x of [-1.2, 0.95]) sazenice(P_, r, x, 1.62, 0.5, 0.42, LI, 5);
    // kouřovod kamínek
    valec(g, [-1.75, 1.5, -0.62], [-1.75, 2.12, -0.62], 0.07, worn('#5a5550', 0.6, { s }), 7);
    (g.push().t(-1.75, 2.12, -0.62),
      rot(
        g,
        [
          [0.13, 0],
          [0, 0.08]
        ],
        worn('#5a5550', 0.6, { s }),
        { seg: 7 }
      ),
      g.pop());
    // květináče u podezdívky a střepy
    for (let i = 0; i < 4; i++)
      (g
        .push()
        .t(-1.9 + i * 0.27, 0, D / 2 + 0.11)
        .rz(i == 3 ? 1.5 : 0)
        .t(0, 0, 0),
        rot(
          g,
          [
            [0.06, 0],
            [0.09, 0.14],
            [0.1, 0.14],
            [0.1, 0.18],
            [0.08, 0.17],
            [0, 0.13]
          ],
          dk('#b5633c', r.f(0.8, 1.15)),
          { seg: 7 }
        ),
        g.pop());
    if (o.broken)
      for (let i = 0; i < 9; i++)
        (g
          .push()
          .t(r.f(-2, 2.1), 0.015, D / 2 + r.f(0.03, 0.12))
          .ry(r() * 6),
          t3(g, [-0.08, 0, 0], [0.07, 0.01, 0.05], [0.02, 0.02, -0.08], '#a9c0c2', undefined, undefined, -0.95),
          g.pop());
    trs(g, r, 1.7, D / 2 + 0.05, 0.25);
    trs(g, r, -2.4, 0.6, 0.25);
  },
  plot_latkovy(g, r, o) {
    const s = r.f(0, 40),
      LA = r.pick(['#93b8b4', '#8ab0ae', '#9bbcb4']),
      N = worn(LA, 0.16, { s, rust: '#8a7a64', dirt: 0.35 }),
      n = 21,
      kr = o.broken ? r.int(6, 10) : -99,
      sk = r.f(-0.02, 0.02);
    for (const x of [-0.75, 0.75]) kv(g, x, 0, -0.07, 0.11, 0.98, 0.11, drev('#6f6252', s), { b: 0.02, rz: r.f(-0.02, 0.02) });
    for (const y of [0.26, 0.78]) {
      const c = dk('#7a7566', r.f(0.85, 1.1));
      if (!o.broken) nos(g, [-1.5, y, -0.01], [1.5, y, -0.01], 0.05, 0.075, c, { n: 3, cap: false });
      else {
        const a = -1.5 + (kr / n) * 3 + r.f(0, 0.15),
          b = a + 0.72;
        nos(g, [-1.5, y, -0.01], [a, y - 0.03, -0.01], 0.05, 0.075, c);
        if (y > 0.5) nos(g, [a - 0.05, y - 0.02, 0.01], [b - 0.12, 0.12, 0.2], 0.05, 0.075, c);
        nos(g, [b, y - 0.02, -0.01], [1.5, y, -0.01], 0.05, 0.075, c);
      }
    }
    const lat = (h: number, k: number, c: CF) => {
      // laťka 8 cm se seříznutou špičkou
      const w = 0.045,
        A = (y: number, q: number) => dk(bar(c, [k * 0.3, y, s]), q),
        P: V3[] = [
          [-w, 0, 0.03],
          [w, 0, 0.03],
          [w, h - 0.06, 0.03],
          [0, h, 0.03],
          [-w, h - 0.06, 0.03]
        ],
        m = h * 0.45;
      q4(g, P[0], P[1], [w, m, 0.03], [-w, m, 0.03], A(0, 0.55), undefined, A(m, 0.95), undefined);
      q4(g, [-w, m, 0.03], [w, m, 0.03], P[2], P[4], A(m, 0.95), undefined, A(h, 1.05), undefined);
      t3(g, P[4], P[2], P[3], A(h, 1.1));
      q4(g, [w, 0, 0.03], [w, 0, 0.006], [w, h - 0.06, 0.006], [w, h - 0.06, 0.03], A(0, 0.4), undefined, A(h, 0.75), undefined);
      q4(g, [-w, 0, 0.006], [-w, 0, 0.03], [-w, h - 0.06, 0.03], [-w, h - 0.06, 0.006], A(0, 0.4), undefined, A(h, 0.75), undefined);
      q4(g, P[2], [w, h - 0.06, 0.006], [0, h, 0.006], P[3], A(h, 1.2));
      q4(g, P[3], [0, h, 0.006], [-w, h - 0.06, 0.006], P[4], A(h, 1.2));
      q4(g, [w, 0, 0.006], [-w, 0, 0.006], [-w, h - 0.03, 0.006], [w, h - 0.03, 0.006], A(0, 0.4), undefined, A(h, 0.8), undefined);
    };
    for (let i = 0; i < n; i++) {
      const x = -1.5 + ((i + 0.5) / n) * 3;
      if (i >= kr && i < kr + 5) continue;
      const st = r.ch(0.1),
        h = 1.05 + r.f(-0.025, 0.025) + sk * x;
      g.push()
        .t(x, 0.03, 0)
        .rz(o.broken && (i == kr - 1 || i == kr + 5) ? r.f(0.14, 0.24) * (i < kr ? -1 : 1) : r.f(-0.022, 0.022));
      lat(h, i, st ? dk('#94826a', r.f(0.85, 1.15)) : p => dk(N(p), 0.86 + 0.28 * nz(i * 3.7, s)));
      g.pop();
    }
    if (o.broken)
      for (const [x, z, a] of [
        [0.05, 0.3, 0.5],
        [-0.32, 0.16, 1.9]
      ] as V3[])
        (g
          .push()
          .t(-1.5 + ((kr + 2) / n) * 3 + x, 0.03, z)
          .ry(a)
          .rx(-PI / 2)
          .t(0, -0.45, 0),
          lat(0.95, x, N),
          g.pop());
    for (let i = 0; i < 4; i++) trs(g, r, r.f(-1.4, 1.4), r.f(-0.05, 0.16), r.f(0.2, 0.36), 4);
  },
  plot_proutek(g, r, o) {
    const s = r.f(0, 40),
      n = 7,
      w = 3 / n,
      X = (i: number) => -1.5 + (i + 0.5) * w,
      kr = o.broken ? r.int(2, 4) : -9,
      H: number[] = [];
    for (let i = 0; i < n; i++) {
      const h = r.f(1.06, 1.18) * (i == kr ? 0.5 : 1);
      H.push(h);
      pipe(
        g,
        [
          [X(i), 0, 0],
          [X(i) + r.f(-0.03, 0.03), h, r.f(-0.03, 0.03)]
        ],
        [0.042, 0.032],
        drev('#5f4c3a', s + i, 0.6),
        { seg: 5, cap: true }
      );
    }
    // proutí se proplétá mezi kůly, každá řada opačně
    for (let j = 0; j < 9; j++) {
      const y0 = 0.07 + j * 0.105,
        c = dk(r.pick(['#8f7250', '#7a5f42', '#a08258', '#6b523a']), r.f(0.85, 1.15)),
        cele = !o.broken || j < 3,
        useky: [number, number][] = cele
          ? [[-1.5, 1.5]]
          : [
              [-1.5, X(kr) - 0.1 - j * 0.03],
              [X(kr) + 0.3 + j * 0.05, 1.5]
            ];
      for (const [a, b] of useky) {
        if (b - a < 0.2) continue;
        const m = Math.max(2, Math.round(((b - a) / w) * 2));
        pipe(
          g,
          Array.from({ length: m + 1 }, (_, i) => {
            const x = lp(a, b, i / m),
              kraj = !cele && (a > -1.5 ? i == 0 : i == m) ? 1 : 0;
            return [
              x,
              y0 + (nz(x * 1.3 + s, j) - 0.5) * 0.05 * (1 - Math.abs(x) / 1.5) - kraj * 0.12,
              0.062 * cos(((x + 1.5) / w - 0.5) * PI) * (j % 2 ? 1 : -1) + kraj * 0.12
            ] as V3;
          }),
          0.052,
          p => dk(c, 0.75 + 0.5 * nz(p[0] * 7 + s, j * 3, p[2] * 9)),
          { seg: 3 }
        );
      }
    }
    // hrnce a plecháč na kůlech
    const hrnec = (i: number, c: Cl, k: number) => {
        g.push()
          .t(X(i), H[i] - 0.13 * k, 0)
          .rz(r.f(-0.16, 0.16))
          .s(k, k, k);
        rot(
          g,
          [
            [0.075, -0.02],
            [0.095, 0],
            [0.075, 0.03],
            [0.125, 0.1],
            [0.12, 0.17],
            [0.07, 0.235],
            [0, 0.24]
          ],
          p => dk(c, 0.7 + 0.5 * nz2(p[0] * 9 + s, p[1] * 9, p[2] * 9)),
          { seg: 8 }
        );
        g.pop();
      },
      q = r.shuf([0, 1, 2, 3, 4, 5, 6].filter(i => i != kr));
    hrnec(q[0], '#b5683c', 1.1);
    if (r.ch(0.7)) hrnec(q[1], r.pick(['#8f4a2c', '#5f7f92', '#c2a070']), 0.95);
    for (let i = 0; i < 3; i++) trs(g, r, r.f(-1.4, 1.4), r.f(0.06, 0.2), r.f(0.2, 0.36), 4);
    if (SEZ.rost == 3)
      (g.push().t(X(q[2]) + 0.1, 0.13, 0.27),
        blob(g, 0.2, 0.15, 0.2, p => mx('#c96f1e', '#8f4512', Math.abs(sin(Math.atan2(p[2], p[0]) * 4)) < 0.4 ? 1 : 0), { seg: 9, n: 4 }),
        nos(g, [0, 0.13, 0], [0.03, 0.2, 0], 0.03, 0.03, '#6b6a3a'),
        g.pop());
  },
  zed_hlina(g, r, o) {
    const s = r.f(0, 40),
      cx = r.f(-0.4, 0.4),
      b = !!o.broken,
      HL = '#b6905f',
      pr: V2[] = [
        [0.29, 0],
        [0.25, 0.22],
        [0.225, 0.55],
        [0.2, 0.86],
        [0.13, 0.985],
        [0, 1.02],
        [-0.13, 0.985],
        [-0.2, 0.86],
        [-0.225, 0.55],
        [-0.25, 0.22],
        [-0.29, 0]
      ],
      // u krajů pevná výška, ať na sebe díly navazují
      vy = (x: number) =>
        1.42 +
        sin(((x + 1.5) / 3) * PI) * ((nz(x * 1.7 + s, 2) - 0.5) * 0.3 + (nz(x * 6 + s, 5) - 0.5) * 0.08) -
        (b ? 1.12 * sst(0.85, 0.12, Math.abs(x - cx) + (nz(x * 5, s) - 0.5) * 0.3) : 0),
      Q = (p: V3): C3 => {
        const a = nz2(p[0] * 1.6 + s, p[1] * 0.7, p[2] * 1.6),
          t = p[1] / Math.max(0.3, vy(p[0]));
        let c = dk(HL, 0.74 + 0.5 * nz2(p[0] * 2.4 + s, p[1] * 2.4, p[2]));
        c = mx(c, '#7a5a3a', 0.6 * sst(0.52, 0.75, a));
        c = mx(c, '#8d7f68', 0.5 * sst(0.3, 0, p[1]));
        return mx(c, '#d3b182', 0.5 * sst(0.85, 1, t));
      };
    patch(
      g,
      14,
      10,
      (u, v) => {
        const x = lp(-1.5, 1.5, u),
          [z, y] = pr[Math.round(v * 10)],
          m = sin(u * PI);
        return [x, y * vy(x), z * (1 + m * (nz(x * 2.3 + s, y * 3, z) - 0.5) * 0.5)];
      },
      Q
    );
    for (const d of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const A: V3 = [1.5 * d, pr[i][1] * 1.42, pr[i][0]],
          B: V3 = [1.5 * d, pr[i + 1][1] * 1.42, pr[i + 1][0]],
          M: V3 = [1.5 * d, 0.6, 0];
        d > 0 ? t3(g, M, B, A, Q(M), Q(B), Q(A)) : t3(g, M, A, B, Q(M), Q(A), Q(B));
      }
    // opadaná omítka: vepřovice
    for (const [X, Y, S] of [
      [cx + (b ? 0.95 : 0.3), 0.62, 1],
      [cx - 0.7, 0.4, 1],
      [cx + 0.2, 0.55, -1]
    ]) {
      if (Math.abs(X) > 1.1) continue;
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 3; i++) {
          if (nz(i * 2.3 + X * 9, j * 1.9, s) < 0.36) continue;
          const y = Y - 0.22 + j * 0.125,
            x = X - 0.4 + i * 0.26 + (j % 2) * 0.12,
            z = lp(0.262, 0.215, y / 1.2) * 1.06;
          if (Math.abs(x) > 1.3 || y + 0.12 > vy(x) - 0.1) continue;
          g.push();
          if (S < 0) g.ry(PI);
          kv(g, x + 0.12, y, z - 0.03, 0.235, 0.105, 0.09, dk('#94704a', r.f(0.72, 1.12)), { plain: true });
          g.pop();
        }
    }
    // trny a hliněné hrudky nahoře, sláma v omítce
    for (let i = 0; i < 9; i++) {
      const x = r.f(-1.35, 1.35),
        y = r.f(0.2, 1.1),
        a = r.f(-0.6, 0.6),
        z = lp(0.27, 0.205, y / 1.42) * 1.14;
      if (y < vy(x) - 0.2) ln(g, [x, y, z], [x + cos(a) * 0.09, y + sin(a) * 0.09, z], 0.014, [0, 0, 1], '#dcc592');
    }
    if (!b)
      for (let i = 0; i < 9; i++) {
        const x = cx + r.f(-0.75, 0.75),
          y = vy(x),
          a = r() * TAU,
          l = r.f(0.18, 0.36);
        pipe(
          g,
          [
            [x, y - 0.03, 0],
            [x + cos(a) * l * 0.6, y + l * 0.35, sin(a) * l * 0.35],
            [x + cos(a) * l * 1.1, y + l * 0.42, sin(a) * l * 0.6]
          ],
          [0.012, 0.009, 0],
          '#6b5138',
          { seg: 3 }
        );
      }
    debris(g, r, b ? 11 : 4, b ? 0.75 : 1.2, 0.42, b ? 0.2 : 0.12, ['#a98558', '#8f6d46', '#bd9868'], 0);
    for (let i = 0; i < 3; i++) trs(g, r, r.f(-1.35, 1.35), r.f(0.3, 0.42), 0.24, 4, '#a08e58');
  },
  drevnik(g, r) {
    const s = r.f(0, 40),
      x0 = -1.4,
      x1 = 0.62,
      // dřevo podle druhu (listnaté, bříza, borovice), zásoba někdy ubraná
      KR = r.pick([
        ['#5b4634', '#6d5846', '#8a8378'],
        ['#cfc8b8', '#aaa290', '#dad4c6'],
        ['#7a4a30', '#6a4530', '#8a5a3c']
      ]),
      RZ = r.pick([
        ['#d0a468', '#c08e54', '#dab680', '#b9824e'],
        ['#dcb888', '#cda474', '#e2c79a', '#c39a68'],
        ['#cf8f52', '#bd7a40', '#d9a468', '#b06f3c']
      ]),
      vr = r.int(4, 6),
      lep = r.f(-1.05, -0.35),
      LE = r.pick(['#45443f', '#6b3f2c', '#4f5f58']);
    // stříška na sloupcích
    for (const x of [x0 - 0.02, x1 + 0.1]) {
      nos(g, [x, 0, 0.34], [x, 1.3, 0.34], 0.08, 0.08, drev('#5f4e3c', s));
      nos(g, [x, 0, -0.38], [x, 1.55, -0.38], 0.08, 0.08, drev('#5f4e3c', s));
      nos(g, [x, 1.28, 0.46], [x, 1.56, -0.46], 0.07, 0.08, '#6b5843');
    }
    const Y = (z: number) => lp(1.35, 1.6, (0.49 - z) / 0.98);
    for (let i = 0; i < 5; i++) {
      const z = 0.49 - (i + 0.5) * 0.196,
        l = r.f(-0.05, 0.05);
      nos(g, [x0 - 0.1, Y(z), z], [x1 + 0.24 + l, Y(z), z], 0.19, 0.035, dk('#6f6250', r.f(0.75, 1.2)), { n: 3, up: [0, 1, 0.26] });
    }
    q4(
      g,
      [lep, Y(0.47) + 0.03, 0.47],
      [lep + 1.05, Y(0.47) + 0.03, 0.47],
      [lep + 1.11, Y(-0.47) + 0.03, -0.47],
      [lep + 0.05, Y(-0.47) + 0.03, -0.47],
      LE,
      dk(LE, 0.84),
      dk(LE, 1.16),
      LE
    );
    q4(g, [x1, 0.02, -0.36], [x0, 0.02, -0.36], [x0, 1.32, -0.36], [x1, 1.32, -0.36], '#2f261d', undefined, '#4a3a2a');
    // polena: kulatá, půlená i čtvrcená
    for (let j = 0; j < vr; j++) {
      const n = 10;
      for (let i = 0; i < n; i++) {
        if (j == vr - 1 && r.ch(vr > 5 ? 0.3 : 0.5)) continue;
        const R = r.f(0.092, 0.112),
          x = x0 + 0.14 + (i + (j % 2) * 0.45) * 0.186 + r.f(-0.01, 0.01),
          y = 0.12 + j * 0.193 + r.f(-0.012, 0.012);
        if (x > x1 - 0.02) continue;
        const druh = r.int(0, 3),
          a0 = r() * TAU,
          z1 = r.f(0.2, 0.34),
          K = dk(r.pick(RZ), r.f(0.82, 1.08)),
          B = dk(r.pick(KR), r.f(0.8, 1.1)),
          P: V2[] =
            druh < 2
              ? Array.from({ length: 7 }, (_, k) => [cos(a0 + (k / 7) * TAU) * R, sin(a0 + (k / 7) * TAU) * R] as V2)
              : druh == 2
                ? Array.from({ length: 5 }, (_, k) => [cos(a0 + (k / 4) * PI) * R * 1.15, sin(a0 + (k / 4) * PI) * R * 1.15] as V2)
                : [
                    [cos(a0) * R * 1.3, sin(a0) * R * 1.3],
                    [cos(a0 + 1.1) * R * 1.2, sin(a0 + 1.1) * R * 1.2],
                    [cos(a0 + 3.4) * R * 1.05, sin(a0 + 3.4) * R * 1.05]
                  ],
          m = P.length,
          M: V2 = [P.reduce((q, p) => q + p[0], 0) / m, P.reduce((q, p) => q + p[1], 0) / m];
        for (let k = 0; k < m; k++) {
          const A = P[k],
            D = P[(k + 1) % m],
            rez = druh > 1 && (druh == 3 ? k > 0 : k == m - 1);
          t3(g, [x + M[0], y + M[1], z1], [x + A[0], y + A[1], z1], [x + D[0], y + D[1], z1], K, dk(K, 0.72), dk(K, 0.72));
          q4(
            g,
            [x + A[0], y + A[1], z1],
            [x + A[0], y + A[1], -0.1],
            [x + D[0], y + D[1], -0.1],
            [x + D[0], y + D[1], z1],
            rez ? dk(K, 0.8) : B,
            dk(rez ? K : B, 0.4),
            dk(rez ? K : B, 0.4),
            rez ? dk(K, 0.8) : B
          );
        }
      }
    }
    // špalek se sekerou a třísky
    klada(g, [1.12, 0, 0.06], [1.12, 0.46, 0.06], 0.25, s, { seg: 10, R2: 0.235, n: 1 });
    g.push().t(1.1, 0.5, 0.1).ry(0.35).rz(-0.62);
    ext(
      g.push().t(0, 0, 0.02),
      [
        [-0.1, -0.05],
        [-0.1, 0.09],
        [0.07, 0.06],
        [0.07, -0.03]
      ],
      0.035,
      p => (p[0] < -0.05 ? C('#b9bcb8') : C('#6b2a20')),
      '#4a4844',
      { e: -0.4 }
    );
    g.pop();
    pipe(
      g,
      [
        [0.04, 0.02, 0],
        [0.05, 0.3, 0],
        [0.02, 0.58, 0]
      ],
      [0.02, 0.018, 0.024],
      '#c9a064',
      { seg: 5, cap: true }
    );
    g.pop();
    for (let i = 0; i < 9; i++)
      (g
        .push()
        .t(r.f(0.75, 1.42), 0.012, r.f(-0.35, 0.44))
        .ry(r() * TAU),
        kv(g, 0, 0, 0, r.f(0.08, 0.2), 0.02, 0.035, dk('#d0a468', r.f(0.8, 1.1)), { plain: true }),
        g.pop());
  },
  kadibudka(g, r, o) {
    const s = r.f(0, 40),
      D = drev(r.pick(['#9a8468', '#8f7a60', '#a08c70']), s, 0.55),
      W = 0.86,
      on = !!o.on;
    g.push().rz(r.f(-0.025, 0.025));
    kv(g, 0, 0, 0, 0.96, 0.1, 0.96, drev('#5a4a3a', s));
    g.t(0, 0.08, 0);
    const yB = 1.86,
      yF = 2.0;
    strana(g, W, W, 2, g => prkna(g, r, -W / 2, W / 2, () => yB, D, { w: 0.145 }));
    strana(g, W, W, 1, g => prkna(g, r, -W / 2, W / 2, x => lp(yF, yB, (x + W / 2) / W), D, { w: 0.145 }));
    strana(g, W, W, 3, g => prkna(g, r, -W / 2, W / 2, x => lp(yB, yF, (x + W / 2) / W), D, { w: 0.145 }));
    strana(g, W, W, 0, g => {
      for (const x of [-0.39, 0.39]) kv(g, x, 0, 0, 0.09, yF, 0.05, D);
      kv(g, 0, 1.76, 0, 0.72, 0.24, 0.05, D);
      // dveře s vyříznutým srdcem
      const [c, e] = zar('#ffb35a', 0.7),
        // vyříznuté srdce, srpek měsíce nebo kosočtverec
        tvar = r.int(0, 3),
        srdce: V2[] =
          tvar == 2
            ? [
                ...Array.from({ length: 9 }, (_, i) => {
                  const a = lp(0.87, 5.41, i / 8);
                  return [cos(a) * 0.145, 1.36 + sin(a) * 0.145] as V2;
                }),
                ...Array.from({ length: 6 }, (_, i) => {
                  const a = lp(4.9, 1.38, i / 5);
                  return [0.062 + cos(a) * 0.105, 1.36 + sin(a) * 0.105] as V2;
                })
              ]
            : tvar == 3
              ? [
                  [0, 1.2],
                  [0.12, 1.37],
                  [0, 1.54],
                  [-0.12, 1.37]
                ]
              : Array.from({ length: 14 }, (_, i) => {
                  const a = (i / 14) * TAU;
                  return [0.0088 * 16 * sin(a) ** 3, 1.36 + 0.0092 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))] as V2;
                }),
        DV = r.pick(['#6f8f7c', '#6a93a8', '#b8894c', '#a35c42']),
        B = worn(DV, 0.28, { s, rust: '#8a7a60', dirt: 0.3 });
      q4(
        g,
        [-0.34, 0.03, -0.09],
        [0.34, 0.03, -0.09],
        [0.34, 1.75, -0.09],
        [-0.34, 1.75, -0.09],
        on ? c : '#0c0a09',
        undefined,
        undefined,
        undefined,
        on ? e : 0
      );
      ext(
        g,
        [
          [-0.34, 0.04],
          [0.34, 0.04],
          [0.34, 1.75],
          [-0.34, 1.75]
        ],
        0.04,
        p => dk(B(p), lp(0.6, 1.08, sst(0, 0.7, p[1])) * (0.86 + 0.3 * nz(Math.floor((p[0] + 0.34) / 0.17) * 3.1, s))),
        '#4a3f33',
        { holes: [srdce], back: false }
      );
      for (let i = 0; i < srdce.length; i++) pas(g, srdce[i], srdce[(i + 1) % srdce.length], 0.03, 0.008, '#e6ddc4');
      for (const x of [-0.17, 0, 0.17])
        (pas(g, [x, 0.05], [x, x ? 1.74 : 1.16], 0.012, 0.004, '#2b241d'), x || pas(g, [0, 1.56], [0, 1.74], 0.012, 0.004, '#2b241d'));
      for (const y of [0.3, 1.02]) nos(g, [-0.33, y, 0.02], [0.33, y, 0.02], 0.03, 0.09, dk(DV, 0.8));
      kv(g, 0.27, 0.78, 0.02, 0.035, 0.16, 0.05, '#a88a5a');
    });
    // pultová stříška z lepenky, komínek
    const R = (x: number, t: number, q = 0): V3 => [x, lp(yF + 0.02, yB + 0.01, t) + q, lp(0.5, -0.5, t)];
    patch(
      g,
      3,
      3,
      (u, v) => R(lp(-0.5, 0.5, u), v, 0.05),
      (p, u) => dk('#55534d', 0.75 + 0.5 * nz(u * 7 + s, p[2] * 3)),
      { flat: true }
    );
    nos(g, R(-0.5, 0), R(0.5, 0), 0.04, 0.09, '#5c4b39');
    for (const x of [-0.49, 0.49]) nos(g, R(x, 0), R(x, 1), 0.04, 0.09, '#5c4b39');
    valec(g, [-0.28, yB, -0.34], [-0.28, 2.1, -0.34], 0.05, worn('#7d8480', 0.4), 6);
    g.pop();
    trs(g, r, 0.42, 0.44, 0.34);
    trs(g, r, -0.44, 0.4, 0.26);
    // lopuchy u paty
    if (SEZ.rost)
      for (let i = 0; i < 4; i++) {
        const a = -0.4 + i * 0.6,
          x = 0.42 + cos(a) * 0.03,
          z = 0.3 - sin(a) * 0.05,
          l = 0.16,
          c = dk(SEZ.rost == 3 ? '#8f8a48' : '#5f8248', r.f(0.8, 1.2));
        q4(
          g,
          [x, 0.1, z],
          [x - sin(a) * l * 0.7, 0.24, z + l * 0.4],
          [x + cos(a) * l * 0.35, 0.18, z + l],
          [x + sin(a) * l * 0.7, 0.22, z + l * 0.5],
          dk(c, 0.7),
          c,
          dk(c, 1.2),
          c
        );
      }
  },
  psi_bouda(g, r, o) {
    const s = r.f(0, 40),
      D = drev(r.pick(['#a0623c', '#9a8450', '#94583a', '#6f8a86']), s, 0.5),
      HA = r.pick(['#6f5f7a', '#8a5a42', '#5a6f7f']),
      ST = r.pick(['#5f6b5f', '#8f4c36', '#5f7a8a', '#8a7a52']),
      W = 0.84,
      L = 0.82,
      y = 0.56,
      H = 0.98;
    g.push().t(-0.42, 0, -0.04).ry(r.f(-0.06, 0.06));
    for (const z of [-0.3, 0.3]) kv(g, 0, 0, z, 0.86, 0.07, 0.09, '#54452f');
    g.t(0, 0.06, 0);
    for (const S of [1, 3]) strana(g, W, L, S, g => prkna(g, r, -L / 2, L / 2, () => y, D, { w: 0.14 }));
    strana(g, W, L, 2, g => prkna(g, r, -W / 2, W / 2, x => lp(H - 0.06, y, Math.abs(x) / (W / 2)), D, { w: 0.14 }));
    // průčelí s kulatým vchodem
    strana(g, W, L, 0, g => {
      const q: V2[] = klenba(0.42, 0.52, 0, 4).map(([a, b]) => [a, b + 0.06]);
      ext(
        g,
        [
          [-W / 2, 0],
          [W / 2, 0],
          [W / 2, y],
          [0, H - 0.06],
          [-W / 2, y]
        ],
        0.03,
        p => dk(bar(D, p), lp(0.65, 1.1, p[1]) * (0.85 + 0.3 * nz(Math.floor(p[1] / 0.14) * 2.7, s))),
        '#4a3a2a',
        { holes: [q], back: false }
      );
      q4(g, [-0.3, 0.02, -0.12], [0.3, 0.02, -0.12], [0.3, 0.7, -0.12], [-0.3, 0.7, -0.12], '#0e0b09');
      for (let i = 0; i < q.length - 1; i++) pas(g, q[i], q[i + 1], 0.045, 0.008, '#d8cba8');
      for (const h of [0.16, 0.3, 0.44]) for (const d of [-1, 1]) pas(g, [d * 0.23, h], [d * 0.41, h], 0.01, 0.005, '#3a2a1c');
      kv(g, 0, 0.66, 0.01, 0.4, 0.15, 0.02, '#d8cba8');
      napis(g.push().t(0, 0.685, 0.025), r.pick(['БИМ', 'ДИК', 'РЭМ', 'ТУЗ']), 0.1, '#5a2a1c', { t: 0.022 });
      g.pop();
      // hadr trčí z vchodu
      patch(g, 3, 2, (u, v) => [lp(-0.17, 0.12, u), 0.07 - v * 0.05 + 0.02 * sin(u * 6), -0.08 + v * 0.26], HA, { both: true });
    });
    // stříška z prken a lepenky
    for (const d of [-1, 1]) {
      const A = (t: number, z: number, q = 0): V3 => [d * lp(0, W / 2 + 0.12, t), lp(H, y - 0.06, t) + q, z];
      for (let i = 0; i < 3; i++) {
        const c = dk(ST, r.f(0.75, 1.15)),
          P = [A(i / 3 - 0.02, 0.5, 0.04), A((i + 1.1) / 3, 0.5, 0.025), A((i + 1.1) / 3, -0.48, 0.025), A(i / 3 - 0.02, -0.48, 0.04)];
        d > 0 ? q4(g, P[0], P[1], P[2], P[3], c, dk(c, 0.8), dk(c, 0.8), c) : q4(g, P[1], P[0], P[3], P[2], dk(c, 0.8), c, c, dk(c, 0.8));
      }
      nos(g, A(0, 0.5), A(1.02, 0.5), 0.03, 0.09, '#d8cba8');
      nos(g, A(0, -0.48), A(1.02, -0.48), 0.03, 0.09, '#8f8468');
      nos(g, A(1.02, 0.5, 0), A(1.02, -0.48, 0), 0.05, 0.05, '#54452f');
    }
    nos(g, [0, H + 0.045, 0.52], [0, H + 0.045, -0.5], 0.1, 0.03, dk(ST, 0.72));
    g.pop();
    // řetěz od kruhu na boudě k misce
    const K = crv(
      [
        [0.03, 0.34, 0.3],
        [0.2, 0.06, 0.34],
        [0.42, 0.03, 0.2],
        [0.58, 0.03, 0.36],
        [0.78, 0.03, 0.3],
        [0.82, 0.03, 0.08]
      ],
      18
    );
    K.slice(0, -1).forEach((a, i) =>
      nos(g, a, add(a, sub(K[i + 1], a), 0.82), i % 2 ? 0.05 : 0.018, i % 2 ? 0.018 : 0.05, i % 3 ? '#8a8880' : '#6b5a48', { cap: false, e: -0.3 })
    );
    pipe(
      g,
      Array.from({ length: 9 }, (_, i) => [0.86 + cos((i / 8) * TAU) * 0.09, 0.03, 0.02 + sin((i / 8) * TAU) * 0.09] as V3),
      0.018,
      '#7a3a24',
      { seg: 3 }
    );
    // miska a kost
    g.push().t(0.45, 0, -0.2);
    rot(
      g,
      [
        [0.16, 0],
        [0.19, 0.03],
        [0.15, 0.11],
        [0.13, 0.11],
        [0.1, 0.05],
        [0, 0.045]
      ],
      p => (p[1] < 0.05 && Math.hypot(p[0], p[2]) < 0.11 ? C('#5c4630') : dk('#c4c9c4', 0.8 + p[1] * 2)),
      { seg: 10, e: -0.35 }
    );
    g.pop();
    g.push().t(0.74, 0.035, -0.3).ry(0.6);
    nos(g, [-0.09, 0, 0], [0.09, 0, 0], 0.03, 0.03, '#ded4b8');
    for (const x of [-0.1, 0.1]) for (const z of [-0.02, 0.02]) kv(g, x, -0.025, z, 0.045, 0.05, 0.04, '#e6dcc2', { plain: true });
    g.pop();
    trs(g, r, -0.92, 0.36, 0.26);
    trs(g, r, 0.12, -0.42, 0.3);
  },
  kurnik(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      D = worn(r.pick(['#a8553a', '#b5904e', '#6f969e', '#8a9a68']), 0.2, { s, rust: '#8a7a64', dirt: 0.3 }),
      W = 1.62,
      H = 1.14,
      y0 = 0.44,
      yF = 1.12,
      yB = 1.4,
      [c, e] = zar('#ffa94d', 0.7);
    g.push().t(-0.56, 0, -0.36);
    for (const x of [-0.72, 0.72])
      for (const z of [-0.48, 0.48]) nos(g, [x * 1.06, 0, z * 1.04], [x, y0 + 0.05, z], 0.085, 0.085, drev('#5f4e3c', s));
    kv(g, 0, y0 - 0.05, 0, W + 0.06, 0.07, H + 0.06, '#5a4836', { b: 0.01 });
    strana(g, W, H, 2, g => prkna(g, r, -W / 2, W / 2, () => yB, D, { y0, w: 0.16, hnij: 0.01 }));
    strana(g, W, H, 1, g => prkna(g, r, -H / 2, H / 2, x => lp(yF, yB, (x + H / 2) / H), D, { y0, w: 0.16, hnij: 0.01 }));
    strana(g, W, H, 3, g => prkna(g, r, -H / 2, H / 2, x => lp(yB, yF, (x + H / 2) / H), D, { y0, w: 0.16, hnij: 0.01 }));
    strana(g, W, H, 0, g => {
      prkna(g, r, -W / 2, -0.62, () => yF, D, { y0, w: 0.16, hnij: 0.01 });
      prkna(g, r, -0.24, W / 2, () => yF, D, { y0, w: 0.16, hnij: 0.01 });
      prkna(g, r, -0.62, -0.24, () => yF, D, { y0: 0.88, w: 0.16, tma: null, hnij: 0.01 });
      q4(
        g,
        [-0.62, y0, -0.05],
        [-0.24, y0, -0.05],
        [-0.24, 0.9, -0.05],
        [-0.62, 0.9, -0.05],
        on ? dk(c, 0.4) : '#0e0b09',
        undefined,
        on ? c : '#0e0b09',
        undefined,
        on ? e : 0
      );
      for (const x of [-0.64, -0.22]) nos(g, [x, y0, 0.02], [x, 1.06, 0.02], 0.045, 0.04, '#d8cba8');
      kv(g, -0.43, 0.87, 0.02, 0.36, 0.17, 0.02, '#d8cba8', { b: 0.006 });
      // okénko s pletivem
      g.push().t(0.3, 0.68, 0.004);
      q4(
        g,
        [-0.2, 0, 0],
        [0.2, 0, 0],
        [0.2, 0.28, 0],
        [-0.2, 0.28, 0],
        on ? dk(c, 0.7) : '#17120e',
        undefined,
        on ? c : '#201a14',
        undefined,
        on ? e : 0
      );
      for (let i = -3; i < 4; i++)
        for (const d of [-1, 1])
          ln(
            g,
            [Math.max(-0.2, Math.min(0.2, i * 0.07 - 0.1 * d)), 0, 0.006],
            [Math.max(-0.2, Math.min(0.2, i * 0.07 + 0.1 * d)), 0.28, 0.006],
            0.008,
            [0, 0, 1],
            '#8d8a7e'
          );
      for (const [a, b] of [
        [
          [-0.22, 0],
          [0.22, 0]
        ],
        [
          [-0.22, 0.28],
          [0.22, 0.28]
        ],
        [
          [-0.2, 0],
          [-0.2, 0.28]
        ],
        [
          [0.2, 0],
          [0.2, 0.28]
        ]
      ] as [V2, V2][])
        nos(g, [a[0], a[1], 0.015], [b[0], b[1], 0.015], 0.04, 0.03, '#d8cba8', { up: [0, 0, 1] });
      g.pop();
      // žebříček pro slepice
      const A: V3 = [-0.43, y0 - 0.02, 0.04],
        B: V3 = [-0.43, 0.02, 0.74];
      nos(g, A, B, 0.28, 0.03, '#8a6d4a', { n: 2 });
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6;
        nos(g, [-0.56, lp(A[1], B[1], t) + 0.03, lp(A[2], B[2], t)], [-0.3, lp(A[1], B[1], t) + 0.03, lp(A[2], B[2], t)], 0.03, 0.025, '#5f4a34');
      }
    });
    // vlnitá pultová stříška, na ní plechový kohout
    const R = (u: number, t: number, q = 0): V3 => [
        lp(-W / 2 - 0.12, W / 2 + 0.12, u),
        lp(yF - 0.02, yB + 0.06, t) + q,
        lp(H / 2 + 0.17, -H / 2 - 0.1, t)
      ],
      Q = worn('#8d938c', 0.42, { s });
    patch(
      g,
      18,
      3,
      (u, v) => R(u, v, 0.06 + (Math.round(u * 18) % 2 ? 0.022 : 0)),
      (p, u) => dk(Q(p), 0.8 + 0.35 * nz(Math.floor(u * 3) * 3.3, s)),
      { flat: true }
    );
    patch(g, 3, 1, (u, v) => R(u, v, 0.02), '#2b241e', { flat: true, flip: true });
    for (const t of [0.06, 0.94]) nos(g, R(0, t, 0.02), R(1, t, 0.02), 0.05, 0.06, '#5a4836');
    g.push()
      .t(0.2, 1.5, -H / 2 - 0.04)
      .ry(0.5);
    nos(g, [0, -0.1, 0], [0, 0.04, 0], 0.035, 0.035, TM);
    ext(
      g.push().t(0, 0.03, 0.01),
      [
        [-0.03, 0],
        [0.05, 0],
        [0.12, 0.07],
        [0.15, 0.16],
        [0.19, 0.24],
        [0.24, 0.22],
        [0.2, 0.28],
        [0.19, 0.33],
        [0.12, 0.33],
        [0.1, 0.24],
        [0.02, 0.17],
        [-0.08, 0.18],
        [-0.16, 0.32],
        [-0.26, 0.31],
        [-0.29, 0.2],
        [-0.2, 0.17],
        [-0.17, 0.07]
      ],
      0.02,
      p => (p[1] > 0.27 && p[0] > 0.05 ? C('#c23a24') : mx('#c98f34', '#7a4a20', sst(0.0, -0.25, p[0]))),
      '#5a3a1c',
      { e: -0.3 }
    );
    g.pop();
    g.pop();
    // hnízdní budky na boku
    strana(g, W, H, 1, g => {
      kv(g, 0.05, 0.56, 0.12, 0.86, 0.26, 0.24, D, { b: 0.012 });
      nos(g, [-0.42, 0.88, 0.13], [0.52, 0.88, 0.13], 0.34, 0.03, '#5a4836', { up: [0, 1, 0.45] });
    });
    g.pop();
    // výběh z pletiva
    const px = 0.62,
      kx = 1.44,
      pl = (a: V3, b: V3) => {
        const L = len(sub(b, a)),
          n = Math.round(L / 0.17),
          h = 0.56,
          P = (t: number, y: number): V3 => [lp(a[0], b[0], t), y, lp(a[2], b[2], t)],
          N = nrm(crs(sub(b, a), [0, 1, 0]));
        for (let i = -4; i < n; i++)
          for (const d of [0, 1]) {
            const t0 = Math.max(0, i / n),
              t1 = Math.min(1, (i + 4) / n),
              y0 = ((t0 * n - i) / 4) * h,
              y1 = ((t1 * n - i) / 4) * h;
            ln(g, P(t0, d ? h - y0 : y0), P(t1, d ? h - y1 : y1), 0.011, N, '#8f8d82');
          }
        nos(g, P(0, h), P(1, h), 0.035, 0.035, '#7a6850', { cap: false });
      };
    pl([px, 0, 0.92], [kx, 0, 0.92]);
    pl([kx, 0, 0.92], [kx, 0, -0.9]);
    pl([px, 0, 0.92], [px, 0, 0.3]);
    for (const [x, z] of [
      [px, 0.92],
      [kx, 0.92],
      [kx, 0],
      [kx, -0.9],
      [px, 0.3]
    ])
      nos(g, [x, 0, z], [x, r.f(0.6, 0.68), z], 0.055, 0.055, '#6b5a46');
    // slepice a korýtko
    g.push().t(0.12, 0, 0.66).s(1.25, 1.25, 1.25);
    slepice(g, 0, 0, 0, r.f(-0.7, 0.3), '#d6d0c0');
    g.pop();
    g.push().t(1.03, 0, 0.36).s(1.2, 1.2, 1.2);
    slepice(g, 0, 0, 0, r.f(1.8, 3.2), '#b05a2a');
    g.pop();
    if (!SEZ.rost || on) slepice(g, -0.98, y0, 0.18, -1.4, '#c99a52', true);
    nos(g, [0.62, 0.05, 0.12], [0.92, 0.05, -0.02], 0.13, 0.08, '#8d938c');
    for (let i = 0; i < 7; i++)
      (g
        .push()
        .t(r.f(0.4, 1.3), 0.012, r.f(-0.7, 0.7))
        .ry(r() * 6),
        t3(g, [-0.05, 0, 0], [0.05, 0.01, 0.012], [0.04, 0, -0.012], '#e6dcc2'),
        g.pop());
    trs(g, r, -1.36, 0.5, 0.28);
  },
  vcelin(g, r) {
    const B = r.shuf([
        ['#d9a93a', '#e0c878'],
        ['#4f86a6', '#8fb4c0'],
        ['#d9d3bd', '#c25a34'],
        ['#6f9a5a', '#d9d3bd']
      ] as [string, string][]),
      d = r.int(0, 3);
    let k = 0;
    for (let i = 0; i < 4; i++) {
      g.push()
        .t(-1.1 + i * 0.735, 0, r.f(-0.06, 0.04))
        .ry(r.f(-0.13, 0.13));
      if (i == d) {
        // dlabaný úl ze špalku se slaměnou čapkou
        const s = r.f(0, 40);
        pipe(
          g,
          [
            [0, 0, 0],
            [0.01, 0.4, 0],
            [0, 0.78, 0]
          ],
          [0.24, 0.225, 0.21],
          p =>
            mx(
              dk('#7d6a54', 0.65 + 0.7 * nz(Math.atan2(p[2], p[0]) * 5 + s, p[1] * 1.6)),
              '#74804e',
              0.5 * sst(0.55, 0.8, nz2(p[0] * 3, p[1] * 3 + s, p[2] * 3))
            ),
          { seg: 9 }
        );
        g.push().t(0, 0.76, 0);
        rot(
          g,
          [
            [0.31, -0.07],
            [0.29, 0.02],
            [0.17, 0.2],
            [0.05, 0.3],
            [0.03, 0.37],
            [0, 0.38]
          ],
          (p, u) => dk('#c9a55c', 0.6 + 0.65 * nz(u * 34, p[1] * 2.2 + s)),
          { seg: 11, j: 0.1 }
        );
        rot(
          g,
          [
            [0.1, 0.25],
            [0.105, 0.275]
          ],
          '#6b4a2c',
          { seg: 8 }
        );
        g.pop();
        g.push().t(0, 0.3, 0.223);
        q4(g, [-0.035, 0, 0.012], [0.035, 0, 0.012], [0.035, 0.2, 0.01], [-0.035, 0.2, 0.01], '#120e0a');
        nos(g, [-0.1, -0.03, 0.05], [0.1, -0.03, 0.05], 0.1, 0.02, '#c9b48a');
        for (const y of [-0.12, 0.36]) nos(g, [-0.13, y, 0], [0.13, y, 0], 0.03, 0.04, '#5a4836');
        g.pop();
      } else {
        const [a, b] = B[k++];
        ul(g, r, a, b, r.int(1, 2), String(r.int(1, 9)));
      }
      g.pop();
    }
    // dýmák, plásty; v létě včely
    g.push().t(0.36, 0, 0.38);
    valec(g, [0, 0, 0], [0, 0.17, 0], 0.055, '#b0b4ae', 7);
    pipe(
      g,
      [
        [0, 0.17, 0],
        [0.01, 0.22, 0],
        [0.07, 0.27, 0]
      ],
      [0.055, 0.045, 0.018],
      '#9a9e98',
      { seg: 6 }
    );
    kv(g, -0.09, 0.02, 0, 0.05, 0.15, 0.1, '#7a4a2c');
    g.pop();
    if (SEZ.rost)
      for (let i = 0; i < 16; i++) {
        const q = 0.014;
        g.push()
          .t(r.f(-1.4, 1.4), r.f(0.4, 1.15), r.f(0.3, 0.49))
          .ry(PI / 4);
        q4(g, [-q, -q, 0], [q, -q, 0], [q, q, 0], [-q, q, 0], i % 3 ? '#e0a028' : '#2a1c0c');
        g.pop();
      }
    for (let i = 0; i < 4; i++) trs(g, r, -1.42 + i * 0.93, r.f(0.2, 0.4), 0.24, 4);
  },
  ruina_domu(g, r) {
    const s = r.f(0, 40),
      UH = '#26201c',
      kl = (a: V3, b: V3, R = 0.13) =>
        klada(g, a, b, R, s + a[0] * 3 + a[1], { seg: 6, kura: UH, rez: r.ch(0.4) ? '#6b4a30' : '#1a1512', uhel: true, n: 1 }),
      W = 3.55,
      D = 2.6;
    // podlaha z popela, základ z kamenů
    patch(
      g,
      12,
      9,
      (u, v) => [lp(-W, W, u), 0.06 + 0.12 * nz2(u * 5 + s, v * 4), lp(D, -D, v)],
      p =>
        mx(
          mx('#2b2622', '#6d6862', sst(0.45, 0.75, nz2(p[0] * 0.9 + s, p[2] * 0.9))),
          '#7a4a34',
          0.35 * sst(0.6, 0.8, nz2(p[0] * 1.7, p[2] * 1.7 + s))
        ),
      { j: 0.06 }
    );
    for (const S of [0, 1, 2, 3])
      strana(g, W * 2, D * 2, S, g => {
        const L = (S % 2 ? D : W) * 2,
          n = Math.round(L / 0.8);
        for (let i = 0; i < n; i++)
          (g
            .push()
            .t(-L / 2 + ((i + 0.5) / n) * L, 0, r.f(-0.04, 0.04))
            .ry(r.f(-0.12, 0.12)),
            chunk(g, 0.84, r.f(0.24, 0.34), 0.42, dk('#77716a', r.f(0.7, 1.15)), r, 0.2),
            g.pop());
      });
    // ohořelé sruby: v rozích se kříží, směrem do středu stěn ubývají
    const roh = (x: number, z: number, nx: number, nz_: number, vys: number, Lx: number, Lz: number) => {
      for (let i = 0; i < vys; i++) {
        const y = 0.38 + i * 0.24,
          t = i / vys,
          a = Lx * lp(1, 0.3, t) * r.f(0.8, 1.08),
          b = Lz * lp(1, 0.3, t) * r.f(0.8, 1.08);
        kl([x - nx * 0.26, y, z], [x + nx * a, y + r.f(-0.04, 0.02), z]);
        kl([x, y + 0.12, z - nz_ * 0.26], [x, y + 0.12 + r.f(-0.04, 0.02), z + nz_ * b]);
      }
    };
    roh(-W, -D, 1, 1, 8, 3.6, 2.8);
    roh(W, -D, -1, 1, 5, 2.4, 1.6);
    roh(-W, D, 1, -1, 3, 1.5, 1.2);
    roh(W, D, -1, -1, 2, 1.2, 1);
    // zárubeň dveří stojí sama
    for (const x of [0.75, 1.75])
      nos(g, [x, 0.2, D], [x + r.f(-0.05, 0.05), 2.25, D], 0.16, 0.18, p => mx(UH, '#0c0a09', sst(1, 2.2, p[1])), { n: 3 });
    nos(g, [0.6, 2.32, D], [1.95, 2.24, D], 0.18, 0.17, '#1a1512', { n: 2 });
    nos(g, [0.75, 0.32, D], [1.75, 0.32, D], 0.24, 0.1, '#4a3a2c');
    // zřícené trámy
    for (const [a, b] of [
      [
        [-3.3, 2.2, -2.3],
        [0.2, 0.3, 1.2]
      ],
      [
        [3.4, 1.5, -2.4],
        [1.3, 0.28, 0.9]
      ],
      [
        [-2.9, 0.34, 1.6],
        [-0.4, 0.3, 2.2]
      ],
      [
        [2.4, 0.3, 1.9],
        [3.3, 1.0, -0.3]
      ],
      [
        [-3.4, 1.0, 0.2],
        [-1.9, 0.25, 1.4]
      ]
    ] as [V3, V3][])
      nos(g, a, b, 0.17, 0.17, p => mx(UH, '#4d4037', 0.5 * nz2(p[0] * 2 + s, p[1] * 3, p[2] * 2)), { n: 3 });
    // ruská pec: bílá, očouzená, s ústím a ležením
    g.push().t(-0.75, 0.1, -0.75).ry(0);
    const BI = (p: V3): C3 =>
      mx(
        mx(
          dk('#d6cfbf', 0.8 + 0.3 * nz2(p[0] * 2 + s, p[1] * 2, p[2] * 2)),
          '#8a5a44',
          0.8 * sst(0.62, 0.7, nz2(p[0] * 1.6 + 5, p[1] * 1.6 + s, p[2] * 1.6))
        ),
        '#1a1613',
        0.75 * sst(0.55, 0.85, nz2(p[0] * 0.8 + s, p[1] * 0.45, p[2] * 0.8 + 3))
      );
    krabice(g, 2, 1.75, 0, 0.62, BI, { krok: 0.4 });
    krabice(g, 2, 1.75, 0.62, 1.55, BI, {
      krok: 0.36,
      cx: [[-0.45, 0.35], [], [], []],
      cy: [1.32],
      dira: (S, x, y) => S == 0 && x > -0.45 && x < 0.35 && y < 1.32
    });
    pn(g, [-1.06, 1.55, 0.94], [1.06, 1.55, 0.94], [1.06, 1.55, -0.94], [-1.06, 1.55, -0.94], 5, 4, BI);
    for (const S of [0, 1, 2, 3])
      strana(g, 2, 1.75, S, g => nos(g, [S % 2 ? -0.94 : -1.06, 1.5, 0.03], [S % 2 ? 0.94 : 1.06, 1.5, 0.03], 0.12, 0.11, BI, { n: 3 }));
    strana(g, 2, 1.75, 0, g => {
      g.push().t(-0.05, 0.62, 0);
      oblouk(g, 0.8, 0.7, { zed: BI, hl: 0.4, tma: '#0a0807', sklo: false, nx: 1, ny: 1, osteni: '#3a2a22', lem: '#8a5a44', lw: 0.1, n: 5 });
      g.pop();
      q4(g, [-0.62, 0.64, 0.02], [0.5, 0.64, 0.02], [0.5, 0.64, 0.26], [-0.62, 0.64, 0.26], '#5a5550');
      nos(g, [-0.66, 0.6, 0.13], [0.55, 0.6, 0.13], 0.28, 0.08, '#6b645a');
      q4(g, [-0.32, 0.12, 0.006], [0.22, 0.12, 0.006], [0.22, 0.44, 0.006], [-0.32, 0.44, 0.006], '#14100d');
      // zapomenutá konvice
      g.push().t(0.36, 0.64, 0.13);
      rot(
        g,
        [
          [0.09, 0],
          [0.11, 0.05],
          [0.07, 0.15],
          [0.02, 0.17],
          [0, 0.2]
        ],
        '#4f7f98',
        { seg: 8, e: -0.3 }
      );
      pipe(
        g,
        [
          [0.08, 0.05, 0],
          [0.17, 0.13, 0]
        ],
        [0.025, 0.014],
        '#4f7f98',
        { seg: 4 }
      );
      g.pop();
    });
    // komín z cihel, nahoře vylámaný
    const CI = (p: V3): C3 =>
      mx(
        dk('#9a5640', 0.72 + 0.5 * nz(Math.floor(p[1] / 0.15) * 1.7, Math.floor((p[0] + p[2]) / 0.3) * 2.3, s)),
        '#1c1613',
        0.7 * sst(3.4, 4.9, p[1]) + 0.35 * sst(0.5, 0.8, nz2(p[0] + s, p[1] * 0.5, p[2]))
      );
    g.push().t(-0.45, 1.55, -0.42);
    krabice(g, 0.86, 0.8, 0, 1.0, CI, { krok: 0.3, w1: 0.74, d1: 0.7 });
    krabice(g, 0.74, 0.7, 1.0, 3.05, CI, { krok: 0.29, dira: (S, x, y) => y > 2.75 && nz(x * 5 + S * 3, S, s) > 0.5 });
    krabice(g, 0.5, 0.46, 1.8, 3.02, '#100d0b', { krok: 1.3 });
    for (const [x, y, z] of [
      [-0.3, 3.05, -0.2],
      [0.2, 3.1, -0.26],
      [-0.28, 2.95, 0.24]
    ])
      kv(g, x, y, z, 0.24, 0.13, 0.14, dk('#9a5640', r.f(0.7, 1.1)), { plain: true, ry: r.f(-0.3, 0.3) });
    for (const S of [0, 1])
      strana(g, 0.74, 0.7, S, g => cihly(g, r, 9, -0.35, 0.35, 1.05, 2.7, ['#b5684c', '#7d4230', '#c27a58'], { w: 0.22, h: 0.08 }));
    g.pop();
    g.pop();
    // kostra železné postele
    g.push().t(2.35, 0.14, -1.2).ry(0.25);
    const PO = '#7a5a48';
    for (const [z, h] of [
      [-0.85, 0.95],
      [0.85, 0.72]
    ]) {
      pipe(
        g,
        [
          [-0.42, 0, z],
          [-0.42, h - 0.12, z],
          [-0.32, h, z],
          [0.32, h, z],
          [0.42, h - 0.12, z],
          [0.42, 0, z]
        ],
        0.028,
        PO,
        { seg: 4 }
      );
      for (const x of [-0.2, 0, 0.2]) nos(g, [x, 0.34, z], [x, h, z], 0.022, 0.022, PO, { cap: false });
    }
    for (const x of [-0.42, 0.42]) nos(g, [x, 0.36, -0.85], [x, 0.36, 0.85], 0.04, 0.05, PO, { cap: false });
    for (let i = 0; i < 6; i++) nos(g, [-0.42, 0.36, -0.7 + i * 0.28], [0.42, 0.36, -0.7 + i * 0.28], 0.02, 0.02, PO, { cap: false });
    g.pop();
    debris(g, r, 16, 2.9, 2, 0.26, ['#2a2320', '#94503a', '#1c1815', '#6d6862'], 0.1);
    for (let i = 0; i < 6; i++) trs(g, r, r.f(-3.4, 3.4), r.ch(0.5) ? 2.75 : -2.5, 0.4, 5);
  },
  jablon(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const s = r.f(0, 40),
      O = SEZ.rost,
      KU = (p: V3): C3 => {
        const k = dk('#6a5846', 0.62 + 0.75 * nz(Math.atan2(p[2], p[0]) * 3 + s, p[1] * 5));
        // vybílený kmen
        return p[1] < 0.95 + 0.06 * sin(p[0] * 40) && Math.hypot(p[0], p[2]) < 0.3
          ? mx(k, '#e4dfd0', 0.86 - 0.5 * sst(0.55, 0.8, nz2(p[0] * 9 + s, p[1] * 5, p[2] * 9)) - 0.5 * sst(0.16, 0, p[1]))
          : k;
      },
      naklon = r.f(-0.16, 0.16),
      T: V3[] = [
        [0, 0, 0],
        [naklon * 0.3, 0.45, 0.02],
        [naklon * 0.8, 0.9, -0.03],
        [naklon, 1.2, 0.02]
      ];
    if (o.broken) return pahyl(g, r, T, [0.2, 0.14, 0.13, 0.12], KU, 1.3);
    pipe(g, T, [0.2, 0.135, 0.125, 0.14], KU, { seg: 8 });
    const V: V3[][] = [],
      n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r.f(-0.3, 0.3) + s,
        L = r.f(0.85, 1.12),
        P = vetev(g, r, T[3], a, L, r.f(1.0, 1.45), 0.085, KU, { kr: 0.5, seg: 4, n: 3 });
      V.push(P);
      for (let k = 0; k < 2; k++)
        V.push(
          vetev(g, r, naOse(P, 0.45 + k * 0.25), a + (k ? 1 : -1) * r.f(0.6, 1.1), L * r.f(0.4, 0.6), r.f(0.35, 0.75), 0.035, KU, { n: 2, seg: 3 })
        );
    }
    const plna = SEZ.list > 0.05 || O == 1;
    if (!plna)
      for (const P of V)
        for (let k = 0; k < 5; k++) {
          const p = naOse(P, 0.4 + k * 0.14),
            a = r() * TAU,
            l = r.f(0.2, 0.42);
          proutek(g, p, [p[0] + cos(a) * l * 0.55, Math.min(3.15, p[1] + l), p[2] + sin(a) * l * 0.55], 0.022, a + 1.5, '#6b5848');
        }
    else {
      const kvet = O == 1,
        B: Cl[] = kvet ? ['#d9bec4', '#cfa3b0', '#dccfca', '#d6b4bd', '#8aa455'] : SEZ.barvy,
        k = kvet ? 1 : lp(0.45, 1, SEZ.list),
        vy = kvet ? '#a8848c' : SEZ.list > 0.6 ? undefined : null,
        lo = { barvy: B, l: (kvet ? [0.1, 0.18] : [0.13, 0.21]) as [number, number], vypln: vy };
      for (let i = 0; i < n; i++) {
        const p = naOse(V[i * 3], 0.95);
        listy(g, r, [p[0] * 0.86, Math.min(p[1], 2.42) - 0.05, p[2] * 0.86], [0.52, 0.42, 0.52], Math.round((kvet ? 33 : 24) * k), {
          ...lo,
          s: s + i * 3
        });
      }
      listy(g, r, [naklon, 2.62, 0], [0.62, 0.44, 0.62], Math.round((kvet ? 38 : 30) * k), { ...lo, dole: -0.2, s: s + 40 });
    }
    // jablka: v létě zelenkavá, na podzim červená i na zemi, v zimě pár zmrzlých
    const m = [6, 0, 9, 11][O];
    for (let i = 0; i < m; i++) {
      const p = naOse(V[(i * 3) % V.length], r.f(0.7, 1)),
        q = O ? 1.12 : 1;
      jablko(
        P_,
        [p[0] * q + r.f(-0.12, 0.12), Math.min(2.9, p[1] - (O ? r.f(0.1, 0.4) : 0.1)), p[2] * q + r.f(-0.12, 0.12)],
        O ? 0.075 : 0.06,
        O == 2 ? (i % 3 ? '#a9b04a' : '#c8553a') : O == 3 ? '#c22f1e' : '#a32a1c'
      );
    }
    if (O == 3) {
      spadane(g, r, 16, 1.25);
      for (let i = 0; i < 7; i++) jablko(g, [r.f(-1, 1), 0.05, r.f(-1, 1)], 0.065, i % 3 ? '#b8341f' : '#8a4a24');
    }
    if (O == 1) spadane(g, r, 12, 1.2, ['#d9bec4', '#cfa3b0']);
    for (let i = 0; i < 3; i++) trs(g, r, cos(i * 2 + s) * 0.24, sin(i * 2 + s) * 0.24, 0.26, 4);
  },
  borovice(g, r, o) {
    const s = r.f(0, 40),
      osa = (y: number): V3 => [(nz(y * 0.28 + s, 1) - 0.5) * 0.9 * (y / 9), y, (nz(y * 0.28 + s, 5) - 0.5) * 0.9 * (y / 9)],
      // dole šedá borka, výš rezavá
      KU = (p: V3): C3 =>
        dk(
          mx('#5f4f42', '#b5683a', sst(1.6, 4.6, p[1] + (nz(p[1] * 2 + s, Math.atan2(p[2], p[0])) - 0.5) * 1.5)),
          0.68 + 0.6 * nz(Math.atan2(p[2] - osa(p[1])[2], p[0] - osa(p[1])[0]) * 2.6 + s, p[1] * 3.2)
        ),
      H = 8.5;
    if (o.broken) return pahyl(g, r, [0, 0.3, 1.4, 2.8].map(osa), [0.36, 0.25, 0.21, 0.19], KU, 3);
    pipe(g, [0, 0.3, 1.5, 3, 4.5, 6, 7.3, H].map(osa), [0.36, 0.25, 0.21, 0.185, 0.16, 0.12, 0.075, 0.02], KU, { seg: 7 });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + s;
      pipe(
        g,
        [
          [cos(a) * 0.1, 0.28, sin(a) * 0.1],
          [cos(a) * 0.34, 0.06, sin(a) * 0.34],
          [cos(a) * 0.52, -0.02, sin(a) * 0.52]
        ],
        [0.11, 0.06, 0.02],
        KU,
        { seg: 4 }
      );
    }
    // suché pahýly na holém kmeni
    for (let i = 0; i < 7; i++) {
      const y = 1.9 + i * 0.42,
        p = osa(y);
      vetev(g, r, p, i * 2.4 + s, r.f(0.3, 0.75), r.f(-0.15, 0.1), 0.035, '#6b5848', { n: 2, seg: 3 });
    }
    // ploché vějíře chvojí na vodorovných větvích
    const jeh = SEZ.rost == 1 ? '#5f8048' : SEZ.rost == 2 ? '#4d7042' : SEZ.rost == 3 ? '#566c3a' : '#4a6a4e',
      m = 10;
    for (let i = 0; i < m; i++) {
      const t = i / (m - 1),
        y = lp(4.5, 8.1, t ** 0.9),
        a = i * 2.4 + s,
        L = lp(1.4, 0.4, t) * r.f(0.75, 1.2),
        P = vetev(g, r, osa(y), a, L, L * r.f(0.12, 0.35), lp(0.07, 0.035, t), KU, { n: 2, seg: 3 }),
        R = lp(0.95, 0.62, t) * r.f(0.88, 1.12);
      chvoj(g, r, add(P[2], [0, -0.04, 0]), R, jeh);
      if (i < 7) chvoj(g, r, add(P[1], [cos(a + 1.4) * R * 0.5, 0.1, sin(a + 1.4) * R * 0.5]), R * 0.72, dk(jeh, 0.88), 7);
    }
    chvoj(g, r, add(osa(H), [0, 0.02, 0]), 0.62, dk(jeh, 1.1));
    chvoj(g, r, add(osa(H), [0, 0.28, 0]), 0.32, dk(jeh, 1.25), 6);
    // šišky a jehličí u paty
    for (let i = 0; i < 5; i++)
      (g.push().t(cos(i * 2.4 + s) * r.f(0.35, 0.7), 0.02, sin(i * 2.4 + s) * r.f(0.35, 0.7)),
        blob(g, 0.045, 0.04, 0.06, '#5f4430', { seg: 5, n: 3 }),
        g.pop());
  },
  cypris(g, r, o) {
    const s = r.f(0, 40),
      k = r.f(0.92, 1.02),
      H = 7 * k,
      Z = SEZ.rost == 1 ? '#4a6b3c' : SEZ.rost == 0 ? '#3a5540' : '#3f5f3a',
      KU = drev('#6b5a4a', s, 0.7);
    if (o.broken) {
      pahyl(
        g,
        r,
        [
          [0, 0, 0],
          [0.02, 0.8, 0],
          [0.05, 1.7, 0.03]
        ],
        [0.19, 0.14, 0.12],
        KU,
        1.8
      );
      return;
    }
    pipe(
      g,
      [
        [0, 0, 0],
        [0, 0.3, 0],
        [0.01, 0.8, 0]
      ],
      [0.2, 0.13, 0.12],
      KU,
      { seg: 7 }
    );
    const pr = (t: number) =>
        t < 0.14 ? lp(0.24, 0.42, t / 0.14) : t < 0.42 ? lp(0.42, 0.56, sst(0.14, 0.42, t)) : 0.56 * (1 - sst(0.42, 1.02, t)) ** 0.75,
      kym = (t: number) => (nz(t * 2.5 + s, 4) - 0.5) * 0.26 * t,
      n = 13,
      m = 11;
    // těleso s podélnými plameny větví
    patch(
      g,
      n,
      m,
      (u, v) => {
        const i = Math.round(u * n) % n,
          t = v,
          a = -(u * TAU + t * 1.1),
          q = Math.max(0.01, pr(t) * (0.86 + 0.42 * nz(i * 2.1 + s, t * 5)) * (i % 2 ? 0.88 : 1.06));
        return [cos(a) * q + kym(t), 0.42 + t * (H - 0.5), sin(a) * q + kym(t) * 0.6];
      },
      (p, u, v) => dk(Z, lp(0.55, 1.12, v) * (Math.round(u * n) % 2 ? 0.66 : 1.12) * (0.8 + 0.4 * nz(p[0] * 6 + s, p[1] * 2.2, p[2] * 6))),
      { wrap: true, j: 0.1 }
    );
    // odstávající špičky podél obrysu
    for (let i = 0; i < 130; i++) {
      const t = 0.02 + (i / 130) * 0.92,
        a = i * 2.4 + s,
        q = pr(t) * r.f(0.84, 1.02),
        y = 0.42 + t * (H - 0.5) - 0.1,
        h = r.f(0.35, 0.75),
        w = r.f(0.06, 0.12),
        x = cos(a) * q + kym(t),
        z = sin(a) * q + kym(t) * 0.6,
        c = dk(Z, r.f(0.85, 1.45));
      t3(
        g,
        [x + sin(a) * w, y, z - cos(a) * w],
        [x - sin(a) * w, y, z + cos(a) * w],
        [x + cos(a) * r.f(0.02, 0.12), Math.min(H, y + h), z + sin(a) * r.f(0.02, 0.12)],
        dk(c, 0.55),
        dk(c, 0.55),
        dk(c, 1.3)
      );
    }
    for (let i = 0; i < 6; i++) {
      const t = r.f(0.15, 0.6),
        a = r() * TAU;
      jablko(g, [cos(a) * pr(t) * 1.02 + kym(t), 0.42 + t * (H - 0.5), sin(a) * pr(t) * 1.02], 0.045, '#8a7a5a');
    }
    for (let i = 0; i < 3; i++) trs(g, r, cos(i * 2 + s) * 0.24, sin(i * 2 + s) * 0.24, 0.22, 4);
  },
  palma_venku(g, r, o) {
    const s = r.f(0, 40),
      dx = r.f(-0.3, 0.3),
      dz = r.f(-0.2, 0.2),
      H = r.f(3.75, 3.95),
      osa = (t: number): V3 => [dx * t * t, H * t, dz * t * t],
      KU = (p: V3): C3 =>
        dk(
          '#7d674e',
          (Math.floor(p[1] / 0.17 + 0.5 * nz(Math.atan2(p[2], p[0]) * 2 + 3, 1)) % 2 ? 0.72 : 1.1) *
            (0.8 + 0.4 * nz(p[0] * 7 + s, p[1] * 4, p[2] * 7))
        );
    if (o.broken) return pahyl(g, r, [0, 0.12, 0.35, 0.62].map(osa), [0.27, 0.2, 0.17, 0.16], KU, 2.5);
    // kmen s jizvami po listech
    const N = 12;
    pipe(
      g,
      Array.from({ length: N + 1 }, (_, i) => osa(i / N)),
      Array.from({ length: N + 1 }, (_, i) => (i ? lp(0.185, 0.14, i / N) + (i % 2 ? 0.022 : 0) : 0.28)),
      KU,
      { seg: 8 }
    );
    const T = osa(1),
      zi = SEZ.rost == 0,
      list = (az: number, zdvih: number, L: number, c: Cl, siroky: number) => {
        // oblouk řapíku a lístky do V na obě strany
        const n = 6,
          P = Array.from({ length: n + 1 }, (_, i) => {
            const t = i / n,
              d = L * (t - 0.12 * t * t);
            return [T[0] + cos(az) * d, T[1] + 0.12 + zdvih * L * t - (0.62 + zdvih * 0.55) * L * t * t, T[2] + sin(az) * d] as V3;
          }),
          S: V3 = [-sin(az), 0, cos(az)];
        for (let i = 0; i < n; i++)
          for (const q of [-1, 1]) {
            const w = siroky * sin(PI * ((i + 0.7) / (n + 0.6))) ** 0.7,
              a = P[i],
              b = P[i + 1],
              e = add(add(b, S, q * w), [cos(az) * 0.12, -w * 0.42, sin(az) * 0.12]),
              f = dk(c, r.f(0.78, 1.22)),
              M = add(add(a, S, q * w * 0.62), [0, -w * 0.16, 0]);
            q > 0
              ? (t3(g, a, M, b, dk(f, 0.8), f, dk(f, 0.9)), t3(g, b, M, e, dk(f, 0.9), f, dk(f, 1.35)))
              : (t3(g, a, b, M, dk(f, 0.8), dk(f, 0.9), f), t3(g, b, e, M, dk(f, 0.9), dk(f, 1.35), f));
          }
      },
      Z = zi ? ['#6f7a48', '#7d7a4a'] : ['#5d8044', '#6b8c48', '#527540'];
    // suché listy visí pod korunou
    for (let i = 0; i < 6; i++) list(i * 1.05 + s, -0.75, r.f(0.95, 1.25), dk('#a5814e', r.f(0.8, 1.1)), 0.2);
    for (let i = 0; i < 9; i++) list(i * 0.7 + s * 2, r.f(0.35, 0.55), r.f(1.7, 1.95), Z[i % Z.length], 0.36);
    for (let i = 0; i < 6; i++) list(i * 1.05 + s * 3, r.f(0.95, 1.2), r.f(1.35, 1.6), dk(Z[i % Z.length], 1.12), 0.3);
    // trs datlí a vláknitá hlava
    g.push().t(T[0], T[1] + 0.02, T[2]);
    blob(g, 0.24, 0.26, 0.24, p => dk('#8a6a42', 0.7 + 0.6 * nz(p[0] * 14 + s, p[1] * 6, p[2] * 14)), { seg: 8, n: 4, amp: 0.2, s });
    g.pop();
    if (SEZ.rost > 1)
      for (const a of [0.7, 2.5]) {
        const x = T[0] + cos(a + s) * 0.42,
          z = T[2] + sin(a + s) * 0.42;
        nos(g, [T[0], T[1] + 0.15, T[2]], [x, T[1] - 0.05, z], 0.035, 0.035, '#c98f34', { cap: false });
        (g.push().t(x, T[1] - 0.24, z),
          blob(g, 0.12, 0.23, 0.12, p => dk('#b5641f', 0.6 + 0.8 * nz(p[0] * 22 + s, p[1] * 22, p[2] * 22)), { seg: 6, n: 4, amp: 0.3, s: a }),
          g.pop());
      }
    for (let i = 0; i < 4; i++) trs(g, r, cos(i * 1.6 + s) * 0.27, sin(i * 1.6 + s) * 0.27, 0.24, 4);
  },
  moruse(g, r, o) {
    const s = r.f(0, 40),
      O = SEZ.rost,
      KU = (p: V3): C3 => {
        const a = Math.atan2(p[2], p[0]);
        return dk(mx('#6d5a48', '#a08a68', sst(0.62, 0.8, nz2(a * 1.4 + s, p[1] * 3))), 0.55 + 0.85 * nz(a * 3.4 + p[1] * 2.6 + s, p[1] * 1.6));
      },
      T: V3[] = [
        [0, 0, 0],
        [0.12, 0.35, 0.05],
        [0.02, 0.8, 0.14],
        [-0.14, 1.25, 0.02],
        [-0.02, 1.62, -0.08]
      ];
    if (o.broken) return pahyl(g, r, T, [0.42, 0.3, 0.27, 0.25, 0.24], KU, 1.8);
    // kroucený kmen s hřebeny
    const R = [0.44, 0.31, 0.26, 0.27, 0.31];
    patch(
      g,
      9,
      6,
      (u, v) => {
        const p = naOse(T, v),
          i = Math.min(3, Math.floor(v * 4)),
          q = lp(R[i], R[i + 1], v * 4 - i) * (1 + 0.24 * cos(u * TAU * 3 + v * 5 + s) + (nz(u * 7, v * 5, s) - 0.5) * 0.2),
          a = -u * TAU;
        return [p[0] + cos(a) * q, p[1], p[2] + sin(a) * q];
      },
      KU,
      { wrap: true, j: 0.06 }
    );
    // seříznuté pahorky, z každého trs prutů
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + s + r.f(-0.25, 0.25),
        L = r.f(0.55, 0.85),
        P = vetev(g, r, add(T[4], [0, -0.12, 0]), a, L, r.f(0.5, 0.95), 0.16, KU, { n: 2, seg: 5, kr: 0.6 }),
        p = P[2];
      g.push().t(p[0], p[1], p[2]);
      blob(g, 0.17, 0.15, 0.17, q => dk('#6d5a48', 0.6 + 0.8 * nz(q[0] * 11 + s, q[1] * 11, q[2] * 11)), { seg: 6, n: 3, amp: 0.4, s: i + s });
      g.pop();
      for (let k = 0; k < (SEZ.list > 0.05 ? 5 : 11); k++) {
        const b = a + r.f(-1.3, 1.3),
          l = r.f(0.6, 1.2),
          w = r.f(0.15, 0.6);
        const q: V3 = [p[0] + cos(b) * w, Math.min(3.95, p[1] + l), p[2] + sin(b) * w];
        proutek(g, p, q, 0.05, b + 1.5, O == 0 ? dk('#8a6f50', r.f(0.85, 1.2)) : '#6b5a44');
      }
      if (SEZ.list > 0.05)
        listy(g, r, [p[0] * 1.12, Math.min(3.35, p[1] + 0.45), p[2] * 1.12], [0.5, 0.44, 0.5], Math.round(12 + 26 * SEZ.list), {
          l: [0.15, 0.26],
          vypln: SEZ.list > 0.6 ? undefined : null,
          s: s + i
        });
    }
    if (SEZ.list > 0.5) listy(g, r, [0, 3.1, 0], [0.5, 0.42, 0.5], 30, { l: [0.15, 0.26], dole: 0, s });
    if (O == 2)
      for (let i = 0; i < 12; i++) (g.push().t(r.f(-0.8, 0.8), 0.02, r.f(-0.8, 0.8)), disc(g.rx(-PI / 2), 0.04, '#3a1428', { seg: 5 }), g.pop());
    if (O == 3) spadane(g, r, 22, 1.3, ['#c9a02c', '#b88a28', '#8f7a30']);
  },
  vrba(g, r, o) {
    const s = r.f(0, 40),
      O = SEZ.rost,
      KU = (p: V3): C3 => dk('#6f604c', 0.5 + 0.9 * nz(Math.atan2(p[2], p[0]) * 4 + s, p[1] * 1.7)),
      T: V3[] = [
        [0, 0, 0],
        [0.05, 0.4, 0.02],
        [-0.05, 1.2, 0.05],
        [0.06, 2.1, -0.04],
        [0.02, 2.7, 0.02]
      ];
    if (o.broken) return pahyl(g, r, T.slice(0, 4), [0.42, 0.3, 0.25, 0.23], KU, 2.2);
    pipe(g, T, [0.44, 0.29, 0.25, 0.23, 0.15], KU, { seg: 9 });
    const PR: Cl[] =
        O == 0
          ? ['#b5923e', '#a07c34', '#c4a04c']
          : O == 1
            ? ['#a3b350', '#b8b558', '#8fa546']
            : O == 2
              ? ['#5f7a3c', '#6f8a44', '#54703a']
              : ['#c4a03a', '#b08a30', '#a3963c'],
      n = 8;
    // hlavní větve se klenou jako vodotrysk
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + s,
        L = r.f(0.8, 1.15),
        y0 = r.f(2.1, 2.6);
      pipe(
        g,
        [0, 0.3, 0.65, 1].map(t => [T[3][0] + cos(a) * L * t, y0 + 2.5 * t - 1.0 * t * t, T[3][2] + sin(a) * L * t] as V3),
        [0.1, 0.07, 0.04, 0.012],
        KU,
        { seg: 4 }
      );
    }
    // závoje proutí: přes hřbet koruny ven a dolů
    const m = O ? 78 : 92;
    for (let i = 0; i < m; i++) {
      const a = i * 2.4 + r.f(-0.2, 0.2) + s,
        k = Math.sqrt((i + 0.5) / m),
        R1 = lp(0.55, 1.62, k) * r.f(0.88, 1.08),
        yT = lp(4.95, 3.7, k * k) + r.f(-0.18, 0.05),
        dol = r.f(0.45, 1.35) + (1 - k) * 0.7,
        c = dk(PR[r.int(0, 2)], r.f(0.78, 1.22)),
        w = (O ? r.f(0.075, 0.12) : 0.024) * 0.5,
        ux = -sin(a) * w,
        uz = cos(a) * w,
        P: V3[] = [
          [T[4][0] + cos(a) * R1 * 0.1, yT - 0.3, T[4][2] + sin(a) * R1 * 0.1],
          [cos(a) * R1 * 0.55, yT, sin(a) * R1 * 0.55],
          [cos(a) * R1 * 0.9, yT - 0.38, sin(a) * R1 * 0.9],
          [cos(a) * R1 * 1.03, lp(yT, dol, 0.55), sin(a) * R1 * 1.03],
          [cos(a) * R1 * 1.05, dol, sin(a) * R1 * 1.05]
        ],
        K = [0.55, 1.2, 1.1, 0.95, 1.3],
        S = [0.12, 1.2, 1.2, 1];
      for (let j = 0; j < 4; j++) {
        const A = P[j],
          B = P[j + 1],
          p = S[j],
          q = S[j + 1];
        if (j == 3) t3(g, [A[0] - ux * p, A[1], A[2] - uz * p], B, [A[0] + ux * p, A[1], A[2] + uz * p], dk(c, K[3]), dk(c, K[4]), dk(c, K[3]));
        else
          q4(
            g,
            [A[0] + ux * p, A[1], A[2] + uz * p],
            [A[0] - ux * p, A[1], A[2] - uz * p],
            [B[0] - ux * q, B[1], B[2] - uz * q],
            [B[0] + ux * q, B[1], B[2] + uz * q],
            dk(c, K[j]),
            undefined,
            dk(c, K[j + 1]),
            undefined
          );
      }
    }
    if (O == 3) spadane(g, r, 20, 1.5, PR);
    for (let i = 0; i < 3; i++) trs(g, r, cos(i * 2 + s) * 0.42, sin(i * 2 + s) * 0.42, 0.3, 4);
  },
  kukurice(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const O = SEZ.rost,
      s = r.f(0, 40),
      Z = ['#b89c62', '#7fa04a', '#5f8a36', '#b8954e'][O];
    for (let j = 0; j < 3; j++) {
      const z0 = -0.68 + j * 0.68;
      patch(
        g,
        7,
        2,
        (u, v) => [lp(-1.95, 1.95, u), v == 0.5 ? 0.09 + 0.05 * nz(u * 9 + s, j) : 0, z0 + (0.5 - v) * 0.42],
        p => dk('#4f3f2c', 0.7 + 0.6 * nz2(p[0] * 3 + s, p[2] * 5)),
        { j: 0.08 }
      );
      for (let i = 0; i < 8; i++) {
        const x = -1.76 + i * 0.5 + r.f(-0.07, 0.07),
          z = z0 + r.f(-0.05, 0.05),
          a0 = i * 1.9 + j * 2.3 + r.f(-0.4, 0.4);
        if (O == 1) {
          for (let k = 0; k < 4; k++) pas_list(g, [x, 0.06, z], a0 + k * 1.57, r.f(0.2, 0.3), r.f(0.2, 0.32), 0.12, 0.07, dk(Z, r.f(0.85, 1.2)));
          continue;
        }
        const zlom = O == 0 && r.ch(0.4),
          suchy = O != 2,
          h = (O == 0 ? r.f(1.2, 1.65) : r.f(1.62, 1.86)) * (zlom ? 0.55 : o.skl ? 0.62 : 1),
          b = r() * TAU,
          lx = cos(b) * 0.08,
          lz = sin(b) * 0.08,
          c = dk(Z, r.f(0.82, 1.15)),
          P = (t: number): V3 => [x + lx * t * t, 0.05 + h * t, z + lz * t * t];
        nos(g, P(0), P(1), 0.042, 0.042, p => dk(suchy ? '#a88a52' : '#7d9a48', 0.7 + 0.35 * (p[1] / 1.8)), { cap: false });
        if (zlom) {
          const T: V3 = [Math.max(-1.7, Math.min(1.7, P(1)[0] + cos(b) * 0.34)), h * 0.62, Math.max(-0.75, Math.min(0.75, P(1)[2] + sin(b) * 0.34))];
          nos(g, P(1), T, 0.034, 0.034, '#b0935a', { cap: false });
          pas_list(g, T, b, 0.2, 0.02, 0.24, 0.08, c);
        }
        const m = O == 0 ? 4 : 7;
        for (let k = 0; k < m; k++) {
          const t = lp(0.16, 0.92, (k + 0.3) / m);
          pas_list(
            g,
            P(t),
            a0 + k * PI + r.f(-0.5, 0.5),
            r.f(0.46, 0.66) * (O == 0 ? 0.72 : 1) * (1.1 - t * 0.35),
            O == 0 ? 0.03 : 0.2,
            O == 0 ? 0.36 : suchy ? 0.36 : 0.24,
            O == 0 ? 0.1 : 0.135,
            dk(c, r.f(0.85, 1.25))
          );
        }
        // klas s vousy a lata nahoře
        if (O > 1 || (O == 0 && r.ch(0.35))) {
          const q = P(0.52),
            e = a0 + 0.8,
            B: V3 = [q[0] + cos(e) * 0.05, q[1], q[2] + sin(e) * 0.05],
            T: V3 = [q[0] + cos(e) * 0.15, q[1] + 0.27, q[2] + sin(e) * 0.15];
          pipe(
            P_,
            [B, [lp(B[0], T[0], 0.4), lp(B[1], T[1], 0.45), lp(B[2], T[2], 0.4)], T],
            [0.025, 0.07, 0.016],
            p => (suchy ? mx('#dc8f1e', '#f0bc48', nz(p[1] * 40, p[0] * 40)) : mx('#9ab552', '#ecc545', sst(q[1] + 0.05, q[1] + 0.16, p[1]))),
            { seg: 4 }
          );
          if (!zlom && O > 0)
            for (let k = 0; k < 3; k++)
              proutek(
                P_,
                P(0.98),
                [P(1)[0] + cos(a0 + k * 2.1) * 0.12, 0.05 + h + r.f(0.12, 0.2), P(1)[2] + sin(a0 + k * 2.1) * 0.12],
                0.04,
                k + a0,
                suchy ? '#a8803c' : '#d6b45a'
              );
        }
      }
    }
  },
  slunecnice(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const O = SEZ.rost,
      s = r.f(0, 40),
      sm = 0.75 + r.f(-0.15, 0.15);
    for (let j = 0; j < 3; j++) {
      const z0 = -0.64 + j * 0.64;
      patch(
        g,
        6,
        2,
        (u, v) => [lp(-1.95, 1.95, u), v == 0.5 ? 0.08 + 0.05 * nz(u * 9 + s, j) : 0, z0 + (0.5 - v) * 0.4],
        p => dk('#4a3a28', 0.7 + 0.6 * nz2(p[0] * 3 + s, p[2] * 5)),
        { j: 0.08 }
      );
      for (let i = 0; i < 6; i++) {
        const x = -1.66 + i * 0.66 + (j % 2) * 0.12 - 0.04 + r.f(-0.07, 0.07),
          z = z0 + r.f(-0.06, 0.06),
          a0 = i * 2.1 + j;
        if (O == 1) {
          nos(g, [x, 0.03, z], [x, 0.26, z], 0.02, 0.02, '#8aa84e', { cap: false });
          for (let k = 0; k < 4; k++) pas_list(g, [x, 0.2, z], a0 + k * 1.57, 0.2, 0.06, 0.05, 0.13, dk('#7fa04a', r.f(0.85, 1.2)));
          continue;
        }
        const leto = O == 2,
          h = (leto ? r.f(1.3, 1.62) : r.f(1.1, 1.45)) * (O == 0 ? 0.9 : 1),
          c = leto ? '#6a8c3c' : O == 3 ? '#8f7f45' : '#7a664a',
          // v létě k slunci, od podzimu svěšené hlavy
          b = leto ? sm + r.f(-0.3, 0.3) : r() * TAU,
          hx_ = x + cos(b) * (leto ? 0.06 : 0.16),
          hz = z + sin(b) * (leto ? 0.06 : 0.16),
          H = leto ? h : h - 0.1;
        pipe(
          g,
          leto
            ? [
                [x, 0.04, z],
                [x, h * 0.6, z],
                [hx_, h - 0.02, hz]
              ]
            : [
                [x, 0.04, z],
                [x, h * 0.85, z],
                [x + cos(b) * 0.08, h, z + sin(b) * 0.08],
                [hx_, H, hz]
              ],
          leto ? 0.024 : 0.021,
          p => dk(c, 0.7 + 0.35 * p[1]),
          { seg: 3 }
        );
        const m = leto ? 5 : O == 3 ? 4 : 2;
        for (let k = 0; k < m; k++) {
          const y = h * lp(0.25, 0.85, (k + 0.5) / m);
          pas_list(
            g,
            [x, y, z],
            a0 + k * 2.4,
            r.f(0.26, 0.36),
            leto ? 0.08 : -0.02,
            leto ? 0.14 : 0.26,
            leto ? 0.24 : 0.12,
            dk(leto ? '#64883a' : c, r.f(0.8, 1.2))
          );
        }
        // terč: v létě zlaté plátky, později tmavý se semeny
        const R = leto ? r.f(0.135, 0.165) : 0.135,
          N: V3 = leto ? nrm([cos(b), 0.95, sin(b)]) : nrm([cos(b) * 0.75, -0.55, sin(b) * 0.75]),
          U = nrm(crs([0, 1, 0], N)),
          V = crs(N, U),
          q: V3 = [hx_, H, hz],
          B = (k: number, l: number, n = 0): V3 => add(add(add(q, U, cos(k) * l), V, sin(k) * l), N, n);
        if (leto) {
          for (let k = 0; k < 11; k++) {
            const e = (k / 11) * TAU + s;
            t3(
              P_,
              B(e - 0.36, R * 0.9),
              B(e + 0.36, R * 0.9),
              B(e + r.f(-0.1, 0.1), R * r.f(1.85, 2.15), 0.03),
              '#d9921c',
              '#d9921c',
              dk('#f2bb34', r.f(0.9, 1.1))
            );
          }
        } else if (O == 3)
          for (let k = 0; k < 7; k++) {
            const e = (k / 7) * TAU + s;
            t3(P_, B(e - 0.3, R * 0.9), B(e + 0.3, R * 0.9), B(e, R * 1.5, -0.08), '#8a6a2c', '#8a6a2c', '#c09a44');
          }
        for (let k = 0; k < 7; k++) {
          const e = (k / 7) * TAU,
            f = ((k + 1) / 7) * TAU;
          t3(P_, B(0, 0, 0.045), B(e, R, 0.01), B(f, R, 0.01), leto ? '#7a5224' : '#3a2c20', '#2e1e12', '#2e1e12');
          if (!leto) t3(P_, B(0, 0, -0.05), B(f, R, 0.01), B(e, R, 0.01), dk(c, 0.9), dk(c, 1.2), dk(c, 1.2));
        }
      }
    }
  },
  vinice(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const O = SEZ.rost,
      s = r.f(0, 40),
      KU = (p: V3): C3 => dk('#5a4636', 0.6 + 0.8 * nz(p[0] * 9 + s, p[1] * 5, p[2] * 9)),
      LI = SEZ.list;
    for (const x of [-1.9, 0, 1.9])
      (nos(g, [x, 0, 0], [x + r.f(-0.03, 0.03), 1.58, r.f(-0.03, 0.03)], 0.1, 0.1, drev('#8d7a60', s + x), { n: 2 }),
        nos(g, [x - 0.02, 1.36, -0.24], [x + 0.02, 1.36, 0.24], 0.05, 0.05, '#7d6b55'));
    for (const [y, z] of [
      [0.62, 0],
      [0.98, 0],
      [1.38, 0.2],
      [1.38, -0.2]
    ])
      for (const k of [-1, 0]) lano(g, [k * 1.9 - (k ? 0.08 : 0), y, z], [k * 1.9 + 1.9 + (k ? 0 : 0.08), y, z], 0.03, 0.009, '#8a867c', 2);
    const rev: V3[] = [];
    for (let i = 0; i < 4; i++) {
      const x = -1.44 + i * 0.96 + r.f(-0.08, 0.08),
        w = () => r.f(-0.07, 0.07);
      // kroucený kmínek a dvě ramena po drátech
      pipe(
        g,
        [
          [x, 0, 0],
          [x + w(), 0.2, w()],
          [x + w(), 0.42, w()],
          [x, 0.64, 0]
        ],
        [0.085, 0.055, 0.06, 0.055],
        KU,
        { seg: 4 }
      );
      for (const d of [-1, 1]) {
        const P: V3[] = [
          [x, 0.62, 0],
          [x + d * 0.2, 0.74 + w() * 0.5, w() * 0.4],
          [x + d * 0.44, 0.7, 0]
        ];
        pipe(g, P, [0.048, 0.034, 0.016], KU, { seg: 3 });
        for (let k = 0; k < 3; k++) {
          const a = naOse(P, 0.3 + k * 0.33),
            T: V3 = [a[0] + r.f(-0.1, 0.1), r.f(1.36, 1.56), (k % 2 ? 1 : -1) * r.f(0.1, 0.24)];
          rev.push(T);
          proutek(g, a, T, 0.035, r() * 3, O == 0 ? '#8a5f40' : '#6f5a3c');
        }
      }
    }
    if (O == 1 || LI > 0.05) {
      const jaro = O == 1,
        B: Cl[] = O == 3 ? ['#b5552a', '#c98a2c', '#8f3a24', '#a8963c'] : jaro ? ['#8fae48', '#a3ba58'] : SEZ.barvy,
        k = jaro ? 0.55 : Math.max(0.5, LI);
      for (let i = 0; i < 7; i++)
        listy(g, r, [-1.62 + i * 0.54, 1.2 + r.f(-0.05, 0.05), 0], [0.36, 0.38, 0.27], Math.round(26 * k), {
          barvy: B,
          l: jaro ? [0.08, 0.14] : [0.12, 0.19],
          vypln: k < 0.65 ? null : O == 3 ? '#4a2c1a' : undefined,
          dole: -0.8,
          s: s + i
        });
      // hrozny
      if (!jaro)
        for (let i = 0; i < 8; i++) {
          const x = -1.62 + i * 0.46 + r.f(-0.08, 0.08),
            z = (i % 3 ? 1 : -1) * r.f(0.24, 0.3),
            y = r.f(0.74, 0.9);
          P_.push().t(x, y, z);
          blob(
            P_,
            0.095,
            0.17,
            0.09,
            p => dk(O == 2 ? (i % 2 ? '#a3b84e' : '#6b3f7c') : '#62306e', 0.6 + 1.1 * nz(p[0] * 30 + i, p[1] * 30, p[2] * 30) + p[1]),
            { seg: 5, n: 3, amp: 0.3, s: i }
          );
          P_.pop();
        }
    }
    for (let i = 0; i < 6; i++) trs(g, r, -1.7 + i * 0.7, r.f(-0.25, 0.25), 0.22, 4);
    if (O == 3)
      for (let i = 0; i < 12; i++)
        (g
          .push()
          .t(r.f(-1.8, 1.8), 0.02, r.f(-0.45, 0.45))
          .ry(r() * 6),
          q4(g, [-0.07, 0, 0], [0, 0, 0.06], [0.07, 0.01, 0], [0, 0, -0.06], dk(i % 2 ? '#b5552a' : '#c98a2c', 0.85)),
          g.pop());
  },
  bavlnik(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const O = SEZ.rost,
      s = r.f(0, 40),
      K: Cl = O == 1 ? '#7fa04a' : O == 2 ? '#55753a' : O == 3 ? '#8a6a42' : '#6f5a44';
    for (let j = 0; j < 3; j++) {
      const z0 = -0.67 + j * 0.67;
      patch(
        g,
        7,
        2,
        (u, v) => [lp(-1.95, 1.95, u), v == 0.5 ? 0.13 + 0.05 * nz(u * 9 + s, j) : 0, z0 + (0.5 - v) * 0.52],
        p => dk('#7a5f42', 0.7 + 0.6 * nz2(p[0] * 3 + s, p[2] * 5)),
        { j: 0.08 }
      );
      for (let i = 0; i < 7; i++) {
        const x = -1.7 + i * 0.565 + r.f(-0.05, 0.05),
          z = z0 + r.f(-0.04, 0.04),
          h = O == 1 ? 0.26 : r.f(0.42, 0.56),
          a0 = i * 1.7 + j * 2;
        nos(g, [x, 0.1, z], [x, 0.12 + h, z], 0.03, 0.03, O == 2 ? '#6b6a3a' : '#5f4a36', { cap: false });
        if (O == 1) {
          for (let k = 0; k < 4; k++) pas_list(g, [x, 0.2 + k * 0.05, z], a0 + k * 2.4, 0.16, 0.06, 0.05, 0.12, dk(K, r.f(0.85, 1.2)));
          continue;
        }
        const V: V3[] = [];
        for (let k = 0; k < 5; k++) {
          const t = 0.3 + k * 0.15,
            a = a0 + k * 2.4,
            l = lp(0.27, 0.13, t),
            q: V3 = [x + cos(a) * l, 0.12 + h * t + 0.16, z + sin(a) * l];
          V.push(q);
          proutek(g, [x, 0.12 + h * t, z], q, 0.028, a + 1.5, O == 2 ? '#6b7a3c' : '#6b5238');
        }
        // listy: v létě hustý keř, na podzim pár zhnědlých
        const m = O == 2 ? 11 : O == 3 ? 4 : 0;
        for (let k = 0; k < m; k++) {
          const p = V[k % 5];
          pas_list(
            g,
            [lp(x, p[0], 0.4), p[1] - 0.12 + r.f(-0.08, 0.08), lp(z, p[2], 0.4)],
            a0 + k * 1.3,
            r.f(0.2, 0.27),
            0.05,
            O == 2 ? 0.06 : 0.16,
            O == 2 ? 0.2 : 0.12,
            dk(K, r.f(0.8, 1.25))
          );
        }
        // chomáče bavlny (v létě jen pár květů)
        const w = O == 3 ? 5 : O == 0 ? 3 : 1;
        for (let k = 0; k < w; k++) {
          const p = k < 4 ? V[4 - k] : ([x, 0.14 + h, z] as V3),
            R = O == 2 ? 0.055 : O == 0 ? 0.08 : r.f(0.12, 0.15),
            c = O == 2 ? (r.ch(0.6) ? '#efe2a8' : '#d98a9a') : O == 0 ? '#cfc6b2' : '#e2ddd0',
            od = P_.nor.length,
            T: V3 = [p[0], p[1] + R * 1.5, p[2]];
          // trojlaločný chomáč, vršek je i z dálky bílý
          const L3 = [0, 1, 2].map(e => {
            const a = e * 2.094 + a0,
              b = a + 2.094;
            return [
              [p[0] + cos(a) * R, p[1] + R * 0.55, p[2] + sin(a) * R],
              [p[0] + cos(b) * R, p[1] + R * 0.55, p[2] + sin(b) * R]
            ] as [V3, V3];
          });
          L3.forEach(([A, B], e) => t3(P_, T, B, A, dk(c, [0.98, 0.84, 1.02][e]), dk(c, [0.92, 0.7, 0.98][e]), dk(c, [0.92, 0.7, 0.98][e])));
          if (O > 1) svetly(P_, od);
          for (const [A, B] of L3) t3(P_, p, A, B, dk('#7a5a38', 0.8), dk(c, 0.72), dk(c, 0.72));
        }
      }
    }
  },
  cajovnik(g, r, o) {
    // co je sklizené, kreslí se do prázdna: ostatní zůstane, jak bylo
    const P_ = o.skl ? new GB(1) : g;
    const O = SEZ.rost,
      s = r.f(0, 40),
      T = O == 0 ? '#3f5f3c' : O == 1 ? '#56823c' : O == 2 ? '#467238' : '#4d6b38',
      SV = O == 1 ? '#a5c65a' : O == 2 ? '#86ad4a' : O == 3 ? '#8a9a4a' : '#5f7a4c';
    for (const [j, z0] of [
      [0, -0.53],
      [1, 0.53]
    ]) {
      // tmavé jádro řádku
      patch(
        g,
        8,
        4,
        (u, v) => {
          const k = Math.round(v * 4),
            e = Math.sqrt(1 - Math.abs(u * 2 - 1) ** 6);
          return [
            lp(-1.82, j ? 1.12 : 1.82, u),
            [0, 0.36, 0.62, 0.36, 0][k] * lp(0.6, 1, e) * (0.9 + 0.2 * nz(u * 8 + s, j)),
            z0 + [0.22, 0.29, 0, -0.29, -0.22][k] * e
          ];
        },
        p => dk(T, 0.3 + 0.35 * p[1]),
        { j: 0.08 }
      );
      // keře: seříznuté bochánky z listů, na temeni světlé výhonky
      for (let i = 0; i < (j ? 4 : 5); i++) {
        const x = -1.5 + i * 0.75 + r.f(-0.05, 0.05);
        listy(g, r, [x, 0.42, z0], [0.46, 0.4 + r.f(-0.03, 0.04), 0.41], 32, {
          barvy: [T, dk(T, 1.15), dk(T, 0.85)],
          l: [0.11, 0.18],
          dole: -0.85,
          vypln: null
        });
        for (let k = 0; k < 8; k++) {
          const a = k * 2.4 + i,
            q = 0.38 * Math.sqrt((k + 0.5) / 9),
            X = x + cos(a) * q,
            Z = z0 + sin(a) * q,
            Y = 0.42 + 0.36 * Math.sqrt(1 - q * q * 3);
          for (let m = 0; m < 2; m++) pas_list(P_, [X, Y - 0.03, Z], a + m * 2.6, r.f(0.09, 0.13), 0.06, 0.02, 0.055, dk(SV, r.f(0.85, 1.2)));
        }
      }
    }
    // zapomenutý koš na listí mezi řádky
    g.push().t(1.62, 0, 0.5).s(1.25, 1.25, 1.25).rz(r.f(-0.08, 0.08));
    rot(
      g,
      [
        [0.12, 0],
        [0.17, 0.12],
        [0.2, 0.3],
        [0.215, 0.31],
        [0.19, 0.3]
      ],
      (p, u, v) => dk('#c09a5c', (Math.round(u * 9) + Math.round(v * 4)) % 2 ? 0.75 : 1.15),
      { seg: 9 }
    );
    g.push().t(0, 0.27, 0);
    blob(g, 0.18, 0.1, 0.18, p => dk(SV, 0.6 + 0.8 * nz(p[0] * 19 + s, p[2] * 19)), { seg: 7, n: 3, amp: 0.3, s });
    g.pop();
    g.pop();
  },
  rakosi(g, r) {
    const O = SEZ.rost,
      s = r.f(0, 40),
      ST =
        O == 2
          ? ['#6f8f48', '#5f7f3e', '#83a052']
          : O == 1
            ? ['#8fa85a', '#b09a5a', '#7f9a4c']
            : O == 3
              ? ['#b0964e', '#9a9048', '#c2a65c']
              : ['#c4a870', '#ad8f58', '#d2ba86'];
    for (let i = 0; i < 74; i++) {
      const a = i * 2.4 + s,
        q = 0.84 * Math.sqrt((i + 0.5) / 74),
        x = cos(a) * q,
        z = sin(a) * q,
        h = r.f(0.95, 1.6) * (1.1 - q * 0.35),
        b = 0.6 + r.f(-0.5, 0.5),
        c = dk(ST[i % 3], r.f(0.75, 1.2)),
        T: V3 = [x + cos(b) * h * 0.14, h, z + sin(b) * h * 0.14];
      if (O == 0 && i % 7 == 0) {
        // zlomené stéblo
        proutek(g, [x, 0, z], [x + 0.03, h * 0.5, z], 0.05, a, c);
        proutek(g, [x + 0.03, h * 0.5, z], [x + cos(a + 2) * 0.45, h * 0.28, z + sin(a + 2) * 0.45], 0.05, a, c);
        continue;
      }
      proutek(g, [x, 0, z], T, 0.038, a, dk(c, 0.82));
      for (let k = 0; k < 2; k++)
        pas_list(
          g,
          [lp(x, T[0], 0.35 + k * 0.2), h * (0.35 + k * 0.2), lp(z, T[2], 0.35 + k * 0.2)],
          b + (k ? 1 : -1) * r.f(0.5, 1.4),
          r.f(0.25, 0.4),
          0.24,
          r.f(0.05, 0.2),
          0.045,
          c
        );
      // laty rákosu a doutníky orobince
      if (i % 4 == 1) {
        const y = Math.min(1.42, h * 0.9);
        nos(g, [T[0], y - 0.3, T[2]], [T[0], y + 0.34, T[2]], 0.014, 0.014, '#a08a54', { cap: false });
        pipe(
          g,
          [
            [T[0], y, T[2]],
            [T[0], y + 0.03, T[2]],
            [T[0], y + 0.24, T[2]],
            [T[0], y + 0.27, T[2]]
          ],
          [0.012, 0.036, 0.036, 0.01],
          '#6b3f22',
          { seg: 5 }
        );
      } else if (i % 4 == 3)
        for (let k = 0; k < 3; k++)
          proutek(g, T, [T[0] + cos(b + k - 1) * 0.16, h + r.f(0.04, 0.2), T[2] + sin(b + k - 1) * 0.16], 0.06, k, O == 2 ? '#7a5a5a' : '#b59a70');
    }
  },
  skala(g, r) {
    const s = r.f(0, 40),
      c = r.pick(['#8f887a', '#8a8580', '#97897a']),
      m = r.ch(0.5) ? 1 : -1;
    balvan(g, -0.58 * m, 0.5, -0.36, 1.26, 1.86, 1.04, s, c, { ry: 0.5, seg: 10, n: 8, rz: 0.1 * m });
    balvan(g, 0.84 * m, 0.38, -0.13, 1.0, 1.28, 0.98, s + 5, dk(c, 0.94), { ry: 1.4, seg: 9, n: 6, rz: -0.12 * m });
    balvan(g, -0.25 * m, 0.22, 0.88, 0.95, 0.72, 0.52, s + 9, dk(c, 1.06), { ry: 0.3, seg: 8, n: 5 });
    balvan(g, 1.4 * m, 0.12, 0.9, 0.46, 0.4, 0.42, s + 13, c, { seg: 7, n: 4 });
    balvan(g, -1.55 * m, 0.12, 0.72, 0.4, 0.36, 0.5, s + 17, c, { seg: 7, n: 4 });
    // suť u paty, zakrslá borovička nebo suchý keř ve spáře
    debris(g, r, 9, 1.75, 1.25, 0.24, [c, dk(c, 0.8)], 0);
    const x = 0.32 * m,
      y = 1.55,
      z = 0.12,
      KU = drev('#6b5644', s, 0.6),
      P: V3[] = [
        [x, y - 0.4, z],
        [x + 0.12 * m, y + 0.05, z + 0.1],
        [x + 0.34 * m, y + 0.38, z + 0.12],
        [x + 0.36 * m, y + 0.72, z + 0.1]
      ];
    pipe(g, P, [0.06, 0.05, 0.04, 0.02], KU, { seg: 5 });
    chvoj(g, r, P[3], 0.42, '#4d6b44', 8);
    chvoj(g, r, add(P[2], [0.2 * m, 0, 0.1]), 0.34, '#46633e', 7);
    for (let i = 0; i < 6; i++) trs(g, r, r.f(-1.8, 1.8), r.f(1.1, 1.4), 0.3, 5);
  },
  kamen_velky(g, r) {
    const s = r.f(0, 40),
      c = r.pick(['#8f8a80', '#86827c', '#948876']);
    balvan(g, 0, 0.38, -0.02, 0.96, 0.9, 0.86, s, c, { seg: 10, n: 7, mech: 0.9, rz: r.f(-0.12, 0.12) });
    balvan(g, 0.68, 0.1, 0.6, 0.34, 0.32, 0.3, s + 3, dk(c, 0.92), { seg: 7, n: 4 });
    balvan(g, -0.7, 0.06, 0.62, 0.24, 0.22, 0.26, s + 7, c, { seg: 6, n: 4 });
    // puklina a trsy
    for (let i = 0; i < 6; i++) trs(g, r, cos(i * 1.05 + s) * 0.86, sin(i * 1.05 + s) * 0.86, r.f(0.2, 0.36), 4);
    debris(g, r, 5, 0.9, 0.85, 0.13, [c, dk(c, 0.8)], 0);
  },
  jerab_vez(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZL = worn(r.pick(['#d9a238', '#d9a238', '#cf6a34', '#6f9cab']), 0.24, { s, f: 1.1 }),
      BE = zatek('#98948a', { s, f: 1.4 }),
      sm = r.f(-0.5, 0.5) + (r.ch(0.5) ? PI / 4 : (-3 * PI) / 4),
      yT = 20.6;
    // dráha: kolejnice, podvozky, portál
    for (const z of [-2.05, 2.05]) {
      for (let i = 0; i < 6; i++) kv(g, -2.1 + i * 0.84, 0, z, 0.24, 0.1, 0.8, dk('#4a3a2a', r.f(0.75, 1.15)), { plain: true });
      nos(g, [-2.48, 0.17, z], [2.48, 0.17, z], 0.08, 0.14, '#7a5a44', { n: 4, e: -0.2 });
      for (const x of [-1.75, 1.75]) {
        kv(g, x, 0.42, z, 1.1, 0.36, 0.3, ZL);
        for (const d of [-0.34, 0.34]) priruba(g, [x + d, 0.42, z], [0, 0, 1], 0.2, 0.18, '#3a3631', 9);
        nos(g, [x, 0.7, z], [x * 0.42, 1.55, z * 0.36], 0.22, 0.24, ZL, { n: 2 });
      }
      nos(g, [-1.75, 0.9, z], [1.75, 0.9, z], 0.16, 0.2, ZL, { n: 3 });
    }
    for (const x of [-1.75, 1.75]) nos(g, [x, 0.9, -2.05], [x, 0.9, 2.05], 0.16, 0.2, ZL, { n: 3 });
    valec(g, [0, 1.42, 0], [0, 1.7, 0], 1.05, '#4a4640', 14);
    for (const x of [-1.3, 1.3]) reflektorek(g, [x, 1.14, 2.14], [0, 14, 0], 0.17, on);
    // otočná plošina se závažím, navijáky a strojovnou
    g.push().ry(sm);
    kv(g, -0.4, 1.7, 0, 3.6, 0.2, 1.8, ZL);
    for (let i = 0; i < 5; i++)
      kv(g, -1.75, 1.9 + i * 0.34, 0, 0.8, 0.32, 1.75, p => BE([p[0] + i * 3, p[1], p[2]]), { b: 0.025, ry: r.f(-0.02, 0.02) });
    napis(
      g
        .push()
        .t(-1.35, 2.5, 0.1)
        .ry(PI / 2)
        .t(0, 0, 0.005),
      '35 Т',
      0.34,
      '#3a3631',
      { t: 0.06 }
    );
    g.pop();
    kv(g, -0.75, 1.9, 0.5, 0.7, 0.75, 0.6, '#5f6f66');
    valec(g, [-0.75, 2.2, -0.75], [-0.75, 2.2, -0.15], 0.24, '#3a3631', 9);
    // věž z příhradoviny
    const V = 0.62;
    mriz(g, mezi(roh(-V, V, -V, V, 1.9), roh(-V, V, -V, V, yT)), 13, 0.13, 0.085, ZL, { vzor: 'Z' });
    zebrik(g, [-0.32, 2.2, 0.2], [-0.32, yT - 0.4, 0.2], 0.36, 16, '#6b6860', [0, 0, 1]);
    for (const y of [8.2, 14.4]) kv(g, 0, y, 0, 1.2, 0.05, 1.2, '#5a5750', { plain: true });
    // kabina s okny, pootevřená dvířka
    g.push().t(0.35, yT - 2.3, 1.12);
    kv(g, 0, 0, 0, 1.35, 0.72, 0.98, worn('#c9c3b0', 0.22, { s }), { b: 0.05 });
    const [c, e] = zar('#ffc27a', 0.6),
      SK = (a: V3, b: V3, q: V3, d: V3) => q4(g, a, b, q, d, on ? dk(c, 0.6) : '#2a383e', undefined, on ? c : '#6f858c', undefined, on ? e : -0.9);
    SK([-0.62, 0.72, 0.47], [0.62, 0.72, 0.47], [0.62, 1.5, 0.47], [-0.62, 1.5, 0.47]);
    SK([0.66, 0.72, 0.45], [0.66, 0.72, -0.45], [0.66, 1.5, -0.45], [0.66, 1.5, 0.45]);
    SK([-0.66, 0.72, -0.45], [-0.66, 0.72, 0.45], [-0.66, 1.5, 0.45], [-0.66, 1.5, -0.45]);
    for (const x of [-0.64, 0, 0.64]) nos(g, [x, 0.7, 0.48], [x, 1.52, 0.48], 0.06, 0.05, '#c9c3b0', { cap: false });
    for (const z of [0, -0.46]) nos(g, [0.66, 0.7, z], [0.66, 1.52, z], 0.05, 0.06, '#c9c3b0', { cap: false });
    kv(g, 0, 1.5, 0, 1.5, 0.1, 1.12, '#8f3a28');
    g.pop();
    // hlava věže, výložník a protiváha na lanech
    const T: V3 = [0, 25.55, 0],
      el = o.broken ? -0.62 : 0.13,
      L = o.broken ? 11 : 14.6,
      J = (d: number, y = 0, z = 0): V3 => [0.7 + cos(el) * d - sin(el) * y, yT + 0.15 + sin(el) * d + cos(el) * y, z];
    mriz(g, mezi(roh(-V, V, -V, V, yT), roh(-0.1, 0.1, -0.1, 0.1, 25.4)), 4, 0.12, 0.08, ZL, { vzor: 'Z' });
    mriz(g, t => [J(L * t, 0, lp(0.5, 0.16, t)), J(L * t, 0, -lp(0.5, 0.16, t)), J(L * t, lp(0.85, 0.3, t), 0)], 12, 0.1, 0.065, ZL, { vzor: 'Z' });
    kv(g, ...J(L, -0.06), 0.3, 0.42, 0.42, ZL);
    // zadní vzpěra
    const Z: V3 = [-3.1, 23.4, 0];
    for (const z of [-0.45, 0.45]) nos(g, [-0.4, yT + 0.1, z], [Z[0], Z[1], z * 0.5], 0.12, 0.12, ZL, { n: 2, cap: false });
    for (const [t, z] of [
      [0.35, 0.35],
      [0.7, 0.2]
    ])
      nos(g, [lp(-0.4, Z[0], t), lp(yT + 0.1, Z[1], t), -z], [lp(-0.4, Z[0], t), lp(yT + 0.1, Z[1], t), z], 0.07, 0.07, ZL, { cap: false });
    const LA = '#2a2623';
    for (const z of [-0.12, 0.12]) {
      lano(g, add(T, [0, -0.1, z]), Z, 0.02, 0.028, LA, 1);
      lano(g, Z, [-2, 2, z * 3], 0, 0.028, LA, 1);
      if (!o.broken)
        (lano(g, add(T, [0, -0.1, z]), J(L * 0.96, 0.32, z), 0.15, 0.028, LA, 3),
          lano(g, add(T, [0, -0.2, z]), J(L * 0.52, 0.6, z), 0.08, 0.026, LA, 2));
      else lano(g, add(T, [0, -0.2, z]), J(L * 0.45, 0.6, z), 1.6, 0.026, LA, 4);
    }
    // kočka, hák a zapomenutý panel ve vzduchu
    const k = o.broken ? 0.5 : r.f(0.55, 0.78),
      A = J(L * k, -0.1),
      yH = o.broken ? A[1] - 4.5 : 10.4;
    kv(g, A[0], A[1] - 0.25, 0, 0.7, 0.26, 0.6, '#4a4640');
    for (const z of [-0.12, 0.12]) lano(g, [A[0], A[1] - 0.2, z], [A[0], yH + 0.5, z], 0, 0.026, LA, 1);
    kv(g, A[0], yH, 0, 0.3, 0.55, 0.36, worn('#c23a24', 0.3, { s }));
    pipe(
      g,
      [
        [A[0], yH, 0],
        [A[0] + 0.02, yH - 0.18, 0],
        [A[0] + 0.12, yH - 0.26, 0],
        [A[0] + 0.16, yH - 0.14, 0]
      ],
      0.035,
      LA,
      { seg: 4 }
    );
    if (!o.broken) {
      const y = yH - 1.6,
        b = r.f(-0.25, 0.25);
      for (const d of [-1, 1]) lano(g, [A[0], yH - 0.2, 0], [A[0] + d * 1.05 * cos(b), y + 0.02, -d * 1.05 * sin(b)], 0, 0.022, LA, 1);
      g.push()
        .t(A[0], y - 1.9, 0)
        .ry(b)
        .rz(0.03)
        .t(0, 0, 0.11);
      panel(g, 2.6, 1.9, 0.22, [[-0.35, 0.62, 1, 0.95]], zatek('#a9a598', { s, f: 2 }), '#77736a');
      g.pop();
    }
    // výstražné světlo nahoře a na špičce, světlomet pod výložníkem
    nos(g, [0, 25.4, 0], [0, 25.75, 0], 0.06, 0.06, ZL);
    svitidlo(g, 0, 25.86, 0, 0.2, '#ff2414', on, 1.7);
    svitidlo(g, ...J(L + 0.1, 0.55), 0.14, '#ff2414', on, 1.5);
    g.push()
      .t(...J(2.2, -0.2))
      .rx(PI / 2 - 0.3);
    pipe(
      g,
      [
        [0, 0, -0.14],
        [0, 0, 0.14]
      ],
      [0.12, 0.24],
      '#4a4640',
      { seg: 8 }
    );
    disc(g.push().t(0, 0, 0.12), 0.21, on ? zar('#ffe2b0', 1.1)[0] : '#6d7a7c', { seg: 8, e: on ? zar('#ffe2b0', 1.1)[1] : -0.8 });
    g.pop();
    g.pop();
    g.pop();
  },
  staveniste(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BE = zatek('#a09b8e', { s, f: 1.3, low: 0.4 }),
      AR = '#8a4a2a',
      X = [-3.6, -1.35, 0.9],
      Z = [-2.55, 1.05],
      vyz = (x: number, y: number, z: number, h: number) => {
        // výztuž trčící ze sloupu
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1]
        ])
          pipe(
            g,
            [
              [x + a * 0.11, y, z + b * 0.11],
              [x + a * 0.12, y + h * 0.55, z + b * 0.12],
              [x + a * 0.12 + r.f(-0.12, 0.12), y + h * r.f(0.85, 1.1), z + b * 0.12 + r.f(-0.12, 0.12)]
            ],
            0.018,
            AR,
            { seg: 3 }
          );
      };
    // základová deska, sloupy, průvlaky
    kv(g, -1.35, 0, -0.75, 5.1, 0.16, 4.2, BE, { b: 0.04 });
    for (const x of X) for (const z of Z) kv(g, x, 0.16, z, 0.34, 2.36, 0.34, BE, { b: 0.025 });
    for (const z of Z) nos(g, [X[0] - 0.17, 2.6, z], [X[2] + 0.17, 2.6, z], 0.34, 0.2, BE, { n: 5 });
    // stropní panely s dutinami; jeden chybí
    for (let i = 0; i < 5; i++) {
      const x = X[0] - 0.12 + 0.47 + i * 0.95;
      if (i == 3) continue;
      const dz = r.f(-0.05, 0.05);
      kv(g, x, 2.7, -0.75 + dz, 0.92, 0.22, 4.1, p => BE([p[0] + i * 5, p[1], p[2]]), { b: 0.015 });
      for (let k = 0; k < 4; k++) (g.push().t(x - 0.33 + k * 0.22, 2.8, 1.3 + dz + 0.004), disc(g, 0.07, '#1f1c18', { seg: 6 }), g.pop());
    }
    // horní patro: sloupy s armaturou, zadní stěna z panelů s okny
    const Y = 2.92;
    for (const [x, z, h] of [
      [X[0], Z[0], 2.2],
      [X[1], Z[0], 2.2],
      [X[2], Z[0], 1.5],
      [X[0], Z[1], 1.3],
      [X[1], Z[1], 0.5]
    ] as V3[])
      (kv(g, x, Y, z, 0.3, h, 0.3, BE, { b: 0.02 }), vyz(x, Y + h, z, h > 2 ? 0.75 : 0.95));
    vyz(X[2], Y - 0.02, Z[1], 1);
    const OB =
      (q: Cl) =>
      (p: V3): C3 =>
        p[2] < -0.05 ? C('#8a857a') : dk(q, 0.8 + 0.35 * nz2(p[0] * 2 + s, p[1] * 2));
    g.push().t((X[0] + X[1]) / 2, 0.16, Z[0] - 0.02);
    panel(g, 2, 2.3, 0.2, [[0, 0.85, 1.05, 1.1]], OB('#a9a598'), '#77736a');
    g.t(0, 2.78, 0);
    panel(g, 1.95, 2, 0.2, [[0.1, 0.75, 1, 1]], OB('#b0a996'), '#77736a');
    g.pop();
    g.push().t((X[1] + X[2]) / 2, 0.16, Z[0] - 0.02);
    panel(g, 2, 2.3, 0.2, [[0.2, 0, 0.85, 1.95]], OB('#a39e90'), '#77736a');
    g.pop();
    g.push()
      .t(X[0] - 0.02, 0.16, (Z[0] + Z[1]) / 2 - 0.35)
      .ry(PI / 2);
    panel(g, 2.5, 2.3, 0.2, [[0, 0.85, 1.2, 1.1]], OB('#9c978b'), '#77736a');
    g.pop();
    // schodiště v díře po chybějícím panelu
    for (let i = 0; i < 9; i++) kv(g, -0.36, 0.16 + i * 0.28, 0.85 - i * 0.27, 0.8, 0.28, 0.3, BE, { plain: true });
    // rudé heslo na hraně stropu, jeden roh povolil
    g.push().t(-1.35, 2.36, 1.36).rz(-0.018);
    plachta(
      g,
      [-2.3, 0, 0],
      [2.3, 0, 0.03],
      [2.3, 0.6, 0.01],
      [-2.3, 0.6, 0],
      12,
      3,
      p => dk('#a5301f', 0.75 + 0.4 * nz2(p[0] * 1.5 + s, p[1] * 3)),
      { pruves: 0, zah: 0.04, s }
    );
    napis(g.push().t(0, 0.16, 0.035), 'СДАДИМ В СРОК', 0.28, '#e8dcb8', { t: 0.05 });
    g.pop();
    g.pop();
    // lešení s prkny a žebřík
    for (const x of [1.4, 2.7]) for (const z of [-2.5, -1.4]) nos(g, [x, 0, z], [x, 4.4, z], 0.055, 0.055, '#8f8468', { cap: false, n: 2 });
    for (const y of [1.9, 3.8]) {
      for (const z of [-2.5, -1.4]) nos(g, [1.3, y, z], [2.8, y, z], 0.05, 0.05, '#7a7058', { cap: false });
      for (let i = 0; i < 4; i++)
        kv(g, 2.05, y + 0.03, -2.36 + i * 0.28, 1.6 + r.f(-0.1, 0.1), 0.045, 0.24, dk('#a08058', r.f(0.75, 1.15)), { plain: true });
    }
    nos(g, [1.4, 0, -1.4], [2.7, 1.9, -1.4], 0.045, 0.045, '#7a7058', { cap: false });
    nos(g, [2.7, 1.9, -1.4], [1.4, 3.8, -1.4], 0.045, 0.045, '#7a7058', { cap: false });
    zebrik(g, [2.72, 0, -0.85], [2.6, 3.98, -1.34], 0.42, 10, '#a08058', [1, 0, 0], 0.05);
    // míchačka, hromada písku, cihly na paletě, pytle cementu
    g.push().t(2.35, 0, 1.55).ry(-0.5).s(1.25, 1.25, 1.25);
    michacka(g, r, '#d97a28');
    g.pop();
    mound(g.push().t(3.05, 0, 0.35), 0.85, 0.7, 0.55, p => dk('#c9a56a', 0.72 + 0.5 * nz2(p[0] * 4 + s, p[2] * 4)), { s, seg: 12, n: 4, amp: 0.2 });
    g.pop();
    nos(g, [3.05, 0.35, 0.4], [3.35, 1.25, 0.05], 0.035, 0.035, '#9a7a50');
    kv(g, 0.35, 0, 2.2, 1.05, 0.1, 0.75, '#7a6248', { plain: true });
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < (j == 3 ? 2 : 4); i++)
        kv(
          g,
          -0.03 + i * 0.255,
          0.1 + j * 0.155,
          2.2 + r.f(-0.02, 0.02),
          0.245,
          0.145,
          0.7 - (j == 3 ? 0.35 : 0),
          dk(r.pick(['#a5553c', '#b5684a', '#8f4632']), r.f(0.85, 1.1)),
          { plain: true }
        );
    for (const [x, y, z, a] of [
      [-1.3, 0.12, 2.25, 0.1],
      [-0.72, 0.12, 2.35, -0.2],
      [-1.05, 0.32, 2.3, 0.3]
    ])
      (g.push().t(x, y, z).ry(a), pytel(g, 0.36, 0.13, 0.22, '#b5ab98', s + x, 8, 4), g.pop());
    // kolečko
    g.push().t(-2.75, 0, 2.2).ry(0.35);
    ext(
      g.push().t(0, 0.34, 0.27),
      [
        [-0.42, 0.28],
        [-0.28, 0],
        [0.22, 0],
        [0.42, 0.28]
      ],
      0.54,
      worn('#5f7a6c', 0.4, { s }),
      worn('#5f7a6c', 0.4, { s })
    );
    g.pop();
    (g.push().t(0.5, 0.17, 0), tyre(g, 0.17, 0.07, '#6b675e', { seg: 9 }), g.pop());
    for (const z of [-0.22, 0.22])
      (nos(g, [0.5, 0.18, z * 0.3], [-0.95, 0.5, z], 0.035, 0.035, '#4a4640', { cap: false }),
        nos(g, [-0.3, 0.34, z], [-0.36, 0, z], 0.035, 0.035, '#4a4640', { cap: false }));
    mound(g.push().t(-0.02, 0.6, 0), 0.34, 0.22, 0.1, '#8d897c', { s, seg: 8 });
    g.pop();
    g.pop();
    debris(g, r, 12, 3.6, 2.7, 0.2, ['#8b877b', '#a5553c', '#6d6a60'], 0);
    // lampy na drátě
    const LP: V3[] = [
      [X[0], 2.3, 1.42],
      [-1.3, 2.2, 1.45],
      [1.05, 2.3, 1.42]
    ];
    if (r.ch(0.5) || on) {
      lano(g, LP[0], LP[1], 0.12, 0.012, TM, 3);
      lano(g, LP[1], LP[2], 0.12, 0.012, TM, 3);
      for (const t of [LP[1], [-2.4, 2.18, 1.45] as V3, [0, 2.18, 1.45] as V3]) svitidlo(g, t[0], t[1] - 0.1, t[2], 0.075, '#ffc27a', on, 1.4);
    }
  },
  panely_hromada(g, r) {
    const s = r.f(0, 40),
      BE = (i: number) => zatek(['#a39e91', '#979286', '#aba598', '#9c968a'][i % 4], { s: s + i * 5, f: 1.8, k: 0.45 }),
      // každý stoh jiný: počet panelů, barva obkladu, strana s okny i s opřeným panelem
      N = r.int(2, 3),
      D = r.pick([
        ['#7f9ca0', '#94acae', '#c9c6b8', '#6d8c92'],
        ['#b8935a', '#cbb07c', '#d8cdb0', '#a5783e'],
        ['#7a9a78', '#97b08c', '#cfcdb8', '#5f8266'],
        ['#b0705a', '#c68d72', '#d8c8b4', '#98584a']
      ]),
      m = r.ch(0.5) ? 1 : -1,
      q = r.ch(0.5) ? 1 : -1,
      zrc = (L: V2[], k = q) => (k > 0 ? L : L.map(([x, y]) => [-x, y] as V2).reverse());
    for (const x of [-1.25, 1.25]) kv(g, x, 0, -0.28, 0.16, 0.12, 1.36, '#6b5642', { plain: true });
    for (let i = 3 - N; i < 4; i++) {
      const y = 0.12 + (i - 3 + N) * 0.28;
      g.push()
        .t(r.f(-0.08, 0.08), y, -0.28 + r.f(-0.04, 0.04))
        .ry(r.f(-0.02, 0.02));
      if (i < 3) {
        kv(g, 0, 0, 0, 3.7, 0.2, 1.4, BE(i), { b: 0.015 });
        for (const x of [-1.25, 1.25]) kv(g, x, 0.2, 0, 0.1, 0.08, 1.36, '#6b5642', { plain: true });
        // dutiny a kotevní oka na čele
        for (let k = 0; k < 6; k++)
          (g.push().t(-1.5 + k * 0.6, 0.1, 0.705),
            q4(g, [-0.1, -0.05, 0], [0.1, -0.05, 0], [0.1, 0.05, 0], [-0.1, 0.05, 0], '#3a362f', '#3a362f', '#25211c', '#25211c'),
            g.pop());
      } else {
        // horní panel leží lícem nahoru: okno a obklad z drobných dlaždic
        g.push()
          .t(0, 0.2, 0.7)
          .rx(-PI / 2);
        panel(
          g,
          3.7,
          1.4,
          0.2,
          [
            [-0.75 * m, 0.36, 1.05, 0.72],
            [1.05 * m, 0.36, 0.62, 0.72]
          ],
          p => mx(BE(3)(p), D[0], 0.25),
          '#7d796f'
        );
        tiles(
          g,
          26,
          10,
          (u, v) => [lp(-1.83, 1.83, u), lp(0.02, 1.38, v), 0.006],
          (i, k) => {
            const x = lp(-1.83, 1.83, (i + 0.5) / 26),
              y = lp(0.02, 1.38, (k + 0.5) / 10);
            if ((Math.abs(x + 0.75 * m) < 0.6 || Math.abs(x - 1.05 * m) < 0.4) && Math.abs(y - 0.72) < 0.43) return null;
            return nz(i * 1.7 + s, k * 1.9) < 0.2 ? null : D[Math.floor(nz(i * 5.3, k * 7.1, s) * 3.99)];
          },
          { j: 0.09 }
        );
        g.pop();
        for (const x of [-1.5, 1.5])
          pipe(
            g,
            arc(x, 0.18, 0.09, 0.1, PI - 0.1, 4).map(([a, b]) => [a, b, 0.55] as V3),
            0.014,
            '#8a4a2a',
            { seg: 3 }
          );
      }
      g.pop();
    }
    // odštípnutý panel opřený o stoh, z kraje trčí armatura
    g.push()
      .t(0.55 * q, 0.02, 0.86)
      .rx(N < 3 ? -0.26 : -0.2)
      .rz(-0.02);
    ext(
      g,
      zrc([
        [-1.2, 0],
        [1.25, 0],
        [1.25, 1.1],
        [0.7, 1.42],
        [0.2, 1.22],
        [-0.1, 1.42],
        [-1.2, 1.42]
      ]),
      0.16,
      BE(1),
      '#827d72',
      {
        holes: [
          zrc([
            [-0.75, 0.42],
            [0.15, 0.42],
            [0.15, 1.08],
            [-0.75, 1.08]
          ])
        ]
      }
    );
    napis(g.push().t(0.72 * q, 0.18, 0.006), r.int(2, 19) + '-' + r.int(1, 9), 0.18, '#8f3a28', { t: 0.035 });
    g.pop();
    for (const [a, y] of [
      [1.2, 1.12],
      [0.95, 1.24],
      [0.45, 1.3],
      [0.2, 1.22]
    ])
      for (const x of [a * q])
        pipe(
          g,
          [
            [x, y - 0.03, -0.08],
            [x + 0.05 * q, y + 0.14, -0.06],
            [x + r.f(-0.1, 0.18) * q, y + r.f(0.2, 0.3), r.f(-0.14, 0.04)]
          ],
          0.013,
          '#8a4a2a',
          { seg: 3 }
        );
    g.pop();
    debris(g, r, 6, 1.6, 0.9, 0.14, ['#8b877b', '#a39e91'], 0);
    trs(g, r, -1.75, 0.5, 0.3);
    trs(g, r, 1.8, 0.2, 0.26);
  },
  tabule_cti(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      CR = zatek('#a5301f', { s, k: 0.5, f: 2 }),
      ZL = '#d0a24a';
    // kamenný sokl, sloupky, rudé pole se stříškou
    kv(g, 0, 0, 0, 3.9, 0.16, 0.66, zatek('#8b877b', { s, f: 2 }), { b: 0.03 });
    for (const x of [-1.84, 1.84]) (kv(g, x, 0.16, 0, 0.13, 2.02, 0.16, '#8d8a7e'), valec(g, [x, 2.18, 0], [x, 2.24, 0], 0.09, ZL, 8));
    pn(g, [-1.78, 0.46, 0.05], [1.78, 0.46, 0.05], [1.78, 2.16, 0.05], [-1.78, 2.16, 0.05], 8, 4, CR);
    pn(g, [1.78, 0.46, -0.05], [-1.78, 0.46, -0.05], [-1.78, 2.16, -0.05], [1.78, 2.16, -0.05], 6, 3, '#6a5a48');
    for (const y of [0.46, 2.16]) nos(g, [-1.8, y, 0], [1.8, y, 0], 0.14, 0.06, ZL, { n: 3 });
    nos(g, [-1.96, 2.29, 0.0], [1.96, 2.29, 0.0], 0.36, 0.05, '#7d8480', { n: 4 });
    // nápis, hvězda jako tvar, ratolesti po stranách
    napis(g.push().t(0, 1.9, 0.058), 'НАШИ ЛУЧШИЕ', 0.18, '#e6bc62', { t: 0.038 });
    g.pop();
    for (const d of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = d * (1.36 + 0.05 * i),
          y = 1.86 + i * 0.036;
        t3(g, [x, y, 0.058], [x + d * 0.09, y - 0.01, 0.058], [x + d * 0.04, y + 0.09, 0.058], ZL, undefined, dk(ZL, 1.2));
      }
    // portréty: jen barevné siluety, někdo chybí, jeden je přetržený
    const PO = ['#8fa39a', '#b59a78', '#9a8fa3', '#a3ab8a', '#b0a08f', '#8698a8'],
      SI = ['#3a4a48', '#4f3a2c', '#443a4d', '#3f4a34', '#4a3f38', '#33404d'],
      chybi = r.int(0, 9),
      pretr = (chybi + r.int(2, 7)) % 10;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 5; i++) {
        const k = j * 5 + i,
          x = -1.4 + i * 0.7,
          y = 1.24 - j * 0.7,
          w = 0.23,
          h = 0.56;
        g.push()
          .t(x, y, 0.058)
          .rz(k == (pretr + 3) % 10 ? r.f(-0.08, 0.08) : 0);
        for (const [a, b, c, d] of [[-w - 0.03, -0.03, w + 0.03, h + 0.03]])
          q4(g, [a, b, 0], [c, b, 0], [c, d, 0], [a, d, 0], k == chybi ? '#8a2a1c' : '#d8ccaa');
        if (k == chybi) {
          q4(g, [-w, 0, 0.004], [w, 0, 0.004], [w, h, 0.004], [-w, h, 0.004], '#5f1f15', undefined, '#73261a');
          for (const [a, b] of [
            [-w, h],
            [w, h]
          ])
            kv(g, a, b - 0.02, 0.01, 0.03, 0.03, 0.02, '#c9c3b0', { plain: true });
        } else {
          const P = PO[(k * 7 + Math.floor(s)) % 6],
            S = SI[(k * 5 + Math.floor(s)) % 6],
            zena = nz(k * 3.7, s) > 0.5,
            m = k == pretr ? 0.3 : h;
          q4(g, [-w, 0, 0.004], [w, 0, 0.004], [w, m, 0.004], [-w, k == pretr ? 0.44 : m, 0.004], dk(P, 0.85), undefined, dk(P, 1.12));
          // ramena, hlava, vlasy nebo čepice
          const L: V2[] = [
            [-w * 0.86, 0],
            [w * 0.86, 0],
            [w * 0.74, 0.12],
            [w * 0.3, 0.19],
            [-w * 0.3, 0.19],
            [-w * 0.74, 0.12]
          ];
          for (let q = 1; q < 5; q++) t3(g, [L[0][0], L[0][1], 0.008], [L[q][0], L[q][1], 0.008], [L[q + 1][0], L[q + 1][1], 0.008], S);
          if (k != pretr) {
            if (zena) (g.push().t(0, 0.32, 0.01), disc(g, 0.125, dk(S, 0.75), { seg: 9, ry: 0.135 }), g.pop());
            (g.push().t(0, 0.3, 0.013), disc(g, 0.085, '#c9a184', { seg: 9, ry: 0.11 }), g.pop());
            if (!zena) q4(g, [-0.1, 0.35, 0.016], [0.1, 0.35, 0.016], [0.085, 0.43, 0.016], [-0.085, 0.43, 0.016], S);
          }
        }
        g.pop();
      }
    // zářivky pod stříškou, vyhaslé karafiáty u soklu
    const [c, e] = zar('#ffe2b0', 0.55);
    for (const x of [-0.95, 0.95])
      (kv(g, x, 2.22, 0.15, 1.3, 0.05, 0.07, '#c9c3b0', { plain: true }),
        nos(g, [x - 0.6, 2.205, 0.17], [x + 0.6, 2.205, 0.17], 0.05, 0.035, on ? c : '#8d9896', { e: on ? e : -0.4 }));
    for (let i = 0; i < 6; i++) {
      const x = 0.5 + i * 0.08 + r.f(-0.03, 0.03);
      nos(g, [x, 0.18, 0.3], [x + 0.1, 0.2, 0.12], 0.012, 0.012, '#4f6038', { cap: false });
      (g.push().t(x + 0.11, 0.22, 0.11), blob(g, 0.035, 0.03, 0.035, i % 3 ? '#b52a1c' : '#d8ccaa', { seg: 5, n: 3 }), g.pop());
    }
  },
  plakatovaci_sloup(g, r, o) {
    const s = r.f(0, 40),
      R = 0.405,
      on = !!o.on,
      BE = zatek('#a39a86', { s, f: 2.4, low: 0.5 });
    rot(
      g,
      [
        [0.48, 0],
        [0.48, 0.14],
        [0.44, 0.2],
        [R, 0.24],
        [R, 1.0],
        [R, 1.7],
        [R, 2.3],
        [0.45, 2.33],
        [0.49, 2.38],
        [0.48, 2.45],
        [0.4, 2.5],
        [0.34, 2.62],
        [0.18, 2.72],
        [0.05, 2.75],
        [0, 2.8]
      ],
      p =>
        p[1] > 2.32
          ? mx(
              dk('#6b7f74', 0.8 + 0.4 * nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)),
              '#7d4a2a',
              0.5 * sst(0.6, 0.75, nz2(p[0] * 3, p[1] * 3 + s, p[2] * 3))
            )
          : BE(p),
      { seg: 18 }
    );
    if (on) {
      const [c, e] = zar('#ffd9a0', 0.75);
      rot(
        g,
        [
          [0.44, 2.3],
          [0.455, 2.325]
        ],
        c,
        { seg: 18, e }
      );
    }
    // plakáty po obvodu: a0 = úhel středu, kresba v metrech
    const plakat = (a0: number, y0: number, w: number, h: number, bg: Cl, kr: (P: (x: number, y: number, z?: number) => V3) => void, roh: number) => {
      const q = r.f(-0.02, 0.02),
        z0 = R + 0.006 + r.f(0, 0.004),
        P = (x: number, y: number, z = 0): V3 => {
          const a = a0 + (x + y * q) / R,
            k = z0 + z;
          return [sin(a) * k, y0 + y * (h > 0.8 ? 1.1 : 1), cos(a) * k];
        };
      patch(
        g,
        6,
        3,
        (u, v) => {
          const k = roh && u > 0.8 && v > 0.95 ? 0.1 : 0;
          return P(lp(-w / 2, w / 2, u) - k * 0.6, v * h - k * 1.2, k * 0.8);
        },
        (p, u, v) => dk(bg, (0.82 + 0.3 * nz2(u * 3 + s + a0, v * 3)) * (0.9 + 0.15 * v))
      );
      kr(P);
    };
    const pol = (P: (x: number, y: number, z?: number) => V3, pts: V2[], c: Cl, z = 0.004) => {
        for (let i = 1; i < pts.length - 1; i++) t3(g, P(...pts[0], z), P(...pts[i], z), P(...pts[i + 1], z), c);
      },
      kruh = (x: number, y: number, R: number, n = 9): V2[] =>
        Array.from({ length: n }, (_, i) => [x + cos((i / n) * TAU) * R, y + sin((i / n) * TAU) * R]),
      text = (P: (x: number, y: number, z?: number) => V3, t: string, h: number, y: number, c: Cl) =>
        napis(g, t, h, c, { f: (x, q) => P(x * 0.74, y + q * 1.1, 0.006), t: h * 0.21, n: 2 });
    const K: ((a: number, y: number) => void)[] = [
      (a, y) =>
        plakat(
          a,
          y,
          0.62,
          0.98,
          '#b5301f',
          P => {
            // cirkus: paprsky, stan a míč
            for (let i = 0; i < 7; i++) {
              const b = 0.25 + i * 0.4;
              pol(
                P,
                [
                  [0, 0.34],
                  [cos(b) * 0.3, 0.34 + sin(b) * 0.5],
                  [cos(b + 0.2) * 0.3, 0.34 + sin(b + 0.2) * 0.5]
                ].map(([x, y]) => [x, Math.min(0.95, y)] as V2),
                '#d98a2c',
                0.003
              );
            }
            for (let i = 0; i < 6; i++)
              pol(
                P,
                [
                  [0, 0.78],
                  [-0.24 + i * 0.08, 0.36],
                  [-0.16 + i * 0.08, 0.36]
                ],
                i % 2 ? '#f0e4c4' : '#2f6a86'
              );
            pol(
              P,
              [
                [0, 0.78],
                [0, 0.88],
                [0.11, 0.83]
              ],
              '#f0c040'
            );
            text(P, 'ЦИРК', 0.2, 0.09, '#f5dc90');
          },
          1
        ),
      (a, y) =>
        plakat(
          a,
          y,
          0.6,
          0.94,
          '#1f5a66',
          P => {
            // kino: promítací kužel a filmový kotouč
            pol(
              P,
              [
                [-0.1, 0.62],
                [0.29, 0.9],
                [0.29, 0.36]
              ],
              '#e8c860',
              0.003
            );
            pol(P, kruh(-0.1, 0.62, 0.17, 12), '#17181a');
            for (let i = 0; i < 5; i++) pol(P, kruh(-0.1 + cos(i * 1.257) * 0.1, 0.62 + sin(i * 1.257) * 0.1, 0.035, 6), '#c9d0c4', 0.006);
            text(P, 'КИНО', 0.2, 0.08, '#f0e4c4');
          },
          0
        ),
      (a, y) =>
        plakat(
          a,
          y,
          0.6,
          1.0,
          '#d8cba6',
          P => {
            // divadlo: racek nad vlnou a měsíc
            pol(P, kruh(0.12, 0.76, 0.13, 11), '#c9502c', 0.003);
            pol(
              P,
              [
                [-0.26, 0.6],
                [-0.1, 0.72],
                [0, 0.62],
                [-0.06, 0.6]
              ],
              '#2a3a48'
            );
            pol(
              P,
              [
                [0, 0.62],
                [0.12, 0.74],
                [0.27, 0.66],
                [0.06, 0.58]
              ],
              '#2a3a48'
            );
            pol(
              P,
              [
                [-0.08, 0.6],
                [0.05, 0.62],
                [0.09, 0.54],
                [0, 0.55]
              ],
              '#3f5464'
            );
            for (let i = 0; i < 4; i++)
              pol(
                P,
                [
                  [-0.29 + i * 0.145, 0.36],
                  [-0.145 + i * 0.145, 0.36],
                  [-0.21 + i * 0.145, 0.44]
                ],
                '#4a7a8a'
              );
            text(P, 'ТЕАТР', 0.165, 0.1, '#2a3a48');
          },
          1
        ),
      (a, y) =>
        plakat(
          a,
          y,
          0.58,
          0.92,
          '#d9952c',
          P => {
            // džez: klávesy a nota
            for (let i = 0; i < 7; i++)
              pol(
                P,
                [
                  [-0.27 + i * 0.078, 0.32],
                  [-0.198 + i * 0.078, 0.32],
                  [-0.198 + i * 0.078, 0.6],
                  [-0.27 + i * 0.078, 0.6]
                ],
                '#f0e6cc',
                0.003
              );
            for (const i of [0, 1, 3, 4, 5])
              pol(
                P,
                [
                  [-0.215 + i * 0.078, 0.42],
                  [-0.17 + i * 0.078, 0.42],
                  [-0.17 + i * 0.078, 0.6],
                  [-0.215 + i * 0.078, 0.6]
                ],
                '#1f1a18'
              );
            pol(P, kruh(-0.06, 0.68, 0.055, 7), '#1f1a18');
            pol(
              P,
              [
                [-0.02, 0.68],
                [0.005, 0.68],
                [0.005, 0.88],
                [-0.02, 0.88]
              ],
              '#1f1a18'
            );
            pol(
              P,
              [
                [-0.02, 0.88],
                [0.005, 0.88],
                [0.13, 0.8],
                [0.13, 0.74]
              ],
              '#1f1a18'
            );
            text(P, 'ДЖАЗ', 0.18, 0.08, '#7a1f18');
          },
          0
        )
    ];
    const f0 = 0.785 + r.f(-0.16, 0.16),
      por = r.shuf([0, 1, 2, 3]);
    por.forEach((k, i) => K[k](f0 + i * 1.571, 1.2 + r.f(-0.04, 0.05)));
    // dole vývěsky s útržky, zbytky starých plakátů
    for (let i = 0; i < 9; i++) {
      const a = f0 + (i / 9) * TAU + r.f(-0.15, 0.15),
        y = r.f(0.42, 0.78),
        w = r.f(0.18, 0.32),
        h = r.f(0.22, 0.36),
        c = r.pick(['#e2dac2', '#d8cba6', '#c9d0c4', '#c2a88a', '#b5a07f']);
      plakat(
        a,
        y,
        w,
        h,
        c,
        P => {
          if (i % 3 == 0)
            for (let k = 0; k < 5; k++)
              pol(
                P,
                [
                  [-w / 2 + k * (w / 5) + 0.004, 0],
                  [-w / 2 + (k + 1) * (w / 5) - 0.006, 0],
                  [-w / 2 + (k + 1) * (w / 5) - 0.006, -0.09],
                  [-w / 2 + k * (w / 5) + 0.004, -0.09]
                ].map(([x, y]) => [x, k == 2 ? y * 0.1 : y] as V2),
                dk(c, 0.94)
              );
          if (i % 3 == 1)
            (pol(
              P,
              [
                [-0.05, h * 0.4],
                [0.05, h * 0.4],
                [0.05, h * 0.85],
                [-0.05, h * 0.85]
              ],
              '#4a4640'
            ),
              pol(
                P,
                [
                  [-w * 0.4, 0.05],
                  [w * 0.4, 0.05],
                  [w * 0.4, 0.075],
                  [-w * 0.4, 0.075]
                ],
                '#8f3a28'
              ));
          else
            for (let k = 0; k < 4; k++)
              pol(
                P,
                [
                  [-w * 0.38, h * 0.25 + k * 0.045],
                  [w * (0.38 - 0.1 * (k % 2)), h * 0.25 + k * 0.045],
                  [w * (0.38 - 0.1 * (k % 2)), h * 0.25 + k * 0.045 + 0.016],
                  [-w * 0.38, h * 0.25 + k * 0.045 + 0.016]
                ],
                '#6b665c'
              );
        },
        0
      );
    }
    trs(g, r, 0.3, 0.42, 0.18);
  },
  automat_voda(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      sl = (p: V3, R: number, h: number, plna: boolean) => {
        // fasetovaná sklenice
        g.push().t(p[0], p[1], p[2]);
        rot(
          g,
          [
            [R * 0.78, 0],
            [R * 0.8, h * 0.02],
            [R, h * 0.72],
            [R * 1.06, h * 0.74],
            [R * 1.06, h]
          ],
          (q, u) => dk('#c4dde0', Math.round(u * 8) % 2 ? 0.75 : 1.15),
          { seg: 8, flat: true, e: on ? 0.35 : -0.9 }
        );
        if (plna)
          rot(
            g,
            [
              [R * 0.95, h * 0.62],
              [0, h * 0.62]
            ],
            '#d9a24a',
            { seg: 8, e: -0.9 }
          );
        g.pop();
      },
      stroj = (x: number, c: Cl, c2: Cl, k: number) => {
        const N = worn(c, 0.2, { s: s + k * 9, low: 0.3 }),
          W = 0.88,
          D = 0.7,
          roz = !!o.broken && k == 0;
        g.push().t(x, 0, -0.08);
        rb(g, W, 1.78, D, 0.07, N, { t: 0.05, n: 2, m: 1, rows: 4 });
        kv(g, 0, 0, 0, W * 0.94, 0.08, D * 0.94, TM, { plain: true });
        g.t(0, 0, D / 2);
        // svítící štít s nápisem a kapkou
        const [sc, se] = zar(k ? '#ffc878' : '#8fd0e4', 0.34),
          od = on && !roz;
        q4(
          g,
          [-0.38, 1.36, 0.012],
          [0.38, 1.36, 0.012],
          [0.38, 1.68, 0.012],
          [-0.38, 1.68, 0.012],
          od ? dk(sc, 0.85) : dk(c2, 0.8),
          undefined,
          od ? sc : c2,
          undefined,
          od ? se : -0.4
        );
        for (const [a, b] of [
          [
            [-0.4, 1.35],
            [0.4, 1.35]
          ],
          [
            [-0.4, 1.69],
            [0.4, 1.69]
          ],
          [
            [-0.39, 1.35],
            [-0.39, 1.69]
          ],
          [
            [0.39, 1.35],
            [0.39, 1.69]
          ]
        ] as [V2, V2][])
          nos(g, [a[0], a[1], 0.015], [b[0], b[1], 0.015], 0.03, 0.03, '#c9ccc4', { up: [0, 0, 1], cap: false, e: -0.4 });
        napis(g.push().t(0, 1.45, 0.018), 'ВОДА', 0.15, k ? '#a52c1c' : '#1f4a6a', { t: 0.033, gap: 2.2 });
        g.pop();
        // nika se sklenicí
        const nx = -0.16;
        q4(
          g,
          [nx - 0.17, 0.72, 0.01],
          [nx + 0.17, 0.72, 0.01],
          [nx + 0.17, 1.2, 0.01],
          [nx - 0.17, 1.2, 0.01],
          '#15181a',
          undefined,
          on ? '#4a5f66' : '#2a3338',
          undefined,
          on ? 0.3 : 0
        );
        nos(g, [nx - 0.18, 0.71, 0.07], [nx + 0.18, 0.71, 0.07], 0.16, 0.035, '#b9bdb6', { e: -0.4 });
        for (const [a, b] of [
          [
            [nx - 0.18, 0.72],
            [nx - 0.18, 1.22]
          ],
          [
            [nx + 0.18, 0.72],
            [nx + 0.18, 1.22]
          ],
          [
            [nx - 0.18, 1.22],
            [nx + 0.18, 1.22]
          ]
        ] as [V2, V2][])
          nos(g, [a[0], a[1], 0.02], [b[0], b[1], 0.02], 0.035, 0.05, '#c9ccc4', { up: [0, 0, 1], cap: false, e: -0.4 });
        valec(g, [nx, 1.1, 0.06], [nx, 1.2, 0.06], 0.03, '#b9bdb6', 6);
        if (!roz) sl([nx, 0.73, 0.075], 0.07, 0.19, k == 1);
        // mincovník, knoflíky, ceník
        kv(g, 0.24, 0.92, 0.015, 0.2, 0.28, 0.03, '#c9ccc4', { b: 0.01 });
        q4(g, [0.225, 1.08, 0.036], [0.255, 1.08, 0.036], [0.255, 1.16, 0.036], [0.225, 1.16, 0.036], '#15120f');
        for (const [y, q] of [
          [1.02, '#c23a24'],
          [0.96, '#2f6a86']
        ] as [number, string][])
          (g.push().t(0.24, y, 0.036), disc(g, 0.026, q, { seg: 7 }), g.pop());
        q4(g, [0.13, 0.76, 0.012], [0.35, 0.76, 0.012], [0.35, 0.87, 0.012], [0.13, 0.87, 0.012], '#e2dac2');
        napis(g.push().t(0.24, 0.78, 0.016), k ? '3 К' : '1 К', 0.07, '#4a4640', { t: 0.016 });
        g.pop();
        // dolní dvířka s větráním
        for (let i = 0; i < 4; i++)
          q4(
            g,
            [-0.26, 0.24 + i * 0.07, 0.012],
            [0.26, 0.24 + i * 0.07, 0.012],
            [0.26, 0.27 + i * 0.07, 0.012],
            [-0.26, 0.27 + i * 0.07, 0.012],
            '#1f1b18'
          );
        if (roz) {
          // vypáčená dvířka: díra s trubkami
          q4(g, [-0.36, 0.14, 0.014], [0.36, 0.14, 0.014], [0.34, 0.62, 0.014], [-0.36, 0.62, 0.014], '#0f0d0c');
          pipe(
            g,
            [
              [-0.2, 0.16, 0.03],
              [-0.18, 0.4, 0.05],
              [0.05, 0.45, 0.04],
              [0.1, 0.6, 0.02]
            ],
            0.022,
            '#b5683a',
            { seg: 4 }
          );
          g.push().t(0.36, 0.1, 0.03).ry(-0.24).rz(0.12);
          kv(g, -0.33, 0, 0, 0.68, 0.48, 0.02, N, { plain: true });
          g.pop();
        }
        g.pop();
      };
    const BA = r.pick([
      ['#c3beac', '#b5382a'],
      ['#b5382a', '#c3beac'],
      ['#7fa3ac', '#b5382a'],
      ['#6f94a8', '#cfc4a0']
    ]);
    stroj(-0.48, BA[0], '#8fb4c0', 0);
    stroj(0.48, BA[1], '#e2d2a4', 1);
    louze(g, -0.55, 0.42, '#3a464a', s, -1, 0.012, 9);
    (g
      .push()
      .t(0.1, 0.035, 0.44)
      .rz(PI / 2 - 0.1)
      .ry(0.5),
      rot(
        g,
        [
          [0.035, 0],
          [0.05, 0.12]
        ],
        '#c4dde0',
        { seg: 6, flat: true, e: -0.8 }
      ),
      g.pop());
    for (let i = 0; i < 3; i++) trs(g, r, -0.95 + i * 0.95, -0.44, 0.2, 3);
  },
  rozhlas(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      D = drev(r.pick(['#7d6a55', '#96907f', '#6b5648']), s, 0.6),
      nk = r.f(-0.02, 0.02),
      yo = r.f(-0.45, 0.45);
    kv(g, 0, 0, 0, 0.42, 0.24, 0.42, zatek('#8b877b', { s, f: 3 }), { b: 0.04 });
    g.push().rz(nk);
    pipe(
      g,
      [
        [0, 0.1, 0],
        [0, 1.7, 0],
        [0, 3.3, 0],
        [0, 4.95, 0]
      ],
      [0.115, 0.105, 0.095, 0.085],
      D,
      { seg: 8, cap: true }
    );
    // příčka a plechové amplióny do stran
    const N = r.pick([
      ['#aab3ab', '#9aa59c', '#b5b8aa'],
      ['#8fa6b0', '#a3b0b0', '#8a9ca8'],
      ['#9aa37a', '#b5b8aa', '#8a946e']
    ]);
    for (const [i, a, y, k] of [
      [0, 0.62, 4.42, 1],
      [1, 2.75, 4.5, 0.92],
      [2, -1.35, 4.05, 0.92],
      [3, 0.2, 3.62, 0.78]
    ]) {
      g.push()
        .t(0, y, 0)
        .ry(a + yo + r.f(-0.15, 0.15))
        .rx(0.12)
        .s(k, k, k);
      nos(g, [0, 0, 0.05], [0, 0, 0.24], 0.05, 0.07, TM);
      const c = worn(N[i % 3], 0.2, { s: s + i * 7 });
      pipe(
        g,
        [
          [0, 0, 0.17],
          [0, 0, 0.2],
          [0, 0, 0.36],
          [0, 0, 0.38]
        ],
        [0.05, 0.12, 0.13, 0.07],
        '#5f6a62',
        { seg: 9 }
      );
      pipe(
        g,
        [
          [0, 0, 0.36],
          [0, 0, 0.5],
          [0, 0, 0.68],
          [0, 0, 0.8],
          [0, 0, 0.88],
          [0, 0, 0.895]
        ],
        [0.06, 0.085, 0.15, 0.25, 0.4, 0.405],
        c,
        { seg: 12 }
      );
      // vnitřek: tmavší k hrdlu, uprostřed kužel
      patch(
        g,
        12,
        3,
        (u, v) => {
          const q = [0.385, 0.24, 0.13, 0.05][Math.round(v * 3)],
            b = u * TAU;
          return [cos(b) * q, sin(b) * q, [0.89, 0.79, 0.66, 0.5][Math.round(v * 3)]];
        },
        (_, u, v) => dk(N[i % 3], [0.95, 0.55, 0.28, 0.12][Math.round(v * 3)]),
        { wrap: true }
      );
      pipe(
        g,
        [
          [0, 0, 0.5],
          [0, 0, 0.74],
          [0, 0, 0.78]
        ],
        [0.03, 0.055, 0],
        '#3a3631',
        { seg: 6 }
      );
      g.pop();
    }
    // skříňka zesilovače, kabel, stupačky, dráty
    kv(g, 0, 1.35, 0.15, 0.3, 0.42, 0.16, worn('#5f7268', 0.3, { s }), { b: 0.015 });
    q4(g, [-0.07, 1.5, 0.234], [0.07, 1.5, 0.234], [0, 1.68, 0.234], [0, 1.68, 0.234], '#d9a238');
    if (on) svitidlo(g, 0.09, 1.7, 0.24, 0.03, '#ff3a1c', true, 1.6);
    pipe(
      g,
      [
        [0.03, 1.77, 0.12],
        [0.06, 2.6, 0.13],
        [0.02, 3.5, 0.12],
        [0.05, 4.3, 0.1]
      ],
      0.016,
      TM,
      { seg: 3 }
    );
    for (let i = 0; i < 6; i++)
      nos(g, [i % 2 ? 0.08 : -0.24, 2.05 + i * 0.27, 0.02], [i % 2 ? 0.24 : -0.08, 2.05 + i * 0.27, 0.02], 0.025, 0.025, KOV, { cap: false });
    nos(g, [-0.42, 4.78, 0], [0.42, 4.78, 0], 0.07, 0.07, D);
    for (const x of [-0.36, 0.36]) valec(g, [x, 4.81, 0], [x, 4.94, 0], 0.035, '#d8d2c0', 6);
    lano(g, [-0.36, 4.9, 0], [-0.9, 4.45, -0.5], 0.05, 0.011, TM, 3);
    g.pop();
    trs(g, r, 0.26, 0.2, 0.26);
    trs(g, r, -0.25, 0.22, 0.22);
  },
  vlajky(g, r) {
    const s = r.f(0, 40),
      BE = zatek('#98938a', { s, f: 2 });
    kv(g, 0, 0, 0, 2.95, 0.2, 0.9, BE, { b: 0.05 });
    kv(g, 0, 0.2, 0, 2.6, 0.14, 0.56, BE, { b: 0.03 });
    const B = r.shuf([
      [p => (p[1] < 0.3 ? C('#5f7f96') : C('#a8321f'))],
      [() => C('#c2952f')],
      [p => (p[1] > 0.55 ? C('#3f6f8a') : p[1] > 0.4 ? C('#d8ccaa') : C('#8f3a2a'))]
    ] as ((p: V3) => C3)[][]);
    for (let i = 0; i < 3; i++) {
      const x = -1.12 + i * 1.12,
        nk = r.f(-0.02, 0.02) + (i == 2 ? 0.05 : 0),
        H = 5.75;
      g.push().t(x, 0.3, 0).rz(nk);
      pipe(
        g,
        [
          [0, 0, 0],
          [0, 0.5, 0],
          [0, H - 0.12, 0]
        ],
        [0.06, 0.045, 0.028],
        worn('#a8a598', 0.25, { s: s + i, low: 1 }),
        { seg: 6 }
      );
      (g.push().t(0, H - 0.08, 0), blob(g, 0.06, 0.07, 0.06, '#c9a03c', { seg: 6, n: 4 }), g.pop());
      kv(g, 0, 0, 0, 0.2, 0.1, 0.2, KOV);
      // lanko a vlajka; prostřední je nejpotrhanější
      nos(g, [0.05, 0.9, 0.03], [0.04, H - 0.2, 0.03], 0.01, 0.01, '#6b675e', { cap: false });
      g.push()
        .t(0.03, H - 0.24, 0.01)
        .ry(r.f(-0.5, -0.1));
      vlajka(g, 1.75, 1.2, B[i][0], s + i * 5, { trh: i == 1 ? 0.85 : 0.5 });
      g.pop();
      g.pop();
    }
    trs(g, r, -1.42, 0.42, 0.22);
    trs(g, r, 1.3, 0.44, 0.24);
  },
  mozaika_zed(g, r, o) {
    const s = r.f(0, 40),
      k = r.int(0, MOTIVY.length - 1),
      M = MOTIVY[k],
      on = !!o.on,
      BE = zatek('#a39d8e', { s, f: 1.3, low: 0.5 }),
      W = 7.3,
      H = 3.55,
      y0 = 0.42,
      op = o.broken ? 0.66 : 0.76,
      // opadaná místa: víc u spodku a v rozích
      dira: Dira = (x, y) => nz2(x * 0.75 + s, y * 0.75 + s * 2) * (1 + 0.14 * sst(0.7, 0, y) + 0.1 * sst(3, 3.7, Math.abs(x))) > op;
    lesk = on ? 0.06 : -0.25;
    kv(g, 0, 0, 0, 7.95, 0.2, 0.96, BE, { b: 0.05 });
    kv(g, 0, 0.2, 0, 7.6, 0.22, 0.7, BE, { b: 0.04 });
    kv(g, 0, y0, -0.04, W, H, 0.4, BE, { b: 0.05 });
    // betonový rám
    for (const x of [-W / 2 - 0.02, W / 2 + 0.02]) kv(g, x, y0, 0.02, 0.24, H + 0.2, 0.52, BE, { b: 0.03 });
    nos(g, [-W / 2 - 0.12, y0 + H + 0.1, 0.02], [W / 2 + 0.12, y0 + H + 0.1, 0.02], 0.56, 0.22, BE, { n: 6 });
    g.push().t(0, y0, 0.165);
    const nx = 46,
      ny = 22,
      f = (i: number, j: number): V3 => [
        lp(-W / 2 + 0.1, W / 2 - 0.1, i / nx) + (i && i < nx ? (nz(i * 1.3, j * 1.7, s) - 0.5) * 0.06 : 0),
        lp(0.02, H - 0.02, j / ny) + (j && j < ny ? (nz(i * 1.9, j * 1.1, s + 5) - 0.5) * 0.06 : 0),
        0
      ];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = lp(-W / 2 + 0.1, W / 2 - 0.1, (i + 0.5) / nx),
          y = lp(0.02, H - 0.02, (j + 0.5) / ny);
        if (dira(x, y)) continue;
        const c = dk(M.bg(x, y), 0.78 + 0.44 * r());
        q4(g, f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), c, undefined, undefined, undefined, lesk, 0);
      }
    M.kr(g, r, dira);
    g.pop();
    // zadní strana: nápis barvou, praskliny
    strana(g, W, 0.48, 2, g => {
      napis(g.push().t(0.4, y0 + 1.1, 0.006), 'МИР', 1.1, dk('#8f4a3a', 0.9), { t: 0.15 });
      g.pop();
      for (let i = 0; i < 5; i++)
        pas(g, [-3 + i * 1.4, y0 + 3.4], [-2.7 + i * 1.4 + r.f(-0.3, 0.3), y0 + 3.4 - r.f(0.6, 1.8)], 0.03, 0.005, '#4a443b');
    });
    // střepiny mozaiky a kamení u paty, světlomety
    for (let i = 0; i < 34; i++) {
      const x = r.f(-3.6, 3.6),
        c = dk(M.bg(x, r.f(0.3, 3)), r.f(0.8, 1.15));
      g.push()
        .t(x, 0.21 + (i % 3 ? 0 : 0.012), r.f(0.36, 0.46))
        .ry(r() * 6);
      q4(g, [-0.06, 0, 0.05], [0.05, 0, 0.06], [0.06, 0.012, -0.05], [-0.05, 0.01, -0.05], c, undefined, undefined, undefined, -0.2);
      g.pop();
    }
    const [c, e] = zar('#ffe2b0', 1);
    for (const x of [-2.4, 0, 2.4]) {
      g.push().t(x, 0.3, 0.4).rx(-0.75);
      pipe(
        g,
        [
          [0, 0, -0.1],
          [0, 0, 0.06]
        ],
        [0.05, 0.1],
        '#4a4640',
        { seg: 7 }
      );
      disc(g.push().t(0, 0, 0.05).rx(0), 0.085, on ? c : '#6d7a7c', { seg: 7, e: on ? e : -0.8 });
      g.pop();
      g.pop();
    }
    for (let i = 0; i < 5; i++) trs(g, r, -3.8 + i * 1.9, r.ch(0.5) ? 0.46 : -0.44, 0.26, 4);
  },
  stela_mesto(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      sy = r.int(0, SYMBOLY.length - 1),
      BE = zatek('#b0aa9a', { s, f: 1.4, low: 0.6 }),
      PR = r.pick(['#a5301f', '#2f6a86', '#c08a2c']);
    // sokl se záhonem
    kv(g, 0, 0, 0, 5.8, 0.24, 1.7, zatek('#8b877b', { s, f: 1.6 }), { b: 0.05 });
    kv(g, 0.95, 0.24, 0.42, 3.5, 0.18, 0.6, BE, { b: 0.03 });
    kv(g, 0.95, 0.38, 0.42, 3.3, 0.06, 0.42, '#4a3a2a', { plain: true });
    const Z = travni(),
      O = SEZ.rost;
    if (O) {
      // zelený polštář a v něm květy ve dvou pásech
      patch(
        g,
        13,
        2,
        (u, v) => [lp(-0.68, 2.58, u), 0.43 + (v == 0.5 ? 0.13 + 0.09 * nz(u * 14 + s, 3) : 0), 0.42 + (0.5 - v) * 0.46],
        p => dk(Z, 0.55 + 0.7 * nz2(p[0] * 5 + s, p[2] * 9)),
        { flat: true, j: 0.12 }
      );
      const F = [[], ['#d8482e', '#e6c04a'], ['#cf3f2a', '#ecdfca'], ['#c9702a', '#d9a63a']][O],
        od = g.nor.length;
      for (let i = 0; i < 24; i++) {
        const q = i % 2;
        if (r.ch(0.12)) continue;
        kvet(
          g,
          [lp(-0.56, 2.46, i / 23) + r.f(-0.03, 0.03), 0.56 - q * 0.05 + r.f(0, 0.05), 0.42 + (q ? 0.13 : -0.05) + r.f(-0.03, 0.03)],
          r.f(0.085, 0.11),
          F[q]
        );
      }
      svetly(g, od);
    } else
      for (let i = 0; i < 26; i++) {
        const x = 0.95 + r.f(-1.55, 1.55),
          z = 0.42 + r.f(-0.16, 0.16),
          h = r.f(0.12, 0.24);
        proutek(g, [x, 0.43, z], [x + r.f(-0.05, 0.05), 0.43 + h, z], 0.05, i, dk(Z, r.f(0.8, 1.2)));
      }
    // vodorovné křídlo s prázdnou deskou na nápis
    g.push().t(0.72, 0, -0.12);
    ext(
      g.push().t(0, 0, 0.2),
      [
        [-2.3, 0.66],
        [2.1, 0.78],
        [2.25, 1.98],
        [-2.3, 1.98]
      ],
      0.4,
      BE
    );
    g.pop();
    for (const x of [-1.4, 1.5]) kv(g, x, 0.2, 0, 0.5, 0.56, 0.3, BE, { b: 0.03 });
    pn(g, [-1.95, 0.88, 0.206], [1.95, 0.92, 0.206], [2.02, 1.84, 0.206], [-1.95, 1.84, 0.206], 8, 3, zatek('#3f5f6a', { s, f: 2, k: 0.4 }), {
      e: -0.2
    });
    for (const [a, b] of [
      [
        [-1.98, 0.86],
        [1.98, 0.9]
      ],
      [
        [-1.98, 1.86],
        [2.05, 1.86]
      ],
      [
        [-1.98, 0.86],
        [-1.98, 1.86]
      ],
      [
        [1.98, 0.9],
        [2.05, 1.86]
      ]
    ] as [V2, V2][])
      nos(g, [a[0], a[1], 0.215], [b[0], b[1], 0.215], 0.05, 0.04, '#b9b29c', { up: [0, 0, 1] });
    // jméno města: dlouhá se zlomí na dva řádky, písmo se zmenší tak, aby se vešlo
    if (o.txt) {
      const R = o.txt.length > 11 && /[ -]/.test(o.txt) ? o.txt.replace(/[ -]/, '|').split('|') : [o.txt],
        n = Math.max(...R.map(q => q.length)),
        h = Math.min(R.length > 1 ? 0.34 : 0.56, (3.7 * 6) / (n * 5.7));
      R.forEach((q, i) => {
        g.push().t(0.03, 1.37 - h / 2 + (R.length > 1 ? (i ? -0.24 : 0.24) : 0), 0.222);
        napis(g, q, h, on ? '#fff0c4' : '#e6dcc0', { t: h * 0.19, gap: 1.9, e: on ? 0.22 : 0 });
        g.pop();
      });
    }
    g.pop();
    // pylon s barevnými lamelami
    g.push().t(-1.95, 0.24, -0.05);
    ext(
      g.push().t(0, 0, 0.32),
      [
        [-0.62, 0],
        [0.62, 0],
        [0.42, 2.78],
        [-0.3, 2.78]
      ],
      0.64,
      BE
    );
    g.pop();
    for (let i = 0; i < 4; i++) {
      const t = lp(-0.7, 0.7, i / 3);
      nos(
        g,
        [t * 0.62 * 0.8, 0.12, 0.345],
        [0.06 + t * 0.36 * 0.8, 2.66, 0.345],
        0.1,
        0.06,
        p => dk(PR, 0.75 + 0.4 * nz2(p[0] * 4 + s, p[1] * 1.6)),
        { up: [0, 0, 1], n: 3 }
      );
    }
    kv(g, 0.06, 2.78, 0, 0.86, 0.1, 0.7, KOV);
    g.t(0.06, 2.86, 0);
    SYMBOLY[sy](g, zatek('#cfae5e', { s, f: 2.4, k: 0.35, spina: '#5a4a2a' }), on);
    g.pop();
    // reflektory
    const [c, e] = zar('#ffe2b0', 1);
    for (const x of [-1.1, 2.55])
      (g.push().t(x, 0.34, 0.66).rx(-0.6).ry(PI),
        pipe(
          g,
          [
            [0, 0, -0.08],
            [0, 0, 0.1]
          ],
          [0.1, 0.05],
          '#4a4640',
          { seg: 7 }
        ),
        disc(g.push().t(0, 0, -0.07).ry(PI), 0.085, on ? c : '#6d7a7c', { seg: 7, e: on ? e : -0.8 }),
        g.pop(),
        g.pop());
    for (let i = 0; i < 4; i++) trs(g, r, -2.8 + i * 1.85, r.ch(0.5) ? 0.9 : -0.86, 0.26, 4);
  },
  pomnik_raketa(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZU = zula('#8a7f78', s),
      TI = (p: V3): C3 =>
        mx(
          dk(
            '#b9bcb8',
            0.72 + 0.4 * nz(Math.floor(p[1] / 0.55) * 1.7 + s, Math.floor(p[2] * 2.2) * 2.3) + (Math.abs((p[1] / 0.55) % 1) < 0.1 ? -0.1 : 0)
          ),
          '#7d5a44',
          0.4 * sst(0.6, 0.8, nz2(p[0] * 1.4 + s, p[1] * 0.4, p[2] * 1.4))
        );
    // stupně, sokl s reliéfem
    kv(g, 0, 0, 0, 3.9, 0.18, 3.9, zatek('#8b877b', { s, f: 1.5 }), { b: 0.05 });
    kv(g, 0, 0.18, 0, 3.2, 0.2, 3.2, zatek('#98938a', { s: s + 3, f: 1.5 }), { b: 0.05 });
    g.push().t(-0.35, 0.38, 0);
    ext(
      g.push().t(0, 0, 0.92),
      [
        [-1.15, 0],
        [1.5, 0],
        [1.05, 0.95],
        [-0.95, 0.95]
      ],
      1.84,
      ZU
    );
    g.pop();
    // bronzový pás postav na čele soklu
    const BR = bronz(s);
    pn(g, [-0.95, 0.12, 0.93], [1.25, 0.12, 0.93], [0.98, 0.8, 0.93], [-0.85, 0.8, 0.93], 6, 2, p => dk(BR(p), 0.7), { e: -0.25 });
    for (let i = 0; i < 6; i++) {
      const x = -0.68 + i * 0.32,
        h = 0.4 + 0.08 * (i % 2);
      ext(
        g.push().t(x, 0.15, 0.965),
        [
          [-0.08, 0],
          [0.09, 0],
          [0.12, h * 0.62],
          [0.04, h * 0.76],
          [-0.05, h * 0.76],
          [-0.1, h * 0.6]
        ],
        0.03,
        BR,
        BR,
        { back: false, e: -0.25 }
      );
      g.pop();
      (g.push().t(x, 0.15 + h * 0.9, 0.96), disc(g, 0.055, BR, { seg: 7, e: -0.25 }), g.pop());
      nos(g, [x + 0.06, 0.15 + h * 0.6, 0.96], [x + 0.22, 0.15 + h * 0.95, 0.96], 0.035, 0.03, BR, { up: [0, 0, 1] });
    }
    g.pop();
    // stoupající oblouk: průřez s ostrou hranou, dole se rozšiřuje
    const osa = (t: number): V2 => [-0.75 + 2.25 * t ** 2.1, 1.3 + 7.85 * t],
      N = 13;
    patch(
      g,
      6,
      N,
      (u, v) => {
        const [x, y] = osa(v),
          w = 0.13 + 0.72 * (1 - v) ** 1.7,
          d = 0.12 + 0.62 * (1 - v) ** 1.5,
          i = Math.round(u * 6) % 6,
          P: V2[] = [
            [1, 0],
            [0.25, -1],
            [-0.72, -0.62],
            [-1, 0],
            [-0.72, 0.62],
            [0.25, 1]
          ];
        return [x + P[i][0] * d, y - P[i][0] * d * 0.36 * v, P[i][1] * w];
      },
      TI,
      { flat: true, wrap: true, e: -0.35, j: 0.05 }
    );
    // raketa na konci oblouku, míří po tečně
    const T = osa(1);
    g.push()
      .t(T[0] - 0.02, T[1] - 0.3, 0)
      .rz(-0.5);
    rot(
      g,
      [
        [0.14, 0],
        [0.2, 0.05],
        [0.27, 0.45],
        [0.27, 1.05],
        [0.2, 1.55],
        [0.09, 1.95],
        [0, 2.22]
      ],
      p => (p[1] > 1.45 ? mx('#b5301f', '#8f2a1c', nz(p[0] * 5, p[1] * 3)) : TI([p[0], p[1] * 1.7, p[2]])),
      { seg: 11, e: -0.4 }
    );
    for (let i = 0; i < 4; i++)
      (g.push().ry((i * PI) / 2 + 0.4),
        ext(
          g.push().t(0, 0, 0.025),
          [
            [0.2, 0.08],
            [0.6, -0.3],
            [0.56, 0.22],
            [0.27, 0.8]
          ],
          0.05,
          TI,
          TI,
          { e: -0.4 }
        ),
        g.pop(),
        g.pop());
    for (const y of [0.42, 1.0])
      rot(
        g,
        [
          [0.275, y],
          [0.29, y + 0.03],
          [0.275, y + 0.06]
        ],
        '#6d6f6c',
        { seg: 11 }
      );
    g.pop();
    // hvězda na soklu jen jako tvar, karafiáty, světlomety
    const [c, e] = zar('#ffe2b0', 1);
    for (const [x, z] of [
      [-1.45, 1.45],
      [1.45, 1.45],
      [1.45, -1.45]
    ]) {
      g.push().t(x, 0.44, z).ry(Math.atan2(-x, -z)).rx(-0.85);
      pipe(
        g,
        [
          [0, 0, -0.12],
          [0, 0, 0.1]
        ],
        [0.07, 0.15],
        '#4a4640',
        { seg: 8 }
      );
      disc(g.push().t(0, 0, 0.09), 0.13, on ? c : '#6d7a7c', { seg: 8, e: on ? e : -0.8 });
      g.pop();
      g.pop();
    }
    karafiaty(g, r, -0.1, 0.38, 1.3, 6);
    debris(g, r, 5, 1.7, 1.7, 0.16, ['#98938a', '#8a7f78'], 0.18);
    for (let i = 0; i < 5; i++) trs(g, r, i % 2 ? 1.93 : r.f(-1.6, 1.6), i % 2 ? r.f(-1.6, 1.6) : 1.93, 0.26, 4);
  },
  pomnik_tank(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZU = zula('#8f7d74', s),
      TK = worn('#5c6a45', 0.34, { s, f: 1.5, rust: '#6b4a34' }),
      sk = 0.15;
    kv(g, 0, 0, 0, 5.8, 0.16, 3.8, zatek('#8b877b', { s, f: 1.3 }), { b: 0.05 });
    kv(g, -0.1, 0.16, 0, 5, 0.16, 2.9, zatek('#9a9589', { s: s + 3, f: 1.3 }), { b: 0.05 });
    // šikmý žulový podstavec, stoupá k +X
    ext(
      g.push().t(0, 0.32, 1.12),
      [
        [-2.35, 0],
        [2.3, 0],
        [2, 1.66],
        [-2.25, 1.0]
      ],
      2.24,
      ZU
    );
    g.pop();
    pn(
      g,
      [-0.9, 0.62, 1.13],
      [0.9, 0.62, 1.13],
      [0.9, 1.3, 1.13],
      [-0.9, 1.15, 1.13],
      4,
      2,
      p => dk('#8a6a3e', 0.6 + 0.5 * nz2(p[0] * 3 + s, p[1] * 3)),
      { e: -0.3 }
    );
    for (let i = 0; i < 3; i++)
      nos(g, [-0.7, 0.76 + i * 0.13, 1.137], [0.7 - (i % 2) * 0.3, 0.76 + i * 0.13, 1.137], 0.05, 0.02, '#d0ab62', { cap: false, up: [0, 0, 1] });
    // tank
    g.push().t(-0.12, 1.65, 0).rz(sk);
    for (const q of [1, -1])
      (g
        .push()
        .t(0, 0, q * 1.12)
        .ry(q > 0 ? 0 : PI),
        pasovy(g, 4.05, 0.74, 0.38, 5, TK, s + q),
        g.pop());
    hranol(g, obd4(-1.6, 1.4, 0.74), obd4(-1.9, 1.95, 0.74), 0.26, 0.72, TK);
    // korba se zkosenými boky a čelem
    hranol(g, obd4(-1.95, 1.98, 1.14), obd4(-1.55, 1.08, 0.8), 0.76, 1.2, TK);
    for (const q of [-1, 1]) kv(g, 0, 0.75, q * 0.95, 4.0, 0.035, 0.42, TK, { plain: true });
    // žebra zádě, poklop řidiče, kulometná koule, světlomet, háky
    for (let i = 0; i < 6; i++) kv(g, -1.42 + i * 0.13, 1.2, 0, 0.07, 0.03, 1.1, dk('#3c4230', 0.9), { plain: true });
    const CL = (x: number, z: number): V3 => [lp(1.08, 1.98, x), lp(1.2, 0.76, x), z];
    q4(
      g,
      add(CL(0.5, 0.02), [0.02, 0.02, 0]),
      add(CL(0.5, -0.42), [0.02, 0.02, 0]),
      add(CL(0.08, -0.42), [0.02, 0.02, 0]),
      add(CL(0.08, 0.02), [0.02, 0.02, 0]),
      '#6d7b54',
      undefined,
      '#7c8a62'
    );
    (g.push().t(...CL(0.3, 0.42)),
      blob(g, 0.13, 0.13, 0.13, TK, { seg: 7, n: 4 }),
      pipe(
        g,
        [
          [0, 0, 0],
          [0.34, 0.03, 0]
        ],
        0.025,
        '#2f3227',
        { seg: 5 }
      ),
      g.pop());
    (g.push().t(1.5, 1.08, 0.74),
      pipe(
        g,
        [
          [-0.08, 0, 0],
          [0.08, 0, 0]
        ],
        [0.05, 0.1],
        TK,
        { seg: 7 }
      ),
      disc(
        g
          .push()
          .t(0.075, 0, 0)
          .ry(PI / 2),
        0.09,
        '#a9b8b8',
        { seg: 7, e: -0.8 }
      ),
      g.pop(),
      g.pop());
    for (const q of [-0.5, 0.5])
      pipe(
        g,
        arc(0, 0, 0.09, -1.4, 1.4, 4).map(([a, b]) => [1.93 + a, 0.6 + b, q] as V3),
        0.03,
        '#3c4230',
        { seg: 4 }
      );
    // věž
    const OSM = (k: number, dx = 0): V2[] =>
      (
        [
          [-0.8, 0.42],
          [-0.45, 0.66],
          [0.25, 0.68],
          [0.66, 0.4],
          [0.66, -0.4],
          [0.25, -0.68],
          [-0.45, -0.66],
          [-0.8, -0.42]
        ] as V2[]
      ).map(([x, z]) => [x * k + dx, z * k]);
    g.push().t(0.12, 0, 0).ry(-0.1);
    hranol(g, OSM(0.94), OSM(1.03), 1.2, 1.36, TK);
    hranol(g, OSM(1.03), OSM(0.74, -0.04), 1.36, 1.72, TK);
    telo(
      g
        .push()
        .t(0.68, 1.45, 0)
        .rz(-PI / 2),
      [
        [[0, -0.12, 0], 0.17, 0.3],
        [[0, 0.05, 0], 0.16, 0.22],
        [[0, 0.24, 0], 0.1, 0.11],
        [[0, 0.3, 0], 0.075, 0.075]
      ],
      TK,
      9
    );
    g.pop();
    pipe(
      g,
      [
        [0.9, 1.45, 0],
        [1.6, 1.46, 0],
        [2.42, 1.47, 0],
        [2.42, 1.47, 0],
        [2.56, 1.47, 0]
      ],
      [0.07, 0.062, 0.056, 0.078, 0.078],
      TK,
      { seg: 8, cap: true }
    );
    disc(
      g
        .push()
        .t(2.565, 1.47, 0)
        .ry(PI / 2),
      0.05,
      '#15120f',
      { seg: 7 }
    );
    g.pop();
    // průlezy: jeden pootevřený
    valec(g, [-0.18, 1.72, -0.24], [-0.18, 1.77, -0.24], 0.2, TK, 10);
    valec(g, [-0.18, 1.72, 0.22], [-0.18, 1.745, 0.22], 0.2, '#1a1c15', 10);
    (g.push().t(-0.38, 1.76, 0.22).rz(1.15).t(0.2, 0, 0), valec(g, [0, 0, 0], [0, 0.04, 0], 0.2, TK, 10), g.pop());
    for (const z of [-0.5, 0.5]) nos(g, [-0.5, 1.56, z * 1.05], [0.1, 1.56, z * 1.08], 0.025, 0.025, '#3c4230', { cap: false });
    // hvězda jen jako tvar a číslo na boku věže
    for (const q of [1, -1]) {
      g.push()
        .ry(q > 0 ? 0 : PI)
        .t(-0.26, 1.53, 0.615)
        .rx(-0.5);
      star(g, 0.15, '#c23a2a');
      g.pop();
      napis(
        g
          .push()
          .ry(q > 0 ? 0 : PI)
          .t(0.1, 1.45, 0.645)
          .rx(-0.5),
        '27',
        0.19,
        '#e2dac2',
        { t: 0.035 }
      );
      g.pop();
    }
    g.pop();
    // sudy na bocích, lano, náhradní články
    for (const q of [-1, 1]) {
      for (const x of [-1.25, 0.5])
        (valec(g, [x - 0.3, 0.99, q * 1.02], [x + 0.3, 0.99, q * 1.02], 0.13, TK, 9),
          nos(g, [x - 0.12, 0.99, q * 1.16], [x - 0.12, 1.12, q * 1.02], 0.03, 0.02, '#3c4230', { cap: false }));
      pipe(
        g,
        [
          [-0.8, 0.98, q * 1],
          [-0.3, 0.92, q * 1.05],
          [0.1, 0.98, q * 1]
        ],
        0.03,
        '#3a362f',
        { seg: 4 }
      );
    }
    g.pop();
    // věnec se stuhou, karafiáty, řetěz mezi sloupky
    g.push().t(1.55, 0.76, 1.2).rx(-0.16);
    pipe(
      g,
      Array.from({ length: 13 }, (_, i) => [cos((i / 12) * TAU) * 0.3, sin((i / 12) * TAU) * 0.3, 0] as V3),
      0.085,
      p => dk('#4a6338', 0.6 + 0.8 * nz(p[0] * 14, p[1] * 14, p[2] * 14)),
      { seg: 5 }
    );
    for (let i = 0; i < 7; i++)
      (g.push().t(cos(i * 0.9) * 0.3, sin(i * 0.9) * 0.3, 0.07),
        blob(g, 0.055, 0.055, 0.04, i % 3 ? '#b52a1c' : '#d8ccaa', { seg: 5, n: 3 }),
        g.pop());
    plachta(g, [-0.1, -0.62, 0.06], [0.06, -0.62, 0.1], [0.07, -0.2, 0.1], [-0.07, -0.2, 0.1], 2, 3, '#a5301f', { pruves: 0, zah: 0.03, s });
    g.pop();
    karafiaty(g, r, -0.2, 0.32, 1.42, 7);
    const SL: V2[] = [
      [-2.7, 1.72],
      [-0.9, 1.72],
      [0.9, 1.72],
      [2.7, 1.72],
      [2.7, -1.72]
    ];
    SL.forEach(([x, z], i) => {
      rot(
        g.push().t(x, 0.16, z),
        [
          [0.08, 0],
          [0.06, 0.08],
          [0.05, 0.5],
          [0.08, 0.54],
          [0.07, 0.62],
          [0, 0.66]
        ],
        '#3a3631',
        { seg: 6 }
      );
      g.pop();
      if (i < 4 && !(i == 1 && o.broken)) lano(g, [x, 0.7, z], [SL[i + 1][0], 0.7, SL[i + 1][1]], i == 3 ? 0.24 : 0.2, 0.025, '#4a4640', 5);
    });
    reflektorek(g, [-2.45, 0.4, 1.35], [0, 2, 0], 0.13, on);
    reflektorek(g, [2.45, 0.4, 1.35], [0, 2.4, 0], 0.13, on);
    for (let i = 0; i < 4; i++) trs(g, r, r.f(-2.8, 2.8), i % 2 ? 1.92 : -1.92, 0.26, 4);
  },
  pomnik_delnik(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZU = zula('#7d736c', s),
      BR = bronz(s),
      TM2 = (p: V3) => dk(BR(p), 0.66),
      K = 1.86;
    kv(g, 0, 0, 0, 2.9, 0.2, 2.9, zatek('#8b877b', { s, f: 1.6 }), { b: 0.05 });
    kv(g, 0, 0.2, 0, 2.4, 0.2, 2.4, zatek('#98938a', { s: s + 4, f: 1.6 }), { b: 0.05 });
    hranol(g, obd4(-0.92, 0.92, 0.92), obd4(-0.78, 0.78, 0.78), 0.4, 1.95, ZU);
    kv(g, 0, 1.95, 0, 1.74, 0.16, 1.74, ZU, { b: 0.04 });
    // reliéf ozubeného kola a deska
    for (const S of [0, 1]) {
      g.push()
        .ry((S * PI) / 2)
        .t(0, 1.2, 0.862)
        .rx(-0.09);
      const L: V2[] = [];
      for (let i = 0; i < 10; i++)
        for (const [q, a] of [
          [0.34, -0.2],
          [0.43, -0.12],
          [0.43, 0.12],
          [0.34, 0.2]
        ])
          L.push([cos((i / 10) * TAU + a) * q, sin((i / 10) * TAU + a) * q]);
      ext(g.push().t(0, 0, 0.04), L, 0.05, BR, BR, { holes: [kruh2(0, 0, 0.2, 0.2, 10)], back: false, e: -0.25 });
      g.pop();
      disc(g.push().t(0, 0, 0.03), 0.11, BR, { seg: 8, e: -0.25 });
      g.pop();
      g.pop();
    }
    // kovář: rozkročený, kladivo nad hlavou, druhá ruka s kleštěmi na kovadlině
    g.push().t(-0.1, 2.11, -0.1).ry(0.3).s(K, K, K);
    kv(g, 0.02, 0, 0.08, 0.86, 0.05, 0.86, BR, { b: 0.015 });
    // v noci ho reflektory vytáhnou ze tmy
    const E = on ? 0.1 : -0.3,
      noha = (kyc: V3, kol: V3, kot: V3, sm: number) => {
        pipe(g, [kyc, add(kyc, sub(kol, kyc), 0.5), kol, add(kol, sub(kot, kol), 0.4), kot], [0.115, 0.108, 0.08, 0.085, 0.055], TM2, {
          seg: 8,
          e: E
        });
        g.push().t(kot[0], 0.05, kot[2]).ry(sm);
        kv(g, 0, 0, 0.07, 0.12, 0.09, 0.32, BR, { b: 0.03 });
        g.pop();
      };
    noha([0.1, 0.93, 0], [0.2, 0.5, 0.17], [0.23, 0.12, 0.08], 0.35);
    noha([-0.1, 0.93, 0], [-0.21, 0.5, 0.03], [-0.29, 0.12, -0.2], -0.45);
    // trup, krk, hlava s čepicí
    telo(
      g,
      [
        [[0, 0.86, 0], 0.17, 0.13],
        [[0, 0.98, 0], 0.185, 0.135],
        [[0.005, 1.1, 0.01], 0.165, 0.125],
        [[0.01, 1.26, 0.02], 0.205, 0.145],
        [[0.01, 1.4, 0.02], 0.24, 0.15],
        [[0, 1.5, 0.01], 0.2, 0.115],
        [[0, 1.55, 0.02], 0.08, 0.075],
        [[0.01, 1.62, 0.03], 0.066, 0.07]
      ],
      BR,
      11,
      E
    );
    telo(
      g,
      [
        [[0.015, 1.6, 0.05], 0.05, 0.055],
        [[0.02, 1.65, 0.055], 0.085, 0.095],
        [[0.02, 1.73, 0.045], 0.1, 0.112],
        [[0.02, 1.8, 0.035], 0.1, 0.11],
        [[0.02, 1.86, 0.025], 0.07, 0.08],
        [[0.02, 1.885, 0.02], 0.01, 0.01]
      ],
      BR,
      9,
      E
    );
    rot(
      g.push().t(0.02, 1.78, 0.03).rx(-0.12),
      [
        [0.115, 0],
        [0.125, 0.05],
        [0.1, 0.12],
        [0, 0.135]
      ],
      TM2,
      { seg: 9, e: E }
    );
    g.pop();
    q4(
      g,
      [-0.07, 1.785, 0.13],
      [0.11, 1.785, 0.13],
      [0.085, 1.77, 0.215],
      [-0.045, 1.77, 0.215],
      BR([0.02, 1.78, 0.17]),
      undefined,
      undefined,
      undefined,
      E
    );
    t3(g, [-0.012, 1.7, 0.15], [0.052, 1.7, 0.15], [0.02, 1.755, 0.148], TM2([0.02, 1.72, 0.15]));
    // zástěra
    patch(
      g,
      4,
      6,
      (u, v) => {
        const y = lp(0.5, 1.36, v),
          w = lp(0.23, 0.12, sst(0.45, 1, v)) + 0.03 * (1 - v),
          x = lp(-w, w, u);
        return [x + 0.02, y, 0.165 + 0.02 * sin(PI * u) * v + 0.1 * (1 - v) * sst(0.6, 0, v) + 0.035 * sin(u * 9 + v * 3) * (1 - v)];
      },
      p => dk(BR(p), 0.86),
      { e: E }
    );
    nos(g, [-0.19, 1.0, 0.11], [0.2, 1.0, 0.11], 0.05, 0.04, TM2, { e: E });
    // paže
    const paze = (P: V3[], R: number[]) => pipe(g, P, R, BR, { seg: 8, e: E });
    paze(
      [
        [-0.19, 1.45, 0.01],
        [-0.3, 1.53, 0],
        [-0.42, 1.64, -0.02],
        [-0.49, 1.74, -0.02],
        [-0.46, 1.86, 0.02],
        [-0.42, 2.0, 0.05]
      ],
      [0.09, 0.098, 0.085, 0.064, 0.068, 0.045]
    );
    (g.push().t(-0.41, 2.05, 0.06), blob(g, 0.06, 0.065, 0.06, BR, { seg: 7, n: 4 }), g.pop());
    paze(
      [
        [0.2, 1.44, 0.02],
        [0.3, 1.36, 0.04],
        [0.38, 1.22, 0.08],
        [0.42, 1.12, 0.12],
        [0.43, 1.06, 0.24],
        [0.43, 1.0, 0.35]
      ],
      [0.09, 0.095, 0.08, 0.064, 0.064, 0.044]
    );
    (g.push().t(0.43, 0.97, 0.39), blob(g, 0.055, 0.055, 0.065, BR, { seg: 7, n: 4 }), g.pop());
    // kladivo
    g.push().t(-0.41, 2.05, 0.06).rz(-0.72).rx(-0.12);
    pipe(
      g,
      [
        [0, -0.2, 0],
        [0, 0.5, 0]
      ],
      [0.026, 0.03],
      TM2,
      { seg: 6, cap: true, e: E }
    );
    kv(g, 0, 0.38, 0, 0.44, 0.17, 0.17, BR, { b: 0.025, e: E });
    g.pop();
    // kovadlina na špalku, kleště s výkovkem
    g.push().t(0.4, 0.05, 0.5).ry(-0.15);
    rot(
      g,
      [
        [0.17, 0],
        [0.16, 0.42],
        [0.15, 0.44],
        [0, 0.44]
      ],
      TM2,
      { seg: 8 }
    );
    hranol(g.push().t(0, 0.44, 0), obd4(-0.15, 0.15, 0.09), obd4(-0.08, 0.08, 0.055), 0, 0.12, BR, { e: E });
    hranol(g, obd4(-0.08, 0.08, 0.055), obd4(-0.2, 0.17, 0.085), 0.12, 0.2, BR, { e: E });
    kv(g, -0.015, 0.2, 0, 0.37, 0.09, 0.17, BR, { b: 0.012, e: E });
    pipe(
      g,
      [
        [0.16, 0.245, 0],
        [0.28, 0.255, 0],
        [0.4, 0.28, 0]
      ],
      [0.06, 0.042, 0.006],
      BR,
      { seg: 6, e: E }
    );
    kv(g, -0.04, 0.29, 0.02, 0.26, 0.05, 0.05, on ? zar('#ff7a2a', 0.8)[0] : '#a5684a', { plain: true, e: on ? zar('#ff7a2a', 0.8)[1] : E });
    g.pop();
    g.pop();
    nos(g, [0.43, 0.96, 0.4], [0.4, 0.82, 0.53], 0.025, 0.03, TM2, { e: E });
    g.pop();
    karafiaty(g, r, 0.35, 0.4, 1.12, 6);
    reflektorek(g, [-1.2, 0.36, 1.2], [0, 4.4, 0], 0.13, on);
    reflektorek(g, [1.22, 0.36, 1.2], [0, 4.4, 0], 0.13, on);
    debris(g, r, 4, 1.3, 1.3, 0.14, ['#98938a', '#7d736c'], 0.2);
    for (let i = 0; i < 4; i++) trs(g, r, i % 2 ? 1.44 : r.f(-1.2, 1.2), i % 2 ? r.f(-1.2, 1.2) : 1.44, 0.26, 4);
  },
  jeviste(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      Y = 0.92,
      PA = r.pick([
        ['#d9c9a0', '#6fa3a0'],
        ['#e0d2b0', '#c97a5a'],
        ['#d8d0b8', '#6d8fae']
      ]) as [string, string],
      D = drev('#8f6f4c', s, 0.7);
    // podlaha z prken, obložené čelo
    for (let i = 0; i < 14; i++) {
      const z = 1.62 - (i + 0.5) * 0.31;
      nos(
        g,
        [-4.65 + r.f(-0.05, 0.05), Y - 0.03, z],
        [4.65 + r.f(-0.05, 0.05), Y - 0.03, z],
        0.295,
        0.06,
        p => dk(D([p[0], p[1], z * 3]), i % 5 == 2 ? 0.75 : 1),
        { n: 6, cap: true }
      );
    }
    kv(g, 0, 0, -0.55, 9.2, Y - 0.07, 4.2, '#2a221b', { plain: true });
    for (let i = 0; i < 31; i++) {
      const x = -4.5 + i * 0.3;
      if (o.broken && nz(i * 1.7, s) < 0.2) continue;
      q4(
        g,
        [x - 0.142, 0.02, 1.62],
        [x + 0.142, 0.02, 1.62],
        [x + 0.142, Y - 0.07, 1.62],
        [x - 0.142, Y - 0.07, 1.62],
        dk(i % 2 ? '#a5402c' : '#c9b58a', r.f(0.7, 0.95)),
        undefined,
        dk(i % 2 ? '#a5402c' : '#c9b58a', r.f(0.9, 1.12))
      );
    }
    for (let i = 0; i < 14; i++) {
      const z = 1.4 - i * 0.3;
      q4(
        g,
        [4.62, 0.02, z + 0.14],
        [4.62, 0.02, z - 0.14],
        [4.62, Y - 0.07, z - 0.14],
        [4.62, Y - 0.07, z + 0.14],
        dk(i % 2 ? '#a5402c' : '#c9b58a', r.f(0.6, 0.9))
      );
      q4(g, [-4.62, 0.02, z - 0.14], [-4.62, 0.02, z + 0.14], [-4.62, Y - 0.07, z + 0.14], [-4.62, Y - 0.07, z - 0.14], dk('#8f7a5a', r.f(0.6, 0.9)));
    }
    kv(g, 0.9, 0.1, 1.64, 4.1, 0.68, 0.04, worn('#5f1f1a', 0.3, { s }), { b: 0.012 });
    napis(g.push().t(0.9, 0.2, 1.665), 'КОНЦЕРТ', 0.48, '#f2dca0', { t: 0.09, gap: 1.6 });
    g.pop();
    // schody vlevo vpředu
    for (let i = 0; i < 4; i++) kv(g, -3.7, 0, 2.62 - i * 0.29, 1.5, 0.2 + i * 0.2, 0.3, D, { b: 0.015 });
    // mušle: ustupující oblouky, uvnitř i vně barevné, na čelech latě
    const N = 20,
      RI = 6,
      rx = (i: number) => 4.62 - i * 0.42,
      ry = (i: number) => 3.92 - i * 0.36,
      zz = (i: number) => 1.15 - i * 0.62,
      B = (i: number, a: number, k = 0): V3 => [cos(PI * a) * (rx(i) + k), Y + Math.max(0, sin(PI * a)) * (ry(i) + k), 0],
      dir = (i: number, a: number) => !!o.broken && nz2(a * 7 + s, i * 1.3) > 0.62;
    for (let i = 0; i < RI; i++) {
      const c = PA[i % 2],
        VN = zatek(c, { s: s + i * 3, f: 1.1, k: 0.35 }),
        VE = zatek(dk(c, 0.86), { s: s + i * 7, f: 1.3, k: 0.6 });
      // vnitřek pásu
      patch(
        g,
        N,
        1,
        (u, v) => {
          const p = B(i, 1 - u);
          return [p[0], p[1], lp(zz(i), zz(i + 1), v)];
        },
        (p, u, v) => dk(VN(p), lp(1.05, 0.72, v)),
        { hole: (a, _) => dir(i, a / N) }
      );
      // vnějšek
      patch(
        g,
        N,
        1,
        (u, v) => {
          const p = B(i, u, 0.1);
          return [p[0], p[1], lp(zz(i), zz(i + 1), v)];
        },
        VE,
        { hole: (a, _) => dir(i, 1 - a / N) }
      );
      // čelo stupně mezi pásy
      if (i)
        patch(
          g,
          N,
          1,
          (u, v) => {
            const a = B(i, 1 - u),
              b = B(i - 1, 1 - u, 0.1);
            return [lp(a[0], b[0], v), lp(a[1], b[1], v), zz(i)];
          },
          (p, u, v) => dk(PA[(i + 1) % 2], lp(0.95, 0.6, v) * (0.85 + 0.3 * nz(p[0] * 2, p[1] * 2, i))),
          { hole: (a, _) => dir(i, a / N) }
        );
      // žebro
      pipe(
        g,
        Array.from({ length: N + 1 }, (_, k) => {
          const p = B(i, k / N, 0.13);
          return [p[0], p[1], zz(i) - 0.05] as V3;
        }),
        0.05,
        '#7a6248',
        { seg: 4 }
      );
    }
    // zadní stěna
    const iB = RI,
      ZS = zatek('#c9b98f', { s, f: 1.2, k: 0.5 });
    patch(
      g,
      N,
      4,
      (u, v) => {
        const p = B(iB - 1, 1 - u);
        return [p[0] * lp(0.04, 1, v), Y + (p[1] - Y) * lp(0.04, 1, v), zz(iB)];
      },
      (p, u, v) => mx(ZS(p), PA[1], v > 0.45 ? 0.5 : 0),
      {}
    );
    // čelní oblouk se žárovkami
    patch(
      g,
      N,
      1,
      (u, v) => {
        const p = B(0, 1 - u, lp(-0.02, 0.4, v));
        return [p[0], Math.min(p[1], 5.0), 1.19];
      },
      (p, u, v) => zatek('#e6dcc0', { s, f: 2, k: 0.4 })(p),
      {}
    );
    patch(
      g,
      N,
      1,
      (u, v) => {
        const p = B(0, u, 0.4);
        return [p[0], Math.min(p[1], 5.0), lp(1.19, 0.98, v)];
      },
      '#a5402c',
      {}
    );
    for (let i = 0; i < 17; i++) {
      const p = B(0, 0.03 + (i / 16) * 0.94, 0.19);
      if (!on || nz(i * 2.3, s) > 0.14) svitidlo(g, p[0], Math.min(p[1], 4.86), 1.25, 0.075, '#ffc870', on, 1.5);
    }
    // rampa: plechové kryty světel
    for (let i = 0; i < 6; i++) {
      const x = -2.4 + i * 1.15,
        [c, e] = zar('#ffd9a0', 1);
      g.push().t(x, Y, 1.42);
      patch(g, 4, 1, (u, v) => [lp(-0.16, 0.16, v), sin(PI * u) * 0.15, cos(PI * u) * 0.11], '#5f6a62', {});
      q4(
        g,
        [0.15, 0.01, -0.1],
        [-0.15, 0.01, -0.1],
        [-0.13, 0.12, -0.06],
        [0.13, 0.12, -0.06],
        on ? c : '#8d9896',
        undefined,
        undefined,
        undefined,
        on ? e : -0.5
      );
      g.pop();
    }
    // rozbité pianino
    g.push()
      .t(1.9, Y, -0.35)
      .ry(-0.55 + r.f(-0.1, 0.1));
    const PI2 = worn('#33241c', 0.22, { s, rust: '#7a5a3c' });
    kv(g, 0, 0.08, -0.16, 1.5, 1.14, 0.42, PI2, { b: 0.025 });
    kv(g, 0, 0.62, 0.16, 1.5, 0.12, 0.34, PI2, { b: 0.02 });
    for (const x of [-0.7, 0.7])
      (kv(g, x, 0, 0.22, 0.09, 0.62, 0.09, PI2, { plain: true }), kv(g, x, 0, -0.1, 0.11, 0.1, 0.62, PI2, { plain: true }));
    for (let i = 0; i < 18; i++) {
      if (nz(i * 3.1, s) < 0.16) continue;
      kv(g, -0.62 + i * 0.073, 0.74, 0.2, 0.066, 0.02, 0.21, '#e6dfca', { plain: true });
      if (![2, 6].includes(i % 7)) kv(g, -0.585 + i * 0.073, 0.76, 0.15, 0.034, 0.02, 0.12, '#17120f', { plain: true });
    }
    pn(g, [-0.62, 0.86, 0.06], [0.62, 0.86, 0.06], [0.62, 1.12, 0.055], [-0.62, 1.12, 0.055], 5, 2, p =>
      dk('#5a4030', 0.7 + 0.5 * nz(p[0] * 9, p[1] * 5))
    );
    kv(g.push().t(-0.1, 1.23, -0.32).rx(-0.62), 0, 0, 0.2, 1.48, 0.03, 0.4, PI2, { plain: true });
    g.pop();
    g.pop();
    // mikrofon, židle (jedna povalená), noty
    pipe(
      g,
      [
        [-0.6, Y, 0.75],
        [-0.6, Y + 1.42, 0.75],
        [-0.6, Y + 1.5, 0.82]
      ],
      0.02,
      '#8f948f',
      { seg: 5 }
    );
    rot(
      g.push().t(-0.6, Y, 0.75),
      [
        [0.19, 0],
        [0.18, 0.03],
        [0.03, 0.06]
      ],
      '#4a4640',
      { seg: 9 }
    );
    g.pop();
    (g.push().t(-0.6, Y + 1.55, 0.88), blob(g, 0.065, 0.065, 0.09, '#c9ccc4', { seg: 7, n: 5 }), g.pop());
    for (const [x, z, a, p] of [
      [-2.35, -0.5, 0.45, 0],
      [-1.55, -0.95, 0.15, 0],
      [-3.05, 0.35, 0.7, 1]
    ]) {
      g.push()
        .t(x, Y + (p ? 0.2 : 0), z)
        .ry(a + r.f(-0.15, 0.15));
      if (p) g.rx(-PI / 2 + 0.12).t(0, 0, 0);
      zidle(g, r, '#9a5a3a');
      g.pop();
    }
    for (let i = 0; i < 7; i++)
      (g
        .push()
        .t(r.f(-1.8, 2.6), Y + 0.012, r.f(0.1, 1.2))
        .ry(r() * 6),
        q4(g, [-0.11, 0, 0.15], [0.11, 0, 0.15], [0.11, 0.02, -0.15], [-0.11, 0.005, -0.15], '#ded6c0'),
        g.pop());
    // dvě reproduktorové skříně po stranách
    for (const x of [-4.25, 4.25]) {
      kv(g, x, Y, 1.36, 0.5, 1.15, 0.36, '#3a332d', { b: 0.02 });
      for (const [y, q] of [
        [0.36, 0.17],
        [0.82, 0.13]
      ])
        (g.push().t(x, Y + y, 1.545), disc(g, q, '#77706a', { seg: 9, mid: '#1c1815' }), g.pop());
    }
    debris(g, r, 6, 4.6, 2.7, 0.14, ['#8f6f4c', PA[0], PA[1]], 0);
    for (let i = 0; i < 6; i++) trs(g, r, -4.6 + i * 1.8, i % 2 ? 1.82 : 2.3, 0.3, 4);
  },
  letni_kino(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      W = 8.1,
      H = 4.05,
      y0 = 1.62,
      D = drev('#7a6248', s, 0.6),
      m = r.int(0, 2),
      // cípy plátna a trhliny
      tr = (x: number, y: number) => (x > W / 2 - 0.7 && y < 0.55 - (W / 2 - x) * 0.4) || nz2(x * 1.4 + s, y * 1.4 + s) > (o.broken ? 0.7 : 0.86);
    // rám, sloupy, vzpěry do zadu
    for (let i = 0; i < 5; i++) {
      const x = lp(-W / 2, W / 2, i / 4);
      nos(g, [x, 0, -0.12], [x, y0 + H + 0.22, -0.12], 0.16, 0.18, D, { n: 4 });
      nos(g, [x, 0.02, -0.92], [x, y0 + H * 0.62, -0.16], 0.12, 0.12, D, { n: 2 });
      if (i < 4) nos(g, [x, 0.3, -0.16], [x + W / 4, y0 - 0.1, -0.16], 0.07, 0.07, D, { cap: false });
    }
    for (const y of [y0 - 0.12, y0 + H + 0.12]) nos(g, [-W / 2 - 0.16, y, -0.04], [W / 2 + 0.16, y, -0.04], 0.16, 0.18, D, { n: 6 });
    nos(g, [-W / 2 - 0.3, y0 + H + 0.26, 0.02], [W / 2 + 0.3, y0 + H + 0.26, 0.02], 0.5, 0.05, '#6d7470', { n: 6 });
    // obraz: hrubé body, jas podle vzdálenosti od středu
    const obr = (x: number, y: number): Cl => {
        const h = y / H;
        if (m == 0)
          return h < 0.36
            ? nz2(x * 3, y * 9) > 0.55
              ? '#7f95a3'
              : '#4a6072'
            : mx('#93a9b5', '#5f7a8d', sst(0.36, 1, h) - 0.25 * nz2(x * 0.9, y * 2.4));
        if (m == 1) return h < 0.3 ? '#4f5f66' : mx('#b9c6c6', '#6d8794', sst(0.3, 1, h) - 0.35 * sst(0.5, 0.75, nz2(x * 0.7 + 4, y * 1.6)));
        return h < 0.24 + 0.09 * sin(x * 0.8) ? '#3a4a55' : mx('#a9b9bc', '#5a7482', sst(0.2, 1, h));
      },
      E = (x: number, y: number) => (on ? 0.62 * (1 - 0.35 * Math.hypot(x / (W / 2), (y - H / 2) / (H / 2)) ** 2) : 0),
      PL = zatek('#d3ccb8', { s, f: 1.1, k: 0.4, low: 0.8 });
    g.push().t(0, y0, 0);
    const nx = 34,
      ny = 17;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const P = (a: number, b: number): V3 => {
            const x = lp(-W / 2 + 0.05, W / 2 - 0.05, a / nx),
              y = (b / ny) * H;
            return [x, y, 0.02 + 0.05 * sin(x * 1.1 + s) * sin((PI * y) / H) - (tr(x, y) ? 0.08 : 0)];
          },
          a = P(i, j),
          c = P(i + 1, j + 1),
          x = (a[0] + c[0]) / 2,
          y = (a[1] + c[1]) / 2;
        if (tr(x, y)) continue;
        const svar = Math.abs(((x + W / 2) % 2.02) - 1.01) > 0.93 ? 0.88 : 1,
          k = on ? dk(obr(x, y), 0.5 * svar) : dk(PL([x, y, 0]), svar);
        q4(g, a, P(i + 1, j), c, P(i, j + 1), k, undefined, undefined, undefined, on ? E(x, y) * 1.5 : 0, 0.02);
      }
    if (on) {
      // siluety filmu
      const T = '#16222c',
        q = (P: V2[], x: number, y: number, k = 1, c: Cl = T) =>
          silueta(
            g,
            P.map(([a, b]) => [x + a * k, y + b * k] as V2),
            c === T ? 0.1 : 0.112,
            c === T ? c : dk(c, 0.5),
            c === T ? 0.02 : 0.8
          );
      if (m == 0) {
        // plachetnice na moři, nad ní měsíc
        q(kruh2(0, 0, 0.5, 0.5, 16), 1.9, 2.9, 1, '#eef1e4');
        q(
          [
            [-1.5, 0.32],
            [-1.15, 0],
            [1.0, 0],
            [1.5, 0.42]
          ],
          -1.1,
          1.12
        );
        q(
          [
            [-0.1, 0.42],
            [-0.02, 2.35],
            [0.05, 2.35],
            [0.06, 0.42]
          ],
          -1.1,
          1.12
        );
        q(
          [
            [0.1, 0.55],
            [0.1, 2.2],
            [1.12, 0.62]
          ],
          -1.1,
          1.12,
          1,
          '#dfe6de'
        );
        q(
          [
            [-0.16, 0.55],
            [-0.95, 0.68],
            [-0.14, 1.95]
          ],
          -1.1,
          1.12,
          1,
          '#b9c6c6'
        );
      } else if (m == 1) {
        // vlak s kouřem
        for (let i = 0; i < 4; i++) {
          q(
            [
              [0, 0],
              [1.1, 0],
              [1.1, 0.66],
              [0, 0.66]
            ],
            -3.7 + i * 1.15,
            1.18
          );
          for (let k = 0; k < 4; k++)
            q(
              [
                [0.1 + k * 0.25, 0.3],
                [0.26 + k * 0.25, 0.3],
                [0.26 + k * 0.25, 0.5],
                [0.1 + k * 0.25, 0.5]
              ],
              -3.7 + i * 1.15,
              1.18,
              1,
              '#e6e2c4'
            );
        }
        q(
          [
            [0, 0],
            [1.5, 0],
            [1.5, 0.45],
            [0.55, 0.5],
            [0.5, 0.86],
            [0, 0.86]
          ],
          0.92,
          1.18
        );
        q(
          [
            [0, 0],
            [0.18, 0],
            [0.24, 0.42],
            [-0.06, 0.42]
          ],
          2.0,
          1.62
        );
        for (let i = 0; i < 6; i++)
          q(kruh2(0, 0, 0.24 + i * 0.07, 0.18 + i * 0.05, 8), 2.0 - i * 0.62, 2.25 + i * 0.13, 1, dk('#c9d4d2', 1 - i * 0.05));
        q(
          [
            [-4, 0],
            [4, 0],
            [4, 0.06],
            [-4, 0.06]
          ],
          0,
          1.08
        );
      } else {
        // jezdec proti slunci, které sedá za kopec
        silueta(
          g,
          kruh2(-0.4, 1.78, 1.15, 1.15, 22).filter(([, y]) => y > 0.9),
          0.086,
          dk('#eef0dc', 0.5),
          0.6
        );
        for (const P of [
          [
            [-0.72, 0.62],
            [-0.52, 0.4],
            [0.4, 0.42],
            [0.58, 0.62],
            [0.5, 0.95],
            [-0.6, 0.93]
          ],
          [
            [0.22, 0.92],
            [0.58, 0.6],
            [0.98, 1.2],
            [0.72, 1.44]
          ],
          [
            [0.7, 1.44],
            [0.84, 1.14],
            [1.2, 0.9],
            [1.3, 1.0],
            [0.98, 1.42],
            [0.86, 1.6]
          ],
          [
            [-0.56, 0.92],
            [-0.74, 0.84],
            [-0.98, 0.3],
            [-0.84, 0.26],
            [-0.62, 0.7]
          ]
        ] as V2[][])
          q(P, -0.4, 0.98, 1.05);
        for (const [a, b] of [
          [-0.66, -0.12],
          [-0.42, 0.06],
          [0.34, -0.05],
          [0.56, 0.16]
        ])
          q(
            [
              [a, 0],
              [a + 0.09, 0],
              [a + 0.16 + b, 0.55],
              [a - 0.02 + b, 0.55]
            ],
            -0.4,
            0.98,
            1.05
          );
        q(
          [
            [-0.12, 0.9],
            [0.16, 0.9],
            [0.22, 1.5],
            [0.1, 1.62],
            [-0.1, 1.58]
          ],
          -0.4,
          0.98,
          1.05
        );
        q(kruh2(0.08, 1.74, 0.13, 0.15, 7), -0.4, 0.98, 1.05);
        q(
          [
            [-0.12, 1.8],
            [0.3, 1.8],
            [0.16, 1.95],
            [-0.02, 1.95]
          ],
          -0.4,
          0.98,
          1.05
        );
      }
    }
    // cár utrženého rohu
    plachta(g, [W / 2 - 0.62, 0.1, 0.06], [W / 2 - 0.1, -0.42, 0.24], [W / 2 - 0.05, 0.5, 0.05], [W / 2 - 0.42, 0.42, 0.04], 3, 3, PL, {
      pruves: 0.05,
      zah: 0.05,
      s
    });
    g.pop();
    // tabule pod plátnem
    kv(g, 0, 0.62, 0.02, 3.1, 0.86, 0.1, worn('#2f5a66', 0.25, { s }), { b: 0.02 });
    napis(g.push().t(0, 0.8, 0.075), 'КИНО', 0.52, on ? dk('#ffd88a', 0.5) : '#e8d8a8', { t: 0.1, gap: 1.7, e: on ? 0.7 : 0 });
    g.pop();
    // reproduktory, lana na kolíky, kýbl s nedopalky
    for (const x of [-3.2, 3.2]) {
      kv(g, x, 0.55, 0.05, 0.62, 0.92, 0.34, '#4a4038', { b: 0.02 });
      for (const [y, q] of [
        [0.82, 0.2],
        [1.24, 0.14]
      ])
        (g.push().t(x, y, 0.226), disc(g, q, '#8a8278', { seg: 9, mid: '#1c1815' }), g.pop());
    }
    for (const x of [-W / 2, W / 2])
      (nos(g, [x, y0 + H, -0.1], [x + Math.sign(x) * 0.36, 0.05, 0.86], 0.018, 0.018, TM, { cap: false }),
        nos(g, [x + Math.sign(x) * 0.36, 0, 0.86], [x + Math.sign(x) * 0.38, 0.3, 0.9], 0.05, 0.05, D));
    for (let i = 0; i < 6; i++) trs(g, r, -3.9 + i * 1.55, r.f(-0.7, 0.3), 0.32, 5);
  },
  sachy(g, r, o) {
    const s = r.f(0, 40),
      BE = zatek('#a8a293', { s, f: 3, low: 0.3 }),
      Y = 0.74;
    // betonový stolek a dvě lavičky z latí
    rot(
      g,
      [
        [0.3, 0],
        [0.28, 0.06],
        [0.14, 0.12],
        [0.12, 0.6],
        [0.3, 0.67]
      ],
      BE,
      { seg: 8 }
    );
    kv(g, 0, 0.66, 0, 1.0, 0.08, 1.0, BE, { b: 0.025 });
    const od = g.nor.length;
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 8; k++) {
        const x = -0.44 + i * 0.11,
          z = -0.44 + k * 0.11,
          c = dk((i + k) % 2 ? '#e8dfc6' : '#3a2a22', 0.82 + 0.3 * nz(i * 1.3 + s, k * 1.7));
        q4(
          g,
          [x, Y + 0.004, z + 0.11],
          [x + 0.11, Y + 0.004, z + 0.11],
          [x + 0.11, Y + 0.004, z],
          [x, Y + 0.004, z],
          c,
          undefined,
          undefined,
          undefined,
          -0.25
        );
      }
    bezSnehu(g, od); // deska je ometená
    for (const q of [-1, 1]) {
      const D = drev('#8f5f3a', s + q, 0.7);
      for (const z of [-0.36, 0.36]) kv(g, q * 0.82, 0, z, 0.24, 0.38, 0.11, BE, { b: 0.015 });
      for (let i = 0; i < 3; i++)
        if (!(o.broken && q > 0 && i == 1))
          nos(g, [q * 0.82 - 0.11 + i * 0.11, 0.41, -0.62], [q * 0.82 - 0.11 + i * 0.11, 0.41, 0.62], 0.095, 0.05, D, { n: i == 1 ? 1 : 2 });
    }
    // rozehraná partie, dvě figury mimo desku, jedna povalená
    const P: [number, number, number, number][] = [
        [4, 7, 5, 0],
        [0, 7, 1, 0],
        [5, 5, 2, 0],
        [3, 4, 0, 0],
        [6, 6, 0, 0],
        [2, 5, 3, 0],
        [4, 0, 5, 1],
        [3, 1, 4, 1],
        [7, 0, 1, 1],
        [4, 3, 0, 1],
        [1, 2, 0, 1],
        [5, 1, 0, 1],
        [2, 2, 2, 1]
      ],
      V = [0.13, 0.15, 0.17, 0.18, 0.2, 0.215];
    for (const [i, k, t, b] of P) {
      if (r.ch(0.12) && t < 4) continue;
      g.push()
        .t(-0.385 + i * 0.11 + r.f(-0.012, 0.012), Y + 0.005, -0.385 + k * 0.11 + r.f(-0.012, 0.012))
        .ry(b ? -1.57 : 1.57);
      figura(g, t, V[t] * 1.12, b ? '#2a1d18' : '#efe6cd');
      g.pop();
    }
    g.push()
      .t(0.3, Y + 0.04, 0.12)
      .ry(0.7)
      .rz(PI / 2);
    figura(g, 4, 0.2, '#2a1d18');
    g.pop();
    // šachové hodiny
    g.push()
      .t(-0.46 + 0.0, Y, 0.02)
      .ry(PI / 2);
    kv(g, 0, 0, 0, 0.2, 0.11, 0.07, '#7a3a26', { b: 0.01 });
    for (const q of [-0.05, 0.05])
      (g.push().t(q, 0.058, 0.037),
        disc(g, 0.038, '#efe6cd', { seg: 8, e: -0.3 }),
        g.pop(),
        kv(g, q, 0.11, 0, 0.025, 0.02, 0.025, '#c9ccc4', { plain: true }));
    g.pop();
    for (let i = 0; i < 3; i++) trs(g, r, r.f(-0.9, 0.9), i % 2 ? 0.86 : -0.86, 0.2, 4);
  },
  stul_pingpong(g, r, o) {
    const s = r.f(0, 40),
      BE = zatek('#a39d8e', { s, f: 2.4, low: 0.4 }),
      c = r.pick(['#3f7a6a', '#3a6a86', '#4a7a52']),
      TP = (p: V3): C3 => {
        const n = nz2(p[0] * 2.4 + s, p[2] * 2.4);
        return mx(dk(c, 0.8 + 0.4 * nz2(p[0] * 1.3 + s, p[2] * 1.3)), '#a39d8e', 0.8 * sst(0.66, 0.8, n));
      };
    // betonové nohy, deska, bílé čáry
    for (const x of [-0.85, 0.85])
      (hranol(
        g,
        obd4(-0.17, 0.17, 0.5).map(([a, b]) => [a + x, b] as V2),
        obd4(-0.12, 0.12, 0.62).map(([a, b]) => [a + x, b] as V2),
        0,
        0.68,
        BE
      ),
        kv(g, x, 0, 0, 0.5, 0.08, 1.2, BE, { plain: true }));
    kv(g, 0, 0.68, 0, 2.74, 0.088, 1.52, BE, { b: 0.015 });
    pn(g, [-1.35, 0.77, 0.74], [1.35, 0.77, 0.74], [1.35, 0.77, -0.74], [-1.35, 0.77, -0.74], 14, 8, TP);
    const L = (x0: number, z0: number, x1: number, z1: number) =>
      q4(g, [x0, 0.7745, z1], [x1, 0.7745, z1], [x1, 0.7745, z0], [x0, 0.7745, z0], dk('#e8e2cf', r.f(0.85, 1.05)));
    for (const q of [-1, 1]) (L(-1.34, q * 0.73 - 0.018, 1.34, q * 0.73 + 0.018), L(q * 1.34 - 0.018, -0.74, q * 1.34 + 0.018, 0.74));
    L(-1.3, -0.01, 1.3, 0.01);
    // síťka z drátěného pletiva
    for (const z of [-0.8, 0, 0.8]) nos(g, [0, z ? 0.62 : 0.77, z], [0, 0.95, z], 0.035, 0.035, KOV, { cap: false });
    for (const y of [0.8, 0.945]) nos(g, [0, y, -0.8], [0, y - (o.broken ? 0.03 : 0), 0.8], 0.03, 0.03, '#d8d2c0', { cap: false });
    for (let i = 0; i < 15; i++) {
      if (o.broken && i > 9) break;
      const z = -0.76 + i * 0.108;
      for (const q of [0, 1]) nos(g, [0, q ? 0.8 : 0.94, z], [0, q ? 0.94 : 0.8, z + 0.108], 0.011, 0.011, '#b9b4a4', { cap: false });
    }
    // pálka, míček, opadaná rez
    g.push()
      .t(0.72, 0.785, 0.26)
      .ry(0.6 + r.f(-0.3, 0.3));
    rot(
      g,
      [
        [0.13, 0],
        [0.13, 0.018],
        [0, 0.018]
      ],
      '#b5301f',
      { seg: 10 }
    );
    nos(g, [0.1, 0.012, 0], [0.27, 0.012, 0], 0.04, 0.025, '#c9a06a');
    g.pop();
    (g.push().t(-0.55, 0.8, -0.2), blob(g, 0.032, 0.032, 0.032, '#f2eedf', { seg: 7, n: 5 }), g.pop());
    g.push().t(-1.0, 0.785, 0.35).ry(2.4).rz(0);
    rot(
      g,
      [
        [0.13, 0],
        [0.13, 0.018],
        [0, 0.018]
      ],
      '#2f3a34',
      { seg: 10 }
    );
    nos(g, [0.1, 0.012, 0], [0.27, 0.012, 0], 0.04, 0.025, '#c9a06a');
    g.pop();
    for (let i = 0; i < 5; i++) trs(g, r, r.f(-1.2, 1.2), i % 2 ? r.f(0.5, 0.85) : -r.f(0.5, 0.85), 0.24, 4);
  },
  telefon_boudy(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      RK = r.pick(['#c23f2c', '#c23f2c', '#c23f2c', '#3f7ea3', '#5f8f78']),
      RA = worn(RK, 0.2, { s, low: 0.35 }),
      W = 0.92,
      D = 0.86,
      Y = 2.06,
      rozb = o.broken ? 2 : 1;
    kv(g, 0, 0, 0, 1.96, 0.09, 0.96, zatek('#8b877b', { s, f: 3 }), { b: 0.025 });
    const sklo = (a: V3, b: V3, c: V3, d: V3) => {
      const q = on ? zar('#ffd9a0', 0.1) : ([C('#3a4a50'), -0.9] as [C3, number]);
      q4(g, a, b, c, d, dk(q[0], on ? 0.8 : 0.9), undefined, on ? dk(q[0], 1.4) : '#8fa3a6', undefined, on ? 0.12 : -0.9);
    };
    for (const b of [0, 1]) {
      const x0 = b ? 0.03 : -0.95,
        x1 = x0 + W,
        z0 = -D / 2,
        z1 = D / 2,
        rz = b < rozb - (o.broken ? 0 : 1) || (b == 1 && rozb > 0);
      // rohové sloupky, spodní a horní rám
      for (const x of [x0, x1]) for (const z of [z0, z1]) nos(g, [x, 0.09, z], [x, Y, z], 0.07, 0.07, RA, { cap: false, n: 2 });
      for (const y of [0.13, 0.78, Y - 0.04]) for (const x of [x0, x1]) nos(g, [x, y, z0], [x, y, z1], 0.055, 0.07, RA, { cap: false });
      for (const y of [0.13, Y - 0.04]) for (const z of [z0, z1]) nos(g, [x0, y, z], [x1, y, z], 0.055, 0.07, RA, { cap: false });
      // zadní stěna plechová, uvnitř světlejší
      q4(
        g,
        [x0, 0.1, z0],
        [x1, 0.1, z0],
        [x1, Y, z0],
        [x0, Y, z0],
        dk('#8f9a94', on ? 0.8 : 0.6),
        undefined,
        dk('#c9cfc4', on ? 1 : 0.75),
        undefined,
        on ? 0.16 : 0
      );
      // boky: dole plech, nahoře sklo dělené příčkou
      for (const [x, q] of [
        [x0, -1],
        [x1, 1]
      ] as V2[]) {
        if ((b == 0 && q > 0) || (b == 1 && q < 0)) {
          if (b == 0)
            q4(
              g,
              [x + 0.03, 0.12, z1],
              [x + 0.03, 0.12, z0],
              [x + 0.03, Y, z0],
              [x + 0.03, Y, z1],
              dk('#8f9a94', 0.7),
              undefined,
              dk('#c9cfc4', on ? 1 : 0.8),
              undefined,
              on ? 0.1 : 0
            );
          continue;
        }
        q4(g, [x, 0.12, q * z1], [x, 0.12, q * z0], [x, 0.78, q * z0], [x, 0.78, q * z1], dk(RK, 0.72), undefined, dk(RK, 0.95));
        nos(g, [x, 1.42, z0], [x, 1.42, z1], 0.04, 0.05, RA, { cap: false });
        if (!b)
          q4(
            g,
            [x + 0.012, 0.1, z1],
            [x + 0.012, 0.1, z0],
            [x + 0.012, Y, z0],
            [x + 0.012, Y, z1],
            dk('#a9b0a4', on ? 0.95 : 0.8),
            undefined,
            dk('#d8d6c6', on ? 1.05 : 0.95),
            undefined,
            on ? 0.16 : 0
          );
        else
          for (const [y0, y1] of [
            [0.82, 1.4],
            [1.44, Y - 0.08]
          ])
            if (!(b == 1 && y0 < 1 && rz)) sklo([x, y0, q * z1], [x, y0, q * z0], [x, y1, q * z0], [x, y1, q * z1]);
        if (b == 1 && rz)
          for (const [a, c, d] of [
            [0.42, 0.24, 0.3],
            [-0.42, -0.2, 0.22],
            [0.1, -0.1, 0.12]
          ])
            t3(g, [x, 0.82, a], [x, 0.82, c], [x, 0.82 + d, (a + c) / 2 + 0.03], '#8fa3a6', undefined, undefined, -0.9, 0);
      }
      // dveře: první budka o ně přišla (zbyly závěsy), druhá je zavřená s prasklým sklem
      if (!b) for (const y of [0.4, 1.7]) kv(g, x0 + 0.05, y, z1 + 0.035, 0.07, 0.12, 0.05, KOV, { plain: true });
      g.push().t(x0 + 0.03, 0, z1 + 0.01);
      const w = b ? W - 0.08 : 0;
      if (b) {
        for (const x of [0.02, w]) nos(g, [x, 0.14, 0], [x, Y - 0.08, 0], 0.05, 0.05, RA, { cap: false });
        for (const y of [0.16, 0.62, 1.32, Y - 0.1]) nos(g, [0, y, 0], [w, y, 0], 0.045, 0.05, RA, { cap: false, up: [0, 0, 1] });
        q4(g, [0, 0.16, 0], [w, 0.16, 0], [w, 0.62, 0], [0, 0.62, 0], dk(RK, 0.8), undefined, dk(RK, 1.05));
        if (!(b && rz)) sklo([0.04, 0.65, 0], [w - 0.02, 0.65, 0], [w - 0.02, 1.3, 0], [0.04, 1.3, 0]);
        else {
          for (const T of [
            [
              [0.04, 0.65],
              [0.5, 0.65],
              [0.04, 1.1]
            ],
            [
              [0.6, 0.65],
              [w - 0.02, 0.65],
              [w - 0.02, 0.98]
            ],
            [
              [0.04, 1.3],
              [0.04, 1.16],
              [0.32, 1.3]
            ],
            [
              [w - 0.02, 1.3],
              [0.62, 1.3],
              [w - 0.02, 1.12]
            ]
          ] as V2[][])
            t3(g, [T[0][0], T[0][1], 0], [T[1][0], T[1][1], 0], [T[2][0], T[2][1], 0], '#8fa3a6', undefined, undefined, -0.9, 0);
        }
        sklo([0.04, 1.35, 0], [w - 0.02, 1.35, 0], [w - 0.02, Y - 0.12, 0], [0.04, Y - 0.12, 0]);
        nos(g, [w - 0.06, 0.92, 0.04], [w - 0.06, 1.16, 0.04], 0.025, 0.03, '#c9ccc4', { e: -0.4 });
      }
      g.pop();
      // automat uvnitř
      if (b) g.push().t((x0 + x1) / 2 + 0.06, 0, z0 + 0.03);
      else
        g.push()
          .t(x0 + 0.05, 0.06, 0.0)
          .ry(PI / 2)
          .s(1.18, 1.1, 1.18);
      automat(g, b == 0, s + b);
      kv(g, 0.02, 0.82, 0.12, 0.44, 0.03, 0.2, '#7a6248', { plain: true });
      g.pop();
      if (on)
        (g.push().t((x0 + x1) / 2, Y - 0.02, 0),
          kv(g, 0, -0.05, 0, 0.3, 0.04, 0.3, zar('#ffe2b0', 0.9)[0], { plain: true, e: zar('#ffe2b0', 0.9)[1] }),
          g.pop());
    }
    // společná střecha a světelný nápis
    kv(g, 0, Y + 0.02, -0.02, 1.98, 0.24, 0.96, worn('#d8cfb4', 0.2, { s }), { b: 0.03 });
    const [c, e] = zar('#ffd27a', 0.2);
    q4(
      g,
      [-0.95, Y + 0.035, 0.466],
      [0.95, Y + 0.035, 0.466],
      [0.95, Y + 0.245, 0.466],
      [-0.95, Y + 0.245, 0.466],
      on ? dk(c, 0.85) : '#d8c48a',
      undefined,
      on ? c : '#e6d8a4',
      undefined,
      on ? e : -0.3
    );
    napis(g.push().t(0, Y + 0.062, 0.47), 'ТЕЛЕФОН', 0.155, dk(RK, 0.55), { t: 0.034, gap: 2 });
    g.pop();
    // střepy, utržený seznam
    for (let i = 0; i < 6; i++)
      (g
        .push()
        .t(r.f(0.15, 0.85), 0.098, r.f(0.44, 0.47))
        .ry(r() * 6),
        t3(g, [-0.04, 0, 0.02], [0.05, 0.006, 0.03], [0.01, 0.01, -0.05], '#a9c0c4', undefined, undefined, -0.8),
        g.pop());
    for (const x of [-0.98, 0.99]) trs(g, r, x, -0.4, 0.24, 4);
  },
  hrob(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      nahodny = r.int(0, 3),
      // čerstvý hrob má jen dřevěný kříž: na kámen nikdo neměl čas
      typ = (o as any).txt ? 1 : nahodny,
      PB = r.pick(['#84b9d8', '#9fc4a0', '#d0d4cc']),
      PL = worn(PB, 0.24, { s, low: 0.2 }),
      Z0 = -0.94,
      Z1 = 0.94,
      X = 0.46;
    // nízký plůtek s hroty; branka vpředu pootevřená
    const ty: [V2, V2, number][] = [
      [[-X, Z1], [-X, Z0], 5],
      [[X, Z1], [X, Z0], 5],
      [[-X, Z0], [X, Z0], 3]
    ];
    for (const [a, b, n] of ty) {
      for (const y of [0.12, 0.38]) nos(g, [a[0], y, a[1]], [b[0], y, b[1]], 0.022, 0.03, PL, { cap: false });
      for (let i = 0; i <= n; i++) {
        const x = lp(a[0], b[0], i / n),
          z = lp(a[1], b[1], i / n),
          h = i % n ? 0.5 : 0.58;
        nos(g, [x, 0, z], [x + r.f(-0.012, 0.012), h, z], 0.026, 0.026, PL, { cap: false });
        if (i % n == 0) (g.push().t(x, h, z), blob(g, 0.034, 0.034, 0.034, PL, { seg: 5, n: 3 }), g.pop());
        if (i < n) {
          const x2 = lp(a[0], b[0], (i + 0.5) / n),
            z2 = lp(a[1], b[1], (i + 0.5) / n);
          for (const q of [0, 1])
            nos(
              g,
              [q ? x : x2, 0.12, q ? z : z2],
              [q ? x2 : lp(a[0], b[0], (i + 1) / n), 0.38, q ? z2 : lp(a[1], b[1], (i + 1) / n)],
              0.013,
              0.013,
              PL,
              { cap: false }
            );
        }
      }
    }
    g.push().t(-X, 0, Z1);
    if (o.broken) g.ry(0.9);
    for (const y of [0.12, 0.38]) nos(g, [0, y, 0], [2 * X - 0.05, y, 0], 0.022, 0.028, PL, { cap: false });
    for (let i = 1; i < 5; i++) nos(g, [i * 0.18, 0.08, 0], [i * 0.18, 0.46, 0], 0.022, 0.022, PL, { cap: false });
    g.pop();
    // mohyla s květinami
    const Z = travni();
    patch(
      g,
      8,
      5,
      (u, v) => {
        const a = u * TAU,
          k = [1, 0.96, 0.78, 0.46, 0.2, 0][Math.round(v * 5)];
        return [
          cos(a) * -0.33 * k,
          [0, 0.1, 0.19, 0.24, 0.25, 0.25][Math.round(v * 5)] * (1 + 0.12 * nz(cos(a) + s, sin(a))),
          0.14 + sin(a) * 0.62 * k
        ];
      },
      p => mx(dk('#6b5844', 0.7 + 0.5 * nz(p[0] * 6 + s, p[2] * 6)), Z, sst(0.45, 0.7, nz2(p[0] * 3 + s, p[2] * 3))),
      { wrap: true }
    );
    const F = r.shuf(['#c23a2a', '#e0d4d8', '#d98a9a', '#d9a23c', '#7f8fc0']);
    const od = g.nor.length;
    for (let i = 0; i < 7; i++) {
      const x = (i % 2 ? 0.13 : -0.12) + r.f(-0.05, 0.05),
        z = -0.2 + i * 0.1 + r.f(-0.03, 0.03);
      kvet(g, [x, 0.29 + r.f(0, 0.05), z], 0.092, F[i % 3]);
      t3(g, [x - 0.05, 0.25, z + 0.05], [x + 0.05, 0.25, z + 0.06], [x, 0.3, z], '#4a6a3a');
    }
    svetly(g, od);
    // náhrobek podle semínka: plechový jehlan s hvězdou, kříž, kámen s fotografií
    const zf = -0.62,
      foto = (y: number, z: number) => {
        (g.push().t(0, y, z),
          disc(g, 0.075, '#e6dfca', { seg: 10, ry: 0.095 }),
          disc(g.push().t(0, 0, 0.005), 0.06, '#8f948c', { seg: 9, ry: 0.078 }),
          disc(g.push().t(0, 0.012, 0.005), 0.026, '#4a4640', { seg: 7, ry: 0.034 }),
          g.pop(),
          g.pop());
        t3(g, [-0.045, -0.055, 0.011], [0.045, -0.055, 0.011], [0, -0.005, 0.011], '#4a4640');
        g.pop();
      };
    if (typ == 0 || typ == 3) {
      const JE = worn(typ ? '#8f969a' : '#a83a2c', 0.3, { s, low: 0.4 });
      kv(g, 0, 0, zf, 0.42, 0.12, 0.32, zatek('#98938a', { s, f: 4 }), { b: 0.015 });
      hranol(g.push().t(0, 0, zf), obd4(-0.15, 0.15, 0.12), obd4(-0.07, 0.07, 0.055), 0.12, 0.92, JE);
      hranol(g, obd4(-0.07, 0.07, 0.055), obd4(-0.005, 0.005, 0.005), 0.92, 1.02, JE);
      g.pop();
      g.push().t(0, 1.14, zf);
      star(g, 0.125, typ ? '#c23a2a' : '#d9b04a');
      star(g.ry(PI), 0.125, typ ? '#c23a2a' : '#d9b04a');
      g.pop();
      foto(0.62, zf + 0.098);
      for (let i = 0; i < 2; i++)
        nos(g, [-0.07, 0.4 - i * 0.07, zf + 0.118 - i * -0.008], [0.07 - i * 0.03, 0.4 - i * 0.07, zf + 0.118 + i * 0.008], 0.018, 0.008, '#e6d8a4', {
          cap: false,
          up: [0, 0, 1]
        });
    } else if (typ == 1) {
      const D = drev('#8a7a66', s, 0.6);
      g.push().t(0, 0, zf).rz(r.f(-0.07, 0.07));
      nos(g, [0, 0, 0], [0, 1.3, 0], 0.09, 0.07, D, { n: 2 });
      nos(g, [-0.13, 1.14, 0.005], [0.13, 1.14, 0.005], 0.05, 0.06, D);
      nos(g, [-0.27, 0.93, 0.005], [0.27, 0.93, 0.005], 0.055, 0.07, D);
      nos(g, [-0.16, 0.56, 0.005], [0.16, 0.44, 0.005], 0.05, 0.06, D);
      for (const q of [-1, 1]) nos(g, [q * -0.0, 1.38, 0], [q * 0.3, 1.02, 0], 0.13, 0.025, '#5f6a62', { cap: false });
      foto(0.74, 0.045);
      g.pop();
      // věneček na kříži
      pipe(
        g,
        Array.from({ length: 9 }, (_, i) => [cos((i / 8) * TAU) * 0.13, 0.86 + sin((i / 8) * TAU) * 0.13, zf + 0.07] as V3),
        0.035,
        '#4a6a3a',
        { seg: 4 }
      );
      for (let i = 0; i < 4; i++)
        (kvet(
          g
            .push()
            .t(cos(i * 1.6) * 0.13, 0.86 + sin(i * 1.6) * 0.13, zf + 0.1)
            .rx(PI / 2),
          [0, 0, 0],
          0.045,
          F[i % 2]
        ),
          g.pop());
    } else {
      const K = zula('#6f6a68', s);
      kv(g, 0, 0, zf, 0.62, 0.12, 0.26, zatek('#98938a', { s, f: 4 }), { b: 0.015 });
      ext(
        g
          .push()
          .t(0, 0.12, zf + 0.06)
          .rz(r.f(-0.03, 0.03)),
        [
          [-0.25, 0],
          [0.25, 0],
          [0.27, 0.66],
          [0.14, 0.86],
          [-0.08, 0.92],
          [-0.26, 0.74]
        ],
        0.12,
        K,
        K
      );
      foto(0.6, 0.006);
      for (let i = 0; i < 3; i++)
        nos(g, [-0.15, 0.4 - i * 0.075, 0.006], [0.15 - (i % 2) * 0.06, 0.4 - i * 0.075, 0.006], 0.022, 0.008, '#d9c48a', {
          cap: false,
          up: [0, 0, 1]
        });
      g.pop();
    }
    // sklenička se svíčkou
    const [c, e] = zar('#ff8a3a', 1);
    rot(
      g.push().t(0.24, 0, 0.66),
      [
        [0.04, 0],
        [0.05, 0.03],
        [0.05, 0.13],
        [0.035, 0.14]
      ],
      on ? c : '#8f2a1c',
      { seg: 7, e: on ? e * 0.8 : -0.8 }
    );
    g.pop();
    if (on) (g.push().t(0.24, 0.17, 0.66), blob(g, 0.018, 0.045, 0.018, zar('#ffd27a', 1.6)[0], { seg: 5, n: 4 }), g.pop());
    trs(g, r, -0.36, -0.5, 0.24, 4);
    trs(g, r, 0.38, 0.2, 0.22, 4);
  },
  trafostanice(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      W = 2.66,
      H = 2.72,
      // červené, okrové nebo bílé (silikátové) cihly
      [CI, sil] = r.pick([
        [['#a8553a', '#96472f', '#b5674a', '#8a4230'], '#c9bfa6'],
        [['#a8553a', '#96472f', '#b5674a', '#8a4230'], '#c9bfa6'],
        [['#b8945c', '#a5824c', '#c4a470', '#967444'], '#9a4a34'],
        [['#bab4a4', '#a9a393', '#c8c2b2', '#9b9585'], '#9a4a34']
      ]) as [string[], string],
      ZD = (p: V3): C3 => {
        const pas = p[1] > 2.3 || (p[1] > 1.02 && p[1] < 1.2),
          q = pas ? C(sil) : C(CI[Math.floor(nz(p[0] * 7 + p[2] * 5, p[1] * 11, s) * 3.99)]);
        return mx(dk(q, 0.78 + 0.32 * nz2(p[0] * 1.6 + s, p[1] * 1.6, p[2] * 1.6)), '#8d877a', sst(0.42, 0.05, p[1]) * 0.8);
      };
    kv(g, 0, 0, 0, 2.94, 0.14, 2.94, zatek('#8b877b', { s, f: 2 }), { b: 0.04 });
    krabice(g, W, W, 0.14, H, ZD, { krok: 0.3 });
    for (const S of [0, 1, 2, 3])
      strana(g, W, W, S, g =>
        cihly(g, r, 30, -W / 2 + 0.05, W / 2 - 0.05, 0.5, 2.25, CI, {
          w: 0.24,
          h: 0.085,
          z: 0.01,
          ok: (x, y) => (S ? true : Math.abs(x + 0.35) > 0.85 || y > 2.15) && !(y > 0.98 && y < 1.22)
        })
      );
    // střecha s okapovým lemem a průchodkami
    kv(g, 0, H, 0, 2.98, 0.17, 2.98, zatek('#9a9589', { s: s + 5, f: 1.8 }), { b: 0.03 });
    kv(g, 0, H + 0.17, 0, 2.7, 0.035, 2.7, dk('#3f3b36', 1), { plain: true });
    nos(g, [-1.0, H + 0.3, 0.35], [1.0, H + 0.3, 0.35], 0.09, 0.09, KOV);
    for (const x of [-1.0, 1.0]) nos(g, [x, H + 0.15, 0.35], [x, H + 0.3, 0.35], 0.08, 0.08, KOV, { cap: false });
    const T: V3[] = [];
    for (const x of [-0.75, 0, 0.75]) {
      izolator(g, [x, H + 0.32, 0.35], [x, H + 0.64, 0.35], 0.12, 3);
      T.push([x, H + 0.67, 0.35]);
      lano(g, [x, H + 0.65, 0.35], [x * 0.9, H + 0.2, -0.75], 0.02, 0.018, TM, 3);
      izolator(g, [x * 0.9, H + 0.18, -0.75], [x * 0.9, H + 0.36, -0.78], 0.08, 2);
    }
    if (on) (jiskra(g, r, T[0], T[1], 0.016), jiskra(g, r, T[1], T[2], 0.013));
    // plechová vrata s bleskem, jedno křídlo při poruše vykopnuté
    const VR = worn(r.pick(['#6d8078', '#5f7f92', '#8a8a5a']), 0.26, { s, low: 0.4 });
    strana(g, W, W, 0, g => {
      g.push().t(-0.35, 0, 0);
      q4(
        g,
        [-0.74, 0.14, 0.008],
        [0.74, 0.14, 0.008],
        [0.74, 2.12, 0.008],
        [-0.74, 2.12, 0.008],
        '#17120f',
        undefined,
        on ? '#3a3f42' : '#241e1a',
        undefined,
        on ? 0.1 : 0
      );
      for (const x of [-0.76, 0.76]) nos(g, [x, 0.14, 0.02], [x, 2.16, 0.02], 0.08, 0.07, KOV, { cap: false });
      nos(g, [-0.8, 2.15, 0.02], [0.8, 2.15, 0.02], 0.07, 0.08, KOV);
      for (const q of [-1, 1]) {
        g.push().t(q * 0.72, 0, 0.04);
        if (o.broken && q < 0) g.ry(-0.2);
        const X0 = q < 0 ? 0 : -0.7,
          X1 = X0 + 0.7;
        pn(g, [X0, 0.18, 0], [X1, 0.18, 0], [X1, 2.08, 0], [X0, 2.08, 0], 3, 6, VR);
        for (const y of [0.2, 1.12, 2.06]) nos(g, [X0, y, 0.015], [X1, y, 0.015], 0.03, 0.06, VR, { cap: false });
        for (const x of [X0 + 0.03, X1 - 0.03]) nos(g, [x, 0.18, 0.015], [x, 2.08, 0.015], 0.06, 0.03, VR, { cap: false });
        if (q < 0) (blesk(g.push().t(0.35, 1.28, 0.03), 1.45), g.pop());
        else {
          for (let i = 0; i < 6; i++)
            nos(g, [X0 + 0.12, 1.4 + i * 0.085, 0.02], [X1 - 0.12, 1.4 + i * 0.085, 0.02], 0.03, 0.045, dk('#6d8078', 0.75), { cap: false });
          napis(g.push().t((X0 + X1) / 2, 0.7, 0.012), 'СТОЙ', 0.17, '#b5301f', { t: 0.035 });
          g.pop();
        }
        g.pop();
      }
      nos(g, [0, 0.95, 0.07], [0, 1.1, 0.07], 0.05, 0.05, '#c9a03c');
      g.pop();
      // lampa nad vraty
      nos(g, [-0.35, 2.42, 0], [-0.35, 2.46, 0.14], 0.04, 0.04, KOV);
      rot(
        g.push().t(-0.35, 2.32, 0.15),
        [
          [0.14, 0],
          [0.13, 0.05],
          [0.05, 0.12],
          [0, 0.14]
        ],
        '#5f6a62',
        { seg: 9 }
      );
      g.pop();
      svitidlo(g, -0.35, 2.31, 0.16, 0.07, '#ffd08a', on, 1.6);
      // úřední cedulka
      q4(g, [0.72, 1.38, 0.014], [1.12, 1.38, 0.014], [1.12, 1.66, 0.014], [0.72, 1.66, 0.014], '#d8d0b4');
      for (let i = 0; i < 3; i++)
        nos(g, [0.77, 1.45 + i * 0.06, 0.018], [1.07 - (i % 2) * 0.1, 1.45 + i * 0.06, 0.018], 0.018, 0.006, '#4a4640', {
          cap: false,
          up: [0, 0, 1]
        });
    });
    // pravý bok: žaluzie, kabelová chránička, okap
    strana(g, W, W, 1, g => {
      for (const x of [-0.6, 0.45]) {
        q4(
          g,
          [x - 0.36, 1.36, 0.012],
          [x + 0.36, 1.36, 0.012],
          [x + 0.36, 2.1, 0.012],
          [x - 0.36, 2.1, 0.012],
          on ? '#6f8f9a' : '#1c1815',
          undefined,
          undefined,
          undefined,
          on ? 0.5 : 0
        );
        for (let i = 0; i < 7; i++)
          nos(g, [x - 0.38, 1.4 + i * 0.11, 0.03], [x + 0.38, 1.4 + i * 0.11, 0.03], 0.055, 0.045, dk('#6d8078', 0.85), { cap: false });
        for (const q of [-0.39, 0.39]) nos(g, [x + q, 1.33, 0.03], [x + q, 2.13, 0.03], 0.05, 0.06, KOV, { cap: false });
      }
      pipe(
        g,
        [
          [1.12, 0.1, 0.06],
          [1.12, 1.5, 0.06],
          [1.12, 2.68, 0.06]
        ],
        0.05,
        '#5f5a50',
        { seg: 6 }
      );
      kv(g, -0.95, 0.35, 0.09, 0.42, 0.55, 0.16, worn('#8d9088', 0.35, { s }), { b: 0.02 });
      (g.push().t(-0.95, 0.56, 0.175), blesk(g, 0.5), g.pop());
    });
    if (o.broken)
      strana(g, W, W, 0, g => {
        for (let i = 0; i < 6; i++)
          t3(
            g,
            [-1.1 + i * 0.28, 2.16, 0.02],
            [-0.8 + i * 0.28, 2.16, 0.02],
            [-0.98 + i * 0.28 + r.f(-0.1, 0.1), 2.45 + r.f(0, 0.22), 0.02],
            '#1f1a17'
          );
      });
    for (let i = 0; i < 6; i++) trs(g, r, i % 2 ? 1.44 : r.f(-1.3, 1.3), i % 2 ? r.f(-1.3, 1.3) : 1.44, 0.3, 5);
  },
  stozar_vn(g, r, o) {
    const s = r.f(0, 40),
      ZN = worn('#a4aaa8', 0.3, { s, f: 0.8, rust: '#7a4e36' }),
      LA = '#2a2826',
      B = 1.16,
      n1 = 6;
    // patky, spodní rozkročená část, dřík, hrot
    for (const x of [-1, 1])
      for (const z of [-1, 1]) kv(g, x * 1.2, 0, z * 1.2, 0.52, 0.32, 0.52, zatek('#98938a', { s: s + x * 3 + z, f: 3 }), { b: 0.03 });
    const Y1 = 9.6,
      Y2 = 15;
    mriz(g, mezi(roh(-B, B, -B, B, 0.3), roh(-0.42, 0.42, -0.42, 0.42, Y1)), n1, 0.13, 0.075, ZN, { vzor: 'X', t: k => 1 - (1 - k / n1) ** 1.25 });
    mriz(g, mezi(roh(-0.42, 0.42, -0.42, 0.42, Y1), roh(-0.3, 0.3, -0.3, 0.3, Y2)), 7, 0.1, 0.06, ZN, { vzor: 'Z' });
    for (const [x, z] of [
      [-0.3, -0.3],
      [0.3, -0.3],
      [0.3, 0.3],
      [-0.3, 0.3]
    ])
      nos(g, [x, Y2, z], [0, 15.95, 0], 0.08, 0.08, ZN, { cap: false });
    // konzoly podél X, závěsy a přetrhané dráty (vedení běželo podél Z)
    const K: [number, number][] = [
      [10.2, 2.9],
      [12.1, 2.3],
      [14, 1.75]
    ];
    K.forEach(([y, L], j) => {
      for (const q of [-1, 1]) {
        const T: V3 = [q * L, y + 0.05, 0],
          sk = o.broken && j == 0 && q > 0 ? -1.1 : 0;
        T[1] += sk;
        for (const z of [-0.36, 0.36]) {
          nos(g, [q * 0.36, y, z], T, 0.07, 0.07, ZN, { cap: false });
          nos(g, [q * 0.34, y + 0.85, z * 0.9], T, 0.055, 0.055, ZN, { cap: false });
          for (const t of [0.35, 0.68])
            nos(
              g,
              [lp(q * 0.36, T[0], t), lp(y, T[1], t), z * (1 - t)],
              [lp(q * 0.34, T[0], t - 0.15), lp(y + 0.85, T[1], t - 0.15), z * (1.15 - t)],
              0.04,
              0.04,
              ZN,
              { cap: false }
            );
        }
        const D: V3 = [T[0], T[1] - 1.0, 0];
        izolator(g, add(T, [0, -0.08, 0]), D, 0.15, 4, '#7f9a94', 5);
        // každý drát dopadl jinak: visí, stočil se, nebo čouhá do strany
        const m = (j * 2 + (q > 0 ? 1 : 0) + Math.floor(s)) % 3,
          zs = nz(j * 3.1, q, s) > 0.5 ? 1 : -1;
        if (m == 0)
          pipe(
            g,
            [
              D,
              [D[0], D[1] - 0.9, zs * 0.35],
              [D[0] + q * 0.15, D[1] - 2.4, zs * 0.5],
              [D[0] + q * 0.1, D[1] - 4 - j * 0.6, zs * 0.42],
              [D[0] + q * 0.35, D[1] - 4.8 - j * 0.6, zs * 0.75]
            ],
            0.026,
            LA,
            { seg: 3 }
          );
        else if (m == 1)
          pipe(
            g,
            [
              [D[0], D[1] - 0.1, -zs * 0.7],
              D,
              [D[0], D[1] - 0.35, zs * 0.9],
              [D[0] + 0.1, D[1] - 1.2, zs * 1.7],
              [D[0] + 0.05, D[1] - 2.3, zs * 2.05],
              [D[0] - 0.2, D[1] - 2.5, zs * 1.8]
            ],
            0.026,
            LA,
            { seg: 3 }
          );
        else
          pipe(g, [[D[0], D[1] - 0.45, -1.9], [D[0], D[1] - 0.12, -0.9], D, [D[0], D[1] - 0.12, 0.9], [D[0], D[1] - 0.45, 1.9]], 0.026, LA, {
            seg: 3
          });
      }
    });
    // výstražná cedule, žebřík, ptáci na konzole
    g.push().t(0, 2.55, 0.98).rx(-0.085);
    kv(g, 0, -0.06, -0.01, 0.78, 0.7, 0.02, '#d8d0b4', { plain: true });
    blesk(g.t(0, 0.04, 0.004), 1.35);
    g.pop();
    zebrik(g, [0.98, 0.5, 0.35], [0.42, 9.4, 0.05], 0.34, 16, '#7a7f7c', [1, 0, 0], 0.03);
    for (const [x, z] of [
      [-1.5, 0.1],
      [-1.25, 0.14],
      [0.95, 0.1],
      [-1.9, 0.05]
    ]) {
      g.push()
        .t(x, 14.12 - Math.abs(x) * 0 + 0.06, z)
        .ry(r.f(-1, 1));
      if (Math.abs(x) > 1.6) g.t(0, -1.9, 0);
      telo(
        g,
        [
          [[0, 0, 0], 0.02, 0.03],
          [[0, 0.08, 0.01], 0.055, 0.075],
          [[0, 0.16, 0.03], 0.045, 0.05],
          [[0, 0.22, 0.05], 0.03, 0.035],
          [[0, 0.25, 0.05], 0.005, 0.005]
        ],
        '#1f1c1b',
        5
      );
      t3(g, [-0.03, 0.09, -0.04], [0.03, 0.09, -0.04], [0, 0.0, -0.2], '#1f1c1b');
      g.pop();
    }
    for (let i = 0; i < 5; i++) trs(g, r, r.f(-1.3, 1.3), r.f(-1.3, 1.3), 0.34, 5);
  },
  radar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZE = worn('#66735a', 0.26, { s, f: 1.2, rust: '#6b4a34' }),
      TZ = '#454d3d';
    // podvozek: rám, kola, opěry s talíři
    for (const z of [-0.62, 0.62]) nos(g, [-1.9, 0.72, z], [1.95, 0.72, z], 0.14, 0.2, TZ, { n: 2 });
    for (const x of [-1.05, 1.15])
      for (const q of [-1, 1]) {
        g.push().t(x, 0.46, q * 0.98);
        if (q < 0) g.ry(PI);
        tyre(g, 0.46, 0.27, '#66735a', { seg: 10 });
        g.pop();
      }
    nos(g, [1.9, 0.7, 0], [2.42, 0.34, 0], 0.14, 0.14, TZ);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        nos(g, [x * 1.35, 0.78, z * 0.7], [x * 2.0, 0.62, z * 2.05], 0.14, 0.16, ZE);
        valec(g, [x * 2.0, 0.1, z * 2.05], [x * 2.0, 0.74, z * 2.05], 0.055, KOV, 6);
        rot(
          g.push().t(x * 2.0, 0, z * 2.05),
          [
            [0.28, 0],
            [0.26, 0.05],
            [0.07, 0.12]
          ],
          KOV,
          { seg: 8 }
        );
        g.pop();
      }
    // kabina s obloučkovou střechou, dveře, okénka, větrák
    kv(g, 0, 0.82, 0, 3.1, 1.72, 1.86, ZE, { b: 0.09 });
    kv(g, 0, 2.54, 0, 2.7, 0.1, 1.5, ZE, { b: 0.04 });
    strana(g, 3.1, 1.86, 0, g => {
      pn(g, [-0.98, 0.95, 0.015], [-0.36, 0.95, 0.015], [-0.36, 2.35, 0.015], [-0.98, 2.35, 0.015], 2, 4, p => dk(ZE(p), 0.86));
      for (const [a, b] of [
        [
          [-1.0, 0.93],
          [-1.0, 2.37]
        ],
        [
          [-0.34, 0.93],
          [-0.34, 2.37]
        ],
        [
          [-1.0, 2.37],
          [-0.34, 2.37]
        ]
      ] as [V2, V2][])
        nos(g, [a[0], a[1], 0.02], [b[0], b[1], 0.02], 0.035, 0.03, TZ, { cap: false, up: [0, 0, 1] });
      const [c, e] = zar('#ffb35a', 0.55);
      for (const x of [-0.67, 0.35, 0.95]) {
        q4(
          g,
          [x - 0.17, 1.82, 0.022],
          [x + 0.17, 1.82, 0.022],
          [x + 0.17, 2.12, 0.022],
          [x - 0.17, 2.12, 0.022],
          on ? dk(c, 0.8) : '#1f2a2e',
          undefined,
          on ? c : '#6f858c',
          undefined,
          on ? e : -0.9
        );
        for (const [a, b] of [
          [
            [-0.19, 1.8],
            [0.19, 1.8]
          ],
          [
            [-0.19, 2.14],
            [0.19, 2.14]
          ],
          [
            [-0.19, 1.8],
            [-0.19, 2.14]
          ],
          [
            [0.19, 1.8],
            [0.19, 2.14]
          ]
        ] as [V2, V2][])
          nos(g, [x + a[0], a[1], 0.025], [x + b[0], b[1], 0.025], 0.035, 0.035, TZ, { cap: false, up: [0, 0, 1] });
      }
      nos(g, [-0.44, 1.5, 0.05], [-0.44, 1.64, 0.05], 0.03, 0.03, '#c9ccc4');
      for (let i = 0; i < 5; i++)
        q4(g, [0.2, 1.1 + i * 0.09, 0.014], [0.8, 1.1 + i * 0.09, 0.014], [0.8, 1.14 + i * 0.09, 0.014], [0.2, 1.14 + i * 0.09, 0.014], '#23281e');
      napis(g.push().t(1.16, 1.15, 0.014), '07', 0.3, '#d8d0b4', { t: 0.05 });
      g.pop();
      zebrik(g, [-0.67, 0.06, 0.42], [-0.67, 0.92, 0.06], 0.42, 4, KOV, [0, 0, 1], 0.035);
    });
    strana(g, 3.1, 1.86, 1, g => {
      (g.push().t(0, 1.75, 0.02), disc(g, 0.38, '#2a3026', { seg: 12 }), g.pop());
      for (let i = 0; i < 6; i++)
        nos(g, [0, 1.75, 0.035], [cos(i * 1.047) * 0.37, 1.75 + sin(i * 1.047) * 0.37, 0.035], 0.05, 0.02, '#8d9088', { cap: false, up: [0, 0, 1] });
      pipe(
        g,
        Array.from({ length: 13 }, (_, i) => [cos((i / 12) * TAU) * 0.4, 1.75 + sin((i / 12) * TAU) * 0.4, 0.03] as V3),
        0.03,
        TZ,
        { seg: 4 }
      );
    });
    // točna a stožár
    valec(g, [0, 2.62, 0], [0, 2.85, 0], 0.62, TZ, 12);
    rot(
      g.push().t(0, 2.85, 0),
      [
        [0.5, 0],
        [0.48, 0.22],
        [0.2, 0.34],
        [0.17, 1.3],
        [0.2, 1.34],
        [0, 1.36]
      ],
      ZE,
      { seg: 10 }
    );
    g.pop();
    // anténa: prohnutá síť z vodorovných prutů na žebrech, ozařovač na rameni
    g.push()
      .t(0, 4.95, 0)
      .ry(o.broken ? -0.5 : r.f(-0.25, 1.75))
      .rx(o.broken ? 0.42 : -0.08);
    const W = 2.42,
      H = 1.62,
      f = (x: number, y: number): V3 => [x, y, -0.35 + 0.13 * x * x + 0.17 * y * y],
      SV = worn('#b5b8a8', 0.22, { s, rust: '#8a5a3c' }),
      obr = (x: number) => H * Math.sqrt(Math.max(0, 1 - 0.62 * (x / W) ** 2));
    for (let i = 0; i < 13; i++) {
      const y = lp(-H * 0.94, H * 0.94, i / 12),
        q = W * Math.min(1, Math.sqrt(Math.max(0.05, (1 - (y / H) ** 2) / 0.62)));
      if (o.broken && (i == 9 || i == 4)) continue;
      pipe(
        g,
        Array.from({ length: 9 }, (_, k) => f(lp(-q, q, k / 8), y)),
        0.022,
        SV,
        { seg: 3 }
      );
    }
    for (let i = 0; i < 9; i++) {
      const x = lp(-W, W, i / 8),
        h = obr(x);
      pipe(
        g,
        Array.from({ length: 6 }, (_, k) => add(f(x, lp(-h, h, k / 5)), [0, 0, -0.04])),
        i % 4 ? 0.03 : 0.045,
        i % 2 ? '#a5402c' : SV,
        { seg: 4 }
      );
    }
    for (const q of [-1, 1])
      pipe(
        g,
        Array.from({ length: 9 }, (_, k) => {
          const x = lp(-W, W, k / 8);
          return f(x, q * obr(x));
        }),
        0.045,
        SV,
        { seg: 4 }
      );
    // zadní vzpěry
    for (const x of [-1.2, 1.2]) for (const y of [-0.8, 0.8]) nos(g, [0, 0, -0.75], add(f(x, y), [0, 0, -0.05]), 0.06, 0.06, TZ, { cap: false });
    kv(g, 0, -0.3, -0.75, 0.42, 0.6, 0.45, ZE, { b: 0.03 });
    nos(g, [0, -0.5, -0.6], [0, -0.72, 0], 0.16, 0.16, TZ);
    // ozařovač
    nos(g, f(0, -1.45), [0, -0.62, 1.35], 0.07, 0.08, TZ, { cap: false });
    for (const x of [-0.9, 0.9]) nos(g, f(x, -1.2), [0, -0.6, 1.35], 0.035, 0.035, TZ, { cap: false });
    kv(g, 0, -0.66, 1.36, 1.0, 0.22, 0.16, '#a5402c', { b: 0.02 });
    g.pop();
    // červená svítilna na střeše, kabel k zemi
    nos(g, [1.3, 2.6, 0.6], [1.3, 3.0, 0.6], 0.04, 0.04, KOV);
    svitidlo(g, 1.3, 3.08, 0.6, 0.12, '#ff2a14', on, 1.6);
    pipe(
      g,
      [
        [-1.5, 1.2, 0.95],
        [-1.7, 0.5, 1.15],
        [-1.75, 0.04, 1.4],
        [-1.3, 0.03, 1.75],
        [-1.75, 0.03, 2.2]
      ],
      0.035,
      TM,
      { seg: 4 }
    );
    for (let i = 0; i < 6; i++) trs(g, r, r.f(-2.3, 2.3), r.f(-2.3, 2.3), 0.3, 5);
  },
  vodojem(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      B = r.pick(['#a9b3ae', '#9fb0b8', '#b3ad98']),
      // rez stéká od svarů dolů
      PL = (p: V3): C3 => {
        const a = Math.atan2(p[0], p[2]),
          st = nz(a * 7 + s, 3.1),
          pruh = sst(0.55, 0.85, nz2(a * 5 + s, p[1] * 0.35)) * 0.85,
          pod = p[1] < 9 ? sst(5, 8.6, p[1]) * sst(0.45, 0.8, st) : 0;
        return mx(dk(B, 0.76 + 0.34 * nz2(a * 2 + s, p[1] * 0.8)), '#8a4a2c', Math.min(0.9, pruh * 0.75 + pod * 0.7 + sst(1.4, 0.4, p[1]) * 0.5));
      };
    nasyp(g, 1.9, 0.42, s);
    rot(
      g,
      [
        [1.12, 0],
        [1.1, 0.42],
        [0.95, 0.5],
        [0.6, 0.5]
      ],
      zatek('#98938a', { s, f: 2 }),
      { seg: 14 }
    );
    rot(
      g,
      [
        [0.58, 0.45],
        [0.58, 2],
        [0.58, 3.4],
        [0.58, 4.8],
        [0.58, 6.2],
        [0.58, 7.6],
        [0.6, 8.5],
        [1.0, 9.0],
        [1.46, 9.42],
        [1.5, 9.6],
        [1.5, 10.3],
        [1.5, 11.1],
        [1.5, 11.42],
        [1.2, 11.8],
        [0.5, 12.12],
        [0.22, 12.18]
      ],
      PL,
      { seg: 18, e: -0.15 }
    );
    for (const [y, R] of [
      [2, 0.6],
      [4.8, 0.6],
      [7.6, 0.6],
      [9.58, 1.52],
      [10.4, 1.52],
      [11.4, 1.52]
    ] as V2[])
      rot(
        g,
        [
          [R, y - 0.035],
          [R + 0.03, y],
          [R, y + 0.035]
        ],
        p => dk(PL(p), 0.72),
        { seg: 18 }
      );
    // modrý pruh s vlnkami kolem nádrže
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU,
        b = ((i + 1) / 18) * TAU,
        P = (w: number, y: number): V3 => [sin(w) * 1.512, y, cos(w) * 1.512];
      q4(
        g,
        P(a, 10.62),
        P(b, 10.62),
        P(b, 11.0 + 0.09 * sin((i + 1) * 1.57)),
        P(a, 11.0 + 0.09 * sin(i * 1.57)),
        mx(dk('#4a86a0', 0.85 + 0.2 * nz(i * 2.1, s)), PL(P(a, 10.8)), 0.25 + 0.35 * nz(i * 1.7, s + 3)),
        undefined,
        undefined,
        undefined,
        -0.15
      );
    }
    // žebřík s obloukovým košem
    zebrik(g, [0.0, 0.6, 0.72], [0, 9.0, 0.72], 0.38, 20, '#6b6860', [0, 0, 1], 0.035);
    zebrik(g, [0.0, 8.9, 1.58], [0, 11.9, 1.58], 0.38, 8, '#6b6860', [0, 0, 1], 0.035);
    for (const y of [3.4, 4.8, 6.2, 7.6])
      pipe(
        g,
        arc(0, 0.72, 0.36, 0.1, PI - 0.1, 5).map(([x, z]) => [x, y, z] as V3),
        0.018,
        '#6b6860',
        { seg: 3 }
      );
    for (const x of [-0.25, 0.25]) nos(g, [x, 3.4, 1.0], [x, 7.6, 1.0], 0.025, 0.025, '#6b6860', { cap: false });
    zabradli(
      g,
      Array.from({ length: 13 }, (_, i) => [sin((i / 12) * TAU) * 1.2, 11.8, cos((i / 12) * TAU) * 1.2] as V3).filter((_, i) => i > 0 && i < 12),
      0.42,
      '#6b6860',
      { krok: 0.7, tl: 0.035 }
    );
    // dvířka v patě, armatura s kohoutem, skříňka s lampou
    g.push().ry(0.75);
    kv(g, 0, 0.62, 0.55, 0.5, 0.86, 0.1, worn('#5f7268', 0.35, { s }), { b: 0.02 });
    (g.push().t(0, 0.95, 0.605), blesk(g, 0.62), g.pop());
    svitidlo(g, 0, 1.68, 0.68, 0.07, '#ffb35a', on, 1.6);
    nos(g, [0, 1.74, 0.56], [0, 1.78, 0.72], 0.03, 0.1, KOV);
    g.pop();
    pipe(
      g,
      [
        [-0.5, 0.75, 0.3],
        [-1.0, 0.75, 0.62],
        [-1.05, 0.72, 0.65],
        [-1.05, 0.46, 0.65]
      ],
      0.07,
      '#7a4a34',
      { seg: 6 }
    );
    kolo(
      g
        .push()
        .t(-0.82, 0.9, 0.52)
        .rx(PI / 2),
      0.13,
      0.02,
      '#b5301f',
      { lou: 4, seg: 8 }
    );
    g.pop();
    louze(g, -1.15, 0.95, SEZ.rost ? '#3a464a' : '#a9bcc4', s, -0.9, 0.03, 9);
    // zima: rampouchy z přepadu a ledový krunýř na dříku
    if (SEZ.rost == 0) {
      const od = g.nor.length;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + r.f(-0.05, 0.05),
          R = lp(1.05, 1.46, nz(i * 1.3, s)),
          y = 9.0 + ((R - 1.0) / 0.46) * 0.42,
          L = 0.35 + 1.5 * nz(i * 2.7, s + 1) ** 2;
        pipe(
          g,
          [
            [sin(a) * R, y, cos(a) * R],
            [sin(a) * R, y - L, cos(a) * R]
          ],
          [0.055, 0],
          '#b9d0da',
          { seg: 4, e: -0.8 }
        );
      }
      patch(
        g,
        7,
        8,
        (u, v) => {
          const a = 0.35 + u * 1.5,
            y = lp(0.45, 8.6, v),
            k = 0.6 + 0.2 * sin(PI * u) * (0.45 + 0.6 * nz2(u * 4 + s, v * 7));
          return [sin(a) * k, y, cos(a) * k];
        },
        (p, u, v) => dk('#b5ccd6', 0.8 + 0.35 * nz(u * 9, v * 14)),
        { e: -0.75 }
      );
      bezSnehu(g, od);
    }
    // čapí hnízdo na poklopu; v teplých měsících i s čápem
    for (let i = 0; i < 26; i++) {
      const a = (i / 13) * TAU + r.f(-0.2, 0.2),
        R = 0.36 + r.f(-0.06, 0.08),
        y = 12.2 + (i % 13 == i ? 0 : 0.11) + r.f(0, 0.05);
      nos(
        g,
        [sin(a) * R, y, cos(a) * R],
        [sin(a + 0.95) * (R + 0.05), y + r.f(0.0, 0.08), cos(a + 0.95) * (R + 0.05)],
        0.035,
        0.04,
        dk('#6b553c', r.f(0.7, 1.2)),
        { cap: false }
      );
    }
    rot(
      g.push().t(0, 12.16, 0),
      [
        [0.36, 0],
        [0.4, 0.14],
        [0.2, 0.12],
        [0, 0.1]
      ],
      '#4a3a2a',
      { seg: 9 }
    );
    g.pop();
    if (SEZ.rost == 1 || SEZ.rost == 2) {
      g.push()
        .t(0.02, 12.28, 0)
        .ry(0.4 + r.f(-0.6, 0.6))
        .s(0.8, 0.8, 0.8);
      for (const z of [-0.04, 0.04]) nos(g, [0, 0, z], [0, 0.34, z], 0.018, 0.018, '#c9502c', { cap: false });
      telo(
        g.push().t(0, 0.42, 0).rz(0.28),
        [
          [[-0.02, -0.1, 0], 0.05, 0.04],
          [[0, -0.03, 0], 0.15, 0.1],
          [[0.03, 0.06, 0], 0.15, 0.1],
          [[0.09, 0.14, 0], 0.07, 0.06],
          [[0.13, 0.26, 0], 0.035, 0.035],
          [[0.13, 0.36, 0], 0.045, 0.045],
          [[0.13, 0.41, 0], 0.01, 0.01]
        ],
        '#eeeade',
        7
      );
      nos(g, [0.16, 0.36, 0], [0.42, 0.24, 0], 0.03, 0.03, '#c9502c');
      t3(g, [0.02, 0.05, 0.1], [-0.08, -0.06, 0.09], [-0.3, 0.0, 0.03], '#23201e');
      t3(g, [0.02, 0.05, -0.1], [-0.08, -0.06, -0.09], [-0.3, 0.0, -0.03], '#23201e');
      g.pop();
      g.pop();
    }
    for (let i = 0; i < 6; i++) trs(g, r, r.f(-1.8, 1.8), i % 2 ? r.f(1.2, 1.8) : -r.f(1.2, 1.8), 0.3, 5);
  },
  lokomotiva(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ba = r.pick(['#3f6e4a', '#356455', '#4c7040']),
      pr = r.pick(['#e0b23c', '#e6d6a4', '#d9742c']),
      PL = worn(ba, 0.2, { s, f: 0.9, rust: '#7a4a34' }),
      ST = '#4a4a44',
      XB = -6.4,
      XF = 4.7,
      W = 1.42,
      YS = 3.4,
      yStr = (t: number) => YS + 0.58 * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.4), 0.7),
      zE = (y: number) => (y > 3.05 ? lp(W, 1.33, (y - 3.05) / 0.35) : W),
      BA = (p: V3): C3 =>
        p[1] > YS + 0.05
          ? mx(dk('#6b6c64', 0.75 + 0.4 * nz2(p[0] * 0.8 + s, p[2] * 2)), '#2a2623', 0.6 * sst(1.6, 0.3, Math.abs(p[0] - 1.3)))
          : dk(PL(p), p[1] < 1.25 ? 0.7 : 1);
    trat(g, r, 13.7, o);
    for (const x of [-4.0, 3.55]) podvozek(g, x, [-1.36, 0, 1.36], 0.5, '#7a776c', s + x);
    sprahlo(g, 6.42, 1);
    sprahlo(g, -6.5, -1);
    // skříň: boky a klenutá střecha
    const PR: V2[] = [
      [W, 1.2],
      [W, 1.6],
      [W, 2.2],
      [W, 3.05],
      ...[1, 0.8, 0.5, 0.2, -0.2, -0.5, -0.8, -1].map(t => [1.33 * t, yStr(t)] as V2),
      [-W, 3.05],
      [-W, 2.2],
      [-W, 1.6],
      [-W, 1.2]
    ];
    patch(
      g,
      PR.length - 1,
      14,
      (u, v) => {
        const [z, y] = PR[Math.round(u * (PR.length - 1))];
        return [lp(XF, XB, v), y, z];
      },
      BA
    );
    // příď: x podle výšky, k bokům zaoblená
    const FX: V2[] = [
        [1.08, 6.42],
        [1.7, 6.5],
        [2.35, 6.44],
        [2.62, 6.32],
        [YS, 5.86]
      ],
      F = (y: number) => {
        for (let i = 1; i < FX.length; i++)
          if (y <= FX[i][0] || i == FX.length - 1) return lp(FX[i - 1][1], FX[i][1], (y - FX[i - 1][0]) / (FX[i][0] - FX[i - 1][0]));
        return FX[0][1];
      },
      N = (t: number, y: number, k = 0): V3 => [F(y) - 0.78 * Math.abs(t) ** 2.7 + k, y, zE(y) * t + k * 0.6 * t],
      YY = [1.08, 1.4, 1.7, 2.02, 2.35, 2.62, 3.0, YS];
    patch(g, 12, YY.length - 1, (u, v) => N(1 - 2 * u, YY[Math.round(v * (YY.length - 1))]), BA);
    for (const q of [1, -1])
      patch(
        g,
        YY.length - 1,
        2,
        (u, v) => {
          const y = YY[Math.round(u * (YY.length - 1))],
            a = N(q, y);
          return [lp(a[0], XF, v), y, a[2]];
        },
        BA,
        { flip: q < 0 }
      );
    patch(
      g,
      12,
      3,
      (u, v) => {
        const t = 1 - 2 * u,
          a = N(t, YS);
        return [lp(a[0], XF, v), lp(YS, yStr(t), Math.pow(sin((v * PI) / 2), 0.8)), 1.33 * t];
      },
      BA
    );
    // pruh: na přídi do V, po bocích rovně; dole červená linka
    patch(
      g,
      16,
      1,
      (u, v) => {
        const t = 1 - 2 * u;
        return N(t, 1.62 + 0.52 * Math.abs(t) + (v - 0.5) * 0.24, 0.014);
      },
      p => dk(pr, 0.78 + 0.35 * nz2(p[1] * 2 + s, p[2] * 2))
    );
    for (const q of [1, -1]) {
      const a = N(1, 2.14)[0];
      patch(
        g,
        1,
        16,
        (u, v) => [lp(a, XB, v), 2.02 + 0.24 * u, q * (W + 0.012)],
        p => dk(pr, 0.72 + 0.42 * nz2(p[0] * 1.3 + s, q)),
        { flip: q < 0 }
      );
      nos(g, [N(1, 1.2)[0] - 0.05, 1.24, q * (W + 0.01)], [XB, 1.24, q * (W + 0.01)], 0.07, 0.13, '#a5382a', { n: 6 });
    }
    // čelní okna ve dvou dílech, stěrače
    const [cs, es] = zar('#ffc27a', 0.55),
      SK = (sv: boolean): [Cl, Cl, number] => (sv ? [dk(cs, 0.75), cs, es] : ['#1c282d', '#86a0a8', -0.92]);
    for (const q of [1, -1]) {
      const t0 = q > 0 ? 0.84 : -0.04,
        t1 = q > 0 ? 0.04 : -0.84,
        u0 = q > 0 ? 0.8 : -0.09,
        u1 = q > 0 ? 0.09 : -0.8,
        [a, b, e] = SK(on);
      patch(g, 4, 1, (u, v) => N(lp(t0, t1, u), lp(2.68, 3.34, v), 0.016), '#23211e');
      patch(
        g,
        4,
        1,
        (u, v) => N(lp(u0, u1, u), lp(2.74, 3.28, v), 0.03),
        (p, u, v) => (o.broken && q > 0 ? C('#0f0d0c') : v > 0.5 ? C(b) : C(a)),
        { e: o.broken && q > 0 ? 0 : e }
      );
      if (o.broken && q > 0) t3(g, N(0.8, 2.74, 0.034), N(0.4, 2.74, 0.034), N(0.8, 3.15, 0.034), '#86a0a8', undefined, undefined, -0.9);
      nos(g, N(q * 0.42, 2.72, 0.05), N(q * 0.22, 3.12, 0.05), 0.02, 0.02, TM, { cap: false });
    }
    // reflektor nahoře, dvě světla dole, číslo na čele
    const [ch, eh] = zar('#fff0cc', 1.7);
    g.push().t(5.36, 3.7, 0);
    pipe(
      g,
      [
        [-0.35, -0.02, 0],
        [0.18, 0, 0],
        [0.36, 0, 0]
      ],
      [0.16, 0.24, 0.25],
      PL,
      { seg: 11 }
    );
    disc(
      g
        .push()
        .t(0.35, 0, 0)
        .ry(PI / 2),
      0.21,
      on ? ch : '#a9b8b8',
      { seg: 11, e: on ? eh : -0.9 }
    );
    g.pop();
    g.pop();
    for (const q of [-1, 1]) {
      const p = N(q * 0.7, 1.5, 0);
      g.push()
        .t(p[0] + 0.02, p[1], p[2])
        .ry(PI / 2 - q * 0.3);
      kv(g, 0, -0.13, 0, 0.46, 0.26, 0.12, '#c9ccc4', { b: 0.03 });
      for (const [x, c, e2] of [
        [-0.11, '#ffe2b0', 1.2],
        [0.11, '#ff3a1c', 1.1]
      ] as [number, string, number][])
        (disc(g.push().t(x * q, 0, 0.065), 0.09, on ? zar(c, e2)[0] : dk(c, 0.45), { seg: 8, e: on ? zar(c, e2)[1] : -0.7 }), g.pop());
      g.pop();
    }
    g.push()
      .t(6.5, 2.2, 0)
      .ry(PI / 2)
      .rx(-0.07);
    napis(g, '0' + r.int(114, 989), 0.26, '#e6dfca', { t: 0.05 });
    g.pop();
    // pluh s pruhy, madla, stupačky
    for (const q of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        const P = (k: number, y: number): V3 => [lp(6.72, 6.05, k) - (y < 0.6 ? 0 : 0.18), y, q * lp(0, 1.32, k)],
          a = P(i / 5, 0.36),
          b = P((i + 1) / 5, 0.36),
          c = P((i + 1) / 5, 0.92),
          d = P(i / 5, 0.92),
          k = i % 2 ? '#2a2623' : pr;
        q > 0 ? q4(g, b, a, d, c, dk(k, 0.8), undefined, k) : q4(g, a, b, c, d, dk(k, 0.8), undefined, k);
      }
      pipe(g, [N(q * 0.92, 1.35, 0.03), N(q * 0.92, 1.8, 0.09), N(q * 0.92, 2.45, 0.03)], 0.022, '#c9ccc4', { seg: 4 });
    }
    // boky
    for (const S of [0, 2])
      strana(g, 12.8, 2 * W, S, g => {
        const m = S ? -1 : 1, // zadní bok je zrcadlo: kabina je pro něj vlevo
          okn = (x: number, y: number, w: number, h: number, sv: boolean) => {
            const [a, b, e] = SK(sv);
            q4(
              g,
              [x - w / 2 - 0.05, y - 0.05, 0.012],
              [x + w / 2 + 0.05, y - 0.05, 0.012],
              [x + w / 2 + 0.05, y + h + 0.05, 0.012],
              [x - w / 2 - 0.05, y + h + 0.05, 0.012],
              '#c9ccc4',
              undefined,
              undefined,
              undefined,
              -0.4
            );
            q4(g, [x - w / 2, y, 0.022], [x + w / 2, y, 0.022], [x + w / 2, y + h, 0.022], [x - w / 2, y + h, 0.022], a, undefined, b, undefined, e);
          };
        // kabina: boční okno, dveře s oknem a madly, schůdky
        okn(m * 5.02, 2.5, 0.5, 0.55, on);
        for (const q of [-0.36, 0.36]) nos(g, [m * 4.2 + q, 1.22, 0.015], [m * 4.2 + q, 3.18, 0.015], 0.035, 0.03, dk(ba, 0.6), { cap: false });
        nos(g, [m * 4.2 - 0.36, 3.18, 0.015], [m * 4.2 + 0.36, 3.18, 0.015], 0.03, 0.035, dk(ba, 0.6), { cap: false });
        okn(m * 4.2, 2.5, 0.42, 0.55, on);
        for (const q of [-0.46, 0.46]) nos(g, [m * 4.2 + q, 1.3, 0.07], [m * 4.2 + q, 2.55, 0.07], 0.035, 0.035, '#c9ccc4', { cap: false });
        for (let i = 0; i < 3; i++) kv(g, m * 4.2, 0.42 + i * 0.23, 0.02, 0.56, 0.04, 0.2, '#5a544b', { plain: true });
        // žaluzie strojovny
        for (const [x0, x1] of [
          [-5.75, -3.5],
          [-0.6, 1.5]
        ]) {
          const a = Math.min(m * x0, m * x1),
            b = Math.max(m * x0, m * x1);
          q4(g, [a, 2.42, 0.012], [b, 2.42, 0.012], [b, 3.04, 0.012], [a, 3.04, 0.012], '#17140f');
          const n = Math.round((b - a) / 0.19);
          for (let i = 0; i <= n; i++)
            if (!(o.broken && nz(i * 2.1, x0, s) < 0.2))
              nos(g, [lp(a, b, i / n), 2.4, 0.03], [lp(a, b, i / n), 3.06, 0.03], 0.075, 0.035, p => dk(PL(p), 0.92), { cap: false });
          for (const y of [2.4, 3.06]) nos(g, [a - 0.04, y, 0.03], [b + 0.04, y, 0.03], 0.05, 0.06, dk(ba, 0.8), { cap: false });
        }
        // kulatá okénka, spáry plechů, větrací mřížky dole
        for (const x of [-2.75, -1.45, 2.3, 3.2]) {
          const [a, b, e] = SK(on && x > 0);
          (g.push().t(m * x, 2.75, 0.014),
            disc(g, 0.25, '#c9ccc4', { seg: 12, e: -0.4 }),
            disc(g.push().t(0, 0, 0.01), 0.195, a, { seg: 11, mid: b, e }),
            g.pop(),
            g.pop());
        }
        for (const x of [-6.0, -3.15, -0.95, 1.85, 3.62])
          nos(g, [m * x, 1.2, 0.004], [m * x, 3.12, 0.004], 0.03, 0.014, dk(ba, 0.55), { cap: false });
        for (const x of [-4.8, -2.1, 0.6])
          for (let i = 0; i < 3; i++)
            q4(
              g,
              [m * x - 0.32, 1.42 + i * 0.12, 0.012],
              [m * x + 0.32, 1.42 + i * 0.12, 0.012],
              [m * x + 0.32, 1.48 + i * 0.12, 0.012],
              [m * x - 0.32, 1.48 + i * 0.12, 0.012],
              dk(ba, 0.42)
            );
      });
    // záď
    strana(g, 2 * -XB, 2 * W, 3, g => {
      pn(g, [-W, 1.08, 0], [W, 1.08, 0], [W, 3.05, 0], [-W, 3.05, 0], 4, 4, p => dk(PL(p), 0.92));
      const Q = PR.slice(3, 13);
      for (let i = 0; i < Q.length - 1; i++) t3(g, [0, 3.05, 0], [Q[i][0], Q[i][1], 0], [Q[i + 1][0], Q[i + 1][1], 0], PL([-6.4, 3.2, i]));
      for (const x of [-0.4, 0.4]) nos(g, [x, 1.15, 0.02], [x, 3.0, 0.02], 0.05, 0.04, dk(ba, 0.6), { cap: false });
      q4(g, [-0.24, 2.25, 0.014], [0.24, 2.25, 0.014], [0.24, 2.85, 0.014], [-0.24, 2.85, 0.014], '#1c282d', undefined, '#86a0a8', undefined, -0.9);
      for (const x of [-1.05, 1.05]) svitidlo(g, x, 1.5, 0.05, 0.09, '#ff3a1c', on, 1.3);
      patch(g, 10, 1, (u, v) => [lp(-W, W, u), 2.02 + 0.24 * v, 0.014], dk(pr, 0.9), {});
    });
    // střecha: tři větráky, výfuk, lávka, houkačky
    for (const x of [-5.3, -3.95, -2.6]) {
      rot(
        g.push().t(x, 3.9, 0),
        [
          [0.6, 0],
          [0.6, 0.14],
          [0.55, 0.16],
          [0.53, 0.05],
          [0, 0.03]
        ],
        (p, u) => (Math.hypot(p[0], p[2]) < 0.54 ? C('#17140f') : dk('#6b6c64', 0.9)),
        { seg: 14 }
      );
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + x;
        q4(
          g,
          [cos(a) * 0.08, 0.07, sin(a) * 0.08],
          [cos(a - 0.32) * 0.5, 0.05, sin(a - 0.32) * 0.5],
          [cos(a) * 0.52, 0.1, sin(a) * 0.52],
          [cos(a + 0.5) * 0.1, 0.09, sin(a + 0.5) * 0.1],
          '#8d9088'
        );
      }
      for (const a of [0, PI / 2])
        nos(g, [cos(a) * -0.58, 0.16, sin(a) * -0.58], [cos(a) * 0.58, 0.16, sin(a) * 0.58], 0.035, 0.03, '#5a5b54', { cap: false });
      g.pop();
    }
    for (const x of [1.0, 1.55])
      (kv(g, x, 3.9, 0, 0.36, 0.26, 0.5, '#3a332d', { b: 0.03 }),
        q4(g, [x - 0.13, 4.165, 0.2], [x + 0.13, 4.165, 0.2], [x + 0.13, 4.165, -0.2], [x - 0.13, 4.165, -0.2], '#0d0b0a'));
    kv(g, -0.9, 3.86, 0, 1.6, 0.14, 1.3, worn('#6b6c64', 0.35, { s }), { b: 0.03 });
    for (const z of [-0.22, 0.22])
      pipe(
        g,
        [
          [3.9, 4.02, z],
          [4.3, 4.04, z],
          [4.55, 4.05, z]
        ],
        [0.03, 0.045, 0.1],
        '#c9a03c',
        { seg: 7 }
      );
    kv(g, 4.05, 3.92, 0, 0.3, 0.08, 0.7, ST, { plain: true });
    pipe(
      g,
      [
        [2.9, 3.95, 0.4],
        [2.9, 4.38, 0.4]
      ],
      0.02,
      ST,
      { seg: 4 }
    );
    // palivová nádrž, jímky
    kv(g, -0.25, 0.46, 0, 2.3, 0.62, 2.3, worn('#4d4a43', 0.35, { s, low: 0.7 }), { b: 0.1 });
    for (const z of [-1.16, 1.16]) for (const x of [-0.9, 0.45]) nos(g, [x, 0.5, z], [x, 1.06, z], 0.07, 0.03, KOV, { cap: false });
  },
  vagon_nakladni(g, r, o) {
    const s = r.f(0, 40),
      L = 10.9,
      W = 1.36,
      Y0 = 1.24,
      Y1 = 3.32,
      ba0 = r.pick(['#7d3f2c', '#6f4433', '#86492f', '#5f5a44']),
      ba = (o as { ba?: string }).ba ?? ba0,
      RA = worn(dk(ba, 0.62), 0.3, { s, rust: '#7a4a32' }),
      chyb = o.broken ? 0.13 : 0.018;
    trat(g, r, 11.8, o);
    for (const x of [-3.7, 3.7]) podvozek(g, x, [-0.92, 0.92], 0.46, '#7d7466', s + x);
    for (const d of [-1, 1]) sprahlo(g, d * 5.5, d);
    // rám s nosníkem uprostřed
    for (const z of [-1.28, 1.28]) nos(g, [-L / 2 - 0.05, 1.15, z], [L / 2 + 0.05, 1.15, z], 0.12, 0.2, RA, { n: 4 });
    nos(g, [-L / 2, 1.05, 0], [L / 2, 1.05, 0], 0.4, 0.34, '#3a342d', { n: 2 });
    for (const x of [-L / 2, L / 2]) nos(g, [x, 1.12, -1.36], [x, 1.12, 1.36], 0.14, 0.28, RA, { n: 2 });
    kv(g, 0.6, 0.62, 0.55, 0.9, 0.34, 0.4, '#4d463d', { b: 0.03 });
    valec(g, [-1.6, 0.8, 0.2], [-0.7, 0.8, 0.2], 0.17, '#4d463d', 8);
    const Y = rada(Y0, Y1, 10);
    for (const S of [0, 2]) {
      const posun = S ? r.pick([0, 0.4]) : o.broken ? 1.15 : r.f(0.35, 0.85);
      strana(g, L, 2 * W, S, g => {
        // prkna s občasnou světlejší záplatou; otvor dveří uprostřed
        const X = [...rada(-L / 2, -1.02, 5), ...rada(1.02, L / 2, 5)];
        prkenna(g, X, Y, (i, j) => {
          if (i == 5) return null;
          const n = nz(i * 3.7 + S, j * 2.3, s);
          if (nz(i * 1.3 + S * 5, j * 4.1, s + 7) < chyb) return '#15110e';
          return n < 0.08 ? dk('#a08a6a', r.f(0.8, 1)) : dk(mx(ba, '#8f8272', 0.35 * nz2(i * 0.8 + s, j * 0.5)), 0.72 + 0.5 * n);
        });
        // tma uvnitř a náklad ve škvíře
        q4(g, [-1.05, Y0, -0.25], [1.05, Y0, -0.25], [1.05, Y1 - 0.12, -0.25], [-1.05, Y1 - 0.12, -0.25], '#120e0b');
        for (let i = 0; i < 3; i++)
          kv(g, -0.8 + i * 0.42, Y0 + (i % 2) * 0.0, -0.14, 0.38, 0.42 + 0.22 * (i % 2), 0.18, dk('#a5865a', 0.7 + 0.15 * i), { plain: true });
        kv(g, -0.66, Y0 + 0.44, -0.15, 0.4, 0.34, 0.16, '#6f7a58', { plain: true });
        // posuvné dveře na kolejnici
        for (const y of [Y0 - 0.02, Y1 - 0.06]) nos(g, [-1.15, y, 0.06], [3.2, y, 0.06], 0.08, 0.07, RA, { n: 2 });
        g.push().t(posun, 0, 0.09);
        prkenna(g, rada(-1.0, 1.0, 9), [Y0 + 0.02, 2.2, Y1 - 0.08], (i, j) =>
          nz(i * 2.7 + S, 3, s) < chyb * 0.7 ? '#15110e' : dk(mx(ba, '#8f8272', 0.18), 0.86 + 0.34 * nz(i * 3.3, S, s))
        );
        for (const x of [-0.98, 0.98]) nos(g, [x, Y0, 0.02], [x, Y1 - 0.08, 0.02], 0.09, 0.05, RA, { cap: false });
        for (const y of [Y0 + 0.05, 2.2, Y1 - 0.12]) nos(g, [-1, y, 0.025], [1, y, 0.025], 0.05, 0.1, RA, { cap: false });
        nos(g, [-0.95, Y0 + 0.1, 0.03], [0.95, 2.16, 0.03], 0.04, 0.08, RA, { cap: false, up: [0, 0, 1] });
        nos(g, [-0.84, 2.3, 0.07], [-0.84, 2.62, 0.07], 0.04, 0.05, '#b9b4a4');
        g.pop();
        // ocelová žebra a vzpěry
        const RX = [-L / 2 + 0.06, -4.12, -2.6, -1.08, 1.08, 2.6, 4.12, L / 2 - 0.06];
        for (const x of RX) nos(g, [x, Y0 - 0.1, 0.05], [x, Y1, 0.05], 0.12, 0.09, RA, { n: 2, cap: false });
        for (const [a, b] of [
          [-4.12, -2.6],
          [4.12, 2.6]
        ])
          nos(g, [a, Y0, 0.045], [b, Y1 - 0.05, 0.045], 0.06, 0.1, RA, { cap: false, up: [0, 0, 1] });
        nos(g, [-L / 2, Y1 - 0.02, 0.05], [L / 2, Y1 - 0.02, 0.05], 0.12, 0.12, RA, { n: 3 });
        // větrací okénka nahoře v krajích
        for (const x of [-4.75, 4.75]) {
          q4(g, [x - 0.34, 2.72, 0.012], [x + 0.34, 2.72, 0.012], [x + 0.34, 3.08, 0.012], [x - 0.34, 3.08, 0.012], '#15110e');
          for (let i = 0; i < 4; i++)
            nos(g, [x - 0.24 + i * 0.16, 2.7, 0.03], [x - 0.24 + i * 0.16, 3.1, 0.03], 0.03, 0.03, '#8d8a82', { cap: false });
          for (const y of [2.7, 3.1]) nos(g, [x - 0.38, y, 0.03], [x + 0.38, y, 0.03], 0.05, 0.05, RA, { cap: false });
        }
        // šablonové nápisy
        napis(g.push().t(-1.84, 2.42, 0.012), '24-517', 0.27, '#e6dcc0', { t: 0.045 });
        g.pop();
        napis(g.push().t(-1.84, 1.86, 0.012), r.pick(['ЗЕРНО', 'СОЛЬ', 'ХЛЕБ']), 0.27, '#e6dcc0', { t: 0.045 });
        g.pop();
        for (let i = 0; i < 2; i++)
          nos(g, [4.32, 1.62 + i * 0.09, 0.012], [5.1 - i * 0.2, 1.62 + i * 0.09, 0.012], 0.03, 0.006, '#c9bfa6', { cap: false, up: [0, 0, 1] });
        // stupačky a madla
        zebrik(g, [L / 2 - 0.32, 0.72, 0.08], [L / 2 - 0.32, 2.4, 0.09], 0.36, 6, KOV, [0, 0, 1], 0.03);
      });
    }
    for (const S of [1, 3])
      strana(g, L, 2 * W, S, g => {
        prkenna(g, rada(-W, W, 3), Y, (i, j) => dk(mx(ba, '#8f8272', 0.3 * nz2(i + s, j * 0.5)), 0.72 + 0.5 * nz(i * 2.7 + S, j * 1.9, s)));
        for (const x of [-W + 0.04, -0.45, 0.45, W - 0.04]) nos(g, [x, Y0 - 0.1, 0.05], [x, Y1, 0.05], 0.11, 0.09, RA, { cap: false });
        if (S == 1) (kolo(g.push().t(0.9, 2.15, 0.16), 0.24, 0.035, '#b5301f', { lou: 4, seg: 10 }), g.pop());
      });
    // plechová střecha, lávka, poklopy
    const P = strechaVozu(g, L + 0.16, 1.45, Y1, 3.92, 8, 12, p =>
      mx(dk('#7a756a', 0.72 + 0.4 * nz2(p[0] * 0.8 + s, p[2] * 2)), '#7a4430', 0.75 * sst(0.54, 0.72, nz2(p[0] * 0.9 + 5, p[2] * 1.3 + s)))
    );
    for (let i = 0; i < 9; i++)
      pipe(
        g,
        Array.from({ length: 7 }, (_, k) => {
          const [z, y] = P(k / 6);
          return [-4.9 + i * 1.225, y + 0.015, z] as V3;
        }),
        0.03,
        '#5a544b',
        { seg: 3 }
      );
    for (const z of [-0.17, 0.17]) nos(g, [-5.1, 3.95, z], [5.1, 3.95, z], 0.26, 0.04, drev('#8f7a5c', s, 0.7), { n: 5 });
    for (const x of [-3.05, 3.05])
      for (const z of [-0.78, 0.78])
        (g
          .push()
          .t(x, 3.77, z)
          .rx(z > 0 ? 0.42 : -0.42),
          kv(g, 0, 0, 0, 0.56, 0.07, 0.42, RA, { b: 0.02 }),
          g.pop());
  },
  /** Čtyři metry zapomenuté koleje, `txt` = kolikátý díl od vagonu a z kolika, `s` = přes silnici. Čím dál, tím míň z ní zbylo. */
  vlecka(g, r, o) {
    const [, a, b, s] = /^(\d+)\/(\d+)(s?)$/.exec(o.txt || '') || ['', '1', '4', ''],
      i = +a,
      n = Math.max(1, +b),
      /** 0 u vagonu, 1 tam, kde kolej končí */ kde = (x: number) => Math.min(1, Math.max(0, (i + (x + 2) / 4) / n)),
      // pod vagonem leží na pražcích, o kus dál se propadla do země
      vyska = (x: number) => (s ? 0.012 : lp(0.2, 0.045, sst(0, 1.1, i + (x + 2) / 4)) + 0.02 * nz(i * 4 + x, 3));
    if (!s)
      for (let q = 0; q < 5; q++) {
        const x = -1.7 + q * 0.8,
          u = kde(x);
        if (r.ch(u * 0.55)) continue;
        g.push()
          .t(x, Math.min(0, vyska(x) - 0.17), r.f(-0.07, 0.07) * (1 + u))
          .ry(r.f(-0.05, 0.05) * (1 + 3 * u));
        kv(g, 0, 0, 0, 0.24, 0.12, 2.16 * r.f(1 - 0.35 * u, 1), dk(mx('#4a3a2c', '#5f5a48', u), r.f(0.7, 1.1)), { b: 0.02 });
        g.pop();
      }
    for (const z of [-0.76, 0.76]) {
      // na konci jedna kolejnice chybí a druhá se zvedá ze země
      const konec = i === n - 1 && !s;
      if (konec && z > 0) {
        nos(g, [-2, vyska(-2), z], [-0.9, vyska(-0.9), z + 0.05], 0.065, 0.145, '#7a4a34', { n: 2, e: -0.2 });
        continue;
      }
      for (let q = 0; q < 4; q++) {
        const x0 = -2 + q,
          zv = (x: number) => (konec && x > 0 ? 0.09 * x * x : 0);
        nos(
          g,
          [x0, vyska(x0) + zv(x0), z + 0.02 * nz(i * 4 + x0, z)],
          [x0 + 1, vyska(x0 + 1) + zv(x0 + 1), z + 0.02 * nz(i * 4 + x0 + 1, z)],
          0.065,
          0.145,
          mx('#8a6a55', '#74452f', kde(x0)),
          { n: 2, e: -0.25 }
        );
      }
    }
    if (s) return;
    // tráva mezi pražci, čím dál od vagonu, tím vyšší
    for (let q = 0; q < 16 + 14 * kde(0); q++) {
      const x = r.f(-1.95, 1.95),
        u = kde(x);
      trs(g, r, x, r.ch(0.5) ? r.pick([-0.76, 0.76]) + r.f(-0.2, 0.2) : r.f(-1.3, 1.3), r.f(0.12, 0.26) + 0.24 * u, 5);
    }
    if (kde(0) > 0.6 && r.ch(0.7)) trs(g, r, r.f(-1.2, 1.2), r.f(-0.4, 0.4), 0.75, 9);
  },
  /** Konec koleje: dva ohnuté kusy kolejnic, trám s oprýskanými pruhy a hromádka hlíny. Vagon stojí na +X. */
  zarazedlo(g, r) {
    for (const z of [-0.76, 0.76]) {
      nos(g, [1, 0.2, z], [0.1, 0.2, z], 0.065, 0.145, '#8a6a55', { n: 2, e: -0.25 });
      nos(g, [0.1, 0.2, z], [-0.42, 0.5, z], 0.065, 0.145, '#7d5a45', { e: -0.25 });
      nos(g, [-0.42, 0.5, z], [-0.5, 1.22, z], 0.075, 0.145, '#74452f', { e: -0.25 });
      nos(g, [-0.46, 1.05, z], [0.72, 0.16, z], 0.06, 0.1, '#6b4030', { e: -0.25 });
    }
    kv(g, 0.75, 0, 0, 0.24, 0.14, 2.16, dk('#4a3a2c', 0.9), { b: 0.02 });
    kv(g, 0.1, 0, 0, 0.24, 0.14, 2.16, dk('#4a3a2c', 1.05), { b: 0.02 });
    // trám: střídavě červená a bílá, místy až na dřevo
    for (let q = 0; q < 8; q++) {
      const z = -1.19 + q * 0.34;
      kv(
        g,
        -0.38,
        0.98,
        z,
        0.24,
        0.3,
        0.335,
        r.ch(0.18) ? drev('#7a6a52', q, 1) : worn(q % 2 ? '#d8d0bc' : '#9c3626', 0.35, { s: q * 3.1, rust: '#6b4d38' }),
        { b: 0.012 }
      );
    }
    for (let q = 0; q < 7; q++) {
      const c = r.f(0.16, 0.32);
      g.push().t(-0.72 + r.f(-0.15, 0.2), c * 0.3, -1.1 + q * 0.36);
      kv(g, 0, -0.1, 0, c * 1.7, c, c * 1.8, dk('#5a4c3c', r.f(0.8, 1.15)), { b: 0.07 });
      g.pop();
    }
    for (let q = 0; q < 12; q++) trs(g, r, r.f(-0.95, 0.6), r.f(-1.3, 1.3), r.f(0.2, 0.42), 5);
  },
  vagon_osobni(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      /** hráčův vagon si řekne o délku, barvy, okna a nápis */ V = (o as { vuz?: VuzO }).vuz,
      /** bydlí se v něm: kolik oken svítí; `s` je starý vůz, co na vlečce stál už předtím */ [, byd, stary] =
        /^byd(\d+)(s?)$/.exec(o.txt || '') || [],
      L = V?.L ?? 14.9,
      W = 1.42,
      Y0 = 1.12,
      Y1 = 3.18,
      ba0 = r.pick(['#3f6b4c', '#3a6656', '#4a6f44']),
      ba = V?.ba ?? (stary ? '#5f6a58' : ba0),
      DX = L / 2 - 0.775,
      PL = worn(ba, stary ? 0.5 : 0.2, { s, f: 0.9, rust: '#7a4a34' }),
      ZL = V?.pruh ?? '#d2b45a';
    trat(g, r, 15.8, o);
    for (const x of [-(L / 2 - 2.15), L / 2 - 2.15]) podvozek(g, x, [-1.1, 1.1], 0.46, '#77736a', s + x);
    for (const d of [-1, 1]) sprahlo(g, d * (L / 2 + 0.05), d);
    kv(g, 0, 0.94, 0, L - 0.3, 0.2, 2.5, '#2f2b27', { plain: true });
    // skříně pod podlahou
    for (const [x, w, z] of [
      [-2.2, 1.5, 0.75],
      [0.2, 1.1, 0.8],
      [2.3, 1.6, 0.7],
      [-1.2, 1.4, -0.75],
      [1.6, 1.7, -0.75]
    ])
      kv(g, x, 0.46, z, w, 0.46, 0.8, worn('#4d4a43', 0.3, { s: s + x }), { b: 0.03 });
    const OX = V?.okna ?? Array.from({ length: 9 }, (_, i) => -5.0 + i * 1.25),
      ow = 0.46,
      od = 2.02,
      dO = 2.86;
    for (const S of [0, 2])
      strana(g, L, 2 * W, S, g => {
        const X = [-L / 2, -DX - 0.375, -DX + 0.375, ...OX.flatMap(x => [x - ow, x + ow]), DX - 0.375, DX + 0.375, L / 2],
          Y = [Y0, 1.45, 1.74, od, dO, Y1],
          dv = (x: number) => Math.abs(Math.abs(x) - DX) < 0.36,
          ok = (x: number) => OX.some(q => Math.abs(q - x) < 0.3);
        zed(g, X, Y, (x, y) => [x, y, 0], PL, { dira: (x, y) => (ok(x) && y > od && y < dO) || (dv(x) && y < dO + 0.3) });
        // vodorovné prolisy a pruhy
        for (const y of [1.26, 1.39, 1.52, 1.65, 1.78])
          for (const [a, b] of [
            [-L / 2, -DX - 0.395],
            [-DX + 0.395, DX - 0.395],
            [DX + 0.395, L / 2]
          ])
            nos(g, [a, y, 0.008], [b, y, 0.008], 0.03, 0.045, p => dk(PL(p), 0.86), { n: b - a > 3 ? 6 : 1, cap: false });
        for (const [y, h] of [
          [1.93, 0.07],
          [3.02, 0.05]
        ])
          for (const [a, b] of [
            [-L / 2, -DX - 0.395],
            [-DX + 0.395, DX - 0.395],
            [DX + 0.395, L / 2]
          ])
            pn(g, [a, y - h / 2, 0.012], [b, y - h / 2, 0.012], [b, y + h / 2, 0.012], [a, y + h / 2, 0.012], b - a > 3 ? 8 : 1, 1, p =>
              dk(ZL, 0.72 + 0.4 * nz2(p[0] * 1.7 + s, S))
            );
        // okna: rám, záclonky, světlo; některá vytlučená nebo zatlučená
        OX.forEach((x, i) => {
          const n = nz(i * 3.7 + S * 5, s, 2),
            sv = on && (byd ? [4, 2, 6, 3, 5, 1, 7, 0, 8].indexOf(i) < +byd : n > 0.2),
            // depo prodává vagony se skly, jen něco potáhl mráz
            roz = !V && !byd && n < (o.broken ? 0.45 : 0.1),
            [c, e] = zar(i % 3 == 1 ? '#ffc98a' : '#ffb35a', 0.55);
          q4(
            g,
            [x - ow, od, -0.05],
            [x + ow, od, -0.05],
            [x + ow, dO, -0.05],
            [x - ow, dO, -0.05],
            sv ? dk(c, 0.75) : roz ? '#0f0d0c' : '#1f2c31',
            undefined,
            sv ? c : roz ? '#14110f' : '#7d979e',
            undefined,
            sv ? e : roz ? 0 : -0.9
          );
          if (roz && !sv)
            for (const T of [
              [
                [-ow, od],
                [-0.1, od],
                [-ow, od + 0.4]
              ],
              [
                [ow, dO],
                [0.12, dO],
                [ow, dO - 0.45]
              ]
            ] as V2[][])
              t3(
                g,
                [x + T[0][0], T[0][1], -0.04],
                [x + T[1][0], T[1][1], -0.04],
                [x + T[2][0], T[2][1], -0.04],
                '#7d979e',
                undefined,
                undefined,
                -0.9,
                0
              );
          // záclonky
          if (!roz)
            for (const q of [-1, 1]) {
              const z = i % 4 == 2 ? '#8fa9b5' : '#ddd0ae',
                a = x + q * ow,
                b = x + q * (0.14 + 0.12 * n);
              (q < 0
                ? q4
                : (g: GB, A: V3, B: V3, C2: V3, D: V3, c1: Cl, c2: any, c3: any, c4: any, e1: number) => q4(g, B, A, D, C2, c1, c2, c3, c4, e1))(
                g,
                [a, od + 0.05, -0.035],
                [b - q * -0.0, od + 0.05, -0.035],
                [b + q * 0.1, dO, -0.035],
                [a, dO, -0.035],
                sv ? dk(z, 0.62) : dk(z, 0.62),
                undefined,
                sv ? dk(z, 0.95) : dk(z, 0.8),
                undefined,
                sv ? 0.32 : 0
              );
            }
          if (sv && n > 0.55)
            (g.push().t(x + 0.02, od + 0.02, -0.03),
              kv(g, 0, 0, 0, 0.3, 0.03, 0.03, '#6b4a30', { plain: true }),
              kv(g, 0.06, 0.03, 0, 0.06, 0.16, 0.02, '#8f2a1c', { plain: true }),
              g.pop());
          // starému vozu okna zatloukli, jen kde se spí, tam prkna strhli
          if (stary && !sv && n < 0.72)
            for (let q = 0; q < 3; q++) {
              const y = od + 0.13 + q * 0.27,
                k = r.f(-0.05, 0.05);
              nos(g, [x - ow - 0.06, y - k, 0.03], [x + ow + 0.06, y + k, 0.03], 0.15, 0.03, dk('#7d6a4e', r.f(0.7, 1.1)), { up: [0, 0, 1] });
            }
          for (const [a, b, c2, d] of [
            [-ow - 0.02, od, ow + 0.02, od],
            [-ow - 0.02, dO, ow + 0.02, dO],
            [-ow, od, -ow, dO],
            [ow, od, ow, dO],
            [-ow, dO - 0.24, ow, dO - 0.24]
          ])
            nos(g, [x + a, b, 0.012], [x + c2, d, 0.012], 0.045, 0.045, '#b5b8a8', { cap: false, up: [0, 0, 1], e: -0.3 });
        });
        // krajní dveře se schůdky a žlutými madly
        for (const x of [-DX, DX]) {
          pn(g, [x - 0.36, Y0, -0.06], [x + 0.36, Y0, -0.06], [x + 0.36, dO + 0.32, -0.06], [x - 0.36, dO + 0.32, -0.06], 2, 4, p => dk(PL(p), 0.8));
          q4(
            g,
            [x - 0.2, 2.15, -0.045],
            [x + 0.2, 2.15, -0.045],
            [x + 0.2, 2.8, -0.045],
            [x - 0.2, 2.8, -0.045],
            on ? dk('#ffc27a', 0.4) : '#26343a',
            undefined,
            on ? dk('#ffc27a', 0.55) : '#7d979e',
            undefined,
            on ? 0.45 : -0.9
          );
          for (const q of [-0.38, 0.38]) nos(g, [x + q, Y0, 0.01], [x + q, dO + 0.32, 0.01], 0.05, 0.06, '#b5b8a8', { cap: false, e: -0.3 });
          for (const q of [-0.46, 0.46]) nos(g, [x + q, 1.2, 0.07], [x + q, 2.3, 0.07], 0.035, 0.035, '#e0b23c', { cap: false });
          for (let i = 0; i < 3; i++) kv(g, x, 0.42 + i * 0.21, 0.0 - i * 0.02, 0.62, 0.04, 0.24, '#5a544b', { plain: true });
          for (const q of [-0.32, 0.32]) nos(g, [x + q, 0.42, 0.04], [x + q, 1.12, -0.02], 0.04, 0.2, '#4a4640', { cap: false });
        }
        // směrová tabule a číslo vozu
        kv(g, 0, 1.38, 0.03, 1.7, 0.34, 0.03, '#e2dac2', { plain: true });
        const T = r.pick(['ДАЛЬНИЙ', 'СЕВЕР', 'ВОСТОК']);
        napis(g.push().t(0, 1.45, 0.05), V?.txt ?? T, 0.2, '#8f2a1c', { t: 0.035 });
        g.pop();
        napis(g.push().t(V ? -DX + 0.62 : -5.72, 2.32, 0.014), String(r.int(2, 9)), 0.36, ZL, { t: 0.06 });
        g.pop();
      });
    // čela s přechodovým měchem
    for (const S of [1, 3])
      strana(g, L, 2 * W, S, g => {
        pn(g, [-W, Y0, 0], [W, Y0, 0], [W, Y1, 0], [-W, Y1, 0], 4, 5, p => dk(PL(p), 0.9));
        for (let i = 0; i < 3; i++) kv(g, 0, 1.16, 0.06 + i * 0.09, 1.16 - i * 0.03, 2.1, 0.07, i % 2 ? '#2a2623' : '#3a3530', { plain: true });
        q4(g, [-0.42, 1.24, 0.29], [0.42, 1.24, 0.29], [0.42, 3.1, 0.29], [-0.42, 3.1, 0.29], '#5f6f66');
        for (const x of [-1.1, 1.1]) svitidlo(g, x, 2.9, 0.05, 0.07, '#ff3a1c', on, 1.4);
        zebrik(g, [0.98, 1.0, 0.07], [0.98, 3.2, 0.07], 0.34, 7, KOV, [0, 0, 1], 0.03);
      });
    // střecha s větráky, komínkem kotle a sazemi kolem něj
    strechaVozu(g, L + 0.1, 1.47, Y1, 3.86, 9, 14, p =>
      dk(
        mx('#a3a59a', '#4a4640', 0.8 * sst(1.7, 0.2, Math.abs(p[0] + L / 2 - 1.35)) + 0.45 * sst(0.55, 0.75, nz2(p[0] * 0.8 + s, p[2] * 1.4))),
        0.78 + 0.34 * nz2(p[0] * 0.7 + s, p[2] * 2)
      )
    );
    for (let i = 0; i < 7; i++)
      (rot(
        g.push().t((-4.6 + i * 1.62) * (L / 14.9), 3.82, i % 2 ? 0.34 : -0.34),
        [
          [0.1, 0],
          [0.1, 0.05],
          [0.2, 0.06],
          [0.17, 0.13],
          [0, 0.17]
        ],
        '#8d8f86',
        { seg: 8 }
      ),
        g.pop());
    pipe(
      g,
      [
        [-L / 2 + 1.35, 3.7, 0.5],
        [-L / 2 + 1.35, 3.98 + (V ? 0.25 : 0), 0.5]
      ],
      0.09,
      '#3a3631',
      { seg: 8, cap: true }
    );
    for (let i = 0; i < 8; i++)
      nos(g, [(-6.6 + i * 1.89) * (L / 14.9), Y1 + 0.02, 1.475], [(-6.6 + i * 1.89) * (L / 14.9), Y1 + 0.42, 1.18], 0.05, 0.03, '#7a7c73', {
        cap: false
      });
  },
  vagon_cisterna(g, r, o) {
    const s = r.f(0, 40),
      D: [string, string, string, string][] = [
        ['НЕФТЬ', '#4a4540', '#d9a238', '#e2dac2'],
        ['МОЛОКО', '#cfc6a8', '#4a7a96', '#2f4f66'],
        ['СПИРТ', '#8f9a9a', '#b5402c', '#e6dfca'],
        ['МАЗУТ', '#5a4a3c', '#c9602a', '#e2dac2'],
        ['ВОДА', '#5f8596', '#e2dac2', '#e6e2d0']
      ],
      [T, ba, pr, pi] = r.pick(D),
      R = 1.26,
      YC = 2.44,
      XT = 4.62,
      TK = (p: V3): C3 => {
        const dy = (p[1] - YC) / R,
          pod = sst(1.0, 0.3, Math.abs(p[0] + 0.08 * sin(p[1] * 5))) * sst(-0.4, 0.75, dy) * sst(0.32, 0.6, nz(p[0] * 7 + s, 2)),
          rez = sst(0.55, 0.78, nz2(p[0] * 1.6 + s, p[1] * 0.7, p[2])) * 0.75 + sst(-0.55, -1, dy) * 0.5;
        return mx(mx(dk(ba, 0.74 + 0.4 * nz2(p[0] * 0.7 + s, p[1] * 1.3)), '#7a4430', Math.min(0.85, rez)), '#1a1614', pod * 0.85);
      };
    trat(g, r, 10.8, o);
    for (const x of [-3.3, 3.3]) podvozek(g, x, [-0.92, 0.92], 0.46, '#77736a', s + x);
    for (const d of [-1, 1]) sprahlo(g, d * 5.0, d);
    // rám, plošinky na koncích, sedla
    nos(g, [-4.95, 1.06, 0], [4.95, 1.06, 0], 0.5, 0.3, '#3f3a33', { n: 3 });
    for (const z of [-1.2, 1.2]) nos(g, [-4.95, 1.12, z], [4.95, 1.12, z], 0.1, 0.17, worn('#4d463d', 0.35, { s }), { n: 4 });
    for (const x of [-4.9, -2.4, 0, 2.4, 4.9]) nos(g, [x, 1.1, -1.24], [x, 1.1, 1.24], 0.16, 0.16, '#4d463d', { n: 2 });
    for (const x of [-3.3, 3.3]) kv(g, x, 1.16, 0, 0.5, 0.3, 1.7, '#4d463d', { b: 0.03 });
    // kotel s vypouklými dny
    const XR: V2[] = [
      [-XT, 0],
      [-XT + 0.03, R * 0.45],
      [-XT + 0.13, R * 0.8],
      [-XT + 0.33, R],
      [-2.6, R],
      [-1.3, R],
      [0, R],
      [1.3, R],
      [2.6, R],
      [XT - 0.33, R],
      [XT - 0.13, R * 0.8],
      [XT - 0.03, R * 0.45],
      [XT, 0]
    ];
    patch(
      g,
      18,
      XR.length - 1,
      (u, v) => {
        const [x, q] = XR[XR.length - 1 - Math.round(v * (XR.length - 1))],
          a = u * TAU;
        return [x, YC + sin(a) * q, cos(a) * q];
      },
      TK,
      { wrap: true, e: -0.2 }
    );
    // barevný pás po bocích a nápis po oblině
    const O = (x: number, y: number, k = 0.012): V3 => {
      const a = Math.asin(Math.max(-1, Math.min(1, y / R)));
      return [x, YC + sin(a) * (R + k), cos(a) * (R + k)];
    };
    for (const q of [0, 1]) {
      g.push().ry(q * PI);
      patch(
        g,
        18,
        1,
        (u, v) => O(lp(-XT + 0.36, XT - 0.36, u), lp(-0.52, -0.3, v)),
        p => dk(pr, 0.7 + 0.45 * nz2(p[0] * 1.8 + s, q)),
        { hole: i => nz(i * 1.7 + s, q) < 0.06, e: -0.2 }
      );
      const v = T.length > 5 ? 0.46 : 0.54;
      napis(g.push(), T, v, pi, { t: 0.09, n: 2, f: (x, y) => O(x - 2.53, y - 0.1, 0.016) });
      g.pop();
      napis(g.push(), '73-0' + r.int(11, 99), 0.23, pi, { t: 0.036, f: (x, y) => O(x + 3.1, y + 0.05, 0.016) });
      g.pop();
      // výstražný kosočtverec
      for (const [k, c] of [
        [0.34, '#1f1b18'],
        [0.29, pr]
      ] as [number, string][])
        q4(
          g,
          O(1.76 - k, 0.14, 0.02 + (0.34 - k) * 0.1),
          O(1.76, 0.14 - k, 0.02 + (0.34 - k) * 0.1),
          O(1.76 + k, 0.14, 0.02 + (0.34 - k) * 0.1),
          O(1.76, 0.14 + k, 0.02 + (0.34 - k) * 0.1),
          c
        );
      // žebřík k poklopu
      zebrik(g, [0.72, 0.74, 1.4], [0.72, 2.62, 1.33], 0.4, 7, KOV, [0, 0, 1], 0.035);
      zebrik(g, [0.72, 2.62, 1.33], [0.72, 3.68, 0.46], 0.4, 5, KOV, [0, 0.6, 0.8], 0.035);
      g.pop();
    }
    // obruče
    for (const x of [-4.05, -1.05, 1.05, 4.05]) {
      pipe(
        g,
        Array.from({ length: 17 }, (_, i) => [x, YC + sin((i / 16) * TAU) * (R + 0.02), cos((i / 16) * TAU) * (R + 0.02)] as V3),
        0.045,
        dk('#4d463d', 0.9),
        { seg: 3 }
      );
      for (const z of [-1, 1]) nos(g, [x, 1.16, z * 1.02], [x, 1.7, z * 1.1], 0.08, 0.05, KOV, { cap: false });
    }
    // dóm s poklopem, lávka na hřbetě
    rot(
      g.push().t(0, 3.56, 0),
      [
        [0.5, 0],
        [0.49, 0.24],
        [0.56, 0.25],
        [0.56, 0.31],
        [0.42, 0.38],
        [0, 0.4]
      ],
      p => mx(TK([p[0], YC, p[2]]), '#1a1614', 0.35),
      { seg: 13 }
    );
    for (let i = 0; i < 6; i++) kv(g, cos(i * 1.05) * 0.5, 0.27, sin(i * 1.05) * 0.5, 0.07, 0.1, 0.07, '#8d8a82', { plain: true });
    if (o.broken)
      (g.push().t(1.15, 0.22, 0.12).rz(0.1),
        rot(
          g,
          [
            [0.44, 0],
            [0.42, 0.05],
            [0, 0.07]
          ],
          '#4d463d',
          { seg: 10 }
        ),
        g.pop());
    g.pop();
    for (const q of [-1, 1])
      for (const z of [-0.2, 0.2]) nos(g, [q * 0.62, 3.74, z], [q * 3.4, 3.74, z], 0.24, 0.04, drev('#8f7a5c', s, 0.7), { n: 3 });
    // zábradlí plošinek, brzdové kolo, výpusť s kohoutem
    for (const d of [-1, 1]) {
      for (const z of [-1.18, -0.5, 0.5, 1.18]) nos(g, [d * 4.93, 1.15, z], [d * 4.93, 2.1, z], 0.04, 0.04, KOV, { cap: false });
      for (const y of [1.62, 2.1])
        for (const [a, b] of [
          [-1.18, -0.5],
          [0.5, 1.18]
        ])
          nos(g, [d * 4.93, y, a], [d * 4.93, y, b], 0.04, 0.04, KOV, { cap: false });
    }
    kolo(
      g
        .push()
        .t(5.0, 1.95, 0.84)
        .ry(PI / 2),
      0.23,
      0.035,
      '#b5301f',
      { lou: 4, seg: 10 }
    );
    g.pop();
    pipe(
      g,
      [
        [0, 1.3, 0],
        [0, 0.72, 0],
        [0, 0.6, 0.4],
        [0, 0.56, 1.05]
      ],
      0.1,
      '#5a5248',
      { seg: 7 }
    );
    kolo(
      g
        .push()
        .t(0, 0.86, 0.95)
        .rx(PI / 2),
      0.14,
      0.025,
      '#b5301f',
      { lou: 4, seg: 8 }
    );
    g.pop();
    if (o.broken) louze(g, 0.75, 0.5, T == 'МОЛОКО' ? '#cfc8b4' : '#15110f', s, -0.95, 0.12, 10);
  },
  kombajn(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ba = r.pick(['#b8402c', '#c25a2a', '#a83a34']),
      CE = worn(ba, 0.26, { s, f: 1.1, rust: '#7a4a30' }),
      BI = worn('#d2c9ae', 0.24, { s: s + 4 }),
      TZ = '#3f3b36';
    // zadní polovina: skříň s vytřasadly a kopnitelem
    const bok: V2[] = [
      [-2.25, 1.0],
      [-1.7, 0.86],
      [0.55, 0.86],
      [0.95, 1.25],
      [0.95, 2.0],
      [0.55, 2.28],
      [-1.2, 2.28],
      [-2.25, 2.02]
    ];
    ext(g.push().t(0, 0, 0.72), bok, 1.44, CE);
    g.pop();
    for (const q of [1, -1]) {
      g.push();
      if (q < 0) g.ry(PI);
      g.t(0, 0, 0.73);
      // plechové kryty, světlý pruh, žaluzie
      pn(g, [-1.9, 1.72, 0.004], [0.8, 1.72, 0.004], [0.8, 1.9, 0.004], [-1.9, 1.9, 0.004], 6, 1, p => dk(BI(p), 0.98));
      for (const x of q > 0 ? [-1.15, -0.2] : [-0.6, 0.6]) {
        pn(g, [x - 0.4, 1.02, 0.02], [x + 0.4, 1.02, 0.02], [x + 0.4, 1.62, 0.02], [x - 0.4, 1.62, 0.02], 2, 2, p => dk(CE(p), 0.84));
        for (let i = 0; i < 4; i++) nos(g, [x - 0.3, 1.12 + i * 0.12, 0.03], [x + 0.3, 1.12 + i * 0.12, 0.03], 0.02, 0.05, TZ, { cap: false });
      }
      g.pop();
    }
    // řemenice s řemenem na boku
    const RE: [number, number, number][] = [
      [0.35, 1.32, 0.3],
      [-0.62, 1.12, 0.17],
      [-1.6, 1.36, 0.24]
    ];
    for (const [x, y, R] of RE)
      (valec(g, [x, y, 0.72], [x, y, 0.84], R, '#d0a03a', 11), (g.push().t(x, y, 0.846), disc(g, R * 0.7, dk('#8f6f2c', 0.8), { seg: 9 }), g.pop()));
    for (let i = 0; i < 2; i++) {
      const [a, b] = [RE[i], RE[i + 1]];
      for (const q of [-1, 1])
        nos(g, [a[0], a[1] + q * a[2], 0.79], [b[0], b[1] + q * b[2], 0.79], 0.06, 0.02, '#1f1b18', { cap: false, up: [0, 0, 1] });
    }
    // kopnitel vzadu
    ext(
      g.push().t(0, 0, 0.8),
      [
        [-2.95, 0.72],
        [-2.15, 0.62],
        [-2.15, 2.05],
        [-2.85, 1.95]
      ],
      1.6,
      BI
    );
    g.pop();
    for (const y of [0.95, 1.35, 1.72]) for (const z of [0.81, -0.81]) nos(g, [-2.88, y, z], [-2.17, y - 0.04, z], 0.02, 0.05, TZ, { cap: false });
    blob(g.push().t(-2.6, 0.62, 0.2), 0.4, 0.16, 0.55, p => dk('#c9a552', 0.7 + 0.5 * nz(p[0] * 12, p[1] * 12, p[2] * 12)), { seg: 8, n: 4 });
    g.pop();
    // zásobník zrna, vynášecí šnek, motor s výfukem
    hranol(g, obd4(-1.0, 0.45, 0.62), obd4(-1.15, 0.6, 0.78), 2.28, 2.78, CE, { viko: () => C('#4a3a24') });
    patch(
      g,
      8,
      3,
      (u, v) => {
        const a = -u * TAU,
          k = [0.95, 0.6, 0.25, 0][Math.round(v * 3)];
        return [-0.28 + cos(a) * 0.82 * k, 2.72 + 0.16 * (1 - k * k), sin(a) * 0.72 * k];
      },
      p => dk('#d9b04a', 0.75 + 0.45 * nz(p[0] * 11, p[2] * 11)),
      { wrap: true }
    );
    pipe(
      g,
      [
        [0.3, 2.2, -0.86],
        [0.3, 2.75, -0.92],
        [-0.4, 2.95, -0.94],
        [-2.5, 3.12, -0.94],
        [-2.72, 2.95, -0.94]
      ],
      [0.13, 0.13, 0.12, 0.12, 0.13],
      BI,
      { seg: 8 }
    );
    kv(g, -1.68, 2.24, 0, 0.72, 0.42, 1.1, worn('#6b6f66', 0.3, { s }), { b: 0.03 });
    for (let i = 0; i < 4; i++) kv(g, -1.68, 2.34 + i * 0.075, 0, 0.75, 0.03, 0.9, TZ, { plain: true });
    pipe(
      g,
      [
        [-1.5, 2.6, 0.38],
        [-1.5, 3.2, 0.38],
        [-1.62, 3.32, 0.38]
      ],
      [0.05, 0.05, 0.055],
      '#6a4a38',
      { seg: 6 }
    );
    // kabina
    g.push().t(1.12, 1.66, 0.16);
    kv(g, 0, 0, 0, 0.98, 0.42, 1.24, CE, { b: 0.03 });
    const sk = (a: V3, b: V3, c: V3, d: V3) =>
      q4(g, a, b, c, d, on ? dk('#ffc27a', 0.42) : '#26343a', undefined, on ? dk('#ffd89a', 0.55) : '#7f98a0', undefined, on ? 0.4 : -0.9);
    sk([0.5, 0.42, 0.6], [0.5, 0.42, -0.6], [0.4, 1.3, -0.55], [0.4, 1.3, 0.55]);
    sk([-0.44, 0.42, 0.61], [0.47, 0.42, 0.61], [0.38, 1.3, 0.56], [-0.44, 1.3, 0.56]);
    sk([0.47, 0.42, -0.61], [-0.44, 0.42, -0.61], [-0.44, 1.3, -0.56], [0.38, 1.3, -0.56]);
    for (const q of [-1, 1])
      (nos(g, [0.5, 0.4, q * 0.61], [0.4, 1.32, q * 0.56], 0.06, 0.06, BI, { cap: false }),
        nos(g, [-0.46, 0.4, q * 0.61], [-0.46, 1.32, q * 0.56], 0.06, 0.06, BI, { cap: false }),
        nos(g, [0.0, 0.4, q * 0.615], [-0.02, 1.32, q * 0.565], 0.04, 0.04, BI, { cap: false }));
    if (o.broken)
      for (const [a, b] of [
        [0.15, 0.25],
        [-0.2, -0.3]
      ])
        nos(g, [0.47, 0.75, 0], [0.42, 1.2, a + b], 0.012, 0.012, '#dfe6e2', { cap: false });
    kv(g, -0.02, 1.3, 0, 1.14, 0.1, 1.34, BI, { b: 0.035 });
    svitidlo(g, 0.55, 1.42, 0.4, 0.075, '#ffe2b0', on, 1.6);
    svitidlo(g, 0.55, 1.42, -0.4, 0.075, '#ffe2b0', on, 1.6);
    g.pop();
    // plošina, zábradlí, žebřík
    kv(g, 1.1, 1.58, 0.92, 1.0, 0.05, 0.32, TZ, { plain: true });
    zebrik(g, [1.25, 0.34, 1.32], [1.25, 1.6, 1.12], 0.4, 5, '#c9a03c', [0, 0, 1], 0.04);
    nos(g, [0.65, 1.6, 1.06], [0.65, 2.35, 1.06], 0.03, 0.03, '#c9a03c', { cap: false });
    nos(g, [0.65, 2.35, 1.06], [1.0, 2.35, 1.06], 0.03, 0.03, '#c9a03c', { cap: false });
    // kola: vpředu velká, vzadu malá
    for (const q of [-1, 1]) {
      g.push().t(0.82, o.broken && q > 0 ? 0.62 : 0.7, q * 1.12);
      if (q < 0) g.ry(PI);
      pneu(g, 0.7, 0.44, '#d0a03a', 12);
      g.pop();
      g.push().t(-1.75, 0.4, q * 0.82);
      if (q < 0) g.ry(PI);
      pneu(g, 0.4, 0.25, '#d0a03a', 9);
      g.pop();
    }
    nos(g, [0.82, 0.7, -1], [0.82, 0.7, 1], 0.2, 0.2, TZ, { cap: false });
    nos(g, [-1.75, 0.42, -0.75], [-1.75, 0.42, 0.75], 0.14, 0.14, TZ, { cap: false });
    // šikmý dopravník a žací lišta přes celou šířku
    ext(
      g.push().t(0, 0, 0.5),
      [
        [0.85, 0.95],
        [1.95, 0.32],
        [2.05, 0.82],
        [0.95, 1.55]
      ],
      1.0,
      CE
    );
    g.pop();
    ext(
      g.push().t(0, 0, 1.92),
      [
        [1.8, 0.3],
        [2.85, 0.14],
        [2.85, 0.2],
        [2.25, 0.32],
        [2.0, 0.55],
        [1.92, 1.05],
        [1.8, 1.05]
      ],
      3.84,
      worn(ba, 0.34, { s: s + 9, low: 0.3 })
    );
    g.pop();
    for (const q of [-1, 1])
      (ext(
        g.push().t(0, 0, q * 1.94 + 0.03),
        [
          [1.78, 0.22],
          [2.98, 0.1],
          [2.75, 0.5],
          [2.2, 1.12],
          [1.78, 1.12]
        ],
        0.06,
        BI,
        BI
      ),
        g.pop());
    valec(g, [2.14, 0.52, -1.85], [2.14, 0.52, 1.85], 0.15, '#8d9088', 8);
    for (let i = 0; i < 9; i++)
      nos(
        g,
        [2.14 + 0.2 * cos(i * 2.2), 0.52 + 0.2 * sin(i * 2.2), -1.7 + i * 0.42],
        [2.14 - 0.2 * cos(i * 2.2), 0.52 - 0.2 * sin(i * 2.2), -1.6 + i * 0.42],
        0.05,
        0.02,
        '#a9aca4',
        { cap: false }
      );
    for (let i = 0; i < 20; i++)
      t3(g, [2.82, 0.17, -1.8 + i * 0.19 - 0.05], [2.82, 0.17, -1.8 + i * 0.19 + 0.05], [2.99, 0.14, -1.8 + i * 0.19], '#b9bdb6');
    // přiháněč
    const X = 2.45,
      Y = 1.12,
      Q = 0.44,
      a0 = r.f(0, 1);
    for (const q of [-1, 1]) nos(g, [1.85, 1.08, q * 1.94], [X, Y, q * 1.94], 0.05, 0.08, TZ);
    valec(g, [X, Y, -1.9], [X, Y, 1.9], 0.045, TZ, 6);
    for (let i = 0; i < 6; i++) {
      const a = a0 + (i / 6) * TAU,
        P: V3 = [X + cos(a) * Q, Y + sin(a) * Q, 0];
      if (o.broken && i == 1) continue;
      nos(g, [P[0], P[1], -1.86], [P[0], P[1] - (o.broken && i == 2 ? 0.25 : 0), 1.86], 0.05, 0.07, i % 2 ? '#d0a03a' : dk('#d0a03a', 0.8), {
        cap: false
      });
      for (const z of [-1.8, -0.6, 0.6, 1.8]) nos(g, [X, Y, z], [P[0], P[1], z], 0.035, 0.02, '#d0a03a', { cap: false });
      for (let k = 0; k < 6; k++)
        nos(g, [P[0], P[1], -1.55 + k * 0.62], [P[0] - 0.05, P[1] - 0.2, -1.55 + k * 0.62], 0.014, 0.014, TZ, { cap: false });
    }
    for (let i = 0; i < 5; i++) trs(g, r, r.f(-2.4, 1.2), r.f(-1.5, 1.5), 0.36, 5, '#b59a4a');
  },
  sul_hromada(g, r) {
    const s = r.f(0, 40),
      kup = (x: number, z: number, R: number, H: number, k0: number, vy: number, S: number, n: number, m: number) => {
        // kužel s oblým vrškem; ze strany k0 odebraný, stěna tam padá strměji
        g.push().t(x, 0, z);
        patch(
          g,
          n,
          m,
          (u, v) => {
            const a = -u * TAU,
              k = 1 - v,
              d = Math.atan2(sin(-a - k0), cos(-a - k0)),
              w = Math.exp(-((d / 0.7) ** 2)) * vy,
              q = k * (1 - w * sst(0.12, 0.75, k)) * (0.86 + 0.2 * nz(cos(a) * 1.7 + S, sin(a) * 1.7) + 0.07 * nz(cos(a) * 6 + S, sin(a) * 6)),
              y = H * (1 - Math.pow(k, 1.45)) * (0.95 + 0.1 * nz(cos(a) * k * 3 + S, sin(a) * k * 3));
            return [cos(a) * R * q, y, sin(a) * R * q];
          },
          p => {
            const n = nz2(p[0] * 2.2 + S, p[1] * 2.2, p[2] * 2.2),
              c = mx('#e4e5e0', '#a9bac6', sst(0.45, 0.8, n) * 0.8);
            return mx(
              mx(c, '#d9b8a8', 0.75 * sst(0.56, 0.74, nz2(p[0] * 1.1 + 9, p[1] * 3.4, p[2] * 1.1 + S))),
              '#7f7566',
              sst(0.2, 0.0, p[1]) * 0.8
            );
          },
          { wrap: true, j: 0.05 }
        );
        g.pop();
      },
      k0 = r.f(-0.2, 0.7),
      m = r.ch(0.5) ? 1 : -1;
    kup(-0.12 * m, -0.16, 1.36, 1.74, k0, 0.42, s, 20, 9);
    kup(0.62 * m, 0.5, 0.72, 0.62, 2.4, 0.2, s + 11, 12, 5);
    // hrudky a krystaly u paty
    for (let i = 0; i < 13; i++) {
      const a = r() * TAU,
        q = r.f(1.12, 1.36),
        w = r.f(0.08, 0.2);
      g.push()
        .t(cos(a) * q, w * 0.3, sin(a) * q)
        .ry(r() * 6);
      chunk(g, w, w * 0.8, w, dk(i % 4 ? '#dcdedb' : '#d0b0a2', r.f(0.85, 1.05)), r, 0.3);
      g.pop();
    }
    // lopata zabodnutá v boku, pytel s nápisem, fošna
    g.push()
      .t(0.5 * m, 0.82, 0.52)
      .ry(m > 0 ? 0.6 : 0.1)
      .rz(-0.24 * m)
      .rx(0.16);
    ext(
      g.push().t(0, 0, 0.012),
      [
        [-0.13, -0.2],
        [0.13, -0.2],
        [0.13, 0.12],
        [0.04, 0.2],
        [-0.04, 0.2],
        [-0.13, 0.12]
      ],
      0.024,
      '#77746c',
      '#4a4844',
      { e: -0.3 }
    );
    g.pop();
    nos(g, [0, 0.16, 0], [0, 1.02, 0], 0.04, 0.04, '#9a7a50', { cap: false });
    nos(g, [-0.09, 1.03, 0], [0.09, 1.03, 0], 0.04, 0.045, '#8a6a44');
    g.pop();
    g.push()
      .t(m > 0 ? 1.08 : -0.72, 0, m > 0 ? 1.02 : 1.24)
      .ry(m > 0 ? 0.75 : 0.5)
      .rx(-0.12);
    telo(
      g,
      [
        [[0, 0, 0], 0.24, 0.15],
        [[0, 0.1, 0], 0.27, 0.18],
        [[0, 0.3, 0], 0.26, 0.17],
        [[0, 0.46, 0], 0.22, 0.13],
        [[0, 0.52, 0], 0.09, 0.07],
        [[0.02, 0.6, 0.01], 0.14, 0.09]
      ],
      p => dk('#c2ab7e', 0.72 + 0.4 * nz(p[0] * 9 + s, p[1] * 9, p[2] * 9)),
      9
    );
    napis(g.push().t(0, 0.21, 0.185), 'СОЛЬ', 0.115, '#3f5f7a', { t: 0.024, f: (x, y) => [x, y, -0.35 * x * x] });
    g.pop();
    g.pop();
    nos(g, [-1.4 * m, 0.03, 0.98], [-0.35 * m, 0.4, 0.72], 0.24, 0.05, '#8f7452');
  },
  pytle_bavlny(g, r) {
    const s = r.f(0, 40),
      m = r.ch(0.5) ? 1 : -1,
      B = r.pick([
        ['#b0946a', '#a58a62', '#a98f68'],
        ['#a39a78', '#98906e', '#a09674'],
        ['#b08a68', '#a07c5c', '#a88464']
      ]);
    for (const x of [-0.95, 0, 0.95]) kv(g, x, 0, 0, 0.14, 0.08, 1.7, '#6b5642', { plain: true });
    zok(g, r, -0.68 * m, 0.08, -0.35, r.f(-0.05, 0.05), 1.34, 0.46, 0.8, s, { c: B[0] });
    zok(g, r, 0.72 * m, 0.08, -0.38, r.f(-0.06, 0.06), 1.3, 0.46, 0.78, s + 3, { c: B[1] });
    zok(g, r, -0.62 * m, 0.08, 0.52, r.f(-0.08, 0.08), 1.36, 0.42, 0.7, s + 6, { c: B[2] });
    zok(g, r, r.f(-0.35, 0.35), 0.82, -0.34, r.f(-0.12, 0.12), 1.36, 0.46, 0.8, s + 9, { otev: true, c: B[0] });
    // otevřený pytel vepředu přetéká
    g.push().t(0.78 * m, 0.0, 0.52);
    telo(
      g,
      [
        [[0, 0, 0], 0.3, 0.3],
        [[0, 0.14, 0], 0.36, 0.35],
        [[0, 0.44, 0], 0.35, 0.34],
        [[0, 0.62, 0], 0.31, 0.3],
        [[0, 0.7, 0], 0.36, 0.35]
      ],
      p => dk('#b59a70', 0.68 + 0.45 * nz(p[0] * 8 + s, p[1] * 8, p[2] * 8)),
      10
    );
    for (let i = 0; i < 8; i++) {
      const a = i * 0.9;
      g.push().t(cos(a) * (i ? 0.18 : 0), 0.72 + (i ? 0 : 0.12) + r.f(0, 0.05), sin(a) * (i ? 0.18 : 0));
      blob(g, r.f(0.14, 0.19), r.f(0.11, 0.15), r.f(0.14, 0.19), q => dk('#f0ebdd', 0.85 + 0.2 * nz(q[0] * 18, q[1] * 18, q[2] * 18)), {
        seg: 6,
        n: 3,
        amp: 0.3,
        s: s + i
      } as any);
      g.pop();
    }
    g.pop();
    chomace(g, r, 5, 1.4, 0.95);
  },
  sudy_voda(g, r, o) {
    const s = r.f(0, 40),
      zima = SEZ.rost == 0,
      MO = worn(r.pick(['#3f7296', '#4f8a86', '#6a8450']), 0.26, { s, low: 0.3 }),
      xA = r.pick([-0.48, 0.12]),
      xB = xA < 0 ? 0.2 : -0.54,
      hlad = (R: number, y: number) => {
        const od = g.nor.length;
        g.push()
          .t(0, y, 0)
          .rx(-PI / 2);
        disc(g, R, zima ? '#b5c9d2' : '#24404c', { seg: 12, mid: zima ? '#d5e2e6' : '#4a7280', e: -0.95 });
        g.pop();
        bezSnehu(g, od);
      };
    for (const x of [-0.7, -0.3, 0.12, 0.5]) kv(g, x, 0, 0, 0.12, 0.08, 0.86, '#6b5642', { plain: true });
    for (const z of [-0.3, 0.3]) kv(g, -0.1, 0.08, z, 1.5, 0.04, 0.24, '#7a6248', { plain: true });
    // modrý sud s vodou, naběračka na okraji
    g.push().t(xA, 0.12, 0).ry(r.f(0.55, 0.95));
    rot(
      g,
      [
        [0.32, 0],
        [0.33, 0.03],
        [0.32, 0.3],
        [0.345, 0.32],
        [0.32, 0.34],
        [0.32, 0.6],
        [0.345, 0.62],
        [0.32, 0.64],
        [0.33, 0.9],
        [0.345, 0.92],
        [0.33, 0.935],
        [0.305, 0.92],
        [0.3, 0.7]
      ],
      MO,
      { seg: 14 }
    );
    // vybraný sud: dole jen rezavé dno
    if (o.txt === 'dno') {
      g.push()
        .t(0, 0.66, 0)
        .rx(-PI / 2);
      disc(g, 0.302, '#1c1512', { seg: 12, mid: '#4a2c1c', e: -0.95 });
      g.pop();
    } else hlad(0.302, 0.82);
    napis(g, 'ВОДА', 0.18, '#e6e2d0', { t: 0.036, f: (x, y) => [sin(x / 0.33) * 0.335, 0.38 + y, cos(x / 0.33) * 0.335], n: 2 });
    pipe(
      g,
      [
        [0.24, 0.6, 0.1],
        [0.3, 0.98, 0.12],
        [0.36, 1.02, 0.14],
        [0.4, 0.94, 0.16]
      ],
      0.013,
      '#b9bdb6',
      { seg: 4 }
    );
    g.pop();
    // druhý sud, zrezlý, s dřevěným víkem
    g.push().t(xB, 0.12, -0.08);
    rot(
      g,
      [
        [0.28, 0],
        [0.29, 0.03],
        [0.28, 0.26],
        [0.305, 0.28],
        [0.28, 0.3],
        [0.28, 0.52],
        [0.305, 0.54],
        [0.28, 0.56],
        [0.29, 0.78],
        [0.3, 0.8]
      ],
      worn(r.pick(['#6f7f5a', '#8f8468', '#a8583a']), 0.5, { s: s + 7, rust: '#8a4a2c' }),
      { seg: 13 }
    );
    if (o.broken) hlad(0.27, 0.72);
    else
      (g.push().t(0, 0.8, 0).ry(0.4),
        [0, 1, 2, 3].forEach(i =>
          kv(g, -0.24 + i * 0.16, 0, 0, 0.15, 0.03, [0.44, 0.6, 0.6, 0.44][i], dk('#8f7452', 0.85 + 0.1 * (i % 3)), { plain: true })
        ),
        nos(g, [-0.28, 0.045, 0], [0.28, 0.045, 0], 0.05, 0.03, '#6b5436'),
        g.pop());
    g.pop();
    // hliníková konev s poklopem a hrnek
    g.push().t(0.74, 0, 0.12).ry(0.5);
    const HL = worn('#b5bab6', 0.16, { s, low: 0.4 });
    rot(
      g,
      [
        [0.16, 0],
        [0.175, 0.02],
        [0.175, 0.4],
        [0.15, 0.47],
        [0.105, 0.52],
        [0.105, 0.58],
        [0.12, 0.59],
        [0.12, 0.63],
        [0.06, 0.65],
        [0, 0.65]
      ],
      HL,
      { seg: 12, e: -0.5 }
    );
    for (const q of [-1, 1])
      pipe(
        g,
        [
          [q * 0.12, 0.46, 0],
          [q * 0.2, 0.5, 0],
          [q * 0.19, 0.38, 0],
          [q * 0.17, 0.34, 0]
        ],
        0.012,
        '#8d9088',
        { seg: 4 }
      );
    nos(g, [-0.06, 0.67, 0], [0.06, 0.67, 0], 0.02, 0.03, '#8d9088');
    g.pop();
    louze(g, -0.55, 0.42, zima ? '#a9bcc4' : '#3a464a', s, -0.9, 0.012, 8);
  },
  boudicka_straz(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      W = 1.34,
      Y0 = 0.16,
      H = 1.98,
      A = '#c9b58a',
      ZE = r.pick(['#5f7a5c', '#5f8096', '#b0894e']),
      PR = '#a83a2a',
      // šikmé pruhy v dolní části, nahoře zelená prkna
      stena = (p: V3): C3 => {
        const pr = Math.floor(((Math.abs(p[2]) > W / 2 - 0.02 ? p[0] : p[2]) + 9) / 0.168);
        return dk(p[1] < 1.02 ? '#dcd4be' : ZE, (0.72 + 0.36 * nz2(p[0] * 3 + s, p[1] * 3, p[2] * 3)) * (0.88 + 0.22 * nz(pr * 1.7, s)));
      };
    kv(g, 0, 0, 0, 1.7, Y0, 1.7, zatek('#7a6248', { s, f: 3 }), { b: 0.02 });
    // stěny po polích, vpředu dveřní otvor, po bocích okna
    krabice(g, W, W, Y0, H + Y0, stena, {
      krok: 0.18,
      pole: true,
      dira: (S, x, y) =>
        (S == 0 && x > -0.36 && x < 0.42 && y < 1.88) ||
        (S == 1 && Math.abs(x) < 0.34 && y > 1.18 && y < 1.72) ||
        (S == 3 && Math.abs(x) < 0.34 && y > 1.18 && y < 1.72)
    });
    for (const S of [0, 1, 2, 3])
      strana(g, W, W, S, g => {
        for (const [a, b] of S
          ? [[-W / 2, W / 2]]
          : [
              [-W / 2, -0.36],
              [0.42, W / 2]
            ])
          pruhy(g, a, b, Y0, 1.03, 0.42, p => dk(PR, 0.75 + 0.4 * nz2(p[0] * 3 + s, p[1] * 3)), 0.006);
        nos(g, [-W / 2, 1.05, 0.01], [S ? W / 2 : -0.4, 1.05, 0.01], 0.05, 0.05, A, { cap: false, up: [0, 0, 1] });
      });
    // vnitřek
    for (const S of [1, 2, 3])
      strana(g, W - 0.06, W - 0.06, S, g => {
        for (const [y0, y1] of S == 2
          ? [[Y0, H + Y0]]
          : [
              [Y0, 1.18],
              [1.72, H + Y0]
            ])
          q4(
            g,
            [W / 2, y0, -0.01],
            [-W / 2, y0, -0.01],
            [-W / 2, y1, -0.01],
            [W / 2, y1, -0.01],
            dk('#8f7a5a', on ? 0.8 : 0.45),
            undefined,
            dk('#8f7a5a', on ? 1.1 : 0.6),
            undefined,
            on ? 0.22 : 0
          );
      });
    q4(g, [-W / 2, Y0 + 0.01, W / 2], [W / 2, Y0 + 0.01, W / 2], [W / 2, Y0 + 0.01, -W / 2], [-W / 2, Y0 + 0.01, -W / 2], dk('#6b5436', 0.8));
    // zárubeň, okenní rámy, sklo
    for (const x of [-0.39, 0.45]) nos(g, [x, Y0, W / 2 + 0.01], [x, 1.9, W / 2 + 0.01], 0.06, 0.06, A, { cap: false });
    nos(g, [-0.42, 1.9, W / 2 + 0.01], [0.48, 1.9, W / 2 + 0.01], 0.06, 0.06, A);
    for (const S of [1, 3])
      strana(g, W, W, S, g => {
        const [c, e] = zar('#ffb35a', 0.4);
        q4(
          g,
          [-0.34, 1.18, -0.005],
          [0.34, 1.18, -0.005],
          [0.34, 1.73, -0.005],
          [-0.34, 1.73, -0.005],
          on ? dk(c, 0.8) : '#26343a',
          undefined,
          on ? c : '#8fa3a6',
          undefined,
          on ? e : -0.9
        );
        for (const [a, b] of [
          [
            [-0.37, 1.16],
            [0.37, 1.16]
          ],
          [
            [-0.37, 1.75],
            [0.37, 1.75]
          ],
          [
            [-0.36, 1.15],
            [-0.36, 1.76]
          ],
          [
            [0.36, 1.15],
            [0.36, 1.76]
          ],
          [
            [0, 1.17],
            [0, 1.74]
          ]
        ] as [V2, V2][])
          nos(g, [a[0], a[1], 0.015], [b[0], b[1], 0.015], 0.05, 0.05, A, { cap: false, up: [0, 0, 1] });
      });
    // jehlanová plechová střecha s koulí, komínek
    const ST = worn(r.pick(['#7d5a48', '#5f7264', '#66727a']), 0.3, { s, rust: '#6b3a26' });
    hranol(g, obd4(-0.88, 0.88, 0.88), obd4(-0.86, 0.86, 0.86), H + Y0, H + Y0 + 0.05, ST);
    hranol(g, obd4(-0.88, 0.88, 0.88), obd4(-0.05, 0.05, 0.05), H + Y0 + 0.05, 2.62, ST);
    pipe(
      g,
      [
        [0.34, 2.2, -0.32],
        [0.34, 2.56, -0.32]
      ],
      0.055,
      '#4a4640',
      { seg: 7 }
    );
    // žárovka nad dveřmi, telefon uvnitř, stolička
    nos(g, [0.02, 2.04, W / 2], [0.02, 2.06, W / 2 + 0.2], 0.03, 0.03, KOV);
    svitidlo(g, 0.02, 1.97, W / 2 + 0.21, 0.07, '#ffb35a', on, 1.6);
    kv(g, -0.42, 0.95, -0.36, 0.42, 0.04, 0.5, '#8f7452', { plain: true });
    kv(g, -0.44, 0.99, -0.36, 0.2, 0.12, 0.16, '#5f6a4a', { b: 0.015 });
    nos(g, [-0.44, 1.13, -0.47], [-0.44, 1.13, -0.25], 0.04, 0.04, '#1b1d20');
    // opřená puška, přilba na háku, pytle s pískem
    g.push()
      .t(0.6, Y0 - 0.02, 0.79)
      .rz(0.1)
      .rx(-0.08);
    nos(g, [0, 0, 0], [0, 0.34, 0.01], 0.05, 0.12, '#7a4a2c');
    nos(g, [0, 0.32, 0.01], [0, 0.78, 0], 0.045, 0.055, '#8a5632');
    pipe(
      g,
      [
        [0, 0.42, 0.03],
        [0, 1.18, 0.03]
      ],
      0.015,
      '#2f3130',
      { seg: 5 }
    );
    g.pop();
    for (const [x, y, z, a] of [
      [-0.72, 0.09, 0.82, 0.1],
      [-0.3 - 0.3, 0.27, 0.84, -0.15],
      [0.86, 0.09, 0.2, 1.5],
      [0.88, 0.09, -0.32, 1.65],
      [0.87, 0.27, -0.06, 1.5]
    ])
      (g.push().t(x, y, z).ry(a), pytel(g, 0.27, 0.1, 0.15, dk('#9a8a66', r.f(0.88, 1.08)), s + x * 3, 7, 4), g.pop());
    for (let i = 0; i < 3; i++) trs(g, r, r.f(-0.9, 0.9), -0.9, 0.3, 5);
  },
  hnizdo(g, r, o) {
    const s = r.f(0, 40),
      PY = r.pick([
        ['#a0906a', '#8f8160', '#ab9b74', '#968a68'],
        ['#8f9270', '#808462', '#9a9c7a', '#878a68'],
        ['#a89478', '#97836a', '#b5a288', '#9f8c72']
      ]);
    // tři vrstvy pytlů do podkovy, vpředu uprostřed střílna
    for (let j = 0; j < 3; j++) {
      const n = 11 - j,
        k = 1 - j * 0.045;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5 + (j % 2 ? 0 : 0)) / n,
          a = lp(-0.42, PI + 0.42, t),
          x = cos(a) * 1.18 * k,
          z = -0.28 + sin(a) * 0.98 * k;
        if (j == 2 && Math.abs(x) < 0.3 && z > 0) continue;
        if (o.broken && j > 0 && i > n - 4 && r.ch(0.7)) continue;
        g.push()
          .t(x, 0.13 + j * 0.23, z)
          .ry(Math.atan2(cos(a) * 0.98, -sin(a) * 1.18) * -1 + PI / 2 + PI / 2 + r.f(-0.08, 0.08));
        pytel(g, 0.31, 0.145, 0.2, dk(PY[(i * 3 + j) % 4], r.f(0.88, 1.08)), s + i * 3 + j * 7, 7, 3);
        g.pop();
      }
    }
    // rozpáraný pytel vysypal písek
    mound(g.push().t(0.95, 0, 0.82), 0.26, 0.2, 0.12, '#c9a56a', { s, seg: 7, n: 2 });
    g.pop();
    // kulomet, bedna, přilba, prkno
    g.push().t(0, 0.8, -0.16);
    kulomet(g, s);
    g.pop();
    kv(g.push().t(-0.55, 0, -0.42).ry(0.35), 0, 0, 0, 0.5, 0.24, 0.3, worn('#5a6644', 0.3, { s }), { b: 0.015 });
    kv(g, 0, 0.24, -0.13, 0.5, 0.03, 0.05, '#4a4640', { plain: true });
    for (let i = 0; i < 5; i++) nos(g, [-0.18 + i * 0.09, 0.26, -0.06], [-0.18 + i * 0.09, 0.26, 0.09], 0.03, 0.03, '#c9a03c', { cap: false });
    g.pop();
    rot(
      g.push().t(0.78, 0.7, 0.42).rz(-0.12),
      [
        [0.165, 0],
        [0.15, 0.03],
        [0.14, 0.1],
        [0.08, 0.165],
        [0, 0.18]
      ],
      worn('#56613f', 0.25, { s }),
      { seg: 9 }
    );
    g.pop();
    for (let i = 0; i < 6; i++)
      nos(
        g,
        [0.25 + r.f(-0.2, 0.2), 0.015, -0.35 + r.f(-0.15, 0.2)],
        [0.3 + r.f(-0.2, 0.2), 0.015, -0.3 + r.f(-0.15, 0.2)],
        0.022,
        0.022,
        '#c9a03c',
        { cap: false }
      );
  },
  stan_voj(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      PL = r.pick(['#8a8560', '#7d8060', '#948a64']),
      X = 2.12,
      Z = 1.5,
      Yo = 1.5,
      Yh = 2.74,
      HR = 0.95,
      zare = (p: V3, k: number) => (on ? k * (0.55 + 0.75 * sst(2.6, 0.3, p[1])) * (0.7 + 0.5 * nz2(p[0] * 1.1 + s, p[1], p[2] * 1.1)) : 0),
      LT = (p: V3, q = 1): C3 => {
        const c = dk(PL, q * (0.72 + 0.42 * nz2(p[0] * 1.5 + s, p[1] * 1.3, p[2] * 1.5)) * lp(0.72, 1, sst(0, 0.5, p[1])));
        return on ? mx(c, '#d98a3a', 0.35) : c;
      },
      // plátno po polích; svit se počítá pro každé pole zvlášť
      latka = (nu: number, nv: number, f: (u: number, v: number) => V3, q: number, k: number, hole?: (u: number, v: number) => boolean) => {
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            if (hole?.((i + 0.5) / nu, (j + 0.5) / nv)) continue;
            const P = [f(i / nu, j / nv), f((i + 1) / nu, j / nv), f((i + 1) / nu, (j + 1) / nv), f(i / nu, (j + 1) / nv)],
              m = mxP(P[0], P[2]);
            q4(g, P[0], P[1], P[2], P[3], LT(P[0], q), LT(P[1], q), LT(P[2], q), LT(P[3], q), zare(m, k), 0.03);
          }
      },
      mxP = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      zv = (t: number) => 0.035 * sin(t * 13 + s) + 0.02 * sin(t * 29 + s * 2);
    // stěny s řasením, dole ohrnuté; vpředu vchod
    const stena = (x0: number, z0: number, x1: number, z1: number, n: number, hole?: (u: number, v: number) => boolean) => {
      const L = Math.hypot(x1 - x0, z1 - z0),
        nx = (z1 - z0) / L,
        nz1 = -(x1 - x0) / L; // ven = vpravo od směru
      latka(
        n,
        4,
        (u, v) => {
          const w = zv(u * L + x0) * (1 - 0.6 * v) - 0.0 + 0.1 * (1 - v) ** 3;
          return [lp(x0, x1, u) - nx * w * -1, Yo * v, lp(z0, z1, u) - nz1 * w];
        },
        1,
        0.42,
        hole
      );
    };
    stena(-X, Z, X, Z, 16, (u, v) => Math.abs(u - 0.5) < 0.125 && v < 0.99);
    stena(X, Z, X, -Z, 11);
    stena(X, -Z, -X, -Z, 14);
    stena(-X, -Z, -X, Z, 11);
    // valbová střecha, mezi tyčemi prověšená
    const ES = 0.17,
      prov = (u: number, v: number, n: number) => -0.13 * sin(PI * v) - 0.07 * (1 - v) * Math.abs(sin(u * PI * n)) - 0.05 * sin(PI * u) * v;
    for (const q of [1, -1]) {
      latka(
        14,
        5,
        (u, v) => {
          const x = lp(-1, 1, u) * q;
          return [x * lp(X + ES, HR, v), lp(Yo + 0.02, Yh, v) + prov(u, v, 3), q * lp(Z + ES, 0, v)];
        },
        0.94,
        0.24
      );
      latka(
        9,
        5,
        (u, v) => {
          const z = lp(1, -1, u) * q;
          return [q * lp(X + ES, HR, v), lp(Yo + 0.02, Yh, v) + prov(u, v, 2), z * lp(Z + ES, 0, v)];
        },
        0.86,
        0.24
      );
      // volán pod okapem
      latka(
        14,
        1,
        (u, v) => {
          const x = lp(-1, 1, u) * q;
          return [x * (X + ES + 0.01), Yo + 0.02 - 0.07 * Math.abs(sin(u * PI * 3)) - (1 - v) * (0.16 + 0.05 * nz(u * 14, s)), q * (Z + ES + 0.012)];
        },
        0.8,
        0.2
      );
      latka(
        9,
        1,
        (u, v) => {
          const z = lp(1, -1, u) * q;
          return [
            q * (X + ES + 0.012),
            Yo + 0.02 - 0.07 * Math.abs(sin(u * PI * 2)) - (1 - v) * (0.16 + 0.05 * nz(u * 9, s + 3)),
            z * (Z + ES + 0.01)
          ];
        },
        0.72,
        0.2
      );
    }
    // švy na nárožích a hřebeni
    nos(g, [-HR, Yh + 0.012, 0], [HR, Yh + 0.012, 0], 0.09, 0.03, dk(PL, 0.62), { n: 2 });
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        pipe(
          g,
          Array.from({ length: 6 }, (_, i) => {
            const v = i / 5;
            return [x * lp(X + ES, HR, v), lp(Yo + 0.03, Yh + 0.02, v) - 0.13 * sin(PI * v), z * lp(Z + ES, 0, v)] as V3;
          }),
          0.028,
          dk(PL, 0.6),
          { seg: 4 }
        );
    // vchod: tma nebo světlo uvnitř, rozhrnuté cípy, stříška na dvou tyčích
    const [cv, ev] = zar('#ffb45a', 0.75);
    q4(
      g,
      [-0.55, 0.01, Z - 0.35],
      [0.55, 0.01, Z - 0.35],
      [0.55, Yo, Z - 0.35],
      [-0.55, Yo, Z - 0.35],
      on ? dk(cv, 0.9) : '#17130f',
      undefined,
      on ? dk(cv, 0.7) : '#1f1a15',
      undefined,
      on ? ev : 0
    );
    q4(g, [-0.55, 0.012, Z + 0.05], [0.55, 0.012, Z + 0.05], [0.55, 0.012, Z - 0.35], [-0.55, 0.012, Z - 0.35], on ? '#8a6a44' : '#3a3026');
    for (const q of [-1, 1])
      patch(
        g,
        3,
        5,
        (u, v) => {
          const k = Math.abs(v - 0.42);
          return [
            q * lp(0.62, 0.3 + 0.35 * sst(0, 0.5, 0.5 - k) + 0.0, u) + 0.03 * sin(v * 9 + u * 7),
            0.03 + 1.44 * v,
            Z + 0.07 + 0.09 * u + 0.05 * sin(u * 9)
          ];
        },
        p => LT(p, 0.78),
        {}
      );
    patch(
      g,
      6,
      2,
      (u, v) => [lp(-0.68, 0.68, u), lp(1.52, 1.66, v) - 0.08 * sin(PI * u) * v, lp(Z + ES, 1.98, v)],
      p => LT(p, 0.9),
      {}
    );
    for (const q of [-1, 1])
      (nos(g, [q * 0.64, 0, 1.95], [q * 0.66, 1.68, 1.96], 0.04, 0.04, '#8a6a44'),
        nos(g, [q * 0.66, 1.66, 1.96], [q * 1.15, 0.02, 1.97], 0.012, 0.012, '#c9b58a', { cap: false }));
    // okénka s celuloidem
    const okenko = (S: number, x: number) =>
      strana(g, 2 * X, 2 * Z, S, g => {
        q4(
          g,
          [x - 0.24, 0.78, 0.075],
          [x + 0.24, 0.78, 0.075],
          [x + 0.24, 1.14, 0.06],
          [x - 0.24, 1.14, 0.06],
          on ? dk(cv, 0.85) : '#2a3236',
          undefined,
          on ? cv : '#8a9a9a',
          undefined,
          on ? ev : -0.8
        );
        for (const [a, b] of [
          [
            [-0.27, 0.77],
            [0.27, 0.77]
          ],
          [
            [-0.27, 1.15],
            [0.27, 1.15]
          ],
          [
            [-0.26, 0.76],
            [-0.26, 1.16]
          ],
          [
            [0.26, 0.76],
            [0.26, 1.16]
          ],
          [
            [0, 0.78],
            [0, 1.14]
          ]
        ] as [V2, V2][])
          nos(g, [x + a[0], a[1], 0.08], [x + b[0], b[1], 0.07], 0.04, 0.02, dk(PL, 0.62), { cap: false, up: [0, 0, 1] });
      });
    okenko(0, -1.35);
    okenko(0, 1.35);
    okenko(1, 0);
    okenko(3, 0);
    // komínek kamínek s plechem, lana a kolíky
    g.push().t(1.25, 2.24, -0.5);
    kv(g, 0, -0.1, 0, 0.42, 0.05, 0.42, '#8d9088', { plain: true, rz: 0.3 } as any);
    pipe(
      g,
      [
        [0, -0.2, 0],
        [0, 0.42, 0]
      ],
      0.075,
      '#4a4640',
      { seg: 8 }
    );
    rot(
      g.push().t(0, 0.46, 0),
      [
        [0.13, 0],
        [0.02, 0.09],
        [0, 0.09]
      ],
      '#4a4640',
      { seg: 8 }
    );
    g.pop();
    g.pop();
    for (const [x, z, a, b] of [
      [1, 1, 0.24, 0.26],
      [1, -1, 0.24, 0.26],
      [-1, 1, 0.24, 0.26],
      [-1, -1, 0.24, 0.26],
      [1, 0.02, 0.26, 0],
      [-1, 0.02, 0.26, 0],
      [0.42, -1, 0, 0.28],
      [-0.42, -1, 0, 0.28]
    ]) {
      const A: V3 = [x * (X + ES), Yo - 0.02, z * (Z + ES)],
        B: V3 = [
          Math.max(-2.46, Math.min(2.46, x * (X + ES) + Math.sign(x) * a * 0.7)),
          0.05,
          Math.max(-1.96, Math.min(1.96, z * (Z + ES) + Math.sign(z) * b))
        ];
      nos(g, A, B, 0.016, 0.016, '#cdbb92', { cap: false });
      nos(g, [B[0], 0, B[2]], [B[0] + Math.sign(x) * 0.03, 0.2, B[2] + Math.sign(z) * 0.03], 0.045, 0.045, '#6b5436');
    }
    // trhliny ve střeše s odchlíplými cípy; když se uvnitř svítí, svítí i ony
    if (o.broken)
      for (const [x, v, k, a] of [
        [0.68, 0.42, 1.1, 0.35],
        [-0.95, 0.4, 0.85, -0.75]
      ]) {
        g.push()
          .t(x, lp(Yo + 0.02, Yh, v) - 0.13 * sin(PI * v) - 0.01, lp(Z + ES, 0, v))
          .rx(-0.94)
          .t(0, 0, 0.035)
          .rz(a)
          .s(k, k, 1);
        const L: V2[] = [
          [-0.52, -0.02],
          [-0.3, -0.1],
          [-0.12, -0.07],
          [0.06, -0.13],
          [0.26, -0.06],
          [0.5, 0.0],
          [0.24, 0.08],
          [0.08, 0.06],
          [-0.1, 0.13],
          [-0.3, 0.05]
        ];
        const od = g.nor.length;
        L.forEach((q, i) => {
          const w = L[(i + 1) % L.length];
          t3(
            g,
            [0, 0, 0],
            [q[0], q[1], 0],
            [w[0], w[1], 0],
            on ? dk(cv, 0.8) : '#17130f',
            on ? dk(cv, 0.5) : '#2a231b',
            on ? dk(cv, 0.5) : '#2a231b',
            on ? ev * 0.8 : 0
          );
        });
        bezSnehu(g, od);
        t3(g, [-0.3, -0.1, 0.01], [-0.16, -0.4, 0.07], [0.06, -0.13, 0.01], dk(PL, 0.9), dk(PL, 1.3), dk(PL, 1.1));
        t3(g, [0.06, -0.13, 0.01], [0.24, -0.26, 0.06], [0.26, -0.06, 0.01], dk(PL, 0.9), dk(PL, 1.25), dk(PL, 1.1));
        g.pop();
      }
    // bedna a kanystr u vchodu
    kv(g, -1.0, 0, 1.74, 0.5, 0.3, 0.3, worn('#5a6644', 0.3, { s }), { b: 0.015, ry: 0.12 });
    kv(g, 1.0, 0, 1.76, 0.26, 0.36, 0.13, worn('#4d6a52', 0.35, { s }), { b: 0.02, ry: -0.2 });
    kv(g, 1.0, 0.36, 1.76, 0.12, 0.05, 0.04, '#3a3f36', { plain: true });
    for (let i = 0; i < 4; i++) trs(g, r, r.f(-2.2, 2.2), i % 2 ? 1.9 : -1.9, 0.26, 4);
  },
  klec_ven(g, r, o) {
    const s = r.f(0, 40),
      ZE = worn('#5f5a52', 0.5, { s, f: 2, rust: '#8a4a2a' }),
      TY = (p: V3) => dk(ZE(p), 1.05),
      PL = r.pick(['#7d8060', '#5f7a86', '#96835f']),
      zp = r.f(-0.35, 0.65),
      X = 1.36,
      H = 2.26,
      D = drev('#7a6248', s, 0.7);
    // podlaha z fošen, sláma
    for (let i = 0; i < 7; i++) kv(g, -1.17 + i * 0.39, 0, 0, 0.375, 0.1, 2.74, dk(D([i * 1.7, 0.1, 0.4]), r.f(0.85, 1.1)), { plain: true });
    mound(g.push().t(-0.45, 0.1, -0.5), 0.85, 0.7, 0.24, p => dk('#c2a55a', 0.62 + 0.6 * nz(p[0] * 13 + s, p[1] * 9, p[2] * 13)), {
      s,
      seg: 12,
      n: 4,
      amp: 0.4
    });
    g.pop();
    for (let i = 0; i < 3; i++)
      nos(g, [r.f(-1.2, 0.4), 0.12, r.f(-1.1, 0.4)], [r.f(-1.2, 0.6), r.f(0.13, 0.3), r.f(-1.1, 0.6)], 0.016, 0.016, '#d0b468', { cap: false });
    // rohy, rámy, pruty
    for (const x of [-X, X]) for (const z of [-X, X]) nos(g, [x, 0, z], [x, H + 0.06, z], 0.11, 0.11, ZE, { n: 3 });
    const ohn = o.broken ? 1 : 0;
    for (const S of [0, 1, 2, 3])
      strana(g, 2 * X, 2 * X, S, g => {
        for (const y of [0.16, 1.2, H]) if (!(S == 0 && y == 1.2)) nos(g, [-X, y, 0], [X, y, 0], 0.07, 0.07, ZE, { cap: false, n: 2 });
        for (let i = 1; i < 13; i++) {
          const x = lp(-X, X, i / 13);
          if (S == 0 && x > -0.12 && x < 0.88) continue; // dveře
          if (ohn && S == 1 && (i == 6 || i == 7))
            pipe(
              g,
              [
                [x, 0.16, 0],
                [x + (i == 6 ? -0.16 : 0.16), 0.75, 0.06],
                [x + (i == 6 ? -0.18 : 0.18), 1.0, 0.09],
                [x, 1.55, 0.02],
                [x, H, 0]
              ],
              0.022,
              TY,
              { seg: 4 }
            );
          else nos(g, [x, 0.16, 0], [x, H, 0], 0.036, 0.036, TY, { cap: false });
        }
      });
    // dveře s řetězem a zámkem, u rozbité klece dokořán
    g.push().t(-0.14, 0, X + 0.01);
    if (o.broken) g.ry(0.55);
    for (const x of [0, 1.02]) nos(g, [x, 0.2, 0], [x, H - 0.06, 0], 0.07, 0.06, ZE, { cap: false });
    for (const y of [0.22, 1.2, H - 0.08]) nos(g, [0, y, 0], [1.02, y, 0], 0.07, 0.06, ZE, { cap: false, up: [0, 0, 1] });
    for (let i = 1; i < 6; i++) nos(g, [i * 0.17, 0.22, 0], [i * 0.17, H - 0.08, 0], 0.036, 0.036, TY, { cap: false });
    for (const y of [0.5, 1.8]) kv(g, -0.02, y, 0.02, 0.12, 0.16, 0.08, '#3a3631', { plain: true });
    if (!o.broken) {
      pipe(
        g,
        [
          [0.92, 1.24, 0.06],
          [1.05, 1.12, 0.1],
          [1.2, 1.24, 0.05],
          [1.12, 1.36, -0.04],
          [0.96, 1.34, 0.04]
        ],
        0.026,
        '#8d9088',
        { seg: 4, e: -0.4 }
      );
      kv(g, 1.06, 0.92, 0.1, 0.17, 0.17, 0.07, '#c9a03c', { b: 0.015 });
      pipe(
        g,
        arc(1.06, 1.08, 0.055, 0, PI, 4).map(([a, b]) => [a, b, 0.1] as V3),
        0.014,
        '#c9ccc4',
        { seg: 4 }
      );
    }
    g.pop();
    // strop: mříž, přes zadní půlku přehozená plachta
    for (let i = 1; i < 9; i++) nos(g, [lp(-X, X, i / 9), H, -X], [lp(-X, X, i / 9), H, X], 0.036, 0.036, TY, { cap: false });
    nos(g, [-X, H, 0], [X, H, 0], 0.06, 0.06, ZE, { cap: false });
    patch(
      g,
      9,
      5,
      (u, v) => {
        const x = lp(-1.5, 1.44, u),
          z = lp(zp + 0.18 * sin(u * 7 + s), -1.46, v),
          pres = Math.max(0, -X - x);
        return [Math.max(-1.45, x), H + 0.11 + 0.035 * sin(u * 11 + v * 6) - 0.05 * sin(PI * v) * Math.abs(sin(u * PI * 3)) - pres * 6, z];
      },
      p => dk(PL, 0.68 + 0.45 * nz2(p[0] * 2 + s, p[2] * 2)),
      { hole: (i, k) => nz(i * 1.9 + s, k * 2.3) < 0.07 }
    );
    patch(
      g,
      9,
      3,
      (u, v) => [lp(-1.45, 1.44, u), H + 0.1 - (1 - v) * (0.55 + 0.3 * nz(u * 6 + s, 1)), -1.45 - 0.03 * sin(u * 12)],
      p => dk(PL, 0.6 + 0.45 * nz2(p[0] * 2 + s, p[1] * 2)),
      { flip: true }
    );
    // miska, kosti, deka, okovy
    rot(
      g.push().t(0.55, 0.1, 0.72),
      [
        [0.08, 0],
        [0.15, 0.08],
        [0.16, 0.085],
        [0.09, 0.02],
        [0, 0.02]
      ],
      '#a9aca4',
      { seg: 9 }
    );
    g.pop();
    for (const [x, z, a] of [
      [0.85, 0.2, 0.6],
      [0.35, 0.95, 2.1],
      [0.95, 0.55, 1.2]
    ]) {
      g.push().t(x, 0.13, z).ry(a);
      nos(g, [-0.13, 0, 0], [0.13, 0, 0], 0.035, 0.035, '#ddd3b8', { cap: false });
      for (const q of [-0.14, 0.14]) for (const w of [-0.022, 0.022]) kv(g, q, -0.02, w, 0.05, 0.045, 0.04, '#ddd3b8', { plain: true });
      g.pop();
    }
    plachta(g, [-1.15, 0.36, -0.75], [-0.35, 0.33, -0.95], [-0.2, 0.36, -0.35], [-1.05, 0.4, -0.2], 4, 3, '#7a3a32', { pruves: 0.05, zah: 0.04, s });
    pipe(
      g,
      [
        [-1.3, 1.2, -0.3],
        [-1.2, 0.8, -0.2],
        [-1.05, 0.5, -0.05],
        [-0.8, 0.14, 0.15],
        [-0.55, 0.13, 0.25]
      ],
      0.022,
      '#8d9088',
      { seg: 4, e: -0.3 }
    );
    for (let i = 0; i < 3; i++) trs(g, r, i % 2 ? 1.44 : r.f(-1.3, 1.3), i % 2 ? r.f(-1.3, 1.3) : 1.45, 0.28, 4);
  },
  sibenice_vlajka(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      k = r.ch(0.5) ? 1 : -1,
      P: V3[] = [
        [0, 0, 0],
        [k * 0.05, 1.5, 0.02],
        [-k * 0.06, 3.1, 0],
        [k * 0.08, 4.7, -0.02],
        [k * 0.05, 5.35, 0]
      ],
      D = (p: V3) => mx(drev('#6b5644', s, 0.7)(p), '#7a1f17', 0.7 * sst(0.62, 0.72, nz2(p[1] * 1.4 + s, 3)));
    // křivý kůl v hromadě kamení, omotaný drátem
    pipe(g, crv(P, 9), [0.13, 0.12, 0.11, 0.1, 0.1, 0.09, 0.085, 0.08, 0.07], D, { seg: 6, cap: true });
    for (let i = 0; i < 8; i++)
      (g
        .push()
        .t(cos(i * 0.8) * r.f(0.2, 0.32), 0.05 + (i % 3) * 0.05, sin(i * 0.8) * r.f(0.2, 0.32))
        .ry(r() * 6),
        chunk(g, r.f(0.16, 0.26), r.f(0.14, 0.22), r.f(0.16, 0.24), dk('#8a8478', r.f(0.75, 1.15)), r, 0.3),
        g.pop());
    for (const y of [2.55, 4.55])
      for (let i = 0; i < 3; i++)
        (rot(
          g.push().t(lp(-k * 0.05, k * 0.07, (y - 2.5) / 2), y + i * 0.05, 0),
          [
            [0.105, 0],
            [0.12, 0.015],
            [0.105, 0.03]
          ],
          '#3a3631',
          { seg: 6 }
        ),
          g.pop());
    // příčka
    const B: V3 = [k * 0.08, 4.62, 0.07];
    g.push()
      .t(B[0], B[1], B[2])
      .rz(k * 0.1);
    nos(g, [-0.98, 0, 0], [0.98, 0.03, 0], 0.09, 0.08, D, { n: 2 });
    // hadry z příčky
    const F = r.shuf(['#a5301f', '#2f2a28', '#b08a3a', '#7f8a7a']);
    hadr(g, [-0.95, -0.03, 0.02], [-0.55, -0.03, 0.02], 1.2, F[0], s);
    hadr(g, [-0.48, -0.03, 0.02], [-0.24, -0.03, 0.02], 0.8, F[1], s + 3, 3);
    hadr(g, [0.24, -0.02, 0.02], [0.46, -0.02, 0.02], 1.05, F[2], s + 5, 3);
    hadr(g, [0.58, 0, 0.02], [0.96, 0, 0.02], 1.32, F[0], s + 9);
    // visící plechovky a kosti na drátě
    for (const [x, l] of [
      [-0.35, 1.1],
      [0.52, 1.22],
      [0.12, 0.75]
    ]) {
      nos(g, [x, -0.03, 0.04], [x, -l, 0.05], 0.012, 0.012, TM, { cap: false });
      g.push().t(x, -l, 0.05).rz(r.f(-0.3, 0.3));
      if (l > 1)
        rot(
          g,
          [
            [0.055, -0.14],
            [0.06, -0.14],
            [0.06, 0],
            [0, 0.005]
          ],
          l > 1.15 ? '#8d9088' : '#8a4a2a',
          { seg: 7 }
        );
      else
        (nos(g, [0, -0.3, 0], [0, 0, 0], 0.035, 0.035, '#ddd3b8', { cap: false }),
          kv(g, 0, -0.34, 0, 0.08, 0.05, 0.045, '#ddd3b8', { plain: true }),
          kv(g, 0, -0.03, 0, 0.07, 0.05, 0.045, '#ddd3b8', { plain: true }));
      g.pop();
    }
    g.pop();
    // lebka s rohy na vršku
    g.push()
      .t(k * 0.05, 5.3, 0.1)
      .ry(0.35)
      .rx(0.12);
    lebka(g, 0.56);
    g.pop();
    // drátěný koš s ohněm
    g.push().t(0.16, 1.5, 0.3);
    nos(g, [-0.14, 0.05, -0.28], [0, 0.02, -0.08], 0.04, 0.05, KOV);
    rot(
      g,
      [
        [0.1, 0],
        [0.17, 0.12],
        [0.2, 0.26]
      ],
      (p, u) => dk('#4a3a32', 0.7 + 0.5 * (Math.round(u * 8) % 2)),
      { seg: 8 }
    );
    for (const y of [0.13, 0.25])
      pipe(
        g,
        Array.from({ length: 9 }, (_, i) => [cos((i / 8) * TAU) * (0.12 + y * 0.32), y, sin((i / 8) * TAU) * (0.12 + y * 0.32)] as V3),
        0.014,
        '#2a2623',
        { seg: 3 }
      );
    mound(g.push().t(0, 0.16, 0), 0.17, 0.17, 0.08, on ? zar('#ff7a2a', 0.8)[0] : '#2a2320', { s, seg: 7, n: 2 });
    g.pop();
    if (on) (fire(g.push().t(0, 0.2, 0), r, 0.13, 0.62, 5), g.pop());
    g.pop();
    // varovná cedule na dvou hřebících: namalovaná lebka
    g.push()
      .t(k * 0.01, 2.28, 0.13)
      .rz(k * -0.09);
    kv(g, 0, 0, 0, 0.62, 0.46, 0.03, D, { plain: true });
    (g.push().t(0, 0.27, 0.02), disc(g, 0.12, '#e0d8c2', { seg: 9 }), g.pop());
    q4(g, [-0.07, 0.09, 0.02], [0.07, 0.09, 0.02], [0.08, 0.2, 0.02], [-0.08, 0.2, 0.02], '#e0d8c2');
    for (const q of [-0.05, 0.05]) (g.push().t(q, 0.27, 0.026), disc(g, 0.034, '#1c1512', { seg: 6 }), g.pop());
    for (const q of [-1, 1]) pas(g, [q * 0.24, 0.07], [-q * 0.24, 0.2], 0.035, 0.018, '#a5301f');
    g.pop();
  }
};

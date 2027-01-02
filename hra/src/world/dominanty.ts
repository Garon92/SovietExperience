// Dominanty krajů: velké stavby, podle kterých hráč pozná kraj na první pohled. Nahoře je stavebnice velkých tvarů
// (nosníky, příhrady, zdi s otvory, okna, písmo), kterou používá i props-kraje.ts; pod ní stavby samotné.
// Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z. Jen barvy vrcholů a svit; sníh přidává materiál sám.
import * as THREE from 'three';
import type { GB } from '../render/geo';
import { rng } from '../core/rng';
import { SEZ } from './sezona';
import type { Rng } from '../core/rng';
import type { PropDef, PropOpt } from './props';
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
  bb,
  rb,
  tiles,
  pipe,
  crv,
  arc,
  ext,
  mound,
  chunk,
  stone,
  shard,
  debris,
  tyre,
  fire,
  disc,
  CONC
} from './props-street';

export type Kresli = (g: GB, r: Rng, o: PropOpt) => void;
export type Svetlo = { color: number; int: number; dist: number; y: number; z?: number; flicker?: number };
/** Slovník s pevně danými klíči: jde použít jako Record<string, PropDef> a překladač přitom zná jména věcí. */
export const slovnik = <K extends string>(d: Record<K, PropDef>) => d;

// ═════════════ stavebnice velkých tvarů ═════════════
const barva = (c: CF, p: V3, u = 0, v = 0): C3 => (typeof c === 'function' ? c(p, u, v) : C(c));
/** Svítící barva: tmavý základ a silné e, aby ji denní světlo nevybělilo. Vrací [barva, e]. */
export const zar = (c: Cl, e: number, k = 0.3): [C3, number] => [dk(c, k), e / k];
/** Beton, omítka: velké skvrny, svislé zatekliny, dole vlhko. */
export const zatek =
  (base: Cl, o: { k?: number; s?: number; f?: number; low?: number; spina?: Cl; svetlo?: number } = {}) =>
  (p: V3): C3 => {
    const f = o.f ?? 1,
      s = o.s ?? 0,
      a = nz2(p[0] * 1.15 * f + s, p[1] * 0.16 * f + s * 0.3, p[2] * 1.15 * f + s * 1.7),
      b = nz2(p[0] * 0.55 * f + 9 + s, p[1] * 0.55 * f, p[2] * 0.55 * f);
    let c = dk(base, lp(0.78, 1.2, b) * (o.svetlo ?? 1));
    c = mx(c, o.spina ?? '#2b2722', (o.k ?? 0.55) * sst(0.5, 0.8, a));
    if (o.low) c = mx(c, '#2a2520', 0.6 * sst(o.low, 0, p[1]) * (0.55 + 0.6 * a));
    return c;
  };
/** Nosník z a do b: w = šířka do boku, h = výška (podle osy up). n = dílů po délce kvůli skvrnám. */
export function nos(g: GB, a: V3, b: V3, w: number, h: number, c: CF, o: { cap?: boolean; n?: number; up?: V3; e?: number; j?: number } = {}) {
  const T = nrm(sub(b, a)),
    U0: V3 = o.up ?? (Math.abs(T[1]) > 0.94 ? [0, 0, 1] : [0, 1, 0]),
    S = nrm(crs(T, U0)),
    U = crs(S, T),
    n = o.n ?? 1,
    e = o.e ?? 0,
    j = o.j ?? 0.05,
    P = (t: number, s: number, u: number): V3 => {
      const q: V3 = [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)];
      return add(add(q, S, (s * w) / 2), U, (u * h) / 2);
    };
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n;
    for (const [s0, u0, s1, u1, k] of [
      [1, -1, 1, 1, 0.94],
      [1, 1, -1, 1, 1.06],
      [-1, 1, -1, -1, 0.94],
      [-1, -1, 1, -1, 0.7]
    ]) {
      const A = P(t0, s0, u0),
        B = P(t1, s0, u0),
        D = P(t1, s1, u1),
        F = P(t0, s1, u1);
      q4(g, A, B, D, F, dk(barva(c, A), k), dk(barva(c, B), k), dk(barva(c, D), k), dk(barva(c, F), k), e, j);
    }
  }
  if (o.cap !== false)
    for (const t of [0, 1]) {
      const A = P(t, -1, -1),
        B = P(t, 1, -1),
        D = P(t, 1, 1),
        F = P(t, -1, 1),
        k = dk(barva(c, A), 0.9);
      t ? q4(g, B, A, F, D, k, k, k, k, e, j) : q4(g, A, B, D, F, k, k, k, k, e, j);
    }
}
/** Přímka mezi dvěma obdélníky rohů: rohy(t) pro příhradovou věž nebo rameno. */
export const mezi =
  (A: V3[], B: V3[]) =>
  (t: number): V3[] =>
    A.map((a, i) => [lp(a[0], B[i][0], t), lp(a[1], B[i][1], t), lp(a[2], B[i][2], t)] as V3);
/** Čtverec rohů ve výšce y (x0..x1, z0..z1), dokola. */
export const roh = (x0: number, x1: number, z0: number, z1: number, y: number): V3[] => [
  [x0, y, z1],
  [x1, y, z1],
  [x1, y, z0],
  [x0, y, z0]
];
/** Příhradovina: P(t) = rohy v poměrné délce t; n polí; leg/br = tloušťka nároží a příček. vzor X = kříže, Z = střídavě, / = stejně. */
export function mriz(
  g: GB,
  P: (t: number) => V3[],
  n: number,
  leg: number,
  br: number,
  c: CF,
  o: {
    vzor?: 'X' | 'Z' | '/';
    pasy?: boolean;
    kde?: number[];
    chybi?: (i: number, k: number) => boolean;
    t?: (k: number) => number;
    br2?: number;
  } = {}
) {
  const T = o.t ?? ((k: number) => k / n),
    m = P(0).length,
    kde = o.kde ?? P(0).map((_, i) => i),
    z = br * (o.br2 ?? 0.55);
  for (let i = 0; i < m; i++) nos(g, P(T(0))[i], P(T(n))[i], leg, leg, c, { n: Math.max(2, Math.round(n / 1.5)), cap: false });
  for (let k = 0; k < n; k++) {
    const A = P(T(k)),
      B = P(T(k + 1));
    for (const i of kde) {
      const q = (i + 1) % m;
      if (o.pasy !== false && k < n) nos(g, B[i], B[q], z, br, c, { cap: false });
      if (o.chybi?.(i, k)) continue;
      const v = o.vzor ?? 'X',
        s = v == 'Z' ? (k + i) % 2 : 0;
      if (v == 'X' || !s) nos(g, A[i], B[q], z, br * 0.8, c, { cap: false });
      if (v == 'X' || s) nos(g, A[q], B[i], z, br * 0.8, c, { cap: false });
    }
  }
}
/** Dělicí čáry od a do b po nejvýš krok, vždy i v místech cuts. */
export const deli = (a: number, b: number, krok: number, ...cuts: number[]): number[] => {
  const K = [a, ...cuts.filter(x => x > a + 1e-3 && x < b - 1e-3).sort((x, y) => x - y), b],
    L: number[] = [a];
  for (let i = 0; i < K.length - 1; i++) {
    const w = K[i + 1] - K[i],
      n = Math.max(1, Math.round(w / krok));
    if (w < 1e-3) continue;
    for (let k = 1; k <= n; k++) L.push(K[i] + (w * k) / n);
  }
  return L;
};
/** Zeď po polích: X × Y dělicí čáry, f(x,y) = bod (dx × dy míří ven), dira podle středu pole. */
export function zed(
  g: GB,
  X: number[],
  Y: number[],
  f: (x: number, y: number) => V3,
  c: CF,
  o: { dira?: (x: number, y: number) => boolean; j?: number; e?: number; pole?: boolean } = {}
) {
  const P = Y.map(y => X.map(x => f(x, y))),
    Q = Y.map((y, k) => X.map((x, i) => barva(c, P[k][i], x, y)));
  for (let k = 0; k < Y.length - 1; k++)
    for (let i = 0; i < X.length - 1; i++) {
      if (o.dira?.((X[i] + X[i + 1]) / 2, (Y[k] + Y[k + 1]) / 2)) continue;
      if (o.pole) {
        // každé pole jednou barvou: zdivo z kamenů
        const m = mx(dk(Q[k][i], 1), Q[k + 1][i + 1], 0.5);
        q4(g, P[k][i], P[k][i + 1], P[k + 1][i + 1], P[k + 1][i], dk(m, 0.88), undefined, m, undefined, o.e ?? 0, o.j ?? 0.12);
        continue;
      }
      q4(g, P[k][i], P[k][i + 1], P[k + 1][i + 1], P[k + 1][i], Q[k][i], Q[k][i + 1], Q[k + 1][i + 1], Q[k + 1][i], o.e ?? 0, o.j ?? 0.035);
    }
}
/** Čtyři stěny krabice (střed x,z; y0..y1) po polích; dira(strana, x podél stěny, y). Strany: 0 +Z, 1 +X, 2 −Z, 3 −X. */
export function krabice(
  g: GB,
  w: number,
  d: number,
  y0: number,
  y1: number,
  c: CF,
  o: {
    krok?: number;
    cx?: number[][];
    cy?: number[];
    dira?: (s: number, x: number, y: number) => boolean;
    j?: number;
    strany?: number[];
    w1?: number;
    d1?: number;
    pole?: boolean;
  } = {}
) {
  const k = o.krok ?? 0.8,
    W1 = o.w1 ?? w,
    D1 = o.d1 ?? d;
  for (const s of o.strany ?? [0, 1, 2, 3]) {
    const L = s % 2 ? d : w,
      L1 = s % 2 ? D1 : W1,
      N = (s % 2 ? w : d) / 2,
      N1 = (s % 2 ? W1 : D1) / 2,
      a = (s * PI) / 2,
      ca = Math.round(Math.cos(a)),
      sa = Math.round(Math.sin(a));
    zed(
      g,
      deli(-L / 2, L / 2, k, ...(o.cx?.[s] ?? [])),
      deli(y0, y1, k, ...(o.cy ?? [])),
      (x, y) => {
        const t = (y - y0) / (y1 - y0),
          X = x * lp(1, L1 / L, t),
          n = lp(N, N1, t);
        return [X * ca + n * sa, y, n * ca - X * sa];
      },
      c,
      { dira: o.dira && ((x, y) => o.dira!(s, x, y)), j: o.j, pole: o.pole }
    );
  }
}
/** Provede f pro stranu s krabice w×d: počátek uprostřed stěny na zemi, +Z ven. */
export const strana = (g: GB, w: number, d: number, s: number, f: (g: GB) => void) => {
  g.push()
    .ry((s * PI) / 2)
    .t(0, 0, (s % 2 ? w : d) / 2);
  f(g);
  g.pop();
};
const SKLO = '#26343b';
/** Okno v otvoru w×h (počátek dole uprostřed, líc zdi z=0): ostění, sklo, rám, příčle, parapet. */
export function okno(
  g: GB,
  r: Rng,
  w: number,
  h: number,
  o: {
    sv?: boolean;
    c?: Cl;
    ram?: Cl;
    hl?: number;
    nx?: number;
    ny?: number;
    rozbite?: boolean;
    prkna?: boolean;
    parapet?: Cl | null;
    osteni?: Cl;
    t?: number;
    jas?: number;
  } = {}
) {
  const D = o.hl ?? 0.16,
    x = w / 2,
    os = o.osteni ?? '#4a443b',
    ram = o.ram ?? '#8d8a7e',
    t = o.t ?? 0.06,
    nx = o.nx ?? 2,
    ny = o.ny ?? 2;
  q4(g, [-x, 0, 0], [-x, 0, -D], [-x, h, -D], [-x, h, 0], dk(os, 0.9), dk(os, 0.5), dk(os, 0.5), os);
  q4(g, [x, 0, -D], [x, 0, 0], [x, h, 0], [x, h, -D], dk(os, 0.5), dk(os, 0.9), os, dk(os, 0.5));
  q4(g, [-x, h, -D], [x, h, -D], [x, h, 0], [-x, h, 0], dk(os, 0.35), dk(os, 0.35), dk(os, 0.6), dk(os, 0.6));
  q4(g, [-x, 0, 0], [x, 0, 0], [x, 0, -D], [-x, 0, -D], os, os, dk(os, 0.7), dk(os, 0.7));
  if (o.sv) {
    const J = o.jas ?? 1,
      W = o.c ?? '#ffa94d';
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++) {
        const X = (a: number) => -x + (w * a) / nx,
          Y = (b: number) => (h * b) / ny,
          q = (a: number, b: number) =>
            dk(mx(W, '#fff0c8', sst(0.55, 0, Math.hypot((a / nx - 0.5) * 1.4, (b / ny - 0.72) * 1.1)) * 0.6), 0.3 * lp(0.45, 1, sst(0, 0.8, b / ny)));
        q4(
          g,
          [X(i), Y(k), -D],
          [X(i + 1), Y(k), -D],
          [X(i + 1), Y(k + 1), -D],
          [X(i), Y(k + 1), -D],
          q(i, k),
          q(i + 1, k),
          q(i + 1, k + 1),
          q(i, k + 1),
          (0.62 * J) / 0.3,
          0.12
        );
      }
  } else {
    const a = o.rozbite ? '#0c0b0a' : SKLO;
    q4(g, [-x, 0, -D], [x, 0, -D], [x, h, -D], [-x, h, -D], dk(a, 0.7), dk(a, 0.8), mx(a, '#5d7078', o.rozbite ? 0 : 0.5), a, o.rozbite ? 0 : -0.9);
  }
  const L = (x0: number, y0: number, x1: number, y1: number, tt = t) => {
    const v = x0 === x1;
    q4(
      g,
      [x0 - (v ? tt / 2 : 0), y0 - (v ? 0 : tt / 2), -D + 0.03],
      [x1 + (v ? tt / 2 : 0), v ? y0 : y1 - tt / 2, -D + 0.03],
      [x1 + (v ? tt / 2 : 0), y1 + (v ? 0 : tt / 2), -D + 0.03],
      [x0 - (v ? tt / 2 : 0), v ? y1 : y0 + tt / 2, -D + 0.03],
      dk(ram, r.f(0.8, 1.1))
    );
  };
  L(-x + t / 2, 0, -x + t / 2, h);
  L(x - t / 2, 0, x - t / 2, h);
  L(-x, t / 2, x, t / 2);
  L(-x, h - t / 2, x, h - t / 2);
  for (let i = 1; i < nx; i++) L(-x + (w * i) / nx, 0, -x + (w * i) / nx, h, t * 0.8);
  for (let i = 1; i < ny; i++) L(-x, (h * i) / ny, x, (h * i) / ny, t * 0.8);
  if (o.rozbite)
    for (let i = 0; i < 3; i++) {
      const X = r.f(-x, x - 0.2),
        up = r.ch(0.5),
        q = r.f(0.2, 0.5) * h;
      t3(
        g,
        [X, up ? h : 0, -D + 0.01],
        up ? [X + 0.1, h - q, -D + 0.01] : [X + r.f(0.15, 0.35), 0, -D + 0.01],
        up ? [X + 0.3, h, -D + 0.01] : [X + 0.08, q, -D + 0.01],
        '#6f8389',
        '#4b5b60',
        '#6f8389',
        -0.8
      );
    }
  if (o.prkna)
    for (let i = 0; i < Math.max(2, Math.round(h / 0.45)); i++)
      nos(
        g,
        [-x - 0.08, h * ((i + 0.5) / Math.max(2, Math.round(h / 0.45))) + r.f(-0.08, 0.08), 0.02],
        [x + 0.08, h * ((i + 0.5) / Math.max(2, Math.round(h / 0.45))) + r.f(-0.1, 0.1), 0.02],
        0.035,
        0.17,
        dk('#75604a', r.f(0.7, 1.15)),
        { up: [0, 1, 0] }
      );
  if (o.parapet !== null) nos(g, [-x - 0.07, -0.03, 0.04], [x + 0.07, -0.03, 0.04], 0.2, 0.06, o.parapet ?? '#7a776c');
}
// Písmo z tahů v mřížce 4×6 (dvojice číslic = bod); má i písmena, která v šabloně ulice chybí.
export const TAHY: Record<string, string> = {
  А: '002640 1232',
  Б: '460600404303',
  В: '000636453303 3342413000',
  Г: '000646',
  Д: '0040 1013263630',
  Е: '46060040 0333',
  Ж: '0046 0640 2026',
  З: '0636453313 3342413000',
  И: '06004640',
  Й: '06004640 1737',
  К: '0006 460340',
  Л: '002640',
  М: '0006234640',
  Н: '0006 4046 0343',
  О: '0006464000',
  П: '00064640',
  Р: '0006464303',
  С: '46060040',
  Т: '2026 0646',
  У: '0623 4610',
  Ф: '2026 0545420205',
  Х: '0046 0640',
  Ц: '06004046',
  Ё: '46060040 0333 0717 2747',
  Щ: '06004046 2026 4050',
  Ъ: '0616 1610404313',
  Э: '06464000 1343',
  Ю: '0006 0313 1646401016',
  Ч: '060343 4640',
  Ш: '06004046 2026',
  Ы: '0600303303 4046',
  Ь: '0600404303',
  Я: '4046060343 2300',
  '0': '0006464000',
  '1': '152620',
  '2': '064643030040',
  '3': '06464000 0343',
  '4': '060343 4640',
  '5': '460603434000',
  '6': '460600404303',
  '7': '064610',
  '8': '0006464000 0343',
  '9': '430306464000',
  '-': '1333'
};
/** Nápis výšky h (střed x, účaří y=0). f = kam bod padne (třeba na válec); hl > 0 = prostorová písmena z hranolů. */
export function napis(
  g: GB,
  s: string,
  h: number,
  c: CF,
  o: { t?: number; hl?: number; e?: number; gap?: number; f?: (x: number, y: number) => V3; n?: number; vynech?: (i: number) => boolean } = {}
) {
  const u = h / 6,
    w = 4 * u,
    st = w + (o.gap ?? 1.9) * u,
    t = o.t ?? u * 1.1,
    f = o.f ?? ((x, y) => [x, y, 0] as V3);
  let x = -(s.length * st - (st - w)) / 2,
    k = 0;
  for (const ch of s) {
    for (const F of (TAHY[ch] ?? '').split(' '))
      for (let i = 0; i + 3 < F.length; i += 2) {
        if (o.vynech?.(k++)) continue;
        const a: V2 = [x + +F[i] * u, +F[i + 1] * u],
          b: V2 = [x + +F[i + 2] * u, +F[i + 3] * u],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          d: V2 = [((b[0] - a[0]) / L) * t * 0.46, ((b[1] - a[1]) / L) * t * 0.46],
          A: V2 = [a[0] - d[0], a[1] - d[1]],
          B: V2 = [b[0] + d[0], b[1] + d[1]];
        if (o.hl) nos(g, f(A[0], A[1]), f(B[0], B[1]), t, o.hl, c, { up: [0, 0, 1], e: o.e });
        else {
          const n = o.n ?? 1,
            N: V2 = [-d[1] / 0.92, d[0] / 0.92];
          for (let q = 0; q < n; q++) {
            const P = (v: number, z: number) => f(lp(A[0], B[0], v) + N[0] * z, lp(A[1], B[1], v) + N[1] * z),
              p = [P(q / n, -1), P((q + 1) / n, -1), P((q + 1) / n, 1), P(q / n, 1)];
            q4(g, p[0], p[1], p[2], p[3], barva(c, p[0]), barva(c, p[1]), barva(c, p[2]), barva(c, p[3]), o.e ?? 0, 0.05);
          }
        }
      }
    x += st;
  }
}
/** Rampouchy podél hrany a–b. */
export function rampouchy(g: GB, r: Rng, a: V3, b: V3, n: number, L: number) {
  if (!SEZ.mrzne) return;
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n,
      l = L * r.f(0.25, 1) * (0.5 + r()),
      w = 0.022 + l * 0.05,
      p: V3 = [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)];
    t3(g, [p[0] - w, p[1], p[2] + w * 0.4], [p[0], p[1] - l, p[2]], [p[0] + w, p[1], p[2] - w * 0.4], '#a9c3d2', '#cfe0ea', '#a9c3d2', -0.9, 0.1);
    t3(g, [p[0] + w * 0.4, p[1], p[2] + w], [p[0], p[1] - l, p[2]], [p[0] - w * 0.4, p[1], p[2] - w], '#7d97a8', '#b3cad8', '#7d97a8', -0.7, 0.1);
  }
}
/** Prověšené lano nebo drát. */
export const lano = (g: GB, a: V3, b: V3, pruves: number, rad: number, c: CF = '#1d1b19', n = 6, seg = 3) =>
  pipe(
    g,
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [lp(a[0], b[0], t), lp(a[1], b[1], t) - pruves * 4 * t * (1 - t), lp(a[2], b[2], t)] as V3;
    }),
    rad,
    c,
    { seg }
  );
/** Žebřík od a k b, š = šířka do boku s. */
export function zebrik(g: GB, a: V3, b: V3, w: number, n: number, c: CF, s: V3 = [1, 0, 0], tl = 0.035) {
  const A = (k: number): [V3, V3] => [add(a, s, (k * w) / 2), add(b, s, (k * w) / 2)];
  for (const k of [-1, 1]) nos(g, ...A(k), tl, tl, c, { cap: false });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      p: V3 = [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)];
    nos(g, add(p, s, -w / 2), add(p, s, w / 2), tl * 0.7, tl * 0.7, c, { cap: false });
  }
}
/** Zábradlí podél lomené čáry (body na podlaze). */
export function zabradli(g: GB, P: V3[], h: number, c: CF, o: { krok?: number; tl?: number; r?: Rng; chybi?: number } = {}) {
  const t = o.tl ?? 0.04;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      b = P[i + 1],
      L = len(sub(b, a)),
      n = Math.max(1, Math.round(L / (o.krok ?? 1.1)));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const q: V3 = [lp(a[0], b[0], k / n), lp(a[1], b[1], k / n), lp(a[2], b[2], k / n)];
      nos(g, q, [q[0], q[1] + h, q[2]], t, t, c, { cap: false });
    }
    if (o.r && o.r.ch(o.chybi ?? 0)) continue;
    for (const y of [h, h * 0.52]) nos(g, [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], t, t, c, { cap: false });
  }
}
/** Kvádr se spodkem ve [x,y,z] (střed půdorysu), pootočený o ry. */
export const kv = (
  g: GB,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: CF,
  o: { b?: number; ry?: number; rx?: number; rz?: number; top?: CF; e?: number; ao?: number; plain?: boolean } = {}
) => {
  g.push().t(x, y, z);
  if (o.ry) g.ry(o.ry);
  if (o.rx) g.rx(o.rx);
  if (o.rz) g.rz(o.rz);
  if (o.plain)
    g.box(w, h, d, hx(barva(c, [x, y + h / 2, z])), {
      e: o.e,
      ao: o.ao ?? 0.15,
      top: o.top === undefined ? undefined : hx(barva(o.top, [x, y + h, z]))
    });
  else bb(g, w, h, d, c, { b: o.b ?? 0.03, top: o.top, e: o.e, ao: o.ao });
  g.pop();
};
/** Rotační plocha s barvou podle bodu: profil [poloměr, výška]. a0..a1 = jen výseč. */
export const rot = (
  g: GB,
  pts: V2[],
  c: CF,
  o: {
    seg?: number;
    e?: number;
    j?: number;
    a0?: number;
    a1?: number;
    flat?: boolean;
    flip?: boolean;
    both?: boolean;
    hole?: (i: number, k: number) => boolean;
  } = {}
) => {
  const a0 = o.a0 ?? 0,
    a1 = o.a1 ?? TAU,
    n = pts.length - 1;
  patch(
    g,
    o.seg ?? 12,
    n,
    (u, v) => {
      const [R, y] = pts[Math.round(v * n)],
        a = -lp(a0, a1, u);
      return [Math.cos(a) * R, y, Math.sin(a) * R];
    },
    c,
    { wrap: a1 - a0 > TAU - 1e-3, e: o.e, j: o.j, flat: o.flat, flip: o.flip, both: o.both, hole: o.hole }
  );
};
/** Válec se zavřenými konci mezi body a, b. */
export const valec = (g: GB, a: V3, b: V3, R: number, c: CF, seg = 10, o: { e?: number; R2?: number } = {}) =>
  pipe(g, [a, b], [R, o.R2 ?? R], c, { seg, cap: true, e: o.e });
/** Sud nastojato i naležato (osa Y). */
export const sud = (g: GB, R: number, h: number, c: CF, seg = 10) => {
  rot(
    g,
    [
      [R * 0.97, 0],
      [R, h * 0.03],
      [R * 0.98, h * 0.31],
      [R * 1.045, h * 0.34],
      [R * 0.98, h * 0.37],
      [R * 0.98, h * 0.63],
      [R * 1.045, h * 0.66],
      [R * 0.98, h * 0.69],
      [R, h * 0.97],
      [R * 0.95, h]
    ],
    c,
    { seg }
  );
  rot(
    g,
    [
      [R * 0.95, h],
      [R * 0.93, h * 0.965],
      [0, h * 0.965]
    ],
    p => dk(barva(c, p), 0.8),
    { seg }
  );
};
/** Malé svítící světlo (koule). */
export const svitidlo = (g: GB, x: number, y: number, z: number, R: number, c: Cl, on: boolean, e = 1.1) => {
  const [k, q] = zar(c, e);
  g.push().t(x, y, z);
  rot(
    g,
    [
      [0, -R],
      [R * 0.8, -R * 0.6],
      [R, 0],
      [R * 0.8, R * 0.6],
      [0, R]
    ],
    on ? k : dk(c, 0.35),
    { seg: 7, e: on ? q : -0.6, j: 0 }
  );
  g.pop();
};
// ═════════════ díly budov ═════════════
/** Vlnitý plech na rovině z=0 (střed x, spodek y=0): tabule šířky ~1 m, chybějící podle dira(i). */
export function vlnity(
  g: GB,
  w: number,
  h: number,
  c: CF,
  o: { krok?: number; nv?: number; hl?: number; dira?: (i: number, k: number) => boolean; tab?: number; s?: number } = {}
) {
  const n = Math.max(2, Math.round(w / (o.krok ?? 0.16))),
    m = o.nv ?? Math.max(1, Math.round(h / 1.1)),
    a = o.hl ?? 0.028,
    tab = o.tab ?? 1,
    s = o.s ?? 0;
  patch(
    g,
    n,
    m,
    (u, v) => [(u - 0.5) * w, v * h, Math.round(u * n) % 2 ? a : -a],
    (p, u, v) => {
      const T = Math.floor((p[0] + w / 2 - 0.01) / tab) + s * 7;
      return dk(barva(c, p, u, v), lp(0.7, 1.12, nz(T * 3.7, Math.floor(v * m * 0.5) * 2.3, s)) * lp(0.8, 1.05, v));
    },
    { flat: true, hole: o.dira && ((i, k) => o.dira!(Math.floor(((i + 0.5) / n) * (w / tab)), k)) }
  );
}
/** Sedlová střecha: hřeben podél X, okapy na z=±d/2 ve výšce 0, hřeben ve výšce h. Pásy šířky krok. */
export function sedlo(
  g: GB,
  w: number,
  d: number,
  h: number,
  c: CF,
  o: { krok?: number; nv?: number; tl?: number; lem?: Cl; dira?: (s: number, i: number, k: number) => boolean; prohyb?: number; pas?: number } = {}
) {
  const n = Math.max(2, Math.round(w / (o.krok ?? 0.5))),
    m = o.nv ?? 4,
    tl = o.tl ?? 0.09,
    pr = o.prohyb ?? 0;
  for (const s of [1, -1]) {
    const F = (u: number, v: number, q: number): V3 => {
      const x = (u - 0.5) * w * s,
        y = lp(0, h, v) - pr * 4 * u * (1 - u) * v;
      return [x, y + q, ((1 - v) * d * s) / 2];
    };
    for (const q of [0, 1])
      patch(
        g,
        n,
        m,
        (u, v) => F(u, v, q ? 0 : -tl),
        (p, u, v) => dk(barva(c, p, u, v), q ? lp(0.82, 1.1, nz(Math.floor(u * n - 1e-3) * 1.7 + s * 5, Math.floor(v * m) * 2.1, 3)) : 0.45),
        { flat: true, flip: !q, hole: o.dira && ((i, k) => o.dira!(s, i, k)), j: 0.05 }
      );
    const L = o.lem ?? '#4a3d30';
    nos(g, [-w / 2, -tl / 2, (d / 2) * s], [w / 2, -tl / 2, (d / 2) * s], 0.05, tl * 1.5, L, { n: 3 });
    for (const x of [-w / 2, w / 2]) nos(g, [x, -tl / 2, (d / 2) * s], [x, h - tl / 2, 0], 0.05, tl * 1.7, L, { n: 2 });
  }
  if (!pr) nos(g, [-w / 2, h + 0.02, 0], [w / 2, h + 0.02, 0], 0.16, 0.07, o.lem ?? '#4a3d30', { n: 3 });
}
/** Štít: trojúhelník d×h na rovině z=0 (základna v y=0, střed x). */
export const stit = (g: GB, d: number, h: number, c: CF, n = 5) => {
  for (let k = 0; k < n; k++) {
    const y0 = (k / n) * h,
      y1 = ((k + 1) / n) * h,
      a = (d / 2) * (1 - k / n),
      b = (d / 2) * (1 - (k + 1) / n),
      P: V3[] = [
        [-a, y0, 0],
        [a, y0, 0],
        [b, y1, 0],
        [-b, y1, 0]
      ],
      K = P.map(p => barva(c, p));
    if (b < 1e-3) t3(g, P[0], P[1], [0, y1, 0], K[0], K[1], K[2]);
    else q4(g, P[0], P[1], P[2], P[3], K[0], K[1], K[2], K[3]);
  }
};
/** Jednotlivé cihly vystouplé ze zdi na rovině z=0 v obdélníku x0..x1, y0..y1. */
export function cihly(
  g: GB,
  r: Rng,
  n: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  C: Cl[],
  o: { w?: number; h?: number; z?: number; ok?: (x: number, y: number) => boolean } = {}
) {
  const w = o.w ?? 0.3,
    h = o.h ?? 0.1;
  for (let i = 0; i < n; i++) {
    const y = y0 + Math.floor((r() * (y1 - y0 - h)) / (h * 1.12)) * h * 1.12,
      x = x0 + w / 2 + r() * Math.max(0, x1 - x0 - w),
      c = dk(r.pick(C), r.f(0.75, 1.25)),
      z = o.z ?? 0.012;
    if (o.ok && !o.ok(x, y + h / 2)) continue;
    q4(g, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], dk(c, 0.85), dk(c, 0.85), c, c);
  }
}
/** Kolej podél Z od z0 do z1 (střed x), rozchod w. */
export function kolej(g: GB, r: Rng, z0: number, z1: number, w = 0.9, o: { prazce?: boolean; y?: number } = {}) {
  const n = Math.round((z1 - z0) / 0.62),
    y = o.y ?? 0;
  if (o.prazce !== false)
    for (let i = 0; i < n; i++)
      kv(g, r.f(-0.04, 0.04), y, z0 + ((i + 0.5) / n) * (z1 - z0), w + 0.5, 0.07, 0.2, dk('#4a3a2a', r.f(0.7, 1.15)), {
        ry: r.f(-0.05, 0.05),
        plain: true
      });
  for (const x of [-w / 2, w / 2])
    nos(g, [x, y + 0.12, z0], [x, y + 0.12, z1], 0.07, 0.11, (p: V3) => (nz(p[2] * 2, x) > 0.45 ? C('#7a6a5c') : C('#5b3a26')), { n: 4, e: -0.25 });
}
/** Kolo s loukotěmi v rovině XY, střed v počátku. */
export function kolo(g: GB, R: number, tl: number, c: CF, o: { lou?: number; seg?: number; naboj?: number; ch?: number; dvojite?: boolean } = {}) {
  const seg = o.seg ?? 20,
    P = (q: number, z: number) => Array.from({ length: seg + 1 }, (_, i) => [Math.cos((i / seg) * TAU) * q, Math.sin((i / seg) * TAU) * q, z] as V3);
  for (const z of o.dvojite ? [-tl * 0.8, tl * 0.8] : [0]) pipe(g, P(R - tl * 0.5, z), tl * 0.55, c, { seg: 5 });
  if (o.dvojite) pipe(g, P(R - tl * 1.3, 0), tl * 0.7, p => dk(barva(c, p), 0.6), { seg: 4 });
  const n = o.lou ?? 8,
    nb = o.naboj ?? R * 0.14;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.3) / n) * TAU;
    if (o.ch === i) continue;
    nos(g, [Math.cos(a) * nb * 0.6, Math.sin(a) * nb * 0.6, 0], [Math.cos(a) * (R - tl), Math.sin(a) * (R - tl), 0], tl * 0.65, tl * 0.65, c, {
      up: [0, 0, 1],
      cap: false
    });
  }
  valec(g, [0, 0, -tl * 1.6], [0, 0, tl * 1.6], nb, p => dk(barva(c, p), 0.75), 8);
}
/** Plochý proužek v rovině z (spáry, příčle, praskliny) čelem k +Z. */
export const pas = (g: GB, a: V2, b: V2, w: number, z: number, c: Cl, e = 0) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    x = (-(b[1] - a[1]) / L) * w * 0.5,
    y = ((b[0] - a[0]) / L) * w * 0.5;
  q4(g, [a[0] - x, a[1] - y, z], [b[0] - x, b[1] - y, z], [b[0] + x, b[1] + y, z], [a[0] + x, a[1] + y, z], c, c, c, c, e, 0);
};
/** Obrys otvoru s obloukem (proti směru hodin od pravé paty): q = 0 půlkruh, q > 0 lomený oblouk. */
export const klenba = (w: number, h: number, q = 0, n = 6): V2[] => {
  const R = w * (0.5 + q),
    a1 = Math.acos((R - w / 2) / R),
    y0 = h - R * Math.sin(a1),
    P = (i: number): V2 => [w / 2 - R + R * Math.cos((a1 * i) / n), y0 + R * Math.sin((a1 * i) / n)],
    L: V2[] = [[w / 2, 0]];
  for (let i = 0; i <= n; i++) L.push(P(i));
  for (let i = n - 1; i >= 0; i--) L.push([-P(i)[0], P(i)[1]]);
  L.push([-w / 2, 0]);
  return L;
};
/** Okno nebo dveře s obloukem v obdélníkovém otvoru zdi w×h: cípy nad obloukem, špaleta, sklo, příčle, lem. */
export function oblouk(
  g: GB,
  w: number,
  h: number,
  o: {
    q?: number;
    sv?: boolean;
    c?: Cl;
    zed?: CF;
    lem?: CF;
    lw?: number;
    hl?: number;
    ram?: Cl;
    nx?: number;
    ny?: number;
    osteni?: Cl;
    jas?: number;
    tma?: Cl;
    n?: number;
    sklo?: boolean;
    t?: number;
  } = {}
) {
  const P = klenba(w, h, o.q ?? 0, o.n ?? 6),
    m = P.length,
    top = (m - 1) / 2,
    D = o.hl ?? 0.2,
    os = o.osteni ?? '#6a5f4e',
    W = o.c ?? '#ffa94d';
  if (o.zed !== undefined) {
    const pr = P.slice(1, top + 1);
    ext(g, [...pr, [w / 2, h]], 0, o.zed, o.zed, { back: false });
    ext(g, [...pr.map(([x, y]) => [-x, y] as V2), [-w / 2, h]], 0, o.zed, o.zed, { back: false });
  }
  for (let i = 0; i < m - 1; i++) {
    const a = P[i],
      b = P[i + 1];
    q4(g, [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -D], [a[0], a[1], -D], os, os, dk(os, 0.5), dk(os, 0.5));
  }
  const kol = (p: V2): C3 =>
      o.sv
        ? dk(mx(W, '#fff0c8', 0.55 * sst(0.7, 0, Math.hypot(p[0] / w, (p[1] / h - 0.62) * 1.1))), 0.3 * lp(0.45, 1, sst(0, 0.7, p[1] / h)))
        : dk(o.tma ?? '#1c2529', lp(0.6, 1.3, p[1] / h)),
    ce: V2 = [0, h * 0.5];
  for (let i = 0; i < m; i++) {
    const a = P[i],
      b = P[(i + 1) % m];
    t3(
      g,
      [ce[0], ce[1], -D],
      [a[0], a[1], -D],
      [b[0], b[1], -D],
      kol(ce),
      kol(a),
      kol(b),
      o.sv ? (0.62 * (o.jas ?? 1)) / 0.3 : o.sklo === false ? 0 : -0.85,
      0
    );
  }
  const ram = o.ram ?? '#6a5a48',
    t = o.t ?? 0.06,
    y0 = P[1][1],
    vys = (x: number) => {
      for (let i = 1; i < m - 2; i++) {
        const [a, b] = [P[i], P[i + 1]];
        if ((a[0] - x) * (b[0] - x) <= 0) return lp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1));
      }
      return h;
    };
  for (let i = 1; i < (o.nx ?? 2); i++) {
    const x = -w / 2 + (w * i) / (o.nx ?? 2);
    pas(g, [x, 0], [x, vys(x)], t, -D + 0.02, ram);
  }
  for (let i = 1; i < (o.ny ?? 3); i++) pas(g, [-w / 2, (y0 * i) / ((o.ny ?? 3) - 1)], [w / 2, (y0 * i) / ((o.ny ?? 3) - 1)], t, -D + 0.02, ram);
  if (o.lem !== undefined)
    for (let i = 1; i < m - 2; i++)
      nos(g, [P[i][0], P[i][1], 0.02], [P[i + 1][0], P[i + 1][1], 0.02], o.lw ?? 0.14, 0.12, o.lem, { up: [0, 0, 1], cap: false });
}
// ═════════════ stavby ═════════════
const CIHLA: Cl[] = ['#7d4632', '#8c543a', '#6a3b2b', '#96633f', '#5e3b31'],
  OCEL = '#5e5a54';

export const DEF_DOMINANTY = slovnik({
  // sever
  tezni_vez: { w: 8, d: 8, h: 22, solid: true, cs: 'Těžní věž' },
  // střed
  metro: { w: 10, d: 6, h: 6, solid: true, cs: 'Vchod metra' },
  krater: { w: 14, d: 14, h: 1, solid: true, cs: 'Kráter' },
  // povolží
  silo: { w: 14, d: 7, h: 20, solid: true, cs: 'Obilné silo' },
  // ural
  vysoka_pec: { w: 10, d: 10, h: 22, solid: true, cs: 'Vysoká pec' },
  // západní sibiř
  horak: { w: 3, d: 3, h: 18, solid: true, cs: 'Plynový hořák' },
  pumpa: { w: 6, d: 3, h: 6, solid: true, cs: 'Naftové čerpadlo' },
  // východní sibiř
  hraz: { w: 18, d: 5, h: 14, solid: true, cs: 'Přehradní hráz' },
  srub: { w: 6, d: 5, h: 5, solid: true, cs: 'Srub' },
  // jakutsko
  dum_kuly: { w: 8, d: 5, h: 7, solid: true, cs: 'Kůlový dům' },
  kly: { w: 3, d: 2, h: 4, solid: true, cs: 'Mamutí kly' },
  // dálný východ
  jerab: { w: 9, d: 8, h: 20, solid: true, podjezd: true, cs: 'Přístavní jeřáb' },
  vrak_lode: { w: 18, d: 6, h: 9, solid: true, cs: 'Vrak lodi' },
  // jih
  nadrazi: { w: 14, d: 6, h: 9, solid: true, cs: 'Nádraží' },
  // ukrajina
  chladici_vez: { w: 14, d: 14, h: 24, solid: true, cs: 'Chladicí věž' },
  chladici_vez_mala: { w: 9, d: 9, h: 15, solid: true, cs: 'Chladicí věž' },
  prehrada: { w: 28, d: 8, h: 18, solid: true, cs: 'Přehradní hráz' },
  halda: { w: 14, d: 12, h: 8, solid: true, cs: 'Halda' },
  ruske_kolo: { w: 12, d: 4, h: 14, solid: true, cs: 'Ruské kolo' },
  // pobaltí
  vez_cihlova: { w: 7, d: 8, h: 20, solid: true, cs: 'Cihlová věž' },
  dum_stary: { w: 5, d: 6, h: 10, solid: true, cs: 'Štítový dům' },
  // kavkaz
  lanovka: { w: 8, d: 4, h: 12, solid: true, cs: 'Lanovka' },
  lano_udoli: { w: 34, d: 4, h: 12, solid: false, cs: 'Lano přes údolí' },
  vez_svan: { w: 4, d: 4, h: 15, solid: true, cs: 'Obranná věž' },
  // kazachstán
  rampa: { w: 12, d: 12, h: 26, solid: true, cs: 'Startovací rampa' },
  antena_talir: { w: 6, d: 6, h: 8, solid: true, cs: 'Talířová anténa' },
  // střední asie
  medresa: { w: 12, d: 6, h: 11, solid: true, cs: 'Medresa' },
  minaret: { w: 3, d: 3, h: 18, solid: true, cs: 'Minaret' }
});
export type Dominanta = keyof typeof DEF_DOMINANTY;

/** Světla dominant (stejný tvar jako LIGHTS v props.ts), svítí při on. */
export const SVETLA_DOMINANTY: Partial<Record<Dominanta, Svetlo>> = {
  tezni_vez: { color: 0xffb35a, int: 16, dist: 11, y: 2.4, z: 4.4 },
  metro: { color: 0xff6a4a, int: 26, dist: 15, y: 4.4, z: 4.2 },
  krater: { color: 0x74e6c0, int: 11, dist: 13, y: 1.5 },
  silo: { color: 0xffb35a, int: 22, dist: 13, y: 4.6, z: 4.2 },
  vysoka_pec: { color: 0xff7a2a, int: 26, dist: 16, y: 2.55, z: 2.9, flicker: 0.25 },
  horak: { color: 0xff8a3a, int: 105, dist: 32, y: 15.9, z: 1.15, flicker: 0.35 },
  pumpa: { color: 0xffb35a, int: 9, dist: 9, y: 2.5, z: 1.3 },
  hraz: { color: 0xffc27a, int: 95, dist: 22, y: 11.3, z: 2.6 },
  srub: { color: 0xffa04a, int: 9, dist: 9, y: 1.9, z: 3.0 },
  dum_kuly: { color: 0xffb35a, int: 12, dist: 11, y: 3.4, z: 3.6 },
  kly: { color: 0xffa04a, int: 5, dist: 7.5, y: 1.25, z: 1.35, flicker: 0.3 },
  jerab: { color: 0xffc27a, int: 34, dist: 15, y: 5.8 },
  vrak_lode: { color: 0xffa04a, int: 12, dist: 12, y: 3.6, z: 3.4, flicker: 0.2 },
  nadrazi: { color: 0xffc27a, int: 18, dist: 13, y: 4.2, z: 4.0 },
  chladici_vez: { color: 0xffa04a, int: 30, dist: 15, y: 1.9, z: 4.4, flicker: 0.25 },
  chladici_vez_mala: { color: 0xffd9a0, int: 14, dist: 12, y: 2.2, z: 4.6 },
  prehrada: { color: 0xffc27a, int: 95, dist: 24, y: 14, z: 4 },
  halda: { color: 0xff6a2a, int: 14, dist: 13, y: 2.6, z: 5.5, flicker: 0.2 },
  ruske_kolo: { color: 0xffc27a, int: 26, dist: 17, y: 8.4, z: 1.9 },
  vez_cihlova: { color: 0xffb35a, int: 13, dist: 11, y: 2.55, z: 1.9 },
  dum_stary: { color: 0xffb35a, int: 7, dist: 9, y: 2.3, z: 3.9 },
  lanovka: { color: 0xffc27a, int: 13, dist: 11, y: 4.4, z: 1.2 },
  vez_svan: { color: 0xffa04a, int: 8, dist: 9, y: 2.4, z: 2.6, flicker: 0.3 },
  rampa: { color: 0xffd9a0, int: 24, dist: 20, y: 2.5, z: 1.6 },
  antena_talir: { color: 0xffb45c, int: 7, dist: 9, y: 2.3, z: 2.2 },
  medresa: { color: 0xffb35a, int: 13, dist: 12, y: 2.4, z: 3.5 },
  minaret: { color: 0xffc27a, int: 6, dist: 8, y: 2.4, z: 2.0 }
};

/** Raketa sama: střední stupeň a čtyři kuželové bloky. Osa stojí v počátku, trysky jsou kousek nad zemí. */
/** Raketa. `dily` = kolik dílů z deseti už na rampě je: střed, čtyři bloky, druhý a třetí stupeň, špička. */
export function raketa(g: GB, s: number, on: boolean, dily = 10) {
  const pater = dily >= 10 ? 4 : dily >= 8 ? 3 : dily >= 6 ? 2 : 1,
    vrch = [8, 13.4, 17, 23][pater - 1];
  const r = rng(1 + Math.round(s * 1e5)),
    BI = worn('#cfcabb', 0.24, { s: s + 3, f: 0.9, rust: '#8a5a3c' }),
    SE = worn('#7f8c84', 0.32, { s: s + 5, f: 0.9 }),
    OR = worn('#b8562c', 0.38, { s: s + 9, f: 1.1 }),
    TM = '#35322e';
  const NA = (p: V3): C3 => {
    const l = nz2(p[0] * 0.8 + s, p[1] * 0.35, p[2] * 0.8);
    return mx(BI(p), '#dfe8ea', 0.8 * sst(0.4, 0.65, l) * sst(7.5, 9, p[1]) * sst(13.4, 12, p[1]));
  };
  const pruh = (p: V3): C3 => (p[1] > 14.6 && p[1] < 15.3 ? worn('#a8382a', 0.24, { s, f: 1.4 })(p) : p[1] > 15.3 ? SE(p) : NA(p));
  // za tmy ji nasvěcují reflektory, dole nejvíc
  for (const [P, e] of [
    [
      [
        [0.98, 2.5],
        [1.0, 4],
        [1.0, 6],
        [1.02, 8]
      ],
      0.12
    ],
    [
      [
        [1.02, 8],
        [1.12, 9.6],
        [1.2, 11.2],
        [1.2, 12.6],
        [1.12, 13.4]
      ],
      0.09
    ],
    [
      [
        [1.12, 13.4],
        [0.98, 13.9],
        [0.98, 14.58],
        [0.98, 14.62],
        [0.98, 15.28],
        [0.98, 15.32],
        [0.98, 16.6],
        [1.12, 17.0]
      ],
      0.07
    ],
    [
      [
        [1.12, 17.0],
        [1.18, 17.3],
        [1.18, 18.6],
        [1.14, 19.4],
        [0.96, 20.4],
        [0.66, 21.3],
        [0.26, 22.0],
        [0, 22.15]
      ],
      0.05
    ]
  ].slice(0, pater) as [V2[], number][])
    rot(g, P, pruh, { seg: 20, e: on ? e : 0 });
  // nedostavěný stupeň je nahoře otevřený
  if (pater < 4)
    rot(
      g,
      [
        [pater === 1 ? 1.02 : 1.12, vrch - 0.02],
        [0.8, vrch - 0.3],
        [0, vrch - 0.36]
      ],
      '#26221e',
      { seg: 20 }
    );
  for (const y of [4, 6, 8, 11.2, 13.4, 17.0, 18.6]) {
    if (y > vrch) break;
    const q = y == 11.2 ? 1.2 : y == 13.4 ? 1.12 : y >= 17 ? (y == 17 ? 1.12 : 1.18) : 1.0;
    rot(
      g,
      [
        [q, y - 0.05],
        [q + 0.045, y],
        [q, y + 0.05]
      ],
      dk('#8a8476', 0.8),
      { seg: 20 }
    );
  }
  if (pater > 3)
    pipe(
      g,
      [
        [0, 21.9, 0],
        [0, 23.1, 0]
      ],
      [0.09, 0.03],
      TM,
      { seg: 5 }
    );
  // výškový nápis
  (pater > 1 ? 'МИР' : '').split('').forEach((ch, i) => {
    const y0 = 12.35 - i * 1.22;
    napis(g, ch, 0.95, worn('#b03524', 0.2, { s, f: 2 }), {
      t: 0.2,
      n: 4,
      f: (x, y) => {
        const Y = y0 + y,
          q = (Y < 8 ? 1.02 : lp(1.02, 1.2, sst(8, 11.2, Y)) - 0.1 * sst(12.6, 13.4, Y)) + 0.035,
          a = PI / 2 - 0.62 - (x * 0.88) / q;
        return [Math.cos(a) * q, Y, Math.sin(a) * q];
      }
    });
  });
  for (let i = 0; i < Math.min(4, dily - 1); i++) {
    const a = (i * PI) / 2 + PI / 4,
      ca = Math.cos(a),
      sa = Math.sin(a);
    g.push().t(ca * 1.42, 0, sa * 1.42);
    // osa bloku se nahoře přiklání ke střednímu stupni
    const P: [number, number, number][] = [
      [0.62, 2.0, 0],
      [0.8, 2.3, 0],
      [0.8, 3.6, 0],
      [0.72, 5.0, 0.08],
      [0.58, 6.8, 0.2],
      [0.42, 8.6, 0.33],
      [0.24, 10.2, 0.44],
      [0.06, 11.4, 0.5]
    ];
    patch(
      g,
      14,
      P.length - 1,
      (u, v) => {
        const [q, y, k] = P[Math.round(v * (P.length - 1))],
          b = -u * TAU;
        return [Math.cos(b) * q - ca * k, y, Math.sin(b) * q - sa * k];
      },
      p => (p[1] < 2.35 ? OR(p) : mx(SE([p[0] + i * 4, p[1], p[2]]), BI([p[0] + i * 4, p[1], p[2]]), sst(4.4, 5.4, p[1]))),
      { wrap: true, e: on ? 0.1 : 0, hole: i == 0 ? (u, k) => k == 2 && (u == 1 || u == 2 || u == 3) : undefined }
    );
    if (i == 0)
      patch(
        g,
        10,
        2,
        (u, v) => {
          const b = -u * TAU;
          return [Math.cos(b) * 0.62, 2.4 + v * 2.4, Math.sin(b) * 0.62];
        },
        '#1c1714',
        { wrap: true }
      );
    rot(
      g,
      [
        [0.62, 2.02],
        [0, 2.1]
      ],
      '#201b18',
      { seg: 10, flip: true }
    );
    // trysky
    for (let k = 0; k < 4; k++) {
      const b = (k * PI) / 2 + a,
        x = Math.cos(b) * 0.34,
        z = Math.sin(b) * 0.34;
      g.push().t(x, 1.32, z);
      rot(
        g,
        [
          [0.27, 0],
          [0.24, 0.16],
          [0.15, 0.48],
          [0.1, 0.72]
        ],
        worn('#a8643c', 0.4, { s: s + k, f: 3 }),
        { seg: 8 }
      );
      g.pop();
    }
    // křidélko
    nos(g, [ca * 0.78, 2.4, sa * 0.78], [ca * 1.05, 2.1, sa * 1.05], 0.08, 0.7, OR);
    g.pop();
  }
  for (let k = 0; k < 4; k++) {
    const b = (k * PI) / 2;
    (g.push().t(Math.cos(b) * 0.42, 1.5, Math.sin(b) * 0.42),
      rot(
        g,
        [
          [0.3, 0],
          [0.26, 0.18],
          [0.15, 0.55],
          [0.1, 1.0]
        ],
        worn('#a8643c', 0.4, { s: s + k, f: 3 }),
        { seg: 8 }
      ),
      g.pop());
  }
  // námraza a rampouchy na střední části
  if (pater > 1) rampouchy(g, r, [Math.cos(1.5) * 1.2, 11.2, Math.sin(1.5) * 1.2], [Math.cos(0.1) * 1.2, 11.2, Math.sin(0.1) * 1.2], 12, 0.9);
}
/** Kabina lanovky: červená nebo žlutá, okna svítí, jen když v ní někdo je. */
function kabinaLanovky(g: GB, CE: CF, KR: CF, sviti: boolean) {
  const TM = '#35322e';
  const [kc, ke] = zar('#ffb45c', 0.62);
  rb(g, 1.9, 0.85, 1.35, 0.4, CE, { t: 0.05, n: 3 });
  (g.push().t(0, 0.82, 0), rb(g, 1.92, 0.1, 1.37, 0.4, KR, { t: 0.02, n: 3 }), g.pop());
  (g.push().t(0, 0.92, 0),
    rb(g, 1.78, 0.72, 1.23, 0.36, p => (sviti ? dk(kc, lp(0.55, 1.1, p[1] / 0.72)) : dk('#26363b', lp(0.6, 1.4, p[1] / 0.72))), {
      n: 3,
      e: sviti ? ke : -0.9,
      ao: 0
    }),
    g.pop());
  for (const [x, z] of [
    [-0.88, 0.35],
    [-0.6, 0.62],
    [0, 0.63],
    [0.6, 0.62],
    [0.89, 0.35],
    [0.9, -0.3],
    [0.6, -0.62],
    [0, -0.63],
    [-0.6, -0.62],
    [-0.9, -0.3]
  ])
    nos(g, [x, 0.9, z], [x, 1.66, z], 0.07, 0.07, KR, { cap: false });
  (g.push().t(0, 1.62, 0), rb(g, 1.94, 0.32, 1.38, 0.4, CE, { t: 0.26, n: 3, m: 3 }), g.pop());
  for (const q of [-0.45, 0.45]) nos(g, [-0.7, -0.1, q], [0.7, -0.1, q], 0.06, 0.12, TM);
}
export const DOMINANTY: Record<Dominanta, Kresli> = {
  tezni_vez(g, r, o) {
    const s = r.f(0, 40),
      ocel = worn('#6a6f6a', 0.52, { s, f: 1.5, low: 5 }),
      tmav = worn('#4b4a46', 0.5, { s: s + 3, f: 1.6 }),
      on = !!o.on,
      X0 = -1.85;
    // nadšachetní budova z vlnitého plechu, věž z ní vyrůstá
    const PL = worn('#6f7a78', 0.34, { s: s + 7, f: 0.9, low: 1.6 }),
      H = 3.3;
    kv(g, -1.85, 0, 0, 4.3, 0.22, 7.7, zatek(CONC, { s }), { b: 0.04 });
    for (const [S, w] of [
      [0, 4],
      [1, 7.4],
      [2, 4],
      [3, 7.4]
    ])
      (g.push().t(X0, 0.2, 0),
        strana(g, 4, 7.4, S, g => {
          if (S == 0) {
            // vjezd s kolejí
            for (const [x, ww] of [
              [-1.5, 1],
              [1.5, 1]
            ])
              g.at(x, 0, 0, g => vlnity(g, ww, H, PL, { s: S }));
            g.at(0, 2.35, 0, g => vlnity(g, 2, H - 2.35, PL, { s: S, nv: 1 }));
            q4(
              g,
              [-1, 0, -1.3],
              [1, 0, -1.3],
              [1, 2.35, -1.3],
              [-1, 2.35, -1.3],
              ...((on ? [dk('#ff9a3c', 0.1), dk('#ff9a3c', 0.1), dk('#ffb35a', 0.26)] : ['#0c0b0a', '#0c0b0a', '#15110d']) as [Cl, Cl, Cl]),
              undefined,
              on ? 1.5 : 0
            );
            for (const x of [-1, 1]) nos(g, [x, 0, 0.03], [x, 2.35, 0.03], 0.14, 0.12, tmav, { n: 2 });
            nos(g, [-1.1, 2.4, 0.03], [1.1, 2.4, 0.03], 0.12, 0.16, tmav, { n: 2 });
            for (const x of [-1, 1]) q4(g, [x, 0, 0], [x, 0, -1.3], [x, 2.35, -1.3], [x, 2.35, 0], '#2a221b', '#120e0b', '#120e0b', '#2a221b');
            // plechové křídlo vrat odsunuté po kolejnici
            nos(g, [-1, 2.52, 0.1], [2, 2.52, 0.1], 0.05, 0.08, '#2a2623');
            g.push().t(1.5, 0.06, 0.12).rz(-0.05);
            pn(g, [-0.46, 0, 0], [0.46, 0, 0], [0.46, 2.2, 0], [-0.46, 2.2, 0], 3, 4, worn('#5a4a34', 0.45, { s, low: 0.8 }), { both: true });
            g.pop();
          } else vlnity(g, w, H, PL, { s: S, dira: S == 1 ? i => i == 5 : undefined });
          if (S == 1) q4(g, [-3.7, 0, -0.5], [3.7, 0, -0.5], [3.7, H, -0.5], [-3.7, H, -0.5], '#14110e');
        }),
        g.pop());
    // pultová střecha budovy
    const SR = worn('#54524d', 0.45, { s: s + 2, f: 1.1 });
    g.push().t(X0, 0.2 + H, 0);
    pn(g, [-2.15, 0.12, 3.85], [2.15, 0.5, 3.85], [2.15, 0.5, -3.85], [-2.15, 0.12, -3.85], 9, 12, SR, {
      hole: (i, k) => i > 2 && i < 6 && k > 3 && k < 8,
      j: 0.09
    });
    nos(g, [-2.15, 0.04, 3.85], [2.15, 0.42, 3.85], 0.08, 0.2, tmav, { n: 3 });
    nos(g, [2.15, 0.42, 3.85], [2.15, 0.42, -3.85], 0.08, 0.2, tmav, { n: 5 });
    for (const z of [3.7, -3.7]) t3(g, [-2, 0, z], [2, 0, z], [2, 0.42, z], PL([0, 2, z]), PL([1, 2, z]), PL([1, 3, z]));
    q4(g, [2, 0, 3.7], [2, 0, -3.7], [2, 0.42, -3.7], [2, 0.42, 3.7], PL([2, 2, 1]), PL([2, 2, -1]), PL([2, 3, 0]), PL([2, 3, 0]));
    g.pop();
    // příhradová věž
    const yT = 16,
      A = mezi(roh(X0 - 1.35, X0 + 1.35, -1.35, 1.35, 0.2), roh(X0 - 0.98, X0 + 0.98, -0.98, 0.98, yT)),
      B = (t: number) => A(lp(3.4 / yT, 1, t));
    mriz(g, B, 7, 0.24, 0.15, ocel, { chybi: (i, k) => (i == 0 && k == 2) || (i == 1 && k == 4) });
    // těžní klec a vodicí trubka uvnitř
    g.at(X0, 9.3, 0, g => {
      bb(g, 1.05, 2, 0.95, worn('#7a4a2c', 0.5, { s }), { b: 0.03 });
      for (const y of [0.5, 1.2]) kv(g, 0, y, 0, 1.12, 0.07, 1.02, '#2a2623');
    });
    lano(g, [X0, 11.3, 0.25], [X0 + 0.1, 17.8, 0.75], 0, 0.03, '#15130f', 1);
    lano(g, [X0, 11.3, -0.25], [X0 + 0.1, 17.8, -0.75], 0, 0.03, '#15130f', 1);
    pipe(
      g,
      [
        [X0 - 0.75, 3.4, 0.7],
        [X0 - 0.72, 15.6, 0.62]
      ],
      0.13,
      worn('#6b5a48', 0.5, { s: s + 9 }),
      { seg: 6 }
    );
    zebrik(g, [X0 + 1.42, 3.7, 0.35], [X0 + 1.1, 16, 0.3], 0.42, 24, tmav, [0, 0, 1], 0.045);
    // šikmé vzpěry ke strojovně
    const VA = (z: number): [V3, V3] => [
      [X0 + 0.7, yT + 0.35, z * 1.02],
      [3.62, 0.15, z * 2.25]
    ];
    for (const z of [1, -1]) {
      const [a, b] = VA(z);
      nos(g, a, b, 0.3, 0.42, ocel, { n: 9 });
      kv(g, 3.62, 0, z * 2.25, 0.72, 0.5, 0.9, zatek(CONC, { s, low: 0.6 }), { b: 0.05 });
    }
    {
      const [a, b] = VA(1),
        [c, d] = VA(-1),
        P = (q: V3, w: V3, t: number): V3 => [lp(q[0], w[0], t), lp(q[1], w[1], t), lp(q[2], w[2], t)],
        T = [0.02, 0.16, 0.3, 0.44, 0.58, 0.7];
      T.forEach((t, i) => {
        nos(g, P(a, b, t), P(c, d, t), 0.13, 0.2, ocel, { cap: false, n: 2 });
        const u = T[i + 1];
        if (u === undefined) return;
        nos(g, P(a, b, t), P(c, d, u), 0.09, 0.13, ocel, { cap: false });
        if (i != 2) nos(g, P(c, d, t), P(a, b, u), 0.09, 0.13, ocel, { cap: false });
      });
    }
    // plošina kladek a zábradlí
    g.at(X0 + 0.25, yT, 0, g => {
      bb(g, 3.2, 0.2, 3.1, tmav, { b: 0.03, top: worn('#5a4a3a', 0.4, { s, f: 1.4 }) });
      zabradli(
        g,
        [
          [-1.55, 0.2, 1.5],
          [1.55, 0.2, 1.5],
          [1.55, 0.2, -1.5],
          [-1.55, 0.2, -1.5],
          [-1.55, 0.2, 1.5]
        ],
        0.85,
        ocel,
        { r, chybi: 0.2, tl: 0.05 }
      );
      for (const z of [-1.18, -0.36, 0.36, 1.18]) {
        for (const x of [-0.85, 1.05]) nos(g, [x, 0.2, z], [0.1, 1.95, z], 0.13, 0.15, ocel, { cap: false });
      }
      // kladky
      for (const z of [0.77, -0.77])
        (g.push().t(0.1, 1.95, z).rz(r.f(0, 1)),
          kolo(g, 1.86, 0.15, worn('#b5562f', 0.24, { s: s + z, f: 1.4 }), { lou: 8, seg: 24, dvojite: true, naboj: 0.3, ch: z < 0 ? 3 : undefined }),
          g.pop());
      nos(g, [0.1, 1.95, -1.4], [0.1, 1.95, 1.4], 0.14, 0.14, '#2a2623');
      // koza nad kladkami s hvězdou
      for (const z of [-1.35, 1.35]) {
        nos(g, [-1.4, 0.2, z], [0.1, 4.35, z * 0.25], 0.11, 0.11, ocel, { cap: false, n: 2 });
        nos(g, [1.5, 0.2, z], [0.1, 4.35, z * 0.25], 0.11, 0.11, ocel, { cap: false, n: 2 });
      }
      nos(g, [0.1, 4.35, -0.5], [0.1, 4.35, 0.5], 0.16, 0.18, ocel);
      const [cz, ez] = zar('#ff1408', 0.62, 0.4);
      for (const a of [0, PI / 2]) {
        g.push().t(0.1, 5.02, 0).ry(a);
        for (const f of [0, PI]) {
          g.push().ry(f).t(0, 0, 0.09);
          for (let i = 0; i < 10; i++) {
            const Q = (k: number): V3 => {
              const w = PI / 2 + (k * PI) / 5,
                q = k % 2 ? 0.34 : 0.8;
              return [Math.cos(w) * q, Math.sin(w) * q, -0.09];
            };
            t3(g, [0, 0, 0.07], Q(i), Q(i + 1), on ? cz : '#6e2219', on ? cz : '#7d2a1e', on ? cz : '#7d2a1e', on ? ez : 0, 0.1);
          }
          g.pop();
          if (a) break;
        }
        g.pop();
        break;
      }
    });
    // lana z kladek do strojovny
    for (const z of [0.77, -0.77]) {
      lano(g, [X0 + 1.35, yT + 3.15, z], [2.05, 4.45, z * 0.6], 0.12, 0.035, '#15130f', 4);
      lano(g, [X0 + 1.72, yT + 1.25, z], [1.6, 4.35, z * 0.6], 0.12, 0.035, '#15130f', 4);
    }
    // strojovna z cihel
    const CI = (p: V3): C3 => {
        const q = nz2(p[0] * 0.9 + s, p[1] * 0.9, p[2] * 0.9);
        return mx(
          dk(mx('#7a4431', '#9a6240', q), lp(0.7, 1.08, sst(0, 1.6, p[1]))),
          '#2c211b',
          0.5 * sst(0.62, 0.85, nz2(p[0] * 1.7, p[1] * 0.4 + s, p[2] * 1.7))
        );
      },
      hx0 = 2.36,
      sw = 2.95,
      sd = 3.5,
      sh = 3.5;
    g.push().t(hx0, 0, 0);
    kv(g, 0, 0, 0, sw + 0.12, 0.34, sd + 0.12, zatek('#6f6a60', { s }), { b: 0.04 });
    const ok: Record<number, number[]> = { 0: [-0.72, 0.72], 1: [-1.05, 0, 1.05], 2: [0], 3: [] };
    krabice(g, sw, sd, 0.3, sh, CI, {
      krok: 0.6,
      cx: [0, 1, 2, 3].map(S => ok[S].flatMap(x => [x - 0.38, x + 0.38])),
      cy: [1.05, 2.55],
      dira: (S, x, y) => y > 1.05 && y < 2.55 && ok[S].some(q => Math.abs(x - q) < 0.38)
    });
    for (const S of [0, 1, 2])
      strana(g, sw, sd, S, g => {
        ok[S].forEach((x, i) =>
          g.at(x, 1.05, 0, g => {
            okno(g, r, 0.76, 1.5, {
              sv: on && !(S == 1 && i == 1),
              nx: 2,
              ny: 4,
              t: 0.045,
              ram: '#5d6a62',
              rozbite: S == 1 && i == 1,
              parapet: '#8a8272'
            });
            nos(g, [-0.5, 1.6, 0.03], [0.5, 1.6, 0.03], 0.1, 0.2, '#8d6a50');
          })
        );
        cihly(g, r, 26, -(S % 2 ? sd : sw) / 2, (S % 2 ? sd : sw) / 2, 0.4, sh, CIHLA, {
          ok: (x, y) => !(y > 0.9 && y < 2.8 && ok[S].some(q => Math.abs(x - q) < 0.62))
        });
      });
    for (const [x, z] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ])
      kv(g, (x * sw) / 2, 0.3, (z * sd) / 2, 0.3, sh - 0.3, 0.3, CI, { b: 0.03 });
    kv(g, 0, sh, 0, sw + 0.3, 0.2, sd + 0.3, CI, { b: 0.04 });
    g.push()
      .t(0, sh + 0.2, 0)
      .ry(PI / 2);
    sedlo(g, sd + 0.7, sw + 0.7, 1.15, worn('#5c3a2c', 0.42, { s: s + 5, f: 1.2 }), { krok: 0.42, nv: 3, lem: '#3f3027' });
    for (const f of [0, PI])
      (g
        .push()
        .ry(PI / 2 + f)
        .t(0, -0.02, sd / 2 + 0.05),
        stit(g, sw, 1.0, CI, 3),
        g.pop());
    g.pop();
    // komínek a kladkostrojová věžička na lana
    kv(g, 0.75, sh + 0.5, -1.05, 0.42, 1.7, 0.42, CI, { b: 0.03 });
    kv(g, 0.75, sh + 2.2, -1.05, 0.54, 0.14, 0.54, '#4a3a30');
    kv(g, -0.5, sh + 0.55, 0, 0.85, 0.75, 1.7, worn('#5d5a54', 0.4, { s }), { b: 0.03 });
    q4(g, [-0.93, sh + 0.7, -0.6], [-0.93, sh + 0.7, 0.6], [-0.93, sh + 1.2, 0.6], [-0.93, sh + 1.2, -0.6], '#0d0c0b');
    g.pop();
    // kolej z budovy ven a hromádka uhlí
    g.push().t(X0, 0.02, 0);
    kolej(g, r, 2.4, 3.98, 0.8);
    g.pop();
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.75;
      g.push()
        .t(0.85 + Math.cos(a) * q * 0.55, 0, 3.05 + Math.sin(a) * q)
        .ry(r() * 6);
      const z = r.f(0.14, 0.34) * (1.15 - q * 0.6);
      chunk(g, z * 1.3, z * (1.7 - q), z, dk('#1f1f21', r.f(0.7, 1.4)), r);
      g.pop();
    }
    // lampa nad vraty
    nos(g, [X0, 3.2, 3.72], [X0, 3.45, 4.1], 0.05, 0.05, tmav);
    svitidlo(g, X0, 3.3, 4.1, 0.13, '#ffc070', on);
  },
  metro(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      KAM = zatek('#cdbf9f', { s, k: 0.5, low: 1.1, f: 1.1 }),
      ZUL = zatek('#6b655c', { s: s + 4, k: 0.35 }),
      W = 4.35,
      Z0 = -2.75,
      Z1 = 1.62,
      Y0 = 0.36,
      Y1 = 3.7,
      DV = '#5a4a3a',
      TEP = '#ffb45c';
    // podstavec a schody
    kv(g, 0, 0, -0.35, 9.96, Y0, 5.26, ZUL, { b: 0.03, top: zatek('#7d776c', { s, k: 0.4 }) });
    kv(g, 0, 0, 2.44, 9.2, 0.24, 0.42, ZUL, { b: 0.03 });
    kv(g, 0, 0, 2.8, 9.2, 0.12, 0.36, ZUL, { b: 0.03 });
    for (const x of [-4.75, 4.75]) kv(g, x, 0, 2.52, 0.42, 0.62, 0.92, ZUL, { b: 0.05 });
    // zdi: bok a záda z travertinu
    const mw = 2 * W,
      zc = (Z0 + Z1) / 2,
      dd = Z1 - Z0;
    g.push().t(0, 0, zc);
    const bok = [-1.05, 1.05];
    krabice(g, mw, dd, Y0, Y1, KAM, {
      strany: [1, 2, 3],
      krok: 0.62,
      cx: [[], [-1.55, -0.55, 0.55, 1.55], [], [-1.55, -0.55, 0.55, 1.55]],
      cy: [0.95, 3.1],
      dira: (S, x, y) => S != 2 && y > 0.95 && y < 3.1 && bok.some(q => Math.abs(x - q) < 0.5)
    });
    for (const S of [1, 3])
      strana(g, mw, dd, S, g => {
        bok.forEach((x, i) =>
          g.at(x, 0.95, 0, g =>
            okno(g, r, 1, 2.15, {
              sv: on && !(S == 1 && i == 1),
              nx: 2,
              ny: 4,
              hl: 0.24,
              ram: '#3d3a35',
              rozbite: S == 1 && i == 1,
              prkna: S == 1 && i == 1,
              osteni: '#8a7e66',
              c: TEP
            })
          )
        );
        for (const x of [-2.05, 0, 2.05]) kv(g, x, Y0, 0.07, 0.36, Y1 - Y0, 0.18, KAM, { b: 0.03 });
        for (let i = 0; i < 5; i++) spara(g, [-dd / 2, Y0 + 0.62 * (i + 0.9), 0.012], [dd / 2, Y0 + 0.62 * (i + 0.9), 0.012], 0.03, '#7a6f59');
        // prasklina
        if (S == 1)
          for (let k = 0, x = 0.35, y = Y1; k < 7; k++) {
            const X = x + r.f(-0.05, 0.26),
              Y = y - 0.42;
            spara(g, [x, y, 0.02], [X, Y, 0.02], 0.055 - k * 0.005, '#2c2620');
            x = X;
            y = Y;
          }
      });
    g.pop();
    // čelo: šest polosloupů, tři dvojité dveře, dvě výlohy
    g.push().t(0, 0, Z1);
    const P = [-4.15, -2.55, -0.88, 0.88, 2.55, 4.15];
    P.forEach((x, i) => {
      kv(g, x, Y0, 0.1, 0.6, 0.2, 0.6, ZUL, { b: 0.04 });
      g.at(x, Y0 + 0.18, 0.1, g =>
        rot(
          g,
          [
            [0.25, 0],
            [0.24, 1.4],
            [0.21, 2.9],
            [0.29, 3.0],
            [0.3, 3.16]
          ],
          KAM,
          { seg: 11 }
        )
      );
      if (i == 1)
        for (let k = 0; k < 6; k++)
          spara(g, [x + r.f(-0.08, 0.1), 0.7 + k * 0.3, 0.36], [x + r.f(-0.08, 0.1), 1.05 + k * 0.3, 0.36], 0.05, '#3a332a');
    });
    for (let i = 0; i < 5; i++) {
      const x = (P[i] + P[i + 1]) / 2,
        w = P[i + 1] - P[i] - 0.4,
        dv = i > 0 && i < 4,
        zab = i == 3;
      g.at(x, Y0, -0.02, g => {
        if (dv) {
          for (const q of [-1, 1]) {
            const otevr = i == 2 && q > 0;
            g.push().t((q * w) / 4, 0, 0);
            if (otevr)
              g.t(w / 4, 0, 0)
                .ry(-1.05)
                .t(-w / 4, 0, 0.0);
            okno(g, r, w / 2 - 0.02, 2.35, {
              sv: on && !zab,
              nx: 1,
              ny: 3,
              hl: 0.07,
              ram: DV,
              t: 0.12,
              parapet: null,
              c: TEP,
              rozbite: zab,
              prkna: zab
            });
            nos(g, [-q * (w / 4 - 0.18), 0.95, 0.05], [-q * (w / 4 - 0.18), 1.5, 0.05], 0.05, 0.05, '#d9b566', { e: -0.5 });
            g.pop();
            if (otevr) {
              const [c, e] = zar(TEP, 0.7);
              q4(g, [0, 0, -0.5], [w / 2, 0, -0.5], [w / 2, 2.35, -0.5], [0, 2.35, -0.5], dk(c, 0.5), dk(c, 0.4), c, c, on ? e : 0);
            }
          }
          nos(g, [-w / 2, 2.42, 0], [w / 2, 2.42, 0], 0.14, 0.14, DV);
          g.at(0, 2.5, 0, g => okno(g, r, w, 0.8, { sv: on, nx: 3, ny: 1, hl: 0.07, ram: DV, t: 0.07, parapet: null, c: TEP, jas: 0.8 }));
        } else
          g.at(0, 0.5, 0, g =>
            okno(g, r, w, 2.8, { sv: on && i == 0, nx: 2, ny: 4, hl: 0.12, ram: DV, t: 0.07, c: TEP, rozbite: i == 4, parapet: '#a59a80' })
          );
        if (!dv) kv(g, 0, 0, 0, w, 0.5, 0.1, KAM, { b: 0.01 });
      });
    }
    g.pop();
    // římsa a střecha, levý přední roh ulomený
    const RI = (pts: V2[], y: number, h: number, c: CF, top: CF) => {
        g.push()
          .t(0, y + h, 0)
          .rx(-PI / 2);
        ext(g, pts, h, top, c, { back: true });
        g.pop();
      },
      lom: V2[] = [
        [-5.1, 3.1],
        [-5.1, -1.35],
        [-4.5, -1.25],
        [-4.2, -1.85],
        [-3.5, -1.8],
        [-3.35, -2.5],
        [5.1, -2.5],
        [5.1, 3.1]
      ],
      RC = zatek('#b9ac90', { s: s + 9, k: 0.6 });
    RI(lom, Y1, 0.18, RC, RC);
    RI(
      lom.map(([x, y]) => [x * 1.025, y * 1.03] as V2),
      Y1 + 0.18,
      0.34,
      RC,
      zatek('#7b7568', { s: s + 2, k: 0.4 })
    );
    // atika po obvodu střechy a větráky
    for (const [a, b] of [
      [
        [-5.1, 3.0],
        [5.1, 3.0]
      ],
      [
        [5.12, 3.0],
        [5.12, -2.45]
      ],
      [
        [-5.12, -1.3],
        [-5.12, 3.0]
      ]
    ] as [V2, V2][])
      nos(g, [a[0], Y1 + 0.62, -a[1]], [b[0], Y1 + 0.62, -b[1]], 0.16, 0.22, RC, { n: 6 });
    for (const [x, z] of [
      [3.7, -1.9],
      [3.75, 0.2],
      [-3.9, -1.7]
    ]) {
      kv(g, x, Y1 + 0.52, z, 0.7, 0.42, 0.7, worn('#6f746c', 0.35, { s }), { b: 0.03 });
      kv(g, x, Y1 + 0.98, z, 0.86, 0.08, 0.86, '#4d4a44', { plain: true });
    }
    // armatura z ulomeného rohu a odpadlý kus dole na schodech
    for (const [x, z] of [
      [-4.95, 1.4],
      [-4.6, 1.35],
      [-4.25, 1.8],
      [-3.85, 1.95],
      [-3.5, 2.3]
    ])
      pipe(
        g,
        [
          [x, Y1 + 0.25, z - 0.25],
          [x - 0.12, Y1 + 0.2, z + 0.3],
          [x - 0.2 + r.f(-0.15, 0.15), Y1 + r.f(-0.4, 0.1), z + 0.75]
        ],
        0.028,
        '#7d4526',
        { seg: 3 }
      );
    g.push().t(-3.95, 0.16, 2.3).ry(0.4).rx(0.3);
    kv(g, 0, 0, 0, 1.25, 0.4, 0.72, RC, { b: 0.05 });
    g.pop();
    for (let i = 0; i < 8; i++) {
      g.push()
        .t(-4.4 + r.f(0, 1.9), 0.1, 2.35 + r.f(0, 0.5))
        .ry(r() * 6);
      chunk(g, 0.24, 0.16, 0.2, dk('#b9ac90', r.f(0.6, 1)), r);
      g.pop();
    }
    // buben s okénky a měděná kupole se žebry
    g.push().t(0.25, Y1 + 0.52, -0.85);
    rot(
      g,
      [
        [2.32, 0],
        [2.32, 0.16],
        [2.1, 0.18],
        [2.1, 0.66]
      ],
      KAM,
      { seg: 28 }
    );
    for (let i = 0; i < 18; i++) {
      g.push()
        .ry(((i + 0.5) / 18) * TAU)
        .t(0, 0.22, 2.12);
      const [c, e] = zar(TEP, 0.5),
        sv = on && i % 7 != 3;
      q4(
        g,
        [-0.22, 0, 0],
        [0.22, 0, 0],
        [0.22, 0.38, 0],
        [-0.22, 0.38, 0],
        sv ? dk(c, 0.7) : '#1c2529',
        undefined,
        sv ? c : '#3d4c52',
        undefined,
        sv ? e : -0.8,
        0.15
      );
      g.pop();
    }
    const KP: V2[] = [
        [2.36, 0.64],
        [2.36, 0.78],
        [2.12, 0.86],
        [1.86, 1.12],
        [1.5, 1.34],
        [1.05, 1.52],
        [0.5, 1.64],
        [0.24, 1.66],
        [0.24, 1.8],
        [0, 1.84]
      ],
      MED = (p: V3): C3 =>
        mx(mx('#5f8a76', '#33564a', nz2(p[0] * 1.3 + s, p[1] * 2, p[2] * 1.3)), '#7a4a2e', 0.6 * sst(0.6, 0.78, nz2(p[0] * 1.7, s, p[2] * 1.7)));
    rot(g, KP, MED, { seg: 28 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      pipe(
        g,
        KP.slice(2, 8).map(([q, y]) => [Math.cos(a) * (q + 0.01), y + 0.015, Math.sin(a) * (q + 0.01)] as V3),
        0.028,
        p => dk(MED(p), 0.62),
        { seg: 3 }
      );
    }
    g.pop();
    // velké М na hraně střechy
    const M: V2[] = [
        [-1.5, 0],
        [-0.82, 1.92],
        [-0.42, 1.92],
        [0, 1.0],
        [0.42, 1.92],
        [0.82, 1.92],
        [1.5, 0],
        [0.9, 0],
        [0.58, 0.96],
        [0.17, 0.1],
        [-0.17, 0.1],
        [-0.58, 0.96],
        [-0.9, 0]
      ],
      [mc, me] = zar('#ff1206', 0.74, 0.4);
    g.push().t(-0.15, Y1 + 0.55, 2.2);
    for (const x of [-1.05, 1.05]) nos(g, [x, 0.08, -0.2], [x * 0.8, 0.02, -1.1], 0.07, 0.07, '#3a352f');
    for (const x of [-0.6, 0.6]) nos(g, [x, 1.3, -0.25], [x, 0.0, -1.1], 0.06, 0.06, '#3a352f');
    ext(g, M, 0.36, on ? mc : '#7d2a20', '#4a1a14', { e: on ? me : 0 });
    M.forEach((a, i) => {
      const b = M[(i + 1) % M.length];
      nos(g, [a[0], a[1], 0.03], [b[0], b[1], 0.03], 0.075, 0.1, '#c9bda2', { up: [0, 0, 1], cap: false });
    });
    g.pop();
    g.push().t(1.55, Y1 + 0.03, 2.6);
    napis(g, 'МЕТРО', 0.36, '#4a3a26', { hl: 0.06, t: 0.08, gap: 3 });
    g.pop();
  },
  krater(g, r, o) {
    const s = r.f(0, 60),
      on = !!o.on,
      SE = 60,
      A = (u: number) => -u * TAU,
      Rr = (a: number) => 5.0 * (1 + (nz2(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5 + 5) - 0.5) * 0.34),
      Hh = (a: number) => lp(0.62, 1.0, sst(0.25, 0.75, nz2(Math.cos(a) * 2.2 + s + 8, Math.sin(a) * 2.2))),
      // profil: [podíl poloměru, výška 0..1, barva, hrbolatost]: venku sprašť, uvnitř vrstvy asfaltu, štěrku a jílu
      L: [number, number, Cl, number][] = [
        [1.36, -0.03, '#2b2620', 0.5],
        [1.29, 0.12, '#332b22', 0.45],
        [1.2, 0.3, '#3a3026', 0.4],
        [1.12, 0.62, '#42362a', 0.34],
        [1.05, 0.93, '#4a3c2c', 0.2],
        [1.0, 1, '#2a2927', 0.12],
        [0.985, 0.84, '#232322', 0.12],
        [0.965, 0.8, '#8f8468', 0.14],
        [0.945, 0.62, '#7d6f52', 0.14],
        [0.925, 0.58, '#8a4a28', 0.16],
        [0.89, 0.34, '#6b3820', 0.2],
        [0.86, 0.3, '#33251b', 0.22],
        [0.8, 0.06, '#120f0c', 0.1]
      ],
      n = L.length - 1;
    patch(
      g,
      SE,
      n,
      (u, v) => {
        const k = Math.round(v * n),
          a = A(u),
          [q, h, , hr] = L[k],
          j = (nz(Math.cos(a) * 6 + s, Math.sin(a) * 6, k * 0.9) - 0.5) * hr * 1.5,
          R = Math.min(Rr(a) * q + j, 6.95);
        return [
          Math.cos(a) * R,
          Math.max(k ? 0.03 : -0.03, h * Hh(a) + (k > 0 && k < 5 ? (nz(Math.cos(a) * 8, Math.sin(a) * 8 + s, k * 2.3) - 0.5) * 0.3 : 0)),
          Math.sin(a) * R
        ];
      },
      (p, u, v) => {
        const k = Math.round(v * n),
          a = Math.atan2(p[2], p[0]),
          ray = nz(a * 6 + s, 3) * (k < 5 ? 1 : 0.2);
        let c = dk(mx(L[k][2], '#12100d', 0.8 * sst(0.5, 0.75, ray)), lp(0.7, 1.35, nz(p[0] * 2.1 + s, p[2] * 2.1, k * 0.7)));
        if (on && k > 7) c = mx(c, '#1d7f68', [0.06, 0.12, 0.28, 0.42, 0.7][k - 8]);
        return c;
      },
      { wrap: true, flat: true, j: 0.07 }
    );
    // voda: ke středu svítí, u břehu tma a tenký kruh
    const WL = [0.86, 0.79, 0.7, 0.58, 0.43, 0.27, 0.12, 0],
      JAS = [0.02, 0.07, 0.2, 0.15, 0.32, 0.4, 0.56, 0.6];
    patch(
      g,
      34,
      7,
      (u, v) => {
        const k = Math.round(v * 7),
          a = A(u),
          R = Rr(a) * WL[k] * (1 + (k > 1 && k < 7 ? (nz(Math.cos(a) * 3, Math.sin(a) * 3, k * 3.1 + s) - 0.5) * 0.12 : 0));
        return [Math.cos(a) * R, 0.12, Math.sin(a) * R];
      },
      (p, u, v) => {
        const k = Math.round(v * 7),
          q = nz2(p[0] * 0.9 + s, p[2] * 0.9);
        return on ? dk(mx('#0c6a58', '#4dffc4', sst(0.1, 0.65, JAS[k]) * (0.45 + 0.7 * q)), 0.3) : mx('#0c1413', '#22302e', q * JAS[k] * 1.5);
      },
      { wrap: true, e: on ? (u, v) => JAS[Math.round(v * 7)] / 0.3 : -0.95, j: 0.05 }
    );
    // napůl utopené auto: záď trčí z vody
    g.push().t(1.15, 0.02, -1.35).ry(0.62).rz(-0.2);
    const AU = worn('#8d6a3c', 0.42, { s, f: 2 });
    kv(g, 0, 0.1, 0, 2.6, 0.55, 1.5, AU, { b: 0.08 });
    g.push().t(-0.1, 0.65, 0);
    patch(
      g,
      4,
      1,
      (u, v) => {
        const a = -u * TAU + PI / 4,
          q = v ? 0.62 : 0.86;
        return [Math.cos(a) * q * 1.15, v * 0.5, Math.sin(a) * q];
      },
      '#141a1b',
      { wrap: true, flat: true, e: -0.8 }
    );
    kv(g, 0, 0.5, 0, 1.12, 0.07, 1.06, AU, { b: 0.03 });
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1]
    ])
      nos(g, [x * 0.7, 0, z * 0.6], [x * 0.5, 0.52, z * 0.44], 0.08, 0.07, AU);
    g.pop();
    for (const z of [-0.72, 0.72]) (g.push().t(-0.85, 0.16, z), g.ry(z > 0 ? 0 : PI), tyre(g, 0.29, 0.17, '#6b6a63', { seg: 10 }), g.pop());
    g.pop();
    // rozlámané desky silnice naklopené po celém okraji
    const nD = 17;
    for (let i = 0; i < nD; i++) {
      const a = ((i + r.f(-0.25, 0.25)) / nD) * TAU,
        asf = i % 3 != 0,
        R = Math.min(5.95, Rr(a) * r.f(1.02, 1.1)),
        w = r.f(1.2, 2.1),
        h = r.f(0.9, 1.35),
        sk = r.f(0.18, 0.6),
        BT = zatek('#a39d8e', { s: s + i, f: 2 });
      g.push()
        .t(Math.cos(a) * R, Hh(a) * r.f(0.72, 0.98) + 0.08, Math.sin(a) * R)
        .ry(-a - PI / 2 + r.f(-0.4, 0.4))
        .rx(-PI / 2 - sk);
      shard(g, r, w, h, asf ? 0.17 : 0.22, p => (asf ? mx('#232323', '#454440', nz(p[0] * 2.4 + s + i, p[1] * 2.4)) : BT(p)), '#4a4438', asf ? 0 : 3);
      if (asf && i % 2)
        g.at(0, 0, 0.012, g =>
          pn(g, [-0.42, -0.07, 0], [0.42, -0.07, 0], [0.42, 0.07, 0], [-0.42, 0.07, 0], 3, 1, p => dk('#b9b5a6', 0.6 + 0.5 * nz(p[0] * 9, i)), {
            hole: () => r.ch(0.2)
          })
        );
      g.pop();
    }
    // chuchvalce armatury nad okrajem
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU + r.f(-0.25, 0.25),
        R = Rr(a) * 0.96;
      for (let k = 0; k < 4; k++) {
        const b = a + r.f(-0.09, 0.09);
        pipe(
          g,
          crv(
            [
              [Math.cos(b) * R, 0.4, Math.sin(b) * R],
              [Math.cos(b) * R * 0.97, r.f(0.85, 1.02), Math.sin(b) * R * 0.97],
              [Math.cos(b) * R * r.f(0.8, 0.9), r.f(0.95, 1.22), Math.sin(b) * R * r.f(0.8, 0.9)]
            ],
            4
          ),
          0.03,
          (p: V3) => mx('#a35a30', '#4f2c1a', nz(p[0] * 5, p[1] * 5)),
          { seg: 4 }
        );
      }
    }
    // přeražené potrubí ve stěně, teče z něj svítící voda
    const pa = -PI * 0.78,
      pr = Rr(pa) * 0.95;
    g.push()
      .t(Math.cos(pa) * pr, 0.52, Math.sin(pa) * pr)
      .ry(-pa - PI / 2)
      .rx(PI / 2 + 0.12);
    rot(
      g,
      [
        [0.46, -1.2],
        [0.46, 0.75],
        [0.36, 0.75],
        [0.36, -0.6]
      ],
      p => (Math.hypot(p[0], p[2]) < 0.4 ? C('#0f0d0b') : zatek('#b0a998', { s, f: 2 })(p)),
      { seg: 13 }
    );
    g.pop();
    debris(g, r, 26, 6.0, 6.0, 0.26, ['#a39d8e', '#2b2b2a', '#6b5a44', '#7d4632'], 0.1);
  },
  silo(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BET = zatek('#b3ab97', { s, k: 0.62, low: 2.2, f: 0.9 }),
      BE2 = zatek('#8f897a', { s: s + 6, k: 0.55, low: 2 }),
      R = 1.22,
      H = 13.4,
      XS = [-1.65, 0.81, 3.27, 5.73],
      ZF = 1.32;
    kv(g, 2.05, 0, 0.0, 9.9, 0.3, 5.6, zatek(CONC, { s, low: 0.5 }), { b: 0.05 });
    // osm válců; poslední vpředu proražený
    const dira = (x: number, y: number, a: number) => Math.hypot((a - 0.35) * R * 0.95, y - 2.0) < 0.95 + 0.4 * nz(a * 6 + s, y * 2.5);
    for (const [j, z] of [-ZF, ZF].entries())
      XS.forEach((x, i) => {
        g.push().t(x, 0.28, z);
        const bad = j == 1 && i == 3,
          prof: V2[] = Array.from({ length: 15 }, (_, k) => [R, (k / 14) * H] as V2),
          seg = 20;
        rot(
          g,
          prof,
          p => {
            const y = p[1],
              sp = Math.abs(((y * 14) / H / 2) % 1) < 0.08 ? 0.86 : 1;
            return dk(BET([p[0] + x, y, p[2] + z]), sp * lp(0.86, 1.05, sst(0, 9, y)));
          },
          {
            seg,
            j: 0.02,
            hole: bad
              ? (iu, k) => {
                  const th = (((PI / 2 + ((iu + 0.5) / seg) * TAU + PI) % TAU) - PI) as number; // úhel od +Z k +X
                  return dira(x, ((k + 0.5) / 14) * H, th);
                }
              : undefined
          }
        );
        if (bad)
          rot(
            g,
            [
              [R - 0.14, 0.4],
              [R - 0.14, 8]
            ],
            '#1a1613',
            { seg: 14, flip: true }
          );
        // žebra z ocelových pásků a střecha
        for (const y of [2.6, 5.4, 11.9])
          rot(
            g,
            [
              [R + 0.015, y],
              [R + 0.035, y + 0.05],
              [R + 0.015, y + 0.1]
            ],
            worn('#6a5a4a', 0.6, { s: s + i }),
            { seg }
          );
        rot(
          g,
          [
            [R + 0.1, H],
            [R + 0.1, H + 0.16],
            [0, H + 0.42]
          ],
          BE2,
          { seg }
        );
        g.pop();
      });
    // ХЛЕБ po písmenu na válec
    const RED = (p: V3): C3 => {
      const q = sst(0.5, 0.72, nz2(p[0] * 1.9 + s, p[1] * 1.9, p[2] * 1.9));
      return on ? dk('#ff2210', 0.42 * lp(1, 0.35, q)) : mx('#8f3323', BET(p), 0.75 * q);
    };
    'ХЛЕБ'.split('').forEach((ch, i) => {
      g.push().t(XS[i], 8.5, ZF);
      napis(g, ch, 2.9, RED, {
        t: 0.44,
        n: 7,
        e: on ? [0.95, 0.3, 0.95, 0.85][i] : 0,
        f: (x, y) => {
          const a = (x * 0.82) / R + 0.26;
          return [Math.sin(a) * (R + 0.045), y, Math.cos(a) * (R + 0.045)];
        }
      });
      g.pop();
    });
    // galerie nahoře a můstek k věži
    const PL = worn('#6d7668', 0.42, { s: s + 3, f: 1 });
    g.push().t(1.6, H + 0.6, 0);
    const gw = 11.0,
      gd = 2.5,
      gh = 1.95;
    kv(g, 0, -0.18, 0, gw, 0.2, gd + 0.2, worn('#4d4a45', 0.4, { s }), { b: 0.03 });
    for (const S of [0, 1, 2, 3])
      strana(g, gw, gd, S, g => {
        const L = S % 2 ? gd : gw;
        vlnity(g, L, 0.75, PL, { s: S, nv: 1, tab: 1.2 });
        g.at(0, 1.45, 0, g => vlnity(g, L, 0.5, PL, { s: S + 4, nv: 1, tab: 1.2 }));
        const n = S % 2 ? 2 : 9;
        for (let i = 0; i < n; i++) {
          const x = -L / 2 + ((i + 0.5) / n) * L;
          g.at(x, 0.75, 0, g =>
            okno(g, r, L / n - 0.1, 0.7, {
              sv: on && S == 0 && (i == 1 || i == 2 || i == 6),
              nx: 3,
              ny: 1,
              hl: 0.05,
              t: 0.04,
              ram: '#4f554a',
              rozbite: r.ch(0.3),
              parapet: null
            })
          );
          kv(g, -L / 2 + (i / n) * L, 0.75, 0, 0.1, 0.7, 0.08, '#4f554a', { plain: true });
        }
      });
    g.push().t(0, gh, 0);
    sedlo(g, gw + 0.3, gd + 0.5, 0.55, worn('#5a544a', 0.5, { s: s + 8, f: 1 }), {
      krok: 0.6,
      nv: 2,
      lem: '#3f3a34',
      dira: (S, i, k) => S > 0 && i == 13 && k == 1
    });
    for (const f of [0, PI])
      (g
        .push()
        .ry(PI / 2 + f)
        .t(0, 0, gw / 2),
        stit(g, gd, 0.45, PL, 2),
        g.pop());
    g.pop();
    g.pop();
    // příhradová podpora můstku mezi věží a sily
    mriz(g, mezi(roh(-4.02, -3.0, -1.0, 1.0, 0.1), roh(-4.02, -3.0, -1.0, 1.0, H + 0.4)), 8, 0.13, 0.1, worn('#5e5a54', 0.55, { s, f: 1.5 }), {
      vzor: 'Z'
    });
    // pracovní věž
    const vx = -5.55,
      vw = 2.9,
      vd = 5.6,
      vh = 17.2,
      okV = (S: number): number[] => (S % 2 ? [-1.75, 0, 1.75] : [0]),
      rady = [2.2, 5.0, 7.8, 10.6, 13.4];
    g.push().t(vx, 0, 0);
    kv(g, 0, 0, 0, vw + 0.02, 0.5, vd + 0.2, zatek('#6b665b', { s }), { b: 0.04 });
    krabice(g, vw, vd, 0.4, vh, BE2, {
      krok: 1.0,
      cx: [0, 1, 2, 3].map(S => okV(S).flatMap(x => [x - 0.5, x + 0.5])),
      cy: rady.flatMap(y => [y, y + 1.5]),
      dira: (S, x, y) => S < 2 && okV(S).some(q => Math.abs(x - q) < 0.5) && rady.some(q => y > q && y < q + 1.5)
    });
    for (const S of [0, 1])
      strana(g, vw, vd, S, g => {
        for (const y of rady)
          for (const x of okV(S)) {
            const q = r();
            g.at(x, y, 0, g => okno(g, r, 1, 1.5, { sv: on && q < 0.3, nx: 2, ny: 3, t: 0.05, ram: '#6a665a', rozbite: q > 0.6, hl: 0.2 }));
          }
        const L = S % 2 ? vd : vw;
        for (const x of [-L / 2 + 0.16, L / 2 - 0.16]) kv(g, x, 0.4, 0.05, 0.32, vh - 0.4, 0.14, BET, { b: 0.03 });
      });
    kv(g, 0, vh, 0, vw + 0.5, 0.3, vd + 0.5, BET, { b: 0.05, top: zatek('#5d584e', { s }) });
    kv(g, 0.1, vh + 0.3, -0.9, 1.9, 1.7, 2.2, PL, { b: 0.04, top: worn('#4d4a45', 0.4, { s }) });
    zabradli(
      g,
      [
        [-1.55, vh + 0.3, 2.9],
        [1.55, vh + 0.3, 2.9],
        [1.55, vh + 0.3, -2.9]
      ],
      0.8,
      '#5a4a3c',
      { r, chybi: 0.3, krok: 1.4, tl: 0.05 }
    );
    lano(g, [0.4, vh + 2, -0.6], [0.4, vh + 2.85, -0.6], 0, 0.05, '#3a352f', 1, 4);
    svitidlo(g, 0.4, vh + 2.9, -0.6, 0.16, '#ff3a24', on, 1.4);
    g.pop();
    // výsypka vpředu: násypka na ocelové konstrukci, z hubice sype obilí
    const VY = worn('#7a6a4c', 0.45, { s: s + 5, f: 1.6 });
    g.push().t(2.04, 0, 2.78);
    for (const x of [-0.95, 0.95]) nos(g, [x, 0, 0.55], [x, 5.4, 0.55], 0.13, 0.13, OCEL, { n: 3 });
    for (const y of [2.9, 5.35]) nos(g, [-0.95, y, 0.55], [0.95, y, 0.55], 0.1, 0.12, OCEL);
    nos(g, [-0.95, 2.95, 0.55], [0.95, 5.3, 0.55], 0.08, 0.08, OCEL, { cap: false });
    g.push().t(0, 3.0, 0.02);
    patch(
      g,
      4,
      3,
      (u, v) => {
        const a = -u * TAU + PI / 4,
          q = [0.22, 0.24, 1.1, 1.16][Math.round(v * 3)],
          y = [0, 0.5, 1.7, 2.3][Math.round(v * 3)];
        return [Math.cos(a) * q, y, Math.sin(a) * q * 0.62];
      },
      VY,
      { wrap: true, flat: true, both: true }
    );
    g.pop();
    pipe(
      g,
      [
        [0, 3.05, 0.02],
        [0.05, 2.5, 0.12],
        [0.12, 1.85, 0.2]
      ],
      [0.17, 0.16, 0.13],
      worn('#4d4a45', 0.4, { s }),
      { seg: 8 }
    );
    g.pop();
    // rozsypané obilí: pod hubicí a z proraženého sila
    const OB = (p: V3): C3 => dk(mx('#b98a34', '#d8ae55', nz2(p[0] * 2.4 + s, p[1] * 2.4, p[2] * 2.4)), lp(0.7, 1.1, sst(0, 0.7, p[1])));
    g.at(2.1, 0.0, 2.9, g => mound(g, 0.95, 0.48, 0.62, OB, { s, seg: 14, n: 4, amp: 0.2 }));
    patch(
      g,
      20,
      6,
      (u, v) => {
        // kužel obilí opřený o válec, vrchol v proražené díře
        const a = -u * TAU,
          q = 1 - v,
          k = 1 + (nz(Math.cos(a) * 2 + s, Math.sin(a) * 2) - 0.5) * 0.3,
          c = Math.cos(a);
        return [
          Math.min(6.98, 6.05 + c * q * k * (c > 0 ? 0.95 : 2.1)),
          1.75 * v ** 0.9 + 0.06 * nz(c * 5, v * 5, s),
          Math.min(3.48, 2.3 + Math.sin(a) * q * k * 1.2)
        ];
      },
      OB,
      { wrap: true, j: 0.04 }
    );
    for (let i = 0; i < 7; i++) {
      const a = r.f(0, TAU);
      pipe(
        g,
        [
          [5.73 + 0.42 + Math.cos(a) * 0.85, 2.3 + Math.sin(a) * 1.05, ZF + 1.12],
          [5.73 + 0.42 + Math.cos(a) * 0.5, 2.25 + Math.sin(a) * 0.62, ZF + 1.45 + r.f(-0.1, 0.1)]
        ],
        0.024,
        '#6b3a20',
        { seg: 3 }
      );
    }
    // lampa na výsypce a žebřík na válci
    zebrik(g, [6.98 - 0.02, 0.6, 1.32], [6.98 - 0.02, H + 0.2, 1.32], 0.42, 22, worn('#5e5a54', 0.6, { s }), [0, 0, 1], 0.045);
    nos(g, [2.04, 5.4, 3.33], [2.04, 5.1, 3.42], 0.05, 0.05, OCEL);
    svitidlo(g, 2.04, 5.0, 3.42, 0.13, '#ffc070', on);
  },
  vysoka_pec(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      PL = worn('#75655a', 0.5, { s, f: 0.9, rust: '#8f4526' }),
      KA = worn('#98978f', 0.42, { s: s + 4, f: 0.8, low: 3 }),
      TR = worn('#87796c', 0.44, { s: s + 8, f: 1.1 }),
      OC = worn('#5d5a55', 0.5, { s: s + 2, f: 1.5 }),
      BET = zatek('#7d776b', { s, low: 0.8 }),
      FX = -0.35,
      FZ = -1.2;
    // podlaha huti
    kv(g, 0, 0, 0, 9.9, 0.22, 9.9, BET, { b: 0.05, top: zatek('#4a443c', { s, k: 0.6, f: 1.4 }) });
    // ——— pec ———
    g.push().t(FX, 0.2, FZ);
    rot(
      g,
      [
        [2.75, 0],
        [2.75, 1.1],
        [2.5, 1.2]
      ],
      BET,
      { seg: 20 }
    );
    const PEC: V2[] = [
      [2.0, 1.1],
      [2.02, 2.0],
      [2.05, 2.9],
      [2.42, 4.4],
      [2.46, 5.4],
      [2.3, 7.0],
      [2.08, 8.8],
      [1.85, 10.6],
      [1.6, 12.4],
      [1.5, 13.4],
      [1.5, 14.3]
    ];
    rot(g, PEC, p => mx(PL(p), '#1f1814', 0.5 * sst(3.0, 1.2, p[1])), { seg: 22, j: 0.05 });
    for (const [q, y] of [
      [2.46, 4.9],
      [2.24, 7.6],
      [2.0, 9.6],
      [1.72, 11.6],
      [1.55, 13.3]
    ] as V2[])
      rot(
        g,
        [
          [q, y],
          [q + 0.09, y + 0.05],
          [q + 0.09, y + 0.2],
          [q, y + 0.25]
        ],
        OC,
        { seg: 22 }
      );
    // okružní větrovod s výfučnami
    const kr = (R: number, y: number, n = 24) =>
      Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU) * R, y, Math.sin((i / n) * TAU) * R] as V3);
    pipe(g, kr(3.0, 4.15), 0.36, TR, { seg: 8 });
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU,
        c = Math.cos(a),
        z = Math.sin(a);
      pipe(
        g,
        [
          [c * 2.95, 3.85, z * 2.95],
          [c * 2.7, 2.6, z * 2.7],
          [c * 2.0, 2.15, z * 2.0]
        ],
        [0.16, 0.14, 0.12],
        OC,
        { seg: 6 }
      );
      if (on) {
        g.push().t(c * 2.2, 2.32, z * 2.2);
        const [k, e] = zar('#ff8a24', 0.9);
        kv(g, 0, 0, 0, 0.13, 0.13, 0.13, k, { plain: true, e });
        g.pop();
      }
      if (i % 2) nos(g, [c * 3.35, 0.9, z * 3.35], [c * 3.35, 6.0, z * 3.35], 0.24, 0.24, OC, { n: 3 });
    }
    // ochozy se zábradlím
    for (const [y, R0, R1] of [
      [5.95, 2.4, 3.55],
      [9.7, 2.0, 2.9],
      [13.15, 1.55, 2.5]
    ]) {
      rot(
        g,
        [
          [R1, y - 0.1],
          [R1, y],
          [R0, y]
        ],
        worn('#5a4c40', 0.4, { s, f: 1.6 }),
        { seg: 20, flat: true }
      );
      rot(
        g,
        [
          [R1, y - 0.1],
          [R0, y - 0.1]
        ],
        '#171310',
        { seg: 20, flip: true }
      );
      for (const h of [0.45, 0.9]) pipe(g, kr(R1 - 0.05, y + h, 20), 0.028, OC, { seg: 3 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        nos(
          g,
          [Math.cos(a) * (R1 - 0.05), y, Math.sin(a) * (R1 - 0.05)],
          [Math.cos(a) * (R1 - 0.05), y + 0.9, Math.sin(a) * (R1 - 0.05)],
          0.05,
          0.05,
          OC,
          { cap: false }
        );
      }
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * TAU;
        nos(
          g,
          [Math.cos(a) * (R1 - 0.1), y - 0.1, Math.sin(a) * (R1 - 0.1)],
          [Math.cos(a) * (R0 - 0.1), y - 1.0, Math.sin(a) * (R0 - 0.1)],
          0.09,
          0.09,
          OC,
          { cap: false }
        );
      }
    }
    // hlava: násypka se zvony a plynové svody
    g.at(0, 14.2, 0, g => {
      kv(g, 0, 0, 0, 3.7, 0.16, 3.7, OC, { b: 0.03 });
      rot(
        g,
        [
          [1.35, 0.1],
          [1.2, 0.9],
          [0.65, 1.7],
          [0.65, 2.2],
          [1.0, 2.9],
          [1.05, 3.3]
        ],
        PL,
        { seg: 16 }
      );
      rot(
        g,
        [
          [1.05, 3.3],
          [0.7, 2.7]
        ],
        '#1a1512',
        { seg: 16 }
      );
      zabradli(
        g,
        [
          [-1.8, 0.16, 1.8],
          [1.8, 0.16, 1.8],
          [1.8, 0.16, -1.8],
          [-1.8, 0.16, -1.8],
          [-1.8, 0.16, 1.8]
        ],
        0.8,
        OC,
        { r, krok: 1.8, tl: 0.05 }
      );
    });
    const SV: V3[][] = [];
    for (const [x, z] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1]
    ])
      SV.push([
        [x * 0.95, 13.1, z * 0.95],
        [x * 1.35, 14.6, z * 1.35],
        [x * 1.3, 17.0, z * 1.05],
        [x * 0.75, 18.4, z * 0.3 - 0.2]
      ]);
    for (const q of SV) pipe(g, crv(q, 7), 0.3, TR, { seg: 8 });
    pipe(
      g,
      crv(
        [
          [1.0, 18.35, -0.2],
          [0, 18.85, -0.2],
          [-1.3, 18.6, -0.35],
          [-2.6, 17.0, -0.9],
          [-3.2, 14.6, -1.5],
          [-3.35, 11.6, -1.75]
        ],
        14
      ),
      0.52,
      TR,
      { seg: 10 }
    );
    for (const x of [-0.5, 0.5]) {
      pipe(
        g,
        [
          [x, 18.6, -0.2],
          [x, 20.6, -0.2]
        ],
        0.17,
        TR,
        { seg: 6 }
      );
      kv(g, x, 20.55, -0.2, 0.52, 0.2, 0.52, OC, { b: 0.03 });
      nos(g, [x, 20.9, -0.2], [x, 21.3, 0.35], 0.06, 0.06, OC);
    }
    svitidlo(g, 0, 21.45, -0.2, 0.17, '#ff1c0c', on, 1.2);
    g.pop();
    // prachojem pod plynovodem
    g.push().t(-3.72, 0.2, -2.95);
    rot(
      g,
      [
        [0.32, 1.9],
        [0.95, 3.6],
        [1.12, 4.1],
        [1.12, 9.4],
        [0.95, 10.1],
        [0.5, 11.2],
        [0.5, 12.0]
      ],
      KA,
      { seg: 14 }
    );
    for (const [x, z] of [
      [-0.8, 0.8],
      [0.8, 0.8],
      [0.8, -0.8],
      [-0.8, -0.8]
    ])
      nos(g, [x, 0, z], [x, 4.2, z], 0.18, 0.18, OC, { n: 2 });
    g.pop();
    // ——— ohřívače větru: tři válce s kupolemi vlevo ———
    for (const [i, z] of [3.75, 1.45, -0.75].entries()) {
      if (i == 2) break;
      g.push().t(-3.78, 0.2, z);
      rot(
        g,
        [
          [1.12, 0],
          [1.12, 0.5],
          [1.02, 0.55],
          [1.02, 3.2],
          [1.02, 6],
          [1.02, 8.8],
          [1.02, 11.6],
          [1.1, 11.75],
          [1.1, 12.0],
          [0.98, 12.6],
          [0.62, 13.15],
          [0.2, 13.35],
          [0, 13.36]
        ],
        KA,
        { seg: 16 }
      );
      for (const y of [2.4, 5.1, 7.8, 10.5])
        rot(
          g,
          [
            [1.02, y],
            [1.07, y + 0.04],
            [1.07, y + 0.14],
            [1.02, y + 0.18]
          ],
          OC,
          { seg: 16 }
        );
      pipe(
        g,
        [
          [0.4, 1.6, 0.2],
          [1.5, 1.6, 0.2]
        ],
        0.24,
        TR,
        { seg: 7, cap: true }
      );
      zebrik(g, [0.35, 0.6, 1.08], [0.35, 12.4, 1.08], 0.4, 20, OC, [1, 0, 0], 0.045);
      pipe(
        g,
        [
          [0, 13.3, 0],
          [0, 14.1, 0]
        ],
        0.14,
        OC,
        { seg: 6 }
      );
      g.pop();
    }
    pipe(
      g,
      crv(
        [
          [-3.78, 12.8, 3.75],
          [-3.4, 14.5, 3.3],
          [-3.4, 14.5, 1.9],
          [-3.78, 12.8, 1.45]
        ],
        8
      ),
      0.2,
      TR,
      { seg: 6 }
    );
    pipe(
      g,
      [
        [-2.2, 1.8, 3.95],
        [-2.2, 1.8, 1.65],
        [-2.3, 4.3, 0.6],
        [-2.6, 4.35, 0.2]
      ],
      0.32,
      TR,
      { seg: 7 }
    );
    // ——— šikmý skipový výtah doprava dozadu ———
    const a0: V3 = [4.2, 0.35, -3.95],
      b0: V3 = [FX + 1.0, 17.9, FZ - 0.55],
      B1 = nrm(sub(b0, a0)),
      S1 = nrm(crs(B1, [0, 1, 0])),
      U1 = crs(S1, B1),
      RO = (p: V3): V3[] => [
        add(add(p, S1, 0.62), U1, 0.42),
        add(add(p, S1, -0.62), U1, 0.42),
        add(add(p, S1, -0.62), U1, -0.42),
        add(add(p, S1, 0.62), U1, -0.42)
      ];
    mriz(g, mezi(RO(a0), RO(b0)), 12, 0.2, 0.13, worn('#6a4030', 0.45, { s: s + 6, f: 1.5 }), { vzor: 'Z' });
    pn(
      g,
      add(add(a0, S1, 0.5), U1, 0.46),
      add(add(b0, S1, 0.5), U1, 0.46),
      add(add(b0, S1, -0.5), U1, 0.46),
      add(add(a0, S1, -0.5), U1, 0.46),
      12,
      1,
      '#2b2622',
      { both: true }
    );
    {
      const q = (t: number): V3 => [lp(a0[0], b0[0], t), lp(a0[1], b0[1], t), lp(a0[2], b0[2], t)],
        p = q(0.52);
      for (const k of [0.3, -0.3]) nos(g, add(add(q(0), S1, k), U1, 0.55), add(add(q(1), S1, k), U1, 0.55), 0.07, 0.08, '#8a7a6a', { n: 3 });
      const p1 = add(p, B1, -0.7),
        p2 = add(p, B1, 0.7);
      nos(g, add(p1, U1, 1.0), add(p2, U1, 1.0), 0.95, 0.85, worn('#8a4a2c', 0.4, { s, f: 2 }), { up: U1, n: 2 });
      nos(g, add(p2, U1, 1.44), add(p2, U1, 1.46), 0.8, 0.8, '#1d1a18');
      lano(g, add(p2, U1, 1.0), add(b0, U1, 1.2), 0, 0.035, '#15130f', 1);
      // kladkový rám nahoře
      g.push()
        .t(b0[0], b0[1] + 0.5, b0[2])
        .ry(0.62);
      (g.push().t(0, 0.75, 0.3), kolo(g, 0.55, 0.1, OC, { lou: 6, seg: 14, naboj: 0.12 }), g.pop());
      (g.push().t(0, 0.75, -0.3), kolo(g, 0.55, 0.1, OC, { lou: 6, seg: 14, naboj: 0.12 }), g.pop());
      g.pop();
      for (const t of [0.3, 0.62]) {
        const v = q(t);
        for (const k of [0.55, -0.55]) {
          const w = add(add(v, S1, k), U1, -0.4);
          nos(g, w, [w[0], 0.2, w[2]], 0.16, 0.16, OC, { n: 3 });
        }
      }
      kv(g, 4.1, 0.2, -4.1, 1.5, 0.9, 1.3, BET, { b: 0.05 });
    }
    // ——— licí plošina: odpich, žlab a pánev ———
    const [ZL, ze] = zar('#ff6a12', 0.5, 0.34),
      [ZB, zb] = zar('#ffae3c', 0.62, 0.34),
      LY = 1.2;
    kv(g, 1.55, 0.2, 2.4, 6.6, LY - 0.2, 3.0, zatek('#5a4c40', { s, k: 0.6, f: 1.5 }), {
      b: 0.05,
      top: (p: V3) => mx('#3a2e26', on ? '#6b3014' : '#2a221c', sst(0.4, 0.75, nz2(p[0] * 1.5 + s, p[2] * 1.5)))
    });
    const Z: V3[] = crv(
        [
          [FX + 0.55, LY + 0.06, FZ + 2.0],
          [0.55, LY + 0.06, 1.55],
          [1.2, LY + 0.06, 2.3],
          [2.3, LY + 0.06, 2.55],
          [2.95, LY + 0.06, 3.2],
          [2.95, LY + 0.06, 3.95]
        ],
        14
      ),
      SM = (z: number): V3[] =>
        Z.map((p, i) => {
          const q = Z[Math.min(i + 1, Z.length - 1)],
            w = Z[Math.max(i - 1, 0)],
            d = nrm([q[0] - w[0], 0, q[2] - w[2]]);
          return [p[0] - d[2] * z, p[1], p[2] + d[0] * z];
        });
    const l1 = SM(0.24),
      l2 = SM(-0.24),
      m1 = SM(0.45),
      m2 = SM(-0.45);
    for (let i = 0; i < Z.length - 1; i++) {
      q4(g, l1[i], l1[i + 1], l2[i + 1], l2[i], on ? ZL : '#1c1816', undefined, undefined, undefined, on ? ze : 0, 0.12);
      q4(
        g,
        add(Z[i], [0, 1, 0], 0.012),
        add(add(Z[i + 1], [0, 1, 0], 0.012), nrm(sub(l1[i + 1], Z[i + 1])), 0.12),
        add(add(Z[i + 1], [0, 1, 0], 0.012), nrm(sub(l2[i + 1], Z[i + 1])), 0.12),
        add(add(Z[i], [0, 1, 0], 0.012), nrm(sub(l2[i], Z[i])), 0.12),
        on ? ZB : '#26201c',
        undefined,
        undefined,
        undefined,
        on ? zb : 0,
        0.12
      );
      for (const [p, q] of [
        [l1, m1],
        [m2, l2]
      ])
        nos(
          g,
          [(p[i][0] + q[i][0]) / 2, LY + 0.1, (p[i][2] + q[i][2]) / 2],
          [(p[i + 1][0] + q[i + 1][0]) / 2, LY + 0.1, (p[i + 1][2] + q[i + 1][2]) / 2],
          0.2,
          0.24,
          '#4a3a2e',
          { cap: false }
        );
    }
    // odpichový otvor v peci: žhnoucí portál
    g.push()
      .t(FX + 0.42, LY, FZ + 1.92)
      .ry(0.18);
    kv(g, 0, 0, -0.05, 1.5, 1.35, 0.5, worn('#5a4236', 0.4, { s, f: 2 }), { b: 0.06 });
    g.at(0, 0.04, 0.22, g => {
      const P = arc(0, 0.45, 0.36, 0, PI, 8).concat([
        [-0.36, 0],
        [0.36, 0]
      ] as V2[]);
      ext(g, P, 0, on ? ZB : '#0d0b0a', undefined, { e: on ? zb : 0, back: false });
      pipe(
        g,
        arc(0, 0.45, 0.42, 0, PI, 8).map(([x, y]) => [x, y, 0.02] as V3),
        0.09,
        on ? '#7a3a1c' : '#3a2e26',
        { seg: 5 }
      );
    });
    g.pop();
    // proud železa a licí pánev na podvozku
    pipe(
      g,
      [
        [2.95, LY + 0.06, 3.9],
        [2.95, LY - 0.05, 4.1],
        [2.95, 0.95, 4.2]
      ],
      [0.2, 0.15, 0.1],
      on ? ZB : '#2a221c',
      { seg: 6, e: on ? zb : 0 }
    );
    g.push().t(2.95, 0.22, 4.22);
    rot(
      g,
      [
        [0.42, 0.12],
        [0.56, 0.2],
        [0.68, 0.98],
        [0.74, 1.02],
        [0.74, 1.08],
        [0.6, 1.08],
        [0.57, 0.9]
      ],
      worn('#4a3f38', 0.5, { s, f: 3 }),
      { seg: 14 }
    );
    rot(
      g,
      [
        [0.58, 0.92],
        [0, 0.93]
      ],
      on ? ZL : '#1c1816',
      { seg: 14, e: on ? ze : 0 }
    );
    for (const x of [-0.72, 0.72]) kv(g, x, 0.0, 0, 0.16, 0.9, 0.3, OC, { b: 0.02 });
    g.pop();
    // stožárová lampa a schody na plošinu
    zebrik(g, [4.72, 0.25, 3.2], [4.72, LY + 0.05, 2.6], 0.9, 5, OC, [1, 0, 0].map((x, i) => (i == 0 ? 0 : i == 2 ? 1 : 0)) as V3, 0.06);
    zabradli(
      g,
      [
        [-1.7, LY, 3.85],
        [2.1, LY, 3.85]
      ],
      0.75,
      OC,
      { r, krok: 1.25, tl: 0.05 }
    );
    // struska a kusy rudy u paty výtahu
    for (let i = 0; i < 20; i++) {
      const q = Math.sqrt(r()) * 1.3,
        a = r() * TAU;
      g.push()
        .t(3.4 + Math.cos(a) * q, 0.2, -2.1 + Math.sin(a) * q * 0.7)
        .ry(r() * 6);
      const z = r.f(0.25, 0.5) * (1.2 - q * 0.5);
      chunk(g, z * 1.2, z, z, dk('#5e3426', r.f(0.6, 1.3)), r);
      g.pop();
    }
  },
  horak(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      OC = worn('#6d6862', 0.42, { s, f: 1.8, low: 2.5 }),
      KM = (p: V3): C3 => {
        const b = worn(Math.floor(p[1] / 1.9) % 2 ? '#a3402c' : '#b9b2a2', 0.3, { s: s + 3, f: 1.5 })(p);
        return mx(p[1] < 8.2 ? worn('#7a756c', 0.34, { s: s + 3, f: 1.4, low: 2 })(p) : b, '#120f0d', 0.94 * sst(10.4, 13.2, p[1]));
      };
    kv(g, 0, 0, 0, 2.9, 0.42, 2.9, zatek('#8d877a', { s, low: 0.6 }), { b: 0.06 });
    // komín, příhradová opora, žebřík
    rot(
      g,
      [
        [0.46, 0.4],
        [0.46, 0.7],
        [0.33, 0.95],
        [0.33, 3],
        [0.33, 5],
        [0.33, 7],
        [0.33, 8.1],
        [0.33, 8.2],
        [0.33, 10.1],
        [0.33, 11.4],
        [0.33, 12.4],
        [0.33, 13.1]
      ],
      KM,
      { seg: 12 }
    );
    mriz(g, mezi(roh(-1.22, 1.22, -1.22, 1.22, 0.42), roh(-0.5, 0.5, -0.5, 0.5, 11.3)), 7, 0.13, 0.095, OC, { chybi: (i, k) => i == 1 && k == 1 });
    zebrik(g, [0.6, 0.5, 1.15], [0.28, 11.2, 0.5], 0.36, 24, OC, [1, 0, 0], 0.04);
    // plošina a koruna hořáku
    rot(
      g,
      [
        [1.05, 11.3],
        [1.05, 11.4],
        [0.3, 11.4]
      ],
      OC,
      { seg: 12, flat: true }
    );
    for (const h of [0.45, 0.85])
      pipe(
        g,
        Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 1.0, 11.4 + h, Math.sin((i / 12) * TAU) * 1.0] as V3),
        0.026,
        '#2a2522',
        { seg: 3 }
      );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      nos(g, [Math.cos(a), 11.4, Math.sin(a)], [Math.cos(a), 12.25, Math.sin(a)], 0.045, 0.045, '#2a2522', { cap: false });
    }
    rot(
      g,
      [
        [0.33, 13.0],
        [0.62, 13.45],
        [0.66, 14.1],
        [0.58, 14.14],
        [0.5, 13.6]
      ],
      '#171311',
      { seg: 12 }
    );
    for (const a of [0.5, 2.6, 4.7])
      pipe(
        g,
        [
          [Math.cos(a) * 0.42, 9.5, Math.sin(a) * 0.42],
          [Math.cos(a) * 0.45, 13.0, Math.sin(a) * 0.45],
          [Math.cos(a) * 0.76, 13.9, Math.sin(a) * 0.76],
          [Math.cos(a) * 0.7, 14.3, Math.sin(a) * 0.7]
        ],
        0.045,
        '#2a2420',
        { seg: 4 }
      );
    // živý plamen, hoří v shaderu
    if (on) {
      g.plamen(0.1, 13.75, 0, 2.3, 4.6, 1);
      g.plamen(0.45, 13.95, 0.1, 1.5, 3.1, 2);
      g.plamen(-0.25, 13.85, -0.1, 1.2, 2.3, 3);
    }
    // potrubí u paty s ventilem
    const PO = worn('#7d7a70', 0.35, { s: s + 6, f: 2 });
    pipe(
      g,
      crv(
        [
          [-1.35, 0.9, 1.0],
          [-0.6, 0.95, 0.95],
          [-0.1, 0.95, 0.7],
          [0, 0.95, 0]
        ],
        8
      ),
      0.17,
      PO,
      { seg: 8, cap: true }
    );
    g.push().t(-0.85, 1.12, 0.96);
    g.cyl(0.05, 0.05, 0.4, '#3a3632', { seg: 6 });
    g.t(0, 0.4, 0).rx(PI / 2);
    kolo(g, 0.27, 0.05, worn('#b03a22', 0.2, { s, f: 4 }), { lou: 5, seg: 12, naboj: 0.05 });
    g.pop();
    for (const x of [-1.2, -0.45]) priruba(g, [x, 0.93, 0.97], [1, 0, 0], 0.24, 0.1, '#4a4642');
    svitidlo(g, 0.62, 5.6, 0.72, 0.09, '#ff2a14', on, 1);
  },
  pumpa(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      MO = worn('#4a7d88', 0.42, { s, f: 1.7, low: 1.2 }),
      CE = worn('#c04a2c', 0.36, { s: s + 4, f: 1.8, rust: '#5e3420' }),
      TM = worn('#3a3835', 0.45, { s: s + 7, f: 2 }),
      naklon = 0.21;
    g.push().t(-0.05, 0, 0).s(0.925, 1, 1);
    // rám na prazích, olejová louže s leskem
    let od = 0;
    kv(g, -0.4, 0, 0, 5.1, 0.18, 1.9, zatek('#7d776b', { s, low: 0.4 }), { b: 0.04 });
    for (const z of [-0.55, 0.55]) nos(g, [-2.85, 0.3, z], [1.95, 0.3, z], 0.22, 0.24, MO, { n: 5 });
    for (const x of [-2.7, -1.2, 0.2, 1.8]) nos(g, [x, 0.3, -0.7], [x, 0.3, 0.7], 0.18, 0.18, MO);
    od = g.nor.length;
    patch(
      g,
      16,
      2,
      (u, v) => {
        const a = -u * TAU,
          q = (1 - v) * (0.75 + 0.5 * nz(Math.cos(a) * 1.8 + s, Math.sin(a) * 1.8));
        return [2.2 + Math.cos(a) * q * 0.72, 0.03 + v * 0.01, 0.12 + Math.sin(a) * q * 1.02];
      },
      (_, u, v) => mx('#1b1512', '#070606', v),
      { wrap: true, e: -0.9 }
    );
    bezSnehu(g, od);
    // kozlík
    const V: V3 = [0.35, 4.35, 0];
    for (const z of [-1, 1]) {
      nos(g, [1.45, 0.4, z * 0.72], [V[0] + 0.1, V[1] - 0.12, z * 0.2], 0.17, 0.2, MO, { n: 4 });
      nos(g, [-0.75, 0.4, z * 0.72], [V[0] - 0.1, V[1] - 0.12, z * 0.2], 0.17, 0.2, MO, { n: 4 });
      for (const t of [0.3, 0.6])
        nos(
          g,
          [lp(1.45, V[0], t), lp(0.4, V[1], t), z * lp(0.72, 0.2, t)],
          [lp(-0.75, V[0], t), lp(0.4, V[1], t), z * lp(0.72, 0.2, t)],
          0.09,
          0.11,
          MO,
          { cap: false }
        );
    }
    for (const t of [0.3, 0.6])
      for (const x of [1.45, -0.75])
        nos(g, [lp(x, V[0], t), lp(0.4, V[1], t), lp(0.72, 0.2, t)], [lp(x, V[0], t), lp(0.4, V[1], t), -lp(0.72, 0.2, t)], 0.08, 0.1, MO, {
          cap: false
        });
    zebrik(g, [1.62, 0.5, 0.42], [0.62, 4.1, 0.1], 0.3, 10, TM, [0, 0, 1], 0.035);
    kv(g, V[0], V[1] - 0.18, 0, 0.55, 0.2, 0.62, TM, { b: 0.03 });
    // vahadlo s hlavou
    g.push()
      .t(...V)
      .rz(naklon);
    kv(g, -0.05, 0.02, 0, 4.7, 0.42, 0.3, CE, { b: 0.03 });
    for (const y of [0.02, 0.4]) kv(g, -0.05, y, 0, 4.7, 0.06, 0.5, CE, { b: 0.01 });
    for (const x of [-1.9, -1.1, -0.3, 0.6, 1.4]) kv(g, x, 0.06, 0, 0.05, 0.36, 0.46, CE, { plain: true });
    const HL: V2[] = [
      [1.55, 0.02],
      [1.55, 0.42],
      [2.02, 0.98],
      [2.3, 0.86],
      [2.47, 0.5],
      [2.54, 0.1],
      [2.5, -0.35],
      [2.36, -0.78],
      [2.14, -1.02]
    ];
    g.push().t(0, 0, 0.2);
    ext(g, HL, 0.4, CE, p => dk(CE(p), 0.8), {});
    for (const [i, p] of HL.entries())
      if (i > 2 && i < 8)
        nos(g, [p[0] + 0.02, p[1], -0.2], [HL[i + 1][0] + 0.02, HL[i + 1][1], -0.2], 0.56, 0.05, dk('#b5452c', 0.7), {
          up: [Math.cos(0.3 - i * 0.12), Math.sin(0.3 - i * 0.12), 0]
        });
    g.pop();
    // žlutý pruh na vahadle
    for (const z of [0.156, -0.156])
      q4(
        g,
        z > 0 ? [-2.2, 0.16, z] : [1.4, 0.16, z],
        z > 0 ? [1.4, 0.16, z] : [-2.2, 0.16, z],
        z > 0 ? [1.4, 0.3, z] : [-2.2, 0.3, z],
        z > 0 ? [-2.2, 0.3, z] : [1.4, 0.3, z],
        '#c9a24a',
        '#a8813a'
      );
    g.pop();
    // lana a leštěná tyč do ústí vrtu
    const hx1 = V[0] + 2.52 * Math.cos(naklon) - 0.0 * Math.sin(naklon),
      hy1 = V[1] + 2.52 * Math.sin(naklon) - 0.05;
    for (const z of [-0.12, 0.12]) lano(g, [hx1 + 0.05, hy1, z], [hx1 + 0.05, 2.0, z], 0, 0.024, '#1d1b19', 1, 4);
    kv(g, hx1 + 0.05, 1.92, 0, 0.16, 0.12, 0.42, TM, { b: 0.02 });
    pipe(
      g,
      [
        [hx1 + 0.05, 0.9, 0],
        [hx1 + 0.05, 1.95, 0]
      ],
      0.035,
      '#a9a79e',
      { seg: 6, e: -0.5 }
    );
    // ústí vrtu: příruby a ventily
    g.push().t(hx1 + 0.05, 0, 0);
    rot(
      g,
      [
        [0.24, 0],
        [0.24, 0.3],
        [0.32, 0.31],
        [0.32, 0.42],
        [0.17, 0.43],
        [0.17, 0.78],
        [0.25, 0.79],
        [0.25, 0.88],
        [0.1, 0.95],
        [0.1, 1.1],
        [0, 1.1]
      ],
      TM,
      { seg: 10 }
    );
    pipe(
      g,
      [
        [0, 0.6, 0],
        [0, 0.6, 1.1],
        [0, 0.1, 1.25]
      ],
      0.09,
      MO,
      { seg: 7 }
    );
    pipe(
      g,
      [
        [0, 0.6, 0],
        [0, 0.6, -0.9],
        [0, 0.1, -1.1]
      ],
      0.09,
      MO,
      { seg: 7 }
    );
    for (const z of [0.5, -0.5])
      (g
        .push()
        .t(0.05, 0.86, z)
        .rx(PI / 2),
        kolo(g, 0.17, 0.035, CE, { lou: 4, seg: 10, naboj: 0.035 }),
        g.pop(),
        nos(g, [0.02, 0.6, z], [0.05, 0.86, z], 0.04, 0.04, TM));
    g.pop();
    // převodovka, kliky s protizávažím, ojnice
    const K: V3 = [-1.55, 1.62, 0],
      ka = 2.35;
    kv(g, K[0], 0.42, 0, 1.0, 0.75, 0.62, MO, { b: 0.04 });
    kv(g, K[0], 1.12, 0, 0.92, 0.95, 0.56, TM, { b: 0.12 });
    for (const z of [-1, 1]) {
      g.push()
        .t(K[0], K[1], z * 0.45)
        .rz(ka);
      kv(g, 0.5, -0.12, 0, 1.45, 0.24, 0.12, TM, { b: 0.02 });
      g.push().t(0, 0, z > 0 ? 0.2 : -0.06);
      ext(
        g,
        [
          [0.35, -0.55],
          [1.05, -0.5],
          [1.32, -0.18],
          [1.32, 0.18],
          [1.05, 0.5],
          [0.35, 0.55],
          [0.2, 0.3],
          [0.2, -0.3]
        ],
        0.24,
        CE,
        p => dk(CE(p), 0.75)
      );
      g.pop();
      g.pop();
      const kp: V3 = [K[0] - Math.cos(ka) * 0.42, K[1] - Math.sin(ka) * 0.42, z * 0.62],
        kt: V3 = [V[0] - 2.25 * Math.cos(naklon), V[1] - 2.25 * Math.sin(naklon) + 0.15, z * 0.42];
      nos(g, kp, kt, 0.1, 0.12, MO, { n: 3 });
      priruba(g, add(kp, [0, 0, 1], -z * 0.05), [0, 0, 1], 0.13, 0.2, TM);
    }
    nos(
      g,
      [V[0] - 2.25 * Math.cos(naklon), V[1] - 2.25 * Math.sin(naklon) + 0.15, -0.5],
      [V[0] - 2.25 * Math.cos(naklon), V[1] - 2.25 * Math.sin(naklon) + 0.15, 0.5],
      0.14,
      0.14,
      TM
    );
    // motor s krytem řemenů
    kv(g, -2.62, 0.42, 0.1, 0.6, 0.12, 1.0, TM, { b: 0.02 });
    g.push()
      .t(-2.62, 0.86, -0.25)
      .rx(PI / 2);
    rot(
      g,
      [
        [0, 0],
        [0.3, 0],
        [0.32, 0.05],
        [0.32, 0.62],
        [0.26, 0.68],
        [0, 0.68]
      ],
      worn('#5d6b52', 0.3, { s, f: 3 }),
      { seg: 12 }
    );
    g.pop();
    g.push().t(-2.08, 1.24, 0.42).rz(0.68);
    kv(g, 0, -0.3, 0, 1.55, 0.62, 0.16, worn('#c9a24a', 0.3, { s, f: 2.4 }), { b: 0.05 });
    g.pop();
    // rozvaděč a lampa
    nos(g, [-2.75, 0.3, -1.25], [-2.75, 3.4, -1.25], 0.08, 0.08, TM, { n: 2 });
    kv(g, -2.75, 1.0, -1.15, 0.5, 0.75, 0.26, worn('#6b7268', 0.3, { s, f: 3 }), { b: 0.02 });
    nos(g, [-2.75, 3.4, -1.25], [-2.45, 3.55, -0.95], 0.05, 0.05, TM);
    svitidlo(g, -2.42, 3.45, -0.92, 0.1, '#ffc070', false);
    nos(g, [0.02, 2.3, 0.42], [0.02, 2.75, 1.0], 0.05, 0.05, TM);
    svitidlo(g, 0.02, 2.62, 1.05, 0.13, '#ffc070', on);
    g.pop();
  },
  hraz(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BE = zatek('#a49e8f', { s, k: 0.7, f: 0.85, low: 1.4 }),
      BT = zatek('#8d887b', { s: s + 5, k: 0.6, f: 1 }),
      VR = 10.4,
      // sklon vzdušného líce: z podle výšky
      Zl = (y: number) => lp(1.85, -0.35, sst(0, 1, Math.min(1, y / 9.6)) * 0.35 + Math.min(1, y / 9.6) * 0.65),
      // pravý konec hráze je ulomený: kam až sahá v dané výšce
      KX = (y: number, z = 0) =>
        Math.min(8.75, 7.35 + 1.5 * nz(y * 0.42 + s, z * 0.5 + 3) - 1.1 * sst(6.5, 10.4, y) + 0.5 * nz(y * 1.6, z * 1.4 + s));
    const blok = (x0: number, x1: number, y1: number, c: CF, vy = 0, krok = 0.95) => {
      // masivní blok hráze: líc po sklonu, boky, koruna, návodní strana
      const X = deli(x0, x1, krok),
        Y = deli(0, y1, krok);
      zed(g, X, Y, (x, y) => [x, y, Zl(y) + vy], c);
      zed(g, deli(-2.5, 1, 1.2), Y, (q, y) => [x1, y, lp(Zl(y) + vy, -2.5, (q + 2.5) / 3.5)], c);
      zed(g, deli(-2.5, 1, 1.2), Y, (q, y) => [x0, y, lp(-2.5, Zl(y) + vy, (q + 2.5) / 3.5)], c);
      zed(g, X, deli(0, y1, 2), (x, y) => [x1 + x0 - x, y, -2.5], c);
      zed(g, X, [0, 1], (x, q) => [x, y1, lp(Zl(y1) + vy, -2.5, q)], c);
    };
    // krajní bloky a tři přelivy mezi čtyřmi pilíři
    blok(-9, -5.9, VR, BE);
    // na staré pohlednici je hráz ještě celá
    if (o.txt === 'cele') blok(5.9, 9, VR, BE);
    else {
      const Y = deli(0, VR, 0.95),
        q = deli(0, 1, 0.34),
        LOM = (p: V3): C3 => dk(mx('#8a8272', '#4a4339', nz2(p[2] * 1.7 + s, p[1] * 1.7)), lp(0.6, 1.1, nz(p[1] * 3.1, p[2] * 3.1 + s)));
      zed(g, q, Y, (u, y) => [lp(5.9, KX(y, Zl(y)), u), y, Zl(y)], BE);
      zed(
        g,
        deli(0, 1, 0.2),
        deli(0, VR, 0.6),
        (u, y) => {
          const z = lp(Zl(y), -2.5, u);
          return [KX(y, z) + (nz(z * 2.3, y * 2.3, s) - 0.5) * 0.45, y, z];
        },
        LOM,
        { j: 0.12 }
      );
      zed(
        g,
        q,
        deli(0, 1, 0.34),
        (u, w) => {
          const z = lp(Zl(VR), -2.5, w);
          return [lp(5.9, KX(VR, z), u), VR, z];
        },
        BT
      );
      zed(g, q, Y, (u, y) => [lp(KX(y, -2.5), 5.9, u), y, -2.5], BE);
      for (let i = 0; i < 17; i++) {
        const y = r.f(0.8, VR - 0.2),
          z = r.f(-2.2, Zl(y) - 0.2),
          x = Math.min(8.5, KX(y, z) - 0.1);
        pipe(
          g,
          [
            [x, y, z],
            [Math.min(8.85, x + 0.4), y + r.f(-0.1, 0.12), z],
            [Math.min(8.8, x + r.f(0.6, 1.1)), y + r.f(-0.5, 0.2), z + r.f(-0.2, 0.2)]
          ],
          0.035,
          '#7d4526',
          { seg: 3 }
        );
      }
    }
    const PI4 = [-5.4, -1.72, 1.92, 5.6],
      led = (p: V3, k = 0): C3 => mx('#7fa6ba', '#d5e6ee', sst(0.3, 0.75, nz2(p[0] * 1.6 + s, p[1] * 0.7 + k, p[2] * 1.2)));
    PI4.forEach(x => {
      const P: V2[] = [
        [2.46, 0],
        [2.46, 1.1],
        [1.75, 3.6],
        [1.35, 6.2],
        [1.15, 8.2],
        [1.15, VR],
        [-2.5, VR],
        [-2.5, 0]
      ];
      g.push()
        .t(x + 0.5, 0, 0)
        .ry(PI / 2);
      ext(
        g,
        P.map(([z, y]) => [-z, y] as V2),
        1.0,
        BT,
        BT
      );
      g.pop();
    });
    for (let i = 0; i < 3; i++) {
      const x0 = PI4[i] + 0.5,
        x1 = PI4[i + 1] - 0.5,
        xm = (x0 + x1) / 2,
        w = x1 - x0;
      // návodní stěna, skluz a zamrzlá voda
      zed(g, deli(x0, x1, 0.9), deli(0, 6.9, 1.4), (x, y) => [x1 + x0 - x, y, -2.32], BT);
      const SK = (y: number) => Zl(y) - 0.72 + (y < 1.6 ? 0.3 * (1 - y / 1.6) : 0);
      zed(g, deli(x0, x1, 0.8), deli(0.2, 6.9, 0.85), (x, y) => [x, y, SK(y)], BE);
      zed(g, deli(x0, x1, 0.8), [0, 0.5, 1], (x, q) => [x, 6.9 + 0.25 * Math.sin(q * PI), lp(SK(6.9), -2.3, q)], BT);
      if (i != 1)
        patch(
          g,
          11,
          11,
          (u, v) => {
            const y = lp(0.15, 7.15, v),
              x = lp(x0 + 0.05, x1 - 0.05, u),
              b = 0.16 + 0.3 * nz(u * 7 + i * 9, y * 0.35, s) + 0.24 * Math.abs(Math.sin(u * 15 + i + nz(y * 0.8, s) * 2)) * (1 - v * 0.6);
            return [x, y, SK(Math.min(y, 6.9)) + b * (v > 0.94 ? 0.3 : 1) * lp(0.75, 1, v) + (1 - v) ** 4 * 0.42];
          },
          // v teple přes hráz teče tenká zelená voda
          p => (SEZ.mrzne ? led(p, i * 5) : mx('#3f6158', '#9fb8b0', nz2(p[0] * 3 + i * 5, p[1] * 0.5))),
          { flat: true, e: SEZ.mrzne ? -0.75 : -0.9, j: SEZ.mrzne ? 0.07 : 0.03 }
        );
      else {
        // prostřední pole teče: úzký proud do tmavé tůně
        patch(
          g,
          6,
          9,
          (u, v) => {
            const y = lp(0.2, 7.0, v);
            return [lp(xm - 0.75, xm + 0.75, u) + Math.sin(v * 5) * 0.1, y, SK(Math.min(y, 6.9)) + 0.1 + 0.1 * Math.sin(u * 9 + v * 3)];
          },
          p => mx('#4d7484', '#c4dbe4', nz2(p[0] * 3 + s, p[1] * 0.5)),
          { flat: true, e: -0.9, j: 0.1 }
        );
        for (const q of [-1, 1]) rampouchy(g, r, [xm + q * 0.8, 6.9, SK(6.9) + 0.1], [xm + q * 1.25, 6.9, SK(6.9) + 0.1], 5, 2.2);
      }
      rampouchy(g, r, [x0 + 0.1, 1.2, SK(1.2) + 0.7], [x1 - 0.1, 1.2, SK(1.2) + 0.7], 9, 0.8);
      // stavidlo: žebrovaná vrata
      const vz = i == 1 ? 8.15 : 7.0,
        SR = worn(i == 2 ? '#8a4a30' : '#9a4a2c', 0.42, { s: s + i * 3, f: 1.2 });
      g.push().t(xm, vz, -1.15);
      pn(g, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 2.6, 0], [-w / 2, 2.6, 0], 5, 4, SR, { both: true });
      for (let k = 0; k < 4; k++) nos(g, [-w / 2, 0.15 + k * 0.75, 0.12], [w / 2, 0.15 + k * 0.75, 0.12], 0.24, 0.12, SR, { cap: false });
      for (let k = 0; k < 5; k++) nos(g, [-w / 2 + (w * k) / 4, 0, 0.1], [-w / 2 + (w * k) / 4, 2.6, 0.1], 0.1, 0.18, SR, { cap: false });
      rampouchy(g, r, [-w / 2, 0.02, 0.1], [w / 2, 0.02, 0.1], 12, i == 1 ? 1.1 : 0.4);
      g.pop();
    }
    // koruna: silnice, římsy, zábradlí
    const KO = (x0: number, x1: number) => {
      kv(g, (x0 + x1) / 2, VR, -1.05, x1 - x0, 0.42, 2.95, BT, { b: 0.05, top: zatek('#6b675e', { s, k: 0.5 }) });
    };
    KO(-9, 7.3);
    g.push()
      .t(7.55, VR - 0.1, -0.6)
      .rz(-0.42)
      .ry(0.2);
    kv(g, 0, 0, 0, 0.9, 0.36, 1.5, BT, { b: 0.05 });
    g.pop();
    zabradli(
      g,
      [
        [-8.9, VR + 0.42, 0.32],
        [-4.9, VR + 0.42, 0.32]
      ],
      0.85,
      OCEL,
      { r, krok: 1.3, tl: 0.06 }
    );
    zabradli(
      g,
      [
        [-3.8, VR + 0.3, 0.5],
        [7.1, VR + 0.42, 0.32]
      ],
      0.85,
      OCEL,
      { r, krok: 1.3, tl: 0.06 }
    );
    zabradli(
      g,
      [
        [-8.9, VR + 0.42, -2.4],
        [7.1, VR + 0.42, -2.4]
      ],
      0.85,
      OCEL,
      { r, krok: 1.8, tl: 0.06 }
    );
    nos(g, [-4.9, VR + 1.2, 0.32], [-4.1, VR + 0.2, 0.9], 0.06, 0.06, OCEL);
    nos(g, [7.1, VR + 1.25, 0.32], [8.3, VR + 0.25, 0.6], 0.06, 0.06, OCEL);
    // kolejový jeřábek s příhradovým ramenem
    const JE = worn('#c9912f', 0.34, { s: s + 2, f: 1.4 }),
      jx = 3.2,
      jy = VR + 0.42;
    for (const z of [-2.05, 0.0]) {
      nos(g, [-8.8, jy + 0.05, z], [7.0, jy + 0.05, z], 0.09, 0.1, '#6a5648', { n: 6 });
      for (const x of [jx - 0.95, jx + 0.95]) {
        nos(g, [x, jy + 0.2, z], [lp(x, jx, 0.35), jy + 1.15, lp(z, -1.02, 0.35)], 0.2, 0.2, JE);
        kv(g, x, jy + 0.05, z, 0.55, 0.26, 0.26, '#3a3632', { b: 0.03 });
      }
    }
    kv(g, jx, jy + 1.12, -1.02, 1.6, 0.2, 1.7, JE, { b: 0.03 });
    priruba(g, [jx, jy + 1.4, -1.02], [0, 1, 0], 0.55, 0.16, '#3a3632', 12);
    kv(g, jx + 0.45, jy + 1.48, -1.02, 1.5, 0.95, 1.15, JE, { b: 0.05, top: worn('#6a5a3c', 0.4, { s }) });
    kv(g, jx - 0.55, jy + 1.48, -0.55, 0.62, 0.95, 0.66, worn('#a87a2c', 0.34, { s }), { b: 0.04 });
    strana(g, 0, 0, 0, g => {
      const [c, e] = zar('#ffb45c', 0.6);
      q4(
        g,
        [jx - 0.8, jy + 1.88, -0.212],
        [jx - 0.3, jy + 1.88, -0.212],
        [jx - 0.3, jy + 2.3, -0.212],
        [jx - 0.8, jy + 2.3, -0.212],
        on ? c : '#26343b',
        undefined,
        on ? c : '#5d7078',
        undefined,
        on ? e : -0.9
      );
    });
    kv(g, jx + 1.1, jy + 1.5, -1.02, 0.4, 0.8, 1.2, '#4a4642', { b: 0.04 });
    {
      const a: V3 = [jx - 0.45, jy + 1.75, -1.15],
        b: V3 = [jx - 3.3, jy + 3.15, 0.55],
        T = nrm(sub(b, a)),
        S = nrm(crs(T, [0, 1, 0])),
        U = crs(S, T),
        Q = (p: V3, w: number): V3[] => [add(add(p, S, w), U, w), add(add(p, S, -w), U, w), add(add(p, S, -w), U, -w), add(add(p, S, w), U, -w)];
      mriz(g, mezi(Q(a, 0.24), Q(b, 0.12)), 7, 0.08, 0.06, JE, { vzor: 'Z' });
      nos(g, [jx + 0.35, jy + 2.4, -0.9], [jx + 0.05, jy + 3.35, -1.0], 0.1, 0.1, JE);
      lano(g, [jx + 0.05, jy + 3.35, -1.0], b, 0.05, 0.03, '#1d1b19', 3);
      lano(g, [jx + 0.05, jy + 3.35, -1.0], [jx + 1.1, jy + 2.3, -1.0], 0, 0.03, '#1d1b19', 1);
      lano(g, b, [b[0], 7.9, b[2] + 0.35], 0, 0.03, '#1d1b19', 1);
      kv(g, b[0], 7.55, b[2] + 0.35, 0.26, 0.4, 0.2, '#2a2623', { b: 0.03 });
      pipe(
        g,
        [
          [b[0], 7.55, b[2] + 0.35],
          [b[0], 7.3, b[2] + 0.35],
          [b[0] + 0.14, 7.16, b[2] + 0.35],
          [b[0] + 0.2, 7.34, b[2] + 0.35]
        ],
        0.04,
        '#6b6a63',
        { seg: 5 }
      );
      svitidlo(g, b[0], b[1] + 0.2, b[2], 0.12, '#ff1c0c', on, 1);
    }
    // svítilna vykloněná přes korunu: osvětluje líc
    nos(g, [0.05, VR + 0.3, 0.4], [0.05, VR + 1.5, 1.0], 0.1, 0.1, OCEL);
    nos(g, [0.05, VR + 1.5, 1.0], [0.05, VR + 1.45, 1.75], 0.08, 0.08, OCEL);
    kv(g, 0.05, VR + 1.3, 1.8, 0.42, 0.12, 0.42, '#3a3632', { b: 0.03 });
    svitidlo(g, 0.05, VR + 1.24, 1.8, 0.15, '#ffc27a', on);
    // lampy na koruně
    for (const x of [-7.4, -2.6, 6.4]) {
      nos(g, [x, jy, -2.25], [x, jy + 2.2, -2.25], 0.09, 0.09, OCEL);
      nos(g, [x, jy + 2.2, -2.25], [x, jy + 2.35, -1.6], 0.07, 0.07, OCEL);
      svitidlo(g, x, jy + 2.24, -1.55, 0.15, '#ffc070', on && x < 6);
    }
    // dveře do štoly, letopočet, prasklina a vodoměrná lať
    g.push()
      .t(-7.75, 0, Zl(0) + 0.02)
      .rx(-0.2);
    kv(g, 0, 0, 0, 1.5, 2.5, 0.3, BT, { b: 0.05 });
    q4(
      g,
      [-0.5, 0.1, 0.17],
      [0.5, 0.1, 0.17],
      [0.5, 2.1, 0.17],
      [-0.5, 2.1, 0.17],
      ...((on ? [dk('#ff9a3c', 0.14), dk('#ff9a3c', 0.14), dk('#ffb35a', 0.28)] : ['#0d0c0b', '#0d0c0b', '#1a1613']) as [Cl, Cl, Cl]),
      undefined,
      on ? 1.7 : 0
    );
    for (const x of [-0.25, 0, 0.25]) nos(g, [x, 0.1, 0.2], [x, 2.1, 0.2], 0.05, 0.05, '#2b2723', { cap: false });
    g.pop();
    let px = 6.7,
      py = VR - 0.3;
    for (let i = 0; i < 12; i++) {
      const X = Math.min(px + r.f(-0.3, 0.32), 7.1),
        Y = py - r.f(0.55, 0.9);
      if (Y < 0.4) break;
      q4(g, [px - 0.05, py, Zl(py) + 0.02], [X - 0.045, Y, Zl(Y) + 0.02], [X + 0.045, Y, Zl(Y) + 0.02], [px + 0.05, py, Zl(py) + 0.02], '#26221d');
      if (i % 3 == 1)
        q4(
          g,
          [X, Y, Zl(Y) + 0.02],
          [X + 0.5, Y - 0.35, Zl(Y - 0.35) + 0.02],
          [X + 0.5, Y - 0.3, Zl(Y - 0.3) + 0.02],
          [X, Y + 0.07, Zl(Y + 0.07) + 0.02],
          '#2b2621'
        );
      px = X;
      py = Y;
    }
    g.push().t(-6.35, 0, 0);
    for (let i = 0; i < 9; i++) {
      const y = 0.6 + i * 0.95;
      q4(
        g,
        [-0.18, y, Zl(y) + 0.025],
        [0.18, y, Zl(y) + 0.025],
        [0.18, y + 0.47, Zl(y + 0.47) + 0.025],
        [-0.18, y + 0.47, Zl(y + 0.47) + 0.025],
        i % 2 ? '#a33a28' : '#cfc8b4'
      );
    }
    g.pop();
    // ledové kry pod přelivy
    for (let i = 0; i < (SEZ.mrzne ? 16 : 0); i++) {
      g.push()
        .t(r.f(-4.6, 5.2), 0, r.f(1.6, 2.02))
        .ry(r() * 6)
        .rz(r.f(-0.3, 0.3));
      const k = r.f(0.35, 0.75);
      chunk(g, k, k * 0.5, k * 0.7, led([i, i * 2, 1]), r);
      g.pop();
    }
  },
  srub(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      DR = (p: V3): C3 => dk(mx('#8a6844', '#4f3a27', nz2(p[0] * 1.3 + s, p[1] * 2.2, p[2] * 1.3)), lp(0.72, 1.08, sst(0, 1.2, p[1]))),
      W = 4.3,
      D = 3.5,
      n = 10,
      hk = 0.262,
      H = n * hk,
      BX = -0.35,
      BZ = -0.35;
    g.push().t(BX, 0.24, BZ).rz(-0.018);
    kv(g, 0, -0.24, 0, W + 0.1, 0.28, D + 0.1, zatek('#6f6a60', { s, f: 2 }), { b: 0.05 });
    // stěny z klád: oblé řady s mechem ve spárách; otvory
    const ot: Record<number, [number, number, number, number][]> = {
      0: [
        [-1.15, 0.82, 0.78, 1.02],
        [1.05, 0.82, 0.78, 1.02]
      ],
      1: [
        [0.75, 0.0, 0.86, 1.86],
        [-0.85, 0.82, 0.74, 1.0]
      ],
      2: [],
      3: [[0, 0.82, 0.74, 1.0]]
    };
    for (const S of [0, 1, 2, 3])
      strana(g, W, D, S, g => {
        const L = (S % 2 ? D : W) + 0.02,
          X = deli(-L / 2, L / 2, 0.75, ...ot[S].flatMap(([x, , w]) => [x - w / 2, x + w / 2])),
          Y: number[] = [];
        for (let k = 0; k < n; k++) Y.push(k * hk, k * hk + hk * 0.2, k * hk + hk * 0.55);
        Y.push(H);
        zed(
          g,
          X,
          Y,
          (x, y) => {
            const q = Math.round((y / hk) * 100) / 100 - Math.floor(y / hk + 0.001);
            return [x, y, q < 0.05 || q > 0.95 ? 0.015 : 0.1];
          },
          (p, u, v) => {
            const q = v / hk - Math.floor(v / hk + 0.001),
              k = Math.floor(v / hk + 0.001);
            return q < 0.05 ? C('#2b2a1c') : dk(DR([p[0] + S * 7, k * 1.9, k * 3.3]), q > 0.5 ? 1.12 : 0.86);
          },
          { dira: (x, y) => ot[S].some(([a, b, w, h]) => Math.abs(x - a) < w / 2 && y > b && y < b + h), j: 0.07 }
        );
      });
    // přesahy klád v rozích
    for (let k = 0; k < n; k++)
      for (const [x, z] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1]
      ]) {
        const y = (k + 0.5) * hk,
          vod = k % 2;
        const a: V3 = vod ? [x * (W / 2), y, z * (D / 2 + 0.02)] : [x * (W / 2 + 0.02), y, z * (D / 2)],
          b: V3 = vod ? [x * (W / 2 + 0.34), y, z * (D / 2 + 0.02)] : [x * (W / 2 + 0.02), y, z * (D / 2 + 0.34)];
        pipe(g, [a, b], 0.13, p => DR([p[0], k * 2, p[2] + k]), { seg: 7 });
        g.push()
          .t(...b)
          .ry(vod ? (x > 0 ? PI / 2 : -PI / 2) : z > 0 ? 0 : PI);
        disc(g, 0.13, '#8d6d48', { seg: 7, mid: '#c19a68' });
        g.pop();
      }
    // okna s vyřezávanými rámy
    const okn = (S: number, i: number) => {
      const [x, y, w, h] = ot[S][i];
      strana(g, W, D, S, g => {
        g.push().t(x, y, 0.1);
        okno(g, r, w, h, { sv: on && !(S == 3), nx: 2, ny: 3, t: 0.05, ram: '#c4beab', hl: 0.14, c: '#ff9f3f', parapet: '#4b7688' });
        const M = worn('#4b7688', 0.24, { s: s + i, f: 5, rust: '#8a7458' });
        for (const q of [-1, 1]) kv(g, q * (w / 2 + 0.07), -0.05, 0.02, 0.13, h + 0.1, 0.05, M, { plain: true });
        g.push().t(0, h + 0.03, 0.05);
        ext(
          g,
          [
            [-w / 2 - 0.2, 0],
            [w / 2 + 0.2, 0],
            [w / 2 + 0.16, 0.12],
            [0.16, 0.2],
            [0, 0.36],
            [-0.16, 0.2],
            [-w / 2 - 0.16, 0.12]
          ],
          0.05,
          M
        );
        g.pop();
        // okenice
        for (const q of [-1, 1]) {
          if (S == 1 && q > 0) continue;
          g.push()
            .t(q * (w / 2 + 0.14), 0, 0.05)
            .ry(q * -0.35)
            .t(q * 0.19, 0, 0);
          if (q > 0 && S == 0 && i == 1) g.rz(0.16);
          kv(g, 0, 0, 0, 0.36, h, 0.035, M, { b: 0.01 });
          kv(g, 0, h * 0.42, 0.02, 0.22, 0.16, 0.03, '#c4beab', { plain: true });
          g.pop();
        }
        g.pop();
      });
    };
    (okn(0, 0), okn(0, 1), okn(1, 1), okn(3, 0));
    // střecha: prkna s mechem, hřeben podél Z, štít vpředu
    g.push()
      .t(0, H, 0)
      .ry(PI / 2);
    const SX = (p: V3): C3 =>
      mx(
        dk('#6a5a48', 0.75 + 0.5 * nz(p[0] * 2.1 + s, p[1] * 1.3, p[2] * 0.6)),
        '#4c5532',
        0.6 * sst(0.55, 0.78, nz2(p[0] * 0.9 + s, p[1], p[2] * 1.3))
      );
    (g.push().t(0, -0.12, 0),
      sedlo(g, D + 0.76, W + 0.9, 1.88, SX, {
        krok: 0.3,
        nv: 3,
        tl: 0.1,
        lem: '#7d6748',
        dira: (S, i, k) => S > 0 && ((i == 9 && k > 0) || (i == 10 && k == 1))
      }),
      g.pop());
    for (const f of [0, PI]) {
      g.push()
        .ry(PI / 2 + f)
        .t(0, 0, D / 2 + 0.04);
      stit(g, W, 1.6, p => dk(DR([Math.floor(p[0] / 0.24) * 1.7, 1, f]), 0.95), 4);
      for (let i = -8; i <= 8; i++) {
        const h = 1.6 * (1 - Math.abs(i * 0.25) / (W / 2));
        if (h > 0.1) nos(g, [i * 0.25, 0, 0.005], [i * 0.25, h, 0.005], 0.03, 0.03, '#33261a', { cap: false });
      }
      if (f) {
        g.at(0, 0.42, 0.1, g => okno(g, r, 0.5, 0.55, { sv: on, nx: 2, ny: 2, t: 0.04, ram: '#c4beab', hl: 0.07, c: '#ff9f3f', parapet: '#4b7688' }));
        // koník na hřebeni a zkřížená prkna
        nos(g, [-0.1, 1.62, 0.44], [0.32, 2.12, 0.44], 0.05, 0.16, '#7d6748', { up: [0, 0, 1] });
        nos(g, [0.1, 1.62, 0.44], [-0.32, 2.12, 0.44], 0.05, 0.16, '#7d6748', { up: [0, 0, 1] });
      }
      g.pop();
    }
    g.pop();
    // komín
    const CK = (p: V3): C3 => mx(dk(mx('#8c4a34', '#a86a48', nz(p[0] * 6 + s, p[1] * 6, p[2] * 6)), 0.9), '#1a1512', 0.8 * sst(4.0, 4.6, p[1]));
    kv(g, -0.95, H + 0.7, -0.75, 0.52, 1.35, 0.52, CK, { b: 0.03 });
    kv(g, -0.95, H + 2.05, -0.75, 0.64, 0.12, 0.64, CK, { b: 0.03 });
    // zápraží, dveře a schůdek na pravé straně
    strana(g, W, D, 1, g => {
      g.push().t(0.75, 0, 0.1);
      nos(g, [-0.47, 0, 0.02], [-0.47, 1.95, 0.02], 0.1, 0.1, '#5a4630');
      nos(g, [0.47, 0, 0.02], [0.47, 1.95, 0.02], 0.1, 0.1, '#5a4630');
      nos(g, [-0.55, 1.93, 0.02], [0.55, 1.93, 0.02], 0.12, 0.12, '#5a4630');
      pn(g, [-0.43, 0, -0.04], [0.43, 0, -0.04], [0.43, 1.86, -0.04], [-0.43, 1.86, -0.04], 4, 2, p =>
        dk(mx('#6b4c30', '#7a5a3a', nz(Math.floor(p[0] * 5), 3)), 0.9)
      );
      for (const y of [0.35, 1.45]) nos(g, [-0.38, y, 0], [0.38, y, 0], 0.03, 0.12, '#3f2e1e');
      g.at(0.3, 0.95, 0, g => g.box(0.05, 0.16, 0.05, '#1c1917'));
      kv(g, 0, -0.24, 0.42, 1.2, 0.2, 0.62, '#5f4c36', { b: 0.03 });
      // stříška na sloupcích
      for (const x of [-0.62, 0.62]) nos(g, [x, -0.2, 0.66], [x, 1.98, 0.66], 0.09, 0.09, '#6b553a');
      pn(g, [-0.85, 1.9, 0.84], [0.85, 1.9, 0.84], [0.85, 2.45, -0.02], [-0.85, 2.45, -0.02], 6, 2, SX, { both: true });
      svitidlo(g, -0.62, 1.72, 0.76, 0.09, '#ffb45c', on);
      g.pop();
    });
    g.pop();
    // hranice dřeva pod okapem, špalek se sekerou, lavice
    g.push().t(1.9 + 0.62, 0, -1.55);
    for (let k = 0; k < 5; k++)
      for (let i = 0; i < 7 - (k > 3 ? 2 : 0); i++) {
        const z = -0.72 + i * 0.235 + (k % 2) * 0.1,
          y = 0.12 + k * 0.2;
        g.push()
          .t(-0.32, y, z)
          .ry(PI / 2);
        pipe(
          g,
          [
            [0, 0, 0],
            [0, 0, 0.62]
          ],
          0.108,
          dk('#6b5238', r.f(0.7, 1.15)),
          { seg: 6 }
        );
        g.t(0, 0, 0.625);
        disc(g, 0.108, '#8d6d48', { seg: 6, mid: dk('#c9a272', r.f(0.8, 1.1)) });
        g.pop();
      }
    g.pop();
    g.push().t(1.5, 0, 2.05);
    rot(
      g,
      [
        [0.3, 0],
        [0.27, 0.45]
      ],
      '#5a4430',
      { seg: 9 }
    );
    g.t(0, 0.45, 0).rx(-PI / 2);
    disc(g, 0.27, '#a5814f', { seg: 9, mid: '#c9a272' });
    g.pop();
    nos(g, [1.52, 0.5, 2.02], [1.98, 0.98, 1.92], 0.05, 0.04, '#8d6d48');
    g.push().t(1.5, 0.42, 2.05).rz(0.7).box(0.07, 0.3, 0.16, '#55554f', { e: -0.4 });
    g.pop();
    kv(g, -1.5, 0.36, 2.0, 1.5, 0.07, 0.36, '#6b553a', { b: 0.015 });
    for (const x of [-2.1, -0.9]) kv(g, x, 0, 2.0, 0.1, 0.36, 0.3, '#5a4630', { plain: true });
  },
  dum_kuly(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ST = zatek('#c9937a', { s, k: 0.45, f: 0.9 }),
      BET = zatek('#a19b8d', { s: s + 3, low: 0.9, k: 0.45 }),
      DR = (p: V3): C3 => dk(mx('#7d6549', '#4b3c2b', nz2(p[0] * 1.8 + s, p[1] * 1.8, p[2] * 1.8)), 1),
      BI = '#cfc6b2',
      W = 7.3,
      D = 3.5,
      ZC = -0.62,
      Y0 = 1.72,
      HP = 2.1,
      H = 2 * HP,
      XB = [-2.74, -0.91, 0.91, 2.74],
      led = (p: V3): C3 => mx('#86aec2', '#dcebf2', sst(0.3, 0.75, nz2(p[0] * 2 + s, p[1] * 0.9, p[2] * 2)));
    // kůly s hlavicemi; pravý přední je prasklý a drží ho hranice pražců
    for (const x of [-3.35, -1.68, 0, 1.68, 3.35])
      for (const z of [-1.55, 0, 1.55]) {
        const zl = x > 3 && z > 1;
        g.push().t(x, 0, ZC + z);
        if (zl) g.rz(0.12).rx(0.08);
        kv(g, 0, 0, 0, 0.36, 1.34, 0.36, BET, { b: 0.03 });
        if (!zl) kv(g, 0, 1.2, 0, 0.66, 0.3, 0.66, BET, { b: 0.04 });
        else
          for (let i = 0; i < 5; i++)
            spara(g, [-0.16 + i * 0.06, 0.55 + (i % 2) * 0.14, 0.185], [-0.1 + i * 0.06, 0.55 + ((i + 1) % 2) * 0.14, 0.185], 0.05, '#1a1613');
        g.pop();
      }
    for (let k = 0; k < 6; k++)
      for (const q of [-0.26, 0.26])
        kv(
          g,
          2.75 + (k % 2 ? q : 0),
          k * 0.245,
          ZC + 1.35 + (k % 2 ? 0 : q),
          k % 2 ? 0.2 : 0.95,
          0.23,
          k % 2 ? 0.95 : 0.2,
          dk('#6a5038', r.f(0.7, 1.15)),
          { b: 0.02 }
        );
    kv(g, 0, 1.48, ZC, W + 0.16, 0.24, D + 0.16, BET, { b: 0.03 });
    // stěny s panelovými spárami
    const OK: [number, number, number, number, number][] = [];
    for (const p of [0, 1]) {
      for (const x of XB) if (p || x != XB[1]) OK.push([0, x, Y0 + p * HP + 0.62, 1.02, 1.12]);
      for (const x of XB) OK.push([2, x, Y0 + p * HP + 0.62, 1.02, 1.12]);
    }
    g.push().t(0, 0, ZC).rz(-0.012);
    krabice(g, W, D, Y0, Y0 + H, ST, {
      krok: 0.72,
      cx: [0, 1, 2, 3].map(S => OK.filter(q => q[0] == S).flatMap(q => [q[1] - q[3] / 2, q[1] + q[3] / 2])),
      cy: [0, 1].flatMap(p => [Y0 + p * HP + 0.62, Y0 + p * HP + 1.74]),
      dira: (S, x, y) => OK.some(q => q[0] == S && Math.abs(x - q[1]) < q[3] / 2 && y > q[2] && y < q[2] + q[4])
    });
    for (const S of [0, 1, 2, 3])
      strana(g, W, D, S, g => {
        const L = S % 2 ? D : W;
        spara(g, [-L / 2, Y0 + HP, 0.012], [L / 2, Y0 + HP, 0.012], 0.07, '#7a5c4c');
        for (const x of S % 2 ? [] : [-1.825, 0, 1.825]) spara(g, [x, Y0, 0.012], [x, Y0 + H, 0.012], 0.06, '#7a5c4c');
        // oprýskaná omítka až na beton
        for (let i = 0; i < 7; i++) {
          const x = r.f(-L / 2 + 0.4, L / 2 - 0.4),
            y = Y0 + r.f(0.1, H - 0.5),
            q = r.f(0.16, 0.42);
          if (OK.some(k => k[0] == S && Math.abs(x - k[1]) < k[3] / 2 + q && y > k[2] - q && y < k[2] + k[4] + q)) continue;
          ext(
            g,
            Array.from(
              { length: 7 },
              (_, k) => [x + Math.cos((k / 7) * TAU) * q * r.f(0.6, 1.2), y + Math.sin((k / 7) * TAU) * q * r.f(0.5, 1)] as V2
            ),
            0,
            p => dk('#8f897c', 0.8 + 0.4 * nz(p[0] * 5, p[1] * 5)),
            undefined,
            { back: false }
          );
        }
        OK.forEach(([Q, x, y, w, h], i) => {
          if (Q != S) return;
          const roz = i == 2 || i == 12,
            led1 = i == 9;
          g.at(x, y, 0, g =>
            okno(g, r, w, h, {
              sv: on && !roz && !led1 && i % 5 != 2,
              nx: 2,
              ny: 2,
              hl: 0.17,
              ram: BI,
              t: 0.075,
              rozbite: roz || led1,
              prkna: i == 12,
              parapet: '#a89f8c'
            })
          );
        });
      });
    // malba na štítě: sob pod sluncem
    strana(g, W, D, 1, g => {
      g.push().t(0, Y0 + 0.55, 0.02);
      pn(
        g,
        [-1.42, 0, 0],
        [1.42, 0, 0],
        [1.42, 3.1, 0],
        [-1.42, 3.1, 0],
        6,
        6,
        p => dk(mx('#d8cba8', '#9a8a72', sst(0.45, 0.8, nz2(p[0] * 1.4 + s, p[1] * 1.1))), 1),
        { hole: (i, k) => (i == 5 && k < 2) || (i == 0 && k == 5) }
      );
      g.t(0, 0, 0.012);
      const SL: V2 = [-0.45, 2.32];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        pas(
          g,
          [SL[0] + Math.cos(a) * 0.52, SL[1] + Math.sin(a) * 0.52],
          [SL[0] + Math.cos(a) * 0.72, SL[1] + Math.sin(a) * 0.72],
          0.09,
          0,
          '#b8452c'
        );
      }
      g.at(SL[0], SL[1], 0, g => disc(g, 0.42, '#c2502f', { seg: 14 }));
      const TM = '#27434f';
      g.push().t(-0.18, 0.28, 0.01);
      ext(
        g,
        [
          [-0.82, 0.74],
          [-0.88, 1.14],
          [-0.6, 1.24],
          [0.3, 1.18],
          [0.5, 1.3],
          [0.72, 1.72],
          [0.98, 1.72],
          [1.2, 1.5],
          [1.12, 1.4],
          [0.9, 1.42],
          [0.78, 1.05],
          [0.62, 0.76],
          [0.2, 0.7]
        ],
        0,
        TM,
        TM,
        { back: false }
      );
      for (const [a, b, c] of [
        [
          [-0.74, 0.9],
          [-0.86, 0.45],
          [-0.76, 0]
        ],
        [
          [-0.52, 0.8],
          [-0.5, 0.42],
          [-0.6, 0]
        ],
        [
          [0.36, 0.85],
          [0.34, 0.42],
          [0.26, 0]
        ],
        [
          [0.56, 0.9],
          [0.68, 0.48],
          [0.6, 0]
        ]
      ] as [V2, V2, V2][])
        (pas(g, a, b, 0.13, 0, TM), pas(g, b, c, 0.09, 0, TM));
      for (const [a, b] of [
        [
          [0.76, 1.68],
          [0.5, 2.05]
        ],
        [
          [0.5, 2.05],
          [0.52, 2.5]
        ],
        [
          [0.52, 2.5],
          [0.78, 2.66]
        ],
        [
          [0.5, 2.2],
          [0.24, 2.36]
        ],
        [
          [0.62, 1.88],
          [0.36, 1.98]
        ],
        [
          [0.86, 1.7],
          [0.98, 2.1]
        ],
        [
          [0.98, 2.1],
          [1.2, 2.34]
        ],
        [
          [0.96, 2.05],
          [0.84, 2.36]
        ]
      ] as [V2, V2][])
        pas(g, a, b, 0.075, 0, TM);
      g.pop();
      g.pop();
      rampouchy(g, r, [-D / 2, 1.5, 0.08], [D / 2, 1.5, 0.08], 12, 0.55);
    });
    // střecha
    g.push().t(0, Y0 + H, 0);
    const PLR = worn('#5f7a72', 0.46, { s: s + 6, f: 1.1 });
    kv(g, 0, -0.02, 0, W + 0.3, 0.12, D + 0.3, BI, { b: 0.02 });
    g.at(0, 0.16, 0, g =>
      sedlo(g, W + 0.5, D + 0.56, 0.72, PLR, {
        krok: 0.42,
        nv: 3,
        lem: '#4a4f48',
        dira: (S, i, k) => S > 0 && ((i == 12 && k < 2) || (i == 13 && k == 1))
      })
    );
    for (const f of [0, 1])
      (g
        .push()
        .ry(f ? PI / 2 : -PI / 2)
        .t(0, 0.1, W / 2),
        stit(g, D + 0.2, 0.7, ST, 2),
        g.pop());
    for (const [x, z] of [
      [-2.2, -0.5],
      [1.2, -0.45]
    ])
      (kv(g, x, 0.25, z, 0.52, 0.72, 0.44, zatek('#8c5a44', { s }), { b: 0.03 }), kv(g, x, 0.97, z, 0.66, 0.08, 0.58, '#6b665b', { plain: true }));
    // televizní anténa
    nos(g, [-0.4, 0.6, 0.3], [-0.4, 1.42, 0.3], 0.045, 0.045, '#4a4642');
    for (const [y, l] of [
      [1.36, 0.42],
      [1.22, 0.34],
      [1.08, 0.26]
    ])
      nos(g, [-0.4 - l * 0.7, y, 0.3 + l * 0.7], [-0.4 + l * 0.7, y, 0.3 - l * 0.7], 0.03, 0.03, '#4a4642');
    g.pop();
    rampouchy(g, r, [-W / 2, Y0 + H + 0.1, D / 2 + 0.27], [W / 2, Y0 + H + 0.1, D / 2 + 0.27], 26, 0.62);
    // zamrzlý vodopád z prasklého topení: z okna v patře až na zem; na jaře po něm zbude jen mokrý pruh a rez
    patch(
      g,
      10,
      12,
      (u, v) => {
        const y = lp(0.02, Y0 + HP + 0.95, v),
          w = lp(1.75, 0.92, sst(0, 0.75, v)),
          zz = SEZ.mrzne
            ? D / 2 + 0.04 + 0.62 * (1 - v) ** 2.2 + 0.16 * Math.sin(PI * u) * lp(1.3, 0.6, v) + 0.12 * nz(u * 8, y * 0.6, s) + (v > 0.95 ? -0.12 : 0)
            : D / 2 + 0.035;
        return [XB[2] + (u - 0.5) * w + 0.06 * Math.sin(y * 2 + s), y, Math.min(zz, 3.08)];
      },
      p => (SEZ.mrzne ? led(p) : mx('#5c5444', '#6e4a30', nz2(p[0] * 7 + s, p[1] * 0.4))),
      { flat: true, e: SEZ.mrzne ? -0.85 : 0, j: 0.07 }
    );
    for (let i = 0; i < 9; i++)
      rampouchy(g, r, [XB[2] - 0.6 + i * 0.13, r.f(2.0, 3.4), D / 2 + 0.3], [XB[2] - 0.5 + i * 0.13, r.f(2.0, 3.4), D / 2 + 0.3], 1, 1.1);
    rampouchy(g, r, [-W / 2, 1.5, D / 2 + 0.08], [W / 2, 1.5, D / 2 + 0.08], 18, 0.5);
    g.pop();
    // zádveří a schody podél zdi
    const zp = ZC + D / 2 + 0.55;
    g.push().t(XB[1] - 0.42, Y0 - 0.06, zp);
    kv(g, 0, -0.12, 0, 1.5, 0.14, 1.16, DR, { b: 0.02 });
    for (const [x, z] of [
      [-0.62, 0.45],
      [0.62, 0.45]
    ])
      nos(g, [x, -1.66, z], [x, -0.1, z], 0.12, 0.12, DR);
    bouda(g, 1.36, 1.98, 1.06, DR);
    strana(g, 1.36, 1.06, 0, g =>
      g.at(0, 0.85, 0.03, g => okno(g, r, 0.5, 0.5, { sv: on, nx: 2, ny: 1, hl: 0.02, ram: BI, t: 0.05, parapet: null }))
    );
    strana(g, 1.36, 1.06, 1, g => {
      pn(g, [-0.36, 0.02, 0.03], [0.36, 0.02, 0.03], [0.36, 1.72, 0.03], [-0.36, 1.72, 0.03], 4, 1, p =>
        dk('#4f6f74', 0.8 + 0.3 * nz(Math.floor(p[2] * 6), 2))
      );
      for (const y of [0.4, 1.35]) nos(g, [-0.32, y, 0.045], [0.32, y, 0.045], 0.03, 0.09, '#2f4246');
      g.at(0.26, 0.9, 0.05, g => g.box(0.04, 0.14, 0.05, '#1c1917'));
      svitidlo(g, 0, 1.86, 0.12, 0.09, '#ffc070', on);
    });
    pn(g, [-0.82, 1.92, 0.66], [0.86, 1.92, 0.66], [0.86, 2.4, -0.55], [-0.82, 2.4, -0.55], 4, 2, PLR, { both: true });
    g.pop();
    {
      const xa = XB[1] + 0.34,
        n = 7;
      for (const z of [zp - 0.42, zp + 0.42]) {
        nos(g, [xa, Y0 - 0.1, z], [xa + 2.05, 0.02, z], 0.07, 0.2, DR);
        nos(g, [xa + 0.04, Y0 + 0.75, z], [xa + 2.0, 0.95, z], 0.06, 0.07, DR);
        for (const t of [0.35, 0.97])
          nos(g, [xa + 2.05 * t, (Y0 - 0.1) * (1 - t), z], [xa + 2.05 * t, (Y0 - 0.1) * (1 - t) + 0.95, z], 0.06, 0.06, DR);
      }
      for (let i = 0; i < n; i++)
        if (i != 4)
          kv(g, xa + ((i + 0.6) / n) * 2.05, (Y0 - 0.12) * (1 - (i + 0.6) / n), zp, 0.28, 0.05, 0.86, dk('#8a7252', r.f(0.75, 1.1)), { plain: true });
    }
    // zateplená trubka z podlahy do země
    pipe(
      g,
      crv(
        [
          [-3.0, 1.45, ZC + 0.9],
          [-3.0, 0.9, ZC + 1.0],
          [-3.1, 0.45, ZC + 1.7],
          [-3.6, 0.4, ZC + 2.5]
        ],
        9
      ),
      0.17,
      p => (Math.floor(p[1] * 7 + p[2] * 7) % 2 ? C('#9a958a') : C('#7d786e')),
      { seg: 7, cap: true }
    );
  },
  kly(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZU = zatek('#6d6865', { s, k: 0.45, f: 1.6 }),
      BR = (p: V3): C3 => mx('#7a5a34', '#3f6a5c', 0.7 * sst(0.5, 0.75, nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4))),
      KEL = (p: V3): C3 => {
        const q = nz2(p[0] * 2.2 + s, p[1] * 1.1, p[2] * 2.2);
        return mx(mx('#e3d4ac', '#b08d58', sst(0.42, 0.75, q)), '#5e4327', 0.85 * sst(1.6, 0.95, p[1]) * (0.5 + 0.5 * q));
      };
    kv(g, 0, 0, 0, 2.94, 0.2, 1.94, ZU, { b: 0.04, top: zatek('#7d7874', { s, k: 0.3 }) });
    kv(g, 0, 0.2, 0, 2.4, 0.22, 1.5, ZU, { b: 0.04 });
    kv(g, 0, 0.42, 0, 1.75, 0.52, 0.98, ZU, { b: 0.06 });
    // kly: spirálou ven, nahoru a zase k sobě, špičky se kříží
    for (const q of [-1, 1]) {
      const P = crv(
          [
            [q * 0.42, 0.8, 0.02],
            [q * 0.8, 1.02, 0.1 + 0.05 * q],
            [q * 1.14, 1.55, 0.12],
            [q * 1.23, 2.25, 0.05],
            [q * 1.04, 2.98, -0.02 + q * 0.08],
            [q * 0.54, 3.56, q * 0.17],
            [q * -0.16, 3.92, q * 0.2]
          ],
          22
        ),
        R = P.map((_, i) => lp(0.265, 0.03, (i / 22) ** 1.3));
      pipe(g, P, R, KEL, { seg: 10, j: 0.02 });
      // praskliny po délce a bronzové objímky
      for (let k = 0; k < 4; k++) {
        const a = Math.floor(r.f(3, 9)),
          f = r.f(0.2, 1.4),
          n = Math.floor(r.f(4, 8));
        pipe(
          g,
          P.slice(a, a + n).map((p, i) => add(p, nrm([Math.cos(f) * 0.4 * q, Math.sin(f) * 0.5, 0.9]), R[a + i] * 0.93)),
          0.018,
          '#4a3420',
          { seg: 3 }
        );
      }
      for (const i of [1, 9]) {
        const a = P[i],
          b = P[i + 1];
        pipe(g, [add(a, sub(b, a), -0.25), add(a, sub(b, a), 0.8)], R[i] * 1.13, BR, { seg: 10, cap: true });
      }
      pipe(g, [P[21], P[22], add(P[22], sub(P[22], P[21]), 0.25)], [0.05, 0.04, 0.0], BR, { seg: 7 });
    }
    // provazy se stužkami mezi kly
    const ST = ['#a83a2a', '#3f6f8a', '#d9cfb6', '#c79a3e', '#4f7a55', '#a83a2a', '#d9cfb6'];
    for (const [y, x, z, pr, n] of [
      [2.62, 1.1, 0.1, 0.42, 9],
      [1.86, 1.08, 0.2, 0.3, 8]
    ]) {
      lano(g, [-x, y, z], [x, y, z], pr, 0.018, '#6a5a44', 10);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.7) / (n + 0.4),
          X = lp(-x, x, t),
          Y = y - pr * 4 * t * (1 - t),
          L = r.f(0.3, 0.55),
          v = r.f(-0.1, 0.1),
          c = ST[(i * 3 + Math.round(y)) % ST.length];
        q4(
          g,
          [X - 0.05, Y - L * 0.5, z + 0.03 + v],
          [X + 0.05, Y - L * 0.5, z + 0.03 + v],
          [X + 0.045, Y, z],
          [X - 0.045, Y, z],
          dk(c, 0.9),
          dk(c, 0.9),
          c,
          c
        );
        q4(
          g,
          [X - 0.05 + v, Y - L, z + v * 0.4],
          [X + 0.05 + v, Y - L, z + v * 0.4],
          [X + 0.05, Y - L * 0.5, z + 0.03 + v],
          [X - 0.05, Y - L * 0.5, z + 0.03 + v],
          dk(c, 0.6),
          dk(c, 0.6),
          dk(c, 0.9),
          dk(c, 0.9)
        );
      }
    }
    // bronzový mamut na podstavci
    g.push().t(-0.04, 0.47, 0.575).s(0.46, 0.46, 1);
    ext(
      g,
      [
        [-0.9, 0],
        [-0.88, 0.45],
        [-1.0, 0.62],
        [-0.86, 0.86],
        [-0.4, 0.88],
        [-0.1, 0.98],
        [0.2, 0.9],
        [0.42, 1.0],
        [0.66, 0.94],
        [0.8, 0.7],
        [0.84, 0.4],
        [0.96, 0.12],
        [1.12, 0.1],
        [1.0, 0.02],
        [0.84, 0.06],
        [0.7, 0.3],
        [0.62, 0.42],
        [0.5, 0.36],
        [0.48, 0],
        [0.26, 0],
        [0.24, 0.26],
        [-0.36, 0.26],
        [-0.4, 0],
        [-0.62, 0],
        [-0.6, 0.24],
        [-0.68, 0.24],
        [-0.7, 0]
      ],
      0.09,
      '#c7a25c',
      '#6a4c26'
    );
    pipe(
      g,
      crv(
        [
          [0.74, 0.34, 0.03],
          [0.96, 0.24, 0.05],
          [1.18, 0.34, 0.05],
          [1.22, 0.52, 0.04]
        ],
        6
      ),
      0.045,
      '#d9c89c',
      { seg: 5 }
    );
    g.pop();
    // misky s ohněm
    for (const x of [-1.05, 1.05]) {
      g.push().t(x, 0.2, 0.6);
      rot(
        g,
        [
          [0.1, 0],
          [0.08, 0.14],
          [0.2, 0.26],
          [0.24, 0.36],
          [0.19, 0.36],
          [0.1, 0.28]
        ],
        BR,
        { seg: 9 }
      );
      if (on) (g.push().t(0, 0.28, 0), fire(g, r, 0.13, 0.36, 5), g.pop());
      g.pop();
    }
    // odštíplý roh a kameny
    debris(g, r, 7, 1.3, 0.85, 0.16, ['#6d6865', '#55514e'], 0.2);
  },
  jerab(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZL = worn('#c8973a', 0.4, { s, f: 0.9, low: 2.5 }),
      ZT = worn('#b0812e', 0.44, { s: s + 5, f: 1.2 }),
      SE = worn('#5d6468', 0.42, { s: s + 9, f: 1.2 }),
      SR = worn('#c08f38', 0.4, { s: s + 13, f: 1 }),
      TM = '#35322e';
    // koleje a podvozky
    for (const z of [-3.35, 3.35]) {
      kv(g, 0, 0, z, 8.96, 0.12, 0.9, zatek('#7d776b', { s }), { b: 0.02 });
      nos(g, [-4.48, 0.17, z], [4.48, 0.17, z], 0.09, 0.12, '#6b4a38', { n: 6, e: -0.2 });
      for (const x of [-3.55, 3.55]) {
        kv(g, x, 0.42, z, 1.75, 0.42, 0.44, ZL, { b: 0.05 });
        for (const q of [-0.55, 0.55]) valec(g, [x + q, 0.42, z - 0.16], [x + q, 0.42, z + 0.16], 0.21, TM, 10);
        kv(g, x + Math.sign(x) * 0.8, 0.3, z, 0.12, 0.3, 0.5, '#8f3a26', { plain: true });
      }
    }
    // portál: čtyři rozkročené nohy, příčle, kruhová hlava
    const N = (x: number, z: number, t: number): V3 => [lp(x * 3.55, x * 1.35, t), lp(0.84, 6.5, t), lp(z * 3.35, z * 1.3, t)];
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        nos(g, N(x, z, 0), N(x, z, 0.45), 0.66, 0.66, ZL, { n: 3, up: [x, 0, 0] });
        nos(g, N(x, z, 0.45), N(x, z, 1), 0.56, 0.56, ZL, { n: 4, up: [x, 0, 0] });
      }
    for (const t of [0.42]) {
      for (const z of [-1, 1]) nos(g, N(-1, z, t), N(1, z, t), 0.4, 0.46, ZL, { n: 5 });
      for (const x of [-1, 1]) nos(g, N(x, -1, t), N(x, 1, t), 0.4, 0.46, ZL, { n: 5 });
    }
    for (const x of [-1, 1])
      (nos(g, N(x, -1, 0.44), N(x, 1, 0.98), 0.12, 0.14, ZT, { cap: false }), nos(g, N(x, 1, 0.44), N(x, -1, 0.98), 0.12, 0.14, ZT, { cap: false }));
    rot(
      g,
      [
        [1.6, 6.2],
        [2.05, 6.4],
        [2.05, 6.95],
        [1.5, 7.0],
        [1.5, 7.3]
      ],
      ZL,
      { seg: 18 }
    );
    rot(
      g,
      [
        [1.6, 6.2],
        [0, 6.2]
      ],
      '#1d1a17',
      { seg: 18, flip: true }
    );
    rot(
      g,
      [
        [2.7, 6.86],
        [2.7, 6.94],
        [1.4, 6.94]
      ],
      SE,
      { seg: 18, flat: true }
    );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        b = ((i + 1) / 14) * TAU;
      nos(g, [Math.cos(a) * 2.66, 6.94, Math.sin(a) * 2.66], [Math.cos(a) * 2.66, 7.85, Math.sin(a) * 2.66], 0.05, 0.05, TM, { cap: false });
      if (i != 3)
        nos(g, [Math.cos(a) * 2.66, 7.85, Math.sin(a) * 2.66], [Math.cos(b) * 2.66, 7.85, Math.sin(b) * 2.66], 0.045, 0.045, TM, { cap: false });
    }
    zebrik(g, add(N(1, 1, 0.02), [0.1, 0, 0.42]), add(N(1, 1, 0.97), [0.05, 0, 0.42]), 0.42, 17, TM, nrm([1, 0, 0]), 0.045);
    svitidlo(g, 0, 6.05, 0, 0.24, '#ffc27a', on);
    // otočná část: osa ramene doprava dozadu, aby byl jeřáb vidět z profilu
    g.push().ry(0.745);
    rot(
      g,
      [
        [1.5, 7.3],
        [1.62, 7.32],
        [1.62, 7.5]
      ],
      TM,
      { seg: 16 }
    );
    kv(g, -0.75, 7.5, 0, 4.5, 0.26, 2.5, SE, { b: 0.03 });
    // strojovna z vlnitého plechu, protizávaží
    g.push().t(-1.45, 7.76, 0);
    krabice(g, 3.1, 2.3, 0, 2.0, SR, {
      krok: 0.62,
      cx: [[-0.9, -0.3, 0.4, 1.0], [], [-0.9, -0.3, 0.4, 1.0], []],
      cy: [0.95, 1.5],
      dira: (S, x, y) => S % 2 == 0 && y > 0.95 && y < 1.5 && ((x > -0.9 && x < -0.3) || (x > 0.4 && x < 1.0))
    });
    for (const S of [0, 2])
      strana(g, 3.1, 2.3, S, g => {
        for (const x of [-0.6, 0.7])
          g.at(x, 0.95, 0, g => okno(g, r, 0.6, 0.55, { sv: on && x > 0, nx: 2, ny: 1, hl: 0.08, t: 0.05, ram: TM, parapet: null }));
        for (let i = 0; i < 6; i++) spara(g, [-1.5 + i * 0.6, 0, 0.012], [-1.5 + i * 0.6, 2, 0.012], 0.05, '#6a4a22');
      });
    kv(g, 0, 2.0, 0, 3.3, 0.12, 2.5, worn('#6a5a40', 0.45, { s, f: 1.4 }), { b: 0.02 });
    kv(g, -0.6, 2.12, 0.3, 0.7, 0.4, 0.7, SE, { b: 0.03 });
    g.pop();
    kv(g, -3.35, 7.62, 0, 0.8, 1.5, 2.2, zatek('#8d887b', { s: s + 4 }), { b: 0.06 });
    // kabina na boku otoče
    g.push().t(1.55, 7.55, 1.0);
    kv(g, 0, 0, 0, 1.25, 0.72, 1.05, SE, { b: 0.05 });
    kv(g, 0, 1.62, 0, 1.4, 0.12, 1.2, ZT, { b: 0.03 });
    for (const [x, z] of [
      [-0.58, -0.48],
      [0.58, -0.48],
      [0.62, 0.48],
      [-0.58, 0.48]
    ])
      nos(g, [x, 0.7, z], [x, 1.65, z], 0.08, 0.08, SE);
    {
      const [c, e] = zar('#ffb45c', 0.55),
        q = (a: V3, b: V3) =>
          q4(
            g,
            [a[0], 0.72, a[2]],
            [b[0], 0.72, b[2]],
            [b[0], 1.62, b[2]],
            [a[0], 1.62, a[2]],
            on ? dk(c, 0.5) : '#26343b',
            undefined,
            on ? c : '#6d8088',
            undefined,
            on ? e : -0.9
          );
      q([-0.56, 0, 0.47], [0.6, 0, 0.47]);
      q([0.6, 0, 0.47], [0.57, 0, -0.47]);
      q([0.57, 0, -0.47], [-0.56, 0, -0.47]);
    }
    g.pop();
    // věž a výložník se zobcem
    const T0 = roh(-1.0, 0.9, -0.85, 0.85, 9.7),
      T1 = roh(-1.05, -0.65, -0.4, 0.4, 14.4);
    mriz(g, mezi(T0, T1), 4, 0.17, 0.12, ZL, { vzor: 'X', chybi: (i, k) => i == 0 && k == 2 });
    kv(g, -0.85, 14.35, 0, 0.75, 0.3, 1.0, ZT, { b: 0.04 });
    for (const z of [-0.3, 0.3]) valec(g, [-0.7, 14.85, z - 0.06], [-0.7, 14.85, z + 0.06], 0.3, TM, 12);
    const rez = (x: number, y: number, w: number, h: number, nx: number, ny: number): V3[] => [
        [x - nx * h, y - ny * h, w],
        [x + nx * h, y + ny * h, w],
        [x + nx * h, y + ny * h, -w],
        [x - nx * h, y - ny * h, -w]
      ],
      B0: V2 = [1.0, 8.4],
      B1: V2 = [5.0, 17.3],
      bl = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]),
      n1: V2 = [(B1[1] - B0[1]) / bl, -(B1[0] - B0[0]) / bl],
      M: V2 = [lp(B0[0], B1[0], 0.42), lp(B0[1], B1[1], 0.42)];
    mriz(g, mezi(rez(B0[0], B0[1], 0.62, 0.12, ...n1), rez(M[0], M[1], 0.52, 0.52, ...n1)), 5, 0.15, 0.1, ZL, { vzor: 'Z' });
    mriz(g, mezi(rez(M[0], M[1], 0.52, 0.52, ...n1), rez(B1[0], B1[1], 0.3, 0.16, ...n1)), 7, 0.14, 0.1, ZL, {
      vzor: 'Z',
      chybi: (i, k) => k == 3 && i == 0
    });
    // zobec: ocas nahoře vzadu, čumák vpředu
    const OC: V2 = [3.5, 19.3],
      CU: V2 = [6.75, 16.8];
    for (const z of [-1, 1]) {
      nos(g, [OC[0], OC[1], z * 0.2], [CU[0], CU[1] + 0.12, z * 0.16], 0.12, 0.18, ZL, { n: 5 });
      nos(g, [OC[0], OC[1], z * 0.2], [B1[0], B1[1], z * 0.3], 0.13, 0.16, ZL, { n: 3 });
      nos(g, [B1[0], B1[1], z * 0.3], [CU[0], CU[1], z * 0.16], 0.13, 0.17, ZL, { n: 3 });
      for (const [t, q] of [
        [0.3, 0.45],
        [0.52, 0.2],
        [0.72, 0.62]
      ] as V2[]) {
        const a: V2 = [lp(OC[0], CU[0], t), lp(OC[1], CU[1], t)],
          b: V2 = t < 0.4 ? [lp(OC[0], B1[0], 0.6), lp(OC[1], B1[1], 0.6)] : [lp(B1[0], CU[0], q), lp(B1[1], CU[1], q)];
        nos(g, [a[0], a[1], z * 0.18], [b[0], b[1], z * 0.22], 0.08, 0.1, ZT, { cap: false });
      }
      // táhla k věži
      nos(g, [OC[0], OC[1], z * 0.16], [-0.7, 14.75, z * 0.3], 0.08, 0.1, ZT, { n: 2 });
    }
    for (const t of [0.05, 0.35, 0.65, 0.95])
      nos(g, [lp(OC[0], CU[0], t), lp(OC[1], CU[1], t), -0.2], [lp(OC[0], CU[0], t), lp(OC[1], CU[1], t), 0.2], 0.07, 0.09, ZT, { cap: false });
    kv(g, OC[0] - 0.1, OC[1] - 0.25, 0, 0.5, 0.42, 0.56, TM, { b: 0.04 });
    valec(g, [CU[0], CU[1], -0.1], [CU[0], CU[1], 0.1], 0.32, TM, 12);
    svitidlo(g, OC[0], OC[1] + 0.42, 0, 0.19, '#ff1c0c', on, 1.2);
    svitidlo(g, CU[0] + 0.05, CU[1] + 0.48, 0, 0.13, '#ff1c0c', on, 1.1);
    // lana a drapák
    for (const z of [-0.14, 0.14]) lano(g, [CU[0] + 0.28, CU[1], z * 0.6], [CU[0] + 0.28, 8.5, z * 1.6], 0, 0.035, '#1a1816', 1);
    lano(g, [-0.7, 15.1, 0.1], [OC[0], OC[1] - 0.1, 0.1], 0.2, 0.03, '#1a1816', 4);
    g.push()
      .t(CU[0] + 0.28, 6.4, 0)
      .s(0.78, 0.9, 0.78);
    kv(g, 0, 2.1, 0, 0.9, 0.34, 0.5, TM, { b: 0.05 });
    kv(g, 0, 1.15, 0, 1.0, 0.25, 0.4, ZT, { b: 0.04 });
    for (const q of [-1, 1]) {
      for (const z of [-0.2, 0.2]) nos(g, [q * 0.36, 2.15, z], [q * 0.82, 1.0, z], 0.08, 0.1, ZT);
      g.push().ry(q > 0 ? 0 : PI);
      ext(
        g,
        [
          [0.03, 0.0],
          [0.42, 0.06],
          [0.82, 0.42],
          [0.92, 1.02],
          [0.12, 1.15]
        ],
        0.02,
        SE,
        SE
      );
      (g.push().t(0, 0, 0.36),
        ext(
          g,
          [
            [0.03, 0.0],
            [0.42, 0.06],
            [0.82, 0.42],
            [0.92, 1.02],
            [0.12, 1.15]
          ],
          0.03,
          SE,
          SE
        ),
        g.pop());
      (g.push().t(0, 0, -0.36),
        ext(
          g,
          [
            [0.03, 0.0],
            [0.42, 0.06],
            [0.82, 0.42],
            [0.92, 1.02],
            [0.12, 1.15]
          ],
          0.03,
          SE,
          SE
        ),
        g.pop());
      for (const [a, b] of [
        [
          [0.03, 0],
          [0.42, 0.06]
        ],
        [
          [0.42, 0.06],
          [0.82, 0.42]
        ],
        [
          [0.82, 0.42],
          [0.92, 1.02]
        ]
      ] as [V2, V2][])
        q4(g, [a[0], a[1], -0.37], [b[0], b[1], -0.37], [b[0], b[1], 0.37], [a[0], a[1], 0.37], '#4d4a45', '#6b5a48', '#6b5a48', '#4d4a45');
      g.pop();
    }
    g.pop();
    g.pop();
  },
  vrak_lode(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      NA = -0.23,
      cn = Math.cos(NA),
      sn = Math.sin(NA),
      PT = 0.045,
      YO = -0.62,
      ZO = 0.62,
      // naklonění celé lodi: kolem podélné osy a příď nahoru
      R = (p: V3): V3 => {
        const y = p[1] * cn - p[2] * sn,
          z = p[1] * sn + p[2] * cn;
        return [p[0] * Math.cos(PT) - y * Math.sin(PT), p[0] * Math.sin(PT) + y * Math.cos(PT) + YO, z + ZO];
      },
      Hd = (t: number) => 4.15 + 1.35 * sst(0.35, 1, t) + 0.55 * sst(-0.5, -1, t),
      Bd = (t: number) => 2.5 * (t < -0.5 ? lp(0.74, 1, sst(-1, -0.5, t)) : t > 0.15 ? Math.sqrt(Math.max(0, 1 - ((t - 0.15) / 0.85) ** 2.3)) : 1),
      ex = (t: number) => (t > 0.1 ? lp(0.16, 0.75, sst(0.1, 0.95, t)) : lp(0.16, 0.5, sst(-0.4, -1, t))),
      TR = (t: number, v: number, q = 1, k = 0): V3 => {
        const x = t * 8.75 - (t > 0.5 ? (1 - v) * 1.5 * sst(0.5, 1, t) : 0) + (t < -0.6 ? (1 - v) * 1.4 * sst(-0.6, -1, t) : 0);
        return [x, v * Hd(t), q * Math.max(0.03, Bd(t) * v ** ex(t) + k)];
      },
      zem = (p: V3): V3 => [p[0], Math.max(p[1], -0.04), p[2]],
      BOK = (p: V3, u: number, v: number): C3 => {
        const a = nz2(p[0] * 0.9 + s, p[1] * 0.14, 3 + s),
          b = nz2(p[0] * 1.5 + s, p[1] * 1.5, 8),
          base = v < 0.43 ? '#8a3626' : v < 0.475 ? '#cbbfa2' : '#2f4048';
        let c = mx(dk(base, 0.75 + 0.5 * b), '#7a4226', 0.92 * sst(0.52, 0.72, a));
        c = mx(c, '#3a2118', 0.6 * sst(0.62, 0.8, b));
        return v < 0.2 ? mx(c, '#2f2a24', 0.4) : c;
      },
      DIR = (u: number, v: number) => Math.hypot((u - 0.63) / 0.1, (v - 0.47) / 0.27) + (nz(u * 40 + s, v * 11) - 0.5) * 0.75 < 1,
      nu = 42,
      VV = [0, 0.08, 0.2, 0.32, 0.43, 0.432, 0.475, 0.477, 0.6, 0.72, 0.86, 1];
    for (const q of [1, -1])
      patch(
        g,
        nu,
        VV.length - 1,
        (u, v) => zem(R(TR((q > 0 ? u : 1 - u) * 2 - 1, VV[Math.round(v * (VV.length - 1))], q))),
        (p, u, v) => BOK(p, u, VV[Math.round(v * (VV.length - 1))]),
        { hole: q > 0 ? (i, k) => DIR((i + 0.5) / nu, (VV[k] + VV[k + 1]) / 2) : undefined, j: 0.05 }
      );
    // zrcadlo zádě
    patch(
      g,
      6,
      6,
      (u, v) => {
        const p = TR(-1, v);
        return zem(R([p[0], p[1], lp(-p[2], p[2], u)]));
      },
      (p, _, v) => BOK(p, 0, v)
    );
    // vnitřek díry: žebra a teplo ohně, který v trupu někdo udržuje
    const [oc, oe] = zar('#ff7a24', 0.42);
    patch(
      g,
      9,
      6,
      (u, v) => {
        const t = lp(-0.05, 0.55, u),
          p = TR(t, lp(0.12, 0.9, v));
        return R([p[0], p[1], p[2] - 1.9]);
      },
      (_, u, v) =>
        on
          ? mx(
              mx(dk('#ffc25a', 0.3), oc, sst(0, 0.25, Math.hypot(u - 0.52, (v - 0.12) * 0.7))),
              '#070403',
              sst(0.12, 0.55, Math.hypot(u - 0.52, (v - 0.12) * 0.7))
            )
          : C('#0f0d0b'),
      { e: on ? oe : 0, j: 0 }
    );
    for (let i = 0; i < 6; i++) {
      const t = lp(0.05, 0.47, i / 5);
      let p0 = R(TR(t, 0.1, 1, -0.1));
      for (let k = 1; k <= 6; k++) {
        const p1 = R(TR(t, 0.1 + k * 0.14, 1, -0.1));
        if (!(i == 3 && k > 2)) nos(g, p0, p1, 0.12, 0.24, worn('#5e3524', 0.5, { s, f: 2 }), { up: [0, 0, 1], cap: false });
        p0 = p1;
      }
    }
    // vyhrnuté plechy kolem díry
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + r.f(-0.2, 0.2),
        u = 0.63 + Math.cos(a) * 0.1,
        v = 0.47 + Math.sin(a) * 0.27,
        p = R(TR(u * 2 - 1, v)),
        q = R(TR((0.63 + Math.cos(a) * 0.066) * 2 - 1, 0.47 + Math.sin(a) * 0.17, 1, r.f(0.1, 0.42))),
        w = 0.32;
      t3(
        g,
        [p[0] - w * Math.sin(a), p[1] + w * Math.cos(a), p[2] + 0.02],
        q,
        [p[0] + w * Math.sin(a), p[1] - w * Math.cos(a), p[2] + 0.02],
        '#7a4226',
        '#a05a34',
        '#54301f'
      );
    }
    // příď: jméno lodi (jedno písmeno se drží za roh), kotva s řetězem
    const naB = (x: number, y: number, k = 0.05): V3 => {
      let t = x / 8.75;
      t += (Math.max(0, 1 - y / Hd(t)) * 1.5 * sst(0.5, 1, t)) / 8.75;
      return R(TR(t, y / Hd(t), 1, k));
    };
    napis(g, 'ЗАРЯ', 0.85, p => dk('#d6cdb4', 0.7 + 0.45 * nz(p[0] * 3 + s, p[1] * 3)), {
      t: 0.17,
      gap: 1.7,
      n: 2,
      f: (x, y) => naB(5.35 + x, 3.35 + y + (x > 0.45 && x < 0.99 ? -0.12 + (x - 0.7) * 0.25 : 0))
    });
    {
      const k = naB(6.9, 3.2, 0.12),
        TMK = '#2a2623';
      pipe(g, [add(k, [0, 0.55, -0.1]), k], 0.05, TMK, { seg: 5 });
      nos(g, k, add(k, [0, -0.95, 0.02]), 0.1, 0.1, TMK);
      for (const q of [-1, 1]) nos(g, add(k, [0, -0.95, 0.02]), add(k, [q * 0.36, -0.68, 0.05]), 0.1, 0.12, TMK);
      nos(g, add(k, [-0.24, -0.14, 0.02]), add(k, [0.24, -0.14, 0.02]), 0.07, 0.07, TMK);
    }
    // paluba a všechno na ní v náklonu lodi
    const M = new THREE.Matrix4().makeRotationZ(PT).multiply(new THREE.Matrix4().makeRotationX(NA));
    M.setPosition(0, YO, ZO);
    g.push();
    g.M.multiply(M);
    const PA = (p: V3): C3 => mx(dk('#6b5844', 0.7 + 0.5 * nz(p[0] * 1.2 + s, p[2] * 5)), '#7a4226', 0.5 * sst(0.5, 0.75, nz2(p[0] + s, p[2]))),
      Yd = (t: number) => Hd(t) - 0.62;
    patch(
      g,
      22,
      3,
      (u, v) => {
        const t = lp(-0.99, 0.95, u),
          b = Math.max(0.03, Bd(t) * (Yd(t) / Hd(t)) ** ex(t) - 0.04);
        return [t * 8.75, Yd(t), lp(b, -b, v)];
      },
      PA
    );
    for (const q of [1, -1])
      pipe(
        g,
        Array.from({ length: 25 }, (_, i) => {
          const p = TR(lp(-1, 0.985, i / 24), 1, q);
          return [p[0], p[1] + 0.02, p[2]] as V3;
        }),
        0.075,
        '#8b8676',
        { seg: 4 }
      );
    // nástavba: dvě patra, můstek s okny dopředu
    const BI = worn('#cfc9b8', 0.36, { s: s + 4, f: 1.2 }),
      Y1 = 3.55;
    g.push().t(-4.75, 0, 0);
    const o1 = [-1.45, -0.5, 0.5, 1.45];
    krabice(g, 4.1, 3.5, Y1, Y1 + 2.15, BI, {
      krok: 0.6,
      cx: [o1.flatMap(x => [x - 0.24, x + 0.24]), [-0.95, -0.45, 0.45, 0.95], o1.flatMap(x => [x - 0.24, x + 0.24]), []],
      cy: [Y1 + 0.95, Y1 + 1.45],
      dira: (S, x, y) =>
        y > Y1 + 0.95 && y < Y1 + 1.45 && (S % 2 ? S == 1 && Math.abs(Math.abs(x) - 0.7) < 0.25 : o1.some(q => Math.abs(q - x) < 0.24))
    });
    for (const S of [0, 1, 2])
      strana(g, 4.1, 3.5, S, g =>
        (S == 1 ? [-0.7, 0.7] : o1).forEach((x, i) =>
          g.at(x, Y1 + 0.95, 0, g =>
            okno(g, r, 0.48, 0.5, { sv: on && i % 3 == 1, nx: 1, ny: 1, hl: 0.08, ram: '#7a7466', t: 0.05, parapet: null, rozbite: i == 2 })
          )
        )
      );
    kv(g, 0.1, Y1 + 2.15, 0, 4.5, 0.12, 3.9, worn('#8f8a7a', 0.4, { s, f: 1.4 }), { b: 0.02 });
    zabradli(
      g,
      [
        [-2.1, Y1 + 2.27, 1.9],
        [2.3, Y1 + 2.27, 1.9],
        [2.3, Y1 + 2.27, -1.9]
      ],
      0.75,
      '#a39d8c',
      { r, krok: 0.95, tl: 0.045 }
    );
    g.push().t(0.65, Y1 + 2.27, 0);
    const o2 = [-0.85, 0, 0.85];
    krabice(g, 2.3, 2.9, 0, 1.85, BI, {
      krok: 0.55,
      cx: [[-0.9, -0.1, 0.1, 0.9], o2.flatMap(x => [x - 0.36, x + 0.36]), [-0.9, -0.1, 0.1, 0.9], []],
      cy: [0.8, 1.45],
      dira: (S, x, y) => y > 0.8 && y < 1.45 && (S == 1 ? o2.some(q => Math.abs(q - x) < 0.36) : S % 2 == 0 && Math.abs(Math.abs(x) - 0.5) < 0.4)
    });
    strana(g, 2.3, 2.9, 1, g =>
      o2.forEach((x, i) =>
        g.at(x, 0.8, 0, g =>
          okno(g, r, 0.72, 0.65, { sv: on && i != 1, nx: 1, ny: 1, hl: 0.08, ram: '#5a564c', t: 0.05, parapet: null, rozbite: i == 1 })
        )
      )
    );
    for (const S of [0, 2])
      strana(g, 2.3, 2.9, S, g =>
        [-0.5, 0.5].forEach((x, i) =>
          g.at(x, 0.8, 0, g =>
            okno(g, r, 0.8, 0.65, { sv: on && i == 0, nx: 1, ny: 1, hl: 0.08, ram: '#5a564c', t: 0.05, parapet: null, rozbite: i == 1 })
          )
        )
      );
    kv(g, 0.08, 1.85, 0, 2.7, 0.12, 3.2, worn('#8f8a7a', 0.4, { s, f: 1.4 }), { b: 0.02 });
    // stěžeň s radarem, naváděcí světla
    nos(g, [-0.2, 1.95, 0], [-0.2, 3.35, 0], 0.13, 0.13, BI);
    nos(g, [-0.2, 2.9, -0.75], [-0.2, 2.9, 0.75], 0.07, 0.07, BI);
    (g.push().t(-0.2, 3.35, 0).ry(0.6).rz(0.12), kv(g, 0, 0, 0, 1.25, 0.16, 0.12, '#6b675c', { b: 0.02 }), g.pop());
    svitidlo(g, -0.2, 3.0, 0.75, 0.1, '#ff1c0c', on, 1);
    g.pop();
    // komín s pruhem
    g.push()
      .t(-1.35, Y1 + 2.2, 0)
      .rz(0.1);
    g.push().s(1.25, 1, 0.8);
    rot(
      g,
      [
        [0.62, 0],
        [0.6, 0.7],
        [0.6, 0.71],
        [0.58, 1.25],
        [0.58, 1.26],
        [0.56, 1.75],
        [0.62, 1.8],
        [0.62, 1.9],
        [0.48, 1.86],
        [0.45, 1.5]
      ],
      p => (p[1] > 0.705 && p[1] < 1.255 ? worn('#a83a26', 0.3, { s, f: 2 })(p) : worn('#4d4c47', 0.42, { s, f: 2 })(p)),
      { seg: 14 }
    );
    g.pop();
    g.pop();
    // záchranný člun visí za jeden závěs
    g.push()
      .t(-0.6, Y1 + 2.55, 1.95)
      .rz(-0.42);
    patch(
      g,
      8,
      4,
      (u, v) => {
        const t = u * 2 - 1,
          b = 0.42 * Math.sqrt(1 - Math.abs(t) ** 2.4);
        return [t * 1.05, -0.36 * Math.sin(v * PI) - 0.02 + 0.1 * t * t, b * Math.cos(v * PI)];
      },
      worn('#c0642e', 0.3, { s, f: 2 }),
      { both: true }
    );
    g.pop();
    for (const x of [-1.5, 0.25])
      pipe(
        g,
        crv(
          [
            [x, Y1 + 2.2, 1.6],
            [x, Y1 + 3.3, 1.75],
            [x, Y1 + 3.45, 2.1]
          ],
          5
        ),
        0.045,
        '#8b8676',
        { seg: 4 }
      );
    g.pop();
    // jícen nákladu, stožár s ráhny, příďový naviják
    const yp = 3.5;
    kv(g, 3.3, yp, 0, 3.0, 0.5, 2.5, worn('#6a6256', 0.45, { s: s + 7, f: 1.5 }), { b: 0.05 });
    for (const x of [2.3, 3.3, 4.3])
      kv(g, x, yp + 0.5, x == 4.3 ? 0.35 : 0, 0.94, 0.09, 2.6, worn('#8a7a58', 0.4, { s: s + x, f: 1.5 }), { b: 0.02, ry: x == 4.3 ? 0.16 : 0 });
    const SZ = worn('#b59a5e', 0.4, { s: s + 2, f: 1.3 });
    pipe(
      g,
      [
        [0.55, yp, 0],
        [0.55, 8.1, 0]
      ],
      [0.17, 0.11],
      SZ,
      { seg: 8 }
    );
    nos(g, [0.55, 6.6, -1.3], [0.55, 6.6, 1.3], 0.1, 0.1, SZ);
    pipe(
      g,
      [
        [0.75, 4.1, 0.2],
        [4.6, 7.0, 0.75]
      ],
      [0.09, 0.06],
      SZ,
      { seg: 6 }
    );
    pipe(
      g,
      [
        [0.75, 4.1, -0.2],
        [4.9, 5.6, -1.3]
      ],
      [0.09, 0.06],
      SZ,
      { seg: 6 }
    );
    lano(g, [0.55, 8.0, 0], [4.55, 6.95, 0.74], 0.1, 0.024, '#1d1b19', 4);
    lano(g, [0.55, 8.0, 0], [8.3, 5.4, 0], 0.25, 0.024, '#1d1b19', 6);
    lano(g, [0.55, 8.0, 0], [-3.1, 7.7, 0], 0.2, 0.024, '#1d1b19', 5);
    lano(g, [4.6, 7.0, 0.75], [4.62, 5.0, 1.0], 0, 0.024, '#1d1b19', 1);
    g.at(4.62, 4.75, 1.0, g => g.box(0.18, 0.28, 0.12, '#2a2623'));
    g.push().t(6.4, 4.45, 0);
    kv(g, 0, 0, 0, 0.6, 0.45, 1.0, worn('#5b5852', 0.45, { s, f: 2 }), { b: 0.04 });
    for (const z of [-0.65, 0.65]) valec(g, [0, 0.32, z - 0.12], [0, 0.32, z + 0.12], 0.26, '#3a3531', 10);
    g.pop();
    zabradli(
      g,
      [
        [5.6, 4.95, 1.72],
        [7.4, 5.32, 1.02],
        [8.45, 5.5, 0.1],
        [7.4, 5.32, -1.02]
      ],
      0.7,
      '#a39d8c',
      { r, krok: 0.9, tl: 0.045 }
    );
    g.pop();
    // provazový žebřík dolů a rozlámaný led kolem trupu
    {
      const a = R([-0.9, 4.2, 2.52]),
        b: V3 = [a[0] + 0.05, 0.05, Math.min(2.9, a[2] + 0.35)];
      zebrik(g, b, a, 0.42, 12, '#8a7a5c', [1, 0, 0], 0.045);
    }
    for (let i = 0; i < (SEZ.mrzne ? 15 : 0); i++) {
      // ledové kry natlačené k trupu
      const x = -7.3 + i * 1.02 + r.f(-0.2, 0.2),
        q = r.f(0.32, 0.5);
      if (Math.abs(x + 0.85) < 0.55) continue;
      g.push()
        .t(x, r.f(0.1, 0.18), x > 5 ? 2.55 - (x - 5) * 0.5 : r.f(2.35, 2.5))
        .ry(r.f(-0.4, 0.4))
        .rx(-PI / 2 + r.f(-0.1, 0.42));
      ext(
        g,
        Array.from({ length: 6 }, (_, k) => [Math.cos((k / 6) * TAU) * q * r.f(0.9, 1.7), Math.sin((k / 6) * TAU) * q * r.f(0.7, 1.05)] as V2),
        0.15,
        mx('#a9c4d2', '#e2ecf0', r()),
        '#6f95a8',
        { e: -0.7 }
      );
      g.pop();
    }
  },
  nadrazi(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      OK = zatek('#cf9f52', { s, k: 0.42, f: 0.9, low: 1.0 }),
      BI = zatek('#dcd3bd', { s: s + 3, k: 0.4, f: 1.3 }),
      SO = zatek('#8b8577', { s: s + 5, low: 0.5 }),
      ST = worn('#5b7a66', 0.36, { s: s + 8, f: 1.1, rust: '#7d3f22' }),
      WH = 3.7,
      CX = 3.05,
      CH = 6.0;
    // nástupiště
    kv(g, 0, 0, 0, 13.96, 0.3, 5.96, SO, { b: 0.05, top: zatek('#7f7a6e', { s, k: 0.5 }) });
    for (let i = 0; i < 11; i++) if (i != 7) kv(g, -6.35 + i * 1.27, 0.3, 2.82, 1.18, 0.025, 0.2, '#b9b3a2', { plain: true });
    // křídla
    const ok = [-0.95, 0.95],
      kridlo = (q: number) => {
        const w = 3.65,
          d = 3.7;
        g.push().t(q * (CX + w / 2), 0.3, -0.85);
        krabice(g, w, d, 0, WH, OK, {
          strany: q > 0 ? [0, 1, 2] : [0, 2, 3],
          krok: 0.7,
          cx: [ok.flatMap(x => [x - 0.5, x + 0.5]), [-0.5, 0.5], ok.flatMap(x => [x - 0.5, x + 0.5]), [-0.5, 0.5]],
          cy: [0.85, 2.85],
          dira: (S, x, y) => y > 0.85 && y < 2.85 && (S % 2 ? Math.abs(x) < 0.5 : ok.some(k => Math.abs(k - x) < 0.5))
        });
        for (const S of q > 0 ? [0, 1, 2] : [0, 2, 3])
          strana(g, w, d, S, g => {
            const L = S % 2 ? d : w;
            (S % 2 ? [0] : ok).forEach((x, i) => {
              const sv = on && (q > 0 ? S == 1 || i == 0 : i == 1);
              g.at(x, 0.85, 0, g => {
                oblouk(g, 1, 2, { sv, zed: OK, lem: BI, lw: 0.17, hl: 0.2, nx: 2, ny: 3, ram: '#6a4a34', osteni: '#a89a7c', t: 0.07 });
                kv(g, 0, -0.14, 0.05, 1.3, 0.14, 0.24, BI, { b: 0.02 });
                if (!sv && q < 0)
                  for (let k = 0; k < 4; k++)
                    nos(g, [-0.56, 0.25 + k * 0.45, 0.05], [0.56, 0.3 + k * 0.45 + r.f(-0.12, 0.12), 0.05], 0.04, 0.17, dk('#75604a', r.f(0.7, 1.1)));
              });
            });
            // sokl, nárožní pilastry a římsa
            kv(g, 0, 0, 0.02, L + 0.1, 0.5, 0.14, SO, { b: 0.02 });
            for (const x of [-L / 2 + 0.16, L / 2 - 0.16]) kv(g, x, 0.5, 0.03, 0.32, WH - 0.5, 0.12, BI, { b: 0.02 });
            nos(g, [-L / 2 - 0.12, WH - 0.12, 0.1], [L / 2 + 0.12, WH - 0.12, 0.1], 0.3, 0.26, BI, { n: 4 });
            // opadaná omítka: cihly
            const ax = q < 0 && S == 0 ? -0.05 : S % 2 ? 1.25 : 0.05;
            cihly(g, r, 26, ax - 0.42, ax + 0.42, 0.55, 2.6, CIHLA, {
              w: 0.27,
              h: 0.1,
              z: 0.015,
              ok: (x, y) => Math.hypot((x - ax) / 0.42, (y - 1.5) / 1.1) + r.f(-0.2, 0.2) < 1 && (S % 2 ? true : Math.abs(x) < 0.42)
            });
          });
        // střecha: levá se propadla
        g.push().t(0, WH, 0);
        if (q < 0) {
          q4(
            g,
            [-w / 2 + 0.05, -0.15, d / 2 - 0.1],
            [w / 2, -0.15, d / 2 - 0.1],
            [w / 2, -0.15, -d / 2 + 0.1],
            [-w / 2 + 0.05, -0.15, -d / 2 + 0.1],
            '#17120e',
            '#120f0c'
          );
          for (let i = 0; i < 6; i++)
            if (i != 3)
              for (const z of [1, -1])
                nos(g, [-1.5 + i * 0.6, 0.02, z * (d / 2 + 0.1)], [-1.5 + i * 0.6 + r.f(-0.05, 0.05), 1.22, 0], 0.09, 0.13, '#4a3828', {
                  cap: false
                });
          nos(g, [-1.75, 1.22, 0], [1.8, 1.22, 0], 0.1, 0.12, '#4a3828');
        }
        g.at(0, 0.05, 0, g =>
          sedlo(g, w + 0.36, d + 0.5, 1.3, ST, {
            krok: 0.4,
            nv: 4,
            lem: '#4a4238',
            dira: (S, i, k) => q < 0 && S > 0 && Math.hypot((i - 4.2) / 2.7, (k - 1.6) / 1.8) + ((i * 7 + k * 3) % 5) * 0.07 < 1
          })
        );
        (g
          .push()
          .ry((q * PI) / 2)
          .t(0, 0, w / 2),
          stit(g, d + 0.1, 1.2, OK, 3),
          g.pop());
        kv(g, q * 0.9, 0.6, -0.8, 0.5, 1.15, 0.5, zatek('#8a4a36', { s }), { b: 0.03 });
        kv(g, q * 0.9, 1.75, -0.8, 0.64, 0.1, 0.64, '#5a554a', { plain: true });
        g.pop();
        g.pop();
      };
    kridlo(-1);
    kridlo(1);
    // střední hala: tři vysoké oblouky, štít s hodinami
    const HD = 4.5,
      HZ = -0.55;
    g.push().t(0, 0.3, HZ);
    const dv = [-1.72, 0, 1.72];
    krabice(g, CX * 2, HD, 0, CH, OK, {
      krok: 0.75,
      cx: [dv.flatMap(x => [x - 0.6, x + 0.6]), [], [], []],
      cy: [3.5],
      dira: (S, x, y) => S == 0 && y < 3.5 && dv.some(k => Math.abs(k - x) < 0.6)
    });
    strana(g, CX * 2, HD, 0, g => {
      dv.forEach((x, i) =>
        g.at(x, 0, 0, g => {
          oblouk(g, 1.2, 3.5, {
            sv: on,
            zed: OK,
            lem: BI,
            lw: 0.16,
            hl: 0.26,
            nx: 2,
            ny: 4,
            ram: '#6a4a34',
            osteni: '#a89a7c',
            t: 0.085,
            jas: i == 1 ? 1.1 : 0.85
          });
          pas(g, [-0.6, 2.15], [0.6, 2.15], 0.14, -0.2, '#6a4a34');
        })
      );
      for (const x of [-2.86, 2.86]) kv(g, x, 0, 0.04, 0.34, CH, 0.16, BI, { b: 0.02 });
      nos(g, [-CX - 0.18, CH - 0.02, 0.1], [CX + 0.18, CH - 0.02, 0.1], 0.42, 0.32, BI, { n: 7 });
      // štít
      g.push().t(0, CH + 0.12, 0.06);
      stit(g, CX * 2 + 0.2, 1.85, OK, 5);
      for (const q of [-1, 1]) nos(g, [q * (CX + 0.35), -0.02, 0.05], [0, 1.98, 0.05], 0.42, 0.24, BI, { n: 5, up: [0, 0, 1] });
      // hodiny: zastavily se, jedna ručička visí
      g.push().t(0, 0.66, 0.1);
      const [hc, he] = zar('#ffd9a0', 0.42);
      disc(g, 0.62, on ? hc : '#c9c2ae', { seg: 20, e: on ? he : 0 });
      pipe(
        g,
        Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * TAU) * 0.66, Math.sin((i / 20) * TAU) * 0.66, 0.02] as V3),
        0.085,
        '#4a3a28',
        { seg: 5 }
      );
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU,
          q = i % 3 ? 0.5 : 0.44;
        pas(g, [Math.cos(a) * q, Math.sin(a) * q], [Math.cos(a) * 0.57, Math.sin(a) * 0.57], i % 3 ? 0.05 : 0.08, 0.02, '#1d1814');
      }
      pas(g, [-0.05, -0.08], [0.2, 0.33], 0.085, 0.035, '#1d1814');
      pas(g, [0.05, 0.08], [-0.17, -0.44], 0.06, 0.045, '#1d1814');
      g.pop();
      g.pop();
    });
    strana(g, CX * 2, HD, 2, g => (g.push().t(0, CH, 0), stit(g, CX * 2 + 0.1, 1.9, OK, 4), g.pop()));
    // střecha haly kolmo ke křídlům
    g.push()
      .t(0, CH + 0.1, 0)
      .ry(PI / 2);
    sedlo(g, HD + 0.3, CX * 2 + 0.6, 1.95, ST, { krok: 0.42, nv: 5, lem: '#4a4238', dira: (S, i, k) => S > 0 && i > 6 && i < 9 && k == 2 });
    g.pop();
    // věžička se špicí a hvězdou
    g.push().t(0, CH + 1.72, -0.35);
    kv(g, 0, 0, 0, 0.86, 0.52, 0.86, BI, { b: 0.04 });
    rot(
      g,
      [
        [0.66, 0.5],
        [0.6, 0.56],
        [0.16, 0.8],
        [0.05, 1.05],
        [0.03, 1.1]
      ],
      ST,
      { seg: 8, flat: true }
    );
    g.pop();
    g.pop();
    // sloupový portikus
    const PZ = 2.28;
    kv(g, 0, 0.3, PZ - 0.1, 6.2, 0.16, 1.05, SO, { b: 0.04 });
    for (const [i, x] of [-2.62, -0.88, 0.88, 2.62].entries()) {
      g.push().t(x, 0.44, PZ);
      kv(g, 0, 0, 0, 0.72, 0.2, 0.72, BI, { b: 0.03 });
      rot(
        g,
        [
          [0.31, 0.2],
          [0.29, 1.4],
          [0.27, 2.6],
          [0.24, 3.72],
          [0.33, 3.86],
          [0.34, 3.98]
        ],
        i == 0 ? p => (nz2(p[0] * 3, p[1] * 1.4 + s, p[2] * 3) > 0.6 ? C('#8a5a40') : BI(p)) : BI,
        { seg: 13 }
      );
      kv(g, 0, 3.98, 0, 0.74, 0.14, 0.74, BI, { b: 0.02 });
      g.pop();
    }
    kv(g, 0, 4.56, PZ - 0.2, 6.35, 0.42, 1.15, BI, { b: 0.05, top: zatek('#8a8577', { s, k: 0.5 }) });
    nos(g, [-3.3, 4.92, PZ + 0.36], [3.3, 4.92, PZ + 0.36], 0.2, 0.12, BI, { n: 5 });
    // nápis na portiku, jedno písmeno se vyvrátilo
    'ВОКЗАЛ'.split('').forEach((ch, i) => {
      g.push().t(-2.15 + i * 0.86, 4.98, PZ + 0.18);
      if (i == 3) g.rz(-0.34).t(0.02, -0.02, 0.05);
      const [c, e] = zar('#ff1c0a', 0.36, 0.42);
      napis(g, ch, 0.86, on && i != 3 ? c : '#8f3324', { hl: 0.14, t: 0.125, e: on && i != 3 ? e : 0 });
      g.pop();
    });
    // lampy u vchodu, lavička, tabule odjezdů
    for (const x of [-1.75, 1.75])
      (nos(g, [x, 4.2, PZ - 0.1], [x, 4.52, PZ - 0.1], 0.03, 0.03, '#2a2623'), svitidlo(g, x, 4.08, PZ - 0.1, 0.16, '#ffc27a', on));
    for (const x of [-4.95, 5.3]) {
      for (const q of [-0.62, 0.62]) kv(g, x + q, 0.3, 1.75, 0.1, 0.42, 0.42, '#3a3a36', { plain: true });
      for (const z of [1.6, 1.75, 1.9]) kv(g, x, 0.7, z, 1.6, 0.05, 0.11, dk('#7a5a3a', r.f(0.8, 1.1)), { plain: true });
      for (const y of [0.92, 1.1]) nos(g, [x - 0.8, y, 1.52], [x + 0.8, y, 1.5], 0.04, 0.11, '#7a5a3a');
    }
    debris(g, r, 12, 1.4, 0.3, 0.2, ['#cf9f52', '#8c543a', '#a39d8e'], 0.3);
  },
  /** Táž věž pro stísněné město. */
  chladici_vez_mala(g, r, o) {
    g.push().s(9 / 14);
    DOMINANTY.chladici_vez(g, r, o);
    g.pop();
  },
  /** Hráz od břehu ke břehu: pole jsou širší a koruna vyšší než u té, která zbyla v krajině. */
  prehrada(g, r, o) {
    g.push().s(28 / 18, 1.25, 1.5);
    DOMINANTY.hraz(g, r, { ...o, txt: 'cele' });
    g.pop();
  },
  chladici_vez(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      // na staré pohlednici je věž ještě celá
      cela = o.txt === 'cele',
      YB = 2.9,
      YT = 23.6,
      RR = (y: number) => 4.35 * Math.sqrt(1 + ((y - 16.6) / 11.4) ** 2),
      // ulomený okraj: velký zub vpravo vpředu, menší vlevo
      TOP = (a: number) => {
        const d = (x: number) => Math.abs(((a - x + 3 * PI) % TAU) - PI);
        if (cela) return YT;
        return YT - 8.6 * sst(0.78, 0.16, d(-0.14) + (nz(a * 9 + s, 1) - 0.5) * 0.34) - 1.6 * sst(0.4, 0.05, d(1.95)) - 0.55 * nz(a * 7 + s, 4);
      },
      YY = [YB, 3.4, 4.6, 5.8, 7, 8.2, 9.4, 10.6, 11.8, 13, 14.2, 15.4, 16.6, 17.8, 18.95, 19, 20.45, 20.5, 21.95, 22, YT],
      n = YY.length - 1,
      SE = 60,
      BE = zatek('#a8a193', { s, k: 0.62, f: 0.55 }),
      PL = (p: V3): C3 => {
        const a = Math.atan2(p[2], p[0]),
          bed = Math.floor(p[1] / 1.2);
        let c = dk(BE(p), lp(0.86, 1.1, nz(bed * 3.1, Math.round(a * 9.55) * 1.7, s)));
        // zatekliny od okraje dolů a vlhký spodek
        c = mx(c, '#3a332b', 0.75 * sst(0.55, 0.8, nz2(a * 6 + s, p[1] * 0.05)) * sst(4, 22, p[1]));
        c = mx(c, '#2f2a24', 0.5 * sst(6.5, 2.9, p[1]));
        const pr = p[1] > 21.97 || (p[1] > 18.97 && p[1] < 20.47) ? 1 : p[1] > 20.47 ? 2 : 0;
        if (pr) c = mx(c, pr == 1 ? '#a8382a' : '#cfc7b4', 0.88 * sst(0.72, 0.5, nz2(a * 5 + s, p[1] * 0.9)));
        return c;
      },
      P = (u: number, k: number, q = 0): V3 => {
        const a = -u * TAU,
          y = Math.min(YY[k], TOP(a)),
          R = RR(y) - q;
        return [Math.cos(a) * R, y, Math.sin(a) * R];
      };
    // skořepina: plášť, vnitřek, horní hrana
    patch(g, SE, n, (u, v) => P(u, Math.round(v * n)), PL, { wrap: true, j: 0.025 });
    patch(
      g,
      SE,
      10,
      (u, v) => P(u, Math.min(n, Math.round(v * 10) * 2), 0.3),
      p => dk('#5f584d', lp(0.25, 1.1, sst(3, 22, p[1])) * (0.8 + 0.4 * nz(p[0] + s, p[1] * 0.5, p[2]))),
      { wrap: true, flip: true }
    );
    patch(
      g,
      SE,
      1,
      (u, v) => P(u, n, v * 0.3),
      p => dk('#b5ad9c', 0.8 + 0.4 * nz(p[0] * 3, p[2] * 3)),
      { wrap: true, flat: true }
    );
    patch(g, SE, 1, (u, v) => P(u, 0, (1 - v) * 0.3), '#4a443a', { wrap: true, flat: true });
    // armatura trčící z ulomeného okraje
    for (let i = 0; i < (cela ? 0 : 40); i++) {
      const a = i < 32 ? -0.14 + r.f(-0.8, 0.8) : 1.95 + r.f(-0.35, 0.35),
        y = TOP(a),
        R = RR(y) - 0.15,
        l = r.f(0.35, 1.0);
      pipe(
        g,
        [
          [Math.cos(a) * R, y - 0.1, Math.sin(a) * R],
          [Math.cos(a) * R, y + l * 0.6, Math.sin(a) * R],
          [Math.cos(a + r.f(-0.08, 0.08)) * (R + r.f(-0.4, 0.3)), y + l, Math.sin(a) * (R + r.f(-0.4, 0.3))]
        ],
        0.035,
        '#7d4526',
        { seg: 3 }
      );
    }
    // praskliny po plášti: od zubu dolů a jedna vepředu
    const prask = (a: number, y: number, y1: number, w: number, sm: number) => {
      while (y > y1) {
        const A = a + r.f(-0.09, 0.09) + sm * 0.03,
          Y = y - r.f(0.5, 1.1),
          Q = (a: number, y: number, d: number): V3 => [Math.cos(a + d / RR(y)) * (RR(y) + 0.025), y, Math.sin(a + d / RR(y)) * (RR(y) + 0.025)];
        q4(g, Q(a, y, w / 2), Q(A, Y, w * 0.46), Q(A, Y, -w * 0.46), Q(a, y, -w / 2), '#1b1713', undefined, undefined, undefined, 0, 0);
        if (r.ch(0.35))
          q4(
            g,
            Q(A, Y, 0.05),
            Q(A + 0.12, Y - 0.6, 0.02),
            Q(A + 0.12, Y - 0.6, -0.02),
            Q(A, Y, -0.05),
            '#241f19',
            undefined,
            undefined,
            undefined,
            0,
            0
          );
        a = A;
        y = Y;
        w *= 0.93;
      }
    };
    if (!cela) {
      prask(0.1, TOP(0.1) - 0.05, 4.6, 0.36, 1);
      prask(-0.5, TOP(-0.5) - 0.05, 7, 0.26, -1);
      prask(1.2, 17.5, 8.2, 0.22, 0.2);
      prask(1.95, TOP(1.95) - 0.05, 14, 0.2, 0);
    }
    // díra v plášti vepředu dole
    const da = 1.12,
      dy = 6.8;
    if (!cela)
      prorva(
        g,
        r,
        13,
        (x, y) => {
          const Y = dy + y * 1.7 + x * 0.35,
            a = da - (x * 1.15) / RR(Y);
          return [Math.cos(a) * (RR(Y) + 0.03), Y, Math.sin(a) * (RR(Y) + 0.03)];
        },
        '#0f0d0b',
        '#1d1914'
      );
    // šikmé sloupy ve tvaru X a věnec bazénu
    const m = 22;
    for (let i = 0; i < m; i++)
      for (const q of [-1, 1]) {
        if (i == 17 && q > 0 && !cela) continue;
        const a = -((i + 0.5) / m) * TAU,
          b = a + (q * PI) / m;
        nos(
          g,
          [Math.cos(a) * 6.62, 0.45, Math.sin(a) * 6.62],
          [Math.cos(b) * (RR(YB) - 0.18), YB + 0.06, Math.sin(b) * (RR(YB) - 0.18)],
          0.26,
          0.26,
          BE,
          { n: 2, cap: false }
        );
      }
    rot(
      g,
      [
        [6.96, 0],
        [6.96, 0.52],
        [6.36, 0.52],
        [6.36, 0.1]
      ],
      zatek('#8f897b', { s: s + 3, low: 0.5 }),
      { seg: 44, flat: true }
    );
    // uvnitř: tmavý led bazénu a tábor lidí s ohněm
    rot(
      g,
      [
        [6.36, 0.2],
        [3.2, 0.22],
        [0, 0.22]
      ],
      p => mx('#1b2428', '#3a4d54', nz2(p[0] * 0.8 + s, p[2] * 0.8)),
      { seg: 30, e: -0.9 }
    );
    // v nové věži nikdo netáboří, z té jde pára
    if (on && !cela)
      for (const [x, z, k] of [
        [1.5, 3.9, 1],
        [4.4, 0.8, 0.8]
      ] as V3[]) {
        g.push().t(x, 0.22, z);
        fire(g, r, 0.4 * k, 1.35 * k, 7);
        g.pop();
      }
    for (let i = 0; i < (cela ? 0 : 7); i++) {
      // trosky, které spadly dovnitř i ven
      const a = -0.14 + r.f(-0.7, 0.7),
        R = r.f(4.6, 5.8);
      g.push()
        .t(Math.cos(a) * R, 0.7, Math.sin(a) * R)
        .ry(r() * 6)
        .rx(r.f(-1.2, -0.5));
      shard(g, r, r.f(0.9, 1.7), r.f(0.8, 1.3), 0.2, BE, '#5f584d', 3);
      g.pop();
    }
    // žebřík s košem a výstražná světla
    const za = 0.62,
      zp: V3[] = [];
    for (let y = 1.2; y < 22.6; y += 1.05) zp.push([Math.cos(za) * (RR(Math.max(y, YB)) + 0.2), y, Math.sin(za) * (RR(Math.max(y, YB)) + 0.2)]);
    const bs: V3 = [-Math.sin(za), 0, Math.cos(za)];
    for (const q of [-0.24, 0.24])
      pipe(
        g,
        zp.map(p => add(p, bs, q)),
        0.045,
        '#4a3a30',
        { seg: 3 }
      );
    for (let i = 0; i < zp.length - 1; i++)
      for (const t of [0.25, 0.75]) {
        const p: V3 = [lp(zp[i][0], zp[i + 1][0], t), lp(zp[i][1], zp[i + 1][1], t), lp(zp[i][2], zp[i + 1][2], t)];
        nos(g, add(p, bs, -0.24), add(p, bs, 0.24), 0.05, 0.05, '#4a3a30', { cap: false });
      }
    for (const y of [8.6, 15.8]) {
      const R0 = RR(y) + 0.02;
      for (let i = -3; i < 3; i++) {
        const a = za + i * 0.05,
          b = a + 0.05;
        q4(
          g,
          [Math.cos(a) * R0, y, Math.sin(a) * R0],
          [Math.cos(a) * (R0 + 0.75), y, Math.sin(a) * (R0 + 0.75)],
          [Math.cos(b) * (R0 + 0.75), y, Math.sin(b) * (R0 + 0.75)],
          [Math.cos(b) * R0, y, Math.sin(b) * R0],
          '#5a4a3e'
        );
        nos(
          g,
          [Math.cos(a) * (R0 + 0.72), y + 0.8, Math.sin(a) * (R0 + 0.72)],
          [Math.cos(b) * (R0 + 0.72), y + 0.8, Math.sin(b) * (R0 + 0.72)],
          0.05,
          0.05,
          '#4a3a30',
          { cap: false }
        );
        nos(
          g,
          [Math.cos(a) * (R0 + 0.72), y, Math.sin(a) * (R0 + 0.72)],
          [Math.cos(a) * (R0 + 0.72), y + 0.8, Math.sin(a) * (R0 + 0.72)],
          0.05,
          0.05,
          '#4a3a30',
          { cap: false }
        );
      }
    }
    for (const [a, y] of [
      [2.62, 0],
      [1.1, 0],
      [-2.2, 0],
      [2.45, 12],
      [0.4, 11]
    ] as V2[]) {
      const Y = y || TOP(a) + 0.18,
        R = RR(Y) + (y ? 0.16 : -0.1);
      svitidlo(g, Math.cos(a) * R, Y, Math.sin(a) * R, 0.24, '#ff1c0c', on, 1.1);
    }
  },
  halda(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      // výškové pole: hlavní kužel, nižší kužel vpravo, rýhy od vody
      Hf = (x: number, z: number): number => {
        const k = (cx: number, cz: number, R: number, h: number) => {
            const dx = x - cx,
              dz = z - cz,
              q = Math.hypot(dx, dz),
              a = Math.atan2(dz, dx),
              ry = nz(a * 3.4 + s + cx, 2) * 0.62 + Math.abs(nz(a * 9 + s, 5) - 0.5) * 0.9;
            return h * Math.max(0, 1 - q / (R * (0.86 + 0.26 * ry))) ** 0.94;
          },
          a = k(-1.2, -0.7, 5.7, 6.7),
          b = k(3.9, 2.0, 3.5, 4.1),
          c = k(-3.6, 3.0, 2.9, 2.2);
        return Math.max(a, b, c) + 0.25 * Math.min(a, b) * (a < 3 ? 1 : 0.3);
      },
      KO = (R: number, a: number): V2 => [Math.cos(a) * R * 6.95, Math.sin(a) * R * 5.95],
      // hoří uvnitř: žilkování žáru
      ZR = (x: number, z: number, h: number) =>
        sst(0.72, 0.97, 1 - Math.abs(nz2(x * 0.7 + s, z * 0.7 + 3) - 0.5) * 6.5) *
        sst(0.42, 0.7, nz(x * 0.5 + 9, z * 0.5 + s)) *
        sst(0.15, 0.7, h) *
        sst(6.6, 5, h),
      BA = (x: number, z: number, h: number): C3 => {
        const v = nz2(x * 0.5 + s, h * 1.1, z * 0.5),
          p = nz(x * 1.9, z * 1.9 + s);
        let c = mx('#33302f', '#7d3f2c', sst(0.4, 0.62, v));
        c = mx(c, '#a8704a', 0.75 * sst(0.64, 0.8, v));
        c = mx(c, '#1c1a1a', 0.7 * sst(0.52, 0.3, nz(x * 0.9 + 4, z * 0.9 + s, 2)));
        return dk(c, 0.7 + 0.6 * p);
      },
      nu = 72,
      nv = 20,
      F = (u: number, v: number): V3 => {
        const a = -u * TAU,
          q = 1 - v,
          [x0, z0] = KO(q ** 0.9 * (0.94 + 0.06 * nz(Math.cos(a) * 3 + s, Math.sin(a) * 3)), a),
          x = x0 - 1.2 * v,
          z = z0 - 0.7 * v,
          h = Hf(x, z);
        return [x, h + (h > 0.1 ? (nz(x * 2.4 + s, z * 2.4) - 0.5) * 0.4 * Math.min(1, h) : -0.02 * q), z];
      };
    patch(
      g,
      nu,
      nv,
      F,
      p => {
        const z = on ? ZR(p[0], p[2], p[1]) : 0;
        return mx(BA(p[0], p[2], p[1]), dk(mx('#e02c06', '#ff8a24', z), 0.3), z);
      },
      {
        wrap: true,
        flat: true,
        j: 0.09,
        e: on
          ? (u, v) => {
              const p = F(u, v),
                z = ZR(p[0], p[2], p[1]);
              return z > 0.04 ? z * 1.25 : 0;
            }
          : 0
      }
    );
    // jasná jádra žhnoucích skvrn
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU,
        [x, z] = KO(Math.sqrt(r()) * 0.86, a),
        R = r.f(0.06, 0.17),
        h = Hf(x, z);
      // náhoda se bere i za vyhaslou: kameny pod ní pak leží na stejných místech
      if (!on || ZR(x, z, h) < 0.45) continue;
      const d = 0.12,
        n = nrm([Hf(x - d, z) - Hf(x + d, z), 2 * d, Hf(x, z - d) - Hf(x, z + d)]),
        t = nrm(crs(n, [0.3, 0, 1])),
        b = crs(n, t),
        c: V3 = [x, h + 0.09, z];
      for (let k = 0; k < 6; k++) {
        const Q = (k: number) =>
          add(add(c, t, Math.cos((k / 6) * TAU) * R * (k % 2 ? 0.7 : 1.2)), b, Math.sin((k / 6) * TAU) * R * (k % 2 ? 1.1 : 0.7));
        t3(g, c, Q(k), Q(k + 1), dk('#ffb040', 0.3), dk('#e63606', 0.12), dk('#e63606', 0.12), 1.9, 0);
      }
    }
    // kameny na úbočí a u paty
    for (let i = 0; i < 46; i++) {
      const a = r() * TAU,
        [x, z] = KO(r.f(0.25, 0.93), a),
        k = r.f(0.18, 0.5);
      g.push()
        .t(x, Hf(x, z) - 0.05, z)
        .ry(r() * 6)
        .rz(r.f(-0.5, 0.5));
      chunk(g, k * 1.3, k * 0.8, k, dk(r.pick(['#6b3a2a', '#3a3533', '#8a5a40', '#2b2827']), r.f(0.7, 1.2)), r);
      g.pop();
    }
    // šikmá trať skipu po levém úbočí k vrcholu
    const A: V3 = [-5.85, 0.25, 4.55],
      B: V3 = [-1.2, 6.65, -0.55],
      T = nrm(sub(B, A)),
      S = nrm(crs(T, [0, 1, 0])),
      U = crs(S, T),
      Q = (t: number, k = 0, h = 0): V3 => add(add([lp(A[0], B[0], t), lp(A[1], B[1], t), lp(A[2], B[2], t)], S, k), U, h),
      DR = '#4a3a2a',
      KJ = worn('#7a4a34', 0.45, { s, f: 1.6 });
    for (let i = 0; i <= 11; i++) {
      const t = i / 11,
        p = Q(t);
      nos(g, Q(t, -0.75), Q(t, 0.75), 0.2, 0.16, dk(DR, r.f(0.75, 1.2)));
      if (i % 2) continue;
      for (const k of [-0.6, 0.6]) {
        const v = Q(t, k),
          y = Hf(v[0], v[2]) - 0.1;
        if (p[1] - y > 0.1)
          nos(g, [v[0] + (k > 0 ? S[0] : -S[0]) * 0.25, y, v[2] + (k > 0 ? S[2] : -S[2]) * 0.25], [v[0], v[1], v[2]], 0.17, 0.17, DR, { cap: false });
      }
      nos(g, [Q(t, -0.6)[0], Math.max(0.1, Hf(p[0], p[2])), Q(t, -0.6)[2]], Q(t, 0.6), 0.1, 0.12, DR, { cap: false });
    }
    for (const k of [-0.42, 0.42]) nos(g, Q(0, k, 0.15), Q(1.02, k, 0.15), 0.1, 0.14, KJ, { n: 8 });
    // vrcholový rám s kladkou a vyklopený vozík
    const V = Q(1);
    for (const k of [-0.7, 0.7]) {
      nos(g, add(V, S, k), add(add(V, S, k * 0.35), [0.25, 1.0, -0.25], 1), 0.14, 0.16, KJ);
      nos(g, add(add(V, S, k), T, -1.3), add(add(V, S, k * 0.35), [0.25, 1.0, -0.25], 1), 0.12, 0.14, KJ);
    }
    valec(g, add(add(V, [0.25, 0.98, -0.25]), S, -0.12), add(add(V, [0.25, 0.98, -0.25]), S, 0.12), 0.32, '#2f2b27', 12);
    lano(g, add(V, [0.2, 1.0, -0.2]), Q(0.7, 0, 0.6), 0.05, 0.03, '#15130f', 2);
    {
      const c = Q(0.66, 0, 0.62),
        c2 = Q(0.8, 0, 0.62);
      nos(g, c, c2, 1.05, 0.72, worn('#a8502e', 0.36, { s: s + 3, f: 2.4 }), { up: U, n: 2 });
      nos(g, add(c, U, 0.36), add(c2, U, 0.38), 0.9, 0.06, '#1b1816', { up: U });
      for (const t of [0.68, 0.78]) for (const k of [-0.42, 0.42]) valec(g, Q(t, k - 0.05, 0.28), Q(t, k + 0.05, 0.28), 0.17, '#2a2724', 9);
    }
    svitidlo(g, V[0] + 0.25, 8.0, V[2] - 0.25, 0.15, '#ff1c0c', on, 1.1);
    // sloup s lampou u paty
    nos(g, [-4.6, 0, 5.3], [-4.6, 3.6, 5.3], 0.13, 0.13, DR, { n: 2 });
    nos(g, [-4.6, 3.45, 5.3], [-4.0, 3.6, 5.3], 0.06, 0.06, '#3a3632');
    svitidlo(g, -3.98, 3.46, 5.3, 0.15, '#ffc27a', on);
  },
  ruske_kolo(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BI = worn('#a9b3b0', 0.42, { s, f: 1.2 }),
      MO = worn('#5f7f8c', 0.4, { s: s + 4, f: 1.1, low: 1.6 }),
      ZL = worn('#e0aa28', 0.3, { s: s + 9, f: 1.8 }),
      TM = '#35322e',
      CY = 7.75,
      R = 5.3,
      n = 14,
      ZR = 0.62,
      PH = 0.12,
      ZL0 = 0.62,
      ZL1 = 1.0,
      RZ = worn('#8a4a2a', 0.4, { s: s + 2, f: 2 });
    // plošina, zábradlí, schůdky
    kv(g, 0, 0, 0, 11.9, 0.16, 3.94, zatek('#8a8478', { s, low: 0.3 }), { b: 0.04 });
    kv(g, 0, 0.16, 0, 5.2, 0.42, 3.4, MO, { b: 0.05, top: (p: V3) => dk('#75604a', 0.65 + 0.5 * nz(Math.floor(p[0] * 4), 2) * 1) });
    kv(g, 0, 0.16, 1.78, 1.5, 0.16, 0.3, MO, { b: 0.02 });
    zabradli(
      g,
      [
        [-2.5, 0.58, 1.6],
        [-0.8, 0.58, 1.6]
      ],
      0.9,
      BI,
      { krok: 0.85, tl: 0.055 }
    );
    zabradli(
      g,
      [
        [0.8, 0.58, 1.6],
        [2.5, 0.58, 1.6],
        [2.5, 0.58, -1.6],
        [-2.5, 0.58, -1.6],
        [-2.5, 0.58, 1.6]
      ],
      0.9,
      BI,
      { krok: 0.95, tl: 0.055 }
    );
    // stojan: dvě trojúhelníkové nohy z příhrady
    for (const z of [-1, 1]) {
      for (const x of [-1, 1]) {
        const a: V3 = [x * 3.5, 0.16, z * 1.72],
          b: V3 = [x * 0.16, CY, z * 1.08],
          Kr = (p: V3, w: number): V3[] => [
            [p[0] - w, p[1], p[2] + w * 0.6],
            [p[0] + w, p[1], p[2] + w * 0.6],
            [p[0] + w, p[1], p[2] - w * 0.6],
            [p[0] - w, p[1], p[2] - w * 0.6]
          ];
        mriz(g, mezi(Kr(a, 0.3), Kr(b, 0.17)), 8, 0.12, 0.09, MO, { vzor: 'Z', kde: [0, 1, 3] });
        kv(g, a[0], 0.1, a[2] - z * 0.05, 1.0, 0.36, 0.42, zatek('#8d887b', { s }), { b: 0.04 });
      }
      nos(g, [-1.95, 3.95, z * 1.42], [1.95, 3.95, z * 1.42], 0.14, 0.18, MO, { n: 3 });
      kv(g, 0, CY - 0.36, z * 1.08, 0.72, 0.72, 0.34, TM, { b: 0.08 });
    }
    valec(g, [0, CY, -1.3], [0, CY, 1.3], 0.2, TM, 12);
    // kolo: dva věnce, paprsky, výplet
    const bod = (a: number, q: number, z: number): V3 => [Math.cos(a) * q, CY + Math.sin(a) * q, z],
      kr = (q: number, z: number, m: number) => Array.from({ length: m + 1 }, (_, i) => bod((i / m) * TAU + PH, q, z));
    for (const z of [-ZR, ZR]) {
      // přední věnec je nahoře vpravo přetržený a jeho konec trčí ven
      if (z < 0) pipe(g, kr(R, z, 42), 0.1, BI, { seg: 5 });
      else {
        pipe(
          g,
          Array.from({ length: 38 }, (_, i) => bod(lp(ZL1, ZL0 + TAU, i / 37), R, z)),
          0.1,
          BI,
          { seg: 5, cap: true }
        );
        pipe(
          g,
          [bod(ZL0 - 0.06, R, z), bod(ZL0 + 0.03, R + 0.1, z + 0.04), bod(ZL0 + 0.09, R + 0.42, z + 0.16), bod(ZL0 + 0.1, R + 0.85, z + 0.34)],
          0.1,
          RZ,
          { seg: 5, cap: true }
        );
        pipe(g, [bod(ZL1 + 0.05, R, z), bod(ZL1 - 0.03, R - 0.05, z + 0.03), bod(ZL1 - 0.08, R - 0.3, z + 0.12)], 0.1, RZ, { seg: 5, cap: true });
      }
      pipe(g, kr(R - 0.62, z, 28), 0.065, BI, { seg: 4 });
      pipe(g, kr(R * 0.42, z * 0.85, 14), 0.055, BI, { seg: 4 });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + PH;
        if (!(i == 9 && z > 0)) nos(g, bod(a, 0.3, z * 0.7), bod(a, R, z), 0.1, 0.1, BI, { n: 3, cap: false });
        else nos(g, bod(a, 0.3, z * 0.7), bod(a + 0.13, R * 0.62, z * 1.4), 0.1, 0.1, BI, { n: 2 });
        const b = ((i + 0.5) / n) * TAU + PH;
        if (!(z > 0 && i == 1))
          (nos(g, bod(a, R - 0.62, z), bod(b, R, z), 0.05, 0.05, BI, { cap: false }),
            nos(g, bod(b, R, z), bod(a + TAU / n, R - 0.62, z), 0.05, 0.05, BI, { cap: false }));
        nos(g, bod(a, R * 0.42, z * 0.85), bod(b, R - 0.62, z), 0.04, 0.04, TM, { cap: false });
      }
      g.push().t(0, CY, z * 0.95);
      if (z < 0) g.ry(PI);
      disc(g, 0.62, worn('#b8412a', 0.3, { s, f: 2 }), { seg: 12 });
      pipe(
        g,
        Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.62, Math.sin((i / 12) * TAU) * 0.62, 0] as V3),
        0.06,
        BI,
        { seg: 4 }
      );
      g.pop();
    }
    for (let i = 0; i < n; i++) nos(g, bod((i / n) * TAU + PH, R, -ZR), bod((i / n) * TAU + PH, R, ZR), 0.07, 0.07, BI, { cap: false });
    // žárovky na věnci: pár jich ještě svítí
    for (let i = 0; i < 42; i++) {
      const a = ((i + 0.5) / 42) * TAU + PH;
      if (a > ZL0 - 0.05 && a < ZL1 + 0.05) continue;
      const sv = on && nz(i * 2.7 + s, 1) > 0.42,
        [c, e] = zar(i % 3 ? '#ffc46a' : '#ff5a30', 1.0),
        p = bod(a, R + 0.02, ZR + 0.13);
      g.push().t(p[0], p[1] - 0.06, p[2]);
      g.box(0.13, 0.13, 0.1, hx(sv ? c : dk('#8a7f6a', 0.7)), { e: sv ? e : -0.4 });
      g.pop();
    }
    // kabinky: žluté košíky se stříškou; dvě chybí, jedna visí nakřivo
    for (let i = 0; i < n; i++) {
      if (i == 5 || i == 12) continue;
      const p = bod((i / n) * TAU + PH, R, 0),
        kriva = i == 1,
        CE = i % 5 == 3 ? worn('#b8412a', 0.34, { s: s + i, f: 1.8 }) : (q: V3) => ZL([q[0] + i * 3, q[1], q[2]]);
      g.push().t(p[0], p[1], 0);
      if (kriva) g.t(0, 0, 0.3).rx(-0.5).rz(0.35);
      else g.rz(r.f(-0.06, 0.06));
      for (const z of [-0.42, 0.42]) nos(g, [0, 0, z * 0.9], [0, -0.55, z], 0.06, 0.06, TM, { cap: false });
      rot(
        g,
        [
          [0.66, -0.62],
          [0.62, -0.54],
          [0.1, -0.3],
          [0, -0.28]
        ],
        CE,
        { seg: 8, flat: true }
      );
      for (const [x, z] of [
        [-0.42, -0.36],
        [0.42, -0.36],
        [0.42, 0.36],
        [-0.42, 0.36]
      ])
        nos(g, [x, -0.6, z], [x, -1.32, z], 0.045, 0.045, TM, { cap: false });
      g.push().t(0, -1.86, 0);
      rot(
        g,
        [
          [0.3, 0],
          [0.5, 0.1],
          [0.58, 0.32],
          [0.58, 0.58],
          [0.63, 0.6],
          [0.63, 0.66],
          [0.52, 0.66],
          [0.5, 0.3],
          [0, 0.22]
        ],
        CE,
        { seg: 8, flat: true }
      );
      g.pop();
      g.pop();
    }
    // spadlá kabinka vedle nohy, pokladna
    g.push().t(4.75, 0.42, 0.55).rz(1.25).ry(0.4);
    rot(
      g,
      [
        [0.3, -0.3],
        [0.5, -0.2],
        [0.58, 0.02],
        [0.58, 0.28],
        [0.63, 0.3],
        [0.63, 0.36],
        [0.52, 0.36],
        [0.5, 0],
        [0, -0.08]
      ],
      ZL,
      { seg: 8, flat: true }
    );
    g.pop();
    g.push().t(-4.85, 0.16, 0.7);
    kv(g, 0, 0, 0, 1.3, 1.9, 1.3, MO, { b: 0.03 });
    kv(g, 0, 1.9, 0.08, 1.65, 0.12, 1.7, ZL, { b: 0.03 });
    strana(g, 1.3, 1.3, 0, g => g.at(0, 0.95, 0.03, g => okno(g, r, 0.75, 0.6, { sv: on, nx: 2, ny: 1, hl: 0.02, ram: '#cfc6b2', t: 0.06 })));
    strana(g, 1.3, 1.3, 1, g => g.at(0, 0.95, 0.03, g => okno(g, r, 0.6, 0.6, { sv: on, nx: 1, ny: 1, hl: 0.02, ram: '#cfc6b2', t: 0.06 })));
    g.push().t(0, 2.02, 0.75);
    napis(g, 'КАССА', 0.3, '#b8412a', { hl: 0.06, t: 0.06 });
    g.pop();
    g.pop();
  },
  vez_cihlova(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      CI = (p: V3): C3 => {
        const k = Math.floor(p[1] / 0.34);
        let c = dk(mx('#a4513a', '#7a3a2c', nz2(p[0] * 0.8 + s, p[1] * 0.5, p[2] * 0.8)), lp(0.8, 1.16, nz(k * 2.3, (p[0] + p[2]) * 0.9, s)));
        c = mx(c, '#3a2a24', 0.5 * sst(0.55, 0.8, nz2(p[0] * 1.2 + 4, p[1] * 0.16, p[2] * 1.2 + s)));
        return mx(c, '#4a3f36', 0.55 * sst(1.6, 0, p[1]));
      },
      OM = zatek('#d8cdb4', { s: s + 2, k: 0.45, f: 1.4 }),
      KA = zatek('#8a8477', { s: s + 7, low: 0.8 }),
      ME = (p: V3): C3 =>
        mx(
          mx('#6fa08c', '#3f6f62', nz2(p[0] * 0.9 + s, p[1] * 0.5, p[2] * 0.9)),
          '#6a4a34',
          0.7 * sst(0.62, 0.8, nz2(p[0] * 1.3, p[1] * 0.4 + s, p[2] * 1.3))
        ),
      W = 5.0,
      H = 12.2,
      ZC = -1.12,
      BR = 2.3,
      BH = 4.0;
    g.push().t(0, 0, ZC);
    kv(g, 0, 0, 0, W + 0.36, 0.9, W + 0.36, KA, { b: 0.12 });
    // tělo věže: brána, dvě patra slepých lomených oken
    const nA = [-1.5, 0, 1.5],
      nB = [-1.62, -0.56, 0.56, 1.62],
      OA = [5.3, 8.6],
      OB = [9.55, 11.55];
    krabice(g, W, W, 0, H, CI, {
      krok: 0.68,
      cx: [0, 1, 2, 3].map(S => [
        ...nA.flatMap(x => [x - 0.5, x + 0.5]),
        ...nB.flatMap(x => [x - 0.36, x + 0.36]),
        ...(S % 2 ? [] : [-BR / 2, BR / 2])
      ]),
      cy: [BH, ...OA, ...OB],
      dira: (S, x, y) =>
        (y > OA[0] && y < OA[1] && nA.some(q => Math.abs(q - x) < 0.5)) ||
        (y > OB[0] && y < OB[1] && nB.some(q => Math.abs(q - x) < 0.36)) ||
        (S % 2 == 0 && y < BH && Math.abs(x) < BR / 2),
      j: 0.07
    });
    for (const S of [0, 1, 2, 3])
      strana(g, W, W, S, g => {
        nA.forEach((x, i) =>
          g.at(x, OA[0], 0, g => {
            oblouk(g, 1, OA[1] - OA[0], {
              q: 0.45,
              zed: CI,
              lem: '#8a3f2e',
              lw: 0.12,
              hl: 0.2,
              nx: 1,
              ny: 1,
              tma: '#b8ad96',
              sklo: false,
              osteni: '#7a3f30',
              n: 5
            });
            const sv = on && (S == 0 ? i != 2 : i == 1);
            g.at(0, 0.7, -0.17, g => oblouk(g, 0.44, 1.5, { q: 0.4, sv, hl: 0.02, nx: 2, ny: 3, t: 0.05, ram: '#4a3a2e', n: 4 }));
          })
        );
        nB.forEach((x, i) =>
          g.at(x, OB[0], 0, g =>
            oblouk(g, 0.72, OB[1] - OB[0], {
              q: 0.45,
              zed: CI,
              lem: '#8a3f2e',
              lw: 0.1,
              hl: 0.24,
              nx: 1,
              ny: 5,
              t: 0.09,
              ram: '#5a4636',
              sv: on && S == 1 && i == 2,
              tma: '#1a1512',
              sklo: false,
              osteni: '#7a3f30',
              n: 5
            })
          )
        );
        // bílý vlys se zubořezem a šikmé cihly
        kv(g, 0, 8.86, 0.0, W + 0.04, 0.38, 0.06, OM, { b: 0.01 });
        for (let i = 0; i < 16; i++) pas(g, [-W / 2 + (i + 0.15) * (W / 16), 8.9], [-W / 2 + (i + 0.85) * (W / 16), 9.2], 0.09, 0.045, '#8a3f2e');
        for (const y of [4.75, 9.34]) nos(g, [-W / 2 - 0.08, y, 0.06], [W / 2 + 0.08, y, 0.06], 0.2, 0.16, dk('#94493a', 0.9), { n: 4 });
        cihly(g, r, 60, -W / 2, W / 2, 0.9, H, CIHLA.concat(['#b8674a']), {
          w: 0.3,
          h: 0.11,
          z: 0.02,
          ok: (x, y) => !((y > 5.1 && y < 8.75) || (y > 9.3 && y < 11.7) || (S % 2 == 0 && y < 4.3 && Math.abs(x) < 1.4))
        });
        // opěráky v nárožích
        for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) {
          kv(g, x, 0, 0.12, 0.62, 5.2, 0.5, CI, { b: 0.04 });
          kv(g, x, 5.2, 0.02, 0.58, 0.55, 0.3, KA, { b: 0.24 });
        }
        // krakorce pod ochozem
        for (let i = 0; i < 9; i++) kv(g, -W / 2 + (i + 0.5) * (W / 9), H - 0.42, 0.13, 0.26, 0.42, 0.3, CI, { b: 0.05 });
      });
    // brána s lucernou, padací mříž napůl
    strana(g, W, W, 0, g => {
      oblouk(g, BR, BH, {
        q: 0.25,
        zed: CI,
        lem: OM,
        lw: 0.3,
        hl: 2.6,
        nx: 1,
        ny: 1,
        tma: '#0c0a09',
        sklo: false,
        osteni: on ? '#8a5a3a' : '#5a3a2c',
        n: 7,
        sv: false
      });
      for (let i = 0; i < 7; i++) nos(g, [-0.96 + i * 0.32, 2.05, -0.35], [-0.96 + i * 0.32, 3.75, -0.35], 0.07, 0.07, '#2b2724', { cap: false });
      for (const y of [2.2, 2.7, 3.2]) nos(g, [-1.1, y, -0.33], [1.1, y, -0.33], 0.07, 0.06, '#2b2724', { cap: false });
      for (let i = 0; i < 7; i++) t3(g, [-1.02 + i * 0.32, 2.05, -0.33], [-0.96 + i * 0.32, 1.82, -0.33], [-0.9 + i * 0.32, 2.05, -0.33], '#2b2724');
      // erb bez znaku: štít s pruhem
      (g.push().t(0, 0, 0.14),
        ext(
          g,
          [
            [-0.4, 4.6],
            [-0.4, 4.95],
            [0.4, 4.95],
            [0.4, 4.6],
            [0, 4.22]
          ],
          0.12,
          OM
        ),
        pas(g, [-0.34, 4.58], [0.34, 4.72], 0.16, 0.01, '#3f6f7c'),
        g.pop());
    });
    // ochoz s cimbuřím
    g.push().t(0, H, 0);
    kv(g, 0, 0, 0, W + 0.62, 0.24, W + 0.62, CI, { b: 0.04, top: KA });
    for (const S of [0, 1, 2, 3])
      strana(g, W + 0.6, W + 0.6, S, g => {
        for (let i = 0; i < 6; i++)
          if (!(S == 1 && i > 3) && !(S == 0 && i == 0)) kv(g, -2.33 + i * 0.93, 0.24, -0.15, 0.56, 0.62, 0.3, CI, { b: 0.03, top: OM });
        nos(g, [-2.7, 0.32, -0.15], [2.7, 0.32, -0.15], 0.28, 0.2, CI, { n: 4 });
      });
    // nárožní věžičky; pravá přední přišla o střechu
    for (const [x, z] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ]) {
      g.push().t(x * 2.52, -1.05, z * 2.52);
      rot(
        g,
        [
          [0.02, 0],
          [0.42, 0.72],
          [0.5, 0.95],
          [0.5, 1.6],
          [0.5, 2.55],
          [0.6, 2.62],
          [0.6, 2.78]
        ],
        CI,
        { seg: 8, flat: true }
      );
      if (x > 0 && z > 0) {
        rot(
          g,
          [
            [0.6, 2.78],
            [0.36, 2.74],
            [0.34, 1.9],
            [0, 1.9]
          ],
          '#2a1d18',
          { seg: 8, flat: true }
        );
        for (let i = 0; i < 5; i++)
          kv(g, Math.cos(i * 1.7) * 0.44, 2.74, Math.sin(i * 1.7) * 0.44, 0.26, r.f(0.1, 0.34), 0.2, CI, { b: 0.03, ry: i });
      } else {
        rot(
          g,
          [
            [0.74, 2.7],
            [0.6, 2.9],
            [0.24, 4.0],
            [0.03, 4.9]
          ],
          ME,
          { seg: 8, flat: true }
        );
        (g.push().t(0, 4.95, 0), g.sph(0.07, '#c9a25a', { seg: 5 }), g.pop());
      }
      for (const a of [0, PI / 2, PI, -PI / 2]) (g.push().ry(a).t(0, 1.75, 0.47), g.box(0.14, 0.5, 0.05, '#17120f'), g.pop());
      g.pop();
    }
    // ostrá střecha s rozevřenou patou, díra a obnažené latě
    const RY: V2[] = [
      [2.42, 0.24],
      [2.16, 0.9],
      [1.72, 2.1],
      [1.3, 3.3],
      [0.86, 4.6],
      [0.42, 5.9],
      [0.06, 7.05]
    ];
    for (const S of [0, 1, 2, 3]) {
      const a = (S * PI) / 2,
        f = (u: number, v: number): V3 => {
          const k = v * (RY.length - 1),
            i = Math.min(RY.length - 2, Math.floor(k)),
            q = lp(RY[i][0], RY[i + 1][0], k - i),
            y = lp(RY[i][1], RY[i + 1][1], k - i),
            x = (u * 2 - 1) * q;
          return [x * Math.cos(a) + q * Math.sin(a), y, q * Math.cos(a) - x * Math.sin(a)];
        };
      patch(g, 6, 12, f, (p, u, v) => dk(ME(p), lp(0.82, 1.12, nz(Math.floor(u * 6 - 0.01) * 1.9 + S * 7, Math.floor(v * 12) * 1.3, s))), {
        flat: true,
        j: 0.07,
        hole: (i, k) => S == 0 && ((k == 4 && (i == 3 || i == 4)) || (k == 5 && i == 4) || (k == 3 && i == 4))
      });
      patch(
        g,
        6,
        12,
        (u, v) => {
          const p = f(u, v);
          return [p[0] * 0.93, p[1] - 0.06, p[2] * 0.93];
        },
        '#17120f',
        { flat: true }
      );
      for (const u of [0.0, 0.3333, 0.6667])
        for (let k = 0; k < 6; k++) nos(g, f(u, k / 6), f(u, (k + 1) / 6), 0.07, 0.08, dk('#5f8f7e', u ? 0.75 : 1.1), { cap: false });
    }
    pipe(
      g,
      [
        [0, 6.9, 0],
        [0, 7.75, 0]
      ],
      [0.07, 0.025],
      '#4a4038',
      { seg: 5 }
    );
    (g.push().t(0, 7.25, 0), g.sph(0.14, '#c9a25a', { seg: 7 }), g.pop());
    (g.push().t(0, 7.52, 0).ry(0.7),
      ext(
        g,
        [
          [-0.42, 0.0],
          [-0.1, 0.05],
          [0.1, -0.02],
          [0.4, 0.12],
          [0.3, 0.2],
          [0.12, 0.14],
          [-0.12, 0.2],
          [-0.42, 0.24]
        ],
        0.02,
        '#c9a25a'
      ),
      g.pop());
    // vikýř
    strana(g, 3.5, 3.5, 1, g => {
      g.push().t(0, 1.75, 0.36);
      kv(g, 0, 0, -0.3, 0.7, 0.8, 0.9, CI, { b: 0.02 });
      g.at(0, 0.12, 0.16, g => oblouk(g, 0.42, 0.62, { q: 0.3, sv: on, hl: 0.02, nx: 2, ny: 2, t: 0.04, n: 4 }));
      for (const q of [-1, 1])
        pn(
          g,
          q > 0 ? [0, 1.3, 0.28] : [-0.5, 0.7, 0.28],
          q > 0 ? [0.5, 0.7, 0.28] : [0, 1.3, 0.28],
          q > 0 ? [0.5, 0.7, -1.0] : [0, 1.3, -1.0],
          q > 0 ? [0, 1.3, -1.0] : [-0.5, 0.7, -1.0],
          1,
          1,
          ME,
          { both: true }
        );
      t3(g, [-0.42, 0.76, 0.16], [0.42, 0.76, 0.16], [0, 1.26, 0.16], CI([0, 2, 1]), CI([1, 2, 1]), CI([0, 3, 1]));
      g.pop();
    });
    g.pop();
    g.pop();
    // hradby po stranách předbraní
    for (const q of [-1, 1]) {
      const x = q * 2.55,
        z1 = q > 0 ? 3.3 : 3.94,
        hh = (z: number) => (q > 0 ? 3.0 - 1.9 * sst(1.6, 3.2, z) - 0.35 * nz(z * 4 + s, 2) : 3.0);
      const Z = deli(1.35, z1, 0.45),
        w = 0.72;
      for (const n of [-1, 1])
        zed(g, n > 0 ? Z.map(z => -z).reverse() : Z, [0, 0.35, 0.7, 1], (z, t) => [x + (n * w) / 2, t * hh(Math.abs(z)), Math.abs(z)], CI, {
          j: 0.08
        });
      zed(g, Z, [0, 1], (z, t) => [x + (t - 0.5) * w, hh(z), z], KA, { j: 0.1 });
      zed(g, [-w / 2, 0, w / 2], [0, 0.5, 1], (a, t) => [x + a, t * hh(z1), z1], CI, { j: 0.1 });
      if (q < 0) for (let i = 0; i < 3; i++) kv(g, x, 3.0, 1.75 + i * 0.86, w, 0.55, 0.5, CI, { b: 0.03, top: OM });
      nos(g, [x + (q * w) / 2, 0.2, 1.4], [x + (q * w) / 2, 0.2, z1], 0.14, 0.42, KA, { n: 3 });
    }
    for (let i = 0; i < 14; i++)
      (g
        .push()
        .t(2.6 + r.f(-0.7, 0.55), 0, 3.35 + r.f(-0.1, 0.45))
        .ry(r() * 6),
        chunk(g, 0.34, 0.24, 0.26, dk(r.pick(CIHLA), r.f(0.8, 1.25)), r),
        g.pop());
    // dlažba průjezdu a lucerna v oblouku
    pn(
      g,
      [-2.2, 0.03, 3.9],
      [2.2, 0.03, 3.9],
      [2.2, 0.03, 1.2],
      [-2.2, 0.03, 1.2],
      9,
      6,
      p => dk('#6d675c', 0.65 + 0.6 * nz(p[0] * 7.1, p[2] * 7.3)),
      { j: 0.16 }
    );
    nos(g, [0, 4.0, 1.45], [0, 4.0, 1.95], 0.05, 0.05, '#2b2724');
    lano(g, [0, 4.0, 1.9], [0, 3.5, 1.9], 0, 0.02, '#2b2724', 1);
    kv(g, 0, 3.02, 1.9, 0.3, 0.42, 0.3, on ? zar('#ffb45c', 0.7)[0] : '#3a4a4e', { plain: true, e: on ? zar('#ffb45c', 0.7)[1] : -0.8 });
    kv(g, 0, 3.44, 1.9, 0.4, 0.09, 0.4, '#2b2724', { plain: true });
  },
  dum_stary(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      OM = zatek('#6f9aa6', { s, k: 0.42, f: 1.1, low: 0.9 }),
      BI = zatek('#ded5c0', { s: s + 3, k: 0.35, f: 1.6 }),
      KA = zatek('#8a8477', { s: s + 6, low: 0.5 }),
      TA = (p: V3): C3 => dk(mx('#a34a30', '#6e3222', nz2(p[0] * 1.3 + s, p[1] * 1.3, p[2] * 1.3)), 1),
      BIc = '#d5ccb6',
      W = 4.3,
      D = 5.3,
      H = 6.0,
      ZC = -0.12;
    g.push().t(0, 0, ZC);
    kv(g, 0, 0, 0, W + 0.24, 0.4, D + 0.24, KA, { b: 0.05 });
    // okna: přízemí výloha a dveře, dvě patra po třech
    const ot: [number, number, number, number, number][] = [
      [0, -0.95, 0.75, 1.5, 1.5],
      [0, 1.15, 0.4, 0.98, 2.15],
      ...[-1.3, 0, 1.3].map(x => [0, x, 3.0, 0.72, 1.3] as [number, number, number, number, number]),
      ...[-1.3, 0, 1.3].map(x => [0, x, 4.75, 0.72, 1.0] as [number, number, number, number, number]),
      ...[-1.6, 1.5].map(x => [1, x, 3.0, 0.72, 1.3] as [number, number, number, number, number]),
      [1, -1.6, 4.75, 0.72, 1.0],
      [1, 0.0, 0.95, 0.8, 1.1],
      ...[-1.2, 1.2].map(x => [2, x, 3.0, 0.72, 1.3] as [number, number, number, number, number])
    ];
    krabice(g, W, D, 0.35, H, OM, {
      krok: 0.62,
      cx: [0, 1, 2, 3].map(S => ot.filter(q => q[0] == S).flatMap(q => [q[1] - q[3] / 2, q[1] + q[3] / 2])),
      cy: [...new Set(ot.flatMap(q => [q[2], q[2] + q[4]]))],
      dira: (S, x, y) => ot.some(q => q[0] == S && Math.abs(q[1] - x) < q[3] / 2 && y > q[2] && y < q[2] + q[4])
    });
    ot.forEach(([S, x, y, w, h], i) =>
      strana(g, W, D, S, g =>
        g.at(x, y, 0, g => {
          const zatl = i == 7 || i == 9;
          if (i == 1) {
            // dveře s obloukem
            oblouk(g, w, h, { zed: OM, lem: BI, lw: 0.16, hl: 0.16, nx: 1, ny: 1, sv: false, tma: '#5a3524', sklo: false, n: 6 });
            for (const q of [-0.24, 0.24])
              for (const [a, b] of [
                [0.18, 0.7],
                [0.88, 1.5]
              ])
                kv(g, q, a, -0.13, 0.34, b - a, 0.04, '#6e4430', { plain: true });
            pas(g, [0, 0], [0, 1.7], 0.03, -0.1, '#2a1a12');
            g.at(0.08, 0.95, -0.1, g => g.box(0.05, 0.12, 0.05, '#c9a25a'));
          } else {
            okno(g, r, w, h, {
              sv: on && !zatl && i != 4 && i != 11,
              nx: i == 0 ? 3 : 2,
              ny: i == 0 ? 2 : 3,
              hl: 0.15,
              ram: BIc,
              t: 0.065,
              prkna: zatl,
              rozbite: zatl,
              parapet: null,
              osteni: '#8fa3a6'
            });
            const L = i == 0 ? 0.14 : 0.1;
            for (const q of [-1, 1]) kv(g, q * (w / 2 + L / 2), -0.02, 0.0, L, h + 0.04, 0.1, BI, { b: 0.01 });
            kv(g, 0, -0.12, 0.05, w + 0.34, 0.11, 0.2, BI, { b: 0.02 });
            kv(g, 0, h, 0.03, w + 0.3, 0.14, 0.14, BI, { b: 0.02 });
            if (S == 0 && y > 2.9 && y < 3.1) stitek(g, w, h, BI);
          }
        })
      )
    );
    strana(g, W, D, 0, g => {
      // římsy, nároží, pruhovaná markýza nad výlohou
      nos(g, [-W / 2 - 0.08, 2.66, 0.07], [W / 2 + 0.08, 2.66, 0.07], 0.22, 0.18, BI, { n: 3 });
      nos(g, [-W / 2 - 0.12, H - 0.02, 0.09], [W / 2 + 0.12, H - 0.02, 0.09], 0.28, 0.24, BI, { n: 3 });
      for (const x of [-W / 2 + 0.12, W / 2 - 0.12])
        for (let k = 0; k < 11; k++) kv(g, x, 0.42 + k * 0.5, 0.0, k % 2 ? 0.26 : 0.4, 0.42, 0.08, BI, { b: 0.015 });
      for (let i = 0; i < 7; i++) {
        const a = -1.82 + i * 0.25,
          c = i % 2 ? '#d9d0ba' : '#b04a34',
          u = i == 5 ? 0.22 : 0;
        q4(g, [a, 2.02 - u, 0.42], [a + 0.25, 2.02 - u, 0.42], [a + 0.25, 2.48, 0.02], [a, 2.48, 0.02], dk(c, 0.75), dk(c, 0.75), c, c);
        q4(g, [a, 1.88 - u, 0.42], [a + 0.25, 1.88 - u, 0.42], [a + 0.25, 2.02 - u, 0.42], [a, 2.02 - u, 0.42], dk(c, 0.7));
      }
      cihly(g, r, 34, 0.3, 1.0, 1.9, 4.6, CIHLA, { w: 0.24, h: 0.09, z: 0.014, ok: (x, y) => Math.hypot((x - 0.66) / 0.34, (y - 3.4) / 1.2) < 1 });
      // vývěsní preclík
      nos(g, [1.95, 2.95, 0.02], [1.95, 2.95, 0.42], 0.04, 0.05, '#2b2724');
      g.push().t(1.92, 2.56, 0.2).ry(0.5);
      pipe(
        g,
        crv(
          [
            [-0.05, 0.3, 0.02],
            [0.24, 0.12, 0],
            [0.24, -0.14, 0],
            [0, -0.04, 0],
            [-0.24, -0.14, 0],
            [-0.24, 0.12, 0],
            [0.05, 0.3, -0.02]
          ],
          16
        ),
        0.05,
        '#d0a040',
        { seg: 5 }
      );
      g.pop();
    });
    strana(g, W, D, 1, g => {
      cihly(g, r, 70, -2.4, 2.4, 0.5, 5.6, CIHLA, {
        w: 0.26,
        h: 0.1,
        z: 0.014,
        ok: (x, y) =>
          nz2(x * 0.8 + s, y * 0.8) > 0.56 &&
          !ot.some(q => q[0] == 1 && Math.abs(q[1] - x) < q[3] / 2 + 0.2 && y > q[2] - 0.2 && y < q[2] + q[4] + 0.2)
      });
      // prasklina a dřevěné vzpěry
      for (let k = 0, x = 0.7, y = H; k < 9; k++) {
        const X = x + r.f(-0.2, 0.26),
          Y = y - 0.6;
        pas(g, [x, y], [X, Y], 0.09 - k * 0.006, 0.02, '#1f1a16');
        x = X;
        y = Y;
      }
      for (const x of [-0.75, 2.05]) {
        nos(g, [x, 0.05, 0.27], [x, 4.1, 0.04], 0.13, 0.13, '#6b5238', { n: 2 });
        kv(g, x, 4.0, 0.05, 0.5, 0.24, 0.12, '#5a4430', { plain: true });
      }
    });
    // stupňovitý štít vpředu i vzadu
    const ST: V2[] = [[W / 2 + 0.06, 0]],
      nk = 5;
    for (let i = 0; i < nk; i++) {
      const x = lp(W / 2 + 0.06, 0.34, i / nk),
        x1 = lp(W / 2 + 0.06, 0.34, (i + 1) / nk),
        y = 0.62 + i * 0.6;
      ST.push([x, y], [x1, y]);
    }
    ST.push([0.34, 0.62 + (nk - 1) * 0.6 + 0.42]);
    const OB = [
      ...ST,
      ...ST.slice()
        .reverse()
        .map(([x, y]) => [-x, y] as V2)
    ];
    for (const f of [1, -1]) {
      g.push().t(0, H + 0.1, f > 0 ? D / 2 + 0.05 : -D / 2 + 0.24);
      // vpravo nahoře kus štítu chybí
      const O2 = f > 0 ? OB.map(([x, y]) => (x > 0.9 && y > 1.5 && y < 2.3 ? [x - 0.22, y - 0.5] : [x, y]) as V2) : OB;
      ext(g, O2, 0.3, OM, BI);
      if (f > 0) {
        ST.forEach((p, i) => {
          if (i && i % 2 && i < ST.length - 1)
            for (const q of [-1, 1])
              if (!(q > 0 && i == 5)) {
                const w = p[0] - ST[i + 1][0] + 0.12;
                kv(g, q * (p[0] - w / 2 + 0.06), p[1], -0.15, w, 0.1, 0.42, BI, { b: 0.02 });
              }
        });
        kv(g, 0, ST[ST.length - 1][1], -0.15, 0.84, 0.1, 0.42, BI, { b: 0.02 });
        pipe(
          g,
          [
            [0, 3.5, -0.15],
            [0, 3.92, -0.15]
          ],
          [0.06, 0.02],
          '#4a4038',
          { seg: 5 }
        );
        for (const x of [-0.72, 0.72])
          g.at(x, 0.42, 0.02, g => oblouk(g, 0.5, 0.95, { sv: on && x < 0, hl: 0.01, nx: 2, ny: 3, t: 0.05, ram: BIc, lem: BI, lw: 0.09, n: 5 }));
        g.at(0, 1.62, 0.02, g => oblouk(g, 0.62, 0.95, { sv: on, hl: 0.01, nx: 2, ny: 2, t: 0.05, ram: BIc, lem: BI, lw: 0.09, n: 5 }));
        // zdvihací trám s kladkou
        nos(g, [0, 2.86, -0.1], [0, 2.86, 0.62], 0.13, 0.16, '#4a3624');
        (g
          .push()
          .t(0, 2.66, 0.52)
          .ry(PI / 2),
          disc(g, 0.13, '#3a3531', { seg: 9 }),
          g.pop());
        lano(g, [0, 2.66, 0.52], [0, 1.4, 0.5], 0, 0.018, '#8a7a5c', 1);
        pipe(
          g,
          [
            [0, 1.4, 0.5],
            [0, 1.26, 0.5],
            [0.08, 1.2, 0.5],
            [0.12, 1.3, 0.5]
          ],
          0.025,
          '#2b2724',
          { seg: 4 }
        );
      }
      g.pop();
    }
    // strmá tašková střecha, na boku chybí tašky
    g.push()
      .t(0, H + 0.12, 0)
      .ry(PI / 2);
    sedlo(g, D - 0.5, W + 0.3, 2.95, TA, {
      krok: 0.36,
      nv: 9,
      tl: 0.1,
      lem: '#5a3024',
      dira: o.txt === 'cele' ? undefined : (S, i, k) => S > 0 && Math.hypot((i - 8.5) / 2.2, (k - 5) / 2.4) + ((i * 5 + k * 7) % 4) * 0.08 < 1
    });
    g.pop();
    for (let i = 0; i < 5; i++)
      nos(g, [1.05, H + 1.62, 0.4 - i * 0.42 - 1], [1.55, H + 0.92, 0.4 - i * 0.42 - 1], 0.06, 0.06, '#4a3624', { cap: false });
    q4(g, [1.9, H + 0.35, 1.0], [1.9, H + 0.35, -2.2], [0.3, H + 2.4, -2.2], [0.3, H + 2.4, 1.0], '#120e0c');
    kv(g, -0.95, H + 1.4, -1.0, 0.62, 2.15, 0.62, zatek('#8c4a36', { s, f: 2 }), { b: 0.03 });
    kv(g, -0.95, H + 3.55, -1.0, 0.76, 0.12, 0.76, KA, { b: 0.02 });
    g.pop();
    // lucerna u dveří, schod
    nos(g, [0.42, 2.42, 2.55], [0.42, 2.5, 2.92], 0.04, 0.05, '#2b2724');
    svitidlo(g, 0.42, 2.3, 2.86, 0.12, '#ffb45c', on);
    kv(g, 1.15, 0, 2.78, 1.25, 0.22, 0.42, KA, { b: 0.04 });
  },
  lanovka(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BE = zatek('#b0aa9a', { s, k: 0.55, low: 0.9 }),
      BT = zatek('#8f897b', { s: s + 4, k: 0.5 }),
      OC = worn('#5f8288', 0.42, { s: s + 7, f: 1.1, low: 1.5 }),
      TM = '#35322e',
      // stanice u propasti: sloup stojí na straně, kam vede lano, a lano je celé
      cela = o.txt === 'k zapadu' || o.txt === 'k vychodu',
      Z = o.txt === 'k zapadu' ? -1 : 1,
      K1 = Z > 0 ? 1 : 3,
      SX = -2.45 * Z,
      SW = 2.95,
      SH = 4.3;
    kv(g, 0, 0, 0, 7.94, 0.18, 3.94, BT, { b: 0.04 });
    // stanice: betonová krabice s velkým otvorem k lanu, zaoblená střecha
    g.push().t(SX, 0.18, 0);
    krabice(g, SW, 3.6, 0, SH, BE, {
      krok: 0.66,
      cx: Z > 0 ? [[-1.05, 0.95], [-1.35, 1.35], [], [-0.6, 0.6]] : [[-1.05, 0.95], [-0.6, 0.6], [], [-1.35, 1.35]],
      cy: [0.95, 1.7, 2.55, 3.75],
      dira: (S, x, y) => (S == 0 && Math.abs(x + 0.05) < 1 && y > 0.95 && y < 2.55) || (S == K1 && Math.abs(x) < 1.35 && y > 1.7 && y < 3.75)
    });
    strana(g, SW, 3.6, 0, g => {
      g.at(-0.05, 0.95, 0, g => okno(g, r, 2, 1.6, { sv: on, nx: 4, ny: 2, hl: 0.16, ram: '#5a564c', t: 0.07, rozbite: false }));
      // mozaika: hory a slunce
      const MO = (i: number, k: number): Cl | null => {
        const x = i / 13,
          y = k / 5,
          h1 = 0.78 - Math.abs(x - 0.33) * 2.1,
          h2 = 0.62 - Math.abs(x - 0.72) * 1.9;
        if (nz(i * 1.7 + s, k * 1.7) > 0.82) return null;
        if (y < h1 || y < h2) return y > Math.max(h1, h2) - 0.24 ? '#e6e0d0' : (i + k) % 3 ? '#3f6f80' : '#2f5668';
        return Math.hypot((x - 0.9) * 2.2, y - 0.75) < 0.36 ? '#c9482e' : (i * 3 + k) % 4 ? '#d3a758' : '#c08f46';
      };
      tiles(g, 14, 6, (u, v) => [-1.25 + u * 2.4, 2.85 + v * 0.98, 0.015], MO, { merge: true });
      for (const q of [-1, 1]) kv(g, q * 1.4, 0, 0.02, 0.16, SH, 0.1, BT, { b: 0.02 });
    });
    strana(g, SW, 3.6, K1, g => {
      // vnitřek otvoru se svítící nástupní hranou a hnacím kolem
      const [c, e] = zar('#ffb45c', 0.4);
      q4(
        g,
        [-1.35, 1.7, -1.1],
        [1.35, 1.7, -1.1],
        [1.35, 3.75, -1.1],
        [-1.35, 3.75, -1.1],
        on ? dk(c, 0.35) : '#0e0d0c',
        undefined,
        on ? dk(c, 0.9) : '#171412',
        undefined,
        on ? e : 0
      );
      for (const x of [-1.35, 1.35]) q4(g, [x, 1.7, 0], [x, 1.7, -1.1], [x, 3.75, -1.1], [x, 3.75, 0], '#6a6458', '#2a2622', '#2a2622', '#6a6458');
      q4(g, [-1.35, 1.7, 0], [1.35, 1.7, 0], [1.35, 1.7, -1.1], [-1.35, 1.7, -1.1], '#7d776b', '#7d776b', '#3a352f', '#3a352f');
      kv(g, 0, 1.52, 0.18, 3.0, 0.16, 0.66, BT, { b: 0.03 });
      zabradli(
        g,
        [
          [-1.45, 1.68, 0.46],
          [-0.5, 1.68, 0.46]
        ],
        0.75,
        OC,
        { krok: 0.5, tl: 0.05 }
      );
      for (const q of [-1.5, 1.5]) kv(g, q, 0, 0.12, 0.26, 4.2, 0.3, BE, { b: 0.04 });
      nos(g, [-1.7, 3.95, 0.12], [1.7, 3.95, 0.12], 0.34, 0.42, BE, { n: 3 });
    });
    strana(g, SW, 3.6, 4 - K1, g =>
      pn(g, [-0.55, 0, 0.02], [0.55, 0, 0.02], [0.55, 2.1, 0.02], [-0.55, 2.1, 0.02], 3, 3, worn('#5f6f6a', 0.4, { s, f: 2 }))
    );
    kv(g, 0, SH, 0, SW + 0.5, 0.26, 4.0, BT, { b: 0.06 });
    // hnací kolo na střeše a kozlík s kladkami
    g.push()
      .t(-0.25, SH + 0.62, 0)
      .rx(PI / 2);
    kolo(g, 1.15, 0.13, worn('#b05a34', 0.3, { s, f: 1.6 }), { lou: 6, seg: 22, naboj: 0.2 });
    g.pop();
    kv(g, -0.25, SH + 0.26, 0, 0.5, 0.34, 0.5, TM, { b: 0.05 });
    kv(g, -1.05, SH + 0.26, 1.2, 0.8, 0.62, 0.9, worn('#6b7268', 0.35, { s, f: 2 }), { b: 0.04 });
    g.push().t(0.0, SH + 0.28, 1.93);
    napis(g, 'КАНАТКА', 0.46, on ? zar('#ffb45c', 0.5)[0] : '#8a3a28', {
      hl: 0.08,
      t: 0.075,
      gap: 2.0,
      e: on ? zar('#ffb45c', 0.5)[1] : 0,
      vynech: i => i == 17
    });
    g.pop();
    g.pop();
    // sloup: zužující se příhrada s výložníkem
    const PX = 2.75 * Z;
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) kv(g, PX + x, 0.18, z, 0.6, 0.4, 0.6, BE, { b: 0.05 });
    mriz(g, mezi(roh(PX - 0.9, PX + 0.9, -0.9, 0.9, 0.5), roh(PX - 0.34, PX + 0.34, -0.34, 0.34, 11.1)), 8, 0.17, 0.12, OC, {
      chybi: (i, k) => i == 0 && k == 3
    });
    zebrik(g, [PX + 0.4, 0.5, 0.95], [PX + 0.12, 11, 0.42], 0.36, 20, TM, [1, 0, 0], 0.04);
    const YV = 11.15;
    nos(g, [PX, YV, -1.75], [PX, YV, 1.75], 0.3, 0.3, OC, { n: 4 });
    for (const q of [-1, 1]) {
      nos(g, [PX, YV - 1.1, q * 0.3], [PX, YV - 0.1, q * 1.4], 0.12, 0.14, OC);
      kv(g, PX, YV + 0.12, q * 1.4, 1.5, 0.12, 0.16, TM, { b: 0.02 });
      for (let i = 0; i < 4; i++) {
        (g.push().t(PX - 0.6 + i * 0.4, YV + 0.36, q * 1.4), valec(g, [0, 0, -0.07], [0, 0, 0.07], 0.17, worn('#b05a34', 0.3, { s }), 9), g.pop());
      }
    }
    zabradli(
      g,
      [
        [PX - 0.5, YV + 0.15, -1.1],
        [PX - 0.5, YV + 0.15, 1.1]
      ],
      0.6,
      TM,
      { krok: 0.7, tl: 0.04 }
    );
    svitidlo(g, PX, YV + 0.78, 0, 0.14, '#ff1c0c', on, 1.1);
    nos(g, [PX, YV + 0.1, 0], [PX, YV + 0.7, 0], 0.05, 0.05, TM);
    // nosná lana ze stanice přes sloup; přední pokračuje, zadní je přetržené
    const LA: V3 = [SX - 0.25 * Z, 5.1, 1.4],
      LB: V3 = [PX, YV + 0.55, 1.4],
      na = (t: number): V3 => [lp(LA[0], LB[0], t), lp(LA[1], LB[1], t) - 4 * 0.55 * t * (1 - t), 1.4];
    lano(g, LA, LB, 0.55, 0.05, '#1c1a18', 12, 4);
    if (!cela) {
      pipe(
        g,
        crv(
          [
            LB,
            [PX + 0.85, YV + 0.36, 1.4],
            [PX + 1.3, YV - 0.7, 1.42],
            [PX + 1.42, YV - 2.1, 1.46],
            [PX + 1.22, YV - 3.1, 1.52],
            [PX + 1.42, YV - 3.7, 1.6]
          ],
          13
        ),
        0.05,
        '#1c1a18',
        { seg: 4 }
      );
      for (const [x, z] of [
        [-0.12, 0.05],
        [0.04, 0.12],
        [0.14, -0.06]
      ])
        nos(g, [PX + 1.42, YV - 3.68, 1.6], [PX + 1.42 + x, YV - 3.98, 1.6 + z], 0.025, 0.025, '#4a443c', { cap: false });
    }
    // lucerny pověšené na předním laně: za tmy je vidět, kudy se jezdilo
    for (const [i, t] of [0.09, 0.2, 0.31, 0.42, 0.74, 0.84, 0.94].entries()) {
      const [x, y, z] = na(t);
      nos(g, [x, y, z], [x, y - 0.2, z], 0.03, 0.03, TM, { cap: false });
      svitidlo(g, x, y - 0.33, z, 0.13, i % 3 == 1 ? '#ff7a34' : '#ffb95e', on && i != 3, 1.0);
    }
    lano(g, [LA[0], LA[1], -1.4], [LB[0], LB[1], -1.4], 0.55, 0.05, '#1c1a18', 12, 4);
    if (!cela)
      pipe(
        g,
        crv(
          [
            [PX, YV + 0.55, -1.4],
            [PX + 0.85, YV + 0.3, -1.42],
            [PX + 1.2, 9.4, -1.5],
            [PX + 1.15, 6, -1.55],
            [PX + 0.95, 2.6, -1.5],
            [PX + 0.8, 0.6, -1.35],
            [PX + 0.35, 0.24, -1.2],
            [PX - 0.3, 0.24, -1.45],
            [PX + 0.1, 0.25, -1.75],
            [PX + 0.6, 0.27, -1.6],
            [PX + 0.4, 0.3, -1.25],
            [PX - 0.1, 0.3, -1.3]
          ],
          30
        ),
        0.05,
        '#1c1a18',
        { seg: 4 }
      );
    const kabina = (CE: CF, KR: CF, sviti: boolean) => kabinaLanovky(g, CE, KR, sviti);
    if (cela) return;
    // kabina visí mezi stanicí a sloupem, trochu nakřivo
    const K = na(0.6);
    g.push().t(...K);
    for (const x of [-0.3, 0.3]) valec(g, [x, 0.06, -0.06], [x, 0.06, 0.06], 0.14, TM, 8);
    g.rz(0.09);
    kv(g, 0, -0.14, 0, 0.8, 0.16, 0.14, TM, { b: 0.02 });
    pipe(
      g,
      [
        [0, -0.1, 0],
        [0, -0.75, 0.02],
        [0, -1.15, -0.25],
        [0, -1.35, -0.25]
      ],
      0.07,
      TM,
      { seg: 5 }
    );
    g.push().t(0, -3.3, -0.25);
    const KR = worn('#d9d0ba', 0.3, { s: s + 5, f: 1.8 });
    kabina(worn('#b8432c', 0.3, { s: s + 3, f: 1.8 }), KR, on);
    g.pop();
    g.pop();
    // druhá kabina spadla mezi stanici a sloup, leží na boku a okna má venku
    g.push().t(-0.32, 0.8, 0.98).ry(0.12).rz(-1.28).rx(0.2).s(0.8, 0.84, 0.86);
    kabina(worn('#d39c34', 0.3, { s: s + 9, f: 1.6 }), KR, false);
    g.pop();
    for (let i = 0; i < 9; i++)
      (g
        .push()
        .t(r.f(0.2, 1.5), 0.19, r.f(1.45, 1.85))
        .ry(r() * 3),
        kv(g, 0, 0, 0, r.f(0.08, 0.2), 0.03, r.f(0.06, 0.14), i % 3 ? '#9fb4b6' : '#d39c34', { plain: true, e: i % 3 ? -0.8 : 0 }),
        g.pop());
  } /** Nosné lano přes propast s jedinou kabinou. */,
  lano_udoli(g, r, o) {
    const s = r.f(0, 40),
      TM = '#35322e',
      Y = 11.7,
      X = 17.25,
      PR = 1.7;
    for (const z of [-1.4, 1.4]) lano(g, [-X, Y, z], [X, Y, z], PR, 0.055, '#1c1a18', 34, 4);
    const t = o.txt === 'jede' ? 0.93 : 0.47,
      y = Y - 4 * PR * t * (1 - t);
    g.push().t(lp(-X, X, t), y, 1.4);
    for (const x of [-0.3, 0.3]) valec(g, [x, 0.06, -0.06], [x, 0.06, 0.06], 0.14, TM, 8);
    g.rz(o.txt === 'jede' ? 0 : 0.11);
    kv(g, 0, -0.14, 0, 0.8, 0.16, 0.14, TM, { b: 0.02 });
    nos(g, [0, -0.1, 0], [0, -1.35, 0], 0.09, 0.09, TM);
    g.push().t(0, -3.3, 0);
    kabinaLanovky(g, worn('#b8432c', 0.3, { s: s + 3, f: 1.8 }), worn('#d9d0ba', 0.3, { s: s + 5, f: 1.8 }), !!o.on);
    g.pop();
    g.pop();
  },
  vez_svan(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      KA = (p: V3): C3 => {
        const k = Math.floor(p[1] / 0.38),
          c = dk(mx('#b0a28b', '#7b7160', nz2(p[0] * 1.6 + s, p[1] * 1.6, p[2] * 1.6)), lp(0.74, 1.2, nz((p[0] + p[2]) * 2.3 + k * 3.7, k * 2.1, s)));
        return mx(
          mx(c, '#3f4430', 0.45 * sst(0.55, 0.78, nz2(p[0] * 0.9 + 5, p[1] * 0.35, p[2] * 0.9 + s)) * sst(9, 2, p[1])),
          '#37322b',
          0.5 * sst(1.2, 0, p[1])
        );
      },
      DR = '#5a4632',
      R0 = 3.5,
      R1 = 2.8,
      H = 11.3,
      wy = (y: number) => lp(R0, R1, y / H);
    // zděný zužující se dřík: každé pole jiný kámen
    const ot = [
      [0, 0.15, 3.55, 0.82, 1.35],
      [0, -0.45, 7.3, 0.34, 0.7],
      [0, 0.45, 9.6, 0.34, 0.62],
      [1, 0.3, 5.6, 0.34, 0.7],
      [1, -0.35, 8.7, 0.34, 0.62],
      [3, 0, 7.5, 0.34, 0.7]
    ];
    krabice(g, R0, R0, 0, H, KA, {
      w1: R1,
      d1: R1,
      krok: 0.43,
      cx: [0, 1, 2, 3].map(S => ot.filter(q => q[0] == S).flatMap(q => [q[1] - q[3] / 2, q[1] + q[3] / 2].map(x => (x * R0) / wy(q[2])))),
      cy: ot.flatMap(q => [q[2], q[2] + q[4]]),
      dira: (S, x, y) => ot.some(q => q[0] == S && Math.abs((x * wy(y)) / R0 - q[1]) < q[3] / 2 && y > q[2] && y < q[2] + q[4]),
      j: 0.2,
      pole: true
    });
    // vystouplé kameny
    for (const S of [0, 1, 2, 3])
      strana(g, 0, 0, S, g => {
        for (let i = 0; i < 46; i++) {
          const y = r.f(0.2, H - 0.4),
            w = wy(y),
            x = r.f(-w / 2 + 0.2, w / 2 - 0.2),
            a = r.f(0.14, 0.26),
            b = r.f(0.08, 0.13);
          if (ot.some(q => q[0] == S && Math.abs(x - q[1]) < q[3] / 2 + a && y > q[2] - b && y < q[2] + q[4] + b)) continue;
          kv(g, x, y - b, w / 2, a * 2, b * 2, 0.09, dk(KA([x, y, S]), r.f(0.85, 1.25)), { b: 0.03 });
        }
        for (const [Q, x, y, w, h] of ot) {
          if (Q != S) continue;
          g.push().t(x, y, wy(y) / 2);
          if (w > 0.5) {
            pn(g, [-w / 2, 0, -0.2], [w / 2, 0, -0.2], [w / 2, h, -0.2], [-w / 2, h, -0.2], 4, 1, p =>
              dk('#6b4a30', 0.7 + 0.5 * nz(Math.floor(p[0] * 6), 3))
            );
            for (const q of [0.3, 1.0]) nos(g, [-w / 2, q, -0.17], [w / 2, q, -0.17], 0.03, 0.1, '#2a211a');
            kv(g, 0, h, -0.02, w + 0.5, 0.2, 0.3, DR, { b: 0.03 });
            kv(g, 0, -0.14, 0.22, w + 0.5, 0.13, 0.72, DR, { b: 0.02 });
          } else {
            const [c, e] = zar('#ffa24a', 0.66);
            q4(
              g,
              [-w / 2, 0, -0.12],
              [w / 2, 0, -0.12],
              [w / 2, h, -0.12],
              [-w / 2, h, -0.12],
              on && y != 8.7 ? dk(c, 0.7) : '#0d0b0a',
              undefined,
              on && y != 8.7 ? c : '#171310',
              undefined,
              on && y != 8.7 ? e : 0
            );
            kv(g, 0, h, 0, w + 0.26, 0.12, 0.14, '#8a7f6c', { b: 0.02 });
          }
          g.pop();
        }
      });
    // koruna: krakorce, prsa s oblouky, ulomený pravý přední roh
    g.push().t(0, H, 0);
    for (const S of [0, 1, 2, 3])
      strana(g, R1, R1, S, g => {
        for (let i = 0; i < 5; i++) {
          const x = -1.32 + i * 0.66;
          for (const [y, q] of [
            [-0.42, 0.14],
            [-0.22, 0.3],
            [0, 0.46]
          ])
            kv(g, x, y, q / 2 - 0.05, 0.28, 0.21, q, KA, { b: 0.03 });
        }
        const L = R1 + 0.92,
          zu = (x: number) => S == 0 && x > 0.9;
        zed(g, deli(-L / 2, L / 2, 0.42), [0.2, 0.55, 0.95, 1.35], (x, y) => [x, y, 0.46], KA, {
          j: 0.13,
          dira: (x, y) => (zu(x) && y > 0.5) || (S == 1 && x < -1.2 && y > 0.6)
        });
        zed(
          g,
          deli(-L / 2, L / 2, 0.42),
          [0.2, 0.75, 1.35],
          (x, y) => [x, y, 0.16],
          p => dk(KA(p), 0.5),
          { j: 0.1, dira: (x, y) => (zu(x) && y > 0.5) || (S == 1 && x < -1.2 && y > 0.6) }
        );
        for (let i = 0; i < 4; i++) {
          const x = -1.42 + i * 0.95;
          if (zu(x) || (S == 1 && x < -1.2)) continue;
          kv(g, x, 1.35, 0.31, 0.6, 0.55, 0.34, KA, { b: 0.05 });
          const sv = on && (S == 0 ? i < 2 : S == 1 && i == 2),
            [c, e] = zar('#ffa24a', 0.6);
          kv(g, x + 0.47, 0.62, 0.47, 0.2, 0.36, 0.03, sv ? c : '#15110e', { plain: true, e: sv ? e : 0 });
        }
      });
    zed(
      g,
      deli(-R1 / 2 - 0.46, R1 / 2 + 0.46, 0.6),
      deli(-R1 / 2 - 0.46, R1 / 2 + 0.46, 0.6),
      (x, z) => [x, 0.2, -z],
      p => dk(KA(p), 0.6)
    );
    // signální oheň v ulomeném rohu, nízká břidlicová střecha na trámcích
    if (on)
      (g.push().t(1.36, 0.36, 1.36),
        rot(
          g,
          [
            [0.12, 0],
            [0.32, 0.2],
            [0.35, 0.25]
          ],
          '#2a2421',
          { seg: 8, both: true }
        ),
        fire(g, r, 0.3, 1.0, 7),
        g.pop());
    for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) nos(g, [x, 0.2, z], [x, 2.05, z], 0.16, 0.16, DR);
    g.at(0, 2.05, 0, g => {
      sedlo(g, 2.75, 2.75, 1.05, p => dk(mx('#5f6468', '#3d4144', nz2(p[0] * 2 + s, p[2] * 2)), 1), {
        krok: 0.34,
        nv: 4,
        tl: 0.12,
        lem: DR,
        dira: (S, i, k) => S > 0 && i == 6 && k < 2
      });
      for (const f of [0, 1])
        (g
          .push()
          .ry(f ? PI / 2 : -PI / 2)
          .t(0, 0, 1.0),
          stit(g, 2.1, 0.78, '#4a3a2a', 2),
          g.pop());
    });
    g.pop();
    // žebřík ke dveřím, pochodeň, koberec přes práh
    strana(g, 0, 0, 0, g => {
      zebrik(g, [0.0, 0.05, 1.98], [0.1, 3.75, 1.86], 0.5, 11, '#7a6244', [1, 0, 0], 0.07);
      g.push()
        .t(-0.98, 6.95, wy(6) / 2 + 0.09)
        .rx(-0.03);
      tiles(
        g,
        7,
        11,
        (u, v) => [-0.42 + u * 0.84, -2.1 + v * 2.1, 0.02 + 0.03 * Math.sin(u * 9 + v * 2)],
        (i, k) =>
          k < 1 && i > 4
            ? null
            : i == 0 || i == 6 || k == 0 || k == 10
              ? '#d8c08a'
              : Math.abs(i - 3) + (Math.abs(((k + 1) % 4) - 2) as number) < 2
                ? i == 3 && k % 4 == 1
                  ? '#d8c08a'
                  : '#22343f'
                : '#a8281e',
        { merge: true, j: 0.08 }
      );
      nos(g, [-0.48, 0.02, 0.0], [0.48, 0.02, 0.0], 0.06, 0.06, DR);
      g.pop();
      nos(g, [0.95, 4.35, wy(4) / 2], [0.98, 4.75, wy(4) / 2 + 0.24], 0.05, 0.05, '#2a2421');
      if (on) (g.push().t(0.98, 4.72, wy(4) / 2 + 0.2), fire(g, r, 0.11, 0.42, 5), g.pop());
    });
    // suť a kameny u paty
    for (let i = 0; i < 12; i++) {
      const q = r.ch(0.5);
      g.push().t(q ? r.f(-1.7, 1.8) : 1.82, 0, q ? 1.84 : r.f(-1.7, 1.7));
      stone(g, r, 0.28, 0.2, 0.24, '#8a7f6c');
      g.pop();
    }
  },
  rampa(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BE = zatek('#9a9486', { s, k: 0.5, low: 0.5 }),
      BI = worn('#cfcabb', 0.24, { s: s + 3, f: 0.9, rust: '#8a5a3c' }),
      SE = worn('#7f8c84', 0.32, { s: s + 5, f: 0.9 }),
      OR = worn('#b8562c', 0.38, { s: s + 9, f: 1.1 }),
      TM = '#35322e',
      RX = 1.75,
      RZ = -1.75,
      TX = -2.75,
      TZ = 2.75;
    // betonová plocha s jímkou pod raketou
    const PLO = (x0: number, x1: number, z0: number, z1: number) =>
      kv(g, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 1.0, z1 - z0, BE, {
        b: 0.05,
        top: (p: V3) => mx(BE([p[0], p[2], 1]), '#2a2521', 0.75 * sst(5.5, 2, Math.hypot(p[0] - RX, p[2] - RZ)))
      });
    PLO(-5.96, RX - 2.1, -5.96, 5.96);
    PLO(RX + 2.1, 5.96, -5.96, 5.96);
    PLO(RX - 2.1, RX + 2.1, -5.96, RZ - 2.1);
    PLO(RX - 2.1, RX + 2.1, RZ + 2.1, 5.96);
    q4(
      g,
      [RX - 2.1, 0.12, RZ + 2.1],
      [RX + 2.1, 0.12, RZ + 2.1],
      [RX + 2.1, 0.12, RZ - 2.1],
      [RX - 2.1, 0.12, RZ - 2.1],
      '#14110f',
      '#1b1713',
      '#0f0d0b',
      '#14110f'
    );
    for (const [x, z] of [
      [-4.2, -4.2],
      [-4.2, 0.4],
      [0.9, 4.2]
    ])
      pn(g, [x - 1, 1.012, z + 1], [x + 1, 1.012, z + 1], [x + 1, 1.012, z - 1], [x - 1, 1.012, z - 1], 1, 1, '#4d483f');
    // žlutočerné hrany jímky
    for (const [a, b] of [
      [
        [RX - 2.2, RZ + 2.2],
        [RX + 2.2, RZ + 2.2]
      ],
      [
        [RX + 2.2, RZ + 2.2],
        [RX + 2.2, RZ - 2.2]
      ],
      [
        [RX + 2.2, RZ - 2.2],
        [RX - 2.2, RZ - 2.2]
      ],
      [
        [RX - 2.2, RZ - 2.2],
        [RX - 2.2, RZ + 2.2]
      ]
    ] as [V2, V2][])
      for (let i = 0; i < 11; i++) {
        const P = (t: number): V3 => [lp(a[0], b[0], t), 1.05, lp(a[1], b[1], t)];
        nos(g, P(i / 11), P((i + 1) / 11), 0.24, 0.12, i % 2 ? '#c9a030' : '#26221e', { cap: false });
      }
    // na rampě je tolik rakety, kolik se přivezlo dílů
    g.push().t(RX, 0, RZ);
    const dily = o.txt === 'bez' ? 0 : o.txt?.[0] === 'd' ? +o.txt.slice(1) : 10;
    if (dily) raketa(g, s, on, dily);
    // čtyři podpěrné okvětní nosníky; jeden odklopený
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        ot = i == 0;
      g.push().ry(-a).t(2.95, 1.0, 0);
      kv(g, 0, 0, 0, 0.7, 0.6, 1.2, OR, { b: 0.05 });
      g.t(0, 0.5, 0).rz(ot ? -0.42 : 0.3);
      const A = [
          [-0.16, 0, 0.42],
          [0.16, 0, 0.42],
          [0.16, 0, -0.42],
          [-0.16, 0, -0.42]
        ] as V3[],
        B = [
          [-0.1, 5.2, 0.2],
          [0.08, 5.2, 0.2],
          [0.08, 5.2, -0.2],
          [-0.1, 5.2, -0.2]
        ] as V3[];
      mriz(g, mezi(A, B), 5, 0.12, 0.09, OR, { vzor: 'Z' });
      kv(g, -0.18, 5.1, 0, 0.4, 0.24, 0.6, TM, { b: 0.04 });
      nos(g, [0.3, -0.4, 0], [0.75, 0.3, 0], 0.34, 0.5, TM);
      g.pop();
    }
    g.pop();
    // ——— obslužná věž ———
    g.push().t(TX, 1.0, TZ);
    for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) kv(g, x, 0, z, 0.7, 0.3, 0.7, BE, { b: 0.04 });
    const V = mezi(roh(-1.2, 1.2, -1.2, 1.2, 0.3), roh(-1.05, 1.05, -1.05, 1.05, 21.6));
    mriz(g, V, 11, 0.2, 0.13, OR, { chybi: (i, k) => (i == 0 && k == 5) || (i == 1 && (k == 2 || k == 8)) });
    // výtahová šachta uvnitř a kabina
    for (const [x, z] of [
      [-0.45, 0.45],
      [0.45, 0.45],
      [0.45, -0.45],
      [-0.45, -0.45]
    ])
      nos(g, [x, 0.3, z], [x, 21.3, z], 0.07, 0.07, TM, { cap: false });
    kv(g, 0, 7.4, 0, 0.85, 1.5, 0.85, worn('#c9a030', 0.35, { s, f: 1.6 }), { b: 0.03 });
    for (let k = 1; k < 6; k++) {
      const y = 0.3 + (21.3 / 11) * 2 * k;
      kv(g, 0, y, 0, 3.0, 0.1, 3.0, worn('#5a5048', 0.45, { s: s + k, f: 1.2 }), { b: 0.02 });
      zabradli(
        g,
        [
          [-1.45, y + 0.1, 1.45],
          [1.45, y + 0.1, 1.45],
          [1.45, y + 0.1, -1.45]
        ],
        0.75,
        OR,
        { r, krok: 1.45, tl: 0.05, chybi: 0.12 }
      );
      if (k % 2) svitidlo(g, 1.45, y + 1.0, 1.45, 0.14, '#ff1c0c', on, 1.1);
    }
    // schodiště cikcak na levém boku
    for (let k = 0; k < 11; k++) {
      const y = 0.3 + (21.3 / 11) * k,
        d = k % 2 ? 1 : -1;
      nos(g, [-1.5, y, d * 1.0], [-1.45, y + 21.3 / 11, -d * 1.0], 0.5, 0.07, '#5a5048', { cap: false });
      nos(g, [-1.75, y + 0.7, d * 1.0], [-1.7, y + 0.7 + 21.3 / 11, -d * 1.0], 0.04, 0.05, OR, { cap: false });
    }
    // hlavice s jeřábkem a bleskosvodem
    kv(g, 0, 21.6, 0, 2.6, 0.18, 2.6, TM, { b: 0.03 });
    mriz(g, mezi(roh(-0.5, 0.5, -0.5, 0.5, 21.75), roh(-0.09, 0.09, -0.09, 0.09, 24.6)), 4, 0.09, 0.07, OR, { vzor: 'Z' });
    svitidlo(g, 0, 24.75, 0, 0.2, '#ff1c0c', on, 1.2);
    // ramena k raketě: ve směru (1, −1); prostřední visí ulomené
    g.push().ry(PI / 4);
    const dl = Math.hypot(RX - TX, RZ - TZ);
    for (const [y, L, w] of [
      [17.0, dl - 1.25, 0],
      [12.4, dl - 1.3, 1],
      [7.4, dl - 1.7, 0]
    ] as V3[]) {
      g.push().t(1.3, y, 0);
      if (w) g.rz(-1.05);
      const l = L - 1.3 - (w ? 1.0 : 0);
      mriz(
        g,
        mezi(
          [
            [0, 0, 0.42],
            [0, 0.85, 0.42],
            [0, 0.85, -0.42],
            [0, 0, -0.42]
          ],
          [
            [l, 0, 0.3],
            [l, 0.6, 0.3],
            [l, 0.6, -0.3],
            [l, 0, -0.3]
          ]
        ),
        5,
        0.11,
        0.08,
        OR,
        { vzor: 'Z' }
      );
      if (!w) {
        kv(g, l * 0.98, -0.05, 0, 0.34, 0.85, 0.95, TM, { b: 0.04 });
        pipe(
          g,
          crv(
            [
              [0.1, 0.95, 0.2],
              [l * 0.5, 0.86, 0.24],
              [l, 0.75, 0.15],
              [l + 0.4, 0.2, 0.1]
            ],
            8
          ),
          0.08,
          '#8a8476',
          { seg: 5 }
        );
      }
      g.pop();
    }
    // přerušené hadice z ulomeného ramene
    for (const z of [-0.2, 0.15])
      pipe(
        g,
        crv(
          [
            [1.3, 12.9, z],
            [2.0, 12.6, z],
            [2.3, 10.5, z + 0.1],
            [2.2, 8.6 + z, z]
          ],
          9
        ),
        0.06,
        '#1f1c1a',
        { seg: 4 }
      );
    g.pop();
    // bouda u paty s okny
    g.push().t(0.35, 0, 2.05);
    kv(g, 0, 0, 0, 2.7, 1.7, 1.0, SE, { b: 0.04 });
    kv(g, 0, 1.7, 0, 2.9, 0.12, 1.2, BE, { b: 0.03 });
    for (const x of [-0.75, 0.15]) g.at(x, 0.7, 0.505, g => okno(g, r, 0.7, 0.6, { sv: on, nx: 2, ny: 1, hl: 0.0, t: 0.05, parapet: null }));
    kv(g, 0.95, 0, 0.5, 0.55, 1.4, 0.05, '#4a5550', { plain: true });
    g.pop();
    g.pop();
    // reflektory na stožárech míří na raketu
    for (const [x, z] of [
      [5.2, -5.3],
      [-5.2, -4.6]
    ]) {
      nos(g, [x, 1, z], [x, 7.2, z], 0.18, 0.18, SE, { n: 4 });
      const d = nrm([RX - x, 0, RZ - z]);
      for (const k of [-0.42, 0.42]) {
        g.push()
          .t(x - d[2] * k, 7.25, z + d[0] * k)
          .ry(Math.atan2(d[0], d[2]))
          .rx(-0.25);
        kv(g, 0, -0.25, 0, 0.62, 0.55, 0.34, TM, { b: 0.05 });
        const [c, e] = zar('#ffe2b0', 1);
        q4(
          g,
          [-0.25, -0.18, 0.18],
          [0.25, -0.18, 0.18],
          [0.25, 0.24, 0.18],
          [-0.25, 0.24, 0.18],
          on ? c : '#5d6a6e',
          undefined,
          undefined,
          undefined,
          on ? e : -0.8
        );
        g.pop();
      }
      nos(g, [x - 0.5 * Math.abs(d[2]), 7.0, z - 0.5 * d[0]], [x + 0.5 * Math.abs(d[2]), 7.0, z + 0.5 * d[0]], 0.1, 0.1, SE);
    }
    // potrubí a nádrž s palivem vzadu, zábradlí
    pipe(
      g,
      crv(
        [
          [-5.4, 1.35, -2.6],
          [-2.4, 1.35, -2.6],
          [-0.9, 1.35, -2.4],
          [-0.45, 1.1, -2.2],
          [-0.4, 0.5, -2.1]
        ],
        12
      ),
      0.2,
      BI,
      { seg: 7 }
    );
    for (const x of [-4.8, -3.2, -1.6]) kv(g, x, 1, -2.6, 0.3, 0.2, 0.5, BE, { plain: true });
    zabradli(
      g,
      [
        [-5.8, 1, 5.8],
        [-0.4, 1, 5.8]
      ],
      0.9,
      OCEL,
      { r, krok: 1.35, tl: 0.055, chybi: 0 }
    );
    zabradli(
      g,
      [
        [1.4, 1, 5.8],
        [5.8, 1, 5.8],
        [5.8, 1, 0.2]
      ],
      0.9,
      OCEL,
      { r, krok: 1.45, tl: 0.055, chybi: 0 }
    );
  },
  antena_talir(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BI = worn('#d5d2c6', 0.26, { s, f: 1.3, rust: '#8a5236' }),
      SE = worn('#7d8a88', 0.4, { s: s + 4, f: 1.6 }),
      OR = worn('#b8562c', 0.32, { s: s + 8, f: 1.8 }),
      BE = zatek('#a39d8e', { s, low: 0.7 }),
      TM = '#35322e';
    kv(g, 0, 0, 0, 5.9, 0.16, 5.9, zatek('#8a8478', { s: s + 2 }), { b: 0.04 });
    rot(
      g,
      [
        [1.45, 0.16],
        [1.45, 0.5],
        [1.05, 0.8],
        [0.8, 1.9],
        [0.8, 2.3],
        [1.0, 2.34],
        [1.0, 2.6]
      ],
      BE,
      { seg: 14, flat: true }
    );
    rot(
      g,
      [
        [1.0, 2.6],
        [0, 2.6]
      ],
      TM,
      { seg: 14 }
    );
    // dveře a okénko v podstavci
    strana(g, 0, 0, 0, g => {
      g.push().t(0.0, 0.5, 0.98).rx(-0.17);
      kv(g, 0, 0, -0.12, 0.72, 1.35, 0.3, SE, { b: 0.03 });
      kv(g, 0, 1.38, 0.0, 0.9, 0.08, 0.5, TM, { plain: true });
      g.pop();
      svitidlo(g, 0.0, 2.08, 1.02, 0.1, '#ffb45c', on);
    });
    // otočná vidlice
    const el = 0.72,
      az = -0.12,
      CY = 4.55;
    g.push().ry(az);
    kv(g, 0, 2.6, 0, 2.3, 0.34, 1.3, SE, { b: 0.05 });
    for (const x of [-1.02, 1.02]) {
      nos(g, [x, 2.9, -0.35], [x, CY + 0.1, -0.05], 0.22, 0.42, SE, { n: 3 });
      nos(g, [x, 2.9, 0.42], [x, CY - 0.4, 0.05], 0.16, 0.24, SE, { n: 2 });
      valec(g, [x - 0.16, CY, 0], [x + 0.16, CY, 0], 0.3, TM, 12);
    }
    kv(g, 0, 2.94, -0.35, 1.1, 0.75, 0.75, worn('#6b7268', 0.36, { s, f: 2 }), { b: 0.05 });
    // náklon: místní osa Z = kam se mísa dívá
    g.push().t(0, CY, 0).rx(-el);
    const R = 2.86,
      HL = (q: number) => (q * q) / 7.4,
      seg = 20,
      RI = [0.32, 0.9, 1.5, 2.06, 2.5, R],
      PZ = 0.55,
      dira = (i: number, k: number) =>
        (k == 3 && (i == 2 || i == 3)) || (k == 4 && (i == 2 || i == 3 || i == 4 || i == 13)) || (k == 2 && i == 3) || (k == 4 && i == 12);
    // panely: líc světlý, rub tmavší
    for (const [ru, off] of [
      [0, 0],
      [1, -0.05]
    ])
      patch(
        g,
        seg,
        RI.length - 1,
        (u, v) => {
          const a = u * TAU,
            q = RI[Math.round(v * (RI.length - 1))];
          return [Math.cos(a) * q, Math.sin(a) * q, PZ + HL(q) + off];
        },
        (p, u, v) => dk(BI(p), (ru ? 0.55 : 1) * lp(0.86, 1.1, nz(Math.floor(u * seg - 0.01) * 1.7, Math.floor(v * 5) * 2.3, s))),
        { wrap: true, flat: true, flip: !ru, j: 0.07, hole: dira }
      );
    // obruč, žebra za mísou
    const kr = (q: number, z: number, n: number) =>
      Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU) * q, Math.sin((i / n) * TAU) * q, z] as V3);
    pipe(g, kr(R, PZ + HL(R), 40), 0.06, SE, { seg: 5 });
    pipe(g, kr(1.5, PZ + HL(1.5) - 0.3, 20), 0.045, SE, { seg: 4 });
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * TAU,
        P = (q: number, d: number): V3 => [Math.cos(a) * q, Math.sin(a) * q, PZ + HL(q) - d];
      nos(g, P(0.3, 0.5), P(1.5, 0.3), 0.06, 0.08, SE, { cap: false });
      nos(g, P(1.5, 0.3), P(R, 0.02), 0.06, 0.08, SE, { cap: false });
      nos(g, P(1.5, 0.08), P(R - 0.4, 0.06), 0.05, 0.05, SE, { cap: false });
      nos(g, P(1.5, 0.3), P(2.06, 0.05), 0.04, 0.05, SE, { cap: false });
    }
    priruba(g, [0, 0, 0.1], [0, 0, 1], 0.42, 0.9, SE, 12);
    kv(g, 0, -0.3, -0.55, 2.0, 0.6, 0.35, TM, { b: 0.05 });
    // trojnožka s ozařovačem
    const FO: V3 = [0, 0, PZ + 2.5];
    for (const a of [PI / 2, PI / 2 + TAU / 3, PI / 2 - TAU / 3])
      nos(g, [Math.cos(a) * 1.7, Math.sin(a) * 1.7, PZ + HL(1.7)], add(FO, [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0]), 0.065, 0.065, OR, {
        cap: false,
        n: 2
      });
    priruba(g, FO, [0, 0, 1], 0.24, 0.5, OR, 10);
    priruba(g, add(FO, [0, 0, -0.34]), [0, 0, 1], 0.13, 0.22, TM, 8);
    svitidlo(g, 0, 0, FO[2] + 0.38, 0.15, '#ff1c0c', on, 1.15);
    // utržený panel visí z okraje
    (g
      .push()
      .t(1.85, 1.95, PZ + 1.1)
      .rx(0.7)
      .rz(-0.6),
      pn(g, [-0.35, -0.6, 0], [0.35, -0.6, 0], [0.42, 0.1, 0], [-0.42, 0.1, 0], 2, 2, BI, { both: true }),
      g.pop());
    g.pop();
    g.pop();
    // přístrojová skříň, kabely, spadlý panel
    g.push().t(-2.15, 0.16, 1.9);
    kv(g, 0, 0, 0, 1.1, 1.35, 0.7, SE, { b: 0.04 });
    kv(g, 0, 1.35, 0, 1.25, 0.1, 0.85, TM, { plain: true });
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++) {
        const sv = on && (i + k * 3) % 3 != 1,
          [c, e] = zar(i % 2 ? '#7dff6a' : '#ff5a2a', 0.8);
        kv(g, -0.33 + i * 0.22, 0.85 + k * 0.2, 0.36, 0.09, 0.09, 0.03, sv ? c : '#26302c', { plain: true, e: sv ? e : 0 });
      }
    g.pop();
    pipe(
      g,
      crv(
        [
          [-1.7, 0.4, 1.7],
          [-1.3, 0.2, 1.75],
          [-1.0, 0.24, 1.2],
          [-0.95, 0.5, 0.95]
        ],
        8
      ),
      0.05,
      '#1c1a18',
      { seg: 4 }
    );
    g.push()
      .t(1.9, 0.2, 2.0)
      .ry(0.5)
      .rx(-PI / 2 + 0.2);
    patch(
      g,
      5,
      3,
      (u, v) => {
        const x = (u - 0.5) * lp(1.3, 1.0, v),
          y = (v - 0.5) * 1.0;
        return [x, y, 0.32 - 0.55 * (x * x + y * y)];
      },
      p => dk(BI([p[0] * 2, p[1] * 2, 3]), 0.8),
      { both: true }
    );
    for (const x of [-0.35, 0.1, 0.5]) nos(g, [x, -0.5, 0.26 - 0.5 * x * x], [x * 0.8, 0.5, 0.26 - 0.5 * x * x], 0.05, 0.07, SE, { cap: false });
    g.pop();
    zabradli(
      g,
      [
        [-2.85, 0.16, -2.85],
        [-2.85, 0.16, 0.6]
      ],
      0.9,
      SE,
      { krok: 1.15, tl: 0.05 }
    );
  },
  medresa(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      CI = (p: V3): C3 => {
        const k = Math.floor(p[1] / 0.3);
        let c = dk(mx('#d0ab78', '#a87f54', nz2(p[0] * 0.9 + s, p[1] * 0.7, p[2] * 0.9)), lp(0.84, 1.12, nz(k * 2.7, (p[0] + p[2]) * 1.3, s)));
        c = mx(c, '#5a4632', 0.5 * sst(0.55, 0.8, nz2(p[0] * 1.1 + 3, p[1] * 0.2, p[2] * 1.1 + s)));
        return mx(c, '#5e4a36', 0.5 * sst(1.2, 0, p[1]));
      },
      TY = '#1f9aa0',
      TY2 = '#2fb6b0',
      MO = '#1f4f8a',
      BI = '#e2dcc8',
      ZL = '#c98f3a',
      // opadané dlaždice: ve skvrnách, víc dole a u pravého rohu
      pryc = (x: number, y: number, k = 0) => nz2(x * 0.85 + s, y * 0.7, k * 3.1) > lp(0.53, 0.66, sst(0, 5, y)),
      PW = 5.4,
      PH = 8.7,
      PZ0 = -0.3,
      PZ1 = 2.1,
      IW = 3.1,
      IH = 6.6;
    kv(g, 0, 0, 0, 11.96, 0.3, 5.96, zatek('#a08a6a', { s, low: 0.3 }), { b: 0.05, top: zatek('#b0986f', { s, k: 0.4 }) });
    // ——— portál s hlubokým výklenkem ———
    g.push().t(0, 0.3, 0);
    strana(g, PW, 2 * PZ1, 0, g => {
      const P = klenba(IW, IH, 0.28, 9),
        m = P.length,
        tp = (m - 1) / 2,
        KB = '#c9a472';
      // čelní zeď kolem oblouku
      ext(
        g,
        [
          [-PW / 2, 0],
          ...P.slice()
            .reverse()
            .slice(0, tp + 1),
          [0, PH],
          [-PW / 2, PH]
        ] as V2[],
        0,
        CI,
        CI,
        { back: false }
      );
      ext(g, [[PW / 2, PH], [0, PH], ...P.slice().reverse().slice(tp), [PW / 2, 0]] as V2[], 0, CI, CI, { back: false });
      // hloubka výklenku: strany a klenba přecházejí do žebrované konchy
      const HB = 0.95,
        zad = klenba(IW * 0.78, IH * 0.86, 0.28, 9);
      for (let i = 0; i < m - 1; i++) {
        const a = P[i],
          b = P[i + 1],
          c = zad[i],
          d = zad[i + 1],
          n = 3;
        for (let k = 0; k < n; k++) {
          const Q = (p: V2, q: V2, t: number): V3 => [lp(p[0], q[0], t), lp(p[1], q[1], t), -HB * t],
            hor = i >= 1 && i < m - 2,
            col = hor ? ((i + k) % 2 ? TY : (i + k) % 4 ? BI : MO) : KB,
            dl = lp(0.95, 0.45, k / n);
          q4(
            g,
            Q(a, c, k / n),
            Q(b, d, k / n),
            Q(b, d, (k + 1) / n),
            Q(a, c, (k + 1) / n),
            dk(col, dl),
            dk(col, dl),
            dk(col, dl * 0.8),
            dk(col, dl * 0.8),
            0,
            0.12
          );
        }
      }
      // zadní stěna výklenku: dveře, nad nimi mřížované okno
      g.push().t(0, 0, -HB);
      ext(g, zad, 0, p => dk(CI([p[0], p[1], 9]), 0.72), undefined, { back: false });
      g.t(0, 0, 0.03);
      const [c, e] = zar('#ffb050', 0.55);
      const DV = klenba(1.15, 2.35, 0.25, 5);
      ext(g, DV, 0, on ? p => dk(c, lp(0.45, 1.1, p[1] / 2.3)) : '#1a1411', undefined, { back: false, e: on ? e : 0 });
      for (const q of [-1, 1])
        (g
          .push()
          .t(q * 0.57, 0, 0.02)
          .ry(q * -0.95)
          .t(-q * 0.28, 0, 0),
          kv(g, 0, 0, 0, 0.55, 2.0, 0.06, '#6b4226', { b: 0.01 }),
          kv(g, 0, 0.25, 0.04, 0.32, 0.6, 0.02, '#8a5a34', { plain: true }),
          kv(g, 0, 1.1, 0.04, 0.32, 0.6, 0.02, '#8a5a34', { plain: true }),
          g.pop());
      for (let i = 1; i < DV.length - 2; i++)
        nos(g, [DV[i][0] * 1.12, DV[i][1] * 1.05, 0.02], [DV[i + 1][0] * 1.12, DV[i + 1][1] * 1.05, 0.02], 0.13, 0.06, TY2, {
          up: [0, 0, 1],
          cap: false
        });
      g.push().t(0, 2.95, 0);
      const OK = klenba(1.1, 1.75, 0.28, 5);
      ext(g, OK, 0, on ? dk(c, 0.75) : '#1a1411', undefined, { back: false, e: on ? e * 0.7 : 0 });
      for (let i = 0; i < 5; i++) pas(g, [-0.44 + i * 0.22, 0], [-0.44 + i * 0.22, [1.0, 1.42, 1.7, 1.42, 1.0][i]], 0.05, 0.02, KB);
      for (let i = 0; i < 6; i++) pas(g, [-0.52 + (i > 4 ? 0.16 : 0), 0.15 + i * 0.25], [0.52 - (i > 4 ? 0.16 : 0), 0.15 + i * 0.25], 0.05, 0.02, KB);
      g.pop();
      g.pop();
      // mozaika: široký rám s hvězdami, písmový pás nahoře, cípy nad obloukem
      const NX = 27,
        NY = 43,
        dx = PW / NX,
        dy = PH / NY,
        uv = (x: number, y: number) => {
          // je bod uvnitř oblouku (s lemem)?
          if (Math.abs(x) > IW / 2 + 0.16) return false;
          const R = IW * 0.78,
            a1 = Math.acos((R - IW / 2) / R),
            y0 = IH - R * Math.sin(a1);
          if (y < y0) return true;
          return Math.hypot(Math.abs(x) - (IW / 2 - R), y - y0) < R + 0.17;
        };
      tiles(
        g,
        NX,
        NY,
        (u, v) => [-PW / 2 + u * PW, v * PH, 0.02],
        (i, k) => {
          const x = -PW / 2 + (i + 0.5) * dx,
            y = (k + 0.5) * dy,
            e = Math.min(i, NX - 1 - i),
            t = NY - 1 - k;
          if (uv(x, y) || k < 3 || pryc(x, y)) return null;
          if (e == 0 || t == 0) return MO;
          if (e == 5 || (t == 7 && e > 5)) return TY2;
          if (t < 7 && e > 0) {
            if (t == 1 || t == 6) return BI;
            // náznak písma: bílé tahy na modré
            return (i * 5 + (i >> 2) * 3) % 7 < 3 && (t + i) % 4 != 1 ? BI : MO;
          }
          if (e < 5) {
            const p = Math.abs(((k + 1) % 6) - 3) + Math.abs(e - 2.5);
            return p < 1.6 ? BI : p < 2.7 ? ZL : p < 3.6 ? TY : MO;
          }
          return (i * 2 + k) % 5 == 0 ? ZL : (i + k * 2) % 5 == 0 ? BI : TY;
        },
        { merge: true, j: 0.1 }
      );
      for (let i = 1; i < m - 2; i++)
        nos(g, [P[i][0] * 1.03, P[i][1] * 1.012, 0.05], [P[i + 1][0] * 1.03, P[i + 1][1] * 1.012, 0.05], 0.2, 0.16, i % 2 ? TY2 : BI, {
          up: [0, 0, 1],
          cap: false
        });
      for (const q of [-1, 1]) nos(g, [q * (IW / 2 + 0.05), 0, 0.05], [q * (IW / 2 + 0.05), P[1][1], 0.05], 0.18, 0.14, TY2, { n: 6, cap: false });
      // točené sloupky na krajích portálu
      for (const q of [-1, 1]) {
        g.push().t((q * PW) / 2, 0, -0.05);
        rot(
          g,
          [
            [0.3, 0],
            [0.24, 0.4],
            [0.22, 3],
            [0.22, 6],
            [0.22, PH],
            [0.3, PH + 0.1],
            [0.3, PH + 0.35]
          ],
          p => (Math.floor(p[1] * 2.2 + Math.atan2(p[2], p[0]) * 1.4) % 2 ? C(TY) : CI(p)),
          { seg: 10 }
        );
        if (q < 0)
          rot(
            g,
            [
              [0.34, PH + 0.35],
              [0.36, PH + 0.55],
              [0.2, PH + 0.95],
              [0.04, PH + 1.15]
            ],
            TY2,
            { seg: 10 }
          );
        g.pop();
      }
    });
    // tělo portálu za čelem
    for (const q of [-1, 1]) zed(g, deli(PZ0, PZ1, 0.6), deli(0, PH, 0.7), (z, y) => [(q * PW) / 2, y, q > 0 ? PZ0 + PZ1 - z : z], CI, { j: 0.06 });
    zed(g, deli(-PW / 2, PW / 2, 0.7), deli(0, PH, 0.7), (x, y) => [-x, y, PZ0], CI);
    pn(g, [-PW / 2, PH, PZ1], [PW / 2, PH, PZ1], [PW / 2, PH, PZ0], [-PW / 2, PH, PZ0], 7, 3, CI);
    for (let i = 0; i < 8; i++) if (i != 6) kv(g, -PW / 2 + (i + 0.5) * (PW / 8), PH, PZ1 - 0.2, 0.42, 0.34, 0.3, CI, { b: 0.04 });
    // ——— tyrkysová kopule na bubnu za portálem ———
    g.push().t(0, 0, -1.35);
    kv(g, 0, 0, 0, PW, 6.0, 2.9, CI, { b: 0.05 });
    rot(
      g,
      [
        [1.72, 6.0],
        [1.72, 7.0],
        [1.82, 7.05],
        [1.82, 7.25]
      ],
      (p: V3) => (p[1] < 6.15 || p[1] > 6.9 ? C(TY) : Math.floor((Math.atan2(p[2], p[0]) / TAU + 0.5) * 24 + 0.3) % 2 ? C(MO) : C(BI)),
      { seg: 24, flat: true }
    );
    {
      const K: V2[] = [
          [1.74, 7.25],
          [1.9, 7.7],
          [1.92, 8.2],
          [1.76, 8.8],
          [1.4, 9.4],
          [0.9, 9.95],
          [0.42, 10.3],
          [0.08, 10.48]
        ],
        ns = 40;
      patch(
        g,
        ns,
        K.length - 1,
        (u, v) => {
          const [q, y] = K[Math.round(v * (K.length - 1))],
            a = -u * TAU,
            k = q * (Math.round(u * ns) % 2 ? 1.05 : 0.95);
          return [Math.cos(a) * k, y, Math.sin(a) * k];
        },
        (p, u) =>
          mx(
            dk(Math.round(u * ns) % 2 ? TY2 : TY, 0.8 + 0.4 * nz(p[0] * 2 + s, p[1] * 2, p[2] * 2)),
            '#b08a5a',
            0.95 * sst(0.63, 0.7, nz2(p[0] * 0.9 + s + 4, p[1] * 0.9, p[2] * 0.9))
          ),
        { wrap: true, flat: true, j: 0.06, e: -0.3 }
      );
      pipe(
        g,
        [
          [0, 10.4, 0],
          [0, 10.98, 0]
        ],
        [0.06, 0.02],
        '#c9a25a',
        { seg: 5 }
      );
      (g.push().t(0, 10.68, 0), g.sph(0.12, '#c9a25a', { seg: 7 }), g.pop());
    }
    g.pop();
    // ——— křídla: dvě řady výklenků, nárožní věže ———
    for (const q of [-1, 1]) {
      const w = 2.72,
        d = 4.1,
        HK = 4.7,
        cx = q * (PW / 2 + w / 2),
        zz = -0.75,
        lom = (x: number) => (q > 0 ? HK - 1.25 * sst(0.35, 1.3, x) - 0.3 * nz(x * 5 + s, 1) : HK);
      g.push().t(cx, 0, zz);
      const nx = [-0.66, 0.66];
      strana(g, w, d, 0, g => {
        zed(
          g,
          deli(-w / 2, w / 2, 0.45, ...nx.flatMap(x => [x - 0.45, x + 0.45])),
          [...deli(0, 3.95, 0.6, 0.35, 2.0, 2.5, 3.9), 4.3, HK],
          (x, y) => [x, y > 4 ? lp(3.95, lom(x), (y - 3.95) / (HK - 3.95)) : y, 0],
          CI,
          { dira: (x, y) => nx.some(k => Math.abs(k - x) < 0.45) && ((y > 0.35 && y < 2.0) || (y > 2.5 && y < 3.9)), j: 0.06 }
        );
        for (const [k, y, h] of [
          [0, 0.35, 1.65],
          [1, 2.5, 1.4]
        ] as V3[])
          nx.forEach((x, i) =>
            g.at(x, y, 0, g => {
              const sv = on && (q < 0 ? k == 0 || i == 1 : k == 1 && i == 0);
              oblouk(g, 0.9, h, {
                q: 0.3,
                zed: CI,
                lem: TY,
                lw: 0.1,
                hl: 0.34,
                nx: 1,
                ny: 1,
                tma: k ? '#2f7f86' : '#8a6a48',
                sklo: false,
                osteni: '#b08a5c',
                n: 5
              });
              g.at(0, 0, -0.32, g =>
                k
                  ? oblouk(g, 0.46, 0.85, { q: 0.3, sv, hl: 0.01, nx: 3, ny: 4, t: 0.04, ram: '#8a6a48', n: 4 })
                  : (kv(g, 0, 0, 0, 0.56, 1.1, 0.04, '#5e3c24', { plain: true }),
                    sv && pas(g, [0.2, 0.02], [0.2, 1.05], 0.1, 0.03, zar('#ffb050', 0.6)[0], zar('#ffb050', 0.6)[1]))
              );
            })
          );
        // tyrkysový pás
        tiles(
          g,
          18,
          3,
          (u, v) => [-w / 2 + u * w, 4.02 + v * 0.42, 0.02],
          (i, k) => ((q > 0 && i > 12) || pryc(i * 0.3 + q * 7, k + 5, 1) ? null : k == 1 ? ((i + (k >> 1)) % 3 ? MO : BI) : TY),
          { merge: true }
        );
        tiles(
          g,
          18,
          2,
          (u, v) => [-w / 2 + u * w, 2.14 + v * 0.24, 0.02],
          (i, k) => (pryc(i * 0.3 + q * 5, k + 2, 2) ? null : (i + k) % 2 ? TY : BI),
          { merge: true }
        );
      });
      strana(g, w, d, q > 0 ? 1 : 3, g =>
        zed(g, deli(-d / 2, d / 2, 0.6), deli(0, HK, 0.6), (x, y) => [x, y * (q > 0 ? lom(1.36) / HK : 1), 0], CI, { j: 0.06 })
      );
      strana(g, w, d, 2, g => zed(g, deli(-w / 2, w / 2, 0.6), deli(0, HK, 0.6), (x, y) => [x, y * (lom(-x) / HK), 0], CI, { j: 0.06 }));
      zed(
        g,
        deli(-w / 2, w / 2, 0.45),
        deli(-d / 2, d / 2, 0.8),
        (x, z) => [x, lom(x) - (Math.abs(z) < d / 2 - 0.1 ? 0.12 : 0), -z],
        p => dk(CI([p[0], 3, p[2]]), 0.95),
        { j: 0.08 }
      );
      g.pop();
      // věž na konci
      g.push().t(q * 5.42, 0, 1.15);
      const TV: V2[] = [
        [0.56, 0],
        [0.52, 1.2],
        [0.48, 3],
        [0.46, 5.0]
      ];
      rot(g, TV, CI, { seg: 14 });
      tiles(
        g,
        16,
        8,
        (u, v) => {
          const a = PI - u * TAU,
            y = 2.6 + v * 2.2,
            k = lp(0.52, 0.47, v) + 0.02;
          return [Math.cos(a) * k, y, Math.sin(a) * k * -1];
        },
        (i, k) => (pryc(i * 0.25 + q * 3, k * 0.4 + 3, 3) ? null : (i + k) % 4 == 0 ? BI : (i - k + 16) % 4 == 0 ? MO : TY),
        { j: 0.08 }
      );
      rot(
        g,
        [
          [0.46, 5.0],
          [0.62, 5.2],
          [0.62, 5.4],
          [0.4, 5.42]
        ],
        CI,
        { seg: 14 }
      );
      if (q < 0) {
        for (let i = 0; i < 6; i++)
          nos(
            g,
            [Math.cos((i / 6) * TAU) * 0.38, 5.4, Math.sin((i / 6) * TAU) * 0.38],
            [Math.cos((i / 6) * TAU) * 0.38, 6.1, Math.sin((i / 6) * TAU) * 0.38],
            0.09,
            0.09,
            CI,
            { cap: false }
          );
        rot(
          g,
          [
            [0.5, 6.1],
            [0.52, 6.25],
            [0.46, 6.6],
            [0.24, 6.95],
            [0.03, 7.15]
          ],
          TY2,
          { seg: 12, flat: true, e: -0.3 }
        );
      } else
        for (let i = 0; i < 6; i++)
          (g
            .push()
            .t(Math.cos(i * 1.3) * 0.35, 5.4, Math.sin(i * 1.3) * 0.35)
            .ry(i),
            chunk(g, 0.3, r.f(0.15, 0.4), 0.26, CI([i, 1, 2]), r),
            g.pop());
      g.pop();
    }
    // sutiny pod ulomeným křídlem, dlaždice na zemi
    for (let i = 0; i < 16; i++)
      (g
        .push()
        .t(3.6 + r.f(-0.6, 1.4), 0, 2.0 + r.f(-0.3, 0.55))
        .ry(r() * 6),
        chunk(g, r.f(0.18, 0.42), r.f(0.12, 0.26), 0.26, i % 4 == 0 ? TY : CI([i, 1, 1]), r),
        g.pop());
    g.pop();
    // stupně před portálem, lucerny v průchodu
    kv(g, 0, 0.3, 2.5, 3.6, 0.12, 0.8, zatek('#b0986f', { s }), { b: 0.03 });
    for (const x of [-1.0, 1.0]) (lano(g, [x, 5.6, 1.8], [x, 3.5, 1.8], 0, 0.018, '#2a2421', 1), svitidlo(g, x, 3.36, 1.8, 0.15, '#ffb45c', on));
  },
  minaret(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      CI = (p: V3): C3 => {
        const k = Math.floor(p[1] / 0.26);
        const c = dk(
          mx('#d2ab76', '#a67c50', nz2(p[0] * 1.2 + s, p[1] * 0.6, p[2] * 1.2)),
          lp(0.84, 1.14, nz(k * 2.7, Math.atan2(p[2], p[0]) * 3, s))
        );
        return mx(mx(c, '#5a4632', 0.5 * sst(0.55, 0.8, nz2(p[0] * 2 + 3, p[1] * 0.16, p[2] * 2 + s))), '#5e4a36', 0.5 * sst(1.4, 0, p[1]));
      },
      TY = '#1f9aa0',
      TY2 = '#2fb6b0',
      MO = '#1f4f8a',
      BI = '#e2dcc8',
      ZL = '#c98f3a',
      H = 13.4,
      RR = (y: number) => lp(1.2, 0.76, (y / H) ** 0.85);
    kv(g, 0, 0, 0, 2.94, 0.34, 2.94, zatek('#a8906c', { s, low: 0.3 }), { b: 0.05 });
    rot(
      g,
      [
        [1.42, 0.34],
        [1.42, 1.05],
        [1.22, 1.2]
      ],
      CI,
      { seg: 8, flat: true }
    );
    // mírně nakloněný dřík s pásy vzorů
    g.push().t(0, 0.34, 0).rz(-0.03);
    const n = 24,
      m = 46,
      // vyražený kus zdi směrem k divákovi: řádky 30 až 39, šířka po sloupcích dlaždic
      dira = (i: number, k: number) => {
        const q = ((i + 15) % n) - 12,
          L = [0, 1, 3, 3, 3, 2, 3, 2, 1, 1][k - 30],
          P = [1, 2, 2, 3, 3, 3, 2, 2, 2, 0][k - 30];
        return L !== undefined && q >= -L && q <= P;
      },
      vz = (i: number, k: number): Cl | null => {
        if (dira(i, k)) return null;
        const b = [6, 7, 12, 13, 14, 19, 20, 27, 28, 29, 30, 36, 37, 42, 43, 44];
        if (nz2(i * 0.33 + s, k * 0.2, 2) > 0.7 && !(k > 26 && k < 31)) return CI([i, k * 0.3, 1]);
        if (k == 5 || k == 8 || k == 11 || k == 15 || k == 26 || k == 31 || k == 41 || k == 45) return TY2;
        if (b.includes(k)) {
          if (k < 9) return (i + k) % 2 ? BI : MO;
          if (k < 16) return Math.abs(((i + 1) % 6) - 3) == Math.abs(k - 13) + 1 ? BI : i % 6 == 2 && k == 13 ? ZL : MO;
          if (k < 22) return (i + k * 2) % 4 < 2 ? TY : BI;
          if (k < 32) {
            const d = Math.abs((i % 8) - 3.5) + Math.abs(k - 28.5);
            return d < 1.6 ? ZL : d < 2.8 ? BI : d < 3.8 ? TY2 : MO;
          }
          if (k < 38) return (i - k * 2 + 200) % 4 < 2 ? TY : MO;
          return (i + k) % 3 ? TY : BI;
        }
        return dk(CI([i, k * 0.3, 1]), (i + k) % 2 ? 1.08 : 0.86);
      };
    tiles(
      g,
      n,
      m,
      (u, v) => {
        const a = -u * TAU,
          y = 0.7 + v * (H - 0.7),
          q = RR(y) * (1 + 0.012 * (Math.round(v * m) % 2));
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      },
      vz,
      { j: 0.07 }
    );
    // tloušťka zdi po obvodu díry, za ní zadní půlka šachty a točité schody
    const yk = (k: number) => 0.7 + (k / m) * (H - 0.7),
      BO = (i: number, k: number, q: number): V3 => {
        const a = (-i / n) * TAU,
          R = RR(yk(k)) - q;
        return [Math.cos(a) * R, yk(k), Math.sin(a) * R];
      },
      LOM = (i: number, k: number) => dk('#a8764a', lp(0.7, 1.2, nz(i * 3.1 + s, k * 2.3)));
    for (let k = 29; k <= 40; k++)
      for (let i = 16; i < n + 3; i++) {
        if (!dira(i, k)) continue;
        const c = LOM(i, k);
        if (!dira(i, k - 1)) q4(g, BO(i, k, -0.01), BO(i + 1, k, -0.01), BO(i + 1, k, 0.26), BO(i, k, 0.26), c, c, dk(c, 0.6), dk(c, 0.6));
        if (!dira(i, k + 1))
          q4(g, BO(i, k + 1, 0.26), BO(i + 1, k + 1, 0.26), BO(i + 1, k + 1, -0.01), BO(i, k + 1, -0.01), dk(c, 0.5), dk(c, 0.5), c, c);
        if (!dira(i - 1, k)) q4(g, BO(i, k, 0.26), BO(i, k + 1, 0.26), BO(i, k + 1, -0.01), BO(i, k, -0.01), dk(c, 0.6), dk(c, 0.6), c, c);
        if (!dira(i + 1, k))
          q4(g, BO(i + 1, k, -0.01), BO(i + 1, k + 1, -0.01), BO(i + 1, k + 1, 0.26), BO(i + 1, k, 0.26), c, c, dk(c, 0.6), dk(c, 0.6));
      }
    const UH = 0.785,
      [vc, ve] = zar('#ff9a44', 0.42);
    rot(
      g,
      [
        [RR(7.4) - 0.26, 7.4],
        [RR(8.4) - 0.26, 8.4],
        [RR(9.4) - 0.26, 9.4],
        [RR(10.4) - 0.26, 10.4],
        [RR(11.8) - 0.26, 11.8]
      ],
      p =>
        on
          ? dk(vc, lp(1, 0.16, sst(8.6, 11.4, p[1])) * lp(0.75, 1.2, nz(p[0] * 6, Math.floor(p[1] / 0.2) * 1.7, p[2] * 6)))
          : dk('#4a3626', lp(0.5, 1, nz(p[0] * 6, p[1] * 5))),
      { seg: 12, a0: -UH - PI * 1.52, a1: -UH - PI * 0.48, flip: true, e: on ? ve : 0 }
    );
    // schody jdou kolem sloupku; na jednom stupni někdo nechal lucernu
    valec(g, [0, 7.4, 0], [0, 11.9, 0], 0.07, '#5e4630', 6);
    for (let i = 0; i < 15; i++) {
      const a = UH + PI + (i - 5) * 0.42,
        y = 8.35 + i * 0.21;
      if (y > 11.4) break;
      g.push().t(0, y, 0).ry(-a);
      kv(g, 0.33, 0, 0, 0.6, 0.1, 0.25, '#b98a58', { plain: true, e: on ? 0.05 : 0 });
      g.pop();
    }
    svitidlo(g, Math.cos(UH + 0.25) * 0.5, 9.62, Math.sin(UH + 0.25) * 0.5, 0.13, '#ffc070', on, 1.1);
    // ochoz na krápníkové římse
    for (const [q, y, k] of [
      [0.82, H - 0.1, 12],
      [0.95, H + 0.16, 12],
      [1.1, H + 0.42, 12]
    ] as V3[]) {
      rot(
        g,
        [
          [q - 0.1, y],
          [q, y + 0.1],
          [q, y + 0.27]
        ],
        CI,
        { seg: 24, flat: true }
      );
      for (let i = 0; i < k; i++) {
        const a = ((i + (y > H + 0.1 && y < H + 0.3 ? 0.5 : 0)) / k) * TAU;
        (g
          .push()
          .ry(a)
          .t(0, y + 0.02, q - 0.02),
          t3(g, [-0.13, 0.24, 0.06], [0, 0, 0.03], [0.13, 0.24, 0.06], TY, MO, TY),
          g.pop());
      }
    }
    rot(
      g,
      [
        [1.24, H + 0.69],
        [1.24, H + 0.8],
        [0, H + 0.8]
      ],
      CI,
      { seg: 24, flat: true }
    );
    for (let i = 0; i < 16; i++) {
      if (i == 2 || i == 3) continue;
      const a = (i / 16) * TAU,
        b = ((i + 1) / 16) * TAU,
        P = (a: number, y: number): V3 => [Math.cos(a) * 1.18, H + 0.8 + y, Math.sin(a) * 1.18];
      nos(g, P(a, 0), P(a, 0.55), 0.07, 0.07, '#7a5230', { cap: false });
      nos(g, P(a, 0.52), P(b, 0.52), 0.06, 0.07, '#7a5230', { cap: false });
      nos(g, P(a, 0.1), P(b, 0.45), 0.035, 0.035, '#7a5230', { cap: false });
    }
    // lucerna s oblouky a světlem, kopulka
    const YL = H + 0.8;
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      nos(g, [Math.cos(a) * 0.62, YL, Math.sin(a) * 0.62], [Math.cos(a) * 0.62, YL + 1.5, Math.sin(a) * 0.62], 0.17, 0.17, CI, { n: 2, cap: false });
    }
    if (on) {
      const [c, e] = zar('#ffb45c', 0.75);
      rot(
        g,
        [
          [0.3, YL + 0.15],
          [0.34, YL + 0.7],
          [0.2, YL + 1.15],
          [0, YL + 1.2]
        ],
        c,
        { seg: 9, e }
      );
    } else
      rot(
        g,
        [
          [0.3, YL + 0.15],
          [0.34, YL + 0.7],
          [0.2, YL + 1.15],
          [0, YL + 1.2]
        ],
        '#2a211a',
        { seg: 9 }
      );
    rot(
      g,
      [
        [0.74, YL + 1.42],
        [0.82, YL + 1.55],
        [0.82, YL + 1.75],
        [0.7, YL + 1.8]
      ],
      (p: V3) => (Math.floor(Math.atan2(p[2], p[0]) * 3.2 + 20) % 2 ? C(MO) : C(BI)),
      { seg: 20, flat: true }
    );
    rot(
      g,
      [
        [0.7, YL + 1.42],
        [0, YL + 1.5]
      ],
      '#3a2c20',
      { seg: 12, flip: true }
    );
    patch(
      g,
      24,
      6,
      (u, v) => {
        const [q, y] = (
            [
              [0.7, 1.78],
              [0.8, 2.05],
              [0.76, 2.4],
              [0.56, 2.8],
              [0.3, 3.08],
              [0.1, 3.24],
              [0.03, 3.42]
            ] as V2[]
          )[Math.round(v * 6)],
          a = -u * TAU,
          k = q * (Math.round(u * 24) % 2 ? 1.05 : 0.94);
        return [Math.cos(a) * k, YL + y, Math.sin(a) * k];
      },
      (p, u) =>
        mx(
          dk(Math.round(u * 24) % 2 ? TY2 : TY, 0.85 + 0.35 * nz(p[0] * 3, p[1] * 3, p[2] * 3)),
          '#b08a5a',
          0.9 * sst(0.6, 0.7, nz2(p[0] * 1.7 + s, p[1] * 1.7, p[2] * 1.7))
        ),
      { wrap: true, flat: true, e: -0.3 }
    );
    g.pop();
    // cihly, které z díry vypadly
    for (let i = 0; i < 16; i++) {
      const a = UH + r.f(-0.5, 0.5),
        q = r.f(1.46, 1.8);
      g.push()
        .t(Math.min(1.36, Math.cos(a) * q), 0.34 + (i % 4 == 3 ? 0.1 : 0), Math.min(1.36, Math.sin(a) * q))
        .ry(r() * 3)
        .rx(r.f(-0.3, 0.3));
      kv(g, 0, 0, 0, r.f(0.16, 0.3), r.f(0.08, 0.14), r.f(0.1, 0.18), i % 5 == 0 ? TY : LOM(i, 3), { plain: true });
      g.pop();
    }
    // dveře u paty a lucerna
    g.push().t(0, 0.34, 1.32);
    oblouk(g, 0.8, 1.55, { q: 0.3, lem: TY, lw: 0.13, hl: 0.02, nx: 1, ny: 1, tma: '#5a3a22', sklo: false, n: 5 });
    for (const x of [-0.18, 0.18]) kv(g, x, 0.1, -0.02, 0.28, 0.95, 0.03, '#7a5230', { plain: true });
    svitidlo(g, 0.62, 1.55, 0.04, 0.1, '#ffb45c', on);
    g.pop();
  }
};
/** Tenký proužek na svislé ploše čelem k +Z (spáry, praskliny). */
export function spara(g: GB, a: V3, b: V3, w: number, c: Cl) {
  const d = nrm(sub(b, a)),
    n: V3 = [-d[1] * w * 0.5, d[0] * w * 0.5, 0];
  q4(g, sub(a, n), sub(b, n), add(b, n), add(a, n), c, c, c, c, 0, 0);
}
/** Příruba: krátký válec se středem p a osou ax. */
export function priruba(g: GB, p: V3, ax: V3, R: number, L: number, c: CF, seg = 9) {
  valec(g, add(p, ax, -L / 2), add(p, ax, L / 2), R, c, seg);
}
/** Hladina bez sněhu: normály bodů od indexu od se skloní ke kameře, materiál pak na olej, vodu a led sníh nepřidá. */
export function bezSnehu(g: GB, od: number) {
  for (let i = od; i < g.nor.length; i += 3) ((g.nor[i] = 0.64), (g.nor[i + 1] = 0.42), (g.nor[i + 2] = 0.64));
}
/** Prkenná bouda bez střechy (spodek y=0): svislá prkna, čtyři strany. */
export function bouda(g: GB, w: number, h: number, d: number, c: CF) {
  for (const S of [0, 1, 2, 3])
    strana(g, w, d, S, g => {
      const L = S % 2 ? d : w,
        n = Math.max(3, Math.round(L / 0.2));
      for (let i = 0; i < n; i++) {
        const a = -L / 2 + (L * i) / n,
          b = a + L / n - 0.02,
          k = lp(0.72, 1.12, nz(i * 1.7 + S * 5, 3)),
          C2 = dk(barva(c, [i + S * 9, 1, 0]), k);
        q4(g, [a, 0, 0], [b, 0, 0], [b, h, 0], [a, h, 0], dk(C2, 0.75), dk(C2, 0.75), C2, C2);
        q4(g, [b, 0, -0.01], [b + 0.02, 0, -0.01], [b + 0.02, h, -0.01], [b, h, -0.01], '#1c1712');
      }
    });
}
/** Nepravidelná černá díra s ulomeným okrajem na zakřivené ploše; f(x,y) mapuje kruh −1..1 na plochu. */
export function prorva(g: GB, r: Rng, n: number, f: (x: number, y: number) => V3, c: Cl, okraj: Cl) {
  const P = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU,
      q = r.f(0.65, 1.1);
    return [Math.cos(a) * q, Math.sin(a) * q] as V2;
  });
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n];
    t3(g, f(0, 0), f(a[0], a[1]), f(b[0], b[1]), c, c, c, 0, 0);
    q4(
      g,
      f(a[0], a[1]),
      f(a[0] * 1.16, a[1] * 1.16),
      f(b[0] * 1.16, b[1] * 1.16),
      f(b[0], b[1]),
      mx(okraj, '#8a8272', 0.6),
      undefined,
      undefined,
      undefined,
      0,
      0.15
    );
  }
}
/** Trojúhelníkový štítek (suprafenestra) nad oknem w×h. */
export function stitek(g: GB, w: number, h: number, c: CF) {
  g.push().t(0, h + 0.14, 0.12);
  ext(
    g,
    [
      [-w / 2 - 0.16, 0],
      [w / 2 + 0.16, 0],
      [0, 0.26]
    ],
    0.12,
    c
  );
  g.pop();
}

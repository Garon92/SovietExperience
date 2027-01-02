// Ulice a dvůr. Nahoře je stavebnice tvarů (malované plochy, trubky, výřezy, písmo), kterou používá i props-furniture.ts,
// pod ní věci samotné. Každá věc: (g, r, o) → kreslí v počátku, záda k −Z, čelo k +Z; r = náhoda ze semínka.
import * as THREE from 'three';
import type { GB } from '../render/geo';
import { rng, type Rng } from '../core/rng';
import { SEZ } from './sezona';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type C3 = [number, number, number];
export type Cl = string | number | C3;
/** Barva: pevná, nebo funkce bodu (a polohy u,v na ploše). */
export type CF = Cl | ((p: V3, u: number, v: number) => C3);
export type Draw = (g: GB, r: Rng, o: { on?: boolean; broken?: boolean; txt?: string; strop?: boolean }) => void;
export const PI = Math.PI,
  TAU = PI * 2;

// ═════════════ barvy a šum ═════════════
const _c = new THREE.Color(),
  CC = new Map<string | number, C3>(),
  _v = new THREE.Vector3(),
  _n = new THREE.Matrix3();
export const C = (c: Cl): C3 => {
  if (typeof c === 'object') return c;
  let q = CC.get(c);
  if (!q) {
    _c.set(c as any);
    CC.set(c, (q = [_c.r, _c.g, _c.b]));
  }
  return q;
};
export const mx = (a: Cl, b: Cl, t: number): C3 => {
  const A = C(a),
    B = C(b),
    k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
};
export const dk = (a: Cl, k: number): C3 => {
  const A = C(a);
  return [A[0] * k, A[1] * k, A[2] * k];
};
/** Barva pro funkce GB (box, cyl, lathe…), které berou jen číslo nebo text. */
export const hx = (c: Cl): number => {
  const q = C(c);
  return _c.setRGB(q[0], q[1], q[2]).getHex();
};
const K = (c: CF, p: V3, u = 0, v = 0): C3 => (typeof c === 'function' ? c(p, u, v) : C(c));
export const sst = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lp = (a: number, b: number, t: number) => a + (b - a) * t;
const hs = (x: number, y: number, z: number) => {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x1e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Hladký prostorový šum 0..1. */
export function nz(x: number, y: number, z = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z),
    ta = x - i,
    tb = y - j,
    tc = z - k,
    a = ta * ta * (3 - 2 * ta),
    b = tb * tb * (3 - 2 * tb),
    c = tc * tc * (3 - 2 * tc);
  return lp(
    lp(lp(hs(i, j, k), hs(i + 1, j, k), a), lp(hs(i, j + 1, k), hs(i + 1, j + 1, k), a), b),
    lp(lp(hs(i, j, k + 1), hs(i + 1, j, k + 1), a), lp(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), a), b),
    c
  );
}
export const nz2 = (x: number, y: number, z = 0) => nz(x, y, z) * 0.62 + nz(x * 2.7 + 7.1, y * 2.7 + 3.3, z * 2.7 + 1.7) * 0.38;
export const RUST = '#7d3f1d',
  RUST2 = '#3c2318',
  SOOT = '#171412',
  SNOW = '#d4dbe1',
  STEEL = '#66645e',
  CONC = '#8b877b',
  GLASS = '#33403f',
  EARTH = '#4a4438';
/** Ošuntělý nátěr: k = kolik rzi (0..1), low = přidat rez do výšky low metrů od země, s = posun vzoru, f = jemnost. */
export const worn =
  (base: Cl, k = 0.3, o: { low?: number; s?: number; f?: number; rust?: Cl; dirt?: number } = {}) =>
  (p: V3): C3 => {
    const f = o.f ?? 3.6,
      s = o.s ?? 0,
      x = p[0] * f + s * 3.7,
      y = p[1] * f + s,
      z = p[2] * f + s * 1.9,
      q = k + (o.low ? 0.55 * Math.max(0, 1 - p[1] / o.low) : 0),
      t = nz2(x, y, z);
    const b = dk(base, 0.84 + 0.32 * nz(x * 0.7 + 9, y * 0.7, z * 0.7)),
      a = sst(1 - q - 0.1, 1 - q + 0.1, t);
    return mx(
      mx(b, '#4a4030', (o.dirt ?? 0.12) * nz(x * 1.7, y * 1.7 + 5, z * 1.7)),
      mx(o.rust ?? RUST, RUST2, nz(x * 1.9 + 4, y * 1.9, z * 1.9) * 1.2 - 0.1),
      a
    );
  };

// ═════════════ tvary ═════════════
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const crs = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a: V3) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
  nrm = (a: V3): V3 => {
    const l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
/** Jeden vrchol. Volá se statisíckrát na čtvrť, proto rovnou nad čísly. */
const put = (g: GB, p: V3, n: V3, c: C3, q: number, e: number) => {
  const m = g.M.elements,
    N = _n.elements,
    x = p[0],
    y = p[1],
    z = p[2],
    nx = n[0],
    ny = n[1],
    nz = n[2],
    a = N[0] * nx + N[3] * ny + N[6] * nz,
    b = N[1] * nx + N[4] * ny + N[7] * nz,
    d = N[2] * nx + N[5] * ny + N[8] * nz,
    l = Math.sqrt(a * a + b * b + d * d) || 1;
  g.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
  g.nor.push(a / l, b / l, d / l);
  g.col.push(c[0] * q, c[1] * q, c[2] * q);
  g.emi.push(e);
};
/** Dva body tak blízko, že z nich trojúhelník nebude. */
const splyva = (a: V3, b: V3) => {
  const x = a[0] - b[0],
    y = a[1] - b[1],
    z = a[2] - b[2];
  return x * x + y * y + z * z < 1e-10;
};
/** Čtyřúhelník proti směru hodin s barvou v každém rohu. */
export function q4(g: GB, a: V3, b: V3, c: V3, d: V3, A: Cl, B: Cl = A, Q: Cl = B, D: Cl = A, e = 0, j = 0.03) {
  _n.getNormalMatrix(g.M);
  const n = nrm(crs(sub(c, a), sub(d, b))),
    q = 1 + (g.r() - 0.5) * 2 * j,
    ca = C(A),
    cb = C(B),
    cc = C(Q),
    cd = C(D);
  put(g, a, n, ca, q, e);
  put(g, b, n, cb, q, e);
  put(g, c, n, cc, q, e);
  put(g, a, n, ca, q, e);
  put(g, c, n, cc, q, e);
  put(g, d, n, cd, q, e);
}
export function t3(g: GB, a: V3, b: V3, c: V3, A: Cl, B: Cl = A, Q: Cl = A, e = 0, j = 0.03) {
  _n.getNormalMatrix(g.M);
  const n = nrm(crs(sub(b, a), sub(c, a))),
    q = 1 + (g.r() - 0.5) * 2 * j;
  put(g, a, n, C(A), q, e);
  put(g, b, n, C(B), q, e);
  put(g, c, n, C(Q), q, e);
}
export interface PO {
  flat?: boolean;
  wrap?: boolean;
  flip?: boolean;
  both?: boolean;
  j?: number;
  e?: number | ((u: number, v: number) => number);
  hole?: (i: number, k: number) => boolean;
}
/** Malovaná plocha z funkce: f(u,v) = bod; líc je na straně dU × dV (u doprava, v nahoru = k divákovi). wrap = u se uzavírá. */
export function patch(g: GB, nu: number, nv: number, f: (u: number, v: number) => V3, c: CF, o: PO = {}) {
  const W = nu + 1,
    P: V3[] = [],
    N: V3[] = [],
    Q: C3[] = [],
    sg = o.flip ? -1 : 1,
    E = (u: number, v: number) => (typeof o.e === 'function' ? o.e(u, v) : (o.e ?? 0)),
    j = o.j ?? 0.03;
  for (let k = 0; k <= nv; k++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = k / nv,
        p = f(u, v);
      P.push(p);
      Q.push(K(c, p, u, v));
    }
  if (!o.flat)
    for (let k = 0; k <= nv; k++)
      for (let i = 0; i <= nu; i++) {
        const i0 = i ? i - 1 : o.wrap ? nu - 1 : 0,
          i1 = i < nu ? i + 1 : o.wrap ? 1 : nu,
          k0 = k ? k - 1 : 0,
          k1 = k < nv ? k + 1 : nv;
        let du = sub(P[k * W + i1], P[k * W + i0]),
          dv = sub(P[k1 * W + i], P[k0 * W + i]);
        if (len(du) < 1e-5) {
          const q = k ? k - 1 : k + 1;
          du = sub(P[q * W + i1], P[q * W + i0]);
        }
        if (len(dv) < 1e-5) dv = sub(P[k1 * W + (i ? i - 1 : 1)], P[k0 * W + (i ? i - 1 : 1)]);
        const n = nrm(crs(du, dv));
        N.push([n[0] * sg, n[1] * sg, n[2] * sg]);
      }
  _n.getNormalMatrix(g.M);
  for (let k = 0; k < nv; k++)
    for (let i = 0; i < nu; i++) {
      if (o.hole?.(i, k)) continue;
      const a = k * W + i,
        b = a + 1,
        d = a + W,
        z = d + 1,
        q = 1 + (g.r() - 0.5) * 2 * j;
      for (let t = 0; t < 2; t++) {
        const A = a,
          B = t ? (o.flip ? d : z) : o.flip ? z : b,
          D = t ? (o.flip ? z : d) : o.flip ? b : z,
          x = P[A],
          y = P[B],
          w = P[D];
        if (splyva(x, y) || splyva(y, w) || splyva(x, w)) continue;
        // kde se plocha láme do nuly (ulomený okraj), tam směr dá sám trojúhelník: bez směru by svítil bíle
        const n = o.flat || !len(N[A]) || !len(N[B]) || !len(N[D]) ? nrm(crs(sub(y, x), sub(w, x))) : null;
        put(g, x, n ?? N[A], Q[A], q, E((A % W) / nu, Math.floor(A / W) / nv));
        put(g, y, n ?? N[B], Q[B], q, E((B % W) / nu, Math.floor(B / W) / nv));
        put(g, w, n ?? N[D], Q[D], q, E((D % W) / nu, Math.floor(D / W) / nv));
      }
    }
  if (o.both) patch(g, nu, nv, f, c, { ...o, both: false, flip: !o.flip });
}
/** Rovná deska a-b-c-d rozdělená na nu×nv polí, aby na ní rez a špína dělaly fleky. */
export const pn = (g: GB, a: V3, b: V3, c: V3, d: V3, nu: number, nv: number, col: CF, o: PO = {}) =>
  patch(g, nu, nv, (u, v) => [0, 1, 2].map(i => lp(lp(a[i], b[i], u), lp(d[i], c[i], u), v)) as V3, col, { flat: true, ...o });
/** Kvádr se sraženými, odřenými hranami (spodek v y=0). */
export function bb(
  g: GB,
  w: number,
  h: number,
  d: number,
  col: CF,
  o: { b?: number; edge?: Cl; top?: CF; ao?: number; j?: number; e?: number; bottom?: boolean } = {}
) {
  const b = Math.min(o.b ?? 0.012, w / 2.05, d / 2.05, h / 1.05),
    lo = 1 - (o.ao ?? 0.22),
    j = o.j ?? 0.04,
    e = o.e ?? 0,
    ED = (p: V3) => (o.edge !== undefined ? C(o.edge) : mx(dk(K(col, p), 1.18), '#cbbd9c', 0.13)),
    X: V3[] = [
      [1, 0, 0],
      [0, 0, -1],
      [-1, 0, 0],
      [0, 0, 1]
    ],
    Z: V3[] = [
      [0, 0, 1],
      [1, 0, 0],
      [0, 0, -1],
      [-1, 0, 0]
    ];
  for (let s = 0; s < 4; s++) {
    const L = (s % 2 ? d : w) / 2,
      N = (s % 2 ? w : d) / 2,
      P = (a: number, y: number, n: number): V3 => [X[s][0] * a + Z[s][0] * n, y, X[s][2] * a + Z[s][2] * n],
      c = (p: V3, k = 1) => dk(K(col, p), k),
      E = (p: V3, k = 1) => dk(ED(p), k);
    const A = P(-L + b, 0, N),
      B = P(L - b, 0, N),
      D = P(L - b, h - b, N),
      F = P(-L + b, h - b, N),
      G = P(L, 0, N - b),
      H = P(L, h - b, N - b),
      I = P(L - b, h, N - b),
      J = P(-L + b, h, N - b);
    q4(g, A, B, D, F, c(A, lo), c(B, lo), c(D), c(F), e, j);
    q4(g, B, G, H, D, E(B, lo), E(G, lo), E(H), E(D), e, j);
    q4(g, F, D, I, J, E(F), E(D), E(I), E(J), e, j);
    t3(g, D, H, I, E(D), E(H), E(I), e, j);
  }
  const x = w / 2 - b,
    z = d / 2 - b,
    T = [
      [-x, h, z],
      [x, h, z],
      [x, h, -z],
      [-x, h, -z]
    ] as V3[],
    tc = o.top ?? col;
  q4(g, T[0], T[1], T[2], T[3], K(tc, T[0]), K(tc, T[1]), K(tc, T[2]), K(tc, T[3]), e, j);
  if (o.bottom) q4(g, [-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], dk(K(col, T[0]), lo));
}
/** Kvádr se zaoblenými svislými hranami (r) a horní hranou (t). */
export function rb(
  g: GB,
  w: number,
  h: number,
  d: number,
  r: number,
  col: CF,
  o: { t?: number; n?: number; m?: number; rows?: number; ao?: number; j?: number; e?: number; top?: CF } = {}
) {
  const n = o.n ?? 3,
    t = Math.min(o.t ?? 0, r),
    m = t ? (o.m ?? 2) : 0,
    rows = o.rows ?? 1,
    ao = o.ao ?? 0.2,
    j = o.j ?? 0.02,
    L: [number, number, number][] = [];
  for (let i = 0; i <= rows; i++) L.push([((h - t) * i) / rows, 0, 0]);
  for (let k = 1; k <= m; k++) {
    const a = ((k / m) * PI) / 2;
    L.push([h - t + t * Math.sin(a), t * (1 - Math.cos(a)), a]);
  }
  const R = (y: number, dl: number, ph: number) => {
    const P: [V3, V3][] = [];
    for (let q = 0; q < 4; q++)
      for (let i = 0; i <= n; i++) {
        const a = ((q + i / n) * PI) / 2,
          cx = (w / 2 - r) * (q == 0 || q == 3 ? 1 : -1),
          cz = (d / 2 - r) * (q < 2 ? 1 : -1),
          c = Math.cos(a),
          s = Math.sin(a),
          k = r - dl;
        P.push([
          [cx + c * k, y, cz + s * k],
          [c * Math.cos(ph), Math.sin(ph), s * Math.cos(ph)]
        ]);
      }
    return P;
  };
  _n.getNormalMatrix(g.M);
  const S = L.map(l => R(...l)),
    M = 4 * (n + 1),
    sh = (p: V3) => 1 - ao * Math.max(0, 1 - p[1] / h);
  for (let l = 0; l < S.length - 1; l++)
    for (let i = 0; i < M; i++) {
      const k = (i + 1) % M,
        q = 1 + (g.r() - 0.5) * 2 * j,
        a = S[l][i],
        b = S[l][k],
        c = S[l + 1][k],
        f = S[l + 1][i];
      for (const v of [a, c, b, a, f, c]) put(g, v[0], v[1], dk(K(col, v[0]), sh(v[0])), q, o.e ?? 0);
    }
  const T = S.at(-1)!,
    tc = o.top ?? col,
    ce: V3 = [0, h, 0];
  for (let i = 0; i < M; i++) for (const v of [ce, T[(i + 1) % M][0], T[i][0]]) put(g, v, [0, 1, 0], K(tc, v), 1, o.e ?? 0);
}
/** Souvislá trubka podél bodů, poloměr v každém bodě zvlášť. */
export function pipe(g: GB, pts: V3[], rad: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number; j?: number } = {}) {
  const n = pts.length,
    seg = o.seg ?? 6,
    Rr = (i: number) => (typeof rad === 'number' ? rad : rad[Math.min(i, rad.length - 1)]),
    j = o.j ?? 0.04,
    e = o.e ?? 0;
  let T = nrm(sub(pts[1], pts[0])),
    A = nrm(crs(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const S: { p: V3; n: V3; c: C3 }[][] = [];
  for (let i = 0; i < n; i++) {
    const a = i ? nrm(sub(pts[i], pts[i - 1])) : nrm(sub(pts[1], pts[0])),
      b = i < n - 1 ? nrm(sub(pts[i + 1], pts[i])) : a;
    T = nrm(add(a, b));
    const d = A[0] * T[0] + A[1] * T[1] + A[2] * T[2];
    A = nrm(add(A, T, -d));
    const B = crs(T, A),
      R: { p: V3; n: V3; c: C3 }[] = [];
    for (let s = 0; s <= seg; s++) {
      const w = (s / seg) * TAU,
        nn = add([A[0] * Math.cos(w), A[1] * Math.cos(w), A[2] * Math.cos(w)], B, Math.sin(w)),
        p = add(pts[i], nn, Rr(i));
      R.push({ p, n: nn, c: K(c, p, i / (n - 1), s / seg) });
    }
    S.push(R);
  }
  _n.getNormalMatrix(g.M);
  for (let i = 0; i < n - 1; i++)
    for (let s = 0; s < seg; s++) {
      const q = 1 + (g.r() - 0.5) * 2 * j,
        a = S[i][s],
        b = S[i][s + 1],
        d = S[i + 1][s + 1],
        f = S[i + 1][s];
      if (Rr(i) > 1e-4) for (const v of [a, b, d]) put(g, v.p, v.n, v.c, q, e);
      if (Rr(i + 1) > 1e-4) for (const v of [a, d, f]) put(g, v.p, v.n, v.c, q, e);
    }
  if (o.cap)
    for (const [i, up] of [
      [0, false],
      [n - 1, true]
    ] as const) {
      if (Rr(i) < 1e-3) continue;
      const t = nrm(sub(pts[i], pts[up ? i - 1 : i + 1]));
      for (let s = 0; s < seg; s++) {
        const a = S[i][s],
          b = S[i][s + 1];
        for (const p of up ? [pts[i], a.p, b.p] : [pts[i], b.p, a.p]) put(g, p, t, a.c, 0.9, e);
      }
    }
}
/** Hladká křivka zadanými body. */
export const crv = (pts: V3[], n: number, closed = false): V3[] =>
  new THREE.CatmullRomCurve3(
    pts.map(p => new THREE.Vector3(...p)),
    closed,
    'catmullrom',
    0.5
  )
    .getPoints(n)
    .map(p => [p.x, p.y, p.z]);
export const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): V2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = lp(a0, a1, i / n);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
/** Vyříznutý mnohoúhelník [x,y] tloušťky d: líc v z=0 k +Z, díry volitelně. */
export function ext(g: GB, pts: V2[], d: number, c: CF, side: CF = c, o: { holes?: V2[][]; back?: boolean; e?: number; j?: number } = {}) {
  const ar = (P: V2[]) =>
      P.reduce((s, p, i) => {
        const q = P[(i + 1) % P.length];
        return s + p[0] * q[1] - q[0] * p[1];
      }, 0),
    V = (P: V2[]) => P.map(p => new THREE.Vector2(p[0], p[1]));
  if (ar(pts) < 0) pts = [...pts].reverse();
  const H = (o.holes ?? []).map(h => (ar(h) > 0 ? [...h].reverse() : h)),
    all = [...pts, ...H.flat()],
    e = o.e ?? 0,
    j = o.j ?? 0.02;
  for (let t of THREE.ShapeUtils.triangulateShape(V(pts), H.map(V))) {
    if (ar(t.map(i => all[i])) < 0) t = [t[0], t[2], t[1]];
    const F = t.map(i => [all[i][0], all[i][1], 0] as V3),
      B = t.map(i => [all[i][0], all[i][1], -d] as V3);
    t3(g, F[0], F[1], F[2], K(c, F[0]), K(c, F[1]), K(c, F[2]), e, j);
    if (o.back !== false) t3(g, B[0], B[2], B[1], K(c, B[0]), K(c, B[2]), K(c, B[1]), e, j);
  }
  if (d > 0)
    for (const P of [pts, ...H])
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length],
          q: V3[] = [
            [a[0], a[1], 0],
            [a[0], a[1], -d],
            [b[0], b[1], -d],
            [b[0], b[1], 0]
          ];
        q4(g, q[0], q[1], q[2], q[3], K(side, q[0]), K(side, q[1]), K(side, q[2]), K(side, q[3]), e, j);
      }
}
/** Proužek z a do b na ploše s normálou n: spáry, praskliny, dráty po zdi. */
export function ln(g: GB, a: V3, b: V3, w: number, n: V3, c: Cl, e = 0) {
  const q = nrm(crs(n, sub(b, a))),
    s = w / 2;
  q4(g, add(a, q, -s), add(b, q, -s), add(b, q, s), add(a, q, s), c, c, c, c, e, 0);
}
/** Vzor z barevných políček (koberec, ubrus, kachlíky, mozaika). Na rovině (merge) se stejné barvy v řadě slijí. */
export function tiles(
  g: GB,
  nx: number,
  ny: number,
  f: (u: number, v: number) => V3,
  col: (i: number, k: number) => Cl | null,
  o: { merge?: boolean; both?: boolean; e?: number; j?: number } = {}
) {
  for (let k = 0; k < ny; k++)
    for (let i = 0; i < nx;) {
      const c = col(i, k);
      let n = 1;
      if (o.merge) while (i + n < nx && col(i + n, k) === c) n++;
      if (c !== null) {
        const a = f(i / nx, k / ny),
          b = f((i + n) / nx, k / ny),
          d = f((i + n) / nx, (k + 1) / ny),
          h = f(i / nx, (k + 1) / ny);
        q4(g, a, b, d, h, c, c, c, c, o.e ?? 0, o.j ?? 0.06);
        if (o.both) q4(g, b, a, h, d, c, c, c, c, o.e ?? 0, o.j ?? 0.06);
      }
      i += n;
    }
}
/** Perský vzor pro panelákový koberec: souměrný lem, medailon, kvítky. */
export function rug(nx: number, ny: number, seed: number) {
  const P = [
      ['#7c2620', '#2a2233', '#c2a878', '#a8552c'],
      ['#6e2030', '#1f2c33', '#b99b6a', '#8f4a2a'],
      ['#84301f', '#33241d', '#c9b07c', '#54643f'],
      ['#5e1f22', '#241a18', '#b08a5a', '#3f5566']
    ][seed % 4],
    [red, navy, cream, acc] = P,
    cx = (nx - 1) / 2,
    cy = (ny - 1) / 2;
  const b = Math.min(nx, ny) < 15 ? 1 : 0;
  return (i: number, k: number): Cl => {
    const e = Math.min(i, nx - 1 - i, k, ny - 1 - k) + b,
      x = Math.abs(i - cx),
      y = Math.abs(k - cy),
      m = x / (nx * 0.3) + y / (ny * 0.36);
    if (e == 0) return navy;
    if (e == 1) return (i + k) % 2 ? cream : acc;
    if (e == 2) return navy;
    const co = (cx - 3 + b - x) / (nx * 0.17) + (cy - 3 + b - y) / (ny * 0.22);
    if (co < 0.55) return cream;
    if (co < 1) return navy;
    if (co < 1.3) return acc;
    if (m < 0.22) return cream;
    if (m < 0.5) return navy;
    if (m < 0.7) return acc;
    if (m < 0.92) return cream;
    if (m < 1.12) return navy;
    return (Math.round(x * 2) * 3 + Math.round(y * 2) * 5) % 14 == 0 ? cream : red;
  };
}
/** Kotouč čelem k +Z. */
export function disc(g: GB, r: number, c: CF, o: { seg?: number; e?: number; mid?: Cl; ry?: number } = {}) {
  const n = o.seg ?? 10;
  for (let i = 0; i < n; i++) {
    const P = (k: number): V3 => [Math.cos((k / n) * TAU) * r, Math.sin((k / n) * TAU) * (o.ry ?? r), 0],
      a = P(i),
      b = P(i + 1);
    t3(g, [0, 0, 0], a, b, o.mid ?? K(c, [0, 0, 0]), K(c, a), K(c, b), o.e ?? 0, 0);
  }
}
/** Boule: pow<1 = hranatější polštář, amp = hrbolatost. */
export function blob(
  g: GB,
  x: number,
  y: number,
  z: number,
  c: CF,
  o: { seg?: number; n?: number; pow?: number; amp?: number; s?: number; j?: number; half?: boolean; e?: number } = {}
) {
  const w = o.pow ?? 1,
    P = (v: number) => Math.sign(v) * Math.abs(v) ** w,
    s = o.s ?? 0,
    m = o.amp ?? 0;
  patch(
    g,
    o.seg ?? 8,
    o.n ?? 5,
    (u, v) => {
      const a = -u * TAU,
        b = ((o.half ? v : v * 2 - 1) * PI) / 2,
        q: V3 = [P(Math.cos(b)) * P(Math.cos(a)), P(Math.sin(b)), P(Math.cos(b)) * P(Math.sin(a))],
        k = 1 + (nz2(q[0] * 1.7 + s, q[1] * 1.7 + s * 2.3, q[2] * 1.7) - 0.5) * 2 * m;
      return [q[0] * x * k, q[1] * y * k, q[2] * z * k];
    },
    c,
    { wrap: true, j: o.j, e: o.e }
  );
}
/** Kopeček na zemi (sníh, hlína, popel) s roztřepeným okrajem. */
export function mound(g: GB, x: number, z: number, h: number, c: CF, o: { seg?: number; n?: number; s?: number; amp?: number; j?: number } = {}) {
  const s = o.s ?? 0,
    m = o.amp ?? 0.35;
  patch(
    g,
    o.seg ?? 11,
    o.n ?? 3,
    (u, v) => {
      const a = -u * TAU,
        q = 1 - v,
        R = q * (1 + (nz(Math.cos(a) * 1.6 + s, Math.sin(a) * 1.6 + s * 1.7) - 0.5) * 2 * m),
        y = h * (1 - q * q) * (0.75 + 0.5 * nz(Math.cos(a) * q * 2.2 + s * 3, Math.sin(a) * q * 2.2));
      return [Math.cos(a) * R * x, y, Math.sin(a) * R * z];
    },
    c,
    { wrap: true, j: o.j }
  );
}
/** Sněhová čepice na obdélníku w×d (spodek y=0): nepravidelný okraj, tlustá hrana namodralá. */
export function snow(g: GB, w: number, d: number, h: number, s = 0, seg = 14) {
  // v létě na autě žádný sníh neleží, na jaře zbude tenká krusta
  if (SEZ.snih < 0.3) return;
  h *= 0.45 + 0.55 * SEZ.snih;
  const L: [number, number, C3][] = [
    [1, -0.004, C('#8fa1b2')],
    [0.975, 0.5, C('#b7c4d0')],
    [0.86, 0.86, C('#d2dae1')],
    [0.5, 1, C(SNOW)],
    [0, 1.06, C('#dde3e8')]
  ];
  patch(
    g,
    seg,
    4,
    (u, v) => {
      const [q, y] = L[Math.round(v * 4)],
        a = -u * TAU,
        c = Math.cos(a),
        t = Math.sin(a),
        R = 1 / (Math.abs(c) ** 5 + Math.abs(t) ** 5) ** 0.2,
        k = R * q * (1 - 0.34 * nz(c * 2.1 + s, t * 2.1 + s * 1.7) * (q > 0.4 ? 1 : 0));
      return [(c * k * w) / 2, y * h * (0.72 + 0.56 * nz(c * q * 2 + s, t * q * 2 + 5)), (t * k * d) / 2];
    },
    (_, u, v) => L[Math.round(v * 4)][2],
    { wrap: true, j: 0.015 }
  );
}
/** Hranatý kus suti. */
export function chunk(g: GB, w: number, h: number, d: number, c: CF, r: Rng, m = 0.28) {
  const P: V3[] = [];
  for (let i = 0; i < 8; i++)
    P.push([(i & 1 ? 0.5 : -0.5) * w * r.f(1 - m, 1), (i & 2 ? 1 : 0) * h * r.f(1 - m, 1), (i & 4 ? 0.5 : -0.5) * d * r.f(1 - m, 1)]);
  const c0 = K(c, P[7]),
    F = [
      [4, 5, 7, 6],
      [1, 0, 2, 3],
      [5, 1, 3, 7],
      [0, 4, 6, 2],
      [6, 7, 3, 2],
      [0, 1, 5, 4]
    ];
  F.forEach(([a, b, e, f], i) => {
    const k = i == 4 ? 1.1 : i == 5 ? 0.5 : 1,
      lo = i < 4 ? 0.72 : 1;
    q4(g, P[a], P[b], P[e], P[f], dk(c0, k * lo), dk(c0, k * lo), dk(c0, k), dk(c0, k), 0, 0.09);
  });
}
/** Zavázaný pytel se záhyby. */
export function bag(g: GB, r: Rng, w: number, h: number, c: Cl) {
  const s = r.f(0, 40),
    L: V2[] = [
      [0.7, 0],
      [1.02, 0.16],
      [1, 0.42],
      [0.66, 0.72],
      [0.2, 0.86],
      [0.17, 0.9],
      [0.34, 1.06]
    ];
  patch(
    g,
    11,
    6,
    (u, v) => {
      const [q, y] = L[Math.round(v * 6)],
        a = -u * TAU,
        k =
          q *
          w *
          (1 + (nz(Math.cos(a) * 1.4 + s, Math.sin(a) * 1.4, y * 2) - 0.5) * 0.5 + (Math.round(u * 11) % 2 ? 0.06 : -0.06) * (y > 0.3 ? 1.6 : 0.4));
      return [Math.cos(a) * k + y * y * 0.1 * w, y * h * (y > 1 ? 0.9 + 0.3 * nz(u * 9, s) : 1), Math.sin(a) * k * 0.86];
    },
    (p, u, v) => dk(c, (Math.round(u * 11) % 2 ? 0.75 : 1.25) * (0.6 + v * 0.6)),
    { wrap: true }
  );
}
/** Kámen. */
export const stone = (g: GB, r: Rng, x: number, y: number, z: number, c: Cl) => {
  const s = r.f(0, 90);
  g.push()
    .ry(r() * TAU)
    .t(0, y * 0.5, 0);
  blob(g, x / 2, y * 0.6, z / 2, p => dk(c, 0.72 + 0.5 * nz(p[0] * 9 + s, p[1] * 9, p[2] * 9) + p[1] * 1.2), { seg: 7, n: 4, pow: 0.8, amp: 0.3, s });
  g.pop();
};
/** Pěticípá hvězda čelem k +Z. */
export function star(g: GB, R: number, c: Cl) {
  for (let i = 0; i < 10; i++) {
    const P = (k: number): V3 => {
      const a = PI / 2 + (k * PI) / 5,
        q = k % 2 ? R * 0.42 : R;
      return [Math.cos(a) * q, Math.sin(a) * q, 0];
    };
    t3(g, [0, 0, 0.012], P(i), P(i + 1), c, c, c, 0, 0.12);
  }
}
/** Kus rozlomeného panelu (líc k +Z) s armaturou trčící z okraje. */
export function shard(g: GB, r: Rng, w: number, h: number, t: number, face: CF, back: CF = CONC, bars = 4) {
  const n = 9,
    P: V2[] = [],
    s = r.f(0, 50);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r.f(-0.18, 0.18),
      c = Math.cos(a),
      q = Math.sin(a),
      k = (1 / Math.max(Math.abs(c), Math.abs(q))) * r.f(0.8, 1);
    P.push([(c * k * w) / 2, (q * k * h) / 2]);
  }
  const br = (p: V3) => dk(mx('#8a8272', '#5f584c', nz(p[0] * 9 + s, p[1] * 9)), 0.95);
  ext(g, P, t, face, br, { back: false });
  g.push().t(0, 0, -t).ry(PI);
  ext(
    g,
    P.map(([x, y]) => [-x, y] as V2),
    0,
    back,
    back,
    { back: false }
  );
  g.pop();
  for (let i = 0; i < bars; i++) {
    const [x, y] = P[r.int(0, n - 1)],
      d = nrm([x, y, 0]),
      l = r.f(0.2, 0.55);
    pipe(
      g,
      [
        [x * 0.9, y * 0.9, -t / 2],
        [x + d[0] * l * 0.5, y + d[1] * l * 0.5, -t / 2 + r.f(-0.05, 0.08)],
        [x + d[0] * l + r.f(-0.12, 0.12), y + d[1] * l + r.f(-0.12, 0.12), -t / 2 + r.f(-0.2, 0.25)]
      ],
      0.009,
      '#6b3a20',
      { seg: 3 }
    );
  }
}
/** Hromádka úlomků v elipse x×z. */
export function debris(g: GB, r: Rng, n: number, x: number, z: number, s: number, cols: Cl[], y = 0) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r());
    g.push()
      .t(Math.cos(a) * q * x, y, Math.sin(a) * q * z)
      .ry(r() * TAU)
      .rz(r.f(-0.35, 0.35));
    chunk(g, s * r.f(0.5, 1.5), s * r.f(0.25, 0.7), s * r.f(0.5, 1.2), dk(r.pick(cols), r.f(0.8, 1.15)), r);
    g.pop();
  }
}
/** Pneumatika v ose Z (střed v počátku), líc k +Z; rim = barva disku, null = bez disku. */
export function tyre(g: GB, R = 0.29, w = 0.165, rim: Cl | null = '#85847c', o: { seg?: number; col?: Cl } = {}) {
  const s = w / 2,
    seg = o.seg ?? 16,
    q = o.col ?? '#22211f',
    k = 0.63;
  g.push().rx(PI / 2);
  g.lathe(
    [
      [R * k, -s + 0.02],
      [R * 0.93, -s],
      [R, -s + w * 0.2],
      [R, s - w * 0.2],
      [R * 0.93, s],
      [R * k, s - 0.015]
    ],
    hx(q),
    { seg, ao: 0, j: 0.09 },
    false
  );
  if (rim !== null) {
    g.lathe(
      [
        [R * k, s - 0.015],
        [R * k * 0.92, s - 0.05],
        [R * 0.3, s - 0.035],
        [R * 0.24, s - 0.008],
        [0, s - 0.004]
      ],
      hx(rim),
      { seg, ao: 0, j: 0.05 },
      false
    );
    g.lathe(
      [
        [0, -s + 0.04],
        [R * k, -s + 0.04]
      ],
      hx(dk(rim, 0.35)),
      { seg: 8, ao: 0 },
      false
    );
  } else
    g.lathe(
      [
        [R * k, s - 0.015],
        [R * k * 0.96, 0],
        [R * k, -s + 0.02]
      ],
      hx(dk(q, 0.6)),
      { seg, ao: 0 },
      false
    );
  g.pop();
}
/** Plameny v kruhu o poloměru rad: jeden velký uprostřed, menší kolem. Hoří v shaderu, každý jinak. */
export function fire(g: GB, r: Rng, rad: number, h: number, n = 8) {
  const k = Math.max(2, Math.min(6, Math.round(n / 2)));
  g.plamen(0, -h * 0.05, 0, rad * 2.5, h * 1.5, r() * 19);
  for (let i = 0; i < k; i++) {
    const a = i * 2.4 + r.f(-0.4, 0.4),
      q = rad * r.f(0.42, 0.78);
    g.plamen(Math.cos(a) * q, -h * 0.06, Math.sin(a) * q, rad * r.f(1.1, 1.7), h * r.f(0.7, 1.15), r() * 19);
  }
}
// Písmo ze šablony: tahy v mřížce 4×6 (dvojice číslic = bod).
const FONT: Record<string, string> = {
  А: '002640 1232',
  Б: '460600404303',
  В: '000636453303 3342413000',
  Г: '000646',
  Д: '0040 1013263630',
  Е: '46060040 0333',
  Ж: '0046 0640 2026',
  З: '0636453313 3342413000',
  И: '06004640',
  К: '0006 460340',
  Л: '00164640',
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
  Ч: '060343 4640',
  Щ: '06004046 2026',
  Ы: '0600303303 4046',
  Ь: '0600404303',
  Я: '4046060343 2300',
  Э: '06464000 1343',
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
  '-': '1333',
  '+': '1333 2224'
};
/** Nápis výšky h čelem k +Z, vystředěný, účaří v y=0. */
export function txt(g: GB, s: string, h: number, c: Cl, o: { t?: number; e?: number; gap?: number } = {}) {
  const u = h / 6,
    w = 4 * u,
    st = w + (o.gap ?? 1.7) * u,
    t = o.t ?? u * 1.05;
  let x = -(s.length * st - (st - w)) / 2;
  for (const ch of s) {
    for (const f of (FONT[ch] ?? '').split(' '))
      for (let i = 0; i + 3 < f.length; i += 2) {
        const a: V3 = [x + +f[i] * u, +f[i + 1] * u, 0],
          b: V3 = [x + +f[i + 2] * u, +f[i + 3] * u, 0],
          d = nrm(sub(b, a));
        ln(g, add(a, d, -t * 0.45), add(b, d, t * 0.45), t, [0, 0, 1], c, o.e ?? 0);
      }
    x += st;
  }
}
/** Prkno podél X s náhodnou křivostí. */
export const plank = (g: GB, r: Rng, L: number, h: number, d: number, c: Cl, k = 0.012) => {
  g.push().rz(r.f(-k, k)).ry(r.f(-k, k));
  bb(g, L, h, d, p => dk(c, 0.86 + 0.3 * nz(p[0] * 5 + h * 90, p[2] * 40, 3)), { b: Math.min(h, d) * 0.16 });
  g.pop();
};
/** Takhle je u houpačky a kolotoče napsané, že s nimi někdo hýbe: pohyblivou část kreslí hybe.ts. */
export const HRAJE = 'hraje';
/** Barvy, sklon závěsů a jestli je pravé prkénko utržené. */
export function houpackaJe(r: Rng, broken?: boolean) {
  const s = r.f(0, 40),
    c = r.pick([
      ['#a23b30', '#47708a'],
      ['#b98f35', '#4f7a52'],
      ['#47708a', '#b98f35']
    ]),
    a: [number, number] = [r.f(-0.3, 0.15), r.f(-0.05, 0.05)],
    P = ['#8a3a30', '#8a6a44', '#4f6f86'];
  return { s, c, a, utrz: !!broken || r.ch(0.5), prk: [r.pick(P), r.pick(P)], q: r.int(1, 1e6) };
}
/** Jeden závěs s prkénkem; počátek je nahoře u trubky. */
export function houpackaSedak(g: GB, J: ReturnType<typeof houpackaJe>, i: 0 | 1) {
  const r = rng(J.q + i),
    L = (a: V3, b: V3) =>
      pipe(
        g,
        [0, 0.25, 0.5, 0.75, 1].map(t => [0, 1, 2].map(i => lp(a[i], b[i], t)) as V3),
        0.013,
        STEEL,
        { seg: 4 }
      );
  if (i && J.utrz) {
    L([-0.24, 0, 0], [-0.2, -1.45, 0.02]);
    g.push().t(-0.18, -1.5, 0.02).rz(-1.2);
    plank(g, r, 0.5, 0.035, 0.2, '#8a6a44');
    g.pop();
    return L([0.24, 0, 0], [0.26, -0.5, 0.02]);
  }
  for (const q of [-0.24, 0.24]) L([q, 0, 0], [q, -1.58, 0]);
  g.push().t(0, -1.62, 0);
  plank(g, r, 0.56, 0.04, 0.2, J.prk[i]);
  g.pop();
}
export const KOLO_Y = 0.27;
export const kolotocJe = (r: Rng, broken?: boolean) => ({ s: r.f(0, 40), sklon: broken ? 0.13 : r.f(0.02, 0.06) });
/** Otočná část kolotoče; počátek je na čepu. */
export function kolotocKolo(g: GB, { s }: { s: number }, broken?: boolean) {
  const cs = ['#a23b30', '#c0b08a', '#47708a', '#b98f35', '#5f7f52', '#c0b08a'];
  patch(
    g,
    18,
    2,
    (u, v) => {
      const a = -u * TAU,
        q = [0.92, 0.92, 0.9][Math.round(v * 2)];
      return [Math.cos(a) * q, [0, 0.05, 0.06][Math.round(v * 2)], Math.sin(a) * q];
    },
    worn('#6a5a4a', 0.5, { s }),
    { wrap: true }
  );
  for (let i = 0; i < 18; i++)
    for (const [q0, q1] of [
      [0.12, 0.5],
      [0.5, 0.92]
    ]) {
      const a = (i / 18) * TAU,
        b = ((i + 1) / 18) * TAU,
        c = worn(cs[Math.floor(i / 3)], 0.3, { s }),
        P = (q: number, a: number): V3 => [Math.cos(a) * q, 0.06, Math.sin(a) * q],
        v = [P(q0, b), P(q1, b), P(q1, a), P(q0, a)];
      q4(g, v[0], v[1], v[2], v[3], c(v[0]), c(v[1]), c(v[2]), c(v[3]));
    }
  const m = worn('#8a857a', 0.4, { s: s + 3 });
  g.at(0, 0.05, 0, g => {
    g.cyl(0.05, 0.06, 0.78, hx(STEEL), { seg: 7 });
    pipe(
      g,
      Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.24, 0.76, Math.sin((i / 12) * TAU) * 0.24] as V3),
      0.018,
      worn('#a23b30', 0.3),
      { seg: 5 }
    );
    for (let i = 0; i < 3; i++) {
      g.push().ry((i * PI) / 3);
      pipe(
        g,
        [
          [-0.24, 0.76, 0],
          [0.24, 0.76, 0]
        ],
        0.012,
        STEEL,
        { seg: 4 }
      );
      g.pop();
    }
  });
  for (let i = 0; i < 6; i++) {
    if (broken && i == 1) continue;
    g.push().ry((i * PI) / 3 + 0.2);
    pipe(
      g,
      crv(
        [
          [0.84, 0.06, -0.2],
          [0.86, 0.5, -0.19],
          [0.84, 0.66, -0.1],
          [0.84, 0.66, 0.1],
          [0.86, 0.5, 0.19],
          [0.84, 0.06, 0.2]
        ],
        10
      ),
      0.018,
      m,
      { seg: 5 }
    );
    g.at(0.62, 0.27, 0, g => {
      g.box(0.24, 0.035, 0.36, hx(worn(cs[i], 0.15)([i, 0, 0])));
      for (const z of [-0.15, 0.15]) g.at(0, -0.22, z, g => g.box(0.03, 0.22, 0.03, STEEL));
    });
    g.pop();
  }
}

// ═════════════ auta ═════════════
interface CarO {
  col: Cl;
  twin?: boolean;
  burnt?: boolean;
  miss?: number;
  boot?: boolean;
  hood?: boolean;
  glass: number;
}
/** Hranatý sedan (příď k +X). miss: kolo 0 PZ… = [x,z] index, −1 nic. */
function car(g: GB, r: Rng, q: CarO) {
  const xF = 1.36,
    xR = -1.06,
    ra = 0.345,
    B = q.burnt,
    s = r.f(0, 40),
    pn0 = worn(q.col, B ? 0.66 : 0.3, { low: B ? 1 : 0.6, s, f: 3.3 }),
    pain = (p: V3) => dk(pn0(p), lp(0.66, 1.08, sst(0.2, 0.95, p[1]))),
    ash = (p: V3) => {
      const n = nz2(p[0] * 1.5 + s, p[1] * 2.4, p[2] * 1.5 + 3),
        w = sst(0.75, 1, p[1]) * sst(-1.5, -1, p[0]) * sst(1.1, 0.6, p[0]);
      return mx(
        mx(pain(p), '#8d857a', sst(0.5, 0.75, nz2(p[0] * 2.3 + s + 9, p[2] * 2.3, p[1] * 2)) * 0.75),
        SOOT,
        Math.min(1, sst(0.42, 0.6, n) + w * 0.75)
      );
    },
    P: (p: V3) => C3 = B ? ash : pain,
    chr = B ? '#4a3a30' : '#9a988e';
  // obrys boku: spodek s podběhy, horní linie, šířka podle výšky
  const X: number[] = [-2.02, -1.72],
    ar = (c: number) => {
      for (let i = 0; i <= 6; i++) X.push(c - ra * Math.cos((i / 6) * PI));
    };
  ar(xR);
  X.push(-0.42, -0.02, 0.4, 0.74);
  ar(xF);
  X.push(2.0);
  const yb = (x: number) => {
      for (const c of [xR, xF]) {
        const d = Math.abs(x - c);
        if (d < ra + 1e-6) return 0.29 + Math.sqrt(Math.max(0, ra * ra - d * d));
      }
      return x > xF ? 0.3 : x < xR ? 0.3 : 0.22;
    },
    yt = (x: number) => (x > 0.8 ? lp(0.925, 0.8, sst(0.8, 2.02, x)) : x < -1.3 ? lp(0.925, 0.895, (-1.3 - x) / 0.7) : 0.925);
  const zw = (y: number) => 0.755 + 0.05 * Math.sin(Math.max(0, Math.min(1, (y - 0.15) / 0.85)) * PI),
    tp = (x: number) => 1 - 0.045 * sst(1.5, 2.05, Math.abs(x)),
    n = X.length - 1;
  for (const sd of [1, -1])
    patch(
      g,
      n,
      3,
      (u, v) => {
        const x = X[Math.round((sd > 0 ? u : 1 - u) * n)],
          y = lp(yb(x), yt(x), v);
        return [x, y, sd * zw(y) * tp(x)];
      },
      p => {
        const d = Math.min(...[xR, xF].map(c => Math.abs(Math.hypot(p[0] - c, p[1] - 0.29) - ra)));
        return mx(P(p), B ? '#6b3a1e' : '#5a3018', d < 0.05 ? 0.55 : 0);
      }
    );
  // podlaha, vnitřek a tma v podbězích
  const dark = '#0f0d0c';
  g.at(1.37, 0.2, 0, g => g.box(1.18, 0.62, 1.16, dark, { ao: 0, j: 0 })).at(-1.65, 0.2, 0, g => g.box(0.7, 0.62, 1.16, dark, { ao: 0, j: 0 }));
  const tub: [V3, V3, V3, V3][] = [
    [
      [-1.32, 0.3, -0.72],
      [0.85, 0.3, -0.72],
      [0.8, 0.92, -0.72],
      [-1.32, 0.92, -0.72]
    ],
    [
      [0.85, 0.3, 0.72],
      [-1.32, 0.3, 0.72],
      [-1.32, 0.92, 0.72],
      [0.8, 0.92, 0.72]
    ],
    [
      [0.8, 0.3, -0.72],
      [0.8, 0.3, 0.72],
      [0.8, 0.92, 0.72],
      [0.8, 0.92, -0.72]
    ],
    [
      [-1.32, 0.3, 0.72],
      [-1.32, 0.3, -0.72],
      [-1.32, 0.92, -0.72],
      [-1.32, 0.92, 0.72]
    ],
    [
      [-1.32, 0.3, 0.72],
      [0.8, 0.3, 0.72],
      [0.8, 0.3, -0.72],
      [-1.32, 0.3, -0.72]
    ]
  ];
  for (const t of tub) q4(g, t[0], t[1], t[2], t[3], '#1a1512', '#1a1512', '#3a3027', '#3a3027');
  const seat = B ? '#2a211b' : r.pick(['#4a3626', '#2f2b28', '#5a3a2a']);
  for (const z of [-0.35, 0.35])
    g.at(0.02, 0.34, z, g => {
      if (B) {
        for (let i = 0; i < 4; i++)
          pipe(
            g,
            [
              [-0.2 + i * 0.13, 0, -0.18],
              [-0.2 + i * 0.13, 0.14, 0],
              [-0.2 + i * 0.13, 0, 0.18]
            ],
            0.012,
            '#6b4a34',
            { seg: 3 }
          );
      } else g.box(0.5, 0.19, 0.5, seat);
      g.push().t(-0.27, 0.08, 0).rz(0.2);
      bb(g, 0.12, B ? 0.5 : 0.56, 0.48, seat, { b: 0.04 });
      g.pop();
    });
  g.at(-0.95, 0.34, 0, g => {
    g.box(0.5, 0.2, 1.3, seat);
    g.push().t(-0.22, 0.1, 0).rz(0.25);
    bb(g, 0.12, 0.5, 1.3, seat, { b: 0.04 });
    g.pop();
  });
  g.at(0.66, 0.66, 0, g => g.box(0.24, 0.2, 1.36, '#1c1916'));
  g.push().t(0.45, 0.84, -0.36).rz(-0.5);
  pipe(
    g,
    crv(
      [
        [0.0, 0, 0.19],
        [0, 0.0, -0.19],
        [0, 0, 0.19]
      ].map((_, i) => {
        const a = (i / 3) * TAU;
        return [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18] as V3;
      }),
      8,
      true
    ),
    0.014,
    '#15130f',
    { seg: 3 }
  );
  g.pop();
  // kapota, kufr, střecha
  const top = (x0: number, x1: number, y0: number, y1: number, nx: number, h = 0.02) =>
    patch(
      g,
      5,
      nx,
      (u, v) => {
        const x = lp(x0, x1, v),
          z = lp(-1, 1, u);
        return [x, lp(y0, y1, v) + h * (1 - z * z * z * z) + (B ? (nz(x * 3 + s, z * 3) - 0.5) * 0.07 : 0), z * zw(0.92) * tp(x)];
      },
      p => mx(P(p), B ? '#8a5a38' : '#cfc8b4', B ? nz(p[0] * 3, p[2] * 3, s) * 0.5 : 0.1)
    );
  if (q.hood === false) {
    g.at(1.38, 0.58, 0, g => {
      bb(g, 0.62, 0.26, 0.42, '#3a332c', { b: 0.04 });
      g.at(0.08, 0.26, 0.0, g => g.cyl(0.17, 0.17, 0.09, '#4c5a5e', { seg: 9 }));
      g.at(-0.42, 0, 0.5, g => bb(g, 0.24, 0.26, 0.2, '#1f1f20'));
      pipe(
        g,
        [
          [0.1, 0.3, -0.1],
          [0.35, 0.3, -0.3],
          [0.5, 0.05, -0.3]
        ],
        0.03,
        '#171513',
        { seg: 4 }
      );
    });
    top(0.78, 0.92, 0.93, 0.92, 1, 0);
  } else top(0.78, 2.0, 0.925, 0.8, 5);
  top(-2.02, -1.28, 0.895, 0.925, 3);
  const RO = (u: number, v: number): V3 => {
    const z = lp(-1, 1, u),
      x = lp(-0.93, 0.3, v);
    return [
      x - (v > 0.9 ? 0.02 : 0) + z * z * (v > 0.5 ? -0.03 : 0.03),
      1.375 + 0.05 * (1 - z ** 4) + 0.015 * Math.sin(v * PI) - (B ? 0.1 * Math.sin(v * PI) * (1 - z * z) * nz(v * 3 + s, u * 3) * 1.6 : 0),
      z * 0.585
    ];
  };
  patch(g, 6, 5, RO, p => mx(P(p), B ? '#8a5a38' : '#cfc8b4', B ? 0.25 : 0.14));
  // sloupky a okna: bod na šikmém boku (x, výška t 0..1)
  const W = (x: number, t: number, sd: number): V3 => [x, 0.915 + 0.47 * t, sd * (0.735 - 0.155 * t)],
    strip = (a: V3, b: V3, c: V3, d: V3, col: Cl, sd: number) => {
      sd > 0 ? q4(g, a, b, c, d, col) : q4(g, b, a, d, c, col);
      sd > 0 ? q4(g, b, a, d, c, dk(col, 0.35)) : q4(g, a, b, c, d, dk(col, 0.35));
    };
  for (const sd of [1, -1]) {
    const c = (x: number) => P([x, 1.1, sd * 0.66]),
      pil = (x0: number, x1: number, X0: number, X1: number) => strip(W(x0, 0, sd), W(x1, 0, sd), W(X1, 1, sd), W(X0, 1, sd), c(x0), sd);
    pil(0.74, 0.82, 0.25, 0.32);
    pil(-0.3, -0.22, -0.3, -0.22);
    pil(-1.34, -1.12, -0.95, -0.84);
    strip(W(-0.95, 0.94, sd), W(0.32, 0.94, sd), W(0.3, 1.04, sd), W(-0.93, 1.04, sd), c(0), sd);
    strip(W(-1.32, -0.03, sd), W(0.82, -0.03, sd), W(0.8, 0.05, sd), W(-1.3, 0.05, sd), c(0), sd);
    for (const [a, b, A, D] of [
      [-0.22, 0.74, -0.22, 0.25],
      [-1.12, -0.3, -0.84, -0.3]
    ]) {
      const Z = (p: V3): V3 => [p[0], p[1], p[2] - sd * 0.012];
      if (r() < q.glass) {
        const G = [Z(W(a, 0.04, sd)), Z(W(b, 0.04, sd)), Z(W(D, 0.95, sd)), Z(W(A, 0.95, sd))];
        sd > 0
          ? q4(g, G[0], G[1], G[2], G[3], '#2b3534', '#39474a', '#8b9a9a', '#566668')
          : q4(g, G[1], G[0], G[3], G[2], '#39474a', '#2b3534', '#566668', '#8b9a9a');
      } else if (!B)
        for (let i = 0; i < 3; i++) {
          const x = r.f(a, b - 0.1),
            k = r.f(0.08, 0.3);
          const T = [Z(W(x, 0.03, sd)), Z(W(x + r.f(0.08, 0.2), 0.03, sd)), Z(W(x + r.f(0.0, 0.12), k, sd))];
          sd > 0 ? t3(g, T[0], T[1], T[2], '#74868a') : t3(g, T[1], T[0], T[2], '#74868a');
        }
    }
  }
  const ws = (x0: number, x1: number, f: number, ok: boolean) => {
    const A: V3 = [x0, 0.93, f * 0.69],
      D: V3 = [x0, 0.93, -f * 0.69],
      E: V3 = [x1, 1.385, -f * 0.56],
      F: V3 = [x1, 1.385, f * 0.56],
      m = (u: number, v: number): V3 => [0, 1, 2].map(i => lp(lp(A[i], D[i], u), lp(F[i], E[i], u), v)) as V3;
    if (!ok) {
      if (!B)
        for (let i = 0; i < 6; i++) {
          const u = r.f(0.02, 0.85),
            e = r.ch(0.5);
          t3(g, m(u, e ? 0.02 : 0.98), m(u + 0.13, e ? 0.02 : 0.98), m(u + 0.07, e ? r.f(0.12, 0.4) : r.f(0.7, 0.9)), '#7d8f92');
        }
      return;
    }
    patch(g, 5, 3, m, (p, u, v) => mx(mx('#36444a', '#93a2a2', v * 0.8 + u * 0.25 - 0.1), '#aeb6b0', nz2(p[2] * 5 + s, p[1] * 7) * 0.5), {
      flat: true
    });
    const h = m(r.f(0.3, 0.7), r.f(0.35, 0.65)),
      nn = nrm(crs(sub(D, A), sub(F, A)));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + r(),
        b = m(0.5 + Math.cos(a) * 0.42, 0.5 + Math.sin(a) * 0.42);
      ln(g, add(h, nn, 0.006), add(b, nn, 0.006), 0.01, nn, '#c3ccca');
    }
  };
  ws(0.8, 0.3, 1, !B && r() < 0.75);
  ws(-1.31, -0.93, -1, !B && r() < 0.6);
  // čelo a záď
  const face = (x: number, f: number) => {
    patch(
      g,
      6,
      3,
      (u, v) => {
        const z = lp(0.74, -0.74, u) * f,
          y = lp(0.3, yt(x), v);
        return [x + f * 0.02 * Math.sin(v * PI), y, z];
      },
      P
    );
  };
  face(2.0, 1);
  face(-2.02, -1);
  g.at(
    2.03,
    0,
    0,
    g => {
      g.at(0, 0.5, 0, g => {
        q4(g, [-0.72, 0, 0], [0.72, 0, 0], [0.72, 0.23, 0], [-0.72, 0.23, 0], '#12100f');
        for (let i = 0; i < 4; i++) g.at(0, 0.025 + i * 0.055, 0.006, g => g.box(q.twin ? 0.84 : 1.0, 0.014, 0.01, hx(chr), { ao: 0 }));
        ln(g, [-0.73, 0.235, 0.008], [0.73, 0.235, 0.008], 0.022, [0, 0, 1], chr);
        ln(g, [-0.73, 0, 0.008], [0.73, 0, 0.008], 0.022, [0, 0, 1], chr);
      });
      for (const x of q.twin ? [-0.62, -0.46, 0.46, 0.62] : [-0.6, 0.6])
        g.at(x, 0.615, 0.012, g => {
          const R = q.twin ? 0.072 : 0.098,
            no = B || r.ch(0.3);
          disc(g, R + 0.018, chr, { seg: 12 });
          g.t(0, 0, 0.008);
          disc(g, R, no ? '#0c0a09' : '#8f9a96', { seg: 12, mid: no ? '#1c1613' : '#d5dcd4' });
        });
      if (!B) for (const x of [-0.6, 0.6]) g.at(x, 0.45, 0.02, g => g.box(0.16, 0.035, 0.02, '#b4702c', { ao: 0 }));
      g.at(0, 0.335, 0.045, g => {
        g.push().rz(B ? 0.03 : r.f(-0.05, 0.02));
        bb(g, 1.54, 0.085, 0.07, worn(chr, 0.35, { s }), { b: 0.018 });
        g.pop();
        if (!B) for (const x of [-0.42, 0.42]) g.at(x, -0.02, 0.045, g => bb(g, 0.05, 0.13, 0.03, '#2a2826'));
      });
      if (!B)
        g.at(r.f(-0.05, 0.05), 0.235, 0.08, g => {
          g.rz(r.f(-0.12, 0.12));
          g.box(0.46, 0.1, 0.008, '#c6c2b4', { ao: 0 });
          for (let i = 0; i < 6; i++) {
            const x = -0.17 + i * 0.068 + (i > 0 ? 0.012 : 0);
            ln(g, [x, 0.025, 0.011], [x, 0.077, 0.011], 0.036, [0, 0, 1], '#26231f');
          }
        });
    },
    PI / 2
  );
  g.at(
    -2.045,
    0,
    0,
    g => {
      for (const x of [-0.6, 0.6])
        if (!B) {
          g.at(x, 0.54, 0, g => {
            bb(g, 0.15, 0.22, 0.03, '#7e2a22', { b: 0.01 });
            g.at(0, 0.13, 0.02, g => g.box(0.13, 0.07, 0.012, '#b4702c', { ao: 0 }));
          });
        } else g.at(x, 0.54, 0, g => g.box(0.15, 0.2, 0.015, '#0d0b0a'));
      g.at(0, 0.335, 0.045, g => bb(g, 1.54, 0.085, 0.07, worn(chr, 0.4, { s: s + 3 }), { b: 0.018 }));
      if (!B) g.at(0, 0.56, 0.01, g => g.box(0.46, 0.1, 0.008, '#c6c2b4', { ao: 0 }));
      ln(g, [-0.7, 0.855, 0.004], [0.7, 0.855, 0.004], 0.014, [0, 0, 1], '#1b1714');
    },
    -PI / 2
  );
  // spáry dveří, lišta, kliky, zrcátko
  for (const sd of [1, -1]) {
    const Z = (x: number, y: number): V3 => [x, y, sd * (zw(y) * tp(x) + 0.004)],
      N: V3 = [0, 0, sd],
      L = (a: V2, b: V2, w: number, c: Cl) => ln(g, Z(...a), Z(...b), w, N, c);
    for (const x of [0.7, -0.26]) {
      L([x, 0.27], [x, 0.6], 0.016, '#14100d');
      L([x, 0.6], [x, 0.92], 0.016, '#14100d');
    }
    L([-1.0, 0.66], [-1.12, 0.92], 0.016, '#14100d');
    L([-0.68, 0.3], [0.7, 0.3], 0.014, '#14100d');
    if (!B) {
      L([-1.95, 0.7], [1.96, 0.7], 0.02, dk(chr, 0.85));
      for (const x of [-0.12, -0.98]) g.at(x, 0.765, sd * 0.81, g => g.box(0.11, 0.024, 0.024, hx(chr), { ao: 0 }));
      if (r.ch(0.6)) g.at(0.6, 0.95, sd * 0.82, g => bb(g, 0.05, 0.09, 0.14, chr, { b: 0.012 }));
    }
  }
  // kola
  [
    [xF, 1],
    [xR, 1],
    [xF, -1],
    [xR, -1]
  ].forEach(([x, z], i) => {
    g.push().t(x, 0.29, z * 0.69);
    if (z < 0) g.ry(PI);
    if (B) {
      g.t(0, -0.1, 0);
      g.push().rx(PI / 2);
      g.lathe(
        [
          [0.17, -0.07],
          [0.185, -0.075],
          [0.16, -0.04],
          [0.16, 0.04],
          [0.185, 0.075],
          [0.17, 0.07],
          [0.13, 0.03],
          [0, 0.04]
        ],
        '#5f3a22',
        { seg: 11, ao: 0, j: 0.2 },
        false
      );
      g.pop();
    } else if (i === q.miss) {
      g.push().rx(PI / 2);
      g.lathe(
        [
          [0.0, -0.1],
          [0.12, -0.1],
          [0.12, 0.03],
          [0.05, 0.05],
          [0, 0.05]
        ],
        '#5a3a26',
        { seg: 10, ao: 0, j: 0.1 },
        false
      );
      g.pop();
      g.at(0, -0.29, -0.1, g => {
        for (let k = 0; k < 3; k++) g.at(r.f(-0.02, 0.02), k * 0.068, 0, g => bb(g, 0.25, 0.066, 0.12, '#7a4a38', { b: 0.008 }), k % 2 ? 1.4 : 0.1);
      });
    } else {
      g.rz(r() * 6);
      tyre(g, 0.29, 0.165, worn('#8d8c84', 0.3, { s: i })([0, 0, 0]), { seg: 12 });
    }
    g.pop();
  });
}

export const STREET: Record<string, Draw> = {
  zigulik(g, r, o) {
    const miss = o.broken ? 0 : r.pick([0, 0, 1, 1, 2]),
      sx = miss == 1 ? 1 : -1,
      sz = miss < 2 ? 1 : -1;
    g.push()
      .t(0, -0.03, 0)
      .rz(0.02 * sx)
      .rx(0.035 * sz);
    const hood = r.ch(0.84) ? undefined : false;
    car(g, r, {
      col: r.pick(['#7f939a', '#a08a5e', '#8a3a2c', '#8f8b74', '#5d6b4c', '#a5762f', '#b0ab98']),
      twin: r.ch(0.35),
      miss,
      hood,
      glass: o.broken ? 0.1 : 0.5
    });
    const s = r.f(0, 30);
    g.at(-0.36, 1.41, -0.03, g => snow(g, 1.16, 1.08, 0.12, s, 12)).at(-1.68, 0.905, 0, g => snow(g, 0.62, 1.3, 0.1, s + 3, 11));
    if (hood !== false && r.ch(0.75)) {
      g.push().t(1.3, 0.895, r.f(-0.2, 0.1)).rz(-0.1);
      snow(g, 0.9, 0.95, 0.08, s + 7, 11);
      g.pop();
    }
    g.pop();
  },
  vrak(g, r, o) {
    const s = r.f(0, 30);
    g.at(0, 0.012, 0, g =>
      patch(
        g,
        14,
        2,
        (u, v) => {
          const a = -u * TAU,
            k = (1 - v) * (1 + (nz(Math.cos(a) * 2 + s, Math.sin(a) * 2) - 0.5) * 0.5);
          return [Math.cos(a) * 2.15 * k, v * 0.008, Math.sin(a) * 1.15 * k];
        },
        (p, u, v) => mx('#2b2520', SOOT, v * 2),
        { wrap: true }
      )
    );
    g.push().t(0, -0.1, 0).rz(r.f(-0.02, 0.02)).rx(r.f(-0.03, 0.03));
    car(g, r, { col: r.pick(['#6b4028', '#5a4a40', '#74503a']), burnt: true, hood: r.ch(0.5) ? undefined : false, glass: 0 });
    g.pop();
    debris(g, r, 12, 2, 1.1, 0.12, ['#2a211c', '#5b3520', '#1a1614']);
    if (r.ch(0.6))
      g.at(1.2, 0.03, 1.02, g => {
        g.rx(-PI / 2 + 0.1).rz(r.f(-0.4, 0.4));
        g.t(0, 0, 0.02);
        pn(g, [-0.45, -0.3, 0], [0.45, -0.3, 0], [0.4, 0.32, 0], [-0.45, 0.3, 0], 4, 3, worn('#5a4a40', 0.7, { s }));
      });
  },
  kontejner(g, r, o) {
    const c = r.pick(['#4d5f49', '#5c6668', '#6f6a4e', '#46586a']),
      s = r.f(0, 40),
      P = worn(c, 0.36, { low: 0.5, s }),
      A = [0.72, 0.34, 0.13],
      T = [0.86, 0.43, 1.12],
      n = (a: V3, b: V3, d: V3, e: V3, nu: number) => pn(g, a, b, d, e, nu, 4, p => dk(P(p), lp(0.6, 1.05, p[1]))),
      R = r.f(0.25, 0.5);
    n([-A[0], A[2], A[1]], [A[0], A[2], A[1]], [T[0], T[2], T[1]], [-T[0], T[2], T[1]], 9);
    n([A[0], A[2], -A[1]], [-A[0], A[2], -A[1]], [-T[0], T[2], -T[1]], [T[0], T[2], -T[1]], 6);
    n([A[0], A[2], A[1]], [A[0], A[2], -A[1]], [T[0], T[2], -T[1]], [T[0], T[2], T[1]], 5);
    n([-A[0], A[2], -A[1]], [-A[0], A[2], A[1]], [-T[0], T[2], T[1]], [-T[0], T[2], -T[1]], 5);
    for (const z of [T[1], -T[1]]) g.at(0, T[2] - 0.05, z, g => bb(g, T[0] * 2 + 0.08, 0.07, 0.07, P));
    for (const x of [T[0], -T[0]])
      g.at(x, T[2] - 0.05, 0, g => bb(g, 0.07, 0.07, T[1] * 2, P)).at(x * 0.97, 0.72, 0, g => {
        g.rz((-Math.sign(x) * PI) / 2);
        g.cyl(0.035, 0.045, 0.13, hx(dk(c, 0.7)), { seg: 7 });
      });
    for (const x of [-0.42, 0.05, 0.5])
      q4(
        g,
        [x - 0.03, 0.14, 0.36],
        [x + 0.03, 0.14, 0.36],
        [x + 0.035, 1.06, 0.445],
        [x - 0.035, 1.06, 0.445],
        dk(c, 0.5),
        dk(c, 0.5),
        dk(c, 1.1),
        dk(c, 1.1)
      );
    q4(g, [T[0], 0.74, T[1]], [T[0], 0.74, -T[1]], [-T[0], 0.74, -T[1]], [-T[0], 0.74, T[1]], '#191512');
    for (const [a, b] of [
      [
        [-T[0], -T[1]],
        [T[0], -T[1]]
      ],
      [
        [T[0], -T[1]],
        [T[0], T[1]]
      ],
      [
        [T[0], T[1]],
        [-T[0], T[1]]
      ],
      [
        [-T[0], T[1]],
        [-T[0], -T[1]]
      ]
    ])
      q4(g, [a[0], 0.74, a[1]], [b[0], 0.74, b[1]], [b[0], T[2], b[1]], [a[0], T[2], a[1]], '#1c1714', '#1c1714', '#4a3a2c', '#4a3a2c');
    // smetí
    for (let i = 0; i < 4; i++)
      g.at(-0.6 + i * 0.34, 0.8, r.f(-0.15, 0.15), g =>
        blob(g, 0.24, 0.2, 0.22, p => dk(i % 2 ? '#26282b' : '#5a5648', 0.7 + p[1] * 1.6), { seg: 7, n: 4, amp: 0.35, s: s + i })
      );
    g.push().t(0.45, 0.92, 0.1).ry(0.5).rz(0.35);
    bb(g, 0.42, 0.3, 0.32, '#8f6c42', { b: 0.008 });
    g.pop();
    g.push().t(-0.35, 0.95, 0.05).rz(1.1).ry(0.3);
    g.t(0, -0.4, 0).cyl(0.09, 0.09, 0.85, '#6e2a24', { seg: 8, ao: 0 });
    disc(
      g
        .push()
        .t(0, 0.851, 0)
        .rx(-PI / 2),
      0.09,
      '#a8895c',
      { seg: 8, mid: '#3a1512' }
    );
    g.pop();
    g.pop();
    // víka
    g.push()
      .t(-0.44, T[2] + 0.02, -T[1])
      .rx(-1.75 + R * 0.3);
    g.t(0, 0, 0.43);
    bb(g, 0.84, 0.035, 0.86, P, { b: 0.01, bottom: true });
    g.pop();
    g.push()
      .t(0.44, T[2] + 0.04, -T[1])
      .rx(o.broken ? -1.4 : -R);
    g.t(0, 0, 0.43);
    bb(g, 0.84, 0.035, 0.86, P, { b: 0.01 });
    g.pop();
    for (const x of [-0.6, 0.6])
      for (const z of [-0.26, 0.26])
        g.at(x, 0.075, z, g => {
          g.rx(PI / 2).t(0, -0.025, 0);
          g.cyl(0.075, 0.075, 0.05, '#2a2724', { seg: 7 });
        });
    g.at(-0.1, 0.5, 0.405, g => {
      g.rx(0.09);
      txt(g, String(r.int(1, 9)), 0.3, '#b9b5a4', { t: 0.05 });
    });
    debris(g, r, 5, 0.95, 0.5, 0.09, ['#8f8a7a', '#6d4a34', '#4c5a5e']);
  },
  lavicka(g, r, o) {
    const L: V2[] = [
        [-0.3, 0],
        [0.28, 0],
        [0.24, 0.1],
        [0.1, 0.16],
        [0.14, 0.4],
        [-0.12, 0.37],
        [-0.27, 0.82],
        [-0.35, 0.8],
        [-0.22, 0.36],
        [-0.12, 0.16],
        [-0.28, 0.1]
      ],
      cs = r.pick([
        ['#6f8a5a', '#6f8a5a', '#7c8f5e'],
        ['#8f4038', '#b59a55', '#4f6f86'],
        ['#5d7f92', '#6a8796', '#5d7f92']
      ]);
    for (const x of [-0.62, 0.62])
      (g
        .push()
        .t(x + 0.05, 0, 0)
        .ry(-PI / 2),
        ext(
          g,
          L.map(([a, b]) => [-a * -1, b] as V2),
          0.1,
          p => dk(CONC, 0.6 + p[1] * 0.55),
          dk(CONC, 0.8)
        ),
        g.pop());
    const lost = o.broken ? 2 : r.int(0, 9);
    for (let i = 0; i < 4; i++)
      if (i != lost)
        g.at(r.f(-0.02, 0.02), 0.4 + i * 0.004, 0.2 - i * 0.1, g => plank(g, r, 1.82, 0.04, 0.082, dk(worn(cs[i % 3], 0.12)([i, 3, 1]), 1), 0.015));
    for (let i = 0; i < 3; i++) {
      if (lost == 4 + i) {
        g.push().t(0.3, 0.02, 0.42).ry(0.5);
        plank(g, r, 1.6, 0.035, 0.085, cs[i], 0.01);
        g.pop();
        continue;
      }
      g.push()
        .t(r.f(-0.02, 0.02), 0.52 + i * 0.115, -0.165 - i * 0.043)
        .rx(-0.36);
      plank(g, r, 1.82, 0.085, 0.035, cs[(i + 1) % 3], 0.02);
      g.pop();
    }
    if (r.ch(0.5))
      g.at(-0.5, 0.445, 0.08, g => {
        g.ry(0.4);
        g.box(0.32, 0.012, 0.24, '#b3ad98', { ao: 0 });
        g.t(0.02, 0.012, 0.01).ry(0.1).box(0.3, 0.006, 0.22, '#c4bfab', { ao: 0 });
      });
    else
      g.at(0.55, 0.44, 0.05, g => {
        g.lathe(
          [
            [0.032, 0],
            [0.034, 0.12],
            [0.013, 0.17],
            [0.013, 0.22]
          ],
          '#3f5a3c',
          { seg: 7 }
        );
      });
  },
  lampa_ulice(g, r, o) {
    const s = r.f(0, 40);
    g.push().rz(r.f(-0.018, 0.018)).rx(r.f(-0.01, 0.02));
    g.lathe(
      [
        [0.17, 0],
        [0.165, 0.5],
        [0.125, 0.62],
        [0.115, 3],
        [0.085, 6.5],
        [0.06, 6.55]
      ],
      hx(CONC),
      { seg: 8, ao: 0.15 }
    );
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        y = r.f(0.6, 6);
      g.push()
        .ry(a)
        .t(0, y, 0.118 - y * 0.0045);
      ln(g, [0, 0, 0], [r.f(-0.02, 0.02), r.f(0.2, 0.6), 0], 0.025, [0, 0, 1], dk(CONC, 0.5));
      g.pop();
    }
    g.at(0, 0.16, 0.17, g => g.box(0.13, 0.26, 0.012, hx(STEEL), { ao: 0.3 }));
    g.push().ry(r.f(-0.6, 0.9)).t(0, 1.45, 0.128);
    g.box(0.17, 0.24, 0.004, '#c9c4b0', { ao: 0 });
    ln(g, [-0.06, 0.2, 0.006], [0.06, 0.2, 0.006], 0.03, [0, 0, 1], '#5a3030');
    for (let i = 0; i < 5; i++) if (r.ch(0.7)) ln(g, [-0.066 + i * 0.033, 0, 0.006], [-0.066 + i * 0.033, -0.07, 0.012], 0.024, [0, 0, 1], '#bdb8a4');
    g.pop();
    const st = worn('#76766e', 0.3, { s }),
      bad = o.broken;
    g.push();
    if (bad) g.t(0, 6.4, 0).rx(0.95).t(0, -6.4, 0);
    pipe(
      g,
      crv(
        [
          [0, 6.2, 0],
          [0, 6.75, 0.06],
          [0, 7.02, 0.5],
          [0, 7.08, 1.05]
        ],
        7
      ),
      0.034,
      st,
      { seg: 6 }
    );
    g.push().t(0, 7.03, 1.0).rx(-0.06);
    patch(
      g,
      8,
      4,
      (u, v) => {
        const a = -u * TAU,
          k = [0.42, 0.92, 1, 0.8, 0][Math.round(v * 4)];
        return [Math.cos(a) * 0.115 * k, 0.02 + Math.max(0, Math.sin(a)) * 0.085 * k + (Math.sin(a) < 0 ? -0.012 * k : 0), v * 0.66 - 0.06];
      },
      st,
      { wrap: true }
    );
    g.push()
      .t(0, -0.012, 0.3)
      .rx(PI / 2);
    disc(g, 0.1, o.on ? '#ffc070' : '#8f958c', { seg: 10, ry: 0.23, e: o.on ? 0.62 : 0, mid: o.on ? '#ffe0a8' : '#b5bab0' });
    g.t(0, 0, 0.03).s(1, 1, 0.4);
    if (o.on) (blob(g, 0.09, 0.21, 0.1, '#ffc878', { seg: 8, n: 4, j: 0 }), g.r());
    g.pop();
    g.pop();
    g.pop();
    g.pop();
    g.at(0, 0, 0, g => mound(g, 0.3, 0.28, 0.09, EARTH, { s, seg: 10 }));
  },
  klepac(g, r) {
    const P = worn(r.pick(['#5d7f86', '#7d5a3a', '#6d7a52']), 0.42, { s: r.f(0, 30) }),
      t = (a: V3, b: V3, q = 0.032) =>
        pipe(
          g,
          [
            a,
            [lp(a[0], b[0], 0.33), lp(a[1], b[1], 0.33), lp(a[2], b[2], 0.33)],
            [lp(a[0], b[0], 0.67), lp(a[1], b[1], 0.67), lp(a[2], b[2], 0.67)],
            b
          ],
          q,
          P,
          { seg: 7, cap: true }
        );
    for (const x of [-0.86, 0.86]) {
      t([x, 0, 0.0], [x, 1.86, 0]);
      t([x, 1.32, 0], [x, 1.32, 0.4], 0.026);
      t([x, 0, 0.4], [x, 1.32, 0.4], 0.028);
    }
    t([-0.92, 1.86, 0], [0.92, 1.86, 0]);
    t([-0.92, 1.32, 0.4], [0.92, 1.32, 0.4], 0.028);
    if (r.ch(0.65)) {
      const R = rug(13, 22, r.int(0, 9)),
        x0 = r.f(-0.35, 0.05),
        s = r.f(0, 20),
        D = (v: number): [number, number] => {
          const L = 1.55,
            l = v * L;
          if (l < 1.02) return [1.89 - 1.02 + l, 0.045 + 0.02 * Math.sin(l * 5)];
          const q = l - 1.02;
          return q < 0.1 ? [1.895 + 0.015 * Math.sin((q / 0.1) * PI), 0.045 - q * 0.9] : [1.89 - (q - 0.1), -0.045 - 0.02 * Math.sin(q * 6)];
        };
      tiles(
        g,
        13,
        22,
        (u, v) => {
          const [y, z] = D(v);
          return [
            x0 + (u - 0.5) * 0.92 + (nz(v * 4 + s, 1) - 0.5) * 0.04,
            y + (y < 1.8 ? (nz(u * 4 + s, v > 0.7 ? 9 : 0) - 0.5) * 0.1 * (1.89 - y) : 0),
            z + Math.sin(u * 9 + s) * 0.022 * (1.92 - y)
          ];
        },
        R,
        { both: true, j: 0.1 }
      );
    }
    for (const x of [-0.86, 0.86]) for (const z of [0, 0.4]) g.at(x, 0, z, g => mound(g, 0.13, 0.13, 0.05, EARTH, { s: x + z, seg: 7, n: 2 }));
  },
  briza: (g, r) => tree(g, r, 'briza'),
  topol: (g, r) => tree(g, r, 'topol'),
  ker(g, r) {
    const n = r.int(11, 14),
      red = r.ch(0.4),
      dry = !red && r.ch(0.5),
      c = r.pick(['#5a4434', '#66503a', '#4f4034']);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r.f(-0.3, 0.3),
        H = r.f(0.7, 1.28),
        o = r.f(0.2, 0.52),
        b: V3 = [Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06],
        sw = r.f(-0.14, 0.14),
        P = crv(
          [
            b,
            [Math.cos(a) * o * 0.3, H * 0.45, Math.sin(a) * o * 0.3],
            [Math.cos(a) * o * 0.8 - Math.sin(a) * sw, H * 0.85, Math.sin(a) * o * 0.8 + Math.cos(a) * sw],
            [Math.cos(a) * o * 1.15, H, Math.sin(a) * o * 1.15]
          ],
          4
        );
      pipe(g, P, [0.019, 0.015, 0.012, 0.008, 0], p => mx(dk(c, 0.55), dk(c, 1.35), p[1]), { seg: 3 });
      for (let k = 0; k < 7; k++) {
        const u = 1 + k * 0.36,
          j = Math.min(3, Math.floor(u)),
          f = u - j,
          p = [0, 1, 2].map(q => lp(P[j][q], P[j + 1][q], f)) as V3,
          d = a + r.f(-1.6, 1.6),
          l = r.f(0.16, 0.4),
          e: V3 = [p[0] + Math.cos(d) * l * 0.6, p[1] + l * r.f(0.45, 1), p[2] + Math.sin(d) * l * 0.6];
        wisp(g, p, e, 0.017, k % 2 == 0, dk(c, 1.2));
        if (red && r.ch(0.55)) g.at(e[0], e[1] - 0.02, e[2], g => blob(g, 0.028, 0.028, 0.028, '#a83226', { seg: 4, n: 2 }));
        if (dry && r.ch(0.4)) {
          const q = r.f(0.03, 0.05),
            h = r() * TAU,
            A: V3 = [Math.cos(h) * q, -q, Math.sin(h) * q],
            D = r.pick(['#8a6434', '#75512a']);
          t3(g, e, add(e, A), add(e, [-A[2], -q * 1.4, A[0]]), D);
          t3(g, e, add(e, [-A[2], -q * 1.4, A[0]]), add(e, A), dk(D, 0.7));
        }
      }
    }
    mound(g, 0.26, 0.26, 0.09, EARTH, { seg: 9, n: 3, s: r() * 9 });
  },
  plot(g, r, o) {
    const s = r.f(0, 40),
      P = (p: V3) => {
        const b = worn('#8f8b7e', 0.05, { s, dirt: 0.5 })(p);
        return dk(mx(b, '#3d3a2e', 0.55 * Math.max(0, 1 - p[1] / 0.7) + 0.35 * sst(0.55, 0.8, nz2(p[0] * 1.3 + s, p[1] * 0.5))), 1);
      },
      W = 2.96,
      y0 = 0.16,
      H = 2.02,
      nx = 5,
      ny = 4,
      dx = (W - 0.2) / nx,
      dy = (H - 0.24) / ny,
      bad = o.broken || r.ch(0.16),
      z = 0.06;
    g.push().rx(r.f(-0.035, 0.035));
    const hole = (x: number, y: number) => bad && y > 1.45 - Math.abs(x - 0.45) * 1.2 && Math.abs(x - 0.45) < 0.75;
    for (const f of [1, -1]) {
      g.push();
      if (f < 0) g.ry(PI);
      const X = (x: number) => x * f;
      for (let k = 0; k <= ny * 2; k++)
        for (let i = 0; i <= nx; i++) {
          const cx = -W / 2 + 0.1 + (i + (k % 2 ? 0.5 : 0)) * dx,
            cy = y0 + 0.12 + (k * dy) / 2;
          if (k % 2 && i == nx) continue;
          const L = Math.max(-W / 2 + 0.1, cx - dx / 2),
            R = Math.min(W / 2 - 0.1, cx + dx / 2),
            D = Math.max(y0 + 0.12, cy - dy / 2),
            U = Math.min(y0 + H - 0.12, cy + dy / 2);
          if (hole(X(cx), cy)) continue;
          const A: V3 = [Math.max(L, Math.min(R, cx)), cy, z + 0.042],
            l: V3 = [L, cy, z],
            d: V3 = [cx, D, z],
            e: V3 = [R, cy, z],
            u: V3 = [cx, U, z],
            V = (p: V3): V3 => [X(p[0]), p[1], p[2]],
            T = (a: V3, b: V3, q: number) => {
              if (Math.abs((a[0] - A[0]) * (b[1] - A[1]) - (a[1] - A[1]) * (b[0] - A[0])) > 1e-4)
                t3(g, a, b, A, dk(P(V(a)), q), dk(P(V(b)), q), dk(P(V(A)), q * 1.12));
            };
          if (cx > -W / 2 + 0.11) {
            T(d, [R, cy, z], 0.8);
            if (cx - dx / 2 > -W / 2 + 0.05) T([L, cy, z], d, 0.92);
          } else T(d, e, 0.8);
          if (R > cx + 0.01) T(e, u, 1.0);
          if (L < cx - 0.01) T(u, l, 1.1);
        }
      g.pop();
    }
    const seg = bad
      ? [
          [-W / 2, -0.3],
          [1.2, W / 2]
        ]
      : [[-W / 2, W / 2]];
    for (const [a, b] of seg) g.at((a + b) / 2, y0 + H - 0.12, 0, g => bb(g, b - a, 0.13, 0.19, P, { b: 0.02 }));
    g.at(0, y0, 0, g => bb(g, W, 0.13, 0.19, P, { b: 0.02 }));
    for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) g.at(x, y0, 0, g => bb(g, 0.11, H, 0.19, P, { b: 0.02 }));
    if (bad)
      for (let i = 0; i < 6; i++) {
        const x = -0.2 + i * 0.26,
          y = 1.5 + Math.abs(x - 0.45) * 0.9 - 0.1;
        pipe(
          g,
          [
            [x, y, 0],
            [x + r.f(-0.05, 0.05), y + 0.22, r.f(-0.05, 0.1)],
            [x + r.f(-0.15, 0.15), y + r.f(0.3, 0.5), r.f(-0.1, 0.25)]
          ],
          0.009,
          '#6b3a20',
          { seg: 3 }
        );
      }
    g.pop();
    for (const x of [-1.42, 1.42])
      g.at(x, 0, 0, g => {
        const f: V3[] = [
          [-0.17, 0, 0.3],
          [0.17, 0, 0.3],
          [0.12, 0.27, 0.17],
          [-0.12, 0.27, 0.17]
        ];
        for (let i = 0; i < 2; i++) {
          q4(g, f[0], f[1], f[2], f[3], dk(CONC, 0.55), dk(CONC, 0.55), dk(CONC, 0.9));
          q4(g, [0.17, 0, 0.3], [0.17, 0, -0.3], [0.12, 0.27, -0.17], [0.12, 0.27, 0.17], dk(CONC, 0.5), dk(CONC, 0.5), dk(CONC, 0.8));
          g.ry(PI);
        }
        q4(g, [-0.12, 0.27, 0.17], [0.12, 0.27, 0.17], [0.12, 0.27, -0.17], [-0.12, 0.27, -0.17], CONC);
      });
    const w = r.pick(['КИНО', '', '', 'МИР', '']);
    if (w && !bad) g.at(r.f(-0.4, 0.4), 0.85, 0.125, g => txt(g, w, 0.5, r.pick(['#2b2a28', '#7a2a24', '#c9c5b6']), { t: 0.06 }));
  },
  pneu(g, r) {
    const n = r.int(2, 3);
    for (let i = 0; i < n; i++)
      g.at(-0.1 + r.f(-0.04, 0.04), 0.1 + i * 0.185, -0.08 + r.f(-0.04, 0.04), g => {
        g.rx(-PI / 2).rz(r() * 3);
        tyre(g, 0.33 - i * 0.012, 0.19, null, { seg: 18, col: r.pick(['#2b2a28', '#33302c', '#272524']) });
      });
    g.push().t(0.26, 0.31, 0.2).ry(0.75).rx(-0.32);
    tyre(g, 0.32, 0.18, r.ch(0.4) ? '#7a4a2e' : null, { seg: 18, col: '#2e2c29' });
    g.pop();
  },
  barel(g, r, o) {
    // za horkého dne nehoří: uvnitř je jen popel a saze
    const hori = o.on !== false,
      s = r.f(0, 40),
      c = r.pick(['#4a5f70', '#7a3f30', '#5c6446']),
      P = worn(c, 0.5, { s, low: 0.5 });
    patch(
      g,
      14,
      9,
      (u, v) => {
        const a = -u * TAU,
          y = v * 0.88,
          q = Math.abs(y - 0.3) < 0.03 || Math.abs(y - 0.59) < 0.03 || v > 0.97 || v < 0.03 ? 0.305 : 0.288;
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      },
      p => mx(P(p), SOOT, sst(0.55, 0.9, p[1]) * 0.8),
      { wrap: true }
    );
    patch(
      g,
      14,
      2,
      (u, v) => {
        const a = -u * TAU;
        return [Math.cos(a) * 0.27, 0.88 - v * 0.3, Math.sin(a) * 0.27];
      },
      (_, u, v) => (hori ? dk(mx('#2a1a12', '#ff7a24', v), 0.4) : mx('#2c2622', '#171412', v)),
      { wrap: true, flip: true, e: (u, v) => (hori ? v * 1.3 : 0) }
    );
    g.at(0, 0.66, 0, g => {
      g.rx(-PI / 2);
      disc(g, 0.27, hori ? dk('#c4481a', 0.3) : '#3a3531', { seg: 10, e: hori ? 1.8 : 0, mid: hori ? dk('#ff9a30', 0.3) : '#625c55' });
    });
    for (let i = 0; i < 6; i++) {
      const a = r() * TAU,
        y = r.f(0.12, 0.6);
      g.push().ry(a).t(0, y, 0.3);
      disc(g, r.f(0.02, 0.035), hori ? dk('#ff7a24', 0.4) : '#14110f', { seg: 5, e: hori ? 1.3 : 0, ry: r.f(0.03, 0.06) });
      g.pop();
    }
    for (let i = 0; i < 4; i++) {
      const a = r() * TAU;
      pipe(
        g,
        [
          [-Math.cos(a) * 0.1, 0.6, -Math.sin(a) * 0.1],
          [Math.cos(a) * 0.3, 1.02 + r() * 0.1, Math.sin(a) * 0.3]
        ],
        0.028,
        p => mx('#5a4028', SOOT, 1.4 - p[1]),
        { seg: 5, cap: true }
      );
    }
    debris(g, r, 5, 0.45, 0.42, 0.08, ['#2a231e', '#5a4632']);
    if (hori) g.at(0, 0.74, 0, g => fire(g, r, 0.27, 0.68, 11));
  },
  ohniste(g, r, o) {
    const hori = o.on !== false;
    g.at(0, 0.006, 0, g => mound(g, 0.44, 0.44, 0.05, (p, u, v) => mx('#4a4038', '#1b1715', v), { seg: 11, s: r() * 9 }));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + r.f(-0.08, 0.08);
      g.push().t(Math.cos(a) * 0.37, 0, Math.sin(a) * 0.37);
      stone(g, r, r.f(0.15, 0.23), r.f(0.1, 0.17), r.f(0.14, 0.19), r.pick(['#7a756a', '#686259', '#8a5a44', '#5c574f']));
      g.pop();
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      pipe(
        g,
        [
          [Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3],
          [Math.cos(a) * 0.02, 0.2, Math.sin(a) * 0.02]
        ],
        0.034,
        p => mx(SOOT, '#6a4a30', Math.hypot(p[0], p[2]) * 3.4 - 0.15),
        { seg: 6, cap: true }
      );
    }
    g.at(0, 0.05, 0, g => {
      g.push().rx(-PI / 2);
      disc(g, 0.22, hori ? dk('#b43c14', 0.3) : '#3a3531', { seg: 9, e: hori ? 1.7 : 0, mid: hori ? dk('#ff9a30', 0.3) : '#625c55' });
      g.pop();
      g.t(0, 0.03, 0);
      if (hori) fire(g, r, 0.2, 0.62, 11);
    });
  },
  popelnice(g, r, o) {
    const s = r.f(0, 40),
      P = worn('#868883', 0.24, { low: 0.35, s }),
      L: V2[] = [
        [0.2, 0],
        [0.215, 0.03],
        [0.2, 0.05],
        [0.205, 0.3],
        [0.222, 0.32],
        [0.21, 0.34],
        [0.216, 0.6],
        [0.236, 0.62],
        [0.226, 0.66],
        [0.228, 0.72]
      ];
    const bin = () => {
      patch(
        g,
        14,
        L.length - 1,
        (u, v) => {
          const [q, y] = L[Math.round(v * (L.length - 1))],
            a = -u * TAU,
            k = q * (Math.round(u * 14) % 2 ? 0.968 : 1);
          return [Math.cos(a) * k, y, Math.sin(a) * k];
        },
        p => dk(P(p), 0.72 + p[1] * 0.45),
        { wrap: true }
      );
      for (const a of [0, PI])
        (g.push().ry(a).t(0.215, 0.5, 0),
          pipe(
            g,
            [
              [0, 0, -0.07],
              [0.05, 0, -0.06],
              [0.05, 0, 0.06],
              [0, 0, 0.07]
            ],
            0.01,
            '#5e605c',
            { seg: 4 }
          ),
          g.pop());
    };
    g.push().t(-0.12, 0, -0.1);
    bin();
    g.push()
      .t(o.broken ? 0.16 : 0.03, 0.72, 0)
      .rz(o.broken ? -0.7 : r.f(-0.16, 0.02));
    g.lathe(
      [
        [0.215, -0.03],
        [0.243, -0.03],
        [0.243, 0.02],
        [0.2, 0.06],
        [0.08, 0.09],
        [0, 0.095]
      ],
      hx('#8b8d88'),
      { seg: 14, ao: 0.1 },
      false
    );
    pipe(
      g,
      [
        [-0.06, 0.085, 0],
        [-0.05, 0.125, 0],
        [0.05, 0.125, 0],
        [0.06, 0.085, 0]
      ],
      0.009,
      '#55574f',
      { seg: 4 }
    );
    g.pop();
    g.pop();
    g.push()
      .t(0.24, 0, 0.2)
      .ry(r() * 6);
    bag(g, r, 0.2, 0.3, r.pick(['#33373b', '#3b4440', '#5b5546']));
    g.pop();
    debris(g, r, 4, 0.42, 0.42, 0.07, ['#8f8a7a', '#6d4a34', '#4c5a5e']);
  },
  autobus(g, r, o) {
    const L = 4.8,
      D = 1.25,
      rc = 0.42,
      s = r.f(0, 40),
      ra = 0.55,
      // opravený vůz linky 13: celá skla, čerstvý nátěr, všechna sedadla na místě
      nov = !!(o as any).novy,
      stary = r.pick([
        ['#8f3a2e', '#b9ad8a'],
        ['#a86a2c', '#bdb294'],
        ['#3d6076', '#b5af9a']
      ]),
      [c1, c2] = nov ? ['#9c3626', '#d8caa0'] : stary,
      wr = worn(c1, nov ? 0.1 : 0.3, { low: nov ? 0.7 : 1.05, s }),
      wc = worn(c2, nov ? 0.07 : 0.22, { low: nov ? 0.6 : 1.1, s: s + 5 }),
      sh = (p: V3) => lp(0.62, 1.06, sst(0.4, 1.3, p[1])),
      P1 = (p: V3) => dk(wr(p), sh(p)),
      P2 = (p: V3) => dk(wc(p), sh(p)),
      dark = '#14110f',
      br = nov ? 1 : o.broken ? 0.08 : 0.34;
    if (nov) g.push();
    else g.push().rx(0.028).rz(r.f(-0.008, 0.012));
    const X: number[] = [-4.38, -3.9, -3.4];
    const ar = (c: number) => {
      for (let i = 0; i <= 8; i++) X.push(c - ra * Math.cos((i / 8) * PI));
    };
    ar(-2.5);
    X.push(-1.6, -1.15, -0.7, 0, 0.7, 1.15, 1.6);
    ar(2.5);
    X.push(3.3, 3.75, 4.2, 4.38);
    const n = X.length - 1,
      yb = (x: number) => {
        for (const c of [-2.5, 2.5]) {
          const d = Math.abs(x - c);
          if (d < ra + 1e-6) return 0.44 + Math.sqrt(Math.max(0, ra * ra - d * d));
        }
        return 0.4;
      },
      door = (x: number) => Math.abs(x) < 0.7 || (x > 3.3 && x < 4.2);
    for (const sd of [1, -1]) {
      const F = (y0: (x: number) => number, y1: number, nv: number, c: CF) =>
        patch(
          g,
          n,
          nv,
          (u, v) => {
            const x = X[Math.round((sd > 0 ? u : 1 - u) * n)];
            return [x, lp(y0(x), y1, v), sd * D];
          },
          c,
          { hole: i => sd > 0 && door((X[i] + X[i + 1]) / 2) }
        );
      F(yb, 1, 3, P1);
      F(() => 1, 1.42, 2, P2);
    }
    // čela: půdorys se zaoblenými rohy, jede od +Z k −Z
    const pl = (i: number): V2 => {
        if (i <= 4) {
          const a = ((i / 4) * PI) / 2;
          return [L - rc + rc * Math.sin(a), D - rc + rc * Math.cos(a)];
        }
        if (i >= 8) {
          const a = (((12 - i) / 4) * PI) / 2;
          return [L - rc + rc * Math.sin(a), -(D - rc) - rc * Math.cos(a)];
        }
        return [L, lp(D - rc, -(D - rc), (i - 4) / 4)];
      },
      band = (i0: number, i1: number, nu: number, y0: number, y1: number, nv: number, c: CF, e = 0, o2: PO = {}) =>
        patch(
          g,
          nu,
          nv,
          (u, v) => {
            const [x, z] = pl(lp(i0, i1, u));
            return [x + e, lp(y0, y1, v), z];
          },
          c,
          o2
        );
    for (const f of [0, 1]) {
      g.push().ry(f * PI);
      band(0, 12, 12, 0.4, 1, 3, P1);
      band(0, 12, 12, 1, 1.36, 1, P2);
      band(0, 12, 12, 2.24, 2.34, 1, P2);
      for (const [a, b] of [
        [0, 1.1],
        [5.85, 6.15],
        [10.9, 12]
      ])
        (band(a, b, 2, 1.36, 2.24, 2, P2), band(a, b, 2, 1.36, 2.24, 1, '#2c2620', -0.03, { flip: true }));
      for (const [a, b] of [
        [1.1, 5.85],
        [6.15, 10.9]
      ])
        if (nov || r() < (f ? 0.4 : 0.7)) {
          band(
            a,
            b,
            6,
            1.36,
            2.24,
            3,
            (p, u, v) => mx(mx('#2f3b3d', '#8d9c9b', v * 0.75 + u * 0.3 - 0.1), '#aab2ac', sst(0.5, 0.8, nz2(p[2] * 3 + s, p[1] * 4 + f)) * 0.6),
            -0.02
          );
          if (!f && !nov) {
            const y = r.f(1.6, 2),
              z = lp(a, b, r.f(0.3, 0.7));
            for (let k = 0; k < 7; k++) {
              const a1 = (k / 7) * TAU + r(),
                q = Math.max(a, Math.min(b, z + Math.cos(a1) * 1.9)),
                [x0, z0] = pl(z),
                [x1, z1] = pl(q);
              ln(g, [x0 - 0.008, y, z0], [x1 - 0.008, Math.max(1.37, Math.min(2.23, y + Math.sin(a1) * 0.45)), z1], 0.014, [1, 0, 0], '#c5cdca');
            }
          }
        } else
          for (let k = 0; k < 5; k++) {
            const i = r.f(a, b - 0.5),
              [x0, z0] = pl(i),
              [x1, z1] = pl(i + 0.5),
              up = r.ch(0.4);
            t3(
              g,
              ...((up
                ? [
                    [x0 - 0.02, 2.24, z0],
                    [(x0 + x1) / 2 - 0.02, r.f(1.95, 2.15), (z0 + z1) / 2],
                    [x1 - 0.02, 2.24, z1]
                  ]
                : [
                    [x0 - 0.02, 1.36, z0],
                    [x1 - 0.02, 1.36, z1],
                    [(x0 + x1) / 2 - 0.02, r.f(1.45, 1.7), (z0 + z1) / 2]
                  ]) as [V3, V3, V3]),
              '#7f9092'
            );
          }
      g.at(
        L,
        0,
        0,
        g => {
          ln(g, [-0.86, 1.0, 0.006], [0.86, 1.0, 0.006], 0.035, [0, 0, 1], '#a7a498');
          g.at(0, 0.4, 0.05, g => bb(g, 2.02, 0.15, 0.1, worn('#8d8a80', 0.4, { s: s + f }), { b: 0.03 }));
          if (f) {
            for (const x of [-0.98, 0.98])
              g.at(x * 0.86, 0.74, 0.01, g => {
                bb(g, 0.12, 0.2, 0.03, '#7c2a22');
                g.at(0, -0.11, 0, g => g.box(0.12, 0.08, 0.03, '#a8682c'));
              });
            g.at(0, 0.62, 0.008, g => g.box(0.52, 0.12, 0.008, '#bdb8a6', { ao: 0 }));
            for (let i = 0; i < 5; i++) ln(g, [-0.5, 1.12 + i * 0.045, 0.006], [0.5, 1.12 + i * 0.045, 0.006], 0.018, [0, 0, 1], '#2a2420');
          } else {
            for (const x of [-0.66, 0.66])
              g.at(x, 0.78, 0.012, g => {
                disc(g, 0.15, '#8f8d84', { seg: 12 });
                g.t(0, 0, 0.012);
                const no = !nov && r.ch(0.35);
                disc(g, 0.12, no ? '#0d0b0a' : '#8f9a96', { seg: 12, mid: no ? '#1d1714' : '#d8ddd2' });
                if (nov) g.at(0, 0, 0.012, g => g.box(0.13, 0.13, 0.004, '#ffe6b0', { e: 1.6, ao: 0 }));
              });
            for (let i = 0; i < 4; i++)
              ln(
                g,
                [-0.36 + i * 0.02, 0.66 + i * 0.07, 0.008],
                [0.36 - i * 0.02, 0.66 + i * 0.07, 0.008],
                0.026,
                [0, 0, 1],
                i % 2 ? '#7f7c72' : '#1b1816'
              );
            g.at(0, 0.5, 0.1, g => g.box(0.5, 0.1, 0.008, '#c2bdac', { ao: 0 }));
            g.at(0, 2.33, -0.02, g => {
              bb(g, 1.2, 0.24, 0.09, '#24211e', { b: 0.02 });
              g.t(-0.0, 0.045, 0.05);
              txt(g, nov ? '13' : r.pick(['7', '13', '42']), nov ? 0.17 : 0.15, '#d9d2b4', { t: 0.028 });
            });
          }
        },
        PI / 2
      );
      g.pop();
    }
    // střecha
    g.at(0, 2.32, 0, g => {
      const R = worn(c2, 0.3, { s: s + 9, f: 2.2 });
      rb(g, L * 2, 0.62, D * 2, rc, R, { t: 0.4, n: 4, m: 3, ao: 0.1 });
      g.t(0, 0.626, 0);
      pn(g, [-4.3, 0, 0.78], [4.3, 0, 0.78], [4.3, 0, -0.78], [-4.3, 0, -0.78], 18, 4, R);
      for (const x of [-2.4, 1.6]) g.at(x, 0, 0, g => bb(g, 0.8, 0.1, 0.62, p => dk(R([p[0] + x, p[1], p[2]]), 0.9), { b: 0.03 }));
    });
    // podlaha, vnitřní stěny, tma pod vozem
    g.at(0, 0.3, 0, g => g.box(9.1, 0.44, 1.62, dark, { ao: 0, j: 0 }));
    q4(g, [-4.7, 0.78, 1.2], [4.7, 0.78, 1.2], [4.7, 0.78, -1.2], [-4.7, 0.78, -1.2], '#3a3128', '#3a3128', '#2a231d');
    for (const f of [0, 1])
      (g.push().ry(f * PI),
        q4(g, [-4.4, 0.78, -1.22], [4.4, 0.78, -1.22], [4.4, 1.42, -1.22], [-4.4, 1.42, -1.22], '#3d3528', '#3d3528', '#6a6048'),
        q4(g, [-4.72, 0.78, 1.2], [-4.72, 0.78, -1.2], [-4.72, 1.36, -1.2], [-4.72, 1.36, 1.2], '#2f2820', '#2f2820', '#574c38'),
        g.pop());
    const sc = r.pick(['#5a3a28', '#3f4a3a', '#6a4430']);
    for (let i = 0; i < 9; i++)
      for (const sd of [1, -1]) {
        const x = -3.9 + i * 0.82;
        if ((sd > 0 && door(x)) || x > 2.9 || (!nov && r.ch(0.12))) continue;
        g.push()
          .t(x, 0.8, sd * 0.8)
          .rz(!nov && r.ch(0.12) ? 0.5 : 0);
        g.box(0.42, 0.4, 0.74, hx(dk(sc, 0.6)), { top: hx(sc) });
        g.at(-0.2, 0.36, 0, g => {
          g.rz(0.14);
          g.box(0.07, 0.52, 0.74, hx(sc));
        });
        g.pop();
      }
    for (const [x, z] of [
      [-0.75, 0.55],
      [0.75, 0.55],
      [3.2, 0.6],
      [-2.6, 0.35],
      [-2.6, -0.35],
      [1.6, -0.35]
    ])
      pipe(
        g,
        [
          [x, 0.8, z],
          [x, 2.34, z]
        ],
        0.02,
        '#9c8f68',
        { seg: 4 }
      );
    g.at(3.95, 0.8, -0.62, g => {
      g.box(0.5, 0.42, 0.5, '#3a2c22');
      g.at(-0.24, 0.4, 0, g => g.box(0.08, 0.55, 0.5, '#3a2c22'));
      g.push().t(0.42, 0.5, 0).rz(-1.0);
      pipe(
        g,
        Array.from({ length: 10 }, (_, i) => [Math.cos((i / 9) * TAU) * 0.24, 0, Math.sin((i / 9) * TAU) * 0.24] as V3),
        0.016,
        '#15120f',
        { seg: 3 }
      );
      g.pop();
      g.at(0.5, 0, 0.6, g => g.box(0.4, 0.5, 1.7, '#2c2620'));
    });
    // sloupky, lišty a skla boků
    const piv = [-4.38, -3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3, 4.38];
    for (const sd of [1, -1]) {
      const N: V3 = [0, 0, sd],
        q = (x0: number, x1: number, y0: number, y1: number, c: Cl) => {
          const z = sd * D,
            z2 = sd * (D - 0.05),
            a: V3[] = [
              [x0, y0, z],
              [x1, y0, z],
              [x1, y1, z],
              [x0, y1, z]
            ],
            b = a.map(p => [p[0], p[1], z2] as V3);
          sd > 0
            ? (q4(g, a[0], a[1], a[2], a[3], c), q4(g, b[1], b[0], b[3], b[2], dk(c, 0.4)))
            : (q4(g, a[1], a[0], a[3], a[2], c), q4(g, b[0], b[1], b[2], b[3], dk(c, 0.55)));
        };
      const px = sd > 0 ? [-4.38, -3.3, -2.2, -1.2, -0.7, 0.7, 1.2, 2.2, 3.22, 4.2] : piv;
      for (const x of px) q(Math.max(-4.38, x - 0.05), Math.min(4.38, x + 0.05 + (x > 4.1 && sd > 0 ? 0.13 : 0)), 1.42, 2.24, P2([x, 1.8, sd]));
      q(-4.38, 4.38, 2.24, 2.34, P2([1, 2.3, sd]));
      for (let i = 0; i < px.length - 1; i++) {
        const a = px[i] + 0.05,
          b = px[i + 1] - 0.05,
          z = sd * (D - 0.02);
        if (b - a < 0.3 || (sd > 0 && door((a + b) / 2))) continue;
        q(a, b, 2.02, 2.05, '#5b584f');
        const V = (x: number, y: number): V3 => [x, y, z];
        if (r() < br) {
          const G = [V(a, 1.42), V(b, 1.42), V(b, 2.24), V(a, 2.24)];
          sd > 0
            ? q4(g, G[0], G[1], G[2], G[3], '#2e393a', '#3d4b4d', '#96a4a2', '#5e6e6f')
            : q4(g, G[1], G[0], G[3], G[2], '#2e393a', '#3d4b4d', '#96a4a2', '#5e6e6f');
        } else
          for (let k = 0; k < 4; k++) {
            const x = r.f(a, b - 0.15),
              up = k == 3,
              h = r.f(0.08, 0.32),
              T = up
                ? [V(x, 2.24), V(x + 0.07, 2.24 - h), V(x + r.f(0.1, 0.2), 2.24)]
                : [V(x, 1.42), V(x + r.f(0.1, 0.22), 1.42), V(x + r.f(0, 0.12), 1.42 + h)];
            sd > 0 ? t3(g, T[0], T[1], T[2], '#86979a') : t3(g, T[1], T[0], T[2], '#86979a');
          }
      }
      ln(g, [-4.38, 1.0, sd * (D + 0.006)], [4.38, 1.0, sd * (D + 0.006)], 0.035, N, '#a7a498');
      if (sd < 0)
        for (const x of [-3.6, 1.4]) {
          ln(g, [x, 0.5, -D - 0.006], [x, 0.95, -D - 0.006], 0.015, N, dark);
          ln(g, [x + 0.7, 0.5, -D - 0.006], [x + 0.7, 0.95, -D - 0.006], 0.015, N, dark);
          ln(g, [x, 0.95, -D - 0.006], [x + 0.7, 0.95, -D - 0.006], 0.015, N, dark);
        }
    }
    // dveře: schůdky a skládačky
    for (const [x0, x1] of [
      [-0.7, 0.7],
      [3.3, 4.2]
    ]) {
      g.at((x0 + x1) / 2, 0.4, 0.98, g => g.box(x1 - x0, 0.2, 0.5, '#4a4034'));
      for (const [x, a] of [
        [x0, r.f(0.25, 0.5)],
        [x1, PI - r.f(0.25, 0.5)]
      ]) {
        g.push()
          .t(x, 0.46, D + 0.01)
          .ry(-a + (a > 1 ? 0 : 0));
        const w = Math.min(0.44, (x1 - x0) * 0.42),
          dir = 1;
        g.t((w / 2) * dir, 0, 0);
        for (const y of [0, 0.74, 1.74]) g.at(0, y, 0, g => bb(g, w, y ? 0.07 : 0.1, 0.035, P1, { b: 0.008 }));
        for (const z of [-w / 2 + 0.03, w / 2 - 0.03]) g.at(z, 0, 0, g => bb(g, 0.055, 1.8, 0.035, P1, { b: 0.008 }));
        g.at(0, 0.08, 0, g => g.box(w - 0.06, 0.67, 0.02, hx(P1([x, 0.5, 1]))));
        g.pop();
      }
    }
    // kola
    for (const x of [-2.5, 2.5])
      for (const sd of [1, -1]) {
        g.push().t(x, nov ? 0.46 : 0.43, sd * 1.04);
        if (sd < 0) g.ry(PI);
        const kolo = () => {
          tyre(g, 0.46, 0.27, worn('#6d6a62', 0.5, { s: x })([1, 1, 1]), { seg: sd > 0 ? 16 : 9, col: '#262422' });
          g.t(0, 0, 0.11);
          for (let i = 0; i < 6 && sd > 0; i++) {
            const a = (i / 6) * TAU;
            g.at(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0, g => g.box(0.035, 0.03, 0.03, '#2a2622'));
          }
        };
        nov ? g.kolo(0.46, kolo) : kolo();
        g.pop();
      }
    for (const sd of [1, -1]) {
      pipe(
        g,
        [
          [4.5, 2.2, sd * 1.2],
          [4.75, 2.1, sd * 1.42]
        ],
        0.016,
        '#2a2724',
        { seg: 4 }
      );
      g.at(4.75, 1.72, sd * 1.43, g => {
        g.rx(sd * 0.05);
        bb(g, 0.05, 0.4, 0.2, '#2b2927', { b: 0.02 });
      });
    }
    g.pop();
    if (!nov) debris(g, r, 8, 4, 1.5, 0.08, ['#7f9092', '#5a5648', '#3c3630']);
  },
  kiosek(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#4a7282', '#5d7a55', '#8d6a3c']),
      P = worn(c, 0.24, { low: 0.5, s }),
      al = '#8f908a',
      W = 1.28,
      D = 1.2;
    g.at(0, 0, 0, g => bb(g, 2.86, 0.12, 2.7, p => dk(worn(CONC, 0.06, { s })(p), 0.85), { b: 0.02 }));
    g.t(0, 0.12, 0);
    // spodní vlnitý plech, rámy, vnitřek
    const side = (w: number, d: number, f: (g: GB) => void, a: number) => {
      g.push().ry(a).t(0, 0, d);
      patch(
        g,
        Math.round(w * 11),
        3,
        (u, v) => [(u - 0.5) * w * 2, v * 0.82, Math.round(u * Math.round(w * 11)) % 2 ? 0.012 : -0.012],
        p => dk(P([p[0] + a * 5, p[1], 0]), lp(0.62, 1.05, p[1])),
        { flat: true }
      );
      g.at(0, 0.82, 0.02, g => bb(g, w * 2 + 0.06, 0.05, 0.1, al, { b: 0.012 }));
      g.at(0, 2.08, 0, g => bb(g, w * 2 + 0.02, 0.07, 0.07, al));
      f(g);
      g.pop();
    };
    q4(g, [-W, 0.85, D], [W, 0.85, D], [W, 0.85, -D], [-W, 0.85, -D], '#2a2520');
    for (const [x0, z0, x1, z1] of [
      [-W, -D, W, -D],
      [W, -D, W, D],
      [W, D, -W, D],
      [-W, D, -W, -D]
    ])
      q4(g, [x0, 0.85, z0], [x1, 0.85, z1], [x1, 2.1, z1], [x0, 2.1, z0], '#1f1b18', '#1f1b18', '#33291f');
    const press = (g: GB, w: number, cols: number, skip = -1) => {
      const cs = ['#9a4236', '#b4a884', '#55707a', '#b08a3e', '#6d7f56', '#c2b89c', '#8a5a6a', '#d0c8b0'];
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < cols; i++) {
          if (r.ch(0.2)) continue;
          const x = -w + ((i + 0.5) / cols) * w * 2,
            y = 0.9 + k * 0.29,
            cw = ((w * 2) / cols) * 0.8,
            a = r.f(-0.06, 0.06);
          g.push()
            .t(x, y, -0.1 - r() * 0.02)
            .rz(a)
            .rx(-0.12);
          const q = r.pick(cs);
          q4(g, [-cw / 2, 0, 0], [cw / 2, 0, 0], [cw / 2, 0.25, 0], [-cw / 2, 0.25, 0], dk(q, 0.8), dk(q, 0.8), q);
          if (r.ch(0.8))
            q4(
              g,
              [-cw / 2 + 0.02, 0.16, 0.004],
              [cw / 2 - 0.02, 0.16, 0.004],
              [cw / 2 - 0.02, 0.22, 0.004],
              [-cw / 2 + 0.02, 0.22, 0.004],
              r.pick(['#33302c', '#e0dac4', '#7a2a22'])
            );
          if (r.ch(0.6))
            q4(g, [-cw * 0.3, 0.03, 0.004], [cw * 0.2, 0.03, 0.004], [cw * 0.2, 0.13, 0.004], [-cw * 0.3, 0.13, 0.004], dk(q, r.pick([0.5, 1.5])));
          g.pop();
        }
    };
    const pane = (g: GB, x0: number, x1: number, bad: boolean) => {
      if (bad) {
        for (let k = 0; k < 5; k++) {
          const x = r.f(x0, x1 - 0.16),
            h = r.f(0.1, 0.4),
            up = k > 2;
          t3(
            g,
            ...((up
              ? [
                  [x, 2.08, 0],
                  [x + 0.06, 2.08 - h, 0],
                  [x + 0.16, 2.08, 0]
                ]
              : [
                  [x, 0.87, 0],
                  [x + 0.16, 0.87, 0],
                  [x + 0.05, 0.87 + h, 0]
                ]) as [V3, V3, V3]),
            '#93a5a6'
          );
        }
      } else if (r.ch(0.6))
        for (let k = 0; k < 3; k++)
          (g
            .push()
            .t((x0 + x1) / 2, 1.0 + k * 0.33 + r.f(-0.05, 0.05), 0.035)
            .rz(r.f(-0.14, 0.14)),
            bb(g, (x1 - x0) * 1.04, 0.15, 0.025, dk('#7a6448', r.f(0.75, 1.15)), { b: 0.006 }),
            g.pop());
    };
    side(
      W,
      D,
      g => {
        press(g, W - 0.06, 9);
        for (const x of [-W + 0.03, -0.62, 0.62, W - 0.03]) g.at(x, 0.86, 0, g => g.box(0.05, 1.24, 0.05, al));
        g.at(0, 1.42, 0, g => g.box(1.24, 0.04, 0.05, al));
        g.at(0, 0.82, 0.16, g => bb(g, 0.8, 0.035, 0.3, al, { b: 0.01 }));
        g.at(-0.1, 0.88, -0.02, g => g.box(0.5, 0.52, 0.02, '#15110e', { ao: 0 }));
        g.at(-0.31, 0.88, 0.01, g => {
          g.ry(-0.9);
          g.t(0.2, 0, 0);
          g.box(0.4, 0.5, 0.015, '#55676b');
        });
        pane(g, -W, -0.62, r.ch(0.5));
        pane(g, 0.62, W, r.ch(0.6));
      },
      0
    );
    side(
      D,
      W,
      g => {
        press(g, D - 0.06, 8);
        for (const x of [-D + 0.03, 0, D - 0.03]) g.at(x, 0.86, 0, g => g.box(0.05, 1.24, 0.05, al));
        pane(g, -D, 0, r.ch(0.6));
        pane(g, 0, D, r.ch(0.4));
      },
      PI / 2
    );
    side(
      D,
      W,
      g => {
        press(g, D - 0.06, 8);
        for (const x of [-D + 0.03, 0, D - 0.03]) g.at(x, 0.86, 0, g => g.box(0.05, 1.24, 0.05, al));
      },
      -PI / 2
    );
    side(
      W,
      D,
      g => {
        g.at(0, 0.87, -0.02, g => pn(g, [-W, 0, 0], [W, 0, 0], [W, 1.22, 0], [-W, 1.22, 0], 8, 4, P));
        g.at(0.5, 0, 0.02, g => {
          bb(g, 0.8, 1.95, 0.04, p => dk(P(p), 0.8), { b: 0.01 });
          g.at(0.3, 0.95, 0.03, g => g.box(0.04, 0.16, 0.04, '#2b2825'));
        });
      },
      PI
    );
    if (o.on) {
      // žárovka nad pultem a teplá linka pod cedulí
      g.at(0.1, 1.86, 0.1, g => g.sph(0.07, '#ffd79a', { seg: 8, e: 2.6 }));
      g.at(0, 2.09, D + 0.04, g => g.box(W * 1.7, 0.035, 0.03, '#ffc878', { e: 1.7 }));
      g.at(W + 0.04, 2.09, 0, g => g.box(0.03, 0.035, D * 1.7, '#ffc878', { e: 1.7 }));
      g.at(0, 1.42, 0.2, g => g.box(W * 1.7, 0.9, 0.02, '#c98f4a', { e: 0.35 }));
    }
    // střecha s nápisem
    g.at(0, 2.13, 0, g => {
      bb(g, 2.98, 0.46, 2.86, p => dk(P(p), 0.95), { b: 0.03, top: p => dk(worn('#5a564c', 0.25, { s })([p[0], p[1], p[2]]), 1) });
      for (const [a, d] of [
        [0, 1.435],
        [PI / 2, 1.495]
      ])
        (g.push().ry(a).t(0, 0.09, d), txt(g, 'ПЕЧАТЬ', 0.28, o.on ? '#ffdf9e' : '#cfc9b4', { t: 0.05, ...(o.on && { e: 1.5 }) }), g.pop());
      g.at(0.7, 0.46, -0.5, g => {
        g.ry(0.4);
        bb(g, 0.5, 0.16, 0.4, '#6b655a');
      });
      g.at(-0.6, 0.46, 0.2, g => {
        g.push()
          .rx(-PI / 2)
          .t(0, 0, 0.09);
        tyre(g, 0.3, 0.17, null, { seg: 12 });
        g.pop();
      });
    });
    for (let i = 0; i < 7; i++) {
      g.push()
        .t(r.f(-1.3, 1.4), -0.1 + 0.003 * i, r.f(1.38, 1.62))
        .ry(r() * 6)
        .rx(-PI / 2);
      q4(g, [-0.14, -0.1, 0], [0.14, -0.1, 0], [0.14, 0.1, 0], [-0.14, 0.1, 0], r.pick(['#a8a28c', '#8f8a78', '#b9b29a']));
      g.pop();
    }
  },
  garaz(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#6b4636', '#4f5f4c', '#56656c', '#7a6a48']),
      P = worn(c, 0.38, { low: 0.8, s, f: 2.8 }),
      W = 1.4,
      D = 2.88,
      H = 2.05,
      R = 2.42,
      sh = (p: V3) => dk(P(p), lp(0.62, 1.05, sst(0, 1.4, p[1]))),
      wall = (n: number, w: number, a: number, d: number, top: (x: number) => number, hole?: (i: number) => boolean) => {
        g.push().ry(a).t(0, 0, d);
        patch(
          g,
          n,
          4,
          (u, v) => [(u - 0.5) * 2 * w, v * top((u - 0.5) * 2 * w), Math.round(u * n) % 2 ? 0.02 : -0.012],
          p => sh([p[0] + a * 7, p[1], a]),
          { flat: true, hole }
        );
        g.pop();
      };
    wall(26, D, PI / 2, W, () => H);
    wall(26, D, -PI / 2, W, () => H);
    const gb = (x: number) => H + (R - H) * (1 - Math.abs(x) / W);
    wall(14, W, PI, D, gb);
    wall(14, W, 0, D, gb, i => i > 1 && i < 12);
    // vrata
    q4(g, [-1.02, 0, D - 0.05], [1.02, 0, D - 0.05], [1.02, 1.95, D - 0.05], [-1.02, 1.95, D - 0.05], '#0e0c0b');
    g.at(0, 1.92, D, g => bb(g, 2.16, 0.13, 0.1, P, { b: 0.015 }));
    for (const x of [-1.04, 1.04]) g.at(x, 0, D, g => bb(g, 0.1, 1.95, 0.1, P, { b: 0.015 }));
    pn(g, [-W + 0.02, 2.05, D + 0.012], [W - 0.02, 2.05, D + 0.012], [0.02, R, D + 0.012], [-0.02, R, D + 0.012], 6, 2, sh);
    for (const sd of [-1, 1]) {
      const open = o.broken && sd > 0 ? 1.0 : sd > 0 ? r.f(0, 0.06) : 0;
      g.push()
        .t(sd * 0.99, 0.06, D + 0.03)
        .ry(sd * open)
        .t(-sd * 0.49, 0, 0);
      pn(g, [-0.48, 0, 0], [0.48, 0, 0], [0.48, 1.86, 0], [-0.48, 1.86, 0], 6, 7, p => sh([p[0] + sd * 3, p[1], 9]));
      if (open > 0.3) pn(g, [0.48, 0, -0.02], [-0.48, 0, -0.02], [-0.48, 1.86, -0.02], [0.48, 1.86, -0.02], 3, 3, p => dk(P(p), 0.5));
      for (const [x, y, w, h] of [
        [0, 0, 0.96, 0.06],
        [0, 1.8, 0.96, 0.06],
        [-0.45, 0, 0.06, 1.86],
        [0.45, 0, 0.06, 1.86],
        [0, 0.9, 0.96, 0.05]
      ])
        g.at(x, y, 0.015, g => bb(g, w, h, 0.03, p => dk(P([p[0] + x, p[1] + y, 3]), 1.05), { b: 0.006 }));
      for (const y of [0.35, 1.5]) g.at(sd * 0.43, y, 0.035, g => g.box(0.2, 0.06, 0.03, '#2f2a26'));
      g.pop();
    }
    if (!o.broken) {
      g.at(0, 1.02, D + 0.085, g => {
        g.box(0.3, 0.05, 0.02, '#3a342e');
        g.t(0.03, -0.1, 0.015);
        bb(g, 0.1, 0.1, 0.04, '#77736a', { b: 0.015 });
      });
    }
    g.at(-0.5, 1.16, D + 0.045, g => txt(g, String(r.int(12, 98)), 0.36, '#b9b39c', { t: 0.055 }));
    // střecha: plechy, záplata, sníh dodá materiál
    for (const sd of [1, -1])
      for (let k = 0; k < 5; k++) {
        const z0 = D + 0.1 - k * 1.18,
          z1 = z0 - 1.22,
          l = r.ch(0.15) ? 0.09 : 0,
          a: V3 = [0, R + 0.03 + (k % 2) * 0.012, z0],
          b: V3 = [sd * (W + 0.12), H - 0.02 + l + (k % 2) * 0.012, z0],
          d: V3 = [sd * (W + 0.12), H - 0.02 + (k % 2) * 0.012, z1],
          e: V3 = [0, R + 0.03 + (k % 2) * 0.012, z1],
          q = (p: V3) => worn(k % 3 == 1 ? '#6a6860' : c, 0.42, { s: s + k })(p);
        sd > 0 ? pn(g, a, b, d, e, 4, 4, q) : pn(g, b, a, e, d, 4, 4, q);
        sd > 0
          ? q4(g, [a[0], a[1] - 0.03, a[2]], [b[0], b[1] - 0.03, b[2]], b, a, '#2b2622')
          : q4(g, [b[0], b[1] - 0.03, b[2]], [a[0], a[1] - 0.03, a[2]], a, b, '#2b2622');
        if (sd > 0) q4(g, [b[0], b[1] - 0.03, z0], [b[0], d[1] - 0.03, z1], d, b, '#3a332c');
      }
    g.at(-0.5, 2.28, 1.0, g => {
      g.rz(0.27);
      g.push()
        .rx(-PI / 2)
        .t(0, 0, 0.1);
      tyre(g, 0.3, 0.17, null, { seg: 12 });
      g.pop();
    });
    g.push().t(0.6, 2.3, -0.6).rz(-0.27).ry(0.3);
    plank(g, r, 1.4, 0.05, 0.16, '#6d5a42');
    g.pop();
    pipe(
      g,
      [
        [-0.7, 2.1, -2.1],
        [-0.7, 2.85, -2.1]
      ],
      0.06,
      '#4a423a',
      { seg: 7 }
    );
    g.at(-0.7, 2.83, -2.1, g =>
      g.lathe(
        [
          [0.12, 0],
          [0, 0.1]
        ],
        '#4a423a',
        { seg: 7 },
        false
      )
    );
  },
  raketa(g, r, o) {
    const s = r.f(0, 40),
      pr: V2[] = [
        [0.86, 0.5],
        [0.98, 1.15],
        [1.02, 1.95],
        [0.97, 2.8],
        [0.82, 3.6],
        [0.58, 4.35],
        [0.36, 4.85]
      ],
      cs = ['#a23b30', '#c0b8a0', '#47708a', '#b98f35'],
      n = 8,
      col = (i: number, k = 0.3) => worn(cs[i % 4], k, { s: s + i });
    g.push().rx(r.f(-0.025, 0.025)).rz(r.f(-0.025, 0.025));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      if (o.broken && i == 2) continue;
      pipe(
        g,
        crv(
          pr.map(([R, y]) => [Math.cos(a) * R, y, Math.sin(a) * R] as V3),
          9
        ),
        0.026,
        col(i),
        { seg: 5 }
      );
    }
    pr.forEach(([R, y], k) =>
      pipe(
        g,
        Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * TAU) * R, y, Math.sin((i / 16) * TAU) * R] as V3),
        0.023,
        col(k + 1),
        { seg: 4 }
      )
    );
    // špička, anténa, okénko
    g.at(0, 4.82, 0, g => {
      patch(
        g,
        12,
        6,
        (u, v) => {
          const [q, y] = [
              [0.38, 0],
              [0.4, 0.06],
              [0.35, 0.22],
              [0.26, 0.45],
              [0.15, 0.68],
              [0.05, 0.84],
              [0, 0.87]
            ][Math.round(v * 6)],
            a = -u * TAU;
          return [Math.cos(a) * q, y, Math.sin(a) * q];
        },
        p => worn(p[1] < 0.1 ? '#c0b8a0' : '#a23b30', 0.28, { s })(p),
        { wrap: true }
      );
      pipe(
        g,
        [
          [0, 0.84, 0],
          [0.01, 1.16, 0]
        ],
        [0.016, 0.006],
        STEEL,
        { seg: 4 }
      );
    });
    // křídla = nohy: rám a oprýskaný plech
    for (let i = 0; i < 4; i++) {
      g.push().ry((i * PI) / 2 + PI / 4);
      const F: V3[] = [
        [0.99, 2.05, 0],
        [1.22, 1.35, 0],
        [1.42, 0.55, 0],
        [1.44, 0, 0]
      ];
      pipe(g, F, 0.03, col(0), { seg: 5 });
      pipe(
        g,
        [
          [0.86, 0.5, 0],
          [1.42, 0.42, 0]
        ],
        0.024,
        col(1),
        { seg: 5 }
      );
      pipe(
        g,
        [
          [0.86, 0.5, 0],
          [0.84, 0, 0]
        ],
        0.028,
        col(2),
        { seg: 5 }
      );
      const q = worn('#a23b30', 0.4, { s: s + i, low: 0.9 }),
        A: V3 = [0.9, 0.54, 0],
        B: V3 = [1.41, 0.46, 0],
        D: V3 = [1.2, 1.38, 0],
        E: V3 = [1.0, 1.75, 0];
      if (!(o.broken && i == 1)) {
        pn(g, A, B, D, E, 3, 4, q);
        pn(g, B, A, E, D, 3, 4, q);
      }
      g.pop();
    }
    // žebřík a plošina uvnitř
    g.at(0, 1.93, 0, g => {
      g.lathe(
        [
          [0.0, -0.03],
          [0.7, -0.03],
          [0.7, 0]
        ],
        hx('#6a5a44'),
        { seg: 8, top: '#7d6a4e' }
      );
    });
    for (const x of [-0.17, 0.17])
      pipe(
        g,
        [
          [x, 0, 0.35],
          [x, 4.2, 0.2]
        ],
        0.018,
        col(3),
        { seg: 4 }
      );
    for (let i = 0; i < 12; i++) {
      const y = 0.3 + i * 0.32;
      pipe(
        g,
        [
          [-0.17, y, 0.35 - y * 0.036],
          [0.17, y, 0.35 - y * 0.036]
        ],
        0.013,
        STEEL,
        { seg: 3 }
      );
    }
    g.pop();
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      g.at(Math.cos(a) * 1.42, 0, Math.sin(a) * 1.42, g => mound(g, 0.16, 0.16, 0.06, EARTH, { seg: 7, n: 2, s: i }));
    }
  },
  houpacka(g, r, o) {
    const J = houpackaJe(r, o.broken),
      { s, c } = J,
      A = worn(c[0], 0.32, { s, low: 0.6 }),
      B = worn(c[1], 0.32, { s: s + 4 }),
      L = (a: V3, b: V3, q: number, C: CF, seg = 6) =>
        pipe(
          g,
          [0, 0.25, 0.5, 0.75, 1].map(t => [0, 1, 2].map(i => lp(a[i], b[i], t)) as V3),
          q,
          C,
          { seg }
        );
    for (const x of [-1.32, 1.32]) {
      for (const z of [-0.82, 0.82]) L([x * 1.03, 0, z], [x, 2.12, 0], 0.036, A);
      L([x * 1.02, 0.95, -0.45], [x * 1.02, 0.95, 0.45], 0.024, B);
    }
    pipe(
      g,
      [-1.42, -0.8, -0.2, 0.4, 1, 1.42].map(x => [x, 2.12, 0] as V3),
      0.042,
      A,
      { seg: 7, cap: true }
    );
    if (o.txt !== HRAJE)
      for (const i of [0, 1] as const) {
        g.push()
          .t(i ? 0.62 : -0.62, 2.1, 0)
          .rx(J.a[i]);
        houpackaSedak(g, J, i);
        g.pop();
      }
    g.at(-0.62, 0, 0.1, g => mound(g, 0.45, 0.3, -0.02, '#3a342a', { s, seg: 9 }));
  },
  piskoviste(g, r, o) {
    const s = r.f(0, 40),
      W = 1.32,
      cs = ['#9a4136', '#b08a3a', '#4f7085', '#5f7f52'];
    patch(
      g,
      12,
      12,
      (u, v) => {
        const x = (u - 0.5) * 2 * W,
          z = (0.5 - v) * 2 * W,
          e = Math.max(Math.abs(x), Math.abs(z)) / W;
        return [x, 0.1 + 0.16 * nz2(x * 1.5 + s, z * 1.5) * (1 - e * 0.6) + 0.12 * Math.exp(-((x - 0.5) ** 2 + (z - 0.55) ** 2) * 9), z];
      },
      p => dk(mx('#8f7a50', '#6d5c40', nz2(p[0] * 3 + s, p[2] * 3)), 0.8 + p[1] * 1.1),
      {}
    );
    for (let i = 0; i < 4; i++) {
      g.push()
        .ry((i * PI) / 2)
        .t(0, 0, W + 0.02);
      const bad = o.broken && i == 1;
      if (bad) g.t(0.2, 0, 0.1).ry(0.14);
      patch(g, 8, 1, (u, v) => [(u - 0.5) * 2 * (W + 0.08), v * 0.3, 0.06], worn(cs[i], 0.16, { s: s + i }), { flat: true });
      g.at(0, 0.27, 0, g => {
        for (let k = 0; k < 3; k++) g.at((k - 1) * 0.92, 0, 0, g => bb(g, 0.9, 0.035, 0.22, worn(cs[(i + k) % 4], 0.1, { s: s + k }), { b: 0.008 }));
      });
      patch(g, 4, 1, (u, v) => [(0.5 - u) * 2 * W, v * 0.3, -0.05], '#4a4032', { flat: true });
      g.pop();
    }
    // muchomůrka
    g.push().t(-0.45, 0.1, -0.4).rz(r.f(-0.05, 0.05)).rx(r.f(-0.04, 0.05));
    g.lathe(
      [
        [0.13, 0],
        [0.1, 0.3],
        [0.085, 1.2],
        [0.09, 1.75],
        [0.16, 1.95]
      ],
      hx('#c4bca4'),
      { seg: 9, ao: 0.4 }
    );
    g.at(0, 1.3, 0, g =>
      g.lathe(
        [
          [0.24, -0.1],
          [0.12, 0.06],
          [0.09, 0.08]
        ],
        hx('#b9b098'),
        { seg: 9, ao: 0.5 },
        false
      )
    );
    const cap: V2[] = [
      [0.0, 0.0],
      [0.12, 0.02],
      [0.9, 0.08],
      [1.0, 0.1],
      [0.98, 0.2],
      [0.86, 0.4],
      [0.62, 0.58],
      [0.32, 0.69],
      [0, 0.73]
    ];
    g.t(0, 1.72, 0);
    patch(
      g,
      16,
      8,
      (u, v) => {
        const [q, y] = cap[Math.round(v * 8)],
          a = -u * TAU;
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      },
      (p, u, v) => (v < 0.3 ? dk('#a59a80', 0.6 + p[1] * 3) : worn('#a63226', 0.2, { s, rust: '#5a4a3a' })(p)),
      { wrap: true }
    );
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + s,
        t = i < 1 ? 0.06 : i < 5 ? 0.42 : 0.8,
        R = t * 0.98,
        y = 0.1 + 0.63 * Math.sqrt(1 - Math.min(0.97, t * t)),
        sl = Math.atan2((R * 0.63) / 0.98, Math.sqrt(1 - Math.min(0.97, t * t)) * 0.98);
      g.push()
        .ry(-a)
        .t(R * 1.0, y + 0.012, 0)
        .rz(-sl * 1.05)
        .rx(-PI / 2);
      disc(g, r.f(0.07, 0.12), '#cfc8b2', { seg: 7 });
      g.pop();
    }
    g.pop();
    // zapomenuté hračky
    g.push().t(0.62, 0.24, 0.3).rz(1.3).ry(0.6);
    g.lathe(
      [
        [0.07, 0],
        [0.1, 0.17]
      ],
      '#3f6d8c',
      { seg: 9, open: true }
    );
    pipe(
      g,
      [
        [-0.1, 0.17, 0],
        [-0.07, 0.27, 0],
        [0.07, 0.27, 0],
        [0.1, 0.17, 0]
      ],
      0.006,
      '#c9c2ae',
      { seg: 3 }
    );
    g.pop();
    g.push().t(0.2, 0.22, 0.72).ry(0.7);
    g.box(0.3, 0.07, 0.12, '#8f3a2e');
    g.at(0.1, 0.07, 0, g => g.box(0.09, 0.08, 0.11, '#b98f35'));
    g.at(-0.05, 0.07, 0, g => g.box(0.17, 0.05, 0.12, '#4f6f86'));
    for (const x of [-0.09, 0.1])
      for (const z of [-0.06, 0.06])
        g.at(x, 0.01, z, g => {
          g.push()
            .rx(PI / 2)
            .t(0, -0.012, 0);
          g.cyl(0.03, 0.03, 0.025, '#1f1d1b', { seg: 6 });
          g.pop();
        });
    g.pop();
    for (let i = 0; i < 3; i++) g.at(0.75 - i * 0.16, 0.2, 0.0 + i * 0.06, g => g.cyl(0.045, 0.06, 0.07, '#8f7a50', { seg: 7 }));
  },
  kolotoc(g, r, o) {
    const J = kolotocJe(r, o.broken),
      { s } = J;
    g.push().t(0, 0.02, 0).rz(J.sklon).rx(0.03);
    g.cyl(0.11, 0.14, 0.3, hx(STEEL), { seg: 8 });
    if (o.txt !== HRAJE) {
      g.t(0, KOLO_Y, 0);
      kolotocKolo(g, J, o.broken);
    }
    g.pop();
    g.at(0, 0, 0, g => mound(g, 1.0, 1.0, 0.06, '#3f392e', { s, seg: 13, n: 2, amp: 0.15 }));
  },
  trubka(g, r, o) {
    const s = r.f(0, 40),
      Y = 0.85,
      tear = r.f(-1.1, 0.9);
    for (const z of [-0.24, 0.24]) {
      const T = z > 0 ? tear : tear + 0.8,
        bare = (x: number) => (o.broken || r.seed % 3 ? sst(0.42, 0.3, Math.abs(x - T)) : 0),
        skin = (x: number) => {
          const k = Math.floor((x + 2) / 0.8 + (z > 0 ? 0 : 0.5));
          return hs(k, r.seed % 97, z > 0 ? 1 : 2) < 0.5 ? '#9a9a92' : hs(k, 5, 3) < 0.5 ? '#6f6a5e' : '#4a4842';
        };
      patch(
        g,
        25,
        10,
        (u, v) => {
          const x = -2 + 4 * u,
            b = bare(x),
            a = v * TAU,
            e = Math.min(1, (2 - Math.abs(x)) * 4),
            R = 0.2 + e * (b * 0.05 * nz(x * 9 + s, a * 2) - b * 0.035 + 0.008 * (nz(x * 6 + s, a * 1.5) - 0.5));
          return [x, Y + Math.sin(a) * R, z + Math.cos(a) * R];
        },
        p => {
          const b = bare(p[0]) * (nz(p[0] * 7 + s, p[1] * 9, p[2] * 9) + 0.5),
            c = worn(skin(p[0]), 0.22, { s: s + z })(p);
          return dk(mx(c, mx('#a0803e', '#5f4a28', nz(p[0] * 15, p[1] * 15, p[2] * 15)), Math.min(1, b)), lp(0.6, 1.1, (p[1] - Y + 0.2) / 0.4));
        }
      );
      for (const x of [1.985, -1.985])
        (g
          .push()
          .t(x, Y, z)
          .ry((Math.sign(x) * PI) / 2),
          disc(g, 0.2, '#6a5a3c', { seg: 10, mid: '#6a5a3c' }),
          g.t(0, 0, 0.004),
          disc(g, 0.13, '#1a1613', { seg: 9 }),
          g.pop());
      for (let i = 0; i < 6; i++) {
        const x = -1.9 + i * 0.76 + (z > 0 ? 0 : 0.3);
        if (x > 1.95) continue;
        pipe(
          g,
          Array.from({ length: 10 }, (_, k) => [x, Y + Math.sin((k / 9) * TAU) * 0.21, z + Math.cos((k / 9) * TAU) * 0.21] as V3),
          0.009,
          '#2f2a26',
          { seg: 3 }
        );
      }
      if (bare(T) > 0.5)
        for (let i = 0; i < 4; i++)
          (g
            .push()
            .t(T + r.f(-0.3, 0.3), Y - 0.17, z + r.f(-0.1, 0.12))
            .rz(PI + r.f(-0.3, 0.3)),
            g.lathe(
              [
                [0.045, 0],
                [0.03, r.f(0.05, 0.1)],
                [0, r.f(0.14, 0.3)]
              ],
              hx(i % 2 ? '#8a6c34' : '#a88a4a'),
              { seg: 5 },
              false
            ),
            g.pop());
      else
        for (let i = 0; i < 4; i++)
          (g
            .push()
            .t(r.f(-1.7, 1.7), Y - 0.185, z + r.f(-0.05, 0.05))
            .rx(PI),
            g.lathe(
              [
                [0.02, 0],
                [0, r.f(0.12, 0.34)]
              ],
              '#a9bac6',
              { seg: 4 },
              false
            ),
            g.pop());
    }
    for (const x of [-1.35, 1.35]) {
      g.push().t(x, 0, 0).ry(r.f(-0.05, 0.05));
      bb(g, 0.34, 0.42, 0.86, p => dk(worn('#8b877b', 0.08, { s: s + x })(p), 0.7 + p[1]), { b: 0.03 });
      g.at(0, 0.42, 0, g => {
        bb(g, 0.12, 0.22, 0.74, worn('#6a5a4c', 0.5, { s }), { b: 0.01 });
        for (const z of [-0.24, 0.24])
          for (const q of [-1, 1])
            (g
              .push()
              .t(0, 0.21, z + q * 0.13)
              .rx(q * 0.6),
              bb(g, 0.12, 0.16, 0.03, '#54483c'),
              g.pop());
      });
      g.pop();
    }
    debris(g, r, 4, 1.4, 0.45, 0.08, ['#a0803e', '#6d6a5e']);
  },
  trubka_brana(g, r, o) {
    const s = r.f(0, 40),
      Y0 = 0.85,
      Y1 = 4.62,
      Z = 2.62,
      q = 0.3,
      bend = (z: number, y: number, a0: number, a1: number) => arc(z, y, q, a0, a1, 4) as [number, number][];
    const path: [number, number][] = [
      [-3, Y0],
      [-Z - q, Y0],
      ...bend(-Z - q, Y0 + q, -PI / 2, 0).slice(1),
      [-Z, 1.9],
      [-Z, 2.9],
      ...bend(-Z + q, Y1 - q, PI, PI / 2),
      [-1.3, Y1],
      [-0.45, Y1],
      [0.45, Y1],
      [1.3, Y1],
      ...bend(Z - q, Y1 - q, PI / 2, 0),
      [Z, 2.9],
      [Z, 1.9],
      ...bend(Z + q, Y0 + q, PI, PI * 1.5),
      [3, Y0]
    ];
    for (const x of [-0.24, 0.24]) {
      const P = path.map(([z, y]) => [x, y, z] as V3),
        n = P.length;
      pipe(
        g,
        P,
        P.map((_, i) => (i && i < n - 1 ? 0.2 + (hs(i, r.seed % 91, x > 0 ? 1 : 0) - 0.5) * 0.02 : 0.2)),
        (p, t) => {
          const k = Math.floor(t * 9 + (x > 0 ? 0 : 0.4)),
            h = hs(k, r.seed % 97, x > 0 ? 3 : 5),
            c = worn(h < 0.5 ? '#9a9a92' : h < 0.75 ? '#6f6a5e' : '#4a4842', 0.24, { s: s + x })(p),
            b = sst(0.62, 0.72, nz(p[2] * 1.7 + s, p[1] * 1.7, x * 9));
          return mx(c, '#94773c', b * 0.9);
        },
        { seg: 9, j: 0.03 }
      );
      for (const [z, y, h] of [
        [-Z, 1.5, 1],
        [-Z, 2.6, 1],
        [-Z, 3.7, 1],
        [Z, 1.5, 1],
        [Z, 2.6, 1],
        [Z, 3.7, 1],
        [-1.6, Y1, 0],
        [-0.6, Y1, 0],
        [0.5, Y1, 0],
        [1.5, Y1, 0]
      ])
        pipe(
          g,
          Array.from({ length: 8 }, (_, k) => {
            const a = (k / 7) * TAU,
              c = Math.cos(a) * 0.217,
              d = Math.sin(a) * 0.217;
            return (h ? [x + c, y, z + d] : [x + c, y + d, z]) as V3;
          }),
          0.009,
          '#2f2a26',
          { seg: 3 }
        );
      if (r.ch(0.8))
        for (let i = 0; i < 3; i++)
          (g
            .push()
            .t(x + r.f(-0.05, 0.05), Y1 - 0.185, r.f(-2, 2))
            .rx(PI),
            g.lathe(
              [
                [0.025, 0],
                [0, r.f(0.2, 0.55)]
              ],
              '#a9bac6',
              { seg: 4 },
              false
            ),
            g.pop());
    }
    // ocelový rám a příhrada pod potrubím
    const F = worn('#7a5a44', 0.5, { s, low: 0.8 });
    for (const z of [-Z + 0.32, Z - 0.32]) {
      for (const x of [-0.46, 0.46]) g.at(x, 0, z, g => bb(g, 0.1, Y1 - 0.3, 0.1, F, { b: 0.012 }));
      for (let k = 0; k < 3; k++) {
        const y = 0.5 + k * 1.2;
        pipe(
          g,
          [
            [-0.46, y, z],
            [0.46, y + 1.1, z]
          ],
          0.02,
          F,
          { seg: 4 }
        );
        pipe(
          g,
          [
            [0.46, y, z],
            [-0.46, y + 1.1, z]
          ],
          0.02,
          F,
          { seg: 4 }
        );
      }
      g.at(0, 0, z - Math.sign(z) * -0.3, g => bb(g, 1.0, 0.34, 0.8, p => dk(CONC, 0.65 + p[1]), { b: 0.03 }));
    }
    for (const x of [-0.46, 0.46]) {
      g.at(x, Y1 - 0.34, 0, g => bb(g, 0.08, 0.1, Z * 2 - 0.6, F, { b: 0.01 }));
      g.at(x, Y1 - 0.78, 0, g => bb(g, 0.06, 0.07, Z * 2 - 0.6, F, { b: 0.01 }));
      for (let k = 0; k < 7; k++) {
        const z = -2.2 + k * 0.73,
          up = k % 2;
        pipe(
          g,
          [
            [x, Y1 - (up ? 0.75 : 0.3), z - 0.365 + 0.0],
            [x, Y1 - (up ? 0.3 : 0.75), z + 0.365]
          ],
          0.02,
          F,
          { seg: 4 }
        );
      }
    }
    g.push()
      .t(0.53, Y1 - 0.86, 0)
      .ry(PI / 2);
    pn(g, [-0.95, 0, 0], [0.95, 0, 0], [0.95, 0.24, 0], [-0.95, 0.24, 0], 1, 1, '#b08f3a');
    for (let i = 0; i < 6; i++)
      q4(g, [-0.95 + i * 0.32, 0, 0.004], [-0.8 + i * 0.32, 0, 0.004], [-0.68 + i * 0.32, 0.24, 0.004], [-0.83 + i * 0.32, 0.24, 0.004], '#2a2622');
    g.pop();
  },
  nastenka(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#5a6b4a', '#6b4a36', '#4d6472']),
      P = worn(c, 0.24, { s, low: 0.4 });
    g.push().rz(r.f(-0.02, 0.02));
    for (const x of [-0.86, 0.86]) g.at(x, 0, 0, g => bb(g, 0.08, 1.98, 0.08, P, { b: 0.012 }));
    g.at(0, 0.82, 0, g => {
      bb(g, 1.66, 1.08, 0.05, p => dk(worn('#7d6a4c', 0.08, { s })(p), 0.9), { b: 0.008 });
      for (const y of [0, 1.03]) g.at(0, y, 0.02, g => bb(g, 1.74, 0.06, 0.08, P));
    });
    g.push().t(0, 1.99, 0.03).rx(0.4);
    bb(g, 1.95, 0.03, 0.22, worn('#6a6760', 0.4, { s: s + 4 }), { b: 0.008 });
    g.pop();
    g.at(0, 1.62, 0.031, g => {
      q4(g, [-0.8, 0, 0], [0.8, 0, 0], [0.8, 0.2, 0], [-0.8, 0.2, 0], '#7e2c24', '#8c3329', '#8c3329', '#7e2c24');
      g.at(0, 0.045, 0.004, g => txt(g, 'НОВОСТИ', 0.11, '#cbbf98', { t: 0.02 }));
    });
    let x = -0.74;
    while (x < 0.62) {
      const w = r.f(0.15, 0.28);
      for (const y0 of [0.9, 1.27]) {
        if (r.ch(0.13)) continue;
        const h = r.f(0.22, 0.32),
          loose = r.ch(0.22),
          cl = r.pick(['#c4bca4', '#b5ab8c', '#cfc9b6', '#a89c7c', '#b9b7a8']);
        g.push()
          .t(x + w / 2, y0 + h, 0.032)
          .rz(loose ? r.f(-0.6, 0.6) : r.f(-0.04, 0.04));
        q4(
          g,
          [-w / 2, -h, loose ? 0.05 : 0.004],
          [w / 2, -h, loose ? 0.03 : 0.004],
          [w / 2, 0, 0.002],
          [-w / 2, 0, 0.002],
          dk(cl, 0.85),
          dk(cl, 0.85),
          cl
        );
        const ph = r.ch(0.35);
        if (ph)
          q4(
            g,
            [-w * 0.36, -h * 0.55, 0.012],
            [w * 0.36, -h * 0.55, 0.012],
            [w * 0.36, -h * 0.1, 0.01],
            [-w * 0.36, -h * 0.1, 0.01],
            '#4a463e',
            '#3a372f',
            '#6a6456'
          );
        for (let k = 0; k < 4; k++) {
          const y = -h * (ph ? 0.62 + k * 0.09 : 0.2 + k * 0.18);
          ln(g, [-w * 0.36, y, 0.012], [w * r.f(0.1, 0.38), y, 0.012], 0.012, [0, 0, 1], '#4d4840');
        }
        g.at(0, -0.015, 0.014, g => g.box(0.016, 0.016, 0.01, '#8f3a2e', { ao: 0 }));
        g.pop();
      }
      x += w + 0.045;
    }
    for (const q of [-0.86, 0.86]) g.at(q, 0, 0, g => mound(g, 0.16, 0.16, 0.06, EARTH, { s: q, seg: 7, n: 2 }));
    g.pop();
  },
  zastavka(g, r, o) {
    const s = r.f(0, 40),
      P = (p: V3) => {
        const c = worn('#99958a', 0.05, { s, dirt: 0.4 })(p);
        return dk(mx(c, '#3f3a30', 0.5 * Math.max(0, 1 - p[1] / 0.5) + 0.4 * sst(0.58, 0.8, nz2(p[0] * 1.4 + s, p[1] * 0.4, p[2] * 1.4))), 0.98);
      };
    g.at(0, 0, 0, g => bb(g, 3.92, 0.12, 1.9, p => dk(P([p[0], 1, p[2]]), 0.8), { b: 0.02 }));
    g.t(0, 0.12, 0);
    // zadní stěna, bok, stéla s mozaikou
    g.push().t(0.35, 0, -0.76);
    patch(g, 12, 5, (u, v) => [(u - 0.5) * 3.1, v * 2.3, 0.08], P, { flat: true });
    g.push().ry(PI);
    patch(g, 12, 5, (u, v) => [(u - 0.5) * 3.1, v * 2.3, 0.08], P, { flat: true });
    g.pop();
    g.pop();
    q4(g, [1.9, 0, -0.68], [1.9, 0, -0.84], [1.9, 2.3, -0.84], [1.9, 2.3, -0.68], P([1.9, 0.5, 0]));
    for (const sd of [1, -1])
      patch(g, 5, 5, (u, v) => [1.82 + sd * 0.08, v * 2.3, sd * (0.5 - u) * lp(1.3, 0.8, v) - 0.1 - 0.12 * v], P, { flat: true });
    {
      const e = (v: number): V3[] => {
        const z = 0.5 * lp(1.3, 0.8, v) - 0.1 - 0.12 * v;
        return [
          [1.74, v * 2.3, z],
          [1.9, v * 2.3, z]
        ];
      };
      const a = e(0),
        b = e(1);
      q4(g, a[0], a[1], b[1], b[0], P(a[0]), P(a[1]), P(b[1]), P(b[0]));
    }
    const N = 13,
      M = 30,
      W = 1.16,
      H = 2.72,
      bl = ['#2f5a70', '#37687c', '#2a4d63', '#41748a'],
      night = r.ch(0.5),
      cx = 6;
    const pic = (i: number, k: number): Cl | null => {
      if (r() < 0.06 || (o.broken && r() < 0.16)) return null;
      if (i == 0 || i == N - 1 || k == 0 || k == M - 1) return (i + k) % 2 ? '#b9a878' : '#8f7f58';
      const x = Math.abs(i - cx);
      if (night) {
        // raketa nad planetou
        if (k > 9 && k < 22 && x < (k > 18 ? (22 - k > 2 ? 2 : 1) : 2))
          return k > 18 ? '#b23a2c' : k == 15 && x == 0 ? '#2a3d4a' : x == 1 ? '#a9a596' : '#d2ccb8';
        if (k > 8 && k < 13 && x == 2) return '#b23a2c';
        if (k > 4 && k < 10 && x <= (k > 7 ? 1 : 0)) return k > 7 ? '#e0a13a' : '#c8622c';
        if (k < 5) {
          const q = k - Math.floor(3.4 - x * x * 0.09);
          return q <= 0 ? r.pick(['#8a5a2e', '#a5702f', '#96662f']) : bl[2];
        }
        if ((i * 7 + k * 11) % 23 == 0) return '#d8c67a';
        return dk(r.pick(bl), 0.7 + k * 0.012);
      }
      const dx = i - cx,
        dy = k - 18,
        d = Math.hypot(dx, dy);
      if (d < 3.1) return r.pick(['#d2a33a', '#c8923a', '#dcb552']);
      const a = Math.atan2(dy, dx);
      if (d < 6.2 && k > 9 && Math.cos(a * 8) > 0.25) return r.pick(['#b8502c', '#c4682f']);
      if (k < 9) {
        const w = 5 + Math.round(Math.sin(i * 1.1) * 1.4);
        return k < w ? r.pick(k < w - 2 ? ['#3a6a4c', '#467a55'] : ['#2f7a86', '#3a8a94']) : r.pick(['#c9c0a2', '#bdb394']);
      }
      return r.pick(['#c9c0a2', '#bdb394', '#d0c8ae']);
    };
    g.push().t(-1.3, 0, 0.52);
    g.at(0, 0, -0.11, g => bb(g, W + 0.08, H + 0.1, 0.2, P, { b: 0.02 }));
    tiles(g, N, M, (u, v) => [(u - 0.5) * W, 0.04 + v * H, -0.004], pic, { j: 0.12 });
    g.pop();
    // lomená střecha
    const n = 7,
      z0 = -0.92,
      z1 = 0.82,
      ty = (i: number) => 2.36 + (i % 2 ? 0.2 : 0);
    for (let i = 0; i < n; i++) {
      const x0 = -0.95 + i * 0.43,
        x1 = x0 + 0.43,
        a = ty(i),
        b = ty(i + 1),
        t = 0.09,
        R = (p: V3) => dk(P([p[0], 2, p[2]]), 0.95);
      pn(g, [x0, a + t, z1], [x1, b + t, z1], [x1, b + t, z0], [x0, a + t, z0], 1, 4, R);
      pn(g, [x0, a, z1], [x1, b, z1], [x1, b + t, z1], [x0, a + t, z1], 1, 1, p => dk(P(p), 0.9));
      if (!i) q4(g, [x0, a, z0], [x0, a, z1], [x0, a + t, z1], [x0, a + t, z0], CONC);
      if (i == n - 1) q4(g, [x1, b, z1], [x1, b, z0], [x1, b + t, z0], [x1, b + t, z1], dk(CONC, 0.9));
      pn(g, [x0, a, z0], [x1, b, z0], [x1, b, z1], [x0, a, z1], 1, 1, dk(CONC, 0.3));
    }
    // lavice, koš, tabulka „А“
    g.at(0.45, 0, -0.42, g => {
      for (const x of [-0.8, 0.8]) g.at(x, 0, 0, g => bb(g, 0.14, 0.4, 0.34, CONC, { b: 0.015 }));
      for (let i = 0; i < 3; i++)
        if (!(o.broken && i == 1)) g.at(0, 0.4, 0.12 - i * 0.12, g => plank(g, r, 1.95, 0.04, 0.105, ['#8a6a44', '#7a5c3c', '#94744c'][i]));
    });
    g.at(1.45, 0, -0.35, g => {
      g.lathe(
        [
          [0.1, 0],
          [0.13, 0.36]
        ],
        hx(worn('#5a6b4a', 0.4)([1, 1, 1])),
        { seg: 8, open: true }
      );
      g.at(0, 0.3, 0, g => blob(g, 0.1, 0.06, 0.1, '#8f8a78', { seg: 6, n: 3, amp: 0.4 }));
    });
    g.push().t(1.66, 0, 0.82).rz(r.f(-0.05, 0.03));
    g.cyl(0.025, 0.025, 2.35, hx(STEEL), { seg: 6 });
    g.t(0, 2.0, 0.035);
    q4(g, [-0.22, 0, 0], [0.22, 0, 0], [0.22, 0.48, 0], [-0.22, 0.48, 0], '#c2a23c', '#b8963a', '#cdb04a');
    q4(g, [0.22, 0, -0.01], [-0.22, 0, -0.01], [-0.22, 0.48, -0.01], [0.22, 0.48, -0.01], '#5a564c');
    g.at(0, 0.13, 0.006, g => txt(g, 'А', 0.27, '#23201d', { t: 0.05 }));
    g.pop();
    g.at(1.66, 0, 0.82, g => bb(g, 0.2, 0.06, 0.2, CONC));
    for (let i = 0; i < 5; i++) {
      g.push()
        .t(r.f(-0.5, 1.6), 0.008 + i * 0.002, r.f(-0.2, 0.8))
        .ry(r() * 6)
        .rx(-PI / 2);
      q4(g, [-0.1, -0.07, 0], [0.1, -0.07, 0], [0.1, 0.07, 0], [-0.1, 0.07, 0], r.pick(['#a8a28c', '#8f8a78', '#7a4436']));
      g.pop();
    }
  },
  budka(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#94382c', '#8b7c4a', '#4f6c7c']),
      P = worn(c, 0.26, { s, low: 0.5 }),
      W = 0.43,
      H = 2.12;
    g.at(0, 0, 0, g => bb(g, 0.98, 0.09, 0.98, dk(CONC, 0.85), { b: 0.02 }));
    g.push().t(0, 0.09, 0).rz(r.f(-0.02, 0.02)).rx(r.f(-0.02, 0.02));
    for (const x of [-W, W]) for (const z of [-W, W]) g.at(x, 0, z, g => bb(g, 0.07, H, 0.07, P, { b: 0.01 }));
    // stěny: dole plech, nahoře tabulky skla (jen zbytky)
    const wall = (a: number, door: boolean) => {
      g.push().ry(a);
      if (door) {
        g.t(-W, 0, W).ry(-r.f(0.7, 1.2)).t(W, 0, 0);
      } else g.t(0, 0, W);
      const w = W * 2 - 0.06;
      g.at(0, 0.03, 0, g => bb(g, w, 0.62, 0.025, P, { b: 0.006 }));
      for (const y of [0.65, 1.14, 1.62, 2.03]) g.at(0, y, 0, g => bb(g, w, 0.045, 0.035, P, { b: 0.005 }));
      if (door) {
        for (const x of [-w / 2, w / 2]) g.at(x, 0, 0, g => bb(g, 0.05, H - 0.04, 0.035, P, { b: 0.006 }));
        g.at(w / 2 - 0.06, 1.0, 0.03, g => g.box(0.03, 0.2, 0.04, '#9a978c'));
      }
      for (const y of [0.69, 1.18, 1.66])
        for (const f of [1, -1]) {
          const h = 0.44,
            k = hs(Math.round(y * 9), Math.round(a * 5), Math.floor(s));
          if (k < 0.3) {
            if (f > 0)
              q4(g, [-w / 2, y, 0], [w / 2, y, 0], [w / 2, y + h * 0.85, 0], [-w / 2, y + h * 0.85, 0], '#4a5c60', '#55686c', '#a3b1ae', '#7b8b8b');
            else q4(g, [w / 2, y, 0], [-w / 2, y, 0], [-w / 2, y + h * 0.85, 0], [w / 2, y + h * 0.85, 0], '#3c4a4d', '#3c4a4d', '#7b8b8b');
          } else if (f > 0)
            for (let i = 0; i < 3; i++) {
              const x = lp(-w / 2, w / 2 - 0.18, hs(i, Math.round(y * 9), 3)),
                q = 0.08 + 0.2 * hs(i, 7, Math.round(y * 9));
              t3(g, [x, y, 0], [x + 0.18, y, 0], [x + 0.05, y + q, 0], '#93a5a6');
            }
        }
      g.pop();
    };
    wall(PI, false);
    wall(PI / 2, false);
    wall(-PI / 2, false);
    wall(0, true);
    pn(g, [-W, 0.04, -W + 0.03], [W, 0.04, -W + 0.03], [W, 2.05, -W + 0.03], [-W, 2.05, -W + 0.03], 3, 5, p => dk(P(p), 0.55));
    // automat a visící sluchátko
    g.at(0.02, 1.05, -W + 0.13, g => {
      bb(g, 0.32, 0.5, 0.17, worn('#7f8580', 0.15, { s }), { b: 0.015 });
      g.at(-0.02, 0.24, 0.09, g => {
        disc(g, 0.095, '#24221f', { seg: 10 });
        g.t(0, 0, 0.004);
        disc(g, 0.05, '#b3ada0', { seg: 8 });
      });
      g.at(0.09, 0.4, 0.09, g => g.box(0.05, 0.025, 0.01, '#1a1816'));
      g.at(-0.02, 0.03, 0.09, g => g.box(0.1, 0.06, 0.01, '#2c2926'));
      g.at(-0.18, 0.3, 0.04, g => g.box(0.03, 0.08, 0.05, '#2c2926'));
    });
    pipe(
      g,
      crv(
        [
          [-0.16, 1.1, -W + 0.2],
          [-0.2, 0.75, -W + 0.26],
          [-0.12, 0.5, -W + 0.3],
          [-0.17, 0.72, -W + 0.33]
        ],
        8
      ),
      0.009,
      '#1f1d1b',
      { seg: 3 }
    );
    g.push()
      .t(-0.17, 0.66, -W + 0.34)
      .rz(0.3);
    g.box(0.035, 0.2, 0.035, '#1b1917');
    for (const y of [0, 0.17]) g.at(0, y, 0.015, g => g.box(0.05, 0.045, 0.06, '#1b1917'));
    g.pop();
    g.at(0, H - 0.03, 0, g => {
      bb(g, 0.98, 0.2, 0.98, P, { b: 0.02, top: worn('#6a6458', 0.3, { s }) });
      for (const a of [0, PI / 2]) (g.push().ry(a).t(0, 0.055, 0.494), txt(g, 'ТЕЛЕФОН', 0.095, '#d6d0ba', { t: 0.018 }), g.pop());
      g.at(0, 0.2, 0, g => bb(g, 0.8, 0.06, 0.8, P, { b: 0.03 }));
    });
    g.pop();
    g.at(0.1, 0.095, 0.25, g => {
      g.ry(0.5);
      g.box(0.3, 0.05, 0.2, '#a49a7c');
    });
  },
  socha(g, r, o) {
    const s = r.f(0, 40),
      gran = (p: V3) =>
        dk(mx(worn('#77706a', 0.02, { s, dirt: 0.3 })(p), '#40392f', 0.4 * sst(0.55, 0.8, nz2(p[0] * 2 + s, p[1] * 0.7, p[2] * 2))), 1);
    bb(g, 2.7, 0.22, 2.7, gran, { b: 0.03 });
    g.at(0, 0.22, 0, g => bb(g, 2.05, 0.22, 2.05, gran, { b: 0.03 }));
    g.t(0, 0.44, 0);
    const met = (c: Cl, pat: Cl) => (p: V3) => {
      const n = nz2(p[0] * 2.6 + s, p[1] * 1.1, p[2] * 2.6);
      return dk(mx(c, pat, sst(0.46, 0.72, n)), 0.72 + 0.5 * nz(p[0] * 5, p[1] * 5 + s, p[2] * 5));
    };
    if (r.seed % 2) {
      // kosmonaut se Sputnikem
      patch(
        g,
        4,
        1,
        (u, v) => {
          const a = -u * TAU + PI / 4,
            q = lp(0.98, 0.8, v);
          return [Math.cos(a) * q, v * 1.35, Math.sin(a) * q];
        },
        gran,
        { wrap: true, flat: true }
      );
      g.at(0, 1.35, 0, g => bb(g, 1.3, 0.14, 1.3, gran, { b: 0.03 }));
      g.push().t(0, 0.82, 0.63).rx(-0.095);
      star(g, 0.26, '#8f3a2e');
      g.pop();
      g.push().t(0, 0.22, 0.688).rx(-0.095);
      txt(g, 'КОСМОС', 0.16, '#b9a878', { t: 0.03 });
      g.pop();
      const M = met('#66705f', '#8fae96');
      g.push().t(0, 1.49, 0).s(0.93);
      const LP = (pts: V3[], R: number[], sg = 9) =>
        pipe(
          g,
          crv(pts, (pts.length - 1) * 2),
          Array.from({ length: (pts.length - 1) * 2 + 1 }, (_, i) => lp(R[Math.floor(i / 2)], R[Math.min(R.length - 1, Math.ceil(i / 2))], 0.5)),
          M,
          { seg: sg, cap: true }
        );
      for (const x of [-1, 1]) {
        g.at(x * 0.27, 0.15, 0.1, g => blob(g, 0.19, 0.17, 0.36, M, { seg: 9, n: 5, pow: 0.75 }));
        LP(
          [
            [x * 0.26, 0.18, 0],
            [x * 0.28, 0.95, 0.05],
            [x * 0.2, 1.85, 0]
          ],
          [0.19, 0.2, 0.27]
        );
        g.at(x * 0.27, 0.42, 0, g =>
          g.lathe(
            [
              [0.2, 0],
              [0.24, 0.05],
              [0.2, 0.1]
            ],
            '#4d544c',
            { seg: 9 },
            false
          )
        );
      }
      g.push().s(1, 1, 0.74);
      LP(
        [
          [0, 1.7, 0],
          [0, 2.1, 0],
          [0, 2.65, 0],
          [0, 3.05, 0]
        ],
        [0.42, 0.44, 0.53, 0.36],
        12
      );
      g.pop();
      g.at(0, 2.0, 0, g => {
        g.s(1, 1, 0.76);
        g.lathe(
          [
            [0.45, 0],
            [0.5, 0.05],
            [0.45, 0.1]
          ],
          '#454b43',
          { seg: 12 },
          false
        );
      });
      g.at(0, 2.35, 0.3, g => {
        bb(g, 0.3, 0.2, 0.14, M, { b: 0.03 });
      });
      g.at(0, 2.2, -0.42, g => bb(g, 0.62, 0.8, 0.24, M, { b: 0.06 }));
      g.at(0, 3.08, 0, g =>
        g.lathe(
          [
            [0.3, 0],
            [0.36, 0.04],
            [0.36, 0.1],
            [0.3, 0.14]
          ],
          '#454b43',
          { seg: 12 },
          false
        )
      );
      g.at(0, 3.52, 0, g => blob(g, 0.4, 0.42, 0.4, M, { seg: 12, n: 8 }));
      g.push().t(0, 3.53, 0.05).rx(-0.2);
      const VZ = (u: number, v: number, k = 1): V3 => {
        const X = (u * 2 - 1) * Math.sqrt(1 - 0.3 * (v * 2 - 1) ** 2),
          Y = (v * 2 - 1) * Math.sqrt(1 - 0.3 * (u * 2 - 1) ** 2),
          a = X * 0.98 * k,
          b = Y * 0.62 * k;
        return [Math.sin(a) * Math.cos(b) * 0.39, Math.sin(b) * 0.39, Math.cos(a) * Math.cos(b) * 0.39];
      };
      patch(
        g,
        8,
        5,
        (u, v) => VZ(u, v),
        (p, u, v) =>
          mx(mx('#3a2c18', '#b08a42', sst(0.1, 0.9, v * 0.75 + (1 - u) * 0.3)), '#f0dca0', sst(0.16, 0.04, Math.hypot(u - 0.3, (v - 0.72) * 1.2)))
      );
      pipe(
        g,
        Array.from({ length: 21 }, (_, i) => {
          const a = (i / 20) * TAU,
            X = Math.cos(a),
            Y = Math.sin(a),
            m = Math.max(Math.abs(X), Math.abs(Y));
          return VZ(X / m / 2 + 0.5, Y / m / 2 + 0.5, 1.03);
        }),
        0.022,
        '#8a9a86',
        { seg: 4 }
      );
      g.pop();
      g.push().t(0, 3.865, 0.2).rx(-1.02);
      txt(g, 'СССР', 0.1, '#a33a2c', { t: 0.024 });
      g.pop();
      const lost = o.broken;
      if (lost) {
        LP(
          [
            [0.42, 2.85, 0],
            [0.6, 2.95, 0.02]
          ],
          [0.2, 0.17],
          8
        );
        for (let i = 0; i < 3; i++)
          pipe(
            g,
            [
              [0.6, 2.95, 0.02],
              [0.75 + i * 0.06, 3.1 + i * 0.08, 0.05 - i * 0.08]
            ],
            0.014,
            '#6b3a20',
            { seg: 3 }
          );
      } else {
        LP(
          [
            [0.4, 2.82, 0],
            [0.72, 3.2, 0.08],
            [0.86, 3.9, 0.16]
          ],
          [0.2, 0.17, 0.13],
          8
        );
        g.at(0.87, 4.0, 0.17, g => blob(g, 0.13, 0.13, 0.13, M, { seg: 7, n: 4 }));
        g.at(0.88, 4.3, 0.18, g => {
          blob(g, 0.21, 0.21, 0.21, met('#8d9088', '#a9b0a4'), { seg: 10, n: 7 });
          for (const [a, b] of [
            [0.4, 0.3],
            [-0.3, 0.5],
            [0.35, -0.4],
            [-0.35, -0.25]
          ])
            pipe(
              g,
              [
                [a * 0.3, 0.0, b * 0.3],
                [a * 1.4, -0.75, b * 1.4 - 0.3]
              ],
              0.014,
              '#8d9088',
              { seg: 4 }
            );
        });
      }
      LP(
        [
          [-0.42, 2.82, 0],
          [-0.7, 2.3, 0.04],
          [-0.66, 1.75, 0.2]
        ],
        [0.2, 0.17, 0.13],
        8
      );
      g.at(-0.65, 1.63, 0.23, g => blob(g, 0.12, 0.15, 0.13, M, { seg: 7, n: 4 }));
      pipe(
        g,
        crv(
          [
            [0.12, 2.45, 0.36],
            [0.42, 2.3, 0.4],
            [0.5, 2.0, 0.1],
            [0.3, 2.3, -0.4]
          ],
          8
        ),
        0.04,
        '#454b43',
        { seg: 5 }
      );
      g.pop();
    } else {
      // raketa na titanové stopě
      bb(g, 1.25, 0.8, 1.25, gran, { b: 0.03 });
      g.push().t(0, 0.4, 0.63);
      txt(g, 'КОСМОС', 0.17, '#b9a878', { t: 0.032 });
      g.pop();
      const T = met('#8b9091', '#6f6a5c'),
        P = crv(
          [
            [-0.28, 0.75, 0],
            [-0.22, 1.7, 0],
            [0.0, 2.8, 0],
            [0.42, 3.9, 0],
            [0.72, 4.45, 0]
          ],
          10
        );
      g.push();
      g.s(1, 1, 0.7);
      pipe(
        g,
        P,
        P.map((_, i) => lp(0.62, 0.13, (i / 10) ** 0.7)),
        T,
        { seg: 6, cap: true }
      );
      for (const z of [-0.36, 0.36])
        pipe(
          g,
          P.slice(0, 7).map(([x, y], i) => [x - 0.22, y * 0.86 + 0.1, z * (1 - i * 0.08) * 1.3] as V3),
          Array.from({ length: 7 }, (_, i) => lp(0.24, 0.02, i / 6)),
          T,
          { seg: 5 }
        );
      g.pop();
      g.push().t(0.76, 4.36, 0).rz(-0.5);
      if (o.broken) g.rz(-0.9);
      g.lathe(
        [
          [0.12, 0],
          [0.17, 0.1],
          [0.18, 0.5],
          [0.14, 0.82],
          [0.06, 1.06],
          [0, 1.16]
        ],
        hx('#9a4236'),
        { seg: 9, ao: 0.3 },
        false
      );
      for (let i = 0; i < 4; i++) {
        g.push().ry((i * PI) / 2);
        for (const f of [0, 1])
          (ext(
            g.push().ry(f * PI),
            f
              ? [
                  [-0.16, 0.05],
                  [-0.16, 0.4],
                  [-0.36, -0.1]
                ]
              : [
                  [0.16, 0.05],
                  [0.36, -0.1],
                  [0.16, 0.4]
                ],
            0.012,
            '#b9b3a2',
            '#7a766a',
            { back: false }
          ),
            g.pop());
        g.pop();
      }
      g.pop();
      g.push().t(0.1, 3.1, 0).rz(-0.45).rx(0.25);
      pipe(
        g,
        Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * TAU) * 1.05, 0, Math.sin((i / 20) * TAU) * 1.05] as V3),
        0.035,
        T,
        { seg: 5 }
      );
      g.at(1.05, 0, 0, g => blob(g, 0.11, 0.11, 0.11, '#8f3a2e', { seg: 7, n: 5 }));
      g.pop();
    }
    for (let i = 0; i < 4; i++) {
      g.push()
        .t(r.f(-0.7, 0.7), i % 2 ? 0 : -0.22, r.f(1.05, 1.25))
        .ry(r() * 6);
      pipe(
        g,
        [
          [-0.12, 0.03, 0],
          [0.12, 0.03, 0.02]
        ],
        0.008,
        '#4c5a3a',
        { seg: 3 }
      );
      g.at(0.13, 0.03, 0.02, g => blob(g, 0.03, 0.03, 0.03, '#8f3a35', { seg: 5, n: 3 }));
      g.pop();
    }
  },
  kvas(g, r, o) {
    const s = r.f(0, 40),
      R = 0.58,
      Y = 1.12,
      L = 0.92,
      P = worn('#c49a34', 0.24, { s, f: 3.2 }),
      sh = (p: V3) => dk(P(p), lp(0.62, 1.08, (p[1] - Y + R) / R / 2));
    g.push().rz(o.broken ? -0.09 : r.f(-0.015, 0.015));
    const pr: V2[] = [
      [0, -L - 0.2],
      [0.3, -L - 0.17],
      [0.5, -L - 0.08],
      [R, -L + 0.04],
      [R, -0.3],
      [R, 0.3],
      [R, L - 0.04],
      [0.5, L + 0.08],
      [0.3, L + 0.17],
      [0, L + 0.2]
    ];
    patch(
      g,
      16,
      9,
      (u, v) => {
        const [q, x] = pr[Math.round(v * 9)],
          a = u * TAU;
        return [x, Y + Math.sin(a) * q, Math.cos(a) * q];
      },
      sh,
      { wrap: true, flip: true }
    );
    for (const x of [-L + 0.05, -0.3, 0.3, L - 0.05])
      pipe(
        g,
        Array.from({ length: 17 }, (_, i) => [x, Y + Math.sin((i / 16) * TAU) * (R + 0.004), Math.cos((i / 16) * TAU) * (R + 0.004)] as V3),
        0.015,
        dk('#c49a34', 0.7),
        { seg: 3 }
      );
    for (const f of [0, 1])
      (g
        .push()
        .ry(f * PI)
        .t(0, Y, 0)
        .rx(-0.3)
        .t(0, -0.19, R + 0.006),
        txt(g, 'КВАС', 0.38, '#7c2a1e', { t: 0.08 }),
        g.pop());
    g.at(-0.1, Y + R - 0.02, 0, g => {
      g.cyl(0.2, 0.22, 0.1, hx('#a98430'), { seg: 9 });
      g.at(0, 0.1, 0, g => bb(g, 0.3, 0.03, 0.06, STEEL));
    });
    // podvozek, oj, kola
    for (const z of [-0.42, 0.42]) g.at(0, 0.44, z, g => bb(g, 2.2, 0.1, 0.08, '#3c3833'));
    for (const x of [-0.7, 0.7]) for (const z of [-0.42, 0.42]) g.at(x, 0.5, z, g => bb(g, 0.1, 0.24, 0.12, '#3c3833'));
    for (const z of [-0.42, 0.42])
      pipe(
        g,
        [
          [1.05, 0.48, z],
          [1.42, 0.46, 0]
        ],
        0.035,
        '#3c3833',
        { seg: 5 }
      );
    g.at(1.42, 0.42, 0, g => bb(g, 0.12, 0.08, 0.1, '#2c2926'));
    pipe(
      g,
      [
        [1.25, 0.5, 0],
        [1.25, 0, 0.02]
      ],
      0.025,
      STEEL,
      { seg: 5 }
    );
    g.at(1.25, 0, 0.02, g => g.cyl(0.07, 0.07, 0.03, STEEL, { seg: 7 }));
    for (const z of [-1, 1]) {
      g.push().t(-0.12, 0.31, z * 0.68);
      if (z < 0) g.ry(PI);
      if (o.broken && z > 0) {
        g.t(0, 0, -0.1);
        g.push().rx(PI / 2);
        g.cyl(0.1, 0.1, 0.1, '#5a3a26', { seg: 8 });
        g.pop();
      } else tyre(g, 0.31, 0.17, '#a08a4a', { seg: 14 });
      g.pop();
      patch(
        g,
        7,
        1,
        (u, v) => {
          const a = u * PI;
          return [-0.12 + Math.cos(a) * 0.39, 0.33 + Math.sin(a) * 0.36, z * (0.56 + v * 0.24)];
        },
        P,
        { flip: z > 0 }
      );
      patch(
        g,
        7,
        1,
        (u, v) => {
          const a = u * PI;
          return [-0.12 + Math.cos(a) * 0.38, 0.33 + Math.sin(a) * 0.35, z * (0.56 + v * 0.24)];
        },
        '#2a2622',
        { flip: z < 0 }
      );
    }
    // výčep vzadu a cena
    g.at(-1.2, 0.62, 0, g => {
      bb(g, 0.26, 0.42, 0.6, worn('#a3a49c', 0.2, { s }), { b: 0.02 });
      g.at(-0.18, 0.06, 0, g => bb(g, 0.2, 0.04, 0.56, '#8f9088'));
      for (const z of [-0.12, 0.12]) {
        pipe(
          g,
          [
            [-0.13, 0.34, z],
            [-0.22, 0.34, z],
            [-0.22, 0.26, z]
          ],
          0.016,
          '#b09a5c',
          { seg: 5 }
        );
      }
      g.at(-0.2, 0.1, 0.15, g => {
        g.lathe(
          [
            [0.035, 0],
            [0.04, 0.11]
          ],
          '#9fb0ae',
          { seg: 7, open: true }
        );
      });
    });
    g.push().t(0.62, 1.53, 0.44).rx(-0.62);
    g.box(0.4, 0.2, 0.012, '#cfc9b6', { ao: 0 });
    g.at(0, 0.045, 0.008, g => txt(g, '3 КОП', 0.1, '#33291f', { t: 0.018 }));
    g.pop();
    g.pop();
    g.at(-1.0, 0, 0.72, g => {
      g.push();
      if (r.ch(0.5)) g.t(0, 0.15, 0).rz(1.45);
      g.at(0, 0.38, 0, g => g.cyl(0.16, 0.16, 0.035, '#8a6a44', { seg: 9 }));
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3;
        pipe(
          g,
          [
            [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16],
            [Math.cos(a) * 0.1, 0.38, Math.sin(a) * 0.1]
          ],
          0.016,
          '#6a4c30',
          { seg: 4 }
        );
      }
      g.pop();
    });
  },
  stan(g, r, o) {
    const s = r.f(0, 40),
      [c1, c2] = r.pick([
        ['#93413a', '#b9ad92'],
        ['#4a6474', '#b9ad92'],
        ['#5b6444', '#6d7352'],
        ['#7a5b34', '#a8925c']
      ]),
      dy = (u: number, v: number) => -0.13 * Math.sin(u * PI) * Math.sin(v * PI) - 0.05 * nz(u * 5 + s, v * 4),
      W = 1.42;
    for (const [x, z, h] of [
      [-W, 0.88, 1.95],
      [W, 0.88, 1.95],
      [-W, -0.88, 1.95],
      [W, -0.88, 1.95],
      [-W, -0.1, 2.5],
      [W, -0.1, 2.5]
    ])
      pipe(
        g,
        [
          [x, 0, z],
          [x + r.f(-0.03, 0.03), h * 0.5, z],
          [x, h, z]
        ],
        0.026,
        worn('#77736a', 0.4, { s }),
        { seg: 5 }
      );
    pipe(
      g,
      [
        [-W, 2.48, -0.1],
        [0, 2.4, -0.1],
        [W, 2.48, -0.1]
      ],
      0.024,
      STEEL,
      { seg: 5 }
    );
    const N = 12,
      stripe = (i: number, k: number): Cl => {
        if (o.broken && hs(i, k, 7) < 0.16) return null as any;
        const c = i % 2 ? c2 : c1;
        return dk(mx(c, '#3f3828', 0.55 * sst(0.5, 0.8, nz2(i * 0.5 + s, k * 0.8))), 0.9 + 0.2 * hs(i, k, 3));
      };
    const roof = (z0: number, y0: number, z1: number, y1: number) => {
      tiles(g, N, 5, (u, v) => [(u - 0.5) * 2 * (W + 0.08), lp(y0, y1, v) + dy(u, v), lp(z0, z1, v)], stripe, { j: 0.03 });
      tiles(
        g,
        6,
        2,
        (u, v) => [(0.5 - u) * 2 * (W + 0.08), lp(y0, y1, v) + dy(1 - u, v) - 0.02, lp(z0, z1, v)],
        () => dk(mx(c1, c2, 0.4), 0.36),
        { j: 0.02 }
      );
    };
    roof(0.98, 1.92, -0.1, 2.5);
    g.push().ry(PI);
    roof(0.98, 1.92, 0.1, 2.5);
    g.pop();
    tiles(g, N, 1, (u, v) => [(u - 0.5) * 2 * (W + 0.08), 1.92 - (1 - v) * (0.2 + 0.03 * Math.cos(u * N * PI)), 1.0], stripe, { both: true }); // volán
    // zadní plachta a bok
    patch(
      g,
      12,
      4,
      (u, v) => [(u - 0.5) * 2 * W, v * 1.92, -0.9 + 0.04 * Math.sin(u * 21 + s) * (1 - v)],
      (p, u, v) => dk(mx(c1, '#3a3428', 0.35 + 0.3 * nz(u * 6 + s, v * 3)), 0.75 + 0.3 * v + 0.16 * Math.sin(u * 21 + s)),
      { both: true }
    );
    patch(
      g,
      7,
      4,
      (u, v) => [-W - 0.02 + 0.04 * Math.sin(u * 14 + s) * (1 - v), v * 1.95, -0.88 + u * lp(0.9, 1.72, v)],
      (p, u, v) => dk(mx(c1, '#3a3428', 0.3), 0.75 + 0.3 * v + 0.16 * Math.sin(u * 14 + s)),
      { both: true }
    );
    g.at(0.1, 0, 0.42, g => wares(g, r, 2.2, 0.62, false, [0.6]));
    for (let i = 0; i < 4; i++) {
      const x = -0.9 + i * 0.55;
      pipe(
        g,
        [
          [x, 1.9, 0.86],
          [x, 1.62, 0.86]
        ],
        0.006,
        '#2a2622',
        { seg: 3 }
      );
      g.at(x, 1.62, 0.86, g => {
        const k = r.int(0, 3);
        if (k == 0)
          for (let j = 0; j < 3; j++)
            (g
              .push()
              .rz(-0.3 + j * 0.3)
              .t(0, -0.26, 0),
              g.lathe(
                [
                  [0.0, 0],
                  [0.022, 0.03],
                  [0.022, 0.22],
                  [0, 0.26]
                ],
                '#7c3a2c',
                { seg: 5 },
                false
              ),
              g.pop());
        else if (k == 1) {
          g.t(0, -0.2, 0);
          g.lathe(
            [
              [0.0, 0],
              [0.07, 0.02],
              [0.08, 0.1],
              [0.02, 0.13],
              [0.0, 0.2]
            ],
            '#a8893e',
            { seg: 7 },
            false
          );
        } else if (k == 2) {
          g.t(0, -0.24, 0);
          bb(g, 0.12, 0.24, 0.08, '#4a4438', { b: 0.02 });
          g.at(0.02, 0, 0.06, g => bb(g, 0.1, 0.07, 0.16, '#3a342c', { b: 0.02 }));
        } else {
          g.t(0, -0.14, 0);
          g.push().rx(PI / 2);
          g.lathe(
            [
              [0.0, 0],
              [0.1, 0.0],
              [0.12, 0.05]
            ],
            '#55534c',
            { seg: 8 },
            false
          );
          g.pop();
        }
      });
    }
    g.at(-1.0, 0, 0.1, g => {
      g.ry(0.3);
      bb(g, 0.45, 0.32, 0.4, '#7a6040', { b: 0.01 });
    });
  },
  stanek: (g, r) => {
    g.push().t(0, 0, -0.02);
    wares(g, r, 1.8, 0.74, true);
    g.pop();
    g.at(-0.72, 0, 0.32, g => {
      g.ry(0.4);
      bb(g, 0.4, 0.26, 0.3, '#7d6444', { b: 0.01 });
    });
  },
  pytle(g, r, o) {
    const s = r.f(0, 40),
      R: [number, number, number][] = o.broken
        ? [
            [4, 0.02, 0.14],
            [3, 0, -0.16],
            [3, 0.1, 0],
            [2, -0.4, 0]
          ]
        : [
            [4, 0.02, 0.14],
            [4, -0.06, -0.16],
            [4, -0.07, 0.0],
            [4, 0.08, -0.02],
            [3, -0.1, 0.0],
            [3, 0.14, -0.02]
          ],
      lv = o.broken ? [0, 0, 1, 2] : [0, 0, 1, 2, 3, 4];
    R.forEach(([n, dx, dz], k) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.47 + dx + r.f(-0.015, 0.015);
        g.push()
          .t(x, 0.088 + lv[k] * 0.15, dz + x * x * 0.1 + r.f(-0.02, 0.02))
          .ry(-x * 0.2 + r.f(-0.08, 0.08))
          .rz(r.f(-0.05, 0.05));
        sack(g, r, s + k * 5 + i);
        g.pop();
      }
    });
    g.push().t(0.5, 0.088, 0.4).ry(0.4);
    sack(g, r, s + 41);
    g.pop();
    if (r.ch(0.45))
      (g
        .push()
        .t(-0.12, 0.088 + lv.at(-1)! * 0.15 + 0.06, -0.02)
        .rx(-0.1)
        .ry(r() * 3),
        patch(
          g,
          10,
          4,
          (u, v) => {
            const a = -u * TAU,
              b = (v * PI) / 2;
            return [
              Math.cos(a) * Math.cos(b) * 0.15 * (v < 0.1 ? 1.12 : 1),
              Math.sin(b) * 0.15,
              Math.sin(a) * Math.cos(b) * 0.17 * (v < 0.1 ? 1.12 : 1)
            ];
          },
          worn('#4b5238', 0.2, { s }),
          { wrap: true }
        ),
        g.pop());
    g.at(-0.7, 0, 0.36, g => mound(g, 0.2, 0.13, 0.05, '#8f7a50', { s, seg: 8, n: 2 }));
  },
  jezek(g, r, o) {
    const s = r.f(0, 40),
      P = worn('#5c5347', 0.55, { s, low: 0.4 }),
      L = 0.82,
      a = 0.73;
    g.push().t(0, 0.62, 0).ry(r.f(-0.3, 0.3));
    for (let i = 0; i < 3; i++) {
      g.push()
        .ry((i * TAU) / 3)
        .rz(a)
        .t(0, -L, 0.055);
      const q = (p: V3) => {
        const c = P([p[0] + i * 3, p[1], p[2]]);
        return Math.floor(p[1] / 0.27) % 2 && p[1] > 1.05 ? mx(c, '#b9ad92', 0.45) : c;
      };
      const n = 5,
        h = (L * 2) / n;
      for (let k = 0; k < n; k++)
        for (const [w, d, x] of [
          [0.018, 0.1, 0],
          [0.1, 0.018, -0.05],
          [0.1, 0.018, 0.05]
        ])
          g.at(0, k * h, x, g => {
            const c = hx(q([0, k * h + 0.1, x]));
            g.box(w, h, d, c, { ao: 0, j: 0.08 });
          });
      g.pop();
    }
    for (let i = 0; i < 3; i++) {
      g.push()
        .ry((i * TAU) / 3 + 0.5)
        .rx(0.4)
        .t(0, -0.14, 0.06);
      bb(g, 0.26, 0.26, 0.025, P, { b: 0.006 });
      for (const [x, y] of [
        [-0.08, 0.05],
        [0.08, 0.05],
        [-0.08, 0.2],
        [0.08, 0.2]
      ])
        g.at(x, y, 0.015, g => g.box(0.03, 0.03, 0.02, '#3a2c22', { ao: 0 }));
      g.pop();
    }
    g.pop();
    if (r.ch(0.6)) {
      const W: V3[] = [];
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        W.push([lp(-0.5, 0.5, t) + Math.cos(i * 1.7) * 0.13, 0.42 + Math.sin(i * 1.7) * 0.14 + t * 0.1, 0.15 + Math.sin(i * 0.9) * 0.12]);
      }
      pipe(g, W, 0.007, '#6b5a48', { seg: 3 });
    }
  },
  sut_velka(g, r, o) {
    const s = r.f(0, 60);
    const MY = (x: number, z: number) => {
      const q = Math.hypot(x, z) / 1.85;
      return q > 1 ? 0 : 0.72 * (1 - q ** 1.7);
    };
    patch(
      g,
      20,
      7,
      (u, v) => {
        const a = -u * TAU,
          q = 1 - v,
          R = q * 1.9 * (1 + (nz(Math.cos(a) * 1.8 + s, Math.sin(a) * 1.8) - 0.5) * 0.4),
          x = Math.cos(a) * R,
          z = Math.sin(a) * R;
        return [x, v ? MY(x, z) + (nz(x * 4.4 + s, z * 4.4) - 0.45) * 0.3 * Math.min(1, v * 4) : 0, z];
      },
      p => mx(mx('#6a6256', '#453d34', nz2(p[0] * 4 + s, p[2] * 4)), '#8d8373', sst(0.5, 0.75, nz2(p[0] * 7, p[2] * 7 + s)) * 0.8),
      { wrap: true, flat: true, j: 0.12 }
    );
    const wall = r.pick(['#a8955f', '#7f8f78', '#a07a66']),
      wp = (p: V3) => dk(mx(Math.floor(p[0] * 9 + 90) % 2 ? wall : dk(wall, 1.22), '#5a4e3c', 0.5 * nz2(p[0] * 2 + s, p[1] * 2)), 0.95),
      tile = (p: V3) => dk(mx('#9a978a', '#6d675a', nz2(p[0] * 3 + s, p[1] * 3)), 1);
    const S = [
      [-0.55, 0.35, -0.6, 1.7, 1.3, 0.3, -0.9, 0],
      [0.75, 0.2, -0.35, 1.6, 1.4, -0.7, -0.7, 1],
      [-0.15, 0.25, 0.55, 1.6, 1.15, 0.1, -1.05, 1],
      [-1.1, 0.05, 0.5, 1.2, 0.9, 0.9, -1.2, 0],
      [1.05, 0.05, 0.75, 1.1, 0.95, -0.6, -1.25, 1],
      [0.1, 0.65, -0.35, 1.35, 1.05, 1.9, -0.55, 0]
    ];
    for (const [x, y, z, w, h, a, t, k] of S) {
      g.push()
        .t(x + r.f(-0.15, 0.15), y + 0.3, z + r.f(-0.15, 0.15))
        .ry(a + r.f(-0.3, 0.3))
        .rx(t + r.f(-0.15, 0.15));
      const f = k ? tile : wp;
      shard(g, r, w, h, 0.17, f, k ? wp : tile, 5);
      if (k)
        for (let i = 1; i < 5; i++) {
          const u = -w / 2 + (i * w) / 5;
          ln(g, [u, -h * 0.32, 0.004], [u, h * 0.32, 0.004], 0.012, [0, 0, 1], '#5b564b');
          if (i < 4) {
            const q = -h / 2 + (i * h) / 4;
            ln(g, [-w * 0.34, q, 0.004], [w * 0.34, q, 0.004], 0.012, [0, 0, 1], '#5b564b');
          }
        }
      g.pop();
    }
    // co zbylo z bytu: dveře, okenní rám, radiátor
    g.push().t(-1.25, 0.22, -0.75).ry(0.5).rx(-1.1);
    bb(g, 0.75, 1.7, 0.05, worn('#8c866f', 0.15, { s }), { b: 0.01 });
    g.at(0, 0.95, 0.03, g => g.box(0.5, 0.55, 0.01, '#6f6a56', { ao: 0 }));
    g.at(0, 0.2, 0.03, g => g.box(0.5, 0.55, 0.01, '#6f6a56', { ao: 0 }));
    g.pop();
    g.push().t(1.15, 0.3, -1.05).ry(-0.5).rx(-0.75);
    for (const [x, y, w, h] of [
      [0, 0, 1.1, 0.07],
      [0, 0.95, 1.1, 0.07],
      [-0.52, 0, 0.07, 1],
      [0.52, 0, 0.07, 1],
      [0.05, 0, 0.06, 1]
    ])
      g.at(x, y, 0, g => bb(g, w, h, 0.06, '#a39c86', { b: 0.008 }));
    t3(g, [-0.48, 0.07, 0], [-0.05, 0.07, 0], [-0.45, 0.6, 0], '#74868a');
    g.pop();
    if (r.ch(0.7)) {
      g.push().t(0.35, 0.32, 1.35).ry(-0.35).rx(-1.0);
      for (let i = 0; i < 8; i++) g.at(-0.32 + i * 0.09, 0, 0, g => bb(g, 0.065, 0.5, 0.11, worn('#a39c86', 0.4, { s: s + i }), { b: 0.02 }));
      g.pop();
    }
    for (let i = 0; i < 62; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 1.95,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        k = r.f(0.08, 0.24);
      g.push()
        .t(x, MY(x, z) - 0.02, z)
        .ry(r() * TAU)
        .rz(r.f(-0.5, 0.5));
      if (i % 3 == 0) g.box(0.25, 0.07, 0.12, r.pick(['#7a4a38', '#8a5a44', '#6d4030']));
      else chunk(g, k * 1.3, k * 0.7, k, r.pick(['#8a8272', '#6a6256', '#9a907c', '#5a5348']), r);
      g.pop();
    }
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU,
        q = r.f(0.3, 1.3),
        h = 0.9 * (1 - q / 2);
      pipe(
        g,
        crv(
          [
            [Math.cos(a) * q, h * 0.5, Math.sin(a) * q],
            [Math.cos(a) * (q + 0.15), h + r.f(0.2, 0.4), Math.sin(a) * (q + 0.15)],
            [Math.cos(a) * (q + r.f(0.3, 0.6)), h + r.f(0.3, 0.75), Math.sin(a) * (q + 0.3)]
          ],
          4
        ),
        0.012,
        '#6b3a20',
        { seg: 3 }
      );
    }
  },
  panel_lezi(g, r, o) {
    const s = r.f(0, 40),
      W = 2.85,
      H = 1.85,
      c = r.pick([
        ['#8a9a9c', '#a8a89c'],
        ['#b0a27c', '#a39a80'],
        ['#a8a89c', '#8f8c80']
      ]);
    for (const [x, z, h] of [
      [-0.9, -0.55, 0.3],
      [0.9, -0.6, 0.42],
      [0.3, -0.7, 0.4],
      [-0.3, 0.5, 0.1],
      [1.1, 0.4, 0.16]
    ])
      (g
        .push()
        .t(x, 0, z)
        .ry(r() * 3),
        chunk(g, 0.55, h, 0.45, r.pick([CONC, '#7a4a38', '#6a6256']), r),
        g.pop());
    g.push()
      .t(0, 0.38, 0)
      .rz(r.f(-0.05, 0.05))
      .rx(-PI / 2 + 0.19);
    const x0 = -0.35,
      x1 = 0.85,
      y0 = -0.35,
      y1 = 0.55,
      out: V2[] = [
        [-W / 2, -H / 2],
        [W / 2 - 0.45, -H / 2],
        [W / 2 - 0.28, -H / 2 + 0.16],
        [W / 2 - 0.12, -H / 2 + 0.2],
        [W / 2, -H / 2 + 0.42],
        [W / 2, H / 2],
        [-W / 2 + 0.5, H / 2],
        [-W / 2 + 0.32, H / 2 - 0.1],
        [-W / 2 + 0.22, H / 2 - 0.3],
        [-W / 2, H / 2 - 0.42]
      ],
      hole: V2[] = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
      ];
    const f = (p: V3) => dk(mx(c[0], '#5a5346', 0.7 * sst(0.45, 0.75, nz2(p[0] * 2 + s, p[1] * 2))), 0.95);
    ext(g, out, 0.2, f, p => dk(mx('#8a8272', '#5f584c', nz(p[0] * 7 + s, p[1] * 7)), 0.85), { holes: [hole], back: false });
    const nx = 12,
      ny = 8;
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++) {
        const a = -W / 2 + (i * W) / nx,
          b = -H / 2 + (k * H) / ny,
          w = W / nx,
          h = H / ny,
          cx = a + w / 2,
          cy = b + h / 2;
        if (
          (cx > x0 - 0.1 && cx < x1 + 0.1 && cy > y0 - 0.1 && cy < y1 + 0.1) ||
          r.ch(0.14) ||
          (cx > W / 2 - 0.5 && cy < -H / 2 + 0.5) ||
          (cx < -W / 2 + 0.5 && cy > H / 2 - 0.45)
        )
          continue;
        const q = dk(r.pick(c), r.f(0.82, 1.1));
        q4(
          g,
          [a + 0.008, b + 0.008, 0.008],
          [a + w - 0.008, b + 0.008, 0.008],
          [a + w - 0.008, b + h - 0.008, 0.008],
          [a + 0.008, b + h - 0.008, 0.008],
          q,
          q,
          q,
          q,
          0,
          0.05
        );
      }
    for (const [x, y, w, h] of [
      [(x0 + x1) / 2, y0, x1 - x0, 0.06],
      [(x0 + x1) / 2, y1 - 0.06, x1 - x0, 0.06],
      [x0 + 0.03, y0, 0.06, y1 - y0],
      [x1 - 0.03, y0, 0.06, y1 - y0],
      [x0 + 0.5, y0, 0.05, y1 - y0]
    ])
      g.at(x, y, -0.07, g => bb(g, w, h, 0.07, worn('#a8a08a', 0.1, { s }), { b: 0.008 }));
    t3(g, [x0 + 0.06, y0 + 0.06, -0.05], [x0 + 0.46, y0 + 0.06, -0.05], [x0 + 0.08, y0 + 0.55, -0.05], '#74868a', '#8fa0a2', '#74868a');
    t3(g, [x1 - 0.06, y1 - 0.06, -0.05], [x1 - 0.4, y1 - 0.06, -0.05], [x1 - 0.06, y1 - 0.4, -0.05], '#74868a', '#8fa0a2', '#74868a');
    for (let i = 0; i < 8; i++) {
      const [x, y] = i < 4 ? [W / 2 - 0.4 + i * 0.1, -H / 2 + 0.05 + i * 0.1] : [-W / 2 + 0.1 + (i - 4) * 0.1, H / 2 - 0.35 + (i - 4) * 0.08],
        k = i < 4 ? 1 : -1;
      pipe(
        g,
        [
          [x, y, -0.1],
          [x + k * 0.14, y - k * 0.16, -0.08 + r.f(-0.05, 0.08)],
          [x + k * r.f(0.2, 0.4), y - k * r.f(0.2, 0.42), r.f(-0.1, 0.22)]
        ],
        0.01,
        '#6b3a20',
        { seg: 3 }
      );
    }
    g.pop();
    debris(g, r, 12, 1.5, 1.0, 0.13, ['#8a8272', '#7a4a38', c[0], '#6a6256']);
  },
  sloup(g, r, o) {
    const s = r.f(0, 40),
      H = 7.8,
      w = (p: V3) =>
        dk(mx('#6a563f', '#8a8070', nz2(p[0] * 9 + s, p[1] * 0.5, p[2] * 9)), 0.75 + 0.4 * nz(Math.atan2(p[2], p[0]) * 3, p[1] * 0.3 + s));
    g.push()
      .rz(o.broken ? 0.2 : r.f(-0.045, 0.045))
      .rx(o.broken ? 0.1 : r.f(-0.03, 0.03));
    pipe(
      g,
      [0, 0.1, 0.25, 0.4, 0.6, 0.8, 1].map(t => [Math.sin(t * 3 + s) * 0.03, 0.35 + t * (H - 0.35), 0] as V3),
      [0.145, 0.14, 0.135, 0.125, 0.115, 0.1, 0.09],
      w,
      { seg: 8, cap: true }
    );
    g.at(0, 0, -0.17, g => {
      bb(g, 0.17, 2.1, 0.17, worn(CONC, 0.05, { s }), { b: 0.02 });
    });
    for (const y of [0.8, 1.7])
      for (let i = 0; i < 2; i++)
        g.at(0, y + i * 0.05, -0.07, g => {
          g.s(1, 1, 1.45);
          pipe(
            g,
            Array.from({ length: 9 }, (_, k) => [Math.cos((k / 8) * TAU) * 0.155, 0, Math.sin((k / 8) * TAU) * 0.155] as V3),
            0.01,
            '#4a4038',
            { seg: 3 }
          );
        });
    const ins: V3[] = [];
    for (const [y, L] of [
      [7.35, 1.7],
      [6.75, 1.3]
    ]) {
      g.push().t(0, y, 0.1).rz(r.f(-0.05, 0.05));
      bb(g, L, 0.11, 0.09, '#5f4c38', { b: 0.012 });
      for (const x of L > 1.5 ? [-0.75, -0.3, 0.3, 0.75] : [-0.55, 0.55]) {
        g.at(x, 0.11, 0, g => {
          g.cyl(0.012, 0.012, 0.08, '#4a4038', { seg: 4 });
          g.t(0, 0.07, 0).lathe(
            [
              [0.02, 0],
              [0.05, 0.01],
              [0.045, 0.05],
              [0.028, 0.06],
              [0.042, 0.09],
              [0.02, 0.13],
              [0, 0.135]
            ],
            '#cfcabb',
            { seg: 7 },
            false
          );
        });
        ins.push([x, y + 0.24, 0.1]);
      }
      for (const x of [-1, 1])
        pipe(
          g,
          [
            [x * L * 0.32, 0, 0.0],
            [0, -0.42, -0.02]
          ],
          0.014,
          '#4a4038',
          { seg: 4 }
        );
      g.pop();
    }
    for (let i = 0; i < ins.length; i++)
      if (r.ch(0.62)) {
        const [x, y, z] = ins[i],
          d = r.f(2.2, 5.6),
          a = r.f(-0.5, 0.5);
        pipe(
          g,
          crv(
            [
              [x, y, z],
              [x + 0.12 + a * 0.3, y - d * 0.35, z + 0.28],
              [x + a * 0.4, y - d * 0.8, z + 0.34],
              [x + a * 0.6 + 0.15, y - d, z + 0.5]
            ],
            6
          ),
          0.011,
          '#1d1b19',
          { seg: 3 }
        );
      }
    g.push().ry(0.5).t(0, 1.75, 0.14);
    g.box(0.18, 0.22, 0.008, '#b59a3a', { ao: 0 });
    g.t(0, 0.05, 0.008);
    ln(g, [0.02, 0.12, 0], [-0.03, 0.06, 0], 0.02, [0, 0, 1], '#7a2a20');
    ln(g, [-0.03, 0.06, 0], [0.03, 0.06, 0], 0.02, [0, 0, 1], '#7a2a20');
    ln(g, [0.03, 0.06, 0], [-0.02, 0, 0], 0.02, [0, 0, 1], '#7a2a20');
    g.pop();
    g.pop();
    g.at(0, 0, 0, g => mound(g, 0.34, 0.36, 0.1, EARTH, { s, seg: 9 }));
  },
  bmp(g, r, o) {
    const s = r.f(0, 40),
      P0 = worn('#525a3c', 0.34, { s, f: 2.4 }),
      P = (p: V3) => dk(mx(P0(p), SOOT, sst(0.5, 0.7, nz2(p[0] * 0.8 + s, p[1] * 1.2, p[2] * 0.8 + 2)) * 0.86), lp(0.62, 1.06, sst(0.3, 1.5, p[1]))),
      dark = '#12100e',
      Zs = 1.34,
      Zl = 0.84;
    g.at(0, 0.012, 0, g =>
      patch(
        g,
        16,
        2,
        (u, v) => {
          const a = -u * TAU,
            k = (1 - v) * (1 + (nz(Math.cos(a) * 2 + s, Math.sin(a) * 2) - 0.5) * 0.4);
          return [Math.cos(a) * 3.1 * k, v * 0.006, Math.sin(a) * 1.75 * k];
        },
        (p, u, v) => mx('#2f2923', SOOT, v * 1.6),
        { wrap: true }
      )
    );
    g.push().rx(0.03).rz(-0.012);
    // korba: vršek přes pásy, spodek mezi nimi
    pn(g, [-2.78, 1.42, Zs], [0.95, 1.48, Zs], [0.95, 1.48, -Zs], [-2.78, 1.42, -Zs], 10, 5, P);
    pn(g, [0.95, 1.48, Zs], [2.72, 1.02, Zs], [2.72, 1.02, -Zs], [0.95, 1.48, -Zs], 5, 5, P);
    pn(g, [2.72, 1.02, Zs], [2.8, 0.93, Zs], [2.8, 0.93, -Zs], [2.72, 1.02, -Zs], 1, 6, P);
    pn(g, [2.8, 0.93, Zl], [2.3, 0.42, Zl], [2.3, 0.42, -Zl], [2.8, 0.93, -Zl], 3, 4, P);
    for (const f of [1, -1]) {
      const q = (a: V3, b: V3, c: V3, d: V3, n: number, m: number, col: CF) => (f > 0 ? pn(g, a, b, c, d, n, m, col) : pn(g, b, a, d, c, n, m, col));
      q([-2.78, 0.95, f * Zs], [0.95, 0.95, f * Zs], [0.95, 1.48, f * Zs], [-2.78, 1.42, f * Zs], 10, 2, P);
      q([0.95, 0.95, f * Zs], [2.8, 0.93, f * Zs], [2.72, 1.02, f * Zs], [0.95, 1.48, f * Zs], 5, 2, P);
      q([-2.65, 0.42, f * Zl], [2.3, 0.42, f * Zl], [2.8, 0.95, f * Zl], [-2.7, 0.95, f * Zl], 6, 1, dark);
      q([-2.78, 0.95, f * Zl], [2.8, 0.93, f * Zl], [2.8, 0.93, f * Zs], [-2.78, 0.95, f * Zs], 1, 1, '#0c0b0a');
    }
    pn(g, [-2.78, 0.95, -Zs], [-2.78, 0.95, Zs], [-2.78, 1.42, Zs], [-2.78, 1.42, -Zs], 6, 2, P);
    pn(g, [-2.66, 0.42, -Zl], [-2.66, 0.42, Zl], [-2.78, 0.97, Zl], [-2.78, 0.97, -Zl], 2, 1, dark);
    for (const [z, a] of [
      [0.46, 0],
      [-0.46, 1.15]
    ]) {
      g.push()
        .t(-2.8, 0.55, z + (a ? -0.4 : 0))
        .ry(-PI / 2);
      if (a) g.ry(a).t(-0.4, 0, 0);
      bb(g, 0.82, 0.82, 0.16, P, { b: 0.04 });
      g.at(0.2, 0.35, 0.09, g => g.box(0.16, 0.05, 0.05, '#2c2a24'));
      g.pop();
      if (a) q4(g, [-2.79, 0.55, z - 0.4], [-2.79, 0.55, z + 0.4], [-2.79, 1.36, z + 0.4], [-2.79, 1.36, z - 0.4], '#0c0a09');
    }
    // žebra na přídi, poklopy, střílny, světla
    for (let i = 0; i < 6; i++) {
      const x = 1.2 + i * 0.2,
        y = 1.48 - (x - 0.95) * 0.26;
      g.push()
        .t(x, y - 0.01, 0.1)
        .rz(-0.255);
      g.box(0.035, 0.045, 1.5, hx(P([x, y, 0])));
      g.pop();
    }
    for (const [x, z, w, d] of [
      [-1.75, 0.5, 1.1, 0.7],
      [-1.75, -0.5, 1.1, 0.7]
    ]) {
      g.push().t(x, 1.435, z);
      if (z > 0 && r.ch(0.6)) {
        q4(g, [-w / 2, 0.005, d / 2], [w / 2, 0.005, d / 2], [w / 2, 0.005, -d / 2], [-w / 2, 0.005, -d / 2], '#0d0b0a');
        g.t(0, 0, -d / 2)
          .rx(-1.2)
          .t(0, 0, d / 2);
      }
      bb(g, w, 0.05, d, P([x, 1.4, z]), { b: 0.012, bottom: true });
      g.pop();
    }
    for (const f of [0, 1])
      for (let i = 0; i < 4; i++)
        (g
          .push()
          .ry(f * PI)
          .t((f ? 1 : -1) * (2.35 - i * 0.62), 1.18, Zs + 0.008),
          q4(g, [-0.08, 0, 0], [0.08, 0, 0], [0.08, 0.13, 0], [-0.08, 0.13, 0], dk(P([i, 1, f]), 1.35)),
          q4(g, [-0.04, 0.035, 0.004], [0.04, 0.035, 0.004], [0.04, 0.1, 0.004], [-0.04, 0.1, 0.004], dark),
          g.pop());
    for (const z of [-1.02, 1.02])
      (g
        .push()
        .t(2.2, 1.17, z)
        .ry(PI / 2),
        bb(g, 0.24, 0.2, 0.16, P([2, 1, z]), { b: 0.03 }),
        g.t(0, 0.1, 0.085),
        disc(g, 0.075, '#3a4242', { seg: 8, mid: '#6d7a78' }),
        g.pop());
    g.at(0.75, 1.48, -0.62, g => {
      g.cyl(0.3, 0.32, 0.07, hx(P([0.7, 1.4, -0.6])), { seg: 11 });
    });
    for (let i = 0; i < 3; i++) g.at(1.0, 1.46, -0.85 + i * 0.2, g => g.box(0.08, 0.1, 0.14, '#23251d'));
    // věž, krátký kanon, otevřený poklop
    g.push().t(-0.35, 1.44, 0.05).ry(r.f(-0.5, 0.7));
    patch(
      g,
      18,
      3,
      (u, v) => {
        const a = -u * TAU,
          q = [0.86, 0.84, 0.62, 0.56][Math.round(v * 3)];
        return [Math.cos(a) * q, [0, 0.06, 0.36, 0.42][Math.round(v * 3)], Math.sin(a) * q];
      },
      P,
      { wrap: true }
    );
    g.at(0, 0.42, 0, g => {
      g.push().rx(-PI / 2);
      disc(g, 0.56, p => P([p[0], 1.6, p[1]]), { seg: 14 });
      g.pop();
    });
    g.push().t(0.62, 0.24, 0).rz(-0.13);
    bb(g, 0.34, 0.2, 0.34, P([0, 1, 0]), { b: 0.05 });
    g.push()
      .t(0.1, 0.1, 0)
      .rz(-PI / 2);
    g.lathe(
      [
        [0.065, 0],
        [0.06, 0.5],
        [0.052, 0.52],
        [0.052, 1.12],
        [0.066, 1.13],
        [0.066, 1.2],
        [0.03, 1.2],
        [0.03, 1.1]
      ],
      '#3b3d30',
      { seg: 7, ao: 0 },
      false
    );
    g.pop();
    g.at(-0.05, 0.24, 0, g => bb(g, 0.85, 0.08, 0.09, '#4a4a3c', { b: 0.015 }));
    g.pop();
    g.push().t(-0.12, 0.425, -0.12);
    g.push().rx(-PI / 2);
    disc(g, 0.26, '#0c0a09', { seg: 10 });
    g.pop();
    g.t(-0.27, 0.02, 0).rz(1.25).t(0.27, 0, 0);
    g.cyl(0.27, 0.27, 0.05, hx(P([1, 1.5, 2])), { seg: 10 });
    g.push().rx(PI / 2);
    disc(g, 0.27, '#2f3024', { seg: 10 });
    g.pop();
    g.pop();
    g.push().ry(-0.35).t(0, 0.11, 0.795).rx(-0.52);
    txt(g, String(r.int(101, 799)), 0.2, '#bdb8a4', { t: 0.035 });
    g.pop();
    g.pop();
    // kola a pásy
    const wh = (x: number, y: number, z: number, R: number, bad = false) => {
      g.push()
        .t(x, y, z)
        .rx(PI / 2);
      if (z < 0) g.rx(PI);
      g.lathe(
        bad
          ? [
              [0.0, -0.08],
              [0.1, -0.08],
              [0.1, 0.06],
              [0, 0.08]
            ]
          : [
              [R, -0.1],
              [R, 0.12],
              [R * 0.6, 0.07],
              [0, 0.13]
            ],
        hx(bad ? '#5a3a26' : P0([x, y, z])),
        { seg: bad ? 6 : 8, ao: 0, j: 0.12 },
        false
      );
      g.pop();
    };
    const lost = r.int(1, 4);
    for (const f of [1, -1]) {
      for (let i = 0; i < 6; i++) wh(1.66 - i * 0.68, f > 0 && i == lost ? 0.4 : 0.34, f * 1.09, 0.28, f > 0 && i == lost);
      wh(2.24, 0.66, f * 1.09, 0.25);
      wh(-2.32, 0.6, f * 1.09, 0.24);
    }
    const belt = (Q: V2[], z: number, cl: boolean, lie = false) => {
        const n = Q.length,
          T = lie ? 0.07 : 0.045,
          W = 0.17;
        for (let i = 0; i < (cl ? n : n - 1); i++) {
          const a = Q[i],
            b = Q[(i + 1) % n],
            d = nrm([b[0] - a[0], b[1] - a[1], 0]),
            N: V2 = [d[1] * T, -d[0] * T],
            c = i % 2 ? '#4a4038' : '#33302a',
            A: V3 = [a[0] + N[0], a[1] + N[1], z],
            B: V3 = [b[0] + N[0], b[1] + N[1], z],
            e: V3 = [a[0], a[1], z],
            h: V3 = [b[0], b[1], z],
            Z = (p: V3, q: number): V3 => [p[0], p[1], p[2] + q * W];
          if (!lie) q4(g, Z(B, 1), Z(A, 1), Z(A, -1), Z(B, -1), c, c, c, c, 0, 0.16);
          if (lie) {
            const m = Z(e, 0),
              k = Z(h, 0),
              t = i % 2 ? '#6b4a32' : '#2b2520';
            m[1] += 0.02;
            k[1] += 0.02;
            q4(g, Z(e, 1), Z(h, 1), k, m, t);
            q4(g, m, k, Z(h, -1), Z(e, -1), t);
          } else if (!cl || i > 6) q4(g, Z(e, 1), Z(h, 1), Z(h, -1), Z(e, -1), '#26231f');
          q4(g, Z(A, 1), Z(B, 1), Z(h, 1), Z(e, 1), dk(c, 1.2));
          q4(g, Z(B, -1), Z(A, -1), Z(e, -1), Z(h, -1), dk(c, 0.9));
        }
      },
      loop: V2[] = [
        ...arc(-2.32, 0.6, 0.25, PI * 0.5, PI * 1.32, 6),
        [-1.74, 0.06],
        ...Array.from({ length: 11 }, (_, i) => [-1.4 + i * 0.31, 0.052] as V2),
        ...arc(2.24, 0.66, 0.26, -PI * 0.32, PI * 0.5, 6),
        ...Array.from({ length: 9 }, (_, i) => [1.8 - i * 0.46, 0.87 - 0.03 * (i % 3 == 1 ? 1 : 0)] as V2)
      ];
    belt(loop, -1.09, true);
    belt([...arc(-2.32, 0.6, 0.25, PI * 0.42, PI * 1.32, 6), ...Array.from({ length: 13 }, (_, i) => [-1.74 + i * 0.31, 0.052] as V2)], 1.09, false);
    const lay = (Q: V2[], z: number, W = 0.17) => {
        for (let i = 0; i < Q.length - 1; i++) {
          const [x0, y0] = Q[i],
            [x1, y1] = Q[i + 1],
            k = 0.1,
            A = lp(x0, x1, k),
            B = lp(x1, x0, k),
            a = lp(y0, y1, k) + 0.05,
            b = lp(y1, y0, k) + 0.05,
            c = dk(mx('#57534a', RUST, hs(i, 5, 9) * 0.55), 0.75 + hs(i, 2, 3) * 0.4),
            dz = (hs(i, 7, 1) - 0.5) * 0.03;
          q4(g, [A, a, z + W + dz], [B, b, z + W + dz], [B, b, z - W + dz], [A, a, z - W + dz], c);
          q4(g, [A, a - 0.05, z + W + dz], [B, b - 0.05, z + W + dz], [B, b, z + W + dz], [A, a, z + W + dz], dk(c, 0.55));
          const m = (A + B) / 2;
          q4(g, [m - 0.025, a, z + 0.03], [m + 0.025, a, z + 0.03], [m + 0.012, a + 0.055, z], [m - 0.012, a + 0.055, z], dk(c, 1.35));
        }
      },
      res = (P: V2[], n: number) =>
        crv(
          P.map(([x, y]) => [x, y, 0] as V3),
          n
        ).map(([x, y]) => [x, y] as V2);
    g.push().rx(-0.03);
    lay(
      res(
        [
          [2.0, 0.06],
          [2.45, 0.06],
          [2.8, 0.14],
          [3.0, 0.28],
          [3.04, 0.46]
        ],
        8
      ),
      1.2
    );
    g.pop();
    g.push().rx(-0.03).t(0, 0, 1.62).ry(0.05);
    lay(
      res(
        [
          [-1.75, 0.09],
          [-0.6, 0.07],
          [0.2, 0.1],
          [0.75, 0.2],
          [1.2, 0.08]
        ],
        17
      ),
      0
    );
    g.pop();
    // průstřel v boku
    g.push().t(0.25, 1.2, Zs + 0.008);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        b = ((i + 1) / 9) * TAU,
        R = (k: number) => 0.13 + 0.06 * hs(k % 9, 3, 1);
      t3(g, [0, 0, 0], [Math.cos(a) * R(i), Math.sin(a) * R(i), 0], [Math.cos(b) * R(i + 1), Math.sin(b) * R(i + 1), 0], '#080706');
      if (i % 2)
        t3(
          g,
          [Math.cos(a) * R(i), Math.sin(a) * R(i), 0],
          [Math.cos((a + b) / 2) * 0.27, Math.sin((a + b) / 2) * 0.27, 0.07],
          [Math.cos(b) * R(i + 1), Math.sin(b) * R(i + 1), 0],
          '#6b3a20'
        );
    }
    g.pop();
    pipe(
      g,
      crv(
        [
          [-2.5, 1.06, Zs + 0.04],
          [-1.4, 0.98, Zs + 0.06],
          [-0.4, 1.07, Zs + 0.05],
          [0.1, 0.85, Zs + 0.1],
          [0.3, 0.4, Zs + 0.25]
        ],
        9
      ),
      0.022,
      '#2b2824',
      { seg: 4 }
    );
    g.pop();
    debris(g, r, 5, 3.0, 1.5, 0.13, ['#3c3128', '#5b3520', '#4a5038']);
  },
  vrtulnik(g, r, o) {
    const s = r.f(0, 40),
      civ = r.ch(0.35),
      pw = (t: number, e = 0.82) => Math.sign(t) * Math.abs(t) ** e,
      D2 = PI / 180;
    const S = [
      [6.25, 0.92, 0.06, 0.08],
      [6.17, 0.93, 0.36, 0.42],
      [5.9, 0.98, 0.68, 0.74],
      [5.45, 1.08, 0.9, 0.96],
      [4.8, 1.18, 1.04, 1.08],
      [4, 1.22, 1.08, 1.12],
      [3, 1.22, 1.08, 1.12],
      [2, 1.22, 1.08, 1.12],
      [1, 1.22, 1.08, 1.12],
      [0.1, 1.24, 1.05, 1.1],
      [-0.7, 1.32, 0.94, 0.98],
      [-1.4, 1.46, 0.75, 0.77],
      [-2.1, 1.64, 0.53, 0.52],
      [-2.7, 1.76, 0.4, 0.38]
    ];
    const sec = (x: number) => {
        let i = 0;
        while (i < S.length - 2 && S[i + 1][0] > x) i++;
        const t = Math.max(0, Math.min(1, (S[i][0] - x) / (S[i][0] - S[i + 1][0])));
        return [1, 2, 3].map(k => lp(S[i][k], S[i + 1][k], t));
      },
      sf = (x: number, a: number, q = 0): V3 => {
        const [cy, hy, hz] = sec(x);
        return [x, cy + hy * pw(Math.sin(a)) + Math.sin(a) * q, hz * pw(Math.cos(a)) + Math.cos(a) * q];
      };
    const cam = (p: V3) => {
        let c: C3;
        if (civ) {
          const y = p[1] - (p[0] < -1 ? (-1 - p[0]) * 0.28 : 0);
          c = y < 0.78 ? C('#a7a596') : y < 1.12 ? C('#3f6480') : y < 1.24 ? C('#b8622e') : C('#b4b1a2');
        } else {
          const n = nz(p[0] * 0.62 + s, p[1] * 0.7, p[2] * 0.5 + 3);
          c = p[1] < 0.5 && p[0] > -1.5 ? C('#6b7d7e') : n < 0.42 ? C('#4d5539') : n < 0.6 ? C('#68613f') : C('#39422f');
        }
        return c;
      },
      W = (p: V3) => {
        const w = worn(cam(p), 0.22, { s, f: 2.3 })(p),
          t = nz2(p[0] * 0.9 + s + 4, p[1] * 1.1, p[2] * 0.9);
        return dk(mx(w, SOOT, 0.85 * sst(0.55, 0.74, t) + 0.5 * sst(-1.9, -2.7, p[0])), lp(0.62, 1.08, sst(0.1, 2.1, p[1])));
      };
    g.push().t(0, -0.06, 0).rz(-0.085).rx(0.1);
    const nx = 29,
      nr = 20;
    patch(g, nr, nx, (u, v) => sf(lp(6.25, -2.7, v < 0.16 ? v * 0.55 : lp(0.088, 1, (v - 0.16) / 0.84)), u * TAU), W, {
      wrap: true,
      flip: false,
      j: 0.035
    });
    const dec = (x0: number, x1: number, a0: number, a1: number, n: number, m: number, c: CF, q = 0.014) =>
      patch(g, n, m, (u, v) => sf(lp(x0, x1, u), lp(a0, a1, v) * D2, q), c, { flip: Math.cos(((a0 + a1) / 2) * D2) < 0 ? x1 > x0 : x1 < x0 }); // ploška nalepená na trup; a = úhel od +Z vzhůru
    // prosklená příď: rámy a tabulky, některé vyražené
    const gl = (x0: number, x1: number, a0: number, a1: number) => {
      const bad = r.ch(o.broken ? 0.8 : 0.4);
      dec(x0 - 0.05, x1 + 0.05, a0 - 3.4, a1 + 3.4, 2, 2, civ ? '#77766a' : '#30352a', 0.012);
      dec(
        x0,
        x1,
        a0,
        a1,
        3,
        3,
        (p, u, v) =>
          bad
            ? mx('#0b0a09', '#1c1815', v)
            : mx(mx('#263033', '#7f9090', v * 0.7 + u * 0.35 - 0.12), '#a9b2ad', sst(0.55, 0.8, nz2(p[1] * 4 + s, p[2] * 4)) * 0.5),
        0.024
      );
    };
    for (const m of [0, 1]) {
      const M = (a0: number, a1: number, x0: number, x1: number) => (m ? gl(x0, x1, 180 - a1, 180 - a0) : gl(x0, x1, a0, a1));
      M(34, 60, 5.2, 5.92);
      M(64, 87, 5.25, 5.95);
      M(-6, 28, 5.28, 5.86);
      M(-6, 28, 4.72, 5.16);
      M(-44, -14, 5.5, 5.98);
    }
    // okénka, dveře, díra s žebry, spáry
    const port = (x: number, a: number, R: number) => {
      const f = Math.cos(a) < 0 ? -1 : 1,
        P = (k: number, q: number, e: number) => {
          const w = (k / 10) * TAU * f;
          return sf(x + Math.cos(w) * q, a + (f * Math.sin(w) * q) / 1.08, e);
        },
        bad = r.ch(0.4);
      for (let k = 0; k < 10; k++) {
        q4(g, P(k, R * 1.28, 0.006), P(k + 1, R * 1.28, 0.006), P(k + 1, R, 0.02), P(k, R, 0.02), civ ? '#8b897c' : '#2f3428');
        t3(
          g,
          sf(x, a, 0.02),
          P(k, R, 0.02),
          P(k + 1, R, 0.02),
          bad ? '#0a0908' : '#3a474a',
          bad ? '#14110f' : mx('#2a3436', '#91a09e', 0.5 + 0.5 * Math.sin((k / 10) * TAU)),
          bad ? '#14110f' : mx('#2a3436', '#91a09e', 0.5 + 0.5 * Math.sin(((k + 1) / 10) * TAU))
        );
      }
    };
    for (let i = 0; i < 5; i++) {
      port(3.5 - i * 0.86, 16 * D2, 0.19);
      port(4.0 - i * 0.86, PI - 16 * D2, 0.19);
    }
    dec(3.95, 4.62, -46, 34, 2, 5, '#0b0a09', 0.012);
    dec(3.9, 3.95, -48, 36, 1, 5, '#7a6f4a', 0.02);
    dec(4.62, 4.67, -48, 36, 1, 5, '#7a6f4a', 0.02);
    dec(1.25, 2.35, -50, -8, 5, 4, (p, u, v) => mx('#0d0b0a', '#2a221c', v * 0.6), 0.012);
    for (let i = 0; i < 4; i++) dec(1.38 + i * 0.27, 1.43 + i * 0.27, -50, -8, 1, 4, civ ? '#6e6c60' : '#5a5f42', 0.022);
    dec(1.25, 2.35, -32, -28, 4, 1, '#5a5a44', 0.024);
    for (let i = 0; i < 5; i++) {
      const u = 1.25 + i * 0.22,
        a = sf(u, -8 * D2, 0.015),
        b = sf(u + 0.22, -8 * D2, 0.015),
        c = sf(u + 0.12, r.f(2, 9) * D2, 0.09);
      t3(g, a, b, c, W(a), W(b), '#6b4a30');
    }
    for (const x of [4.72, 2.62, 0.62, -0.55]) for (const m of [0, 1]) dec(x, x + 0.02, m ? 100 : -60, m ? 240 : 80, 1, 7, '#1c1d17', 0.006);
    dec(-2.5, -0.6, -2, 0.5, 5, 1, '#1c1d17', 0.006);
    if (civ) {
      g.push().t(2.0, 1.88, 1.03).rx(-0.62);
      txt(g, 'АЭРОФЛОТ', 0.3, '#3f6480', { t: 0.055 });
      g.pop();
    } else {
      g.push().t(0.05, 1.58, 1.075).rx(-0.32);
      star(g, 0.27, '#94342a');
      g.pop();
      g.push().t(4.3, 1.86, 1.02).rx(-0.66);
      txt(g, String(r.int(12, 98)), 0.36, '#b9a24a', { t: 0.06 });
      g.pop();
    }
    // motory na hřbetě
    const E = [
      [4.5, 2.5, 0.16, 0.42],
      [4.42, 2.52, 0.27, 0.58],
      [3.6, 2.56, 0.36, 0.66],
      [2.4, 2.58, 0.4, 0.66],
      [1.2, 2.52, 0.36, 0.56],
      [0.2, 2.38, 0.22, 0.4],
      [-0.7, 2.18, 0.05, 0.16]
    ];
    patch(
      g,
      14,
      12,
      (u, v) => {
        const x = lp(4.5, -0.7, v);
        let i = 0;
        while (i < E.length - 2 && E[i + 1][0] > x) i++;
        const t = (E[i][0] - x) / (E[i][0] - E[i + 1][0]),
          a = u * TAU;
        return [
          x,
          lp(E[i][1], E[i + 1][1], t) + lp(E[i][2], E[i + 1][2], t) * pw(Math.sin(a), 0.7),
          lp(E[i][3], E[i + 1][3], t) * pw(Math.cos(a), 0.7)
        ];
      },
      W,
      { wrap: true }
    );
    for (const z of [-0.3, 0.3]) {
      g.push()
        .t(4.44, 2.55, z)
        .ry(PI / 2);
      g.push().rx(PI / 2);
      g.lathe(
        [
          [0.25, -0.1],
          [0.27, 0.1],
          [0.23, 0.14],
          [0.2, 0.08],
          [0.19, -0.06]
        ],
        hx(W([4.4, 2.6, z])),
        { seg: 11, ao: 0 },
        false
      );
      g.pop();
      g.t(0, 0, 0.0);
      disc(g, 0.2, '#0b0a09', { seg: 10, mid: '#2a2622' });
      g.pop();
      g.push()
        .t(1.7, 2.55, z * 2.05)
        .ry(z > 0 ? 0.5 : PI - 0.5);
      g.push().rx(PI / 2);
      g.lathe(
        [
          [0.17, -0.05],
          [0.2, 0.16],
          [0.16, 0.1]
        ],
        '#3a302a',
        { seg: 9 },
        false
      );
      g.pop();
      g.t(0, 0, 0.1);
      disc(g, 0.165, '#090807', { seg: 9 });
      g.pop();
    }
    // rotor: hlava a pět listů, většina ulámaná
    g.push().t(2.45, 2.92, 0);
    g.lathe(
      [
        [0.34, -0.05],
        [0.26, 0.12],
        [0.12, 0.18],
        [0.1, 0.42]
      ],
      '#3a3a30',
      { seg: 9 }
    );
    g.t(0, 0.42, 0);
    g.cyl(0.2, 0.2, 0.13, '#2c2b26', { seg: 10 });
    g.at(0, 0.13, 0, g => g.cyl(0.08, 0.11, 0.12, '#4a4038', { seg: 8 }));
    const y0 = r.f(-0.08, 0.14);
    [
      [5.6, 0, 0],
      [3.1, 1.25, 1.3],
      [4.6, 2.5, 0.16],
      [1.7, 1.1, 0.7],
      [2.3, 0, 0.1]
    ].forEach(([L, k, dn], i) => {
      g.push().ry(-(y0 + (i * TAU) / 5));
      g.at(0.32, 0.02, 0, g => {
        g.box(0.42, 0.08, 0.1, '#3a342c');
        g.at(0.16, -0.01, 0, g => g.box(0.16, 0.1, 0.2, '#2c2a25'));
      });
      const n = Math.max(3, Math.round(L * 2)),
        c = '#474a3c',
        F = (t: number): [number, number] => {
          const l = t * L,
            x = k && l > k ? k + (l - k) * Math.cos(dn) : l,
            y = -0.012 * l * l * (i ? 0.8 : 1) - (k && l > k ? (l - k) * Math.sin(dn) : 0);
          return [0.5 + x, 0.06 + y];
        };
      for (const f of [0, 1])
        patch(
          g,
          n,
          1,
          (u, v) => {
            const [x, y] = F(u),
              rag = u == 1 && L < 5 ? (v ? -0.28 : 0.1) : 0;
            return [x + rag, y + (f ? -0.03 : 0.02), (v - 0.5) * -0.36];
          },
          (p, u) => (L > 5 && u > 0.96 ? C('#a88f3a') : mx(dk(c, 0.8 + 0.4 * nz(u * 9 + i, s)), RUST, sst(0.6, 0.85, nz2(u * 7 + i, s)) * 0.6)),
          { flat: true, flip: !!f }
        );
      for (const z of [-0.18, 0.18])
        patch(
          g,
          n,
          1,
          (u, v) => {
            const [x, y] = F(u);
            return [x + (u == 1 && L < 5 ? (z < 0 ? -0.28 : 0.1) : 0), y - 0.03 + v * 0.05, z];
          },
          '#2c2d25',
          { flat: true, flip: z < 0 }
        );
      if (L < 5)
        for (let j = 0; j < 3; j++) {
          const [x, y] = F(1);
          pipe(
            g,
            [
              [x - 0.1, y - 0.01, -0.1 + j * 0.1],
              [x + r.f(0.05, 0.3), y + r.f(-0.2, 0.06), -0.12 + j * 0.12]
            ],
            0.009,
            '#1f1d1a',
            { seg: 3 }
          );
        }
      g.pop();
    });
    g.pop();
    // nádrž, podvozek
    g.push().t(2.35, 0.5, 1.28).rx(0.1);
    patch(
      g,
      11,
      8,
      (u, v) => {
        const [q, x] = [
            [0, 1.12],
            [0.18, 1.08],
            [0.28, 0.92],
            [0.31, 0.7],
            [0.31, 0],
            [0.31, -0.7],
            [0.27, -0.92],
            [0.17, -1.08],
            [0, -1.12]
          ][Math.round(v * 8)],
          a = u * TAU;
        return [x, Math.sin(a) * q, Math.cos(a) * q];
      },
      p => worn(civ ? '#a7a596' : '#5a5f42', 0.4, { s: s + 6 })(p),
      { wrap: true }
    );
    for (const x of [-0.5, 0.5])
      pipe(
        g,
        Array.from({ length: 10 }, (_, i) => [x, Math.sin((i / 9) * TAU) * 0.32, Math.cos((i / 9) * TAU) * 0.32] as V3),
        0.014,
        '#2c2b26',
        { seg: 3 }
      );
    g.pop();
    for (const f of [1, -1]) {
      pipe(
        g,
        [
          [0.55, 1.0, f * 1.02],
          [0.35, 0.55, f * 1.62]
        ],
        0.045,
        STEEL,
        { seg: 5 }
      );
      pipe(
        g,
        [
          [-0.2, 0.8, f * 0.9],
          [0.35, 0.5, f * 1.62]
        ],
        0.035,
        STEEL,
        { seg: 5 }
      );
      g.push()
        .t(0.35, 0.36, f * 1.68)
        .rx(f * 0.16);
      if (f < 0) g.ry(PI);
      tyre(g, 0.34, 0.2, '#7a7a70', { seg: 13 });
      g.pop();
    }
    // zlomená ocasní trubka: roztrhaný kraj, dráty, ocas nadzvednutý
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        b = ((i + 1) / 14) * TAU,
        A = sf(-2.7, a),
        B = sf(-2.7, b),
        M: V3 = [-2.7 - r.f(0.06, 0.34), (A[1] + B[1]) / 2 + r.f(-0.05, 0.05), (A[2] + B[2]) / 2];
      t3(g, B, A, M, W(A), W(B), '#6b4a30');
      t3(g, A, B, M, '#1a1613');
    }
    g.push()
      .t(-2.7, 1.76, 0)
      .ry(-PI / 2);
    disc(g, 0.37, '#0d0b0a', { seg: 12 });
    g.pop();
    for (let i = 0; i < 6; i++)
      pipe(
        g,
        crv(
          [
            [-2.65, 1.76 + r.f(-0.25, 0.25), r.f(-0.25, 0.25)],
            [-2.9, 1.5 + r.f(-0.1, 0.3), r.f(-0.3, 0.3)],
            [-3.15, 1.85 + r.f(-0.3, 0.2), r.f(-0.25, 0.25)]
          ],
          5
        ),
        0.013,
        r.pick(['#1f1d1a', '#6b3a20', '#2f3a44']),
        { seg: 3 }
      );
    g.push().t(-2.92, 1.8, 0).rz(-0.12).ry(r.f(-0.07, 0.02)).rx(-0.12);
    const bm = (x: number) => {
        const t = -x / 3.6;
        return [lp(0.38, 0.2, t), lp(0.36, 0.17, t), 0.06 + x * -0.05];
      },
      Bw = (p: V3) => W([p[0] - 2.9 < -4 ? p[0] - 2 : p[0] - 1.0, p[1] + 1.3, p[2]]);
    patch(
      g,
      14,
      12,
      (u, v) => {
        const x = -3.6 * v,
          [hy, hz, cy] = bm(x),
          a = u * TAU,
          j = v == 0 ? (hs(Math.round(u * 14) % 14, 5, 5) - 0.5) * 0.5 : 0;
        return [x + j, cy + hy * Math.sin(a), hz * Math.cos(a)];
      },
      Bw,
      { wrap: true }
    );
    g.push()
      .t(-0.3, 0.07, 0)
      .ry(PI / 2);
    disc(g, 0.34, '#0d0b0a', { seg: 12 });
    g.pop();
    g.at(-2.6, 0.2, 0, g => {
      for (const f of [1, -1])
        for (const y of [0, 1]) {
          const q: V3[] = [
              [0.22, y * 0.05, f * 0.15],
              [-0.3, y * 0.05, f * 0.15],
              [-0.34, y * 0.035, f * 1.2],
              [0.0, y * 0.035, f * 1.2]
            ],
            up = y ? f > 0 : f < 0;
          up ? pn(g, q[3], q[2], q[1], q[0], 2, 3, Bw, { flip: true }) : pn(g, q[3], q[2], q[1], q[0], 2, 3, Bw);
        }
    });
    g.at(-3.45, 0.2, 0.07, g => {
      ext(
        g,
        [
          [0.35, -0.02],
          [-0.12, -0.12],
          [-0.5, 0.5],
          [-1.0, 1.42],
          [-0.62, 1.5],
          [-0.2, 0.85]
        ],
        0.14,
        p => dk(W([p[0] - 1, p[1] + 0.8, 1]), 1),
        dk(cam([-1, 1.4, 0]), 0.8)
      );
      if (!civ) (g.push().t(-0.36, 0.62, 0.012), star(g, 0.19, '#94342a'), g.pop());
      else (g.push().t(-0.42, 0.62, 0.012).rz(0.0), q4(g, [-0.2, -0.12, 0], [0.16, -0.12, 0], [0.1, 0.0, 0], [-0.26, 0.0, 0], '#a8322a'), g.pop());
      g.push().t(-0.76, 1.38, 0.06);
      g.push().rx(PI / 2);
      g.cyl(0.06, 0.08, 0.16, '#2c2b26', { seg: 7 });
      g.pop();
      g.t(0, 0, 0.16).rz(0.5);
      for (let i = 0; i < 3; i++) {
        g.push().rz((i * TAU) / 3);
        const L = i == 1 ? 0.4 : 0.92;
        for (const f of [0, 1])
          (g.push().ry(f * PI),
            q4(
              g,
              [-0.055, 0.06, 0.012],
              [0.055, 0.06, 0.012],
              [0.075, L, 0.012],
              [-0.075, L * (i == 1 ? 0.8 : 1), 0.012],
              '#474a3c',
              '#474a3c',
              i == 1 ? '#6b4a30' : '#a88f3a'
            ),
            g.pop());
        g.pop();
      }
      g.pop();
    });
    pipe(
      g,
      [
        [-3.2, 0.08, 0],
        [-3.75, -0.28, 0]
      ],
      0.025,
      '#2c2b26',
      { seg: 4 }
    );
    g.pop();
    g.pop();
    // rozrytá zem u přídě, odtržené dveře, bedny
    g.at(5.9, 0, 0.1, g => mound(g, 0.95, 1.5, 0.5, (p, u, v) => mx(EARTH, '#2f2a22', v * 0.6), { s, seg: 13, n: 4 }));
    g.push()
      .t(4.2, 0.05, 1.72)
      .rx(-PI / 2 + 0.1)
      .rz(0.3);
    ext(
      g,
      [
        [-0.36, -0.6],
        [0.36, -0.6],
        [0.36, 0.6],
        [-0.36, 0.6]
      ],
      0.04,
      p => W([p[0], p[1] + 1, 1]),
      '#3a3a2c',
      {}
    );
    g.t(0, 0.2, 0.012);
    disc(g, 0.17, '#1a1a17', { seg: 9 });
    g.pop();
    g.push().t(-1.6, 0, 1.35).ry(0.4);
    bb(g, 0.7, 0.3, 0.42, worn('#4f5a38', 0.15), { b: 0.015 });
    g.pop();
    g.push().t(-3.4, 0.02, 1.1).ry(1.2);
    pn(g, [-0.5, 0.02, 0.3], [0.5, 0.06, 0.25], [0.45, 0.18, -0.3], [-0.4, 0.05, -0.28], 4, 3, p => W([p[0], 1.6, p[2]]));
    g.pop();
    debris(g, r, 12, 5.5, 1.75, 0.13, civ ? ['#a7a596', '#3a3a30', '#3f6480'] : ['#4d5539', '#3a3a30', '#68613f']);
  }
};

/** Stůl s trhovým zbožím: konzervy, sklenice, boty, samovar, rádio, matrjoška, váha. */
function wares(g: GB, r: Rng, W: number, D: number, cloth = false, rows = [-1, 1]) {
  const H = 0.78,
    s = r.f(0, 40);
  for (const x of [-W / 2 + 0.12, W / 2 - 0.12])
    for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) g.at(x, 0, z, g => g.box(0.06, H - 0.04, 0.06, '#5f4c38'));
  g.at(0, H - 0.05, 0, g => bb(g, W, 0.05, D, '#7a6244', { b: 0.01 }));
  if (cloth) {
    const c = r.pick(['#8a4036', '#5a6a72', '#8a7a4c']),
      f = (u: number, v: number): V3 => {
        const q = v * 9,
          l = q < 2 ? -0.21 + q * 0.105 : q < 7 ? ((q - 2) / 5) * D : D + (q - 7) * 0.105,
          z = Math.max(-D / 2 - 0.015, Math.min(D / 2 + 0.015, l - D / 2)),
          dr = Math.max(0, l - D / 2 - D / 2) + Math.max(0, -l);
        return [(u - 0.5) * (W + 0.06), H + 0.008 - dr * 1.5, z + (dr > 0 ? Math.sign(z) * 0.02 * Math.sin(u * 26 + s) : 0)];
      };
    tiles(
      g,
      18,
      9,
      (u, v) => f(u, 1 - v),
      (i, k) => ((i + k) % 2 ? c : dk(c, 1.35)),
      { j: 0.05 }
    );
  }
  g.t(0, H + 0.012, 0);
  const kinds: ((g: GB) => number)[] = [
    g => {
      for (let i = 0; i < 3; i++)
        g.at((i % 2) * 0.1 - 0.05, i == 2 ? 0.11 : 0, i == 2 ? 0 : 0, g => {
          const c = r.pick(['#7c3a2e', '#5a6b72', '#a08a4a', '#5f7048']);
          g.lathe(
            [
              [0.045, 0],
              [0.045, 0.02],
              [0.043, 0.022],
              [0.043, 0.09],
              [0.045, 0.092],
              [0.045, 0.11]
            ],
            hx(c),
            { seg: 8, top: '#a5a59a' }
          );
        });
      return 0.24;
    },
    g => {
      g.lathe(
        [
          [0.05, 0],
          [0.1, 0.02],
          [0.05, 0.05],
          [0.05, 0.08],
          [0.1, 0.12],
          [0.125, 0.24],
          [0.11, 0.32],
          [0.07, 0.34],
          [0.07, 0.39],
          [0.05, 0.41],
          [0.06, 0.45],
          [0, 0.47]
        ],
        hx('#a8852f'),
        { seg: 10, ao: 0.35 },
        false
      );
      for (const a of [-1, 1])
        pipe(
          g,
          [
            [a * 0.11, 0.3, 0],
            [a * 0.17, 0.27, 0],
            [a * 0.15, 0.2, 0],
            [a * 0.11, 0.19, 0]
          ],
          0.011,
          '#8a6a26',
          { seg: 4 }
        );
      pipe(
        g,
        [
          [0, 0.13, 0.1],
          [0, 0.12, 0.17],
          [0, 0.08, 0.17]
        ],
        0.012,
        '#8a6a26',
        { seg: 4 }
      );
      return 0.32;
    },
    g => {
      for (const x of [-0.06, 0.07]) {
        g.push()
          .t(x, 0, 0)
          .ry(x * 3);
        bb(g, 0.095, 0.07, 0.27, '#33291f', { b: 0.02 });
        g.at(0, 0.06, -0.08, g => g.cyl(0.05, 0.048, 0.2, '#3f3226', { seg: 7 }));
        g.pop();
      }
      return 0.28;
    },
    g => {
      bb(g, 0.34, 0.21, 0.13, '#6b4a2c', { b: 0.02 });
      g.at(-0.07, 0.05, 0.066, g => {
        q4(g, [-0.08, -0.02, 0], [0.08, -0.02, 0], [0.08, 0.13, 0], [-0.08, 0.13, 0], '#8f8058');
        for (let i = 0; i < 4; i++) ln(g, [-0.07, 0.01 + i * 0.033, 0.003], [0.07, 0.01 + i * 0.033, 0.003], 0.008, [0, 0, 1], '#4a3c26');
      });
      for (const y of [0.06, 0.14]) (g.push().t(0.11, y, 0.068), disc(g, 0.026, '#c9bfa0', { seg: 7 }), g.pop());
      pipe(
        g,
        [
          [0.14, 0.2, 0],
          [0.2, 0.46, -0.04]
        ],
        0.005,
        '#9a978c',
        { seg: 3 }
      );
      return 0.4;
    },
    g => {
      let x = -0.1;
      for (const q of [1, 0.74, 0.52]) {
        g.at(x, 0, 0.0, g => {
          g.s(q);
          patch(
            g,
            8,
            6,
            (u, v) => {
              const [R, y] = [
                  [0.045, 0],
                  [0.06, 0.05],
                  [0.058, 0.1],
                  [0.036, 0.14],
                  [0.042, 0.175],
                  [0.03, 0.205],
                  [0, 0.22]
                ][Math.round(v * 6)],
                a = -u * TAU;
              return [Math.cos(a) * R, y, Math.sin(a) * R];
            },
            (p, u, v) =>
              v > 0.55 && v < 0.8 && Math.sin(-u * TAU) > 0.5
                ? C('#d9b48c')
                : v > 0.5
                  ? C('#b08a2e')
                  : (Math.round(u * 8) + Math.round(v * 6)) % 3
                    ? C('#9a3226')
                    : C('#c9a23c'),
            { wrap: true }
          );
        });
        x += 0.115 * q + 0.01;
      }
      return 0.28;
    },
    g => {
      bb(g, 0.3, 0.07, 0.2, '#5f7f86', { b: 0.015 });
      g.at(0, 0.07, 0, g => g.box(0.05, 0.12, 0.05, '#8f9088'));
      g.push().t(0, 0.19, 0.0);
      g.s(1, 1, 0.4);
      disc(g, 0.1, '#cfcab8', { seg: 10 });
      g.pop();
      for (const x of [-0.11, 0.11])
        g.at(x, 0.1, 0.02, g =>
          g.lathe(
            [
              [0.02, 0],
              [0.085, 0.03]
            ],
            '#9a988e',
            { seg: 8, open: true }
          )
        );
      g.at(0.11, 0.13, 0.02, g => blob(g, 0.05, 0.035, 0.05, '#8a5a3a', { seg: 6, n: 3, amp: 0.3 }));
      return 0.32;
    },
    g => {
      for (let i = 0; i < 3; i++)
        g.at(-0.09 + i * 0.09, 0, r.f(-0.04, 0.04), g => {
          g.lathe(
            [
              [0.04, 0],
              [0.043, 0.11],
              [0.034, 0.135],
              [0.036, 0.16]
            ],
            hx(r.pick(['#5f7048', '#8a5a2e', '#7a2f28', '#9c8f5a'])),
            { seg: 7, top: '#a8a290' }
          );
        });
      return 0.3;
    },
    g => {
      for (let i = 0; i < 7; i++)
        g.at(r.f(-0.12, 0.12), i > 4 ? 0.06 : 0, r.f(-0.09, 0.09), g => {
          g.t(0, 0.035, 0);
          blob(g, 0.04, 0.035, 0.04, r.pick(['#8a6a3c', '#7a5a34', '#96743f']), { seg: 6, n: 4 });
        });
      return 0.3;
    },
    g => {
      g.ry(r.f(-0.3, 0.3));
      for (let i = 0; i < 4; i++)
        g.at(r.f(-0.01, 0.01), i * 0.035, 0, g => bb(g, 0.2, 0.033, 0.15, r.pick(['#7c3a2e', '#3f5a6a', '#5f6b48', '#a08a5a']), { b: 0.004 }));
      return 0.25;
    },
    g => {
      g.push().rx(-0.25);
      g.lathe(
        [
          [0.0, 0],
          [0.085, 0.0],
          [0.095, 0.03],
          [0.085, 0.17],
          [0.05, 0.21],
          [0.05, 0.23]
        ],
        hx('#46543a'),
        { seg: 9 }
      );
      g.pop();
      return 0.25;
    }
  ];
  for (const row of rows) {
    let x = -W / 2 + 0.16;
    const q = r.shuf([...kinds]);
    for (const f of q) {
      if (x > W / 2 - 0.16) break;
      g.push()
        .t(x, 0, row * D * 0.22 + r.f(-0.02, 0.02))
        .ry(r.f(-0.25, 0.25));
      const w = f(g);
      g.pop();
      x += w * 0.85 + 0.06;
    }
  }
}
/** Pytel písku. */
function sack(g: GB, r: Rng, s: number) {
  const c = r.pick(['#8f8262', '#857a5c', '#99896a', '#7a7358']);
  patch(
    g,
    9,
    5,
    (u, v) => {
      const a = -u * TAU,
        b = ((v * 2 - 1) * PI) / 2,
        P = (t: number, e: number) => Math.sign(t) * Math.abs(t) ** e,
        x = P(Math.cos(b), 0.45) * P(Math.cos(a), 0.55),
        z = P(Math.cos(b), 0.45) * P(Math.sin(a), 0.6),
        n = 1 + (nz(x * 1.5 + s, z * 1.5, v * 3) - 0.5) * 0.16;
      return [x * 0.255 * n, P(Math.sin(b), 0.7) * 0.088 * (1 - 0.3 * Math.abs(x) ** 4) * n - 0.02 * Math.cos(x * 2.6), z * 0.165 * n];
    },
    p => dk(mx(c, '#5a5040', 0.5 * nz2(p[0] * 5 + s, p[1] * 9, p[2] * 5)), 0.72 + (p[1] + 0.09) * 2.4),
    { wrap: true, j: 0.05 }
  );
}

// ═════════════ stromy ═════════════
/** Bříza (převislé větvičky, bílý kmen) nebo topol (vše míří strmě vzhůru). */
function wisp(g: GB, a: V3, b: V3, w: number, x: boolean, c: Cl) {
  const h = w / 2,
    p: V3 = x ? [a[0] - h, a[1], a[2]] : [a[0], a[1], a[2] - h],
    q: V3 = x ? [a[0] + h, a[1], a[2]] : [a[0], a[1], a[2] + h],
    t = dk(c, 1.35);
  t3(g, p, q, b, c, c, t);
  t3(g, q, p, b, c, c, t);
}
/** Holý strom: bříza s převislými proutky, topol jako metla k nebi. */
function tree(g: GB, r: Rng, kind: 'briza' | 'topol') {
  const B = kind == 'briza',
    H = B ? r.f(7.2, 8) : r.f(10, 11),
    s = r.f(0, 50),
    R0 = B ? 0.125 : 0.18,
    n = 11,
    lean = r.f(-0.3, 0.3),
    T: V3[] = [],
    bark = B ? '#e6e2d6' : '#7a705e',
    twig = B ? '#5a4238' : '#6b5c48';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    T.push([lean * t * t + (nz(t * 4 + s, 1) - 0.5) * 0.42 * t, t * H, (nz(t * 4 + s, 7) - 0.5) * 0.42 * t]);
  }
  const mid = (P: V3[], t: number): V3 => {
      const m = P.length - 1,
        q = Math.min(m - 1e-6, t * m),
        i = Math.floor(q);
      return [0, 1, 2].map(k => lp(P[i][k], P[i + 1][k], q - i)) as V3;
    },
    rad = (t: number) => R0 * (1 - t) ** 0.85 + 0.01 + (t < 0.04 ? 0.06 : 0);
  pipe(
    g,
    T,
    T.map((_, i) => rad(i / n)),
    p => {
      const k = nz(Math.atan2(p[2], p[0]) * 2.4 + s, p[1] * 5.3);
      return B
        ? mx(
            mx(dk(bark, 0.85 + 0.3 * nz(p[1] * 3, s)), '#26211e', sst(0.6, 0.74, k) * 0.9 + sst(0.9, 0.1, p[1]) * 0.75),
            twig,
            sst(H * 0.72, H * 0.95, p[1])
          )
        : mx(dk(bark, 0.7 + 0.55 * k), '#3b352b', sst(1.2, 0.1, p[1]) * 0.6);
    },
    { seg: 7 }
  );
  if (B)
    for (let i = 0; i < 26; i++) {
      const t = r.f(0.05, 0.72),
        p = mid(T, t),
        w = rad(t) * r.f(0.7, 1.4);
      g.push()
        .t(...p)
        .ry(r() * TAU)
        .t(0, 0, rad(t));
      ln(g, [-w / 2, 0, 0], [w / 2, r.f(-0.01, 0.01), 0], r.f(0.02, 0.06), [0, 0, 1], '#201b19');
      g.pop();
    }
  const m = B ? 19 : 25;
  for (let i = 0; i < m; i++) {
    const t = lp(B ? 0.27 : 0.12, 0.96, (i + r() * 0.7) / m),
      p = mid(T, t),
      a = i * 2.4 + r.f(-0.5, 0.5),
      k = B ? Math.sin((Math.min(1, (1.08 - t) * 1.45) * PI) / 2) : (1 - t) ** 0.55,
      L = (B ? 2.35 : 3) * k * r.f(0.8, 1.12) + 0.3,
      c = Math.cos(a),
      z = Math.sin(a),
      up = B ? r.f(0.9, 1.6) : r.f(1.7, 2.4),
      l = Math.hypot(1, up),
      P: V3[] = [],
      N = 4;
    for (let q = 0; q <= N; q++) {
      const u = q / N,
        o = ((L * u) / l) * (B ? 1 + 0.3 * u : 1 - 0.28 * u),
        y = ((L * u * up) / l) * (B ? 1.15 - 0.7 * u * u : 1 + 0.12 * u),
        w = (nz(i * 3.3 + u * 3, s) - 0.5) * 0.4 * L * u * (B ? 1 : 0.55);
      P.push([p[0] + c * o - z * w, p[1] + y, p[2] + z * o + c * w]);
    }
    const r0 = Math.min(rad(t) * 0.62, 0.013 + L * 0.015);
    pipe(
      g,
      P,
      P.map((_, q) => (q == N ? 0 : lp(r0, 0.006, q / N))),
      (p, u) => (B ? mx(t < 0.55 && u < 0.35 ? '#a39a8c' : twig, dk(twig, 1.4), u) : mx(dk(bark, 0.8), dk(twig, 1.3), u)),
      { seg: 3 }
    );
    const S = B ? 5 : 4;
    for (let q = 0; q < S; q++) {
      const u = lp(0.3, 0.97, (q + r() * 0.6) / S),
        b = mid(P, u),
        d = a + (q % 2 ? 1 : -1) * r.f(0.4, 1.15),
        l = (B ? r.f(0.6, 1.15) : r.f(0.45, 0.95)) * (0.5 + 0.5 * k),
        C1 = Math.cos(d),
        S1 = Math.sin(d),
        E: V3[] = B
          ? [b, [b[0] + C1 * l * 0.3, b[1] + l * 0.1, b[2] + S1 * l * 0.3], [b[0] + C1 * l * 0.5, b[1] - l * (0.2 + 0.45 * u), b[2] + S1 * l * 0.5]]
          : [b, [b[0] + C1 * l * 0.26, b[1] + l * 0.45, b[2] + S1 * l * 0.26], [b[0] + C1 * l * 0.34, b[1] + l, b[2] + S1 * l * 0.34]];
      const tc = dk(twig, r.f(0.9, 1.4));
      pipe(g, E, [0.0105, 0.0085, 0], tc, { seg: 3 });
      for (let f = 0; f < (B ? 3 : 2); f++) {
        const e = mid(E, 0.3 + f * 0.26 + r() * 0.12),
          h = B ? r.f(0.4, 0.95) : r.f(0.35, 0.7),
          o = r.f(-0.14, 0.14),
          o2 = r.f(-0.14, 0.14);
        wisp(
          g,
          e,
          B ? [e[0] + C1 * 0.08 + o, e[1] - h, e[2] + S1 * 0.08 + o2] : [e[0] + C1 * 0.1 + o, e[1] + h, e[2] + S1 * 0.1 + o2],
          0.017,
          (q + f) % 2 == 0,
          tc
        );
      }
    }
  }
  mound(g, 0.4, 0.4, 0.12, EARTH, { s, seg: 11 });
  if (SEZ.list > 0.03)
    listi(
      g,
      r,
      (u, k) => {
        const p = mid(T, B ? 0.3 + u * 0.68 : 0.18 + u * 0.8);
        return [p, (B ? 2.1 : 1.15) * Math.sin(Math.min(1, (1.1 - u) * 1.35) * (PI / 2)) * k];
      },
      B ? 150 : 170
    );
}
/** Listí v létě a na podzim: natočené kosočtverce v koruně, na podzim i spadané pod stromem. */
function listi(g: GB, r: Rng, kde: (u: number, k: number) => [V3, number], n: number) {
  const N = Math.round(n * 2.1 * SEZ.list);
  for (let i = 0; i < N; i++) {
    const [p, R] = kde(r(), Math.sqrt(r())),
      a = r() * TAU,
      l = r.f(0.09, 0.21),
      x = p[0] + Math.cos(a) * R,
      z = p[2] + Math.sin(a) * R,
      y = p[1] + r.f(-0.3, 0.5),
      c = dk(SEZ.barvy[r.int(0, SEZ.barvy.length - 1)], r.f(0.75, 1.3)),
      q = r() * TAU,
      ux = Math.cos(q) * l,
      uz = Math.sin(q) * l,
      h = r.f(-0.09, 0.09),
      // list visí špičkou dolů a špička je světlejší
      d = l * r.f(0.35, 0.95);
    q4(
      g,
      [x - ux * 0.7, y + d * 0.6, z - uz * 0.7],
      [x + uz * 0.5, y - 0.03 + h, z - ux * 0.5],
      [x + ux, y - d, z + uz],
      [x - uz * 0.5, y + 0.03 - h, z + ux * 0.5],
      dk(c, 0.72),
      c,
      dk(c, 1.28),
      c
    );
  }
  if (SEZ.obd === 3)
    for (let i = 0; i < 26 * SEZ.list + 6; i++) {
      const a = r() * TAU,
        R = r.f(0.3, 1.9),
        l = r.f(0.07, 0.14),
        x = Math.cos(a) * R,
        z = Math.sin(a) * R;
      q4(g, [x - l, 0.03, z], [x, 0.03, z + l], [x + l, 0.03, z], [x, 0.03, z - l], dk(SEZ.barvy[i % SEZ.barvy.length], 0.9));
    }
}

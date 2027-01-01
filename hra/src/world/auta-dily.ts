// Stavebnice vozidel: nátěry podle stavu, plechy, skla, reflektory, kola, náklad, vylepšení a díly kolejových vozů.
// Modely samy jsou v auta3d.ts (silnice, voda, vzduch) a auta-trat.ts (koleje).
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { PropOpt } from './props';
import {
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
  sub,
  add,
  crs,
  nrm,
  q4,
  t3,
  patch,
  pn,
  bb,
  pipe,
  crv,
  ext,
  ln,
  disc,
  blob,
  type V2,
  type V3,
  type C3,
  type Cl,
  type CF,
  type PO
} from './props-street';
import { zar, nos, rot, valec } from './dominanty';

export interface AutoOpt extends PropOpt {
  /** vylepšení, id z VYLEPSENI */ up?: string[];
  /** stav 0–100: pod 40 rez, promáčknutí, chybějící kus */ st?: number;
  /** vrak: bez kol, vybité sklo, otevřená kapota */ vrak?: boolean;
  /** vrak na laně: pod nápravami nemá špalky, ale odtahové vozíky */ vlecen?: boolean;
  /** kolik je naloženo 0–1: bedny a pytle na korbě, na střeše, ve vagonu */ nak?: number;
  /** vlak si kreslí i kousek koleje; true = koleje už na místě jsou */ bezKoleji?: boolean;
  /** kolo za jízdy: rovně, bez stojánku; ráfky a kliky si točí výhled sám */ jede?: boolean;
  /** jen samotná lokomotiva bez pevných vagonů: přípřež nebo postrk */ jen?: boolean;
}

// ═════════════ stavebnice ═════════════
/** Látky: nepatrný záporný svit. Ve hře ho není poznat (−0,002 = 0,2 % lesku), pec na obrázky do garáže podle něj ale rozliší gumu, dřevo a plachtu. */
export const GUMA = -0.002,
  DREVO = -0.004,
  PLACHTA = -0.006,
  KOV = -0.21,
  SKLO = -0.92;
export const TM = '#1b1917',
  GUM = '#242220',
  OCEL = '#5d5a54',
  CHROM = '#a5a298',
  BLATO = '#4b4030',
  RED = '#8d2f22';

/** Řada čísel → body. */
export const B3 = (a: number[]): V3[] => Array.from({ length: a.length / 3 }, (_, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]);
export const B2 = (a: number[]): V2[] => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]]);
export const bar = (c: CF, p: V3, u = 0, v = 0): C3 => (typeof c === 'function' ? c(p, u, v) : C(c));
/** Barva posunutá do místa dílu: skvrny a bláto navazují přes celé vozidlo. */
export const pos =
  (c: CF, x: number, y: number, z: number): CF =>
  p =>
    bar(c, [p[0] + x, p[1] + y, p[2] + z]);

/** V jakém stavu vozidlo je a co všechno na sobě má. */
export interface Stav {
  on: boolean;
  vrak: boolean;
  vlecen: boolean;
  /** pod 40: rez, promáčkliny, něco chybí */ zle: boolean;
  /** 0 skoro nové … 1 propadlé rzí */ rez: number;
  nak: number;
  up: (id: string) => boolean;
  s: number;
}
export function stav(r: Rng, o: AutoOpt): Stav {
  const vrak = !!(o.vrak || o.broken),
    st = Math.max(0, Math.min(100, o.st ?? (vrak ? 8 : 80))) / 100,
    U = new Set(o.up ?? []);
  return {
    on: !!o.on && !vrak,
    vrak,
    vlecen: !!o.vlecen && vrak,
    zle: vrak || st < 0.4,
    rez: vrak ? lp(0.98, 0.78, st) : lp(0.82, 0.1, st ** 0.8),
    nak: vrak ? 0 : Math.max(0, Math.min(1, o.nak ?? 0)),
    up: id => U.has(id),
    s: r.f(0, 40)
  };
}
/** Nátěr: shora vybledlý, dole zablácený, rez podle stavu. k = jak ochotně díl rezne, bl = do jaké výšky stříká bláto (0 = nestříká). */
export const lak = (c: Cl, q: Stav, o: { k?: number; s?: number; f?: number; bl?: number } = {}) => {
  const B = C(c),
    f = o.f ?? 2.4,
    s = q.s + (o.s ?? 0),
    bl = o.bl ?? 0.55,
    k = o.k ?? 1;
  return (p: V3): C3 => {
    const x = p[0] * f + s * 3.7,
      y = p[1] * f + s,
      z = p[2] * f + s * 1.9,
      a = nz2(x, y, z),
      b = nz(x * 0.6 + 9, y * 0.6, z * 0.6),
      w = bl ? Math.max(0, Math.min(1, 1 - p[1] / bl)) : 0,
      t = 0.1 + q.rez * 0.5 * k + w * (0.12 + 0.26 * q.rez);
    let q0 = dk(B, 0.82 + 0.34 * b);
    q0 = mx(q0, mx('#7a3d1f', '#38211a', nz(x * 1.9 + 4, y * 1.9, z * 1.9) * 1.25 - 0.12), sst(1 - t - 0.08, 1 - t + 0.08, a));
    q0 = mx(q0, BLATO, Math.min(0.85, w * (0.45 + 0.7 * b)));
    return bl ? dk(q0, lp(0.6, 1.06, sst(0.05, bl * 1.9, p[1]))) : q0;
  };
};
/** Dřevo: světlejší a tmavší pruhy podél vláken (osa 0 = X, 2 = Z). */
export const drev = (c: Cl, q: Stav, osa = 0, k = 0.5) => {
  const s = q.s * 1.3;
  return (p: V3): C3 => {
    const a = nz2(p[0] * (osa ? 9 : 1.3) + s, p[1] * 9 + s, p[2] * (osa ? 1.3 : 9));
    return mx(dk(c, 1 - k / 2 + k * a), '#5a5348', 0.18 + 0.4 * q.rez * a);
  };
};
/** Plachta a hadry: měkké skvrny, v záhybech tmavší. */
export const platno =
  (c: Cl, q: Stav, k = 0.45) =>
  (p: V3): C3 =>
    mx(dk(c, 1 - k / 2 + k * nz2(p[0] * 2.1 + q.s, p[1] * 2.6, p[2] * 2.1)), '#3a3328', 0.35 * q.rez * nz(p[0] * 3, p[1] * 3 + 5, p[2] * 3));

/** Všemu, co f nakreslí bez vlastního svitu, dá látku. */
export function latka(g: GB, e: number, f: () => void) {
  const od = g.emi.length;
  f();
  for (let i = od; i < g.emi.length; i++) if (g.emi[i] === 0) g.emi[i] = e;
}
/** Nakreslí f na pravém boku a zrcadlově na levém (sd −1): zrcadlení otočí i pořadí vrcholů, ať plochy koukají ven. */
export function obe(g: GB, f: (sd: number) => void) {
  f(1);
  const od = g.pos.length;
  g.push().s(1, 1, -1);
  f(-1);
  g.pop();
  for (let i = od; i < g.pos.length; i += 9)
    for (const A of [g.pos, g.nor, g.col])
      for (let k = i + 3; k < i + 6; k++) {
        const t = A[k];
        A[k] = A[k + 3];
        A[k + 3] = t;
      }
  for (let i = od / 3; i < g.emi.length; i += 3) {
    const t = g.emi[i + 1];
    g.emi[i + 1] = g.emi[i + 2];
    g.emi[i + 2] = t;
  }
}
/** Otočí líc všech trojúhelníků od vrcholu `od` (nápisy položené naležato). `nor` = i to, odkud na ně jde světlo. */
export function prevrat(g: GB, od: number, nor = true) {
  for (let i = od; i < g.pos.length; i += 9)
    for (let k = i + 3; k < i + 6; k++)
      for (const A of [g.pos, g.nor, g.col]) {
        const t = A[k];
        A[k] = A[k + 3];
        A[k + 3] = t;
      }
  if (nor) for (let i = od; i < g.nor.length; i++) g.nor[i] = -g.nor[i];
}
/** Nápis na bok uvnitř obe(): na levém boku se otočí ještě jednou, ať se dá číst i odtud. */
export function naBok(g: GB, sd: number, x: number, y: number, z: number, f: () => void) {
  const od = g.pos.length;
  g.push().t(x, y, z).s(sd, 1, 1);
  f();
  g.pop();
  // zrcadlení boku a zrcadlení nápisu se vyruší: líc se otočit musí, světlo už sedí
  if (sd < 0) prevrat(g, od, false);
}
/** Promáčkne hotové tvary od vrcholu `od`: v každé bouli střed, poloměr a posun; pohnuté plošky dostanou novou normálu. */
export function buch(g: GB, od: number, D: number[][]) {
  const m = g.M.elements,
    P = g.pos,
    T = (x: number, y: number, z: number, w: number): V3 => [0, 1, 2].map(i => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w) as V3;
  for (const [x, y, z, R, a, b, c] of D) {
    const S = T(x, y, z, 1),
      V = T(a, b, c, 0);
    for (let i = od; i < P.length; i += 9) {
      let h = 0;
      for (let j = i; j < i + 9; j += 3) {
        const d = Math.hypot(P[j] - S[0], P[j + 1] - S[1], P[j + 2] - S[2]) / R;
        if (d >= 1) continue;
        const k = (1 - d * d) ** 2;
        h = Math.max(h, k);
        for (let q = 0; q < 3; q++) P[j + q] += V[q] * k;
      }
      if (h < 0.04) continue;
      const A: V3 = [P[i], P[i + 1], P[i + 2]],
        n = nrm(crs(sub([P[i + 3], P[i + 4], P[i + 5]], A), sub([P[i + 6], P[i + 7], P[i + 8]], A)));
      for (let j = 0; j < 9; j++) g.nor[i + j] = n[j % 3];
    }
  }
}

export interface DilO {
  b?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  top?: CF;
  e?: number;
  ao?: number;
  /** jen šest ploch bez sražených hran */ rovny?: boolean;
  dno?: boolean;
}
/** Kvádr: střed půdorysu x,z, spodek y; barva se bere z polohy na vozidle. */
export function dil(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: CF, o: DilO = {}) {
  g.push().t(x, y, z);
  if (o.ry) g.ry(o.ry);
  if (o.rz) g.rz(o.rz);
  if (o.rx) g.rx(o.rx);
  if (o.rovny)
    g.box(w, h, d, hx(bar(c, [x, y + h / 2, z])), {
      e: o.e,
      ao: o.ao ?? 0.18,
      top: o.top === undefined ? undefined : hx(bar(o.top, [x, y + h, z])),
      bottom: o.dno
    });
  else
    bb(g, w, h, d, typeof c === 'function' ? pos(c, x, y, z) : c, {
      b: o.b ?? 0.02,
      top: typeof o.top === 'function' ? pos(o.top, x, y, z) : o.top,
      e: o.e,
      ao: o.ao,
      bottom: o.dno
    });
  g.pop();
}
/** Trubka zadanými body. */
export const tyc = (g: GB, a: number[], R: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number; j?: number } = {}) =>
  pipe(g, B3(a), R, c, { seg: 5, ...o });
/** Trubka hladkou křivkou, n dílů. */
export const had = (g: GB, a: number[], n: number, R: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number } = {}) =>
  pipe(g, crv(B3(a), n), R, c, { seg: 5, ...o });
/** Hranol od bodu k bodu, w do boku, h na výšku. */
export const lat = (g: GB, a: number[], w: number, h: number, c: CF, o: { n?: number; cap?: boolean; up?: V3; e?: number } = {}) =>
  nos(g, [a[0], a[1], a[2]], [a[3], a[4], a[5]], w, h, c, o);
/** Řezy spojené do pláště (všechny stejně bodů). Dvakrát stejný bod po sobě = ostrá hrana. Líc: bod × řez. */
export const plast = (g: GB, S: V3[][], c: CF, o: PO = {}) => {
  const n = S[0].length - 1,
    m = S.length - 1;
  patch(g, n, m, (u, v) => S[Math.round(v * m)][Math.round(u * n)], c, o);
};
/** Zavřené čelo řezu vějířem ze středu; otoc = líc na druhou stranu. */
export function celo(g: GB, S: V3[], c: CF, otoc = false, e = 0) {
  const m = [0, 1, 2].map(i => S.reduce((a, p) => a + p[i], 0) / S.length) as V3,
    k = bar(c, m);
  for (let i = 0; i < S.length; i++) {
    const a = S[i],
      b = S[(i + 1) % S.length];
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-5) continue;
    otoc ? t3(g, m, b, a, k, bar(c, b), bar(c, a), e) : t3(g, m, a, b, k, bar(c, a), bar(c, b), e);
  }
}
/** Plech ze čtyř rohů (zvenku proti směru hodin), tloušťka t dovnitř; nu × nv polí kvůli skvrnám. */
export function plech(g: GB, a: number[], t: number, c: CF, o: { nu?: number; nv?: number; e?: number; rub?: boolean } = {}) {
  const P = B3(a),
    n = nrm(crs(sub(P[1], P[0]), sub(P[3], P[0]))),
    I = P.map(p => add(p, n, -t));
  pn(g, P[0], P[1], P[2], P[3], o.nu ?? 1, o.nv ?? 1, c, { e: o.e });
  for (let i = 0; i < 4; i++) {
    const k = (i + 1) % 4,
      A = dk(bar(c, P[i]), 1.12),
      B = dk(bar(c, P[k]), 1.12);
    q4(g, P[i], I[i], I[k], P[k], A, A, B, B, o.e ?? 0);
  }
  if (o.rub) q4(g, I[1], I[0], I[3], I[2], dk(bar(c, P[1]), 0.6), dk(bar(c, P[0]), 0.6), dk(bar(c, P[3]), 0.7), dk(bar(c, P[2]), 0.7), o.e ?? 0);
}
/** Čára po ploše: spára dveří, lišta. */
export const cara = (g: GB, a: number[], w: number, n: V3, c: Cl, e = 0) => ln(g, [a[0], a[1], a[2]], [a[3], a[4], a[5]], w, n, c, e);

/** Vyklene normály všeho od místa od: slunce pak na skle zableskne jen ve skvrně, ne celou tabulí. */
export function vyklenout(g: GB, od: number, k: number) {
  const n = g.pos.length,
    c = [0, 0, 0];
  let R = 0;
  for (let i = od; i < n; i++) c[i % 3] += (g.pos[i] * 3) / (n - od);
  for (let i = od; i < n; i += 3) R = Math.max(R, Math.hypot(g.pos[i] - c[0], g.pos[i + 1] - c[1], g.pos[i + 2] - c[2]));
  for (let i = od; i < n; i += 3) {
    const v = nrm([0, 1, 2].map(j => g.nor[i + j] + ((g.pos[i + j] - c[j]) / R) * k) as V3);
    for (let j = 0; j < 3; j++) g.nor[i + j] = v[j];
  }
}
/** Sklo ze čtyř rohů: dole tmavé, nahoře odlesk oblohy. sv = teplo a světlo kabiny (0–1), rozb = zbyly jen střepy v rámu, sil = obrysy sedaček před světlem [střed, šířka, výška]. */
export function sklo(
  g: GB,
  r: Rng,
  a: number[] | V3[],
  o: { sv?: number; rozb?: boolean; n?: number; prask?: boolean; sil?: number[][]; e?: number } = {}
) {
  const [A, B, D, E] = typeof a[0] === 'number' ? B3(a as number[]) : (a as V3[]),
    M = (u: number, v: number): V3 => [0, 1, 2].map(i => lp(lp(A[i], B[i], u), lp(E[i], D[i], u), v)) as V3,
    N = nrm(crs(sub(B, A), sub(E, A))),
    n = o.n ?? 1;
  if (o.rozb) {
    for (let i = 0; i < 4; i++) {
      const u = r.f(0, 0.75),
        h = i % 2 ? 1 : 0,
        k = r.f(0.15, 0.55),
        T = [M(u, h), M(u + r.f(0.12, 0.25), h), M(u + r.f(0, 0.2), h ? 1 - k : k)];
      h ? t3(g, T[1], T[0], T[2], '#8ea1a4', '#6f8386', '#5b6c70', -0.7) : t3(g, T[0], T[1], T[2], '#6f8386', '#8ea1a4', '#5b6c70', -0.7);
    }
    return;
  }
  if (o.sv) {
    const [c, e] = zar('#ff9a3c', 0.4 * o.sv),
      [d] = zar('#ffc878', 0.4 * o.sv),
      K = (u: number, v: number) => dk(mx(c, d, v * 0.9), 0.34 + 0.72 * v * (1 - 0.35 * Math.abs(u - 0.45) * 2));
    for (let i = 0; i < n; i++)
      for (const [v, w] of [
        [0, 0.5],
        [0.5, 1]
      ])
        q4(g, M(i / n, v), M((i + 1) / n, v), M((i + 1) / n, w), M(i / n, w), K(i / n, v), K((i + 1) / n, v), K((i + 1) / n, w), K(i / n, w), e, 0);
    for (const [u, w, h] of o.sil ?? []) {
      const P = [M(u - w / 2, 0), M(u + w / 2, 0), M(u + w * 0.46, h * 0.8), M(u + w * 0.26, h), M(u - w * 0.26, h), M(u - w * 0.46, h * 0.8)].map(
          p => add(p, N, 0.004)
        ),
        s = dk(c, 0.09);
      for (let i = 1; i < 5; i++) t3(g, P[0], P[i], P[i + 1], s, s, s, e, 0);
    }
  } else {
    const K = (u: number, v: number) =>
      mx(mx('#1c2628', '#5f7378', v * 0.75 + u * 0.35 - 0.1), '#93a3a3', 0.5 * sst(0.55, 0.8, nz2(u * 3 + A[0], v * 2 + A[2] * 3, A[1])));
    const od = g.pos.length;
    for (let i = 0; i < n; i++)
      q4(
        g,
        M(i / n, 0),
        M((i + 1) / n, 0),
        M((i + 1) / n, 1),
        M(i / n, 1),
        K(i / n, 0),
        K((i + 1) / n, 0),
        K((i + 1) / n, 1),
        K(i / n, 1),
        o.e ?? SKLO,
        0
      );
    vyklenout(g, od, 0.75);
  }
  if (o.prask) {
    const h = [r.f(0.3, 0.7), r.f(0.35, 0.65)];
    for (let i = 0; i < 6; i++) {
      const w = (i / 6) * TAU + r();
      ln(
        g,
        add(M(h[0], h[1]), N, 0.006),
        add(M(Math.max(0, Math.min(1, h[0] + Math.cos(w) * 0.45)), Math.max(0, Math.min(1, h[1] + Math.sin(w) * 0.45))), N, 0.006),
        0.012,
        N,
        '#c3ccca'
      );
    }
  }
}
/** Reflektor čelem k +X. Svítí, je zhasnutý, nebo po něm zbyla díra. */
export function reflektor(
  g: GB,
  x: number,
  y: number,
  z: number,
  R: number,
  q: Stav,
  o: { pryc?: boolean; kruh?: CF; hl?: number; seg?: number; ry?: number } = {}
) {
  const n = o.seg ?? 12,
    h = o.hl ?? 0.05;
  g.push()
    .t(x, y, z)
    .ry(PI / 2 + (o.ry ?? 0));
  if (o.kruh !== null) {
    g.push().rx(PI / 2);
    rot(g, B2([R * 1.05, -h, R * 1.2, 0, R * 1.18, 0.014, R, 0.004]), o.kruh ?? CHROM, { seg: n, e: -0.45 });
    g.pop();
  }
  if (o.pryc) {
    g.t(0, 0, -h * 0.5);
    disc(g, R * 1.02, '#0b0a09', { seg: n, mid: '#1d1815' });
    if (h > 0.03) tyc(g, [0, 0, 0, R * 0.3, -R * 0.4, 0.05, R * 0.2, -R * 1.1, 0.06], 0.009, '#5a2f1c', { seg: 3 });
  } else if (q.on) {
    const [c, e] = zar('#ffe0a0', 1.5);
    disc(g, R, dk(c, 0.75), { seg: n, mid: zar('#fff3d6', 1.5)[0], e });
  } else disc(g, R, '#7d8a88', { seg: n, mid: '#cfd8d2', e: -0.75 });
  g.pop();
}
/** Malé světlo (blinkr, koncovka) jako krabička čelem k ose X; dir ±1. */
export function svetylko(g: GB, x: number, y: number, z: number, h: number, w: number, c: Cl, on: boolean, dir = 1, t = 0.025) {
  const [k, e] = zar(c, 0.9);
  dil(g, x + (dir * t) / 2, y, z, t, h, w, on ? k : dk(c, 0.75), { rovny: true, ao: 0, e: on ? e : -0.4 });
}

/** Kolo s pneumatikou: osa Z, líc k +Z, střed v počátku. drap = hrubý vzorek, dvoj = dvojmontáž (široké, disk hluboko), retez = sněhový řetěz. */
export function kolo(
  g: GB,
  R: number,
  w: number,
  disk: CF,
  o: { seg?: number; drap?: boolean; k?: number; dvoj?: boolean; retez?: boolean; sr?: number; naboj?: Cl } = {}
) {
  const seg = o.seg ?? 16,
    k = o.k ?? 0.6,
    h = w / 2,
    P = B2([R * 0.9, -h, R, -h + w * 0.2, R, h - w * 0.2, R * 0.93, h, R * k * 1.02, h - 0.012]),
    D = o.dvoj
      ? B2([R * k, h - 0.015, R * k * 0.95, -h * 0.35, R * 0.34, -h * 0.25, R * 0.28, h * 0.3, 0, h * 0.34])
      : B2([R * k, h - 0.02, R * k * 0.88, h - w * 0.34, R * 0.34, h - w * 0.2, R * 0.27, h + 0.004, 0, h + 0.014]);
  g.push().rx(PI / 2);
  latka(g, GUMA, () => {
    const n = P.length - 1;
    patch(
      g,
      seg,
      n,
      (u, v) => {
        const j = Math.round(v * n),
          i = Math.round(u * seg),
          a = -u * TAU,
          z = o.drap && (j === 1 || j === 2) && i % 2 ? 0.955 : 1;
        return [Math.cos(a) * P[j][0] * z, P[j][1], Math.sin(a) * P[j][0] * z];
      },
      (p, u, v) => {
        const i = Math.round(u * seg),
          j = Math.round(v * n);
        return mx(dk(GUM, j === 1 || j === 2 ? (i % 2 ? 0.7 : 1.25) : 1.05), BLATO, 0.12 + 0.3 * nz(i * 1.3, R * 7, v * 3));
      },
      { wrap: true, j: 0.06 }
    );
  });
  rot(g, D, disk, { seg });
  g.pop();
  if (o.sr)
    for (let i = 0; i < o.sr; i++) {
      const a = ((i + 0.5) / o.sr) * TAU,
        q = R * k * 0.62;
      g.at(Math.cos(a) * q, Math.sin(a) * q - 0.012, o.dvoj ? -h * 0.3 : h - w * 0.26, g =>
        g.box(0.028, 0.026, 0.03, hx(o.naboj ?? '#2a2724'), { ao: 0 })
      );
    }
  if (o.retez) {
    const c = '#8f8b82',
      m = 7;
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU,
        T: V3 = [Math.cos(a), Math.sin(a), 0];
      nos(g, [T[0] * (R + 0.012), T[1] * (R + 0.012), -h * 0.9], [T[0] * (R + 0.012), T[1] * (R + 0.012), h * 0.9], 0.05, 0.03, c, {
        up: T,
        cap: false,
        e: KOV
      });
      nos(g, [T[0] * (R + 0.012), T[1] * (R + 0.012), h * 0.9], [T[0] * R * 0.72, T[1] * R * 0.72, h + 0.02], 0.04, 0.02, c, {
        up: [0, 0, 1],
        cap: false,
        e: KOV
      });
    }
    tyc(
      g,
      Array.from({ length: 8 }, (_, i) => [Math.cos((i / 7) * TAU) * R * 0.72, Math.sin((i / 7) * TAU) * R * 0.72, h + 0.022]).flat(),
      0.014,
      c,
      { seg: 3, e: KOV }
    );
  }
}
/** Náboj bez kola: buben, šrouby, na zemi cihly nebo špalek. */
export function naboj(g: GB, R: number, q: Stav) {
  g.push().rx(PI / 2);
  rot(g, B2([R, -0.09, R, 0.02, R * 0.45, 0.03, R * 0.4, 0.07, 0, 0.075]), lak('#5a3a26', q, { bl: 0 }), { seg: 10 });
  g.pop();
}

// ═════════════ náklad ═════════════
/** Bedna z prken: spodek uprostřed x,z ve výšce y. hrubá = bez rohových lišt (do velkých hromad). */
export function bedna(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, q: Stav, ry = 0, hruba = false) {
  latka(g, DREVO, () => {
    g.push().t(x, y, z).ry(ry);
    const D = drev(c, q),
      S = dk(c, 0.42),
      L = dk(c, 1.22);
    pn(g, [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], 2, 1, p => dk(D(p), 1.08));
    for (let i = 0; i < 4; i++) {
      const a = i % 2 ? d : w,
        n = (i % 2 ? w : d) / 2;
      g.push().ry((i * PI) / 2);
      const k = p => dk(D([p[0] + i, p[1], p[2]]), lp(0.72, 1, p[1] / h));
      pn(g, [-a / 2, 0, n], [a / 2, 0, n], [a / 2, h, n], [-a / 2, h, n], 1, 1, k as any);
      for (const v of hruba ? [0.5] : [0.36, 0.68]) cara(g, [-a / 2, h * v, n + 0.003, a / 2, h * v, n + 0.003], 0.018, [0, 0, 1], S);
      for (const m of hruba ? [] : [-1, 1]) {
        const X = m * (a / 2 - 0.04);
        q4(g, [X - 0.04, 0, n + 0.012], [X + 0.04, 0, n + 0.012], [X + 0.04, h, n + 0.012], [X - 0.04, h, n + 0.012], dk(L, 0.8), dk(L, 0.8), L, L);
      }
      g.pop();
    }
    g.pop();
  });
}
/** Ležící nebo stojící pytel. */
export function pytel(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, q: Stav, ry = 0) {
  latka(g, PLACHTA, () => {
    g.push()
      .t(x, y + h / 2, z)
      .ry(ry);
    const s = q.s + x * 3 + z * 7;
    blob(g, w / 2, h / 2, d / 2, p => dk(c, 0.7 + 0.45 * nz2(p[0] * 5 + s, p[1] * 5, p[2] * 5) + (p[1] / h) * 0.45), {
      seg: 8,
      n: 4,
      pow: 0.7,
      amp: 0.13,
      s
    });
    g.pop();
  });
}
/** Cestovní kufr naležato s řemeny a držadlem. */
export function kufr(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, q: Stav, ry = 0) {
  latka(g, PLACHTA, () => {
    g.push().t(x, y, z).ry(ry);
    bb(g, w, h, d, platno(c, q), { b: 0.03, edge: dk(c, 0.7) });
    for (const k of [-0.27, 0.27]) {
      cara(g, [k * w, h + 0.004, d / 2, k * w, h + 0.004, -d / 2], 0.035, [0, 1, 0], '#2c2018');
      cara(g, [k * w, 0, d / 2 + 0.004, k * w, h, d / 2 + 0.004], 0.035, [0, 0, 1], '#2c2018');
    }
    tyc(g, [-0.07, h * 0.6, d / 2, -0.05, h * 0.6, d / 2 + 0.04, 0.05, h * 0.6, d / 2 + 0.04, 0.07, h * 0.6, d / 2], 0.011, '#1f1712', { seg: 3 });
    g.pop();
  });
}
/** Sud nastojato. */
export function sudek(g: GB, x: number, y: number, z: number, R: number, h: number, c: Cl, q: Stav) {
  const P = lak(c, q, { k: 1.4, bl: 0, s: x * 3 });
  g.push().t(x, y, z);
  rot(
    g,
    B2([
      R * 0.98,
      0,
      R * 0.98,
      h * 0.31,
      R * 1.05,
      h * 0.34,
      R * 0.98,
      h * 0.37,
      R * 0.98,
      h * 0.64,
      R * 1.05,
      h * 0.67,
      R * 0.98,
      h * 0.7,
      R * 0.98,
      h
    ]),
    p => dk(P([p[0], p[1] + 1, p[2]]), lp(0.7, 1.05, p[1] / h)),
    { seg: 9, e: KOV * 0.4 }
  );
  rot(g, B2([R, h, R * 0.92, h * 0.975, 0, h * 0.975]), p => dk(P([p[0], 2, p[2]]), 0.85), { seg: 9 });
  g.pop();
}
/** Kanystr s prolisem, uchem a uzávěrem. Úzkou stranou k +Z, stojí na y. */
export function kanystr(g: GB, x: number, y: number, z: number, c: Cl, q: Stav, o: { ry?: number; rz?: number; k?: number } = {}) {
  const P = lak(c, q, { bl: 0, k: 1.2, s: x });
  g.push().t(x, y, z);
  if (o.ry) g.ry(o.ry);
  if (o.rz) g.rz(o.rz);
  g.s(o.k ?? 1);
  bb(g, 0.34, 0.4, 0.16, p => dk(P([p[0], p[1] + 1, p[2]]), lp(0.75, 1.05, p[1] / 0.4)), { b: 0.03 });
  for (const s of [1, -1])
    for (const m of [1, -1]) cara(g, [-0.11, m > 0 ? 0.05 : 0.33, s * 0.083, 0.11, m > 0 ? 0.33 : 0.05, s * 0.083], 0.035, [0, 0, s], dk(c, 0.55));
  for (const s of [-0.045, 0.045]) tyc(g, [-0.09, 0.4, s, 0, 0.46, s, 0.09, 0.4, s], 0.013, dk(c, 0.8), { seg: 3 });
  valec(g, [0.13, 0.38, 0], [0.165, 0.45, 0], 0.035, dk(c, 0.6), 5);
  g.pop();
}
/** Naskládá náklad na plochu x0..x1 × z0..z1 ve výšce y, nejvýš v vrstev; nak = zaplnění. Co je pod jinou věcí, je jen hrubé. Vrací výšku nákladu v místě x, z. */
export function naklad(
  g: GB,
  r: Rng,
  q: Stav,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
  v: number,
  o: { krok?: number; h?: number; sud?: boolean; nak?: number; kufry?: boolean; hrube?: boolean } = {}
) {
  const nak = o.nak ?? q.nak,
    K = o.krok ?? 0.8,
    H = o.h ?? 0.46,
    nx = Math.max(1, Math.round((x1 - x0) / K)),
    nz0 = Math.max(1, Math.round((z1 - z0) / K)),
    dx = (x1 - x0) / nx,
    dz = (z1 - z0) / nz0,
    N: number[] = Array(nx * nz0).fill(0),
    V: number[] = Array(nx * nz0).fill(y);
  let n = Math.round(nx * nz0 * v * nak);
  for (let l = 0; l < v; l++) for (const i of r.shuf(N.map((_, i) => i))) if (n-- > 0) N[i]++;
  for (let b = 0; b < N.length; b++) {
    const X = x0 + ((b % nx) + 0.5) * dx,
      Z = z0 + (Math.floor(b / nx) + 0.5) * dz;
    for (let l = 0; l < N[b]; l++) {
      const t = r(),
        Y = V[b],
        spod = l < N[b] - 1,
        c = r.pick(['#8a7450', '#9c875f', '#726248', '#5f6a48']);
      let h = H * r.f(0.8, 1.05);
      if (spod) latka(g, DREVO, () => dil(g, X, Y, Z, dx * 0.93, h, dz * 0.93, dk(c, 0.8), { rovny: true }));
      else if (o.sud && t > 0.8 && l === 0) sudek(g, X, Y, Z, Math.min(dx, dz) * 0.4, (h = H * 1.5), r.pick(['#4d6470', '#6f4a34', '#5a6248']), q);
      else if (o.kufry && t > 0.74)
        kufr(g, X, Y, Z, dx * 0.96, (h = H * 0.62), dz * 0.86, r.pick(['#6b3a28', '#7a5a3a', '#3f4a44']), q, r.f(-0.12, 0.12));
      else if (t > 0.46)
        pytel(g, X, Y - 0.02, Z, dx * 1.02, (h = H * 0.72), dz * 0.98, r.pick(['#a08a62', '#8d7c5c', '#b09a70', '#7c7862']), q, r.f(-0.15, 0.15));
      else bedna(g, X, Y, Z, dx * r.f(0.84, 0.95), h, dz * r.f(0.84, 0.95), c, q, r.f(-0.06, 0.06), o.hrube);
      V[b] = Y + h;
    }
  }
  return (x: number, z: number) => {
    const i = Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / dx))),
      k = Math.max(0, Math.min(nz0 - 1, Math.floor((z - z0) / dz)));
    return V[k * nx + i];
  };
}
/** Provaz přes náklad v rovině x = konst.: od kraje ke kraji z ve výšce y, napnutý přes horní hrany (obal shora). */
export function provaz(g: GB, x: number, z: number, y: number, v: (x: number, z: number) => number, c: Cl = '#b39a68') {
  const n = 8,
    P: V2[] = [[-z, y]];
  for (let i = 0; i <= n; i++) {
    const Z = lp(-z * 0.93, z * 0.93, i / n);
    P.push([Z, Math.max(v(x, Z - 0.02), v(x, Z + 0.02)) + 0.015]);
  }
  P.push([z, y]);
  const H: V2[] = [];
  for (const p of P) {
    while (H.length > 1 && (H.at(-1)![0] - H.at(-2)![0]) * (p[1] - H.at(-2)![1]) - (H.at(-1)![1] - H.at(-2)![1]) * (p[0] - H.at(-2)![0]) >= 0)
      H.pop();
    H.push(p);
  }
  tyc(
    g,
    H.flatMap(p => [x, p[1], p[0]]),
    0.013,
    c,
    { seg: 3 }
  );
}

// ═════════════ vylepšení ═════════════
/** Kulomet na čepu, hlaveň k +X, pata v počátku. */
export function kulomet(g: GB, q: Stav, o: { stit?: boolean; h?: number; k?: number } = {}) {
  const c = '#33342f',
    h = o.h ?? 0.34,
    S = lak('#59603f', q, { bl: 0, k: 0.9 });
  g.push().s(o.k ?? 1);
  rot(g, B2([0.17, 0, 0.15, 0.035, 0.04, 0.06, 0.035, h]), OCEL, { seg: 7, e: KOV });
  g.t(0, h, 0).rz(0.05);
  dil(g, 0, -0.02, 0, 0.16, 0.1, 0.1, '#45443c', { b: 0.015, e: KOV });
  dil(g, -0.05, 0.05, 0, 0.5, 0.13, 0.09, c, { b: 0.018, e: KOV });
  g.push()
    .t(0.2, 0.12, 0)
    .rz(-PI / 2);
  rot(
    g,
    B2([0.046, 0, 0.046, 0.42, 0.023, 0.46, 0.023, 0.78, 0.038, 0.8, 0.038, 0.88, 0, 0.88]),
    (p, u, v) => dk(c, Math.round(v * 6) === 1 ? 1.7 : 1),
    { seg: 6, e: KOV }
  );
  g.pop();
  for (const [i, s] of [0, 1, 2, 3].flatMap(i => [
    [i, 1],
    [i, -1]
  ]))
    cara(g, [0.27 + i * 0.1, 0.095, s * 0.046, 0.27 + i * 0.1, 0.145, s * 0.046], 0.035, [0, 0, s], '#0e0d0c');
  dil(g, -0.02, 0.0, 0.12, 0.2, 0.16, 0.13, S, { b: 0.012 });
  tyc(g, [-0.02, 0.15, 0.1, -0.02, 0.2, 0.07, 0, 0.17, 0.03], 0.02, '#a8893e', { seg: 4, e: KOV });
  for (const z of [-0.045, 0.045]) tyc(g, [-0.3, 0.1, z, -0.4, 0.12, z * 1.6, -0.4, 0.0, z * 1.6], 0.014, '#4a3524', { seg: 4 });
  if (o.stit !== false)
    obe(g, sd => {
      plech(g, [0.2, -0.1, 0.05, 0.08, -0.1, 0.36, 0.05, 0.3, 0.32, 0.17, 0.4, 0.05], 0.018, p => S([p[0] + sd, p[1] + 1, p[2]]), {
        nu: 2,
        nv: 2,
        rub: true
      });
    });
  g.pop();
}
/** Prutová anténa s izolátorem a pružinou; praporek, ať je vidět i z dálky. */
export function antena(g: GB, x: number, y: number, z: number, h: number, o: { ohyb?: number; c?: Cl } = {}) {
  const b = o.ohyb ?? 0.12;
  g.push().t(x, y, z);
  rot(g, B2([0.055, 0, 0.05, 0.035, 0.028, 0.055, 0.026, 0.1]), '#cfc6ac', { seg: 6 });
  rot(g, B2([0.03, 0.1, 0.022, 0.14, 0.03, 0.17, 0.012, 0.21]), OCEL, { seg: 5, e: KOV });
  had(g, [0, 0.2, 0, -b * 0.15, h * 0.4, 0, -b * 0.5, h * 0.75, 0, -b * 1.1, h, 0], 6, [0.014, 0.013, 0.012, 0.011, 0.011, 0.01, 0.01], '#2a2926', {
    seg: 4
  });
  const T: V3 = [-b * 1.02, h - 0.02, 0],
    c = o.c ?? '#a8362a';
  for (const s of [1, -1])
    t3(
      g,
      T,
      ...((s > 0
        ? [
            [T[0] - 0.2, h - 0.09, 0.02],
            [T[0] + 0.02, h - 0.16, 0]
          ]
        : [
            [T[0] + 0.02, h - 0.16, 0],
            [T[0] - 0.2, h - 0.09, 0.02]
          ]) as [V3, V3]),
      c,
      dk(c, 0.8),
      c,
      PLACHTA
    );
  g.pop();
}
/** Komínek kamínek: roura s prstenci, stříškou a kovem zbarveným horkem; při topení v ústí žhne. */
export function kominek(g: GB, x: number, y: number, z: number, h: number, q: Stav, o: { R?: number; kol?: number } = {}) {
  const R = o.R ?? 0.06,
    hor = !q.vrak,
    T = (p: V3): C3 => {
      const t = p[1] / h + 0.12 * (nz(p[0] * 30, p[1] * 9, p[2] * 30) - 0.5);
      return hor
        ? mx(mx(mx('#34312e', '#5b4a55', sst(0.3, 0.5, t)), '#8a5a2c', sst(0.48, 0.68, t)), '#c2622a', sst(0.72, 0.98, t))
        : mx('#4a3a30', '#6b3a20', nz(p[1] * 6, x));
    };
  g.push().t(x, y, z);
  rot(g, B2([R * 2.1, 0, R * 1.15, 0.035]), '#3a3632', { seg: 8 });
  rot(g, B2([R, 0.02, R, h * 0.45, R * 1.14, h * 0.46, R * 1.14, h * 0.52, R, h * 0.53, R, h * 0.8, R * 1.02, h]), T, { seg: 8 });
  const [c, e] = zar('#ff7a28', 1.1);
  g.at(0, h - 0.02, 0, g => {
    g.push().rx(-PI / 2);
    disc(g, R * 0.98, hor && q.on ? c : '#120e0c', { seg: 9, e: hor && q.on ? e : 0 });
    g.pop();
  });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    lat(
      g,
      [Math.cos(a) * R * 0.9, h - 0.02, Math.sin(a) * R * 0.9, Math.cos(a) * R * 1.1, h + R * 1.3, Math.sin(a) * R * 1.1],
      0.012,
      0.012,
      '#4a3026',
      { cap: false }
    );
  }
  const [c2, e2] = zar('#ff8a3a', 0.35);
  g.t(0, h + R * 1.25, 0);
  rot(g, B2([R * 1.95, 0, 0, R * 1.05]), hor ? '#6b4433' : '#5a3524', { seg: 8 });
  rot(g, B2([0, R * 0.25, R * 1.9, -0.004]), hor && q.on ? c2 : '#241c18', { seg: 8, e: hor && q.on ? e2 : 0 });
  g.pop();
}
/** Pluh: dvě prohnuté radlice do klínu s výstražnými pruhy, břit v x, vzadu šířka 2·b, délka klínu L; vzpěry dozadu o zad. */
export function pluh(g: GB, x: number, y: number, b: number, h: number, L: number, q: Stav, o: { zad?: number } = {}) {
  const P = lak('#b06a34', q, { k: 1.1, bl: 0, f: 3.4 }),
    V = [0, 0.16, 0.6, 1],
    X = [0, -0.07, -0.11, -0.02],
    B = (u: number, k: number, d = 0): V3 => {
      const t = V[k],
        n = [b / Math.hypot(b, L), L / Math.hypot(b, L)];
      return [x + X[k] * (h / 0.45) - L * u + n[0] * d, y + h * t * lp(1, 1.14, u), 0.004 + b * u + n[1] * d];
    };
  obe(g, sd => {
    patch(
      g,
      4,
      3,
      (u, v) => B(1 - u, Math.round(v * 3)),
      (p, u, v) => {
        const c = P([p[0], p[1], p[2] * sd]);
        return v < 0.1 ? mx(c, '#c4c0b4', 0.8) : v < 0.4 ? mx(c, '#a9a498', 0.45) : c;
      },
      { both: true, e: KOV * 0.6 }
    );
    // žluté šikmé pruhy na horní polovině radlice
    for (const u of [0.1, 0.4, 0.7])
      q4(g, B(u + 0.13, 2, 0.008), B(u, 2, 0.008), B(u + 0.1, 3, 0.008), B(u + 0.23, 3, 0.008), '#dcb23a', '#dcb23a', '#ecc858', '#ecc858');
    lat(g, [...B(0, 3), ...B(1, 3)], 0.045, 0.035, P, { n: 2 });
    const z = o.zad ?? 0.12;
    for (const [u, w] of [
      [0.36, 0.4],
      [0.82, 0.62]
    ]) {
      const S = B(u, 2);
      lat(g, [S[0] - 0.05, S[1] - 0.03, S[2], x - L - z, y + h * 0.7, b * w], 0.05, 0.05, TM, { cap: false });
    }
  });
}
/** Skrýš: obyčejná prkenná bedna pod podvozkem, stažená páskem. */
export function skrys(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, q: Stav) {
  latka(g, DREVO, () => {
    const c = drev('#5b4a36', q);
    dil(g, x, y, z, w, h, d, p => dk(c(p), 0.85), { b: 0.012, dno: true });
    for (const s of [1, -1]) {
      cara(
        g,
        s > 0
          ? [x - w / 2, y + h * 0.5, z + d / 2 + 0.003, x + w / 2, y + h * 0.5, z + d / 2 + 0.003]
          : [x + w / 2, y + h * 0.5, z - d / 2 - 0.003, x - w / 2, y + h * 0.5, z - d / 2 - 0.003],
        0.016,
        [0, 0, s],
        '#1d1712'
      );
      for (const k of [-0.32, 0.32])
        dil(g, x + k * w, y - 0.008, z + s * (d / 2 + 0.002), 0.04, h + 0.012, 0.012, '#3b3631', { rovny: true, e: KOV });
    }
  });
}
/** Navařený plech s nýty; pr = průzor [u0, v0, u1, v1] v poměru k plechu. Rohy zvenku proti směru hodin. */
export function pancir(g: GB, a: number[], q: Stav, o: { pr?: number[]; c?: CF; t?: number; ny?: number } = {}) {
  const P = B3(a),
    n = nrm(crs(sub(P[1], P[0]), sub(P[3], P[0]))),
    // nátěr soupravy jde přes pláty plynule, každý plát je jen o chlup jiný
    ton = 0.88 + 0.24 * nz(a[0] * 3.1, a[1] * 2.7, a[2] * 1.9),
    fce = typeof o.c === 'function' ? o.c : null,
    c = fce ? (p: V3) => dk(bar(fce, p), ton) : lak((o.c as Cl) ?? '#76756f', q, { k: 1.25, bl: 0.3, f: 3.2, s: a[0] * 2 }),
    deli = (A: V3, B: V3) => (fce ? Math.max(2, Math.ceil(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) / 0.42)) : 2),
    M = (u: number, v: number, d: number): V3 => add([0, 1, 2].map(i => lp(lp(P[0][i], P[1][i], u), lp(P[3][i], P[2][i], u), v)) as V3, n, d);
  plech(g, a, o.t ?? 0.02, c, { nu: deli(P[0], P[1]), nv: deli(P[0], P[3]), e: KOV * 0.14 });
  if (o.pr) {
    const [u0, v0, u1, v1] = o.pr,
      R = [M(u0, v0, 0.004), M(u1, v0, 0.004), M(u1, v1, 0.004), M(u0, v1, 0.004)];
    q4(g, R[0], R[1], R[2], R[3], '#080707');
    const u = (u1 - u0) * 0.12,
      K = dk(c(R[3]), 1.2);
    q4(
      g,
      M(u0 - u, v1, 0.045),
      M(u1 + u, v1, 0.045),
      M(u1 + u, v1 + (v1 - v0) * 0.45, 0.004),
      M(u0 - u, v1 + (v1 - v0) * 0.45, 0.004),
      dk(K, 0.8),
      dk(K, 0.8),
      K,
      K,
      KOV * 0.2
    );
  }
  const m = o.ny ?? 3;
  for (let i = 0; i < m; i++)
    for (const v of [0.08, 0.92]) {
      const u = 0.08 + (0.84 * i) / (m - 1 || 1),
        S = M(u, v, 0.014),
        e = 0.016,
        U = nrm(sub(P[1], P[0])),
        W = crs(n, U),
        F = (x: number, y: number) => add(add(add(S, U, x * e), W, y * e), n, -0.012);
      for (const [A, B] of [
        [
          [-1, -1],
          [1, -1]
        ],
        [
          [1, -1],
          [1, 1]
        ],
        [
          [1, 1],
          [-1, 1]
        ],
        [
          [-1, 1],
          [-1, -1]
        ]
      ])
        t3(g, S, F(A[0], A[1]), F(B[0], B[1]), '#7d786c', '#3c3933', '#3c3933', KOV * 0.7);
    }
}
/** Válcová nádrž s pásy: osa podél X (nebo Z), střed v x,y,z. */
export function nadrz(g: GB, x: number, y: number, z: number, R: number, L: number, c: Cl, q: Stav, osaZ = false) {
  const P = lak(c, q, { bl: 0, k: 1.1, s: 7 });
  g.push().t(x, y, z);
  if (osaZ) g.ry(PI / 2);
  g.rz(-PI / 2).t(0, -L / 2, 0);
  rot(
    g,
    B2([0, -0.02, R * 0.72, -0.01, R, 0.06, R, L * 0.5, R, L - 0.06, R * 0.72, L + 0.01, 0, L + 0.02]),
    p => dk(P([p[1], 1 + p[0], p[2]]), lp(0.65, 1.1, sst(R, -R, p[0]))),
    { seg: 10, e: KOV * 0.4 }
  );
  for (const t of [0.24, 0.76]) rot(g, B2([R * 1.045, L * t - 0.024, R * 1.045, L * t + 0.024]), '#2c2925', { seg: 10, e: KOV });
  g.t(-R * 0.98, L * 0.5, 0).rz(PI / 2);
  rot(g, B2([0.05, -0.02, 0.05, 0.04, 0, 0.05]), RED, { seg: 7 });
  g.pop();
}

// ═════════════ společné díly karoserií ═════════════
export const TMA = '#0f0d0c';
/** Výška podběhu nad x: kola = [x, y, poloměr výřezu]. */
export const podbeh = (kola: number[][], x: number, b: number) => {
  for (const [c, y, R] of kola) {
    const d = Math.abs(x - c);
    if (d < R + 1e-6) return Math.max(b, y + Math.sqrt(Math.max(0, R * R - d * d)));
  }
  return b;
};
/** Stanice podél boku: zadaná místa + body po obvodu podběhů. */
export const stanice = (X: number[], kola: number[][], n = 7) => {
  const S = X.filter(x => !kola.some(([c, , R]) => Math.abs(x - c) < R + 0.005));
  for (const [c, , R] of kola) for (let i = 0; i <= n; i++) S.push(c - R * Math.cos((i / n) * PI));
  return S.sort((a, b) => a - b);
};
export interface BokO {
  kola: number[][];
  yb: (x: number) => number;
  yt: (x: number) => number;
  z: (x: number, y: number) => number;
  /** výšky vodorovných řad mezi spodkem a vrškem */ ry: number[];
  hole?: (x: number, y: number) => boolean;
  /** část boku v jiné barvě: dveře x0..x1 nad y0 */ jine?: { x0: number; x1: number; y0: number; c: CF }[];
  /** hloubka podběhu */ hl?: number;
}
/** Pravý bok karoserie s výřezy kol a stěnou podběhu dovnitř. */
export function bok(g: GB, X: number[], c: CF, o: BokO) {
  const S = stanice(X, o.kola),
    n = S.length - 1,
    m = o.ry.length + 1,
    B = S.map(x => podbeh(o.kola, x, o.yb(x))),
    Y = (i: number, k: number) => {
      const b = B[i],
        t = o.yt(S[i]);
      return k === 0 ? b : k === m ? t : Math.min(t, Math.max(b + ((t - b) * k * 0.08) / m, o.ry[k - 1]));
    };
  const J = o.jine ?? [],
    kde = (i: number, k: number) => {
      const x = (S[i] + S[i + 1]) / 2,
        y = (Y(i, k) + Y(i + 1, k + 1)) / 2;
      return o.hole?.(x, y) ? -2 : J.findIndex(q => x > q.x0 && x < q.x1 && y > q.y0);
    };
  for (let w = -1; w < J.length; w++)
    patch(
      g,
      n,
      m,
      (u, v) => {
        const i = Math.round(u * n),
          y = Y(i, Math.round(v * m));
        return [S[i], y, o.z(S[i], y)];
      },
      w < 0 ? c : J[w].c,
      { hole: (i, k) => kde(i, k) !== w }
    );
  for (const [cx, cy, R] of o.kola)
    patch(
      g,
      7,
      1,
      (u, v) => {
        const a = u * PI,
          x = cx - R * Math.cos(a),
          y = cy + R * Math.sin(a);
        return [x, y, o.z(x, y) - v * (o.hl ?? 0.34)];
      },
      (p, u, v) => (v ? C(TMA) : dk(bar(c, p), 0.7)),
      { flip: true }
    );
}
/** Čára po vyklenutém boku přes body [x, y, x, y…]. */
export const poBoku = (g: GB, P: number[], z: (x: number, y: number) => number, w: number, c: Cl, k = 0.006, e = 0) => {
  for (let i = 0; i + 3 < P.length; i += 2)
    ln(g, [P[i], P[i + 1], z(P[i], P[i + 1]) + k], [P[i + 2], P[i + 3], z(P[i + 2], P[i + 3]) + k], w, [0, 0, 1], c, e);
};
/** Spára dveří po boku (řady v ry) a klika. */
export function dvere(
  g: GB,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: (x: number, y: number) => number,
  o: { klika?: number; kc?: Cl; ry?: number[]; w?: number } = {}
) {
  const Y = [y0, ...(o.ry ?? []).filter(y => y > y0 && y < y1), y1],
    w = o.w ?? 0.018,
    s = '#191614';
  poBoku(
    g,
    Y.flatMap(y => [x0, y]),
    z,
    w,
    s
  );
  poBoku(
    g,
    Y.flatMap(y => [x1, y]),
    z,
    w,
    s
  );
  poBoku(g, [x0, y0, x1, y0], z, w, s);
  if (o.klika !== undefined) {
    const y = lp(y0, y1, 0.8);
    dil(g, o.klika, y, z(o.klika, y) + 0.012, 0.13, 0.028, 0.026, o.kc ?? CHROM, { rovny: true, ao: 0, e: KOV });
  }
}
/** Nárazník: ohnutý profil přes celou šířku; dir = +1 vepředu, −1 vzadu. */
export function naraznik(g: GB, x: number, y: number, b: number, R: number, c: CF, dir = 1, o: { h?: number; zah?: number } = {}) {
  const h = o.h ?? R * 1.9,
    z = o.zah ?? 0.16,
    T = [
      [x - dir * z, b],
      [x, b * 0.9],
      [x + dir * 0.02, 0],
      [x, -b * 0.9],
      [x - dir * z, -b]
    ];
  for (let i = 0; i < 4; i++)
    lat(g, [T[i][0], y, T[i][1], T[i + 1][0], y, T[i + 1][1]], R, h, c, { cap: i === 0 || i === 3, n: i === 1 || i === 2 ? 2 : 1 });
}
/** Zahrádka na střeše: nohy z y0, rošt v y1. */
export function zahradka(g: GB, x0: number, x1: number, hz: number, y0: number, y1: number, c: CF, n = 5) {
  const t = 0.028;
  for (const z of [-hz, hz]) {
    lat(g, [x0, y1, z, x1, y1, z], t, t, c, { cap: true });
    lat(g, [x0, y1 + 0.12, z, x1, y1 + 0.12, z], t, t, c, { cap: true });
    for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) lat(g, [x, y0, z * 0.97, x, y1 + 0.12, z], t, t, c, { cap: false });
  }
  for (const x of [x0, x1]) lat(g, [x, y1 + 0.12, -hz, x, y1 + 0.12, hz], t, t, c, { cap: false });
  for (let i = 0; i < n; i++) {
    const x = lp(x0, x1, (i + 0.5) / n);
    lat(g, [x, y1, -hz, x, y1, hz], 0.04, 0.018, c, { cap: false });
  }
}
/** Odtahový vozík: dvě kolečka v rámu a na nich kolébka, ve které leží náprava. Kola vozí vrak, který svoje nemá. */
function vozicek(g: GB, x: number, z: number, h: number) {
  const R = Math.min(0.15, h * 0.48),
    l = R + 0.08,
    c = '#6b3a24';
  for (const s of [1, -1]) {
    g.push().t(x + s * l, R, z);
    if (z < 0) g.ry(PI);
    kolo(g, R, 0.1, () => C('#4a4640'), { seg: 10, k: 0.5 });
    g.pop();
    tyc(g, [x - l, R, z + s * 0.085, x + l, R, z + s * 0.085], 0.018, c, { seg: 4 });
    // vzpěry ke kolébce
    tyc(g, [x + s * l, R, z, x + s * 0.07, h - 0.02, z], 0.02, c, { seg: 4 });
  }
  dil(g, x, h - 0.05, z, 0.3, 0.05, 0.22, c, { rovny: true });
  for (const s of [1, -1]) dil(g, x + s * 0.13, h - 0.02, z, 0.04, 0.08, 0.22, c, { rovny: true });
}
/** Hranička cihel nebo špalků pod vrakem. */
export function podlozka(g: GB, r: Rng, x: number, z: number, h: number, q: Stav) {
  if (q.vlecen) return vozicek(g, x, z, h);
  const n = Math.max(1, Math.round(h / 0.085));
  if (r.ch(0.4)) {
    const c = drev('#6e5436', q);
    for (let i = 0; i < n; i += 2)
      dil(g, x, (i * h) / n, z, i % 4 ? 0.2 : 0.46, (2 * h) / n, i % 4 ? 0.46 : 0.2, c, { rovny: true, ry: r.f(-0.12, 0.12) });
  } else
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1])
        dil(
          g,
          x + (i % 2 ? s * 0.075 : 0),
          (i * h) / n,
          z + (i % 2 ? 0 : s * 0.075),
          i % 2 ? 0.13 : 0.28,
          h / n - 0.004,
          i % 2 ? 0.28 : 0.13,
          dk('#8a4a34', r.f(0.7, 1.15)),
          { rovny: true, ry: r.f(-0.06, 0.06) }
        );
}

/** Vodorovný řez skříně ve výšce y: půlšířka w, předek f, záď b, poloměr rohu r. */
export interface Rez {
  y: number;
  w: number;
  f: number;
  b: number;
  r: number;
}
/** Skříň s oblými rohy z vodorovných řezů (dodávka, kabina). Kreslí se půlka: od středu zádi přes bok ke středu přídě. */
export function skrin(T: number[][], X: number[], o: { nr?: number; kola?: number[][] } = {}) {
  const R: Rez[] = T.map(([y, w, f, b, r]) => ({ y, w, f, b, r })),
    kola = o.kola ?? [],
    nr = o.nr ?? 3,
    v = (y: number, k = 0): Rez => {
      let i = 0;
      while (i < R.length - 2 && y > R[i + 1].y) i++;
      const A = R[i],
        B = R[i + 1],
        t = Math.max(0, Math.min(1, (y - A.y) / (B.y - A.y))),
        w = lp(A.w, B.w, t);
      return { y, w: w + k, f: lp(A.f, B.f, t) + k, b: lp(A.b, B.b, t) - k, r: Math.min(w, lp(A.r, B.r, t)) + k };
    },
    S: [number, number][] = [
      [0, 0],
      ...Array.from({ length: 3 }, (_, i) => [1, i / 2] as [number, number]),
      ...stanice(X, kola, 6).map(x => [2, x] as [number, number]),
      ...Array.from({ length: nr + 1 }, (_, i) => [3, i / nr] as [number, number]),
      [4, 0.5],
      [4, 0]
    ],
    n = S.length - 1,
    bod = (i: number, y: number, k = 0): V3 => {
      const q = v(y, k),
        [t, u] = S[i],
        a = (u * PI) / 2,
        d = q.w - q.r;
      if (t === 0) return [q.b, y, u * d];
      if (t === 1) return [q.b + q.r * (1 - Math.cos(a)), y, d + q.r * Math.sin(a)];
      if (t === 2) return [Math.max(q.b + q.r, Math.min(q.f - q.r, u)), y, q.w];
      if (t === 3) return [q.f - q.r * (1 - Math.sin(a)), y, d + q.r * Math.cos(a)];
      return [q.f, y, u * d];
    },
    Y = (i: number, k: number) => {
      const y = R[k].y;
      if (S[i][0] !== 2) return y;
      const b = podbeh(kola, S[i][1], R[0].y);
      return k === 0 ? b : Math.max(y, b + 0.004 * k);
    };
  return {
    v,
    /** bod na pravém boku */ bok: (x: number, y: number, k = 0): V3 => [x, y, v(y).w + k],
    /** bod na čele */ celo: (z: number, y: number, k = 0): V3 => [v(y).f + k, y, z],
    /** bod na zádi */ zad: (z: number, y: number, k = 0): V3 => [v(y).b - k, y, z],
    plast(g: GB, c: CF, hole?: (x: number, y: number, t: number) => boolean, od = 0, po = R.length - 1) {
      patch(
        g,
        n,
        po - od,
        (u, w) => {
          const i = Math.round(u * n);
          return bod(i, Y(i, od + Math.round(w * (po - od))));
        },
        c,
        hole && {
          hole: (i, k) =>
            hole(
              (bod(i, Y(i, od + k))[0] + bod(i + 1, Y(i + 1, od + k))[0]) / 2,
              (Y(i, od + k) + Y(i + 1, od + k + 1)) / 2,
              S[i][0] === S[i + 1][0] ? S[i][0] : 1.5
            )
        }
      );
      for (const [cx, cy, A] of kola)
        patch(
          g,
          6,
          1,
          (u, w) => {
            const a = u * PI,
              y = Math.max(R[0].y, cy + A * Math.sin(a));
            return [cx - A * Math.cos(a), y, v(y).w - w * 0.36];
          },
          (p, u, w) => (w ? C(TMA) : dk(bar(c, p), 0.7)),
          { flip: true }
        );
    },
    /** pruh kolem dokola mezi výškami, vystouplý o k; mimo = úsek boku, kde chybí (vyražené dveře) */
    pruh(g: GB, y0: number, y1: number, k: number, c: CF, mimo?: V2) {
      const pryc = (i: number) => {
        const x = (bod(i, y0)[0] + bod(i + 1, y0)[0]) / 2;
        return S[i][0] === 2 && S[i + 1][0] === 2 && x > mimo![0] && x < mimo![1];
      };
      patch(g, n, 1, (u, w) => bod(Math.round(u * n), w ? y1 : y0, k), c, mimo && { hole: pryc });
    }
  };
}
/** Okno na plášti: guma kolem a sklo, u vraku díra se střepy. P = rohy zvenku proti směru hodin. */
export function okno(g: GB, r: Rng, q: Stav, P: V3[], o: { sv?: number; w?: number; n?: number; sil?: number[][]; prask?: boolean; c?: Cl } = {}) {
  const [A, B, , E] = P,
    N = nrm(crs(sub(B, A), sub(E, A))),
    U = nrm(sub(B, A)),
    W = crs(N, U),
    w = o.w ?? 0.03,
    F = (i: number, u: number, v: number) => add(add(add(P[i], U, u * w), W, v * w), N, 0.006);
  q4(g, F(0, -1, -1), F(1, 1, -1), F(2, 1, 1), F(3, -1, 1), o.c ?? '#1d1b19');
  if (q.vrak) q4(g, ...(P.map(p => add(p, N, 0.01)) as [V3, V3, V3, V3]), '#050404', '#050404', '#0c0a09', '#0c0a09');
  sklo(
    g,
    r,
    P.map(p => add(p, N, 0.013)),
    { rozb: q.vrak, sv: q.on ? (o.sv ?? 0.45) : 0, n: o.n, sil: o.sil, prask: o.prask && q.zle }
  );
}
/** Prkenná ohrada: boky z n prken se sloupky, dno; x0..x1, půlšířka hz, od y výšky h. */
export function ohrada(
  g: GB,
  x0: number,
  x1: number,
  hz: number,
  y: number,
  h: number,
  n: number,
  c: CF,
  o: { sl?: number; ks?: Cl; tl?: number; sp?: number; chybi?: number; bezCela?: boolean; bezZadi?: boolean } = {}
) {
  const t = o.tl ?? 0.04,
    m = (x0 + x1) / 2,
    L = x1 - x0,
    v = h / n,
    sp = o.sp ?? 1,
    k = (i: number) => (p: V3) => dk(bar(c, [p[0], p[1] + i * 3, p[2] + i]), 0.82 + 0.13 * ((i * 7) % 3)),
    ns = o.sl ?? 3,
    prkno = (X: number, Y: number, Z: number, w: number, h: number, d: number, b: (p: V3) => C3) =>
      !(o.chybi && nz(X * 3.3 + 0.7, Y * 7.1, Z * 2.9) < o.chybi) &&
      lat(g, w > d ? [X - w / 2, Y + h / 2, Z, X + w / 2, Y + h / 2, Z] : [X, Y + h / 2, Z - d / 2, X, Y + h / 2, Z + d / 2], Math.min(w, d), h, b, {
        n: 2
      });
  latka(g, DREVO, () => {
    for (let i = 0; i < n; i++) {
      for (const z of [-hz, hz]) prkno(m, y + i * v, z, L, v - 0.018 * sp, t, k(i + (z > 0 ? 0 : 5)));
      if (!o.bezCela) prkno(x1 - t / 2, y + i * v, 0, t, v - 0.018 * sp, hz * 2 - t, k(i + 2));
      if (!o.bezZadi) prkno(x0 + t / 2, y + i * v, 0, t, v - 0.018 * sp, hz * 2 - t, k(i + 3));
    }
  });
  for (const z of [-1, 1])
    for (let i = 0; i < ns; i++)
      dil(
        g,
        lp(x0 + 0.08 * sp, x1 - 0.08 * sp, i / (ns - 1)),
        y - 0.06 * sp,
        z * (hz + t / 2 + 0.012 * sp),
        0.07 * sp,
        h + 0.08 * sp,
        0.03 * sp,
        o.ks ?? '#3a3631',
        { rovny: true }
      );
}

/** Rotační těleso podél osy X: profil [poloměr, posun ve směru +X] od bodu x,y,z; barva se bere z polohy na vozidle. */
export const rotX = (g: GB, x: number, y: number, z: number, P: number[], c: CF, seg = 14, o: { e?: number; flat?: boolean } = {}) => {
  g.push()
    .t(x, y, z)
    .rz(-PI / 2);
  rot(g, B2(P), typeof c === 'function' ? p => c([x + p[1], y - p[0], z + p[2]], 0, 0) : c, { seg, e: o.e, flat: o.flat });
  g.pop();
};
/** Železniční kolo s okolkem v rovině XY, líc k +Z: lou = počet loukotí (0 = plné), prot = protizávaží. */
export function zelkolo(g: GB, R: number, c: CF, o: { lou?: number; prot?: number; seg?: number } = {}) {
  g.kolo(R, () => kolo1(g, R, c, o));
}
function kolo1(g: GB, R: number, c: CF, o: { lou?: number; prot?: number; seg?: number }) {
  const seg = o.seg ?? (R > 0.5 ? 26 : 18),
    bila = '#77726a';
  g.push().rx(PI / 2);
  rot(
    g,
    B2([R + 0.045, -0.07, R + 0.045, -0.035, R, -0.03, R, 0.06, R * 0.9, 0.06, R * 0.88, 0.02]),
    (p, u, v) => (v > 0.55 && v < 0.85 ? C(bila) : v < 0.55 ? C('#6e6a62') : dk(bar(c, p), 0.8)),
    { seg, e: KOV * 0.5 }
  );
  if (!o.lou) rot(g, B2([R * 0.9, 0.025, R * 0.6, 0.0, R * 0.3, 0.03, R * 0.26, 0.1, 0, 0.11]), c, { seg });
  else rot(g, B2([R * 0.24, -0.04, R * 0.23, 0.09, 0, 0.1]), c, { seg: 9 });
  g.pop();
  // odlehčovací otvory: podle nich je na plném kole vidět, že se točí
  if (!o.lou)
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.4) * (PI / 2);
      g.at(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, 0.02, g => disc(g, R * 0.15, '#0b0a09', { seg: 8 }));
      g.at(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, 0.016, g => disc(g, R * 0.2, '#77706a', { seg: 8, e: KOV * 0.5 }));
    }
  if (o.lou) {
    for (let i = 0; i < o.lou; i++) {
      const a = ((i + 0.5) / o.lou) * TAU;
      lat(g, [Math.cos(a) * R * 0.18, Math.sin(a) * R * 0.18, 0, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 0], 0.055, 0.075, c, {
        cap: false,
        up: [0, 0, 1]
      });
    }
    if (o.prot !== undefined) {
      const a0 = o.prot - 0.62,
        P = Array.from({ length: 6 }, (_, i) => [Math.cos(a0 + i * 0.248) * R * 0.88, Math.sin(a0 + i * 0.248) * R * 0.88] as V2);
      ext(g, P, 0.05, c, c, { back: false });
    }
  }
}
/** Kolej podél X s pražci a trochou štěrku. */
export function kolejX(g: GB, r: Rng, x0: number, x1: number, q: Stav) {
  const n = Math.round((x1 - x0) / 0.7),
    d = drev('#4d3d2c', q, 2);
  latka(g, DREVO, () => {
    for (let i = 0; i < n; i++)
      dil(g, x0 + ((i + 0.5) / n) * (x1 - x0), 0, r.f(-0.04, 0.04), 0.24, 0.09, 2.5, p => dk(d(p), 0.75 + 0.5 * nz(i * 3.1, 7)), {
        rovny: true,
        ry: r.f(-0.03, 0.03)
      });
  });
  for (const z of [-0.76, 0.76]) {
    lat(g, [x0, 0.1, z, x1, 0.1, z], 0.14, 0.03, '#4a3426', { cap: false });
    lat(g, [x0, 0.155, z, x1, 0.155, z], 0.07, 0.09, p => mx('#8c8880', '#6b3f26', nz(p[0] * 0.9, z * 5) * 0.7), { n: 5, e: -0.25 });
  }
}
/** Klenutá plechová střecha podél X: půlšířka hz, okap ve výšce y, vzepětí h. */
export function strecha(g: GB, x0: number, x1: number, hz: number, y: number, h: number, c: CF) {
  const Z = [-1, -0.8, -0.5, -0.18, 0.18, 0.5, 0.8, 1],
    F = (i: number, x: number, d = 0): V3 => [x, y + h * (1 - Z[i] * Z[i]) - d, Z[i] * hz];
  patch(g, 7, 3, (u, v) => F(Math.round(u * 7), lp(x0, x1, v)), c);
  patch(
    g,
    7,
    1,
    (u, v) => F(Math.round(u * 7), lp(x0, x1, v), 0.05),
    p => dk(bar(c, p), 0.4),
    { flip: true }
  );
  for (const [x, f] of [
    [x1, false],
    [x0, true]
  ] as [number, boolean][])
    patch(
      g,
      7,
      1,
      (u, v) => F(Math.round(u * 7), x, 0.05 * v),
      p => dk(bar(c, p), 0.8),
      { flat: true, flip: f }
    );
  for (const s of [1, -1])
    cara(
      g,
      s > 0 ? [x0, y - 0.02, hz + 0.002, x1, y - 0.02, hz + 0.002] : [x1, y - 0.02, -hz - 0.002, x0, y - 0.02, -hz - 0.002],
      0.06,
      [0, 0, s],
      dk(bar(c, [x0, y, hz]), 0.85)
    );
}
/** Žebřík na zádi (rovina x = konst.). */
export function zebrikX(g: GB, x: number, z: number, y0: number, y1: number, w: number, n: number, c: CF) {
  for (const s of [-1, 1]) lat(g, [x, y0, z + (s * w) / 2, x, y1, z + (s * w) / 2], 0.035, 0.035, c, { cap: false });
  for (let i = 0; i < n; i++)
    lat(g, [x, lp(y0, y1, (i + 0.5) / n), z - w / 2, x, lp(y0, y1, (i + 0.5) / n), z + w / 2], 0.025, 0.025, c, { cap: false });
}
/** Hromada pod plachtou stažená provazy: od x0 k x1, kraje ve výšce y0, hřbet v H, záclona dolů po yd. */
export function kupa(g: GB, q: Stav, x0: number, x1: number, hz: number, y0: number, H: number, yd: number, c: Cl) {
  const s = q.s,
    Y = (u: number, v: number) => {
      const z = Math.abs(v * 2 - 1),
        e = sst(0, 0.12, u) * sst(1, 0.9, u);
      return lp(y0, H + 0.22 * (nz(u * 5 + s, v * 3) - 0.5) + 0.12 * Math.sin(u * 9 + s), (1 - z ** 3.2) * (0.35 + 0.65 * e));
    };
  latka(g, PLACHTA, () => {
    const b = platno(c, q);
    patch(
      g,
      9,
      8,
      (u, v) => [lp(x0, x1, u), Y(u, v), lp(hz, -hz, v)],
      p => dk(b(p), lp(0.7, 1.08, sst(y0 + 0.04, H, p[1])))
    );
    patch(
      g,
      8,
      1,
      (u, v) => (v ? [x0, Y(0, u), lp(hz, -hz, u)] : [x0 - 0.1, yd, lp(hz, -hz, u)]),
      p => dk(b(p), 0.62),
      { flip: true }
    );
  });
  for (const u of [0.22, 0.5, 0.78])
    tyc(
      g,
      [0, 0.06, 0.2, 0.5, 0.8, 0.94, 1].flatMap(v => [lp(x0, x1, u), Y(u, v) + 0.025, lp(hz + 0.1, -hz - 0.1, v)]),
      0.017,
      '#b39a68',
      { seg: 3 }
    );
}
/** Řada svislých prken v rovině z = Z (líc +Z): každé o odstín jiné; dira(i) = chybí. */
export function prkna(g: GB, x0: number, x1: number, y0: number, y1: number, Z: number, n: number, c: CF, dira?: (i: number) => boolean) {
  for (let i = 0; i < n; i++) {
    if (dira?.(i)) continue;
    const a = lp(x0, x1, i / n) + 0.006,
      b = lp(x0, x1, (i + 1) / n) - 0.006,
      k = 0.82 + 0.34 * nz(i * 2.3, Z * 3 + y0),
      K = (x: number, y: number) => dk(bar(c, [x, y, Z]), k);
    q4(g, [a, y0, Z], [b, y0, Z], [b, y1, Z], [a, y1, Z], K(a, y0), K(b, y0), K(b, y1), K(a, y1), DREVO);
  }
}

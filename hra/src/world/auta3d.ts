// Vozidla: deset dopravních prostředků od kola po letadlo. Předek míří k +X, pravý bok k +Z (ten vidí kamera, když se vozidlo
// neotočí). Počátek = střed půdorysu na zemi. Jen barvy vrcholů a svit; sníh přidává materiál sám podle normály.
// Nahoře je stavebnice dílů (nátěr, kola, skla, reflektory, náklad, vylepšení), pod ní vozidla samotná.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { PropDef, PropOpt } from './props';
import {
  V2,
  V3,
  C3,
  Cl,
  CF,
  PO,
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
  blob
} from './props-street';
import { zar, nos, rot, valec, napis, svitidlo, Svetlo } from './dominanty';

export interface AutoOpt extends PropOpt {
  /** vylepšení, id z VYLEPSENI */ up?: string[];
  /** stav 0–100: pod 40 rez, promáčknutí, chybějící kus */ st?: number;
  /** vrak: bez kol, vybité sklo, otevřená kapota */ vrak?: boolean;
  /** kolik je naloženo 0–1: bedny a pytle na korbě, na střeše, ve vagonu */ nak?: number;
  /** vlak si kreslí i kousek koleje; true = koleje už na místě jsou */ bezKoleji?: boolean;
}

// ═════════════ stavebnice ═════════════
/** Látky: nepatrný záporný svit. Ve hře ho není poznat (−0,002 = 0,2 % lesku), pec na obrázky do garáže podle něj ale rozliší gumu, dřevo a plachtu. */
const GUMA = -0.002,
  DREVO = -0.004,
  PLACHTA = -0.006,
  KOV = -0.32,
  SKLO = -0.92;
const TM = '#1b1917',
  GUM = '#242220',
  OCEL = '#5d5a54',
  CHROM = '#a5a298',
  BLATO = '#4b4030',
  RED = '#8d2f22';

/** Řada čísel → body. */
const B3 = (a: number[]): V3[] => Array.from({ length: a.length / 3 }, (_, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]);
const B2 = (a: number[]): V2[] => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]]);
const bar = (c: CF, p: V3, u = 0, v = 0): C3 => (typeof c === 'function' ? c(p, u, v) : C(c));
/** Barva posunutá do místa dílu: skvrny a bláto navazují přes celé vozidlo. */
const pos =
  (c: CF, x: number, y: number, z: number): CF =>
  p =>
    bar(c, [p[0] + x, p[1] + y, p[2] + z]);

/** V jakém stavu vozidlo je a co všechno na sobě má. */
interface Stav {
  on: boolean;
  vrak: boolean;
  /** pod 40: rez, promáčkliny, něco chybí */ zle: boolean;
  /** 0 skoro nové … 1 propadlé rzí */ rez: number;
  nak: number;
  up: (id: string) => boolean;
  s: number;
}
function stav(r: Rng, o: AutoOpt): Stav {
  const vrak = !!(o.vrak || o.broken),
    st = Math.max(0, Math.min(100, o.st ?? (vrak ? 8 : 80))) / 100,
    U = new Set(o.up ?? []);
  return {
    on: !!o.on && !vrak,
    vrak,
    zle: vrak || st < 0.4,
    rez: vrak ? lp(0.98, 0.78, st) : lp(0.82, 0.1, st ** 0.8),
    nak: vrak ? 0 : Math.max(0, Math.min(1, o.nak ?? 0)),
    up: id => U.has(id),
    s: r.f(0, 40)
  };
}
/** Nátěr: shora vybledlý, dole zablácený, rez podle stavu. k = jak ochotně díl rezne, bl = do jaké výšky stříká bláto (0 = nestříká). */
const lak = (c: Cl, q: Stav, o: { k?: number; s?: number; f?: number; bl?: number } = {}) => {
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
const drev = (c: Cl, q: Stav, osa = 0, k = 0.5) => {
  const s = q.s * 1.3;
  return (p: V3): C3 => {
    const a = nz2(p[0] * (osa ? 9 : 1.3) + s, p[1] * 9 + s, p[2] * (osa ? 1.3 : 9));
    return mx(dk(c, 1 - k / 2 + k * a), '#5a5348', 0.18 + 0.4 * q.rez * a);
  };
};
/** Plachta a hadry: měkké skvrny, v záhybech tmavší. */
const platno =
  (c: Cl, q: Stav, k = 0.45) =>
  (p: V3): C3 =>
    mx(dk(c, 1 - k / 2 + k * nz2(p[0] * 2.1 + q.s, p[1] * 2.6, p[2] * 2.1)), '#3a3328', 0.35 * q.rez * nz(p[0] * 3, p[1] * 3 + 5, p[2] * 3));

/** Všemu, co f nakreslí bez vlastního svitu, dá látku. */
function latka(g: GB, e: number, f: () => void) {
  const od = g.emi.length;
  f();
  for (let i = od; i < g.emi.length; i++) if (g.emi[i] === 0) g.emi[i] = e;
}
/** Nakreslí f na pravém boku a zrcadlově na levém (sd −1): zrcadlení otočí i pořadí vrcholů, ať plochy koukají ven. */
function obe(g: GB, f: (sd: number) => void) {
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
/** Otočí líc všech trojúhelníků od vrcholu `od` (nápisy položené naležato). */
function prevrat(g: GB, od: number) {
  for (let i = od; i < g.pos.length; i += 9)
    for (let k = i + 3; k < i + 6; k++)
      for (const A of [g.pos, g.nor, g.col]) {
        const t = A[k];
        A[k] = A[k + 3];
        A[k + 3] = t;
      }
  for (let i = od; i < g.nor.length; i++) g.nor[i] = -g.nor[i];
}
/** Nápis na bok uvnitř obe(): na levém boku se otočí ještě jednou, ať se dá číst i odtud. */
function naBok(g: GB, sd: number, x: number, y: number, z: number, f: () => void) {
  const od = g.pos.length;
  g.push().t(x, y, z).s(sd, 1, 1);
  f();
  g.pop();
  if (sd < 0) prevrat(g, od);
}
/** Promáčkne hotové tvary od vrcholu `od`: v každé bouli střed, poloměr a posun; pohnuté plošky dostanou novou normálu. */
function buch(g: GB, od: number, D: number[][]) {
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

interface DilO {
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
function dil(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: CF, o: DilO = {}) {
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
const tyc = (g: GB, a: number[], R: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number; j?: number } = {}) =>
  pipe(g, B3(a), R, c, { seg: 5, ...o });
/** Trubka hladkou křivkou, n dílů. */
const had = (g: GB, a: number[], n: number, R: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number } = {}) =>
  pipe(g, crv(B3(a), n), R, c, { seg: 5, ...o });
/** Hranol od bodu k bodu, w do boku, h na výšku. */
const lat = (g: GB, a: number[], w: number, h: number, c: CF, o: { n?: number; cap?: boolean; up?: V3; e?: number } = {}) =>
  nos(g, [a[0], a[1], a[2]], [a[3], a[4], a[5]], w, h, c, o);
/** Řezy spojené do pláště (všechny stejně bodů). Dvakrát stejný bod po sobě = ostrá hrana. Líc: bod × řez. */
const plast = (g: GB, S: V3[][], c: CF, o: PO = {}) => {
  const n = S[0].length - 1,
    m = S.length - 1;
  patch(g, n, m, (u, v) => S[Math.round(v * m)][Math.round(u * n)], c, o);
};
/** Zavřené čelo řezu vějířem ze středu; otoc = líc na druhou stranu. */
function celo(g: GB, S: V3[], c: CF, otoc = false, e = 0) {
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
function plech(g: GB, a: number[], t: number, c: CF, o: { nu?: number; nv?: number; e?: number; rub?: boolean } = {}) {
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
const cara = (g: GB, a: number[], w: number, n: V3, c: Cl, e = 0) => ln(g, [a[0], a[1], a[2]], [a[3], a[4], a[5]], w, n, c, e);

/** Vyklene normály všeho od místa od: slunce pak na skle zableskne jen ve skvrně, ne celou tabulí. */
function vyklenout(g: GB, od: number, k: number) {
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
function sklo(g: GB, r: Rng, a: number[] | V3[], o: { sv?: number; rozb?: boolean; n?: number; prask?: boolean; sil?: number[][]; e?: number } = {}) {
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
function reflektor(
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
function svetylko(g: GB, x: number, y: number, z: number, h: number, w: number, c: Cl, on: boolean, dir = 1, t = 0.025) {
  const [k, e] = zar(c, 0.9);
  dil(g, x + (dir * t) / 2, y, z, t, h, w, on ? k : dk(c, 0.75), { rovny: true, ao: 0, e: on ? e : -0.4 });
}

/** Kolo s pneumatikou: osa Z, líc k +Z, střed v počátku. drap = hrubý vzorek, dvoj = dvojmontáž (široké, disk hluboko), retez = sněhový řetěz. */
function kolo(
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
function naboj(g: GB, R: number, q: Stav) {
  g.push().rx(PI / 2);
  rot(g, B2([R, -0.09, R, 0.02, R * 0.45, 0.03, R * 0.4, 0.07, 0, 0.075]), lak('#5a3a26', q, { bl: 0 }), { seg: 10 });
  g.pop();
}

// ═════════════ náklad ═════════════
/** Bedna z prken: spodek uprostřed x,z ve výšce y. hrubá = bez rohových lišt (do velkých hromad). */
function bedna(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, q: Stav, ry = 0, hruba = false) {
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
function pytel(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, q: Stav, ry = 0) {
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
function kufr(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, q: Stav, ry = 0) {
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
function sudek(g: GB, x: number, y: number, z: number, R: number, h: number, c: Cl, q: Stav) {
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
function kanystr(g: GB, x: number, y: number, z: number, c: Cl, q: Stav, o: { ry?: number; rz?: number; k?: number } = {}) {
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
function naklad(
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
function provaz(g: GB, x: number, z: number, y: number, v: (x: number, z: number) => number, c: Cl = '#b39a68') {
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
function kulomet(g: GB, q: Stav, o: { stit?: boolean; h?: number; k?: number } = {}) {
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
function antena(g: GB, x: number, y: number, z: number, h: number, o: { ohyb?: number; c?: Cl } = {}) {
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
function kominek(g: GB, x: number, y: number, z: number, h: number, q: Stav, o: { R?: number; kol?: number } = {}) {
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
function pluh(g: GB, x: number, y: number, b: number, h: number, L: number, q: Stav, o: { zad?: number } = {}) {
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
function skrys(g: GB, x: number, y: number, z: number, w: number, h: number, d: number, q: Stav) {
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
function pancir(g: GB, a: number[], q: Stav, o: { pr?: number[]; c?: Cl; t?: number; ny?: number } = {}) {
  const P = B3(a),
    n = nrm(crs(sub(P[1], P[0]), sub(P[3], P[0]))),
    c = lak(o.c ?? '#76756f', q, { k: 1.25, bl: 0.3, f: 3.2, s: a[0] * 2 }),
    M = (u: number, v: number, d: number): V3 => add([0, 1, 2].map(i => lp(lp(P[0][i], P[1][i], u), lp(P[3][i], P[2][i], u), v)) as V3, n, d);
  plech(g, a, o.t ?? 0.02, c, { nu: 2, nv: 2, e: KOV * 0.6 });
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
      KOV * 0.6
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
        t3(g, S, F(A[0], A[1]), F(B[0], B[1]), '#a09a8c', '#5b564d', '#5b564d', KOV);
    }
}
/** Válcová nádrž s pásy: osa podél X (nebo Z), střed v x,y,z. */
function nadrz(g: GB, x: number, y: number, z: number, R: number, L: number, c: Cl, q: Stav, osaZ = false) {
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
const TMA = '#0f0d0c';
/** Výška podběhu nad x: kola = [x, y, poloměr výřezu]. */
const podbeh = (kola: number[][], x: number, b: number) => {
  for (const [c, y, R] of kola) {
    const d = Math.abs(x - c);
    if (d < R + 1e-6) return Math.max(b, y + Math.sqrt(Math.max(0, R * R - d * d)));
  }
  return b;
};
/** Stanice podél boku: zadaná místa + body po obvodu podběhů. */
const stanice = (X: number[], kola: number[][], n = 7) => {
  const S = X.filter(x => !kola.some(([c, , R]) => Math.abs(x - c) < R + 0.005));
  for (const [c, , R] of kola) for (let i = 0; i <= n; i++) S.push(c - R * Math.cos((i / n) * PI));
  return S.sort((a, b) => a - b);
};
interface BokO {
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
function bok(g: GB, X: number[], c: CF, o: BokO) {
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
const poBoku = (g: GB, P: number[], z: (x: number, y: number) => number, w: number, c: Cl, k = 0.006, e = 0) => {
  for (let i = 0; i + 3 < P.length; i += 2)
    ln(g, [P[i], P[i + 1], z(P[i], P[i + 1]) + k], [P[i + 2], P[i + 3], z(P[i + 2], P[i + 3]) + k], w, [0, 0, 1], c, e);
};
/** Spára dveří po boku (řady v ry) a klika. */
function dvere(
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
function naraznik(g: GB, x: number, y: number, b: number, R: number, c: CF, dir = 1, o: { h?: number; zah?: number } = {}) {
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
function zahradka(g: GB, x0: number, x1: number, hz: number, y0: number, y1: number, c: CF, n = 5) {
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
/** Hranička cihel nebo špalků pod vrakem. */
function podlozka(g: GB, r: Rng, x: number, z: number, h: number, q: Stav) {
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
interface Rez {
  y: number;
  w: number;
  f: number;
  b: number;
  r: number;
}
/** Skříň s oblými rohy z vodorovných řezů (dodávka, kabina). Kreslí se půlka: od středu zádi přes bok ke středu přídě. */
function skrin(T: number[][], X: number[], o: { nr?: number; kola?: number[][] } = {}) {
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
function okno(g: GB, r: Rng, q: Stav, P: V3[], o: { sv?: number; w?: number; n?: number; sil?: number[][]; prask?: boolean; c?: Cl } = {}) {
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
function ohrada(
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

// ═════════════ vozidla ═════════════
/** Žiguli: hranatý sedan s dveřmi z jiného auta, zahrádkou a kufrem na drátu. */
function ziguli(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    xF = 1.3,
    xR = -1.12,
    R = 0.3,
    ra = 0.365,
    P = lak('#7297b0', q, { bl: 0.5 }),
    D = lak('#c2692c', q, { bl: 0.5, s: 5 }),
    S = (p: V3) => mx(P(p), '#d3cdb8', 0.18),
    ch = lak('#b4b1a6', q, { k: 0.75, bl: 0.12 }),
    chK = lak('#a19e94', q, { k: 0.8, bl: 0 }),
    yt = (x: number) => (x > 0.82 ? lp(0.925, 0.815, sst(0.82, 2.02, x)) : x < -1.3 ? lp(0.925, 0.89, (-1.3 - x) / 0.72) : 0.925),
    zb = (x: number, y: number) =>
      (0.762 + 0.045 * Math.sin(Math.max(0, Math.min(1, (y - 0.1) / 0.95)) * PI)) * (1 - 0.055 * sst(1.5, 2.03, Math.abs(x)));
  g.push();
  if (V) g.t(0, -0.035, 0).rz(0.022).rx(0.03);
  const od = g.pos.length;
  // boky: podběhy, dveře, lišta
  obe(g, sd => {
    const K = (p: V3): C3 => P([p[0], p[1], p[2] * sd]),
      dira = V && sd > 0;
    bok(g, [-2.0, -1.78, -0.7, -0.62, -0.2, 0.3, 0.78, 1.84, 2.0], K, {
      kola: [
        [xR, 0.3, ra],
        [xF, 0.3, ra]
      ],
      yb: x => (Math.abs(x) > 1.6 ? 0.31 : 0.235),
      yt,
      z: zb,
      ry: [0.32, 0.46, 0.63],
      hole: dira ? (x, y) => x > -0.2 && x < 0.78 && y > 0.32 : undefined,
      jine: sd > 0 ? [{ x0: -0.2, x1: 0.78, y0: 0.32, c: D }] : []
    });
    if (!dira) dvere(g, -0.2, 0.78, 0.32, 0.92, zb, { klika: -0.07, ry: [0.46, 0.63] });
    dvere(g, -0.7, -0.2, 0.46, 0.92, zb, { klika: -0.62, ry: [0.63] });
    // práh, boční lišta, blinkr
    lat(g, [-0.72, 0.25, 0.765, 0.9, 0.25, 0.765], 0.03, 0.06, dk(TM, 1.4), { cap: false });
    for (const L of dira
      ? [
          [-1.98, 0.63, -1.5, 0.63, -0.22, 0.63],
          [0.8, 0.63, 1.5, 0.63, 1.98, 0.63]
        ]
      : [[-1.98, 0.63, -1.5, 0.63, 1.5, 0.63, 1.98, 0.63]])
      poBoku(g, L, zb, 0.026, '#9a978c', 0.012, KOV);
    svetylko(g, 1.74, 0.62, 0.79, 0.05, 0.02, '#c9702c', false);
    // okna: sloupky, horní lišta, skla
    const W = (x: number, t: number, k = 0): V3 => [x, 0.915 + 0.47 * t, 0.735 - 0.155 * t + k],
      pas4 = (a: number, b: number, A: number, B: number, t0 = 0, t1 = 1, c: CF = K) =>
        q4(g, W(a, t0), W(b, t0), W(B, t1), W(A, t1), bar(c, W(a, t0)), bar(c, W(b, t0)), bar(c, W(B, t1)), bar(c, W(A, t1)));
    const dv = sd > 0 && !dira ? (p: V3) => D(p) : K;
    pas4(0.72, 0.84, 0.24, 0.33);
    pas4(-0.27, -0.13, -0.27, -0.13);
    pas4(-1.36, -1.02, -0.97, -0.78);
    pas4(-0.95, 0.3, -0.93, 0.29, 0.93, 1.05);
    if (!dira) pas4(-0.13, 0.76, -0.13, 0.72, -0.03, 0.06, dv);
    pas4(-1.2, -0.27, -1.16, -0.27, -0.03, 0.06);
    if (!dira)
      sklo(g, r, [W(-0.13, 0.05, -0.012), W(0.73, 0.05, -0.012), W(0.27, 0.95, -0.012), W(-0.13, 0.95, -0.012)], {
        rozb: V,
        sv: q.on ? 0.5 : 0,
        sil: [[0.22, 0.4, 0.62]]
      });
    sklo(g, r, [W(-1.03, 0.05, -0.012), W(-0.27, 0.05, -0.012), W(-0.27, 0.95, -0.012), W(-0.79, 0.95, -0.012)], {
      rozb: V,
      sv: q.on ? 0.36 : 0,
      sil: [[0.2, 0.44, 0.4]]
    });
    // zrcátko
    if (!(q.zle && sd < 0) && !dira) {
      lat(g, [0.68, 0.94, 0.74, 0.7, 0.98, 0.82], 0.018, 0.018, TM, { cap: false });
      dil(g, 0.7, 0.955, 0.85, 0.04, 0.075, 0.11, '#7d7b74', { rovny: true, e: KOV });
    }
  });
  // spodek a tma uvnitř
  dil(g, 0, 0.2, 0, 3.7, 0.12, 1.2, TMA, { rovny: true, ao: 0 });
  dil(g, xF + 0.02, 0.24, 0, 1.26, V ? 0.28 : 0.5, 0.94, TMA, { rovny: true, ao: 0 });
  dil(g, -1.6, 0.24, 0, 0.78, 0.5, 0.94, TMA, { rovny: true, ao: 0 });
  if (V) {
    // vnitřek: vana, sedadla, palubka
    const t = '#1d1714';
    q4(g, [-1.32, 0.32, 0.72], [0.8, 0.32, 0.72], [0.8, 0.32, -0.72], [-1.32, 0.32, -0.72], t);
    q4(g, [-1.32, 0.32, -0.71], [0.8, 0.32, -0.71], [0.8, 0.9, -0.71], [-1.32, 0.9, -0.71], t, t, '#3a3027', '#3a3027');
    q4(g, [0.8, 0.32, -0.72], [0.8, 0.32, 0.72], [0.8, 0.92, 0.72], [0.8, 0.92, -0.72], t);
    q4(g, [-1.3, 0.32, 0.72], [-1.3, 0.32, -0.72], [-1.3, 0.92, -0.72], [-1.3, 0.92, 0.72], t);
    latka(g, PLACHTA, () => {
      for (const z of [-0.36, 0.36]) {
        dil(g, 0.04, 0.34, z, 0.48, 0.18, 0.5, '#5b3c26', { b: 0.04 });
        dil(g, -0.2, 0.42, z, 0.12, 0.54, 0.48, '#5b3c26', { b: 0.04, rz: 0.2 });
      }
      dil(g, -0.86, 0.34, 0, 0.46, 0.2, 1.3, '#533622', { b: 0.04 });
      dil(g, -1.08, 0.44, 0, 0.12, 0.48, 1.3, '#533622', { b: 0.04, rz: 0.24 });
    });
    dil(g, 0.66, 0.66, 0, 0.24, 0.2, 1.34, '#1c1916', { rovny: true });
  }
  // kapota, kufr, střecha
  const vrch = (x0: number, x1: number, y0: number, y1: number, nx: number, c: CF, h = 0.022) =>
    patch(
      g,
      6,
      nx,
      (u, v) => {
        const x = lp(x0, x1, v),
          z = lp(-1, 1, u);
        return [x, lp(y0, y1, v) + h * (1 - z ** 4) + (Math.abs(z) < 0.45 ? h * 0.35 : 0), z * zb(x, 0.92)];
      },
      c
    );
  if (V) {
    vrch(0.78, 0.9, 0.925, 0.918, 1, S, 0.01);
    // motorový prostor a zvednutá kapota
    q4(g, [0.82, 0.3, -0.5], [1.97, 0.3, -0.5], [1.97, 0.76, -0.56], [0.82, 0.84, -0.56], '#1d1a18');
    dil(g, 1.42, 0.3, 0.02, 0.66, 0.42, 0.4, '#3d362f', { b: 0.04 });
    g.at(1.46, 0.72, 0.02, g => rot(g, B2([0.17, 0, 0.17, 0.08, 0.15, 0.1, 0, 0.1]), '#6b4a38', { seg: 9 }));
    dil(g, 1.05, 0.5, 0.5, 0.26, 0.24, 0.2, '#26282a', { b: 0.02 });
    tyc(g, [1.6, 0.76, 0.0, 1.8, 0.78, 0.2, 1.93, 0.6, 0.22], 0.03, GUM, { seg: 4 });
    dil(g, 1.9, 0.36, 0, 0.07, 0.4, 0.8, '#2b2724', { rovny: true });
    for (const s of [-1, 1]) lat(g, [0.92, 0.9, s * 0.7, 1.95, 0.8, s * 0.68], 0.06, 0.05, P);
    g.push().t(0.92, 0.94, 0).rz(1.0);
    pn(g, [0, 0, 0.72], [1.06, -0.02, 0.69], [1.06, -0.02, -0.69], [0, 0, -0.72], 4, 5, p => S([p[0], p[1] + 0.9, p[2]]), { both: true });
    for (const s of [-1, 1]) lat(g, [0.05, -0.03, s * 0.5, 1.0, -0.05, s * 0.2], 0.05, 0.03, '#5a4a3c', { cap: false });
    g.pop();
    lat(g, [1.75, 0.78, -0.6, 1.42, 1.6, -0.62], 0.02, 0.02, OCEL, { cap: false });
  } else vrch(0.78, 2.0, 0.925, 0.815, 5, S);
  cara(g, [0.9, 0.942, 0.74, 0.9, 0.942, -0.74], 0.02, [0, 1, 0], '#1a1816');
  const RO = (u: number, v: number): V3 => {
    const z = lp(-1, 1, u);
    return [lp(-0.95, 0.31, v) + z * z * (v > 0.5 ? -0.03 : 0.03), 1.378 + 0.05 * (1 - z ** 4) + 0.012 * Math.sin(v * PI), z * 0.592];
  };
  patch(g, 6, 5, RO, S);
  for (const s of [-1, 1])
    cara(g, s > 0 ? [-0.92, 1.386, 0.598, 0.28, 1.386, 0.598] : [0.28, 1.386, -0.598, -0.92, 1.386, -0.598], 0.02, [0, 0.4, s], '#2a2724');
  // čelní a zadní sklo s gumou a stěrači
  const okno = (x0: number, x1: number, f: number, sv: number, sil: number[][]) => {
    const A: V3[] = [
      [x0, 0.935, f * 0.7],
      [x0, 0.935, -f * 0.7],
      [x1, 1.385, -f * 0.565],
      [x1, 1.385, f * 0.565]
    ];
    sklo(g, r, A, { rozb: V, n: 3, sv, sil, prask: q.zle && f > 0 });
    const N = nrm(crs(sub(A[1], A[0]), sub(A[3], A[0])));
    for (let i = 0; i < 4; i++) ln(g, add(A[i], N, 0.006), add(A[(i + 1) % 4], N, 0.006), 0.035, N, '#22201e');
  };
  okno(0.82, 0.31, 1, q.on ? 0.46 : 0, [
    [0.26, 0.24, 0.52],
    [0.74, 0.24, 0.5],
    [0.74, 0.3, 0.26]
  ]);
  okno(-1.32, -0.95, -1, q.on ? 0.34 : 0, [[0.5, 0.8, 0.3]]);
  if (!V) for (const z of [0.16, -0.38]) tyc(g, [0.84, 0.95, z, 0.72, 1.06, z + 0.2, 0.62, 1.15, z + 0.27], 0.009, TM, { seg: 3 });
  // příď
  g.push()
    .t(2.0, 0, 0)
    .ry(PI / 2);
  patch(
    g,
    6,
    3,
    (u, v) => [lp(-0.74, 0.74, u), lp(0.3, 0.812 + 0.022 * (1 - lp(-1, 1, u) ** 4) + (Math.abs(u - 0.5) < 0.2 ? 0.008 : 0), v), 0],
    p => P([2, p[1], p[0]]),
    { flat: true }
  );
  const M = '#14110f';
  q4(g, [-0.72, 0.5, 0.012], [0.72, 0.5, 0.012], [0.72, 0.755, 0.012], [-0.72, 0.755, 0.012], M);
  for (let i = 0; i < 5; i++) dil(g, 0, 0.52 + i * 0.045, 0.02, 0.92, 0.016, 0.014, CHROM, { rovny: true, ao: 0, e: KOV });
  for (const y of [0.495, 0.76]) cara(g, [-0.73, y, 0.018, 0.73, y, 0.018], 0.024, [0, 0, 1], CHROM, KOV);
  g.pop();
  for (const z of [-0.58, 0.58]) {
    reflektor(g, 2.03, 0.628, z, 0.1, q, { pryc: V || (q.zle && z < 0), kruh: ch, seg: 12, hl: 0.03 });
    svetylko(g, 2.0, 0.42, z, 0.05, 0.18, '#d07a30', q.on);
  }
  // nárazníky (vepředu za zlého stavu visí), značka, zadní světla
  g.push().t(2.0, 0.36, 0);
  if (q.zle) g.t(0.02, -0.03, 0).rx(0.13);
  g.t(-2.0, -0.36, 0);
  naraznik(g, 2.09, 0.36, 0.8, 0.05, ch, 1, { h: 0.095 });
  for (const z of [-0.42, 0.42]) dil(g, 2.13, 0.295, z, 0.035, 0.13, 0.05, TM, { rovny: true });
  g.pop();
  naraznik(g, -2.09, 0.36, 0.8, 0.05, ch, -1, { h: 0.095 });
  g.at(2.145, 0.312, 0, g => (g.box(0.46, 0.1, 0.008, '#c9c5b6', { ao: 0 }), g.t(0, 0.022, 0.006), napis(g, '4817', 0.056, '#26231f')), PI / 2);
  g.push()
    .t(-2.0, 0, 0)
    .ry(-PI / 2);
  pn(g, [-0.735, 0.3, 0], [0.735, 0.3, 0], [0.735, 0.895, 0], [-0.735, 0.895, 0], 5, 3, p => P([-2, p[1], p[0]]), {});
  g.pop();
  for (const z of [-0.61, 0.61]) {
    if (V && z > 0) continue;
    svetylko(g, -2.0, 0.52, z, 0.18, 0.15, '#a02a20', q.on, -1, 0.03);
    svetylko(g, -2.0, 0.7, z, 0.06, 0.15, '#d07a30', q.on, -1, 0.03);
  }
  for (const z of [-0.68, 0.68]) dil(g, xR - 0.42, 0.14, z, 0.015, 0.22, 0.2, '#1f1d1b', { rovny: true });
  tyc(g, [-1.5, 0.22, -0.4, -2.0, 0.24, -0.42, -2.13, 0.23, -0.43], 0.028, '#5a4636', { seg: 6 });
  // kufr: víko nedoléhá a drží na drátu; s korbou místo něj prkenná bedna
  if (!up('korba')) {
    vrch(-1.42, -1.28, 0.9, 0.925, 1, S, 0.02);
    q4(g, [-2.0, 0.875, 0.72], [-1.42, 0.875, 0.72], [-1.42, 0.875, -0.72], [-2.0, 0.875, -0.72], TMA);
    g.push()
      .t(-1.42, 0.915, 0)
      .rz(V ? -0.75 : -0.1);
    pn(g, [-0.62, 0.0, 0.7], [0, 0.0, 0.72], [0, 0.0, -0.72], [-0.62, 0.0, -0.7], 3, 4, p => S([p[0] - 1.4, p[1] + 0.9, p[2]]), { both: true });
    plech(g, [-0.62, -0.05, -0.7, -0.62, -0.05, 0.7, -0.62, 0.0, 0.7, -0.62, 0.0, -0.7], 0.012, p => P([p[0] - 1.4, p[1] + 0.9, p[2]]));
    g.pop();
    if (!V) for (const z of [-0.1, 0.1]) tyc(g, [-2.0, 0.98, z, -2.08, 0.72, z * 0.6, -2.1, 0.41, z * 0.8], 0.011, '#9c8a62', { seg: 3 });
  } else {
    const w = drev('#8d6f45', q);
    latka(g, DREVO, () => {
      dil(g, -1.9, 0.9, 0, 1.1, 0.04, 1.5, w, { rovny: true, dno: true });
      for (const z of [-0.74, 0.74])
        for (let i = 0; i < 3; i++) dil(g, -1.9, 0.94 + i * 0.13, z, 1.1, 0.115, 0.035, p => dk(w(p), 0.85 + 0.12 * i), { rovny: true });
      for (const x of [-2.43, -1.37])
        for (let i = 0; i < 3; i++) dil(g, x, 0.94 + i * 0.13, 0, 0.035, 0.115, 1.48, p => dk(w(p), 1.0 - 0.1 * i), { rovny: true });
      for (const z of [-0.77, 0.77]) for (const x of [-2.36, -1.44]) dil(g, x, 0.84, z, 0.07, 0.5, 0.03, dk('#8d6f45', 0.6), { rovny: true });
      naklad(g, r, q, -2.38, -1.42, -0.68, 0.68, 0.94, 1, { krok: 0.48, h: 0.42, nak: V ? 0 : Math.max(0.35, q.nak) });
    });
    for (const z of [-0.5, 0.5]) lat(g, [-1.95, 0.42, z, -2.4, 0.88, z], 0.04, 0.04, TM, { cap: false });
  }
  if (q.zle)
    buch(g, od, [
      [1.75, 0.72, 0.85, 0.5, -0.03, -0.05, -0.2],
      [-1.75, 0.72, 0.8, 0.45, 0.05, 0, -0.15],
      [1.5, 0.9, 0.2, 0.55, 0, -0.07, 0],
      [-0.3, 1.42, 0.2, 0.5, 0, -0.08, 0],
      ...(V
        ? [
            [-0.6, 0.6, -0.8, 0.6, 0, 0, 0.14],
            [0.6, 1.38, -0.5, 0.45, -0.05, -0.12, 0.05]
          ]
        : [])
    ]);
  // střecha: zahrádka s nákladem, kulomet, komínek
  const zx = up('kulomet') ? -0.34 : 0.2;
  zahradka(g, -0.92, zx, 0.52, 1.39, 1.5, OCEL, up('kulomet') ? 3 : 5);
  if (!V && q.nak > 0) {
    const h = naklad(g, r, q, -0.9, zx - 0.02, -0.5, 0.5, 1.51, 2, { krok: 0.44, h: 0.3, kufry: true });
    provaz(g, lp(-0.92, zx, 0.27), 0.54, 1.52, h);
    provaz(g, lp(-0.92, zx, 0.74), 0.54, 1.52, h);
  }
  if (up('kulomet')) g.at(-0.02, 1.42, 0, g => kulomet(g, q, { h: 0.2, k: 0.92 }));
  if (up('kamna')) kominek(g, -0.7, 1.4, up('kulomet') ? -0.3 : -0.62, up('kulomet') ? 0.75 : 0.6, q, { R: 0.055 });
  if (up('radio')) antena(g, 0.95, 0.93, -0.66, 1.75);
  if (up('nadrz')) {
    const z = up('korba') ? 0.87 : 0.6,
      y = up('korba') ? 0.98 : 0.93;
    if (up('korba')) dil(g, -1.88, 0.95, 0.87, 0.95, 0.03, 0.2, TM, { rovny: true });
    for (const x of [-2.12, -1.88, -1.64]) kanystr(g, x, y, z, '#8c3b28', q, { ry: (PI / 2) * 0, k: 0.62 });
    lat(g, [-2.3, y + 0.17, z + 0.06, -1.46, y + 0.17, z + 0.06], 0.012, 0.03, '#26221e', { cap: false });
  }
  if (up('pancir')) {
    obe(g, sd => {
      const z = (y: number) => 0.735 - (0.155 * (y - 0.915)) / 0.47 + 0.03;
      pancir(g, [-0.2, 0.93, z(0.93), 0.74, 0.93, z(0.93), 0.32, 1.37, z(1.37), -0.2, 1.37, z(1.37)], q, { pr: [0.2, 0.5, 0.72, 0.68] });
      pancir(g, [-1.1, 0.93, z(0.93), -0.24, 0.93, z(0.93), -0.24, 1.37, z(1.37), -0.82, 1.37, z(1.37)], q, { pr: [0.35, 0.5, 0.85, 0.66] });
      if (!(V && sd > 0)) pancir(g, [-0.16, 0.34, 0.835, 0.72, 0.34, 0.835, 0.72, 0.8, 0.835, -0.16, 0.8, 0.835], q, { ny: 4 });
    });
    pancir(g, [0.855, 0.95, 0.66, 0.855, 0.95, -0.66, 0.4, 1.38, -0.54, 0.4, 1.38, 0.54], q, { pr: [0.12, 0.5, 0.88, 0.68], ny: 5 });
  }
  if (up('skrys')) skrys(g, 0.06, 0.1, 0.5, 1.15, 0.14, 0.56, q);
  if (up('pluh') && !V) pluh(g, 2.46, 0.07, 0.86, 0.36, 0.34, q);
  g.pop();
  // kola, nebo podložky
  for (const x of [xF, xR])
    for (const s of [1, -1]) {
      if (V) {
        g.at(x, 0.29, s * 0.62, g => (s < 0 && g.ry(PI), naboj(g, 0.13, q)));
        podlozka(g, r, x * 0.62, s * 0.55, 0.2, q);
        continue;
      }
      const natoc = x > 0 ? -0.12 : 0;
      g.push()
        .t(x, R, s * 0.7)
        .ry(natoc);
      if (s < 0) g.ry(PI);
      kolo(g, R, 0.17, q.zle && x < 0 && s > 0 ? '#6b4a34' : chK, { seg: 14, retez: up('pluh') && x < 0, k: 0.58 });
      g.pop();
    }
}

/** Bochánek: oblá dodávka na vysokých kolech, spodek zelený, vršek jako kůrka. */
function uaz(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    xF = 1.2,
    xR = -1.1,
    R = 0.39,
    P = lak('#6d7a55', q, { bl: 0.75 }),
    H = lak('#b7a785', q, { bl: 0, s: 3 }),
    A = lak('#b4562c', q, { bl: 0, s: 9, k: 0.8 }),
    ch = lak('#b9b3a0', q, { k: 0.9, bl: 0.2 }),
    // dole zelená, od pasu nahoru krémová kůrka, na hraně střechy tmavší
    B = (p: V3): C3 => (p[1] > 1.19 ? mx(H(p), '#8a6b3c', 0.35 * sst(1.8, 1.95, p[1]) * sst(2.06, 1.98, p[1])) : P(p)),
    K = skrin(
      [
        [0.5, 0.8, 2.04, -2.08, 0.26],
        [0.72, 0.84, 2.09, -2.1, 0.3],
        [1.14, 0.86, 2.1, -2.1, 0.32],
        [1.2, 0.857, 2.09, -2.1, 0.32],
        [1.78, 0.8, 1.95, -2.07, 0.32],
        [1.92, 0.72, 1.83, -2.0, 0.34],
        [2.02, 0.5, 1.6, -1.84, 0.34],
        [2.06, 0, 1.35, -1.65, 0]
      ],
      [-1.78, -0.38, 0.12, 0.66, 1.74],
      {
        kola: [
          [xR, 0.42, 0.47],
          [xF, 0.42, 0.47]
        ]
      }
    );
  g.push();
  if (V) g.t(0, -0.1, 0).rz(-0.03).rx(0.025);
  const od = g.pos.length;
  obe(g, sd => {
    const dira = V && sd > 0,
      zd = sd < 0;
    K.plast(g, p => B([p[0], p[1], p[2] * sd]), dira ? (x, y, t) => t === 2 && x > 0.66 && x < 1.7 && y > 0.72 && y < 1.78 : undefined);
    // okna: dveře, dvě boční; poslední vpravo zabedněné překližkou
    if (!dira) okno(g, r, q, [K.bok(0.84, 1.29), K.bok(1.52, 1.29), K.bok(1.46, 1.74), K.bok(0.84, 1.74)], { sil: [[0.3, 0.46, 0.6]] });
    okno(g, r, q, [K.bok(-0.02, 1.31), K.bok(0.58, 1.31), K.bok(0.58, 1.7), K.bok(-0.02, 1.7)], { sv: 0.36, sil: [[0.55, 0.5, 0.4]] });
    if (zd) okno(g, r, q, [K.bok(-1.0, 1.31), K.bok(-0.3, 1.31), K.bok(-0.3, 1.7), K.bok(-1.0, 1.7)], { sv: 0.3 });
    else
      latka(g, DREVO, () => {
        const w = drev('#9a7c4c', q);
        plech(g, [...K.bok(-1.06, 1.28, 0.03), ...K.bok(-0.24, 1.28, 0.03), ...K.bok(-0.24, 1.74, 0.03), ...K.bok(-1.06, 1.74, 0.03)], 0.025, w, {
          nu: 3
        });
        cara(g, [...K.bok(-1.06, 1.3, 0.036), ...K.bok(-0.24, 1.72, 0.036)], 0.09, [0, 0, 1], dk('#9a7c4c', 0.62));
      });
    // spáry dveří
    const z = (x: number, y: number) => K.v(y).w,
      ry = [0.72, 1.14, 1.78];
    if (!dira) {
      dvere(g, 0.72, 1.62, 0.92, 1.82, z, { ry, klika: 0.84 });
      poBoku(g, [0.72, 0.58, 0.72, 0.92], z, 0.018, '#191614');
      poBoku(g, [0.72, 1.82, 1.62, 1.82], z, 0.018, '#191614');
    } else {
      // vyražené dveře: je vidět sedák a volant
      dil(g, 1.1, 0.62, 0.4, 0.5, 0.42, 0.5, '#4a3626', { b: 0.05 });
      dil(g, 0.84, 0.94, 0.4, 0.13, 0.56, 0.5, '#4a3626', { b: 0.05, rz: 0.12 });
      tyc(g, [1.62, 0.8, 0.3, 1.42, 1.22, 0.3], 0.02, TM);
    }
    if (sd > 0) {
      dvere(g, -0.12, 0.62, 0.6, 1.82, z, { ry, klika: 0.52 });
      poBoku(g, [-0.12, 1.82, 0.62, 1.82], z, 0.018, '#191614');
    }
    svetylko(g, 1.74, 1.0, 0.875, 0.05, 0.025, '#d07a30', q.on);
    if (!dira && !(q.zle && zd)) {
      tyc(g, [1.6, 1.3, 0.85, 1.66, 1.34, 0.93], 0.012, TM, { seg: 3 });
      dil(g, 1.66, 1.27, 0.945, 0.035, 0.2, 0.09, TM, { rovny: true });
    }
    // zástěrky, stupátko
    dil(g, xR - 0.52, 0.24, 0.7, 0.015, 0.3, 0.24, '#1f1d1b', { rovny: true });
    dil(g, 0.24, 0.42, 0.8, 0.7, 0.03, 0.16, TM, { rovny: true });
  });
  obe(g, sd => {
    K.pruh(g, 1.13, 1.205, 0.014, p => A([p[0], p[1], p[2] * sd]), V && sd > 0 ? [0.66, 1.7] : undefined);
    K.pruh(g, 1.862, 1.887, 0.018, '#2a2722');
  });
  // příď: dvoudílné sklo, světla, mřížka, poklop chladiče
  const F = K.celo;
  for (const s of [1, -1]) {
    const a = s > 0 ? 0.66 : -0.03,
      b = s > 0 ? 0.03 : -0.66;
    okno(g, r, q, [F(a, 1.31), F(b, 1.31), F(b * (s > 0 ? 1 : 0.94), 1.75), F(a * (s > 0 ? 0.94 : 1), 1.75)], {
      sv: 0.46,
      n: 2,
      prask: s > 0,
      sil:
        s > 0
          ? [[0.45, 0.42, 0.52]]
          : [
              [0.55, 0.42, 0.5],
              [0.55, 0.5, 0.26]
            ]
    });
    reflektor(g, 2.125, 0.95, s * 0.57, 0.115, q, { pryc: V || (q.zle && s < 0), kruh: ch, hl: 0.06 });
    svetylko(g, 2.09, 1.09, s * 0.57, 0.035, 0.09, '#d07a30', q.on);
    if (!V) tyc(g, [...F(s * 0.3, 1.27, 0.02), ...F(s * 0.42, 1.44, 0.03), ...F(s * 0.44, 1.6, 0.03)], 0.009, TM, { seg: 3 });
  }
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) cara(g, [2.108, 0.76 + i * 0.035, s * 0.38, 2.108, 0.76 + i * 0.035, s * 0.08], 0.017, [1, 0, 0], '#14120f');
  if (V) {
    q4(g, F(0.24, 0.9, 0.006), F(-0.24, 0.9, 0.006), F(-0.24, 1.09, 0.006), F(0.24, 1.09, 0.006), TMA);
    for (let i = 0; i < 6; i++) cara(g, [...F(0.2 - i * 0.08, 0.91, 0.01), ...F(0.2 - i * 0.08, 1.08, 0.01)], 0.02, [1, 0, 0], '#4c4238');
    plech(g, [2.11, 0.9, 0.24, 2.4, 0.76, 0.24, 2.4, 0.76, -0.24, 2.11, 0.9, -0.24], 0.012, P, { rub: true });
  } else {
    for (const L of [
      [0.24, 0.9, -0.24, 0.9],
      [0.24, 1.09, -0.24, 1.09],
      [0.24, 0.9, 0.24, 1.09],
      [-0.24, 0.9, -0.24, 1.09]
    ])
      cara(g, [...F(L[0], L[1], 0.004), ...F(L[2], L[3], 0.004)], 0.014, [1, 0, 0], '#191614');
    dil(g, 2.12, 0.98, 0, 0.02, 0.03, 0.09, CHROM, { rovny: true, e: KOV });
  }
  // záď: dvoje dveře, okénka, světla, žebřík
  const Z = K.zad;
  for (const s of [1, -1]) {
    const a = s > 0 ? 0.05 : -0.5,
      b = s > 0 ? 0.5 : -0.05;
    okno(g, r, q, [Z(a, 1.33), Z(b, 1.33), Z(b, 1.7), Z(a, 1.7)], { sv: 0.3 });
    svetylko(g, -2.09, 0.78, s * 0.66, 0.16, 0.09, '#a02a20', q.on, -1);
    cara(g, [...Z(s * 0.56, 0.62, 0.005), ...Z(s * 0.56, 1.8, 0.005)], 0.018, [-1, 0, 0], '#191614');
  }
  cara(g, [...Z(0, 0.62, 0.005), ...Z(0, 1.1, 0.005)], 0.018, [-1, 0, 0], '#191614');
  cara(g, [...Z(0, 1.2, 0.005), ...Z(0, 1.8, 0.005)], 0.018, [-1, 0, 0], '#191614');
  dil(g, -2.115, 1.02, 0.1, 0.03, 0.03, 0.14, CHROM, { rovny: true, e: KOV });
  // rám, nárazníky, výfuk
  for (const z of [-0.42, 0.42]) lat(g, [-2.1, 0.46, z, 2.1, 0.46, z], 0.07, 0.12, TM);
  dil(g, 0.05, 0.36, 0, 3.6, 0.18, 0.7, TMA, { rovny: true, ao: 0 });
  if (V) {
    // podlaha, ať vyraženými dveřmi neprosvítá zem
    dil(g, 0, 0.5, 0, 3.8, 0.04, 1.02, TMA, { rovny: true, ao: 0 });
    dil(g, 0.06, 0.5, 0, 1.3, 0.04, 1.62, TMA, { rovny: true, ao: 0 });
  }
  g.push().t(2.13, 0.52, 0);
  if (q.zle) g.rx(0.1);
  dil(g, 0, -0.06, 0, 0.05, 0.13, 1.62, p => ch([p[0], p[1] + 0.6, p[2]]), { b: 0.02 });
  for (const z of [-0.42, 0.42]) dil(g, -0.07, -0.03, z, 0.16, 0.07, 0.06, TM, { rovny: true });
  g.at(0.03, -0.04, 0, g => (g.box(0.46, 0.1, 0.008, '#c9c5b6', { ao: 0 }), g.t(0, 0.022, 0.006), napis(g, '0263', 0.056, '#26231f')), PI / 2);
  g.pop();
  dil(g, -2.12, 0.5, 0, 0.05, 0.11, 1.5, ch, { b: 0.02 });
  tyc(g, [-0.6, 0.38, -0.55, -1.9, 0.4, -0.6, -2.16, 0.38, -0.62], 0.032, '#5a4636', { seg: 6 });
  dil(g, 0.95, 2.02, -0.02, 0.36, 0.06, 0.4, H, { b: 0.025 });
  if (q.zle)
    buch(g, od, [
      [2.0, 0.85, 0.75, 0.5, -0.2, 0, -0.1],
      [-1.75, 1.0, 0.85, 0.5, 0.03, 0, -0.15],
      [-0.9, 2.05, 0.3, 0.6, 0, -0.1, 0],
      ...(V ? [[0.1, 1.9, -0.8, 0.6, 0, -0.05, 0.14]] : [])
    ]);
  // střecha
  const zx = up('kulomet') ? -0.12 : 0.5;
  if (!up('korba')) {
    zahradka(g, -1.72, zx, 0.58, 1.98, 2.13, '#4f4a42', 6);
    if (q.nak > 0) {
      const h = naklad(g, r, q, -1.68, zx - 0.03, -0.55, 0.55, 2.14, 2, { krok: 0.55, h: 0.34, kufry: true, nak: q.nak * 0.8 });
      for (const t of [0.18, 0.5, 0.82]) provaz(g, lp(-1.7, zx, t), 0.6, 2.15, h);
    }
  } else {
    // nástavba: prkenná ohrada přes celou střechu
    const w = drev('#8a6c44', q);
    for (const x of [-1.6, -0.75, 0.1]) dil(g, x, 1.98, 0, 0.09, 0.12, 1.5, TM, { rovny: true });
    dil(g, (zx - 2.0) / 2, 2.1, 0, zx + 2.0, 0.03, 1.56, w, { rovny: true, dno: true });
    ohrada(g, -2.0, zx, 0.78, 2.13, 0.42, 3, w, { sl: 4 });
    naklad(g, r, q, -1.93, zx - 0.07, -0.72, 0.72, 2.13, 2, { krok: 0.6, h: 0.32, nak: V ? 0 : Math.max(0.3, q.nak * 0.8) });
  }
  if (up('kulomet')) g.at(0.42, 2.05, 0, g => kulomet(g, q, { h: 0.26 }));
  if (up('kamna')) kominek(g, up('kulomet') ? -0.02 : 0.68, 1.96, -0.5, 0.82, q, { R: 0.06 });
  if (up('radio')) antena(g, 1.36, 1.98, 0.42, 1.7);
  if (up('nadrz')) {
    // válcová nádrž na boku za dveřmi, pod oknem
    nadrz(g, -0.26, 0.47, 0.83, 0.13, 0.92, '#8c3b28', q);
    kanystr(g, -2.24, 0.6, 0.36, '#8c3b28', q, { ry: PI / 2, k: 0.9 });
    kanystr(g, -2.24, 0.6, -0.36, '#8c3b28', q, { ry: PI / 2, k: 0.9 });
  }
  if (up('pancir')) {
    obe(g, sd => {
      const E = (x: number, y: number) => K.bok(x, y, 0.035);
      if (!(V && sd > 0)) pancir(g, [...E(0.76, 1.24), ...E(1.62, 1.24), ...E(1.52, 1.8), ...E(0.76, 1.8)], q, { pr: [0.2, 0.42, 0.8, 0.62] });
      pancir(g, [...E(-0.1, 1.24), ...E(0.68, 1.24), ...E(0.68, 1.8), ...E(-0.1, 1.8)], q, { pr: [0.25, 0.42, 0.75, 0.6] });
      pancir(g, [...E(-0.5, 0.6), ...E(0.66, 0.6), ...E(0.66, 1.1), ...E(-0.5, 1.1)], q, { ny: 5 });
    });
    pancir(g, [...F(0.72, 1.25, 0.04), ...F(-0.72, 1.25, 0.04), ...F(-0.66, 1.8, 0.04), ...F(0.66, 1.8, 0.04)], q, {
      pr: [0.1, 0.42, 0.9, 0.64],
      ny: 5
    });
    pancir(g, [2.15, 0.62, 0.42, 2.15, 0.62, -0.42, 2.14, 0.88, -0.42, 2.14, 0.88, 0.42], q, { ny: 4 });
  }
  if (up('skrys')) skrys(g, 0.05, 0.22, -0.1, 1.05, 0.17, 1.4, q);
  if (up('pluh') && !V) pluh(g, 2.49, 0.1, 0.92, 0.46, 0.3, q, { zad: 0.08 });
  g.pop();
  // podvozek: nápravy, pera, kola
  for (const x of [xF, xR]) {
    tyc(g, [x, R - 0.02, -0.62, x, R - 0.02, 0.62], 0.05, '#2b2825', { seg: 6 });
    g.at(x, R - 0.02, 0.12, g => blob(g, 0.15, 0.14, 0.13, '#2b2825', { seg: 6, n: 4 }));
    for (const z of [-0.45, 0.45]) tyc(g, [x - 0.5, 0.5, z, x, R + 0.04, z, x + 0.5, 0.5, z], 0.03, '#33302b', { seg: 4 });
    for (const s of [1, -1]) {
      if (V) {
        g.at(x, R - 0.04, s * 0.66, g => (s < 0 && g.ry(PI), naboj(g, 0.15, q)));
        podlozka(g, r, x * 0.7, s * 0.46, 0.34, q);
        continue;
      }
      g.push()
        .t(x, R, s * 0.72)
        .ry(x > 0 ? -0.14 : 0);
      if (s < 0) g.ry(PI);
      kolo(g, R, 0.21, lak(q.zle && s < 0 ? '#6b4a34' : '#c0b592', q, { bl: 0, k: 0.8, s: x }), {
        seg: 14,
        drap: true,
        retez: up('pluh') && x < 0,
        k: 0.54,
        sr: 5
      });
      g.pop();
    }
  }
}

/** Blatník: pás šířky z0..z1 podél profilu [x, y] zepředu dozadu, vnější hrana stočená dolů. */
function blatnik(g: GB, P: V2[], z0: number, z1: number, c: CF, k = 0.1) {
  const n = P.length - 1,
    N = P.map((_, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(n, i + 1)],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L] as V2;
    }),
    Q = [
      [z0, 0],
      [lp(z0, z1, 0.72), 0],
      [lp(z0, z1, 0.94), k * 0.3],
      [z1, k]
    ];
  patch(
    g,
    n,
    3,
    (u, v) => {
      const i = Math.round(u * n),
        [z, d] = Q[Math.round(v * 3)];
      return [P[i][0] - N[i][0] * d, P[i][1] - N[i][1] * d, z];
    },
    c
  );
}
/** Oblouky a plachta nad korbou: x1 vpředu, plachta sahá po xp, holé oblouky až po x0. */
function plachtovka(g: GB, r: Rng, q: Stav, x0: number, x1: number, xp: number, hz: number, y0: number, y1: number, c: Cl, o: { n?: number } = {}) {
  const k = y1 - y0,
    O: V2[] = [
      [1, 0],
      [0.995, 0.3],
      [0.98, 0.58],
      [0.82, 0.82],
      [0.45, 0.96],
      [0, 1]
    ],
    R: V2[] = [...O.map(([a, b]) => [-a, b] as V2), ...O.slice(0, -1).reverse()],
    n = o.n ?? 5,
    m = R.length - 1,
    s = r.f(0, 30);
  for (let i = 0; i < n; i++) {
    const x = lp(x0 + 0.05, x1 - 0.05, i / (n - 1));
    if (!q.vrak && x > xp + 0.05) continue;
    tyc(
      g,
      R.filter((_, j) => j % 2 === 0 || j === m).flatMap(([a, b]) => [x + (q.vrak ? r.f(-0.06, 0.06) : 0), y0 + b * k - 0.02, a * hz * 0.985]),
      0.022,
      '#4f4a42',
      { seg: 4 }
    );
  }
  if (q.vrak) {
    // z plachty zbyl cár přes přední oblouky
    latka(g, PLACHTA, () =>
      patch(
        g,
        5,
        4,
        (u, v) => {
          const j = Math.round(u * 5) + 1,
            [a, b] = R[j],
            x = lp(x1 - 0.95 + 0.4 * nz(u * 5, s), x1, v);
          return [x, y0 + b * k + 0.02 - 0.16 * Math.sin(v * PI) - (u > 0.9 ? 0.2 * nz(v * 5, s) : 0), a * hz];
        },
        platno(dk(c, 0.8), q),
        { both: true, hole: (i, w) => nz(i * 1.3 + s, w * 1.7) > 0.72 }
      )
    );
    return;
  }
  const nv = 6;
  latka(g, PLACHTA, () => {
    const F = (j: number, x: number, d = 0): V3 => [x, y0 + R[j][1] * k + 0.015 - d, R[j][0] * (hz + 0.02 - d * 0.6)],
      K = platno(c, q),
      B = (p: V3) => dk(mx(K(p), '#2f2c22', 0.35 * sst(0.55, 0.85, nz(p[0] * 1.4 + s, p[1] * 0.8, p[2] * 0.9))), lp(0.78, 1.06, sst(y0, y1, p[1])));
    patch(g, m, nv, (u, v) => F(Math.round(u * m), lp(xp, x1, v), 0.055 * (Math.round(v * nv) % 2) * (0.7 + 0.6 * nz(u * 4, v * 9, s))), B);
    const P = R.map((_, j) => F(j, x1));
    celo(g, P, p => dk(B(p), 0.85));
    celo(
      g,
      R.map((_, j) => F(j, xp + 0.12, 0.03)),
      '#12100d',
      true
    );
    // záplata, okraj a provázky
    const a = F(8, lp(xp, x1, 0.42)),
      b = F(8, lp(xp, x1, 0.62)),
      d = F(9, lp(xp, x1, 0.42)),
      e = F(9, lp(xp, x1, 0.62)),
      N = nrm(crs(sub(b, d), sub(a, d))),
      Z = [d, e, b, a].map(p => add(p, N, 0.012));
    q4(g, Z[0], Z[1], Z[2], Z[3], dk('#7a6a46', 0.9), '#7a6a46', '#86764f', '#7a6a46', PLACHTA);
    for (let i = 0; i < 4; i++) {
      const x = lp(xp + 0.2, x1 - 0.15, i / 3);
      tyc(g, [x, y0 + 0.02, hz + 0.03, x - 0.03, y0 - 0.26, hz + 0.035], 0.011, '#a89468', { seg: 3 });
    }
  });
}
/** Zrcátko na dlouhém rameni. */
function zrcatko(g: GB, x: number, y: number, z: number, d: number, h = 0.26) {
  tyc(g, [x, y - 0.12, z, x + 0.05, y, z + d, x + 0.05, y + h, z + d, x, y + h + 0.03, z - 0.02], 0.012, TM, { seg: 3 });
  dil(g, x + 0.05, y + 0.01, z + d, 0.03, h - 0.04, 0.14, '#26241f', { rovny: true });
}

/** Náklaďák s kulatým čumákem: kapota s křídly, dřevěná korba, plachta na obloucích. */
function zil(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    xF = 2.3,
    xR = -1.8,
    R = 0.5,
    P = lak('#668a88', q, { bl: 0.95, f: 2 }),
    M = lak('#c3b78f', q, { bl: 0.3, k: 0.9, s: 4 }),
    T = lak('#33312c', q, { bl: 0, k: 0.6 }),
    w = drev('#87683f', q),
    x0 = up('korba') ? -3.92 : -3.35,
    x1 = 0.34,
    hz = 1.17,
    K = skrin(
      [
        [0.84, 0.94, 1.74, 0.46, 0.12],
        [0.98, 0.97, 1.76, 0.45, 0.16],
        [1.6, 0.98, 1.76, 0.45, 0.18],
        [2.1, 0.91, 1.58, 0.48, 0.2],
        [2.24, 0.82, 1.44, 0.56, 0.24],
        [2.33, 0.55, 1.2, 0.7, 0.26],
        [2.36, 0, 1.0, 0.85, 0]
      ],
      [0.8, 1.16, 1.5]
    );
  g.push();
  if (V) g.t(0, -0.16, 0).rz(0.018).rx(-0.022);
  const od = g.pos.length;
  // rám, nápravy, příčníky
  for (const z of [-0.42, 0.42]) lat(g, [x0 + 0.1, 0.8, z, 3.25, 0.8, z], 0.09, 0.18, T, { n: 3 });
  for (const x of [x0 + 0.4, -2.2, -1.2, -0.2]) dil(g, x, 0.92, 0, 0.1, 0.24, 2.1, '#2f2a24', { rovny: true });
  // kabina
  obe(g, sd => {
    const dira = V && sd > 0,
      z = (x: number, y: number) => K.v(y).w;
    K.plast(g, p => P([p[0], p[1], p[2] * sd]), dira ? (x, y, t) => t === 2 && y > 0.98 && y < 2.1 : undefined);
    if (dira) {
      dil(g, 0.8, 0.98, 0.42, 0.55, 0.36, 0.62, '#4a3626', { b: 0.05 });
      dil(g, 0.55, 1.24, 0.42, 0.13, 0.58, 0.62, '#4a3626', { b: 0.05 });
      dil(g, 1.1, 0.9, 0.2, 1.2, 0.06, 1.3, TMA, { rovny: true });
    } else {
      okno(g, r, q, [K.bok(0.68, 1.65), K.bok(1.46, 1.65), K.bok(1.38, 2.04), K.bok(0.68, 2.04)], { sil: [[0.3, 0.42, 0.55]] });
      dvere(g, 0.56, 1.54, 0.94, 2.11, z, { ry: [0.98, 1.6, 2.1], klika: 0.72, w: 0.022 });
      poBoku(g, [0.56, 2.11, 1.48, 2.11], z, 0.022, '#191614');
      if (!(q.zle && sd < 0)) zrcatko(g, 1.6, 1.66, 0.94, 0.24);
    }
    // křídla se stupátkem
    const KR = B2([3.2, 0.72, 3.25, 0.92, 3.18, 1.12, 2.95, 1.27, 2.55, 1.35, 2.12, 1.32, 1.84, 1.18, 1.66, 0.94, 1.5, 0.8, 1.0, 0.78, 0.5, 0.78]);
    if (!(q.zle && !V && sd < 0)) blatnik(g, KR, 0.44, 1.14, p => P([p[0], p[1], p[2] * sd]));
    dil(g, 1.0, 0.6, 1.0, 1.0, 0.03, 0.24, TM, { rovny: true });
    // světlomety na křídlech
    g.push()
      .t(3.04, 1.4, 0.82)
      .rz(PI / 2);
    rot(g, B2([0.13, -0.02, 0.135, 0.06, 0.1, 0.17, 0, 0.23]), p => P([3, 1.5 + p[0], p[2]]), { seg: 10 });
    g.pop();
    tyc(g, [3.0, 1.28, 0.8, 3.0, 1.2, 0.74], 0.03, T, { seg: 4 });
    reflektor(g, 3.07, 1.4, 0.82, 0.115, q, { pryc: V || (q.zle && sd < 0), kruh: M, hl: 0.04 });
    svetylko(g, 3.16, 1.14, 0.98, 0.06, 0.08, '#d07a30', q.on);
    dil(g, xR - 0.72, 0.3, 0.88, 0.02, 0.5, 0.5, '#1f1d1b', { rovny: true });
  });
  // sklo ve dvou dílech, stínítko, zadní okénko
  const F = K.celo;
  for (const s of [1, -1]) {
    const a = s > 0 ? 0.74 : -0.035,
      b = s > 0 ? 0.035 : -0.74;
    okno(g, r, q, [F(a, 1.68), F(b, 1.68), F(b * (s > 0 ? 1 : 0.95), 2.06), F(a * (s > 0 ? 0.95 : 1), 2.06)], {
      sv: 0.46,
      n: 2,
      prask: s > 0,
      sil:
        s > 0
          ? [[0.45, 0.4, 0.46]]
          : [
              [0.55, 0.4, 0.46],
              [0.55, 0.46, 0.24]
            ]
    });
    if (!V) tyc(g, [...F(s * 0.24, 1.64, 0.02), ...F(s * 0.4, 1.82, 0.03), ...F(s * 0.46, 1.94, 0.03)], 0.01, TM, { seg: 3 });
  }
  plech(g, [1.74, 2.06, 0.8, 1.74, 2.06, -0.8, 1.55, 2.15, -0.78, 1.55, 2.15, 0.78], 0.015, p => P([p[0], p[1], p[2]]), { rub: true });
  okno(g, r, q, [K.zad(-0.5, 1.68), K.zad(0.5, 1.68), K.zad(0.48, 1.98), K.zad(-0.48, 1.98)], { sv: 0.3 });
  // kapota: řezy od kabiny k masce; u vraku je pravé křídlo vyklopené a je vidět motor
  const O: V2[] = [
      [0, 1],
      [0.5, 0.98],
      [0.84, 0.87],
      [0.98, 0.64],
      [1, 0.4],
      [1, 0]
    ],
    HX = [
      [1.72, 0.72, 1.0, 1.76],
      [2.3, 0.64, 0.98, 1.735],
      [2.78, 0.54, 0.96, 1.68],
      [3.02, 0.47, 0.94, 1.61],
      [3.13, 0.42, 0.93, 1.5]
    ],
    rez = (i: number, leva: boolean, prava: boolean): V3[] => {
      const [x, hw, a, b] = HX[i],
        L = O.map(([u, v]) => [x, lp(a, b, v), -u * hw] as V3).reverse(),
        Q = O.map(([u, v]) => [x, lp(a, b, v), u * hw] as V3);
      return leva && prava ? [...L, ...Q.slice(1)] : leva ? L : Q;
    };
  plast(
    g,
    HX.map((_, i) => rez(i, true, !V)),
    P
  );
  if (V) {
    plast(
      g,
      HX.slice(3).map((_, i) => rez(i + 3, false, true)),
      P
    );
    dil(g, 2.32, 0.95, 0.04, 0.95, 0.42, 0.5, '#3d362f', { b: 0.04 });
    dil(g, 2.32, 1.36, 0.1, 0.8, 0.1, 0.24, '#5a4a3c', { b: 0.03 });
    g.at(2.1, 1.44, 0.12, g => rot(g, B2([0.15, 0, 0.15, 0.1, 0, 0.12]), '#6b4a38', { seg: 8 }));
    tyc(g, [2.6, 1.42, 0.18, 2.86, 1.42, 0.24, 2.98, 1.2, 0.2], 0.035, GUM, { seg: 5 });
    dil(g, 2.94, 0.94, 0.2, 0.05, 0.6, 0.5, '#2b2724', { rovny: true });
    // vyklopené křídlo kapoty
    g.push().t(2.36, 1.75, 0).rx(-1.05);
    pn(g, [-0.62, 0.02, 0.72], [0.62, -0.03, 0.62], [0.62, 0, 0], [-0.62, 0.02, 0], 4, 3, p => P([p[0] + 2.3, 1.6 + p[1], p[2]]), { both: true });
    g.pop();
  } else {
    cara(g, [1.76, 1.768, 0, 3.0, 1.63, 0], 0.03, [0.1, 1, 0], '#2a2f2c');
    for (const s of [1, -1]) {
      cara(g, s > 0 ? [1.78, 1.44, 0.724, 2.9, 1.38, 0.516] : [2.9, 1.38, -0.516, 1.78, 1.44, -0.724], 0.02, [0.18, 0, s], '#1c1f1d');
      for (let i = 0; i < 6; i++) {
        const x = 1.92 + i * 0.13,
          z = lp(0.72, 0.64, (x - 1.72) / 0.58) + 0.006;
        cara(g, s > 0 ? [x, 1.14, z, x, 1.36, z] : [x, 1.36, -z, x, 1.14, -z], 0.03, [0.12, 0, s], '#23302e');
      }
    }
  }
  // maska: svislá žebra
  celo(g, rez(4, true, true), '#0f0e0c');
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.088,
      t = 1.5 - 0.1 * (Math.abs(i) / 4) ** 2;
    if (q.zle && (i === 2 || (V && i === -1))) continue;
    lat(g, [3.15, 0.98, z, 3.145, t - 0.04, z], 0.038, 0.03, M, { cap: false });
  }
  tyc(
    g,
    [3.14, 0.96, 0.42, 3.14, 1.24, 0.43, 3.13, 1.42, 0.35, 3.12, 1.51, 0, 3.13, 1.42, -0.35, 3.14, 1.24, -0.43, 3.14, 0.96, -0.42, 3.14, 0.96, 0.42],
    0.03,
    M,
    { seg: 4 }
  );
  // zástěra pod maskou, nárazník, háky, značka
  dil(g, 3.1, 0.7, 0, 0.05, 0.27, 0.94, P, { b: 0.015 });
  g.push().t(3.29, 0.68, 0);
  if (q.zle) g.rx(-0.08);
  dil(g, 0, -0.1, 0, 0.06, 0.2, 2.16, p => M([p[0], p[1] + 0.9, p[2]]), { b: 0.02 });
  for (const z of [-0.42, 0.42]) tyc(g, [0.0, 0.04, z, 0.11, 0.05, z, 0.12, -0.04, z], 0.022, T, { seg: 4 });
  g.at(0.035, -0.055, 0, g => (g.box(0.5, 0.11, 0.008, '#c9c5b6', { ao: 0 }), g.t(0, 0.024, 0.006), napis(g, '8362', 0.062, '#26231f')), PI / 2);
  g.pop();
  // nádrž vlevo, bedna na nářadí vpravo, vzduchojem, výfuk
  dil(g, -0.35, 0.5, -0.82, 0.95, 0.42, 0.4, lak('#5a665c', q, { bl: 0.4 }), { b: 0.08 });
  if (!up('nadrz')) {
    dil(g, -0.42, 0.52, 0.86, 0.72, 0.36, 0.34, lak('#5a665c', q, { bl: 0.4, s: 2 }), { b: 0.03 });
    cara(g, [-0.78, 0.76, 1.034, -0.06, 0.76, 1.034], 0.016, [0, 0, 1], '#191614');
  }
  tyc(g, [1.4, 0.62, -0.5, -0.9, 0.6, -0.55, -1.0, 0.56, -1.0], 0.04, '#5a4636', { seg: 5 });
  // korba
  latka(g, DREVO, () => {
    pn(g, [x0, 1.24, hz], [x1, 1.24, hz], [x1, 1.24, -hz], [x0, 1.24, -hz], 4, 3, p => dk(w([p[0], 7, p[2]]), 0.8));
    for (let i = 1; i < 6; i++) cara(g, [x0, 1.245, lp(-hz, hz, i / 6), x1, 1.245, lp(-hz, hz, i / 6)], 0.02, [0, 1, 0], '#2a2018');
    for (const s of [1, -1])
      cara(g, s > 0 ? [x0, 1.2, hz + 0.03, x1, 1.2, hz + 0.03] : [x1, 1.2, -hz - 0.03, x0, 1.2, -hz - 0.03], 0.09, [0, 0, s], dk('#87683f', 0.55));
    cara(g, [x0 - 0.01, 1.2, -hz, x0 - 0.01, 1.2, hz], 0.09, [-1, 0, 0], dk('#87683f', 0.55));
  });
  ohrada(g, x0, x1, hz, 1.25, up('korba') ? 0.98 : 0.6, up('korba') ? 5 : 3, w, { sl: 4 });
  dil(g, x0 + 0.02, 0.94, 0, 0.07, 0.2, 2.1, T, { rovny: true });
  for (const s of [1, -1]) svetylko(g, x0 - 0.015, 0.99, s * 0.88, 0.1, 0.24, '#a02a20', q.on, -1);
  if (q.zle)
    buch(g, od, [
      [3.1, 1.1, 1.0, 0.55, -0.1, -0.06, -0.14],
      [1.0, 1.3, 1.0, 0.6, 0, 0, -0.12],
      [1.1, 2.36, -0.2, 0.5, 0, -0.1, 0],
      ...(V ? [[-1.5, 1.6, 1.2, 0.7, 0, -0.05, 0.12]] : [])
    ]);
  plachtovka(g, r, q, x0, x1 + 0.02, up('korba') ? -2.2 : -1.75, hz + 0.05, 1.68, 2.84, '#5f6446', { n: up('korba') ? 6 : 5 });
  if (q.nak > 0) {
    const a = x0 + 0.08,
      b = up('korba') ? -2.25 : -1.8;
    naklad(g, r, q, a, b, -1.08, 1.08, 1.25, 2, { krok: 0.72, h: 0.5, sud: true });
  }
  // vylepšení
  if (up('kulomet'))
    g.at(1.02, 2.33, 0, g => (rot(g, B2([0.42, 0, 0.42, 0.05, 0.36, 0.05]), '#4a4c40', { seg: 12 }), kulomet(g, q, { h: 0.28, k: 1.12 })));
  if (up('kamna')) kominek(g, -0.35, 2.68, 0.52, 0.78, q, { R: 0.075 });
  if (up('radio')) antena(g, 0.62, 2.2, -0.6, 1.9);
  if (up('nadrz')) nadrz(g, -0.34, 0.72, 0.92, 0.23, 1.12, '#8c3b28', q);
  if (up('pancir')) {
    obe(g, sd => {
      if (!(V && sd > 0)) {
        const E = (x: number, y: number) => K.bok(x, y, 0.035);
        pancir(g, [...E(0.58, 1.6), ...E(1.56, 1.6), ...E(1.42, 2.1), ...E(0.58, 2.1)], q, { pr: [0.2, 0.4, 0.8, 0.62] });
        pancir(g, [0.58, 0.96, 1.015, 1.54, 0.96, 1.015, 1.54, 1.52, 1.015, 0.58, 1.52, 1.015], q, { ny: 4 });
      }
    });
    pancir(g, [...F(0.84, 1.62, 0.04), ...F(-0.84, 1.62, 0.04), ...F(-0.8, 2.1, 0.04), ...F(0.8, 2.1, 0.04)], q, {
      pr: [0.08, 0.42, 0.92, 0.66],
      ny: 5
    });
    pancir(g, [3.22, 0.9, 0.5, 3.22, 0.9, -0.5, 3.2, 1.24, -0.5, 3.2, 1.24, 0.5], q, { ny: 4 });
  }
  if (up('skrys')) skrys(g, 0.95, 0.4, 0, 1.15, 0.22, 1.7, q);
  if (up('pluh') && !V) pluh(g, 3.97, 0.12, 1.36, 0.66, 0.5, q, { zad: 0.1 });
  g.pop();
  for (const x of [xF, xR]) {
    const zad = x < 0;
    tyc(g, [x, R, -0.8, x, R, 0.8], 0.07, '#2b2825', { seg: 5 });
    if (zad) g.at(x, R, 0, g => blob(g, 0.24, 0.22, 0.2, '#2b2825', { seg: 6, n: 4 }));
    for (const s of [1, -1]) {
      if (V) {
        g.at(x, R - 0.08, s * 0.8, g => (s < 0 && g.ry(PI), naboj(g, 0.2, q)));
        podlozka(g, r, x * 0.86, s * 0.42, 0.5, q);
        continue;
      }
      g.push()
        .t(x, R, s * (zad ? 0.86 : 0.92))
        .ry(zad ? 0 : -0.16);
      if (s < 0) g.ry(PI);
      kolo(g, R, zad ? 0.5 : 0.27, lak(q.zle && s < 0 ? '#6b4a34' : '#a5472f', q, { bl: 0, k: 0.8, s: x }), {
        seg: 14,
        drap: true,
        dvoj: zad,
        retez: up('pluh') && zad,
        k: 0.56
      });
      g.pop();
    }
  }
}

/** Hranatý tahač bez čumáku s dlouhou korbou; vrak má kabinu překlopenou dopředu. */
function kamaz(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    xF = 2.72,
    XR = [-1.95, -3.2],
    R = 0.5,
    P = lak('#a95d3d', q, { bl: 1.1, f: 1.9 }),
    S = lak('#c5b994', q, { bl: 0.5, k: 0.9, s: 4 }),
    N = lak('#5f6c58', q, { bl: 0, f: 1.7, s: 7 }),
    T = lak('#33312c', q, { bl: 0, k: 0.6 }),
    w = drev('#87683f', q),
    x0 = up('korba') ? -4.92 : -4.35,
    x1 = 1.72,
    hz = 1.24,
    yD = 1.34,
    kol = [[xF, 0.52, 0.66]],
    K = skrin(
      [
        [0.96, 1.18, 4.11, 2.08, 0.12],
        [1.74, 1.2, 4.12, 2.08, 0.13],
        [1.82, 1.2, 4.11, 2.08, 0.13],
        [2.6, 1.11, 3.93, 2.12, 0.14],
        [2.76, 1.02, 3.8, 2.2, 0.18],
        [2.84, 0.72, 3.6, 2.35, 0.2],
        [2.86, 0, 3.3, 2.6, 0]
      ],
      [2.4, 2.78, 3.6],
      { kola: kol }
    );
  g.push();
  if (V) g.t(0, -0.16, 0).rz(0.012).rx(0.024);
  let od = g.pos.length;
  // rám a příčníky
  for (const z of [-0.42, 0.42]) lat(g, [x0 + 0.1, 0.86, z, 3.95, 0.8, z], 0.09, 0.2, T, { n: 3 });
  for (const x of [x0 + 0.12, -2.6, -1.2, 0.2, 1.3]) dil(g, x, 0.96, 0, 0.1, 0.36, x < -4 ? 2.2 : 1.7, '#2f2a24', { rovny: true });
  if (V) {
    // překlopená kabina odkryla motor
    dil(g, 3.0, 0.88, 0, 1.15, 0.42, 0.66, '#3d362f', { b: 0.05 });
    dil(g, 2.95, 1.3, 0, 0.9, 0.16, 0.34, '#5a4a3c', { b: 0.04 });
    for (const s of [1, -1]) dil(g, 2.95, 1.12, s * 0.36, 0.95, 0.18, 0.2, '#4c3a30', { b: 0.03, rx: s * 0.5 });
    g.at(2.7, 1.46, 0.1, g => rot(g, B2([0.16, 0, 0.16, 0.12, 0, 0.14]), '#6b4a38', { seg: 8 }));
    tyc(g, [3.2, 1.4, 0.2, 3.5, 1.38, 0.3, 3.68, 1.1, 0.3], 0.045, GUM, { seg: 5 });
    dil(g, 3.7, 0.86, 0, 0.07, 0.62, 0.9, '#2b2724', { rovny: true });
    g.push().t(4.06, 0.96, 0).rz(-0.62).t(-4.06, -0.96, 0);
  }
  // kabina
  obe(g, sd => {
    const z = (x: number, y: number) => K.v(y).w;
    K.plast(g, p => P([p[0], p[1], p[2] * sd]));
    okno(g, r, q, [K.bok(2.9, 1.86), K.bok(3.82, 1.86), K.bok(3.7, 2.5), K.bok(2.9, 2.5)], { sil: [[0.3, 0.4, 0.58]] });
    if (!V) okno(g, r, q, [K.bok(2.26, 2.0), K.bok(2.62, 2.0), K.bok(2.62, 2.42), K.bok(2.26, 2.42)], { sv: 0.32 });
    dvere(g, 2.8, 3.94, 1.22, 2.58, z, { ry: [1.74, 1.82], klika: 2.96, w: 0.024 });
    poBoku(g, [2.8, 2.58, 3.84, 2.58], z, 0.024, '#191614');
    // krémový pruh přes dveře, blatník, stupátka, zrcadlo
    poBoku(g, [2.14, 1.58, 3.98, 1.58], z, 0.13, dk('#c5b994', 0.92), 0.01);
    tyc(
      g,
      stanice([], kol, 6).flatMap(x => [x, podbeh(kol, x, 0.5), 1.2]),
      0.035,
      GUM,
      { seg: 3 }
    );
    if (!V) {
      dil(g, 3.62, 0.56, 1.06, 0.5, 0.04, 0.22, TM, { rovny: true });
      dil(g, 3.62, 0.84, 1.1, 0.5, 0.03, 0.14, TM, { rovny: true });
      if (!(q.zle && sd < 0)) zrcatko(g, 3.98, 1.98, 1.12, 0.26, 0.34);
    }
    svetylko(g, 4.02, 1.36, 1.16, 0.09, 0.05, '#d07a30', q.on);
  });
  // čelo: velké sklo, černá maska, pruh, stěrače
  const F = K.celo;
  okno(g, r, q, [F(1.0, 1.88), F(-1.0, 1.88), F(-0.94, 2.54), F(0.94, 2.54)], {
    sv: 0.5,
    n: 3,
    w: 0.04,
    prask: true,
    sil: [
      [0.24, 0.24, 0.56],
      [0.76, 0.24, 0.54],
      [0.76, 0.3, 0.27]
    ]
  });
  if (!V)
    for (const z of [-0.62, 0.0, 0.62]) tyc(g, [...F(z, 1.82, 0.02), ...F(z + 0.2, 2.06, 0.03), ...F(z + 0.26, 2.32, 0.03)], 0.012, TM, { seg: 3 });
  q4(g, F(1.02, 1.3, 0.008), F(-1.02, 1.3, 0.008), F(-1.02, 1.72, 0.008), F(1.02, 1.72, 0.008), '#141210');
  for (let i = 0; i < 5; i++) dil(g, 4.135, 1.33 + i * 0.075, 0, 0.022, 0.03, 1.92, T, { rovny: true, ao: 0 });
  dil(g, 4.15, 1.46, 0, 0.02, 0.12, 0.5, S, { rovny: true });
  for (const L of [
    [1.02, 1.29, -1.02, 1.29],
    [1.02, 1.73, -1.02, 1.73]
  ])
    cara(g, [...F(L[0], L[1], 0.014), ...F(L[2], L[3], 0.014)], 0.03, [1, 0, 0], '#c5b994');
  // střešní obrysová světla a lapač
  for (const z of [-0.72, 0, 0.72])
    dil(g, 3.62, 2.8, z, 0.09, 0.05, 0.14, q.on ? zar('#ffb050', 0.9)[0] : '#b0702c', { rovny: true, e: q.on ? zar('#ffb050', 0.9)[1] : -0.4 });
  if (q.zle)
    buch(g, od, [
      [4.1, 1.2, 1.0, 0.6, -0.16, 0, -0.1],
      [3.2, 1.4, 1.2, 0.5, 0, 0, -0.1],
      [3.0, 2.86, -0.3, 0.6, 0, -0.1, 0]
    ]);
  if (up('kulomet') && !V)
    g.at(3.02, 2.84, 0.42, g => (rot(g, B2([0.42, 0, 0.42, 0.05, 0.36, 0.05]), '#4a4c40', { seg: 10 }), kulomet(g, q, { h: 0.28, k: 1.12 })));
  if (up('pancir')) {
    obe(g, () => {
      const E = (x: number, y: number) => K.bok(x, y, 0.04);
      pancir(g, [...E(2.84, 1.76), ...E(3.92, 1.76), ...E(3.78, 2.56), ...E(2.84, 2.56)], q, { pr: [0.25, 0.42, 0.85, 0.6] });
      pancir(g, [...E(3.4, 1.12), ...E(3.94, 1.12), ...E(3.94, 1.72), ...E(3.4, 1.72)], q, { ny: 2 });
    });
    pancir(g, [...F(1.06, 1.78, 0.045), ...F(-1.06, 1.78, 0.045), ...F(-1.0, 2.6, 0.045), ...F(1.0, 2.6, 0.045)], q, {
      pr: [0.08, 0.42, 0.92, 0.62],
      ny: 6
    });
    pancir(g, [4.19, 1.16, 0.7, 4.19, 1.16, -0.7, 4.17, 1.62, -0.7, 4.17, 1.62, 0.7], q, { ny: 4, pr: [0.25, 0.4, 0.75, 0.6] });
  }
  if (up('radio') && !V) antena(g, 2.4, 2.76, -0.72, 1.7);
  if (V) g.pop();
  od = g.pos.length;
  // nárazník se světly
  g.push().t(4.16, 0.6, 0);
  if (q.zle) g.rx(0.06);
  dil(g, 0, 0, 0, 0.2, 0.44, 2.4, p => S([p[0], p[1] + 0.6, p[2]]), { b: 0.05 });
  for (const s of [1, -1]) {
    dil(g, 0.1, 0.1, s * 0.86, 0.015, 0.26, 0.36, '#191714', { rovny: true });
    reflektor(g, 0.115, 0.23, s * 0.9, 0.105, q, { pryc: V || (q.zle && s < 0), kruh: CHROM, hl: 0.03 });
    svetylko(g, 0.108, 0.17, s * 0.735, 0.12, 0.05, '#d07a30', q.on);
    tyc(g, [0.1, 0.02, s * 0.45, 0.18, 0.03, s * 0.45, 0.19, -0.07, s * 0.45], 0.025, T, { seg: 4 });
  }
  g.at(0.108, 0.13, 0, g => (g.box(0.56, 0.13, 0.008, '#c9c5b6', { ao: 0 }), g.t(0, 0.028, 0.006), napis(g, '4106', 0.074, '#26231f')), PI / 2);
  g.pop();
  // za kabinou: sání, rezerva; po boku nádrž, vzduchojemy, výfuk
  tyc(g, [1.92, 1.0, -0.94, 1.92, 2.62, -0.94, 1.92, 2.7, -0.84], 0.085, T, { seg: 7 });
  g.at(1.92, 2.68, -0.8, g => rot(g, B2([0.16, 0, 0.17, 0.1, 0, 0.16]), T, { seg: 9 }));
  if (!V) {
    g.push()
      .t(1.92, 1.62, 0.2)
      .ry(PI / 2);
    kolo(g, 0.48, 0.24, '#4a4640', { seg: 9, k: 0.56 });
    g.pop();
  }
  const nz1 = lak('#8d8a80', q, { bl: 0.3, k: 0.8 });
  dil(g, 0.75, 0.6, 0.98, 1.0, 0.46, 0.42, nz1, { b: 0.1, e: KOV * 0.5 });
  for (const x of [0.45, 1.05]) dil(g, x, 0.585, 0.98, 0.05, 0.49, 0.45, '#2c2925', { rovny: true });
  dil(g, 0.75, 0.62, -0.98, 0.9, 0.42, 0.4, T, { b: 0.03 });
  tyc(g, [1.5, 0.66, -0.55, -0.9, 0.62, -0.6, -1.0, 0.6, -1.1], 0.05, '#5a4636', { seg: 5 });
  // korba: kovové bočnice s žebry
  const L = x1 - x0,
    pol = 3;
  latka(g, DREVO, () => {
    pn(g, [x0, yD, hz], [x1, yD, hz], [x1, yD, -hz], [x0, yD, -hz], 5, 2, p => dk(w([p[0], 7, p[2]]), 0.8));
    for (let i = 1; i < 6; i++) cara(g, [x0, yD + 0.006, lp(-hz, hz, i / 6), x1, yD + 0.006, lp(-hz, hz, i / 6)], 0.022, [0, 1, 0], '#2a2018');
  });
  obe(g, sd => {
    const B = (p: V3): C3 => N([p[0], p[1], p[2] * sd]);
    pn(g, [x0, yD - 0.14, hz + 0.02], [x1, yD - 0.14, hz + 0.02], [x1, yD, hz + 0.02], [x0, yD, hz + 0.02], 3, 1, p => dk(B(p), 0.55));
    for (let i = 0; i < pol; i++) {
      const a = x0 + (L * i) / pol + 0.05,
        b = x0 + (L * (i + 1)) / pol - 0.05;
      pn(g, [a, yD, hz + 0.02], [b, yD, hz + 0.02], [b, yD + 0.62, hz + 0.02], [a, yD + 0.62, hz + 0.02], 4, 2, B);
      pn(g, [b, yD, hz - 0.03], [a, yD, hz - 0.03], [a, yD + 0.62, hz - 0.03], [b, yD + 0.62, hz - 0.03], 2, 1, p => dk(B(p), 0.8));
      lat(g, [a, yD + 0.62, hz - 0.005, b, yD + 0.62, hz - 0.005], 0.07, 0.05, B, { n: 2, cap: false });
      lat(g, [a, yD + 0.05, hz + 0.03, b, yD + 0.05, hz + 0.03], 0.04, 0.05, B, { cap: false });
      for (let k = 1; k < 5; k++) {
        const x = lp(a, b, k / 5);
        cara(g, [x, yD + 0.1, hz + 0.045, x, yD + 0.58, hz + 0.045], 0.09, [0, 0, 1], dk(B([x, 2, hz]), 1.12));
      }
    }
    for (let i = 0; i <= pol; i++)
      dil(g, x0 + (L * i) / pol + (i ? (i === pol ? -0.04 : 0) : 0.04), yD - 0.1, hz, 0.09, 0.8, 0.1, T, { rovny: true });
    dil(g, XR[1] - 0.72, 0.32, 0.9, 0.02, 0.5, 0.52, '#1f1d1b', { rovny: true });
    // blatníky nad zadními koly
    lat(g, [XR[1] - 0.62, 1.1, 0.92, XR[0] + 0.62, 1.1, 0.92], 0.5, 0.03, T, { cap: false });
  });
  for (const [x, s] of [
    [x0, -1],
    [x1, 1]
  ]) {
    pn(
      g,
      s > 0 ? [x, yD, hz] : [x, yD, -hz],
      s > 0 ? [x, yD, -hz] : [x, yD, hz],
      s > 0 ? [x, yD + 0.62, -hz] : [x, yD + 0.62, hz],
      s > 0 ? [x, yD + 0.62, hz] : [x, yD + 0.62, -hz],
      4,
      2,
      N,
      { both: true }
    );
    lat(g, [x, yD + 0.62, -hz, x, yD + 0.62, hz], 0.07, 0.05, N, { n: 2 });
  }
  for (const s of [1, -1]) svetylko(g, x0 - 0.0, 1.08, s * 0.92, 0.12, 0.3, '#a02a20', q.on, -1, 0.04);
  if (q.zle)
    buch(g, od, [
      [-1.0, 1.9, 1.24, 0.8, 0, -0.04, 0.15],
      [x0 + 0.3, 1.8, -0.5, 0.7, 0.12, 0, 0]
    ]);
  let vyska = yD + 0.66;
  if (up('korba')) {
    ohrada(g, x0, x1, hz + 0.02, yD + 0.68, 0.66, 3, w, { sl: 5 });
    vyska += 0.62;
  }
  // náklad: vpředu hromada pod plachtou, vzadu bedny, pytle a sudy
  if (q.nak > 0) {
    const m = -1.15;
    kupa(g, q, m, x1 - 0.06, hz - 0.05, vyska - 0.34, yD + 0.62 + 0.75 * q.nak + (up('korba') ? 0.45 : 0), yD + 0.02, '#6a6847');
    naklad(g, r, q, x0 + 0.08, m - 0.1, -1.14, 1.14, yD + 0.01, up('korba') ? 3 : 2, {
      krok: 0.88,
      h: 0.56,
      sud: true,
      nak: q.nak * 0.9,
      hrube: true
    });
  }
  if (up('kamna')) kominek(g, 1.45, yD + 0.7, 0.86, 1.35, q, { R: 0.075 });
  if (up('nadrz')) nadrz(g, -0.55, 0.86, 0.94, 0.25, 1.35, '#8c3b28', q);
  if (up('skrys')) skrys(g, 0.2, 0.36, 0, 1.4, 0.22, 1.5, q);
  if (up('pluh') && !V) pluh(g, 4.96, 0.12, 1.42, 0.7, 0.5, q, { zad: 0.14 });
  g.pop();
  for (const x of [xF, ...XR]) {
    const zad = x < 0;
    tyc(g, [x, R, -0.8, x, R, 0.8], 0.075, '#2b2825', { seg: 5 });
    for (const s of [1, -1]) {
      if (V) {
        g.at(x, R - 0.08, s * 0.8, g => (s < 0 && g.ry(PI), naboj(g, 0.2, q)));
        if (x !== XR[1]) podlozka(g, r, x * 0.88, s * 0.42, 0.52, q);
        continue;
      }
      g.push()
        .t(x, R, s * (zad ? 0.92 : 0.98))
        .ry(zad ? 0 : -0.16);
      if (s < 0) g.ry(PI);
      kolo(g, R, zad ? 0.52 : 0.28, lak(q.zle && s < 0 ? '#6b4a34' : '#8d8a7c', q, { bl: 0, k: 0.8, s: x }), {
        seg: zad ? 10 : 12,
        drap: true,
        dvoj: zad,
        retez: up('pluh') && x === XR[0],
        k: 0.56
      });
      g.pop();
    }
  }
}

/** Blatník motorky: pruh nad kolem od úhlu a0 k a1 (0 = vpřed), se stočenými kraji. */
function blatnicek(g: GB, x: number, y: number, z: number, R: number, w: number, a0: number, a1: number, c: CF, n = 8) {
  const Q = [
    [-w / 2, -0.045],
    [-w * 0.36, 0],
    [w * 0.36, 0],
    [w / 2, -0.045]
  ];
  patch(
    g,
    n,
    3,
    (u, v) => {
      const a = lp(a0, a1, u),
        [s, d] = Q[Math.round(v * 3)];
      return [x + Math.cos(a) * (R + d), y + Math.sin(a) * (R + d), z + s];
    },
    c,
    { both: false }
  );
}
/** Kolo motorky: pneumatika, ráfek, paprsky, buben. */
function kolecko(g: GB, R: number, w: number, c: CF, q: Stav, o: { retez?: boolean; seg?: number } = {}) {
  const n = o.seg ?? 14;
  for (const s of [1, -1]) {
    g.push();
    if (s < 0) g.ry(PI);
    g.rx(PI / 2);
    latka(g, GUMA, () =>
      rot(g, B2([R, 0, R * 0.97, w * 0.36, R * 0.83, w * 0.5, R * 0.75, w * 0.36]), p => mx(GUM, BLATO, 0.15 + 0.35 * nz(p[0] * 9, p[2] * 9, 3)), {
        seg: n
      })
    );
    rot(g, B2([R * 0.76, w * 0.34, R * 0.68, w * 0.22]), c, { seg: n, e: KOV });
    rot(g, B2([R * 0.34, w * 0.05, R * 0.32, w * 0.5, 0, w * 0.55]), lak('#7b7870', q, { bl: 0 }), { seg: 8, e: KOV });
    g.pop();
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    cara(
      g,
      [Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, w * 0.2, Math.cos(a + 0.25) * R * 0.72, Math.sin(a + 0.25) * R * 0.72, w * 0.2],
      0.014,
      [0, 0, 1],
      '#8f8c83'
    );
    cara(
      g,
      [Math.cos(a + 0.25) * R * 0.72, Math.sin(a + 0.25) * R * 0.72, -w * 0.2, Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, -w * 0.2],
      0.014,
      [0, 0, -1],
      '#8f8c83'
    );
  }
  if (o.retez)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2,
        T: V3 = [Math.cos(a), Math.sin(a), 0];
      tyc(
        g,
        [T[0] * R * 0.8, T[1] * R * 0.8, -w * 0.58, T[0] * (R + 0.012), T[1] * (R + 0.012), 0, T[0] * R * 0.8, T[1] * R * 0.8, w * 0.58],
        0.014,
        '#9a968c',
        { seg: 3, e: KOV }
      );
    }
}

/** Motorka s ležatým dvouválcem a sajdkárou po pravé straně. */
function ural(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    xF = 0.76,
    xR = -0.72,
    R = 0.34,
    M = -0.44,
    S = 0.34,
    P = lak('#667046', q, { bl: 0.35, f: 4 }),
    PM = lak('#667046', q, { bl: 0, f: 4 }),
    Kr = lak('#cdbf94', q, { bl: 0, f: 4, k: 0.8 }),
    T = lak('#2b2926', q, { bl: 0, k: 0.7, f: 5 }),
    al = lak('#a09d93', q, { bl: 0, k: 0.45, f: 6 }),
    kuze = platno('#3c2a20', q),
    n = drev('#87683f', q);
  g.push();
  if (V) g.t(0, 0.02, 0).rx(-0.05);
  // ——— motorka ———
  g.push().t(0, 0, M);
  for (const s of [1, -1]) {
    tyc(g, [0.47, 0.9, s * 0.04, 0.34, 0.42, s * 0.13, 0.2, 0.26, s * 0.14, -0.34, 0.26, s * 0.14, xR, R, s * 0.13], 0.022, T, { seg: 5 });
    tyc(g, [0.47, 0.84, s * 0.03, -0.1, 0.66, s * 0.1, -0.5, 0.62, s * 0.12, xR, R + 0.02, s * 0.12], 0.018, T, { seg: 4 });
    // vidlice
    if (!(V && s > 0)) tyc(g, [0.5, 0.98, s * 0.095, xF, R, s * 0.095], [0.026, 0.034], s > 0 ? al : T, { seg: 6 });
  }
  // motor, převodovka, ležaté válce s žebry, výfuky
  dil(g, 0.1, 0.27, 0, 0.36, 0.3, 0.24, al, { b: 0.06, e: KOV * 0.6 });
  dil(g, -0.2, 0.3, 0, 0.26, 0.24, 0.2, al, { b: 0.05, e: KOV * 0.6 });
  g.at(0.1, 0.57, 0, g => rot(g, B2([0.075, 0, 0.075, 0.09, 0, 0.11]), T, { seg: 8 }));
  for (const s of [1, -1]) {
    if (V && s < 0) continue;
    g.push()
      .t(0.12, 0.43, s * 0.11)
      .rx((s * PI) / 2);
    rot(
      g,
      B2([0.07, 0, 0.105, 0.03, 0.08, 0.05, 0.108, 0.075, 0.08, 0.1, 0.108, 0.125, 0.08, 0.15, 0.108, 0.175, 0.1, 0.21, 0.085, 0.27, 0, 0.275]),
      (p, u, v) => dk(al(p), Math.round(v * 10) % 2 ? 1.08 : 0.62),
      { seg: 9, e: KOV }
    );
    g.pop();
    had(g, [0.2, 0.42, s * 0.3, 0.33, 0.36, s * 0.27, 0.24, 0.22, s * 0.21, -0.2, 0.2, s * 0.22, -0.55, 0.22, s * 0.23], 6, 0.022, '#7a5d44', {
      seg: 5,
      e: KOV
    });
    pipe(
      g,
      B3([-0.42, 0.21, s * 0.225, -0.52, 0.215, s * 0.23, -0.95, 0.25, s * 0.235, -1.06, 0.26, s * 0.235]),
      [0.022, 0.042, 0.046, 0.02],
      '#7a5d44',
      { seg: 6, e: KOV }
    );
  }
  // nádrž s krémovým bokem, sedla na pružinách, nosič
  g.push().t(0.2, 0.79, 0);
  blob(g, 0.31, 0.135, 0.165, (p, u, v) => (V ? PM(p) : Math.abs(p[2]) > 0.09 && p[1] > -0.07 && p[1] < 0.075 && p[0] > -0.2 ? Kr(p) : PM(p)), {
    seg: 14,
    n: 8,
    pow: 0.82
  });
  g.at(0.04, 0.128, 0, g => rot(g, B2([0.045, 0, 0.042, 0.022, 0, 0.026]), al, { seg: 7, e: KOV }));
  g.pop();
  latka(g, PLACHTA, () => {
    if (!V) (g.push().t(-0.26, 0.8, 0).rz(-0.06), blob(g, 0.19, 0.055, 0.16, kuze, { seg: 9, n: 4, pow: 0.75 }), g.pop());
    (g.push().t(-0.7, 0.86, 0), blob(g, 0.17, 0.05, 0.14, kuze, { seg: 9, n: 4, pow: 0.75 }), g.pop());
  });
  for (const [x, y] of [
    [-0.3, 0.6],
    [-0.68, 0.64]
  ])
    for (const z of [-0.08, 0.08]) tyc(g, [x, y, z, x - 0.02, y + 0.2, z], 0.018, al, { seg: 4, e: KOV });
  // blatníky, světla, řídítka
  blatnicek(g, xR, R, 0, R + 0.05, 0.19, 0.35, 3.5, p => (p[0] < xR - 0.32 ? Kr(p) : P(p)), 9);
  tyc(g, [xR + 0.1, 0.62, 0.1, xR - 0.3, 0.62, 0.11, xR - 0.36, 0.6, 0], 0.012, T, { seg: 4 });
  svetylko(g, xR - 0.38, 0.5, 0, 0.06, 0.07, '#a02a20', q.on, -1, 0.04);
  if (!V) blatnicek(g, xF, R, 0, R + 0.05, 0.17, -0.15, 2.7, p => (p[0] > xF + 0.3 ? Kr(p) : P(p)), 8);
  g.push()
    .t(0.54, 0.94, 0)
    .rz(PI / 2 - 0.05);
  rot(g, B2([0.112, -0.09, 0.118, -0.04, 0.1, 0.06, 0.05, 0.13, 0, 0.14]), PM, { seg: 10 });
  g.pop();
  reflektor(g, 0.625, 0.945, 0, 0.1, q, { pryc: V || (q.zle && r.ch(0.5)), kruh: al, hl: 0.02, seg: 12 });
  g.push()
    .t(0.44, 1.0, 0)
    .ry(V ? 0.45 : 0.08);
  had(g, [-0.17, 0.05, -0.37, -0.05, 0.07, -0.24, 0.02, 0.0, 0, -0.05, 0.07, 0.24, -0.17, 0.05, 0.37], 8, 0.015, al, { seg: 5, e: KOV });
  for (const s of [1, -1]) {
    tyc(g, [-0.18, 0.049, s * 0.385, -0.1, 0.06, s * 0.29], 0.024, GUM, { seg: 5, cap: true });
    if (!q.zle) {
      tyc(g, [-0.08, 0.07, s * 0.26, -0.06, 0.2, s * 0.32], 0.008, al, { seg: 3 });
      g.push()
        .t(-0.07, 0.22, s * 0.33)
        .ry(-PI / 2);
      disc(g, 0.05, '#7d8a88', { seg: 8, e: -0.7 });
      g.pop();
    }
  }
  g.pop();
  g.pop();
  // ——— sajdkára ———
  g.push().t(0, 0, S);
  for (const x of [0.4, -0.5]) tyc(g, [x, 0.36, M - S + 0.14, x, 0.27, -0.24, x, 0.26, x > 0 ? 0.24 : 0.42, -0.5, 0.33, 0.5], 0.022, T, { seg: 5 });
  tyc(g, [0.52, 0.3, -0.2, 0.58, 0.29, 0.0, 0.52, 0.29, 0.2, -0.85, 0.27, 0.24], 0.02, T, { seg: 5 });
  const vX = 0.55;
  if (!up('korba')) {
    // člun: řezy [x, dno, vršek, půlšířka]
    const Z = [
        [-0.96, 0.44, 0.78, 0.24],
        [-0.86, 0.35, 0.84, 0.275],
        [-0.36, 0.31, 0.87, 0.29],
        [0.3, 0.32, 0.86, 0.285],
        [0.66, 0.4, 0.82, 0.25],
        [0.92, 0.54, 0.75, 0.17],
        [1.03, 0.66, 0.7, 0.06]
      ],
      O = [
        [-1, 1],
        [-1.02, 0.6],
        [-0.92, 0.22],
        [-0.6, 0],
        [0.6, 0],
        [0.92, 0.22],
        [1.02, 0.6],
        [1, 1]
      ],
      B = (p: V3): C3 => (Math.abs(p[1] - 0.68) < 0.06 && p[0] > 0.5 ? Kr(p) : P(p));
    plast(
      g,
      [...Z].map(([x, a, b, w]) => O.map(([u, v]) => [x, lp(a, b, v), u * w] as V3)),
      B,
      { flip: true }
    );
    celo(
      g,
      O.map(([u, v]) => [-0.96, lp(0.44, 0.78, v), u * 0.24] as V3),
      P
    );
    // paluba vpředu a kufr vzadu, vypouklé
    const pal = (I: number[], h: number) =>
      patch(
        g,
        4,
        I.length - 1,
        (u, v) => {
          const [x, , b, w] = Z[I[Math.round(v * (I.length - 1))]],
            z = lp(-1, 1, u);
          return [x, b + h * (1 - z * z) * (w / 0.28), z * w];
        },
        B
      );
    pal([3, 4, 5, 6], 0.045);
    pal([0, 1, 2], 0.05);
    cara(g, [-0.8, 0.9, -0.2, -0.8, 0.9, 0.2], 0.014, [0, 1, 0], '#191614');
    // kokpit: tma, lem, opěradlo, větrný štítek
    q4(g, [-0.34, 0.5, 0.27], [0.3, 0.5, 0.27], [0.3, 0.5, -0.27], [-0.34, 0.5, -0.27], TMA);
    tyc(
      g,
      [-0.35, 0.89, 0, -0.35, 0.88, 0.27, 0.27, 0.875, 0.27, 0.32, 0.9, 0, 0.27, 0.875, -0.27, -0.35, 0.88, -0.27, -0.35, 0.89, 0],
      0.022,
      '#2c211a',
      { seg: 5 }
    );
    if (!V && !up('kulomet') && !up('pancir')) {
      sklo(g, r, [0.44, 0.89, 0.24, 0.44, 0.89, -0.24, 0.3, 1.1, -0.17, 0.3, 1.1, 0.17], { e: -0.1 });
      tyc(g, [0.44, 0.89, 0.24, 0.3, 1.1, 0.17, 0.3, 1.1, -0.17, 0.44, 0.89, -0.24], 0.011, al, { seg: 3, e: KOV });
    }
    if (q.nak > 0) {
      pytel(g, -0.02, 0.62, 0.0, 0.5, 0.36, 0.44, '#a08a62', q, 0.1);
      if (q.nak > 0.3) bedna(g, -0.68, 0.88, 0, 0.42, 0.26, 0.42, '#8a7450', q, 0.05);
      if (q.nak > 0.65)
        (kufr(g, -0.68, 1.14, 0, 0.42, 0.15, 0.32, '#6b3a28', q, -0.1), pytel(g, 0.02, 0.9, -0.02, 0.36, 0.24, 0.34, '#7c7862', q, 0.5));
      if (q.nak > 0.3) provaz(g, -0.68, 0.27, 0.86, (x, z) => (Math.abs(z) < 0.2 ? (q.nak > 0.65 ? 1.3 : 1.15) : 0.8));
    } else
      latka(
        g,
        PLACHTA,
        () => (
          dil(g, -0.24, 0.52, 0, 0.1, 0.34, 0.46, '#3c2a20', { b: 0.03, rz: 0.15 }),
          dil(g, 0.0, 0.5, 0, 0.4, 0.12, 0.46, '#3c2a20', { b: 0.03 })
        )
      );
  } else {
    // místo člunu prkenná korbička
    latka(g, DREVO, () => dil(g, -0.12, 0.38, 0, 2.02, 0.05, 0.68, n, { rovny: true, dno: true }));
    ohrada(g, -1.13, 0.89, 0.33, 0.43, 0.4, 3, n, { sl: 4, tl: 0.03, sp: 0.6 });
    if (!V) naklad(g, r, q, -1.08, 0.84, -0.3, 0.3, 0.44, 2, { krok: 0.32, h: 0.3, kufry: true, nak: Math.max(0.3, q.nak * 0.9) });
  }
  // kolo sajdkáry s blatníkem
  blatnicek(g, -0.5, R, 0.5, R + 0.05, 0.19, 0.1, 3.2, p => (p[0] < -0.8 ? Kr(p) : P(p)), 8);
  svetylko(g, -0.17, 0.5, 0.52, 0.05, 0.05, '#d07a30', q.on);
  const yp = up('korba') ? 0.86 : 0.88;
  if (up('kulomet')) g.at(up('korba') ? 0.52 : vX - 0.02, yp, 0, g => kulomet(g, q, { h: 0.18, k: 0.9 }));
  if (up('kamna')) kominek(g, -0.42, up('korba') ? 0.5 : 0.84, up('korba') ? -0.24 : 0.2, up('korba') ? 0.95 : 0.6, q, { R: 0.045 });
  if (up('radio')) antena(g, -0.92, up('korba') ? 0.82 : 0.8, -0.2, 1.5);
  if (up('nadrz')) {
    for (const x of [-0.02, 0.3]) kanystr(g, x, 0.42, 0.42, '#8c3b28', q, { k: 0.78 });
    lat(g, [-0.2, 0.62, 0.49, 0.48, 0.62, 0.49], 0.012, 0.03, '#26221e', { cap: false });
    dil(g, 0.14, 0.39, 0.42, 0.66, 0.03, 0.17, TM, { rovny: true });
  }
  if (up('pancir')) {
    const z = 0.385;
    if (!up('nadrz')) pancir(g, [-0.36, 0.42, z, 0.62, 0.42, z, 0.62, 0.86, z, -0.36, 0.86, z], q, { ny: 4 });
    pancir(g, [0.62, 0.82, 0.38, 0.62, 0.82, -0.36, 0.42, 1.24, -0.34, 0.42, 1.24, 0.36], q, { pr: [0.18, 0.5, 0.82, 0.68], ny: 3 });
    // štít před řídítky
    pancir(g, [0.7, 0.86, M - S + 0.32, 0.7, 0.86, M - S - 0.32, 0.5, 1.32, M - S - 0.28, 0.5, 1.32, M - S + 0.28], q, {
      pr: [0.2, 0.6, 0.8, 0.76],
      ny: 3
    });
  }
  if (up('skrys')) skrys(g, 0.05, 0.13, 0, 0.8, 0.13, 0.4, q);
  g.pop();
  if (up('pluh') && !V) pluh(g, 1.47, 0.06, 0.9, 0.34, 0.3, q, { zad: 0.12 });
  g.pop();
  // kola, u vraku špalky a jedno opřené
  const kol: number[][] = [
    [xF, M, 1],
    [xR, M, 0],
    [-0.5, S + 0.5, 0]
  ];
  if (V) {
    podlozka(g, r, 0.1, M, 0.2, q);
    podlozka(g, r, -0.35, S + 0.1, 0.22, q);
    podlozka(g, r, 0.55, S, 0.26, q);
    g.push()
      .t(-1.14, 0.09, 0.42)
      .rx(-PI / 2 + 0.22);
    kolecko(g, R, 0.115, lak('#7d7a70', q, { bl: 0 }), q);
    g.pop();
  } else
    for (const [x, z, p] of kol) {
      g.push()
        .t(x, R, z)
        .ry(p ? 0.08 : 0);
      kolecko(g, R, 0.115, lak('#8f8c80', q, { bl: 0, k: 0.8 }), q, { retez: up('pluh') && !p });
      g.pop();
    }
}

/** Drátěné kolo bicyklu; osm = zkroucené do osmičky. */
function drat(g: GB, R: number, osm = 0) {
  const n = 20,
    F = (k: number, i: number): V3 => {
      const a = (i / n) * TAU;
      return [Math.cos(a) * k, Math.sin(a) * k, osm * Math.sin(a * 2) * (k / R)];
    };
  latka(g, GUMA, () =>
    tyc(g, Array.from({ length: n + 1 }, (_, i) => F(R - 0.022, i)).flat(), 0.024, p => mx(GUM, BLATO, 0.4 * nz(p[0] * 9, p[1] * 9)), { seg: 5 })
  );
  patch(g, n, 1, (u, v) => add(F(R - 0.045 - v * 0.022, Math.round(u * n)), [0, 0, 0.012]), '#a6a298', {
    wrap: true,
    flip: true,
    both: true,
    e: KOV
  });
  for (let i = 0; i < 10; i++) tyc(g, [...F(0.02, i * 2), ...F(R - 0.05, i * 2 + 1)], 0.0055, '#a6a298', { seg: 3, e: KOV });
  valec(g, [0, 0, -0.05], [0, 0, 0.05], 0.024, OCEL, 6, { e: KOV });
}
/** Těžké dámské kolo s nosičem, bednou a červeným hadrem na tyčce. */
function kolo_(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    R = 0.345,
    xF = 0.56,
    xR = -0.52,
    P = lak('#4f7c72', q, { bl: 0, f: 5 }),
    B = lak('#bfb289', q, { bl: 0, f: 5, k: 0.8 }),
    ch = lak('#a8a499', q, { bl: 0, f: 6, k: 0.8 }),
    kor = q.up('korba'),
    n = drev('#8d6f45', q);
  g.push();
  // vrak leží na boku ve sněhu
  if (V) g.t(0, 0.09, -0.61).rx(1.42).rz(0.06);
  else g.rx(0.05);
  // rám: hlava, dvě dolů prohnuté trubky, sedlová trubka, zadní stavba
  had(g, [0.36, 0.79, 0, 0.27, 0.5, 0, 0.1, 0.33, 0, -0.06, 0.28, 0], 7, 0.021, P, { seg: 6 });
  had(g, [0.345, 0.86, 0, 0.23, 0.6, 0, 0.04, 0.46, 0, -0.13, 0.44, 0], 7, 0.017, P, { seg: 6 });
  tyc(g, [0.325, 0.94, 0, 0.385, 0.74, 0], 0.028, P, { seg: 7, cap: true });
  tyc(g, [-0.06, 0.28, 0, -0.2, 0.82, 0], 0.02, P, { seg: 6 });
  for (const s of [1, -1]) {
    tyc(g, [-0.06, 0.28, s * 0.03, xR, R, s * 0.06, -0.185, 0.72, s * 0.03], 0.012, P, { seg: 5 });
    tyc(g, [0.385, 0.74, s * 0.05, 0.43, 0.6, s * 0.055, xF, R, s * 0.055], 0.014, P, { seg: 5 });
  }
  // sedlo, řídítka, zvonek, lampa
  if (!V) {
    latka(g, PLACHTA, () => {
      g.push().t(-0.22, 0.89, 0).rz(0.05);
      blob(g, 0.15, 0.035, 0.11, p => dk('#5a3524', 0.8 + 0.4 * nz(p[0] * 9, p[2] * 9)), { seg: 9, n: 4, pow: 0.8 });
      g.pop();
    });
    for (const s of [1, -1]) g.at(-0.29, 0.8, s * 0.055, g => rot(g, B2([0.02, 0, 0.026, 0.03, 0.02, 0.06]), ch, { seg: 6, e: KOV }));
  }
  g.push()
    .t(0.325, 0.95, 0)
    .ry(V ? -1.2 : 0.12);
  tyc(g, [0, -0.02, 0, -0.01, 0.09, 0], 0.015, ch, { seg: 5, e: KOV });
  had(
    g,
    [-0.24, 0.05, -0.27, -0.1, 0.07, -0.27, 0.03, 0.1, -0.13, 0.02, 0.09, 0, 0.03, 0.1, 0.13, -0.1, 0.07, 0.27, -0.24, 0.05, 0.27],
    12,
    0.013,
    ch,
    { seg: 5, e: KOV }
  );
  for (const s of [1, -1]) tyc(g, [-0.13, 0.066, s * 0.27, -0.25, 0.048, s * 0.27], 0.02, '#3a2a20', { seg: 6, cap: true });
  g.at(0.0, 0.11, 0.1, g => rot(g, B2([0.034, 0, 0.032, 0.02, 0, 0.034]), ch, { seg: 7, e: KOV }));
  if (!V) {
    tyc(g, [-0.01, -0.05, 0, 0.05, -0.045, 0, 0.09, -0.005, 0], 0.013, ch, { seg: 5, e: KOV });
    g.push()
      .t(0.11, 0.0, 0)
      .rz(PI / 2);
    rot(g, B2([0.055, -0.02, 0.05, 0.03, 0, 0.07]), ch, { seg: 8, e: KOV });
    g.pop();
    reflektor(g, 0.135, 0.0, 0, 0.05, q, { kruh: ch, hl: 0.02, seg: 10 });
  }
  g.pop();
  // blatníky, kryt řetězu, kliky, stojan, pumpa
  if (!V) blatnicek(g, xF, R, 0, R + 0.035, 0.07, 0.5, 2.75, B, 8);
  blatnicek(g, xR, R, 0, R + 0.035, 0.07, 0.3, 3.35, B, 9);
  ext(g, B2([-0.02, 0.37, 0.07, 0.31, 0.06, 0.2, -0.04, 0.17, xR - 0.03, 0.3, xR - 0.03, 0.375, -0.3, 0.375]), 0.02, P, P, {});
  for (const s of [1, -1]) {
    const a = 0.7,
      x = -0.06 + Math.cos(a) * 0.17 * s,
      y = 0.28 - Math.sin(a) * 0.17 * s;
    tyc(g, [-0.06, 0.28, s * 0.045, x, y, s * 0.06], 0.012, ch, { seg: 4, e: KOV });
    dil(g, x, y - 0.012, s * 0.115, 0.08, 0.025, 0.09, GUM, { rovny: true });
  }
  if (!V) tyc(g, [-0.2, 0.26, -0.06, -0.26, 0.0, -0.2], 0.012, ch, { seg: 4 });
  // nosič, červený hadr na tyčce, koncové světlo
  for (const s of [1, -1]) {
    lat(g, [-0.24, 0.73, s * 0.08, -0.86, 0.73, s * 0.08], 0.014, 0.014, ch, { cap: false });
    tyc(g, [-0.72, 0.73, s * 0.08, xR, R, s * 0.075], 0.008, ch, { seg: 3 });
  }
  for (const x of [-0.34, -0.5, -0.66, -0.84]) lat(g, [x, 0.73, -0.08, x, 0.73, 0.08], 0.014, 0.012, ch, { cap: false });
  // koncové světlo sedí na blatníku
  tyc(g, [-0.79, 0.6, 0, -0.85, 0.575, 0], 0.016, ch, { seg: 5 });
  svetylko(g, -0.853, 0.572, 0, 0.055, 0.06, '#a02a20', q.on, -1);
  if (!V) {
    tyc(g, [-0.87, 0.6, -0.1, -0.9, 1.36, -0.13], 0.008, ch, { seg: 4 });
    latka(g, PLACHTA, () =>
      patch(
        g,
        3,
        2,
        (u, v) => [-0.9 - 0.03 * u + 0.004 * v, 1.13 + v * 0.22 * (1 - u * 0.5) - u * 0.07, -0.13 + 0.04 * Math.sin(u * 5) + u * 0.24],
        platno('#b23a2a', q),
        { both: true }
      )
    );
  }
  // bedna na nosiči
  const L = kor ? 0.56 : 0.46,
    bx = kor ? -0.62 : -0.6;
  if (!V) {
    latka(g, DREVO, () => dil(g, bx, 0.745, 0, L, 0.02, 0.38, n, { rovny: true, dno: true }));
    ohrada(g, bx - L / 2, bx + L / 2, 0.19, 0.765, kor ? 0.3 : 0.22, kor ? 3 : 2, n, { sl: 2, tl: 0.02, sp: 0.4, ks: '#6b5436' });
    if (q.nak > 0) {
      pytel(g, bx - 0.02, 0.77, 0, L * 0.8, 0.2 + 0.14 * q.nak, 0.32, '#a08a62', q, 0.1);
      if (q.nak > 0.5)
        latka(g, PLACHTA, () =>
          tyc(g, [bx - 0.04, 1.0 + 0.1 * q.nak, -0.22, bx - 0.04, 1.01 + 0.1 * q.nak, 0.22], 0.065, platno('#5d6146', q), { seg: 8, cap: true })
        );
      tyc(g, [bx, 0.8, 0.2, bx, 1.0 + 0.14 * q.nak, 0.12, bx, 1.02 + 0.14 * q.nak, -0.12, bx, 0.8, -0.2], 0.009, '#b39a68', { seg: 3 });
    }
  }
  if (kor && !V) {
    // přední nosič s bednou a brašny po stranách
    for (const s of [1, -1]) {
      tyc(g, [xF + 0.02, R + 0.02, s * 0.07, xF + 0.08, 0.78, s * 0.1], 0.009, ch, { seg: 3 });
      latka(g, PLACHTA, () => {
        const c = platno('#6b6a48', q);
        dil(g, xR - 0.08, 0.36, s * 0.16, 0.4, 0.34, 0.13, c, { b: 0.035 });
        dil(g, xR - 0.08, 0.6, s * 0.165, 0.41, 0.11, 0.15, p => dk(c(p), 0.8), { b: 0.02 });
      });
    }
    ohrada(g, xF - 0.1, xF + 0.32, 0.17, 0.79, 0.2, 2, n, { sl: 2, tl: 0.02, sp: 0.4, ks: '#6b5436' });
    latka(g, DREVO, () => dil(g, xF + 0.11, 0.775, 0, 0.42, 0.02, 0.34, n, { rovny: true, dno: true }));
    if (q.nak > 0) pytel(g, xF + 0.11, 0.8, 0, 0.36, 0.24, 0.28, '#7c7862', q, 0.2);
  }
  if (!V) {
    g.push().t(xF, R, 0).ry(0.12);
    drat(g, R);
    g.pop();
    g.at(xR, R, 0, g => drat(g, R));
  }
  g.pop();
  if (V) {
    // zkroucené kolo a rozbitá bedna opodál
    g.push().t(0.62, 0.1, 0.1).rx(-1.3).rz(0.4);
    drat(g, R, 0.055);
    g.pop();
    latka(g, DREVO, () => {
      const w = drev('#6f5636', q);
      g.push().t(-0.6, 0.01, 0.31).ry(0.2);
      for (const z of [-0.062, 0.058]) dil(g, z * 0.7, 0, z, 0.46, 0.022, 0.105, w, { rovny: true });
      for (const x of [-0.17, 0.15]) dil(g, x, 0.022, 0, 0.045, 0.022, 0.25, dk('#6f5636', 0.72), { rovny: true });
      g.pop();
      dil(g, -0.12, 0, 0.4, 0.38, 0.022, 0.095, w, { rovny: true, ry: -0.3 });
    });
  }
}

/** Psí sáně: březové saně s opěradlem, náklad pod plachtou v provazech, červená deka navrch. */
function sane(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    n = drev('#ab9164', q, 0, 0.4),
    n2 = drev('#8a6f48', q, 0, 0.5),
    prov = '#c0a878',
    kor = q.up('korba'),
    hz = 0.27,
    yL = 0.31;
  g.push();
  if (V) g.t(0, 0.02, 0).rx(0.16).rz(-0.05);
  latka(g, DREVO, () => {
    for (const s of [1, -1]) {
      const zl = V && s > 0;
      // skluznice s ohnutou špičkou, okovaná
      const S = B3(
        zl
          ? [-1.42, 0.05, 0, -0.4, 0.03, 0, 0.35, 0.03, 0]
          : [-1.42, 0.06, 0, -1.0, 0.03, 0, 0.0, 0.03, 0, 0.72, 0.035, 0, 0.98, 0.09, 0, 1.17, 0.21, 0, 1.24, 0.36, 0, 1.18, 0.46, 0]
      );
      for (let i = 0; i < S.length - 1; i++) {
        lat(g, [S[i][0], S[i][1], s * (hz + 0.05), S[i + 1][0], S[i + 1][1], s * (hz + 0.05)], 0.06, 0.034, n, {
          cap: i === 0 || i === S.length - 2,
          n: i > 0 && i < 3 ? 2 : 1
        });
        if (i < 4)
          lat(g, [S[i][0], S[i][1] - 0.022, s * (hz + 0.05), S[i + 1][0], S[i + 1][1] - 0.022, s * (hz + 0.05)], 0.045, 0.012, OCEL, {
            cap: false,
            e: KOV
          });
      }
      // sloupky a madla stoupající dozadu k opěradlu
      const M = (x: number): number => lp(0.36, 0.98, sst(0.75, -1.25, x));
      for (const x of [0.72, 0.2, -0.36, -0.92]) {
        if (zl && x > 0.1) continue;
        lat(g, [x, 0.04, s * (hz + 0.05), x - 0.03, M(x), s * (hz + 0.02)], 0.032, 0.04, n, { cap: false });
        // ovazy
        dil(g, x - 0.015, yL - 0.03, s * (hz + 0.035), 0.06, 0.07, 0.055, prov, { rovny: true });
      }
      const X = zl ? [0.05, -0.4, -0.9, -1.22] : [0.95, 0.5, 0.05, -0.4, -0.9, -1.22];
      for (let i = 0; i < X.length - 1; i++)
        lat(g, [X[i], M(X[i]), s * (hz + 0.02), X[i + 1], M(X[i + 1]), s * (hz + 0.02)], 0.03, 0.036, n, { cap: i === 0 });
      if (!(V && s < 0)) tyc(g, [-1.2, 0.05, s * (hz + 0.05), -1.22, 0.98, s * (hz + 0.02)], 0.02, n, { seg: 5 });
      // stupačka
      dil(g, -1.24, 0.045, s * (hz + 0.05), 0.32, 0.02, 0.075, GUM, { rovny: true });
    }
    // opěradlo do oblouku, brzdný hřeben
    if (!V) had(g, [-1.22, 0.96, hz + 0.02, -1.25, 1.06, 0.2, -1.26, 1.1, 0, -1.25, 1.06, -0.2, -1.22, 0.96, -hz - 0.02], 8, 0.021, n, { seg: 6 });
    lat(g, [-1.22, 0.62, -hz, -1.22, 0.62, hz], 0.03, 0.03, n, { cap: false });
    // ložná plocha
    for (let i = 0; i < 6; i++) {
      if (V && (i === 1 || i === 4)) continue;
      const z = lp(-hz + 0.03, hz - 0.03, i / 5);
      lat(g, [-1.15, yL, z, V && i === 2 ? 0.2 : 0.92, yL, z + (V ? 0.03 : 0)], 0.075, 0.018, i % 2 ? n2 : n, { n: 3 });
    }
    for (const x of [-0.92, -0.36, 0.2, 0.72])
      lat(g, [x - 0.02, yL - 0.025, -hz - 0.04, x - 0.02, yL - 0.025, hz + 0.04], 0.045, 0.03, n2, { cap: false });
    // přední oblouk
    if (!V)
      had(
        g,
        [
          0.72,
          0.33,
          hz + 0.05,
          1.12,
          0.42,
          hz + 0.05,
          1.37,
          0.46,
          0.15,
          1.42,
          0.47,
          0,
          1.37,
          0.46,
          -0.15,
          1.12,
          0.42,
          -hz - 0.05,
          0.72,
          0.33,
          -hz - 0.05
        ],
        12,
        0.024,
        n,
        { seg: 6 }
      );
  });
  tyc(g, [-1.3, 0.3, -0.12, -1.34, 0.06, -0.1, -1.34, 0.06, 0.1, -1.3, 0.3, 0.12], 0.012, OCEL, { seg: 4, e: KOV });
  // tažná šňůra
  if (!V) {
    had(
      g,
      [1.42, 0.45, 0, 1.45, 0.2, 0.05, 1.44, 0.03, 0.1, 1.3, 0.015, 0.3, 1.05, 0.015, 0.42, 1.0, 0.015, 0.3, 1.2, 0.02, 0.2, 1.4, 0.015, 0.36],
      14,
      0.012,
      '#a33a2a',
      { seg: 4 }
    );
    g.at(1.42, 0.45, 0, g => rot(g, B2([0.03, -0.02, 0.036, 0, 0.03, 0.02]), OCEL, { seg: 7, e: KOV }));
  }
  // náklad pod plachtou
  const h0 = yL + 0.02;
  if (V) {
    latka(g, PLACHTA, () =>
      patch(
        g,
        6,
        4,
        (u, v) => [lp(-0.9, 0.1, u), h0 + 0.05 + 0.1 * nz(u * 4, v * 3, q.s) - 0.25 * sst(0.6, 1, v), lp(-0.24, 0.44, v)],
        platno('#5b6048', q),
        { both: true, hole: (i, k) => nz(i * 1.7 + q.s, k * 1.9) > 0.7 }
      )
    );
    bedna(g, 0.55, 0.03, 0.12, 0.34, 0.26, 0.3, '#7a6644', q, 0.6);
  } else {
    const k = q.nak,
      H = kor ? 0.2 : 0,
      a = -1.08,
      b = 0.8;
    if (kor) {
      ohrada(g, a, b + 0.06, hz + 0.045, h0, 0.36, 3, n2, { sl: 4, tl: 0.02, sp: 0.5, ks: '#4a4138' });
    }
    if (k > 0) {
      const top = h0 + 0.16 + 0.42 * k + H,
        s = q.s,
        c = platno('#66705a', q),
        Y = (u: number, v: number) => {
          const z = Math.abs(v * 2 - 1),
            e = sst(0, 0.16, u) * sst(1, 0.86, u);
          return lp(
            h0 + H * 1.2,
            top + 0.1 * (nz(u * 4 + s, v * 2) - 0.5) + 0.07 * Math.sin(u * 7 + s) - 0.1 * u,
            (1 - z ** 3.4) * (0.25 + 0.75 * e)
          );
        },
        W = kor ? hz - 0.01 : hz + 0.02,
        F = (u: number, v: number, d = 0): V3 => {
          const z = v * 2 - 1;
          return [lp(a, b, u), Y(u, v) + d, -(W + 0.03 * Math.sin(u * 9 + s) * Math.abs(z)) * Math.sign(z) * Math.abs(z) ** 0.75];
        };
      latka(g, PLACHTA, () =>
        patch(
          g,
          12,
          9,
          (u, v) => F(u, v),
          p => dk(mx(c(p), '#3a3a2e', 0.4 * sst(0.5, 0.8, nz(p[0] * 3 + s, p[1] * 5, p[2] * 4))), lp(0.62, 1.1, sst(h0, top, p[1])))
        )
      );
      const V7 = [0, 0.05, 0.16, 0.34, 0.5, 0.66, 0.84, 0.95, 1];
      for (const u of [0.14, 0.38, 0.62, 0.86])
        tyc(
          g,
          V7.flatMap(v => F(u, v, 0.012)),
          0.011,
          prov,
          { seg: 3 }
        );
      for (let i = 0; i < 3; i++)
        for (const s2 of [0, 1])
          tyc(
            g,
            [0, 0.33, 0.66, 1].flatMap(t => F(0.14 + i * 0.24 + t * 0.24, lp(s2 ? 0.2 : 0.8, s2 ? 0.8 : 0.2, t), 0.014)),
            0.009,
            prov,
            { seg: 3 }
          );
      // srolovaná červená deka a sekera
      const u = 0.24,
        y = Y(u, 0.5);
      latka(g, PLACHTA, () => {
        const R2 = 0.085,
          x = lp(a, b, u);
        tyc(
          g,
          [x, y + R2 * 0.8, -0.24, x, y + R2 * 0.8, 0.24],
          R2,
          p => (Math.abs(Math.abs(p[2]) - 0.17) < 0.04 ? C('#d8c89c') : bar(platno('#a83427', q), p)),
          { seg: 9, cap: true }
        );
        for (const z of [-0.09, 0.09])
          tyc(g, [x + 0.09, y, z, x + 0.05, y + 0.17, z, x - 0.05, y + 0.17, z, x - 0.09, y, z], 0.01, '#3a2a1e', { seg: 3 });
      });
      if (k > 0.4) {
        tyc(g, [...F(0.5, 0.72, 0.03), ...F(0.86, 0.66, 0.03)], 0.014, n, { seg: 4 });
        const A = F(0.87, 0.66, 0.03);
        dil(g, A[0], A[1] - 0.01, A[2] - 0.05, 0.05, 0.02, 0.15, '#8f8c83', { rovny: true, e: KOV });
      }
    }
  }
  // lucerna na opěradle
  if (!V) {
    g.push().t(-1.27, 0.78, 0.2);
    tyc(g, [0, 0.29, 0, 0, 0.2, 0], 0.006, OCEL, { seg: 3 });
    rot(g, B2([0.05, 0, 0.052, 0.03, 0.035, 0.035]), '#4b4a44', { seg: 7, e: KOV });
    rot(g, B2([0.034, 0.03, 0.046, 0.075, 0.034, 0.125]), q.on ? zar('#ffc060', 1.3)[0] : '#8a9088', {
      seg: 7,
      e: q.on ? zar('#ffc060', 1.3)[1] : -0.7
    });
    rot(g, B2([0.04, 0.125, 0.05, 0.13, 0.022, 0.17, 0, 0.18]), '#4b4a44', { seg: 7, e: KOV });
    g.pop();
  }
  g.pop();
}

/** Rotační těleso podél osy X: profil [poloměr, posun ve směru +X] od bodu x,y,z; barva se bere z polohy na vozidle. */
const rotX = (g: GB, x: number, y: number, z: number, P: number[], c: CF, seg = 14, o: { e?: number; flat?: boolean } = {}) => {
  g.push()
    .t(x, y, z)
    .rz(-PI / 2);
  rot(g, B2(P), typeof c === 'function' ? p => c([x + p[1], y - p[0], z + p[2]], 0, 0) : c, { seg, e: o.e, flat: o.flat });
  g.pop();
};
/** Železniční kolo s okolkem v rovině XY, líc k +Z: lou = počet loukotí (0 = plné), prot = protizávaží. */
function zelkolo(g: GB, R: number, c: CF, o: { lou?: number; prot?: number; seg?: number } = {}) {
  const seg = o.seg ?? 16,
    bila = '#b9b3a4';
  g.push().rx(PI / 2);
  rot(
    g,
    B2([R + 0.045, -0.07, R + 0.045, -0.035, R, -0.03, R, 0.06, R * 0.9, 0.06, R * 0.88, 0.02]),
    (p, u, v) => (v > 0.55 && v < 0.85 ? C(bila) : v < 0.55 ? C('#6e6a62') : dk(bar(c, p), 0.8)),
    { seg, e: KOV * 0.7 }
  );
  if (!o.lou) rot(g, B2([R * 0.9, 0.025, R * 0.6, 0.0, R * 0.3, 0.03, R * 0.26, 0.1, 0, 0.11]), c, { seg });
  else rot(g, B2([R * 0.24, -0.04, R * 0.23, 0.09, 0, 0.1]), c, { seg: 9 });
  g.pop();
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
function kolejX(g: GB, r: Rng, x0: number, x1: number, q: Stav) {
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
function strecha(g: GB, x0: number, x1: number, hz: number, y: number, h: number, c: CF) {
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
function zebrikX(g: GB, x: number, z: number, y0: number, y1: number, w: number, n: number, c: CF) {
  for (const s of [-1, 1]) lat(g, [x, y0, z + (s * w) / 2, x, y1, z + (s * w) / 2], 0.035, 0.035, c, { cap: false });
  for (let i = 0; i < n; i++)
    lat(g, [x, lp(y0, y1, (i + 0.5) / n), z - w / 2, x, lp(y0, y1, (i + 0.5) / n), z + w / 2], 0.025, 0.025, c, { cap: false });
}
/** Hromada pod plachtou stažená provazy: od x0 k x1, kraje ve výšce y0, hřbet v H, záclona dolů po yd. */
function kupa(g: GB, q: Stav, x0: number, x1: number, hz: number, y0: number, H: number, yd: number, c: Cl) {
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
function prkna(g: GB, x0: number, x1: number, y0: number, y1: number, Z: number, n: number, c: CF, dira?: (i: number) => boolean) {
  for (let i = 0; i < n; i++) {
    if (dira?.(i)) continue;
    const a = lp(x0, x1, i / n) + 0.006,
      b = lp(x0, x1, (i + 1) / n) - 0.006,
      k = 0.82 + 0.34 * nz(i * 2.3, Z * 3 + y0),
      K = (x: number, y: number) => dk(bar(c, [x, y, Z]), k);
    q4(g, [a, y0, Z], [b, y0, Z], [b, y1, Z], [a, y1, Z], K(a, y0), K(b, y0), K(b, y1), K(a, y1), DREVO);
  }
}

/** Parní lokomotiva s tendrem a nízkostěnným vagonem, stojí na kousku vlastní koleje. */
function vlak(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    yK = 0.2,
    P = lak('#46564a', q, { bl: 0, f: 1.1 }),
    CK = lak('#33342f', q, { bl: 0, f: 1.3, k: 0.9, s: 6 }),
    RU = lak('#a23a28', q, { bl: 0, f: 1.5, k: 0.7, s: 2 }),
    KR = lak('#d0c7ac', q, { bl: 0, f: 2, k: 0.7, s: 3 }),
    MO = '#a88442',
    D = lak('#7d4634', q, { bl: 0, f: 1.3, k: 0.5, s: 8 }),
    w = drev('#7a5a3a', q);
  if (!o.bezKoleji) kolejX(g, r, -10.95, 10.75, q);
  // ═══ lokomotiva ═══
  g.push();
  if (V) g.t(0, -0.12, 0.08).rx(-0.03).rz(-0.012);
  let od = g.pos.length;
  const yB = 2.42;
  // rám, čelník s nárazníky
  dil(g, 5.9, 0.86, 0, 8.4, 0.3, 1.1, p => dk(RU(p), 0.7), { rovny: true });
  dil(g, 5.4, 1.1, 0, 7.6, 0.55, 0.9, TMA, { rovny: true, ao: 0 });
  dil(g, 10.02, 0.98, 0, 0.16, 0.42, 2.7, RU, { b: 0.03 });
  for (const s of [1, -1]) {
    q4(
      g,
      [10.112, 1.0, s * 1.33 + (s > 0 ? 0 : 0.26)],
      [10.112, 1.0, s * 1.33 - (s > 0 ? 0.26 : 0)],
      [10.112, 1.38, s * 1.33 - (s > 0 ? 0.26 : 0)],
      [10.112, 1.38, s * 1.33 + (s > 0 ? 0 : 0.26)],
      KR([10, 1, s])
    );
    if (!(V && s > 0)) rotX(g, 10.1, 1.2, s * 0.88, [0.13, 0, 0.1, 0.06, 0.085, 0.3, 0.2, 0.31, 0.215, 0.34, 0, 0.375], CK, 10, { e: KOV * 0.5 });
    // spodní světla
    dil(g, 10.0, 1.4, s * 0.92, 0.14, 0.2, 0.2, CK, { rovny: true });
    reflektor(g, 10.09, 1.52, s * 0.92, 0.11, q, { pryc: V || (q.zle && s < 0), kruh: KR, hl: 0.05 });
  }
  dil(g, 10.18, 1.06, 0, 0.2, 0.24, 0.16, '#4b4742', { rovny: true, e: KOV });
  tyc(g, [10.26, 1.1, 0, 10.36, 0.86, 0, 10.24, 0.72, 0], 0.03, '#4b4742', { seg: 4, e: KOV });
  // kotel, dýmnice, dvířka dýmnice
  const kot = (p: V3): C3 => dk(P(p), lp(0.5, 1.12, sst(1.7, 3.1, p[1])));
  rotX(g, 2.7, yB, 0, [0.77, 0, 0.77, 1.4, 0.77, 2.8, 0.77, 4.2, 0.77, 5.55], kot, 18, { e: -0.1 });
  for (const x of [2.95, 4.15, 5.4, 6.6, 7.85]) rotX(g, x, yB, 0, [0.785, -0.03, 0.785, 0.03], MO, 18, { e: KOV });
  const dy = (p: V3): C3 => dk(CK(p), lp(0.55, 1.15, sst(1.7, 3.1, p[1])));
  rotX(g, 8.25, yB, 0, [0.79, 0, 0.82, 0.03, 0.82, 0.7, 0.82, 1.3, 0.76, 1.36, 0.68, 1.36], dy, 18);
  if (V) {
    // otevřená dýmnice: trubky a saze, víko visí na pantu
    rotX(g, 9.3, yB, 0, [0.7, 0.31, 0.68, 0, 0, 0.0], '#0b0a09', 14);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        R = 0.14 * Math.sqrt(i + 0.6);
      g.push()
        .t(9.32, yB + Math.sin(a) * R, Math.cos(a) * R)
        .ry(PI / 2);
      disc(g, 0.05, '#5b4a3c', { seg: 6, mid: '#0a0908' });
      g.pop();
    }
    g.push().t(9.62, yB, -0.74).ry(2.0).t(0, 0, 0.7);
    rotX(g, 0, 0, 0, [0.7, 0, 0.66, 0.07, 0.4, 0.16, 0, 0.2], CK, 14);
    rotX(g, 0, 0, 0, [0, 0.0, 0.7, -0.004], '#14110f', 14);
    g.pop();
  } else {
    rotX(g, 9.6, yB, 0, [0.7, 0, 0.67, 0.07, 0.42, 0.16, 0, 0.2], dy, 16);
    rotX(g, 9.6, yB, 0, [0.75, -0.04, 0.75, 0.015, 0.69, 0.02], KR, 16);
    for (const y of [-0.3, 0.3]) lat(g, [9.72, yB + y, 0.6, 9.78, yB + y, 0.05], 0.07, 0.03, '#4b4742', { cap: false, up: [1, 0, 0] });
    tyc(g, [9.8, yB, 0, 9.92, yB, 0], 0.035, OCEL, { seg: 6, e: KOV });
    tyc(g, [9.9, yB - 0.16, -0.1, 9.9, yB + 0.16, 0.1], 0.02, OCEL, { seg: 4, e: KOV });
  }
  // číslo na čele a hlavní reflektor nad ním
  g.at(
    9.79,
    yB - 0.62,
    0,
    g => (g.box(0.6, 0.2, 0.02, hx(RU([9, 2, 0])), { ao: 0 }), g.t(0, 0.045, 0.014), napis(g, '417', 0.11, '#d8cfb4')),
    PI / 2
  );
  dil(g, 9.42, yB + 0.8, 0, 0.3, 0.1, 0.24, CK, { rovny: true });
  rotX(g, 9.28, yB + 1.05, 0, [0, 0, 0.17, 0.02, 0.2, 0.1, 0.2, 0.3], CK, 12);
  reflektor(g, 9.58, yB + 1.05, 0, 0.18, q, { pryc: V, kruh: KR, hl: 0.06, seg: 14 });
  // komín, písečník, parojem, pojistky, píšťala
  const ko = (x: number, y: number, Q: number[], c: CF, seg = 14, e = 0) =>
    g.at(x, y, 0, g => rot(g, B2(Q), typeof c === 'function' ? pos(c, x, y, 0) : c, { seg, e }));
  ko(8.85, yB + 0.72, [0.36, 0, 0.27, 0.12, 0.25, 0.5, 0.29, 0.82, 0.36, 0.86, 0.36, 0.95, 0.27, 0.95, 0.24, 0.6], CK);
  ko(8.85, yB + 1.36, [0.25, 0, 0, 0], q.on ? zar('#ff6a20', 0.8)[0] : '#0b0a09', 10, q.on ? zar('#ff6a20', 0.8)[1] : 0);
  ko(6.95, yB + 0.68, [0.46, 0, 0.38, 0.12, 0.38, 0.4, 0.3, 0.55, 0.14, 0.62, 0, 0.64], (p: V3) => dk(P(p), 1.05));
  ko(6.95, yB + 0.82, [0.395, 0, 0.395, 0.07], MO, 14, KOV);
  ko(5.3, yB + 0.68, [0.4, 0, 0.33, 0.1, 0.33, 0.34, 0.2, 0.46, 0, 0.48], P);
  for (const z of [-0.13, 0.13])
    g.at(3.9, yB + 0.72, z, g => rot(g, B2([0.07, 0, 0.06, 0.2, 0.09, 0.22, 0.05, 0.32, 0, 0.32]), MO, { seg: 7, e: KOV }));
  g.at(3.45, yB + 0.74, 0.16, g => rot(g, B2([0.03, 0, 0.03, 0.14, 0.055, 0.16, 0.055, 0.34, 0, 0.36]), MO, { seg: 7, e: KOV }));
  // lávky s bílou hranou, zábradlí, kompresor, vzduchojem, parní trubky
  obe(g, sd => {
    lat(g, [2.8, 1.66, 1.02, 9.0, 1.66, 1.02], 0.76, 0.05, CK, { n: 5 });
    lat(g, [9.0, 1.66, 1.02, 9.72, 1.42, 1.02], 0.76, 0.05, CK, { n: 1 });
    cara(g, [2.8, 1.66, 1.41, 9.0, 1.66, 1.41], 0.075, [0, 0, 1], bar(KR, [5, 1, sd]));
    cara(g, [9.0, 1.66, 1.41, 9.72, 1.42, 1.41], 0.075, [0, 0, 1], bar(KR, [9, 1, sd]));
    tyc(g, [2.8, yB + 0.42, 0.78, 5.2, yB + 0.42, 0.78, 9.3, yB + 0.42, 0.8], 0.022, MO, { seg: 4, e: KOV });
    for (const x of [3.6, 5.2, 6.8, 8.4]) dil(g, x, yB + 0.39, 0.74, 0.04, 0.06, 0.1, MO, { rovny: true, e: KOV });
    tyc(g, [8.5, yB + 0.35, 0.72, 8.45, yB - 0.2, 0.95, 8.4, 1.35, 1.02], 0.11, CK, { seg: 7 });
    if (sd > 0) {
      nadrz(g, 4.4, 1.38, 1.12, 0.17, 1.9, '#46564a', q);
      rotX(g, 6.05, 1.87, 1.08, [0, 0, 0.14, 0.01, 0.14, 0.5, 0, 0.52], CK, 8);
    } else {
      for (const y of [1.72, 2.12]) g.at(5.9, y, 0.98, g => rot(g, B2([0.17, 0, 0.17, 0.34, 0.1, 0.37]), CK, { seg: 9 }));
      dil(g, 7.4, 1.7, 1.05, 0.7, 0.42, 0.36, CK, { b: 0.03 });
    }
    // válec, křižák, ojnice
    rotX(g, 7.95, 1.02, 1.14, [0, 0, 0.27, 0.01, 0.3, 0.06, 0.3, 0.95, 0.27, 1.0, 0, 1.03], p => dk(RU(p), lp(0.7, 1.05, sst(0.7, 1.3, p[1]))), 12);
    rotX(g, 8.0, 1.44, 1.06, [0, 0, 0.15, 0.01, 0.15, 0.88, 0, 0.9], CK, 9);
    lat(g, [6.9, 1.2, 1.12, 7.95, 1.2, 1.12], 0.06, 0.05, OCEL, { cap: false, e: KOV });
    lat(g, [6.9, 0.86, 1.12, 7.95, 0.86, 1.12], 0.06, 0.05, OCEL, { cap: false, e: KOV });
    dil(g, 7.3, 0.88, 1.12, 0.26, 0.3, 0.12, '#8f8a7e', { rovny: true, e: KOV });
    tyc(g, [7.3, 1.03, 1.12, 7.98, 1.03, 1.12], 0.035, '#a8a396', { seg: 5, e: KOV });
    // stupátka
    for (const y of [0.55, 0.95]) dil(g, 2.6, y, 1.24, 0.42, 0.03, 0.2, CK, { rovny: true });
    for (const x of [2.42, 2.78]) lat(g, [x, 0.55, 1.33, x, 1.5, 1.33], 0.03, 0.05, CK, { cap: false });
  });
  // žár pod topeništěm
  dil(g, 2.75, 0.86, 0, 0.9, 0.16, 1.1, q.on ? zar('#ff6a20', 0.8)[0] : TMA, { rovny: true, ao: 0, e: q.on ? zar('#ff6a20', 0.8)[1] : 0 });
  // kabina
  const kab = (p: V3): C3 => dk(P(p), lp(0.8, 1.08, sst(1.5, 3.4, p[1]))),
    X0 = 0.95,
    X1 = 2.55,
    hzc = 1.38;
  dil(g, 1.75, 1.42, 0, 1.6, 0.1, hzc * 2, CK, { rovny: true, dno: true });
  dil(g, 2.62, 1.0, 0, 0.5, 2.0, 1.5, CK, { rovny: true });
  obe(g, sd => {
    const K2 = (p: V3) => kab([p[0], p[1], p[2] * sd]);
    pn(g, [X0, 1.5, hzc], [X1, 1.5, hzc], [X1, 3.5, hzc], [X0, 3.5, hzc], 4, 5, K2);
    okno(
      g,
      r,
      q,
      [
        [1.1, 2.42, hzc],
        [1.68, 2.42, hzc],
        [1.68, 3.18, hzc],
        [1.1, 3.18, hzc]
      ],
      { sv: 0.6, sil: sd > 0 ? [[0.55, 0.6, 0.6]] : [], w: 0.05, c: '#8a7a58' }
    );
    okno(
      g,
      r,
      q,
      [
        [1.84, 2.42, hzc],
        [2.4, 2.42, hzc],
        [2.4, 3.18, hzc],
        [1.84, 3.18, hzc]
      ],
      { sv: 0.6, w: 0.05, c: '#8a7a58' }
    );
    for (const L of [
      [X0 + 0.08, 1.6, X1 - 0.08, 1.6],
      [X0 + 0.08, 2.24, X1 - 0.08, 2.24]
    ])
      cara(g, [L[0], L[1], hzc + 0.006, L[2], L[3], hzc + 0.006], 0.035, [0, 0, 1], bar(KR, [1, 2, sd]));
    naBok(g, sd, 1.75, 1.76, hzc + 0.012, () => napis(g, '417', 0.32, p => KR(p), { t: 0.055 }));
    // čelní okna vedle kotle
    pn(g, [X1, 1.7, hzc], [X1, 1.7, 0.7], [X1, 3.5, 0.55], [X1, 3.5, hzc], 2, 3, K2);
    okno(
      g,
      r,
      q,
      [
        [X1, 2.62, 1.26],
        [X1, 2.62, 0.92],
        [X1, 3.2, 0.92],
        [X1, 3.2, 1.26]
      ],
      { sv: 0.6, w: 0.035, c: '#8a7a58' }
    );
    lat(g, [X0, 1.5, hzc - 0.03, X0, 3.5, hzc - 0.03], 0.06, 0.06, KR, { cap: false });
  });
  pn(g, [X1, 3.05, 0.7], [X1, 3.05, -0.7], [X1, 3.6, -0.6], [X1, 3.6, 0.6], 2, 1, kab);
  q4(
    g,
    [X0 + 0.25, 1.5, -1.3],
    [X0 + 0.25, 1.5, 1.3],
    [X0 + 0.25, 3.5, 1.3],
    [X0 + 0.25, 3.5, -1.3],
    q.on ? zar('#c8541c', 0.35)[0] : TMA,
    undefined,
    q.on ? zar('#5a240c', 0.35)[0] : TMA,
    undefined,
    q.on ? zar('#c8541c', 0.35)[1] : 0
  );
  strecha(g, 0.42, 2.78, 1.47, 3.46, 0.44, p => dk(CK(p), 1.15));
  dil(g, 1.35, 3.86, 0, 0.6, 0.09, 0.7, CK, { rovny: true });
  if (q.zle)
    buch(g, od, [
      [6.2, 3.0, 0.6, 0.9, 0, -0.1, -0.12],
      [1.6, 2.0, 1.38, 0.7, 0, 0, -0.14],
      [10.0, 1.2, 1.2, 0.6, -0.14, -0.1, 0],
      ...(V
        ? [
            [1.4, 3.8, 0.6, 0.9, 0, -0.22, 0],
            [4.6, 2.9, 0.7, 0.9, 0, -0.16, -0.2]
          ]
        : [])
    ]);
  // kola: hnací s ojnicemi, vpředu malá běžná
  const hn = [3.4, 4.88, 6.36],
    kl = -0.5;
  obe(g, sd => {
    for (const x of hn) {
      if (V && sd > 0 && x === hn[1]) continue;
      g.at(x, yK + 0.68, 0.76, g => zelkolo(g, 0.66, p => dk(RU([p[0] + x, p[1], sd]), 1), { lou: 9, prot: kl + PI }));
    }
    if (!V) g.at(8.55, yK + 0.42, 0.76, g => zelkolo(g, 0.42, RU, { seg: 12 }));
    const cy = yK + 0.68 + Math.sin(kl) * 0.3,
      dx = Math.cos(kl) * 0.3,
      oc = lak('#a09a8c', q, { bl: 0, k: 0.8 });
    if (!(V && sd > 0)) {
      lat(g, [hn[0] + dx - 0.12, cy, 0.95, hn[2] + dx + 0.12, cy, 0.95], 0.05, 0.12, oc, { n: 4, e: KOV });
      lat(g, [hn[1] + dx, cy, 1.05, 7.3, 1.03, 1.08], 0.05, 0.11, oc, { n: 2, e: KOV });
    }
    for (const x of hn) if (!(V && sd > 0)) valec(g, [x + dx, cy, 0.86], [x + dx, cy, 1.02], 0.085, RU, 7);
  });
  for (const x of [...hn, 8.55])
    if (!(V && x > 8)) tyc(g, [x, yK + (x > 8 ? 0.42 : 0.68), -0.7, x, yK + (x > 8 ? 0.42 : 0.68), 0.7], 0.08, '#2b2825', { seg: 5 });
  if (up('pancir'))
    obe(g, () => {
      for (const [a, b] of [
        [2.98, 4.92],
        [4.98, 6.92],
        [6.98, 8.72]
      ])
        pancir(g, [a, 1.71, 1.42, b, 1.71, 1.42, b - 0.03, 2.62, 1.36, a + 0.03, 2.62, 1.36], q, { ny: 6, pr: [0.3, 0.52, 0.7, 0.64], c: '#6b6c66' });
      pancir(g, [0.98, 2.3, 1.425, 2.52, 2.3, 1.425, 2.52, 3.36, 1.425, 0.98, 3.36, 1.425], q, { ny: 5, pr: [0.15, 0.42, 0.85, 0.56] });
    });
  if (up('kulomet'))
    g.at(1.62, 3.9, 0, g => (rot(g, B2([0.5, 0, 0.5, 0.07, 0.42, 0.07]), '#4a4c40', { seg: 12 }), kulomet(g, q, { h: 0.32, k: 1.3 })));
  if (up('radio')) antena(g, 0.62, 3.66, -0.86, 2.1);
  if (up('pluh') && !V) pluh(g, 10.99, 0.27, 1.42, 0.95, 0.62, q, { zad: 0.28 });
  g.pop();
  if (V) {
    // hranice z pražců pod předkem, vypadlé kolo vedle
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        dil(g, 8.6 + (i % 2 ? s * 0.4 : 0), yK + i * 0.2, i % 2 ? 0 : s * 0.4, i % 2 ? 0.24 : 1.2, 0.19, i % 2 ? 1.2 : 0.24, w, { rovny: true });
    g.push().t(6.0, 0.13, 1.02).rx(-1.32).rz(0.4);
    g.s(0.68);
    zelkolo(g, 0.66, RU, { lou: 9, prot: 1 });
    g.pop();
  }

  // ═══ tendr ═══
  g.push();
  if (V) g.t(0, -0.02, 0).rx(0.03);
  od = g.pos.length;
  const tA = -3.55,
    tB = 0.22,
    tm = (tA + tB) / 2;
  dil(g, tm, 1.0, 0, tB - tA, 0.24, 2.3, p => dk(RU(p), 0.62), { rovny: true });
  dil(g, tm, 1.24, 0, tB - tA - 0.1, 1.42, 2.7, p => dk(P(p), lp(0.8, 1.08, sst(1.2, 2.6, p[1]))), { b: 0.07 });
  obe(g, sd => {
    for (const y of [1.36, 2.48]) cara(g, [tA + 0.2, y, 1.357, tB - 0.2, y, 1.357], 0.035, [0, 0, 1], bar(KR, [0, 2, sd]));
    // prkenný nástavek na uhlí
    prkna(g, -2.0, tB - 0.1, 2.66, 2.98, 1.3, 7, w, V ? i => i % 3 === 1 : undefined);
    g.push().t(0, 0, 2.56).s(1, 1, 1);
    g.pop();
    // podvozek: rám, ložiska, pera
    lat(g, [tA + 0.1, 0.92, 1.02, tB - 0.05, 0.92, 1.02], 0.06, 0.16, RU, { n: 3 });
    for (const x of [-0.42, -1.66, -2.9]) {
      if (V && sd > 0 && x === -1.66) continue;
      g.at(x, yK + 0.44, 0.76, g => zelkolo(g, 0.44, RU, { seg: 12 }));
      dil(g, x, 0.54, 1.03, 0.26, 0.26, 0.14, CK, { b: 0.03 });
      tyc(g, [x - 0.42, 0.98, 1.09, x, 0.86, 1.1, x + 0.42, 0.98, 1.09], 0.035, '#3a3630', { seg: 4 });
    }
    lat(g, [tB + 0.02, 1.0, 1.28, tB + 0.02, 2.7, 1.28], 0.03, 0.04, MO, { cap: false });
  });
  for (const z of [1.27, -1.27]) lat(g, [-2.0, 2.82, z, tB - 0.1, 2.82, z], 0.03, 0.34, p => dk(w(p), 0.8), { n: 3 });
  lat(g, [-2.02, 2.82, -1.28, -2.02, 2.82, 1.28], 0.04, 0.34, w, { n: 2 });
  if (V) q4(g, [-1.98, 2.69, 1.22], [tB - 0.12, 2.69, 1.22], [tB - 0.12, 2.69, -1.22], [-1.98, 2.69, -1.22], TMA);
  else {
    const s = q.s;
    patch(
      g,
      9,
      8,
      (u, v) => {
        const z = v * 2 - 1,
          h = (1 - Math.abs(z) ** 2.6) * (0.35 + 0.65 * sst(0, 0.35, u) * sst(1.05, 0.7, u));
        return [lp(-1.98, tB - 0.12, u), 2.74 + 0.46 * h + 0.13 * (nz2(u * 9 + s, v * 8) - 0.4), -z * 1.24];
      },
      p => dk('#25282d', 0.5 + 1.2 * nz(p[0] * 6, p[2] * 6, s)),
      { flat: true, e: GUMA, j: 0.35 }
    );
    for (let i = 0; i < 9; i++)
      (g
        .push()
        .t(r.f(-1.7, -0.1), 3.0 + r.f(0, 0.1), r.f(-0.7, 0.7))
        .ry(r.f(0, 3))
        .rx(r.f(-0.4, 0.4)),
        g.box(0.24, 0.17, 0.2, '#34383f', { j: 0.3, e: GUMA }),
        g.pop());
  }
  ko(-2.62, 2.66, [0.26, 0, 0.26, 0.12, 0.2, 0.17, 0, 0.18], CK, 10);
  zebrikX(g, tA - 0.03, 0.7, 1.35, 2.66, 0.42, 5, CK);
  for (const s of [1, -1])
    if (!(V && s < 0)) rotX(g, tA - 0.42, 1.12, s * 0.88, [0, 0, 0.21, 0.02, 0.2, 0.06, 0.085, 0.08, 0.1, 0.42], CK, 9, { e: KOV * 0.5 });
  for (const s of [1, -1]) svetylko(g, tA + 0.05, 2.35, s * 1.1, 0.12, 0.12, '#a02a20', q.on, -1, 0.06);
  if (q.zle)
    buch(g, od, [
      [-2.4, 1.9, 1.35, 0.7, 0, 0, -0.16],
      [-0.4, 2.2, -1.35, 0.7, 0, 0, 0.12]
    ]);
  if (up('nadrz')) nadrz(g, -3.02, 3.06, 0, 0.32, 2.3, '#8c3b28', q, true);
  g.pop();

  // ═══ vagon ═══
  g.push();
  if (V) g.t(-7.4, 0, 0).rz(0.028).rx(-0.012).t(7.4, -0.03, 0);
  od = g.pos.length;
  const vA = -10.55,
    vB = -4.15,
    vm = (vA + vB) / 2,
    vL = vB - vA,
    hv = 1.36,
    bud = -9.72;
  dil(g, vm, 0.98, 0, vL, 0.24, 2.3, p => dk(D(p), 0.55), { rovny: true });
  latka(g, DREVO, () => {
    pn(g, [vA, 1.25, hv], [vB, 1.25, hv], [vB, 1.25, -hv], [vA, 1.25, -hv], 4, 2, p => dk(w([p[0], 7, p[2]]), 0.7));
  });
  ohrada(g, vA, vB, hv, 1.26, 1.05, 5, D, { sl: 6, ks: '#3a3430', chybi: V ? 0.3 : 0 });
  for (const z of [-1, 1]) lat(g, [vA, 2.33, z * hv, vB, 2.33, z * hv], 0.07, 0.05, '#3a3430', { n: 1 });
  obe(g, sd => {
    naBok(g, sd, -6.5, 1.5, hv + 0.045, () => napis(g, '40-268', 0.3, p => dk(KR([p[0], p[1], 3]), 0.95), { t: 0.05 }));
    for (const x of [-9.3, -5.4]) {
      if (V && x < -9) continue;
      g.at(x, yK + 0.48, 0.76, g => zelkolo(g, 0.48, dk('#6a4030', 1), { seg: 12 }));
      dil(g, x, 0.56, 1.04, 0.28, 0.28, 0.14, CK, { b: 0.03 });
      tyc(g, [x - 0.62, 0.98, 1.1, x, 0.86, 1.12, x + 0.62, 0.98, 1.1], 0.045, '#3a3630', { seg: 4 });
      for (const s of [-1, 1]) lat(g, [x + s * 0.2, 0.55, 1.05, x + s * 0.34, 1.0, 1.05], 0.04, 0.07, CK, { cap: false });
    }
    lat(g, [-8.4, 0.72, 1.02, -6.3, 0.72, 1.02], 0.04, 0.05, CK, { cap: false });
    for (const [a, b] of [
      [-8.8, -8.4],
      [-5.9, -6.3]
    ])
      lat(g, [a, 1.0, 1.02, b, 0.72, 1.02], 0.04, 0.05, CK, { cap: false });
  });
  for (const s of [1, -1]) {
    rotX(g, vA - 0.4, 1.12, s * 0.88, [0, 0, 0.21, 0.02, 0.2, 0.06, 0.085, 0.08, 0.1, 0.4], CK, 9, { e: KOV * 0.5 });
    rotX(g, vB, 1.12, s * 0.88, [0.1, 0, 0.085, 0.14, 0.2, 0.15, 0.21, 0.18, 0, 0.21], CK, 9, { e: KOV * 0.5 });
  }
  if (!V) tyc(g, [vB, 1.06, 0, -3.88, 0.96, 0, tA, 1.06, 0], 0.05, '#4b4742', { seg: 5, e: KOV });
  // brzdařská budka na konci
  const bm = (vA + bud) / 2 - 0.02,
    bW = bud - vA;
  dil(g, bm, 1.3, 0.1, bW, 2.1, 1.5, p => dk(D(p), 1.05), { b: 0.02 });
  for (const x of [-0.27, 0, 0.27]) cara(g, [bm + x, 1.4, 0.862, bm + x, 3.36, 0.862], 0.016, [0, 0, 1], '#3a2018');
  okno(
    g,
    r,
    q,
    [
      [bm - 0.2, 2.62, 0.866],
      [bm + 0.2, 2.62, 0.866],
      [bm + 0.2, 3.05, 0.866],
      [bm - 0.2, 3.05, 0.866]
    ],
    { sv: 0.5, w: 0.04, c: '#c9bf9e' }
  );
  okno(
    g,
    r,
    q,
    [
      [bud + 0.0, 2.62, 0.5],
      [bud + 0.0, 2.62, -0.2],
      [bud + 0.0, 3.05, -0.2],
      [bud + 0.0, 3.05, 0.5]
    ],
    { sv: 0.5, w: 0.04, c: '#c9bf9e' }
  );
  g.push().t(0, 0, 0.1);
  strecha(g, vA - 0.12, bud + 0.14, 0.88, 3.38, 0.2, CK);
  g.pop();
  if (q.zle)
    buch(g, od, [
      [-6.4, 1.8, 1.4, 0.9, 0, -0.05, 0.08],
      [-8.6, 2.0, -1.4, 0.8, 0, 0, -0.14]
    ]);
  const kab2 = up('korba') ? -7.05 : vB;
  if (up('korba')) {
    // nástavba: prkenná bouda s plechovou střechou přes půl vagonu
    const n = drev('#94754a', q, 2);
    obe(g, sd => {
      prkna(g, kab2, vB + 0.02, 2.36, 3.62, hv, 9, p => n([p[0], p[1], p[2] * sd]));
      okno(
        g,
        r,
        q,
        [
          [-5.3, 2.76, hv],
          [-4.7, 2.76, hv],
          [-4.7, 3.26, hv],
          [-5.3, 3.26, hv]
        ],
        { sv: 0.5, w: 0.05, c: '#5b4a34' }
      );
      dil(g, -6.25, 2.36, hv + 0.03, 0.8, 1.2, 0.05, p => dk(n(p), 0.7), { rovny: true });
    });
    for (const [x, s] of [
      [kab2, -1],
      [vB + 0.02, 1]
    ]) {
      g.push()
        .t(x, 0, 0)
        .ry((s * PI) / 2);
      prkna(g, -hv, hv, x < -7 ? 1.3 : 2.36, 3.62, 0, 8, p => n([p[2], p[1], p[0]]));
      ext(
        g,
        [
          [-hv, 3.62],
          [hv, 3.62],
          [hv * 0.6, 3.9],
          [0, 4.0],
          [-hv * 0.6, 3.9]
        ],
        0,
        p => n([0, p[1], p[0]]),
        n,
        { back: false }
      );
      g.pop();
    }
    strecha(g, kab2 - 0.16, vB + 0.18, hv + 0.1, 3.58, 0.44, lak('#6d6a62', q, { bl: 0, k: 1.3 }));
  }
  if (up('kamna')) {
    if (up('korba')) kominek(g, -5.9, 3.92, -0.5, 0.85, q, { R: 0.09 });
    else {
      dil(g, -4.62, 1.27, 0.92, 0.5, 0.62, 0.5, '#2c2a27', { b: 0.05, e: KOV });
      kominek(g, -4.62, 1.89, 0.92, 1.75, q, { R: 0.09 });
    }
  }
  if (q.nak > 0) {
    const m = up('korba') ? kab2 : -6.35;
    if (!up('korba')) kupa(g, q, m, up('kamna') ? -5.0 : vB - 0.06, hv - 0.05, 2.1, 2.45 + 0.7 * q.nak, 1.3, '#66684a');
    naklad(g, r, q, bud + 0.05, m - 0.12, -1.28, 1.28, 1.27, 3, { krok: 0.86, h: 0.6, sud: true, hrube: true, nak: q.nak * 0.85 });
  }
  if (up('skrys')) skrys(g, -7.4, 0.46, 0, 1.6, 0.46, 1.7, q);
  g.pop();
  if (V) for (let i = 0; i < 4; i++) dil(g, -9.3, yK + i * 0.19, 0, i % 2 ? 0.26 : 1.3, 0.18, i % 2 ? 2.0 : 0.26, w, { rovny: true });
}

/** Pneumatika pověšená na boku jako odrazník: střed x,y, na boku z (sd = strana). */
function odraznik(g: GB, x: number, y: number, z: number, R: number, sd: number, yu: number) {
  latka(g, GUMA, () => {
    g.push()
      .t(x, y, z)
      .rx((sd * PI) / 2);
    rot(g, B2([R * 0.55, 0, R * 0.95, 0.0, R, 0.07, R * 0.92, 0.16, R * 0.6, 0.15, R * 0.55, 0.04]), dk(GUM, 1.1), { seg: 11 });
    g.pop();
  });
  tyc(g, [x, y + R * 0.8, z + sd * 0.09, x, yu, z + sd * 0.02], 0.018, '#8a7a58', { seg: 3 });
}
/** Záchranný kruh v rovině XY, líc k +Z. */
function kruh(g: GB, R: number) {
  const n = 12;
  patch(
    g,
    n,
    5,
    (u, v) => {
      const a = -u * TAU,
        b = v * PI * 1.0,
        q = R - 0.075 + 0.075 * Math.cos(b);
      return [Math.cos(a) * q, Math.sin(a) * q, 0.075 * Math.sin(b)];
    },
    (p, u) => (Math.floor(u * 8 + 0.25) % 2 ? C('#d8d0ba') : C('#c4562a')),
    { wrap: false, flip: true }
  );
}
/** Pacholata: dva sloupky na patce. */
function pachole(g: GB, x: number, y: number, z: number, c: CF) {
  dil(g, x, y, z, 0.62, 0.05, 0.26, c, { rovny: true });
  for (const s of [-1, 1])
    g.at(x + s * 0.17, y + 0.04, z, g => rot(g, B2([0.075, 0, 0.07, 0.2, 0.1, 0.22, 0.1, 0.28, 0, 0.3]), c, { seg: 7, e: KOV * 0.5 }));
}

/** Říční nákladní člun: nízký trup s otevřeným nákladovým prostorem, vzadu nástavba s kormidelnou a komínem. */
function lod(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    T0 = lak('#34495a', q, { bl: 0, f: 0.9, k: 0.95 }),
    CR = lak('#8c3a2c', q, { bl: 0, f: 1.1, k: 0.8, s: 3 }),
    KR = lak('#d2c8a8', q, { bl: 0, f: 1.4, k: 0.9, s: 5 }),
    HN = lak('#7a4a30', q, { bl: 0, f: 1.6, k: 0.4, s: 7 }),
    PA = lak('#6a6a58', q, { bl: 0, f: 1.0, k: 1.1, s: 9 }),
    CE = lak('#3a3a36', q, { bl: 0, f: 1.8, k: 0.9, s: 11 }),
    OR = lak('#c4562a', q, { bl: 0, f: 1.8, k: 0.7, s: 12 }),
    A = -9.55,
    B = 9.6,
    vor = 0.95,
    // u: 0 záď … 1 příď
    Hd = (t: number) => 1.95 + 0.42 * sst(0.2, 0, t) + 1.15 * sst(0.7, 1, t) ** 1.4,
    Bd = (t: number) => (t < 0.12 ? lp(1.75, 2.46, sst(0, 0.12, t)) : t < 0.7 ? 2.46 : 2.46 * Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2.3))),
    Bb = (t: number) => (t < 0.2 ? lp(0.7, 2.18, sst(0, 0.2, t)) : t < 0.62 ? 2.18 : 2.18 * Math.max(0, 1 - ((t - 0.62) / 0.36) ** 1.8)),
    Ky = (t: number) => 0.55 * sst(0.12, 0, t) + 0.75 * sst(0.9, 1, t),
    X = (t: number, h: number) => lp(A, B, t) + (t > 0.8 ? -(1 - h) * 1.35 * sst(0.8, 1, t) : t < 0.1 ? (1 - h) * 0.9 * sst(0.1, 0, t) : 0),
    // h: 0 dno … 1 paluba
    TR = (t: number, h: number): V3 => {
      const k = Ky(t),
        y = lp(k, Hd(t), h),
        z = lp(Math.min(Bb(t), Bd(t)), Bd(t), sst(0, 0.75, h) * 0.9 + h * 0.1);
      return [X(t, h), y, Math.max(0.03, z)];
    };
  g.push();
  if (V) g.t(0, 0.13, 0).rx(0.07).rz(-0.012);
  const od = g.pos.length;
  // ——— trup ———
  // hustší řezy na přídi a na zádi
  const NT = [0, 0.04, 0.08, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.59, 0.65, 0.71, 0.77, 0.82, 0.86, 0.9, 0.93, 0.955, 0.975, 0.99, 1],
    nv = NT.length - 1,
    nt = (u: number) => NT[Math.round(u * nv)],
    hv = (t: number) => (vor - Ky(t)) / (Hd(t) - Ky(t)),
    trup =
      (sd: number) =>
      (p: V3): C3 => {
        const c = p[1] < vor - 0.01 ? CR([p[0], p[1], p[2] * sd]) : T0([p[0], p[1], p[2] * sd]);
        return dk(c, lp(0.55, 1.05, sst(0, 1.6, p[1])));
      };
  obe(g, sd => {
    const K2 = trup(sd),
      K0 = (p: V3): C3 => T0([p[0], p[1], p[2] * sd]),
      // proražený bok vraku: pole mezi žebry
      dira = (i: number, k: number) =>
        V && sd > 0 && i >= 9 && i <= 13 && k < 3 && !(k === 0 && (i === 9 || i === 13)) && !(k === 2 && (i === 9 || i === 11 || i === 13)),
      HH = [
        (u: number) => Math.max(0.02, hv(u)),
        (u: number) => hv(u) + 0.075,
        (u: number) => lp(hv(u) + 0.075, 0.86, 0.5),
        () => 0.86,
        () => 0.95,
        () => 1
      ],
      // pás boku od výšky HH[a] po HH[b], vysazený o k
      pas = (a: number, b: number, k: number, c: CF, hole?: (i: number) => boolean) =>
        patch(
          g,
          nv,
          1,
          (u, v) => {
            const p = TR(nt(u), HH[v ? b : a](nt(u)));
            return [p[0] + (u > 0.97 ? k : 0), p[1], p[2] + k];
          },
          c,
          { hole: hole && (i => hole(i)) }
        );
    // dno a bok pod čarou ponoru
    patch(
      g,
      nv,
      3,
      (u, v) => (v === 0 ? [TR(nt(u), 0)[0], Ky(nt(u)), 0] : v < 0.5 ? TR(nt(u), 0) : TR(nt(u), Math.max(0.02, hv(nt(u))) * (v < 0.9 ? 0.5 : 1))),
      K2,
      { hole: (i, k) => k === 2 && dira(i, 0) }
    );
    pas(
      0,
      1,
      0,
      p => dk(KR([p[0], p[1], p[2] * sd]), 0.95),
      i => dira(i, 1)
    );
    pas(
      1,
      2,
      0,
      p => dk(K0(p), 0.84),
      i => dira(i, 1)
    );
    pas(
      2,
      3,
      0,
      p => dk(K0(p), 0.95),
      i => dira(i, 2)
    );
    pas(4, 5, 0, p => dk(K0(p), 1.08));
    // oděrka: trám podél celého boku
    patch(
      g,
      nv,
      3,
      (u, v) => {
        const k = Math.round(v * 3),
          p = TR(nt(u), k < 2 ? 0.86 : 0.95),
          d = k === 1 || k === 2 ? 0.07 : 0;
        return [p[0] + (u > 0.97 ? d : 0), p[1], p[2] + d];
      },
      p => mx('#3a322a', '#5b4a38', nz(p[0] * 1.4, p[1] * 4)),
      { flat: true }
    );
    if (V && sd > 0) {
      // za dírou tma, žebra a ohnuté plechy
      patch(
        g,
        6,
        2,
        (u, v) => {
          const p = TR(lp(0.55, 0.88, u), lp(0.02, 0.86, v));
          return [p[0], p[1], p[2] - 0.34];
        },
        '#14100e'
      );
      for (const i of [10, 11, 12, 13]) {
        const p0 = TR(NT[i], 0.1),
          p1 = TR(NT[i], 0.5),
          p2 = TR(NT[i], 0.88);
        tyc(g, [p0[0], p0[1], p0[2] - 0.05, p1[0], p1[1], p1[2] - 0.05, p2[0], p2[1], p2[2] - 0.05], 0.045, HN, { seg: 4 });
      }
      for (const [i, h, w, a] of [
        [9, 0.42, 0.5, 0.6],
        [12, 0.75, 0.42, -0.5],
        [14, 0.36, 0.5, -0.7]
      ]) {
        const p = TR(NT[i], h);
        t3(g, [p[0], p[1] - w / 2, p[2]], [p[0] + a, p[1] + 0.05, p[2] + 0.2], [p[0], p[1] + w / 2, p[2]], K0(p), '#7a3c22', K0(p), -0.2);
      }
    }
    const st = (w: number, v: number, k = 0): V3 => {
      const u = nt(w),
        p = TR(u, 1),
        h = 0.38 + 0.3 * sst(0.78, 1, u);
      return [p[0] + (u > 0.9 ? v * 0.16 * sst(0.9, 1, u) : 0), p[1] + v * h, Math.max(0.03, p[2] + v * 0.05 - k)];
    };
    patch(
      g,
      nv,
      1,
      (u, v) => st(u, v),
      (p, u, v) => dk(mx(T0([p[0], p[1], p[2] * sd]), KR(p), 0.12), v ? 1.1 : 0.85),
      {}
    );
    patch(
      g,
      nv,
      1,
      (u, v) => st(u, v, 0.06),
      p => dk(KR([p[0], p[1], p[2] * sd]), 0.62),
      { flip: true }
    );
    patch(
      g,
      nv,
      1,
      (u, v) => {
        const p = st(u, 1);
        return [p[0], p[1] + 0.015, Math.max(0.0, p[2] + 0.03 - v * 0.12)];
      },
      p => KR([p[0], p[1], p[2] * sd])
    );
    // paluba
    patch(
      g,
      nv,
      1,
      (u, v) => {
        const p = TR(nt(u), 1);
        return [p[0], p[1] + 0.01, p[2] * (1 - v)];
      },
      p => PA([p[0], p[1], p[2] * sd]),
      { hole: i => NT[i] > 0.42 && NT[i + 1] < 0.78 }
    );
    patch(
      g,
      8,
      1,
      (u, v) => {
        const x = lp(lp(A, B, 0.44), lp(A, B, 0.77), u),
          t = (x - A) / (B - A);
        return [x, Hd(t) + 0.01, lp(Bd(t), 1.68, v)];
      },
      p => PA([p[0], p[1], p[2] * sd])
    );
    // odrazníky z pneumatik
    for (const x of [-6.4, -2.6, 1.2, 4.4]) {
      if (V && sd > 0 && x === 1.2) continue;
      const t = (x - A) / (B - A);
      odraznik(g, x, 1.42 + 0.1 * nz(x * 3, sd), Bd(t) + 0.02, 0.33, 1, Hd(t) + 0.4);
    }
    // kotva na přídi, jméno
    const kx = 8.05,
      kt = (kx - A) / (B - A),
      kz = TR(kt, 0.82);
    lat(g, [kz[0], kz[1] + 0.18, kz[2] + 0.09, kz[0] - 0.05, kz[1] - 0.42, kz[2] - 0.0], 0.09, 0.09, '#57524a', { e: KOV });
    lat(g, [kz[0] - 0.3, kz[1] - 0.28, kz[2] + 0.06, kz[0] + 0.22, kz[1] - 0.36, kz[2] - 0.02], 0.09, 0.11, '#57524a', { e: KOV });
    const f = (x: number, y: number): V3 => {
      const X = 6.7 + x * sd,
        t = (X - A) / (B - A),
        p = TR(t, (1.4 + y - Ky(t)) / (Hd(t) - Ky(t)));
      return [X, 1.4 + y, p[2] + 0.05];
    };
    const jm = g.pos.length;
    napis(g, 'ВОЛНА', 0.36, p => dk(KR(p), 1.05), { f, t: 0.07 });
    if (sd < 0) prevrat(g, jm);
  });
  // zrcadlo na zádi, kormidlo a šroub
  {
    const E = [
      ...[0, 0.35, 0.7, 1].map(h => TR(0, h)),
      ...[1, 0.7, 0.35, 0].map(h => {
        const p = TR(0, h);
        return [p[0], p[1], -p[2]] as V3;
      })
    ];
    celo(g, E, p => (p[1] < vor ? CR(p) : T0(p)));
    const p = TR(0, 1);
    lat(g, [p[0], p[1] + 0.2, -p[2], p[0], p[1] + 0.2, p[2]], 0.06, 0.4, p2 => T0(p2), { n: 3 });
    if (!V) {
      dil(g, -9.15, 0.08, 0, 0.75, 1.15, 0.09, CE, { b: 0.03 });
      g.push()
        .t(-8.5, 0.6, 0)
        .ry(-PI / 2);
      for (let i = 0; i < 4; i++) {
        g.push().rz((i * PI) / 2);
        q4(g, [-0.06, 0.08, 0.05], [0.06, 0.08, -0.05], [0.16, 0.5, -0.09], [-0.14, 0.5, 0.09], '#8a6a34', '#8a6a34', '#a8854a', '#a8854a', KOV);
        g.pop();
      }
      g.pop();
      rotX(g, -8.62, 0.6, 0, [0, 0, 0.09, 0.05, 0.09, 0.4], '#8a6a34', 8, { e: KOV });
    }
  }
  // ——— nákladový prostor ———
  const h0 = -1.95,
    h1 = 5.45,
    hw = 1.68,
    yO = 2.62 + (up('korba') ? 0.55 : 0),
    dno = 1.25;
  obe(g, sd => {
    lat(g, [h0, (1.9 + yO) / 2, hw, h1, (1.9 + yO) / 2, hw], 0.08, yO - 1.9, p => dk(OR([p[0], p[1], p[2] * sd]), 0.8), { n: 5 });
    lat(g, [h0 - 0.04, yO, hw + 0.02, h1 + 0.04, yO, hw + 0.02], 0.16, 0.06, p => KR([p[0], p[1], p[2] * sd]), { n: 3 });
    q4(g, [h1, dno, hw - 0.04], [h0, dno, hw - 0.04], [h0, 1.95, hw - 0.04], [h1, 1.95, hw - 0.04], '#15110f', '#15110f', '#3a2c24', '#3a2c24');
    for (let i = 0; i < 6; i++) dil(g, lp(h0 + 0.4, h1 - 0.4, i / 5), 2.0, hw + 0.08, 0.07, yO - 2.02, 0.1, CE, { rovny: true });
  });
  for (const x of [h0, h1]) {
    lat(g, [x, (1.9 + yO) / 2, -hw, x, (1.9 + yO) / 2, hw], 0.08, yO - 1.9, p => dk(OR(p), 0.8), { n: 3 });
    lat(g, [x, yO, -hw, x, yO, hw], 0.16, 0.06, KR, { n: 2 });
  }
  q4(g, [h0, dno, hw], [h1, dno, hw], [h1, dno, -hw], [h0, dno, -hw], '#1c1714', '#241d18', '#1c1714', '#241d18');
  if (V)
    for (let i = 0; i < 7; i++)
      lat(g, [lp(h0, h1, (i + 0.5) / 7), dno + 0.05, -hw, lp(h0, h1, (i + 0.5) / 7), dno + 0.05, hw], 0.1, 0.12, HN, { cap: false });
  const kryt = q.nak > 0 ? 3.1 : h0 + 0.1;
  if (q.nak > 0) {
    naklad(g, r, q, h0 + 0.12, kryt - 0.1, -hw + 0.1, hw - 0.1, dno, 3 + (up('korba') ? 1 : 0), {
      krok: 0.95,
      h: 0.62,
      sud: true,
      hrube: true,
      nak: 0.25 + 0.75 * q.nak
    });
  }
  // poklopy z fošen: s nákladem jen vpředu, prázdná loď má zakryto skoro celé
  if (!V)
    latka(g, DREVO, () => {
      const n = drev('#8a6c44', q, 2);
      for (let x = kryt, i = 0; x < h1 - 0.3; x += 0.62, i++)
        dil(g, x + 0.3, yO + 0.02, r.f(-0.04, 0.04), 0.58, 0.07, hw * 2 + 0.12, p => dk(n([p[0], p[1], p[2]]), 0.8 + 0.4 * nz(i * 2.7, 3)), {
          b: 0.02
        });
    });
  if (up('korba')) {
    // zvýšené boky a plachta na obloucích přes zadní část
    const n = drev('#94754a', q);
    obe(g, sd => prkna(g, h0, h1, 2.05, yO - 0.05, hw + 0.15, 14, p => n([p[0], p[1], p[2] * sd])));
    if (!V) plachtovka(g, r, { ...q, vrak: false }, h0 + 0.05, h0 + 2.6, h0 + 0.15, hw + 0.02, yO, yO + 1.25, '#66684a', { n: 3 });
  }
  // ——— stěžeň s výložníkem ———
  const sx = 6.25,
    st = (sx - A) / (B - A);
  g.push().t(sx, Hd(st), 0);
  if (V) g.rz(0.34).rx(0.1);
  rot(g, B2([0.2, 0, 0.18, 0.1, 0.11, 0.14, 0.085, 2.6, 0.06, 3.9, 0, 3.94]), p => (p[1] > 3.3 ? KR(p) : OR(p)), { seg: 8 });
  tyc(g, [-0.1, 0.5, 0, -4.6, V ? 0.9 : 2.0, 0.5], [0.075, 0.05], OR, { seg: 6, cap: true });
  if (!V) {
    for (const [a, b] of [
      [
        [0, 3.7, 0],
        [-4.5, 2.02, 0.48]
      ],
      [
        [-4.5, 1.98, 0.48],
        [-4.5, 0.95, 0.48]
      ],
      [
        [0, 3.8, 0],
        [2.75, 1.0, 0]
      ],
      [
        [0, 3.8, 0],
        [-0.7, 0.4, 2.2]
      ],
      [
        [0, 3.8, 0],
        [-0.7, 0.4, -2.2]
      ]
    ])
      tyc(g, [...a, ...b], 0.014, '#1d1b19', { seg: 3 });
    tyc(g, [-4.5, 0.97, 0.48, -4.42, 0.88, 0.48, -4.5, 0.8, 0.48, -4.58, 0.86, 0.48], 0.03, '#4b4742', { seg: 4, e: KOV });
  }
  svitidlo(g, 0, 4.02, 0, 0.1, '#ffd9a0', q.on);
  g.pop();
  // příď: vrátek, pacholata, svinuté lano, vlaječka
  const px = 7.35,
    py = Hd((px - A) / (B - A));
  g.push()
    .t(px, py + 0.32, 0)
    .rx(PI / 2);
  rot(
    g,
    B2([0, -0.75, 0.2, -0.74, 0.2, -0.6, 0.12, -0.58, 0.12, -0.12, 0.24, -0.1, 0.24, 0.1, 0.12, 0.12, 0.12, 0.58, 0.2, 0.6, 0.2, 0.74, 0, 0.75]),
    CE,
    { seg: 9, e: KOV * 0.5 }
  );
  g.pop();
  for (const z of [-0.42, 0.42]) dil(g, px, py, z, 0.42, 0.42, 0.09, CE, { b: 0.03 });
  for (const s of [1, -1]) {
    const t1 = (6.95 - A) / (B - A);
    pachole(g, 6.6, Hd(t1) - 0.02, s * 1.45, CE);
    pachole(g, -8.75, Hd(0.06), s * 1.3, CE);
  }
  g.at(8.15, Hd(0.925) + 0.02, 0.1, g => {
    for (let i = 0; i < 2; i++)
      g.at(0, i * 0.07, 0, g => rot(g, B2([0.16, 0, 0.32, 0.0, 0.34, 0.04, 0.3, 0.08, 0.18, 0.08, 0.15, 0.03]), '#a08a5c', { seg: 9 }));
  });
  // ——— nástavba ———
  const nA = -8.05,
    nB = -2.75,
    nzz = 1.72,
    y1 = Hd(0.25),
    y2 = y1 + 1.95;
  const stena = (x0: number, x1: number, y0: number, yy: number, hz: number, c: CF, nu: number) => {
    obe(g, sd =>
      pn(g, [x0, y0, hz], [x1, y0, hz], [x1, yy, hz], [x0, yy, hz], nu, 3, p => dk(bar(c, [p[0], p[1], p[2] * sd]), lp(0.8, 1.06, sst(y0, yy, p[1]))))
    );
    pn(g, [x1, y0, hz], [x1, y0, -hz], [x1, yy, -hz], [x1, yy, hz], 3, 3, p => dk(bar(c, p), lp(0.8, 1.06, sst(y0, yy, p[1]))));
    pn(g, [x0, y0, -hz], [x0, y0, hz], [x0, yy, hz], [x0, yy, -hz], 3, 3, p => dk(bar(c, p), lp(0.8, 1.06, sst(y0, yy, p[1]))));
  };
  stena(nA, nB, y1, y2, nzz, KR, 7);
  // hnědý sokl a střešní paluba s lemem
  for (const s of [1, -1])
    cara(
      g,
      s > 0 ? [nA, y1 + 0.14, nzz + 0.006, nB, y1 + 0.14, nzz + 0.006] : [nB, y1 + 0.14, -nzz - 0.006, nA, y1 + 0.14, -nzz - 0.006],
      0.28,
      [0, 0, s],
      bar(HN, [0, 1, s])
    );
  cara(g, [nB + 0.006, y1 + 0.14, nzz, nB + 0.006, y1 + 0.14, -nzz], 0.28, [1, 0, 0], bar(HN, [0, 1, 0]));
  dil(g, (nA + nB) / 2, y2, 0, nB - nA + 0.36, 0.1, nzz * 2 + 0.36, HN, { b: 0.03, top: p => dk(PA(p), 0.95), dno: true });
  obe(g, sd => {
    for (const x of [-7.3, -6.3, -4.2, -3.4])
      okno(
        g,
        r,
        q,
        [
          [x - 0.24, y1 + 0.95, nzz],
          [x + 0.24, y1 + 0.95, nzz],
          [x + 0.24, y1 + 1.5, nzz],
          [x - 0.24, y1 + 1.5, nzz]
        ],
        { sv: 0.55, w: 0.05, c: '#6a4630' }
      );
    dil(g, -5.25, y1 + 0.08, nzz + 0.012, 0.72, 1.62, 0.04, p => HN([p[0], p[1], p[2] * sd]), { rovny: true });
    dil(g, -5.0, y1 + 0.85, nzz + 0.045, 0.05, 0.05, 0.03, '#a88442', { rovny: true, e: KOV });
  });
  okno(
    g,
    r,
    q,
    [
      [nB, y1 + 0.95, 1.2],
      [nB, y1 + 0.95, 0.6],
      [nB, y1 + 1.5, 0.6],
      [nB, y1 + 1.5, 1.2]
    ],
    { sv: 0.55, w: 0.05, c: '#6a4630' }
  );
  okno(
    g,
    r,
    q,
    [
      [nB, y1 + 0.95, -0.6],
      [nB, y1 + 0.95, -1.2],
      [nB, y1 + 1.5, -1.2],
      [nB, y1 + 1.5, -0.6]
    ],
    { sv: 0.55, w: 0.05, c: '#6a4630' }
  );
  // kormidelna: dole dřevo, nahoře pás oken, střecha s přesahem
  const kA = -5.75,
    kB = -3.35,
    kz = 1.24,
    k0 = y2 + 0.1,
    k1 = k0 + 0.95,
    k2 = k1 + 0.72;
  stena(kA, kB, k0, k2, kz, p => (p[1] < k1 - 0.02 ? HN(p) : KR(p)), 4);
  for (let i = 1; i < 6; i++)
    cara(g, [lp(kA, kB, i / 6), k0 + 0.03, kz + 0.006, lp(kA, kB, i / 6), k1 - 0.06, kz + 0.006], 0.018, [0, 0, 1], '#3a2418');
  obe(g, () => {
    for (let i = 0; i < 3; i++) {
      const a = kA + 0.1 + i * 0.76;
      okno(
        g,
        r,
        q,
        [
          [a, k1 + 0.04, kz],
          [a + 0.66, k1 + 0.04, kz],
          [a + 0.66, k2 - 0.06, kz],
          [a, k2 - 0.06, kz]
        ],
        { sv: 0.7, w: 0.04, c: '#5a3a28', sil: i === 2 ? [[0.35, 0.4, 0.7]] : [] }
      );
    }
    for (const [a, b] of [[1.16, 0.42]])
      okno(
        g,
        r,
        q,
        [
          [kB, k1 + 0.04, a],
          [kB, k1 + 0.04, b],
          [kB, k2 - 0.06, b],
          [kB, k2 - 0.06, a]
        ],
        { sv: 0.7, w: 0.04, c: '#5a3a28' }
      );
  });
  okno(
    g,
    r,
    q,
    [
      [kB, k1 + 0.04, 0.36],
      [kB, k1 + 0.04, -0.36],
      [kB, k2 - 0.06, -0.36],
      [kB, k2 - 0.06, 0.36]
    ],
    { sv: 0.7, w: 0.04, c: '#5a3a28', sil: [[0.5, 0.45, 0.45]] }
  );
  dil(g, (kA + kB) / 2 + 0.08, k2, 0, kB - kA + 0.62, 0.1, kz * 2 + 0.5, HN, { b: 0.035, top: p => dk(KR(p), 0.92), dno: true });
  // zábradlí na nástavbě, záchranné kruhy, žebřík
  const zy = y2 + 0.1,
    zb = (P2: number[][], skip = -1) => {
      for (let i = 0; i < P2.length - 1; i++) {
        const [a, b] = [P2[i], P2[i + 1]],
          n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.95));
        for (let k = 0; k < n; k++)
          lat(g, [lp(a[0], b[0], k / n), zy, lp(a[1], b[1], k / n), lp(a[0], b[0], k / n), zy + 0.72, lp(a[1], b[1], k / n)], 0.03, 0.03, KR, {
            cap: false
          });
        if (i !== skip) for (const h of [0.36, 0.72]) lat(g, [a[0], zy + h, a[1], b[0], zy + h, b[1]], 0.03, 0.03, KR, { cap: false });
      }
    };
  zb(
    [
      [kA - 0.02, 1.78],
      [nA - 0.1, 1.78],
      [nA - 0.1, -1.78],
      [kA - 0.02, -1.78]
    ],
    V ? 0 : -1
  );
  zb([
    [nB + 0.1, 1.78],
    [nB + 0.1, -1.78]
  ]);
  zb([
    [kA, 1.78],
    [nB + 0.1, 1.78]
  ]);
  zb([
    [nB + 0.1, -1.78],
    [kA, -1.78]
  ]);
  for (const s of [1, -1]) if (!(V && s > 0)) g.at(-4.6, k0 + 0.48, s * (kz + 0.05), g => kruh(g, 0.3), s < 0 ? PI : 0);
  if (!V) g.at(-7.6, y2 + 0.5, 1.84, g => kruh(g, 0.3));
  // komín s oranžovým pruhem, větráky, světla, stožár
  g.push().t(-7.0, y2 + 0.08, 0);
  if (V) g.rz(-0.2);
  rot(g, B2([0.52, 0, 0.5, 0.12, 0.44, 0.16, 0.44, 0.62]), CE, { seg: 13 });
  rot(g, B2([0.452, 0.62, 0.448, 1.18]), OR, { seg: 13 });
  rot(g, B2([0.44, 1.18, 0.43, 1.62, 0.49, 1.66, 0.49, 1.76, 0.38, 1.76, 0.36, 1.4]), CE, { seg: 13 });
  g.at(0, 1.45, 0, g => rot(g, B2([0.37, 0, 0, 0]), '#0b0a09', { seg: 9 }));
  tyc(g, [-0.5, 0.1, 0.12, -0.5, 1.95, 0.12], 0.05, CE, { seg: 6 });
  g.pop();
  for (const z of [1.2, -1.2]) {
    g.push().t(-6.15, y2 + 0.08, z);
    tyc(g, [0, 0, 0, 0, 0.5, 0, 0.1, 0.66, 0, 0.26, 0.68, 0], [0.12, 0.12, 0.15, 0.2], KR, { seg: 8 });
    g.push()
      .t(0.265, 0.68, 0)
      .ry(PI / 2);
    disc(g, 0.19, '#120f0d', { seg: 8, mid: '#7a2f22' });
    g.pop();
    g.pop();
  }
  g.push().t(-5.35, k2 + 0.1, 0);
  if (V) g.rz(0.5);
  const vst = Math.min(1.25, 6.98 - k2 - 0.1);
  rot(g, B2([0.05, 0, 0.035, vst]), KR, { seg: 6 });
  lat(g, [0, vst * 0.62, -0.62, 0, vst * 0.62, 0.62], 0.035, 0.035, KR);
  g.pop();
  const sv = (x: number, y: number, z: number, c: Cl) => {
    const [k, e] = zar(c, 1.1);
    dil(g, x, y, z, 0.14, 0.17, 0.12, q.on ? k : dk(c, 0.55), { rovny: true, ao: 0, e: q.on ? e : -0.6 });
  };
  sv(-3.5, k2 + 0.1, 1.3, '#3aa860');
  sv(-3.5, k2 + 0.1, -1.3, '#c4362a');
  // světlomet na střeše kormidelny
  g.at(-3.28, k2 + 0.1, 0.35, g => rot(g, B2([0.06, 0, 0.04, 0.12]), CE, { seg: 6 }));
  rotX(g, -3.45, k2 + 0.34, 0.35, [0, 0, 0.13, 0.02, 0.15, 0.3], CE, 9);
  reflektor(g, -3.13, k2 + 0.34, 0.35, 0.14, q, { pryc: V, kruh: KR, hl: 0.03 });
  // člun na střeše nástavby
  if (!V && !up('nadrz')) {
    g.push().t(-7.05, y2 + 0.42, -1.18);
    const L = [
      [-0.85, 0.12, 0.22],
      [-0.4, 0.3, 0.02],
      [0.2, 0.32, 0],
      [0.62, 0.2, 0.08],
      [0.9, 0.02, 0.2]
    ];
    plast(
      g,
      L.map(
        ([x, w, h]) =>
          [
            [x, 0, -w],
            [x, 0.18 - h * 0.4, -w * 0.85],
            [x, 0.3 - h, 0],
            [x, 0.18 - h * 0.4, w * 0.85],
            [x, 0, w]
          ] as V3[]
      ),
      OR
    );
    g.pop();
  }
  if (q.zle)
    buch(g, od, [
      [3.5, 1.6, 2.4, 1.2, 0, 0, -0.35],
      [-6, 1.5, 2.3, 1.0, 0, 0, -0.22],
      [-3.2, 3.2, 1.7, 0.9, 0, 0, -0.2],
      [8.6, 2.4, 0.6, 1.0, -0.2, 0, -0.15],
      ...(V
        ? [
            [-4.4, 6, 0.8, 1.1, 0, -0.3, 0],
            [1.0, 2.6, -1.7, 1.2, 0, -0.25, 0.2]
          ]
        : [])
    ]);
  // ——— vylepšení ———
  if (up('nadrz')) {
    nadrz(g, -7.1, y2 + 0.45, 1.18, 0.34, 1.55, '#8c3b28', q);
    if (!up('korba')) for (const s of [1, -1]) (g.push().t(6.0 - 0.0, 0, 0), sudek(g, 0.1, Hd(0.81), s * 1.85, 0.26, 0.78, '#8c3b28', q), g.pop());
  }
  if (up('pancir')) {
    const e = 0.06;
    obe(g, () => {
      pancir(g, [kA - 0.02, k0 + 0.5, kz + e, kB + 0.02, k0 + 0.5, kz + e, kB + 0.02, k2 - 0.02, kz + e, kA - 0.02, k2 - 0.02, kz + e], q, {
        ny: 6,
        pr: [0.1, 0.62, 0.9, 0.78]
      });
      pancir(g, [nB - 1.6, y1 + 0.3, nzz + e, nB + 0.02, y1 + 0.3, nzz + e, nB + 0.02, y2 - 0.12, nzz + e, nB - 1.6, y2 - 0.12, nzz + e], q, {
        ny: 5,
        pr: [0.2, 0.5, 0.8, 0.64]
      });
      pancir(g, [nA + 0.05, y1 + 0.3, nzz + e, nA + 2.1, y1 + 0.3, nzz + e, nA + 2.1, y2 - 0.12, nzz + e, nA + 0.05, y2 - 0.12, nzz + e], q, {
        ny: 6,
        pr: [0.2, 0.5, 0.8, 0.64]
      });
    });
    pancir(g, [kB + e, k0 + 0.5, kz, kB + e, k0 + 0.5, -kz, kB + e, k2 - 0.02, -kz, kB + e, k2 - 0.02, kz], q, {
      ny: 6,
      pr: [0.08, 0.62, 0.92, 0.78]
    });
  }
  if (up('kulomet'))
    g.at(
      8.0,
      Hd(0.915) + 0.08,
      up('kulomet') ? 0.0 : 0,
      g => (rot(g, B2([0.55, 0, 0.5, 0.3, 0.42, 0.3, 0.42, 0.24]), '#4a4c40', { seg: 11 }), g.t(0, 0.2, 0), kulomet(g, q, { h: 0.42, k: 1.35 }))
    );
  if (up('kamna')) kominek(g, -3.05, y2 + 0.1, 1.42, 2.15, q, { R: 0.1 });
  if (up('radio')) antena(g, -4.3, k2 + 0.1, 1.2, 2.3);
  if (up('skrys')) skrys(g, 1.5, 0.12, 2.28, 1.9, 0.5, 0.42, q);
  g.pop();
}

/** Profil křídla (podíl hloubky od náběžné hrany, výška): zespodu dopředu a vrchem zpátky. */
const PROFIL = [
  [1, 0],
  [0.7, -0.012],
  [0.3, -0.032],
  [0.06, -0.026],
  [0, 0.012],
  [0.05, 0.05],
  [0.18, 0.088],
  [0.42, 0.098],
  [0.74, 0.05],
  [1, 0.004]
];
interface KriO {
  dih?: number;
  /** díl rozpětí s oblým koncem */ obl?: number;
  nz?: number;
  /** barvy: vršek, spodek, konec */ vrch: CF;
  spod: CF;
  konec?: CF;
}
/** Půlka křídla k +Z: náběžka x, výška y, od z0 do z1, hloubka ch. Plátno se mezi žebry trochu propadá. */
function kridlo(g: GB, x: number, y: number, z0: number, z1: number, ch: number, o: KriO) {
  const n = PROFIL.length - 1,
    m = o.nz ?? 18,
    ob = o.obl ?? 0.12,
    dih = o.dih ?? 0,
    k = (v: number) => (v < 1 - ob ? 1 : Math.sqrt(Math.max(0.03, 1 - ((v - 1 + ob) / ob) ** 2.4))),
    bod = (c: number, h: number, z: number, d = 0): V3 => {
      const v = (z - z0) / (z1 - z0),
        q = k(v);
      return [x - ch * (0.44 + (c - 0.44) * q), y + (z - z0) * dih + h * ch * Math.sqrt(q) + d, z];
    };
  patch(
    g,
    n,
    m,
    (u, v) => {
      const P = PROFIL[Math.round(u * n)];
      return bod(P[0], P[1], lp(z0, z1, v));
    },
    (p, u, v) => {
      const i = Math.round(u * n),
        z = Math.round(v * m) % 2 ? 0.94 : 1.05;
      return dk(bar(o.konec && v > 1 - ob * 1.05 ? o.konec : i > 3 ? o.vrch : o.spod, p), z * (i > 3 ? 1 : 0.8));
    }
  );
  // zavřený konec křídla
  const K = PROFIL.map(P => bod(P[0], P[1], z1)),
    kc = dk(bar(o.konec ?? o.vrch, K[0]), 0.8);
  for (let i = 1; i < n; i++) t3(g, K[0], K[i], K[i + 1], kc);
  return {
    bod,
    /** čára po vrchu křídla podél rozpětí */ podel(c: number, a: number, b: number, w = 0.03) {
      const h = lp(0.098, 0.05, (c - 0.42) / 0.32),
        P = bod(c, h, a, 0.012),
        Q = bod(c, h, b, 0.012);
      ln(g, P, Q, w, [0.12, 0.99, 0], '#23251f');
    },
    /** čára přes hloubku */ pres(z: number, c0 = 0.74, c1 = 0.99, w = 0.03) {
      ln(g, bod(c0, 0.05, z, 0.012), bod(c1, 0.004, z, 0.012), w, [0.12, 0.99, 0], '#23251f');
    }
  };
}
/** Dvouplošník: hvězdicový motor, vypouklá kabina, dvě křídla se vzpěrami a dráty, kola prostrčená lyžemi. */
function an2(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    ZE = lak('#5c6a4a', q, { bl: 0, f: 0.8, k: 0.8 }),
    SM = lak('#8b979a', q, { bl: 0, f: 0.9, k: 0.6, s: 4 }),
    AK = lak('#c4823a', q, { bl: 0, f: 1.5, k: 0.7, s: 6 }),
    KV = lak('#6e6b62', q, { bl: 0, f: 1.8, k: 0.8, s: 8 }),
    KR = lak('#d6cdb0', q, { bl: 0, f: 1.8, k: 0.8, s: 9 }),
    xc = 2.2,
    R = 0.34,
    na = 0.2,
    osaY = V ? 0.42 : R;
  // ═══ letadlo ve vodorovné poloze, počátek na ose motoru; na zemi stojí čumákem nahoru ═══
  g.push();
  g.t(xc, osaY, 0);
  if (V) g.rx(0.055);
  g.rz(V ? na - 0.012 : na).t(-1.6, 1.5, 0);
  const od = g.pos.length,
    // trup: x, spodek, vršek, půlšířka, hranatost
    T = [
      [3.5, -0.6, 0.6, 0.6, 2],
      [3.15, -0.68, 0.65, 0.64, 2.2],
      [2.65, -0.77, 0.69, 0.69, 2.6],
      [2.1, -0.83, 0.76, 0.72, 3],
      [1.6, -0.86, 1.0, 0.74, 3.4],
      [1.2, -0.87, 1.2, 0.75, 3.6],
      [0.4, -0.88, 1.22, 0.75, 3.8],
      [-0.45, -0.87, 1.2, 0.75, 3.8],
      [-1.1, -0.85, 1.17, 0.745, 3.6],
      [-1.75, -0.79, 1.12, 0.72, 3.3],
      [-2.6, -0.58, 1.02, 0.6, 2.8],
      [-3.5, -0.24, 0.88, 0.42, 2.4],
      [-4.4, 0.1, 0.77, 0.23, 2.2],
      [-5.05, 0.34, 0.7, 0.09, 2]
    ],
    // půlka obvodu od hřbetu k břichu: [cos, sin] nebo jen výška
    OB: [number, number][] = [
      [0, 0],
      [0, 0.38],
      [0, 0.7],
      [0, 0.91],
      [1, 0.75],
      [1, 0.42],
      [1, 0.05],
      [1, -0.32],
      [1, -0.68],
      [2, 0.91],
      [2, 0.7],
      [2, 0.38],
      [2, 0]
    ],
    no = (OB.length - 1) * 2,
    bodT = (i: number, S: number[], k = 0): V3 => {
      const j = i <= no / 2 ? i : no - i,
        [t, a] = OB[j],
        n = S[4],
        dop = (v: number) => Math.max(0, 1 - Math.abs(v) ** n) ** (1 / n),
        b = t === 1 ? 0 : a * dop(t ? 0.68 : 0.75),
        cy = t === 1 ? a : t === 0 ? dop(b) : -dop(b),
        cz = t === 1 ? dop(a) : b;
      return [S[0], (S[1] + S[2]) / 2 + ((S[2] - S[1]) / 2 + k) * cy, (S[3] + k) * cz * (i <= no / 2 ? 1 : -1)];
    },
    // řez trupu v libovolném místě
    rezT = (x: number) => {
      const i = Math.max(
        1,
        T.findIndex(t => t[0] <= x)
      );
      return T[i].map((w, j) => lp(w, T[i - 1][j], (x - T[i][0]) / (T[i - 1][0] - T[i][0])));
    },
    BA = (p: V3, y: number): C3 => {
      // rozhraní barev: hřbet zelený, břicho šedomodré
      const h = -0.36 + 0.55 * sst(-1.2, -4.6, p[0]) + 0.07 * Math.sin(p[0] * 2.3);
      return y > h ? ZE(p) : dk(SM(p), 0.85);
    };
  patch(
    g,
    no,
    T.length - 1,
    (u, v) => bodT(Math.round(u * no), T[T.length - 1 - Math.round(v * (T.length - 1))]),
    p => BA(p, p[1]),
    {
      wrap: true,
      // nákladní vrata na pravém boku
      hole: (i, k) => i >= 4 && i < 8 && (T.length - 2 - k === 7 || T.length - 2 - k === 8)
    }
  );
  celo(
    g,
    Array.from({ length: no }, (_, i) => bodT(i, T[T.length - 1])),
    ZE,
    true
  );
  // barevný pás kolem zádi
  patch(g, no, 1, (u, v) => bodT(Math.round(u * no), rezT(v ? -3.25 : -3.95), 0.008), AK, { wrap: true });
  // ——— nákladní prostor za vraty ———
  {
    const y0 = -0.54,
      y1 = 0.93,
      a = -1.75,
      b = -0.45,
      Z = 0.74,
      [t1, e1] = zar('#c8762c', 0.2),
      [t2] = zar('#6a3412', 0.2),
      L = q.on ? e1 : 0,
      c1: Cl = q.on ? t1 : '#2a2622',
      c2: Cl = q.on ? t2 : '#14110f';
    q4(g, [a, y0, -0.5], [b, y0, -0.5], [b, y1, -0.5], [a, y1, -0.5], c2, c2, c1, c1, L);
    q4(g, [a, y0, Z], [b, y0, Z], [b, y0, -0.5], [a, y0, -0.5], '#4a4034', '#4a4034', c2, c2);
    q4(g, [a, y0, Z], [a, y0, -0.5], [a, y1, -0.5], [a, y1, Z], c2, c2, c2, c1, L);
    q4(g, [b, y0, -0.5], [b, y0, Z], [b, y1, Z], [b, y1, -0.5], c2, c2, c1, c2, L);
    for (const [x0, yy0, x1, yy1] of [
      [a, y0, b, y0],
      [a, y1, b, y1],
      [a, y0, a, y1],
      [b, y0, b, y1]
    ])
      lat(g, [x0, yy0, Z + 0.005, x1, yy1, Z + 0.005], 0.05, 0.06, KV, { up: [0, 0, 1] });
    if (q.nak > 0) {
      bedna(g, -1.42, y0, 0.36, 0.52, 0.42, 0.5, '#8a6a42', q, 0.08);
      if (q.nak > 0.3) bedna(g, -0.84, y0, 0.32, 0.5, 0.5, 0.5, '#5f6a48', q, -0.06);
      if (q.nak > 0.5) pytel(g, -1.4, y0 + 0.42, 0.36, 0.5, 0.26, 0.42, '#a08a5e', q, 0.2);
    }
    // křídlo vrat otevřené dozadu, u vraku visí za jeden pant
    g.push().t(a - 0.02, y0, Z + 0.03);
    if (V) g.rz(-0.35).t(0, -0.12, 0.03);
    g.ry(PI + 0.12);
    plech(g, [0, 0.02, 0, 1.2, 0.02, 0, 1.2, 1.42, 0, 0, 1.42, 0], 0.045, p => dk(BA([-1.75, 0.1, p[0]], 0.1), 0.92), { nu: 2, nv: 2, rub: true });
    g.pop();
    // žebřík na zem
    if (!V) {
      for (const s of [-0.2, 0.2]) lat(g, [-1.1 + s, y0 + 0.02, Z + 0.06, -1.1 + s, -1.22 - 0.2 * s, Z + 0.42], 0.035, 0.05, KV, { cap: false });
      for (let i = 1; i < 4; i++)
        lat(g, [-1.31, lp(y0, -1.22, i / 4), Z + 0.06 + 0.36 * (i / 4), -0.89, lp(y0, -1.22, i / 4), Z + 0.06 + 0.36 * (i / 4)], 0.06, 0.03, KV, {
          cap: false
        });
    }
  }
  // ——— kulatá okna, spáry plechů ———
  obe(g, sd => {
    for (const x of sd > 0 ? [0.82, 0.12, -2.25] : [0.82, 0.12, -0.58, -1.28, -2.0])
      g.at(x, 0.44, x < -2 ? 0.672 : 0.746, g => {
        disc(g, 0.2, KV, { seg: 12 });
        g.t(0, 0, 0.008);
        const [c, e] = zar('#ffb050', 0.42);
        V
          ? disc(g, 0.16, '#070606', { seg: 12 })
          : disc(g, 0.16, q.on ? dk(c, 0.7) : '#3a4a4e', { seg: 12, mid: q.on ? c : '#8b9c9f', e: q.on ? e : SKLO });
      });
    for (const x of [2.62, 1.98, -2.32, -3.2]) {
      const S = rezT(x),
        P = [3, 4, 5, 6, 7, 8, 9].map(i => bodT(i, S));
      for (let i = 0; i < 6; i++)
        ln(
          g,
          [P[i][0], P[i][1], P[i][2] + 0.008],
          [P[i + 1][0], P[i + 1][1], P[i + 1][2] + 0.008],
          0.018,
          nrm([0, P[i][2] - P[i + 1][2] + 1e-4, P[i][1] - P[i + 1][1]]),
          dk('#2b2d26', 1)
        );
    }
  });
  g.at(-2.72, 0.14, -0.605, g => (g.ry(PI + 0.2), napis(g, '47', 0.42, p => KR(p), { t: 0.08 })));
  // ——— pilotní kabina: vypouklá okna z rovných tabulí ———
  const A = B3([2.6, 0.67, 0, 2.52, 0.61, 0.42, 2.12, 0.44, 0.82, 1.28, 0.44, 0.86]),
    B = B3([2.1, 1.3, 0, 2.04, 1.27, 0.38, 1.8, 1.14, 0.74, 1.28, 1.14, 0.79]),
    D = B3([2.68, 0.3, 0.6, 2.25, -0.1, 0.72, 1.28, -0.1, 0.752]),
    st = '#3a3d33';
  obe(g, sd => {
    const Z = (p: V3) => ZE([p[0], p[1], p[2] * sd]),
      tab = (a: V3, b: V3, c: V3, d: V3) => {
        const s = [0.25, 0.25, 0.25, 0.25],
          m = [0, 1, 2].map(i => a[i] * s[0] + b[i] * s[1] + c[i] * s[2] + d[i] * s[3]) as V3,
          z = (p: V3) => p.map((w, i) => lp(m[i], w, 0.87)) as V3;
        q4(g, a, b, c, d, dk(Z(a), 1.05), dk(Z(b), 1.05), dk(Z(c), 1.15), dk(Z(d), 1.15));
        okno(g, r, q, [z(a), z(b), z(c), z(d)], { sv: 0.75, w: 0.022, c: st });
      };
    tab(A[1], A[0], B[0], B[1]);
    tab(A[2], A[1], B[1], B[2]);
    // boční okno ve dvou tabulích
    const m0: V3 = [1.7, 0.44, 0.842],
      m1: V3 = [1.54, 1.14, 0.765];
    tab(m0, A[2], B[2], m1);
    tab(A[3], m0, m1, B[3]);
    // vyboulený plech pod okny a střecha kabiny
    q4(g, D[1], D[0], A[1], A[2], dk(Z(D[1]), 0.85), Z(D[0]), Z(A[1]), Z(A[2]));
    q4(g, D[2], D[1], A[2], A[3], dk(Z(D[2]), 0.85), dk(Z(D[1]), 0.85), Z(A[2]), Z(A[3]));
    q4(g, [1.12, -0.1, 0.74], D[2], A[3], [1.12, 0.44, 0.75], Z(D[2]), Z(D[2]), Z(A[3]), Z(A[3]));
    q4(g, [1.12, 0.44, 0.75], A[3], B[3], [1.12, 1.14, 0.7], Z(A[3]), Z(A[3]), Z(B[3]), Z(B[3]));
    const C0: V3 = [1.12, 1.42, 0],
      C1: V3 = [1.12, 1.4, 0.4],
      C2: V3 = [1.12, 1.2, 0.77];
    for (const [a, b, c, d] of [
      [B[1], B[0], C0, C1],
      [B[2], B[1], C1, C2]
    ])
      q4(g, a, b, c, d, Z(a), Z(b), Z(c), Z(d));
    t3(g, B[3], B[2], C2, Z(B[3]), Z(B[2]), Z(C2));
  });
  // ——— motor ———
  const kryt = [
      [0.61, 0],
      [0.68, 0.12],
      [0.695, 0.5],
      [0.68, 0.8],
      [0.62, 0.98],
      [0.55, 1.03],
      [0.5, 0.98],
      [0.49, 0.72]
    ],
    plast2 = (a0: number, a1: number, n: number) =>
      patch(
        g,
        n,
        kryt.length - 1,
        (u, v) => {
          const [R, x] = kryt[Math.round(v * (kryt.length - 1))],
            a = lp(a0, a1, u);
          return [3.48 + x, Math.cos(a) * R, Math.sin(a) * R];
        },
        (p, u, v) => dk(v > 0.8 ? C('#2a2622') : v < 0.1 ? dk(AK(p), 0.7) : AK(p), lp(0.72, 1.08, sst(-0.7, 0.6, p[1]))),
        { wrap: a1 - a0 > 6 }
      );
  if (V) {
    // horní půlka krytu je odklopená na bok
    plast2(PI * 0.42, PI * 1.62, 12);
    g.push().t(0, 0.12, -0.66).rx(-1.75).t(0, -0.12, 0.66);
    plast2(-PI * 0.38, PI * 0.42, 8);
    g.pop();
  } else plast2(0, TAU, 20);
  rotX(g, 3.5, 0, 0, [0.6, 0, 0, 0.01], '#1b1816', 14);
  rotX(g, 4.12, 0, 0, [0.52, -0.02, 0, 0], '#171412', 12);
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * TAU,
      [c, s] = [Math.cos(a), Math.sin(a)];
    tyc(
      g,
      [4.22, c * 0.16, s * 0.16, 4.22, c * 0.34, s * 0.34, 4.22, c * 0.52, s * 0.52],
      [0.095, 0.11, 0.085],
      p => mx(dk(KV(p), 0.8), '#5b3a26', q.rez),
      { seg: 6, cap: true, e: KOV * 0.6 }
    );
  }
  rotX(g, 4.16, 0, 0, [0.25, 0, 0.24, 0.16, 0.14, 0.32, 0.12, 0.42, 0.07, 0.5, 0, 0.52], p => dk(KV(p), 1.15), 12, { e: KOV });
  // výfuk po pravém boku a chladič oleje pod krytem
  had(g, [3.7, -0.4, 0.56, 3.45, -0.42, 0.68, 3.1, -0.42, 0.78, 2.82, -0.46, 0.86], 5, 0.07, p => mx('#3c2f28', '#6a4630', nz(p[0] * 5, 2)), {
    seg: 7,
    e: KOV * 0.5
  });
  dil(g, 3.55, -0.86, 0, 0.7, 0.24, 0.36, p => dk(AK(p), 0.6), { b: 0.05 });
  // vrtule
  g.push().t(4.58, 0, 0).rx(0.42);
  for (let i = 0; i < 4; i++) {
    if (V && i === 1) continue;
    g.push().rx((i * PI) / 2);
    const oh = V ? [0.55, 0, 0.75, 0.2][i] : 0,
      L = [
        [0.06, 0.06, 1.1],
        [0.3, 0.1, 0.85],
        [0.62, 0.125, 0.6],
        [0.98, 0.115, 0.42],
        [1.2, 0.09, 0.34],
        [1.33, 0.035, 0.3]
      ];
    for (const s of [1, -1])
      patch(
        g,
        1,
        L.length - 1,
        (u, v) => {
          const [y, w, t] = L[Math.round(v * (L.length - 1))],
            d = (u * 2 - 1) * w * s;
          return [d * Math.sin(t) - oh * (y / 1.33) ** 2.2 + 0.012 * s, y * (1 - 0.16 * oh * (y / 1.33)), d * Math.cos(t)];
        },
        (p, u, v) => (v > 0.75 ? C('#c49a3a') : dk(mx('#34332f', '#6b3f26', q.rez * nz(p[1] * 6, i)), 1)),
        { e: KOV * 0.5, flip: true }
      );
    g.pop();
  }
  g.pop();
  // ——— křídla ———
  const KH: KriO = { vrch: ZE, spod: SM, konec: AK, dih: 0.022, obl: 0.09, nz: 26 },
    KD: KriO = { vrch: ZE, spod: SM, konec: AK, dih: 0.03, obl: 0.1, nz: 20 },
    hx0 = 1.24,
    hy0 = 1.36,
    dx0 = 1.02,
    dy0 = -0.76,
    zS = 4.45,
    // u vraku chybí na pravém horním křídle plátno od z = lom
    lom = 4.75;
  obe(g, sd => {
    const Z = (c: (p: V3) => C3) => (p: V3) => c([p[0], p[1], p[2] * sd]),
      H = { ...KH, vrch: Z(ZE), spod: Z(SM), konec: Z(AK) },
      Do = { ...KD, vrch: Z(ZE), spod: Z(SM), konec: Z(AK) };
    if (V && sd > 0) {
      const w = kridlo(g, hx0, hy0, 0, lom, 1.9, { ...H, obl: 0.0001, konec: undefined, nz: 17 }),
        yy = (z: number) => hy0 + z * KH.dih! + 0.06,
        dr = drev('#8a6c44', q);
      w.podel(0.74, 0.8, 3.2);
      w.pres(0.8);
      // holá kostra: nosníky, žebra, cáry plátna
      for (const [c, k] of [
        [0.2, 7.1],
        [0.66, 6.5]
      ])
        lat(g, [hx0 - 1.9 * c, yy(lom - 0.05), lom - 0.05, hx0 - 1.9 * c, yy(k) - 0.12, k], 0.05, 0.12, dr, { n: 4 });
      for (let i = 0; i < 6; i++) {
        const z = lom + 0.12 + i * 0.44,
          kr = i > 4 ? 0.6 : i === 3 ? 0.45 : 1;
        lat(g, [hx0 - 0.02, yy(z) - 0.03, z, hx0 - 1.9 * 0.5 * kr, yy(z) + 0.05, z + 0.02], 0.03, 0.1, dr, { cap: true });
        if (kr === 1) lat(g, [hx0 - 0.95, yy(z) + 0.05, z + 0.02, hx0 - 1.84, yy(z) - 0.05, z + 0.03], 0.03, 0.07, dr, { cap: true });
      }
      tyc(g, [hx0, yy(lom), lom, hx0 + 0.01, yy(6) - 0.02, 6, hx0 - 0.08, yy(6.9) - 0.16, 6.9], 0.03, KV, { seg: 4 });
      for (const [x, z, a, b] of [
        [0.9, lom, 0.5, 0.5],
        [0.2, lom, -0.4, 0.7],
        [-0.45, lom, 0.35, 0.42],
        [0.85, lom + 0.95, 0.4, -0.35]
      ]) {
        const y = yy(z) + 0.05;
        for (const s of [1, -1])
          t3(
            g,
            [x, y, z],
            s > 0 ? [x - a, y, z] : [x - a * 0.4, y - 0.3, z + b],
            s > 0 ? [x - a * 0.4, y - 0.3, z + b] : [x - a, y, z],
            Z(ZE)([x, y, z]),
            '#4a4a38',
            '#3a3a2e',
            PLACHTA,
            0.05
          );
      }
    } else {
      const w = kridlo(g, hx0, hy0, 0, 7.22, 1.9, H);
      w.podel(0.74, 0.8, 6.5);
      for (const z of [0.8, 3.6, 6.5]) w.pres(z);
      w.podel(0.1, 1.2, 6.4, 0.022);
      // číslo na křídle, čitelné zpředu
      if (sd > 0)
        napis(g, '4170', 0.92, p => KR(p), {
          t: 0.15,
          n: 2,
          f: (x, y) => {
            const c = 0.2 + y / 1.9,
              h = lp(0.092, 0.06, sst(0.42, 0.72, c));
            return w.bod(c, c < 0.2 ? 0.09 : h, 4.05 - x, 0.022);
          }
        });
    }
    const d = kridlo(g, dx0, dy0, 0.62, 5.55, 1.55, Do);
    d.podel(0.74, 0.9, 5.1);
    for (const z of [0.9, 3.1, 5.1]) d.pres(z);
    // přechod spodního křídla do trupu
    dil(g, dx0 - 0.78, dy0 - 0.07, 0.66, 1.35, 0.17, 0.26, p => dk(ZE([p[0], p[1], p[2] * sd]), 0.85), { b: 0.06 });
    // vzpěry mezi křídly a jejich patky
    const zy0 = dy0 + (zS - 0.62) * KD.dih! + 0.1,
      zy1 = hy0 + zS * KH.dih! - 0.04;
    if (!(V && sd > 0)) lat(g, [dx0 - 0.6, zy0, zS, hx0 - 0.72, zy1, zS], 0.075, 0.4, Z(ZE), { n: 3, up: [1, 0, 0], cap: false });
    else lat(g, [dx0 - 0.6, zy0, zS, hx0 - 0.5, zy1 - 0.55, zS + 0.35], 0.075, 0.38, Z(ZE), { n: 3, up: [1, 0, 0] });
    dil(g, dx0 - 0.62, zy0 - 0.05, zS, 0.95, 0.1, 0.12, Z(KV), { b: 0.04 });
    dil(g, hx0 - 0.76, zy1 - 0.07, zS, 1.05, 0.1, 0.12, Z(KV), { b: 0.04 });
    // nosné a přistávací dráty
    const dw = (a: number[], b: number[]) => tyc(g, [...a, ...b], 0.013, '#1f1e1b', { seg: 3 });
    for (const x of [0, -0.42]) {
      if (V && sd > 0 && x < 0) continue;
      dw([dx0 - 0.4 + x, dy0 + 0.05, 0.76], [hx0 - 0.55 + x, zy1, zS - 0.06]);
      dw([hx0 - 0.55 + x, hy0 - 0.02, 0.62], [dx0 - 0.42 + x, zy0, zS - 0.06]);
    }
    // kratší vzpěry nad trupem
    for (const x of [0.86, -0.3]) lat(g, [x, 1.05, 0.62, x - 0.02, 1.36, 0.5], 0.05, 0.12, KV, { up: [1, 0, 0], cap: false });
    // přistávací světlo v náběžné hraně, poziční světla na koncích
    reflektor(g, dx0 + 0.02, dy0 + 0.1, 2.35, 0.12, q, { pryc: V, kruh: KR, hl: 0.03, seg: 10 });
    const [pk, pe] = zar(sd > 0 ? '#3aa860' : '#c4362a', 1.1);
    if (!(V && sd > 0))
      dil(g, hx0 - 0.62, hy0 + 7.1 * KH.dih! + 0.06, 7.13, 0.16, 0.07, 0.1, q.on ? pk : dk(sd > 0 ? '#3aa860' : '#c4362a', 0.55), {
        rovny: true,
        ao: 0,
        e: q.on ? pe : -0.6
      });
  });
  // ——— ocas ———
  const ky: V2[] = [
      [-3.35, 0.84],
      [-3.95, 1.12],
      [-4.22, 1.72],
      [-4.27, 1.84],
      [-5.27, 1.84],
      [-5.3, 1.7],
      [-5.33, 1.3],
      [-5.32, 0.9],
      [-5.24, 0.36],
      [-5.0, 0.3],
      [-4.9, 0.7]
    ],
    kv: V2[] = [
      [-4.27, 1.84],
      [-4.42, 2.12],
      [-4.55, 2.24],
      [-4.72, 2.31],
      [-4.98, 2.31],
      [-5.14, 2.2],
      [-5.22, 2.05],
      [-5.27, 1.84]
    ];
  g.at(0, 0, 0.05, g => (ext(g, ky, 0.1, p => ZE([p[0], p[1], 0]), ZE), ext(g, kv, 0.1, p => AK([p[0], p[1], 0]), AK)));
  for (const s of [1, -1]) {
    ln(g, [-4.66, 0.5, s * 0.056], [-4.72, 2.26, s * 0.056], 0.03, [0, 0, s], '#23251f');
    g.at(-4.99, 1.2, s * 0.058, g => napis(g, '47', 0.3, p => KR(p), { t: 0.055 }), s > 0 ? 0 : PI);
  }
  obe(g, sd => {
    const Z = (c: (p: V3) => C3) => (p: V3) => c([p[0], p[1], p[2] * sd]);
    if (V && sd > 0) {
      g.push().t(-4.4, 0.62, 0.1).rx(0.42).t(4.4, -0.62, -0.1);
    }
    const w = kridlo(g, -3.98, 0.62, 0.08, 2.72, 1.22, { vrch: Z(ZE), spod: Z(SM), dih: 0, obl: 0.22, nz: 12 });
    w.podel(0.58, 0.25, 2.35, 0.026);
    lat(g, [-4.45, 0.2, 0.14, -4.5, 0.58, 1.55], 0.05, 0.09, KV, { cap: false });
    if (V && sd > 0) g.pop();
  });
  // ——— podvozek: vzpěry k ose kol ———
  obe(g, sd => {
    const Z = (p: V3) => KV([p[0], p[1], p[2] * sd]);
    lat(g, [2.25, -0.76, 0.42, 1.62, -1.5, 1.2], 0.08, 0.14, Z);
    lat(g, [1.15, -0.8, 0.5, 1.58, -1.5, 1.2], 0.08, 0.14, Z);
    tyc(
      g,
      [1.72, -0.3, 0.7, 1.66, -0.75, 1.0, 1.6, -1.46, 1.24],
      [0.075, 0.075, 0.045],
      p => (p[1] > -0.8 ? ZE([p[0], p[1], p[2] * sd]) : C('#9a968a')),
      { seg: 7, e: KOV * 0.6 }
    );
    tyc(g, [1.6, -1.5, 1.1, 1.6, -1.5, 1.36], 0.06, OCEL, { seg: 6, cap: true, e: KOV });
  });
  tyc(g, [-4.35, 0.14, 0, -4.52, -0.16, 0, -4.6, -0.42, 0], [0.07, 0.06, 0.05], KV, { seg: 6 });
  // ——— náklad přivázaný na spodních křídlech ———
  if (!V && q.nak > 0.25)
    obe(g, sd => {
      const y = dy0 + 0.13,
        c = sd > 0 ? '#8a6a42' : '#66684a';
      bedna(g, 0.35, y, 1.22, 0.72, 0.36, 0.56, c, q, 0.04);
      if (q.nak > 0.5) pytel(g, 0.36, y, 1.86, 0.74, 0.3, 0.5, '#a08a5e', q, 0.3);
      if (q.nak > 0.8) kufr(g, 0.36, y + 0.36, 1.22, 0.56, 0.2, 0.4, '#6a3f2a', q, 0.1);
      for (const x of [0.16, 0.54])
        tyc(
          g,
          [
            x,
            y - 0.02,
            0.86,
            x,
            y + 0.4 + (q.nak > 0.8 ? 0.17 : 0),
            1.02,
            x,
            y + 0.4 + (q.nak > 0.8 ? 0.17 : 0),
            1.42,
            x,
            y + (q.nak > 0.5 ? 0.34 : 0),
            q.nak > 0.5 ? 1.86 : 1.56,
            x,
            y - 0.02,
            q.nak > 0.5 ? 2.18 : 1.6
          ],
          0.014,
          '#b39a68',
          { seg: 3 }
        );
    });
  if (q.zle)
    buch(g, od, [
      [-2.4, 0.4, 0.6, 0.9, 0, -0.05, -0.2],
      [0.5, 1.4, -5.6, 1.4, 0, -0.16, 0],
      [3.9, 0.1, 0.66, 0.6, 0, -0.05, -0.12],
      ...(V
        ? [
            [0.4, 1.45, -7.0, 2.4, 0, -0.75, 0],
            [0.3, -0.6, 5.3, 1.6, 0, 0.3, 0],
            [-1.0, 1.15, 0, 1.0, 0, -0.22, 0],
            [-4.9, 2.2, 0, 0.9, 0, -0.1, 0.35]
          ]
        : [])
    ]);
  // ——— vylepšení ———
  if (up('nadrz')) {
    for (const x of [0.75, -0.25]) dil(g, x, 1.5, 0, 0.1, 0.14, 0.5, KV, { rovny: true });
    nadrz(g, 0.26, 1.88, 0, 0.29, 1.75, '#8c3b28', q);
  }
  if (up('kulomet'))
    g.at(
      -1.36,
      1.12,
      0,
      g => (rot(g, B2([0.44, 0, 0.44, 0.09, 0.36, 0.09, 0.36, 0.02]), '#4a4c40', { seg: 12 }), g.t(0, 0.02, 0), kulomet(g, q, { h: 0.3, k: 1.15 })),
      PI - 0.6
    );
  if (up('kamna')) kominek(g, -2.3, 0.98, 0.3, 0.8, q, { R: 0.07 });
  if (up('radio')) {
    antena(g, 1.45, 1.4, 0.3, 1.45);
    tyc(g, [0.1, 1.55, 0.05, -4.72, 2.32, 0], 0.012, '#1f1e1b', { seg: 3 });
  }
  if (up('skrys')) skrys(g, -0.95, -1.12, 0, 1.15, 0.3, 0.86, q);
  g.pop();
  // ═══ kola a lyže stojí na zemi rovně ═══
  const lyze = (x: number, z: number, a: number, b: number, w: number) => {
    const Lc = lak('#8f8a78', q, { bl: 0, f: 2.5, k: 0.8, s: 12 }),
      P = [
        [-a, 0.085, 1],
        [-a * 0.4, 0.08, 1],
        [b * 0.5, 0.08, 1],
        [b * 0.78, 0.13, 0.94],
        [b * 0.93, 0.24, 0.8],
        [b, 0.38, 0.55]
      ];
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, y0, k0] = P[i],
        [x1, y1, k1] = P[i + 1],
        c = (p: V3) => (i > 2 ? AK(p) : Lc(p)),
        Q = (x: number, y: number, s: number, k: number, d: number): V3 => [x, y - d, z + (s * w * k) / 2],
        V4 = (s0: number, s1: number, d: number, f: boolean) => {
          const p = [Q(x + x0, y0, s0, k0, d), Q(x + x0, y0, s1, k0, d), Q(x + x1, y1, s1, k1, d), Q(x + x1, y1, s0, k1, d)];
          f
            ? q4(g, p[0], p[1], p[2], p[3], c(p[0]), c(p[1]), c(p[2]), c(p[3]))
            : q4(g, p[0], p[3], p[2], p[1], '#3a352c', '#3a352c', '#3a352c', '#3a352c');
        };
      V4(-1, 1, 0, true);
      V4(-1, 1, 0.045, false);
      for (const s of [1, -1]) {
        const p = [Q(x + x0, y0, s, k0, 0.045), Q(x + x1, y1, s, k1, 0.045), Q(x + x1, y1, s, k1, 0), Q(x + x0, y0, s, k0, 0)];
        s > 0 ? q4(g, p[0], p[1], p[2], p[3], '#5b5648') : q4(g, p[1], p[0], p[3], p[2], '#5b5648');
      }
      if (i === P.length - 2) lat(g, [x + x1, y1 - 0.02, z - (w * k1) / 2, x + x1, y1 - 0.02, z + (w * k1) / 2], 0.03, 0.06, '#5b5648');
    }
  };
  if (V) {
    // hranice z trámů pod osami, jedna lyže leží vedle
    const w = drev('#6b543a', q);
    for (const z of [-1.24, 1.24])
      for (let i = 0; i < 2; i++) dil(g, xc + (i ? 0 : 0), i * 0.17, z, i ? 0.24 : 0.9, 0.16, i ? 0.8 : 0.24, w, { rovny: true });
    dil(g, -4.2, 0, 0, 0.3, 0.2, 0.9, w, { rovny: true });
    g.push().t(3.5, -0.05, 2.5).ry(0.5);
    lyze(0, 0, 0.95, 1.15, 0.42);
    g.pop();
  } else {
    for (const s of [1, -1]) {
      lyze(xc, s * 1.36, 1.0, 1.25, 0.44);
      g.push().t(xc, R, s * 1.36);
      if (s < 0) g.ry(PI);
      kolo(g, R, 0.2, p => KR([p[0] + s, p[1], p[2]]), { seg: 14, k: 0.52 });
      g.pop();
      for (const [a, b] of [
        [0.72, 0.11],
        [-0.78, 0.1]
      ])
        tyc(g, [xc + a, b, s * 1.24, xc + a * 0.12, R + 0.1, s * 1.22], 0.022, OCEL, { seg: 4, e: KOV });
    }
    const tx = xc + (-6.2 * Math.cos(na) - 1.08 * Math.sin(na));
    lyze(tx, 0, 0.32, 0.45, 0.24);
    g.at(tx, 0.16, 0.0, g => kolo(g, 0.16, 0.11, KV, { seg: 10, k: 0.5 }));
    g.at(tx, 0.16, 0.0, g => kolo(g, 0.16, 0.11, KV, { seg: 10, k: 0.5 }), PI);
  }
}

// ═════════════ seznamy ═════════════
export const DEF_AUTA: Record<string, PropDef> = {
  kolo: { w: 2, d: 1, h: 1.2, solid: true, cs: 'Kolo' },
  sane: { w: 3, d: 1, h: 1.1, solid: true, cs: 'Psí sáně' },
  ural: { w: 3, d: 2, h: 1.2, solid: true, cs: 'Ural se sajdkárou' },
  ziguli: { w: 5, d: 2, h: 1.6, solid: true, cs: 'Žiguli' },
  uaz: { w: 5, d: 2, h: 2.2, solid: true, cs: 'Bochánek' },
  zil: { w: 8, d: 3, h: 2.9, solid: true, cs: 'ZiL' },
  kamaz: { w: 10, d: 3, h: 3, solid: true, cs: 'KamAZ' },
  vlak: { w: 22, d: 3, h: 4, solid: true, cs: 'Vlak' },
  lod: { w: 20, d: 6, h: 7, solid: true, cs: 'Loď' },
  an2: { w: 11, d: 15, h: 4, solid: true, cs: 'An-2' }
};
export const AUTA3D: Record<string, (g: GB, r: Rng, o: AutoOpt) => void> = { kolo: kolo_, sane, ural, ziguli, uaz, zil, kamaz, vlak, lod, an2 };
export const SVETLA_AUTA: Partial<Record<string, Svetlo & { x?: number }>> = {
  kolo: { color: 0xffcf8a, int: 2.5, dist: 5, y: 0.9, x: 1.5 },
  sane: { color: 0xffb35a, int: 3, dist: 5, y: 1.1, x: -1.5, flicker: 0.4 },
  ural: { color: 0xffcf8a, int: 4, dist: 7, y: 1, x: 2.4, z: -0.4 },
  ziguli: { color: 0xffcf8a, int: 5, dist: 8, y: 1.1, x: 3.4 },
  uaz: { color: 0xffcf8a, int: 6, dist: 9, y: 1.3, x: 3.5 },
  zil: { color: 0xffcf8a, int: 8, dist: 10, y: 1.6, x: 5 },
  kamaz: { color: 0xffcf8a, int: 8, dist: 10, y: 1.4, x: 6 },
  vlak: { color: 0xffcf8a, int: 12, dist: 14, y: 2.4, x: 12 },
  lod: { color: 0xffc070, int: 14, dist: 15, y: 5, x: -1.5 },
  an2: { color: 0xffd8a0, int: 9, dist: 11, y: 1.6, x: 6.2 }
};

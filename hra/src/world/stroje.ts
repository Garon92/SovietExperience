// Stroje na dvoře: výroba, elektřina, obrana a haldy surovin. Stejná stavebnice jako props-street.ts (jen barvy vrcholů a svit).
// Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z. Horní plocha pásu je 0.34 m, násypky a výstupy sedí k ní.
import type { GB } from '../render/geo';
import { rng, hash, Rng } from '../core/rng';
import {
  V2,
  V3,
  Cl,
  CF,
  PI,
  TAU,
  mx,
  dk,
  hx,
  sst,
  lp,
  nz,
  nz2,
  worn,
  q4,
  t3,
  patch,
  pn,
  bb,
  pipe,
  crv,
  arc,
  ext,
  tiles,
  ln,
  disc,
  blob,
  mound,
  chunk,
  bag,
  tyre,
  txt,
  shard,
  SOOT
} from './props-street';
import { STROJE2, CASTI2, KOUR2, KRESLI2, DILY2 } from './stroje2';
import { STROJE3, CASTI3, KOUR3, KRESLI3, DILY3 } from './stroje3';
import { STROJE4, CASTI4, KOUR4, KRESLI4, DILY4 } from './stroje4';
// zvenku se kreslení bere odsud: kdo by sáhl rovnou na stroje2–4, rozbil by pořadí načítání (hlídá to tools/build.mjs)
export { kresliHlavici, kresliTrubku, kresliVozik } from './stroje3';
export {
  kresliVozik3,
  ZAROVKY,
  CAJ_MISTA,
  CAJ_Y,
  kresliHlaven,
  kresliHlavenVeze,
  kresliKontejnery,
  kresliPlat,
  kresliSondu,
  kresliTeplovod,
  RAMPA_OSA,
  TEPLOVOD_Y
} from './stroje4';

export interface StrojDef {
  w: number;
  d: number;
  h: number;
  cs: string;
}
export const STROJE = {
  rypadlo: { w: 2, d: 2, h: 2.4, cs: 'Rypadlo' },
  kotel: { w: 2, d: 2, h: 3.6, cs: 'Kotel' },
  pec: { w: 2, d: 2, h: 2.8, cs: 'Pec' },
  dilna: { w: 2, d: 2, h: 1.9, cs: 'Dílna' },
  municka: { w: 2, d: 2, h: 1.8, cs: 'Muniční dílna' },
  elektro: { w: 2, d: 2, h: 1.8, cs: 'Elektrodílna' },
  tavic: { w: 2, d: 2, h: 2, cs: 'Tavič sněhu' },
  sklenik: { w: 2, d: 2, h: 1.9, cs: 'Skleník' },
  pekarna: { w: 2, d: 2, h: 2.3, cs: 'Pekárna' },
  palirna: { w: 2, d: 2, h: 2.2, cs: 'Palírna' },
  sklad: { w: 2, d: 2, h: 1.7, cs: 'Sklad' },
  vydej: { w: 1, d: 1, h: 1.1, cs: 'Výdej' },
  vyhybka: { w: 1, d: 1, h: 0.55, cs: 'Výhybka' },
  sloup: { w: 1, d: 1, h: 4, cs: 'Sloup' },
  plot: { w: 1, d: 1, h: 1.25, cs: 'Zábrana' },
  kulomet: { w: 1, d: 1, h: 1.3, cs: 'Kulomet' },
  reflektor: { w: 1, d: 1, h: 2.8, cs: 'Reflektor' },
  halda_uhli: { w: 3, d: 3, h: 1.1, cs: 'Uhelná halda' },
  halda_srot: { w: 3, d: 3, h: 1.2, cs: 'Hromada šrotu' },
  halda_ruina: { w: 3, d: 3, h: 1.1, cs: 'Suť' },
  ...STROJE2,
  ...STROJE3,
  ...STROJE4
} as const satisfies Record<string, StrojDef>;
export type StrojKind = keyof typeof STROJE;

/** Pohyblivé díly: poloha osy, osa otáčení a otáčky za sekundu (kulomet a reflektor natáčí hra podle osy y). */
export const CASTI: Partial<Record<StrojKind, { x: number; y: number; z: number; ax: 'x' | 'y' | 'z'; sp: number; kyv?: number }>> = {
  ...CASTI2,
  ...CASTI3,
  ...CASTI4,
  rypadlo: { x: 0.46, y: 0.92, z: -0.34, ax: 'x', sp: 0.2 },
  kotel: { x: 0.84, y: 0.72, z: -0.12, ax: 'x', sp: 0.9 },
  dilna: { x: 0.86, y: 0.98, z: 0.36, ax: 'x', sp: 2.2 },
  municka: { x: -0.28, y: 1.66, z: -0.2, ax: 'y', sp: 0.45 },
  vyhybka: { x: 0, y: 0.37, z: 0, ax: 'y', sp: 0.35 },
  kulomet: { x: 0, y: 0.66, z: 0, ax: 'y', sp: 0 },
  reflektor: { x: 0, y: 2.34, z: 0, ax: 'y', sp: 0 }
};
/** Odkud jde kouř nebo pára. */
export const KOUR: Partial<Record<StrojKind, [number, number, number]>> = {
  ...KOUR2,
  ...KOUR3,
  ...KOUR4,
  rypadlo: [-0.62, 1.75, -0.42],
  kotel: [-0.55, 3.62, -0.76],
  pec: [0, 2.42, -0.08],
  tavic: [0, 1.35, 0.05],
  pekarna: [-0.22, 2.28, -0.74],
  palirna: [-0.42, 2.18, -0.3]
};

type Draw = (g: GB, r: Rng, o: { on?: boolean }) => void;
// ═════════════ díly, které se opakují ═════════════
// Svit: tmavá barva a silné e, aby žár neopálilo světlo hry a zůstal barevný.
export const HOT = dk('#ff7f22', 0.34),
  MELT = dk('#ffae42', 0.36),
  WARM = dk('#ffbf6a', 0.42),
  COLD = '#15110f',
  KOV = '#8d8b83',
  LITINA = '#3b3a36',
  DREVO = '#7d6242',
  MED = '#ad6438',
  MOSAZ = '#b08d42',
  ZELENA = '#4c5a37';
export const CIHLA: Cl[] = ['#7d4632', '#8c543a', '#6a3b2b', '#96633f', '#5e3b31'];
type BO = { e?: number; ao?: number; ry?: number; rx?: number; rz?: number; top?: Cl; j?: number };
/** Kvádr se spodkem ve [x,y,z]. */
export const bx = (g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, o: BO = {}) => {
  g.push().t(x, y, z);
  if (o.ry) g.ry(o.ry);
  if (o.rx) g.rx(o.rx);
  if (o.rz) g.rz(o.rz);
  g.box(w, h, d, hx(c), { e: o.e, ao: o.ao, j: o.j, top: o.top === undefined ? undefined : hx(o.top) });
  g.pop();
};
/** Kvádr s odřenými hranami. */
export const BB = (g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: CF, b = 0.015) => {
  g.push().t(x, y, z);
  bb(g, w, h, d, c, { b });
  g.pop();
};
/** Válec se středem ve [x,y,z] a osou ax, oba konce zavřené. */
export const val = (g: GB, x: number, y: number, z: number, ax: 'x' | 'y' | 'z', R: number, L: number, c: Cl, seg = 9, cap: Cl = c) => {
  g.push().t(x, y, z);
  if (ax == 'x') g.rz(-PI / 2);
  if (ax == 'z') g.rx(PI / 2);
  g.t(0, -L / 2, 0);
  g.lathe(
    [
      [R, 0],
      [R, L]
    ],
    hx(c),
    { seg, ao: 0, j: 0.08 },
    false
  );
  g.lathe(
    [
      [R, L],
      [0, L]
    ],
    hx(cap),
    { seg, ao: 0, j: 0.03 },
    false
  );
  g.lathe(
    [
      [0, 0],
      [R, 0]
    ],
    hx(dk(cap, 0.8)),
    { seg, ao: 0, j: 0.03 },
    false
  );
  g.pop();
};
/** Trám z a do b (čtyřhranný). */
export const tram = (g: GB, a: V3, b: V3, q: number, c: CF, seg = 4) => pipe(g, [a, b], q, c, { seg, cap: true });
/** Kresli na boku q (0 = čelo +Z, 1 = +X, 2 = −Z, 3 = −X) ve vzdálenosti d od středu. */
export const strana = (g: GB, q: number, d: number, f: (g: GB) => void) => {
  g.push()
    .ry((q * PI) / 2)
    .t(0, 0, d);
  f(g);
  g.pop();
};
/** Zdivo na stěně w×h čelem k +Z, spodek y=0: cihly na vazbu, soot = začouzení 0..1, hole = kde není. */
function zdivo(
  g: GB,
  w: number,
  h: number,
  nx: number,
  ny: number,
  o: { soot?: (x: number, y: number) => number; hole?: (x: number, y: number) => boolean; pal?: Cl[] } = {}
) {
  const bw = w / nx,
    bh = h / ny;
  for (let k = 0; k < ny; k++) {
    let x = -w / 2,
      i = 0;
    const y = k * bh;
    while (x < w / 2 - 1e-4) {
      const x1 = Math.min(w / 2, x + (!i && k % 2 ? bw / 2 : bw)),
        m = (x + x1) / 2;
      i++;
      if (!o.hole?.(m, y + bh / 2)) {
        const c = dk(mx(g.r.pick(o.pal ?? CIHLA), SOOT, o.soot?.(m, y + bh / 2) ?? 0), g.r.f(0.84, 1.16)),
          b = dk(c, 0.7);
        q4(g, [x, y, 0], [x1, y, 0], [x1, y + bh, 0], [x, y + bh, 0], b, b, c, c);
      }
      x = x1;
    }
  }
}
/** Zděný hranol se spodkem ve [x,y,z] a víkem. */
const zed = (
  g: GB,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  ny: number,
  o: { soot?: (x: number, y: number) => number; hole?: (x: number, y: number, q: number) => boolean; pal?: Cl[]; top?: Cl; bw?: number } = {}
) => {
  g.push().t(x, y, z);
  for (let q = 0; q < 4; q++) {
    const W = q % 2 ? d : w;
    strana(g, q, (q % 2 ? w : d) / 2, g =>
      zdivo(g, W, h, Math.max(1, Math.round(W / (o.bw ?? 0.27))), ny, { ...o, hole: o.hole && ((x, y) => o.hole!(x, y, q)) })
    );
  }
  const t = o.top ?? '#6d4636';
  q4(g, [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], t);
  g.pop();
};
/** Vlnitý plech w×h čelem k +Z, spodek y=0. */
export const plech = (g: GB, w: number, h: number, n: number, c: CF, nv = 2, both = true) =>
  patch(g, n, nv, (u, v) => [(u - 0.5) * w, v * h, Math.round(u * n) % 2 ? 0.014 : -0.014], c, { flat: true, both });
/** Pultová střecha z vlnitého plechu: od (z0,y0) vzadu do (z1,y1) vepředu. */
export const strecha = (g: GB, w: number, z0: number, y0: number, z1: number, y1: number, n: number, c: CF) => {
  patch(g, n, 3, (u, v) => [(u - 0.5) * w, lp(y1, y0, v) + (Math.round(u * n) % 2 ? 0.016 : -0.016), lp(z1, z0, v)], c, { flat: true });
  q4(g, [-w / 2, y1 - 0.05, z1], [w / 2, y1 - 0.05, z1], [w / 2, y1 + 0.01, z1], [-w / 2, y1 + 0.01, z1], '#3a332c');
  for (const s of [-1, 1]) {
    const a: V3 = [(s * w) / 2, y1 - 0.05, z1],
      b: V3 = [(s * w) / 2, y0 - 0.05, z0],
      c: V3 = [(s * w) / 2, y0 + 0.01, z0],
      d: V3 = [(s * w) / 2, y1 + 0.01, z1];
    s > 0 ? q4(g, a, b, c, d, '#3a332c') : q4(g, b, a, d, c, '#3a332c');
  }
};
/** Podlaha z prken. */
export const podlaha = (g: GB, w: number, d: number, h: number, c: Cl, n = 8) => {
  g.box(w, h - 0.004, d, hx(dk(c, 0.55)), { ao: 0.4 });
  tiles(
    g,
    1,
    n,
    (u, v) => [(u - 0.5) * w, h, (0.5 - v) * d],
    (_, k) => dk(c, 0.78 + 0.42 * nz(k * 1.7 + w, d * 3)),
    { j: 0.06 }
  );
};
/** Plechový skluz: z (z0,y0) dolů k +Z do (z1,y1), šířka w. */
function skluz(g: GB, x: number, w: number, z0: number, y0: number, z1: number, y1: number, c: CF = worn('#7f7d75', 0.2), lip = 0.08) {
  const a = x - w / 2,
    b = x + w / 2;
  pn(g, [a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], 2, 2, c);
  pn(g, [b, y1 - 0.02, z1], [a, y1 - 0.02, z1], [a, y0 - 0.02, z0], [b, y0 - 0.02, z0], 1, 1, '#3a3731');
  for (const [s, e] of [
    [a, -1],
    [b, 1]
  ]) {
    const A: V3 = [s, y1 - 0.02, z1],
      B: V3 = [s, y0 - 0.02, z0],
      C: V3 = [s, y0 + lip, z0],
      D: V3 = [s, y1 + lip, z1];
    for (const k of [1, -1]) e * k > 0 ? q4(g, A, B, C, D, dk('#8b887e', k > 0 ? 0.9 : 0.6)) : q4(g, B, A, D, C, dk('#8b887e', k > 0 ? 0.9 : 0.6));
  }
  q4(g, [a, y1 - 0.02, z1], [b, y1 - 0.02, z1], [b, y1, z1], [a, y1, z1], '#a5a196');
}
/** Vstup pro pás: tmavý otvor ve žlutém rámu s gumovými pásky; líc k +Z, spodek ve výšce pásu. */
function vstup(g: GB, x: number, w = 0.62, h = 0.3, c: Cl = '#a5822f') {
  const y = 0.34;
  g.push().t(x, y, 0);
  q4(g, [-w / 2, 0, 0.006], [w / 2, 0, 0.006], [w / 2, h, 0.006], [-w / 2, h, 0.006], '#0d0b0a');
  for (let i = 0; i < 5; i++) {
    const a = lp(-w / 2, w / 2, i / 5) + 0.008,
      b = lp(-w / 2, w / 2, (i + 1) / 5) - 0.008;
    q4(g, [a, 0.05 + 0.02 * (i % 2), 0.02], [b, 0.05 + 0.02 * ((i + 1) % 2), 0.02], [b, h, 0.012], [a, h, 0.012], i % 2 ? '#2f2c28' : '#26231f');
  }
  bx(g, 0, h, 0.015, w + 0.1, 0.05, 0.05, c);
  for (const s of [-1, 1]) bx(g, s * (w / 2 + 0.025), -0.04, 0.015, 0.05, h + 0.04, 0.05, c);
  g.pop();
}
/** Kulatý budík s ručičkou, líc k +Z. */
export const budik = (g: GB, x: number, y: number, z: number, R: number, a = 0.7, e = 0) => {
  g.push().t(x, y, z);
  disc(g, R * 1.22, '#8f7a45', { seg: 10 });
  g.t(0, 0, 0.006);
  disc(g, R, e ? dk('#e9dcae', 0.5) : '#c9c3ac', { seg: 10, e });
  ln(g, [0, 0, 0.004], [Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, 0.004], R * 0.16, [0, 0, 1], '#5e1d16');
  g.pop();
};
/** Lampa s plechovým stínidlem visící v bodě (žárovka pod okrajem). */
export const lampa = (g: GB, x: number, y: number, z: number, R: number, c: Cl, on?: boolean) => {
  g.push().t(x, y, z);
  g.lathe(
    [
      [R * 0.8, R * 0.3],
      [R * 0.3, R * 0.62],
      [0, R * 0.72]
    ],
    hx(c),
    { seg: 8, ao: 0.2 },
    false
  );
  g.lathe(
    [
      [R, 0],
      [R * 0.8, R * 0.3]
    ],
    hx(on ? WARM : c),
    { seg: 8, ao: on ? 0 : 0.2, e: on ? 0.5 : 0 },
    false
  );
  g.lathe(
    [
      [0, -R * 1.15],
      [R * 0.52, -R * 0.75],
      [R * 0.46, -R * 0.05]
    ],
    hx(on ? WARM : '#8a877a'),
    { seg: 6, ao: 0, e: on ? 1.6 : 0 },
    false
  );
  g.pop();
};
/** Co f nakreslí, na to nesedá sníh (pod střechou, u ohně): normály sklopí těsně pod hranici, od které materiál sněží. */
export const suse = (g: GB, f: () => void) => {
  const n0 = g.nor.length;
  f();
  const N = g.nor;
  for (let i = n0; i < N.length; i += 3)
    if (N[i + 1] > 0.43) {
      let x = N[i],
        z = N[i + 2],
        h = Math.hypot(x, z);
      if (h < 0.02) {
        const k = Math.floor(i / 18) % 2;
        x = k ? 0.6 : -0.5;
        z = 0.8;
        h = Math.hypot(x, z);
      }
      const q = 0.903 / h;
      N[i] = x * q;
      N[i + 1] = 0.43;
      N[i + 2] = z * q;
    }
};
/** Pytel naležato podél X (střed dole). */
export const pytel = (g: GB, r: Rng, L: number, h: number, d: number, c: Cl, seg = 6) => {
  const s = r.f(0, 40),
    P = [
      [0, 0],
      [0.07, 0.72],
      [0.5, 1],
      [0.93, 0.72],
      [1, 0]
    ];
  patch(
    g,
    seg,
    4,
    (u, v) => {
      const [x, q] = P[Math.round(v * 4)],
        a = u * TAU,
        k = q * (1 + 0.14 * (nz(u * 6 + s, v * 5) - 0.5));
      return [(x - 0.5) * L, h / 2 + (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75 * k * h) / 2, (Math.cos(a) * k * d) / 2];
    },
    (p, u, v) => dk(c, (0.6 + 0.55 * sst(0, h, p[1]) + 0.12 * nz(p[0] * 9 + s, u * 4)) * (v < 0.1 || v > 0.9 ? 0.62 : 1)),
    { wrap: true, flip: true, j: 0.05 }
  );
};
/** Hromada: přikreslí kopec o poloměru R a výšce h a vrátí výšku povrchu v bodě. */
export function kopa(
  g: GB,
  R: number,
  h: number,
  s: number,
  c: CF,
  o: { seg?: number; n?: number; pow?: number; rough?: number; flat?: boolean } = {}
) {
  const rad = (a: number) => R * (0.86 + 0.28 * (nz(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5 + s) - 0.5)),
    Y = (x: number, z: number) => {
      const q = Math.hypot(x, z) / rad(Math.atan2(z, x));
      return q >= 1
        ? 0
        : h * (1 - q ** (o.pow ?? 1.5)) * (0.82 + 0.36 * nz(x * 1.6 + s, z * 1.6)) +
            (o.rough ?? 0.08) * (nz(x * 5 + s, z * 5) - 0.4) * Math.min(1, (1 - q) * 4);
    };
  const n = o.n ?? 6;
  suse(g, () =>
    patch(
      g,
      o.seg ?? 18,
      n,
      (u, v) => {
        const a = -u * TAU + v * 0.5,
          q = 1 - v,
          k = q * rad(a),
          x = Math.cos(a) * k,
          z = Math.sin(a) * k;
        return [x, v ? Math.max(0.01, Y(x, z)) : 0, z];
      },
      c,
      { wrap: true, flat: o.flat ?? true, j: 0.07 }
    )
  );
  return Y;
}

/** Kruhové ohniště z cihel se čtyřmi otvory do stran (šířka 2·w, výška h0). */
function prstenec(g: GB, R: number, H: number, n: number, ny: number, w: number, h0: number) {
  const bh = H / ny;
  for (let k = 0; k < ny; k++)
    for (let i = 0; i < n; i++) {
      const a0 = ((i + (k % 2) / 2) / n) * TAU,
        a1 = a0 + TAU / n,
        m = (a0 + a1) / 2,
        y = k * bh,
        d = Math.min(Math.abs(Math.sin(m)), Math.abs(Math.cos(m))) * R;
      if (d < w && y + bh * 0.5 < h0) continue;
      const c = dk(mx(g.r.pick(CIHLA), SOOT, 0.5 * sst(w + 0.14, w, d)), g.r.f(0.84, 1.16)),
        b = dk(c, 0.7),
        P = (a: number, y: number): V3 => [Math.cos(a) * R, y, Math.sin(a) * R];
      q4(g, P(a1, y), P(a0, y), P(a0, y + bh), P(a1, y + bh), b, b, c, c);
    }
}
/** Hliníková bandaska na mléko. */
export const bandaska = (g: GB) => {
  g.lathe(
    [
      [0.13, 0],
      [0.14, 0.03],
      [0.14, 0.3],
      [0.08, 0.38],
      [0.08, 0.42],
      [0.1, 0.43],
      [0.1, 0.46],
      [0, 0.47]
    ],
    '#a3a69f',
    { seg: 8, j: 0.07 },
    false
  );
  for (const q of [-1, 1])
    pipe(
      g,
      [
        [q * 0.1, 0.38, 0],
        [q * 0.17, 0.36, 0],
        [q * 0.145, 0.27, 0]
      ],
      0.011,
      '#77736a',
      { seg: 3 }
    );
};
/** Dřevěná bedna z latí; víko volitelně. */
export const bedynka = (g: GB, w: number, h: number, d: number, c: Cl, lid: boolean) => {
  const n = Math.max(2, Math.round(h / 0.13));
  for (let q = 0; q < 4; q++)
    strana(g, q, (q % 2 ? w : d) / 2, g => {
      const W = q % 2 ? d : w;
      for (let k = 0; k < n; k++) {
        const a = (k * h) / n + 0.006,
          b = ((k + 1) * h) / n - 0.006,
          e = dk(c, g.r.f(0.8, 1.15));
        q4(g, [-W / 2, a, 0], [W / 2, a, 0], [W / 2, b, 0], [-W / 2, b, 0], dk(e, 0.8), dk(e, 0.8), e, e);
        if (!lid) q4(g, [W / 2, a, -0.02], [-W / 2, a, -0.02], [-W / 2, b, -0.02], [W / 2, b, -0.02], dk(e, 0.5));
      }
      for (const x of [-1, 1]) ln(g, [x * (W / 2 - 0.03), 0, 0.012], [x * (W / 2 - 0.03), h, 0.012], 0.055, [0, 0, 1], dk(c, 0.72));
    });
  lid
    ? tiles(
        g,
        1,
        4,
        (u, v) => [(u - 0.5) * w, h, (0.5 - v) * d],
        () => dk(c, g.r.f(0.9, 1.2))
      )
    : q4(g, [-w / 2, 0.02, d / 2], [w / 2, 0.02, d / 2], [w / 2, 0.02, -d / 2], [-w / 2, 0.02, -d / 2], dk(c, 0.4));
};
export const bochnik = (g: GB, r: Rng, L: number) => {
  const c = r.pick(['#a5662e', '#b87838', '#8f5526']);
  g.push();
  blob(g, L * 0.72, L * 0.62, L, p => mx(dk(c, 0.7), '#d29a54', sst(0, L * 0.6, p[1])), { seg: 7, n: 3, half: true, pow: 0.85 });
  for (const q of [-0.35, 0.15]) ln(g, [-L * 0.3, L * 0.6, q * L], [L * 0.3, L * 0.6, (q + 0.25) * L], L * 0.1, [0, 1, 0], '#e0b678');
  g.pop();
};

// ═════════════ stroje ═════════════
const S: Record<Exclude<StrojKind, keyof typeof STROJE2 | keyof typeof STROJE3 | keyof typeof STROJE4>, Draw> = {
  rypadlo(g, r, o) {
    const s = r.f(0, 40),
      Y = worn(r.pick(['#c79a34', '#bd8f2e', '#cda444']), 0.24, { s, dirt: 0.2 }),
      X = 0.46,
      dkY = (p: V3) => dk(Y(p), 0.72);
    // housenicové pásy
    for (const x of [-0.62, 0.62]) {
      const P: V2[] = [];
      for (let i = 0; i <= 5; i++) {
        const a = -PI / 2 + (i / 5) * PI;
        P.push([0.68 + Math.cos(a) * 0.19, 0.19 + Math.sin(a) * 0.19]);
      }
      for (let i = 1; i < 6; i++) P.push([0.68 - (i / 6) * 1.36, 0.38]);
      for (let i = 0; i <= 5; i++) {
        const a = PI / 2 + (i / 5) * PI;
        P.push([-0.68 + Math.cos(a) * 0.19, 0.19 + Math.sin(a) * 0.19]);
      }
      for (let i = 1; i < 6; i++) P.push([-0.68 + (i / 6) * 1.36, 0]);
      g.push()
        .t(x + 0.14, 0, 0)
        .ry(PI / 2);
      ext(g, P, 0.28, '#2b2926', '#2b2926', { back: true });
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length],
          c = i % 2 ? '#4d4a43' : '#35322d';
        q4(g, [a[0], a[1], 0.004], [a[0], a[1], -0.284], [b[0], b[1], -0.284], [b[0], b[1], 0.004], c);
      });
      g.pop();
      g.push()
        .t(x + (x > 0 ? 0.147 : -0.147), 0.19, 0)
        .ry(x > 0 ? PI / 2 : -PI / 2);
      for (const q of [-0.68, -0.23, 0.23, 0.68]) g.at(q, 0, 0, g => disc(g, Math.abs(q) > 0.5 ? 0.14 : 0.11, '#6a655a', { seg: 7, mid: '#24221f' }));
      g.pop();
    }
    BB(g, 0, 0.37, 0.02, 1.3, 0.12, 1.36, dkY, 0.02);
    g.at(-0.1, 0.49, 0.05, g => g.cyl(0.4, 0.42, 0.09, '#2f2d29', { seg: 10 }));
    // strojovna s výfukem a kabina
    BB(g, -0.46, 0.56, -0.36, 0.72, 0.6, 0.8, Y, 0.03);
    for (let i = 0; i < 4; i++) {
      ln(g, [-0.095, 0.7 + i * 0.1, -0.02], [-0.095, 0.7 + i * 0.1, -0.62], 0.035, [1, 0, 0], '#2a2620');
      ln(g, [-0.825, 0.7 + i * 0.1, -0.62], [-0.825, 0.7 + i * 0.1, -0.02], 0.035, [-1, 0, 0], '#2a2620');
    }
    bx(g, -0.4, 1.16, -0.4, 0.34, 0.07, 0.4, dk('#8f7030', 0.8));
    pipe(
      g,
      [
        [-0.62, 1.14, -0.42],
        [-0.62, 1.6, -0.42],
        [-0.66, 1.74, -0.42]
      ],
      0.045,
      worn('#4a3a2c', 0.5, { s }),
      { seg: 6, cap: true }
    );
    BB(g, -0.5, 0.56, 0.34, 0.62, 0.92, 0.6, Y, 0.03);
    bx(g, -0.5, 1.48, 0.36, 0.72, 0.05, 0.72, dk('#a5802f', 0.85));
    const gl = (g: GB, w: number, h: number) => {
      const e = o.on ? 0.75 : 0,
        [a, b]: Cl[] = o.on ? [dk(WARM, 0.8), WARM] : ['#26302f', '#7f9394'];
      q4(g, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], a, a, b, b, e);
    };
    g.at(-0.5, 1.0, 0.647, g => {
      gl(g, 0.46, 0.38);
      bx(g, 0, 0, 0.004, 0.03, 0.38, 0.01, '#5f4a1e');
    });
    for (const q of [1, -1]) {
      g.push()
        .t(-0.5 + q * 0.317, 1.0, 0.35)
        .ry((q * PI) / 2);
      gl(g, 0.4, 0.38);
      g.pop();
    }
    g.at(-0.5, 0.66, 0.646, g => txt(g, 'ЭР-' + r.int(1, 9), 0.17, '#ded3b0', { t: 0.03 }));
    // věž, lana, ramena korečkového kola
    const M: V3 = [X, 2.3, 0.26];
    for (const q of [-0.25, 0.25]) {
      tram(g, [X + q, 0.48, 0.5], [X + q * 0.3, 2.32, 0.27], 0.042, Y);
      tram(g, [X + q * 0.8, 0.7, 0.52], [X + q * 0.8, 0.92, -0.34], 0.055, Y);
      pipe(
        g,
        [
          [M[0] + q * 0.2, 2.26, 0.24],
          [X + q * 0.8, 0.95, -0.3]
        ],
        0.011,
        '#1c1a18',
        { seg: 3 }
      );
      bx(g, X + q * 0.8, 0.84, -0.34, 0.08, 0.16, 0.16, LITINA);
    }
    bx(g, X, 1.32, 0.37, 0.38, 0.05, 0.05, '#7a5c22');
    val(g, X, 2.3, 0.26, 'x', 0.085, 0.07, '#55514a', 8);
    pipe(
      g,
      [
        [X, 2.32, 0.28],
        [-0.45, 1.2, -0.7]
      ],
      0.013,
      '#1c1a18',
      { seg: 3 }
    );
    bx(g, X, 2.38, 0.26, 0.1, 0.03, 0.12, '#8a6b28');
    // vynášecí pás k čelu
    BB(g, X, 0.5, 0.4, 0.44, 0.22, 0.16, dkY);
    const A = [0.98, 0.46],
      B = [0.3, 0.82],
      w = 0.19;
    pn(g, [X - w, A[1], A[0]], [X + w, A[1], A[0]], [X + w, B[1], B[0]], [X - w, B[1], B[0]], 1, 5, (p, u, v) =>
      dk('#33302c', Math.round(v * 5) % 2 ? 1.25 : 0.85)
    );
    for (const q of [-1, 1]) {
      const x = X + q * (w + 0.025);
      tram(g, [x, A[1] - 0.005, A[0] - 0.02], [x, B[1], B[0]], 0.038, Y);
    }
    pn(g, [X + w, A[1] - 0.07, A[0]], [X - w, A[1] - 0.07, A[0]], [X - w, B[1] - 0.07, B[0]], [X + w, B[1] - 0.07, B[0]], 1, 1, '#26231f');
    val(g, X, A[1] - 0.03, A[0] - 0.035, 'x', 0.045, 0.42, '#5c584f', 6);
    tram(g, [X - 0.2, 0.3, 0.66], [X - 0.2, 0.55, 0.78], 0.025, dkY);
    tram(g, [X + 0.2, 0.3, 0.66], [X + 0.2, 0.55, 0.78], 0.025, dkY);
    for (let i = 0; i < 5; i++) {
      const v = 0.1 + i * 0.18;
      g.push()
        .t(X + r.f(-0.1, 0.1), lp(A[1], B[1], v), lp(A[0], B[0], v))
        .ry(r() * 6);
      chunk(g, r.f(0.1, 0.16), 0.09, r.f(0.1, 0.15), r.pick(['#4d443a', '#3b3734', '#6a5640']), r);
      g.pop();
    }
  },
  kotel(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      cx = -0.4,
      W = 1.04,
      D = 1.26,
      H = 0.86,
      zc = 0.1,
      F = zc + D / 2,
      IR = worn('#4a4843', 0.36, { s });
    g.box(1.94, 0.07, 1.94, '#6d675b');
    // vyzdívka, plášť kotle, čelní deska
    zed(g, cx, 0.07, zc, W, H, D, 6, {
      bw: 0.3,
      soot: (x, y) => 0.5 * sst(0.32, 0.0, Math.abs(x)) * sst(0.2, 0.8, y),
      hole: (x, y, q) => q == 0 && Math.abs(x) < 0.24 && y < 0.5
    });
    const y0 = 0.07 + H,
      R = 0.5,
      Z0 = zc - D / 2 - 0.05,
      Z1 = F + 0.07,
      AR = (R: number, a: number, z: number): V3 => [cx + Math.cos(a) * R, y0 + Math.sin(a) * R, z];
    patch(
      g,
      9,
      4,
      (u, v) => AR(R, u * PI, lp(Z0, Z1, v)),
      (p, u, v) => mx(IR(p), '#7a7468', 0.28 * sst(0.4, 0.9, Math.sin(u * PI))),
      { flat: false }
    );
    for (const z of [Z0 + 0.1, zc, Z1 - 0.1]) {
      patch(g, 9, 1, (u, v) => AR(R + 0.014, u * PI, z + (v - 0.5) * 0.1), worn('#6b6456', 0.5, { s }), { flat: true });
    }
    for (const [z, q] of [
      [Z1, 1],
      [Z0, -1]
    ])
      for (let i = 0; i < 8; i++) {
        const a = AR(R, (i / 8) * PI, z),
          b = AR(R, ((i + 1) / 8) * PI, z),
          m: V3 = [cx, y0, z];
        q > 0 ? t3(g, m, a, b, '#5a5449', '#3c3933', '#3c3933') : t3(g, m, b, a, '#5a5449', '#3c3933', '#3c3933');
      }
    g.at(cx, y0 + 0.2, Z1 + 0.006, g => {
      disc(g, 0.2, '#2f2d29', { seg: 10 });
      g.t(0, 0, 0.006);
      disc(g, 0.17, '#6f685a', { seg: 10, mid: '#8a8070' });
      bx(g, 0, -0.02, 0, 0.24, 0.04, 0.02, '#3a3731');
    });
    budik(g, cx - 0.3, y0 + 0.1, Z1 + 0.012, 0.075, 0.5, on ? 0.25 : 0);
    budik(g, cx + 0.3, y0 + 0.1, Z1 + 0.012, 0.06, 2.2, on ? 0.25 : 0);
    // topeniště: litinový rám, rošt a žár
    g.at(cx, 0.07, F, g => {
      q4(
        g,
        [-0.24, 0.02, -0.03],
        [0.24, 0.02, -0.03],
        [0.24, 0.5, -0.03],
        [-0.24, 0.5, -0.03],
        on ? MELT : COLD,
        on ? MELT : COLD,
        on ? HOT : COLD,
        on ? HOT : COLD,
        on ? 2.6 : 0
      );
      for (const x of [-0.27, 0.27]) bx(g, x, 0, 0.02, 0.08, 0.54, 0.1, LITINA);
      bx(g, 0, 0.5, 0.02, 0.62, 0.09, 0.1, LITINA);
      bx(g, 0, 0, 0.03, 0.5, 0.05, 0.12, LITINA);
      for (const q of [-0.09, 0.09]) bx(g, q, 0.05, 0.0, 0.024, 0.45, 0.03, '#1d1b19');
      g.push().t(0.31, 0.06, 0.06).ry(-0.34);
      bx(g, 0.19, 0, 0, 0.38, 0.44, 0.03, worn('#56524a', 0.4, { s })([0.2, 0.5, 0]));
      bx(g, 0.19, 0.2, 0.02, 0.12, 0.03, 0.03, '#8a8478');
      g.pop();
    });
    // koryto s uhlím před topeništěm (sem doveze pás)
    for (const [z, h] of [
      [0.99, 0.24],
      [0.79, 0.3]
    ])
      bx(g, cx - 0.22, 0.07, z - 0.015, 0.62, h, 0.025, '#58544a');
    for (const x of [cx - 0.53, cx + 0.09]) bx(g, x, 0.07, 0.885, 0.025, 0.26, 0.2, '#58544a');
    for (let i = 0; i < 6; i++) {
      g.push()
        .t(cx - 0.45 + i * 0.095, 0.2 + (i % 2) * 0.03, 0.885)
        .ry(r() * 6);
      chunk(g, 0.16, 0.13, 0.15, r.pick(['#1b1a1c', '#2a2a2e', '#141315']), r);
      g.pop();
    }
    // parní dóm a potrubí ke stroji
    g.at(cx, y0 + R - 0.03, -0.08, g =>
      g.lathe(
        [
          [0.15, 0],
          [0.15, 0.16],
          [0.1, 0.24],
          [0, 0.26]
        ],
        hx(MED),
        { seg: 9 },
        false
      )
    );
    pipe(
      g,
      crv(
        [
          [cx, y0 + R + 0.2, -0.08],
          [cx + 0.1, y0 + R + 0.34, -0.12],
          [0.3, y0 + R + 0.3, -0.4],
          [0.48, 1.3, -0.62],
          [0.48, 0.75, -0.66]
        ],
        7
      ),
      0.04,
      worn('#8f8a7c', 0.3, { s }),
      { seg: 5 }
    );
    g.at(cx, y0 + R - 0.02, 0.38, g => {
      g.cyl(0.03, 0.04, 0.14, MOSAZ, { seg: 6 });
      val(g, 0, 0.17, 0, 'x', 0.025, 0.2, '#7a2a20', 5);
    });
    // komín
    zed(g, -0.55, 0.07, -0.76, 0.42, 1.5, 0.4, 8, { bw: 0.28, soot: (_, y) => 0.5 * sst(0.9, 1.5, y), top: '#3b2d26' });
    bx(g, -0.55, 1.57, -0.76, 0.5, 0.06, 0.46, '#5b5248');
    pipe(
      g,
      [
        [-0.55, 1.6, -0.76],
        [-0.55, 2.3, -0.76],
        [-0.55, 3.1, -0.76],
        [-0.55, 3.5, -0.76]
      ],
      [0.16, 0.15, 0.135, 0.13],
      p => mx(worn('#6b5646', 0.5, { s })(p), SOOT, sst(2.6, 3.5, p[1]) * 0.85),
      { seg: 9 }
    );
    g.at(-0.55, 3.42, -0.76, g =>
      g.lathe(
        [
          [0.135, 0],
          [0.185, 0.04],
          [0.185, 0.16],
          [0.12, 0.16],
          [0.11, 0.02]
        ],
        '#2b2521',
        { seg: 9, ao: 0 },
        false
      )
    );
    for (const [x, z] of [
      [-0.86, 0.2],
      [0.62, -0.9],
      [0.1, 0.3]
    ])
      pipe(
        g,
        [
          [-0.55, 2.75, -0.76],
          [x, x > 0.5 ? 0.5 : 0.95, z]
        ],
        0.008,
        '#1b1917',
        { seg: 3 }
      );
    // parní stroj, hřídel, dynamo
    BB(g, 0.5, 0.07, -0.12, 0.3, 0.42, 1.5, worn('#7f7a6c', 0.08, { s }), 0.02);
    val(g, 0.5, 0.68, -0.64, 'z', 0.14, 0.34, '#5a3329', 9, MOSAZ);
    tram(g, [0.5, 0.68, -0.46], [0.52, 0.84, -0.12], 0.025, '#a5a196');
    val(g, 0.56, 0.72, -0.12, 'x', 0.04, 0.56, '#9b978b', 6);
    bx(g, 0.5, 0.49, -0.12, 0.2, 0.2, 0.2, LITINA);
    g.at(0.42, 0.72, -0.12, g => {
      g.rx(0.5);
      bx(g, 0, -0.05, 0, 0.05, 0.22, 0.09, '#7d7a70');
    });
    val(g, 0.52, 0.74, 0.52, 'x', 0.22, 0.34, '#4f6652', 10, '#3c4c3f');
    val(g, 0.52, 0.74, 0.52, 'x', 0.235, 0.1, MED, 10);
    bx(g, 0.52, 0.49, 0.52, 0.3, 0.08, 0.34, LITINA);
    val(g, 0.84, 0.74, 0.52, 'x', 0.1, 0.1, KOV, 7);
    val(g, 0.74, 0.74, 0.52, 'x', 0.03, 0.2, KOV, 5);
    for (const q of [1, -1])
      for (const k of [1, -1]) {
        const a: V3 = [0.84, 0.72 + q * 0.515, -0.12 + q * 0.04],
          b: V3 = [0.84, 0.74 + q * 0.1, 0.52];
        ln(g, a, b, 0.075, [0, q * k, 0], '#2c241d');
      }
    // rozvaděč
    bx(g, 0.3, 0.07, 0.93, 0.04, 0.75, 0.04, '#4a4640');
    bx(g, 0.74, 0.07, 0.93, 0.04, 0.75, 0.04, '#4a4640');
    BB(g, 0.52, 0.74, 0.93, 0.58, 0.34, 0.05, '#39423f');
    budik(g, 0.38, 0.93, 0.962, 0.07, 1.1, on ? 0.4 : 0);
    budik(g, 0.56, 0.93, 0.962, 0.07, 1.9, on ? 0.4 : 0);
    bx(g, 0.72, 0.93, 0.96, 0.05, 0.05, 0.03, on ? dk('#7ee060', 0.4) : '#3c4a34', { e: on ? 1.6 : 0, ao: 0 });
    bx(g, 0.72, 0.83, 0.96, 0.05, 0.05, 0.03, on ? dk('#ff5a30', 0.4) : '#4a2a22', { e: on ? 1.4 : 0, ao: 0 });
    for (const x of [0.36, 0.52, 0.68])
      g.at(x, 1.08, 0.93, g =>
        g.lathe(
          [
            [0.03, 0],
            [0.045, 0.05],
            [0, 0.12]
          ],
          '#d6d0c0',
          { seg: 6 },
          false
        )
      );
  },
  pec(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      zc = -0.08,
      SH = (p: V3) => mx(worn('#7a6a58', 0.46, { s, f: 3 })(p), SOOT, 0.62 * sst(1.5, 2.2, p[1]) + 0.3 * sst(0.62, 0.3, p[1]));
    g.push().ry(PI / 8);
    g.lathe(
      [
        [1.0, 0],
        [0.96, 0.26],
        [0.9, 0.3]
      ],
      '#75705f',
      { seg: 8, top: '#8a7f6a' }
    );
    g.pop();
    // šachta a obruče
    const L: V2[] = [
      [0.7, 0.3],
      [0.78, 0.62],
      [0.75, 1.0],
      [0.61, 1.7],
      [0.53, 2.1]
    ];
    pipe(
      g,
      L.map(l => [0, l[1], zc] as V3),
      L.map(l => l[0]),
      SH,
      { seg: 14 }
    );
    for (const [y, R] of [
      [0.96, 0.765],
      [1.36, 0.69],
      [1.76, 0.61]
    ])
      g.at(0, y, zc, g =>
        g.lathe(
          [
            [R, 0],
            [R + 0.035, 0.005],
            [R + 0.025, 0.08],
            [R - 0.03, 0.085]
          ],
          hx(worn('#4c4a45', 0.4, { s })([y, y, 0])),
          { seg: 14, ao: 0, j: 0.09 },
          false
        )
      );
    g.at(0, 2.06, zc, g => {
      g.lathe(
        [
          [0.52, 0],
          [0.62, 0.1],
          [0.62, 0.24],
          [0.47, 0.26],
          [0.42, 0.06]
        ],
        '#5a4338',
        { seg: 14, ao: 0.1, j: 0.14 },
        false
      );
      g.push()
        .t(0, 0.1, 0)
        .rx(-PI / 2);
      suse(g, () => disc(g, 0.45, on ? HOT : '#171310', { seg: 14, e: on ? 1.05 : 0, mid: on ? MELT : '#0c0a09' }));
      g.pop();
    });
    // vzduchový věnec s dyznami a dmychadlo
    pipe(
      g,
      crv(
        Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * TAU) * 0.87, 0.8, zc + 0.03 + Math.sin((i / 10) * TAU) * 0.84] as V3),
        15,
        true
      ),
      0.055,
      worn('#5f6a68', 0.34, { s }),
      { seg: 5 }
    );
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU;
      if (Math.sin(a) > 0.9) continue;
      pipe(
        g,
        [
          [Math.cos(a) * 0.87, 0.78, zc + Math.sin(a) * 0.85],
          [Math.cos(a) * 0.82, 0.56, zc + Math.sin(a) * 0.8],
          [Math.cos(a) * 0.7, 0.46, zc + Math.sin(a) * 0.68]
        ],
        0.035,
        '#6d5a48',
        { seg: 5 }
      );
    }
    // výpusť: cihlový přístavek, oblouk, žlab s tekutým kovem
    zed(g, 0, 0.0, 0.72, 0.62, 0.82, 0.3, 6, {
      bw: 0.16,
      soot: (x, y) => 0.75 * sst(0.32, 0.05, Math.abs(x)) * sst(0.4, 0.75, y),
      hole: (x, y, q) => q == 0 && Math.abs(x) < 0.13 && y > 0.4 && y < 0.7,
      top: '#4a3b32'
    });
    g.at(0, 0, 0.872, g => {
      q4(
        g,
        [-0.16, 0.4, -0.03],
        [0.16, 0.4, -0.03],
        [0.16, 0.72, -0.03],
        [-0.16, 0.72, -0.03],
        on ? MELT : COLD,
        on ? MELT : COLD,
        on ? HOT : COLD,
        on ? HOT : COLD,
        on ? 1.9 : 0
      );
      for (const q of [-1, 1]) bx(g, q * 0.17, 0.4, 0.0, 0.05, 0.3, 0.05, LITINA);
      bx(g, 0, 0.68, 0, 0.39, 0.06, 0.06, LITINA);
    });
    skluz(g, 0, 0.3, 0.84, 0.47, 0.995, 0.38, '#4a4038', 0.07);
    if (on) q4(g, [-0.09, 0.395, 0.99], [0.09, 0.395, 0.99], [0.1, 0.485, 0.85], [-0.1, 0.485, 0.85], MELT, MELT, MELT, MELT, 2.2);
    // skipový výtah vzadu
    for (const x of [-0.17, 0.17]) {
      tram(g, [x, 0.05, -0.97], [x, 2.62, -0.62], 0.032, worn('#6f6a5c', 0.4, { s }));
      tram(g, [x, 2.6, -0.62], [x, 2.36, -0.2], 0.026, '#57524a');
    }
    for (let i = 0; i < 6; i++) {
      const t = 0.1 + i * 0.16;
      bx(g, 0, lp(0.05, 2.62, t), lp(-0.97, -0.62, t), 0.34, 0.03, 0.03, '#57524a');
    }
    val(g, 0, 2.66, -0.6, 'x', 0.12, 0.06, '#6b665c', 9);
    const t = r.f(0.55, 0.78);
    g.push()
      .t(0, lp(0.05, 2.62, t), lp(-0.97, -0.62, t) + 0.1)
      .rx(0.12);
    BB(g, 0, 0, 0, 0.38, 0.28, 0.24, worn('#8a4a2c', 0.4, { s }), 0.02);
    for (let i = 0; i < 3; i++) {
      g.push()
        .t(-0.1 + i * 0.1, 0.24, 0)
        .ry(i);
      chunk(g, 0.13, 0.1, 0.13, '#4f3d31', r);
      g.pop();
    }
    g.pop();
    pipe(
      g,
      [
        [0, 2.7, -0.64],
        [0, lp(0.05, 2.62, t) + 0.3, lp(-0.97, -0.62, t) + 0.08]
      ],
      0.01,
      '#1b1917',
      { seg: 3 }
    );
    // housky surového železa
    for (let i = 0; i < 6; i++)
      bx(
        g,
        0.64 + (i % 2) * 0.02,
        0.3 + Math.floor(i / 3) * 0.085,
        0.28 + (i % 3) * 0.14,
        0.34,
        0.08,
        0.11,
        on && i > 4 ? dk('#c8501e', 0.5) : r.pick(['#6b6964', '#5b5954', '#77736a']),
        { ry: r.f(-0.06, 0.06), e: on && i > 4 ? 0.8 : 0 }
      );
    val(g, -0.74, 0.47, 0.36, 'x', 0.16, 0.2, '#4f6468', 9);
    tram(g, [-0.74, 0.5, 0.26], [-0.76, 0.78, 0.1], 0.05, '#5f6a68', 5);
  },
  dilna(g, r, o) {
    const s = r.f(0, 40),
      G = worn('#617a64', 0.14, { s }),
      z = 0.36;
    podlaha(g, 1.94, 1.94, 0.07, '#7d6446');
    for (const x of [-0.93, 0.93]) {
      bx(g, x, 0.07, -0.93, 0.07, 1.5, 0.07, '#5f4a34');
      bx(g, x, 0.07, -0.08, 0.07, 1.74, 0.07, '#5f4a34');
    }
    g.push().t(0, 0.07, -0.95);
    plech(g, 1.86, 1.44, 16, worn('#8a908a', 0.3, { s: s + 3 }));
    g.pop();
    bx(g, 0, 1.74, -0.08, 1.9, 0.07, 0.06, '#5f4a34');
    strecha(g, 1.98, -0.99, 1.56, 0.04, 1.87, 20, worn('#8d8374', 0.42, { s: s + 8 }));
    // nářadí na zadní stěně, police
    g.push().t(0, 0, -0.925);
    g.at(-0.6, 1.16, 0, g => {
      disc(g, 0.17, '#9b978b', { seg: 12, mid: '#77736a' });
      g.t(0, 0, 0.004);
      disc(g, 0.035, '#26231f', { seg: 6 });
    });
    for (let i = 0; i < 5; i++) {
      ln(g, [-0.3 + i * 0.11, 0.98 - i * 0.02, 0.006], [-0.3 + i * 0.11, 1.3, 0.006], 0.028, [0, 0, 1], i % 2 ? '#8d897d' : '#a8a498');
      bx(g, -0.3 + i * 0.11, 1.29, 0.01, 0.055, 0.05, 0.015, '#77736a');
    }
    bx(g, 0.55, 1.05, 0.08, 0.6, 0.03, 0.16, DREVO);
    for (let i = 0; i < 4; i++) bx(g, 0.36 + i * 0.13, 1.08, 0.08, 0.09, r.f(0.08, 0.16), 0.1, r.pick(['#7a3a28', '#4f6468', '#a5822f', '#55513f']));
    g.pop();
    for (let i = 0; i < 4; i++)
      pipe(
        g,
        [
          [-0.86 + i * 0.035, 0.08, -0.4 - i * 0.04],
          [-0.8 + i * 0.05, 1.42, -0.86]
        ],
        0.017,
        r.pick(['#8d8b83', '#77604a', '#9c998e']),
        { seg: 4 }
      );
    // soustruh
    for (const x of [-0.58, 0.48]) BB(g, x, 0.07, z, 0.36, 0.5, 0.36, G, 0.02);
    bx(g, -0.05, 0.3, z, 0.8, 0.03, 0.34, '#4b4a42');
    BB(g, -0.05, 0.57, z, 1.62, 0.13, 0.3, G, 0.02);
    for (const q of [-0.09, 0.09]) bx(g, -0.2, 0.7, z + q, 1.15, 0.025, 0.045, '#b3afa2');
    BB(g, 0.54, 0.7, z, 0.44, 0.46, 0.38, G, 0.03);
    bx(g, 0.54, 1.16, z, 0.3, 0.03, 0.26, '#4a5c4c');
    for (let i = 0; i < 3; i++)
      g.at(0.42 + i * 0.12, 0.98, z + 0.195, g => {
        disc(g, 0.036, i == 1 ? '#8a2f22' : '#26231f', { seg: 7 });
      });
    bx(g, 0.54, 0.78, z + 0.195, 0.28, 0.07, 0.01, '#c0b99f');
    val(g, 0.25, 0.94, z, 'x', 0.13, 0.12, '#8f8c82', 10, '#a5a196');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4;
      bx(g, 0.18, 0.94 + Math.sin(a) * 0.07 - 0.02, z + Math.cos(a) * 0.07, 0.05, 0.045, 0.045, '#55524b');
    }
    val(g, -0.1, 0.94, z, 'x', 0.045, 0.6, '#c4c0b3', 8);
    val(g, -0.18, 0.94, z, 'x', 0.062, 0.16, '#a9a598', 8);
    BB(g, -0.66, 0.7, z, 0.24, 0.32, 0.22, G, 0.02);
    val(g, -0.48, 0.94, z, 'x', 0.034, 0.16, '#b3afa2', 6);
    g.push()
      .t(-0.79, 0.94, z)
      .ry(-PI / 2);
    disc(g, 0.09, '#8f8c82', { seg: 8, mid: '#3a3731' });
    g.pop();
    BB(g, -0.12, 0.7, z + 0.05, 0.3, 0.1, 0.44, G, 0.015);
    bx(g, -0.12, 0.8, z + 0.1, 0.12, 0.12, 0.12, '#4b4943');
    bx(g, -0.12, 0.9, z + 0.05, 0.035, 0.035, 0.16, '#b8b4a8');
    g.at(-0.12, 0.72, z + 0.28, g => {
      disc(g, 0.085, '#a5a196', { seg: 9, mid: '#4b4943' });
    });
    // motor a řemen k řemenici (kolo je pohyblivý díl)
    val(g, 0.78, 0.98, z, 'x', 0.032, 0.2, '#9b978b', 6);
    val(g, 0.62, 0.27, -0.44, 'x', 0.17, 0.34, '#51606b', 9, '#3b464e');
    bx(g, 0.62, 0.07, -0.44, 0.3, 0.06, 0.3, LITINA);
    val(g, 0.86, 0.27, -0.44, 'x', 0.08, 0.1, KOV, 7);
    val(g, 0.8, 0.27, -0.44, 'x', 0.025, 0.14, KOV, 5);
    {
      const a = [0.98, z],
        b = [0.27, -0.44],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
      for (const q of [1, -1])
        for (const k of [1, -1])
          ln(
            g,
            [0.86, a[0] + n[0] * 0.262 * q, a[1] + n[1] * 0.262 * q],
            [0.86, b[0] + n[0] * 0.085 * q, b[1] + n[1] * 0.085 * q],
            0.07,
            [0, n[0] * q * k, n[1] * q * k],
            '#33291f'
          );
    }
    // lampa, třísky, hotové díly, skluz
    pipe(
      g,
      [
        [0.36, 1.18, z - 0.1],
        [0.3, 1.52, z - 0.12],
        [0.06, 1.5, z]
      ],
      0.014,
      '#4a4640',
      { seg: 4 }
    );
    lampa(g, 0.04, 1.4, z + 0.02, 0.12, '#4f6a58', o.on);
    for (let i = 0; i < 9; i++) {
      const x = r.f(-0.42, 0.3),
        q = z + r.f(-0.13, 0.13);
      t3(g, [x, 0.335, q], [x + 0.07, 0.35, q + 0.02], [x + 0.03, 0.39, q - 0.02], '#b9b4a4', '#8f8a7c', '#d3cdbb');
    }
    BB(g, -0.62, 0.07, 0.82, 0.5, 0.24, 0.28, worn('#6d5a3c', 0.1, { s }), 0.012);
    for (let i = 0; i < 4; i++) val(g, -0.79 + i * 0.115, 0.34, 0.82 + (i % 2 ? 0.05 : -0.05), 'y', 0.055, 0.07, i % 2 ? '#a9a598' : MOSAZ, 7);
    skluz(g, 0.5, 0.5, 0.58, 0.52, 0.99, 0.39);
  },
  municka(g, r, o) {
    const s = r.f(0, 40),
      G = worn('#55663f', 0.2, { s }),
      P = (x: number, y: number): V2 => [x, y];
    g.box(1.94, 0.06, 1.94, '#77726a');
    for (let i = 0; i < 3; i++) ln(g, [-0.95, 0.063, -0.5 + i * 0.5], [0.95, 0.063, -0.52 + i * 0.5], 0.012, [0, 1, 0], '#5c584f');
    // vřetenový lis: stojan, tělo ve tvaru C, vřeteno, beran
    BB(g, -0.38, 0.06, -0.2, 0.66, 0.42, 0.58, worn('#4a5046', 0.24, { s, low: 0.3 }), 0.02);
    g.push().t(-0.38, 0.48, -0.07);
    ext(
      g,
      [
        P(-0.31, 0),
        P(0.32, 0),
        P(0.32, 0.12),
        P(0.0, 0.16),
        P(-0.08, 0.3),
        P(-0.08, 0.56),
        P(0, 0.7),
        P(0.24, 0.74),
        P(0.28, 0.84),
        P(0.24, 1.0),
        P(-0.1, 1.02),
        P(-0.27, 0.86),
        P(-0.33, 0.44)
      ],
      0.26,
      G,
      p => dk(G(p), 0.85)
    );
    g.at(-0.17, 0.44, 0.005, g => txt(g, String(r.int(2, 9)), 0.16, '#c9bf9b', { t: 0.028 }));
    g.pop();
    val(g, -0.28, 1.55, -0.2, 'y', 0.05, 0.24, '#a8a498', 7);
    bx(g, -0.28, 1.42, -0.2, 0.2, 0.1, 0.2, '#43503a');
    val(g, -0.28, 1.1, -0.2, 'y', 0.042, 0.26, '#a8a498', 7);
    bx(g, -0.28, 0.9, -0.2, 0.2, 0.14, 0.2, '#77736a');
    bx(g, -0.28, 0.62, -0.2, 0.24, 0.08, 0.24, '#8d8a80');
    g.at(-0.28, 0.7, -0.2, g =>
      g.lathe(
        [
          [0.055, 0],
          [0.055, 0.12],
          [0.03, 0.16]
        ],
        MOSAZ,
        { seg: 7 },
        false
      )
    );
    // pytle s pískem vzadu a vlevo
    const c = ['#8f8262', '#998b6a', '#7f7658'];
    for (let i = 0; i < 9; i++) {
      const k = i > 4 ? 1 : 0;
      g.push()
        .t(k ? -0.6 + (i - 5) * 0.4 : -0.76 + i * 0.385, 0.06 + k * 0.16, -0.85)
        .ry(r.f(-0.08, 0.08));
      pytel(g, r, 0.42, 0.19, 0.23, r.pick(c));
      g.pop();
    }
    for (let i = 0; i < 4; i++) {
      const k = i > 2 ? 1 : 0;
      g.push()
        .t(-0.86, 0.06 + k * 0.16, k ? -0.2 : -0.45 + i * 0.4)
        .ry(PI / 2 + r.f(-0.08, 0.08));
      pytel(g, r, 0.42, 0.19, 0.22, r.pick(c));
      g.pop();
    }
    // stůl s náboji
    BB(g, 0.42, 0.56, 0.36, 1.04, 0.05, 0.6, worn('#86694a', 0.06, { s }), 0.012);
    for (const x of [-0.03, 0.87]) for (const q of [0.12, 0.6]) bx(g, x, 0.06, q, 0.06, 0.5, 0.06, '#5f4a34');
    bx(g, 0.42, 0.22, 0.36, 0.9, 0.03, 0.46, '#6d563c');
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 7; k++)
        if (r.ch(0.9))
          g.at(0.0 + k * 0.085, 0.61, 0.22 + i * 0.12, g => {
            g.lathe(
              [
                [0.032, 0],
                [0.03, 0.1]
              ],
              hx(mx(MOSAZ, '#e0bc62', r.f(0, 0.8))),
              { seg: 5, ao: 0.2 },
              false
            );
            g.lathe(
              [
                [0.03, 0.1],
                [0, 0.17]
              ],
              MED,
              { seg: 5, ao: 0 },
              false
            );
          });
    BB(g, 0.78, 0.61, 0.28, 0.22, 0.16, 0.28, G, 0.01);
    bx(g, 0.78, 0.74, 0.28, 0.19, 0.035, 0.25, '#1c1a18', { top: '#4a4640' });
    for (const x of [0.12, 0.3, 0.5])
      g.at(x, 0.25, 0.36, g =>
        g.lathe(
          [
            [0.06, 0],
            [0.06, 0.2],
            [0.05, 0.26],
            [0, 0.36 - 0.02]
          ],
          hx(r.pick(['#5b6b42', '#6b6f5a', '#55513f'])),
          { seg: 8 },
          false
        )
      );
    // bedny
    const bed = (x: number, y: number, z: number, a: number, open: boolean) => {
      g.push().t(x, y, z).ry(a);
      BB(g, 0, 0, 0, 0.8, 0.28, 0.42, worn(ZELENA, 0.14, { s: s + y }), 0.014);
      for (const q of [-0.26, 0.26]) bx(g, q, -0.0, 0, 0.06, 0.3, 0.45, '#3e4a2c');
      g.at(0, 0.08, 0.222, g => txt(g, r.pick(['7-62', '12-7', '9-39']), 0.12, '#cfc6a2', { t: 0.022 }));
      if (open) {
        bx(g, 0, 0.285, 0, 0.7, 0.004, 0.34, '#1d1a16');
        tiles(
          g,
          9,
          3,
          (u, v) => [(u - 0.5) * 0.68, 0.292 + 0.012 * (Math.round(u * 9) % 2), (0.5 - v) * 0.32],
          (i, k) => (k == 1 ? '#3a3326' : i % 2 ? MOSAZ : '#d2ab56'),
          { j: 0.12 }
        );
      }
      g.pop();
    };
    bed(0.5, 0.06, -0.52, 0, false);
    bed(0.54, 0.36, -0.54, r.f(-0.2, 0.2), true);
    pipe(
      g,
      [
        [0.93, 0.06, -0.1],
        [0.93, 1.42, -0.1],
        [0.86, 1.58, -0.02],
        [0.66, 1.56, 0.2]
      ],
      0.02,
      '#4a4640',
      { seg: 5 }
    );
    lampa(g, 0.62, 1.42, 0.24, 0.17, '#5f7046', o.on);
    skluz(g, -0.42, 0.5, 0.24, 0.58, 0.99, 0.39);
    for (let i = 0; i < 4; i++) val(g, -0.55 + i * 0.09, 0.52 - i * 0.025, 0.45 + i * 0.08, 'x', 0.025, 0.1, MOSAZ, 5, MED);
  },
  elektro(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      SK = worn('#6b7f86', 0.16, { s, low: 0.4 });
    podlaha(g, 1.94, 1.94, 0.07, '#6b5640');
    // skříně vzadu, panel s přístroji
    BB(g, 0, 0.07, -0.68, 1.84, 0.68, 0.5, SK, 0.015);
    for (let i = 0; i < 4; i++) {
      const x = -0.69 + i * 0.46;
      for (const [a, b] of [
        [-0.2, -0.2],
        [0.2, 0.2]
      ])
        ln(g, [x + a, 0.13, -0.426], [x + b, 0.69, -0.426], 0.014, [0, 0, 1], '#3a474c');
      bx(g, x + 0.13, 0.42, -0.42, 0.03, 0.1, 0.02, '#c0bba8');
    }
    bx(g, 0, 0.75, -0.68, 1.9, 0.04, 0.56, '#4a3b2c');
    BB(g, 0, 0.79, -0.86, 1.84, 0.86, 0.14, worn('#52625f', 0.14, { s: s + 5 }), 0.015);
    for (const x of [-0.31, 0.31]) ln(g, [x, 0.82, -0.786], [x, 1.62, -0.786], 0.014, [0, 0, 1], '#2e3836');
    // osciloskop
    g.at(-0.62, 0.79, -0.62, g => {
      BB(g, 0, 0, 0, 0.46, 0.5, 0.3, worn('#7a8276', 0.1, { s }), 0.02);
      g.at(0, 0.3, 0.153, g => {
        disc(g, 0.15, '#26241f', { seg: 12 });
        g.t(0, 0, 0.006);
        disc(g, 0.125, on ? dk('#2f7a4a', 0.5) : '#1d2a22', { seg: 12, e: on ? 0.8 : 0 });
        if (on)
          for (let i = 0; i < 7; i++) {
            const q = (i: number): V3 => [-0.1 + i * 0.0286, 0.06 * Math.sin(i * 1.5), 0.006];
            ln(g, q(i), q(i + 1), 0.02, [0, 0, 1], dk('#8effa0', 0.5), 2);
          }
      });
      for (let i = 0; i < 4; i++) g.at(-0.15 + i * 0.1, 0.08, 0.153, g => disc(g, 0.028, i % 2 ? '#26241f' : '#8a2f22', { seg: 6 }));
    });
    // budíky a kontrolky uprostřed
    for (let i = 0; i < 3; i++) budik(g, -0.2 + i * 0.2, 1.46, -0.784, 0.072, 0.6 + i * 0.7, on ? 0.35 : 0);
    for (let i = 0; i < 6; i++)
      bx(g, -0.24 + i * 0.096, 1.27, -0.782, 0.042, 0.042, 0.02, on ? dk(['#ff5a30', '#ffc04a', '#7ee060'][i % 3], 0.4) : '#3a352c', {
        e: on ? 1.5 : 0,
        ao: 0
      });
    for (let i = 0; i < 4; i++) bx(g, -0.2 + i * 0.13, 1.12, -0.782, 0.035, 0.09, 0.035, '#c0bba8');
    // elektronky na šasi
    BB(g, 0.0, 0.79, -0.6, 0.56, 0.09, 0.26, '#8d8b83', 0.008);
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 2; k++)
        if (k || i % 2)
          g.at(-0.21 + i * 0.105, 0.88, -0.68 + k * 0.14, g => {
            const h = k ? 0.13 : 0.19;
            g.lathe(
              [
                [0.034, 0],
                [0.04, h * 0.7],
                [0, h]
              ],
              hx(on ? dk('#ff8a34', 0.42) : '#59645f'),
              { seg: 6, ao: on ? 0.5 : 0.1, e: on ? 1.1 : 0 },
              false
            );
          });
    // rtuťový usměrňovač: skleněná baňka s rameny, za chodu fialově modrá
    g.at(0.62, 0.79, -0.64, g => {
      for (const x of [-0.24, 0.24]) bx(g, x, 0, 0.1, 0.035, 0.8, 0.035, '#3a474c');
      bx(g, 0, 0.78, 0.06, 0.52, 0.035, 0.14, '#3a474c');
      const c = on ? dk('#86a8ff', 0.45) : '#7f9694',
        e = on ? 1.35 : 0;
      g.lathe(
        [
          [0.06, 0],
          [0.08, 0.08],
          [0.17, 0.22],
          [0.19, 0.36],
          [0.13, 0.52],
          [0.05, 0.6],
          [0, 0.62]
        ],
        hx(c),
        { seg: 9, ao: on ? 0.35 : 0.2, e },
        false
      );
      for (let i = 0; i < 3; i++) {
        const a = 0.5 + i * 1.05;
        pipe(
          g,
          [
            [Math.cos(a) * 0.1, 0.2, Math.sin(a) * 0.1],
            [Math.cos(a) * 0.25, 0.14, Math.sin(a) * 0.22],
            [Math.cos(a) * 0.25, 0.3, Math.sin(a) * 0.22]
          ],
          [0.045, 0.04, 0.035],
          c,
          { seg: 5, cap: true, e }
        );
      }
    });
    for (let i = 0; i < 6; i++)
      g.at(-0.78 + i * 0.31, 1.65, -0.86, g => {
        g.cyl(0.03, 0.03, 0.035, MOSAZ, { seg: 4, open: true });
        g.lathe(
          [
            [0.028, 0.03],
            [0.055, 0.09],
            [0, 0.15]
          ],
          hx(on ? WARM : '#a9a898'),
          { seg: 6, ao: 0, e: on ? 1.5 : 0 },
          false
        );
      });
    // transformátor
    g.at(-0.5, 0.07, 0.4, g => {
      const J = '#4a4842';
      bx(g, 0, 0, 0, 0.84, 0.13, 0.3, J);
      bx(g, 0, 0.5, 0, 0.84, 0.13, 0.3, J);
      for (const x of [-0.3, 0, 0.3]) {
        g.at(x, 0.13, 0, g => {
          g.lathe(
            [
              [0.13, 0],
              [0.135, 0.02],
              [0.135, 0.35],
              [0.13, 0.37]
            ],
            hx(dk(MED, r.f(0.9, 1.15))),
            { seg: 9, j: 0.16 },
            false
          );
        });
        g.at(x, 0.63, 0, g =>
          g.lathe(
            [
              [0.03, 0],
              [0.055, 0.05],
              [0.03, 0.09],
              [0.045, 0.13],
              [0, 0.2]
            ],
            '#d6d0c0',
            { seg: 6 },
            false
          )
        );
      }
      bx(g, 0, 0.24, 0.152, 0.34, 0.13, 0.01, '#b59a3a', { ao: 0 });
      g.at(0, 0.25, 0.16, g => {
        ln(g, [0.03, 0.1, 0], [-0.02, 0.05, 0], 0.02, [0, 0, 1], '#6a1f18');
        ln(g, [-0.02, 0.055, 0], [0.03, 0.055, 0], 0.02, [0, 0, 1], '#6a1f18');
        ln(g, [0.03, 0.055, 0], [-0.02, 0.0, 0], 0.02, [0, 0, 1], '#6a1f18');
      });
    });
    // cívka s kabelem
    g.at(0.52, 0.4, 0.38, g => {
      val(g, 0, 0, 0, 'x', 0.2, 0.34, MED, 10);
      for (const x of [-0.19, 0.19]) {
        val(g, x, 0, 0, 'x', 0.33, 0.045, '#8a6b48', 12, '#9a7b55');
      }
      for (const q of [1, -1]) {
        g.push()
          .t(q * 0.216, 0, 0)
          .ry((q * PI) / 2);
        disc(g, 0.06, '#26231f', { seg: 7 });
        ln(g, [-0.3, 0, 0.002], [0.3, 0, 0.002], 0.02, [0, 0, 1], '#5f4a34');
        ln(g, [0, -0.3, 0.002], [0, 0.3, 0.002], 0.02, [0, 0, 1], '#5f4a34');
        g.pop();
      }
    });
    pipe(
      g,
      crv(
        [
          [0.5, 0.1, 0.6],
          [0.3, 0.085, 0.8],
          [-0.05, 0.085, 0.72],
          [-0.2, 0.085, 0.85],
          [-0.5, 0.085, 0.72]
        ],
        9
      ),
      0.018,
      '#1b1917',
      { seg: 4 }
    );
    pipe(
      g,
      crv(
        [
          [-0.2, 0.9, 0.4],
          [0.1, 1.0, 0.0],
          [0.2, 0.95, -0.4]
        ],
        6
      ),
      0.016,
      '#1b1917',
      { seg: 4 }
    );
    skluz(g, 0.0, 0.3, 0.62, 0.46, 0.99, 0.39);
  },
  tavic(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      SN = '#c4ccd3';
    g.push().t(0, 0, 0.06);
    prstenec(g, 0.74, 0.48, 15, 4, 0.17, 0.32);
    g.lathe(
      [
        [0.62, 0.02],
        [0.62, 0.4]
      ],
      hx(on ? HOT : '#120f0d'),
      { seg: 12, ao: on ? -0.5 : 0, e: on ? 1.7 : 0 },
      false
    );
    for (let q = 0; q < 4; q++) strana(g, q, 0.72, g => bx(g, 0, 0.31, 0.01, 0.4, 0.05, 0.06, LITINA));
    g.lathe(
      [
        [0.75, 0.48],
        [0.56, 0.5]
      ],
      '#5d4a3c',
      { seg: 15, ao: 0 },
      false
    );
    g.lathe(
      [
        [0.42, 0.4],
        [0.64, 0.5],
        [0.75, 0.74],
        [0.75, 1.0],
        [0.83, 1.07],
        [0.83, 1.12],
        [0.72, 1.12],
        [0.7, 0.98]
      ],
      '#474540',
      { seg: 14, ao: 0.3, j: 0.1 },
      false
    );
    for (const q of [-1, 1])
      pipe(
        g,
        [
          [q * 0.76, 0.92, -0.13],
          [q * 0.9, 0.98, -0.1],
          [q * 0.9, 0.98, 0.1],
          [q * 0.76, 0.92, 0.13]
        ],
        0.026,
        '#2b2926',
        { seg: 4 }
      );
    if (on) {
      g.at(0, 1.03, 0, g => {
        g.push().rx(-PI / 2);
        disc(g, 0.72, '#35545c', { seg: 14, mid: '#4a7078' });
        g.pop();
      });
      g.at(-0.12, 1.0, -0.1, g => mound(g, 0.42, 0.4, 0.3, SN, { seg: 9, n: 3, s }));
      for (const [x, z, q] of [
        [0.4, 0.22, 0.13],
        [0.1, 0.42, 0.1],
        [0.42, -0.25, 0.09]
      ])
        g.at(x, 1.03, z, g => mound(g, q, q * 0.8, 0.09, SN, { seg: 6, n: 2, s: s + x }));
    } else g.at(0, 1.0, 0, g => mound(g, 0.74, 0.74, 0.5, SN, { seg: 12, n: 4, s, amp: 0.16 }));
    // výpusť s ventilem
    pipe(
      g,
      [
        [0, 0.62, 0.7],
        [0, 0.62, 0.86],
        [0, 0.56, 0.9],
        [0, 0.44, 0.9]
      ],
      0.05,
      worn('#8d8b83', 0.3, { s }),
      { seg: 6 }
    );
    val(g, 0, 0.72, 0.8, 'y', 0.018, 0.12, KOV, 4);
    g.at(0, 0.78, 0.8, g => {
      g.lathe(
        [
          [0.085, 0],
          [0.085, 0.025],
          [0.04, 0.025]
        ],
        '#9a3324',
        { seg: 8, ao: 0 },
        false
      );
    });
    g.pop();
    // rumpál s okovem sněhu
    for (const q of [-1, 1]) {
      tram(g, [q * 0.88, 0, -0.9], [q * 0.5, 1.94, -0.72], 0.045, worn('#6d563c', 0.05, { s }));
      tram(g, [q * 0.9, 0, -0.55], [q * 0.5, 1.9, -0.72], 0.035, worn('#6d563c', 0.05, { s }));
    }
    tram(g, [-0.68, 1.92, -0.72], [0.68, 1.92, -0.72], 0.05, worn('#7d6446', 0.05, { s }));
    tram(g, [-0.34, 1.92, -0.86], [-0.34, 1.86, -0.06], 0.04, worn('#6d563c', 0.05, { s }));
    val(g, 0.1, 1.92, -0.72, 'x', 0.085, 0.34, '#8f8262', 7);
    pipe(
      g,
      [
        [-0.34, 1.84, -0.12],
        [-0.34, 1.62, -0.12]
      ],
      0.01,
      '#1b1917',
      { seg: 3 }
    );
    g.at(-0.34, 1.34, -0.12, g => {
      g.lathe(
        [
          [0.0, 0],
          [0.12, 0],
          [0.165, 0.22]
        ],
        '#7f8a8c',
        { seg: 8 },
        false
      );
      g.at(0, 0.17, 0, g => mound(g, 0.15, 0.15, 0.13, SN, { seg: 7, n: 2, s }));
      pipe(
        g,
        [
          [-0.16, 0.21, 0],
          [0, 0.33, 0],
          [0.16, 0.21, 0]
        ],
        0.008,
        '#3a3731',
        { seg: 3 }
      );
    });
    // bandaska, hromádka sněhu s lopatou, polínka
    g.at(0.76, 0, 0.78, g => bandaska(g));
    g.at(-0.72, 0, 0.72, g => {
      mound(g, 0.2, 0.2, 0.3, SN, { seg: 8, n: 3, s: s + 3 });
      g.push().rz(-0.14).rx(-0.2);
      pipe(
        g,
        [
          [0, 0.1, 0],
          [0, 1.0, 0]
        ],
        0.018,
        DREVO,
        { seg: 5, cap: true }
      );
      bx(g, 0, 0.02, 0, 0.2, 0.24, 0.02, '#77736a');
      g.pop();
    });
    for (let i = 0; i < 5; i++)
      val(g, 0.8, 0.06 + (i > 2 ? 0.1 : 0), 0.1 + (i % 3) * 0.12 + (i > 2 ? 0.06 : 0), 'x', 0.055, 0.3, '#6b4e34', 5, '#b08f62');
  },
  sklenik(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      F = worn('#b4b9ab', 0.1, { s, rust: '#6d5a42' }),
      X = [-0.92, -0.307, 0.307, 0.92],
      Z = 0.82,
      zc = -0.13,
      y0 = 0.32,
      y1 = 1.12,
      yr = 1.82;
    g.push().t(0, 0, zc);
    // truhla se zemí, záhony a brambory
    for (const q of [0, 1, 2, 3])
      strana(g, q, q % 2 ? 0.93 : Z + 0.01, g => {
        const w = q % 2 ? Z * 2 + 0.06 : 1.9;
        for (let k = 0; k < 2; k++) bx(g, 0, k * 0.165, 0, w, 0.155, 0.045, k ? '#75603f' : '#5f4d35');
      });
    suse(g, () => {
      patch(
        g,
        3,
        12,
        (u, v) => [(u - 0.5) * 1.82, 0.25 + 0.05 * Math.cos(v * TAU * 3 + PI), (0.5 - v) * 1.6],
        (p, u, v) => dk('#4a3828', 0.75 + 0.5 * Math.cos(v * TAU * 3 + PI) * 0.5 + 0.2),
        { flat: false, e: on ? 0.5 : 0 }
      );
      for (let k = 0; k < 3; k++)
        for (let i = 0; i < 5; i++) {
          if (r.ch(0.06)) continue;
          const x = -0.74 + i * 0.37 + r.f(-0.05, 0.05),
            z = (k - 1) * 0.533 + r.f(-0.03, 0.03),
            n = 6,
            h = r.f(0.2, 0.36),
            a0 = r() * 6;
          for (let q = 0; q < n; q++) {
            const a = a0 + (q / n) * TAU,
              w = 0.07,
              L = r.f(0.14, 0.23),
              c = r.pick(['#5f8f3a', '#6f9f42', '#4f7f36', '#83ab4c']),
              y = 0.28 + h * (0.45 + (0.55 * (q % 3)) / 2),
              dx = Math.cos(a),
              dz = Math.sin(a),
              P: V3 = [x + dx * 0.02, y - h * 0.3, z + dz * 0.02],
              Q: V3 = [x + dx * L - dz * w, y, z + dz * L + dx * w],
              T: V3 = [x + dx * L + dz * w, y, z + dz * L - dx * w];
            t3(g, P, T, Q, dk(c, 0.7), c, c, on ? 0.42 : 0);
            t3(g, P, Q, T, dk(c, 0.5), dk(c, 0.7), dk(c, 0.7), on ? 0.3 : 0);
          }
          if (r.ch(0.45)) g.at(x, 0.3 + h, z, g => blob(g, 0.035, 0.025, 0.035, r.pick(['#d8d3c6', '#a898bd']), { seg: 4, n: 2, half: true }));
        }
    });
    // rám
    const T = (a: V3, b: V3, q = 0.024) => pipe(g, [a, b], q, F, { seg: 4 });
    for (const x of X) {
      for (const q of [-1, 1]) {
        T([x, y0, q * Z], [x, y1, q * Z]);
        T([x, y1, q * Z], [x, yr, 0]);
      }
    }
    for (const q of [-1, 1]) {
      T([-0.93, y1, q * Z], [0.93, y1, q * Z], 0.03);
      T([-0.93, (y1 + yr) / 2, (q * Z) / 2], [0.93, (y1 + yr) / 2, (q * Z) / 2], 0.016);
      T([q * 0.92, y0, 0], [q * 0.92, yr, 0]);
      T([q * 0.92, y1, -Z], [q * 0.92, y1, Z]);
    }
    T([-0.95, yr, 0], [0.95, yr, 0], 0.036);
    // skla: jen odlesky, aby bylo vidět dovnitř; občas zatažená fólie nebo střep
    const sk = (a: V3, b: V3, c: V3, d: V3) => {
      const M = (u: number, v: number): V3 => [0, 1, 2].map(i => lp(lp(a[i], b[i], u), lp(d[i], c[i], u), v)) as V3,
        w = r();
      if (w < 0.1) return;
      const st = (u: number, k: number, c: Cl) => {
        const u1 = Math.min(1, u + k),
          P = [M(u, 0.04), M(u1, 0.04), M(Math.min(1, u1 + 0.3), 0.96), M(Math.min(1, u + 0.3), 0.96)];
        q4(g, P[0], P[1], P[2], P[3], c, c, dk(c, 1.1), dk(c, 1.1));
        q4(g, P[1], P[0], P[3], P[2], c);
      };
      if (w > 0.84) {
        const c = '#93a09b',
          P = [M(0, 0.02), M(1, 0.12), M(1, 1), M(0, 1)];
        q4(g, P[0], P[1], P[2], P[3], dk(c, 0.8), dk(c, 0.85), c, c);
        q4(g, P[1], P[0], P[3], P[2], dk(c, 0.7));
        return;
      }
      st(r.f(0.02, 0.16), 0.13, '#8fa6a8');
      st(r.f(0.36, 0.5), 0.06, '#a9bcbc');
    };
    for (let i = 0; i < 3; i++)
      for (const q of [1, -1]) {
        const [a, b] = q > 0 ? [X[i], X[i + 1]] : [X[i + 1], X[i]];
        sk([a, y0, q * Z], [b, y0, q * Z], [b, y1, q * Z], [a, y1, q * Z]);
        sk([a, y1, q * Z], [b, y1, q * Z], [b, yr, 0], [a, yr, 0]);
      }
    for (const q of [1, -1])
      for (const k of [0, 1]) {
        const [a, b] = q > 0 == k > 0 ? [k ? 0 : -Z, k ? -Z : 0] : [k ? 0 : Z, k ? Z : 0];
        sk([q * 0.92, y0, a], [q * 0.92, y0, b], [q * 0.92, y1, b], [q * 0.92, y1, a]);
      }
    for (const x of [-0.46, 0.46]) {
      pipe(
        g,
        [
          [x, yr, 0],
          [x, 1.5, 0]
        ],
        0.008,
        '#1b1917',
        { seg: 3 }
      );
      lampa(g, x, 1.36, 0, 0.2, '#7d8674', on);
    }
    g.pop();
    // bedýnka brambor před čelem
    g.at(0.42, 0, 0.84, g => {
      bedynka(g, 0.6, 0.34, 0.26, '#86694a', false);
      for (let i = 0; i < 8; i++)
        g.at(-0.22 + (i % 4) * 0.145, 0.3, i > 3 ? -0.05 : 0.06, g =>
          blob(g, 0.07, 0.055, 0.055, r.pick(['#a5885a', '#8f7448', '#b0935f']), { seg: 5, n: 3, half: true })
        );
    });
    g.at(-0.55, 0, 0.86, g => {
      g.lathe(
        [
          [0.0, 0],
          [0.09, 0],
          [0.1, 0.2]
        ],
        '#5f7f86',
        { seg: 7 },
        false
      );
      g.push()
        .t(0, 0.18, 0)
        .rx(-PI / 2);
      disc(g, 0.095, '#2f4a50', { seg: 7 });
      g.pop();
      pipe(
        g,
        [
          [0.08, 0.06, 0],
          [0.22, 0.22, 0.02]
        ],
        0.018,
        '#5f7f86',
        { seg: 4 }
      );
    });
  },
  pekarna(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      cx = -0.22,
      zc = -0.2,
      HL = (p: V3) =>
        mx(
          mx('#b8a583', '#8f7a5a', nz2(p[0] * 3 + s, p[1] * 3, p[2] * 3)),
          SOOT,
          0.7 * sst(0.12, 0.6, p[2]) * sst(0.1, 0.55, p[1]) + 0.25 * sst(0.8, 0.4, nz2(p[0] * 2 + s, p[1] * 2, p[2] * 2 + 9)) * 0.5
        );
    zed(g, cx, 0, zc, 1.36, 0.5, 1.36, 4, {
      pal: ['#a89c84', '#b5aa92', '#978c74', '#a0947c', '#8a5a42'],
      bw: 0.28,
      hole: (x, y, q) => q == 0 && Math.abs(x) < 0.3 && y < 0.38,
      top: '#8a7a60'
    });
    g.at(cx, 0, zc + 0.68, g => {
      q4(g, [-0.36, 0, -0.05], [0.36, 0, -0.05], [0.36, 0.4, -0.05], [-0.36, 0.4, -0.05], '#14110f');
      for (let i = 0; i < 6; i++)
        val(g, -0.2 + (i % 3) * 0.19 + (i > 2 ? 0.08 : 0), 0.08 + (i > 2 ? 0.15 : 0), -0.0, 'z', 0.078, 0.1, '#5f452f', 6, '#b8986a');
    });
    // hliněná klenba s ústím
    g.at(cx, 0.5, zc, g => {
      blob(g, 0.66, 0.72, 0.64, HL, { seg: 13, n: 5, half: true, amp: 0.06, s, pow: 0.92 });
      for (let i = 0; i < 4; i++) {
        const a = r.f(-0.9, 1.6),
          p = (t: number): V3 => [
            Math.cos(a + t * 0.4) * 0.665 * Math.cos(0.35 + t * 0.5),
            Math.sin(0.35 + t * 0.5) * 0.735,
            Math.sin(a + t * 0.4) * 0.645 * Math.cos(0.35 + t * 0.5)
          ];
        ln(g, p(0), p(1), 0.016, p(0.5), '#5a4a38');
      }
    });
    g.push().t(cx, 0.5, zc + 0.74);
    {
      const O = arc(0, 0.2, 0.37, 0, PI, 8),
        I = arc(0, 0.16, 0.23, PI, 0, 6);
      ext(
        g,
        [[0.37, 0], ...O, [-0.37, 0], [-0.23, 0], ...I, [0.23, 0]],
        0.34,
        p => mx('#a08c6c', SOOT, 0.8 * sst(0.42, 0.2, Math.hypot(p[0], p[1] - 0.16))),
        '#6d5c46',
        { back: false }
      );
    }
    q4(
      g,
      [-0.24, 0.0, -0.12],
      [0.24, 0.0, -0.12],
      [0.24, 0.4, -0.12],
      [-0.24, 0.4, -0.12],
      on ? MELT : COLD,
      on ? MELT : COLD,
      on ? HOT : COLD,
      on ? HOT : COLD,
      on ? 1.5 : 0
    );
    if (on)
      for (let i = 0; i < 5; i++) {
        g.push()
          .t(-0.17 + i * 0.085, 0.0, -0.07)
          .ry(i);
        chunk(g, 0.09, 0.07, 0.07, i % 2 ? HOT : '#2a1610', r);
        g.pop();
      }
    else for (const x of [-0.1, 0.1]) g.at(x, 0.0, -0.06, g => bochnik(g, r, 0.1));
    bx(g, 0, -0.05, 0.12, 0.86, 0.05, 0.3, '#94866c');
    g.pop();
    // komínek
    zed(g, cx, 0.8, -0.74, 0.32, 1.42, 0.3, 9, {
      bw: 0.17,
      pal: ['#a08a6c', '#8c543a', '#96633f', '#a89c84'],
      soot: (_, y) => 0.7 * sst(0.9, 1.42, y),
      top: '#1b1613'
    });
    bx(g, cx, 2.14, -0.74, 0.4, 0.05, 0.38, '#7d6a52');
    zed(g, cx, 0.0, -0.8, 0.4, 0.8, 0.3, 5, { bw: 0.2, pal: ['#a89c84', '#978c74', '#8a5a42'] });
    // police s bochníky
    for (const z of [-0.86, 0.62]) for (const x of [0.56, 0.92]) bx(g, x, 0, z, 0.045, 1.36, 0.045, '#5f4a34');
    suse(g, () => {
      for (const [k, y] of [
        [0, 0.36],
        [1, 0.76],
        [2, 1.16]
      ]) {
        bx(g, 0.74, y, -0.12, 0.42, 0.03, 1.52, '#a5835c');
        for (let i = 0; i < 4; i++)
          if (r.ch(0.9))
            g.at(0.75, y + 0.03, -0.68 + i * 0.37 + r.f(-0.03, 0.03), g => {
              g.ry(r.f(-0.3, 0.3));
              bochnik(g, r, 0.14);
            });
      }
    });
    g.push().t(0.74, 1.42, -0.12).rz(-0.12);
    bx(g, 0, 0, 0, 0.56, 0.03, 1.66, '#6d5a42', { top: '#7d6a4e' });
    g.pop();
    // lopata, pytel mouky, výdejní prkno
    g.push().t(-0.86, 0, 0.62).rz(-0.16).rx(-0.1);
    pipe(
      g,
      [
        [0, 0, 0],
        [0, 1.35, 0]
      ],
      0.018,
      DREVO,
      { seg: 5 }
    );
    bx(g, 0, 1.3, 0, 0.24, 0.32, 0.02, '#9a7d56');
    g.pop();
    g.push()
      .t(-0.62, 0, 0.78)
      .rz(PI / 2 - 0.1)
      .t(0.22, -0.12, 0);
    pytel(g, r, 0.46, 0.26, 0.26, '#c4b99e');
    g.pop();
    skluz(g, 0.5, 0.46, 0.68, 0.42, 0.99, 0.38, '#86694a', 0.04);
    suse(g, () => {
      for (const x of [0.4, 0.6]) g.at(x, 0.41, 0.82, g => bochnik(g, r, 0.11));
    });
  },
  palirna(g, r, o) {
    const s = r.f(0, 40),
      on = o.on,
      CU = (p: V3) =>
        mx(
          mx(mx('#d69c5a', '#a8683a', nz2(p[0] * 4 + s, p[1] * 3, p[2] * 4)), '#ffe0ac', 0.8 * sst(0.1, 0.9, -Math.cos(4 * Math.atan2(p[2], p[0])))),
          '#5a8a74',
          0.7 * sst(0.6, 0.76, nz2(p[0] * 3 + s + 7, p[1] * 5, p[2] * 3))
        ),
      P: V3 = [-0.4, 0, -0.28];
    g.box(1.92, 0.05, 1.92, '#6d665a');
    g.push().t(P[0], 0.05, P[2]);
    prstenec(g, 0.54, 0.46, 11, 4, 0.17, 0.32);
    g.lathe(
      [
        [0.44, 0.02],
        [0.44, 0.4]
      ],
      hx(on ? HOT : '#120f0d'),
      { seg: 10, ao: on ? -0.5 : 0, e: on ? 1.7 : 0 },
      false
    );
    for (let q = 0; q < 4; q++) strana(g, q, 0.52, g => bx(g, 0, 0.31, 0.01, 0.38, 0.05, 0.06, LITINA));
    g.lathe(
      [
        [0.55, 0.46],
        [0.4, 0.48]
      ],
      '#5d4a3c',
      { seg: 11, ao: 0 },
      false
    );
    // měděný kotel s kloboukem
    const L: V2[] = [
      [0.4, 0.42],
      [0.55, 0.56],
      [0.6, 0.78],
      [0.52, 1.02],
      [0.3, 1.18],
      [0.17, 1.26],
      [0.17, 1.36],
      [0.29, 1.5],
      [0.29, 1.64],
      [0.14, 1.8],
      [0.07, 1.9]
    ];
    pipe(
      g,
      L.map(l => [0, l[1], 0] as V3),
      L.map(l => l[0]),
      CU,
      { seg: 12 }
    );
    for (const [y, R] of [
      [0.78, 0.615],
      [1.31, 0.185]
    ])
      g.at(0, y - 0.03, 0, g =>
        g.lathe(
          [
            [R, 0],
            [R + 0.012, 0.055]
          ],
          '#7d4a2a',
          { seg: 12, ao: 0 },
          false
        )
      );
    g.at(0, 0.98, 0.52, g => {
      g.push().rx(-0.55);
      budik(g, 0, 0, 0, 0.09, 1, on ? 0.4 : 0);
      g.pop();
    });
    pipe(
      g,
      crv(
        [
          [0, 1.88, 0],
          [0.03, 2.06, 0.02],
          [0.25, 2.12, 0.1],
          [0.6, 1.86, 0.26],
          [0.86, 1.58, 0.4],
          [0.92, 1.42, 0.43]
        ],
        10
      ),
      [0.07, 0.066, 0.06, 0.056, 0.052, 0.048, 0.046, 0.044, 0.042, 0.04],
      CU,
      { seg: 6 }
    );
    g.pop();
    // sud s chladicí spirálou
    const B: V3 = [0.5, 0.05, 0.18];
    g.push().t(...B);
    patch(
      g,
      13,
      3,
      (u, v) => {
        const a = -u * TAU,
          R = [0.33, 0.39, 0.4, 0.36][Math.round(v * 3)];
        return [Math.cos(a) * R, [0, 0.24, 0.5, 0.78][Math.round(v * 3)], Math.sin(a) * R];
      },
      (p, u) => dk('#7d5c3c', Math.round(u * 13) % 2 ? 0.82 : 1.12),
      { wrap: true, flat: true }
    );
    for (const [y, R] of [
      [0.12, 0.372],
      [0.62, 0.392]
    ])
      g.at(0, y, 0, g =>
        g.lathe(
          [
            [R, 0],
            [R, 0.055]
          ],
          '#3f3b36',
          { seg: 13, ao: 0 },
          false
        )
      );
    g.lathe(
      [
        [0.36, 0.78],
        [0.32, 0.78],
        [0.32, 0.68]
      ],
      '#6d5034',
      { seg: 13, ao: 0 },
      false
    );
    g.push()
      .t(0, 0.7, 0)
      .rx(-PI / 2);
    disc(g, 0.33, '#2f4a50', { seg: 11, mid: '#3f6068' });
    g.pop();
    pipe(
      g,
      Array.from({ length: 23 }, (_, i) => {
        const a = (i / 22) * TAU * 3.1 + 0.6,
          q = i / 22;
        return [Math.cos(a) * 0.22, 1.36 - q * 0.66, Math.sin(a) * 0.22] as V3;
      }),
      0.031,
      CU,
      { seg: 4 }
    );
    for (const a of [0.4, 2.5, 4.6]) bx(g, Math.cos(a) * 0.22, 0.68, Math.sin(a) * 0.22, 0.025, 0.72, 0.025, '#5f4a34');
    pipe(
      g,
      [
        [0, 0.2, 0.36],
        [0, 0.2, 0.5],
        [0, 0.14, 0.54]
      ],
      0.022,
      CU,
      { seg: 5 }
    );
    g.pop();
    // demižon pod výpustí, přepravka s lahvemi, polínka
    g.at(0.5, 0.05, 0.8, g => {
      g.lathe(
        [
          [0.0, 0],
          [0.11, 0.0],
          [0.13, 0.06],
          [0.12, 0.15],
          [0.04, 0.21],
          [0.035, 0.24]
        ],
        '#3f6a50',
        { seg: 8, j: 0.12 },
        false
      );
    });
    g.at(-0.38, 0.05, 0.68, g => {
      bedynka(g, 0.66, 0.24, 0.34, '#86694a', false);
      for (let i = 0; i < 8; i++)
        if (r.ch(0.92))
          g.at(-0.24 + (i % 4) * 0.16, 0.04, i > 3 ? 0.08 : -0.08, g => {
            const c = r.pick(['#5f8f72', '#8a6430', '#7f9a94']);
            g.lathe(
              [
                [0.055, 0],
                [0.055, 0.22],
                [0.02, 0.29],
                [0.02, 0.37]
              ],
              hx(c),
              { seg: 6, ao: 0.3 },
              false
            );
            g.at(0, 0.37, 0, g =>
              g.lathe(
                [
                  [0.022, 0],
                  [0, 0.03]
                ],
                r.ch(0.5) ? '#a8402e' : '#b5b0a0',
                { seg: 5, ao: 0 },
                false
              )
            );
          });
    });
    for (let i = 0; i < 4; i++)
      val(g, 0.72, 0.1 + (i > 2 ? 0.1 : 0), -0.86 + (i % 3) * 0.13 + (i > 2 ? 0.07 : 0), 'x', 0.06, 0.4, '#6b4e34', 5, '#b08f62');
    skluz(g, -0.38, 0.4, 0.84, 0.44, 0.99, 0.39);
  },
  sklad(g, r, o) {
    const s = r.f(0, 40),
      P = worn(r.pick(['#5f7680', '#6d7a5f', '#7d6a4c']), 0.3, { s, low: 0.4 });
    podlaha(g, 1.94, 1.94, 0.07, '#6d5a42', 7);
    // plechové stěny a střecha nad zadní polovinou
    g.push().t(0, 0.07, -0.95);
    plech(g, 1.88, 1.32, 14, P);
    g.pop();
    for (const q of [-1, 1]) {
      g.push()
        .t(q * 0.95, 0.07, -0.42)
        .ry((q * PI) / 2);
      plech(g, 1.06, 1.36, 8, P);
      g.pop();
    }
    for (const x of [-0.94, 0.94])
      for (const [z, h] of [
        [-0.94, 1.38],
        [0.12, 1.52]
      ])
        bx(g, x, 0.05, z, 0.07, h, 0.07, '#4f4a40');
    strecha(g, 2, -0.99, 1.44, 0.22, 1.66, 16, worn('#80776a', 0.46, { s: s + 8 }));
    BB(g, 0, 1.36, 0.2, 1.5, 0.2, 0.04, '#7a2f24', 0.01);
    g.at(0, 1.405, 0.226, g => txt(g, 'СКЛАД', 0.11, '#d8ceae', { t: 0.022 }));
    // násypka
    g.at(0.46, 0, 0.52, g => {
      const A = 0.42,
        a = 0.15,
        y0 = 0.42,
        y1 = 0.92,
        c = worn('#a5822f', 0.26, { s: s + 4 }),
        Q = (w: number, y: number, q: number): V3 => {
          const t = (q * PI) / 2 + PI / 4;
          return [Math.cos(t) * w * Math.SQRT2, y, Math.sin(t) * w * Math.SQRT2];
        };
      for (let q = 0; q < 4; q++) {
        pn(g, Q(a, y0, q + 1), Q(a, y0, q), Q(A, y1, q), Q(A, y1, q + 1), 2, 2, c);
        pn(g, Q(a, y0, q), Q(a, y0, q + 1), Q(A - 0.02, y1, q + 1), Q(A - 0.02, y1, q), 1, 1, dk('#6d5522', 0.6));
        const u = Q(A, y1 - 0.03, q),
          v = Q(A, y1 - 0.03, q + 1);
        tram(g, u, v, 0.026, '#8a6b28');
        tram(g, [u[0] * 0.96, 0.07, u[2] * 0.96], u, 0.03, '#4f4a40');
      }
      for (let i = 0; i < 7; i++) {
        g.push()
          .t(r.f(-0.2, 0.2), 0.62 + r.f(0, 0.08), r.f(-0.2, 0.2))
          .ry(r() * 6);
        chunk(g, 0.2, 0.15, 0.18, r.pick(['#3b3734', '#7d4632', '#6b6964', '#5d5449']), r);
        g.pop();
      }
      BB(g, 0, 0.1, 0, 0.36, 0.32, 0.36, '#4a4640', 0.02);
    });
    // bedny, sud, pytle
    const W = ['#86694a', '#78603f', '#947650'];
    g.at(-0.52, 0.07, -0.5, g => bedynka(g, 0.66, 0.5, 0.56, W[0], true));
    g.push().t(-0.5, 0.57, -0.52).ry(r.f(-0.25, 0.25));
    bedynka(g, 0.52, 0.42, 0.46, W[1], true);
    g.pop();
    g.push().t(-0.56, 0.07, 0.3).ry(r.f(-0.15, 0.15));
    bedynka(g, 0.6, 0.42, 0.5, W[2], true);
    g.pop();
    g.at(0.24, 0.07, -0.55, g => {
      g.lathe(
        [
          [0.21, 0],
          [0.21, 0.2],
          [0.225, 0.22],
          [0.21, 0.24],
          [0.21, 0.46],
          [0.225, 0.48],
          [0.21, 0.5],
          [0.21, 0.7],
          [0.18, 0.7]
        ],
        hx(r.pick(['#4f6a74', '#6d4a30', '#55663f'])),
        { seg: 10, j: 0.1 },
        false
      );
      g.push()
        .t(0, 0.68, 0)
        .rx(-PI / 2);
      disc(g, 0.19, '#4a4640', { seg: 10 });
      g.pop();
    });
    g.at(0.7, 0.07, -0.62, g => bag(g, r, 0.17, 0.5, '#8f8262'));
    g.push().t(-0.5, 0.07, 0.76).ry(0.1);
    pytel(g, r, 0.56, 0.2, 0.28, '#8f8262');
    g.pop();
    g.push().t(-0.52, 0.5, 0.3).ry(0.5);
    pytel(g, r, 0.5, 0.18, 0.26, '#998b6a');
    g.pop();
    if (o.on) lampa(g, -0.1, 1.28, 0.3, 0.1, '#4f6a58', true);
    else lampa(g, -0.1, 1.28, 0.3, 0.1, '#4f6a58', false);
    skluz(g, 0.46, 0.4, 0.7, 0.44, 0.99, 0.38);
  },
  vydej(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#7a3a2a', '#4f6a74', '#5f6f4c']),
      P = worn(c, 0.22, { s, low: 0.3 });
    bx(g, 0, 0, -0.17, 0.82, 0.07, 0.62, '#4a4640');
    BB(g, 0, 0.07, -0.2, 0.78, 0.84, 0.52, P, 0.025);
    g.push().t(0, 0.91, -0.2).rx(0.07);
    BB(g, 0, 0, 0, 0.86, 0.05, 0.6, dk(c, 0.75), 0.012);
    g.pop();
    // otvor s pásky a skluz k +Z, žlutočerné okraje
    g.push().t(0, 0, 0.062);
    q4(g, [-0.29, 0.4, 0.003], [0.29, 0.4, 0.003], [0.29, 0.72, 0.003], [-0.29, 0.72, 0.003], '#0d0b0a');
    for (let i = 0; i < 4; i++)
      q4(
        g,
        [-0.28 + i * 0.14, 0.52 + (i % 2) * 0.02, 0.02],
        [-0.155 + i * 0.14, 0.52, 0.02],
        [-0.155 + i * 0.14, 0.72, 0.008],
        [-0.28 + i * 0.14, 0.72, 0.008],
        '#2c2925'
      );
    for (let i = 0; i < 8; i++) bx(g, -0.28 + i * 0.08, 0.72, 0.01, 0.08, 0.06, 0.03, i % 2 ? '#1f1c19' : '#c09a38', { ao: 0 });
    g.pop();
    skluz(g, 0, 0.56, 0.06, 0.5, 0.495, 0.37, '#8d8b83', 0.1);
    for (const q of [-1, 1]) {
      bx(g, q * 0.24, 0, 0.36, 0.05, 0.36, 0.05, '#4a4640');
      for (let i = 0; i < 4; i++) {
        const a = 0.1 + i * 0.1,
          b = a + 0.1,
          y = (z: number) => lp(0.5, 0.37, (z - 0.06) / 0.435) + 0.1;
        const A: V3 = [q * 0.284, y(a) - 0.05, a],
          B: V3 = [q * 0.284, y(b) - 0.05, b],
          C: V3 = [q * 0.284, y(b), b],
          D: V3 = [q * 0.284, y(a), a];
        q > 0 ? q4(g, B, A, D, C, i % 2 ? '#1f1c19' : '#c09a38') : q4(g, A, B, C, D, i % 2 ? '#1f1c19' : '#c09a38');
      }
    }
    // dvířka, páka, lampička
    g.at(-0.2, 0.8, 0.063, g => txt(g, String(r.int(1, 9)), 0.1, '#d8ceae', { t: 0.02 }));
    strana(g, 1, 0.392, g => {
      for (let i = 0; i < 4; i++) bx(g, 0.2, 0.5 + i * 0.07, 0, 0.34, 0.02, 0.012, dk(c, 0.5));
      g.push().t(-0.08, 0.5, 0.008).rx(0.05);
      bx(g, 0, -0.02, 0, 0.09, 0.05, 0.03, '#4a4640');
      bx(g, 0, 0, 0, 0.03, 0.24, 0.025, '#8d8b83');
      g.at(0, 0.24, 0.01, g => g.sph(0.035, '#9a3324', { seg: 6, ao: 0 }));
      g.pop();
    });
    g.at(0.24, 0.97, -0.18, g => {
      g.cyl(0.05, 0.06, 0.035, '#3b3a36', { seg: 7 });
      g.lathe(
        [
          [0.045, 0.035],
          [0.05, 0.08],
          [0.03, 0.12],
          [0, 0.13]
        ],
        hx(o.on ? dk('#ffb03a', 0.45) : '#6d5a34'),
        { seg: 7, ao: 0, e: o.on ? 1.9 : 0 },
        false
      );
    });
  },
  vyhybka(g, r, o) {
    const s = r.f(0, 40),
      c = worn('#5d6664', 0.24, { s });
    g.box(0.94, 0.26, 0.94, '#3f3d38', { ao: 0.4 });
    suse(g, () => q4(g, [-0.47, 0.338, 0.47], [0.47, 0.338, 0.47], [0.47, 0.338, -0.47], [-0.47, 0.338, -0.47], '#4a4640'));
    for (let q = 0; q < 4; q++)
      strana(g, q, 0.47, g => {
        val(g, 0, 0.29, -0.0, 'x', 0.046, 0.78, '#77736a', 6);
        q4(g, [-0.38, 0.3, -0.04], [0.38, 0.3, -0.04], [0.38, 0.338, -0.04], [-0.38, 0.338, -0.04], '#1f1c19');
      });
    suse(g, () => {
      for (let i = 0; i < 3; i++)
        for (const q of [0, 1]) {
          g.push().ry((q * PI) / 2);
          ln(g, [-0.36 + i * 0.36, 0.341 + q * 0.001, -0.4], [-0.36 + i * 0.36, 0.341 + q * 0.001, 0.4], 0.02, [0, 1, 0], '#6b665c');
          g.pop();
        }
    });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        BB(g, x * 0.435, 0, z * 0.435, 0.12, 0.47, 0.12, c, 0.012);
        for (let i = 0; i < 2; i++) bx(g, x * 0.435, 0.36 + i * 0.07, z * 0.435, 0.126, 0.035, 0.126, i ? '#1f1c19' : '#c09a38', { ao: 0 });
      }
    g.at(0, 0.338, 0, g =>
      g.lathe(
        [
          [0.13, 0],
          [0.11, 0.03],
          [0, 0.032]
        ],
        '#6b685f',
        { seg: 9, ao: 0 },
        false
      )
    );
    bx(g, 0.435, 0.47, 0.435, 0.08, 0.035, 0.08, o.on ? dk('#7ee060', 0.4) : '#3c4a34', { e: o.on ? 1.7 : 0, ao: 0 });
  },
  sloup(g, r, o) {
    const s = r.f(0, 40),
      w = (p: V3) =>
        dk(mx('#6f5a42', '#8f8472', nz2(p[0] * 14 + s, p[1] * 0.7, p[2] * 14)), 0.74 + 0.42 * nz(Math.atan2(p[2], p[0]) * 3, p[1] * 0.4 + s));
    pipe(
      g,
      [
        [0, 0, 0],
        [0, 1.4, 0],
        [0, 3.95, 0]
      ],
      [0.1, 0.092, 0.068],
      w,
      { seg: 7, cap: true }
    );
    BB(g, 0, 0, -0.13, 0.13, 1.15, 0.11, worn('#8b877b', 0.05, { s }), 0.015);
    for (const y of [0.45, 0.95])
      g.at(0, y, -0.05, g => {
        g.s(1, 1, 1.55);
        g.lathe(
          [
            [0.112, 0],
            [0.112, 0.045]
          ],
          '#3f3a34',
          { seg: 7, ao: 0 },
          false
        );
      });
    g.at(0, 0, 0, g => mound(g, 0.3, 0.3, 0.1, '#5a4c3a', { s, seg: 8, n: 2 }));
    // konzola a izolátory; dráty se vážou ve výšce 3.6
    bx(g, 0, 3.32, 0.075, 0.92, 0.09, 0.07, '#5f4c38');
    for (const q of [-1, 1]) tram(g, [q * 0.34, 3.33, 0.08], [0, 3.04, 0.07], 0.014, '#4a4038');
    for (const x of [-0.4, -0.17, 0.17, 0.4])
      g.at(x, 3.41, 0.075, g =>
        g.lathe(
          [
            [0.012, 0],
            [0.055, 0.06],
            [0.032, 0.11],
            [0.045, 0.15],
            [0, 0.195]
          ],
          '#dcd6c6',
          { seg: 6 },
          false
        )
      );
    bx(g, 0, 3.55, 0, 0.2, 0.06, 0.2, '#4a4038');
    // lampa
    pipe(
      g,
      crv(
        [
          [0, 2.5, 0.06],
          [0, 2.86, 0.16],
          [0, 2.92, 0.27],
          [0, 2.8, 0.32]
        ],
        4
      ),
      0.018,
      '#4a4640',
      { seg: 5 }
    );
    g.at(0, 2.68, 0.32, g => lampa(g, 0, 0, 0, 0.17, '#6b8a76', o.on));
    BB(g, 0, 1.35, 0.1, 0.15, 0.2, 0.07, worn('#6b7264', 0.3, { s }), 0.01);
    g.push().t(0, 1.75, 0.088);
    bx(g, 0, 0, 0, 0.13, 0.15, 0.008, '#b59a3a', { ao: 0 });
    ln(g, [0.02, 0.125, 0.01], [-0.02, 0.07, 0.01], 0.018, [0, 0, 1], '#6a1f18');
    ln(g, [-0.02, 0.075, 0.01], [0.025, 0.075, 0.01], 0.018, [0, 0, 1], '#6a1f18');
    ln(g, [0.025, 0.075, 0.01], [-0.015, 0.02, 0.01], 0.018, [0, 0, 1], '#6a1f18');
    g.pop();
    pipe(
      g,
      crv(
        [
          [0.02, 3.4, 0.1],
          [0.1, 3.1, 0.12],
          [0.06, 2.0, 0.13],
          [0.02, 1.55, 0.13]
        ],
        5
      ),
      0.009,
      '#1b1917',
      { seg: 3 }
    );
  },
  plot(g, r) {
    const s = r.f(0, 40),
      W = (c: Cl) => (p: V3) => dk(c, 0.7 + 0.55 * nz(p[0] * 14 + s, p[1] * 1.3, p[2] * 14));
    for (const y of [0.24, 0.82]) bx(g, 0, y, -0.05, 1, 0.08, 0.05, '#5f4c36'); // ráhna i drát končí přesně na hranici dlaždice
    const cs = ['#8a6e4a', '#7a6040', '#9a7e58', '#807054', '#6d7a66'];
    const tin = r.int(0, 3);
    for (let i = 0; i < 5; i++) {
      if (i == tin || i == tin + 1) continue;
      const h = r.f(0.88, 1.08),
        c = r.pick(cs);
      g.push()
        .t(-0.4 + i * 0.2, 0, 0)
        .rz(r.f(-0.02, 0.02));
      ext(
        g,
        [
          [-0.092, 0.03],
          [0.092, 0.03],
          [0.092, h - 0.06],
          [0.03, h],
          [-0.092, h - 0.03]
        ],
        0.03,
        W(c),
        dk(c, 0.7),
        { back: true }
      );
      for (const y of [0.28, 0.86]) bx(g, 0, y - 0.01, 0.002, 0.025, 0.025, 0.006, '#3a342c');
      g.pop();
    }
    g.push()
      .t(-0.3 + tin * 0.2, 0.06, 0.012)
      .rz(r.f(-0.04, 0.04));
    plech(g, 0.42, 0.86, 6, worn(r.pick(['#7f9096', '#8a4636', '#8d8374']), 0.42, { s }), 2);
    g.pop();
    // naostřené kůly šikmo ven, sloupek a ostnatý drát
    for (const q of [-0.26, 0.27]) {
      const x = q + r.f(-0.03, 0.03);
      pipe(
        g,
        [
          [q, 0.02, -0.16],
          [x, 0.6, 0.3],
          [x, 0.74, 0.41]
        ],
        [0.055, 0.05, 0.004],
        W('#c9aa78'),
        { seg: 4 }
      );
    }
    tram(g, [0, 0, -0.1], [0, 1.12, -0.1], 0.042, W('#6d563c'));
    tram(g, [0, 1.06, -0.1], [0, 1.25, 0.08], 0.026, W('#6d563c'));
    tram(g, [0, 0.0, -0.42], [0, 0.72, -0.12], 0.03, W('#6d563c'));
    for (const [y, z, d] of [
      [1.1, -0.05, 0.05],
      [1.23, 0.07, 0.06]
    ]) {
      pipe(
        g,
        [-0.5, -0.25, 0, 0.25, 0.5].map(x => [x, y - d * (Math.abs(x) * 2) ** 2, z] as V3),
        0.01,
        '#77746c',
        { seg: 3 }
      );
      for (let i = 0; i < 6; i++) {
        const x = -0.42 + i * 0.167,
          q = y - d * (Math.abs(x) * 2) ** 2;
        g.push()
          .t(x, q, z)
          .ry(PI / 4)
          .rz(i);
        ln(g, [-0.045, 0, 0], [0.045, 0, 0], 0.015, [0, 0, 1], '#9a978d');
        ln(g, [0, -0.045, 0], [0, 0.045, 0], 0.015, [0, 0, 1], '#9a978d');
        g.pop();
      }
    }
  },
  kulomet(g, r) {
    const cs = ['#a89a76', '#b0a27e', '#9a8c6a', '#b5a888'],
      R = 0.345;
    for (const [k, L] of [
      [0, [-2, -1, 0, 1, 2, 3]],
      [1, [-1.5, -0.5, 0.5, 1.5, 2.5, -2.5]],
      [2, [-1, 0, 1]]
    ] as [number, number[]][])
      for (const i of L) {
        const a = PI / 2 + i * 1.02,
          q = k == 2 ? R + 0.01 : R;
        g.push()
          .t(Math.cos(a) * q, k * 0.15, Math.sin(a) * q)
          .ry(-a + PI / 2 + r.f(-0.06, 0.06))
          .rz(r.f(-0.04, 0.04));
        pytel(g, r, 0.4, 0.185, 0.235, r.pick(cs), 5);
        g.pop();
      }
    for (let i = 0; i < 3; i++) {
      const a = PI / 2 + (i / 3) * TAU;
      tram(g, [Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2], [0, 0.6, 0], 0.022, '#3b3e33');
    }
    g.at(0, 0.55, 0, g => g.cyl(0.045, 0.055, 0.07, '#3b3e33', { seg: 6 }));
  },
  reflektor(g, r, o) {
    const s = r.f(0, 40),
      G = worn('#5f6b52', 0.24, { s });
    for (let q = 0; q < 4; q++) {
      const a = (q * PI) / 2 + PI / 4,
        x = Math.cos(a),
        z = Math.sin(a);
      tram(g, [x * 0.56, 0, z * 0.56], [x * 0.12, 1.9, z * 0.12], 0.026, G);
      bx(g, x * 0.55, 0, z * 0.55, 0.14, 0.035, 0.14, '#4a4640');
      const b = a + PI / 2;
      for (const t of [0.22, 0.62]) {
        const k = lp(0.56, 0.12, t),
          y = 1.9 * t;
        pipe(
          g,
          [
            [x * k, y, z * k],
            [Math.cos(b) * k, y, Math.sin(b) * k]
          ],
          0.014,
          G,
          { seg: 4 }
        );
      }
      pipe(
        g,
        [
          [x * 0.46, 0.42, z * 0.46],
          [Math.cos(b) * 0.29, 1.18, Math.sin(b) * 0.29]
        ],
        0.011,
        G,
        { seg: 3 }
      );
    }
    bx(g, 0, 1.88, 0, 0.3, 0.05, 0.3, '#4a5442');
    g.at(0, 1.93, 0, g => g.cyl(0.05, 0.06, 0.13, '#3b3e33', { seg: 7 }));
    // skříňka s pákou, svinutý kabel
    BB(g, 0.02, 0.02, 0, 0.34, 0.36, 0.26, worn('#6b7264', 0.2, { s }), 0.015);
    bx(g, 0.1, 0.24, 0.135, 0.05, 0.05, 0.02, o.on ? dk('#7ee060', 0.4) : '#3c4a34', { e: o.on ? 1.7 : 0, ao: 0 });
    bx(g, -0.06, 0.2, 0.14, 0.025, 0.12, 0.03, '#9a3324');
    pipe(
      g,
      crv(
        [
          [0, 1.9, 0.06],
          [0.06, 1.2, 0.1],
          [0.1, 0.5, 0.14],
          [0.1, 0.36, 0.06]
        ],
        5
      ),
      0.013,
      '#1b1917',
      { seg: 3 }
    );
    for (let i = 0; i < 2; i++)
      g.at(-0.05, 0.02 + i * 0.035, 0.34, g =>
        g.lathe(
          [
            [0.1, 0],
            [0.13, 0.015],
            [0.1, 0.03]
          ],
          '#1f1c19',
          { seg: 9, ao: 0 },
          false
        )
      );
  },
  halda_uhli(g, r) {
    const s = r.f(0, 40),
      // uhlí je tmavé, ale lesklé: bez světlejších plošek vypadá halda jako díra v zemi
      c = (p: V3) => mx('#25272d', '#4c515d', sst(0.35, 0.85, nz2(p[0] * 4 + s, p[1] * 6, p[2] * 4))),
      Y = kopa(g, 1.34, 0.98, s, c, { seg: 18, n: 6, rough: 0.24, pow: 1.5 });
    // ohrádka z prken vzadu, ať je na první pohled jasné, že je to hromada
    for (const [o, L] of [
      [0, 2.76],
      [1, 2.76]
    ])
      for (let i = 0; i < 3; i++) {
        const w = L - r.f(0, 0.16) - (i === 2 ? r.f(0.2, 0.9) : 0),
          k = r.f(-0.03, 0.03) + (L - w) * (r.ch(0.5) ? 0.5 : -0.5),
          b = r.pick(['#8a6a48', '#77593a', '#96774f', '#6b5238']);
        g.push()
          .t(o ? -1.42 : k, 0.05 + i * 0.215, o ? k : -1.42)
          .rz(o ? 0 : r.f(-0.012, 0.012));
        bx(g, 0, 0, 0, o ? 0.05 : w, 0.185, o ? w : 0.05, b);
        g.pop();
      }
    for (const q of [-1.2, 0, 1.2]) {
      bx(g, q, 0, -1.47, 0.09, 0.8 + r.f(0, 0.1), 0.07, '#5a4430');
      bx(g, -1.47, 0, q, 0.07, 0.8 + r.f(0, 0.1), 0.09, '#5a4430');
    }
    for (let i = 0; i < 84; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r.f(0.0, 1)) * 1.34,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        k = r.f(0.13, 0.3) * (q > 1.1 ? 0.7 : q < 0.5 ? 0.8 : 1);
      g.push()
        .t(x, Math.max(0, Y(x, z) - k * 0.3), z)
        .ry(r() * TAU)
        .rz(r.f(-0.5, 0.5));
      chunk(g, k * 1.15, k * 0.85, k, r.pick(['#2a2c33', '#363a43', '#474c58', '#5d6575', '#8792a6', '#202228']), r, 0.38);
      g.pop();
    }
    // zapíchnutá lopata pro měřítko
    g.push()
      .t(0.62, Y(0.62, 0.72) + 0.12, 0.72)
      .rz(-0.28)
      .rx(0.2);
    pipe(
      g,
      [
        [0, 0, 0],
        [0, 0.85, 0]
      ],
      0.02,
      '#a5835c',
      { seg: 5, cap: true }
    );
    bx(g, 0, -0.16, 0, 0.22, 0.26, 0.02, '#a5a196');
    g.pop();
  },
  halda_srot(g, r) {
    const s = r.f(0, 40),
      Y = kopa(g, 1.38, 0.6, s, p => mx('#3f281c', '#7a4c30', nz2(p[0] * 5 + s, p[1] * 5, p[2] * 5)), { seg: 16, n: 5, rough: 0.24, pow: 1.9 }),
      RZ = ['#8a4c28', '#7a4426', '#9a5c34', '#6b3a22', '#77736a', '#5f787e', '#7a3f2c', '#66624a'],
      put = (x: number, z: number, dy: number, f: (g: GB) => void, a = r() * TAU, tilt = 0.35) => {
        g.push()
          .t(x, Y(x, z) + dy, z)
          .ry(a)
          .rx(r.f(-tilt, tilt))
          .rz(r.f(-tilt, tilt));
        f(g);
        g.pop();
      };
    for (let i = 0; i < 30; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r.f(0.0, 1)) * 1.3;
      put(Math.cos(a) * q, Math.sin(a) * q, -0.03, g => chunk(g, r.f(0.16, 0.4), r.f(0.04, 0.14), r.f(0.12, 0.3), r.pick(RZ), r, 0.3));
    }
    // dveře auta, pračka, kola, trubky, nosníky, ozubená kola, radiátor, plechy
    put(
      0.5,
      0.72,
      0.0,
      g => {
        g.rx(-0.95);
        const c = worn(r.pick(['#6b929a', '#b39a54', '#9a4636']), 0.34, { s });
        ext(
          g,
          [
            [-0.42, 0],
            [0.4, 0],
            [0.44, 0.42],
            [0.3, 0.8],
            [-0.2, 0.8],
            [-0.42, 0.45]
          ],
          0.05,
          c,
          '#5a4a38',
          {
            holes: [
              [
                [-0.32, 0.45],
                [0.34, 0.45],
                [0.25, 0.72],
                [-0.15, 0.72]
              ]
            ]
          }
        );
        bx(g, 0.3, 0.34, 0.0, 0.12, 0.03, 0.02, '#a5a196');
      },
      -0.25,
      0.06
    );
    put(
      -0.5,
      0.42,
      -0.14,
      g => {
        BB(g, 0, 0, 0, 0.48, 0.54, 0.44, worn('#c4c1b1', 0.3, { s: s + 3 }), 0.03);
        g.at(0, 0.27, 0.225, g => {
          disc(g, 0.18, '#77736a', { seg: 10 });
          g.t(0, 0, 0.005);
          disc(g, 0.14, '#1f1c19', { seg: 10 });
        });
      },
      0.4,
      0.22
    );
    put(
      0.15,
      0.05,
      0.06,
      g => {
        g.rx(0.35);
        tyre(g, 0.29, 0.17, '#85847c', { seg: 11 });
      },
      0.7,
      0.2
    );
    put(
      -0.98,
      0.3,
      0.08,
      g => {
        g.rx(-1.25);
        tyre(g, 0.26, 0.15, null, { seg: 9 });
      },
      0.3,
      0.2
    );
    const zub = (R: number, c: Cl) => {
      const n = 9,
        P: V2[] = [];
      for (let i = 0; i < n; i++)
        for (const [k, q] of [
          [0, 0.8],
          [0.18, 1],
          [0.5, 1],
          [0.68, 0.8]
        ]) {
          const a = ((i + k) / n) * TAU;
          P.push([Math.cos(a) * R * q, Math.sin(a) * R * q]);
        }
      ext(g, P, 0.08, c, dk(c, 0.75), { back: false });
      g.t(0, 0, 0.004);
      disc(g, R * 0.28, '#1d1815', { seg: 7 });
    };
    put(
      1.0,
      0.2,
      0.14,
      () => {
        g.rx(-0.8);
        zub(0.27, '#a08a6a');
      },
      0.6,
      0.1
    );
    put(
      -0.12,
      1.0,
      0.12,
      () => {
        g.rx(-1.0);
        zub(0.22, '#c0a468');
      },
      0.1,
      0.1
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r.f(-0.3, 0.3),
        q = r.f(0.35, 0.8),
        L = r.f(0.8, 1.25),
        sl = r.f(0.16, 0.4);
      g.push()
        .t(Math.cos(a) * q, Y(Math.cos(a) * q, Math.sin(a) * q) + 0.06, Math.sin(a) * q)
        .ry(-a + r.f(-0.5, 0.5))
        .rz(-sl);
      i % 2
        ? pipe(
            g,
            [
              [-L / 2, 0, 0],
              [L / 2, 0, 0]
            ],
            r.f(0.035, 0.06),
            worn(r.pick(RZ), 0.4, { s: s + i }),
            { seg: 6, cap: true }
          )
        : (() => {
            bx(g, 0, 0, 0, L, 0.02, 0.13, '#7a4426');
            bx(g, 0, 0.02, 0, L, 0.12, 0.02, '#6b3a22');
            bx(g, 0, 0.14, 0, L, 0.02, 0.13, '#8a5230');
          })();
      g.pop();
    }
    put(
      -0.45,
      -0.5,
      0.0,
      g => {
        for (let i = 0; i < 6; i++) bx(g, -0.25 + i * 0.1, 0, 0, 0.075, 0.46, 0.13, i % 2 ? '#a39c86' : '#928b76');
      },
      0.9,
      0.4
    );
    for (const [x, z, c] of [
      [0.3, -0.8, '#7f9096'],
      [-1.0, -0.35, '#8a4636'],
      [0.95, 0.8, '#8d8374']
    ] as [number, number, string][])
      put(
        x,
        z,
        0.05,
        g => {
          g.rx(-1.25);
          plech(g, 0.6, 0.46, 7, worn(c, 0.45, { s: s + x }), 1);
        },
        r() * TAU,
        0.15
      );
    put(
      -0.05,
      0.42,
      0.0,
      g => {
        g.rx(-0.95);
        g.lathe(
          [
            [0.19, 0],
            [0.19, 0.2],
            [0.205, 0.22],
            [0.19, 0.24],
            [0.18, 0.52],
            [0.15, 0.52]
          ],
          hx(r.pick(['#5f7f8a', '#a0602f'])),
          { seg: 9, j: 0.14 },
          false
        );
        g.push()
          .t(0, 0.5, 0)
          .rx(-PI / 2);
        disc(g, 0.16, '#1d1815', { seg: 9 });
        g.pop();
      },
      2.5,
      0.15
    );
  },
  halda_ruina(g, r) {
    const s = r.f(0, 40),
      pal: Cl[] = ['#a5583a', '#b3663e', '#944c30', '#bd7648', '#8a4630', '#b0a088'],
      Y = kopa(
        g,
        1.4,
        0.62,
        s,
        p =>
          mx(
            mx('#9a8a74', '#6d5a48', nz2(p[0] * 3.4 + s, p[1] * 3, p[2] * 3.4)),
            '#8a4a32',
            sst(0.5, 0.7, nz2(p[0] * 4 + s + 5, p[1] * 4, p[2] * 4)) * 0.7
          ),
        { seg: 17, n: 5, rough: 0.2, pow: 1.8 }
      );
    for (let i = 0; i < 72; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r.f(0.0, 1)) * 1.34,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q;
      g.push()
        .t(x, Math.max(0, Y(x, z) - 0.02), z)
        .ry(r() * TAU)
        .rx(r.f(-0.5, 0.5))
        .rz(r.f(-0.5, 0.5));
      g.box(r.ch(0.3) ? 0.16 : 0.3, 0.095, 0.15, hx(dk(r.pick(pal), r.f(0.85, 1.15))), { ao: 0.1, j: 0.08 });
      g.pop();
    }
    // kusy zdiva, které drží pohromadě
    for (const [x, z, a, w, h] of [
      [0.6, 0.5, 0.3, 0.62, 0.38],
      [-0.5, 0.72, -0.7, 0.5, 0.3],
      [-0.1, -0.3, 1.2, 0.74, 0.46]
    ]) {
      g.push()
        .t(x, Y(x, z) - 0.08, z)
        .ry(a)
        .rz(r.f(0.2, 0.4))
        .rx(-0.25);
      zed(g, 0, 0, 0, w, h, 0.28, Math.round(h / 0.095), { pal, bw: 0.28 });
      g.pop();
    }
    // trámy: jeden konec zasypaný, druhý trčí ze svahu ven
    for (const [a, q, L, sl] of [
      [0.5, 0.45, 1.7, 0.24],
      [2.3, 0.5, 1.5, 0.3],
      [3.9, 0.4, 1.6, 0.2],
      [5.3, 0.5, 1.4, 0.34]
    ]) {
      const x = Math.cos(a) * q,
        z = Math.sin(a) * q;
      g.push()
        .t(x, Y(x, z) + 0.04, z)
        .ry(-a + r.f(-0.35, 0.35))
        .rz(-sl + r.f(-0.05, 0.12));
      bb(g, L, 0.13, 0.12, p => dk(mx('#7d6242', SOOT, 0.75 * sst(L * 0.15, L * 0.5, p[0])), 0.75 + 0.5 * nz(p[0] * 2.5, p[1] * 20 + s, p[2] * 20)), {
        b: 0.016
      });
      g.pop();
    }
    g.push()
      .t(-0.86, Y(-0.86, 0.1) + 0.03, 0.1)
      .ry(0.9)
      .rx(-1.0);
    for (const [x, y, w, h] of [
      [0, 0, 0.56, 0.05],
      [0, 0.62, 0.56, 0.05],
      [-0.26, 0, 0.05, 0.67],
      [0.26, 0, 0.05, 0.67],
      [0, 0, 0.035, 0.67]
    ])
      bx(g, x, y, 0, w, h, 0.045, '#b8baa8');
    g.pop();
    g.push()
      .t(0.45, Y(0.45, -0.55) + 0.16, -0.55)
      .ry(2.6)
      .rx(-0.6);
    shard(g, r, 0.8, 0.6, 0.14, worn('#9a968a', 0.04, { s }), '#8b877b', 3);
    g.pop();
  }
};

// ═════════════ pohyblivé díly (počátek v ose) ═════════════
/** Věnec kola s osou X: poloměry a šířka. */
const venec = (g: GB, R0: number, R1: number, w: number, c: Cl, seg = 16) => {
  g.push().rz(-PI / 2);
  const h = w / 2;
  g.lathe(
    [
      [R0, -h],
      [R1, -h],
      [R1, h],
      [R0, h],
      [R0, -h]
    ],
    hx(c),
    { seg, ao: 0, j: 0.09 },
    false
  );
  g.pop();
};
const paprsky = (g: GB, n: number, R0: number, R1: number, w: number, c: Cl, a = 0) => {
  for (let i = 0; i < n; i++) {
    g.push()
      .rx(a + (i / n) * TAU)
      .t(0, R0, 0);
    g.box(w, R1 - R0, w * 1.15, hx(c), { ao: 0 });
    g.pop();
  }
};
const D: Partial<Record<StrojKind, (g: GB) => void>> = {
  vyhybka(g) {
    g.cyl(0.045, 0.05, 0.12, '#8d8b83', { seg: 7, ao: 0 });
    for (const q of [1, -1]) {
      g.push().ry(q > 0 ? 0 : PI);
      for (let i = 0; i < 6; i++) {
        const a = -0.33 + i * 0.11;
        q4(
          g,
          [a, 0.005, 0.016],
          [a + 0.11, 0.005, 0.016],
          [a + 0.11, 0.145, 0.016],
          [a, 0.145, 0.016],
          (i + (q > 0 ? 0 : 1)) % 2 ? '#1f1c19' : '#c9a23c'
        );
      }
      g.pop();
    }
    g.at(0, 0.145, 0, g => g.box(0.66, 0.02, 0.05, '#a5822f', { ao: 0 }));
    g.at(0, 0.165, 0, g =>
      g.lathe(
        [
          [0.06, 0],
          [0.05, 0.02],
          [0, 0.022]
        ],
        '#9a3324',
        { seg: 7, ao: 0 },
        false
      )
    );
  },
  kulomet(g) {
    const K = '#33342f',
      Z = '#59663f';
    bx(g, 0, -0.04, 0, 0.09, 0.07, 0.3, '#3b3e33');
    BB(g, 0, 0.03, -0.06, 0.1, 0.13, 0.44, K, 0.012);
    bx(g, 0, 0.16, -0.04, 0.08, 0.03, 0.3, '#42433d');
    val(g, 0, 0.1, 0.34, 'z', 0.034, 0.4, '#2b2c28', 7);
    g.push()
      .t(0, 0.1, 0)
      .rx(PI / 2);
    for (let i = 0; i < 4; i++)
      g.lathe(
        [
          [0.036, 0.2 + i * 0.08],
          [0.052, 0.2 + i * 0.08],
          [0.052, 0.23 + i * 0.08],
          [0.036, 0.23 + i * 0.08]
        ],
        '#4f5148',
        { seg: 6, ao: 0 },
        false
      );
    g.pop();
    val(g, 0, 0.1, 0.66, 'z', 0.02, 0.28, '#3b3c36', 5);
    bx(g, 0, 0.068, 0.82, 0.075, 0.062, 0.09, '#2b2c28');
    bx(g, 0, 0.17, 0.16, 0.012, 0.09, 0.012, K);
    g.at(0, 0.23, -0.18, g => {
      bx(g, 0, -0.04, 0, 0.06, 0.05, 0.02, K);
    });
    for (const q of [-1, 1]) {
      pipe(
        g,
        [
          [q * 0.035, 0.14, -0.28],
          [q * 0.05, 0.13, -0.37],
          [q * 0.05, 0.03, -0.38]
        ],
        0.013,
        DREVO,
        { seg: 4 }
      );
      g.push()
        .t(q * 0.13, -0.05, 0.14)
        .ry(q * 0.28);
      BB(g, q * 0.06, 0, 0, 0.24, 0.4, 0.018, worn(Z, 0.2, { s: 3 + q }), 0.006);
      g.pop();
    }
    BB(g, -0.135, -0.02, -0.02, 0.13, 0.17, 0.2, worn(ZELENA, 0.16, { s: 4 }), 0.01);
    for (let i = 0; i < 3; i++) bx(g, -0.082 + i * 0.026, 0.16 - i * 0.008, -0.02, 0.018, 0.018, 0.12, i % 2 ? MED : '#c9a24e');
  },
  reflektor(g) {
    const G = worn('#6b7860', 0.22, { s: 5 });
    for (const q of [-1, 1]) {
      tram(g, [q * 0.34, -0.12, 0], [q * 0.34, 0.1, 0], 0.024, '#3f4638');
      g.push()
        .t(q * 0.35, 0.08, 0)
        .ry((q * PI) / 2);
      disc(g, 0.05, '#8d8b83', { seg: 7 });
      g.pop();
    }
    tram(g, [-0.35, -0.2, 0], [0.35, -0.2, 0], 0.026, '#3f4638');
    tram(g, [-0.34, -0.2, 0], [-0.34, -0.1, 0], 0.024, '#3f4638');
    tram(g, [0.34, -0.2, 0], [0.34, -0.1, 0], 0.024, '#3f4638');
    val(g, 0, -0.24, 0, 'y', 0.05, 0.08, '#3b3e33', 7);
    g.push().t(0, 0.08, 0).rx(0.16);
    patch(
      g,
      14,
      4,
      (u, v) => {
        const a = u * TAU,
          [R, z] = [
            [0.1, -0.24],
            [0.22, -0.18],
            [0.29, -0.02],
            [0.3, 0.16],
            [0.33, 0.2]
          ][Math.round(v * 4)];
        return [Math.cos(a) * R, Math.sin(a) * R, z];
      },
      G,
      { wrap: true, flip: false }
    );
    g.push().t(0, 0, -0.24).ry(PI);
    disc(g, 0.1, '#4a5442', { seg: 8 });
    g.pop();
    g.push().rx(PI / 2);
    g.lathe(
      [
        [0.33, 0.2],
        [0.33, 0.23],
        [0.285, 0.21]
      ],
      '#3f4638',
      { seg: 14, ao: 0 },
      false
    );
    g.pop();
    g.at(0, 0, 0.17, g => {
      disc(g, 0.285, dk('#ffe9bd', 0.5), { seg: 14, e: 0.85, mid: dk('#fff6e0', 0.62) });
      for (let i = 0; i < 3; i++) bx(g, -0.13 + i * 0.13, -0.27, 0.045, 0.014, 0.54, 0.014, '#3f4638');
    });
    for (let i = 0; i < 4; i++) bx(g, -0.09 + i * 0.06, 0.27, -0.06, 0.03, 0.06, 0.14, '#4a5442');
    pipe(
      g,
      [
        [-0.1, 0.3, 0.05],
        [-0.07, 0.4, 0.05],
        [0.07, 0.4, 0.05],
        [0.1, 0.3, 0.05]
      ],
      0.012,
      '#3f4638',
      { seg: 4 }
    );
    g.pop();
  },
  rypadlo(g) {
    venec(g, 0.34, 0.41, 0.17, '#7d6a3c', 14);
    paprsky(g, 6, 0.06, 0.35, 0.055, '#a97e28');
    val(g, 0, 0, 0, 'x', 0.11, 0.3, '#55514a', 8, '#8d8b83');
    val(g, 0, 0, 0, 'x', 0.04, 0.42, '#a5a196', 5);
    for (let i = 0; i < 8; i++) {
      g.push()
        .rx((i / 8) * TAU)
        .t(0, 0.39, 0);
      const a = 0.12,
        c = i % 2 ? '#6d4a30' : '#5d5449',
        A: V3[] = [
          [-a, 0, 0.07],
          [a, 0, 0.07],
          [a, 0.2, 0.1],
          [-a, 0.2, 0.1]
        ],
        B: V3[] = [
          [-a, 0, -0.08],
          [a, 0, -0.08],
          [a, 0.15, -0.13],
          [-a, 0.15, -0.13]
        ];
      q4(g, A[0], A[1], A[2], A[3], dk(c, 0.5), dk(c, 0.5), '#1c1814', '#1c1814');
      q4(g, B[1], B[0], B[3], B[2], c);
      q4(g, A[1], B[1], B[2], A[2], c, c, dk(c, 1.25), dk(c, 1.25));
      q4(g, B[0], A[0], A[3], B[3], c, c, dk(c, 1.25), dk(c, 1.25));
      q4(g, A[3], A[2], B[2], B[3], dk(c, 0.9));
      g.at(0, 0.17, 0.1, g => {
        g.rx(0.25);
        g.box(0.26, 0.045, 0.035, '#b5b0a2', { ao: 0 });
      });
      g.pop();
    }
  },
  kotel(g) {
    venec(g, 0.42, 0.515, 0.1, '#8f8b80', 16);
    paprsky(g, 6, 0.06, 0.43, 0.055, '#8a3527');
    val(g, 0, 0, 0, 'x', 0.09, 0.16, '#5a251c', 8, '#a5a196');
    g.push().rx(0.52).t(0, 0.3, 0);
    g.box(0.085, 0.1, 0.2, '#5a251c', { ao: 0 });
    g.pop();
  },
  dilna(g) {
    venec(g, 0.2, 0.255, 0.09, '#a5a196', 16);
    paprsky(g, 5, 0.03, 0.21, 0.045, '#7d7a70');
    val(g, 0, 0, 0, 'x', 0.055, 0.13, '#6b685f', 7, '#c4c0b3');
  },
  municka(g) {
    g.push().rz(PI / 2);
    venec(g, 0.3, 0.36, 0.05, '#9a3324', 14);
    paprsky(g, 4, 0.04, 0.31, 0.04, '#7d2a1e');
    g.pop();
    val(g, 0, 0.01, 0, 'y', 0.07, 0.12, '#a5a196', 8);
    for (const q of [-1, 1])
      g.at(q * 0.33, 0, 0, g => {
        g.sph(0.08, '#3a3a36', { seg: 6, ao: 0 });
      });
    val(g, 0, 0.1, 0.33, 'y', 0.022, 0.16, DREVO, 5);
  }
};

export function addStroj(g: GB, kind: StrojKind, seed: number, o: { on?: boolean; /** z letadla je dílna */ dil?: boolean } = {}): void {
  // vlastní náhoda stroje: přestavba dvora nezmění vzhled ostatních strojů
  const keep = g.r,
    id = (seed ^ hash(kind)) >>> 0;
  g.r = rng(id);
  if (kind in KRESLI2) KRESLI2[kind as keyof typeof KRESLI2](g, rng(id + 1), o);
  else if (kind in KRESLI3) KRESLI3[kind as keyof typeof KRESLI3](g, rng(id + 1), o);
  else if (kind in KRESLI4) KRESLI4[kind as keyof typeof KRESLI4](g, rng(id + 1), o);
  else S[kind as keyof typeof S](g, rng(id + 1), o);
  g.r = keep;
}
export function addCast(g: GB, kind: StrojKind): void {
  const keep = g.r;
  g.r = rng(7);
  (DILY2[kind as keyof typeof DILY2] || DILY3[kind as keyof typeof DILY3] || DILY4[kind as keyof typeof DILY4] || D[kind])?.(g);
  g.r = keep;
}

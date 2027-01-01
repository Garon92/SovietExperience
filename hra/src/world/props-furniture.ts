// Nábytek panelákového bytu 70. a 80. let a vybavení hráčovy základny. Záda stojí u z = −0.48 (zeď), čelo k +Z.
// Stavebnice tvarů (patch, bb, pipe, tiles…) je v props-street.ts.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import {
  Draw,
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
  q4,
  t3,
  patch,
  pn,
  bb,
  rb,
  pipe,
  crv,
  arc,
  ext,
  tiles,
  rug,
  ln,
  disc,
  blob,
  debris,
  txt,
  star,
  RUST,
  SOOT,
  STEEL,
  shard,
  chunk
} from './props-street';

import { BIDA, LUXUS } from '../data/bohatstvi';
const Z0 = -0.48,
  BRASS = '#a88a48',
  CHROME = '#a3a39b',
  ENAMEL = '#cbc6b3',
  DARK = '#171310';
/** Dřevo s kresbou podél osy dir a lesklým lakem. */
const wood =
  (base: Cl, s = 0, dir = 1, gl = 0.22) =>
  (p: V3): C3 => {
    const q = [p[0] * 13 + s, p[1] * 13, p[2] * 13];
    q[dir] *= 0.09;
    const n = nz(q[0], q[1], q[2]),
      m = nz(p[0] * 1.6 + s, p[1] * 1.6, p[2] * 1.6);
    return mx(dk(base, 0.72 + 0.52 * n), '#d9a56a', gl * sst(0.35, 0.9, m));
  };
/** Smalt: zažloutlý, dole a po hranách rez. */
const enam =
  (s = 0, c: Cl = ENAMEL, k = 0.12) =>
  (p: V3): C3 =>
    mx(worn(c, k, { s, low: 0.35, f: 4.2 })(p), '#8f8458', 0.3 * nz2(p[0] * 2.4 + s, p[1] * 2.4, p[2] * 2.4));
/** Polštář w×h×d s oblými hranami; barva po sloupcích i (podél X) a řadách k (zpředu přes vršek dozadu). */
function pad(
  g: GB,
  w: number,
  h: number,
  d: number,
  nx: number,
  c: (i: number, k: number) => Cl,
  o: { r?: number; puff?: number; side?: Cl; s?: number; top?: number; k0?: number; k1?: number; bot?: Cl } = {}
) {
  const R = Math.min(o.r ?? 0.05, h * 0.49, d * 0.4),
    T = o.top ?? 3,
    P: V2[] = [
      [d / 2 - 0.01, 0],
      [d / 2, h - R],
      [d / 2 - R * 0.3, h - R * 0.3]
    ];
  for (let i = 0; i <= T; i++) P.push([lp(d / 2 - R, -d / 2 + R, i / T), h]);
  P.push([-d / 2 + R * 0.3, h - R * 0.3], [-d / 2, h - R], [-d / 2 + 0.01, 0]);
  const n = P.length - 1,
    pf = o.puff ?? 0.015,
    s = o.s ?? 0;
  const f = (u: number, v: number): V3 => {
    const i = Math.round(v * n),
      [z, y] = P[i],
      e = Math.sin(u * PI) ** 0.35,
      x = (u - 0.5) * w;
    return [
      x,
      y * (1 - 0.12 * (1 - e)) + (i > 1 && i < n - 1 ? pf * (e + 0.9 * (nz(x * 4 + s, z * 4) - 0.5)) : 0),
      z + (i > 0 && i < 3 ? pf * e : 0)
    ];
  };
  const a0 = o.k0 ?? 0,
    a1 = n - (o.k1 ?? 0);
  tiles(g, nx, n, f, (i, k) => (k < a0 || k >= a1 ? null : c(i, k)), { j: 0.05 });
  if (o.bot) q4(g, [-w / 2, 0, -d / 2 + 0.01], [w / 2, 0, -d / 2 + 0.01], [w / 2, 0, d / 2 - 0.01], [-w / 2, 0, d / 2 - 0.01], o.bot);
  for (const e of [0, 1]) {
    const sc = dk(o.side ?? c(e ? nx - 1 : 0, 1), 0.9),
      m: V3 = [(e - 0.5) * w, h * 0.5, 0];
    for (let i = 0; i < n; i++) {
      const a = f(e, i / n),
        b = f(e, (i + 1) / n);
      e ? t3(g, m, a, b, sc) : t3(g, m, b, a, sc);
    }
  }
}
/** Čtyři nohy do rozkroku. */
const legs = (g: GB, w: number, d: number, h: number, c: CF, sp = 0.04, q = 0.02) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      pipe(
        g,
        [
          [x * (w / 2 + sp), 0, z * (d / 2 + sp)],
          [(x * w) / 2, h, (z * d) / 2]
        ],
        [q * 0.55, q],
        c,
        { seg: 5 }
      );
};
/** Řada knih na polici (jen hřbety a ořízky). */
function books(g: GB, r: Rng, x0: number, x1: number, y: number, z: number, H: number, D = 0.17) {
  let x = x0;
  const cs = ['#7a3228', '#3f5a48', '#8a6a3a', '#34485a', '#a08c62', '#5a2f3a', '#6b6a58', '#8f4a2a', '#2c3038', '#b8a888'];
  while (x < x1 - 0.03) {
    if (r.ch(0.06)) {
      x += r.f(0.04, 0.1);
      continue;
    }
    const set = r.ch(0.3) ? r.int(3, 5) : 1,
      w = r.f(0.032, 0.06),
      h = H * r.f(0.66, 0.97),
      c = r.pick(cs);
    for (let i = 0; i < set && x + w < x1; i++) {
      const q = r.f(0.9, 1.1);
      q4(g, [x, y, z], [x + w - 0.003, y, z], [x + w - 0.003, y + h, z], [x, y + h, z], dk(c, 0.7 * q), dk(c, 0.7 * q), dk(c, q), dk(c, q));
      q4(g, [x, y + h, z], [x + w - 0.003, y + h, z], [x + w - 0.003, y + h, z - D], [x, y + h, z - D], '#b3a684');
      if (i == set - 1 && r.ch(0.3))
        q4(
          g,
          [x + w - 0.003, y + H * 0.5, z],
          [x + w - 0.003, y + H * 0.5, z - D * 0.6],
          [x + w - 0.003, y + h, z - D * 0.6],
          [x + w - 0.003, y + h, z],
          dk(c, 0.5)
        );
      if (r.ch(0.18))
        q4(
          g,
          [x + 0.003, y + h * 0.72, z + 0.002],
          [x + w - 0.006, y + h * 0.72, z + 0.002],
          [x + w - 0.006, y + h * 0.82, z + 0.002],
          [x + 0.003, y + h * 0.82, z + 0.002],
          '#b89b56'
        );
      x += w;
    }
  }
}
/** Drobnost na čele (knoflík, úchyt): jen čelo a vršek. */
const kb = (g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl) => {
  q4(g, [x - w / 2, y, z + d], [x + w / 2, y, z + d], [x + w / 2, y + h, z + d], [x - w / 2, y + h, z + d], c);
  q4(g, [x - w / 2, y + h, z + d], [x + w / 2, y + h, z + d], [x + w / 2, y + h, z], [x - w / 2, y + h, z], dk(c, 1.5));
};
/** Dvířka: deska s kresbou, vykládaný rámeček a knoflík. */
function door(
  g: GB,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  c: CF,
  o: { knob?: number; ky?: number; col?: Cl; line?: Cl; nx?: number; ny?: number; bar?: boolean } = {}
) {
  const e = 0.006;
  pn(g, [x0 + e, y0 + e, z], [x1 - e, y0 + e, z], [x1 - e, y1 - e, z], [x0 + e, y1 - e, z], o.nx ?? 2, o.ny ?? 3, c);
  if (o.line) {
    const i = 0.035,
      a: V3 = [x0 + i, y0 + i, z + 0.003],
      b: V3 = [x1 - i, y0 + i, z + 0.003],
      d: V3 = [x1 - i, y1 - i, z + 0.003],
      h: V3 = [x0 + i, y1 - i, z + 0.003];
    for (const [p, q] of [
      [a, b],
      [b, d],
      [d, h],
      [h, a]
    ])
      ln(g, p, q, 0.008, [0, 0, 1], o.line);
  }
  if (o.knob !== undefined) {
    const kx = o.knob < 0 ? x0 + 0.04 : o.knob > 0 ? x1 - 0.04 : (x0 + x1) / 2;
    o.bar
      ? kb(g, kx, o.ky ?? (y0 + y1) / 2, z, 0.018, 0.13, 0.022, o.col ?? CHROME)
      : kb(g, kx, o.ky ?? (y0 + y1) / 2, z, 0.024, 0.024, 0.024, o.col ?? BRASS);
  }
}
/** Sklenice, broušená váza, svícen: malé rotační tělísko. */
const lat = (g: GB, x: number, y: number, z: number, p: V2[], c: Cl, seg = 6) =>
  g.at(x, y, z, g => g.lathe(p, hx(c), { seg, ao: 0.25, j: 0.16 }, false));
const CRYS = '#a9c0c6',
  VASE: V2[] = [
    [0.03, 0],
    [0.045, 0.03],
    [0.028, 0.08],
    [0.05, 0.16]
  ],
  GOB: V2[] = [
    [0.026, 0],
    [0.006, 0.012],
    [0.006, 0.05],
    [0.032, 0.075],
    [0.03, 0.11]
  ],
  BOWL: V2[] = [
    [0.03, 0],
    [0.03, 0.015],
    [0.085, 0.06],
    [0, 0.045]
  ];
const plate = (g: GB, x: number, y: number, z: number, R: number, c: Cl = '#cfcab8', rim: Cl = '#5f7f92') => {
  g.at(x, y, z, g => {
    g.lathe(
      [
        [R * 0.6, 0],
        [R, 0.018],
        [R * 0.86, 0.016]
      ],
      hx(rim),
      { seg: 10, ao: 0 },
      false
    );
    g.lathe(
      [
        [R * 0.86, 0.016],
        [R * 0.6, 0.008],
        [0, 0.007]
      ],
      hx(c),
      { seg: 10, ao: 0 },
      false
    );
  });
};
const loaf = (g: GB, x: number, y: number, z: number, a = 0) => {
  g.push()
    .t(x, y + 0.045, z)
    .ry(a);
  blob(g, 0.14, 0.055, 0.07, p => mx('#8a5628', '#c08a4a', sst(0, 0.05, p[1])), { seg: 8, n: 5, pow: 0.8 });
  for (const q of [-0.06, 0, 0.06]) ln(g, [q - 0.01, 0.057, 0.03], [q + 0.02, 0.057, -0.03], 0.012, [0, 1, 0], '#d3ab6e');
  g.pop();
};
/** Kostkovaný nebo kytičkový ubrus na stole w×d ve výšce y, přes hranu visí dr. */
function cloth(g: GB, r: Rng, w: number, d: number, y: number, dr: number, nx: number, nz_: number) {
  const k = r.int(0, 2),
    [a, b, c] = r.pick([
      ['#a8433a', '#c9bfa4', '#8f3a32'],
      ['#4f7088', '#c5bfa9', '#3f5c72'],
      ['#7d8a4c', '#cbc3a2', '#66733c'],
      ['#b0803a', '#d0c4a0', '#97692e']
    ]),
    s = r.f(0, 9),
    col = (i: number, j: number): Cl =>
      k == 0
        ? i % 2 && j % 2
          ? c
          : i % 2 || j % 2
            ? a
            : b
        : k == 1
          ? (i + j) % 2
            ? b
            : a
          : i % 3 == 1 && j % 3 == 1
            ? a
            : (i + j) % 5 == 0
              ? c
              : b;
  tiles(g, nx, nz_, (u, v) => [(u - 0.5) * w, y + 0.004, (0.5 - v) * d], col, { merge: true, j: 0.04 });
  for (let q = 0; q < 4; q++) {
    const L = q % 2 ? d : w,
      D = q % 2 ? w : d,
      n = q % 2 ? nz_ : nx;
    g.push().ry((q * PI) / 2);
    tiles(
      g,
      n,
      2,
      (u, v) => [(u - 0.5) * L, y + 0.004 - (1 - v) * dr, D / 2 + (1 - v) * (0.012 + 0.018 * Math.sin(u * 19 + s + q))],
      (i, j) => dk(col(i, j + 1), 0.92),
      { j: 0.04 }
    );
    g.pop();
  }
}
const slipper = (g: GB, x: number, z: number, a: number, c: Cl, y = 0) => {
  g.push().t(x, y, z).ry(a);
  g.box(0.085, 0.02, 0.25, hx(dk(c, 0.5)));
  g.at(0, 0.018, 0.045, g => blob(g, 0.045, 0.05, 0.08, c, { seg: 5, n: 2, half: true }));
  g.pop();
};

// ——— podoby podle peněz: samet a politura z bohatého bytu, otlučený a slepený kus z chudého ———
const podleP = <T>(o: { txt?: string }, r: Rng, lux: T[], bid: T[], bezne: T[]): T => r.pick(o.txt === LUXUS ? lux : o.txt === BIDA ? bid : bezne);
/** Potah po pruzích: samet je z jednoho kusu, jen se střídá lesk. */
const POHOVKA_LUX = [
    ['#6a1f28', '#752530', '#7e2c36', '#5c1a22'],
    ['#1f4a3a', '#255544', '#2b5f4c', '#1a4032'],
    ['#24385e', '#2a416c', '#314a78', '#1e3052'],
    ['#6a4a1e', '#765424', '#82602c', '#5c4018']
  ],
  POHOVKA_BID = [
    ['#5f574a', '#6f6655', '#7c725e', '#4a4238'],
    ['#54564a', '#63655a', '#71725f', '#43453a']
  ],
  POVLAK_LUX = [
    ['#7a2230', '#d0a850'],
    ['#24406a', '#d8c69a'],
    ['#2a5a46', '#d0b060']
  ],
  POVLAK_BID = [
    ['#4a4c44', '#5e5a4c'],
    ['#54483c', '#6e6350']
  ],
  ZLATO = '#d0a648';
/** Mosazné cvočky v řadě od a do b. */
const cvocky = (g: GB, a: V3, b: V3, n: number, q = 0.013) => {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    g.at(lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t), g => blob(g, q, q, q, ZLATO, { seg: 5, n: 3 }));
  }
};
/** Sametová pohovka: oblé područky s cvočky, prošitá záda, třásně a točené nohy. */
function drahaPohovka(g: GB, c: string) {
  const t = dk(c, 1.12);
  for (const m of [-1, 1]) {
    pipe(
      g,
      [
        [m * 0.9, 0.58, -0.42],
        [m * 0.9, 0.58, 0.33]
      ],
      0.085,
      t,
      { seg: 9, cap: true }
    );
    g.at(m * 0.9, 0.3, 0.335, g => bb(g, 0.13, 0.26, 0.02, dk(c, 0.9), { b: 0.01 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.at(m * 0.9 + Math.cos(a) * 0.062, 0.58 + Math.sin(a) * 0.062, 0.338, g => blob(g, 0.011, 0.011, 0.011, ZLATO, { seg: 5, n: 3 }));
    }
  }
  // prošívané opěradlo
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6 - j; i++)
      g.at(-0.7 + (i + j * 0.5) * 0.28, 0.6 + j * 0.13, -0.235 - j * 0.035, g => blob(g, 0.017, 0.017, 0.014, ZLATO, { seg: 6, n: 3 }));
  // třásně dole a nohy
  for (let i = 0; i < 44; i++) {
    const x = -0.9 + (i / 43) * 1.8;
    ln(g, [x, 0.13, 0.355], [x, 0.045, 0.36], 0.026, [0, 0, 1], i % 2 ? ZLATO : '#a07c30');
  }
  pipe(
    g,
    [
      [-0.9, 0.9, -0.42],
      [0.9, 0.9, -0.42]
    ],
    0.022,
    ZLATO,
    { seg: 5, cap: true }
  );
  g.push().t(0.58, 0.455, 0.03).ry(-0.25).rz(-0.1).rx(1.12).t(0, 0, -0.2);
  pad(g, 0.4, 0.1, 0.4, 6, i => (i % 5 ? '#d0b060' : '#8a6a28'), { r: 0.05, puff: 0.035, top: 3, k1: 2 });
  g.pop();
}
/** Záplata na látce: čtverec jiné barvy se stehy. */
function zaplata(g: GB, r: Rng, x: number, y: number, z: number, q: number) {
  const c = r.pick(['#4f6a74', '#8a5a3a', '#5d6b45', '#83494a']),
    a = r.f(-0.4, 0.4);
  g.push().t(x, y, z).ry(a);
  patch(
    g,
    3,
    3,
    (u, v) => [(u - 0.5) * q, 0.012, (0.5 - v) * q],
    (p, u, v) => dk(c, 0.85 + 0.3 * nz(u * 5, v * 5))
  );
  for (let i = 0; i < 5; i++)
    for (const m of [-1, 1]) {
      const t = (i / 4 - 0.5) * q * 0.9;
      ln(g, [t, 0.016, m * q * 0.44], [t, 0.016, m * q * 0.54], 0.01, [0, 1, 0], '#cfc6a8');
      ln(g, [m * q * 0.44, 0.016, t], [m * q * 0.54, 0.016, t], 0.01, [0, 1, 0], '#cfc6a8');
    }
  g.pop();
}
/** Prosezená pohovka: záplaty, vylezlá vycpávka, místo nohy cihly a přes roh přehozená deka. */
function bidnaPohovka(g: GB, r: Rng, s: number) {
  zaplata(g, r, -0.3 + r.f(-0.2, 0.2), 0.462, 0.1, 0.26);
  if (r.ch(0.6)) zaplata(g, r, 0.35, 0.462, 0.02, 0.2);
  g.at(0.62, 0.45, 0.27, g => blob(g, 0.11, 0.045, 0.07, '#b5a888', { seg: 8, n: 4, amp: 0.5, s }));
  for (const y of [0, 0.065]) g.at(0.84, y, 0.27, g => g.box(0.24, 0.06, 0.12, y ? '#7a4030' : '#8a4a36'));
  const c = r.pick(['#5a5348', '#4b5548', '#5e4a40']);
  patch(
    g,
    6,
    8,
    (u, v) => [
      -0.86 + u * 0.55 + 0.02 * Math.sin(v * 9 + s),
      v < 0.5 ? lp(0.93, 0.5, v * 2) + 0.02 * Math.sin(u * 8 + s) : 0.485 + 0.012 * Math.sin(u * 9 + v * 7),
      v < 0.5 ? lp(-0.42, -0.2, v * 2) : lp(-0.2, 0.3, v * 2 - 1)
    ],
    (p, u, v) => dk(c, (Math.floor(v * 8) % 4 === 0 ? 1.35 : 0.9) * (0.85 + 0.3 * nz(p[0] * 9, p[2] * 9))),
    { both: true }
  );
}
/** Ušák: vysoké boky k hlavě a cvočky v opěradle. */
function usak(g: GB, c: string, s: number) {
  for (const m of [-1, 1]) {
    g.push()
      .t(m * 0.29, 0.58, -0.27)
      .rx(-0.2)
      .ry(m * -0.18);
    bb(g, 0.075, 0.44, 0.24, p => dk(c, 0.9 + 0.25 * nz(p[1] * 6 + s, p[2] * 6)), { b: 0.032 });
    cvocky(g, [m * 0.02, 0.05, 0.124], [m * 0.02, 0.4, 0.124], 6, 0.011);
    g.pop();
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - (j % 2); i++)
      g.at(-0.15 + (i + (j % 2) * 0.5) * 0.15, 0.56 + j * 0.12, -0.232 - j * 0.037, g => blob(g, 0.016, 0.016, 0.013, ZLATO, { seg: 6, n: 3 }));
}
/** Čelo a pelest z leštěného dřeva a saténový přehoz s třásněmi. */
function celoPostele(g: GB, c: string, s: number) {
  const W = wood('#4a170d', s, 2, 0.42);
  for (const [x, H] of [
    [-0.955, 1.14],
    [0.955, 0.66]
  ]) {
    g.at(x, 0.05, 0, g => bb(g, 0.055, H - 0.05, 0.9, W, { b: 0.014 }));
    patch(
      g,
      1,
      10,
      (u, v) => {
        const z = (v - 0.5) * 0.92;
        return [x + (u - 0.5) * 0.075, H + 0.1 * (1 - (z / 0.46) ** 2), z];
      },
      W,
      { both: true }
    );
    pipe(
      g,
      Array.from({ length: 11 }, (_, i) => [x, H + 0.1 * (1 - ((i / 5 - 1) * 1) ** 2), (i / 10 - 0.5) * 0.92] as V3),
      0.024,
      ZLATO,
      { seg: 5, cap: true }
    );
    const q = Math.sign(-x) * 0.031;
    g.at(x + q, H * 0.72, 0, g => blob(g, 0.012, 0.11, 0.16, dk('#8a3a1c', 1.1), { seg: 10, n: 5 }));
  }
  // přehoz visí přes bok až k zemi
  patch(
    g,
    18,
    5,
    (u, v) => [-0.36 + u * 1.2, 0.5 - v * 0.36, 0.425 + 0.018 * Math.sin(u * 40) * v],
    (p, u, v) => (v > 0.82 ? C(ZLATO) : dk(c, 0.8 + 0.35 * nz(u * 22, v * 3))),
    { both: true }
  );
  g.push().t(-0.56, 0.535, 0.02).rz(0.12);
  pad(g, 0.36, 0.12, 0.6, 6, i => (i % 5 ? '#ded5be' : ZLATO), { r: 0.055, puff: 0.04, s });
  g.pop();
}
/** Mosazný proužek po obvodu dvířek. */
function mosaz(g: GB, x0: number, x1: number, y0: number, y1: number, z: number) {
  for (const y of [y0 + 0.03, y1 - 0.05]) g.at((x0 + x1) / 2, y, z + 0.004, g => g.box(x1 - x0, 0.022, 0.014, ZLATO, { ao: 0 }));
  for (const x of [x0 + 0.012, x1 - 0.012]) g.at(x, y0, z + 0.004, g => g.box(0.02, y1 - y0, 0.014, ZLATO, { ao: 0 }));
}
/** Odřený nátěr a přitlučené prkno. */
function oprysk(g: GB, r: Rng, x0: number, x1: number, y0: number, y1: number, z: number) {
  for (let i = 0; i < 6; i++) {
    const x = r.f(x0, x1 - 0.1),
      y = r.f(y0, y1 - 0.2),
      w = r.f(0.04, 0.12),
      h = r.f(0.05, 0.2);
    q4(g, [x, y, z], [x + w, y + 0.02, z], [x + w * 0.8, y + h, z], [x + 0.01, y + h * 0.9, z], '#4a3f30', '#4a3f30', '#5c4e3a');
  }
  g.push()
    .t((x0 + x1) / 2, r.f(0.5, 1.1), z + 0.008)
    .rz(r.f(-0.25, 0.25));
  g.box(x1 - x0 + 0.06, 0.09, 0.018, '#8a7350');
  for (const x of [x0, x1]) g.at(x - (x0 + x1) / 2, 0.04, 0.012, g => g.box(0.014, 0.014, 0.008, '#3a3a3a'));
  g.pop();
}
/** Vyleštěný stůl na sloupku: krajková dečka, broušená váza, porcelán a svícen. */
function stulLux(g: GB, r: Rng, s: number, w: number, d: number) {
  const W = wood('#4a170d', s, 0, 0.46);
  g.at(0, 0.7, 0, g => bb(g, w, 0.05, d, W, { b: 0.02 }));
  g.at(0, 0.62, 0, g => bb(g, w - 0.2, 0.08, d - 0.2, dk('#4a170d', 1.1), { b: 0.01 }));
  for (const x of [-0.42, 0.42]) {
    g.at(x, 0.08, 0, g =>
      g.lathe(
        [
          [0.05, 0],
          [0.09, 0.08],
          [0.045, 0.16],
          [0.075, 0.32],
          [0.04, 0.46],
          [0.08, 0.55]
        ],
        '#5a1e10',
        { seg: 10 },
        false
      )
    );
    g.at(x, 0, 0, g => bb(g, 0.1, 0.085, d - 0.12, W, { b: 0.025 }));
    for (const z of [-1, 1]) g.at(x, 0.02, (z * (d - 0.14)) / 2, g => blob(g, 0.055, 0.03, 0.04, ZLATO, { seg: 6, n: 4 }));
  }
  const y = 0.754;
  patch(
    g,
    16,
    8,
    (u, v) => {
      const a = u * TAU,
        R = v * (1 + 0.05 * Math.cos(a * 12));
      return [Math.cos(a) * R * 0.52, y, -Math.sin(a) * R * 0.29];
    },
    (p, u, v) => dk('#ded8c8', (Math.round(u * 32) + Math.round(v * 16)) % 3 ? 1 : 0.76),
    { wrap: true }
  );
  lat(
    g,
    0,
    y + 0.004,
    0,
    VASE.map(([q, h]) => [q * 1.7, h * 1.7] as V2),
    CRYS,
    9
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + s;
    g.at(Math.cos(a) * 0.075, y + 0.34 + (i % 3) * 0.035, Math.sin(a) * 0.075, g =>
      blob(g, 0.036, 0.036, 0.036, r.pick(['#a8303c', '#c8505a', '#d8c8a0']), { seg: 6, n: 4 })
    );
    ln(g, [0, y + 0.22, 0], [Math.cos(a) * 0.07, y + 0.34 + (i % 3) * 0.035, Math.sin(a) * 0.07], 0.01, [0, 0, 1], '#3f6a3a');
  }
  plate(g, -0.52, y, 0.16, 0.115, '#e4e0d4', ZLATO);
  plate(g, 0.52, y, -0.16, 0.115, '#e4e0d4', ZLATO);
  for (const [x, z] of [
    [-0.34, -0.2],
    [0.34, 0.2]
  ])
    lat(g, x, y, z, GOB, CRYS, 8);
}
/** Stůl z dveří na kozách: noviny místo ubrusu, plechový hrnek a konzerva. */
function stulBid(g: GB, r: Rng, s: number, w: number, d: number) {
  const W = wood('#80705a', s, 0, 0.05);
  for (const x of [-0.5, 0.5]) {
    for (const [z0, z1] of [
      [-0.32, -0.06],
      [0.32, 0.06]
    ])
      pipe(
        g,
        [
          [x, 0, z0],
          [x, 0.7, z1]
        ],
        0.026,
        '#6e5c44',
        { seg: 4 }
      );
    g.at(x, 0.3, 0, g => g.box(0.03, 0.045, 0.46, '#5f4e3a'));
  }
  g.push().rz(0.012);
  g.at(0, 0.7, 0, g => bb(g, w, 0.045, d, W, { b: 0.006 }));
  // byly to dveře: výplň a díra po klice
  for (const x of [-0.36, 0.36]) g.at(x, 0.742, 0, g => g.box(0.58, 0.006, d - 0.24, '#6f604a'));
  const y = 0.75;
  for (const [x, z, a] of [
    [-0.25, 0.06, 0.12],
    [0.28, -0.08, -0.2]
  ]) {
    g.push()
      .t(x, y + 0.004, z)
      .ry(a);
    patch(
      g,
      6,
      6,
      (u, v) => [(u - 0.5) * 0.52, 0.004 * Math.sin(u * 9), (0.5 - v) * 0.38],
      (p, u, v) => dk('#b8b19a', Math.floor(v * 24) % 2 && Math.abs(u - 0.5) > 0.04 ? 0.72 : 1)
    );
    g.pop();
  }
  lat(
    g,
    0.05,
    y,
    0.18,
    [
      [0.045, 0],
      [0.045, 0.09],
      [0.038, 0.088]
    ],
    '#8d9494',
    8
  );
  lat(
    g,
    -0.38,
    y,
    -0.2,
    [
      [0.05, 0],
      [0.05, 0.07],
      [0.04, 0.066]
    ],
    '#7a6a4a',
    8
  );
  loaf(g, 0.42, y, 0.12, r.f(0, 2));
  g.pop();
}
/** Koberec: drahý má syté barvy a zlatý lem, chudý je vyšlapaný do šeda. */
const koberec =
  (R: (i: number, k: number) => Cl, o: { txt?: string }, nx: number, ny: number) =>
  (i: number, k: number): Cl => {
    const c = R(i, k);
    if (o.txt === LUXUS) return i === 1 || k === 1 || i === nx - 2 || k === ny - 2 ? ZLATO : dk(c, 1.22);
    if (o.txt === BIDA) return mx(c, '#6b6455', 0.45 + 0.4 * sst(9, 2, Math.hypot(i - nx / 2, (k - ny / 2) * 1.3)));
    return c;
  };
export const FURN: Record<string, Draw> = {
  pohovka(g, r, o) {
    const s = r.f(0, 40),
      P = podleP(o, r, POHOVKA_LUX, POHOVKA_BID, [
        ['#6b3f22', '#b5803c', '#c4ae80', '#8a4a26'],
        ['#4f5a35', '#8c8a52', '#bdb286', '#3d4429'],
        ['#5f2c26', '#a05238', '#bf9f6a', '#3a2220'],
        ['#3c5058', '#7d8f8c', '#b9af90', '#2c3a40']
      ]),
      pat = [0, 1, 0, 2, 0, 3, 0, 1, 0],
      wd = wood('#6b4426', s, 0),
      st = (i: number) => dk(mx(P[pat[i % 9]], '#4a4030', 0.3 * nz(i * 0.4 + s, 1)), 0.95);
    g.at(0, 0.09, -0.04, g => bb(g, 1.82, 0.17, 0.76, wd, { b: 0.012 }));
    for (const x of [-0.82, 0.82]) for (const z of [-0.34, 0.26]) g.at(x, 0, z, g => g.box(0.045, 0.09, 0.045, '#2c1d14'));
    g.at(0, 0.26, 0.05, g => pad(g, 1.76, 0.19, 0.64, 18, i => st(i), { r: 0.06, puff: 0.02, s, top: 1, k1: 3 }));
    g.push()
      .t(0, 0.4, -0.24)
      .rx(PI / 2 - 0.24);
    g.t(0, 0, -0.22);
    pad(g, 1.76, 0.15, 0.5, 18, i => st(i), { r: 0.06, puff: 0.02, s: s + 4, top: 1, k0: 2, bot: dk(P[0], 0.8) });
    g.pop();
    for (const x of [-0.92, 0.92]) {
      g.at(x, 0.06, -0.05, g => bb(g, 0.06, 0.5, 0.76, wood('#6b4426', s + x, 2), { b: 0.012 }));
      g.at(x, 0.56, -0.05, g => bb(g, 0.1, 0.035, 0.8, wood('#7d5230', s, 2), { b: 0.012 }));
    }
    q4(g, [0.9, 0.1, -0.44], [-0.9, 0.1, -0.44], [-0.9, 0.78, -0.46], [0.9, 0.78, -0.46], '#4a3424', '#4a3424', '#5f452f');
    g.push().t(-0.6, 0.455, 0.03).ry(0.22).rz(0.1).rx(1.12).t(0, 0, -0.2);
    const q = podleP(o, r, ['#c9a24a', '#d8c08a'], ['#6e675a', '#7b6a55'], ['#9a4a36', '#7f8a4e', '#5b7a88']);
    pad(g, 0.4, 0.1, 0.4, 6, (i, k) => ((i + k) % 2 ? q : '#c4b48c'), { r: 0.05, puff: 0.035, top: 3, k1: 2 });
    g.pop();
    if (o.txt === LUXUS) drahaPohovka(g, P[0]);
    if (o.txt === BIDA) bidnaPohovka(g, r, s);
    if (o.broken) {
      g.at(0.35, 0.44, 0.1, g => {
        blob(g, 0.22, 0.05, 0.16, '#a89a78', { seg: 9, n: 4, amp: 0.5, s });
        for (let i = 0; i < 2; i++)
          pipe(
            g,
            Array.from({ length: 11 }, (_, k) => [-0.06 + i * 0.13 + Math.cos(k * 1.4) * 0.035, 0.02 + k * 0.013, Math.sin(k * 1.4) * 0.035] as V3),
            0.005,
            '#6b5a48',
            { seg: 3 }
          );
      });
    } else {
      const T: V2[] = [
          [0.52, -0.097],
          [0.63, -0.125],
          [0.74, -0.152],
          [0.85, -0.18],
          [0.905, -0.2],
          [0.908, -0.3],
          [0.88, -0.375],
          [0.7, -0.42]
        ],
        cc = r.pick([
          ['#b5a57c', '#94402f', '#5d6b45'],
          ['#b9ad90', '#4f6a7a', '#8a5a34'],
          ['#c0b08a', '#7a3a44', '#a87a3a']
        ]);
      tiles(
        g,
        8,
        7,
        (u, v) => {
          const t = T[Math.round(v * 7)];
          return [0.2 + u * 0.56 + 0.018 * Math.sin(v * 7), t[0] + (v ? 0 : 0.012 * Math.sin(u * 17)), t[1]];
        },
        (i, k) => ((i + k) % 3 == 0 ? cc[0] : (i * k) % 2 ? cc[1] : cc[2]),
        { j: 0.08 }
      );
      for (let i = 0; i < 12; i++)
        ln(g, [0.225 + i * 0.046, 0.525, -0.094], [0.225 + i * 0.046 + r.f(-0.01, 0.01), 0.475, -0.082], 0.022, [0, 0, 1], cc[0]);
    }
  },
  postel(g, r, o) {
    const s = r.f(0, 40),
      fr = worn(
        podleP(o, r, ['#b8923e', '#c29a48'], ['#6d6a5e', '#75705f'], ['#a9a896', '#6d8a8c', '#7d8a66']),
        o.txt === LUXUS ? 0.04 : o.txt === BIDA ? 0.5 : 0.26,
        { s, low: 0.3 }
      ),
      bl = podleP(o, r, POVLAK_LUX, POVLAK_BID, [
        ['#5b6055', '#8f3a32'],
        ['#4a5a48', '#b09a5c'],
        ['#6b4a3a', '#c0a878'],
        ['#465a68', '#b9ad90']
      ]),
      t = (a: V3, b: V3, q = 0.014) => pipe(g, [a, b], q, fr, { seg: 5 });
    for (const [x, H] of [
      [-0.93, 0.98],
      [0.93, 0.74]
    ]) {
      pipe(
        g,
        crv(
          [
            [x, 0, 0.39],
            [x, H * 0.55, 0.39],
            [x, H - 0.1, 0.38],
            [x, H, 0.28],
            [x, H, -0.28],
            [x, H - 0.1, -0.38],
            [x, H * 0.55, -0.39],
            [x, 0, -0.39]
          ],
          11
        ),
        0.02,
        fr,
        { seg: 5 }
      );
      for (let i = 0; i < 5; i++)
        pipe(
          g,
          [
            [x, 0.36, -0.26 + i * 0.13],
            [x, H, -0.26 + i * 0.13]
          ],
          0.0095,
          fr,
          { seg: 3 }
        );
      t([x, 0.36, -0.39], [x, 0.36, 0.39]);
      for (const z of [-0.28, 0.28]) g.at(x, H + 0.03, z, g => blob(g, 0.03, 0.03, 0.03, BRASS, { seg: 6, n: 3 }));
    }
    for (const z of [-0.38, 0.38]) g.at(0, 0.33, z, g => g.box(1.86, 0.045, 0.03, hx(fr([0, 0.4, z]))));
    if (o.txt === LUXUS) celoPostele(g, bl[0], s);
    if (o.broken) {
      for (let i = 0; i < 8; i++) ln(g, [-0.92, 0.37, -0.32 + i * 0.09], [0.92, 0.35, -0.32 + i * 0.09], 0.012, [0, 1, 0], '#8a7d68');
      for (let i = 0; i < 11; i++) ln(g, [-0.8 + i * 0.155, 0.365, -0.37], [-0.8 + i * 0.155, 0.365, 0.37], 0.012, [0, 1, 0], '#75695a');
      g.push().t(0.2, 0.4, 0.02).rz(0.06).ry(0.1);
      pad(g, 1.2, 0.12, 0.7, 12, i => (i % 3 ? '#a59a80' : '#5b6c7c'), { s });
      g.pop();
    } else {
      g.at(0, 0.37, 0, g => {
        bb(g, 1.78, 0.125, 0.75, '#b5ab90', { b: 0.035, edge: '#a89e84' });
        const q = (i: number): Cl => (i % 3 ? (null as any) : '#64788a');
        tiles(g, 22, 1, (u, v) => [-0.86 + u * 1.72, 0.008 + v * 0.08, 0.378], q);
        g.push()
          .t(0.892, 0.008, 0)
          .ry(PI / 2);
        tiles(g, 9, 1, (u, v) => [(u - 0.5) * 0.66, v * 0.08, 0.0], q);
        g.pop();
        tiles(g, 5, 1, (u, v) => [-0.86 + u * 0.42, 0.1265, (0.5 - v) * 0.66], q);
        tiles(
          g,
          2,
          1,
          (u, v) => [0.71 + u * 0.14, 0.1265, (0.5 - v) * 0.66],
          i => (i ? '#64788a' : (null as any))
        );
      });
      g.push().t(0.24, 0.43, 0.01).rz(-0.01);
      pad(g, 1.24, 0.115, 0.83, 12, i => (i == 9 || i == 10 ? bl[1] : dk(bl[0], 0.9 + 0.15 * nz(i * 0.6, s))), {
        r: 0.055,
        puff: 0.035,
        s: s + 3,
        top: 2,
        k1: 1
      });
      g.pop();
      tiles(
        g,
        12,
        1,
        (u, v) => [-0.38 + u * 1.24, 0.29 + v * 0.19 + 0.03 * Math.sin(u * 7 + s) * (1 - v), 0.426 + 0.02 * Math.sin(u * 15 + s) * (1 - v)],
        i => (i == 9 || i == 10 ? dk(bl[1], 0.8) : dk(bl[0], 0.8))
      );
    }
    g.push().t(-0.66, 0.5, -0.02).rz(0.12).ry(0.06);
    pad(g, 0.44, 0.15, 0.62, 4, () => '#bdb7a3', { r: 0.07, puff: 0.035, top: 2, s });
    g.pop();
    if (!o.broken) {
      g.push().t(-0.7, 0.66, 0.0).rz(0.3).ry(0.5);
      pad(g, 0.34, 0.12, 0.36, 4, () => '#c8c2ae', { r: 0.055, puff: 0.03, top: 2, s: s + 7 });
      g.pop();
    }
    const sl = r.pick(['#7a4a34', '#5a5f48', '#6b3a3a']);
    slipper(g, 0.1, 0.42, 0.1, sl);
    slipper(g, 0.24, 0.4, -0.25, sl);
  },
  stenka(g, r, o) {
    const s = r.f(0, 40),
      L = podleP(o, r, ['#4a160c', '#3a120c', '#54200e'], ['#7c7766', '#6d7470', '#7a6a52'], ['#5c3018', '#6b3a1c', '#4f2a1c']),
      W = wood(L, s, 1, 0.34),
      X = wood(L, s + 3, 0, 0.3),
      zF = -0.05,
      D = 0.42,
      zc = -0.27,
      line = o.txt === LUXUS ? '#d8b04e' : '#a87a44',
      V = (x: number, h = 2.1) => {
        const e = Math.abs(x) > 1 ? 4 : 1,
          f = Math.sign(x) || 1,
          a = x + f * 0.016;
        g.at(x, 0.02, zc, g => g.box(0.032, h, D, hx(dk(L, 1.15))));
        if (e > 1)
          f > 0
            ? pn(g, [a + 0.001, 0.02, zF - 0.01], [a + 0.001, 0.02, zc - D / 2], [a + 0.001, 2.12, zc - D / 2], [a + 0.001, 2.12, zF - 0.01], 2, 3, W)
            : pn(
                g,
                [a - 0.001, 0.02, zc - D / 2],
                [a - 0.001, 0.02, zF - 0.01],
                [a - 0.001, 2.12, zF - 0.01],
                [a - 0.001, 2.12, zc - D / 2],
                2,
                3,
                W
              );
      },
      S = (x0: number, x1: number, y: number, h = 0.026) =>
        y > 2 || y < 0.1
          ? void g.at((x0 + x1) / 2, y, zc, g => g.box(x1 - x0, h, D - 0.01, hx(dk(L, 1.2)), { top: hx(dk(L, 1.5)) }))
          : kb(g, (x0 + x1) / 2, y, zc - D / 2, x1 - x0, h, D - 0.005, dk(L, 1.25));
    q4(g, [-1.45, 0.04, -0.46], [1.45, 0.04, -0.46], [1.45, 2.12, -0.46], [-1.45, 2.12, -0.46], '#22130c', '#22130c', '#3a2214');
    q4(g, [1.45, 0.04, -0.475], [-1.45, 0.04, -0.475], [-1.45, 2.12, -0.475], [1.45, 2.12, -0.475], '#4a3424');
    for (const x of [-1.45, -0.5, 0.5, 1.45]) V(x);
    S(-1.45, 1.45, 0.02, 0.07);
    S(-1.45, 1.45, 1.74);
    S(-1.45, 1.45, 2.11, 0.03);
    S(-0.5, 1.45, 0.62);
    S(-0.5, 0.5, 1.24);
    S(0.5, 1.45, 1.0);
    S(0.5, 1.45, 1.37);
    for (let i = 0; i < 6; i++) {
      const x = -1.43 + i * 0.478;
      if (o.broken && i == 3) continue;
      door(g, x, x + 0.47, 1.77, 2.1, zF, X, { knob: i % 2 ? -1 : 1, ky: 1.82, line, nx: 2, ny: 1 });
    }
    for (const i of [0, 1]) door(g, -1.43 + i * 0.458, -0.975 + i * 0.458, 0.1, 1.73, zF, W, { knob: i ? -1 : 1, ky: 0.95, line, ny: 3 });
    for (const i of [0, 1]) door(g, -0.48 + i * 0.48, i * 0.48, 0.1, 0.6, zF, W, { knob: i ? -1 : 1, line, ny: 1 });
    for (let i = 0; i < 3; i++) door(g, 0.52, 1.43, 0.1 + i * 0.17, 0.265 + i * 0.17, zF, X, { knob: 0, nx: 2, ny: 1 });
    // vitrína: křišťál, porcelán, knihy; nika: hodiny, rádio, váza
    const zi = -0.24;
    for (const [x, p] of [
      [-0.34, VASE],
      [-0.16, GOB],
      [0.08, BOWL],
      [0.32, VASE]
    ] as [number, V2[]][])
      lat(
        g,
        x,
        1.266,
        zi + ((x * 7) % 0.1),
        p.map(([a, b]) => [a * 1.25, b * 1.5]),
        r.ch(0.18) ? '#a8584a' : CRYS,
        5
      );
    books(g, r, 0.54, r.f(1.1, 1.42), 1.026, zi + 0.06, 0.32);
    books(g, r, 0.54, 1.0, 0.646, zi + 0.06, 0.3);
    books(g, r, 0.54, 1.42, 1.396, zi + 0.06, 0.32);
    lat(
      g,
      1.12,
      0.646,
      zi,
      [
        [0.05, 0],
        [0.075, 0.05],
        [0.07, 0.11],
        [0.02, 0.14],
        [0, 0.17]
      ],
      '#c9c4b2',
      5
    );
    for (const x of [1.24, 1.35])
      lat(
        g,
        x,
        0.646,
        zi + 0.04,
        [
          [0.03, 0],
          [0.038, 0.05],
          [0.0, 0.045]
        ],
        '#c9c4b2',
        5
      );
    g.at(-0.2, 0.646, zi, g => {
      g.box(0.4, 0.26, 0.16, '#7a4a28', { top: '#96603a' });
      g.at(-0.07, 0.05, 0.083, g => q4(g, [-0.1, 0, 0], [0.1, 0, 0], [0.1, 0.16, 0], [-0.1, 0.16, 0], '#a08a5a', '#a08a5a', '#c0a870'));
      for (const y of [0.08, 0.17]) (g.push().t(0.12, y, 0.083), disc(g, 0.026, '#c9b98c', { seg: 6 }), g.pop());
    });
    g.at(0.2, 0.646, zi, g => {
      g.box(0.2, 0.16, 0.07, '#4a2c18');
      g.at(0, 0.085, 0.037, g => {
        disc(g, 0.062, '#cfc6a8', { seg: 8 });
        ln(g, [0, 0, 0.003], [0, 0.045, 0.003], 0.008, [0, 0, 1], '#1f1a15');
        ln(g, [0, 0, 0.003], [0.03, -0.01, 0.003], 0.008, [0, 0, 1], '#1f1a15');
      });
    });
    lat(
      g,
      0.39,
      0.646,
      zi + 0.02,
      [
        [0.035, 0],
        [0.05, 0.08],
        [0.02, 0.2],
        [0.035, 0.26],
        [0.0, 0.25]
      ],
      '#4a6a7a'
    );
    for (let i = 0; i < 2; i++)
      (pipe(
        g,
        [
          [0.39, 0.88, zi + 0.02],
          [0.39 + r.f(-0.09, 0.09), 1.08 + r.f(-0.04, 0.08), zi + r.f(-0.04, 0.09)]
        ],
        0.004,
        '#8f8058',
        { seg: 3 }
      ),
        g.at(0.39 + r.f(-0.09, 0.09), 1.1, zi + r.f(-0.04, 0.09), g =>
          blob(g, 0.026, 0.02, 0.026, r.pick(['#8f5a34', '#a88a4a', '#7a3a34']), { seg: 4, n: 2 })
        ));
    for (const [x0, x1, y0, y1] of [
      [-0.48, 0.48, 1.27, 1.73],
      [0.52, 1.43, 0.65, 1.73]
    ])
      if (!o.broken) {
        const m = (x0 + x1) / 2;
        for (const x of [x0 + 0.01, m, x1 - 0.01]) ln(g, [x, y0, zF - 0.012], [x, y1, zF - 0.012], 0.013, [0, 0, 1], '#a89c84');
      } else
        for (let i = 0; i < 3; i++) {
          const x = lp(x0, x1, 0.15 + i * 0.3);
          t3(g, [x, y0, zF - 0.02], [x + 0.16, y0, zF - 0.02], [x + 0.03, y0 + 0.17, zF - 0.02], '#9fb2b4');
        }
    if (!o.broken)
      for (const [x, y, h] of [
        [-0.3, 1.3, 0.36],
        [0.16, 1.3, 0.3],
        [0.74, 0.72, 0.8],
        [1.2, 0.72, 0.7]
      ]) {
        ln(g, [x, y, zF - 0.012], [x + h * 0.3, y + h, zF - 0.012], 0.012, [0, 0, 1], '#8fa3a6');
        ln(g, [x + 0.035, y, zF - 0.012], [x + 0.035 + h * 0.24, y + h * 0.8, zF - 0.012], 0.006, [0, 0, 1], '#8fa3a6');
      }
  },
  skrin(g, r, o) {
    const s = r.f(0, 40),
      c = podleP(o, r, ['#4a170d', '#3a130c', '#5a2410'], ['#7d7664', '#6b746c', '#80694c'], ['#7a4c28', '#8a5a30', '#5f3a22', '#94733f']),
      W = wood(c, s, 1, 0.3),
      w = 0.94,
      d = 0.56,
      z = -0.48 + d / 2,
      zF = z + d / 2 + 0.003;
    g.at(0, 0.1, z, g => bb(g, w, 1.7, d, W, { b: 0.012 }));
    g.at(0, 1.78, z + 0.01, g => bb(g, w + 0.05, 0.045, d + 0.05, wood(c, s + 2, 0), { b: 0.015 }));
    g.at(0, 0.04, z, g => bb(g, w - 0.04, 0.07, d - 0.06, dk(c, 0.5), { b: 0.005 }));
    for (const x of [-0.42, 0.42]) g.at(x, 0, zF - 0.06, g => g.box(0.05, 0.05, 0.05, hx(dk(c, 0.6))));
    if (o.txt === LUXUS) mosaz(g, -0.47, 0.47, 0.1, 1.8, zF);
    if (o.txt === BIDA) oprysk(g, r, -0.44, 0.0, 0.16, 1.7, zF + 0.012);
    if (o.broken) {
      q4(g, [-0.44, 0.14, zF], [0.0, 0.14, zF], [0, 1.74, zF], [-0.44, 1.74, zF], DARK, DARK, '#2a1c12');
      for (let i = 0; i < 4; i++)
        g.at(-0.36 + i * 0.09, 0.62, zF - 0.0, g => {
          const k = r.pick(['#5a5f48', '#6b3a34', '#3f4a58', '#8f7a50']);
          q4(g, [-0.04, r.f(-0.1, 0.1), 0.006], [0.045, r.f(-0.1, 0.1), 0.006], [0.03, 0.98, 0.006], [-0.03, 0.98, 0.006], dk(k, 0.7), dk(k, 0.7), k);
        });
      g.push().t(-0.45, 0.14, zF).ry(-1.9).t(0.22, 0, 0);
      bb(g, 0.43, 1.6, 0.025, W, { b: 0.006 });
      g.pop();
    } else door(g, -0.45, -0.004, 0.14, 1.74, zF, W, { knob: 1, ky: 0.95, line: dk(c, 1.5), nx: 3, ny: 7 });
    door(g, 0.004, 0.45, 0.14, 1.74, zF, W, { knob: -1, ky: 0.95, nx: 3, ny: 7 });
    g.at(0.227, 0.3, zF + 0.006, g => {
      bb(g, 0.35, 1.3, 0.012, dk(c, 0.7), { b: 0.004 });
      patch(
        g,
        3,
        6,
        (u, v) => [(u - 0.5) * 0.3, 0.025 + v * 1.25, 0.008],
        (p, u, v) =>
          mx(mx('#4a5a5e', '#a9b8b8', sst(0.2, 0.9, v * 0.8 + u * 0.4 - 0.1)), '#6d6a58', sst(0.6, 0.85, nz2(p[0] * 9 + s, p[1] * 3)) * 0.7),
        { flat: true }
      );
      if (r.ch(0.5))
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + s;
          ln(g, [0.03, 0.8, 0.011], [0.03 + Math.cos(a) * 0.12, 0.8 + Math.sin(a) * 0.3, 0.011], 0.005, [0, 0, 1], '#cfd8d6');
        }
    });
    const k = r.pick(['#6d4526', '#4f5a48', '#7a3a2c']);
    g.push()
      .t(-0.12, 1.826, z - 0.02)
      .ry(r.f(-0.12, 0.12));
    bb(g, 0.58, 0.17, 0.38, worn(k, 0.1, { s }), { b: 0.02 });
    for (const x of [-0.17, 0.17]) g.at(x, 0, 0.19, g => g.box(0.035, 0.172, 0.012, '#3a2618'));
    g.pop();
    if (r.ch(0.5)) g.at(0.3, 1.826, z, g => g.cyl(0.13, 0.13, 0.13, '#8f7f58', { seg: 9, top: '#a5946a' }));
  },
  stul(g, r, o) {
    const s = r.f(0, 40),
      w = 1.56,
      d = 0.8;
    if (o.txt === LUXUS) return stulLux(g, r, s, w, d);
    if (o.txt === BIDA) return stulBid(g, r, s, w, d);
    legs(g, w - 0.22, d - 0.2, 0.73, wood('#6b4426', s), 0.02, 0.032);
    g.at(0, 0.64, 0, g => bb(g, w - 0.16, 0.09, d - 0.14, wood('#6b4426', s, 0), { b: 0.008 }));
    g.at(0, 0.72, 0, g => bb(g, w - 0.01, 0.03, d - 0.01, '#6b4426', { b: 0.006 }));
    cloth(g, r, w, d, 0.75, 0.17, 13, 7);
    const y = 0.756;
    plate(g, -0.42, y, 0.14, 0.115);
    plate(g, 0.38, y, -0.14, 0.115, '#cfcab8', '#94402f');
    loaf(g, 0.02, y, 0.02, 0.5);
    lat(
      g,
      -0.05,
      y,
      -0.24,
      [
        [0.036, 0],
        [0.04, 0.15],
        [0.016, 0.2],
        [0.016, 0.27],
        [0, 0.272]
      ],
      '#3f5a3c',
      8
    );
    lat(
      g,
      -0.2,
      y,
      0.24,
      [
        [0.03, 0],
        [0.034, 0.05],
        [0.034, 0.1],
        [0.004, 0.09]
      ],
      '#a9b9ae',
      8
    );
    g.at(-0.2, y, 0.24, g => {
      g.lathe(
        [
          [0.036, 0],
          [0.038, 0.055]
        ],
        hx(BRASS),
        { seg: 8, open: true }
      );
      pipe(
        g,
        [
          [0.036, 0.045, 0],
          [0.065, 0.04, 0],
          [0.06, 0.015, 0],
          [0.036, 0.012, 0]
        ],
        0.005,
        BRASS,
        { seg: 3 }
      );
    });
    lat(
      g,
      0.2,
      y,
      0.2,
      [
        [0.028, 0],
        [0.03, 0.04],
        [0.018, 0.055],
        [0, 0.06]
      ],
      '#c9c4b2',
      6
    );
    for (const [x, z] of [
      [-0.27, 0.14],
      [0.23, -0.14]
    ])
      ln(g, [x, y + 0.008, z - 0.07], [x, y + 0.008, z + 0.07], 0.014, [0, 1, 0], '#8f8f86');
    g.push()
      .t(0.52, y + 0.002, 0.17)
      .ry(0.3);
    q4(g, [-0.13, 0, 0.1], [0.13, 0, 0.1], [0.13, 0.003, -0.1], [-0.13, 0.003, -0.1], '#b3ab90');
    for (let i = 0; i < 4; i++) ln(g, [-0.1, 0.006, 0.06 - i * 0.03], [r.f(0.02, 0.1), 0.006, 0.06 - i * 0.03], 0.01, [0, 1, 0], '#5a5548');
    g.pop();
    if (o.broken)
      (g
        .push()
        .t(0.4, y + 0.04, 0.05)
        .rz(PI / 2 - 0.1),
        g.lathe(
          [
            [0.036, 0],
            [0.04, 0.15],
            [0.016, 0.2],
            [0.016, 0.27]
          ],
          '#4a3a24',
          { seg: 7 }
        ),
        g.pop());
  },
  zidle(g, r, o) {
    const s = r.f(0, 40);
    g.push().ry(r.f(-0.35, 0.35));
    if (o.broken)
      g.t(0.42, 0.22, 0)
        .rz(PI / 2 - 0.12)
        .t(0, 0, 0);
    if (r.seed % 3) {
      // ohýbaná židle z Bystřice
      const c = podleP(o, r, ['#3a170d', '#4a2010'], ['#8a7c62', '#767264'], ['#6b3f20', '#4a2a18', '#84542c']),
        W = wood(c, s, 0, 0.3);
      g.at(0, 0.44, 0, g => {
        g.lathe(
          [
            [0.185, 0],
            [0.205, 0.012],
            [0.205, 0.03],
            [0.18, 0.036]
          ],
          hx(c),
          { seg: 14, ao: 0.1 },
          false
        );
        g.push()
          .t(0, 0.034, 0)
          .rx(-PI / 2);
        disc(g, 0.182, dk(c, 1.35), { seg: 14, mid: dk(c, 1.7) });
        g.pop();
        if (o.txt === LUXUS) g.at(0, 0.035, 0, g => pad(g, 0.32, 0.05, 0.32, 5, () => (s < 20 ? '#7a2230' : '#2c4a3a'), { r: 0.03, puff: 0.02, s }));
        if (o.broken) {
          g.push().rx(PI / 2);
          disc(g, 0.186, dk(c, 0.75), { seg: 14, mid: dk(c, 1.1) });
          g.pop();
        }
      });
      pipe(
        g,
        crv(
          [
            [-0.2, 0, -0.22],
            [-0.175, 0.25, -0.185],
            [-0.17, 0.46, -0.18],
            [-0.175, 0.7, -0.22],
            [-0.12, 0.87, -0.25],
            [0, 0.91, -0.26],
            [0.12, 0.87, -0.25],
            [0.175, 0.7, -0.22],
            [0.17, 0.46, -0.18],
            [0.175, 0.25, -0.185],
            [0.2, 0, -0.22]
          ],
          18
        ),
        0.015,
        W,
        { seg: 5 }
      );
      pipe(
        g,
        crv(
          [
            [-0.09, 0.46, -0.185],
            [-0.1, 0.66, -0.21],
            [-0.055, 0.78, -0.235],
            [0, 0.8, -0.24],
            [0.055, 0.78, -0.235],
            [0.1, 0.66, -0.21],
            [0.09, 0.46, -0.185]
          ],
          10
        ),
        0.011,
        W,
        { seg: 4 }
      );
      for (const x of [-1, 1])
        if (!(o.broken && x > 0))
          pipe(
            g,
            crv(
              [
                [x * 0.15, 0.44, 0.13],
                [x * 0.165, 0.2, 0.16],
                [x * 0.185, 0, 0.2]
              ],
              3
            ),
            [0.017, 0.015, 0.013, 0.011],
            W,
            { seg: 5 }
          );
      pipe(
        g,
        Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.165, 0.24, Math.sin((i / 12) * TAU) * 0.165 - 0.01] as V3),
        0.009,
        W,
        { seg: 4 }
      );
    } else {
      // trubková s koženkou
      const c = r.pick(['#8a3a30', '#4f6a72', '#7d7a48']),
        t = (p: V3[]) => pipe(g, p, 0.011, worn(CHROME, 0.2, { s, low: 0.2 }), { seg: 5 });
      for (const x of [-0.18, 0.18]) {
        t(
          crv(
            [
              [x, 0, 0.2],
              [x, 0.4, 0.18],
              [x, 0.43, 0.14],
              [x, 0.43, -0.16]
            ],
            6
          )
        );
        t(
          crv(
            [
              [x, 0, -0.22],
              [x, 0.42, -0.17],
              [x * 0.95, 0.86, -0.26]
            ],
            5
          )
        );
      }
      g.at(0, 0.43, 0, g => pad(g, 0.4, 0.055, 0.4, 4, () => c, { r: 0.025, puff: 0.015, s }));
      g.push()
        .t(0, 0.78, -0.235)
        .rx(PI / 2 - 0.2);
      pad(g, 0.38, 0.04, 0.22, 4, () => c, { r: 0.018, puff: 0.01, s });
      g.pop();
    }
    g.pop();
  },
  kreslo(g, r, o) {
    const s = r.f(0, 40),
      c = podleP(
        o,
        r,
        ['#5a2418', '#2f2420', '#23402f', '#4a1c2a'],
        ['#6f6858', '#73604a', '#5c6058'],
        ['#8c7434', '#5f6a38', '#94502c', '#3f5f66', '#7a3530']
      ),
      W = wood('#7d4f2a', s, 2, 0.3),
      tx = (i: number, k: number) => dk(mx(c, '#4a4030', 0.35 * nz(i * 0.9 + s, k * 0.8)), 0.86 + 0.22 * nz(i * 2.1, k * 2.3 + s));
    g.push().ry(r.f(-0.12, 0.12));
    g.push().t(0, 0.3, 0.04).rx(-0.12);
    pad(g, 0.56, 0.14, 0.58, 8, tx, { r: 0.05, puff: 0.03, s });
    g.pop();
    g.push()
      .t(0, 0.38, -0.27)
      .rx(PI / 2 - 0.3)
      .t(0, 0, -0.27);
    pad(g, 0.56, 0.12, 0.62, 8, tx, { r: 0.05, puff: 0.025, s: s + 5, top: 4, bot: dk(c, 0.7) });
    g.pop();
    if (o.txt === LUXUS) usak(g, c, s);
    if (o.txt === BIDA) zaplata(g, r, 0, 0.452, 0.08, 0.3);
    for (const x of [-0.33, 0.33]) {
      g.push().t(x, 0.56, -0.02).rx(0.06);
      bb(g, 0.055, 0.03, 0.58, W, { b: 0.012 });
      g.pop();
      pipe(
        g,
        [
          [x, 0.56, 0.22],
          [x * 1.05, 0.28, 0.27],
          [x * 1.09, 0, 0.33]
        ],
        [0.02, 0.022, 0.012],
        W,
        { seg: 5 }
      );
      pipe(
        g,
        [
          [x, 0.56, -0.26],
          [x * 1.03, 0.26, -0.3],
          [x * 1.08, 0, -0.38]
        ],
        [0.018, 0.022, 0.012],
        W,
        { seg: 5 }
      );
      g.push().t(x, 0.25, 0.0).rx(0.1);
      bb(g, 0.035, 0.06, 0.58, W, { b: 0.008 });
      g.pop();
    }
    g.at(0, 0.26, 0.2, g => bb(g, 0.64, 0.045, 0.03, W, { b: 0.008 }));
    g.at(0, 0.24, -0.24, g => bb(g, 0.64, 0.045, 0.03, W, { b: 0.008 }));
    if (o.broken)
      g.at(0.08, 0.45, 0.1, g => {
        blob(g, 0.14, 0.035, 0.12, '#a89a78', { seg: 8, n: 3, amp: 0.5, s });
        pipe(
          g,
          Array.from({ length: 12 }, (_, k) => [Math.cos(k * 1.4) * 0.035, 0.02 + k * 0.012, Math.sin(k * 1.4) * 0.035] as V3),
          0.005,
          '#6b5a48',
          { seg: 3 }
        );
      });
    else if (r.ch(0.5))
      tiles(
        g,
        5,
        5,
        (u, v) => {
          const l = v * 0.5;
          return [-0.16 + u * 0.32, l < 0.32 ? 0.7 + l * 0.92 : 0.995 - (l - 0.32) * 0.3, l < 0.32 ? -0.262 - l * 0.3 : -0.37 - (l - 0.32) * 0.8];
        },
        (i, k) => ((i + k) % 2 ? '#c4bca2' : '#aaa184')
      );
    g.pop();
  },
  televize(g, r, o) {
    const s = r.f(0, 40),
      c = podleP(o, r, ['#2a1410', '#3a170d'], ['#6f6654', '#6b5a44'], ['#6b3e1e', '#7d5128', '#54301a']),
      W = wood(c, s, 0, 0.32),
      Y = 0.46,
      w = 0.74,
      h = 0.52,
      d = 0.42,
      z = -0.2,
      zF = z + d / 2;
    legs(g, 0.5, 0.24, Y, wood('#3a2415', s), 0.07, 0.02);
    for (const x of [-1, 1]) for (const q of [-1, 1]) g.at(x * 0.315, 0, q * 0.185, g => g.cyl(0.013, 0.011, 0.05, hx(BRASS), { seg: 5 }));
    g.push().t(0, 0, z + 0.0);
    g.t(0, Y, 0);
    bb(g, w, h, d, W, { b: 0.022, edge: '#96683c' });
    g.at(0, 0.1, -d / 2 - 0.05, g => bb(g, 0.5, 0.32, 0.1, '#2a201a', { b: 0.03 }));
    g.pop();
    g.push().t(0, Y, zF + 0.004);
    q4(g, [-0.345, 0.03, 0], [0.345, 0.03, 0], [0.345, 0.49, 0], [-0.345, 0.49, 0], '#28211b', '#28211b', '#3a3028'); // obrazovka
    const cx = -0.085,
      cy = 0.262,
      a = 0.225,
      b = 0.185,
      n = o.on ? 15 : 8,
      m = o.on ? 11 : 6,
      F = (u: number, v: number): V3 => {
        const x = u * 2 - 1,
          y = v * 2 - 1,
          kx = Math.sqrt(1 - y * y * 0.22),
          ky = Math.sqrt(1 - x * x * 0.22);
        return [cx + x * a * kx, cy + y * b * ky, 0.012 + 0.035 * (1 - x * x) * (1 - y * y)];
      };
    g.at(cx, cy, 0.002, g => {
      const R = (k: number) =>
        Array.from({ length: 20 }, (_, i) => {
          const q = (i / 20) * TAU,
            X = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.42,
            Y = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.42;
          return [X * (a + k), Y * (b + k)] as V2;
        });
      const O = R(0.028),
        I = R(-0.012);
      for (let i = 0; i < 20; i++) {
        const j = (i + 1) % 20;
        q4(
          g,
          [O[i][0], O[i][1], 0.004],
          [O[j][0], O[j][1], 0.004],
          [I[j][0], I[j][1], 0.018],
          [I[i][0], I[i][1], 0.018],
          '#8a8472',
          '#8a8472',
          '#4a463c'
        );
      }
    });
    if (o.broken) {
      patch(
        g,
        8,
        6,
        (u, v) => {
          const p = F(u, v);
          return [p[0], p[1], 0.006];
        },
        '#0a0908',
        { flat: true }
      );
      for (let i = 0; i < 7; i++) {
        const q = (i / 7) * TAU,
          e = (k: number, l: number): V3 => [cx + Math.cos(k) * a * l, cy + Math.sin(k) * b * l, 0.016];
        t3(g, e(q, 1), e(q + 0.5, 1), e(q + 0.3, r.f(0.4, 0.7)), '#4a5654', '#4a5654', '#7d8b88');
      }
    } else if (o.on) {
      const band = r.int(2, m - 3);
      tiles(
        g,
        n,
        m,
        F,
        (i, k) => {
          const q = r() * (k == band ? 0.4 : 1) + (k == band + 1 ? 0.35 : 0);
          return mx('#16304e', '#a9c8e8', q * q * 1.15);
        },
        { e: 0.34, j: 0.1 }
      );
    } else
      patch(
        g,
        n,
        m,
        F,
        (p, u, v) => {
          const x = u,
            y = v,
            gl = x > 0.56 && x < 0.86 && y > 0.52 && y < 0.86 && Math.abs(x - 0.71) > 0.03 ? 0.55 : 0;
          return mx(mx('#1c2321', '#39453f', y * 0.8 + 0.3 * x), '#a3b3ae', gl);
        },
        {}
      );
    // ovládání, mřížka, značka
    for (const y of [0.42, 0.33])
      (g.push().t(0.245, y, 0.004),
        disc(g, 0.038, '#b0a68c', { seg: 9 }),
        g.t(0, 0, 0.004),
        g.push().rx(PI / 2),
        g.cyl(0.022, 0.026, 0.02, '#2a241e', { seg: 8 }),
        g.pop(),
        g.pop());
    for (let i = 0; i < 6; i++) ln(g, [0.19, 0.07 + i * 0.032, 0.004], [0.3, 0.07 + i * 0.032, 0.004], 0.014, [0, 0, 1], '#0f0c0a');
    g.push().t(-0.24, 0.042, 0.004);
    txt(g, 'РУБИН', 0.022, '#c0a868', { t: 0.005 });
    g.pop();
    g.pop();
    g.at(0, Y + h, z, g => {
      tiles(
        g,
        6,
        5,
        (u, v) => [(u - 0.5) * 0.4, 0.004, (0.5 - v) * 0.32],
        (i, k) => ((i + k) % 2 ? '#c9c2ac' : '#a89f86'),
        { j: 0.04 }
      );
      g.at(0.12, 0.006, 0.02, g => g.cyl(0.045, 0.055, 0.03, '#1f1c19', { seg: 7 }));
      for (const x of [-1, 1])
        pipe(
          g,
          [
            [0.12, 0.03, 0.02],
            [0.12 + x * 0.2, 0.38, -0.04]
          ],
          0.005,
          CHROME,
          { seg: 3 }
        );
      if (r.ch(0.6))
        (g.push().t(-0.13, 0.005, 0.02).ry(0.5),
          pipe(
            g,
            crv(
              [
                [-0.1, 0.03, 0],
                [-0.03, 0.05, 0],
                [0.05, 0.09, 0],
                [0.1, 0.16, 0]
              ],
              6
            ),
            [0.012, 0.03, 0.038, 0.035, 0.024, 0.014, 0.006],
            '#a8572c',
            { seg: 6 }
          ),
          t3(g, [-0.09, 0.03, 0], [-0.17, 0.1, 0], [-0.16, 0.0, 0], '#c9883e'),
          t3(g, [-0.09, 0.03, 0], [-0.16, 0.0, 0], [-0.17, 0.1, 0], '#c9883e'),
          g.pop());
      else lat(g, -0.13, 0.005, 0.02, VASE, '#8a4a3a');
    });
  },
  knihovna(g, r, o) {
    const s = r.f(0, 40),
      c = podleP(o, r, ['#46180d', '#3a130c'], ['#7f7866', '#80694c'], ['#6b3f22', '#7d532e', '#54331f']),
      W = wood(c, s, 1, 0.28),
      w = 0.92,
      d = 0.3,
      z = Z0 + d / 2,
      H = 1.86,
      n = 5;
    for (const x of [-w / 2 + 0.012, w / 2 - 0.012]) g.at(x, 0, z, g => g.box(0.026, H, d, hx(dk(c, 1.05))));
    pn(g, [w / 2 + 0.001, 0, z + d / 2], [w / 2 + 0.001, 0, Z0], [w / 2 + 0.001, H, Z0], [w / 2 + 0.001, H, z + d / 2], 2, 4, W);
    q4(g, [-w / 2, 0, Z0 + 0.01], [w / 2, 0, Z0 + 0.01], [w / 2, H, Z0 + 0.01], [-w / 2, H, Z0 + 0.01], '#1f140c', '#1f140c', '#35210f');
    q4(g, [w / 2, 0, Z0 - 0.002], [-w / 2, 0, Z0 - 0.002], [-w / 2, H, Z0 - 0.002], [w / 2, H, Z0 - 0.002], '#5a4028');
    for (let i = 0; i <= n; i++) {
      const y = i ? (i * (H - 0.1)) / n + 0.06 : 0;
      g.at(0, y, z, g => g.box(w - 0.03, i ? 0.024 : 0.08, d - 0.01, hx(dk(c, 1.1)), { top: hx(dk(c, i == n ? 1.5 : 0.8)) }));
      if (i < n) {
        const y0 = i ? y + 0.024 : 0.08,
          bh = (H - 0.1) / n - 0.05,
          a = r(),
          zf = z + d / 2 - 0.05;
        if (o.broken && i == 2) {
          for (let k = 0; k < 4; k++)
            (g
              .push()
              .t(-0.25 + k * 0.15, y0, zf - 0.1)
              .rz(r.f(-0.1, 0.1))
              .ry(r.f(-0.4, 0.4)),
              bb(g, 0.17, 0.035, 0.13, r.pick(['#7a3228', '#3f5a48', '#8a6a3a']), { b: 0.004 }),
              g.pop());
          continue;
        }
        if (a < 0.6) books(g, r, -w / 2 + 0.035, w / 2 - 0.035, y0, zf, bh);
        else {
          const m = r.f(-0.1, 0.15);
          books(g, r, -w / 2 + 0.035, m, y0, zf, bh);
          if (r.ch(0.5)) {
            lat(
              g,
              m + 0.13,
              y0,
              zf - 0.07,
              VASE.map(([a, b]) => [a * 1.4, b * 1.3]),
              r.pick([CRYS, '#8a4a3a', '#4a6a7a'])
            );
            lat(g, m + 0.27, y0, zf - 0.05, GOB, CRYS);
          } else
            g.at(m + 0.19, y0, zf - 0.06, g => {
              g.lathe(
                [
                  [0.05, 0],
                  [0.012, 0.015],
                  [0.012, 0.05]
                ],
                '#3a2a1c',
                { seg: 6 }
              );
              g.at(0, 0.125, 0, g =>
                blob(g, 0.078, 0.078, 0.078, p => (nz(p[0] * 16, p[1] * 16, p[2] * 16) > 0.5 ? C('#7d8a54') : C('#4a7a92')), { seg: 8, n: 5 })
              );
            });
        }
      }
    }
    g.at(-0.18, H, z, g => {
      for (let i = 0; i < 3; i++)
        g.at(r.f(-0.02, 0.02), i * 0.04, 0, g =>
          bb(g, 0.26 - i * 0.02, 0.038, 0.19, r.pick(['#7a3228', '#3f5a48', '#8a6a3a', '#34485a']), { b: 0.004 })
        );
    });
    if (r.ch(0.6))
      g.at(0.24, H, z, g => {
        g.box(0.11, 0.012, 0.09, '#2a1c14');
        g.push().t(0, 0.01, 0);
        g.box(0.16, 0.2, 0.012, '#6b4a2c');
        q4(g, [-0.06, 0.025, 0.008], [0.06, 0.025, 0.008], [0.06, 0.175, 0.008], [-0.06, 0.175, 0.008], '#9c9480', '#9c9480', '#b9b19a');
        g.at(0, 0.06, 0.009, g => blob(g, 0.025, 0.04, 0.004, '#4a443a', { seg: 6, n: 4 }));
        g.pop();
      });
  },
  piano(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#2b1812', '#1f1a18', '#4a2414']),
      W = wood(c, s, 1, 0.3),
      X = wood(c, s + 2, 0, 0.34),
      w = 1.42,
      zb = -0.47;
    g.at(0, 0.06, zb + 0.15, g => bb(g, w, 1.14, 0.3, W, { b: 0.012 }));
    g.at(0, 1.2, zb + 0.165, g => bb(g, w + 0.05, 0.035, 0.37, X, { b: 0.012 }));
    g.at(0, 0.6, zb + 0.42, g => bb(g, w, 0.07, 0.26, X, { b: 0.01 }));
    for (const x of [-1, 1]) {
      g.at(x * (w / 2 - 0.035), 0.0, zb + 0.5, g => g.box(0.06, 0.62, 0.06, hx(dk(c, 1.3))));
      g.at(x * (w / 2 - 0.03), 0.67, zb + 0.41, g => bb(g, 0.06, 0.11, 0.24, W, { b: 0.015 }));
      g.at(x * (w / 2 - 0.035), 0, zb + 0.3, g => g.box(0.07, 0.08, 0.52, hx(dk(c, 1.2))));
    }
    // klaviatura
    const kw = w - 0.14,
      n = 27,
      y = 0.673,
      z1 = zb + 0.53,
      z2 = zb + 0.38;
    q4(g, [-kw / 2, y, z1], [kw / 2, y, z1], [kw / 2, y, z2], [-kw / 2, y, z2], '#c4bda3');
    q4(g, [-kw / 2, y - 0.02, z1], [kw / 2, y - 0.02, z1], [kw / 2, y, z1], [-kw / 2, y, z1], '#9c957c');
    for (let i = 0; i < n; i++) {
      const x = -kw / 2 + ((i + 1) / n) * kw;
      if (i < n - 1) ln(g, [x, y + 0.002, z1], [x, y + 0.002, z2], 0.005, [0, 1, 0], '#4a4438');
      if ([1, 2, 4, 5, 6].includes((i + 2) % 7) && i < n - 1) {
        const b = 0.011;
        q4(g, [x - b, y + 0.016, z1 - 0.05], [x + b, y + 0.016, z1 - 0.05], [x + b, y + 0.016, z2], [x - b, y + 0.016, z2], '#1a1512');
        q4(g, [x - b, y, z1 - 0.05], [x + b, y, z1 - 0.05], [x + b, y + 0.016, z1 - 0.05], [x - b, y + 0.016, z1 - 0.05], '#0d0a08');
      }
      if (o.broken && r.ch(0.14)) q4(g, [x - kw / n, y + 0.004, z1], [x, y + 0.004, z1], [x, y + 0.004, z2], [x - kw / n, y + 0.004, z2], '#120d0a');
    }
    q4(g, [-kw / 2, y, z2], [kw / 2, y, z2], [kw / 2, y + 0.14, z2 - 0.02], [-kw / 2, y + 0.14, z2 - 0.02], dk(c, 0.6), dk(c, 0.6), dk(c, 1.6));
    g.at(0, 0, zb + 0.302, g => {
      for (const x of [-0.46, 0, 0.46])
        for (const [a, b, d, e] of [
          [x - 0.2, 0.84, x + 0.2, 0.84],
          [x + 0.2, 0.84, x + 0.2, 1.13],
          [x + 0.2, 1.13, x - 0.2, 1.13],
          [x - 0.2, 1.13, x - 0.2, 0.84]
        ])
          ln(g, [a, b, 0.002], [d, e, 0.002], 0.012, [0, 0, 1], dk(c, 2.4));
      door(g, -0.62, 0.62, 0.12, 0.56, 0.001, X, { nx: 5, ny: 2, line: dk(c, 1.9) });
    });
    g.push().t(0, 1.06, zb + 0.304);
    txt(g, 'ПЕТРОФ', 0.035, BRASS, { t: 0.007 });
    g.pop();
    for (const x of [-0.52, 0.52]) {
      g.push().t(x, 1.0, zb + 0.31);
      pipe(
        g,
        [
          [0, 0, 0],
          [0, -0.03, 0.08],
          [0, 0.0, 0.1]
        ],
        0.007,
        BRASS,
        { seg: 4 }
      );
      g.at(0, 0, 0.1, g => {
        g.cyl(0.03, 0.012, 0.012, hx(BRASS), { seg: 6 });
        g.at(0, 0.012, 0, g => g.cyl(0.012, 0.012, r.f(0.05, 0.11), '#c9c2a8', { seg: 4 }));
      });
      g.pop();
    }
    for (const x of [-0.06, 0.06]) g.at(x, 0.05, zb + 0.34, g => g.box(0.035, 0.015, 0.09, hx(BRASS)));
    g.push()
      .t(0.05, 0.82, zb + 0.36)
      .rx(-0.22);
    for (const x of [-0.1, 0.1]) {
      q4(g, [x - 0.098, 0, 0], [x + 0.098, 0, 0], [x + 0.098, 0.26, 0], [x - 0.098, 0.26, 0], '#bdb598', '#bdb598', '#cfc8ae');
      for (let i = 0; i < 4; i++) ln(g, [x - 0.08, 0.05 + i * 0.055, 0.002], [x + 0.08, 0.05 + i * 0.055, 0.002], 0.012, [0, 0, 1], '#5a5446');
    }
    g.pop();
    g.at(0, 1.235, zb + 0.16, g => {
      tiles(
        g,
        7,
        3,
        (u, v) => [-0.52 + u * 0.5, 0.003, (0.5 - v) * 0.24],
        (i, k) => ((i + k) % 2 ? '#c9c2ac' : '#a89f86')
      );
      g.at(-0.4, 0.004, 0, g => {
        g.lathe(
          [
            [0.05, 0],
            [0.055, 0.03],
            [0.03, 0.05],
            [0.035, 0.09],
            [0.06, 0.12],
            [0.045, 0.16],
            [0.03, 0.17]
          ],
          '#b3ab94',
          { seg: 6 },
          false
        );
        g.at(0, 0.22, 0, g => blob(g, 0.045, 0.06, 0.05, '#bdb59e', { seg: 6, n: 4 }));
      });
      g.at(-0.14, 0.004, 0.0, g => {
        g.box(0.15, 0.19, 0.015, '#6b4a2c');
        q4(g, [-0.055, 0.025, 0.009], [0.055, 0.025, 0.009], [0.055, 0.165, 0.009], [-0.055, 0.165, 0.009], '#8f8772', '#8f8772', '#b0a88f');
      });
      g.at(0.42, 0, 0, g => {
        g.push().ry(PI / 4);
        g.lathe(
          [
            [0.085, 0],
            [0.075, 0.03],
            [0.025, 0.23],
            [0, 0.25]
          ],
          '#5a3418',
          { seg: 4 },
          false
        );
        g.pop();
        g.push().t(0, 0.05, 0.056).rz(0.25).rx(-0.22);
        g.box(0.008, 0.19, 0.006, hx(BRASS), { ao: 0 });
        g.pop();
      });
      lat(
        g,
        0.16,
        0,
        0,
        VASE.map(([a, b]) => [a * 1.3, b * 1.4]),
        CRYS
      );
    });
    g.push().t(0.1, 0, 0.33);
    legs(g, 0.16, 0.16, 0.42, wood(c, s), 0.05, 0.016);
    g.at(0, 0.41, 0, g => {
      g.cyl(0.165, 0.165, 0.035, hx(dk(c, 1.2)), { seg: 11 });
      g.at(0, 0.035, 0, g =>
        g.lathe(
          [
            [0.155, 0],
            [0.14, 0.03],
            [0, 0.036]
          ],
          '#7a3530',
          { seg: 11 },
          false
        )
      );
    });
    g.pop();
  },
  postylka(g, r, o) {
    const s = r.f(0, 40),
      P = worn(r.pick(['#b9b49c', '#8fa3a0', '#a9a27a']), 0.16, { s, rust: '#6b4a2c' }),
      w = 0.92,
      d = 0.56,
      z = -0.14,
      bar = (x: number, y0: number, y1: number, zz: number) =>
        pipe(
          g,
          [
            [x, y0, zz],
            [x, y1, zz]
          ],
          0.0095,
          P,
          { seg: 4 }
        );
    for (const x of [-w / 2, w / 2]) {
      for (const q of [-d / 2, d / 2]) g.at(x, 0, z + q, g => bb(g, 0.042, 0.92, 0.042, P, { b: 0.008 }));
      for (const y of [0.24, 0.84]) g.at(x, y, z, g => g.box(0.03, 0.05, d, hx(P([x, y, 0]))));
      for (let i = 1; i < 5; i++) bar(x, 0.28, 0.85, z - d / 2 + (i * d) / 5);
    }
    const low = r.ch(0.5) || o.broken;
    for (const q of [-d / 2, d / 2]) {
      const t = q > 0 && low ? 0.62 : 0.84;
      for (const y of [0.24, t]) g.at(0, y, z + q, g => g.box(w, 0.045, 0.028, hx(P([0.2, y, q]))));
      for (let i = 1; i < 10; i++) if (!(o.broken && i > 3 && i < 7 && q > 0)) bar(-w / 2 + (i * w) / 10, 0.28, t, z + q);
    }
    g.at(0, 0.27, z, g => {
      pad(g, w - 0.05, 0.1, d - 0.05, 8, (i, k) => (i % 2 ? '#b5ab90' : '#a3b0b0'), { s, top: 1, k1: 2 });
      g.push().t(0.14, 0.09, 0.01);
      pad(g, 0.52, 0.05, d - 0.06, 5, (i, k) => ((i + k) % 2 ? '#9a6a62' : '#c0b490'), { puff: 0.03, s, top: 4, k1: 2 });
      g.pop();
      g.push().t(-0.32, 0.1, 0);
      pad(g, 0.2, 0.06, 0.36, 3, () => '#c5bfab', { r: 0.028, puff: 0.02, top: 2, k1: 2 });
      g.pop();
    }); // medvěd
    const b = r.pick(['#8a6238', '#7a5a3a', '#94744a']);
    g.push()
      .t(-0.16, 0.37, z + 0.08)
      .ry(0.5)
      .rx(-0.25);
    blob(g.push().t(0, 0.09, 0), 0.075, 0.09, 0.065, b, { seg: 7, n: 4 });
    g.pop();
    g.at(0, 0.22, 0.01, g => {
      blob(g, 0.065, 0.06, 0.06, b, { seg: 7, n: 4 });
      for (const x of [-0.05, 0.05]) g.at(x, 0.05, 0, g => blob(g, 0.022, 0.022, 0.012, dk(b, 0.8), { seg: 5, n: 3 }));
      g.at(0, -0.015, 0.055, g => blob(g, 0.026, 0.02, 0.02, dk(b, 1.4), { seg: 5, n: 3 }));
      g.at(-0.022, 0.012, 0.057, g => g.box(0.011, 0.011, 0.006, '#12100e', { ao: 0 }));
      if (!o.broken) g.at(0.022, 0.012, 0.057, g => g.box(0.011, 0.011, 0.006, '#12100e', { ao: 0 }));
    });
    for (const x of [-1, 1]) {
      pipe(
        g,
        [
          [x * 0.06, 0.14, 0.02],
          [x * 0.11, 0.08, 0.07]
        ],
        [0.026, 0.022],
        b,
        { seg: 5, cap: true }
      );
      pipe(
        g,
        [
          [x * 0.045, 0.02, 0.03],
          [x * 0.06, 0.02, 0.13]
        ],
        [0.03, 0.026],
        b,
        { seg: 5, cap: true }
      );
    }
    g.pop();
  },
  siciak(g, r, o) {
    const s = r.f(0, 40),
      I = worn('#26241f', 0.2, { s, low: 0.3 }),
      W = wood('#7a4a24', s, 0, 0.34),
      z = -0.18,
      t = (p: V3[], q = 0.012) => pipe(g, p, q, I, { seg: 3 });
    g.at(0, 0.72, z, g => {
      bb(g, 0.88, 0.035, 0.44, W, { b: 0.01 });
      g.at(0.0, -0.08, 0.13, g => g.box(0.8, 0.08, 0.02, '#6b4020'));
      for (const x of [-0.3, 0.3]) kb(g, x, -0.055, 0.14, 0.024, 0.024, 0.015, BRASS);
    });
    for (const x of [-0.34, 0.34]) {
      t(
        crv(
          [
            [x, 0, z + 0.2],
            [x, 0.2, z + 0.13],
            [x, 0.4, z + 0.05],
            [x, 0.72, z + 0.17]
          ],
          6
        )
      );
      t(
        crv(
          [
            [x, 0, z - 0.2],
            [x, 0.2, z - 0.13],
            [x, 0.4, z - 0.05],
            [x, 0.72, z - 0.17]
          ],
          6
        )
      );
      t(
        [
          [x, 0.06, z - 0.19],
          [x, 0.06, z + 0.19]
        ],
        0.01
      );
      t(
        crv(
          [
            [x, 0.62, z - 0.1],
            [x, 0.55, z],
            [x, 0.62, z + 0.1]
          ],
          4
        ),
        0.008
      );
      t(
        Array.from({ length: 8 }, (_, i) => [x, 0.24 + Math.sin((i / 7) * TAU) * 0.07, z + Math.cos((i / 7) * TAU) * 0.07] as V3),
        0.007
      );
    }
    for (const y of [0.06, 0.42])
      t(
        [
          [-0.34, y, z - 0.02],
          [0.34, y, z - 0.02]
        ],
        0.01
      );
    t(
      [
        [-0.34, 0.06, z - 0.02],
        [0.34, 0.42, z - 0.02]
      ],
      0.007
    );
    t(
      [
        [0.34, 0.06, z - 0.02],
        [-0.34, 0.42, z - 0.02]
      ],
      0.007
    );
    g.push()
      .t(0.0, 0.11, z + 0.06)
      .rx(0.16);
    for (let i = 0; i < 6; i++) g.at(-0.15 + i * 0.06, 0, 0, g => g.box(0.02, 0.014, 0.26, '#2b2823'));
    for (const q of [-0.13, 0, 0.13]) g.at(0, 0, q, g => g.box(0.33, 0.016, 0.018, '#2b2823'));
    g.pop();
    g.push().t(0.27, 0.3, z + 0.02);
    t(
      Array.from({ length: 14 }, (_, i) => [0, Math.sin((i / 13) * TAU) * 0.17, Math.cos((i / 13) * TAU) * 0.17] as V3),
      0.011
    );
    for (let i = 0; i < 3; i++) {
      const a = (i * PI) / 3;
      t(
        [
          [0, Math.sin(a) * 0.17, Math.cos(a) * 0.17],
          [0, -Math.sin(a) * 0.17, -Math.cos(a) * 0.17]
        ],
        0.006
      );
    }
    g.pop();
    if (!o.broken) {
      const K = '#1a1817';
      g.push().t(-0.02, 0.755, z - 0.02);
      bb(g, 0.4, 0.035, 0.19, K, { b: 0.01, edge: '#8f7a44' });
      g.at(0.14, 0.035, 0, g => bb(g, 0.075, 0.19, 0.09, K, { b: 0.025 }));
      g.at(-0.03, 0.17, 0, g => bb(g, 0.36, 0.075, 0.08, K, { b: 0.025 }));
      g.at(-0.17, 0.09, 0, g => bb(g, 0.07, 0.16, 0.085, K, { b: 0.022 }));
      pipe(
        g,
        [
          [-0.17, 0.1, 0],
          [-0.17, 0.035, 0]
        ],
        0.006,
        CHROME,
        { seg: 3 }
      );
      g.at(-0.17, 0.038, 0, g => g.box(0.05, 0.004, 0.06, hx(CHROME)));
      for (const [a, b] of [
        [-0.11, 0.1],
        [-0.0, 0.1]
      ])
        ln(g, [a, 0.208, 0.042], [a + b * 0.8, 0.208, 0.042], 0.02, [0, 0, 1], '#b5964a');
      ln(g, [0.14, 0.07, 0.047], [0.14, 0.16, 0.047], 0.02, [0, 0, 1], '#b5964a');
      g.push()
        .t(0.195, 0.2, 0)
        .rz(-PI / 2);
      g.lathe(
        [
          [0.02, 0],
          [0.07, 0.005],
          [0.075, 0.015],
          [0.07, 0.025],
          [0, 0.03]
        ],
        hx(CHROME),
        { seg: 11 },
        false
      );
      g.pop();
      g.at(0.05, 0.245, 0, g => {
        g.cyl(0.018, 0.018, 0.045, '#94342c', { seg: 6 });
      });
      g.pop();
      tiles(
        g,
        5,
        5,
        (u, v) => {
          v = 1 - v;
          const x = -0.44 + u * 0.24;
          return v < 0.6
            ? [x, 0.762 + 0.006 * Math.sin(u * 9), z + 0.0 + v * 0.33]
            : [x, 0.762 - (v - 0.6) * 0.55, z + 0.225 + 0.012 * Math.sin(u * 12)];
        },
        (i, k) => ((i + k) % 2 ? '#94503f' : '#b8a37c')
      );
    }
    g.at(0.33, 0.755, z + 0.08, g => {
      g.cyl(0.045, 0.04, 0.05, '#8a6a3c', { seg: 8 });
      g.at(0, 0.05, 0, g => blob(g, 0.035, 0.02, 0.035, '#6d3038', { seg: 6, n: 3 }));
    });
  },
  kober_zem(g, r, o) {
    const nx = 34,
      ny = 22,
      w = 2.78,
      d = 1.82,
      R = koberec(rug(nx, ny, r.int(0, 11)), o, nx, ny),
      s = r.f(0, 40);
    g.push().ry(r.f(-0.03, 0.03));
    tiles(
      g,
      nx,
      ny,
      (u, v) => [(u - 0.5) * w, 0.014, (0.5 - v) * d],
      (i, k) =>
        o.broken && Math.hypot(i - nx * 0.66, (k - ny * 0.4) * 1.1) < 2.6 + hs2(i, k)
          ? Math.hypot(i - nx * 0.66, (k - ny * 0.4) * 1.1) < 1.9
            ? null
            : '#1b1613'
          : R(i, k),
      { merge: true, j: 0.07 }
    );
    for (const x of [-1, 1])
      for (let i = 0; i < 22; i++) {
        const z = -d / 2 + ((i + 0.5) * d) / 22,
          a: V3 = [(x * w) / 2, 0.012, z],
          b: V3 = [x * (w / 2 + 0.055), 0.006, z + r.f(-0.015, 0.015)];
        ln(g, a, b, 0.03, [0, 1, 0], '#b5a57e');
      }
    for (const [a, b] of [
      [
        [-w / 2, d / 2],
        [w / 2, d / 2]
      ],
      [
        [w / 2, d / 2],
        [w / 2, -d / 2]
      ]
    ])
      q4(g, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0.014, b[1]], [a[0], 0.014, a[1]], '#2a1a16');
    g.pop();
    s;
  },
  kober_zed(g, r, o) {
    const nx = 28,
      ny = 19,
      gone = (i: number, k: number) => !!o.broken && i > nx - 7 && k < 8 - (nx - i) * 0.7,
      w = 1.9,
      h = 1.32,
      y0 = 0.78,
      R = koberec(rug(nx, ny, r.int(0, 11)), o, nx, ny),
      s = r.f(0, 40),
      f = (u: number, v: number): V3 => [(u - 0.5) * w, y0 + v * h - (1 - v) * 0.015 * Math.sin(u * 5 + s), Z0 + 0.022 + 0.008 * Math.sin(v * 5 + s)];
    tiles(g, nx, ny, f, (i, k) => (gone(i, k) ? null : R(i, k)), { merge: true, j: 0.07 });
    for (let i = 0; i < 24; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / 24;
      if (!gone(Math.floor(((i + 0.5) / 24) * nx), 0))
        ln(g, [x, y0, Z0 + 0.022], [x + r.f(-0.012, 0.012), y0 - 0.07, Z0 + 0.022], 0.035, [0, 0, 1], '#b5a57e');
    }
    g.push()
      .t(-w / 2 - 0.06, y0 + h + 0.012, Z0 + 0.03)
      .rz(-PI / 2);
    g.cyl(0.013, 0.013, w + 0.12, '#5f3a20', { seg: 5, ao: 0 });
    g.pop();
    for (const x of [-w / 2 - 0.06, w / 2 + 0.06]) g.at(x, y0 + h + 0.012, Z0 + 0.03, g => blob(g, 0.024, 0.024, 0.024, BRASS, { seg: 6, n: 4 }));
    for (let i = 0; i < 7; i++)
      g.at(-w / 2 + 0.1 + (i * (w - 0.2)) / 6, y0 + h - 0.012, Z0 + 0.03, g => g.box(0.022, 0.04, 0.018, hx(BRASS), { ao: 0 }));
    q4(g, [w / 2, y0, Z0], [w / 2, y0, Z0 + 0.02], [w / 2, y0 + h, Z0 + 0.02], [w / 2, y0 + h, Z0], '#3a221c');
  },
  radiator(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#b5ae96', '#a8a68f', '#9aa39a']),
      P = worn(c, 0.2, { s, low: 0.3 }),
      n = 10,
      w = 0.078,
      z = Z0 + 0.1;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * w;
      g.at(x, 0.14, z, g => {
        bb(g, 0.05, 0.5, 0.15, p => P([p[0] + x, p[1], p[2]]), { b: 0.018 });
        g.at(0, 0.5, 0, g => bb(g, 0.044, 0.028, 0.1, p => P([x, 0.5 + p[1], p[2]]), { b: 0.014 }));
      });
    }
    for (const y of [0.2, 0.56])
      pipe(
        g,
        [
          [-0.4, y, z],
          [0.4, y, z]
        ],
        0.024,
        P,
        { seg: 5 }
      );
    pipe(
      g,
      crv(
        [
          [0.38, 0.56, z],
          [0.46, 0.56, z],
          [0.465, 0.5, z],
          [0.465, 0, z]
        ],
        6
      ),
      0.015,
      P,
      { seg: 5 }
    );
    pipe(
      g,
      crv(
        [
          [0.38, 0.2, z],
          [0.43, 0.2, z],
          [0.435, 0.15, z],
          [0.435, 0, z]
        ],
        5
      ),
      0.015,
      P,
      { seg: 5 }
    );
    g.push()
      .t(0.43, 0.56, z + 0.02)
      .rx(PI / 2);
    g.lathe(
      [
        [0.012, 0],
        [0.012, 0.03],
        [0.03, 0.032],
        [0.03, 0.045],
        [0, 0.047]
      ],
      '#6d3a2a',
      { seg: 7 },
      false
    );
    g.pop();
    if (r.ch(0.6)) {
      const k = r.pick(['#6d4a3a', '#5a6a5c', '#8a8068']);
      for (const x of [-0.2, -0.1]) {
        q4(
          g,
          [x - 0.035, 0.4, z + 0.084],
          [x + 0.035, 0.4, z + 0.084],
          [x + 0.035, 0.67, z + 0.08],
          [x - 0.035, 0.67, z + 0.08],
          dk(k, 0.85),
          dk(k, 0.85),
          k
        );
        q4(g, [x - 0.035, 0.672, z + 0.085], [x + 0.035, 0.672, z + 0.085], [x + 0.035, 0.672, z - 0.02], [x - 0.035, 0.672, z - 0.02], k);
        q4(g, [x - 0.035, 0.34, z + 0.1], [x + 0.055, 0.34, z + 0.1], [x + 0.035, 0.4, z + 0.086], [x - 0.035, 0.4, z + 0.086], dk(k, 0.7));
      }
    }
    if (o.broken) q4(g, [-0.3, 0.004, Z0 + 0.3], [0.2, 0.004, Z0 + 0.34], [0.15, 0.004, Z0 + 0.05], [-0.35, 0.004, Z0 + 0.05], '#3a332a');
  },
  lampa(g, r, o) {
    const s = r.f(0, 40),
      c = podleP(o, r, ['#8a2430', '#c9a24a', '#2f5a48'], ['#a59c80', '#8f8a74'], ['#c08a4a', '#b8653a', '#a8a06a', '#b0503c']),
      on = !!o.on;
    g.push()
      .t(0, 0, -0.12)
      .rz(o.broken ? 0.16 : r.f(-0.012, 0.012));
    g.lathe(
      [
        [0.15, 0],
        [0.155, 0.02],
        [0.06, 0.045],
        [0.022, 0.06],
        [0.016, 0.1]
      ],
      '#3a281a',
      { seg: 11 },
      false
    );
    g.at(0, 0.06, 0, g => {
      g.cyl(0.013, 0.014, 1.2, hx(wood('#5f3c20', s)([0, 1, 0])), { seg: 6 });
      for (const y of [0.35, 0.8])
        g.at(0, y, 0, g =>
          g.lathe(
            [
              [0.014, 0],
              [0.026, 0.02],
              [0.014, 0.04]
            ],
            hx(BRASS),
            { seg: 7 },
            false
          )
        );
    });
    g.at(0, 1.21, 0, g => {
      patch(
        g,
        14,
        4,
        (u, v) => {
          const a = -u * TAU,
            R = lp(0.235, 0.115, v ** 1.15),
            k = Math.round(u * 14) % 2 ? 0.97 : 1;
          return [Math.cos(a) * R * k, v * 0.31, Math.sin(a) * R * k];
        },
        (p, u, v) => (on ? mx('#e8862e', c, 0.25 + 0.5 * Math.abs(v - 0.4)) : dk(c, (Math.round(u * 14) % 2 ? 0.82 : 1.05) * (0.8 + v * 0.25))),
        { wrap: true, e: (u, v) => (on ? 0.3 - 0.2 * Math.abs(v - 0.42) : 0), j: 0.04 }
      );
      patch(
        g,
        14,
        1,
        (u, v) => {
          const a = -u * TAU,
            R = lp(0.23, 0.11, v);
          return [Math.cos(a) * R, v * 0.31, Math.sin(a) * R];
        },
        on ? '#ffb45c' : dk(c, 0.5),
        { wrap: true, flip: true, e: on ? 0.34 : 0 }
      );
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU,
          b = a + 0.09;
        q4(
          g,
          [Math.cos(b) * 0.236, -0.05 - (i % 2) * 0.008, Math.sin(b) * 0.236],
          [Math.cos(a) * 0.236, -0.05 - (i % 2) * 0.008, Math.sin(a) * 0.236],
          [Math.cos(a) * 0.236, 0.004, Math.sin(a) * 0.236],
          [Math.cos(b) * 0.236, 0.004, Math.sin(b) * 0.236],
          dk(c, 0.7),
          dk(c, 0.7),
          dk(c, 1.2),
          dk(c, 1.2),
          on ? 0.12 : 0
        );
      }
      g.at(0, 0.06, 0, g => blob(g, 0.03, 0.042, 0.03, on ? '#ffdca0' : '#8f8d80', { seg: 6, n: 4 }));
    });
    pipe(
      g,
      [
        [0.05, 1.25, 0.05],
        [0.055, 1.08, 0.055]
      ],
      0.003,
      BRASS,
      { seg: 3 }
    );
    g.pop();
    pipe(
      g,
      crv(
        [
          [0, 0.02, -0.14],
          [0.2, 0.008, -0.25],
          [0.32, 0.008, -0.4],
          [0.3, 0.06, -0.47]
        ],
        6
      ),
      0.005,
      '#2a211b',
      { seg: 3 }
    );
  },
  kufr(g, r, o) {
    const s = r.f(0, 40),
      cs = ['#7a4e2a', '#5f3a24', '#6b6a4a', '#7d3a2c', '#4a5a60'],
      one = (w: number, h: number, d: number, c: Cl) => {
        bb(g, w, h, d, p => mx(worn(c, 0.08, { s, rust: '#4a2f1c' })(p), '#c0a070', 0.12 * nz(p[0] * 7, p[1] * 7, p[2] * 7 + s)), { b: 0.025 });
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            for (const y of [0, h - 0.06]) g.at(x * (w / 2 - 0.028), y, z * (d / 2 - 0.028), g => bb(g, 0.066, 0.062, 0.066, '#8a7a58', { b: 0.02 }));
        for (const x of [-w * 0.24, w * 0.24]) {
          g.at(x, 0.0, 0, g => {
            q4(g, [-0.022, 0, d / 2 + 0.004], [0.022, 0, d / 2 + 0.004], [0.022, h, d / 2 + 0.004], [-0.022, h, d / 2 + 0.004], '#3a2416');
            q4(g, [-0.022, h + 0.003, d / 2], [0.022, h + 0.003, d / 2], [0.022, h + 0.003, -d / 2], [-0.022, h + 0.003, -d / 2], '#4a2f1c');
          });
          g.at(x, h * 0.5, d / 2 + 0.004, g => g.box(0.055, 0.04, 0.012, hx(BRASS), { ao: 0 }));
        }
        pipe(
          g,
          crv(
            [
              [-0.08, h * 0.5, d / 2],
              [-0.07, h * 0.5 + 0.01, d / 2 + 0.045],
              [0.07, h * 0.5 + 0.01, d / 2 + 0.045],
              [0.08, h * 0.5, d / 2]
            ],
            6
          ),
          0.011,
          '#2f1f14',
          { seg: 4 }
        );
        ln(g, [-w / 2 + 0.02, h * 0.62, d / 2 + 0.003], [w / 2 - 0.02, h * 0.62, d / 2 + 0.003], 0.008, [0, 0, 1], '#2a1a10');
      };
    const a = r.pick(cs);
    g.push().ry(r.f(-0.25, 0.25));
    if (o.broken) {
      g.at(0, 0, 0.05, g => {
        bb(g, 0.7, 0.1, 0.46, a, { b: 0.02 });
        q4(g, [-0.32, 0.102, 0.2], [0.32, 0.102, 0.2], [0.32, 0.102, -0.2], [-0.32, 0.102, -0.2], '#a59a7c');
        for (let i = 0; i < 5; i++)
          g.at(r.f(-0.22, 0.22), 0.1, r.f(-0.12, 0.15), g =>
            blob(g, 0.12, 0.045, 0.09, r.pick(['#8a4a3a', '#5a6a72', '#b5ab90', '#5f6b48']), { seg: 7, n: 3, amp: 0.4, s: s + i })
          );
      });
      g.push().t(0, 0.1, -0.18).rx(-1.85).t(0, 0, 0.23);
      bb(g, 0.7, 0.1, 0.46, a, { b: 0.02 });
      q4(g, [-0.35, 0, -0.23], [0.35, 0, -0.23], [0.35, 0, 0.23], [-0.35, 0, 0.23], dk(a, 0.7));
      q4(g, [-0.32, -0.002, -0.2], [0.32, -0.002, -0.2], [0.32, -0.002, 0.2], [-0.32, -0.002, 0.2], '#8f8468', '#8f8468', '#a59a7c');
      ln(g, [-0.3, -0.004, 0.08], [0.3, -0.004, 0.08], 0.03, [0, -1, 0], '#6b5a44');
      g.pop();
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * 0.322, 0, 0.05 + z * 0.202, g => bb(g, 0.066, 0.102, 0.066, '#8a7a58', { b: 0.02 }));
    } else {
      one(0.68, 0.2, 0.45, a);
      g.push().t(r.f(-0.06, 0.06), 0.203, -0.02).ry(r.f(-0.35, 0.35));
      one(0.52, 0.16, 0.34, r.pick(cs));
      q4(g, [0.06, 0.164, 0.1], [0.16, 0.164, 0.1], [0.16, 0.164, 0.02], [0.06, 0.164, 0.02], '#b8a878', '#b8a878', '#a83a2e');
      g.pop();
    }
    g.pop();
  },
  kvetina(g, r, o) {
    const s = r.f(0, 40),
      dead = o.broken || r.ch(0.35),
      pot = r.pick(['#8a4a2c', '#5f6f72', '#9a8f74']);
    g.push().t(0, 0, 0.02);
    legs(g, 0.22, 0.22, 0.4, '#2f2a24', 0.06, 0.012);
    g.at(0, 0.39, 0, g => g.cyl(0.18, 0.18, 0.022, '#6b4a2c', { seg: 11 }));
    pipe(
      g,
      Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * TAU) * 0.16, 0.14, Math.sin((i / 8) * TAU) * 0.16] as V3),
      0.007,
      '#2f2a24',
      { seg: 3 }
    );
    g.t(0, 0.412, 0);
    g.lathe(
      [
        [0.09, 0],
        [0.125, 0.2],
        [0.148, 0.2],
        [0.148, 0.235],
        [0.125, 0.235]
      ],
      hx(pot),
      { seg: 11 },
      false
    );
    g.push()
      .t(0, 0.215, 0)
      .rx(-PI / 2);
    disc(g, 0.126, dead ? '#5a4a36' : '#33281e', { seg: 9 });
    g.pop();
    // list: kosočtverec přehnutý po žebru, z obou stran
    const leaf = (p: V3, yaw: number, L: number, W: number, up: number, dr: number, c: Cl) => {
      g.push()
        .t(...p)
        .ry(yaw);
      const m: V3 = [L * 0.45, up * L * 0.45, 0],
        e: V3 = [L, up * L - dr * L, 0],
        f = W * 0.3;
      for (const q of [1, -1]) {
        const b: V3 = [L * 0.42, up * L * 0.42 + f, q * W],
          k = q > 0 ? 1.1 : 0.82;
        for (const [x, y, z] of q > 0
          ? [
              [[0, 0, 0], b, m],
              [m, b, e]
            ]
          : [
              [[0, 0, 0], m, b],
              [m, e, b]
            ]) {
          t3(g, x as V3, y as V3, z as V3, dk(c, k * 0.8), dk(c, k * 1.15), dk(c, k));
          t3(g, x as V3, z as V3, y as V3, dk(c, k * 0.5));
        }
      }
      g.pop();
    };
    if (dead) {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.62 + s,
          R = 0.09 + 0.03 * i,
          H = 0.92 - 0.13 * i,
          S = crv(
            [
              [0, 0.2, 0],
              [Math.cos(a) * 0.04, 0.42, Math.sin(a) * 0.04],
              [Math.cos(a) * R, H, Math.sin(a) * R],
              [Math.cos(a) * R * 1.9, H + 0.02, Math.sin(a) * R * 1.9],
              [Math.cos(a) * R * 2.5, H - 0.12, Math.sin(a) * R * 2.5]
            ],
            7
          );
        pipe(g, S, [0.013, 0.012, 0.01, 0.009, 0.008, 0.006, 0.005, 0.003], '#6b5236', { seg: 4 });
        for (let k = 0; k < 3; k++)
          if (r.ch(0.85))
            leaf(
              S[4 + k],
              a + r.f(-1.2, 1.2) + (k % 2 ? 1.4 : -1.4),
              r.f(0.15, 0.24),
              r.f(0.028, 0.045),
              -1.5,
              0.6,
              r.pick(['#8a6a34', '#6f5228', '#9a7a3e'])
            );
      }
      for (let i = 0; i < 6; i++) {
        const a = r() * TAU,
          q = r.f(0.16, 0.36);
        leaf([Math.cos(a) * q, -0.4, Math.sin(a) * q], r() * 6, r.f(0.12, 0.18), 0.035, 0, 0, r.pick(['#7a5a30', '#8a6a34']));
      }
    } else {
      const n = 20,
        H = 0.95,
        T = crv(
          [
            [0, 0.2, 0],
            [0.035, 0.5, 0.02],
            [-0.025, 0.85, 0],
            [0.03, H + 0.22, 0.02]
          ],
          8
        );
      pipe(g, T, [0.016, 0.015, 0.013, 0.012, 0.011, 0.01, 0.008, 0.006, 0.004], '#6b5236', { seg: 4 });
      for (let i = 0; i < n; i++) {
        const t = 0.14 + (0.84 * i) / n,
          k = Math.min(7, Math.floor(t * 8)),
          f = t * 8 - k,
          p = [0, 1, 2].map(q => lp(T[k][q], T[k + 1][q], f)) as V3;
        leaf(
          p,
          i * 2.4 + s,
          r.f(0.24, 0.31) * (1.2 - t * 0.55),
          r.f(0.06, 0.08) * (1.15 - t * 0.4),
          lp(0.5, 1.2, t),
          0.6,
          r.pick(['#3f6a34', '#4d7a3c', '#355a2e', '#5f8440'])
        );
      }
    }
    g.pop();
  },
  radiotocka(g, r, o) {
    const c = r.pick(['#b5a47c', '#8a4a3a', '#5f7a78', '#c0b89c']),
      y = 1.5,
      z = Z0 + 0.055;
    g.at(0, y, z, g => {
      bb(g, 0.28, 0.19, 0.095, c, { b: 0.022 });
      g.t(0, 0, 0.049);
      q4(g, [-0.115, 0.055, 0], [0.115, 0.055, 0], [0.115, 0.165, 0], [-0.115, 0.165, 0], '#3a3024', '#3a3024', '#5a4a34');
      for (let i = 0; i < 9; i++) ln(g, [-0.1 + i * 0.025, 0.06, 0.002], [-0.1 + i * 0.025, 0.16, 0.002], 0.01, [0, 0, 1], dk(c, 1.15));
      g.push().t(0.09, 0.028, 0);
      disc(g, 0.019, '#2a2018', { seg: 8 });
      g.push().rx(PI / 2);
      g.cyl(0.013, 0.015, 0.014, '#d0c7a8', { seg: 7 });
      g.pop();
      g.pop();
      g.at(-0.04, 0.02, 0.001, g => g.box(0.1, 0.016, 0.002, hx(BRASS), { ao: 0 }));
      if (o.on) (g.push().t(-0.11, 0.028, 0.003), disc(g, 0.009, '#ff9a4a', { seg: 6, e: 0.7 }), g.pop());
    });
    pipe(
      g,
      crv(
        [
          [0.1, y + 0.02, z],
          [0.2, y - 0.06, Z0 + 0.012],
          [0.24, y + 0.1, Z0 + 0.01],
          [0.24, 2.2, Z0 + 0.01]
        ],
        6
      ),
      0.005,
      '#4a4034',
      { seg: 3 }
    );
    g.at(0.24, 2.18, Z0 + 0.012, g => g.box(0.05, 0.05, 0.024, '#a89f86'));
    g.at(0, y + 0.19, z - 0.04, g =>
      pipe(
        g,
        [
          [-0.03, 0, 0],
          [0, 0.05, -0.008],
          [0.03, 0, 0]
        ],
        0.004,
        '#5a4a34',
        { seg: 3 }
      )
    );
  },
  // ——— kuchyň a koupelna ———
  lednice(g, r, o) {
    const s = r.f(0, 40),
      P = enam(
        s,
        podleP(o, r, ['#e6e3d8', '#dfe4e2'], ['#a39c84', '#949784'], ['#cdc8b5', '#c4c2ac', '#b9c2b4']),
        o.txt === LUXUS ? 0.02 : o.txt === BIDA ? 0.42 : 0.15
      ),
      w = 0.6,
      d = 0.56,
      z = Z0 + 0.02 + d / 2,
      H = 1.36,
      zF = z + d / 2;
    for (const x of [-0.22, 0.22]) for (const q of [-0.2, 0.2]) g.at(x, 0, z + q, g => g.box(0.05, 0.08, 0.05, '#2a2622'));
    g.at(0, 0.07, z, g => rb(g, w, H, d, 0.11, P, { t: 0.1, n: 4, m: 3, rows: 4, ao: 0.28 }));
    const N: V3 = [0, 0, 1],
      L = (a: V2, b: V2, q: number, c: Cl) => ln(g, [a[0], a[1], zF + 0.003], [b[0], b[1], zF + 0.003], q, N, c);
    L([-0.215, 0.23], [0.215, 0.23], 0.012, '#4a4638');
    if (o.broken) {
      q4(
        g,
        [-0.21, 0.25, zF + 0.002],
        [0.21, 0.25, zF + 0.002],
        [0.21, 1.34, zF + 0.002],
        [-0.21, 1.34, zF + 0.002],
        '#1f1d19',
        '#1f1d19',
        '#3f3d35'
      );
      for (const y of [0.5, 0.78, 1.04])
        q4(g, [-0.2, y, zF + 0.004], [0.2, y, zF + 0.004], [0.2, y + 0.018, zF + 0.004], [-0.2, y + 0.018, zF + 0.004], '#8f8d80');
      g.push().t(-0.24, 0.25, zF).ry(-1.35).t(0.25, 0, 0.03);
      bb(g, 0.5, 1.12, 0.06, P, { b: 0.02 });
      g.at(0.17, 0.62, 0.04, g => g.box(0.12, 0.03, 0.035, hx(CHROME)));
      g.pop();
      g.at(0.05, 0.518, zF - 0.03, g => g.box(0.12, 0.09, 0.05, '#6b5a3a'));
    } else {
      for (const [a, b] of [
        [
          [-0.215, 0.25],
          [0.215, 0.25]
        ],
        [
          [0.232, 0.27],
          [0.232, 1.3]
        ],
        [
          [-0.232, 0.27],
          [-0.232, 1.3]
        ],
        [
          [-0.215, 1.33],
          [0.215, 1.33]
        ]
      ] as [V2, V2][])
        L(a, b, 0.009, '#5a5646');
      g.at(0.165, 0.84, zF, g => {
        bb(g, 0.065, 0.2, 0.022, '#b9b9b0', { b: 0.012 });
        pipe(
          g,
          crv(
            [
              [0, 0.15, 0.02],
              [0, 0.15, 0.06],
              [-0.03, 0.13, 0.075],
              [-0.15, 0.1, 0.06]
            ],
            5
          ),
          [0.017, 0.017, 0.016, 0.015, 0.013, 0.01],
          '#d0d0c6',
          { seg: 5, cap: true }
        );
      });
      ln(g, [-0.21, 1.1, zF + 0.004], [0.21, 1.1, zF + 0.004], 0.014, N, '#a9a99f');
      g.push().t(0, 1.165, zF + 0.006);
      q4(g, [-0.15, -0.02, -0.002], [0.15, -0.02, -0.002], [0.15, 0.075, -0.002], [-0.15, 0.075, -0.002], '#b9b9b0');
      txt(g, 'МИНСК', 0.052, '#a02e24', { t: 0.012 });
      g.pop();
      if (r.ch(0.7)) {
        g.push()
          .t(-0.08, 0.8, zF + 0.006)
          .rz(-0.08);
        q4(g, [-0.06, -0.08, 0], [0.06, -0.08, 0], [0.06, 0.08, 0], [-0.06, 0.08, 0], '#c5bda0');
        for (let i = 0; i < 3; i++) ln(g, [-0.04, 0.03 - i * 0.035, 0.002], [0.03, 0.03 - i * 0.035, 0.002], 0.009, N, '#6b655a');
        g.at(0, 0.07, 0.003, g => g.box(0.022, 0.022, 0.01, '#a8342a', { ao: 0 }));
        g.pop();
      }
    }
    g.at(0, 0.07 + H, z, g => {
      if (r.ch(0.5)) {
        g.at(-0.05, 0, 0, g => {
          rb(g, 0.32, 0.16, 0.2, 0.05, '#a8804a', { t: 0.05, n: 2, m: 2 });
          g.at(0, 0.16, 0, g => g.box(0.08, 0.02, 0.02, '#4a3018'));
        });
      } else {
        g.push().ry(0.25);
        bb(g, 0.3, 0.17, 0.12, '#5a3a24', { b: 0.015 });
        g.at(-0.05, 0.03, 0.062, g => q4(g, [-0.08, 0, 0], [0.08, 0, 0], [0.08, 0.11, 0], [-0.08, 0.11, 0], '#a08a5a'));
        g.at(0.08, 0.08, 0.062, g => disc(g, 0.024, '#c9b98c', { seg: 7 }));
        pipe(
          g,
          [
            [0.1, 0.17, 0],
            [0.17, 0.42, -0.03]
          ],
          0.004,
          CHROME,
          { seg: 3 }
        );
        g.pop();
      }
    });
    for (let i = 0; i < 4; i++) {
      const x = r.f(-0.25, 0.25),
        y = r.f(0.12, 0.3);
      ln(g, [x, y + r.f(0.04, 0.1), zF + 0.004], [x + 0.005, y - 0.05, zF + 0.004], 0.014, N, '#7a4a24');
    }
  },
  sporak(g, r, o) {
    const s = r.f(0, 40),
      P = enam(s, '#cbc7b6', 0.15),
      w = 0.54,
      d = 0.54,
      z = Z0 + 0.02 + d / 2,
      zF = z + d / 2,
      H = 0.84,
      N: V3 = [0, 0, 1];
    g.at(0, 0.05, z, g => bb(g, w, H - 0.05, d, P, { b: 0.012 }));
    g.at(0, 0, z, g => g.box(w - 0.05, 0.05, d - 0.06, '#24211d'));
    g.push()
      .t(0, H, Z0 + 0.03)
      .rx(-0.06);
    bb(g, w - 0.01, 0.42, 0.022, P, { b: 0.006 });
    g.pop();
    q4(
      g,
      [-w / 2 + 0.02, H + 0.003, zF - 0.02],
      [w / 2 - 0.02, H + 0.003, zF - 0.02],
      [w / 2 - 0.02, H + 0.003, zF - d + 0.06],
      [-w / 2 + 0.02, H + 0.003, zF - d + 0.06],
      '#8f8b7c',
      '#8f8b7c',
      '#a8a494'
    );
    for (const x of [-0.13, 0.13])
      for (const q of [-0.12, 0.13])
        g.at(x, H + 0.004, z + q, g => {
          g.lathe(
            [
              [0.075, 0],
              [0.05, 0.012],
              [0.045, 0.02],
              [0, 0.022]
            ],
            '#24201c',
            { seg: 9 },
            false
          );
          for (const a of [0, PI / 2])
            (g
              .push()
              .t(0, 0.02, 0)
              .ry(a + PI / 4),
              g.box(0.2, 0.014, 0.013, '#1a1714', { ao: 0 }),
              g.pop());
        });
    for (let i = 0; i < 5; i++)
      (g.push().t(-0.2 + i * 0.1, 0.755, zF + 0.003),
        g.push().rx(PI / 2),
        g.cyl(0.018, 0.022, 0.026, '#2a2622', { seg: 7 }),
        g.pop(),
        ln(g, [0, 0, 0.028], [0, 0.016, 0.028], 0.006, N, '#b9b5a4'),
        g.pop());
    ln(g, [-0.25, 0.7, zF + 0.002], [0.25, 0.7, zF + 0.002], 0.01, N, '#4a463a');
    if (o.broken) {
      q4(g, [-0.21, 0.24, zF + 0.002], [0.21, 0.24, zF + 0.002], [0.21, 0.66, zF + 0.002], [-0.21, 0.66, zF + 0.002], DARK);
      g.push().t(0, 0.23, zF).rx(1.35);
      bb(g, 0.46, 0.44, 0.03, P, { b: 0.008 });
      g.pop();
    } else {
      q4(
        g,
        [-0.16, 0.32, zF + 0.004],
        [0.16, 0.32, zF + 0.004],
        [0.16, 0.54, zF + 0.004],
        [-0.16, 0.54, zF + 0.004],
        '#171412',
        '#171412',
        '#4a443a',
        '#2a2520'
      );
      for (const [a, b] of [
        [
          [-0.23, 0.23],
          [0.23, 0.23]
        ],
        [
          [0.23, 0.23],
          [0.23, 0.68]
        ],
        [
          [-0.23, 0.68],
          [-0.23, 0.23]
        ]
      ] as [V2, V2][])
        ln(g, [...a, zF + 0.002] as V3, [...b, zF + 0.002] as V3, 0.008, N, '#5a5646');
      g.at(0, 0.62, zF, g => {
        for (const x of [-0.18, 0.18]) g.at(x, 0, 0.015, g => g.box(0.018, 0.018, 0.03, hx(CHROME)));
        g.at(0, 0, 0.035, g => g.box(0.42, 0.02, 0.018, hx(CHROME)));
      });
    }
    ln(g, [-0.23, 0.2, zF + 0.002], [0.23, 0.2, zF + 0.002], 0.01, N, '#4a463a');
    const pot = r.pick(['#94342a', '#4a6a7a', '#6b7a4a']);
    g.at(-0.13, H + 0.038, z + 0.13, g => {
      g.lathe(
        [
          [0.095, 0],
          [0.1, 0.01],
          [0.1, 0.12],
          [0.106, 0.125]
        ],
        hx(pot),
        { seg: 11 },
        false
      );
      g.at(0, 0.125, 0, g => {
        g.lathe(
          [
            [0.106, 0],
            [0.06, 0.025],
            [0.015, 0.03],
            [0.018, 0.05],
            [0, 0.052]
          ],
          hx(dk(pot, 1.15)),
          { seg: 11 },
          false
        );
      });
      for (const x of [-1, 1]) g.at(x * 0.115, 0.08, 0, g => g.box(0.03, 0.014, 0.05, '#1f1b18'));
    });
    g.at(0.13, H + 0.038, z - 0.12, g => {
      const k = '#8f9088';
      g.lathe(
        [
          [0.08, 0],
          [0.095, 0.02],
          [0.085, 0.09],
          [0.045, 0.14],
          [0.012, 0.145],
          [0.014, 0.165],
          [0, 0.168]
        ],
        hx(k),
        { seg: 10 },
        false
      );
      pipe(
        g,
        [
          [0.07, 0.05, 0.02],
          [0.12, 0.1, 0.04],
          [0.14, 0.13, 0.05]
        ],
        [0.022, 0.014, 0.011],
        k,
        { seg: 5 }
      );
      pipe(
        g,
        crv(
          [
            [-0.07, 0.1, 0],
            [-0.05, 0.2, 0],
            [0.05, 0.2, 0],
            [0.07, 0.1, 0]
          ],
          5
        ),
        0.008,
        '#2a2018',
        { seg: 4 }
      );
    });
    for (let i = 0; i < 4; i++) {
      const x = r.f(-0.2, 0.2);
      ln(g, [x, 0.69, zF + 0.005], [x + 0.01, 0.69 - r.f(0.05, 0.16), zF + 0.005], 0.016, N, '#6b5028');
    }
  },
  linka(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#9fb0a4', '#b9ab84', '#8fa6b0', '#b58f6a']),
      P = (p: V3) => mx(worn(c, 0.07, { s, low: 0.22, rust: '#5a4a34' })(p), '#7d7050', 0.22 * nz2(p[0] * 2, p[1] * 2.5 + s)),
      w = 1.94,
      d = 0.52,
      z = Z0 + d / 2,
      zF = z + d / 2,
      N: V3 = [0, 0, 1],
      ho = o.broken ? r.int(0, 3) : -1;
    g.at(0, 0.08, z, g => g.box(w, 0.74, d, hx(dk(c, 0.75))));
    g.at(0, 0, z - 0.03, g => g.box(w - 0.06, 0.08, d - 0.08, '#1f1b18'));
    pn(g, [w / 2 + 0.002, 0.08, zF], [w / 2 + 0.002, 0.08, Z0], [w / 2 + 0.002, 0.82, Z0], [w / 2 + 0.002, 0.82, zF], 2, 3, P);
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + (i * w) / 4;
      if (i == ho) {
        q4(
          g,
          [x + 0.01, 0.1, zF + 0.003],
          [x + w / 4 - 0.01, 0.1, zF + 0.003],
          [x + w / 4 - 0.01, 0.8, zF + 0.003],
          [x + 0.01, 0.8, zF + 0.003],
          DARK,
          DARK,
          '#2a231c'
        );
        g.push()
          .t(x + 0.02, 0.1, zF)
          .ry(-1.2)
          .rz(-0.06)
          .t(w / 8, 0, 0);
        bb(g, w / 4 - 0.02, 0.7, 0.02, P, { b: 0.005 });
        g.pop();
      } else if (i == 3)
        for (let k = 0; k < 3; k++)
          door(g, x, x + w / 4, 0.1 + k * 0.236, 0.33 + k * 0.236, zF + 0.012, P, { knob: 0, bar: false, col: CHROME, ny: 1 });
      else door(g, x, x + w / 4, 0.1, 0.8, zF + 0.012, P, { knob: i % 2 ? -1 : 1, ky: 0.68, bar: true });
    }
    q4(g, [-w / 2, 0.09, zF + 0.001], [w / 2, 0.09, zF + 0.001], [w / 2, 0.82, zF + 0.001], [-w / 2, 0.82, zF + 0.001], '#2a261f');
    g.at(0, 0.82, z + 0.012, g => {
      bb(g, w + 0.01, 0.035, d + 0.03, '#8a8674', { b: 0.006, edge: '#5f5a4a', top: p => dk('#a39d86', 0.8 + 0.4 * nz(p[0] * 9 + s, p[2] * 9)) });
    }); // dřez
    g.at(-0.42, 0.857, z + 0.0, g => {
      q4(g, [-0.24, 0.001, 0.18], [0.24, 0.001, 0.18], [0.24, 0.001, -0.18], [-0.24, 0.001, -0.18], '#b9b6a6');
      q4(g, [-0.2, 0.003, 0.14], [0.2, 0.003, 0.14], [0.2, 0.003, -0.14], [-0.2, 0.003, -0.14], '#4f4c42', '#5f5c50', '#8f8b7a', '#7d7a6a');
      g.push()
        .t(0.05, 0.005, 0)
        .rx(-PI / 2);
      disc(g, 0.024, '#1a1714', { seg: 7 });
      g.pop();
      ln(g, [0, 0.0045, -0.12], [0.04, 0.0045, 0], 0.03, [0, 1, 0], '#7a4a24');
      pipe(
        g,
        crv(
          [
            [0, 0, -0.2],
            [0, 0.2, -0.2],
            [0, 0.25, -0.12],
            [0, 0.19, -0.05]
          ],
          7
        ),
        0.012,
        CHROME,
        { seg: 5 }
      );
      for (const x of [-0.07, 0.07])
        g.at(x, 0, -0.2, g => {
          g.cyl(0.01, 0.012, 0.05, hx(CHROME), { seg: 5 });
          g.at(0, 0.05, 0, g => g.box(0.05, 0.016, 0.016, x < 0 ? '#8f3a2e' : '#3f5f7a'));
        });
    });
    // kachlíky, horní skříňky
    tiles(
      g,
      16,
      4,
      (u, v) => [-w / 2 + u * w, 0.86 + v * 0.54, Z0 + 0.004],
      (i, k) =>
        (i * 7 + k * 3) % 13 == 0 ? '#7d9aa0' : (i + k * 5) % 11 == 4 && o.broken ? '#6b6250' : dk('#b9b5a2', 0.9 + ((i * 5 + k * 7) % 4) * 0.06),
      { j: 0.05 }
    );
    const D = 0.3,
      zc = Z0 + D / 2,
      zU = Z0 + D;
    g.at(0, 1.42, zc, g => g.box(w, 0.66, D, hx(dk(c, 0.8)), { top: hx(dk(c, 0.7)) }));
    pn(g, [w / 2 + 0.002, 1.42, zU], [w / 2 + 0.002, 1.42, Z0], [w / 2 + 0.002, 2.08, Z0], [w / 2 + 0.002, 2.08, zU], 1, 3, P);
    q4(g, [-w / 2, 1.425, zU + 0.001], [w / 2, 1.425, zU + 0.001], [w / 2, 2.075, zU + 0.001], [-w / 2, 2.075, zU + 0.001], '#2a261f');
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + (i * w) / 4;
      if (i == 2) {
        q4(
          g,
          [x + 0.01, 1.44, zU + 0.003],
          [x + w / 4 - 0.01, 1.44, zU + 0.003],
          [x + w / 4 - 0.01, 2.06, zU + 0.003],
          [x + 0.01, 2.06, zU + 0.003],
          '#1c1814',
          '#1c1814',
          '#332c22'
        );
        for (const y of [1.45, 1.76]) {
          q4(
            g,
            [x + 0.02, y, zU + 0.005],
            [x + w / 4 - 0.02, y, zU + 0.005],
            [x + w / 4 - 0.02, y + 0.015, zU + 0.005],
            [x + 0.02, y + 0.015, zU + 0.005],
            c
          );
          for (let k = 0; k < 4; k++) {
            const X = x + 0.08 + k * 0.105,
              h = r.f(0.09, 0.16),
              q = r.pick(['#b9b5a2', '#94402f', '#4f7088', '#a8894a']);
            q4(
              g,
              [X - 0.038, y + 0.015, zU + 0.006],
              [X + 0.038, y + 0.015, zU + 0.006],
              [X + 0.034, y + 0.015 + h, zU + 0.006],
              [X - 0.034, y + 0.015 + h, zU + 0.006],
              dk(q, 0.7),
              dk(q, 0.7),
              q
            );
          }
        }
      } else door(g, x, x + w / 4, 1.43, 2.07, zU + 0.012, P, { knob: i % 2 ? -1 : 1, ky: 1.52, bar: true });
    }
    const y = 0.857;
    g.at(0.2, y, z - 0.1, g => {
      lat(
        g,
        0,
        0,
        0,
        [
          [0.05, 0],
          [0.055, 0.1],
          [0.05, 0.13],
          [0.055, 0.135],
          [0, 0.15]
        ],
        '#4f7088',
        8
      );
      lat(
        g,
        0.14,
        0,
        0,
        [
          [0.04, 0],
          [0.045, 0.08],
          [0.04, 0.1],
          [0.045, 0.105],
          [0, 0.12]
        ],
        '#4f7088',
        8
      );
    });
    g.at(0.72, y, z + 0.02, g => {
      bb(g, 0.26, 0.02, 0.18, '#8a6238', { b: 0.005 });
      loaf(g, 0, 0.02, 0, 0.3);
    });
    plate(g, 0.44, y, z + 0.1, 0.09);
    plate(g, 0.44, y + 0.014, z + 0.1, 0.08, '#c5bfa8', '#94402f');
    lat(
      g,
      0.5,
      y,
      z - 0.15,
      [
        [0.03, 0],
        [0.034, 0.14],
        [0.014, 0.18],
        [0.014, 0.23],
        [0, 0.23]
      ],
      '#3f5a3c'
    );
  },
  kuch_stul(g, r, o) {
    const s = r.f(0, 40),
      c = podleP(o, r, ['#d8d2c4', '#cfd6d2'], ['#8f8468', '#7c7a68'], ['#b59a52', '#7d9aa0', '#a8543c', '#8fa07a']),
      M = worn(CHROME, 0.25, { s, low: 0.3 });
    g.push().t(0, 0, -0.13);
    for (const x of [-0.3, 0.3])
      for (const z of [-0.24, 0.24])
        pipe(
          g,
          [
            [x * 1.13, 0, z * 1.13],
            [x, 0.7, z]
          ],
          0.014,
          M,
          { seg: 5 }
        );
    g.at(0, 0.7, 0, g => {
      bb(g, 0.8, 0.035, 0.64, '#8f8c80', { b: 0.008, top: p => dk(mx(c, '#d0c8aa', 0.4 * nz(p[0] * 3 + s, p[2] * 3)), 1) });
      tiles(
        g,
        8,
        6,
        (u, v) => [(u - 0.5) * 0.76, 0.0365, (0.5 - v) * 0.6],
        (i, k) => dk(mx(c, '#cfc6a6', ((i * 3 + k * 5) % 7) / 9), 1),
        { j: 0.06 }
      );
    });
    const y = 0.738;
    g.at(-0.2, y, 0.08, g => {
      g.box(0.24, 0.012, 0.17, '#8a6238');
      loaf(g, 0.0, 0.012, 0, 0.2);
    });
    lat(
      g,
      0.15,
      y,
      -0.12,
      [
        [0.045, 0],
        [0.05, 0.11],
        [0.038, 0.135],
        [0.042, 0.16],
        [0, 0.162]
      ],
      r.pick(['#7a4a24', '#6b7a3a', '#8a2f26']),
      8
    );
    lat(
      g,
      0.22,
      y,
      0.1,
      [
        [0.03, 0],
        [0.035, 0.07],
        [0.029, 0.066],
        [0.026, 0.02],
        [0, 0.018]
      ],
      '#a83a2e',
      8
    );
    pipe(
      g,
      [
        [0.253, y + 0.055, 0.1],
        [0.275, y + 0.045, 0.1],
        [0.268, y + 0.02, 0.1],
        [0.25, y + 0.015, 0.1]
      ],
      0.005,
      '#a83a2e',
      { seg: 3 }
    );
    g.push()
      .t(0.04, y + 0.001, 0.2)
      .ry(0.4);
    g.box(0.2, 0.003, 0.13, '#b3ab90', { ao: 0 });
    g.pop();
    g.pop();
    g.push().t(r.f(-0.25, 0.25), 0, 0.3).ry(r.f(-0.2, 0.2));
    if (o.broken)
      g.t(0, 0.16, 0)
        .rx(PI / 2 - 0.1)
        .t(0, -0.2, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      pipe(
        g,
        [
          [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19],
          [Math.cos(a) * 0.13, 0.43, Math.sin(a) * 0.13]
        ],
        0.012,
        M,
        { seg: 4 }
      );
    }
    g.at(0, 0.42, 0, g => {
      bb(g, 0.32, 0.035, 0.32, dk(c, 0.9), { b: 0.01 });
    });
    g.pop();
  },
  vana(g, r, o) {
    const s = r.f(0, 40),
      P = enam(s, '#d0ccbd', 0.1),
      z = -0.08,
      a = 0.84,
      b = 0.37,
      H = 0.56,
      n = 20,
      se = (t: number, e = 0.55) => Math.sign(t) * Math.abs(t) ** e,
      ring = (u: number, kx: number, kz: number, sx = 0): V2 => {
        const q = -u * TAU;
        return [se(Math.cos(q)) * a * kx + sx, se(Math.sin(q)) * b * kz];
      };
    const L: [number, number, number, number][] = [
      [0.62, 0.55, 0.1, 0],
      [0.8, 0.78, 0.16, 0],
      [0.94, 0.92, 0.36, 0],
      [0.97, 0.95, 0.52, 0],
      [1.03, 1.05, 0.54, 0],
      [1.03, 1.05, 0.565, 0],
      [0.96, 0.93, 0.565, 0],
      [0.92, 0.87, 0.5, 0],
      [0.8, 0.74, 0.22, 0.02],
      [0.66, 0.56, 0.15, 0.03]
    ];
    g.push().t(0, 0, z);
    patch(
      g,
      n,
      L.length - 1,
      (u, v) => {
        const [kx, kz, y, sx] = L[Math.round(v * (L.length - 1))],
          [x, q] = ring(u, kx, kz, sx);
        return [x, y, q];
      },
      (p, u, v) => {
        const k = v * 9;
        return k > 6.5 ? mx(mx(P(p), '#a8a48c', 0.3), '#6b5a34', sst(0.45, 0.16, p[1]) * 0.75) : dk(P(p), 0.6 + p[1] * 0.8);
      },
      { wrap: true, j: 0.015 }
    );
    g.at(0.03, 0.152, 0, g => {
      patch(
        g,
        n,
        1,
        (u, v) => {
          const [x, q] = ring(u, 0.66 * (1 - v), 0.56 * (1 - v));
          return [x, 0.002, q];
        },
        (p, u, v) => mx('#5f5a3a', '#3f4030', v),
        { wrap: true }
      );
    });
    ln(g, [0.66, 0.5, -0.02], [0.6, 0.2, -0.02], 0.035, [-1, 0.2, 0], '#7a4a24');
    for (const x of [-0.55, 0.55])
      for (const q of [-0.2, 0.2])
        g.at(x, 0, q, g => {
          g.lathe(
            [
              [0.05, 0],
              [0.035, 0.04],
              [0.045, 0.12]
            ],
            '#4a463c',
            { seg: 6 }
          );
        });
    g.pop(); // baterie, sprcha, ručník
    g.push().t(0.62, 0.78, Z0);
    g.at(0, 0, 0.03, g => {
      pipe(
        g,
        [
          [-0.09, 0, 0],
          [0.09, 0, 0]
        ],
        0.022,
        CHROME,
        { seg: 6, cap: true }
      );
      pipe(
        g,
        crv(
          [
            [0, 0, 0],
            [0, -0.01, 0.12],
            [0, -0.06, 0.2],
            [0, -0.09, 0.21]
          ],
          5
        ),
        0.015,
        CHROME,
        { seg: 5 }
      );
      for (const x of [-0.12, 0.12])
        g.at(x, 0, 0.02, g => {
          g.push().rx(PI / 2);
          g.cyl(0.028, 0.02, 0.035, x < 0 ? '#8f3a2e' : '#3f5f7a', { seg: 6 });
          g.pop();
        });
      pipe(
        g,
        crv(
          [
            [0.02, 0.02, 0.0],
            [0.12, -0.2, 0.08],
            [0.05, 0.1, 0.05],
            [-0.05, 0.55, 0.02],
            [-0.08, 0.72, 0.04]
          ],
          9
        ),
        0.009,
        '#8f8f88',
        { seg: 4 }
      );
      g.push().t(-0.08, 0.74, 0.07).rx(-0.9);
      g.lathe(
        [
          [0.012, -0.09],
          [0.014, 0],
          [0.045, 0.025],
          [0.045, 0.035]
        ],
        hx(CHROME),
        { seg: 7 }
      );
      g.pop();
    });
    g.pop();
    const tw = r.pick(['#94503f', '#5b7a88', '#8a8f5a']);
    tiles(
      g,
      4,
      6,
      (u, v) => {
        const l = v * 0.62,
          x = -0.5 + u * 0.3;
        return l < 0.26 ? [x, 0.31 + l, z + 0.405] : l < 0.36 ? [x, 0.575, z + 0.395 - (l - 0.26) * 0.9] : [x, 0.575 - (l - 0.36), z + 0.3];
      },
      (i, k) => (k == 0 || k == 2 ? '#c5bfab' : tw),
      { j: 0.08 }
    );
    if (o.broken)
      for (let i = 0; i < 5; i++) {
        const x = r.f(-0.7, 0.7);
        ln(g, [x, 0.15, z + 0.345], [x + r.f(-0.1, 0.1), 0.5, z + 0.36], 0.01, [0, 0, 1], '#3a332a');
      }
  },
  zachod(g, r, o) {
    const s = r.f(0, 40),
      P = enam(s, '#d0ccbd', 0.06),
      z = -0.12,
      n = 14,
      R = (u: number, k: number, kz: number, dz = 0): V2 => {
        const a = -u * TAU;
        return [Math.cos(a) * 0.175 * k, Math.sin(a) * 0.235 * kz + dz];
      },
      L: [number, number, number, number][] = [
        [0.7, 0.8, 0, -0.03],
        [0.62, 0.7, 0.1, -0.04],
        [0.75, 0.72, 0.22, -0.02],
        [1, 0.98, 0.34, 0],
        [1.04, 1.02, 0.385, 0],
        [0.96, 0.96, 0.39, 0],
        [0.78, 0.8, 0.37, 0],
        [0.55, 0.55, 0.24, -0.01],
        [0.3, 0.3, 0.17, -0.03]
      ];
    g.push().t(0, 0, z);
    patch(
      g,
      n,
      L.length - 1,
      (u, v) => {
        const [k, kz, y, dz] = L[Math.round(v * 8)],
          [x, q] = R(u, k, kz, dz);
        return [x, y, q];
      },
      (p, u, v) => (v > 0.8 ? mx(P(p), '#7a5a2c', 0.6) : dk(P(p), 0.68 + p[1] * 0.75)),
      { wrap: true }
    );
    g.at(0, 0.172, -0.03, g => {
      g.push().rx(-PI / 2);
      disc(g, 0.055, '#3a3a2c', { seg: 8, ry: 0.07 });
      g.pop();
    });
    if (!o.broken) {
      patch(
        g,
        n,
        3,
        (u, v) => {
          const [k, y] = [
              [1.08, 0.395],
              [1.08, 0.415],
              [0.74, 0.418],
              [0.72, 0.395]
            ][Math.round(v * 3)],
            [x, q] = R(u, k, k * 0.98);
          return [x, y, q];
        },
        wood('#6b4224', s, 0, 0.3),
        { wrap: true }
      );
    }
    g.push().t(0, 0.4, -0.235).rx(-0.2);
    ext(g, arc(0, 0.2, 0.185, 0, TAU, 12).slice(0, -1), 0.018, wood('#744a28', s, 1, 0.3), '#3f2614');
    g.pop();
    g.at(0, 0, -0.27, g => bb(g, 0.2, 0.3, 0.14, P, { b: 0.02 }));
    g.pop();
    pipe(
      g,
      crv(
        [
          [0, 0.28, Z0 + 0.1],
          [0, 0.4, Z0 + 0.05],
          [0, 0.9, Z0 + 0.045],
          [0, 1.6, Z0 + 0.045]
        ],
        6
      ),
      0.022,
      worn('#b5b09c', 0.3, { s }),
      { seg: 6 }
    );
    g.at(0, 1.58, Z0 + 0.11, g => {
      rb(g, 0.44, 0.32, 0.2, 0.03, worn('#b9b5a4', 0.3, { s }), { t: 0.02, n: 2, m: 1, rows: 2 });
      g.at(0, 0.32, 0, g => bb(g, 0.46, 0.025, 0.22, '#a8a492', { b: 0.006 }));
    });
    g.at(0.17, 0, Z0 + 0.22, g => {
      pipe(
        g,
        [
          [0, 1.68, -0.02],
          [0.02, 1.68, 0.04]
        ],
        0.008,
        STEEL,
        { seg: 3 }
      );
      pipe(
        g,
        [
          [0.02, 1.68, 0.04],
          [0.025, 1.4, 0.045],
          [0.02, 1.08, 0.04]
        ],
        0.005,
        '#7d7a6c',
        { seg: 3 }
      );
      g.at(0.02, 0.98, 0.04, g =>
        g.lathe(
          [
            [0.008, 0],
            [0.022, 0.02],
            [0.018, 0.09],
            [0.006, 0.105]
          ],
          '#c9c4b0',
          { seg: 6 }
        )
      );
    });
    for (let i = 0; i < 4; i++)
      (g
        .push()
        .t(0.33 + r.f(-0.008, 0.008), 0.72, Z0 + 0.012 + i * 0.004)
        .rz(r.f(-0.06, 0.06)),
        q4(g, [-0.055, -0.15, 0], [0.055, -0.15, 0], [0.055, 0, 0], [-0.055, 0, 0], r.pick(['#b3ab90', '#a59d82', '#bdb59a'])),
        ln(g, [-0.04, -0.05, 0.001], [0.03, -0.05, 0.001], 0.01, [0, 0, 1], '#5a5548'),
        ln(g, [-0.04, -0.09, 0.001], [0.04, -0.09, 0.001], 0.01, [0, 0, 1], '#5a5548'),
        g.pop());
    g.at(-0.32, 0, Z0 + 0.13, g => {
      g.lathe(
        [
          [0.045, 0],
          [0.06, 0.13],
          [0.052, 0.13],
          [0.04, 0.03]
        ],
        '#4a6a7a',
        { seg: 7 },
        false
      );
      pipe(
        g,
        [
          [0, 0.03, 0],
          [0.02, 0.38, -0.03]
        ],
        0.01,
        '#8a6238',
        { seg: 4 }
      );
    });
  },
  pracka(g, r, o) {
    const s = r.f(0, 40),
      P = enam(s, '#ccc8b8', 0.14),
      w = 0.6,
      d = 0.5,
      z = Z0 + 0.02 + d / 2,
      zF = z + d / 2,
      H = 0.84,
      N: V3 = [0, 0, 1];
    g.at(0, 0.03, z, g => rb(g, w, H - 0.03, d, 0.035, P, { t: 0.025, n: 2, m: 1, rows: 4, ao: 0.3 }));
    for (const x of [-0.24, 0.24]) g.at(x, 0, zF - 0.08, g => g.box(0.05, 0.04, 0.05, '#1f1c19'));
    q4(g, [-0.27, 0.69, zF + 0.002], [0.27, 0.69, zF + 0.002], [0.27, 0.8, zF + 0.002], [-0.27, 0.8, zF + 0.002], '#7d8f94', '#7d8f94', '#94a5a8');
    for (const [x, q] of [
      [-0.2, 0.032],
      [0.12, 0.022],
      [0.2, 0.022]
    ])
      (g.push().t(x, 0.745, zF + 0.003),
        g.push().rx(PI / 2),
        g.cyl(q * 0.8, q, 0.026, '#d0cbb8', { seg: 9 }),
        g.pop(),
        ln(g, [0, 0, 0.028], [0, q * 0.8, 0.028], 0.007, N, '#2a2622'),
        g.pop());
    g.push().t(-0.03, 0.728, zF + 0.004);
    txt(g, 'ВЯТКА', 0.034, '#a8342a', { t: 0.008 });
    g.pop();
    g.push().t(0, 0.38, zF + 0.002);
    const c = 16,
      ringq = (R0: number, R1: number, z0: number, z1: number, q: CF) =>
        patch(
          g,
          c,
          1,
          (u, v) => {
            const a = u * TAU,
              R = lp(R0, R1, v);
            return [Math.cos(a) * R, Math.sin(a) * R, lp(z0, z1, v)];
          },
          q,
          { wrap: true }
        );
    ringq(0.205, 0.185, 0.0, 0.035, '#7d7d76');
    ringq(0.185, 0.15, 0.035, 0.03, p => mx('#8f8f88', '#c5c5bb', sst(-0.1, 0.2, p[1] - p[0])));
    if (o.broken) {
      disc(g.push().t(0, 0, 0.004), 0.16, '#0d0b0a', { seg: 12 });
      g.pop();
      g.push().t(0.2, 0, 0.02).ry(1.9).t(0.18, 0, 0);
      ringq(0.19, 0.15, 0.0, 0.02, '#8f8f88');
      disc(g, 0.15, '#39464a', { seg: 12 });
      g.pop();
    } else {
      patch(
        g,
        c,
        3,
        (u, v) => {
          const a = u * TAU,
            R = 0.15 * (1 - v);
          return [Math.cos(a) * R, Math.sin(a) * R, 0.03 + 0.03 * Math.sin((v * PI) / 2)];
        },
        p => mx(mx('#1a2022', '#3a4648', sst(-0.12, 0.15, p[1])), '#aab8b8', sst(0.075, 0.02, Math.hypot(p[0] + 0.06, p[1] - 0.07)) * 0.8),
        { wrap: true }
      );
      for (let i = 0; i < 4; i++)
        g.at(-0.06 + i * 0.04, -0.06, 0.05, g => {
          g.s(1, 1, 0.2);
          blob(g, 0.04, 0.035, 0.03, r.pick(['#94503f', '#5b7a88', '#b5ab90']), { seg: 5, n: 3, amp: 0.3, s: i });
        });
    }
    g.pop();
    pipe(
      g,
      crv(
        [
          [0.26, 0.2, Z0 + 0.04],
          [0.36, 0.25, Z0 + 0.05],
          [0.38, 0.7, Z0 + 0.04],
          [0.36, 0.9, Z0 + 0.03]
        ],
        6
      ),
      0.016,
      '#6b6860',
      { seg: 5 }
    );
    g.at(-0.05, H, z, g => {
      g.lathe(
        [
          [0.13, 0],
          [0.19, 0.12],
          [0.2, 0.12],
          [0.2, 0.135],
          [0.17, 0.12]
        ],
        r.seed % 2 ? '#4f7088' : '#a8542f',
        { seg: 12 },
        false
      );
      g.at(0, 0.1, 0, g => {
        for (let i = 0; i < 4; i++)
          g.at(r.f(-0.08, 0.08), 0.01, r.f(-0.08, 0.08), g =>
            blob(g, 0.09, 0.055, 0.075, r.pick(['#b9b29a', '#94503f', '#6b7d8a', '#a8a07a']), { seg: 6, n: 3, amp: 0.45, s: s + i })
          );
      });
    });
    g.at(0.22, H, z + 0.12, g => bb(g, 0.08, 0.03, 0.05, '#8f7d4a', { b: 0.01 }));
  },
  umyvadlo(g, r, o) {
    const s = r.f(0, 40),
      P = enam(s, '#d0ccbd', 0.08),
      z = Z0 + 0.22,
      n = 14,
      L: [number, number][] = [
        [0.1, 0.6],
        [0.2, 0.68],
        [0.27, 0.8],
        [0.275, 0.835],
        [0.24, 0.84],
        [0.2, 0.78],
        [0.1, 0.72],
        [0, 0.715]
      ];
    g.push().t(0, 0, z);
    patch(
      g,
      n,
      L.length - 1,
      (u, v) => {
        const [R, y] = L[Math.round(v * 7)],
          a = -u * TAU,
          zz = Math.sin(a) * R * 0.78;
        return [Math.cos(a) * R, y, Math.max(-0.21, zz)];
      },
      (p, u, v) => (v > 0.72 ? mx(P(p), '#6b5a34', 0.35 * v) : dk(P(p), 0.4 + p[1] * 0.75)),
      { wrap: true }
    );
    if (o.broken) {
      pipe(
        g,
        crv(
          [
            [0, 0.62, 0],
            [0, 0.4, 0.02],
            [0.05, 0.33, 0],
            [0.08, 0.42, -0.06],
            [0.05, 0.42, -0.2]
          ],
          8
        ),
        0.02,
        worn('#8f8c80', 0.4, { s }),
        { seg: 5 }
      );
    } else
      g.lathe(
        [
          [0.13, 0],
          [0.1, 0.05],
          [0.075, 0.35],
          [0.1, 0.62]
        ],
        hx('#bfbaa8'),
        { seg: 9, ao: 0.4 },
        false
      );
    g.at(0, 0.84, -0.17, g => {
      pipe(
        g,
        crv(
          [
            [0, 0, 0],
            [0, 0.1, 0.01],
            [0, 0.13, 0.07],
            [0, 0.1, 0.11]
          ],
          5
        ),
        0.013,
        CHROME,
        { seg: 5 }
      );
      for (const x of [-0.09, 0.09])
        g.at(x, 0, 0, g => {
          g.cyl(0.011, 0.014, 0.045, hx(CHROME), { seg: 5 });
          g.at(0, 0.045, 0, g =>
            g.lathe(
              [
                [0.022, 0],
                [0.024, 0.02],
                [0, 0.024]
              ],
              x < 0 ? '#8f3a2e' : '#3f5f7a',
              { seg: 6 },
              false
            )
          );
        });
    });
    ln(g, [0.0, 0.8, -0.13], [0, 0.73, -0.06], 0.025, [0, 0.8, 0.6], '#7a4a24');
    g.pop();
    g.at(0, 1.2, Z0 + 0.07, g => {
      bb(g, 0.52, 0.02, 0.13, '#a9b5b0', { b: 0.004 });
      for (const x of [-0.2, 0.2]) g.at(x, -0.05, -0.04, g => g.box(0.015, 0.05, 0.05, hx(CHROME)));
      lat(
        g,
        -0.17,
        0.02,
        0,
        [
          [0.028, 0],
          [0.032, 0.09],
          [0.026, 0.085],
          [0.022, 0.01],
          [0, 0.01]
        ],
        '#9fb3b0',
        7
      );
      for (const [a, c] of [
        [0.25, '#a8342a'],
        [-0.2, '#3f6a8a']
      ] as [number, string][])
        pipe(
          g,
          [
            [-0.17, 0.035, 0],
            [-0.17 + a * 0.2, 0.17, a * 0.05]
          ],
          0.005,
          c,
          { seg: 3 }
        );
      g.at(0.0, 0.02, 0, g => bb(g, 0.13, 0.03, 0.04, '#a8342a', { b: 0.008 }));
      lat(
        g,
        0.17,
        0.02,
        0,
        [
          [0.03, 0],
          [0.03, 0.06],
          [0.012, 0.08],
          [0.014, 0.1],
          [0, 0.102]
        ],
        '#6b7a4a',
        6
      );
    });
    g.at(0, 1.3, Z0 + 0.012, g => {
      bb(g, 0.46, 0.5, 0.016, '#8a6a42', { b: 0.005 });
      patch(
        g,
        4,
        5,
        (u, v) => [(u - 0.5) * 0.41, 0.025 + v * 0.45, 0.011],
        (p, u, v) =>
          mx(mx('#46565a', '#b0bebc', sst(0.15, 0.95, v * 0.7 + u * 0.45 - 0.1)), '#5f5a48', sst(0.6, 0.8, nz2(p[0] * 8 + s, p[1] * 7)) * 0.8),
        { flat: true }
      );
      if (o.broken || r.ch(0.4))
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + s;
          ln(g, [-0.05, 0.3, 0.013], [-0.05 + Math.cos(a) * 0.15, 0.3 + Math.sin(a) * 0.17, 0.013], 0.006, [0, 0, 1], '#d5dcda');
        }
    });
    const tw = r.pick(['#94503f', '#5b7a88', '#8a8f5a']);
    g.at(0.38, 0.78, Z0 + 0.03, g => {
      tiles(
        g,
        3,
        7,
        (u, v) => [(u - 0.5) * 0.16 * (0.5 + 0.5 * Math.min(1, (1 - v) * 3)), v * 0.52, 0.02 + 0.012 * Math.sin(u * 9)],
        (i, k) => (k == 1 || k == 2 ? '#c5bfab' : tw),
        { j: 0.08 }
      );
      g.at(0, 0.51, -0.01, g => g.box(0.02, 0.03, 0.04, hx(CHROME)));
    });
  },
  // ——— sklad a chodba ———
  bedna(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#4b5634', '#535a38', '#465238']),
      P = (p: V3) => mx(worn(c, 0.14, { s, rust: '#7a5c38', low: 0.2 })(p), '#7d6a48', 0.25 * sst(0.6, 0.85, nz2(p[0] * 9 + s, p[1] * 3, p[2] * 9))),
      w = 0.88,
      d = 0.48,
      H = 0.4;
    g.push().ry(r.f(-0.12, 0.12));
    for (const x of [-0.3, 0.3]) g.at(x, 0, 0, g => g.box(0.07, 0.035, d, hx(dk(c, 0.6))));
    for (let i = 0; i < 2; i++) for (const q of [-1, 1]) g.at(0, 0.035 + i * 0.155, q * (d / 2 - 0.012), g => bb(g, w, 0.15, 0.024, P, { b: 0.006 }));
    for (const x of [-w / 2 + 0.012, w / 2 - 0.012]) g.at(x, 0.035, 0, g => bb(g, 0.024, 0.305, d - 0.05, P, { b: 0.006 }));
    const lid = (g: GB) => {
      for (let i = 0; i < 3; i++) g.at(0, 0, ((i - 1) * d) / 3, g => bb(g, w + 0.03, 0.03, d / 3 - 0.006, P, { b: 0.006, bottom: o.broken }));
      for (const x of [-0.3, 0.3]) g.at(x, 0.03, 0, g => bb(g, 0.07, 0.016, d, dk(c, 0.85), { b: 0.005 }));
    };
    if (o.broken) {
      q4(
        g,
        [-w / 2 + 0.02, 0.2, d / 2 - 0.02],
        [w / 2 - 0.02, 0.2, d / 2 - 0.02],
        [w / 2 - 0.02, 0.2, -d / 2 + 0.02],
        [-w / 2 + 0.02, 0.2, -d / 2 + 0.02],
        '#8a7444',
        '#6b5a34'
      );
      for (let i = 0; i < 14; i++) {
        const x = r.f(-0.38, 0.38),
          z = r.f(-0.18, 0.18),
          a = r() * TAU;
        ln(
          g,
          [x, 0.21 + r() * 0.02, z],
          [x + Math.cos(a) * 0.12, 0.215 + r() * 0.03, z + Math.sin(a) * 0.12],
          0.012,
          [0, 1, 0],
          r.pick(['#a8905a', '#8f7a48', '#b9a26a'])
        );
      }
      g.push()
        .t(0, 0.34, -d / 2)
        .rx(-1.85)
        .t(0, 0, d / 2);
      lid(g);
      g.pop();
    } else g.at(0, 0.345, 0, lid);
    for (const x of [-0.24, 0.24])
      g.at(x, 0.3, d / 2 + 0.003, g => {
        g.box(0.05, 0.085, 0.012, '#4a4a42', { ao: 0 });
        g.at(0, 0.02, 0.012, g => g.box(0.03, 0.03, 0.008, '#2a2a24', { ao: 0 }));
      });
    for (const x of [-1, 1]) {
      pipe(
        g,
        crv(
          [
            [x * (w / 2 + 0.004), 0.24, -0.09],
            [x * (w / 2 + 0.03), 0.15, -0.07],
            [x * (w / 2 + 0.035), 0.14, 0.07],
            [x * (w / 2 + 0.004), 0.24, 0.09]
          ],
          6
        ),
        0.011,
        '#8f7d54',
        { seg: 4 }
      );
      for (const q of [-1, 1])
        for (const y of [0.04, 0.27]) g.at(x * (w / 2 - 0.03), y, q * (d / 2 + 0.001), g => g.box(0.065, 0.06, 0.008, '#3a3c32', { ao: 0 }));
    }
    g.push().t(0, 0.12, d / 2 + 0.004);
    txt(g, r.pick(['7-62', '5-45', '12-7']), 0.085, '#b5b08e', { t: 0.016 });
    g.pop();
    if (!o.broken)
      (g
        .push()
        .t(0, 0.378, 0.02)
        .rx(-PI / 2),
        txt(g, r.pick(['МЧС', 'ГСВГ', 'СССР']), 0.1, '#b5b08e', { t: 0.018 }),
        g.pop());
    g.pop();
  },
  krabice(g, r, o) {
    const s = r.f(0, 40),
      K = (c: Cl) => (p: V3) => dk(mx(c, '#5f4628', 0.5 * sst(0.5, 0.8, nz2(p[0] * 5 + s, p[1] * 5, p[2] * 5))), 0.9 + 0.2 * nz(p[1] * 9, p[0] * 9)),
      cs = ['#a07c4e', '#94714a', '#aa8a5c'],
      box = (w: number, h: number, d: number, open: boolean, t = '') => {
        bb(g, w, h, d, K(r.pick(cs)), { b: 0.006, edge: '#b99a6a' });
        if (open) {
          q4(
            g,
            [-w / 2 + 0.015, h + 0.002, d / 2 - 0.015],
            [w / 2 - 0.015, h + 0.002, d / 2 - 0.015],
            [w / 2 - 0.015, h + 0.002, -d / 2 + 0.015],
            [-w / 2 + 0.015, h + 0.002, -d / 2 + 0.015],
            '#241a10'
          );
          for (const q of [-1, 1]) {
            const a = r.f(0.3, 0.9);
            pn(
              g
                .push()
                .t(0, h, (q * d) / 2)
                .ry(q < 0 ? PI : 0)
                .rx(a),
              [-w / 2, 0, 0],
              [w / 2, 0, 0],
              [w / 2, 0.0, 0.0],
              [-w / 2, 0, 0],
              1,
              1,
              '#a07c4e'
            );
            patch(g, 1, 1, (u, v) => [(u - 0.5) * w, v * d * 0.42, 0], K('#b08d5e'), { both: true, flat: true });
            g.pop();
          }
          for (let i = 0; i < 4; i++)
            g.at(r.f(-w * 0.28, w * 0.28), h - 0.06, r.f(-d * 0.2, d * 0.2), g => {
              const k = r.int(0, 2);
              k == 0
                ? lat(
                    g,
                    0,
                    0,
                    0,
                    [
                      [0.03, 0],
                      [0.033, 0.13],
                      [0.013, 0.17],
                      [0.013, 0.21],
                      [0, 0.212]
                    ],
                    '#3f5a3c'
                  )
                : k == 1
                  ? blob(g, 0.07, 0.09, 0.06, r.pick(['#8a4a3a', '#5a6a72', '#b5ab90']), { seg: 6, n: 4, amp: 0.4, s: i })
                  : bb(g, 0.05, 0.16, 0.14, r.pick(['#7a3228', '#3f5a48', '#8a6a3a']), { b: 0.005 });
            });
        } else {
          ln(g, [0, h + 0.003, d / 2], [0, h + 0.003, -d / 2], 0.05, [0, 1, 0], '#7d5f3a');
          ln(g, [0, h * 0.72, d / 2 + 0.003], [0, h, d / 2 + 0.003], 0.05, [0, 0, 1], '#7d5f3a');
        }
        if (t) (g.push().t(0, h * 0.28, d / 2 + 0.004), txt(g, t, h * 0.24, '#4a3420', { t: h * 0.045 }), g.pop());
      };
    g.push().ry(r.f(-0.15, 0.15));
    g.push().t(-0.18, 0, -0.16);
    box(0.52, 0.36, 0.42, false, r.pick(['ЧАЙ', 'СОЛЬ', 'МЫЛО']));
    g.at(0.04, 0.36, 0.0, g => {
      g.ry(r.f(-0.35, 0.35));
      box(0.4, 0.27, 0.34, true);
    });
    g.pop();
    g.push().t(0.24, 0, 0.16).ry(r.f(0.2, 0.6));
    if (o.broken) {
      g.s(1, 0.7, 1);
    }
    box(0.36, 0.28, 0.32, r.ch(0.4));
    g.pop();
    g.pop();
  },
  trezor(g, r, o) {
    const s = r.f(0, 40),
      c = r.pick(['#4f5c56', '#5a5f58', '#4a5560']),
      P = worn(c, 0.2, { s, low: 0.25 }),
      w = 0.66,
      d = 0.56,
      z = Z0 + 0.02 + d / 2,
      zF = z + d / 2,
      H = 0.94,
      face = (g: GB) => {
        bb(g, 0.54, 0.74, 0.06, P, { b: 0.018, edge: dk(c, 1.6) });
        g.at(0, 0.06, 0.06, g => bb(g, 0.42, 0.62, 0.014, p => dk(P(p), 0.9), { b: 0.008, edge: dk(c, 1.4) }));
        g.push().t(-0.02, 0.4, 0.076);
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2 + 0.5;
          pipe(
            g,
            [
              [Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.045],
              [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.045]
            ],
            0.01,
            CHROME,
            { seg: 5 }
          );
          g.at(Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.045, g => blob(g, 0.017, 0.017, 0.017, '#2a2622', { seg: 6, n: 3 }));
        }
        g.push().rx(PI / 2);
        g.cyl(0.026, 0.04, 0.055, hx(CHROME), { seg: 9 });
        g.pop();
        g.pop();
        g.push().t(0.13, 0.44, 0.076);
        disc(g, 0.042, '#1c1916', { seg: 11 });
        g.push().rx(PI / 2);
        g.cyl(0.03, 0.034, 0.018, '#8a8a80', { seg: 11 });
        g.pop();
        g.pop();
        g.at(0.13, 0.27, 0.076, g => {
          g.box(0.035, 0.07, 0.006, hx(BRASS), { ao: 0 });
          g.at(0, 0.025, 0.006, g => g.box(0.01, 0.025, 0.002, '#0d0b0a', { ao: 0 }));
        });
      };
    g.at(0, 0.03, z, g => bb(g, w, H - 0.03, d, P, { b: 0.02, edge: dk(c, 1.5) }));
    for (const x of [-0.25, 0.25]) for (const q of [-0.2, 0.2]) g.at(x, 0, z + q, g => g.box(0.09, 0.03, 0.09, '#1f1c19'));
    q4(g, [-0.28, 0.1, zF + 0.002], [0.28, 0.1, zF + 0.002], [0.28, 0.88, zF + 0.002], [-0.28, 0.88, zF + 0.002], '#1a1714');
    if (o.broken) {
      q4(
        g,
        [-0.24, 0.14, zF + 0.004],
        [0.24, 0.14, zF + 0.004],
        [0.24, 0.84, zF + 0.004],
        [-0.24, 0.84, zF + 0.004],
        '#0c0b0a',
        '#0c0b0a',
        '#26231f'
      );
      for (const y of [0.36, 0.6])
        q4(g, [-0.24, y, zF + 0.006], [0.24, y, zF + 0.006], [0.24, y + 0.016, zF + 0.006], [-0.24, y + 0.016, zF + 0.006], '#6b6a60');
      for (let i = 0; i < 4; i++)
        g.at(r.f(-0.18, 0.15), i < 2 ? 0.376 : 0.616, zF - 0.02, g => g.box(0.09, r.f(0.03, 0.1), 0.05, r.pick(['#a59d82', '#6b7a4a', '#8a6a3c'])));
      g.push()
        .t(-0.29, 0.11, zF + 0.01)
        .ry(-1.5)
        .t(0.27, 0, 0);
      face(g);
      pn(g, [0.27, 0, -0.002], [-0.27, 0, -0.002], [-0.27, 0.74, -0.002], [0.27, 0.74, -0.002], 1, 1, dk(c, 0.5));
      g.pop();
      for (let i = 0; i < 4; i++)
        (g
          .push()
          .t(r.f(-0.3, 0.3), 0.004 + i * 0.002, zF + r.f(0.1, 0.26))
          .ry(r() * 6)
          .rx(-PI / 2),
          q4(g, [-0.09, -0.06, 0], [0.09, -0.06, 0], [0.09, 0.06, 0], [-0.09, 0.06, 0], r.pick(['#b3ab90', '#a59d82'])),
          g.pop());
    } else g.at(0, 0.12, zF, face);
    for (const y of [0.24, 0.7]) g.at(-0.29, y, zF + 0.03, g => g.cyl(0.018, 0.018, 0.1, hx(dk(c, 0.8)), { seg: 6 }));
    g.push().t(0, H, z);
    if (r.ch(0.7))
      g.at(-0.1, 0, 0, g => {
        for (let i = 0; i < 3; i++) g.at(r.f(-0.02, 0.02), i * 0.025, 0, g => g.box(0.22, 0.024, 0.3, r.pick(['#8f7a50', '#a59d82', '#6b5a3c'])));
      });
    lat(
      g,
      0.2,
      0,
      0.08,
      [
        [0.035, 0],
        [0.035, 0.05],
        [0.045, 0.055],
        [0, 0.06]
      ],
      '#2a2622',
      7
    );
    g.pop();
  },
  kamna(g, r, o) {
    const s = r.f(0, 40),
      hori = o.on !== false,
      P = worn('#33302b', 0.32, { s, low: 0.4 }),
      z = -0.12,
      zF = z + 0.2;
    q4(g, [-0.4, 0.006, 0.36], [0.4, 0.006, 0.36], [0.4, 0.006, Z0], [-0.4, 0.006, Z0], '#5a564c', '#5a564c', '#4a463e');
    for (const x of [-0.16, 0.16])
      for (const q of [-0.14, 0.14])
        pipe(
          g,
          [
            [x * 1.25, 0, z + q * 1.25],
            [x, 0.14, z + q]
          ],
          [0.016, 0.024],
          '#24211d',
          { seg: 5 }
        );
    g.at(0, 0.13, z, g => {
      rb(g, 0.44, 0.52, 0.38, 0.07, P, { n: 2, rows: 3, ao: 0.3 });
      for (const y of [0, 0.49]) g.at(0, y, 0, g => rb(g, 0.49, 0.035, 0.43, 0.08, '#2c2924', { n: 1 }));
      g.push()
        .t(-0.08, 0.5262, 0.06)
        .rx(-PI / 2);
      disc(g, 0.085, '#1c1916', { seg: 10 });
      g.pop();
    });
    // dvířka se slídou, popelník
    g.push().t(0, 0.13, zF);
    bb(g.push().t(0, 0.2, -0.012), 0.27, 0.23, 0.03, '#26231f', { b: 0.01 });
    g.pop();
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 2; k++)
        (g.push().t(-0.075 + i * 0.075, 0.235 + k * 0.085, 0.0195),
          q4(
            g,
            [-0.031, -0.0, 0],
            [0.031, 0, 0],
            [0.031, 0.07, 0],
            [-0.031, 0.07, 0],
            hori ? '#e8601c' : '#1d1916',
            hori ? '#f07a24' : '#26211c',
            hori ? '#f59a38' : '#2b2620',
            hori ? '#d8501a' : '#1a1613',
            hori ? 0.5 : -0.6
          ),
          g.pop());
    g.at(0.115, 0.3, 0.02, g => g.box(0.05, 0.016, 0.025, hx(BRASS)));
    bb(g.push().t(0, 0.075, -0.012), 0.25, 0.085, 0.026, '#26231f', { b: 0.008 });
    g.pop();
    for (let i = 0; i < 5; i++)
      q4(
        g,
        [-0.09 + i * 0.04, 0.095, 0.016],
        [-0.07 + i * 0.04, 0.095, 0.016],
        [-0.07 + i * 0.04, 0.14, 0.016],
        [-0.09 + i * 0.04, 0.14, 0.016],
        hori ? '#e8702a' : '#171412',
        hori ? '#e8702a' : '#171412',
        hori ? '#a83a14' : '#100e0c',
        hori ? '#a83a14' : '#100e0c',
        hori ? 0.45 : 0
      );
    g.pop();
    q4(g, [-0.18, 0.008, zF + 0.05], [0.18, 0.008, zF + 0.05], [0.14, 0.008, zF + 0.02], [-0.14, 0.008, zF + 0.02], '#4a3a2c');
    pipe(
      g,
      o.strop
        ? [0.66, 1.2, 1.8, 2.3, 2.79].map(y => [0.08, y, z - 0.06] as [number, number, number])
        : crv(
            [
              [0.08, 0.66, z - 0.06],
              [0.08, 1.5, z - 0.06],
              [0.08, 1.95, z - 0.06],
              [0.08, 2.12, z - 0.1],
              [0.08, 2.16, z - 0.22],
              [0.08, 2.16, Z0]
            ],
            9
          ),
      0.058,
      (p, t) => dk(P(p), 0.85 + 0.3 * nz(p[1] * 6, s)),
      { seg: 7 }
    );
    for (const y of [0.95, 1.45])
      g.at(0.08, y, z - 0.06, g =>
        g.lathe(
          [
            [0.062, 0],
            [0.066, 0.01],
            [0.062, 0.03]
          ],
          '#3f3b34',
          { seg: 8 },
          false
        )
      );
    // příruba tam, kde roura mizí: ve zdi, nebo ve stropě
    g.push();
    if (o.strop) g.t(0.08, 2.788, z - 0.06).rx(PI);
    else g.t(0.08, 2.16, Z0 + 0.012).rx(PI / 2);
    g.lathe(
      [
        [0.0, 0.0],
        [0.1, 0],
        [0.1, 0.012],
        [0.06, 0.014]
      ],
      '#6b665a',
      { seg: 9 },
      false
    );
    g.pop();
    g.at(-0.09, 0.656, z + 0.07, g => {
      const k = '#5a7078';
      g.lathe(
        [
          [0.075, 0],
          [0.085, 0.02],
          [0.075, 0.08],
          [0.035, 0.12],
          [0.012, 0.125],
          [0, 0.143]
        ],
        hx(k),
        { seg: 8 },
        false
      );
      pipe(
        g,
        [
          [0.06, 0.05, 0.02],
          [0.11, 0.1, 0.03]
        ],
        [0.018, 0.01],
        k,
        { seg: 4 }
      );
      pipe(
        g,
        crv(
          [
            [-0.06, 0.09, 0],
            [-0.04, 0.17, 0],
            [0.04, 0.17, 0],
            [0.06, 0.09, 0]
          ],
          5
        ),
        0.006,
        '#2a2018',
        { seg: 3 }
      );
    });
    g.push().t(0.36, 0, 0.16);
    g.lathe(
      [
        [0.09, 0],
        [0.12, 0.17],
        [0.11, 0.17],
        [0.09, 0.12],
        [0, 0.13]
      ],
      '#3a3a36',
      { seg: 9 },
      false
    );
    for (let i = 0; i < 4; i++)
      g.at(r.f(-0.05, 0.05), 0.13, r.f(-0.05, 0.05), g => blob(g, 0.04, 0.035, 0.04, '#1c1a19', { seg: 5, n: 2, amp: 0.3, s: i }));
    pipe(
      g,
      crv(
        [
          [-0.11, 0.16, 0],
          [-0.08, 0.28, 0],
          [0.08, 0.28, 0],
          [0.11, 0.16, 0]
        ],
        5
      ),
      0.005,
      STEEL,
      { seg: 3 }
    );
    g.pop();
    g.push().t(-0.34, 0.03, 0.12);
    for (let i = 0; i < 5; i++)
      (g
        .push()
        .t((i % 3) * 0.06 - 0.06, i > 2 ? 0.055 : 0, 0)
        .rx(PI / 2),
        pipe(
          g,
          [
            [0, -0.16, 0],
            [0, 0.16, 0]
          ],
          0.029,
          p => mx('#5f4a34', '#8a6e4a', nz(p[0] * 40, p[2] * 40, p[1] * 3)),
          { seg: 4, cap: true }
        ),
        g.pop());
    g.pop();
  },
  sut(g, r, o) {
    const s = r.f(0, 40),
      wp = r.pick([
        ['#a8955f', '#8a7748'],
        ['#8f9a7c', '#74805f'],
        ['#a87d68', '#8a6250'],
        ['#7d929a', '#647a84']
      ]),
      pl = ['#8f897a', '#a39d8c', '#6f695c', '#5a5448'],
      face = (p: V3) => dk(Math.floor((p[0] + 9) * 13) % 2 ? wp[0] : wp[1], 0.75 + 0.4 * nz2(p[0] * 5 + s, p[1] * 5));
    const Y = (x: number, z: number) => {
      const q = Math.hypot(x, z) / 0.47;
      return q > 1 ? 0 : 0.21 * (1 - q ** 1.5);
    };
    patch(
      g,
      15,
      5,
      (u, v) => {
        const a = -u * TAU,
          q = 1 - v,
          R = q * 0.48 * (1 + (nz(Math.cos(a) * 2 + s, Math.sin(a) * 2) - 0.5) * 0.42),
          x = Math.cos(a) * R,
          z = Math.sin(a) * R;
        return [x, v ? Y(x, z) + (nz(x * 15 + s, z * 15) - 0.45) * 0.1 * Math.min(1, v * 3) : 0, z];
      },
      p => dk(mx('#857f70', '#3f3a31', nz2(p[0] * 11 + s, p[2] * 11, p[1] * 9)), 0.6 + p[1] * 2.4),
      { wrap: true, flat: true, j: 0.16 }
    );
    g.push().t(-0.1, 0.06, -0.2).ry(0.25).rx(-0.62).t(0, 0.2, 0);
    shard(g, r, 0.62, 0.46, 0.055, face, '#7d776a', 0);
    g.pop();
    g.push().t(0.2, 0.13, 0.14).ry(-0.7).rx(-1.32).rz(0.4);
    shard(g, r, 0.4, 0.3, 0.05, face, '#7d776a', 0);
    g.pop();
    const put = (q: number, k = 1): [number, number] => {
      const a = r() * TAU,
        R = Math.sqrt(r.f(q, 1)) * 0.46 * k;
      return [Math.cos(a) * R, Math.sin(a) * R];
    };
    for (let i = 0; i < 5; i++) {
      const [x, z] = put(0.1, 0.85);
      g.push()
        .t(x, Y(x, z) - 0.005, z)
        .ry(r() * 6)
        .rz(r.f(-0.4, 0.4));
      g.box(i == 4 ? 0.12 : 0.24, 0.062, 0.115, r.pick(['#7a4030', '#8a5038', '#6b3a2c']));
      g.pop();
    }
    for (let i = 0; i < 26; i++) {
      const [x, z] = put(0),
        k = r.f(0.045, 0.12) * (i < 7 ? 1.4 : 1);
      g.push()
        .t(x, Y(x, z) - k * 0.15, z)
        .ry(r() * TAU)
        .rz(r.f(-0.5, 0.5));
      chunk(g, k * 1.3, k * 0.7, k, dk(r.pick(pl), r.f(0.85, 1.2)), r);
      g.pop();
    }
    for (let i = 0; i < 3; i++) {
      g.push()
        .t(r.f(-0.1, 0.1), 0.16 + i * 0.035, r.f(0, 0.2))
        .ry(r.f(-0.9, 0.9) + (i ? 0 : 1.5))
        .rz(r.f(-0.2, 0.2));
      g.box(r.f(0.5, 0.74), 0.022, 0.045, i ? '#8a7048' : '#6f5638');
      g.pop();
    }
  },
  botnik(g, r, o) {
    const s = r.f(0, 40),
      W = wood('#7a4e2a', s, 0, 0.26),
      wc = (k: number) => hx(dk('#7a4e2a', k)),
      z = Z0 + 0.15;
    for (const x of [-0.4, 0.4]) g.at(x, 0, z, g => g.box(0.028, 0.44, 0.28, wc(1)));
    for (const y of [0.08, 0.25]) g.at(0, y, z, g => g.box(0.78, 0.02, 0.28, wc(0.9)));
    g.at(0, 0.43, z, g => bb(g, 0.86, 0.025, 0.3, W, { b: 0.006 }));
    q4(g, [-0.39, 0.02, Z0 + 0.012], [0.39, 0.02, Z0 + 0.012], [0.39, 0.43, Z0 + 0.012], [-0.39, 0.43, Z0 + 0.012], '#21160f');
    const toe = (x: number, y: number, zz: number, c: Cl, a = 0) => {
        g.push().t(x, y, zz).ry(a);
        blob(g, 0.041, 0.062, 0.115, (p: V3) => dk(c, p[1] < 0.012 ? 0.45 : 1), { seg: 5, n: 2, half: true });
        g.pop();
      },
      boot = (x: number, zz: number, a: number, k = 0) => {
        g.push().t(x, 0, zz).ry(a).rz(k);
        toe(0, 0, 0.02, '#2f2a26');
        g.at(0, 0.02, -0.055, g => g.cyl(0.042, 0.044, 0.27, '#2b2622', { seg: 7, top: '#0f0d0c' }));
        g.pop();
      },
      cs = ['#3a2f28', '#5a3d28', '#6f4530', '#3f4648', '#7a3830', '#8a7a5c'];
    for (const y of [0.1, 0.27])
      for (let i = 0; i < 3; i++)
        if (r.ch(0.68)) {
          const c = r.pick(cs),
            x = -0.3 + i * 0.25;
          toe(x, y, z + 0.03, c);
          toe(x + 0.09, y, z + 0.03, c, 0.12);
        }
    boot(-0.3, 0.08, 0.2);
    boot(-0.19, 0.12, -0.1, o.broken ? 1.3 : 0);
    const sl = r.pick(['#8a5438', '#5f7a52', '#94505f']);
    slipper(g, 0.08, 0.12, -0.15, sl);
    slipper(g, 0.2, 0.08, 0.3, sl);
    // věšák: prkno, háčky, police, kabáty, ušanka, klobouk
    g.at(0, 1.56, Z0 + 0.012, g => {
      g.box(0.9, 0.12, 0.022, wc(1.1));
      g.at(0, 0.12, 0.12, g => bb(g, 0.92, 0.022, 0.25, W, { b: 0.006 }));
    });
    const coat = (x: number, c: Cl, L: number, w: number) => {
      g.push().t(x, 1.6 - L, Z0 + 0.1);
      const Q = [1.05, 0.96, 0.9, 0.95, 0.72, 0.18],
        Y = [0, 0.32, 0.56, 0.78, 0.92, 1];
      patch(
        g,
        7,
        5,
        (u, v) => {
          const a = -u * TAU,
            i = Math.round(v * 5),
            k = Q[i];
          return [
            Math.cos(a) * w * k * (1 + 0.08 * Math.sin(a * 4 + s)),
            Y[i] * L,
            Math.sin(a) * 0.075 * k * (1 + 0.2 * Math.sin(a * 5 + x * 9)) + 0.01
          ];
        },
        (p, u, v) => dk(c, 0.6 + 0.5 * v + 0.2 * Math.sin(u * TAU * 4 + s)),
        { wrap: true }
      );
      for (const q of [-1, 1])
        pipe(
          g,
          [
            [q * w * 0.72, L * 0.88, 0.02],
            [q * w * 1.08, L * 0.58, 0.045],
            [q * w * 1.0, L * 0.34, 0.055]
          ],
          [0.045, 0.042, 0.038],
          dk(c, 0.85),
          { seg: 4 }
        );
      ln(g, [0.006, L * 0.12, 0.092], [0.006, L * 0.8, 0.086], 0.008, [0, 0, 1], dk(c, 0.4));
      for (let i = 0; i < 3; i++) kb(g, 0.028, L * (0.4 + i * 0.15), 0.088, 0.02, 0.02, 0.006, '#1f1a16');
      q4(
        g,
        [-w * 0.4, L * 0.79, 0.078],
        [w * 0.4, L * 0.79, 0.078],
        [w * 0.3, L * 0.95, 0.055],
        [-w * 0.3, L * 0.95, 0.055],
        dk(c, 0.7),
        dk(c, 0.7),
        dk(c, 1.5)
      );
      g.pop();
    };
    coat(-0.27, r.pick(['#5a5140', '#465045', '#6b5638']), 1.02, 0.155);
    coat(0.05, r.pick(['#8a4034', '#4f667c', '#96803f']), 0.78, 0.13);
    if (!o.broken) coat(0.32, r.pick(['#6b7052', '#4a4644', '#7a5c3c']), 0.92, 0.14);
    g.at(-0.18, 1.702, Z0 + 0.13, g => {
      blob(g, 0.11, 0.1, 0.12, '#5a4632', { seg: 8, n: 3, half: true });
      g.lathe(
        [
          [0.128, 0],
          [0.136, 0.05],
          [0.108, 0.075]
        ],
        '#8a7052',
        { seg: 9 },
        false
      );
      g.push().t(0, 0.05, 0.132);
      star(g, 0.024, '#b03a2c');
      g.pop();
    });
    g.at(0.2, 1.702, Z0 + 0.13, g =>
      g.lathe(
        [
          [0.155, 0],
          [0.155, 0.01],
          [0.085, 0.02],
          [0.08, 0.09],
          [0.0, 0.1]
        ],
        '#6b6552',
        { seg: 10 },
        false
      )
    );
  },
  // ——— základna ———
  ponk(g, r, o) {
    const s = r.f(0, 40),
      w = 1.86,
      d = 0.62,
      z = Z0 + d / 2,
      W = wood('#8a6a44', s, 0, 0.12),
      y = 0.84,
      wc = (k: number) => hx(dk('#75593a', k));
    for (const x of [-0.84, 0.84]) for (const q of [-0.24, 0.24]) g.at(x, 0, z + q, g => g.box(0.085, 0.77, 0.085, wc(r.f(0.9, 1.1))));
    g.at(0, 0.2, z, g => {
      for (let i = 0; i < 3; i++) g.at(0, 0, (i - 1) * 0.17, g => g.box(w - 0.16, 0.025, 0.16, wc(r.f(0.9, 1.2))));
    });
    for (let i = 0; i < 3; i++)
      g.at(0, 0.77, z + (i - 1) * 0.207, g =>
        bb(g, w, 0.07, 0.203, p => mx(W([p[0], p[1], p[2] + i]), SOOT, 0.6 * sst(0.58, 0.8, nz2(p[0] * 4 + s, i * 3))), { b: 0.01 })
      );
    g.at(0, 0.68, z + d / 2 - 0.03, g => g.box(w - 0.1, 0.09, 0.03, wc(1)));
    const V = worn('#4f7080', 0.25, { s }),
      J = '#a5a59a';
    g.push().t(-0.66, y, z + 0.17);
    g.box(0.18, 0.045, 0.17, hx(V([1, 1, 1])));
    g.at(0, 0.045, -0.03, g => bb(g, 0.11, 0.115, 0.12, V, { b: 0.015 }));
    g.at(0, 0.045, 0.1, g => bb(g, 0.13, 0.135, 0.055, V, { b: 0.015 }));
    for (const q of [0.035, 0.068]) g.at(0, 0.162, q, g => g.box(0.155, 0.04, 0.02, hx(J)));
    pipe(
      g,
      [
        [0, 0.08, 0.1],
        [0, 0.08, 0.22]
      ],
      0.018,
      J,
      { seg: 5 }
    );
    pipe(
      g,
      [
        [-0.1, 0.1, 0.21],
        [0.1, 0.06, 0.21]
      ],
      0.009,
      J,
      { seg: 3 }
    );
    g.pop();
    // tabule s nářadím: ploché siluety a jejich obkreslené stíny
    g.at(0, 1.0, Z0 + 0.012, g => {
      bb(g, w - 0.1, 0.74, 0.02, o => mx('#a08a5c', '#6f5c3a', 0.6 * nz2(o[0] * 3 + s, o[1] * 4)), { b: 0.004 });
      const st = '#c0c0b4',
        hd = '#8a4f28',
        f = (x: number, y: number, w: number, h: number, c: Cl, z = 0.03) =>
          q4(g, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], dk(c, 0.8), dk(c, 0.8), c),
        H = (x: number, y: number, fn: () => void, a = 0) => {
          g.push().t(x, y, 0).rz(a);
          fn();
          g.pop();
          kb(g, x, y + 0.02, 0.02, 0.012, 0.012, 0.02, '#1f1b17');
        };
      const miss = o.broken ? 0.55 : 0.08,
        M = () => !r.ch(miss);
      if (M())
        H(-0.76, 0.58, () => {
          f(0, -0.32, 0.028, 0.32, hd);
          f(0, -0.005, 0.13, 0.045, st, 0.034);
        });
      if (M())
        H(-0.6, 0.58, () => {
          f(0, -0.27, 0.024, 0.27, '#a8342a');
          f(0.02, 0, 0.11, 0.034, st, 0.034);
        });
      if (M())
        H(
          -0.32,
          0.5,
          () => {
            t3(g, [-0.2, -0.06, 0.032], [0.24, 0.03, 0.032], [-0.2, 0.07, 0.032], st);
            f(-0.25, -0.05, 0.1, 0.13, hd, 0.034);
          },
          -0.06
        );
      for (let i = 0; i < 6; i++) {
        const h = 0.25 - i * 0.026;
        if (M())
          H(0.0 + i * 0.056, 0.6, () => {
            f(0, -h, 0.017, h, st);
            f(0, -0.014, 0.034, 0.034, st, 0.032);
            f(0, -h - 0.014, 0.034, 0.034, st, 0.032);
          });
      }
      for (let i = 0; i < 4; i++)
        if (M())
          H(0.42 + i * 0.062, 0.56, () => {
            f(0, -0.09, 0.028, 0.105, ['#b03a2c', '#c0943a', '#4678a0', '#527a40'][i], 0.034);
            f(0, -0.23, 0.01, 0.14, st);
          });
      if (M())
        H(0.74, 0.55, () => {
          for (const q of [-1, 1]) {
            g.push().rz(q * 0.17);
            f(0, -0.22, 0.024, 0.2, '#b03a2c');
            g.pop();
          }
          f(0, -0.01, 0.045, 0.08, st, 0.034);
        });
      H(-0.72, 0.17, () =>
        pipe(
          g,
          Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * TAU) * 0.075, Math.sin((i / 10) * TAU) * 0.075 - 0.06, 0.034] as V3),
          0.015,
          '#26231f',
          { seg: 3 }
        )
      );
      if (M())
        H(-0.36, 0.2, () => {
          f(0.05, -0.13, 0.34, 0.03, st);
          f(-0.13, -0.17, 0.03, 0.1, hd, 0.034);
        });
      H(0.36, 0.2, () => {
        f(0, -0.12, 0.4, 0.12, '#8a7a50', 0.032);
        for (let i = 0; i < 5; i++) f(-0.15 + i * 0.075, -0.1, 0.05, 0.06, r.pick(['#a5a59a', '#7a4a2a', '#c0b080']), 0.036);
      });
    });
    lat(
      g,
      0.3,
      y,
      z - 0.14,
      [
        [0.04, 0],
        [0.042, 0.09],
        [0.034, 0.115],
        [0, 0.116]
      ],
      '#8f8a6a',
      5
    );
    lat(
      g,
      0.41,
      y,
      z - 0.12,
      [
        [0.04, 0],
        [0.042, 0.08],
        [0.036, 0.1],
        [0, 0.102]
      ],
      '#a5742f',
      5
    );
    g.at(0.62, y, z - 0.02, g => {
      bb(g, 0.34, 0.15, 0.18, worn('#b03a2c', 0.22, { s }), { b: 0.014 });
      pipe(
        g,
        [
          [-0.1, 0.15, 0],
          [-0.09, 0.2, 0],
          [0.09, 0.2, 0],
          [0.1, 0.15, 0]
        ],
        0.01,
        STEEL,
        { seg: 4 }
      );
      kb(g, 0, 0.08, 0.092, 0.05, 0.03, 0.008, CHROME);
    });
    g.push()
      .t(-0.14, y, z + 0.12)
      .ry(0.5);
    g.box(0.32, 0.018, 0.04, '#8a8a80');
    g.at(0.17, 0, 0, g => g.box(0.07, 0.024, 0.085, '#8a8a80'));
    g.pop();
    g.at(0.05, y, z - 0.08, g => {
      g.lathe(
        [
          [0.045, 0],
          [0.045, 0.07],
          [0.01, 0.12],
          [0.008, 0.16]
        ],
        '#5a7046',
        { seg: 6 }
      );
      pipe(
        g,
        [
          [0, 0.15, 0],
          [0.07, 0.2, 0.02]
        ],
        0.006,
        '#5a7046',
        { seg: 3 }
      );
    });
    for (let i = 0; i < 5; i++) {
      const X = r.f(-0.4, 0.5),
        q = z + r.f(-0.05, 0.25),
        a = r() * 6;
      ln(g, [X, y + 0.004, q], [X + Math.cos(a) * 0.035, y + 0.004, q + Math.sin(a) * 0.035], 0.012, [0, 1, 0], i % 2 ? '#c0a870' : '#a5a59a');
    }
    g.at(-0.45, 0.225, z, g => bb(g, 0.5, 0.26, 0.36, worn('#55623a', 0.12, { s }), { b: 0.012 }));
    g.at(0.12, 0.225, z, g =>
      g.lathe(
        [
          [0.1, 0],
          [0.13, 0.22],
          [0.12, 0.22],
          [0.1, 0.16],
          [0, 0.16]
        ],
        '#7d7c72',
        { seg: 9 },
        false
      )
    );
    g.push()
      .t(0.54, 0.285, z)
      .rx(-PI / 2);
    pipe(
      g,
      Array.from({ length: 13 }, (_, i) => [Math.cos((i / 10) * TAU) * 0.15, Math.sin((i / 10) * TAU) * 0.15, 0] as V3).slice(0, 11),
      0.055,
      '#24211e',
      { seg: 5 }
    );
    g.pop();
  },
  lekar(g, r, o) {
    const s = r.f(0, 40),
      P = enam(s, '#ccc9ba', 0.1),
      z = Z0 + 0.17,
      x0 = -0.62,
      w = 0.64,
      H = 1.68,
      zF = z + 0.165;
    g.push().t(x0, 0, 0);
    for (const x of [-0.28, 0.28]) for (const q of [-0.12, 0.12]) g.at(x, 0, z + q, g => g.box(0.03, 0.14, 0.03, '#8f8c80'));
    g.at(0, 0.14, z, g => bb(g, w, H - 0.14, 0.33, P, { b: 0.01 }));
    q4(g, [-0.29, 0.72, zF + 0.002], [0.29, 0.72, zF + 0.002], [0.29, 1.62, zF + 0.002], [-0.29, 1.62, zF + 0.002], '#39433f', '#39433f', '#66736c');
    for (const y of [0.74, 1.02, 1.32]) {
      q4(g, [-0.28, y, zF + 0.004], [0.28, y, zF + 0.004], [0.28, y + 0.014, zF + 0.004], [-0.28, y + 0.014, zF + 0.004], '#a8a898');
      let x = -0.24;
      while (x < 0.24) {
        const q = r.pick(['#7a4a24', '#5b7a88', '#b9b5a2', '#8f3a2e', '#6b7a4a']),
          h = r.f(0.08, 0.19),
          b = r.f(0.02, 0.035);
        if (r.ch(0.85)) {
          q4(
            g,
            [x - b, y + 0.014, zF + 0.005],
            [x + b, y + 0.014, zF + 0.005],
            [x + b, y + 0.014 + h * 0.75, zF + 0.005],
            [x - b, y + 0.014 + h * 0.75, zF + 0.005],
            dk(q, 0.75),
            dk(q, 0.75),
            q
          );
          q4(
            g,
            [x - b * 0.45, y + 0.014 + h * 0.75, zF + 0.005],
            [x + b * 0.45, y + 0.014 + h * 0.75, zF + 0.005],
            [x + b * 0.45, y + 0.014 + h, zF + 0.005],
            [x - b * 0.45, y + 0.014 + h, zF + 0.005],
            dk(q, 1.1)
          );
        }
        x += b * 2 + 0.022;
      }
    }
    for (const x of [-0.29, -0.004, 0.28]) g.at(x, 0.71, zF + 0.003, g => g.box(0.02, 0.92, 0.012, hx(ENAMEL), { ao: 0 }));
    for (const y of [0.7, 1.61]) g.at(0, y, zF + 0.003, g => g.box(0.6, 0.02, 0.012, hx(ENAMEL), { ao: 0 }));
    door(g, -0.3, 0, 0.18, 0.69, zF + 0.004, P, { knob: 1, col: CHROME });
    door(g, 0, 0.3, 0.18, 0.69, zF + 0.004, P, { knob: -1, col: CHROME });
    for (const [a, b, c, d] of [
      [-0.02, 0.44, 0.02, 0.58],
      [-0.07, 0.49, 0.07, 0.53]
    ])
      q4(g, [a, b, zF + 0.014], [c, b, zF + 0.014], [c, d, zF + 0.014], [a, d, zF + 0.014], '#a8322a');
    g.at(-0.1, H, z, g => {
      bb(g, 0.3, 0.17, 0.2, '#c5c0ae', { b: 0.012 });
      g.at(0, 0.05, 0.102, g => {
        g.box(0.08, 0.026, 0.004, '#a8322a', { ao: 0 });
        g.at(0, -0.027, 0, g => g.box(0.026, 0.08, 0.004, '#a8322a', { ao: 0 }));
      });
    });
    lat(
      g,
      0.2,
      H,
      z,
      [
        [0.04, 0],
        [0.045, 0.1],
        [0.02, 0.14],
        [0.022, 0.18],
        [0, 0.18]
      ],
      '#7a4a24',
      7
    );
    g.pop();
    // lehátko
    const lx = 0.36,
      lz = -0.1;
    for (const x of [-0.52, 0.52])
      for (const q of [-0.24, 0.24])
        pipe(
          g,
          [
            [lx + x, 0, lz + q],
            [lx + x, 0.5, lz + q]
          ],
          0.015,
          ENAMEL,
          { seg: 5 }
        );
    for (const q of [-0.24, 0.24]) g.at(lx, 0.47, lz + q, g => g.box(1.1, 0.03, 0.03, hx(ENAMEL)));
    g.push().t(lx, 0.5, lz);
    pad(g, 1.16, 0.08, 0.56, 6, () => '#6b4632', { r: 0.035, puff: 0.008, s, top: 1 });
    g.t(-0.4, 0.08, 0).rz(0.3);
    pad(g, 0.34, 0.09, 0.5, 3, () => '#6b4632', { r: 0.035, puff: 0.012, s, top: 1 });
    g.pop();
    tiles(
      g,
      5,
      7,
      (u, v) => {
        const l = v * 0.86,
          x = lx - 0.12 + u * 0.62;
        return l < 0.16
          ? [x + 0.02 * Math.sin(l * 20), 0.43 + l, lz + 0.292]
          : l < 0.72
            ? [x, 0.594, lz + 0.28 - (l - 0.16)]
            : [x, 0.594 - (l - 0.72), lz - 0.285];
      },
      () => '#c2bdab',
      { j: 0.05 }
    );
    if (r.ch(0.7) || o.broken)
      for (let i = 0; i < 3; i++)
        (g
          .push()
          .t(lx + r.f(0, 0.4), 0.598, lz + r.f(-0.15, 0.15))
          .rx(-PI / 2),
          disc(g, r.f(0.02, 0.05), '#6b2620', { seg: 7, ry: r.f(0.02, 0.04) }),
          g.pop());
    pipe(
      g,
      [
        [0.9, 0, -0.38],
        [0.9, 1.72, -0.38]
      ],
      0.01,
      CHROME,
      { seg: 4 }
    );
    pipe(
      g,
      [
        [0.8, 1.7, -0.38],
        [0.94, 1.7, -0.38]
      ],
      0.008,
      CHROME,
      { seg: 3 }
    );
    for (const a of [0, 1.57]) (g.push().t(0.9, 0.015, -0.38).ry(a), g.box(0.3, 0.016, 0.02, hx(STEEL)), g.pop());
    g.at(0.81, 1.44, -0.38, g =>
      g.lathe(
        [
          [0.012, 0],
          [0.035, 0.04],
          [0.035, 0.19],
          [0.01, 0.21]
        ],
        '#9fb0a8',
        { seg: 7 }
      )
    );
    pipe(
      g,
      crv(
        [
          [0.81, 1.44, -0.38],
          [0.84, 1.0, -0.33],
          [0.72, 0.7, -0.25],
          [0.6, 0.62, -0.15]
        ],
        6
      ),
      0.004,
      '#a89a7a',
      { seg: 3 }
    );
  },
  truhlik(g, r, o) {
    const s = r.f(0, 40),
      w = 1.7,
      d = 0.46,
      z = -0.12,
      W = wood('#7d6040', s, 0, 0.1),
      y0 = 0.28;
    for (const x of [-0.72, 0.72]) for (const q of [-0.17, 0.17]) g.at(x, 0, z + q, g => g.box(0.06, y0 + 0.02, 0.06, '#5a4632'));
    for (let i = 0; i < 2; i++) {
      g.at(0, y0 + i * 0.14, z + d / 2 - 0.012, g => bb(g, w, 0.135, 0.024, W, { b: 0.005 }));
      g.at(0, y0 + i * 0.14, z - d / 2 + 0.012, g => g.box(w, 0.135, 0.024, '#6b5236'));
    }
    for (const x of [-1, 1]) g.at(x * (w / 2 - 0.012), y0, z, g => g.box(0.024, 0.275, d - 0.05, '#75593a'));
    patch(
      g,
      9,
      3,
      (u, v) => [(u - 0.5) * (w - 0.05), y0 + 0.22 + 0.03 * nz2(u * 9 + s, v * 4), z + (0.5 - v) * (d - 0.05)],
      p => mx('#4a3626', '#241b14', nz2(p[0] * 9 + s, p[2] * 9)),
      { flat: true, j: 0.1 }
    );
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 9; i++) {
        if (r.ch(o.broken ? 0.35 : 0.06)) continue;
        const x = -w / 2 + 0.13 + i * 0.18 + r.f(-0.02, 0.02),
          q = z - 0.14 + k * 0.14 + r.f(-0.015, 0.015),
          H = r.f(0.16, 0.32) * (o.broken ? 0.5 : 1),
          c = o.broken ? '#94854a' : r.pick(['#64963c', '#74a046', '#548438']);
        g.push()
          .t(x, y0 + 0.23, q)
          .ry(r());
        const b = r.pick(['#b5803e', '#a8703a', '#94503c']);
        for (let j = 0; j < 4; j++) {
          const P = (a: number, R: number, y: number): V3 => [Math.cos((a * PI) / 2) * R, y, -Math.sin((a * PI) / 2) * R];
          t3(g, P(j, 0.03, 0), P(j + 1, 0.03, 0), [0, 0.045, 0], b, b, '#d0a860');
        }
        for (let j = 0; j < 3; j++) {
          const a = r() * TAU,
            l = 0.045 + r() * 0.06,
            e = 0.0085,
            C1 = Math.cos(a),
            S1 = Math.sin(a),
            hh = H * r.f(0.7, 1),
            A: V3 = [-S1 * e, 0.03, C1 * e],
            B: V3 = [S1 * e, 0.03, -C1 * e],
            T: V3 = [C1 * l, 0.03 + hh, S1 * l];
          t3(g, A, B, T, dk(c, 0.75), dk(c, 0.75), dk(c, 1.5));
          t3(g, B, A, T, dk(c, 0.6), dk(c, 0.6), dk(c, 1.2));
        }
        g.pop();
      }
    for (const x of [-0.8, 0.8]) g.at(x, y0, z - d / 2 - 0.02, g => g.box(0.035, 1.12, 0.035, '#5a4632'));
    g.at(0, 1.38, z - d / 2 - 0.02, g => g.box(1.66, 0.035, 0.035, '#5a4632'));
    const on = o.on !== false;
    pipe(
      g,
      [
        [-0.4, 1.4, z - 0.25],
        [0.4, 1.4, z - 0.25],
        [0.84, 1.41, z - 0.25],
        [0.84, 0.0, z - 0.27]
      ],
      0.006,
      '#1f1b18',
      { seg: 3 }
    );
    for (const x of [-0.4, 0.4]) {
      pipe(
        g,
        [
          [x, 1.4, z - 0.25],
          [x, 1.39, z],
          [x, 1.24, z]
        ],
        0.007,
        '#1f1b18',
        { seg: 3 }
      );
      g.at(x, 1.12, z, g => {
        patch(
          g,
          10,
          1,
          (u, v) => {
            const a = -u * TAU,
              R = lp(0.16, 0.035, v);
            return [Math.cos(a) * R, v * 0.12, Math.sin(a) * R];
          },
          worn('#5f7356', 0.2, { s }),
          { wrap: true }
        );
        patch(
          g,
          10,
          1,
          (u, v) => {
            const a = -u * TAU,
              R = lp(0.158, 0.03, v);
            return [Math.cos(a) * R, v * 0.118 - 0.002, Math.sin(a) * R];
          },
          on ? '#ffc070' : '#8f8c78',
          { wrap: true, flip: true, e: on ? 0.32 : 0 }
        );
        g.at(0, 0.0, 0, g => blob(g, 0.034, 0.045, 0.034, on ? '#ffe0a0' : '#a5a28f', { seg: 5, n: 3 }));
      });
    }
    g.at(-0.6, 0, 0.33, g => {
      g.lathe(
        [
          [0.09, 0],
          [0.1, 0.02],
          [0.09, 0.17],
          [0.08, 0.17]
        ],
        '#5a7f98',
        { seg: 8, open: true }
      );
      g.push()
        .t(0, 0.13, 0)
        .rx(-PI / 2);
      disc(g, 0.085, '#16191a', { seg: 7 });
      g.pop();
      pipe(
        g,
        [
          [0.07, 0.05, 0],
          [0.19, 0.2, 0]
        ],
        [0.02, 0.013],
        '#5a7f98',
        { seg: 4 }
      );
      pipe(
        g,
        crv(
          [
            [-0.08, 0.15, 0],
            [-0.14, 0.14, 0],
            [-0.13, 0.05, 0],
            [-0.09, 0.04, 0]
          ],
          4
        ),
        0.008,
        '#5a7f98',
        { seg: 3 }
      );
    });
  },
  vysilacka(g, r, o) {
    const s = r.f(0, 40),
      W = wood('#6b4a2c', s, 0, 0.2),
      z = Z0 + 0.32,
      y = 0.76,
      on = o.on !== false,
      E = on ? 0.27 : 0,
      N: V3 = [0, 0, 1],
      q2 = (x0: number, y0: number, x1: number, y1: number, z: number, c: Cl, t: Cl = c, e = 0) =>
        q4(g, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, c, t, t, e);
    g.at(0, 0.72, z, g => bb(g, 1.8, 0.04, 0.64, W, { b: 0.008 }));
    for (const x of [-0.62, 0.62]) {
      g.at(x, 0, z, g => g.box(0.48, 0.72, 0.56, hx(dk('#5f4126', r.f(0.9, 1.1)))));
      for (let i = 0; i < 3; i++)
        door(g, x - 0.22, x + 0.22, 0.06 + i * 0.215, 0.265 + i * 0.215, z + 0.283, wood('#6b4a2c', s + i, 0), { knob: 0, nx: 1, ny: 1 });
    }
    const set = (x: number, yy: number, w: number, h: number, d: number, c: Cl, f: () => void) => {
        g.push().t(x, yy, z - 0.1);
        bb(g, w, h, d, worn(c, 0.13, { s: s + x }), { b: 0.014 });
        g.t(0, 0, d / 2 + 0.002);
        f();
        g.pop();
      },
      dial = (x: number, yy: number, R: number, c: Cl = '#d8842e') => {
        g.push().t(x, yy, 0.002);
        disc(g, R * 1.2, '#1a1815', { seg: 9 });
        g.t(0, 0, 0.003);
        disc(g, R, on ? c : '#7d7660', { seg: 9, e: E, mid: on ? '#ffb858' : '#8f8870' });
        for (let i = 0; i < 3; i++) {
          const a = PI * (0.2 + i * 0.3);
          ln(
            g,
            [Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, 0.002],
            [Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 0.002],
            R * 0.13,
            N,
            '#2a1408'
          );
        }
        const a = r.f(0.6, 2.4);
        ln(g, [0, -R * 0.3, 0.003], [Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, 0.003], R * 0.13, N, '#1a0c06');
        g.pop();
      },
      kn = (x: number, yy: number, R: number) => {
        g.push()
          .t(x, yy, 0)
          .rx(PI / 2);
        g.cyl(R * 0.8, R, 0.024, '#1f1c19', { seg: 6, top: '#5a564c' });
        g.pop();
      };
    set(-0.44, y, 0.64, 0.36, 0.34, '#66705a', () => {
      dial(-0.17, 0.24, 0.078);
      q2(-0.03, 0.19, 0.27, 0.3, 0.003, on ? '#a85a1e' : '#6b6450', on ? '#f0a040' : '#7d7660', E);
      for (let i = 0; i < 8; i++) ln(g, [-0.005 + i * 0.036, 0.205, 0.005], [-0.005 + i * 0.036, i % 3 ? 0.235 : 0.265, 0.005], 0.006, N, '#241608');
      ln(g, [0.13, 0.19, 0.006], [0.13, 0.3, 0.006], 0.008, N, '#a8322a');
      kn(-0.2, 0.09, 0.036);
      kn(-0.09, 0.08, 0.024);
      kn(0, 0.08, 0.024);
      kn(0.12, 0.09, 0.038);
      kn(0.23, 0.08, 0.024);
      for (const x of [-0.29, 0.29])
        pipe(
          g,
          [
            [x, 0.1, 0.01],
            [x, 0.1, 0.045],
            [x, 0.26, 0.045],
            [x, 0.26, 0.01]
          ],
          0.008,
          CHROME,
          { seg: 3 }
        );
    });
    set(-0.48, y + 0.36, 0.5, 0.2, 0.28, '#566462', () => {
      dial(-0.15, 0.11, 0.058);
      dial(0.0, 0.11, 0.058);
      for (let i = 0; i < 4; i++) {
        kb(g, 0.1 + i * 0.04, 0.04, 0.002, 0.012, 0.035, 0.015, '#c9c4b0');
        q2(
          0.092 + i * 0.04,
          0.125,
          0.108 + i * 0.04,
          0.141,
          0.004,
          i == 1 && on ? '#ff4a2a' : on && i < 3 ? '#6ad05a' : '#3a3a34',
          undefined,
          on && i < 3 ? 0.6 : 0
        );
      }
    });
    set(0.24, y, 0.4, 0.46, 0.32, '#626b54', () => {
      dial(-0.09, 0.36, 0.056);
      dial(0.08, 0.36, 0.056);
      for (let i = 0; i < 6; i++) ln(g, [-0.15, 0.06 + i * 0.028, 0.002], [0.15, 0.06 + i * 0.028, 0.002], 0.013, N, '#15130f');
      for (let i = 0; i < 4; i++) kn(-0.12 + i * 0.08, 0.265, 0.019);
    });
    // sluchátka ležící na stole, telegrafní klíč, zápis, mapa, svod antény
    g.push()
      .t(0.66, y, z + 0.08)
      .ry(-0.5);
    pipe(
      g,
      Array.from({ length: 9 }, (_, i) => {
        const a = lp(-0.15, PI + 0.15, i / 8);
        return [Math.cos(a) * 0.1, 0.03, -Math.sin(a) * 0.12] as V3;
      }),
      0.011,
      '#8a8a80',
      { seg: 4 }
    );
    for (const x of [-0.1, 0.1])
      (g
        .push()
        .t(x, 0.0, 0.03)
        .rz(x < 0 ? -0.25 : 0.25),
        g.cyl(0.047, 0.05, 0.045, '#1c1917', { seg: 8, top: '#3a3632' }),
        g.pop());
    pipe(
      g,
      crv(
        [
          [0.1, 0.02, 0.06],
          [0.16, 0.006, 0.16],
          [0.02, 0.006, 0.2],
          [-0.1, 0.006, 0.14],
          [-0.26, 0.006, 0.1]
        ],
        7
      ),
      0.006,
      '#1f1b18',
      { seg: 3 }
    );
    g.pop();
    g.at(0.0, y, z + 0.2, g => {
      g.box(0.14, 0.018, 0.1, '#2a1c12');
      g.at(0, 0.018, 0, g => {
        g.box(0.11, 0.014, 0.018, hx(BRASS));
        g.at(0.055, 0.014, 0, g => g.cyl(0.024, 0.018, 0.016, '#1a1715', { seg: 6 }));
      });
    });
    g.push()
      .t(-0.3, y + 0.003, z + 0.2)
      .ry(0.12);
    q4(g, [-0.16, 0, 0.09], [0.16, 0, 0.09], [0.16, 0, -0.09], [-0.16, 0, -0.09], '#c5bd9e');
    for (let i = 0; i < 4; i++) ln(g, [-0.13, 0.003, 0.06 - i * 0.035], [r.f(0, 0.13), 0.003, 0.06 - i * 0.035], 0.011, [0, 1, 0], '#4a4438');
    g.pop();
    g.at(0.32, 1.4, Z0 + 0.008, g => {
      q4(g, [-0.46, 0, 0], [0.46, 0, 0], [0.46, 0.52, 0], [-0.46, 0.52, 0], '#a59a72', '#b3a880', '#c5ba90', '#a89d76');
      q2(-0.4, 0.3, -0.1, 0.46, 0.002, '#8f9a68');
      q2(0.05, 0.06, 0.36, 0.26, 0.002, '#94a070');
      for (const P of [
        [
          [-0.43, 0.1],
          [-0.2, 0.2],
          [0.1, 0.16],
          [0.43, 0.34]
        ],
        [
          [-0.28, 0.5],
          [-0.2, 0.3],
          [-0.08, 0.03]
        ],
        [
          [0.2, 0.5],
          [0.14, 0.24],
          [0.3, 0.03]
        ]
      ])
        for (let i = 0; i < P.length - 1; i++)
          ln(g, [P[i][0], P[i][1], 0.004], [P[i + 1][0], P[i + 1][1], 0.004], 0.014, N, i % 2 ? '#7d4a2a' : '#4678a0');
      for (const [x, q] of [
        [-0.2, 0.24],
        [0.13, 0.2],
        [0.32, 0.38]
      ])
        kb(g, x, q, 0.004, 0.03, 0.03, 0.01, '#c0342a');
    });
    pipe(
      g,
      crv(
        [
          [0.36, y + 0.46, z - 0.15],
          [0.7, 1.3, Z0 + 0.03],
          [0.86, 1.6, Z0 + 0.01],
          [0.86, 2.1, Z0 + 0.01]
        ],
        5
      ),
      0.006,
      '#1f1b18',
      { seg: 3 }
    );
    g.push().t(0.06, 0, 0.3);
    legs(g, 0.24, 0.24, 0.43, STEEL, 0.03, 0.013);
    g.at(0, 0.42, 0, g => g.cyl(0.17, 0.165, 0.04, '#6f4230', { seg: 10 }));
    g.pop();
  },
  zbrojnice(g, r, o) {
    const s = r.f(0, 40),
      W = wood('#7d5a34', s, 1, 0.16),
      z = Z0 + 0.13,
      wc = (k: number) => hx(dk('#7d5a34', k));
    g.at(0, 0.1, Z0 + 0.02, g => bb(g, 0.92, 1.54, 0.03, p => mx('#a8976a', '#7d6d48', nz2(p[0] * 4 + s, p[1] * 3)), { b: 0.005 }));
    g.at(0, 0, z, g => bb(g, 0.94, 0.13, 0.28, W, { b: 0.01 }));
    q4(g, [-0.42, 0.1305, z + 0.09], [0.42, 0.1305, z + 0.09], [0.42, 0.1305, z - 0.02], [-0.42, 0.1305, z - 0.02], '#1f150d');
    for (const x of [-0.45, 0.45]) g.at(x, 0.13, Z0 + 0.07, g => g.box(0.035, 1.5, 0.12, wc(1)));
    g.at(0, 1.62, z, g => bb(g, 0.96, 0.03, 0.27, W, { b: 0.008 }));
    for (const y of [0.93]) {
      g.at(0, y, Z0 + 0.055, g => g.box(0.87, 0.05, 0.05, wc(1.2)));
    }
    // zbraně stojí hlavní nahoru, profilem k místnosti (y podél hlavně, +x = spoušťová strana)
    const st = '#3a3d3e',
      wd = '#94502a',
      E = (P: V2[], d: number, c: Cl, zz = 0) => {
        g.push().t(0, 0, zz + d / 2);
        ext(g, P, d, (p: V3) => dk(c, 0.8 + 0.45 * nz(p[0] * 20, p[1] * 7 + s)), dk(c, 0.7), { back: false });
        g.pop();
      },
      B = (x: number, y: number, w: number, h: number, d: number, c: Cl) => g.at(x, y, 0, g => g.box(w, h, d, hx(c), { ao: 0 })),
      tube = (x: number, a: number, b: number, q: number) =>
        pipe(
          g,
          [
            [x, a, 0],
            [x, b, 0]
          ],
          q,
          st,
          { seg: 5, cap: true }
        );
    const gun = (x: number, k: number) => {
      g.push()
        .t(x, 0.11, z + 0.035)
        .rx(-0.06)
        .rz(r.f(-0.025, 0.025));
      if (k == 0) {
        E(
          [
            [-0.025, 0],
            [0.1, 0],
            [0.06, 0.27],
            [-0.02, 0.29]
          ],
          0.045,
          wd
        );
        B(0.005, 0.27, 0.065, 0.27, 0.05, st);
        E(
          [
            [0.03, 0.34],
            [0.095, 0.23],
            [0.13, 0.25],
            [0.05, 0.38]
          ],
          0.035,
          wd
        );
        E(
          [
            [0.035, 0.4],
            [0.09, 0.41],
            [0.16, 0.47],
            [0.225, 0.57],
            [0.19, 0.61],
            [0.13, 0.53],
            [0.035, 0.49]
          ],
          0.03,
          '#5a5a54'
        );
        B(0.004, 0.54, 0.06, 0.2, 0.05, wd);
        tube(0.012, 0.74, 1.02, 0.012);
        tube(-0.018, 0.74, 0.86, 0.01);
        E(
          [
            [-0.03, 0.96],
            [0.012, 0.95],
            [0.012, 0.985]
          ],
          0.012,
          st
        );
      } else if (k == 1) {
        E(
          [
            [-0.03, 0],
            [0.1, 0],
            [0.05, 0.26],
            [0.05, 0.6],
            [0.035, 1.02],
            [-0.012, 1.02],
            [-0.018, 0.5],
            [-0.03, 0.3]
          ],
          0.045,
          wd
        );
        B(-0.02, 0.33, 0.035, 0.16, 0.046, st);
        tube(-0.024, 0.45, 1.24, 0.013);
        E(
          [
            [0.045, 0.4],
            [0.085, 0.41],
            [0.085, 0.5],
            [0.045, 0.52]
          ],
          0.03,
          st
        );
        pipe(
          g,
          [
            [-0.02, 0.4, 0.02],
            [0.0, 0.39, 0.06]
          ],
          0.01,
          '#8a8a80',
          { seg: 4 }
        );
        E(
          [
            [-0.045, 1.17],
            [-0.02, 1.16],
            [-0.02, 1.2]
          ],
          0.012,
          st
        );
      } else {
        E(
          [
            [-0.03, 0],
            [0.1, 0],
            [0.045, 0.24],
            [0.045, 0.33],
            [-0.025, 0.33]
          ],
          0.045,
          wd
        );
        B(0.008, 0.33, 0.07, 0.11, 0.05, '#6b6a62');
        E(
          [
            [0.035, 0.3],
            [0.07, 0.31],
            [0.075, 0.38],
            [0.04, 0.4]
          ],
          0.008,
          st
        );
        for (const q of [-0.014, 0.014]) {
          g.push().t(0, 0, q);
          tube(-0.004, 0.44, 1.14, 0.015);
          g.pop();
        }
        B(0.022, 0.45, 0.035, 0.22, 0.045, wd);
      }
      pipe(
        g,
        crv(
          [
            [0.08, 0.04, 0.03],
            [0.115, 0.3, 0.05],
            [0.07, 0.62, 0.05],
            [0.02, 0.92, 0.03]
          ],
          5
        ),
        0.009,
        '#6f5c38',
        { seg: 3 }
      );
      g.pop();
    };
    const K = r.shuf([0, 1, 2, 0, 1]);
    for (let i = 0; i < 3; i++) if (!(o.broken && i % 2 == 0)) gun(-0.34 + i * 0.27, K[i]);
    g.at(-0.25, 1.65, z, g => {
      patch(
        g,
        9,
        3,
        (u, v) => {
          const a = -u * TAU,
            b = (v * PI) / 2,
            k = v < 0.1 ? 1.14 : 1;
          return [Math.cos(a) * Math.cos(b) * 0.125 * k, Math.sin(b) * 0.14, Math.sin(a) * Math.cos(b) * 0.145 * k];
        },
        worn('#5a6642', 0.12, { s }),
        { wrap: true }
      );
      g.push().t(0, 0.055, 0.142);
      star(g, 0.028, '#b03a2c');
      g.pop();
    });
    g.at(0.18, 1.65, z + 0.01, g => {
      blob(g, 0.09, 0.15, 0.1, '#6f7562', { seg: 7, n: 3, half: true });
      for (const x of [-0.042, 0.042])
        (g
          .push()
          .t(x, 0.08, 0.08)
          .rx(PI / 2),
          g.cyl(0.034, 0.036, 0.02, '#26261f', { seg: 7, top: '#8fa09c' }),
          g.pop());
      g.push()
        .t(0, 0.035, 0.085)
        .rx(PI / 2 + 0.4);
      g.cyl(0.038, 0.038, 0.08, '#4f5c42', { seg: 7 });
      g.pop();
    });
    g.at(0.12, 0, 0.26, g => {
      bb(g, 0.5, 0.2, 0.26, worn('#55623a', 0.12, { s }), { b: 0.01 });
      g.push().t(0, 0.06, 0.134);
      txt(g, r.pick(['7-62', '5-45']), 0.075, '#c0ba94', { t: 0.015 });
      g.pop();
    });
  },
  generator(g, r, o) {
    const s = r.f(0, 40),
      F = worn('#8f3a2e', 0.3, { s, low: 0.3 }),
      M = worn('#6b6a62', 0.25, { s }),
      t = (p: V3[], q = 0.017) => pipe(g, p, q, F, { seg: 5 });
    g.push().t(-0.06, 0, -0.08);
    for (const z of [-0.22, 0.22])
      t([
        [-0.3, 0.02, z],
        [-0.355, 0.05, z],
        [-0.36, 0.5, z],
        [-0.32, 0.56, z],
        [0.32, 0.56, z],
        [0.36, 0.5, z],
        [0.355, 0.05, z],
        [0.3, 0.02, z],
        [-0.3, 0.02, z]
      ]);
    for (const [x, y] of [
      [-0.36, 0.3],
      [0.36, 0.3],
      [-0.3, 0.56],
      [0.3, 0.56],
      [-0.3, 0.02],
      [0.3, 0.02]
    ])
      t(
        [
          [x, y, -0.22],
          [x, y, 0.22]
        ],
        0.013
      );
    g.at(0, 0.57, 0, g => {
      rb(g, 0.5, 0.17, 0.34, 0.06, worn(r.seed % 2 ? '#8f3a2e' : '#5a6b3e', 0.2, { s }), { t: 0.05, n: 2, m: 2 });
      g.at(-0.12, 0.17, 0, g => g.cyl(0.035, 0.04, 0.03, '#2a2622', { seg: 6 }));
    });
    g.at(-0.13, 0.1, 0, g => {
      bb(g, 0.26, 0.2, 0.28, M, { b: 0.015 });
      g.at(0, 0.2, 0, g => {
        for (let i = 0; i < 5; i++) g.at(0, i * 0.028, 0, g => g.box(0.22, 0.016, 0.24, '#56554e'));
      });
    });
    g.push()
      .t(0.14, 0.24, 0)
      .rz(-PI / 2);
    g.lathe(
      [
        [0.0, -0.12],
        [0.13, -0.12],
        [0.13, 0.1],
        [0.1, 0.14],
        [0, 0.15]
      ],
      hx(worn('#4a5a68', 0.2)([0, 0, 0])),
      { seg: 11 },
      false
    );
    g.pop();
    g.push().t(-0.13, 0.24, 0.155);
    g.push().rx(PI / 2);
    g.lathe(
      [
        [0.11, 0],
        [0.11, 0.03],
        [0.09, 0.045],
        [0, 0.05]
      ],
      '#2f2d29',
      { seg: 11 },
      false
    );
    g.pop();
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      ln(g, [Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.049], [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.049], 0.014, [0, 0, 1], '#6b6a62');
    }
    g.at(0, 0.08, 0.05, g => g.box(0.05, 0.018, 0.016, '#1a1816'));
    g.pop();
    pipe(
      g,
      crv(
        [
          [-0.28, 0.32, -0.08],
          [-0.4, 0.34, -0.08],
          [-0.42, 0.44, -0.08],
          [-0.42, 0.7, -0.08]
        ],
        6
      ),
      0.024,
      RUST,
      { seg: 6 }
    );
    g.at(0.2, 0.3, 0.235, g => {
      bb(g, 0.2, 0.17, 0.03, '#3a3f38', { b: 0.006 });
      for (const x of [-0.05, 0.05])
        (g.push().t(x, 0.06, 0.032),
          disc(g, 0.03, '#c5bfa8', { seg: 8 }),
          g.at(-0.009, 0, 0.002, g => g.box(0.006, 0.012, 0.002, '#14110f', { ao: 0 })),
          g.at(0.009, 0, 0.002, g => g.box(0.006, 0.012, 0.002, '#14110f', { ao: 0 })),
          g.pop());
      g.at(0, 0.12, 0.031, g => g.box(0.03, 0.022, 0.01, o.on ? '#8ae06a' : '#a8322a', { ao: 0, e: o.on ? 0.7 : 0 }));
    });
    g.pop();
    g.push().t(0.34, 0, 0.3).ry(0.5);
    bb(g, 0.15, 0.32, 0.24, worn('#5a6140', 0.22, { s }), { b: 0.02 });
    for (const z of [-0.04, 0.03])
      pipe(
        g,
        [
          [-0.0, 0.32, z - 0.02],
          [0, 0.355, z],
          [0, 0.32, z + 0.03]
        ],
        0.009,
        '#4a5036',
        { seg: 3 }
      );
    for (const q of [
      [-0.05, 0.08, 0.05, 0.24],
      [-0.05, 0.24, 0.05, 0.08]
    ])
      ln(g, [0.077, q[1], q[0]], [0.077, q[3], q[2]], 0.012, [1, 0, 0], '#3f4530');
    g.at(0, 0.32, 0.085, g => g.cyl(0.022, 0.026, 0.035, '#2f2d29', { seg: 6 }));
    g.pop();
    pipe(
      g,
      crv(
        [
          [0.14, 0.38, 0.17],
          [0.2, 0.1, 0.35],
          [0.1, 0.012, 0.42],
          [-0.2, 0.012, 0.4],
          [-0.4, 0.012, 0.3],
          [-0.47, 0.012, 0.1]
        ],
        9
      ),
      0.009,
      '#1c1a17',
      { seg: 3 }
    );
    q4(g, [-0.3, 0.004, 0.3], [-0.02, 0.004, 0.36], [0.02, 0.004, 0.16], [-0.26, 0.004, 0.12], '#1f1a15');
  },
  palanda(g, r, o) {
    const s = r.f(0, 40),
      F = worn('#5f6b5a', 0.26, { s, low: 0.4 }),
      t = (a: V3, b: V3, q = 0.018) => pipe(g, [a, b], q, F, { seg: 5 }),
      bl = ['#5b6055', '#6b4a3a', '#465a68', '#5a5a38'],
      z0 = -0.05;
    for (const x of [-0.92, 0.92]) {
      for (const z of [-0.36, 0.36]) {
        t([x, 0, z0 + z], [x, 1.78, z0 + z], 0.022);
        g.at(x, 1.78, z0 + z, g => blob(g, 0.024, 0.02, 0.024, '#3a3a32', { seg: 5, n: 2 }));
      }
      for (const y of [0.36, 0.72, 1.14, 1.5, 1.7]) t([x, y, z0 - 0.36], [x, y, z0 + 0.36], 0.014);
    }
    for (const y of [0.36, 1.14]) for (const z of [-0.36, 0.36]) g.at(0, y, z0 + z, g => g.box(1.82, 0.045, 0.025, hx(F([0, y, z]))));
    t([-0.92, 1.44, z0 + 0.36], [0.35, 1.44, z0 + 0.36], 0.013);
    for (const [k, y] of [
      [0, 0.4],
      [1, 1.18]
    ]) {
      const c = r.pick(bl),
        st = r.pick(['#b09a5c', '#8f3a32', '#b5ab90']);
      g.at(0, y, z0, g => {
        bb(g, 1.78, 0.1, 0.68, '#aba186', { b: 0.03 });
        tiles(
          g,
          20,
          1,
          (u, v) => [-0.86 + u * 1.72, 0.008 + v * 0.06, 0.343],
          i => (i % 3 ? (null as any) : '#64788a')
        );
        if (o.broken && k) return;
        g.push().t(0.22, 0.06, 0);
        pad(g, 1.28, 0.085, 0.74, 8, i => (i == 6 ? st : dk(c, 0.92 + 0.14 * nz(i * 0.8, s))), { r: 0.04, puff: 0.03, s: s + k, top: 2, k1: 2 });
        g.pop();
        g.push().t(-0.66, 0.1, 0).rz(0.1);
        pad(g, 0.36, 0.1, 0.5, 3, () => '#bdb7a3', { r: 0.045, puff: 0.03, top: 1, k1: 2 });
        g.pop();
      });
    }
    for (const x of [0.5, 0.84]) t([x, 0, z0 + 0.43], [x, 1.5, z0 + 0.38], 0.014);
    for (let i = 0; i < 5; i++) t([0.5, 0.25 + i * 0.26, z0 + 0.425 - i * 0.008], [0.84, 0.25 + i * 0.26, z0 + 0.425 - i * 0.008], 0.012);
    g.at(-0.7, 0, z0 + 0.2, g => bb(g, 0.5, 0.22, 0.34, worn('#4b5634', 0.15, { s }), { b: 0.01 }));
    const tw = r.pick(['#94503f', '#5b7a88', '#8a8f5a']);
    g.push()
      .t(0.945, 1.06, z0 - 0.02)
      .ry(PI / 2);
    tiles(
      g,
      3,
      6,
      (u, v) => [(u - 0.5) * 0.34, v * 0.45 + (v ? 0 : 0.02 * Math.sin(u * 5)), 0.012 + 0.012 * Math.sin(u * 9 + 1)],
      (i, k) => (k == 1 || k == 2 ? '#c5bfab' : k == 0 ? dk(tw, 0.8) : tw),
      { j: 0.08 }
    );
    q4(g, [-0.17, 0.45, 0.015], [0.17, 0.45, 0.015], [0.17, 0.45, -0.05], [-0.17, 0.45, -0.05], tw);
    g.pop();
  },
  regal(g, r, o) {
    const s = r.f(0, 40),
      W = wood('#7d6242', s, 0, 0.1),
      w = 1.86,
      d = 0.42,
      z = Z0 + d / 2,
      Y = [0.1, 0.62, 1.12, 1.6];
    for (const x of [-w / 2 + 0.025, 0, w / 2 - 0.025])
      for (const q of [-1, 1]) g.at(x, 0, z + q * (d / 2 - 0.022), g => g.box(0.045, 1.88, 0.042, hx(dk('#6b5236', r.f(0.9, 1.1)))));
    Y.forEach((y, i) => {
      if (o.broken && i == 2) {
        g.push()
          .t(-0.45, y - 0.1, z)
          .rz(-0.2);
        g.box(w / 2, 0.025, d - 0.02, hx(W([0, 0, 0])));
        g.pop();
        g.at(0.46, y, z, g => g.box(w / 2, 0.025, d - 0.02, hx(W([1, 0, 0]))));
      } else g.at(0, y, z, g => g.box(w, 0.026, d - 0.01, hx(W([i, 0, 0])), { top: hx(dk('#8a6e4c', 0.9)) }));
    });
    q4(
      g,
      [w / 2 - 0.02, 1.85, Z0 + 0.01],
      [-w / 2 + 0.02, 1.85, Z0 + 0.01],
      [-w / 2 + 0.02, 1.88, Z0 + 0.01],
      [w / 2 - 0.02, 1.88, Z0 + 0.01],
      '#5a4632'
    );
    ln(g, [-w / 2 + 0.03, 0.15, Z0 + 0.02], [-0.02, 1.8, Z0 + 0.02], 0.035, [0, 0, 1], '#5f4a32');
    const jar = (x: number, y: number, zz: number) => {
        const c = r.pick(['#74863a', '#a03a2a', '#c8842f', '#8a5430', '#647a3c', '#b89840', '#8f3048']),
          k = r.f(0.95, 1.25);
        g.at(x, y, zz, g => {
          g.s(k).ry(0.3);
          g.lathe(
            [
              [0.056, 0],
              [0.055, 0.13]
            ],
            hx(c),
            { seg: 5, ao: 0.3, j: 0.1 },
            false
          );
          g.lathe(
            [
              [0.058, 0.126],
              [0.05, 0.156],
              [0, 0.16]
            ],
            r.pick(['#b5b5a8', '#b03a2c', '#c0a24e']),
            { seg: 5, ao: 0 },
            false
          );
          g.ry(-0.3);
          q4(g, [-0.028, 0.04, 0.053], [0.028, 0.04, 0.053], [0.028, 0.085, 0.053], [-0.028, 0.085, 0.053], '#cfc7a8');
        });
      },
      y1 = (i: number) => Y[i] + 0.026;
    let left = 15;
    for (const i of [1, 2]) {
      if (o.broken && i == 2) continue;
      let x = -w / 2 + 0.12;
      while (x < w / 2 - 0.1) {
        if (Math.abs(x) > 0.06 && r.ch(0.86) && left-- > 0) jar(x, y1(i), z + 0.09);
        if (Math.abs(x) > 0.06 && i == 1 && r.ch(0.2) && left-- > 0) jar(x + 0.06, y1(i), z - 0.08);
        x += r.f(0.2, 0.235);
      }
    }
    g.at(-0.62, y1(3), z, g => {
      g.box(0.5, 0.24, 0.32, '#a8845a');
      g.push().t(0, 0.07, 0.163);
      txt(g, 'СОЛЬ', 0.08, '#4a3420', { t: 0.016 });
      g.pop();
    });
    g.at(0.22, y1(3), z, g => {
      for (let i = 0; i < 4; i++)
        g.at((i % 3) * 0.11 + (i > 2 ? 0.055 : 0), i > 2 ? 0.115 : 0, 0, g => {
          const c = r.pick(['#7c3a2e', '#5a6b72', '#a08a4a']);
          g.lathe(
            [
              [0.048, 0],
              [0.048, 0.112]
            ],
            hx(c),
            { seg: 6, top: '#a5a59a' }
          );
        });
    });
    g.at(0.68, y1(3), z, g => {
      g.lathe(
        [
          [0.11, 0],
          [0.12, 0.02],
          [0.12, 0.2],
          [0.08, 0.26],
          [0, 0.275]
        ],
        '#8f8f86',
        { seg: 7 },
        false
      );
    });
    g.push().t(-0.6, y1(0), z);
    g.lathe(
      [
        [0.15, 0],
        [0.2, 0.07],
        [0.19, 0.2],
        [0.05, 0.36],
        [0.075, 0.44]
      ],
      '#a59a78',
      { seg: 7, ao: 0.4, j: 0.1 },
      false
    );
    g.pop();
    g.at(-0.24, y1(0), z, g => {
      g.box(0.3, 0.3, 0.3, '#8a6a42');
      g.at(0, 0.3, 0, g => {
        for (let i = 0; i < 4; i++)
          g.at(r.f(-0.08, 0.08), -0.02, r.f(-0.08, 0.08), g =>
            blob(g, 0.07, 0.055, 0.06, r.pick(['#b59a62', '#a8894f']), { seg: 5, n: 2, half: true })
          );
      });
    });
    g.at(0.32, y1(0), z, g => bb(g, 0.42, 0.28, 0.34, worn('#5a6640', 0.12, { s }), { b: 0.012 }));
    g.at(0.74, y1(0), z, g => {
      bb(g, 0.15, 0.33, 0.24, worn('#5a6140', 0.2, { s }), { b: 0.018 });
      g.at(0, 0.33, 0.08, g => g.cyl(0.022, 0.026, 0.03, '#2f2d29', { seg: 6 }));
    });
    if (o.broken) debris(g, r, 9, 0.7, 0.2, 0.08, ['#9fb0a4', '#6b7a30', '#a5a59a']);
  }
};
const hs2 = (i: number, k: number) => nz(i * 1.3, k * 1.7) * 1.4;

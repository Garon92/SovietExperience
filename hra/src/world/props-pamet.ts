// POZOR, PROZRAZUJE: co doma připomíná, co má hráč za sebou. Trofej po každém pánovi, zbraň na odpočinku a koutek člověka z party.
// Počátek = střed půdorysu na podlaze, záda k −Z (zeď), čelo k +Z. Která to je, říká o.txt.
import type { GB } from '../render/geo';
import { zbranOdlitek } from '../render/actors';
import { PANI } from '../data/pani';
import { CTVRTI_M } from '../data/moskva';
import { HLAVNI } from '../data/moc';
import { MESTO } from '../data/cities';
import { obrysSvazu, project } from '../map/worldmap';
import { C, V2, V3, Cl, PI, TAU, mx, dk, lp, patch, pipe, crv, ext, disc, blob, chunk, q4 } from './props-street';
import { Kresli, slovnik, zar, napis, nos, rot, valec, kv } from './dominanty';

const MOS = '#b8903c',
  OCEL = '#8d9296',
  DREVO = '#5a3822',
  LESK = -0.35;
export const DEF_PAMET = slovnik({
  trofej: { w: 1, d: 1, h: 2.3, solid: false, cs: 'Trofej' },
  zbran_zed: { w: 2, d: 1, h: 2, solid: false, cs: 'Zbraň na zdi' },
  koutek: { w: 1, d: 1, h: 0.9, solid: true, cs: 'Koutek' },
  mapa_svaz: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Světelná mapa' },
  lucerna_hak: { w: 1, d: 1, h: 2, solid: false, cs: 'Lucerna' },
  krida_zed: { w: 2, d: 1, h: 1.9, solid: false, cs: 'Kresba křídou' },
  krida_mala: { w: 1, d: 1, h: 1.9, solid: false, cs: 'Kresba křídou' },
  krida_deska: { w: 1, d: 1, h: 1.9, solid: false, cs: 'Kresba křídou' }
});
/** Kruh z bodů. */
const kruh = (r: number, n: number, z = 0, a = 0): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU + a) * r, Math.sin((i / n) * TAU + a) * r, z]);
/** Znak pána: střed v počátku, vejde se do čtverce 0,5 m, čelem k +Z. */
const ZNAK: Record<string, (g: GB) => void> = {
  // hornická lampa
  sever(g) {
    const [c, e] = zar('#ffb24a', 1.5);
    rot(
      g,
      [
        [0, -0.2],
        [0.09, -0.2],
        [0.095, -0.1],
        [0.07, -0.08]
      ],
      MOS,
      { seg: 12, e: LESK }
    );
    rot(
      g,
      [
        [0.062, -0.08],
        [0.066, 0.06],
        [0, 0.06]
      ],
      c,
      { seg: 12, e }
    );
    rot(
      g,
      [
        [0.075, 0.06],
        [0.08, 0.1],
        [0.045, 0.17],
        [0, 0.18]
      ],
      OCEL,
      { seg: 12, e: LESK }
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      valec(g, [Math.cos(a) * 0.078, -0.09, Math.sin(a) * 0.078], [Math.cos(a) * 0.074, 0.07, Math.sin(a) * 0.074], 0.006, OCEL, 5);
    }
    pipe(
      g,
      crv(
        [
          [-0.05, 0.15, 0],
          [-0.06, 0.25, 0],
          [0, 0.29, 0],
          [0.06, 0.25, 0],
          [0.05, 0.15, 0]
        ],
        12
      ),
      0.008,
      OCEL,
      { seg: 5 }
    );
  },
  // zlatý klíč
  stred(g) {
    g.push().rz(-0.5);
    pipe(g, kruh(0.075, 18), 0.018, '#d8aa42', { seg: 7 });
    g.push().t(0, 0, 0);
    for (const m of [-1, 0, 1]) (blob(g.push().t(m * 0.085, 0.09 - Math.abs(m) * 0.05, 0), 0.024, 0.024, 0.02, '#d8aa42', { seg: 7, n: 4 }), g.pop());
    g.pop();
    valec(g, [0, -0.07, 0], [0, -0.32, 0], 0.017, '#d8aa42', 8);
    for (const [y, w] of [
      [-0.24, 0.07],
      [-0.3, 0.09]
    ])
      kv(g, w / 2 + 0.01, y - 0.015, 0, w, 0.032, 0.022, '#d8aa42', { b: 0.004, e: LESK });
    g.pop();
  },
  // kotva
  povolzi(g) {
    const c = '#4a5560';
    valec(g, [0, 0.17, 0], [0, -0.22, 0], 0.018, c, 8);
    pipe(
      g,
      kruh(0.036, 12).map(([x, y, z]) => [x, y + 0.21, z] as V3),
      0.011,
      c,
      { seg: 6 }
    );
    valec(g, [-0.12, 0.11, 0], [0.12, 0.11, 0], 0.014, c, 7);
    pipe(
      g,
      crv(
        [
          [-0.2, -0.06, 0],
          [-0.16, -0.17, 0],
          [0, -0.24, 0],
          [0.16, -0.17, 0],
          [0.2, -0.06, 0]
        ],
        16
      ),
      [0.012, 0.02, 0.022, 0.022, 0.022, 0.022, 0.02, 0.012],
      c,
      { seg: 7 }
    );
    for (const m of [-1, 1])
      (ext(
        g.push().t(m * 0.2, -0.06, -0.012),
        [
          [-0.045, -0.03],
          [0.045, -0.03],
          [0, 0.055]
        ],
        0.024,
        c
      ),
        g.pop());
    pipe(
      g,
      crv(
        [
          [0.03, 0.2, 0.02],
          [0.13, 0.02, 0.03],
          [-0.05, -0.05, 0.035],
          [-0.12, -0.16, 0.03]
        ],
        16
      ),
      0.011,
      '#a08a5c',
      { seg: 5 }
    );
  },
  // slévárenská naběračka se žhavým kovem
  ural(g) {
    const [c, e] = zar('#ff8a2a', 2);
    g.push().t(0.05, -0.12, 0.02).rz(-0.12);
    rot(
      g,
      [
        [0, -0.1],
        [0.08, -0.09],
        [0.12, -0.02],
        [0.13, 0.06],
        [0.115, 0.06],
        [0.1, 0.02]
      ],
      '#3c3a3a',
      { seg: 14 }
    );
    g.push()
      .t(0, 0.035, 0)
      .rx(-PI / 2);
    disc(g, 0.108, c, { seg: 14, e });
    g.pop();
    pipe(
      g,
      crv(
        [
          [-0.12, 0.04, 0],
          [-0.17, 0.16, 0],
          [-0.19, 0.38, 0]
        ],
        9
      ),
      0.014,
      '#55504a',
      { seg: 6 }
    );
    g.pop();
  },
  // vrtná hlava
  zsibir(g) {
    rot(
      g,
      [
        [0, 0.24],
        [0.05, 0.24],
        [0.06, 0.1],
        [0.1, 0.06],
        [0.12, -0.04],
        [0, -0.05]
      ],
      '#6e6a62',
      { seg: 12, e: LESK }
    );
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + PI / 2;
      g.push().t(Math.cos(a) * 0.062, -0.11, Math.sin(a) * 0.062);
      blob(g, 0.068, 0.085, 0.068, p => mx('#8a6a3a', '#c9a24a', (Math.sin(p[1] * 90) + 1) / 2), { seg: 9, n: 7 });
      g.pop();
    }
  },
  // drápy na řemínku
  vsibir(g) {
    const P = crv(
      [
        [-0.2, 0.2, 0],
        [-0.15, 0.02, 0.01],
        [0, -0.07, 0.02],
        [0.15, 0.02, 0.01],
        [0.2, 0.2, 0]
      ],
      24
    );
    pipe(g, P, 0.008, '#4a3020', { seg: 5 });
    for (const [i, k] of [
      [5, 0.75],
      [8.5, 0.92],
      [12, 1.1],
      [15.5, 0.92],
      [19, 0.75]
    ]) {
      const p = P[Math.round(i)];
      g.push()
        .t(p[0], p[1], p[2] + 0.012)
        .rz(p[0] * 1.6)
        .s(k);
      pipe(
        g,
        crv(
          [
            [0, 0.01, 0],
            [0.012, -0.07, 0.012],
            [-0.012, -0.16, 0.004]
          ],
          8
        ),
        [0.026, 0.028, 0.026, 0.023, 0.019, 0.014, 0.008, 0.002],
        p => mx('#cdbb94', '#33261a', Math.max(0, -p[1] * 7 - 0.1)),
        { seg: 7 }
      );
      g.pop();
    }
  },
  // srostlý ledový krystal
  jakut(g) {
    for (const [x, a, h, w] of [
      [0, 0, 0.42, 0.06],
      [-0.07, 0.4, 0.28, 0.045],
      [0.075, -0.45, 0.3, 0.045],
      [-0.02, 0.85, 0.17, 0.035],
      [0.05, -0.95, 0.18, 0.035]
    ]) {
      g.push()
        .t(x * 0.5, -0.2, x < 0 ? 0.03 : 0)
        .rz(a);
      rot(
        g,
        [
          [0, 0],
          [w, 0.01],
          [w * 0.92, h * 0.7],
          [0, h]
        ],
        p => mx('#4c8fae', '#d6f2ff', p[1] / h),
        { seg: 6, e: 0.34 }
      );
      g.pop();
    }
    chunk(g.push().t(0, -0.23, 0), 0.24, 0.07, 0.12, '#59646c', g.r);
    g.pop();
  },
  // perla v mušli
  dalny(g) {
    for (const [r, y, z] of [
      [-0.35, 0.02, -0.02],
      [1.05, -0.05, 0.02]
    ]) {
      g.push()
        .t(0, y - 0.05, z)
        .rx(r);
      patch(
        g,
        14,
        5,
        (u, v) => {
          const a = lp(-1.15, 1.15, u),
            q = v * (0.2 + 0.012 * Math.cos(u * 14 * PI));
          return [Math.sin(a) * q * 1.05, Math.cos(a) * q, 0.05 * Math.sin(v * PI * 0.62)];
        },
        (p, u, v) => mx('#8a6f80', '#e8d6cc', v * 0.8 + 0.2 * Math.cos(u * 14 * PI)),
        { both: true, e: 0.05 }
      );
      g.pop();
    }
    blob(g.push().t(0, 0.0, 0.06), 0.048, 0.048, 0.048, '#f4ece2', { seg: 12, n: 8, s: 0 });
    g.pop();
  },
  // šavle v pochvě
  jih(g) {
    g.push().rz(-0.85);
    const P = crv(
      [
        [0.03, 0.12, 0],
        [0.0, -0.06, 0],
        [0.05, -0.34, 0]
      ],
      14
    );
    pipe(g, P, [0.02, 0.022, 0.022, 0.022, 0.02, 0.018, 0.014], '#3a1f1c', { seg: 7, cap: true });
    for (const i of [1, 6, 12]) pipe(g, [P[i], P[i + 1]], 0.026, MOS, { seg: 8, cap: true });
    pipe(
      g,
      crv(
        [
          [0.03, 0.13, 0],
          [0.05, 0.22, 0],
          [0.01, 0.29, 0]
        ],
        6
      ),
      [0.016, 0.018, 0.018, 0.02],
      '#1d1a18',
      { seg: 7, cap: true }
    );
    pipe(
      g,
      crv(
        [
          [0.0, 0.13, 0],
          [-0.06, 0.17, 0],
          [-0.045, 0.27, 0],
          [0.01, 0.3, 0]
        ],
        10
      ),
      0.008,
      MOS,
      { seg: 5 }
    );
    g.pop();
  },
  // olověná skříňka s budíkem
  ukraj(g) {
    const [c, e] = zar('#a8ff5a', 0.9);
    kv(g, 0, -0.19, 0, 0.36, 0.34, 0.12, '#5b6166', { b: 0.018, e: LESK });
    for (const x of [-0.15, 0.15])
      for (const y of [-0.16, 0.12]) (blob(g.push().t(x, y, 0.06), 0.012, 0.012, 0.01, '#34383b', { seg: 6, n: 3 }), g.pop());
    g.push().t(0, 0.0, 0.064);
    disc(g, 0.088, '#22272a', { seg: 16 });
    g.t(0, 0, 0.003);
    disc(g, 0.074, c, { seg: 16, e });
    nos(g, [0, -0.02, 0.006], [0.045, 0.05, 0.006], 0.008, 0.004, '#16181a', { cap: false });
    pipe(g, kruh(0.086, 16, 0.004), 0.009, OCEL, { seg: 5 });
    g.pop();
    pipe(
      g,
      crv(
        [
          [-0.1, 0.15, 0],
          [-0.09, 0.23, 0],
          [0.09, 0.23, 0],
          [0.1, 0.15, 0]
        ],
        10
      ),
      0.012,
      '#34383b',
      { seg: 5 }
    );
  },
  // jantar na šňůrce
  pobalti(g) {
    pipe(
      g,
      crv(
        [
          [-0.14, 0.22, 0],
          [-0.09, 0.06, 0.01],
          [0, -0.01, 0.02],
          [0.09, 0.06, 0.01],
          [0.14, 0.22, 0]
        ],
        18
      ),
      0.007,
      '#3a2a20',
      { seg: 5 }
    );
    g.push().t(0, -0.11, 0.03);
    blob(g, 0.1, 0.13, 0.06, p => mx('#b8560e', '#ffc04a', (p[1] + p[0]) * 3.4 + 0.5), { seg: 11, n: 8, amp: 0.08 });
    g.t(0.01, 0.0, 0.058);
    for (const a of [0.5, 1.4, 2.6, 3.7, 5])
      nos(g, [0, 0, 0], [Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0.002], 0.004, 0.004, '#2a1408', { cap: false });
    g.pop();
  },
  // roh okovaný stříbrem
  kavkaz(g) {
    const P = crv(
        [
          [-0.2, 0.17, 0],
          [-0.02, 0.06, 0],
          [0.12, -0.08, 0],
          [0.13, -0.24, 0]
        ],
        16
      ),
      R = P.map((_, i) => lp(0.075, 0.01, (i / 16) ** 0.8));
    pipe(g, P, R, p => mx('#d8c49a', '#2e2219', (p[0] + 0.2 - p[1] + 0.17) * 1.35), { seg: 11, cap: true });
    for (const i of [0, 6, 14]) pipe(g, [P[i], P[i + 1]], R[i] + 0.006, '#c4c8cc', { seg: 12 });
    pipe(g, crv([P[1], [-0.02, 0.24, 0.02], [0.12, 0.12, 0.02], P[13]], 16), 0.005, '#9aa0a4', { seg: 4 });
  },
  // přilba skafandru
  kazach(g) {
    blob(g, 0.18, 0.18, 0.17, '#d6d4cc', { seg: 14, n: 10 });
    g.push().t(0, 0.0, 0.052);
    blob(g, 0.135, 0.115, 0.135, p => mx('#5a3a10', '#ffcf6a', p[1] * 4 + 0.55), { seg: 14, n: 9 });
    g.pop();
    pipe(
      g,
      kruh(0.135, 18).map(([x, , z], i) => [x, -0.16, Math.sin((i / 18) * TAU) * 0.13 + z] as V3),
      0.02,
      '#a8402e',
      { seg: 6 }
    );
    for (const m of [-1, 1]) valec(g, [m * 0.165, 0, 0], [m * 0.2, 0, 0], 0.036, '#9a9c98', 9);
  },
  // turban s kamenem
  asie(g) {
    for (let i = 0; i < 5; i++) {
      const r = [0.15, 0.165, 0.155, 0.125, 0.08][i];
      g.push()
        .t(0, -0.12 + i * 0.058, 0)
        .rz((i % 2 ? 1 : -1) * 0.16);
      pipe(
        g,
        kruh(r, 18).map(([x, y]) => [x, 0, y * 0.9] as V3),
        0.042,
        i % 2 ? '#c9b68a' : '#8a2f3a',
        { seg: 7 }
      );
      g.pop();
    }
    blob(g.push().t(0, 0.0, 0.17), 0.034, 0.044, 0.02, '#1f9a7a', { seg: 8, n: 6 });
    g.pop();
    pipe(
      g,
      crv(
        [
          [0, 0.02, 0.17],
          [0.02, 0.18, 0.13],
          [0.08, 0.3, 0.06]
        ],
        9
      ),
      [0.006, 0.014, 0.02, 0.024, 0.024, 0.02, 0.014, 0.008, 0.002],
      '#e6dcc4',
      { seg: 5 }
    );
  },
  // žeton do metra, velký jako talíř
  moskva(g) {
    g.push().t(0, 0, -0.015);
    valec(g, [0, 0, 0], [0, 0, 0.03], 0.2, MOS, 26);
    pipe(g, kruh(0.19, 26, 0.03), 0.013, '#d8b45a', { seg: 6 });
    g.t(0, 0, 0.03);
    ext(
      g,
      [
        [-0.12, -0.09],
        [-0.045, 0.1],
        [0, -0.01],
        [0.045, 0.1],
        [0.12, -0.09],
        [0.07, -0.09],
        [0.038, 0.0],
        [0, -0.09],
        [-0.038, 0.0],
        [-0.07, -0.09]
      ] as V2[],
      0.018,
      '#8a3a24'
    );
    g.pop();
  }
};
/** Moskevská věž v mosazi, nahoře svítí tím, čím svítila její čtvrť. */
const vezicka = (g: GB, svetlo: Cl) => {
  const [c, e] = zar(svetlo, 1.6);
  let y = -0.24;
  for (const [w, h] of [
    [0.34, 0.07],
    [0.22, 0.09],
    [0.15, 0.1],
    [0.095, 0.07]
  ]) {
    kv(g, 0, y, 0, w, h, w * 0.5, MOS, { b: 0.006, e: LESK });
    for (const m of [-1, 1]) if (w > 0.1) kv(g, m * (w / 2 - 0.018), y + h, 0, 0.024, 0.03, 0.03, '#d8b45a', { b: 0.003 });
    y += h;
  }
  valec(g, [0, y, 0], [0, y + 0.16, 0], 0.02, MOS, 8, { R2: 0.004 });
  blob(g.push().t(0, y + 0.17, 0), 0.022, 0.022, 0.022, c, { seg: 8, n: 6 });
  g.pop();
  g.push().t(0, y + 0.17, 0);
  rot(
    g,
    [
      [0, -0.022],
      [0.022, 0],
      [0, 0.03]
    ],
    c,
    { seg: 6, e }
  );
  g.pop();
};
/** Prapor v barvě pána: visí z tyčky na dvou šňůrkách a dole je do špičky. */
function prapor(g: GB, barva: Cl) {
  const z = -0.42;
  valec(g, [-0.38, 2.12, z + 0.03], [0.38, 2.12, z + 0.03], 0.014, DREVO, 7);
  for (const m of [-1, 1]) {
    blob(g.push().t(m * 0.385, 2.12, z + 0.03), 0.024, 0.024, 0.024, MOS, { seg: 7, n: 5 });
    g.pop();
    nos(g, [m * 0.3, 2.12, z + 0.03], [0, 2.26, z + 0.01], 0.006, 0.006, '#8a7a56', { cap: false });
  }
  const dole = (u: number) => 1.02 - 0.16 * (1 - Math.abs(u - 0.5) * 2);
  patch(
    g,
    10,
    12,
    (u, v) => [(u - 0.5) * 0.66, lp(2.11, dole(u), v), z + 0.022 + 0.014 * Math.sin(u * 9 + v * 2) * v],
    (p, u, v) => (Math.abs(u - 0.5) > 0.44 || v > 0.93 ? C('#b8964a') : dk(barva, 1.05 - 0.3 * v + 0.12 * Math.sin(u * 9 + v * 2))),
    { both: true }
  );
}
/** Obrys Svazu přepočítaný na desku 1,6 × 0,8 m: řídké body, jen velké kusy země. */
let DESKA: { L: V2[][]; na: (lat: number, lon: number) => V2 } | null = null;
function deska() {
  if (DESKA) return DESKA;
  const P = obrysSvazu(),
    x = P.flat().map(p => p[0]),
    y = P.flat().map(p => p[1]),
    a = mx2(x),
    b = mx2(y),
    k = Math.min(1.56 / (a[1] - a[0]), 0.8 / (b[1] - b[0])),
    na = (p: [number, number]): V2 => [(p[0] - (a[0] + a[1]) / 2) * k, (p[1] - (b[0] + b[1]) / 2) * k * SMER_Y],
    // bod se nechá, až když je od posledního kousek
    ridce = (L: V2[]) =>
      L.filter(((p: V2 | null) => (q: V2) => (!p || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.014 ? ((p = q), true) : false))(null));
  DESKA = { L: P.map(q => ridce(q.map(na))).filter(q => q.length > 7), na: (lat, lon) => na(project(lat, lon)) };
  return DESKA;
}
/** Projekce mapy má sever nahoře v záporném y. */
const SMER_Y = -1;
const mx2 = (L: number[]): [number, number] => L.reduce((o, v) => [Math.min(o[0], v), Math.max(o[1], v)] as [number, number], [1e9, -1e9]);
/** Dispečerská deska: plech, mosazný obrys Svazu a žárovka za každý kraj. Rodný svítí červeně, odkud hráč něco má, ten teple. */
function svetelnaMapa(g: GB, txt: string) {
  const z = -0.44,
    D = deska(),
    sviti = txt.split(',').filter(k => HLAVNI[k]),
    kde = (k: string) => D.na(MESTO[HLAVNI[k]].lat, MESTO[HLAVNI[k]].lon);
  kv(g, 0, 1.12, z - 0.03, 1.78, 1.02, 0.04, '#2a1c13', { b: 0.012 });
  kv(g, 0, 1.165, z - 0.004, 1.69, 0.93, 0.02, '#111a18', { b: 0.004 });
  for (const m of [-1, 1])
    for (const n of [0, 1]) {
      valec(g, [m * 0.86, 1.15 + n * 0.96, z], [m * 0.86, 1.15 + n * 0.96, z + 0.014], 0.011, MOS, 8, { e: LESK });
    }
  g.push().t(0, 1.63, z + 0.018);
  for (const L of D.L) {
    // země je o stupeň světlejší než moře a po břehu běží mosazný drát
    ext(g, L, 0.004, '#22322c', '#1a2622');
    pipe(
      g,
      [...L, L[0]].map(([x, y]) => [x, y, 0.006] as V3),
      0.0032,
      '#a8843c',
      { seg: 4, e: LESK }
    );
  }
  // mřížka poledníků: tenké rysky, ať je vidět, že je to přístroj, a ne obraz
  for (let i = -3; i <= 3; i++) kv(g, i * 0.24, -0.44, -0.004, 0.0022, 0.88, 0.003, '#2c3d38', { plain: true });
  for (let i = -1; i <= 1; i++) kv(g, 0, i * 0.24, -0.004, 1.62, 0.0022, 0.003, '#2c3d38', { plain: true });
  const doma = sviti[0] && kde(sviti[0]);
  for (const k of sviti.slice(1)) {
    // vlákno od domova ke každému kraji, prohnuté jako drát na tabuli
    const q = kde(k),
      [c, e] = zar('#ff9a3c', 1.1);
    if (doma)
      pipe(
        g,
        crv(
          [
            [doma[0], doma[1], 0.012],
            [(doma[0] + q[0]) / 2, (doma[1] + q[1]) / 2 + 0.03, 0.02],
            [q[0], q[1], 0.012]
          ],
          10
        ),
        0.0034,
        c,
        { seg: 4, e }
      );
  }
  for (const k of Object.keys(HLAVNI)) {
    if (!MESTO[HLAVNI[k]] || k === 'moskva') continue;
    const [x, y] = kde(k),
      ma = sviti.includes(k),
      [c, e] = ma ? zar(k === sviti[0] ? '#ff4a30' : '#ffc061', 2.6) : [C('#3a3a34'), 0];
    valec(g, [x, y, 0.002], [x, y, 0.014], ma ? 0.03 : 0.02, MOS, 10, { e: LESK });
    // kolem rozsvícené žárovky je na plechu vidět záře
    if (ma) {
      const [h, f] = zar(k === sviti[0] ? '#c8341c' : '#c9782a', 0.5);
      valec(g, [x, y, 0.004], [x, y, 0.0075], 0.052, h, 16, { e: f });
    }
    valec(g, [x, y, 0.012], [x, y, ma ? 0.044 : 0.026], ma ? 0.021 : 0.0125, c, 10, { e, R2: ma ? 0.014 : 0.008 });
    disc(g.push().t(x, y, ma ? 0.0445 : 0.0265), ma ? 0.0145 : 0.0085, c, { seg: 10, e });
    g.pop();
    if (ma) {
      const [h, f] = zar(k === sviti[0] ? '#c8341c' : '#c9782a', 0.5);
      disc(g.push().t(x, y, 0.0078), 0.052, h, { seg: 16, e: f });
      g.pop();
    }
  }
  g.pop();
  // štítek a páčka: patřilo to na nádraží
  kv(g, 0, 1.135, z + 0.012, 0.3, 0.032, 0.006, MOS, { b: 0.002, e: LESK });
  valec(g, [0.7, 1.15, z + 0.012], [0.7, 1.15, z + 0.03], 0.016, '#5c5f60', 9);
  nos(g, [0.7, 1.15, z + 0.03], [0.715, 1.18, z + 0.055], 0.008, 0.008, '#8a2f22');
}
/** Čára křídou: trochu křivá a místy přerušená. */
const krida = (g: GB, L: V2[], c: Cl, t = 0.016) => {
  for (let i = 1; i < L.length; i++)
    nos(g, [L[i - 1][0], L[i - 1][1], 0], [L[i][0], L[i][1], 0], t, 0.004, c, { up: [0, 0, 1], cap: false, e: -0.2 });
};
/** Dům, kde se svítí, a vagon, ze kterého se do něj šlo. */
function dumKridou(g: GB, k: number) {
  const B = '#d9d4c4',
    Z = '#e0b95a',
    M = '#8fb0c0';
  g.push()
    .t(0, 1.2 * (1 - k), -0.488)
    .s(k, k, 1);
  krida(
    g,
    [
      [0.12, 0.72],
      [0.13, 1.5],
      [0.72, 1.52],
      [0.71, 0.72]
    ],
    B
  );
  krida(
    g,
    [
      [0.08, 1.49],
      [0.42, 1.72],
      [0.77, 1.5]
    ],
    B
  );
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = 0.21 + j * 0.25,
        y = 0.84 + i * 0.22;
      q4(
        g,
        [x, y, 0.001],
        [x + 0.14, y + 0.004, 0.001],
        [x + 0.135, y + 0.13, 0.001],
        [x + 0.004, y + 0.126, 0.001],
        Z,
        undefined,
        undefined,
        undefined,
        0.12
      );
      krida(
        g,
        [
          [x, y],
          [x + 0.14, y + 0.004],
          [x + 0.135, y + 0.13],
          [x + 0.004, y + 0.126],
          [x, y]
        ],
        B,
        0.01
      );
    }
  krida(
    g,
    [
      [-0.82, 0.86],
      [-0.81, 1.12],
      [-0.16, 1.1],
      [-0.15, 0.86],
      [-0.82, 0.86]
    ],
    M
  );
  for (let i = 0; i < 3; i++)
    krida(
      g,
      [
        [-0.72 + i * 0.18, 0.95],
        [-0.6 + i * 0.18, 0.95],
        [-0.6 + i * 0.18, 1.04],
        [-0.72 + i * 0.18, 1.04],
        [-0.72 + i * 0.18, 0.95]
      ],
      M,
      0.01
    );
  for (const x of [-0.68, -0.3])
    krida(
      g,
      kruh(0.05, 9).map(([a, b]) => [x + a, 0.8 + b] as V2),
      B,
      0.012
    );
  // lidé mezi vagonem a domem, nejmenší nese světlo
  for (const [x, h] of [
    [-0.09, 0.2],
    [0.0, 0.17],
    [0.07, 0.11]
  ] as V2[]) {
    krida(
      g,
      [
        [x, 0.72],
        [x + 0.004, 0.72 + h]
      ],
      B,
      0.012
    );
    krida(
      g,
      kruh(0.022, 7).map(([a, b]) => [x + a, 0.745 + h + b] as V2),
      B,
      0.009
    );
  }
  napis(g.push().t(-0.45, 1.3, 0.002), 'МЫ ДОМА', 0.085, B, { t: 0.011 });
  g.pop();
  g.pop();
}
export const PAMETNI: Record<string, Kresli> = {
  /** plechová lucerna na háku, kterou si kluk přinesl z lesa */
  lucerna_hak(g, _r, o) {
    const [c, e] = zar('#ffb84e', 1.1),
      P = '#4a4f4c';
    g.push().t(0, 0, -0.46);
    kv(g, 0, 1.72, 0, 0.12, 0.16, 0.03, DREVO, { b: 0.01 });
    pipe(
      g,
      [
        [0, 1.84, 0.02],
        [0, 1.88, 0.12],
        [0, 1.85, 0.2],
        [0, 1.79, 0.2]
      ],
      0.009,
      OCEL,
      { seg: 5 }
    );
    pipe(
      g,
      kruh(0.085, 14, 0.2, 0)
        .slice(0, 8)
        .map(([x, y, z]) => [x, y + 1.7, z] as V3),
      0.005,
      OCEL,
      { seg: 4 }
    );
    g.push().t(0, 1.34, 0.2);
    rot(
      g,
      [
        [0, 0],
        [0.085, 0],
        [0.09, 0.05],
        [0.06, 0.07]
      ],
      P,
      { seg: 10 }
    );
    rot(
      g,
      [
        [0.055, 0.07],
        [0.07, 0.14],
        [0.065, 0.23],
        [0.045, 0.27]
      ],
      o.on === false ? '#7d8f94' : c,
      { seg: 10, e: o.on === false ? -0.6 : e }
    );
    for (const x of [-0.082, 0.082]) nos(g, [x, 0.04, 0], [x, 0.31, 0], 0.012, 0.012, P, { cap: false });
    rot(
      g,
      [
        [0.075, 0.27],
        [0.05, 0.31],
        [0.05, 0.34],
        [0.02, 0.37],
        [0, 0.375]
      ],
      P,
      { seg: 10 }
    );
    g.pop();
    napis(g.push().t(0, 1.08, 0.012), 'МИША', 0.1, '#d8d3c2', { t: 0.012 });
    g.pop();
    g.pop();
  },
  krida_zed: g => dumKridou(g, 1),
  /** tatáž kresba tam, kde je zdi málo */ krida_mala: g => dumKridou(g, 0.56),
  /** a na desce z bedny: na vzorovanou stěnu jurty se křídou nekreslí */ krida_deska(g) {
    for (let i = 0; i < 4; i++) {
      g.push().t(0, 0.76 + i * 0.235, -0.475);
      g.box(0.98, 0.225, 0.03, ['#4a3b2b', '#433526', '#51412f', '#463829'][i], { bev: 0.01 } as any);
      g.pop();
    }
    for (const x of [-0.36, 0.36]) {
      g.push().t(x, 0.74, -0.458);
      g.box(0.06, 0.96, 0.015, '#5d4b36');
      g.pop();
    }
    g.push().t(0, 0, 0.045);
    dumKridou(g, 0.5);
    g.pop();
  },
  mapa_svaz: (g, _r, o) => svetelnaMapa(g, o.txt || 'stred'),
  trofej(g, r, o) {
    const k = o.txt || 'sever',
      m = /^m(\d)$/.exec(k);
    prapor(g, m ? CTVRTI_M[+m[1]].barva : PANI[k]?.l === '#2b2a30' || !PANI[k] ? '#5a2f24' : PANI[k].l);
    g.push().t(0, 1.6, -0.27);
    if (m) vezicka(g, CTVRTI_M[+m[1]].svetlo);
    else (ZNAK[k] || ZNAK.moskva)(g);
    g.pop();
  },
  zbran_zed(g, r, o) {
    const [h, q, kr, jm, up] = (o.txt || 'puska').split('|'),
      z = -0.4;
    // světlé plátno v dřevěném rámu, aby tmavá zbraň vynikla, dva háky a mosazný štítek
    kv(g, 0, 1.36, z - 0.05, 1.72, 0.62, 0.02, '#b9a67c', { b: 0.004 });
    for (const m of [0, 1]) kv(g, 0, 1.34 + m * 0.62, z - 0.045, 1.78, 0.045, 0.045, DREVO, { b: 0.01 });
    for (const m of [-1, 1]) kv(g, m * 0.87, 1.34, z - 0.045, 0.045, 0.66, 0.044, DREVO, { b: 0.01 });
    kv(g, 0, 1.41, z - 0.036, 0.26, 0.055, 0.008, MOS, { b: 0.003, e: LESK });
    for (const m of [-1, 1])
      pipe(
        g,
        crv(
          [
            [m * 0.3, 1.63, z - 0.04],
            [m * 0.3, 1.615, z + 0.085],
            [m * 0.3, 1.68, z + 0.1]
          ],
          7
        ),
        0.013,
        OCEL,
        { seg: 6, cap: true }
      );
    const T = zbranOdlitek(h, +q || 0, kr || undefined, jm || undefined, up ? up.split('+') : undefined);
    if (!T) return;
    // na délku vodorovně, naplocho ke zdi: co je široké do stran (kuše, kosa), to se otočí
    const { o: osa, s, t, r: R } = T,
      dl = R[osa === 'z' ? 2 : 1],
      ze = osa === 'z' ? R[0] : R[2],
      vy = osa === 'z' ? R[1] : R[0],
      naplocho = ze > vy,
      // na háky přijde topůrko, ne prostředek obrysu
      v = osa === 'z' ? (naplocho ? 0 : 1) : naplocho ? 2 : 0,
      S = [...s] as typeof s;
    S[v] = t[v];
    // malé zbraně se zvětší, ať je z chodby vidět, co to je
    const m = Math.min(1.9, Math.max(1.15, 1.45 / dl), 0.82 / Math.max(ze, vy));
    g.push()
      .t(0, 1.68, z - 0.02 + (Math.min(ze, vy) / 2) * m)
      .s(m);
    if (osa === 'z') g.ry(PI / 2);
    else g.rz(-PI / 2);
    if (naplocho) osa === 'z' ? g.rz(PI / 2) : g.ry(PI / 2);
    g.t(-S[0], -S[1], -S[2]);
    g.pridej(T.tvar);
    g.pop();
  },
  koutek(g, r, o) {
    const n = +(o.txt || 0) % 8,
      z = -0.12,
      L = ['#8a3a30', '#35566e', '#5f7348', '#b08a3e', '#6b4a68', '#9c5a34'][r.int(0, 5)];
    // bedýnka od střeliva místo nočního stolku, na ní šátek, pod ní kufřík
    kv(g, 0, 0, z, 0.78, 0.05, 0.5, '#4a3524', { b: 0.008 });
    for (const m of [-1, 1]) kv(g, m * 0.365, 0.05, z, 0.05, 0.42, 0.5, '#6a4c30', { b: 0.008 });
    kv(g, 0, 0.47, z, 0.84, 0.045, 0.56, '#7a5836', { b: 0.01 });
    kv(g, 0.02, 0.05, z + 0.02, 0.56, 0.3, 0.4, '#5b3a2a', { b: 0.02 });
    for (const m of [-1, 1]) kv(g, 0.02 + m * 0.18, 0.05, z + 0.024, 0.04, 0.305, 0.405, '#2f1f16', { b: 0.006 });
    pipe(
      g,
      crv(
        [
          [-0.05, 0.22, z + 0.225],
          [-0.04, 0.25, z + 0.25],
          [0.08, 0.25, z + 0.25],
          [0.09, 0.22, z + 0.225]
        ],
        8
      ),
      0.01,
      '#2f1f16',
      { seg: 5 }
    );
    patch(
      g,
      8,
      8,
      (u, v) => {
        const x = (u - 0.5) * 0.62,
          y = lp(-0.28, 0.42, v),
          pres = Math.max(0, y - 0.29);
        return [x, 0.52 - pres * 0.95 + 0.004 * Math.sin(u * 20), z + Math.min(0.292, y) + pres * 0.06];
      },
      (p, u, v) => (v > 0.9 || Math.abs(u - 0.5) > 0.44 ? C('#d0c29c') : C(L)),
      { both: true }
    );
    // fotka v rámečku a svíčka v plechovce má každý
    g.push()
      .t(-0.24, 0.525, z - 0.12)
      .ry(0.35)
      .rx(-0.14);
    kv(g, 0, 0, 0, 0.17, 0.22, 0.018, MOS, { b: 0.006, e: LESK });
    kv(g, 0, 0.022, 0.004, 0.13, 0.175, 0.018, '#b8a888', { b: 0.002 });
    for (const [x, h, c] of [
      [-0.026, 0.075, '#4a4038'],
      [0.03, 0.062, '#6a5a4c']
    ] as [number, number, Cl][]) {
      kv(g, x, 0.03, 0.012, 0.042, h, 0.006, c, { b: 0.002 });
      disc(g.push().t(x, 0.03 + h + 0.017, 0.0195), 0.017, '#d8bc9a', { seg: 8 });
      g.pop();
    }
    g.pop();
    const [c, e] = zar('#ffc070', 2.2);
    rot(
      g.push().t(0.3, 0.522, z - 0.14),
      [
        [0, 0],
        [0.042, 0],
        [0.042, 0.075],
        [0.034, 0.075],
        [0.03, 0.05],
        [0, 0.05]
      ],
      OCEL,
      { seg: 10, e: LESK }
    );
    rot(
      g,
      [
        [0, 0.06],
        [0.009, 0.075],
        [0, 0.112]
      ],
      c,
      { seg: 6, e }
    );
    g.pop();
    g.push().t(0.03, 0.525, z + 0.05);
    if (n === 0) {
      // nářadí na hadru
      valec(g, [-0.12, 0.018, 0.02], [0.1, 0.018, -0.05], 0.011, OCEL, 7);
      valec(g, [0.1, 0.018, -0.05], [0.16, 0.018, -0.07], 0.018, '#a8402e', 7);
      pipe(
        g,
        [
          [-0.1, 0.014, 0.09],
          [0.06, 0.014, 0.1]
        ],
        0.012,
        '#6a6e70',
        { seg: 6, cap: true }
      );
      pipe(
        g,
        kruh(0.026, 10).map(([x, y]) => [x + 0.085, 0.014, y + 0.1] as V3),
        0.011,
        '#6a6e70',
        { seg: 5 }
      );
    } else if (n === 1) {
      // hromádka knih a brýle
      [0.2, 0.18, 0.17].forEach((w, i) => {
        g.push()
          .t(0, i * 0.036, 0)
          .ry(0.2 - i * 0.25);
        kv(g, 0, 0, 0, w, 0.034, w * 0.72, (['#7a2f28', '#2f4a5e', '#8a6a34'] as Cl[])[i], { b: 0.004 });
        kv(g, 0.004, 0.005, 0.004, w - 0.004, 0.024, w * 0.72, '#d8ccaa', { b: 0.001 });
        g.pop();
      });
      for (const m of [-1, 1])
        pipe(
          g,
          kruh(0.022, 10).map(([x, y]) => [x + m * 0.028, 0.115, y] as V3),
          0.0035,
          '#2a2624',
          { seg: 4 }
        );
    } else if (n === 2) {
      // harmonika
      for (let i = 0; i < 9; i++) kv(g, -0.08 + i * 0.02, 0, 0, 0.012, 0.13 - (i % 2) * 0.012, 0.12, i % 2 ? '#1f1a18' : '#a8402e', { b: 0.002 });
      for (const m of [-1, 1]) kv(g, m * 0.115, 0, 0, 0.05, 0.14, 0.13, '#5a2f20', { b: 0.008, e: LESK });
      for (let i = 0; i < 5; i++) (blob(g.push().t(0.144, 0.03 + i * 0.021, 0.02), 0.006, 0.006, 0.006, '#e6dcc4', { seg: 5, n: 3 }), g.pop());
    } else if (n === 3) {
      // rozehrané šachy
      kv(g, 0, 0, 0, 0.26, 0.016, 0.26, '#4a2f1c', { b: 0.003 });
      for (let i = 0; i < 36; i++)
        if ((i + Math.floor(i / 6)) % 2)
          kv(g, -0.1 + (i % 6) * 0.04, 0.014, -0.1 + Math.floor(i / 6) * 0.04, 0.04, 0.004, 0.04, '#d8c8a0', { b: 0, plain: true } as any);
      for (const [x, y, d] of [
        [-0.1, -0.06, 0],
        [-0.02, -0.1, 0],
        [0.02, 0.02, 0],
        [0.1, -0.02, 1],
        [-0.06, 0.06, 1],
        [0.06, 0.1, 1]
      ])
        (rot(
          g.push().t(x, 0.018, y),
          [
            [0.014, 0],
            [0.006, 0.02],
            [0.012, 0.035],
            [0, 0.05]
          ],
          d ? '#2a1a12' : '#e0d2ae',
          { seg: 7 }
        ),
          g.pop());
    } else if (n === 4) {
      // kytka v plechovce
      rot(
        g,
        [
          [0, 0],
          [0.05, 0],
          [0.052, 0.1],
          [0.044, 0.1],
          [0, 0.085]
        ],
        '#a8584a',
        { seg: 11, e: LESK }
      );
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          h = 0.1 + r.f(0.05, 0.15);
        pipe(
          g,
          crv(
            [
              [0, 0.08, 0],
              [Math.cos(a) * 0.03, h, Math.sin(a) * 0.03],
              [Math.cos(a) * 0.1, h + 0.02, Math.sin(a) * 0.1]
            ],
            6
          ),
          [0.004, 0.006, 0.016, 0.02, 0.012, 0.002],
          mx('#3f6a34', '#7fa04a', r()),
          { seg: 4 }
        );
      }
      blob(g.push().t(0.01, 0.27, 0.01), 0.022, 0.018, 0.022, '#e0503a', { seg: 7, n: 4 });
      g.pop();
    } else if (n === 5) {
      // plyšový medvěd
      const B = '#8a6238';
      blob(g.push().t(0, 0.07, 0), 0.062, 0.07, 0.052, B, { seg: 9, n: 7 });
      g.pop();
      blob(g.push().t(0, 0.165, 0.005), 0.05, 0.046, 0.046, B, { seg: 9, n: 7 });
      for (const m of [-1, 1]) {
        blob(g.push().t(m * 0.038, 0.036, 0), 0.018, 0.018, 0.012, B, { seg: 6, n: 4 });
        g.pop();
        blob(g.push().t(m * 0.018, 0.008, 0.043), 0.006, 0.006, 0.005, '#17120e', { seg: 5, n: 3 });
        g.pop();
        blob(g.push().t(m * 0.045, -0.145, 0.05), 0.024, 0.022, 0.04, B, { seg: 7, n: 5 });
        g.pop();
        blob(g.push().t(m * 0.065, -0.08, 0.02), 0.018, 0.038, 0.018, B, { seg: 7, n: 5 });
        g.pop();
      }
      blob(g.push().t(0, -0.012, 0.044), 0.02, 0.015, 0.014, '#c9a878', { seg: 7, n: 4 });
      g.pop();
      g.pop();
    } else if (n === 6) {
      // tranzistorák s anténou
      const [q, w] = zar('#ffd27a', 0.9);
      kv(g, 0, 0, 0, 0.24, 0.14, 0.07, '#3f6f6a', { b: 0.012 });
      disc(g.push().t(-0.055, 0.07, 0.037), 0.046, '#1c1a18', { seg: 14 });
      g.pop();
      kv(g, 0.06, 0.085, 0.004, 0.09, 0.028, 0.068, q, { b: 0.002, e: w });
      for (const m of [0, 1]) (blob(g.push().t(0.04 + m * 0.045, 0.04, 0.036), 0.014, 0.014, 0.008, '#d8c8a0', { seg: 7, n: 3 }), g.pop());
      valec(g, [0.1, 0.14, -0.02], [0.19, 0.36, -0.04], 0.004, '#c4c8cc', 5);
    } else {
      // zrcátko, hřeben a voňavka
      g.push().t(-0.04, 0.09, -0.02).rx(-0.25);
      disc(g, 0.066, '#9fb4bc', { seg: 16, ry: 0.08, e: -0.6 });
      pipe(
        g,
        kruh(0.068, 18).map(([x, y, z]) => [x, y * 1.2, z] as V3),
        0.007,
        MOS,
        { seg: 5 }
      );
      g.pop();
      kv(g, 0.02, 0, 0.09, 0.13, 0.01, 0.03, '#a8402e', { b: 0.002 });
      rot(
        g.push().t(0.11, 0, 0.0),
        [
          [0, 0],
          [0.03, 0],
          [0.034, 0.05],
          [0.012, 0.07],
          [0.012, 0.095],
          [0, 0.1]
        ],
        '#c07a9a',
        { seg: 9, e: -0.4 }
      );
      g.pop();
    }
    g.pop();
  }
};
export const NA_ZDI_PAMET = ['trofej', 'zbran_zed', 'mapa_svaz', 'lucerna_hak', 'krida_zed', 'krida_mala', 'krida_deska'];
export const SVETLA_PAMET = { lucerna_hak: { color: 0xffb45c, int: 5, dist: 6, y: 1.5, flicker: 0.3 } };

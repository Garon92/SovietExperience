// POZOR, PROZRAZUJE: co na dvorech zbylo po těch, kdo tu žili, utíkali a slavili.
// Tvary berou ze stavebnic props-street.ts, dominanty.ts a props-vnitrek.ts. Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { C3, Cl, CF, PI, TAU, V2, V3, mx, dk, lp, nz, q4, t3, patch, pipe, disc, blob, mound, debris, tyre, fire, txt } from './props-street';
import { Kresli, Svetlo, kv, lano, nos, rot, slovnik, zar } from './dominanty';
import { fosna, kr, lahev, latka, nadoba, nater, svicka, vod } from './props-vnitrek';
import { addProp } from './props';
import { jeSnih, SEZ } from './sezona';

const snezi = jeSnih;
/** Je na kluzišti led, nebo jen prach? Podle toho se kreslí i bruslí. */
export const jeLed = () => SEZ.led || snezi();
/** Kde ve třídě stojí lavice a kde v nich sedí děti: tři řady po čtyřech, zády k příchozímu. */
const LAVICE = [-0.75, 0.55, 1.85];
export const TRIDA: [number, number][] = LAVICE.flatMap(z => [-1.72, -0.58, 0.58, 1.72].map(x => [x, z] as [number, number]));
/** Tesaný led: dole průhledně modrý, nahoře bílý od jinovatky, s prasklinami. */
const LED = (p: V3): C3 =>
  mx(
    mx('#5fa6c6', '#c6e6f1', clamp01(p[1] / 1.7) * 0.8 + 0.3 * nz(p[0] * 6, p[1] * 5 + p[2] * 4)),
    '#eef8fb',
    nz(p[0] * 13 + 3, p[1] * 11) > 0.72 ? 0.6 : 0.05
  );
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Plechovka od konzervy místo vázy. */
const nadoba0 = (g: GB, x: number, z: number) =>
  g.at(x, 0, z, q =>
    rot(
      q,
      [
        [0.075, 0],
        [0.08, 0.24]
      ],
      '#7f7a6c',
      { seg: 9, both: true }
    )
  );
/** Socha na podstavci. V teple je celá nižší a oblejší a stojí v kaluži. */
const led = (g: GB, r: Rng, f: (g: GB) => void, w = 0.86) => {
  const taje = !jeSnih() && !SEZ.mrzne;
  kv(g, 0, 0, 0, w, 0.18, 0.84, LED, { b: 0.03, e: -0.9 });
  if (taje)
    g.at(0.04, 0.012, 0.05, q => {
      q.push().rx(-PI / 2);
      disc(q, w * 0.72, '#6f8790', { seg: 14, mid: '#8fa9b2' });
      q.pop();
    });
  g.push().t(0, taje ? 0.12 : 0.16, 0);
  if (taje) g.s(1.02, 0.84, 1.06);
  f(g);
  g.pop();
  for (let i = 0; i < 7; i++) g.at(r.f(-w * 0.6, w * 0.6), 0, r.f(0.3, 0.47), q => blob(q, 0.05, 0.035, 0.05, '#d5ebf3', { seg: 5, n: 3 }));
};
/** Člověk z ledu, vysoký v metrech: dlouhý kabát, ruce složené, na hlavě šátek nebo čepice. */
const postavaL = (g: GB, r: Rng, v: number, satek: boolean) => {
  const k = v / 1.6,
    b = r.f(-0.05, 0.05);
  g.push()
    .rz(b * 0.4)
    .s(k);
  rot(
    g,
    [
      [0.29, 0],
      [0.31, 0.08],
      [0.24, 0.5],
      [0.175, 0.88],
      [0.21, 1.1],
      [0.2, 1.24],
      [0.085, 1.33],
      [0.07, 1.4]
    ],
    LED,
    { seg: 12, e: -0.9 }
  );
  g.at(0, 1.5, 0.01, q => blob(q, 0.105, 0.13, 0.115, LED, { seg: 10, n: 7, e: -0.9 }));
  if (satek) {
    g.at(0, 1.525, -0.02, q => blob(q, 0.135, 0.15, 0.135, '#e4f3f8', { seg: 10, n: 6, e: -0.9 }));
    g.at(0, 1.5, 0.06, q => blob(q, 0.085, 0.1, 0.09, LED, { seg: 8, n: 6, e: -0.9 }));
    t3(g, [-0.13, 1.42, -0.06], [0.13, 1.42, -0.06], [0, 1.12, -0.21], '#e4f3f8');
  } else g.at(0, 1.62, 0, q => blob(q, 0.135, 0.08, 0.135, '#e4f3f8', { seg: 10, n: 5, e: -0.9 }));
  for (const s of [-1, 1])
    pipe(
      g,
      [
        [s * 0.2, 1.2, 0],
        [s * 0.27, 0.98, 0.07],
        [s * 0.05, 0.93, 0.22]
      ],
      [0.07, 0.06, 0.045],
      LED,
      { seg: 6, e: -0.9 }
    );
  g.pop();
};
/** Čím je tu zaváté: sníh, v teple prach. */
const navat = (): Cl => (snezi() ? '#b8c4ce' : '#8d7a58');
/** Jiná věc z rejstříku postavená dovnitř téhle. */
const vec = (
  g: GB,
  r: Rng,
  k: string,
  x: number,
  z: number,
  ry = 0,
  o: { on?: boolean; broken?: boolean; y?: number; rz?: number; rx?: number; s?: number } = {}
) => {
  g.push()
    .t(x, o.y ?? 0, z)
    .ry(ry);
  if (o.rx) g.rx(o.rx);
  if (o.rz) g.rz(o.rz);
  if (o.s) g.s(o.s);
  addProp(g, k as any, r.int(1, 1e9), o);
  g.pop();
};
const kufr = (g: GB, x: number, y: number, z: number, w: number, h: number, d: number, c: Cl, ry = 0, rz = 0) => {
  g.push().t(x, y, z).ry(ry).rz(rz);
  kv(g, 0, 0, 0, w, h, d, nater(c, x * 7, 0.1, 0.15), { b: 0.03 });
  for (const s of [-0.3, 0.3]) kr(g, s * w, -0.004, 0, 0.05, h + 0.01, d + 0.012, dk(c, 0.55));
  kr(g, 0, h - 0.02, 0, w * 0.26, 0.045, 0.04, '#2a2420');
  for (const s of [-1, 1]) kr(g, s * w * 0.36, h * 0.55, d / 2 + 0.004, 0.05, 0.06, 0.012, '#b09a60');
  g.pop();
};
const ranec = (g: GB, x: number, z: number, R: number, c: Cl, y = 0) => {
  g.push().t(x, y + R * 0.72, z);
  blob(g, R, R * 0.78, R * 0.92, p => mx(c, dk(c, 0.55), nz(p[0] * 9, p[1] * 9, p[2] * 9)), { amp: 0.12, s: x * 5, pow: 0.9 });
  for (const s of [-1, 1]) {
    g.push()
      .t(0, R * 0.74, 0)
      .rz(s * 0.8);
    kv(g, 0, 0, 0, 0.09, R * 0.42, 0.07, dk(c, 1.15), { plain: true });
    g.pop();
  }
  g.pop();
};
const kocar = (g: GB, x: number, z: number, ry: number, c: Cl, sn: boolean) => {
  g.push().t(x, 0, z).ry(ry);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      g.push()
        .t(a * 0.24, 0.15, b * 0.21)
        .ry(PI / 2)
        .ry(PI / 2);
      disc(g, 0.15, '#1f1d1b', { seg: 9, mid: '#8a877d' });
      g.pop();
      nos(g, [a * 0.24, 0.15, b * 0.19], [-a * 0.2, 0.52, b * 0.19], 0.025, 0.025, '#8a877d');
    }
  nadoba(
    g,
    0.72,
    0.42,
    [
      [0.32, 0.46],
      [0.45, 0.6],
      [0.5, 0.82]
    ] as V2[],
    c,
    { seg: 12, flat: true }
  );
  // bouda
  g.push().t(-0.2, 0.8, 0);
  patch(
    g,
    6,
    4,
    (u, v) => {
      const a = lp(0.1, PI * 0.62, u),
        b = lp(-PI / 2, PI / 2, v);
      return [-Math.cos(a) * 0.26 * Math.cos(b) - 0.02, Math.sin(a) * 0.36 * Math.cos(b * 0.55), Math.sin(b) * 0.24];
    },
    (_, u) => dk(c, 0.75 + 0.35 * u),
    { both: true }
  );
  g.pop();
  pipe(
    g,
    [
      [0.3, 0.7, -0.18],
      [0.62, 0.98, -0.18],
      [0.62, 0.98, 0.18],
      [0.3, 0.7, 0.18]
    ],
    0.018,
    '#b5b2a8',
    { seg: 4 }
  );
  if (sn) g.at(0.1, 0.8, 0, q => mound(q, 0.28, 0.2, 0.14, '#c3ced6', { s: x }));
  else vod(g, -0.05, -0.17, 0.34, 0.17, 0.79, '#c9bda0');
  g.pop();
};
const zidlicka = (g: GB, x: number, z: number, ry: number, c: Cl, lezi = false) => {
  g.push()
    .t(x, lezi ? 0.2 : 0, z)
    .ry(ry);
  if (lezi) g.rx(-PI / 2).t(0, -0.2, 0.05);
  const f = fosna(c, x * 3, 1, 0.2);
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1]
  ])
    nos(g, [a * 0.18, 0, b * 0.18], [a * 0.18, b < 0 ? 0.92 : 0.44, b * 0.18], 0.04, 0.04, f);
  kv(g, 0, 0.44, 0, 0.42, 0.04, 0.42, f, { b: 0.01 });
  for (const y of [0.62, 0.8]) kv(g, 0, y, -0.18, 0.38, 0.08, 0.03, f, { plain: true });
  g.pop();
};
/** Žárovky nebo papírové ozdoby na šňůře mezi dvěma body. */
const snura = (g: GB, a: V3, b: V3, pr: number, n: number, on: boolean, papir = false) => {
  lano(g, a, b, pr, 0.012, '#1d1b19', 8);
  const K = ['#e8b050', '#d8553a', '#6fb27c', '#5f8fc8', '#e8b050'];
  for (let i = 1; i < n; i++) {
    const t = i / n,
      p: V3 = [lp(a[0], b[0], t), lp(a[1], b[1], t) - pr * 4 * t * (1 - t), lp(a[2], b[2], t)];
    if (papir) {
      const c = K[i % 5];
      t3(g, [p[0] - 0.09, p[1], p[2]], [p[0], p[1] - 0.2, p[2]], [p[0] + 0.09, p[1], p[2]], c, dk(c, 0.7), c);
      t3(g, [p[0] + 0.09, p[1], p[2]], [p[0], p[1] - 0.2, p[2]], [p[0] - 0.09, p[1], p[2]], c, dk(c, 0.7), c);
    } else {
      const [k, e] = zar(K[i % 5], 0.9);
      kr(g, p[0], p[1] - 0.13, p[2], 0.07, 0.1, 0.07, on ? k : dk(K[i % 5], 0.4), { e: on ? e : -0.4 });
    }
  }
};
/** Závěj kolem něčeho velkého: kopce po stranách, menší nahoře. */
const zavate = (g: GB, r: Rng, w: number, d: number, h: number) => {
  const c = navat();
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1;
    g.push().t(lp(-w / 2, w / 2, (i + 0.5) / 6), -0.05, s * d * 0.4);
    mound(g, r.f(1.5, 2.3), r.f(0.8, 1.15), h * r.f(0.45, 0.8), c, { s: i * 7 + r.f(0, 5), seg: 16, n: 6, amp: 0.22 });
    g.pop();
  }
};

export const DEF_DVORY = slovnik({
  zavazadla: { w: 3, d: 2, h: 1.3, solid: true, box: 'kufr', cs: 'Zavazadla' },
  svatba: { w: 5, d: 3, h: 2.6, solid: true, box: 'kuchyn', cs: 'Svatební stůl' },
  konvoj: { w: 8, d: 3, h: 3, solid: true, box: 'bedna', cs: 'Zapadlý náklaďák' },
  fronta_vedra: { w: 5, d: 1, h: 1.4, solid: true, cs: 'Fronta' },
  kluziste: { w: 8, d: 6, h: 1.1, solid: true, cs: 'Kluziště' },
  snehulaci: { w: 3, d: 2, h: 1.9, solid: true, cs: 'Sněhuláci' },
  kinecko: { w: 5, d: 4, h: 2.9, solid: true, cs: 'Dvorní kino' },
  vanocka: { w: 2, d: 2, h: 6.4, solid: true, cs: 'Ozdobený strom' },
  barikada_ulice: { w: 5, d: 3, h: 1.8, solid: true, box: 'odpad', cs: 'Barikáda' },
  detska_kola: { w: 2, d: 1, h: 1, solid: true, cs: 'Dětská kola' },
  lod_dvur: { w: 7, d: 3, h: 3.4, solid: true, box: 'truhlarna', cs: 'Rozestavěná loď' },
  pevnost: { w: 4, d: 3, h: 1.9, solid: true, box: 'krabice', cs: 'Dětská pevnost' },
  kresby_krida: { w: 4, d: 3, h: 0, solid: false, cs: 'Kresby' },
  ohen_nabytek: { w: 3, d: 3, h: 1.4, solid: true, box: 'odpad', cs: 'Ohořelý nábytek' },
  shoz: { w: 3, d: 3, h: 1.6, solid: true, box: 'zasoby', cs: 'Shozená bedna' },
  obyvak_venku: { w: 5, d: 4, h: 2.2, solid: true, box: 'obyvak', cs: 'Obývák venku' },
  kocarky: { w: 4, d: 1, h: 1.2, solid: true, cs: 'Kočárky' },
  kolejnice: { w: 2, d: 1, h: 2.4, solid: true, cs: 'Poplašná kolejnice' },
  autobus_dum: { w: 10, d: 4, h: 3.6, solid: true, box: 'autobus', cs: 'Obydlený autobus' },
  polni_kuchyne: { w: 3, d: 2, h: 2.3, solid: true, box: 'kuchyn', cs: 'Polní kuchyně' },
  zed_hledani: { w: 10, d: 1, h: 2.7, solid: true, cs: 'Zeď hledaných' },
  ledova_zena: { w: 1, d: 1, h: 2.1, solid: true, cs: 'Ledová socha' },
  ledova_rodina: { w: 2, d: 1, h: 2.1, solid: true, cs: 'Ledová socha' },
  ledovy_kun: { w: 2, d: 1, h: 2.1, solid: true, cs: 'Ledová socha' },
  trida_plachta: { w: 6, d: 6, h: 2.8, solid: true, cs: 'Třída pod plachtou' },
  luzko_plachta: { w: 3, d: 3, h: 2, solid: true, cs: 'Lůžko pod plachtou' },
  budka_ptaci: { w: 1, d: 1, h: 2.6, solid: true, cs: 'Krmítko' },
  sachovnice: { w: 5, d: 5, h: 1.2, solid: true, cs: 'Velké šachy' },
  vrani_hnizdo: { w: 1, d: 1, h: 2.3, solid: true, cs: 'Vraní hnízdo' }
});
type VecDvora = keyof typeof DEF_DVORY;
export const SVETLA_DVORY: Partial<Record<VecDvora, Svetlo>> = {
  svatba: { color: 0xffb35a, int: 9, dist: 10, y: 2 },
  kinecko: { color: 0xbcd0e8, int: 7, dist: 9, y: 1.7, flicker: 0.7 },
  vanocka: { color: 0xffb866, int: 12, dist: 12, y: 3 },
  ohen_nabytek: { color: 0xff8436, int: 9, dist: 12, y: 1.4, flicker: 0.5 },
  obyvak_venku: { color: 0xffc27a, int: 6, dist: 8, y: 1.8 },
  autobus_dum: { color: 0xffb35a, int: 8, dist: 10, y: 1.8, z: 2.2 },
  trida_plachta: { color: 0xffc27a, int: 9, dist: 10, y: 2, z: -0.6 },
  luzko_plachta: { color: 0xffb35a, int: 6, dist: 7, y: 1, flicker: 0.2 },
  polni_kuchyne: { color: 0xff8a40, int: 5, dist: 8, y: 0.8, flicker: 0.4 }
};
export const DVORNI: Record<VecDvora, Kresli> = {
  /** Zlomený kmen a v rozsoše hnízdo z větví. Něco se v něm blýská. */
  vrani_hnizdo(g, r) {
    const s = r.f(0, 40),
      K = (p: V3) => mx('#4a4036', '#857a68', nz(p[0] * 5 + s, p[1] * 2.2, p[2] * 5)),
      y = 1.46;
    pipe(
      g,
      [
        [0, -0.05, 0],
        [0.05, 0.5, 0.02],
        [-0.02, 1.05, 0],
        [0.02, y - 0.12, 0]
      ],
      [0.2, 0.15, 0.13, 0.12],
      K,
      { seg: 9 }
    );
    for (let i = 0; i < 4; i++) {
      const a = i * 1.62 + r.f(-0.2, 0.2),
        L = i === 1 ? 0.95 : r.f(0.5, 0.75);
      pipe(
        g,
        [
          [0.02, y - 0.22, 0],
          [Math.cos(a) * 0.26, y + 0.02, Math.sin(a) * 0.26],
          [Math.cos(a) * 0.4, y + L * 0.62, Math.sin(a) * 0.4],
          [Math.cos(a) * 0.52, y + L, Math.sin(a) * 0.5]
        ],
        [0.085, 0.055, 0.03, 0.012],
        K,
        { seg: 6 }
      );
    }
    // kořeny a pár černých per
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.5;
      pipe(
        g,
        [
          [Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1],
          [Math.cos(a) * 0.3, 0.03, Math.sin(a) * 0.3],
          [Math.cos(a) * 0.45, -0.02, Math.sin(a) * 0.45]
        ],
        [0.07, 0.04, 0.015],
        K,
        { seg: 5 }
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = r.f(0, TAU),
        d = r.f(0.28, 0.55),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        u = r.f(0, TAU);
      t3(
        g,
        [x, 0.02, z],
        [x + Math.cos(u) * 0.16, 0.03, z + Math.sin(u) * 0.16],
        [x + Math.cos(u + 0.35) * 0.1, 0.025, z + Math.sin(u + 0.35) * 0.1],
        '#15161a'
      );
    }
    // hnízdo: věnec z větviček přes sebe, uvnitř vystlané
    g.push().t(0, y + 0.1, 0);
    mound(g, 0.36, 0.36, 0.1, '#3a3026', { s, seg: 12 });
    for (let i = 0; i < 64; i++) {
      const a = r.f(0, TAU),
        v = r(),
        R = 0.3 + 0.1 * v,
        k = r.f(0.35, 0.75) * (r.ch(0.5) ? 1 : -1),
        h = 0.02 + v * 0.2;
      nos(
        g,
        [Math.cos(a) * R, h, Math.sin(a) * R],
        [Math.cos(a + k) * (R + r.f(-0.04, 0.09)), h + r.f(-0.05, 0.09), Math.sin(a + k) * (R + r.f(-0.04, 0.09))],
        0.018,
        0.018,
        dk(r.pick(['#5c4a34', '#7a664a', '#463a2c', '#8c7c62']), r.f(0.8, 1.15))
      );
    }
    disc(
      g
        .push()
        .t(0, 0.1, 0)
        .rx(-PI / 2),
      0.26,
      '#6a5a40',
      { seg: 12 }
    );
    g.pop();
    for (const [x, z, c] of [
      [0.06, 0.08, '#ffe9a0'],
      [-0.1, 0.02, '#dfe8f0'],
      [0.02, -0.1, '#ffd070']
    ] as [number, number, Cl][])
      (kv(
        g
          .push()
          .t(x, 0.11, z)
          .ry(x * 30),
        0,
        0,
        0,
        0.07,
        0.022,
        0.045,
        c,
        { b: 0.008, e: 0.35 }
      ),
        g.pop());
    g.pop();
  },
  /** Kufry, které už nikdo nenaložil. */
  zavazadla(g, r) {
    const K: Cl[] = ['#7a4a2c', '#5a3a28', '#4a5a4a', '#8a6a3c', '#6a3230', '#3f4a5a'];
    kufr(g, -0.9, 0, -0.35, 0.95, 0.62, 0.32, K[0], 0.1);
    kufr(g, -0.1, 0, -0.45, 0.8, 0.52, 0.28, K[3], -0.15);
    kufr(g, -0.85, 0.63, -0.35, 0.7, 0.22, 0.46, K[2], 0.3);
    kufr(g, -0.1, 0.53, -0.42, 0.62, 0.2, 0.42, K[4], -0.1);
    kufr(g, 0.55, 0, 0.1, 0.72, 0.24, 0.5, K[1], 0.7);
    kufr(g, 0.62, 0.25, 0.08, 0.6, 0.2, 0.42, K[5], 0.5);
    ranec(g, 0.95, -0.45, 0.42, '#8a5a5a');
    ranec(g, -0.35, 0.42, 0.34, '#6a7a5a');
    // otevřený kufr, šaty v závěji
    g.push().t(-1.05, 0, 0.55).ry(0.35);
    kv(g, 0, 0, 0, 0.8, 0.12, 0.5, K[3], { plain: true });
    vod(g, -0.36, -0.21, 0.36, 0.21, 0.125, '#c9bda0');
    g.push().t(0, 0.12, -0.25).rx(-1.2);
    kv(g, 0, 0, 0, 0.8, 0.5, 0.06, dk(K[3], 0.9), { plain: true });
    g.pop();
    for (const [x, z, c] of [
      [-0.2, 0.1, '#a8432f'],
      [0.15, -0.05, '#5f7fae'],
      [0.35, 0.4, '#d0c6aa'],
      [-0.5, 0.42, '#6a7a5a']
    ] as [number, number, Cl][])
      g.at(x, 0.1, z, q => blob(q, 0.17, 0.07, 0.13, c, { amp: 0.4, s: x * 9 }));
    g.pop();
    // klec po kanárkovi a medvěd, který tu čeká
    g.at(0.15, 0.73, -0.4, q => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        pipe(
          q,
          [
            [Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14],
            [Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14],
            [0, 0.36, 0]
          ],
          0.008,
          '#b9a45c',
          { seg: 3 }
        );
      }
      disc(q.push().rx(-PI / 2), 0.15, '#6a5a3a');
      q.pop();
    });
    g.push().t(0.6, 0.45, 0.12).ry(0.6);
    blob(g, 0.12, 0.14, 0.1, '#8a6238', { half: false });
    g.at(0, 0.2, 0.01, q => blob(q, 0.09, 0.085, 0.085, '#94693c'));
    for (const s of [-1, 1]) {
      g.at(s * 0.07, 0.28, 0, q => blob(q, 0.03, 0.03, 0.02, '#7a5230', { seg: 6, n: 3 }));
      g.at(s * 0.1, -0.08, 0.1, q => blob(q, 0.045, 0.045, 0.08, '#7a5230', { seg: 6, n: 3 }));
      g.at(s * 0.13, 0.05, 0.05, q => blob(q, 0.04, 0.07, 0.04, '#7a5230', { seg: 6, n: 3 }));
    }
    g.pop();
    if (snezi())
      for (const [x, y, z, w] of [
        [-0.85, 0.86, -0.35, 0.36],
        [-0.1, 0.74, -0.42, 0.3],
        [0.95, 0.72, -0.45, 0.3]
      ])
        g.at(x, y, z, q => mound(q, w, w * 0.6, 0.09, '#c3ced6', { s: x * 3 }));
  },
  /** Prostřeno pro třicet lidí; na židli visí závoj. */
  svatba(g, r, o) {
    const on = !!o.on;
    kv(g, 0, 0.7, 0, 4.2, 0.05, 0.9, '#6a5a44', { plain: true });
    // ubrus s převisem
    const B: Cl = '#ddd8c8';
    vod(g, -2.15, -0.5, 2.15, 0.5, 0.765, B);
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = lp(-2.15, 2.15, i / n),
        b = lp(-2.15, 2.15, (i + 1) / n),
        z = 0.5 + (i % 2 ? 0.05 : 0),
        z2 = 0.5 + (i % 2 ? 0 : 0.05),
        y = 0.42 + 0.05 * Math.sin(i * 1.7);
      q4(g, [a, y, z + 0.04], [b, y, z2 + 0.04], [b, 0.765, 0.5], [a, 0.765, 0.5], dk(B, 0.62), dk(B, 0.74), B, B);
    }
    for (const s of [-1, 1])
      q4(
        g,
        [s * 2.18, 0.42, s * 0.5],
        [s * 2.18, 0.42, -s * 0.5],
        [s * 2.15, 0.765, -s * 0.5],
        [s * 2.15, 0.765, s * 0.5],
        dk(B, 0.6),
        dk(B, 0.6),
        dk(B, 0.95),
        dk(B, 0.95)
      );
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1]) {
        const x = -1.8 + i * 0.6;
        if (r.ch(0.85))
          g.at(x, 0.77, s * 0.3, q => {
            q.push().rx(-PI / 2);
            disc(q, 0.13, '#eceae2', { seg: 10, mid: r.ch(0.4) ? '#8a5a34' : '#d5d2c6' });
            q.pop();
          });
        if (r.ch(0.6)) lahev(g, x + 0.2, 0.77, s * 0.18, 0.12, '#a8c0c8', { r: 0.03, seg: 6 });
        if (r.ch(0.85)) zidlicka(g, x, s * (0.92 + r.f(0, 0.12)), s > 0 ? PI + r.f(-0.3, 0.3) : r.f(-0.3, 0.3), '#7a5636', r.ch(0.22));
      }
    for (const [x, c] of [
      [-1.3, '#3f5a3a'],
      [-0.5, '#5a2a24'],
      [0.9, '#3f5a3a'],
      [1.5, '#c9c3a8']
    ] as [number, Cl][])
      lahev(g, x, 0.77, 0.02, 0.32, c, { r: 0.045 });
    // dort a kytice
    for (const [R, h, y] of [
      [0.24, 0.12, 0.77],
      [0.17, 0.11, 0.89],
      [0.1, 0.1, 1]
    ])
      g.at(0.15, y, 0, q =>
        rot(
          q,
          [
            [R, 0],
            [R, h],
            [0, h]
          ],
          '#e6e0d2',
          { seg: 12 }
        )
      );
    for (let i = 0; i < 9; i++)
      g.at(0.15 + Math.cos(i * 2.4) * 0.07, 1.13, Math.sin(i * 2.4) * 0.07, q =>
        blob(q, 0.05, 0.05, 0.05, ['#b8432f', '#d8a0a8', '#e6e0d2'][i % 3], { seg: 6, n: 3 })
      );
    for (const x of [-0.9, 0.5, 1.9]) svicka(g, x, 0.77, 0, 0.18, on, 0.02);
    // závoj na opěradle v čele stolu
    zidlicka(g, 2.36, 0, -PI / 2, '#8a6a44');
    latka(
      g,
      [2.52, 1, -0.2],
      [2.52, 1, 0.2],
      [2.66, 0.08, 0.42],
      [2.62, 0.05, -0.38],
      6,
      5,
      (p, u) => dk('#e4e6e4', 0.8 + 0.25 * nz(u * 7, p[1] * 3)),
      { zah: 0.12, both: true }
    );
    // tyče se šňůrami papírových zvonků
    for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) nos(g, [s * 2.35, 0, z], [s * 2.35, 2.5, z], 0.06, 0.06, fosna('#8a7250', s + z, 1));
    snura(g, [-2.35, 2.45, -1.3], [2.35, 2.45, -1.3], 0.32, 13, on, true);
    snura(g, [-2.35, 2.45, 1.3], [2.35, 2.45, -1.3], 0.36, 12, on);
    snura(g, [-2.35, 2.45, 1.3], [2.35, 2.45, 1.3], 0.3, 13, on, true);
  },
  /** Náklaďák z kolony, který už nevyjel. */
  konvoj(g, r) {
    g.push().t(0, -0.12, 0).rz(r.f(-0.05, 0.05)).rx(r.f(-0.05, 0.07));
    addProp(g, 'zil', r.int(1, 1e9), { broken: r.ch(0.6) });
    g.pop();
    zavate(g, r, 8, 3, 1.5);
    g.push().t(-2.4, 2.35, 0);
    if (snezi()) mound(g, 1.9, 1.05, 0.34, '#c3ced6', { s: 3 });
    g.pop();
    for (let i = 0; i < 3; i++) kv(g, r.f(-3.4, -1.4), 0, r.f(1.05, 1.35), 0.5, 0.36, 0.4, fosna('#7a6a48', i * 5), { b: 0.02, ry: r.f(0, 1.5) });
  },
  /** Místo ve frontě drží vědro, bidon i židle. */
  fronta_vedra(g, r) {
    const led = snezi();
    // stojan na vodu
    pipe(
      g,
      [
        [-2.2, 0, 0],
        [-2.2, 1.05, 0],
        [-2.05, 1.18, 0],
        [-1.9, 1.05, 0]
      ],
      0.06,
      '#4f6a72',
      { seg: 7 }
    );
    nos(g, [-2.2, 1.2, 0], [-2.62 + 0.1, 1.38, 0], 0.05, 0.05, '#7a3f2c');
    if (led) {
      for (let i = 0; i < 4; i++)
        t3(
          g,
          [-1.96 + i * 0.03, 1.05, 0.02],
          [-1.92 + i * 0.02, r.f(0.25, 0.6), 0],
          [-1.9 + i * 0.03, 1.05, -0.02],
          '#b5cdd9',
          '#dbe8ee',
          '#9dbccd',
          -0.9
        );
      g.at(-1.95, 0, 0, q => mound(q, 0.5, 0.42, 0.24, '#a9c3d2', { s: 2 }));
    }
    let x = -1.35;
    const K: Cl[] = ['#8a8d8a', '#4f7a8a', '#a8432f', '#c9c3ae', '#5f7a4a'];
    for (let i = 0; i < 7; i++) {
      const c = r.pick(K),
        z = r.f(-0.12, 0.12),
        k = i === 3 ? 'z' : i === 5 ? 's' : r.pick(['v', 'v', 'b']);
      if (k === 'v') {
        g.at(x, 0, z, q => {
          rot(
            q,
            [
              [0.11, 0],
              [0.16, 0.3]
            ],
            nater(c, i),
            { seg: 10, both: true }
          );
          q.push()
            .t(0, 0.26, 0)
            .rx(-PI / 2);
          disc(q, 0.15, led ? '#c3d2dc' : '#2c4048', { seg: 10, e: led ? 0 : -0.9 });
          q.pop();
          pipe(
            q,
            [
              [-0.16, 0.3, 0],
              [-0.1, 0.42, 0.05],
              [0.1, 0.42, 0.05],
              [0.16, 0.3, 0]
            ],
            0.01,
            '#6a675e',
            { seg: 3 }
          );
        });
        x += 0.46;
      } else if (k === 'b') {
        g.at(x, 0, z, q =>
          rot(
            q,
            [
              [0.15, 0],
              [0.16, 0.36],
              [0.09, 0.46],
              [0.1, 0.54],
              [0, 0.55]
            ],
            nater('#9a9a92', i),
            { seg: 10 }
          )
        );
        x += 0.46;
      } else if (k === 'z') {
        zidlicka(g, x + 0.05, z, r.f(-0.4, 0.4), '#7a5636');
        g.at(x + 0.05, 0.49, z, q =>
          rot(
            q,
            [
              [0.1, 0],
              [0.13, 0.22]
            ],
            K[2],
            { seg: 8, both: true }
          )
        );
        x += 0.62;
      } else {
        // sáňky s kanystrem
        for (const s of [-1, 1])
          pipe(
            g,
            [
              [x - 0.35, 0.03, s * 0.16],
              [x + 0.3, 0.03, s * 0.16],
              [x + 0.42, 0.18, s * 0.16]
            ],
            0.016,
            '#6a4a30',
            { seg: 4 }
          );
        for (let j = 0; j < 4; j++) kr(g, x - 0.27 + j * 0.17, 0.13, 0, 0.07, 0.025, 0.4, '#9a7a4c');
        kv(g, x, 0.16, 0, 0.34, 0.4, 0.18, nater('#4f5a3a', 3), { b: 0.02 });
        x += 0.85;
      }
    }
  },
  /** Mantinely z dveří, branky z trubek. */
  kluziste(g, r) {
    const led = jeLed(),
      W = 7.6,
      D = 5.6;
    q4(
      g,
      [-W / 2, 0.03, D / 2],
      [W / 2, 0.03, D / 2],
      [W / 2, 0.03, -D / 2],
      [-W / 2, 0.03, -D / 2],
      led ? '#8fb0c4' : '#6d6350',
      led ? '#a5c2d2' : '#7a6e56',
      led ? '#7d9fb5' : '#655b48',
      led ? '#97b7c9' : '#726750',
      led ? -0.92 : 0,
      0.08
    );
    const C1: Cl = led ? '#7a4040' : '#b5ad98';
    vod(g, -0.05, -D / 2, 0.05, D / 2, 0.036, C1);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU,
        b = ((i + 1) / 20) * TAU,
        P = (q: number, R: number): V3 => [Math.cos(q) * R, 0.036, Math.sin(q) * R];
      q4(g, P(a, 0.9), P(a, 0.82), P(b, 0.82), P(b, 0.9), C1);
      q4(g, P(b, 0.9), P(b, 0.82), P(a, 0.82), P(a, 0.9), C1);
    }
    // škrábance od bruslí
    if (led)
      for (let i = 0; i < 26; i++) {
        const x = r.f(-3.4, 3.4),
          z = r.f(-2.4, 2.4),
          a = r.f(0, PI),
          l = r.f(0.3, 1.1),
          p: V3 = [x, 0.038, z],
          q: V3 = [x + Math.cos(a) * l, 0.038, z + Math.sin(a) * l * 0.6];
        q4(g, p, [p[0] + 0.02, p[1], p[2] + 0.02], [q[0] + 0.02, q[1], q[2] + 0.02], q, '#cfe0ea');
      }
    const DV: Cl[] = ['#7a8a80', '#9a8a68', '#6a5a48', '#8a4a38', '#5f7a8a', '#a59a80'];
    const mant = (x: number, z: number, ry: number, L: number) => {
      const n = Math.round(L / 1.25);
      g.push().t(x, 0, z).ry(ry);
      for (let i = 0; i < n; i++) {
        if (r.ch(0.08)) continue;
        const w = L / n,
          c = r.pick(DV),
          a = -L / 2 + (i + 0.5) * w;
        g.push().t(a, 0, 0).rz(r.f(-0.02, 0.02));
        kv(g, 0, 0, 0, w - 0.05, r.f(0.72, 0.9), 0.07, nater(c, i * 3, 0.12), { b: 0.01 });
        for (const s of [-0.22, 0.22]) kr(g, s * w, 0.2, 0.04, w * 0.3, 0.42, 0.012, dk(c, 0.75));
        g.pop();
        nos(g, [a - w / 2 + 0.05, 0, -0.08], [a - w / 2 + 0.05, 0.85, -0.08], 0.07, 0.07, '#5a4a36');
      }
      g.pop();
    };
    mant(0, -D / 2, 0, W);
    mant(0, D / 2, PI, W);
    mant(-W / 2, 0, PI / 2, D);
    mant(W / 2, 0, -PI / 2, D);
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.7);
      pipe(
        g,
        [
          [x, 0, -0.65],
          [x, 0.85, -0.65],
          [x, 0.85, 0.65],
          [x, 0, 0.65]
        ],
        0.04,
        '#a8432f',
        { seg: 5 }
      );
      for (let i = 0; i <= 5; i++) lano(g, [x, 0.85, -0.6 + i * 0.24], [x + s * 0.45, 0.04, -0.6 + i * 0.24], 0.02, 0.008, '#c9c3ae', 3);
      for (const y of [0.25, 0.5, 0.75]) nos(g, [x + s * (0.45 - y * 0.5), y, -0.6], [x + s * (0.45 - y * 0.5), y, 0.6], 0.01, 0.01, '#c9c3ae');
    }
    // hokejky a přilba, jako by si odskočili
    for (const [x, z, a] of [
      [0.5, 0.35, 0.3],
      [0.85, 0.2, 0.9],
      [-1.4, -0.9, 2.2]
    ]) {
      g.push().t(x, 0.05, z).ry(a);
      nos(g, [-0.6, 0.02, 0], [0.55, 0.02, 0], 0.035, 0.03, '#a8804a');
      kv(g, 0.66, 0, 0.1, 0.06, 0.05, 0.26, '#2c2824', { plain: true });
      g.pop();
    }
    g.at(0.2, 0.05, 0.7, q => blob(q, 0.15, 0.13, 0.17, '#8a2f2a', { half: true }));
    g.at(0.05, 0.04, 0.05, q =>
      rot(
        q,
        [
          [0.05, 0],
          [0.05, 0.03],
          [0, 0.03]
        ],
        '#141312',
        { seg: 8 }
      )
    );
  },
  /** Rodina ze sněhu. Když roztaje, zbydou po ní klobouky. */
  snehulaci(g, r) {
    if (!snezi()) {
      for (const [x, z, c] of [
        [-0.8, -0.1, '#3a352c'],
        [0.1, 0.15, '#5a6a4a'],
        [0.9, -0.05, '#a8432f']
      ] as [number, number, Cl][]) {
        g.push()
          .t(x, 0.02, z)
          .rx(-PI / 2);
        disc(g, 0.42, '#3f4a50', { seg: 12, e: -0.9, ry: 0.32 });
        g.pop();
        g.at(x, 0.03, z, q =>
          rot(
            q,
            [
              [0.2, 0],
              [0.13, 0.03],
              [0.12, 0.17],
              [0, 0.18]
            ],
            c,
            { seg: 10 }
          )
        );
        nos(g, [x + 0.24, 0.05, z + 0.1], [x + 0.4, 0.04, z + 0.16], 0.04, 0.04, '#d8742a');
      }
      return;
    }
    const S: Cl = '#c6d2da',
      panak = (x: number, z: number, k: number, hlava: number, ry: number) => {
        g.push().t(x, 0, z).ry(ry).s(k);
        for (const [y, R] of [
          [0.34, 0.42],
          [0.92, 0.31],
          [1.36, 0.22]
        ])
          g.at(0, y, 0, q =>
            blob(q, R, R * 0.92, R, (p: V3) => mx(S, '#9fb0bd', nz(p[0] * 4, p[1] * 4, p[2] * 4) * 0.4), { amp: 0.05, s: x * 4 + y, seg: 10, n: 6 })
          );
        for (const s of [-1, 1]) {
          g.at(s * 0.08, 1.42, 0.19, q => blob(q, 0.028, 0.028, 0.02, '#141414', { seg: 5, n: 3 }));
          nos(g, [s * 0.26, 0.98, 0], [s * 0.72, 1.2 + s * 0.1, 0.12], 0.035, 0.035, '#4a3826');
          nos(g, [s * 0.6, 1.13 + s * 0.08, 0.09], [s * 0.7, 1.32 + s * 0.05, 0.02], 0.02, 0.02, '#4a3826');
        }
        nos(g, [0, 1.36, 0.2], [0, 1.33, 0.44], 0.05, 0.05, '#d8742a');
        for (let i = 0; i < 3; i++) g.at(0, 0.72 + i * 0.15, 0.3 - i * 0.012, q => blob(q, 0.03, 0.03, 0.02, '#1c1b1a', { seg: 5, n: 3 }));
        const c = ['#a8432f', '#4f7a8a', '#b5872f'][hlava];
        g.at(0, 1.13, 0, q =>
          rot(
            q,
            [
              [0.24, 0],
              [0.27, 0.05],
              [0.23, 0.1]
            ],
            c,
            { seg: 12, both: true }
          )
        );
        q4(g, [0.08, 0.72, 0.31], [0.2, 0.72, 0.29], [0.2, 1.17, 0.22], [0.08, 1.17, 0.25], dk(c, 0.7), dk(c, 0.7), c, c);
        if (hlava === 0) g.at(0, 1.45, 0, q => blob(q, 0.26, 0.2, 0.27, '#4f5a3c', { half: true, seg: 10 }));
        else if (hlava === 1)
          g.at(0, 1.5, 0, q =>
            rot(
              q,
              [
                [0.17, 0],
                [0.13, 0.3],
                [0, 0.3]
              ],
              '#7a8a90',
              { seg: 9 }
            )
          );
        else {
          g.at(0, 1.48, 0, q => blob(q, 0.23, 0.18, 0.23, '#5a4030', { half: true, seg: 9 }));
          for (const s of [-1, 1]) kv(g, s * 0.2, 1.3, 0, 0.06, 0.22, 0.12, '#6a4a34', { plain: true });
        }
        g.pop();
      };
    panak(-0.85, -0.2, 1.12, 0, 0.25);
    panak(0.25, -0.15, 0.98, 1, -0.1);
    panak(1.05, 0.25, 0.62, 2, -0.35);
    void r;
  },
  /** Prostěradlo, promítačka a židle, každá odjinud. */
  kinecko(g, r, o) {
    const on = !!o.on;
    for (const s of [-1, 1]) nos(g, [s * 1.75, 0, -1.75], [s * 1.75, 2.8, -1.75], 0.09, 0.09, fosna('#8a7250', s, 1));
    nos(g, [-1.85, 2.72, -1.75], [1.85, 2.72, -1.75], 0.06, 0.06, '#7a6446');
    const [k, e] = zar('#c8d4e0', 0.55);
    patch(
      g,
      10,
      6,
      (u, v) => [lp(-1.62, 1.62, u), lp(0.62, 2.66, v) - 0.05 * Math.sin(u * PI), -1.7 + 0.05 * Math.sin(u * 9 + v * 3)],
      on ? k : '#c9c6ba',
      { e: on ? e : 0 }
    );
    if (on) {
      // zastavený obraz: moře, slunce a lodička
      const [a, e1] = zar('#4f6f8a', 0.5),
        [b, e2] = zar('#e8c890', 0.8);
      q4(g, [-1.5, 0.78, -1.62], [1.5, 0.78, -1.62], [1.5, 1.4, -1.62], [-1.5, 1.4, -1.62], a, a, a, a, e1);
      g.push().t(0.7, 1.72, -1.61);
      disc(g, 0.26, b, { e: e2, seg: 14 });
      g.pop();
      t3(g, [-0.75, 1.3, -1.6], [-0.05, 1.3, -1.6], [-0.4, 2.1, -1.6], '#e4e0d0', '#e4e0d0', '#e4e0d0', 0.5);
    }
    kv(g, 0, 0, 1.55, 0.7, 0.72, 0.5, fosna('#7a6a48'), { b: 0.02 });
    kv(g, 0, 0.72, 1.55, 0.3, 0.3, 0.46, nater('#4a5a5f'), { b: 0.02 });
    nos(g, [0, 0.88, 1.32], [0, 0.88, 1.16], 0.11, 0.11, '#23211e');
    for (const [y, z] of [
      [1.16, 1.42],
      [1.12, 1.74]
    ]) {
      g.push()
        .t(0.16, y, z)
        .ry(PI / 2);
      disc(g, 0.19, '#2f2c28', { seg: 12, mid: '#8a877d' });
      g.pop();
    }
    const S = ['zidle', 'kreslo', 'lavice'];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        const x = -1.7 + i * 1.12 + (j ? 0.3 : 0),
          z = -0.55 + j * 1.05;
        if (Math.abs(x) < 0.4 && j) continue;
        if (i === 1 && !j) vec(g, r, 'kreslo', x, z, PI, { broken: true });
        else zidlicka(g, x, z, PI + r.f(-0.25, 0.25), r.pick(['#7a5636', '#8a4a34', '#5a6a5a', '#a08a62']), r.ch(0.12));
      }
    void S;
  },
  /** Smrk, na který celý dvůr nosil ozdoby. */
  vanocka(g, r, o) {
    const on = !!o.on,
      sn = snezi();
    rot(
      g,
      [
        [0.16, 0],
        [0.13, 0.9]
      ],
      '#4a3422',
      { seg: 7 }
    );
    const N = 6;
    for (let i = 0; i < N; i++) {
      const y = 0.75 + i * 0.86,
        R = 1.02 - i * 0.155,
        n = 11;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + i,
          b = ((j + 1) / n) * TAU + i,
          m = (a + b) / 2,
          T: V3 = [0, y + 1.25, 0],
          c = dk(['#2f5138', '#385f42', '#294832'][(i + j) % 3], r.f(0.85, 1.15));
        t3(
          g,
          [Math.cos(b) * R * 0.86, y + 0.06, Math.sin(b) * R * 0.86],
          [Math.cos(a) * R * 0.86, y + 0.06, Math.sin(a) * R * 0.86],
          T,
          dk(c, 0.7),
          dk(c, 0.7),
          dk(c, 1.2)
        );
        t3(
          g,
          [Math.cos(b) * R * 0.86, y + 0.06, Math.sin(b) * R * 0.86],
          [Math.cos(m) * R * 1.14, y - 0.16, Math.sin(m) * R * 1.14],
          [Math.cos(a) * R * 0.86, y + 0.06, Math.sin(a) * R * 0.86],
          sn && j % 2 ? '#aebfca' : c,
          dk(c, 0.8),
          c
        );
      }
    }
    const K = ['#e8b050', '#d8553a', '#6fb27c', '#5f8fc8'];
    for (let i = 0; i < 52; i++) {
      const t = i / 52,
        a = i * 1.05,
        y = 0.75 + t * 4.7,
        R = (1.08 - t * 0.98) * 0.98 + 0.04,
        c = K[i % 4],
        [k, e] = zar(c, 1);
      if (i % 3 === 2) g.at(Math.cos(a) * R, y - 0.05, Math.sin(a) * R, q => blob(q, 0.075, 0.075, 0.075, dk(c, 0.8), { seg: 6, n: 4 }));
      else kr(g, Math.cos(a) * R, y, Math.sin(a) * R, 0.1, 0.12, 0.1, on ? k : dk(c, 0.45), { e: on ? e : -0.5 });
    }
    // hvězda z plechu je sirénka-vločka, žádný znak
    const [k, e] = zar('#ffd58a', 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      for (const s of [-1, 1])
        t3(
          g,
          [Math.cos(a - 0.2) * 0.07, 6.15 + Math.sin(a - 0.2) * 0.07, 0.01 * s],
          [Math.cos(a) * (i % 2 ? 0.16 : 0.28), 6.15 + Math.sin(a) * (i % 2 ? 0.16 : 0.28), 0],
          [Math.cos(a + 0.2) * 0.07, 6.15 + Math.sin(a + 0.2) * 0.07, 0.01 * s],
          on ? k : '#b89a4a',
          undefined,
          undefined,
          on ? e : -0.5
        );
    }
    // dárky pod stromem, rozbalené
    for (const [x, z, c, s] of [
      [0.6, 0.55, '#8a3a30', 0.26],
      [-0.55, 0.62, '#4f6f8a', 0.32],
      [0.1, 0.85, '#b5a25a', 0.2]
    ] as [number, number, Cl, number][]) {
      kv(g, x, 0, z, s, s * 0.7, s, c, { plain: true, ry: x });
      kr(g, x, 0, z, s + 0.01, s * 0.71, 0.04, '#d8d2c0', { ry: x });
    }
  },
  /** Zátaras z toho, co bylo po ruce. */
  barikada_ulice(g, r) {
    g.push().t(0, 0, 0.45);
    vec(g, r, 'skrin', -1.9, 0.1, 0.2, { rx: -1.3, y: 0.55, broken: true });
    vec(g, r, 'postel', -0.4, -0.2, 0.1, { rx: 1.15, y: 0.2, broken: true });
    vec(g, r, 'stul', 1.1, 0.2, 0.4, { rz: 1.2, y: 0.5, broken: true });
    for (const [x, z, a] of [
      [1.95, 0, 0.2],
      [0.35, 0.55, 1.2],
      [-1.2, 0.6, 0.4],
      [2.1, 0.5, 1]
    ]) {
      g.push().t(x, 0.3, z).ry(a).rx(r.f(-0.4, 0.2));
      tyre(g, 0.33, 0.2, null, { seg: 11 });
      g.pop();
    }
    for (let i = 0; i < 9; i++) {
      const x = -2.2 + i * 0.55,
        n = fosna(r.pick(['#7a6446', '#6a5a44', '#8d7a5a']), i, 1);
      nos(g, [x, 0, 0.35 + r.f(-0.2, 0.2)], [x + r.f(-0.3, 0.3), r.f(1.1, 1.8), 0.85], 0.09, 0.09, n);
      t3(g, [x - 0.05, 1.3, 0.75], [x + 0.05, 1.3, 0.75], [x, 1.42, 0.8], '#8d7a5a');
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.25 + i * 0.32;
      nos(
        g,
        [-2.35, y + r.f(-0.1, 0.1), 0.3 - i * 0.05],
        [2.35, y + r.f(-0.15, 0.15), 0.35 - i * 0.05],
        0.035,
        0.16,
        fosna(r.pick(['#7a6446', '#8d7a5a']), i * 4)
      );
    }
    debris(g, r, 14, 2.2, 0.8, 0.3, ['#77736a', '#8a8375', '#7a4a38']);
    // ostnatý drát a výstražný hadr
    for (let i = 0; i < 2; i++) {
      const P: V3[] = Array.from({ length: 40 }, (_, k) => [
        -2.3 + (k / 39) * 4.6,
        1.15 + i * 0.3 + Math.sin(k * 1.3) * 0.2,
        0.1 + Math.cos(k * 1.3) * 0.2
      ]);
      pipe(g, P, 0.012, '#5a5650', { seg: 3 });
    }
    latka(g, [0.7, 1.75, 0.2], [1.3, 1.7, 0.2], [1.32, 1.2, 0.3], [0.74, 1.25, 0.3], 4, 3, '#a83a2c', { zah: 0.1, both: true });
    if (snezi()) g.at(-0.9, 0.95, 0, q => mound(q, 1.1, 0.4, 0.16, '#c3ced6', { s: 4 }));
    g.pop();
  },
  /** Tříkolka, koloběžka a malé kolo; nejsou zamčené. */
  detska_kola(g, r) {
    const kolo2 = (R: number, x: number, z: number) => {
        g.push().t(x, R, z);
        tyre(g, R, 0.05, '#b5b2a8', { seg: 14 });
        g.pop();
      },
      F: Cl = '#b5432f';
    // malé kolo o stojan
    g.push().t(-0.25, 0, -0.18).rx(-0.12);
    kolo2(0.22, -0.36, 0);
    kolo2(0.22, 0.36, 0);
    for (const [a, b] of [
      [
        [-0.36, 0.22, 0],
        [-0.16, 0.5, 0]
      ],
      [
        [-0.16, 0.5, 0],
        [0.28, 0.52, 0]
      ],
      [
        [0.36, 0.22, 0],
        [0.26, 0.68, 0]
      ],
      [
        [-0.02, 0.22, 0],
        [0.28, 0.5, 0]
      ],
      [
        [-0.36, 0.22, 0],
        [-0.02, 0.22, 0]
      ],
      [
        [-0.02, 0.22, 0],
        [-0.18, 0.56, 0]
      ]
    ] as [V3, V3][])
      nos(g, a, b, 0.035, 0.035, F);
    kv(g, -0.19, 0.56, 0, 0.18, 0.05, 0.09, '#2c2824', { b: 0.01 });
    nos(g, [0.26, 0.68, -0.16], [0.26, 0.68, 0.16], 0.028, 0.028, '#b5b2a8');
    g.pop();
    // tříkolka
    g.push().t(0.6, 0, 0.12).ry(0.6);
    kolo2(0.17, 0.26, 0);
    kolo2(0.1, -0.2, -0.15);
    kolo2(0.1, -0.2, 0.15);
    nos(g, [0.26, 0.17, 0], [0.18, 0.5, 0], 0.035, 0.035, '#4f7fa8');
    nos(g, [0.2, 0.32, 0], [-0.2, 0.14, 0], 0.045, 0.045, '#4f7fa8');
    nos(g, [0.18, 0.5, -0.14], [0.18, 0.5, 0.14], 0.03, 0.03, '#d8d2c0');
    kv(g, -0.12, 0.24, 0, 0.18, 0.04, 0.16, '#d8a03a', { b: 0.01 });
    g.pop();
    // koloběžka leží
    g.push()
      .t(-0.5, 0.05, 0.3)
      .ry(-0.3)
      .rx(PI / 2);
    kv(g, 0, 0.05, 0, 0.5, 0.03, 0.12, fosna('#a8804a'), { plain: true });
    nos(g, [0.27, 0.05, 0], [0.24, 0.6, 0], 0.03, 0.03, '#6fa06a');
    nos(g, [0.24, 0.6, -0.12], [0.24, 0.6, 0.12], 0.03, 0.03, '#6fa06a');
    g.pop();
    if (snezi())
      for (const [x, z] of [
        [-0.6, -0.2],
        [0.75, 0.05]
      ])
        g.at(x, 0, z, q => mound(q, 0.34, 0.2, 0.1, '#c3ced6', { s: x * 5 + r.f(0, 3) }));
  },
  /** Někdo si na dvoře stavěl loď a chtěl odplout. */
  lod_dvur(g, r) {
    const L = 6.2,
      n = 9,
      sirka = (t: number) => Math.sin(Math.min(1, t * 1.25 + 0.06) * PI * 0.5) * (t > 0.8 ? 1 - (t - 0.8) * 4.6 : 1) * 1.15 + 0.03,
      vyska = (t: number) => 1.75 + 0.55 * (t - 0.4) ** 2 * 2.6,
      kyl = (t: number) => 0.62 + Math.max(0, t - 0.75) * 2.6,
      X = (t: number) => (t - 0.5) * L,
      B = (t: number, a: number, s: number): V3 => {
        // průřez: a = 0 kýl, 1 okraj paluby
        const w = sirka(t) * Math.sin(a * PI * 0.5) ** 0.72;
        return [X(t), lp(kyl(t), vyska(t), a ** 1.35), s * Math.max(0.01, w)];
      };
    for (const x of [-1.9, 0, 1.7])
      for (const s of [-1, 1]) {
        nos(g, [x, 0, s * 1.15], [x, 0.98, s * 0.5], 0.12, 0.12, fosna('#6a5a44', x, 1));
        nos(g, [x, 0.55, -0.75], [x, 0.55, 0.75], 0.12, 0.14, fosna('#7a6446', x));
      }
    // obšívka jen z jedné části: zbytek jsou žebra
    for (const s of [-1, 1])
      for (let i = 0; i < n * 2; i++)
        for (let k = 0; k < 6; k++) {
          const t0 = i / (n * 2),
            t1 = (i + 1) / (n * 2),
            hotovo = k < 3 || t0 < 0.45 + 0.08 * ((k * 7) % 3);
          if (!hotovo) continue;
          const c = dk(['#a8804e', '#96703f', '#b58c58'][(k + (i >> 2)) % 3], 0.8 + 0.3 * nz(i * 0.6, k * 3));
          s > 0
            ? q4(g, B(t0, k / 6, s), B(t1, k / 6, s), B(t1, (k + 0.96) / 6, s), B(t0, (k + 0.96) / 6, s), dk(c, 0.72), dk(c, 0.72), c, c)
            : q4(g, B(t1, k / 6, s), B(t0, k / 6, s), B(t0, (k + 0.96) / 6, s), B(t1, (k + 0.96) / 6, s), dk(c, 0.72), dk(c, 0.72), c, c);
        }
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      for (const s of [-1, 1])
        pipe(
          g,
          [0, 0.2, 0.4, 0.6, 0.8, 1].map(a => B(t, a, s * 0.97)),
          0.045,
          '#8a6a42',
          { seg: 4 }
        );
    }
    pipe(
      g,
      Array.from({ length: 11 }, (_, i) => B(i / 10, 0, 1).map((v, k) => (k === 2 ? 0 : v)) as V3),
      0.08,
      '#6a4a2c',
      { seg: 5 }
    );
    for (const s of [-1, 1])
      pipe(
        g,
        Array.from({ length: 13 }, (_, i) => B((i / 12) * 0.98, 1, s)),
        0.05,
        '#7a5632',
        { seg: 4 }
      );
    // stožár leží vedle, plachta přes záď, kýbl s barvou, žebřík
    nos(g, [-3.2, 0.12, 1.3], [3, 0.14, 1.36], 0.14, 0.14, fosna('#b59a68', 4));
    latka(g, [-3.1, 2.1, -0.9], [-1.2, 2, -1], [-1.3, 1.5, 1.2], [-3, 1.55, 1.15], 8, 6, (p, u) => dk('#5a7a70', 0.75 + 0.4 * nz(u * 6, p[2] * 3)), {
      pruves: 0.1,
      zah: 0.14,
      both: true
    });
    for (const s of [-0.16, 0.16]) nos(g, [1.2 + s, 0, 1.5], [1.2 + s, 1.9, 1], 0.045, 0.045, '#9a7a4c');
    for (let i = 1; i < 6; i++) nos(g, [1.04, i * 0.32, 1.5 - i * 0.084], [1.36, i * 0.32, 1.5 - i * 0.084], 0.035, 0.035, '#9a7a4c');
    g.at(2.4, 0, 1.2, q =>
      rot(
        q,
        [
          [0.13, 0],
          [0.13, 0.26]
        ],
        nater('#3f6f9a', 3),
        { seg: 9, both: true }
      )
    );
    debris(g, r, 10, 2.6, 1.2, 0.16, ['#c9a870', '#b59a68']);
    if (snezi()) g.at(-0.6, 1.5, 0, q => mound(q, 1.6, 0.7, 0.3, '#c3ced6', { s: 2 }));
  },
  /** Pevnost: v zimě ze sněhu, jinak z beden a dveří. */
  pevnost(g, r) {
    const sn = snezi(),
      zed = (x: number, z: number, ry: number, L: number) => {
        g.push().t(x, 0, z).ry(ry);
        const n = Math.round(L / 0.5);
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < n; i++) {
            if (k === 2 && i % 2) continue;
            const w = L / n;
            if (sn) kv(g, -L / 2 + (i + 0.5) * w + (k % 2 ? 0.1 : 0), k * 0.36, 0, w - 0.02, 0.35, 0.4, dk('#b9c7d1', r.f(0.86, 1.08)), { b: 0.05 });
            else if (k < 2 || i % 4 === 0)
              kv(
                g,
                -L / 2 + (i + 0.5) * w,
                k * 0.42,
                r.f(-0.05, 0.05),
                w - 0.03,
                0.4,
                0.4,
                fosna(r.pick(['#8d7a5a', '#7a6446', '#6a5a44']), i + k * 7),
                { b: 0.02 }
              );
          }
        g.pop();
      };
    zed(0, -1.15, 0, 3.5);
    zed(-1.65, -0.1, PI / 2, 2);
    zed(1.65, -0.1, PI / 2, 2);
    zed(-1.1, 1.05, 0, 1.2);
    zed(1.2, 1.05, 0, 1);
    // vlajka z trička, hromádka střeliva, hrnec místo přilby
    nos(g, [-1.6, 0, -1.1], [-1.6, 1.9, -1.1], 0.05, 0.05, '#7a5a38');
    latka(
      g,
      [-1.58, 1.85, -1.1],
      [-0.9, 1.78, -1.06],
      [-0.92, 1.35, -1],
      [-1.58, 1.4, -1.1],
      5,
      4,
      (_, u) => dk(dk(Math.floor(u * 6) % 2 ? '#d8d2c0' : '#4f7fa8', 1), 1),
      { zah: 0.1, both: true }
    );
    for (let i = 0; i < 14; i++) {
      const k = i < 9 ? 0 : i < 13 ? 1 : 2,
        a = i * 2.1;
      g.at(0.7 + Math.cos(a) * (0.24 - k * 0.08), 0.09 + k * 0.15, 0.2 + Math.sin(a) * (0.24 - k * 0.08), q =>
        blob(q, 0.09, 0.09, 0.09, sn ? '#cbd7df' : '#8a6238', { seg: 7, n: 4, s: i })
      );
    }
    g.at(-0.6, 0, 0.1, q =>
      rot(
        q,
        [
          [0.17, 0],
          [0.18, 0.2]
        ],
        '#7a3230',
        { seg: 10, both: true }
      )
    );
    for (const s of [0, 1]) {
      g.push()
        .t(-0.3 + s * 0.5, 0.05, -0.5)
        .ry(0.5 + s);
      nos(g, [-0.4, 0, 0], [0.4, 0, 0], 0.05, 0.05, '#8a6a44');
      nos(g, [-0.2, 0, 0], [-0.26, 0, 0.2], 0.05, 0.05, '#8a6a44');
      g.pop();
    }
    if (!sn)
      latka(g, [-1.6, 0.95, -1.1], [0.2, 0.95, -1.1], [0.2, 0.84, 0.4], [-1.6, 0.84, 0.4], 6, 5, '#8a7a5a', { pruves: 0.12, zah: 0.08, both: true });
  },
  /** Křídou na asfaltu, ve sněhu otisky rozhozených rukou. */
  kresby_krida(g, r) {
    const y = 0.022;
    if (snezi()) {
      for (const [x, z, a] of [
        [-1.2, 0.1, 0.2],
        [0.1, -0.2, -0.1],
        [1.3, 0.25, 0.35]
      ]) {
        g.push()
          .t(x, y, z)
          .ry(a)
          .s(x > 1 ? 0.7 : 0.95);
        const c: Cl = '#7f93a4';
        for (const s of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            const p = lp(0.15, 1.15, i / 6),
              q = lp(0.15, 1.15, (i + 1) / 6);
            t3(
              g,
              [0, 0, -0.22],
              [Math.cos(q - 0.5) * 0.72 * s, 0, 0.1 + Math.sin(q - 0.9) * 0.6],
              [Math.cos(p - 0.5) * 0.72 * s, 0, 0.1 + Math.sin(p - 0.9) * 0.6],
              dk(c, 0.85),
              c,
              c
            );
            t3(
              g,
              [0, 0, -0.22],
              [Math.cos(p - 0.5) * 0.72 * s, 0, 0.1 + Math.sin(p - 0.9) * 0.6],
              [Math.cos(q - 0.5) * 0.72 * s, 0, 0.1 + Math.sin(q - 0.9) * 0.6],
              dk(c, 0.85),
              c,
              c
            );
          }
          t3(g, [0, 0, 0.1], [s * 0.42, 0, 0.95], [s * 0.05, 0, 1.02], c);
          t3(g, [0, 0, 0.1], [s * 0.05, 0, 1.02], [s * 0.42, 0, 0.95], c);
        }
        g.push()
          .t(0, 0.002, -0.42)
          .rx(-PI / 2);
        disc(g, 0.16, dk(c, 0.92), { seg: 9 });
        g.pop();
        vod(g, -0.17, -0.3, 0.17, 0.5, 0.001, dk(c, 0.8));
        g.pop();
      }
      return;
    }
    const K: Cl[] = ['#c9c6ba', '#c8a24a', '#7fa0b8', '#b87a7a', '#8fae84'],
      cara = (x0: number, z0: number, x1: number, z1: number, c: Cl, w = 0.05) => {
        const l = Math.hypot(x1 - x0, z1 - z0) || 1,
          a = ((z1 - z0) / l) * w * 0.5,
          b = ((x1 - x0) / l) * w * 0.5;
        q4(g, [x0 - a, y, z0 + b], [x1 - a, y, z1 + b], [x1 + a, y, z1 - b], [x0 + a, y, z0 - b], c, c, c, c, 0, 0.12);
      },
      kruh = (x: number, z: number, R: number, c: Cl, n = 14) => {
        for (let i = 0; i < n; i++)
          cara(
            x + Math.cos((i / n) * TAU) * R,
            z + Math.sin((i / n) * TAU) * R,
            x + Math.cos(((i + 1) / n) * TAU) * R,
            z + Math.sin(((i + 1) / n) * TAU) * R,
            c
          );
      };
    // skákací panák
    [
      [0, 1.1],
      [0, 0.65],
      [-0.23, 0.2],
      [0.23, 0.2],
      [0, -0.25],
      [-0.23, -0.7],
      [0.23, -0.7]
    ].forEach(([a, z]) => {
      const x = -1.4 + a;
      cara(x - 0.22, z - 0.21, x + 0.22, z - 0.21, K[0]);
      cara(x - 0.22, z + 0.21, x + 0.22, z + 0.21, K[0]);
      cara(x - 0.22, z - 0.21, x - 0.22, z + 0.21, K[0]);
      cara(x + 0.22, z - 0.21, x + 0.22, z + 0.21, K[0]);
    });
    // domek, slunce a tři postavy za ruce
    cara(0, 0.6, 0.8, 0.6, K[3]);
    cara(0, 0.6, 0, -0.1, K[3]);
    cara(0.8, 0.6, 0.8, -0.1, K[3]);
    cara(0, -0.1, 0.4, -0.5, K[3]);
    cara(0.8, -0.1, 0.4, -0.5, K[3]);
    kruh(1.5, -0.95, 0.24, K[1]);
    for (let i = 0; i < 9; i++)
      cara(1.5 + Math.cos(i * 0.7) * 0.32, -0.95 + Math.sin(i * 0.7) * 0.32, 1.5 + Math.cos(i * 0.7) * 0.5, -0.95 + Math.sin(i * 0.7) * 0.5, K[1]);
    for (const [x, k, c] of [
      [1.1, 1, K[2]],
      [1.45, 1, K[4]],
      [1.75, 0.6, K[1]]
    ] as [number, number, Cl][]) {
      kruh(x, 0.6 - 0.75 * k, 0.09 * k + 0.02, c, 8);
      cara(x, 0.6 - 0.62 * k, x, 0.6 - 0.28 * k, c);
      cara(x, 0.6 - 0.28 * k, x - 0.1, 0.6, c);
      cara(x, 0.6 - 0.28 * k, x + 0.1, 0.6, c);
      cara(x - 0.17, 0.6 - 0.5 * k, x + 0.17, 0.6 - 0.5 * k, c);
    }
    for (let i = 0; i < 5; i++) g.at(r.f(-0.6, 0), y, r.f(0.8, 1.2), q => nos(q, [-0.04, 0.012, 0], [0.04, 0.012, 0], 0.022, 0.022, K[i]));
  },
  /** Jednu zimu se topilo vším. */
  ohen_nabytek(g, r, o) {
    const c = (k: Cl) => mx(k, '#15110f', 0.7);
    g.push()
      .rx(-PI / 2)
      .t(0, 0, 0.015);
    disc(g, 1.35, '#1a1715', { seg: 16, mid: '#0d0c0b' });
    g.pop();
    mound(g, 0.95, 0.85, 0.3, p => mx('#2a2623', '#6a655c', nz(p[0] * 5, p[2] * 5)), { s: 3 });
    for (let i = 0; i < 11; i++) {
      const a = i * 0.9,
        q = r.f(0.35, 0.95);
      nos(
        g,
        [Math.cos(a) * q, 0.05, Math.sin(a) * q],
        [Math.cos(a + 0.5) * q * 0.2, r.f(0.5, 1.15), Math.sin(a + 0.5) * q * 0.2],
        0.08,
        0.05,
        fosna(c(r.pick(['#7a5636', '#6a4a30'])), i, 1)
      );
    }
    zidlicka(g, 0.75, 0.35, 0.8, '#2a211a', true);
    g.push().t(-0.7, 0.05, 0.3).ry(0.5).rx(-0.5);
    kv(g, 0, 0, 0, 0.9, 1.1, 0.35, c('#7a5636'), { b: 0.02 });
    g.pop();
    // kostra postele, struny z piana
    pipe(
      g,
      [
        [-0.9, 0.05, -0.75],
        [-0.9, 0.7, -0.75],
        [0.5, 0.62, -0.85],
        [0.5, 0.05, -0.85]
      ],
      0.03,
      '#4a3226',
      { seg: 5 }
    );
    for (let i = 0; i < 6; i++) nos(g, [-0.7 + i * 0.22, 0.12, -0.76], [-0.7 + i * 0.22, 0.66, -0.78], 0.015, 0.015, '#4a3226');
    if (o.on) fire(g, r, 0.42, 1.1, 9);
  },
  /** Bedna ze shozu; padák ji přikryl. */
  shoz(g, r) {
    g.push().t(0.1, 0, 0).ry(0.35).rz(0.08);
    kv(g, 0, 0, 0, 1.5, 0.95, 1.1, fosna('#7a7048', 3), { b: 0.03 });
    for (const x of [-0.5, 0.5]) kr(g, x, -0.005, 0, 0.08, 0.96, 1.12, '#4a4a3c');
    kr(g, 0, 0.36, 0, 1.52, 0.08, 1.12, '#4a4a3c');
    g.push().t(0.22, 0.42, 0.56);
    txt(g, '17', 0.3, '#d0c9b0', { t: 0.05 });
    g.pop();
    g.pop();
    const P: Cl[] = ['#c9c3b0', '#b5563a'];
    patch(
      g,
      16,
      8,
      (u, v) => {
        const a = u * TAU,
          R = 0.25 + v * 1.2 * (1 + 0.16 * Math.sin(u * 16 * PI));
        return [
          Math.cos(a) * R * 1.15 - 0.35,
          Math.max(0.03, 1.12 * (1 - v ** 1.6) * (1 - 0.5 * Math.max(0, -Math.cos(a))) + 0.08 * nz(u * 9, v * 5)),
          Math.sin(a) * R * 0.95 - 0.2
        ];
      },
      (_, u, v) => dk(P[Math.floor(u * 8) % 2], 0.68 + 0.4 * nz(u * 20, v * 6)),
      { wrap: true }
    );
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      lano(g, [Math.cos(a) * 1.3 - 0.3, 0.05, Math.sin(a) * 1.15 - 0.2], [0.1, 0.95, 0], 0.1, 0.009, '#d8d2c0', 5);
    }
  },
  /** Někdo si postavil pokoj bez domu. */
  obyvak_venku(g, r, o) {
    vec(g, r, 'kober_zem', 0, 0.1, 0, { s: 1.25 });
    vec(g, r, 'pohovka', 0, -1.25);
    vec(g, r, 'kreslo', -1.75, 0.2, PI / 2);
    vec(g, r, 'kreslo', 1.75, 0.1, -PI / 2, { broken: true });
    vec(g, r, 'lampa', -1.75, -1.2, 0, { on: o.on });
    vec(g, r, 'knihovna', 1.75, -1.35, 0, { broken: true });
    kv(g, 0, 0, 0.25, 1, 0.42, 0.55, fosna('#6a4a30'), { b: 0.02 });
    for (const x of [-0.25, 0.2])
      g.at(x, 0.42, 0.25, q =>
        rot(
          q,
          [
            [0.03, 0],
            [0.045, 0.09]
          ],
          '#d8d2c0',
          { seg: 8, both: true }
        )
      );
    lahev(g, 0.02, 0.42, 0.15, 0.26, '#3f5a3a', { r: 0.04 });
    // rám okna bez zdi, za ním svět
    for (const x of [-0.55, 0.55]) nos(g, [x, 0, -1.85], [x, 2.15, -1.85], 0.08, 0.08, '#c9c3ae');
    for (const y of [1, 1.55, 2.12]) nos(g, [-0.55, y, -1.85], [0.55, y, -1.85], 0.07, 0.07, '#c9c3ae');
    latka(g, [-0.75, 2.2, -1.8], [-0.3, 2.2, -1.8], [-0.42, 0.95, -1.76], [-0.78, 0.95, -1.76], 4, 5, '#a85a44', { zah: 0.08, both: true });
    if (snezi()) g.at(0.1, 0.52, -1.2, q => mound(q, 0.75, 0.32, 0.12, '#c3ced6', { s: 5 }));
  },
  /** Prkenná stěna plná fotek a lístků: kdo koho hledá. Některé už slunce vybílilo, u pár je červená stužka. */
  zed_hledani(g, r) {
    const s = r.f(0, 40);
    for (let i = 0; i < 6; i++) nos(g, [-4.8 + i * 1.92, 0, -0.1], [-4.8 + i * 1.92, 2.45, -0.1], 0.1, 0.09, fosna('#5f4c36', i, 1), { n: 3 });
    const FO = [...Array(9).keys()].map(j => fosna('#7b6546', s + j, 0) as (p: V3, u: number, v: number) => C3);
    for (let j = 0; j < 9; j++) {
      const y = 0.32 + j * 0.23,
        k = r.f(0.82, 1.12);
      kv(g, r.f(-0.03, 0.03), y, 0, 9.8, 0.215, 0.035, p => dk(FO[j](p, 0, 0), k), { b: 0.006 });
    }
    g.push().t(0, 2.44, 0.06).rx(0.32);
    kv(g, 0, 0, 0, 10, 0.03, 0.42, '#5d5a52', { b: 0.008 });
    g.pop();
    g.at(-1.02, 2.12, 0.022, q => txt(q, 'ИЩЕМ РОДНЫХ', 0.2, '#d8cda8', { t: 0.034 }));
    const PAP: Cl[] = ['#d2c9b0', '#c2b797', '#dcd6c4', '#b8ad90', '#cfd0c4'];
    for (let x = -4.7; x < 4.6;) {
      const w = r.f(0.15, 0.29);
      for (let y = 0.44; y < 1.86;) {
        const h = r.f(0.18, 0.33);
        if (r.ch(0.87)) {
          const foto = r.ch(0.46),
            c = r.pick(PAP),
            ohn = r.ch(0.24) ? 0.05 : 0.006;
          g.push()
            .t(x + w / 2, y + h, 0.022 + r.f(0, 0.006))
            .rz(r.f(-0.09, 0.09));
          q4(g, [-w / 2, -h, ohn], [w / 2, -h, ohn * 0.6], [w / 2, 0, 0.002], [-w / 2, 0, 0.002], dk(c, 0.84), dk(c, 0.86), c, c);
          if (foto) {
            // tvář jen naznačená: vlasy, obličej, ramena
            const a = w * 0.36,
              b = h * 0.72,
              T = r.pick<Cl>(['#8f8878', '#7d8486', '#94826a']);
            q4(
              g,
              [-a, -h * 0.86, ohn + 0.004],
              [a, -h * 0.86, ohn + 0.004],
              [a, -h * 0.86 + b, 0.008],
              [-a, -h * 0.86 + b, 0.008],
              dk(T, 0.7),
              dk(T, 0.7),
              T,
              T
            );
            g.at(0, -h * 0.42, ohn + 0.008, q => {
              disc(q, w * 0.17, '#3a3029', { seg: 8 });
              q.push().t(0, -w * 0.03, 0.002);
              disc(q, w * 0.125, '#c2a184', { seg: 8 });
              q.pop();
            });
            q4(
              g,
              [-a * 0.8, -h * 0.84, ohn + 0.007],
              [a * 0.8, -h * 0.84, ohn + 0.007],
              [a * 0.4, -h * 0.58, ohn + 0.007],
              [-a * 0.4, -h * 0.58, ohn + 0.007],
              '#4a4640'
            );
          } else
            for (let l = 0; l < 4; l++) {
              const yl = -h * (0.2 + l * 0.18),
                d = w * r.f(0.2, 0.38);
              q4(
                g,
                [-w * 0.38, yl - 0.008, ohn + 0.006],
                [d, yl - 0.008, ohn + 0.006],
                [d, yl, ohn + 0.006],
                [-w * 0.38, yl, ohn + 0.006],
                '#5a5348'
              );
            }
          if (r.ch(0.1))
            q4(g, [-0.018, -h * 0.5, ohn + 0.012], [0.018, -h * 0.55, ohn + 0.012], [0.012, 0.01, 0.014], [-0.012, 0.01, 0.014], '#a33327');
          g.pop();
        }
        y += h + r.f(0.02, 0.06);
      }
      x += w + r.f(0.02, 0.05);
    }
    // uprostřed zbylo volné místo a tužka na provázku
    kv(g, 0, 0.98, 0.03, 0.5, 0.42, 0.02, '#e2dcca', { b: 0.004 });
    lano(g, [0.3, 1.42, 0.05], [0.34, 1.0, 0.07], 0.02, 0.006, '#4a4030', 5);
    nos(g, [0.34, 1.0, 0.07], [0.35, 0.87, 0.07], 0.014, 0.014, '#a3452f');
    for (const x of [-3.6, -1.4, 2.2, 4.1]) {
      nadoba0(g, x, 0.42);
      for (let i = 0; i < 4; i++)
        g.at(x + r.f(-0.07, 0.07), 0.3 + r.f(0, 0.09), 0.42 + r.f(-0.06, 0.06), q =>
          blob(q, 0.045, 0.04, 0.045, r.pick<Cl>(['#a8402f', '#c9c3b0', '#8a5a7a']), { seg: 6, n: 3 })
        );
    }
  },
  ledova_zena(g, r) {
    led(g, r, q => postavaL(q, r, 1.58, true));
  },
  ledova_rodina(g, r) {
    led(
      g,
      r,
      q => {
        q.push().t(-0.42, 0, 0);
        postavaL(q, r, 1.62, false);
        q.pop();
        q.push().t(0.36, 0, 0.06);
        postavaL(q, r, 0.98, true);
        q.pop();
        // drží se za ruce
        pipe(
          q,
          [
            [-0.16, 1.02, 0.06],
            [0.04, 0.8, 0.12],
            [0.22, 0.66, 0.1]
          ],
          [0.05, 0.045, 0.04],
          LED,
          { seg: 6, e: -0.9 }
        );
      },
      1.7
    );
  },
  ledovy_kun(g, r) {
    led(
      g,
      r,
      q => {
        q.at(0, 1.02, 0, k => blob(k, 0.56, 0.29, 0.25, LED, { seg: 12, n: 7, e: -0.9 }));
        for (const [x, z, d] of [
          [-0.36, 0.13, -0.05],
          [-0.33, -0.13, 0.08],
          [0.36, 0.14, 0.12],
          [0.33, -0.12, -0.04]
        ])
          pipe(
            q,
            [
              [x, 0.98, z],
              [x + d, 0.5, z],
              [x + d * 0.4, 0.12, z]
            ],
            [0.1, 0.058, 0.055],
            LED,
            { seg: 6, e: -0.9 }
          );
        pipe(
          q,
          [
            [0.42, 1.12, 0],
            [0.62, 1.42, 0],
            [0.72, 1.68, 0]
          ],
          [0.19, 0.13, 0.1],
          LED,
          { seg: 8, e: -0.9 }
        );
        pipe(
          q,
          [
            [0.68, 1.72, 0],
            [0.86, 1.62, 0],
            [0.99, 1.48, 0]
          ],
          [0.1, 0.085, 0.06],
          LED,
          { seg: 8, e: -0.9 }
        );
        for (const z of [-0.05, 0.05]) t3(q, [0.66, 1.78, z - 0.03], [0.72, 1.78, z + 0.03], [0.67, 1.92, z], '#e8f5f9');
        for (let i = 0; i < 6; i++)
          t3(
            q,
            [0.42 + i * 0.045, 1.28 + i * 0.09, 0],
            [0.5 + i * 0.045, 1.38 + i * 0.09, 0],
            [0.36 + i * 0.045, 1.42 + i * 0.09, r.f(-0.05, 0.05)],
            '#dcf0f6'
          );
        pipe(
          q,
          [
            [-0.54, 1.12, 0],
            [-0.7, 0.95, 0],
            [-0.72, 0.62, 0.03]
          ],
          [0.05, 0.06, 0.02],
          LED,
          { seg: 6, e: -0.9 }
        );
      },
      1.8
    );
  },
  /** Škola, na kterou nezbyl dům: tabule, plachta na tyčích a prkna na bednách. Kdo v lavicích sedí, říká TRIDA. */
  trida_plachta(g, r, o) {
    const P: Cl = '#7d7a5c',
      s = r.f(0, 40);
    vec(g, r, 'tabule', 0, -2.4);
    for (const [x, z, h] of [
      [-2.8, -2.8, 2.1],
      [2.8, -2.8, 2.1],
      [-2.8, 0.2, 2.72],
      [2.8, 0.2, 2.72]
    ] as V3[])
      nos(g, [x, 0, z], [x * 0.99, h, z], 0.07, 0.07, fosna('#7a6244', x + z, 1), { n: 3 });
    latka(
      g,
      [-2.92, 2.72, 0.42],
      [2.92, 2.72, 0.42],
      [2.92, 2.08, -2.94],
      [-2.92, 2.08, -2.94],
      14,
      9,
      (_p, u, v) =>
        dk(mx(P, '#5d5a44', nz(u * 9 + s, v * 7)), (u > 0.62 && u < 0.76 && v > 0.3 && v < 0.6 ? 1.3 : 1) * (0.86 + 0.22 * nz(u * 3, v * 3 + s))),
      { zah: 0.16, both: true }
    );
    for (const x of [-1, 1]) {
      lano(g, [x * 2.8, 2.7, 0.2], [x * 2.95, 0.02, 2.4], 0.04, 0.012, '#4a4030', 5);
      kr(g, x * 2.95, 0, 2.4, 0.05, 0.2, 0.05, '#5f4a30');
    }
    // stůl z bedny a na něm ta jediná kniha
    kv(g, 1.75, 0, -1.75, 0.8, 0.62, 0.5, fosna('#75583a', s, 0), { b: 0.02 });
    g.at(1.7, 0.625, -1.72, q => {
      q.push().ry(0.25);
      for (const d of [-1, 1]) kv(q, d * 0.09, 0, 0, 0.17, 0.028, 0.24, '#ddd6c0', { b: 0.004 });
      kv(q, 0, -0.004, 0, 0.38, 0.01, 0.27, '#7a3428', { plain: true });
      q.pop();
    });
    if (o.on) svicka(g, 2.02, 0.62, -1.86, 0.14, true);
    // prkna na bednách
    for (const z of LAVICE) {
      for (const x of [-1.7, 0.05, 1.75]) kv(g, x, 0, z, 0.36, 0.3, 0.3, fosna(r.pick(['#6a5236', '#7a6040', '#5d4a34']), x + z, 0), { b: 0.015 });
      kr(g, r.f(-0.04, 0.04), 0.3, z, 4.7, 0.045, 0.3, '#8a7050');
    }
  },
  /** Nemocný venku: plachta, matrace, přikrývka až k bradě a miska s vodou. */
  luzko_plachta(g, r, o) {
    const s = r.f(0, 40);
    for (const x of [-1.35, 1.35]) nos(g, [x, 0, 0.1], [x, 1.95, 0.1], 0.06, 0.06, fosna('#7a6244', x, 1), { n: 3 });
    nos(g, [-1.42, 1.92, 0.1], [1.42, 1.92, 0.1], 0.05, 0.05, '#6a5338', { n: 3 });
    latka(
      g,
      [-1.42, 1.96, 0.1],
      [1.42, 1.96, 0.1],
      [1.45, 0.05, -1.4],
      [-1.45, 0.05, -1.4],
      9,
      8,
      (_p, u, v) => dk('#6d7257', 0.8 + 0.3 * nz(u * 6 + s, v * 5)),
      { zah: 0.14, both: true }
    );
    kv(g, 0, 0.02, -0.2, 2.1, 0.17, 0.85, '#8f8a78', { b: 0.05 });
    kv(g, -0.82, 0.19, -0.2, 0.4, 0.1, 0.62, '#cfcabb', { b: 0.04 });
    // pod přikrývkou se to zvedá a klesá, hlava je zachumlaná
    g.at(0.12, 0.17, -0.2, q => mound(q, 0.86, 0.36, 0.3, '#7a4a3c', { s: 3 }));
    g.at(-0.68, 0.24, -0.2, q => blob(q, 0.12, 0.1, 0.13, '#4a382a', { seg: 8, n: 5 }));
    latka(g, [-0.55, 0.42, 0.16], [0.95, 0.3, 0.2], [1, 0.05, 0.42], [-0.5, 0.05, 0.4], 7, 3, '#7a4a3c', { zah: 0.06, both: true });
    g.at(-1.02, 0, 0.5, q =>
      rot(
        q,
        [
          [0.09, 0],
          [0.16, 0.1]
        ],
        '#c9cbc4',
        { seg: 10, both: true }
      )
    );
    zidlicka(g, 1.02, 0.62, -2.4, '#7a5636');
    if (o.on) svicka(g, -0.62, 0, 0.62, 0.12, true, 0.02);
  },
  /** Řada kočárků u zdi; děti už odrostly, nebo odjely. */
  kocarky(g, r) {
    const K: Cl[] = ['#4f6f8a', '#8a4a44', '#5a7a5a', '#8a7a4a', '#6a5a78'];
    for (let i = 0; i < 4; i++)
      kocar(g, -1.45 + i * 0.97, r.f(-0.08, 0.08), r.f(-0.25, 0.25) + (i === 2 ? PI : 0), K[(i + r.int(0, 1)) % 5], snezi());
  },
  /** Kus kolejnice, do kterého se tluče, když jde zle. */
  kolejnice(g, r) {
    for (const s of [-1, 1]) {
      nos(g, [s * 0.75, 0, -0.18], [s * 0.7, 2.3, 0], 0.11, 0.11, fosna('#6a5a44', s, 1));
      nos(g, [s * 0.75, 0, 0.18], [s * 0.7, 2.3, 0], 0.11, 0.11, fosna('#6a5a44', s + 3, 1));
    }
    nos(g, [-0.9, 2.3, 0], [0.9, 2.3, 0], 0.13, 0.13, fosna('#7a6446', 2));
    for (const s of [-1, 1]) lano(g, [s * 0.4, 2.26, 0], [s * 0.42, 1.68, 0], 0, 0.02, '#8a7a5a', 2);
    const K: CF = p => mx('#6a3a24', '#8a8378', 0.35 * nz(p[0] * 6, p[1] * 9));
    kv(g, 0, 1.44, 0, 1.2, 0.05, 0.2, K, { plain: true });
    kv(g, 0, 1.49, 0, 1.2, 0.13, 0.04, K, { plain: true });
    kv(g, 0, 1.6, 0, 1.2, 0.06, 0.1, K, { plain: true });
    vod(g, -0.12, -0.05, 0.14, 0.05, 1.662, '#b5b2aa');
    lano(g, [0.66, 2.26, 0], [0.7, 1.2, 0.05], 0, 0.012, '#8a7a5a', 2);
    nos(g, [0.7, 1.2, 0.05], [0.7, 0.78, 0.06], 0.03, 0.03, '#8a6a44');
    kv(g, 0.7, 0.7, 0.06, 0.1, 0.1, 0.2, '#4a4844', { b: 0.01 });
    void r;
  },
  /** Autobus, kterému někdo přidělal komín a zápraží. */
  autobus_dum(g, r, o) {
    const on = !!o.on;
    g.push().t(0, 0, -0.45);
    addProp(g, 'autobus', 7, { on });
    pipe(
      g,
      [
        [2.6, 2.5, 0.2],
        [2.6, 3.5, 0.2]
      ],
      0.11,
      '#4a4540',
      { seg: 7 }
    );
    g.at(2.6, 3.5, 0.2, q =>
      rot(
        q,
        [
          [0.24, 0],
          [0.02, 0.18]
        ],
        '#37322d',
        { seg: 7 }
      )
    );
    g.pop();
    // zápraží, stříška, dříví, prádlo
    kv(g, -1.4, 0, 1.35, 2.2, 0.22, 0.95, fosna('#7a6446', 3), { b: 0.02 });
    for (const x of [-2.4, -0.4]) nos(g, [x, 0.2, 1.75], [x, 2.35, 1.75], 0.07, 0.07, '#6a5a44');
    q4(g, [-2.7, 2.3, 1.95], [-0.1, 2.3, 1.95], [-0.1, 2.62, 0.85], [-2.7, 2.62, 0.85], '#5a6a62', '#5a6a62', '#6d7d74', '#6d7d74', 0, 0.08);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 7 - k; i++) {
        g.push().t(1.35 + (i + k * 0.5) * 0.24, 0.12 + k * 0.2, 1.35);
        disc(g, 0.115, r.pick(['#a5845c', '#94744e', '#b3946a']), { seg: 7, mid: '#7d5f3e' });
        g.pop();
        nos(g, [1.35 + (i + k * 0.5) * 0.24, 0.12 + k * 0.2, 1.34], [1.35 + (i + k * 0.5) * 0.24, 0.12 + k * 0.2, 0.95], 0.2, 0.2, '#6a5238');
      }
    lano(g, [-0.4, 2.2, 1.75], [3.6, 2.1, 1.6], 0.15, 0.012);
    ['#a8432f', '#d0c6aa', '#5f7fae', '#6a7a5a'].forEach((c, i) =>
      latka(
        g,
        [0.4 + i * 0.7, 2.0 - 0.03 * i, 1.7],
        [0.85 + i * 0.7, 1.98 - 0.03 * i, 1.7],
        [0.87 + i * 0.7, 1.35, 1.72],
        [0.42 + i * 0.7, 1.32, 1.72],
        3,
        3,
        c,
        { zah: 0.06, both: true }
      )
    );
    zidlicka(g, -1.9, 1.35, PI, '#8a4a34');
    if (on) svicka(g, -0.9, 0.22, 1.5, 0.2, true, 0.03);
  },
  /** Kotel na kolech, ze kterého jedl celý dvůr. */
  polni_kuchyne(g, r, o) {
    const on = !!o.on;
    for (const s of [-1, 1]) {
      g.push().t(-0.2, 0.42, s * 0.72);
      tyre(g, 0.42, 0.14, '#4f5a3c', { seg: 14 });
      g.pop();
    }
    kv(g, -0.2, 0.42, 0, 1.6, 0.62, 1.05, nater('#4f5a3c', 2), { b: 0.04 });
    g.push().t(-0.45, 1.04, 0);
    rot(
      g,
      [
        [0.44, 0],
        [0.46, 0.16],
        [0.4, 0.22],
        [0.12, 0.32],
        [0, 0.32]
      ],
      nater('#6a6f60', 5),
      { seg: 14 }
    );
    kr(g, 0, 0.3, 0, 0.16, 0.06, 0.05, '#23211e');
    g.pop();
    pipe(
      g,
      [
        [0.4, 1, -0.25],
        [0.4, 2.15, -0.25]
      ],
      0.09,
      '#37322d',
      { seg: 7 }
    );
    g.at(0.4, 2.15, -0.25, q =>
      rot(
        q,
        [
          [0.18, 0],
          [0.02, 0.13]
        ],
        '#2c2824',
        { seg: 7 }
      )
    );
    const [k, e] = zar('#ff8a40', 1);
    kr(g, -0.2, 0.52, 0.53, 0.34, 0.2, 0.02, on ? k : '#141210', { e: on ? e : 0 });
    nos(g, [0.6, 0.5, -0.3], [1.4, 0.42, 0], 0.07, 0.07, '#4f5a3c');
    nos(g, [0.6, 0.5, 0.3], [1.4, 0.42, 0], 0.07, 0.07, '#4f5a3c');
    // věž ešusů a naběračka
    for (let i = 0; i < 6; i++)
      g.at(1.15 + (i % 2) * 0.02, 0 + i * 0.11, 0.55, q =>
        rot(
          q,
          [
            [0.11, 0],
            [0.13, 0.1]
          ],
          '#8a8d88',
          { seg: 9, both: true }
        )
      );
    for (let i = 0; i < 4; i++)
      g.at(0.85, i * 0.11, 0.62, q =>
        rot(
          q,
          [
            [0.11, 0],
            [0.13, 0.1]
          ],
          '#8a8d88',
          { seg: 9, both: true }
        )
      );
    for (let i = 0; i < 5; i++) nos(g, [-1.25 + i * 0.02, 0.05 + i * 0.09, 0.3 - i * 0.03], [-0.8, 0.05 + i * 0.09, 0.62], 0.09, 0.08, '#6a5238');
    void r;
  },
  /** Krmítko pro sýkorky, o které se někdo pořád stará. */
  budka_ptaci(g, r) {
    nos(g, [0, 0, 0], [0, 1.7, 0], 0.09, 0.09, fosna('#7a6446', 1, 1));
    kv(g, 0, 1.7, 0, 0.62, 0.05, 0.5, fosna('#8d7a5a'), { b: 0.01 });
    for (const [a, b] of [
      [-0.26, -0.2],
      [0.26, -0.2],
      [-0.26, 0.2],
      [0.26, 0.2]
    ])
      nos(g, [a, 1.75, b], [a, 2.1, b], 0.035, 0.035, '#7a6446');
    for (const s of [-1, 1])
      q4(
        g,
        s > 0 ? [-0.4, 2.08, 0.36] : [0.4, 2.08, -0.36],
        s > 0 ? [0.4, 2.08, 0.36] : [-0.4, 2.08, -0.36],
        s > 0 ? [0.4, 2.36, 0] : [-0.4, 2.36, 0],
        s > 0 ? [-0.4, 2.36, 0] : [0.4, 2.36, 0],
        '#8a4a34',
        '#8a4a34',
        '#a05a40',
        '#a05a40'
      );
    for (const x of [-0.38, 0.38]) t3(g, [x, 2.08, 0.34], [x, 2.08, -0.34], [x, 2.34, 0], '#7a6446', '#7a6446', '#8d7a5a');
    for (let i = 0; i < 9; i++) g.at(r.f(-0.22, 0.22), 1.755, r.f(-0.16, 0.16), q => blob(q, 0.02, 0.012, 0.016, '#c9a85a', { seg: 5, n: 2 }));
    // sýkorky
    for (const [x, y, z, a] of [
      [-0.14, 1.77, 0.12, 0.6],
      [0.2, 1.77, 0.05, 2.4],
      [0.12, 2.37, 0, 4]
    ]) {
      g.push()
        .t(x, y + 0.04, z)
        .ry(a);
      blob(g, 0.06, 0.045, 0.04, '#c8b04a', { seg: 7, n: 4 });
      g.at(0.05, 0.04, 0, q => blob(q, 0.032, 0.03, 0.03, '#23272c', { seg: 6, n: 3 }));
      t3(g, [-0.05, 0.02, -0.012], [-0.05, 0.02, 0.012], [-0.13, 0.03, 0], '#4f6f8a');
      g.pop();
    }
  },
  /** Šachovnice na zemi, figury z hydrantů, kýblů a lahví. */
  sachovnice(g, r) {
    const s = 0.56;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++)
        vod(g, (i - 4) * s, (j - 4) * s, (i - 3) * s, (j - 3) * s, 0.02, dk((i + j) % 2 ? '#a59d88' : '#3f3c37', r.f(0.85, 1.12)));
    const F = (i: number, j: number, h: number, c: Cl, typ: number, lezi = false) => {
      g.push().t((i - 3.5) * s, lezi ? 0.17 : 0.02, (j - 3.5) * s);
      if (lezi) g.ry(r.f(0, 6)).rz(PI / 2);
      if (typ === 0)
        rot(
          g,
          [
            [0.15, 0],
            [0.13, h * 0.4],
            [0.07, h * 0.7],
            [0.11, h * 0.86],
            [0, h]
          ],
          c,
          { seg: 8 }
        );
      else if (typ === 1) {
        rot(
          g,
          [
            [0.19, 0],
            [0.16, h * 0.2],
            [0.14, h * 0.8],
            [0.19, h]
          ],
          c,
          { seg: 8, both: true }
        );
      } else {
        rot(
          g,
          [
            [0.2, 0],
            [0.12, h * 0.3],
            [0.1, h * 0.75],
            [0.17, h * 0.86],
            [0.09, h * 0.92],
            [0, h]
          ],
          c,
          { seg: 9 }
        );
        kr(g, 0, h, 0, 0.05, 0.14, 0.05, c);
      }
      g.pop();
    };
    const B: Cl = '#c9c3b0',
      C2: Cl = '#7a3a2c';
    for (const [i, j, h, c, t, l] of [
      [0, 7, 0.75, B, 1, 0],
      [4, 7, 1.05, B, 2, 0],
      [3, 5, 0.9, B, 2, 0],
      [1, 6, 0.5, B, 0, 0],
      [2, 5, 0.5, B, 0, 0],
      [5, 6, 0.5, B, 0, 0],
      [6, 6, 0.5, B, 0, 0],
      [7, 7, 0.75, B, 1, 0],
      [4, 0, 1.05, C2, 2, 0],
      [0, 0, 0.75, C2, 1, 0],
      [2, 2, 0.5, C2, 0, 0],
      [3, 3, 0.5, C2, 0, 0],
      [6, 1, 0.5, C2, 0, 0],
      [7, 2, 0.9, C2, 2, 1],
      [5, 3, 0.75, C2, 1, 1]
    ] as [number, number, number, Cl, number, number][])
      F(i, j, h, c, t, !!l);
    for (const z of [-1, 1]) zidlicka(g, 0.3 * z, z * 2.42, z > 0 ? PI : 0, '#6a4a30', z > 0);
  }
};

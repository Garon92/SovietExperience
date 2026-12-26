// Čtvrtá sada strojů: co se na dvoře objeví, když se z jiného kraje přiveze jeho věc. Koks, teplo, pochodeň, hliník, hlubina,
// kontejnery, stožár, kombajn, čaj a sondy. K tomu tři haldy krajů a doplňky, které se přidělají na stroj, co už stojí.
// Stejná stavebnice i měřítko jako stroje3.ts. Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z, pás má horní plochu 0,34 m.
// Pozor: soubory strojů se importují navzájem. Co je ze stroje.ts a stroje2.ts, smí se volat jen uvnitř funkcí.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { StrojDef } from './stroje';
import { bx, BB, strana, budik, lampa, suse, kopa, plech } from './stroje';
import {
  fosny,
  deska,
  tyc,
  hadice,
  rot,
  vl,
  fosna,
  zlab,
  kolecko,
  kontrolka,
  zubate,
  zdivo,
  zapec,
  ZAR,
  TEPLO,
  ZELENE,
  RUDE,
  MED,
  MOSAZ,
  KOV,
  LESK,
  SKLO,
  Svetlo
} from './stroje2';
import {
  V3,
  C3,
  Cl,
  CF,
  PI,
  TAU,
  mx,
  dk,
  sst,
  lp,
  nz,
  nz2,
  worn,
  q4,
  t3,
  patch,
  pn,
  pipe,
  ln,
  disc,
  chunk,
  ext,
  blob,
  txt,
  tyre,
  fire
} from './props-street';

export const STROJE4 = {
  koksovna: { w: 3, d: 2, h: 3.9, cs: 'Koksovna' },
  teplarna: { w: 3, d: 3, h: 5.6, cs: 'Teplárna' },
  pochoden: { w: 1, d: 1, h: 5.2, cs: 'Pochodeň' },
  elektrolyza: { w: 3, d: 3, h: 2.6, cs: 'Elektrolýza' },
  hlubina: { w: 2, d: 2, h: 5.4, cs: 'Hlubinný vrt' },
  prekladiste: { w: 3, d: 3, h: 4.4, cs: 'Překladiště' },
  stozar: { w: 2, d: 2, h: 11, cs: 'Stožár' },
  kombajn: { w: 3, d: 3, h: 2.9, cs: 'Kombajn' },
  cajovna: { w: 3, d: 3, h: 3.1, cs: 'Čajovna' },
  rampa: { w: 3, d: 3, h: 5.4, cs: 'Rampa' },
  velin: { w: 2, d: 2, h: 3.1, cs: 'Velín' },
  halda_vorkut: { w: 3, d: 3, h: 1.2, cs: 'Vorkutské uhlí' },
  halda_bauxit: { w: 3, d: 3, h: 1.2, cs: 'Bauxit' },
  halda_diamant: { w: 3, d: 3, h: 1, cs: 'Diamantová zem' }
} as const satisfies Record<string, StrojDef>;
type K = keyof typeof STROJE4;
export const CASTI4: Partial<Record<K, { x: number; y: number; z: number; ax: 'x' | 'y' | 'z'; sp: number; kyv?: number }>> = {
  koksovna: { x: 1.2, y: 0.86, z: 0.42, ax: 'z', sp: 0.5 },
  teplarna: { x: 1.3, y: 0.98, z: 0.72, ax: 'x', sp: 1.5 },
  elektrolyza: { x: -0.98, y: 2.16, z: 0.5, ax: 'x', sp: 0.16, kyv: 0.16 },
  hlubina: { x: 0.12, y: 0.62, z: -0.1, ax: 'y', sp: 1.1 },
  prekladiste: { x: 0.1, y: 3.62, z: 0.12, ax: 'x', sp: 0.11, kyv: 0.09 },
  stozar: { x: 0, y: 10.36, z: 0, ax: 'y', sp: 0.12 },
  kombajn: { x: 0, y: 0.72, z: 1.12, ax: 'x', sp: 0.45 },
  rampa: { x: -1.02, y: 2.5, z: -0.86, ax: 'y', sp: 0.14 }
};
export const KOUR4: Partial<Record<K, [number, number, number]>> = {
  koksovna: [-1.18, 3.92, -0.62],
  teplarna: [-0.92, 5.6, -0.92],
  pochoden: [0, 5.1, 0],
  elektrolyza: [0.3, 1.5, 0],
  hlubina: [-0.72, 1.7, -0.62],
  cajovna: [0.52, 1.62, 0.18]
};
const SVETLA: Partial<Record<K, Svetlo[]>> = {
  koksovna: [
    [-0.7, 0.6, 1.0, 1.0, 0.9],
    [0.3, 0.6, 1.0, 1.0, 0.9],
    [1.2, 2.0, 0.6, 1.4, 0.6]
  ],
  teplarna: [
    [-0.5, 1.2, 1.5, 1.7, 0.9],
    [0.8, 1.9, 1.5, 1.6, 0.8]
  ],
  pochoden: [
    [0, 4.9, 0, 3.4, 1.5],
    [0.3, 0.8, 0.4, 0.8, 0.4]
  ],
  elektrolyza: [
    [0.3, 1.2, 0.2, 1.7, 1.1],
    [-1.1, 2.3, 0.9, 1.4, 0.7]
  ],
  hlubina: [
    [0.5, 1.9, 0.5, 1.9, 1.1],
    [0, 5.2, 0, 1.0, 0.6]
  ],
  prekladiste: [
    [0.9, 3.3, 0.9, 2.2, 0.9],
    [-0.9, 3.3, 0.9, 2.2, 0.9]
  ],
  stozar: [
    [0, 10.6, 0, 1.2, 0.9],
    [0, 5.6, 0, 1.0, 0.7],
    [0.4, 1.3, 0.8, 1.1, 0.7]
  ],
  kombajn: [
    [0.5, 1.9, 1.5, 1.5, 0.8],
    [-0.5, 1.9, 1.5, 1.5, 0.8]
  ],
  cajovna: [
    [-0.7, 1.9, 0.9, 1.9, 1.1],
    [0.8, 1.9, 0.9, 1.9, 1.1],
    [0.1, 1.5, -0.4, 1.9, 0.9]
  ],
  velin: [
    [0, 1.3, 0.2, 1.7, 1.2],
    [0.4, 1.6, -0.4, 1.2, 0.7]
  ],
  rampa: [
    [-1.0, 2.2, -0.8, 1.2, 0.7],
    [0.9, 0.7, 1.1, 1.3, 0.8]
  ]
};
type Draw = (g: GB, r: Rng, o: { on?: boolean }) => void;
/** Kreslí v posunuté soustavě a vrátí se. */
const v = (g: GB, x: number, y: number, z: number, f: () => void, ry = 0) => {
  g.push().t(x, y, z);
  if (ry) g.ry(ry);
  f();
  g.pop();
};
/** Ztuhlý beton s fleky. */
const beton =
  (s: number, c: Cl = '#6d685d'): CF =>
  p =>
    dk(c, 0.78 + 0.42 * nz(p[0] * 2.4 + s, p[2] * 2.4 + p[1]));
/** Příruba kolem svislé roury. */
const obruc = (g: GB, x: number, y: number, z: number, R: number, c: Cl = '#77736a', h = 0.05, seg = 12) =>
  v(g, x, y, z, () =>
    rot(
      g,
      [
        [R, -h],
        [R + 0.035, -h * 0.7],
        [R + 0.035, h * 0.7],
        [R, h]
      ],
      c,
      { seg }
    )
  );
/** Příhradový stožár: čtyři nohy z (R0 dole) do (R1 nahoře), n pater s křížovými vzpěrami. */
const prihrada = (g: GB, y0: number, y1: number, R0: number, R1: number, n: number, q: number, c: (y: number) => Cl) => {
  const R = (t: number) => lp(R0, R1, t),
    P = (i: number, t: number): V3 => [(i % 3 ? 1 : -1) * R(t), lp(y0, y1, t), (i > 1 ? 1 : -1) * R(t)];
  for (let k = 0; k < n; k++) {
    const a = k / n,
      b = (k + 1) / n,
      col = c(lp(y0, y1, a));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      pipe(g, [P(i, a), P(i, b)], q, col, { seg: 4 });
      pipe(g, [P(i, b), P(j, b)], q * 0.62, col, { seg: 3 });
      pipe(g, k % 2 ? [P(i, a), P(j, b)] : [P(j, a), P(i, b)], q * 0.55, dk(col, 0.86), { seg: 3 });
    }
  }
};
/** Žebřík podél svislice. */
const zebrik = (g: GB, x: number, z: number, y0: number, y1: number, w = 0.24, c: Cl = '#8b887e') => {
  for (const s of [-1, 1]) tyc(g, [x + (s * w) / 2, y0, z, x + (s * w) / 2, y1, z], 0.014, c, { seg: 3 });
  for (let y = y0 + 0.14; y < y1; y += 0.22) tyc(g, [x - w / 2, y, z, x + w / 2, y, z], 0.011, c, { seg: 3 });
};
/** Svítící okno s mřížkou, líc k +Z. */
const okno = (g: GB, x: number, y: number, z: number, w: number, h: number, on: boolean | undefined, nx = 2, ny = 2, c: Cl = '#5b4632') => {
  v(g, x, y, z, () => {
    q4(g, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], on ? TEPLO : '#26302f', undefined, undefined, undefined, on ? 1.5 : SKLO);
    for (let i = 0; i <= nx; i++) ln(g, [lp(-w / 2, w / 2, i / nx), 0, 0.012], [lp(-w / 2, w / 2, i / nx), h, 0.012], 0.035, [0, 0, 1], c);
    for (let i = 0; i <= ny; i++) ln(g, [-w / 2, lp(0, h, i / ny), 0.014], [w / 2, lp(0, h, i / ny), 0.014], 0.035, [0, 0, 1], c);
  });
};

// ═════════════ sever: koks a teplo ═════════════
/** Koksovna: baterie tří pecí se žhavými dvířky, nahoře plnicí vozík, za ní komín a stranou nádrž, do které stéká dehet. */
const koksovna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    PAL: Cl[] = ['#6b3d2c', '#7a4632', '#57332a', '#845138'],
    W = 1.98,
    H = 1.36,
    X = -0.44;
  suse(g, () => deska(g, 2.94, 1.94, 0.1, beton(s, '#5a554c'), 7));
  // zděné těleso baterie, kolem dvířek začouzené
  const dv = [-0.66, 0, 0.66],
    vedle = (x: number) => Math.min(...dv.map(q => Math.abs(x - q)));
  v(g, X, 0.1, -0.2, () => {
    for (let q = 0; q < 4; q++)
      strana(g, q, q % 2 ? W / 2 : 0.62, g =>
        zdivo(g, q % 2 ? 1.24 : W, H, q % 2 ? 5 : 8, 11, {
          pal: PAL,
          soot: (x, y) => (q ? 0.25 : 0.72 * sst(0.42, 0.1, vedle(x)) + 0.4 * sst(0.7, 1.3, y)),
          hole: (x, y) => !q && y > 0.1 && y < 1.02 && vedle(x) < 0.2
        })
      );
    // plošina nahoře s kolejemi a poklopy
    suse(g, () => BB(g, 0, H, 0, W + 0.12, 0.08, 1.36, worn('#4d4a44', 0.2, { s, dirt: 0.3 }), 0.015));
    for (const z of [-0.34, 0.3]) ln(g, [-W / 2, H + 0.1, z], [W / 2, H + 0.1, z], 0.035, [0, 1, 0], '#a5a196');
    for (const x of dv) {
      vl(g, x, H + 0.1, -0.02, 'y', 0.12, 0.05, '#3b3a36', { seg: 9 });
      vl(g, x, H + 0.135, -0.02, 'y', 0.05, 0.04, on ? ZAR : '#232120', { seg: 7, e: on ? 2.2 : 0 });
    }
    // ocelové vzpěry mezi pecemi
    for (const x of [-0.98, -0.33, 0.33, 0.98]) BB(g, x, 0, 0.65, 0.07, H + 0.02, 0.07, worn('#5e5a52', 0.35, { s: s + x, low: 0.4 }), 0.01);
    for (const y of [0.05, 1.12]) BB(g, 0, y, 0.67, W, 0.05, 0.05, worn('#5e5a52', 0.35, { s: s + y }), 0.01);
  });
  // tři dvířka: prostřední pootevřená a v nich žár
  dv.forEach((x, i) =>
    v(g, X + x, 0.2, 0.43, () => {
      const ot = i === 1;
      q4(
        g,
        [-0.2, 0, 0.012],
        [0.2, 0, 0.012],
        [0.2, 0.92, 0.012],
        [-0.2, 0.92, 0.012],
        on ? ZAR : '#17130f',
        undefined,
        undefined,
        undefined,
        on ? 1.5 : 0
      );
      for (const q of [-1, 1]) BB(g, q * 0.225, -0.02, 0.012, 0.05, 0.98, 0.05, '#3b3733', 0.008);
      BB(g, 0, 0.92, 0.012, 0.5, 0.06, 0.05, '#3b3733', 0.008);
      if (on && ot)
        for (let k = 0; k < 7; k++) (g.push().t(r.f(-0.14, 0.14), r.f(0, 0.5), 0), chunk(g, 0.1, 0.1, 0.08, dk('#ff9a3a', 0.4), r, 0.4), g.pop());
      g.push().t(ot ? -0.2 : 0, 0, 0.05);
      if (ot) g.ry(-1.9).t(0.19, 0, 0);
      BB(g, 0, 0, 0, 0.37, 0.92, 0.07, worn(on ? '#6a3a26' : '#474039', 0.5, { s: s + i * 3, low: 0.5 }), 0.02);
      for (const y of [0.2, 0.68]) BB(g, 0, y, 0.045, 0.4, 0.06, 0.04, '#33302c', 0.01);
      vl(g, 0.0, 0.47, 0.07, 'z', 0.05, 0.06, '#8b887e', { seg: 7 });
      if (!ot && on) for (const q of [-1, 1]) ln(g, [q * 0.185, 0.04, 0.05], [q * 0.185, 0.9, 0.05], 0.014, [0, 0, 1], ZAR, 2.4);
      g.pop();
    })
  );
  // hrana žhavého koksu, co se právě vyhrnul, a skluz k pásu
  v(g, X, 0.1, 0.78, () => {
    zlab(g, 0, 0.52, -0.24, 0.32, 0.18, 0.24, worn('#6d6960', 0.4, { s }), 0.08);
    for (let i = 0; i < 16; i++) {
      const z = r.f(-0.2, 0.1);
      g.push()
        .t(r.f(-0.2, 0.2), lp(0.32, 0.25, (z + 0.24) / 0.42) + 0.01, z)
        .ry(r() * TAU);
      chunk(g, 0.12, 0.1, 0.1, on && i % 3 ? dk('#ff7a2a', 0.34) : r.pick(['#4c4a48', '#5d5a57', '#3a3836']), r, 0.4);
      g.pop();
    }
  });
  // plnicí vozík na střeše baterie
  v(g, X - 0.5, 1.64, -0.22, () => {
    for (const x of [-0.2, 0.2]) for (const z of [-0.32, 0.32]) vl(g, x, 0, z, 'z', 0.07, 0.04, '#33302c', { seg: 9, vik: 2 });
    rot(
      g.push().t(0, 0.02, 0),
      [
        [0.16, 0.02],
        [0.36, 0.44],
        [0.39, 0.46],
        [0.34, 0.46]
      ],
      worn('#8a7a3a', 0.35, { s: s + 5 }),
      { seg: 8 }
    );
    kopa(g.t(0, 0.42, 0), 0.3, 0.14, s, '#1d1c1c', { seg: 9, n: 3, rough: 0.12 });
    g.pop();
  });
  // sběrné potrubí plynu se zvony, komín
  const TR = worn('#4a4f4c', 0.32, { s: s + 9 });
  for (const x of dv) hadice(g, [X + x, 1.6, -0.62, X + x, 2.0, -0.62, X + x, 2.12, -0.78], 7, 0.055, TR, { seg: 7 });
  tyc(g, [X - 1.02, 2.14, -0.8, X + 1.16, 2.14, -0.8], 0.115, TR, { seg: 10, cap: true });
  for (const x of [-0.98, -0.34, 0.34, 1.0]) v(g, X + x, 2.14, -0.8, () => (g.rz(PI / 2), rot(g, [[0.115, -0.03], [0.15, 0], [0.115, 0.03]], '#7d796f', { seg: 10 }))); // prettier-ignore
  v(g, -1.18, 0.1, -0.7, () => {
    for (let q = 0; q < 4; q++) strana(g, q, 0.21, g => zdivo(g, 0.42, 0.9, 2, 7, { pal: PAL }));
    rot(
      g,
      [
        [0.19, 0.9],
        [0.15, 3.56],
        [0.2, 3.6],
        [0.2, 3.76],
        [0.11, 3.76]
      ],
      p => mx(worn('#6f4a38', 0.25, { s })(p), '#171412', sst(2.7, 3.6, p[1])),
      { seg: 11 }
    );
    for (const y of [1.5, 2.4, 3.2]) obruc(g, 0, y, 0, lp(0.185, 0.155, (y - 0.9) / 2.6), '#3b3733', 0.03, 11);
  });
  // dehet: chladič s žebry, nádrž s vodoznakem, ucho k potrubí
  v(g, 1.12, 0.1, -0.42, () => {
    rot(
      g,
      [
        [0.3, 0],
        [0.3, 1.24],
        [0.22, 1.36],
        [0.06, 1.42]
      ],
      p => mx(worn('#2f3330', 0.28, { s: s + 3 })(p), '#0f0d0c', 0.75 * sst(0.55, 0.7, nz(p[0] * 7 + s, p[1] * 1.3, p[2] * 7)) * sst(1.2, 0.3, p[1])),
      { seg: 14 }
    );
    for (const y of [0.3, 0.72, 1.12]) obruc(g, 0, y, 0, 0.3, '#5b5a54', 0.03, 14);
    tyc(g, [0.2, 0.22, 0.24, 0.2, 1.1, 0.24], 0.022, on ? '#7a5a2a' : '#3a342c', { seg: 6 });
    for (const y of [0.22, 1.1]) vl(g, 0.17, y, 0.22, 'z', 0.034, 0.1, MOSAZ, { seg: 7, vik: 2 });
    zebrik(g, -0.12, 0.33, 0.05, 1.2, 0.2);
  });
  hadice(g, [X + 1.16, 2.14, -0.8, 1.12, 2.14, -0.8, 1.12, 1.9, -0.56, 1.12, 1.5, -0.42], 9, 0.075, TR, { seg: 8 });
  // odsávač se setrvačníkem (kolo se točí zvlášť)
  v(g, 1.2, 0.1, 0.4, () => {
    BB(g, 0, 0, -0.08, 0.44, 0.34, 0.4, worn('#5c6a4a', 0.3, { s: s + 6, low: 0.3 }), 0.02);
    vl(g, 0, 0.76, -0.2, 'z', 0.24, 0.24, '#4c5a3d', { seg: 14, vik: 2, cap: '#5a6a48' });
    BB(g, 0, 0.34, -0.2, 0.22, 0.24, 0.2, '#3f4a34', 0.015);
    hadice(g, [0, 0.98, -0.2, 0, 1.24, -0.26, 0, 1.3, -0.6], 7, 0.05, TR, { seg: 7 });
    budik(g, -0.12, 0.24, 0.125, 0.05, on ? 0.6 : 2.6, on ? 0.7 : 0);
    kontrolka(g, 0.1, 0.22, 0.13, on);
  });
  // lampa na rameni a lopata
  tyc(g, [0.72, 0.1, 0.66, 0.72, 2.3, 0.66, 0.9, 2.5, 0.72], 0.022, '#77736a', { seg: 5 });
  lampa(g, 0.98, 2.4, 0.74, 0.14, '#4c5a37', on);
  v(g, 0.62, 0.1, 0.62, () => {
    g.rx(-0.22);
    tyc(g, [0, 0, 0, 0, 1.0, 0], 0.018, '#a5835c', { seg: 4 });
    BB(g, 0, -0.02, 0, 0.2, 0.26, 0.025, '#6d6a62', 0.005);
  });
};
const koksovnaDil = (g: GB) => {
  zubate(g.push().t(0, 0, -0.03), 0.23, 14, 0.05, '#8a3a26', { dira: 0.2 });
  g.pop();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    ln(g, [0, 0, 0.034], [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.034], 0.035, [0, 0, 1], '#c4a24a');
  }
  vl(g, 0, 0, 0.02, 'z', 0.05, 0.08, '#c4c0b3', { seg: 8 });
};
/** Teplárna: cihlová kotelna s vysokými okny, tlustý komín a stříbrné roury, které vedou teplo k domům. */
const teplarna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    PAL: Cl[] = ['#8a5038', '#9a5c40', '#7a4631', '#a5684a'],
    W = 2.0,
    D = 1.7,
    H = 2.1,
    IZ = worn('#b9bcb6', 0.14, { s: s + 12, dirt: 0.18 });
  suse(g, () => deska(g, 2.94, 2.94, 0.1, beton(s), 8));
  // ——— kotelna ———
  v(g, -0.38, 0.1, -0.02, () => {
    const O = [-0.62, 0, 0.62];
    for (let q = 0; q < 4; q++)
      strana(g, q, (q % 2 ? W : D) / 2, g => {
        const L = q % 2 ? D : W;
        zdivo(g, L, H, q % 2 ? 7 : 8, 17, { pal: PAL, soot: (x, y) => 0.4 * sst(0.4, 0, y) + 0.3 * sst(1.7, 2.1, y) });
        if (q === 2) return;
        for (const x of q ? [-0.4, 0.4] : O) {
          okno(g, x, 0.74, 0.008, 0.4, 0.98, on, 2, 4, '#4a3b2e');
          bx(g, x, 0.68, 0.02, 0.5, 0.06, 0.1, '#b3a78e');
          bx(g, x, 1.72, 0.01, 0.5, 0.1, 0.05, '#6d3c2a');
        }
        // římsa a pilastry
        BB(g, 0, H - 0.1, 0.03, L + 0.1, 0.12, 0.08, '#b3a78e', 0.015);
        for (const x of [-L / 2 + 0.06, L / 2 - 0.06]) BB(g, x, 0, 0.02, 0.12, H, 0.05, '#7a4631', 0.01);
      });
    // střecha se světlíkem
    suse(g, () => BB(g, 0, H, 0, W + 0.1, 0.07, D + 0.1, worn('#3f3b36', 0.2, { s }), 0.02));
    v(g, 0.1, H + 0.07, 0.02, () => {
      BB(g, 0, 0, 0, 1.3, 0.12, 0.62, '#4c4841', 0.015);
      for (const q of [-1, 1])
        q4(
          g,
          ...((q > 0
            ? [[-0.6, 0.12, 0.3], [0.6, 0.12, 0.3], [0.6, 0.42, 0], [-0.6, 0.42, 0]]
            : [[0.6, 0.12, -0.3], [-0.6, 0.12, -0.3], [-0.6, 0.42, 0], [0.6, 0.42, 0]]) as [V3, V3, V3, V3]), // prettier-ignore
          on ? TEPLO : '#2b3634',
          undefined,
          undefined,
          undefined,
          on ? 0.9 : SKLO
        );
      for (let i = 0; i < 5; i++) {
        const x = -0.6 + i * 0.3;
        tyc(g, [x, 0.13, 0.31, x, 0.43, 0, x, 0.13, -0.31], 0.016, '#77736a', { seg: 3 });
      }
    });
    // vrata k uhlí, za nimi topeniště
    v(g, 0, 0, D / 2 + 0.02, () => {
      q4(g, [-0.27, 0, 0], [0.27, 0, 0], [0.27, 0.62, 0], [-0.27, 0.62, 0], on ? ZAR : '#17130f', undefined, undefined, undefined, on ? 2 : 0);
      for (const q of [-1, 1]) {
        g.push()
          .t(q * 0.27, 0, 0.01)
          .ry(q * 1.15);
        BB(g, -q * 0.13, 0, 0, 0.26, 0.6, 0.03, worn('#4a5a52', 0.35, { s: s + q }), 0.008);
        g.pop();
      }
      bx(g, 0, 0.62, 0, 0.66, 0.06, 0.08, '#3b3a36');
    });
  });
  // hromádka uhlí a kolečko u vrat
  v(g, -0.46, 0.1, 1.18, () => {
    kopa(g, 0.36, 0.22, s, '#1b1a1b', { seg: 11, n: 4, rough: 0.16 });
    for (let i = 0; i < 8; i++)
      (g
        .push()
        .t(r.f(-0.32, 0.32), r.f(0, 0.12), r.f(-0.22, 0.24))
        .ry(r() * 6),
        chunk(g, 0.12, 0.09, 0.1, '#242326', r, 0.4),
        g.pop());
  });
  // ——— komín ———
  v(g, -0.92, 0.1, -0.92, () => {
    rot(
      g,
      [
        [0.34, 0],
        [0.33, 0.5],
        [0.29, 0.56],
        [0.2, 5.2],
        [0.26, 5.26],
        [0.26, 5.46],
        [0.15, 5.46]
      ],
      p => {
        const pruh = p[1] > 3.7 && p[1] < 5.2 ? Math.floor((p[1] - 3.7) / 0.5) % 2 : -1;
        return mx(worn(pruh === 0 ? '#b5402c' : pruh === 1 ? '#d5cfc0' : '#87553f', 0.2, { s, dirt: 0.25 })(p), '#1c1917', sst(4.7, 5.5, p[1]));
      },
      { seg: 13 }
    );
    for (const y of [1.4, 2.5, 3.6]) obruc(g, 0, y, 0, lp(0.29, 0.2, y / 5.2), '#3b3733', 0.03, 13);
    zebrik(g, 0, 0.32, 0.7, 5.1, 0.2, '#6d6a62');
  });
  // ——— roury s teplem: dvě tlusté stříbrné do boku, smyčka přes patky ———
  for (const [z, y] of [
    [0.1, 0.5],
    [-0.42, 0.5]
  ]) {
    hadice(g, [0.62, 1.2, z, 0.98, 1.2, z, 1.12, 1.02, z, 1.12, y + 0.14, z, 1.2, y, z, 1.47, y, z], 14, 0.13, IZ, { seg: 11 });
    for (const [x, h, R] of [
      [0.78, 1.2, 0.13],
      [1.4, y, 0.13]
    ])
      v(g, x, h, z, () => (g.rz(PI / 2), rot(g, [[R, -0.04], [R + 0.04, -0.03], [R + 0.04, 0.03], [R, 0.04]], '#77736a', { seg: 11 }))); // prettier-ignore
    BB(g, 1.28, 0.1, z, 0.14, y - 0.22, 0.2, '#6d685d', 0.015);
  }
  v(
    g,
    0.98,
    1.36,
    0.1,
    () => (vl(g, 0, 0.02, 0, 'y', 0.04, 0.14, MOSAZ, { seg: 7 }), g.t(0, 0.1, 0).rx(-PI / 2), kolecko(g, 0.15, '#c23a24', 11, 3))
  );
  v(
    g,
    0.98,
    1.36,
    -0.42,
    () => (vl(g, 0, 0.02, 0, 'y', 0.04, 0.14, MOSAZ, { seg: 7 }), g.t(0, 0.1, 0).rx(-PI / 2), kolecko(g, 0.15, '#2f6a9a', 11, 3))
  );
  // ——— oběhové čerpadlo s motorem (větrák se točí zvlášť) ———
  v(g, 1.02, 0.1, 0.72, () => {
    BB(g, 0, 0, 0, 0.84, 0.16, 0.46, beton(s + 4), 0.02);
    vl(g, -0.14, 0.42, 0, 'x', 0.22, 0.34, '#3f6a86', { seg: 14, vik: 2, cap: '#355a72' });
    vl(g, 0.16, 0.42, 0, 'x', 0.17, 0.26, '#6f4f36', { seg: 12, vik: 2 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ln(
        g,
        [0.04, 0.42 + Math.sin(a) * 0.175, Math.cos(a) * 0.175],
        [0.28, 0.42 + Math.sin(a) * 0.175, Math.cos(a) * 0.175],
        0.02,
        [0, Math.sin(a), Math.cos(a)],
        '#8a6748'
      );
    }
    hadice(g, [-0.14, 0.62, 0, -0.14, 0.86, 0, -0.14, 1.02, -0.26, -0.14, 1.1, -0.6], 9, 0.08, IZ, { seg: 9 });
  });
  // rozvaděč s budíky na čele vpravo
  v(g, 0.98, 0.1, 1.24, () => {
    BB(g, 0, 0, 0, 0.5, 0.9, 0.18, worn('#5f6f6a', 0.22, { s: s + 2 }), 0.015);
    budik(g, -0.12, 0.7, 0.1, 0.075, on ? 0.7 : 2.7, on ? 0.8 : 0);
    budik(g, 0.12, 0.7, 0.1, 0.075, on ? 1.1 : 2.7, on ? 0.8 : 0);
    for (let i = 0; i < 4; i++) kontrolka(g, -0.15 + i * 0.1, 0.48, 0.1, on, i ? ZELENE : RUDE, 0.04);
    for (let i = 0; i < 3; i++) bx(g, -0.12 + i * 0.12, 0.26, 0.1, 0.04, 0.1, 0.03, '#1d1b19');
  });
  // cedule s kapkou tepla nad vraty
  v(g, -0.38, 1.98, 0.92, () => {
    BB(g, 0, 0, 0, 0.98, 0.2, 0.03, '#274a5c', 0.01);
    v(g, 0, 0.055, 0.018, () => txt(g, 'ТЕПЛО', 0.1, on ? '#ffe2a8' : '#c9c3ac', { e: on ? 0.7 : 0 }));
  });
};
const teplarnaDil = (g: GB) => {
  for (let i = 0; i < 6; i++) {
    g.push().rx((i / 6) * TAU);
    q4(g, [0.02, 0.03, -0.03], [-0.02, 0.03, 0.05], [-0.02, 0.16, 0.06], [0.02, 0.16, -0.04], '#b9b6ab');
    q4(g, [-0.02, 0.03, 0.05], [0.02, 0.03, -0.03], [0.02, 0.16, -0.04], [-0.02, 0.16, 0.06], '#7d7a70');
    g.pop();
  }
  vl(g, 0.02, 0, 0, 'x', 0.045, 0.08, '#c4c0b3', { seg: 8 });
};

// ═════════════ západní Sibiř: pochodeň ═════════════
/** Pochodeň: vysoká roura na příhradě, nahoře plamen, dole ventil. Je ji vidět přes celé město. */
const pochoden: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40);
  suse(g, () => deska(g, 0.92, 0.92, 0.12, beton(s), 4));
  prihrada(g, 0.12, 3.5, 0.34, 0.15, 6, 0.024, y => (Math.floor(y / 0.58) % 2 ? '#b5a98e' : '#a53a28'));
  const T = worn('#6f6c64', 0.35, { s, low: 1 });
  tyc(g, [0, 0.12, 0, 0, 4.35, 0], 0.075, p => mx(T(p), '#1a1614', sst(3.4, 4.3, p[1])), { seg: 9 });
  // hlavice s límcem proti větru
  v(g, 0, 4.3, 0, () => {
    rot(
      g,
      [
        [0.08, 0],
        [0.15, 0.1],
        [0.17, 0.42],
        [0.13, 0.42],
        [0.1, 0.12]
      ],
      p => mx('#2b2623', on ? '#7a2f18' : '#2b2623', sst(0.1, 0.4, p[1])),
      { seg: 11 }
    );
    if (on) {
      fire(g.push().t(0, 0.34, 0), r, 0.2, 0.62, 7);
      g.pop();
      v(g, 0, 0.36, 0, () => (g.rx(-PI / 2), disc(g, 0.12, dk('#ffb14a', 0.4), { seg: 9, e: 3 })));
    }
    // zapalovací hořáček
    tyc(g, [0.24, -0.3, 0, 0.24, 0.3, 0, 0.18, 0.42, 0], 0.012, MED, { seg: 4 });
  });
  // sifon, ventil a přívod
  v(g, 0, 0.12, 0, () => {
    vl(g, 0, 0.3, 0, 'y', 0.15, 0.36, '#5b5a54', { seg: 11, vik: 2 });
    tyc(g, [0, 0.3, 0.1, 0, 0.3, 0.44], 0.06, T, { seg: 8, cap: true });
    v(g, 0, 0.3, 0.46, () => kolecko(g, 0.13, '#c23a24', 10, 3));
    budik(g, 0.2, 0.52, 0.16, 0.06, on ? 0.5 : 2.6, on ? 0.7 : 0);
    tyc(g, [0.2, 0.3, 0.12, 0.2, 0.48, 0.14], 0.014, MED, { seg: 4 });
  });
  zebrik(g, 0, -0.3, 0.2, 3.4, 0.18, '#8b887e');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    ln(
      g,
      [Math.cos(a) * 0.13, 3.46, Math.sin(a) * 0.13],
      [Math.cos(a) * 0.46, 0.14, Math.sin(a) * 0.46],
      0.014,
      [Math.sin(a), 0, -Math.cos(a)],
      '#8b887e'
    );
  }
};

// ═════════════ východní Sibiř: hliník ═════════════
/** Elektrolýza: dlouhá vana se žhavou lázní, do které visí uhlíkové anody, tlusté měděné přípojnice a stoh čerstvých housek. */
const elektrolyza: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    OC = worn('#54585a', 0.3, { s, dirt: 0.25 });
  suse(g, () => {
    deska(g, 2.94, 2.94, 0.1, beton(s, '#625e56'), 8);
    ln(g, [-1.4, 0.104, 1.38], [1.4, 0.104, 1.38], 0.06, [0, 1, 0], '#d0a238');
  });
  // vana
  v(g, 0.3, 0.1, -0.1, () => {
    BB(g, 0, 0, 0, 2.2, 0.16, 1.2, '#3a3835', 0.02);
    BB(g, 0, 0.16, 0, 2.1, 0.56, 1.1, OC, 0.03);
    for (let i = 0; i < 7; i++) for (const q of [-1, 1]) BB(g, -0.96 + i * 0.32, 0.12, q * 0.57, 0.06, 0.6, 0.06, '#6d6a62', 0.008);
    // krusta a lázeň
    patch(
      g,
      16,
      8,
      (u, w) => {
        const x = (u - 0.5) * 1.94,
          z = (0.5 - w) * 0.94,
          d = nz2(x * 3 + s, z * 3);
        return [x, 0.72 + 0.05 * d, z];
      },
      p => {
        const d = nz2(p[0] * 3 + s, p[2] * 3);
        return on && d < 0.42 ? dk('#ff8a2c', 0.36) : mx('#8a857b', '#c4bfb2', nz(p[0] * 9, p[2] * 9));
      },
      { flat: true, e: (u, w) => (on && nz2((u - 0.5) * 1.94 * 3 + s, (0.5 - w) * 0.94 * 3) < 0.42 ? 0.9 : 0) }
    );
    for (const q of [-1, 1]) BB(g, 0, 0.68, q * 0.52, 2.12, 0.08, 0.1, '#77736a', 0.015);
    for (const q of [-1, 1]) BB(g, q * 1.02, 0.68, 0, 0.1, 0.08, 1.1, '#77736a', 0.015);
    // anody na táhlech
    for (let i = 0; i < 5; i++)
      for (const q of [-1, 1]) {
        const x = -0.8 + i * 0.4,
          h = 0.76 + (i % 2) * 0.05;
        BB(g, x, h, q * 0.23, 0.3, 0.2, 0.34, on ? (p: V3) => mx('#2a2626', '#7a3418', sst(0.12, 0, p[1])) : '#2a2828', 0.02);
        tyc(g, [x, h + 0.2, q * 0.23, x, 1.4, q * 0.23], 0.026, '#a5a196', { seg: 5 });
        bx(g, x, 1.3, q * 0.12, 0.1, 0.08, 0.28, '#77736a');
      }
    // nosník a měděné přípojnice
    for (const q of [-1, 1]) BB(g, q * 1.02, 0.7, 0, 0.12, 0.72, 0.18, '#5b5a54', 0.015);
    BB(g, 0, 1.36, 0, 2.3, 0.14, 0.12, worn('#c29a3a', 0.25, { s: s + 3 }), 0.015);
    for (const z of [-0.12, 0.12]) BB(g, 0, 1.24, z, 2.2, 0.12, 0.05, worn(MED, 0.1, { s: s + 6, rust: '#3f7a5e' }), 0.008);
    // pásy mědi dolů do země
    for (const x of [-1.16, 1.16])
      for (let i = 0; i < 4; i++)
        hadice(
          g,
          [x * 0.95, 1.3, -0.16 + i * 0.1, x * 1.05, 1.2, -0.16 + i * 0.1, x * 1.07, 0.6, -0.16 + i * 0.1, x * 1.07, 0.02, -0.16 + i * 0.1],
          8,
          0.03,
          '#b8693a',
          { seg: 4 }
        );
  });
  // odsávání nad vanou
  v(g, 0.3, 1.62, -0.62, () => {
    BB(g, 0, 0, 0, 2.0, 0.1, 0.3, worn('#7b8076', 0.25, { s: s + 8 }), 0.02);
    for (const x of [-0.7, 0, 0.7]) hadice(g, [x, 0.08, 0, x, 0.34, 0, x + 0.12, 0.44, -0.14], 6, 0.07, '#8f948a', { seg: 7 });
    tyc(g, [-0.86, 0.46, -0.16, 1.0, 0.46, -0.16, 1.0, 0.8, -0.16], 0.09, '#8f948a', { seg: 9, cap: true });
  });
  for (const x of [-0.62, 1.24]) tyc(g, [x, 0.1, -0.86, x, 2.06, -0.86], 0.03, '#5b5a54', { seg: 4 });
  // sloupek s ramenem jeřábku, na kterém visí pánev (kývá se zvlášť)
  tyc(g, [-1.28, 0.1, 0.5, -1.28, 2.34, 0.5], 0.05, worn('#c29a3a', 0.3, { s }), { seg: 6 });
  tyc(g, [-1.28, 2.3, 0.5, -0.82, 2.3, 0.5], 0.036, '#c29a3a', { seg: 5, cap: true });
  tyc(g, [-1.28, 1.9, 0.5, -0.98, 2.28, 0.5], 0.022, '#a5822f', { seg: 4 });
  // housky hliníku na paletě, ty horní ještě teplé
  v(g, -0.86, 0.1, 1.08, () => {
    fosny(g, 0.78, 0.56, 0.08, '#8a6c48', 5, 2);
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 3; i++) {
        const t = k === 3 && on;
        g.push()
          .t(k % 2 ? 0 : (i - 1) * 0.24, 0.08 + k * 0.1, k % 2 ? (i - 1) * 0.17 : 0)
          .ry(k % 2 ? PI / 2 : 0)
          .rz(r.f(-0.02, 0.02));
        ext(
          g.t(0, 0, 0.25).ry(0),
          [
            [-0.08, 0],
            [0.08, 0],
            [0.055, 0.085],
            [-0.055, 0.085]
          ],
          0.5,
          t ? dk('#e8a06a', 0.8) : '#c9ccc9',
          t ? dk('#e0b08a', 0.9) : '#aeb2b0',
          { back: true, e: KOV }
        );
        g.pop();
        if (k === 3 && i === 1) break;
      }
  });
  // rozvaděč s usměrňovačem: velké budíky a modré jiskření
  v(g, 0.66, 0.1, 1.06, () => {
    BB(g, 0, 0, 0, 1.2, 1.0, 0.34, worn('#4f6f86', 0.22, { s: s + 2 }), 0.02);
    for (let i = 0; i < 3; i++) budik(g, -0.38 + i * 0.38, 0.76, 0.176, 0.12, on ? 0.9 - i * 0.2 : 2.7, on ? 0.9 : 0);
    for (let i = 0; i < 6; i++) kontrolka(g, -0.45 + i * 0.18, 0.5, 0.176, on, i % 3 === 2 ? RUDE : ZELENE, 0.045);
    for (let i = 0; i < 10; i++) ln(g, [-0.5 + i * 0.11, 0.12, 0.176], [-0.5 + i * 0.11, 0.36, 0.176], 0.05, [0, 0, 1], '#1d2a33');
    for (const x of [-0.4, 0, 0.4]) {
      vl(g, x, 1.08, 0, 'y', 0.07, 0.16, '#8a4a30', { seg: 9 });
      vl(g, x, 1.2, 0, 'y', 0.045, 0.1, '#c9c3ac', { seg: 9 });
      hadice(g, [x, 1.24, 0, x, 1.42, -0.2, x * 0.7 - 0.36, 1.44, -0.9], 7, 0.02, '#23211f', { seg: 4 });
    }
    v(g, 0, 0.02, 0.18, () => txt(g, '4000 А', 0.08, '#d9b04a'));
  });
};
const elektrolyzaDil = (g: GB) => {
  for (const q of [-1, 1]) tyc(g, [0, 0.12, 0, q * 0.17, -0.42, 0], 0.012, '#8b887e', { seg: 3 });
  g.push().t(0, -0.92, 0);
  rot(
    g,
    [
      [0.15, 0],
      [0.2, 0.08],
      [0.23, 0.44],
      [0.25, 0.46],
      [0.19, 0.46]
    ],
    worn('#5a4238', 0.4, { s: 3 }),
    { seg: 10 }
  );
  g.push()
    .t(0, 0.4, 0)
    .rx(-PI / 2);
  disc(g, 0.2, '#c9ccc9', { seg: 10, e: LESK });
  g.pop();
  g.pop();
};

// ═════════════ Jakutsko: hlubina ═════════════
/** Hlubinný vrt: nakloněný stožár s točivým soutyčím, stojan korunek, bedny s jádry a jímka na výplach. */
const hlubina: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    Z = worn('#c2852c', 0.26, { s, dirt: 0.25, low: 0.4 });
  suse(g, () => fosny(g, 1.94, 1.94, 0.14, '#6f5a40', 9));
  // rám a hydraulika
  BB(g, 0.12, 0.14, -0.1, 0.9, 0.2, 0.9, worn('#4a4640', 0.3, { s: s + 2 }), 0.02);
  for (const [x, z] of [
    [-0.36, -0.58],
    [0.6, -0.58],
    [-0.36, 0.38],
    [0.6, 0.38]
  ]) {
    tyc(g, [x, 0.14, z, x, 0.5, z], 0.045, '#a5a196', { seg: 7 });
    vl(g, x, 0.17, z, 'y', 0.12, 0.05, '#4a4640', { seg: 9 });
    vl(g, x, 0.52, z, 'y', 0.075, 0.26, '#c2852c', { seg: 9 });
  }
  // stožár: dva nosníky s příčkami, nahoře kladka
  v(g, 0.12, 0.34, -0.34, () => {
    for (const q of [-1, 1]) {
      BB(g, q * 0.2, 0, 0, 0.09, 4.6, 0.12, Z, 0.012);
      BB(g, q * 0.2, 0, -0.34, 0.06, 3.4, 0.06, Z, 0.01);
      for (let k = 0; k < 6; k++)
        tyc(g, [q * 0.2, 0.2 + k * 0.56, 0, q * 0.2, 0.48 + k * 0.56, -0.34, q * 0.2, 0.76 + k * 0.56, 0], 0.017, '#a56f24', { seg: 3 });
    }
    for (let y = 0.3; y < 4.6; y += 0.43) BB(g, 0, y, -0.02, 0.4, 0.045, 0.05, '#a56f24', 0.006);
    BB(g, 0, 4.6, 0.06, 0.62, 0.1, 0.4, '#4a4640', 0.015);
    v(g, 0, 4.78, 0.18, () => (g.ry(PI / 2), vl(g, 0, 0, 0, 'z', 0.15, 0.06, '#8b887e', { seg: 13, vik: 2 })));
    bx(g, 0.24, 4.7, 0.06, 0.07, 0.09, 0.07, on ? RUDE : '#4a201a', { e: on ? 1.8 : 0 });
  });
  // vrtací hlava na saních a lano
  v(g, 0.12, 2.5, -0.1, () => {
    BB(g, 0, 0, 0, 0.44, 0.46, 0.36, worn('#4c5a63', 0.25, { s: s + 5 }), 0.03);
    vl(g, 0, 0.23, 0.2, 'z', 0.12, 0.12, '#a5a196', { seg: 10 });
    vl(g, 0, -0.08, 0, 'y', 0.09, 0.16, '#8b887e', { seg: 9 });
    for (const q of [-1, 1])
      hadice(g, [q * 0.2, 0.36, 0, q * 0.42, 0.6, 0.02, q * 0.5, 0.1, 0.06, q * 0.42, -0.9, 0.1, q * 0.36, -1.7, 0.2], 12, 0.026, '#201e1d', {
        seg: 5
      });
    tyc(g, [0, 0.46, 0, 0, 2.46, -0.06], 0.012, '#c4c0b3', { seg: 3 });
  });
  // pevná část soutyčí s ústím a výplachem
  v(g, 0.12, 0.34, -0.1, () => {
    vl(g, 0, 0.09, 0, 'y', 0.17, 0.18, '#5b5a54', { seg: 12, vik: 2 });
    vl(g, 0, 0.2, 0, 'y', 0.12, 0.06, MOSAZ, { seg: 12 });
  });
  v(g, 0.62, 0.14, 0.66, () => {
    BB(g, 0, 0, 0, 0.6, 0.24, 0.5, '#5b5a54', 0.02);
    q4(g, [-0.26, 0.245, 0.21], [0.26, 0.245, 0.21], [0.26, 0.245, -0.21], [-0.26, 0.245, -0.21], '#6a6258', undefined, undefined, undefined, LESK);
    hadice(g, [-0.1, 0.24, -0.1, -0.16, 0.44, -0.3, -0.36, 0.38, -0.66], 7, 0.035, '#201e1d', { seg: 5 });
  });
  // motor vzadu vlevo s výfukem
  v(g, -0.62, 0.14, -0.46, () => {
    BB(g, 0, 0.06, 0, 0.5, 0.5, 0.76, worn('#5d6b3c', 0.25, { s: s + 7 }), 0.03);
    for (let i = 0; i < 6; i++) bx(g, 0.0, 0.2, 0.386, 0.4 - i * 0.0, 0.02, 0.01, '#23261a', { rz: 0 });
    for (let i = 0; i < 5; i++) ln(g, [-0.18, 0.16 + i * 0.07, 0.386], [0.18, 0.16 + i * 0.07, 0.386], 0.03, [0, 0, 1], '#23261a');
    tyc(g, [-0.1, 0.56, -0.16, -0.1, 1.3, -0.16, -0.1, 1.42, -0.1], 0.04, '#3b3733', { seg: 7 });
    budik(g, 0.16, 0.5, 0.39, 0.05, on ? 0.8 : 2.6, on ? 0.8 : 0);
  });
  // stojan s diamantovými korunkami: mosazné hlavy a blyskavé zuby
  v(g, -0.66, 0.14, 0.34, () => {
    BB(g, 0, 0, 0, 0.5, 0.06, 0.26, '#6f5a40', 0.01);
    BB(g, 0, 0.3, -0.09, 0.5, 0.04, 0.08, '#6f5a40', 0.01);
    for (const x of [-0.24, 0.24]) BB(g, x, 0, -0.09, 0.04, 0.34, 0.08, '#6f5a40', 0.008);
    for (let i = 0; i < 3; i++) korunka(g, -0.16 + i * 0.16, 0.06, 0.02);
  });
  // bedny s jádry: řady válečků horniny
  v(g, -0.52, 0.14, 0.78, () => {
    BB(g, 0, 0, 0, 0.78, 0.09, 0.3, '#7d6242', 0.01);
    for (let k = 0; k < 4; k++)
      for (let x = -0.36; x < 0.34;) {
        const L = r.f(0.06, 0.2);
        vl(g, x + L / 2, 0.1, -0.11 + k * 0.073, 'x', 0.03, L - 0.008, r.pick(['#8a8478', '#6d7a70', '#a5907a', '#5f6a78', '#97654a']), {
          seg: 6,
          vik: 2
        });
        x += L;
      }
  });
  // lampa na stožáru
  tyc(g, [0.36, 1.8, -0.3, 0.6, 1.98, 0.1], 0.016, '#77736a', { seg: 4 });
  lampa(g, 0.62, 1.86, 0.12, 0.13, '#4c5a37', on);
};
/** Diamantová korunka nastojato. */
export const korunka = (g: GB, x: number, y: number, z: number) =>
  v(g, x, y, z, () => {
    vl(g, 0, 0.1, 0, 'y', 0.045, 0.2, '#8b887e', { seg: 9 });
    vl(g, 0, 0.24, 0, 'y', 0.065, 0.08, MOSAZ, { seg: 9 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      g.push()
        .t(Math.cos(a) * 0.05, 0.28, Math.sin(a) * 0.05)
        .ry(-a);
      g.box(0.03, 0.035, 0.022, i % 2 ? '#e4f2f5' : '#a9c8d0', { ao: 0, e: LESK });
      g.pop();
    }
  });
const hlubinaDil = (g: GB) => {
  // točivé soutyčí od ústí k hlavě: závity ukážou, že se točí
  tyc(g, [0, 0, 0, 0, 1.76, 0], 0.045, '#97938a', { seg: 7 });
  for (let i = 0; i < 26; i++) {
    const a = i * 0.7,
      b = a + 0.7,
      y = 0.05 + i * 0.065;
    ln(
      g,
      [Math.cos(a) * 0.075, y, Math.sin(a) * 0.075],
      [Math.cos(b) * 0.075, y + 0.065, Math.sin(b) * 0.075],
      0.06,
      [Math.cos(a), 0, Math.sin(a)],
      i % 2 ? '#c4c0b3' : '#7d7a70'
    );
  }
  for (const y of [0.3, 1.3]) vl(g, 0, y, 0, 'y', 0.07, 0.12, '#c2852c', { seg: 6 });
};

// ═════════════ Dálný východ: kontejnery ═════════════
/** Lodní kontejner L × W × H, spodek v počátku, dveře na +X. Barva a nápis podle toho, odkud připlul. */
const NATERY: [Cl, string][] = [
  ['#b0452c', 'ВОСТОК'],
  ['#2f6d8f', 'НАХОДКА'],
  ['#c08a2c', 'МОРЕ'],
  ['#4f7a4a', 'ПОРТ 7']
];
export const kontejner = (g: GB, L: number, W: number, H: number, k: number, s = 0, otevreny = false) => {
  const [c, t] = NATERY[k % NATERY.length],
    N = worn(c, 0.3, { s: s + k * 5, low: 0.25, dirt: 0.2 }),
    n = Math.round(L / 0.1);
  for (const q of [0, 2]) strana(g, q, W / 2 - 0.02, g => plech(g, L - 0.06, H - 0.06, n, N, 2, false));
  strana(g, 3, L / 2 - 0.02, g => plech(g, W - 0.06, H - 0.06, Math.round(W / 0.1), N, 2, false));
  patch(g, n, 1, (u, w) => [(u - 0.5) * (L - 0.04), H - 0.02 + (Math.round(u * n) % 2 ? 0.012 : -0.008), (0.5 - w) * (W - 0.04)], N, { flat: true });
  // rohové sloupky a rámy
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      BB(g, (x * (L - 0.06)) / 2, 0, (z * (W - 0.06)) / 2, 0.075, H, 0.075, dk(c, 0.82), 0.008);
      for (const y of [0, H - 0.07]) bx(g, (x * (L - 0.05)) / 2, y, (z * (W - 0.05)) / 2, 0.1, 0.075, 0.1, '#6d6a62');
    }
  for (const z of [-1, 1]) for (const y of [0, H - 0.06]) BB(g, 0, y, (z * (W - 0.05)) / 2, L - 0.1, 0.06, 0.06, dk(c, 0.86), 0.006);
  // dveře: dvě křídla se závorami
  v(g, L / 2 - 0.03, 0, 0, () => {
    for (const q of [-1, 1]) {
      g.push().t(0, 0, (q * (W - 0.08)) / 2);
      if (otevreny) g.ry(q * 1.9);
      BB(g, 0.012, 0.04, (-q * (W - 0.08)) / 4, 0.03, H - 0.08, (W - 0.1) / 2, N, 0.006);
      for (const d of [0.3, 0.72])
        tyc(g, [0.04, 0.05, (-q * (W - 0.08) * d) / 2, 0.04, H - 0.05, (-q * (W - 0.08) * d) / 2], 0.012, '#a5a196', { seg: 4 });
      g.pop();
    }
    if (otevreny) {
      q4(g, [-0.02, 0.05, W / 2 - 0.06], [-0.02, 0.05, -W / 2 + 0.06], [-0.02, H - 0.05, -W / 2 + 0.06], [-0.02, H - 0.05, W / 2 - 0.06], '#100e0d');
      // co je uvnitř: krabice až po strop
      for (let i = 0; i < 9; i++)
        bx(
          g,
          -0.02,
          0.05 + Math.floor(i / 3) * H * 0.29,
          (i % 3) * W * 0.28 - W * 0.28,
          0.1,
          H * 0.27,
          W * 0.26,
          ['#b08a56', '#a57a44', '#c29a62'][(i * 7 + k) % 3]
        );
    }
  });
  for (const q of [0, 2]) strana(g, q, W / 2 + 0.004, g => v(g, 0, H * 0.42, 0, () => txt(g, t, H * 0.2, '#e6dfcc')));
};
/** Překladiště: portálový jeřáb nad kolejemi, pod ním otevřený kontejner a rampa, na kterou couvají auta. */
const prekladiste: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    Z = worn('#c79a2e', 0.24, { s, dirt: 0.2 });
  suse(g, () => {
    deska(g, 2.94, 2.94, 0.1, beton(s, '#66625a'), 8);
    for (const z of [-1.24, 1.24]) BB(g, 0, 0.1, z, 2.94, 0.035, 0.07, '#a5a196', 0.006);
    for (let i = 0; i < 9; i++)
      q4(g, [-1.3 + i * 0.3, 0.104, 1.46], [-1.14 + i * 0.3, 0.104, 1.46], [-1.0 + i * 0.3, 0.104, 1.3], [-1.16 + i * 0.3, 0.104, 1.3], '#d0a238');
  });
  // portál: čtyři nohy na kolečkách, nahoře dva nosníky
  for (const x of [-1.12, 1.12]) {
    for (const z of [-1.24, 1.24]) {
      BB(g, x, 0.18, z, 0.34, 0.14, 0.14, '#4a4640', 0.015);
      for (const q of [-0.1, 0.1]) vl(g, x + q, 0.18, z, 'z', 0.07, 0.06, '#33302c', { seg: 10, vik: 2 });
      tram4(g, [x, 0.3, z], [x * 0.92, 3.7, z * 0.8], 0.075, Z);
    }
    tram4(g, [x * 0.97, 1.7, -1.12], [x * 0.97, 1.7, 1.12], 0.04, Z);
    tram4(g, [x * 0.98, 1.4, -1.14], [x * 0.95, 2.6, 0], 0.028, Z);
    tram4(g, [x * 0.98, 1.4, 1.14], [x * 0.95, 2.6, 0], 0.028, Z);
    BB(g, x * 0.92, 3.66, 0, 0.12, 0.16, 2.2, Z, 0.012);
  }
  for (const z of [-0.12, 0.36]) {
    BB(g, 0, 3.8, z, 2.5, 0.18, 0.09, Z, 0.012);
    for (let i = 0; i < 9; i++) ln(g, [-1.16 + i * 0.27, 3.82, z + 0.05], [-1.02 + i * 0.27, 3.96, z + 0.05], 0.022, [0, 0, 1], '#7d5f1c');
  }
  // kočka s navijákem (hák s rámem se kývá zvlášť)
  v(g, 0.1, 3.98, 0.12, () => {
    BB(g, 0, 0, 0, 0.6, 0.12, 0.66, '#4a4640', 0.015);
    vl(g, 0, 0.24, 0, 'z', 0.13, 0.4, '#8b887e', { seg: 11, vik: 2 });
    BB(g, 0.2, 0.12, 0, 0.18, 0.2, 0.26, '#5d6b3c', 0.015);
  });
  // kabina jeřábníka
  v(g, -1.0, 2.7, 0.62, () => {
    BB(g, 0, 0, 0, 0.56, 0.66, 0.6, worn('#c26a2c', 0.2, { s: s + 3 }), 0.02);
    for (const q of [0, 1, 3]) strana(g, q, q % 2 ? 0.283 : 0.303, g => okno(g, 0, 0.24, 0, 0.42, 0.34, on, 2, 1, '#6d3a1a'));
    suse(g, () => BB(g, 0, 0.66, 0, 0.64, 0.05, 0.68, '#4a4640', 0.01));
  });
  zebrik(g, -1.1, 1.0, 0.2, 2.7, 0.2);
  // otevřený kontejner a krabice z něj
  v(g, -0.12, 0.13, -0.34, () => kontejner(g, 2.0, 0.92, 0.94, 0, s, true));
  v(g, -0.3, 1.08, -0.42, () => kontejner(g, 1.6, 0.76, 0.76, 1, s + 3), 0.05);
  for (let i = 0; i < 7; i++) {
    const k = i < 4 ? 0 : i < 6 ? 1 : 2;
    v(g, 1.12 + (k ? 0.02 : 0) - (i % 2) * 0.3, 0.1 + k * 0.25, 0.36 + (i < 4 ? Math.floor(i / 2) * 0.32 : 0.12), () => {
      g.ry(r.f(-0.15, 0.15));
      BB(g, 0, 0, 0, 0.27, 0.24, 0.28, r.pick(['#b08a56', '#a57a44', '#c29a62']), 0.008);
      ln(g, [0, 0.242, -0.14], [0, 0.242, 0.14], 0.04, [0, 1, 0], '#d8c08a');
      ln(g, [0, 0.02, 0.143], [0, 0.23, 0.143], 0.04, [0, 0, 1], '#d8c08a');
    });
  }
  // rampa s výložníkem k pásu a gumami
  v(g, -0.5, 0.1, 0.86, () => {
    BB(g, 0, 0, 0, 1.24, 0.24, 0.56, beton(s + 4, '#7a756a'), 0.02);
    suse(g, () => q4(g, [-0.6, 0.245, 0.27], [0.6, 0.245, 0.27], [0.6, 0.245, -0.27], [-0.6, 0.245, -0.27], '#55524b'));
    for (const x of [-0.42, 0, 0.42]) v(g, x, 0.12, 0.29, () => tyre(g, 0.12, 0.08, null, { seg: 10 }));
    for (let i = 0; i < 5; i++) vl(g, -0.5 + i * 0.13, 0.29, 0, 'z', 0.035, 0.42, '#a5a196', { seg: 7, vik: 2 });
  });
  for (const [x, z] of [
    [0.9, 0.62],
    [-0.9, 0.34]
  ]) {
    tyc(g, [x, 3.7, z, x, 3.46, z], 0.014, '#77736a', { seg: 3 });
    lampa(g, x, 3.34, z, 0.15, '#4c5a37', on);
  }
};
/** Čtyřhranný nosník mezi dvěma body. */
const tram4 = (g: GB, a: V3, b: V3, q: number, c: CF) => pipe(g, [a, b], q, c, { seg: 4, cap: true });
const prekladisteDil = (g: GB) => {
  for (const [x, z] of [
    [-0.28, -0.14],
    [0.28, -0.14],
    [-0.28, 0.14],
    [0.28, 0.14]
  ])
    tyc(g, [x * 0.5, 0.1, z * 0.5, x, -1.1, z], 0.012, '#c4c0b3', { seg: 3 });
  g.push().t(0, -1.24, 0);
  BB(g, 0, 0, 0, 0.86, 0.12, 0.5, '#c79a2e', 0.015);
  for (const x of [-0.4, 0.4]) for (const z of [-0.22, 0.22]) BB(g, x, -0.12, z, 0.06, 0.16, 0.06, '#8b887e', 0.008);
  for (let i = 0; i < 4; i++) ln(g, [-0.3 + i * 0.2, 0.02, 0.254], [-0.22 + i * 0.2, 0.11, 0.254], 0.04, [0, 0, 1], '#1d1b19');
  g.pop();
};

// ═════════════ Pobaltí: stožár ═════════════
/** Stožár: vysoká červenobílá příhrada s kotvami, dole domek s krystalovým přijímačem, nahoře anténa, co hledá. */
const stozar: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40);
  suse(g, () => deska(g, 1.94, 1.94, 0.1, beton(s), 6));
  v(g, -0.3, 0, -0.3, () => {
    BB(g, 0, 0.1, 0, 0.94, 0.22, 0.94, beton(s + 2, '#7a756a'), 0.03);
    g.t(0.3, 0, 0.3);
  });
  // stožár stojí ve středu, aby mu seděla točivá hlavice
  prihrada(g, 0.3, 10.2, 0.36, 0.09, 14, 0.026, y => (Math.floor(y / 1.42) % 2 ? '#cfc8b8' : '#b03a28'));
  tyc(g, [0, 0.3, 0, 0, 10.3, 0], 0.02, '#8b887e', { seg: 5 });
  zebrik(g, 0, 0, 0.6, 10, 0.16, '#77736a');
  // izolátory a kotvy do rohů
  for (const [k, y] of [
    [0, 9.2],
    [1, 6.2]
  ])
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + PI / 4,
        X = Math.cos(a) * 1.28,
        Z = Math.sin(a) * 1.28;
      ln(g, [Math.cos(a) * 0.12, y, Math.sin(a) * 0.12], [X, 0.16 + k * 0.05, Z], 0.013, [Math.sin(a), 0, -Math.cos(a)], '#a5a196');
      if (!k) BB(g, X * 0.98, 0.1, Z * 0.98, 0.14, 0.12, 0.14, '#5b5a54', 0.015);
    }
  // červená světla v patrech
  for (const y of [5.4, 9.9])
    for (const q of [-1, 1]) vl(g, q * lp(0.36, 0.09, y / 10.2) * 1.15, y, 0, 'y', 0.05, 0.1, on ? RUDE : '#4a201a', { seg: 7, e: on ? 2.4 : 0 });
  // dipóly na výložnících
  for (const [y, a] of [
    [7.4, 0.3],
    [8.3, 1.8],
    [4.2, 2.6]
  ])
    v(
      g,
      0,
      y,
      0,
      () => {
        tyc(g, [0, 0, 0.1, 0, 0, 0.62], 0.014, '#a5a196', { seg: 4 });
        for (let i = 0; i < 4; i++) tyc(g, [-0.3 + i * 0.03, 0, 0.18 + i * 0.13, 0.3 - i * 0.03, 0, 0.18 + i * 0.13], 0.011, '#c4c0b3', { seg: 3 });
      },
      a
    );
  // domek s přijímačem: okno, dveře, anténní průchodky, krystal pod sklem
  v(g, 0.44, 0.1, 0.56, () => {
    BB(g, 0, 0, 0, 0.94, 1.02, 0.7, p => mx(fosna('#5f7a86', 1, s)(p), '#3a3128', 0.2 * nz(p[0] * 3, p[1] * 3)), 0.02);
    suse(g, () => {
      g.push().t(0, 1.02, 0).rx(0.12);
      BB(g, 0, 0, 0, 1.06, 0.06, 0.86, worn('#4a4640', 0.3, { s }), 0.012);
      g.pop();
    });
    okno(g, -0.2, 0.44, 0.354, 0.36, 0.36, on, 2, 2, '#d5cfc0');
    BB(g, 0.24, 0.02, 0.352, 0.28, 0.78, 0.03, '#3f5560', 0.008);
    vl(g, 0.33, 0.4, 0.38, 'z', 0.02, 0.03, MOSAZ, { seg: 6 });
    // krystal: skleněný zvon s modrým světlem
    v(g, 0.3, 1.12, -0.05, () => {
      vl(g, 0, 0.02, 0, 'y', 0.13, 0.05, '#3a2a1e', { seg: 11 });
      g.lathe(
        [
          [0.034, 0.05],
          [0.05, 0.14],
          [0, 0.26]
        ],
        on ? '#8fd0f0' : '#5f8898',
        { seg: 5, ao: 0, e: on ? 1.6 : LESK },
        false
      );
      for (let i = 0; i < 5; i++)
        tyc(
          g,
          [Math.cos(i * 1.257) * 0.11, 0.04, Math.sin(i * 1.257) * 0.11, Math.cos(i * 1.257) * 0.11, 0.24, Math.sin(i * 1.257) * 0.11],
          0.007,
          MOSAZ,
          { seg: 3 }
        );
      vl(g, 0, 0.26, 0, 'y', 0.12, 0.03, MOSAZ, { seg: 11 });
    });
    for (let i = 0; i < 3; i++)
      hadice(g, [-0.36 + i * 0.1, 1.06, -0.1, -0.4 + i * 0.05, 1.3, -0.3, -0.44, 1.5 + i * 0.2, -0.5], 6, 0.012, '#201e1d', { seg: 3 });
  });
};
const stozarDil = (g: GB) => {
  // otočná anténa: výložník s prvky, od nejdelšího k nejkratšímu
  tyc(g, [0, -0.1, 0, 0, 0.2, 0], 0.03, '#77736a', { seg: 5 });
  tyc(g, [-0.62, 0.2, 0, 0.7, 0.2, 0], 0.018, '#c4c0b3', { seg: 4, cap: true });
  for (let i = 0; i < 7; i++) {
    const x = -0.56 + i * 0.2,
      L = 0.44 - i * 0.045;
    tyc(g, [x, 0.2, -L, x, 0.2, L], 0.011, '#d8d4c8', { seg: 3 });
  }
  vl(g, 0, 0.28, 0, 'y', 0.045, 0.1, RUDE, { seg: 7, e: 2.6 });
};

// ═════════════ jih: kombajn ═════════════
/** Kombajn: červený, s kabinou, násypkou plnou zrna a výsypnou rourou. Žací válec vpředu se točí zvlášť. */
const kombajn: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    C1 = worn('#b03a24', 0.24, { s, dirt: 0.24, low: 0.5 }),
    C2 = worn('#d9d2bf', 0.2, { s: s + 4, dirt: 0.3 });
  suse(g, () => patch(g, 9, 9, (u, w) => [(u - 0.5) * 2.94, 0.02 + 0.05 * nz2(u * 6 + s, w * 6), (0.5 - w) * 2.94], p => mx('#5a4a34', '#8a7444', nz2(p[0] * 5 + s, p[2] * 5)), { flat: true })); // prettier-ignore
  // kola: vpředu velká, vzadu malá
  for (const q of [-1, 1]) {
    v(g, q * 0.72, 0.5, 0.36, () => (g.ry(PI / 2), tyre(g, 0.48, 0.3, '#c9b04a', { seg: 18 })));
    v(g, q * 0.6, 0.3, -0.98, () => (g.ry(PI / 2), tyre(g, 0.28, 0.2, '#c9b04a', { seg: 14 })));
  }
  // trup: mlátička, vytřasadla, záď se skluzem na slámu
  ext(
    g
      .push()
      .t(0.52, 0, 0)
      .ry(PI / 2),
    [
      [-0.62, 0.62],
      [0.5, 0.5],
      [1.3, 0.66],
      [1.3, 1.36],
      [1.02, 1.56],
      [-0.62, 1.56]
    ],
    1.04,
    C1,
    C1,
    { back: true }
  );
  g.pop();
  for (const q of [-1, 1]) {
    // boční plechy s pruhy, řemenice a řetězy
    v(g, q * 0.53, 0, 0, () => {
      g.ry((q * PI) / 2);
      for (let i = 0; i < 5; i++)
        ln(g, [-0.3 * q + i * 0.2 * q - 0.1 * q, 0.78, 0.01], [-0.3 * q + i * 0.2 * q - 0.1 * q, 1.3, 0.01], 0.022, [0, 0, 1], '#8a2a18');
      v(g, -0.5 * q, 0.98, 0.04, () => zubate(g, 0.2, 14, 0.04, '#33302c', { dira: 0.3 }));
      v(g, 0.3 * q, 0.86, 0.04, () => zubate(g, 0.13, 10, 0.04, '#c9b04a', { dira: 0.3 }));
      ln(g, [-0.5 * q, 1.18, 0.06], [0.3 * q, 0.99, 0.06], 0.03, [0, 0, 1], '#201e1d');
      ln(g, [-0.5 * q, 0.78, 0.06], [0.3 * q, 0.73, 0.06], 0.03, [0, 0, 1], '#201e1d');
      v(g, 0.62 * q, 1.12, 0.012, () => txt(g, 'НИВА', 0.13, '#e6dfcc'));
    });
  }
  // násypka se zrnem
  v(g, 0.06, 1.56, -0.42, () => {
    for (const q of [0, 1, 2, 3])
      strana(g, q, q % 2 ? 0.44 : 0.36, g =>
        q4(
          g,
          [-(q % 2 ? 0.36 : 0.44), 0, 0],
          [q % 2 ? 0.36 : 0.44, 0, 0],
          [q % 2 ? 0.42 : 0.5, 0.34, 0.08],
          [-(q % 2 ? 0.42 : 0.5), 0.34, 0.08],
          '#8f2d1a',
          undefined,
          '#b03a24',
          '#b03a24'
        )
      );
    v(g, 0, 0.16, 0, () => kopa(g, 0.44, 0.26, s, p => mx('#c8973a', '#e6bf62', nz(p[0] * 26, p[2] * 26)), { seg: 13, n: 4, rough: 0.05 }));
  });
  // výsypná roura přes bok
  hadice(g, [0.42, 1.5, -0.62, 0.66, 1.84, -0.62, 0.98, 2.02, -0.54, 1.3, 1.96, -0.44, 1.4, 1.74, -0.42], 11, 0.085, '#c9b04a', { seg: 9 });
  // kabina
  v(g, -0.22, 1.5, 0.52, () => {
    BB(g, 0, 0, 0, 0.62, 0.16, 0.66, C1, 0.02);
    for (const [q, w] of [
      [0, 0.52],
      [1, 0.56],
      [2, 0.52],
      [3, 0.56]
    ])
      strana(g, q, q % 2 ? 0.29 : 0.31, g => okno(g, 0, 0.18, 0, w, 0.56, on, 1, 1, '#d9d2bf'));
    for (const x of [-0.29, 0.29]) for (const z of [-0.31, 0.31]) BB(g, x, 0.14, z, 0.05, 0.62, 0.05, C2, 0.008);
    suse(g, () => BB(g, 0, 0.76, 0.02, 0.74, 0.07, 0.8, C2, 0.03));
    // majáček a světla
    vl(g, 0.2, 0.88, -0.1, 'y', 0.05, 0.1, on ? dk('#ff9a2c', 0.4) : '#6a3a18', { seg: 7, e: on ? 2.4 : 0 });
    for (const x of [-0.24, 0.24])
      v(
        g,
        x,
        0.86,
        0.38,
        () => (
          disc(g, 0.07, on ? TEPLO : '#8a877a', { seg: 8, e: on ? 2.2 : 0 }),
          g.t(0, 0, -0.06),
          vl(g, 0, 0, 0.02, 'z', 0.08, 0.08, '#33302c', { seg: 8, vik: 0 })
        )
      );
  });
  zebrik(g, -0.6, 0.72, 0.44, 1.5, 0.2, '#c9b04a');
  // motor s výfukem
  v(g, 0.34, 1.56, 0.36, () => {
    BB(g, 0, 0, 0, 0.36, 0.3, 0.5, '#4a4640', 0.02);
    for (let i = 0; i < 4; i++) ln(g, [-0.12 + i * 0.08, 0.05, 0.255], [-0.12 + i * 0.08, 0.25, 0.255], 0.03, [0, 0, 1], '#1d1b19');
    tyc(g, [0.1, 0.3, -0.12, 0.1, 0.72, -0.12, 0.14, 0.84, -0.12], 0.036, '#3b3733', { seg: 7 });
  });
  // žací stůl: skluz, prsty lišty, dělič
  v(g, 0, 0, 1.12, () => {
    pn(g, [-1.28, 0.16, 0.22], [1.28, 0.16, 0.22], [1.28, 0.34, -0.36], [-1.28, 0.34, -0.36], 6, 2, C1);
    pn(g, [-1.28, 0.34, -0.36], [1.28, 0.34, -0.36], [1.28, 0.86, -0.4], [-1.28, 0.86, -0.4], 6, 2, C1);
    pn(g, [1.28, 0.34, -0.38], [-1.28, 0.34, -0.38], [-1.28, 0.86, -0.42], [1.28, 0.86, -0.42], 6, 2, '#7a2616');
    for (const q of [-1, 1]) {
      ext(
        g
          .push()
          .t(q * 1.28 + 0.02, 0, 0)
          .ry(PI / 2),
        [
          [-0.34, 0.1],
          [0.4, 0.2],
          [0.42, 0.86],
          [0.1, 0.7]
        ],
        0.04,
        C1,
        C1,
        { back: true }
      );
      g.pop();
      tyc(g, [q * 1.2, 0.72, -0.4, q * 1.22, 0.72, 0], 0.026, '#c9b04a', { seg: 4 });
    }
    BB(g, 0, 0.1, 0.24, 2.56, 0.05, 0.05, '#c9ccc9', 0.008);
    for (let i = 0; i < 26; i++)
      t3(g, [-1.25 + i * 0.1, 0.14, 0.26], [-1.19 + i * 0.1, 0.14, 0.26], [-1.22 + i * 0.1, 0.125, 0.36], i % 2 ? '#dfe2df' : '#a9aeab');
    BB(g, 0, 0.36, -0.52, 0.6, 0.4, 0.4, '#8f2d1a', 0.02);
  });
  // snopy a pár klasů
  for (const [x, z, a] of [
    [-1.12, -0.9, 0.3],
    [-1.02, -0.5, 1.2]
  ])
    v(
      g,
      x,
      0.06,
      z,
      () => {
        for (let i = 0; i < 16; i++) {
          const b = r() * TAU,
            q = r.f(0.02, 0.15);
          ln(
            g,
            [Math.cos(b) * q * 0.7, 0, Math.sin(b) * q * 0.7],
            [Math.cos(b) * q * 1.6, r.f(0.5, 0.66), Math.sin(b) * q * 1.6],
            0.034,
            [Math.cos(b + 0.4), 0.2, Math.sin(b + 0.4)],
            r.pick(['#d9b04a', '#c8973a', '#e6c46a'])
          );
        }
        vl(g, 0, 0.28, 0, 'y', 0.14, 0.05, '#8a6c30', { seg: 9 });
      },
      a
    );
};
const kombajnDil = (g: GB) => {
  // přihaněč: šest latí s prsty na třech růžicích
  vl(g, 0, 0, 0, 'x', 0.035, 2.4, '#8b887e', { seg: 6 });
  for (let k = 0; k < 6; k++) {
    g.push().rx((k / 6) * TAU);
    BB(g, 0, 0.33, 0, 2.36, 0.03, 0.07, '#d9b04a', 0.006);
    for (let i = 0; i < 12; i++) ln(g, [-1.1 + i * 0.2, 0.34, 0.02], [-1.1 + i * 0.2, 0.34, 0.14], 0.014, [0, 1, 0], '#c4c0b3');
    for (const x of [-1.1, 0, 1.1]) tyc(g, [x, 0.03, 0, x, 0.33, 0], 0.014, '#b03a24', { seg: 3 });
    g.pop();
  }
};

// ═════════════ Kavkaz: čajovna ═════════════
/** Kde se v čajovně sedí: x, z od středu a kam člověk kouká. Prvních pět je na lavicích, zbytek na stoličkách. */
export const CAJ_MISTA: [number, number, number][] = [
  [-0.55, -0.96, 0],
  [0.1, -0.96, 0.1],
  [0.74, -0.96, -0.15],
  [-0.98, -0.42, PI / 2],
  [-0.98, 0.16, PI / 2],
  [0.98, 0.72, -2.5],
  [0.16, 0.82, 2.7],
  [-0.36, 1.02, -2.7]
];
/** Podlaha čajovny nad zemí. */
export const CAJ_Y = 0.2;
/** Čajovna: dřevěná terasa s vyřezávanými sloupky, nad ní loubí s vínem a lampiony, uprostřed samovar. */
const cajovna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    D1 = '#8a5e38';
  suse(g, () => {
    BB(g, 0, 0, 0, 2.94, 0.08, 2.94, '#6d685d', 0.03);
    v(g, 0, 0.08, 0, () => fosny(g, 2.8, 2.8, 0.14, '#96693f', 12));
  });
  // sloupky s řezbou, trámy a zábradlí
  for (const x of [-1.28, 1.28])
    for (const z of [-1.28, 1.28])
      v(g, x, 0.22, z, () =>
        rot(
          g,
          [
            [0.085, 0],
            [0.085, 0.24],
            [0.05, 0.3],
            [0.075, 0.46],
            [0.055, 0.8],
            [0.055, 1.5],
            [0.08, 1.6],
            [0.05, 1.7],
            [0.1, 1.86]
          ],
          fosna(D1, 1, s),
          { seg: 9 }
        )
      );
  for (const q of [-1.28, 1.28]) {
    BB(g, 0, 2.06, q, 2.9, 0.12, 0.11, fosna('#7a5230', 0, s), 0.012);
    BB(g, q, 2.18, 0, 0.11, 0.1, 2.9, fosna('#7a5230', 2, s), 0.012);
  }
  for (let i = 0; i < 8; i++) BB(g, -1.22 + i * 0.35, 2.28, 0, 0.06, 0.07, 2.96, fosna('#8a5e38', 2, s + i), 0.008);
  for (const [q, d] of [
    [2, 1.28],
    [1, 1.28],
    [3, 1.28]
  ])
    strana(g, q, d, g => {
      BB(g, 0, 0.72, 0, 2.5, 0.06, 0.07, fosna(D1, 0, s + q), 0.008);
      for (let i = 0; i < 13; i++) BB(g, -1.14 + i * 0.19, 0.24, 0, 0.05, 0.48, 0.035, dk('#a5774a', 0.85 + 0.3 * (i % 2)), 0.006);
    });
  // réva po loubí: pětilaločné listy v trsech a hrozny
  for (let i = 0; i < 230; i++) {
    const x = r.f(-1.45, 1.45),
      z = r.f(-1.5, 1.5);
    if (nz2(x * 1.4 + s, z * 1.4) < 0.42) continue;
    const y = 2.34 + r.f(-0.04, 0.2),
      R = r.f(0.09, 0.16),
      a = r() * TAU,
      c = mx('#48722f', '#93a040', r()),
      kl = r.f(-0.4, 0.4),
      P = (k: number, q: number): V3 => [x + Math.cos(a + k) * R * q, y + Math.cos(a + k) * R * q * kl - q * 0.03, z + Math.sin(a + k) * R * q];
    for (let k = 0; k < 5; k++)
      t3(g, [x, y + 0.02, z], P(-(k + 1) * 1.257, k == 2 ? 0.6 : 0.72), P(-(k + 0.5) * 1.257, 1), dk(c, 1.1), dk(c, 0.75), c);
  }
  for (let i = 0; i < 9; i++) {
    const x = r.f(-1.2, 1.2),
      z = r.f(-1.2, 1.2),
      c = r.pick(['#5d2f5a', '#6d3a66', '#4a2348']);
    for (let k = 0; k < 7; k++)
      v(g, x + r.f(-0.04, 0.04), 2.2 - k * 0.028, z + r.f(-0.04, 0.04), () => blob(g, 0.036, 0.036, 0.036, dk(c, r.f(0.8, 1.25)), { seg: 4, n: 2 }));
  }
  for (const [x, z] of [
    [-1.28, 1.28],
    [1.28, -1.28]
  ])
    hadice(
      g,
      [x, 0.2, z, x + 0.08, 0.8, z + 0.07, x - 0.07, 1.4, z + 0.06, x * 0.96, 2.2, z * 0.96, x * 0.5, 2.36, z * 0.7],
      14,
      [0.035, 0.03, 0.028, 0.026, 0.024, 0.022, 0.02, 0.02, 0.018, 0.018, 0.016, 0.016, 0.014, 0.012, 0.01],
      '#5d4428',
      { seg: 5 }
    );
  // koberec, kulatý stůl a samovar
  suse(g, () => {
    pn(g, [-0.92, 0.232, 0.86], [0.98, 0.232, 0.86], [0.98, 0.232, -0.6], [-0.92, 0.232, -0.6], 14, 10, p => {
      const x = Math.abs(p[0] - 0.03) / 0.95,
        z = Math.abs(p[2] - 0.13) / 0.73,
        k = Math.max(x, z);
      return dk(
        k > 0.9 ? '#d9b04a' : k > 0.8 ? '#5a1f1c' : k > 0.7 ? '#c9b28a' : (Math.floor(p[0] * 7) + Math.floor(p[2] * 7)) % 2 ? '#8f2d24' : '#a53a2c',
        0.8
      );
    });
    for (const x of [-0.92, 0.98])
      for (let i = 0; i < 14; i++)
        ln(g, [x, 0.232, -0.56 + i * 0.106], [x + Math.sign(x) * 0.07, 0.232, -0.56 + i * 0.106], 0.02, [0, 1, 0], '#d8c9a0');
  });
  v(g, 0.52, 0.23, 0.14, () => {
    vl(g, 0, 0.31, 0, 'y', 0.06, 0.62, '#6d4a2a', { seg: 8 });
    vl(g, 0, 0.03, 0, 'y', 0.2, 0.05, '#6d4a2a', { seg: 10 });
    suse(g, () => vl(g, 0, 0.64, 0, 'y', 0.4, 0.05, '#a5774a', { seg: 16, cap: '#b98a58' }));
    samovar(g, 0, 0.665, 0, on);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.5;
      v(g, Math.cos(a) * 0.3, 0.666, Math.sin(a) * 0.3, () => sklenice(g, on));
    }
  });
  v(g, -0.62, 0.23, 0.44, () => {
    vl(g, 0, 0.29, 0, 'y', 0.05, 0.58, '#6d4a2a', { seg: 8 });
    suse(g, () => vl(g, 0, 0.6, 0, 'y', 0.3, 0.045, '#a5774a', { seg: 14, cap: '#b98a58' }));
    for (let i = 0; i < 3; i++) v(g, Math.cos(i * 2.1) * 0.2, 0.623, Math.sin(i * 2.1) * 0.2, () => sklenice(g, on));
    rot(g.push().t(0, 0.62, 0), [[0.02, 0], [0.13, 0.03], [0.14, 0.05]], '#e6dfcc', { seg: 10 }); // prettier-ignore
    for (let i = 0; i < 6; i++)
      (g.push().t(Math.cos(i) * 0.06, 0.04, Math.sin(i) * 0.06), blob(g, 0.03, 0.026, 0.03, '#c97a3a', { seg: 5, n: 3 }), g.pop());
    g.pop();
  });
  // lavice s polštáři vzadu a po straně, stoličky
  const lavice = (x: number, z: number, L: number, a: number) =>
    v(
      g,
      x,
      0.22,
      z,
      () => {
        BB(g, 0, 0.35, 0, L, 0.06, 0.36, fosna('#96693f', 0, s), 0.012);
        for (const q of [-1, 1]) BB(g, (q * L) / 2 - q * 0.1, 0, 0, 0.07, 0.35, 0.3, '#6d4a2a', 0.01);
        const n = Math.round(L / 0.42);
        for (let i = 0; i < n; i++)
          v(g, lp(-L / 2, L / 2, (i + 0.5) / n), 0.4, 0, () =>
            blob(g, L / n / 2.15, 0.07, 0.17, ['#8f2d24', '#3f6a5c', '#c08a2c'][(i + Math.round(a)) % 3], { seg: 9, n: 4, half: true, pow: 0.55 })
          );
      },
      a
    );
  lavice(0.02, -0.98, 2.1, 0);
  lavice(-1.0, -0.12, 1.1, PI / 2);
  for (const [x, z] of CAJ_MISTA.slice(5))
    v(g, x, 0.23, z, () => {
      vl(g, 0, 0.42, 0, 'y', 0.13, 0.05, '#a5774a', { seg: 10 });
      for (let i = 0; i < 3; i++)
        tyc(g, [Math.cos(i * 2.1) * 0.08, 0.4, Math.sin(i * 2.1) * 0.08, Math.cos(i * 2.1) * 0.13, 0, Math.sin(i * 2.1) * 0.13], 0.014, '#6d4a2a', {
          seg: 4
        });
    });
  // keře čaje v kádích
  for (const [x, z] of [
    [1.0, -0.62],
    [-1.06, 0.98]
  ])
    v(g, x, 0.23, z, () => {
      rot(g, [[0.14, 0], [0.18, 0.24], [0.15, 0.24], [0.14, 0.2]], fosna('#7a5230', 1, s), { seg: 10 }); // prettier-ignore
      v(g, 0, 0.36, 0, () =>
        blob(g, 0.23, 0.24, 0.23, p => mx('#2f5a2a', '#5f8f3c', nz2(p[0] * 14, p[1] * 14, p[2] * 14)), { seg: 10, n: 6, amp: 0.16, s: x })
      );
    });
  // šňůra lampionů
  for (const z of [1.28, -1.28]) {
    const P: V3[] = [];
    for (let i = 0; i <= 12; i++) P.push([-1.28 + (i / 12) * 2.56, 2.04 - 0.16 * Math.sin((i / 12) * PI), z]);
    pipe(g, P, 0.008, '#201e1d', { seg: 3 });
    for (let i = 1; i < 12; i += 2) {
      const c = ['#ffb14a', '#ff7a4a', '#ffd07a'][((i - 1) / 2) % 3];
      v(g, P[i][0], P[i][1] - 0.1, z, () => rot(g, [[0.02, -0.07], [0.06, -0.03], [0.065, 0.02], [0.02, 0.07]], on ? dk(c, 0.42) : dk(c, 0.5), { seg: 7, e: on ? 1.8 : 0 })); // prettier-ignore
    }
  }
  lampa(g, 0.1, 1.86, 0.1, 0.16, '#8f2d24', on);
  tyc(g, [0.1, 1.96, 0.1, 0.1, 2.3, 0.1], 0.01, '#33302c', { seg: 3 });
};
/** Samovar: mosazné tělo s kohoutkem, nahoře konvička. */
const samovar = (g: GB, x: number, y: number, z: number, on?: boolean) =>
  v(g, x, y, z, () => {
    rot(
      g,
      [
        [0.09, 0],
        [0.07, 0.04],
        [0.05, 0.08],
        [0.14, 0.18],
        [0.155, 0.3],
        [0.12, 0.4],
        [0.13, 0.42],
        [0.05, 0.46],
        [0.05, 0.54],
        [0.08, 0.55]
      ],
      p => mx('#c9a24a', '#8a6420', nz(p[0] * 9, p[1] * 9, p[2] * 9) * 0.6),
      { seg: 14, e: LESK }
    );
    for (const q of [-1, 1]) hadice(g, [q * 0.13, 0.34, 0, q * 0.21, 0.36, 0, q * 0.2, 0.26, 0, q * 0.145, 0.26, 0], 6, 0.013, '#3a2a1e', { seg: 5 });
    tyc(g, [0, 0.14, 0.12, 0, 0.13, 0.22, 0, 0.09, 0.23], 0.016, MOSAZ, { seg: 6 });
    v(g, 0, 0.55, 0, () => {
      blob(g, 0.085, 0.09, 0.085, '#e6dfcc', { seg: 10, n: 4, half: true });
      vl(g, 0, 0.1, 0, 'y', 0.02, 0.03, '#8f2d24', { seg: 6 });
      hadice(g, [0.07, 0.04, 0, 0.13, 0.05, 0, 0.15, 0.1, 0], 5, 0.014, '#e6dfcc', { seg: 5 });
    });
    if (on) vl(g, 0, 0.02, 0.0, 'y', 0.1, 0.02, ZAR, { seg: 10, e: 1.6 });
  });
/** Sklenice čaje v kovovém držáku. */
const sklenice = (g: GB, on?: boolean) => {
  rot(g, [[0.028, 0], [0.034, 0.09]], '#a5552a', { seg: 7, e: on ? 0.35 : SKLO }); // prettier-ignore
  rot(g, [[0.033, 0], [0.037, 0.045]], '#c9c3ac', { seg: 7, e: LESK }); // prettier-ignore
};

// ═════════════ Kazachstán: rampa ═════════════
/** Rampa: betonový kruh, odpalovací lafeta s kolejnicí, budka s průzorem, hadice paliva a radar. Sonda stojí zvlášť. */
const rampa: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40);
  suse(g, () => {
    deska(g, 2.94, 2.94, 0.1, p => mx(dk('#6d685d', 0.8 + 0.4 * nz(p[0] * 2.4 + s, p[2] * 2.4)), '#1a1714', 0.85 * sst(0.95, 0.15, Math.hypot(p[0] - 0.2, p[2] - 0.1) + 0.3 * nz(p[0] * 5, p[2] * 5))), 14); // prettier-ignore
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU,
        b = a + TAU / 24;
      if (i % 2)
        ln(
          g,
          [0.2 + Math.cos(a) * 1.1, 0.106, 0.1 + Math.sin(a) * 1.1],
          [0.2 + Math.cos(b) * 1.1, 0.106, 0.1 + Math.sin(b) * 1.1],
          0.07,
          [0, 1, 0],
          '#d0a238'
        );
    }
  });
  // lafeta: kloub, dvě vzpěry a kolejnice, po které sonda vyjede
  v(g, 0.2, 0.1, 0.1, () => {
    vl(g, 0, 0.1, 0, 'y', 0.42, 0.2, '#4a4640', { seg: 16, vik: 2 });
    for (let i = 0; i < 10; i++) vl(g, Math.cos(i * 0.628) * 0.34, 0.21, Math.sin(i * 0.628) * 0.34, 'y', 0.03, 0.05, '#a5a196', { seg: 6 });
    BB(g, 0, 0.2, -0.24, 0.5, 0.36, 0.2, worn('#5d6b3c', 0.28, { s }), 0.02);
    g.push().t(0, 0.42, -0.2).rx(-0.12);
    prihradaPlocha(g, 0.17, 4.3, 12, worn('#5d6b3c', 0.22, { s: s + 3 }));
    BB(g, 0, 0, 0.14, 0.05, 4.3, 0.05, '#c4c0b3', 0.006);
    g.pop();
    for (const q of [-1, 1]) {
      tyc(g, [q * 0.36, 0.16, -0.9, q * 0.12, 2.3, -0.6], 0.036, '#8b887e', { seg: 6 });
      vl(g, q * 0.3, 0.72, -0.82, 'y', 0.055, 0.4, '#5d6b3c', { seg: 8 });
    }
  });
  // plamenový deflektor
  pn(g, [-0.2, 0.12, 0.72], [0.6, 0.12, 0.72], [0.5, 0.36, 0.34], [-0.1, 0.36, 0.34], 4, 3, p => mx('#4a4238', '#171412', nz2(p[0] * 6, p[2] * 6)));
  // budka velitele: pytle, průzor, periskop
  v(g, -1.0, 0.1, 0.92, () => {
    BB(g, 0, 0, 0, 0.84, 0.74, 0.9, worn('#7a756a', 0.18, { s: s + 6, dirt: 0.3 }), 0.03);
    suse(g, () => BB(g, 0, 0.74, 0, 0.96, 0.1, 1.02, '#5b5a54', 0.03));
    strana(g, 1, 0.424, g => {
      q4(
        g,
        [-0.32, 0.42, 0],
        [0.32, 0.42, 0],
        [0.32, 0.58, 0],
        [-0.32, 0.58, 0],
        on ? TEPLO : '#1d2422',
        undefined,
        undefined,
        undefined,
        on ? 1.7 : SKLO
      );
      bx(g, 0, 0.38, 0.01, 0.74, 0.04, 0.06, '#4a4640');
      bx(g, 0, 0.58, 0.01, 0.74, 0.04, 0.06, '#4a4640');
    });
    tyc(g, [0.1, 0.84, -0.2, 0.1, 1.2, -0.2, 0.2, 1.26, -0.2], 0.03, '#4c5a37', { seg: 6 });
    vl(g, 0.24, 1.26, -0.2, 'x', 0.045, 0.08, '#4c5a37', { seg: 7, vik: 2 });
    for (let i = 0; i < 4; i++) kontrolka(g, -0.24 + i * 0.12, 0.3, 0.46, on, i === 3 ? RUDE : ZELENE, 0.045);
  });
  // sudy paliva s hadicí
  v(g, 1.14, 0.1, -0.98, () => {
    for (const [x, z, c] of [
      [0, 0, '#a5442c'],
      [-0.34, 0.06, '#3f6a86'],
      [-0.1, 0.34, '#a5442c']
    ] as [number, number, string][]) {
      vl(g, x, 0.26, z, 'y', 0.16, 0.52, c, { seg: 12, vik: 1, cap: dk(c, 0.8) });
      for (const y of [0.16, 0.36]) obruc(g, x, y, z, 0.16, dk(c, 0.85), 0.02, 12);
    }
    hadice(g, [-0.1, 0.54, 0.34, -0.2, 0.74, 0.5, -0.5, 0.2, 0.7, -0.76, 0.06, 0.9, -0.86, 0.3, 1.0], 12, 0.028, '#201e1d', { seg: 5 });
  });
  // sloup radaru (mísa se točí zvlášť)
  prihrada(g.push().t(-1.02, 0, -0.86), 0.1, 2.36, 0.24, 0.1, 4, 0.02, () => '#8b887e');
  g.pop();
  bx(g, -1.02, 2.34, -0.86, 0.26, 0.08, 0.26, '#4a4640');
  // semafor odpočtu
  v(g, 1.16, 0.1, 1.16, () => {
    tyc(g, [0, 0, 0, 0, 0.9, 0], 0.024, '#77736a', { seg: 5 });
    BB(g, 0, 0.86, 0, 0.16, 0.46, 0.14, '#23211f', 0.015);
    for (const [i, c, e] of [
      [2, RUDE, 0],
      [1, TEPLO, 0],
      [0, ZELENE, 1]
    ] as [number, C3, number][])
      v(g, 0, 0.95 + i * 0.14, 0.075, () => disc(g, 0.05, on && e ? c : dk(c, 0.5), { seg: 8, e: on && e ? 2.4 : 0 }));
  });
};
/** Plochá příhrada podél Y, šířka 2w. */
const prihradaPlocha = (g: GB, w: number, h: number, n: number, c: CF) => {
  for (const q of [-1, 1]) tyc(g, [q * w, 0, 0, q * w, h, 0], 0.026, c, { seg: 4, cap: true });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * h,
      b = ((i + 1) / n) * h;
    tyc(g, i % 2 ? [-w, a, 0, w, b, 0] : [w, a, 0, -w, b, 0], 0.015, '#4a5630', { seg: 3 });
    tyc(g, [-w, b, 0, w, b, 0], 0.013, '#4a5630', { seg: 3 });
  }
};
const rampaDil = (g: GB) => {
  tyc(g, [0, -0.08, 0, 0, 0.16, 0], 0.036, '#77736a', { seg: 6 });
  g.push().t(0, 0.34, 0.06).rx(-0.5);
  patch(
    g,
    14,
    4,
    (u, w) => {
      const a = -u * TAU,
        R = 0.36 * w;
      return [Math.cos(a) * R, Math.sin(a) * R, 0.16 * w * w];
    },
    p => mx('#c9c6ba', '#9a968a', nz(p[0] * 9, p[1] * 9)),
    { wrap: true, both: true }
  );
  for (let i = 0; i < 3; i++) tyc(g, [Math.cos(i * 2.1) * 0.3, Math.sin(i * 2.1) * 0.3, 0.12, 0, 0, 0.36], 0.009, '#77736a', { seg: 3 });
  vl(g, 0, 0, 0.36, 'z', 0.035, 0.06, '#b03a24', { seg: 7, vik: 2 });
  g.pop();
};
/** Kde na rampě sonda stojí a jak je opřená o kolejnici. */
export const RAMPA_OSA = { p: [0.2, 0.7, 0.16] as V3, rx: -0.12 };
/** Sonda na rampě: bílé tělo, červený nos, čtyři křidélka. Počátek = pata, osa Y. */
export const kresliSondu = (g: GB) => {
  rot(
    g,
    [
      [0.07, 0],
      [0.1, 0.06],
      [0.115, 0.16],
      [0.115, 1.0],
      [0.125, 1.02],
      [0.125, 1.08],
      [0.115, 1.1],
      [0.115, 2.3],
      [0.1, 2.56],
      [0.05, 2.9],
      [0, 3.08]
    ],
    p => dk(p[1] > 2.3 ? '#b8341f' : p[1] > 1.0 && p[1] < 1.1 ? '#33302c' : p[1] < 0.16 ? '#3b3733' : '#dcd8cc', 0.9 + 0.12 * nz(p[1] * 9, p[0] * 9)),
    { seg: 13 }
  );
  for (let i = 0; i < 4; i++) {
    g.push().ry((i * PI) / 2 + PI / 4);
    ext(
      g.t(0, 0, -0.008),
      [
        [0.1, 0.1],
        [0.34, -0.02],
        [0.34, 0.2],
        [0.1, 0.62]
      ],
      0.016,
      i % 2 ? '#b8341f' : '#dcd8cc',
      '#8b887e',
      { back: true }
    );
    g.pop();
  }
  v(g, 0, 1.36, 0.118, () => (g.rz(PI / 2), txt(g, 'ЗОНД', 0.12, '#b8341f')));
  for (let i = 0; i < 6; i++) bx(g, Math.cos(i * 1.047) * 0.11, 2.0, Math.sin(i * 1.047) * 0.11, 0.03, 0.05, 0.03, '#5b5a54');
};

// ═════════════ haldy krajů ═════════════
/** Vorkutské uhlí: velké lesklé balvany s modrým odleskem, převržený důlní vozík. */
const haldaVorkut: Draw = (g, r) => {
  const s = r.f(0, 40),
    Y = kopa(g, 1.42, 0.8, s, p => mx('#121215', '#26272e', nz2(p[0] * 5 + s, p[1] * 5, p[2] * 5)), { seg: 20, n: 6, rough: 0.24, pow: 1.7 });
  for (let i = 0; i < 64; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r()) * 1.36,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      k = r.f(0.14, 0.4) * (q > 1.05 ? 0.6 : 1),
      t = r();
    g.push()
      .t(x, Math.max(0, Y(x, z) - k * 0.3), z)
      .ry(r() * TAU)
      .rz(r.f(-0.5, 0.5));
    chunk(g, k * 1.15, k * 0.8, k, t < 0.3 ? '#3a3f4c' : t < 0.6 ? '#1b1c21' : '#25262c', r, 0.36);
    g.pop();
  }
  // odlesky na lomu
  for (let i = 0; i < 18; i++) {
    const a = r() * TAU,
      q = r.f(0.1, 1.15),
      x = Math.cos(a) * q,
      z = Math.sin(a) * q;
    g.push()
      .t(x, Y(x, z) + 0.1, z)
      .ry(r() * TAU)
      .rx(r.f(-0.7, 0.2));
    q4(g, [-0.07, 0, 0.05], [0.07, 0, 0.05], [0.05, 0, -0.06], [-0.05, 0, -0.06], '#7a8aa5', undefined, undefined, undefined, LESK);
    g.pop();
  }
  g.push().t(0.86, 0.2, 0.92).ry(0.7).rz(-1.15);
  for (const q of [0, 1, 2, 3])
    strana(g, q, q % 2 ? 0.3 : 0.2, g =>
      patch(g, 3, 2, (u, w) => [(u - 0.5) * (q % 2 ? 0.4 : 0.6) * (0.75 + 0.25 * w), w * 0.36, (w - 1) * 0.06], worn('#5a4a40', 0.6, { s: s + q }), {
        both: true
      })
    );
  for (const x of [-0.18, 0.18]) for (const z of [-0.2, 0.2]) vl(g, x, -0.04, z, 'z', 0.08, 0.05, '#3b3733', { seg: 9, vik: 2 });
  g.pop();
};
/** Bauxit: červená hlína s kulatými peckami. */
const haldaBauxit: Draw = (g, r) => {
  const s = r.f(0, 40),
    Y = kopa(g, 1.44, 0.7, s, p => mx('#8a3f24', '#b86a3a', nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)), { seg: 20, n: 6, rough: 0.16, pow: 1.6 });
  for (let i = 0; i < 40; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r()) * 1.36,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      k = r.f(0.14, 0.36) * (q > 1.05 ? 0.6 : 1);
    g.push()
      .t(x, Math.max(0, Y(x, z) - k * 0.35), z)
      .ry(r() * TAU);
    chunk(
      g,
      k * 1.1,
      k * 0.8,
      k,
      (p: V3) =>
        mx(
          mx('#9a4a2a', '#c97a44', nz2(p[0] * 9 + i, p[1] * 9, p[2] * 9)),
          '#e0c4a0',
          0.8 * sst(0.62, 0.72, nz(p[0] * 22, p[1] * 22, p[2] * 22 + i))
        ),
      r,
      0.34
    );
    g.pop();
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU,
      q = r.f(0.2, 1.4),
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      k = r.f(0.03, 0.065);
    v(g, x, Y(x, z) + k * 0.5, z, () => blob(g, k, k, k, r.pick(['#d9a06a', '#c2703f', '#e6c9a4', '#8f4426']), { seg: 5, n: 3 }));
  }
  // lopata a kbelík
  g.push()
    .t(-0.62, Y(-0.62, 0.72) - 0.04, 0.72)
    .rz(0.34)
    .rx(0.2);
  tyc(g, [0, 0, 0, 0, 0.98, 0], 0.02, '#a5835c', { seg: 5, cap: true });
  BB(g, 0, -0.04, 0, 0.2, 0.26, 0.03, '#6d6a62', 0.006);
  g.pop();
  v(g, 0.82, 0.02, 0.98, () => (rot(g, [[0.1, 0], [0.14, 0.24], [0.12, 0.24], [0.11, 0.2]], '#77736a', { seg: 9 }), kopa(g.t(0, 0.16, 0), 0.12, 0.07, s, '#b86a3a', { seg: 7, n: 3 }))); // prettier-ignore
};
/** Diamantová zem: šedomodrý jíl, síta, rýžovací žlab a tu a tam jiskra. */
const haldaDiamant: Draw = (g, r) => {
  const s = r.f(0, 40),
    Y = kopa(g, 1.42, 0.5, s, p => mx('#4a5358', '#7a878a', nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)), { seg: 20, n: 6, rough: 0.18, pow: 1.5 });
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r()) * 1.34,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      k = r.f(0.12, 0.3) * (q > 1.05 ? 0.6 : 1);
    g.push()
      .t(x, Math.max(0, Y(x, z) - k * 0.35), z)
      .ry(r() * TAU);
    chunk(g, k * 1.1, k * 0.8, k, r.pick(['#5b666a', '#6f7d80', '#48525a', '#8a7f6a']), r, 0.34);
    g.pop();
  }
  // jiskry
  for (let i = 0; i < 22; i++) {
    const a = r() * TAU,
      q = r.f(0.1, 1.2),
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      k = r.f(0.03, 0.055);
    g.push()
      .t(x, Y(x, z) + 0.03, z)
      .ry(r() * TAU)
      .rz(r.f(-0.5, 0.5));
    g.lathe(
      [
        [0, 0],
        [k, k * 0.9],
        [k * 0.6, k * 1.3],
        [0, k * 1.3]
      ],
      '#e4f6fb',
      { seg: 6, ao: 0, e: i % 3 ? LESK : 0.55 },
      false
    );
    g.pop();
  }
  // dřevěný žlab s plachtou a kulaté síto
  g.push().t(-0.5, 0.16, 0.86).ry(0.35).rz(-0.16);
  for (const q of [-1, 1]) BB(g, 0, 0, q * 0.17, 1.2, 0.2, 0.03, '#8a6c48', 0.008);
  q4(g, [-0.6, 0.03, 0.16], [0.6, 0.03, 0.16], [0.6, 0.03, -0.16], [-0.6, 0.03, -0.16], '#6d7a78', undefined, undefined, undefined, LESK);
  for (let i = 0; i < 6; i++) BB(g, -0.5 + i * 0.2, 0.03, 0, 0.03, 0.04, 0.32, '#6d5230', 0.006);
  g.pop();
  for (const [x, z, h] of [
    [-1.02, 0.7, 0.24],
    [0.02, 1.02, 0.1]
  ])
    BB(g, x, 0, z, 0.06, h, 0.3, '#6d5230', 0.008);
  v(g, 0.72, 0.1, 0.92, () => {
    g.rz(0.2);
    rot(g, [[0.26, 0], [0.28, 0.09], [0.26, 0.09], [0.25, 0.02]], '#a5774a', { seg: 13 }); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const x = -0.21 + i * 0.07,
        L = Math.sqrt(Math.max(0, 0.25 * 0.25 - x * x));
      ln(g, [x, 0.03, -L], [x, 0.03, L], 0.008, [0, 1, 0], '#c4c0b3');
      ln(g, [-L, 0.032, x], [L, 0.032, x], 0.008, [0, 1, 0], '#c4c0b3');
    }
    for (let i = 0; i < 6; i++)
      (g.push().t(r.f(-0.14, 0.14), 0.03, r.f(-0.14, 0.14)), chunk(g, 0.05, 0.04, 0.05, i ? '#7a878a' : '#e4f6fb', r, 0.4), g.pop());
  });
};

// ═════════════ doplňky na stroje, které už stojí ═════════════
/** Uralské pláty: v rozích půdorysu w × d šikmé desky s nýty, uprostřed stran zůstává místo pro pásy. */
export const kresliPlat = (g: GB, w: number, d: number) => {
  const N = worn('#5b6064', 0.2, { s: w * 3 + d, dirt: 0.2 }),
    h = Math.min(1.05, 0.62 + 0.2 * Math.min(w, d));
  for (let q = 0; q < 4; q++) {
    const L = q % 2 ? d : w,
      D = (q % 2 ? w : d) / 2,
      b = Math.min(0.62, L * 0.34);
    strana(g, q, D - 0.015, g => {
      for (const k of [-1, 1]) {
        g.push()
          .t(k * (L / 2 - b / 2 - 0.01), 0.02, 0)
          .rx(-0.1);
        BB(g, 0, 0, 0, b, h, 0.045, N, 0.012);
        for (const x of [-b / 2 + 0.06, b / 2 - 0.06])
          for (let y = 0.09; y < h; y += (h - 0.18) / 3) vl(g, x, y, 0.028, 'z', 0.018, 0.02, '#a5a196', { seg: 6 });
        ln(g, [-b / 2 + 0.03, h - 0.02, 0.026], [b / 2 - 0.03, h - 0.02, 0.026], 0.03, [0, 0, 1], '#c4c8ca');
        g.pop();
      }
    });
  }
};
/** Tulská hlaveň na kulomet: dlouhá, s chladicím pláštěm a úsťovou brzdou. Míří k +Z jako kulomet. */
export const kresliHlaven = (g: GB) => {
  vl(g, 0, 0.075, 0.86, 'z', 0.052, 0.62, '#3b3d40', { seg: 10, vik: 2 });
  for (let i = 0; i < 7; i++) vl(g, 0, 0.075, 0.6 + i * 0.085, 'z', 0.066, 0.024, '#6d7074', { seg: 10, vik: 2 });
  vl(g, 0, 0.075, 1.3, 'z', 0.026, 0.4, '#4a4c50', { seg: 8, vik: 2 });
  BB(g, 0, 0.03, 1.5, 0.1, 0.09, 0.12, '#2b2c2e', 0.012);
  for (const q of [-1, 1]) bx(g, q * 0.052, 0.055, 1.5, 0.01, 0.04, 0.07, '#0d0c0b');
  bx(g, 0, 0.14, 1.12, 0.02, 0.05, 0.03, '#c9a24a');
};
/** Tulská hlaveň ve střílně věže: ručnice s dlouhou hlavní na zábradlí. Počátek = střed věže na zemi. */
export const kresliHlavenVeze = (g: GB) => {
  g.push().t(0.1, 3.42, 0.62);
  vl(g, 0, 0.06, 0.52, 'z', 0.034, 1.1, '#3b3d40', { seg: 8, vik: 2 });
  for (let i = 0; i < 6; i++) vl(g, 0, 0.06, 0.34 + i * 0.09, 'z', 0.046, 0.024, '#6d7074', { seg: 8, vik: 2 });
  BB(g, 0, 0, -0.16, 0.09, 0.12, 0.42, '#6d4a2a', 0.015);
  tyc(g, [0, 0.12, 0.1, 0, 0.16, 0.1], 0.012, '#8b887e', { seg: 4 });
  vl(g, 0, 0.18, 0.04, 'z', 0.03, 0.26, '#23262a', { seg: 8, vik: 2 });
  tyc(g, [-0.1, -0.24, 0.3, 0, 0.04, 0.24, 0.1, -0.24, 0.3], 0.014, '#5b5a54', { seg: 4 });
  g.pop();
};
/** Kontejnery navrch skladu 2 × 2: n = 1 nebo 2 vrstvy, každá v jiné barvě. */
export const kresliKontejnery = (g: GB, n: number, k: number) => {
  for (let i = 0; i < n; i++) {
    g.push()
      .t(0, 1.66 + i * 0.86, 0)
      .ry(i % 2 ? PI / 2 : 0);
    v(g, 0, 0, 0.46, () => kontejner(g, 1.92, 0.88, 0.84, k + i, k));
    v(g, 0, 0, -0.46, () => kontejner(g, 1.92, 0.88, 0.84, k + i + 2, k + 5));
    g.pop();
  }
};
/** Vozík na podvozku z Povolží: delší korba na čtyřech gumách. Míří k +Z, náklad se kreslí na desku ve výšce 0,3. */
export const kresliVozik3 = (g: GB) => {
  BB(g, 0, 0.17, 0, 0.6, 0.07, 1.06, '#33302c', 0.012);
  suse(g, () => v(g, 0, 0.24, 0, () => fosny(g, 0.62, 1.04, 0.05, '#8a6c48', 5, 3)));
  for (const x of [-0.27, 0.27]) for (const z of [-0.34, 0.34]) v(g, x, 0.13, z, () => (g.ry(PI / 2), tyre(g, 0.13, 0.1, '#c29a3a', { seg: 11 })));
  for (const q of [-1, 1]) BB(g, q * 0.3, 0.28, 0, 0.03, 0.12, 1.02, '#4f6f86', 0.006);
  BB(g, 0, 0.28, 0.55, 0.62, 0.22, 0.07, '#b03a24', 0.012);
  for (const x of [-0.2, 0.2]) v(g, x, 0.4, 0.592, () => disc(g, 0.04, TEPLO, { seg: 7, e: 1.6 }));
};

// ═════════════ velín ═════════════
/** Kde na velínu visí signální žárovky: šest vedle sebe na břevnu nad střechou, v soustavě stroje. */
export const ZAROVKY: V3[] = Array.from({ length: 6 }, (_, i) => [(i - 2.5) * 0.28, 2.66, 0]);
/** Velín: cihlová podezdívka, prkenná budka s velkým oknem, za ním pult s páčkami a budíky. Nad střechou břevno se signály. */
const velin: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    prk = (p: V3) => mx(fosna('#5d6f66', 1, s)(p), '#3a332a', 0.26 * nz(p[0] * 3 + s, p[1] * 3)),
    ZE = worn('#6f7566', 0.24, { s, dirt: 0.24 });
  suse(g, () => deska(g, 1.94, 1.94, 0.1, beton(s), 6));
  // podezdívka
  v(g, 0, 0.1, 0, () => {
    for (let q = 0; q < 4; q++) strana(g, q, 0.84, g => zdivo(g, 1.68, 0.42, 6, 4));
    BB(g, 0, 0.4, 0, 1.74, 0.06, 1.74, beton(s + 3, '#8b8578'), 0.012);
  });
  // záda z prken s dveřmi, zbylé tři strany jsou samé okno: velín má vidět na celý dvůr
  BB(g, 0, 0.56, -0.79, 1.64, 1.36, 0.08, prk, 0.012);
  for (const q of [-1, 1]) {
    BB(g, q * 0.79, 0.56, 0, 0.08, 0.34, 1.58, prk, 0.012);
    BB(g, q * 0.79, 0.9, -0.62, 0.08, 1.02, 0.34, prk, 0.012);
    BB(g, q * 0.79, 1.84, 0.1, 0.09, 0.09, 1.4, '#4a3a2a', 0.01);
    BB(g, q * 0.79, 0.56, 0.79, 0.09, 1.36, 0.09, '#4a3a2a', 0.01);
    BB(g, q * 0.79, 0.88, 0.12, 0.1, 0.04, 1.3, '#d5cfc0', 0.006);
  }
  BB(g, 0, 0.56, 0.79, 1.64, 0.34, 0.08, prk, 0.012);
  BB(g, 0, 1.84, 0.79, 1.66, 0.09, 0.09, '#4a3a2a', 0.01);
  BB(g, 0, 0.88, 0.8, 1.6, 0.04, 0.1, '#d5cfc0', 0.006);
  // vnitřek: podlaha, svítící zadní stěna, pult
  q4(g, [-0.75, 0.58, 0.75], [0.75, 0.58, 0.75], [0.75, 0.58, -0.75], [-0.75, 0.58, -0.75], '#4b3a28');
  q4(
    g,
    [-0.75, 0.6, -0.74],
    [0.75, 0.6, -0.74],
    [0.75, 1.9, -0.74],
    [-0.75, 1.9, -0.74],
    on ? dk(TEPLO, 0.7) : '#3b3a33',
    undefined,
    undefined,
    undefined,
    on ? 0.85 : 0
  );
  for (const q of [-1, 1]) BB(g, q * 0.73, 0.92, -0.62, 0.03, 0.96, 0.3, on ? dk(TEPLO, 0.55) : '#35342e', 0.004);
  // rozvodná deska na zádech: budíky, kontrolky, pojistky
  BB(g, -0.08, 1.02, -0.68, 1.24, 0.78, 0.07, ZE, 0.012);
  for (let i = 0; i < 4; i++) budik(g, -0.5 + i * 0.28, 1.6, -0.636, 0.09, 0.4 + i * 0.7, on ? 0.7 : 0);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++)
      kontrolka(g, -0.58 + i * 0.19, 1.2 + j * 0.16, -0.636, !!on && (i + j) % 4 !== 3, [RUDE, ZELENE, TEPLO][(i * 2 + j) % 3], 0.05);
  // pult s páčkami, šikmý panel k oknu
  BB(g, -0.05, 0.6, 0.3, 1.3, 0.38, 0.5, ZE, 0.015);
  v(g, -0.05, 0.98, 0.3, () => {
    g.rx(0.3);
    BB(g, 0, 0, 0, 1.34, 0.05, 0.54, '#3f453c', 0.012);
    for (let i = 0; i < 7; i++) {
      const x = -0.54 + i * 0.18,
        a = i % 3 === 1 ? 0.5 : -0.45;
      BB(g, x, 0.05, 0.06, 0.05, 0.02, 0.18, '#1f1e1b', 0.004);
      tyc(g, [x, 0.05, 0.06, x, 0.2, 0.06 + a * 0.16], 0.011, '#c4c0b3', { seg: 4 });
      v(g, x, 0.215, 0.06 + a * 0.17, () => blob(g, 0.026, 0.026, 0.026, i % 2 ? '#a8321f' : '#1d1b19', { seg: 6 }));
      kontrolka(g, x, 0.056, -0.16, !!on && i % 3 !== 2, i % 2 ? ZELENE : RUDE, 0.036);
    }
  });
  // židle a hrnek čaje
  BB(g, 0.1, 0.6, -0.26, 0.3, 0.32, 0.28, '#5a4030', 0.02);
  BB(g, 0.1, 0.92, -0.39, 0.3, 0.34, 0.04, '#5a4030', 0.012);
  vl(g, 0.55, 1.06, 0.18, 'y', 0.036, 0.075, '#d5cfc0', { seg: 8 });
  // okna: tenké příčky
  for (const x of [-0.4, 0, 0.4]) ln(g, [x, 0.9, 0.8], [x, 1.86, 0.8], 0.03, [0, 0, 1], '#d5cfc0');
  ln(g, [-0.76, 1.42, 0.8], [0.76, 1.42, 0.8], 0.03, [0, 0, 1], '#d5cfc0');
  for (const q of [-1, 1]) {
    ln(g, [q * 0.8, 1.42, -0.44], [q * 0.8, 1.42, 0.76], 0.03, [q, 0, 0], '#d5cfc0');
    ln(g, [q * 0.8, 0.9, 0.16], [q * 0.8, 1.86, 0.16], 0.03, [q, 0, 0], '#d5cfc0');
  }
  // dveře vzadu, nad nimi lampa
  v(
    g,
    0.3,
    0.5,
    -0.835,
    () => {
      BB(g, 0, 0.06, 0, 0.52, 1.24, 0.03, fosna('#7a3b2a', 1, s + 2), 0.008);
      vl(g, 0.18, 0.68, 0.03, 'z', 0.02, 0.03, MOSAZ, { seg: 6 });
      okno(g, 0, 0.86, 0.018, 0.26, 0.28, on, 1, 1, '#d5cfc0');
      BB(g, 0, -0.18, 0.06, 0.6, 0.14, 0.14, beton(s + 5, '#7d776b'), 0.012);
    },
    PI
  );
  okno(g.push().t(-0.4, 1.1, -0.835).ry(PI), 0, 0, 0, 0.4, 0.42, on, 2, 1, '#d5cfc0');
  g.pop();
  // střecha z plechu, komínek od kamínek, porcelán na drátech
  g.push().t(0, 1.95, 0).rx(0.07);
  BB(g, 0, 0, 0, 1.98, 0.06, 1.96, worn('#5b625b', 0.32, { s }), 0.014);
  for (let i = 0; i < 6; i++) BB(g, -0.82 + i * 0.33, 0.06, 0, 0.03, 0.025, 1.94, '#4a4f49', 0.004);
  g.pop();
  vl(g, -0.56, 2.24, -0.6, 'y', 0.07, 0.56, '#3a3632', { seg: 8 });
  vl(g, -0.56, 2.54, -0.6, 'y', 0.11, 0.05, '#2c2926', { seg: 8 });
  for (const x of [0.35, 0.6]) {
    tyc(g, [x, 2.0, -0.7, x, 2.26, -0.7], 0.014, '#77736a', { seg: 4 });
    vl(g, x, 2.3, -0.7, 'y', 0.04, 0.09, '#d8d2c2', { seg: 7 });
  }
  // břevno se signály: žárovky stojí nahoře na něm, ať jsou vidět odkudkoliv
  suse(g, () => {
    for (const x of [-0.8, 0.8]) tyc(g, [x, 1.95, 0, x, 2.5, 0], 0.03, '#4a4640', { seg: 5 });
    for (const x of [-0.8, 0.8]) tyc(g, [x, 2.42, 0, x * 0.7, 2.02, 0], 0.016, '#4a4640', { seg: 4 });
    BB(g, 0, 2.44, 0, 1.78, 0.1, 0.15, '#2f3632', 0.012);
    for (const [x, y, z] of ZAROVKY) {
      vl(g, x, y - 0.1, z, 'y', 0.062, 0.08, MOSAZ, { seg: 8 });
      v(g, x, y, z, () => blob(g, 0.095, 0.105, 0.095, '#39403c', { seg: 9 }));
    }
  });
  hadice(g, [0.86, 2.48, 0, 0.92, 2.2, -0.2, 0.84, 1.9, -0.6], 6, 0.014, '#201e1d', { seg: 3 });
};

const TELA: Record<K, Draw> = {
  koksovna,
  teplarna,
  pochoden,
  elektrolyza,
  hlubina,
  prekladiste,
  stozar,
  kombajn,
  cajovna,
  rampa,
  velin,
  halda_vorkut: haldaVorkut,
  halda_bauxit: haldaBauxit,
  halda_diamant: haldaDiamant
};
export const KRESLI4 = Object.fromEntries(
  (Object.keys(STROJE4) as K[]).map(k => [
    k,
    (g: GB, r: Rng, o: { on?: boolean }) => {
      const od = g.emi.length;
      TELA[k](g, r, o);
      if (o.on) zapec(g, od, SVETLA[k] ?? []);
    }
  ])
) as Record<K, Draw>;
export const DILY4: Partial<Record<K, (g: GB) => void>> = {
  koksovna: koksovnaDil,
  teplarna: teplarnaDil,
  elektrolyza: elektrolyzaDil,
  hlubina: hlubinaDil,
  prekladiste: prekladisteDil,
  stozar: stozarDil,
  kombajn: kombajnDil,
  rampa: rampaDil
};

// ═════════════ teplovod ═════════════
/** Teplovod z teplárny k domu: dvě roury v plechu na sloupcích, u zdi dolů a dovnitř. L = lom cesty na zemi (svět), S = kde stojí sloupky. */
export const TEPLOVOD_Y = 2.72;
export const kresliTeplovod = (g: GB, L: [number, number][], S: [number, number, boolean][]) => {
  const Y = TEPLOVOD_Y,
    IZ = worn('#a9aca6', 0.2, { s: L[0][0], dirt: 0.22 }),
    n = L.length - 1,
    // stranou od osy: dvě roury vedle sebe, i za rohem
    bok = (i: number, o: number): [number, number] => {
      const s = (a: number, b: number): [number, number] => {
          const d = Math.hypot(L[b][0] - L[a][0], L[b][1] - L[a][1]) || 1;
          return [-(L[b][1] - L[a][1]) / d, (L[b][0] - L[a][0]) / d];
        },
        A = i ? s(i - 1, i) : s(0, 1),
        B = i < n ? s(i, i + 1) : A,
        roh = i && i < n ? 1 : 0.5;
      return [L[i][0] + (A[0] + B[0]) * o * roh, L[i][1] + (A[1] + B[1]) * o * roh];
    };
  for (const o of [-0.17, 0.17]) {
    const P = L.map((_, i) => bok(i, o)),
      T: number[] = [];
    P.forEach(([x, z]) => T.push(x, Y, z));
    // u teplárny nahoru ze země, u domu dolů ke zdi
    tyc(g, [P[0][0], 0.5, P[0][1], P[0][0], Y, P[0][1]], 0.115, IZ, { seg: 8 });
    tyc(g, T, 0.115, IZ, { seg: 8 });
    tyc(g, [P[n][0], Y, P[n][1], P[n][0], 0.9, P[n][1]], 0.115, IZ, { seg: 8 });
    // obruče na plechu po metru a půl
    for (let i = 0; i < n; i++) {
      const [a, b] = [P[i], P[i + 1]],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        os = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 'x' : 'z';
      for (let t = 0.7; t < d; t += 1.5)
        vl(g, a[0] + ((b[0] - a[0]) * t) / d, Y, a[1] + ((b[1] - a[1]) * t) / d, os, 0.128, 0.05, '#6f6b62', { seg: 8 });
    }
  }
  for (const [x, z, naX] of S) {
    // sloupek ve tvaru T přes směr rour
    bx(g, x, 0, z, 0.11, Y - 0.14, 0.11, worn('#5a5348', 0.3, { s: x + z, low: 1 }) as unknown as Cl);
    bx(g, x, Y - 0.17, z, naX ? 0.1 : 0.72, 0.07, naX ? 0.72 : 0.1, '#4a443a');
    bx(g, x, 0, z, 0.3, 0.08, 0.3, '#6d685d');
  }
  const [ex, ez] = L[n];
  bx(g, ex, 0.78, ez, 0.62, 0.62, 0.62, '#7d7a70');
  v(g, ex, 1.46, ez, () => kolecko(g, 0.17, RUDE, 9));
};

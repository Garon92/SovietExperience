// POZOR, PROZRAZUJE: výstaviště v Moskvě. Vodotrysk, televizní věž a čtrnáct malých krajů, které čekají pod plachtou.
// Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z. Hvězdy, znaky ani hesla tu nejsou.
import type { Rng } from '../core/rng';
import type { GB } from '../render/geo';
import type { PropOpt } from './props';
import { PI, dk, mx, lp, nz2, sst, patch, pipe, t3, V2, V3, C3, Cl } from './props-street';
import { Kresli, Svetlo, slovnik, kv, rot, valec, svitidlo, zatek, zar, nos, bezSnehu } from './dominanty';
import { SEZ, nastavSezonu, sezona } from './sezona';
const TAU = PI * 2,
  KAMEN = '#aca28e',
  MOS = '#b08d48',
  SPARA = dk('#3a362e', 1);
export const DEF_VYSTAVA = slovnik({
  vodotrysk: { w: 13, d: 13, h: 4.6, solid: true, cs: 'Vodotrysk' },
  tv_vez: { w: 11, d: 11, h: 66, solid: true, cs: 'Televizní věž' },
  pylon: { w: 2, d: 2, h: 8.6, solid: true, cs: 'Pylon' },
  pav_model: { w: 5, d: 5, h: 3.4, solid: true, cs: 'Model kraje' },
  pav_ram: { w: 4, d: 1, h: 3.5, solid: true, cs: 'Velký pohled' }
});
type K = keyof typeof DEF_VYSTAVA;
export const SVETLA_VYSTAVA: Partial<Record<K, Svetlo>> = {
  vodotrysk: { color: 0xffe0ae, int: 15, dist: 21, y: 2.6 },
  tv_vez: { color: 0xffc27a, int: 26, dist: 17, y: 3.4, z: 6.4 },
  pylon: { color: 0xffd08a, int: 30, dist: 14, y: 7.6 },
  pav_model: { color: 0xffe2b4, int: 22, dist: 10, y: 3.4, z: 0.6 },
  pav_ram: { color: 0xffe6c4, int: 7, dist: 7, y: 2.5, z: 1.5 }
};
/** Zmenšené věci jsou ty skutečné: kreslí je rejstřík předmětů, který sem svou kresbu předá. */
let vec: (g: GB, k: string, seed: number, o: PropOpt) => void = () => {};
export const miniatury = (f: typeof vec) => void (vec = f);

// ═════════ čtrnáct malých krajů ═════════
/** poloměr modelu a výška jeho desky */ const RM = 1.3,
  VM = 0.92,
  /** kolikrát je hotový model větší */ MK = 1.6;
const mini = (g: GB, k: string, x: number, z: number, s: number, ry = 0, o: PropOpt = { on: true }, y = 0) => {
  g.push().t(x, y, z).ry(ry).s(s);
  vec(g, k, 7, o);
  g.pop();
};
type XZ<T> = (x: number, z: number) => T;
const puda = (g: GB, c: XZ<C3>, h: XZ<number> = () => 0, n = 7) =>
  patch(
    g,
    28,
    n,
    (u, v) => {
      const a = -u * TAU,
        q = RM * (1 - v),
        x = Math.cos(a) * q,
        z = Math.sin(a) * q;
      return [x, h(x, z), z];
    },
    p => c(p[0], p[2]),
    { wrap: true, j: 0.02 }
  );
const fl = (x: number, z: number, f = 3) => nz2(x * f + 7, z * f + 3, 1.7);
/** Skvrnitá zem ze dvou barev. */
const skvrny =
  (a: Cl, b: Cl, f = 3): XZ<C3> =>
  (x, z) =>
    mx(a, b, sst(0.3, 0.7, fl(x, z, f)));
const vlny: XZ<C3> = (x, z) => mx('#2f6d8c', '#7fb8c8', sst(0.56, 0.8, nz2(x * 5 + z * 2, z * 7, 4)));
/** Kopec: střed, poloměr, výška. */
const kopec = (x: number, z: number, x0: number, z0: number, R: number, h: number) => h * Math.max(0, 1 - Math.hypot(x - x0, z - z0) / R);
const MODEL: Record<string, (g: GB, r: Rng) => void> = {
  sever(g) {
    puda(g, (x, z) => mx(mx('#c3d0da', '#e8eef2', fl(x, z)), '#4a4a50', 0.8 * sst(0.75, 0.2, Math.hypot(x - 0.3, z + 0.35))));
    mini(g, 'tezni_vez', -0.42, -0.4, 0.068);
    mini(g, 'uhli_dvur', 0.42, -0.5, 0.3);
    mini(g, 'uhli_dvur', 0.82, -0.08, 0.22, 1);
    for (const z of [0.4, 0.5]) nos(g, [-1, 0.012, z], [1, 0.012, z], 0.02, 0.02, '#3b3733');
    mini(g, 'uhelny_vozik', -0.1, 0.45, 0.15);
    mini(g, 'uhelny_vozik', 0.46, 0.45, 0.15);
    mini(g, 'sobi_sane', -0.35, 0.86, 0.17, 0.3);
    for (const [x, z] of [
      [-1.02, 0.12],
      [-0.9, 0.5],
      [0.05, -1.08],
      [0.42, -1.02]
    ])
      mini(g, 'smrk', x, z, 0.07, x);
  },
  stred(g) {
    puda(g, skvrny('#6b7d3f', '#8f8a4c'));
    mini(g, 'buchar', -0.32, -0.3, 0.17);
    mini(g, 'dum_stary', 0.52, -0.55, 0.088);
    // hlavně čekají na kozách
    for (const x of [0.02, 0.72]) kv(g, x, 0, 0.55, 0.05, 0.16, 0.42, '#6e4c2e', { b: 0.008 });
    for (let i = 0; i < 4; i++)
      valec(g, [-0.18, 0.19, 0.4 + i * 0.1], [0.98, 0.19, 0.4 + i * 0.1], 0.03, dk('#7d8790', 0.8 + i * 0.12), 8, { R2: 0.022 });
    for (const [x, z] of [
      [-1.0, -0.15],
      [-0.95, 0.35],
      [-0.62, 0.72],
      [-0.1, -1.05],
      [1.05, -0.05]
    ])
      mini(g, 'briza', x, z, 0.12, x * 3);
  },
  povolzi(g) {
    const reka = (x: number, z: number) => Math.abs(x * 0.55 + z - 0.32 - 0.12 * Math.sin(x * 3)) < 0.36;
    puda(
      g,
      (x, z) => (reka(x, z) ? vlny(x, z) : skvrny('#7f8a48', '#b09a58')(x, z)),
      (x, z) => (reka(x, z) ? -0.06 : 0),
      11
    );
    mini(g, 'barka', 0.02, 0.36, 0.085, 0.5, { on: true }, -0.05);
    mini(g, 'jerab', -0.45, -0.52, 0.062);
    mini(g, 'zigulik', 0.36, -0.66, 0.15, 0.1);
    mini(g, 'zigulik', 0.62, -0.38, 0.15, 0.1);
    mini(g, 'zigulik', -0.55, 1.0, 0.13, 0.5);
    mini(g, 'topol', 0.05, -1.08, 0.08);
    mini(g, 'topol', 0.24, -1.05, 0.07);
  },
  ural(g) {
    puda(
      g,
      (x, z) => mx(mx('#6a4a3a', '#8c6a4c', fl(x, z, 4)), '#4f5f3a', sst(-0.55, -0.95, z)),
      (x, z) => kopec(x, z, -0.75, -0.8, 0.7, 0.34) + kopec(x, z, 0.55, -0.95, 0.6, 0.26),
      9
    );
    mini(g, 'vysoka_pec', -0.12, -0.25, 0.062);
    mini(g, 'panev', 0.62, 0.12, 0.15);
    mini(g, 'ingoty', -0.35, 0.72, 0.2);
    mini(g, 'ingoty', 0.12, 0.86, 0.2);
    mini(g, 'borovice', -0.95, -0.3, 0.09, 0, {}, 0.05);
    mini(g, 'borovice', -0.98, 0.2, 0.08);
    mini(g, 'borovice', 0.95, -0.45, 0.09, 1);
  },
  zsibir(g) {
    puda(g, (x, z) => (fl(x, z, 2.2) > 0.6 ? mx('#28323a', '#5d7a88', fl(x, z, 6)) : skvrny('#4e6236', '#76803f')(x, z)));
    mini(g, 'vrtna_vez', -0.45, -0.42, 0.08);
    mini(g, 'pumpa', 0.42, -0.08, 0.13);
    mini(g, 'horak', 0.42, -0.86, 0.058);
    mini(g, 'ropovod', -0.35, 0.7, 0.18);
    mini(g, 'ropovod', 0.37, 0.7, 0.18);
    mini(g, 'sudy_ropy', 0.95, 0.35, 0.2, 1.57);
    for (const [x, z] of [
      [-1.05, 0.05],
      [-0.98, 0.42],
      [-0.1, -1.1],
      [0.98, -0.4]
    ])
      mini(g, 'smrk', x, z, 0.066, x);
  },
  vsibir(g) {
    const voda = (x: number, z: number) => z > -0.3 && Math.abs(x - 0.1 * Math.sin(z * 4)) < 0.3 + z * 0.35;
    puda(
      g,
      (x, z) => (z < -0.62 || voda(x, z) ? vlny(x, z) : skvrny('#55683a', '#8a7a4e')(x, z)),
      (x, z) => (z < -0.62 ? 0.42 : voda(x, z) ? -0.05 : 0.02),
      11
    );
    mini(g, 'hraz', 0, -0.5, 0.074);
    mini(g, 'stozar_vn', 0.92, 0.05, 0.07, 0.5);
    mini(g, 'stozar_vn', 0.9, 0.62, 0.07, 0.5);
    for (const [x, z] of [
      [-0.98, 0.0],
      [-0.86, 0.36],
      [-0.72, 0.72],
      [-1.08, 0.3]
    ])
      mini(g, 'borovice', x, z, 0.09, x);
  },
  jakut(g) {
    // jáma v terasách; na dně něco svítí
    const D = (x: number, z: number) => Math.hypot(x - 0.06, z - 0.06) / 0.82,
      T = 5;
    patch(
      g,
      28,
      22,
      (u, v) => {
        const a = -u * TAU,
          q = RM * (1 - v),
          x = Math.cos(a) * q,
          z = Math.sin(a) * q,
          k = Math.max(0, 1 - D(x, z)) * T,
          s = Math.floor(k) + sst(0.62, 1, k % 1);
        return [x, -0.13 * s, z];
      },
      p => mx(mx('#c6d2da', '#eaf0f4', fl(p[0], p[2])), mx('#5a5f66', '#8d8f8c', fl(p[0], p[1] * 3, 5)), sst(1.05, 0.92, D(p[0], p[2]))),
      { wrap: true, j: 0.03 }
    );
    const [c, e] = zar('#bfe8ff', 1.7, 0.6);
    g.push().t(0.06, -0.5, 0.06).ry(0.4);
    rot(
      g,
      [
        [0, 0],
        [0.13, 0.12],
        [0.09, 0.19],
        [0, 0.19]
      ],
      c,
      { seg: 6, flat: true, e }
    );
    g.pop();
    mini(g, 'smrk', -1.05, -0.45, 0.07);
    mini(g, 'smrk', -0.75, -0.86, 0.08, 2);
    mini(g, 'smrk', -0.4, -1.12, 0.066, 1);
    mini(g, 'sobi_sane', 0.75, 0.84, 0.16, -0.7);
    mini(g, 'ledove_bloky', -0.84, 0.76, 0.17, 0.5);
  },
  dalny(g) {
    const breh = (x: number, z: number) => x + z < -0.55 + 0.12 * Math.sin((x - z) * 4);
    puda(
      g,
      (x, z) => (breh(x, z) ? skvrny('#6f7a52', '#8d8468')(x, z) : vlny(x, z)),
      (x, z) => (breh(x, z) ? 0.07 : -0.03),
      11
    );
    mini(g, 'majak', -0.62, -0.62, 0.09, 0, { on: true }, 0.06);
    mini(g, 'kontejnery', 0.14, -0.94, 0.1, 0.1, { on: true }, 0.06);
    mini(g, 'kontejnery', -0.98, 0.18, 0.09, 1.4, { on: true }, 0.06);
    mini(g, 'ponorka', 0.32, 0.12, 0.048, 0.75, { on: true }, -0.06);
    mini(g, 'lodka', -0.2, 0.86, 0.16, 0.2, {}, -0.03);
    mini(g, 'lodka', 0.8, -0.42, 0.14, 1.2, {}, -0.03);
  },
  jih(g) {
    puda(g, (x, z) => mx(mx('#c79a3c', '#e2bd5c', Math.sin(x * 34) * 0.5 + 0.5), '#7a5f34', x > 0.15 && z > 0.02 && z < 0.6 ? 0.55 : 0));
    mini(g, 'silo', -0.25, -0.62, 0.062);
    mini(g, 'kombajn', 0.16, 0.3, 0.12);
    mini(g, 'stoh', -0.72, 0.42, 0.12);
    mini(g, 'stoh', -0.42, 0.82, 0.12, 1);
    mini(g, 'traktor', 0.78, -0.32, 0.13, -0.5);
  },
  ukraj(g) {
    puda(g, skvrny('#4a3b2c', '#6a6a38'));
    for (const [x, z] of [
      [-0.55, 0.42],
      [-0.05, 0.42],
      [0.45, 0.42],
      [-0.4, 0.72],
      [0.1, 0.72],
      [-0.15, 1.02]
    ])
      mini(g, 'slunecnice', x, z, 0.12);
    mini(g, 'mlyn_vetrny', -0.68, -0.42, 0.115);
    mini(g, 'topol', 0.98, -0.1, 0.075);
    mini(g, 'topol', 0.86, -0.42, 0.085);
    // letadlo krouží nad polem na tenkém drátu
    valec(g, [0.2, 0, -0.3], [0.2, 0.62, -0.3], 0.012, '#8d8a80', 6);
    g.push().t(0.2, 0.62, -0.3).ry(0.5).rz(0.16);
    mini(g, 'letoun', 0, 0, 0.05);
    g.pop();
  },
  pobalti(g) {
    const more = (x: number, z: number) => z - 0.25 * Math.sin(x * 2.4) > 0.18;
    puda(
      g,
      (x, z) => (more(x, z) ? vlny(x, z) : z > 0 ? mx('#cdb988', '#e0d0a2', fl(x, z, 6)) : skvrny('#66793f', '#7f8a50')(x, z)),
      (x, z) => (more(x, z) ? -0.04 : 0.02),
      11
    );
    mini(g, 'dum_stary', -0.78, -0.42, 0.098);
    mini(g, 'dum_stary', -0.28, -0.58, 0.108, 0, { on: true, broken: false, txt: 'cele' });
    mini(g, 'dum_stary', 0.22, -0.7, 0.1);
    mini(g, 'antena_talir', 0.82, -0.36, 0.085);
    mini(g, 'lodka', 0.35, 0.72, 0.17, 0.3, {}, -0.03);
    // jantar na pláži
    const [c, e] = zar('#ff9a30', 0.9, 0.5);
    for (let i = 0; i < 9; i++) {
      const x = -0.95 + i * 0.22,
        z = 0.1 + 0.24 * Math.sin(x * 2.4) - (i % 3) * 0.05;
      g.push().t(x, 0.015, z).ry(i);
      rot(
        g,
        [
          [0.03, 0],
          [0.036, 0.02],
          [0, 0.036]
        ],
        c,
        { seg: 5, flat: true, e }
      );
      g.pop();
    }
  },
  kavkaz(g) {
    const H = (x: number, z: number) =>
      Math.max(kopec(x, z, -0.6, -0.62, 0.72, 1.02), kopec(x, z, 0.12, -0.92, 0.66, 0.8), kopec(x, z, 0.74, -0.62, 0.5, 0.5)) +
      (z > 0.1 ? 0 : 0.12 * sst(0.1, -0.2, z));
    puda(
      g,
      (x, z) => {
        const h = H(x, z) + 0.12 * (fl(x, z, 6) - 0.5);
        return h > 0.52
          ? mx('#c4d0da', '#f0f4f6', fl(x, z, 5))
          : h > 0.2
            ? mx('#6d6a62', '#8a8272', fl(x, z, 7))
            : skvrny('#5a7a38', '#76923f')(x, z);
      },
      (x, z) => H(x, z) * (0.86 + 0.28 * fl(x, z, 5)),
      14
    );
    mini(g, 'vez_svan', 0.5, -0.12, 0.066, 0, { on: true }, 0.04);
    mini(g, 'vez_svan', 0.82, 0.02, 0.05, 0.4, { on: true }, 0.02);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3 - (j === 2 ? 1 : 0); i++) mini(g, 'cajovnik', -0.55 + i * 0.48 + j * 0.06, 0.38 + j * 0.28, 0.115);
    mini(g, 'sudy_vino', 0.95, 0.5, 0.17, 1.2);
  },
  kazach(g) {
    puda(g, skvrny('#a88f54', '#c4ad70'));
    mini(g, 'rampa', -0.1, -0.28, 0.054);
    mini(g, 'velbloud', 0.62, 0.5, 0.17, -0.4);
    mini(g, 'velbloud', 0.3, 0.78, 0.15, -0.2);
    mini(g, 'jurta', -0.72, 0.52, 0.092);
    mini(g, 'antenky', 0.95, -0.4, 0.06);
  },
  asie(g) {
    puda(g, (x, z) => (z > 0.18 ? skvrny('#6b5a36', '#7d7a42')(x, z) : mx('#cfb47c', '#e2cc98', fl(x, z, 4))));
    mini(g, 'medresa', -0.12, -0.5, 0.098);
    mini(g, 'minaret', 0.78, -0.42, 0.072);
    for (const [x, z] of [
      [-0.7, 0.4],
      [-0.2, 0.4],
      [0.3, 0.4],
      [-0.5, 0.68],
      [0, 0.68],
      [0.5, 0.68],
      [-0.2, 0.96],
      [0.3, 0.96]
    ])
      mini(g, 'bavlnik', x, z, 0.118);
    mini(g, 'dzbany', 0.95, 0.16, 0.2);
  }
};
export const KRAJE_MODELU = Object.keys(MODEL);
/** Plachta přes něco, co ještě není vidět; hrboly jsou u každého kraje jiné. */
function plachta(g: GB, r: Rng) {
  const H = Array.from({ length: 4 }, (_, i) => {
      const a = i * 1.7 + r.f(0, 1),
        q = i ? r.f(0.35, 0.8) : r.f(0, 0.3);
      return [Math.cos(a) * q, Math.sin(a) * q, i ? r.f(0.12, 0.4) : r.f(0.55, 0.95), i ? 0.5 : 0.62] as const;
    }),
    s = r.f(0, 40),
    c0 = r.pick(['#8c8672', '#7d8270', '#8a7d68']);
  patch(
    g,
    30,
    10,
    (u, v) => {
      const a = -u * TAU,
        zahyb = 0.06 * Math.sin(a * 9 + s) + 0.04 * Math.sin(a * 5 + s * 2);
      if (v < 0.25) {
        const k = v / 0.25;
        return [Math.cos(a) * (1.52 + zahyb * (1 - k)), lp(0.42 + 0.1 * Math.sin(a * 4 + s), VM + 0.02, k), Math.sin(a) * (1.52 + zahyb * (1 - k))];
      }
      const q = 1.48 * (1 - (v - 0.25) / 0.75),
        x = Math.cos(a) * q,
        z = Math.sin(a) * q;
      let y = VM + 0.03 + 0.05 * nz2(x * 3 + s, z * 3);
      for (const [hx, hz, h, R] of H) y = Math.max(y, VM + h * sst(R, 0, Math.hypot(x - hx, z - hz)));
      return [x, y, z];
    },
    p => {
      const a = Math.atan2(p[2], p[0]);
      return dk(c0, (0.72 + 0.34 * nz2(p[0] * 4 + s, p[1] * 3, p[2] * 4)) * (p[1] < VM ? 0.8 + 0.2 * Math.sin(a * 9 + s) : 1));
    },
    { wrap: true }
  );
  rot(
    g,
    [
      [1.56, 0.68],
      [1.58, 0.71],
      [1.56, 0.74]
    ],
    '#5a4a34',
    { seg: 30 }
  );
}

/** Rozsvícený model: krajina, věci z kraje a dvě lampy na ramenech. */
function krajNaStole(g: GB, r: Rng, k: string) {
  const od = g.nor.length,
    ko = g.koure.length,
    S = { ...SEZ };
  // uvnitř je pořád léto, tak jak to na výstavě bývalo
  nastavSezonu({ ...sezona(k, 2), snih: 0, rost: 2, list: 1 });
  g.at(0, VM, 0, g => MODEL[k](g, r));
  nastavSezonu(S);
  g.koure.length = ko;
  // na malý svět pod lampou nesněží: vodorovné plošky se skloní ke kameře a materiál na ně sníh nedá
  for (let i = od; i < g.nor.length; i += 3) {
    const y = g.nor[i + 1];
    if (y <= 0.44) continue;
    const q = (y - 0.44) / 0.56,
      a = g.nor[i] + q * 0.9,
      c = g.nor[i + 2] + q * 0.9,
      l = Math.sqrt(a * a + 0.194 + c * c);
    ((g.nor[i] = a / l), (g.nor[i + 1] = 0.44 / l), (g.nor[i + 2] = c / l));
  }
  // dvě lampy na ramenech, ať stíní jen dozadu
  for (const [x, z] of [
    [-1.24, 0.72],
    [0.72, -1.24]
  ]) {
    pipe(
      g,
      [
        [x, 0.95, z],
        [x * 1.06, 1.7, z * 1.06],
        [x * 0.98, 2.2, z * 0.98],
        [x * 0.72, 2.36, z * 0.72]
      ],
      0.028,
      MOS,
      { seg: 6 }
    );
    g.at(x * 0.68, 2.22, z * 0.68, g => {
      rot(
        g,
        [
          [0.19, 0],
          [0.12, 0.12],
          [0.03, 0.17]
        ],
        '#3f5a52',
        { seg: 10, both: true }
      );
      svitidlo(g, 0, 0.02, 0, 0.09, '#ffe2a8', true, 1.6);
    });
  }
}

// ═════════ velké věci ═════════
/** Kamenný list květu: zvedá se od středu ven a špička se ohne. */
const list = (g: GB, a: number, R0: number, R1: number, y0: number, y1: number, w: number, c1: Cl, c2: Cl, s: number) => {
  g.push().ry(a);
  patch(
    g,
    6,
    7,
    (u, v) => {
      const b = (u - 0.5) * 2,
        ohyb = Math.sin(v * PI * 0.62),
        W = w * Math.sin(PI * (0.16 + 0.82 * v)) ** 0.7;
      return [b * W, lp(y0, y1, ohyb) - 0.16 * b * b * (1 - v), lp(R0, R1, v ** 1.25) + 0.1 * b * b];
    },
    (p, u, v) => {
      const m = nz2(p[0] * 6 + s, p[1] * 6, p[2] * 6);
      return dk(mx(c1, c2, sst(0.25, 0.95, v + Math.abs(u - 0.5) * 0.5)), 0.72 + 0.5 * Math.round(m * 5) * 0.2);
    },
    { both: true, j: 0.08 }
  );
  g.pop();
};
export const VYSTAVNI: Record<K, Kresli> = {
  /** Suchá nádrž s kamenným květem. Na okraji je čtrnáct světel, za každý kraj jedno (txt = nuly a jedničky). */
  vodotrysk(g, r, o) {
    const on = !!o.on,
      s = r.f(0, 40),
      ZUL = zatek(KAMEN, { s, k: 0.42, low: 0.3 });
    rot(
      g,
      [
        [6.45, 0],
        [6.45, 0.3],
        [6.2, 0.34],
        [6.05, 0.4],
        [6.05, 0.74],
        [6.25, 0.8],
        [6.25, 0.95],
        [5.5, 0.97],
        [5.45, 0.55],
        [5.35, 0.2]
      ],
      ZUL,
      { seg: 42 }
    );
    if (on) {
      const od = g.nor.length;
      patch(
        g,
        42,
        5,
        (u, v) => {
          const a = -u * TAU,
            q = 5.5 * (1 - v);
          return [Math.cos(a) * q, 0.72 + 0.03 * nz2(Math.cos(a) * q, Math.sin(a) * q, s), Math.sin(a) * q];
        },
        p => mx(mx('#2c6f80', '#7fc4cc', nz2(p[0] * 1.4 + s, p[2] * 1.4)), '#ffe2a8', 0.55 * sst(3.4, 1, Math.hypot(p[0], p[2]))),
        { wrap: true, e: 0.34 }
      );
      bezSnehu(g, od);
    } else {
      patch(
        g,
        42,
        5,
        (u, v) => {
          const a = -u * TAU,
            q = 5.4 * (1 - v);
          return [Math.cos(a) * q, 0.2 + 0.06 * nz2(Math.cos(a) * q * 0.8 + s, Math.sin(a) * q * 0.8), Math.sin(a) * q];
        },
        p => {
          const m = nz2(p[0] * 0.9 + s, p[2] * 0.9),
            t = Math.abs(nz2(p[0] * 0.7 + s * 2, p[2] * 0.7, 3) - 0.5);
          return t < 0.018 ? SPARA : mx('#6f8a86', '#8a7f66', sst(0.35, 0.7, m));
        },
        { wrap: true }
      );
      // spadané listí a pár kamenů na dně
      for (let i = 0; i < 26; i++) {
        const a = r.f(0, TAU),
          q = r.f(2.6, 5.1);
        kv(g, Math.cos(a) * q, 0.24, Math.sin(a) * q, r.f(0.1, 0.24), 0.03, r.f(0.08, 0.18), r.pick(['#7a5a2c', '#8f6a30', '#5a4a30', '#77736a']), {
          plain: true,
          ry: r.f(0, 3)
        });
      }
    }
    // trysky po obvodu a světlo ke každé z nich
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + PI / 4 + TAU / 28,
        c = Math.cos(a),
        z = Math.sin(a),
        sviti = o.txt?.[i] === '1';
      pipe(
        g,
        [
          [c * 5.1, 0.3, z * 5.1],
          [c * 5.05, 0.86, z * 5.05],
          [c * 4.86, 1.04, z * 4.86]
        ],
        0.055,
        '#6d8078',
        { seg: 6, cap: true }
      );
      g.at(c * 5.86, 0.95, z * 5.86, g => {
        rot(
          g,
          [
            [0.17, 0],
            [0.17, 0.05],
            [0.11, 0.09]
          ],
          MOS,
          { seg: 8 }
        );
        svitidlo(g, 0, 0.2, 0, 0.14, '#ffcf80', sviti, 1.5);
      });
    }
    // květ: tři patra kamenných listů a krystaly uprostřed
    rot(
      g,
      [
        [2.5, 0.2],
        [2.5, 0.7],
        [2.2, 0.8],
        [1.5, 0.9],
        [1.3, 1.3],
        [0, 1.35]
      ],
      ZUL,
      { seg: 18 }
    );
    for (let i = 0; i < 9; i++) list(g, (i / 9) * TAU, 1.0, 2.75, 0.85, 1.9, 0.62, '#3f6f62', '#c08a3a', s + i);
    for (let i = 0; i < 7; i++) list(g, (i / 7) * TAU + 0.3, 0.7, 2.0, 1.1, 2.75, 0.52, '#4d7a86', '#b8643e', s + i * 3);
    for (let i = 0; i < 5; i++) list(g, (i / 5) * TAU + 0.6, 0.4, 1.25, 1.3, 3.5, 0.42, '#7a5a7e', '#e0b45a', s + i * 5);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1,
        q = i ? 0.42 : 0,
        [c, e] = zar(['#ffe2a0', '#9fd8e6', '#f0b0a0'][i % 3], 1.1, 0.5);
      g.push()
        .t(Math.cos(a) * q, 1.3, Math.sin(a) * q)
        .rz(i ? -Math.cos(a) * 0.22 : 0)
        .rx(i ? Math.sin(a) * 0.22 : 0);
      rot(
        g,
        [
          [0.2, 0],
          [0.24, 1.5 + (i ? 0 : 0.9)],
          [0, 2.1 + (i ? r.f(-0.2, 0.3) : 1.1)]
        ],
        on ? c : dk(['#a08a5a', '#5f8088', '#8a6a62'][i % 3], 0.8),
        { seg: 6, flat: true, e: on ? e : -0.5 }
      );
      g.pop();
    }
  },
  /** Betonová jehla: deset noh, dřík, prstence s okny a ocelový nástavec. Svítí, až když se z ní zase mluví. */
  tv_vez(g, r, o) {
    const on = !!o.on,
      s = r.f(0, 40),
      BET = zatek('#a8a497', { s, k: 0.36, f: 0.5 }),
      R = (y: number) => (y < 10 ? lp(5.2, 2.05, Math.min(1, y / 10) ** 0.55) : lp(2.05, 0.98, (y - 10) / 37));
    rot(
      g,
      [
        [5.45, 0],
        [5.45, 0.35],
        [5.25, 0.4]
      ],
      dk('#8d897c', 0.9),
      { seg: 40 }
    );
    // nohy: v kuželu jsou mezi nimi vysoká okna do tmy
    rot(
      g,
      [0.4, 1.5, 2.6, 3.7, 4.8, 5.8, 7.2, 8.6, 10].map(y => [R(y), y] as V2),
      BET,
      { seg: 40, hole: (i, k) => k < 5 && (i % 4 === 1 || (k < 4 && i % 4 === 2)) }
    );
    rot(
      g,
      [
        [4.3, 0.4],
        [2.7, 4.6],
        [1.9, 8]
      ],
      on ? zar('#ffb860', 0.5, 0.4)[0] : '#191817',
      { seg: 20, e: on ? zar('#ffb860', 0.5, 0.4)[1] : 0 }
    );
    rot(
      g,
      Array.from({ length: 13 }, (_, i) => [R(10 + i * 3.08), 10 + i * 3.08] as V2),
      BET,
      { seg: 22 }
    );
    // prstence po dříku a kabina s okny
    for (const y of [14, 22, 30]) {
      const q = R(y);
      rot(
        g,
        [
          [q, y],
          [q + 0.42, y + 0.14],
          [q + 0.42, y + 0.5],
          [q, y + 0.6]
        ],
        dk('#a8a497', 0.8),
        { seg: 22 }
      );
    }
    const pas = (y: number, h: number, q: number) => {
        const [c, e] = zar('#ffd48a', 1.3, 0.5);
        rot(
          g,
          [
            [q, y],
            [q + 0.08, y + h]
          ],
          (_, u) => (on ? dk(c, Math.floor(u * 24) % 3 ? 1 : 0.35) : dk('#2b3436', 0.8 + 0.4 * (Math.floor(u * 24) % 2))),
          { seg: 24, e: on ? e : -0.8, flat: true }
        );
      },
      TAL: V2[] = [
        [1.1, 37],
        [2.4, 38.1],
        [2.6, 38.6]
      ];
    rot(g, TAL, dk('#a8a497', 0.86), { seg: 24 });
    pas(38.6, 0.85, 2.6);
    rot(
      g,
      [
        [2.68, 39.45],
        [2.74, 39.75],
        [2.3, 39.85],
        [2.3, 40.1]
      ],
      '#77756c',
      { seg: 24 }
    );
    pas(40.1, 0.75, 2.3);
    rot(
      g,
      [
        [2.38, 40.85],
        [2.42, 41.1],
        [1.5, 41.5],
        [1.05, 42.4]
      ],
      '#77756c',
      { seg: 24 }
    );
    for (const y of [44.4, 46.6])
      rot(
        g,
        [
          [0.9, y],
          [1.75, y + 0.12],
          [1.75, y + 0.4],
          [0.9, y + 0.44]
        ],
        '#6a675f',
        { seg: 18 }
      );
    // ocelový nástavec v pruzích
    const N: V2[] = [
      [0.72, 47],
      [0.68, 51.5],
      [0.46, 51.6],
      [0.44, 56.5],
      [0.28, 56.6],
      [0.26, 61],
      [0.12, 61.1],
      [0.07, 66]
    ];
    for (let i = 0; i < N.length - 1; i++) {
      const [q0, y0] = N[i],
        [q1, y1] = N[i + 1],
        n = Math.max(1, Math.round((y1 - y0) / 1.5));
      for (let k = 0; k < n; k++)
        rot(
          g,
          [
            [lp(q0, q1, k / n), lp(y0, y1, k / n)],
            [lp(q0, q1, (k + 1) / n), lp(y0, y1, (k + 1) / n)]
          ],
          (i + k) % 2 ? '#a5402c' : '#c4bca8',
          { seg: 10 }
        );
    }
    for (const [y, q] of [
      [14.8, R(14) + 0.42],
      [30.8, R(30) + 0.42],
      [41.6, 1.5],
      [47.2, 1.4],
      [56.6, 0.5],
      [66.1, 0]
    ])
      for (let i = 0; i < (q ? 4 : 1); i++) {
        const a = (i * PI) / 2 + PI / 4;
        svitidlo(g, Math.cos(a) * q, y, Math.sin(a) * q, q ? 0.24 : 0.34, '#ff4a2c', on, 1.9);
      }
    // vchod: přístavek na straně k aleji
    g.at(0, 0, 5.1, g => {
      kv(g, 0, 0, -0.4, 4.2, 3.1, 1.6, BET, { b: 0.05, top: '#77756c' });
      kv(g, 0, 3.05, 0.1, 4.8, 0.26, 2.2, '#77756c', { b: 0.04 });
      const [c, e] = zar('#ffc878', 1, 0.5);
      for (const x of [-1.5, 1.5]) kv(g, x, 0.7, 0.4, 0.8, 1.7, 0.06, on ? c : '#20282a', { plain: true, e: on ? e : -0.9 });
      kv(g, 0, 0, 0.42, 1.5, 2.3, 0.08, '#4a5a56', { b: 0.02 });
      kv(g, 0, 0.1, 0.47, 0.04, 2.1, 0.03, '#1d1c1a', { plain: true });
      for (const x of [-0.14, 0.14]) kv(g, x, 1.0, 0.5, 0.05, 0.3, 0.06, MOS, { plain: true });
    });
  },
  /** Kamenný pylon u brány, nahoře lucerna. */
  pylon(g, r, o) {
    const on = !!o.on,
      s = r.f(0, 40),
      ZUL = zatek(KAMEN, { s, k: 0.45, low: 0.5 });
    kv(g, 0, 0, 0, 1.9, 0.5, 1.9, ZUL, { b: 0.05 });
    kv(g, 0, 0.5, 0, 1.55, 0.35, 1.55, ZUL, { b: 0.05 });
    for (const [x, z] of [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42]
    ])
      rot(
        g,
        [
          [0.36, 0.85],
          [0.34, 3.4],
          [0.3, 6]
        ],
        ZUL,
        { seg: 8 }
      );
    kv(g, 0, 0.85, 0, 0.95, 5.15, 0.95, ZUL, { b: 0.03 });
    kv(g, 0, 6, 0, 1.5, 0.3, 1.5, ZUL, { b: 0.05 });
    kv(g, 0, 6.3, 0, 1.2, 0.2, 1.2, '#5a6660', { b: 0.03 });
    const [c, e] = zar('#ffd08a', 1.4, 0.5);
    rot(
      g,
      [
        [0.34, 6.5],
        [0.46, 7.0],
        [0.42, 7.7]
      ],
      on ? c : '#4a5658',
      { seg: 6, flat: true, e: on ? e : -0.9 }
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      pipe(
        g,
        [
          [Math.cos(a) * 0.36, 6.5, Math.sin(a) * 0.36],
          [Math.cos(a) * 0.48, 7.0, Math.sin(a) * 0.48],
          [Math.cos(a) * 0.44, 7.7, Math.sin(a) * 0.44]
        ],
        0.03,
        '#3f4a48',
        { seg: 4 }
      );
    }
    rot(
      g,
      [
        [0.62, 7.7],
        [0.64, 7.78],
        [0.2, 8.2],
        [0.05, 8.6],
        [0, 8.6]
      ],
      '#4f6a62',
      { seg: 6, flat: true }
    );
  },
  /** Kulatý stůl s malým krajem (txt = který). Dokud nesvítí, je pod plachtou. */
  pav_model(g, r, o) {
    const on = !!o.on,
      k = o.txt && MODEL[o.txt] ? o.txt : 'stred';
    rot(
      g,
      [
        [2.24, 0],
        [2.24, 0.1],
        [1.9, 0.16],
        [1.74, 0.3],
        [1.74, 0.62],
        [2.08, 0.74],
        [2.31, 0.78],
        [2.34, 0.96],
        [2.24, 0.98],
        [2.1, 0.93]
      ],
      zatek('#6a5138', { s: r.f(0, 30), k: 0.25, low: 0.2 }),
      { seg: 28 }
    );
    rot(
      g,
      [
        [2.345, 0.82],
        [2.37, 0.85],
        [2.37, 0.89],
        [2.345, 0.92]
      ],
      MOS,
      { seg: 32 }
    );
    // deska stolu zůstane v pase, svět na ní je v měřítku MK
    g.push()
      .t(0, VM * (1 - MK), 0)
      .s(MK);
    if (on) krajNaStole(g, r, k);
    else plachta(g, r);
    g.pop();
  },
  /** Rám na velký pohled; obrázek do něj věší hra. Prázdný je vybledlý papír. */
  pav_ram(g, r, o) {
    const on = !!o.on,
      c = zatek('#5a4632', { s: r.f(0, 30), k: 0.3, low: 0.6 });
    for (const x of [-1.72, 1.72]) {
      nos(g, [x, 0, -0.05], [x, 3.4, -0.05], 0.14, 0.14, c);
      nos(g, [x, 0.02, -0.42], [x, 1.7, -0.08], 0.09, 0.09, dk('#5a4632', 0.8));
    }
    kv(g, 0, 0.78, -0.04, 3.5, 2.42, 0.1, on ? '#2b2620' : '#8a8371', { b: 0.02 });
    for (const y of [0.78, 3.12]) nos(g, [-1.8, y, 0.03], [1.8, y, 0.03], 0.1, 0.1, c);
    for (const x of [-1.76, 1.76]) nos(g, [x, 0.74, 0.03], [x, 3.16, 0.03], 0.1, 0.1, c);
    if (!on)
      for (let i = 0; i < 4; i++) {
        const x = r.f(-1.4, 1.2),
          y = r.f(1, 2.6);
        t3(
          g,
          [x, y, 0.03],
          [x + r.f(0.2, 0.5), y + r.f(-0.1, 0.2), 0.03],
          [x + r.f(0, 0.3), y + r.f(0.2, 0.4), 0.05],
          '#a09a86',
          '#8f8875',
          '#b0a994'
        );
      }
    for (const x of [-0.9, 0.9]) {
      pipe(
        g,
        [
          [x, 3.2, -0.02],
          [x, 3.42, 0.2],
          [x, 3.36, 0.5]
        ],
        0.025,
        '#3f4a48',
        { seg: 5 }
      );
      kv(g, x, 3.22, 0.54, 0.34, 0.1, 0.16, '#3f5a52', { b: 0.02 });
      const [z, e] = zar('#ffe2b0', 1.4, 0.5);
      kv(g, x, 3.19, 0.54, 0.26, 0.03, 0.1, on ? z : '#3a3a36', { plain: true, e: on ? e : 0 });
    }
  }
};

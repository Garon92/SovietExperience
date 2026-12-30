// Podlahy a stěny místností druhé generace: kachle, prkna, beton, kámen, mramor, plech, skála.
import { SEZ } from './sezona';
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { RT } from './plan';
import type { DruhP } from '../data/podzemi';
import { povrchP } from './podzemi';
export type Podlaha =
  | 'parkety'
  | 'kachle'
  | 'sach'
  | 'beton'
  | 'strecha'
  | 'prkna'
  | 'kamen'
  | 'hlina'
  | 'mramor'
  | 'plech'
  | 'mozaika'
  | 'pisek'
  | 'palubovka'
  | 'skala'
  // pod velkými městy
  | 'cihlak'
  | 'vapenec'
  | 'solna'
  | 'ledova'
  | 'rost'
  | 'kocky'
  | 'tyrkys';
export type Stena =
  | 'tapeta'
  | 'nater'
  | 'kachle'
  | 'prkna'
  | 'beton'
  | 'cihla'
  | 'kamen'
  | 'mramor'
  | 'plech'
  | 'plst'
  | 'mozaika'
  | 'srub'
  | 'omitka'
  | 'skala'
  | 'klenba'
  | 'trubky'
  | 'goticka';
export interface Povrch {
  p: Podlaha;
  s: Stena;
  /** barva soklu nebo hlavní barva stěny */ c?: string;
  /** strop svítí: barva, síla, dosah, šance, blikání */ z?: [number, number, number, number, number?];
}
const TEPLE = 0xffc27a,
  STUDENE = 0xbfe0ff,
  CERVENE = 0xff4a32,
  ZELENE = 0x9fe8b0;
export const POVRCH: Partial<Record<RT, Povrch>> = {
  kuchyn_pec: { p: 'prkna', s: 'omitka', c: '#b9ad92' },
  sin: { p: 'prkna', s: 'prkna' },
  svetnice: { p: 'prkna', s: 'tapeta' },
  komora: { p: 'prkna', s: 'prkna' },
  jurta: { p: 'parkety', s: 'plst' },
  rentgen: { p: 'kachle', s: 'nater', c: '#5f7a80', z: [STUDENE, 7, 7, 0.4, 0.3] },
  lekarna: { p: 'kachle', s: 'kachle', z: [STUDENE, 7, 7, 0.4] },
  recepce: { p: 'mramor', s: 'nater', c: '#7a5a44', z: [TEPLE, 7, 8, 0.35] },
  luzka: { p: 'sach', s: 'nater', c: '#6f8a86', z: [STUDENE, 6, 8, 0.3, 0.5] },
  operace: { p: 'kachle', s: 'kachle', z: [0xe8f4ff, 10, 8, 0.6] },
  marnice: { p: 'kachle', s: 'kachle', z: [ZELENE, 6, 7, 0.5, 0.6] },
  chodba_b: { p: 'beton', s: 'nater', c: '#4f6a5c', z: [CERVENE, 6, 8, 0.45, 0.4] },
  archiv: { p: 'parkety', s: 'nater', c: '#6f6a52' },
  prepazky: { p: 'mramor', s: 'nater', c: '#5f6f5a', z: [TEPLE, 7, 9, 0.35] },
  zasedacka: { p: 'parkety', s: 'prkna', z: [TEPLE, 7, 8, 0.3] },
  velin: { p: 'sach', s: 'nater', c: '#5a7078', z: [ZELENE, 6, 7, 0.4] },
  reditel: { p: 'parkety', s: 'prkna', z: [TEPLE, 7, 8, 0.4] },
  herna: { p: 'parkety', s: 'nater', c: '#2f5a48', z: [TEPLE, 7, 7, 0.4] },
  bar: { p: 'sach', s: 'prkna', z: [0xff9a5a, 7, 8, 0.5] },
  hpokoj: { p: 'parkety', s: 'tapeta' },
  chodba_h: { p: 'parkety', s: 'tapeta', z: [TEPLE, 6, 8, 0.4] },
  bazen: { p: 'kachle', s: 'mozaika', c: '#3f8a94', z: [0x8fe0f0, 7, 9, 0.35] },
  lazen: { p: 'kachle', s: 'kachle', z: [0xcfeaf0, 6, 8, 0.35] },
  knihovna: { p: 'parkety', s: 'nater', c: '#6a5a44', z: [TEPLE, 6, 8, 0.35] },
  promitac: { p: 'prkna', s: 'nater', c: '#3f3a3a' },
  hudebna: { p: 'palubovka', s: 'prkna' },
  hala: { p: 'beton', s: 'cihla', z: [0xffa85a, 9, 11, 0.4] },
  satna_p: { p: 'beton', s: 'nater', c: '#5a6f7a' },
  rozvodna: { p: 'beton', s: 'nater', c: '#6f6f5a', z: [ZELENE, 5, 7, 0.45] },
  hala_pec: { p: 'plech', s: 'cihla', z: [0xff7a3a, 9, 11, 0.5] },
  dilna: { p: 'beton', s: 'cihla', z: [TEPLE, 6, 7, 0.35] },
  sklad_v: { p: 'beton', s: 'beton', z: [0xffd090, 6, 10, 0.3] },
  stodola: { p: 'hlina', s: 'prkna' },
  hangar: { p: 'beton', s: 'plech', z: [STUDENE, 7, 12, 0.35] },
  uschovna: { p: 'mramor', s: 'nater', c: '#6a5f4a' },
  pokladna: { p: 'mramor', s: 'nater', c: '#5a6a5f', z: [TEPLE, 6, 6, 0.4] },
  cekarna_n: { p: 'mramor', s: 'mozaika', c: '#8a7a52', z: [TEPLE, 8, 12, 0.45] },
  noclehy: { p: 'prkna', s: 'nater', c: '#5f6a4a' },
  zbrojnice: { p: 'plech', s: 'plech', z: [CERVENE, 6, 7, 0.55] },
  jidelna_v: { p: 'sach', s: 'nater', c: '#6a7a5a', z: [TEPLE, 6, 9, 0.35] },
  kuchyn_v: { p: 'kachle', s: 'kachle' },
  velitel: { p: 'parkety', s: 'prkna', z: [TEPLE, 7, 7, 0.5] },
  straznice: { p: 'beton', s: 'nater', c: '#4f5f4a', z: [TEPLE, 6, 7, 0.5] },
  umyvarna: { p: 'kachle', s: 'kachle' },
  sakristie: { p: 'prkna', s: 'omitka', c: '#a89a80' },
  oltar: { p: 'mozaika', s: 'omitka', c: '#8a3a30', z: [0xffb050, 8, 8, 0.9] },
  chram: { p: 'kamen', s: 'omitka', c: '#a39478' },
  krypta: { p: 'kamen', s: 'kamen', z: [0x9fc0ff, 4, 8, 0.4, 0.6] },
  poklad: { p: 'kamen', s: 'kamen', z: [0xffc060, 6, 6, 0.7] },
  cela_m: { p: 'kamen', s: 'omitka', c: '#c0a980' },
  mihrab: { p: 'mozaika', s: 'mozaika', c: '#2f8f9a', z: [0xffd48a, 7, 7, 0.7] },
  nadvori: { p: 'kamen', s: 'cihla' },
  cajovna: { p: 'prkna', s: 'omitka', c: '#b8925f', z: [0xffb060, 7, 8, 0.8] },
  vestibul: { p: 'mramor', s: 'mramor', c: '#a39a86', z: [TEPLE, 8, 9, 0.6] },
  trh_metro: { p: 'mramor', s: 'mramor', c: '#8f8a7a', z: [0xffb060, 8, 9, 0.8] },
  noclehy_m: { p: 'mramor', s: 'mramor', c: '#8a8578', z: [0xff9a5a, 6, 7, 0.5] },
  prestup: { p: 'mramor', s: 'mozaika', c: '#7a4a3a', z: [TEPLE, 7, 10, 0.4, 0.5] },
  tunel: { p: 'hlina', s: 'beton', z: [CERVENE, 5, 7, 0.25, 0.6] },
  nastupiste: { p: 'mramor', s: 'mozaika', c: '#4a6a8a', z: [0xffe0b0, 9, 13, 0.7, 0.2] },
  velin_b: { p: 'plech', s: 'nater', c: '#4a6068', z: [0x7fe0ff, 8, 9, 0.8] },
  laborator: { p: 'kachle', s: 'nater', c: '#6a8088', z: [0xcfeeff, 8, 9, 0.6] },
  pocitace: { p: 'plech', s: 'nater', c: '#56666e', z: [ZELENE, 6, 9, 0.7] },
  silo: { p: 'plech', s: 'beton', z: [CERVENE, 9, 11, 0.9, 0.2] },
  strojovna: { p: 'plech', s: 'beton', z: [0xffa85a, 7, 9, 0.5] },
  trezorova: { p: 'plech', s: 'plech', z: [STUDENE, 7, 7, 0.6] },
  w_tambur: { p: 'plech', s: 'plech', c: '#4a4f48' },
  w_sluzba: { p: 'prkna', s: 'prkna', z: [TEPLE, 6, 8, 1] },
  w_spaci: { p: 'palubovka', s: 'prkna', z: [TEPLE, 5, 8, 1] },
  w_jidelna: { p: 'sach', s: 'prkna', z: [0xffc070, 8, 9, 1] },
  w_dilna: { p: 'plech', s: 'nater', c: '#56666e', z: [TEPLE, 8, 9, 1] },
  w_naklad: { p: 'prkna', s: 'prkna' },
  w_radio: { p: 'palubovka', s: 'nater', c: '#4a6068', z: [ZELENE, 6, 8, 1] },
  w_zbroj: { p: 'plech', s: 'plech', c: '#4a4a46', z: [CERVENE, 6, 8, 1] },
  w_lekar: { p: 'kachle', s: 'kachle', z: [0xe8f4ff, 8, 9, 1] },
  w_salon: { p: 'parkety', s: 'prkna', z: [0xffc070, 9, 10, 1] },
  w_kasarna: { p: 'prkna', s: 'prkna', z: [TEPLE, 5, 8, 1] },
  w_cisterna: { p: 'plech', s: 'plech', c: '#4a4c48', z: [CERVENE, 5, 7, 1, 0.3] },
  w_elektro: { p: 'plech', s: 'plech', c: '#4c5456', z: [0xffc060, 8, 9, 1, 0.3] },
  w_sklenik: { p: 'prkna', s: 'prkna', z: [0xd8c0ff, 7, 9, 1] },
  w_lazen: { p: 'kachle', s: 'kachle', z: [0xffd0a0, 6, 8, 1] },
  w_velitel: { p: 'palubovka', s: 'nater', c: '#46503e', z: [ZELENE, 6, 8, 1] },
  w_svetlo: { p: 'plech', s: 'plech', c: '#4a4e48', z: [STUDENE, 7, 8, 1] },
  w_jerab: { p: 'plech', s: 'nater', c: '#5a5040', z: [TEPLE, 7, 9, 1] },
  w_delo: { p: 'plech', s: 'plech', c: '#454840', z: [CERVENE, 7, 8, 1] },
  kajuta: { p: 'prkna', s: 'plech', c: '#6a7a80' },
  chodba_l: { p: 'plech', s: 'plech', c: '#5a6a70', z: [CERVENE, 5, 7, 0.35, 0.4] },
  sklad_l: { p: 'plech', s: 'plech' },
  mustek: { p: 'palubovka', s: 'plech', c: '#7a8a8a', z: [ZELENE, 6, 7, 0.6] },
  kapitan: { p: 'parkety', s: 'prkna', z: [TEPLE, 7, 7, 0.5] },
  radio: { p: 'plech', s: 'plech', z: [ZELENE, 6, 6, 0.8] },
  paluba: { p: 'prkna', s: 'plech' },
  strojovna_l: { p: 'plech', s: 'plech', c: '#4a4a46', z: [0xff8a4a, 8, 9, 0.6] },
  podpalubi: { p: 'plech', s: 'plech', c: '#4f4a42' },
  turbiny: { p: 'sach', s: 'mramor', c: '#8a8878', z: [TEPLE, 9, 12, 0.5] },
  mraznice: { p: 'kachle', s: 'plech', z: [0x9fd8ff, 7, 8, 0.7] },
  cela: { p: 'beton', s: 'nater', c: '#4f5a58' },
  pokus: { p: 'kachle', s: 'kachle', z: [ZELENE, 7, 8, 0.8, 0.5] },
  skladiste_v: { p: 'beton', s: 'beton' },
  trznice: { p: 'sach', s: 'nater', c: '#7a6a4a', z: [TEPLE, 8, 11, 0.5] },
  lampovna: { p: 'beton', s: 'cihla', z: [TEPLE, 6, 7, 0.6] },
  stola: { p: 'skala', s: 'skala' },
  sloj: { p: 'skala', s: 'skala' },
  ruda: { p: 'skala', s: 'skala', z: [0x7fff9a, 4, 6, 0.8, 0.3] },
  zaval: { p: 'skala', s: 'skala' },
  dilna_d: { p: 'skala', s: 'skala', z: [TEPLE, 7, 7, 0.8] },
  jeskyne: { p: 'skala', s: 'skala', z: [0x8fc8ff, 4, 9, 0.7, 0.2] },
  telocvicna: { p: 'palubovka', s: 'nater', c: '#5f7a5a', z: [TEPLE, 7, 10, 0.35] },
  druzina: { p: 'parkety', s: 'nater', c: '#a88a4a', z: [TEPLE, 6, 8, 0.35] },
  detska_h: { p: 'sach', s: 'nater', c: '#7a9a8a', z: [TEPLE, 6, 8, 0.4] },
  sborovna: { p: 'parkety', s: 'nater', c: '#7a6a4a', z: [TEPLE, 7, 8, 0.4] },
  kabinet: { p: 'parkety', s: 'nater', c: '#5a6a5a', z: [TEPLE, 6, 7, 0.35] },
  sesterna: { p: 'kachle', s: 'nater', c: '#6a8a86', z: [STUDENE, 7, 7, 0.45] },
  porodnice: { p: 'kachle', s: 'nater', c: '#8a7a86', z: [TEPLE, 6, 8, 0.4] },
  rehabilitace: { p: 'palubovka', s: 'nater', c: '#6a7a8a', z: [STUDENE, 6, 8, 0.35] },
  vratnice: { p: 'sach', s: 'prkna', z: [TEPLE, 6, 6, 0.55] },
  ustredna: { p: 'palubovka', s: 'nater', c: '#5a5f52', z: [TEPLE, 6, 8, 0.4] },
  posta: { p: 'mramor', s: 'nater', c: '#4a6478', z: [TEPLE, 7, 8, 0.4] },
  redakce: { p: 'parkety', s: 'nater', c: '#6a5a4a', z: [TEPLE, 6, 8, 0.4] },
  rysovna: { p: 'parkety', s: 'nater', c: '#6a7a80', z: [STUDENE, 7, 9, 0.4] },
  obradni: { p: 'parkety', s: 'prkna', z: [TEPLE, 7, 10, 0.4] },
  vystava_m: { p: 'parkety', s: 'nater', c: '#7a3f36', z: [TEPLE, 7, 9, 0.45] },
  spol: { p: 'parkety', s: 'tapeta', z: [TEPLE, 7, 8, 0.45] },
  kurarna: { p: 'sach', s: 'nater', c: '#6f6a4a', z: [TEPLE, 5, 6, 0.4] },
  hpokoj_l: { p: 'parkety', s: 'prkna', z: [TEPLE, 7, 8, 0.4] },
  zahrada_z: { p: 'mozaika', s: 'nater', c: '#5a7a56', z: [0xffe0b0, 7, 9, 0.4] },
  tanecni: { p: 'palubovka', s: 'nater', c: '#8a5a62', z: [0xffa87a, 8, 11, 0.5] },
  satna_her: { p: 'parkety', s: 'tapeta', z: [TEPLE, 7, 7, 0.5] },
  sklad_kulis: { p: 'prkna', s: 'cihla', z: [TEPLE, 6, 8, 0.3] },
  montaz: { p: 'beton', s: 'cihla', z: [STUDENE, 8, 11, 0.45] },
  navstevy: { p: 'beton', s: 'nater', c: '#6a6a5a', z: [STUDENE, 6, 7, 0.45, 0.4] },
  pradelna: { p: 'kachle', s: 'kachle', z: [STUDENE, 6, 7, 0.35] },
  posilovna: { p: 'palubovka', s: 'nater', c: '#5a6a7a', z: [TEPLE, 6, 8, 0.35] },
  kocarkarna: { p: 'beton', s: 'nater', c: '#6f7a6a' },
  sklep: { p: 'beton', s: 'cihla' }
};
/** Moskevské věže: každá má svoje podlahy a zdi, ať se patro pozná na první pohled. Pořadí = čtvrti. */
const VEZNI: Partial<Record<RT, Povrch[]>> = {
  v_hala: [
    { p: 'mramor', s: 'cihla' },
    { p: 'mramor', s: 'mramor', c: '#b4b8b8' },
    { p: 'mramor', s: 'mozaika', c: '#3f7a74' },
    { p: 'mramor', s: 'mramor', c: '#9ea6ac' },
    { p: 'sach', s: 'nater', c: '#7a3a30' },
    { p: 'mramor', s: 'omitka', c: '#c2bda2' },
    { p: 'mramor', s: 'nater', c: '#3f3660' }
  ],
  v_sal: [
    { p: 'prkna', s: 'cihla' },
    { p: 'parkety', s: 'nater', c: '#6f7d86' },
    { p: 'prkna', s: 'nater', c: '#3f6f6a' },
    { p: 'beton', s: 'beton' },
    { p: 'parkety', s: 'nater', c: '#8a4632' },
    { p: 'kachle', s: 'omitka', c: '#b5b394' },
    { p: 'palubovka', s: 'nater', c: '#463c6a' }
  ],
  v_pokoj: [
    { p: 'prkna', s: 'nater', c: '#7a6a4a' },
    { p: 'parkety', s: 'nater', c: '#7f8a90' },
    { p: 'prkna', s: 'prkna' },
    { p: 'prkna', s: 'nater', c: '#6f7a80' },
    { p: 'parkety', s: 'nater', c: '#a0683a' },
    { p: 'prkna', s: 'omitka', c: '#a9b08a' },
    { p: 'parkety', s: 'nater', c: '#6a3a4a' }
  ]
};
const VEZNI_VSUDE: Partial<Record<RT, Povrch>> = {
  v_stroj: { p: 'plech', s: 'cihla' },
  v_voda: { p: 'kachle', s: 'kachle' },
  v_zahrada: { p: 'kachle', s: 'omitka', c: '#c9cbb0' },
  v_podium: { p: 'palubovka', s: 'nater', c: '#241c38' },
  v_sklad: { p: 'beton', s: 'nater', c: '#6a6656' },
  v_tma: { p: 'beton', s: 'nater', c: '#4a4f4c' },
  v_strecha: { p: 'strecha', s: 'beton' }
};
/** Čím je místnost vyložená. Věže mají v každé čtvrti svoje, ostatní domy se ptají rejstříku. */
export const povrchDomu = (T: RT, b: { vez?: number; podz?: { d: DruhP }; kind?: string }): Povrch | undefined =>
  T === 'schody' && b.kind === 'metro'
    ? { p: 'mramor', s: 'mramor', c: '#a39a86' }
    : T.startsWith('p_')
      ? povrchP(T, b.podz?.d)
      : b.vez == null
        ? POVRCH[T]
        : VEZNI[T]?.[b.vez] || VEZNI_VSUDE[T] || POVRCH[T];
type Q4 = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: string, sh?: [number, number, number, number], j?: number) => void;
const plocha = (g: GB, x0: number, z0: number, x1: number, z1: number, c: string, j = 0.08, y = 0) =>
  g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, { j });
/** Nepravidelná skvrna na podlaze. */
const skvrna = (g: GB, x: number, z: number, R: number, c: string, r: Rng, y: number) => {
  const n = 9,
    B = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        q = R * r.f(0.72, 1.18);
      return [x + Math.cos(a) * q, y, z - Math.sin(a) * q] as [number, number, number];
    });
  for (let i = 0; i < n; i++) g.tri([x, y, z], B[i], B[(i + 1) % n], c, { j: 0.02 });
};
/** Jedna dlaždice podlahy 1×1 m. */
export function podlaha(g: GB, p: Podlaha, x: number, z: number, r: Rng) {
  switch (p) {
    case 'kachle':
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          plocha(g, x + i / 3, z + j / 3, x + (i + 1) / 3, z + (j + 1) / 3, (i + j + x + z) & 1 ? '#8d8f88' : '#6f7672', 0.1);
      break;
    case 'sach':
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) plocha(g, x + i / 2, z + j / 2, x + (i + 1) / 2, z + (j + 1) / 2, (i + j) & 1 ? '#8a7a5a' : '#6b4f38', 0.09);
      break;
    case 'prkna': {
      const o = (z % 4) * 0.21;
      for (let i = 0; i < 4; i++)
        plocha(
          g,
          x + i / 4 + 0.008,
          z,
          x + (i + 1) / 4 - 0.008,
          z + 1,
          ['#6a5236', '#5c4630', '#74593a', '#63503a'][(i + Math.floor((z + i * 3) / 4 + o)) & 3],
          0.1
        );
      break;
    }
    case 'palubovka':
      for (let i = 0; i < 8; i++) plocha(g, x, z + i / 8, x + 1, z + (i + 1) / 8 - 0.012, i & 1 ? '#8a6a42' : '#7c5d39', 0.07);
      break;
    case 'kamen': {
      const o = z & 1 ? 0.5 : 0;
      plocha(g, x, z, x + 1, z + 1, '#4a463e', 0.05, -0.012);
      for (const [a, b] of [
        [0, o || 1],
        [o, 1]
      ] as [number, number][])
        if (b > a) plocha(g, x + a + 0.02, z + 0.02, x + b - 0.02, z + 0.98, r.pick(['#7d7667', '#6f695c', '#877f6e']), 0.12);
      break;
    }
    case 'mramor':
      plocha(g, x, z, x + 1, z + 1, (x + z) & 1 ? '#8f8a7c' : '#a39d8c', 0.05);
      g.quad([x + 0.44, 0.004, z + 0.5], [x + 0.5, 0.004, z + 0.56], [x + 0.56, 0.004, z + 0.5], [x + 0.5, 0.004, z + 0.44], '#5a3a30', { e: -0.3 });
      break;
    case 'plech':
      plocha(g, x + 0.01, z + 0.01, x + 0.99, z + 0.99, '#4b5154', 0.08);
      for (let i = 0; i < 6; i++) {
        const a = x + 0.1 + (i % 3) * 0.32 + (i > 2 ? 0.12 : 0),
          b = z + (i > 2 ? 0.7 : 0.26);
        g.quad([a, 0.006, b + 0.05], [a + 0.14, 0.006, b + 0.03], [a + 0.14, 0.006, b - 0.01], [a, 0.006, b + 0.01], '#6c7478', { e: -0.35 });
      }
      break;
    case 'mozaika':
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          plocha(
            g,
            x + i / 4,
            z + j / 4,
            x + (i + 1) / 4 - 0.01,
            z + (j + 1) / 4 - 0.01,
            ['#2f7f8a', '#c9a24a', '#e0d8c0', '#23566a'][(i * j + x + z + i) & 3],
            0.12
          );
      break;
    case 'hlina':
      plocha(g, x, z, x + 1, z + 1, r.pick(['#57442f', '#4f3e2c', '#5e4a34']), 0.14);
      break;
    case 'pisek':
      plocha(g, x, z, x + 1, z + 1, r.pick(['#a88f62', '#9c8458']), 0.1);
      break;
    case 'skala':
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          plocha(g, x + i / 2, z + j / 2, x + (i + 1) / 2, z + (j + 1) / 2, r.pick(['#3b342b', '#443b30', '#332d26', '#4a4136']), 0.16);
      if (r.ch(0.16))
        g.at(x + r.f(0.2, 0.8), 0, z + r.f(0.2, 0.8), g => g.box(r.f(0.12, 0.3), r.f(0.08, 0.18), r.f(0.12, 0.3), '#4c4338', { j: 0.3 }), r.f(0, 3));
      break;
    case 'cihlak': {
      // cihly na ležato, vyšlapané doprostřed
      const o = (x + z) & 1;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          const a = i / 4,
            q = j / 2;
          if (o) plocha(g, x + a + 0.008, z + q + 0.008, x + a + 0.242, z + q + 0.492, r.pick(['#5d4236', '#543b31', '#664a3c', '#4b382f']), 0.12);
          else plocha(g, x + q + 0.008, z + a + 0.008, x + q + 0.492, z + a + 0.242, r.pick(['#5d4236', '#543b31', '#664a3c', '#4b382f']), 0.12);
        }
      break;
    }
    case 'vapenec':
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          plocha(g, x + i / 2, z + j / 2, x + (i + 1) / 2, z + (j + 1) / 2, r.pick(['#8d7b59', '#83724f', '#978563', '#7a6a4a']), 0.13);
      // stopy po pile
      if (r.ch(0.4))
        for (let i = 0; i < 3; i++) {
          const a = z + 0.2 + i * 0.22;
          g.quad([x + 0.05, 0.003, a + 0.02], [x + 0.95, 0.003, a + 0.03], [x + 0.95, 0.003, a], [x + 0.05, 0.003, a], '#5f5138');
        }
      break;
    case 'solna':
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          g.quad(
            [x + i / 2, 0, z + (j + 1) / 2],
            [x + (i + 1) / 2, 0, z + (j + 1) / 2],
            [x + (i + 1) / 2, 0, z + j / 2],
            [x + i / 2, 0, z + j / 2],
            r.pick(['#a79a94', '#9a8c88', '#b3a7a0', '#8f7f7d']),
            { j: 0.12, e: -0.28 }
          );
      break;
    case 'ledova':
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          g.quad(
            [x + i / 2, 0, z + (j + 1) / 2],
            [x + (i + 1) / 2, 0, z + (j + 1) / 2],
            [x + (i + 1) / 2, 0, z + j / 2],
            [x + i / 2, 0, z + j / 2],
            r.pick(['#4d6b7c', '#587a8d', '#425e70', '#66899b']),
            { j: 0.1, e: -0.6 }
          );
      // praskliny
      if (r.ch(0.3)) {
        const a = r.f(0, 0.4);
        g.quad([x + a, 0.004, z + 1], [x + a + 0.02, 0.004, z + 1], [x + a + 0.42, 0.004, z], [x + a + 0.4, 0.004, z], '#b8d6e2');
      }
      break;
    case 'rost':
      plocha(g, x, z, x + 1, z + 1, '#2f2b28', 0.08);
      for (let i = 0; i < 6; i++) {
        const a = z + i / 6;
        g.quad([x, 0.012, a + 0.05], [x + 1, 0.012, a + 0.05], [x + 1, 0.012, a], [x, 0.012, a], '#6b6257', { e: -0.35, j: 0.08 });
      }
      for (const a of [0, 0.5])
        g.quad([x + a, 0.016, z + 1], [x + a + 0.04, 0.016, z + 1], [x + a + 0.04, 0.016, z], [x + a, 0.016, z], '#7a7064', { e: -0.35 });
      break;
    case 'kocky':
      // kočičí hlavy, každá jinak ošlapaná
      plocha(g, x, z, x + 1, z + 1, '#2c2823', 0.05, -0.01);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const a = x + i / 4 + 0.012,
            q = z + j / 4 + 0.012 + (i & 1 ? 0.06 : 0),
            h = r.f(0.004, 0.026);
          g.quad(
            [a, h, Math.min(z + 1, q + 0.225)],
            [a + 0.226, h, Math.min(z + 1, q + 0.225)],
            [a + 0.226, h, q],
            [a, h, q],
            r.pick(['#5e574c', '#6a6256', '#544d44', '#716859']),
            { j: 0.12, e: -0.12 }
          );
        }
      break;
    case 'tyrkys':
      // osmihranné dlaždice s modrou hvězdou
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const a = x + i / 2,
            q = z + j / 2,
            c = (i + j + x + z) & 1;
          g.quad(
            [a + 0.006, 0, q + 0.494],
            [a + 0.494, 0, q + 0.494],
            [a + 0.494, 0, q + 0.006],
            [a + 0.006, 0, q + 0.006],
            c ? '#3f8f90' : '#c9bfa2',
            { j: 0.09, e: -0.4 }
          );
          g.quad(
            [a + 0.1, 0.003, q + 0.25],
            [a + 0.25, 0.003, q + 0.4],
            [a + 0.4, 0.003, q + 0.25],
            [a + 0.25, 0.003, q + 0.1],
            c ? '#e0d6b8' : '#1f5f74',
            { j: 0.08, e: -0.4 }
          );
        }
      break;
    case 'beton':
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) plocha(g, x + i / 2, z + j / 2, x + (i + 1) / 2, z + (j + 1) / 2, '#6e6b62', 0.07);
      if (r.ch(0.07)) skvrna(g, x + r.f(0.35, 0.65), z + r.f(0.35, 0.65), r.f(0.22, 0.42), '#57534a', r, 0.004);
      break;
    case 'strecha': {
      // pásy lepenky, přeplátované spáry, záplaty z asfaltu a v zimě navátý sníh
      plocha(g, x, z, x + 1, z + 1, '#54585a', 0.05);
      plocha(g, x + 0.94, z, x + 1, z + 1, '#3a3d3f', 0.05, 0.004);
      if ((x * 7 + z * 3) % 11 === 0) plocha(g, x, z + 0.95, x + 0.94, z + 1, '#404446', 0.05, 0.004);
      if (r.ch(0.09)) skvrna(g, x + r.f(0.3, 0.7), z + r.f(0.3, 0.7), r.f(0.3, 0.7), '#43474a', r, 0.006);
      const s = Math.sin(x * 0.71 + z * 0.33) + Math.sin(z * 0.93 - x * 0.21 + 1.3) + Math.sin(x * 0.27 - z * 0.52 + 4) * 0.7;
      if (SEZ.snih > 0.3 && s > 0.75) skvrna(g, x + 0.5, z + 0.5, 0.42 + Math.min(0.5, (s - 0.75) * 0.55), '#c3ced8', r, 0.014 + s * 0.004);
      break;
    }
    default:
      for (let i = 0; i < 4; i++) {
        const a = i / 4;
        plocha(g, x + a, z, x + a + 0.25, z + (i & 1 ? 0.5 : 1), r.pick(['#7a5a38', '#70512f', '#84633f', '#694a2b']), 0.09);
        if (i & 1) plocha(g, x + a, z + 0.5, x + a + 0.25, z + 1, r.pick(['#7a5a38', '#70512f', '#84633f']), 0.09);
      }
  }
}
/** Líc stěny od a do b (v metru zdi), y0 až y1. */
export function stena(Q: Q4, g: GB, s: Stena, c: string | undefined, a: number, b: number, y0: number, y1: number, zf: number, r: Rng) {
  const pas = (p: number, q: number, st: number, f: (i: number, u: number, v: number, y: number, Y: number) => void) => {
    const A = Math.max(p, y0),
      B = Math.min(q, y1);
    if (B <= A) return;
    const n = Math.max(1, Math.round((b - a) / st));
    for (let i = 0; i < n; i++) f(i, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, A, B);
  };
  switch (s) {
    case 'kachle':
      for (let k = 0; k < 5; k++)
        pas(k * 0.32, (k + 1) * 0.32 - 0.012, 0.32, (i, u, v, p, q) =>
          Q(g, u + 0.006, p, v - 0.006, q, zf, (i * 3 + k) % 7 === 3 ? '#6f8f9a' : '#9aa09a', undefined, 0.09)
        );
      pas(1.6, 9, 0.5, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, '#8b8a7e'));
      break;
    case 'prkna':
      pas(0, 9, 0.17, (i, u, v, p, q) =>
        Q(g, u + 0.004, p, v - 0.004, q, zf, ['#6b4c30', '#5f432a', '#755537', '#664a30'][(i + Math.floor(a * 7)) & 3], [0.75, 0.75, 1, 1], 0.08)
      );
      pas(1.02, 1.1, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.02, '#4a3320'));
      break;
    case 'srub':
      for (let k = 0; k < 11; k++)
        pas(k * 0.25, (k + 1) * 0.25 - 0.02, 1, (_i, u, v, p, q) =>
          Q(g, u, p, v, q, zf + 0.02, k & 1 ? '#6f5236' : '#7c5d3d', [0.7, 0.7, 1.1, 1.1], 0.1)
        );
      break;
    case 'cihla':
      for (let k = 0; k < 12; k++)
        pas(k * 0.22, (k + 1) * 0.22 - 0.018, 0.34, (_i, u, v, p, q) =>
          Q(g, u + (k & 1 ? 0.02 : 0.005), p, v - 0.012, q, zf, r.pick(['#7a4734', '#6d3f2f', '#85503b', '#73453a']), [0.85, 0.85, 1, 1], 0.12)
        );
      break;
    case 'klenba':
      // cihelný tunel: nahoře se zeď stáčí do klenby, dole je mokrá a zelená
      for (let k = 0; k < 15; k++) {
        const kl = (y: number) => zf + (y > 1.45 ? 0.62 * (1 - Math.sqrt(Math.max(0, 1 - ((y - 1.45) / 1.25) ** 2))) : 0);
        pas(k * 0.176, (k + 1) * 0.176 - 0.012, 0.334, (_i, u, v, p, q) => {
          const s = k & 1 ? 0.09 : 0,
            c = k < 2 ? r.pick(['#3f4a35', '#4a4a36', '#56493a']) : r.pick(['#6e4636', '#61402f', '#7a4e3b', '#5a3a2e', '#6a4a3c']);
          g.quad(
            [u + 0.005 + s, p, kl(p)],
            [Math.min(b, v - 0.007 + s), p, kl(p)],
            [Math.min(b, v - 0.007 + s), q, kl(q)],
            [u + 0.005 + s, q, kl(q)],
            c,
            { j: 0.13, e: k < 3 ? -0.3 : 0 }
          );
        });
      }
      pas(0, 9, 1, (_i, u, v, p, q) => Q(g, u, p, v, Math.min(q, 1.5), zf - 0.012, '#2a211b'));
      break;
    case 'goticka':
      // lomový kámen, nahoře cihelný oblouk
      for (let k = 0; k < 8; k++)
        pas(k * 0.23, (k + 1) * 0.23 - 0.02, 0.38, (_i, u, v, p, q) =>
          Q(
            g,
            u + r.f(0, 0.02),
            p,
            v - r.f(0.008, 0.03),
            q,
            zf + r.f(0, 0.035),
            r.pick(['#6d6558', '#5f584c', '#7a7163', '#544e44']),
            [0.78, 0.78, 1, 1],
            0.15
          )
        );
      for (let k = 0; k < 5; k++) {
        const o = (y: number) => zf + 0.5 * ((y - 1.84) / 0.8) ** 2;
        pas(1.84 + k * 0.16, 1.84 + (k + 1) * 0.16 - 0.012, 0.25, (_i, u, v, p, q) =>
          g.quad([u + 0.005, p, o(p)], [v - 0.005, p, o(p)], [v - 0.005, q, o(q)], [u + 0.005, q, o(q)], r.pick(['#7c5240', '#6e4838', '#87594a']), {
            j: 0.12
          })
        );
      }
      pas(0, 9, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf - 0.012, '#2c2822'));
      break;
    case 'trubky':
      // betonová stěna, po které vedou trubky v izolaci
      pas(0, 9, 1, (_i, u, v, p, q) => Q(g, u + 0.005, p, v - 0.005, q, zf, r.pick(['#5b544b', '#544d45', '#635b51']), [0.7, 0.7, 0.95, 0.95], 0.08));
      if (y1 - y0 > 2)
        for (const [h, R, c] of [
          [2.12, 0.15, '#8a8172'],
          [1.72, 0.11, '#7d4a35']
        ] as [number, number, string][]) {
          for (let i = 0; i < 6; i++) {
            const A = (i / 6) * 6.283,
              B = ((i + 1) / 6) * 6.283,
              zc = zf + R + 0.05;
            g.quad(
              [a, h + Math.sin(A) * R, zc + Math.cos(A) * R],
              [b, h + Math.sin(A) * R, zc + Math.cos(A) * R],
              [b, h + Math.sin(B) * R, zc + Math.cos(B) * R],
              [a, h + Math.sin(B) * R, zc + Math.cos(B) * R],
              c,
              { j: 0.05 }
            );
          }
          if (r.ch(0.4)) {
            const m = r.f(a + 0.2, b - 0.2);
            Q(g, m - 0.05, h - R - 0.02, m + 0.05, h + R + 0.02, zf + 2 * R + 0.07, '#4a4038');
          }
        }
      break;
    case 'kamen':
      for (let k = 0; k < 7; k++)
        pas(k * 0.38, (k + 1) * 0.38 - 0.03, 0.55, (_i, u, v, p, q) =>
          Q(g, u + 0.012, p, v - 0.012, q, zf + r.f(0, 0.03), r.pick(['#746c5c', '#675f51', '#7f7665']), [0.8, 0.8, 1, 1], 0.14)
        );
      break;
    case 'mramor':
      pas(0, 1.3, 0.5, (i, u, v, p, q) => Q(g, u + 0.006, p, v - 0.006, q, zf, i & 1 ? '#6f5a4c' : '#7a6454', [0.85, 0.85, 1, 1], 0.05));
      pas(1.3, 1.36, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.012, '#b08f4a', undefined, 0.03));
      pas(1.36, 9, 0.5, (_i, u, v, p, q) => Q(g, u + 0.004, p, v - 0.004, q, zf, c ?? '#a39a86', undefined, 0.05));
      break;
    case 'mozaika':
      pas(0, 0.5, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, '#5a5348', [0.8, 0.8, 1, 1]));
      for (let k = 0; k < 9; k++)
        pas(0.5 + k * 0.24, 0.5 + (k + 1) * 0.24 - 0.012, 0.25, (i, u, v, p, q) => {
          const t = Math.round((a + i * 0.25) * 4),
            d = Math.abs(((t + 40) % 8) - 4) + Math.abs(k - 4);
          Q(g, u + 0.006, p, v - 0.006, q, zf, d < 2 ? '#d2a94c' : d === 3 ? '#e4dcc4' : (c ?? '#2f7f8a'), undefined, 0.13);
        });
      break;
    case 'plech':
      pas(0, 9, 0.5, (_i, u, v, p, q) => Q(g, u + 0.008, p, v - 0.008, q, zf, c ?? '#59636a', [0.8, 0.8, 1, 1], 0.06));
      for (const h of [0.6, 1.9]) pas(h, h + 0.05, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.02, '#3c4448'));
      break;
    case 'plst':
      pas(0, 9, 0.5, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, '#c9bfa6', [0.8, 0.8, 1, 1], 0.05));
      for (const h of [0.35, 1.5])
        pas(h, h + 0.2, 0.25, (i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.012, i & 1 ? '#a03a2a' : '#c78a2f', undefined, 0.06));
      // skládací dřevěná mříž, která plsť nese
      for (let i = 0; i < Math.round((b - a) / 0.25); i++)
        for (const s of [0, 1])
          for (let k = 0; k < 4; k++) {
            const u = a + i * 0.25,
              h0 = 0.58 + k * 0.225,
              h1 = h0 + 0.225,
              [A, B] = (k & 1) === s ? [u, u + 0.25] : [u + 0.25, u];
            if (h0 < y0 || h1 > y1) continue;
            g.quad(
              [A - 0.014, h0, zf + 0.02],
              [A + 0.014, h0, zf + 0.02],
              [B + 0.014, h1, zf + 0.02],
              [B - 0.014, h1, zf + 0.02],
              s ? '#8a4a30' : '#7a3f2a',
              { j: 0.05 }
            );
          }
      break;
    case 'omitka':
      pas(0, 0.5, 0.5, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, '#6f6552', [0.8, 0.8, 1, 1], 0.05));
      pas(0.5, 9, 0.5, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, c ?? '#b5a98e', [0.95, 0.95, 1, 1], 0.05));
      break;
    case 'beton':
      pas(0, 9, 1, (_i, u, v, p, q) => Q(g, u + 0.006, p, v - 0.006, q, zf, '#75726a', [0.75, 0.75, 1, 1], 0.06));
      pas(1.28, 1.32, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.004, '#5b5850'));
      break;
    default: {
      const k = c ?? '#647a5c';
      pas(0, 1.45, 0.5, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, k, [0.72, 0.72, 1, 1], 0.05));
      pas(1.45, 1.5, 1, (_i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.004, '#3f4a3e'));
      pas(1.5, 9, 0.5, (_i, u, v, p, q) => Q(g, u, p, v, q, zf, '#a09c8c', [0.95, 0.95, 0.85, 0.85], 0.05));
    }
  }
}
/** Hrubá skála jedné buňky. Vrcholy se posouvají podle místa v mapě, ne podle buňky: sousední kusy na sebe navazují beze spár. */
export function kusSkaly(g: GB, x: number, z: number, h: number, r: Rng, jih = true, vychod = true, skala?: string[]) {
  const c = () => r.pick(skala || ['#4a4136', '#3f372d', '#544a3d', '#383129']),
    sum = (a: number, b: number, k: number, q: number) => {
      const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7 + q * 53.9) * 43758.5453;
      return s - Math.floor(s);
    },
    n = h > 1 ? 4 : 2,
    // spáry po výšce nejsou vodorovné, hrana nahoře se vlní
    V = (a: number, b: number, k: number): [number, number, number] => [
      a + (sum(a, b, k, 1) - 0.62) * 0.2,
      k === 0 ? 0 : k === n ? h + (sum(a, b, 9, 3) - 0.5) * (h > 1 ? 0.32 : 0.1) : (h * (k + (sum(a, b, k, 3) - 0.5) * 0.55)) / n,
      b + (sum(a, b, k, 2) - 0.62) * 0.2
    ],
    P = (a: [number, number, number], b: [number, number, number], d: [number, number, number], e: [number, number, number]) => {
      const q = c();
      g.tri(a, b, d, q, { j: 0.16 });
      g.tri(a, d, e, q, { j: 0.16 });
    };
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < n; k++) {
      if (jih) P(V(x + i / 2, z + 1, k), V(x + (i + 1) / 2, z + 1, k), V(x + (i + 1) / 2, z + 1, k + 1), V(x + i / 2, z + 1, k + 1));
      if (vychod) P(V(x + 1, z + 1 - i / 2, k), V(x + 1, z + 0.5 - i / 2, k), V(x + 1, z + 0.5 - i / 2, k + 1), V(x + 1, z + 1 - i / 2, k + 1));
    }
  for (const [a, b] of [
    [0, 0],
    [0.5, 0],
    [0, 0.5],
    [0.5, 0.5]
  ])
    g.quad(V(x + a, z + b + 0.5, n), V(x + a + 0.5, z + b + 0.5, n), V(x + a + 0.5, z + b, n), V(x + a, z + b, n), '#16130f', { j: 0.3 });
}
/** Tapety podle kraje; bez kraje platí původní. */
export const TAPETY: Record<string, [string, string, string][]> = {
  asie: [
    ['#a8885a', '#9c7d50', '#2f7f8a'],
    ['#b09468', '#a4885c', '#8a3a2a']
  ],
  kavkaz: [
    ['#8a5a44', '#7e503c', '#c09a5a'],
    ['#7a6a4a', '#6f6042', '#9a3a2f']
  ],
  kazach: [
    ['#7f8a86', '#737e7a', '#c08a3a'],
    ['#9a8558', '#8e794e', '#2f7f7a']
  ],
  jakut: [
    ['#5f7a90', '#546e84', '#c7d3da'],
    ['#7a8a8f', '#6e7e83', '#b0593f']
  ],
  pobalti: [
    ['#6f7f6a', '#64745f', '#c9bfa0'],
    ['#7d7466', '#72695c', '#4a5f7a']
  ],
  ukraj: [
    ['#b5a888', '#a99c7c', '#a03a2f'],
    ['#8a9070', '#7f8566', '#c78a3a']
  ],
  jih: [
    ['#a88f78', '#9c846e', '#6a7a5a'],
    ['#8fa09a', '#84958f', '#c09a6a']
  ],
  dalny: [
    ['#6a8494', '#5f7988', '#cfc7b0'],
    ['#7c7f6a', '#70735f', '#4a6a80']
  ]
};

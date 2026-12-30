// Stavebnice čtrnácti krajů: z čeho se staví, co tam roste, co leží na ulici a které čtvrti kraj má.
import type { Stavebnice } from './ctvrte';
import type { Biome } from './ground';
import { sezona } from './sezona';
/** Okolí za hranou mapy: co je vidět na obzoru. */
export type Obzor = 'tajga' | 'brizy' | 'les' | 'step' | 'pole' | 'poust' | 'hory' | 'tundra' | 'bazina' | 'mesto';
export interface KrajStav extends Stavebnice {
  /** barva země: suchá tráva, světlejší tráva, hlína; a v létě */ zem: [string, string, string, string, string];
  obzor: Obzor[];
}
const S = (o: Partial<KrajStav> & Pick<KrajStav, 'byt' | 'rady' | 'strom' | 'musi' | 'ctvrti' | 'zem' | 'obzor'>): KrajStav => ({
  chalupy: 'chalupa',
  drob: [
    ['popelnice', 3],
    ['pneu', 2],
    ['sut', 3],
    ['bedna', 1]
  ],
  ulice: ['zigulik', 'vrak', 'zigulik', 'autobus'],
  pomnik: ['socha', 'socha', 'pomnik_delnik'],
  lampa: 'lampa_ulice',
  plot: 'plot_latkovy',
  plotV: 'plot',
  haldy: ['halda_srot', 'halda_uhli', 'halda_ruina'],
  voda: 0.15,
  ...o
});
export const STAV: Record<string, KrajStav> = {
  sever: S({
    byt: { p5: 45, stalinka: 20, drevak: 22, p9: 13 },
    rady: ['p5', 'drevak'],
    strom: [
      ['smrk', 3],
      ['briza', 2]
    ],
    drob: [
      ['sudy_nafty', 2],
      ['sane_naklad', 3],
      ['sut', 2],
      ['pneu', 2],
      ['popelnice', 2]
    ],
    ulice: ['vrak', 'autobus', 'zigulik', 'sane_naklad', 'traktor'],
    pomnik: ['pomnik_delnik', 'socha', 'mozaika_zed'],
    haldy: ['halda_uhli', 'halda_uhli', 'halda_srot'],
    musi: ['dulni'],
    ctvrti: {
      nemocnicni: 10,
      skolni: 12,
      tovarni: 9,
      nadrazni: 14,
      vojenska: 10,
      zricenina: 10,
      garaze: 9,
      kostelni: 6,
      vezenska: 9,
      chalupy: 7,
      park: 5
    },
    voda: 0.25,
    zem: ['#4a4c42', '#5c5a48', '#4c443a', '#56603c', '#737046'],
    obzor: ['tundra', 'tajga']
  }),
  stred: S({
    byt: { p9: 30, stalinka: 30, p5: 22, vez: 18 },
    rady: ['stalinka', 'p5'],
    strom: [
      ['topol', 3],
      ['briza', 3],
      ['smrk', 1]
    ],
    ulice: ['zigulik', 'vrak', 'autobus', 'trolejbus', 'zigulik'],
    pomnik: ['pomnik_raketa', 'socha', 'pomnik_tank', 'mozaika_zed'],
    // zbrojíři a samovary: bez továrny není v Tule ani v Kaluze město městem
    musi: ['tovarni'],
    ctvrti: {
      krater_ct: 10,
      kostelni: 13,
      vedecka: 10,
      nemocnicni: 10,
      skolni: 10,
      vojenska: 8,
      zricenina: 11,
      park: 9,
      nadrazni: 9,
      vezaky: 7,
      garaze: 9,
      chalupy: 9
    },
    voda: 0.2,
    zem: ['#4d4a34', '#6a6040', '#5a4a38', '#4f6233', '#72783f'],
    obzor: ['mesto', 'brizy', 'les']
  }),
  moskva: S({
    byt: { stalinka: 45, p9: 24, vez: 21, p5: 10 },
    rady: ['stalinka'],
    strom: [
      ['topol', 4],
      ['briza', 1]
    ],
    ulice: ['trolejbus', 'vrak', 'autobus', 'trolejbus', 'zigulik'],
    pomnik: ['pomnik_raketa', 'socha', 'mozaika_zed'],
    musi: ['metro_ct'],
    ctvrti: { krater_ct: 12, kostelni: 6, vedecka: 12, nemocnicni: 10, skolni: 10, tovarni: 8, zricenina: 14, park: 9, nadrazni: 8, vezaky: 12 },
    voda: 0.2,
    zem: ['#45433a', '#5d5847', '#4c443a', '#48562f', '#686c42'],
    obzor: ['mesto']
  }),
  povolzi: S({
    byt: { p5: 32, p9: 28, stalinka: 18, mestan: 12, drevak: 10 },
    rady: ['mestan', 'p5', 'drevak'],
    strom: [
      ['topol', 3],
      ['vrba', 2],
      ['briza', 1]
    ],
    drob: [
      ['lodka', 2],
      ['popelnice', 2],
      ['pneu', 2],
      ['sut', 3],
      ['pytle_obili', 2]
    ],
    ulice: ['zigulik', 'vrak', 'traktor', 'autobus', 'tramvaj'],
    pomnik: ['socha', 'pomnik_tank', 'mozaika_zed'],
    musi: ['pristav'],
    ctvrti: {
      obilna: 14,
      tovarni: 14,
      zricenina: 10,
      nadrazni: 10,
      chalupy: 10,
      skolni: 8,
      nemocnicni: 8,
      kostelni: 8,
      bazarova: 8,
      park: 6,
      garaze: 6,
      stare_mesto: 7
    },
    voda: 0.9,
    zem: ['#5a5238', '#796b44', '#6a543c', '#656f3a', '#918548'],
    obzor: ['step', 'pole']
  }),
  ural: S({
    byt: { stalinka: 32, p5: 34, p9: 26, drevak: 8 },
    rady: ['stalinka', 'p5'],
    strom: [
      ['smrk', 3],
      ['briza', 2],
      ['topol', 1]
    ],
    drob: [
      ['ingoty', 2],
      ['pneu', 2],
      ['sut', 3],
      ['trubka', 2],
      ['popelnice', 2]
    ],
    ulice: ['vrak', 'zigulik', 'autobus', 'tramvaj', 'bmp'],
    pomnik: ['pomnik_delnik', 'pomnik_tank', 'socha'],
    haldy: ['halda_srot', 'halda_srot', 'halda_uhli'],
    musi: ['hutni'],
    ctvrti: {
      vojenska: 14,
      tovarni: 14,
      dulni: 9,
      zricenina: 9,
      skolni: 8,
      nemocnicni: 8,
      garaze: 10,
      nadrazni: 9,
      vedecka: 8,
      vezenska: 6,
      park: 5
    },
    voda: 0.15,
    zem: ['#46463a', '#5c5848', '#4a3f36', '#4c5a36', '#687044'],
    obzor: ['hory', 'tajga']
  }),
  zsibir: S({
    byt: { p5: 34, p9: 38, drevak: 22, vez: 6 },
    rady: ['p5', 'drevak'],
    strom: [
      ['smrk', 3],
      ['briza', 3]
    ],
    drob: [
      ['sudy_ropy', 3],
      ['trubka', 3],
      ['pneu', 3],
      ['sudy_nafty', 1],
      ['sut', 2]
    ],
    ulice: ['vrak', 'autobus', 'traktor', 'zigulik', 'cisterna'],
    haldy: ['halda_srot', 'halda_uhli', 'halda_srot'],
    musi: ['ropna'],
    ctvrti: {
      pily: 10,
      garaze: 12,
      tovarni: 12,
      skolni: 9,
      nemocnicni: 8,
      nadrazni: 9,
      dulni: 7,
      vojenska: 8,
      chalupy: 8,
      zricenina: 7,
      park: 5,
      vedecka: 7
    },
    voda: 0.3,
    zem: ['#3f4636', '#5a5a3c', '#3a3228', '#46552f', '#66703a'],
    obzor: ['bazina', 'tajga']
  }),
  vsibir: S({
    byt: { p5: 42, drevak: 38, p9: 20 },
    rady: ['drevak', 'p5'],
    strom: [
      ['smrk', 5],
      ['borovice', 2],
      ['briza', 1]
    ],
    drob: [
      ['klady', 3],
      ['parez', 3],
      ['pneu', 1],
      ['sut', 1],
      ['bedna', 1]
    ],
    ulice: ['vrak', 'zigulik', 'traktor', 'klady', 'autobus'],
    haldy: ['halda_srot', 'halda_uhli'],
    musi: ['pily'],
    ctvrti: {
      hraze: 16,
      chalupy: 14,
      tovarni: 9,
      nadrazni: 10,
      skolni: 8,
      nemocnicni: 8,
      vojenska: 8,
      garaze: 8,
      vezenska: 8,
      dulni: 7,
      park: 5,
      kostelni: 6
    },
    voda: 0.3,
    zem: ['#3f4634', '#5a5840', '#5a4632', '#44542f', '#647040'],
    obzor: ['tajga', 'hory']
  }),
  jakut: S({
    byt: { p5: 72, drevak: 28 },
    rady: ['p5', 'drevak'],
    strom: [['smrk', 1]],
    drob: [
      ['ledove_bloky', 3],
      ['sane_naklad', 2],
      ['sudy_nafty', 2],
      ['pneu', 1],
      ['sut', 1]
    ],
    ulice: ['vrak', 'zigulik', 'sobi_sane', 'autobus'],
    pomnik: ['kly', 'socha'],
    haldy: ['halda_uhli', 'halda_srot'],
    musi: ['ledova'],
    ctvrti: {
      skolni: 11,
      nemocnicni: 9,
      dulni: 14,
      pristav: 7,
      garaze: 12,
      chalupy: 12,
      vedecka: 9,
      kostelni: 5,
      vojenska: 7,
      tovarni: 7,
      zricenina: 6
    },
    voda: 0.15,
    zem: ['#54564c', '#6a6656', '#564c42', '#5a6442', '#787850'],
    obzor: ['tundra', 'tajga']
  }),
  dalny: S({
    byt: { p5: 36, p9: 34, vez: 18, drevak: 12 },
    rady: ['p5', 'drevak'],
    strom: [
      ['briza', 2],
      ['smrk', 2],
      ['borovice', 1]
    ],
    drob: [
      ['site', 2],
      ['bedna', 3],
      ['sudy_nafty', 2],
      ['lodka', 1],
      ['pneu', 2]
    ],
    ulice: ['zigulik', 'vrak', 'kontejnery', 'autobus', 'bmp'],
    pomnik: ['pomnik_tank', 'socha', 'mozaika_zed'],
    musi: ['pristav'],
    ctvrti: { bazarova: 14, vojenska: 15, garaze: 9, tovarni: 9, nadrazni: 10, vezaky: 10, skolni: 7, nemocnicni: 7, park: 5, pily: 6, zricenina: 8 },
    voda: 1,
    more: true,
    zem: ['#47503e', '#66644a', '#4c443c', '#466038', '#6a7646'],
    obzor: ['hory', 'les']
  }),
  jih: S({
    byt: { p5: 36, p9: 24, mestan: 24, stalinka: 16 },
    rady: ['mestan', 'p5'],
    strom: [
      ['cypris', 3],
      ['topol', 2],
      ['palma_venku', 1],
      ['moruse', 1]
    ],
    ulice: ['zigulik', 'vrak', 'traktor', 'autobus', 'zigulik'],
    pomnik: ['socha', 'kasna', 'mozaika_zed'],
    haldy: ['halda_srot', 'halda_ruina'],
    musi: ['obilna'],
    ctvrti: {
      lazenska: 16,
      bazarova: 13,
      chalupy: 13,
      tovarni: 8,
      nadrazni: 9,
      vezenska: 6,
      garaze: 9,
      park: 8,
      skolni: 7,
      nemocnicni: 7,
      pristav: 6,
      zricenina: 8,
      kostelni: 7
    },
    voda: 0.45,
    more: true,
    zem: ['#6b6040', '#847049', '#7a6244', '#766f41', '#948351'],
    obzor: ['step', 'pole']
  }),
  ukraj: S({
    byt: { p9: 34, p5: 32, vez: 20, stalinka: 14 },
    rady: ['p5', 'stalinka'],
    strom: [
      ['topol', 3],
      ['jablon', 2],
      ['vrba', 1]
    ],
    drob: [
      ['pytle_obili', 2],
      ['cedule_zareni', 2],
      ['popelnice', 2],
      ['pneu', 2],
      ['sut', 2]
    ],
    ulice: ['zigulik', 'vrak', 'trolejbus', 'traktor', 'bmp'],
    pomnik: ['mozaika_zed', 'socha', 'pomnik_raketa'],
    plot: 'plot_proutek',
    haldy: ['halda_uhli', 'halda_srot', 'halda_uhli'],
    musi: ['obilna'],
    ctvrti: {
      zona: 16,
      chalupy: 12,
      dulni: 9,
      tovarni: 9,
      hutni: 7,
      vedecka: 7,
      nemocnicni: 8,
      skolni: 8,
      park: 9,
      vezaky: 9,
      nadrazni: 8,
      kostelni: 8,
      zricenina: 9
    },
    voda: 0.35,
    zem: ['#57502f', '#787040', '#33291f', '#5c6c30', '#948c42'],
    obzor: ['pole', 'les']
  }),
  pobalti: S({
    byt: { mestan: 40, p5: 34, p9: 26 },
    rady: ['mestan', 'p5'],
    strom: [
      ['borovice', 3],
      ['briza', 3],
      ['smrk', 1]
    ],
    drob: [
      ['raselina', 3],
      ['drevnik', 2],
      ['popelnice', 2],
      ['bedna', 1],
      ['sut', 1]
    ],
    ulice: ['zigulik', 'vuz', 'vrak', 'trolejbus'],
    pomnik: ['kasna', 'pomnik_tank', 'hodiny_ulice'],
    lampa: 'lucerna',
    haldy: ['halda_srot', 'halda_ruina'],
    musi: ['stare_mesto'],
    ctvrti: {
      kostelni: 16,
      vedecka: 12,
      lazenska: 9,
      chalupy: 13,
      pily: 8,
      tovarni: 8,
      bazarova: 8,
      park: 9,
      skolni: 7,
      nemocnicni: 7,
      vojenska: 8,
      nadrazni: 8,
      zricenina: 5
    },
    voda: 0.4,
    zem: ['#465038', '#5e6442', '#4c4234', '#48602f', '#6a783f'],
    obzor: ['les', 'bazina']
  }),
  kavkaz: S({
    byt: { p5: 34, mestan: 30, p9: 20, vez: 16 },
    rady: ['mestan', 'p5'],
    strom: [
      ['cypris', 3],
      ['moruse', 2],
      ['vinice', 2],
      ['jablon', 1]
    ],
    drob: [
      ['sudy_vino', 3],
      ['zidka_kamen', 3],
      ['bedna', 1],
      ['pneu', 1],
      ['kamen_velky', 2]
    ],
    ulice: ['zigulik', 'zigulik', 'vuz', 'vrak', 'autobus'],
    pomnik: ['kasna', 'socha', 'mozaika_zed'],
    lampa: 'lucerna',
    plot: 'zidka_kamen',
    haldy: ['halda_srot', 'halda_ruina'],
    musi: ['horska'],
    ctvrti: {
      bazarova: 14,
      kostelni: 13,
      stare_mesto: 9,
      lazenska: 10,
      chalupy: 9,
      ropna: 6,
      tovarni: 6,
      park: 7,
      skolni: 6,
      nemocnicni: 6,
      zricenina: 9,
      vojenska: 6
    },
    voda: 0.3,
    zem: ['#5a5c38', '#7c7046', '#7a5a40', '#58682f', '#8c8a48'],
    obzor: ['hory', 'hory']
  }),
  kazach: S({
    byt: { p5: 58, p9: 26, stalinka: 16 },
    rady: ['p5', 'stalinka'],
    chalupy: 'jurta',
    strom: [
      ['saxaul', 3],
      ['topol', 1]
    ],
    drob: [
      ['stoh', 2],
      ['pneu', 2],
      ['sut', 2],
      ['kamen_velky', 1],
      ['sudy_voda', 1]
    ],
    ulice: ['vrak', 'traktor', 'zigulik', 'autobus', 'velbloud'],
    pomnik: ['pomnik_raketa', 'socha', 'mozaika_zed'],
    plot: 'zed_hlina',
    haldy: ['halda_srot', 'halda_uhli', 'halda_srot'],
    musi: ['kosmicka'],
    ctvrti: {
      obilna: 15,
      dulni: 12,
      chalupy: 14,
      tovarni: 8,
      hutni: 7,
      vojenska: 9,
      bazarova: 9,
      nadrazni: 9,
      vezenska: 7,
      skolni: 6,
      nemocnicni: 6,
      zricenina: 6
    },
    voda: 0.08,
    zem: ['#8a7c50', '#9c8b5e', '#8a7250', '#7f7f4d', '#958858'],
    obzor: ['step', 'step']
  }),
  asie: S({
    byt: { p5: 52, p9: 32, stalinka: 16 },
    rady: ['p5', 'p5'],
    strom: [
      ['moruse', 3],
      ['topol', 2],
      ['saxaul', 2]
    ],
    drob: [
      ['dzbany', 3],
      ['sudy_voda', 2],
      ['koberce', 1],
      ['pneu', 1],
      ['pytle_bavlny', 2]
    ],
    ulice: ['zigulik', 'vuz', 'velbloud', 'vrak', 'autobus'],
    pomnik: ['kasna', 'socha', 'minaret'],
    lampa: 'lucerna',
    plot: 'zed_hlina',
    haldy: ['halda_srot', 'halda_ruina'],
    musi: ['medresova', 'bazarova'],
    ctvrti: {
      chalupy: 15,
      park: 7,
      tovarni: 8,
      stare_mesto: 5,
      nadrazni: 9,
      vojenska: 8,
      skolni: 7,
      nemocnicni: 7,
      lazenska: 7,
      ropna: 6,
      zricenina: 6,
      garaze: 5
    },
    voda: 0.12,
    zem: ['#9a8258', '#a58c64', '#9a7850', '#898351', '#958859'],
    obzor: ['poust', 'hory']
  })
};
const smes = (a: string, b: string, t: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    '#' +
    [0, 1, 2]
      .map(i =>
        Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};
/** Barva země a sníh podle kraje a ročního období. */
export function zeme(kraj: string, obd: number): Biome {
  const z = (STAV[kraj] || STAV.stred).zem,
    s = sezona(kraj, obd),
    t = obd === 2 ? 1 : obd === 1 ? 0.55 : obd === 3 ? 0.25 : 0;
  return { grass: smes(z[0], z[3], t), grass2: smes(z[1], z[4], t), dirt: z[2], snow: s.snih };
}

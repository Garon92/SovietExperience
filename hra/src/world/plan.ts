// Půdorysy domů z písmenkových map. Jeden znak = 1 m². Velké písmeno = byt 1, malé = byt 2, číslice = společné.
// Řádek 0 je zadní stěna, poslední řádek průčelí se vchodem.
import { Rng } from '../core/rng';
import type { RTP } from '../data/podzemi';
import { RTP_CS } from '../data/podzemi';
export type RT =
  | RTP
  | 'obyvak'
  | 'loznice'
  | 'detsky'
  | 'kuchyn'
  | 'koupelna'
  | 'predsin'
  | 'schody'
  | 'garsonka'
  | 'trida'
  | 'chodba'
  | 'obchod'
  | 'sklad'
  | 'kancelar'
  | 'ordinace'
  | 'cekarna'
  | 'kotle'
  | 'foyer'
  | 'sal'
  | 'sklep'
  | 'satna'
  | 'jidelna'
  | RT2;
/** Místnosti druhé generace: venkov, veřejné budovy, podzemí. */
export type RT2 =
  // veřejné budovy: pudorysy2.ts
  | 'telocvicna'
  | 'druzina'
  | 'detska_h'
  | 'sborovna'
  | 'kabinet'
  | 'sesterna'
  | 'porodnice'
  | 'rehabilitace'
  | 'vratnice'
  | 'ustredna'
  | 'posta'
  | 'redakce'
  | 'rysovna'
  | 'obradni'
  | 'vystava_m'
  | 'spol'
  | 'kurarna'
  | 'hpokoj_l'
  | 'zahrada_z'
  | 'tanecni'
  | 'satna_her'
  | 'sklad_kulis'
  | 'montaz'
  | 'navstevy'
  | 'pradelna'
  | 'posilovna'
  | 'kocarkarna'
  | 'v_hala'
  | 'v_sal'
  | 'v_stroj'
  | 'v_voda'
  | 'v_zahrada'
  | 'v_podium'
  | 'v_pokoj'
  | 'v_sklad'
  | 'v_tma'
  | 'v_dira'
  | 'v_strecha'
  | 'm_hala'
  | 'm_tunel'
  | 'w_tambur'
  | 'w_sluzba'
  | 'w_spaci'
  | 'w_jidelna'
  | 'w_dilna'
  | 'w_naklad'
  | 'w_radio'
  | 'w_zbroj'
  | 'w_lekar'
  | 'w_salon'
  | 'w_kasarna'
  | 'w_cisterna'
  | 'w_elektro'
  | 'w_sklenik'
  | 'w_lazen'
  | 'w_velitel'
  | 'w_svetlo'
  | 'w_jerab'
  | 'w_delo'
  | 'pokoj'
  | 'spiz'
  | 'lodzie'
  | 'kuchyn_pec'
  | 'sin'
  | 'svetnice'
  | 'komora'
  | 'jurta'
  | 'rentgen'
  | 'lekarna'
  | 'recepce'
  | 'luzka'
  | 'operace'
  | 'marnice'
  | 'chodba_b'
  | 'archiv'
  | 'prepazky'
  | 'zasedacka'
  | 'velin'
  | 'reditel'
  | 'herna'
  | 'bar'
  | 'hpokoj'
  | 'chodba_h'
  | 'bazen'
  | 'lazen'
  | 'knihovna'
  | 'promitac'
  | 'hudebna'
  | 'hala'
  | 'satna_p'
  | 'rozvodna'
  | 'hala_pec'
  | 'dilna'
  | 'sklad_v'
  | 'stodola'
  | 'hangar'
  | 'uschovna'
  | 'pokladna'
  | 'cekarna_n'
  | 'noclehy'
  | 'zbrojnice'
  | 'jidelna_v'
  | 'kuchyn_v'
  | 'velitel'
  | 'straznice'
  | 'umyvarna'
  | 'sakristie'
  | 'oltar'
  | 'chram'
  | 'krypta'
  | 'poklad'
  | 'cela_m'
  | 'mihrab'
  | 'nadvori'
  | 'cajovna'
  | 'vestibul'
  | 'trh_metro'
  | 'noclehy_m'
  | 'prestup'
  | 'tunel'
  | 'nastupiste'
  | 'velin_b'
  | 'laborator'
  | 'pocitace'
  | 'silo'
  | 'strojovna'
  | 'trezorova'
  | 'kajuta'
  | 'chodba_l'
  | 'sklad_l'
  | 'mustek'
  | 'kapitan'
  | 'radio'
  | 'paluba'
  | 'strojovna_l'
  | 'podpalubi'
  | 'turbiny'
  | 'mraznice'
  | 'cela'
  | 'pokus'
  | 'skladiste_v'
  | 'trznice'
  | 'lampovna'
  | 'stola'
  | 'sloj'
  | 'ruda'
  | 'zaval'
  | 'dilna_d'
  | 'jeskyne'
  | 'skala';
export const RT_CS: Record<RT, string> = {
  telocvicna: 'Tělocvična',
  druzina: 'Družina',
  detska_h: 'Dětské oddělení',
  sborovna: 'Sborovna',
  kabinet: 'Kabinet',
  sesterna: 'Sesterna',
  porodnice: 'Porodnice',
  rehabilitace: 'Rehabilitace',
  vratnice: 'Vrátnice',
  ustredna: 'Telefonní ústředna',
  posta: 'Pošta',
  redakce: 'Redakce',
  rysovna: 'Rýsovna',
  obradni: 'Obřadní síň',
  vystava_m: 'Muzeum',
  spol: 'Společenská místnost',
  kurarna: 'Kuřárna',
  hpokoj_l: 'Apartmá',
  zahrada_z: 'Zimní zahrada',
  tanecni: 'Taneční sál',
  satna_her: 'Maskérna',
  sklad_kulis: 'Sklad kulis',
  montaz: 'Montážní linka',
  navstevy: 'Návštěvní místnost',
  pradelna: 'Prádelna',
  posilovna: 'Posilovna',
  kocarkarna: 'Kočárkárna',
  v_hala: 'Hala',
  v_sal: 'Sál',
  v_stroj: 'Strojovna',
  v_voda: 'Zatopené patro',
  v_zahrada: 'Zimní zahrada',
  v_podium: 'Jeviště',
  v_pokoj: 'Pokoj',
  v_sklad: 'Komora',
  v_tma: 'Tmavá chodba',
  v_dira: 'Propast',
  v_strecha: 'Střecha',
  m_hala: 'Stanice',
  m_tunel: 'Tunel',
  obyvak: 'Obývák',
  loznice: 'Ložnice',
  detsky: 'Dětský pokoj',
  kuchyn: 'Kuchyň',
  koupelna: 'Koupelna',
  predsin: 'Předsíň',
  schody: 'Schodiště',
  garsonka: 'Garsonka',
  trida: 'Třída',
  chodba: 'Chodba',
  obchod: 'Prodejna',
  sklad: 'Sklad',
  kancelar: 'Kancelář',
  ordinace: 'Ordinace',
  cekarna: 'Čekárna',
  kotle: 'Kotelna',
  foyer: 'Foyer',
  sal: 'Sál',
  sklep: 'Sklep',
  satna: 'Šatna',
  jidelna: 'Jídelna',
  pokoj: 'Pokoj',
  spiz: 'Spíž',
  lodzie: 'Lodžie',
  kuchyn_pec: 'Kuchyně s pecí',
  sin: 'Síň',
  svetnice: 'Světnice',
  komora: 'Komora',
  jurta: 'Jurta',
  rentgen: 'Rentgen',
  lekarna: 'Lékárna',
  recepce: 'Recepce',
  luzka: 'Lůžkový pokoj',
  operace: 'Operační sál',
  marnice: 'Márnice',
  chodba_b: 'Chodba',
  archiv: 'Archiv',
  prepazky: 'Přepážky',
  zasedacka: 'Zasedačka',
  velin: 'Velín',
  reditel: 'Pracovna ředitele',
  herna: 'Herna',
  bar: 'Bar',
  hpokoj: 'Pokoj',
  chodba_h: 'Chodba',
  bazen: 'Bazén',
  lazen: 'Lázně',
  knihovna: 'Knihovna',
  promitac: 'Promítárna',
  hudebna: 'Hudebna',
  hala: 'Výrobní hala',
  satna_p: 'Šatna dělníků',
  rozvodna: 'Rozvodna',
  hala_pec: 'Slévárna',
  dilna: 'Dílna',
  sklad_v: 'Skladiště',
  stodola: 'Stodola',
  hangar: 'Hangár',
  uschovna: 'Úschovna',
  pokladna: 'Pokladna',
  cekarna_n: 'Nádražní hala',
  noclehy: 'Ložnice mužstva',
  zbrojnice: 'Zbrojnice',
  jidelna_v: 'Jídelna mužstva',
  kuchyn_v: 'Vývařovna',
  velitel: 'Velitel',
  straznice: 'Strážnice',
  umyvarna: 'Umývárna',
  sakristie: 'Sakristie',
  oltar: 'Oltář',
  chram: 'Chrám',
  krypta: 'Krypta',
  poklad: 'Hrobka',
  cela_m: 'Cela studenta',
  mihrab: 'Modlitebna',
  nadvori: 'Nádvoří',
  cajovna: 'Čajovna',
  vestibul: 'Vestibul',
  trh_metro: 'Podzemní tržiště',
  noclehy_m: 'Noclehárna',
  prestup: 'Přestup',
  tunel: 'Tunel',
  nastupiste: 'Nástupiště',
  velin_b: 'Velitelství',
  laborator: 'Laboratoř',
  pocitace: 'Sálový počítač',
  silo: 'Raketové silo',
  strojovna: 'Strojovna',
  trezorova: 'Trezorová místnost',
  w_tambur: 'Přechod',
  w_sluzba: 'Služební vůz',
  w_spaci: 'Spací vůz',
  w_jidelna: 'Jídelní vůz',
  w_dilna: 'Dílna na kolech',
  w_naklad: 'Nákladní vůz',
  w_radio: 'Radiovůz',
  w_zbroj: 'Obranný vůz',
  w_lekar: 'Zdravotní vůz',
  w_salon: 'Salonní vůz',
  w_kasarna: 'Kasárenský vůz',
  w_cisterna: 'Cisterna',
  w_elektro: 'Elektrárna',
  w_sklenik: 'Skleník',
  w_lazen: 'Umývárna',
  w_velitel: 'Velitelský vůz',
  w_svetlo: 'Světlometný vůz',
  w_jerab: 'Opravárenský vůz',
  w_delo: 'Dělový vůz',
  kajuta: 'Kajuta',
  chodba_l: 'Chodba',
  sklad_l: 'Lodní sklad',
  mustek: 'Můstek',
  kapitan: 'Kapitánská kajuta',
  radio: 'Radiokabina',
  paluba: 'Paluba',
  strojovna_l: 'Strojovna',
  podpalubi: 'Podpalubí',
  turbiny: 'Turbíny',
  mraznice: 'Mrazicí box',
  cela: 'Cela',
  pokus: 'Pokusná hala',
  skladiste_v: 'Sklad výstroje',
  trznice: 'Tržnice',
  lampovna: 'Lampovna',
  stola: 'Štola',
  sloj: 'Sloj',
  ruda: 'Rudná žíla',
  zaval: 'Zával',
  dilna_d: 'Důlní dílna',
  jeskyne: 'Jeskyně',
  skala: 'Skála',
  ...RTP_CS
};
export interface Tpl {
  rows: string[];
  map: Record<string, RT>;
  doors: string[];
  stair?: string;
  /** dvojice místností bez zdi mezi sebou */ volne?: string[];
  /** osa vchodu, když ji určuje průčelí a ne místnost za ním */ osa?: number;
}
export const FL: Record<string, RT> = {
  L: 'obyvak',
  B: 'loznice',
  D: 'detsky',
  K: 'kuchyn',
  T: 'koupelna',
  H: 'predsin',
  l: 'obyvak',
  b: 'loznice',
  d: 'detsky',
  k: 'kuchyn',
  t: 'koupelna',
  h: 'predsin',
  E: 'loznice',
  e: 'loznice',
  S: 'pokoj',
  s: 'pokoj',
  M: 'pokoj',
  m: 'pokoj',
  N: 'pokoj',
  n: 'pokoj',
  R: 'garsonka',
  P: 'spiz',
  p: 'spiz',
  O: 'lodzie',
  o: 'lodzie',
  r: 'garsonka',
  q: 'predsin',
  z: 'koupelna',
  '0': 'schody'
};
const F = (rows: string): Tpl => ({ rows: rows.trim().split(/\s+/), map: FL, doors: [] });
export const FLATS: Tpl[] = [
  F(
    `BBBKKKTTttkkkbbb BBBKKKTTttkkkbbb BBBKKKTTttkkkbbb BBBKKKHHhhkkkbbb HHHHHHHHhhhhhhhh LLLHHHHHhhhhhlll LLLLLL0000llllll LLLLLL0000llllll LLLLLL0000llllll LLLLLL0000llllll LLLLLL0000llllll`
  ),
  F(
    `BBBBDDDKKKTTtttt BBBBDDDKKKTTtttt BBBBDDDKKKTTtttt BBBBDDDKKKHHhhhh HHHHHHHHHHHHhhhh LLLHHHHHHhhhhhhh LLLLLL0000kkklll LLLLLL0000kkklll LLLLLL0000kkklll LLLLLL0000kkklll LLLLLL0000kkklll`
  ),
  F(
    `KKKBBBBBddddkkkk KKKBBBBBddddkkkk KKKBBBBBddddkkkk KKKBBBBBddddkkkk HHHHHHHHhhhhhhhh TTHHHHHHhhhhhhtt TTLLLL0000lllltt LLLLLL0000llllll LLLLLL0000llllll LLLLLL0000llllll LLLLLL0000llllll`
  ),
  F(
    `TTKKKKBBBBDDDDDD TTKKKKBBBBDDDDDD TTKKKKBBBBDDDDDD TTKKKKBBBBDDDDDD HHHHHHHHHHHHHHzz LLLHHHHHHqqqqqzz LLLLLL0000rrrrrr LLLLLL0000rrrrrr LLLLLL0000rrrrrr LLLLLL0000rrrrrr LLLLLL0000rrrrrr`
  )
];
const rep = (r: [string, number][]) => r.flatMap(([s, n]) => Array(n).fill(s));
export const SPECIAL: Record<string, Tpl> = {
  gastronom: {
    rows: rep([
      ['SSSSSSKKKKCCCCOOOO', 4],
      ['PPPPPPPPPPPPPPPPPP', 7]
    ]),
    map: { S: 'sklad', K: 'sklad', C: 'kuchyn', O: 'kancelar', P: 'obchod' },
    doors: ['PS', 'PK', 'PC', 'PO', 'P!']
  },
  skola: {
    rows: [
      ...rep([['AAAAAAAABBBBBBBBCCCCCCCCEEEEEE', 6]]),
      ...rep([['HHHHHHHHHHHHHHHHHHHHHHHHHHHHHH', 2]]),
      ...rep([['SSSSSSFFFFFFFF0000GGGGGGGGTTTT', 3]])
    ],
    map: { A: 'trida', B: 'trida', C: 'trida', E: 'jidelna', H: 'chodba', S: 'satna', F: 'kancelar', G: 'trida', T: 'koupelna', '0': 'schody' },
    doors: ['HA', 'HB', 'HC', 'HE', 'HS', 'HF', 'HG', 'HT', 'H0']
  },
  poliklinika: {
    rows: [...rep([['AAAABBBBCCCCDDDDEEEE', 4]]), ...rep([['HHHHHHHHHHHHHHHHHHHH', 3]]), ...rep([['WWWWWWWW0000SSSSTTTT', 4]])],
    map: {
      A: 'ordinace',
      B: 'ordinace',
      C: 'ordinace',
      D: 'ordinace',
      E: 'loznice',
      H: 'chodba',
      W: 'cekarna',
      S: 'sklad',
      T: 'koupelna',
      '0': 'schody'
    },
    doors: ['HA', 'HB', 'HC', 'HD', 'HE', 'HW', 'HS', 'HT', 'H0']
  },
  kotelna: {
    rows: [...rep([['SSSSKKKKKKKKKK', 4]]), ...rep([['OOOOKKKKKKKKKK', 7]])],
    map: { S: 'sklad', K: 'kotle', O: 'kancelar' },
    doors: ['KS', 'KO', 'K!']
  },
  kino: {
    rows: [...rep([['AAAAAAAAAAAAAAAAAA', 8]]), ...rep([['OOOOFFFFFFFFFFPPPP', 5]])],
    map: { A: 'sal', F: 'foyer', O: 'kancelar', P: 'sklad' },
    doors: ['FA', 'FO', 'FP', 'F!']
  }
};
export const mirror = (t: Tpl): Tpl => ({
  ...t,
  rows: t.rows.map(r => [...r].reverse().join('')),
  ...(t.osa === undefined ? {} : { osa: t.rows[0].length - t.osa })
});
/** Souvislé úseky místností podél jedné stěny: 'F' průčelí, 'B' zadní, 'L' levý štít, 'R' pravý štít. */
export interface Run {
  a: number;
  b: number;
  ch: string;
  type: RT;
  flat: number;
}
export function runs(t: Tpl, side: 'F' | 'B' | 'L' | 'R'): Run[] {
  const s = side === 'F' ? t.rows.at(-1)! : side === 'B' ? t.rows[0] : t.rows.map(r => (side === 'L' ? r[0] : r.at(-1))).join(''),
    o: Run[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i],
      p = o.at(-1);
    if (p && p.ch === c) p.b = i + 1;
    else o.push({ a: i, b: i + 1, ch: c, type: t.map[c], flat: c === '0' ? 0 : t.map === FL ? (c === c.toUpperCase() ? 1 : 2) : 1 });
  }
  return o;
}
const BEZ_OKEN = new Set<RT>([
  ...(['koupelna', 'schody', 'predsin', 'sal', 'sklep', 'sklad'] as RT[]),
  // vagony mají okna rozmístěná po svém: interior.ts
  ...(['w_tambur', 'w_sluzba', 'w_spaci', 'w_jidelna', 'w_dilna', 'w_naklad', 'w_radio', 'w_zbroj', 'w_lekar', 'w_salon'] as RT[]),
  ...(['w_kasarna', 'w_cisterna', 'w_elektro', 'w_sklenik', 'w_lazen', 'w_velitel', 'w_svetlo', 'w_jerab', 'w_delo'] as RT[]),
  ...(['v_dira', 'v_strecha', 'v_tma', 'v_podium', 'm_hala', 'm_tunel'] as RT[]),
  ...(['kabinet', 'ustredna', 'satna_her', 'sklad_kulis', 'pradelna', 'kocarkarna'] as RT[]),
  ...(['rentgen', 'komora', 'spiz', 'zbrojnice', 'promitac', 'sklad_v', 'stodola', 'archiv', 'poklad', 'skala', 'sin', 'sklad_l', 'umyvarna'] as RT[])
]);
export const hasWindow = (t: RT) => !BEZ_OKEN.has(t);
export const pickTpl = (r: Rng) => {
  const t = r.pick(FLATS);
  return r.ch(0.5) ? mirror(t) : t;
};

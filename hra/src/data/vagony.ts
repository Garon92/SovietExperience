// Vagony obytného vlaku: co stojí, co umí a jak vypadají uvnitř. Vlak je jedna dlouhá chodba: vagon má dvanáct metrů, mezi nimi je můstek.
import type { RT } from '../world/plan';

export interface VagonD {
  id: string;
  cs: string;
  ic: string;
  cena: number;
  /** jednou větou, k čemu je */ t: string;
  /** typ místnosti */ r: RT;
  /** kolik jich vlak smí mít */ max: number;
  /** barva skříně a pruhu pod okny */ b: [skrin: string, pruh: string];
  /** ve kterých metrech je okno */ okna: number[];
  /** kolik beden přidá */ bedny?: number;
  /** jaká stanice je uvnitř a jak dobrá */ st?: Record<string, number>;
  /** kolik lidí se tu pohodlně vyspí */ luzka?: number;
  /** o kolik je ve vlaku útulněji */ utul?: number;
  /** zařízení: druh, metr od začátku, řada (0 = u oken, 3 = u uličky vpředu), natočení, svítí */ veci: [
    k: string,
    x: number,
    z: number,
    ry?: number,
    on?: 1
  ][];
}
/** Délka vagonu, můstek mezi vagony a šířka, v metrech. */
export const VAG_L = 12,
  MUSTEK = 2,
  VAG_D = 4;
const Z = Math.PI;
export const VAGONY: VagonD[] = [
  {
    id: 'sluzba',
    cs: 'Služební vůz',
    ic: 'home',
    cena: 1100,
    t: 'Kamna, dvě lůžka a stůl. Základ, bez kterého se ve vlaku bydlet nedá.',
    r: 'w_sluzba',
    max: 1,
    b: ['#4a5a3c', '#8a7a3c'],
    okna: [2, 3, 6, 9, 10],
    bedny: 8,
    st: { kamna: 1 },
    luzka: 2,
    utul: 1,
    veci: [
      ['kamna_plech', 0, 0, 0, 1],
      ['kamna', 1, 0, 0, 1],
      ['kuch_stul', 3, 0],
      ['zidle', 4, 0, -Z / 2],
      ['prijimac', 5, 0, 0, 1],
      ['palanda', 7, 0],
      ['skrin', 11, 0],
      ['kufry_doma', 9, 0],
      ['fotky_rodina', 4, 0],
      ['kober_zem', 6, 1],
      ['bedna', 0, 3, Z],
      ['bedna', 1, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'spaci',
    cs: 'Spací vůz',
    ic: 'bed',
    cena: 3200,
    t: 'Šest lůžek. Parta se vyspí a lidi v ní mají lepší náladu.',
    r: 'w_spaci',
    max: 2,
    b: ['#2f4a3a', '#c9a24a'],
    okna: [1, 3, 5, 7, 9, 11],
    luzka: 6,
    utul: 2,
    veci: [
      ['palanda', 0, 0],
      ['kuch_stul', 2, 0],
      ['palanda', 3, 0],
      ['lampa', 5, 0, 0, 1],
      ['palanda', 6, 0],
      ['kuch_stul', 8, 0],
      ['palanda', 9, 0],
      ['botnik', 11, 0],
      ['koberec_dlouhy', 0, 1, Z / 2],
      ['koberec_dlouhy', 3, 1, Z / 2],
      ['koberec_dlouhy', 6, 1, Z / 2],
      ['koberec_dlouhy', 9, 1, Z / 2],
      ['kufr', 0, 3, Z],
      ['kufr', 8, 3, Z],
      ['kvetina', 11, 3, Z]
    ]
  },
  {
    id: 'jidelni',
    cs: 'Jídelní vůz',
    ic: 'kotlik',
    cena: 3800,
    t: 'Kuchyň a prostřené stoly. Jídlo uvařené ve vlaku zasytí víc.',
    r: 'w_jidelna',
    max: 1,
    b: ['#5a2f2a', '#d8b46a'],
    okna: [4, 6, 8, 10],
    st: { kuchyn: 1 },
    utul: 3,
    veci: [
      ['linka', 0, 0],
      ['kotel_kuchyn', 2, 0, 0, 1],
      ['samovar_stolek', 3, 0, 0, 1],
      ['zidle', 4, 0, Z / 2],
      ['stul_prostreny', 5, 0],
      ['zidle', 7, 0, -Z / 2],
      ['zidle', 8, 0, Z / 2],
      ['stul_prostreny', 9, 0],
      ['zidle', 11, 0, -Z / 2],
      ['zidle', 5, 3, Z / 2],
      ['kuch_stul', 6, 3, Z],
      ['zidle', 7, 3, -Z / 2],
      ['kvetina', 0, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'dilna',
    cs: 'Dílna na kolech',
    ic: 'hammer',
    cena: 5400,
    t: 'Ponk a šicí stroj. Všechno, co umíš vyrobit doma, vyrobíš i na trati.',
    r: 'w_dilna',
    max: 1,
    b: ['#3d4650', '#b8782e'],
    okna: [5, 6, 9],
    st: { ponk: 2, sici: 1 },
    veci: [
      ['ponk', 0, 0, 0, 1],
      ['regal_dily', 2, 0],
      ['soustruh', 4, 0],
      ['siciak', 7, 0],
      ['rozvadec', 8, 0],
      ['skrinky', 10, 0],
      ['barel', 0, 3, Z],
      ['bedna', 3, 3, Z],
      ['bedna', 4, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'nakladni',
    cs: 'Nákladní vůz',
    ic: 'crate',
    cena: 1800,
    t: 'O šedesát beden víc nákladu.',
    r: 'w_naklad',
    max: 3,
    b: ['#6a3a2a', '#54301f'],
    okna: [],
    bedny: 60,
    veci: [
      ['regal', 0, 0],
      ['regal', 2, 0],
      ['bedna', 4, 0],
      ['krabice', 5, 0],
      ['pytle', 6, 0],
      ['regal', 8, 0],
      ['regal', 10, 0],
      ['barel', 0, 3, Z],
      ['barel', 1, 3, Z],
      ['kufry', 4, 3, Z],
      ['krabice', 9, 3, Z],
      ['bedna', 10, 3, Z]
    ]
  },
  {
    id: 'radio',
    cs: 'Radiovůz',
    ic: 'radio',
    cena: 6800,
    t: 'Vysílačka slyší celou trať. O přepadení víš předem a začínáš boj první.',
    r: 'w_radio',
    max: 1,
    b: ['#34424a', '#7a9aa4'],
    okna: [4, 5, 8, 9],
    st: { vysilacka: 1 },
    veci: [
      ['vysilacka', 0, 0, 0, 1],
      ['radiostena', 2, 0, 0, 1],
      ['psaci_stul', 4, 0],
      ['zidle', 6, 0, -Z / 2],
      ['mapa_spendliky', 6, 0],
      ['kartoteka', 7, 0],
      ['kreslo', 8, 0],
      ['gramofon', 10, 0, 0, 1],
      ['skrin', 11, 0],
      ['kober_zem', 7, 1],
      ['lampa', 0, 3, Z, 1]
    ]
  },
  {
    id: 'lekarsky',
    cs: 'Zdravotní vůz',
    ic: 'heart',
    cena: 6200,
    t: 'Lékárnička a lůžka pro raněné. Spánek tu vrátí o hodně víc zdraví.',
    r: 'w_lekar',
    max: 1,
    b: ['#c8c6b8', '#a3301c'],
    okna: [3, 6, 9],
    st: { lekar: 2 },
    luzka: 2,
    veci: [
      ['lekar', 0, 0, 0, 1],
      ['skrin_leky', 2, 0],
      ['umyvadlo', 4, 0],
      ['kapacka', 5, 0],
      ['postel', 6, 0],
      ['postel', 9, 0],
      ['skrin_leky', 11, 0],
      ['zidle', 3, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'obranny',
    cs: 'Obranný vůz',
    ic: 'tank',
    cena: 8500,
    t: 'Plechy a kulomet v okně. Kdo vlak přepadne, přijde jich o třetinu míň a pocuchaní.',
    r: 'w_zbroj',
    max: 1,
    b: ['#3a3f38', '#22251f'],
    okna: [3, 8],
    luzka: 1,
    veci: [
      ['stojan_zbrani', 0, 0],
      ['bedna_munice', 2, 0],
      ['okno_pusky', 4, 0],
      ['zbrojnice', 7, 0],
      ['bedna_munice', 8, 0],
      ['palanda', 9, 0],
      ['pytle', 2, 3, Z],
      ['pytle', 6, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'salonni',
    cs: 'Salonní vůz',
    ic: 'crown',
    cena: 24000,
    t: 'Koberce, piano a knihovna. Kdo tu usne, vstává odpočatý a v klidu.',
    r: 'w_salon',
    max: 1,
    b: ['#5a1f2a', '#e0bc62'],
    okna: [2, 3, 6, 7, 10],
    luzka: 2,
    utul: 6,
    veci: [
      ['knihovna', 0, 0],
      ['knihovna', 1, 0],
      ['kreslo', 2, 0],
      ['sachy_stolek', 3, 0],
      ['kreslo', 4, 0],
      ['hodiny_zed', 4, 0],
      ['piano', 5, 0],
      ['obrazy', 5, 0],
      ['kober_zed', 8, 0],
      ['kvetina', 7, 0],
      ['postel', 8, 0],
      ['samovar_stolek', 10, 0, 0, 1],
      ['trezor', 11, 0],
      ['kober_zem', 2, 1],
      ['kober_zem', 7, 1],
      ['lampa', 0, 3, Z, 1],
      ['lampa', 11, 3, Z, 1]
    ]
  }
];
export const VAG: Record<string, VagonD> = Object.fromEntries(VAGONY.map(v => [v.id, v]));
/** Kolik vagonů co utáhne. Co tu není, vagony netahá. */
export const TAH: Record<string, number> = { motorova: 2, parni: 5, vlak: 8, obrneny: 7 };
/** Za kolik vagon koupí zpátky. */
export const vykupVagonu = (id: string) => Math.round((VAG[id]?.cena || 0) * 0.6);
/** Z jakých vagonů je vlak, který se právě staví. */
export const vlakTed = { vag: [] as string[] };
/** Vlak jako půdorys: vpředu můstek k lokomotivě, pak vagon a zase můstek. */
export function pudorysVlaku(V: string[]) {
  const PIS = 'ABCDEFGHIJKLMNOPQRSTUVWYZabcdefghijklmnopqrstuvwyz';
  let n = 0,
    radek = '';
  const map: Record<string, RT> = {},
    doors: string[] = [],
    dej = (t: RT, l: number) => {
      const c = PIS[n++];
      map[c] = t;
      if (radek) doors.push(radek.at(-1)! + c);
      radek += c.repeat(l);
      return c;
    };
  doors.push(dej('w_tambur', MUSTEK) + '!');
  V.forEach((v, i) => {
    dej(VAG[v]?.r ?? 'w_naklad', VAG_L);
    if (i < V.length - 1) dej('w_tambur', MUSTEK);
  });
  return { radek, map, doors };
}
/** Okna vagonu v metrech od jeho začátku. */
export const oknaVagonu = (r: string) => VAGONY.find(v => v.r === r)?.okna || [];
/** Kde ve vlaku (v metrech od začátku) vagon začíná. */
export const zacatek = (i: number) => MUSTEK + i * (VAG_L + MUSTEK);

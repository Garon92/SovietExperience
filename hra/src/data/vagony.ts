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
    max: 2,
    b: ['#4c4a3a', '#7d7252'],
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
    max: 4,
    b: ['#3b463e', '#7f7658'],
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
    b: ['#4d3a33', '#8a7a5a'],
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
    t: 'Ponk a malý šicí stroj. Na trati spravíš výstroj i zbraně a ušiješ batoh. Na nejlepší kusy je potřeba velký stroj doma.',
    r: 'w_dilna',
    max: 1,
    b: ['#474d50', '#80623c'],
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
    max: 12,
    b: ['#5a4033', '#7a6a50'],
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
    b: ['#3e484b', '#7d8685'],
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
    b: ['#7d7d70', '#7a3a2c'],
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
    t: 'Bunkr na kolech. Lupičů přijde o třetinu míň a pocuchaní.',
    r: 'w_zbroj',
    max: 3,
    b: ['#454a41', '#7d7a66'],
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
    id: 'kasarna',
    cs: 'Kasárenský vůz',
    ic: 'sleep',
    cena: 2600,
    t: 'Palandy až ke stropu a střílny mezi nimi. Lupičů přijde o desetinu míň.',
    r: 'w_kasarna',
    max: 3,
    b: ['#45483a', '#7d7252'],
    okna: [3, 7],
    luzka: 10,
    veci: [
      ['palanda_voj', 0, 0],
      ['palanda_voj', 2, 0],
      ['palanda_voj', 4, 0],
      ['palanda_voj', 6, 0],
      ['palanda_voj', 8, 0],
      ['stojan_zbrani', 10, 0],
      ['kamna_plech', 1, 0, 0, 1],
      ['bedna', 5, 0],
      ['skrinky', 0, 3, Z],
      ['stul_dlouhy', 5, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'cisterna',
    cs: 'Cisterna',
    ic: 'fuel',
    cena: 4200,
    t: 'Palivo z velkého. Vlak spálí o 12 % míň.',
    r: 'w_cisterna',
    max: 3,
    b: ['#3f4140', '#8a6a48'],
    okna: [],
    veci: [
      ['nadrz_vuz', 0, 0],
      ['nadrz_vuz', 4, 0],
      ['nadrz_vuz', 8, 0],
      ['p_ventil', 3, 3, Z],
      ['barel', 7, 3, Z],
      ['barel', 8, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'elektrarna',
    cs: 'Elektrárna',
    ic: 'bulb',
    cena: 11000,
    t: 'Proud pro celý vlak. V noci ho přepadnou o 15 % míň a je v něm o 10 stupňů tepleji.',
    r: 'w_elektro',
    max: 1,
    b: ['#43474a', '#8f7a3e'],
    okna: [4, 9],
    veci: [
      ['p_agregat', 0, 0, 0, 1],
      ['ventilator', 3, 0, 0, 1],
      ['p_agregat', 5, 0, 0, 1],
      ['rozvodna', 8, 0, 0, 1],
      ['rozvadec', 11, 0],
      ['barel', 0, 3, Z],
      ['barel', 1, 3, Z],
      ['skrinky', 7, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'sklenik',
    cs: 'Skleník',
    ic: 'plant',
    cena: 7400,
    t: 'Pod sklem roste, i když venku mrzne. Každé ráno čerstvá zelenina.',
    r: 'w_sklenik',
    max: 2,
    b: ['#3c4338', '#7c8060'],
    okna: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    veci: [
      ['truhlik_rajce', 0, 0],
      ['sazenice', 2, 0, 0, 1],
      ['vana_zahradka', 4, 0],
      ['truhlik_rajce', 6, 0],
      ['sazenice', 8, 0, 0, 1],
      ['truhlik_rajce', 10, 0],
      ['vana_zahradka', 1, 3, Z],
      ['citronik', 4, 3, Z],
      ['vana_zahradka', 7, 3, Z],
      ['kybliky', 10, 3, Z]
    ]
  },
  {
    id: 'lazne',
    cs: 'Umývárna',
    ic: 'water',
    cena: 5200,
    t: 'Horká voda a pára. Parta má lepší náladu a rány se líp hojí.',
    r: 'w_lazen',
    max: 1,
    b: ['#4a4038', '#7a7a6a'],
    okna: [4, 8],
    veci: [
      ['kamna_plech', 0, 0, 0, 1],
      ['kotel_kuchyn', 1, 0, 0, 1],
      ['vana', 2, 0],
      ['vana', 5, 0],
      ['umyvadlo', 7, 0],
      ['umyvadlo', 8, 0],
      ['pracka', 9, 0],
      ['zachod', 11, 0],
      ['susak', 2, 3, Z],
      ['lavicka', 6, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'velitelsky',
    cs: 'Velitelský vůz',
    ic: 'map',
    cena: 18000,
    t: 'Z kupole je vidět daleko. Boj začínáš první a zátarasy se líp prorážejí.',
    r: 'w_velitel',
    max: 1,
    b: ['#3d4238', '#8a7f5e'],
    okna: [3, 8],
    veci: [
      ['mapa_stena', 0, 0],
      ['psaci_stul', 3, 0],
      ['kreslo', 5, 0],
      ['periskop', 6, 0],
      ['salovy_pocitac', 7, 0, 0, 1],
      ['kartoteka', 9, 0],
      ['telefon', 10, 0],
      ['trezor', 11, 0],
      ['kober_zem', 4, 1],
      ['lampa', 0, 3, Z, 1],
      ['kufry', 8, 3, Z]
    ]
  },
  {
    id: 'svetlomet',
    cs: 'Světlometný vůz',
    ic: 'flare',
    cena: 9800,
    t: 'Dva protiletadlové světlomety. V noci vlak přepadnou o pětinu míň.',
    r: 'w_svetlo',
    max: 2,
    b: ['#40453f', '#8a8468'],
    okna: [2, 9],
    veci: [
      ['p_agregat', 0, 0, 0, 1],
      ['rozvadec', 3, 0],
      ['reflektor_maly', 4, 0],
      ['reflektor_maly', 5, 0],
      ['regal_dily', 6, 0],
      ['bedna', 8, 0],
      ['palanda', 9, 0],
      ['bedna', 1, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'jerabovy',
    cs: 'Opravárenský vůz',
    ic: 'wrench',
    cena: 14500,
    t: 'Jeřáb, kolejnice a pražce. Oprava trati stojí o třetinu míň.',
    r: 'w_jerab',
    max: 1,
    b: ['#474641', '#8c6a3a'],
    okna: [5],
    bedny: 20,
    veci: [
      ['kolejnice', 0, 0],
      ['kolejnice', 2, 0],
      ['regal_dily', 4, 0],
      ['ponk', 6, 0],
      ['regal_dily', 8, 0],
      ['barel', 10, 0],
      ['bedna', 11, 0],
      ['kolejnice', 3, 3, Z],
      ['lampa', 11, 3, Z, 1]
    ]
  },
  {
    id: 'delovy',
    cs: 'Dělový vůz',
    ic: 'hlaven',
    cena: 32000,
    t: 'Dělo v otočné věži. Lupičů přijde o čtvrtinu míň a zátaras rozstřílí.',
    r: 'w_delo',
    max: 3,
    b: ['#42463f', '#7f7b66'],
    okna: [],
    veci: [
      ['vez_kos', 5, 0, 0, 1],
      ['bedna_munice', 0, 0],
      ['bedna_munice', 1, 0],
      ['bedna_munice', 2, 0],
      ['stojan_zbrani', 3, 0],
      ['bedna_munice', 8, 0],
      ['bedna_munice', 9, 0],
      ['zbrojnice', 10, 0],
      ['rozvadec', 11, 0],
      ['bedna_munice', 2, 3, Z],
      ['pytle', 9, 3, Z],
      ['lampa', 0, 3, Z, 1]
    ]
  },
  {
    id: 'salonni',
    cs: 'Salonní vůz',
    ic: 'crown',
    cena: 24000,
    t: 'Koberce, piano a knihovna. Kdo tu usne, vstává odpočatý a v klidu.',
    r: 'w_salon',
    max: 2,
    b: ['#3c2c2c', '#8f7c56'],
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
export const TAH: Record<string, number> = { motorova: 2, parni: 5, vlak: 8, obrneny: 9, kolos: 12 };
/** Kolik vagonů přidá lokomotiva navíc, vpředu nebo vzadu. */
export const TAH_NAVIC: Record<string, number> = { motorova: 1, parni: 3, vlak: 5, obrneny: 5, kolos: 7 };
/** Nejdelší souprava: víc vagonů by se nevešlo ani do stanice. */
export const MAX_VAGONU = 20,
  /** i s hlavní */ MAX_LOK = 4;
/** Co patří jednomu stroji, i když je zrovna v cizím vlaku: jméno a úpravy. Uvnitř může být ještě to, co měl předtím. */
export interface StrojSvuj {
  jm?: string;
  up?: string[];
  vl?: StrojSvuj;
}
/** Lokomotiva navíc: vpředu (přípřež), nebo vzadu (postrk). */
export interface LokN {
  t: string;
  st: number;
  zad?: 1;
  /** vlastní stroj, jak stál v depu: po odpojení je zase celý */ up?: string[];
  jm?: string;
  bp?: 1;
  /** co má ve své nádrži */ nad?: number;
  vl?: StrojSvuj;
}
/** Za kolik vagon koupí zpátky. */
export const vykupVagonu = (id: string) => Math.round((VAG[id]?.cena || 0) * 0.6);
/** Z jakých vagonů je vlak, který se právě staví. */
export const vlakTed = { vag: [] as string[], /** výbava a nátěr: je vidět i uvnitř */ up: [] as string[] };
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

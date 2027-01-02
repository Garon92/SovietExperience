// Pravidla světa: postavy, vlastnosti, schopnosti, nepřátelé, domovní řád, stanice v základně, lidé.
import { ROZBIT_BYTY } from './najemnici';
import { NEPRATELE, ELITA2 } from './nepratele';
import type { Look } from '../render/actors';
export type Attr = 'sil' | 'mrs' | 'vyd' | 'roz' | 'vyr' | 'ste';
export const ATTR: Record<Attr, [string, string, string]> = {
  sil: ['Síla', 'str', 'nosnost, rány'],
  mrs: ['Mrštnost', 'run', 'akce, šperhák, úhyb'],
  vyd: ['Výdrž', 'heart', 'zdraví, zima, hlad'],
  roz: ['Rozum', 'brain', 'léky, zručnost, učení'],
  vyr: ['Výřečnost', 'conv', 'lidé, ceny, parta'],
  ste: ['Štěstí', 'luck', 'nálezy, kritické rány']
};
/** Všechny číselné bonusy hry jsou v jednom slovníku: dávají je schopnosti, výbava i pravidla domu. */
export type Mod =
  | 'kg'
  | 'hp'
  | 'ap'
  | 'melee'
  | 'gun'
  | 'hit'
  | 'crit'
  | 'dodge'
  | 'arm'
  | 'heat'
  | 'loot'
  | 'rare'
  | 'lock'
  | 'quiet'
  | 'heal'
  | 'trade'
  | 'talk'
  | 'xp'
  | 'eat'
  | 'light'
  | 'def'
  | 'oprava'
  | 'chem'
  | 'jidlo'
  | 'nafta'
  | 'veleni';
/** Bonusy jménem, které řekne, co se zlepší. Číslo vždycky znamená to, co se opravdu stane: +20 % kořisti je o pětinu víc věcí. */
export const MOD: Record<Mod, [string, string]> = {
  kg: ['nosnost', 'kg'],
  hp: ['zdraví', ''],
  ap: ['akce', ''],
  melee: ['rány zblízka', '%'],
  gun: ['rány střelbou', '%'],
  hit: ['přesnost', '%'],
  crit: ['kritické rány', '%'],
  dodge: ['úhyb', '%'],
  arm: ['ochrana', ''],
  heat: ['teplo', '°'],
  loot: ['víc kořisti', '%'],
  rare: ['vzácné věci', '%'],
  lock: ['šperhák', '%'],
  quiet: ['tichý krok', '%'],
  heal: ['léky a hojení', '%'],
  trade: ['lepší ceny', '%'],
  talk: ['přemlouvání', '%'],
  xp: ['zkušenosti', '%'],
  eat: ['hlad a žízeň', '%'],
  light: ['dohled', 'm'],
  def: ['obrana domu', ''],
  oprava: ['zručnost', '%'],
  chem: ['házené věci', '%'],
  jidlo: ['účinek jídla', '%'],
  nafta: ['spotřeba auta', '%'],
  veleni: ['síla party', '%']
};
export interface Perk {
  id: string;
  cs: string;
  ic: string;
  q: number;
  m: Partial<Record<Mod, number>>;
  max?: number;
  /** co umí navíc a do čísla se to nevejde; n = kolikátá úroveň karty */ t?: (n: number) => string;
}
/** Na kolik metrů je slyšet krok v botách po obyčejné podlaze. */
export const KROK = 4.6;
/** Totéž u běhu. */
export const KROK_BEH = 10;
/** Kolik odpočinku vezme jeden krok během. */
export const BEH_NRG = 0.035;
/** Kolik zdraví vrátí po výhře jedna úroveň Polního lazaretu. */
export const LAZARET = 0.15;
export const PERKS: Perk[] = [
  { id: 'zada', cs: 'Široká záda', ic: 'bag', q: 0, m: { kg: 10 }, max: 3 },
  { id: 'kozich', cs: 'Hroší kůže', ic: 'cold', q: 0, m: { heat: 5 }, max: 2 },
  { id: 'zdravi', cs: 'Tuhý kořínek', ic: 'hp', q: 0, m: { hp: 18 }, max: 4 },
  { id: 'pes', cs: 'Málo stačí', ic: 'food', q: 0, m: { eat: -20 }, max: 2 },
  { id: 'ucho', cs: 'Kočičí krok', ic: 'cat', q: 0, m: { quiet: 25 }, max: 2 },
  { id: 'pest', cs: 'Těžká ruka', ic: 'fist', q: 0, m: { melee: 22 }, max: 3 },
  { id: 'muska', cs: 'Klidná muška', ic: 'target', q: 0, m: { hit: 8 }, max: 3 },
  { id: 'nos', cs: 'Čich na věci', ic: 'search', q: 0, m: { loot: 20 }, max: 3 },
  { id: 'jazyk', cs: 'Hbitý jazyk', ic: 'conv', q: 0, m: { talk: 12, trade: 2 }, max: 3 },
  { id: 'svetlo', cs: 'Dobrý zrak', ic: 'eye', q: 0, m: { light: 6 }, max: 2 },
  { id: 'kutil', cs: 'Vlastníma rukama', ic: 'wrench', q: 0, m: { oprava: 15 }, max: 2 },
  { id: 'porce', cs: 'Poctivá porce', ic: 'pot', q: 0, m: { jidlo: 20 }, max: 2 },
  { id: 'jizda', cs: 'Úsporná jízda', ic: 'volant', q: 0, m: { nafta: -12 }, max: 2 },
  { id: 'zamky', cs: 'Cit v prstech', ic: 'lock', q: 1, m: { lock: 25 }, max: 2 },
  { id: 'strelec', cs: 'Těžká ráže', ic: 'gun', q: 1, m: { gun: 20, crit: 4 }, max: 2 },
  { id: 'rvac', cs: 'Škola ulice', ic: 'swords', q: 1, m: { melee: 25, crit: 4 }, max: 2 },
  {
    id: 'felcar',
    cs: 'Polní lazaret',
    ic: 'bandage',
    q: 1,
    m: { heal: 40 },
    max: 2,
    t: n => `Po výhře se vrátí ${Math.round(LAZARET * n * 100)} % zdraví`
  },
  { id: 'kupec', cs: 'Nos na kšefty', ic: 'scales', q: 1, m: { trade: 5 }, max: 2 },
  { id: 'uhyb', cs: 'Úskok', ic: 'flee', q: 1, m: { dodge: 9 }, max: 2 },
  { id: 'domovnik', cs: 'Dobré sousedství', ic: 'rule', q: 1, m: { talk: 12 }, t: () => 'Cizí dům kvůli tobě ztrácí klid o polovinu pomaleji' },
  { id: 'hod', cs: 'Silný hod', ic: 'granat', q: 1, m: { chem: 30 }, max: 2 },
  { id: 'vudce', cs: 'Držte se mě', ic: 'people', q: 1, m: { veleni: 18 }, max: 2 },
  { id: 'zednik', cs: 'Pevnost', ic: 'brick', q: 1, m: { def: 25 }, max: 2 },
  { id: 'stesti', cs: 'Narození v košili', ic: 'luck', q: 2, m: { rare: 30, crit: 5 }, max: 2 },
  { id: 'rychly', cs: 'O krok napřed', ic: 'bolt', q: 2, m: { ap: 1 }, max: 2 },
  { id: 'pancir', cs: 'Pancíř', ic: 'armor', q: 2, m: { arm: 5 }, max: 2 },
  { id: 'kniha', cs: 'Čtení po nocích', ic: 'book', q: 2, m: { xp: 25 } },
  { id: 'kat', cs: 'Rozhodčí', ic: 'skull', q: 3, m: { crit: 14, melee: 12, gun: 12 } },
  { id: 'legenda', cs: 'Legenda sídliště', ic: 'crown', q: 4, m: { ap: 1, hp: 25, talk: 15, def: 15 } }
];
export interface Foe {
  id: string;
  cs: string;
  por: string;
  look: Look[];
  hp: number;
  ap: number;
  dmg: [number, number];
  hit: number;
  arm: number;
  dodge: number;
  step: number;
  xp: number;
  ai: 'zblizka' | 'strelec' | 'smecka' | 'odstrel' | 'velitel';
  wpn?: string;
  /** kam to nejvíc bolí */ slab?: string;
  /** co hází */ hod?: string;
  /** co způsobí zásah: [účinek, %] */ fx?: [string, number];
  /** kolikrát větší postava */ vel?: number;
  stroj?: 1;
  boss?: 1;
  /** kde žije a ke komu patří */ kr?: string[];
  fr?: string;
  loot: [string, number, number?][];
  see: number;
  spd: number;
  /** nevidí, jen slyší */ slepy?: 1;
}
const N = (o: Partial<Look>): Look => ({ kind: 'najemnik', face: 'static', body: 'zupan', head: 'nic', legs: 'papuce', seed: 1, ...o }),
  C = (o: Partial<Look>): Look => ({ kind: 'clovek', body: 'bunda', head: 'cepice', face: 'sala', legs: 'boty', seed: 1, ...o });
export const FOES: Record<string, Foe> = {
  najemnik: {
    id: 'najemnik',
    cs: 'Nájemník',
    por: 'najemnik',
    look: [N({ body: 'zupan', seed: 21 }), N({ body: 'natelnik', seed: 22, fat: 0.6 }), N({ body: 'zupan', seed: 23, col: { body: '#5a4a5c' } })],
    hp: 50,
    ap: 5,
    dmg: [9, 16],
    hit: 68,
    arm: 1,
    dodge: 0,
    step: 1.6,
    xp: 24,
    ai: 'zblizka',
    loot: [
      ['klice', 4],
      ['cigarety', 5],
      ['prasky', 3],
      ['mydlo', 3],
      ['odznak', 3]
    ],
    see: 5,
    spd: 0.8
  },
  najemnice: {
    id: 'najemnice',
    cs: 'Nájemnice',
    por: 'najemnice',
    look: [
      N({ body: 'zupan', head: 'natacky', female: true, seed: 24, col: { body: '#7a4a4a' } }),
      N({ body: 'zupan', head: 'satek', female: true, seed: 25, col: { body: '#4a5a6a' } })
    ],
    hp: 40,
    ap: 6,
    dmg: [8, 14],
    hit: 72,
    arm: 0,
    dodge: 4,
    step: 1.4,
    xp: 22,
    ai: 'zblizka',
    loot: [
      ['caj', 4],
      ['mydlo', 4],
      ['latka', 4],
      ['nuz', 2],
      ['cukr', 3]
    ],
    see: 5,
    spd: 0.9
  },
  domovnik: {
    id: 'domovnik',
    cs: 'Domovník',
    por: 'domovnik',
    look: [N({ body: 'plast', head: 'brigadyrka', hand: 'klice', fat: 0.8, tall: 1.1, seed: 26 })],
    hp: 165,
    ap: 8,
    dmg: [15, 25],
    hit: 76,
    arm: 5,
    dodge: 0,
    step: 1.3,
    xp: 140,
    ai: 'zblizka',
    loot: [
      ['klice', 10, 2],
      ['zarovka', 10, 3],
      ['samovar', 3],
      ['magnetofon', 3]
    ],
    see: 9,
    spd: 1.1
  },
  pes: {
    id: 'pes',
    cs: 'Toulavý pes',
    por: 'pes',
    look: [
      { kind: 'pes', seed: 31 },
      { kind: 'pes', seed: 32 },
      { kind: 'pes', seed: 33 }
    ],
    hp: 24,
    ap: 9,
    dmg: [6, 11],
    hit: 70,
    arm: 0,
    dodge: 10,
    step: 0.8,
    xp: 12,
    ai: 'smecka',
    loot: [],
    see: 9,
    spd: 2.4
  },
  vlk: {
    id: 'vlk',
    cs: 'Vlk',
    por: 'vlk',
    look: [
      { kind: 'vlk', seed: 34 },
      { kind: 'vlk', seed: 35 }
    ],
    hp: 33,
    ap: 9,
    dmg: [8, 14],
    hit: 74,
    arm: 1,
    dodge: 10,
    step: 0.8,
    xp: 26,
    ai: 'smecka',
    loot: [],
    see: 12,
    spd: 2.7
  },
  krysa: {
    id: 'krysa',
    cs: 'Krysa',
    por: 'krysa',
    look: [{ kind: 'krysa', seed: 36 }],
    hp: 11,
    ap: 8,
    dmg: [3, 7],
    hit: 64,
    arm: 0,
    dodge: 20,
    step: 0.9,
    xp: 5,
    ai: 'smecka',
    loot: [],
    see: 5,
    spd: 2.2
  },
  lupic: {
    id: 'lupic',
    cs: 'Lupič',
    por: 'lupic',
    look: [C({ hand: 'pacidlo', seed: 41 }), C({ body: 'parka', head: 'kapuce', hand: 'nuz', seed: 42 })],
    hp: 42,
    ap: 8,
    dmg: [7, 13],
    hit: 70,
    arm: 2,
    dodge: 8,
    step: 1,
    xp: 30,
    ai: 'zblizka',
    loot: [
      ['cigarety', 7, 2],
      ['tusonka', 5],
      ['vodka', 4],
      ['pacidlo', 2],
      ['obvaz', 4],
      ['zapalky', 4]
    ],
    see: 10,
    spd: 1.8
  },
  maroder: {
    id: 'maroder',
    cs: 'Marodér',
    por: 'maroder',
    look: [
      C({ body: 'vatnik', head: 'kukla', hand: 'brokovnice', vest: true, seed: 43 }),
      C({ body: 'bunda', head: 'kukla', hand: 'pistole', seed: 44 })
    ],
    hp: 50,
    ap: 8,
    dmg: [11, 18],
    hit: 60,
    arm: 4,
    dodge: 6,
    step: 1,
    xp: 48,
    ai: 'strelec',
    wpn: 'pistol',
    loot: [
      ['naboje9', 7, 2],
      ['naboje12', 6, 2],
      ['obvaz', 6],
      ['pistole', 1.6],
      ['brokovnice', 1.2],
      ['tusonka', 5, 2],
      ['helma', 1.5]
    ],
    see: 13,
    spd: 1.8
  },
  vojak: {
    id: 'vojak',
    cs: 'Dezertér',
    por: 'vojak',
    look: [C({ body: 'plast', head: 'helma', face: 'gp5', hand: 'samopal', vest: true, seed: 45 })],
    fr: 'armada',
    hp: 72,
    ap: 8,
    dmg: [16, 28],
    hit: 68,
    arm: 8,
    dodge: 4,
    step: 1,
    xp: 85,
    ai: 'strelec',
    wpn: 'rifle',
    loot: [
      ['naboje762', 10, 4],
      ['lekarnicka', 4],
      ['samopal', 1.2],
      ['vesta', 1.4],
      ['filtr', 4]
    ],
    see: 15,
    spd: 1.7
  }
};
/** Přídomky silnějších jedinců: [název, životy ×, rána ×, útok navíc]. */
export const ELITE: Record<string, [string, number, number, number][]> = {
  najemnik: [
    ['Soused z dvanáctky', 1.6, 1.25, 1],
    ['Hluchý nájemník', 2, 1.1, 0]
  ],
  najemnice: [
    ['Domovní důvěrnice', 1.6, 1.3, 1],
    ['Paní od naproti', 1.5, 1.4, 0]
  ],
  domovnik: [['Hlavní domovník', 1.5, 1.25, 1]],
  pes: [['Vůdce smečky', 1.9, 1.35, 1]],
  vlk: [['Starý vlk', 1.8, 1.3, 1]],
  bledy: [['Bílá máma', 2.6, 1.4, 2]],
  krysa: [['Krysí král', 3.4, 1.8, 2]],
  lupic: [
    ['Kolja Páčidlo', 1.6, 1.3, 1],
    ['Žilet', 1.4, 1.6, 2]
  ],
  maroder: [
    ['Seržant Kosť', 1.6, 1.3, 1],
    ['Tichý Mitěk', 1.4, 1.5, 1]
  ],
  vojak: [['Poručík Zima', 1.6, 1.25, 1]]
};
Object.assign(FOES, NEPRATELE);
Object.assign(ELITE, ELITA2);
/** Kdo má mezi lidmi jméno, ne funkci: každý takový je někdo jiný, mrtvý se podruhé nevrátí. */
const OSOBNI = new Set(['Kolja Páčidlo', 'Žilet', 'Seržant Kosť', 'Tichý Mitěk', 'Poručík Zima', 'Slávik Tepláky', 'Železný Fedot', 'Bouchač']),
  KRESTNI = 'Kolja Griša Váňa Slávik Mitěk Fedot Ljocha Saňa Žora Vitěk Tolik Paša Jura Geňa Rusik Arťom Semka Borja'.split(' '),
  PREZDIVKY = 'Páčidlo Žilet Kosť Tepláky Zima Bouchač Hřebík Šrám Čáp Zub Klíč Sova Buran Kladivo Pilník Vlk Kotva Komár'.split(' ');
export function jmenoElity(vzor: string, h: number, vojak: boolean): string {
  if (!OSOBNI.has(vzor)) return vzor;
  const p = PREZDIVKY[(h >>> 5) % PREZDIVKY.length];
  return vojak ? (vzor.startsWith('Poručík') ? 'Poručík ' : 'Seržant ') + p : KRESTNI[h % KRESTNI.length] + ' ' + p;
}
/** Je to jméno člověka, ne popis („Soused z dvanáctky“)? */
export const jeJmeno = (n = '') => /^(Seržant|Poručík) /.test(n) || KRESTNI.includes(n.split(' ')[0]);
/** Hodnost podle rozsvícených oken ve všech městech. */
export const RANKS: [number, string][] = [
  [1, 'Podnájemník'],
  [2, 'Nájemník'],
  [5, 'Starosta vchodu'],
  [10, 'Předseda domu'],
  [20, 'Předseda sídliště'],
  [40, 'Náčelník města'],
  [80, 'První tajemník'],
  [200, 'Generální tajemník']
];
export const rank = (w: number) => RANKS.filter(r => w >= r[0]).pop()![1];
export interface Rule {
  id: string;
  cs: string;
  ic: string;
  how: string;
}
export const RULES: Record<string, Rule> = {
  zout: { id: 'zout', cs: 'Zouvat se!', ic: 'slip', how: 'Uvnitř bez bot' },
  ticho: { id: 'ticho', cs: 'Ticho!', ic: 'quiet', how: 'Žádné páčidlo ani běh' },
  zvon: { id: 'zvon', cs: 'Nejdřív klepat', ic: 'klepat', how: 'Zaklepej, pak otevři' },
  zhasni: { id: 'zhasni', cs: 'Zhasínat!', ic: 'bulb', how: 'Na schodech bez baterky' },
  pozdrav: { id: 'pozdrav', cs: 'Zdravit sousedy', ic: 'talk', how: 'Pozdrav, koho potkáš' },
  dvere: { id: 'dvere', cs: 'Zavírat dveře', ic: 'door', how: 'Zavři za sebou byt' },
  darek: { id: 'darek', cs: 'Bez dárku ne', ic: 'gift', how: 'Nech něco u vchodu' },
  papir: { id: 'papir', cs: 'Jen s propustkou', ic: 'razitko', how: 'Měj u sebe propustku' },
  fronta: { id: 'fronta', cs: 'Nepředbíhat!', ic: 'people', how: 'Obcházej lidi obloukem' },
  poradek: { id: 'poradek', cs: 'Pořádek musí být', ic: 'crate', how: 'V každé bedně něco nech' }
};
/** Z čeho se losují pravidla obytných vchodů a které má kraj skoro vždycky. */
export const RAD_BYT = ['zout', 'ticho', 'zvon', 'zhasni', 'pozdrav', 'dvere', 'darek'];
export const RAD_KRAJE: Record<string, string> = {
  sever: 'dvere',
  stred: 'poradek',
  povolzi: 'pozdrav',
  ural: 'ticho',
  zsibir: 'dvere',
  vsibir: 'darek',
  jakut: 'dvere',
  dalny: 'zvon',
  jih: 'pozdrav',
  ukraj: 'zhasni',
  pobalti: 'ticho',
  kavkaz: 'darek',
  kazach: 'zout',
  asie: 'zout',
  moskva: 'zvon'
};
/** Vlastní pravidlo, které si vyhlásíš v ovládnutém vchodě. */
export const MYRULES: { id: string; cs: string; ic: string; m: Partial<Record<Mod, number>> }[] = [
  { id: 'delit', cs: 'Kdo má, ten dá', ic: 'food', m: { eat: -15 } },
  { id: 'zbran', cs: 'Zbraň u dveří', ic: 'gun', m: { def: 15 } },
  { id: 'topit', cs: 'Topí se všem', ic: 'fire', m: { heat: 3 } },
  { id: 'nekrast', cs: 'Nekrást sousedům', ic: 'hand', m: { trade: 2, talk: 6 } },
  { id: 'ucit', cs: 'Děti se učí', ic: 'book', m: { xp: 12 } },
  { id: 'hledat', cs: 'Každý něco přinese', ic: 'crate', m: { loot: 12 } }
];
export interface Station {
  id: string;
  cs: string;
  ic: string;
  prop: string;
  fx: string[];
  cost: [string, number][][];
}
export const STATIONS: Station[] = [
  {
    id: 'kamna',
    cs: 'Kamna',
    ic: 'fire',
    prop: 'kamna',
    fx: ['teplo a vaření na patře', 'zahřeješ se rychleji a palivo vydrží o třetinu déle', 'radiátory v celém vchodě, lidé spálí o třetinu míň uhlí'],
    cost: [
      [
        ['cihly', 3],
        ['soucastky', 1]
      ],
      [
        ['cihly', 6],
        ['soucastky', 4],
        ['drat', 2]
      ],
      [
        ['cihly', 14],
        ['soucastky', 10],
        ['drat', 6]
      ]
    ]
  },
  {
    id: 'palanda',
    cs: 'Palandy',
    ic: 'bed',
    prop: 'palanda',
    fx: [
      'místo pro 3 lidi navíc, u sousedů se rozsvítí další pokoj',
      'druhá palanda, místo pro 7 lidí a tři další okna',
      'třetí palanda, místo pro 12 lidí a čtyři další okna'
    ],
    cost: [
      [
        ['prkna', 4],
        ['latka', 2]
      ],
      [
        ['prkna', 10],
        ['latka', 6],
        ['hrebiky', 4]
      ],
      [
        ['prkna', 20],
        ['latka', 12],
        ['hrebiky', 8]
      ]
    ]
  },
  {
    id: 'ponk',
    cs: 'Ponk',
    ic: 'hammer',
    prop: 'ponk',
    fx: ['výroba', 'vylepšuje výbavu', 'mistrovská výbava'],
    cost: [
      [
        ['prkna', 4],
        ['hrebiky', 3]
      ],
      [
        ['soucastky', 8],
        ['izolepa', 2],
        ['prkna', 8]
      ],
      [
        ['soucastky', 18],
        ['elektronka', 4],
        ['izolepa', 5]
      ]
    ]
  },
  {
    id: 'sici',
    cs: 'Šicí stroj',
    ic: 'sicistroj',
    prop: 'siciak',
    fx: ['šije oděv', 'boty a pláště, s plánem i kožichy', 's plánem krosny a ochranné obleky'],
    cost: [
      [
        ['prkna', 3],
        ['soucastky', 2],
        ['latka', 2]
      ],
      [
        ['soucastky', 8],
        ['kuze', 2],
        ['drat', 3]
      ],
      [
        ['lozisko', 2],
        ['soucastky', 14],
        ['kuze', 4]
      ]
    ]
  },
  {
    id: 'truhlik',
    cs: 'Zahrádka',
    ic: 'plant',
    prop: 'truhlik',
    fx: ['1 jídlo denně', '2 jídla denně', '4 jídla denně'],
    cost: [
      [
        ['prkna', 3],
        ['brambory', 2]
      ],
      [
        ['prkna', 8],
        ['zarovka', 2],
        ['drat', 3]
      ],
      [
        ['prkna', 14],
        ['zarovka', 5],
        ['drat', 8]
      ]
    ]
  },
  {
    id: 'lekar',
    cs: 'Ošetřovna',
    ic: 'plus',
    prop: 'lekar',
    fx: ['rány se hojí skoro dvakrát rychleji', 'zranění leží zhruba poloviční dobu', 'zraněný je do rána na nohou'],
    cost: [
      [
        ['latka', 4],
        ['obvaz', 2],
        ['prkna', 3]
      ],
      [
        ['zelenka', 3],
        ['obvaz', 5],
        ['latka', 8]
      ],
      [
        ['penicilin', 4],
        ['lekarnicka', 3],
        ['latka', 12]
      ]
    ]
  },
  {
    id: 'zbrojnice',
    cs: 'Zbrojnice',
    ic: 'gun',
    prop: 'zbrojnice',
    fx: ['obrana +15', 'obrana +30', 'obrana +60'],
    cost: [
      [
        ['prkna', 4],
        ['hrebiky', 4],
        ['lano', 1]
      ],
      [
        ['soucastky', 8],
        ['drat', 6],
        ['prkna', 10]
      ],
      [
        ['soucastky', 18],
        ['cihly', 14],
        ['drat', 10]
      ]
    ]
  },
  {
    id: 'vysilacka',
    cs: 'Vysílačka',
    ic: 'radio',
    prop: 'vysilacka',
    fx: ['hlasy uslyšíš o 430 km dál', 'stanici chytíš rychleji a přijde víc lidí', 'slyšíš půl Svazu a obchodníci chodí až před dům'],
    cost: [
      [
        ['elektronka', 3],
        ['drat', 4],
        ['radio', 1]
      ],
      [
        ['elektronka', 8],
        ['drat', 8],
        ['izolepa', 3]
      ],
      [
        ['elektronka', 14],
        ['soucastky', 14],
        ['radio', 2]
      ]
    ]
  },
  {
    id: 'generator',
    cs: 'Generátor',
    ic: 'bolt',
    prop: 'generator',
    fx: ['práce party doma, zahrádka a obrana +25 %', 'práce party doma, zahrádka a obrana +50 %', 'práce party doma, zahrádka a obrana +100 %'],
    cost: [
      [
        ['soucastky', 8],
        ['kanystr', 1],
        ['drat', 4]
      ],
      [
        ['soucastky', 16],
        ['kanystr', 3],
        ['drat', 8]
      ],
      [
        ['soucastky', 28],
        ['kanystr', 5],
        ['elektronka', 8]
      ]
    ]
  }
];
/** Staré spotřebiče: doma to není sklad, ale zásoba součástek. */
export const SPOTREBICE = new Set(['sporak', 'lednice', 'pracka', 'siciak', 'televize']);
/** Co zbude z rozebraného nábytku. */
export const SCRAP: Record<string, [string, number][]> = {
  stul: [
    ['prkna', 2],
    ['hrebiky', 1]
  ],
  kuch_stul: [['prkna', 2]],
  sut: [['cihly', 2]],
  zidle: [['drevo', 1]],
  kreslo: [
    ['latka', 1],
    ['drevo', 1]
  ],
  televize: [
    ['elektronka', 1],
    ['sklo', 1],
    ['drat', 1]
  ],
  piano: [
    ['prkna', 3],
    ['drat', 3]
  ],
  postylka: [['drevo', 2]],
  vana: [['srot', 3]],
  umyvadlo: [['trubka', 1]],
  lampa: [
    ['zarovka', 1],
    ['latka', 1]
  ],
  stenka: [
    ['prkna', 4],
    ['hrebiky', 2]
  ],
  skrin: [
    ['prkna', 3],
    ['hrebiky', 1]
  ],
  knihovna: [
    ['prkna', 3],
    ['hrebiky', 1]
  ],
  postel: [
    ['prkna', 2],
    ['latka', 1]
  ],
  pohovka: [
    ['prkna', 1],
    ['latka', 2]
  ],
  botnik: [
    ['prkna', 2],
    ['hrebiky', 1]
  ],
  linka: [
    ['prkna', 2],
    ['hrebiky', 1]
  ],
  siciak: [
    ['soucastky', 2],
    ['hrebiky', 1]
  ],
  lednice: [
    ['soucastky', 2],
    ['drat', 1]
  ],
  sporak: [['soucastky', 2]],
  pracka: [
    ['soucastky', 3],
    ['drat', 1]
  ]
};
Object.assign(SCRAP, ROZBIT_BYTY);
/** Úkoly na nástěnce: co sehnat, koho zahnat, čím se platí. */
export const JOBI: [string, number][] = [
    ['prkna', 6],
    ['obvaz', 3],
    ['chleb', 3],
    ['drevo', 3],
    ['zarovka', 3],
    ['soucastky', 6],
    ['latka', 6],
    ['cigarety', 8],
    ['baterie', 3],
    ['voda', 4],
    ['elektronka', 2],
    ['kniha', 4],
    ['uhli', 5],
    ['cihly', 6],
    ['hrebiky', 8],
    ['drat', 5],
    ['ocel', 4],
    ['papir', 4],
    ['mouka', 3],
    ['cukr', 3],
    ['caj', 3],
    ['jod', 2],
    ['prasky', 2],
    ['filtr', 2],
    ['izolepa', 2],
    ['lano', 1]
  ],
  /** kdo, kolik jich, od jakého nebezpečí, a jak to stojí na lístku */
  JOBF: [string, number, number, string, string][] = [
    ['pes', 3, 1, 'toulavé psy', 'toulavého psa'],
    ['krysa', 4, 1, 'krysy', 'krysu'],
    ['lupic', 2, 1, 'lupiče', 'lupiče'],
    ['najemnik', 2, 1, 'nájemníky', 'nájemníka'],
    ['vlk', 2, 2, 'vlky', 'vlka'],
    ['maroder', 2, 2, 'marodéry', 'marodéra'],
    ['vojak', 1, 3, 'dezertéry', 'dezertéra']
  ];
/** Co chtějí najít v cizím bytě. */
export const CO_HLEDAJI = [
  'album fotek',
  'babiččiny brýle',
  'dědovy medaile',
  'housle v pouzdře',
  'sešit s recepty',
  'rodný list',
  'snubní prsten',
  'vkladní knížku',
  'dětské brusle',
  'zubní protézu',
  'klec po kanárovi',
  'svazek dopisů'
];
export type Trait = 'poctivy' | 'lakomy' | 'zoufaly' | 'lhar' | 'blazen' | 'drsny' | 'hodny';
export const TRAIT: Record<Trait, [string, string]> = {
  poctivy: ['poctivý', 'check'],
  lakomy: ['lakomý', 'scales'],
  zoufaly: ['zoufalý', 'food'],
  lhar: ['lhář', 'x'],
  blazen: ['blázen', 'ghost'],
  drsny: ['drsný', 'fist'],
  hodny: ['hodný', 'heart']
};
export const SAY = {
  dik: ['To ti nezapomenu.', 'Zachránil{o} jsi mě.', 'Zadarmo? Vážně?'],
  obchod_ok: ['Platí.', 'Dobrý kšeft.', 'Aspoň něco.'],
  obchod_ne: ['Přihoď něco.', 'Málo.', 'Váha nelže.'],
  smlouva: ['No dobře. Ale jen dneska.', 'S tebou jednou zkrachuju.', 'Budiž.'],
  urazka: ['Za tohle? Zbláznil{o} ses.', 'Z toho si uvařím leda čaj.', 'Smlouvej doma s kamny.'],
  najemnik: ['Dobrý večer…', 'Máte čisté boty?', 'Tišeji, prosím.', 'Už hrajou hymnu.', 'Kdo zase nezhasl?']
};
export const PNAMES: [string, boolean][] = [
  ['Boris', false],
  ['Vasil', false],
  ['Arkadij', false],
  ['Stěpan', false],
  ['Míša', false],
  ['Žeňa', false],
  ['Oleg', false],
  ['Rusťa', false],
  ['Ljuda', true],
  ['Taťána', true],
  ['Zina', true],
  ['Galina', true],
  ['Věra', true],
  ['Nina', true],
  ['Klava', true],
  ['Saša', false]
];
export const PORTRAITS: Record<string, { f: boolean; look: Look }> = {
  babka: { f: true, look: C({ body: 'kabat', head: 'satek', face: 'oblicej', female: true, legs: 'valenky', seed: 51 }) },
  deda: { f: false, look: C({ body: 'kozich', head: 'usanka', face: 'vousy', legs: 'valenky', seed: 52 }) },
  obchodnik: { f: false, look: C({ body: 'kozich', head: 'usanka', face: 'vousy', fat: 0.8, seed: 53 }) },
  kluk: { f: false, look: C({ body: 'parka', head: 'cepice', face: 'oblicej', tall: 0.88, seed: 54 }) },
  zek: { f: false, look: C({ body: 'vatnik', head: 'nic', face: 'oblicej', seed: 55 }) },
  vedkyne: { f: true, look: C({ body: 'plast', head: 'kapuce', face: 'respirator', female: true, seed: 56 }) },
  pop: { f: false, look: C({ body: 'kabat', head: 'kapuce', face: 'vousy', col: { body: '#1f1d1f' }, seed: 57 }) },
  maskovany: { f: false, look: C({ body: 'plast', head: 'kapuce', face: 'gp5', seed: 58 }) },
  opilec: { f: false, look: C({ body: 'bunda', head: 'cepice', face: 'vousy', seed: 59 }) },
  doktorka: { f: true, look: C({ body: 'kabat', head: 'satek', face: 'bryle', female: true, seed: 60 }) }
};
/** Práce doma: jméno, ikona a co z ní je. */
export const JOBS: Record<string, [string, string, string]> = {
  hleda: ['Hledá', 'search', 'Nosí domů materiál a jídlo, občas i něco vzácného.'],
  hlida: ['Hlídá', 'gun', 'Při nájezdu střílí a chrání dvůr.'],
  pestuje: ['Pěstuje', 'plant', 'Stará se o zahrádku.'],
  leci: ['Léčí', 'plus', 'Ráno ti vrátí zdraví a zraněné postaví na nohy dřív.'],
  opravuje: ['Opravuje', 'hammer', 'Přes noc spraví stojící stroje, pak opotřebené věci ve skladu.'],
  vyrabi: ['Vyrábí', 'gears', 'Stroje na dvoře jedou rychleji.'],
  vari: ['Vaří', 'pot', 'Ze stejných zásob se nají víc lidí.'],
  prodava: ['Prodává', 'scales', 'Stojí u pultu tvého krámu. Dokud krám nemáš, nosí drobnosti na tržiště.']
};

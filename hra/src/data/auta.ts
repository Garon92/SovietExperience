// Čím se jezdí: co uveze, jak je rychlé, co žere a kudy projede.
export interface AutoD {
  id: string;
  cs: string;
  ic: string;
  cena: number;
  /** kolik beden uveze */ bedny: number;
  /** kilometrů za den */ km: number;
  /** co spálí na sto kilometrů: věc a kusů. Osobní jezdí na benzín z kanystrů, náklaďáky a lodě na naftu */ pali: [string, number] | null;
  mist: number;
  /** jak rychle jede ve sněhu a v bahně */ snih: number;
  bahno: number;
  kudy: 'silnice' | 'koleje' | 'voda' | 'vzduch';
  /** v autě se dá přespat a topit */ teplo: number;
  t: string;
  /** od které velikosti města se prodává */ od: number;
  /** vrak: co je potřeba na opravu */ vrak?: [string, number][];
  /** po kolejích: jakou částí rychlosti projede i rozbitou tratí; chybí = jen po opravené */ rozbita?: number;
  /** těžký stroj bez materiálu: koleje se před ním přendávají zezadu dopředu. Jen s hráčem, řidič na trase to nedělá */ krokem?: number;
  /** kolik lidí chce, aby se hnul: počítá se parta i lidé z města, kde stojí */ lidi?: number;
  /** co je potřeba, když si ho hráč postaví sám, a kolik hodin to trvá */ stavba?: [string, number][];
  hodin?: number;
}
const A = (d: AutoD) => d;
/** Sáně jezdí jen po sněhu a nemají motor. */
export const naSkluz = (t: string) => t === 'sane' || t === 'sobi';
export const AUTA: AutoD[] = [
  A({
    id: 'kolo',
    cs: 'Kolo',
    ic: 'bicykl',
    cena: 70,
    bedny: 0.6,
    km: 170,
    pali: null,
    mist: 1,
    snih: 0.45,
    bahno: 0.5,
    kudy: 'silnice',
    teplo: 0,
    t: 'Nic nežere, ale ve sněhu ho poneseš.',
    od: 1
  }),
  A({
    id: 'sane',
    cs: 'Psí sáně',
    ic: 'dog',
    cena: 160,
    bedny: 4,
    km: 230,
    pali: ['maso', 1],
    mist: 2,
    snih: 1.2,
    bahno: 0,
    kudy: 'silnice',
    teplo: 0,
    t: 'Jen po sněhu. Psi chtějí maso.',
    od: 1
  }),
  A({
    id: 'ural',
    cs: 'Ural se sajdkárou',
    ic: 'moto',
    cena: 850,
    bedny: 4,
    km: 480,
    pali: ['kanystr', 0.24],
    mist: 2,
    snih: 0.6,
    bahno: 0.7,
    kudy: 'silnice',
    teplo: 0,
    t: 'Levný a skoro všude projede.',
    od: 1,
    vrak: [
      ['soucastky', 8],
      ['pneu', 1],
      ['aku', 1]
    ]
  }),
  A({
    id: 'ziguli',
    cs: 'Žiguli',
    ic: 'auto',
    cena: 1900,
    bedny: 9,
    km: 640,
    pali: ['kanystr', 0.34],
    mist: 4,
    snih: 0.6,
    bahno: 0.5,
    kudy: 'silnice',
    teplo: 14,
    t: 'Rodinné auto. Kufr drží na drátu.',
    od: 2,
    vrak: [
      ['soucastky', 14],
      ['pneu', 2],
      ['aku', 1],
      ['kabel', 2]
    ]
  }),
  A({
    id: 'uaz',
    cs: 'Bochánek',
    ic: 'bus',
    cena: 3600,
    bedny: 17,
    km: 560,
    pali: ['kanystr', 0.68],
    mist: 6,
    snih: 0.9,
    bahno: 0.9,
    kudy: 'silnice',
    teplo: 18,
    t: 'Vypadá jak chleba, projede vším.',
    od: 2,
    vrak: [
      ['motor', 1],
      ['pneu', 4],
      ['aku', 1],
      ['soucastky', 20]
    ]
  }),
  A({
    id: 'zil',
    cs: 'ZiL',
    ic: 'truck',
    cena: 8800,
    bedny: 42,
    km: 520,
    pali: ['ropa', 7],
    mist: 3,
    snih: 0.75,
    bahno: 0.65,
    kudy: 'silnice',
    teplo: 16,
    t: 'Náklaďák, na kterém stojí Svaz.',
    od: 3,
    vrak: [
      ['motor', 1],
      ['pneu', 6],
      ['aku', 2],
      ['ocel', 14],
      ['soucastky', 26]
    ]
  }),
  A({
    id: 'kamaz',
    cs: 'KamAZ',
    ic: 'truck',
    cena: 21000,
    bedny: 78,
    km: 600,
    pali: ['ropa', 11],
    mist: 3,
    snih: 0.8,
    bahno: 0.7,
    kudy: 'silnice',
    teplo: 20,
    t: 'Když vezeš opravdu hodně.',
    od: 4
  }),
  A({
    id: 'drezina',
    cs: 'Drezína',
    ic: 'vozik',
    cena: 160,
    bedny: 4,
    km: 230,
    pali: null,
    mist: 3,
    snih: 0.75,
    bahno: 1,
    kudy: 'koleje',
    teplo: 0,
    t: 'Pumpuješ rukama. Projede i rozbitou tratí a cestou ji spravíš.',
    od: 1,
    rozbita: 0.55,
    vrak: [
      ['prkna', 4],
      ['soucastky', 3]
    ],
    stavba: [
      ['ocel', 4],
      ['prkna', 8],
      ['soucastky', 4]
    ],
    hodin: 3
  }),
  A({
    id: 'motorova',
    cs: 'Motorová drezína',
    ic: 'kolej',
    cena: 2100,
    bedny: 18,
    km: 430,
    pali: ['kanystr', 0.4],
    mist: 5,
    snih: 0.85,
    bahno: 1,
    kudy: 'koleje',
    teplo: 13,
    t: 'Budka, motor a vozík za ní. Trať spraví rychleji než ručně.',
    od: 2,
    rozbita: 0.42,
    vrak: [
      ['motor', 1],
      ['soucastky', 12],
      ['aku', 1]
    ],
    stavba: [
      ['motor', 1],
      ['ocel', 10],
      ['prkna', 12],
      ['soucastky', 16],
      ['aku', 1]
    ],
    hodin: 9
  }),
  A({
    id: 'parni',
    cs: 'Parní lokomotiva',
    ic: 'para',
    cena: 17000,
    bedny: 150,
    km: 520,
    pali: ['uhli', 17],
    mist: 14,
    snih: 0.9,
    bahno: 1,
    kudy: 'koleje',
    teplo: 26,
    t: 'Topí se uhlím a je u ní teplo. Rozbitou trať si cestou spraví.',
    od: 3,
    krokem: 0.12,
    lidi: 2,
    vrak: [
      ['ocel', 20],
      ['trubka', 8],
      ['soucastky', 26]
    ]
  }),
  A({
    id: 'vlak',
    cs: 'Dieselový vlak',
    ic: 'train',
    cena: 58000,
    bedny: 320,
    km: 800,
    pali: ['ropa', 13],
    mist: 20,
    snih: 0.95,
    bahno: 1,
    kudy: 'koleje',
    teplo: 24,
    t: 'Uveze půl města. Rozbitou trať si cestou spraví.',
    od: 4,
    krokem: 0.1,
    lidi: 3,
    vrak: [
      ['motor', 3],
      ['ocel', 40],
      ['trubka', 20],
      ['kabel', 24],
      ['soucastky', 60]
    ]
  }),
  A({
    id: 'obrneny',
    cs: 'Obrněný vlak',
    ic: 'tank',
    cena: 120000,
    bedny: 230,
    km: 640,
    pali: ['uhli', 24],
    mist: 30,
    snih: 1,
    bahno: 1,
    kudy: 'koleje',
    teplo: 30,
    t: 'Za jízdy si na něj nikdo netroufne. Koleje si veze s sebou a rozbitou trať spraví za jízdy.',
    od: 9,
    // neprodává se: staví se doma z krajových věcí (data/krajove.ts)
    rozbita: 0.6,
    lidi: 3
  }),
  A({
    id: 'kolos',
    cs: 'Kolos',
    ic: 'tank',
    cena: 260000,
    bedny: 420,
    km: 760,
    pali: ['ropa', 19],
    mist: 34,
    snih: 1,
    bahno: 1,
    kudy: 'koleje',
    teplo: 32,
    t: 'Dva pancéřové díly a věže. Utáhne dvanáct vagonů, na rozbité trati skoro nezpomalí a za jízdy si na něj nikdo netroufne.',
    od: 9,
    // neprodává se: staví se doma jako obrněný vlak
    rozbita: 0.75,
    lidi: 4
  }),
  A({
    id: 'lod',
    cs: 'Loď',
    ic: 'lod',
    cena: 52000,
    bedny: 420,
    km: 460,
    pali: ['ropa', 14],
    mist: 16,
    snih: 0.2,
    bahno: 1,
    kudy: 'voda',
    teplo: 18,
    t: 'Mezi přístavy. V zimě ji sevře led.',
    od: 3
  }),
  A({
    id: 'an2',
    cs: 'An-2',
    ic: 'letadlo',
    cena: 74000,
    bedny: 15,
    km: 2300,
    pali: ['kanystr', 1.8],
    mist: 8,
    snih: 1,
    bahno: 1,
    kudy: 'vzduch',
    teplo: 6,
    // letadlo nikdo neprodává: vrak se opraví, nebo se doma postaví (data/krajove.ts)
    t: 'Sedne na louku, pole i silnici. Do lesa a skal až s uměním Mimo cesty.',
    od: 9
  }),
  // jen jako dárek: neprodává se. Obrázek má na konci atlasu, nové vozidlo patří až za něj
  A({
    id: 'sobi',
    cs: 'Sobí sáně',
    ic: 'sob',
    cena: 240,
    bedny: 5,
    km: 210,
    pali: null,
    mist: 2,
    snih: 1.2,
    bahno: 0,
    kudy: 'silnice',
    teplo: 4,
    t: 'Jen po sněhu. Sobi se nakrmí sami.',
    od: 99
  })
];
/** Osobní vlak nepatří nikomu: jezdí sám po opravené trati a hráč se v něm jen veze. */
export const SPOJ: AutoD = A({
  id: 'spoj',
  cs: 'Osobní vlak',
  ic: 'train',
  cena: 0,
  bedny: 0,
  km: 560,
  pali: null,
  mist: 99,
  snih: 0.95,
  bahno: 1,
  kudy: 'koleje',
  teplo: 26,
  t: 'Jezdí sám po opravené trati. Vezme tě s batohem.',
  od: 99
});
/** Expres přes celou zemi: jezdí, až když je Velká cesta celá. Staví jen ve velkých městech. */
const EXPRES: AutoD = { ...SPOJ, id: 'expres', cs: 'Expres', km: 840, t: 'Od moře k moři. Staví jen ve velkých městech.' };
export const AUT: Record<string, AutoD> = Object.fromEntries([...AUTA, SPOJ, EXPRES].map(a => [a.id, a]));
/** Po kolejích jezdí jen tohle. */
export const poKoleji = (t: string) => AUT[t]?.kudy === 'koleje';
/** Jak se o vozidle mluví ve větě. Hra neříká „auto“ vlaku ani saním. */
const VETY = {
  auto: { z: 'z auta', v: 'v autě', do: 'do auta', ceho: 'auta', plne: 'Auto je plné' },
  vlak: { z: 'z vlaku', v: 've vlaku', do: 'do vlaku', ceho: 'vlaku', plne: 'Vlak je plný' },
  drezina: { z: 'z drezíny', v: 'na drezíně', do: 'na drezínu', ceho: 'drezíny', plne: 'Drezína je plná' },
  sane: { z: 'ze saní', v: 'na saních', do: 'na sáně', ceho: 'saní', plne: 'Sáně jsou plné' },
  kolo: { z: 'z kola', v: 'na kole', do: 'na kolo', ceho: 'kola', plne: 'Na kolo se víc nevejde' },
  lod: { z: 'z lodi', v: 'na lodi', do: 'na loď', ceho: 'lodi', plne: 'Loď je plná' },
  letadlo: { z: 'z letadla', v: 'v letadle', do: 'do letadla', ceho: 'letadla', plne: 'Letadlo je plné' }
};
const DRUH_V: Record<string, keyof typeof VETY> = {
  drezina: 'drezina',
  motorova: 'drezina',
  parni: 'vlak',
  vlak: 'vlak',
  obrneny: 'vlak',
  kolos: 'vlak',
  spoj: 'vlak',
  sane: 'sane',
  sobi: 'sane',
  kolo: 'kolo',
  lod: 'lod',
  an2: 'letadlo'
};
/** „z vlaku“, „v autě“, „do letadla“… Kdo nemá vozidlo, toho se to týká jako auta. */
export const veVete = (t: string | undefined, pad: keyof (typeof VETY)['auto']): string => VETY[(t && DRUH_V[t]) || 'auto'][pad];
/** Pod kolik procent už vůz sám nejede. */
export const NEJEDE = 8;
/** Na čem se cestou nic nerozbije: šlape se, nebo to táhnou zvířata, a spoj řídí někdo jiný. */
export const NEKAZI_SE = new Set(['kolo', 'sane', 'sobi', 'spoj', 'expres']);
export interface VylD {
  id: string;
  cs: string;
  ic: string;
  t: string;
  c: [string, number][];
  /** pro která auta ne */ ne?: string[];
}
/** Jak se úprava jmenuje a co dělá zrovna na tomhle stroji: drezína nemá korbu ani řetězy. */
export const vylT = (v: VylD, t: string): VylD =>
  !poKoleji(t)
    ? v.id === 'kulomet' && KDE_KULOMET[t]
      ? { ...v, cs: KDE_KULOMET[t] }
      : v.id === 'korba' && t === 'lod'
        ? { ...v, cs: 'Delší podpalubí' }
        : v
    : v.id === 'korba'
      ? { ...v, cs: 'Delší plošina' }
      : v.id === 'pluh'
        ? { ...v, cs: 'Pluh', t: 'sníh nezdrží' }
        : v;
/** Kde kulomet doopravdy stojí, když střechu nemá. */
const KDE_KULOMET: Record<string, string> = { lod: 'Kulomet na přídi', an2: 'Kulomet na hřbetě' };
/** Topí se v něm uhlím: má kotel, komín a píšťalu. Ostatní mají motor. */
export const naUhli = (t?: string) => !!t && AUT[t]?.pali?.[0] === 'uhli';
/** Vylepšení auta, nejvýš tři na kus. */
export const VYLEPSENI: VylD[] = [
  {
    id: 'nadrz',
    cs: 'Úsporný motor',
    ic: 'fuel',
    t: 'spálí o třetinu míň',
    c: [
      ['soucastky', 10],
      ['trubka', 4]
    ],
    ne: ['kolo', 'sane', 'sobi', 'drezina']
  },
  {
    id: 'korba',
    cs: 'Delší korba',
    ic: 'crate',
    t: 'uveze o třetinu víc',
    c: [
      ['prkna', 14],
      ['ocel', 6],
      ['hrebiky', 12]
    ],
    ne: ['an2']
  },
  {
    id: 'pancir',
    cs: 'Plechy',
    ic: 'shield',
    t: 'přepadení bolí o polovinu míň',
    c: [
      ['ocel', 16],
      ['srot', 10]
    ],
    ne: ['kolo', 'sane', 'sobi', 'drezina', 'an2', 'obrneny']
  },
  {
    id: 'kulomet',
    cs: 'Kulomet na střeše',
    ic: 'kulomet',
    t: 'lupiči si to rozmyslí',
    c: [
      ['kulomet', 1],
      ['ocel', 4],
      ['lozisko', 1]
    ],
    ne: ['kolo', 'sane', 'sobi', 'drezina', 'obrneny']
  },
  {
    id: 'pluh',
    cs: 'Pluh a řetězy',
    ic: 'snow',
    t: 'sníh a bahno nezdrží',
    c: [
      ['ocel', 10],
      ['srot', 8]
    ],
    ne: ['kolo', 'sane', 'sobi', 'lod', 'an2']
  },
  {
    id: 'kamna',
    cs: 'Kamínka',
    ic: 'fire',
    t: 'uvnitř je o 14 stupňů tepleji',
    c: [
      ['ocel', 4],
      ['trubka', 2],
      ['cihly', 6]
    ],
    ne: ['kolo', 'sane', 'sobi', 'drezina']
  },
  {
    id: 'skrys',
    cs: 'Dvojité dno',
    ic: 'secret',
    t: 'půlku nákladu nikdo neuvidí',
    c: [
      ['ocel', 4],
      ['prkna', 6],
      ['hrebiky', 8]
    ],
    ne: ['kolo', 'sane', 'sobi', 'drezina']
  },
  {
    id: 'radio',
    cs: 'Vysílačka',
    ic: 'radio',
    t: 'po cestě slyšíš ceny',
    c: [
      ['radio', 1],
      ['drat', 6],
      ['aku', 1]
    ],
    ne: ['kolo', 'sane', 'sobi', 'drezina']
  }
];
export const VYL: Record<string, VylD> = Object.fromEntries(VYLEPSENI.map(v => [v.id, v]));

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
}
const A = (d: AutoD) => d;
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
    id: 'vlak',
    cs: 'Vlak',
    ic: 'train',
    cena: 58000,
    bedny: 320,
    km: 800,
    pali: ['uhli', 26],
    mist: 20,
    snih: 0.95,
    bahno: 1,
    kudy: 'koleje',
    teplo: 26,
    t: 'Jen po opravené trati. Uveze půl města.',
    od: 4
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
    t: 'Sedne i na louku. Trochu se třese.',
    od: 4
  })
];
export const AUT: Record<string, AutoD> = Object.fromEntries(AUTA.map(a => [a.id, a]));
export interface VylD {
  id: string;
  cs: string;
  ic: string;
  t: string;
  c: [string, number][];
  /** pro která auta ne */ ne?: string[];
}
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
    ne: ['kolo', 'sane']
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
    ne: ['kolo', 'sane', 'an2']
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
    ne: ['kolo', 'sane']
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
    ne: ['kolo', 'sane', 'lod', 'an2']
  },
  {
    id: 'kamna',
    cs: 'Kamínka',
    ic: 'fire',
    t: 'na cestě neprochladneš',
    c: [
      ['ocel', 4],
      ['trubka', 2],
      ['cihly', 6]
    ],
    ne: ['kolo', 'sane']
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
    ne: ['kolo', 'sane']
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
    ne: ['kolo', 'sane']
  }
];
export const VYL: Record<string, VylD> = Object.fromEntries(VYLEPSENI.map(v => [v.id, v]));

// Vylepšování vlaku: čtrnáct míst, na každém až tři stupně, a k tomu nátěr, vzor a ozdoba na čele. Všechno je na vlaku vidět.
// Stupně se ukládají do Auto.up (první stupeň má stejné jméno jako úprava auta), takže je zná jízda, trasy i 3D modely.
export interface Stup {
  id: string;
  cs: string;
  /** co to udělá, jednou větou */ t: string;
  rub: number;
  c: [string, number][];
  /** kolik hodin se montuje */ h: number;
}
export interface SlotD {
  id: string;
  cs: string;
  ic: string;
  /** na lokomotivě, nebo na všech vozech */ kde: 'lok' | 'vuz';
  L: Stup[];
  /** kde to nejde: obrněný vlak už pancíř a věže má */ ne?: string[];
}
const c = (s: string): [string, number][] => s.split(' ').map(x => [x.split(':')[0], +(x.split(':')[1] || 1)]);
export const SLOTY: SlotD[] = [
  {
    id: 'stroj',
    cs: 'Stroj',
    ic: 'tacho',
    kde: 'lok',
    L: [
      { id: 'stroj', cs: 'Seřízený stroj', t: 'Vlak jede o 12 % rychleji.', rub: 1400, c: c('soucastky:18 trubka:6 lozisko:4'), h: 4 },
      { id: 'stroj2', cs: 'Přeplňovaný stroj', t: 'Vlak jede o čtvrtinu rychleji.', rub: 7200, c: c('motor:2 trubka:14 lozisko:10 cu:12'), h: 9 },
      { id: 'stroj3', cs: 'Turbína', t: 'Vlak jede o 42 % rychleji. Je ji slyšet.', rub: 34000, c: c('turbina:2 titan:8 trafo:1 kabel:14'), h: 16 }
    ]
  },
  {
    id: 'tah',
    cs: 'Kola a spřáhla',
    ic: 'podvozek',
    kde: 'lok',
    L: [
      { id: 'tah', cs: 'Silná spřáhla', t: 'Utáhne o vagon víc.', rub: 1200, c: c('ocel:24 lozisko:6'), h: 4 },
      { id: 'tah2', cs: 'Nová dvojkolí', t: 'Utáhne o dva vagony víc.', rub: 6400, c: c('ocel:60 lozisko:18 motor:1'), h: 9 },
      { id: 'tah3', cs: 'Hnané podvozky', t: 'Utáhne o tři vagony víc.', rub: 26000, c: c('motor:4 lozisko:32 titan:5 hlinik:20'), h: 14 }
    ]
  },
  {
    id: 'nadrz',
    cs: 'Palivo',
    ic: 'fuel',
    kde: 'lok',
    L: [
      { id: 'nadrz', cs: 'Úsporný motor', t: 'Spálí o třetinu míň.', rub: 700, c: c('soucastky:10 trubka:4'), h: 3 },
      { id: 'nadrz2', cs: 'Postranní nádrže', t: 'Spálí o 45 % míň.', rub: 5200, c: c('ocel:36 trubka:16 hlinik:10'), h: 7 },
      { id: 'nadrz3', cs: 'Výměník tepla', t: 'Spálí ani ne polovinu.', rub: 18000, c: c('cip:3 civka:12 trafo:1 cu:24'), h: 12 }
    ]
  },
  {
    id: 'korba',
    cs: 'Náklad',
    ic: 'krabice',
    kde: 'lok',
    L: [
      { id: 'korba', cs: 'Nástavby', t: 'Uveze o třetinu víc.', rub: 700, c: c('prkna:14 ocel:6 hrebiky:12'), h: 3 },
      { id: 'korba2', cs: 'Vysoké bočnice', t: 'Uveze o 60 % víc.', rub: 5600, c: c('prkna:60 ocel:40 hrebiky:60'), h: 7 },
      { id: 'korba3', cs: 'Kontejnery a jeřáb', t: 'Uveze o 90 % víc.', rub: 19000, c: c('motor:2 ocel:100 lano:20 lozisko:10'), h: 12 }
    ]
  },
  {
    id: 'pluh',
    cs: 'Předek',
    ic: 'snow',
    kde: 'lok',
    L: [
      { id: 'pluh', cs: 'Pluh', t: 'Sníh vlak nezdrží.', rub: 600, c: c('ocel:10 srot:8'), h: 3 },
      { id: 'pluh2', cs: 'Klín', t: 'Snáz prorazí každého, kdo se postaví na trať.', rub: 4800, c: c('ocel:48 kolej:6'), h: 7 },
      { id: 'pluh3', cs: 'Sněhová fréza', t: 'Projede i zapadlou trať a uklidí ji.', rub: 15500, c: c('motor:3 ocel:60 lozisko:14'), h: 12 }
    ]
  },
  {
    id: 'svetla',
    cs: 'Světla',
    ic: 'lucerna',
    kde: 'lok',
    L: [
      { id: 'svetla', cs: 'Silný reflektor', t: 'V noci vlak přepadnou o pětinu míň.', rub: 700, c: c('zarovka:4 aku:1 kabel:3'), h: 2 },
      {
        id: 'svetla2',
        cs: 'Řada reflektorů',
        t: 'V noci vlak přepadnou o třetinu míň.',
        rub: 4200,
        c: c('zarovka:10 hlinik:8 kabel:8 civka:4'),
        h: 5
      },
      {
        id: 'svetla3',
        cs: 'Světlomet na střeše',
        t: 'Přepadnou ho o polovinu míň a oslepené zaskočíš.',
        rub: 13500,
        c: c('elektronka:8 trafo:1 hlinik:14 aku:4'),
        h: 9
      }
    ]
  },
  {
    id: 'pancir',
    cs: 'Pancíř',
    ic: 'shield',
    kde: 'lok',
    ne: ['obrneny'],
    L: [
      { id: 'pancir', cs: 'Plechy', t: 'Přepadení bolí o polovinu míň.', rub: 900, c: c('ocel:16 srot:10'), h: 3 },
      { id: 'pancir2', cs: 'Pancéřové pláty', t: 'Přepadení bolí o tři čtvrtiny míň.', rub: 8200, c: c('ocel:90 svarecka:2'), h: 10 },
      {
        id: 'pancir3',
        cs: 'Pevnost na kolech',
        t: 'Skoro nic ho nepoškodí a troufne si jich míň.',
        rub: 28000,
        c: c('titan:10 ocel:140 svarecka:3'),
        h: 16
      }
    ]
  },
  {
    id: 'kulomet',
    cs: 'Zbraně',
    ic: 'kulomet',
    kde: 'lok',
    ne: ['obrneny'],
    L: [
      { id: 'kulomet', cs: 'Kulomet na střeše', t: 'Lupiči si to rozmyslí.', rub: 1500, c: c('kulomet:1 ocel:4 lozisko:1'), h: 3 },
      { id: 'kulomet2', cs: 'Dvojče ve věži', t: 'Kdo do vlaku vleze, je už zraněný.', rub: 9500, c: c('kulomet:2 ocel:40 lozisko:8'), h: 8 },
      { id: 'kulomet3', cs: 'Dělová věž', t: 'Kdo do vlaku vleze, sotva stojí.', rub: 36000, c: c('hlaven:1 motor:1 ocel:90 lozisko:16'), h: 16 }
    ]
  },
  {
    id: 'pistala',
    cs: 'Houkačka',
    ic: 'sirena',
    kde: 'lok',
    L: [
      { id: 'pistala', cs: 'Trojhlas', t: 'Zahoukáš a kdo jde po kolejích, zdrží se o hodinu.', rub: 500, c: c('cu:6 trubka:3'), h: 2 },
      { id: 'pistala2', cs: 'Parníková siréna', t: 'Zahoukáš a o tři hodiny se zdrží.', rub: 3600, c: c('cu:16 trubka:10 ocel:12'), h: 4 },
      {
        id: 'pistala3',
        cs: 'Parní varhany',
        t: 'Zahrají přes celý kraj. O šest hodin se zdrží.',
        rub: 12000,
        c: c('cu:40 trubka:24 lozisko:4'),
        h: 9
      }
    ]
  },
  {
    id: 'radio',
    cs: 'Vysílačka',
    ic: 'radio',
    kde: 'lok',
    L: [
      { id: 'radio', cs: 'Vysílačka', t: 'Po cestě slyšíš ceny.', rub: 500, c: c('radio:1 drat:6 aku:1'), h: 2 },
      {
        id: 'radio2',
        cs: 'Stožár',
        t: 'Ohlásí vlak dopředu. Cestující zaplatí o čtvrtinu víc.',
        rub: 5400,
        c: c('elektronka:10 kabel:12 trafo:1'),
        h: 6
      }
    ]
  },
  {
    id: 'skrys',
    cs: 'Skrýš',
    ic: 'secret',
    kde: 'lok',
    L: [{ id: 'skrys', cs: 'Dvojité dno', t: 'Půlku nákladu nikdo neuvidí.', rub: 600, c: c('ocel:4 prkna:6 hrebiky:8'), h: 3 }]
  },
  {
    id: 'kamna',
    cs: 'Topení',
    ic: 'fire',
    kde: 'vuz',
    L: [
      { id: 'kamna', cs: 'Kamínka', t: 'Na cestě je o 14 stupňů tepleji.', rub: 400, c: c('ocel:4 trubka:2 cihly:6'), h: 2 },
      { id: 'kamna2', cs: 'Radiátory', t: 'O 24 stupňů tepleji ve všech vozech.', rub: 4400, c: c('trubka:24 ocel:20 cu:10'), h: 6 },
      {
        id: 'kamna3',
        cs: 'Dvojitá okna',
        t: 'O 34 stupňů tepleji a parta má lepší náladu.',
        rub: 14000,
        c: c('latka:40 hlinik:16 kozesina:8 trubka:12'),
        h: 10
      }
    ]
  },
  {
    id: 'odpr',
    cs: 'Odpružení',
    ic: 'kolo',
    kde: 'vuz',
    L: [
      { id: 'odpr', cs: 'Nové pružiny', t: 'O třetinu míň poruch.', rub: 900, c: c('lozisko:8 ocel:14 guma:6'), h: 3 },
      { id: 'odpr2', cs: 'Gumové tlumiče', t: 'O polovinu míň poruch a tišší jízda.', rub: 5200, c: c('lozisko:20 guma:16 ocel:30'), h: 7 },
      { id: 'odpr3', cs: 'Vzduchové odpružení', t: 'O 70 % míň poruch. Vlak pluje.', rub: 17500, c: c('titan:6 lozisko:30 guma:24 hlinik:12'), h: 11 }
    ]
  },
  {
    id: 'osv',
    cs: 'Osvětlení vozů',
    ic: 'bulb',
    kde: 'vuz',
    L: [
      { id: 'osv', cs: 'Lucerny u dveří', t: 'Cestující zaplatí o 15 % víc.', rub: 400, c: c('zarovka:6 kabel:4'), h: 2 },
      { id: 'osv2', cs: 'Žárovky podél střechy', t: 'Cestující zaplatí o 35 % víc.', rub: 3800, c: c('zarovka:30 kabel:14 aku:2'), h: 5 },
      { id: 'osv3', cs: 'Svítící pásy', t: 'Cestující zaplatí o 60 % víc.', rub: 13000, c: c('elektronka:16 trafo:2 kabel:24 zarovka:40'), h: 9 }
    ]
  }
];
export const SLOT: Record<string, SlotD> = Object.fromEntries(SLOTY.map(s => [s.id, s]));
/** Který stupeň a na kterém místě je co. */
export const STUP: Record<string, { s: SlotD; n: number; d: Stup }> = Object.fromEntries(
  SLOTY.flatMap(s => s.L.map((d, i) => [d.id, { s, n: i + 1, d }] as const))
);
/** Kolik stojí práce a materiál podle toho, jak velký stroj to je: [rubly, materiál]. */
export const VELIKOST: Record<string, [number, number]> = { motorova: [0.35, 0.5], parni: [0.85, 1], vlak: [1, 1], obrneny: [1.25, 1.2] };

/** Kolikátý stupeň vlak na tom místě má; 0 = nic. */
export const stupen = (up: string[] | undefined, slot: string): number => {
  let n = 0;
  if (up) for (const d of SLOT[slot].L) if (up.includes(d.id)) n = STUP[d.id].n;
  return n;
};
// ——— co stupně dělají ———
export const rychlU = (up?: string[]) => [1, 1.12, 1.25, 1.42][stupen(up, 'stroj')];
export const usporaU = (up?: string[]) => [1, 0.67, 0.55, 0.42][stupen(up, 'nadrz')];
export const korbaU = (up?: string[]) => [1, 1.33, 1.6, 1.9][stupen(up, 'korba')];
export const teploU = (up?: string[]) => [0, 14, 24, 34][stupen(up, 'kamna')];
/** kolik škody z přepadení projde */ export const ranaU = (up?: string[]) => [1, 0.5, 0.25, 0.1][stupen(up, 'pancir')];
/** kolik nočních přepadení zbude */ export const nocU = (up?: string[]) => [1, 0.8, 0.66, 0.5][stupen(up, 'svetla')];
export const poruchU = (up?: string[]) => [1, 0.67, 0.5, 0.3][stupen(up, 'odpr')];
/** s kolika životy nastoupí ten, kdo do vlaku vleze */ export const zivotU = (up?: string[]) => [1, 1, 0.8, 0.6][stupen(up, 'kulomet')];
export const cestU = (up?: string[]) => [1, 1.15, 1.35, 1.6][stupen(up, 'osv')] * (stupen(up, 'radio') > 1 ? 1.25 : 1);
/** o kolik hodin zahoukání zdrží toho, kdo jde ke stojícímu vlaku */ export const houkU = (up?: string[]) => [0, 1, 3, 6][stupen(up, 'pistala')];

/** Čím vlak houká. */
export const hlasV = (up?: string[]) => (['houkani', 'pistala1', 'pistala2', 'pistala3'] as const)[stupen(up, 'pistala')];

// ——— vzhled ———
export interface VzhledD {
  id: string;
  cs: string;
  /** barva */ b?: string;
  cena: number;
}
/** Lak celé soupravy. */
export const LAKY: VzhledD[] = [
  { id: 'les', cs: 'Lesní zeleň', b: '#2f6045', cena: 300 },
  { id: 'noc', cs: 'Půlnoční modř', b: '#2a4270', cena: 300 },
  { id: 'vino', cs: 'Vínová', b: '#7a2a36', cena: 300 },
  { id: 'saze', cs: 'Saze', b: '#33343a', cena: 300 },
  { id: 'smetana', cs: 'Smetana', b: '#cbbd94', cena: 400 },
  { id: 'horcice', cs: 'Hořčice', b: '#bd8c2c', cena: 400 },
  { id: 'tyrkys', cs: 'Tyrkys', b: '#2b8280', cena: 600 },
  { id: 'svestka', cs: 'Švestka', b: '#563c72', cena: 600 },
  { id: 'med', cs: 'Měděná', b: '#a8623a', cena: 900 },
  { id: 'stribro', cs: 'Stříbrná', b: '#9ba5a9', cena: 1200 },
  { id: 'snih', cs: 'Čerstvý sníh', b: '#d8dcd8', cena: 1500 }
];
export const PRUHY: VzhledD[] = [
  { id: 'zlata', cs: 'Zlatá', b: '#e2b850', cena: 250 },
  { id: 'bila', cs: 'Bílá', b: '#ece6d2', cena: 120 },
  { id: 'cervena', cs: 'Červená', b: '#c8402c', cena: 120 },
  { id: 'oranz', cs: 'Oranžová', b: '#de7a2c', cena: 120 },
  { id: 'tyrk', cs: 'Tyrkysová', b: '#52b8ae', cena: 180 },
  { id: 'modra', cs: 'Modrá', b: '#4f82c4', cena: 120 },
  { id: 'cerna', cs: 'Černá', b: '#1e1d1d', cena: 120 }
];
export const VZORY: VzhledD[] = [
  { id: 'dva', cs: 'Dva pruhy', cena: 400 },
  { id: 'blesk', cs: 'Blesk', cena: 700 },
  { id: 'vlny', cs: 'Vlny', cena: 900 },
  { id: 'sach', cs: 'Šachovnice', cena: 900 },
  { id: 'tajga', cs: 'Tajga', cena: 1400 },
  { id: 'hory', cs: 'Hory', cena: 1400 },
  { id: 'plameny', cs: 'Plameny', cena: 2200 },
  { id: 'hvezdy', cs: 'Hvězdná noc', cena: 2600 }
];
export const CELA: VzhledD[] = [
  { id: 'venec', cs: 'Jedlový věnec', cena: 300 },
  { id: 'lampion', cs: 'Červená lucerna', cena: 500 },
  { id: 'parohy', cs: 'Parohy', cena: 900 },
  { id: 'kotva', cs: 'Kotva', cena: 1100 },
  { id: 'lebka', cs: 'Vlčí lebka', cena: 1600 },
  { id: 'sova', cs: 'Sova', cena: 2400 },
  { id: 'slunce', cs: 'Měděné slunce', cena: 4200 },
  { id: 'kridla', cs: 'Křídla', cena: 6500 }
];
export type Vzhl = 'b' | 'p' | 'v' | 'c';
export const VZHLED: Record<Vzhl, { cs: string; L: VzhledD[]; zadny: string }> = {
  b: { cs: 'Lak', L: LAKY, zadny: 'Původní' },
  p: { cs: 'Pruh', L: PRUHY, zadny: 'Původní' },
  v: { cs: 'Vzor', L: VZORY, zadny: 'Jeden pruh' },
  c: { cs: 'Ozdoba na čele', L: CELA, zadny: 'Nic' }
};
/** Co má vlak zvolené: v `up` je to jako 'b:noc'. */
export const vzhled = (up: string[] | undefined, k: Vzhl): string => up?.find(u => u.startsWith(k + ':'))?.slice(2) || '';
export const barvaV = (up: string[] | undefined, k: 'b' | 'p'): string | undefined => VZHLED[k].L.find(x => x.id === vzhled(up, k))?.b;
/** Úprava, kterou má smysl prodat: nátěr a jméno ne. */
export const jeUprava = (u: string) => !u.includes(':');

const AZ: Record<string, string> = { a: 'А', b: 'Б', c: 'Ц', d: 'Д', e: 'Е', f: 'Ф', g: 'Г', h: 'Г', i: 'И', j: 'Й', k: 'К', l: 'Л', m: 'М', n: 'Н', o: 'О', p: 'П', q: 'К', r: 'Р', s: 'С', t: 'Т', u: 'У', v: 'В', w: 'В', x: 'Х', y: 'Ы', z: 'З', č: 'Ч', š: 'Ш', ž: 'Ж', ě: 'Е', ř: 'Р' }; // prettier-ignore
/** Jméno vlaku azbukou, jak ho malíř napíše na bok. */
export const azbuka = (s: string) =>
  [...s.toLowerCase().replace(/ch/g, 'x')]
    .map(z => AZ[z] ?? AZ[z.normalize('NFD')[0]] ?? (/[0-9 -]/.test(z) ? z : /[а-яё]/.test(z) ? z.toUpperCase() : ''))
    .join('')
    .trim()
    .slice(0, 14);
/** Co všechno má model ukázat: úpravy, nátěr a jméno, když ho vlak má. */
export const upV = (a: { up?: string[]; jm?: string; t: string }): string[] =>
  VELIKOST[a.t] && a.jm && azbuka(a.jm) ? [...(a.up || []), 'j:' + azbuka(a.jm)] : a.up || [];

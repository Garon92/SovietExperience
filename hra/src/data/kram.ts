// POZOR, PROZRAZUJE: kdo chodí nakupovat do hráčova krámu, co chce a co se u pultu může přihodit.
export type DruhK = 'babka' | 'delnik' | 'matka' | 'lovec' | 'remeslnik' | 'student' | 'cestovatel' | 'sberatel' | 'dite';
export interface LideK {
  cs: [string, string];
  /** co kupují, podle druhu věci */ co: Record<string, number>;
  /** kolik mají v kapse */ pen: [number, number];
  /** kolikrát víc než obvyklou cenu ještě zaplatí */ och: [number, number];
  /** jak často přijdou do stánku, krámu a univermagu */ v: [number, number, number];
  vek?: [number, number];
  zena?: boolean;
}
export const LIDE_K: Record<DruhK, LideK> = {
  babka: { cs: ['Dědek', 'Bábuška'], co: { jidlo: 6, leky: 2, odev: 1, cennost: 0.5 }, pen: [5, 22], och: [0.85, 1.15], v: [6, 5, 5], vek: [61, 90] },
  delnik: {
    cs: ['Dělník', 'Dělnice'],
    co: { jidlo: 4, nastroj: 3, material: 2, odev: 1 },
    pen: [10, 48],
    och: [0.95, 1.3],
    v: [6, 6, 6],
    vek: [20, 60]
  },
  matka: { cs: ['Táta', 'Máma'], co: { jidlo: 5, leky: 2, odev: 3, cennost: 0.6 }, pen: [10, 52], och: [0.9, 1.25], v: [5, 6, 6], vek: [22, 45] },
  lovec: {
    cs: ['Lovec', 'Lovkyně'],
    co: { naboje: 4, zbran: 2, nastroj: 2, odev: 2, jidlo: 1 },
    pen: [24, 190],
    och: [1, 1.4],
    v: [2, 3, 3],
    vek: [20, 60]
  },
  remeslnik: { cs: ['Řemeslník', 'Řemeslnice'], co: { material: 6, nastroj: 3 }, pen: [18, 150], och: [0.95, 1.35], v: [2, 4, 5], vek: [25, 65] },
  student: { cs: ['Student', 'Studentka'], co: { cennost: 3, jidlo: 2, odev: 1 }, pen: [6, 34], och: [0.9, 1.3], v: [2, 3, 4], vek: [17, 25] },
  cestovatel: {
    cs: ['Pocestný', 'Pocestná'],
    co: { jidlo: 3, odev: 2, leky: 2, nastroj: 1, cennost: 2 },
    pen: [30, 170],
    och: [1.1, 1.7],
    v: [1, 3, 5],
    vek: [20, 65]
  },
  sberatel: { cs: ['Sběratel', 'Sběratelka'], co: { cennost: 6, zbran: 1 }, pen: [80, 480], och: [1.2, 2], v: [0.3, 1.2, 3], vek: [35, 80] },
  dite: { cs: ['Kluk', 'Holka'], co: { jidlo: 3, cennost: 2 }, pen: [1, 11], och: [0.9, 1.4], v: [2, 2, 2], vek: [8, 14] }
};
export const KAT_K: [string, string, string][] = [
  ['jidlo', 'Jídlo', 'food'],
  ['leky', 'Léky', 'pills'],
  ['zbran', 'Zbraně', 'swords'],
  ['naboje', 'Náboje', 'ammo'],
  ['odev', 'Oděv', 'body'],
  ['nastroj', 'Nářadí', 'wrench'],
  ['material', 'Materiál', 'gears'],
  ['cennost', 'Cennosti', 'matr']
];
/** Obor krámu: kdo shání něco jiného, projde kolem; kdo hledá právě tohle, přijde i z druhého konce města. */
export interface Obor {
  cs: string;
  ic: string;
  kat: string[];
  /** čím je jiný, jednou větou */ t: string;
}
export const OBORY: Record<string, Obor> = {
  leky: { cs: 'Lékárna', ic: 'pills', kat: ['leky'], t: 'Noční okénko: zvoní se i po zavírací době a v noci se neptají na cenu.' },
  jidlo: { cs: 'Potraviny', ic: 'food', kat: ['jidlo'], t: 'Ráno do deseti stojí před krámem fronta.' },
  dilna: { cs: 'Železářství', ic: 'wrench', kat: ['nastroj', 'material'], t: 'Řemeslníci berou materiál ve velkém.' },
  lov: { cs: 'Lovecké potřeby', ic: 'swords', kat: ['zbran', 'naboje'], t: 'Lovci zaplatí víc než jinde.' },
  odev: { cs: 'Oděvy', ic: 'body', kat: ['odev'], t: 'Když mrzne, chodí dvakrát tolik lidí.' },
  starina: { cs: 'Starožitnosti', ic: 'matr', kat: ['cennost'], t: 'Sběratelé přijedou i z daleka.' }
};
export const KRAMY: {
  cs: string;
  k: string;
  mist: number;
  kus: number;
  lidi: number;
  cena: [string, number][];
  rub: number;
  obyv: number;
  t: string;
}[] = [
  {
    cs: 'Stánek',
    k: 'kram1',
    mist: 8,
    kus: 24,
    lidi: 9,
    cena: [
      ['prkna', 14],
      ['hrebiky', 12],
      ['latka', 6],
      ['zarovka', 2]
    ],
    rub: 0,
    obyv: 0,
    t: 'Pult, plachta a dvě žárovky.'
  },
  {
    cs: 'Krám',
    k: 'kram2',
    mist: 20,
    kus: 80,
    lidi: 24,
    cena: [
      ['prkna', 40],
      ['cihly', 60],
      ['cement', 10],
      ['sklo', 12],
      ['drat', 14],
      ['zarovka', 6]
    ],
    rub: 400,
    obyv: 10,
    t: 'Výloha, pokladna a štít s žárovkami.'
  },
  {
    cs: 'Univermag',
    k: 'kram3',
    mist: 44,
    kus: 300,
    lidi: 56,
    cena: [
      ['panel', 14],
      ['ocel', 24],
      ['sklo', 40],
      ['kabel', 8],
      ['elektronka', 6],
      ['zarovka', 12]
    ],
    rub: 3500,
    obyv: 60,
    t: 'Dvě patra, figuríny a neon, který je vidět přes celé město.'
  }
];
/** Jména na štít: azbuka, česky. */
export const JMENA_K: [string, string][] = [
  ['ЗАРЯ', 'Záře'],
  ['УЮТ', 'Útulno'],
  ['РАССВЕТ', 'Úsvit'],
  ['ПОЛЯРИС', 'Polárka'],
  ['ВОСТОК', 'Východ'],
  ['КОСМОС', 'Kosmos'],
  ['РАДУГА', 'Duha'],
  ['СНЕЖИНКА', 'Sněhová vločka'],
  ['ГАСТРОНОМ', 'Lahůdky'],
  ['УНИВЕРМАГ', 'Univermag']
];
// ——— co říkají ———
export const RECI: Record<string, string[]> = {
  kup: [
    'Tohle, prosím.',
    'Zabal mi to do novin.',
    'Rychle, než mi zmrznou prsty.',
    'Konečně! Sháním to týden.',
    'Dneska si dopřeju.',
    'Voní to tu jako dřív.',
    'Jedno pro mě. A nikomu ani slovo.',
    'Viděl{|a} jsem tvoje světlo až od řeky.',
    'Tak přece jen někdo otevřel krám.'
  ],
  smlouva: [
    'Za tolik? Dám ti {da}.',
    'Na trhu je to za {da}.',
    'Mám jen {da}. Víc ne.',
    'Pro stálého zákazníka… {da}?',
    'Sleva pro {starého|starou} {vojáka|sestřičku}? Řekněme {da}.',
    'Podívej, je to trochu omlácené. {da}.',
    'Dřív to stálo dvacet kopějek! {da} a dost.'
  ],
  sehnal: [
    'Tohle nikdo nemá: {co}. Zaplatím {da}. Počkám do {do}.',
    'Prý seženeš všechno. I tohle? {co}. Dám {da}.',
    'Mám tu lístek od ženy: {co}. {da}, když to bude do {do}.',
    'Potřebuju jednu věc: {co}. Za {da}. Neptej se proč.'
  ],
  dite: [
    'Máma říkala, že jeden nestojí nic.',
    'Já mám jenom {da}. A tohle.',
    'To je pro ségru. Má narozeniny.',
    'Tohle by stačilo i napůl. Prosím.',
    'Když ti zazpívám, dáš mi to?'
  ],
  dluh: [
    'Zaplatím v neděli. Na mou duši.',
    'Peníze dorazí vlakem. Zapiš mi to.',
    'Doma nic nezbylo. Vrátím to, slibuju.',
    'Dědo vždycky psal na futra. Napiš si mě taky.'
  ],
  nabizi: [
    'Nekoupíš tohle? Dej mi {da} a je to tvoje.',
    'Leželo to po dědovi. {da} a neuvidíš mě.',
    'Potřebuju na lístek. {da}?',
    '{Našel|Našla} jsem to ve sklepě. {da}.',
    'Neptej se, odkud to je. {da}.',
    'Mně už to k ničemu není. {da} a jsme si kvit.'
  ],
  vymena: ['Rubly nemám. Vem si radši tohle.', 'Co takhle výměna?', 'Doma mi to jen překáží. Vyměníme?', 'Peníze jsou papír. Věc je věc.'],
  bohac: [
    'Co máš nejdražšího? Beru, i s přirážkou.',
    'Sbírám takové věci. Dám {da}.',
    'Neptej se, komu to vezu. {da} a balíme.',
    'Přesně tohle stálo u nás na klavíru. {da}.'
  ],
  velke: ['Celý barák se složil: {co}. Dáme {da}.', 'Beru toho hodně: {co}. Jen mi slev: {da} dohromady.'],
  velkeM: ['Celý barák se složil: {co}. Dáme {da}.', 'Opravujeme celý vchod. {co} za {da}?'],
  velkeJ: ['Celý barák se složil: {co}. Dáme {da}.', 'Vaříme pro celý barák. {co} za {da}?', 'Zítra máme svatbu. {co}, {da} dohromady?'],
  stiznost: ['Tohle jsem u tebe koupil{|a}. Včera to dosloužilo.', 'Vrať mi peníze. Je to zmetek!', 'Vydrželo to jednu noc. Jednu!'],
  kontrola: [
    'Hygiena. Nebo co po ní zbylo. Vzorek zboží by pomohl.',
    'Máte povolení? Bez povolení se tady… ale domluvíme se.',
    'Obchodní inspekce. Úřad sice shořel, ale razítko mám.'
  ],
  razitko: ['Inspekce! Razítko mám z brambory.', 'Kontrola. Ukaž ruce. A co máš v regálu?', 'Hraju si na úřad. Budeš ten, kdo platí?'],
  hudba: ['Zahrál{|a} bych ti tu. Za něco k jídlu.', 'Bez muziky se nenakupuje. Dáš mi najíst?', 'Umím tři písničky. Ale pořádně.'],
  drb: ['A víš, co se povídá? {drb}', 'Jen se ohřeju. Mimochodem: {drb}', 'Přijel{|a} jsem zdaleka. {drb}'],
  zlodej: ['Jen se dívám…', 'Co je támhle vzadu? Tam, v rohu.', 'Hezky to tu máte.', 'Nespadlo vám tamhle něco?'],
  chudak: ['Tři dny jsem nejedl{|a}.', 'Nemáš něco, co bys stejně vyhodil{|a}?', 'Cítil{|a} jsem chleba až od nádraží.'],
  staly: [
    'Tak zase já. Jako vždycky.',
    'Tobě věřím. Dej mi to nejlepší.',
    'Přinesl{|a} jsem ti něco. Za to, že jsi tu.',
    'Hřej se. A já si vezmu tohle.'
  ]
};
export const VYSL_K: Record<string, string[]> = {
  diky: ['Děkuju.', 'Měj se.', 'Přijdu zas.', 'Na zdraví!', 'Tak zítra.', 'Povím o tobě doma.', 'Drž se v teple.'],
  neda: ['Dobře. Tak za tvoji cenu.', 'No co, zima je dlouhá. Platím.', 'Jsi tvrdá palice. Tady máš.'],
  odesel: ['Tak nic.', 'Jinde to mají levnější.', 'Víckrát mě tu neuvidíš.', 'Nashle.', 'Však ono ti to tu zmrzne.', 'Dobře. Nějak to přečkám.'],
  pul: ['Půl cesty každý. Platí.', 'Tak tohle beru.']
};

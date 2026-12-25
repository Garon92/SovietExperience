// POZOR, PROZRAZUJE: Moskva. Druhé město pod zemí: stanice, kdo v nich žije, co si kdo povídá a co čeká v tunelech.
// Nahoře ruiny a mráz, dole teplo, prádlo na šňůrách a pětníky. Kdo sem nesleze, o nic potřebného nepřijde.

/** Námět mozaiky na zdi. */
export type Motiv =
  | 'slunce'
  | 'reka'
  | 'hory'
  | 'ptaci'
  | 'les'
  | 'hvezdy'
  | 'ozubi'
  | 'noty'
  | 'mesto'
  | 'kvety'
  | 'draci'
  | 'houby'
  | 'ryby'
  | 'vlny'
  | 'vlak'
  | 'okna';

/** Drobná práce: jednou denně, za pětníky. */
export interface PraceM {
  cs: string;
  ic: string;
  pet: number;
  h: number;
  nrg: number;
  /** co z toho bylo, den co den jinak */ t: string[];
}
export interface StaniceM {
  id: string;
  cs: string;
  /** nápis na zdi */ ru: string;
  ic: string;
  /** jedna věta, když sem hráč přijde poprvé */ t: string;
  /** čtvrť nad stanicí (0–6); bez ní tudy nahoru nevede nic */ c?: number;
  /** místo na smaltovaném plánu */ p: [number, number];
  /** kam se na plánu píše jméno */ jm: [number, number, 'start' | 'middle' | 'end'];
  /** sloupy, stěny, kov */ m: [string, string, string];
  svetlo: number;
  moz: [Motiv, Motiv, Motiv];
  /** barvy dvou vagonů, ve kterých se tu bydlí */ vag: string[];
  lidi: number;
  deti: number;
  /** kdo to tu drží pohromadě */ kdo?: { cs: string; por: string; zena: boolean; t: string };
  prace?: PraceM;
  /** co si lidé povídají, když jde hráč kolem */ reci: string[];
}
export const STANICE_M: StaniceM[] = [
  {
    id: 'nadrazi',
    cs: 'Tři nádraží',
    ru: 'ТРИ ВОКЗАЛА',
    ic: 'sleep',
    t: 'Spí se tu na tři směny. V postelích i v jízdním řádu.',
    c: 0,
    p: [656, 203],
    jm: [24, 2, 'start'],
    m: ['#7a4a3a', '#b3a58c', '#b08d48'],
    svetlo: 0xffb45e,
    moz: ['vlak', 'hory', 'slunce'],
    vag: ['#3f6b58', '#7a3a30'],
    lidi: 9,
    deti: 2,
    kdo: { cs: 'Domovnice Klava', por: 'l31', zena: true, t: 'Boty dolů, hlasy taky. A kdo chrápe, ten spí vlevo.' },
    prace: {
      cs: 'Přikládat do kamen',
      ic: 'fire',
      pet: 4,
      h: 1,
      nrg: 9,
      t: ['Půl stanice ti přeje dobrou noc. Druhá půlka už spí.', 'Uhlí je z vlaku, co nestaví. Jak ho dostali dolů, se neptej.']
    },
    reci: [
      'Já mám postel od dvou do deseti.',
      'Nahoře prý svítí slunce. To je drahé.',
      'Rychlík do Vladivostoku má jen dvacet let zpoždění.',
      'Ticho, děti učí spát dědu.',
      'Kdybych chrápal, tak o tom vím.'
    ]
  },
  {
    id: 'vrata',
    cs: 'Krasnyje Vorota',
    ru: 'КРАСНЫЕ ВОРОТА',
    ic: 'book',
    t: 'Ve vagonech se počítá do sta. Slunce znají z obrázku.',
    c: 1,
    p: [575, 262],
    jm: [-20, -8, 'end'],
    m: ['#7d2f2a', '#c4b8a2', '#c09a50'],
    svetlo: 0xffc070,
    moz: ['draci', 'ptaci', 'hvezdy'],
    vag: ['#b5802f', '#3d6a86'],
    lidi: 5,
    deti: 7,
    kdo: { cs: 'Učitelka Věra', por: 'l45', zena: true, t: 'Dneska bereme nebe. Ty jsi ho vidě[l|la], tak pojď k tabuli.' },
    prace: {
      cs: 'Číst dětem',
      ic: 'book',
      pet: 3,
      h: 1,
      nrg: 4,
      t: [
        'U draka se nebály. Až u slova „tramvaj“ se ptaly, jestli kouše.',
        'Skonči[l|la] jsi větou „a žili šťastně“. Chtěly vědět, na které stanici.'
      ]
    },
    reci: [
      'Já znám sníh. Je to bílá sůl na nic.',
      'Tráva je zelená. Byla ve zkoušce.',
      'Paní učitelko, on má boty zvenku!',
      'Sedmkrát osm je padesát šest zastávek.',
      'Až vyrostu, budu hlásit stanice.'
    ]
  },
  {
    id: 'taganska',
    cs: 'Taganská',
    ru: 'ТАГАНСКАЯ',
    ic: 'para',
    t: 'Páru je cítit o dvě stanice dřív.',
    c: 2,
    p: [671, 426],
    jm: [24, 6, 'start'],
    m: ['#3a6a70', '#c2cabd', '#a9a48c'],
    svetlo: 0xffd0a0,
    moz: ['ryby', 'reka', 'ptaci'],
    vag: ['#4d7f86', '#8a8f86'],
    lidi: 7,
    deti: 3,
    kdo: { cs: 'Lazebník Davud', por: 'l22', zena: false, t: 'Tři věci zima neumí: mýdlo, páru a mě.' },
    prace: {
      cs: 'Nosit vodu',
      ic: 'water',
      pet: 4,
      h: 1,
      nrg: 14,
      t: ['Dvacet věder. U dvacátého prvního ses začal[|a] hádat s vědrem.', 'Voda je tu horká sama od sebe. Nikdo neví proč a nikdo se nestěžuje.']
    },
    reci: [
      'Nekoukej, nebo mi podej ručník.',
      'Na mokré lince zhasni. To, co tam plave, jde na světlo.',
      'Čistý člověk má půl nemocí. Druhou půlku má soused.',
      'Metličku si vem, neber si moji.',
      'Voda je horká. To je celá zpráva.'
    ]
  },
  {
    id: 'presnenska',
    cs: 'Presněnská',
    ru: 'ПРЕСНЕНСКАЯ',
    ic: 'wrench',
    t: 'Co se nahoře rozbije, dole zase jezdí.',
    c: 3,
    p: [349, 224],
    jm: [-24, 4, 'end'],
    m: ['#4a4f52', '#9a9c98', '#7d8488'],
    svetlo: 0xffa24a,
    moz: ['ozubi', 'vlak', 'les'],
    vag: ['#5d6a4a', '#6a4a38'],
    lidi: 7,
    deti: 2,
    kdo: { cs: 'Mistrová Toňa', por: 'l27', zena: true, t: 'Ukaž, co se ti rozbilo. Kromě nervů.' },
    prace: {
      cs: 'Rovnat hřebíky',
      ic: 'hammer',
      pet: 4,
      h: 1,
      nrg: 9,
      t: ['Dvě stě rovných a jeden palec křivý.', 'Hřebík se narovná vždycky. Lidi jenom někdy.']
    },
    reci: [
      'Ten klíč vrať. Ne, ten druhý.',
      'Za náma ve tmě lampy nevydrží. Drž se kolejnice.',
      'Drží to na drátě. Drát drží na slově.',
      'V závalu neběhej. Strop to nemá rád.',
      'Nahoře střílejí po čemkoli, co svítí. My svítíme svářečkou.'
    ]
  },
  {
    id: 'kyjevska',
    cs: 'Kyjevská',
    ru: 'КИЕВСКАЯ',
    ic: 'scales',
    t: 'Rublům se tu smějí. Berou jen pětníky.',
    c: 4,
    p: [345, 420],
    jm: [-24, 8, 'end'],
    m: ['#a8875a', '#d6cdb6', '#d2a94c'],
    svetlo: 0xffbe62,
    moz: ['kvety', 'slunce', 'draci'],
    vag: ['#8a3a30', '#c08a34'],
    lidi: 12,
    deti: 2,
    kdo: { cs: 'Dědek Kopějka', por: 'l64', zena: false, t: 'Ruble? S těmi si tu děti hrají na obchod.' },
    prace: {
      cs: 'Hlídat stánek',
      ic: 'eye',
      pet: 5,
      h: 1,
      nrg: 5,
      t: ['Nikdo nic neukradl. Jen tři lidé se rozloučili s okurkou.', 'Proda[l|la] jsi víčko bez hrnce. Hrnec prý mají doma.']
    },
    reci: [
      'Pětník! Kdo platí víc, je podezřelý.',
      'Krysy se světla bojí. Baterku hlavně nezhasínej.',
      'To není drahé, to je z povrchu.',
      'Cibule! Opravdová, viděla nebe!',
      'Zítra bude taky. Možná totéž.'
    ]
  },
  {
    id: 'univerzita',
    cs: 'Univerzita',
    ru: 'УНИВЕРСИТЕТ',
    ic: 'bandage',
    t: 'Houby, jód a klid na lůžku.',
    c: 5,
    p: [300, 566],
    jm: [-24, 2, 'end'],
    m: ['#5f7a5a', '#c9cfc0', '#9aa58a'],
    svetlo: 0xe8d8ff,
    moz: ['houby', 'kvety', 'reka'],
    vag: ['#c9c4b0'],
    lidi: 7,
    deti: 1,
    kdo: { cs: 'Doktor Ajvaz', por: 'l52', zena: false, t: 'Jazyk ven. Dobrý. A teď co tě bolí doopravdy?' },
    prace: {
      cs: 'Krájet houby',
      ic: 'sazenice',
      pet: 3,
      h: 1,
      nrg: 5,
      t: ['Ty modré nejez. Ty modré ani nekrájej. Ty modré tu nebyly.', 'Voní to jako les. Ten na obrázku za operačním stolem.']
    },
    reci: [
      'Houba je pravda, jen se musí dlouho vařit.',
      'Doktor říká, že mám dýchat. Dělám, co můžu.',
      'Přes řeku jede metro po mostě. Drž se zábradlí.',
      'Kašlu jen večer. Přes den nemám čas.',
      'Ta kytka roste za světlem. Já taky.'
    ]
  },
  {
    id: 'arbatska',
    cs: 'Arbatská',
    ru: 'АРБАТСКАЯ',
    ic: 'mask',
    t: 'Dnes večer se hraje. A včera taky.',
    c: 6,
    p: [425, 372],
    jm: [8, 38, 'start'],
    m: ['#6a5a78', '#d2c6b4', '#c59b52'],
    svetlo: 0xffc88a,
    moz: ['noty', 'mesto', 'ptaci'],
    vag: ['#5a3a6a', '#8a4a3a'],
    lidi: 9,
    deti: 4,
    kdo: { cs: 'Loutkářka Olga', por: 'l33', zena: true, t: 'Máme nový kus. Hrdina má tvoje boty.' },
    prace: {
      cs: 'Držet oponu',
      ic: 'tv',
      pet: 4,
      h: 1,
      nrg: 8,
      t: ['Opona vážila víc než děj.', 'Zapomně[l|la] ses a potleskem ti upadla opona na draka. Hráli to tak dál.']
    },
    reci: [
      'Ticho, loutky zkoušejí.',
      'Drak je dneska nemocný. Zaskočí za něj lustr.',
      'Plakala jsem u konce. A to jsem přišla pozdě.',
      'Od Středu chodí děti samy. Neměly by.',
      'Já hraju strom. Už devátou sezonu.'
    ]
  },
  {
    id: 'stred',
    cs: 'Střed',
    ru: 'ЦЕНТР',
    ic: 'crown',
    t: 'Tady se rozhoduje, kdo smí nahoru. Zatím nikdo.',
    p: [500, 330],
    jm: [20, 28, 'start'],
    m: ['#3f4246', '#8f9190', '#8c8f90'],
    svetlo: 0xd8e2c8,
    moz: ['mesto', 'ozubi', 'hvezdy'],
    vag: ['#3a4650'],
    lidi: 7,
    deti: 0,
    prace: {
      cs: 'Přepisovat jízdní řád',
      ic: 'papir',
      pet: 5,
      h: 1,
      nrg: 5,
      t: ['Vlaky nejezdí, ale mají zpoždění jen dvě minuty.', '[Našel|Našla] ses v kolonce „ostatní“. Tučně.']
    },
    reci: [
      'Bez razítka se tu ani nesedí.',
      'Pan ředitel nespí. Pan ředitel zasedá.',
      'Hlídka má lampu a špatné oči. Výklenky vidí jen zblízka.',
      'Nahoru? A máte to schválené?',
      'Pořadník na lavičku je na zadní straně.'
    ]
  },
  {
    id: 'depo',
    cs: 'Depo',
    ru: 'ДЕПО',
    ic: 'train',
    t: 'Poslední vlak odtud ještě neodjel.',
    p: [820, 64],
    jm: [-2, 40, 'middle'],
    m: ['#5a4a3e', '#8f8678', '#7a6a52'],
    svetlo: 0xffa85a,
    moz: ['vlak', 'ozubi', 'hory'],
    vag: ['#3f6b58'],
    lidi: 4,
    deti: 0,
    kdo: { cs: 'Strojvedoucí Raisa', por: 'l57', zena: true, t: 'Jezdím poslední metro. Nikdo mi neřekl, že už bylo.' },
    prace: {
      cs: 'Mazat ložiska',
      ic: 'gear',
      pet: 5,
      h: 1,
      nrg: 10,
      t: ['Vagon ti poděkoval vrznutím. Potichu.', 'Raisa tvrdí, že teď uveze i smutné lidi.']
    },
    reci: [
      'Když zpívají koleje, jdi do výklenku. Neptej se proč.',
      'Vlak bez světel jezdí. To není strašidlo, to je úspora.',
      'Brzdí to. Jen ne vždycky.',
      'Opatrně, dveře se zavírají samy. A taky samy otvírají.'
    ]
  },
  {
    id: 'vystaviste',
    cs: 'Výstaviště',
    ru: 'ВДНХ',
    ic: 'ear',
    t: 'Poslouchají celý Svaz. Tebe taky.',
    p: [700, 104],
    jm: [26, 14, 'start'],
    m: ['#3f5a7a', '#c0c4c4', '#a9b0b4'],
    svetlo: 0xffd8a0,
    moz: ['vlny', 'hvezdy', 'kvety'],
    vag: ['#3d6a86', '#b5802f'],
    lidi: 6,
    deti: 2,
    kdo: { cs: 'Spojař Timur', por: 'l18', zena: false, t: 'Tebe znám. Poslouchám tě od první noci.' },
    prace: {
      cs: 'Držet sluchátka',
      ic: 'radio',
      pet: 4,
      h: 1,
      nrg: 4,
      t: ['Někdo ve Vorkutě si zpívá. Falešně a dlouho.', 'Hodinu šum a pak jedno „haló“. Timur si ho zapsal i s časem.']
    },
    reci: [
      'Ticho, Omsk se směje.',
      'Slyším, jak nahoře padá sníh. Nedělám si legraci.',
      'Po těch schodech je výstava. Sám tam nikdo nechodí.',
      'Na Tichou nechoď po světle. Tam se chodí po sluchu.',
      'Drát z věže vede až sem. Mikrofon je nahoře a čeká.'
    ]
  },
  {
    id: 'volokolamska',
    cs: 'Volokolamská',
    ru: 'ВОЛОКОЛАМСКАЯ',
    ic: 'dark',
    t: 'Vlaky tudy projížděly a lidé zavírali oči. Nikdy ji neotevřeli.',
    p: [170, 150],
    jm: [0, 42, 'middle'],
    m: ['#6a665c', '#b8b2a2', '#9a8f74'],
    svetlo: 0xffb866,
    moz: ['okna', 'okna', 'okna'],
    vag: [],
    lidi: 8,
    deti: 4,
    kdo: { cs: 'Architekt Boris', por: 'l70', zena: false, t: 'Čekal jsem, až někdo rozsvítí. Já na to neměl odvahu.' },
    prace: {
      cs: 'Leštit mozaiku',
      ic: 'cihla',
      pet: 4,
      h: 1,
      nrg: 7,
      t: ['V jednom okně na zdi někdo mává. Včera tam nebyl.', 'Boris chodí za tebou a leští to po tobě znovu.']
    },
    reci: [
      'Já mám okno. Na zdi, ale moje.',
      'Tady je tolik místa, že se bojím mluvit.',
      'Děti tu běhají a nikdo jim to nezakazuje.',
      'Konečně nespím pod stolem.'
    ]
  },
  {
    id: 'ticha',
    cs: 'Tichá',
    ru: 'ТИХАЯ',
    ic: 'music',
    t: 'O téhle stanici se nemluví. Hraje se v ní.',
    p: [420, 66],
    jm: [0, 40, 'middle'],
    m: ['#3a2f52', '#8f88a0', '#a98f5a'],
    svetlo: 0xe2cfe0,
    moz: ['noty', 'hvezdy', 'noty'],
    vag: ['#2f2a44'],
    lidi: 0,
    deti: 0,
    kdo: { cs: 'Kapelník Jefim', por: 'l60', zena: false, t: 'Hrajeme na směny. Kdyby bylo ticho, slyšeli bychom sami sebe.' },
    prace: {
      cs: 'Vystřídat bubeníka',
      ic: 'music',
      pet: 4,
      h: 1,
      nrg: 8,
      t: ['Bubeník spal hodinu a usmíval se do rytmu.', 'Nikdo netleskal. Tady je to poklona.']
    },
    reci: ['Tiše. Ne, takhle ne. Hrajte!', 'Hrajeme od té noci.', 'Poslední metro je valčík. Skoro.']
  }
];
export const NSTANIC = STANICE_M.length;

/** Co se děje v tunelu, když jím jde hráč poprvé. */
export type Tunel = 'kroky' | 'voda' | 'krysy' | 'zaval' | 'vlak' | 'hlidka' | 'dite' | 'most' | 'tma' | 'hudba' | 'ticho';
export interface TunelM {
  a: number;
  b: number;
  k: Tunel;
  /** kterými ústími se do něj vchází: v a, v b (0 = vlevo nahoře, 1 = vlevo dole, 2 = vpravo nahoře, 3 = vpravo dole) */ u: [number, number];
}
export const TUNELY: TunelM[] = [
  { a: 0, b: 1, k: 'kroky', u: [1, 2] },
  { a: 0, b: 2, k: 'voda', u: [3, 0] },
  { a: 2, b: 4, k: 'krysy', u: [1, 3] },
  { a: 4, b: 3, k: 'zaval', u: [0, 1] },
  { a: 3, b: 0, k: 'vlak', u: [2, 0] },
  { a: 1, b: 7, k: 'hlidka', u: [1, 2] },
  { a: 7, b: 6, k: 'dite', u: [0, 2] },
  { a: 6, b: 4, k: 'vlak', u: [1, 2] },
  { a: 7, b: 5, k: 'most', u: [1, 2] },
  { a: 0, b: 9, k: 'krysy', u: [2, 1] },
  { a: 9, b: 8, k: 'hlidka', u: [2, 1] },
  { a: 3, b: 10, k: 'tma', u: [0, 3] },
  { a: 10, b: 11, k: 'hudba', u: [2, 1] },
  { a: 11, b: 9, k: 'ticho', u: [2, 0] }
];
/** Jak se tunel ohlásí, když do něj hráč vejde: jméno a jedna věta. */
export const TUNEL: Record<Tunel, { cs: string; ic: string; t: string; /** co ukazuje měřidlo */ mer?: string }> = {
  kroky: { cs: 'Druhé kroky', ic: 'boots', t: 'Jdeš. Někdo jde taky.' },
  voda: { cs: 'Mokrá linka', ic: 'water', t: 'Voda po kolena a něco v ní. Na světlo jde.' },
  krysy: { cs: 'Krysí okruh', ic: 'krysa', t: 'Dokud svítíš, nejdou blíž.' },
  zaval: { cs: 'Zával', ic: 'polom', t: 'Strop poslouchá.', mer: 'strop' },
  vlak: { cs: 'Zpívající koleje', ic: 'train', t: 'Když se koleje rozezní, zmiz do výklenku.' },
  hlidka: { cs: 'Hlídaný úsek', ic: 'eye', t: 'Lampa tam a zase zpátky.' },
  dite: { cs: 'Kus cesty za ruku', ic: 'heart2', t: 'Někdo tu ve tmě popotahuje.' },
  most: { cs: 'Metromost', ic: 'mlha', t: 'Vítr od řeky. Drž se zábradlí.' },
  tma: { cs: 'Tam, kde lampy nevydrží', ic: 'dark', t: 'Kolejnice tě povede. Vracej se k ní.' },
  hudba: { cs: 'Tři tunely', ic: 'ear', t: 'Dva lžou. Jdi, kde se hraje.' },
  ticho: { cs: 'Šatna', ic: 'mute', t: 'Není slyšet vůbec nic. Ani ty.' }
};
/** Kdo kdysi seděl v posledním vlaku, ten zná jeho okna: podpisy, které se v tunelech opakují. */
export const VZKAZY: string[] = [
  'Na zdi: „Jsme na Taganské. Táta.“',
  'Na zdi: „Kdo sem přijde, ať počká na dalšího.“',
  'Na zdi šipka a pod ní druhá, opačná.',
  'Na zdi: „Míťa + světlo.“',
  'Na zdi je křídou nakreslené okno. I se záclonou.',
  'Na zdi: „Nezapomeň dýchat.“',
  'Na zdi: „Do nejbližšího rohlíku 1,2 km.“'
];

/** Co se na Kyjevské prodává: [věc, kolik kusů naráz, pětníky, kolikrát denně]. Den si vybere šest. */
export const ZBOZI_M: [string, number, number, number][] = [
  ['penicilin', 1, 6, 1],
  ['lekarnicka', 1, 7, 1],
  ['jod', 1, 3, 1],
  ['obvaz', 2, 2, 2],
  ['prasky', 1, 2, 2],
  ['houby', 2, 1, 2],
  ['svicka', 2, 1, 2],
  ['baterie', 1, 2, 2],
  ['zarovka', 1, 2, 2],
  ['elektronka', 1, 5, 1],
  ['caj', 1, 2, 1],
  ['mydlo', 1, 1, 1],
  ['naboje9', 6, 4, 1],
  ['filtr', 1, 4, 1],
  ['soucastky', 1, 4, 1],
  ['izolepa', 1, 3, 1],
  ['kniha', 1, 3, 1]
];
/** Co se prodá jen jednou za život: [věc, pětníky, čím to vypadá]. */
export const VZACNE_M: [string, number][] = [
  ['petrolejka', 14],
  ['v_modr', 26],
  ['v_cern', 40],
  ['v_zlat', 60],
  ['v_hvez', 90]
];
/** Co tu dole chybí a nahoře se povaluje: [věc, pětníky, kolikrát denně]. */
export const BEROU_M: [string, number, number][] = [
  ['cibule', 2, 2],
  ['cesnek', 2, 2],
  ['repa', 1, 3],
  ['brambory', 1, 3],
  ['med', 3, 1],
  ['noviny', 1, 2],
  ['drevo', 1, 3],
  ['mic', 4, 1],
  ['matrjoska', 5, 1],
  ['satek', 3, 1],
  ['hra', 6, 1],
  ['bylinky', 1, 2]
];

/** Jak se hráči dole říká podle toho, co pro lidi udělal: od kolika bodů. */
export const POVEST: [number, string, string][] = [
  [0, 'Cizí z povrchu', 'Cizí z povrchu'],
  [10, 'Známá tvář', 'Známá tvář'],
  [30, 'Soused', 'Sousedka'],
  [55, 'Náš člověk', 'Náš člověk'],
  [80, 'Světlonoš', 'Světlonoška']
];

/** Kus, který se hraje na Arbatské: co hráč nahoře udělal, to loutky přehrají. {n} = počet. */
export const DIVADLO: { kdy: 'nic' | 'svetla' | 'veze' | 'lide' | 'moskva'; t: string }[] = [
  { kdy: 'nic', t: 'Loutka v tvých botách hledá vypínač. Hledá ho celé první dějství. Smějí se všichni kromě tebe.' },
  { kdy: 'svetla', t: 'Loutka v tvých botách škrtne a na plátně se rozsvítí {n} oken. Nejmenší diváci počítají nahlas.' },
  { kdy: 'veze', t: 'Papírová věž, nahoře svíčka. Loutka ji zapálí a sál zalapá po dechu. Pak chtějí přídavek.' },
  { kdy: 'lide', t: 'Loutka zaklepe na dveře a za nimi je {n} loutek. „Tolik jich nemáme,“ šeptá Olga, „půjčili jsme si ponožky.“' },
  { kdy: 'moskva', t: 'Sedm svíček na sedmi věžích. Nikdo netleská. Jen někdo vzadu řekne: „Tak to se půjdeme podívat.“' }
];

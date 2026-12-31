// POZOR, PROZRAZUJE: moc: hlavní města a jejich páni, frakce, velké stavby, vyhlášky, hodnosti, dary krajů a plány pětiletek. Problémy měst jsou v problemy.ts.
import { ks, mn } from '../core/rod';
import type { BK } from '../world/panelak';
/** Hlavní město kraje: sídlí v něm pán kraje a odtud se kraj rozsvěcí. */
export const HLAVNI: Record<string, string> = {
  sever: 'leningrad',
  stred: 'tula',
  povolzi: 'volgograd',
  ural: 'sverdlovsk',
  zsibir: 'novosibirsk',
  vsibir: 'krasnojarsk',
  jakut: 'jakutsk',
  dalny: 'vladivostok',
  jih: 'rostov-na-donu',
  ukraj: 'kyjev',
  pobalti: 'minsk',
  kavkaz: 'tbilisi',
  kazach: 'alma-ata',
  asie: 'taskent',
  moskva: 'moskva'
};
/** Kde pán kraje sídlí. Vezme se první budova, která ve městě stojí. Moskva svého pána nemá, má jich sedm (data/moskva.ts). */
export const SIDLO: Record<string, BK[]> = {
  sever: ['dul', 'metro', 'kulturak', 'urad'],
  stred: ['tovarna', 'bunkr', 'kasarna', 'urad'],
  povolzi: ['lod', 'tovarna', 'hotel', 'nadrazi'],
  ural: ['tovarna', 'bunkr', 'laborator', 'sklad'],
  zsibir: ['elektrarna', 'kotelna', 'tovarna', 'hangar'],
  vsibir: ['kulturak', 'hotel', 'stodola', 'nadrazi'],
  jakut: ['bunkr', 'dul', 'lazne', 'hotel'],
  dalny: ['lod', 'hotel', 'trznice', 'sklad'],
  jih: ['trznice', 'hotel', 'nadrazi', 'kino'],
  ukraj: ['elektrarna', 'bunkr', 'laborator', 'nemocnice'],
  pobalti: ['kostel', 'bunkr', 'skola', 'kulturak'],
  kavkaz: ['hotel', 'lazne', 'kulturak', 'trznice'],
  kazach: ['kasarna', 'hangar', 'bunkr', 'urad'],
  asie: ['medresa', 'trznice', 'lazne', 'hotel']
};
/** Co se stane, když kraj svítí celý: dar, který platí všude a navždy. */
export const DAR: Record<string, { cs: string; ic: string; t: string }> = {
  sever: { cs: 'Polární výstroj', ic: 'cold', t: 'mráz ti bere o třetinu míň' },
  stred: { cs: 'Tulští mistři', ic: 'anvil', t: 'v dílně opravíš výbavu do původního stavu' },
  povolzi: { cs: 'Splav', ic: 'lod', t: 'lodě uvezou o polovinu víc' },
  ural: { cs: 'Uralská ocel', ic: 'hut', t: 'zbraně i zbroj se opotřebí o polovinu míň' },
  zsibir: { cs: 'Ropovod do rafinerie', ic: 'ropa', t: 'deset nafty denně do skladu' },
  vsibir: { cs: 'Pily za Uralem', ic: 'les', t: 'dvacet dřeva denně do skladu' },
  jakut: { cs: 'Teplé garáže', ic: 'auto', t: 'motory už nezamrznou a tvoje cesty v zimě nežerou navíc' },
  dalny: { cs: 'Zboží z ciziny', ic: 'vlna', t: 'pult pod pultem má o tři věci víc' },
  jih: { cs: 'Volné silnice', ic: 'most', t: 'mýto už nikde nevybírají' },
  ukraj: { cs: 'Měřiči z Pripjati', ic: 'rad', t: 'záření ti ublíží o třetinu míň' },
  pobalti: { cs: 'Čisté dílny', ic: 'elektro', t: 'výzkum stojí o čtvrtinu míň' },
  kavkaz: { cs: 'Pohostinnost', ic: 'hory', t: 'o dvacet zdraví víc' },
  kazach: { cs: 'Hvězdná trasa', ic: 'raketa', t: 'velké stavby stojí o pětinu míň' },
  asie: { cs: 'Voda z hor', ic: 'water', t: 'žízeň přichází o polovinu pomaleji' }
};

// ——— frakce ———
export interface Frakce {
  id: string;
  cs: string;
  ic: string;
  bar: string;
  /** co chtějí, pár slov */ chce: string;
  /** komu vadí, když jim pomůžeš */ proti: string;
  /** čtyři stupně přízně */ da: [string, string][];
  /** co si říkají o zboží: [věc, kolik] */ zada: [string, number][];
  /** nebo o skutek: [počítadlo, kolik, věta pro ten počet] */ skutek: [string, number, (n: number) => string][];
}
/** Kolik pověsti je potřeba na který stupeň. */
export const STUPNE_F = [15, 35, 60, 85];
export const FRAKCE: Frakce[] = [
  {
    id: 'odbory',
    cs: 'Odbory',
    ic: 'odbory',
    bar: '#d86a4a',
    chce: 'jídlo a práci',
    proti: 'koop',
    da: [
      ['kolej', 'opravy trati o třetinu levnější'],
      ['stavba', 'stroje na dvůr o šestinu levnější'],
      ['hala', 'dělník navíc v každé hale'],
      ['jerab', 'velké stavby o čtvrtinu levnější']
    ],
    zada: [
      ['chleb', 10],
      ['mouka', 14],
      ['tusonka', 8],
      ['brambory', 14],
      ['rukavice', 5],
      ['vodka', 6]
    ],
    skutek: [
      ['v:vse', 40, n => `Vyrob na dvoře ${ks(n)}`],
      ['strojeP', 4, n => `Postav ${mn(n, 'stroj', 'stroje', 'strojů')}`],
      ['okna', 3, n => `Rozsviť ${mn(n, 'okno', 'okna', 'oken')}`],
      ['trate', 1, () => 'Oprav úsek trati']
    ]
  },
  {
    id: 'armada',
    cs: 'Armáda',
    ic: 'armada',
    bar: '#8aa05a',
    chce: 'pořádek a palivo',
    proti: 'vor',
    da: [
      ['hand', 'vojáci tě nechají být'],
      ['zavora', 'uzavřená města bez propustky'],
      ['crate', 'na trhu prodají zbraně ze skladu'],
      ['shield', 'při nájezdu přijdou dva vojáci']
    ],
    zada: [
      ['ropa', 16],
      ['naboje762', 24],
      ['lekarnicka', 3],
      ['tusonka', 10],
      ['drat', 14],
      ['cigarety', 8]
    ],
    skutek: [
      ['zabito', 8, n => `Poraz ${mn(n, 'soupeře', 'soupeře', 'soupeřů')}`],
      ['odrazeno', 1, () => 'Odraž nájezd'],
      ['domy', 1, () => 'Zaber vchod']
    ]
  },
  {
    id: 'koop',
    cs: 'Kooperativa',
    ic: 'koop',
    bar: '#d9a441',
    chce: 'obchod bez překážek',
    proti: 'odbory',
    da: [
      ['scales', 'tržiště si berou o pětinu míň'],
      ['banka', 'půjčky bez úroku'],
      ['star', 'na trhu mají i vzácné věci'],
      ['truck', 'tvoje auta nikdo nepřepadne']
    ],
    zada: [
      ['caj', 8],
      ['bavlna', 16],
      ['sul', 14],
      ['kava', 3],
      ['kozesina', 3],
      ['dziny', 1]
    ],
    skutek: [
      ['prodano', 600, n => `Prodej zboží za ${n} ₽`],
      ['zakazky', 2, n => `Splň ${mn(n, 'zakázku', 'zakázky', 'zakázek')}`],
      ['tras', 1, () => 'Rozjeď vlastní trasu']
    ]
  },
  {
    id: 'verici',
    cs: 'Věřící',
    ic: 'svicka',
    bar: '#e8d9a0',
    chce: 'klid a světlo v oknech',
    proti: 'vedci',
    da: [
      ['leky', 'v kostele tě jednou denně zadarmo ošetří'],
      ['sleep', 'v kostele bezpečně přespíš'],
      ['love', 'partě neklesá nálada'],
      ['heart', 'po porážce se probudíš v bezpečí']
    ],
    zada: [
      ['svicka', 8],
      ['drevo', 20],
      ['latka', 12],
      ['med', 3],
      ['cibule', 12],
      ['petrolejka', 2]
    ],
    skutek: [
      ['ukoly', 1, () => 'Splň něčí prosbu nebo lístek z nástěnky'],
      ['okna', 4, n => `Rozsviť ${mn(n, 'okno', 'okna', 'oken')}`],
      ['dary', 2, n => `Obdaruj ${mn(n, 'člověka', 'lidi', 'lidí')}`]
    ]
  },
  {
    id: 'vedci',
    cs: 'Vědci',
    ic: 'veda',
    bar: '#6fb6d8',
    chce: 'elektroniku a ticho',
    proti: 'verici',
    da: [
      ['vyzkum', 'výzkum o šestinu levnější'],
      ['radio', 'předem víš o bouřích i klidu zóny'],
      ['plan', 'každý týden nový plán'],
      ['atom', 'delší fáze velké stavby o den kratší']
    ],
    zada: [
      ['elektronka', 8],
      ['papir', 14],
      ['baterie', 10],
      ['kniha', 6],
      ['civka', 5],
      ['sklo', 14]
    ],
    skutek: [
      ['vyzkumu', 1, () => 'Dokonči výzkum'],
      ['fotky', 2, n => `Vyfoť ${mn(n, 'místo', 'různá místa', 'různých míst')}`],
      ['mist', 2, n => `Objev ${mn(n, 'malé místo', 'malá místa', 'malých míst')}`]
    ]
  },
  {
    id: 'vor',
    cs: 'Vorové',
    ic: 'vor',
    bar: '#b08ad0',
    chce: 'podíl ze všeho',
    proti: 'armada',
    da: [
      ['spy', 'pod pultem ti prodají všude'],
      ['quiet', 'vorové na tebe nechodí'],
      ['coin', 'po porážce ti nechají peníze'],
      ['bandita', 'třetina lupičů tě jen pozdraví']
    ],
    zada: [
      ['vodka', 8],
      ['cigarety', 12],
      ['dolary', 1],
      ['hodinky', 2],
      ['kazeta', 3],
      ['zlato', 1]
    ],
    skutek: [
      ['okradeno', 2, n => `Okraď ${mn(n, 'člověka', 'lidi', 'lidí')}`],
      ['pult', 2, n => `Nakup ${n}× pod pultem`],
      ['dvere', 4, n => `Otevři ${mn(n, 'zámek', 'zámky', 'zámků')}`]
    ]
  }
];
export const FR: Record<string, Frakce> = Object.fromEntries(FRAKCE.map(f => [f.id, f]));

// ——— pět čísel města ———
export type Cislo5 = 'lide' | 'jidlo' | 'teplo' | 'proud' | 'strach';
export const CISLA: { id: Cislo5; cs: string; ic: string; bar: string; t: string }[] = [
  { id: 'lide', cs: 'Lidé', ic: 'people', bar: '#ffcf7a', t: 'Kolik jich zůstalo. Platí daně a chodí na trh.' },
  { id: 'jidlo', cs: 'Jídlo', ic: 'food', bar: '#a9d06a', t: 'Podle zásob obilí a ryb na trhu.' },
  { id: 'teplo', cs: 'Teplo', ic: 'warm', bar: '#ff8a4a', t: 'Podle zásob uhlí a dřeva a podle mrazu.' },
  { id: 'proud', cs: 'Proud', ic: 'bolt', bar: '#7fd0ff', t: 'Kolik proudu město má a kolik potřebuje.' },
  { id: 'strach', cs: 'Strach', ic: 'skull', bar: '#c87ad8', t: 'Čím míň, tím líp. Zvedá ho nebezpečí a nájezdy.' }
];

// ——— vyhlášky: v každém městě platí nejvýš jedna ———
export interface Vyhl {
  id: string;
  cs: string;
  ic: string;
  /** co přidá a co vezme */ plus: string;
  minus: string;
  /** posun cílů */ c: Partial<Record<Cislo5, number>>;
}
export const VYHLASKY: Vyhl[] = [
  {
    id: 'tma',
    cs: 'Zatemnění',
    ic: 'moon',
    plus: 'nájezd skoro nepřijde',
    minus: 'dvůr v noci stojí, tvoje lampy zhasnou, daně žádné',
    c: { strach: -8, lide: -10, proud: 10 }
  },
  { id: 'pridel', cs: 'Příděl', ic: 'kotlik', plus: 'jídlo ve městě +18', minus: 'lidem se to nelíbí', c: { jidlo: 18, lide: -8, strach: 4 } },
  { id: 'vychazeni', cs: 'Zákaz vycházení', ic: 'locked', plus: 'strach klesá', minus: 'trh zavírá dřív, daně nižší', c: { strach: -18, lide: -6 } },
  { id: 'brigada', cs: 'Brigáda', ic: 'odbory', plus: 'dvůr jede o pětinu rychleji', minus: 'partě klesá nálada', c: { teplo: 6, lide: -4 } },
  {
    id: 'slavnost',
    cs: 'Slavnosti',
    ic: 'music',
    plus: 'denně až 3 noví lidé do volných bytů',
    minus: 'jídlo mizí, svítí se dlouho',
    c: { lide: 18, jidlo: -14, strach: -4 }
  },
  { id: 'talony', cs: 'Tisk talónů', ic: 'penize', plus: 'daně skoro dvojnásobné', minus: 'ceny rostou každý den', c: { lide: 2, strach: 3 } }
];
export const VYH: Record<string, Vyhl> = Object.fromEntries(VYHLASKY.map(v => [v.id, v]));

// ——— velké stavby ———
export interface Stavba5 {
  id: string;
  cs: string;
  ic: string;
  /** co změní, jedna věta */ t: string;
  /** kde smí stát */ kde: string;
  smi: (m: { id: string; pop: number; tags: string[]; kraj: string }) => boolean;
  /** čtyři fáze: jméno, zboží, dny */ f: [string, [string, number][], number][];
  /** co z ní je na místě vidět: rozestavěné a hotové */ prop: string;
}
const co = (s: string) => s.split(' ').map(x => [x.split(':')[0], +x.split(':')[1]] as [string, number]);
export const STAVBY5: Stavba5[] = [
  {
    id: 'elektrarna',
    cs: 'Elektrárna',
    ic: 'jaderka',
    t: 'Čtyři sta kW pro celý kraj.',
    kde: 'svítící velké nebo hlavní město',
    // v Jakutsku velké město není, proto i hlavní
    smi: m => m.pop >= 3 || HLAVNI[m.kraj] === m.id,
    f: [
      ['Základy', co('cement:30 ocel:20 panel:10'), 2],
      ['Kotel', co('trubka:24 ocel:40'), 2],
      ['Turbína', co('turbina:1 lozisko:12'), 2],
      ['Vedení', co('cu:60 kabel:20'), 1]
    ],
    prop: 'chladici_vez'
  },
  {
    id: 'vysilac',
    cs: 'Vysílač',
    ic: 'vysilac',
    t: 'Mluvíš k celému Svazu, denně chytíš ceny z desítek měst a lidé jdou za hlasem.',
    // doma stojí i v nejmenší vsi: mluvit do éteru smí každý, ne jen hlavní města
    kde: 'doma, nebo svítící hlavní město',
    smi: m => HLAVNI[m.kraj] === m.id,
    f: [
      ['Patky', co('cement:40 plat:4'), 1],
      ['Stožár', co('hlinik:24 ocel:40 lano:12'), 2],
      ['Vysílačka', co('krystal:6 elektronka:24 cip:4'), 2],
      ['Studio', co('lodnik:1 kazeta:6 kabel:12'), 1]
    ],
    prop: 'antena_talir'
  },
  {
    id: 'trat',
    cs: 'Dálková trať',
    ic: 'trat',
    t: 'Koleje do vedlejšího hlavního města.',
    kde: 'svítící hlavní město kraje',
    smi: m => HLAVNI[m.kraj] === m.id,
    f: [
      ['Pražce', co('prkna:120 hrebiky:80'), 2],
      ['Koleje', co('kolej:24 ocel:40'), 2],
      ['Mosty', co('cement:60 ocel:60'), 2],
      ['Signály', co('kabel:14 elektronka:10'), 1]
    ],
    prop: 'lokomotiva'
  },
  {
    id: 'prehrada',
    cs: 'Přehrada',
    ic: 'prehrada',
    t: 'Osm set kW pro kraj i sousedy. Pole v kraji zalije sama.',
    kde: 'svítící město u velké řeky',
    smi: m => m.tags.includes('reka') && m.pop >= 2,
    f: [
      ['Odklon řeky', co('drevo:140 srot:80'), 2],
      ['Hráz', co('cement:120 ocel:20 panel:20'), 3],
      ['Turbíny', co('turbina:2 trafo:2'), 2],
      ['Stavidla', co('ocel:46 lozisko:6 motor:4'), 1]
    ],
    prop: 'prehrada'
  },
  {
    id: 'kosmodrom',
    cs: 'Kosmodrom',
    ic: 'raketa',
    t: 'Družice ukáže celou zemi. A ona uvidí tvoje světla.',
    kde: 'svítící město, které stavělo pro vesmír',
    smi: m => m.tags.includes('vesmir'),
    f: [
      ['Rampa', co('cement:80 ocel:60 plat:8'), 2],
      ['Obslužná věž', co('hlinik:60 titan:12'), 3],
      ['Řízení letu', co('krystal:8 cip:16 elektronka:40'), 2],
      ['Nádrže', co('ropa:180 mazut:60 plyn:12'), 1]
    ],
    prop: 'rampa'
  }
];
export const ST5: Record<string, Stavba5> = Object.fromEntries(STAVBY5.map(s => [s.id, s]));

// ——— pětiletky ———
export interface Plan5 {
  id: string;
  cs: string;
  ic: string;
  /** cíl jednou větou; {n} = kolik */ cil: string;
  n: number;
  /** podle čeho se měří */ mer: string;
  /** měří se přírůstek od začátku plánu, nebo stav */ stav?: 1;
  hacek: [string, string, string];
  dar: [string, string, string];
}
export const PLANY5: Plan5[] = [
  {
    id: 'svetlo',
    cs: 'Světlo',
    ic: 'bulb',
    cil: 'Rozsviť {n} měst',
    n: 12,
    mer: 'svit',
    hacek: ['najezdy', 'threat', 'nájezdy chodí častěji'],
    dar: ['vedeni', 'sloup', 'vedení mezi městy za polovic']
  },
  {
    id: 'trat',
    cs: 'Trať',
    ic: 'vlak',
    cil: 'Oprav {n} úseků trati',
    n: 10,
    mer: 'trate',
    hacek: ['mraz', 'cold', 'zimy jsou o osm stupňů horší'],
    dar: ['vlak', 'trat', 'vlaky uvezou o čtvrtinu víc']
  },
  {
    id: 'chleb',
    cs: 'Chléb',
    ic: 'klas',
    cil: 'Měj {n} sytých měst najednou',
    n: 6,
    mer: 'syta',
    stav: 1,
    hacek: ['neuroda', 'obili', 'neúroda: obilí je za dvojnásobek'],
    dar: ['partak', 'people', 'do party se vejde o jednoho víc']
  },
  {
    id: 'ocel',
    cs: 'Ocel',
    ic: 'hut',
    cil: 'Vyrob {n} kusů oceli',
    n: 300,
    mer: 'v:ocel',
    hacek: ['poruchy', 'zkrat', 'stroje se kazí dvakrát častěji'],
    dar: ['stroje', 'gear', 'stroje jedou o desetinu rychleji']
  },
  {
    id: 'obchod',
    cs: 'Obchod',
    ic: 'graf',
    cil: 'Prodej zboží za {n} ₽',
    n: 30000,
    mer: 'prodano',
    hacek: ['odbyt', 'sipka', 'výkup je o sedminu horší'],
    dar: ['prirazka', 'scales', 'tržiště si berou o tři procenta míň']
  },
  {
    id: 'obrana',
    cs: 'Obrana',
    ic: 'shield',
    cil: 'Odraž {n} nájezdů',
    n: 6,
    mer: 'odrazeno',
    hacek: ['sila', 'skull', 'soupeři mají o pětinu víc sil'],
    dar: ['klid', 'quiet', 'nájezdy jsou o pětinu slabší']
  },
  {
    id: 'veda',
    cs: 'Věda',
    ic: 'veda',
    cil: 'Dokonči {n} výzkumů',
    n: 7,
    mer: 'vyzkumu',
    hacek: ['nemoci', 'nemoc', 'nemoci chodí dvakrát častěji'],
    dar: ['vyzkum', 'vyzkum', 'výzkum o čtvrtinu levnější']
  },
  {
    id: 'osady',
    cs: 'Osady',
    ic: 'stan',
    cil: 'Založ {n} osad',
    n: 7,
    mer: 'osad',
    hacek: ['palivo', 'ropa', 'každá doprava spotřebuje o polovinu víc'],
    dar: ['osady', 'klas', 'osady dávají o polovinu víc']
  },
  {
    id: 'stavba',
    cs: 'Velká stavba',
    ic: 'jerab',
    cil: 'Dostav {n} velkou stavbu',
    n: 1,
    mer: 'stavby',
    hacek: ['hlad', 'hlad', 'hlad a žízeň o třetinu rychlejší'],
    dar: ['zdravi', 'hp', 'o patnáct zdraví víc']
  },
  {
    id: 'pani',
    cs: 'Noví páni',
    ic: 'crown',
    cil: 'Zbav se {n} pánů kraje',
    n: 3,
    mer: 'pani',
    hacek: ['myto', 'zavora', 'na silnicích všude vybírají mýto'],
    dar: ['zkusenost', 'star', 'o šestinu víc zkušeností']
  },
  {
    id: 'lide',
    cs: 'Lidé',
    ic: 'people',
    cil: 'Měj {n} vlastních lidí',
    n: 16,
    mer: 'lidi',
    stav: 1,
    hacek: ['nalada', 'heart2', 'nálada klesá dvakrát rychleji'],
    dar: ['ucni', 'book', 'parta se učí dvakrát rychleji']
  },
  {
    id: 'pratele',
    cs: 'Přátelství',
    ic: 'hand',
    cil: 'Měj {n} frakce na třetím stupni',
    n: 2,
    mer: 'pratele',
    stav: 1,
    hacek: ['hadky', 'fist', 'frakce se hádají dvakrát víc'],
    dar: ['povest', 'love', 'přízeň frakcí roste o třetinu rychleji']
  },
  {
    id: 'cesty',
    cs: 'Dálky',
    ic: 'kompas',
    cil: 'Navštiv {n} nových měst',
    n: 9,
    mer: 'mest',
    hacek: ['cesty', 'snow', 'cesty trvají o čtvrtinu déle'],
    dar: ['korba', 'truck', 'každá doprava uveze o šestinu víc']
  },
  {
    id: 'domy',
    cs: 'Bytová otázka',
    ic: 'home',
    cil: 'Zaber {n} vchodů',
    n: 14,
    mer: 'domy',
    hacek: ['rady', 'rule', 'v domech platí o pravidlo víc'],
    dar: ['korist', 'crate', 'v bytech bývá lepší kořist']
  }
];
export const P5: Record<string, Plan5> = Object.fromEntries(PLANY5.map(p => [p.id, p]));

// ——— hodnosti ———
/** [kolik svítících měst, kolik celých krajů, muž, žena] */
export const HODNOSTI: [number, number, string, string][] = [
  [0, 0, 'Člověk s baterkou', 'Žena s baterkou'],
  [1, 0, 'Předseda města', 'Předsedkyně města'],
  [3, 0, 'Okresní tajemník', 'Okresní tajemnice'],
  [6, 1, 'Gubernátor', 'Gubernátorka'],
  [14, 3, 'Ministr světla', 'Ministryně světla'],
  [24, 5, 'Hlava pětiletky', 'Hlava pětiletky'],
  [40, 9, 'Otec poloviny země', 'Matka poloviny země'],
  [60, 14, 'Slunce Svazu', 'Slunce Svazu']
];

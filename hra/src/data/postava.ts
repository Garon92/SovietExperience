// Postava: povolání, silné a slabé stránky, dvanáct dovedností, 96 schopností a šest cest.
// Každá schopnost mění pravidlo. Kde ji hra opravdu používá, hlídá kontrola tools/test/schopnosti.mjs.
import type { Attr, Mod } from './rules';
import type { Look } from '../render/actors';
import type { Tvar } from '../core/state';

export type Dov = 'tez' | 'str' | 'tic' | 'zam' | 'mec' | 'che' | 'var' | 'lec' | 'riz' | 'obc' | 'rec' | 'vel';
/** cs = jméno, ic = ikona, jak = čím roste, m = co přidává každý bod dovednosti. */
export interface DovD {
  cs: string;
  ic: string;
  jak: string;
  m: Partial<Record<Mod, number>>;
}
export const DOV: Record<Dov, DovD> = {
  tez: { cs: 'Těžké zbraně', ic: 'swords', jak: 'rány zblízka a páčení', m: { melee: 0.32 } },
  str: { cs: 'Střelba', ic: 'gun', jak: 'každý výstřel', m: { gun: 0.22, hit: 0.09 } },
  tic: { cs: 'Tichý krok', ic: 'slip', jak: 'chůze kolem spících', m: { quiet: 0.35, dodge: 0.05 } },
  zam: { cs: 'Zámky', ic: 'lock', jak: 'otvírání zámků', m: { lock: 0.45 } },
  mec: { cs: 'Mechanika', ic: 'wrench', jak: 'stavba, opravy, rozebírání', m: { oprava: 0.35 } },
  che: { cs: 'Chemie', ic: 'pills', jak: 'kyselina na zámky a co se hází', m: { chem: 0.5 } },
  var: { cs: 'Vaření', ic: 'cook', jak: 'každé uvařené jídlo', m: { jidlo: 0.4 } },
  lec: { cs: 'Léčení', ic: 'bandage', jak: 'ošetřování sebe i jiných', m: { heal: 0.6 } },
  riz: { cs: 'Řízení', ic: 'truck', jak: 'kilometry za volantem', m: { nafta: -0.3 } },
  obc: { cs: 'Obchod', ic: 'scales', jak: 'každý dobrý obchod', m: { trade: 0.04 } },
  rec: { cs: 'Řeč', ic: 'conv', jak: 'rozhovory a smlouvání', m: { talk: 0.35 } },
  vel: { cs: 'Velení', ic: 'crown', jak: 'co udělá tvoje parta', m: { veleni: 0.3 } }
};
export const DOVN = Object.keys(DOV) as Dov[];

export interface Schop {
  id: string;
  d: Dov;
  at: 25 | 50 | 75 | 100;
  cs: string;
  ic: string;
  t: string;
  m?: Partial<Record<Mod, number>>;
}
const A = (d: Dov, L: [string, string, string, string, Partial<Record<Mod, number>>?][]): Schop[] =>
  L.map(([k, cs, ic, t, m], i) => ({ id: d + k, d, at: ([25, 25, 50, 50, 75, 75, 100, 100] as const)[i], cs, ic, t, m }));
/** Po dvojicích: na 25, 50, 75 a 100 si hráč bere jednu ze dvou. */
export const SCHOP: Schop[] = [
  ...A('tez', [
    ['Rozmach', 'Rozmach', 'swords', 'Rána zasáhne z poloviny i toho vedle.'],
    ['Vyraz', 'Vyražená zbraň', 'fist', 'Kritická rána vyrazí zbraň z ruky.'],
    ['Dvere', 'Klepu jednou', 'door', 'Dveře vykopneš vždycky a napoprvé. Je to slyšet.'],
    ['Paka', 'Citlivé páčidlo', 'crow', 'Jednou za vchod vypáčíš potichu.'],
    ['Zed', 'Bourák', 'brick', 'Příčku prorazíš holýma rukama, i do vedlejšího bytu.'],
    ['Znovu', 'V ráži', 'bolt', 'Kdo před tebou padne, vrátí ti až 4 akce. Jednou za kolo.'],
    ['Strach', 'Jdou z cesty', 'skull', 'Kdo má míň než tři čtvrtiny tvého zdraví, jde ti z cesty.'],
    ['Stroj', 'Kladivo na pancíře', 'gears', 'První rána zblízka rozbije soupeři pancíř. Dalším už nepřekáží.']
  ]),
  ...A('str', [
    ['Prvni', 'První rána', 'target', 'První výstřel z krytu nikdy nemine.'],
    ['Lampa', 'Zhasni', 'bulb', 'Sestřelíš svítící lampu a patro zhasne. Ve tmě tě hůř trefí.'],
    ['Kryci', 'Krycí palba', 'gun', 'Zásah vezme soupeři dvě akce.'],
    ['Stin', 'Rána ze stínu', 'moon', 'První výstřel ze zálohy bolí dvakrát tolik.'],
    ['Dva', 'Dva jednou ranou', 'burst', 'Kulka proletí i do dalšího za ním.'],
    ['Nabij', 'Rychlé ruce', 'ammo', 'Přebití nestojí žádnou akci.'],
    ['Jiste', 'Jistota', 'target', 'Dvakrát za boj rána, která nemine a je kritická.'],
    ['Okno', 'Z ulice do okna', 'eye', 'Hlídku v okně sundáš z ulice dřív, než vejdeš. Chce to pušku.']
  ]),
  ...A('tic', [
    ['Boty', 'Měkká podrážka', 'boot', 'V botách jdeš stejně tiše jako bez nich.'],
    ['Stin', 'Splyneš se zdí', 'eye', 'Uvidí tě až z dálky o třetinu kratší.'],
    ['Omrac', 'Uspávanka', 'fist', 'Zezadu omráčíš vždycky, i bez plížení.'],
    ['Kapsa', 'Dlouhé prsty', 'hand', 'Obereš i toho, kdo nespí.'],
    ['Klid', 'Jako doma', 'home', 'Dům kvůli tobě ztrácí o 85 % míň klidu.'],
    ['Past', 'Pastičkář', 'trap', 'Pasti kladeš i rušíš za chůze.'],
    ['Kradez', 'Nikdo nic neviděl', 'mask', 'Braní cizích věcí nikdo neuvidí. Koho obíráš o kapsu, ten ano.'],
    ['Zmiz', 'Zmizet', 'flee', 'Z boje zmizíš odkudkoliv. Jednou za boj.']
  ]),
  ...A('zam', [
    ['Drat', 'Pevná ruka', 'wire', 'Drát se ti v zámku nezlomí.', { lock: 15 }],
    ['Vchod', 'Generální klíč', 'key', 'Jeden klíč otevře celý vchod.'],
    ['Sluch', 'Sluch u dveří', 'ear', 'Víš, kdo je za dveřmi, a snáz ho překvapíš.'],
    ['Kouzlo', 'Kouzelník', 'star', 'Jednou za den otevřeš cokoliv.'],
    ['Druhy', 'Druhý vchod', 'stairs', 'V každém domě najdeš cestu sklepem.'],
    ['Proud', 'Pojistky', 'bolt', 'Vypneš proud ve vchodě. Do zítřka si tě sousedi nevšimnou.'],
    ['Trezor', 'Čich na trezory', 'safe', 'V každém trezoru najdeš navíc zboží na výměnu, třeba dolary, kávu nebo džíny.'],
    ['Zavora', 'Závora', 'shield', 'Tvoje dveře nikdo nevyrazí, sklad je v bezpečí.', { def: 15 }]
  ]),
  ...A('mec', [
    ['Levne', 'Něco z ničeho', 'wrench', 'Všechny opravy i dodělání kostry za polovic. Drezínu stavíš o 30 % levněji.'],
    ['Plan', 'Koukám, jak to dělají', 'plan', 'Z rozebraného vždycky plán. Výzkum stojí o třetinu míň.'],
    ['Dalka', 'Dálkové ovládání', 'antena', 'Kulomety na dvoře pálí na tvůj povel a domov se líp ubrání.', { def: 20 }],
    ['Bourat', 'Bez ztráty kytičky', 'gears', 'Z větších věcí zbude při rozebrání až o polovinu víc.'],
    ['Kulomet', 'Skládací kulomet', 'turret', 'V boji si postavíš kulomet. Chce 10 nábojů 7,62.'],
    ['Trikrat', 'Mazlíček', 'bolt', 'Jeden stroj jede třikrát rychleji.'],
    ['Dilna', 'Pojízdná dílna', 'truck', 'Vyrábíš kdekoliv.'],
    ['Nosic', 'Nosič', 'crate', 'Za tebou jede stroj a nosí věci.', { kg: 45 }]
  ]),
  ...A('che', [
    ['Prach', 'Domácí prach', 'ammo', 'Náboje bez oceli.'],
    ['Koure', 'Kouřovka', 'smoke', 'Každé ráno máš novou kouřovku, nejvýš tři.'],
    ['Kyselina', 'Kyselina', 'acid', 'Lahev kyseliny ti na zámky vydrží pětkrát déle.'],
    ['Svetlo', 'Světlice', 'flare', 'Každé ráno máš novou, nejvýš tři. V boji oslepí celou místnost, jen tebe ne.'],
    ['Pen', 'Plíseň je lék', 'pills', 'Ošetřovna uvaří každý třetí den penicilin.'],
    ['Plyn', 'Plyn', 'mask', 'Plyn dojde všude, kam to jde bez otvírání dveří. V boji sahá skoro 2× dál.'],
    ['Zareni', 'Velký úklid', 'rad', 'Každé ráno vstaneš bez ozáření.'],
    ['Signal', 'Signál', 'flare', 'Jednou za den přivoláš do boje dva spojence.']
  ]),
  ...A('var', [
    ['Tri', 'Velký hrnec', 'pot', 'Z jednoho hrnce jsou čtyři porce.'],
    ['Cesta', 'Svačina na cestu', 'food', 'Na cestách máš poloviční hlad.', { eat: -12 }],
    ['Palenka', 'Samohonka', 'vodka', 'Pět lahví pálenky nahradí kanystr v autě, a když chceš, i v generátoru.'],
    ['Hostina', 'Slavnostní tabule', 'cup', 'Jednou za den zvedne tvoje jídlo náladu celému domu.'],
    ['Borsc', 'Boršč', 'pot', 'Po tvém jídle máš celý den akci navíc.'],
    ['Zver', 'Maso ze zvěře', 'meat', 'Z každého zvířete je víc masa a skoro vždycky kůže. I bez nože.'],
    ['Treti', 'Tajná přísada', 'star', 'Každé tvoje jídlo má ještě jeden účinek navíc.'],
    ['Mesto', 'Polní kuchyně', 'people', 'Jeden hrnec za den stačí: Jídlo města je dnes i zítra o 25 výš.']
  ]),
  ...A('lec', [
    ['Obvaz', 'Rychlý obvaz', 'bandage', 'Ošetření v boji za jednu akci místo tří.'],
    ['Slabina', 'Anatomie', 'eye', 'Vidíš, kam koho zasáhnout, aby to bolelo nejvíc.', { crit: 8 }],
    ['Hoji', 'Bez jizev', 'hp', 'Zlomeniny ani jizvy po tobě nezůstanou.'],
    ['Vstan', 'Vstávej!', 'people', 'Zvedneš parťáka přímo v boji.'],
    ['Nakaza', 'Karanténa', 'shield', 'Nákaza, otrava ani nachlazení na tebe nemůžou.'],
    ['Kolo', 'Ještě ne', 'heart', 'Jednou za den máš po pádu ještě jedno kolo.'],
    ['Nepritel', 'Přísaha', 'conv', 'Nepřítel, kterého v boji ošetříš, se k tobě přidá. Jednou za den.'],
    ['Mesto', 'Obvodní doktor', 'home', 'Ve městech žije víc lidí a rány se ti hojí rychleji.', { heal: 30 }]
  ]),
  ...A('riz', [
    ['Snih', 'Sníh nevadí', 'snow', 'Sníh tě nezpomalí, auto ani bahno. Vánice ti silnici nezavře.'],
    ['Vlek', 'Na laně', 'rope', 'Odtáhneš vrak. Doma ho spravíš za míň dílů.'],
    ['Kryt', 'Auto jako zeď', 'truck', 'V boji na silnici tě trefí o 22 % hůř.'],
    ['Nafta', 'Lehká noha', 'fuel', 'Auto spálí polovinu paliva, spřežení sežere polovinu masa.'],
    ['Kolona', 'Kolona', 'truck', 'Tři auta na trasách jedou za mzdu jednoho.'],
    ['Teren', 'Mimo cesty', 'map', 'Jedeš rovně, i kde není cesta. O pětinu blíž. An-2 sedne kamkoliv.'],
    ['Vlak', 'Strojvůdce', 'train', 'Vlak jede naplno i bez posádky.'],
    ['Let', 'Vzdušný most', 'plane', 'Letadlo uveze plný náklad.']
  ]),
  ...A('obc', [
    ['Cena', 'Pravá cena', 'eye', 'Při výměně vidíš, co ti za každý kus dají.', { trade: 3 }],
    ['Sekera', 'Na dluh', 'note', 'Koupíš, i když nemáš. Stačí třetina ceny.'],
    ['Uplatek', 'Všimné', 'coin', 'Nepřítele jde uplatit.'],
    ['Pevna', 'Pevná cena', 'lock', 'Měsíc máš u pultu jedno zboží za stejnou cenu. Řidiči jezdí za tržní.'],
    ['Jediny', 'Monopol', 'crown', 'Kde ve městě svítí dvanáct tvých oken, prodáš všechno až o čtvrtinu dráž.'],
    ['Radio', 'Burza po rádiu', 'radio', 'Obchoduješ na dálku. Stačí vysílačka doma nebo v autě.'],
    ['Penize', 'Tvoje tvář na bankovce', 'coin', 'Rubly ti vezmou i tam, kde se jen mění věc za věc.', { trade: 5 }],
    ['Vchod', 'Beru celé', 'keys', 'Koupíš celý vchod bez boje.']
  ]),
  ...A('rec', [
    ['Vlidne', 'Milý hlas', 'conv', 'Cizí začínají vlídněji.', { talk: 8 }],
    ['Vaha', 'Vážné slovo', 'fist', 'Půlka slabších lidí se vzdá, než boj začne.'],
    ['Tajemstvi', 'Zpovědník', 'ear', 'Kdo něco tají, řekne ti to hned. Ostatní aspoň něco o svém domě.'],
    ['Dost', 'Dost!', 'hand', 'Jednou za boj zkusíš lidi zastavit větou. Šanci vidíš předem.'],
    ['Pretah', 'Lepší nabídka', 'people', 'Jednou za den k tobě do konce boje přejde nejslabší z cizí party.'],
    ['Maska', 'Cizí průkaz', 'badge', 'Vydáváš se za vojáka. Armáda na tebe nestřílí.'],
    ['Kraj', 'Mluvčí kraje', 'radio', 'Dobrá pověst z města se z půlky počítá v celém kraji.'],
    ['Smir', 'Smírčí soudce', 'scales', 'Usmíříš dvě frakce. Přízeň jedné druhé nevadí, pašování ano.']
  ]),
  ...A('vel', [
    ['Druhy', 'Ve třech', 'people', 'Vezmeš s sebou o jednoho parťáka víc.'],
    ['Cil', 'Na toho!', 'target', 'Koho máš vybraného, toho parťáci trefí o 15 % líp a bije o čtvrtinu silněji.'],
    ['Obrana', 'Zástupce', 'shield', 'Bez tebe brání parta domov o třetinu líp.'],
    ['Vyprava', 'Výprava', 'map', 'Pošleš partu na výpravu bez sebe.'],
    ['Oddily', 'Dva oddíly', 'flag', 'Venku můžou být o dvě výpravy víc.'],
    ['Zajatci', 'Práce místo cely', 'hammer', 'Zajatci si svobodu odpracují.'],
    ['Ceta', 'Četa', 'people', 'Vezmeš s sebou o čtyři parťáky víc.'],
    ['Mesto', 'Domobrana', 'home', 'Nájezdů je o 60 % míň a lidé se méně bojí.']
  ])
];
export const SCH: Record<string, Schop> = Object.fromEntries(SCHOP.map(s => [s.id, s]));
export const PRAHY = [25, 50, 75, 100] as const;
/** Co přidá schopnost tomu, komu totéž dává už jeho cesta: ani tady nesmí být volba do prázdna. */
export const SPOLU: Record<string, [string, string]> = {
  velZajatci: ['nacelnik', 'S tvou cestou pracují osm dní místo pěti.'],
  mecKulomet: ['inzenyr', 'S tvou cestou stačí pět.'],
  obcUplatek: ['kupec', 'S tvou cestou o třetinu levněji.'],
  obcVchod: ['kupec', 'S tvou cestou o třetinu levněji.']
};
/** Dvojice schopností na daném prahu. */
export const dvojice = (d: Dov, at: number) => SCHOP.filter(s => s.d === d && s.at === at);

export interface Cesta {
  id: string;
  cs: string;
  ic: string;
  /** stačí jedna z nich na 50 */ d: Dov[];
  t: string;
  jak: string;
  m: Partial<Record<Mod, number>>;
}
export const CESTY: Cesta[] = [
  {
    id: 'stin',
    cs: 'Stín',
    ic: 'moon',
    d: ['tic', 'zam'],
    t: 'dům tě neslyší',
    jak: 'Čtyři byty v jednom vchodě bez boje: najdeš schovku. V noci škodíš cizím táborům.',
    m: { quiet: 25, lock: 15 }
  },
  {
    id: 'hromotluk',
    cs: 'Hromotluk',
    ic: 'fist',
    d: ['tez', 'lec'],
    t: 'bolest přidává sílu',
    jak: 'Čím víc krvácíš, tím víc rány bolí. Stěna není překážka.',
    m: { hp: 30, melee: 15 }
  },
  {
    id: 'strelec',
    cs: 'Střelec',
    ic: 'target',
    d: ['str', 'che'],
    t: 'první rána je tvoje',
    jak: 'Před bojem si nachystáš léčku a vždycky začínáš.',
    m: { gun: 15, hit: 6 }
  },
  {
    id: 'kupec',
    cs: 'Kupec',
    ic: 'scales',
    d: ['obc', 'rec'],
    t: 'všechno má cenu',
    jak: 'Koupíš cokoliv: nepřítele v boji, celý vchod i klid od nájezdu.',
    m: { trade: 5, talk: 12 }
  },
  {
    id: 'inzenyr',
    cs: 'Inženýr',
    ic: 'gears',
    d: ['mec', 'che'],
    t: 'stroje jdou s tebou',
    jak: 'Kulomet i nosič bereš do terénu a stroje na dvoře jedou o pětinu rychleji.',
    m: { oprava: 25, def: 12, kg: 25 }
  },
  {
    id: 'nacelnik',
    cs: 'Náčelník',
    ic: 'people',
    d: ['vel', 'rec'],
    t: 'vedeš ostatní',
    jak: 'V terénu máš o člověka víc, bereš zajatce a posíláš výpravy.',
    m: { veleni: 25, talk: 10 }
  },
  {
    id: 'zachranar',
    cs: 'Záchranář',
    ic: 'lano',
    d: ['riz', 'var', 'lec'],
    t: 'nikoho nenecháš venku',
    jak: 'Na silnici potkáš uvízlé a pomůžeš jim. Každý z nich tě po jedné prohře odveze a o nic nepřijdeš.',
    m: { heal: 25, heat: 4 }
  }
];

/** Silná stránka stojí dva body, slabá dva vrací. Slabá navíc vždycky vytváří situace. */
export interface Stranka {
  id: string;
  cs: [string, string];
  ic: string;
  t: string;
  s: 1 | -1;
  m?: Partial<Record<Mod, number>>;
}
export const STRANKY: Stranka[] = [
  { id: 'nocni', s: 1, cs: ['Noční pták', 'Noční pták'], ic: 'moon', t: 've tmě vidíš dál a střílíš jako ve dne', m: { light: 5 } },
  { id: 'ruce', s: 1, cs: ['Zlaté ruce', 'Zlaté ruce'], ic: 'wrench', t: 'víc z nábytku, levnější opravy a lepší výrobky', m: { oprava: 20 } },
  { id: 'zaludek', s: 1, cs: ['Železný žaludek', 'Železný žaludek'], ic: 'food', t: 'zkažené ti neublíží, jíš a piješ míň', m: { eat: -15 } },
  { id: 'otuzilec', s: 1, cs: ['Otužilec', 'Otužilkyně'], ic: 'cold', t: 'mráz tě nechává v klidu', m: { heat: 6 } },
  { id: 'dvojite', s: 1, cs: ['Široká ramena', 'Široká ramena'], ic: 'bag', t: 'uneseš o deset kilo víc', m: { kg: 10 } },
  { id: 'usmev', s: 1, cs: ['Bezelstný úsměv', 'Bezelstný úsměv'], ic: 'conv', t: 'lidé ti věří', m: { talk: 14 } },
  { id: 'pamet', s: 1, cs: ['Paměť na tváře', 'Paměť na tváře'], ic: 'face', t: 'jméno a povahu cizích poznáš na první pohled', m: { talk: 6 } },
  { id: 'psi', s: 1, cs: ['Psi tě milují', 'Psi tě milují'], ic: 'dog', t: 'psi na tebe neútočí' },
  { id: 'spi', s: 1, cs: ['Spí na povel', 'Spí na povel'], ic: 'sleep', t: 'odpočineš si dvakrát rychleji' },
  { id: 'smelina', s: 1, cs: ['Od rodiny z trhu', 'Od rodiny z trhu'], ic: 'scales', t: 'lepší ceny od začátku', m: { trade: 5 } },
  { id: 'sest', s: 1, cs: ['Šestý smysl', 'Šestý smysl'], ic: 'ear', t: 'častěji překvapíš ty je a pasti ucítíš zdálky' },
  { id: 'prsty', s: 1, cs: ['Klavírní prsty', 'Klavírní prsty'], ic: 'lock', t: 'zámky jdou líp', m: { lock: 18 } },
  { id: 'plice', s: 1, cs: ['Dobré plíce', 'Dobré plíce'], ic: 'rad', t: 'záření bereš z poloviny' },
  {
    id: 'kostky',
    s: 1,
    cs: ['Dítě Štěstěny', 'Dítě Štěstěny'],
    ic: 'dice',
    t: 'co nevyjde, hned zkusíš znovu; pomůže jednou denně',
    m: { rare: 15 }
  },
  { id: 'kurak', s: -1, cs: ['Kuřák', 'Kuřačka'], ic: 'cig', t: 'bez cigaret se ti třesou ruce' },
  { id: 'dluh', s: -1, cs: ['Má dluh', 'Má dluh'], ic: 'note', t: 'začínáš s dluhem u lichváře' },
  { id: 'strachpsi', s: -1, cs: ['Bojí se psů', 'Bojí se psů'], ic: 'dog', t: 'u psů a vlků míříš o pětinu hůř' },
  { id: 'chrape', s: -1, cs: ['Chrápe', 'Chrápe'], ic: 'sleep', t: 'mimo domov tě v noci skoro vždycky něco vzbudí' },
  { id: 'svedomi', s: -1, cs: ['Svědomí', 'Svědomí'], ic: 'heart', t: 'krádež tě bude trápit' },
  { id: 'jedlik', s: -1, cs: ['Věčný hlad', 'Věčný hlad'], ic: 'food', t: 'víc jíš i piješ', m: { eat: 35 } },
  { id: 'kulha', s: -1, cs: ['Kulhá', 'Kulhá'], ic: 'boot', t: 'hlučnější krok a hůř uhýbáš', m: { quiet: -18, dodge: -5 } },
  { id: 'pije', s: -1, cs: ['Rád si přihne', 'Ráda si přihne'], ic: 'vodka', t: 'láhev v batohu večer nevydrží' },
  { id: 'kratko', s: -1, cs: ['Krátkozraký', 'Krátkozraká'], ic: 'eye', t: 'na dálku míříš o 8 % hůř', m: { light: -2 } },
  { id: 'tma', s: -1, cs: ['Bojí se tmy', 'Bojí se tmy'], ic: 'dark', t: 've tmě ztrácíš klid' },
  { id: 'pravda', s: -1, cs: ['Neumí lhát', 'Neumí lhát'], ic: 'conv', t: 'zalhat ani se za někoho vydávat neumíš' },
  { id: 'krev', s: -1, cs: ['Z krve omdlí', 'Z krve omdlí'], ic: 'blood', t: 'když krvácíš, máš o dvě akce míň' },
  { id: 'smolar', s: -1, cs: ['Smolař', 'Smolařka'], ic: 'luck', t: 'zbraně se ti ničí o polovinu rychleji', m: { rare: -10 } },
  { id: 'cejch', s: -1, cs: ['Byl v lágru', 'Byla v lágru'], ic: 'badge', t: 'armáda ti nevěří, vorové ano' }
];
export const STR: Record<string, Stranka> = Object.fromEntries(STRANKY.map(s => [s.id, s]));
/** Co si odporuje: noční pták se nebojí tmy, horník taky ne a doktor z krve neomdlí. */
const NESPOLU: [string, string][] = [
  ['nocni', 'tma'],
  ['nocni', 'kratko'],
  ['psi', 'strachpsi'],
  ['kostky', 'smolar'],
  ['plice', 'kurak'],
  ['hornik', 'tma'],
  ['doktorka', 'krev'],
  ['veteran', 'krev']
];
/** S čím z vybraného (povolání i stránky) se stránka tluče; prázdné, když sedí. */
export const tluceSe = (id: string, s: string[]): string =>
  NESPOLU.map(([a, b]) => (a === id ? b : b === id ? a : '')).find(x => x && s.includes(x)) || '';
export const BODY = 27;
/** Kam nejvýš jde vlastnost v pase a kam za úrovně. Kdo má na stropu všechny, může dál. */
export const STROP_PAS = 10,
  STROP_VL = 15;
/** Mužský, nebo ženský tvar. */
export const rodem = (cs: [string, string], z?: boolean) => cs[z ? 1 : 0];

export interface Pov {
  id: string;
  cs: [string, string];
  por: [string, string];
  ic: string;
  a: Record<Attr, number>;
  m: Partial<Record<Mod, number>>;
  /** Jedna věc, kterou nikdo jiný neumí. */ umi: string;
  dov: Partial<Record<Dov, number>>;
  look: Look;
  start: [string, number][];
  eq: string[];
  rub: number;
}
const L = (o: Partial<Look>): Look => ({ kind: 'clovek', body: 'bunda', head: 'nic', legs: 'boty', pack: true, seed: 11, ...o }) as Look;
export const POVOLANI: Pov[] = [
  {
    id: 'hornik',
    cs: ['Horník', 'Hornice'],
    por: ['hornik', 'hornik'],
    ic: 'pick',
    a: { sil: 7, mrs: 4, vyd: 6, roz: 3, vyr: 3, ste: 4 },
    m: { kg: 8, light: 3 },
    umi: 'vidí ve tmě a otevře zasypané sklepy',
    dov: { tez: 14, mec: 8 },
    look: L({ body: 'vatnik', head: 'usanka', face: 'vousy', seed: 11 }),
    start: [
      ['chleb', 1],
      ['voda', 1],
      ['drevo', 2],
      ['obvaz', 1]
    ],
    eq: ['sekera', 'rukavice', 'baterka'],
    rub: 20
  },
  {
    id: 'doktorka',
    cs: ['Doktor', 'Doktorka'],
    por: ['doktorka', 'doktorka'],
    ic: 'bandage',
    a: { sil: 3, mrs: 4, vyd: 4, roz: 7, vyr: 6, ste: 3 },
    m: { heal: 40, talk: 6 },
    umi: 'zvedne parťáka, který by jinak umřel',
    dov: { lec: 20, che: 8 },
    look: L({ body: 'kabat', head: 'satek', face: 'bryle', seed: 12 }),
    start: [
      ['lekarnicka', 1],
      ['obvaz', 3],
      ['penicilin', 1],
      ['voda', 1],
      ['chleb', 1]
    ],
    eq: ['nuz', 'baterka', 'valenky'],
    rub: 45
  },
  {
    id: 'zlodejka',
    cs: ['Zloděj', 'Zlodějka'],
    por: ['zlodejka', 'zlodejka'],
    ic: 'mask',
    a: { sil: 3, mrs: 7, vyd: 4, roz: 4, vyr: 3, ste: 6 },
    m: { lock: 20, quiet: 18 },
    umi: 'šperhák se nikdy neláme',
    dov: { zam: 18, tic: 12 },
    look: L({ body: 'bunda', head: 'cepice', face: 'sala', seed: 13 }),
    start: [
      ['drat', 4],
      ['klice', 1],
      ['cigarety', 3],
      ['voda', 1],
      ['cokolada', 1]
    ],
    eq: ['pacidlo', 'baterka', 'bagancata'],
    rub: 60
  },
  {
    id: 'veteran',
    cs: ['Afghánec', 'Afghánka'],
    por: ['veteran', 'veteran'],
    ic: 'target',
    a: { sil: 5, mrs: 5, vyd: 6, roz: 3, vyr: 3, ste: 5 },
    m: { gun: 12, hit: 5 },
    umi: 'v každém boji začíná',
    dov: { str: 18, vel: 8 },
    look: L({ body: 'plast', head: 'nic', face: 'oblicej', seed: 14 }),
    start: [
      ['naboje9', 2],
      ['tusonka', 1],
      ['obvaz', 1],
      ['vodka', 1]
    ],
    eq: ['pistole', 'bagancata', 'baterka'],
    rub: 25
  },
  {
    id: 'elektrikar',
    cs: ['Elektrikář', 'Elektrikářka'],
    por: ['domovnik', 'doktorka'],
    ic: 'bolt',
    a: { sil: 4, mrs: 5, vyd: 4, roz: 7, vyr: 3, ste: 4 },
    m: { oprava: 15 },
    umi: 'zapne výtahy a rozvaděče',
    dov: { mec: 18, zam: 6 },
    look: L({ body: 'bunda', head: 'cepice', face: 'oblicej', seed: 41, col: { body: '#4b5a48' } }),
    start: [
      ['drat', 5],
      ['zarovka', 2],
      ['izolepa', 1],
      ['chleb', 1],
      ['voda', 1]
    ],
    eq: ['hasak', 'baterka', 'bagancata'],
    rub: 35
  },
  {
    id: 'ridic',
    cs: ['Řidič', 'Řidička'],
    por: ['obchodnik', 'zlodejka'],
    ic: 'truck',
    a: { sil: 5, mrs: 5, vyd: 5, roz: 4, vyr: 4, ste: 4 },
    m: { nafta: -50 },
    umi: 'auto má od začátku a pálí jen polovinu',
    dov: { riz: 22, mec: 8 },
    look: L({ body: 'bunda', head: 'brigadyrka', face: 'vousy', seed: 42, col: { body: '#5a3f2a' } }),
    start: [
      ['kanystr', 2],
      ['chleb', 1],
      ['caj', 1],
      ['cigarety', 2]
    ],
    eq: ['hasak', 'rukavice', 'baterka'],
    rub: 40
  },
  {
    id: 'kuchar',
    cs: ['Kuchař', 'Kuchařka'],
    por: ['obchodnik', 'babka'],
    ic: 'cook',
    a: { sil: 5, mrs: 4, vyd: 5, roz: 4, vyr: 5, ste: 4 },
    m: { jidlo: 25, eat: -10 },
    umi: 'uvařené jídlo působí o víc než polovinu déle',
    dov: { var: 22, obc: 6 },
    look: L({ body: 'vatnik', head: 'cepice', face: 'oblicej', fat: 0.5, seed: 43, col: { body: '#8a8474' } }),
    start: [
      ['pohanka', 2],
      ['brambory', 3],
      ['cukr', 1],
      ['caj', 1],
      ['voda', 2]
    ],
    eq: ['nuz', 'valenky', 'baterka'],
    rub: 30
  },
  {
    id: 'mechanik',
    cs: ['Mechanik', 'Mechanička'],
    por: ['domovnik', 'doktorka'],
    ic: 'wrench',
    a: { sil: 6, mrs: 4, vyd: 4, roz: 6, vyr: 3, ste: 4 },
    m: { oprava: 20 },
    umi: 'z každého vraku si odnese plán',
    dov: { mec: 20, riz: 8 },
    look: L({ body: 'vatnik', head: 'brigadyrka', face: 'vousy', seed: 44, col: { body: '#3f4c5c' } }),
    start: [
      ['soucastky', 4],
      ['srot', 6],
      ['izolepa', 1],
      ['chleb', 1],
      ['voda', 1]
    ],
    eq: ['hasak', 'bagancata', 'baterka'],
    rub: 30
  },
  {
    id: 'ucitel',
    cs: ['Učitel', 'Učitelka'],
    por: ['deda', 'vedkyne'],
    ic: 'book',
    a: { sil: 3, mrs: 4, vyd: 4, roz: 7, vyr: 6, ste: 3 },
    m: { xp: 15 },
    umi: 'parťáci se učí dvakrát rychleji',
    dov: { rec: 16, vel: 12 },
    look: L({ body: 'kabat', head: 'nic', face: 'bryle', seed: 45 }),
    start: [
      ['kniha', 2],
      ['caj', 1],
      ['chleb', 1],
      ['voda', 1],
      ['sachy', 1]
    ],
    eq: ['nuz', 'avoska', 'baterka'],
    rub: 35
  },
  {
    id: 'hudebnik',
    cs: ['Hudebník', 'Hudebnice'],
    por: ['opilec', 'najemnice'],
    ic: 'music',
    a: { sil: 3, mrs: 5, vyd: 4, roz: 4, vyr: 7, ste: 4 },
    m: { talk: 12 },
    umi: 'hudbou uklidní dům i hospodu',
    dov: { rec: 20, tic: 6 },
    look: L({ body: 'bunda', head: 'nic', face: 'oblicej', seed: 46, col: { body: '#2c2a30' } }),
    start: [
      ['harmonika', 1],
      ['vodka', 1],
      ['chleb', 1],
      ['cigarety', 3]
    ],
    eq: ['nuz', 'bagancata', 'baterka'],
    rub: 50
  }
];
export const POV: Record<string, Pov> = Object.fromEntries(POVOLANI.map(p => [p.id, p]));

/** Vlastnosti otevírají možnosti, ne jen procenta. */
export const VLASTNOSTI: Record<Attr, [string, string, string]> = {
  sil: ['palicí udeříš za 5 akcí místo 6', 'trezor povolí i silou, parťáka odneseš z boje', 'vyrazíš zazděné dveře'],
  mrs: ['z balkonu na balkon, do bytu bez klíče', 'vojákům uhýbáš lépe', 'dvě akce navíc, když začínáš'],
  vyd: ['vánice tě nechladí', 'venku spíš jako ve spacáku', 'jednou denně přežiješ smrtelnou ránu'],
  roz: ['v boji hned poznáš, co na koho platí', 'oprava vrátí věc jako novou', 'výzkum za polovic'],
  vyr: ['promluvíš i s nepřítelem v boji', 'sjednáš příměří', 'frakce ti věří o deset bodů víc'],
  ste: ['co nevyjde, hned zkusíš znovu; pomůže jednou denně', 'druhý pokus pomůže dvakrát denně', 'jeden nezdar denně se rovnou povede']
};
export const STUPNE = [6, 8, 10] as const;

/** Barvy oblečení a pokrývek hlavy z fotky v pase, ať má postavička na sobě totéž. */
export const SATY: Record<string, string> = {
  vatnik: '#5c553b',
  kabat: '#424753',
  parka: '#575c3f',
  bunda: '#5a3427',
  plast: '#6c695b',
  kozich: '#95633c',
  svetr: '#6a5c44',
  satek: '#34435c',
  kapuce: '#5b6256',
  cepice: '#2b3f63',
  usanka: '#43321f',
  brigadyrka: '#8a7650',
  helma: '#5f664f',
  // barvy podle obrázků v batohu
  oblek: '#636f4c',
  chalat: '#96382f',
  papacha: '#6d675d',
  tubetejka: '#1d1f2a',
  tankukla: '#38322d'
};
/** Co je na fotce v pase, to má postava opravdu na sobě. Kapuce patří ke kabátu, na tu věc není. */
export const Z_FOTKY = {
  odev: { vatnik: 'vatnik', kabat: 'kabat', parka: 'parka', bunda: 'bunda', kozich: 'kabat' },
  cepice: { ne: '', kapuce: '', usanka: 'usanka', kulich: 'kulich', kepka: 'kepka', satek: 'satek', helma: 'usanka' }
} as const;
export const zFotky = (t: Tvar): string[] => [Z_FOTKY.odev[t.odev || 'vatnik'], Z_FOTKY.cepice[t.cepice || 'ne']].filter(Boolean);
/** Na tyhle dvě věci si musí přijít až ve hře: do pasu se s nimi nefotí. */
export const doPasu = (t: Tvar): Tvar => ({ ...t, odev: t.odev === 'kozich' ? 'kabat' : t.odev, cepice: t.cepice === 'helma' ? 'usanka' : t.cepice });
/** V čem se které povolání obvykle fotí. */
export const typicky = (c: Pov, zena: boolean): Pick<Tvar, 'odev' | 'cepice'> => ({
  odev: ({ plast: 'parka', kabat: 'kabat', bunda: 'bunda' } as const)[c.look.body as 'plast'] || 'vatnik',
  cepice:
    ({ usanka: 'usanka', cepice: 'kulich', brigadyrka: zena ? 'kulich' : 'kepka', satek: zena ? 'satek' : 'usanka' } as const)[
      c.look.head as 'usanka'
    ] || 'ne'
});
/** Postavička ve světě vypadá jako fotka v pase. */
export function postavicka(b: Look, t: Tvar): Look {
  return {
    ...b,
    body: t.odev || b.body,
    head: ({ ne: 'nic', usanka: 'usanka', kulich: 'cepice', kepka: 'brigadyrka', helma: 'helma', satek: 'satek', kapuce: 'kapuce' } as const)[
      t.cepice || 'ne'
    ],
    face: t.bryle ? 'bryle' : 'oblicej',
    strih: t.vlasy || 'kratke',
    vous: t.zena ? 'ne' : t.vousy || 'ne',
    female: !!t.zena,
    leta: t.vek ?? 1,
    vek: t.vek === 3 ? 'stary' : b.vek,
    stopa: t.jizva ? 'jizva' : t.omrzlina ? 'mraz' : t.saze ? 'saze' : undefined,
    fat: t.tvar === 'kulaty' ? 0.4 : t.tvar === 'hubeny' ? -0.15 : 0,
    tall: t.tvar === 'dlouhy' ? 1.05 : 1,
    col: {
      ...(b.col || {}),
      skin: ['#d3a386', '#c49070', '#ae7d58', '#9a6b48', '#b58560'][t.kuze ?? 1],
      vlasy: ['#292420', '#45352a', '#68503a', '#8c7450', '#743f26', '#857e73', '#cfcbbf'][t.barva ?? 1]
    }
  };
}
/** Jména dovedností. */
export const DOVCS = Object.fromEntries(DOVN.map(d => [d, DOV[d].cs])) as Record<Dov, string>;

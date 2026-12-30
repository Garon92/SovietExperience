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
  obc: { cs: 'Obchod', ic: 'scales', jak: 'každý dobrý obchod', m: { trade: 0.22 } },
  rec: { cs: 'Řeč', ic: 'conv', jak: 'rozhovory a smlouvání', m: { talk: 0.35 } },
  vel: { cs: 'Velení', ic: 'crown', jak: 'co udělá tvoje parta', m: { veleni: 0.5 } }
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
    ['Rozmach', 'Rozmach', 'swords', 'Rána zasáhne i toho vedle.'],
    ['Vyraz', 'Vyražená zbraň', 'fist', 'Kritická rána vyrazí zbraň z ruky.'],
    ['Dvere', 'Klepu jednou', 'door', 'Dveře vezmeš na jednu ránu. Je to slyšet.'],
    ['Paka', 'Citlivé páčidlo', 'crow', 'Jednou za vchod vypáčíš potichu.'],
    ['Zed', 'Bourák', 'brick', 'Probouráš příčku mezi pokoji.'],
    ['Znovu', 'V ráži', 'bolt', 'Kdo před tebou padne, vrátí ti až 4 akce. Jednou za kolo.'],
    ['Strach', 'Jdou z cesty', 'skull', 'Slabí se schovají, než vejdeš.'],
    ['Stroj', 'Kladivo na pancíře', 'gears', 'První rána zblízka rozbije soupeři pancíř. Dalším už nepřekáží.']
  ]),
  ...A('str', [
    ['Prvni', 'První rána', 'target', 'První výstřel z krytu nemine.'],
    ['Lampa', 'Zhasni', 'bulb', 'Sestřelíš lampu. Ve tmě tě hůř trefí.'],
    ['Kryci', 'Krycí palba', 'gun', 'Zásah vezme soupeři dvě akce.'],
    ['Stin', 'Rána ze stínu', 'moon', 'Dokud o tobě neví, dvojnásobek.'],
    ['Dva', 'Dva jednou ranou', 'burst', 'Kulka proletí i do dalšího za ním.'],
    ['Nabij', 'Rychlé ruce', 'ammo', 'Přebití nestojí nic.'],
    ['Jiste', 'Jistota', 'target', 'Jednou za boj zásah bez hodu.'],
    ['Okno', 'Z ulice do okna', 'eye', 'Sundáš hlídku v okně dřív, než vejdeš.']
  ]),
  ...A('tic', [
    ['Boty', 'Měkká podrážka', 'boot', 'V botách jdeš stejně tiše jako bez nich.'],
    ['Stin', 'Splyneš se zdí', 'eye', 'Uvidí tě o třetinu později.', {}],
    ['Omrac', 'Uspávanka', 'fist', 'Zezadu omráčíš vždycky, i bez plížení.'],
    ['Kapsa', 'Dlouhé prsty', 'hand', 'Obereš i toho, kdo nespí.'],
    ['Klid', 'Jako doma', 'home', 'Dům kvůli tobě ztrácí o 85 % míň klidu.'],
    ['Past', 'Pastičkář', 'trap', 'Pasti kladeš i rušíš za chůze.'],
    ['Kradez', 'Nikdo nic neviděl', 'mask', 'Braní cizích věcí nikdo neuvidí. Koho obíráš o kapsu, ten ano.'],
    ['Zmiz', 'Zmizet', 'flee', 'Z boje se vytratíš, kdy chceš.']
  ]),
  ...A('zam', [
    ['Drat', 'Pevná ruka', 'wire', 'Drát se ti v zámku nezlomí.'],
    ['Vchod', 'Generální klíč', 'key', 'Jeden klíč otevře celý vchod.'],
    ['Sluch', 'Sluch u dveří', 'ear', 'Víš, kdo je za dveřmi.'],
    ['Kouzlo', 'Kouzelník', 'star', 'Jednou za den otevřeš cokoliv.'],
    ['Druhy', 'Druhý vchod', 'stairs', 'V každém domě najdeš cestu sklepem.'],
    ['Proud', 'Pojistky', 'bolt', 'Vypneš proud v celém vchodě.'],
    ['Trezor', 'Čich na trezory', 'safe', 'V trezoru je vždycky něco ze Západu.'],
    ['Zavora', 'Závora', 'shield', 'Tvoje dveře nikdo nevyrazí, sklad je v bezpečí.', { def: 15 }]
  ]),
  ...A('mec', [
    ['Levne', 'Něco z ničeho', 'wrench', 'Opravy za polovic, stavba vozidel o 30 % levnější.'],
    ['Plan', 'Koukám, jak to dělají', 'plan', 'Z rozebraného vždycky plán.'],
    ['Dalka', 'Dálkové ovládání', 'antena', 'Stroje řídíš na dálku, i v boji.'],
    ['Bourat', 'Bez ztráty kytičky', 'gears', 'Z rozebraných věcí zbude o polovinu víc.'],
    ['Kulomet', 'Skládací kulomet', 'turret', 'Kulomet s sebou v batohu.'],
    ['Trikrat', 'Mazlíček', 'bolt', 'Jeden stroj jede třikrát rychleji.'],
    ['Dilna', 'Pojízdná dílna', 'truck', 'Vyrábíš kdekoliv.'],
    ['Nosic', 'Nosič', 'crate', 'Za tebou jede stroj a nosí věci.', { kg: 45 }]
  ]),
  ...A('che', [
    ['Prach', 'Domácí prach', 'ammo', 'Náboje bez oceli.'],
    ['Koure', 'Kouřovka', 'smoke', 'Každé třetí ráno máš novou kouřovku.'],
    ['Kyselina', 'Kyselina', 'acid', 'Rozežere zámek i pancíř.'],
    ['Svetlo', 'Světlice', 'flare', 'Každé třetí ráno máš novou. Oslepí celou místnost.'],
    ['Pen', 'Plíseň je lék', 'pills', 'Ošetřovna uvaří každý pátý den penicilin.'],
    ['Plyn', 'Plyn', 'mask', 'Uspíš celou chodbu naráz.'],
    ['Zareni', 'Velký úklid', 'rad', 'Každé ráno se ti sníží ozáření o 25.'],
    ['Signal', 'Signál', 'flare', 'Jednou za den přivoláš spojence.']
  ]),
  ...A('var', [
    ['Tri', 'Pro tři', 'pot', 'Z jednoho hrnce se nají tři.'],
    ['Cesta', 'Svačina na cestu', 'food', 'Na cestách máš poloviční hlad.', { eat: -12 }],
    ['Palenka', 'Samohonka', 'vodka', 'Pálenka je palivo i platidlo.'],
    ['Hostina', 'Slavnostní tabule', 'cup', 'Hostina zvedne náladu celému domu.'],
    ['Borsc', 'Boršč', 'pot', 'Po tvém jídle akce navíc celý den.'],
    ['Zver', 'Maso ze zvěře', 'meat', 'Z vlka i psa je večeře.'],
    ['Treti', 'Tajná přísada', 'star', 'Každé jídlo má účinek navíc.'],
    ['Mesto', 'Polní kuchyně', 'people', 'Dokud vaříš, město nehladoví.']
  ]),
  ...A('lec', [
    ['Obvaz', 'Rychlý obvaz', 'bandage', 'Ošetření za jednu akci.'],
    ['Slabina', 'Anatomie', 'eye', 'Vidíš, kde to bolí nejvíc.', { crit: 8 }],
    ['Hoji', 'Bez jizev', 'hp', 'Zranění po tobě nezůstávají.'],
    ['Vstan', 'Vstávej!', 'people', 'Zvedneš parťáka přímo v boji.'],
    ['Nakaza', 'Karanténa', 'shield', 'Nákaza se od tebe nešíří.'],
    ['Kolo', 'Ještě ne', 'heart', 'Po pádu máš jedno kolo navíc.'],
    ['Nepritel', 'Přísaha', 'conv', 'Ošetřený nepřítel se přidá k tobě.'],
    ['Mesto', 'Obvodní doktor', 'home', 'Město se hojí samo.']
  ]),
  ...A('riz', [
    ['Snih', 'Sníh nevadí', 'snow', 'Vánice ani závěje nezdrží.'],
    ['Vlek', 'Na laně', 'rope', 'Odtáhneš vrak. Doma ho spravíš za míň dílů.'],
    ['Kryt', 'Auto jako zeď', 'truck', 'Na silnici bojuješ z krytu.'],
    ['Nafta', 'Lehká noha', 'fuel', 'Poloviční spotřeba.'],
    ['Kolona', 'Kolona', 'truck', 'Tři auta na trasách jedou za mzdu jednoho.'],
    ['Teren', 'Mimo cesty', 'map', 'Jedeš rovně, i kde není cesta.'],
    ['Vlak', 'Strojvůdce', 'train', 'Vlak jede naplno i bez posádky.'],
    ['Let', 'Vzdušný most', 'plane', 'Letadlo veze náklad.']
  ]),
  ...A('obc', [
    ['Cena', 'Pravá cena', 'eye', 'Vidíš, co věc opravdu stojí.'],
    ['Sekera', 'Na dluh', 'note', 'Koupíš, i když nemáš.'],
    ['Uplatek', 'Všimné', 'coin', 'Nepřítele jde uplatit.'],
    ['Pevna', 'Pevná cena', 'lock', 'Měsíc máš u pultu jedno zboží za stejnou cenu. Řidiči jezdí za tržní.'],
    ['Jediny', 'Monopol', 'crown', 'Ve městě prodáváš jediný ty.'],
    ['Radio', 'Burza po rádiu', 'radio', 'Obchoduješ na dálku.'],
    ['Penize', 'Tvoje tvář na bankovce', 'coin', 'Tvoje peníze platí všude.'],
    ['Vchod', 'Beru celé', 'keys', 'Koupíš celý vchod bez boje.']
  ]),
  ...A('rec', [
    ['Vlidne', 'Milý hlas', 'conv', 'Cizí začínají vlídněji.', { talk: 8 }],
    ['Vaha', 'Vážné slovo', 'fist', 'Slabší s tebou nebojují.'],
    ['Tajemstvi', 'Zpovědník', 'ear', 'Každý prozradí jedno tajemství.'],
    ['Dost', 'Dost!', 'hand', 'Jednou za boj ho můžeš utnout větou.'],
    ['Pretah', 'Lepší nabídka', 'people', 'Přetáhneš člověka jiné partě.'],
    ['Maska', 'Cizí průkaz', 'badge', 'Vydáváš se za jinou frakci.'],
    ['Kraj', 'Mluvčí kraje', 'radio', 'Tvoje slovo slyší celý kraj.'],
    ['Smir', 'Smírčí soudce', 'scales', 'Usmíříš dvě frakce. Přízeň jedné druhé nevadí, pašování ano.']
  ]),
  ...A('vel', [
    ['Druhy', 'Ve třech', 'people', 'Vezmeš s sebou druhého parťáka.'],
    ['Cil', 'Na toho!', 'target', 'Koho máš vybraného, toho parťáci trefí o 15 % líp.'],
    ['Obrana', 'Zástupce', 'shield', 'Parta ubrání dvůr bez tebe.'],
    ['Vyprava', 'Výprava', 'map', 'Pošleš partu na výpravu bez sebe.'],
    ['Oddily', 'Dva oddíly', 'flag', 'Dvě výpravy naráz.'],
    ['Zajatci', 'Práce místo cely', 'hammer', 'Zajatci si svobodu odpracují.'],
    ['Ceta', 'Četa', 'people', 'V terénu vás může být šest.'],
    ['Mesto', 'Domobrana', 'home', 'Města se brání sama.']
  ])
];
export const SCH: Record<string, Schop> = Object.fromEntries(SCHOP.map(s => [s.id, s]));
export const PRAHY = [25, 50, 75, 100] as const;
/** Dvojice schopností na daném prahu. */
export const dvojice = (d: Dov, at: number) => SCHOP.filter(s => s.d === d && s.at === at);

export interface Cesta {
  id: string;
  cs: string;
  ic: string;
  d: [Dov, Dov];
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
    m: { trade: 20, talk: 12 }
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
  { id: 'nocni', s: 1, cs: ['Noční pták', 'Noční pták'], ic: 'moon', t: 've tmě vidíš dál', m: { light: 5 } },
  { id: 'ruce', s: 1, cs: ['Zlaté ruce', 'Zlaté ruce'], ic: 'wrench', t: 'z vraku dostaneš víc', m: { oprava: 20 } },
  { id: 'zaludek', s: 1, cs: ['Železný žaludek', 'Železný žaludek'], ic: 'food', t: 'zkažené ti neublíží, jíš a piješ míň', m: { eat: -10 } },
  { id: 'otuzilec', s: 1, cs: ['Otužilec', 'Otužilkyně'], ic: 'cold', t: 'mráz tě nechává v klidu', m: { heat: 6 } },
  { id: 'dvojite', s: 1, cs: ['Široká ramena', 'Široká ramena'], ic: 'bag', t: 'uneseš o deset kilo víc', m: { kg: 10 } },
  { id: 'usmev', s: 1, cs: ['Bezelstný úsměv', 'Bezelstný úsměv'], ic: 'conv', t: 'lidé ti věří', m: { talk: 14 } },
  { id: 'pamet', s: 1, cs: ['Paměť na tváře', 'Paměť na tváře'], ic: 'face', t: 'jméno a hlavní vlastnost poznáš na první pohled' },
  { id: 'psi', s: 1, cs: ['Psi tě milují', 'Psi tě milují'], ic: 'dog', t: 'psi na tebe neútočí' },
  { id: 'spi', s: 1, cs: ['Spí na povel', 'Spí na povel'], ic: 'sleep', t: 'odpočineš si za polovic' },
  { id: 'smelina', s: 1, cs: ['Od rodiny z trhu', 'Od rodiny z trhu'], ic: 'scales', t: 'lepší ceny od začátku', m: { trade: 12 } },
  { id: 'sest', s: 1, cs: ['Šestý smysl', 'Šestý smysl'], ic: 'ear', t: 'přepadení ucítíš předem' },
  { id: 'prsty', s: 1, cs: ['Klavírní prsty', 'Klavírní prsty'], ic: 'lock', t: 'zámky jdou líp', m: { lock: 18 } },
  { id: 'plice', s: 1, cs: ['Dobré plíce', 'Dobré plíce'], ic: 'rad', t: 'záření bereš z poloviny' },
  { id: 'kostky', s: 1, cs: ['Dítě Štěstěny', 'Dítě Štěstěny'], ic: 'dice', t: 'jeden hod denně znovu', m: { rare: 12 } },
  { id: 'kurak', s: -1, cs: ['Kuřák', 'Kuřačka'], ic: 'cig', t: 'bez cigaret se ti třesou ruce' },
  { id: 'dluh', s: -1, cs: ['Má dluh', 'Má dluh'], ic: 'note', t: 'začínáš s dluhem u lichváře' },
  { id: 'strachpsi', s: -1, cs: ['Bojí se psů', 'Bojí se psů'], ic: 'dog', t: 'u psů ti klesne přesnost' },
  { id: 'chrape', s: -1, cs: ['Chrápe', 'Chrápe'], ic: 'sleep', t: 'v noci tě slyší celý vchod' },
  { id: 'svedomi', s: -1, cs: ['Svědomí', 'Svědomí'], ic: 'heart', t: 'krádež tě bude trápit' },
  { id: 'jedlik', s: -1, cs: ['Věčný hlad', 'Věčný hlad'], ic: 'food', t: 'víc jíš i piješ', m: { eat: 35 } },
  { id: 'kulha', s: -1, cs: ['Kulhá', 'Kulhá'], ic: 'boot', t: 'hlučnější krok a hůř uhýbáš', m: { quiet: -18, dodge: -5 } },
  { id: 'pije', s: -1, cs: ['Rád si přihne', 'Ráda si přihne'], ic: 'vodka', t: 'láhev v batohu večer nevydrží' },
  { id: 'kratko', s: -1, cs: ['Krátkozraký', 'Krátkozraká'], ic: 'eye', t: 'na dálku míříš hůř', m: { light: -2 } },
  { id: 'tma', s: -1, cs: ['Bojí se tmy', 'Bojí se tmy'], ic: 'dark', t: 've tmě ztrácíš klid' },
  { id: 'pravda', s: -1, cs: ['Neumí lhát', 'Neumí lhát'], ic: 'conv', t: 'lest ti nikdy nevyjde' },
  { id: 'krev', s: -1, cs: ['Z krve omdlí', 'Z krve omdlí'], ic: 'blood', t: 'krvácení ti bere akce' },
  { id: 'smolar', s: -1, cs: ['Smolař', 'Smolařka'], ic: 'luck', t: 'věci se ti rozbíjejí', m: { rare: -10 } },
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
  sil: ['těžká zbraň stojí o akci míň', 'trezor povolí i silou, parťáka odneseš z boje', 'vyrazíš zazděné dveře'],
  mrs: ['z balkonu na balkon, do bytu bez klíče', 'vojákům uhýbáš lépe', 'dvě akce navíc, když začínáš'],
  vyd: ['vánice tě nechladí', 'venku spíš jako ve spacáku', 'jednou denně přežiješ smrtelnou ránu'],
  roz: ['v boji hned poznáš, co na koho platí', 'oprava vrátí věc jako novou', 'výzkum za polovic'],
  vyr: ['promluvíš i s nepřítelem v boji', 'sjednáš příměří', 'frakce ti věří o deset bodů víc'],
  ste: ['jeden hod denně znovu', 'dva hody denně znovu', 'jednou denně určíš výsledek']
};
export const STUPNE = [6, 8, 10] as const;

/** Barvy oblečení a pokrývek hlavy z fotky v pase, ať má postavička na sobě totéž. */
export const SATY: Record<string, string> = {
  vatnik: '#5c553b',
  kabat: '#424753',
  parka: '#575c3f',
  bunda: '#553a2c',
  plast: '#6c695b',
  kozich: '#896f56',
  svetr: '#6a5c44',
  satek: '#455967',
  kapuce: '#5b6256',
  cepice: '#555f6c',
  usanka: '#43321f',
  brigadyrka: '#75674f',
  helma: '#5f664f'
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

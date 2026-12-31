// POZOR, PROZRAZUJE: lidé: povahy, přání, tajemství a co kdo řekne. {muž|žena} podle mluvčího, [muž|žena] podle hráče. Obsah příhod: hráč tenhle soubor číst nemá.
import type { Dov } from './postava';
/** Sklony: dar = štědrost, cest = poctivost, odv = odvaha, vzt = vzteklost, druz = jde s lidmi, obch = tvrdost v obchodě. Vše −40 až 40. */
export type Sklon = 'dar' | 'cest' | 'odv' | 'vzt' | 'druz' | 'obch';
export interface Rys {
  id: string;
  cs: [string, string];
  ic: string;
  p: Partial<Record<Sklon, number>>;
  /** jak se ozve */ rec: string[];
  /** co to znamená pro hráče, jednou větou */ t: string;
  /** s čím se nesnese */ ne?: string[];
  /** co umí navíc, když je v partě: dovednost a kolik */ um?: Partial<Record<Dov, number>>;
}
export const RYSY: Rys[] = [
  {
    id: 'poctivy',
    cs: ['poctivý', 'poctivá'],
    ic: 'check',
    p: { cest: 35, obch: -5 },
    rec: ['Dobrý den. Nejdu ti po krku.', 'Co řeknu, to platí.'],
    t: 'Neokrade tě a nelže.',
    ne: ['lhar', 'dlouhoprsty']
  },
  {
    id: 'lhar',
    cs: ['lhář', 'lhářka'],
    ic: 'x',
    p: { cest: -42, druz: 8 },
    rec: ['Věř mi, já nikdy nelžu.', 'Vím o plném skladu. Vážně.', '[Kamaráde|Kamarádko]! Dlouho jsme se neviděli!'],
    t: 'Tipy si vymýšlí a zboží občas taky.',
    ne: ['poctivy', 'pobozny']
  },
  {
    id: 'lakomy',
    cs: ['lakomý', 'lakomá'],
    ic: 'scales',
    p: { dar: -36, obch: 18 },
    rec: ['Zadarmo ani kouř z komína.', 'Všechno má cenu. I tohle ahoj.'],
    t: 'Něco {z něj|z ní} vyprosit je těžké. Smlouvá do krve.',
    ne: ['stedry']
  },
  {
    id: 'stedry',
    cs: ['štědrý', 'štědrá'],
    ic: 'gift',
    p: { dar: 36, obch: -14, druz: 10 },
    rec: ['Mám dvě. Vem si jednu.', 'Kdo dává, tomu nezamrzne.'],
    t: 'Rád dá víc, než dostane.',
    ne: ['lakomy', 'vypocitavy']
  },
  {
    id: 'hrdy',
    cs: ['hrdý', 'hrdá'],
    ic: 'crown',
    p: { dar: 6, odv: 18, druz: -10 },
    rec: ['Nic nepotřebuju.', 'Stojím rovně. To dneska není málo.'],
    t: 'Almužna {ho|ji} urazí. Směna ne.',
    ne: ['zoufaly']
  },
  {
    id: 'zoufaly',
    cs: ['zoufalý', 'zoufalá'],
    ic: 'food',
    p: { cest: -12, druz: 18, obch: -12 },
    rec: ['Tři dny jsem {nejedl|nejedla}…', 'Prosím. Aspoň kousek chleba.'],
    t: 'Za jídlo udělá cokoliv. I špatného.',
    ne: ['hrdy']
  },
  {
    id: 'drsny',
    cs: ['drsný', 'drsná'],
    ic: 'fist',
    p: { vzt: 30, odv: 24, druz: -12 },
    rec: ['Tohle je moje ulice.', 'Ruce ať vidím.', 'Pěkný batoh. Škoda ho nosit.'],
    t: 'Na hrozby odpovídá pěstí.',
    ne: ['zbabely', 'hodny'],
    um: { tez: 14 }
  },
  {
    id: 'hodny',
    cs: ['hodný', 'hodná'],
    ic: 'heart',
    p: { dar: 22, cest: 16, druz: 18, vzt: -20 },
    rec: ['Pojď se ohřát, je místo.', 'Ty ještě žiješ? To je dobře.'],
    t: 'Pomůže, i když nemusí.',
    ne: ['drsny', 'pomstychtivy'],
    um: { lec: 8 }
  },
  {
    id: 'blazen',
    cs: ['blázen', 'bláznivá'],
    ic: 'ghost',
    p: {},
    rec: ['Slyšíš taky tu televizi?', 'Pst. Domovník počítá kroky.', 'Měsíc má dneska ušanku.'],
    t: 'Nikdy nevíš. Kostka tu má větší slovo.'
  },
  {
    id: 'plachy',
    cs: ['plachý', 'plachá'],
    ic: 'quiet',
    p: { odv: -24, druz: -14, vzt: -14 },
    rec: ['…Dobrý.', 'Já… už půjdu.'],
    t: 'Mluví málo a snadno se lekne.',
    ne: ['upovidany', 'drsny'],
    um: { tic: 12 }
  },
  {
    id: 'upovidany',
    cs: ['upovídaný', 'upovídaná'],
    ic: 'talk',
    p: { druz: 22 },
    rec: ['Konečně živá duše! Sedni si.', 'Víš, co povídala Klava ze třetího?'],
    t: 'Poví dvakrát víc než ostatní.',
    ne: ['plachy', 'mlcenlivy'],
    um: { rec: 10 }
  },
  {
    id: 'mlcenlivy',
    cs: ['mlčenlivý', 'mlčenlivá'],
    ic: 'mute',
    p: { druz: -10, cest: 8 },
    rec: ['Hm.', 'No.'],
    t: 'Málokdy ti poví, kde něco najdeš. Co slíbí, udělá.',
    ne: ['upovidany']
  },
  {
    id: 'zvedavy',
    cs: ['zvědavý', 'zvědavá'],
    ic: 'search',
    p: { druz: 14 },
    rec: ['Co máš v tom batohu?', 'Odkud jdeš? Jak to tam vypadá?'],
    t: 'Řekni {mu|jí} něco nového a {je tvůj|je tvoje}.'
  },
  {
    id: 'podezrivy',
    cs: ['podezřívavý', 'podezřívavá'],
    ic: 'eye',
    p: { druz: -18, obch: 8 },
    rec: ['Kdo tě poslal?', 'Stůj. Blíž ne.'],
    t: 'Nejdřív pověst, potom řeči.'
  },
  {
    id: 'verny',
    cs: ['věrný', 'věrná'],
    ic: 'heart2',
    p: { cest: 20, druz: 6 },
    rec: ['Koho mám {rád|ráda}, toho neopustím.', 'Kdo mi pomůže, ten u mě má dveře.'],
    t: 'V partě neodejde, dokud {ho|ji} nezradíš.',
    ne: ['vypocitavy']
  },
  {
    id: 'vypocitavy',
    cs: ['vypočítavý', 'vypočítavá'],
    ic: 'coin',
    p: { dar: -14, obch: 12, cest: -8 },
    rec: ['Co z toho budu mít?', 'Pravda stojí pět rublů.'],
    t: 'Za peníze udělá všechno, bez nich nic.',
    ne: ['stedry', 'verny'],
    um: { obc: 12 }
  },
  {
    id: 'pomstychtivy',
    cs: ['pomstychtivý', 'pomstychtivá'],
    ic: 'vztek',
    p: { vzt: 18, odv: 10 },
    rec: ['Mám dlouhý seznam jmen.', 'Nezapomínám.'],
    t: 'Křivdu si pamatuje dvakrát tak dlouho.',
    ne: ['hodny']
  },
  {
    id: 'pracovity',
    cs: ['pracovitý', 'pracovitá'],
    ic: 'hammer',
    p: { cest: 10 },
    rec: ['Mluv, já u toho budu dělat.', 'Ruce v klíně hřejou nejmíň.'],
    t: 'Doma udělá o třetinu víc.',
    ne: ['liny'],
    um: { mec: 12 }
  },
  {
    id: 'liny',
    cs: ['líný', 'líná'],
    ic: 'bed',
    p: { druz: 8, vzt: -10 },
    rec: ['Zítra taky bude den.', 'Sedím. To je taky práce.'],
    t: 'Doma udělá o třetinu míň, zato nikdy nespěchá pryč.',
    ne: ['pracovity']
  },
  {
    id: 'chytry',
    cs: ['chytrý', 'chytrá'],
    ic: 'brain',
    p: { obch: 6 },
    rec: ['Tři možnosti. Dvě jsou špatné.', 'Četl{|a} jsem o tom.'],
    t: 'V tom, co dělá, se zlepšuje dvakrát rychleji.',
    ne: ['prostoduchy'],
    um: { mec: 8, che: 10 }
  },
  {
    id: 'prostoduchy',
    cs: ['prostoduchý', 'prostoduchá'],
    ic: 'sun',
    p: { cest: 14, druz: 12, obch: -16 },
    rec: ['Jé, človíček!', 'Povídali, že to do jara přejde.'],
    t: 'Uvěří skoro všemu.',
    ne: ['chytry', 'podezrivy']
  },
  {
    id: 'opilec',
    cs: ['pijan', 'pijanka'],
    ic: 'vodka',
    p: { cest: -10, druz: 14 },
    rec: ['Nemáš něco na zahřátí?', 'Já nejsem {opilý|opilá}. To ta ulice.'],
    t: 'Láhev otevře víc než klíče.',
    ne: ['stridmy']
  },
  {
    id: 'stridmy',
    cs: ['střídmý', 'střídmá'],
    ic: 'water',
    p: { cest: 8 },
    rec: ['Čistá hlava, čistá ruka.', 'Nepiju. A pamatuju si.'],
    t: 'Jí půlku. Na flašku {ho|ji} nedostaneš.',
    ne: ['opilec']
  },
  {
    id: 'pobozny',
    cs: ['pobožný', 'pobožná'],
    ic: 'krize',
    p: { cest: 18, vzt: -18, dar: 10 },
    rec: ['Pán s tebou.', 'Svíčka hoří. Ještě nejsme sami.'],
    t: 'Kdo se vzdal, tomu máš věci vrátit. Hlídá si to.',
    ne: ['cynik', 'lhar'],
    um: { lec: 10 }
  },
  {
    id: 'cynik',
    cs: ['cynik', 'cynička'],
    ic: 'skull',
    p: { druz: -8, obch: 6 },
    rec: ['Zdravíme budoucí mrtvolu.', 'Konec světa. A pořád fronty.'],
    t: 'Nic {ho|ji} nepřekvapí. Špatná zpráva náladu skoro nezkazí.',
    ne: ['pobozny']
  },
  {
    id: 'hrac',
    cs: ['hazardní hráč', 'hazardní hráčka'],
    ic: 'dice',
    p: { cest: -6, druz: 12 },
    rec: ['Sudá, nebo lichá?', 'Dneska mám šťastný den. Hrajem?'],
    t: 'Hraje kostky o cokoliv.'
  },
  {
    id: 'sberatel',
    cs: ['sběratel', 'sběratelka'],
    ic: 'matr',
    p: { obch: -10 },
    rec: ['Nemáš něco z dřívějška?', 'Odznaky, známky, cokoliv.'],
    t: 'Za starožitnosti platí dvojnásob.'
  },
  {
    id: 'zbabely',
    cs: ['zbabělý', 'zbabělá'],
    ic: 'strach',
    p: { odv: -36, vzt: -20 },
    rec: ['Já nic neviděl{|a}!', 'Jen mi nic nedělej.'],
    t: 'V boji uteče, hrozba stačí.',
    ne: ['drsny', 'hrdina']
  },
  {
    id: 'hrdina',
    cs: ['odvážný', 'odvážná'],
    ic: 'medaile',
    p: { odv: 32, druz: 6 },
    rec: ['Kdo jiný než my?', 'Strach jsem nechal{|a} doma.'],
    t: 'V boji jde první a drží nejdéle.',
    ne: ['zbabely', 'plachy'],
    um: { tez: 10, str: 10 }
  },
  {
    id: 'nespavec',
    cs: ['nespavec', 'nespavá'],
    ic: 'moon',
    p: {},
    rec: ['Nespím od srpna.', 'V noci je líp vidět.'],
    t: 'Jako noční hlídka má cenu dvou.'
  },
  {
    id: 'zimomrivy',
    cs: ['zimomřivý', 'zimomřivá'],
    ic: 'cold',
    p: {},
    rec: ['Mně je zima i v červenci.', 'Nemáš deku navíc?'],
    t: 'Pod −10 °C dělá o pětinu pomaleji, dokud nemá teplý kabát.',
    ne: ['otuzily']
  },
  {
    id: 'otuzily',
    cs: ['otužilý', 'otužilá'],
    ic: 'snow',
    p: { odv: 8 },
    rec: ['Kabát? Ten nosím jen na fotku.', 'Ráno se myju studenou. Vždycky.'],
    t: 'Hlídá kamna: doma v nich všechno vydrží dvakrát déle.',
    ne: ['zimomrivy']
  },
  {
    id: 'pedant',
    cs: ['pedant', 'pedantka'],
    ic: 'rule',
    p: { obch: 6, cest: 10 },
    rec: ['Boty si očisti.', 'Pořádek musí být i po konci světa.'],
    t: 'V domě, kde je opravdu klid (přes 70), udělá o 60 % víc.'
  },
  {
    id: 'vtipalek',
    cs: ['vtipálek', 'vtipná'],
    ic: 'mask',
    p: { druz: 20 },
    rec: ['Víš, proč paneláky nemají stín? Styděly se.', 'Chceš slyšet vtip o frontě? Musíš počkat.'],
    t: 'Kde je {on|ona}, tam mají všichni lepší náladu.',
    ne: ['cernovidec'],
    um: { rec: 8 }
  },
  {
    id: 'cernovidec',
    cs: ['černovidný', 'černovidná'],
    ic: 'dark',
    p: { druz: -12 },
    rec: ['Tohle nedopadne dobře.', 'Zima teprve přijde.'],
    t: 'Kazí náladu, ale nájezd {vycítil|vycítila} pokaždé.',
    ne: ['vtipalek']
  },
  {
    id: 'hudebnik',
    cs: ['muzikant', 'muzikantka'],
    ic: 'music',
    p: { druz: 14 },
    rec: ['Slyšíš to ticho? V d moll.', 'Kytaru jsem spálil{|a} v lednu. Lituju.'],
    t: 'Večer hraje a lidem je líp.',
    um: { rec: 12 }
  },
  {
    id: 'kuchar',
    cs: ['kuchař', 'kuchařka'],
    ic: 'pot',
    p: { dar: 8 },
    rec: ['Z ničeho polévku? To umím.', 'Cítíš? Někde pálí cibuli.'],
    t: 'Z jídla pro partu ušetří třetinu.',
    um: { var: 22 }
  },
  {
    id: 'silak',
    cs: ['silák', 'silná'],
    ic: 'krabice',
    p: { odv: 12 },
    rec: ['Unesu ledničku. I s jídlem.', 'Dej to sem, já to vezmu.'],
    t: 'Unese o dvacet kilo víc.',
    um: { tez: 16 }
  },
  {
    id: 'dlouhoprsty',
    cs: ['zlodějíček', 'zlodějka'],
    ic: 'hand',
    p: { cest: -30, odv: 6 },
    rec: ['Já se jen dívám.', 'Hezké hodinky. Byly.'],
    t: 'Občas {mu|jí} něco ze skladu přilne k ruce.',
    ne: ['poctivy'],
    um: { zam: 20, tic: 10 }
  },
  {
    id: 'strelec',
    cs: ['dobrá muška', 'dobrá muška'],
    ic: 'target',
    p: { odv: 14 },
    rec: ['Vidím ti na knoflíky. Odsud.', 'Dech, spoušť, ticho.'],
    t: 'S puškou mine jen zřídka.',
    um: { str: 24 }
  }
];
export const RYS: Record<string, Rys> = Object.fromEntries(RYSY.map(r => [r.id, r]));
/** Co člověk chce. n = co je v pn (věc, město, byt, počet…). */
export interface Prani {
  id: string;
  cs: string;
  ic: string;
  /** jak si řekne; {co} se doplní */ rec: string[];
  /** co se s tím dá dělat */ jak: string;
}
export const PRANI: Prani[] = [
  {
    id: 'vec',
    cs: 'Potřebuje věc',
    ic: 'gift',
    rec: ['Nemáš {co}?', 'Sháním {co}. Už týden.', 'Za {co} bych {dal|dala} poslední.'],
    jak: 'Dones, co chce.'
  },
  {
    id: 'domu',
    cs: 'Chce domů',
    ic: 'home',
    rec: ['Potřebuju do města {co}. Mám tam své.', '{co}. Tam se vrátím, i kdybych {měl|měla} pěšky.'],
    jak: 'Vezmi s sebou do toho města.'
  },
  {
    id: 'pomsta',
    cs: 'Chce pomstu',
    ic: 'vztek',
    rec: ['Ti s kudlami. Vzali mi bratra.', 'Zatoč s nimi. Dva stačí.'],
    jak: 'Poraz dva lupiče nebo marodéry, je jedno kde.'
  },
  { id: 'lek', cs: 'Někdo doma stůně', ic: 'nemoc', rec: ['{dite} hoří. Potřebuju {co}.', 'Bez {co} to do rána nevydrží.'], jak: 'Dones lék.' },
  {
    id: 'prace',
    cs: 'Hledá práci',
    ic: 'hammer',
    rec: ['Nechci almužnu. Chci práci.', 'Umím {co}. Nikdo to teď nepotřebuje.'],
    jak: 'Vezmi {ho|ji} k sobě, půjde hned.'
  },
  { id: 'vzkaz', cs: 'Má vzkaz', ic: 'dopis', rec: ['Dones to tam. Já se bojím.', 'Čeká na to celou zimu.'], jak: 'Doruč dopis do označeného bytu.' },
  {
    id: 'najit',
    cs: 'Někoho hledá',
    ic: 'search',
    rec: ['Šel tam pro dřevo. Nevrátil se.', 'Zjisti, co se mu stalo. Prosím.'],
    jak: 'Zajdi do označeného bytu. Je tam on, nebo co po něm zůstalo.'
  },
  {
    id: 'svetlo',
    cs: 'Chce vidět světla',
    ic: 'window',
    rec: ['Kdyby tu svítilo aspoň {co}…', 'Až napočítám {co} oken, uvěřím.'],
    jak: 'Rozsviť tolik oken.'
  },
  {
    id: 'spolecnost',
    cs: 'Je {sám|sama}',
    ic: 'cup',
    rec: ['Nemluvil{|a} jsem od podzimu.', 'Posaď se. Nalij, jestli máš.'],
    jak: 'Vypij s {ním|ní} vodku nebo čaj, nebo zahraj.'
  },
  { id: 'dluh', cs: 'Má dluh', ic: 'coin', rec: ['Dlužím {co} rublů. Do neděle.', 'Přijdou si pro to. Nebo pro mě.'], jak: 'Zaplať to za {něj|ni}.' },
  {
    id: 'hrob',
    cs: 'Chce pohřbít',
    ic: 'hrob',
    rec: ['Leží u garáží. Země je jak beton.', 'Aspoň kříž. Aspoň to.'],
    jak: 'Venku vykopej hrob: krumpáč, nebo lopatka.'
  },
  {
    id: 'klid',
    cs: 'Chce klidný dům',
    ic: 'quiet',
    rec: ['Všude rámus. Chci jen spát.', 'Kdyby byl aspoň jeden vchod v klidu…'],
    jak: 'Ovládni vchod a nech ho v klidu.'
  }
];
export const PRN: Record<string, Prani> = Object.fromEntries(PRANI.map(p => [p.id, p]));
/** Co by mohl chtít kdo podle věku. */
export const CO_CHCE: string[] = [
  'cigarety',
  'caj',
  'drevo',
  'chleb',
  'cukr',
  'mydlo',
  'zapalky',
  'baterie',
  'kniha',
  'vodka',
  'rukavice',
  'svicka',
  'sul',
  'med',
  'zarovka',
  'hrebiky',
  'nuz',
  'latka',
  'sachy',
  'elektronka',
  'usanka',
  'valenky',
  'film',
  'mapa',
  'filtr',
  'lyze',
  'dozimetr'
];
export const LEKY_CHCE = ['penicilin', 'prasky', 'jod', 'lekarnicka', 'med', 'uhlicko'];
export interface Taj {
  id: string;
  cs: string;
  ic: string;
  /** co řekne, když se svěří */ rec: string;
  /** co s tím může hráč udělat: [id, popisek, ikona] */ o: [string, string, string][];
}
export const TAJ: Taj[] = [
  {
    id: 'dezerter',
    cs: 'Utekl{|a} z armády',
    ic: 'armada',
    rec: 'Byl{|a} jsem na stanovišti. {Odešel|Odešla} jsem.',
    o: [
      ['udat', 'Udat vojákům', 'badge'],
      ['mlcet', 'Mlčet', 'quiet']
    ]
  },
  {
    id: 'sklad',
    cs: 'Má schované zásoby',
    ic: 'poklad',
    rec: 'Pod vanou. Nikomu to neříkej.',
    o: [
      ['pulka', 'Rozdělit se', 'gift'],
      ['mlcet', 'Nechat {mu|jí} to', 'quiet']
    ]
  },
  {
    id: 'gang',
    cs: 'Dluží gangu',
    ic: 'coin',
    rec: 'Půjčil{|a} jsem si od špatných lidí.',
    o: [
      ['zaplatit', 'Zaplatit 40 ₽', 'coin'],
      ['mlcet', 'Popřát štěstí', 'luck']
    ]
  },
  {
    id: 'nemoc',
    cs: 'Je {nemocný|nemocná}',
    ic: 'nemoc',
    rec: 'Kašlu krev. Nechtěl{|a} jsem nikoho děsit.',
    o: [
      ['lecit', 'Dát penicilin', 'plus'],
      ['mlcet', 'Držet odstup', 'quiet']
    ]
  },
  {
    id: 'kod',
    cs: 'Zná kód od trezoru',
    ic: 'safe',
    rec: 'Dělal{|a} jsem v bance. Ta čísla si pamatuju.',
    o: [['kod', 'Nechat si ho říct', 'lock']]
  },
  {
    id: 'spion',
    cs: 'Donáší',
    ic: 'spy',
    rec: 'Platí mi za to, že se dívám.',
    o: [
      ['obratit', 'Přetáhnout na svou stranu', 'talk'],
      ['vyhnat', 'Vyhnat', 'exit']
    ]
  },
  {
    id: 'mistr',
    cs: 'Umí víc, než přizná',
    ic: 'star',
    rec: 'Dřív jsem {vedl|vedla} dílnu o dvaceti lidech.',
    o: [['ucit', 'Nechat se učit', 'book']]
  },
  {
    id: 'zlodej',
    cs: 'Něco ukradl{|a}',
    ic: 'hand',
    rec: 'Ty hodinky nejsou moje.',
    o: [
      ['vratit', 'Vrátit je za {něj|ni}', 'check'],
      ['vzit', 'Vzít si je', 'hand']
    ]
  },
  {
    id: 'rodina',
    cs: 'Čeká na {něj|ni} dítě',
    ic: 'baby',
    rec: '{syn} je šest. Čeká v jiném městě.',
    o: [['slibit', 'Vzít {ho|ji} do: {co}', 'heart']]
  },
  {
    id: 'jmeno',
    cs: 'Žije pod cizím jménem',
    ic: 'badge',
    rec: 'To jméno měl{|a} mrtvá sousedka. Hodilo se.',
    o: [
      ['mlcet', 'Pokrčit rameny', 'quiet'],
      ['udat', 'Udat', 'badge']
    ]
  },
  {
    id: 'pruchod',
    cs: 'Zná skrytou cestu',
    ic: 'metro',
    rec: 'Pod městem se dá projít. Nakreslím ti to.',
    o: [['mapa', 'Nechat si ji nakreslit', 'map']]
  },
  {
    // totéž tajemství tam, kde pod zemí nic není nebo už tam hráč každý poklop zná
    id: 'skryse',
    cs: 'Ví, kam se co schovalo',
    ic: 'crate',
    rec: 'Když jsme odcházeli, schovali jsme to po bytech. Nakreslím ti to.',
    o: [['mapa', 'Nechat si to nakreslit', 'map']]
  },
  {
    id: 'vina',
    cs: 'Má něco na svědomí',
    ic: 'heart2',
    rec: 'Zavřel{|a} jsem dveře krytu. Zvenku klepali.',
    o: [
      ['odpustit', 'Říct, že už je to jedno', 'heart'],
      ['mlcet', 'Mlčet', 'quiet']
    ]
  }
];
export const TJ: Record<string, Taj> = Object.fromEntries(TAJ.map(t => [t.id, t]));
/** Čím kdo býval; podle toho umí jednu věc líp. */
export const PRACE: [string, string, Dov, string][] = [
  ['zámečník', 'zámečnice', 'zam', 'key'],
  ['soustružník', 'soustružnice', 'mec', 'gears'],
  ['řidič', 'řidička', 'riz', 'truck'],
  ['zdravotník', 'zdravotní sestra', 'lec', 'plus'],
  ['učitel chemie', 'učitelka chemie', 'che', 'acid'],
  ['prodavač', 'prodavačka', 'obc', 'scales'],
  ['kuchař z jídelny', 'kuchařka z jídelny', 'var', 'pot'],
  ['lovec', 'lovkyně', 'str', 'gun'],
  ['boxer', 'gymnastka', 'tez', 'fist'],
  ['konferenciér', 'hlasatelka', 'rec', 'talk'],
  ['noční hlídač', 'noční hlídačka', 'tic', 'moon'],
  ['mistr směny', 'mistrová směny', 'vel', 'people'],
  ['horník', 'jeřábnice', 'mec', 'uhli'],
  ['strojvedoucí', 'průvodčí', 'riz', 'train'],
  ['elektrikář', 'laborantka', 'mec', 'bolt']
];
/** Komu ještě není jedenadvacet, ten se teprve učí. Pořadí jako v PRACE. */
export const MLADI: [string, string][] = [
  ['zámečnický učeň', 'zámečnická učnice'],
  ['učeň u soustruhu', 'učnice u soustruhu'],
  ['závozník', 'závoznice'],
  ['student medicíny', 'studentka zdravotní školy'],
  ['student chemie', 'studentka chemie'],
  ['učeň z obchodu', 'učnice z obchodu'],
  ['kuchařský učeň', 'kuchařská učnice'],
  ['syn lovce', 'dcera lovce'],
  ['boxer z oddílu', 'gymnastka z oddílu'],
  ['recitátor', 'recitátorka'],
  ['noční hlídač', 'noční hlídačka'],
  ['oddílový vedoucí', 'oddílová vedoucí'],
  ['hornický učeň', 'vazačka břemen'],
  ['topič na lokomotivě', 'průvodčí'],
  ['elektrikářský učeň', 'studentka fyziky']
];
/** Pozdrav podle toho, co si o hráči pamatuje. */
export const PAMET: Record<string, string[]> = {
  dal: ['Tys mi dal{o} najíst. Pamatuju.', 'Po tom jídle od tebe jsem spal{|a} celou noc.'],
  dar: ['Co jsi mi dal{o}, mám pořád u sebe.', 'Nikdo mi dlouho nic nedal. Až ty.'],
  splnil: ['Pro tebe mám dveře vždycky.', 'Kdybys něco potřeboval{o}, řekni.'],
  odvez: ['Vždyť tys mě vezl{o}! Už vím, kterým oknem na tebe mávat.', 'Doma. Ještě se mi o té cestě zdá.'],
  okradl: ['Ty! Ruce od kapes.', 'Počítám si věci, když jdeš kolem.'],
  hrozil: ['Zase ty. Nic už nemám.', 'Tentokrát mám kudlu taky.'],
  obchod: ['Zase kšeft?', 'Minule jsme se dohodli dobře.'],
  lhal: ['Tvoje slovo znám.', 'Tobě už neskočím.'],
  zradil: ['Jak se můžeš podívat do zrcadla?'],
  zahral: ['Příště vyhraju já.', 'Kostky mám s sebou!'],
  caj: ['Dneska už cukr mám.', 'Konvice je na plotně. Jen říct.'],
  hudba: ['Tu tvoji písničku si broukám celý den.', 'Máš to s sebou? Zahraj.'],
  sachy: ['Celou noc jsem táhl{|a} tím koněm znova.', 'Odvetu. Dneska mám bílé já.'],
  pil: ['Hlava mě bolela dva dny!', 'Ještě kapku?'],
  dopis: ['Ten dopis čtu každý večer.', 'Náš pošťák! Pojď dál.'],
  zil: ['Mohl{o} jsi mě dorazit. A nic.', 'To jsi ty. Ještě mě bolí žebra.'],
  videl: ['Viděl{|a} jsem, jak se hrabeš v cizím.', 'Oči mám dobré. Ruce máš rychlé.'],
  videldat: ['Viděl{|a} jsem, jak se dělíš. To se nevidí.', 'Ty jsi [ten, co|ta, co] rozdává jídlo.'],
  ubranil: ['Tu rvačku jsem viděl{|a} z okna. Díky za nás.', 'Od té rvačky je v ulici klid.'],
  rozsvitil: ['To světlo je tvoje práce? Brečel{|a} jsem.', 'Zase vidím na knížku. Díky tobě.'],
  pan: ['Už nikomu neplatím. To máme od tebe.', 'Prý je pryč. A prý kvůli tobě.'],
  zabil: ['Vím, co se stalo v té ulici. A vím, kdo to byl.', 'Měl{|a} jsem někoho. Teď mám tebe před očima.'],
  slysel: ['Povídá se, že nejsi zl{ý}.', 'O tobě tu mluví celý barák.'],
  slyselz: ['O tobě jsem slyšel{|a}. Nic pěkného.', 'Prý ti nemám otvírat.']
};
export const ODP: Record<string, string[]> = {
  dik: ['To ti nezapomenu.', 'Zachránil{o} jsi mě.', 'Děkuju. Vážně.', 'Bůh ti to oplať. Nebo někdo.'],
  najedl: ['Dneska budu spát s plným břichem.', 'Jídlo. Opravdové jídlo.', 'To ani nebudu jíst všechno naráz.'],
  ne: ['Ne.', 'To nepůjde.', 'Zkus to jinde.', 'Dneska ne.'],
  urazil: ['Almužnu nechci.', 'Vypadám, že žebrám?'],
  utekl: ['Dej to sem!', 'Díky. A sbohem!'],
  strach: ['Dobře, dobře! Ber!', 'Jen klid. Nechám ti to.', 'Vem si to a běž.'],
  smich: ['Ty? Na mě? Ha!', 'S tímhle strašíš vrány?'],
  utok: ['Tak to sis nabil{o}!', 'Špatná odpověď.', 'Tak pojď!'],
  pomoc: ['Chlapi! Sem!', 'Pomoc! Zloděj!'],
  nabor: ['Mám jít s tebou? Tak jo.', 'Už mě nebaví být {sám|sama}.', 'Věci mám sbalené od léta.'],
  stehovani: ['Kde se svítí, tam se žije.', 'Mám jeden kufr. Vejde se?', 'A topí se tam? Tak už jdu.', 'Které patro?'],
  draho: ['Za kolik? Řekni číslo.', 'Zadarmo pracoval{|a} můj táta.'],
  tajne: ['Nikomu to neříkej.', 'Tohle ví jen sníh.'],
  nic: ['Nic nevím.', 'Kdybych něco věděl{|a}, mlčím.', 'Ptej se jinde.'],
  vyhra: ['Do háje. Ber.', 'Ty máš ale štěstí.'],
  prohra: ['Haha! Sem s tím.', 'Štěstí chodí k chudým.'],
  remiza: ['Nikdo. Ještě?', 'Kostky spí.'],
  dost: ['Děkuju. Další už si nech.', 'Dík. Ale zítra jez taky ty.'],
  dal: ['Tak co dál?', 'Ještě něco?', 'No?', 'Poslouchám.'],
  napil: ['Na ty, co tu nejsou.', 'Hřeje to až v botách.', 'Aby bylo zítra.'],
  hra: ['Šach. Mat. Zítra odvetu?', 'Hraješ jako můj bratr. Špatně.']
};
/** Co řekne ten, komu hráč právě přinesl dopis. */
export const PO_DOPISE: string[] = [
  'Čekal{|a} jsem na to celou zimu.',
  'To písmo znám. Díky ti.',
  'Myslel{|a} jsem, že už nikdo nepíše.',
  'Přečtu si to, až budu {sám|sama}.',
  'Pošta funguje. Kdo by to byl řekl.'
];

/** Jídlo, které lidé rádi dostanou. */
export const JIDLO_DARY: string[] = [
  'chleb',
  'tusonka',
  'suchary',
  'brambory',
  'pohanka',
  'repa',
  'okurky',
  'sproty',
  'salo',
  'ryba',
  'maso',
  'cokolada',
  'kompot',
  'med',
  'houby',
  'esus'
];
/** Co se dá komu darovat mimo jídlo. */
export const CO_DAR: string[] = [
  'cigarety',
  'vodka',
  'caj',
  'kava',
  'vino',
  'odznak',
  'matrjoska',
  'kniha',
  'kazeta',
  'mydlo',
  'vonavka',
  'rukavice',
  'usanka',
  'sala',
  'mic',
  'medaile',
  'misa',
  'hra',
  'sputnik',
  'deska',
  'hodinky',
  'dziny',
  'ikona',
  'samovar',
  'dolary'
];

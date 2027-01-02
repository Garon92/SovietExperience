// POZOR, PROZRAZUJE: co je pod velkými městy. Deset druhů podzemí, každé jinak stavěné, jinak osvětlené a jinak nebezpečné.
import { CITIES } from './cities';
import { hash } from '../core/rng';

export type DruhP = 'stoky' | 'kryt' | 'kata' | 'klaster' | 'sul' | 'karez' | 'led' | 'kolektor' | 'sklepeni' | 'lazne';
/** Místnosti: p_x chodba, p_x2 komora, p_x3 srdce. Společné: šachta s žebříkem, strojovna, čerpadla, zatopená komora, zem mezi zdmi. */
export type RTP = `p_${DruhP}` | `p_${DruhP}2` | `p_${DruhP}3` | 'p_sachta' | 'p_stroj' | 'p_cerp' | 'p_voda' | 'p_zem';
export interface Obchvat {
  /** čím se to dělá */ vec: 'p_ventil' | 'p_pumpa' | 'p_stavidlo';
  cs: string;
  /** čtvrtý pád do nápovědy: najdi … */ co: string;
  /** co to stojí, na tlačítku */ tx: string;
  /** co se při tom dělá */ dela: string;
  min: number;
  nrg?: number;
  /** koho to přiláká: nikoho, jen ty opodál, nebo všechny k zatopené komoře */ hluk: '' | 'tady' | 'voda';
}
export interface DruhPodz {
  cs: string;
  ic: string;
  /** jedna věta, když hráč sestoupí poprvé */ tx: string;
  /** jména: chodba, komora, srdce */ jm: [string, string, string];
  /** tvar: okruh chodeb, hřeben, had, mříž chodeb, růst z místností */ tvar: 'okruh' | 'hreben' | 'had' | 'mriz' | 'rust';
  /** šířka chodby */ sir: 2 | 3;
  /** vytesané ve skále (jinak zděné) */ skala?: [string, string, string, string];
  /** nálada po tmě a rozsvícená: obloha, zem, síla, opar */ tma: [number, number, number, number];
  sv: [number, number, number, number];
  /** barva lamp */ lampa: number;
  /** kdo tu bývá: FOES, kolik nejmíň a nejvíc */ kdo: [string, number, number][];
  /** kolik chodí těch, co nevidí, ale slyší */ slepi: [number, number];
  /** °C: v lázních se člověk zahřeje, v ledu mrzne */ teplo: number;
  /** co je slyšet */ zv: 'kapky' | 'para' | 'pruvan' | 'led' | 'ticho';
  /** co dá, když je celé hráčovo */ dar: { cs: string; ic: string; tx: string; den?: [string, number] };
  /** druhá cesta, jak se zbavit vody: stojí v bočních komorách, obejde se bez čerpadla i bez proudu a má svoji cenu */ obch?: Obchvat;
  /** co se najde v srdci */ srdce: { cs: string; tx: string; xp: number; vec: [string, number][] };
}
export const DRUHY_P: Record<DruhP, DruhPodz> = {
  stoky: {
    cs: 'Staré stoky',
    ic: 'podzemi',
    tx: 'Cihlové klenby a černá voda. Někdo tudy chodí.',
    jm: ['Stoka', 'Zděná komora', 'Podzemní přístav'],
    tvar: 'okruh',
    sir: 3,
    tma: [0x3f5a52, 0x12110d, 0.62, 0.3],
    sv: [0xd8b47c, 0x3a3020, 1.25, 0.16],
    lampa: 0xffb060,
    kdo: [
      ['krysa', 3, 5],
      ['lupic', 1, 2]
    ],
    slepi: [2, 3],
    teplo: 6,
    zv: 'kapky',
    dar: { cs: 'Hlívy', ic: 'cook', tx: 'V teplých komorách rostou hlívy. Denně jich pár přijde domů', den: ['houby', 4] },
    obch: {
      vec: 'p_stavidlo',
      cs: 'Stavidlo',
      co: 'stavidlo',
      tx: '5 min, ale voda zahučí zatopenou komorou',
      dela: 'Zvedám stavidlo',
      min: 5,
      hluk: 'voda'
    },
    srdce: {
      cs: 'Podzemní přístav',
      tx: 'Loďky u mola, na každé lampa a jméno. Někdo tu převážel lidi, když nahoře hořelo.',
      xp: 420,
      vec: [['petrolejka', 1]]
    }
  },
  kryt: {
    cs: 'Městský kryt',
    ic: 'zamek',
    tx: 'Kryt pro pět tisíc lidí. Seznamy jsou vyplněné, postele prázdné.',
    jm: ['Chodba krytu', 'Ubytovna krytu', 'Velitelský sál'],
    tvar: 'okruh',
    sir: 2,
    tma: [0x3c5648, 0x0e100e, 0.6, 0.24],
    sv: [0xcfe6c4, 0x2f3a30, 1.35, 0.1],
    lampa: 0xd8f0c8,
    kdo: [
      ['vojak', 1, 2],
      ['krysa', 2, 3]
    ],
    slepi: [1, 2],
    teplo: 11,
    zv: 'ticho',
    dar: { cs: 'Úkryt', ic: 'shield', tx: 'Zásoby se tu při nájezdu schovají: odnesou jen polovinu' },
    obch: { vec: 'p_pumpa', cs: 'Ruční pumpa', co: 'ruční pumpu', tx: '60 min a hodně sil, potichu', dela: 'Pumpuju', min: 60, nrg: 14, hluk: '' },
    srdce: { cs: 'Velitelský sál', tx: 'Mapa města svítí jediným světlem: výlezem nad tebou.', xp: 460, vec: [['vesta', 1]] }
  },
  kata: {
    cs: 'Katakomby',
    ic: 'kamen',
    tx: 'Tisíce kilometrů chodeb v měkkém vápenci. Bez značek se tu bloudí.',
    jm: ['Lom', 'Vylámaná síň', 'Partyzánská tiskárna'],
    tvar: 'mriz',
    sir: 2,
    skala: ['#a8936a', '#98835c', '#b7a279', '#8a7651'],
    tma: [0x6a5c42, 0x151008, 0.55, 0.26],
    sv: [0xffd49a, 0x4a3a22, 1.3, 0.12],
    lampa: 0xffc070,
    kdo: [
      ['paserak', 1, 2],
      ['krysa', 2, 3]
    ],
    slepi: [2, 3],
    teplo: 13,
    zv: 'pruvan',
    dar: { cs: 'Pašerácká cesta', ic: 'trade', tx: 'Zboží odsud chodí mimo celnici: v tomhle městě prodáš o 8 % líp' },
    srdce: { cs: 'Partyzánská tiskárna', tx: 'Lis je namazaný. Poslední leták zůstal vysazený.', xp: 430, vec: [['papir', 12]] }
  },
  klaster: {
    cs: 'Klášterní jeskyně',
    ic: 'svicka',
    tx: 'Úzké chodby a cely ve zdi. V některých ještě hoří svíčka.',
    jm: ['Úzká chodba', 'Cela', 'Jeskynní chrám'],
    tvar: 'rust',
    sir: 2,
    skala: ['#6d5a45', '#5e4d3b', '#7b674f', '#514233'],
    tma: [0x5a4a3a, 0x120d08, 0.58, 0.22],
    sv: [0xffc684, 0x4a3220, 1.2, 0.14],
    lampa: 0xffa94e,
    kdo: [
      ['krysa', 2, 3],
      ['lupic', 1, 2]
    ],
    slepi: [1, 2],
    teplo: 9,
    zv: 'ticho',
    dar: { cs: 'Klid', ic: 'svicka', tx: 'V tomhle městě se spánkem uzdravíš o polovinu rychleji' },
    srdce: { cs: 'Jeskynní chrám', tx: 'Stovky svíček. Někdo je sem chodil zapalovat celou dobu.', xp: 440, vec: [['ikona', 1]] }
  },
  sul: {
    cs: 'Solný důl',
    ic: 'krystal',
    tx: 'Bílé síně, kde je slyšet vlastní krev. Sůl uchová všechno.',
    jm: ['Solná chodba', 'Solná síň', 'Solný sál'],
    tvar: 'rust',
    sir: 3,
    skala: ['#c9bdb4', '#b7a8a2', '#d8cfc6', '#a89691'],
    tma: [0x7a7480, 0x1c1820, 0.52, 0.2],
    sv: [0xffd9c0, 0x5a4a4a, 1.3, 0.1],
    lampa: 0xffc896,
    kdo: [
      ['havir', 1, 2],
      ['lupic', 1, 2]
    ],
    slepi: [2, 3],
    teplo: 14,
    zv: 'pruvan',
    dar: { cs: 'Sůl', ic: 'krystal', tx: 'Solné krumpáče zase klepou. Sůl chodí denně domů', den: ['sul', 6] },
    srdce: { cs: 'Solný sál', tx: 'Lustr vytesaný ze soli. Havíři ho dělali po šichtě, čtyřicet let.', xp: 460, vec: [['krumpac', 1]] }
  },
  karez: {
    cs: 'Kárízy',
    ic: 'water',
    tx: 'Tisíc let staré vodní štoly pod pouští. Voda v nich nikdy nepřestala téct.',
    jm: ['Káríz', 'Hliněná komora', 'Zahrada v šachtě'],
    tvar: 'had',
    sir: 2,
    skala: ['#9a7448', '#8a663e', '#a98254', '#7a5834'],
    tma: [0x6a5844, 0x1a1008, 0.62, 0.2],
    sv: [0xffd29a, 0x5a3c20, 1.35, 0.1],
    lampa: 0xffb45c,
    kdo: [
      ['basmac', 1, 2],
      ['pes', 1, 2]
    ],
    slepi: [1, 2],
    teplo: 18,
    zv: 'kapky',
    dar: { cs: 'Živá voda', ic: 'water', tx: 'Čistá voda teče každý den až domů', den: ['voda', 8] },
    srdce: {
      cs: 'Zahrada v šachtě',
      tx: 'Dole pod šachtou roste granátovník. Slunce k němu přijde na hodinu denně.',
      xp: 420,
      vec: [['sazenice', 1]]
    }
  },
  led: {
    cs: 'Štoly ve věčném ledu',
    ic: 'iglu',
    tx: 'Zmrzlá zem drží bez výdřevy. Dech tu zamrzá ve vzduchu a zůstane viset.',
    jm: ['Ledová štola', 'Mrazírna', 'Ledová síň'],
    tvar: 'hreben',
    sir: 3,
    skala: ['#5f8299', '#4f7189', '#7ba0b5', '#42607a'],
    tma: [0x4f7a96, 0x0c1620, 0.7, 0.24],
    sv: [0xbfe4ff, 0x2c4a60, 1.4, 0.12],
    lampa: 0xbfe6ff,
    kdo: [
      ['omrzlik', 1, 3],
      ['lovec', 1, 1]
    ],
    slepi: [1, 2],
    teplo: -16,
    zv: 'led',
    dar: { cs: 'Mrazírna', ic: 'meat', tx: 'Lovci sem svážejí maso. Denně ho kus pošlou domů', den: ['maso', 3] },
    srdce: { cs: 'Ledová síň', tx: 'Mamut. Stojí tu třicet tisíc let a vypadá, že se jen zadíval.', xp: 500, vec: [['kozesina', 3]] }
  },
  kolektor: {
    cs: 'Teplovodní kolektor',
    ic: 'teplo',
    tx: 'Trubky, pára a šero. Nejteplejší místo ve městě.',
    jm: ['Kolektor', 'Ventilová komora', 'Skleník na trubkách'],
    tvar: 'hreben',
    sir: 3,
    tma: [0x6a4a34, 0x140c08, 0.6, 0.34],
    sv: [0xffb884, 0x4a2c1c, 1.3, 0.2],
    lampa: 0xff9a52,
    kdo: [
      ['lupic', 1, 2],
      ['pes', 1, 3]
    ],
    slepi: [1, 2],
    teplo: 27,
    zv: 'para',
    dar: { cs: 'Teplo z trubek', ic: 'teplo', tx: 'Sousedé v tomhle městě spálí o třetinu míň topiva. Tvoje kamna topí dál po svém' },
    obch: {
      vec: 'p_ventil',
      cs: 'Obtok',
      co: 'žlutý uzávěr',
      tx: '10 min, syčet to bude jen kolem tebe',
      dela: 'Točím kolem',
      min: 10,
      hluk: 'tady'
    },
    srdce: { cs: 'Skleník na trubkách', tx: 'Rajčata, citroník a lehátko. Někdo si tu udělal jih.', xp: 430, vec: [['kompot', 6]] }
  },
  sklepeni: {
    cs: 'Středověké sklepy',
    ic: 'zamek2',
    tx: 'Gotické klenby pod náměstím. Města nahoře se střídala, sklepy zůstaly.',
    jm: ['Průchod', 'Klenutý sklep', 'Hodovní síň'],
    tvar: 'rust',
    sir: 2,
    tma: [0x56504a, 0x12100d, 0.6, 0.22],
    sv: [0xffc88a, 0x46341f, 1.25, 0.12],
    lampa: 0xffb258,
    kdo: [
      ['lupic', 1, 3],
      ['krysa', 2, 4]
    ],
    slepi: [1, 2],
    teplo: 10,
    zv: 'kapky',
    dar: { cs: 'Vinný sklep', ic: 'flask', tx: 'V sudech pořád zraje víno. Láhev denně chodí domů', den: ['vino', 1] },
    srdce: { cs: 'Hodovní síň', tx: 'Prostřeno pro dvanáct. Židle v čele je odsunutá.', xp: 440, vec: [['zlato', 2]] }
  },
  lazne: {
    cs: 'Sirné lázně',
    ic: 'bubliny',
    tx: 'Kopule, mozaiky a horká voda přímo ze země.',
    jm: ['Chodba lázní', 'Lázeňská komora', 'Velká kopule'],
    tvar: 'rust',
    sir: 2,
    tma: [0x4a6a68, 0x141210, 0.62, 0.36],
    sv: [0xffdcae, 0x3c4a44, 1.35, 0.24],
    lampa: 0xffc87a,
    kdo: [
      ['horal', 1, 2],
      ['lupic', 1, 2]
    ],
    slepi: [1, 2],
    teplo: 31,
    zv: 'para',
    dar: { cs: 'Lázeň', ic: 'teplo', tx: 'Jednou denně tě tu vykoupou: zdraví, teplo i nálada' },
    srdce: { cs: 'Velká kopule', tx: 'Voda svítí tyrkysem a dýchá. Na zdi je vyrytý šach, rozehraná partie.', xp: 450, vec: [['mydlo', 6]] }
  }
};
/** Města, kde je pod zemí něco, co jinde není. Ostatní velká se řídí krajem. */
const KDE: Partial<Record<DruhP, string>> = {
  stoky: 'leningrad gorkij jaroslavl charkov rostov-na-donu saratov minsk astrachan ivanovo vladivostok ufa',
  kryt: 'sverdlovsk celjabinsk kujbysev omsk nabereznyje-celny toljatti dnepropetrovsk izevsk magnitogorsk niznij-tagil sevastopol tula murmansk volgograd zaporozi gomel',
  kata: 'odesa kerc tiraspol nikolajev simferopol mariupol',
  klaster: 'kyjev vladimir voronez rjazan kursk kazan kalinin smolensk penza cernigov',
  sul: 'berezniki doneck lugansk orenburg perm krivoj-rog',
  karez: 'taskent samarkand buchara aschabad dusanbe frunze baku cimkent',
  led: 'norilsk jakutsk vorkuta magadan archangelsk krasnojarsk',
  kolektor: 'surgut tumen novosibirsk novokuzneck kemerovo barnaul tomsk irkutsk chabarovsk karaganda alma-ata kirov brjansk lipeck',
  sklepeni: 'riga tallinn vilnius lvov kaliningrad kisinev kaunas uljanovsk ceboksary',
  lazne: 'tbilisi jerevan groznyj krasnodar'
};
const PODLE: Record<string, DruhP[]> = {
  stred: ['klaster', 'stoky', 'kryt'],
  sever: ['stoky', 'kryt'],
  povolzi: ['stoky', 'kryt', 'sklepeni'],
  ural: ['kryt', 'sul'],
  zsibir: ['kolektor', 'kryt'],
  vsibir: ['kolektor', 'led'],
  dalny: ['kolektor', 'kryt'],
  jih: ['sul', 'stoky', 'lazne'],
  ukraj: ['kata', 'stoky', 'kryt'],
  pobalti: ['sklepeni', 'stoky'],
  kavkaz: ['lazne', 'sklepeni'],
  kazach: ['kolektor', 'karez'],
  asie: ['karez'],
  jakut: ['led']
};
const URCENE: Record<string, DruhP> = Object.fromEntries(Object.entries(KDE).flatMap(([d, L]) => L!.split(' ').map(id => [id, d as DruhP] as const)));
const VELKA = new Set(CITIES.filter(c => (c.n >= 27 && c.id !== 'moskva') || URCENE[c.id]).map(c => c.id));
/** Co je pod městem, nebo nic. Moskva má metro, malá města jen sklepy. */
export function podzemiM(id: string): DruhP | undefined {
  if (!VELKA.has(id)) return;
  const m = CITIES.find(c => c.id === id)!,
    L = PODLE[(m as { kraj?: string }).kraj || 'stred'] || PODLE.stred;
  return URCENE[id] || L[hash(id + 'podzemí') % L.length];
}
export const mestaP = () => [...VELKA];
export const druhMistnosti = (t: string): DruhP | undefined => {
  const k = /^p_([a-z]+)[23]?$/.exec(t)?.[1];
  return k && k in DRUHY_P ? (k as DruhP) : undefined;
};
export const RTP_CS = {
  ...Object.fromEntries(
    Object.entries(DRUHY_P).flatMap(([k, d]) => [
      ['p_' + k, d.jm[0]],
      ['p_' + k + '2', d.jm[1]],
      ['p_' + k + '3', d.jm[2]]
    ])
  ),
  p_sachta: 'Šachta',
  p_stroj: 'Strojovna',
  p_cerp: 'Čerpadla',
  p_voda: 'Zatopená komora',
  p_zem: 'Zem'
} as Record<RTP, string>;

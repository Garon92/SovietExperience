// POZOR, PROZRAZUJE: kdo bývá v domech, které postavili hráčovi lidé, kdy tam je a co říká.
import type { BK } from '../world/panelak';
import type { RT } from '../world/plan';
import type { Anim, Look } from '../render/actors';
/** Co v takovém domě jde jednou za den udělat. */
export type Sluzba = 'film' | 'hodina' | 'lekar' | 'kotel';
export interface Role {
  id: string;
  /** od kdy do kdy tu je; přes půlnoc smí */ h: [number, number];
  /** místnosti, nejradši ta první */ kde: RT[];
  /** u které věci stojí a na kterou její stranu si stoupne */ u?: string[];
  bok?: [number, number];
  /** kouká na tu věc, jinak od ní */ na?: 1;
  /** patří za pult, když se za něj dá vejít */ za?: 1;
  /** na čem sedí */ sedi?: string[];
  a?: Anim;
  /** kolik jich je v malém domově a kolik ve velkém */ n: [number, number];
  /** pracuje tu: je tu, i když doma ještě skoro nikdo nebydlí */ prac?: 1;
  dite?: 1;
  /** co má na sobě a v ruce; zbytek podle kraje a domova */ look?: Partial<Look>;
  zena?: boolean;
  sl?: Sluzba;
  /** Kdo to je, do bubliny. */ cs?: string;
  rec: string[];
}
const BEZ: Partial<Look> = { nese: undefined, pack: false, face: 'oblicej', rukavice: false },
  BILY: Partial<Look> = { ...BEZ, body: 'plast', legs: 'boty', col: { body: '#d9d8cc', head: '#e2e0d4' } };
const LEKARKA: Role = {
  id: 'lekar',
  h: [8, 18],
  kde: ['ordinace', 'luzka', 'cekarna'],
  u: ['psaci_stul', 'luzko', 'lekar', 'skrin_leky'],
  n: [1, 2],
  prac: 1,
  sl: 'lekar',
  cs: 'Lékařka',
  zena: true,
  look: { ...BILY, head: 'satek', face: 'bryle' },
  rec: ['Další. A vyzout.', 'Dýchejte. Nedýchejte. No vidíte.', 'Včera nikdo neumřel. Zapsala jsem si to.', 'Kdo sem dojde po svých, ten to přežije.']
};
const SESTRA: Role = {
  id: 'sestra',
  h: [18, 8],
  kde: ['cekarna', 'chodba', 'ordinace'],
  sedi: ['zidle', 'lavice_cekarna'],
  n: [1, 1],
  prac: 1,
  cs: 'Noční sestra',
  zena: true,
  look: { ...BILY, head: 'satek' },
  rec: ['Lékařka přijde v osm. Zatím ti můžu dát čaj.', 'V noci je tu slyšet, jak dům dýchá.', 'Spát se dá i vsedě. Ve službě se to naučíš.']
};
const PACIENTI: Role = {
  id: 'pacient',
  h: [8, 17],
  kde: ['cekarna', 'chodba'],
  sedi: ['lavice_cekarna', 'zidle', 'kreslo'],
  n: [1, 5],
  look: BEZ,
  rec: [
    'Já jsem tu první. Od rána.',
    'Koleno. Hlásí sníh líp než rádio.',
    'Zub. Raději bych vlka.',
    'Mně nic není. Jen je tu teplo.',
    'Tři roky jsem neseděl{|a} v čekárně. Krása.'
  ]
};
export const PROVOZ: Partial<Record<BK, Role[]>> = {
  kino: [
    {
      id: 'promitac',
      h: [15, 23],
      kde: ['sal', 'promitac'],
      u: ['promitacka'],
      bok: [0.2, -1],
      na: 1,
      n: [1, 1],
      prac: 1,
      sl: 'film',
      cs: 'Promítač',
      look: { ...BEZ, body: 'svetr', head: 'brigadyrka', face: 'bryle' },
      rec: [
        'Začínáme v šest. Druhý kotouč je trochu ohořelý.',
        'Zvuk nejde. Tak si k tomu někdo vždycky zahraje.',
        'Tuhle kopii jsme lepili tři noci.',
        'Kdo pláče, ten sedí vzadu. Neotáčej se.'
      ]
    },
    {
      id: 'pokladni',
      h: [15, 22],
      kde: ['foyer'],
      u: ['kasa', 'recepce'],
      bok: [0, 1],
      za: 1,
      n: [1, 1],
      prac: 1,
      cs: 'Pokladní',
      zena: true,
      look: { ...BEZ, body: 'svetr', head: 'satek' },
      rec: ['Ty platit nebudeš. Ty jsi to postavil{o}.', 'Lístky trhám. Aby to bylo jako dřív.', 'Zítra dáváme něco veselého. Prý.']
    },
    {
      id: 'divak',
      h: [18, 22.5],
      kde: ['sal'],
      sedi: ['sedadla'],
      n: [3, 18],
      look: BEZ,
      rec: [
        'Psst.',
        'Tohle nádraží znám. Stál{|a} jsem tam.',
        'Sundej si čepici, nevidím.',
        'Pamatuju, jak to dávali poprvé.',
        'Je teprve začátek. Sedni si.',
        'Tu ulici už nikdo nepostaví. Ale podívej, jak svítí.'
      ]
    },
    {
      id: 'deti',
      h: [18, 21],
      kde: ['sal'],
      sedi: ['sedadla'],
      n: [0, 4],
      dite: 1,
      look: BEZ,
      rec: ['To je opravdový vlak?', 'Proč jsou tam všichni tak čistí?', 'Já to vidím poprvé!']
    },
    {
      id: 'uklid',
      h: [9, 15],
      kde: ['foyer', 'sal'],
      a: 'mete',
      n: [1, 1],
      prac: 1,
      zena: true,
      cs: 'Uklízečka',
      look: { ...BEZ, body: 'zupan', head: 'satek' },
      rec: ['Přijď večer. Teď se zametá.', 'Pod sedadly se najde ledacos. Včera zub.', 'Od šesti hrajem. Do té doby je tu klid.']
    }
  ],
  gastronom: [
    {
      id: 'prodavac',
      h: [6.5, 19],
      kde: ['obchod'],
      u: ['kasa', 'pult_obchod'],
      bok: [0, 1],
      za: 1,
      n: [1, 1],
      prac: 1,
      cs: 'Prodavačka',
      zena: true,
      look: { ...BILY, head: 'satek' },
      rec: [
        'Neohmatávat. Kupovat.',
        'Chleba došel. Zase bude zítra. A to je na tom to krásné.',
        'Dva do jedné ruky. Zvyk.',
        'Váha je poctivá. Já taky, většinou.'
      ]
    },
    {
      id: 'zakaznik',
      h: [7, 18.5],
      kde: ['obchod'],
      u: ['regal', 'mrazak', 'pult_obchod'],
      na: 1,
      n: [1, 5],
      look: { ...BEZ, nese: 'taska' },
      rec: [
        'Kde je konec fronty?',
        'Koukám. Koukat se smí.',
        'Lístky už neplatí. Mám jich doma krabici.',
        'Voní to tu chlebem. Kdy ti naposledy něco vonělo?'
      ]
    }
  ],
  trznice: [
    {
      id: 'stankar',
      h: [6, 18],
      kde: ['trznice'],
      u: ['pult_obchod'],
      bok: [0.4, 1],
      za: 1,
      n: [2, 6],
      prac: 1,
      cs: 'Stánkař',
      look: BEZ,
      rec: [
        'Brambory! Okurky! Hřebíky!',
        'Střecha! Víš, co to je, prodávat pod střechou?',
        'Ochutnej. Nezeptám se, jestli koupíš.',
        'Včera mrzlo a mně nezmrzla ani mrkev.'
      ]
    },
    {
      id: 'zakaznik',
      h: [7, 17.5],
      kde: ['trznice'],
      u: ['pult_obchod', 'vaha', 'regal'],
      na: 1,
      n: [2, 9],
      look: { ...BEZ, nese: 'taska' },
      rec: [
        'Smlouvám půl hodiny. Kvůli kopejce a radosti.',
        'Tamhle to má levnější.',
        'Vezmu tři. Ne, dva. Ne, tři.',
        'Mám boty na výměnu. Skoro stejné.'
      ]
    }
  ],
  skola: [
    {
      id: 'ucitel',
      h: [8, 14],
      kde: ['trida'],
      u: ['tabule'],
      bok: [1.1, 1],
      n: [1, 2],
      prac: 1,
      sl: 'hodina',
      cs: 'Učitelka',
      zena: true,
      look: { ...BEZ, body: 'svetr', head: 'nic', face: 'bryle' },
      rec: [
        'Dnes píšeme slovo „zítra“.',
        'Ptají se, co byla jízdenka. Tak kreslíme vlak.',
        'Kdo ruší, nese dříví.',
        'Zeměpis jsem musela škrtnout. Učíme se, co vidíme z okna.'
      ]
    },
    {
      id: 'zak',
      h: [8, 14],
      kde: ['trida', 'druzina'],
      sedi: ['lavice_skolni', 'zidle'],
      n: [2, 14],
      dite: 1,
      look: BEZ,
      rec: [
        'Ty jsi byl{o} venku? Až za mostem?',
        'Umím napsat svoje jméno. Koukej.',
        'Paní učitelka říká, že moře je slané. To si vymyslela, ne?',
        'Já budu strojvedoucí.',
        'Máš pušku? Ukaž! …Tak nic.'
      ]
    },
    {
      id: 'skolnik',
      h: [14, 18],
      kde: ['chodba', 'trida'],
      a: 'mete',
      n: [1, 1],
      prac: 1,
      cs: 'Školník',
      zena: false,
      look: { ...BEZ, body: 'monterky', head: 'cepice' },
      rec: ['Přezůvky. I ty.', 'Křída je vzácnější než patrony. Zametám ji zvlášť.', 'Učí se od osmi. Teď je po zvonění.']
    }
  ],
  poliklinika: [LEKARKA, SESTRA, PACIENTI],
  nemocnice: [LEKARKA, SESTRA, PACIENTI],
  kotelna: [
    {
      id: 'topic',
      h: [0, 24],
      kde: ['kotle'],
      u: ['kotel_parni', 'hromada_uhli', 'kamna'],
      bok: [0.9, 1],
      na: 1,
      a: 'hazi',
      n: [1, 2],
      prac: 1,
      sl: 'kotel',
      cs: 'Topič',
      zena: false,
      look: { ...BEZ, body: 'natelnik', head: 'brigadyrka', povlak: 'saze' },
      rec: [
        'Slyšíš, jak bručí? To je spokojený kotel.',
        'Kdybych usnul, zmrzne vám čaj.',
        'Uhlí poznám po hlase. Tohle je z Vorkuty.',
        'Tady je léto pořád.'
      ]
    },
    {
      id: 'hreje',
      h: [18, 7],
      kde: ['kotle'],
      u: ['kotel_parni', 'kamna'],
      bok: [-0.9, 1],
      na: 1,
      a: 'hreje',
      n: [0, 2],
      look: BEZ,
      rec: ['Jen se ohřeju a jdu.', 'Doma topí taky. Ale tady se dá mlčet ve dvou.']
    }
  ]
};
/** Kdo zůstal v domě, ze kterého je hráč dostal: pracují tu a jsou vidět. Prázdné `kde` = největší místnost. */
export const ZACHRANENI: Role = {
  id: 'zachr',
  h: [6, 22],
  kde: [],
  a: 'talk',
  n: [3, 4],
  prac: 1,
  look: BEZ,
  rec: [
    'Dveře necháváme otevřené. Pořád. I v zimě.',
    'Skříň jsme od dveří odtáhli. Rýha v podlaze zůstala.',
    'Kdo by odcházel. Teď, když je tu ticho.',
    'Dneska dělám za dva. Nikdo mi to neporučil.',
    'Pořád počítám, jestli jsme všichni. Jsme.'
  ]
};
/** Budova, která hráči něco vynáší, nestojí prázdná: přes den v ní někdo pracuje. */
export const PRACUJE: Role[] = [
  {
    id: 'uklizi',
    h: [7, 12],
    kde: [],
    a: 'mete',
    n: [1, 1],
    prac: 1,
    look: { ...BEZ, head: 'satek' },
    zena: true,
    rec: ['Tady se nezametalo devět let. Je to znát.', 'Kdo jde s blátem, ten jde zpátky.', 'Pod prachem jsou dlaždice. Hezké.']
  },
  {
    id: 'dela',
    h: [7, 19],
    kde: [],
    a: 'prace',
    n: [1, 2],
    prac: 1,
    look: { ...BEZ, body: 'monterky' },
    rec: [
      'Ještě tohle a mám hotovo. To říkám od rána.',
      'Drží to. Neptej se na čem.',
      'Večer pošlu, co se udělalo.',
      'Dobrá budova. Jen si nikdo nevzal, že je dobrá.'
    ]
  }
];
/** Co se dá v domě jednou za den udělat. */
export const SLUZBY: Record<Sluzba, { cs: string; ic: string; t: string; min: number; hotovo: string }> = {
  film: {
    cs: 'Podívat se na film',
    ic: 'eye',
    t: 'Večer mezi lidmi. Zítra se ti s nimi bude líp mluvit.',
    min: 95,
    hotovo: 'Dneska už jsi ten film viděl{o}'
  },
  hodina: { cs: 'Sednout si do lavice', ic: 'book', t: 'Půl dne si budeš všímat víc.', min: 45, hotovo: 'Pro dnešek máš odučeno' },
  lekar: {
    cs: 'Nechat se ošetřit',
    ic: 'heart',
    t: 'Zastaví krvácení, srovná zlomeninu a přidá zdraví.',
    min: 30,
    hotovo: 'Dneska už tě prohlédla. Přijď zítra'
  },
  kotel: { cs: 'Ohřát se u kotle', ic: 'ohen', t: 'Zahřeješ se až do kostí.', min: 10, hotovo: '' }
};
/** Kdo čeká venku: ráno na chleba, odpoledne po škole, večer na film. */
export const VENKU_U: Partial<Record<BK, { h: [number, number]; n: [number, number]; dite?: 1; fronta?: 1 }[]>> = {
  gastronom: [{ h: [6, 9], n: [2, 8], fronta: 1 }],
  skola: [{ h: [14, 17], n: [1, 6], dite: 1 }],
  kino: [{ h: [17, 18.5], n: [1, 6], fronta: 1 }]
};

// POZOR, PROZRAZUJE: jiné začátky a co se v nich stane.
// Každý začátek je jedna noc na jiném místě. Končí ráno, doma, se třemi věcmi v ruce.
import type { Vol } from './events';
export type ZacId = 'polar' | 'vezeni' | 'vlak' | 'orbita';
/** Co se dá odnést: vejdou se jen některé. */
export interface Nalozit {
  id: string;
  cs: string;
  ic: string;
  t: string;
  da: [string, number][];
}
export interface Zacatek {
  id: ZacId;
  cs: string;
  ic: string;
  /** jedna věta do pasu */ t: string;
  /** co z toho bude navíc a co chybí */ plus: string;
  minus: string;
  /** ve kterých krajích to dává smysl */ kr: string[];
  /** od kolika minut první den */ t0: number;
  /** jméno místa na mapě a titulek */ misto: string;
  ru: string;
  titul: string;
  /** kde vůči městu leží, v kilometrech mapy */ d: [number, number];
  /** kolik věcí jde odvézt */ n: number;
  vyber: string;
  L: Nalozit[];
}
const N = (id: string, cs: string, ic: string, t: string, da: string): Nalozit => ({
  id,
  cs,
  ic,
  t,
  da: da.split(' ').map(q => [q.split(':')[0], +q.split(':')[1]])
});
export const ZACATKY: Zacatek[] = [
  {
    id: 'polar',
    cs: 'Polární stanice',
    ic: 'zavej',
    t: 'Vánice, třetí noc. Na stanici právě zhaslo světlo.',
    plus: 'psí sáně a pes',
    minus: 'promrzneš a nikoho neznáš',
    kr: ['sever', 'zsibir', 'vsibir', 'jakut', 'dalny', 'ural'],
    t0: 60 + 40,
    misto: 'Stanice Poslední světlo',
    ru: 'ПОЛЯРНАЯ СТАНЦИЯ',
    titul: 'Třetí noc vánice',
    d: [-17, -21],
    n: 3,
    vyber: 'Na sáně se vejdou tři věci',
    L: [
      N('nafta', 'Benzín z agregátu', 'fuel', 'Doma bude svítit.', 'kanystr:4'),
      N('jidlo', 'Zásoby na zimu', 'food', 'Konzervy a suchary.', 'tusonka:6 suchary:6'),
      N('kuze', 'Kožešiny', 'fur', 'Mráz na ně nemá.', 'kozesina:3 kozich:1'),
      N('radio', 'Vysílačka', 'antena', 'Někdo se může ozvat.', 'vysilacka:1 elektronka:2'),
      N('pristroje', 'Přístroje', 'gear', 'Na součástky.', 'soucastky:8 civka:3'),
      N('knihy', 'Knihovna stanice', 'book', 'Deset zim čtení.', 'kniha:7 deska:2')
    ]
  },
  {
    id: 'vezeni',
    cs: 'Cela číslo 7',
    ic: 'vezen',
    t: 'Dozorci odešli před třemi dny. Klíče vzali s sebou.',
    plus: 'parťák a pověst mezi zloději',
    minus: 'nemáš nic a armáda tě nemá ráda',
    kr: ['sever', 'stred', 'povolzi', 'ural', 'zsibir', 'vsibir', 'jakut', 'dalny', 'ukraj', 'kazach'],
    t0: 2 * 60 + 10,
    misto: 'Věznice č. 9',
    ru: 'ТЮРЬМА № 9',
    titul: 'Tři dny nikdo nepřišel',
    d: [16, -14],
    n: 2,
    vyber: 'Cizí uzlíky. Pobereš dva',
    L: [
      N('hodinar', 'Uzlík hodináře', 'clock', 'Něco v něm tiká.', 'hodinky:2 naradi:1'),
      N('lekar', 'Uzlík lékařky', 'plus', 'Voní jódem.', 'lekarnicka:1 penicilin:2'),
      N('zlodej', 'Uzlík zloděje', 'pick', 'Je překvapivě těžký.', 'paklice:1 zlato:1'),
      N('kuchar', 'Uzlík kuchaře', 'food', 'Cítíš česnek.', 'nuz:1 cesnek:4 salo:5'),
      N('ridic', 'Uzlík řidiče', 'fuel', 'Zašpiněný od oleje.', 'klice:1 hasak:1 kanystr:2'),
      N('ucitel', 'Uzlík učitele', 'book', 'Samý papír. A harmonika.', 'sachy:1 kniha:4 harmonika:1')
    ]
  },
  {
    id: 'vlak',
    cs: 'Uvízlý vlak',
    ic: 'train',
    t: 'Čtvrtá noc ve sněhu. Vlak dál nejede a uhlí dochází.',
    plus: 'lidé, kteří půjdou s tebou',
    minus: 'zatím nemají kde bydlet',
    kr: ['sever', 'stred', 'povolzi', 'ural', 'zsibir', 'vsibir', 'dalny', 'jih', 'ukraj', 'pobalti', 'kazach'],
    t0: 4 * 60,
    misto: 'Vlak č. 904',
    ru: 'ПОЕЗД № 904',
    titul: 'Čtvrtá noc ve sněhu',
    d: [20, 12],
    n: 2,
    vyber: 'Kotel utáhne jen dva vagony',
    L: [
      N('lide', 'Osobní vagon', 'people', 'Spí v něm pět lidí.', 'latka:2'),
      N('uhli', 'Uhelný vagon', 'fire', 'Teplo na celý měsíc.', 'uhli:40'),
      N('jidelni', 'Jídelní vagon', 'food', 'Zamčená spižírna.', 'tusonka:7 kava:2 cukr:4'),
      N('posta', 'Poštovní vagon', 'dopis', 'Balíky, které nikdo nečeká.', 'papir:10 latka:8 cigarety:8 dopis:3'),
      N('naklad', 'Nákladní vagon', 'crate', 'Ocel a cihly na dílnu.', 'ocel:14 cihly:16 soucastky:5')
    ]
  },
  {
    id: 'orbita',
    cs: 'Návrat z oběžné dráhy',
    ic: 'druzice',
    t: 'Přes dvě stě dní nad zemí. Dole nic nesvítí.',
    plus: 'znáš místa, která nikdo nezná',
    minus: 'nohy tě první dny neposlouchají',
    kr: ['kazach', 'povolzi', 'asie', 'ural', 'jih', 'zsibir'],
    t0: 4 * 60 + 50,
    misto: 'Místo přistání',
    ru: 'С ОРБИТЫ',
    titul: 'Nikdo tě nečeká',
    d: [-19, 16],
    n: 3,
    vyber: 'Uneseš jen tři věci',
    L: [
      N('zbran', 'Nouzová zbraň', 'gun', 'Na medvědy. A na ostatní.', 'obrez:1 naboje12:3'),
      N('jidlo', 'Jídlo z tub', 'food', 'Chutná jako domov z dálky.', 'sguscenka:4 cokolada:5'),
      N('padak', 'Padákové hedvábí', 'latka', 'Tisíc metrů látky.', 'latka:16 lano:3'),
      N('mapy', 'Hvězdné mapy', 'star', 'Pro ústavy k nezaplacení.', 'v_hvez:3'),
      N('titan', 'Kus tepelného štítu', 'plat', 'Vydržel i vstup do atmosféry.', 'titan:2'),
      N('palubka', 'Palubní elektronika', 'graf', 'Pořád bliká.', 'cip:2 elektronka:3 kabel:2')
    ]
  }
];
export const ZAC: Record<string, Zacatek> = Object.fromEntries(ZACATKY.map(z => [z.id, z]));
/** `{m|ž}` v textu se přečte podle hráče. */
export const rodZ = (t: string, zena: boolean) => t.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, a, b) => (zena ? b : a));
/** Volba v příhodě: co udělá s pomocí značek, vyřídí game/zacatky.ts. */
export interface VolZ {
  cs: string;
  ic: string;
  p?: number;
  a?: Vol['a'];
  dov?: Vol['dov'];
  /** dá to z batohu, bez toho to nejde */ da?: Vol['da'];
  /** dává se to někomu z ruky */ dar?: 1;
  ok: OkZ;
  no?: OkZ;
}
export interface OkZ {
  t: string;
  hp?: number;
  warm?: number;
  food?: number;
  nrg?: number;
  xp?: number;
  h?: number;
  pov?: Record<string, number>;
  give?: string;
  skl?: [string, number][];
  boj?: [string, number];
  /** poznamená se do zápisu začátku */ z?: Record<string, number>;
}
export interface PrihZ {
  ic: string;
  t: string;
  o: VolZ[];
}
export const PRIH_Z: Record<string, PrihZ> = {
  // ——— polární stanice ———
  p_pes: {
    ic: 'dog',
    t: 'Závěj vedle boudy kňučí. Pod sněhem je pes a sotva dýchá.',
    o: [
      { cs: 'Vyhrabat holýma rukama', ic: 'hand', p: 100, ok: { t: 'Olízne ti zmrzlé prsty a už se od tebe nehne.', warm: -12, z: { pes: 1 } } },
      { cs: 'Donést ho k agregátu', ic: 'fire', p: 100, ok: { t: 'Hodinu leží u teplého motoru. Pak vstane a zavrtí ocasem.', h: 1, z: { pes: 1 } } },
      { cs: 'Nechat ho být', ic: 'end', p: 100, ok: { t: 'Kňučení po chvíli přestane.', z: { pes: 0 } } }
    ]
  },
  p_hlas: {
    ic: 'antena',
    t: '„…kdokoli, kdo mě slyší. Ve městě ještě topíme. Kolik je vás na stanici?“',
    o: [
      {
        cs: '„Zbyl{ jsem|a jsem} jen já.“',
        ic: 'conv',
        p: 100,
        ok: { t: '„Tak přijeď. Klíč od bytu leží pod rohožkou. Nikdo jiný si pro něj nepřijde.“', xp: 15, z: { byt: 1 } }
      },
      {
        cs: 'Přečíst zprávu o počasí',
        ic: 'vitr',
        p: 100,
        ok: { t: 'Dlouho je ticho. „Tři roky nám počasí nikdo nečetl. Děkujeme.“', pov: { k: 8 }, xp: 15 }
      },
      { cs: 'Mlčet a poslouchat', ic: 'ear', p: 100, ok: { t: 'Hlas čte jména lidí, kteří se vrátili. Tvoje mezi nimi zatím není.', nrg: 8 } }
    ]
  },
  // ——— vězení ———
  v_klepe: {
    ic: 'hand',
    t: 'Tři krátká, tři dlouhá. Za zdí někdo klepe. „Mám drát, ale nedosáhnu na zámek. Ty ano?“',
    o: [
      { cs: '„Podej ho. Pustím tě ven.“', ic: 'talk', p: 100, ok: { t: 'Trubkou od topení k tobě doklouže kus drátu.', z: { drat: 1, slib: 1 } } },
      { cs: '„Kdo jsi?“', ic: 'conv', p: 100, ok: { t: '„Někdo, kdo tu nechce umřít. Stačí ti to?“ Drát dostaneš i tak.', z: { drat: 1 } } },
      {
        cs: 'Neodpovídat, vyrazit dveře',
        ic: 'fist',
        p: 55,
        a: ['sil', 9],
        ok: { t: 'Zrezivělý závěs povolí na třetí náraz.', hp: -4, z: { dvere: 1 } },
        no: { t: 'Dveře drží. Rameno ne. Soused ti beze slova pošle drát.', hp: -10, z: { drat: 1 } }
      }
    ]
  },
  v_soused: {
    ic: 'lock',
    t: 'Za sousední mříží stojí ten, kdo klepal. Kouká na tvoje otevřené dveře.',
    o: [
      {
        cs: 'Odemknout',
        ic: 'key',
        p: 100,
        ok: { t: '„Dlužím ti život. Mám jen tenhle, tak si na něj dej pozor.“ Jde s tebou.', z: { soused: 1 }, xp: 20 }
      },
      {
        cs: 'Nechat mu drát, ať si odemkne',
        ic: 'hand',
        p: 100,
        dar: 1,
        da: [['drat', 1]],
        ok: { t: '„Aspoň že tak.“ Za rohem slyšíš cvaknout zámek a rychlé kroky.', pov: { 'f:vor': 6 }, z: { nechat: 1 } }
      },
      { cs: 'Projít bez slova', ic: 'end', p: 100, ok: { t: 'Do zad ti nikdo nenadává. To je na tom to nejhorší.', pov: { 'f:vor': -8 } } }
    ]
  },
  v_brana: {
    ic: 'bolt',
    t: 'Nad branou bzučí poslední reflektor. V budce spí dozorce, kterého tu nechali. Na klíně má pušku.',
    o: [
      {
        cs: 'Proplížit se kolem',
        ic: 'pliz',
        p: 72,
        a: ['mrs', 4],
        ok: { t: 'Sníh ani nezavrže. Venku se poprvé po letech nadechneš.', xp: 25 },
        no: { t: 'Probudí se a střelí do tmy. Cestu ti zkříží, co venku čekalo.', hp: -14, boj: ['pes', 2] }
      },
      {
        cs: 'Vzbudit ho',
        ic: 'talk',
        p: 100,
        ok: { t: '„Oni se nevrátí, viď?“ Otevře ti bránu a zůstane stát ve sněhu.', pov: { 'f:armada': 6 }, xp: 15 }
      },
      {
        cs: 'Vzít mu pušku',
        ic: 'gun',
        p: 50,
        a: ['ste', 6],
        ok: {
          t: 'Pustí ji ve spánku jako dítě hračku.',
          skl: [
            ['puska', 1],
            ['naboje762', 1]
          ],
          pov: { 'f:armada': -6 }
        },
        no: { t: 'Chytí tě za ruku. Než se vytrhneš, stihne tě praštit.', hp: -16 }
      }
    ]
  },
  // ——— vlak ———
  l_strojvedouci: {
    ic: 'train',
    t: '„Kotel ještě žije, ale závěj před námi je vyšší než já. Sám ji neodházím a lidi už nevstávají.“',
    o: [
      {
        cs: 'Vyburcovat vagon',
        ic: 'threat',
        p: 62,
        a: ['vyr', 6],
        ok: { t: 'Nejdřív vstane stará paní. Pak se zastydí všichni ostatní.', z: { lidi: 1 }, xp: 15 },
        no: { t: 'Koukají na tebe a mlčí. Vstane jen strojvedoucí.', z: { lidi: 0 } }
      },
      {
        cs: 'Slíbit jim střechu a teplo',
        ic: 'home',
        p: 100,
        ok: { t: '„Myslíš to vážně?“ Berou si lopaty. Budou to po tobě chtít.', z: { lidi: 1, slib: 1 } }
      },
      {
        cs: 'Kopat {sám|sama}',
        ic: 'lopata',
        p: 100,
        ok: { t: 'Bereš lopatu a neříkáš nic. Za chvíli je vedle tebe druhá.', nrg: -10, warm: 6, z: { lidi: 1 } }
      }
    ]
  },
  l_stopy: {
    ic: 'slapoty',
    t: 'Od vlaku vedou do lesa malé stopy. Zpátky nevedou žádné. V dálce svítí lucerna.',
    o: [
      {
        cs: 'Zavolat a posvítit',
        ic: 'torch',
        p: 100,
        ok: { t: 'Kluk stojí na pařezu a drží lucernu. „Hlídal jsem, aby se ten vlk nedostal k vlaku.“', z: { kluk: 1 }, xp: 25, boj: ['vlk', 1] }
      },
      {
        cs: 'Jít potichu po stopách',
        ic: 'pliz',
        p: 75,
        a: ['mrs', 4],
        ok: { t: 'Vlk tě ucítí pozdě. Kluka neseš v náručí a on celou cestu mlčí.', z: { kluk: 1 }, xp: 30 },
        no: { t: 'Praskne větev. Vlk se otočí.', z: { kluk: 1 }, boj: ['vlk', 1] }
      },
      { cs: 'Vrátit se k vlaku', ic: 'end', p: 100, ok: { t: 'Lucerna v lese ještě chvíli svítí.', z: { kluk: 0 } } }
    ]
  },
  // ——— oběžná dráha ———
  o_svetlice: {
    ic: 'flare',
    t: 'Kolem je jen step a tma. Na obzoru svítí jediné okno. Za tebou se něco pohnulo.',
    o: [
      {
        cs: 'Vystřelit světlici',
        ic: 'flare',
        p: 70,
        ok: { t: 'Zelené světlo zalije step. Vlci se stáhnou a okno na obzoru třikrát zabliká.', z: { signal: 1 }, xp: 15 },
        no: { t: 'Světlice vyletí a zhasne. Vlci se jí nebojí.', boj: ['vlk', 2] }
      },
      {
        cs: 'Zhasnout a nehýbat se',
        ic: 'moon',
        p: 65,
        a: ['ste', 5],
        ok: { t: 'Projdou tak blízko, že slyšíš jejich dech. A jdou dál.', xp: 15 },
        no: { t: 'Jeden se vrátí.', boj: ['vlk', 1] }
      },
      {
        cs: 'Křičet do vysílačky',
        ic: 'antena',
        p: 100,
        ok: { t: '„…slyšíme vás. Dvě stě jedenáct dní jsme si mysleli, že jste hvězda.“', pov: { k: 8 }, z: { signal: 1 } }
      }
    ]
  },
  o_jurta: {
    ic: 'jurta',
    t: 'Stařec ti beze slova podá misku čaje. „Viděl jsem tě padat. Myslel jsem, že si můžu něco přát.“',
    o: [
      {
        cs: '„A co sis přál?“',
        ic: 'conv',
        p: 100,
        ok: {
          t: '„Aby shora někdo řekl, jestli ještě někde svítí.“ Řekneš mu všechno. Dlouho kývá.',
          food: 20,
          warm: 40,
          xp: 20,
          z: { svetla: 2, kas: 1 }
        }
      },
      {
        cs: 'Dát mu svůj odznak',
        ic: 'star',
        p: 100,
        ok: { t: 'Připne si ho na kožich a zapřáhne. „Teď jsem tam byl taky.“', food: 20, warm: 40, pov: { k: 12 }, z: { kas: 2 } }
      },
      {
        cs: 'Usnout vsedě',
        ic: 'sleep',
        p: 100,
        ok: { t: 'Zdá se ti, že nic neváží. Vzbudí tě kohout.', food: 20, warm: 45, nrg: 35, h: 1, z: { kas: 3 } }
      }
    ]
  }
};
/** Co je právě na řadě: jedna věta dole a jedna značka ve světě. */
export interface KrokZ {
  id: string;
  ic: string;
  t: string;
  /** jméno bodu v místě */ b: string;
  v: number;
  l: string;
}
export const KROKY: Record<ZacId, KrokZ[]> = {
  polar: [
    { id: 'agregat', ic: 'lano', t: 'Drž se lana. Agregát je na druhém konci.', b: 'agregat', v: 1.9, l: 'Agregát' },
    { id: 'pes', ic: 'dog', t: 'Pod sněhem u boudy něco kňučí.', b: 'pes', v: 1.4, l: 'Závěj' },
    { id: 'radio', ic: 'antena', t: 'Proud jde. Vysílačka u stožáru praská.', b: 'radio', v: 1.7, l: 'Vysílačka' },
    { id: 'sane', ic: 'dog', t: 'Vítr slábne. Nalož sáně a jeď domů.', b: 'sane', v: 1.8, l: 'Naložit sáně' }
  ],
  vezeni: [
    { id: 'klepe', ic: 'ear', t: 'Tma. Za zdí někdo klepe.', b: 'zed', v: 1.5, l: 'Zeď' },
    { id: 'zamek', ic: 'lock', t: 'S drátem ten zámek půjde.', b: 'dvere', v: 1.5, l: 'Zámek' },
    { id: 'soused', ic: 'person', t: 'Vedle někdo čeká za mříží.', b: 'mriz', v: 1.5, l: 'Sousední cela' },
    { id: 'uzliky', ic: 'bag', t: 'U vchodu nechali osobní věci. I ty tvoje.', b: 'uzliky', v: 1.5, l: 'Osobní věci' },
    { id: 'brana', ic: 'exit', t: 'Přes dvůr k bráně. Vyhni se světlu.', b: 'brana', v: 2.6, l: 'Brána' }
  ],
  vlak: [
    { id: 'stroj', ic: 'train', t: 'U lokomotivy stojí strojvedoucí a kouří.', b: 'stroj', v: 2.3, l: 'Strojvedoucí' },
    { id: 'snih', ic: 'lopata', t: 'Odházej závěj před lokomotivou.', b: 'zavej', v: 2.2, l: 'Odházet' },
    { id: 'stopy', ic: 'slapoty', t: 'Někdo chybí. Stopy vedou do lesa.', b: 'les', v: 2.4, l: 'Lucerna' },
    { id: 'vagony', ic: 'fire', t: 'Kotel hučí. Rozhodni, co pojede.', b: 'spojka', v: 2.4, l: 'Vagony' }
  ],
  orbita: [
    { id: 'pristroje', ic: 'druzice', t: 'Jsi dole. Vezmi si, co uneseš.', b: 'kapsle', v: 3.1, l: 'Kapsle' },
    { id: 'svetlice', ic: 'flare', t: 'Nohy tě sotva drží. Dojdi na kopec a rozhlédni se.', b: 'kopec', v: 1.6, l: 'Rozhlédnout se' },
    { id: 'jurta', ic: 'window', t: 'Na obzoru se svítí. Jdi za světlem.', b: 'jurta', v: 2.4, l: 'Světlo' }
  ]
};
/** Kdo zrovna není na řadě, řekne jen tohle. */
export const HLASKY: Record<string, string> = {
  stroj: 'Dokud syčí, žijeme.',
  bab: 'Pojď k ohni, {synku|holka}. Nic nestojí.',
  uci: 'Míša šel jen kousek…',
  uci_kluk: 'Spí. Tu lucernu nepustil ani ve snu.',
  voj: 'Dovolenku mám do úterka.',
  zen: 'Jízdenku ti už kontrolovat nebudu.',
  star: 'Čaj je ještě teplý.',
  soused: 'Tak dělej, než se vrátí.'
};

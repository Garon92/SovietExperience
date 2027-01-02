// POZOR, PROZRAZUJE: příhody. Jedna věta, dvě až čtyři volby, kostka. Obsah hráč číst nemá: ať na něj narazí až ve hře.
import type { Dov } from './postava';
import type { Attr, Mod } from './rules';
/** Co se stane. */
export interface Fx {
  t: string;
  loot?: string;
  n?: number;
  lose?: number;
  hp?: number;
  warm?: number;
  food?: number;
  water?: number;
  rad?: number;
  xp?: number;
  /** přidá se někdo nový; číslo = kolik jich je */ crew?: boolean | number;
  /** kdo to je, když o něm příhoda něco řekla: co umí, jak se tomu říká, věk (0–3) a jestli je to žena */ rem?: [Dov, string, number, boolean?];
  h?: number;
  /** čas uteče až do téhle hodiny; spočítá se z ní h, viz doKdy() */ do?: number;
  nrg?: number;
  /** klid domu */ calm?: number;
  /** označí byt na mapě */ tip?: boolean;
  give?: string;
  boj?: [string, number];
  /** vezme věci, když je má */ vez?: [string, number][];
  /** ruble, plus i minus */ rub?: number;
  /** pověst: m tohle město, k tenhle kraj, f:odbory a tak dál */ pov?: Record<string, number>;
  /** vztah člověka z příhody */ vz?: number;
  /** věrnost parťáka z příhody a nálada všech doma */ ver?: number;
  nal?: number;
  /** účinek na hráče */ uc?: [string, number?];
  /** účinek pryč */ bez?: string;
  dov?: [Dov, number];
  /** totéž pro parťáka z příhody */ dovp?: number;
  /** a pro toho druhého z dvojice taky */ dovo?: 1;
  odejde?: 1;
  jde?: 1;
  zran?: number;
  plan?: string;
  dluh?: number;
  /** nájezd o tolik dní dřív (−) nebo později (+) */ najezd?: number;
  /** čísla města: lide jidlo teplo proud strach */ mesto?: Partial<Record<'lide' | 'jidlo' | 'teplo' | 'proud' | 'strach', number>>;
  /** kolik strojů na dvoře se rozbije */ rozbij?: number;
  /** na kolik hodin se dvůr zastaví */ stuj?: number;
  /** do skladu */ skl?: [string, number][];
  /** … a to do toho doma, ať je hráč kdekoliv */ domu?: 1;
  /** jaká část jídla ze skladu zmizí */ ztr?: number;
  /** pokračování: která příhoda a za kolik dní */ dal?: [string, number];
  /** zásoba zboží ve městě krát tolik */ cena?: [string, number];
  /** ví číslo k trezoru */ kod?: 1;
  /** zvíře zůstane doma */ zver?: string;
  /** situace složené za běhu: co se zařídí hned po volbě, ještě než uteče čas */ pred?: () => void;
  /** situace složené za běhu: než uběhl čas, mohlo se všechno změnit. Vrátí, co platí místo toho */ jinak?: () => Fx | void;
  /** situace složené za běhu: co se ještě stane, vrátí poznámku */ fce?: (kdo?: { id: string; name: string; f: boolean }) => string | void;
  /** … a co přijde, až si hráč odpověď přečte a okno zavře */ po?: () => void;
  /** hlas z rádia: 1 = dopadl dobře a něco z něj zůstane doma, 2 = je po něm; bez hl volá dál */ hl?: 1 | 2;
  /** hlas dopadl dobře, ale to, co mělo zůstat doma, se cestou ztratilo */ bezDaru?: 1;
  /** pojmenovaná věc; '?' = některá, kterou ještě nemáš */ jm?: string;
  /** vozidlo, zůstane stát tam, kde jsi */ auto?: string;
  /** místo, o kterém se dosud nevědělo */ objev?: string;
  /** kolik dalších míst se ukáže na mapě; na cestě ta, kolem kterých se zrovna jede */ mapa?: number;
  /** opravená studna: v téhle obci se od teď pije zadarmo */ studna?: 1;
  /** jak se změní to, co stojí na konci stopy: sněhulák dostane tvář, pes je zase v boudě; 'pryc' = odnesli to */ konec?: string;
  /** rozsvítí svíčku na tom hrobě, u kterého hráč stojí */ svicka?: 1;
  /** co na tom místě opravdu leží, až tam hráč dojde: věc, která se tam postaví */ nalez?: string;
  /** na mapě zůstane neurčitá značka tam, kde se zrovna letí */ svetla?: 1;
  /** o kolik kilometrů dál od teď slyšíš */ dosah?: number;
  /** dopis s čitelnou adresou ve městě, kam se právě jede; bydlí-li tam někdo cizí, jinak v nejbližším */ posta?: 1;
  /** pohlednice: 1 = odněkud zblízka, jinak její id (data/pohlednice.ts) nebo kraj */ poh?: 1 | string;
}
/** Volba. Co chybí, to je vidět zašedlé, nebo vůbec. */
export interface Vol {
  cs: string;
  ic: string;
  p: number;
  m?: Mod;
  /** dovednost, která šanci zvedá: procento za každých pět bodů */ zd?: Dov;
  ok: Fx;
  no?: Fx;
  /** musí mít u sebe nebo doma */ ma?: string[];
  /** spotřebuje */ da?: [string, number][];
  /** dá z ruky čepici: nejlacinější z batohu, jinak tu z hlavy */ cepice?: 1;
  /** dává se to někomu z ruky do ruky: zamčené se nevezme. Kdo „Dá“, „Prodá“ nebo „Nalije“, u toho se to pozná samo */ dar?: 1;
  /** kolik kusů jídla to stojí; vezme se nejlevnější */ jid?: number;
  /** kolik dílů jídla ze skladu to stojí a kolik kusů nejmíň; vezme se nejlevnější */ jidD?: [number, number];
  /** chce nabitou zbraň; kolik ran padne */ strel?: number;
  rub?: number;
  /** kolik rublů zaplatí, až když se to povede; kdo je nemá, ten ani nesmlouvá */ az?: number;
  /** je to lež: kdo neumí lhát, tomu nevyjde, tak ji ani nezkouší */ lez?: 1;
  /** šance je číslo dvora, ne hráče: štěstí ani řeči s ní nehnou */ dvora?: 1;
  /** kolik pětníků to stojí: v moskevském metru se rubly neberou */ pet?: number;
  um?: string;
  cls?: string;
  /** ten, kdo to dělal celý život, nebo kdo se to mezitím naučil: povolání, dovednost a její úroveň */ umi?: [string, Dov, number];
  dov?: [Dov, number];
  a?: [Attr, number];
  str?: string;
  rys?: string;
  /** potřebuje s sebou aspoň tolik lidí */ lidi?: number;
  /** vpravo na tlačítku: co je vidět předem */ vp?: string;
  /** druhý řádek na tlačítku: co z toho bude */ co?: string;
  /** okno se po volbě rovnou zavře, bez věty a bez potvrzení */ hned?: 1;
}
export interface Ev {
  ic: string;
  t: string;
  o: Vol[];
}
export const ROAD: Ev[] = [
  {
    ic: 'truck',
    t: 'V příkopu leží převrácený náklaďák.',
    o: [
      {
        cs: 'Postavit ho na kola',
        ic: 'truck',
        p: 100,
        umi: ['ridic', 'riz', 30],
        ok: { t: 'Lano, strom a trpělivost. Korba zůstala plná.', loot: 'garaz', n: 5, h: 1, xp: 25 }
      },
      {
        cs: 'Prohledat',
        ic: 'search',
        p: 72,
        m: 'loot',
        ok: { t: 'Korba nebyla prázdná.', loot: 'garaz', n: 4, xp: 20 },
        no: { t: 'Korba se svezla. Bolí to.', hp: -18 }
      },
      { cs: 'Jet dál', ic: 'end', p: 100, ok: { t: 'Bůh s ním.' } }
    ]
  },
  {
    ic: 'people',
    t: 'U cesty stojí člověk a mává.',
    o: [
      {
        cs: 'Zastavit',
        ic: 'talk',
        p: 58,
        m: 'talk',
        ok: { t: 'Hledal, ke komu se přidat.', crew: true, xp: 30 },
        no: { t: 'Nebyl sám. Sebrali ti věci.', lose: 3 }
      },
      { cs: 'Projet', ic: 'end', p: 100, ok: { t: 'Ve zpětném zrcátku pořád mává.' } }
    ]
  },
  {
    ic: 'wolf',
    t: 'Smečka vlků obešla tvůj oheň.',
    o: [
      {
        cs: 'Střílet',
        ic: 'gun',
        p: 55,
        m: 'gun',
        strel: 3,
        ok: { t: 'Utekli. Jeden ne.', food: 30, xp: 35 },
        no: { t: 'Jeden tě stihl.', hp: -24 }
      },
      {
        cs: 'Nenechat ho zhasnout',
        ic: 'fire',
        p: 80,
        ok: { t: '{Do} to vydrželo.', warm: -15, h: 5 },
        no: { t: 'Oheň zhasl první.', hp: -14, warm: -30 }
      }
    ]
  },
  {
    ic: 'factory',
    t: 'Vojenský sklad. Vrata pootevřená.',
    o: [
      {
        cs: 'Dovnitř',
        ic: 'door',
        p: 50,
        m: 'quiet',
        ok: { t: 'Někdo tu nechal půl výzbroje.', loot: 'vojsko', n: 4, xp: 40 },
        no: { t: 'Hlídal to někdo s puškou.', hp: -30 }
      },
      { cs: 'Radši ne', ic: 'end', p: 100, ok: { t: 'Zvědavost počká.' } }
    ]
  },
  {
    ic: 'boom',
    t: 'Zem je černá a v puse chutná kov.',
    o: [
      { cs: 'Zkratkou', ic: 'run', p: 45, ok: { t: 'Ušetřil jsi půl dne.', h: -10, rad: 14 }, no: { t: 'Zkratka byla delší.', rad: 34, h: 4 } },
      { cs: 'Objet', ic: 'steps', p: 100, ok: { t: 'Den navíc, ale zdravý.', h: 20 } }
    ]
  },
  {
    ic: 'crate',
    t: 'Stojící vlak. Jeden vagon je zamčený.',
    o: [
      {
        cs: 'Otevřít ho potichu',
        ic: 'lock',
        p: 100,
        umi: ['zlodejka', 'zam', 25],
        ok: { t: 'Plomba zůstala celá. Uvnitř chrápe hlídač.', loot: 'naklad', n: 3, xp: 20 }
      },
      {
        cs: 'Otevřít',
        ic: 'lock',
        p: 60,
        m: 'lock',
        ok: { t: 'Plný pytlů a beden.', loot: 'zasoby', n: 6, xp: 30 },
        no: { t: 'Zámek nepovolil.', h: 3 }
      },
      {
        cs: 'Přespat ve voze',
        ic: 'bed',
        p: 85,
        ok: { t: 'Teplo jako v kupé.', warm: 30, h: 8 },
        no: { t: 'Po probuzení chyběl batoh sucharů.', lose: 2 }
      }
    ]
  },
  {
    ic: 'radio',
    t: 'V rádiu zpívá sbor. Je to blízko.',
    o: [
      {
        cs: 'Jít za hlasem',
        ic: 'music',
        p: 55,
        m: 'talk',
        ok: { t: 'Vesnice slaví. Dali ti najíst.', food: 45, warm: 40, xp: 25, h: 10 },
        no: { t: 'Kazeta v prázdné škole.', h: 4 }
      },
      { cs: 'Vypnout', ic: 'mute', p: 100, ok: { t: 'Ticho je najednou větší.' } }
    ]
  },
  {
    ic: 'snow',
    t: 'Vánice. Nevidíš na krok.',
    o: [
      { cs: 'Zahrabat se', ic: 'cold', p: 75, ok: { t: 'Přešlo to.', h: 12, warm: -10 }, no: { t: 'Skoro jsi usnul napořád.', warm: -45, hp: -12 } },
      { cs: 'Jít dál', ic: 'walk', p: 42, ok: { t: 'Našel jsi silnici.', xp: 25 }, no: { t: 'Kruh. Došel jsi ke svým stopám.', warm: -35, h: 8 } }
    ]
  },
  {
    ic: 'truck',
    t: 'Kolona aut. Motory běží, nikdo v nich.',
    o: [
      {
        cs: 'Sednout do prvního',
        ic: 'volant',
        p: 100,
        umi: ['ridic', 'riz', 30],
        ok: { t: 'Rozjela se celá za tebou. U benzinky zhasly všechny naráz.', give: 'kanystr', pov: { k: 5 }, xp: 25 }
      },
      {
        cs: 'Probrat kufry',
        ic: 'search',
        p: 60,
        m: 'loot',
        ok: { t: 'Někdo se stěhoval ve spěchu.', poh: 1, loot: 'kufr', n: 4, xp: 20 },
        no: { t: 'Jedno se rozjelo za tebou.', hp: -16 }
      },
      { cs: 'Projet zhasnutý', ic: 'moon', p: 100, ok: { t: 'Poslední ti zablikalo.', xp: 8 } }
    ]
  },
  {
    ic: 'bell',
    t: 'Uprostřed tundry zvoní telefonní budka.',
    o: [
      {
        cs: 'Zvednout',
        ic: 'talk',
        p: 56,
        m: 'talk',
        ok: { t: 'Ptali se na tebe. Poslali jídlo.', loot: 'zasoby', n: 3, xp: 15 },
        no: { t: 'Jen vítr. Věděl, kam jedeš.', nrg: -12 }
      },
      { cs: 'Jet dál', ic: 'end', p: 100, ok: { t: 'Zvoní i ta další.', xp: 5 } }
    ]
  },
  {
    ic: 'flag',
    t: 'Most drží na jednom laně.',
    o: [
      {
        cs: 'Podepřít ho',
        ic: 'pick',
        p: 100,
        umi: ['hornik', 'tez', 25],
        ok: { t: 'Stojka z kmene, klín z prkna. Takhle drží celá šachta.', h: 1, pov: { k: 5 }, xp: 25 }
      },
      { cs: 'Přejet', ic: 'run', p: 58, ok: { t: 'Vydržel. Těsně.', h: -4, xp: 30 }, no: { t: 'Půl nákladu je v řece.', lose: 4, warm: -25 } },
      { cs: 'Objet', ic: 'steps', p: 100, ok: { t: 'Den navíc.', h: 14 } }
    ]
  },
  {
    ic: 'people',
    t: 'Cirkus. Stan svítí, v manéži čeká medvěd.',
    o: [
      {
        cs: 'Koupit lístek',
        ic: 'trade',
        p: 60,
        m: 'talk',
        rub: 6,
        ok: { t: 'Krotitelka jede s tebou.', crew: true, rem: ['tez', 'krotitelka', 1, true], xp: 25 },
        no: { t: 'Medvěd měl hlad dřív.', hp: -26 }
      },
      { cs: 'Dívat se z dálky', ic: 'eye', p: 100, ok: { t: 'Bylo to krásné.', warm: 4, xp: 10 } }
    ]
  },
  {
    ic: 'fuel',
    t: 'Benzinka. Obsluha v masce se ani nehne.',
    o: [
      {
        cs: 'Opravit jim pumpu',
        ic: 'wrench',
        p: 100,
        umi: ['mechanik', 'mec', 25],
        ok: { t: 'Pod maskou se někdo usmál. Hadice poprvé po letech kape.', give: 'kanystr', h: 1, pov: { k: 4 }, xp: 20 }
      },
      {
        cs: 'Dát cigaretu',
        ic: 'cig',
        p: 70,
        m: 'talk',
        da: [['cigarety', 1]],
        ok: { t: 'Kývl a odemkl ti sklad.', loot: 'kiosek', n: 3, xp: 20 },
        no: { t: 'Vzal si celý batoh.', lose: 2 }
      },
      { cs: 'Pomalu couvat', ic: 'steps', p: 100, ok: { t: 'Mával, dokud bylo vidět.' } }
    ]
  },
  {
    ic: 'head',
    t: 'Vojáci hlídají zátaras. Možná už roky.',
    o: [
      {
        cs: 'Podat hlášení',
        ic: 'badge',
        p: 100,
        umi: ['veteran', 'vel', 25],
        ok: { t: 'Vystřídali se sami. Po třech letech smějí jít spát.', pov: { k: 8 }, nrg: 6, xp: 30 }
      },
      {
        cs: 'Ukázat papíry',
        ic: 'quest',
        p: 54,
        m: 'talk',
        ok: { t: 'Zasalutovali. Mlčky.', xp: 25, h: -2 },
        no: { t: 'Papíry jsou na jiné jméno.', hp: -24, lose: 2 }
      },
      { cs: 'Přes pole', ic: 'quiet', p: 66, m: 'quiet', ok: { t: 'Neviděli tě.', xp: 15 }, no: { t: 'Pole bylo zaminované.', hp: -28 } }
    ]
  },
  {
    ic: 'music',
    t: 'U silnice stojí stopař s houslemi.',
    o: [
      {
        cs: 'Zpívat s ním',
        ic: 'music',
        p: 100,
        umi: ['hudebnik', 'rec', 30],
        ok: { t: 'K ránu z toho byla skladba. Kreslil k ní, kudy šel.', mapa: 1, nrg: 20, xp: 25 }
      },
      {
        cs: 'Svézt ho',
        ic: 'truck',
        p: 66,
        m: 'talk',
        ok: { t: 'Hrál celou noc. Zůstane.', crew: true, rem: ['rec', 'houslista', 1], warm: 10 },
        no: { t: 'Ráno byl pryč. I konzervy.', lose: 3 }
      },
      { cs: 'Dát mu najíst', ic: 'food', p: 100, jid: 1, ok: { t: 'Zahrál ti na cestu.', nrg: 10, xp: 10 } }
    ]
  },
  {
    ic: 'window',
    t: 'Zamrzlé jezero. Pod ledem svítí okna.',
    o: [
      {
        cs: 'Vysekat díru',
        ic: 'hammer',
        p: 48,
        ma: ['sekera', 'krumpac', 'pacidlo'],
        ok: { t: 'Potopený obchod. Zboží drží.', loot: 'potopeno', n: 5, xp: 30 },
        no: { t: 'Led praskl.', warm: -50, hp: -12 }
      },
      { cs: 'Obejít břeh', ic: 'walk', p: 100, ok: { t: 'Okna pomalu zhasla.', h: 3 } }
    ]
  },
  {
    ic: 'skull',
    t: 'Na pomníku je místo pro tvoje jméno.',
    o: [
      {
        cs: 'Přespat tu',
        ic: 'sleep',
        p: 62,
        ok: { t: 'Nejklidnější noc od války.', nrg: 40, hp: 14, h: 8 },
        no: { t: 'Ráno tam někdo dopsal datum.', nrg: -20 }
      },
      { cs: 'Přidat plyn', ic: 'run', p: 100, ok: { t: 'Jméno na něm měl někdo jiný.', xp: 5 } }
    ]
  }
];

/** Příhody v cizích bytech. Jedna věta, dvě volby. */
export const HOUSE: Ev[] = [
  {
    ic: 'bell',
    t: 'V předsíni zvoní telefon.',
    o: [
      {
        cs: 'Jít po drátě',
        ic: 'bulb',
        p: 100,
        umi: ['elektrikar', 'mec', 30],
        ok: { t: 'Končí ve zdi u cizí ústředny. Někdo u ní nechal brašnu.', loot: 'dilna', n: 2, xp: 15 }
      },
      {
        cs: 'Zvednout',
        ic: 'talk',
        p: 55,
        m: 'talk',
        ok: { t: 'Hlas nadiktoval adresu.', tip: true, xp: 15 },
        no: { t: 'Dýchal. Pak řekl tvoje jméno.', calm: -22 }
      },
      { cs: 'Nechat zvonit', ic: 'mute', p: 100, ok: { t: 'Zvonil ještě minutu.' } }
    ]
  },
  {
    ic: 'food',
    t: 'Prostřeno pro čtyři. Z polévky se kouří.',
    o: [
      {
        cs: 'Dochutit ji',
        ic: 'pot',
        p: 100,
        umi: ['kuchar', 'var', 25],
        ok: { t: 'Čtyři židle vrzly. Nikdo na nich neseděl.', food: 40, warm: 15, nrg: 12, xp: 20 }
      },
      {
        cs: 'Najíst se',
        ic: 'food',
        p: 62,
        m: 'quiet',
        ok: { t: 'Jako u babičky.', food: 40, warm: 15 },
        no: { t: 'Cinkla lžíce. V domě to ztichlo.', food: 20, calm: -26 }
      },
      { cs: 'Nechat být', ic: 'end', p: 100, ok: { t: 'Slušnost si dům pamatuje.', calm: 10 } }
    ]
  },
  {
    ic: 'tv',
    t: 'Televize hlásí počasí. A tvoje jméno.',
    o: [
      {
        cs: 'Dívat se',
        ic: 'eye',
        p: 58,
        ok: { t: 'Zítra se to zkazí. A kde hledat.', tip: true, h: 1, xp: 20 },
        no: { t: 'Uteklo ti půl noci.', h: 5, food: -10, warm: -14 }
      },
      { cs: 'Vypnout', ic: 'x', p: 58, m: 'quiet', ok: { t: 'Dům si oddechl.', calm: 18, xp: 15 }, no: { t: 'Zrnění zesílilo.', calm: -24 } }
    ]
  },
  {
    ic: 'book',
    t: 'Na zdi je dětská kresba. Jsi na ní ty.',
    o: [
      {
        cs: 'Opravit chyby',
        ic: 'book',
        p: 100,
        umi: ['ucitel', 'rec', 25],
        ok: { t: 'Na rubu je celá třída. Jména, adresy, vzkazy.', tip: true, xp: 20 }
      },
      {
        cs: 'Sundat ji',
        ic: 'hand',
        p: 64,
        m: 'loot',
        ok: { t: 'Vzadu je přilepený klíč.', give: 'klice', xp: 10 },
        no: { t: 'Za ní je díra. Někdo se dívá.', calm: -18 }
      },
      { cs: 'Nechat viset', ic: 'end', p: 100, ok: { t: 'Kreslil to hezky.', xp: 5 } }
    ]
  },
  {
    ic: 'bed',
    t: 'V posteli někdo spí. Pod polštářem má boty.',
    o: [
      {
        cs: 'Změřit mu tep',
        ic: 'heart',
        p: 100,
        umi: ['doktorka', 'lec', 25],
        ok: { t: 'Spal tři dny. Po sklenici vody vstal a otevřel ti skříň.', loot: 'kufr', n: 2, pov: { m: 5 }, xp: 20 }
      },
      {
        cs: 'Sebrat je',
        ic: 'hand',
        p: 46,
        m: 'quiet',
        ok: { t: 'Ani se nehnul.', loot: 'boty', n: 1, xp: 20 },
        no: { t: 'Vzbudil se.', boj: ['lupic', 1] }
      },
      { cs: 'Po špičkách pryč', ic: 'steps', p: 100, ok: { t: 'Spal dál.', dal: ['d_boty2', 5], calm: 4 } }
    ]
  },
  {
    ic: 'fire',
    t: 'Z kuchyně je cítit plyn.',
    o: [
      {
        cs: 'Zavřít ventil',
        ic: 'wrench',
        p: 66,
        m: 'lock',
        ok: { t: 'Dům si oddechl.', calm: 24, xp: 25 },
        no: { t: 'Chytilo to.', hp: -22, calm: -10 }
      },
      { cs: 'Utéct', ic: 'run', p: 100, ok: { t: 'Dům si to zapamatuje.', calm: -8 } }
    ]
  },
  {
    ic: 'door',
    t: 'Ve skříni někdo klepe. Třikrát.',
    o: [
      {
        cs: 'Otevřít',
        ic: 'door',
        p: 52,
        m: 'talk',
        ok: { t: 'Schovával se tam týden.', crew: true, xp: 25 },
        no: { t: 'Krysy!', boj: ['krysa', 3] }
      },
      { cs: 'Odklepat zpátky', ic: 'fist', p: 100, ok: { t: 'Klepání odpovědělo.', xp: 10 } }
    ]
  },
  {
    ic: 'music',
    t: 'Z rádia hraje valčík.',
    o: [
      {
        cs: 'Dohrát ho na stůl',
        ic: 'music',
        p: 100,
        umi: ['hudebnik', 'rec', 30],
        ok: { t: 'Zdola, shora i zboku se přidali další. Vchod nespí.', calm: 30, pov: { m: 7 }, xp: 20, dal: ['d_valcik2', 4] }
      },
      { cs: 'Zatančit si', ic: 'music', p: 100, ok: { t: 'Zespodu ťukali do rytmu.', dal: ['d_valcik2', 4], calm: 14, warm: 10, nrg: -6 } },
      {
        cs: 'Vzít rádio',
        ic: 'hand',
        p: 55,
        m: 'quiet',
        ok: { t: 'Hrálo dál. I v batohu.', give: 'radio' },
        no: { t: 'Praskla elektronka. Slyšeli to.', calm: -22 }
      }
    ]
  },
  {
    ic: 'ghost',
    t: 'V zrcadle se o vteřinu zpožďuješ.',
    o: [
      {
        cs: 'Rozbít',
        ic: 'fist',
        p: 50,
        m: 'loot',
        ok: { t: 'Za ním byla schovaná krabička.', loot: 'uspory', n: 2, xp: 15 },
        no: { t: 'Řízl ses. Dům to slyšel.', hp: -12, calm: -14 }
      },
      { cs: 'Otočit ke zdi', ic: 'hand', p: 100, ok: { t: 'Teď je to v pořádku.', calm: 6 } }
    ]
  },
  {
    ic: 'quest',
    t: 'Na stole leží dopis. Pro tebe.',
    o: [
      {
        cs: 'Otevřít',
        ic: 'search',
        p: 66,
        m: 'loot',
        ok: { t: 'Klíč a jedno slovo: promiň.', give: 'klice', xp: 15 },
        no: { t: 'Prázdný list. Myslíš na něj pořád.', nrg: -15 }
      },
      { cs: 'Spálit', ic: 'fire', p: 100, ok: { t: 'Hřál déle, než měl.', warm: 14 } }
    ]
  },
  {
    ic: 'water',
    t: 'V koupelně teče voda. Nikdo tu není.',
    o: [
      {
        cs: 'Zavřít kohoutek',
        ic: 'wrench',
        p: 60,
        m: 'lock',
        ok: { t: 'Pod vanou ležel pytel.', loot: 'zasoby', n: 2, xp: 15 },
        no: { t: 'Teče dál. A je horká.', calm: -16, warm: 10 }
      },
      { cs: 'Napít se', ic: 'water', p: 74, ok: { t: 'Studená a čistá.', water: 45 }, no: { t: 'Chutná po mincích.', water: 20, rad: 8 } }
    ]
  },
  {
    ic: 'clock',
    t: 'Hodiny na zdi jdou pozpátku.',
    o: [
      {
        cs: 'Natáhnout je',
        ic: 'hand',
        p: 60,
        m: 'lock',
        ok: { t: 'Vrátily ti dvě hodiny.', nrg: 25, xp: 15 },
        no: { t: 'Tři hodiny ti chybí.', h: 3 }
      },
      { cs: 'Nechat je', ic: 'end', p: 100, ok: { t: 'Tikaly za tebou až na schody.', calm: 4 } }
    ]
  },
  {
    ic: 'body',
    t: 'Na židli sedí figurína ve tvém kabátu.',
    o: [
      {
        cs: 'Prohledat kapsy',
        ic: 'search',
        p: 58,
        m: 'loot',
        ok: { t: 'Byly v nich klíče.', give: 'klice', xp: 12 },
        no: { t: 'Chytila tě za ruku.', hp: -10, calm: -16 }
      },
      { cs: 'Narovnat jí límec', ic: 'hand', p: 100, ok: { t: 'Vypadá spokojeně.', calm: 8 } }
    ]
  },
  {
    ic: 'stairs',
    t: 'Pod kobercem je poklop.',
    o: [
      {
        cs: 'Poklepat na podlahu',
        ic: 'ear',
        p: 100,
        umi: ['hornik', 'tez', 25],
        ok: { t: 'Dutý zvuk vede až ke zdi. Za ní je druhý sklípek.', loot: 'bedna', n: 3, xp: 15 }
      },
      {
        cs: 'Otevřít',
        ic: 'crow',
        p: 58,
        m: 'lock',
        ok: { t: 'Sklípek plný sklenic.', loot: 'kompoty', n: 3, xp: 15 },
        no: { t: 'Dole něco dýchá.', boj: ['krysa', 3] }
      },
      { cs: 'Srovnat koberec', ic: 'quiet', p: 100, ok: { t: 'Nikdy jsi ho neviděl.', calm: 4 } }
    ]
  },
  {
    ic: 'gear',
    t: 'Pračka jede. Uvnitř se točí něco těžkého.',
    o: [
      {
        cs: 'Vyčistit jí sítko',
        ic: 'wrench',
        p: 100,
        umi: ['mechanik', 'mec', 25],
        ok: { t: 'Byl v něm snubní prsten. Poděkovala odstředěním.', give: 'zlato', xp: 15 }
      },
      {
        cs: 'Zastavit ji',
        ic: 'hand',
        p: 55,
        m: 'loot',
        ok: { t: 'Něčí úspory v ponožce.', loot: 'uspory', n: 1, xp: 15 },
        no: { t: 'Vyskočila a běhá po koupelně.', calm: -24 }
      },
      { cs: 'Počkat, až dopere', ic: 'wait', p: 100, ok: { t: 'Vyprala ti kabát. Voní.', warm: 10, h: 1 } }
    ]
  },
  {
    ic: 'sound',
    t: 'Soused za stěnou počítá. Je u devadesáti.',
    o: [
      {
        cs: 'Počítat s ním',
        ic: 'talk',
        p: 56,
        m: 'talk',
        ok: { t: 'Při stovce cvakla skrýš.', loot: 'bedna', n: 2, xp: 15 },
        no: { t: 'Spletl ses. Začal znovu, hlasitěji.', calm: -20 }
      },
      { cs: 'Odejít po špičkách', ic: 'steps', p: 100, ok: { t: 'Za dveřmi jsi slyšel: sto.', xp: 5 } }
    ]
  },
  {
    ic: 'cold',
    t: 'V lednici se svítí. Proud tu není.',
    o: [
      {
        cs: 'Najít, odkud má proud',
        ic: 'bulb',
        p: 100,
        umi: ['elektrikar', 'mec', 30],
        ok: { t: 'Drát vede do zdi. Je v ní baterie z ponorky.', give: 'aku', xp: 20 }
      },
      {
        cs: 'Otevřít',
        ic: 'hand',
        p: 64,
        m: 'loot',
        ok: { t: 'Plná. Všechno čerstvé.', loot: 'lednice', n: 3 },
        no: { t: 'Přibouchla se. Měla důvod.', nrg: -6, calm: -8 }
      },
      { cs: 'Nechat zavřenou', ic: 'end', p: 100, ok: { t: 'Spokojeně zabručela.', calm: 10 } }
    ]
  },
  {
    ic: 'dog',
    t: 'Na gauči leží pes a hlídá prázdnou misku.',
    o: [
      { cs: 'Nakrmit ho', ic: 'food', p: 100, jid: 1, ok: { t: 'Ukázal ti, kde pán schovával klíče.', dal: ['d_pes2', 5], give: 'klice', xp: 15 } },
      {
        cs: 'Odtáhnout gauč',
        ic: 'fist',
        p: 44,
        ok: { t: 'Pod ním byla bedna.', loot: 'bedna', n: 2 },
        no: { t: 'Tohle neměl rád.', boj: ['pes', 1] }
      }
    ]
  },
  {
    ic: 'quest',
    t: 'Telegram pod dveřmi: VRÁTÍM SE V NEDĚLI.',
    o: [
      { cs: 'Počkat', ic: 'wait', p: 44, ok: { t: 'Vrátil se. Přivezl salám.', food: 45, h: 5, xp: 25 }, no: { t: 'Nebyla neděle.', h: 5 } },
      { cs: 'Schovat si ho', ic: 'hand', p: 100, ok: { t: 'Pod ním ležel odznak.', give: 'odznak' } }
    ]
  },
  {
    ic: 'cart',
    t: 'V dětském pokoji jezdí vláček dokola.',
    o: [
      {
        cs: 'Zastavit ho',
        ic: 'hand',
        p: 60,
        m: 'quiet',
        ok: { t: 'Vezl žárovku.', give: 'zarovka', xp: 10 },
        no: { t: 'Zahoukal. Celý dům se otočil.', calm: -22 }
      },
      { cs: 'Nechat jezdit', ic: 'end', p: 100, ok: { t: 'Na rozloučenou zatroubil.', calm: 8 } }
    ]
  },
  {
    ic: 'people',
    t: 'Na balkoně visí prádlo. Zmrzlé jako lidi.',
    o: [
      {
        cs: 'Sundat ho',
        ic: 'hand',
        p: 68,
        m: 'loot',
        ok: { t: 'Rozmrzlo a hřeje.', loot: 'pradlo', n: 2, warm: 6 },
        no: { t: 'Jedno se nechtělo pustit.', nrg: -10, warm: -12 }
      },
      { cs: 'Zavřít balkon', ic: 'door', p: 100, ok: { t: 'Zamávalo ti.', calm: 3 } }
    ]
  },
  {
    ic: 'radio',
    t: 'Magnetofon se točí. Je na něm tvůj hlas.',
    o: [
      { cs: 'Poslouchat', ic: 'sound', p: 58, ok: { t: 'Říkáš si, kde hledat.', tip: true, xp: 20 }, no: { t: 'Jen dlouho mlčíš.', nrg: -14 } },
      { cs: 'Vzít ho', ic: 'hand', p: 52, m: 'quiet', ok: { t: 'Nahrává dál.', give: 'magnetofon' }, no: { t: 'Zapištěl. Slyšeli to.', calm: -22 } }
    ]
  },
  {
    ic: 'person',
    t: 'Stařenka plete šálu. Nemá konec.',
    o: [
      {
        cs: 'Podržet jí vlnu',
        ic: 'hand',
        p: 78,
        m: 'talk',
        ok: { t: 'Kus šály je tvůj.', dal: ['d_sala2', 6], warm: 25, give: 'latka', h: 2, xp: 15 },
        no: { t: 'Usnul jsi. Šála tě málem udusila.', hp: -8, h: 3 }
      },
      { cs: 'Popřát dobrou noc', ic: 'moon', p: 100, ok: { t: 'Řekla: oblékni se.', warm: 6, calm: 8 } }
    ]
  },
  {
    ic: 'tea',
    t: 'Na sporáku se vaří čaj. Hrnky jsou dva.',
    o: [
      {
        cs: 'Sednout si',
        ic: 'tea',
        p: 66,
        m: 'talk',
        ok: { t: 'Druhý hrnek se taky vyprázdnil.', warm: 25, water: 25, calm: 10 },
        no: { t: 'Někdo odsunul židli.', calm: -20, warm: 10 }
      },
      { cs: 'Sfouknout plyn', ic: 'fire', p: 100, ok: { t: 'Tma voněla po citronu.', xp: 6 } }
    ]
  }
];
export const LIFT: Ev[] = [
  {
    ic: 'stairs',
    t: 'Výtah přijel sám. Uvnitř se svítí.',
    o: [
      {
        cs: 'Nastoupit',
        ic: 'up',
        p: 52,
        m: 'loot',
        ok: { t: 'Někdo v něm zapomněl bednu.', loot: 'bedna', n: 3, xp: 20 },
        no: { t: 'Stál mezi patry tři hodiny.', h: 3, warm: -20, nrg: -8 }
      },
      { cs: 'Po schodech', ic: 'steps', p: 100, ok: { t: 'Dveře se zavřely. Skoro uraženě.' } }
    ]
  },
  {
    ic: 'music',
    t: 'Výtah uvízl mezi patry. Někdo v něm zpívá.',
    o: [
      {
        cs: 'Páčit dveře',
        ic: 'crow',
        p: 58,
        m: 'lock',
        ok: { t: 'Zpěvák ti dal, co měl.', loot: 'kufr', n: 3, xp: 20 },
        no: { t: 'Zpěv přestal. Páčidlo sklouzlo.', hp: -8, calm: -14 }
      },
      { cs: 'Zazpívat taky', ic: 'talk', p: 100, ok: { t: 'Bylo to dvojhlasně.', calm: 12 } }
    ]
  },
  {
    ic: 'body',
    t: 'Ve výtahu je židle a na ní klobouk.',
    o: [
      {
        cs: 'Sednout si',
        ic: 'up',
        p: 56,
        ok: { t: 'Vyvezl tě k dobrému bytu.', tip: true, xp: 15 },
        no: { t: 'Jel dolů. Dlouho.', h: 2, rad: 6, calm: -10 }
      },
      { cs: 'Smeknout', ic: 'head', p: 100, ok: { t: 'Klobouk kývl.', calm: 6 } }
    ]
  },
  {
    ic: 'fire',
    t: 'Výtahovou šachtou padají zápalky. Hoří.',
    o: [
      {
        cs: 'Nastavit ruce',
        ic: 'hand',
        p: 60,
        m: 'loot',
        ok: { t: 'Chytil jsi celou krabičku.', give: 'zapalky', warm: 8, xp: 10 },
        no: { t: 'Pálilo to.', hp: -8 }
      },
      { cs: 'Podívat se nahoru', ic: 'eye', p: 100, ok: { t: 'Někdo se podíval dolů.', calm: -4, xp: 8 } }
    ]
  }
];
/** Co se stane doma v noci. První věta je pro úplně první noc. */
export const HOME: Ev[] = [
  {
    ic: 'door',
    t: 'Ve tři ráno někdo klepe.',
    o: [
      {
        cs: 'Otevřít',
        ic: 'door',
        p: 58,
        m: 'talk',
        ok: { t: 'Jeden, hladový a sám. Viděl světlo.', crew: true, xp: 20 },
        no: { t: 'Byli tři. Vzali, co unesli.', lose: 3, hp: -14 }
      },
      { cs: 'Nedýchat', ic: 'quiet', p: 76, m: 'quiet', ok: { t: 'Kroky odešly.' }, no: { t: 'Vyrazili dveře.', lose: 2, hp: -8 } }
    ]
  },
  {
    ic: 'bulb',
    t: 'Žárovka bliká. Morseovkou.',
    o: [
      { cs: 'Rozluštit', ic: 'brain', p: 54, ok: { t: 'Byla to adresa.', tip: true, xp: 20 }, no: { t: 'Jen špatný kontakt.', nrg: -10 } },
      { cs: 'Spát dál', ic: 'sleep', p: 100, ok: { t: 'Světlo to vzdalo.' } }
    ]
  },
  {
    ic: 'gift',
    t: 'Na prahu leží balíček.',
    o: [
      { cs: 'Rozbalit', ic: 'hand', p: 66, m: 'loot', ok: { t: 'Někdo na tebe myslí.', loot: 'zasoby', n: 3 }, no: { t: 'Kousalo to.', hp: -10 } },
      { cs: 'Nechat ležet', ic: 'end', p: 100, ok: { t: 'Ráno byl pryč.' } }
    ]
  },
  {
    ic: 'snow',
    t: 'Sníh zavalil vchod až po kliku.',
    o: [
      {
        cs: 'Prokopat se',
        ic: 'hammer',
        p: 70,
        ok: { t: 'Pod sněhem byla bedna.', loot: 'bedna', n: 2, warm: -14 },
        no: { t: 'Promrzl jsi na kost.', warm: -35, nrg: -10 }
      },
      { cs: 'Počkat', ic: 'wait', p: 100, ok: { t: 'Soused se k tobě prokopal zvenku.', h: 5 } }
    ]
  },
  {
    ic: 'dog',
    t: 'Pod oknem kňučí pes.',
    o: [
      { cs: 'Hodit mu jídlo', ic: 'food', p: 100, jid: 1, ok: { t: 'Do rána hlídal dveře.', xp: 20 } },
      { cs: 'Zavřít okno', ic: 'window', p: 100, ok: { t: 'K ránu ztichl.' } }
    ]
  },
  {
    ic: 'radio',
    t: 'Rádio si samo naladilo Moskvu.',
    o: [
      { cs: 'Poslouchat', ic: 'sound', p: 58, ok: { t: 'Samá čísla. Jedno znáš.', tip: true, xp: 15 }, no: { t: 'Nevyspal ses.', nrg: -18 } },
      { cs: 'Vytáhnout šňůru', ic: 'mute', p: 100, ok: { t: 'Hrálo ještě chvíli.' } }
    ]
  },
  {
    ic: 'water',
    t: 'Někdo v noci umyl nádobí.',
    o: [
      { cs: 'Nechat mu svačinu', ic: 'food', p: 100, jid: 1, ok: { t: 'Ráno byla čistá i podlaha.', nrg: 10, xp: 15 } },
      {
        cs: 'Zůstat vzhůru',
        ic: 'eye',
        p: 50,
        m: 'quiet',
        ok: { t: 'Schovával se ve spíži. Zůstane.', crew: true, xp: 15 },
        no: { t: 'Nikdo nepřišel. Nádobí je špinavé.', nrg: -14 }
      }
    ]
  },
  {
    ic: 'fire',
    t: 'Komín zpívá.',
    o: [
      {
        cs: 'Vymést ho',
        ic: 'hammer',
        p: 64,
        m: 'loot',
        ok: { t: 'Vypadl uzlíček s hodinkami.', give: 'hodinky', xp: 10 },
        no: { t: 'Saze až na duši.', nrg: -10 }
      },
      { cs: 'Poslouchat', ic: 'sound', p: 100, ok: { t: 'Byla to ukolébavka.', nrg: 8 } }
    ]
  },
  {
    ic: 'boots',
    t: 'Nad tebou někdo tancuje. Byt je prázdný.',
    o: [
      {
        cs: 'Zaťukat na strop',
        ic: 'fist',
        p: 60,
        m: 'talk',
        ok: { t: 'Spadl kus omítky a krabice.', loot: 'krabice', n: 2, xp: 10 },
        no: { t: 'Tancuje dál. Ve dvou.', nrg: -14 }
      },
      { cs: 'Tancovat taky', ic: 'music', p: 100, ok: { t: 'Zahřál ses.', warm: 14, nrg: -4 } }
    ]
  },
  {
    ic: 'clock',
    t: 'Zvoní budík. Žádný nemáš.',
    o: [
      {
        cs: 'Najít ho',
        ic: 'search',
        p: 62,
        m: 'loot',
        ok: { t: 'Byl zazděný. Nebyl tam sám.', loot: 'krabice', n: 1, give: 'budik', xp: 12 },
        no: { t: 'Zvonil do svítání.', nrg: -16 }
      },
      { cs: 'Přikrýt si hlavu', ic: 'sleep', p: 100, ok: { t: 'Po hodině to vzdal.', nrg: -4 } }
    ]
  },
  {
    ic: 'door',
    t: 'Na dveřích je křídou tvoje jméno.',
    o: [
      { cs: 'Smazat ho', ic: 'hand', p: 55, ok: { t: 'Ráno tam bylo jiné.', xp: 12 }, no: { t: 'Pod ním je další. A další.', nrg: -10 } },
      { cs: 'Podtrhnout ho', ic: 'check', p: 100, ok: { t: 'Teď je to oficiální.', xp: 12 } }
    ]
  },
  {
    ic: 'torch',
    t: 'Pod oknem jde hlídka s lucernou.',
    o: [
      { cs: 'Zhasnout', ic: 'moon', p: 72, m: 'quiet', ok: { t: 'Prošli dál.', xp: 10 }, no: { t: 'Viděli tě.', lose: 2 } },
      {
        cs: 'Zamávat',
        ic: 'hand',
        p: 48,
        m: 'talk',
        ok: { t: 'Nechali ti balíček.', loot: 'vojsko', n: 2, xp: 15 },
        no: { t: 'Vybírají daň ze světla.', lose: 3 }
      }
    ]
  },
  {
    ic: 'sun',
    t: 'Zdálo se ti o létě.',
    o: [
      { cs: 'Spát dál', ic: 'sleep', p: 64, ok: { t: 'Ještě chvíli bylo teplo.', warm: 20, nrg: 12 }, no: { t: 'Zaspal jsi.', h: 4, food: -8 } },
      { cs: 'Zapsat si to', ic: 'book', p: 100, ok: { t: 'Mezi řádky byla adresa.', tip: true, nrg: -6 } }
    ]
  },
  {
    ic: 'hammer',
    t: 'Trubky bouchají. Někdo posílá zprávu.',
    o: [
      {
        cs: 'Odpovědět',
        ic: 'fist',
        p: 56,
        m: 'talk',
        ok: { t: 'Výměna proběhla komínem.', loot: 'dilna', n: 3, xp: 15 },
        no: { t: 'Ozval se celý dům.', nrg: -12 }
      },
      { cs: 'Zacpat si uši', ic: 'mute', p: 100, ok: { t: 'Zpráva nebyla pro tebe.' } }
    ]
  },
  {
    ic: 'hand',
    t: 'Na okně je zevnitř otisk ruky.',
    o: [
      { cs: 'Přiložit svou', ic: 'hand', p: 58, ok: { t: 'Sedí přesně. A hřeje.', warm: 18, xp: 12 }, no: { t: 'Je menší. A studený.', warm: -14 } },
      { cs: 'Utřít ho', ic: 'window', p: 100, ok: { t: 'Ráno tam byl zase.', xp: 4 } }
    ]
  },
  {
    ic: 'quest',
    t: 'Přišla pošta. Po třech letech.',
    o: [
      {
        cs: 'Otevřít',
        ic: 'search',
        p: 64,
        m: 'loot',
        ok: { t: 'Poukázka na příděl. Platí.', poh: 1, loot: 'zasoby', n: 3, xp: 10 },
        no: { t: 'Předvolání. Na včera.', nrg: -8 }
      },
      { cs: 'Nechat ležet', ic: 'end', p: 100, ok: { t: 'Listonoš zasalutoval.', xp: 6 } }
    ]
  }
];

// POZOR, PROZRAZUJE: Moskva. Sedm čtvrtí, sedm pánů, patra jejich věží a co se kde stane.
import type { Look } from '../render/actors';
type N = [string, number][];
/** Druh patra ve věži: co na něm stojí v cestě. */
/** Výstaviště s televizní věží: místo za posledními domy, vlastní id jako místa za hlasy. */
export const VYSTAVISTE = 'moskva~vystaviste';
export type Patro =
  | 'hala'
  | 'straz'
  | 'para'
  | 'tma'
  | 'dira'
  | 'hodiny'
  | 'dveschody'
  | 'byt'
  | 'kartoteka'
  | 'ticho'
  | 'zamek'
  | 'clovek'
  | 'vitr'
  | 'voda'
  | 'vytah'
  | 'svetlomet'
  | 'trh'
  | 'vahy'
  | 'sklenik'
  | 'figuriny'
  | 'satna'
  | 'jeviste'
  | 'pan'
  | 'majak';
/** Jak se patro jmenuje na schodech a co na něm hráče čeká, jednou větou. */
export const PATRO: Record<Patro, { cs: string; ic: string; t: string; /** co je potřeba, aby se dalo dál */ cil: string }> = {
  hala: { cs: 'Vstupní hala', ic: 'door', t: 'Mramor, prach a jeden vrátný.', cil: '' },
  straz: { cs: 'Strážnice', ic: 'swords', t: 'Hrají karty. Dokud tě neuvidí.', cil: 'Dostaň se přes stráž' },
  para: { cs: 'Strojovna', ic: 'para', t: 'Trubky tu dýchají. V taktu.', cil: 'Projdi mezi výdechy a zavři ventil' },
  tma: { cs: 'Tmavé patro', ic: 'dark', t: 'Pojistky jsou na druhém konci.', cil: 'Nahoď pojistky' },
  dira: { cs: 'Propadlé patro', ic: 'polom', t: 'Podlaha chybí. Vítr je tu zadarmo.', cil: 'Dostaň se přes díru' },
  hodiny: { cs: 'Hodinový stroj', ic: 'clock', t: 'Zezadu mají hodiny jiný čas.', cil: 'Srovnej hodiny' },
  dveschody: { cs: 'Dvoje schody', ic: 'steps', t: 'Jedny vedou nahoru.', cil: 'Vyber si správné schody' },
  byt: { cs: 'Obydlené patro', ic: 'home', t: 'Tady se jen bydlí.', cil: '' },
  kartoteka: { cs: 'Kartotéka', ic: 'zapisnik', t: 'Každý tu má svůj lístek. I ty.', cil: 'Najdi svůj lístek' },
  ticho: { cs: 'Čítárna', ic: 'mute', t: 'Spí tu hlídka a podlaha vrže.', cil: 'Projdi, ať je nevzbudíš' },
  zamek: { cs: 'Zamčená mříž', ic: 'lock', t: 'Klíč tu někde je.', cil: 'Otevři mříž' },
  clovek: { cs: 'Někdo tu žije', ic: 'person', t: 'A už o tobě ví.', cil: 'Domluv se' },
  vitr: { cs: 'Patro bez oken', ic: 'mlha', t: 'Poryv je slyšet dřív, než přijde.', cil: 'Přejdi mezi poryvy a zavři okenice' },
  voda: { cs: 'Zatopené patro', ic: 'water', t: 'Ve vodě leží kabel.', cil: 'Přejdi po suchu a vypni proud' },
  vytah: { cs: 'Výtahová strojovna', ic: 'factory', t: 'Motor čeká na někoho s rukama.', cil: 'Oprav výtah, nebo vylez šachtou' },
  svetlomet: { cs: 'Prosvícené patro', ic: 'reflektor', t: 'Kužel chodí po zdi. A za ním puška.', cil: 'Přeběhni ze stínu do stínu' },
  trh: { cs: 'Tržní patro', ic: 'scales', t: 'Prodávají tu i cestu nahoru.', cil: 'Sežeň razítko' },
  vahy: { cs: 'Vážnice', ic: 'vaha', t: 'Čtyři váhy. Jedna lže.', cil: 'Najdi váhu, která lže' },
  sklenik: { cs: 'Zimní zahrada', ic: 'plant', t: 'Pyl se drží při zemi a je po něm legrace. Chvíli.', cil: 'Otevři světlík' },
  figuriny: { cs: 'Figuríny', ic: 'mask', t: 'Jedna z nich dýchá.', cil: 'Poznej živého' },
  satna: { cs: 'Kostymérna', ic: 'boots', t: 'Dál pouštějí jen herce.', cil: 'Oblékni si roli' },
  jeviste: { cs: 'Jeviště', ic: 'tv', t: 'Tři opony. Nápověda šeptá.', cil: 'Odejdi správnou oponou' },
  pan: { cs: 'Pán věže', ic: 'crown', t: 'Výš už je jen vítr.', cil: '' },
  majak: { cs: 'Střecha', ic: 'majak', t: 'Odtud je vidět všechno, co zhaslo.', cil: '' }
};
/** Kdo ve čtvrti dělá na ulici potíže tomu, kdo si nedá pozor. */
export type Hrozba = 'vlak' | 'ticho' | 'led' | 'svetlo' | 'kapsari' | 'pyl' | 'figuriny';
export interface Ctvrt {
  /** jak se čtvrti říká dneska */ cs: string;
  ic: string;
  /** jedna věta na plánu */ t: string;
  hrozba: Hrozba;
  /** pravidlo ulice, řekne se u vjezdu */ rad: string;
  /** barva lamp a záře čtvrti */ svetlo: string;
  /** barva praporů a lidí pána */ barva: string;
  /** jméno věže */ vez: string;
  /** ve které stanici se tu leze pod zem */ st: string;
  /** patra: hala, sedm překážek, pán, maják */ p: Patro[];
}
export const CTVRTI_M: Ctvrt[] = [
  {
    cs: 'Tři nádraží',
    ic: 'train',
    t: 'Uhlí, pára a vlaky, které nikde nestaví.',
    hrozba: 'vlak',
    rad: 'Když zahouká, zmiz z kolejí.',
    svetlo: '#ff9a4a',
    barva: '#c2562a',
    vez: 'Věž U Tří nádraží',
    st: 'komsomolska',
    p: ['hala', 'straz', 'para', 'byt', 'dira', 'hodiny', 'tma', 'dveschody', 'pan', 'majak']
  },
  {
    cs: 'Archiv',
    ic: 'zapisnik',
    t: 'Všichni jsou zapsaní. Nikdo nekřičí.',
    hrozba: 'ticho',
    rad: 'Tady se neběhá a nestřílí. Slyší to.',
    svetlo: '#cfe0f0',
    barva: '#7f8ea0',
    vez: 'Věž U Červených vrat',
    st: 'vrata',
    p: ['hala', 'kartoteka', 'ticho', 'clovek', 'zamek', 'tma', 'vitr', 'straz', 'pan', 'majak']
  },
  {
    cs: 'Zátopa',
    ic: 'lod',
    t: 'Řeka si přišla pro nábřeží a zůstala.',
    hrozba: 'led',
    rad: 'Tenký led praská. Nestůj na něm.',
    svetlo: '#58c0b4',
    barva: '#2e7f78',
    vez: 'Věž na nábřeží',
    st: 'taganska',
    p: ['hala', 'voda', 'straz', 'clovek', 'vytah', 'vitr', 'zamek', 'byt', 'pan', 'majak']
  },
  {
    cs: 'Bílá třída',
    ic: 'reflektor',
    t: 'Jedna ulice, jeden světlomet, jedna puška.',
    hrozba: 'svetlo',
    rad: 'Ve světle nezůstávej ani vteřinu.',
    svetlo: '#e8eef8',
    barva: '#9fb2cc',
    vez: 'Věž na Kudrinském náměstí',
    st: 'krasnopresnenska',
    p: ['hala', 'svetlomet', 'straz', 'zamek', 'clovek', 'vitr', 'dira', 'tma', 'pan', 'majak']
  },
  {
    cs: 'Kyjevské tržiště',
    ic: 'scales',
    t: 'Plachty, lampy a cizí ruce v kapsách.',
    hrozba: 'kapsari',
    rad: 'Hlídej si kapsy. Za zády.',
    svetlo: '#ff6a3a',
    barva: '#b0342a',
    vez: 'Věž hotelu na Dorogomilovu',
    st: 'kyjevska',
    p: ['hala', 'trh', 'clovek', 'vahy', 'straz', 'byt', 'zamek', 'dveschody', 'pan', 'majak']
  },
  {
    cs: 'Zahrady',
    ic: 'plant',
    t: 'Léto pod sklem. Voní trochu moc.',
    hrozba: 'pyl',
    rad: 'Do žlutého mraku jen s maskou.',
    svetlo: '#e070c0',
    barva: '#6fa04a',
    vez: 'Univerzitní věž',
    st: 'univerzitni',
    p: ['hala', 'sklenik', 'voda', 'clovek', 'para', 'vytah', 'dira', 'vitr', 'pan', 'majak']
  },
  {
    cs: 'Divadlo',
    ic: 'mask',
    t: 'Hraje se každý večer. Publikum je tiché.',
    hrozba: 'figuriny',
    rad: 'Nespouštěj je z očí.',
    svetlo: '#7da8ff',
    barva: '#5a3a86',
    vez: 'Věž na Smolenském náměstí',
    st: 'arbatska',
    p: ['hala', 'figuriny', 'satna', 'tma', 'jeviste', 'byt', 'dveschody', 'figuriny', 'pan', 'majak']
  }
];
/** Soci: kdo se spojí s jedním, tomu se druhý pár dní vyhýbá. */
export const SOK: (number | null)[] = [4, 6, 3, 2, 0, null, 1];

export interface Pan {
  cs: string;
  por: string;
  /** pád: „spojenec koho“ */ koho: string;
  zena?: 1;
  foe: string;
  k: number;
  d: number;
  /** ochranka */ s: string[];
  /** domovní řád v boji */ rad: [string, string];
  look: Partial<Look>;
  /** co řekne: poprvé, spojenci, před bojem, uražený, po boji */ s1: string;
  s2: string;
  s3: string;
  s4: string;
  s5: string;
  /** dar spojenci, jednou větou a krátce do řádku */ dar: string;
  darK: string;
  /** co chce odnést, když se dá podplatit: volba, cena, věta */ chce: {
    cs: string;
    ic: string;
    da?: N;
    rub?: number;
    t: string;
    /** co z toho hráči vrátí */ zpet?: string;
  };
  /** druhá cesta: přelstít; klic = co o něm hráč musí vědět nebo co dokázat, jak = kde se to dá zjistit */ lest: {
    cs: string;
    ic: string;
    klic: string;
    t: string;
    jak: string;
  };
}
export const PANI: Pan[] = [
  {
    cs: 'Výpravčí Zoja',
    por: 'l79',
    koho: 'výpravčí Zoji',
    zena: 1,
    foe: 'velitel',
    k: 3.3,
    d: 1.35,
    s: ['strazny', 'strazny', 'rvac'],
    rad: ['zpravy', 'zhasni'],
    look: {
      body: 'uniforma',
      head: 'furazka',
      face: 'oblicej',
      hand: 'pistole',
      female: true,
      tall: 1.1,
      col: { body: '#1f2f52', head: '#a8322a', akcent: '#d8b04a', vlasy: '#c9c2b4' },
      seed: 611
    },
    s1: 'Stojíš v průjezdním profilu. Krok vzad.',
    s2: 'Tak nastup. Dveře se zavírají.',
    s3: 'Odjezd. Tvůj.',
    s4: 'Slyšela jsem, u koho ses hřál[|a]. Tenhle spoj pro tebe nejede.',
    s5: 'Jízdní řád si nech. Bude se ti hodit.',
    dar: 'Každé ráno vagon uhlí a oceli domů.',
    darK: 'uhlí a ocel',
    chce: {
      cs: 'Naložit jí tendr',
      ic: 'uhli',
      da: [
        ['uhli', 40],
        ['ocel', 6]
      ],
      t: 'Uhlí se sypalo celou noc. Ráno zahoukala na tvou počest.'
    },
    lest: {
      cs: 'Říct jí, kolik je hodin',
      ic: 'clock',
      klic: 'hodiny',
      t: 'Podívala se na věž, pak na svoje hodinky. „Třináct let,“ řekla. „Třináct let jezdí pozdě kvůli mně.“',
      jak: 'Srovnej hodinový stroj v páté etáži'
    }
  },
  {
    cs: 'Archivář',
    por: 'l20',
    koho: 'Archiváře',
    foe: 'laborant',
    k: 4.3,
    d: 1.3,
    s: ['ostraha', 'laborant', 'ostraha'],
    rad: ['ticho', 'papir'],
    look: {
      body: 'kabat',
      head: 'nic',
      face: 'bryle',
      hand: 'pistole',
      tall: 1.16,
      fat: -0.4,
      col: { body: '#3a3f4a', akcent: '#c9d2dc', vlasy: '#d8d8d4', skin: '#c9b8a8' },
      vous: 'ne',
      seed: 612
    },
    s1: 'Jméno, kraj, den narození. Mám všechno. Jen ne to, proč jsi tady.',
    s2: 'Založím tě pod Ž. Jako živí.',
    s3: 'Skartovat. Potichu.',
    s4: 'Tvoje složka leží na špatné hromadě. Vrať se, až ji přerovnám.',
    s5: 'Popel se nedá seřadit. Zkoušel jsem to.',
    dar: 'Každý třetí den přinese kurýr výkresy.',
    darK: 'výkresy',
    chce: {
      cs: 'Dát mu do sbírky',
      ic: 'book',
      da: [
        ['kniha', 5],
        ['kazeta', 2]
      ],
      t: 'Každou knihu přivoněl, než ji zařadil. Jednu ti podal zpátky. „Tuhle dočti.“',
      zpet: 'kniha'
    },
    lest: { cs: 'Odpovědět na tři otázky', ic: 'quest', klic: '', t: 'Zavřel desky. „Všechno sedí. To se tu nestalo roky.“', jak: '' }
  },
  {
    cs: 'Kapitán Rybnikov',
    por: 'l28',
    koho: 'kapitána Rybnikova',
    foe: 'paserak',
    k: 4.1,
    d: 1.4,
    s: ['prevoznik', 'paserak', 'prevoznik'],
    rad: ['pozdrav', 'poradek'],
    look: {
      body: 'bunda',
      head: 'furazka',
      face: 'vousy',
      hand: 'obrez',
      fat: 0.9,
      tall: 1.12,
      col: { body: '#22323c', head: '#e0dcd0', akcent: '#2e7f78', vlasy: '#8a8378' },
      vous: 'plne',
      seed: 613
    },
    s1: 'Na palubu se platí. Tekutě.',
    s2: 'Vítej na palubě. Voda stoupá a my s ní.',
    s3: 'Muž přes palubu!',
    s4: 'Od těch z třídy smrdíš střelným prachem. Vypluj.',
    s5: 'Loď se potápí s kapitánem. Já radši plavu.',
    dar: 'Každé ráno bedna ryb a každý druhý den kanystr.',
    darK: 'ryby a benzín',
    chce: {
      cs: 'Zaplatit palubné',
      ic: 'vodka',
      da: [
        ['vodka', 5],
        ['kanystr', 2]
      ],
      t: 'Druhou lahev už pil z hrnku se jménem lodi. Třetí nalil i tobě.'
    },
    lest: {
      cs: 'Zahrát si s ním o věž',
      ic: 'karty',
      klic: 'karty',
      t: 'Položil[|a] jsi poslední eso a bylo ticho. Pak se začal smát, až se houpala lampa.',
      jak: 'Nauč se jeho podvod od toho, kdo s ním prohrál'
    }
  },
  {
    cs: 'Bělka',
    por: 'l51',
    koho: 'Bělky',
    zena: 1,
    foe: 'snajpr',
    k: 4,
    d: 1.3,
    s: ['snajpr', 'strazny', 'vojak'],
    rad: ['zhasni', 'pozdrav'],
    look: {
      body: 'kabat',
      head: 'papacha',
      face: 'sala',
      hand: 'svd',
      female: true,
      tall: 1.08,
      col: { body: '#cfd4da', head: '#eceff2', akcent: '#9fb2cc', vlasy: '#e8e0cc', legs: '#8a9098' },
      seed: 614
    },
    s1: 'Kdo přejde bílou třídu, ten smí mluvit. Tak mluv.',
    s2: 'Moji tě poznají. Nemávej, to nesnášíme.',
    s3: 'Cíl vidím.',
    s4: 'Z vody jsi vylezl[|a] rovnou na mušku. Měsíc se mi neukazuj. Dobře, pár dní.',
    s5: 'Poprvé jsem minula. Už se mi nechce míjet znovu.',
    dar: 'Její hlídka drží tvůj domov: nájezdů je o třetinu míň.',
    darK: 'hlídka u domova',
    chce: {
      cs: 'Přinést jí optiku',
      ic: 'eye',
      da: [
        ['dalekohled', 1],
        ['naboje762', 40]
      ],
      t: 'Dlouho se dívala někam daleko. „Tam ještě někdo topí,“ řekla.'
    },
    lest: {
      cs: 'Podat hlášení',
      ic: 'medaile',
      klic: 'prechod',
      t: '„[Přešel|Přešla] jsi moji ulici a já o tobě nevěděla.“ Otočila židli k tobě. „To se ještě nestalo.“',
      jak: 'Přejdi bílou třídu z konce na konec, aniž by tě světlo chytilo'
    }
  },
  {
    cs: 'Královna Roza',
    por: 'l5',
    koho: 'královny Rozy',
    zena: 1,
    foe: 'zakon',
    k: 3.8,
    d: 1.3,
    s: ['rvac', 'zakon', 'gopnik'],
    rad: ['fronta', 'zpravy'],
    look: {
      body: 'kabat',
      head: 'satek',
      face: 'oblicej',
      hand: 'nuz',
      female: true,
      fat: 0.8,
      tall: 1.08,
      col: { body: '#6a1f2a', head: '#c0392b', akcent: '#e0b04a', vlasy: '#1d1512' },
      seed: 615
    },
    s1: 'Všechno je na prodej, zlato. I ty schody, co tě sem přivedly.',
    s2: 'Ruku na to. A prsteny si pak spočítej.',
    s3: 'Reklamace se nepřijímají!',
    s4: 'Koupil[|a] ses u konkurence. Dneska ti neprodám ani vzduch.',
    s5: 'Tak ber. Ale sleva to není, to je krádež.',
    dar: 'Její lidé ti všude vykupují o něco dráž.',
    darK: 'lepší výkup',
    chce: { cs: 'Koupit si její slovo', ic: 'coin', rub: 1, t: 'Přepočítala to jednou rukou a druhou ti podala klíč.' },
    lest: {
      cs: 'Položit na stůl vážní lístek',
      ic: 'vaha',
      klic: 'vahy',
      t: 'Dvakrát osm kilo, dvakrát jiné číslo. Na schodech ztichlo celé tržiště. „Kolik chceš za to, že ho spálíš?“ zeptala se tiše.',
      jak: 'Najdi ve vážnici váhu, která lže'
    }
  },
  {
    cs: 'Profesorka',
    por: 'l33',
    koho: 'Profesorky',
    zena: 1,
    foe: 'lovec',
    k: 3.6,
    d: 1.25,
    s: ['laborant', 'laborant'],
    rad: ['zout', 'dvere'],
    look: {
      body: 'plast',
      head: 'nic',
      face: 'bryle',
      hand: 'klice',
      female: true,
      tall: 1.02,
      col: { body: '#d9d6c6', akcent: '#6fa04a', vlasy: '#b8b2a6' },
      strih: 'cop',
      seed: 616
    },
    s1: 'Zavři dveře. Táhne na rajčata.',
    s2: 'Konečně někdo, kdo si otřel boty. Pojď, ukážu ti jaro.',
    s3: 'Fiodore! Plevel.',
    s4: 'Vozíš sem moc cizích zrnek na podrážkách. Dej si pauzu.',
    s5: 'Rajčata za nic nemohla.',
    dar: 'Každé ráno léky ze zahrady.',
    darK: 'léky',
    chce: {
      cs: 'Dát jí semena z cest',
      ic: 'plant',
      da: [
        ['bavlna', 3],
        ['caj', 2],
        ['obili', 8]
      ],
      t: 'Každé semínko dala do zvláštního sáčku a na každý napsala, odkud jsi.'
    },
    lest: {
      cs: 'Spravit jí topení',
      ic: 'oprava',
      klic: 'topeni',
      t: 'Trubky zapraskaly a po skle stekla první kapka. Neřekla nic, jen ti podala jahodu.',
      jak: 'Oprav ventil ve strojovně pod zahradou'
    }
  },
  {
    cs: 'Režisér Korf',
    por: 'l0',
    koho: 'režiséra Korfa',
    foe: 'chemik',
    k: 3.9,
    d: 1.3,
    s: ['metac', 'rvac'],
    rad: ['ticho', 'zhasni'],
    look: {
      body: 'kabat',
      head: 'cepice',
      face: 'bryle',
      hand: 'raketnice',
      tall: 1.14,
      fat: -0.2,
      col: { body: '#3a2a5a', head: '#1d1628', akcent: '#c9a24a', vlasy: '#2a2028' },
      vous: 'kozi',
      seed: 617
    },
    s1: 'Přicházíš ve třetím dějství. Sedni si, nestřílí se.',
    s2: 'Potlesk! Konečně živý divák.',
    s3: 'Opona!',
    s4: 'Kritik z archivu je tvůj přítel? Pak dnes nehrajeme.',
    s5: 'Aspoň konec se povedl.',
    dar: 'Jeho soubor hraje i u tebe: lidé mají lepší náladu.',
    darK: 'dobrá nálada',
    chce: { cs: 'Zůstat na představení', ic: 'tv', t: 'Než jsi pochopil[|a] první dějství, hráli poslední. Tleskal[|a] jsi první.' },
    lest: {
      cs: '„Vždyť jsou to jen figuríny“',
      ic: 'mask',
      klic: 'figuriny',
      t: 'Dlouho mlčel. „Celou sezonu mi to nikdo neřekl,“ a sundal si klobouk před prázdným sálem.',
      jak: 'Poznej mezi figurínami živého'
    }
  }
];
/** Co se tu hráč dozví, když vejde do čtvrti: pán ho vidí tak, jak na tom spolu jsou. */
export const VZTAH = ['Neznáte se', 'Mluvili jste spolu', 'Spojenec', 'Poražený'];

/** Lidé ve věžích: kdo tu žije a co s ním jde dohodnout. Klíč = 'čtvrť/patro'. */
export interface Osoba {
  jm: string;
  por: string;
  /** 0 dítě, 1 dospělý, 2 starší, 3 starý */ vek: number;
  zena?: 1;
  s: string;
  o: {
    cs: string;
    ic: string;
    p?: number;
    m?: string;
    da?: N;
    jid?: number;
    rub?: number;
    /** co řekne nebo co se stane */ t: string;
    ne?: string;
    /** co tím hráč získá: další znalost o pánovi */ vi?: string;
    loot?: string;
    n?: number;
    xp?: number;
    /** nepustí dál */ nic?: 1;
  }[];
}
export const OSOBY: Record<string, Osoba> = {
  '1/3': {
    jm: 'Opisovačka Věra',
    por: 'l21',
    vek: 2,
    zena: 1,
    s: 'Opisuje jména do sešitu. „Řekni mi jedno, které tu nemám, a pustím tě.“',
    o: [
      { cs: 'Říct jméno někoho z domova', ic: 'heart2', t: 'Napsala ho krasopisně a podtrhla. „Tak a už nezmizí.“', xp: 30 },
      { cs: 'Dát jí papír', ic: 'papir', da: [['papir', 6]], t: 'Pohladila ho jako kočku. „Čistý. Tolik místa.“', loot: 'kancelar', n: 2, xp: 20 },
      {
        cs: 'Vytrhnout jí klíče',
        ic: 'fist',
        p: 70,
        t: 'Nekřičela. Jen si to zapsala.',
        ne: 'Sešit byl těžší, než vypadal. Dostal[|a] jsi jím přes prsty.'
      }
    ]
  },
  '2/3': {
    jm: 'Lodník Mazur',
    por: 'l16',
    vek: 1,
    s: 'Bez bot a bez hodinek. „Hrál jsem s kapitánem. Víš, co má v rukávu?“',
    o: [
      {
        cs: 'Dát mu boty a poslouchat',
        ic: 'boots',
        da: [['holinky', 1]],
        t: '„Eso je vždycky páté odspodu. Míchá levou, dívej se na levou.“',
        vi: 'karty',
        xp: 40
      },
      { cs: 'Nalít mu', ic: 'vodka', da: [['vodka', 1]], t: '„Levou,“ zašeptal po druhé. „Míchá to levou.“', vi: 'karty', xp: 30 },
      { cs: 'Projít kolem', ic: 'steps', t: '„Každý chodí kolem,“ řekl. „Proto pořád vyhrává.“' }
    ]
  },
  '3/4': {
    jm: 'Vojín Sáša',
    por: 'l26',
    vek: 1,
    s: 'Puška je delší než on. „Stůj. Prosím.“',
    o: [
      { cs: 'Dát mu najíst', ic: 'food', jid: 2, t: 'Jedl a brečel. Pak ti ukázal, kde světlomet nemá kabel.', xp: 30, loot: 'vojsko', n: 1 },
      {
        cs: 'Zavelet mu',
        ic: 'medaile',
        p: 65,
        m: 'talk',
        t: '„Rozkaz!“ Až na schodech ti došlo, že se usmíval.',
        ne: '„Heslo?“ Nevěděl[|a] jsi. Vystřelil do stropu a bylo po klidu.'
      },
      {
        cs: 'Poslat ho domů',
        ic: 'home',
        p: 80,
        m: 'talk',
        t: '„A jde to?“ Co mu vydali, nechal ležet u dveří.',
        loot: 'zbrane',
        n: 1,
        ne: '„Domů kam,“ řekl a neuhnul. Musel[|a] jsi ho odstrčit.',
        xp: 35
      }
    ]
  },
  '4/2': {
    jm: 'Holčička Káťa',
    por: 'l37',
    vek: 0,
    zena: 1,
    s: 'Podává ti tvůj vlastní nůž. „Tohle ti vypadlo. Skoro.“',
    o: [
      {
        cs: 'Dát jí něco sladkého',
        ic: 'gift',
        da: [['cokolada', 1]],
        t: '„Ta váha {vaha} lže,“ zašeptala s plnou pusou. „Když na ni dáš všechno, přidá půl kila.“',
        vi: 'vahy2',
        xp: 30
      },
      { cs: 'Naučit ji uzel', ic: 'rope', da: [['lano', 1]], t: 'Uvázala ho napodruhé. Pak ti ukázala schody, o kterých se nemluví.', xp: 40 },
      { cs: 'Zkontrolovat kapsy', ic: 'bag', t: 'Všechno tam bylo. Skoro.' }
    ]
  },
  '5/3': {
    jm: 'Student Ilja',
    por: 'l80',
    vek: 1,
    s: 'Má na sobě tři pláště. „Nedýchej tam nahoře. Já dýchal a viděl jsem moře.“',
    o: [
      {
        cs: 'Dát mu filtr',
        ic: 'filtr',
        da: [['filtr', 1]],
        t: 'Poprvé po týdnu si odkašlal a uviděl jen skleník. „Hezké to je i tak.“',
        xp: 40,
        loot: 'lekar',
        n: 2
      },
      { cs: 'Zeptat se na Profesorku', ic: 'talk', t: '„Netopí jí to. Prý nemá koho poprosit. Prý se neprosí.“', vi: 'topi2', xp: 15 },
      {
        cs: 'Vyvést ho na vzduch',
        ic: 'exit',
        p: 75,
        t: 'Otevřel[|a] jsi okno. Moře zmizelo, zůstalo město.',
        ne: 'Zapotácel se a strhl na tebe květináč.',
        xp: 30
      }
    ]
  }
};
/** Patra, kde se jen bydlí: kdo hráče nechá přespat a co řekne. */
export const BYDLI: Record<string, { jm: string; por: string; vek: number; zena?: 1; s: string }> = {
  '0/3': { jm: 'Strojvedoucí Bohdan', por: 'l106', vek: 3, s: 'Sedni. Vlak už mi neujede a tobě taky ne.' },
  '2/7': { jm: 'Pradlena Dáša', por: 'l1', vek: 2, zena: 1, s: 'Boty dolů. Tady je sucho a tak to zůstane.' },
  '4/5': { jm: 'Švadlena Mira', por: 'l23', vek: 2, zena: 1, s: 'Knoflík ti visí na nitce. Pojď sem.' },
  '6/5': { jm: 'Nápověda Anton', por: 'l62', vek: 3, s: 'Ve třetím dějství jdi doprava. Vždycky doprava.' }
};
/** Dvoje schody: podle čeho se pozná správné. dobre = 0 levé, 1 pravé. */
export const SCHODY2: Record<string, { dobre: 0 | 1; t: [string, string]; jinam: string }> = {
  '0/7': {
    dobre: 0,
    t: ['Na schodech je čerstvé uhlí', 'Na schodech leží prach'],
    jinam: 'Tudy se léta nechodí. Schod povolil a sjel[|a] jsi o patro níž.'
  },
  '4/7': { dobre: 1, t: ['Voní tu večeře a je tu ticho', 'Zábradlí je ohmatané do lesku'], jinam: 'Večeřeli. A měli hosta.' },
  '6/6': { dobre: 1, t: ['Nad schody svítí nápis VÝCHOD', 'Nad schody svítí nápis VCHOD'], jinam: 'Za závěsem byla zeď a před ní propadlo.' }
};
/** Tři opony na jevišti: co z nich je slyšet; dobrá je ta s dechem. */
export const OPONY = ['Za oponou tleská jeden člověk', 'Za oponou je slyšet vítr', 'Za oponou někdo odpočítává'];
export const OPONA_DOBRA = 1;

/** Co se o Moskvě píše v zápisníku a na plánu. */
export const VETY = {
  prijezd: ['Je větší, než jsi čekal[|a].', 'Sedm věží. Ani jedna nesvítí.'],
  majak: 'Vidí tě celá čtvrť.',
  sedm: 'Sedm světel. Moskva je zase vidět z mapy.',
  dolu: 'Zpátky dolů se dá vždycky.'
};
/** Vrátný v hale: co řekne, než hráče pustí, podle toho, jak je na tom s pánem. */
export const VRATNY = [
  'Nahoru? Ty? Schody jsou tamhle. Dolů se obvykle padá.',
  'Zase ty. Nahoře o tobě mluvili.',
  'Prosím, prosím. Výtah leští.',
  'Už tu nikdo neporoučí. Já jen hlídám dveře.'
];

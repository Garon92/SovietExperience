// POZOR, PROZRAZUJE: souboj: účinky na pár kol, dovednosti povolání a domovní řády silných soupeřů. Čísla používá game/combat.ts.
/** Kolikrát víc bolí kritická rána, ať ji dá hráč, nebo parťák. */
export const KRIT = 1.8;
/** Jak často ji dá parťák sám od sebe, bez úprav na zbrani. */
export const KRIT_DRUHA = 0.08;
export type Fx = 'krvaci' | 'hori' | 'mrzne' | 'omracen' | 'panika' | 'oslepen' | 'spi';
export const FX: Record<Fx, { cs: string; ic: string; t: string; col: string }> = {
  krvaci: { cs: 'Krvácí', ic: 'krvaci', t: 'každé kolo ztratí zdraví', col: '#d8503a' },
  hori: { cs: 'Hoří', ic: 'hori', t: 'pálí každé kolo, uhasit stojí akce', col: '#ff9a3a' },
  mrzne: { cs: 'Mrzne', ic: 'mrzne', t: 'má o dvě akce míň', col: '#9fd0ff' },
  omracen: { cs: 'Omráčení', ic: 'omracen', t: 'jedno kolo stojí', col: '#ffd86a' },
  panika: { cs: 'Panika', ic: 'panika', t: 'utíká, místo aby bojoval', col: '#e0b0ff' },
  oslepen: { cs: 'Oslepení', ic: 'flare', t: 'skoro netrefí', col: '#fff0b0' },
  spi: { cs: 'Spí', ic: 'sleep', t: 'vynechá tah, rána ho probudí dřív', col: '#a9d2ff' }
};
/** Tah, který umí jen dané povolání. */
export const SKILL: Record<string, { cs: string; ic: string; ap: number; cd: number; t: string }> = {
  hornik: { cs: 'Rozmach', ic: 'swords', ap: 5, cd: 3, t: 'Zasáhne všechny kolem tebe.' },
  doktorka: { cs: 'První pomoc', ic: 'plus', ap: 4, cd: 4, t: 'Vrátí třetinu zdraví a zastaví krvácení.' },
  zlodejka: { cs: 'Ze stínu', ic: 'eye', ap: 2, cd: 4, t: 'Příští rána nemine a bolí víc.' },
  veteran: { cs: 'Dvě rány', ic: 'target', ap: 1, cd: 3, t: 'Příští útok proběhne dvakrát.' },
  elektrikar: { cs: 'Zkrat', ic: 'bolt', ap: 4, cd: 4, t: 'Všem vezme dvě akce, nejbližšího omráčí.' },
  ridic: { cs: 'Šlápni na to', ic: 'truck', ap: 0, cd: 4, t: 'Čtyři akce navíc, hned.' },
  kuchar: { cs: 'Vařící voda', ic: 'hori', ap: 4, cd: 3, t: 'Opaří vybraného soupeře a sebere mu tah.' },
  mechanik: { cs: 'Improvizace', ic: 'wrench', ap: 3, cd: 5, t: 'Pancíř z ničeho do konce boje.' },
  ucitel: { cs: 'Slovo autority', ic: 'conv', ap: 3, cd: 4, t: 'Jeden soupeř poslechne a kolo stojí.' },
  hudebnik: { cs: 'Falešný tón', ic: 'music', ap: 3, cd: 4, t: 'Všem soupeřům spadne morálka.' }
};
/** Čím je který soupeř jiný. Hráč to vidí na jeho kartě od první chvíle, ať na to může myslet. */
export type Trik = 'skok' | 'svetlo' | 'kapsar' | 'bok' | 'nabiji' | 'zada' | 'namesic' | 'zare' | 'buseni';
/** Na kolik polí kuchař dohodí vařící vodou. */
export const VODA = 3;
/** Kam až oslní rozzářená tvář: totéž ukazuje kruh pod ní. */
export const ZARE = 7.5;
/** Kolik svých tahů uspaný prospí, když ho nikdo nezasáhne. */
export const KOL_SPI = 3;
/** Jak daleko od místa dopadu která lahev nebo granát ještě zasáhne, v metrech. Přes zeď nic z toho nejde. */
export const DOSAH_HODU: Record<string, number> = { ohen: 1.6, vybuch: 2.4, kour: 2.6, kyselina: 1.2, zar: 4.2, plyn: 2.6 };
export const TRIKY: Record<Trik, { cs: string; ic: string; t: string }> = {
  skok: { cs: 'Skáče', ic: 'wolf', t: 'Přikrčí se a příští tah skočí tam, kde teď stojíš. Uhni a zůstane ležet.' },
  svetlo: { cs: 'Bojí se světla', ic: 'bulb', t: 'S rozsvícenou baterkou má o tři akce míň a hůř trefí.' },
  kapsar: { cs: 'Kapsář', ic: 'hand', t: 'Když tě trefí, může ti něco sebrat a utéct s tím. Dostaň ho a máš to zpátky.' },
  bok: { cs: 'Obchází kryt', ic: 'walk', t: 'Schovaného tě nenechá: přejde tam, odkud na tebe vidí.' },
  nabiji: { cs: 'Musí nabíjet', ic: 'ammo', t: 'Po pěti ranách přebíjí a přijde o půlku tahu.' },
  zada: { cs: 'Plech jen zepředu', ic: 'shield', t: 'Zezadu ho pancíř skoro nechrání. Ať se bije s parťákem, a obejdi ho.' },
  namesic: {
    cs: 'Je náměsíčný',
    ic: 'sleep',
    t: 'Spí a ohání se jen po tom, kdo mu stojí u nosu. Rána ho probudí a pak má o tři akce víc. Nech si ho nakonec, nebo ho nech být.'
  },
  zare: { cs: 'Oslňuje', ic: 'tv', t: 'Tvář se mu rozzáří a kdo na něj vidí, další tah skoro netrefí. Schovej se, nebo ho včas trefi do hlavy.' },
  buseni: { cs: 'Svolává dům', ic: 'wrench', t: 'Buší do topení a sousedi přijdou za ním. Trefi ho do rukou a zmlkne.' }
};
export const TRIK: Record<string, Trik> = {
  vlk: 'skok',
  medved: 'skok',
  ozarpes: 'skok',
  bledy: 'skok',
  krysa: 'svetlo',
  metrar: 'svetlo',
  gopnik: 'kapsar',
  lupic: 'kapsar',
  maroder: 'bok',
  stalker: 'bok',
  partyzan: 'bok',
  horal: 'bok',
  paserak: 'bok',
  vojak: 'nabiji',
  strazny: 'nabiji',
  ostraha: 'nabiji',
  kulometcik: 'nabiji',
  basmac: 'nabiji',
  plechovy: 'zada',
  spac: 'namesic',
  hlasatel: 'zare',
  topenar: 'buseni'
};
/** Domovní řád silného soupeře: co zakřičí, jak se toho dá využít. Kdo ho pochopí, má souboj napůl vyhraný. */
export interface Rad {
  id: string;
  /** co zakřičí */ cs: string;
  ic: string;
  /** vysvětlivka, až ho hráč pozná */ t: string;
}
export const RADY: Record<string, Rad> = {
  zhasni: { id: 'zhasni', cs: 'Zhasnout!', ic: 'bulb', t: 'Bez baterky tě skoro netrefí.' },
  ticho: { id: 'ticho', cs: 'Ticho tady!', ic: 'quiet', t: 'Výstřel ho rozzuří. Bij ho potichu.' },
  zout: { id: 'zout', cs: 'Zouvat se!', ic: 'slip', t: 'Zuj se a jeho pancíř zmizí.' },
  pozdrav: { id: 'pozdrav', cs: 'Pozdravit neumíme?', ic: 'talk', t: 'Pozdrav ho. Musí odpovědět a ztratí akce.' },
  poradek: { id: 'poradek', cs: 'Kdo to po vás uklidí?', ic: 'crate', t: 'Hoď mu pod nohy smetí. Půjde uklízet.' },
  fronta: { id: 'fronta', cs: 'Do fronty!', ic: 'people', t: 'Jde vždycky po tom, kdo udeřil naposled.' },
  papir: { id: 'papir', cs: 'Máte povolení?', ic: 'razitko', t: 'Ukaž mu jakýkoliv papír. Bude číst dvě kola.' },
  dvere: { id: 'dvere', cs: 'Zavírat dveře!', ic: 'door', t: 'Dokud jsou dveře kolem otevřené, je silnější.' },
  zpravy: { id: 'zpravy', cs: 'Začínají zprávy!', ic: 'tv', t: 'Každé třetí kolo kouká na televizi.' }
};
/** Který papír jde ukázat, od nejlevnějšího. */
export const PAPIRY = ['noviny', 'papir', 'dopis', 'kniha', 'propustka', 'razitko'];
/** Kam koho bolí rána nejvíc. */
export const SLABINA: Record<string, 'hlava' | 'telo' | 'ruce' | 'nohy'> = {
  najemnik: 'hlava',
  najemnice: 'nohy',
  domovnik: 'nohy',
  pes: 'telo',
  vlk: 'nohy',
  krysa: 'telo',
  medved: 'hlava',
  lupic: 'ruce',
  maroder: 'telo',
  vojak: 'nohy'
};
/** Bodnutí bajonetem, když v zásobníku není ani na ránu. */
export const BODNUTI = { id: 'nuz', ammo: undefined as string | undefined, rng: 1, dmg: [9, 16] as [number, number], noise: 3 };
/** Co navíc umí jednotlivé zbraně: šance v % na účinek při zásahu. */
export const UMI_ZBRAN: Record<string, { fx?: [Fx, number]; pr?: number; siroka?: number; tlak?: number; nohy?: number; t: string }> = {
  nuz: { fx: ['krvaci', 35], t: 'často krvácí' },
  savle: { fx: ['krvaci', 45], t: 'často krvácí' },
  sekera: { fx: ['krvaci', 20], t: 'občas krvácí' },
  kosa: { fx: ['krvaci', 30], t: 'dosáhne o pole dál' },
  obusek: { fx: ['omracen', 32], t: 'umí omráčit' },
  kladivo: { fx: ['omracen', 18], pr: 0.5, t: 'půl pancíře nevnímá' },
  krumpac: { pr: 0.9, t: 'pancíř mu nevadí' },
  hokejka: { nohy: 40, t: 'podráží nohy' },
  hasak: { fx: ['omracen', 10], t: 'občas omráčí' },
  brokovnice: { siroka: 0.45, t: 'broky trefí i vedle' },
  obrez: { siroka: 0.55, t: 'broky trefí i vedle' },
  ppsh: { tlak: 2, t: 'zásah bere soupeři akce' },
  samopal: { tlak: 1, t: 'zásah bere soupeři akci' },
  kulomet: { tlak: 3, siroka: 0.3, t: 'zásah přitlačí k zemi' },
  svd: { pr: 0.5, t: 'půl pancíře nevnímá' },
  raketnice: { fx: ['hori', 80], t: 'zapálí' },
  kytara: { t: 'jednou bouchne a ladění je pryč' },
  kuse: { pr: 0.3, t: 'skoro neslyšná' }
};

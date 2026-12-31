// Čtrnáct krajů Svazu a Moskva: podnebí, co se odtud vozí, místní pravidlo, jména lidí. Stavebnice domů je ve world/stavebnice.
export interface KrajD {
  id: string;
  cs: string;
  /** ve kterém kraji: „na Severu“ */ v: string;
  ic: string;
  /** teplota ve 14 h podle období: zima, jaro, léto, podzim */ mraz: [number, number, number, number];
  /** podnebí starého generátoru */ biome: 'sever' | 'stred' | 'jih' | 'poust';
  /** co z kraje jde */ zbozi: string[];
  pravidlo: string;
  prav: string;
  /** místní znalost: co ví ten, kdo se tu narodil */ rodak: string;
  /** kde tu začíná nová hra */ start: string;
}
const K = (
  id: string,
  cs: string,
  v: string,
  ic: string,
  mraz: [number, number, number, number],
  biome: KrajD['biome'],
  zbozi: string[],
  pravidlo: string,
  prav: string,
  rodak: string,
  start: string
): KrajD => ({ id, cs, v, ic, mraz, biome, zbozi, pravidlo, prav, rodak, start });
export const KRAJE: KrajD[] = [
  K(
    'sever',
    'Sever',
    'na Severu',
    'pick',
    [-22, -13, -2, -11],
    'sever',
    ['uhli', 'ryby'],
    'Polární noc',
    'v zimě pár hodin světla, v létě slunce nezapadá',
    'mráz tě v zimě tolik nebere',
    'vorkuta'
  ),
  K(
    'stred',
    'Střed',
    've Středu',
    'anvil',
    [-11, 1, 14, 3],
    'stred',
    ['elektro', 'leky'],
    'Zlaté ruce',
    'výbavu opravíš kdekoli za polovinu materiálu',
    'opravíš o kus líp než ostatní',
    'tula'
  ),
  K(
    'povolzi',
    'Povolží',
    'v Povolží',
    'vlna',
    [-12, 3, 18, 5],
    'stred',
    ['obili', 'naboje'],
    'Řeka je silnice',
    'v zimě se jede po ledě',
    'víš, kde drží led',
    'saratov'
  ),
  K(
    'ural',
    'Ural',
    'na Uralu',
    'hut',
    [-16, -2, 12, 0],
    'stred',
    ['kov', 'naboje'],
    'Města, která nejsou',
    'některá místa nejsou na mapě',
    'znáš jedno zavřené město',
    'magnitogorsk'
  ),
  K(
    'zsibir',
    'Západní Sibiř',
    'v Západní Sibiři',
    'plyn',
    [-22, -6, 10, -5],
    'sever',
    ['ropa'],
    'Bažiny',
    'mimo zimu tě zpomalí, v mrazu drží',
    'poznáš pevnou zem',
    'surgut'
  ),
  K(
    'vsibir',
    'Východní Sibiř',
    've Východní Sibiři',
    'les',
    [-26, -8, 9, -8],
    'sever',
    ['drevo', 'kov'],
    'Dálky',
    'dlouhé úseky tajgy a častější poruchy',
    'v tajze najdeš jídlo',
    'bratsk'
  ),
  K(
    'jakut',
    'Jakutsko',
    'v Jakutsku',
    'cold',
    [-46, -20, 6, -20],
    'sever',
    ['kov', 'ryby'],
    'Mínus padesát',
    'motor se nesmí vypnout',
    'motor ti nezamrzne',
    'jakutsk'
  ),
  K(
    'dalny',
    'Dálný východ',
    'na Dálném východě',
    'lod',
    [-14, -2, 14, 2],
    'stred',
    ['ryby', 'drevo'],
    'Pašeráci',
    'z moře přijde cokoliv',
    'znáš kapitána',
    'nachodka'
  ),
  K(
    'jih',
    'Jih Ruska',
    'na Jihu',
    'step',
    [-3, 9, 24, 11],
    'jih',
    ['obili', 'sul'],
    'Mýto',
    'na silnici se platí',
    'mýtné platíš poloviční',
    'taganrog'
  ),
  K(
    'ukraj',
    'Ukrajina',
    'na Ukrajině',
    'atom',
    [-6, 6, 20, 8],
    'jih',
    ['uhli', 'obili'],
    'Zóna',
    'záření má svoje hodiny',
    'víš, kudy zónu obejít',
    'zitomir'
  ),
  K(
    'pobalti',
    'Pobaltí a Bělorusko',
    'v Pobaltí',
    'hrad',
    [-6, 4, 16, 6],
    'stred',
    ['elektro', 'leky'],
    'Lidé v lesích',
    'v lese někdo žije',
    'lesní tě znají',
    'daugavpils'
  ),
  K(
    'kavkaz',
    'Kavkaz',
    'na Kavkaze',
    'hory',
    [1, 11, 25, 14],
    'jih',
    ['caj', 'ropa'],
    'Pohostinnost',
    'host je svatý, zrada taky',
    'stůl máš prostřený',
    'kutaisi'
  ),
  K(
    'kazach',
    'Kazachstán',
    'v Kazachstánu',
    'raketa',
    [-13, 3, 23, 4],
    'poust',
    ['obili', 'uhli', 'kov'],
    'Step bez úkrytu',
    'vidí tě na kilometry',
    'step ti dá vodu',
    'karaganda'
  ),
  K(
    'asie',
    'Střední Asie',
    've Střední Asii',
    'mesita',
    [4, 17, 33, 17],
    'poust',
    ['bavlna', 'caj'],
    'Voda na příděl',
    'voda je dražší než chleba',
    'na bazaru tě znají',
    'samarkand'
  ),
  // Moskva je navíc: poslední v pořadí, ať se číslům ostatních krajů nic nestane. Nová hra tu nezačíná.
  K(
    'moskva',
    'Moskva',
    'v Moskvě',
    'metro',
    [-11, 1, 14, 3],
    'stred',
    ['leky', 'elektro'],
    'Město pod městem',
    'nahoře trosky a záření, dole teplo, světlo a pětníky',
    '',
    'moskva'
  )
];
export const KRAJ: Record<string, KrajD> = Object.fromEntries(KRAJE.map(k => [k.id, k]));
/** Celý Svaz je těchhle čtrnáct krajů. Moskva se do něj nepočítá nikde: ani v úkolech, ani v hodnostech, ani v součtech. */
export const KRAJE_SVAZU: KrajD[] = KRAJE.filter(k => k.id !== 'moskva');

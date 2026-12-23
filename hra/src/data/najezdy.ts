// POZOR, PROZRAZUJE: kdo chodí na dvůr. Každý druh chce něco jiného, jinak útočí a platí na něj něco jiného. Hráč to pozná ze stop.
export type Forma = 'zlodeji' | 'armada' | 'vorove' | 'smecka' | 'zhari' | 'tezky';
export interface Druh {
  id: Forma;
  cs: string;
  /** velký nápis při nájezdu */ kdo: string;
  ic: string;
  /** sestavy od nejslabší po nejsilnější */ foes: string[][];
  /** stopa, kterou nechají den předem */ stopa: string[];
  /** co umí */ umi: string;
  /** co na ně platí */ rada: string;
  /** od kolikátého nájezdu */ od: number;
  /** jak moc kulomety škodí */ kul: number;
}
const D = (
  id: Forma,
  cs: string,
  kdo: string,
  ic: string,
  od: number,
  kul: number,
  stopa: string[],
  umi: string,
  rada: string,
  foes: string[]
): Druh => ({ id, cs, kdo, ic, od, kul, stopa, umi, rada, foes: foes.map(f => f.split(' ')) });
export const DRUHY_NAJEZDU: Record<Forma, Druh> = {
  zlodeji: D(
    'zlodeji',
    'Zloději',
    'Přišli krást',
    'mask',
    0,
    1,
    ['Cizí stopy u skladu', 'Někdo si odšlapal cestu k plotu', 'U popelnic hořela svíčka'],
    'Rozbijí první stroj a berou ze skladu.',
    'zábrany kolem skladu',
    [
      'lupic lupic pes',
      'najemnik najemnice najemnik',
      'lupic maroder lupic',
      'maroder maroder lupic pes',
      'najemnik maroder domovnik',
      'gopnik rvac maroder lupic',
      'maroder ostraha rvac kulometcik'
    ]
  ),
  armada: D(
    'armada',
    'Vojáci',
    'Jdou po proudu',
    'armada',
    3,
    0.9,
    ['Přeštípnutý drát u plotu', 'Otisky bagančat v řadě', 'Někdo si kreslil tvoje sloupy'],
    'Nejdřív sloupy a zdroje, potom zbytek.',
    'zeď kolem zdrojů a druhý zdroj',
    ['vojak vojak lupic', 'vojak vojak snajpr', 'vojak vojak ostraha velitel', 'vojak snajpr kulometcik velitel']
  ),
  vorove: D(
    'vorove',
    'Vorové',
    'Chtějí svůj podíl',
    'vor',
    4,
    0.9,
    ['Někdo tu rozdává cigarety', 'Karta s pikovou desítkou ve dveřích', 'Tvůj hlídač má nové boty'],
    'Podplatí ti hlídače a vezmou to nejdražší.',
    'zaplatit, nebo mít hodně lidí',
    ['gopnik gopnik rvac', 'rvac gopnik paserak rvac', 'rvac paserak ostraha gopnik', 'paserak ostraha rvac kulometcik']
  ),
  smecka: D(
    'smecka',
    'Smečka',
    'Mají hlad',
    'wolf',
    0,
    1.15,
    ['Stopy tlap kolem popelnic', 'V noci někdo vyl. Blízko.', 'Psi od vedle dneska neštěkají'],
    'Jdou po jídle a po lidech. Strojů si nevšímají.',
    'plot bez mezer',
    ['pes pes pes', 'vlk vlk vlk', 'vlk vlk pes vlk', 'vlk vlk medved']
  ),
  zhari: D(
    'zhari',
    'Žháři',
    'Voní benzínem',
    'ohen',
    5,
    1,
    ['Na dvoře je cítit benzín', 'Prázdný kanystr za plotem', 'Někdo zkoušel sirky o zeď'],
    'Zapalují, na co dosáhnou. Oheň skáče dál.',
    'vodní dělo a mezery mezi stroji',
    ['lupic lupic maroder', 'maroder lupic maroder chemik', 'maroder chemik maroder rvac', 'chemik maroder ostraha chemik']
  ),
  tezky: D(
    'tezky',
    'Obrněná parta',
    'Země se třese',
    'tank',
    7,
    0.45,
    ['Země se slabě třese', 'Hluboké koleje, a ne od auta', 'Sousedi si balí kufry'],
    'Mají pancíř. Jdou rovnou po tvých zbraních.',
    'miny, vodní dělo a zeď',
    ['plechovy maroder maroder', 'plechovy kulometcik maroder ostraha', 'plechovy plechovy kulometcik ostraha']
  )
};
/** Co hoří: na dřevěné stroje a sklady oheň přeskakuje snáz. */
export const HORI = new Set([
  'sklad',
  'katr',
  'tkalcovna',
  'mlyn',
  'vez',
  'sklenik',
  'pekarna',
  'palirna',
  'rafinerie',
  'pole',
  'sloup',
  'vydej',
  'dilna'
]);
/** Co zajímá hladovou smečku. */
export const JIDLO_STROJE = new Set(['sklad', 'pekarna', 'konzervarna', 'sklenik', 'pole', 'mlyn']);

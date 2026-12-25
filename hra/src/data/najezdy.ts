// POZOR, PROZRAZUJE: tahy, kterými páni krajů chodí na domov. Každý jinak přijde, něco jiného chce a něco jiného na něj platí. Hráč to pozná ze stop a ze znamení.
import type { Sfx } from '../audio/audio';
/** Čím pán na hráče jde. */
export type Tah =
  | 'zvedove'
  | 'zhasinaci'
  | 'tisi'
  | 'smecka'
  | 'zhari'
  | 'vypinaci'
  | 'nakladak'
  | 'unosci'
  | 'zespoda'
  | 'mlha'
  | 'obrneni'
  | 'posel'
  | 'dav'
  | 'nikdo'
  | 'mraz'
  | 'host';
/** Co na dvoře dělají; „nic“ = nejde o rvačku, rozhodne se u dveří. */
export type Jak = 'kouka' | 'lampy' | 'podil' | 'jidlo' | 'ohen' | 'proud' | 'stroj' | 'clovek' | 'krade' | 'zbrane' | 'nic';
export interface TahD {
  id: Tah;
  cs: string;
  /** velký nápis, když jdou */ kdo: string;
  ic: string;
  jak: Jak;
  /** od kolikátého nájezdu */ od: number;
  /** smí i na domov, kde ještě nestojí tři stroje */ maly?: 1;
  /** jen v mrazu */ zima?: 1;
  /** kolik jich je proti obyčejnému nájezdu */ n: number;
  /** jak moc na ně platí kulomety a věže */ kul: number;
  /** sestavy od nejslabší po nejsilnější; část z nich nahradí pánovi lidé */ foes: string[][];
  /** stopa, kterou nechají přes den */ stopa: string[];
  /** co je vidět nebo slyšet, když dojdou */ zn: string;
  /** co chtějí */ chce: string;
  /** co na ně platí */ rada: string;
  /** světla v mlze těsně předtím: barva, kolik, jak se hýbou */ sv?: [string, number, 'plapola' | 'baterky' | 'oci' | 'auto' | 'pluje'];
  /** zvuk těsně předtím */ zvuk: Sfx;
}
const D = (
  id: Tah,
  cs: string,
  kdo: string,
  ic: string,
  jak: Jak,
  [od, n, kul]: [number, number, number],
  stopa: string[],
  zn: string,
  chce: string,
  rada: string,
  foes: string[],
  zvuk: Sfx,
  o: Partial<TahD> = {}
): TahD => ({ id, cs, kdo, ic, jak, od, n, kul, stopa, zn, chce, rada, zvuk, foes: foes.map(f => f.split(' ')), ...o });
export const TAHY: Record<Tah, TahD> = {
  zvedove: D(
    'zvedove',
    'Zvědové',
    'Někdo si tě počítá',
    'eye',
    'kouka',
    [0, 0.3, 0.9],
    ['Kolem dvora vede cizí pěšina', 'Na plotě visí cizí rukavice', 'Někdo si odkrokoval tvůj plot'],
    'Za plotem někdo stojí a počítá okna.',
    'vědět, co máš',
    'světlo',
    ['lupic lupic', 'maroder lupic', 'maroder maroder snajpr'],
    'kroky_snih',
    { maly: 1, sv: ['#ffd9a0', 2, 'baterky'] }
  ),
  zhasinaci: D(
    'zhasinaci',
    'Zhasínači',
    'Střílejí po lampách',
    'bulb',
    'lampy',
    [2, 0.75, 0.8],
    ['Krajní lampa má prostřelené sklo', 'Pod lampou leží střepy', 'U plotu leží nábojnice'],
    'Cink. Další lampa je pryč.',
    'tmu a pak sklad',
    'zhasnout sám a čekat potmě',
    ['lupic lupic snajpr', 'snajpr maroder lupic', 'snajpr maroder rvac maroder', 'snajpr ostraha snajpr rvac'],
    'sklo_lampy'
  ),
  tisi: D(
    'tisi',
    'Tiší',
    'Jsou uvnitř',
    'quiet',
    'podil',
    [1, 0.65, 0.55],
    ['Zámek skladu je čerstvě namazaný', 'Psovi od vedle někdo přinesl kost', 'V plotě chybí jedna laťka'],
    'Psi mlčí. A dveře skladu taky.',
    'to nejdražší',
    'hlídka, siréna a rámus',
    ['lupic lupic', 'lupic maroder lupic', 'maroder paserak lupic', 'paserak ostraha maroder paserak'],
    'dvere_vrz'
  ),
  smecka: D(
    'smecka',
    'Smečka',
    'Mají hlad',
    'wolf',
    'jidlo',
    [0, 1, 1.15],
    ['Stopy tlap kolem popelnic', 'V noci někdo vyl. Blízko.', 'Psi od vedle dneska neštěkají'],
    'Kolem plotu běhají oči.',
    'jídlo',
    'plot bez mezer, nebo maso za plotem',
    ['pes pes pes', 'vlk vlk vlk', 'vlk vlk pes vlk', 'vlk vlk medved'],
    'vyti',
    { sv: ['#cfe88a', 6, 'oci'] }
  ),
  zhari: D(
    'zhari',
    'Žháři',
    'Voní benzínem',
    'ohen',
    'ohen',
    [3, 0.9, 1],
    ['Na dvoře je cítit benzín', 'Prázdný kanystr za plotem', 'Někdo zkoušel sirky o zeď'],
    'Za plotem se rozsvěcejí pochodně.',
    'vidět to hořet',
    'voda po ruce a mezery mezi stroji',
    ['lupic lupic maroder', 'maroder lupic maroder chemik', 'maroder chemik maroder rvac', 'chemik maroder ostraha chemik'],
    'pochodne',
    { sv: ['#ff8a2a', 5, 'plapola'] }
  ),
  vypinaci: D(
    'vypinaci',
    'Vypínači',
    'Jdou po proudu',
    'reflektor',
    'proud',
    [3, 1, 0.9],
    ['Přeštípnutý drát u plotu', 'Otisky bagančat v řadě', 'Někdo si kreslil tvoje sloupy'],
    '„Deset minut. Pak vypneme my.“',
    'vypnutý proud',
    'zeď kolem zdrojů, nebo na noc zhasnout',
    ['vojak vojak lupic', 'vojak vojak snajpr', 'vojak vojak ostraha velitel', 'vojak snajpr kulometcik velitel'],
    'tlampac',
    { sv: ['#dfeaff', 3, 'baterky'] }
  ),
  nakladak: D(
    'nakladak',
    'Náklaďák',
    'Jedou si pro stroj',
    'truck',
    'stroj',
    [3, 0.8, 0.9],
    ['U plotu jsou široké koleje', 'Někdo si na stroj napsal křídou číslo', 'Na cestě leží cizí lano'],
    'Motor. Bez světel.',
    'jeden tvůj stroj',
    'zatarasená cesta',
    ['maroder lupic lupic', 'maroder rvac maroder', 'rvac maroder ostraha maroder', 'rvac ostraha kulometcik rvac'],
    'nakladak_potme',
    { sv: ['#6a5a48', 2, 'auto'] }
  ),
  unosci: D(
    'unosci',
    'Únosci',
    'Jdou si pro člověka',
    'person',
    'clovek',
    [4, 0.7, 0.9],
    ['Někdo se vyptával, kdo u tebe bydlí', 'Na dveřích je křídou cizí jméno', 'Cizí chlap chtěl znát vaše směny'],
    '„Stačí jeden. Vyberte si který.“',
    'jednoho z tvých lidí',
    'schovat lidi do sklepa',
    ['lupic maroder lupic', 'maroder rvac maroder', 'rvac maroder ostraha', 'ostraha rvac ostraha rvac'],
    'klepani'
  ),
  zespoda: D(
    'zespoda',
    'Zespoda',
    'Lezou ze země',
    'pick',
    'krade',
    [3, 0.75, 1],
    ['Z kanálu je slyšet klepání', 'Na dvoře se propadl kus země', 'Ze sklepa táhne'],
    'Klepání. Přímo pod dvorem.',
    'sklad, a plot je nezajímá',
    'zavalit šachtu',
    ['lupic lupic', 'maroder lupic lupic', 'maroder rvac maroder lupic', 'rvac maroder ostraha maroder'],
    'klepani_zem'
  ),
  mlha: D(
    'mlha',
    'Z mlhy',
    'Mlha mluví',
    'mlha',
    'krade',
    [1, 0.9, 0.45],
    ['Od vody táhne studená mlha', 'Venku je cítit bahno a nafta', 'Mlha dnes nechce spadnout'],
    'Mlha došla až k oknům. A mluví.',
    'sklad',
    'zvuk: zvon nebo siréna. Světlo ne',
    ['lupic lupic pes', 'maroder lupic lupic', 'maroder maroder rvac lupic', 'rvac maroder ostraha rvac'],
    'mlha_hlasy',
    { sv: ['#9fc8e8', 5, 'pluje'] }
  ),
  obrneni: D(
    'obrneni',
    'Obrnění',
    'Země se třese',
    'tank',
    'zbrane',
    [5, 0.8, 0.45],
    ['Země se slabě třese', 'Hluboké koleje, a ne od auta', 'Sousedi si balí kufry'],
    'Skleničky na stole cinkají.',
    'tvoje zbraně',
    'miny, vodní dělo a zeď',
    ['plechovy maroder maroder', 'plechovy kulometcik maroder ostraha', 'plechovy plechovy kulometcik ostraha'],
    'dunivy_krok',
    { sv: ['#ffcf90', 2, 'auto'] }
  ),
  posel: D(
    'posel',
    'Posel',
    'Bílý hadr na tyči',
    'flag',
    'nic',
    [0, 0, 1],
    ['Na plotě visí bílý hadr', 'Někdo nechal u vrat vizitku', 'Před domem stojí prázdná židle'],
    'Jeden člověk. V ruce bílý hadr.',
    'podíl',
    'zaplatit, usmlouvat, nebo hlídat',
    [],
    'klepani',
    { maly: 1, sv: ['#ffe9c0', 1, 'pluje'] }
  ),
  dav: D(
    'dav',
    'Dav',
    'Je jich plná ulice',
    'people',
    'nic',
    [2, 0, 1],
    ['Po silnici jdou lidé s peřinami', 'V dálce zhasla další vesnice', 'U popelnic nezbylo ani prkno'],
    'Pochodně. A pod nimi lidé, kterým je zima.',
    'teplo a jídlo',
    'nakrmit je, nebo s nimi mluvit',
    [],
    'dav',
    { sv: ['#ffa040', 12, 'plapola'] }
  ),
  nikdo: D(
    'nikdo',
    'Nikdo',
    'Nikdo',
    'ghost',
    'nic',
    [1, 0, 1],
    ['Na okně je otisk ruky. Zevnitř.', 'Telefon dvakrát zazvonil a nic', 'Kukačky se zastavily všechny naráz'],
    'Třikrát to zaklepalo. Za dveřmi nikdo není.',
    'tvůj strach',
    'spát. Jestli to jde',
    [],
    'klepani',
    { maly: 1 }
  ),
  mraz: D(
    'mraz',
    'Mráz',
    'Vzduch praská',
    'cold',
    'nic',
    [1, 0, 1],
    ['Ptáci dnes sedí na komínech', 'Teploměr klesá, i když je zataženo', 'Okna zamrzla zevnitř'],
    'Trubky praskají. Teploměr už nemá čísla.',
    'teplo',
    'přiložit, dokud je čím',
    [],
    'led_praska',
    { zima: 1, sv: ['#bfe4ff', 3, 'pluje'] }
  ),
  host: D(
    'host',
    'Host',
    'Stařec u dveří',
    'door',
    'nic',
    [0, 0, 1],
    ['Někdo se ve městě ptal na tvoje dveře', 'Na schodech stojí cizí hůl', 'Ulicí chodí starý pán a zdraví'],
    '„Dobrý večer. Pustíš mě ohřát?“',
    'poznat, kdo jsi',
    'pohostit ho',
    [],
    'klepani',
    { maly: 1 }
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
  'dilna',
  'koksovna',
  'cajovna'
]);
/** Co zajímá hladovou smečku. */
export const JIDLO_STROJE = new Set(['sklad', 'pekarna', 'konzervarna', 'sklenik', 'pole', 'mlyn']);

// Co má který kraj jen pro sebe a co to udělá doma. Jedna tabulka pro hru, vysvětlivky, první dny i zkoušku tools/test/kraje.ts.
// Pravidlo: bez cizí věci se dá žít (nahrada), s ní se doma něco viditelně změní (doma).
import type { Stavba } from './vyroba';
type N = [string, number][];
export interface Krajove {
  kraj: string;
  /** věc, která se jinde nekope, nevyrábí ani neprodává */ vec: string;
  /** uzel výzkumu, který otevře */ uzel: string;
  /** odkud tam je: do řádku „kde to vzít“ */ kde: string;
  /** co se změní doma, jednou větou */ doma: string;
  /** čím se to dá nahradit hůř: věc a pár slov */ nahrada: [string, string];
  /** co z ní vede dál: stroje a přestavby dvora */ stroje: Stavba[];
  /** kdo tu začíná: rozbitý stroj na dvoře a díly na jeho opravu */ vrak: Stavba;
  dil: N;
  /** co má v zásobách a co už umí */ start: N;
  umi: string[];
  /** a vrak auta před domem */ auto?: string;
}
const n = (s: string): N => s.split(' ').map(q => [q.split(':')[0], +(q.split(':')[1] || 1)] as [string, number]),
  K = (
    kraj: string,
    vec: string,
    kde: string,
    doma: string,
    nahrada: [string, string],
    stroje: string,
    o: [Stavba, string, string, string?, string?]
  ): Krajove => ({
    kraj,
    vec,
    uzel: 'k_' + kraj,
    kde,
    doma,
    nahrada,
    stroje: stroje.split(' ') as Stavba[],
    vrak: o[0],
    dil: n(o[1]),
    start: n(o[2]),
    umi: ['k_' + kraj, ...(o[3] ? o[3].split(' ') : [])],
    auto: o[4]
  });
export const KRAJOVE: Krajove[] = [
  K(
    'sever',
    'vorkut',
    'vorkutská halda',
    'topí se celou zimu a ve všech oknech je teplo',
    ['uhli', 'koksu je třetina a víc to dýmí'],
    'koksovna teplarna pec',
    ['koksovna', 'cihly:4 soucastky:2', 'vorkut:20']
  ),
  K('stred', 'hlaven', 'slévárny v Tule a okolí', 'kulomety a věže dostřelí dál', ['trubka', 'obyčejný kulomet dostřelí blíž'], 'kulomet vez', [
    'slevarna',
    'cihly:4 soucastky:2',
    'hlaven',
    'slevarna'
  ]),
  K(
    'povolzi',
    'podvozek',
    'automobilky na Volze',
    'před domem stojí vlastní náklaďák a vozíky uvezou trojnásobek',
    ['motor', 'auto z autoplacu je dražší'],
    'vozovna',
    ['dilna', 'ocel:2 prkna:2', 'podvozek pneu:4 kanystr:2', '', 'zil']
  ),
  K('ural', 'plat', 'velké slévárny', 'co je opancéřované, to noc přežije', ['panel', 'zeď vydrží míň a nejde na stroje'], 'kulomet vez vozovna', [
    'slevarna',
    'cihly:4 soucastky:2',
    'plat:2',
    'slevarna'
  ]),
  K(
    'zsibir',
    'surova',
    'vrty na Obu',
    'lampy a stroje jedou, ani když dojde uhlí',
    ['ropa', 'nafta se kupuje dráž a mazut z ní není'],
    'rafinerie pochoden teplarna',
    ['vrt', 'trubka soucastky:2', 'ropa:18 surova:10', 'vrt']
  ),
  K(
    'vsibir',
    'bauxit',
    'bauxitová halda',
    'hliník na křídla, stožáry a rakety je z vlastního',
    ['hlinik', 'z vraků letadel ho je málo'],
    'elektrolyza',
    ['elektrolyza', 'cu:2 soucastky:3', 'bauxit:20 hlinik:4']
  ),
  K('jakut', 'diamant', 'jakutská halda', 'dvoru nikdy nedojde, co kopat', ['krumpac', 'jinde se kope, jen co leží na haldě'], 'hlubina dilna', [
    'hlubina',
    'trubka soucastky:3',
    'diamant:2 vrtak:2'
  ]),
  K(
    'dalny',
    'lodnik',
    'zámořské přístavy',
    'na dvoře stojí barevné kontejnery a doma voní cizí káva',
    ['kava', 'cizí zboží po kouskách z tržiště'],
    'prekladiste sklad',
    ['prekladiste', 'ocel:2 soucastky:2', 'lodnik kava:2']
  ),
  K(
    'jih',
    'lista',
    'dílny mezi poli',
    'pole se sklízí samo a chleba je pro celý dům',
    ['kosa', 'pole bez kombajnu dá míň a vodu musíš vodit'],
    'kombajn',
    ['kombajn', 'soucastky:3', 'lista obili:12', 'pole']
  ),
  K('ukraj', 'letmotor', 'montáže letadel u Kyjeva', 'za domem stojí vlastní letadlo', ['motor', 'do letadla nestačí'], 'montaz', [
    'vetrnik',
    'prkna:4 soucastky:2',
    'letmotor',
    '',
    'an2'
  ]),
  K(
    'pobalti',
    'krystal',
    'elektrodílny kolem Rigy',
    'rádio slyší přes půl Svazu',
    ['elektronka', 'bez krystalu rádio doslechne blíž'],
    'stozar elektro montaz',
    ['stozar', 'drat:4 soucastky:2', 'krystal elektronka:4']
  ),
  K('kavkaz', 'sazenice', 'svahy Kavkazu', 'večer se sejde celý dům na čaj', ['bylinky', 'z bylin je jen slabý odvar'], 'cajovna sklenik', [
    'cajovna',
    'prkna:4 cihly:2',
    'sazenice:4 caj:6'
  ]),
  K('kazach', 'tryska', 'montáže u kosmodromu', 'víš tři dny dopředu, jaké přijde počasí', ['radio', 'předpověď jen na zítra'], 'rampa montaz', [
    'rampa',
    'ocel:2 soucastky:2',
    'tryska kanystr:3'
  ]),
  K(
    'asie',
    'dlbavlna',
    'bavlníková pole',
    'každý na ulici má teplý kabát a mráz nikoho nezažene',
    ['latka', 'vatník z obyčejné látky trvá dvakrát déle'],
    'tkalcovna',
    ['tkalcovna', 'prkna:4 soucastky:2', 'dlbavlna:16 latka:6', 'pole']
  )
];
export const KRAJOVA: Record<string, Krajove> = Object.fromEntries(KRAJOVE.map(k => [k.kraj, k]));
/** Věc → kraj, ze kterého jediného je. */
export const JEN_Z: Record<string, string> = Object.fromEntries(KRAJOVE.map(k => [k.vec, k.kraj]));
/** Smí se to v tom kraji najít, vyrobit nebo prodávat? Krajové věci jen doma. */
export const jenTady = (i: string, kraj: string) => !(i in JEN_Z) || JEN_Z[i] === kraj;
/** Co jde doma postavit od podvozku: kostra se založí z prvních dílů a stojí venku jako vrak, zbytek se do ní dodělá. */
export interface Dilo {
  t: string;
  /** uzel výzkumu, který k tomu stačí */ v: string;
  cs: string;
  /** z čeho se založí kostra */ kos: N;
  /** co ještě chybí, než se rozjede */ dil: N;
  /** co má na sobě od výroby */ up?: string[];
  p: string;
}
export const DILA: Dilo[] = [
  {
    t: 'zil',
    v: 'k_povolzi',
    cs: 'Náklaďák',
    kos: n('podvozek:2 ocel:10'),
    dil: n('motor pneu:6 aku soucastky:16 prkna:12'),
    p: 'Vlastní náklaďák od prvního šroubu.'
  },
  {
    t: 'obrneny',
    v: 'k_ural',
    cs: 'Obrněný vlak',
    kos: n('podvozek:3 ocel:30'),
    dil: n('plat:12 hlaven:2 motor:3 cihly:10'),
    p: 'Uralský plát, tulské hlavně, podvozky z Volhy. Takový nikdo nezastaví.'
  },
  {
    t: 'kolos',
    v: 'k_ural',
    cs: 'Kolos',
    kos: n('podvozek:6 ocel:80'),
    dil: n('plat:26 hlaven:4 motor:8 trafo:3 titan:16 kabel:40'),
    p: 'Dvě lokomotivy v jednom pancíři. Větší stroj po kolejích nejezdí.'
  },
  {
    t: 'an2',
    v: 'k_ukraj',
    cs: 'Letadlo',
    kos: n('letmotor ocel:8 prkna:10'),
    dil: n('hlinik:16 dlbavlna:24 krystal'),
    p: 'Motor z Ukrajiny, hliník ze Sibiře, plátno z jihu a krystal od Baltu. Letí rovnou, kam chceš.'
  }
];
export const DILO: Record<string, Dilo> = Object.fromEntries(DILA.map(d => [d.t, d]));

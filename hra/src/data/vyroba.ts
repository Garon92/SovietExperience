// Výroba na dvoře: co jde postavit, co to žere, co z toho leze a kolik proudu to chce.
// Čas t je v sekundách dvora: na dvoře běží sekunda jako sekunda, jinde je minuta hry jedna sekunda dvora.
// Patra: suroviny → díly → výrobky → výkresy a moduly → raketa. Každý recept zhodnotí suroviny aspoň o třetinu, čím vyšší patro, tím víc za minutu.
import type { StrojKind } from '../world/stroje';
export type Stavba = StrojKind | 'pas' | 'pas2' | 'pas3' | 'podchod' | 'potrubi';
type N = [string, number][];
export interface Rec {
  in: N;
  out: string;
  n: number;
  t: number;
  /** jen u téhle haldy */ h?: StrojKind;
  /** jen v těchhle krajích */ kr?: string[];
  /** co se musí nejdřív vyzkoumat */ v?: string;
  /** vedlejší produkt: teče z toho samo a musí to mít kam. Vždycky tekuté */ b?: [string, number];
  /** jednou při přepnutí: sazenice se do záhonu zasadí */ z?: N;
}
export type Skupina = 'vyroba' | 'dily' | 'veda' | 'jidlo' | 'proud' | 'pasy' | 'obrana';
export interface Def {
  cs: string;
  ic: string;
  cat: Skupina;
  cost: N;
  hp: number;
  /** záporné = zdroj */ kw?: number;
  recs?: Rec[];
  /** pár slov, k čemu to je */ h: string;
  solid: boolean;
  low?: boolean;
  /** co se musí nejdřív vyzkoumat */ v?: string;
  /** do čeho mrzne: pod tolika stupni se může zaseknout */ mraz?: number;
  /** kolik z něj jde kouře, když jede */ kour?: number;
}
/** 'srot:2 uhli' → [['srot', 2], ['uhli', 1]] */
const c = (s: string): N => (s ? s.split(' ').map(q => [q.split(':')[0], +(q.split(':')[1] || 1)] as [string, number]) : []);
const R = (i: string, out: string, n: number, t: number, o: Partial<Rec> = {}): Rec => ({ in: c(i), out, n, t, ...o });
const D = (cat: Skupina, cs: string, ic: string, cost: string, hp: number, h: string, o: Partial<Def> = {}): Def => ({
  cs,
  ic,
  cat,
  cost: c(cost),
  hp,
  h,
  solid: true,
  ...o
});
const SOLNE = ['jih', 'ukraj', 'kazach', 'asie'],
  ZRNO = ['jih', 'ukraj', 'kazach', 'povolzi', 'stred', 'moskva', 'ural', 'zsibir', 'pobalti'];
/** Výkresy: barvy, kterými se platí výzkum. Písmeno v ceně uzlu → věc. */
export const BARVY: Record<string, string> = { c: 'v_cerv', z: 'v_zel', m: 'v_modr', k: 'v_cern', l: 'v_zlat', h: 'v_hvez' };
export const VYKRESY = Object.values(BARVY);
/** Kolik výkresů jedné barvy se do ústavu vejde. */ export const USTAV_MAX = 8;
export const STAVBY: Partial<Record<Stavba, Def>> = {
  // ——— suroviny ———
  rypadlo: D('vyroba', 'Rypadlo', 'bagr', 'srot:8 soucastky:2', 90, 'kope z haldy, stojí hned u ní', {
    kw: 10,
    recs: [
      R('', 'uhli', 1, 1.8, { h: 'halda_uhli' }),
      R('', 'srot', 1, 1.5, { h: 'halda_srot' }),
      R('', 'cihly', 1, 2.2, { h: 'halda_ruina' }),
      R('', 'prkna', 1, 2.6, { h: 'halda_ruina' }),
      R('', 'ruda', 1, 1.7, { h: 'halda_med' }),
      R('', 'drevo', 1, 2, { h: 'halda_polom' }),
      R('', 'vorkut', 1, 2.4, { h: 'halda_vorkut' }),
      R('', 'uhli', 1, 1.8, { h: 'halda_vorkut' }),
      R('', 'bauxit', 1, 1.5, { h: 'halda_bauxit' }),
      R('', 'diamant', 1, 40, { h: 'halda_diamant' }),
      R('', 'pisek', 1, 1.6, { h: 'halda_diamant' }),
      R('', 'hlinik', 1, 7, { h: 'halda_letadla' }),
      R('', 'titan', 1, 28, { h: 'halda_letadla' }),
      R('', 'pisek', 1, 1.9, { h: 'halda_ruina' })
    ]
  }),
  pec: D('vyroba', 'Pec', 'pec', 'cihly:8 srot:4', 140, 'taví ocel, sklo a měď', {
    kour: 3,
    recs: [
      R('srot:2 uhli', 'ocel', 1, 4),
      R('pisek:2 uhli', 'sklo', 3, 5),
      R('ruda:2 uhli', 'cu', 1, 3.2),
      R('srot:3 uhli', 'cu', 1, 6),
      R('srot:3 koks', 'ocel', 3, 7.2, { v: 'k_sever' })
    ]
  }),
  vrt: D('vyroba', 'Vrt', 'fuel', 'trubka:4 ocel:6 soucastky:6', 120, 'vodu ze země kdekoliv. Na jihu i sůl, v západní Sibiři i ropu', {
    kw: 20,
    v: 'vrt',
    mraz: -25,
    recs: [R('', 'surova', 1, 1.6, { kr: ['zsibir'] }), R('', 'sul', 1, 3.4, { kr: SOLNE }), R('', 'voda', 1, 2.6)]
  }),
  katr: D('vyroba', 'Katr', 'saw', 'srot:14 soucastky:4', 100, 'z klád řeže prkna a papír', {
    kw: 12,
    v: 'katr',
    recs: [R('drevo:2', 'prkna', 3, 3.6), R('drevo:2 voda', 'papir', 4, 5), R('prkna:2 voda', 'papir', 4, 5)]
  }),
  slevarna: D('dily', 'Slévárna', 'anvil', 'cihly:16 ocel:10', 150, 'trubky, ložiska a kolejnice', {
    kw: 20,
    kour: 4,
    v: 'slevarna',
    recs: [
      R('ocel:2', 'trubka', 2, 5),
      R('ocel soucastky uhli', 'lozisko', 2, 7),
      R('ocel:5 uhli:2', 'kolej', 2, 11),
      R('ocel:5 uhli:3', 'plat', 1, 24, { kr: ['ural'] }),
      R('ocel:3 trubka', 'hlaven', 1, 18, { kr: ['stred'] })
    ]
  }),
  koksovna: D('vyroba', 'Koksovna', 'koks', 'cihly:24 ocel:8 soucastky:4', 170, 'z uhlí koks. Dehet z ní musí mít kam téct', {
    kour: 9,
    v: 'k_sever',
    recs: [R('vorkut:3', 'koks', 3, 7.2, { b: ['dehet', 2] }), R('uhli:3', 'koks', 1, 6, { b: ['dehet', 1] })]
  }),
  elektrolyza: D('vyroba', 'Elektrolýza', 'hlinik', 'ocel:20 cu:12 cihly:16 drat:10', 180, 'z bauxitu hliník. Bez proudu lázeň ztuhne', {
    kw: 150,
    kour: 2,
    v: 'k_vsibir',
    recs: [R('bauxit:4 koks', 'hlinik', 2, 6), R('bauxit:3 uhli', 'hlinik', 1, 5)]
  }),
  hlubina: D('vyroba', 'Hlubinný vrt', 'vrtak', 'ocel:24 motor trubka:10 vrtak:2', 200, 'kope kdekoliv a bez haldy, jen žere korunky', {
    kw: 85,
    kour: 1,
    v: 'k_jakut',
    recs: [R('vrtak', 'ruda', 24, 24), R('vrtak', 'uhli', 24, 24), R('vrtak', 'titan', 2, 36), R('vrtak', 'sul', 13, 24)]
  }),
  // ——— díly ———
  dilna: D('dily', 'Dílna', 'gears', 'ocel:6 prkna:4', 110, 'z oceli součástky, hřebíky, drát', {
    kw: 15,
    recs: [
      R('ocel', 'soucastky', 2, 4),
      R('ocel', 'hrebiky', 4, 2.6),
      R('ocel', 'drat', 3, 2.6),
      R('ocel:4 soucastky:2', 'lista', 1, 16, { kr: ['jih'] }),
      R('diamant ocel:2 soucastky', 'vrtak', 4, 12, { v: 'k_jakut' }),
      // diamantovým prachem se kuličky brousí po desítkách: z jednoho kamene ložiska na celý vlak
      R('diamant ocel:6', 'lozisko', 14, 18, { v: 'k_jakut' })
    ]
  }),
  elektro: D('dily', 'Elektrodílna', 'bulb', 'ocel:6 soucastky:6 drat:4', 90, 'žárovky, elektronky, plošné spoje', {
    kw: 20,
    v: 'elektro',
    recs: [
      R('drat sklo', 'zarovka', 2, 6.5),
      R('drat:2 sklo:2', 'elektronka', 2, 5),
      R('uhli drat', 'baterie', 2, 6),
      R('bakelit cu drat', 'spoj', 1, 6, { v: 'spoje' }),
      R('pisek:8 drat:2 civka', 'krystal', 1, 18, { kr: ['pobalti'] })
    ]
  }),
  tkalcovna: D('dily', 'Tkalcovna', 'needle', 'prkna:12 soucastky:6', 90, 'látka, lana, džíny a zimníky', {
    kw: 12,
    v: 'tkalcovna',
    recs: [
      R('bavlna:2', 'latka', 4, 5),
      R('latka:2', 'lano', 2, 5),
      R('latka:4 barva:2', 'dziny', 1, 16),
      R('latka:4', 'vatnik', 1, 12),
      R('dlbavlna:3', 'kabat', 1, 6, { v: 'k_asie' })
    ]
  }),
  betonarka: D('dily', 'Betonárka', 'wall', 'ocel:10 soucastky:4', 130, 'cement a panely na velké stavby', {
    kw: 18,
    v: 'beton',
    mraz: -18,
    kour: 2,
    recs: [R('cihly:2 uhli', 'cement', 3, 5), R('cement:3 ocel voda', 'panel', 1, 9)]
  }),
  rafinerie: D(
    'dily',
    'Rafinerie',
    'retort',
    'ocel:16 trubka:8 cihly:10',
    160,
    'z nafty benzín, guma, bakelit a barva. Naftu z ropy umí v západní Sibiři',
    {
      kw: 25,
      v: 'rafinerie',
      mraz: -30,
      kour: 8,
      recs: [
        R('ropa:3', 'kanystr', 1, 6),
        R('ropa:2', 'guma', 2, 4.5),
        R('ropa:2', 'bakelit', 2, 4),
        R('ropa uhli', 'barva', 2, 6),
        R('guma:2', 'pneu', 1, 6),
        R('surova:5', 'ropa', 4, 4, { b: ['mazut', 2], v: 'k_zsibir' }),
        R('surova:3', 'guma', 3, 4.8, { b: ['mazut', 1], v: 'k_zsibir' }),
        R('surova:3', 'bakelit', 3, 4.8, { b: ['mazut', 1], v: 'k_zsibir' }),
        R('mazut:2', 'bakelit', 1, 4, { v: 'k_zsibir' }),
        R('dehet:3', 'guma', 2, 10.8, { v: 'k_sever' }),
        R('dehet:3', 'barva', 2, 10.8, { v: 'k_sever' })
      ]
    }
  ),
  kabelovna: D('dily', 'Kabelovna', 'wire', 'ocel:10 soucastky:10 lozisko:2', 110, 'kabely a cívky z mědi', {
    kw: 20,
    v: 'kabelovna',
    recs: [R('cu guma', 'kabel', 2, 7), R('cu bakelit', 'civka', 2, 7)]
  }),
  montaz: D('dily', 'Montážní hala', 'chip', 'ocel:24 lozisko:6 kabel:4 prkna:10', 170, 'motory, rádia, moduly, díly rakety', {
    kw: 40,
    v: 'montaz',
    recs: [
      R('elektronka:2 bakelit drat', 'radio', 2, 7),
      R('kabel ocel', 'aku', 1, 5),
      R('elektronka:2 civka', 'vysilacka', 1, 8),
      R('lozisko:2 trubka cu ocel', 'motor', 1, 16),
      R('elektronka:4 sklo:2 civka:2', 'televizor', 1, 14),
      R('civka:4 ocel:3', 'trafo', 1, 15),
      R('titan:2 lozisko:4 trubka:4', 'turbina', 1, 40),
      R('spoj:2 civka', 'm_tempo', 1, 14, { v: 'moduly' }),
      R('spoj:2 aku', 'm_uspora', 1, 14, { v: 'moduly' }),
      R('spoj:3 lozisko:2', 'm_vytezek', 1, 18, { v: 'moduly' }),
      R('lozisko:3 ocel:8 trubka:2', 'podvozek', 1, 40, { kr: ['povolzi'] }),
      R('motor lozisko:4 trubka:3', 'letmotor', 1, 40, { kr: ['ukraj'] }),
      R('titan ocel:4 trubka:2', 'tryska', 1, 40, { kr: ['kazach'] }),
      R('letmotor trubka:2', 'turbina', 1, 20, { v: 'k_ukraj' }),
      R('krystal elektronka:2 bakelit', 'vysilacka', 3, 14, { v: 'k_pobalti' }),
      R('hlinik:4 tryska spoj:2 trubka', 'dil_rak', 1, 40, { v: 'raketa' }),
      R('hlinik:8 krystal:2 spoj:8 aku:2', 'druzice', 1, 90, { v: 'raketa' })
    ]
  }),
  // ——— výzkum ———
  kreslirna: D('veda', 'Kreslírna', 'rys', 'prkna:12 ocel:4 soucastky:4', 90, 'z dílů a nápadů kreslí výkresy', {
    kw: 10,
    recs: [
      R('soucastky drat', 'v_cerv', 1, 5),
      R('zarovka trubka', 'v_zel', 1, 6, { v: 'slevarna' }),
      R('lozisko elektronka bakelit', 'v_modr', 1, 9, { v: 'rafinerie' }),
      R('naboje762 panel', 'v_cern', 2, 10, { v: 'municka' }),
      R('motor spoj:2 kabel:2', 'v_zlat', 2, 20, { v: 'spoje' })
    ]
  }),
  ustav: D('veda', 'Ústav', 'vyzkum', 'prkna:10 soucastky:6 drat:6', 100, 'z výkresů dělá výzkum. Čím víc, tím rychleji', { kw: 15 }),
  velin: D('veda', 'Velín', 'velin', 'ocel:12 civka:6 drat:10 zarovka:6', 120, 'rozsvěcí signály, na které čekají stroje', { kw: 6, v: 'velin' }),
  stozar: D('veda', 'Stožár', 'krystal', 'krystal:2 ocel:20 kabel:3 cihly:8', 130, 'stanice i volání slyšíš přes půl Svazu', {
    kw: 30,
    v: 'k_pobalti'
  }),
  rampa: D('veda', 'Rampa', 'tryska', 'tryska ocel:20 cihly:16 kabel', 170, 'jednou denně vystřelí sondu: nebe se vyjasní a víš, co přijde', {
    kw: 10,
    v: 'k_kazach',
    recs: [R('kanystr:2 srot:4 sklo', '', 0, 60)]
  }),
  rozhlas: D('veda', 'Rozhlas', 'rozhlas', 'ocel:12 spoj:6 civka:6 kabel:4', 80, 'budovatelské písně zrychlí stroje kolem', { kw: 40, v: 'rozhlas' }),
  // ——— jídlo ———
  tavic: D('jidlo', 'Tavič sněhu', 'water', 'ocel:3 cihly:4', 90, 'uhlí a sníh mění na vodu. Bez sněhu stojí', {
    kour: 1,
    recs: [R('uhli', 'voda', 2, 7)]
  }),
  sklenik: D('jidlo', 'Skleník', 'plant', 'ocel:4 prkna:6 zarovka', 60, 'zelenina po celý rok, i v zimě', {
    kw: 10,
    recs: [
      R('voda', 'brambory', 2, 11),
      R('voda', 'cibule', 4, 11),
      // jinde než na jihu a na západě řepa na poli neroste, a bez ní by nebyl cukr
      R('voda', 'repa', 3, 12),
      R('voda', 'bylinky', 2, 13),
      R('voda sul', 'okurky', 3, 14),
      R('voda:2', 'caj', 2, 12, { v: 'k_kavkaz', z: c('sazenice') }),
      R('voda:3', 'vino', 1, 24, { v: 'k_kavkaz', z: c('sazenice') })
    ]
  }),
  pole: D('jidlo', 'Pole', 'obili', 'srot:6 prkna:6', 60, 'roste na něm, co dá kraj. V zimě nic', {
    solid: false,
    v: 'pole',
    recs: [
      R('voda', 'obili', 4, 11, { kr: ZRNO }),
      R('voda:2', 'bavlna', 5, 14, { kr: ['asie'] }),
      R('voda:2', 'dlbavlna', 4, 14, { kr: ['asie'] }),
      R('voda:2', 'caj', 2, 12, { kr: ['kavkaz'] }),
      R('voda:2', 'sazenice', 1, 30, { kr: ['kavkaz'] }),
      R('voda', 'repa', 4, 11, { kr: ['ukraj', 'povolzi', 'stred', 'moskva', 'pobalti'] }),
      R('voda', 'brambory', 3, 11)
    ]
  }),
  mlyn: D('jidlo', 'Mlýn', 'mill', 'prkna:12 soucastky:4 cihly:6', 110, 'ze zrna mouka', { kw: 10, v: 'mlyn', recs: [R('obili:3', 'mouka', 4, 6)] }),
  pekarna: D('jidlo', 'Pekárna', 'chleb', 'cihly:10 ocel:2', 110, 'chléb pro celý dům', {
    v: 'pekarna',
    recs: [R('brambory:2 voda', 'chleb', 4, 9), R('mouka:2 voda', 'chleb', 4, 8), R('chleb:3', 'suchary', 5, 8)]
  }),
  konzervarna: D('jidlo', 'Konzervárna', 'can', 'ocel:10 soucastky:6 trubka:2', 110, 'co se jinak zkazí, zavře do plechu', {
    kw: 15,
    v: 'konzervarna',
    recs: [R('maso:2 srot', 'tusonka', 3, 10), R('ryba:2 sul', 'sproty', 4, 8), R('repa:4 voda', 'cukr', 4, 9), R('repa:2 cukr voda', 'kompot', 4, 8)]
  }),
  palirna: D('jidlo', 'Palírna', 'fire', 'ocel:8 soucastky:4', 90, 'vodka: nejlepší měna', {
    kw: 5,
    kour: 2,
    v: 'palirna',
    recs: [R('brambory:2 voda', 'vodka', 2, 12), R('obili:3 voda', 'vodka', 2, 12)]
  }),
  kombajn: D('jidlo', 'Kombajn', 'lista', 'lista srot:20 ocel:6 soucastky:8', 160, 'pole kolem zaleje i sklidí sám a dají víc', {
    kw: 10,
    v: 'k_jih'
  }),
  cajovna: D('jidlo', 'Čajovna', 'samovar', 'sazenice prkna:16 cihly:6 ocel:2', 110, 'večer se u ní sejde celý dům', {
    v: 'k_kavkaz',
    recs: [R('caj', '', 0, 90), R('vino', '', 0, 180), R('bylinky', '', 0, 60)]
  }),
  // ——— proud ———
  kotel: D('proud', 'Kotel', 'kotel', 'cihly:6 ocel:4 soucastky:2', 160, 'z uhlí nebo dřeva dělá proud', {
    kw: -60,
    kour: 5,
    recs: [R('uhli', '', 0, 9), R('drevo', '', 0, 6), R('vorkut', '', 0, 18)]
  }),
  vetrnik: D('proud', 'Větrník', 'vitr', 'prkna:16 ocel:4 soucastky:6 drat:4', 90, 'zadarmo, když fouká', { kw: -35, v: 'vetrnik' }),
  agregat: D('proud', 'Agregát', 'agregat', 'ocel:10 soucastky:10 trubka:4', 110, 'silný, ale pije naftu. Mráz ho dusí', {
    kw: -90,
    v: 'agregat',
    mraz: -28,
    kour: 5,
    recs: [R('ropa', '', 0, 8), R('kanystr', '', 0, 48), R('surova', '', 0, 5)]
  }),
  teplarna: D('proud', 'Teplárna', 'teplo', 'cihly:20 ocel:16 trubka:8', 200, 'proud a teplo do všech oken. V mrazu žere víc', {
    kw: -120,
    v: 'k_sever',
    kour: 8,
    recs: [R('vorkut', '', 0, 10), R('uhli', '', 0, 4.5), R('mazut', '', 0, 5), R('dehet', '', 0, 5), R('drevo', '', 0, 3)]
  }),
  turbo: D('proud', 'Turbogenerátor', 'turbina', 'turbina trafo ocel:24 panel:4', 220, 'jako sedm kotlů, ale žere jen za pět', {
    kw: -420,
    v: 'turbo',
    kour: 14,
    recs: [R('uhli', '', 0, 1.8), R('ropa', '', 0, 2.2), R('mazut', '', 0, 1.9), R('uran', '', 0, 3360)]
  }),
  vodni: D('proud', 'Vodní kolo', 'vodnik', 'prkna:24 lozisko:2 soucastky:6', 120, 'stojí u vody. Pod ledem spí', { kw: -50, v: 'vodni' }),
  akumulator: D('proud', 'Akumulátor', 'battery', 'aku:2 drat:4 srot:6', 70, 'schová přebytek na horší chvíli', { kw: -60, v: 'akumulator' }),
  sloup: D('proud', 'Sloup', 'sloup', 'prkna:2 drat', 50, 'natáhne proud, třeba i k druhému dvoru, a svítí'),
  pochoden: D('proud', 'Pochodeň', 'pochoden', 'trubka:6 ocel:4', 90, 'spálí tekutý přebytek, ať stroje nestojí. Je ji vidět daleko', {
    kour: 12,
    v: 'k_zsibir'
  }),
  // ——— pásy ———
  pas: { cs: 'Pás', ic: 'pas', cat: 'pasy', cost: [['srot', 1]], hp: 1, h: 'táhni myší, kudy má vést', solid: false },
  pas2: D('pasy', 'Rychlý pás', 'pas', 'srot soucastky', 1, 'uveze dvakrát tolik. Jde natáhnout přes starý', { solid: false, v: 'pasy2' }),
  pas3: D('pasy', 'Expresní pás', 'pas', 'ocel lozisko', 1, 'uveze třikrát tolik', { solid: false, v: 'pasy3' }),
  podchod: D('pasy', 'Podchod', 'podchod', 'srot:4 soucastky', 1, 'pás projede pod zemí. Táhni rovně', { solid: false, v: 'podchod' }),
  potrubi: D('pasy', 'Potrubí', 'potrubi', 'srot:2', 1, 'co je tekuté, teče samo, i pod pásem', { solid: false, v: 'potrubi' }),
  sklad: D('pasy', 'Sklad', 'sklad', 'prkna:4 srot:2', 120, 'co přijede, máš doma v zásobách'),
  vyhybka: D('pasy', 'Výhybka', 'vyhybka', 'srot:3 soucastky', 40, 'rozdělí pás, umí i třídit', { low: true }),
  vydej: D('pasy', 'Výdej', 'crate', 'prkna:2 srot:3', 60, 'dává věci ze zásob na pás; když je jich málo, výdeje se střídají', { low: true }),
  opravna: D('pasy', 'Údržba', 'oprava', 'ocel:10 soucastky:10 lozisko:2', 110, 'sama opravuje stroje kolem, chce součástky', { v: 'udrzba', kw: 8 }),
  vozovna: D('pasy', 'Vozovna', 'vozik', 'ocel:16 motor aku:2 prkna:10', 130, 'vozíky dovezou, co strojům kolem chybí', { v: 'vozovna', kw: 10 }),
  prekladiste: D('pasy', 'Překladiště', 'lodnik', 'lodnik ocel:16 prkna:12 lozisko:4', 180, 'auta z tras vyloží rovnou na pás. Otevírá kontejnery', {
    kw: 15,
    v: 'k_dalny',
    recs: [
      R('', 'lodnik', 1, 240, { kr: ['dalny'] }),
      R('lodnik', 'kava', 9, 30),
      R('lodnik', 'cip', 5, 30),
      R('lodnik', 'pneu', 9, 30),
      R('lodnik', 'ryze', 26, 30)
    ]
  }),
  // ——— obrana ———
  plot: D('obrana', 'Zábrana', 'drat', 'prkna hrebiky', 70, 'ty projdeš, oni ne', { low: true }),
  zed: D('obrana', 'Betonová zeď', 'wall', 'panel', 420, 'vydrží šestkrát víc než zábrana', { v: 'beton', low: true }),
  kulomet: D('obrana', 'Kulomet', 'kulomet', 'ocel:8 soucastky:6', 130, 'střílí sám, chce náboje', { low: true }),
  municka: D('obrana', 'Muniční dílna', 'ammo', 'ocel:8 soucastky:4', 110, 'náboje pro kulomety i pro tebe', {
    kw: 15,
    v: 'municka',
    recs: [R('ocel uhli', 'naboje9', 1, 5), R('ocel uhli', 'naboje762', 1, 6), R('ocel uhli', 'naboje12', 1, 4.5)]
  }),
  reflektor: D('obrana', 'Reflektor', 'reflektor', 'ocel:3 zarovka:2 drat:2', 50, 'kulomety kolem vidí dál', { kw: 5, v: 'reflektor' }),
  vez: D('obrana', 'Strážní věž', 'vez', 'prkna:16 hrebiky:8 ocel:2', 130, 'hlídač z ní střílí daleko', { v: 'vez' }),
  delo: D('obrana', 'Vodní dělo', 'water', 'trubka:4 soucastky:6 ocel:4', 110, 'v mrazu z nich dělá rampouchy', { kw: 12, v: 'delo', low: true }),
  sirena: D('obrana', 'Siréna', 'sirena', 'ocel:4 civka drat:4', 60, 'ví o nich dřív a bere jim odvahu', { kw: 3, v: 'sirena' })
};
export const PORADI: Stavba[] = [
  ...(['rypadlo', 'pec', 'katr', 'vrt', 'koksovna', 'elektrolyza', 'hlubina'] as Stavba[]),
  ...(['dilna', 'elektro', 'slevarna', 'betonarka', 'tkalcovna', 'rafinerie', 'kabelovna', 'montaz'] as Stavba[]),
  ...(['kreslirna', 'ustav', 'velin', 'rozhlas', 'stozar', 'rampa'] as Stavba[]),
  ...(['tavic', 'sklenik', 'pekarna', 'palirna', 'pole', 'mlyn', 'konzervarna', 'kombajn', 'cajovna'] as Stavba[]),
  ...(['kotel', 'sloup', 'vetrnik', 'vodni', 'agregat', 'akumulator', 'teplarna', 'turbo', 'pochoden'] as Stavba[]),
  ...(['pas', 'pas2', 'pas3', 'podchod', 'vyhybka', 'sklad', 'vydej', 'potrubi', 'opravna', 'vozovna', 'prekladiste'] as Stavba[]),
  ...(['plot', 'kulomet', 'municka', 'reflektor', 'zed', 'vez', 'sirena', 'delo'] as Stavba[])
];
export const KATEG: [Skupina, string, string][] = [
  ['vyroba', 'Suroviny', 'pick'],
  ['dily', 'Výroba', 'gears'],
  ['veda', 'Věda', 'rys'],
  ['pasy', 'Doprava', 'pas'],
  ['proud', 'Proud', 'bolt'],
  ['obrana', 'Obrana', 'shield'],
  ['jidlo', 'Jídlo', 'food']
];
/** Rychlost pásu (dlaždic za sekundu), nejmenší rozestup věcí, dosah sloupu ke sloupu a ke strojům, výkon bez proudu. */
export const V = 1.9,
  GAP = 0.36,
  DRAT = 8.6,
  DOSAH = 5.2,
  RUCNE = 0.5;
/** Do kulometu: jedna krabička = tolik ran. */ export const NABOJE: Record<string, number> = { naboje9: 6, naboje762: 5, naboje12: 4 };
export const KULOMET = { dost: 9, dmg: [7, 13] as [number, number], cad: 0.55, max: 36 };
export const VEZ = { dost: 13, dmg: [11, 19] as [number, number], cad: 1.5 };
export const DELO = { dost: 7.5, cad: 0.9 };
/** Akumulátor: kolik kW·s se do něj vejde. */ export const AKU = 5400;
/** Stupně stroje: rychlost, spotřeba, cena, co se musí vyzkoumat. */
export const STUPNE: { k: number; kw: number; cena: N; v: string; cs: string }[] = [
  { k: 1, kw: 1, cena: [], v: '', cs: '' },
  { k: 1.4, kw: 1.2, cena: c('lozisko:2 soucastky:4'), v: 'mazani', cs: 'Mazaný' },
  { k: 2, kw: 1.5, cena: c('kabel:2 spoj:2'), v: 'automaty', cs: 'Automat' }
];
// ——— přestavby: krajová věc se přidělá na stroj, který už stojí ———
export type PrestId = 'hl' | 'pl' | 'pv' | 'ko';
export interface Prestavba {
  id: PrestId;
  cs: string;
  /** věc, kterou to spolkne */ i: string;
  /** na co jde; prázdné = na všechno, co má co ztratit */ na: Stavba[];
  v: string;
  /** kolikrát */ max: number;
  t: string;
}
export const PRESTAVBY: Prestavba[] = [
  { id: 'hl', cs: 'Tulská hlaveň', i: 'hlaven', na: ['kulomet', 'vez'], v: 'k_stred', max: 1, t: 'dostřelí o třetinu dál a bere o třetinu víc' },
  { id: 'pl', cs: 'Uralský plát', i: 'plat', na: [], v: 'k_ural', max: 1, t: 'vydrží dvaapůlkrát víc' },
  { id: 'pv', cs: 'Velké podvozky', i: 'podvozek', na: ['vozovna'], v: 'k_povolzi', max: 1, t: 'každý vozík uveze třikrát tolik' },
  { id: 'ko', cs: 'Kontejner navrch', i: 'lodnik', na: ['sklad'], v: 'k_dalny', max: 2, t: 'do skladu se vejde o 180 kusů víc' }
];
/** Kam plát nejde: pás ho neunese a zdi a pole ho nepotřebují. */
const BEZ_PLATU = ['plot', 'zed', 'pole', 'sloup', 'vyhybka', 'vydej', 'potrubi', 'podchod', 'pas', 'pas2', 'pas3'];
export const jdePrestavet = (p: Prestavba, k: string) => (p.na.length ? p.na.includes(k as Stavba) : !BEZ_PLATU.includes(k));
/** Co přestavba dělá v číslech. */
/** Kulomet a věž i s přestavbou: s tulskou hlavní dostřelí dál a bolí víc. */
export const zbranV = (m?: { pr?: { hl?: number } }) => (m?.pr?.hl ? HLAVEN : { dost: 1, dmg: 1 });
export const HLAVEN = { dost: 1.34, dmg: 1.34 },
  PLAT = 2.5,
  VOZIK3 = 3,
  KONTEJNER = 180;
/** Naplno: o kolik rychleji, kolikrát víc kouře, kolikrát častěji se to pokazí a o kolik víc to spálí. */
export const NAPLNO = { t: 1.35, kour: 3, porucha: 2.5, pal: 1.15 };
/** Kdo to umí hnát naplno: všechno, co kouří. */
export const jdeNaplno = (k: string) => !!STAVBY[k as Stavba]?.kour && k !== 'pochoden' && k !== 'tavic';
/** Teplárna: kolik hřeje i bez odběru proudu a o kolik víc sní za každých deset stupňů mrazu. */
export const TEPLARNA = { min: 0.35, mraz: 0.25 };
/** Elektrolýza: pod tímhle proudem lázeň tuhne a za tolik vteřin je várka pryč. */
export const LAZEN = { sat: 0.6, s: 12 };
/** Kombajn: dosah, o kolik rychleji pole rostou, kolik naveze za vteřinu a kolik unese. */
export const KOMBAJN = { r: 12, t: 1.5, s: 3, n: 40 };
/** Kdo se dá vylepšit: všechno, co vyrábí, a obrana. */
export const jdeLep = (k: string) => !!STAVBY[k as Stavba]?.recs?.some(r => r.out) || ['kulomet', 'delo', 'vetrnik', 'ustav'].includes(k);
// ——— haly v domech ———
export const HALA = { patro: c('panel ocel:6 drat:4 trubka:2'), max: 6, kw: 14, /** tempo bez lidí a s plnou směnou */ bez: 0.4, plna: 1.25 };
/** Co jde vyrábět v hale: jen patra dva a tři, suroviny do domu nepatří. */
export const DO_HALY: Stavba[] = [
  'dilna',
  'kreslirna',
  'elektro',
  'slevarna',
  'tkalcovna',
  'kabelovna',
  'montaz',
  'pekarna',
  'konzervarna',
  'municka'
];
// ——— pásy, potrubí, moduly, vozíky ———
/** Kolikrát rychleji jede pás podle stupně. */ export const PASY = [1, 2, 3];
export const STUPEN_PASU: Partial<Record<Stavba, 0 | 1 | 2>> = { pas: 0, pas2: 1, pas3: 2 };
export const JE_PAS = (k: string) => k in STUPEN_PASU;
/** Kolik dlaždic smí být mezi vjezdem a výjezdem podchodu. */ export const PODCHOD = 6;
/** Co spálí pochodeň a kolik vteřin jí jeden sud vydrží. */
export const PALI = ['mazut', 'dehet', 'ropa', 'surova'],
  PALI_S = 1.6;
/** Co teče potrubím a kolik se vejde na dlaždici. */
export const TEKUTE = ['voda', 'ropa', 'surova', 'dehet', 'mazut'],
  POTRUBI = 6;
export interface Modul {
  /** rychlost, spotřeba, kus navíc, kouř: o kolik víc nebo míň */ t: number;
  kw: number;
  v: number;
  kour: number;
  h: string;
}
export const MODULY: Record<string, Modul> = {
  m_tempo: { t: 0.3, kw: 0.5, v: 0, kour: 0.2, h: 'o 30 % rychleji, žere víc proudu' },
  m_uspora: { t: 0, kw: -0.35, v: 0, kour: -0.4, h: 'o třetinu míň proudu a kouře' },
  m_vytezek: { t: -0.1, kw: 0.4, v: 0.1, kour: 0.2, h: 'každý desátý kus je zadarmo' }
};
/** Místa na moduly: první hned po výzkumu, další za každý stupeň. */
export const slotu = (k: string, lv = 0) => (jdeModul(k) ? 1 + lv : 0);
export const jdeModul = (k: string) => k === 'ustav' || (!!STAVBY[k as Stavba]?.recs?.some(r => r.out) && k !== 'pole');
/** Rozhlas: dosah a kolik přidá první, druhý, třetí. */
export const ROZHLAS = { r: 7.5, b: [0.25, 0.15, 0.1] };
/** Údržba: kam až chodí opravovat. */
export const OPRAVNA = { r: 16 };
/** Reflektor: komu svítí na mušku. */
export const REFLEKTOR = { r: 9 };
/** Vozovna: dosah, rychlost vozíku, kolik uveze, kolik vozíků má na začátku a nejvýš, cena dalšího. */
export const VOZY = { r: 18, v: 3.4, n: 8, zaklad: 2, max: 6, cena: c('aku pneu:4 soucastky:8') };
/** Kolik kouře přitáhne jednoho nájezdníka navíc. */ export const KOUR_NAJEZD = 22;

// ——— výzkum: platí se výkresy, které spolkne ústav ———
export type Vetev = 'dily' | 'mozek' | 'rizeni' | 'doprava' | 'proud' | 'obrana' | 'jidlo' | 'svaz1' | 'svaz2' | 'konec';
export interface Uzel {
  id: string;
  cs: string;
  ic: string;
  v: Vetev;
  /** sloupec */ x: number;
  po: string[];
  /** kolik dávek výkresů */ n: number;
  /** barvy jedné dávky: c červená, z zelená, m modrá, k černá, l zlatá, h hvězdná */ b: string;
  /** vteřin práce jednoho ústavu na dávku */ t: number;
  /** stroje, které odemkne */ d: Stavba[];
  h: string;
  /** jde zkoumat pořád dokola; o kolik procent pokaždé */ nek?: number;
}
const U = (id: string, v: Vetev, x: number, cs: string, ic: string, po: string, cena: string, d: string, h: string, nek?: number): Uzel => {
  const [n, b, t] = cena.split(' ');
  return { id, v, x, cs, ic, po: po ? po.split(' ') : [], n: +n, b, t: +t, d: (d ? d.split(' ') : []) as Stavba[], h, nek };
};
export const VYZKUM: Uzel[] = [
  U('elektro', 'dily', 0, 'Žárovky', 'bulb', '', '10 c 5', 'elektro', 'svítící okna z vlastního'),
  U('slevarna', 'dily', 1, 'Slévárna', 'anvil', 'elektro', '15 c 5', 'slevarna', 'trubky, ložiska a zelené výkresy'),
  U('beton', 'dily', 2, 'Beton', 'wall', 'slevarna', '20 cz 8', 'betonarka zed', 'panely a pevná zeď'),
  U('rafinerie', 'dily', 3, 'Rafinerie', 'retort', 'slevarna', '30 cz 8', 'rafinerie', 'z nafty pět věcí. A modré výkresy'),
  U('kabelovna', 'dily', 4, 'Kabelovna', 'wire', 'rafinerie', '30 cz 8', 'kabelovna', 'kabely a cívky z mědi'),
  U('montaz', 'dily', 5, 'Montáž', 'chip', 'kabelovna', '50 czm 10', 'montaz', 'první hotové výrobky'),
  U('tezke', 'dily', 6, 'Těžké stroje', 'gears', 'montaz', '80 czm 12', '', 'televizory, trafa a turbíny'),
  U('raketa', 'dily', 7, 'Kosmický program', 'raketa', 'tezke moduly', '200 czmkl 20', '', 'díly rakety a družice'),
  U('katr', 'mozek', 0, 'Katr', 'saw', '', '10 c 5', 'katr', 'prkna a papír z klád'),
  U('tkalcovna', 'mozek', 1, 'Tkalcovna', 'needle', 'katr', '15 c 5', 'tkalcovna', 'látka, lana, džíny'),
  U('mazani', 'mozek', 2, 'Mazání', 'oprava', 'slevarna', '25 cz 8', '', 'stroje jdou vylepšit o 40 %'),
  U('udrzba', 'mozek', 3, 'Údržba', 'hammer', 'mazani', '30 cz 8', 'opravna', 'stroje se opravují samy'),
  U('haly', 'mozek', 4, 'Haly', 'hala', 'beton mazani', '40 cz 8', '', 'výroba v ovládnutých vchodech'),
  U('spoje', 'mozek', 5, 'Plošné spoje', 'spoj', 'kabelovna', '40 czm 10', '', 'základ modulů. A zlaté výkresy'),
  U('moduly', 'mozek', 6, 'Moduly', 'modul', 'spoje montaz', '70 czm 12', '', 'do strojů: tempo, úspora, výtěžek'),
  U('automaty', 'mozek', 7, 'Automaty', 'chip', 'montaz mazani', '90 czm 12', '', 'stroje jdou vylepšit podruhé'),
  U('cidla', 'rizeni', 1, 'Čidla', 'cidlo', 'elektro', '15 c 5', '', 'stroj běží, jen když má'),
  U('prednost', 'rizeni', 2, 'Přednost', 'bolt', 'cidla slevarna', '20 cz 8', '', 'kdo dostane proud první. V nájezdu obrana'),
  U('velin', 'rizeni', 4, 'Velín', 'velin', 'prednost rafinerie', '30 cz 8', 'velin', 'jeden signál řídí celou linku'),
  U('podchod', 'doprava', 0, 'Podchod', 'podchod', '', '10 c 5', 'podchod', 'pás pod stroji i pod pásy'),
  U('trideni', 'doprava', 1, 'Třídění', 'vyhybka', 'podchod', '15 c 5', '', 'výhybce řekneš, co kam'),
  U('pasy2', 'doprava', 2, 'Rychlé pásy', 'pas', 'trideni slevarna', '30 cz 8', 'pas2', 'uvezou dvakrát tolik'),
  U('potrubi', 'doprava', 3, 'Potrubí', 'potrubi', 'vrt', '20 cz 8', 'potrubi', 'voda a nafta tečou samy'),
  U('vozovna', 'doprava', 4, 'Vozíky', 'vozik', 'montaz', '80 czm 12', 'vozovna', 'dovezou, co stroji chybí'),
  U('pasy3', 'doprava', 5, 'Expresní pásy', 'pas', 'pasy2 spoje', '100 czml 15', 'pas3', 'uvezou třikrát tolik'),
  U('rozhlas', 'doprava', 6, 'Rozhlas', 'rozhlas', 'moduly', '100 czml 15', 'rozhlas', 'písně zrychlí stroje kolem'),
  U('vetrnik', 'proud', 0, 'Větrník', 'vitr', '', '10 c 5', 'vetrnik', 'proud bez uhlí'),
  U('vodni', 'proud', 1, 'Vodní kolo', 'vodnik', 'vetrnik', '15 c 5', 'vodni', 'proud z řeky'),
  U('vrt', 'proud', 2, 'Vrt', 'fuel', 'slevarna', '20 cz 8', 'vrt', 'voda ze země, na jihu i sůl'),
  U('agregat', 'proud', 3, 'Agregát', 'agregat', 'vrt', '30 cz 8', 'agregat', 'silný zdroj na naftu'),
  U('izolace', 'proud', 4, 'Izolace', 'cold', 'vrt', '30 cz 8', '', 'nic už nezamrzne'),
  U('akumulator', 'proud', 5, 'Akumulátor', 'battery', 'vetrnik montaz', '40 czm 10', 'akumulator', 'zásoba proudu na noc'),
  U('turbo', 'proud', 6, 'Turbogenerátor', 'turbina', 'tezke agregat', '120 czml 15', 'turbo', 'proud za sedm kotlů'),
  U('reflektor', 'obrana', 0, 'Reflektor', 'reflektor', 'elektro', '10 c 5', 'reflektor', 'kulomety vidí dál'),
  U('municka', 'obrana', 1, 'Munice', 'ammo', '', '10 c 5', 'municka', 'náboje. S betonem černé výkresy'),
  U('vez', 'obrana', 2, 'Strážní věž', 'vez', 'reflektor', '15 c 5', 'vez', 'hlídač dostřelí daleko'),
  U('sirena', 'obrana', 3, 'Siréna', 'sirena', 'reflektor', '20 cz 8', 'sirena', 'víš o nich večer předem'),
  U('delo', 'obrana', 4, 'Vodní dělo', 'water', 'slevarna municka', '30 cz 8', 'delo', 'zmrazí, koho zasáhne'),
  U('pancir', 'obrana', 5, 'Pancíř', 'shield', 'beton municka', '40 czk 10', '', 'obrana vydrží dvakrát tolik'),
  U('filtry', 'obrana', 6, 'Filtry', 'filtr', 'pancir', '50 czk 10', '', 'polovina kouře, míň nájezdníků'),
  U('pekarna', 'jidlo', 0, 'Pekárna', 'chleb', '', '10 c 5', 'pekarna', 'chléb z brambor i mouky'),
  U('palirna', 'jidlo', 1, 'Palírna', 'fire', 'pekarna', '15 c 5', 'palirna', 'vodka: nejlepší měna'),
  U('pole', 'jidlo', 2, 'Pole', 'obili', 'pekarna', '15 c 5', 'pole', 'roste, co dá kraj'),
  U('mlyn', 'jidlo', 3, 'Mlýn', 'mill', 'pole', '20 cz 8', 'mlyn', 'ze tří obilí čtyři mouky. Mele sám'),
  U('konzervarna', 'jidlo', 4, 'Konzervárna', 'can', 'slevarna pekarna', '25 cz 8', 'konzervarna', 'jídlo, které se dá prodat'),
  // co se přiveze z krajů: uzel je vidět, až když tu věc někdy držíš v ruce
  U('k_sever', 'svaz1', 0, 'Koks', 'koks', '', '15 c 5', 'koksovna teplarna', 'třikrát víc oceli a teplo do všech oken'),
  U('k_stred', 'svaz1', 1, 'Tulská hlaveň', 'hlaven', '', '15 c 5', '', 'kulomety a věže dostřelí dál'),
  U('k_ural', 'svaz1', 2, 'Uralský plát', 'plat', '', '15 c 5', '', 'každý stroj jde opancéřovat'),
  U('k_zsibir', 'svaz1', 3, 'Ropa', 'surova', '', '20 cz 8', 'pochoden', 'z jedné ropy nafta i mazut'),
  U('k_vsibir', 'svaz1', 4, 'Hliník', 'hlinik', '', '25 cz 8', 'elektrolyza', 'kov na křídla a rakety'),
  U('k_povolzi', 'svaz1', 5, 'Podvozky', 'podvozek', '', '25 cz 8', '', 'vlastní náklaďáky a velké vozíky'),
  U('k_jakut', 'svaz1', 6, 'Hlubina', 'diamant', '', '40 czm 10', 'hlubina', 'kopat jde kdekoliv a ložiska se brousí po tuctech'),
  U('k_jih', 'svaz2', 0, 'Kombajn', 'lista', '', '15 c 5', 'kombajn', 'pole se zalévají a sklízejí sama'),
  U('k_kavkaz', 'svaz2', 1, 'Čaj a réva', 'sazenice', '', '15 c 5', 'cajovna', 'čaj a víno ze skleníku, večer čajovna'),
  U('k_asie', 'svaz2', 2, 'Zimníky', 'dlbavlna', '', '15 c 5', '', 'teplý kabát pro každého'),
  U('k_dalny', 'svaz2', 3, 'Kontejnery', 'lodnik', '', '20 cz 8', 'prekladiste', 'auta vyloží rovnou na pás'),
  U('k_pobalti', 'svaz2', 4, 'Krystaly', 'krystal', '', '20 cz 8', 'stozar', 'rádio slyší přes půl Svazu'),
  U('k_ukraj', 'svaz2', 5, 'Letecké motory', 'vrtule', '', '25 cz 8', '', 'vlastní letadlo a levnější turbíny'),
  U('k_kazach', 'svaz2', 6, 'Sondy', 'tryska', '', '40 czm 10', 'rampa', 'jasné nebe a předpověď na tři dny'),
  U('n_tezba', 'konec', 0, 'Těžba', 'pick', 'mazani', '40 cz 10', '', 'rypadla i všechny vrty rychlejší o 10 %', 10),
  U('n_palba', 'konec', 1, 'Palba', 'kulomet', 'pancir', '50 czk 10', '', 'kulomety, věže a děla silnější o 10 %', 10),
  U('n_uspora', 'konec', 2, 'Úspora', 'bolt', 'moduly', '80 czm 12', '', 'stroje berou o 5 % míň proudu', 5),
  U('n_vozy', 'konec', 3, 'Lepší vozíky', 'vozik', 'vozovna', '80 czm 12', '', 'vozíky rychlejší o 20 %', 20),
  U('n_tempo', 'konec', 4, 'Tempo', 'gears', 'raketa', '100 czmlh 20', '', 'všechny stroje rychlejší o 5 %', 5),
  U('n_znak', 'konec', 5, 'Znak kvality', 'star', 'raketa', '100 czmlh 20', '', 'co umíš vyrobit, prodáš o 3 % dráž', 3)
];
export const UZEL: Record<string, Uzel> = Object.fromEntries(VYZKUM.map(u => [u.id, u]));
/** Recepty montáže, na které nestačí první výzkum. */ export const TEZKE = ['televizor', 'trafo', 'turbina'];
/** Řádky stromu výzkumu. */
export const VETVE: [Vetev, string, string][] = [
  ['dily', 'Výroba', 'gears'],
  ['mozek', 'Provoz', 'oprava'],
  ['rizeni', 'Řízení', 'cidlo'],
  ['doprava', 'Doprava', 'pas'],
  ['proud', 'Proud', 'bolt'],
  ['obrana', 'Obrana', 'shield'],
  ['jidlo', 'Jídlo', 'food'],
  ['svaz1', 'Ze Svazu', 'krabice'],
  ['svaz2', 'Ze Svazu', 'map'],
  ['konec', 'Bez konce', 'star']
];
// ——— ložiska: co se dá kopat kromě tří hald u domova ———
export type Lozisko =
  'halda_uhli' | 'halda_srot' | 'halda_ruina' | 'halda_med' | 'halda_polom' | 'halda_letadla' | 'halda_vorkut' | 'halda_bauxit' | 'halda_diamant';
/** Jaká ložiska leží v kterém kraji. */
export const LOZISKA: Record<string, Lozisko[]> = {
  sever: ['halda_vorkut', 'halda_polom', 'halda_srot'],
  stred: ['halda_srot', 'halda_polom', 'halda_ruina'],
  povolzi: ['halda_srot', 'halda_polom', 'halda_uhli'],
  ural: ['halda_med', 'halda_srot', 'halda_uhli'],
  zsibir: ['halda_polom', 'halda_srot', 'halda_letadla'],
  vsibir: ['halda_bauxit', 'halda_med', 'halda_polom'],
  jakut: ['halda_diamant', 'halda_uhli', 'halda_polom'],
  dalny: ['halda_med', 'halda_polom', 'halda_srot'],
  jih: ['halda_srot', 'halda_uhli', 'halda_ruina'],
  ukraj: ['halda_uhli', 'halda_srot', 'halda_ruina'],
  pobalti: ['halda_polom', 'halda_srot', 'halda_ruina'],
  kavkaz: ['halda_med', 'halda_ruina', 'halda_srot'],
  kazach: ['halda_med', 'halda_letadla', 'halda_uhli'],
  asie: ['halda_med', 'halda_srot', 'halda_letadla'],
  moskva: ['halda_srot', 'halda_ruina', 'halda_polom']
};
export const LOZ_CS: Record<Lozisko, string> = {
  halda_uhli: 'Uhlí',
  halda_srot: 'Šrot',
  halda_ruina: 'Suť',
  halda_med: 'Měděná ruda',
  halda_polom: 'Polom',
  halda_letadla: 'Hřbitov letadel',
  halda_vorkut: 'Vorkutské uhlí',
  halda_bauxit: 'Bauxit',
  halda_diamant: 'Diamantová zem'
};
/** Co zbude z věcí, které na dvoře překážejí. */
export const UKLID: Record<string, [string, number][]> = {
  briza: [
    ['drevo', 4],
    ['prkna', 2]
  ],
  topol: [
    ['drevo', 5],
    ['prkna', 3]
  ],
  ker: [['drevo', 1]],
  lavicka: [
    ['prkna', 3],
    ['hrebiky', 2]
  ],
  zigulik: [
    ['srot', 14],
    ['soucastky', 3]
  ],
  vrak: [
    ['srot', 16],
    ['soucastky', 2]
  ],
  autobus: [
    ['srot', 34],
    ['soucastky', 6]
  ],
  pneu: [['guma', 2]],
  popelnice: [['srot', 3]],
  kontejner: [['srot', 7]],
  klepac: [['srot', 4]],
  raketa: [['srot', 14]],
  houpacka: [
    ['srot', 8],
    ['prkna', 1]
  ],
  kolotoc: [['srot', 9]],
  piskoviste: [
    ['pisek', 6],
    ['prkna', 5]
  ],
  sut: [['cihly', 4]],
  sut_velka: [
    ['cihly', 14],
    ['srot', 3]
  ],
  panel_lezi: [
    ['cihly', 10],
    ['drat', 2]
  ],
  trubka: [['srot', 7]],
  plot: [['cihly', 3]],
  stanek: [
    ['prkna', 7],
    ['hrebiky', 3]
  ],
  stan: [
    ['latka', 5],
    ['lano', 1]
  ],
  kiosek: [
    ['srot', 9],
    ['prkna', 4]
  ],
  lampa_ulice: [
    ['srot', 4],
    ['drat', 2]
  ],
  jezek: [['ocel', 3]],
  pytle: [
    ['pisek', 4],
    ['latka', 2]
  ],
  budka: [
    ['srot', 6],
    ['drat', 2]
  ],
  garaz: [
    ['srot', 12],
    ['cihly', 6]
  ],
  bmp: [
    ['ocel', 14],
    ['soucastky', 6]
  ],
  vrtulnik: [
    ['ocel', 10],
    ['elektronka', 4],
    ['soucastky', 8]
  ],
  kvas: [['srot', 9]],
  sloup: [
    ['prkna', 4],
    ['drat', 2]
  ],
  zastavka: [
    ['cihly', 8],
    ['srot', 4]
  ],
  smrk: [
    ['drevo', 5],
    ['prkna', 3]
  ],
  borovice: [
    ['drevo', 5],
    ['prkna', 3]
  ],
  vrba: [
    ['drevo', 4],
    ['prkna', 1]
  ],
  cypris: [
    ['drevo', 4],
    ['prkna', 1]
  ],
  jablon: [['drevo', 3]],
  moruse: [['drevo', 3]],
  palma_venku: [['drevo', 2]],
  saxaul: [['drevo', 3]],
  parez: [['drevo', 2]],
  plot_latkovy: [['prkna', 2]],
  plot_proutek: [['drevo', 1]],
  zed_hlina: [['cihly', 4]],
  zidka_kamen: [['cihly', 4]],
  drat_ostnaty: [['drat', 4]],
  prekazky: [
    ['prkna', 3],
    ['drat', 1]
  ],
  lucerna: [
    ['srot', 4],
    ['sklo', 1]
  ],
  rozhlas: [
    ['srot', 3],
    ['drat', 2]
  ],
  poutac: [['srot', 5]],
  vlajky: [['latka', 3]],
  vyveska: [
    ['srot', 2],
    ['prkna', 1]
  ],
  cedule_zareni: [['srot', 2]],
  plakatovaci_sloup: [['cihly', 5]],
  hodiny_ulice: [
    ['srot', 3],
    ['soucastky', 2]
  ],
  telefon_boudy: [
    ['srot', 8],
    ['drat', 3]
  ],
  automat_voda: [
    ['srot', 6],
    ['soucastky', 2]
  ],
  tabule_cti: [
    ['srot', 4],
    ['sklo', 2]
  ],
  bedna: [
    ['prkna', 2],
    ['hrebiky', 1]
  ],
  dzbany: [['pisek', 2]],
  sudy_voda: [['prkna', 3]],
  sudy_vino: [['prkna', 4]],
  sudy_nafty: [['srot', 4]],
  sudy_ropy: [['srot', 3]],
  pytle_obili: [['latka', 2]],
  pytle_bavlny: [['latka', 4]],
  ingoty: [['ocel', 4]],
  klady: [
    ['drevo', 8],
    ['prkna', 4]
  ],
  raselina: [['uhli', 3]],
  ledove_bloky: [['voda', 4]],
  panely_hromada: [
    ['cihly', 12],
    ['drat', 2]
  ],
  stoh: [['latka', 1]],
  site: [
    ['latka', 2],
    ['lano', 2]
  ],
  susak_ryb: [
    ['prkna', 3],
    ['lano', 1]
  ],
  koberce: [['latka', 5]],
  sane: [['prkna', 4]],
  sane_naklad: [['prkna', 4]],
  sobi_sane: [
    ['prkna', 4],
    ['kuze', 1]
  ],
  lodka: [
    ['prkna', 6],
    ['hrebiky', 2]
  ],
  vuz: [
    ['prkna', 6],
    ['srot', 3]
  ],
  uhelny_vozik: [['srot', 8]],
  stul_pingpong: [['prkna', 4]],
  sachy: [
    ['cihly', 3],
    ['prkna', 1]
  ],
  stul_hostina: [['prkna', 6]],
  drevnik: [
    ['drevo', 6],
    ['prkna', 3]
  ],
  kadibudka: [
    ['prkna', 6],
    ['hrebiky', 2]
  ],
  psi_bouda: [['prkna', 4]],
  kurnik: [
    ['prkna', 7],
    ['hrebiky', 2]
  ],
  vcelin: [['prkna', 5]],
  kolna: [
    ['prkna', 12],
    ['hrebiky', 4]
  ],
  sklenik: [
    ['sklo', 8],
    ['srot', 4]
  ],
  boudicka_straz: [['prkna', 6]],
  hnizdo: [
    ['latka', 4],
    ['drat', 3]
  ],
  stan_voj: [
    ['latka', 8],
    ['lano', 2]
  ],
  altan: [['prkna', 12]],
  pec_tone: [['cihly', 3]],
  pila_okruzni: [
    ['srot', 6],
    ['soucastky', 3]
  ],
  panev: [['ocel', 6]],
  traktor: [
    ['srot', 18],
    ['soucastky', 5]
  ],
  kombajn: [
    ['srot', 26],
    ['soucastky', 8]
  ],
  trolejbus: [
    ['srot', 32],
    ['cu', 3],
    ['soucastky', 4]
  ],
  teplovod: [['srot', 7]],
  kamen_velky: [['pisek', 4]],
  skala: [['pisek', 8]],
  stanek_melouny: [
    ['prkna', 6],
    ['latka', 2]
  ],
  bazar: [
    ['prkna', 6],
    ['latka', 3]
  ],
  transformator: [
    ['cu', 4],
    ['srot', 8]
  ],
  lampa_vchod: [['drat', 1]],
  roura: [['srot', 2]],
  snura: [['prkna', 1]],
  snehulak: [],
  kocarek: [['srot', 1]],
  kocarek_venku: [['srot', 1]],
  sanky: [['prkna', 1]],
  hracky: [],
  hracky_venku: [],
  uhli_dvur: [['uhli', 2]]
};
/** Prázdný vagon na vlečce u domu: železo, prkna a sklo. */
export const ZBUDE_VAGON: [string, number][] = [
  ['ocel', 12],
  ['prkna', 14],
  ['srot', 18],
  ['sklo', 6]
];
/** Kolik dá úklid práce: minuty a odpočinek podle toho, kolik toho z věci zbude. */
export const praceUklidu = (p: { k: string; okl?: string }): [number, number] => {
  const n = (p.okl === 'vagon' ? ZBUDE_VAGON : UKLID[p.k] || []).reduce((a, q) => a + q[1], 0);
  return [Math.max(5, Math.round(Math.min(90, 6 + n * 2) / 5) * 5), Math.min(12, 2 + Math.round(n / 5))];
};
/** Stromy: chtějí sekeru nebo pilu a venku po nich zůstane pařez. */
export const STROMY = new Set(['briza', 'topol', 'smrk', 'borovice', 'vrba', 'cypris', 'jablon', 'moruse', 'palma_venku', 'saxaul']);
const NECHAT: Record<string, string> = {
  barel: 'hřejí se u něj lidé',
  nastenka: 'je pro všechny',
  trafostanice: 'bez ní se město nerozsvítí',
  studna: 'voda se ještě bude hodit',
  kolonka: 'voda se ještě bude hodit',
  kasna: 'voda se ještě bude hodit',
  vetrnik: 'voda se ještě bude hodit',
  hrob: 'na hroby se nesahá',
  ohniste: 'hřejí se u něj lidé',
  krater: 'do díry se stavět nedá'
};
/** Proč tahle věc na dvoře zůstane stát. */
export const procZustane = (k: string) => NECHAT[k] || (/^pomnik|^socha/.test(k) ? 'to by ti neodpustili' : 'na to nemáš techniku');
/** Ruční práce na haldě: nápis u značky, ikona a co se zrovna děje. */
export const NA_HALDE: Record<Lozisko, { l: string; ic: string; d: string }> = {
  halda_uhli: { l: 'Kopat uhlí', ic: 'lopata', d: 'Kopu uhlí' },
  halda_srot: { l: 'Přebrat šrot', ic: 'srot', d: 'Přebírám šrot' },
  halda_ruina: { l: 'Rozebrat suť', ic: 'cihla', d: 'Rozebírám suť' },
  halda_med: { l: 'Kopat rudu', ic: 'pick', d: 'Kopu rudu' },
  halda_polom: { l: 'Nasekat dřevo', ic: 'sekera', d: 'Sekám dřevo' },
  halda_letadla: { l: 'Rozebrat vrak', ic: 'wrench', d: 'Rozebírám vrak' },
  halda_vorkut: { l: 'Kopat uhlí', ic: 'lopata', d: 'Kopu uhlí' },
  halda_bauxit: { l: 'Kopat bauxit', ic: 'pick', d: 'Kopu bauxit' },
  halda_diamant: { l: 'Prosívat písek', ic: 'lopata', d: 'Prosívám písek' }
};
/** Barva značky na plánu města: uhlí je černé, šrot rezavý, měď zelená. */
export const LOZ_BARVA: Record<Lozisko, string> = {
  halda_uhli: '#3b3c42',
  halda_srot: '#96502a',
  halda_ruina: '#8b8271',
  halda_med: '#2f7f6c',
  halda_polom: '#66752f',
  halda_letadla: '#56718a',
  halda_vorkut: '#232a36',
  halda_bauxit: '#b0452c',
  halda_diamant: '#6ba6c0'
};
/** Jak se ložisko na místě jmenuje a co se s ním dělá: z vraku letadla bývá u obydlí dílna. */
export const jmHaldy = (h: { k: string; dil?: 1 }) => (h.dil ? 'Dílna z letadla' : LOZ_CS[h.k as Lozisko] || 'Halda');
export const naHalde = (h: { k: string; dil?: 1 }): { l: string; ic: string; d: string } | undefined =>
  h.dil ? { l: 'Vzít plechy', ic: 'wrench', d: 'Vybírám plechy' } : NA_HALDE[h.k as Lozisko];
/** Ruční kopání z haldy. */
export const KOPANI: Record<string, [string, number][][]> = {
  halda_uhli: [[['uhli', 6]]],
  halda_srot: [
    [
      ['srot', 6],
      ['soucastky', 1]
    ]
  ],
  halda_ruina: [
    [
      ['cihly', 4],
      ['prkna', 2],
      ['pisek', 3]
    ]
  ],
  halda_med: [[['ruda', 5]]],
  halda_polom: [[['drevo', 5]]],
  halda_letadla: [
    [
      ['hlinik', 1],
      ['srot', 4]
    ]
  ],
  halda_vorkut: [[['vorkut', 5]]],
  halda_bauxit: [[['bauxit', 6]]],
  halda_diamant: [[['pisek', 5]]]
};

// Zásobování: jak bohaté bylo město a jak na tom byl člověk, který v bytě bydlel. Řídí se tím nálezy, nábytek, vymalování i dveře.
// Tehdy to tak opravdu bylo: hlavní a uzavřená města dostávala zboží přednostně, okresní města a jih země až nakonec.
import { clamp } from '../core/rng';
import { jeMale, kMestu, misto } from './mista';
const KRAJ_B: Record<string, number> = {
  pobalti: 0.35,
  kavkaz: 0.2,
  ukraj: 0.1,
  jih: 0,
  dalny: 0,
  zsibir: -0.05,
  sever: -0.1,
  povolzi: -0.1,
  ural: -0.1,
  // kolem Moskvy se jezdilo pro salám do Moskvy: doma v obchodech nebyl
  stred: -0.15,
  vsibir: -0.25,
  kazach: -0.3,
  asie: -0.45,
  jakut: -0.45
};
/** Povaha města: kam vláda posílala zboží navíc. */
const TAG_B: Record<string, number> = { velkomesto: 0.2, ropa: 0.15, pristav: 0.12, armada: 0.05 };
/** Hlavní města republik, přístavy s cizími loděmi, lázně, uzavřená města a severní příplatky. */
const PEVNE: Record<string, number> = {
  moskva: 1,
  leningrad: 0.85,
  'hvezdne-mestecko': 0.8,
  kyjev: 0.75,
  riga: 0.75,
  tallinn: 0.75,
  vilnius: 0.65,
  minsk: 0.6,
  tbilisi: 0.6,
  jerevan: 0.55,
  odesa: 0.55,
  kisinev: 0.5,
  baku: 0.5,
  sevcenko: 0.45,
  'alma-ata': 0.4,
  bajkonur: 0.4,
  soci: 0.4,
  jalta: 0.4,
  nachodka: 0.4,
  batumi: 0.35,
  suchumi: 0.35,
  novosibirsk: 0.35,
  kujbysev: 0.35,
  taskent: 0.3,
  vladivostok: 0.3,
  pleseck: 0.3,
  navoi: 0.25,
  murmansk: 0.2,
  frunze: 0.15,
  dusanbe: 0.15,
  aschabad: 0.15,
  magadan: 0.1,
  norilsk: 0.1,
  mirnyj: 0.05,
  kaluga: -0.05,
  vorkuta: -0.05,
  udacnyj: -0.1,
  petropavlovsk: -0.35,
  jakutsk: -0.4,
  arkalyk: -0.45,
  'aralsk-7': 0
};
const pam = new Map<string, number>();
/** Bohatství města, −1 až 1. */
export function blahoM(id: string): number {
  const v = pam.get(id);
  if (v !== undefined) return v;
  const b = kMestu(id),
    m = misto(b);
  let x = PEVNE[b];
  if (x === undefined) {
    // padesát tisíc lidí je −0,3, půl milionu 0, pět milionů +0,3
    x = m ? clamp((Math.log10(Math.max(1000, m.lidi)) - 5.7) * 0.3, -0.7, 0.35) + (KRAJ_B[m.kraj] || 0) : 0;
    const T = (m?.tags || []) as string[];
    x += Math.max(0, ...T.map(t => TAG_B[t] || 0));
    // uzavřená města měla vlastní obchody, o kterých se nemluvilo
    if (T.includes('jadro')) x = Math.max(x + 0.2, T.includes('armada') ? 0.6 : 0.2);
    else if (T.includes('vesmir')) x = Math.max(x, T.includes('armada') ? 0.3 : 0);
  }
  // na vesnici a na samotu už skoro nic nedojelo
  if (jeMale(id)) x = x * 0.4 - 0.45;
  x = Math.round(clamp(x, -1, 1) * 100) / 100;
  pam.set(id, x);
  return x;
}
/** Čtyři kategorie zásobování, jak se jim říkalo. */
export const KATEGORIE: [number, string, string][] = [
  [0.55, 'zvláštní', 'Nejlíp zásobované. Import tu má kdekdo a věc ze Západu najdeš i v paneláku.'],
  [0.12, 'první', 'Slušně zásobované. Import a věci ze Západu mají hlavně zámožní a úřady.'],
  [-0.3, 'druhá', 'Obyčejně zásobované. Od všeho trochu, import jen výjimečně.'],
  [-0.65, 'třetí', 'Špatně zásobované. Deficit je tu vzácný a ze Západu tu není nic.'],
  [-9, 'žádné', 'Sem skoro nic nedojelo. Lepší než deficit tu nenajdeš.']
];
export const kategorie = (id: string) => KATEGORIE.find(k => blahoM(id) >= k[0])!;
/** Jak si žil ten, komu byt patřil. */
const KDO: Record<string, number> = {
  smelinar: 0.7,
  spion: 0.55,
  major: 0.5,
  letec: 0.5,
  doktor: 0.45,
  cestovatel: 0.45,
  hodinar: 0.35,
  spisovatel: 0.35,
  inzenyr: 0.35,
  vinar: 0.3,
  svatba: 0.3,
  silvestr: 0.3,
  astronom: 0.25,
  fotograf: 0.25,
  uprchli: 0.2,
  hudebnik: 0.2,
  namornik: 0.2,
  knihovnik: 0.1,
  ucitel: 0.1,
  duchodci: -0.1,
  babicka: -0.2,
  deti: -0.3,
  student: -0.3,
  pastevec: -0.3,
  hromadic: -0.35,
  pradlena: -0.35,
  prazdny: -0.4,
  kolej: -0.45,
  komunalka: -0.45,
  zustali: -0.45,
  opilec: -0.7
};
/** V jakém domě se bydlelo: ve věži a ve stalince papaláši, v baráku ze dřeva ti, na které se nedostalo. */
const DUM_B: Record<string, number> = { vysotka: 0.5, stalinka: 0.18, p5: -0.05, chalupa: -0.15, jurta: -0.25, drevak: -0.35 };
/** Stupeň bytu: 0 bída, 1 skromný, 2 obyčejný, 3 slušný, 4 zámožný. `n` = náhoda 0 až 1, v každém domě bydlí různí lidé. */
export const stupenB = (mesto: number, kdo: string, n: number, dum = ''): number => {
  const x = mesto * 0.47 + (KDO[kdo] || 0) * 0.8 + (n - 0.5) * 0.95 + (DUM_B[dum] || 0);
  return x < -0.5 ? 0 : x < -0.17 ? 1 : x < 0.22 ? 2 : x < 0.6 ? 3 : 4;
};
/** Totéž zase jako číslo −1 až 1. */
export const blahoB = (s: number) => (s - 2) / 2;
export const STUPNE_B = ['chudý', 'skromný', 'obyčejný', 'slušný', 'zámožný'];
/** Co je vidět už na dveřích. */
export const DVERE_B = [
  'Odřené dveře, zvonek utržený.',
  'Barva se loupe, roh je okopaný.',
  '',
  'Lakované dveře s mosazným kukátkem.',
  'Dveře obité koženkou.'
];
const S = (s: string) => new Set(s.split(' '));
/** Podoba nábytku z bohatého a z chudého bytu. Drží se kusu, i když si ho hráč odnese domů. */
export const LUXUS = 'lux',
  BIDA = 'bid';
export const podobaN = (t?: string) => t === LUXUS || t === BIDA;
export const DVOJI = S('pohovka kreslo postel skrin stenka knihovna televize stul kuch_stul zidle lampa kober_zem kober_zed lednice');
/** Po čem se stály fronty: s bohatstvím přibývá. */
const LEPSI = S(
    'kaviar kava vonavka dziny magnetofon televizor zlato dolary cokolada vino fotak hodinky hra harmonika samovar radio kazeta sguscenka hrozny dalekohled kozich parka papacha ikona misa sputnik film elektronka gramofon deska penicilin adrenalin morfium medaile kytara cip mapa lekarnicka vysilacka bunda titan'
  ),
  /** Základ, který byl i tam, kam nic jiného nedojelo: s bohatstvím ubývá. */
  ZAKLAD = S(
    'brambory cibule repa suchary svicka petrolejka srot latka noviny vodka avoska seminka papir drevo vatnik valenky kulich kukla holinky hrebiky pohanka mouka sul obili voda salo bylinky houby zapalky satek kepka chleb prkna uhli lano cesnek talony varic zelenka kapesnik'
  );
/** Co z tabulky padá častěji podle toho, čím město žilo. Přidává se jen tomu, co v té schránce být může. */
const ZIVI: Record<string, Set<string>> = {
  armada: S('naboje9 naboje762 naboje12 granat svetlice plast helma vatnik bagancata suchary tusonka gp5 mina prach vesta spacak lopatka'),
  jadro: S('dozimetr filtr oblek jod gp5 elektronka plast cip trafo'),
  vesmir: S('elektronka hlinik titan sputnik cip civka kabel fotak film'),
  ocel: S('ocel trubka srot svarecka svarbryle kladivo hasak rukavice kolej pacidlo'),
  uhli: S('uhli krumpac lopatka petrolejka lano prach dynamit holinky helma'),
  ropa: S('ropa kanystr plyn guma trubka pneu hasak motor'),
  pristav: S('ryba lano dziny cigarety kava sproty kompas plast udice dolary sul kaviar'),
  zima: S('valenky kozich kulich rukavice sala usanka papacha parka spacak lyze kozesina'),
  poust: S('voda satek caj ryze bavlna hrozny'),
  hory: S('lano spacak krosna med dalekohled varic kuze')
};
/** Kolikrát častěji se věc najde tam, kde je bohatství `b`. */
export const vahaB = (i: string, b: number) => (LEPSI.has(i) ? 0.75 * Math.pow(4, b) : ZAKLAD.has(i) ? 1.1 * Math.pow(2, -b) : 1);
/** Kolikrát častěji se věc najde ve městě s touhle povahou. */
export const vahaT = (i: string, tags: string[] = []) => (tags.some(t => ZIVI[t]?.has(i)) ? 1.6 : 1);
/** Obojí najednou pro město, kde se hledá; `b` = bohatství bytu, když je to v bytě. */
export const vahaZ = (i: string, mesto: string, b = blahoM(mesto)) => vahaB(i, b) * vahaT(i, misto(mesto)?.tags);
/** Kolikrát víc věcí tam ve skříních bývá. */
export const pocetB = (b: number) => 1 + b * 0.12;

// ——— jakost výbavy ———
/** Kde se kromě bytů co povaluje: úřad a hotel dostávaly to nejlepší, kotelna a sklad to, co zbylo. */
const PODNIK_B: Record<string, number> = {
  urad: 0.7,
  hotel: 0.6,
  vysotka: 0.6,
  laborator: 0.45,
  gastronom: 0.1,
  poliklinika: 0,
  lazne: 0.1,
  kasarna: 0.1,
  kulturak: 0.2,
  kino: 0.1,
  trznice: 0.2,
  nadrazi: 0.1,
  nemocnice: 0.1,
  metro: 0,
  elektrarna: 0,
  kostel: 0,
  lod: 0,
  bunkr: 0.3,
  hangar: 0,
  medresa: -0.2,
  benzinka: -0.2,
  stodola: -0.7,
  skola: -0.35,
  tovarna: -0.25,
  sklad: -0.3,
  veznice: -0.6,
  kotelna: -0.7,
  dul: -0.5
};
/** Místnosti, kde se sedělo líp než ve zbytku domu, a naopak. */
const MISTNOST_B: Record<string, number> = { reditel: 0.6, zasedacka: 0.3, redakce: 0.15, obradni: 0.2, kancelar: 0.1, chodba: -0.15, zachod: -0.3 };
/** Co se zamykalo, za to stálo; na smetišti skončilo to nejhorší. */
const SCHRANKA_B: Record<string, number> = { trezor: 0.6, zbrane: 0.3, vojsko: 0.3, kufr: 0.15, garaz: 0.1, sklep: -0.1, krabice: -0.1, odpad: -0.8 };
/** Jak bohaté je přesně to místo, kde se hledá: víc než půlku dělá město, zbytek byt nebo podnik, místnost a schránka. */
export const zdrojB = (mesto: string, o: { byt?: number; dum?: string; mistnost?: string; tbl?: string } = {}): number =>
  clamp(
    blahoM(mesto) * 0.6 +
      0.4 * (o.byt !== undefined ? blahoB(o.byt) : clamp((PODNIK_B[o.dum || ''] || 0) + (MISTNOST_B[o.mistnost || ''] || 0), -1, 1)) +
      0.25 * (SCHRANKA_B[o.tbl || ''] || 0),
    -1,
    1
  );
/** Nejlepší jakost, jaká se v tom městě vůbec najde. Pojmenované věci jsou zvlášť. */
export const stropQ = (mesto: string): number => (blahoM(mesto) < -0.65 ? 2 : blahoM(mesto) < -0.3 ? 3 : 4);
/** Z kolika kusů ze sta je který dobrý, deficit, import a ze Západu, podle bohatství −1, −0,5, 0, 0,5 a 1; zbytek jsou běžné. */
const SKALA: [number, number, number, number][] = [
  [20, 2, 0, 0],
  [32, 6, 0.5, 0],
  [40, 13, 1.8, 0.1],
  [42, 20, 5, 0.5],
  [40, 27, 10, 2]
];
/** Poměr všech pěti jakostí v procentech. `cast` = kolik zbude z importu a věcí ze Západu blízko domova, kde už leckdo hledal. */
export function skalaQ(z: number, strop = 4, stesti = 0, cast = 1): number[] {
  const p = (clamp(z, -1, 1) + 1) * 2,
    a = Math.min(3, Math.floor(p)),
    S = SKALA[a].map((x, i) => (x + (SKALA[a + 1][i] - x) * (p - a)) * (i ? 1 + stesti / 100 : 1) * (i > 1 ? cast : 1));
  // co je nad stropem města, spadne o stupeň níž
  for (let i = 3; i >= strop && i > 0; i--) ((S[i - 1] += S[i]), (S[i] = 0));
  // štěstí ubírá od nejhorších
  let zb = 100;
  for (let i = 3; i >= 0; i--) zb -= S[i] = Math.min(zb, S[i]);
  return [zb, ...S];
}
/** Jak je nalezený kus sešlý, v procentech: v bídě se nosilo, dokud drželo. */
export const sesleQ = (z: number, q: number, n: number): number =>
  Math.round(clamp((38 - z * 30 + (n - 0.5) * 50) * (q > 2 ? 0.45 : q > 1 ? 0.7 : 1), 0, 92));

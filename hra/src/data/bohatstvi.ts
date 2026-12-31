// Zásobování: jak bohaté bylo město a jak na tom byl člověk, který v bytě bydlel. Řídí se tím nálezy, nábytek, vymalování i dveře.
// Tehdy to tak opravdu bylo: hlavní a uzavřená města dostávala zboží přednostně, okresní města a jih země až nakonec.
import { clamp } from '../core/rng';
import { jeMale, kMestu, misto } from './mista';
const KRAJ_B: Record<string, number> = {
  pobalti: 0.35,
  ukraj: 0.1,
  kavkaz: 0.05,
  stred: 0,
  jih: 0,
  dalny: 0,
  povolzi: -0.05,
  ural: -0.05,
  zsibir: -0.05,
  sever: -0.05,
  vsibir: -0.2,
  kazach: -0.25,
  jakut: -0.3,
  asie: -0.35
};
/** Povaha města: kam vláda posílala zboží navíc. */
const TAG_B: Record<string, number> = { velkomesto: 0.2, jadro: 0.45, vesmir: 0.45, ropa: 0.15, pristav: 0.1, armada: 0.05 };
const PEVNE: Record<string, number> = { moskva: 1, leningrad: 0.85, kyjev: 0.7, riga: 0.7, tallinn: 0.7, vilnius: 0.6, minsk: 0.55 };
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
    x += Math.max(0, ...(m?.tags || []).map(t => TAG_B[t] || 0));
  }
  // na vesnici a na samotu už skoro nic nedojelo
  if (jeMale(id)) x = x * 0.4 - 0.45;
  x = Math.round(clamp(x, -1, 1) * 100) / 100;
  pam.set(id, x);
  return x;
}
/** Čtyři kategorie zásobování, jak se jim říkalo. */
export const KATEGORIE: [number, string, string][] = [
  [0.55, 'zvláštní', 'Nejlíp zásobované. V bytech najdeš cizí zboží, elektroniku i šperky.'],
  [0.12, 'první', 'Slušně zásobované. Lepší věci tu leží častěji než jinde.'],
  [-0.3, 'druhá', 'Obyčejně zásobované. Od všeho trochu.'],
  [-9, 'třetí', 'Špatně zásobované. Najdeš hlavně základ a to, co je pro kraj typické.']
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
/** Stupeň bytu: 0 bída, 1 skromný, 2 obyčejný, 3 slušný, 4 zámožný. `n` = náhoda 0 až 1, v každém domě bydlí různí lidé. */
export const stupenB = (mesto: number, kdo: string, n: number): number => {
  const x = mesto * 0.47 + (KDO[kdo] || 0) * 0.8 + (n - 0.5) * 0.95;
  return x < -0.5 ? 0 : x < -0.17 ? 1 : x < 0.22 ? 2 : x < 0.6 ? 3 : 4;
};
/** Totéž zase jako číslo −1 až 1. */
export const blahoB = (s: number) => (s - 2) / 2;
export const STUPNE_B = ['chudý', 'skromný', 'obyčejný', 'slušný', 'zámožný'];
/** Co je vidět už na dveřích. */
export const DVERE_B = ['Odřené dveře, zvonek utržený.', 'Obyčejné dveře, barva se loupe.', '', 'Dobré dveře s kukátkem.', 'Dveře obité koženkou.'];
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

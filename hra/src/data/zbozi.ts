// Dvanáct druhů zboží, se kterými se ve Svazu obchoduje ve velkém. Každé má svou věc: tu samou, co jde do strojů a na výrobu.
import { ITEMS } from './items';
export interface Zbozi {
  id: string;
  cs: string;
  /** která věc to je */ i: string;
  /** kusů v bedně; do bedny se vejde podle druhu různě drahý náklad */ ks: number;
  /** spotřeba na obyvatele a den */ jí: number;
  /** jak moc sever a jih topí nebo jí víc */ zima?: number;
  /** ve které roční době je ho kolik: výroba, spotřeba (zima, jaro, léto, podzim) */ v?: [number, number, number, number];
  s?: [number, number, number, number];
  kde: string;
}
export const ZBOZI: Zbozi[] = [
  { id: 'obili', cs: 'Obilí', i: 'obili', ks: 15, jí: 10, v: [0.6, 0.6, 0.9, 1.9], kde: 'jih, Ukrajina, Kazachstán' },
  { id: 'ryby', cs: 'Ryby', i: 'ryba', ks: 10, jí: 3, v: [0.7, 1.1, 1.2, 1], kde: 'Dálný východ, Sever' },
  { id: 'uhli', cs: 'Uhlí', i: 'uhli', ks: 15, jí: 6, zima: 1, s: [1.5, 0.9, 0.6, 1.1], kde: 'Donbas, Vorkuta, Kazachstán' },
  { id: 'ropa', cs: 'Nafta', i: 'ropa', ks: 15, jí: 5, kde: 'západní Sibiř, Kavkaz' },
  { id: 'kov', cs: 'Ocel', i: 'ocel', ks: 10, jí: 2, kde: 'Ural, východní Sibiř' },
  { id: 'drevo', cs: 'Dřevo', i: 'drevo', ks: 15, jí: 4, zima: 1, s: [1.5, 0.9, 0.6, 1.1], kde: 'Sibiř, Sever' },
  { id: 'bavlna', cs: 'Bavlna', i: 'bavlna', ks: 12, jí: 1.6, v: [0.7, 0.7, 1.1, 1.5], kde: 'Střední Asie' },
  { id: 'leky', cs: 'Léky', i: 'lekarnicka', ks: 5, jí: 0.3, s: [1.2, 1, 0.8, 1], kde: 'Střed, Pobaltí' },
  { id: 'elektro', cs: 'Elektronika', i: 'elektronka', ks: 16, jí: 1, kde: 'Pobaltí, Střed' },
  { id: 'naboje', cs: 'Náboje', i: 'naboje762', ks: 40, jí: 2.6, kde: 'Ural, Povolží' },
  { id: 'caj', cs: 'Čaj', i: 'caj', ks: 16, jí: 0.9, s: [1.2, 1, 0.9, 0.9], kde: 'Kavkaz' },
  { id: 'sul', cs: 'Sůl', i: 'sul', ks: 10, jí: 1.1, kde: 'jih, Ukrajina, Kazachstán' }
];
export const ZB: Record<string, Zbozi> = Object.fromEntries(ZBOZI.map(z => [z.id, z]));
/** Čtvrtý pád malými písmeny: skupují elektroniku, naftu, ocel. */
export const koho = (z: Zbozi) => z.cs.toLowerCase().replace(/a$/, 'u');
export const ZBI: Record<string, number> = Object.fromEntries(ZBOZI.map((z, i) => [z.id, i]));
/** Kolik jídla je v jednom kusu zrna, když se z něj upeče. */
const ZRNO = 17;
/** Kolik kusů základní věci zastane jeden kus téhle, když ji město dostane: jídlo podle toho, kolik nasytí. Vodka nikoho nenakrmí a papír nehřeje. */
export function zastane(i: string): number {
  const d = ITEMS[i],
    z = d.zb && ZB[d.zb];
  if (!z) return 0;
  if (z.i === i) return 1;
  if (i === 'mouka') return 1;
  return z.id === 'obili' || z.id === 'ryby' ? (d.food || 0) / (ITEMS[z.i].food || ZRNO) : 0;
}
/** Co se nabízí vedle základní věci a z čeho se to bere: kde je nafta, tam se stáčí benzín. */
export const STACI: Record<string, string> = { kanystr: 'ropa' };
/** Hodnota plné bedny při základní ceně. */
export const BEDNA: Record<string, number> = Object.fromEntries(ZBOZI.map(z => [z.id, ITEMS[z.i].val * z.ks]));
/** Kolik beden zabere jeden kus: zboží podle hodnoty, ostatní podle váhy. */
export const objem = (i: string) => {
  const d = ITEMS[i];
  return d.zb ? d.val / BEDNA[d.zb] : Math.max(d.kg / 14, d.val / 500);
};
/** Co kde vzniká: násobek toho, co kraj sám spotřebuje. */
export const VYROBA: Record<string, Record<string, number>> = {
  stred: { elektro: 2.4, leky: 2 },
  sever: { ryby: 3, drevo: 2.5, uhli: 1.2 },
  povolzi: { obili: 1.6, ropa: 2, naboje: 1.5 },
  ural: { kov: 5, naboje: 4, uhli: 1 },
  zsibir: { ropa: 7, drevo: 2.5, uhli: 3 },
  vsibir: { drevo: 6, kov: 3.5, uhli: 2 },
  jakut: { kov: 3, ryby: 2 },
  dalny: { ryby: 8, drevo: 4 },
  jih: { obili: 3.4, sul: 3, uhli: 1.4 },
  ukraj: { obili: 2.2, uhli: 2.6, kov: 2, sul: 2 },
  pobalti: { elektro: 3.4, leky: 2.4, obili: 1 },
  kavkaz: { ropa: 4, caj: 9 },
  kazach: { obili: 2.2, uhli: 3, sul: 2.4, kov: 2 },
  asie: { bavlna: 8, caj: 1.5, obili: 0.6 },
  moskva: { elektro: 2.4, leky: 2 }
};
export const ZNACKA: Record<string, [string, number]> = { ropa: ['ropa', 2.5], uhli: ['uhli', 4], kov: ['ocel', 2.2], ryby: ['pristav', 1.8] };
/** Otřesy: co se kde stane, komu stojí výroba a kdo skupuje. t = věta do rádia, {m} = město, {z} = zboží, {ko} = zboží ve čtvrtém pádě. */
export interface Otres {
  id: string;
  /** druh zboží, nebo '' pro jakýkoli */ k: string;
  p: number;
  u: number;
  ic: string;
  t: string;
  /** jen města s touto značkou nebo v těchto obdobích */ tag?: string;
  ob?: number[];
  /** jen kde a dokud je v kraji aspoň takový mráz: Baku nezamrzá a v létě nikde nic */ mraz?: number;
  w: number;
}
export const OTRESY: Otres[] = [
  { id: 'dul', k: 'uhli', p: 0.08, u: 1, ic: 'pick', t: 'Důl stojí: {m}', tag: 'uhli', w: 5 },
  { id: 'pec', k: 'kov', p: 0.1, u: 1, ic: 'fire', t: 'Pec vyhasla: {m}', tag: 'ocel', w: 5 },
  { id: 'vrt', k: 'ropa', p: 0.1, u: 1, ic: 'fuel', t: 'Vrty zamrzly: {m}', tag: 'ropa', w: 5, ob: [0, 1, 3], mraz: -5 },
  { id: 'led', k: 'ryby', p: 0.05, u: 1, ic: 'snow', t: 'Přístav zamrzl: {m}', tag: 'pristav', w: 6, ob: [0, 3], mraz: -6 },
  { id: 'mor', k: 'leky', p: 1, u: 4, ic: 'leky', t: 'Řádí nákaza: {m}', w: 5 },
  { id: 'lide', k: 'obili', p: 1, u: 2.2, ic: 'people', t: 'Přišli uprchlíci: {m}', w: 6 },
  { id: 'krysy', k: 'obili', p: 0.2, u: 1.4, ic: 'threat', t: 'Krysy v sýpkách: {m}', w: 4 },
  { id: 'mraz', k: 'uhli', p: 1, u: 2.6, ic: 'cold', t: 'Praskly trubky, topí se vším: {m}', w: 5, ob: [0, 1, 3], mraz: -5 },
  { id: 'valka', k: 'naboje', p: 1, u: 4, ic: 'gun', t: 'Střílí se o sklady: {m}', w: 5 },
  { id: 'stavba', k: 'kov', p: 1, u: 3, ic: 'hammer', t: 'Staví se most: {m}', w: 4 },
  { id: 'ples', k: 'caj', p: 1, u: 3, ic: 'food', t: 'Chystá se slavnost: {m}', w: 3 },
  { id: 'nakup', k: '', p: 1, u: 3, ic: 'coin', t: 'Někdo skupuje {ko}: {m}', w: 7 },
  { id: 'nalez', k: '', p: 3, u: 1, ic: 'crate', t: 'Našli plný sklad: {m}. Uvnitř {z}', w: 6 },
  { id: 'vagon', k: '', p: 2.4, u: 1, ic: 'train', t: 'Odstavený vlak: {m}. Veze {ko}', w: 4 }
];

// Druhy věcí: jedny a tytéž všude, kde se dá něco vybírat. Batoh, sklad, výdej, krám i Zápisník mají stejná jména, ikony i pořadí.
import { ITEMS } from './items';
import { STAVBY } from './vyroba';
export type DruhV = 'jidlo' | 'leky' | 'zbran' | 'odev' | 'nastroj' | 'surovina' | 'vyrobek' | 'palivo' | 'cennost';
export const DRUHY_V: [DruhV, string, string][] = [
  ['jidlo', 'Jídlo', 'food'],
  ['leky', 'Léky', 'pills'],
  ['zbran', 'Zbraně', 'swords'],
  ['odev', 'Oděv', 'body'],
  ['nastroj', 'Nářadí', 'wrench'],
  ['surovina', 'Suroviny', 'pick'],
  ['vyrobek', 'Výrobky', 'gears'],
  ['palivo', 'Palivo', 'fuel'],
  ['cennost', 'Cennosti', 'matr']
];
/** Čím se topí a svítí. Co z toho se kope nebo vyrábí, je v obou druzích: uhlí hledá jeden v surovinách a druhý v palivu. */
const PALIVO = new Set(['uhli', 'vorkut', 'drevo', 'kanystr', 'ropa', 'mazut', 'surova', 'dehet', 'uran']);
/** Kdo dává suroviny: co se kope, řeže nebo roste. */
const KOPE = new Set(['rypadlo', 'vrt', 'hlubina', 'katr', 'pole', 'sklenik']);
/** Dá se to i vykopat nebo to žádný stroj nedělá, ale surovina to není. */
const HOTOVE = new Set(['hlinik', 'papir', 'izolepa', 'noviny', 'prach', 'film', 'v_hvez']);
const zna = new Map<string, DruhV[]>();
/** Do čeho věc patří; první je ten hlavní. */
export function druhyV(i: string): DruhV[] {
  let o = zna.get(i);
  if (o) return o;
  const c = ITEMS[i].cat;
  if (c === 'naboje') o = ['zbran'];
  else if (c !== 'material') o = [c];
  else {
    // co kope nebo řeže první stroj, je surovina; ostatní už někdo vyrobil
    const s = Object.entries(STAVBY).find(([, s]) => s!.recs?.some(r => r.out === i))?.[0];
    o = [HOTOVE.has(i) || (s && !KOPE.has(s)) ? 'vyrobek' : 'surovina'];
  }
  if (PALIVO.has(i) && !o.includes('palivo')) o = [...o, 'palivo'];
  zna.set(i, o);
  return o;
}
export const jeDruh = (i: string, d: DruhV | '') => !d || druhyV(i).includes(d);
/** Pořadí v mřížkách: podle druhu. */
export const poradiD = (i: string) => DRUHY_V.findIndex(d => d[0] === druhyV(i)[0]);

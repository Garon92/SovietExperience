// Jak dlouho a čím by to hráči trvalo nejrychleji: počítá to stejný plán cesty jako mapa, ať rádio slibuje totéž co ona.
import { S, dayN } from '../core/state';
import { AUT } from '../data/auta';
import { autaTu, poRuce } from './obchod';
import { cim, jeSpoj, planCesty } from './doprava';
import { trate } from './koleje';

export interface Kudy {
  den: number;
  /** druh vozidla; prázdné = po svých, „spoj“ = osobní vlak */ t: string;
  /** palivo na to tu není */ malo?: true;
}
/** Čím vším se dá jezdit. */
const PALIVA = [...new Set(Object.values(AUT).flatMap(a => (a.pali ? [a.pali[0]] : [])))];
let klic = '',
  M = new Map<string, Kudy>();
/** Na čem odhad stojí. Když se nic z toho nezmění, platí ten starý. */
export const klicCest = () =>
  [
    S.seed,
    S.city,
    dayN(),
    Math.floor((S.t % 1440) / 180),
    trate().length,
    S.zatar?.length || 0,
    // co je v nádržích a na skladě: po dotankování musí rádio i mapa říkat totéž
    ...PALIVA.map(i => Math.floor(poRuce(i))),
    S.parta.length,
    S.rub > 400 ? 1 : 0,
    S.vlak ? 1 : 0,
    ...autaTu().map(
      a =>
        `${a.id}${a.t}${Math.round(a.st / 8)}${a.up.length}${a.trasa ? 't' : ''}${a.vag?.length || 0}${a.lok?.length || 0}${a.nad ? Math.round(a.nad * 10) : ''}`
    )
  ].join('/');
/** Zapomene spočítané cesty; jen pro měření rychlosti. */
export const zapomenCesty = () => {
  klic = '';
};
export function kudyTam(m: string): Kudy {
  const k = klicCest();
  if (k !== klic) {
    klic = k;
    M = new Map();
  }
  let o = M.get(m);
  if (o) return o;
  if (m === S.city) return { den: 0, t: '' };
  const G = { c: S.cities[S.city] } as any;
  for (const a of cim(m)) {
    const c = planCesty(G, m, a);
    if (c.ne) continue;
    const malo = !!c.pal && c.pal[2] < c.pal[1];
    // kdo nemá čím topit, zatím nejede, ale palivo se sežene spíš než jiné auto
    if (!o || c.den + (malo ? 0.5 : 0) < o.den + (o.malo ? 0.5 : 0))
      o = { den: c.den, t: a ? (jeSpoj(a) ? 'spoj' : a.t) : '', ...(malo ? { malo } : {}) };
  }
  M.set(m, (o ||= { den: planCesty(G, m, null).den, t: '' }));
  return o;
}
export const dnyTam = (m: string) => kudyTam(m).den;
/** Čím by se tam jelo: ikona a slovo. */
export const cimTam = (k: Kudy): [string, string] =>
  k.t === 'spoj' ? ['train', 'osobním vlakem'] : k.t ? [AUT[k.t].ic || 'truck', AUT[k.t].cs] : ['walk', 'po svých a stopem'];

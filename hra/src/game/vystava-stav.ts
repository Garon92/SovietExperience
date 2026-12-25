// Co na výstavišti zrovna svítí. Zvlášť od hry okolo, ať si to stavba místa přečte bez kruhu.
import { S } from '../core/state';
import { POHLED } from '../data/pohlednice';
import type { VystO } from '../world/moskva-vystava';
/** Pod čím je v uložené hře den, kdy pustili vodotrysk. */
export const VODA = 'fontana';
/** Kraj → 1 visí pohled, 2 hráč tu ukázal věc z kraje. */
export function vystO(): VystO {
  const st: Record<string, number> = {};
  for (const id of Object.keys(S?.poh || {})) if (POHLED[id]) st[POHLED[id].kraj] = 1;
  for (const k of Object.keys(S?.mos?.pav || {})) st[k] = 2;
  return { st, voda: !!S?.mos?.byl[VODA], vez: !!S?.mos?.byl.ostankino };
}

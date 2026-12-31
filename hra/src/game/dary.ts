// Co doma dělají věci přivezené od hlasů: něco přinesou, něco včas varuje, něco poslouchá na větší dálku.
import { S } from '../core/state';
import { hash, rng } from '../core/rng';
import { ITEMS, LOOT } from '../data/items';
import { DAR_PODLE, VEL } from '../data/hlasy';
import { DAR_MOC } from '../data/hlasy-moc';
import type { Moc } from '../data/hlasy-moc';

export interface Dava {
  /** [věc, kolik, po kolika dnech]; 'neco' = pokaždé něco jiného */ i?: [string, number, number];
  obrana?: number;
  /** o kolik lidí víc se u hráče doma vejde */ luzka?: number;
  /** o kolik kilometrů dál slyší rádio doma */ dosah?: number;
}
/** Co dává, to záleží i na tom, jak to hráč na místě vyřešil: kdo cisternu jen stočil, ten ji doma nemá. */
const co = (id: string): Dava | undefined =>
  (DAR_PODLE[id]?.[S?.hl?.jak?.[id]?.[0] ?? -1] || VEL[id]?.dar)?.[2] || (id.startsWith('m:') ? DAR_MOC[id.split(':')[1] as Moc] : undefined);
/** Jen to, co už doma stojí. */
export const stoji = () => (S?.hl?.dary || []).filter(d => d.m && co(d.id));
/** Kolik dělají všechny dohromady. */
export const zDaru = (k: 'obrana' | 'luzka' | 'dosah'): number => stoji().reduce((a, d) => a + (co(d.id)![k] || 0), 0);
/** Co přibylo dnes. */
export function vynosDaru(get: (i: string, n: number) => void, den: number, /** jen to, co je předem jisté */ jiste = false) {
  for (const d of stoji()) {
    const [i, n, po] = co(d.id)!.i || ['', 0, 0];
    if (!i || (den + hash(d.id)) % po) continue;
    if (i !== 'neco') {
      get(i, n);
      continue;
    }
    if (jiste) continue;
    const r = rng(hash(S.seed + d.id + den)),
      L = LOOT[r.pick(['kufr', 'satnik', 'obyvak'])].filter(x => ITEMS[x[0]]);
    get(r.pick(L)[0], n);
  }
}
const po = (n: number) => (n === 1 ? 'každý den' : n === 7 ? 'jednou za týden' : `každý ${n}. den`);
/** Řádky do vysvětlivky. */
export function radkyDaru(id: string): [string, string, number][] {
  const c = co(id);
  if (!c) return [];
  return [
    ...(c.i
      ? [['přinese', `${c.i[0] === 'neco' ? 'něco' : ITEMS[c.i[0]].cs.toLowerCase()}${c.i[1] > 1 ? ' ' + c.i[1] + '×' : ''}, ${po(c.i[2])}`, 1]]
      : []),
    ...(c.obrana ? [['obrana domu', '+' + c.obrana, 1]] : []),
    ...(c.luzka ? [['místo pro lidi', '+' + c.luzka, 1]] : []),
    ...(c.dosah ? [['rádio doma slyší dál', `+${c.dosah} km`, 1]] : [])
  ] as [string, string, number][];
}

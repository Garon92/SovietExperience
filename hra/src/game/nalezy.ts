// Nálezy: pojmenované věci (každá je na světě jen jednou) a co je pro který kraj typické.
import { ITEMS } from '../data/items';
import { KRAJE } from '../data/kraje';
import { JMENA } from '../data/pojmenovane';
import { S, St, mk, stat } from '../core/state';
import { R } from '../core/rng';
export const MISTNI: Record<string, string[]> = Object.fromEntries(
  KRAJE.map(k => [
    k.id,
    Object.values(ITEMS)
      .filter(d => d.kr?.includes(k.id) && !d.zvl)
      .map(d => d.id)
  ])
);
export const jmenovana = (id: string): St => {
  const j = JMENA.find(x => x.id === id)!,
    s = mk(j.i, 1, 60, 3);
  return { ...s, jm: id };
};
/** S pravděpodobností p vydá pojmenovanou věc, kterou ještě nikdo nenašel. V kraji, kde se o ní povídá, mnohem spíš. */
export function pojmenovana(kraj: string, p: number): St | null {
  if (p < 1 && !R.ch(p)) return null;
  const L = JMENA.filter(j => !j.sef && !S.stats['jm:' + j.id]);
  if (!L.length) return null;
  const V: Record<string, number> = {};
  for (const j of L) V[j.id] = j.kr.includes(kraj) ? 8 : 1;
  const id = R.w(V);
  S.stats['jm:' + id] = 1;
  stat('jmenovane');
  return jmenovana(id);
}

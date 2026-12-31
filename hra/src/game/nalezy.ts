// Nálezy: pojmenované věci (každá je na světě jen jednou) a co je pro který kraj typické.
import { ITEMS } from '../data/items';
import { KRAJE } from '../data/kraje';
import { JMENA } from '../data/pojmenovane';
import { S, St, mk, stat, dayN } from '../core/state';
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
    s = mk(j.i, 1, 60, 3, 0.5, 4);
  return { ...s, jm: id };
};
/** Nabídky pod pultem a z regálu ve všech městech. */
const nabidky = () => Object.values(S.cities || {}).flatMap(c => [c.pult, c.regal].filter(Boolean) as { den: number; L: { s: St }[] }[]);
/** Co má zrovna na prodej nějaký obchodník. Po třech dnech je nabídka pryč, i když tam hráč nepřišel. */
const naPultu = () => new Set(nabidky().flatMap(p => (p.den > dayN() - 3 ? p.L.flatMap(x => x.s.jm || []) : [])));
/** Hráč ji má. Od téhle chvíle už ji nikdo jiný nenajde ani neprodá. */
export function ziskana(id: string) {
  for (const p of nabidky()) if (p.L.some(x => x.s.jm === id)) p.L = p.L.filter(x => x.s.jm !== id);
  if (S.stats['jm:' + id]) return;
  S.stats['jm:' + id] = 1;
  stat('jmenovane');
}
/** S pravděpodobností p vydá pojmenovanou věc, kterou ještě nikdo nenašel. V kraji, kde se o ní povídá, mnohem spíš. Na pultu si ji hráč jen prohlíží. */
export function pojmenovana(kraj: string, p: number, naProdej = false): St | null {
  if (p < 1 && !R.ch(p)) return null;
  const P = naPultu(),
    vse = JMENA.filter(j => !j.sef && !S.stats['jm:' + j.id]),
    volne = vse.filter(j => !P.has(j.id)),
    // nález má přednost před obchodníkem: když zbývá jen to, co leží na pultu, najde se to
    L = volne.length || naProdej ? volne : vse;
  if (!L.length) return null;
  const V: Record<string, number> = {};
  for (const j of L) V[j.id] = j.kr.includes(kraj) ? 8 : 1;
  const id = R.w(V);
  if (!naProdej) ziskana(id);
  return jmenovana(id);
}

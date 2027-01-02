// Učňovství: kdo doma něco umí, naučí to druhého. Mistr pak může jít s hráčem a doma to za něj zastane učeň.
import { S } from '../core/state';
import type { City, Crew } from '../core/state';
import { PRACED, naCo, platny, praceTed } from './domov';

/** Od kolika bodů může učit a o kolik musí být před učněm. */
const MISTR = 40,
  NASKOK = 15;
/** Kolikrát rychleji se učí u mistra než sám. */
export const U_MISTRA = 6;
const kdeZije = (q: Crew): City | undefined => Object.values(S.cities).find(c => c.crew.includes(q));
const bodu = (q: Crew, p: string) => q.dov?.[PRACED[p]] || 0;
/** Kolik stačí umět, aby byl vyučený. */
export const vyuceni = (m: Crew, p: string) => Math.min(55, bodu(m, p) - 5);
/** U koho by se doma mohl vyučit: kdo dělá práci, kterou on umí o dost hůř. Ke každé práci ten nejlepší. */
export function mistri(q: Crew, c = kdeZije(q)): { m: Crew; p: string }[] {
  if (!c || !q.dov || q.uci) return [];
  const N = new Map<string, Crew>();
  for (const m of c.crew) {
    const p = praceTed(m, c);
    if (m === q || m.uci || !PRACED[p] || p === 'hleda' || p === 'prodava') continue;
    if (bodu(m, p) < MISTR || bodu(m, p) - bodu(q, p) < NASKOK) continue;
    if (!N.has(p) || bodu(m, p) > bodu(N.get(p)!, p)) N.set(p, m);
  }
  return [...N].map(([p, m]) => ({ m, p }));
}
/** U koho se teď učí; když mistr doma není, učení stojí. */
export const mistrU = (q: Crew, c = kdeZije(q)): Crew | undefined => (q.uci ? c?.crew.find(x => x.id === q.uci!.u) : undefined);
export function doUceni(q: Crew, m: Crew, p: string) {
  q.uci = { u: m.id, p };
  q.job = p;
}
/** Nechá toho a vrátí se k tomu, co umí. */
export function zUceni(q: Crew) {
  delete q.uci;
  if (q.vyuc !== q.job) q.job = naCo(q.dov);
}
/** Za kolik dní bude hotový, když bude mistr doma. */
export function dniUceni(q: Crew, m: Crew, p: string, k = 1): number {
  let b = bodu(q, p),
    n = 0;
  while (b < vyuceni(m, p) && n < 99) (n++, (b += 0.7 * k * U_MISTRA * (1 - b / 110)));
  return n;
}
/** Kolikrát rychleji se dneska učí: mistr musí být doma a pracovat. */
export const krokUcne = (q: Crew, c: City): number => {
  const m = mistrU(q, c);
  return m && q.uci!.p === q.job && platny(m) > 0 ? U_MISTRA : 1;
};
/** Ráno: kdo už to umí, je vyučený a práce mu zůstane. */
export function denUceni(c: City, N: string[]) {
  const j = (x: Crew) => x.name.split(' ')[0];
  for (const q of c.crew) {
    if (!q.uci) continue;
    const m = mistrU(q, c);
    // mistr je s hráčem nebo jinde: učeň na něj počká
    if (!m) {
      if (![...S.parta, ...Object.values(S.cities).flatMap(x => x.crew)].some(x => x.id === q.uci!.u)) zUceni(q);
      continue;
    }
    if (bodu(q, q.uci.p) < vyuceni(m, q.uci.p)) continue;
    q.vyuc = q.uci.p;
    delete q.uci;
    for (const x of [q, m]) x.ver = Math.min(100, (x.ver ?? 50) + 8);
    N.push(`${j(q)} ${q.f ? 'je vyučená' : 'je vyučený'}. ${j(m)} už doma být nemusí`);
  }
}

// Věc, stroj nebo vagon, který hra už nezná, by ji shodil dřív, než se ukáže titul. Ze staré hry se při načtení vyřadí.
import { S, type City } from '../core/state';
import type { Auto } from './obchod';
import { PROPS } from '../world/props';
import { STAVBY } from '../data/vyroba';
import { VAG } from '../data/vagony';
const zna = (T: object, k: string) => Object.hasOwn(T, k);
/** Projde všechna města i vlaky a vyřadí, co se už nedá postavit. Vrátí, kolik toho bylo. */
export function vyradNezname(): number {
  let n = 0;
  const jen = <T>(L: T[], ok: (x: T) => boolean) => {
      const V = L.filter(ok);
      n += L.length - V.length;
      return V;
    },
    mesto = (c: City) => {
      for (const k in c.puts || {}) if (c.puts[k].some(p => !zna(PROPS, p.k))) c.puts[k] = jen(c.puts[k], p => zna(PROPS, p.k));
      if (c.ulice?.some(q => !zna(PROPS, q[0]))) c.ulice = jen(c.ulice, q => zna(PROPS, q[0]));
      if (c.yard?.m?.some(m => !zna(STAVBY, m.k))) c.yard.m = jen(c.yard.m, m => zna(STAVBY, m.k));
    };
  for (const c of Object.values(S.cities)) mesto(c);
  for (const a of (S.auta || []) as Auto[]) {
    if (a.vag?.some(v => !zna(VAG, v))) {
      a.vag = jen(a.vag, v => zna(VAG, v));
      // vagony se posunuly: vnitřek se zařídí znovu
      if (a.ves) ((a.ves.puts = {}), (a.vyb = 0));
    }
    if (a.ves) mesto(a.ves);
  }
  if (S.odst?.some(o => !zna(VAG, o.v))) S.odst = jen(S.odst, o => zna(VAG, o.v));
  if (S.sest?.some(s => s.some(v => !zna(VAG, v)))) S.sest = jen(S.sest, s => s.every(v => zna(VAG, v)));
  return n;
}

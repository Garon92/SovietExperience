// Věta pod titulkem ranních novin. Každý den jiná: podle roční doby, dne a toho, co hráč ve městě udělal. Než přijdou na řadu znovu, projdou všechny.
import { S, dayN } from '../core/state';
import { hash, rng } from '../core/rng';
import { VETY } from '../data/vety';
import { jeMale, jeVlak } from '../data/mista';
import { kontext } from './rezie';
import type { Hra } from './base';
const klic = (t: string) => 'w' + (hash(t) % 1e6);
export function vetaDne(G: Hra): string {
  const d = dayN();
  // ve vlaku a na samotě se v ulici nic nešeptá
  if (jeVlak(S.city) || jeMale(S.city) || G.city.vlastni) return '';
  const uz = VETY.find(q => S.vid[klic(q[0])] === d);
  if (uz) return uz[0];
  const k = kontext(G, 'mesto'),
    r = rng(hash(S.seed + '/veta/' + d)),
    V = VETY.filter(q => !q[1] || q[1](k)).map(q => ({ t: q[0], byla: S.vid[klic(q[0])] ?? -999, w: q[1] ? 3 : 1 }));
  if (!V.length) return '';
  // napřed ty, které hráč ještě nečetl; potom ty, které četl nejdávněji
  const nej = Math.min(...V.map(q => q.byla)),
    L = V.filter(q => q.byla === nej),
    x = r.w(Object.fromEntries(L.map((q, i) => [i, q.w])));
  const t = L[+x].t;
  S.vid[klic(t)] = d;
  return t;
}

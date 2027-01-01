// Kde si hráč doma nebo ve vlaku lehne: stejné lůžko nabídne značka, pohled z očí i „Spát doma“.
import { spech } from './plizeni';
import type { Hra } from './base';
import type { Put } from '../world/interior';
import { dlazdiceVeci } from '../world/interior';
import { jeLuzko } from './cinnost';
import { cizi } from './spolucestujici';
import { naVlaku } from './souprava';

/** Leží v něm někdo dole? Nad hlavou klidně ano, spodní palanda zůstává volná. */
export const obsazeno = (G: Hra, p: { x: number; z: number }): boolean =>
  cizi(p) ||
  G.units.some(
    u => u !== G.me && u.cin === 'spi' && u.st !== 'mrtvy' && Math.hypot(u.px - p.x, u.pz - p.z) < 0.7 && u.a.root.position.y < G.lvl.y + 1
  );
/** Lůžka, na která se odsud dá lehnout: v bytě všechna, ve vlaku ta ve voze, kde hráč stojí. */
export function luzkaTu(G: Hra, pokoj?: number): Put[] {
  const F = G.floor,
    R = pokoj === undefined ? G.room() : F?.rooms[pokoj];
  return F && R ? F.puts.filter(p => jeLuzko(p.k as string) && !p.broken && (naVlaku() ? p.room === R.id : F.rooms[p.room]?.flat === R.flat)) : [];
}
/** To, na které si lehne samo od sebe: volná postel má přednost před gaučem. */
export function kdeSpat(G: Hra, pokoj?: number): Put | undefined {
  const L = luzkaTu(G, pokoj),
    V = L.filter(p => !obsazeno(G, p)),
    // doma se o postel podělí i s tím, kdo v ní leží; cizímu se vedle nelehá
    Z = V.length ? V : L.filter(p => !cizi(p));
  return Z.find(p => (p.k as string) !== 'pohovka') || Z[0];
}
/** Dojde k volnému lůžku a tam teprve `pak`. Bez lůžka se spí, kde se stojí. */
export function kPosteli(G: Hra, pak: () => void) {
  const p = kdeSpat(G);
  if (!p || !G.act(dlazdiceVeci(p), true, pak, spech(G))) pak();
}

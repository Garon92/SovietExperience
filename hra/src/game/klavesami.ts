/** Chůze klávesami: kam jde příští krok a co je za dveřmi, do kterých hráč jde. Klávesy míří po obrazovce, mřížka je proti ní natočená o 45°. */
import { E_LOCK, E_SHUT, E_WALL, type Door, type Level, type P2 } from '../world/level';
import type { Entry } from '../world/estate';
import type { Game } from './game';

export type KamKrok =
  { co: 'krok'; kam: P2 } | { co: 'dvere'; d: Door } | { co: 'vchod'; en: Entry } | { co: 'schody'; nahoru: boolean } | { co: 'ven' };
/** Klávesy na směr v mřížce: nahoru po obrazovce je šikmo, nahoru a doprava zároveň je rovně. */
export const smerKlaves = (u: number, r: number): P2 => [Math.max(-1, Math.min(1, -u + r)) + 0, Math.max(-1, Math.min(1, -u - r)) + 0];
/** Jak daleko stranou ode dveří ještě stačí tlačit rovně do zdi, aby k nim postava sama ukročila. */
const STRANOU = 2;
const jde = (L: Level, x: number, z: number, a: number, b: number) => (a || b) !== 0 && L.mine(() => L.step(x, z, a, b, !a || !b));
/** Vedou z dlaždice tímhle směrem dveře, kterými se dá projít? */
const dvermi = (L: Level, x: number, z: number, a: number, b: number) => !!L.doorAt(x, z, a, b) && jde(L, x, z, a, b);
/** Co je hned vedle a nedá se do toho jen tak vkročit: cizí dveře, vchod, schody, cesta ven. */
export function uprahu(G: Game, x: number, z: number, a: number, b: number): KamKrok | null {
  const L = G.lvl,
    F = G.floor;
  if (!F) {
    const en = G.rd ? undefined : G.city.entries.find(e => e.tiles.some(t => t[0] === x && t[1] === z) && (e.side === 'N' ? b === -1 : a === -1));
    return en ? { co: 'vchod', en } : null;
  }
  const d = L.doorAt(x, z, a, b);
  if (d) return { co: 'dvere', d };
  const X = x + a,
    Z = z + b,
    na = (s?: { at: P2; tiles: P2[] }) => !!s && s.tiles.some(t => t[0] === X && t[1] === Z) && Math.abs(s.at[0] - x) + Math.abs(s.at[1] - z) < 2;
  if (na(F.up) && F.f < (F.b.top?.[F.sec] ?? F.b.floors) - 1) return { co: 'schody', nahoru: true };
  if (na(F.down)) return { co: 'schody', nahoru: false };
  // východ je celá řada dlaždic u kraje patra
  if (F.exit?.some(t => t[0] === x && t[1] === z) && !L.in(X, Z)) return { co: 'ven' };
  return null;
}
/**
 * Kam se z místa dojde, když hráč drží směr [dx, dz]. `volno` = nikdo tam nestojí; `nove` = směr je nově zmáčknutý,
 * takže se smí i vejít do domu, na schody nebo zaklepat na cizí dveře.
 */
export function kamKlavesami(G: Game, [dx, dz]: P2, volno: (x: number, z: number) => boolean, nove = true): KamKrok | null {
  const L = G.lvl,
    { x, z } = G.me,
    krok = (a: number, b: number): KamKrok | null => (jde(L, x, z, a, b) && volno(x + a, z + b) ? { co: 'krok', kam: [x + a, z + b] } : null);
  if (!dx && !dz) return null;
  if (dx && dz) {
    const sikmo = krok(dx, dz);
    if (sikmo) return sikmo;
    // podél zdi se klouže, ale kolem dveří se neprojde: vezmou se hned
    for (const [a, b] of [[dx, 0] as P2, [0, dz] as P2]) if (dvermi(L, x, z, a, b) && volno(x + a, z + b)) return krok(a, b);
    return krok(dx, 0) || krok(0, dz) || (nove ? uprahu(G, x, z, dx, 0) || uprahu(G, x, z, 0, dz) : null);
  }
  const rovne = krok(dx, dz);
  if (rovne) return rovne;
  const u = uprahu(G, x, z, dx, dz);
  if (u) return nove ? u : null;
  // rovně je zeď: když jsou dveře nebo schody kousek stranou, ukročí k nim
  for (let k = 1; k <= STRANOU; k++)
    for (const s of [1, -1]) {
      const [a, b]: P2 = dx ? [0, s] : [s, 0];
      let ok = true;
      for (let i = 0; i < k && ok; i++) ok = jde(L, x + a * i, z + b * i, a, b) && !L.doorAt(x + a * i, z + b * i, a, b);
      if (!ok || !volno(x + a, z + b)) continue;
      const [X, Z] = [x + a * k, z + b * k];
      // průchod bez dveří ve zdi je totéž, jen o krok blíž
      if (dvermi(L, X, Z, dx, dz) || (k === 1 && zed(L, x, z, dx, dz) && jde(L, X, Z, dx, dz)) || uprahu(G, X, Z, dx, dz))
        return { co: 'krok', kam: [x + a, z + b] };
    }
  return null;
}
const zed = (L: Level, x: number, z: number, a: number, b: number) => [E_WALL, E_LOCK, E_SHUT].includes(L.edge(x, z, a, b) as never);

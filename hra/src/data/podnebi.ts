// Podnebí města: hodnoty krajů se mezi městy plynule přelévají. Za hranicí kraje tak nečeká jiná roční doba.
import { CITIES, MESTO } from './cities';
import { KRAJ } from './kraje';
import { project } from '../map/worldmap';
type M4 = [number, number, number, number];
/** Na kolik kilometrů se podnebí krajů míchá. */
const DOSAH = 420;
const Q: Record<string, M4> = {};
let B: [number, number, M4][] | null = null;
/** Teplota ve 14 h podle období (zima, jaro, léto, podzim) přímo v tom městě; malé místo ji má po městě, ke kterému patří. */
export function mrazM(id: string, kraj?: string): M4 {
  const u = id.split(/[~#]/)[0];
  if (Q[u]) return Q[u];
  const c = MESTO[u];
  if (!c) return (KRAJ[kraj || ''] || KRAJ.stred).mraz as M4;
  B ||= CITIES.map(m => [...project(m.lat, m.lon), KRAJ[m.kraj].mraz] as [number, number, M4]);
  const [x, z] = project(c.lat, c.lon),
    [a, b] = project(c.lat + 1, c.lon),
    // jeden stupeň šířky je 111 km
    km = 111 / Math.hypot(a - x, b - z),
    o: M4 = [0, 0, 0, 0];
  let s = 0;
  for (const [p, q, m] of B) {
    const d = (Math.hypot(p - x, q - z) * km) / DOSAH,
      w = Math.exp(-d * d * 2);
    if (w < 0.001) continue;
    s += w;
    for (let i = 0; i < 4; i++) o[i] += m[i] * w;
  }
  return (Q[u] = o.map(v => Math.round((v / s) * 10) / 10) as M4);
}

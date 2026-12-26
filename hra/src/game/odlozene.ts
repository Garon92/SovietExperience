// Co si hráč kde odložil: hromádka na zemi nebo cizí skříň. Nic se neztratí, místo je na plánu města i na mapě.
import type { Game } from './game';
import type { City, St } from '../core/state';
import { kgOf } from '../core/state';
import { mn } from '../core/rod';
/** Hromádka, kterou udělal hráč sám. */
export const HROMADKA = 'Odložené věci';
/** Hromádka u nohou, nebo o krok vedle; '' = tady nic neleží. */
export function uNohou(G: Game): string {
  const id = G.floor ? G.floor.lvl.id : 'ulice';
  let nej = '',
    D = 1.5;
  for (const [k, l] of Object.entries(G.c.boxes)) {
    const q = k.split('|');
    if (q[0] !== 'pytel' || q[1] !== id || q[3] !== HROMADKA || !l.length) continue;
    const [x, z] = q[2].split(',').map(Number),
      d = Math.hypot(x - G.me.x, z - G.me.z);
    if (d < D && G.lvl.los([G.me.x, G.me.z], [x, z])) ((nej = k), (D = d));
  }
  return nej;
}
/** Zapamatuje si, že do téhle skříně nebo hromádky dal hráč svoje věci. */
export function zapis(c: City, k: string) {
  if (!(c.odl ||= []).includes(k)) c.odl.push(k);
}
export interface Odlozeno {
  /** dům a vchod; na ulici chybí */ dum?: [number, number];
  /** dům/vchod/patro */ patro?: string;
  p?: [number, number];
  L: St[];
}
/** Kde všude v tom městě něco hráčova leží; prázdná místa se zapomenou. */
export function odlozeno(c: City | undefined): Odlozeno[] {
  if (!c?.odl) return [];
  c.odl = c.odl.filter(k => c.boxes[k]?.length);
  const o: Record<string, Odlozeno> = {};
  for (const k of c.odl) {
    const q = k.split('|'),
      kde = q[0] === 'pytel' ? q[1] : k.split(':')[0];
    if (kde === 'ulice') o[k] = { p: q[2].split(',').map(Number) as [number, number], L: c.boxes[k] };
    else {
      const [b, s] = kde.split('/').map(Number);
      (o[b + '/' + s] ||= { dum: [b, s], patro: kde, L: [] }).L.push(...c.boxes[k]);
    }
  }
  if (!c.odl.length) delete c.odl;
  return Object.values(o);
}
/** „12 kusů, 34 kg“ */
export const kolikJe = (L: St[]) =>
  `${mn(
    L.reduce((a, s) => a + s.n, 0),
    'kus',
    'kusy',
    'kusů'
  )}, ${Math.max(1, Math.round(kgOf(L)))} kg`;

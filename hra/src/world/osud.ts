// Osud domu: co se mu stalo ve válce a v zimách po ní. Čistá funkce ze zrnka domu; kreslí se podle ní skořápka i byty uvnitř.
import { hash, rng } from '../core/rng';
import type { Bld } from './panelak';
import { patro } from './domy';
import { Run, runs } from './plan';
export type Osud = 'pozar' | 'otevreny' | 'zasah' | 'ledopad' | 'porost' | 'zavej' | 'leseni' | 'panel';
export interface OsudDomu {
  d: Osud;
  /** vchod */ s: number;
  /** od patra do patra včetně */ f0: number;
  f1: number;
  /** která půlka vchodu: 0 levá, 1 pravá */ p: 0 | 1;
}
const MRAZ = new Set(['sever', 'ural', 'zsibir', 'vsibir', 'jakut', 'dalny']),
  TEPLO = new Set(['jih', 'kavkaz', 'asie', 'kazach']),
  PANEL = new Set(['p5', 'p9', 'vez']),
  DREVO = new Set(['drevak', 'mestan']);
/** Domy, kterým se může něco stát. */
export const maOsud = (b: Bld) => PANEL.has(b.kind) || DREVO.has(b.kind) || b.kind === 'stalinka';
/** `mimo` = vchod, kterému se nic stát nesmí (začíná tam hráč). */
export function osudDomu(b: Bld, mimo = -1): OsudDomu | null {
  if (b.osud !== undefined) return b.osud;
  if (!maOsud(b) || !b.styl) return (b.osud = null);
  const r = rng(hash(`${b.seed}/osud`)),
    R = b.ruin,
    zima = MRAZ.has(b.styl),
    drevo = DREVO.has(b.kind),
    S = b.tpl.map((_, s) => s).filter(s => s !== mimo && (b.top?.[s] ?? b.floors) > 1);
  if (!S.length || !r.ch(0.3 + R * 0.65)) return (b.osud = null);
  const d = r.w<Osud>({
      pozar: 10 + R * 34 + (drevo ? 10 : 0),
      otevreny: R > 0.3 ? 6 + R * 26 : 0,
      zasah: drevo ? 0 : 4 + R * 22,
      panel: PANEL.has(b.kind) ? 4 + R * 14 : 0,
      ledopad: zima ? 20 : TEPLO.has(b.styl) ? 0 : 8,
      porost: zima ? 0 : TEPLO.has(b.styl) ? 22 : 15,
      zavej: zima ? 10 : b.styl === 'kazach' || b.styl === 'asie' ? 12 : 3,
      leseni: R < 0.5 ? 12 : 4
    }),
    s = r.pick(S),
    top = b.top?.[s] ?? b.floors,
    f = r.int(1, Math.max(1, top - 1)),
    o: OsudDomu = { d, s, f0: f, f1: f, p: r.ch(0.5) ? 0 : 1 };
  if (d === 'pozar') ((o.f0 = r.int(0, Math.max(0, Math.min(3, top - 2)))), (o.f1 = Math.min(top - 1, o.f0 + r.int(1, 4))));
  else if (d === 'otevreny') ((o.f0 = r.int(1, Math.max(1, top - 2))), (o.f1 = r.ch(0.7) ? top - 1 : Math.min(top - 1, o.f0 + 2)));
  else if (d === 'zasah') o.f1 = Math.min(top - 1, f + 1);
  else if (d === 'panel') ((o.f0 = r.int(1, top - 1)), (o.f1 = o.f0));
  else if (d === 'ledopad') ((o.f0 = 0), (o.f1 = r.int(1, Math.min(4, top - 1))));
  else if (d === 'porost') ((o.f0 = 0), (o.f1 = r.int(1, Math.min(3, top - 1))));
  else if (d === 'zavej') ((o.f0 = 0), (o.f1 = 0));
  else ((o.f0 = 0), (o.f1 = Math.min(top - 1, r.int(1, 4))));
  return (b.osud = o);
}
/** Týká se osud tohohle úseku průčelí? tw = šířka vchodu. */
export const vOsudu = (o: OsudDomu | null | undefined, s: number, f: number, q: Run, tw: number) =>
  !!o && o.s === s && f >= o.f0 && f <= o.f1 && q.type !== 'schody' && (q.a + q.b < tw ? 0 : 1) === o.p;
/** Které byty na patře to odnesly. */
export function byty(b: Bld, s: number, f: number): Map<number, Osud> {
  const o = osudDomu(b),
    M = new Map<number, Osud>();
  if (!o || o.s !== s || f < o.f0 || f > o.f1) return M;
  const t = patro(b, s, f);
  for (const q of runs(t, 'F')) if (vOsudu(o, s, f, q, t.rows[0].length)) M.set(q.flat, o.d);
  return M;
}

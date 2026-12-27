// S kým se mluví, ten nikam nejde: ani když šel zrovna domů, ani mezi rozhovorem a obchodem. A vlak u nástupiště na hráče počká.
import type { Unit } from './units';
import type { P2 } from '../world/level';

/** Tak dlouho po rozhovoru ještě postojí, kdyby si hráč vzpomněl. */
const CHVILE = 5;
let K: { u: Unit; dal: P2[]; t: number } | null = null;
interface Hra {
  ui: { cur: string };
  mode: string;
  goalAct: unknown;
  me: Unit;
  units: Unit[];
}
/** Mluví se právě s někým, nebo se k němu hráč teprve jde? */
export const ceka = (u: Unit) => K?.u === u;
/** Zastaví člověka na nejbližší dlaždici a zapamatuje si, kam měl namířeno. */
export function pockej(u: Unit) {
  if (K?.u === u) return void (K.t = 0);
  rozejdi();
  K = { u, dal: u.path.slice(1), t: 0 };
  u.path = u.path.slice(0, 1);
}
/** Jde dál svou cestou, pokud ho mezitím něco nepopohnalo jinam. */
function rozejdi() {
  const k = K;
  K = null;
  if (k && k.dal.length && !k.u.path.length && !k.u.kryt && !k.u.crew && k.u.side === 'npc' && k.u.st !== 'mrtvy') k.u.goto(k.dal);
}
export function tikPockej(G: Hra, dt: number) {
  if (!K) return;
  if (!G.units.includes(K.u) || G.mode === 'boj') return void (K = null);
  K.t = G.ui.cur || G.mode === 'okno' || G.goalAct || G.me.path.length ? 0 : K.t + dt;
  if (K.t > CHVILE) rozejdi();
}
/** Okna, u kterých hráč nevnímá, že mu ujíždí vlak. */
export const zabran = (G: { ui: { cur: string } }) => !!K || ['talk', 'trade', 'trh', 'karty', 'nadrazi'].includes(G.ui.cur);

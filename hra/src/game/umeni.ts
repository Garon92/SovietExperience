// Vrcholné schopnosti, které pracují samy: co přinesou ráno a co změní městům.
import { domuLide } from './obyvatele';
import type { Hra } from './base';
import { S, City, um, dayN, clamp, stat } from '../core/state';
import { R } from '../core/rng';
/** Ráno: domácí chemik má po ruce drobnost navíc, zajatci si odpracují svobodu. `navrat` = dny na cestě už se tělu připsaly. */
export function denUmeni(G: Hra, N: string[], get: (i: string, n?: number) => void, navrat = false) {
  const c = G.c,
    d = dayN();
  if (um('cheKoure') && d % 3 === 0) get('kourovka');
  if (um('cheSvetlo') && d % 3 === 1) get('svetlice');
  if (um('chePen') && d % 5 === 0 && c.stations.lekar) get('penicilin');
  if (!navrat && um('cheZareni') && S.rad > 0) S.rad = clamp(S.rad - 25, 0, 100);
  const Z = (c.zaj || []).filter(x => x >= d);
  if (Z.length) {
    get('srot', Z.length * 3);
    get('prkna', Z.length * 2);
  }
  if (c.zaj && Z.length < c.zaj.length) {
    const n = c.zaj.length - Z.length;
    // kdo si to odpracoval, může jít; občas zůstane
    if (R.ch(0.4) && domuLide(1)) N.push('Zajatec si odpracoval svobodu a zůstal');
    else N.push(n > 1 ? `${n} zajatci si odpracovali svobodu` : 'Zajatec si odpracoval svobodu');
    c.zaj = Z;
  }
}
/** Zajatec jde na pět dní pracovat na dvůr. */
export function zajmi(c: City) {
  (c.zaj ||= []).push(dayN() + 5);
  if (c.zaj.length > 6) c.zaj.shift();
  stat('zajatcu');
}
/** O kolik jede dvůr rychleji díky zajatcům. */
export const zajK = (c: City) => 1 + Math.min(5, (c.zaj || []).filter(x => x >= dayN()).length) * 0.06;

// Vrcholné schopnosti, které pracují samy: co přinesou ráno a co změní městům.
import { domuLide } from './obyvatele';
import type { Hra } from './base';
import { S, City, has, um, spolu, dayN, stat } from '../core/state';
import { R } from '../core/rng';
type Dej = (i: string, n?: number) => void;
/** Ráno: domácí chemik má po ruce drobnost navíc, ať je kdekoliv, a dvůr, u kterého hráč stojí, má za sebou další den. */
export function denUmeni(G: Hra, N: string[], get: Dej) {
  const d = dayN();
  ranoChemika(get, d);
  if (um('cheZareni')) S.rad = 0;
  vynosUmeni(G.c, get, d);
  propustZaj(G.c, N);
}
/** Co si domácí chemik ráno namíchá. Je to jeho, ne dvora: na cestě to má v batohu. */
export function ranoChemika(get: Dej, d: number) {
  if (um('cheKoure') && has(S.inv, 'kourovka') < 3) get('kourovka');
  if (um('cheSvetlo') && has(S.inv, 'svetlice') < 3) get('svetlice');
}
/** Co za jeden den přibude na dvoře: ošetřovna uvaří lék a zajatci si odpracují kus svobody. Patří to k místu, ne k hráči. */
export function vynosUmeni(c: City, get: Dej, d: number) {
  if (um('chePen') && d % 3 === 0 && c.stations.lekar) get('penicilin');
  const n = (c.zaj || []).filter(x => x >= d).length;
  if (n) {
    get('srot', n * 3);
    get('prkna', n * 2);
  }
}
/** Komu lhůta vypršela, může jít. Každý jednou. */
export function propustZaj(c: City, N: string[]) {
  const Z = (c.zaj || []).filter(x => x >= dayN());
  if (c.zaj && Z.length < c.zaj.length) {
    const n = c.zaj.length - Z.length;
    // kdo si to odpracoval, může jít; občas zůstane
    if (R.ch(0.4) && domuLide(1)) N.push('Zajatec si odpracoval svobodu a zůstal');
    else N.push(n > 1 ? `${n} zajatci si odpracovali svobodu` : 'Zajatec si odpracoval svobodu');
    c.zaj = Z;
  }
}
/** Kolik zajatců se na dvoře uhlídá. */
const ZAJ = 6;
/** Zajatec jde na pět dní pracovat na dvůr. Kde už jich je plno, tam odejde ten, kdo je tu nejdéle; vrátí, co k tomu říct. */
export function zajmi(c: City): string {
  c.zaj = (c.zaj || []).filter(x => x >= dayN());
  const plno = c.zaj.length >= ZAJ;
  if (plno) c.zaj.shift();
  c.zaj.push(dayN() + (spolu('velZajatci') ? 8 : 5));
  stat('zajatcu');
  return plno ? `Víc než ${ZAJ} jich neuhlídáš. Nejstarší zajatec je volný` : '';
}
/** O kolik jede dvůr rychleji díky zajatcům. */
export const zajK = (c: City) => 1 + Math.min(5, (c.zaj || []).filter(x => x >= dayN()).length) * 0.06;

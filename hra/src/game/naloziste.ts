// Ložiska na plánu města: co se kde těží, kdo na ně dosáhne rypadlem a cesta k nim. Žádné se nikdy nevytěží.
import type { P2 } from '../world/level';
import type { Entry, Estate } from '../world/estate';
import { jmHaldy, naHalde } from '../data/vyroba';
import { jmenoDomu } from '../world/domy';
import type { Hra } from './base';
import { zvenku } from './misto';
import { spech } from './plizeni';
import { dosahDveri, mistoProRypadlo } from './yard';

export interface Naloziste {
  h: Estate['heaps'][number];
  cs: string;
  ic: string;
  /** střed na zemi */ p: P2;
  /** kolikrát rychleji tu rypadlo kope */ q: number;
  /** hráčovo rypadlo už tu stojí */ kope: boolean;
}
export const naloziste = (G: Hra): Naloziste[] =>
  G.city.heaps.map(h => ({ h, cs: jmHaldy(h), ic: naHalde(h)?.ic || 'lopata', p: [h.x + 1.5, h.z + 1.5], q: h.q || 1, kope: !!G.yard?.kope(h) }));
/** Odkud by sem rypadlo dosáhlo: ze svého dvora hned, jinak z nejbližšího vchodu, který by hráč musel získat. */
export function rypadloU(G: Hra, h: Naloziste['h']): { moje: boolean; en?: Entry } {
  const c = G.c,
    b = c.base,
    doma = (e: Entry) => b.b >= 0 && e.b === b.b && e.sec === b.sec,
    svuj = (e: Entry) => doma(e) || !!c.houses[e.b + '/' + e.sec]?.mine,
    dal = (e: Entry) => Math.hypot(e.out[0] - h.x - 1, e.out[1] - h.z - 1),
    uz = (x: number, z: number) => !!G.yard?.inZone(x, z),
    L = [...G.city.entries].sort((a, b) => dal(a) - dal(b));
  if (G.yard ? mistoProRypadlo(G.city, h, uz) : false) return { moje: true, en: L.find(svuj) };
  return {
    moje: false,
    en: L.find(e => {
      const sem = dosahDveri(G.city, e, false);
      return !svuj(e) && mistoProRypadlo(G.city, h, (x, z) => uz(x, z) || sem(x, z));
    })
  };
}
/** Totéž slovy na kartu. */
export function rypadloTx(G: Hra, n: Naloziste): string {
  if (n.kope) return 'Kope tu tvoje rypadlo.';
  const { moje, en } = rypadloU(G, n.h);
  return moje
    ? 'Rypadlo sem můžeš postavit hned.'
    : en
      ? `Na rypadlo potřebuješ vchod: ${jmenoDomu(G.city.blds[en.b], en.sec)}.`
      : 'Rypadlo sem nedosáhne, jde to jen rukama.';
}
const pole = (h: Naloziste['h']): P2[] => [0, 1, 2].flatMap(z => [0, 1, 2].map((x): P2 => [h.x + x, h.z + z]));
/** Cesta ulicí až na dosah. */
export const cestaK = (G: Hra, od: P2, h: Naloziste['h']) =>
  G.city.lvl.mine(() => G.city.lvl.path([Math.floor(od[0]), Math.floor(od[1])], pole(h), { near: true }));
/** Dojde k ložisku a zůstane u něj stát. */
export const dojdiKNalozisti = (G: Hra, h: Naloziste['h'], beh = spech(G)) =>
  zvenku(G, () => G.act(pole(h), true, () => {}, beh), [h.x + 1, h.z + 1], beh);

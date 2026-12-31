// Rok má 28 dní a čtyři období po sedmi. Tady se počítá, kde v něm hráč je a co které období v jeho městě znamená.
import { S, cityS, dayN, mrazS, obdobi, tuzsi } from '../core/state';
import { sezona } from '../world/sezona';
import { hodiny, slunce } from './nebe';
import { STAVC, stavCest } from './doprava';
export const ROK = 28,
  TYDEN = 7;
/** Kolikátý rok hry je. První je 1. */
export const rok = (d = dayN()) => Math.floor((d - 1) / ROK) + 1;
/** Kolikátý den období: 1 až 7. */
export const denObdobi = (d = dayN()) => ((d - 1) % TYDEN) + 1;
/** Za kolik dní přijde další období, nebo nový rok. */
export const doObdobi = (d = dayN()) => TYDEN + 1 - denObdobi(d),
  doRoku = (d = dayN()) => ROK - ((d - 1) % ROK);
/** „zítra“, „za 3 dny“ */
export const zaDni = (n: number) => (n <= 1 ? 'zítra' : `za ${n} ${n < 5 ? 'dny' : 'dní'}`);
export interface Doba {
  /** kolik bývá v noci a ve dne */ od: number;
  do: number;
  /** jak dlouho je světlo v nejkratším a v nejdelším dni období, v hodinách */ svetlo: [number, number];
  cesty: string;
  cestyIc: string;
  cestyT: string;
  pole: string;
  led: boolean;
  /** o kolik je tahle zima tužší než první */ tuzsi: number;
}
/** Jak dlouho je ten den světlo, v hodinách. Stejně to ukazují hodiny vedle mapy. */
export const svetloDne = (d = dayN()): number => {
  const h = hodiny(undefined, d);
  return h.up == null ? (slunce(12.6, undefined, d) > 0 ? 24 : 0) : h.dark! - h.up;
};
/** Co období `o` znamená ve městě, kde hráč je. Všechno se počítá stejnými pravidly, podle kterých pak hra jede. */
export function coDoba(o: number): Doba {
  const c = cityS(),
    // to období, které teprve přijde: po podzimu je zima už příští, a ta je tužší
    ted = obdobi(),
    prvni = dayN() - denObdobi() + 1 + ((o - ted + 4) % 4) * TYDEN,
    d = prvni + 3,
    t = tuzsi((d - 1) * 1440),
    m = mrazS()[o] - t,
    z = sezona(c?.kraj || 'stred', o),
    // den se během týdne mění, na severu i o hodiny: jeden prostřední den by lhal
    L = Array.from({ length: TYDEN }, (_, i) => svetloDne(prvni + i)),
    s = stavCest(S.city, S.city, o);
  return {
    od: Math.round(m - 6),
    do: Math.round(m + 6),
    svetlo: [Math.min(...L), Math.max(...L)],
    cesty: STAVC[s][0].toLowerCase(),
    cestyIc: STAVC[s][1],
    cestyT: STAVC[s][2],
    // stejně to má dvůr: v zimě a pod sněhem pole stojí, na podzim dá o kus víc
    pole: o === 0 || !z.rost ? 'stojí' : o === 3 ? 'dají víc' : 'rostou',
    led: z.led,
    tuzsi: t
  };
}
/** Ráno nového roku. Ohlásí se jednou, i když ho hráč strávil na cestě. */
export function denRoku(N: string[]) {
  const r = rok();
  if (r <= (S.stats.rok || 1)) return;
  S.stats.rok = r;
  N.push('Nový rok. Body postavy můžeš přerozdělit');
}

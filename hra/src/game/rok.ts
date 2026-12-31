// Rok má 28 dní a čtyři období po sedmi. Tady se počítá, kde v něm hráč je a co které období v jeho městě znamená.
import { S, cityS, dayN, mrazS, obdobi, tuzsi } from '../core/state';
import { sezona } from '../world/sezona';
import { hodiny } from './nebe';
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
  /** jak dlouho je světlo, v hodinách */ svetlo: number;
  cesty: string;
  cestyIc: string;
  cestyT: string;
  pole: string;
  led: boolean;
  /** o kolik je tahle zima tužší než první */ tuzsi: number;
}
/** Co období `o` znamená ve městě, kde hráč je. Všechno se počítá stejnými pravidly, podle kterých pak hra jede. */
export function coDoba(o: number): Doba {
  const c = cityS(),
    // to období, které teprve přijde: po podzimu je zima už příští, a ta je tužší
    ted = obdobi(),
    d = dayN() - denObdobi() + 1 + ((o - ted + 4) % 4) * TYDEN + 3,
    t = tuzsi((d - 1) * 1440),
    m = mrazS()[o] - t,
    z = sezona(c?.kraj || 'stred', o),
    h = hodiny(undefined, d),
    s = stavCest(S.city, S.city, o),
    leto = o === 2 || (o === 1 && m > 0);
  return {
    od: Math.round(m - 6),
    do: Math.round(m + 6),
    svetlo: h.up == null ? (leto ? 24 : 0) : Math.round(h.dark! - h.up),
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

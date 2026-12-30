// Roční období v kraji: kolik je sněhu, jestli je listí a jakou má barvu. Modely stromů si to čtou při stavbě.
import { KRAJ } from '../data/kraje';
import { clamp } from '../core/rng';
export interface Sezona {
  /** 0 zima, 1 jaro, 2 léto, 3 podzim */ obd: number;
  /** Co dělají rostliny: totéž co období, ale pod sněhem je vždycky zima. V tundře v březnu nic nekvete. */ rost: number;
  /** 0 až 1 */ snih: number;
  /** 0 až 1: kolik je na stromech listí */ list: number;
  barvy: string[];
  /** je voda zamrzlá, že unese člověka */ led: boolean;
  /** mrzne: rampouchy, led v kašně, kry u trupu */ mrzne: boolean;
}
export const SEZ: Sezona = { obd: 0, rost: 0, snih: 1, list: 0, barvy: ['#4d6331'], led: true, mrzne: true };
/** Ve městě, kde hráč je, rozhoduje podnebí města, ne průměr kraje. Doplní ho hra. */
export const podneb = { f: null as null | ((kraj: string, obd: number) => number | undefined) };
export function sezona(kraj: string, obd: number): Sezona {
  const t = podneb.f?.(kraj, obd) ?? KRAJ[kraj]?.mraz[obd] ?? -11;
  const list =
    obd === 2
      ? clamp((t + 1) / 9, 0, 1)
      : obd === 1
        ? clamp((t - 2) / 9, 0, 0.75)
        : obd === 3
          ? clamp((t + 1) / 12, 0, 0.7)
          : clamp((t - 2) / 14, 0, 0.45);
  const snih = clamp((4 - t) / 10, 0, 1);
  return {
    obd,
    rost: snih > 0.5 ? 0 : obd,
    snih,
    list,
    barvy:
      obd === 3
        ? ['#a8782c', '#b8902f', '#8f5a26', '#7a6a30']
        : obd === 1
          ? ['#7d9440', '#8aa04a', '#6b8438']
          : ['#4d6331', '#5a7038', '#41562c', '#66783c'],
    led: t <= -8,
    mrzne: t < -1
  };
}
/** Leží venku sníh? Podle toho se kreslí a chová, co je ze sněhu. */
export const lezi = (snih: number) => snih > 0.45;
export const jeSnih = () => lezi(SEZ.snih);
export const nastavSezonu = (s: Sezona) => Object.assign(SEZ, s);

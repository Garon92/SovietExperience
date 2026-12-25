// Zakládání měst: tady se rozhodne, jaká stavebnice, velikost a čtvrť místu patří.
import type { City } from '../core/state';
import type { City as MestoD } from '../data/cities';
import { jeMale } from '../data/mista';
/** Vyplní ho game.ts, ať se moduly neimportují do kruhu. */
export const zapomen = { nove: null as any as (id: string, seed: number, danger: number, m: MestoD) => City };
/** 1 malé místo, 2 město, 3 velké město nebo jeho část (víc lidí i nebezpečí na ulici). */
export const velikost = (m: MestoD) => (jeMale(m.id) ? 1 : m.n >= 22 ? 3 : 2);

// Zakládání měst: tady se rozhodne, jaká stavebnice, velikost a čtvrť místu patří.
import type { City } from '../core/state';
import type { City as MestoD } from '../data/cities';
import { jeMale, jeCast } from '../data/mista';
/** Vyplní ho game.ts, ať se moduly neimportují do kruhu. */
export const zapomen = { nove: null as any as (id: string, seed: number, danger: number, m: MestoD) => City };
/** 1 malé, 2 střední, 3 velké. */
export const velikost = (m: MestoD) => (jeMale(m.id) ? 1 : m.pop >= 4 && !jeCast(m.id) ? 3 : 2);

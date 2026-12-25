// Tváře lidí ve hře: 160 podob složených skládačkou podle čísla. Atlas assets/lide.webp pálí tools/kiln/lide.mjs.
import { rng } from '../../core/rng';
import type { Tvar } from '../../core/state';
export const LIDI = 160,
  LW = 16;
/** Číslo tváře → podoba. Sudé jsou muži, liché ženy; posledních 48 má tmavší pleť i oči (jih a střední Asie). */
export function tvarLidi(i: number): Tvar {
  const r = rng(9100 + i * 17),
    z = i % 2 === 1,
    jih = i >= LIDI - 48,
    vek = r.w({ 0: 20, 1: 36, 2: 27, 3: 17 }) as any,
    v = +vek as 0 | 1 | 2 | 3,
    t: Tvar = {
      vek: v,
      tvar: r.pick(['hubeny', 'kulaty', 'hranaty', 'dlouhy'] as const),
      nos: r.int(0, 2) as any,
      kuze: (jih ? r.pick([2, 3, 4, 3]) : r.pick([0, 1, 1, 0, 2])) as any,
      oci: (jih ? r.pick([2, 4, 4]) : r.int(0, 3)) as any,
      barva: (v === 3 ? r.pick([5, 6, 6]) : v === 2 && r.ch(0.35) ? 5 : jih ? r.pick([0, 0, 1]) : r.pick([0, 1, 1, 2, 3, 4])) as any,
      odev: r.pick(['vatnik', 'kabat', 'kozich', 'parka', 'bunda'] as const),
      svetlo: r.pick(['ohen', 'ohen', 'zima'] as const),
      bg: r.int(0, 5),
      hlava: [r.f(-0.42, 0.42), r.f(-0.04, 0.08), r.f(-0.07, 0.07)]
    };
  if (z) {
    t.zena = 1;
    t.vlasy = v === 3 ? r.pick(['kratke', 'delsi', 'cop'] as const) : r.pick(['dlouhe', 'cop', 'delsi', 'patka', 'dlouhe'] as const);
    t.cepice = r.pick((v >= 2 ? ['satek', 'satek', 'ne', 'kulich', 'usanka'] : ['ne', 'ne', 'kulich', 'satek', 'kapuce', 'usanka']) as any);
  } else {
    t.vlasy = v === 3 ? r.pick(['ne', 'ne', 'kratke'] as const) : r.pick(['jezek', 'kratke', 'kratke', 'patka', 'delsi'] as const);
    t.vousy =
      v === 0
        ? r.pick(['ne', 'ne', 'strniste'] as const)
        : r.pick(['ne', 'strniste', 'knir', 'kozi', 'kratke', 'plne', v === 3 ? 'dlouhe' : 'strniste'] as const);
    t.cepice = r.pick(['ne', 'ne', 'usanka', 'kulich', 'kepka', 'kapuce', r.ch(0.4) ? 'helma' : 'ne'] as const);
  }
  // starší žena s krátkými vlasy pod čepicí: ať jí jsou šediny vidět
  if (z && v === 3 && t.vlasy === 'kratke' && (t.cepice === 'usanka' || t.cepice === 'kulich' || t.cepice === 'kapuce')) t.vlasy = 'delsi';
  // hladce oholený muž s dlouhými vlasy by v malém kolečku vypadal jako žena
  if (!z && t.vlasy === 'delsi' && (t.vousy === 'ne' || t.vousy === 'strniste')) t.vlasy = 'patka';
  if (r.ch(0.13)) t.jizva = 1;
  if (r.ch(0.1)) t.omrzlina = 1;
  if (r.ch(0.14)) t.saze = 1;
  if (r.ch(v >= 2 ? 0.26 : 0.12)) t.bryle = 1;
  return t;
}

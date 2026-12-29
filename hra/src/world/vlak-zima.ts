// Zima na vlaku: čepice sněhu na střechách, převisy a rampouchy u okapů. Jen tam, kde venku opravdu leží sníh.
import type { GB } from '../render/geo';
import { rng } from '../core/rng';
import { SEZ } from './sezona';
import { dk, lp, nz, nz2, patch, type C3, type V3 } from './props-street';
import { rampouchy } from './dominanty';

/** Lesk sněhu, stejný jako na domech. */
const LESK = -0.26;
/** Na malých obrázcích by čepice zakryly, čím se vagony liší: fotí se bez sněhu. */
let bez = false;
export function bezSnehu<T>(f: () => T): T {
  bez = true;
  try {
    return f();
  } finally {
    bez = false;
  }
}
export const zima = () => !bez && SEZ.snih > 0.55;
const SNIH = (p: V3): C3 => dk('#cfdbe6', 0.86 + 0.2 * nz(p[0] * 2.3, p[1] * 4, p[2] * 2.7));
/** Čepice na klenuté střeše: y nad okapem, h klenutí, hz půlšířka. Vítr ji ohlodal, k předku je tenčí. */
export function cepice(
  g: GB,
  x0: number,
  x1: number,
  hz: number,
  y: number,
  h: number,
  s: number,
  o: { okap?: number; tl?: number; ramp?: boolean; stred?: number } = {}
) {
  // prettier-ignore
  if (!zima()) return;
  const r = rng(Math.round(Math.abs(s) * 977) + 5),
    n = Math.max(6, Math.round((x1 - x0) * 1.6)),
    tl = o.tl ?? 0.1,
    K = o.okap ?? 0.94,
    Y = (z: number) => y + h * (1 - (z / hz) ** 2),
    /** kam na které straně čepice sahá: místy sjela a zbyl holý plech */ kraj = (u: number, sd: number) =>
      hz * Math.min(K, 0.42 + 0.95 * nz2(u * (x1 - x0) * 0.42 + s * 3.1 + sd * 7, sd * 3 + s, 2.2)),
    vyska = (u: number) => tl * (0.5 + 0.9 * nz(u * (x1 - x0) * 0.8 + s, 3, 1)) * Math.min(1, u * 9, (1 - u) * 9);
  patch(
    g,
    8,
    n,
    (a, v) => {
      const u = v,
        w = a * 2 - 1,
        z = w * kraj(u, w < 0 ? -1 : 1),
        t = vyska(u) * (1 - Math.abs(w) ** 5);
      return [lp(x0 + 0.05, x1 - 0.05, u), Y(z) + 0.012 + t, z];
    },
    SNIH,
    { e: LESK }
  );
  // převis u okapu tam, kde čepice došla až na kraj, a pod ním rampouchy
  if (o.ramp !== false)
    for (const sd of [-1, 1])
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        if (kraj(u, sd) < hz * (K - 0.03)) continue;
        const X = lp(x0, x1, u);
        rampouchy(g, r, [X - 0.24, y - 0.01, sd * (hz - 0.02)], [X + 0.24, y - 0.01, sd * (hz - 0.02)], r.int(1, 3), 0.3);
      }
}
/** Závěj na vodorovné ploše: plošina, uhlí, střecha budky. */
export function zavej(g: GB, x0: number, x1: number, z0: number, z1: number, y: number, tl: number, s: number) {
  if (!zima()) return;
  patch(
    g,
    7,
    5,
    (a, v) => {
      const e = Math.min(1, Math.min(a, 1 - a) * 5) * Math.min(1, Math.min(v, 1 - v) * 4);
      return [lp(x0, x1, v), y + 0.008 + tl * e * (0.35 + 0.9 * nz2(a * 3 + s, v * 3, s * 0.7)), lp(z0, z1, a)];
    },
    SNIH,
    { e: LESK }
  );
}

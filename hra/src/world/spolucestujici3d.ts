// Co si s sebou do vlaku přinesli cizí lidé: deka přes spícího, kufr nebo ranec pod lůžkem, mokrý kabát na háčku.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { kv, nos } from './dominanty';
import { dk, patch, pipe } from './props-street';
type V3 = [number, number, number];
const lp = (a: number, b: number, t: number) => a + (b - a) * t,
  DEKY = ['#4b4c45', '#5a4537', '#3e4a50', '#565039', '#4a3d42'],
  PRUHY = ['#8a7f62', '#6e3b30', '#7d8478'],
  KABATY = ['#33352f', '#3b3029', '#2c333b', '#4a4334', '#2d2b2b'],
  KUFRY = ['#5f3f26', '#4a3022', '#4d4f3a', '#5a2f26', '#39464b'];
/** Deka přes ležícího. Leží podél osy x, hlavou k −x; nula je vršek matrace. */
export function deka(g: GB, r: Rng) {
  const c = r.pick(DEKY),
    p = r.pick(PRUHY),
    s = r.f(0, 9),
    stoc = r.f(-0.05, 0.05);
  patch(
    g,
    12,
    16,
    (u, v) => {
      const z = lp(0.43, -0.43, u),
        x = lp(-0.46 + 0.03 * Math.sin(u * 7 + s), 0.87, v),
        q = Math.abs(z - stoc * v),
        // hrudník, kolena, špičky nohou
        telo = 0.52 - 0.05 * Math.min(1, Math.max(0, (v - 0.3) / 0.5)) + 0.05 * Math.exp(-(((v - 0.92) / 0.08) ** 2)),
        h = telo * Math.exp(-((q / 0.325) ** 5)),
        okraj = q > 0.38 ? -0.6 * (q - 0.38) : 0;
      return [x, 0.045 + h + okraj + 0.014 * Math.sin(x * 21 + s) * Math.sin(z * 17 + s) + (v < 0.02 ? -0.03 : 0), z] as V3;
    },
    (_, u, v) => dk(v > 0.05 && v < 0.1 ? p : v > 0.13 && v < 0.155 ? p : c, 0.82 + 0.2 * Math.sin(u * 19 + v * 23 + s) ** 2),
    { flat: false }
  );
}
/** Kabát na háčku, visí v rovině xy a kouká k +z. Lem je mokrý. */
export function kabat(g: GB, r: Rng) {
  const c = r.pick(KABATY),
    s = r.f(0, 9),
    L = r.f(0.82, 1);
  nos(g, [0, 0.03, -0.02], [0, 0.03, 0.05], 0.015, 0.015, '#8a8468');
  patch(
    g,
    9,
    11,
    (u, v) => {
      const w = lp(0.09, 0.21, Math.min(1, v * 3.2)) + 0.045 * v,
        x = lp(-1, 1, u);
      return [x * w, -v * L, 0.05 + 0.05 * (1 - x * x) + 0.022 * v * Math.sin(u * 15 + s)] as V3;
    },
    (_, u, v) => dk(c, (v > 0.84 ? 0.75 : 1.2 + 0.15 * Math.sin(u * 15 + s)) * (Math.abs(u - 0.5) < 0.03 ? 0.7 : 1)),
    { both: true }
  );
  // rukávy
  for (const q of [-1, 1])
    pipe(
      g,
      [
        [q * 0.17, -0.1, 0.06],
        [q * 0.235, -0.3, 0.075],
        [q * 0.24, -0.62, 0.08]
      ],
      [0.05, 0.05, 0.04],
      dk(c, 0.8),
      { seg: 7, cap: true }
    );
}
/** Kufr, ranec nebo pytel u lůžka; střed na zemi, delší strana podél x. */
export function zavazadlo(g: GB, r: Rng) {
  const d = r.int(0, 2),
    c = r.pick(KUFRY);
  if (d < 2) {
    const w = r.f(0.46, 0.56),
      h = r.f(0.17, 0.22);
    kv(g, 0, 0, 0, w, h, 0.32, dk(c, 1), { b: 0.02 });
    // provaz místo zámku, nebo dva řemeny
    for (const x of d ? [-w * 0.26, w * 0.26] : [0.02]) kv(g, x, -0.004, 0, 0.028, h + 0.01, 0.33, d ? '#2d1c12' : '#8d8262', { b: 0.004 });
    pipe(
      g,
      [
        [-0.07, h * 0.55, 0.16],
        [-0.05, h * 0.62, 0.2],
        [0.05, h * 0.62, 0.2],
        [0.07, h * 0.55, 0.16]
      ],
      0.011,
      '#241710',
      { seg: 4 }
    );
    return;
  }
  // ranec z plachty uvázaný nahoře
  const s = r.f(0, 9);
  patch(
    g,
    14,
    8,
    (u, v) => {
      const a = u * Math.PI * 2,
        q = 0.2 * Math.sin(Math.min(1, v * 1.12) * Math.PI) ** 0.55 * (1 + 0.1 * Math.sin(a * 3 + s)) + 0.015;
      return [Math.cos(a) * q * 1.2, v * 0.3, -Math.sin(a) * q] as V3;
    },
    (_, u, v) => dk('#6a6350', 0.7 + 0.25 * Math.sin(u * 25 + s) ** 2 - 0.15 * (1 - v)),
    {}
  );
  for (const q of [-1, 1]) nos(g, [0, 0.3, 0], [q * 0.09, 0.37, 0.03 * q], 0.05, 0.03, dk('#6a6350', 0.8));
}
/** Boty vedle sebe, špičkami od lůžka. */
export function boty(g: GB) {
  for (const q of [-0.07, 0.07]) {
    kv(g, q, 0, 0.03, 0.085, 0.07, 0.25, '#221c18', { b: 0.02 });
    kv(g, q, 0.06, -0.05, 0.095, 0.2, 0.1, '#29221d', { b: 0.03 });
  }
}

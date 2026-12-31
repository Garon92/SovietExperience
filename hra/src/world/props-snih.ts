// Co po sobě nechá velká vánice: hřebeny závějí, auta pod sněhem, prokopaná cesta ke dveřím a lano přes dvůr.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { blob, dk, lp, mx, nz, patch, sst } from './props-street';
import type { C3, V3 } from './props-street';
import { lano, nos } from './dominanty';
import { AUTA3D } from './auta3d';

export const DEF_SNIH = {
  zavej_hreben: { w: 6, d: 3, h: 1.4, solid: true, cs: 'Závěj' },
  zavej_auto: { w: 5, d: 3, h: 1.6, solid: true, box: 'kufr', cs: 'Auto pod sněhem' },
  zavej_vlnky: { w: 5, d: 3, h: 0.2, solid: false, cs: 'Závěje' },
  an2_zavaty: { w: 11, d: 15, h: 4, solid: true, box: 'kufr', cs: 'Zavátý An-2' },
  zavej_bok: { w: 1, d: 4, h: 1.5, solid: true, cs: 'Prokopaná závěj' },
  lano_kul: { w: 4, d: 1, h: 1.5, solid: false, cs: 'Lano' },
  lucerna_snih: { w: 1, d: 1, h: 0.9, solid: true, cs: 'Lucerna ve sněhu' }
};
export const SVETLA_SNIH = { lucerna_snih: { color: 0xffb45c, int: 7, dist: 9, y: 0.75, flicker: 0.35 } };

/** Sníh: v prohlubni modrý, na hraně skoro bílý. */
const S = (p: V3, h = 1): C3 => mx(dk('#a9bccd', 0.94), '#dde6ee', sst(0, h, p[1]) * 0.75 + 0.3 * nz(p[0] * 4, p[1] * 6, p[2] * 4));
/** Přesyp: na návětří dlouhý a hladký, na závětří strmý s převislou hranou. Leží od -w/2 do w/2. */
function presyp(g: GB, w: number, d: number, h: number, s: number, o: { nu?: number; nv?: number } = {}) {
  const vrch = (u: number) => (1 - Math.abs(2 * u - 1) ** 2.6) * (0.72 + 0.5 * nz(u * 2.6 + s, 1.3)),
    hrana = (u: number) => 0.12 * d + 0.22 * d * (nz(u * 2.2 + s, 7) - 0.5);
  // návětrná strana se zvlněním od větru
  patch(
    g,
    o.nu || 26,
    o.nv || 12,
    (u, v) => {
      const k = vrch(u),
        z1 = hrana(u),
        z = lp(-d / 2, z1, v);
      return [lp(-w / 2, w / 2, u), h * k * v ** 1.55 + 0.035 * Math.sin(v * 21 + nz(u * 5, s) * 7) * k * (1 - v), z];
    },
    p => S(p, h),
    { flip: true, e: -0.1 }
  );
  // závětří: sráz pod hranou, dole se rozsype
  patch(
    g,
    o.nu || 26,
    7,
    (u, v) => {
      const k = vrch(u),
        z1 = hrana(u);
      return [lp(-w / 2, w / 2, u), h * k * (1 - v) ** 1.25, lp(z1, z1 + (d / 2 - z1) * (0.35 + 0.65 * k), v ** 0.62) + 0.07 * k * Math.sin(v * 3.1)];
    },
    p => S([p[0], p[1] * 0.75, p[2]], h),
    { flip: true, e: -0.1 }
  );
}
const LAK = ['#5b6f62', '#7c3a30', '#8a8468', '#3f566c', '#73664c'];
export const SNEHOVE: Record<string, (g: GB, r: Rng, o: { on?: boolean; broken?: boolean }) => void> = {
  zavej_hreben(g, r) {
    const s = r.f(0, 40);
    presyp(g, 6, 3, r.f(0.95, 1.35), s);
    // co vítr strhl a zavál
    const k = r.int(0, 3);
    if (k === 1) {
      nos(g, [1.3, 0.2, 0.1], [1.62, 1.75, -0.1], 0.07, 0.07, '#5d4a35', { cap: false });
      g.at(1.58, 1.4, -0.06, g => g.box(0.62, 0.42, 0.04, '#b7ab86', { j: 0.1 }), 0.3);
    } else if (k === 2) for (let i = 0; i < 4; i++) nos(g, [-1.9 + i * 0.7, 0.3, 0.2], [-1.86 + i * 0.7, 1.15 + r.f(-0.15, 0.15), 0.2], 0.09, 0.03, '#6b563e', { cap: false });
    else if (k === 3) for (let i = 0; i < 6; i++) nos(g, [0.6, 0.5, 0], [0.6 + Math.cos(i * 1.1) * 0.8, 1.2 + r.f(0, 0.5), Math.sin(i * 1.1) * 0.5], 0.03, 0.03, '#43372b', { cap: false }); // prettier-ignore
  },
  zavej_auto(g, r) {
    const s = r.f(0, 40),
      c = r.pick(LAK);
    // kabina, kapota a kus boku, které vítr obnažil
    g.at(0, 0, 0, g => {
      g.at(-0.2, 0.62, 0, g => g.box(3.7, 0.42, 1.5, c, { j: 0.05 }));
      g.at(0.1, 1.02, 0, g => g.box(1.9, 0.5, 1.34, c, { j: 0.05 }));
      // okna namrzlá zevnitř
      g.at(0.1, 1.09, 0.68, g => g.box(1.6, 0.32, 0.02, '#8fa3ae', { e: -0.7, j: 0.03 }));
      g.at(1.07, 1.09, 0, g => g.box(0.02, 0.32, 1.12, '#8fa3ae', { e: -0.7, j: 0.03 }));
      // světlomet a nárazník
      g.at(1.68, 0.74, 0.5, g => g.box(0.05, 0.17, 0.22, '#d8d2b8', { e: -0.6 }));
      g.at(1.7, 0.5, 0, g => g.box(0.08, 0.1, 1.5, '#8d8f8c'));
      nos(g, [-1.4, 1.0, 0.5], [-1.52, 2.05, 0.54], 0.02, 0.02, '#2b2c2c', { cap: false });
      g.at(-1.5, 1.86, 0.6, g => g.box(0.26, 0.14, 0.015, '#a8392c', { e: -0.2 }), 0.4);
      nos(g, [0.95, 1.05, 0.72], [1.1, 1.12, 0.84], 0.04, 0.06, '#23282b');
    });
    // čepice na střeše a na kapotě
    for (const [x, y, w, d, h] of [
      [0.1, 1.24, 2.05, 1.5, 0.3],
      [1.35, 0.8, 1, 1.5, 0.22],
      [-1.45, 0.8, 1.1, 1.5, 0.3]
    ] as const)
      // prettier-ignore
      patch(
        g,
        10,
        8,
        (u, v) => {
          const a = 2 * u - 1,
            b = 2 * v - 1,
            k = (1 - a ** 6) * (1 - b ** 6);
          return [x + (a * w) / 2, y + h * k ** 0.5 * (0.8 + 0.4 * nz(u * 3 + s, v * 3)), (b * d) / 2];
        },
        p => S([p[0], p[1] - y + 0.35, p[2]], 0.6),
        { flip: true, e: -0.1 }
      );
    // návěj zezadu až po střechu
    g.at(0, 0, -0.55, g => presyp(g, 5, 2.5, 1.12, s));
    g.at(-1.2, 0, 0.75, g => presyp(g, 2.4, 1.5, 0.55, s + 9, { nu: 14, nv: 8 }));
  },
  // dvouplošník, který už nevzlétl; v létě stojí jen tak, v zimě má na křídlech závěj a po břicho ho drží sníh
  an2_zavaty(g, r, o) {
    const s = r.f(0, 40);
    g.push();
    AUTA3D.an2(g, r, { st: 46, vrak: o.broken });
    g.pop();
    if (!o.on) return;
    // stejná poloha, v jaké stojí trup: čumákem nahoru
    g.push().t(2.2, 0.34, 0).rz(0.2).t(-1.6, 1.5, 0);
    for (const [x0, x1, y, z0, z1, h, dih] of [
      [-0.62, 1.2, 1.44, -7, o.broken ? 4.6 : 7, 0.26, 0.022],
      [-3.9, 0.9, 1.16, -0.5, 0.5, 0.22, 0],
      [-5.0, -3.9, 0.98, -2.0, 2.0, 0.2, 0]
    ] as const)
      patch(
        g,
        34,
        7,
        (u, v) => {
          const a = 2 * u - 1,
            b = 2 * v - 1,
            z = lp(z0, z1, u),
            k = (1 - a ** 8) * (1 - b ** 4);
          return [lp(x0, x1, v), y + Math.abs(z) * dih + h * k * (0.55 + 0.7 * nz(z * 0.7 + s, x0 + v)) - 0.03, z];
        },
        p => S([p[0], p[1] - y + 0.3, p[2]], 0.6),
        { flip: false, both: true, e: -0.1 }
      );
    g.pop();
    // návěje: přes záď, pod spodním křídlem a kolem kol
    g.at(-2.6, 0, -1.7, g => presyp(g, 7.6, 4.4, 1.75, s));
    g.at(-1.2, 0, 2.5, g => presyp(g, 6.4, 3.4, 1.05, s + 7));
    g.at(2.7, 0, 0.5, g => presyp(g, 4.6, 3.6, 0.95, s + 13));
    g.at(0.6, 0, -5.1, g => presyp(g, 4.4, 3.2, 0.9, s + 19, { nu: 16, nv: 8 }));
  },
  zavej_vlnky(g, r) {
    const s = r.f(0, 40);
    for (let i = 0; i < 4; i++)
      g.at(r.f(-0.9, 0.9), -0.015, -1.1 + i * 0.72, g => presyp(g, r.f(2.4, 3.6), 0.85, r.f(0.09, 0.17), s + i * 5, { nu: 16, nv: 5 }));
  },
  zavej_bok(g, r) {
    const s = r.f(0, 40);
    // řez lopatou: svislá stěna k cestě, venku přirozený svah
    patch(
      g,
      16,
      9,
      (u, v) => {
        const k = (1 - Math.abs(2 * u - 1) ** 5) * (1.05 + 0.4 * nz(u * 3 + s, 2));
        return [lp(-0.62, 0.42, v ** 0.8), k * Math.sin(Math.min(1, v * 1.15) * 1.57) * 1.12, lp(-2, 2, u)];
      },
      p => S(p, 1.2),
      { e: -0.1 }
    );
    patch(
      g,
      16,
      5,
      (u, v) => {
        const k = (1 - Math.abs(2 * u - 1) ** 5) * (1.05 + 0.4 * nz(u * 3 + s, 2));
        // vodorovné záseky od lopaty
        return [0.42 + 0.05 * Math.abs(Math.sin(v * 9 + Math.floor(u * 7) * 1.7)), k * 1.12 * (1 - v), lp(-2, 2, u)];
      },
      p => mx('#8fa9bf', '#c9d7e3', p[1] * 0.7),
      { e: -0.14, flat: true }
    );
    for (let i = 0; i < 6; i++)
      g.at(r.f(0.45, 0.62), 0.03, r.f(-1.8, 1.8), g => blob(g, r.f(0.07, 0.14), 0.07, r.f(0.07, 0.14), p => S(p, 0.4), { seg: 7, n: 3, half: true }));
    if (r.ch(0.5)) {
      nos(g, [0.05, 0.75, 1.1], [0.25, 2, 1.3], 0.04, 0.04, '#6b563e');
      g.at(0.03, 0.9, 1.1, g => g.box(0.3, 0.42, 0.03, '#5f676b'), 0.2);
    }
  },
  lano_kul(g, r) {
    for (const x of [-1.98, 0]) {
      nos(g, [x, -0.1, 0], [x + r.f(-0.05, 0.05), 1.36, r.f(-0.05, 0.05)], 0.09, 0.09, '#5d4a35');
      g.at(x, -0.02, 0, g => blob(g, 0.3, 0.2, 0.28, p => S(p, 0.3), { seg: 9, n: 4, half: true }));
    }
    for (const x of [-1.98, 0]) lano(g, [x, 1.18, 0], [x + 1.98, 1.18, 0], 0.17, 0.022, '#8d7a55');
    for (const x of [-1.3, -0.55, 0.8, 1.5]) g.at(x, 0.8, 0.02, g => g.box(0.05, 0.27, 0.012, '#a8392c', { e: -0.15, j: 0.1 }), r.f(-0.4, 0.4));
  },
  lucerna_snih(g, r, o) {
    g.at(0, 0, 0, g => presyp(g, 1.3, 1.2, 0.42, r.f(0, 40), { nu: 12, nv: 6 }));
    g.at(0, 0.36, 0, g => {
      g.box(0.24, 0.05, 0.24, '#3a3631');
      for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) nos(g, [a, 0.04, b], [a, 0.36, b], 0.022, 0.022, '#3a3631', { cap: false }); // prettier-ignore
      g.at(0, 0.08, 0, g => g.box(0.12, 0.22, 0.12, o.on === false ? '#5a5146' : '#ffc070', { e: o.on === false ? -0.2 : -1 }));
      g.at(0, 0.36, 0, g => g.box(0.28, 0.06, 0.28, '#3a3631'));
      nos(g, [-0.09, 0.42, 0], [0.09, 0.52, 0], 0.02, 0.02, '#3a3631', { cap: false });
    });
  }
};

// Zařízení, které je jen ve vlaku: nádrž cisterny zevnitř, periskop velitele a koš věže pod stropem.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { C, PI, TAU, dk, lp, nz, type V3 } from './props-street';
import { rot } from './dominanty';
import { B2, KOV, dil, had, lak, lat, nadrz, rotX, tyc, type Stav } from './auta-dily';
type O = { on?: boolean; broken?: boolean; txt?: string };
export const DEF_VLAK = {
  nadrz_vuz: { w: 10, d: 2, h: 2.3, solid: true, cs: 'Nádrž' },
  jerab_vuz: { w: 3, d: 2, h: 2, solid: true, cs: 'Jeřáb' },
  kolejnice_vuz: { w: 6, d: 2, h: 0.5, solid: true, cs: 'Kolejnice a pražce' },
  svetlomet_vuz: { w: 2, d: 2, h: 2, solid: true, cs: 'Světlomet' },
  delo_vuz: { w: 3, d: 3, h: 2, solid: true, cs: 'Dělová věž' },
  hlavne_vuz: { w: 3, d: 1, h: 1.4, solid: true, cs: 'Hlavně' },
  periskop: { w: 1, d: 1, h: 2.6, solid: true, cs: 'Periskop' },
  bedna_sklizne: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Ranní sklizeň' }
};
export const SVETLA_VLAK = {
  svetlomet_vuz: { color: 0xffe9c4, int: 9, dist: 9, y: 1.7, z: 0.9 },
  periskop: { color: 0x7fd0a0, int: 1.1, dist: 3, y: 1.5, z: 0.5 }
};
const ST = { s: 4, rez: 0.3, spina: 0.4 } as unknown as Stav;
/** Olejová skvrna na plechu. */
const mastnota = (g: GB, x: number, z: number, R: number) => g.at(x, 0, z, g => rot(g, B2([R, 0.004, 0, 0.006]), '#0f0e0c', { seg: 14, e: -0.8 }));
export const VLAKOVE: Record<string, (g: GB, r: Rng, o: O) => void> = {
  // samotné stroje kreslí plášť vlaku v nátěru vozu (vozy-pancir.ts strojUvnitr); tady je jen to, co z nich zbylo na podlaze
  nadrz_vuz(g, r) {
    // kohout se záchytnou vanou, olejoznak a kaluž
    had(g, [-0.6, 0.6, 0.85, -0.6, 0.4, 0.95, -0.2, 0.3, 0.93, 0.4, 0.3, 0.9], 8, 0.05, '#55524a', { seg: 7 });
    g.at(-0.2, 0.36, 0.94, g => rot(g, B2([0.015, 0, 0.015, 0.09, 0.11, 0.1, 0.11, 0.13, 0, 0.14]), '#5c2a20', { seg: 10 }));
    for (const x of [-3.1, 2.6]) mastnota(g, x + r.f(-0.4, 0.4), 0.72, r.f(0.2, 0.34));
    mastnota(g, 0.1, 0.78, 0.22);
  },
  jerab_vuz: (g, r) => mastnota(g, r.f(-0.6, 0.6), 0.86, 0.3),
  kolejnice_vuz(g, r) {
    // drát, kterým jsou kolejnice stažené, a pár hřebů, které vypadly
    for (const x of [-2, 0.2, 2.3]) lat(g, [x, 0.4, -0.94, x, 0.4, -0.22], 0.05, 0.03, '#3a3933', { e: KOV });
    for (let i = 0; i < 7; i++) {
      const x = r.f(-2.6, 2.6),
        z = r.f(-0.16, -0.04);
      lat(g, [x, 0.02, z, x + 0.14, 0.02, z + r.f(-0.05, 0.05)], 0.02, 0.02, '#6b5a4a', { e: KOV * 0.4 });
    }
  },
  svetlomet_vuz: (g, r) => mastnota(g, r.f(-0.4, 0.4), 0.8, 0.18),
  delo_vuz: (g, r) => mastnota(g, r.f(-0.9, 0.9), 1.3, 0.24),
  hlavne_vuz(g, r) {
    // vystřelené nábojnice pod hlavněmi
    for (let i = 0; i < 9; i++) {
      const x = r.f(-1.3, 1.3),
        z = r.f(-0.4, 0.4),
        a = r.f(0, 3);
      lat(g, [x, 0.045, z, x + Math.cos(a) * 0.3, 0.045, z + Math.sin(a) * 0.3], 0.08, 0.08, '#86713a', { e: KOV * 0.7 });
    }
  },
  // laťová přepravka: ráno je v ní, co dozrálo, jinak jen sláma a nůžky
  bedna_sklizne(g, r, o) {
    const D = ['#94714a', '#8a6843', '#a07c52'],
      M = (o.txt || '')
        .split(',')
        .filter(Boolean)
        .map(s => s.split(':'));
    // stolek, ať je na ni vidět přes bok vagonu
    g.at(0, 0.54, 0, g => g.box(0.92, 0.05, 0.72, '#7a5c3c', { j: 0.1 }));
    for (const x of [-0.4, 0.4]) for (const z of [-0.29, 0.29]) g.at(x, 0, z, g => g.box(0.06, 0.54, 0.06, '#664c30'));
    g.push().t(0, 0.59, 0);
    for (const z of [-0.26, 0.26]) for (let k = 0; k < 2; k++) g.at(0, 0.06 + k * 0.13, z, g => g.box(0.8, 0.1, 0.02, r.pick(D), { j: 0.12 }));
    for (const x of [-0.39, 0.39]) for (let k = 0; k < 2; k++) g.at(x, 0.06 + k * 0.13, 0, g => g.box(0.02, 0.1, 0.52, r.pick(D), { j: 0.12 }));
    for (const x of [-0.36, 0.36]) for (const z of [-0.23, 0.23]) g.at(x, 0, z, g => g.box(0.05, 0.32, 0.05, '#664c30'));
    g.at(0, 0.04, 0, g => g.box(0.76, 0.1, 0.5, '#8a7440', { j: 0.2 }));
    for (let i = 0; i < 30; i++) g.at(r.f(-0.34, 0.34), 0.13 + r.f(0, 0.04), r.f(-0.2, 0.2), g => g.box(0.14, 0.012, 0.012, '#c9b06a'), r.f(0, 3));
    M.forEach(([co, n], m) => {
      for (let i = 0; i < Math.min(12, +n * 5); i++)
        g.at(
          (M.length > 1 ? (m ? 0.19 : -0.19) : 0) + ((i % 3) - 1) * 0.105,
          0.19 + Math.floor(i / 6) * 0.08 + 0.02 * (i % 2),
          (Math.floor(i / 3) % 2 ? 0.1 : -0.1) + r.f(-0.02, 0.02),
          g => {
            if (co === 'okurky') {
              g.push().rx(PI / 2);
              g.at(0, -0.12, 0, g => g.cyl(0.036, 0.042, 0.24, r.pick(['#4f7a34', '#5f8a3c', '#476e30']), { seg: 7, j: 0.12, e: -0.2 }));
              g.pop();
            } else g.sph(r.f(0.055, 0.072), r.pick(['#a8854f', '#b8945c', '#96743f']), { seg: 7, j: 0.22 });
          },
          r.f(-0.25, 0.25)
        );
    });
    // nůžky zapíchnuté na okraji
    g.at(0.3, 0.29, 0.26, g => {
      for (const s of [-1, 1]) g.at(s * 0.012, 0, 0, g => g.rz(s * 0.14).box(0.012, 0.17, 0.014, '#8b9091', { e: -0.4 }));
      for (const s of [-1, 1]) g.at(s * 0.035, 0.16, 0, g => g.box(0.035, 0.05, 0.016, '#a2382a'));
    });
    g.pop();
  },
  periskop(g, _r, o) {
    // sloup od stropu, okulár s madly, stupátko
    g.at(0, 0, -0.1, g => {
      rot(g, B2([0.14, 0.95, 0.15, 1.0, 0.15, 1.5, 0.1, 1.56, 0.1, 2.62]), (p: V3) => dk('#474b45', lp(0.7, 1.15, nz(p[1] * 3, p[0] * 9))), {
        seg: 14,
        e: KOV * 0.6
      });
      for (const y of [1.62, 2.1, 2.5]) rot(g, B2([0.125, y, 0.125, y + 0.06]), '#8a7a4a', { seg: 14, e: KOV });
    });
    dil(g, 0, 1.2, 0.08, 0.3, 0.22, 0.24, '#30322d', { b: 0.03, e: KOV * 0.5 });
    for (const x of [-0.07, 0.07]) {
      g.push()
        .t(x, 1.31, 0.2)
        .rx(PI / 2);
      rot(g, B2([0.05, 0, 0.055, 0.1, 0.04, 0.12, 0, 0.09]), (p: V3) => C(p[1] > 0.085 ? '#1c2a24' : '#1c1b18'), { seg: 10, e: o.on ? 0.1 : 0 });
      g.pop();
    }
    for (const s of [-1, 1]) tyc(g, [s * 0.14, 1.25, 0, s * 0.42, 1.22, 0.04, s * 0.46, 1.12, 0.08], 0.026, '#241f1a', { seg: 7 });
    dil(g, 0, 0, 0.1, 0.7, 0.14, 0.6, '#3b3d37', { b: 0.02 });
    for (let i = 0; i < 5; i++) lat(g, [-0.3 + i * 0.15, 0.15, -0.15, -0.3 + i * 0.15, 0.15, 0.35], 0.03, 0.02, '#5a574d', { e: KOV });
  }
};

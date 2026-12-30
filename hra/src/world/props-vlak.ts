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
  periskop: { w: 1, d: 1, h: 2.6, solid: true, cs: 'Periskop' }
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

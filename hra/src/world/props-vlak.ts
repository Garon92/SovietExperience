// Zařízení, které je jen ve vlaku: nádrž cisterny zevnitř, periskop velitele a koš věže pod stropem.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { C, PI, TAU, dk, lp, nz, type V3 } from './props-street';
import { rot } from './dominanty';
import { B2, KOV, dil, had, lak, lat, nadrz, rotX, tyc, type Stav } from './auta-dily';
type O = { on?: boolean; broken?: boolean; txt?: string };
export const DEF_VLAK = {
  nadrz_vuz: { w: 4, d: 1, h: 2.3, solid: true, cs: 'Nádrž' },
  periskop: { w: 1, d: 1, h: 2.6, solid: true, cs: 'Periskop' },
  vez_kos: { w: 2, d: 2, h: 2.6, solid: true, cs: 'Koš věže' }
};
export const SVETLA_VLAK = {
  vez_kos: { color: 0xff5a34, int: 1.8, dist: 4, y: 1.9, z: 0.4 },
  periskop: { color: 0x7fd0a0, int: 1.1, dist: 3, y: 1.5, z: 0.5 }
};
const ST = { s: 4, rez: 0.3, spina: 0.4 } as unknown as Stav;
export const VLAKOVE: Record<string, (g: GB, r: Rng, o: O) => void> = {
  nadrz_vuz(g, r) {
    nadrz(g, 0, 1.16, -0.02, 0.62, 3.7, r.pick(['#454847', '#4a4238', '#3d4442']), ST);
    // sedla, olejoznak, žebřík a kaluž pod kohoutem
    for (const x of [-1.25, 1.25]) {
      dil(g, x, 0, 0, 0.22, 0.62, 1.0, '#33352f', { b: 0.02 });
      lat(g, [x, 0.55, 0.6, x, 0.55, -0.6], 0.3, 0.08, '#2b2d29');
    }
    tyc(g, [0.5, 0.75, 0.62, 0.5, 1.6, 0.62], 0.022, '#7a9a80', { seg: 6, e: -0.7 });
    for (const y of [0.72, 1.6]) dil(g, 0.5, y, 0.6, 0.09, 0.06, 0.09, '#6b665a', { rovny: true, e: KOV });
    had(g, [-0.6, 0.6, 0.35, -0.6, 0.36, 0.52, -0.2, 0.3, 0.55, 0.4, 0.3, 0.5], 8, 0.05, '#55524a', { seg: 7 });
    g.at(-0.2, 0.36, 0.55, g => rot(g, B2([0.015, 0, 0.015, 0.09, 0.11, 0.1, 0.11, 0.13, 0, 0.14]), '#5c2a20', { seg: 10 }));
    rot(g, B2([0.34, 0.004, 0, 0.006]), '#0f0e0c', { seg: 14, e: -0.8 });
    dil(g, 1.0, 1.72, 0.0, 0.44, 0.12, 0.44, '#3a3c36', { b: 0.03 });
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
  },
  vez_kos(g, _r, o) {
    // prstenec ve stropě, na něm visí koš se sedátkem střelce, závěr děla a náboje v držácích
    const T = '#3b3e38';
    g.at(0, 2.42, 0, g => rot(g, B2([0.94, 0, 0.96, 0.2, 0.84, 0.2, 0.84, 0]), T, { seg: 26, e: KOV * 0.4 }));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      dil(g, Math.cos(a) * 0.9, 2.385, Math.sin(a) * 0.9, 0.05, 0.04, 0.05, '#8a8478', { rovny: true, e: KOV });
    }
    rot(g, B2([0, 0.14, 0.8, 0.14, 0.82, 0.18, 0.8, 0.22, 0, 0.22]), (p: V3) => dk('#454841', 0.8 + 0.3 * nz(p[0] * 5, p[2] * 5)), {
      seg: 22,
      e: KOV * 0.3
    });
    for (const a of [0.7, 2.44, 3.85, 5.57])
      lat(g, [Math.cos(a) * 0.76, 0.2, Math.sin(a) * 0.76, Math.cos(a) * 0.86, 2.42, Math.sin(a) * 0.86], 0.05, 0.05, '#33352f', { e: KOV * 0.5 });
    // závěr
    g.push().t(0.1, 1.86, -0.1).ry(0.3);
    dil(g, 0, -0.18, 0, 0.62, 0.36, 0.34, '#2d302b', { b: 0.04, e: KOV * 0.6 });
    rotX(g, 0.3, 0, 0, [0.15, 0, 0.15, 0.4, 0.11, 0.46], '#33362f', 14, { e: KOV * 0.6 });
    lat(g, [-0.1, -0.05, 0.2, -0.32, -0.32, 0.24], 0.04, 0.04, '#8a8478', { e: KOV });
    g.pop();
    // sedátko a kola náměru
    dil(g, -0.3, 0.72, 0.22, 0.4, 0.09, 0.38, '#3a2a20', { b: 0.04 });
    tyc(g, [-0.3, 0.2, 0.22, -0.3, 0.72, 0.22], 0.035, '#33352f', { seg: 7 });
    for (const [x, y] of [
      [0.16, 1.3],
      [0.42, 1.12]
    ])
      (g
        .push()
        .t(x, y, 0.36)
        .rx(PI / 2),
        rot(g, B2([0.15, -0.012, 0.165, 0, 0.15, 0.012, 0.135, 0]), '#5c2a20', { seg: 16 }),
        lat(g, [-0.14, 0, 0, 0.14, 0, 0], 0.02, 0.02, '#5a574d'),
        g.pop());
    for (let i = 0; i < 5; i++)
      g.at(Math.cos(2.7 + i * 0.28) * 0.66, 0.22, Math.sin(2.7 + i * 0.28) * -0.66, g => {
        rot(g, B2([0.065, 0, 0.065, 0.44, 0.045, 0.5, 0.045, 0.6, 0, 0.72]), (p: V3) => C(p[1] > 0.5 ? '#3f423c' : '#86713a'), {
          seg: 10,
          e: KOV * 0.7
        });
      });
    dil(g, 0.55, 1.62, 0.5, 0.12, 0.1, 0.08, o.on ? '#ff4a2a' : '#4a1712', { rovny: true, e: o.on ? 1.2 : 0 });
  }
};

// POZOR, PROZRAZUJE: vybavení podzemí velkých měst a deset síní, které se tam dají najít.
// Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { PropOpt } from './props';
import { arc, blob, crv, dk, hx, lp, mx, nz, nz2, patch, PI, pipe, sst, TAU, worn, disc, debris, stone } from './props-street';
import type { CF, Cl, V2, V3 } from './props-street';
import { kv, lano, nos, rot, sud, svitidlo, valec, zar, zatek, zebrik, kolo, slovnik } from './dominanty';
import type { Svetlo } from './dominanty';

export const DEF_PODZ = slovnik({
  p_poklop: { w: 2, d: 1, h: 0.2, solid: false, cs: 'Poklop' },
  p_zebrik: { w: 1, d: 1, h: 2.6, solid: true, cs: 'Žebřík' },
  p_agregat: { w: 3, d: 1, h: 1.5, solid: true, cs: 'Agregát' },
  p_cerpadlo: { w: 3, d: 1, h: 1.6, solid: true, cs: 'Čerpadlo' },
  p_vpust: { w: 1, d: 1, h: 1.3, solid: false, cs: 'Vpust' },
  p_lampa: { w: 1, d: 1, h: 2, solid: false, cs: 'Nástěnná lampa' },
  p_nika: { w: 1, d: 1, h: 1.7, solid: false, cs: 'Výklenek' },
  p_trubky: { w: 2, d: 1, h: 2, solid: false, cs: 'Trubky' },
  p_ventil: { w: 1, d: 1, h: 1.5, solid: true, cs: 'Uzávěr' },
  p_pumpa: { w: 1, d: 1, h: 1.5, solid: true, cs: 'Ruční pumpa' },
  p_stavidlo: { w: 2, d: 1, h: 2.2, solid: true, cs: 'Stavidlo' },
  p_masky: { w: 2, d: 1, h: 1.8, solid: true, box: 'vojsko', cs: 'Skříň s maskami' },
  p_vzduch: { w: 2, d: 1, h: 1.9, solid: true, cs: 'Větrák na kliku' },
  p_stojka: { w: 1, d: 1, h: 2.4, solid: false, cs: 'Vzpěra' },
  p_kvadry: { w: 2, d: 1, h: 1.1, solid: true, cs: 'Nařezaný kámen' },
  p_krystaly: { w: 1, d: 1, h: 0.9, solid: true, cs: 'Krystaly' },
  p_solsocha: { w: 1, d: 1, h: 1.9, solid: true, cs: 'Socha ze soli' },
  p_ledkus: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Led' },
  p_maso: { w: 2, d: 1, h: 2, solid: true, box: 'haky', cs: 'Háky s masem' },
  p_houby: { w: 2, d: 1, h: 1.3, solid: true, box: 'kuchyn', cs: 'Hlívy' },
  p_sudvelky: { w: 2, d: 2, h: 2.1, solid: true, box: 'vino', cs: 'Obří sud' },
  p_luzko_kamen: { w: 2, d: 1, h: 0.6, solid: true, box: 'postel', cs: 'Kamenné lože' },
  p_lehatko_kamen: { w: 2, d: 1, h: 0.6, solid: true, cs: 'Vyhřívaná lavice' },
  p_bazenek: { w: 2, d: 2, h: 0.5, solid: true, cs: 'Kamenný bazének' },
  ps_stoky: { w: 5, d: 3, h: 2.4, solid: true, cs: 'Podzemní přístav' },
  ps_kryt: { w: 5, d: 3, h: 2.6, solid: true, cs: 'Svítící plán města' },
  ps_kata: { w: 5, d: 3, h: 2.2, solid: true, cs: 'Tiskařský lis' },
  ps_klaster: { w: 5, d: 3, h: 2.8, solid: true, cs: 'Stěna svíček' },
  ps_sul: { w: 5, d: 3, h: 2.9, solid: true, cs: 'Solný lustr' },
  ps_karez: { w: 5, d: 3, h: 3, solid: true, cs: 'Granátovník' },
  ps_led: { w: 5, d: 3, h: 3, solid: true, cs: 'Mamut v ledu' },
  ps_kolektor: { w: 5, d: 3, h: 2.4, solid: true, cs: 'Skleník na trubkách' },
  ps_sklepeni: { w: 5, d: 3, h: 1.8, solid: true, cs: 'Prostřený stůl' },
  ps_lazne: { w: 5, d: 3, h: 1.9, solid: true, cs: 'Velký bazén' }
});
export type PodzProp = keyof typeof DEF_PODZ;
export const SVETLA_PODZ: Partial<Record<PodzProp, Svetlo>> = {
  p_poklop: { color: 0xffa050, int: 3.2, dist: 3.6, y: 0.4, z: 0, flicker: 0.12 },
  p_lampa: { color: 0xffb865, int: 6, dist: 7, y: 1.8, z: 0.2, flicker: 0.12 },
  p_nika: { color: 0xffa04a, int: 3.4, dist: 5, y: 1.2, z: 0.2, flicker: 0.4 },
  p_agregat: { color: 0xffb060, int: 5, dist: 6, y: 1.5, z: 0.4, flicker: 0.1 },
  p_houby: { color: 0x9fe0b0, int: 1.4, dist: 3.4, y: 0.9, z: 0.3 },
  ps_stoky: { color: 0xffb45a, int: 12, dist: 10, y: 1.7, z: 0.6, flicker: 0.25 },
  ps_kryt: { color: 0x9fe8c0, int: 11, dist: 10, y: 1.9, z: 1 },
  ps_kata: { color: 0xffb860, int: 11, dist: 9, y: 2, z: 0.5, flicker: 0.2 },
  ps_klaster: { color: 0xffa040, int: 17, dist: 12, y: 1.6, z: 1, flicker: 0.35 },
  ps_sul: { color: 0xffd2b0, int: 17, dist: 13, y: 2, z: 0.6, flicker: 0.15 },
  ps_karez: { color: 0xfff0c8, int: 17, dist: 11, y: 2.6, z: 0.3 },
  ps_led: { color: 0x8fd4ff, int: 15, dist: 12, y: 1.8, z: 1.2 },
  ps_kolektor: { color: 0xff9ad0, int: 12, dist: 10, y: 2, z: 0.4 },
  ps_sklepeni: { color: 0xffb050, int: 15, dist: 11, y: 1.5, z: 0.2, flicker: 0.35 },
  ps_lazne: { color: 0x6fe0d8, int: 14, dist: 11, y: 0.8, z: 0.2 }
};

const ZEL = '#4b4a46',
  MOS = '#a8803a';
/** Svíčka: vosk, knot a živý plamen. */
function svice(g: GB, x: number, y: number, z: number, h: number, s: number, hori = true) {
  g.at(x, y, z, g => {
    g.lathe(
      [
        [0.034, 0],
        [0.026, 0.012],
        [0.02, h * 0.5],
        [0.021, h]
      ],
      '#d9cba4',
      { seg: 6, e: hori ? 0.16 : 0, j: 0.06 }
    );
  });
  if (hori) g.plamen(x, y + h - 0.01, z, 0.075, 0.15, s);
}
/** Dřevěné prkno s léty. */
const DR = worn('#6a4c30', 0.16, { rust: '#4a3420' }),
  RZ = worn('#5f5d57', 0.42, { low: 0.4 });
/** Vodorovný kruh: hladina, hlína, deska. */
const hladina = (g: GB, R: number, c: CF, o: { seg?: number; e?: number } = {}) => {
  g.push().rx(-PI / 2);
  disc(g, R, typeof c === 'function' ? (p: V3) => (c as (p: V3) => ReturnType<typeof mx>)([p[0], 0, -p[1]]) : c, o);
  g.pop();
};
type Kr = (g: GB, r: Rng, o: PropOpt) => void;
export const PODZEMNI: Record<PodzProp, Kr> = {
  /** Na ulici: díra s žebříkem, víko odsunuté stranou. */
  p_poklop(g, r, o) {
    const ot = o.on !== false;
    // teplo zdola: kolem poklopu je roztáté kolo a stoupá z něj pára
    g.at(-0.2, 0.012, 0.03, g =>
      hladina(g, 1.05, (p: V3) => mx('#23211d', '#4a463e', sst(0.4, 0.7, nz2(p[0] * 4, 3, p[2] * 4))), { seg: 22, e: -0.92 })
    );
    if (ot) g.kour(-0.42, 0.12, 0, 0.42);
    g.at(-0.42, 0.012, 0, g => {
      // betonový věnec
      rot(
        g,
        [
          [0.52, 0],
          [0.5, 0.05],
          [0.36, 0.055],
          [0.345, 0]
        ],
        zatek('#77736a', { k: 0.3 }),
        { seg: 20, e: -0.92 }
      );
      if (ot) {
        g.at(0, 0.012, 0, g => hladina(g, 0.345, '#050505', { seg: 20, e: -0.92 }));
        rot(
          g,
          [
            [0.34, 0.03],
            [0.3, -0.6]
          ],
          '#1c1a17',
          { seg: 16, flip: true }
        );
        // teplé světlo zdola a dvě příčky žebříku
        g.at(0, 0.02, 0, g => hladina(g, 0.25, '#a8622a', { seg: 14, e: -0.92 }));
        for (const y of [0.05, 0.12]) nos(g, [-0.16, y, -0.22 + y], [0.16, y, -0.22 + y], 0.028, 0.028, RZ, { cap: false });
        nos(g, [-0.17, 0, -0.24], [-0.17, 0.34, -0.3], 0.03, 0.03, RZ);
        nos(g, [0.17, 0, -0.24], [0.17, 0.34, -0.3], 0.03, 0.03, RZ);
      }
    });
    // víko s mřížkou odlitou do litiny
    g.at(
      ot ? 0.5 : -0.42,
      ot ? 0.02 : 0.045,
      ot ? 0.12 : 0,
      g => {
        g.push();
        if (ot) g.rz(-0.05);
        rot(
          g,
          [
            [0.33, 0],
            [0.335, 0.035],
            [0, 0.036]
          ],
          worn('#4a4744', 0.4),
          { seg: 20, e: -0.92 }
        );
        for (let i = -2; i <= 2; i++) {
          const L = Math.sqrt(0.09 - (i * 0.1) ** 2) * 1.6;
          kv(g, 0, 0.036, i * 0.1, L, 0.012, 0.03, '#5d5a55', { plain: true, e: -0.92 });
          kv(g, i * 0.1, 0.036, 0, 0.03, 0.012, L, '#5d5a55', { plain: true, e: -0.92 });
        }
        g.pop();
      },
      r.f(0, 3)
    );
  },
  p_zebrik(g, r, o) {
    // skoby ve zdi, nahoře ústí šachty
    zebrik(g, [0, 0, -0.34], [0, 3.1, -0.34], 0.42, 11, worn('#6a645b', 0.4), [1, 0, 0], 0.036);
    for (const y of [0.5, 1.5, 2.4]) for (const x of [-0.21, 0.21]) nos(g, [x, y, -0.34], [x, y, -0.49], 0.03, 0.05, '#4a4540', { cap: false });
    // kaluž toho, co sem nateklo, listí nebo sníh
    hladina(g, 0.42, (p: V3) => mx('#3a3a36', '#6d716e', nz(p[0] * 5, 1, p[2] * 5)), { seg: 14, e: -0.8 });
    if (o.on !== false)
      for (let i = 0; i < 7; i++)
        g.at(r.f(-0.4, 0.4), 0.012, r.f(-0.3, 0.4), g => g.box(0.07, 0.006, 0.05, r.pick(['#7a4e26', '#8a6a34', '#5d4a2c'])), r.f(0, 3));
  },
  p_agregat(g, r, o) {
    const lak = worn('#4d6a4a', 0.28, { low: 0.3, s: r.f(0, 9) }),
      on = !!o.on;
    // rám na pružinách, blok, dynamo
    for (const z of [-0.32, 0.32]) nos(g, [-1.42, 0.12, z], [1.42, 0.12, z], 0.09, 0.12, RZ);
    for (const x of [-1.2, 0, 1.2]) nos(g, [x, 0.1, -0.36], [x, 0.1, 0.36], 0.08, 0.08, RZ);
    kv(g, -0.35, 0.2, 0, 1.25, 0.62, 0.56, lak, { b: 0.05 });
    for (let i = 0; i < 4; i++) {
      kv(g, -0.8 + i * 0.3, 0.82, 0, 0.22, 0.2, 0.42, worn('#5a5a55', 0.2), { b: 0.03 });
      pipe(
        g,
        [
          [-0.8 + i * 0.3, 0.92, 0.2],
          [-0.8 + i * 0.3, 0.98, 0.32],
          [-0.8 + i * 0.3, 0.86, 0.38]
        ],
        0.028,
        MOS,
        { seg: 6 }
      );
    }
    valec(g, [0.4, 0.52, 0], [1.24, 0.52, 0], 0.3, worn('#6a6458', 0.25), 16);
    for (let i = 0; i < 6; i++)
      g.at(0.52 + i * 0.12, 0.52, 0, g => {
        g.push().rz(PI / 2);
        g.t(0, -0.014, 0).cyl(0.314, 0.314, 0.028, '#3d3a36', { seg: 16 });
        g.pop();
      });
    // setrvačník a chladič
    g.at(0.34, 0.52, 0, g => {
      g.push().ry(PI / 2);
      kolo(g, 0.4, 0.07, worn('#7c3a2c', 0.2), { lou: 6, seg: 20 });
      g.pop();
    });
    kv(g, -1.18, 0.2, 0, 0.16, 0.86, 0.62, worn('#54524c', 0.25), { b: 0.02 });
    for (let i = 0; i < 8; i++) kv(g, -1.27, 0.28 + i * 0.09, 0, 0.02, 0.05, 0.54, '#2c2a27', { plain: true });
    // výfuk do zdi
    pipe(
      g,
      crv(
        [
          [-0.6, 1.0, -0.16],
          [-0.6, 1.3, -0.2],
          [-0.4, 1.46, -0.3],
          [0.1, 1.48, -0.46]
        ],
        9
      ),
      0.055,
      worn('#5a4a40', 0.5),
      { seg: 8 }
    );
    // deska s budíky
    kv(g, 0.86, 0.86, 0.1, 0.62, 0.5, 0.12, '#46504a', { b: 0.02 });
    for (let i = 0; i < 3; i++) {
      g.at(0.66 + i * 0.2, 1.2, 0.165, g => {
        g.push().rx(PI / 2);
        disc(g, 0.066, on ? '#ffe2a8' : '#8a8676', { seg: 12, e: on ? 0.9 : -0.4 });
        g.pop();
      });
      nos(g, [0.66 + i * 0.2, 1.2, 0.172], [0.66 + i * 0.2 + (on ? 0.03 : -0.035), 1.24, 0.172], 0.01, 0.004, '#8a1e14');
    }
    svitidlo(g, 0.66, 1.02, 0.17, 0.03, on ? '#8aff7a' : '#7a2a20', on);
    svitidlo(g, 0.82, 1.02, 0.17, 0.03, '#ff5a3a', !on, 0.9);
    // klika a hadr
    nos(g, [-1.28, 0.42, 0.1], [-1.42, 0.42, 0.1], 0.03, 0.03, ZEL);
    nos(g, [-1.42, 0.42, 0.1], [-1.42, 0.22, 0.1], 0.03, 0.03, ZEL);
    nos(g, [-1.42, 0.22, 0.1], [-1.52, 0.22, 0.1], 0.04, 0.04, '#6a3a24');
    if (on) g.kour(0.1, 1.5, -0.46, 0.3);
  },
  p_cerpadlo(g, _r, o) {
    const on = !!o.on,
      lak = worn('#3f5f78', 0.3, { low: 0.35 });
    kv(g, 0, 0, 0, 2.7, 0.16, 0.82, zatek('#6d6a62', { k: 0.4 }));
    // šnek čerpadla a motor
    g.at(-0.62, 0.62, 0, g => {
      g.push().ry(PI / 2);
      rot(
        g,
        [
          [0.16, -0.2],
          [0.44, -0.14],
          [0.47, 0],
          [0.44, 0.14],
          [0.16, 0.2]
        ].map(q => [q[0], q[1]] as V2),
        lak,
        { seg: 20 }
      );
      g.pop();
    });
    g.at(-0.62, 0.6, 0.02, g => {
      g.push().rx(PI / 2);
      rot(
        g,
        [
          [0.42, -0.16],
          [0.46, 0],
          [0.42, 0.16],
          [0.18, 0.2],
          [0, 0.2]
        ],
        lak,
        { seg: 22 }
      );
      g.pop();
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.at(-0.62 + Math.cos(a) * 0.36, 0.6 + Math.sin(a) * 0.36, 0.2, g => {
        g.push().rx(PI / 2);
        g.cyl(0.022, 0.022, 0.03, '#8a8474', { seg: 6 });
        g.pop();
      });
    }
    valec(g, [-0.3, 0.6, 0], [0.1, 0.6, 0], 0.07, ZEL);
    valec(g, [0.1, 0.6, 0], [0.98, 0.6, 0], 0.27, worn('#5f6a5a', 0.25), 16);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI;
      nos(g, [0.16, 0.6 + Math.sin(a) * 0.28, Math.cos(a) * 0.28], [0.92, 0.6 + Math.sin(a) * 0.28, Math.cos(a) * 0.28], 0.014, 0.03, '#4c564a', {
        cap: false
      });
    }
    for (const x of [0.25, 0.82]) kv(g, x, 0.16, 0, 0.12, 0.2, 0.5, ZEL);
    // sací a výtlačné potrubí s ručním kolem
    pipe(
      g,
      crv(
        [
          [-0.62, 0.95, 0],
          [-0.62, 1.35, -0.06],
          [-0.8, 1.52, -0.3],
          [-1.2, 1.55, -0.46]
        ],
        10
      ),
      0.13,
      worn('#6d5a48', 0.4),
      { seg: 10 }
    );
    pipe(
      g,
      [
        [-1.1, 0.0, 0.1],
        [-1.1, 0.6, 0.1],
        [-0.9, 0.62, 0.05]
      ],
      0.12,
      worn('#6d5a48', 0.4),
      { seg: 10 }
    );
    g.at(-1.1, 0.78, 0.1, g => {
      g.cyl(0.03, 0.03, 0.24, ZEL, { seg: 6 });
      g.push()
        .t(0, 0.24, 0)
        .rx(PI / 2);
      kolo(g, 0.24, 0.035, worn('#a3382a', 0.2), { lou: 5, seg: 18 });
      g.pop();
    });
    // tlakoměr
    g.at(-0.36, 1.28, 0.05, g => {
      g.push().rx(PI / 2);
      g.cyl(0.11, 0.11, 0.05, MOS, { seg: 16 });
      g.t(0, 0.052, 0);
      disc(g, 0.092, '#e6dfc4', { seg: 16, e: on ? 0.5 : 0 });
      g.pop();
    });
    nos(g, [-0.36, 1.28, 0.108], [on ? -0.31 : -0.41, on ? 1.34 : 1.24, 0.108], 0.012, 0.004, '#8a1e14');
    kv(g, 1.2, 0.16, -0.1, 0.26, 0.95, 0.4, worn('#4f5a52', 0.25), { b: 0.02 });
    svitidlo(g, 1.2, 0.95, 0.12, 0.035, on ? '#8aff7a' : '#ff5a3a', true, on ? 1.1 : 0.7);
    nos(g, [1.2, 0.68, 0.11], [1.2, on ? 0.82 : 0.56, 0.2], 0.035, 0.035, '#1c1a18');
  },
  /** Ústí ve zdi, ze kterého stále něco teče. */
  p_vpust(g, r) {
    const zz = -0.42;
    g.at(0, 0.82, zz, g => {
      g.push().rx(PI / 2);
      rot(
        g,
        [
          [0.36, 0],
          [0.36, 0.1],
          [0.24, 0.1],
          [0.24, 0]
        ],
        (p: V3) => dk('#77614f', 0.7 + 0.5 * nz(p[0] * 9, p[1] * 9, p[2] * 9)),
        { seg: 16 }
      );
      g.t(0, 0.012, 0);
      hladina(g, 0.25, '#060706', { seg: 16 });
      g.pop();
      for (const x of [-0.12, 0, 0.12]) nos(g, [x, -0.22, 0.07], [x, 0.22, 0.07], 0.022, 0.022, '#4d3a2c', { cap: false });
    });
    // pramínek a mokrá šmouha pod ním
    patch(
      g,
      3,
      7,
      (u, v) => [lp(-0.09, 0.09, u) * (1 - 0.3 * Math.sin(v * PI)), lp(0.02, 0.62, v), zz + 0.12 + 0.16 * (1 - v) ** 0.6],
      (p: V3) => mx('#33463e', '#93aa9c', nz(p[0] * 20, p[1] * 5 + 2)),
      { e: -0.95 }
    );
    hladina(g, 0.34, (p: V3) => mx('#1d2622', '#46564c', nz(p[0] * 7, p[2] * 7)), { seg: 14, e: -0.9 });
    for (let i = 0; i < 5; i++) stone(g, r, r.f(-0.4, 0.4), 0, r.f(-0.25, 0.1), '#4a4a40');
  },
  /** Důlní lampa na rameni ze zdi. */
  p_lampa(g, _r, o) {
    const on = !!o.on;
    nos(g, [0, 1.72, -0.46], [0, 1.96, -0.44], 0.1, 0.03, ZEL);
    pipe(
      g,
      crv(
        [
          [0, 1.9, -0.44],
          [0, 2.02, -0.3],
          [0, 1.98, -0.16]
        ],
        6
      ),
      0.018,
      ZEL,
      { seg: 5 }
    );
    g.at(0, 1.64, -0.16, g => {
      rot(
        g,
        [
          [0.02, 0.32],
          [0.1, 0.28],
          [0.13, 0.22]
        ],
        worn('#5b5a50', 0.3),
        { seg: 10 }
      );
      const [k, e] = zar('#ffca7a', 1.25);
      rot(
        g,
        [
          [0.03, 0.02],
          [0.075, 0.05],
          [0.082, 0.14],
          [0.06, 0.23]
        ],
        on ? k : '#4a4c46',
        { seg: 10, e: on ? e : -0.9, j: 0 }
      );
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        pipe(
          g,
          [
            [Math.cos(a) * 0.1, 0.23, Math.sin(a) * 0.1],
            [Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1],
            [0, 0, 0]
          ],
          0.006,
          '#2c2b28',
          { seg: 3 }
        );
      }
    });
  },
  /** Výklenek ve zdi se svíčkami, někdy i s ikonou nebo džbánkem. */
  p_nika(g, r, o) {
    const zz = -0.43,
      on = o.on !== false;
    // tmavá hloubka a kamenný rám s obloukem
    const O = arc(0, 1.34, 0.26, 0, PI, 8);
    patch(
      g,
      8,
      1,
      (u, v) => {
        const q = O[Math.round(u * 8)];
        return [q[0] * 0.98, v ? q[1] : 0.92, zz + 0.012];
      },
      '#0d0a07',
      { flat: true, both: true }
    );
    for (let i = 0; i < 8; i++)
      nos(g, [O[i][0] * 1.13, 1.34 + (O[i][1] - 1.34) * 1.13, zz], [O[i + 1][0] * 1.13, 1.34 + (O[i + 1][1] - 1.34) * 1.13, zz], 0.1, 0.08, (p: V3) =>
        dk('#8b7a60', 0.75 + 0.5 * nz(p[0] * 8, p[1] * 8))
      );
    for (const x of [-0.29, 0.29]) kv(g, x, 0.92, zz, 0.08, 0.44, 0.1, '#83735a', { b: 0.012 });
    kv(g, 0, 0.84, zz + 0.05, 0.74, 0.08, 0.22, '#8b7a60', { b: 0.015 });
    const k = r.int(0, 2);
    if (k === 1) {
      kv(g, 0, 0.94, zz + 0.05, 0.2, 0.28, 0.02, '#6d2c1e', { rx: -0.1 });
      kv(g, 0, 0.965, zz + 0.066, 0.15, 0.22, 0.012, '#c79a3c', { rx: -0.1, e: -0.7 });
    } else if (k === 2)
      g.at(0.1, 0.92, zz + 0.06, g =>
        rot(
          g,
          [
            [0.05, 0],
            [0.085, 0.07],
            [0.05, 0.16],
            [0.06, 0.2]
          ],
          '#8a5434',
          { seg: 9 }
        )
      );
    // vosk, co stekl přes hranu
    for (let i = 0; i < 4; i++) {
      const x = r.f(-0.22, 0.22);
      nos(g, [x, 0.9, zz + 0.165], [x, 0.9 - r.f(0.05, 0.2), zz + 0.168], 0.03, 0.012, '#c9bb94');
    }
    svice(g, -0.17, 0.92, zz + 0.09, 0.13, r(), on);
    svice(g, -0.07, 0.92, zz + 0.12, 0.08, r(), on);
    if (k !== 2) svice(g, 0.17, 0.92, zz + 0.1, 0.17, r(), on);
  },
  p_trubky(g, r) {
    const zz = -0.36;
    for (const [y, R, c] of [
      [1.86, 0.1, '#8c8272'],
      [1.58, 0.07, '#7c4030'],
      [0.36, 0.13, '#857b6b']
    ] as [number, number, string][]) {
      valec(g, [-1, y, zz], [1, y, zz], R, worn(c, 0.22, { s: y }), 9);
      for (const x of [-0.7, 0.05, 0.75]) valec(g, [x - 0.03, y, zz], [x + 0.03, y, zz], R * 1.32, '#4a423a', 9);
    }
    // uzávěr mezi nimi a pára z těsnění
    pipe(
      g,
      [
        [0.4, 1.58, zz],
        [0.4, 0.46, zz]
      ],
      0.05,
      worn('#7c4030', 0.3),
      { seg: 7 }
    );
    g.at(0.4, 1.0, zz + 0.1, g => kolo(g, 0.13, 0.025, '#a8392a', { lou: 4, seg: 14 }));
    if (r.ch(0.4)) g.kour(-0.7, 1.96, zz + 0.1, 0.16);
    lano(g, [-1, 2.12, zz - 0.08], [1, 2.08, zz - 0.08], 0.06, 0.016, '#1a1917');
  },
  /** Litinová pístová pumpa na dvě ruce: žlutá páka, savice do podlahy a hadice pryč. */
  p_pumpa(g) {
    const lit = worn('#46544c', 0.3, { low: 0.3 }),
      zl = worn('#c2942c', 0.24);
    kv(g, 0, 0, -0.08, 0.74, 0.1, 0.62, zatek('#6d6a62', { k: 0.4 }));
    g.at(-0.05, 0.1, -0.1, g =>
      rot(
        g,
        [
          [0.24, 0],
          [0.24, 0.05],
          [0.15, 0.1],
          [0.15, 0.66],
          [0.2, 0.7],
          [0.2, 0.76],
          [0.07, 0.82],
          [0.05, 0.96],
          [0, 0.96]
        ],
        lit,
        { seg: 18 }
      )
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.at(-0.05 + Math.cos(a) * 0.17, 0.85, -0.1 + Math.sin(a) * 0.17, g => g.cyl(0.018, 0.018, 0.03, '#26241f', { seg: 6 }));
    }
    // vidlice, čep a páka přes obě strany
    for (const x of [-0.11, 0.01]) kv(g, x, 0.84, -0.1, 0.03, 0.42, 0.07, lit);
    valec(g, [-0.15, 1.2, -0.1], [0.05, 1.2, -0.1], 0.024, '#8a8474', 8);
    valec(g, [-0.05, 0.98, -0.1], [-0.05, 1.19, -0.1], 0.02, '#a8a294', 8);
    nos(g, [-0.05, 1.2, -0.1], [-0.05, 1.42, 0.38], 0.05, 0.06, zl);
    nos(g, [-0.05, 1.2, -0.1], [-0.05, 1.06, -0.36], 0.05, 0.06, zl);
    valec(g, [-0.3, 1.42, 0.38], [0.2, 1.42, 0.38], 0.024, '#5a4028', 8);
    // výtok a hadice, která mizí ve zdi
    pipe(
      g,
      crv(
        [
          [0.1, 0.62, -0.1],
          [0.27, 0.62, -0.06],
          [0.33, 0.4, 0.04],
          [0.34, 0.1, 0.12],
          [0.4, 0.06, -0.14],
          [0.44, 0.1, -0.42]
        ],
        14
      ),
      0.055,
      worn('#2b2a26', 0.12),
      { seg: 8 }
    );
    pipe(
      g,
      [
        [-0.19, 0.3, -0.1],
        [-0.32, 0.3, -0.1],
        [-0.36, 0.24, -0.1],
        [-0.36, 0, -0.1]
      ],
      0.05,
      worn('#6f6c60', 0.3),
      { seg: 8 }
    );
  },
  /** Stavidlo staré stoky: prkenná deska v železném rámu, závitová tyč a žluté kolo. Zvednuté (`on`) pouští vodu pryč. */
  p_stavidlo(g, r, o) {
    const zvih = o.on ? 0.62 : 0,
      zel = worn('#4c463d', 0.4, { low: 0.4 }),
      drv = ['#4b3a29', '#55422e', '#403222'];
    for (const x of [-0.76, 0.76]) {
      kv(g, x, 0, -0.22, 0.14, 1.94, 0.2, zel);
      kv(g, x - Math.sign(x) * 0.09, 0, -0.16, 0.05, 1.8, 0.05, zel);
    }
    kv(g, 0, 1.84, -0.22, 1.72, 0.16, 0.24, zel);
    kv(g, 0, 0, -0.34, 1.4, 1.2, 0.06, '#0d0f0e', { plain: true });
    for (let i = 0; i < 4; i++) kv(g, 0, 0.04 + i * 0.27 + zvih, -0.22, 1.36, 0.255, 0.09, worn(r.pick(drv), 0.25, { low: 0.5 }));
    for (const x of [-0.44, 0.44]) kv(g, x, 0.02 + zvih, -0.16, 0.08, 1.1, 0.03, zel);
    // tyč se závitem a kolo nahoře
    valec(g, [0, 1.05 + zvih, -0.2], [0, 2.02, -0.2], 0.032, '#8a8474', 8);
    for (let y = 1.12 + zvih; y < 1.82; y += 0.07) g.at(0, y, -0.2, g => g.cyl(0.042, 0.042, 0.02, '#6a6456', { seg: 8 }));
    kv(g, 0, 1.06 + zvih, -0.18, 0.2, 0.12, 0.1, zel);
    g.at(0, 2.04, -0.2, g => kolo(g, 0.34, 0.04, worn('#c2942c', 0.24), { lou: 4, seg: 22 }));
    if (!o.on)
      for (let i = 0; i < 3; i++) g.at(r.f(-0.5, 0.5), 0.02, 0.02 + r.f(0, 0.14), g => g.box(r.f(0.12, 0.3), 0.012, r.f(0.1, 0.2), '#1b2723'));
  },
  p_ventil(g, r, o) {
    pipe(
      g,
      [
        [0, 0, -0.2],
        [0, 0.62, -0.2],
        [0, 0.72, -0.12]
      ],
      0.13,
      worn('#7a5a44', 0.45),
      { seg: 10 }
    );
    g.at(0, 0.1, -0.2, g => g.cyl(0.21, 0.21, 0.06, '#4c443c', { seg: 12 }));
    g.at(0, 0.62, -0.2, g =>
      rot(
        g,
        [
          [0.15, 0],
          [0.22, 0.1],
          [0.22, 0.26],
          [0.1, 0.36],
          [0.05, 0.36]
        ],
        worn('#5b6a5e', 0.3),
        { seg: 12 }
      )
    );
    valec(g, [0, 0.95, -0.2], [0, 1.24, -0.2], 0.026, '#8a8474', 6);
    g.at(0, 1.24, -0.2, g => {
      g.push().rx(PI / 2 - 0.5);
      kolo(g, 0.28, 0.04, worn(o.on ? '#c9982a' : '#b03a28', 0.18), { lou: 5, seg: 20 });
      g.pop();
    });
    pipe(
      g,
      [
        [-0.5, 0.78, -0.2],
        [0.5, 0.78, -0.2]
      ],
      0.1,
      worn('#7a5a44', 0.45),
      { seg: 9 }
    );
    if (r.ch(0.5)) g.kour(0.18, 0.96, -0.12, 0.2);
  },
  /** Řady plynových masek, každá na svém háčku. */
  p_masky(g, r) {
    kv(g, 0, 0, -0.26, 1.9, 1.86, 0.4, worn('#51604f', 0.18), { b: 0.02 });
    kv(g, 0, 0.12, -0.08, 1.78, 1.62, 0.06, '#1d211c', { plain: true });
    for (let y = 0; y < 3; y++)
      for (let i = 0; i < 6; i++) {
        if (r.ch(0.14)) continue;
        g.at(-0.74 + i * 0.295, 0.3 + y * 0.54, -0.02, g => {
          g.push().s(1, 1.15, 0.8);
          g.sph(0.105, r.pick(['#4c5148', '#565c50', '#434840']), { seg: 9 });
          g.pop();
          for (const x of [-0.045, 0.045])
            g.at(x, 0.03, 0.08, g => {
              g.push().rx(PI / 2);
              disc(g, 0.036, '#9fb8b0', { seg: 9, e: -1 });
              g.pop();
            });
          g.at(0, -0.09, 0.07, g => {
            g.push().rx(PI / 2 + 0.4);
            g.cyl(0.042, 0.042, 0.07, '#2b2d28', { seg: 8 });
            g.pop();
          });
        });
      }
    kv(g, 0, 1.86, -0.26, 1.96, 0.05, 0.44, '#3f4a3e');
  },
  /** Ruční větrání: kola, klika, roura do filtru. */
  p_vzduch(g, _r) {
    kv(g, -0.55, 0, -0.1, 0.16, 0.95, 0.5, worn('#5a6a5c', 0.25));
    kv(g, 0.05, 0, -0.1, 0.16, 0.95, 0.5, worn('#5a6a5c', 0.25));
    g.at(-0.25, 0.95, -0.1, g => {
      g.push().rx(PI / 2);
      rot(
        g,
        [
          [0.3, -0.16],
          [0.42, -0.12],
          [0.42, 0.12],
          [0.3, 0.16],
          [0, 0.16]
        ],
        worn('#6b7a66', 0.22),
        { seg: 20 }
      );
      g.pop();
    });
    pipe(
      g,
      crv(
        [
          [-0.25, 1.32, -0.1],
          [-0.1, 1.7, -0.14],
          [0.35, 1.78, -0.24],
          [0.68, 1.6, -0.24]
        ],
        10
      ),
      0.13,
      worn('#6f6c60', 0.2),
      { seg: 10 }
    );
    for (const y of [0.1, 0.62, 1.12])
      g.at(0.68, y, -0.24, g => {
        rot(
          g,
          [
            [0.25, 0],
            [0.25, 0.42]
          ],
          worn('#7d8570', 0.2),
          { seg: 16 }
        );
        g.t(0, 0.42, 0).cyl(0.2, 0.25, 0.05, '#4a4f42', { seg: 16 });
      });
    nos(g, [-0.25, 0.95, 0.08], [-0.25, 0.95, 0.24], 0.05, 0.05, ZEL);
    nos(g, [-0.25, 0.95, 0.24], [-0.02, 1.2, 0.24], 0.05, 0.05, ZEL);
    nos(g, [-0.02, 1.2, 0.24], [-0.02, 1.2, 0.44], 0.055, 0.055, '#7a4a2a');
  },
  p_stojka(g, r) {
    // dvě stojky a stropnice těsně u zdi
    const c = worn('#6f5436', 0.2, { rust: '#4d3a24', s: r.f(0, 9) });
    for (const x of [-0.4, 0.4]) valec(g, [x, 0, -0.34], [x + r.f(-0.04, 0.04), 2.25, -0.34], 0.085, c, 8);
    valec(g, [-0.54, 2.32, -0.34], [0.54, 2.32 + r.f(-0.05, 0.05), -0.34], 0.095, c, 8);
    for (const x of [-0.4, 0.4]) kv(g, x, 2.16, -0.34, 0.22, 0.06, 0.2, '#5a4228', { ry: r.f(-0.3, 0.3) });
    if (r.ch(0.4))
      g.at(0.4, 1.55, -0.22, g => {
        pipe(
          g,
          crv(
            [
              [0, 0.12, -0.03],
              [0.05, 0.16, 0],
              [0.07, 0.05, 0]
            ],
            5
          ),
          0.008,
          ZEL,
          { seg: 3 }
        );
        g.at(0.07, -0.16, 0, g => g.cyl(0.05, 0.06, 0.2, '#7a6a3e', { seg: 8, e: -0.4 }));
      });
  },
  p_kvadry(g, r) {
    const c = () => (p: V3) => dk('#b39c70', 0.72 + 0.5 * nz(p[0] * 6 + 3, p[1] * 9, p[2] * 6));
    for (const [x, y, z, q] of [
      [-0.55, 0, 0, 0.03],
      [0.4, 0, -0.05, -0.06],
      [-0.2, 0.36, -0.06, 0.1],
      [0.55, 0.36, 0, -0.03],
      [0.1, 0.72, -0.05, 0.18]
    ] as const)
      if (y < 0.7 || r.ch(0.6)) kv(g, x, y, z, 0.82, 0.35, 0.52, c(), { ry: q, b: 0.02 });
    debris(g, r, 7, 0.2, 0.3, 0.6, ['#b39c70', '#9c8660']);
    // pila na kámen
    if (r.ch(0.5)) {
      patch(g, 8, 1, (u, v) => [lp(-0.7, 0.35, u), 0.42 + v * 0.13 + (u < 0.9 ? 0 : 0.02), 0.3], '#6c6a64', { both: true, e: -0.5 });
      nos(g, [0.35, 0.42, 0.3], [0.5, 0.62, 0.3], 0.04, 0.05, '#6a4a2c');
    }
  },
  p_krystaly(g, r) {
    // kostky soli, každá jinak pootočená
    const n = r.int(9, 14);
    for (let i = 0; i < n; i++) {
      const a = r.f(0, TAU),
        d = r.f(0, 0.36),
        s = r.f(0.09, 0.3) * (1 - d);
      g.push()
        .t(Math.cos(a) * d, s * 0.2 + (0.36 - d) * r.f(0.2, 0.9), Math.sin(a) * d)
        .ry(r.f(0, 3))
        .rx(r.f(-0.6, 0.6))
        .rz(r.f(-0.6, 0.6));
      g.box(s, s * r.f(0.8, 1.5), s, r.pick(['#ead9d2', '#dcbdb6', '#f2e9e2', '#cfa8a4']), { e: -0.85, j: 0.07, ao: 0.4 });
      g.pop();
    }
    patch(
      g,
      12,
      4,
      (u, v) => {
        const a = -u * TAU,
          R = (1 - v) * 0.48 * (0.8 + 0.4 * nz(Math.cos(a) * 2 + 4, Math.sin(a) * 2));
        return [Math.cos(a) * R, 0.26 * v ** 0.7, Math.sin(a) * R];
      },
      '#c9b8b0',
      { wrap: true, e: -0.4 }
    );
  },
  /** Socha, kterou si havíři vytesali: zvonek a kahan v ruce. */
  p_solsocha(g, _r) {
    const c: CF = (p: V3) =>
        mx(mx('#d9c7bf', '#c39d97', sst(0.45, 0.7, nz2(p[0] * 3, p[1] * 5, p[2] * 3))), '#f0e6de', 0.3 * nz(p[0] * 12, p[1] * 12)),
      e = -0.55;
    kv(g, 0, 0, 0, 0.78, 0.36, 0.78, c, { b: 0.04, e });
    g.at(0, 0.36, 0, g => {
      rot(
        g,
        [
          [0.26, 0],
          [0.24, 0.3],
          [0.2, 0.62],
          [0.25, 0.9],
          [0.2, 1.06],
          [0.08, 1.12],
          [0.07, 1.16]
        ],
        c,
        { seg: 12, e }
      );
      g.at(0, 1.26, 0.01, g => {
        g.push().s(0.9, 1.1, 1);
        g.sph(0.13, '#d9c7bf', { seg: 10, e });
        g.pop();
      });
      rot(
        g,
        [
          [0.19, 1.32],
          [0.15, 1.36],
          [0.13, 1.45],
          [0, 1.48]
        ],
        c,
        { seg: 12, e }
      );
      pipe(
        g,
        crv(
          [
            [-0.22, 0.96, 0],
            [-0.32, 0.7, 0.08],
            [-0.2, 0.56, 0.24]
          ],
          6
        ),
        0.062,
        c,
        { seg: 7, e }
      );
      pipe(
        g,
        crv(
          [
            [0.22, 0.96, 0],
            [0.36, 1.0, 0.16],
            [0.34, 1.18, 0.3]
          ],
          6
        ),
        0.062,
        c,
        { seg: 7, e }
      );
      g.at(0.34, 1.2, 0.32, g => {
        const [k, q] = zar('#ffbe6a', 1.1);
        g.cyl(0.05, 0.06, 0.13, hx(k), { seg: 8, e: q });
        g.t(0, 0.13, 0).cyl(0.01, 0.06, 0.05, '#d9c7bf', { seg: 8 });
      });
    });
  },
  p_ledkus(g, r) {
    const L: CF = (p: V3) => mx('#4f7f98', '#d6ecf4', sst(0.1, 0.95, p[1]) * 0.6 + 0.35 * nz(p[0] * 5, p[1] * 5, p[2] * 5));
    for (let i = 0; i < 6; i++) {
      const a = r.f(0, TAU),
        d = i ? r.f(0.14, 0.34) : 0,
        h = (i ? r.f(0.3, 0.75) : 1.05) * (1 - d * 0.5),
        R = r.f(0.09, 0.17);
      g.push()
        .t(Math.cos(a) * d, 0, Math.sin(a) * d)
        .rx(Math.sin(a) * d * 0.9)
        .rz(-Math.cos(a) * d * 0.9);
      rot(
        g,
        [
          [R, 0],
          [R * 0.95, h * 0.6],
          [R * 0.5, h * 0.86],
          [0, h]
        ],
        L,
        { seg: 6, flat: true, e: -0.95 }
      );
      g.pop();
    }
    for (let i = 0; i < 5; i++)
      g.at(r.f(-0.4, 0.4), 0, r.f(-0.4, 0.4), g => g.box(r.f(0.06, 0.16), r.f(0.04, 0.1), r.f(0.06, 0.14), '#a9cfe0', { e: -0.9 }), r.f(0, 3));
  },
  p_maso(g, r, o) {
    for (const x of [-0.92, 0.92]) valec(g, [x, 0, -0.1], [x, 1.98, -0.1], 0.05, DR, 7);
    valec(g, [-1, 1.95, -0.1], [1, 1.95, -0.1], 0.05, DR, 7);
    for (let i = 0; i < 4; i++) {
      const x = -0.66 + i * 0.44;
      pipe(
        g,
        crv(
          [
            [x, 1.95, -0.1],
            [x + 0.03, 1.82, -0.06],
            [x - 0.02, 1.76, -0.1]
          ],
          5
        ),
        0.012,
        '#8a8a84',
        { seg: 4 }
      );
      // co hráč sundal, to už tu nevisí
      if (r.ch(0.15) || o.broken) continue;
      g.at(x, 1.24, -0.1, g => {
        g.push().s(1, 1.9, 0.62).ry(r.f(-0.5, 0.5));
        blob(g, 0.17, 0.28, 0.2, (p: V3) => mx(mx('#7c2f28', '#d3b6a8', sst(0.5, 0.75, nz2(p[0] * 8, p[1] * 5, p[2] * 8))), '#cfe0e8', 0.25), {
          seg: 9,
          n: 7,
          amp: 0.2,
          s: r.f(0, 9)
        });
        g.pop();
      });
    }
    // jinovatka na zemi
    hladina(g, 0.7, (p: V3) => mx('#7f9caa', '#c6dbe4', nz(p[0] * 4, p[2] * 4)), { seg: 14, e: -0.5 });
  },
  p_houby(g, r, o) {
    // pytle s hlívou na regálu, jemně světélkují
    for (const x of [-0.92, 0.92]) for (const z of [-0.4, 0.05]) valec(g, [x, 0, z], [x, 1.3, z], 0.03, DR, 5);
    for (const y of [0.22, 0.82]) {
      kv(g, 0, y, -0.18, 1.9, 0.04, 0.52, DR, { b: 0.008 });
      for (let i = 0; i < 4; i++) {
        const x = -0.68 + i * 0.45;
        g.at(x, y + 0.2, -0.18, g =>
          blob(g, 0.2, 0.19, 0.2, (p: V3) => mx('#8d8674', '#5a5446', nz(p[0] * 9, p[1] * 9, p[2] * 9)), { seg: 9, n: 6, pow: 0.8, amp: 0.1, s: i })
        );
        for (let k = 0; k < 6 && !o.broken; k++) {
          const a = r.f(0.2, PI - 0.2),
            h = r.f(-0.08, 0.14);
          g.at(x + Math.cos(a) * 0.2, y + 0.2 + h, -0.18 + Math.sin(a) * 0.2, g =>
            rot(
              g,
              [
                [0.012, -0.04],
                [0.02, 0],
                [0.075, 0.025],
                [0.05, 0.05],
                [0, 0.056]
              ],
              r.pick(['#cfc7ae', '#b7b8a2', '#dcd6c0']),
              { seg: 8, e: 0.1 }
            )
          );
        }
      }
    }
  },
  p_sudvelky(g, r) {
    const D: CF = (p: V3) => dk('#6b4527', 0.7 + 0.55 * nz(Math.atan2(p[1], p[0]) * 6, p[2] * 1.4)),
      R = 0.92;
    g.at(0, R + 0.16, 0, g => {
      g.push().rx(PI / 2);
      rot(
        g,
        [
          [R * 0.86, -0.9],
          [R * 0.97, -0.45],
          [R, 0],
          [R * 0.97, 0.45],
          [R * 0.86, 0.9]
        ],
        D,
        { seg: 26 }
      );
      for (const y of [-0.78, -0.42, 0.42, 0.78]) {
        const q = lp(R, R * 0.86, (Math.abs(y) / 0.9) ** 2);
        rot(
          g,
          [
            [q + 0.012, y - 0.045],
            [q + 0.022, y],
            [q + 0.012, y + 0.045]
          ],
          worn('#4b4640', 0.4),
          { seg: 26, e: -0.2 }
        );
      }
      g.t(0, 0.84, 0);
      hladina(g, R * 0.86, (p: V3) => dk('#7a5230', 0.74 + 0.5 * nz(Math.floor(p[0] * 7) * 3.1, p[2] * 1.2)), { seg: 26 });
      g.pop();
      // vyřezaný hrozen, letopočet a kohout
      g.at(0, 0.16, 0.87, g => {
        for (let i = 0; i < 10; i++) {
          const y = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2),
            x = i - (y * (y + 1)) / 2 - y / 2;
          g.at(x * 0.1, -0.15 + y * 0.09, 0, g => g.sph(0.052, '#8f6338', { seg: 7 }));
        }
      });
      valec(g, [0, -0.58, 0.84], [0, -0.58, 1.02], 0.045, MOS, 8, { e: -0.5 });
      nos(g, [0, -0.6, 0.98], [0, -0.7, 0.98], 0.04, 0.04, MOS, { e: -0.5 });
      kv(g, 0, -0.55, 0.96, 0.14, 0.025, 0.03, MOS, { e: -0.5 });
    });
    for (const z of [-0.55, 0.5])
      for (const s of [-1, 1]) {
        g.push()
          .t(s * 0.6, 0, z)
          .rz(s * 0.4);
        kv(g, 0, 0, 0, 0.26, 0.42, 0.18, DR);
        g.pop();
      }
    g.at(
      0.05,
      0,
      1.0,
      g =>
        rot(
          g,
          [
            [0.08, 0],
            [0.12, 0.06],
            [0.1, 0.16],
            [0.12, 0.18]
          ],
          '#7c4a30',
          { seg: 9 }
        ),
      r.f(0, 3)
    );
  },
  p_luzko_kamen(g, r) {
    const K: CF = (p: V3) => dk('#7b684f', 0.72 + 0.5 * nz2(p[0] * 4, p[1] * 5, p[2] * 4));
    kv(g, 0, 0, -0.08, 1.92, 0.4, 0.8, K, { b: 0.06 });
    kv(g, 0.06, 0.4, -0.08, 1.6, 0.06, 0.66, (p: V3) => dk('#5d4a38', 0.8 + 0.4 * nz(p[0] * 7, p[2] * 7)), { b: 0.02 });
    g.at(-0.72, 0.42, -0.08, g => blob(g, 0.16, 0.08, 0.28, '#857660', { seg: 9, n: 5, pow: 0.7 }));
    svice(g, 0.84, 0.4, 0.16, 0.1, r(), r.ch(0.4));
  },
  p_lehatko_kamen(g, r) {
    const M: CF = (p: V3) => mx('#c8bea4', '#8f9f96', sst(0.45, 0.6, nz2(p[0] * 3, p[1] * 3 + 5, p[2] * 3)));
    kv(g, 0, 0, -0.1, 1.9, 0.46, 0.72, M, { b: 0.05, e: -0.45 });
    for (let i = 0; i < 9; i++) kv(g, -0.8 + i * 0.2, 0.14, 0.265, 0.14, 0.14, 0.012, i % 2 ? '#2f8a8c' : '#d2a94c', { plain: true, e: -0.6 });
    g.at(0.5, 0.46, -0.1, g => {
      g.push().s(1, 0.5, 1);
      blob(g, 0.26, 0.12, 0.2, r.pick(['#b7a98a', '#8a5a4a']), { seg: 9, n: 5, pow: 0.7, amp: 0.2 });
      g.pop();
    });
  },
  p_bazenek(g, r, o) {
    const M: CF = (p: V3) => mx('#b9ae93', '#7d8f88', sst(0.45, 0.62, nz2(p[0] * 3, p[1] * 3, p[2] * 3)));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8,
        q = a + TAU / 8;
      nos(g, [Math.cos(a) * 0.86, 0.2, Math.sin(a) * 0.86], [Math.cos(q) * 0.86, 0.2, Math.sin(q) * 0.86], 0.24, 0.4, M, { e: -0.4 });
    }
    g.at(0, 0.3, 0, g =>
      hladina(g, 0.82, (p: V3) => mx(o.on ? '#1f7f7c' : '#22383a', o.on ? '#8fe6d6' : '#4a6a68', sst(0.46, 0.64, nz2(p[0] * 4 + 2, p[2] * 4))), {
        seg: 16,
        e: 0.42
      })
    );
    // horká voda přiteče, až hráč pustí pramen
    if (!o.on) return;
    g.kour(0, 0.4, 0, 0.35);
    for (let i = 0; i < 3; i++) g.at(r.f(-0.4, 0.4), 0.305, r.f(-0.4, 0.4), g => hladina(g, r.f(0.03, 0.07), '#c9f6ea', { seg: 8, e: 0.5 }));
  },

  // ═════════ síně ═════════
  ps_stoky(g, r) {
    // molo, loďky a lampy s jmény; voda pod nimi patří místnosti (kanál v podzemi.ts)
    for (let i = 0; i < 11; i++) kv(g, -2.2 + i * 0.44, 0.3, -1.02, 0.4, 0.06, 0.92, DR, { b: 0.01, rz: r.f(-0.015, 0.015) });
    for (const x of [-2.2, -0.7, 0.8, 2.2]) for (const z of [-1.4, -0.62]) valec(g, [x, 0, z], [x, 0.36 + (z > -1 ? 0.5 : 0), z], 0.07, DR, 7);
    const lod = (x: number, z: number, ry: number, c: string, j: number) =>
      g.at(
        x,
        0.05,
        z,
        g => {
          const L = 1.05;
          for (const s of [-1, 1])
            patch(
              g,
              14,
              4,
              (u, v) => {
                const t = u * 2 - 1,
                  w = 0.36 * (1 - Math.abs(t) ** 2.4);
                return [t * L, 0.02 + v * (0.3 + 0.13 * t * t), s * w * (0.45 + 0.55 * v)];
              },
              (p: V3) => mx(dk(c, 0.75 + 0.4 * nz(p[0] * 5, p[1] * 14)), '#2a2018', p[1] < 0.1 ? 0.5 : 0),
              { both: true }
            );
          for (const t of [-0.45, 0.1, 0.6]) kv(g, t, 0.2, 0, 0.16, 0.03, 0.56 * (1 - Math.abs(t) ** 2.4), DR, { b: 0.006 });
          nos(g, [-0.5, 0.33, 0.44], [0.75, 0.34, 0.3], 0.03, 0.03, DR);
          // lampa na přídi
          nos(g, [0.92, 0.3, 0], [0.96, 1.05, 0], 0.035, 0.035, DR);
          const [k, e] = zar('#ffc46a', 1.3);
          g.at(0.96, 0.8, 0.11, g => {
            g.cyl(0.05, 0.06, 0.16, hx(k), { seg: 8, e });
            g.t(0, 0.16, 0).cyl(0.01, 0.075, 0.06, '#3a332a', { seg: 8 });
          });
          kv(g, 0.7, 0.24, 0.3, 0.34, 0.12, 0.012, '#e0d4b0', { ry: 0.5 });
          if (j) g.at(-0.4, 0.23, 0, g => blob(g, 0.2, 0.1, 0.2, '#6a4a3a', { seg: 9, n: 5, pow: 0.7 }));
        },
        ry
      );
    lod(-1.15, 0.12, 0.08, '#4f7383', 1);
    lod(1.1, 0.2, -0.12, '#8a3b2c', 0);
    lod(0.05, 1.02, 0.03, '#5f7a4c', 1);
    // šňůra s lucernami nad molem
    for (const x of [-2.2, 2.2]) valec(g, [x, 0.3, -1.4], [x, 2.35, -1.4], 0.05, DR, 6);
    lano(g, [-2.2, 2.28, -1.4], [2.2, 2.28, -1.4], 0.22, 0.014, '#2a2620', 14);
    for (let i = 1; i < 6; i++) {
      const t = i / 6,
        y = 2.28 - 0.88 * t * (1 - t);
      const [k, e] = zar(['#ffb85a', '#ff8f4a', '#ffd48a'][i % 3], 1.2);
      g.at(lp(-2.2, 2.2, t), y - 0.2, -1.4, g => {
        rot(
          g,
          [
            [0.03, -0.1],
            [0.1, -0.03],
            [0.1, 0.05],
            [0.03, 0.12]
          ],
          k,
          { seg: 9, e, j: 0 }
        );
      });
    }
    sud(g, 0.2, 0.5, DR);
  },
  ps_kryt(g, _r, o) {
    // skleněný plán města: ulice svítí, oranžově bliká dům, kterým se odtud leze, a zeleně domov
    for (const x of [-2.3, 2.3]) kv(g, x, 0, -1.2, 0.14, 2.6, 0.3, worn('#4c5a50', 0.2));
    kv(g, 0, 2.46, -1.2, 4.7, 0.14, 0.3, worn('#4c5a50', 0.2));
    kv(g, 0, 0, -1.2, 4.7, 0.6, 0.4, worn('#4c5a50', 0.2));
    kv(g, 0, 0.6, -1.24, 4.5, 1.88, 0.04, '#0d2420', { plain: true, e: 0.25 });
    const [u, ue] = zar('#7fe8b8', 0.5);
    for (let i = 0; i < 7; i++) {
      const x = -2 + i * 0.62 + 0.14 * Math.sin(i * 3);
      nos(g, [x, 0.68, -1.21], [x + 0.14 * Math.cos(i), 2.4, -1.21], 0.018, 0.006, u, { e: ue });
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.82 + i * 0.34;
      nos(g, [-2.15, y + 0.05 * Math.sin(i * 2), -1.21], [2.15, y + 0.1 * Math.cos(i * 2), -1.21], 0.018, 0.006, u, { e: ue });
    }
    // řeka
    const [rk, re] = zar('#4aa8e0', 0.5),
      Q = crv(
        [
          [-2.2, 1.9, -1.206],
          [-1, 1.5, -1.206],
          [0.3, 1.8, -1.206],
          [1.2, 1.2, -1.206],
          [2.2, 0.9, -1.206]
        ],
        22
      );
    for (let i = 1; i < Q.length; i++) nos(g, Q[i - 1], Q[i], 0.075, 0.006, rk, { e: re, cap: false });
    for (let i = 0; i < 46; i++) {
      const x = -2.05 + ((i * 0.618) % 1) * 4.1,
        y = 0.74 + ((i * 0.377) % 1) * 1.6;
      kv(g, x, y, -1.206, 0.09, 0.06, 0.008, '#2c5248', { plain: true, e: 0.3 });
    }
    (o.txt || '0.6,0.6').split(';').forEach((q, i) => {
      const [a, b] = q.split(',').map(Number),
        x = lp(-1.95, 1.95, Math.min(1, Math.max(0, a))),
        y = lp(2.28, 0.84, Math.min(1, Math.max(0, b))),
        c = i ? '#fff0b0' : '#ffae4a';
      // tmavý terčík pod světlem, ať se neztratí mezi ulicemi
      rot(
        g
          .push()
          .t(x, y, -1.2)
          .rx(PI / 2),
        [
          [0, 0],
          [0.26, 0],
          [0.26, 0.012],
          [0, 0.012]
        ] as V2[],
        '#07120f',
        { seg: 16 }
      );
      g.pop();
      const [zc, ze] = zar(c, 0.95),
        q2 = i ? 0.19 : 0.15;
      kv(g, x, y - q2 / 2, -1.17, q2, q2, 0.02, zc, { plain: true, e: ze });
      rot4(g, x, y, -1.18, 0.2, c);
      if (i) rot4(g, x, y, -1.18, 0.3, c);
    });
    // pult s telefony a křesla
    kv(g, 0, 0, 0.2, 3.6, 0.72, 0.62, worn('#5c6a58', 0.15));
    kv(g, 0, 0.72, 0.2, 3.7, 0.05, 0.72, '#3a342c', { b: 0.012 });
    for (let i = 0; i < 5; i++) {
      const x = -1.45 + i * 0.72;
      kv(g, x, 0.77, 0.2, 0.24, 0.09, 0.2, i === 2 ? '#a02c20' : '#1b1a19', { b: 0.03 });
      nos(g, [x - 0.13, 0.9, 0.2], [x + 0.13, 0.9, 0.2], 0.05, 0.05, i === 2 ? '#b23427' : '#232120');
      svitidlo(g, x + 0.24, 0.8, 0.36, 0.022, i % 2 ? '#8aff9a' : '#ffb050', true);
    }
    for (const x of [-1.1, 0, 1.1]) {
      kv(g, x, 0.4, 1.05, 0.46, 0.08, 0.44, '#3c2a22', { b: 0.03 });
      kv(g, x, 0.48, 1.25, 0.46, 0.5, 0.07, '#3c2a22', { b: 0.03 });
      valec(g, [x, 0, 1.05], [x, 0.4, 1.05], 0.035, ZEL, 6);
    }
  },
  ps_kata(g, r) {
    // ruční tiskařský lis, sušící šňůry s letáky a kasa s literami
    const L = worn('#33383a', 0.18);
    for (const x of [-0.72, 0.72]) for (const z of [-0.36, 0.36]) nos(g, [x, 0, z * 1.15], [x * 0.9, 0.7, z], 0.1, 0.1, L);
    kv(g, 0, 0.68, 0, 1.75, 0.1, 0.86, L, { b: 0.03 });
    kv(g, 0.1, 0.78, 0, 1.1, 0.04, 0.7, '#8d8a80', { e: -0.5 });
    kv(g, 0.1, 0.82, 0, 0.9, 0.006, 0.6, '#e8dfc2');
    for (let i = 0; i < 8; i++) kv(g, 0.1, 0.827, -0.22 + i * 0.062, 0.66 - (i % 3) * 0.12, 0.003, 0.02, '#2a2520', { plain: true });
    for (const x of [-0.62, 0.62]) {
      rot4sl(g, x);
    }
    kv(g, 0, 1.62, 0, 1.5, 0.2, 0.3, L, { b: 0.05 });
    valec(g, [0, 1.0, 0], [0, 1.85, 0], 0.08, '#8d8a80', 10, { e: -0.6 });
    kv(g, 0, 0.96, 0, 0.9, 0.07, 0.62, L, { b: 0.02 });
    nos(g, [0, 1.35, 0.05], [0.95, 1.42, 0.5], 0.05, 0.05, '#7a4e2c');
    g.at(0.98, 1.42, 0.52, g => g.sph(0.07, '#7a4e2c', { seg: 8 }));
    // kasa
    g.push().t(-1.8, 0, 0).ry(0.25);
    kv(g, 0, 0, 0, 0.95, 0.9, 0.5, DR);
    g.push().t(0, 0.9, 0).rx(0.3);
    kv(g, 0, 0, 0, 1, 0.05, 0.62, '#4d3722');
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 4; k++)
        kv(g, -0.42 + i * 0.12, 0.045, -0.22 + k * 0.145, 0.1, 0.014, 0.12, r.pick(['#77736a', '#8a867a', '#5c594f']), { plain: true, e: -0.5 });
    g.pop();
    g.pop();
    // letáky na šňůrách
    for (const [z, y] of [
      [-1.25, 2.1],
      [-0.85, 1.92]
    ]) {
      lano(g, [-2.45, y, z], [2.45, y, z], 0.1, 0.01, '#8a7a5a', 12);
      for (let i = 0; i < 9; i++) {
        if (r.ch(0.15)) continue;
        const t = (i + 0.8) / 10,
          Y = y - 0.4 * t * (1 - t);
        g.push()
          .t(lp(-2.45, 2.45, t), Y, z)
          .rx(r.f(-0.12, 0.12))
          .ry(r.f(-0.15, 0.15));
        pnq(g, 0.3, 0.42, '#ddd2b2');
        for (let k = 0; k < 6; k++) kv(g, 0, -0.1 - k * 0.05, 0.004, 0.22 - (k % 2) * 0.05, 0.014, 0.002, '#3a342c', { plain: true });
        g.pop();
      }
    }
    for (let i = 0; i < 3; i++) kv(g, 1.75 + r.f(-0.05, 0.05), i * 0.14, 0.1, 0.5, 0.14, 0.36, '#d3c7a6', { ry: r.f(-0.1, 0.1), b: 0.01 });
    g.at(1.75, 0.42, 0.1, g => {
      const [k, e] = zar('#ffc46a', 1.2);
      g.cyl(0.07, 0.09, 0.05, ZEL, { seg: 9 });
      g.t(0, 0.05, 0).cyl(0.05, 0.06, 0.18, hx(k), { seg: 9, e });
      g.t(0, 0.18, 0).cyl(0.02, 0.08, 0.05, ZEL, { seg: 9 });
    });
  },
  ps_klaster(g, r) {
    // stupně ve skále, na nich stovky svíček, nad nimi zčernalá malba
    const K: CF = (p: V3) => dk('#7a654c', 0.66 + 0.55 * nz2(p[0] * 3, p[1] * 4, p[2] * 3));
    for (let i = 0; i < 5; i++) kv(g, 0, 0, -1.25 + (4 - i) * 0.24 - 0.12, 4.7 - (4 - i) * 0.1, 0.26 + i * 0.27, 0.36, K, { b: 0.05 });
    // malba: tři postavy se svatozáří, tvář už není znát
    kv(g, 0, 1.3, -1.42, 4.4, 1.5, 0.06, (p: V3) => mx('#4b3a2c', '#2f4a58', sst(0.4, 0.7, nz2(p[0] * 2, p[1] * 2))), { b: 0.02 });
    for (const [x, s] of [
      [-1.35, 0.85],
      [0, 1],
      [1.35, 0.85]
    ]) {
      g.at(x, 2.2, -1.375, g => {
        g.push().rx(PI / 2);
        hladina(g, 0.3 * s, '#c2912f', { seg: 22, e: -0.9 });
        g.t(0, 0.006, 0);
        hladina(g, 0.235 * s, '#6d3324', { seg: 18 });
        g.t(0, 0.006, 0.02);
        hladina(g, 0.15 * s, '#8d6a4c', { seg: 14 });
        g.pop();
      });
      patch(
        g,
        8,
        6,
        (u, v) => {
          const w = lp(0.44, 0.17, v ** 1.4) * s;
          return [x + lp(-w, w, u), lp(1.35, 2.0, v), -1.368];
        },
        (p: V3, u: number) => mx(x ? '#6a2f28' : '#2c4f66', '#c79a3c', Math.abs(u - 0.5) < 0.08 ? 0.8 : 0.25 * nz(p[0] * 9, p[1] * 5)),
        { e: -0.25 }
      );
    }
    // svíčky: husté dole, řidší nahoře
    for (let i = 0; i < 5; i++) {
      const z = -1.25 + (4 - i) * 0.24 - 0.02,
        y = 0.26 + i * 0.27;
      for (let k = 0; k < 17; k++) {
        if (r.ch(0.16)) continue;
        svice(g, -2.15 + k * 0.268 + r.f(-0.06, 0.06), y, z + r.f(-0.05, 0.05), r.f(0.05, 0.19), r(), r.ch(0.86));
      }
      for (let k = 0; k < 14; k++) {
        const x = r.f(-2.2, 2.2);
        nos(g, [x, y - 0.01, z + 0.075], [x, y - r.f(0.06, 0.2), z + 0.08], 0.04, 0.012, '#c9bb94', { cap: false });
      }
    }
    for (let i = 0; i < 20; i++) svice(g, r.f(-2.2, 2.2), 0, r.f(0.25, 1.2) * (0.6 + 0.4 * r()), r.f(0.04, 0.12), r(), r.ch(0.7));
  },
  ps_sul(g, r) {
    // lustr ze solných křišťálů nad vytesaným stolem
    const S: CF = (p: V3) => mx('#dccac2', '#bf938f', sst(0.48, 0.72, nz2(p[0] * 2, p[1] * 3, p[2] * 2)));
    for (const x of [-2.2, 2.2])
      g.at(x, 0, -0.9, g => {
        rot(
          g,
          [
            [0.34, 0],
            [0.34, 0.16],
            [0.24, 0.22],
            [0.2, 1.3],
            [0.22, 2.2],
            [0.34, 2.45],
            [0.4, 2.9]
          ],
          S,
          { seg: 10, flat: true, e: -0.5 }
        );
      });
    // reliéf mezi sloupy: slunce a havíři
    kv(g, 0, 0.3, -1.3, 4, 1.9, 0.14, S, { b: 0.04, e: -0.4 });
    for (let i = 0; i < 13; i++) {
      const a = (i / 12) * PI;
      nos(
        g,
        [Math.cos(a) * 0.36, 0.95 + Math.sin(a) * 0.36, -1.21],
        [Math.cos(a) * (i % 2 ? 0.78 : 0.96), 0.95 + Math.sin(a) * (i % 2 ? 0.78 : 0.96), -1.21],
        0.06,
        0.05,
        '#ecdcd2',
        { e: -0.6 }
      );
    }
    g.at(0, 0.95, -1.21, g => {
      g.push().rx(PI / 2);
      rot(
        g,
        [
          [0.32, 0],
          [0.26, 0.07],
          [0, 0.1]
        ],
        '#f0e2d6',
        { seg: 18, e: -0.6, a0: PI, a1: TAU }
      );
      g.pop();
    });
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = s * (1.1 + i * 0.32);
        g.at(x, 0.62, -1.2, g => {
          g.push().s(1, 1, 0.5);
          rot(
            g,
            [
              [0.1, 0],
              [0.085, 0.3],
              [0.1, 0.46],
              [0.03, 0.54]
            ],
            S,
            { seg: 8, e: -0.5 }
          );
          g.at(0, 0.62, 0, g => g.sph(0.07, '#e2d0c6', { seg: 8, e: -0.5 }));
          g.pop();
        });
        nos(g, [x + 0.1, 0.92, -1.16], [x + 0.2 * s, 1.4, -1.16], 0.03, 0.03, '#e2d0c6', { e: -0.5 });
      }
    // lustr: tři patra kruhů, prameny a svíčky
    pipe(
      g,
      [
        [0, 2.9, 0.1],
        [0, 2.3, 0.1]
      ],
      0.02,
      ZEL,
      { seg: 5 }
    );
    for (const [R, y, n] of [
      [0.95, 1.86, 16],
      [0.62, 2.12, 11],
      [0.3, 2.34, 7]
    ] as const) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU,
          b = ((i + 1) / 24) * TAU;
        nos(g, [Math.cos(a) * R, y, 0.1 + Math.sin(a) * R], [Math.cos(b) * R, y, 0.1 + Math.sin(b) * R], 0.05, 0.05, '#d9c3ba', {
          e: -0.7,
          cap: false
        });
      }
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          x = Math.cos(a) * R,
          z = 0.1 + Math.sin(a) * R;
        if (i % 2 === 0) svice(g, x, y + 0.02, z, 0.09, i * 0.17 + R, true);
        for (let k = 0; k < 3; k++)
          g.at(x, y - 0.1 - k * 0.085, z, g => {
            g.push().ry(a + k);
            g.s(1, 1.5, 1);
            g.sph(0.03 - k * 0.005, r.pick(['#fff0e4', '#ffe2d4', '#f6d6cc']), { seg: 5, e: 0.34, j: 0.1 });
            g.pop();
          });
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        lano(g, [Math.cos(a) * R, y, 0.1 + Math.sin(a) * R], [0, 2.6, 0.1], 0.05, 0.007, '#e9d8cf', 5);
      }
    }
    kv(g, 0, 0, 0.35, 1.9, 0.5, 0.7, S, { b: 0.06, e: -0.45 });
    for (let i = 0; i < 4; i++)
      g.at(-0.6 + i * 0.4, 0.5, 0.35, g =>
        rot(
          g,
          [
            [0.04, 0],
            [0.05, 0.02],
            [0.012, 0.05],
            [0.012, 0.1],
            [0.05, 0.14],
            [0.055, 0.2]
          ],
          '#efe2da',
          { seg: 8, e: -0.9 }
        )
      );
  },
  ps_karez(g, r) {
    // kruh hlíny pod šachtou: strom, tráva, studánka
    rot(
      g,
      [
        [1.42, 0],
        [1.42, 0.3],
        [1.28, 0.34],
        [1.24, 0.26]
      ],
      (p: V3) => dk('#a37c50', 0.72 + 0.5 * nz(p[0] * 5, p[1] * 9, p[2] * 5)),
      { seg: 22 }
    );
    g.at(0, 0.24, 0, g => hladina(g, 1.27, (p: V3) => mx('#3d2f1e', '#4f6a2c', sst(0.35, 0.65, nz2(p[0] * 3, p[2] * 3))), { seg: 22 }));
    // kmen se dělí na tři větve
    const kmen = worn('#6a5240', 0.2, { rust: '#4a382a' }),
      V: V3[][] = [
        [
          [0, 0.2, 0],
          [0.06, 0.8, 0.02],
          [-0.12, 1.3, 0.06],
          [-0.55, 1.8, 0.2]
        ],
        [
          [0.05, 0.75, 0],
          [0.32, 1.25, -0.05],
          [0.7, 1.75, 0]
        ],
        [
          [-0.05, 1.1, 0.02],
          [0.05, 1.6, -0.2],
          [0.1, 2.2, -0.24]
        ]
      ];
    for (const [i, q] of V.entries()) {
      const P = crv(q, 9);
      pipe(
        g,
        P,
        P.map((_p, k) => lp(i ? 0.075 : 0.14, 0.03, k / (P.length - 1))),
        kmen,
        { seg: 7 }
      );
    }
    // listí v chomáčích, mezi ním granátová jablka a květy
    const Z = ['#4f7a30', '#5f8c38', '#3f6a2a', '#7a9c42'];
    for (const [x, y, z, R] of [
      [-0.6, 1.92, 0.2, 0.5],
      [0.76, 1.86, 0.02, 0.48],
      [0.1, 2.34, -0.22, 0.52],
      [-0.2, 1.7, 0.4, 0.36],
      [0.4, 1.6, 0.34, 0.34],
      [-0.95, 1.62, -0.06, 0.3],
      [0.45, 2.16, -0.3, 0.4]
    ])
      for (let i = 0; i < 46; i++) {
        const a = r.f(0, TAU),
          b = Math.acos(r.f(-1, 1)),
          k = R * r.f(0.55, 1),
          p: V3 = [x + Math.sin(b) * Math.cos(a) * k, y + Math.cos(b) * k * 0.78, z + Math.sin(b) * Math.sin(a) * k];
        g.push()
          .t(...p)
          .ry(a)
          .rx(r.f(-1, 1))
          .rz(r.f(-0.8, 0.8));
        const s = r.f(0.07, 0.12),
          c = dk(r.pick(Z), 0.75 + 0.5 * sst(-0.4, 0.5, p[1] - y));
        patch(g, 2, 2, (u, v) => [(u - 0.5) * s * Math.sin(v * PI + 0.25), 0.02 * Math.sin(u * PI), v * s * 1.9], c, { both: true });
        g.pop();
      }
    for (let i = 0; i < 13; i++) {
      const a = r.f(0, TAU),
        k = r.f(0.35, 1);
      g.at(Math.cos(a) * k, r.f(1.3, 2.0), Math.sin(a) * k * 0.55, g => {
        g.sph(0.072, r.pick(['#a8281c', '#b83a22', '#8e2018']), { seg: 8, e: -0.6 });
        g.t(0, -0.09, 0).cyl(0.02, 0.034, 0.035, '#7a2a18', { seg: 6 });
      });
    }
    for (let i = 0; i < 60; i++) {
      const a = r.f(0, TAU),
        k = r.f(0.25, 1.18),
        h = r.f(0.08, 0.22);
      g.push()
        .t(Math.cos(a) * k, 0.25, Math.sin(a) * k)
        .ry(a)
        .rx(r.f(-0.4, 0.4));
      g.tri([-0.012, 0, 0], [0.012, 0, 0], [0, h, 0.02], r.pick(['#5d8a34', '#75a042', '#4a742a'])).tri(
        [0.012, 0, 0],
        [-0.012, 0, 0],
        [0, h, 0.02],
        '#5d8a34'
      );
      g.pop();
    }
    // stružka a džbány
    patch(
      g,
      3,
      12,
      (u, v) => [lp(-0.13, 0.13, u) + 0.1 * Math.sin(v * 5) + 1.6 + v * 0.8, 0.03, lp(-1.3, 1.3, v)],
      (p: V3) => mx('#2c5a60', '#a8dcd6', sst(0.5, 0.66, nz2(p[0] * 5, p[2] * 4))),
      { e: -1 }
    );
    for (const [x, z, s] of [
      [-1.9, 0.6, 1],
      [-2.1, -0.1, 0.8],
      [-1.75, -0.8, 1.15]
    ])
      g.at(x, 0, z, g => {
        g.s(s);
        rot(
          g,
          [
            [0.1, 0],
            [0.24, 0.16],
            [0.26, 0.34],
            [0.12, 0.56],
            [0.1, 0.64],
            [0.14, 0.68]
          ],
          (p: V3) => (p[1] > 0.3 && p[1] < 0.4 ? dk('#2f7f86', 1) : dk('#a8693c', 0.75 + 0.45 * nz(p[0] * 7, p[1] * 7, p[2] * 7))),
          { seg: 13 }
        );
      });
  },
  ps_led(g, r) {
    // kvádr čirého ledu a v něm mamut
    const H: CF = (p: V3) => mx('#4a3324', '#7a573a', nz2(p[0] * 9, p[1] * 3, p[2] * 9));
    g.push().t(0.1, 0.12, -0.2);
    g.at(0.25, 1.3, 0, g => blob(g, 1.02, 0.72, 0.55, H, { seg: 16, n: 10, amp: 0.1, pow: 0.9, s: 3 }));
    g.at(-0.62, 1.72, 0, g => blob(g, 0.5, 0.52, 0.42, H, { seg: 14, n: 9, amp: 0.08, s: 5 }));
    g.at(-0.6, 2.18, 0, g => blob(g, 0.26, 0.2, 0.26, H, { seg: 10, n: 6, amp: 0.15 }));
    for (const [x, z, h] of [
      [-0.35, 0.28, 0.95],
      [-0.2, -0.3, 0.95],
      [0.85, 0.3, 0.9],
      [0.95, -0.28, 0.9]
    ])
      rotAt(
        g,
        x,
        0,
        z,
        [
          [0.19, 0],
          [0.17, 0.12],
          [0.16, h * 0.6],
          [0.22, h]
        ],
        H
      );
    pipe(
      g,
      crv(
        [
          [-1.0, 1.7, 0],
          [-1.32, 1.3, 0.02],
          [-1.34, 0.8, 0.05],
          [-1.16, 0.42, 0.1],
          [-0.98, 0.42, 0.14]
        ],
        14
      ),
      Array.from({ length: 15 }, (_, i) => lp(0.17, 0.06, i / 14)),
      H,
      { seg: 9 }
    );
    for (const s of [-1, 1]) {
      const P = crv(
        [
          [-0.92, 1.42, s * 0.2],
          [-1.3, 1.02, s * 0.44],
          [-1.72, 0.98, s * 0.5],
          [-1.98, 1.36, s * 0.34]
        ],
        14
      );
      pipe(
        g,
        P,
        P.map((_p, i) => lp(0.085, 0.014, i / (P.length - 1))),
        (p: V3) => mx('#dccfa8', '#b59c6a', nz(p[0] * 6, p[1] * 6)),
        { seg: 8, e: -0.4 }
      );
      g.at(-0.5, 1.78, s * 0.42, g => {
        g.push()
          .rx(s * 0.25)
          .s(1, 1.3, 0.3);
        g.sph(0.17, '#4d3626', { seg: 8 });
        g.pop();
      });
      svitidlo(g, -0.98, 1.84, s * 0.27, 0.032, '#1a1210', false);
    }
    for (let i = 0; i < 90; i++) {
      const x = r.f(-0.7, 1.15),
        s = r.ch(0.5) ? 1 : -1,
        y = r.f(0.7, 1.1);
      nos(g, [x, y, s * 0.5], [x + r.f(-0.05, 0.05), y - r.f(0.18, 0.36), s * 0.52], 0.035, 0.01, r.pick(['#5a3f2a', '#6d4d32', '#46301f']), {
        cap: false
      });
    }
    g.pop();
    // led kolem: jen hrany, praskliny a bílé čepice, ať je dovnitř vidět
    const E: V3[] = [
        [-2.35, 0, 0.95],
        [2.2, 0, 1.05],
        [2.3, 0, -1.2],
        [-2.3, 0, -1.3]
      ],
      T: V3[] = [
        [-2.15, 2.75, 0.75],
        [1.95, 2.9, 0.8],
        [2.1, 2.7, -1.1],
        [-2.1, 2.95, -1.15]
      ],
      I: CF = (p: V3) => mx('#6fa9c4', '#e6f6fc', 0.4 + 0.5 * nz(p[0] * 4, p[1] * 4, p[2] * 4));
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      nos(g, E[i], T[i], 0.09, 0.09, I, { e: 0.16, n: 6 });
      nos(g, T[i], T[n], 0.12, 0.1, I, { e: 0.16, n: 6 });
      nos(g, E[i], E[n], 0.16, 0.16, I, { e: 0.08, n: 6 });
    }
    // zadní stěna modře prosvítá
    patch(
      g,
      14,
      9,
      (u, v) => [lp(-2.25, 2.2, u), v * 2.8, -1.24 + 0.08 * nz(u * 8, v * 8)],
      (p: V3) => mx('#123a54', '#4f9cc0', sst(0.3, 0.8, nz2(p[0] * 1.4, p[1] * 1.4)) * 0.8 + 0.2 * (p[1] / 2.8)),
      { e: 0.42 }
    );
    for (let i = 0; i < 22; i++) {
      const a: V3 = [r.f(-2, 1.9), r.f(0.2, 2.6), 0.9],
        L = r.f(0.2, 0.7),
        q = r.f(0, 3.1);
      nos(g, a, [a[0] + Math.cos(q) * L, Math.min(2.7, a[1] + Math.sin(q) * L), 0.9], 0.012, 0.004, '#dff4fb', { e: 0.3, cap: false });
    }
    for (let i = 0; i < 26; i++) g.at(r.f(-1.9, 1.8), r.f(0.3, 2.6), r.f(0.3, 0.9), g => g.sph(r.f(0.008, 0.03), '#e9f8ff', { seg: 5, e: 0.4 }));
    for (let i = 0; i < 9; i++)
      g.at(
        r.f(-2.4, 2.4),
        0,
        r.f(1.05, 1.45),
        g => g.box(r.f(0.1, 0.32), r.f(0.06, 0.24), r.f(0.1, 0.26), '#9fcbdd', { e: -0.95, j: 0.12 }),
        r.f(0, 3)
      );
  },
  ps_kolektor(g, r) {
    // lavice s hlínou na horkých trubkách, nad nimi růžové zářivky
    for (const z of [-1.1, -0.72]) valec(g, [-2.5, 0.24, z], [2.5, 0.24, z], 0.17, worn('#8a8070', 0.2), 10);
    for (const z of [-0.9, 0.42]) {
      kv(g, 0, 0.44, z, 4.6, 0.3, 0.62, DR, { b: 0.02 });
      kv(g, 0, 0.72, z, 4.4, 0.03, 0.5, '#2f2318', { plain: true });
      for (const x of [-2.1, 0, 2.1]) kv(g, x, 0, z, 0.1, 0.44, 0.5, DR);
    }
    for (let i = 0; i < 9; i++) {
      // rajčata na tyčkách
      const x = -2 + i * 0.5,
        z = -0.9,
        h = r.f(0.8, 1.15);
      nos(g, [x, 0.72, z], [x + 0.03, 0.8 + h, z], 0.022, 0.022, DR);
      for (let k = 0; k < 15; k++) {
        const y = 0.82 + (k / 15) * h,
          a = k * 2.4,
          L = r.f(0.14, 0.26) * (1 - k / 26);
        g.push().t(x, y, z).ry(a).rx(0.35);
        patch(
          g,
          2,
          3,
          (u, v) => [(u - 0.5) * 0.13 * Math.sin(v * PI * 0.92 + 0.2), -0.05 * v * v, v * L],
          r.pick(['#3f7a2c', '#4d8c34', '#5f9a3e']),
          { both: true }
        );
        g.pop();
      }
      for (let k = 0; k < 4; k++) {
        const a = r.f(0, TAU);
        g.at(x + Math.cos(a) * 0.09, r.f(0.9, 0.75 + h * 0.8), z + Math.abs(Math.sin(a)) * 0.13, g =>
          g.sph(r.f(0.04, 0.062), r.pick(['#d23a20', '#e0552a', '#c8a030', '#c42e1c']), { seg: 8, e: -0.7 })
        );
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = -2.1 + i * 0.38,
        z = 0.42;
      for (let k = 0; k < 9; k++) {
        g.push()
          .t(x + r.f(-0.05, 0.05), 0.74, z + r.f(-0.08, 0.08))
          .ry(k * 0.7)
          .rx(-0.5 - r.f(0, 0.5));
        patch(
          g,
          2,
          3,
          (u, v) => [(u - 0.5) * 0.1 * Math.sin(v * PI * 0.9 + 0.25), v * 0.2, 0.03 * v * v],
          r.pick(i % 3 ? ['#6fa644', '#83b851'] : ['#4a7a3a', '#5a8a42']),
          { both: true }
        );
        g.pop();
      }
    }
    // citroník v kbelíku
    g.at(2.1, 0, 1.1, g => {
      rot(
        g,
        [
          [0.17, 0],
          [0.23, 0.3]
        ],
        worn('#7f8a88', 0.3),
        { seg: 12 }
      );
      pipe(
        g,
        [
          [0, 0.28, 0],
          [0.02, 0.75, 0],
          [-0.03, 1.0, 0]
        ],
        0.028,
        '#5a4632',
        { seg: 6 }
      );
      for (let k = 0; k < 60; k++) {
        const a = r.f(0, TAU),
          b = Math.acos(r.f(-1, 1)),
          q = r.f(0.18, 0.36);
        g.push()
          .t(Math.sin(b) * Math.cos(a) * q, 1.12 + Math.cos(b) * q, Math.sin(b) * Math.sin(a) * q)
          .ry(a)
          .rx(r.f(-1, 1));
        patch(g, 1, 2, (u, v) => [(u - 0.5) * 0.07 * Math.sin(v * PI + 0.2), 0, v * 0.13], r.pick(['#3a6e2c', '#4b8236']), { both: true });
        g.pop();
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        g.at(Math.cos(a) * 0.3, r.f(0.92, 1.2), Math.sin(a) * 0.3, g => {
          g.push().s(1, 1.25, 1);
          g.sph(0.05, '#e6c233', { seg: 8, e: -0.6 });
          g.pop();
        });
      }
    });
    // zářivky na řetízcích
    for (const [z, y] of [
      [-0.9, 2.25],
      [0.42, 1.85]
    ])
      for (const x of [-1.2, 1.2]) {
        const [k, e] = zar('#ff9ad8', 1.25);
        kv(g, x, y, z, 1.9, 0.05, 0.16, '#8a8a84', { b: 0.01 });
        valec(g, [x - 0.88, y - 0.03, z], [x + 0.88, y - 0.03, z], 0.028, k, 7, { e });
        for (const q of [-0.8, 0.8]) nos(g, [x + q, y + 0.05, z], [x + q, y + 0.6, z], 0.012, 0.012, '#5a5a55', { cap: false });
      }
    // lehátko a rádio
    g.push().t(-1.6, 0, 1.2).ry(0.15);
    kv(g, 0, 0.3, 0, 1.3, 0.04, 0.46, '#3f7f9a');
    g.push().t(-0.64, 0.32, 0).rz(-0.75);
    kv(g, -0.24, 0, 0, 0.5, 0.04, 0.46, '#e0d6bc');
    g.pop();
    for (const x of [-0.55, 0.55]) for (const z of [-0.2, 0.2]) nos(g, [x, 0, z], [x * 0.8, 0.3, z], 0.03, 0.03, '#8a8a84');
    g.pop();
  },
  ps_sklepeni(g, r) {
    // stůl pro dvanáct, cín, dobité svíce a židle v čele
    kv(g, 0, 0.7, 0, 4.3, 0.07, 0.95, DR, { b: 0.015 });
    for (const x of [-1.7, 0, 1.7]) {
      kv(g, x, 0, 0, 0.12, 0.7, 0.7, DR);
      kv(g, x, 0, 0, 0.2, 0.1, 0.9, DR);
    }
    patch(
      g,
      22,
      4,
      (u, v) => [lp(-2.05, 2.05, u), 0.778 + 0.006 * Math.sin(u * 40), lp(0.3, -0.3, v)],
      (p: V3) => mx('#7a2a22', '#a08a50', Math.abs(p[2]) > 0.25 ? 0.85 : 0.1 * nz(p[0] * 9, p[2] * 9)),
      { flat: true }
    );
    const cin = (p: V3) => dk('#8f9294', 0.8 + 0.4 * nz(p[0] * 20, p[2] * 20));
    for (let i = 0; i < 12; i++) {
      const s = i < 6 ? -1 : 1,
        x = -1.75 + (i % 6) * 0.7;
      g.at(x, 0.785, s * 0.36, g => {
        rot(
          g,
          [
            [0.12, 0.004],
            [0.11, 0.004],
            [0.13, 0.02],
            [0.1, 0.012],
            [0, 0.01]
          ],
          cin,
          { seg: 14, e: -0.7 }
        );
      });
      g.at(x + 0.19, 0.785, s * 0.28, g =>
        rot(
          g,
          [
            [0.045, 0],
            [0.04, 0.012],
            [0.012, 0.03],
            [0.012, 0.09],
            [0.045, 0.13],
            [0.05, 0.2]
          ],
          i % 3 ? cin : '#b08a3c',
          { seg: 10, e: -0.8 }
        )
      );
      // vysoké židle
      kv(g, x, 0.42, s * 0.78, 0.4, 0.05, 0.38, DR, { b: 0.01 });
      kv(g, x, 0.47, s * 0.96, 0.4, 0.72, 0.05, DR, { b: 0.012 });
      for (const [a, b] of [
        [-0.16, 0.62],
        [0.16, 0.62],
        [-0.16, 0.94],
        [0.16, 0.94]
      ])
        kv(g, x + a, 0, s * b, 0.05, 0.42, 0.05, DR, { plain: true });
    }
    // křeslo v čele odsunuté stranou
    g.push().t(2.2, 0, 0.35).ry(-1.1);
    kv(g, 0, 0.44, 0, 0.56, 0.07, 0.5, '#6a2a22', { b: 0.02 });
    kv(g, 0, 0.5, -0.26, 0.6, 1.15, 0.07, DR, { b: 0.02 });
    kv(g, 0, 0.72, -0.215, 0.42, 0.72, 0.02, '#7a2a22');
    for (const x of [-0.28, 0.28]) {
      kv(g, x, 0.5, 0, 0.06, 0.24, 0.5, DR);
      for (const z of [-0.22, 0.22]) kv(g, x, 0, z, 0.07, 0.44, 0.07, DR, { plain: true });
      g.at(x, 1.68, -0.26, g => g.sph(0.06, MOS, { seg: 8, e: -0.6 }));
    }
    g.pop();
    // svícny
    for (const x of [-1.15, 0, 1.15]) {
      g.at(x, 0.785, 0, g =>
        rot(
          g,
          [
            [0.12, 0],
            [0.1, 0.02],
            [0.025, 0.05],
            [0.03, 0.18],
            [0.018, 0.36]
          ],
          '#b08a3c',
          { seg: 12, e: -0.75 }
        )
      );
      for (let i = 0; i < 5; i++) {
        const a = (i / 4) * TAU,
          R = i === 4 ? 0 : 0.19;
        if (R)
          pipe(
            g,
            crv(
              [
                [x, 1.04, 0],
                [x + Math.cos(a) * R * 0.7, 1.0, Math.sin(a) * R * 0.7],
                [x + Math.cos(a) * R, 1.1, Math.sin(a) * R]
              ],
              6
            ),
            0.012,
            '#b08a3c',
            { seg: 5, e: -0.75 }
          );
        svice(g, x + Math.cos(a) * R, R ? 1.1 : 1.14, Math.sin(a) * R, r.f(0.08, 0.17), i * 0.3 + x, true);
      }
    }
    g.at(-0.55, 0.79, 0.02, g => {
      g.push().s(1.35, 0.7, 0.8);
      g.sph(0.14, '#8a5a2c', { seg: 10 });
      g.pop();
    });
    for (let i = 0; i < 6; i++)
      g.at(0.55 + r.f(-0.14, 0.14), 0.83, r.f(-0.1, 0.1), g => g.sph(0.045, r.pick(['#9a2c1c', '#a88a2a', '#5a2a4a']), { seg: 8, e: -0.6 }));
  },
  ps_lazne(g, r) {
    // osmihranný bazén z mozaiky, voda svítí a páří se
    const M: CF = (p: V3) => {
        const a = Math.atan2(p[2] / 0.6, p[0]) * 9.55,
          k = (Math.floor(a) + Math.floor(p[1] * 16)) & 3;
        return dk(['#2f8f90', '#d3b060', '#e6dcc2', '#1f5f78'][k], 0.8 + 0.3 * nz(p[0] * 9, p[1] * 9, p[2] * 9));
      },
      N = 10,
      P = (i: number, k = 1): V3 => [Math.cos((i / N) * TAU + PI / N) * 2.36 * k, 0, Math.sin((i / N) * TAU + PI / N) * 1.4 * k];
    for (let i = 0; i < N; i++) {
      const a = P(i),
        b = P(i + 1);
      patch(g, 8, 4, (u, v) => [lp(b[0], a[0], u), v * 0.46, lp(b[2], a[2], u)], M, { flat: true, e: -0.7, both: true });
      const c = P(i, 0.86),
        d = P(i + 1, 0.86);
      patch(
        g,
        4,
        1,
        (u, v) => {
          const x = lp(b[0], a[0], u),
            z = lp(b[2], a[2], u),
            X = lp(d[0], c[0], u),
            Z = lp(d[2], c[2], u);
          return [lp(x, X, v), 0.46, lp(z, Z, v)];
        },
        (p: V3) => mx('#cfc5aa', '#97a39a', sst(0.4, 0.7, nz2(p[0] * 3, p[2] * 3))),
        { flat: true, e: -0.5, both: true }
      );
      svice(g, a[0] * 0.93, 0.46, a[2] * 0.93, r.f(0.06, 0.14), i * 0.37, r.ch(0.75));
    }
    patch(
      g,
      22,
      14,
      (u, v) => {
        const a = u * TAU,
          R = v;
        return [Math.cos(a) * 2.02 * R, 0.36, Math.sin(a) * 1.2 * R];
      },
      (p: V3) => {
        const k = nz2(p[0] * 2.6 + 3, p[2] * 2.6),
          q = Math.abs(k - 0.5);
        return mx(mx('#0f6f72', '#3fd0c4', sst(0.2, 0.9, k)), '#d8fff4', sst(0.03, 0, q) * 0.8);
      },
      { flat: true, both: true, e: 0.55 }
    );
    g.kour(-0.8, 0.5, 0.1, 0.55);
    g.kour(0.9, 0.5, -0.2, 0.5);
    // vedle chrliče odpadl kus mozaiky a na holém kameni je vyškrábaná šachovnice s rozehranou partií
    g.at(-1.42, 0, -1.4, g => {
      const K = (p: V3) => mx('#8f8568', '#6d644e', nz2(p[0] * 5 + 2, p[1] * 5));
      kv(g, 0, 0, 0, 1.08, 1.42, 0.16, K, { b: 0.03, e: -0.75 });
      for (let i = 0; i < 9; i++) {
        const q = -0.4 + i * 0.1;
        nos(g, [q, 0.48, 0.082], [q + 0.004 * Math.sin(i * 3), 1.28, 0.082], 0.012, 0.004, '#1d1811');
        nos(g, [-0.4, 0.48 + i * 0.1, 0.082], [0.4, 0.48 + i * 0.1 + 0.004 * Math.cos(i * 2), 0.082], 0.012, 0.004, '#1d1811');
      }
      // tmavá pole jsou jen přeškrtaná, jak kdo stihl
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++)
          if ((i + j) % 2)
            for (const k of [0.025, 0.05, 0.075])
              nos(
                g,
                [-0.4 + i * 0.1 + k - 0.012, 0.49 + j * 0.1, 0.081],
                [-0.4 + i * 0.1 + k + 0.012, 0.57 + j * 0.1, 0.081],
                0.008,
                0.003,
                '#6a5f4a'
              );
      // figurky: kroužky a křížky, dva králové s korunkou zbyli skoro sami
      const pole = (i: number, j: number): [number, number] => [-0.35 + i * 0.1, 0.53 + j * 0.1];
      for (const [i, j, b, kr] of [
        [6, 0, 1, 1],
        [2, 6, 0, 1],
        [5, 1, 1, 0],
        [6, 2, 1, 0],
        [1, 5, 0, 0],
        [3, 4, 0, 0],
        [4, 3, 1, 0]
      ]) {
        const [x, y] = pole(i, j),
          c = b ? '#fff6dc' : '#8a1f12';
        g.at(x, y, 0.088, g => g.sph(kr ? 0.04 : 0.028, c, { seg: 8, e: b ? 0.1 : -0.3 }));
        if (kr) {
          nos(g, [x, y + 0.03, 0.1], [x, y + 0.085, 0.1], 0.013, 0.01, c);
          nos(g, [x - 0.024, y + 0.064, 0.1], [x + 0.024, y + 0.064, 0.1], 0.013, 0.01, c);
        }
      }
    });
    // lví chrlič u zdi a miska s mýdlem
    kv(g, 0, 0, -1.38, 0.9, 1.7, 0.2, (p: V3) => mx('#cfc5aa', '#8f9a92', nz2(p[0] * 4, p[1] * 4)), { b: 0.04, e: -0.4 });
    g.at(0, 1.18, -1.26, g => {
      g.push().s(1, 1, 0.6);
      rot(
        g,
        Array.from({ length: 7 }, (_, i) => [0.27 * Math.sin((i / 6) * PI), -0.27 * Math.cos((i / 6) * PI)] as V2),
        '#b89040',
        { seg: 14, e: -0.7 }
      );
      g.pop();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.at(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0, g => g.sph(0.075, '#a07a32', { seg: 6, e: -0.6 }));
      }
      for (const x of [-0.09, 0.09]) g.at(x, 0.07, 0.15, g => g.sph(0.028, '#1c1610', { seg: 6 }));
      g.at(0, -0.09, 0.15, g => {
        g.push().rx(PI / 2);
        hladina(g, 0.07, '#100c08', { seg: 10 });
        g.pop();
      });
    });
    patch(
      g,
      2,
      9,
      (u, v) => {
        const t = v;
        return [lp(-0.05, 0.05, u), 1.09 - 0.74 * t * t, -1.12 + 0.36 * t];
      },
      (p: V3) => mx('#7fd8d0', '#effffb', nz(p[0] * 20, p[1] * 6)),
      { both: true, e: 0.3 }
    );
    g.at(1.2, 0.46, 1.13, g =>
      rot(
        g,
        [
          [0.05, 0],
          [0.12, 0.05],
          [0.11, 0.05],
          [0, 0.02]
        ],
        '#b8763a',
        { seg: 11, e: -0.7 }
      )
    );
  }
};
/** Zářící kříž kolem jediného světla na plánu. */
function rot4(g: GB, x: number, y: number, z: number, R: number, c: Cl) {
  const [k, e] = zar(c, 0.8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      b = ((i + 1) / 16) * TAU;
    nos(g, [x + Math.cos(a) * R, y + Math.sin(a) * R, z], [x + Math.cos(b) * R, y + Math.sin(b) * R, z], 0.012, 0.006, k, { e, cap: false });
  }
}
/** Zdobená bočnice lisu. */
function rot4sl(g: GB, x: number) {
  const L = worn('#33383a', 0.18);
  pipe(
    g,
    crv(
      [
        [x, 0.76, 0.05],
        [x * 1.12, 1.1, 0.02],
        [x * 0.96, 1.4, 0],
        [x, 1.68, 0]
      ],
      8
    ),
    0.075,
    L,
    { seg: 8 }
  );
  g.at(x * 1.1, 1.12, 0.09, g => {
    g.push().rx(PI / 2);
    g.cyl(0.05, 0.06, 0.03, MOS, { seg: 10, e: -0.6 });
    g.pop();
  });
}
/** List papíru visící dolů od počátku. */
function pnq(g: GB, w: number, h: number, c: Cl) {
  patch(g, 1, 4, (u, v) => [lp(-w / 2, w / 2, u), -h * (1 - v), 0.03 * Math.sin((1 - v) * 3)], c, { both: true });
}
const rotAt = (g: GB, x: number, y: number, z: number, P: V2[], c: CF) => g.at(x, y, z, g => rot(g, P, c, { seg: 10 }));

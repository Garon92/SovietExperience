// Vlastní ulice: co si hráč rozmístí před domem sám. Věci z parků a dvorů, na které se pamatuje: labuť z pneumatiky,
// sloní klouzačka, betonové srnky, kamenný květ, taneční parket. V zimě záhony spí pod chvojím, v létě kvetou.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { napis } from './dominanty';
import { SEZ } from './sezona';

type O = { on?: boolean; broken?: boolean; txt?: string };
type V3 = [number, number, number];
export const DEF_ULICE = {
  lampa_tri: { w: 1, d: 1, h: 4.3, solid: true, cs: 'Bulvární lampa' },
  lampa_hrib: { w: 1, d: 1, h: 0.9, solid: true, cs: 'Zahradní lampička' },
  strom_svetla: { w: 2, d: 2, h: 4.9, solid: true, cs: 'Strom se světýlky' },
  labut: { w: 1, d: 1, h: 1.2, solid: true, cs: 'Labuť z pneumatiky' },
  zahon_pneu: { w: 3, d: 1, h: 0.7, solid: true, cs: 'Pneumatiky s kytkami' },
  zahon: { w: 3, d: 2, h: 0.6, solid: true, cs: 'Květinový záhon' },
  zivy_plot: { w: 3, d: 1, h: 1.1, solid: true, cs: 'Živý plot' },
  slon: { w: 4, d: 2, h: 2.6, solid: true, cs: 'Sloní klouzačka' },
  tanecni: { w: 6, d: 6, h: 3.6, solid: false, cs: 'Taneční parket' },
  socha_veslo: { w: 2, d: 2, h: 3.6, solid: true, cs: 'Socha s veslem' },
  socha_kosmonaut: { w: 2, d: 2, h: 4.9, solid: true, cs: 'Kosmonaut' },
  srnky: { w: 3, d: 2, h: 1.9, solid: true, cs: 'Betonové srnky' },
  kvet_fontana: { w: 5, d: 5, h: 3.4, solid: true, cs: 'Kamenný květ' },
  globus_sputnik: { w: 3, d: 3, h: 4.2, solid: true, cs: 'Glóbus s družicemi' },
  brana_dvur: { w: 7, d: 1, h: 4.9, solid: false, kraje: true, cs: 'Brána dvora' },
  mozaika_zast: { w: 5, d: 2, h: 3.1, solid: true, cs: 'Mozaiková zastávka' },
  letadlo_sloup: { w: 7, d: 7, h: 6.8, solid: true, jadro: 3, cs: 'Letadlo na sloupu' },
  pergola: { w: 4, d: 2, h: 2.7, solid: true, cs: 'Pergola' },
  dalekohled_ul: { w: 1, d: 1, h: 1.6, solid: true, cs: 'Vyhlídkový dalekohled' },
  dlazba: { w: 1, d: 1, h: 0.03, solid: false, cs: 'Betonová dlažba' },
  dlazba_cihla: { w: 1, d: 1, h: 0.03, solid: false, cs: 'Cihlová dlažba' },
  dlazba_prkna: { w: 1, d: 1, h: 0.05, solid: false, cs: 'Prkenný chodník' }
};
export const SVETLA_ULICE = {
  lampa_tri: { color: 0xffd7a0, int: 34, dist: 14, y: 3.7 },
  lampa_hrib: { color: 0xffb861, int: 5, dist: 5.5, y: 0.75 },
  strom_svetla: { color: 0xffb35a, int: 13, dist: 9, y: 2.4 },
  tanecni: { color: 0xffbd72, int: 40, dist: 15, y: 3.3 },
  socha_kosmonaut: { color: 0xbfe0ff, int: 12, dist: 8, y: 1.2, z: 1.3 },
  kvet_fontana: { color: 0x8fe0d2, int: 18, dist: 11, y: 1.7 },
  globus_sputnik: { color: 0x7fc4ff, int: 15, dist: 9, y: 2.2 },
  brana_dvur: { color: 0xffc27a, int: 26, dist: 13, y: 3.9, z: 0.5 },
  mozaika_zast: { color: 0xffc98a, int: 14, dist: 9, y: 2.3, z: 0.6 },
  letadlo_sloup: { color: 0xffe0b0, int: 16, dist: 10, y: 1.1, z: 1.6 }
};
const BETON = '#a39e90',
  BILA = '#ddd8ca',
  KOV = '#4c5254',
  LITINA = '#2f3a36',
  DREVO = '#7a5a3a',
  LIST = ['#3f5a2a', '#52703a', '#35502a', '#647f3f'],
  KVET = ['#c8402f', '#e2a631', '#d9d2c4', '#a84a86', '#d8713a', '#e8c64f'],
  TAU = Math.PI * 2;
const kus = <A>(r: Rng, L: readonly A[]) => L[Math.floor(r() * L.length)];
const zima = () => SEZ.snih > 0.5;
const listi = () => (zima() ? 0 : Math.max(SEZ.list, 0.25));
const zelen = (r: Rng) => (SEZ.obd === 3 ? kus(r, SEZ.barvy) : kus(r, LIST));
/** Rozsvícená skleněná koule; zhasnutá je jen mléčná. */
const koule = (g: GB, R: number, on?: boolean, c = '#ffd79a') => g.sph(R, on ? c : '#c9c6ba', { seg: 12, e: on ? 1 : -0.5, j: 0.02, ao: 0.1 });
/** Kytka: stonek, dva lístky a hlavička. */
function kytka(g: GB, r: Rng, c: string, h: number) {
  const l = r.f(-0.05, 0.05);
  g.tube(
    [
      [0, 0, 0],
      [l, h, l * 0.6]
    ],
    0.012,
    kus(r, LIST),
    { seg: 4 }
  );
  g.at(l * 0.5, h * 0.4, 0, g => g.push().s(0.09, 0.015, 0.04).sph(1, kus(r, LIST), { seg: 5 }).pop());
  g.at(l, h, l * 0.6, g => {
    g.push().s(1, 0.6, 1).sph(0.062, c, { seg: 6, j: 0.15 }).pop();
    g.at(0, 0.03, 0, g => g.sph(0.022, '#e8c64f', { seg: 5 }));
  });
}
/** Chvojí, kterým se na zimu přikrývají záhony, a pár jeřabin. */
function chvoji(g: GB, r: Rng, w: number, d: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      x = r.f(-w / 2, w / 2),
      z = r.f(-d / 2, d / 2),
      L = r.f(0.2, 0.42);
    g.at(x, r.f(0, 0.06), z, g => {
      g.push().ry(a).rz(-1.2);
      g.cyl(0.01, 0.07, L, kus(r, ['#2f4a30', '#3b5a37', '#27402b']), { seg: 5, j: 0.2 });
      g.pop();
    });
    if (i % 4 === 0) g.at(x, 0.1, z, g => g.sph(0.035, '#a8281e', { seg: 5, e: -0.3 }));
  }
}
const plocha = (g: GB, w: number, d: number, y: number, c: string, e = -0.92) =>
  g.quad([-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2], c, { e, j: 0.05 });
/** Otlučený betonový podstavec se soklem. */
function sokl(g: GB, w: number, h: number, c = BETON) {
  g.box(w + 0.24, 0.14, w + 0.24, '#8b8678', { j: 0.08 });
  g.at(0, 0.14, 0, g => g.box(w, h - 0.24, w, c, { j: 0.05, ao: 0.3 }));
  g.at(0, h - 0.1, 0, g => g.box(w + 0.12, 0.1, w + 0.12, '#b4ae9f', { j: 0.06 }));
}
/** Postava ze sádry nebo kovu. Kosti jsou trubky, klouby koule. */
function figura(g: GB, c: string, p: { l: V3[]; r: V3[]; nl: V3[]; nr: V3[]; e?: number }, muz = false) {
  const o = { seg: 9, j: 0.03, e: p.e ?? -0.2, ao: 0.15 },
    kon = (P: V3[], a: number, b: number) =>
      P.forEach((q, i) => {
        if (i) g.tube([P[i - 1], q], a + ((b - a) * i) / P.length, c, { ...o, seg: 7 });
        g.at(...q, g => g.sph(a + ((b - a) * i) / P.length + 0.006, c, { ...o, seg: 7 }));
      });
  g.at(0, 0.84, 0, g =>
    g
      .push()
      .s(1, 1, 0.72)
      .lathe(
        [
          [0.15, 0],
          [muz ? 0.18 : 0.21, 0.08],
          [muz ? 0.17 : 0.14, 0.26],
          [muz ? 0.24 : 0.2, 0.46],
          [muz ? 0.24 : 0.17, 0.56],
          [0.07, 0.64]
        ],
        c,
        o
      )
      .pop()
  );
  g.at(0, 1.46, 0, g => g.cyl(0.055, 0.065, 0.12, c, o));
  g.at(0, 1.66, 0.01, g => g.push().s(0.9, 1.12, 1).sph(0.125, c, o).pop());
  kon(p.l, 0.055, 0.035);
  kon(p.r, 0.055, 0.035);
  kon(p.nl, 0.095, 0.05);
  kon(p.nr, 0.095, 0.05);
}
/** Srnka z betonu: tělo, krk, hlava a nohy z drátu, kterým beton opadal. */
function srnka(g: GB, r: Rng, k: number, pase: boolean) {
  const c = '#b59a72',
    o = { seg: 9, j: 0.08, ao: 0.2 };
  g.push().s(k);
  g.at(0, 0.78, 0, g => g.push().s(1.55, 0.78, 0.7).sph(0.27, c, o).pop());
  for (const [x, z] of [
    [-0.28, 0.1],
    [-0.28, -0.1],
    [0.28, 0.1],
    [0.28, -0.1]
  ])
    g.tube(
      [
        [x, 0.74, z],
        [x + 0.05, 0.4, z],
        [x + 0.02, 0, z]
      ],
      0.036,
      r.ch(0.2) ? '#6f6a5e' : c,
      { seg: 6 }
    );
  const H: V3 = pase ? [0.72, 0.42, 0.02] : [0.56, 1.32, 0.02];
  g.tube([[0.34, 0.86, 0], [pase ? 0.56 : 0.48, pase ? 0.72 : 1.1, 0], H], 0.075, c, { seg: 8 });
  g.at(...H, g => {
    g.push().s(1.5, 0.85, 0.8).sph(0.1, c, o).pop();
    for (const z of [-0.07, 0.07])
      g.at(-0.05, 0.07, z, g =>
        g
          .push()
          .rz(0.5)
          .rx(z * 7)
          .cyl(0.004, 0.035, 0.17, '#a08660', { seg: 5 })
          .pop()
      );
    for (const z of [-0.06, 0.06]) g.at(0.06, 0.03, z, g => g.sph(0.017, '#1b1712', { seg: 5 }));
  });
  g.at(-0.42, 0.86, 0, g => g.sph(0.055, '#e0d8c2', { seg: 6 }));
  for (let i = 0; i < 7; i++) g.at(r.f(-0.25, 0.25), 0.9 + r.f(0, 0.07), r.f(-0.14, 0.14), g => g.sph(0.022, '#e2dac6', { seg: 5 }));
  g.pop();
}
/** Pneumatika naležato nebo zapuštěná nastojato. */
const pneu = (g: GB, R: number, c: string, kolik = 1) => {
  const P: V3[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * TAU * kolik;
    P.push([Math.cos(a) * R, Math.sin(a) * R, 0]);
  }
  g.tube(P, 0.1, c, { seg: 8, j: 0.06 });
};
/** Mozaika z barevných střípků na svislé ploše w × h, čelem k +Z. `f` = barva podle místa 0..1. */
function mozaika(g: GB, r: Rng, w: number, h: number, k: number, f: (u: number, v: number) => string, e = -0.35) {
  const nx = Math.round(w / k),
    ny = Math.round(h / k);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      if (r.ch(0.035)) continue;
      const x = -w / 2 + (i * w) / nx,
        y = (j * h) / ny,
        m = 0.008;
      g.quad(
        [x + m, y + m, 0],
        [x + w / nx - m, y + m, 0],
        [x + w / nx - m, y + h / ny - m, 0],
        [x + m, y + h / ny - m, 0],
        f((i + 0.5) / nx, (j + 0.5) / ny),
        { e, j: 0.14 }
      );
    }
}
const zarovky = (g: GB, a: V3, b: V3, n: number, dolu: number, on?: boolean, C = ['#ffcf7a']) => {
  const P: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * dolu, a[2] + (b[2] - a[2]) * t]);
  }
  g.tube(P, 0.012, '#1d1f1f', { seg: 4 });
  P.slice(1, -1).forEach((p, i) =>
    g.at(p[0], p[1] - 0.07, p[2], g => g.sph(0.055, on ? C[i % C.length] : '#8d8a7c', { seg: 7, e: on ? 1.05 : -0.4 }))
  );
};

export const ULICNI: Record<keyof typeof DEF_ULICE, (g: GB, r: Rng, o: O) => void> = {
  lampa_tri(g, r, o) {
    g.lathe(
      [
        [0.24, 0],
        [0.24, 0.1],
        [0.17, 0.16],
        [0.15, 0.55],
        [0.19, 0.6],
        [0.09, 0.72],
        [0.06, 1.2],
        [0.052, 3.1],
        [0.09, 3.14],
        [0.05, 3.22],
        [0.04, 3.5]
      ],
      LITINA,
      { seg: 12, j: 0.05 }
    );
    for (let i = 0; i < 6; i++)
      g.at(Math.cos((i / 6) * TAU) * 0.16, 0.18, Math.sin((i / 6) * TAU) * 0.16, g => g.cyl(0.012, 0.02, 0.36, '#3c4a45', { seg: 5 }));
    for (const s of [-1, 1]) {
      g.tube(
        [
          [0, 3.05, 0],
          [s * 0.2, 2.98, 0],
          [s * 0.38, 3.08, 0],
          [s * 0.44, 3.25, 0]
        ],
        0.026,
        LITINA,
        { seg: 6 }
      );
      g.tube(
        [
          [s * 0.08, 2.86, 0],
          [s * 0.2, 2.8, 0],
          [s * 0.26, 2.9, 0],
          [s * 0.18, 2.96, 0]
        ],
        0.016,
        LITINA,
        { seg: 5 }
      );
      g.at(s * 0.44, 3.24, 0, g => {
        g.cyl(0.1, 0.05, 0.06, LITINA, { seg: 10 });
        g.at(0, 0.2, 0, g => koule(g, 0.17, o.on));
      });
    }
    g.at(0, 3.48, 0, g => {
      g.cyl(0.11, 0.05, 0.07, LITINA, { seg: 10 });
      g.at(0, 0.26, 0, g => koule(g, 0.22, o.on));
      g.at(0, 0.48, 0, g => g.cyl(0.01, 0.05, 0.12, LITINA, { seg: 8 }));
    });
  },
  lampa_hrib(g, r, o) {
    g.cyl(0.12, 0.15, 0.06, '#7d7a6e', { seg: 10 });
    g.at(0, 0.06, 0, g => g.cyl(0.07, 0.085, 0.42, '#e0d9c4', { seg: 10, e: o.on ? 0.35 : -0.3 }));
    g.at(0, 0.44, 0, g => g.cyl(0.1, 0.1, 0.13, o.on ? '#ffcf86' : '#c9c2ac', { seg: 10, e: o.on ? 1.05 : -0.3 }));
    g.at(0, 0.56, 0, g =>
      g.lathe(
        [
          [0.29, 0],
          [0.3, 0.04],
          [0.24, 0.15],
          [0.12, 0.23],
          [0.001, 0.25]
        ],
        '#a8362a',
        { seg: 14, e: -0.35, j: 0.03 }
      )
    );
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        q = 0.07 + (i % 3) * 0.075;
      g.at(Math.cos(a) * q, 0.8 - q * q * 2.1, Math.sin(a) * q, g => g.push().s(1, 0.35, 1).sph(0.03, '#efe8d6', { seg: 6, e: -0.4 }).pop());
    }
  },
  strom_svetla(g, r, o) {
    g.at(0, 0, 0, g =>
      g.lathe(
        [
          [0.62, 0],
          [0.64, 0.24],
          [0.56, 0.26]
        ],
        '#8a4b36',
        { seg: 16, j: 0.12 }
      )
    );
    g.at(0, 0.2, 0, g => g.push().s(1, 0.2, 1).sph(0.55, '#3d3226', { seg: 12, e: -0.92 }).pop());
    const V: V3[] = [];
    const vetev = (a: V3, dx: number, dy: number, dz: number, R: number, n: number) => {
      const b: V3 = [a[0] + dx, a[1] + dy, a[2] + dz];
      g.tube([a, b], R, '#4a3b2d', { seg: 6, j: 0.1 });
      if (n <= 0) return void V.push(b);
      for (let i = 0; i < 3; i++) {
        const u = r() * TAU,
          k = 0.34 + n * 0.17;
        vetev(b, dx * 0.35 + Math.cos(u) * k, 0.3 + r() * 0.42, dz * 0.35 + Math.sin(u) * k, R * 0.58, n - 1);
      }
    };
    vetev([0, 0.2, 0], r.f(-0.08, 0.08), 1.45, r.f(-0.08, 0.08), 0.12, 2);
    const L = listi();
    for (const p of V) {
      if (L)
        for (let i = 0; i < Math.round(9 * L); i++)
          g.at(p[0] + r.f(-0.36, 0.36), p[1] + r.f(-0.2, 0.42), p[2] + r.f(-0.36, 0.36), g =>
            g.push().s(1, 0.7, 1).sph(r.f(0.13, 0.22), zelen(r), { seg: 6, j: 0.3 }).pop()
          );
      for (let i = 0; i < 4; i++)
        g.at(p[0] + r.f(-0.42, 0.42), p[1] - r.f(-0.15, 0.4), p[2] + r.f(-0.42, 0.42), g =>
          g.sph(0.042, ['#8d8a7c', kus(r, ['#ffcf7a', '#ffcf7a', '#ff9a5a', '#fff0c0'])][+!!o.on], { seg: 6, e: o.on ? 1.1 : -0.4 })
        );
    }
    // světýlka ovinutá kolem kmene
    for (let i = 0; i < 16; i++) {
      const a = i * 0.8;
      g.at(Math.cos(a) * 0.135, 0.35 + i * 0.085, Math.sin(a) * 0.135, g =>
        g.sph(0.03, o.on ? '#ffcf7a' : '#8d8a7c', { seg: 5, e: o.on ? 1.1 : -0.4 })
      );
    }
  },
  labut(g, r) {
    // tělo z naříznuté a naruby obrácené pneumatiky
    g.at(0, 0.24, 0, g => {
      g.push().rx(Math.PI / 2);
      pneu(g, 0.27, BILA);
      g.pop();
    });
    g.at(0, 0.02, 0, g => g.cyl(0.32, 0.26, 0.22, BILA, { seg: 14, j: 0.06 }));
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.at(-0.1 - i * 0.05, 0.28 + i * 0.05, s * (0.3 - i * 0.012), g => {
          g.push()
            .rx(s * 0.5)
            .rz(0.5 + i * 0.12);
          g.box(0.3 - i * 0.03, 0.025, 0.13, i % 2 ? '#e6e1d4' : '#cfc9bb', { j: 0.05 });
          g.pop();
        });
    const K: V3[] = [
      [0.27, 0.26, 0],
      [0.42, 0.45, 0],
      [0.38, 0.66, 0],
      [0.27, 0.82, 0],
      [0.29, 0.97, 0],
      [0.39, 1.03, 0]
    ];
    g.tube(K, 0.052, BILA, { seg: 8 });
    for (const p of K) g.at(...p, g => g.sph(0.055, BILA, { seg: 8 }));
    g.at(0.42, 1.03, 0, g => g.push().s(1.2, 0.95, 0.9).sph(0.075, BILA, { seg: 9 }).pop());
    g.at(0.49, 1.02, 0, g => g.push().rz(-1.75).cyl(0.008, 0.034, 0.13, '#c04a22', { seg: 6 }).pop());
    for (const s of [-1, 1]) g.at(0.45, 1.05, s * 0.06, g => g.sph(0.014, '#15120e', { seg: 5 }));
    g.at(0, 0.22, 0, g => {
      g.push().s(1, 0.4, 1).sph(0.21, '#33291f', { seg: 10, e: -0.92 }).pop();
      if (zima()) chvoji(g, r, 0.3, 0.3, 9);
      else for (let i = 0; i < 9; i++) g.at(r.f(-0.15, 0.13), 0.05, r.f(-0.14, 0.14), g => kytka(g, r, kus(r, KVET), r.f(0.14, 0.26)));
    });
  },
  zahon_pneu(g, r) {
    const C = ['#b03a2c', '#d1a23a', '#3f6f8f', '#4f7f4a', '#c9c3b2'];
    for (let i = 0; i < 4; i++)
      g.at(-1.1 + i * 0.73, 0.06, 0.24, g => {
        pneu(g, 0.32, C[(i + Math.floor(r() * 5)) % 5], 0.5);
      });
    g.at(0, 0, -0.08, g => {
      g.box(2.8, 0.16, 0.6, '#3a2f24', { j: 0.2, e: -0.92 });
      g.at(0, 0.15, 0, g => {
        if (zima()) chvoji(g, r, 2.6, 0.5, 34);
        else
          for (let i = 0; i < 24; i++)
            g.at(-1.3 + (i / 23) * 2.6, 0, r.f(-0.2, 0.2), g => kytka(g, r, KVET[Math.floor(i / 5) % KVET.length], r.f(0.2, 0.42)));
      });
    });
  },
  zahon(g, r) {
    // obruba z cihel postavených na roh
    const obr = (x0: number, z0: number, x1: number, z1: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        g.at(x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, g =>
          g
            .push()
            .ry(Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2)
            .rz(r.f(0.4, 0.55))
            .box(0.2, 0.16, 0.09, kus(r, ['#8f4a34', '#a5583c', '#7a4030']), { j: 0.12 })
            .pop()
        );
      }
    };
    obr(-1.38, 0.88, 1.38, 0.88, 15);
    obr(-1.38, -0.88, 1.38, -0.88, 15);
    obr(-1.38, -0.88, -1.38, 0.88, 9);
    obr(1.38, -0.88, 1.38, 0.88, 9);
    g.push().s(1.32, 0.16, 0.82).sph(1, '#33291f', { seg: 18, e: -0.92 }).pop();
    if (zima()) return void g.at(0, 0.09, 0, g => chvoji(g, r, 2.1, 1.2, 66));
    // tři kruhy barev, uprostřed nejvyšší
    const [a, b, c] = r.shuf([...KVET]);
    for (const [n, R, C, h] of [
      [1, 0, a, 0.5],
      [9, 0.3, a, 0.42],
      [17, 0.6, b, 0.32],
      [27, 0.92, c, 0.22]
    ] as [number, number, string, number][])
      for (let i = 0; i < n; i++) {
        const u = (i / n) * TAU + R;
        g.at(Math.cos(u) * R * 1.32, 0.15 * Math.sqrt(Math.max(0, 1 - R * R)), Math.sin(u) * R * 0.82, g => kytka(g, r, C, h * r.f(0.85, 1.15)));
      }
  },
  zivy_plot(g, r) {
    const L = listi();
    for (let i = 0; i < 26; i++)
      g.at(-1.4 + (i / 25) * 2.8, 0, r.f(-0.16, 0.16), g =>
        g.push().rz(r.f(-0.25, 0.25)).cyl(0.008, 0.018, r.f(0.7, 1), '#55463a', { seg: 4 }).pop()
      );
    if (L)
      for (let i = 0; i < 95; i++)
        g.at(r.f(-1.36, 1.36), r.f(0.18, 0.92), r.f(-0.24, 0.24), g =>
          g.push().s(1.15, 0.85, 1).sph(r.f(0.12, 0.18), zelen(r), { seg: 6, j: 0.3 }).pop()
        );
    else for (let i = 0; i < 26; i++) g.at(r.f(-1.36, 1.36), r.f(0.4, 0.95), r.f(-0.18, 0.18), g => g.sph(0.026, '#9c2a20', { seg: 5, e: -0.2 }));
  },
  slon(g, r) {
    // betonový slon obložený střípky: na záda se leze zezadu, po chobotu se jede
    const c = '#6f93a3',
      o = { seg: 14, j: 0.07, ao: 0.2 };
    g.at(-0.3, 1.32, 0, g => g.push().s(1.15, 0.86, 0.86).sph(0.8, c, o).pop());
    for (const [x, z] of [
      [-0.85, 0.42],
      [-0.85, -0.42],
      [0.2, 0.42],
      [0.2, -0.42]
    ])
      g.at(x, 0, z, g => {
        g.cyl(0.23, 0.27, 1, c, { seg: 10, j: 0.06 });
        for (let i = -1; i < 2; i++) g.at(0.2, 0.03, i * 0.13, g => g.push().s(0.5, 0.7, 1).sph(0.07, BILA, { seg: 6 }).pop());
      });
    g.at(0.62, 1.72, 0, g => g.sph(0.55, c, o));
    for (const s of [-1, 1]) {
      g.at(0.42, 1.72, s * 0.5, g => {
        g.push()
          .ry(s * -0.5)
          .s(0.62, 0.8, 0.12)
          .sph(0.66, '#83a7b5', o)
          .pop();
        g.at(0.02, -0.02, s * 0.05, g =>
          g
            .push()
            .ry(s * -0.5)
            .s(0.42, 0.58, 0.12)
            .sph(0.66, '#c98f7e', o)
            .pop()
        );
      });
      g.at(1.04, 1.85, s * 0.26, g => {
        g.sph(0.085, '#efe9da', { seg: 8 });
        g.at(0.05, 0.01, s * 0.03, g => g.sph(0.045, '#1a1612', { seg: 7 }));
      });
      g.tube(
        [
          [0.98, 1.44, s * 0.3],
          [1.2, 1.28, s * 0.36],
          [1.42, 1.32, s * 0.36]
        ],
        0.05,
        '#ece5d2',
        { seg: 7 }
      );
    }
    // chobot = skluzavka
    const S: V3[] = [
      [0.72, 1.86, 0],
      [1.05, 1.62, 0],
      [1.38, 1.02, 0],
      [1.66, 0.46, 0],
      [1.92, 0.22, 0]
    ];
    for (let i = 1; i < S.length; i++) {
      const [a, b] = [S[i - 1], S[i]];
      g.quad([a[0], a[1], 0.24], [b[0], b[1], 0.24], [b[0], b[1], -0.24], [a[0], a[1], -0.24], '#c3cdcf', { e: -0.92, j: 0.03 });
      for (const s of [-1, 1])
        g.tube(
          [
            [a[0], a[1] + 0.07, s * 0.27],
            [b[0], b[1] + 0.07, s * 0.27]
          ],
          0.055,
          c,
          { seg: 7 }
        );
      g.quad([a[0], a[1] - 0.12, -0.27], [b[0], b[1] - 0.12, -0.27], [b[0], b[1] - 0.12, 0.27], [a[0], a[1] - 0.12, 0.27], '#58757f', {});
    }
    // schůdky vzadu a čabraka
    for (let i = 0; i < 5; i++) g.at(-1.72 + i * 0.13, i * 0.33, 0, g => g.box(0.24, 0.07, 0.62, '#b8b1a0', { j: 0.1 }));
    for (const s of [-1, 1])
      g.tube(
        [
          [-1.85, 0, s * 0.33],
          [-1.72, 1, s * 0.33],
          [-1.05, 2.3, s * 0.33]
        ],
        0.028,
        '#b5402e',
        { seg: 6 }
      );
    g.at(-0.3, 1.36, 0, g => g.push().s(0.72, 0.9, 0.9).sph(0.8, '#a8362a', o).pop());
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        q = r.f(0.35, 1.2);
      g.at(-0.3 + Math.cos(a) * 0.74 * Math.cos(q) * 0.75, 1.36 + Math.sin(q) * 0.75, Math.sin(a) * 0.76 * Math.cos(q), g =>
        g.sph(0.04, kus(r, ['#e2b741', '#efe6cf', '#3f7f8f']), { seg: 5, e: -0.4 })
      );
    }
    g.tube(
      [
        [-1.16, 1.45, 0],
        [-1.34, 1.2, 0.05],
        [-1.36, 0.95, 0.02]
      ],
      0.035,
      c,
      { seg: 6 }
    );
  },
  tanecni(g, r, o) {
    for (let i = 0; i < 12; i++)
      g.at(-2.75 + i * 0.5, 0, 0, g => g.box(0.485, 0.09, 5.9, kus(r, ['#8a6540', '#7a5836', '#94704a', '#6f4f30']), { j: 0.05, e: -0.92 }));
    // uprostřed vykládaná hvězdice z tmavšího dřeva
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        b = a + TAU / 24,
        q = a - TAU / 24;
      g.tri(
        [0, 0.096, 0],
        [Math.sin(b) * 0.55, 0.096, Math.cos(b) * 0.55],
        [Math.sin(a) * 1.35, 0.096, Math.cos(a) * 1.35],
        i % 2 ? '#c49a5c' : '#5a3a22',
        { e: -0.92 }
      );
      g.tri(
        [0, 0.096, 0],
        [Math.sin(a) * 1.35, 0.096, Math.cos(a) * 1.35],
        [Math.sin(q) * 0.55, 0.096, Math.cos(q) * 0.55],
        i % 2 ? '#a87c46' : '#6d4a2c',
        { e: -0.92 }
      );
    }
    const S: [number, number][] = [
      [-2.8, -2.8],
      [2.8, -2.8],
      [2.8, 2.8],
      [-2.8, 2.8]
    ];
    for (const [x, z] of S)
      g.at(x, 0, z, g => {
        g.cyl(0.05, 0.07, 3.4, '#5b7480', { seg: 8 });
        g.at(0, 3.4, 0, g => g.sph(0.1, o.on ? '#ffd79a' : BILA, { seg: 8, e: o.on ? 1 : -0.3 }));
      });
    const B = ['#ffcf7a', '#ff8a5a', '#8fd8c0', '#ffcf7a', '#e88ab0'];
    S.forEach((a, i) => {
      const b = S[(i + 1) % 4];
      zarovky(g, [a[0], 3.3, a[1]], [b[0], 3.3, b[1]], 11, 0.5, o.on, B);
    });
    zarovky(g, [-2.8, 3.3, -2.8], [2.8, 3.3, 2.8], 15, 0.55, o.on, B);
    zarovky(g, [2.8, 3.3, -2.8], [-2.8, 3.3, 2.8], 15, 0.55, o.on, B);
    // zábradlí vzadu a tlampač
    for (const [x, z, X, Z] of [
      [-2.8, -2.8, 2.8, -2.8],
      [-2.8, -2.8, -2.8, 2.8]
    ]) {
      for (const y of [0.55, 0.95])
        g.tube(
          [
            [x, y, z],
            [X, y, Z]
          ],
          0.028,
          '#7f97a0',
          { seg: 6 }
        );
      for (let i = 1; i < 7; i++) g.at(x + ((X - x) * i) / 7, 0.05, z + ((Z - z) * i) / 7, g => g.cyl(0.022, 0.022, 0.92, '#7f97a0', { seg: 6 }));
    }
    g.at(-2.8, 2.85, -2.8, g =>
      g
        .push()
        .ry(Math.PI / 4)
        .rx(1.35)
        .cyl(0.24, 0.05, 0.4, '#8f958f', { seg: 12, open: true, e: -0.4 })
        .pop()
    );
  },
  socha_veslo(g) {
    sokl(g, 0.95, 1.35);
    g.at(0, 1.35, 0, g => {
      figura(g, '#d6d0c1', {
        l: [
          [-0.2, 1.36, 0],
          [-0.36, 1.12, 0.06],
          [-0.22, 0.94, 0.12]
        ],
        r: [
          [0.2, 1.36, 0],
          [0.42, 1.44, 0.04],
          [0.5, 1.66, 0.06]
        ],
        nl: [
          [-0.1, 0.86, 0],
          [-0.14, 0.46, 0.09],
          [-0.12, 0.05, 0.02]
        ],
        nr: [
          [0.1, 0.86, 0],
          [0.11, 0.45, 0.02],
          [0.11, 0.05, 0]
        ]
      });
      // plavky, čepice a veslo vyšší než ona
      g.at(0, 0.8, 0, g =>
        g
          .push()
          .s(1, 1, 0.76)
          .lathe(
            [
              [0.17, 0],
              [0.216, 0.1],
              [0.148, 0.28],
              [0.205, 0.46],
              [0.19, 0.5]
            ],
            '#b9b3a4',
            { seg: 12, j: 0.03 }
          )
          .pop()
      );
      g.at(0, 1.71, 0, g => g.push().s(0.95, 0.8, 1.04).sph(0.13, '#c0baab', { seg: 10 }).pop());
      g.tube(
        [
          [0.52, 0, 0.09],
          [0.5, 1.9, 0.05]
        ],
        0.022,
        '#c8c1b0',
        { seg: 7 }
      );
      g.at(0.5, 1.72, 0.05, g => g.push().s(0.42, 1.3, 0.12).sph(0.22, '#c8c1b0', { seg: 9 }).pop());
      for (const [x, z] of [
        [-0.12, 0.05],
        [0.11, 0.03]
      ])
        g.at(x, 0.0, z, g => g.push().s(0.8, 0.5, 1.6).sph(0.075, '#d6d0c1', { seg: 7 }).pop());
    });
    g.at(0, 0.62, 0.482, g => g.box(0.46, 0.24, 0.02, '#8f7a45', { e: -0.6 }));
  },
  socha_kosmonaut(g, r, o) {
    // podstavec jako stoupající sloup dýmu
    g.lathe(
      [
        [0.92, 0],
        [0.7, 0.16],
        [0.42, 0.62],
        [0.27, 1.3],
        [0.22, 2.2]
      ],
      '#c3c7c4',
      { seg: 16, e: -0.6, j: 0.04 }
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.tube(
        [
          [Math.cos(a) * 0.86, 0.06, Math.sin(a) * 0.86],
          [Math.cos(a) * 0.45, 0.62, Math.sin(a) * 0.45],
          [Math.cos(a) * 0.29, 1.3, Math.sin(a) * 0.29],
          [Math.cos(a) * 0.23, 2.2, Math.sin(a) * 0.23]
        ],
        0.03,
        '#8f9795',
        { seg: 5, e: -0.6 }
      );
    }
    g.at(0, 2.18, 0, g => {
      const c = '#cfd3cf';
      figura(
        g,
        c,
        {
          l: [
            [-0.24, 1.38, 0],
            [-0.46, 1.62, 0.03],
            [-0.5, 1.98, 0.06]
          ],
          r: [
            [0.24, 1.38, 0],
            [0.46, 1.62, 0.03],
            [0.5, 1.98, 0.06]
          ],
          nl: [
            [-0.11, 0.86, 0],
            [-0.13, 0.46, 0.05],
            [-0.12, 0.05, -0.02]
          ],
          nr: [
            [0.11, 0.86, 0],
            [0.13, 0.46, 0.0],
            [0.12, 0.05, -0.06]
          ],
          e: -0.65
        },
        true
      );
      g.at(0, 1.68, 0, g => g.sph(0.2, '#e6e8e3', { seg: 14, e: -0.7 }));
      g.at(0, 1.69, 0.07, g =>
        g
          .push()
          .s(0.86, 0.74, 0.82)
          .sph(0.185, '#c08a2e', { seg: 12, e: o.on ? 0.55 : -0.85 })
          .pop()
      );
      g.at(0, 1.44, 0, g => g.cyl(0.17, 0.19, 0.07, '#8f9795', { seg: 12, e: -0.6 }));
      g.at(0, 1.02, -0.2, g => g.box(0.34, 0.42, 0.16, '#a7aca8', { e: -0.5 }));
      g.at(0, 1.12, 0.18, g => g.box(0.2, 0.13, 0.06, '#a8362a', { e: -0.4 }));
      for (const s of [-1, 1]) g.at(s * 0.12, 0, 0.0, g => g.push().s(0.9, 0.7, 1.5).sph(0.1, '#8f9795', { seg: 8, e: -0.6 }).pop());
      // v dlani drží hvězdu
      g.at(0.5, 2.12, 0.08, g => {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          g.tri([0, 0, 0.03], [Math.cos(a - 0.3) * 0.05, Math.sin(a - 0.3) * 0.05, 0], [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0], '#ffe2a0', {
            e: o.on ? 1.1 : -0.5
          });
          g.tri([0, 0, 0.03], [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0], [Math.cos(a + 0.3) * 0.05, Math.sin(a + 0.3) * 0.05, 0], '#ffcf7a', {
            e: o.on ? 1.1 : -0.5
          });
        }
      });
    });
    for (const x of [-0.5, 0.5])
      g.at(x, 0, 0.86, g =>
        g
          .push()
          .rx(-0.6)
          .cyl(0.09, 0.07, 0.14, o.on ? '#dcefff' : KOV, { seg: 9, e: o.on ? 1 : -0.4 })
          .pop()
      );
  },
  srnky(g, r) {
    g.push().s(1.4, 0.09, 0.9).sph(1, '#8d8776', { seg: 14, j: 0.12 }).pop();
    g.at(-0.35, 0.05, -0.2, g => srnka(g, r, 1.18, false), 0.25);
    g.at(0.55, 0.05, 0.35, g => srnka(g, r, 0.74, true), -0.5);
    for (let i = 0; i < 7; i++)
      g.at(r.f(-1.2, 1.2), 0.03, r.f(-0.7, 0.7), g => g.push().s(1, 0.6, 1).sph(r.f(0.05, 0.12), '#7f7a6d', { seg: 6, j: 0.2 }).pop());
  },
  kvet_fontana(g, r, o) {
    const mraz = SEZ.led;
    g.lathe(
      [
        [2.42, 0],
        [2.45, 0.46],
        [2.36, 0.52],
        [2.18, 0.5],
        [2.14, 0.2]
      ],
      '#9d4f3c',
      { seg: 28, j: 0.06 },
      false
    );
    g.at(0, 0.5, 0, g =>
      g.lathe(
        [
          [2.46, 0],
          [2.46, 0.05],
          [2.16, 0.05]
        ],
        '#c8c0ac',
        { seg: 28, j: 0.05 },
        false
      )
    );
    // voda, nebo led
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU,
        b = ((i + 1) / 28) * TAU,
        P = (u: number, R: number): V3 => [Math.cos(u) * R, 0.34, Math.sin(u) * R],
        c = mraz ? kus(r, ['#bcd6dc', '#a9c9d3', '#cfe2e4']) : kus(r, ['#2f6f73', '#2a6469', '#3a7d7e']);
      g.quad(P(b, 1), P(a, 1), P(a, 2.15), P(b, 2.15), c, { e: mraz ? -0.92 : o.on ? 0.12 : -0.9 });
      g.tri([0, 0.34, 0], P(b, 1), P(a, 1), c, { e: mraz ? -0.92 : o.on ? 0.22 : -0.9 });
    }
    // kamenný květ: tři patra okvětních lístků ze smalty
    const lupen = (a: number, L: number, vys: number, sir: number, c: string[]) =>
      g.at(0, 0.3, 0, g => {
        g.push().ry(a);
        const n = 5;
        for (let i = 0; i < n; i++) {
          const t0 = i / n,
            t1 = (i + 1) / n,
            X = (t: number) => 0.22 + Math.sin(t * 1.5) * L,
            Y = (t: number) => vys * Math.pow(t, 0.8) - Math.pow(Math.max(0, t - 0.7), 2) * 2.2,
            W = (t: number) => sir * Math.sin(Math.min(1, t * 0.86 + 0.12) * Math.PI) + 0.03,
            C = c[Math.min(c.length - 1, i)];
          for (const s of [-1, 1]) {
            const A: V3 = [X(t0), Y(t0), 0],
              B: V3 = [X(t1), Y(t1), 0],
              D: V3 = [X(t1) - 0.05, Y(t1) + 0.05, s * W(t1)],
              F: V3 = [X(t0) - 0.05, Y(t0) + 0.05, s * W(t0)];
            const q = (a: V3, b: V3, c: V3, d: V3) => g.quad(a, b, c, d, C, { e: o.on ? 0.3 : -0.55, j: 0.16 });
            s > 0 ? (q(A, B, D, F), q(F, D, B, A)) : (q(F, D, B, A), q(A, B, D, F));
          }
        }
        g.pop();
      });
    for (let i = 0; i < 9; i++) lupen((i / 9) * TAU, 1.25, 0.95, 0.36, ['#2f6a55', '#3c8468', '#57a27c', '#7fbf8f', '#c9d79a']);
    for (let i = 0; i < 8; i++) lupen((i / 8) * TAU + 0.35, 0.85, 1.6, 0.31, ['#7a3a2a', '#a8492f', '#c9683a', '#dd9444', '#f0c765']);
    for (let i = 0; i < 6; i++) lupen((i / 6) * TAU, 0.42, 2.15, 0.22, ['#8f3a4a', '#b4505c', '#d07a78', '#e6b09a', '#f5dcb8']);
    g.at(0, 0.3, 0, g =>
      g.lathe(
        [
          [0.3, 0],
          [0.16, 0.9],
          [0.2, 1.8],
          [0.05, 2.35]
        ],
        '#d8b25a',
        { seg: 10, e: o.on ? 0.6 : -0.5 }
      )
    );
    if (mraz)
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU,
          R = r.f(0.35, 1.35);
        g.at(Math.cos(a) * R, r.f(0.9, 2), Math.sin(a) * R, g =>
          g.push().s(1, -1, 1).cyl(0.002, 0.035, r.f(0.2, 0.55), '#cfe6ec', { seg: 5, e: -0.92 }).pop()
        );
      }
    else if (o.on)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU,
          P: V3[] = [];
        for (let t = 0; t <= 6; t++) {
          const u = t / 6;
          P.push([Math.cos(a) * u * 1.75, 2.5 + Math.sin(u * Math.PI) * 0.55 - u * u * 2.15, Math.sin(a) * u * 1.75]);
        }
        g.tube(P, 0.018, '#cfeef0', { seg: 4, e: 0.35 });
      }
  },
  globus_sputnik(g, r, o) {
    g.lathe(
      [
        [1.1, 0],
        [1.1, 0.16],
        [0.9, 0.18],
        [0.86, 0.34],
        [0.3, 0.4],
        [0.18, 1.05],
        [0.3, 1.2]
      ],
      '#6d7478',
      { seg: 20, j: 0.05 }
    );
    // glóbus ze smalty: moře a pevniny ze zploštělých kousků
    const N = 11,
      M = 22,
      R = 0.95;
    g.at(0, 2.05, 0, g => {
      g.push().rz(0.38);
      const P = (a: number, b: number): V3 => [Math.cos(a) * Math.cos(b) * R, Math.sin(a) * R, Math.cos(a) * Math.sin(b) * R],
        f = r.f(0, 9);
      for (let i = 0; i < N; i++)
        for (let j = 0; j < M; j++) {
          const a0 = -Math.PI / 2 + (i / N) * Math.PI,
            a1 = -Math.PI / 2 + ((i + 1) / N) * Math.PI,
            b0 = (j / M) * TAU,
            b1 = ((j + 1) / M) * TAU,
            v = Math.sin(j * 0.62 + f) + Math.cos(i * 1.15 + j * 0.35) + Math.sin(i * 0.8 - j * 0.9 + f) * 0.7,
            pol = i < 1 || i > N - 2,
            c = pol ? '#dfe8ea' : v > 0.62 ? kus(r, ['#b9883c', '#a8763a', '#8a8f45']) : kus(r, ['#2c6a94', '#25597f', '#3a7ea6']);
          g.quad(P(a0, b1), P(a0, b0), P(a1, b0), P(a1, b1), c, { e: o.on ? 0.42 : -0.5, j: 0.12 });
        }
      g.pop();
    });
    // dráhy a družice
    for (const [nx, nz, R1, f, c] of [
      [0.5, 0.2, 1.28, 0.7, '#d8b25a'],
      [-0.75, 0.5, 1.4, 2.9, '#c9ced0']
    ] as [number, number, number, number, string][])
      g.at(0, 2.05, 0, g => {
        g.push().rz(nx).rx(nz);
        const P: V3[] = [];
        for (let i = 0; i <= 26; i++) P.push([Math.cos((i / 26) * TAU) * R1, 0, Math.sin((i / 26) * TAU) * R1]);
        g.tube(P, 0.02, c, { seg: 5, e: -0.6 });
        g.at(Math.cos(f) * R1, 0, Math.sin(f) * R1, g => {
          g.sph(0.12, '#e4e7e4', { seg: 11, e: o.on ? 0.5 : -0.75 });
          for (const [a, b] of [
            [0.4, 0.3],
            [0.4, -0.3],
            [-0.4, 0.3],
            [-0.4, -0.3]
          ])
            g.tube(
              [
                [0, 0, 0],
                [a, b * 0.6, b]
              ],
              0.01,
              '#e4e7e4',
              { seg: 4, e: -0.6 }
            );
        });
        g.pop();
      });
  },
  brana_dvur(g, r, o) {
    const c = '#7a8f8c';
    for (const s of [-1, 1])
      g.at(s * 3.1, 0, 0, g => {
        g.box(0.66, 0.9, 0.66, '#a99f8a', { j: 0.08 });
        g.at(0, 0.9, 0, g => g.box(0.76, 0.1, 0.76, '#c2b9a4', { j: 0.05 }));
        for (const x of [-0.17, 0.17]) g.at(x, 1, 0, g => g.cyl(0.05, 0.06, 2.5, c, { seg: 8 }));
        for (let i = 0; i < 5; i++)
          g.at(0, 1.25 + i * 0.45, 0, g =>
            g
              .push()
              .rz(i % 2 ? 0.7 : -0.7)
              .at(-0.2, 0, 0, g =>
                g.tube(
                  [
                    [0, 0, 0],
                    [0.4, 0, 0]
                  ],
                  0.018,
                  c,
                  { seg: 5 }
                )
              )
              .pop()
          );
        g.at(0, 3.5, 0, g => {
          g.box(0.5, 0.08, 0.3, c);
          g.at(0, 0.25, 0, g => koule(g, 0.17, o.on));
        });
      });
    // dva oblouky, mezi nimi paprsky slunce
    const O1: V3[] = [],
      O2: V3[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18,
        x = -3.1 + 6.2 * t;
      O1.push([x, 3.1 + Math.sin(t * Math.PI) * 0.65, 0]);
      O2.push([x, 3.45 + Math.sin(t * Math.PI) * 1.15, 0]);
    }
    g.tube(O1, 0.045, c, { seg: 7 });
    g.tube(O2, 0.045, c, { seg: 7 });
    O1.forEach((p, i) => i % 2 === 1 && (i < 4 || i > 14) && g.tube([p, O2[i]], 0.018, c, { seg: 5 }));
    O2.forEach(
      (p, i) =>
        i &&
        i < 18 &&
        g.at(p[0], p[1] + 0.1, 0.02, g => g.sph(0.058, o.on ? (i % 2 ? '#ffcf7a' : '#ff9a5a') : '#8d8a7c', { seg: 7, e: o.on ? 1.1 : -0.4 }))
    );
    g.at(0, 3.82, 0.04, g => napis(g, 'НАШ ДВОР', 0.42, o.on ? '#ffd58a' : '#d9cba6', { e: o.on ? 0.5 : -0.2, hl: 0.05, t: 0.075, gap: 1.7 }));
  },
  mozaika_zast(g, r, o) {
    g.box(4.9, 0.06, 1.9, '#8f897b', { j: 0.08, e: -0.92 });
    const krivka = (t: number) => 2.35 + Math.sin(t * Math.PI) * 0.4;
    // zadní stěna: slunce nad mořem, ptáci
    g.at(0, 0.06, -0.72, g => {
      g.box(4.5, 2.3, 0.16, '#b6ad98', { j: 0.05 });
      g.at(0, 0, 0.09, g =>
        mozaika(g, r, 4.4, 2.26, 0.105, (u, v) => {
          const x = u * 4.4 - 2.2,
            y = v * 2.26,
            d = Math.hypot(x - 0.7, y - 1.05),
            a = Math.atan2(y - 1.05, x - 0.7);
          if (y < 0.55 + Math.sin(x * 3.1) * 0.1) return kus(r, ['#1f5470', '#2b6d8a', '#3f8ba0', '#cfe0dc']);
          if (d < 0.45) return kus(r, ['#e0a02c', '#eab94a', '#d98a24']);
          if (d < 1.5 && Math.sin(a * 11) > 0.25) return kus(r, ['#d9713a', '#e09a4a', '#c95a30']);
          // rackové: dvě mělká véčka
          for (const [X, Y] of [
            [-1.4, 1.7],
            [-0.8, 1.35],
            [-1.75, 1.2]
          ])
            if (Math.abs(x - X) < 0.3 && Math.abs(y - Y - Math.abs(x - X) * 0.55) < 0.06) return '#f1ecdc';
          return kus(r, ['#8fb7b4', '#a8c7bd', '#7aa7a8', '#bcd0bf']);
        })
      );
    });
    for (const s of [-1, 1])
      g.at(s * 2.2, 0.06, 0, g => {
        g.box(0.16, 2.3, 1.55, '#b6ad98', { j: 0.05 });
        g.at(0, 0, 0.785, g => mozaika(g, r, 0.16, 2.28, 0.08, () => kus(r, ['#a8362a', '#d1a23a', '#c95a30'])));
      });
    // střecha jako vlna
    const n = 14;
    for (let i = 0; i < n; i++) {
      const x0 = -2.55 + (5.1 * i) / n,
        x1 = -2.55 + (5.1 * (i + 1)) / n,
        y0 = krivka(i / n),
        y1 = krivka((i + 1) / n),
        A = (x: number, y: number, z: number): V3 => [x, y, z];
      g.quad(A(x0, y0 + 0.14, 1.05), A(x1, y1 + 0.14, 1.05), A(x1, y1 + 0.14, -0.95), A(x0, y0 + 0.14, -0.95), '#c9c1ad', { j: 0.05 });
      g.quad(A(x0, y0, -0.95), A(x1, y1, -0.95), A(x1, y1, 1.05), A(x0, y0, 1.05), '#8f897b', {});
      g.quad(A(x0, y0, 1.05), A(x1, y1, 1.05), A(x1, y1 + 0.14, 1.05), A(x0, y0 + 0.14, 1.05), i % 2 ? '#c95a30' : '#e0a94a', { j: 0.1, e: -0.3 });
    }
    g.at(0, 0.06, -0.32, g => {
      for (const x of [-1.5, 0, 1.5]) g.at(x, 0, 0, g => g.box(0.14, 0.34, 0.34, '#9a937f', { j: 0.08 }));
      for (let i = 0; i < 3; i++) g.at(0, 0.34, -0.14 + i * 0.14, g => g.box(3.7, 0.05, 0.12, DREVO, { j: 0.12 }));
    });
    g.at(0, 2.42, 0.1, g =>
      g
        .push()
        .s(1, 0.6, 1)
        .sph(0.13, o.on ? '#ffd79a' : '#c9c6ba', { seg: 9, e: o.on ? 1 : -0.4 })
        .pop()
    );
  },
  letadlo_sloup(g, r, o) {
    sokl(g, 1.5, 0.6);
    g.at(0, 0.5, 0, g =>
      g
        .push()
        .rx(0.28)
        .lathe(
          [
            [0.42, 0],
            [0.24, 1.4],
            [0.18, 3]
          ],
          '#c3c7c4',
          { seg: 12, e: -0.5 }
        )
        .pop()
    );
    const B = '#aeb6b5',
      Z = '#7f8b8c';
    g.at(0, 4.1, 1.05, g => {
      // nos míří nahoru a do dvora
      g.push().rx(-0.3).rz(0.12);
      g.push().rx(Math.PI / 2);
      g.at(0, -2.9, 0, g =>
        g.lathe(
          [
            [0.26, 0],
            [0.4, 0.4],
            [0.5, 1.6],
            [0.52, 3],
            [0.45, 4.1],
            [0.34, 4.9],
            [0.3, 5.2]
          ],
          B,
          { seg: 14, e: -0.55, j: 0.04 }
        )
      );
      g.at(0, 2.3, 0, g => g.cyl(0.12, 0.27, 0.16, '#1c2022', { seg: 12 }));
      g.at(0, 2.42, 0, g =>
        g.lathe(
          [
            [0.14, 0],
            [0.1, 0.22],
            [0.01, 0.38]
          ],
          '#a8362a',
          { seg: 10, e: -0.5 }
        )
      );
      g.pop();
      // křídla šípem dozadu
      for (const s of [-1, 1]) {
        const K = (x: number, z: number, y: number): V3 => [x * s, y, z],
          kr = (a: V3, b: V3, c: V3, d: V3, C: string) => (s > 0 ? g.quad(a, b, c, d, C, { e: -0.55 }) : g.quad(d, c, b, a, C, { e: -0.55 }));
        kr(K(0.4, -1.1, 0.06), K(0.4, 1, 0.06), K(3.1, -1.1, 0.06), K(3.1, -1.9, 0.06), B);
        kr(K(3.1, -1.9, -0.05), K(3.1, -1.1, -0.05), K(0.4, 1, -0.09), K(0.4, -1.1, -0.09), Z);
        kr(K(0.4, 1, -0.09), K(3.1, -1.1, -0.05), K(3.1, -1.1, 0.06), K(0.4, 1, 0.06), '#c9cfcd');
        for (const x of [1.2, 2]) g.at(x * s, 0.05, -1.05 + (2 - x) * 0.55, g => g.box(0.05, 0.16, 0.9, Z, { e: -0.5 }));
        kr(K(0.1, -2.9, 1.15), K(0.1, -2.2, 1.15), K(1.15, -2.9, 1.18), K(1.15, -3.2, 1.18), B);
        // výsostná barva: kruh s číslem dvora
        g.at(s * 1.9, 0.075, -0.75, g => g.push().s(1, 0.02, 1).cyl(0.26, 0.26, 1, '#a8362a', { seg: 14, e: -0.4 }).pop());
        g.at(s * 1.9, 0.1, -0.75, g => g.push().s(1, 0.02, 1).cyl(0.16, 0.16, 1, '#e0d8c2', { seg: 14, e: -0.4 }).pop());
      }
      // ocasní plocha a kabina
      const T = (y: number, z: number, x: number): V3 => [x, y, z];
      for (const s of [-1, 1]) {
        const q = [T(0.35, -1.9, 0.04 * s), T(0.3, -2.9, 0.04 * s), T(1.7, -3.3, 0.02 * s), T(1.75, -2.7, 0.02 * s)];
        s > 0 ? g.quad(q[0], q[1], q[2], q[3], '#a8362a', { e: -0.45 }) : g.quad(q[3], q[2], q[1], q[0], '#a8362a', { e: -0.45 });
      }
      g.at(0, 0.42, 0.9, g => g.push().s(0.62, 0.62, 1.5).sph(0.42, '#39505a', { seg: 12, e: -0.9 }).pop());
      g.at(0, 0.42, 0.9, g => g.push().s(0.64, 0.64, 0.05).sph(0.42, B, { seg: 12, e: -0.5 }).pop());
      g.pop();
    });
    for (const x of [-0.55, 0.55])
      g.at(x, 0, 1.35, g =>
        g
          .push()
          .rx(-0.35)
          .cyl(0.13, 0.09, 0.2, o.on ? '#fff0cf' : KOV, { seg: 9, e: o.on ? 1 : -0.4 })
          .pop()
      );
  },
  pergola(g, r) {
    const L = listi();
    for (const x of [-1.8, 0, 1.8]) for (const z of [-0.75, 0.75]) g.at(x, 0, z, g => g.box(0.12, 2.35, 0.12, '#8c6a46', { j: 0.08 }));
    for (const z of [-0.75, 0.75]) g.at(0, 2.35, z, g => g.box(3.9, 0.12, 0.1, '#7a5a3a', { j: 0.06 }));
    for (let i = 0; i < 9; i++) g.at(-1.84 + i * 0.46, 2.47, 0, g => g.box(0.08, 0.1, 1.9, '#94714a', { j: 0.08 }));
    // mřížka vzadu a lavice pod ní
    for (let i = 0; i < 10; i++) {
      const x = -1.75 + i * 0.36;
      g.tube(
        [
          [x, 0.6, -0.72],
          [Math.min(1.75, x + 0.8), 2.1, -0.72]
        ],
        0.014,
        '#a5825a',
        { seg: 4 }
      );
      g.tube(
        [
          [x, 2.1, -0.72],
          [Math.min(1.75, x + 0.8), 0.6, -0.72]
        ],
        0.014,
        '#a5825a',
        { seg: 4 }
      );
    }
    for (const x of [-1.5, 0, 1.5]) g.at(x, 0, -0.35, g => g.box(0.09, 0.42, 0.4, '#5a4630'));
    for (let i = 0; i < 3; i++) g.at(0, 0.42, -0.5 + i * 0.15, g => g.box(3.5, 0.045, 0.125, '#a5663c', { j: 0.1 }));
    for (let i = 0; i < 2; i++) g.at(0, 0.66 + i * 0.17, -0.62, g => g.box(3.5, 0.12, 0.04, '#a5663c', { j: 0.1 }));
    // réva: v zimě jen dřevo
    for (const [x, s] of [
      [-1.8, 1],
      [1.8, -1]
    ])
      for (let k = 0; k < 3; k++) {
        const P: V3[] = [[x, 0, -0.62 + k * 0.1]];
        for (let i = 1; i < 9; i++)
          P.push([x + (i > 5 ? s * (i - 5) * r.f(0.3, 0.55) : r.f(-0.06, 0.06)), Math.min(2.6, i * 0.5), -0.6 + (i > 5 ? r.f(-0.1, 1.1) : k * 0.1)]);
        g.tube(P, 0.022 - k * 0.004, '#54402f', { seg: 5, j: 0.15 });
      }
    if (L) {
      for (let i = 0; i < Math.round(130 * L); i++)
        g.at(r.f(-1.95, 1.95), r.f(2.42, 2.68), r.f(-0.95, 0.95), g =>
          g
            .push()
            .ry(r() * 6)
            .s(1, 0.35, 0.8)
            .sph(r.f(0.1, 0.19), zelen(r), { seg: 6, j: 0.3 })
            .pop()
        );
      if (SEZ.rost >= 2)
        for (let i = 0; i < 9; i++)
          g.at(r.f(-1.6, 1.6), 2.3, r.f(-0.6, 0.6), g => {
            for (let k = 0; k < 9; k++) g.at(r.f(-0.05, 0.05), -k * 0.022, r.f(-0.05, 0.05), g => g.sph(0.03, '#4a2a4f', { seg: 5, e: -0.6 }));
          });
    }
  },
  dalekohled_ul(g) {
    g.cyl(0.2, 0.26, 0.1, '#7d7a6e', { seg: 12 });
    g.at(0, 0.1, 0, g => g.cyl(0.055, 0.075, 0.95, '#3f6a7a', { seg: 10 }));
    g.at(0, 1.05, 0, g => g.box(0.12, 0.12, 0.14, KOV));
    g.at(0, 1.26, 0, g => {
      g.push().rx(-0.12);
      g.box(0.34, 0.2, 0.42, '#4f8093', { j: 0.05, e: -0.3 });
      for (const x of [-0.09, 0.09]) {
        g.at(x, 0.1, 0.2, g =>
          g
            .push()
            .rx(Math.PI / 2)
            .cyl(0.075, 0.06, 0.16, '#2b3336', { seg: 10 })
            .pop()
        );
        g.at(x, 0.1, 0.37, g =>
          g
            .push()
            .rx(Math.PI / 2)
            .cyl(0.06, 0.06, 0.004, '#8fc0d0', { seg: 10, e: -0.92 })
            .pop()
        );
        g.at(x, 0.1, -0.3, g =>
          g
            .push()
            .rx(Math.PI / 2)
            .cyl(0.04, 0.045, 0.1, '#1b1f20', { seg: 9 })
            .pop()
        );
      }
      g.at(0.19, 0.03, 0, g => g.box(0.05, 0.14, 0.12, '#c9a13c', { e: -0.6 }));
      g.pop();
    });
  },
  dlazba(g, r) {
    // šestihranné dlaždice, místy prasklé a nakřivo; spodek je udusaná zem
    plocha(g, 1, 1, 0.008, '#5a544a');
    const R = 0.19,
      dx = R * 1.5,
      dz = R * Math.sqrt(3);
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = i * dx * 0.99,
          z = (j + (i % 2 ? 0.5 : 0)) * dz;
        if (Math.abs(x) > 0.46 || Math.abs(z) > 0.44) continue;
        g.at(x, 0, z, g =>
          g
            .push()
            .rx(r.f(-0.02, 0.02))
            .rz(r.f(-0.02, 0.02))
            .cyl(R * 0.93, R * 0.96, 0.028, kus(r, ['#8f8b7f', '#9a9587', '#84806f', '#a09b8c']), { seg: 6, j: 0.03, e: -0.92 })
            .pop()
        );
      }
  },
  dlazba_cihla(g, r) {
    plocha(g, 1, 1, 0.006, '#4a3c32');
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        const o = j % 2 ? 0.125 : 0,
          x = -0.5 + 0.125 + i * 0.25 + o - (i === 3 && o ? 0.0625 : 0),
          w = i === 3 && o ? 0.115 : 0.24;
        g.at(x, 0, -0.4375 + j * 0.125, g =>
          g.box(w, 0.026 + r.f(0, 0.006), 0.115, kus(r, ['#8f4f3a', '#9c5a41', '#7f4432', '#a5654a', '#8a5644']), { j: 0.05, e: -0.92 })
        );
      }
  },
  dlazba_prkna(g, r) {
    for (const x of [-0.36, 0.36]) g.at(x, 0, 0, g => g.box(0.08, 0.02, 1, '#4a3a2a'));
    for (let i = 0; i < 6; i++)
      g.at(r.f(-0.012, 0.012), 0.02, -0.418 + i * 0.167, g =>
        g
          .push()
          .ry(r.f(-0.02, 0.02))
          .box(0.98, 0.026, 0.15, kus(r, ['#8a6a48', '#7a5c3e', '#997650', '#6f5338']), { j: 0.06, e: -0.92 })
          .pop()
      );
  }
};

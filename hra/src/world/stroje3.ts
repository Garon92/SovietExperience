// Třetí sada strojů: věda, vozíky, velký proud a nová ložiska. A k tomu drobnosti dvora: hlavice podchodu, potrubí a vozík.
// Stejná stavebnice i měřítko jako stroje2.ts. Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z, pás má horní plochu 0,34 m.
// Pozor: soubory strojů se importují navzájem. Co je ze stroje.ts a stroje2.ts, smí se volat jen uvnitř funkcí.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { StrojDef } from './stroje';
import { bx, BB, strana, budik, lampa, suse, bedynka, kopa } from './stroje';
import {
  fosny,
  deska,
  tyc,
  hadice,
  rot,
  vl,
  kmen,
  fosna,
  kolecko,
  kontrolka,
  zubate,
  zdivo,
  zapec,
  ZAR,
  TEPLO,
  ZELENE,
  RUDE,
  LITINA,
  MED,
  MOSAZ,
  KOV,
  LESK,
  SKLO,
  Svetlo
} from './stroje2';
import { V2, V3, C3, Cl, PI, TAU, mx, dk, sst, lp, nz, nz2, worn, q4, t3, patch, pn, pipe, ln, disc, chunk, ext, blob, txt } from './props-street';

export const STROJE3 = {
  kreslirna: { w: 2, d: 2, h: 2.3, cs: 'Kreslírna' },
  ustav: { w: 3, d: 3, h: 4.2, cs: 'Ústav' },
  rozhlas: { w: 1, d: 1, h: 5, cs: 'Rozhlas' },
  vozovna: { w: 3, d: 2, h: 2.7, cs: 'Vozovna' },
  turbo: { w: 3, d: 2, h: 3, cs: 'Turbogenerátor' },
  halda_med: { w: 3, d: 3, h: 1.2, cs: 'Měděná ruda' },
  halda_polom: { w: 3, d: 3, h: 1.1, cs: 'Polom' },
  halda_letadla: { w: 3, d: 3, h: 1.6, cs: 'Hřbitov letadel' }
} as const satisfies Record<string, StrojDef>;
type K = keyof typeof STROJE3;
export const CASTI3: Partial<Record<K, { x: number; y: number; z: number; ax: 'x' | 'y' | 'z'; sp: number; kyv?: number }>> = {
  kreslirna: { x: -0.1, y: 1.34, z: 0.12, ax: 'z', sp: 0.24, kyv: 0.42 },
  ustav: { x: 0.72, y: 3.12, z: 0.42, ax: 'y', sp: 0.07 },
  turbo: { x: 0.1, y: 0.98, z: 0.32, ax: 'x', sp: 1.9 }
};
export const KOUR3: Partial<Record<K, [number, number, number]>> = { turbo: [-1.12, 3.1, -0.58] };
const SVETLA: Partial<Record<K, Svetlo[]>> = {
  kreslirna: [
    [0.42, 1.72, 0.34, 1.7, 1.2],
    [-0.5, 1.7, -0.5, 1.2, 0.5]
  ],
  ustav: [
    [0, 0.9, 1.5, 1.3, 0.7],
    [-0.5, 3.0, 1.3, 1.5, 0.7],
    [-0.62, 3.5, -0.5, 1.2, 0.5]
  ],
  rozhlas: [
    [0, 4.75, 0, 0.9, 0.7],
    [0.2, 1.5, 0.3, 0.7, 0.4]
  ],
  vozovna: [
    [-0.72, 1.35, 0.3, 1.8, 1.1],
    [0.66, 1.35, 0.3, 1.8, 1.1]
  ],
  turbo: [
    [-0.95, 0.5, 0.1, 1.1, 0.8],
    [1.0, 1.7, 0.6, 1.4, 0.7]
  ]
};
type Draw = (g: GB, r: Rng, o: { on?: boolean }) => void;

// ═════════════ věda ═════════════
/** Papír modrého výkresu: bílé čáry strojní součásti na modré. */
const vykres = (g: GB, w: number, h: number, c: Cl, L: Cl, e = 0) => {
  q4(g, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], c, c, dk(c, 1.12), dk(c, 1.12), e);
  const u = (x: number, y: number): V3 => [x * w, y * h, 0.004],
    l = (a: number, b: number, x: number, y: number, t = 0.012) => ln(g, u(a, b), u(x, y), t, [0, 0, 1], L, e * 1.4);
  l(-0.45, 0.06, 0.45, 0.06);
  l(0.45, 0.06, 0.45, 0.94);
  l(-0.45, 0.94, 0.45, 0.94);
  l(-0.45, 0.06, -0.45, 0.94);
  l(0.12, 0.06, 0.12, 0.2);
  l(0.12, 0.2, 0.45, 0.2);
  // kolo se zuby a osami
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      b = ((i + 1) / 12) * TAU,
      k = h / w;
    l(-0.14 + Math.cos(a) * 0.24 * k, 0.56 + Math.sin(a) * 0.24, -0.14 + Math.cos(b) * 0.24 * k, 0.56 + Math.sin(b) * 0.24, 0.014);
    l(-0.14 + Math.cos(a) * 0.24 * k, 0.56 + Math.sin(a) * 0.24, -0.14 + Math.cos(a) * 0.3 * k, 0.56 + Math.sin(a) * 0.3, 0.018);
  }
  l(-0.38, 0.56, 0.1, 0.56, 0.008);
  l(-0.14, 0.24, -0.14, 0.88, 0.008);
  for (const [a, b, x, y] of [
    [0.2, 0.36, 0.38, 0.36],
    [0.2, 0.36, 0.2, 0.78],
    [0.2, 0.78, 0.38, 0.7],
    [0.38, 0.36, 0.38, 0.7],
    [0.2, 0.56, 0.38, 0.54]
  ])
    l(a, b, x, y);
};
/** Kreslírna: přístřešek s velkým rýsovacím prknem, výkresy v koši a na stěně, lampa na rameni. */
const kreslirna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    W = worn('#5e7a78', 0.26, { s, dirt: 0.22 });
  suse(g, () => fosny(g, 1.94, 1.94, 0.1, '#8f6d48', 11));
  // zadní a levá stěna z prken, okno s výhledem do tmy
  for (const [q, d, w] of [
    [0, -0.93, 1.9],
    [1, -0.93, 1.9]
  ] as [number, number, number][]) {
    g.push();
    if (q) g.ry(PI / 2);
    g.t(0, 0.1, d);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = lp(-w / 2, w / 2, i / n),
        c = dk(q ? '#6f8a80' : '#7a9288', r.f(0.82, 1.14)),
        h = 1.72 + (q ? lp(0.0, 0.36, 1 - (i + 0.5) / n) : 0);
      bx(g, a + w / n / 2, 0, 0, w / n - 0.012, h, 0.045, c, { j: 0.04 });
    }
    for (const y of [0.24, 1.5]) bx(g, 0, y, 0.035, w, 0.07, 0.03, '#4c5f58');
    g.pop();
  }
  for (const [x, z, h] of [
    [-0.9, 0.88, 2.0],
    [0.9, -0.88, 1.8],
    [-0.9, -0.88, 1.8]
  ])
    BB(g, x, 0.1, z, 0.09, h, 0.09, '#5a4632', 0.012);
  // střecha: vlnitý plech, vepředu otevřená, ať je na prkno vidět
  g.push().t(0, 1.96, -0.52).rx(-0.2);
  patch(g, 18, 2, (u, v) => [lp(-1.02, 1.02, u), Math.round(u * 18) % 2 ? 0.03 : 0, lp(0.5, -0.5, v)], worn('#8a4a34', 0.3, { s: s + 3 }), {
    flat: true
  });
  bx(g, 0, -0.05, 0.46, 2.0, 0.05, 0.05, '#4a3a2a');
  bx(g, 0, -0.05, -0.44, 2.0, 0.05, 0.05, '#4a3a2a');
  g.pop();
  // na zadní stěně velký modrý výkres, vedle rozvrh
  suse(g, () => {
    g.push().t(0.34, 0.74, -0.875);
    vykres(g, 0.96, 0.74, '#1d4f86', '#d8e6ee', on ? 0.12 : 0);
    g.pop();
    g.push().t(-0.48, 0.86, -0.873).rz(0.03);
    vykres(g, 0.42, 0.56, '#d6cba6', '#6b4a35');
    g.pop();
  });
  // levá stěna: skříň na výkresy s dlouhými šuplíky, na ní rolky
  BB(g, -0.68, 0.1, -0.22, 0.4, 0.78, 0.94, W, 0.014);
  g.push()
    .t(-0.476, 0.1, -0.22)
    .ry(PI / 2);
  for (let i = 0; i < 6; i++) {
    q4(
      g,
      [-0.43, 0.05 + i * 0.12, 0],
      [0.43, 0.05 + i * 0.12, 0],
      [0.43, 0.155 + i * 0.12, 0],
      [-0.43, 0.155 + i * 0.12, 0],
      i == 3 ? '#8ba39a' : '#7b958c'
    );
    for (const x of [-0.24, 0.24]) bx(g, x, 0.09 + i * 0.12, 0.006, 0.09, 0.022, 0.02, MOSAZ, { e: KOV });
  }
  g.pop();
  suse(g, () => {
    for (let i = 0; i < 7; i++) {
      const y = i > 4 ? 1.0 : i > 2 ? 0.95 : 0.91,
        z = -0.56 + (i % 3) * 0.13 + (i > 2 ? 0.05 : 0),
        c = r.pick(['#e6dcb8', '#2a5c92', '#d9cda4', '#b8452e']);
      vl(g, -0.68 + r.f(-0.03, 0.03), y, z, 'x', 0.05, 0.62, c, { seg: 7, vik: 2, cap: '#f0e8cc' });
    }
    // rozřezaný model motoru
    vl(g, -0.68, 1.0, 0.12, 'z', 0.1, 0.22, '#a83a24', { seg: 9, vik: 2, cap: '#c8c0a6' });
    bx(g, -0.68, 0.88, 0.12, 0.2, 0.05, 0.16, LITINA);
  });
  // rýsovací prkno na litinovém stojanu, natočené do kamery
  g.push().t(-0.1, 0.1, 0.0);
  for (const x of [-0.34, 0.34]) {
    BB(g, x, 0, 0.02, 0.07, 0.86, 0.08, '#3d5a44', 0.012);
    bx(g, x, 0, 0.06, 0.09, 0.05, 0.62, '#33493a');
    vl(g, x, 0.76, 0.05, 'x', 0.06, 0.1, MOSAZ, { seg: 8, vik: 2 });
  }
  tyc(g, [-0.34, 0.2, 0.02, 0.34, 0.2, 0.02], 0.022, '#8d8b83', { seg: 5 });
  // protizávaží
  for (const x of [-0.52, 0.52]) {
    tyc(g, [x * 0.68, 0.78, 0, x, 0.62, -0.26], 0.018, '#8d8b83', { seg: 4 });
    vl(g, x, 0.6, -0.28, 'x', 0.09, 0.1, '#2e2c29', { seg: 9, vik: 2 });
  }
  g.push().t(0, 0.62, 0.1).rx(-0.3);
  suse(g, () => {
    BB(g, 0, 0, -0.03, 1.26, 0.92, 0.05, fosna('#b98d58', 0, s), 0.014);
    g.push().t(0, 0.05, 0.03);
    vykres(g, 1.12, 0.8, on ? '#f1ead2' : '#ddd4b8', '#7a2d20', on ? 0.16 : 0);
    g.pop();
  });
  bx(g, 0, -0.03, 0.02, 1.26, 0.04, 0.09, '#8a6440');
  for (let i = 0; i < 5; i++)
    vl(g, -0.4 + i * 0.12, 0.03, 0.03, 'x', 0.012, 0.1, r.pick(['#c23a24', '#d9a62e', '#2a5c92', '#2d2b28']), { seg: 5, vik: 2 });
  g.pop();
  g.pop();
  // lampa na kloubovém rameni
  tyc(g, [0.62, 0.1, 0.02, 0.62, 1.38, 0.02, 0.74, 1.72, 0.18, 0.42, 1.84, 0.34], 0.018, '#c4bfae', { seg: 5 });
  for (const p of [
    [0.62, 1.38, 0.02],
    [0.74, 1.72, 0.18]
  ] as V3[])
    g.at(p[0], p[1], p[2], g => void g.sph(0.035, '#8d8b83', { seg: 6, ao: 0 }));
  lampa(g, 0.42, 1.62, 0.36, 0.17, '#a8321c', on);
  // otočná židle
  g.push().t(0.1, 0.1, 0.72);
  for (let i = 0; i < 4; i++)
    tyc(g, [0, 0.12, 0, Math.cos(i * 1.57 + 0.5) * 0.18, 0.02, Math.sin(i * 1.57 + 0.5) * 0.18], 0.016, '#8d8b83', { seg: 4 });
  vl(g, 0, 0.26, 0, 'y', 0.026, 0.3, '#a5a196', { seg: 6 });
  suse(g, () => vl(g, 0, 0.44, 0, 'y', 0.17, 0.07, '#8a3524', { seg: 11, cap: '#a5452e' }));
  g.pop();
  // koš s hotovými výkresy vpředu vpravo
  g.push().t(0.7, 0.1, 0.7);
  rot(
    g,
    [
      [0.15, 0],
      [0.2, 0.42],
      [0.17, 0.42]
    ],
    worn('#6b6f66', 0.2, { s: s + 5 }),
    { seg: 10 }
  );
  suse(g, () => {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        q = i ? 0.1 : 0,
        c = r.pick(['#c23a24', '#c23a24', '#e6dcb8', '#2a5c92']);
      g.push()
        .t(Math.cos(a) * q, 0.12, Math.sin(a) * q)
        .rz(-Math.cos(a) * q * 1.6)
        .rx(Math.sin(a) * q * 1.6);
      vl(g, 0, 0.3, 0, 'y', 0.036, r.f(0.5, 0.68), c, { seg: 7, cap: '#f3ecd6' });
      g.pop();
    }
  });
  g.pop();
};
/** Rameno rýsovacího stroje: kýve se nad papírem. */
const kreslirnaDil = (g: GB) => {
  g.push().t(0, 0, 0.13).rx(-0.3);
  vl(g, 0, 0.02, 0, 'z', 0.05, 0.05, '#c4bfae', { seg: 8, vik: 2 });
  for (const x of [-0.03, 0.03]) bx(g, x, -0.4, 0.01, 0.014, 0.42, 0.014, '#d8d2c0', { e: KOV });
  bx(g, 0, -0.42, 0.015, 0.44, 0.045, 0.014, '#e6c25c');
  bx(g, -0.2, -0.42, 0.015, 0.045, 0.3, 0.014, '#e6c25c');
  g.pop();
};
/** Ústav: dvoupatrová výzkumná budova s mozaikou, svítícími okny, kupolí a otočnou anténou na střeše. */
const ustav: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    B = worn('#a9a494', 0.16, { s, dirt: 0.26 }),
    B2 = worn('#8f8b7d', 0.18, { s: s + 5, dirt: 0.3 }),
    sklo = (i: number) => (on ? mx(dk('#ffb050', 0.3), dk('#ffdf9a', 0.42), nz(i * 1.9, s)) : mx('#2c3b42', '#4a616b', nz(i * 1.7, s)));
  suse(g, () => deska(g, 2.94, 2.94, 0.12, p => dk('#7d786b', 0.82 + 0.36 * nz(p[0] * 2 + s, p[2] * 2)), 6));
  // schody ke dveřím
  for (let i = 0; i < 2; i++) bx(g, -0.62, 0, 1.36 + i * 0.05, 0.86, 0.22 - i * 0.09, 0.3, '#9a9586', { top: '#aba694' });
  // přízemí: prosklená hala za sloupy
  const y0 = 0.12,
    y1 = 1.02,
    zc = 1.0,
    xc = 1.04;
  BB(g, -0.12, y0, -0.22, 2.3, y1 - y0, 2.2, B2, 0.01);
  for (const [q, d, w] of [
    [0, zc - 0.11 + 0.001, 2.2],
    [1, xc - 0.008, 2.1]
  ] as [number, number, number][])
    strana(g, q, d, g => {
      g.push().t(q ? 0.22 : -0.12, 0, 0.002);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = lp(-w / 2 + 0.05, w / 2 - 0.05, i / n),
          b = lp(-w / 2 + 0.05, w / 2 - 0.05, (i + 1) / n);
        if (!q && (i == 2 || i == 3)) continue;
        q4(
          g,
          [a + 0.02, 0.3, 0],
          [b - 0.02, 0.3, 0],
          [b - 0.02, 0.94, 0],
          [a + 0.02, 0.94, 0],
          dk(sklo(i + q * 9), 0.7),
          dk(sklo(i + q * 9), 0.7),
          sklo(i + q * 9),
          sklo(i + q * 9),
          on ? 1.5 : SKLO
        );
      }
      bx(g, 0, 0.58, 0.006, w - 0.06, 0.026, 0.02, '#4b4f4a');
      g.pop();
    });
  // dveře: dvě křídla pod betonovou markýzou
  g.push().t(-0.62, y0, zc - 0.1);
  bx(g, 0, 0, 0.01, 0.56, 0.84, 0.05, '#4a3a2c');
  for (const x of [-0.125, 0.125]) {
    bx(g, x, 0.02, 0.03, 0.22, 0.78, 0.03, '#7a2c1c');
    q4(
      g,
      [x - 0.07, 0.36, 0.063],
      [x + 0.07, 0.36, 0.063],
      [x + 0.07, 0.72, 0.063],
      [x - 0.07, 0.72, 0.063],
      on ? TEPLO : '#3a4a50',
      undefined,
      undefined,
      undefined,
      on ? 1.3 : SKLO
    );
    bx(g, x * 0.35, 0.34, 0.06, 0.02, 0.16, 0.02, MOSAZ, { e: LESK });
  }
  BB(g, 0, 0.86, 0.2, 0.92, 0.08, 0.5, B, 0.012);
  for (const x of [-0.4, 0.4]) vl(g, x, 0.43, 0.38, 'y', 0.032, 0.86, '#c4bfae', { seg: 7 });
  bx(g, 0, 0.83, 0.2, 0.24, 0.03, 0.12, on ? TEPLO : '#a5a89f', { e: on ? 2 : 0 });
  g.pop();
  // patro: betonový kvádr přes půdorys, svislá žebra a okna mezi nimi
  const p0 = 1.02,
    p1 = 2.32;
  BB(g, 0, p0, -0.1, 2.72, p1 - p0, 2.56, B, 0.02);
  strana(g, 0, 1.18, g => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const x = lp(-1.24, 1.24, (i + 0.5) / n),
        tma = (i * 7 + Math.floor(s)) % 5 == 0;
      for (const [a, b] of [
        [1.2, 1.62],
        [1.76, 2.18]
      ]) {
        const c = tma && a < 1.5 ? '#2a3338' : sklo(i + a * 10);
        q4(
          g,
          [x - 0.115, a, 0.004],
          [x + 0.115, a, 0.004],
          [x + 0.115, b, 0.004],
          [x - 0.115, b, 0.004],
          dk(c, 0.72),
          dk(c, 0.72),
          c,
          c,
          tma && a < 1.5 ? SKLO : on ? 1.7 : SKLO
        );
        ln(g, [x, a, 0.008], [x, b, 0.008], 0.018, [0, 0, 1], '#3d4440');
      }
      // v jednom okně stojí někdo v plášti
      if (on && i == 5) {
        q4(g, [x - 0.045, 1.76, 0.007], [x + 0.045, 1.76, 0.007], [x + 0.035, 1.96, 0.007], [x - 0.035, 1.96, 0.007], '#3a2e24');
        g.push().t(x, 2.0, 0.008);
        disc(g, 0.032, '#33281f', { seg: 7 });
        g.pop();
      }
    }
    for (let i = 0; i <= n; i++) bx(g, lp(-1.27, 1.27, i / n), 1.08, 0.02, 0.06, 1.18, 0.09, '#b8b3a2', { j: 0.03 });
  });
  // pravý bok: mozaika s atomem
  strana(g, 1, 1.361, g => {
    g.push().t(0.1, 0, 0);
    const n = 20,
      m = 10,
      W2 = 2.2,
      a0 = 1.12,
      a1 = 2.22;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < m; k++) {
        const x = lp(-1, 1, (i + 0.5) / n),
          y = lp(-1, 1, (k + 0.5) / m),
          R = Math.hypot(x * 2, y),
          paprsek = Math.sin(Math.atan2(y, x * 2) * 8) > 0.35,
          c: Cl =
            R < 0.24
              ? '#e2b23c'
              : R < 0.36
                ? '#a83420'
                : paprsek && R > 0.5
                  ? '#c4642c'
                  : Math.abs(R - 1.15) < 0.12
                    ? '#d8cfae'
                    : nz(i * 0.7 + s, k * 0.7) > 0.5
                      ? '#2d6a72'
                      : '#235660',
          A = lp(-W2 / 2, W2 / 2, i / n) + 0.006,
          D = lp(-W2 / 2, W2 / 2, (i + 1) / n) - 0.006,
          E = lp(a0, a1, k / m) + 0.006,
          F = lp(a0, a1, (k + 1) / m) - 0.006;
        q4(g, [A, E, 0.004], [D, E, 0.004], [D, F, 0.004], [A, F, 0.004], dk(c, r.f(0.82, 1.16)), undefined, undefined, undefined, -0.35);
      }
    // dráhy elektronů
    for (const a of [0.0, PI / 3, -PI / 3]) {
      const P: V3[] = [];
      for (let i = 0; i <= 18; i++) {
        const t = (i / 18) * TAU,
          x = Math.cos(t) * 0.5,
          y = Math.sin(t) * 0.17;
        P.push([x * Math.cos(a) - y * Math.sin(a), 1.67 + x * Math.sin(a) + y * Math.cos(a), 0.02]);
      }
      pipe(g, P, 0.014, '#e6dcb8', { seg: 4 });
    }
    g.pop();
  });
  // střecha: atika, výtahová nástavba, ventilace
  suse(g, () => bx(g, 0, p1, -0.1, 2.6, 0.02, 2.44, '#5d5a50'));
  for (const [x, z, w, d] of [
    [0, 1.14, 2.76, 0.1],
    [0, -1.34, 2.76, 0.1],
    [1.33, -0.1, 0.1, 2.4],
    [-1.33, -0.1, 0.1, 2.4]
  ])
    bx(g, x, p1, z, w, 0.14, d, '#b3ae9d');
  // hvězdářská kupole s otevřenou štěrbinou
  g.push().t(-0.6, p1, -0.5);
  rot(
    g,
    [
      [0.7, 0],
      [0.7, 0.34],
      [0.74, 0.36],
      [0.74, 0.42]
    ],
    B,
    { seg: 20 }
  );
  const kup = (a: number, v: number): V3 => {
    const t = (v * PI) / 2;
    return [Math.cos(a) * Math.cos(t) * 0.72, 0.42 + Math.sin(t) * 0.72, Math.sin(a) * Math.cos(t) * 0.72];
  };
  const st = PI * 0.27;
  for (let i = 0; i < 24; i++)
    for (let k = 0; k < 6; k++) {
      const a = (i / 24) * TAU,
        b = ((i + 1) / 24) * TAU,
        m = (a + b) / 2,
        ot = Math.abs(((m - st + PI * 3) % TAU) - PI) < 0.15 && k < 5,
        c = dk('#c9ccc6', (0.84 + 0.2 * nz(i * 0.8 + s, k)) * (i % 4 ? 1 : 0.9));
      if (ot) continue;
      q4(g, kup(b, k / 6), kup(a, k / 6), kup(a, (k + 1) / 6), kup(b, (k + 1) / 6), c, c, c, c, KOV);
    }
  // uvnitř teplo a dalekohled
  g.push().t(0, 0.42, 0);
  disc(g.rx(-PI / 2), 0.66, on ? dk('#ff9a40', 0.3) : '#1a1917', { seg: 14, e: on ? 1.1 : 0 });
  g.pop();
  tyc(g, [0, 0.5, 0, Math.cos(st) * 0.62, 1.0, Math.sin(st) * 0.62], [0.13, 0.11], '#3a3f44', { seg: 9, cap: true });
  tyc(g, [Math.cos(st) * 0.56, 0.95, Math.sin(st) * 0.56, Math.cos(st) * 0.74, 1.095, Math.sin(st) * 0.74], [0.135, 0.135], MOSAZ, {
    seg: 9,
    cap: true
  });
  g.pop();
  // podstavec antény; talíř je pohyblivý díl
  BB(g, 0.72, p1, 0.42, 0.62, 0.24, 0.62, B2, 0.015);
  rot(
    g.push().t(0.72, p1 + 0.24, 0.42),
    [
      [0.22, 0],
      [0.13, 0.4],
      [0.13, 0.52]
    ],
    worn('#6f7f86', 0.2, { s: s + 8 }),
    { seg: 9 }
  );
  g.pop();
  // větráky a potrubí vzadu vpravo
  for (const [x, z] of [
    [0.5, -0.82],
    [1.0, -0.82]
  ]) {
    vl(g, x, p1 + 0.17, z, 'y', 0.16, 0.34, '#8d9290', { seg: 9, cap: '#3a3c3a' });
    rot(
      g.push().t(x, p1 + 0.4, z),
      [
        [0.22, 0],
        [0.0, 0.1]
      ],
      '#a5a89f',
      { seg: 9 }
    );
    g.pop();
  }
  tyc(g, [0.5, p1 + 0.08, -0.5, 1.12, p1 + 0.08, -0.5, 1.12, p1 + 0.08, 0.0], 0.045, '#8a8f8c', { seg: 6 });
  // neonový nápis nad průčelím
  g.push().t(-0.62, p1 + 0.16, 1.12);
  for (const y of [0.04, 0.42]) ln(g, [-0.62, y, -0.03], [0.62, y, -0.03], 0.026, [0, 0, 1], '#55534c');
  for (const x of [-0.55, 0, 0.55]) tyc(g, [x, -0.04, -0.04, x, 0.46, -0.04, x, 0.0, -0.3], 0.014, '#55534c', { seg: 3 });
  txt(g, 'НИИ', 0.44, on ? dk('#ff5a34', 0.12) : '#a85a44', { t: 0.085, e: on ? 9 : 0 });
  g.pop();
  // stožárek s červeným světlem
  tyc(g, [-1.2, p1, -1.2, -1.2, p1 + 1.6, -1.2], 0.02, '#c4bfae', { seg: 4 });
  for (const y of [0.7, 1.0, 1.3]) tyc(g, [-1.38, p1 + y, -1.2, -1.02, p1 + y, -1.2], 0.01, '#c4bfae', { seg: 3 });
  bx(g, -1.2, p1 + 1.58, -1.2, 0.07, 0.09, 0.07, on ? RUDE : '#6b2a20', { e: on ? 3 : 0, ao: 0 });
  // lavička a keř v bedně před vchodem
  g.push().t(0.62, y0, 1.22);
  bx(g, 0, 0.18, 0, 0.62, 0.04, 0.2, '#a5703e');
  for (const x of [-0.24, 0.24]) bx(g, x, 0, 0, 0.06, 0.18, 0.18, '#8f8b7d');
  g.pop();
  bx(g, 1.2, y0, 1.22, 0.3, 0.2, 0.3, '#8f8b7d');
  blob(g.push().t(1.2, y0 + 0.36, 1.22), 0.17, 0.2, 0.17, p => dk('#4d5a34', 0.7 + 0.5 * nz(p[0] * 14, p[1] * 14, p[2] * 14)), {
    seg: 8,
    n: 5,
    amp: 0.35,
    s
  });
  g.pop();
};
/** Talíř antény, míří šikmo k obloze. */
const ustavDil = (g: GB) => {
  bx(g, 0, -0.06, 0, 0.2, 0.16, 0.2, '#5f6f76');
  for (const x of [-0.13, 0.13]) bx(g, x, 0.04, 0, 0.05, 0.34, 0.12, '#6f7f86');
  g.push().t(0, 0.34, 0).rx(0.86);
  const P: V2[] = [];
  for (let i = 0; i <= 5; i++) {
    const R = 0.66 * (i / 5);
    P.push([R, R * R * 0.62]);
  }
  // miska zevnitř i zvenčí
  const n = 20;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 5; k++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        q = (t: number, j: number, d = 0): V3 => [Math.cos(t) * P[j][0], P[j][1] - d, Math.sin(t) * P[j][0]],
        c = dk('#dcdcd2', i % 5 ? 1 : 0.86);
      q4(g, q(b, k), q(a, k), q(a, k + 1), q(b, k + 1), c, c, c, c, KOV);
      q4(g, q(a, k, 0.015), q(b, k, 0.015), q(b, k + 1, 0.015), q(a, k + 1, 0.015), '#7f8a8c');
    }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    tyc(g, [Math.cos(a) * 0.5, 0.17, Math.sin(a) * 0.5, 0, 0.56, 0], 0.012, '#a8321c', { seg: 4 });
  }
  vl(g, 0, 0.56, 0, 'y', 0.05, 0.12, '#a8321c', { seg: 7, vik: 2 });
  vl(g, 0, -0.08, 0, 'y', 0.14, 0.16, '#55656c', { seg: 9, vik: 2 });
  g.pop();
};
/** Rozhlas: sloup se čtyřmi trychtýři, skříňkou a plakátem. */
const rozhlas: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40);
  BB(g, 0, 0, 0, 0.62, 0.16, 0.62, p => dk('#8b877b', 0.8 + 0.4 * nz(p[0] * 5 + s, p[2] * 5)), 0.03);
  bx(g, 0.02, 0.1, 0, 0.2, 0.7, 0.2, '#77736a');
  kmen(g, [0, 0.1, 0], [0, 4.7, 0], 0.085, '#6b523a', { seg: 8, R1: 0.062, konec: '#4a3a2a' });
  for (const y of [0.42, 0.62]) vl(g, 0, y, 0, 'y', 0.12, 0.035, '#8d8b83', { seg: 9 });
  // stupačky
  for (let i = 0; i < 9; i++) tyc(g, [0, 1.9 + i * 0.24, 0, i % 2 ? 0.17 : -0.17, 1.9 + i * 0.24, 0.02], 0.012, '#8d8b83', { seg: 3 });
  // skříňka s měřidlem
  BB(g, 0, 1.12, 0.14, 0.34, 0.5, 0.17, worn('#5f7a6c', 0.22, { s: s + 3 }), 0.014);
  budik(g, -0.07, 1.46, 0.23, 0.062, 1.1, on ? 1.4 : 0);
  kontrolka(g, 0.08, 1.44, 0.228, on, RUDE, 0.05, '#4a2a22');
  bx(g, 0.08, 1.24, 0.228, 0.05, 0.12, 0.03, '#2d2b28');
  bx(g, -0.07, 1.22, 0.226, 0.12, 0.14, 0.01, '#c9b26a');
  tyc(g, [0.1, 1.62, 0.12, 0.1, 1.9, 0.09, 0.08, 4.1, 0.07], 0.014, '#1f1d1b', { seg: 4 });
  // plakát
  g.push().t(0, 0.86, 0.105);
  suse(g, () => {
    q4(g, [-0.13, 0, 0], [0.13, 0, 0], [0.13, 0.24, 0], [-0.13, 0.24, 0], '#c9402a', '#c9402a', '#d9593c', '#d9593c');
    ln(g, [-0.08, 0.16, 0.002], [0.08, 0.16, 0.002], 0.03, [0, 0, 1], '#efe0b0');
    ln(g, [-0.05, 0.08, 0.002], [0.06, 0.08, 0.002], 0.02, [0, 0, 1], '#efe0b0');
  });
  g.pop();
  // čtyři trychtýře ve dvou patrech
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2,
      y = i % 2 ? 3.86 : 4.3;
    g.push().t(0, y, 0).ry(a);
    tyc(g, [0, 0, 0, 0, 0.03, 0.16], 0.022, '#55534c', { seg: 4 });
    bx(g, 0, -0.07, 0.14, 0.12, 0.14, 0.12, '#4a5a52');
    g.t(0, 0, 0.18).rx(PI / 2 + 0.12);
    const C = worn(i % 2 ? '#a9b0a4' : '#b8bdb0', 0.2, { s: s + i });
    rot(
      g,
      [
        [0.045, 0],
        [0.06, 0.12],
        [0.11, 0.26],
        [0.21, 0.4],
        [0.29, 0.46]
      ],
      C,
      { seg: 14 }
    );
    // vnitřek trychtýře a ozvučná špička
    const n = 14;
    for (let k = 0; k < n; k++) {
      const p = (k / n) * TAU,
        q = ((k + 1) / n) * TAU,
        V = (t: number, R: number, h: number): V3 => [Math.cos(t) * R, h, Math.sin(t) * R];
      q4(g, V(q, 0.05, 0.2), V(p, 0.05, 0.2), V(p, 0.285, 0.455), V(q, 0.285, 0.455), '#2c2f2b', '#2c2f2b', '#8f958a', '#8f958a');
    }
    vl(g, 0, 0.26, 0, 'y', 0.05, 0.2, on ? '#c23a24' : '#7a3a2c', { seg: 7, R1: 0.02 });
    g.pop();
  }
  // červené světlo na špici
  bx(g, 0, 4.7, 0, 0.09, 0.1, 0.09, on ? RUDE : '#6b2a20', { e: on ? 3.2 : 0, ao: 0 });
  rot(
    g.push().t(0, 4.8, 0),
    [
      [0.1, 0],
      [0, 0.06]
    ],
    '#45433e',
    { seg: 8 }
  );
  g.pop();
};

// ═════════════ vozovna ═════════════
/** Vozovna: cihlová garáž se dvěma vraty, nabíječka na boku, uvnitř vozík. */
const vozovna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    h = 1.62,
    zf = 0.42,
    zb = -0.92;
  suse(g, () => deska(g, 2.94, 1.94, 0.06, p => dk('#726d61', 0.8 + 0.4 * nz(p[0] * 2.4 + s, p[2] * 2.4)), 6));
  // žluté pruhy výjezdu
  suse(g, () => {
    for (const x of [-1.36, -0.03, 1.3]) ln(g, [x, 0.064, zf + 0.04], [x, 0.064, 0.95], 0.05, [0, 1, 0], '#d0a238');
    for (let i = 0; i < 7; i++) ln(g, [-1.3 + i * 0.4, 0.063, 0.88], [-1.14 + i * 0.4, 0.063, 0.94], 0.06, [0, 1, 0], i % 2 ? '#d0a238' : '#2d2b28');
  });
  // zdi: záda, boky, sloupky průčelí
  const cihla = { pal: ['#8a4a34', '#9a5a3e', '#7a402c', '#a5663f'] as Cl[] };
  g.push().t(0, 0.06, zb).ry(PI);
  zdivo(g, 2.8, h, 9, 13, cihla);
  g.pop();
  g.push().t(0, 0.06, zb + 0.09);
  zdivo(g, 2.8, h, 9, 13, { pal: ['#5a3a2c', '#64402f', '#523428'] });
  g.pop();
  for (const q of [-1, 1]) {
    g.push()
      .t(q * 1.4, 0.06, (zf + zb) / 2)
      .ry((q * PI) / 2);
    zdivo(g, zf - zb, h, 5, 13, cihla);
    g.pop();
    g.push()
      .t(q * 1.3, 0.06, (zf + zb) / 2)
      .ry((-q * PI) / 2);
    zdivo(g, zf - zb, h, 5, 13, { pal: ['#5a3a2c', '#64402f', '#523428'] });
    g.pop();
  }
  for (const x of [-1.35, 0, 1.35]) BB(g, x, 0.06, zf, 0.16, h, 0.18, worn('#a39e8e', 0.18, { s: s + x }), 0.015);
  BB(g, 0, 1.36, zf, 2.86, 0.34, 0.2, worn('#a39e8e', 0.18, { s: s + 6 }), 0.015);
  // vrata: vytažená rolovací, vlevo výš, vpravo níž
  [-0.675, 0.675].forEach((x, i) => {
    const y = i ? 1.02 : 1.16,
      n = i ? 6 : 4;
    for (let k = 0; k < n; k++) bx(g, x, y + ((1.38 - y) * k) / n, zf - 0.02, 1.16, (1.38 - y) / n - 0.008, 0.05, dk('#5f8a86', r.f(0.86, 1.1)));
    bx(g, x, y - 0.05, zf - 0.02, 1.18, 0.05, 0.07, '#d0a238');
    // tma, nebo teplo uvnitř
    q4(
      g,
      [x - 0.58, 0.07, zb + 0.11],
      [x + 0.58, 0.07, zb + 0.11],
      [x + 0.58, 1.4, zb + 0.11],
      [x - 0.58, 1.4, zb + 0.11],
      on ? dk('#c8823c', 0.24) : '#1c1815',
      undefined,
      undefined,
      undefined,
      on ? 0.5 : 0
    );
    lampa(g, x, 1.2, -0.12, 0.13, '#3d5a44', on);
  });
  // vevnitř regál se zásobami a připravený vozík
  for (const y of [0.42, 0.78]) bx(g, 0.72, y, -0.72, 1.0, 0.04, 0.26, '#8a6c48');
  suse(g, () => {
    for (let i = 0; i < 5; i++)
      bx(g, 0.34 + i * 0.19, i % 2 ? 0.46 : 0.82, -0.72, 0.15, 0.17, 0.2, r.pick(['#a5835a', '#5f8aa5', '#a8452e', '#7a8a5a']));
  });
  g.push().t(-0.7, 0.05, -0.12);
  kresliVozik(g);
  g.pop();
  // střecha: vlnitý plech se spádem dozadu, komínek
  g.push()
    .t(0, 0.06 + h + 0.1, (zf + zb) / 2 + 0.05)
    .rx(-0.09);
  patch(
    g,
    26,
    2,
    (u, v) => [lp(-1.5, 1.5, u), Math.round(u * 26) % 2 ? 0.032 : 0, lp(0.84, -0.8, v)],
    (p, u) => worn(Math.floor(u * 5.99) == 3 ? '#8c8a80' : '#8d4a36', 0.3, { s })(p),
    { flat: true }
  );
  bx(g, 0, -0.08, 0.8, 3.0, 0.08, 0.05, '#4a3a2a');
  for (const x of [-1.47, 1.47]) bx(g, x, -0.08, 0.02, 0.05, 0.08, 1.6, '#4a3a2a');
  g.pop();
  vl(g, 1.02, 2.05, -0.62, 'y', 0.07, 0.5, '#77736a', { seg: 8 });
  rot(
    g.push().t(1.02, 2.32, -0.62),
    [
      [0.13, 0],
      [0, 0.1]
    ],
    '#5d5a52',
    { seg: 8 }
  );
  g.pop();
  // nápis nad vraty
  g.push().t(0, 1.94, zf + 0.14);
  BB(g, 0, -0.04, -0.06, 1.42, 0.42, 0.05, '#2e4a50', 0.012);
  txt(g, 'ДЕПО', 0.28, on ? dk('#ffc24a', 0.14) : '#c9b888', { t: 0.058, e: on ? 7 : 0, gap: 2 });
  g.pop();
  // nabíječka na pravém boku s kabelem
  g.push()
    .t(1.405, 0, -0.2)
    .ry(PI / 2);
  BB(g, 0, 0.4, 0.05, 0.44, 0.62, 0.1, worn('#b9a34a', 0.2, { s: s + 9 }), 0.012);
  budik(g, -0.1, 0.86, 0.104, 0.07, 0.9, on ? 1.4 : 0);
  budik(g, 0.1, 0.86, 0.104, 0.07, 2.2, on ? 1.4 : 0);
  for (let i = 0; i < 3; i++) kontrolka(g, -0.12 + i * 0.12, 0.62, 0.105, on && i != 1, ZELENE, 0.05);
  hadice(g, [-0.1, 0.42, 0.08, -0.2, 0.14, 0.12, 0.1, 0.1, 0.16, 0.26, 0.34, 0.1, 0.2, 0.42, 0.07], 12, 0.022, '#1f1d1b', { seg: 5 });
  g.pop();
  // náhradní kola a kanystr u sloupku
  g.push().t(1.16, 0.06, 0.74);
  for (let i = 0; i < 3; i++) vl(g, r.f(-0.02, 0.02), 0.045 + i * 0.085, r.f(-0.02, 0.02), 'y', 0.13, 0.08, '#2a2826', { seg: 11, cap: '#4a4640' });
  g.pop();
  BB(g, -1.18, 0.06, 0.72, 0.2, 0.28, 0.12, '#a8321c', 0.015);
  bx(g, -1.18, 0.34, 0.72, 0.1, 0.03, 0.03, '#7a2418');
};
/** Vozík: plošina na čtyřech kolečkách, nabíječka vzadu, vpředu světlo. Míří k −Z. */
export function kresliVozik(g: GB) {
  for (const x of [-0.2, 0.2])
    for (const z of [-0.2, 0.2]) {
      vl(g, x, 0.085, z, 'x', 0.085, 0.07, '#262422', { seg: 10, vik: 2, cap: '#8d8b83' });
    }
  BB(g, 0, 0.13, 0, 0.46, 0.09, 0.66, '#c8862c', 0.014);
  bx(g, 0, 0.22, -0.03, 0.42, 0.025, 0.5, '#8a6c48');
  // ohrádka
  for (const x of [-0.2, 0.2]) tyc(g, [x, 0.22, -0.26, x, 0.36, -0.26, x, 0.36, 0.2, x, 0.22, 0.2], 0.014, '#55534c', { seg: 4 });
  // baterie a madlo vzadu
  BB(g, 0, 0.2, 0.27, 0.36, 0.2, 0.12, '#3d5a44', 0.012);
  tyc(g, [-0.16, 0.36, 0.3, -0.16, 0.6, 0.36, 0.16, 0.6, 0.36, 0.16, 0.36, 0.3], 0.016, '#c4bfae', { seg: 5 });
  // výstražné pruhy a světla
  for (let i = 0; i < 4; i++) ln(g, [-0.18 + i * 0.12, 0.135, -0.333], [-0.12 + i * 0.12, 0.215, -0.333], 0.045, [0, 0, -1], '#2d2b28');
  for (const x of [-0.15, 0.15]) bx(g, x, 0.23, -0.31, 0.06, 0.05, 0.05, dk('#ffd890', 0.5), { e: 2.4, ao: 0 });
  bx(g, 0, 0.4, 0.27, 0.05, 0.05, 0.05, dk('#ff5a30', 0.5), { e: 2.4, ao: 0 });
}

// ═════════════ velký proud ═════════════
/** Turbogenerátor: vlevo kotel s komínem, uprostřed turbína, vpravo alternátor a pult. */
const turbo: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    osa = 0.98,
    zt = 0.32,
    T = worn('#4f7a68', 0.18, { s, dirt: 0.2 }),
    T2 = worn('#3f6456', 0.2, { s: s + 4, dirt: 0.22 }),
    A = worn('#7d8f98', 0.18, { s: s + 8, dirt: 0.2 });
  suse(g, () => deska(g, 2.94, 1.94, 0.1, p => dk('#6d685d', 0.8 + 0.4 * nz(p[0] * 2.4 + s, p[2] * 2.4)), 7));
  suse(g, () => {
    ln(g, [-0.5, 0.104, 0.92], [1.42, 0.104, 0.92], 0.05, [0, 1, 0], '#d0a238');
    ln(g, [1.42, 0.104, 0.92], [1.42, 0.104, -0.9], 0.05, [0, 1, 0], '#d0a238');
  });
  // ——— kotel ———
  g.push().t(-1.02, 0.1, -0.12);
  BB(g, 0, 0, 0.0, 0.8, 0.5, 1.2, worn('#5e4238', 0.2, { s: s + 2 }), 0.02);
  rot(
    g.push().t(0, 0.5, -0.02),
    [
      [0.42, 0],
      [0.42, 1.24],
      [0.3, 1.44],
      [0.14, 1.52]
    ],
    worn('#57544c', 0.3, { s: s + 6 }),
    { seg: 16 }
  );
  for (const y of [0.16, 0.6, 1.06]) {
    rot(
      g.push().t(0, y, 0),
      [
        [0.42, -0.03],
        [0.445, -0.02],
        [0.445, 0.02],
        [0.42, 0.03]
      ],
      '#77736a',
      { seg: 16 }
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.at(Math.cos(a) * 0.45, -0.016, Math.sin(a) * 0.45, g => g.box(0.03, 0.032, 0.03, '#97928a', { ao: 0 }));
    }
    g.pop();
  }
  g.pop();
  // topeniště s dvířky
  g.push().t(0, 0.06, 0.605);
  BB(g, 0, 0, 0, 0.5, 0.4, 0.05, '#33302c', 0.01);
  q4(
    g,
    [-0.17, 0.08, 0.052],
    [0.17, 0.08, 0.052],
    [0.17, 0.31, 0.052],
    [-0.17, 0.31, 0.052],
    on ? ZAR : '#1a1715',
    undefined,
    undefined,
    undefined,
    on ? 2.6 : 0
  );
  for (let i = 0; i < 5; i++) ln(g, [-0.14 + i * 0.07, 0.08, 0.06], [-0.14 + i * 0.07, 0.31, 0.06], 0.02, [0, 0, 1], '#2b2824');
  bx(g, 0.22, 0.16, 0.05, 0.03, 0.08, 0.04, MOSAZ);
  g.pop();
  // žebřík a vodoznak
  g.push().t(0.3, 0.5, 0.34);
  tyc(g, [0, 0.1, 0, 0, 0.9, 0], 0.024, on ? '#bfe0e0' : '#7f9a9a', { seg: 6 });
  for (const y of [0.1, 0.9]) vl(g, -0.03, y, -0.02, 'z', 0.036, 0.12, MOSAZ, { seg: 7, vik: 2 });
  g.pop();
  g.pop();
  // komín
  rot(
    g.push().t(-1.12, 1.9, -0.58),
    [
      [0.17, -1.8],
      [0.17, 0.0],
      [0.15, 0.96],
      [0.19, 1.0],
      [0.19, 1.12],
      [0.12, 1.12]
    ],
    p => mx(worn('#6b5a4c', 0.3, { s })(p), '#1c1917', sst(0.4, 1.1, p[1])),
    { seg: 11 }
  );
  for (const y of [-0.6, 0.3])
    (rot(
      g.push().t(0, y, 0),
      [
        [0.17, -0.025],
        [0.2, 0],
        [0.17, 0.025]
      ],
      '#8d8b83',
      { seg: 11 }
    ),
      g.pop());
  g.pop();
  // ——— parní potrubí ve stříbrné izolaci ———
  const IZ = worn('#b9bcb6', 0.12, { s: s + 12, dirt: 0.16 });
  hadice(g, [-1.02, 2.04, -0.14, -1.02, 2.36, -0.14, -0.72, 2.48, 0.0, -0.44, 2.3, 0.2, -0.36, 1.9, 0.3, -0.36, 1.5, 0.32], 16, 0.095, IZ, {
    seg: 9
  });
  for (const [x, y, z] of [
    [-1.02, 2.12, -0.14],
    [-0.36, 1.62, 0.32]
  ])
    (rot(
      g.push().t(x, y, z),
      [
        [0.09, -0.03],
        [0.14, -0.03],
        [0.14, 0.03],
        [0.09, 0.03]
      ],
      '#77736a',
      { seg: 9 }
    ),
      g.pop());
  // hlavní ventil
  g.push().t(-0.52, 2.46, 0.14).rx(-0.5);
  vl(g, 0, 0.1, 0.02, 'y', 0.05, 0.18, MOSAZ, { seg: 7 });
  g.t(0, 0.2, 0.02).rx(-PI / 2);
  kolecko(g, 0.15, '#c23a24', 11, 3);
  g.pop();
  // ——— turbína: malý, střední a velký stupeň s přírubami ———
  for (const [x, w, d] of [
    [-0.36, 0.5, 0.62],
    [0.95, 0.72, 0.62]
  ])
    BB(g, x, 0.1, zt, w, 0.42, d, worn('#77736a', 0.16, { s: s + x }), 0.02);
  const valce: [number, number, number, number][] = [
    [-0.66, -0.52, 0.2, 0.26],
    [-0.52, -0.34, 0.34, 0.36],
    [-0.34, -0.1, 0.44, 0.5]
  ];
  for (const [a, b, R0, R1] of valce) vl(g, (a + b) / 2, osa, zt, 'x', R0, b - a, '#4f7a68', { seg: 18, R1, vik: 2, cap: '#3f6456', j: 0.05 });
  for (const [x, R] of [
    [-0.52, 0.36],
    [-0.34, 0.48],
    [-0.1, 0.54]
  ]) {
    vl(g, x, osa, zt, 'x', R, 0.045, '#8a9a8c', { seg: 18, vik: 2, cap: '#6f8478' });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.at(x, osa + Math.sin(a) * (R - 0.03), zt + Math.cos(a) * (R - 0.03), g => g.box(0.075, 0.03, 0.03, '#c4c0b3', { ao: 0 }));
    }
  }
  // dělicí rovina skříně
  for (const q of [-1, 1]) BB(g, -0.32, osa - 0.03, zt + q * 0.47, 0.44, 0.06, 0.1, T2, 0.01);
  vl(g, -0.76, osa, zt, 'x', 0.09, 0.22, '#c4c0b3', { seg: 9, vik: 2 });
  // regulátor otáček: dvě mosazné koule
  g.push().t(-0.78, osa + 0.16, zt);
  tyc(g, [0, -0.1, 0, 0, 0.3, 0], 0.016, '#c4c0b3', { seg: 5 });
  for (const q of [-1, 1]) {
    tyc(g, [0, 0.28, 0, q * 0.11, 0.12, 0], 0.01, '#c4c0b3', { seg: 3 });
    g.at(q * 0.12, 0.05, 0, g => void g.sph(0.045, MOSAZ, { seg: 8, ao: 0, e: LESK }));
  }
  g.pop();
  // ——— alternátor s chladicími žebry ———
  vl(g, 0.86, osa, zt, 'x', 0.45, 0.86, '#7d8f98', { seg: 20, vik: 2, cap: '#5f7078', j: 0.04 });
  for (let i = 0; i < 7; i++) vl(g, 0.5 + i * 0.12, osa, zt, 'x', 0.49, 0.035, '#93a5ad', { seg: 20, vik: 2, cap: '#6d7f88' });
  for (const q of [-1, 1]) BB(g, 0.86, 0.5, zt + q * 0.36, 0.86, 0.1, 0.16, A, 0.012);
  BB(g, 0.86, osa + 0.42, zt, 0.44, 0.22, 0.34, '#5f7078', 0.02);
  // budič na konci hřídele
  vl(g, 1.36, osa, zt, 'x', 0.2, 0.2, '#b98a34', { seg: 12, vik: 2, cap: '#8a6426' });
  vl(g, 1.45, osa, zt, 'x', 0.05, 0.08, '#c4c0b3', { seg: 7, vik: 2 });
  // vývody: tři izolátory a vodiče vzhůru
  for (let i = 0; i < 3; i++) {
    const x = 0.72 + i * 0.14;
    rot(
      g.push().t(x, osa + 0.64, zt),
      [
        [0.045, 0],
        [0.03, 0.04],
        [0.045, 0.08],
        [0.03, 0.12],
        [0.045, 0.16],
        [0.015, 0.2]
      ],
      '#d8cfb4',
      { seg: 7 }
    );
    g.pop();
    tyc(g, [x, osa + 0.84, zt, x, osa + 1.0, zt - 0.1, x + 0.1, osa + 1.02, -0.62], 0.012, MED, { seg: 4 });
  }
  // ——— rozvodna vzadu: skříně a trafo ———
  BB(g, 0.5, 0.1, -0.66, 0.9, 1.5, 0.42, worn('#6d7f74', 0.2, { s: s + 14 }), 0.015);
  g.push().t(0.5, 0.1, -0.448);
  for (const x of [-0.29, 0, 0.29]) {
    bx(g, x, 0.08, 0, 0.27, 1.34, 0.012, '#7f9186');
    budik(g, x, 1.2, 0.014, 0.075, 0.6 + x * 2, on ? 1.4 : 0);
    kontrolka(g, x - 0.05, 0.96, 0.012, on, ZELENE, 0.04);
    kontrolka(g, x + 0.05, 0.96, 0.012, on && x > 0, RUDE, 0.04, '#4a2a22');
    bx(g, x + 0.08, 0.55, 0.012, 0.03, 0.14, 0.03, '#2d2b28');
  }
  g.pop();
  BB(g, 1.2, 0.1, -0.66, 0.36, 0.7, 0.44, '#54655c', 0.015);
  for (let i = 0; i < 5; i++) bx(g, 1.39, 0.18, -0.82 + i * 0.08, 0.05, 0.54, 0.03, '#445249');
  // ——— pult s měřidly vpředu ———
  g.push().t(1.06, 0.1, 0.78);
  BB(g, 0, 0, 0, 0.62, 0.5, 0.2, '#5f7a6c', 0.015);
  g.push().t(0, 0.5, 0.04).rx(-0.5);
  BB(g, 0, 0, 0, 0.62, 0.24, 0.05, '#7d9488', 0.01);
  for (let i = 0; i < 3; i++) budik(g, -0.19 + i * 0.19, 0.13, 0.055, 0.065, 0.4 + i * 0.7, on ? 1.5 : 0);
  g.pop();
  for (let i = 0; i < 4; i++) kontrolka(g, -0.2 + i * 0.13, 0.36, 0.104, on, i == 3 ? RUDE : ZELENE, 0.036);
  g.pop();
  // zábradlí a hasicí přístroj
  for (const x of [-0.3, 0.12, 0.54]) tyc(g, [x, 0.1, 0.88, x, 0.62, 0.88], 0.018, '#d0a238', { seg: 4 });
  for (const y of [0.36, 0.62]) tyc(g, [-0.3, y, 0.88, 0.54, y, 0.88], 0.016, '#d0a238', { seg: 4 });
  void T;
};
/** Spojka mezi turbínou a alternátorem: ozubené kolo s děrami. */
const turboDil = (g: GB) => {
  vl(g, 0, 0, 0, 'x', 0.075, 0.5, '#c4c0b3', { seg: 8, vik: 0 });
  g.push().ry(PI / 2);
  for (const z of [-0.07, 0.07]) {
    g.push().t(0, 0, z);
    zubate(g, 0.38, 18, 0.07, '#a8452e', { dira: 0.2 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.push().t(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.006);
      disc(g, 0.055, '#2b1c17', { seg: 8 });
      g.pop();
    }
    g.pop();
  }
  g.pop();
};

// ═════════════ ložiska ═════════════
/** Měděná ruda: balvany s malachitem, azuritem a rudými žilami. */
const haldaMed: Draw = (g, r) => {
  const s = r.f(0, 40),
    c = (p: V3) =>
      mx(
        mx('#5a4a3c', '#7a6450', nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)),
        mx('#2f8f6a', '#3fae84', nz(p[0] * 9, p[2] * 9 + s)),
        sst(0.52, 0.66, nz2(p[0] * 2.6 + s + 9, p[1] * 3, p[2] * 2.6)) * 0.85
      ),
    Y = kopa(g, 1.42, 0.66, s, c, { seg: 20, n: 6, rough: 0.26, pow: 1.8 });
  // velké balvany
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r.f(0, 1)) * 1.32,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      k = r.f(0.16, 0.42) * (q > 1.05 ? 0.65 : 1),
      t = r();
    g.push()
      .t(x, Math.max(0, Y(x, z) - k * 0.3), z)
      .ry(r() * TAU)
      .rz(r.f(-0.4, 0.4));
    chunk(
      g,
      k * 1.1,
      k * 0.86,
      k,
      t < 0.34
        ? (p: V3) => mx('#2a7f60', '#58c79a', nz2(p[0] * 9 + i, p[1] * 9, p[2] * 9))
        : t < 0.44
          ? (p: V3) => mx('#1f5a8f', '#3f8fc4', nz2(p[0] * 9 + i, p[1] * 9, p[2] * 9))
          : t < 0.62
            ? (p: V3) => mx('#8a4a26', '#c97a3a', nz2(p[0] * 8 + i, p[1] * 8, p[2] * 8))
            : r.pick(['#6b5a48', '#5d4e40', '#7d6a54']),
      r,
      0.36
    );
    g.pop();
  }
  // ryzí měď a krystaly, co se zalesknou
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU,
      q = r.f(0.15, 1.1),
      x = Math.cos(a) * q,
      z = Math.sin(a) * q;
    g.push()
      .t(x, Y(x, z) + 0.05, z)
      .ry(r() * TAU)
      .rz(r.f(-0.6, 0.6));
    if (i % 2) {
      const c = i % 4 == 1 ? '#4fd0a0' : '#4f9fd8',
        h = r.f(0.14, 0.26);
      for (let k = 0; k < 3; k++) {
        g.push()
          .t(k * 0.05 - 0.05, 0, (k % 2) * 0.05)
          .rz((k - 1) * -0.35);
        g.lathe(
          [
            [0.036, 0],
            [0.036, h * 0.7],
            [0, h]
          ],
          c,
          { seg: 5, ao: 0.3, e: LESK },
          false
        );
        g.pop();
      }
    } else chunk(g, 0.17, 0.08, 0.13, '#d98a4a', r, 0.4);
    g.pop();
  }
  // krumpáč zapíchnutý do hromady
  g.push()
    .t(0.66, Y(0.66, 0.7) - 0.02, 0.7)
    .rz(-0.4)
    .rx(0.15);
  tyc(g, [0, 0, 0, 0, 0.92, 0], 0.022, '#a5835c', { seg: 5, cap: true });
  tyc(g, [-0.3, 0.8, 0, 0, 0.92, 0, 0.3, 0.8, 0], [0.012, 0.034, 0.012], '#77736a', { seg: 5, cap: true });
  g.pop();
};
/** Polom: kmeny přes sebe, vyvrácený pařez, větve a třísky. */
const haldaPolom: Draw = (g, r) => {
  const s = r.f(0, 40),
    Y = kopa(g, 1.4, 0.26, s, p => mx('#3f3426', '#5d5034', nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)), { seg: 17, n: 4, rough: 0.16, pow: 1.6 }),
    KURA = ['#5f4a36', '#6d5640', '#54402e', '#786048', '#8a8272'],
    trhlina = (x: number, y: number, z: number, a: number, R: number) => {
      // zlomený konec: světlé třísky
      g.push().t(x, y, z).ry(a);
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * TAU,
          L = r.f(0.1, 0.26);
        tyc(
          g,
          [Math.cos(q) * R * 0.6, Math.sin(q) * R * 0.6, 0, Math.cos(q) * R * 0.72, Math.sin(q) * R * 0.72, L],
          [R * 0.36, 0.006],
          dk('#c99c62', r.f(0.85, 1.15)),
          { seg: 4 }
        );
      }
      g.pop();
    };
  const K: [number, number, number, number, number, number, number][] = [
    // x, z, úhel, délka, poloměr, výška, sklon
    [-0.1, 0.62, 0.12, 2.6, 0.17, 0.16, 0.02],
    [0.2, 0.1, -0.34, 2.5, 0.15, 0.2, 0.06],
    [-0.3, -0.46, 0.4, 2.3, 0.16, 0.2, -0.04],
    [0.36, -0.2, 1.24, 2.4, 0.14, 0.5, 0.1],
    [-0.5, 0.16, -0.95, 2.1, 0.13, 0.56, 0.14],
    [0.1, 0.3, 0.7, 1.9, 0.12, 0.76, -0.16],
    [0.7, 0.66, -0.7, 1.5, 0.1, 0.42, 0.24]
  ];
  for (const [x, z, a, L, R, y, sk] of K) {
    const dx = (Math.cos(a) * L) / 2,
      dz = (Math.sin(a) * L) / 2,
      dy = (Math.sin(sk) * L) / 2,
      c = r.pick(KURA);
    kmen(g, [x - dx, y - dy, z - dz], [x + dx, y + dy, z + dz], R, (r.ch(0.3) ? '#a59c86' : c) as Cl, {
      seg: 8,
      R1: R * 0.78,
      dole: true,
      konec: '#c9a06a'
    });
    trhlina(x + dx, y + dy, z + dz, PI / 2 - a, R * 0.8);
    // pahýly větví
    for (let i = 0; i < 4; i++) {
      const t = r.f(-0.4, 0.42),
        q = r.f(0.4, 2.7),
        px = x + Math.cos(a) * L * t,
        pz = z + Math.sin(a) * L * t,
        py = y + Math.sin(sk) * L * t,
        l = r.f(0.18, 0.42);
      tyc(g, [px, py, pz, px - Math.sin(a) * Math.cos(q) * l, py + Math.sin(q) * l, pz + Math.cos(a) * Math.cos(q) * l], [R * 0.24, 0.012], c, {
        seg: 4
      });
    }
  }
  // vyvrácený pařez s kořeny
  g.push().t(-0.86, 0.36, -0.72).ry(0.7).rz(1.1);
  kmen(g, [0, -0.1, 0], [0, 0.5, 0], 0.2, '#5f4a36', { seg: 8, R1: 0.16, konec: '#c9a06a' });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + r.f(-0.2, 0.2),
      l = r.f(0.36, 0.62);
    hadice(
      g,
      [
        0,
        -0.06,
        0,
        Math.cos(a) * l * 0.5,
        -0.16 + r.f(-0.05, 0.05),
        Math.sin(a) * l * 0.5,
        Math.cos(a) * l,
        -0.1 + r.f(-0.16, 0.12),
        Math.sin(a) * l
      ],
      4,
      [0.06, 0.05, 0.03, 0.018, 0.006],
      dk('#6d5640', r.f(0.8, 1.15)),
      { seg: 4 }
    );
  }
  g.push().t(0, -0.18, 0);
  blob(g, 0.34, 0.14, 0.34, p => dk('#3f3020', 0.7 + 0.6 * nz(p[0] * 9, p[1] * 9, p[2] * 9)), { seg: 9, n: 5, amp: 0.3, s });
  g.pop();
  g.pop();
  // smrkové větve: řady jehličí
  for (let i = 0; i < 13; i++) {
    const a = r() * TAU,
      q = r.f(0.4, 1.24),
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      L = r.f(0.46, 0.8);
    g.push()
      .t(x, Y(x, z) + r.f(0.08, 0.34), z)
      .ry(r() * TAU)
      .rz(r.f(-0.25, 0.25));
    tyc(g, [-L / 2, 0, 0, L / 2, 0.05, 0], [0.018, 0.006], '#5a4632', { seg: 4 });
    const c = r.pick(['#3f5a38', '#4d6a3c', '#36503a', '#7a5a34']);
    for (let k = 0; k < 7; k++) {
      const t = lp(-0.42, 0.46, k / 6) * L,
        w = lp(0.2, 0.07, k / 6);
      for (const e of [-1, 1]) {
        const A: V3 = [t, 0.03, 0],
          B: V3 = [t + 0.09, -0.03, e * w],
          C2: V3 = [t + 0.1, 0.035, 0],
          col = dk(c, r.f(0.8, 1.25));
        t3(g, e > 0 ? A : C2, B, e > 0 ? C2 : A, col, dk(col, 0.7), col);
        t3(g, e > 0 ? C2 : A, B, e > 0 ? A : C2, dk(col, 0.6), dk(col, 0.5), dk(col, 0.6));
      }
    }
    g.pop();
  }
  // sekera v kmeni
  g.push().t(0.5, 0.3, 0.7).rz(0.5).ry(0.4);
  tyc(g, [0, 0, 0, 0.06, 0.62, 0], 0.018, '#a5835c', { seg: 5, cap: true });
  bx(g, 0.07, 0.52, 0, 0.17, 0.09, 0.035, '#9a968a');
  g.pop();
};
/** Hvězdicový motor s vrtulí. */
const hvezdicak = (g: GB) => {
  vl(g, 0, 0, 0, 'z', 0.3, 0.34, '#4a4d4a', { seg: 14, vik: 2, cap: '#5d605c' });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    g.push().rz(a).t(0, 0.28, 0.04);
    BB(g, 0, 0, 0, 0.13, 0.16, 0.2, '#77736a', 0.01);
    for (let k = 0; k < 3; k++) bx(g, 0, 0.03 + k * 0.045, 0, 0.155, 0.016, 0.22, '#97928a');
    g.pop();
  }
  vl(g, 0, 0, 0.24, 'z', 0.1, 0.18, '#a5a196', { seg: 9, vik: 2, cap: '#c4c0b3', R1: 0.05 });
  for (let i = 0; i < 3; i++) {
    g.push()
      .rz((i / 3) * TAU + 0.5)
      .t(0, 0.06, 0.24)
      .ry(0.5);
    ext(
      g,
      [
        [-0.05, 0],
        [0.05, 0],
        [0.07, i == 1 ? 0.3 : 0.52],
        [0.0, i == 1 ? 0.36 : 0.66],
        [-0.05, i == 1 ? 0.28 : 0.54]
      ],
      0.025,
      '#3d3f3d',
      '#55534c'
    );
    bx(g, 0.01, i == 1 ? 0.24 : 0.52, 0, 0.1, 0.08, 0.03, '#d0a238');
    g.pop();
  }
};
/** Kde se po pádu bydlí dál: křídlo je střecha, motor leží na stole a plechy čekají svázané. */
const haldaDilna: Draw = (g, r) => {
  const s = r.f(0, 40),
    AL = worn('#a9adaa', 0.14, { s, dirt: 0.24 }),
    ZE = worn('#5f7a58', 0.2, { s: s + 5, dirt: 0.26 }),
    DR = worn('#7d6243', 0.2, { s: s + 9, dirt: 0.2 });
  kopa(g, 1.4, 0.05, s, p => mx('#5a5040', '#7a6c52', nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)), { seg: 16, n: 3, rough: 0.05, pow: 1.2 });
  // čtyři kůly a na nich křídlo
  for (const [x, z, h] of [
    [-1.12, -0.95, 1.5],
    [1.12, -0.95, 1.42],
    [-1.12, 0.55, 1.78],
    [1.12, 0.55, 1.7]
  ])
    tyc(g, [x, 0, z, x + r.f(-0.04, 0.04), h, z], 0.045, '#6d5640', { seg: 5, cap: true });
  g.push().t(0, 1.68, -0.2).rx(0.18).rz(-0.035);
  pn(g, [-1.42, 0, 0.92], [1.42, 0, 0.7], [1.42, 0.03, -0.72], [-1.42, 0.05, -0.92], 8, 3, ZE, { e: KOV });
  pn(g, [1.42, -0.06, 0.7], [-1.42, -0.08, 0.92], [-1.42, -0.06, -0.92], [1.42, -0.05, -0.72], 8, 3, AL, { e: KOV });
  q4(g, [-1.42, -0.08, 0.92], [1.42, -0.06, 0.7], [1.42, 0, 0.7], [-1.42, 0, 0.92], '#8d938e');
  q4(g, [1.42, -0.06, 0.7], [1.42, -0.05, -0.72], [1.42, 0.03, -0.72], [1.42, 0, 0.7], '#4a4c48');
  q4(g, [-1.42, -0.06, -0.92], [-1.42, -0.08, 0.92], [-1.42, 0, 0.92], [-1.42, 0.05, -0.92], '#4a4c48');
  g.pop();
  // stůl s motorem, pod ním bedna
  BB(g, 0.28, 0.52, -0.42, 1.25, 0.07, 0.72, DR, 0.012);
  for (const x of [-0.24, 0.8]) for (const z of [-0.7, -0.14]) bx(g, x, 0, z, 0.07, 0.52, 0.07, '#5f4a33');
  g.push().t(0.34, 0.92, -0.42).ry(0.35);
  hvezdicak(g);
  g.pop();
  BB(g, 0.55, 0.03, -0.45, 0.5, 0.32, 0.4, worn('#5d6a4e', 0.2, { s: s + 3 }), 0.012);
  // svázané plechy k odvozu
  for (let k = 0; k < 7; k++) {
    g.push()
      .t(-0.74 + r.f(-0.04, 0.04), 0.05 + k * 0.045, -0.3 + r.f(-0.04, 0.04))
      .ry(r.f(-0.08, 0.08));
    bx(g, 0, 0, 0, 0.72, 0.035, 0.95, r.pick(['#a9adaa', '#8d938e', '#5f7a58', '#9aa09c']));
    g.pop();
  }
  for (const z of [-0.55, -0.05]) bx(g, -0.74, 0.04, z, 0.8, 0.34, 0.03, '#8a7a52');
  // kus trupu s okny opřený jako zástěna
  g.push()
    .t(-1.2, 0.1, -0.2)
    .ry(PI / 2)
    .rx(-0.16);
  pn(g, [-0.7, 0, 0], [0.62, 0, 0], [0.56, 0.86, 0], [-0.7, 0.92, 0], 6, 3, AL, { e: KOV });
  pn(g, [0.62, 0, -0.03], [-0.7, 0, -0.03], [-0.7, 0.92, -0.03], [0.56, 0.86, -0.03], 6, 3, '#5d6a58');
  for (const x of [-0.42, 0, 0.36])
    q4(
      g,
      [x - 0.1, 0.48, 0.006],
      [x + 0.1, 0.48, 0.006],
      [x + 0.1, 0.72, 0.006],
      [x - 0.1, 0.72, 0.006],
      '#1d2528',
      undefined,
      undefined,
      undefined,
      SKLO
    );
  g.pop();
  // plechovka s kapkou oleje a nářadí
  vl(g, 0.98, 0.06, 0.42, 'y', 0.13, 0.26, '#7a4a34', { seg: 9, vik: 2, cap: '#26231f' });
  g.push().t(-0.1, 0.6, -0.16).ry(0.5);
  bx(g, 0, 0, 0, 0.32, 0.025, 0.05, '#77736a');
  g.pop();
};
/** Hřbitov letadel: rozlomený trup, ocas, motor a vrtule zapíchnutá do země. */
const haldaLetadla: Draw = (g, r, o) => {
  if ((o as { dil?: boolean }).dil) return haldaDilna(g, r, o);
  const s = r.f(0, 40),
    AL = worn('#a9adaa', 0.14, { s, dirt: 0.24 }),
    ZE = worn('#5f7a58', 0.2, { s: s + 5, dirt: 0.26 }),
    Y = kopa(g, 1.42, 0.22, s, p => mx('#4a4336', '#6b6250', nz2(p[0] * 4 + s, p[1] * 4, p[2] * 4)), { seg: 16, n: 4, rough: 0.12, pow: 1.6 });
  // trup: půlválec s okny, na konci roztržený
  g.push().t(-0.36, 0.42, -0.3).ry(0.32).rz(0.05);
  const R = 0.5,
    L = 1.9,
    n = 18,
    m = 9;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        x0 = lp(-L / 2, L / 2, k / m),
        x1 = lp(-L / 2, L / 2, (k + 1) / m),
        zub = L / 2 - 0.26 * nz(i * 1.3 + s, 3) - (i % 3 ? 0 : 0.14),
        X = (x: number) => Math.min(x, zub),
        P = (t: number, x: number): V3 => [X(x), Math.sin(t) * R, Math.cos(t) * R],
        okno = i == 1 && k % 2 == 1 && k < m - 1,
        pruh = i == 0 || i == n - 1,
        c = okno ? '#1d2528' : pruh ? '#a8321c' : (AL([x0, Math.sin(a), Math.cos(a)]) as C3);
      if (x0 >= zub) continue;
      q4(g, P(a, x0), P(a, x1), P(b, x1), P(b, x0), dk(c, okno ? 1 : r.f(0.94, 1.05)), undefined, undefined, undefined, okno ? SKLO : KOV);
      // vnitřek
      q4(
        g,
        [X(x0), Math.sin(b) * (R - 0.02), Math.cos(b) * (R - 0.02)],
        [X(x1), Math.sin(b) * (R - 0.02), Math.cos(b) * (R - 0.02)],
        [X(x1), Math.sin(a) * (R - 0.02), Math.cos(a) * (R - 0.02)],
        [X(x0), Math.sin(a) * (R - 0.02), Math.cos(a) * (R - 0.02)],
        '#5d6a58'
      );
    }
  // žebra vevnitř a nýtované spáry venku
  for (const x of [-0.6, -0.2, 0.2, 0.56]) {
    const P: V3[] = [];
    for (let i = 0; i <= 18; i++) P.push([x, Math.sin((i / 18) * TAU) * (R + 0.004), Math.cos((i / 18) * TAU) * (R + 0.004)]);
    pipe(g, P, 0.009, '#7d827e', { seg: 3 });
  }
  // zaoblený zadek trupu
  g.push()
    .t(-L / 2, 0, 0)
    .rz(PI / 2);
  rot(
    g,
    [
      [R, 0],
      [R * 0.82, 0.28],
      [R * 0.5, 0.52],
      [R * 0.22, 0.64],
      [0, 0.68]
    ],
    AL,
    { seg: n }
  );
  g.pop();
  // ocasní plocha s číslem
  g.push().t(-L / 2 - 0.02, R - 0.08, 0);
  ext(
    g,
    [
      [-0.5, 0],
      [0.36, 0],
      [-0.1, 0.72],
      [-0.52, 0.76]
    ],
    0.05,
    ZE,
    '#77837a',
    {}
  );
  g.push().t(-0.24, 0.3, 0.03);
  txt(g, String(r.pick([17, 4, 38, 52, 9, 26, 71])), 0.24, '#e6dcb8', { t: 0.045 });
  g.pop();
  bx(g, -0.52, 0.1, 0.02, 0.05, 0.6, 0.055, '#a8321c');
  g.pop();
  g.pop();
  // utržené křídlo opřené o trup
  g.push().t(0.5, 0.3, 0.55).ry(-0.5).rz(0.32).rx(0.18);
  pn(g, [-0.9, 0, 0.32], [0.9, 0, 0.22], [0.9, 0.03, -0.2], [-0.9, 0.05, -0.32], 6, 2, ZE, { e: KOV });
  pn(g, [0.9, -0.05, 0.22], [-0.9, -0.07, 0.32], [-0.9, -0.05, -0.32], [0.9, -0.04, -0.2], 6, 2, AL, { e: KOV });
  q4(g, [-0.9, -0.07, 0.32], [0.9, -0.05, 0.22], [0.9, 0, 0.22], [-0.9, 0, 0.32], '#8d938e');
  q4(g, [0.9, -0.05, 0.22], [0.9, -0.04, -0.2], [0.9, 0.03, -0.2], [0.9, 0, 0.22], '#4a4c48');
  // hvězda na křídle
  const H: V3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - PI / 2,
      q = i % 2 ? 0.07 : 0.17;
    H.push([0.34 + Math.cos(a) * q, 0.052, Math.sin(a) * q + 0.02]);
  }
  for (let i = 0; i < 10; i++) t3(g, [0.34, 0.052, 0.02], H[(i + 1) % 10], H[i], '#a83420', '#a83420', '#c2452c');
  g.pop();
  // motor: hvězdicový válec, vrtule a rozházené plechy
  g.push().t(0.92, 0.34, -0.5).ry(0.9).rz(0.1);
  hvezdicak(g);
  g.pop();
  for (let i = 0; i < 18; i++) {
    const a = r() * TAU,
      q = r.f(0.5, 1.34),
      x = Math.cos(a) * q,
      z = Math.sin(a) * q;
    g.push()
      .t(x, Y(x, z) + 0.01, z)
      .ry(r() * TAU)
      .rz(r.f(-0.3, 0.3));
    chunk(g, r.f(0.14, 0.36), 0.035, r.f(0.1, 0.24), r.pick(['#a9adaa', '#8d938e', '#5f7a58', '#a8321c']), r, 0.4);
    g.pop();
  }
};

// ═════════════ drobnosti dvora ═════════════
/** Hlavice podchodu: betonový portál, pod který pás sjede. Ústí je k −Z, stupeň pásu pozná barva. */
export function kresliHlavici(g: GB, lv: number) {
  const c = ['#8f7f5a', '#b04a30', '#3f74a6'][lv] || '#8f7f5a',
    B = (p: V3) => dk('#8b877b', 0.78 + 0.42 * nz(p[0] * 6 + 3, p[1] * 6, p[2] * 6));
  for (const x of [-0.41, 0.41]) BB(g, x, 0, -0.18, 0.11, 0.62, 0.58, B, 0.014);
  BB(g, 0, 0.6, -0.2, 0.96, 0.12, 0.62, B, 0.016);
  // tma pod obloukem
  q4(g, [-0.355, 0, -0.3], [0.355, 0, -0.3], [0.355, 0.6, -0.3], [-0.355, 0.6, -0.3], '#0d0c0b');
  // výstražné pruhy v barvě pásu
  for (let i = 0; i < 6; i++)
    q4(
      g,
      [-0.47 + i * 0.158, 0.615, 0.112],
      [-0.37 + i * 0.158, 0.615, 0.112],
      [-0.32 + i * 0.158, 0.705, 0.112],
      [-0.42 + i * 0.158, 0.705, 0.112],
      i % 2 ? '#2d2b28' : c
    );
  bx(g, 0, 0.72, -0.2, 0.5, 0.025, 0.34, c);
  // šipka na stříšce ukazuje, kudy to pod zemí pokračuje
  t3(g, [-0.13, 0.75, -0.14], [0.13, 0.75, -0.14], [0, 0.75, -0.34], '#efe0b0');
}
/** Díl potrubí: r[d] = 0 nic, 1 další trubka, 2 stroj. Směry 0 = −Z, 1 = +X, 2 = +Z, 3 = −X. */
export function kresliTrubku(g: GB, r: number[]) {
  const y = 0.17,
    R = 0.115,
    C = worn('#6f8794', 0.24, { s: 4, dirt: 0.24 }),
    n = r.filter(Boolean).length,
    D: V2[] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ];
  r.forEach((q, d) => {
    if (!q) return;
    const [a, b] = D[d];
    tyc(g, [0, y, 0, a * 0.5, y, b * 0.5], R, C, { seg: 9 });
    // příruba na hraně dlaždice; ke stroji větší a mosazná
    vl(
      g,
      a * (q == 2 ? 0.42 : 0.47),
      y,
      b * (q == 2 ? 0.42 : 0.47),
      a ? 'x' : 'z',
      q == 2 ? 0.19 : 0.155,
      q == 2 ? 0.08 : 0.06,
      q == 2 ? '#b98a34' : '#55676f',
      { seg: 10, vik: 2 }
    );
  });
  const rovne = n == 2 && ((r[0] && r[2]) || (r[1] && r[3]));
  if (rovne) {
    // podpěra
    bx(g, 0, 0, 0, r[0] ? 0.34 : 0.09, 0.08, r[0] ? 0.09 : 0.34, '#4d4433');
    return;
  }
  g.at(0, y, 0, g => void g.sph(0.165, '#5f7682', { seg: 10, ao: 0.1 }));
  bx(g, 0, 0, 0, 0.26, 0.05, 0.26, '#4d4433');
  if (n >= 3) {
    vl(g, 0, y + 0.19, 0, 'y', 0.026, 0.12, MOSAZ, { seg: 6 });
    g.push()
      .t(0, y + 0.26, 0)
      .rx(-PI / 2);
    kolecko(g, 0.1, '#c23a24', 9, 2);
    g.pop();
  } else if (n < 2) {
    // slepý konec: zátka a budík
    vl(g, 0, y + 0.17, 0, 'y', 0.05, 0.08, '#b98a34', { seg: 8 });
  }
}

const TELA: Record<K, Draw> = {
  kreslirna,
  ustav,
  rozhlas,
  vozovna,
  turbo,
  halda_med: haldaMed,
  halda_polom: haldaPolom,
  halda_letadla: haldaLetadla
};
/** Statická část stroje; když běží, přidá se svit jeho lamp. */
export const KRESLI3 = Object.fromEntries(
  (Object.keys(STROJE3) as K[]).map(k => [
    k,
    (g: GB, r: Rng, o: { on?: boolean; dil?: boolean }) => {
      const od = g.emi.length;
      TELA[k](g, r, o);
      if (o.on) zapec(g, od, SVETLA[k] ?? []);
    }
  ])
) as unknown as Record<K, Draw>;
export const DILY3: Partial<Record<K, (g: GB) => void>> = { kreslirna: kreslirnaDil, ustav: ustavDil, turbo: turboDil };
void bedynka;

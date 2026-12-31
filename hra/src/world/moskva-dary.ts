// POZOR, PROZRAZUJE: Moskva. Co po hráčových darech na stanicích metra zůstane: každý dar je na svém místě vidět napořád.
// Souřadnice jsou metry stanice, stejné jako v moskva-metro.ts: x podél nástupiště, z od zadní koleje ke hráči.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { C, blob, disc, dk, patch, pipe, q4, t3, type V3 } from './props-street';
import { kv, lano, nos, rot, valec } from './dominanty';

/** Dar, stanice, a co po něm na ní zůstane. Stejnou větu čte plán metra. */
export const DARY_M: { k: string; s: number; t: string }[] = [
  { k: 'deky', s: 0, t: 'tři záplatované deky a polštář' },
  { k: 'knihy', s: 1, t: 'dvě knihy a obrázky z nich' },
  { k: 'mydla', s: 2, t: 'mýdlo a pěna v bazénech' },
  { k: 'loziska', s: 3, t: 'hřídel, která se točí potichu' },
  { k: 'matrjoska', s: 4, t: 'matrjošky na pultu' },
  { k: 'med', s: 5, t: 'čaj s medem' },
  { k: 'satek', s: 6, t: 'loutka v květovaném šátku' },
  { k: 'sluch', s: 9, t: 'elektronky a reproduktor' }
];
/** Co stojí na stanici navíc, když tam dar je: [věc, x, z, otočení]. Místa jsou volná i bez nich. */
export const NAVIC: Record<string, [string, number, number, number?][]> = {
  med: [['kuch_stul', 24, 9]],
  sluch: [
    ['zidle', 24, 9, 2],
    ['zidle', 25, 9, 2]
  ]
};
/** Kdo si k daru přisedne. */
export const NAVIC_SEDI: Record<string, [number, number, number][]> = {
  sluch: [
    [24, 9, 2],
    [25, 9, 2]
  ]
};
/** Světlo, které dar přinesl: [x, y, z, barva, síla, dosah]. */
export const NAVIC_SVETLO: Record<string, [number, number, number, number, number, number]> = {
  sluch: [25.6, 1.9, 7, 0xff9440, 5, 5],
  med: [24.5, 1.7, 9.6, 0xffb648, 1.2, 4]
};
const ZAPLATY = ['#94443a', '#bd9d5a', '#4f7180', '#74855a', '#cfc4aa', '#75566b', '#a86e40'],
  PI = Math.PI;
/** Deka sešitá z kousků: přes matraci a kus dolů přes okraj, každá záplata jiná a mezi nimi stehy. */
function deka(g: GB, x: number, y: number, z: number, w: number, d: number, dolu: number, k: number) {
  const nx = 5,
    P = (u: number, v: number): V3 => {
      // v 0–1 leží, 1–1,5 visí přes okraj
      const X = x + (u - 0.5) * w,
        vlna = 0.022 * Math.sin(u * 17 + k) + 0.018 * Math.sin(v * 9 + k * 2);
      if (v <= 1) return [X, y + vlna + 0.05 * Math.sin(Math.min(1, v) * PI), z - d / 2 + v * d];
      return [X, y - (v - 1) * 2 * dolu, z + d / 2 + 0.03 + 0.03 * Math.sin(u * 23 + k)];
    };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < 6; j++) {
      const u0 = i / nx,
        u1 = (i + 1) / nx,
        v0 = j / 4,
        v1 = (j + 1) / 4,
        c = ZAPLATY[(i * 3 + j * 5 + k * 2 + ((i * j) % 3)) % ZAPLATY.length];
      q4(g, P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), dk(c, 0.92), c, dk(c, 1.08), c);
      if (i) {
        const a = P(u0, v0),
          b = P(u0, v1);
        a[1] += 0.008;
        b[1] += 0.008;
        a[2] += 0.004;
        b[2] += 0.004;
        nos(g, a, b, 0.014, 0.006, '#efe6cf', { cap: false });
      }
    }
}
/** Kresba pastelkami na papíře 0,62 × 0,46 m. */
const KRESBY: ((g: GB) => void)[] = [
  // dům s kouřem a sluncem
  g => {
    q4(g, [-0.2, -0.36, 0], [0.04, -0.36, 0], [0.04, -0.2, 0], [-0.2, -0.2, 0], '#c4553c');
    t3(g, [-0.23, -0.2, 0], [0.07, -0.2, 0], [-0.08, -0.09, 0], '#6b3f2c');
    g.at(0.18, -0.12, 0, g => disc(g, 0.055, '#e8b23a', { seg: 9 }));
  },
  // loď na vlnách
  g => {
    q4(g, [-0.18, -0.3, 0], [0.18, -0.3, 0], [0.24, -0.22, 0], [-0.24, -0.22, 0], '#3f6f94');
    t3(g, [-0.02, -0.2, 0], [0.19, -0.2, 0], [-0.02, -0.05, 0], '#d8573f');
    for (let i = 0; i < 6; i++) t3(g, [-0.27 + i * 0.09, -0.38, 0], [-0.18 + i * 0.09, -0.38, 0], [-0.225 + i * 0.09, -0.31, 0], '#5aa0b8');
  },
  // jelen v lese
  g => {
    for (const [x, h] of [
      [-0.2, 0.24],
      [0.2, 0.3],
      [0.08, 0.18]
    ])
      t3(g, [x - 0.07, -0.38, 0], [x + 0.07, -0.38, 0], [x, -0.38 + h, 0], '#4f8a4e');
    g.at(-0.05, -0.26, 0, g => disc(g, 0.075, '#a8703a', { seg: 8, ry: 0.045 }));
    nos(g, [0.01, -0.24, 0], [0.05, -0.12, 0], 0.02, 0.004, '#a8703a');
  },
  // město s okny
  g => {
    for (const [x, h, c] of [
      [-0.2, 0.2, '#5a5f8a'],
      [-0.05, 0.28, '#7a5a7a'],
      [0.11, 0.16, '#5a7a8a']
    ] as [number, number, string][]) {
      q4(g, [x - 0.06, -0.38, 0], [x + 0.07, -0.38, 0], [x + 0.07, -0.38 + h, 0], [x - 0.06, -0.38 + h, 0], c);
      for (const y of [0.05, 0.12])
        q4(g, [x - 0.02, -0.38 + y, 0.002], [x + 0.03, -0.38 + y, 0.002], [x + 0.03, -0.34 + y, 0.002], [x - 0.02, -0.34 + y, 0.002], '#f0c850');
    }
  },
  // rodina, která se drží za ruce
  g => {
    for (const [x, h, c] of [
      [-0.17, 0.2, '#b5483a'],
      [0, 0.25, '#4c7c8e'],
      [0.16, 0.14, '#d9a43c']
    ] as [number, number, string][]) {
      t3(g, [x - 0.065, -0.37, 0], [x + 0.065, -0.37, 0], [x, -0.37 + h, 0], c);
      g.at(x, -0.35 + h, 0.002, g => disc(g, 0.04, '#e0b894', { seg: 8 }));
    }
    nos(g, [-0.13, -0.28, 0.003], [0.13, -0.28, 0.003], 0.014, 0.004, '#8a5a3a');
  },
  // velryba
  g => {
    g.at(-0.03, -0.24, 0, g => disc(g, 0.17, '#4a6f9a', { seg: 11, ry: 0.09 }));
    t3(g, [0.1, -0.24, 0], [0.25, -0.3, 0], [0.24, -0.14, 0], '#4a6f9a');
    nos(g, [-0.08, -0.15, 0], [-0.08, -0.07, 0], 0.016, 0.004, '#7ab8d0');
  }
];
function kniha(g: GB, x: number, y: number, z: number, ry: number, c: string) {
  g.push().t(x, y, z).ry(ry).rx(0.24);
  kv(g, 0, 0, 0, 0.56, 0.02, 0.4, c, { plain: true });
  for (const m of [-1, 1])
    patch(
      g,
      5,
      1,
      (u, v) => [m > 0 ? 0.262 * u : -0.262 * (1 - u), 0.024 + 0.05 * Math.sin((m > 0 ? u : 1 - u) * PI * 0.72), (0.5 - v) * 0.36],
      '#efe7cf'
    );
  for (let i = 0; i < 5; i++)
    for (const m of [-1, 1]) kv(g, m * 0.135, 0.075 - 0.004 * i, -0.13 + i * 0.062, 0.18, 0.003, 0.012, '#8a8068', { plain: true });
  // záložka ví, kde se čte
  kv(g, 0.02, 0.05, 0.12, 0.03, 0.012, 0.26, '#c23a2c', { plain: true });
  g.pop();
}
function pena(g: GB, x: number, y: number, z: number, n: number, R: number, k: number) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + k,
      q = R * Math.sqrt((i + 0.4) / n),
      r = 0.09 + 0.07 * (0.5 + 0.5 * Math.sin(i * 5.3 + k));
    g.at(x + Math.cos(a) * q, y, z + Math.sin(a) * q * 0.72, g =>
      blob(g, r, r * 0.72, r, i % 4 ? '#eef4f2' : '#d5e8ea', { seg: 7, n: 4, half: true, e: 0.12 })
    );
  }
}
function matrjoska(g: GB, x: number, y: number, z: number, h: number, c: string, sat: string) {
  g.push().t(x, y, z).s(h, h, h);
  rot(
    g,
    [
      [0, 0],
      [0.2, 0],
      [0.27, 0.12],
      [0.285, 0.3],
      [0.24, 0.48],
      [0.17, 0.58]
    ],
    (_p, u, v) => (v < 0.2 ? dk(c, 0.7) : C(Math.abs(u - 0.75) < 0.13 && v > 0.3 ? '#f0e2c0' : c)),
    { seg: 16 }
  );
  g.at(0, 0.74, 0, g => blob(g, 0.2, 0.24, 0.2, sat, { seg: 12, n: 7 }));
  // obličej, tváře a květina na zástěře
  g.at(0, 0.72, 0.13, g => blob(g, 0.13, 0.15, 0.09, '#f0cfa8', { seg: 10, n: 6 }));
  for (const m of [-1, 1]) {
    g.at(m * 0.05, 0.74, 0.215, g => disc(g, 0.018, '#2a1c16', { seg: 6 }));
    g.at(m * 0.075, 0.68, 0.205, g => disc(g, 0.026, '#d8644c', { seg: 7 }));
  }
  for (let i = 0; i < 5; i++) g.at(Math.cos(i * 1.257) * 0.055, 0.3 + Math.sin(i * 1.257) * 0.055, 0.292, g => disc(g, 0.036, '#c8362a', { seg: 7 }));
  g.at(0, 0.3, 0.297, g => disc(g, 0.03, '#e8b23a', { seg: 7 }));
  g.pop();
}
/** Loutka, která sedí na okraji pódia. V pytlovině, dokud jí někdo nedá šátek. */
function loutka(g: GB, x: number, y: number, z: number, satek: boolean) {
  const sukne = satek ? '#7c1a1a' : '#8d8060',
    kuze = '#c79c6c';
  g.push()
    .t(x, y, z)
    .s(1.3, 1.3, 1.3)
    .ry(0.5)
    .rx(satek ? 0.12 : 0.2);
  for (const m of [-1, 1]) {
    nos(g, [m * 0.075, 0.06, 0.04], [m * 0.085, 0.05, 0.27], 0.062, 0.062, dk(sukne, 0.7));
    nos(g, [m * 0.085, 0.05, 0.27], [m * 0.09, -0.24, 0.3], 0.05, 0.05, kuze);
    kv(g, m * 0.09, -0.3, 0.33, 0.08, 0.07, 0.15, '#33211a', { b: 0.02 });
  }
  rot(
    g,
    [
      [0.17, 0],
      [0.15, 0.12],
      [0.1, 0.32],
      [0.07, 0.4]
    ],
    dk(sukne, 0.9),
    { seg: 12 }
  );
  for (const m of [-1, 1]) {
    nos(g, [m * 0.09, 0.35, 0], [m * 0.17, 0.2, 0.07], 0.045, 0.045, dk(sukne, 0.85));
    nos(g, [m * 0.17, 0.2, 0.07], [m * 0.1, 0.1, 0.18], 0.036, 0.036, kuze);
  }
  if (satek) {
    // šátek přes ramena: rudý, s květy a s třásněmi
    patch(
      g,
      18,
      4,
      (u, v) => {
        const a = PI * 0.5 + (u - 0.5) * PI * 1.7,
          R = 0.1 + v * 0.17;
        return [-Math.cos(a + PI) * R, 0.42 - v * 0.24, -Math.sin(a) * R * 0.9 + 0.01];
      },
      (_p, u, v) => {
        const i = Math.round(u * 18),
          j = Math.round(v * 4);
        return C(j === 4 ? '#e8c25a' : (i * 2 + j * 3) % 7 === 0 ? '#e0b84a' : (i + j * 2) % 5 === 0 ? '#3f7a44' : '#a01f1e');
      },
      { both: true }
    );
    kv(g, 0, 0.36, 0.115, 0.07, 0.05, 0.05, '#e8c25a', { b: 0.015 });
  }
  g.t(0, 0.52, 0);
  g.rz(satek ? 0.14 : -0.2);
  blob(g, 0.115, 0.13, 0.11, kuze, { seg: 12, n: 8 });
  for (const m of [-1, 1]) {
    g.at(m * 0.042, 0.02, 0.107, g => disc(g, 0.018, '#241812', { seg: 7 }));
    g.at(m * 0.066, -0.035, 0.1, g => disc(g, 0.022, satek ? '#d8644c' : '#b07a54', { seg: 7 }));
  }
  g.at(0, -0.01, 0.115, g => blob(g, 0.02, 0.02, 0.024, dk(kuze, 0.8), { seg: 6, n: 4 }));
  nos(g, [-0.03, -0.062, 0.1], [0.03, -0.062, 0.1], 0.01, 0.008, '#7a2a20');
  if (satek) {
    // kolem hlavy a uzel pod bradou
    patch(
      g,
      14,
      6,
      (u, v) => {
        const a = PI * 0.5 + 0.55 + u * (2 * PI - 1.1),
          b = v * PI * 0.5 - 0.35;
        return [Math.cos(a) * Math.cos(b) * 0.137, Math.sin(b) * 0.158 + 0.012, Math.sin(a) * Math.cos(b) * 0.133 - 0.008];
      },
      (_p, u, v) => {
        const i = Math.round(u * 14),
          j = Math.round(v * 6);
        return C(!i || i === 14 ? '#e8c25a' : (i * 3 + j * 2) % 7 === 0 ? '#e0b84a' : (i + j) % 6 === 0 ? '#3f7a44' : '#a01f1e');
      },
      { both: true }
    );
    for (const m of [-1, 1]) t3(g, [0, -0.13, 0.08], [m * 0.075, -0.2, 0.1], [m * 0.02, -0.21, 0.1], '#a01f1e');
  }
  g.pop();
  // niti ke kříži, který leží vedle ní
  g.push()
    .t(x + 0.42, y + 0.02, z - 0.1)
    .ry(0.7);
  kv(g, 0, 0, 0, 0.34, 0.025, 0.035, '#8a5f36', { plain: true });
  kv(g, 0, 0.02, 0, 0.035, 0.025, 0.24, '#8a5f36', { plain: true });
  g.pop();
  for (const [a, b] of [
    [x + 0.32, 0.65],
    [x + 0.5, 0.45]
  ])
    lano(g, [a, y + 0.03, z - 0.08], [x, y + b, z + 0.02], 0.05, 0.004, '#d8d0b8');
}
export interface Stopy {
  /** co se točí: osa x */ hridel?: THREE.Object3D;
  /** bubliny nad bazény */ bubliny?: THREE.Object3D[];
}
const sit = (g: GB) => {
  const M = new THREE.Mesh(g.build(), wmat({ grunge: 0.22, snow: 0, double: true, key: 'mdar' }));
  M.castShadow = M.receiveShadow = true;
  return M;
};
/** Všechno, co na stanici po hráči zůstalo. Bez darů jen to, co na ně čeká. */
export function stopyDaru(s: number, ma: (k: string) => boolean): { o: THREE.Group; d: Stopy } {
  const o = new THREE.Group(),
    d: Stopy = {},
    g = new GB(7100 + s);
  if (s === 0 && ma('deky')) {
    [17, 21, 23].forEach((x, i) => deka(g, x + 0.24, 1.36, 6.45, 1.36, 0.82, 0.34, i));
    // a z kraje polštář pro toho vlevo
    g.push().t(16.33, 1.4, 6.45).rz(0.16);
    blob(g, 0.27, 0.12, 0.32, (p: V3) => C(Math.sin(p[0] * 34) * Math.sin(p[2] * 30) > 0.62 ? '#c8463a' : '#f2ecdc'), { seg: 14, n: 8, pow: 0.7 });
    g.pop();
  } else if (s === 1 && ma('knihy')) {
    kniha(g, 27.5, 0.72, 11.36, 0.12, '#7a2f28');
    kniha(g, 30.5, 0.72, 11.36, -0.16, '#2f4a6e');
    // na šňůře nad tabulí obrázky z toho, co už přečetli
    for (const x0 of [24.9, 29.9]) {
      lano(g, [x0, 3.02, 5.62], [x0 + 4.2, 3.02, 5.62], 0.08, 0.012, '#8a8272');
      for (let i = 0; i < 5; i++) {
        const k = i + (x0 > 26 ? 5 : 0);
        g.push()
          .t(x0 + 0.5 + i * 0.8, 2.98 - 0.06 * Math.sin(((i + 0.6) / 5) * PI), 5.66)
          .rz(0.07 * Math.sin(k * 2.7));
        q4(
          g,
          [-0.31, -0.46, -0.004],
          [0.31, -0.46, -0.004],
          [0.31, 0, -0.004],
          [-0.31, 0, -0.004],
          ['#f2ead2', '#e6dcc0', '#efe4d0'][k % 3],
          undefined,
          undefined,
          undefined,
          0.16
        );
        KRESBY[k % KRESBY.length](g);
        for (const m of [-1, 1]) kv(g, m * 0.22, -0.04, 0.01, 0.03, 0.09, 0.02, '#c9a56a', { plain: true });
        g.pop();
      }
    }
  } else if (s === 2 && ma('mydla')) {
    ['#8fbf7a', '#e39a8a', '#e6cf7a'].forEach((c, i) => {
      const x = 35.5 + i;
      kv(g, x + 0.2, 0.86, 6.5, 0.2, 0.075, 0.13, c, { b: 0.03, ry: 0.3 - i * 0.25 });
      pena(g, x - 0.05, 0.8, 6.32, 7, 0.17, i * 1.7);
    });
    pena(g, 21.2, 0.4, 9.3, 22, 0.74, 0.4);
    pena(g, 23, 0.4, 10, 12, 0.44, 2.1);
    pena(g, 32.4, 0.4, 9.9, 20, 0.7, 3.3);
    pena(g, 34, 0.4, 9.1, 10, 0.4, 5);
    d.bubliny = Array.from({ length: 14 }, (_, i) => {
      const r = 0.05 + 0.05 * ((i * 7) % 5) * 0.25,
        b = new THREE.Mesh(
          new THREE.SphereGeometry(r, 10, 8),
          new THREE.MeshPhongMaterial({
            color: 0xcfeef2,
            emissive: 0x24464c,
            specular: 0xffffff,
            shininess: 90,
            transparent: true,
            opacity: 0.42,
            depthWrite: false
          })
        );
      b.userData = { x: (i % 2 ? 22 : 33) + Math.sin(i * 3.1) * 1.3, z: 9.5 + Math.cos(i * 2.3) * 0.8, f: i / 14, v: 0.09 + 0.04 * ((i * 3) % 4) };
      o.add(b);
      return b;
    });
  } else if (s === 3) {
    // hřídel přes celou dílnu: s novými ložisky žene soustruh i lis, bez nich visí za konec na drátě
    const jede = ma('loziska'),
      H = 2.74,
      Z = 6.32,
      x0 = 19.7,
      x1 = 30.3,
      h = new GB(7190);
    valec(h, [x0, 0, 0], [x1, 0, 0], 0.052, '#8f8a80', 10, { e: -0.3 });
    // bílý pruh podél hřídele: podle něj je vidět, že se točí
    for (let x = x0 + 0.1; x < x1 - 0.3; x += 0.6) kv(h, x + 0.14, 0.046, 0, 0.26, 0.014, 0.034, '#d8d2c0', { plain: true });
    for (const [x, R, c] of [
      [21, 0.33, '#a8412f'],
      [26, 0.27, '#3f6f86'],
      [28.4, 0.2, '#a8412f']
    ] as [number, number, string][]) {
      h.push()
        .t(x, 0, 0)
        .rz(-PI / 2);
      rot(
        h,
        [
          [R - 0.05, -0.08],
          [R, -0.08],
          [R + 0.012, 0],
          [R, 0.08],
          [R - 0.05, 0.08]
        ],
        c,
        { seg: 20, both: true }
      );
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI;
        nos(
          h,
          [Math.cos(a) * (R - 0.03), 0, Math.sin(a) * (R - 0.03)],
          [-Math.cos(a) * (R - 0.03), 0, -Math.sin(a) * (R - 0.03)],
          0.04,
          0.05,
          i ? dk(c, 0.75) : '#e0c060'
        );
      }
      h.pop();
    }
    const M = sit(h),
      osa = new THREE.Group();
    osa.add(M);
    osa.position.set(0, H, Z);
    o.add(osa);
    if (jede) d.hridel = M;
    else {
      osa.position.set(0, H + 0.02, Z);
      osa.rotation.z = -0.052;
      M.position.y = 1.02;
      lano(g, [29.5, 3.5, 5.95], [30, 2.24, Z], 0.02, 0.012, '#6a645a');
    }
    // závěsy na sloupech a v nich ložiska
    for (const x of jede ? [19.95, 24.5, 29.5] : [19.95, 24.5]) {
      nos(g, [x, H + 0.5, 5.86], [x, H + 0.12, Z], 0.07, 0.07, '#4a4640');
      nos(g, [x, H - 0.34, 5.86], [x, H - 0.1, Z], 0.06, 0.06, '#4a4640');
      const y = jede ? H : H + 1.04 - x * 0.052;
      valec(g, [x - 0.09, y, Z], [x + 0.09, y, Z], 0.125, jede ? '#d0a548' : '#5a4a3a', 14, { e: jede ? -0.4 : 0 });
    }
    if (jede)
      // řemeny ke strojům
      for (const [x, R, y] of [
        [21, 0.33, 1.12],
        [26, 0.27, 1.5]
      ])
        for (const m of [-1, 1])
          q4(
            g,
            [x - 0.06, y, Z + m * 0.12],
            [x + 0.06, y, Z + m * 0.12],
            [x + 0.06, H, Z + m * R],
            [x - 0.06, H, Z + m * R],
            '#5a3a22',
            '#5a3a22',
            '#7a5230',
            '#7a5230'
          );
  } else if (s === 4 && ma('matrjoska')) {
    // schůdek s ubrusem, na něm rodina podle velikosti
    kv(g, 31.5, 0.93, 6.38, 2.3, 0.07, 0.36, '#7a1f22', { b: 0.012 });
    for (let i = 0; i < 12; i++)
      t3(g, [30.38 + i * 0.187, 0.94, 6.565], [30.56 + i * 0.187, 0.94, 6.565], [30.47 + i * 0.187, 0.83, 6.57], '#d8b45a');
    const B = ['#c23a2c', '#d88a2c', '#3f7a5a', '#35688a', '#8a3f6a', '#c23a2c', '#d8b43c'];
    let x = 30.55;
    [0.62, 0.52, 0.43, 0.35, 0.28, 0.21, 0.15].forEach((h, i) => {
      matrjoska(g, x, 1, 6.42, h, B[i], ['#e8c04a', '#b5342a', '#e8d8a0', '#d8643c', '#e8c04a', '#4f8a5a', '#b5342a'][i]);
      x += h * 0.3 + (([0.52, 0.43, 0.35, 0.28, 0.21, 0.15][i] || 0) * 0.3 + 0.07);
    });
  } else if (s === 5 && ma('med')) {
    // sklenice medu, dřevěná naběračka a hrnky pro ty, co čekají
    g.push().t(24.5, 0.8, 9.42);
    g.push().s(0.66, 0.66, 0.66);
    rot(
      g,
      [
        [0, 0],
        [0.14, 0],
        [0.165, 0.05],
        [0.165, 0.26],
        [0.12, 0.31]
      ],
      (_p, _u, v) => C(v > 0.85 ? '#d8d0b0' : v > 0.2 ? '#c97e16' : '#a85e0c'),
      { seg: 16, e: 0.12 }
    );
    rot(
      g,
      [
        [0.19, 0.27],
        [0.135, 0.315],
        [0.13, 0.35],
        [0, 0.36]
      ],
      (_p, u) => C(Math.round(u * 16) % 2 ? '#c23a2c' : '#efe6d0'),
      { seg: 16, both: true }
    );
    g.pop();
    for (let i = 0; i < 5; i++) {
      const a = 0.5 + i * 0.62,
        x = Math.cos(a) * 0.31,
        z = Math.sin(a) * 0.22 - 0.02;
      g.at(x, 0, z, g => {
        g.lathe(
          [
            [0.045, 0],
            [0.052, 0.09],
            [0.044, 0.088],
            [0.04, 0.07]
          ],
          ['#d8d2c0', '#4c7c8e', '#c8584a', '#d8d2c0', '#7d9a58'][i],
          { seg: 9 }
        );
        g.at(0, 0.075, 0, g => disc3(g, 0.042, '#c87a24'));
      });
    }
    pipe(
      g,
      [
        [0.2, 0.04, -0.16],
        [0.05, 0.39, -0.02]
      ],
      0.014,
      '#a8743c',
      { seg: 5 }
    );
    g.pop();
  } else if (s === 6) loutka(g, 27.1, 0.43, 8.55, ma('satek'));
  else if (s === 9 && ma('sluch')) {
    // dvě velké elektronky nad přijímačem a na sloupu talířový reproduktor
    kv(g, 25.62, 1.36, 6.24, 0.62, 0.05, 0.3, '#6b4426', { b: 0.01 });
    for (const x of [25.47, 25.77]) {
      g.push().t(x, 1.41, 6.24);
      valec(g, [0, 0, 0], [0, 0.06, 0], 0.075, '#2a2320', 12);
      rot(
        g,
        [
          [0.07, 0.06],
          [0.092, 0.14],
          [0.085, 0.27],
          [0.045, 0.34],
          [0, 0.36]
        ],
        (_p, _u, v) => C(v > 0.72 ? '#8a7a70' : v > 0.12 ? '#ff9a3c' : '#c8551c'),
        { seg: 12, e: 0.95 }
      );
      g.pop();
    }
    pipe(
      g,
      [
        [25.98, 1.44, 6.24],
        [26.2, 2.1, 6.1],
        [28.4, 2.95, 6],
        [29.4, 2.5, 6]
      ],
      0.014,
      '#1d1b19',
      { seg: 4 }
    );
    g.push().t(29.5, 2.32, 6.12).rx(0.16);
    disc(g, 0.44, '#1c1a18', { seg: 24 });
    g.t(0, 0, 0.012);
    patch(
      g,
      24,
      3,
      (u, v) => [Math.cos(u * 2 * PI) * (0.4 - v * 0.3), Math.sin(u * 2 * PI) * (0.4 - v * 0.3), 0.05 - v * 0.09],
      (_p, _u, v) => dk('#2c2824', 1.5 - v * 0.7),
      { wrap: true, both: true }
    );
    patch(g, 24, 1, (u, v) => [Math.cos(u * 2 * PI) * (0.4 + v * 0.045), Math.sin(u * 2 * PI) * (0.4 + v * 0.045), 0.055 - v * 0.02], '#b48c3a', {
      wrap: true,
      both: true
    });
    disc(g, 0.09, '#b48c3a', { seg: 12 });
    g.pop();
  }
  const M = sit(g);
  if ((M.geometry.attributes.position?.count || 0) > 0) o.add(M);
  return { o, d };
}
/** Vodorovný kotouč: hladina v hrnku. */
function disc3(g: GB, R: number, c: string) {
  g.push().rx(-PI / 2);
  disc(g, R, c, { seg: 9 });
  g.pop();
}
/** Hřídel se točí a bubliny stoupají. */
export function tikDaru(d: Stopy, T: number, y: number) {
  if (d.hridel) d.hridel.rotation.x = T * 3.4;
  for (const b of d.bubliny || []) {
    const q = b.userData,
      k = (q.f + T * q.v) % 1;
    b.position.set(q.x + Math.sin(T * 0.9 + q.f * 20) * 0.18, y + 0.5 + k * 2.1, q.z + Math.cos(T * 0.7 + q.f * 12) * 0.12);
    b.scale.setScalar(k > 0.94 ? (1 - k) / 0.06 : Math.min(1, k * 6 + 0.1));
  }
}

// POZOR, PROZRAZUJE: Moskva. Věci, které jinde nejsou: ve věžích, v metru, na výstavišti a u vysílače.
// Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z. Hvězdy, znaky ani hesla tu nejsou.
import type { Rng } from '../core/rng';
import type { GB } from '../render/geo';
import { PI, dk, mx, q4, t3, pipe, mound, disc, V3, C3, Cl } from './props-street';
import { Kresli, Svetlo, slovnik, kv, rot, valec, svitidlo, zatek, zar, napis, kolo } from './dominanty';
const TAU = PI * 2,
  DR = '#7a5a3a',
  DRT = '#54391f',
  MOS = '#b08d48',
  KOV = '#6d7470',
  LIT = '#3d4144',
  REZ = '#7b4a30';
const TRUHLA = { solid: true } as const;
export const DEF_MOSKVA = slovnik({
  // ——— věže ———
  trubka_svisla: { w: 1, d: 1, h: 2.6, ...TRUHLA, cs: 'Potrubí' },
  ventil: { w: 1, d: 1, h: 1.6, ...TRUHLA, cs: 'Ventil' },
  paleta: { w: 2, d: 2, h: 0.2, solid: false, cs: 'Paleta' },
  kancl_plove: { w: 2, d: 1, h: 0.9, ...TRUHLA, box: 'kancelar', cs: 'Plovoucí stůl' },
  okenice: { w: 2, d: 1, h: 2.2, ...TRUHLA, cs: 'Okenice' },
  klika_svetliku: { w: 1, d: 1, h: 1.6, ...TRUHLA, cs: 'Klika světlíku' },
  truhlik_rajce: { w: 2, d: 1, h: 1.7, ...TRUHLA, cs: 'Rajčata' },
  hodinovy_stroj: { w: 8, d: 1, h: 6, ...TRUHLA, cs: 'Věžní hodiny' },
  ozubena: { w: 2, d: 2, h: 2.4, ...TRUHLA, cs: 'Soukolí' },
  hromada_uhli_mala: { w: 1, d: 1, h: 0.3, solid: false, cs: 'Vysypané uhlí' },
  skrin_listky: { w: 3, d: 1, h: 1.6, ...TRUHLA, cs: 'Kartotéka' },
  vytah_dvere: { w: 3, d: 1, h: 2.7, ...TRUHLA, cs: 'Výtah' },
  vytah_stroj: { w: 3, d: 2, h: 2.2, ...TRUHLA, cs: 'Výtahový stroj' },
  osatka_inspektor: { w: 2, d: 1, h: 1.9, ...TRUHLA, cs: 'Kostým inspektora' },
  osatka_kuchar: { w: 2, d: 1, h: 1.9, ...TRUHLA, cs: 'Kostým kuchaře' },
  osatka_namornik: { w: 2, d: 1, h: 1.9, ...TRUHLA, cs: 'Kostým námořníka' },
  osatka_babka: { w: 2, d: 1, h: 1.9, ...TRUHLA, cs: 'Kostým babičky' },
  plakat_dnes: { w: 2, d: 1, h: 2.1, ...TRUHLA, cs: 'Divadelní plakát' },
  opona: { w: 4, d: 1, h: 3.4, ...TRUHLA, cs: 'Opona' },
  majak_lampa: { w: 4, d: 4, h: 5, ...TRUHLA, cs: 'Maják' },
  pult_vypravci: { w: 4, d: 1, h: 1.5, ...TRUHLA, cs: 'Pult výpravčí' },
  okno_pusky: { w: 3, d: 1, h: 1.8, ...TRUHLA, cs: 'Střelecké okno' },
  trun_koberce: { w: 4, d: 2, h: 2, ...TRUHLA, cs: 'Trůn z koberců' },
  reflektor_maly: { w: 1, d: 1, h: 1.9, ...TRUHLA, cs: 'Reflektor' }
});
type K = keyof typeof DEF_MOSKVA;
export const SVETLA_MOSKVA: Partial<Record<K, Svetlo>> = {
  hodinovy_stroj: { color: 0xffdfa8, int: 16, dist: 12, y: 3, z: 2 },
  majak_lampa: { color: 0xffe2a8, int: 70, dist: 26, y: 3.2, z: 0 },
  pult_vypravci: { color: 0xff5a3a, int: 6, dist: 7, y: 1.6, z: 0.4 },
  reflektor_maly: { color: 0xffe0b0, int: 12, dist: 11, y: 1.6, z: 1.4 },
  vytah_dvere: { color: 0xffb060, int: 5, dist: 6, y: 2.4, z: 0.9 }
};
/** Ruční kolo s paprsky v rovině z. */
const volant = (g: GB, x: number, y: number, z: number, R: number, c: Cl) =>
  g.at(x, y, z, g => {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU;
      valec(g, [Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], 0.035, c, 5);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      valec(g, [0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.022, c, 5);
    }
    valec(g, [0, 0, -0.08], [0, 0, 0.09], 0.06, dk(c, 0.7), 8);
  });
/** Ozubené kolo čelem k +Z. */
const ozub = (g: GB, x: number, y: number, z: number, R: number, n: number, c: Cl, tl = 0.12) =>
  g.at(x, y, z, g => {
    valec(g, [0, 0, -tl / 2], [0, 0, tl / 2], R * 0.9, c, Math.max(12, n));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.push().rz(a);
      kv(g, 0, R * 0.86, 0, (R * 2.9) / n, R * 0.16, tl, c, { b: 0.01 });
      g.pop();
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      g.at(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, tl / 2 + 0.004, g => disc(g, R * 0.17, '#17140f', { seg: 8 }));
    }
    valec(g, [0, 0, tl / 2], [0, 0, tl / 2 + 0.1], R * 0.16, dk(c, 1.25), 8);
  });
/** Šaty na ramínku: trup, rukávy a co je pod nimi. */
const saty = (g: GB, x: number, y: number, c: Cl, c2: Cl, delka: number, f?: (g: GB) => void) =>
  g.at(x, y, 0, g => {
    pipe(
      g,
      [
        [0, 0.12, 0],
        [0.05, 0.2, 0],
        [0, 0.26, 0]
      ],
      0.012,
      KOV,
      { seg: 4 }
    );
    q4(g, [-0.32, -0.02, 0.09], [0.32, -0.02, 0.09], [0.13, 0.12, 0.06], [-0.13, 0.12, 0.06], c, c, dk(c, 1.1), dk(c, 1.1));
    q4(g, [-0.3, -delka, 0.13], [0.3, -delka, 0.13], [0.32, -0.02, 0.09], [-0.32, -0.02, 0.09], dk(c, 0.62), dk(c, 0.7), c, dk(c, 0.92));
    q4(g, [0.3, -delka, 0.13], [0.3, -delka, -0.1], [0.32, -0.02, -0.08], [0.32, -0.02, 0.09], dk(c, 0.5), dk(c, 0.45), dk(c, 0.7), dk(c, 0.75));
    for (const s of [-1, 1])
      pipe(
        g,
        [
          [s * 0.3, -0.05, 0.02],
          [s * 0.38, -0.32, 0.06],
          [s * 0.36, -0.62, 0.1]
        ],
        [0.085, 0.075, 0.065],
        dk(c, s > 0 ? 0.95 : 0.78),
        { seg: 6 }
      );
    kv(g, 0, -delka * 0.5, 0.135, 0.02, delka * 0.44, 0.02, c2, { plain: true });
    f?.(g);
  });
/** Stojan na kostým: tyč, dvě nohy, zrcadlo a krabice s botami. */
const stojan = (g: GB, r: Rng, f: () => void) => {
  for (const x of [-0.9, 0.9]) {
    valec(g, [x, 0.06, 0], [x, 1.85, 0], 0.028, MOS, 6);
    kv(g, x, 0, 0, 0.08, 0.07, 0.7, dk(MOS, 0.7), { b: 0.02 });
  }
  valec(g, [-0.94, 1.82, 0], [0.94, 1.82, 0], 0.026, MOS, 6);
  kv(g, 0.52, 0, 0.12, 0.5, 0.22, 0.34, '#8a6f4e', { b: 0.012, ry: r.f(-0.2, 0.2) });
  f();
};
const latka =
  (a: Cl, b: Cl, n: number) =>
  (p: V3): C3 =>
    mx(a, b, 0.5 + 0.5 * Math.sin(p[0] * n));
export const MOSKEVSKE: Record<K, Kresli> = {
  trubka_svisla(g, r) {
    const c = zatek('#8a5a40', { k: 0.6, s: r.f(0, 30) });
    pipe(
      g,
      [
        [-0.18, 0, -0.25],
        [-0.18, 2.62, -0.25]
      ],
      0.17,
      c,
      { seg: 9 }
    );
    pipe(
      g,
      [
        [0.24, 0, -0.3],
        [0.24, 2.62, -0.3]
      ],
      0.09,
      zatek('#6f7a72', { s: 4 }),
      { seg: 7 }
    );
    for (const y of [0.35, 1.5, 2.3]) valec(g, [-0.18, y, -0.25], [-0.18, y + 0.09, -0.25], 0.235, dk(REZ, 1.1), 9);
    // výdech, ze kterého pára šlehá do chodby
    pipe(
      g,
      [
        [-0.18, 0.95, -0.25],
        [-0.18, 0.95, 0.12],
        [-0.18, 0.88, 0.4]
      ],
      [0.12, 0.1, 0.13],
      '#5d4a3e',
      { seg: 8, cap: true }
    );
    g.at(-0.18, 0.875, 0.425, g => disc(g, 0.1, '#120e0b', { seg: 8 }));
  },
  ventil(g, r) {
    pipe(
      g,
      [
        [0, 0, -0.2],
        [0, 1.05, -0.2],
        [0, 1.05, 0.1]
      ],
      0.15,
      zatek('#6f6a5c', { s: r.f(0, 20) }),
      { seg: 9 }
    );
    valec(g, [0, 1.05, 0.08], [0, 1.05, 0.2], 0.21, dk(REZ, 1.2), 10);
    volant(g, 0, 1.05, 0.34, 0.36, '#b03a28');
    valec(g, [0, 1.05, 0.18], [0, 1.05, 0.36], 0.035, KOV, 6);
    g.at(0, 1.62, -0.2, g =>
      rot(
        g,
        [
          [0.16, -0.14],
          [0.17, 0],
          [0.16, 0.05],
          [0, 0.05]
        ],
        '#c9c2ac',
        { seg: 10 }
      )
    );
    kv(g, 0.42, 1.25, -0.28, 0.32, 0.22, 0.03, '#d8b04a', { plain: true });
  },
  paleta(g, r) {
    for (const z of [-0.8, 0, 0.8]) kv(g, 0, 0, z, 1.9, 0.09, 0.16, DRT, { b: 0.01 });
    for (let i = 0; i < 7; i++)
      kv(g, -0.84 + i * 0.28, 0.09, r.f(-0.02, 0.02), 0.24, 0.045, 1.9 - r.f(0, 0.08), dk(DR, r.f(0.85, 1.2)), { b: 0.008, ry: r.f(-0.015, 0.015) });
  },
  kancl_plove(g, r) {
    g.push().rz(0.09).rx(-0.05);
    kv(g, 0, 0.42, 0, 1.8, 0.06, 0.9, '#6b4a30', { b: 0.015 });
    for (const x of [-0.62, 0.62]) kv(g, x, 0.02, 0, 0.46, 0.4, 0.76, '#5a3d27', { b: 0.012 });
    for (let i = 0; i < 6; i++) kv(g, r.f(-0.7, 0.7), 0.49, r.f(-0.3, 0.3), 0.22, 0.012, 0.3, '#c9c2ac', { plain: true, ry: r.f(0, 3) });
    g.pop();
  },
  okenice(g, r) {
    kv(g, 0, 0.7, -0.42, 1.9, 1.5, 0.08, '#4a4f48', { b: 0.01 });
    for (const s of [-1, 1])
      g.at(s * 0.95, 0.72, -0.34, g => {
        g.push().ry(s * 0.5);
        for (let i = 0; i < 4; i++) kv(g, -s * (0.12 + i * 0.22), 0, 0, 0.2, 1.46, 0.05, dk('#6f7f72', r.f(0.85, 1.1)), { b: 0.008 });
        kv(g, -s * 0.45, 0.3, 0.04, 0.88, 0.08, 0.03, LIT, { plain: true });
        kv(g, -s * 0.45, 1.1, 0.04, 0.88, 0.08, 0.03, LIT, { plain: true });
        g.pop();
      });
    valec(g, [0.7, 0, 0.1], [0.62, 1, -0.1], 0.03, '#b03a28', 6);
    g.at(0.62, 1.04, -0.1, g => g.sph(0.07, '#d8b04a', { seg: 7 }));
    kv(g, 0.7, 0, 0.1, 0.34, 0.2, 0.3, LIT, { b: 0.02 });
  },
  klika_svetliku(g) {
    kv(g, 0, 0, -0.1, 0.5, 1.02, 0.4, '#7f8a6a', { b: 0.02 });
    valec(g, [0, 0.85, 0.1], [0, 0.85, 0.24], 0.09, LIT, 8);
    ozub(g, 0, 0.85, 0.2, 0.2, 10, MOS, 0.06);
    valec(g, [0, 0.85, 0.26], [0.28, 1.05, 0.26], 0.022, KOV, 5);
    valec(g, [0.28, 1.05, 0.26], [0.28, 1.05, 0.42], 0.035, DR, 6);
    for (const x of [-0.12, 0.12]) valec(g, [x, 1.02, -0.1], [x, 2.62, -0.24], 0.012, '#c9c2ac', 4);
  },
  truhlik_rajce(g, r) {
    kv(g, 0, 0, 0, 1.9, 0.48, 0.76, zatek('#6a5a44', { s: r.f(0, 20) }), { b: 0.015 });
    kv(g, 0, 0.46, 0, 1.78, 0.05, 0.64, '#2c2018', { plain: true });
    for (let i = 0; i < 5; i++) {
      const x = -0.74 + i * 0.37,
        h = r.f(0.8, 1.15);
      valec(g, [x, 0.5, 0], [x + r.f(-0.04, 0.04), 0.5 + h, r.f(-0.05, 0.05)], 0.016, '#9a8458', 4);
      for (let k = 0; k < 6; k++)
        g.at(x + r.f(-0.16, 0.16), 0.62 + (h * k) / 6, r.f(-0.18, 0.2), g => {
          g.sph(r.f(0.1, 0.17), r.pick(['#4c7a34', '#5b8a3c', '#3f6a2e']), { seg: 5, j: 0.2 });
        });
      for (let k = 0; k < 3; k++)
        g.at(x + r.f(-0.17, 0.17), 0.66 + r.f(0, h * 0.7), r.f(0.12, 0.26), g =>
          g.sph(r.f(0.045, 0.065), r.pick(['#c83a24', '#d8562c', '#b8a03a']), { seg: 6, j: 0.1 })
        );
    }
  },
  hodinovy_stroj(g, r, o) {
    // ciferník zezadu: sklem prosvítá venek, číslice jsou obrácené
    const R = 2.5,
      y = 3,
      z = -0.44,
      [sk, e] = zar('#ffe6b4', o.on ? 0.42 : 0.02, 0.5);
    g.at(0, y, z, g => {
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU,
          b = ((i + 1) / 36) * TAU,
          P = (q: number, k: number, h = 0): V3 => [Math.cos(q) * k, Math.sin(q) * k, h];
        t3(g, [0, 0, 0], P(a, R), P(b, R), sk, dk(sk, 0.7), dk(sk, 0.7), e);
        q4(g, P(a, R), P(a, R + 0.22, 0.16), P(b, R + 0.22, 0.16), P(b, R), '#3a2e22', '#6b5636', '#6b5636', '#3a2e22');
        q4(g, P(a, R + 0.22, 0.16), P(a, R + 0.4), P(b, R + 0.4), P(b, R + 0.22, 0.16), '#8a6f42', '#4a3a26', '#4a3a26', '#8a6f42');
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.push().rz(a);
        kv(g, 0, R * 0.8, 0.03, i % 3 ? 0.09 : 0.2, 0.36, 0.03, '#241c14', { plain: true });
        g.pop();
      }
      // žebra skla
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI;
        valec(g, [Math.cos(a) * -R, Math.sin(a) * -R, 0.02], [Math.cos(a) * R, Math.sin(a) * R, 0.02], 0.025, '#54462f', 4);
      }
      // ručičky zezadu: stojí na dvou minutách po třetí (vidíme je zrcadlově)
      g.push().rz(PI / 2 - 0.02);
      kv(g, 0, 0, 0.07, 0.13, R * 0.55, 0.03, '#17120d', { plain: true });
      g.pop();
      g.push().rz(0.21);
      kv(g, 0, -0.3, 0.1, 0.09, R * 0.95, 0.03, '#17120d', { plain: true });
      g.pop();
      ozub(g, 0, 0, 0.2, 0.42, 14, MOS, 0.12);
      ozub(g, 0.95, -0.62, 0.22, 0.72, 22, '#9a7a44', 0.1);
      ozub(g, -0.85, -0.95, 0.24, 0.55, 18, '#a88548', 0.1);
      ozub(g, -1.75, -1.2, 0.26, 0.42, 14, '#8a6c3c', 0.1);
    });
    // stolice stroje, závaží a kyvadlo
    for (const x of [-2.9, 2.9]) kv(g, x, 0, -0.2, 0.22, 5.4, 0.3, '#4a3826', { b: 0.02 });
    kv(g, 0, 0.72, -0.05, 5.9, 0.12, 0.34, '#4a3826', { b: 0.02 });
    for (const [x, h] of [
      [-2.3, 0.4],
      [2.2, 0.9]
    ]) {
      valec(g, [x, h + 0.6, 0.2], [x, 3.4, 0.05], 0.012, '#c9c2ac', 4);
      valec(g, [x, h, 0.2], [x, h + 0.62, 0.2], 0.17, LIT, 9);
    }
    valec(g, [1.4, 0.35, 0.3], [1.1, 2.6, 0.1], 0.02, MOS, 5);
    g.at(1.42, 0.34, 0.32, g => {
      valec(g, [0, 0, -0.05], [0, 0, 0.05], 0.24, dk(MOS, 1.2), 14);
    });
    volant(g, -0.6, 1.15, 0.24, 0.3, '#b03a28');
  },
  ozubena(g, r) {
    kv(g, 0, 0, 0, 1.7, 0.16, 1.5, LIT, { b: 0.02 });
    for (const x of [-0.72, 0.72]) kv(g, x, 0.16, 0, 0.12, 1.5, 1, '#54504a', { b: 0.02 });
    ozub(g, -0.12, 1.3, 0.36, 0.78, 22, '#9a7a44');
    ozub(g, 0.62, 0.62, 0.4, 0.42, 13, MOS);
    ozub(g, -0.12, 1.3, -0.3, 0.52, 15, '#8a6c3c');
    valec(g, [-0.12, 1.3, -0.5], [-0.12, 1.3, 0.6], 0.07, KOV, 8);
    valec(g, [0.62, 0.62, -0.4], [0.62, 0.62, 0.6], 0.05, KOV, 8);
    for (let i = 0; i < 9; i++) valec(g, [-0.42 + i * 0.075, 1.3, 0], [-0.42 + i * 0.075, 1.3, 0.03], 0.34, i % 2 ? '#8f8468' : '#a89a78', 10);
  },
  hromada_uhli_mala(g, r) {
    mound(g, 0.42, 0.36, 0.16, '#1c1c1f', { seg: 8, n: 2, s: r.f(0, 9), amp: 0.5 });
    for (let i = 0; i < 9; i++)
      g.at(r.f(-0.45, 0.45), 0.04, r.f(-0.45, 0.45), g => g.sph(r.f(0.04, 0.09), r.pick(['#15161a', '#26262b']), { seg: 4 }));
  },
  skrin_listky(g, r) {
    kv(g, 0, 0, -0.06, 2.9, 1.52, 0.72, '#6b4a2e', { b: 0.02, top: '#7d5936' });
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 4; k++) {
        const x = -1.28 + i * 0.32,
          y = 0.14 + k * 0.34,
          v = r.ch(0.07) ? 0.16 : 0;
        kv(g, x, y, 0.31 + v / 2, 0.28, 0.29, 0.03 + v, dk('#8a6238', r.f(0.88, 1.08)), { b: 0.008 });
        kv(g, x, y + 0.16, 0.33 + v, 0.15, 0.075, 0.012, '#e4dcc2', { plain: true });
        valec(g, [x, y + 0.08, 0.33 + v], [x, y + 0.08, 0.36 + v], 0.02, MOS, 5);
      }
  },
  vytah_dvere(g, r, o) {
    kv(g, 0, 0, -0.32, 3, 2.7, 0.3, '#8f8672', { b: 0.03 });
    for (const x of [-1.22, 1.22]) kv(g, x, 0, -0.1, 0.36, 2.52, 0.24, '#6a4a2e', { b: 0.03 });
    kv(g, 0, 2.3, -0.1, 2.84, 0.3, 0.26, '#6a4a2e', { b: 0.03 });
    // mřížové dveře z mosazi
    kv(g, 0, 0.05, -0.16, 2.05, 2.25, 0.04, o.on ? '#b98a4a' : '#191712', { plain: true, e: o.on ? 0.5 : 0 });
    for (let i = 0; i <= 10; i++) valec(g, [-1 + i * 0.2, 0.05, -0.06], [-1 + i * 0.2, 2.28, -0.06], 0.02, MOS, 4);
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 10; i++) {
        const x = -1 + i * 0.2,
          y = 0.12 + k * 0.36;
        valec(g, [x, y, -0.05], [x + 0.2, y + 0.18, -0.05], 0.011, dk(MOS, 0.85), 3);
        valec(g, [x + 0.2, y + 0.18, -0.05], [x, y + 0.36, -0.05], 0.011, dk(MOS, 0.85), 3);
      }
    // půlkruhový ukazatel patra
    g.at(0, 2.34, 0.05, g => {
      for (let i = 0; i < 10; i++) {
        const a = PI - (i / 9) * PI;
        svitidlo(g, Math.cos(a) * 0.52, 0.02 + Math.sin(a) * 0.24, 0, 0.032, '#ffc27a', !!o.on && i === 0);
      }
    });
  },
  vytah_stroj(g, r) {
    kv(g, 0, 0, 0, 2.8, 0.22, 1.7, LIT, { b: 0.03 });
    valec(g, [-1.1, 0.95, -0.1], [0.1, 0.95, -0.1], 0.52, zatek('#5f7a68', { s: r.f(0, 30), k: 0.5 }), 14);
    for (let i = 0; i < 7; i++) valec(g, [-1 + i * 0.16, 0.95, -0.1], [-0.96 + i * 0.16, 0.95, -0.1], 0.56, '#4c6456', 14);
    kv(g, -0.5, 1.4, -0.1, 0.42, 0.22, 0.4, LIT, { b: 0.02 });
    g.push()
      .t(0.72, 1.1, 0)
      .ry(PI / 2);
    kolo(g, 0.85, 0.2, '#9a7a44', { lou: 6, seg: 22 });
    g.pop();
    valec(g, [0.1, 1, -0.05], [1.2, 1.1, 0], 0.09, KOV, 8);
    for (const z of [-0.08, 0.02, 0.12]) valec(g, [0.72, 1.92, z], [0.6, 2.62, z - 0.7], 0.018, '#2b2622', 4);
    kv(g, 1.22, 0.22, 0.55, 0.32, 0.9, 0.3, '#7a3a2c', { b: 0.02 });
    svitidlo(g, 1.22, 1.2, 0.72, 0.05, '#ff5a3a', true);
    // chybějící díl: díra s vyčnívajícími dráty
    kv(g, -1.05, 0.22, 0.55, 0.62, 0.5, 0.4, '#1a1816', { plain: true });
    for (let i = 0; i < 4; i++)
      pipe(
        g,
        [
          [-1.2 + i * 0.1, 0.5, 0.75],
          [-1.24 + i * 0.12, 0.62, 0.92],
          [-1.3 + i * 0.16, 0.52, 1]
        ],
        0.012,
        ['#b03a28', '#d8b04a', '#3a6a8a', '#4a7a3a'][i],
        { seg: 4 }
      );
  },
  osatka_inspektor(g, r) {
    stojan(g, r, () => {
      saty(g, -0.35, 1.5, '#59616a', '#c9a24a', 1.1);
      saty(g, 0.42, 1.5, '#4c545c', '#c9a24a', 1.05);
    });
    g.at(-0.35, 1.86, 0.02, g => {
      rot(
        g,
        [
          [0.17, 0],
          [0.19, 0.07],
          [0.15, 0.13],
          [0, 0.14]
        ],
        '#3f4850',
        { seg: 12 }
      );
      kv(g, 0, 0, 0.16, 0.26, 0.02, 0.12, '#17181a', { plain: true });
    });
    kv(g, 0.1, 0.02, 0.36, 0.42, 0.3, 0.12, '#5a3a22', { b: 0.02 });
  },
  osatka_kuchar(g, r) {
    stojan(g, r, () => {
      saty(g, -0.35, 1.5, '#d6d2c6', '#8a8678', 0.95);
      saty(g, 0.42, 1.5, '#c9c5b8', '#8a8678', 0.95);
    });
    g.at(-0.35, 1.86, 0, g =>
      rot(
        g,
        [
          [0.13, 0],
          [0.13, 0.14],
          [0.22, 0.24],
          [0.2, 0.34],
          [0, 0.38]
        ],
        '#e4e0d4',
        { seg: 12 }
      )
    );
    valec(g, [0.1, 0.3, 0.3], [0.45, 0.32, 0.34], 0.03, DR, 6);
  },
  osatka_namornik(g, r) {
    stojan(g, r, () => {
      for (const x of [-0.35, 0.42])
        saty(g, x, 1.5, '#cfd2cf', '#22384c', 0.8, g => {
          for (let i = 0; i < 6; i++) kv(g, 0, -0.14 - i * 0.12, 0.13, 0.58, 0.05, 0.015, '#2c4660', { plain: true });
        });
    });
    g.at(-0.35, 1.86, 0, g =>
      rot(
        g,
        [
          [0.15, 0],
          [0.16, 0.05],
          [0.21, 0.09],
          [0, 0.12]
        ],
        '#1f3042',
        { seg: 12 }
      )
    );
  },
  osatka_babka(g, r) {
    stojan(g, r, () => {
      saty(g, -0.35, 1.5, '#7a4a5c', '#d8b04a', 1.15);
      saty(g, 0.42, 1.5, '#5a6a4a', '#c9c2ac', 1.1);
    });
    g.at(-0.35, 1.84, 0, g => {
      g.sph(0.17, '#b8443a', { seg: 9, j: 0.12 });
      q4(g, [-0.16, -0.05, 0.1], [0.16, -0.05, 0.1], [0.05, -0.32, 0.14], [-0.05, -0.32, 0.14], '#b8443a');
    });
    kv(g, 0.1, 0.02, 0.34, 0.4, 0.26, 0.24, '#9a7a4a', { b: 0.03 });
  },
  plakat_dnes(g, r) {
    for (const x of [-0.8, 0.8]) kv(g, x, 0, 0, 0.09, 2.05, 0.09, DRT, { b: 0.01 });
    kv(g, 0, 0.45, 0, 1.6, 1.55, 0.05, '#d9cda8', { plain: true });
    kv(g, 0, 1.62, 0.03, 1.5, 0.3, 0.02, '#8a2f2a', { plain: true });
    g.at(0, 1.68, 0.045, g => napis(g, 'СЕГОДНЯ', 0.16, '#efe6c8', { t: 0.02 }));
    // postava na plakátě: kabát, čepice s kšiltem a aktovka
    kv(g, 0, 0.62, 0.035, 0.42, 0.62, 0.012, '#4c545c', { plain: true });
    g.at(0, 1.34, 0.04, g => disc(g, 0.12, '#c9a88a', { seg: 12 }));
    kv(g, 0, 1.42, 0.05, 0.3, 0.08, 0.012, '#30383f', { plain: true });
    kv(g, 0.34, 0.66, 0.045, 0.24, 0.18, 0.012, '#5a3a22', { plain: true });
  },
  opona(g, r, o) {
    const c = o.broken ? '#5a3a4a' : '#a02c34';
    for (const x of [-1.9, 1.9]) valec(g, [x, 0, -0.1], [x, 3.4, -0.1], 0.05, MOS, 7);
    valec(g, [-2, 3.32, -0.1], [2, 3.32, -0.1], 0.05, MOS, 7);
    const n = 22;
    for (let i = 0; i < n; i++) {
      const x0 = -1.85 + (3.7 * i) / n,
        x1 = -1.85 + (3.7 * (i + 1)) / n,
        a = Math.sin(i * 1.9) * 0.14,
        b = Math.sin((i + 1) * 1.9) * 0.14,
        k = 0.75 + 0.35 * (0.5 + 0.5 * Math.sin(i * 1.9 + 0.6));
      q4(
        g,
        [x0, 0.03, a + 0.06],
        [x1, 0.03, b + 0.06],
        [x1, 3.25, b * 0.5 - 0.06],
        [x0, 3.25, a * 0.5 - 0.06],
        dk(c, k * 0.62),
        dk(c, k * 0.62),
        dk(c, k),
        dk(c, k)
      );
    }
    for (let i = 0; i < 9; i++) kv(g, -1.64 + i * 0.41, 2.86, 0.12, 0.38, 0.34, 0.03, dk('#c9a24a', r.f(0.85, 1.1)), { plain: true });
  },
  majak_lampa(g, r, o) {
    const K2 = '#8d8a7e';
    rot(
      g,
      [
        [1.95, 0],
        [1.95, 0.35],
        [1.7, 0.38],
        [1.7, 0.72],
        [1.35, 0.75],
        [1.35, 1.05]
      ],
      zatek('#a29d8c', { s: r.f(0, 20), k: 0.4 }),
      { seg: 12 }
    );
    g.at(0, 1.05, 0, g => disc4(g, 1.35, K2));
    // žebřík obruče, čočka ze skleněných prstenců a stříška
    const on = !!o.on,
      [zc, ze] = zar('#ffe2a0', 1.5, 0.55);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.26;
      valec(g, [Math.cos(a) * 1.18, 1.05, Math.sin(a) * 1.18], [Math.cos(a) * 1.18, 4, Math.sin(a) * 1.18], 0.045, MOS, 5);
    }
    for (let i = 0; i < 9; i++) {
      const y = 1.42 + i * 0.28,
        k = 1 - Math.abs(i - 4) * 0.09;
      rot(
        g,
        [
          [0.66 * k + 0.1, y],
          [0.96 * k, y + 0.12],
          [0.66 * k + 0.1, y + 0.25]
        ],
        on ? zc : '#5d7a80',
        { seg: 14, e: on ? ze : -0.95, j: on ? 0 : 0.14 }
      );
    }
    for (const y of [1.3, 4])
      rot(
        g,
        [
          [1.24, y],
          [1.28, y + 0.05],
          [1.24, y + 0.1],
          [1.1, y + 0.1]
        ],
        MOS,
        { seg: 14 }
      );
    rot(
      g,
      [
        [1.4, 4.1],
        [1.46, 4.16],
        [0.7, 4.66],
        [0.14, 4.85],
        [0.12, 5.1],
        [0, 5.12]
      ],
      '#4f6a62',
      { seg: 14 }
    );
    // páka
    kv(g, 0, 0.36, 1.86, 0.34, 0.5, 0.2, '#7a3a2c', { b: 0.02 });
    valec(g, [0, 0.82, 1.96], [0, on ? 1.22 : 0.98, on ? 1.92 : 2.24], 0.028, MOS, 6);
    svitidlo(g, 0.24, 0.9, 1.98, 0.045, on ? '#8fe07a' : '#ff5a3a', true);
  },
  pult_vypravci(g, r, o) {
    kv(g, 0, 0, 0, 3.9, 1.02, 0.78, '#5b4632', { b: 0.02, top: '#3f4a44' });
    g.push().t(0, 1.02, -0.05).rx(-0.5);
    kv(g, 0, 0, 0, 3.7, 0.05, 0.62, '#39443f', { plain: true });
    // schéma kolejí s kontrolkami
    for (let k = 0; k < 4; k++) kv(g, 0, 0.055, -0.2 + k * 0.13, 3.2 - k * 0.5, 0.01, 0.02, '#d8d0b4', { plain: true });
    for (let i = 0; i < 16; i++)
      svitidlo(g, -1.5 + (i % 8) * 0.42, 0.075, -0.2 + ((i * 5) % 4) * 0.13, 0.032, i % 3 ? '#8fe07a' : '#ff5a3a', !!o.on && (i * 7) % 5 !== 0);
    g.pop();
    for (let i = 0; i < 7; i++) {
      const x = -1.6 + i * 0.24;
      valec(g, [x, 1.02, 0.26], [x + 0.02, 1.4, 0.16 + (i % 3) * 0.08], 0.018, KOV, 5);
      g.at(x + 0.02, 1.42, 0.16 + (i % 3) * 0.08, g => g.sph(0.04, i % 2 ? '#b03a28' : '#d8b04a', { seg: 6 }));
    }
    svitidlo(g, 1.6, 1.42, 0.1, 0.11, '#ff4a34', !!o.on, 1.4);
    kv(g, 0.6, 1.02, 0.24, 0.3, 0.16, 0.24, '#1e1b18', { b: 0.03 });
  },
  okno_pusky(g, r) {
    // parapet z pytlů, trojnožka s dlouhou puškou a deka
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 4; i++)
        g.at(-1.1 + i * 0.74 - (k & 1) * 0.3, 0.14 + k * 0.24, -0.18, g => {
          g.push().s(1.5, 0.62, 1);
          g.sph(0.27, r.pick(['#8a8468', '#7c775c', '#958f72']), { seg: 7, j: 0.1 });
          g.pop();
        });
    for (const [x, z] of [
      [-0.3, 0.3],
      [0.3, 0.3],
      [0, -0.1]
    ])
      valec(g, [x, 0, z], [0, 1.06, 0.1], 0.02, KOV, 4);
    valec(g, [0, 1.12, 0.42], [0, 1.16, -1], 0.03, '#26282a', 6);
    kv(g, 0, 1.03, 0.36, 0.07, 0.16, 0.5, DR, { b: 0.02 });
    valec(g, [0, 1.27, 0.3], [0, 1.28, -0.06], 0.045, '#17191a', 7);
    kv(g, 0.95, 0, 0.3, 0.8, 0.09, 0.5, '#6a7480', { b: 0.03 });
    valec(g, [0.8, 0.09, 0.3], [0.8, 0.34, 0.3], 0.09, '#8a7a5a', 8);
  },
  trun_koberce(g, r) {
    const B = ['#8a2f34', '#2f4a6a', '#a8743a', '#5a2a4a', '#3f6a4a', '#b0503a'];
    for (let k = 0; k < 5; k++)
      kv(g, r.f(-0.05, 0.05), k * 0.17, 0, 3.7 - k * 0.34, 0.16, 1.7 - k * 0.12, latka(B[k], dk(B[(k + 2) % 6], 1.1), 5 + k), {
        b: 0.05,
        ry: r.f(-0.02, 0.02)
      });
    // křeslo s vysokým opěradlem a polštáře
    kv(g, 0, 0.84, 0.05, 1.05, 0.34, 0.86, '#6a1f2a', { b: 0.07 });
    kv(g, 0, 0.9, -0.36, 1.12, 1.12, 0.2, '#6a1f2a', { b: 0.07 });
    for (const x of [-0.6, 0.6]) {
      kv(g, x, 0.84, 0.04, 0.2, 0.56, 0.8, '#7a5a2e', { b: 0.05 });
      g.at(x, 2.06, -0.36, g => g.sph(0.1, MOS, { seg: 8 }));
    }
    for (const [x, c] of [
      [-1.25, '#c9a24a'],
      [1.2, '#3f7a7a']
    ] as [number, string][])
      g.at(x, 0.95, 0.2, g => {
        g.push().s(1.3, 0.6, 0.9);
        g.sph(0.3, c, { seg: 8, j: 0.08 });
        g.pop();
      });
  },
  reflektor_maly(g, r, o) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      valec(g, [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [0, 0.9, 0], 0.02, KOV, 4);
    }
    valec(g, [0, 0.85, 0], [0, 1.5, 0], 0.028, KOV, 6);
    g.push()
      .t(0, 1.55, 0)
      .rx(PI / 2 - 0.12);
    rot(
      g,
      [
        [0.12, -0.3],
        [0.2, -0.24],
        [0.22, 0.12],
        [0.26, 0.2]
      ],
      '#26282a',
      { seg: 12 }
    );
    const [c, e] = zar('#ffe0b0', 1.4, 0.6);
    g.push()
      .t(0, 0.17, 0)
      .rx(-PI / 2);
    disc(g, 0.21, o.on ? c : '#3a4448', { seg: 14, e: o.on ? e : -0.9 });
    g.pop();
    g.pop();
  }
};
/** Kruhová deska čelem vzhůru. */
function disc4(g: GB, R: number, c: Cl) {
  g.push().rx(-PI / 2);
  disc(g, R, c, { seg: 14 });
  g.pop();
}

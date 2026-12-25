// Městské věci třetí várky: stadion, nábřeží a molo. Tvary berou ze stavebnic props-street.ts a dominanty.ts.
// Počátek = střed půdorysu na zemi, čelo k +Z.
import { PI, dk, lp, mx, nz2, q4, V3 } from './props-street';
import { Kresli, Svetlo, slovnik, nos, zatek, kv, valec, svitidlo, mriz, zabradli as zabr, lano } from './dominanty';
const KOV = '#6d7470',
  DR = '#8a6c49';
export const DEF_MESTO = slovnik({
  tribuna: { w: 12, d: 5, h: 4.4, solid: true, cs: 'Tribuna' },
  branka: { w: 4, d: 2, h: 2.5, solid: true, cs: 'Branka' },
  reflektor: { w: 2, d: 2, h: 15, solid: true, cs: 'Reflektor' },
  zabradli: { w: 4, d: 1, h: 1.15, solid: true, cs: 'Zábradlí' },
  molo: { w: 3, d: 8, h: 0.5, solid: false, cs: 'Molo' },
  strasak: { w: 1, d: 1, h: 2.1, solid: true, cs: 'Strašák' }
});
type K = keyof typeof DEF_MESTO;
export const SVETLA_MESTO: Partial<Record<K, Svetlo>> = {
  reflektor: { color: 0xdfe9ff, int: 70, dist: 22, y: 13.2, z: 2.4 }
};
export const MESTSKE: Record<K, Kresli> = {
  // dřevěné lavice na ocelovém roštu, uprostřed budka hlasatele
  tribuna(g, r, o) {
    const s = r.f(0, 40),
      Z = zatek(KOV, { s, f: 1.4 }),
      D = zatek(DR, { s, f: 2.2, k: 0.5 }),
      n = 6;
    for (let i = 0; i <= 4; i++) {
      const x = lp(-5.8, 5.8, i / 4);
      nos(g, [x, 0, 2.2], [x, 2.75, -2.2], 0.12, 0.16, Z, { n: 3 });
      nos(g, [x, 0, -2.2], [x, 2.75, -2.2], 0.12, 0.12, Z, { n: 2 });
      nos(g, [x, 0, 0], [x, 1.35, 0], 0.1, 0.1, Z);
      if (i < 4) nos(g, [x, 0.2, -2.2], [x + 2.9, 2.6, -2.2], 0.07, 0.07, Z, { cap: false });
    }
    for (let i = 0; i < n; i++) {
      const y = 0.42 + i * 0.44,
        z = 2 - i * 0.78;
      for (let k = 0; k < 3; k++) {
        const a = lp(-5.9, 5.9, k / 3),
          b = lp(-5.9, 5.9, (k + 1) / 3) - 0.05;
        // některá prkna už někdo spálil
        if (!r.ch(o.broken ? 0.45 : 0.13)) nos(g, [a, y + 0.3, z], [b, y + 0.3, z], 0.34, 0.05, D, { n: 4 });
        if (!r.ch(o.broken ? 0.3 : 0.06)) nos(g, [a, y, z + 0.3], [b, y, z + 0.3], 0.42, 0.05, D, { n: 4 });
      }
    }
    // budka
    const B = zatek('#7f8f93', { s, f: 1.2 });
    kv(g, 0, 2.62, -1.9, 2.4, 1.5, 1.1, B, { b: 0.02 });
    q4(g, [-1, 3.2, -1.34], [1, 3.2, -1.34], [1, 3.85, -1.34], [-1, 3.85, -1.34], '#141b20', undefined, '#26333a');
    nos(g, [-1.35, 4.2, -1.9], [1.35, 4.2, -1.9], 1.35, 0.07, Z, { n: 3 });
    zabr(
      g,
      [
        [-5.9, 2.75, -2.25],
        [-1.3, 2.75, -2.25]
      ],
      0.9,
      Z,
      { krok: 1.5 }
    );
    zabr(
      g,
      [
        [1.3, 2.75, -2.25],
        [5.9, 2.75, -2.25]
      ],
      0.9,
      Z,
      { krok: 1.5 }
    );
  },
  branka(g, r) {
    const s = r.f(0, 40),
      B = zatek('#ddd8c8', { s, f: 2.4, k: 0.4 }),
      A: V3[] = [
        [-1.8, 0, 0.5],
        [-1.8, 2.3, 0.5],
        [1.8, 2.3, 0.5],
        [1.8, 0, 0.5]
      ];
    for (let i = 0; i < 3; i++) valec(g, A[i], A[i + 1], 0.1, B, 7);
    for (const x of [-1.8, 1.8]) {
      valec(g, [x, 2.3, 0.5], [x, 1.9, -0.3], 0.035, B, 5);
      valec(g, [x, 1.9, -0.3], [x, 0, -0.7], 0.035, B, 5);
    }
    // síť: půlka chybí
    for (let i = 0; i < 9; i++) {
      const x = lp(-1.7, 1.7, i / 8);
      if (r.ch(0.7)) lano(g, [x, 2.28, 0.48], [x, r.f(0.02, 0.9), -0.62], 0.12, 0.012, '#a9a697', 4);
    }
    for (let i = 0; i < 4; i++) if (r.ch(0.7)) lano(g, [-1.75, 0.5 + i * 0.45, -0.5 + i * 0.12], [1.75, 0.5 + i * 0.45, -0.5 + i * 0.12], 0.1, 0.012, '#a9a697', 6);
  },
  // příhradový stožár se šesti světly nakloněnými na hřiště
  reflektor(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      Z = zatek('#7b807c', { s, f: 1 });
    kv(g, 0, 0, 0, 1.6, 0.35, 1.6, zatek('#8d897d', { s, f: 2 }), { b: 0.03 });
    for (const [x, z] of [
      [-0.55, -0.55],
      [0.55, -0.55],
      [0.55, 0.55],
      [-0.55, 0.55]
    ])
      nos(g, [x, 0.35, z], [x * 0.45, 12.6, z * 0.45], 0.09, 0.09, Z, { n: 5 });
    for (let i = 0; i < 9; i++) {
      const y = 0.6 + i * 1.33,
        k = lp(0.55, 0.25, i / 9),
        q = lp(0.55, 0.25, (i + 1) / 9);
      for (const a of [0, 1, 2, 3]) {
        g.push().ry((a * PI) / 2);
        nos(g, [-k, y, k], [q, y + 1.33, q], 0.04, 0.04, Z, { cap: false });
        nos(g, [-k, y, k], [k, y, k], 0.04, 0.04, Z, { cap: false });
        g.pop();
      }
    }
    kv(g, 0, 12.5, 0.1, 2, 0.12, 0.9, Z, { b: 0.01 });
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++) {
        g.push()
          .t(-0.66 + i * 0.66, 13 + j * 0.72, 0.38)
          .rx(0.42);
        const sviti = on && !(i === 2 && j === 1);
        kv(g, 0, -0.26, -0.12, 0.56, 0.54, 0.26, dk('#454b4c', 1 - 0.2 * nz2(i, j + s)), { b: 0.02 });
        q4(
          g,
          [-0.24, -0.22, 0.03],
          [0.24, -0.22, 0.03],
          [0.24, 0.22, 0.03],
          [-0.24, 0.22, 0.03],
          sviti ? '#f4f7ff' : mx('#39434a', '#6b7a82', r.f(0, 1)),
          undefined,
          undefined,
          undefined,
          sviti ? 1.5 : 0,
          0.02
        );
        g.pop();
      }
    void svitidlo;
  },
  zabradli(g, r, o) {
    const s = r.f(0, 40),
      L = zatek('#3d4a4e', { s, f: 2 });
    for (const x of [-1.9, 1.9]) kv(g, x, 0, 0, 0.34, 0.95, 0.34, zatek('#9a9588', { s, f: 2.4 }), { b: 0.03 });
    for (const y of [0.22, 0.88]) nos(g, [-1.75, y, 0], [1.75, y, 0], 0.07, 0.07, L, { n: 3 });
    for (let i = 0; i < 11; i++) {
      if (r.ch(o.broken ? 0.5 : 0.06)) continue;
      const x = lp(-1.6, 1.6, i / 10);
      nos(g, [x, 0.22, 0], [x + (r.ch(0.08) ? 0.08 : 0), 0.88, 0], 0.035, 0.035, L, { cap: false });
      if (i % 2) kv(g, x, 0.5, 0, 0.11, 0.11, 0.05, L, { plain: true });
    }
    void mriz;
  },
  molo(g, r) {
    const s = r.f(0, 40),
      D = zatek('#77644a', { s, f: 2, k: 0.5 });
    for (const x of [-1.2, 1.2])
      for (let i = 0; i < 4; i++) valec(g, [x, -0.8, -3.4 + i * 2.3], [x, 0.5 + r.f(0, 0.25), -3.4 + i * 2.3], 0.11, zatek('#4f4231', { s: s + i, f: 2 }), 7);
    for (let i = 0; i < 24; i++) {
      if (r.ch(0.09)) continue;
      const z = -3.9 + i * 0.34;
      nos(g, [-1.4 + r.f(-0.08, 0.08), 0.3, z], [1.4 + r.f(-0.08, 0.08), 0.3 + r.f(-0.03, 0.03), z], 0.28, 0.06, D, { n: 3 });
    }
  },
  strasak(g, r) {
    const s = r.f(0, 40),
      K = zatek('#5a5348', { s, f: 3, k: 0.6 });
    nos(g, [0, 0, 0], [0.05, 1.95, 0], 0.07, 0.07, '#6b5539', { n: 2 });
    nos(g, [-0.62, 1.38, 0], [0.62, 1.45, 0], 0.06, 0.06, '#6b5539', { n: 2 });
    kv(g, 0.02, 0.72, 0, 0.46, 0.76, 0.26, K, { b: 0.05 });
    for (const d of [-1, 1]) nos(g, [d * 0.2, 1.38, 0], [d * 0.6, 1.36 - r.f(0, 0.1), 0], 0.16, 0.2, K, { n: 2 });
    kv(g, 0.04, 1.55, 0, 0.26, 0.3, 0.26, zatek('#b9a680', { s, f: 4 }), { b: 0.06 });
    kv(g, 0.04, 1.82, 0, 0.46, 0.05, 0.46, '#3c342a', { b: 0.02 });
    kv(g, 0.04, 1.86, 0, 0.26, 0.16, 0.26, '#3c342a', { b: 0.03 });
  }
};

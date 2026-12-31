// Památky z výprav, které mají vlastní podobu: šňůra bot, teploměr, periskop na dvoře, pneumatika na laně a tryska rakety.
// Počátek = střed půdorysu na zemi, čelo k +Z.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { PI, dk, lp, nz, nz2, type V3 } from './props-street';
import { drev } from './props-kraje';
import { rot } from './dominanty';
import { B2, KOV, dil, had, lat, tyc } from './auta-dily';
type O = { on?: boolean; broken?: boolean; txt?: string };
export const DEF_PAMATKY = {
  snura_bot: { w: 4, d: 1, h: 2.1, solid: true, cs: 'Šňůra s botami' },
  teplomer: { w: 1, d: 1, h: 2.3, solid: true, cs: 'Teploměr' },
  periskop_dvur: { w: 1, d: 1, h: 3.1, solid: true, cs: 'Periskop' },
  houpacka_pneu: { w: 3, d: 1, h: 2.9, solid: true, cs: 'Pneumatika na laně' },
  tryska: { w: 2, d: 2, h: 1.7, solid: true, cs: 'Tryska' }
};
/** Kolik párů na šňůře visí, než si pro ně někdo přijde. */
export const PARU = 7;
/** Válenka nebo holínka visící za poutko, špičkou k +Z. Počátek je nahoře u poutka. */
function bota(g: GB, r: Rng, c: string, lem: string | null, galose: boolean) {
  const v = r.f(0.34, 0.4),
    plst = (p: V3) => dk(c, 0.78 + 0.4 * nz2(p[0] * 9 + v * 30, p[1] * 8, p[2] * 9));
  // holeň, kolem kotníku trochu shrnutá
  rot(g, B2([0, -v, 0.066, -v, 0.074, -v + 0.05, 0.066, -v + 0.13, 0.072, -0.12, 0.08, -0.015, 0.07, 0, 0.055, -0.03]), plst, { seg: 9, e: -0.3 });
  // chodidlo: oblá špička
  g.push()
    .t(0, -v + 0.045, 0.085)
    .s(0.068, 0.056, 0.135);
  g.sph(1, c, { seg: 8, j: 0.12, e: -0.3 });
  g.pop();
  if (galose) {
    g.push()
      .t(0, -v + 0.016, 0.075)
      .s(0.077, 0.042, 0.152);
    g.sph(1, '#1c1b1a', { seg: 8, j: 0.1 });
    g.pop();
  }
  // vyšívaný proužek: podle vzoru si je lidé poznávali
  if (lem) {
    rot(g, B2([0.0745, -0.13, 0.077, -0.1]), lem, { seg: 9 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      lat(g, [Math.cos(a) * 0.077, -0.18, Math.sin(a) * 0.077, Math.cos(a + 0.6) * 0.077, -0.14, Math.sin(a + 0.6) * 0.077], 0.012, 0.012, lem);
    }
  }
}
export const PAMATKY: Record<string, (g: GB, r: Rng, o: O) => void> = {
  snura_bot(g, r, o) {
    const s = r.f(0, 40),
      D = drev('#84735c', s, 0.5),
      n = o.txt ? Math.max(0, Math.min(PARU, +o.txt || 0)) : PARU,
      y = (x: number) => 1.72 + 0.11 * (x / 1.75) ** 2;
    for (const q of [-1, 1]) {
      lat(g, [q * 1.82, 0, 0, q * 1.76, 2.05, 0], 0.09, 0.08, D, { n: 2 });
      lat(g, [q * 1.5, 0, 0.02, q * 1.78, 0.75, 0.01], 0.06, 0.06, D);
      dil(g, q * 1.82, 0, 0, 0.3, 0.09, 0.28, '#6a675f', { b: 0.03 });
      rot(g.push().t(q * 1.765, 1.8, 0), B2([0.066, 0, 0.066, 0.05]), '#3b3a36', { seg: 8 });
      g.pop();
    }
    had(g, [-1.76, y(1.75), 0, -0.9, y(0.9), 0, 0, y(0), 0, 0.9, y(0.9), 0, 1.76, y(1.75), 0], 14, 0.012, '#a8997c', { seg: 4 });
    // kolíky visí pořád, boty mizí od kraje: každý si vzal ty svoje
    const mizi = [2, 5, 0, 4, 6, 1, 3].slice(0, PARU - n),
      BARVY = ['#5b5650', '#8a7a64', '#c9c2b2', '#3a3734', '#7a5a40', '#96908a', '#4c4238'],
      LEM = ['#a83a2c', null, '#2f5a8a', '#c9a23a', null, '#a83a2c', '#4f7a4a'];
    for (let i = 0; i < PARU; i++) {
      const x = -1.38 + i * 0.46,
        Y = y(x);
      for (const k of [-1, 1]) dil(g, x + k * 0.08, Y - 0.05, 0, 0.022, 0.085, 0.026, '#b89a6a');
      const c = BARVY[i],
        lem = LEM[i],
        gal = r.ch(0.4),
        dolu = r.f(0.06, 0.13),
        ry = r.f(-0.35, 0.35);
      if (mizi.includes(i)) continue;
      for (const k of [-1, 1]) {
        tyc(g, [x + k * 0.08, Y - 0.01, 0, x + k * 0.09, Y - dolu, 0], 0.006, '#d6cdb8', { seg: 4 });
        g.push()
          .t(x + k * 0.095, Y - dolu, 0)
          .ry(ry + k * 0.18)
          .rx(0.12);
        bota(g, r, c, lem, gal);
        g.pop();
      }
    }
  },
  teplomer(g, r) {
    const s = r.f(0, 40),
      D = drev('#7d6c55', s, 0.5),
      B = (p: V3) => dk('#e8e1cc', 0.84 + 0.22 * nz(p[1] * 5 + s, p[0] * 12)),
      Y = (t: number) => 0.98 + ((t + 70) / 110) * 0.98;
    // natočený k cestě, ať se na něj dá podívat už zdálky
    g.push().ry(PI / 4);
    lat(g, [0, 0, -0.07, 0, 2.06, -0.07], 0.12, 0.1, D, { n: 3 });
    dil(g, 0, 0, -0.07, 0.4, 0.1, 0.36, '#6a675f', { b: 0.03 });
    // stříška z plechu a široká deska se stupnicí
    for (const q of [-1, 1]) lat(g, [0, 2.3, 0.03, q * 0.38, 2.1, 0.03], 0.36, 0.02, '#6f7a74', { up: [0, 1, 0], e: KOV * 0.5 });
    dil(g, 0, 0.74, 0.02, 0.54, 1.34, 0.06, B, { b: 0.012 });
    // dílky po pěti, po deseti delší; nula je přes celou šířku, mráz modře a teplo červeně
    for (let t = -70; t <= 40; t += 5) {
      const w = t === 0 ? 0.48 : t % 10 ? 0.07 : 0.14;
      for (const q of t === 0 ? [0] : [-1, 1])
        dil(g, q * (0.07 + w / 2), Y(t) - 0.006, 0.053, w, t % 10 ? 0.01 : 0.016, 0.005, t < 0 ? '#28527a' : '#a8342a');
    }
    rot(g.push().t(0, 0, 0.062), B2([0.034, 0.92, 0.034, 1.98, 0, 2.01]), '#c9d3d1', { seg: 8, e: 0.05 });
    g.pop();
    // rtuť spadla pod čtyřicítku a tam zůstala
    dil(g, 0, 0.88, 0.088, 0.04, Y(-48) - 0.88, 0.014, '#c0261c');
    g.push().t(0, 0.87, 0.07);
    g.sph(0.062, '#c0261c', { seg: 9 });
    g.pop();
    // jinovatka v rozích desky
    for (const [x, y, w, h] of [
      [-0.2, 0.76, 0.13, 0.07],
      [0.2, 0.76, 0.1, 0.05],
      [0.22, 2.02, 0.08, 0.05]
    ])
      dil(g, x, y, 0.051, w, h, 0.008, '#f1f5f6', { b: 0.002 });
    g.pop();
  },
  periskop_dvur(g, r) {
    const s = r.f(0, 40),
      T = (p: V3) => dk('#4a5550', lp(0.68, 1.18, nz(p[1] * 3 + s, p[0] * 9)));
    g.push().ry(PI / 4);
    // betonová skruž, do které ho zasadili, a příruba se šrouby
    rot(g, B2([0, 0, 0.45, 0, 0.45, 0.2, 0.41, 0.25, 0, 0.25]), (p: V3) => dk('#8b877d', 0.8 + 0.3 * nz2(p[0] * 5 + s, p[1] * 5, p[2] * 5)), {
      seg: 14
    });
    rot(g, B2([0, 0.25, 0.26, 0.25, 0.26, 0.31, 0, 0.31]), '#5c5a52', { seg: 12, e: KOV });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      rot(g.push().t(Math.cos(a) * 0.21, 0.31, Math.sin(a) * 0.21), B2([0.022, 0, 0.022, 0.025, 0, 0.025]), '#7b4a30', { seg: 6 });
      g.pop();
    }
    rot(g, B2([0.12, 0.31, 0.12, 1.5, 0.095, 1.56, 0.095, 2.55, 0.07, 2.6, 0.07, 2.92]), T, { seg: 14, e: KOV * 0.6 });
    for (const y of [0.9, 1.62, 2.1]) rot(g, B2([y > 1.56 ? 0.11 : 0.135, y, y > 1.56 ? 0.11 : 0.135, y + 0.05]), '#8a7a4a', { seg: 14, e: KOV });
    // hlavice s průzorem: dívá se stejným směrem jako okulár, jen o dva metry výš
    dil(g, 0, 2.86, 0.02, 0.2, 0.2, 0.24, T, { b: 0.03, e: KOV * 0.5 });
    g.push()
      .t(0, 2.96, 0.142)
      .rx(PI / 2);
    rot(g, B2([0.075, -0.01, 0.075, 0.02, 0.06, 0.03, 0, 0.018]), (p: V3) => (Math.hypot(p[0], p[2]) < 0.062 ? dk('#4a7f96', 1) : dk('#2a2b27', 1)), {
      seg: 12,
      e: 0.1
    });
    g.pop();
    // okulár a sklopná madla
    dil(g, 0, 1.18, 0.12, 0.28, 0.24, 0.24, '#30332e', { b: 0.03, e: KOV * 0.5 });
    for (const x of [-0.065, 0.065]) {
      g.push()
        .t(x, 1.31, 0.24)
        .rx(PI / 2);
      rot(g, B2([0.045, 0, 0.052, 0.09, 0.04, 0.11, 0, 0.08]), (p: V3) => dk(p[1] > 0.075 ? '#34586a' : '#1c1b18', 1), { seg: 10, e: 0.1 });
      g.pop();
    }
    for (const q of [-1, 1]) tyc(g, [q * 0.13, 1.25, 0.08, q * 0.38, 1.22, 0.12, q * 0.42, 1.1, 0.16], 0.024, '#241f1a', { seg: 7 });
    g.pop();
  },
  houpacka_pneu(g, r) {
    const s = r.f(0, 40),
      D = drev('#7c6a52', s, 0.5);
    for (const q of [-1, 1]) {
      for (const z of [-0.42, 0.42]) lat(g, [q * 1.36, 0, z, q * 1.24, 2.74, z * 0.12], 0.11, 0.1, D, { n: 3 });
      lat(g, [q * 1.32, 0.95, -0.28, q * 1.32, 0.95, 0.28], 0.07, 0.07, D);
    }
    lat(g, [-1.45, 2.74, 0, 1.45, 2.74, 0], 0.13, 0.13, D, { n: 4 });
    // provaz omotaný kolem břevna a pneumatika, kterou drží
    rot(
      g
        .push()
        .t(-0.03, 2.74, 0)
        .rz(PI / 2),
      B2([0.095, -0.05, 0.1, 0, 0.095, 0.05]),
      '#b7a67f',
      { seg: 9 }
    );
    g.pop();
    tyc(g, [0, 2.68, 0, 0.03, 1.32, 0.05], 0.02, (p: V3) => dk('#b7a67f', 0.8 + 0.4 * (Math.sin(p[1] * 70) > 0 ? 1 : 0)), { seg: 6 });
    g.push()
      .t(0.03, 0.94, 0.05)
      .ry(0.35)
      .rx(PI / 2);
    rot(
      g,
      B2([0.21, -0.075, 0.3, -0.1, 0.375, -0.08, 0.395, 0, 0.375, 0.08, 0.3, 0.1, 0.21, 0.075, 0.24, 0, 0.21, -0.075]),
      (p: V3) => dk('#2b2a28', 0.85 + 0.45 * (Math.hypot(p[0], p[2]) > 0.37 && Math.sin(Math.atan2(p[2], p[0]) * 26) > 0.2 ? 1 : 0) * 0.6),
      { seg: 22 }
    );
    g.pop();
    // vyšlapaná jamka pod nohama
    rot(g, B2([0.55, 0.003, 0, 0.006]), '#4d4335', { seg: 14, e: -0.8 });
  },
  tryska(g, r) {
    const s = r.f(0, 40),
      K = (p: V3) => dk('#8a7f78', lp(0.6, 1.2, nz(p[1] * 4 + s, Math.atan2(p[2], p[0]) * 5)));
    // stojí na okraji zvonu, hrdlem vzhůru
    for (const [x, z, a] of [
      [-0.5, 0.35, 0.3],
      [0.5, 0.35, -0.4],
      [0, -0.62, 1.4]
    ])
      g.at(x, 0, z, g => g.box(0.5, 0.1, 0.16, '#6b563c', { j: 0.1 }), a);
    g.push().t(0, 0.1, 0);
    rot(g, B2([0.82, 0, 0.78, 0.14, 0.68, 0.42, 0.52, 0.7, 0.33, 0.94, 0.2, 1.06, 0.19, 1.14, 0.29, 1.28, 0.32, 1.42, 0.3, 1.5, 0, 1.52]), K, {
      seg: 22,
      e: KOV * 0.6
    });
    // žebra chlazení a ožehnutý okraj
    for (const [R, y] of [
      [0.79, 0.12],
      [0.7, 0.38],
      [0.56, 0.64],
      [0.36, 0.91]
    ])
      rot(g, B2([R, y, R + 0.025, y + 0.02, R - 0.012, y + 0.05]), '#5a4a44', { seg: 22, e: KOV });
    rot(g, B2([0.835, 0, 0.835, 0.05, 0.8, 0.06]), '#2c2624', { seg: 22 });
    // potrubí uříznuté pilou
    had(g, [0.28, 1.36, 0.1, 0.5, 1.3, 0.2, 0.58, 1.05, 0.24, 0.6, 0.82, 0.24], 8, 0.05, '#a8763a', { seg: 7, e: KOV });
    had(g, [-0.26, 1.32, -0.12, -0.46, 1.36, -0.24, -0.5, 1.5, -0.27], 6, 0.04, '#7d8078', { seg: 7, e: KOV });
    g.pop();
  }
};

// Věci, podle kterých se zdálky pozná, že se někde bydlí: lampa u dveří, prádlo, sněhulák, kočárek, uhlí na zimu.
// A lešení: dům, který teprve roste. Počátek = střed půdorysu na zemi, čelo k +Z.
import { PI, dk, disc, lp, mx, nz, blob, mound, patch, pipe, V3 } from './props-street';
import { Kresli, Svetlo, slovnik, zatek, kv, valec, svitidlo, lano, nos, napis, zebrik, zar, rot } from './dominanty';
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { jeSnih } from './sezona';
const TAU = PI * 2,
  KOV = '#6d7470',
  DR = '#7f6343';
/** Plamen svíčky: kapka, která svítí sama. */
/** První svíčka: poloměr, výška, talířek a plamen v metrech. V bytě i při pohledu z očí je to jedna a tatáž. */
export const SVICKA = { r: 0.0225, h: 0.155, talir: 0.082, plamen: 0.1 };
const plamen = (g: GB, x: number, y: number, z: number, k0 = 1) => {
  const [k, e] = zar('#ffc061', 2, 0.5);
  g.push().t(x, y, z);
  rot(
    g,
    [
      [0.003 * k0, -0.045 * k0],
      [0.018 * k0, -0.012 * k0],
      [0.012 * k0, 0.03 * k0],
      [0, 0.075 * k0]
    ],
    k,
    { seg: 7, e, j: 0 }
  );
  g.pop();
};
/** Sněhulák po oblevě: kaluž, hrnec, mrkev, uhlíky, větve místo rukou a krabička, kterou schovával. */
const roztaty = (g: GB, r: Rng) => {
  g.push()
    .t(0, 0.02, 0)
    .rx(-PI / 2);
  disc(g, 0.62, '#3f4a50', { seg: 16, e: -0.9, ry: 0.5 });
  g.pop();
  mound(g, 0.34, 0.28, 0.07, '#c3ced6', { s: 3 });
  g.push().t(-0.2, 0.1, 0.05).rz(1.9).rx(0.2);
  valec(g, [0, 0, 0], [0.02, 0.21, 0], 0.17, zatek('#58708a', { s: 4, f: 4 }), 11, { R2: 0.15 });
  g.pop();
  valec(g, [0.18, 0.05, 0.24], [0.38, 0.045, 0.32], 0.032, '#c56a26', 7, { R2: 0.006 });
  for (let i = 0; i < 5; i++) {
    g.push().t(r.f(-0.3, 0.35), 0.04, r.f(0.05, 0.4));
    blob(g, 0.028, 0.026, 0.024, '#17150f', { seg: 5, n: 3 });
    g.pop();
  }
  for (const [x, z, a] of [
    [0.3, -0.25, 0.5],
    [-0.4, -0.2, 2.2]
  ])
    pipe(
      g,
      [
        [x, 0.04, z],
        [x + Math.cos(a) * 0.25, 0.06, z + Math.sin(a) * 0.25],
        [x + Math.cos(a + 0.3) * 0.5, 0.04, z + Math.sin(a + 0.3) * 0.5]
      ],
      [0.018, 0.013, 0.008],
      '#4a3826',
      { seg: 5 }
    );
  kv(g.push().t(0.12, 0.06, -0.02).ry(0.4), 0, 0, 0, 0.22, 0.13, 0.16, '#7a3f34', { b: 0.012 });
  g.pop();
};
export const DEF_DOMOV = slovnik({
  svicka: { w: 1, d: 1, h: 1.15, solid: true, cs: 'Svíčka v okně' },
  prijimac: { w: 1, d: 1, h: 1.15, solid: true, cs: 'Rádio na kliku' },
  lampa_vchod: { w: 1, d: 1, h: 2.7, solid: true, cs: 'Lampa u dveří' },
  roura: { w: 1, d: 1, h: 6.4, solid: true, cs: 'Komín z kotelny' },
  snura: { w: 6, d: 1, h: 2.1, solid: false, cs: 'Šňůra s prádlem' },
  snehulak: { w: 1, d: 1, h: 1.7, solid: true, cs: 'Sněhulák' },
  kocarek_venku: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Kočárek' },
  sanky: { w: 1, d: 1, h: 0.4, solid: false, cs: 'Sáňky' },
  uhli_dvur: { w: 2, d: 2, h: 1, solid: true, cs: 'Uhlí na zimu' },
  leseni: { w: 5, d: 1, h: 9, solid: true, cs: 'Lešení' },
  tabule_dum: { w: 2, d: 1, h: 2.3, solid: true, cs: 'Tabule stavby' },
  hracky_venku: { w: 2, d: 1, h: 0.4, solid: false, cs: 'Hračky' }
});
type K = keyof typeof DEF_DOMOV;
export const SVETLA_DOMOV: Partial<Record<K, Svetlo>> & { mapa_svaz: Svetlo } = {
  mapa_svaz: { color: 0xffa04a, int: 3.4, dist: 5.5, y: 1.6, z: 0.25 },
  svicka: { color: 0xff9440, int: 15, dist: 9.5, y: 1.55, z: 0.34, flicker: 0.34 },
  prijimac: { color: 0xffa040, int: 1.6, dist: 3.4, y: 0.92, z: 0.45 },
  lampa_vchod: { color: 0xffb35a, int: 26, dist: 10, y: 2.45, z: 0.42 },
  tabule_dum: { color: 0xffb35a, int: 7, dist: 6, y: 2.2, z: 0.5 }
};
const PRADLO = ['#c9c3b2', '#b7c3c9', '#a8564a', '#6d86a0', '#d6cfae', '#7f9468', '#c49a52', '#8d6f8e', '#d9d4c8'];
export const DOMOVNI: Record<K, Kresli> = {
  // Okno do ulice v rozříznuté přední zdi: podezdívka, parapet, spodek rámu a na něm první svíčka. Míry i rozložení jsou stejné
  // jako při pohledu z očí (pohled-ven.ts), sklo je na hraně dlaždice, a stejně velká je i svíčka: SVICKA platí pro oba.
  svicka(g, r, o) {
    const s = r.f(0, 40),
      BILA = '#a9a291',
      V = 0.895,
      SX = 0.2,
      SZ = -0.19,
      lat = (x: number, y: number, w: number, h: number) => kv(g, x, y, -0.5, w, h, 0.07, BILA, { b: 0.006, top: '#6b665a' });
    kv(g, 0, 0.5, -0.43, 1.94, 0.355, 0.245, (p: V3) => dk('#7f7b70', 0.82 + 0.3 * nz(p[0] * 5 + s, p[1] * 7)), { plain: true });
    // plech venku a prkno parapetu uvnitř
    kv(g, 0, 0.838, -0.62, 1.9, 0.016, 0.15, '#7d8488', { rx: -0.16, plain: true });
    kv(g, 0, 0.862, -0.22, 1.96, 0.033, 0.4, (p: V3) => dk(BILA, 0.88 + 0.22 * nz(p[0] * 4 + s, p[2] * 9)), { b: 0.008, top: '#b6ae9c' });
    for (let i = 0; i < 9; i++)
      kv(g, r.f(-0.9, 0.9), V, r.f(-0.36, -0.06), r.f(0.02, 0.07), 0.0015, r.f(0.006, 0.02), '#7c705c', { ry: r.f(-0.4, 0.4), plain: true });
    lat(0, V - 0.01, 1.8, 0.065);
    for (const x of [-0.87, 0.87]) lat(x, V + 0.05, 0.07, 0.27);
    lat(-0.29, V + 0.05, 0.055, 0.27);
    // talířek, svíčka se steklinami, krabička sirek a hrnek, který tu někdo nechal
    g.push().t(SX, 0, SZ);
    rot(
      g,
      [
        [0.05, V + 0.004],
        [SVICKA.talir, V + 0.019],
        [SVICKA.talir - 0.006, V + 0.02],
        [0.046, V + 0.009],
        [0, V + 0.009]
      ],
      '#b9b6a8',
      { seg: 14, j: 0 }
    );
    const { r: SR, h: SH } = SVICKA;
    valec(g, [0, V + 0.008, 0], [0, V + SH, 0], SR, '#d9cba6', 10);
    for (let i = 0; i < 5; i++)
      valec(
        g,
        [Math.cos(i * 1.3) * SR, V + SH * 0.48 - nz(i, s) * 0.05, Math.sin(i * 1.3) * SR],
        [Math.cos(i * 1.3) * SR * 0.93, V + SH * 0.98, Math.sin(i * 1.3) * SR * 0.93],
        SR * 0.26,
        '#dfd2ae',
        5
      );
    valec(g, [0, V + SH, 0], [0.002, V + SH + 0.02, 0], 0.003, '#1c1512', 4);
    if (o.on) plamen(g, 0.002, V + SH + 0.05, 0, SVICKA.plamen / 0.12);
    g.pop();
    kv(g, SX + 0.2, V, SZ + 0.02, 0.07, 0.019, 0.047, '#8a5a34', { ry: 0.5, b: 0.004, top: '#b8482f' });
    valec(g, [-0.5, V, -0.17], [-0.5, V + 0.1, -0.17], 0.044, '#5b7f88', 10);
    pipe(
      g,
      [
        [-0.54, V + 0.08, -0.17],
        [-0.575, V + 0.07, -0.17],
        [-0.575, V + 0.035, -0.17],
        [-0.54, V + 0.025, -0.17]
      ] as V3[],
      0.007,
      '#5b7f88',
      { seg: 5 }
    );
  },
  // stolní přijímač na stoličce: bakelit, zlatá stupnice a klika na boku
  prijimac(g, r, o) {
    const s = r.f(0, 40),
      B = (p: V3) => dk('#4a2c1a', 0.8 + 0.5 * nz(p[0] * 14 + s, p[1] * 5 + p[2] * 9));
    for (const x of [-0.27, 0.27]) for (const z of [-0.17, 0.17]) valec(g, [x * 1.06, 0, z * 1.06], [x, 0.48, z], 0.024, DR, 6);
    kv(g, 0, 0.48, 0, 0.68, 0.035, 0.46, '#7a5c38', { b: 0.012 });
    kv(g, 0, 0.515, -0.02, 0.6, 0.38, 0.3, B, { b: 0.045 });
    // stupnice, brokát reproduktoru, knoflíky
    const [k, e] = zar('#ff9a3c', 0.7, 0.35);
    kv(g, 0, 0.79, 0.135, 0.5, 0.062, 0.012, o.on ? k : '#5a4526', { plain: true, e: o.on ? e : 0 });
    for (let i = 0; i < 12; i++) kv(g, -0.225 + i * 0.041, 0.8, 0.143, 0.004, i % 3 ? 0.018 : 0.034, 0.004, '#2a170a', { plain: true });
    kv(g, 0.06, 0.792, 0.146, 0.007, 0.058, 0.004, '#b8301c', { plain: true });
    kv(g, 0, 0.59, 0.133, 0.42, 0.17, 0.01, (p: V3) => mx('#8d7448', '#5d4a2c', Math.sin(p[0] * 130) * Math.sin(p[1] * 130) > 0 ? 0.6 : 0), {
      b: 0.004
    });
    for (const x of [-0.25, 0.25]) valec(g, [x, 0.62, 0.13], [x, 0.62, 0.175], 0.032, '#d3bf8c', 11);
    // zelené oko: tentýž přístroj, který hráč uvidí zblízka
    const [zk, ze] = zar('#52f0a0', 0.8, 0.4);
    valec(g, [0, 0.675, 0.13], [0, 0.675, 0.146], 0.044, '#b08c46', 12);
    valec(g, [0, 0.675, 0.14], [0, 0.675, 0.15], 0.032, o.on ? zk : '#1d2a22', 12, { e: o.on ? ze : 0 });
    // klika, kterou se natáčí
    pipe(
      g,
      [
        [0.3, 0.66, -0.02],
        [0.36, 0.66, -0.02],
        [0.37, 0.56, 0.03],
        [0.44, 0.56, 0.03]
      ] as V3[],
      0.012,
      KOV,
      { seg: 6, cap: true }
    );
    valec(g, [0.42, 0.56, 0.03], [0.5, 0.56, 0.03], 0.022, '#2b1c12', 7);
    pipe(
      g,
      [
        [-0.24, 0.89, -0.12],
        [-0.33, 1.15, -0.13],
        [-0.36, 1.7, -0.14]
      ] as V3[],
      0.005,
      '#9a9c94',
      { seg: 4 }
    );
  },
  // petrolejářský plechový klobouk na trubce: svítí na schod a na toho, kdo klepe
  // plechový komín: ze sklepního okénka kolenem ven a po zdi nahoru, kolem je začouzeno
  roura(g, r) {
    const s = r.f(0, 40),
      P = zatek('#7b7f7c', { s, f: 2.4 }),
      z = -0.24;
    kv(g, 0, 0, -0.42, 0.62, 0.52, 0.1, '#3a3630', { b: 0.02 });
    kv(g, 0, 0.09, -0.36, 0.42, 0.34, 0.06, '#8d9491', { b: 0.02 });
    pipe(
      g,
      [
        [0, 0.27, -0.36],
        [0, 0.29, -0.2],
        [0, 0.42, -0.12],
        [0, 0.6, z + 0.06],
        [0, 0.8, z]
      ] as V3[],
      0.115,
      P,
      { seg: 10 }
    );
    // díly nasazené do sebe: každý má nahoře límec a jinou patinu
    for (let i = 0; i < 6; i++) {
      const y = 0.78 + i * 0.92;
      valec(g, [0, y, z], [0, y + 0.92, z], 0.112, zatek(dk('#8a8f8c', 0.86 + 0.24 * nz(i * 3 + s, 1)), { s: s + i, f: 2 }), 11);
      valec(g, [0, y + 0.86, z], [0, y + 0.94, z], 0.13, '#6a6e6b', 11);
      if (i % 2 === 0) kv(g, 0, y + 0.5, z - 0.14, 0.3, 0.05, 0.16, '#4a4d4a', { b: 0.008 });
    }
    // stříška proti sněhu a saze pod ní
    valec(g, [0, 6.0, z], [0, 6.3, z], 0.116, '#25231f', 11);
    for (const a of [0.4, 2.5, 4.6])
      valec(g, [Math.cos(a) * 0.1, 6.24, z + Math.sin(a) * 0.1], [Math.cos(a) * 0.13, 6.42, z + Math.sin(a) * 0.13], 0.01, '#4a4d4a', 5);
    rot(
      g.push().t(0, 6.4, z),
      [
        [0.24, 0],
        [0.13, 0.06],
        [0, 0.12]
      ],
      '#5d625e',
      { seg: 11 }
    );
    g.pop();
  },
  lampa_vchod(g, r, o) {
    const P = zatek('#5d625c', { s: r.f(0, 40), f: 2 });
    kv(g, 0, 0, 0, 0.3, 0.16, 0.3, '#8a857a', { b: 0.03 });
    valec(g, [0, 0.1, 0], [0, 2.55, 0], 0.045, P, 8);
    pipe(
      g,
      [
        [0, 2.5, 0],
        [0, 2.68, 0.1],
        [0, 2.7, 0.3],
        [0, 2.62, 0.42]
      ] as V3[],
      0.03,
      P,
      { seg: 7, cap: true }
    );
    g.push().t(0, 2.5, 0.42);
    patch(
      g,
      12,
      2,
      (u, v) => {
        const a = -u * TAU,
          R = lp(0.25, 0.05, v);
        return [Math.cos(a) * R, lp(0, 0.15, v), Math.sin(a) * R];
      },
      zatek('#3f6a58', { s: r.f(0, 9), f: 3 }),
      { wrap: true, both: true }
    );
    g.pop();
    svitidlo(g, 0, 2.47, 0.42, 0.085, '#ffd08a', !!o.on, 2.2);
    if (o.on) kv(g, 0, 1.05, 0.05, 0.26, 0.34, 0.03, '#c9c0a4', { b: 0.01, rx: 0.02 });
  },
  // dvě tyče, provaz a na něm, co se zrovna vypralo
  snura(g, r) {
    const Y = 1.95,
      q = (t: number) => Y - 0.16 * Math.sin(t * PI);
    for (const x of [-2.8, 2.8]) {
      valec(g, [x, 0, 0], [x * 1.01, Y + 0.12, 0], 0.045, zatek(DR, { s: x }), 7);
      nos(g, [x - 0.02, Y, -0.32], [x - 0.02, Y, 0.32], 0.05, 0.05, DR);
    }
    for (const z of [-0.26, 0.26]) lano(g, [-2.8, Y, z], [2.8, Y, z], 0.16, 0.009, '#d8d2c0', 10);
    for (const z of [-0.26, 0.26]) {
      let x = -2.5 + r.f(0, 0.25);
      while (x < 2.3) {
        const w = r.f(0.34, 0.82),
          h = r.f(0.45, 1.05),
          c = r.pick(PRADLO),
          s = r.f(0, 40),
          kosile = w < 0.62 && r.ch(0.45),
          x0 = x;
        if (x0 + w > 2.5) break;
        patch(
          g,
          6,
          5,
          (u, v) => {
            const X = x0 + u * w,
              t = (X + 2.8) / 5.6,
              vl = Math.sin(u * PI * 3 + s) * 0.05 * (1 - v) + (nz(X * 2 + s, v * 2) - 0.5) * 0.09 * (1 - v);
            return [X, q(t) - (1 - v) * h, z + vl];
          },
          p => {
            const pruh = kosile ? 0 : Math.sin((p[0] + s) * 26) > 0.6 ? 0.14 : 0;
            return mx(dk(c, 0.86 + 0.14 * nz(p[0] * 3 + s, p[1] * 3)), '#8a8474', pruh);
          },
          { both: true, j: 0.02 }
        );
        if (kosile)
          for (const k of [0, 1])
            patch(
              g,
              2,
              3,
              (u, v) => [x0 + (k ? w : 0) + (u - 0.5) * 0.15 + (k ? 0.05 : -0.05), q((x0 + 2.8) / 5.6) - 0.04 - (1 - v) * h * 0.62, z + 0.02],
              dk(c, 0.8),
              { both: true }
            );
        for (const X of [x0 + 0.05, x0 + w - 0.05]) kv(g, X, q((X + 2.8) / 5.6) - 0.05, z, 0.025, 0.1, 0.035, '#a8895a', { plain: true });
        x += w + r.f(0.06, 0.34);
      }
    }
    // kýbl s kolíčky
    if (r.ch(0.7)) valec(g, [1.5, 0, 0.1], [1.5, 0.27, 0.1], 0.13, '#8d9a9c', 10, { R2: 0.17 });
  },
  snehulak(g, r, o) {
    if (o?.txt === 'roztaty' || !jeSnih()) return roztaty(g, r);
    const S = (p: V3) => mx('#dfe6ea', '#a9bccb', 0.45 * nz(p[0] * 4 + 3, p[1] * 4) + (p[1] < 0.2 ? 0.2 : 0)),
      k = (y: number, R: number, dx = 0) => {
        g.push().t(dx, y, 0);
        blob(g, R, R * 0.94, R, S, { seg: 12, n: 8, amp: 0.09, s: y * 7 });
        g.pop();
      };
    mound(g, 0.6, 0.55, 0.1, '#ccd8de', { s: 3 });
    k(0.36, 0.42);
    k(0.92, 0.3, 0.02);
    k(1.32, 0.21, 0.03);
    // tři koule, které na někoho čekají: tvář dostane, až když dětem někdo pomůže
    if (o?.txt === 'koule') {
      g.push().t(0.6, 0, 0.32);
      mound(g, 0.2, 0.17, 0.16, '#d5dfe4', { s: 7 });
      g.pop();
      return;
    }
    const cep = o?.txt?.startsWith('cepice') ? o.txt.slice(7) || 'usanka' : '';
    if (cep === 'kulich') {
      // pletený kulich s bambulí
      const V = zatek('#4f7394', { s: 6, f: 7 });
      g.push().t(0.03, 1.47, 0);
      blob(g, 0.2, 0.19, 0.2, V, { seg: 12, n: 7, pow: 0.8 });
      g.pop();
      valec(g, [0.03, 1.42, 0], [0.03, 1.5, 0], 0.212, '#c9bfa6', 13);
      g.push().t(0.04, 1.68, 0);
      blob(g, 0.065, 0.065, 0.065, '#d8cfb8', { seg: 8, n: 5, amp: 0.24, s: 4 });
      g.pop();
    } else if (cep === 'kepka') {
      // bekovka s kšiltem nad mrkví
      g.push().t(0.02, 1.5, -0.01).rx(0.06);
      blob(g, 0.225, 0.075, 0.235, '#5b5a4c', { seg: 12, n: 5, pow: 0.7 });
      g.pop();
      g.push().t(0.03, 1.45, 0.19).rx(0.22);
      blob(g, 0.14, 0.014, 0.1, '#4a493d', { seg: 10, n: 3 });
      g.pop();
    } else if (cep === 'satek') {
      // květovaný šátek uvázaný pod bradou
      const C = zatek('#9c3a34', { s: 9, f: 9 });
      g.push().t(0.03, 1.36, -0.05);
      blob(g, 0.225, 0.215, 0.2, C, { seg: 12, n: 7 });
      g.pop();
      for (const q of [-1, 1]) {
        g.push()
          .t(0.03 + q * 0.05, 1.13, 0.17)
          .rz(q * 0.5);
        blob(g, 0.028, 0.08, 0.02, C, { seg: 6, n: 4 });
        g.pop();
      }
    } else if (cep === 'papacha') {
      // papacha: vysoký beran
      g.push().t(0.03, 1.56, 0);
      blob(g, 0.205, 0.15, 0.205, '#2f2a26', { seg: 13, n: 7, pow: 0.55, amp: 0.16, s: 8 });
      g.pop();
    } else if (cep === 'tubetejka') {
      valec(g, [0.03, 1.45, 0], [0.03, 1.55, 0], 0.17, '#22352f', 12, { R2: 0.145 });
      valec(g, [0.03, 1.45, 0], [0.03, 1.47, 0], 0.174, '#c9bfa6', 12);
    } else if (cep) {
      // ušanka s uvázanýma ušima
      const F = '#4b3a2b',
        L = '#6d5a3c';
      g.push().t(0.03, 1.47, 0);
      blob(g, 0.2, 0.1, 0.2, L, { seg: 11, n: 5, pow: 0.7 });
      g.pop();
      g.push().t(0.04, 1.44, 0.15).rx(-0.25);
      blob(g, 0.16, 0.065, 0.055, F, { seg: 9, n: 5, amp: 0.2, s: 3 });
      g.pop();
      for (const q of [-1, 1]) {
        g.push()
          .t(0.03 + q * 0.2, 1.37, 0)
          .rz(q * 0.18);
        blob(g, 0.045, 0.14, 0.1, F, { seg: 8, n: 6, amp: 0.2, s: q + 5 });
        g.pop();
      }
    } else valec(g, [0.03, 1.47, 0], [0.05, 1.68, -0.02], 0.17, zatek('#58708a', { s: 4, f: 4 }), 11, { R2: 0.15 });
    // uhlíky a mrkev
    for (const [x, y] of [
      [-0.07, 1.37],
      [0.11, 1.38],
      [0, 1.0],
      [0.01, 0.86]
    ] as [number, number][]) {
      g.push().t(x, y, y > 1.2 ? 0.2 : 0.285);
      blob(g, 0.026, 0.026, 0.022, '#17150f', { seg: 5, n: 3 });
      g.pop();
    }
    valec(g, [0.03, 1.31, 0.18], [0.05, 1.29, 0.4], 0.032, '#c56a26', 7, { R2: 0.006 });
    for (const k2 of [-1, 1])
      pipe(
        g,
        [
          [k2 * 0.25, 0.98, 0],
          [k2 * 0.48, 1.12, 0.05],
          [k2 * 0.62, 1.02 + r.f(0, 0.25), 0.1]
        ] as V3[],
        [0.018, 0.013, 0.008],
        '#4a3826',
        { seg: 5 }
      );
    if (r.ch(0.8)) valec(g, [-0.5, 0.02, 0.24], [-0.63, 1.3, 0.1], 0.02, DR, 6);
  },
  kocarek_venku(g, r) {
    const c = r.pick(['#4f6a86', '#8a4a40', '#5d7a58']),
      L = zatek(c, { s: r.f(0, 30), f: 3 }),
      KR = '#b4b7b0';
    for (const [x, z] of [
      [-0.25, -0.27],
      [0.25, -0.27],
      [-0.25, 0.29],
      [0.25, 0.29]
    ] as [number, number][]) {
      g.push()
        .t(x, 0.19, z)
        .ry(PI / 2);
      const P = Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.17, Math.sin((i / 12) * TAU) * 0.17, 0] as V3);
      pipe(g, P, 0.02, '#23211d', { seg: 5 });
      for (let i = 0; i < 3; i++) nos(g, P[i * 2], P[i * 2 + 6], 0.012, 0.012, KR, { cap: false });
      g.pop();
    }
    for (const z of [-0.27, 0.29]) valec(g, [-0.25, 0.19, z], [0.25, 0.19, z], 0.014, KR, 6);
    for (const x of [-0.2, 0.2])
      pipe(
        g,
        [
          [x, 0.19, -0.27],
          [x, 0.31, -0.2],
          [x, 0.31, 0.22],
          [x, 0.19, 0.29]
        ] as V3[],
        0.018,
        KR,
        { seg: 6 }
      );
    // vana
    patch(
      g,
      12,
      5,
      (u, v) => {
        const a = -u * TAU,
          k = lp(0.55, 1, Math.sqrt(v));
        return [Math.cos(a) * 0.25 * k, 0.3 + v * 0.32, Math.sin(a) * 0.43 * k];
      },
      L,
      { wrap: true, both: true }
    );
    // střecha
    patch(
      g,
      8,
      4,
      (u, v) => {
        const a = PI * u,
          b = (v * PI) / 2.1;
        return [Math.cos(a) * 0.26, 0.6 + Math.sin(a) * 0.34 * Math.cos(b * 0.7), -0.06 - Math.sin(b) * 0.38 * (0.4 + 0.6 * Math.sin(a))];
      },
      L,
      { both: true }
    );
    pipe(
      g,
      [
        [-0.22, 0.56, 0.38],
        [-0.22, 0.9, 0.62],
        [0.22, 0.9, 0.62],
        [0.22, 0.56, 0.38]
      ] as V3[],
      0.018,
      KR,
      { seg: 6 }
    );
    g.push().t(0, 0.6, 0.08);
    blob(g, 0.2, 0.09, 0.3, '#d8d0bc', { seg: 9, n: 5, amp: 0.12 });
    g.pop();
  },
  sanky(g, r) {
    g.push().ry(r.f(-0.5, 0.5));
    for (const x of [-0.17, 0.17]) {
      pipe(
        g,
        [
          [x, 0.03, -0.42],
          [x, 0.025, 0.3],
          [x, 0.1, 0.46],
          [x, 0.24, 0.44]
        ] as V3[],
        0.018,
        '#7f8886',
        { seg: 5, cap: true }
      );
      for (const z of [-0.3, 0, 0.24]) nos(g, [x, 0.03, z], [x, 0.2, z], 0.028, 0.02, DR);
    }
    for (let i = 0; i < 5; i++) kv(g, -0.18 + i * 0.09, 0.2, -0.05, 0.075, 0.022, 0.86, dk('#a5743f', r.f(0.85, 1.05)), { b: 0.006 });
    pipe(
      g,
      [
        [-0.17, 0.22, 0.44],
        [0.02, 0.08, 0.7],
        [0.17, 0.22, 0.44]
      ] as V3[],
      0.008,
      '#b0a27c',
      { seg: 4 }
    );
    g.pop();
  },
  // hromada za prkny a lopata zapíchnutá do uhlí
  uhli_dvur(g, r) {
    const s = r.f(0, 40);
    for (const x of [-0.92, 0.92]) for (let i = 0; i < 3; i++) kv(g, x, i * 0.24, -0.1, 0.05, 0.22, 1.7, dk(DR, r.f(0.75, 1)), { b: 0.01 });
    for (let i = 0; i < 4; i++) kv(g, 0, i * 0.24, -0.93, 1.84, 0.22, 0.05, dk(DR, r.f(0.75, 1)), { b: 0.01 });
    g.push().t(0, 0, -0.1);
    mound(g, 0.92, 0.86, 0.72, p => dk('#141311', 0.6 + 0.9 * nz(p[0] * 9 + s, p[2] * 9 + p[1] * 5)), { seg: 18, n: 7, s, amp: 0.24, j: 0.14 });
    g.pop();
    for (let i = 0; i < 34; i++) {
      const a = r.f(0, TAU),
        R = r.f(0.1, 0.95);
      g.push()
        .t(Math.cos(a) * R, 0.06 + (1 - R) * 0.55, Math.sin(a) * R - 0.1)
        .ry(r.f(0, 3));
      blob(g, r.f(0.05, 0.1), r.f(0.04, 0.08), r.f(0.05, 0.1), dk('#1b1a17', r.f(0.7, 1.5)), { seg: 5, n: 3, pow: 0.6 });
      g.pop();
    }
    valec(g, [0.35, 0.42, 0.2], [0.62, 1.42, 0.55], 0.02, '#8f7248', 6);
    kv(g, 0.31, 0.24, 0.15, 0.2, 0.26, 0.02, KOV, { b: 0.01, rx: 0.32, rz: -0.24 });
  },
  // tři patra trubek a prken; opakuje se podél celého domu
  leseni(g, r) {
    const T = zatek('#6e746f', { s: r.f(0, 40), f: 2 }),
      X = [-2.3, 0, 2.3];
    for (const x of X) for (const z of [-0.4, 0.4]) valec(g, [x, 0, z], [x, 9, z], 0.035, T, 7);
    for (let p = 1; p <= 3; p++) {
      const y = p * 2.8;
      for (const z of [-0.4, 0.4]) {
        nos(g, [-2.35, y, z], [2.35, y, z], 0.05, 0.05, T);
        nos(g, [-2.35, y + 0.95, z], [2.35, y + 0.95, z], 0.04, 0.04, T);
      }
      for (let i = 0; i < 3; i++)
        if (!r.ch(0.12)) kv(g, r.f(-0.05, 0.05), y + 0.03, -0.26 + i * 0.26, 4.6, 0.04, 0.23, dk('#8d734c', r.f(0.8, 1.05)), { b: 0.008 });
      nos(g, [X[p % 2], y - 2.7, 0.4], [X[(p % 2) + 1], y, 0.4], 0.035, 0.035, T);
    }
    zebrik(g, [-1.7, 0, 0.05], [-1.3, 5.6, 0.05], 0.42, 15, DR);
    for (let i = 0; i < 3; i++) kv(g, r.f(-1, 2), 2.87, r.f(-0.2, 0.1), 0.3, 0.12, 0.16, '#9a5b40', { ry: r.f(0, 1), b: 0.01 });
  },
  tabule_dum(g, r, o) {
    for (const x of [-0.78, 0.78]) valec(g, [x, 0, 0], [x, 2.15, 0], 0.05, DR, 7);
    kv(g, 0, 0.95, 0.03, 1.8, 1.15, 0.06, zatek('#46604f', { s: r.f(0, 30), f: 2 }), { b: 0.015 });
    g.push().t(0, 1.72, 0.075);
    napis(g, 'СТРОИМ ДОМ', 0.15, '#e0d6b4', { hl: 0.01 });
    g.pop();
    for (let i = 0; i < 4; i++) kv(g, 0, 1.5 - i * 0.13, 0.065, 1.2 - (i % 3) * 0.18, 0.03, 0.01, '#b9b28f', { plain: true });
    pipe(
      g,
      [
        [0.78, 2.1, 0],
        [0.7, 2.26, 0.2],
        [0.2, 2.26, 0.46]
      ] as V3[],
      0.018,
      KOV,
      { seg: 5 }
    );
    svitidlo(g, 0.18, 2.2, 0.47, 0.06, '#ffd08a', !!o.on, 1.8);
  },
  // kyblík, bábovky, míč a lopatka, které tu někdo zapomněl
  hracky_venku(g, r) {
    mound(g, 0.8, 0.42, 0.2, '#b19a6a', { s: r.f(0, 9), seg: 12 });
    for (let i = 0; i < 4; i++)
      valec(g, [-0.55 + i * 0.3, 0.05, r.f(-0.1, 0.2)], [-0.55 + i * 0.3, 0.27, r.f(-0.1, 0.2)], 0.09, '#c2ab78', 8, { R2: 0.065 });
    valec(g, [0.7, 0, 0.25], [0.7, 0.2, 0.25], 0.09, '#a8483c', 10, { R2: 0.12 });
    g.push().t(-0.75, 0.14, -0.22);
    blob(g, 0.14, 0.14, 0.14, p => dk(Math.sin(p[1] * 22) > 0 ? '#c49a3a' : '#3f6a86', 1), { seg: 11, n: 7 });
    g.pop();
    valec(g, [0.42, 0.08, -0.05], [0.62, 0.36, -0.12], 0.012, '#8a4a40', 5);
  }
};

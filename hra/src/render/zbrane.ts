// POZOR, PROZRAZUJE: podoby pojmenovaných zbraní.
// Zbraň v ruce ukazuje, jak je dobrá: rezavá a omotaná hadrem, s koženou omotávkou, mosazí, svítilnou až po žhavou linku v barvě kraje.
// Volá se po postavení obyčejného modelu z TOOL (actors.ts); osa nástrojů je +Y k hlavici, osa střelných +Z k ústí.
import { lerp } from '../core/rng';
import { SB, V3, lin, mixc, mul, tone, curve, LATKY } from './actors';
import { MOTIV, SV } from './vystroj';

type RGB = [number, number, number];
const { PI, sin, cos, abs } = Math;

/** Stupeň 0 až 4, kraj, odkud je, a jméno, když je jediná svého druhu. */
export interface Zbr {
  q: number;
  kr?: string;
  jm?: string;
  /** úpravy z dílny, které jsou na zbrani vidět */ up?: string[];
}
/** Úpravy, které mění tvar zbraně. */
export const VIDET_NA_ZBRANI = ['tlumic', 'zasobnik', 'optika', 'bajonet', 'svitilna', 'tulska'];
/** O kolik se s úpravou posune ústí. */
export const delkaTlumice = (h: string) => (h === 'pistole' || h === 'revolver' ? 0.15 : 0.2);
interface Mira {
  /** kudy vede osa */ o: 'y' | 'z';
  /** úsek, který se omotává, výška nebo hloubka osy a poloměr */ ru: [number, number, number, number];
  /** kde sedí kroužky a stuha */ kr: number[];
  /** svítící linka na boku (na druhé straně zrcadlově) */ li: number[][];
  /** střed hlavice, kolem kterého se s kvalitou zvětšuje */ hl?: [number, number, number];
}
const Y = (ru: [number, number, number, number], kr: number[], li: number[][], hl?: [number, number, number]): Mira => ({ o: 'y', ru, kr, li, hl }),
  Z = (ru: [number, number, number, number], kr: number[], li: number[][]): Mira => ({ o: 'z', ru, kr, li }),
  puska = (zl: number, tip: number, y = 0.045): Mira =>
    Z(
      [zl - 0.07, zl + 0.05, y - 0.022, 0.029],
      [zl + 0.09, zl - 0.1],
      [
        [0.021, y, 0.12],
        [0.021, y, tip - 0.05]
      ]
    );
const MIRY: Record<string, Mira> = {
  kladivo: Y(
    [-0.36, -0.12, 0, 0.018],
    [0.3, 0.34],
    [
      [0.066, 0.455, -0.12],
      [0.068, 0.455, 0.12]
    ],
    [0, 0.455, 0]
  ),
  zhavice: Y(
    [-0.36, -0.12, 0, 0.018],
    [0.3, 0.34],
    [
      [0.066, 0.455, -0.12],
      [0.068, 0.455, 0.12]
    ],
    [0, 0.455, 0]
  ),
  krumpac: Y(
    [-0.36, -0.12, 0, 0.018],
    [0.3, 0.34],
    [
      [0.02, 0.4, -0.2],
      [0.026, 0.475, -0.05],
      [0.026, 0.475, 0.08],
      [0.018, 0.4, 0.25]
    ],
    [0, 0.45, 0]
  ),
  kosa: Y(
    [-0.42, -0.16, 0, 0.018],
    [0.55, 0.6],
    [
      [0.014, 0.775, 0.06],
      [0.014, 0.755, 0.32],
      [0.01, 0.67, 0.62]
    ],
    [0, 0.74, 0]
  ),
  lopatka: Y(
    [-0.1, 0.06, 0, 0.016],
    [0.13],
    [
      [0.012, 0.21, 0.078],
      [0.012, 0.36, 0.074],
      [0.006, 0.42, 0.02]
    ],
    [0, 0.28, 0]
  ),
  hokejka: Y(
    [-0.34, -0.12, 0, 0.018],
    [0.6, 0.7],
    [
      [0.013, 0.6, 0],
      [0.013, 0.98, 0.02],
      [0.013, 1.06, 0.18]
    ]
  ),
  veslo: Y(
    [-0.4, -0.12, 0, 0.02],
    [0.45, 0.5],
    [
      [0.016, 0.62, 0.05],
      [0.014, 0.84, 0.07],
      [0.01, 0.98, 0.045]
    ]
  ),
  kotva: Y(
    [-0.42, -0.14, 0, 0.03],
    [0.1, 0.16],
    [
      [0.034, -0.05, 0],
      [0.034, 0.42, 0]
    ]
  ),
  obusek: Y(
    [-0.2, -0.1, 0, 0.02],
    [0.02, 0.14],
    [
      [0.028, 0.02, 0],
      [0.028, 0.38, 0]
    ]
  ),
  kytara: Y(
    [-0.02, 0.05, 0, 0.034],
    [0.3, 0.5],
    [
      [0.052, -0.1, 0.012],
      [0.052, 0.6, 0.008]
    ]
  ),
  savle: Y(
    [-0.07, 0.05, 0, 0.018],
    [0.075],
    [
      [0.007, 0.1, -0.002],
      [0.006, 0.45, -0.03],
      [0.004, 0.8, -0.115]
    ]
  ),
  nuz: Y(
    [-0.045, 0.035, 0, 0.0145],
    [0.048],
    [
      [0.0075, 0.06, -0.002],
      [0.004, 0.19, 0.0]
    ],
    [0, 0.05, 0]
  ),
  sekera: Y(
    [-0.11, 0.07, 0, 0.018],
    [0.26, 0.3],
    [
      [0.014, 0.345, 0.1],
      [0.012, 0.4, 0.112],
      [0.014, 0.455, 0.1]
    ],
    [0, 0.4, 0.0]
  ),
  pacidlo: Y(
    [-0.09, 0.1, 0, 0.017],
    [0.16, 0.36],
    [
      [0.016, 0.12, 0],
      [0.016, 0.44, 0.002]
    ]
  ),
  hasak: Y(
    [-0.1, 0.07, 0, 0.02],
    [0.12],
    [
      [0.018, 0.08, 0],
      [0.018, 0.27, 0.01]
    ],
    [0, 0.22, 0]
  ),
  revolver: Z(
    [-0.045, -0.02, -0.02, 0.0],
    [0.06],
    [
      [0.014, 0.062, 0.03],
      [0.012, 0.062, 0.17]
    ]
  ),
  raketnice: Z(
    [-0.045, -0.02, -0.02, 0.0],
    [0.03],
    [
      [0.03, 0.05, 0.02],
      [0.03, 0.05, 0.14]
    ]
  ),
  pistole: Z(
    [-0.045, -0.02, -0.02, 0.0],
    [0.05],
    [
      [0.015, 0.045, 0.0],
      [0.013, 0.045, 0.12]
    ]
  ),
  obrez: Z(
    [0.12, 0.24, 0.02, 0.034],
    [0.28],
    [
      [0.033, 0.055, 0.1],
      [0.03, 0.055, 0.38]
    ]
  ),
  kuse: Z(
    [0.16, 0.3, 0.015, 0.03],
    [0.34],
    [
      [0.022, 0.05, 0.0],
      [0.022, 0.05, 0.46]
    ]
  ),
  ppsh: Z(
    [-0.24, -0.12, -0.02, 0.03],
    [0.05],
    [
      [0.027, 0.06, 0.16],
      [0.027, 0.06, 0.5]
    ]
  ),
  rpk: puska(0.3, 0.98),
  sks: puska(0.33, 0.86),
  svd: puska(0.36, 1.02),
  brokovnice: puska(0.34, 0.8),
  puska: puska(0.33, 0.88),
  samopal: puska(0.29, 0.62)
};
/** Barvy jediných kusů: kov, dřevo, světlo a jak moc svítí. */
export const JEDINE: Record<string, { ko: string; dr?: string; sv: string; e: number; stuha?: string }> = {
  tichatana: { ko: '#8d98a0', dr: '#cfd3d2', sv: '#bfe2ff', e: 0.5, stuha: '#e8ecec' },
  ledovka: { ko: '#a8d4ea', dr: '#5a7182', sv: '#9fd8ff', e: 1.5 },
  dedova: { ko: '#d5dadb', dr: '#6b2a1e', sv: '#ffd27a', e: 0.8, stuha: '#b88a35' },
  hladove: { ko: '#6b2f26', sv: '#ff8a3c', e: 1.1, stuha: '#c9a03a' },
  posledni: { ko: '#2c2a2c', dr: '#6f1f1c', sv: '#ff4a30', e: 1.1 },
  argument: { ko: '#c9a02a', dr: '#3a2a1c', sv: '#ffb050', e: 0.9 },
  dlouhanoc: { ko: '#20242c', dr: '#1d2634', sv: '#7fa8ff', e: 1.2 },
  domaci: { ko: '#8a7a52', dr: '#7a4a26', sv: '#ffc46a', e: 0.8, stuha: '#3f7d63' },
  septanda: { ko: '#6f7d74', dr: '#3f5a3a', sv: '#9fe3b0', e: 0.8, stuha: '#cfd3c6' },
  chirurg: { ko: '#eef2f3', dr: '#e2ddd0', sv: '#ff5a4a', e: 0.9 },
  smrtka: { ko: '#1d1f22', dr: '#c3b699', sv: '#dfe9ee', e: 1.0, stuha: '#1c1a1a' },
  oko: { ko: '#3a4038', dr: '#4a3a26', sv: '#8fe08a', e: 1.3 },
  kotva: { ko: '#5b6a6f', sv: '#7fe3d2', e: 1.0, stuha: '#2f6f86' },
  uralka: { ko: '#5b6063', dr: '#2f5f4a', sv: '#54d69a', e: 1.2 },
  plamen: { ko: '#4a3a34', dr: '#7a2f1a', sv: '#ff7a2c', e: 1.8 },
  atamanka: { ko: '#c9ccca', dr: '#5f1f1c', sv: '#ffd27a', e: 0.7, stuha: '#a8322a' },
  dyka: { ko: '#dfe4e4', dr: '#2a2422', sv: '#ffcf8c', e: 0.8 }
};
/** Projde vrcholy hotového modelu a přebarví je podle látky. */
const prebarvi = (g: SB, n: number, f: (m: number, c: RGB, i: number) => RGB, lesk: (m: number, k: number) => number) => {
  for (let i = 0; i < n; i++) {
    const m = g.am[i * 4 + 2],
      c = f(m, [g.col[i * 3], g.col[i * 3 + 1], g.col[i * 3 + 2]], i);
    g.col[i * 3] = c[0];
    g.col[i * 3 + 1] = c[1];
    g.col[i * 3 + 2] = c[2];
    g.am[i * 4 + 3] = lesk(m, g.am[i * 4 + 3]);
  }
};
export function ozdob(g: SB, h: string, z: Zbr) {
  const S = MIRY[h];
  if (!S) return;
  const { ME, WD, LE, WO, PL, KN } = LATKY,
    { q } = z,
    mt = MOTIV[z.kr || ''] || MOTIV.stred,
    J = z.jm ? JEDINE[z.jm] : undefined,
    n = g.pos.length / 3,
    osa = (t: number, a: number, r: number): [number, number, number] =>
      S.o === 'y' ? [cos(a) * r, t, S.ru[2] + sin(a) * r] : [cos(a) * r, S.ru[2] + sin(a) * r, t];
  // hlavice nástrojů s kvalitou roste, ať je i z dálky vidět, čím se mává
  if (S.hl && (q > 1 || J)) {
    const k = J ? 1.24 : [1, 1, 1.07, 1.14, 1.26][q],
      [hx, hy, hz] = S.hl;
    for (let i = 0; i < n; i++) {
      if (g.am[i * 4 + 2] !== ME || g.pos[i * 3 + 1] < hy - 0.16) continue;
      g.pos[i * 3] = hx + (g.pos[i * 3] - hx) * (1 + (k - 1) * 0.5);
      g.pos[i * 3 + 1] = hy + (g.pos[i * 3 + 1] - hy) * k;
      g.pos[i * 3 + 2] = hz + (g.pos[i * 3 + 2] - hz) * k;
    }
  }
  const rez = lin('#7a4526'),
    ocel = lin(J ? J.ko : ['#7a6a5a', '#8d9498', '#a9b6be', '#45405a', '#221f1d'][q]),
    dub = lin(J?.dr || ['#7d6f5c', '#7a5634', '#8a4420', '#5e1c22', '#2a1610'][q]);
  prebarvi(
    g,
    n,
    (m, c, i) => {
      const s = (c[0] + c[1] + c[2]) / 3;
      if (m === ME) {
        const jas = Math.min(1.5, 0.55 + s * 2.4),
          b = mixc(c, mul(ocel, jas), q === 1 && !J ? 0.25 : 0.72);
        return q === 0 && !J ? mixc(b, rez, 0.28 + 0.4 * abs(sin(i * 1.7 + g.pos[i * 3 + 1] * 40))) : b;
      }
      if (m === WD) return mixc(c, mul(dub, Math.min(1.5, 0.6 + s * 2.2)), q === 1 && !J ? 0.3 : 0.7);
      return c;
    },
    (m, k) => (m === ME ? (q === 0 && !J ? 0 : Math.max(k, 0.6 + q * 0.09)) : k)
  );
  /** Omotávka rukojeti: šroubovice kolem osy. */
  const omot = (c: string, m: number, zav: number, r: number, sir: number) => {
    const [a, b, , R] = S.ru;
    if (!R) return;
    g.rope(
      (v, p) => p.set(...osa(lerp(a, b, v), v * zav * 2 * PI, R)),
      () => [r, sir],
      (v, p, o) => (S.o === 'y' ? o.set(p.x, 0, p.z - S.ru[2]) : o.set(p.x, p.y - S.ru[2], 0)),
      { nu: 4, nv: Math.round(zav * 8), m, w: 0, c: tone(c, 0.2, 40) }
    );
  };
  const prsten = (t: number, r: number, c: string, sir = 0.007, e = 0) =>
    g.rope(
      (v, p) => p.set(...osa(t, v * 2 * PI, r)),
      () => [0.004, sir],
      (v, p, o) => (S.o === 'y' ? o.set(p.x, 0, p.z - S.ru[2]) : o.set(p.x, p.y - S.ru[2], 0)),
      { nu: 4, nv: 10, m: e ? PL : ME, k: 0.95, w: 0, e, c: tone(c, 0.1, 40) }
    );
  const R0 = S.o === 'z' ? 0.031 : (S.ru[3] || 0.016) + 0.002;
  if (!J && q === 0) {
    omot('#8a7f68', WO, 4, 0.004, 0.012);
    // drát, který to drží pohromadě
    for (const t of S.kr) prsten(t, R0, '#6b625a', 0.004);
  }
  if (q === 1 && !J) omot('#4a3020', LE, 6, 0.004, 0.012);
  if (q >= 2 || J) {
    omot(J ? '#2a1d16' : q > 2 ? '#2f2119' : '#5b3a24', LE, 7, 0.004, 0.01);
    for (const t of S.kr) prsten(t, R0 + 0.001, J ? J.sv : q > 3 ? '#f0a93a' : q > 2 ? '#e6dff0' : mt.kov, 0.009);
    // stuha v barvách kraje: dva cípy od kroužku
    const t = S.kr[0],
      c1 = J?.stuha || mt.a,
      c2 = J?.stuha || mt.b;
    if (!J || J.stuha)
      for (const s of [-1, 1]) {
        const p0 = osa(t, -PI / 2, R0),
          K = curve([
            p0,
            [p0[0] + s * 0.012, p0[1] - 0.035, p0[2] - 0.03],
            [p0[0] + s * 0.02, p0[1] - 0.085, p0[2] - 0.038 - s * 0.012],
            [p0[0] + s * 0.014, p0[1] - 0.14, p0[2] - 0.03]
          ]);
        g.rope(
          (v, p) => K(v, p),
          v => [0.002, 0.011 * (1 - 0.35 * v)],
          (v, p, o) => o.set(1, 0, 0.3),
          { nu: 4, nv: 6, m: WO, w: 0, c: (p, u, v) => mul(lin(v > 0.6 ? c2 : c1), 0.95) }
        );
      }
  }
  if (q >= 3 && S.o === 'z' && S.li[1][2] > 0.3) {
    // svítilna pod hlavní
    const zl = S.li[1][2] - 0.16,
      yl = S.li[0][1] - 0.042;
    g.push()
      .t(0, yl, zl)
      .rx(PI / 2);
    g.part(
      ME,
      0,
      g =>
        g.lathe(
          [
            [0.011, -0.06],
            [0.013, -0.05],
            [0.013, 0.02],
            [0.019, 0.04],
            [0.018, 0.05]
          ],
          '#33373b',
          { seg: 8, ao: 0 }
        ),
      0.8
    );
    g.part(PL, 0, g => g.at(0, 0.048, 0, g => g.sph(0.0145, J ? J.sv : mt.sv, { seg: 7, e: 1.9 * SV, ao: 0 })), 0.4);
    g.pop();
    // dalekohled na delších zbraních
    if (S.li[1][2] > 0.55 && h !== 'svd') {
      g.push()
        .t(0, S.li[0][1] + 0.062, 0.06)
        .rx(PI / 2);
      g.part(
        ME,
        0,
        g =>
          g.lathe(
            [
              [0.017, -0.09],
              [0.019, -0.085],
              [0.0125, -0.05],
              [0.0125, 0.05],
              [0.021, 0.1],
              [0.021, 0.12]
            ],
            '#2c3034',
            { seg: 9, ao: 0 }
          ),
        0.8
      );
      g.part(PL, 0, g => g.at(0, 0.117, 0, g => g.cyl(0.018, 0.018, 0.003, J ? J.sv : '#6f8f9f', { seg: 9, e: 0.5 * SV, ao: 0 })), 1);
      g.pop();
      for (const t of [0.02, 0.1]) g.part(ME, 0, g => g.at(0, S.li[0][1] + 0.02, t, g => g.box(0.012, 0.034, 0.014, '#2c3034', { ao: 0 })), 0.8);
    }
  }
  if (q === 3 && S.o === 'y' && !J)
    // vyrytý štítek na násadě
    g.part(ME, 0, g => g.at(S.ru[3] * 0.9, S.ru[1] + 0.03, S.ru[2], g => g.box(0.006, 0.06, 0.018, mt.kov, { ao: 0 })), 0.95);
  if (q >= 4 || J) {
    // žhavá linka po obou bocích
    const K = curve(S.li.length > 2 ? S.li : [S.li[0], S.li[0].map((x, i) => (x + S.li[1][i]) / 2), S.li[1]]),
      e = (J ? J.e : 1.5) * SV,
      sir = S.o === 'z' ? 0.0045 : 0.0055,
      k = S.hl ? (J ? 1.24 : 1.26) : 1;
    for (const s of [-1, 1])
      g.rope(
        (v, p) => {
          K(v, p);
          p.x *= s * (S.hl ? 1.16 : 1.05);
          if (S.hl) p.set(p.x, S.hl[1] + (p.y - S.hl[1]) * k, S.hl[2] + (p.z - S.hl[2]) * k);
        },
        () => [0.0035, sir],
        (v, p, o) => o.set(s, 0, 0),
        { nu: 4, nv: 12, m: PL, w: 0, e, c: tone(J ? J.sv : mt.sv, 0.35, 30) }
      );
    for (const t of S.kr.slice(0, 1)) prsten(t + (S.o === 'y' ? 0.02 : -0.02), R0 + 0.002, J ? J.sv : mt.sv, 0.004, 0.9 * SV);
  }
  if (z.jm === 'oko' || z.jm === 'septanda' || z.jm === 'argument') {
    // vlastní maličkost: přívěsek na šňůrce
    const p = osa(S.kr[0], -PI / 2, R0),
      Q = V3(p[0], p[1] - 0.09, p[2]);
    g.rope(
      (v, o) => o.set(p[0], lerp(p[1], Q.y, v), p[2] + 0.006 * sin(v * PI)),
      () => [0.0025, 0.0025],
      (v, a, o) => o.set(1, 0, 0),
      { nu: 4, nv: 3, m: KN, w: 0, c: '#8f7c52' }
    );
    g.part(PL, 0, g => g.at(Q.x, Q.y, Q.z, g => g.sph(0.017, J!.sv, { seg: 7, e: 1.2 * SV, ao: 0 })), 0.8);
  }
}
/** Kde má která zbraň zásobník: x, y a z ústí šachty, sklon a rozměry nástavce; talíř a buben jen přirostou. */
const SACHTY: Record<string, [number, number, number, number, number, number]> = {
  pistole: [0, -0.1, -0.034, 0.18, 0.022, 0.09],
  samopal: [0, -0.1, 0.17, -0.42, 0.026, 0.13],
  sks: [0, -0.07, 0.115, 0.12, 0.024, 0.13],
  svd: [0, -0.09, 0.15, 0.16, 0.024, 0.12]
};
/** Přidá na zbraň, co na ni hráč v dílně namontoval. tip = kde má zbraň ústí. */
export function nastavby(g: SB, h: string, z: Zbr, tip: number[]) {
  const U = z.up || [],
    { ME, PL, LE } = LATKY,
    [, ty, tz] = tip,
    mala = h === 'pistole' || h === 'revolver';
  if (!U.length) return;
  const valec = (x: number, y: number, z0: number, P: [number, number][], c: string, m = ME, k = 0.8, e = 0) => {
    g.push()
      .t(x, y, z0)
      .rx(PI / 2);
    g.part(m, 0, g => g.lathe(P, c, { seg: 10, ao: 0, e }), k);
    g.pop();
  };
  if (U.includes('tlumic')) {
    // tlustá matná trubka omotaná látkou, na konci tmavý otvor
    const l = delkaTlumice(h),
      r = mala ? 0.019 : 0.024;
    valec(
      0,
      ty,
      tz - 0.02,
      [
        [r * 0.6, 0],
        [r, 0.012],
        [r, l],
        [r * 0.8, l + 0.02],
        [r * 0.34, l + 0.02],
        [r * 0.3, l + 0.004]
      ],
      '#26292b',
      ME,
      0.35
    );
    for (const t of [0.34, 0.62])
      valec(
        0,
        ty,
        tz - 0.02 + l * t,
        [
          [r, -0.016],
          [r + 0.004, -0.012],
          [r + 0.004, 0.012],
          [r, 0.016]
        ],
        '#6d6047',
        LE,
        0.1
      );
  } else if (U.includes('tulska')) {
    // delší hlaveň s úsťovou brzdou a mosazným kroužkem
    valec(
      0,
      ty,
      tz - 0.05,
      [
        [0.013, 0],
        [0.013, 0.06],
        [0.021, 0.07],
        [0.021, 0.095],
        [0.013, 0.1],
        [0.013, 0.108],
        [0.021, 0.113],
        [0.021, 0.14],
        [0.007, 0.14]
      ],
      '#8d979b',
      ME,
      0.95
    );
    valec(
      0,
      ty,
      tz - 0.066,
      [
        [0.014, 0],
        [0.019, 0.003],
        [0.019, 0.013],
        [0.014, 0.016]
      ],
      '#b88a35',
      ME,
      0.95
    );
  }
  if (U.includes('zasobnik')) {
    if (h === 'ppsh')
      // druhý, silnější buben před prvním
      valec(
        0,
        -0.045,
        0.206,
        [
          [0, 0],
          [0.094, 0],
          [0.1, 0.008],
          [0.1, 0.05],
          [0.09, 0.058],
          [0.03, 0.058],
          [0.026, 0.066],
          [0, 0.066]
        ],
        '#4b5356'
      );
    else if (h === 'rpk') {
      // na talíři leží ještě jeden
      g.push().t(0, 0.132, 0.13);
      g.part(
        ME,
        0,
        g =>
          g.lathe(
            [
              [0.05, 0],
              [0.128, 0.004],
              [0.134, 0.014],
              [0.13, 0.024],
              [0.05, 0.036],
              [0, 0.04]
            ],
            '#4b5356',
            { seg: 16, ao: 0 }
          ),
        0.85
      );
      g.pop();
    } else if (SACHTY[h]) {
      const [x, y, zz, rx, s, d] = SACHTY[h];
      g.push().t(x, y, zz).rx(rx);
      g.part(
        ME,
        0,
        g => {
          g.at(0, -d / 2, 0, g => g.box(s, d, mala ? 0.034 : 0.062, '#33383b', { bottom: true }));
          for (const t of [0.3, 0.55, 0.8]) g.at(0, -d * t, 0, g => g.box(s + 0.004, 0.006, mala ? 0.036 : 0.064, '#1f2224', { bottom: true }));
          g.at(0, -d, 0, g => g.box(s + 0.01, 0.014, mala ? 0.042 : 0.074, '#a37b34', { bottom: true }));
        },
        0.7
      );
      g.pop();
    }
  }
  const y0 = ty + (h === 'rpk' ? 0.13 : 0.075);
  if (U.includes('optika')) {
    // puškohled z dalekohledu, ke zbrani přidrátovaný; kdo má lepší zbraň, má na něm i světlejší sklo
    valec(
      0,
      y0,
      -0.06,
      [
        [0.022, 0],
        [0.026, 0.008],
        [0.026, 0.04],
        [0.016, 0.06],
        [0.016, 0.15],
        [0.03, 0.2],
        [0.03, 0.235],
        [0.026, 0.236]
      ],
      '#23272a',
      ME,
      0.7
    );
    valec(
      0,
      y0,
      0.17,
      [
        [0, 0],
        [0.026, 0],
        [0.026, 0.008],
        [0, 0.009]
      ],
      '#86b4c4',
      PL,
      1,
      0.7
    );
    for (const t of [0.01, 0.09])
      g.part(
        ME,
        0,
        g => {
          g.at(0, (ty + y0) / 2 + 0.004, t, g => g.box(0.013, y0 - ty - 0.016, 0.016, '#2c3034', { ao: 0 }));
          g.at(0, y0, t, g => g.box(0.038, 0.012, 0.01, '#8a6a34', { ao: 0 }));
        },
        0.7
      );
  }
  if (U.includes('bajonet'))
    // nůž přidrátovaný pod ústí
    g.part(
      ME,
      0,
      g => {
        g.at(0, ty - 0.026, tz - 0.07, g => g.box(0.018, 0.024, 0.11, '#3a2a1e', { bottom: true }));
        g.at(0, ty - 0.026, tz + 0.08, g => g.box(0.006, 0.026, 0.19, '#dfe6e6', { bottom: true }));
        g.at(0, ty - 0.02, tz + 0.19, g => g.box(0.005, 0.013, 0.05, '#eef3f3', { bottom: true }));
        for (const t of [-0.1, -0.05]) g.at(0, ty - 0.012, tz + t, g => g.box(0.03, 0.046, 0.007, '#b9a07a', { ao: 0 }));
      },
      0.95
    );
  if (U.includes('svitilna')) {
    // kapesní svítilna přilepená páskou k boku
    const zl = mala ? 0.02 : h === 'obrez' ? 0.18 : Math.min(0.34, tz * 0.5),
      x = h === 'ppsh' || h === 'obrez' ? 0.045 : 0.034;
    valec(
      x,
      ty - 0.022,
      zl,
      [
        [0.013, 0],
        [0.015, 0.006],
        [0.015, 0.09],
        [0.024, 0.115],
        [0.024, 0.13]
      ],
      '#7d2a20',
      ME,
      0.6
    );
    valec(
      x,
      ty - 0.022,
      zl + 0.126,
      [
        [0, 0],
        [0.021, 0],
        [0.019, 0.009],
        [0, 0.012]
      ],
      '#fff0c0',
      PL,
      0.6,
      1.7 * SV
    );
    for (const t of [0.025, 0.07])
      valec(
        x,
        ty - 0.022,
        zl + t,
        [
          [0.015, -0.007],
          [0.0175, -0.005],
          [0.0175, 0.005],
          [0.015, 0.007]
        ],
        '#c9c4b2',
        LE,
        0.1
      );
  }
}

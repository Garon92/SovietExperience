// Výbava vagonů zevnitř: pancíř, střílny, topení a světla jsou vidět na zadní stěně každého vozu.
// Kreslí se na stěnu vagonu: x 0–12 podél, y nahoru, z od stěny do uličky.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { VAG_L } from '../data/vagony';
import { stupen } from '../data/tuning';
import { PI, TAU, dk, lp, mx, nz, nz2, type C3, type V3 } from './props-street';
import { rot, zar } from './dominanty';
import { B2, KOV, dil, had, lak, lat, pancir, rotX, tyc, type Stav } from './auta-dily';
import { lakN, natPancir, natV } from './nater3d';

export interface SvetloV {
  x: number;
  y: number;
  z: number;
  color: number;
  int: number;
  dist: number;
  flicker?: number;
}
const Z0 = 0.09,
  /** okno: spodek, vršek */ OD = 0.88,
  OH = 2.32;
/** Hlaveň mířící ze stěny ven: vidět je pažba, závěr a zásobník. */
function zbran(g: GB, x: number, k: number, r: Rng) {
  const T = '#262823',
    D = '#4c3524';
  // štítová deska se zásuvkou
  dil(g, x, 1.3, Z0, 0.5, 0.46, 0.05, '#3c3f39', { b: 0.02, e: KOV * 0.4 });
  for (const a of [-0.21, 0.21])
    for (const b of [0.05, 0.4]) dil(g, x + a, 1.3 + b, Z0 + 0.03, 0.035, 0.035, 0.03, '#77736a', { rovny: true, e: KOV });
  g.push()
    .t(x, 1.5, Z0 + 0.04)
    .ry(-PI / 2 + r.f(-0.25, 0.25))
    .rz(-0.12);
  if (k > 1) {
    // těžký kulomet na čepu, pás a bedna s náboji
    rotX(g, 0, 0, 0, [0.055, 0, 0.055, 0.34], T, 9, { e: KOV });
    dil(g, 0.52, -0.09, 0, 0.42, 0.19, 0.15, T, { b: 0.02, e: KOV * 0.6 });
    for (const z of [-0.09, 0.09]) tyc(g, [0.72, 0, z, 0.9, 0.02, z, 0.92, -0.1, z], 0.022, D, { seg: 6 });
    had(g, [0.5, 0.05, 0.1, 0.48, 0.02, 0.26, 0.45, -0.25, 0.3, 0.44, -0.5, 0.26], 8, 0.032, '#8a713a', { seg: 5, e: KOV });
    dil(g, 0.45, -0.75, 0.27, 0.32, 0.26, 0.18, '#43483a', { b: 0.02 });
    lat(g, [0.45, -0.1, 0, 0.45, -1.42, 0], 0.06, 0.06, '#2c2e2a', { e: KOV * 0.5 });
  } else {
    // puška opřená ve střílně
    rotX(g, 0, 0, 0, [0.022, 0, 0.022, 0.42], T, 7, { e: KOV });
    dil(g, 0.5, -0.05, 0, 0.3, 0.09, 0.05, T, { b: 0.012, e: KOV * 0.6 });
    lat(g, [0.3, -0.03, 0, 0.66, -0.05, 0], 0.05, 0.07, D);
    lat(g, [0.64, -0.05, 0, 1.0, -0.2, 0], 0.045, 0.11, D);
  }
  g.pop();
}
/** Co je na stěně vagonu vidět z výbavy. Vrací světla, která přibyla. */
export function vybavaUvnitr(g: GB, up: string[], i: number, okna: number[], r: Rng): SvetloV[] {
  const op = stupen(up, 'opan'),
    os = stupen(up, 'ostr'),
    ka = stupen(up, 'kamna'),
    sv = stupen(up, 'osv'),
    S: SvetloV[] = [],
    q = { s: 5 + i, rez: 0.18, spina: 0.4 } as unknown as Stav,
    N = natV(up, i, '#4a4e4a', '#8f8669', '#393c38', 'nahoz'),
    P = lakN(natPancir(N), q, { s: 3 + i, y: [0, 2.9], k: 0.8 }),
    CK = lak('#2f302c', q, { bl: 0, f: 1.3, k: 0.8, s: 6 }),
    jeO = (x: number) => okna.includes(x),
    /** kousky stěny mezi okny [odkud, kam] */ zdi: [number, number][] = [];
  for (let x = 0; x < VAG_L; x++) if (!jeO(x)) zdi.length && zdi[zdi.length - 1][1] === x ? (zdi[zdi.length - 1][1] = x + 1) : zdi.push([x, x + 1]);

  // ——— pancíř ———
  if (op === 1)
    // železné okenice složené vedle oken a mříž
    for (const x of okna) {
      for (let k = 0; k < 4; k++)
        lat(g, [x + 0.14 + k * 0.24, OD + 0.02, Z0 - 0.02, x + 0.14 + k * 0.24, OH, Z0 - 0.02], 0.024, 0.024, '#45443e', { cap: false, e: KOV });
      for (const y of [1.25, 1.95]) lat(g, [x + 0.03, y, Z0 - 0.01, x + 0.97, y, Z0 - 0.01], 0.026, 0.026, '#45443e', { e: KOV });
      if (!jeO(x - 1)) {
        dil(g, x - 0.2, OD, Z0 + 0.02, 0.36, OH - OD, 0.03, P, { b: 0.01, e: KOV * 0.15 });
        for (const y of [1.05, 2.05]) lat(g, [x - 0.36, y, Z0 + 0.045, x + 0.03, y, Z0 + 0.045], 0.02, 0.05, '#2c2d29', { e: KOV });
      }
    }
  if (op > 1) {
    // nýtované pláty od podlahy po strop, z oken zbyly škvíry
    const y1 = op > 2 ? 2.62 : 2.4;
    for (const [a, b] of zdi) {
      const n = Math.max(1, Math.round((b - a) / 1.5));
      for (let k = 0; k < n; k++) {
        const A = lp(a, b, k / n) + 0.03,
          B = lp(a, b, (k + 1) / n) - 0.03;
        pancir(g, [A, 0.06, Z0, B, 0.06, Z0, B, y1, Z0, A, y1, Z0], q, { ny: 4, c: P, t: 0.02 });
      }
    }
    for (const x of okna) {
      pancir(g, [x + 0.02, 0.06, Z0, x + 0.98, 0.06, Z0, x + 0.98, 1.5, Z0, x + 0.02, 1.5, Z0], q, { ny: 4, c: P, t: 0.02 });
      pancir(g, [x + 0.02, 1.68, Z0, x + 0.98, 1.68, Z0, x + 0.98, y1, Z0, x + 0.02, y1, Z0], q, { ny: 4, c: P, t: 0.02 });
      // zásuvka škvíry s madlem
      lat(g, [x + 0.02, 1.47, Z0 + 0.03, x + 0.98, 1.47, Z0 + 0.03], 0.035, 0.05, '#2c2d29', { e: KOV });
      lat(g, [x + 0.02, 1.71, Z0 + 0.03, x + 0.98, 1.71, Z0 + 0.03], 0.035, 0.05, '#2c2d29', { e: KOV });
      const z = r.f(0.2, 0.55);
      dil(g, x + z + 0.16, 1.49, Z0 + 0.035, 0.42, 0.2, 0.02, p => dk(P(p), 1.15), { rovny: true, e: KOV * 0.3 });
      dil(g, x + z + 0.02, 1.55, Z0 + 0.06, 0.04, 0.08, 0.05, '#8a8478', { rovny: true, e: KOV });
    }
    if (op > 2)
      // traverzy, které drží zkosený trup
      for (let x = 0; x <= VAG_L; x += 3) {
        const X = Math.min(VAG_L - 0.08, Math.max(0.08, x));
        lat(g, [X, 0.02, Z0 + 0.07, X, 2.2, Z0 + 0.07], 0.12, 0.14, p => dk(CK(p), 1.25), { cap: false, up: [1, 0, 0], n: 5 });
        lat(g, [X, 2.16, Z0 + 0.05, X, 2.64, Z0 + 0.42], 0.12, 0.12, p => dk(CK(p), 1.25), { n: 2 });
        for (const y of [0.3, 0.9, 1.5, 2.05])
          for (const d of [-0.04, 0.04]) dil(g, X + d, y, Z0 + 0.145, 0.03, 0.03, 0.02, '#8a8478', { rovny: true, e: KOV });
      }
  }

  // ——— střílny ———
  if (os) {
    const V: number[] = [];
    for (const [a, b] of zdi) for (let x = a + 0.5; x < b; x += 1) V.push(x);
    const kde = [0.3, 0.72].map(u => V.reduce((m, x) => (Math.abs(x - u * VAG_L) < Math.abs(m - u * VAG_L) ? x : m), V[0]));
    for (const x of new Set(kde)) zbran(g, x, os, r);
    if (os > 2) {
      // zvedák nábojů do věže
      const x = V.reduce((m, x) => (Math.abs(x - 6) < Math.abs(m - 6) && !kde.includes(x) ? x : m), V[V.length - 1]);
      for (const d of [-0.16, 0.16]) lat(g, [x + d, 0.1, Z0 + 0.06, x + d, 2.64, Z0 + 0.06], 0.045, 0.05, '#3a3c36', { cap: false, e: KOV * 0.6 });
      for (let k = 0; k < 6; k++) {
        const y = 0.35 + k * 0.4;
        dil(g, x, y, Z0 + 0.09, 0.3, 0.03, 0.16, '#33352f', { rovny: true });
        g.at(x + (k % 2 ? 0.05 : -0.05), y + 0.03, Z0 + 0.1, g =>
          rot(g, B2([0.045, 0, 0.045, 0.2, 0.03, 0.24, 0.026, 0.3, 0, 0.34]), (p: V3): C3 => mx('#7d6a34', '#4a4a42', p[1] > 0.21 ? 1 : 0), {
            seg: 8,
            e: KOV * 0.7
          })
        );
      }
    }
  }

  // ——— topení ———
  if (ka === 1) {
    // roura od kamen podél stropu, na ní se suší prádlo
    had(g, [0.6, 1.9, Z0 + 0.12, 0.6, 2.4, Z0 + 0.12, 1.2, 2.46, Z0 + 0.12, 7.4, 2.5, Z0 + 0.12], 12, 0.055, '#4b4a45', { seg: 8 });
    for (const x of [2.2, 4.4, 6.6]) lat(g, [x, 2.5, Z0 + 0.12, x, 2.66, Z0 + 0.04], 0.02, 0.02, '#33342f');
  }
  if (ka > 1) {
    for (const [y, R] of [
      [2.46, 0.05],
      [0.2, 0.045]
    ])
      rotX(g, 0.05, y, Z0 + 0.1, [R, 0, R, VAG_L - 0.1], p => mx('#6b665a', '#47433a', nz(p[0] * 2.2, y)), 8);
    // žebrové radiátory pod okny
    for (const x of okna.length ? okna.filter((_, k) => k % 2 === 0) : [2, 6, 9]) {
      for (let k = 0; k < 8; k++)
        dil(
          g,
          x + 0.12 + k * 0.108,
          0.24,
          Z0 + 0.11,
          0.075,
          0.52,
          0.13,
          p => dk(mx('#6e6a5c', '#43382d', 0.7 * nz2(p[0] * 6, p[1] * 5, i)), lp(0.7, 1.1, p[1] / 0.5)),
          { b: 0.02 }
        );
      g.at(x + 0.06, 0.62, Z0 + 0.13, g => rot(g, B2([0.012, 0, 0.012, 0.05, 0.055, 0.055, 0.055, 0.075, 0, 0.08]), '#5c2a20', { seg: 8 }));
      tyc(g, [x + 0.06, 0.2, Z0 + 0.1, x + 0.06, 0.62, Z0 + 0.12], 0.02, '#5a564b', { seg: 5 });
    }
    for (let x = 1.3; x < VAG_L; x += 2.6) rotX(g, x, 2.46, Z0 + 0.1, [0.07, 0, 0.07, 0.06], '#3a3933', 8, { e: KOV });
  }
  if (ka > 2 && op < 2)
    // prošívané rohože proti mrazu
    for (const [a, b] of zdi)
      for (let x = a; x < b; x++)
        dil(
          g,
          x + 0.5,
          0.95,
          Z0 + 0.01,
          0.94,
          1.3,
          0.05,
          p =>
            dk(mx('#6b6450', '#4d4738', nz2(p[0] * 3, p[1] * 3, i)), 0.86 + 0.16 * Math.abs(Math.sin(p[1] * 9.5)) * Math.abs(Math.sin(p[0] * 9.5))),
          { b: 0.03 }
        );

  // ——— světla ———
  if (sv === 1)
    for (const x of [2.5, 9.5]) {
      // petrolejky na háku
      const [c, e] = zar('#f0a048', 1.3);
      tyc(g, [x, 2.6, Z0 + 0.3, x, 2.36, Z0 + 0.3], 0.008, '#33342f', { seg: 3 });
      g.at(x, 2.02, Z0 + 0.3, g => {
        rot(g, B2([0.08, 0, 0.09, 0.06, 0.05, 0.08]), '#3a3630', { seg: 8, e: KOV });
        rot(g, B2([0.05, 0.08, 0.078, 0.17, 0.05, 0.28]), c, { seg: 8, e });
        rot(g, B2([0.09, 0.28, 0.04, 0.36, 0, 0.4]), '#3a3630', { seg: 8 });
      });
      S.push({ x, y: 2.05, z: Z0 + 0.5, color: 0xffa050, int: 4, dist: 6, flicker: 0.35 });
    }
  if (sv > 1) {
    // kabel a lampy v kleci pod stropem
    const [c, e] = zar('#e8b070', 1.4),
      [cr, er] = zar('#d8301c', 0.95);
    lat(g, [0.1, 2.58, Z0 + 0.03, VAG_L - 0.1, 2.58, Z0 + 0.03], 0.03, 0.03, '#1d1c1a');
    for (const x of [1.5, 4.5, 7.5, 10.5]) {
      dil(g, x, 2.42, Z0 + 0.05, 0.2, 0.14, 0.09, '#33342f', { b: 0.02 });
      g.at(x, 2.24, Z0 + 0.12, g => {
        rot(g, B2([0, 0, 0.05, 0.03, 0.055, 0.12, 0.045, 0.18]), c, { seg: 8, e });
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * TAU;
          lat(g, [Math.cos(a) * 0.08, -0.03, Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08], 0.012, 0.012, '#2b2b27', {
            cap: false
          });
        }
      });
      if (x === 4.5 || x === 10.5 || sv > 2) S.push({ x, y: 2.2, z: Z0 + 0.5, color: 0xffb870, int: sv > 2 ? 5 : 4.5, dist: 6 });
    }
    if (sv > 2)
      // nouzová rudá světla u podlahy, i potmě je vidět na cestu
      for (let k = 0; k < 6; k++) dil(g, 1 + k * 2, 0.1, Z0 + 0.06, 0.26, 0.05, 0.03, cr, { rovny: true, ao: 0, e: er });
  }
  return S;
}

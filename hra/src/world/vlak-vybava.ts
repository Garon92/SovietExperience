// Vylepšení lokomotiv ve 3D: turbína, dvojkolí, nádrže, klín a fréza, světlomety, pancíř, věže, varhany, jeřáb a co visí na čele.
// Kreslí se do modelu lokomotivy (předek k +X, temeno kolejí 0,2); co kde na které lokomotivě je, říkají kotvy. Vagony mají svůj soubor.
import type { GB } from '../render/geo';
import { stupen } from '../data/tuning';
import { celoV } from '../data/nater';
import { lakN, natPancir, tmavsi, type Nat } from './nater3d';
import { PI, C, TAU, disc, dk, hx, lp, mx, nz, nz2, patch, pn, q4, sst, t3, type C3, type CF, type Cl, type V3 } from './props-street';
import { napis, nos, rot, zar } from './dominanty';
import { B2, CHROM, KOV, OCEL, TMA, bar, cara, dil, had, lak, lat, naBok, obe, pancir, reflektor, rotX, tyc, type Stav } from './auta-dily';

const MED = '#5f4a38',
  MOS = '#6d6757',
  CERV = '#54291f',
  /** broušená ocel na hranách */ HRANA = '#7d7a70';
/** Kde co na které lokomotivě je. */
interface Kotvy {
  /** čelník: x přední hrany, a kam až vepředu sahá náraznikové zařízení */ celo: number;
  /** střed čela pro ozdobu: x, y, jak velká může být */ oz: [number, number, number];
  /** hlavní reflektor: x, y */ ref: [number, number];
  /** střecha kabiny: střed x, y, poloviční šířka */ kab: [number, number, number];
  /** kapota nebo kotel: od, do, výška hřbetu, poloviční šířka nahoře, výška lávky */ kot: [number, number, number, number, number];
  /** kde na hřbetu je volno pro turbínu, sání a houkačky */ tur: number;
  sani: number;
  hou: number;
  /** kola: x, poloměr */ kola: [number, number][];
  /** pevný vagon za strojem: od, do, vršek, poloviční šířka, plochá střecha? */ vuz?: [number, number, number, number, boolean];
  /** jméno: x, y, z, výška, kolik místa na šířku */ jm: [number, number, number, number, number];
}
const KOTVY: Record<string, Kotvy> = {
  parni: {
    celo: 10.12,
    oz: [9.86, 2.42, 0.62],
    ref: [9.58, 3.47],
    kab: [1.6, 3.9, 1.38],
    kot: [2.8, 8.2, 3.19, 0.5, 1.7],
    tur: 4.6,
    sani: 6.1,
    hou: 3.3,
    kola: [
      [3.4, 0.66],
      [4.88, 0.66],
      [6.36, 0.66]
    ],
    vuz: [-10.4, -4.25, 2.36, 1.36, false],
    jm: [-1.68, 1.74, 1.375, 0.44, 3.3]
  },
  vlak: {
    celo: 10.75,
    oz: [10.17, 1.98, 0.42],
    ref: [10.16, 2.74],
    kab: [2.55, 3.82, 1.38],
    kot: [3.75, 10.1, 2.98, 0.9, 1.44],
    tur: 7.4,
    sani: 4.7,
    hou: 4.3,
    kola: [
      [1.47, 0.47],
      [2.55, 0.47],
      [3.63, 0.47],
      [7.52, 0.47],
      [8.6, 0.47],
      [9.68, 0.47]
    ],
    vuz: [-10.5, -0.95, 3.76, 1.2, true],
    jm: [7.0, 2.3, 0.935, 0.42, 3.6]
  },
  obrneny: {
    celo: 12.0,
    oz: [11.95, 2.02, 0.42],
    ref: [11.72, 2.62],
    kab: [-2.65, 3.94, 1.1],
    kot: [-1.4, 4.0, 3.12, 0.72, 2.3],
    tur: 0.3,
    sani: 2.2,
    hou: -0.9,
    kola: [
      [-0.9, 0.62],
      [0.55, 0.62],
      [2.0, 0.62]
    ],
    vuz: [-11.6, -4.6, 3.24, 1.0, true],
    jm: [1.35, 1.68, 1.475, 0.44, 4.6]
  },
  kolos: {
    celo: 13.05,
    oz: [12.5, 2.16, 0.46],
    ref: [11.5, 3.56],
    kab: [9.3, 4.1, 1.0],
    kot: [1.2, 8.3, 3.36, 0.9, 2.1],
    tur: 5.9,
    sani: 6.4,
    hou: 8.2,
    kola: [
      [1.92, 0.47],
      [3.0, 0.47],
      [4.08, 0.47],
      [7.62, 0.47],
      [8.7, 0.47],
      [9.78, 0.47]
    ],
    vuz: [-12.0, -5.6, 3.22, 0.98, true],
    jm: [5.6, 1.66, 1.6, 0.46, 6.2]
  },
  motorova: {
    celo: 3.3,
    oz: [3.16, 1.34, 0.26],
    ref: [3.16, 1.62],
    kab: [1.15, 2.86, 1.14],
    kot: [2.14, 3.1, 1.74, 0.75, 0.94],
    tur: -0.9,
    sani: 2.6,
    hou: 1.7,
    kola: [
      [-1.95, 0.37],
      [1.95, 0.37]
    ],
    vuz: [-3.1, 0.02, 1.46, 1.22, false],
    jm: [-1.55, 1.2, 1.36, 0.3, 2.8]
  }
};
/** Jméno napsané na boku, když ho vlak má. */
export const jmenoV = (up?: string[]) => up?.find(u => u.startsWith('j:'))?.slice(2) || '';

// ═════════════ velké díly ═════════════
/** Turbína v gondole podél X: vpředu lopatky, vzadu žhavá dýza. */
function turbina(g: GB, x: number, y: number, R: number, L: number, c: CF, on: boolean) {
  g.push().t(x, y + R + 0.14, 0);
  for (const s of [-0.3, 0.3]) dil(g, s * L, -R - 0.16, 0, 0.16, R * 0.8, R * 1.3, '#4b4d48', { b: 0.02, e: KOV });
  rotX(g, -L / 2, 0, 0, [R * 0.62, 0, R * 0.74, 0.02, R * 0.92, L * 0.24, R, L * 0.45, R, L * 0.86, R * 0.96, L * 0.97, R * 0.86, L], c, 20, {
    e: -0.2
  });
  for (const t of [0.42, 0.62, 0.84]) rotX(g, -L / 2 + L * t, 0, 0, [R * 1.025, -0.025, R * 1.025, 0.025], MOS, 20, { e: KOV });
  // sání s lopatkami
  rotX(g, L / 2 - 0.02, 0, 0, [R * 0.86, 0, R * 0.8, -0.12, R * 0.8, -0.13, 0, -0.14], '#14110f', 20);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU,
      P = (r: number, d: number, dx: number): V3 => [L / 2 - 0.05 + dx, Math.sin(a + d) * r * R, Math.cos(a + d) * r * R];
    q4(g, P(0.2, 0, -0.03), P(0.8, -0.02, -0.03), P(0.8, 0.26, 0.03), P(0.2, 0.34, 0.03), '#6c706c', '#94988f', '#7f837c', '#5a5e5a', KOV);
  }
  rotX(g, L / 2 - 0.1, 0, 0, [R * 0.22, 0, R * 0.2, 0.08, R * 0.1, 0.2, 0, 0.24], CHROM, 10, { e: KOV });
  // dýza
  const [k, e] = zar('#ff7a2a', 1.3);
  rotX(g, -L / 2 - 0.16, 0, 0, [R * 0.5, 0, R * 0.52, 0.02, R * 0.62, 0.16], '#6a4a3a', 16, { e: KOV });
  rotX(g, -L / 2 - 0.08, 0, 0, [0, 0, R * 0.52, 0.001], TMA, 14);
  g.push()
    .t(-L / 2 - 0.1, 0, 0)
    .ry(-PI / 2);
  disc(g, R * 0.44, on ? k : '#1a1512', { seg: 14, e: on ? e : 0, mid: on ? zar('#ffd08a', 1.6)[0] : '#0d0b0a' });
  g.pop();
  g.pop();
}
/** Bicí hnědé trubky a měděné kolínko výfuku. */
const trouba = (g: GB, a: number[], R: number, c: CF = MED) => had(g, a, 8, R, c, { seg: 7, e: KOV });
/** Věž se dvěma kulomety, nebo s dělem. */
export function vezicka(g: GB, x: number, y: number, R: number, delo: boolean, c: (p: V3) => C3) {
  const P = (p: V3) => c([p[0] + x, p[1] + y, p[2]]);
  g.push().t(x, y, 0);
  rot(g, B2([R * 1.16, -0.1, R * 1.14, 0.08]), p => dk(P(p), 0.62), { seg: 20 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    dil(g, Math.cos(a) * R * 1.08, 0.08, Math.sin(a) * R * 1.08, 0.06, 0.04, 0.06, '#8f8a7e', { rovny: true, e: KOV, ry: -a });
  }
  g.ry(0.1);
  rot(g, B2([R, 0.08, R * 1.02, 0.3, R * 0.94, 0.5, R * 0.66, 0.68, 0, 0.72]), p => dk(P(p), lp(0.8, 1.14, p[1] / 0.7)), { seg: 20 });
  dil(g, R * 0.86, 0.14, 0, 0.34, 0.36, R * 0.9, p => dk(P(p), 0.88), { b: 0.05 });
  if (delo) {
    g.push()
      .t(R * 0.94, 0.36, 0)
      .rz(0.17);
    rotX(g, 0, 0, 0, [0.15, 0, 0.15, 0.62, 0.105, 0.68, 0.09, 2.5, 0.15, 2.54, 0.15, 2.9, 0.09, 2.94], '#282a27', 12, { e: KOV * 0.35 });
    rotX(g, 0.7, -0.16, 0, [0.07, 0, 0.07, 1.0, 0, 1.02], '#30322d', 8, { e: KOV * 0.5 });
    rotX(g, 2.94, 0, 0, [0.09, 0, 0, 0.001], TMA, 10);
    g.pop();
  } else
    for (const z of [-0.17, 0.17]) {
      g.push().t(R, 0.32, z);
      rotX(g, 0, 0, 0, [0.06, 0, 0.06, 0.7, 0.03, 0.74, 0.03, 1.2, 0.05, 1.22, 0.05, 1.34, 0, 1.34], '#2d2f2a', 9, { e: KOV });
      for (let i = 0; i < 5; i++) rotX(g, 0.14 + i * 0.12, 0, 0, [0.066, 0, 0.066, 0.04], '#15140f', 9);
      g.pop();
    }
  // poklop, průzor a držáky
  g.at(-R * 0.3, 0.68, R * 0.2, g => rot(g, B2([R * 0.38, 0, R * 0.38, 0.1, R * 0.3, 0.14, 0, 0.15]), p => dk(P(p), 1.08), { seg: 12 }));
  tyc(g, [-R * 0.9, 0.42, -0.3, -R * 1.1, 0.5, -0.3, -R * 1.1, 0.5, 0.3, -R * 0.9, 0.42, 0.3], 0.02, OCEL, { seg: 4, e: KOV });
  g.pop();
}
/** Klín: dvě silné radlice spojené do břitu, nahoře plošina a zuby. */
function klin(g: GB, x: number, q: Stav, pruh: Cl) {
  const P = lak('#4d4f4c', q, { bl: 0, f: 2.6, k: 0.8 }),
    L = 1.25,
    b = 1.62,
    y0 = 0.3,
    y1 = 1.72,
    F = (u: number, v: number): V3 => [x + L * (1 - u) + 0.34 * (1 - v) * (1 - u) - 0.1 * v, lp(y0, y1, v), 0.01 + b * u];
  obe(g, sd => {
    patch(
      g,
      6,
      5,
      (u, v) => F(1 - u, v),
      (p, u, v) => {
        const c = P([p[0], p[1], p[2] * sd]);
        return v < 0.1 ? mx(c, '#d0ccc0', 0.85) : v > 0.62 && v < 0.94 && Math.floor((u * 9 + v * 1.6) % 2) ? C(pruh) : dk(c, 0.85 + 0.35 * v);
      },
      { both: true, e: KOV * 0.7 }
    );
    lat(g, [...F(0, 1), ...F(1, 1)], 0.09, 0.09, dk('#6b6d68', 1), { n: 3, e: KOV });
    lat(g, [...F(0, 0), ...F(1, 0)], 0.08, 0.1, '#8b877c', { n: 3, e: KOV });
    // žebra zezadu ke skříni
    for (const v of [0.25, 0.8]) {
      const S = F(0.6, v);
      lat(g, [S[0] - 0.05, S[1], S[2], x - 0.5, S[1], S[2] * 0.8], 0.1, 0.12, '#3a3b37', { cap: false });
    }
    // zuby na horní hraně
    for (let i = 0; i < 4; i++) {
      const S = F(0.14 + i * 0.24, 1);
      g.at(S[0], S[1], S[2], g => rot(g, B2([0.07, 0, 0, 0.3]), '#a8a498', { seg: 5, e: KOV }));
    }
  });
  lat(g, [x + L + 0.34, y0, 0, x + L - 0.1, y1 + 0.08, 0], 0.1, 0.1, '#9a968a', { e: KOV });
}
const R_FR = 1.5,
  Y_FR = 1.86;
/** Kolo frézy: deset zkroucených lopatek, střed s kuželem. */
export function frezaKolo(g: GB, X: number, y: number, pruh: Cl) {
  const R = R_FR;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.2;
    patch(
      g,
      1,
      4,
      (u, v) => {
        const r = lp(0.3, R * 0.95, v),
          t = a + (u - 0.5) * lp(0.62, 0.3, v);
        return [X + 0.06 + (u - 0.5) * 0.5 + 0.1, y + Math.sin(t) * r, Math.cos(t) * r];
      },
      (_p, u, v) => (u > 0.5 ? mx('#8f8b80', '#5d5a52', v) : mx('#6d6a62', '#4a4843', v)),
      { both: true, e: KOV, flat: true }
    );
  }
  rotX(g, X, y, 0, [0.34, 0, 0.34, 0.26, 0.26, 0.4, 0.1, 0.66, 0, 0.72], CERV, 14);
  rotX(g, X + 0.3, y, 0, [0.35, -0.03, 0.35, 0.03], C(pruh), 14, { e: KOV });
}
/** Kde má lokomotiva kolo frézy (x od jejího středu, y nad kolejí) a jak je zvětšené. */
export const kdeFreza = (t: string): [number, number, number] | null => {
  const K = KOTVY[t];
  return K ? (t === 'motorova' ? [K.celo + 0.1 + (0.1 + 0.62) * 0.62, 0.16 + Y_FR * 0.62, 0.62] : [K.celo + 0.5 + 0.62, Y_FR, 1]) : null;
};
/** Žhavá dýza turbíny: x, y od středu lokomotivy. */
export const kdeDyza = (t: string): [number, number, number] | null => {
  const K = KOTVY[t];
  return K ? (t === 'motorova' ? [K.tur - 0.8, 2.36, 0.7] : [K.tur - 1.35, K.kot[2] + 0.6, 1.3]) : null;
};
/** Sněhová fréza: skříň a v ní velké kolo s lopatkami. */
function freza(g: GB, x: number, q: Stav, pruh: Cl, kolo = true) {
  const R = R_FR,
    y = Y_FR,
    P = lak('#4b3a32', q, { bl: 0, f: 1.8, k: 1.1 }),
    X = x + 0.62;
  // skříň: hranatý límec kolem kola
  const N = 28,
    kr = (a: number, r: number, dx: number): V3 => [X + dx, y + Math.sin(a) * r, Math.cos(a) * r],
    ct = (a: number, dx: number): V3 => {
      const s = Math.sin(a),
        c = Math.cos(a),
        k = Math.min(1.72 / Math.max(1e-6, Math.abs(c)), 1.62 / Math.max(1e-6, Math.abs(s)));
      return [X + dx, Math.max(0.28, y + s * k), c * k];
    };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      b = ((i + 1) / N) * TAU,
      pr = Math.floor(i / 2) % 2;
    q4(g, kr(b, R, 0.42), kr(a, R, 0.42), ct(a, 0.42), ct(b, 0.42), pr ? dk(pruh, 0.85) : P(ct(a, 0)), undefined, undefined, undefined, -0.1);
    q4(g, ct(b, 0.42), ct(a, 0.42), ct(a, -0.5), ct(b, -0.5), P(ct(a, 1)), undefined, dk(P(ct(a, 2)), 0.8));
    q4(g, kr(a, R, 0.42), kr(b, R, 0.42), kr(b, R, -0.2), kr(a, R, -0.2), '#5d5a54', undefined, '#2b2927', undefined, KOV);
    t3(g, [X - 0.2, y, 0], kr(b, R, -0.2), kr(a, R, -0.2), '#171513', '#24211f', '#24211f');
  }
  for (const dx of [0.4, -0.05, -0.48])
    for (let i = 0; i < N; i++) {
      const A = ct((i / N) * TAU, dx),
        B = ct(((i + 1) / N) * TAU, dx),
        k = 1.012;
      nos(g, [A[0], y + (A[1] - y) * k, A[2] * k], [B[0], y + (B[1] - y) * k, B[2] * k], 0.07, 0.05, dx > 0.3 ? '#6b675c' : '#33241f', {
        cap: false
      });
    }
  if (kolo) frezaKolo(g, X, y, pruh);
  // komín na sníh a hřídel ke stroji
  g.push()
    .t(X - 0.02, y + 1.5, 0.5)
    .rx(0.5);
  dil(g, 0, 0, 0, 0.6, 0.85, 0.5, P, { b: 0.05 });
  dil(g, 0, 0.84, 0.03, 0.5, 0.04, 0.4, TMA, { rovny: true });
  g.pop();
  dil(g, X - 0.85, 1.0, 0, 0.9, 1.5, 1.7, p => dk(P(p), 0.8), { b: 0.06 });
  for (const s of [1, -1]) lat(g, [X - 0.4, 0.5, s * 1.5, X - 1.1, 0.95, s * 1.2], 0.1, 0.14, '#3a3b37', { cap: false });
}
/** Varhany: devět začouzených píšťal, každá jinak vysoká. */
function varhany(g: GB, x: number, y: number, pod = false) {
  dil(g, x, y, 0, 0.5, 0.16, 1.7, '#33302b', { b: 0.03 });
  for (let i = 0; i < 9; i++) {
    const z = (i - 4) * 0.18,
      /** pod hlavní děla jsou nejvyšší píšťaly po krajích */ d = pod ? Math.max(0, Math.abs(i - 4) - 1) / 3 : 1 - Math.abs(i - 4) / 4,
      h = (pod ? 0.6 : 0.72) + 0.62 * d ** 0.8,
      R = 0.062 + 0.012 * (1 - Math.abs(i - 4) / 4);
    g.at(x + (i % 2 ? 0.1 : -0.06), y + 0.14, z, g => {
      rot(g, B2([R * 0.5, 0, R, 0.12, R, h * 0.3]), MOS, { seg: 9, e: KOV });
      rot(g, B2([R * 0.8, h * 0.3, R * 0.8, h * 0.3 + 0.05]), '#2a1c10', { seg: 9 });
      rot(
        g,
        B2([R, h * 0.3 + 0.05, R, h - 0.06, R * 1.25, h - 0.05, R * 1.25, h, R * 0.7, h]),
        (p: V3) => mx('#5f5a50', '#2b2926', nz(p[1] * 6 + i, i)),
        { seg: 9, e: KOV }
      );
      rot(g, B2([R * 0.7, h, 0, h - 0.02]), TMA, { seg: 7 });
    });
  }
  for (const s of [1, -1]) {
    dil(g, x, y, s * 0.92, 0.56, 1.0, 0.1, '#2f2b26', { b: 0.03 });
    g.at(x, y + 1.0, s * 0.92, g => rot(g, B2([0.05, 0, 0.09, 0.08, 0.05, 0.17, 0, 0.18]), MOS, { seg: 8, e: KOV }));
  }
  lat(g, [x - 0.2, y + 0.62, -0.9, x - 0.2, y + 0.62, 0.9], 0.05, 0.07, MOS, { e: KOV });
}
/** Trojice houkaček na držáku. */
function trojhlas(g: GB, x: number, y: number) {
  for (const [i, L] of [0.62, 0.48, 0.38].entries()) {
    const z = (i - 1) * 0.2;
    rotX(g, x, y + 0.16, z, [0.03, 0, 0.035, L * 0.6, 0.06, L * 0.86, 0.11, L, 0.09, L], HRANA, 9, { e: KOV });
    dil(g, x + 0.05, y, z, 0.06, 0.16, 0.05, '#3a3b37', { rovny: true });
  }
}
/** Lodní siréna: mosazný zvon na sloupku s klapkou. */
function sirena(g: GB, x: number, y: number) {
  g.at(x, y, 0.28, g => {
    rot(g, B2([0.12, 0, 0.07, 0.06, 0.06, 0.3, 0.11, 0.33, 0.11, 0.37]), '#4a463c', { seg: 10, e: KOV });
    rot(g, B2([0.13, 0.43, 0.15, 0.46, 0.15, 0.98, 0.11, 1.08, 0.04, 1.14, 0.04, 1.2, 0, 1.21]), MOS, { seg: 12, e: KOV });
    rot(g, B2([0.155, 0.6, 0.155, 0.64]), MED, { seg: 12, e: KOV });
  });
  g.at(x + 0.02, y, -0.26, g => {
    rot(g, B2([0.09, 0, 0.05, 0.05, 0.045, 0.26, 0.08, 0.28]), '#4a463c', { seg: 9, e: KOV });
    rot(g, B2([0.09, 0.33, 0.1, 0.35, 0.1, 0.72, 0.07, 0.8, 0, 0.82]), MOS, { seg: 10, e: KOV });
  });
  trouba(g, [x - 0.02, y + 0.04, 0.28, x - 0.25, y + 0.14, 0.1, x - 0.25, y + 0.12, -0.12, x, y + 0.04, -0.26], 0.03);
}
/** Vysoký příhradový stožár s dráty a červeným světlem. */
function stozar(g: GB, x: number, y: number, L: number, on: boolean) {
  // bez dálky nejsou ani dráty: stojí mezi nákladem
  const draty = L > 0;
  const h = 2.5;
  for (const [a, b] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1]
  ])
    lat(g, [x + a * 0.2, y, b * 0.2, x + a * 0.05, y + h, b * 0.05], 0.03, 0.03, '#6c6a61', { cap: false, e: KOV });
  for (let i = 0; i < 6; i++) {
    const t = i / 6,
      u = (i + 1) / 6,
      r = (q: number) => lp(0.2, 0.05, q),
      s = i % 2 ? 1 : -1;
    for (const z of [1, -1]) cara(g, [x - s * r(t), y + h * t, z * r(t), x + s * r(u), y + h * u, z * r(u)], 0.022, [0, 0, z], '#5b5951');
    for (const z of [1, -1]) cara(g, [x + z * r(t), y + h * t, -s * r(t), x + z * r(u), y + h * u, s * r(u)], 0.022, [z, 0, 0], '#5b5951');
  }
  for (const [k, w] of [
    [0.7, 0.7],
    [0.9, 0.5]
  ])
    lat(g, [x, y + h * k, -w, x, y + h * k, w], 0.035, 0.035, '#6c6a61', { e: KOV });
  if (draty)
    for (const z of [-0.66, 0, 0.66])
      had(g, [x, y + h * 0.7, z, x - L / 2, y + h * 0.7 - 0.45, z * 0.8, x - L, y + 0.5, z * 0.6], 6, 0.012, '#1f1d1b', { seg: 3 });
  if (draty) {
    for (const z of [-0.45, 0.45]) lat(g, [x - L, y, z, x - L, y + 0.52, z], 0.04, 0.04, '#5b5951');
    lat(g, [x - L, y + 0.5, -0.5, x - L, y + 0.5, 0.5], 0.04, 0.04, '#5b5951');
  }
  const [c, e] = zar('#ff3a1c', 1.4);
  g.at(x, y + h, 0, g => rot(g, B2([0.05, 0, 0.09, 0.05, 0.08, 0.17, 0, 0.21]), on ? c : '#6a2218', { seg: 9, e: on ? e : 0 }));
}
/** Střešní světlomet na otočné vidlici. */
function svetlomet(g: GB, x: number, y: number, q: Stav, k = 1) {
  g.push().t(x, y, 0).s(k);
  rot(g, B2([0.34, 0, 0.32, 0.1, 0.12, 0.14, 0.1, 0.24]), '#3f413c', { seg: 12 });
  for (const z of [-0.42, 0.42]) lat(g, [0, 0.2, z * 0.5, 0, 0.62, z], 0.07, 0.07, '#55574f', { e: KOV });
  lat(g, [0, 0.22, -0.24, 0, 0.22, 0.24], 0.08, 0.07, '#55574f');
  g.t(-0.3, 0.64, 0).rz(0.05);
  rotX(
    g,
    0,
    0,
    0,
    [0, 0, 0.2, 0.01, 0.34, 0.12, 0.37, 0.3, 0.37, 0.62, 0.4, 0.63, 0.4, 0.69, 0.36, 0.69],
    p => dk('#5f625a', 0.85 + 0.3 * sst(-0.3, 0.3, p[1])),
    18,
    { e: -0.15 }
  );
  for (let i = 0; i < 3; i++) rotX(g, 0.36 + i * 0.09, 0, 0, [0.385, 0, 0.385, 0.03], '#3a3c37', 18);
  reflektor(g, 0.67, 0, 0, 0.35, q, { kruh: '#4a4c46', hl: 0.03, seg: 18 });
  for (const z of [-0.18, 0, 0.18]) lat(g, [0.72, -0.35, z, 0.72, 0.35, z], 0.015, 0.02, '#2a2b27', { cap: false });
  g.pop();
}

// ═════════════ co visí na čele ═════════════
/** Ozdoba kolmo na osu X; střed v počátku, k = zvětšení. */
function ozdoba(g: GB, id: string, x: number, y: number, k: number, on: boolean) {
  if (!id) return;
  g.push()
    .t(x, y, 0)
    .ry(PI / 2)
    .s(k / 0.6);
  // teď je +Z dopředu, X do boku
  const ZEL = '#5d5a52';
  if (id === 'lebka') {
    const K = (p: V3): C3 => mx('#b5a98a', '#5f5440', 0.75 * nz2(p[0] * 5, p[1] * 5, 2) + 0.35 * sst(0.1, -0.4, p[1]));
    g.at(0, 0.16, 0.1, g => (g.s(1, 0.82, 0.8), rot(g, B2([0, -0.3, 0.2, -0.22, 0.31, 0, 0.25, 0.2, 0, 0.3]), K, { seg: 12 })));
    patch(
      g,
      8,
      4,
      (u, v) => {
        const a = lp(-0.2, PI + 0.2, u),
          w = lp(0.24, 0.11, v);
        return [Math.cos(a) * w, lp(0.12, -0.52, v), 0.12 + Math.sin(a) * lp(0.2, 0.16, v) + 0.16 * v];
      },
      K,
      { both: true }
    );
    for (const s of [1, -1]) {
      g.push()
        .t(s * 0.15, 0.1, 0.32)
        .ry(s * 0.45)
        .rz(s * 0.4);
      disc(g, 0.085, '#14100c', { seg: 9, ry: 0.06, mid: on ? zar('#c8281a', 1.6)[0] : '#0a0806', e: on ? 0.35 : 0 });
      g.pop();
      nos(g, [s * 0.24, 0.02, 0.14], [s * 0.3, 0.2, 0.02], 0.07, 0.06, K);
      g.at(s * 0.2, 0.36, 0.04, g => rot(g.rz(-s * 0.35), B2([0.08, 0, 0.05, 0.14, 0, 0.3]), K, { seg: 6 }));
      g.at(s * 0.09, -0.5, 0.4, g => rot(g.rx(PI), B2([0.032, 0, 0.022, 0.09, 0, 0.2]), '#c9bd9e', { seg: 6 }));
      for (let i = 0; i < 3; i++)
        g.at(s * (0.12 + i * 0.02), -0.4 + i * 0.1, 0.33 - i * 0.05, g => rot(g.rx(PI), B2([0.02, 0, 0, 0.09]), '#c9bd9e', { seg: 5 }));
      // přidrátovaná k mřížím
      had(g, [s * 0.3, 0.05, 0.1, s * 0.5, 0.12, 0.05, s * 0.6, 0.02, -0.02], 4, 0.012, ZEL, { seg: 4, e: KOV });
    }
    g.push().t(0, -0.42, 0.46).rx(-0.4);
    disc(g, 0.06, '#1a140e', { seg: 8, ry: 0.045 });
    g.pop();
  } else if (id === 'majak') {
    // rudé světlo v kleci
    const [c, e] = zar('#ff2414', 1.7);
    rotZ(g, 0, 0, 0, [0.34, 0, 0.34, 0.08, 0.27, 0.12, 0.27, 0.16], '#33342f', 14);
    rotZ(g, 0, 0, 0, [0.24, 0.12, 0.24, 0.3, 0.17, 0.43, 0, 0.47], on ? c : '#4a1712', 14, on ? e : -0.5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      had(g, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1, Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.36, 0, 0, 0.54], 5, 0.018, ZEL, {
        seg: 4,
        e: KOV
      });
    }
    rotZ(g, 0, 0, 0.28, [0.31, 0, 0.31, 0.03, 0.28, 0.03], ZEL, 14, KOV);
  } else if (id === 'retezy') {
    // těžké řetězy a hák
    const clanek = (x: number, y: number, z: number, a: number, r: number) =>
      g.at(x, y, z, g => {
        g.rz(a);
        if (r) g.ry(PI / 2);
        for (let i = 0; i < 8; i++) {
          const p = (i / 8) * TAU,
            q = ((i + 1) / 8) * TAU;
          nos(
            g,
            [Math.cos(p) * 0.05, Math.sin(p) * 0.085, 0],
            [Math.cos(q) * 0.05, Math.sin(q) * 0.085, 0],
            0.028,
            0.028,
            dk(ZEL, 0.8 + 0.3 * nz(x * 9, y * 9)),
            { cap: false, e: KOV }
          );
        }
      });
    for (const [xa, ya, xb, yb, pr] of [
      [-0.95, 0.42, 0.95, 0.42, 0.62],
      [-0.95, 0.3, 0.95, 0.3, 0.98],
      [-0.7, 0.45, 0.2, 0.45, 0.4]
    ]) {
      const n = Math.round(Math.hypot(xb - xa, pr) * 8.5);
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          yy = (v: number) => lp(ya, yb, v) - pr * 4 * v * (1 - v),
          a = Math.atan2(yy(Math.min(1, u + 0.02)) - yy(Math.max(0, u - 0.02)), (xb - xa) * 0.04);
        clanek(lp(xa, xb, u), yy(u), 0.16 + 0.05 * (i % 2) + pr * 0.06, a + PI / 2, i % 2);
      }
    }
    for (const s of [1, -1]) rotZ(g, s * 0.95, 0.38, 0, [0.12, 0, 0.12, 0.08, 0.06, 0.1, 0.06, 0.24, 0, 0.25], '#3a3b37', 10, KOV);
    had(
      g,
      [0.05, -0.62, 0.2, 0.05, -0.8, 0.22, 0.2, -0.95, 0.22, 0.34, -0.82, 0.22, 0.3, -0.7, 0.22],
      8,
      [0.05, 0.05, 0.05, 0.05, 0.045, 0.04, 0.03, 0.02, 0.01],
      ZEL,
      { seg: 6, e: KOV }
    );
  } else if (id === 'hroty') {
    // vějíř kovaných bodců
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 7; i++) {
        const X = (i - 3) * 0.25 + (r ? 0.12 : 0),
          Y = r ? 0.18 : -0.18;
        if (r && i === 6) continue;
        g.push()
          .t(X, Y, 0.02)
          .ry(X * 0.5)
          .rx(-Y * 0.9);
        rotZ(
          g,
          0,
          0,
          0,
          [0.085, 0, 0.085, 0.05, 0.05, 0.07, 0.042, 0.16, 0, 0.62 - 0.1 * Math.abs(i - 3) * 0.6],
          p => mx('#6e6a60', '#2f2c28', nz(p[0] * 20, p[2] * 9)),
          6,
          KOV
        );
        g.pop();
      }
    dil(g, 0, -0.32, -0.02, 1.9, 0.66, 0.05, '#34362f', { b: 0.02 });
  } else if (id === 'maska') {
    // obří plynová maska z plechu: skla svítí, filtr a hadice ke kotli
    const K = (p: V3): C3 => dk(mx('#4d5145', '#2a2c26', nz2(p[0] * 4, p[1] * 4, 3)), 0.8 + 0.5 * sst(-0.4, 0.5, p[1]));
    patch(
      g,
      14,
      7,
      (u, v) => {
        const a = lp(-0.06, PI + 0.06, u),
          w = [0.24, 0.42, 0.52, 0.54, 0.52, 0.46, 0.34, 0.16][Math.round(v * 7)],
          y = lp(-0.56, 0.62, v);
        return [Math.cos(a) * w, y, Math.max(0, Math.sin(a)) * w * 0.72];
      },
      K
    );
    const [c, e] = zar('#e08a2a', 1.3);
    for (const s of [1, -1]) {
      g.push()
        .t(s * 0.22, 0.14, 0.3)
        .ry(s * 0.42);
      rotZ(g, 0, 0, 0, [0.2, -0.04, 0.2, 0.09, 0.165, 0.1, 0.16, 0.05], '#77736a', 14, KOV);
      rotZ(g, 0, 0, 0.05, [0.16, 0, 0.1, 0.045, 0, 0.055], on ? c : '#1a1c18', 12, on ? e : -0.85);
      g.pop();
      for (const y of [0.42, -0.02]) lat(g, [s * 0.5, y, 0.02, s * 0.74, y + 0.1, -0.16], 0.02, 0.09, '#26241f');
    }
    rotZ(g, 0, -0.26, 0.24, [0.2, 0, 0.2, 0.12, 0.24, 0.13, 0.24, 0.34, 0.2, 0.37, 0, 0.37], '#565a4e', 14, KOV * 0.6);
    for (let i = 0; i < 5; i++) dil(g, -0.13 + i * 0.065, -0.4, 0.615, 0.025, 0.28, 0.01, '#121110', { rovny: true, ao: 0 });
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      rotZ(g, 0.24 + 0.62 * u, -0.34 - 0.16 * Math.sin(u * PI), 0.4 - 0.44 * u, [0.075, 0, 0.09, 0.03, 0.075, 0.06], '#24231f', 8);
    }
  } else if (id === 'zvon') {
    // litý zvon na třmenu
    const K = (p: V3): C3 => mx('#6b5c3c', '#33433b', nz2(p[0] * 5, p[1] * 5, 4));
    for (const s of [1, -1]) lat(g, [s * 0.5, -0.42, 0.06, s * 0.5, 0.56, 0.2], 0.1, 0.09, '#33342f', { e: KOV });
    lat(g, [-0.55, 0.58, 0.22, 0.55, 0.58, 0.22], 0.11, 0.12, '#33342f', { e: KOV });
    g.at(0, -0.36, 0.3, g => {
      rot(g, B2([0.41, 0, 0.44, 0.03, 0.42, 0.09, 0.32, 0.26, 0.27, 0.5, 0.24, 0.7, 0.14, 0.8, 0, 0.82]), K, { seg: 18, e: KOV * 0.8 });
      rot(g, B2([0.38, 0.01, 0.2, 0.3, 0, 0.31]), '#0f0d0b', { seg: 14 });
      for (const y of [0.13, 0.62]) rot(g, B2([y < 0.3 ? 0.4 : 0.262, y, y < 0.3 ? 0.385 : 0.258, y + 0.035]), '#8a774c', { seg: 18, e: KOV });
      rot(g, B2([0, -0.12, 0.07, -0.08, 0.08, -0.02, 0.03, 0.06]), '#2a2824', { seg: 8, e: KOV });
    });
  }
  g.pop();
}
/** Rotační díl podél osy Z (dopředu): dvojice poloměr, vzdálenost. */
function rotZ(g: GB, x: number, y: number, z: number, P: number[], c: CF, seg = 12, e = 0) {
  g.push()
    .t(x, y, z)
    .rx(PI / 2);
  rot(g, B2(P), c, { seg, e });
  g.pop();
}

/** Všechno vylepšení lokomotivy. Volá se na konci modelu, ve stejných souřadnicích. */
export function vybava(g: GB, t: string, q: Stav, up: string[] | undefined, N: Nat, NV: Nat, jen = false) {
  const K0 = KOTVY[t];
  if (!K0 || q.vrak) return;
  const K = jen ? { ...K0, vuz: undefined } : K0,
    st = (s: string) => stupen(up, s),
    telo = N.a,
    pruh = N.z,
    PLN = lakN(natPancir(N), q, { s: 31, k: 1.2 }),
    PLV = lakN(natPancir(NV), q, { s: 31, k: 1.2 }),
    /** pláty nesou nátěr vlaku; k = o kolik tmavší */ pl = (k: number) => (p: V3) => dk(PLN(p), k),
    P = lakN(N, q, { s: 11 }),
    ZL = lak(pruh, q, { bl: 0, f: 1.6, k: 0.8, s: 3 }),
    [ko0, ko1, koY, koZ] = K.kot,
    [kx, ky] = K.kab,
    para = t === 'parni' || t === 'obrneny',
    /** už od výroby v pancíři */ tank = t === 'obrneny' || t === 'kolos',
    maly = t === 'motorova',
    m = maly ? 0.55 : 1,
    zbr = tank ? 0 : st('kulomet');
  // ——— jméno ———
  const jm = jen ? '' : jmenoV(up);
  if (jm) {
    const [x, y, z, h, w] = K.jm,
      hh = Math.min(h, (w / (jm.length * 5.9)) * 6);
    obe(g, sd =>
      naBok(g, sd, x, y - hh / 2, z + 0.012, () => {
        // podklad v barvě stroje, ať je jméno čitelné i na vzoru
        q4(g, [-w / 2, -h * 0.35, 0], [w / 2, -h * 0.35, 0], [w / 2, h * 1.2, 0], [-w / 2, h * 1.2, 0], dk(telo, 0.55));
        for (const [a, b] of [
          [-0.35, -0.27],
          [1.12, 1.2]
        ])
          q4(g, [-w / 2, h * a, 0.004], [w / 2, h * a, 0.004], [w / 2, h * b, 0.004], [-w / 2, h * b, 0.004], C(pruh));
        g.push().t(0, 0, 0.006);
        napis(g, jm, hh, p => ZL(p), { t: hh * 0.17 });
        g.pop();
      })
    );
  }
  ozdoba(g, celoV(up), K.oz[0], K.oz[1], K.oz[2], q.on);

  // ——— stroj ———
  const s1 = st('stroj');
  if (s1) {
    // leštěné trubky podél stroje
    obe(g, () => {
      for (const [dy, R] of [
        [0.0, 0.05],
        [0.14, 0.035]
      ]) {
        const y = koY - (para ? 0.42 : 0.22) * m + dy * m,
          z = koZ + (para ? 0.26 : 0.09) * m;
        trouba(
          g,
          [ko0 + 0.1, y, z, lp(ko0, ko1, 0.3), y + 0.02, z + 0.03, lp(ko0, ko1, 0.7), y, z + 0.03, ko1 - 0.2, y - 0.3 * m, z],
          R * m,
          dy ? MOS : MED
        );
      }
    });
    if (!para) for (const z of [-0.3, 0.3]) g.at(maly ? 2.35 : 6.7, koY - 0.02, z * m, g => (rot(g, B2([0.1 * m, 0, 0.08 * m, 0.42 * m, 0.11 * m, 0.46 * m, 0.07 * m, 0.46 * m]), CHROM, { seg: 10, e: KOV }), g.t(0, 0.4 * m, 0), rot(g, B2([0.07 * m, 0, 0, 0]), TMA, { seg: 8 }))); // prettier-ignore
  }
  if (s1 > 1) {
    // přeplňování: šnek dmychadla po obou stranách a sací košík
    obe(g, () => {
      g.push()
        .t(K.sani, koY - (para ? 0.12 : 0.02) * m, (koZ + 0.16) * (maly ? 0.6 : 1))
        .rx(0.2);
      g.push().rx(PI / 2);
      rot(
        g,
        B2([0.12 * m, 0.24 * m, 0.24 * m, 0.22 * m, 0.42 * m, 0.1 * m, 0.42 * m, -0.1 * m, 0.24 * m, -0.2 * m, 0, -0.2 * m]),
        (p: V3) => dk('#5f625d', 0.8 + 0.4 * nz(p[0] * 5, p[2] * 5)),
        { seg: 16, e: KOV }
      );
      g.pop();
      g.t(0, 0, 0.25 * m);
      disc(g, 0.15 * m, '#15120f', { seg: 12, mid: '#3a3631' });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        cara(g, [0, 0, 0.01, Math.cos(a) * 0.14 * m, Math.sin(a) * 0.14 * m, 0.01], 0.03 * m, [0, 0, 1], '#8a8c85', KOV);
      }
      g.pop();
      trouba(
        g,
        [K.sani + 0.4 * m, koY + 0.05, (koZ + 0.16) * m, K.sani + 0.75 * m, koY + 0.28 * m, 0.4 * m, K.sani + 0.95 * m, koY + 0.06, 0.12],
        0.09 * m
      );
    });
    // koruna na komíně
    const [cx, cy] = t === 'parni' ? [8.85, 4.04] : t === 'obrneny' ? [3.0, 3.62] : t === 'kolos' ? [2.4, 3.4] : maly ? [2.18, 3.0] : [6.0, 3.24];
    if (!maly)
      g.at(cx, cy, 0, g => rot(g, B2([0.3, 0, 0.32, 0.18, 0.46, 0.34, 0.5, 0.36, 0.5, 0.42, 0.36, 0.42, 0.28, 0.2]), MED, { seg: 16, e: KOV }));
  }
  if (s1 > 2) {
    turbina(g, K.tur, maly ? 1.9 : koY - 0.06, maly ? 0.32 : 0.52, maly ? 1.3 : 2.3, p => dk(P(p), 1.08), q.on);
    if (maly) for (const z of [-0.2, 0.2]) lat(g, [K.tur, 0.95, z, K.tur, 1.94, z], 0.07, 0.07, '#4b4d48');
    // odkláněče dýmu u parní, svislá žebra u ostatních
    if (t === 'parni')
      obe(g, () => {
        const c = (p: V3) => dk(P(p), 1.05);
        pn(g, [7.7, 2.0, 1.36], [9.75, 2.0, 1.36], [9.75, 3.62, 1.2], [7.95, 3.62, 1.2], 4, 3, c);
        pn(g, [9.75, 2.0, 1.32], [7.7, 2.0, 1.32], [7.95, 3.62, 1.16], [9.75, 3.62, 1.16], 4, 3, p => dk(P(p), 0.6));
        lat(g, [7.95, 3.62, 1.18, 9.75, 3.62, 1.18], 0.06, 0.06, MOS, { e: KOV });
        lat(g, [9.76, 2.0, 1.34, 9.76, 3.62, 1.18], 0.06, 0.06, MOS, { e: KOV });
        cara(g, [7.8, 2.5, 1.325, 9.74, 2.5, 1.325], 0.1, [0, 0.1, 1], bar(ZL, [8, 2, 1]));
      });
  }

  // ——— kola a spřáhla ———
  const s2 = st('tah');
  if (s2) {
    const xb = K.celo + 0.06;
    // velké spřáhlo a mosazné talíře nárazníků
    dil(g, xb + 0.18 * m, 0.92, 0, 0.42 * m, 0.42 * m, 0.4 * m, '#3a3b37', { b: 0.05, e: KOV });
    dil(g, xb + 0.42 * m, 0.98, 0.08 * m, 0.2 * m, 0.3 * m, 0.22 * m, '#6b675d', { b: 0.04, e: KOV });
    if (!maly && !st('pluh'))
      for (const s of [1, -1])
        rotX(
          g,
          xb + 0.36,
          t === 'vlak' ? 1.14 : tank ? (t === 'kolos' ? 0.84 : 0.92) : 1.2,
          s * 0.88,
          [0.24, 0, 0.27, 0.02, 0.26, 0.06, 0, 0.09],
          MOS,
          16,
          { e: KOV }
        );
  }
  if (s2 > 1)
    obe(g, () => {
      // broušené obruče a těžký střed na každém kole
      for (const [x, R] of K.kola) {
        g.push().t(x, 0.2 + R, 0.835);
        const n = 20;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU,
            F = (w: number, r: number): V3 => [Math.cos(w) * r, Math.sin(w) * r, 0];
          q4(g, F(a, R * 0.84), F(a, R * 0.99), F(b, R * 0.99), F(b, R * 0.84), HRANA, undefined, dk(HRANA, 0.7), undefined, KOV);
        }
        g.t(0, 0, para ? 0.03 : 0.02);
        disc(g, R * 0.24, '#34362f', { seg: 10, e: KOV, mid: '#5f5b51' });
        g.pop();
      }
    });
  if (s2 > 2)
    obe(g, () => {
      // trakční motory mezi koly a silné pružiny
      for (const [i, [x, R]] of K.kola.entries()) {
        const d = K.kola[i + 1];
        if (d && d[0] - x < 2) {
          const mx0 = (x + d[0]) / 2;
          rotX(g, mx0 - 0.2, 0.2 + R * 1.15, 1.02, [0, 0, 0.2, 0.01, 0.22, 0.06, 0.22, 0.34, 0.2, 0.4, 0, 0.41], '#3c4144', 12, { e: KOV * 0.6 });
          for (const k of [0.1, 0.2, 0.3]) rotX(g, mx0 - 0.2 + k, 0.2 + R * 1.15, 1.02, [0.235, 0, 0.235, 0.03], '#2b3338', 12);
        }
        for (let j = 0; j < 4; j++)
          g.at(x, 0.2 + R * 2 + 0.02 + j * 0.055, 1.0, g => rot(g, B2([0.075, 0, 0.095, 0.02, 0.075, 0.04]), '#4b4842', { seg: 9, e: KOV }));
      }
    });

  // ——— palivo ———
  const s3 = st('nadrz');
  if (s3 > 1)
    obe(g, () => {
      const L = maly ? 1.0 : 2.7,
        [x, y, z] = (
          { parni: [5.7, 1.98, 1.12], vlak: [8.3, 1.72, 1.16], obrneny: [jen ? 0.6 : 8.4, 0.62, 1.32], kolos: [5.85, 0.62, 1.4] } as Record<
            string,
            number[]
          >
        )[t] || [-1.6, 0.62, 1.14],
        R = maly ? 0.17 : 0.25;
      rotX(g, x - L / 2, y, z, [0, 0, R * 0.7, 0.01, R, 0.09, R, L / 2, R, L - 0.09, R * 0.7, L - 0.01, 0, L], p => dk(P(p), 1.12), 14, { e: -0.1 });
      for (const k of [0.16, 0.5, 0.84]) rotX(g, x - L / 2 + L * k - 0.03, y, z, [R * 1.05, 0, R * 1.05, 0.06], MOS, 14, { e: KOV });
      g.at(x + L * 0.3, y + R - 0.02, z, g => rot(g, B2([0.06, 0, 0.06, 0.07, 0.09, 0.08, 0.09, 0.12, 0, 0.13]), CERV, { seg: 9 }));
      trouba(g, [x - L * 0.5, y, z, x - L * 0.56, y + 0.12, z - 0.05, x - L * 0.56, y + 0.3, z - 0.3 * m], 0.035);
    });
  if (s3 > 2) {
    // výměník: měděný svazek na střeše kabiny nebo kapotě
    const [x, y] = ({ parni: [-0.55, 3.02], vlak: [1.02, 2.34], obrneny: [3.95, 2.3], kolos: [4.6, 3.56] } as Record<string, number[]>)[t] || [
        -0.3, 1.5
      ],
      w = maly ? 0.5 : 0.8;
    dil(g, x, y, 0, w, 0.5 * (maly ? 0.7 : 1), 1.7, '#3b3e3c', { b: 0.04 });
    for (let i = 0; i < 9; i++)
      dil(g, x, y + 0.06, -0.76 + i * 0.19, w + 0.06, 0.44 * (maly ? 0.7 : 1), 0.05, i % 2 ? MED : MOS, { rovny: true, e: KOV });
    for (const s of [1, -1])
      trouba(
        g,
        [x, y + 0.5 * m, s * 0.5, x + 0.3, y + 0.78 * m, s * 0.5, x + 0.8 * m, y + 0.6 * m, s * 0.6, x + 1.2 * m, y + 0.3 * m, s * 0.7],
        0.06 * m
      );
  }

  // ——— náklad na pevném vagonu ———
  const s4 = st('korba');
  if (s4 > 1 && K.vuz) {
    const [a, b, y, z, ploch] = K.vuz,
      D = lakN(NV, q, { s: 8 }),
      h = s4 > 2 ? 0.5 : 0.95;
    obe(g, () => {
      // sloupky a prkna nad bočnicí
      const n = Math.max(3, Math.round((b - a) / 1.1));
      for (let i = 0; i <= n; i++) lat(g, [lp(a, b, i / n), y - 0.1, z, lp(a, b, i / n), y + h, z], 0.07, 0.09, '#3a3b37', { up: [1, 0, 0] });
      for (let j = 0; j < Math.round(h / 0.24); j++) {
        const Y = y + 0.02 + j * 0.24;
        pn(g, [a, Y, z + 0.03], [b, Y, z + 0.03], [b, Y + 0.2, z + 0.03], [a, Y + 0.2, z + 0.03], 10, 1, p =>
          dk(D([p[0], p[1], j]), 0.92 + 0.16 * (j % 2))
        );
        pn(g, [b, Y, z - 0.02], [a, Y, z - 0.02], [a, Y + 0.2, z - 0.02], [b, Y + 0.2, z - 0.02], 4, 1, p => dk(D([p[0], p[1], j]), 0.6));
      }
      lat(g, [a, y + h, z, b, y + h, z], 0.08, 0.07, '#4a4c46');
    });
    if (s4 > 2) {
      // dva kontejnery a jeřáb, který si je naloží sám
      const L = (b - a - (maly ? 0.9 : 2.2)) / 2,
        barvy = [mx(NV.a, '#5a3b2a', 0.5), mx(NV.a, '#34403f', 0.6)];
      for (let i = 0; i < 2; i++) {
        const cx = a + L / 2 + 0.1 + i * (L + 0.12),
          c = lak(barvy[i], q, { bl: 0, f: 1.4, k: 0.6, s: i * 9 }),
          H = maly ? 0.62 : 1.15,
          W = z * 2 - 0.22;
        dil(g, cx, y + 0.02, 0, L, H, W, c, { b: 0.03, top: p => dk(c(p), 1.12) });
        obe(g, () => {
          const n = Math.round(L / 0.26);
          for (let j = 1; j < n; j++)
            dil(g, cx - L / 2 + (j / n) * L, y + 0.1, W / 2 + 0.012, 0.09, H - 0.16, 0.05, p => dk(c(p), 1.18), { rovny: true });
          for (const s of [1, -1])
            lat(g, [cx + s * (L / 2 - 0.04), y + 0.02, W / 2, cx + s * (L / 2 - 0.04), y + H, W / 2], 0.09, 0.09, dk(barvy[i], 0.7));
        });
      }
      const jx = b - (maly ? 0.3 : 0.75),
        k = maly ? 0.5 : 1;
      g.at(jx, y, 0, g => rot(g, B2([0.42 * k, 0, 0.42 * k, 0.24 * k, 0.24 * k, 0.32 * k, 0.2 * k, 1.5 * k]), '#4a4c46', { seg: 12, e: KOV * 0.5 }));
      lat(g, [jx, y + 1.4 * k, 0, jx - 3.1 * k, y + 2.35 * k, 0], 0.2 * k, 0.24 * k, (p: V3) => mx('#5f5a48', '#3a3630', nz(p[0] * 3, p[1] * 3)), {
        n: 5
      });
      lat(g, [jx - 0.15, y + 0.7 * k, 0, jx - 1.4 * k, y + 1.76 * k, 0], 0.09 * k, 0.09 * k, '#a8a498', { e: KOV });
      lat(g, [jx + 0.5 * k, y + 1.25 * k, 0, jx - 0.1, y + 1.45 * k, 0], 0.34 * k, 0.4 * k, '#4b4d48');
      tyc(g, [jx - 3.05 * k, y + 2.3 * k, 0, jx - 3.05 * k, y + 1.5 * k, 0], 0.014, '#2a2927', { seg: 3 });
      tyc(g, [jx - 3.05 * k, y + 1.52 * k, 0, jx - 3.0 * k, y + 1.4 * k, 0, jx - 3.12 * k, y + 1.34 * k, 0], 0.035 * k, CERV, { seg: 5 });
    } else if (ploch)
      for (let i = 0; i < 7; i++) {
        const x = lp(a + 0.8, b - 0.8, i / 6),
          c = ['#5a4836', '#4c4f42', '#655440'][i % 3];
        dil(g, x, y + 0.02, (i % 2 ? 0.35 : -0.3) * m, 1.05 * m, 0.55 + 0.25 * nz(i, 2), 1.1 * m, lak(c, q, { bl: 0, s: i }), { b: 0.03 });
      }
  }

  // ——— Kolos: první stupně ———
  // z továrny má hladký pancíř, takže i první pluh, schrány, sud a prut musí být vidět
  if (t === 'kolos') {
    if (st('pluh') === 1) {
      g.push()
        .t(K.celo + 0.06, 0.2, 0)
        .s(0.7, 0.5, 0.9);
      klin(g, 0.12, q, pruh);
      g.pop();
    }
    if (s4 === 1 && K.vuz)
      obe(g, () => {
        const [a, b, y, z] = K.vuz!,
          D = lakN(NV, q, { s: 8 });
        for (let i = 0; i < 4; i++) {
          const x = lp(a + 0.95, b - 0.95, i / 3);
          dil(g, x, y - 1.32, z + 0.52, 1.25, 0.78, 0.42, p => dk(D(p), 1.08), { b: 0.03 });
          for (const s of [-0.36, 0.36]) dil(g, x + s, y - 1.0, z + 0.745, 0.07, 0.2, 0.04, '#8b877c', { rovny: true, e: KOV });
          lat(g, [x - 0.6, y - 0.56, z + 0.74, x + 0.6, y - 0.56, z + 0.74], 0.03, 0.05, '#34352f');
        }
      });
    if (s3 === 1)
      obe(g, () => {
        rotX(g, 5.1, 0.72, 1.46, [0, 0, 0.17, 0.01, 0.22, 0.07, 0.22, 1.35, 0.17, 1.42, 0, 1.43], p => dk(P(p), 1.12), 12, { e: -0.1 });
        for (const k of [0.25, 1.05]) rotX(g, 5.1 + k, 0.72, 1.46, [0.235, 0, 0.235, 0.06], MOS, 12, { e: KOV });
        g.at(5.5, 0.92, 1.46, g => rot(g, B2([0.05, 0, 0.05, 0.07, 0.08, 0.08, 0.08, 0.11, 0, 0.12]), CERV, { seg: 8 }));
      });
    if (st('radio') === 1) {
      g.at(-9.7, 3.2, 0, g => rot(g, B2([0.16, 0, 0.16, 0.12, 0.07, 0.2, 0.05, 0.42, 0, 0.44]), '#4a4c46', { seg: 9, e: KOV * 0.4 }));
      tyc(g, [-9.7, 3.6, 0, -9.72, 4.9, 0, -9.86, 6.2, 0], 0.018, '#8a8676', { seg: 4 });
    }
  }

  // ——— předek ———
  const s5 = st('pluh');
  if (maly && s5 > 1) {
    g.push()
      .t(K.celo + 0.1, 0.16, 0)
      .s(0.62);
    s5 > 2 ? freza(g, 0.1, q, pruh, !up?.includes('*toci')) : klin(g, 0.1, q, pruh);
    g.pop();
  } else if (s5 > 2) freza(g, K.celo + 0.5, q, pruh, !up?.includes('*toci'));
  else if (s5 > 1) klin(g, K.celo + 0.36, q, pruh);

  // ——— světla ———
  const s6 = st('svetla'),
    [rx, ry] = K.ref;
  if (s6) {
    const R = s6 > 1 ? 0.24 : 0.3,
      Z = s6 > 1 ? [-0.56, 0, 0.56] : [0];
    for (const z of Z) {
      const x = rx + 0.06;
      rotX(g, x - 0.34, ry + 0.02, z * m, [0, 0, R * 0.6 * m, 0.02, R * 1.05 * m, 0.16, R * 1.1 * m, 0.32], '#34362f', 14);
      reflektor(g, x, ry + 0.02, z * m, R * m, q, { kruh: '#4a4c46', hl: 0.05, seg: 16 });
    }
    if (s6 > 1) {
      lat(g, [rx - 0.14, ry - 0.24 * m, -0.8 * m, rx - 0.14, ry - 0.24 * m, 0.8 * m], 0.07, 0.06, '#4b4d48', { e: KOV });
      if (s5 < 2)
        for (const s of [1, -1]) {
          dil(g, K.celo + 0.1, 1.42 * (maly ? 0.62 : 1), s * 0.5 * m, 0.12, 0.2, 0.26, '#34362f', { b: 0.02 });
          const [c, e] = zar('#e0902a', 1.0);
          dil(g, K.celo + 0.17, 1.44 * (maly ? 0.62 : 1), s * 0.5 * m, 0.02, 0.15, 0.21, q.on ? c : '#b08a40', {
            rovny: true,
            ao: 0,
            e: q.on ? e : -0.5
          });
        }
    }
    // vedle hlavně, ne před ní
    if (s6 > 2)
      g.at(0, 0, zbr > 0 ? 0.88 * (maly ? 0.75 : 1) : 0, g =>
        svetlomet(g, kx + (zbr > 0 ? 0.62 : 0.4) * m, ky + (maly ? 0 : 0.02), q, maly ? 0.62 : 1)
      );
  }

  // ——— pancíř ———
  const s7 = tank ? 0 : st('pancir');
  if (s7 > 1)
    obe(g, () => {
      // zástěra přes kola a pláty na vagonu
      const z = t === 'parni' ? 1.44 : maly ? 1.3 : 1.46,
        y1 = t === 'parni' ? 1.6 : maly ? 0.9 : 1.36,
        X = maly ? [-3.0, 0, 3.0] : t === 'parni' ? [2.5, 4.4, 6.3, 8.2, 9.7] : [0.7, 3.2, 5.7, 8.2, 10.6];
      for (let i = 0; i + 1 < X.length; i++)
        pancir(g, [X[i] + 0.02, y1 - 0.62 * m, z, X[i + 1] - 0.02, y1 - 0.62 * m, z, X[i + 1] - 0.02, y1, z, X[i] + 0.02, y1, z], q, {
          ny: 6,
          c: pl(0.86)
        });
      if (K.vuz && !maly) {
        const [a, b] = K.vuz,
          zz = t === 'parni' ? 1.48 : 1.58,
          n = t === 'parni' ? 3 : 4;
        for (let i = 0; i < n; i++) {
          const x0 = lp(a, b, i / n) + 0.03,
            x1 = lp(a, b, (i + 1) / n) - 0.03;
          pancir(g, [x0, 1.36, zz, x1, 1.36, zz, x1, 2.28, zz, x0, 2.28, zz], q, { ny: 6, c: PLV, pr: i % 2 ? [0.36, 0.56, 0.64, 0.7] : undefined });
        }
      }
    });
  if (s7 > 2) {
    // hřbet z plátů přes celý stroj, na kabině pancéřové okenice
    const c = pl(0.8),
      n = maly ? 1 : 3,
      hz = maly ? 0.9 : t === 'parni' ? 1.4 : 1.1,
      y0 = maly ? 1.1 : t === 'parni' ? 2.7 : 2.3,
      y1 = koY + (maly ? 0.14 : 0.42),
      hv = maly ? 0.5 : 0.62,
      a = ko0 + 0.1,
      b = (t === 'parni' ? 8.1 : ko1) - 0.05;
    obe(g, () => {
      for (let i = 0; i < n; i++) {
        const x0 = lp(a, b, i / n) + 0.02,
          x1 = lp(a, b, (i + 1) / n) - 0.02;
        pancir(g, [x0, y0, hz, x1, y0, hz, x1, y1, hv, x0, y1, hv], q, { ny: 6, c, t: 0.05 });
      }
      for (let i = 0; i < (maly ? 2 : 6); i++) {
        const x = lp(a + 0.3, b - 0.3, i / (maly ? 1 : 5));
        g.at(x, y1 + 0.02, hv - 0.02, g => rot(g.rx(0.5), B2([0.06 * m, 0, 0, 0.32 * m]), '#a8a498', { seg: 5, e: KOV }));
      }
    });
    for (const [x, d] of [
      [b + 0.005, 1],
      [a - 0.005, -1]
    ])
      pancir(g, d > 0 ? [x, y0, hz, x, y0, -hz, x, y1, -hv, x, y1, hv] : [x, y0, -hz, x, y0, hz, x, y1, hv, x, y1, -hv], q, { ny: 5, c });
    if (s1 < 3 && !maly) for (let i = 0; i < 3; i++) dil(g, lp(a + 1, b - 1, i / 2), y1 - 0.02, 0, 0.6, 0.1, 0.7, p => dk(c(p), 1.25), { b: 0.03 });
  }

  // ——— zbraně ———
  const s8 = tank ? 0 : st('kulomet');
  if (s8 > 1) vezicka(g, kx - 0.1, ky + (maly ? -0.02 : 0.02), maly ? 0.5 : s8 > 2 ? 0.86 : 0.68, s8 > 2, PLN);

  // ——— houkačka ———
  const s9 = st('pistala');
  if (s9) {
    // na pancéřovém hřbetu stojí výš
    const y = maly ? ky : koY - 0.02 + (s7 > 2 ? 0.44 : 0);
    g.push();
    if (maly) g.t(K.hou, y, 0).s(0.6).t(-K.hou, -y, 0);
    if (s9 > 2) varhany(g, K.hou, y, zbr > 2);
    else if (s9 > 1) sirena(g, K.hou, y);
    else trojhlas(g, K.hou, y);
    g.pop();
  }
  if (st('radio') > 1) {
    if (maly) stozar(g, 0.5, ky - 0.05, 2.2, q.on);
    else
      stozar(
        g,
        t === 'parni' ? 0.7 : t === 'vlak' ? (s4 > 1 || jen ? 1.75 : -1.6) : t === 'kolos' ? -9.7 : -4.9,
        t === 'vlak' && s4 < 2 && !jen ? 3.8 : tank ? 3.2 : ky - 0.1,
        t === 'parni' ? 2.6 : s4 > 2 ? 0 : 3.4,
        q.on
      );
  }
}

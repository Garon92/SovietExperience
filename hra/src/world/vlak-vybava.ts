// Vylepšení vlaku ve 3D: turbína, dvojkolí, nádrže, klín a fréza, světlomety, pancíř, věže, varhany, jeřáb, nátěry, vzory a ozdoby na čele.
// Kreslí se do modelu lokomotivy (předek k +X, temeno kolejí 0,2) a na vagony; co kde na které lokomotivě je, říkají kotvy.
import type { GB } from '../render/geo';
import { barvaV, stupen, vzhled } from '../data/tuning';
import { PI, C, TAU, disc, dk, hx, lp, mx, nz, nz2, patch, pn, q4, sst, t3, type C3, type CF, type Cl, type V3 } from './props-street';
import { napis, nos, rot, zar } from './dominanty';
import { B2, CHROM, KOV, OCEL, TMA, bar, cara, dil, had, lak, lat, naBok, obe, pancir, reflektor, rotX, tyc, type Stav } from './auta-dily';

const MED = '#b8743a',
  MOS = '#c49a48',
  CERV = '#a83324';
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
  /** bok pro vzor: x od, do, y od, do, z */ bok: [number, number, number, number, number][];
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
    bok: [
      [-3.5, 0.16, 1.42, 2.4, 1.36],
      [-9.6, -4.2, 1.32, 2.24, 1.42]
    ],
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
    bok: [
      [3.78, 10.0, 1.5, 1.98, 0.93],
      [-10.6, -6.85, 1.3, 2.3, 1.56],
      [-4.6, -0.85, 1.3, 2.3, 1.56]
    ],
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
    bok: [
      [4.9, 11.7, 0.94, 1.84, 1.46],
      [-1.4, 4.1, 1.2, 2.18, 1.44],
      [-12.0, -4.3, 0.94, 1.82, 1.46]
    ],
    jm: [1.35, 1.68, 1.475, 0.44, 4.6]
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
    bok: [[0.2, 2.1, 0.98, 1.7, 1.235]],
    jm: [-1.55, 1.2, 1.36, 0.3, 2.8]
  }
};
const txt = (c: Cl) => '#' + hx(c).toString(16).padStart(6, '0');
/** Nátěr stroje: barva laku a pruhu, nebo původní. */
export const natery = (up: string[] | undefined, telo: string, pruh: string): [string, string] => [barvaV(up, 'b') ?? telo, barvaV(up, 'p') ?? pruh];
/** Zvolený lak vagonu je o chlup jiný než stroj, ať souprava není jeden kus plastu. */
export const lakVozu = (up: string[] | undefined, puv: string, i = 0): string => {
  const b = barvaV(up, 'b');
  if (!b) return puv;
  return txt(dk(b, [1.02, 0.94, 1.08, 0.98][i % 4]));
};
/** Barva pancéřových plátů: ocel, přes kterou jde lak celého vlaku. */
export const platy = (up: string[] | undefined, puv: string): string => {
  const b = barvaV(up, 'b');
  return b ? txt(dk(mx(puv, b, 0.6), 0.74)) : puv;
};
/** Jméno napsané na boku, když ho vlak má. */
export const jmenoV = (up?: string[]) => up?.find(u => u.startsWith('j:'))?.slice(2) || '';

// ═════════════ vzory na bocích ═════════════
type P2 = [number, number];
/** Mnohoúhelník na boku (vějíř z prvního bodu), body proti směru hodin při pohledu zvenku. */
const list = (g: GB, P: P2[], z: number, c: CF, e = 0) => {
  for (let i = 1; i + 1 < P.length; i++) {
    const A: V3 = [P[0][0], P[0][1], z],
      B: V3 = [P[i][0], P[i][1], z],
      D: V3 = [P[i + 1][0], P[i + 1][1], z];
    t3(g, A, B, D, bar(c, A), bar(c, B), bar(c, D), e, 0.03);
  }
};
/** Vzor na jednom boku (z > 0): vyplní pás x0–x1, y0–y1. `f` = o kolik je pás posunutý, ať vzor pokračuje přes celou soupravu. */
export function vzor(g: GB, id: string, x0: number, x1: number, y0: number, y1: number, z: number, pruh: Cl, telo: Cl, f = 0) {
  if (!id) return;
  const h = y1 - y0,
    c = (k = 1) => dk(pruh, k),
    st = (p: V3): C3 => dk(pruh, 0.82 + 0.3 * nz2(p[0] * 1.6 + f, p[1] * 3)),
    /** mimo pás se nekreslí */ X = (x: number) => Math.max(x0, Math.min(x1, x));
  if (id === 'dva') {
    for (const [a, b] of [
      [0.16, 0.36],
      [0.54, 0.66]
    ])
      pn(g, [x0, y0 + h * a, z], [x1, y0 + h * a, z], [x1, y0 + h * b, z], [x0, y0 + h * b, z], Math.ceil((x1 - x0) / 0.8), 1, st);
    return;
  }
  if (id === 'blesk') {
    const L = 1.15,
      Y = (x: number) => {
        const t = ((((x + f) / L) % 1) + 1) % 1;
        // dlouhý sešup, krátký zub zpátky
        return t < 0.72 ? lp(0.78, 0.22, t / 0.72) : lp(0.22, 0.78, (t - 0.72) / 0.28);
      },
      K = [x0, x1];
    for (let i = Math.floor((x0 + f) / L); i <= Math.ceil((x1 + f) / L); i++) for (const t of [0, 0.72]) K.push(X((i + t) * L - f));
    const S = [...new Set(K.map(k => Math.round(k * 1000) / 1000))].sort((a, b) => a - b);
    for (let i = 0; i + 1 < S.length; i++) {
      const [a, b] = [S[i], S[i + 1]],
        m = 0.13;
      if (b - a < 0.002) continue;
      const ya = Y(a + 1e-4),
        yb = Y(b - 1e-4);
      q4(
        g,
        [a, y0 + h * (ya - m), z],
        [b, y0 + h * (yb - m), z],
        [b, y0 + h * (yb + m), z],
        [a, y0 + h * (ya + m), z],
        st([a, y0, z]),
        st([b, y0, z]),
        st([b, y1, z]),
        st([a, y1, z])
      );
    }
    return;
  }
  if (id === 'vlny') {
    const n = Math.ceil((x1 - x0) / 0.16);
    for (const [k, w, ph, s] of [
      [0.7, 0.1, 0, 1],
      [0.44, 0.08, 1.2, 0.72],
      [0.2, 0.06, 2.4, 0.5]
    ])
      for (let i = 0; i < n; i++) {
        const a = lp(x0, x1, i / n),
          b = lp(x0, x1, (i + 1) / n),
          Y = (x: number) => y0 + h * (k + 0.11 * Math.sin((x + f) * 3.6 + ph));
        q4(g, [a, Y(a) - h * w, z], [b, Y(b) - h * w, z], [b, Y(b) + h * w, z], [a, Y(a) + h * w, z], mx(telo, c(), s));
      }
    return;
  }
  if (id === 'sach') {
    const v = h * 0.3,
      n = Math.ceil((x1 - x0) / v) + 1,
      i0 = Math.floor((x0 + f) / v);
    for (let i = 0; i < n; i++)
      for (const r of [0, 1]) {
        if ((i + i0 + r) & 1) continue;
        const a = X((i0 + i) * v - f),
          b = X((i0 + i + 1) * v - f);
        if (b - a > 0.01)
          q4(
            g,
            [a, y0 + h * 0.2 + r * v, z],
            [b, y0 + h * 0.2 + r * v, z],
            [b, y0 + h * 0.2 + (r + 1) * v, z],
            [a, y0 + h * 0.2 + (r + 1) * v, z],
            st([a, y0, z])
          );
      }
    return;
  }
  if (id === 'tajga') {
    // les proti večerní obloze: dvě řady smrků
    pn(g, [x0, y0, z - 0.003], [x1, y0, z - 0.003], [x1, y1, z - 0.003], [x0, y1, z - 0.003], Math.ceil((x1 - x0) / 0.7), 3, p =>
      mx(c(1.02), mx(telo, c(), 0.25), sst(0.1, 0.95, (p[1] - y0) / h))
    );
    for (const [krok, vys, k, dz] of [
      [0.34, 0.62, 0.52, 0],
      [0.46, 0.92, 0.2, 0.004]
    ])
      for (let i = Math.floor((x0 + f) / krok); i <= (x1 + f) / krok; i++) {
        const x = i * krok - f + (nz(i * 7.1, k * 9) - 0.5) * krok * 0.6,
          H = h * vys * (0.6 + 0.4 * nz(i * 3.3, k * 5)),
          w = krok * 0.62;
        if (x - w < x0 || x + w > x1) continue;
        const b = mx('#10201c', telo, k);
        for (let j = 0; j < 3; j++) {
          const y = y0 + H * (0.08 + j * 0.27),
            r = w * (1 - j * 0.27);
          list(g, [[x - r, y], [x + r, y], [x, y + H * 0.42]], z + dz + j * 0.0008, dk(b, 0.9 + j * 0.16)); // prettier-ignore
        }
      }
    return;
  }
  if (id === 'hory') {
    pn(g, [x0, y0, z - 0.003], [x1, y0, z - 0.003], [x1, y1, z - 0.003], [x0, y1, z - 0.003], Math.ceil((x1 - x0) / 0.7), 3, p =>
      mx(c(0.95), mx(telo, c(), 0.35), sst(0.2, 1, (p[1] - y0) / h))
    );
    for (const [krok, vys, k, dz] of [
      [1.3, 0.92, 0.55, 0],
      [0.95, 0.62, 0.15, 0.004]
    ])
      for (let i = Math.floor((x0 + f) / krok); i <= (x1 + f) / krok; i++) {
        const x = i * krok - f + (nz(i * 5.7, k * 9) - 0.5) * krok * 0.5,
          H = h * vys * (0.7 + 0.3 * nz(i * 2.9, k * 3)),
          w = krok * 0.66;
        if (x - w < x0 || x + w > x1) continue;
        const b = mx('#25303c', telo, k);
        list(g, [[x - w, y0], [x, y0], [x, y0 + H]], z + dz, dk(b, 1.25)); // prettier-ignore
        list(g, [[x, y0], [x + w, y0], [x, y0 + H]], z + dz, dk(b, 0.8)); // prettier-ignore
        // sněhová čepice
        const s = 0.36;
        list(g, [[x, y0 + H], [x - w * s, y0 + H * (1 - s)], [x - w * 0.12, y0 + H * (1 - s * 0.72)], [x, y0 + H * (1 - s * 1.12)]], z + dz + 0.002, '#e9eef0'); // prettier-ignore
        list(g, [[x, y0 + H], [x, y0 + H * (1 - s * 1.12)], [x + w * 0.14, y0 + H * (1 - s * 0.7)], [x + w * s, y0 + H * (1 - s)]], z + dz + 0.002, '#aebcc6'); // prettier-ignore
      }
    return;
  }
  if (id === 'plameny') {
    // jazyky ohně ženou od čela dozadu
    const V: [number, number, Cl][] = [
      [1, 0, '#a8301c'],
      [0.72, 0.003, '#dd6a22'],
      [0.42, 0.006, '#f2c04a']
    ];
    for (const [k, dz, b] of V)
      for (let i = 0, x = x1; x > x0 + 0.5; i++) {
        const w = 0.5 + 0.5 * nz(i * 3.1, 7),
          yb = y0 + h * 0.06,
          H = h * (0.55 + 0.4 * nz(i * 5.3, 2)) * k,
          t = Math.max(x0, x - w * (1.5 + 0.7 * nz(i * 2.2, 5)) * (0.55 + 0.45 * k)),
          xb = Math.max(x0, x - w);
        list(g, [[x, yb], [x, yb + H * 0.72], [lp(x, t, 0.3), yb + H * 0.98], [lp(x, t, 0.62), yb + H * 0.82], [t, yb + H], [lp(x, t, 0.66), yb + H * 0.42], [xb, yb]], z + dz, dk(b, 0.95 + 0.1 * nz(i, 1))); // prettier-ignore
        x -= w;
      }
    return;
  }
  if (id === 'hvezdy') {
    pn(g, [x0, y0, z - 0.003], [x1, y0, z - 0.003], [x1, y1, z - 0.003], [x0, y1, z - 0.003], Math.ceil((x1 - x0) / 0.6), 3, p =>
      mx(mx('#0f1730', telo, 0.18), mx('#3a3f78', c(), 0.2), 0.75 * sst(0.45, 0.8, nz2((p[0] + f) * 0.9, p[1] * 1.7)))
    );
    const n = Math.round((x1 - x0) * 3.2);
    for (let i = 0; i < n; i++) {
      const x = lp(x0 + 0.12, x1 - 0.12, nz(i * 9.7 + f, 3)),
        y = lp(y0 + 0.08, y1 - 0.08, nz(i * 4.1, 8 + f)),
        r = i % 7 ? 0.022 + 0.03 * nz(i, 4) : 0.12,
        b = i % 3 ? '#f4ecd0' : bar(st, [x, y, z]);
      // čtyřcípá: tenká a jasná
      for (const s of [1, -1]) {
        const A: P2[] = [[x - r * 0.2, y], [x + r * 0.2, y], [x, y + s * r]], B: P2[] = [[x, y - r * 0.2], [x + s * r * 0.8, y], [x, y + r * 0.2]]; // prettier-ignore
        list(g, s > 0 ? A : [A[1], A[0], A[2]], z + 0.002, b, 0.25);
        list(g, s > 0 ? B : [B[2], B[1], B[0]], z + 0.002, b, 0.25);
      }
    }
    // srpek měsíce jednou na vůz
    const mxx = lp(x0, x1, 0.72),
      my = y0 + h * 0.6,
      R = h * 0.26;
    for (let i = 0; i < 10; i++) {
      const a = lp(-1.9, 1.9, i / 10) + PI,
        b = lp(-1.9, 1.9, (i + 1) / 10) + PI,
        w = (t: number) => R * (1 - 0.42 * Math.max(0, Math.cos((t - PI) * 0.82)));
      q4(g, [mxx + Math.cos(a) * w(a), my + Math.sin(a) * w(a) * 1.0, z + 0.003], [mxx + Math.cos(b) * w(b), my + Math.sin(b) * w(b), z + 0.003], [mxx + Math.cos(b) * R, my + Math.sin(b) * R, z + 0.003], [mxx + Math.cos(a) * R, my + Math.sin(a) * R, z + 0.003], '#f3e6bc', undefined, undefined, undefined, 0.35); // prettier-ignore
    }
  }
}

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
    q4(g, P(0.2, 0, -0.03), P(0.8, -0.02, -0.03), P(0.8, 0.26, 0.03), P(0.2, 0.34, 0.03), '#8f9490', '#c3c7c2', '#a9ada8', '#7d827e', KOV);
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
function vezicka(g: GB, x: number, y: number, R: number, delo: boolean, c: Cl, q: Stav) {
  const P = lak(c, q, { bl: 0, f: 1.8, k: 0.8, s: x });
  g.push().t(x, y, 0);
  rot(g, B2([R * 1.16, -0.1, R * 1.14, 0.08]), dk(c, 0.62), { seg: 20 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    dil(g, Math.cos(a) * R * 1.08, 0.08, Math.sin(a) * R * 1.08, 0.06, 0.04, 0.06, '#8f8a7e', { rovny: true, e: KOV, ry: -a });
  }
  g.ry(0.1);
  rot(g, B2([R, 0.08, R * 1.02, 0.3, R * 0.94, 0.5, R * 0.66, 0.68, 0, 0.72]), p => dk(P(p), lp(0.8, 1.14, p[1] / 0.7)), { seg: 20 });
  dil(g, R * 0.86, 0.14, 0, 0.34, 0.36, R * 0.9, dk(c, 0.88), { b: 0.05 });
  if (delo) {
    g.push()
      .t(R * 0.94, 0.36, 0)
      .rz(0.17);
    rotX(g, 0, 0, 0, [0.15, 0, 0.15, 0.62, 0.105, 0.68, 0.09, 2.5, 0.15, 2.54, 0.15, 2.9, 0.09, 2.94], '#33352f', 12, { e: KOV * 0.8 });
    rotX(g, 0.7, -0.16, 0, [0.07, 0, 0.07, 1.0, 0, 1.02], '#43463e', 8, { e: KOV });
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
      (_p, u, v) => (u > 0.5 ? mx('#c8c4b8', '#8a867b', v) : mx('#6d6a62', '#4a4843', v)),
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
    P = lak(CERV, q, { bl: 0, f: 1.8, k: 0.6 }),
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
    q4(g, kr(b, R, 0.42), kr(a, R, 0.42), ct(a, 0.42), ct(b, 0.42), pr ? C(pruh) : P(ct(a, 0)), undefined, undefined, undefined, -0.1);
    q4(g, ct(b, 0.42), ct(a, 0.42), ct(a, -0.5), ct(b, -0.5), P(ct(a, 1)), undefined, dk(P(ct(a, 2)), 0.8));
    q4(g, kr(a, R, 0.42), kr(b, R, 0.42), kr(b, R, -0.2), kr(a, R, -0.2), '#5d5a54', undefined, '#2b2927', undefined, KOV);
    t3(g, [X - 0.2, y, 0], kr(b, R, -0.2), kr(a, R, -0.2), '#171513', '#24211f', '#24211f');
  }
  for (const dx of [0.4, -0.05, -0.48])
    for (let i = 0; i < N; i++) {
      const A = ct((i / N) * TAU, dx),
        B = ct(((i + 1) / N) * TAU, dx),
        k = 1.012;
      nos(g, [A[0], y + (A[1] - y) * k, A[2] * k], [B[0], y + (B[1] - y) * k, B[2] * k], 0.07, 0.05, dx > 0.3 ? C(pruh) : '#5a1a14', { cap: false });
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
/** Varhany: devět mosazných píšťal, každá jinak vysoká. */
function varhany(g: GB, x: number, y: number, pod = false) {
  dil(g, x, y, 0, 0.5, 0.16, 1.7, '#5b3a22', { b: 0.03 });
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
        (p: V3) => mx('#d8ae58', '#a87c34', nz(p[1] * 6 + i, i)),
        { seg: 9, e: KOV }
      );
      rot(g, B2([R * 0.7, h, 0, h - 0.02]), TMA, { seg: 7 });
    });
  }
  for (const s of [1, -1]) {
    dil(g, x, y, s * 0.92, 0.56, 1.0, 0.1, '#6b4527', { b: 0.03 });
    g.at(x, y + 1.0, s * 0.92, g => rot(g, B2([0.05, 0, 0.09, 0.08, 0.05, 0.17, 0, 0.18]), MOS, { seg: 8, e: KOV }));
  }
  lat(g, [x - 0.2, y + 0.62, -0.9, x - 0.2, y + 0.62, 0.9], 0.05, 0.07, MOS, { e: KOV });
}
/** Trojice houkaček na držáku. */
function trojhlas(g: GB, x: number, y: number) {
  for (const [i, L] of [0.62, 0.48, 0.38].entries()) {
    const z = (i - 1) * 0.2;
    rotX(g, x, y + 0.16, z, [0.03, 0, 0.035, L * 0.6, 0.06, L * 0.86, 0.11, L, 0.09, L], CHROM, 9, { e: KOV });
    dil(g, x + 0.05, y, z, 0.06, 0.16, 0.05, '#3a3b37', { rovny: true });
  }
}
/** Lodní siréna: mosazný zvon na sloupku s klapkou. */
function sirena(g: GB, x: number, y: number) {
  g.at(x, y, 0.28, g => {
    rot(g, B2([0.12, 0, 0.07, 0.06, 0.06, 0.3, 0.11, 0.33, 0.11, 0.37]), '#6f5a34', { seg: 10, e: KOV });
    rot(g, B2([0.13, 0.43, 0.15, 0.46, 0.15, 0.98, 0.11, 1.08, 0.04, 1.14, 0.04, 1.2, 0, 1.21]), MOS, { seg: 12, e: KOV });
    rot(g, B2([0.155, 0.6, 0.155, 0.64]), MED, { seg: 12, e: KOV });
  });
  g.at(x + 0.02, y, -0.26, g => {
    rot(g, B2([0.09, 0, 0.05, 0.05, 0.045, 0.26, 0.08, 0.28]), '#6f5a34', { seg: 9, e: KOV });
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
    lat(g, [x + a * 0.2, y, b * 0.2, x + a * 0.05, y + h, b * 0.05], 0.03, 0.03, '#a8a394', { cap: false, e: KOV });
  for (let i = 0; i < 6; i++) {
    const t = i / 6,
      u = (i + 1) / 6,
      r = (q: number) => lp(0.2, 0.05, q),
      s = i % 2 ? 1 : -1;
    for (const z of [1, -1]) cara(g, [x - s * r(t), y + h * t, z * r(t), x + s * r(u), y + h * u, z * r(u)], 0.022, [0, 0, z], '#8d897b');
    for (const z of [1, -1]) cara(g, [x + z * r(t), y + h * t, -s * r(t), x + z * r(u), y + h * u, s * r(u)], 0.022, [z, 0, 0], '#8d897b');
  }
  for (const [k, w] of [
    [0.7, 0.7],
    [0.9, 0.5]
  ])
    lat(g, [x, y + h * k, -w, x, y + h * k, w], 0.035, 0.035, '#a8a394', { e: KOV });
  if (draty)
    for (const z of [-0.66, 0, 0.66])
      had(g, [x, y + h * 0.7, z, x - L / 2, y + h * 0.7 - 0.45, z * 0.8, x - L, y + 0.5, z * 0.6], 6, 0.012, '#1f1d1b', { seg: 3 });
  if (draty) {
    for (const z of [-0.45, 0.45]) lat(g, [x - L, y, z, x - L, y + 0.52, z], 0.04, 0.04, '#8d897b');
    lat(g, [x - L, y + 0.5, -0.5, x - L, y + 0.5, 0.5], 0.04, 0.04, '#8d897b');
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
  reflektor(g, 0.67, 0, 0, 0.35, q, { kruh: CHROM, hl: 0.03, seg: 18 });
  for (const z of [-0.18, 0, 0.18]) lat(g, [0.72, -0.35, z, 0.72, 0.35, z], 0.015, 0.02, '#2a2b27', { cap: false });
  g.pop();
}

// ═════════════ ozdoby na čele ═════════════
/** Ozdoba kolmo na osu X; střed v počátku, k = zvětšení. */
function ozdoba(g: GB, id: string, x: number, y: number, k: number, on: boolean) {
  if (!id) return;
  g.push()
    .t(x, y, 0)
    .ry(PI / 2)
    .s(k / 0.6);
  // teď je +Z dopředu, X do boku
  if (id === 'venec') {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU,
        r = 0.44 + 0.05 * nz(i, 3);
      g.push()
        .t(Math.cos(a) * r, Math.sin(a) * r, 0.05 + 0.03 * (i % 3))
        .rz(a + (i % 2 ? 0.7 : -0.5));
      rot(g.rz(-PI / 2), B2([0.1, 0, 0.075, 0.16, 0, 0.28]), dk('#2f5a3a', 0.75 + 0.6 * nz(i * 3, 1)), { seg: 5, e: 0 });
      g.pop();
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2;
      g.at(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.17, g => rot(g, B2([0, -0.05, 0.05, 0, 0, 0.05]), '#c23a28', { seg: 7 }));
    }
    for (const s of [1, -1]) {
      list(g, [[0, -0.42], [s * 0.2, -0.3], [s * 0.24, -0.5]].sort((a, b) => s * (a[0] - b[0])) as P2[], 0.2, CERV); // prettier-ignore
      q4(g, [s > 0 ? 0 : -0.16, -0.78, 0.18], [s > 0 ? 0.16 : 0, -0.8, 0.18], [0.03, -0.42, 0.19], [-0.03, -0.42, 0.19], CERV);
    }
  } else if (id === 'lampion') {
    const [c, e] = zar('#ff4a2a', 1.2);
    tyc(g, [0, 0.62, -0.05, 0, 0.62, 0.28, 0, 0.44, 0.28], 0.025, OCEL, { seg: 5, e: KOV });
    g.at(0, -0.3, 0.28, g => {
      rot(g, B2([0.16, 0, 0.18, 0.05]), MOS, { seg: 8, e: KOV });
      rot(g, B2([0.15, 0.05, 0.2, 0.26, 0.2, 0.42, 0.13, 0.6]), on ? c : '#8a2c20', { seg: 8, e: on ? e : -0.4 });
      rot(g, B2([0.24, 0.6, 0.14, 0.7, 0.05, 0.78, 0, 0.78]), MOS, { seg: 8, e: KOV });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        lat(g, [Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17, Math.cos(a) * 0.21, 0.6, Math.sin(a) * 0.21], 0.022, 0.022, MOS, { cap: false });
      }
    });
  } else if (id === 'parohy') {
    const K = '#cbb892';
    g.at(0, -0.06, 0.06, g => rot(g.rx(PI / 2), B2([0.22, 0, 0.2, 0.05, 0, 0.06]), '#5b3a22', { seg: 12 }));
    for (const s of [1, -1]) {
      had(
        g,
        [s * 0.06, 0, 0.1, s * 0.4, 0.12, 0.26, s * 0.72, 0.42, 0.24, s * 0.7, 0.86, 0.08],
        10,
        [0.06, 0.058, 0.055, 0.05, 0.047, 0.043, 0.038, 0.032, 0.026, 0.018, 0.008],
        K,
        { seg: 6 }
      );
      for (const [a, b] of [
        [0.34, 0.1],
        [0.6, 0.28],
        [0.72, 0.5]
      ])
        had(g, [s * a, b, 0.25, s * (a + 0.06), b + 0.16, 0.4, s * (a + 0.02), b + 0.36, 0.44], 5, [0.04, 0.036, 0.03, 0.022, 0.014, 0.004], K, {
          seg: 5
        });
    }
  } else if (id === 'kotva') {
    const K = '#7f8386';
    nos(g, [0, -0.5, 0.12], [0, 0.42, 0.12], 0.1, 0.1, K, { e: KOV });
    nos(g, [-0.3, 0.3, 0.12], [0.3, 0.3, 0.12], 0.08, 0.08, K, { e: KOV });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        b = ((i + 1) / 10) * TAU;
      nos(g, [Math.cos(a) * 0.11, 0.54 + Math.sin(a) * 0.11, 0.12], [Math.cos(b) * 0.11, 0.54 + Math.sin(b) * 0.11, 0.12], 0.045, 0.045, K, {
        cap: false,
        e: KOV
      });
    }
    for (const s of [1, -1]) {
      had(g, [0, -0.52, 0.12, s * 0.3, -0.5, 0.12, s * 0.5, -0.3, 0.12, s * 0.54, -0.06, 0.12], 7, 0.05, K, { seg: 6, e: KOV });
      list(g, s > 0 ? [[0.38, -0.12], [0.66, -0.14], [0.55, 0.12]] : [[-0.66, -0.14], [-0.38, -0.12], [-0.55, 0.12]], 0.18, dk(K, 1.2), KOV); // prettier-ignore
    }
    had(g, [0.11, 0.5, 0.18, 0.3, 0.1, 0.24, -0.14, -0.1, 0.24, 0.2, -0.44, 0.22], 9, 0.022, '#b49a68', { seg: 4 });
  } else if (id === 'lebka') {
    const K = (p: V3): C3 => mx('#ddd2b4', '#8d7f62', 0.7 * nz2(p[0] * 5, p[1] * 5, 2) + 0.25 * sst(0.1, -0.4, p[1]));
    // mozkovna, čumák dolů, očnice, zuby
    g.at(0, 0.16, 0.1, g => (g.s(1, 0.82, 0.8), rot(g, B2([0, -0.3, 0.2, -0.22, 0.31, 0, 0.25, 0.2, 0, 0.3]), K, { seg: 12 })));
    patch(g, 8, 4, (u, v) => {
      const a = lp(-0.2, PI + 0.2, u),
        w = lp(0.24, 0.11, v);
      return [Math.cos(a) * w, lp(0.12, -0.52, v), 0.12 + Math.sin(a) * lp(0.2, 0.16, v) + 0.16 * v];
    }, K, { both: true }); // prettier-ignore
    for (const s of [1, -1]) {
      g.push()
        .t(s * 0.15, 0.1, 0.32)
        .ry(s * 0.45)
        .rz(s * 0.4);
      disc(g, 0.085, '#14100c', { seg: 9, ry: 0.06, mid: on ? zar('#ff8a2a', 1.6)[0] : '#0a0806', e: on ? 0.35 : 0 });
      g.pop();
      nos(g, [s * 0.24, 0.02, 0.14], [s * 0.3, 0.2, 0.02], 0.07, 0.06, K);
      g.at(s * 0.2, 0.36, 0.04, g => rot(g.rz(-s * 0.35), B2([0.08, 0, 0.05, 0.14, 0, 0.3]), K, { seg: 6 }));
      g.at(s * 0.09, -0.5, 0.4, g => rot(g.rx(PI), B2([0.032, 0, 0.022, 0.09, 0, 0.2]), '#efe6cc', { seg: 6 }));
      for (let i = 0; i < 3; i++)
        g.at(s * (0.12 + i * 0.02), -0.4 + i * 0.1, 0.33 - i * 0.05, g => rot(g.rx(PI), B2([0.02, 0, 0, 0.09]), '#efe6cc', { seg: 5 }));
    }
    g.push().t(0, -0.42, 0.46).rx(-0.4);
    disc(g, 0.06, '#1a140e', { seg: 8, ry: 0.045 });
    g.pop();
  } else if (id === 'sova') {
    const K = (p: V3): C3 => mx(MED, '#5f3a20', 0.6 * nz2(p[0] * 9, p[1] * 7, p[2] * 5)),
      [c, e] = zar('#ffc04a', 1.5);
    g.at(
      0,
      -0.44,
      0.12,
      g => (
        g.s(1, 1, 0.8),
        rot(g, B2([0, 0, 0.17, 0.03, 0.27, 0.24, 0.27, 0.46, 0.19, 0.62, 0.22, 0.72, 0.22, 0.88, 0.12, 1.0, 0, 1.02]), K, { seg: 14, e: KOV * 0.6 })
      )
    );
    for (const s of [1, -1]) {
      g.at(s * 0.1, 0.32, 0.28, g => {
        disc(g, 0.105, dk(MOS, 1.1), { seg: 12, e: KOV });
        g.t(0, 0, 0.01);
        disc(g, 0.062, on ? c : '#d8a03a', { seg: 10, mid: '#1a120a', e: on ? e : -0.4 });
      });
      g.at(s * 0.13, 0.5, 0.1, g => rot(g.rz(-s * 0.5), B2([0.06, 0, 0.03, 0.12, 0, 0.24]), K, { seg: 5, e: KOV * 0.6 }));
      // rozepjatá křídla z per
      for (let i = 0; i < 6; i++) {
        const a = s > 0 ? -0.25 - i * 0.17 : PI + 0.25 + i * 0.17,
          L = 0.72 - i * 0.05,
          x0 = s * 0.2,
          y0 = 0.14 - i * 0.05,
          dx = Math.cos(a) * L,
          dy = Math.sin(a) * L + 0.24;
        nos(g, [x0, y0, 0.08 + i * 0.012], [x0 + dx, y0 + dy, 0.02 + i * 0.012], 0.1, 0.02, dk(mx(MED, MOS, i / 6), 1), { e: KOV, up: [0, 0, 1] });
      }
    }
    g.at(0, 0.24, 0.34, g => rot(g.rx(2.2), B2([0.045, 0, 0, 0.13]), '#3a2a1a', { seg: 5 }));
  } else if (id === 'slunce') {
    const K = (p: V3): C3 => mx('#d9943f', '#8a4f22', 0.6 * nz2(p[0] * 6, p[1] * 6, 1));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        L = i % 2 ? 0.66 : 0.52,
        w = 0.1,
        P = (r: number, d: number): V3 => [Math.cos(a + d) * r, Math.sin(a + d) * r, 0.08];
      t3(g, P(0.3, -w * 2.0), P(0.3, w * 2.0), P(L, 0), K(P(0.3, 0)), K(P(0.3, 1)), dk('#f0c060', 1), KOV * 0.6);
      t3(g, P(0.3, w * 2.0), P(0.3, -w * 2.0), P(L, 0), '#5a3518', '#5a3518', '#5a3518', 0);
    }
    g.push().rx(PI / 2);
    rot(g, B2([0.36, 0, 0.36, 0.1, 0.3, 0.16, 0.16, 0.2, 0, 0.21]), K, { seg: 20, e: KOV * 0.7 });
    g.pop();
    // klidná tvář: víčka, nos, ústa
    for (const s of [1, -1]) had(g, [s * 0.05, 0.05, 0.22, s * 0.12, 0.03, 0.215, s * 0.19, 0.06, 0.2], 4, 0.013, '#4a2a12', { seg: 4 });
    had(g, [-0.1, -0.12, 0.215, 0, -0.16, 0.22, 0.1, -0.12, 0.215], 5, 0.014, '#4a2a12', { seg: 4 });
    nos(g, [0, 0.07, 0.22], [0, -0.05, 0.235], 0.035, 0.04, '#c07a34', { e: KOV });
  } else if (id === 'kridla') {
    g.push().rx(PI / 2);
    rot(g, B2([0.2, 0, 0.2, 0.08, 0.12, 0.14, 0, 0.15]), MOS, { seg: 14, e: KOV });
    g.pop();
    for (const s of [1, -1])
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 6 - r; i++) {
          const a = 0.62 - i * 0.17 - r * 0.06,
            L = (1.55 - i * 0.15) * (1 - r * 0.24),
            x0 = 0.14 + i * 0.015,
            y0 = 0.08 - i * 0.045;
          nos(
            g,
            [s * x0, y0, 0.05 + r * 0.03 + i * 0.004],
            [s * (x0 + Math.cos(a) * L), y0 + Math.sin(a) * L, -0.06 - 0.12 * L + r * 0.05],
            0.13,
            0.018,
            dk(['#d9c08a', '#c49a48', '#9a6a34'][r], 0.9 + 0.2 * nz(i, r)),
            { e: KOV, up: [0, 0, 1] }
          );
        }
  }
  g.pop();
}

/** Všechno vylepšení lokomotivy. Volá se na konci modelu, ve stejných souřadnicích. */
export function vybava(g: GB, t: string, q: Stav, up: string[] | undefined, puv: [string, string]) {
  const K = KOTVY[t];
  if (!K || q.vrak) return;
  const st = (s: string) => stupen(up, s),
    [telo, pruh] = natery(up, ...puv),
    /** pláty nesou lak vlaku */ pl = (c: string) => platy(up, c),
    P = lak(telo, q, { bl: 0, f: 1.3, k: 0.7, s: 11 }),
    ZL = lak(pruh, q, { bl: 0, f: 1.6, k: 0.5, s: 3 }),
    [ko0, ko1, koY, koZ] = K.kot,
    [kx, ky] = K.kab,
    para = t === 'parni' || t === 'obrneny',
    maly = t === 'motorova',
    m = maly ? 0.55 : 1,
    zbr = t === 'obrneny' ? 0 : st('kulomet');
  // ——— nátěr: vzor na bocích, jméno ———
  const vz = vzhled(up, 'v');
  if (vz)
    obe(g, () => {
      for (const [a, b, c, d, z] of K.bok) vzor(g, vz, a, b, c, d, z, bar(ZL, [a, c, z]), telo);
    });
  const jm = jmenoV(up);
  if (jm) {
    const [x, y, z, h, w] = K.jm,
      hh = Math.min(h, (w / (jm.length * 5.9)) * 6);
    obe(g, sd =>
      naBok(g, sd, x, y - hh / 2, z + 0.012, () => {
        // podklad v barvě stroje, ať je jméno čitelné i na vzoru
        q4(g, [-w / 2, -h * 0.35, 0], [w / 2, -h * 0.35, 0], [w / 2, h * 1.2, 0], [-w / 2, h * 1.2, 0], dk(telo, 0.62));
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
  ozdoba(g, vzhled(up, 'c'), K.oz[0], K.oz[1], K.oz[2], q.on);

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
        (p: V3) => dk('#9a9c96', 0.8 + 0.4 * nz(p[0] * 5, p[2] * 5)),
        { seg: 16, e: KOV }
      );
      g.pop();
      g.t(0, 0, 0.25 * m);
      disc(g, 0.15 * m, '#15120f', { seg: 12, mid: '#3a3631' });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        cara(g, [0, 0, 0.01, Math.cos(a) * 0.14 * m, Math.sin(a) * 0.14 * m, 0.01], 0.03 * m, [0, 0, 1], '#b9bbb4', KOV);
      }
      g.pop();
      trouba(
        g,
        [K.sani + 0.4 * m, koY + 0.05, (koZ + 0.16) * m, K.sani + 0.75 * m, koY + 0.28 * m, 0.4 * m, K.sani + 0.95 * m, koY + 0.06, 0.12],
        0.09 * m
      );
    });
    // koruna na komíně
    const [cx, cy] = t === 'parni' ? [8.85, 4.04] : t === 'obrneny' ? [3.0, 3.62] : maly ? [2.18, 3.0] : [6.0, 3.24];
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
        rotX(g, xb + 0.36, t === 'vlak' ? 1.14 : t === 'obrneny' ? 0.92 : 1.2, s * 0.88, [0.24, 0, 0.27, 0.02, 0.26, 0.06, 0, 0.09], MOS, 16, {
          e: KOV
        });
  }
  if (s2 > 1)
    obe(g, () => {
      // bílé obruče a mosazný střed na každém kole
      for (const [x, R] of K.kola) {
        g.push().t(x, 0.2 + R, 0.835);
        const n = 20;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU,
            F = (w: number, r: number): V3 => [Math.cos(w) * r, Math.sin(w) * r, 0];
          q4(g, F(a, R * 0.84), F(a, R * 0.99), F(b, R * 0.99), F(b, R * 0.84), '#eee7d4');
        }
        g.t(0, 0, para ? 0.03 : 0.02);
        disc(g, R * 0.24, MOS, { seg: 10, e: KOV, mid: '#8a6a2c' });
        g.pop();
      }
    });
  if (s2 > 2)
    obe(g, () => {
      // trakční motory mezi koly a žluté pružiny
      for (const [i, [x, R]] of K.kola.entries()) {
        const d = K.kola[i + 1];
        if (d && d[0] - x < 2) {
          const mx0 = (x + d[0]) / 2;
          rotX(g, mx0 - 0.2, 0.2 + R * 1.15, 1.02, [0, 0, 0.2, 0.01, 0.22, 0.06, 0.22, 0.34, 0.2, 0.4, 0, 0.41], '#4d5a62', 12, { e: KOV * 0.6 });
          for (const k of [0.1, 0.2, 0.3]) rotX(g, mx0 - 0.2 + k, 0.2 + R * 1.15, 1.02, [0.235, 0, 0.235, 0.03], '#2b3338', 12);
        }
        for (let j = 0; j < 4; j++)
          g.at(x, 0.2 + R * 2 + 0.02 + j * 0.055, 1.0, g => rot(g, B2([0.075, 0, 0.095, 0.02, 0.075, 0.04]), ZL, { seg: 9 }));
      }
    });

  // ——— palivo ———
  const s3 = st('nadrz');
  if (s3 > 1)
    obe(g, () => {
      const L = maly ? 1.0 : 2.7,
        x = t === 'parni' ? 5.7 : t === 'vlak' ? 8.3 : t === 'obrneny' ? 8.4 : -1.6,
        y = t === 'parni' ? 1.98 : t === 'vlak' ? 1.72 : t === 'obrneny' ? 0.62 : 0.62,
        z = t === 'parni' ? 1.12 : t === 'vlak' ? 1.16 : t === 'obrneny' ? 1.32 : 1.14,
        R = maly ? 0.17 : 0.25;
      rotX(g, x - L / 2, y, z, [0, 0, R * 0.7, 0.01, R, 0.09, R, L / 2, R, L - 0.09, R * 0.7, L - 0.01, 0, L], p => dk(P(p), 1.12), 14, { e: -0.1 });
      for (const k of [0.16, 0.5, 0.84]) rotX(g, x - L / 2 + L * k - 0.03, y, z, [R * 1.05, 0, R * 1.05, 0.06], MOS, 14, { e: KOV });
      g.at(x + L * 0.3, y + R - 0.02, z, g => rot(g, B2([0.06, 0, 0.06, 0.07, 0.09, 0.08, 0.09, 0.12, 0, 0.13]), CERV, { seg: 9 }));
      trouba(g, [x - L * 0.5, y, z, x - L * 0.56, y + 0.12, z - 0.05, x - L * 0.56, y + 0.3, z - 0.3 * m], 0.035);
    });
  if (s3 > 2) {
    // výměník: měděný svazek na střeše kabiny nebo kapotě
    const x = t === 'parni' ? -0.55 : t === 'vlak' ? 1.02 : t === 'obrneny' ? 3.95 : -0.3,
      y = t === 'parni' ? 3.02 : t === 'vlak' ? 2.34 : t === 'obrneny' ? 2.3 : 1.5,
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
      D = lak(lakVozu(up, t === 'motorova' ? '#8a5a2c' : '#7d4634', 1), q, { bl: 0, f: 1.3, k: 0.5, s: 8 }),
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
      lat(g, [a, y + h, z, b, y + h, z], 0.08, 0.07, ploch ? '#5b5e57' : ZL);
    });
    if (s4 > 2) {
      // dva kontejnery a jeřáb, který si je naloží sám
      const L = (b - a - (maly ? 0.9 : 2.2)) / 2,
        barvy = [mx(telo, '#c9602a', 0.65), mx(telo, '#3f7f86', 0.7)];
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
      g.at(jx, y, 0, g => rot(g, B2([0.42 * k, 0, 0.42 * k, 0.24 * k, 0.24 * k, 0.32 * k, 0.2 * k, 1.5 * k]), ZL, { seg: 12 }));
      lat(g, [jx, y + 1.4 * k, 0, jx - 3.1 * k, y + 2.35 * k, 0], 0.2 * k, 0.24 * k, ZL, { n: 5 });
      lat(g, [jx - 0.15, y + 0.7 * k, 0, jx - 1.4 * k, y + 1.76 * k, 0], 0.09 * k, 0.09 * k, '#a8a498', { e: KOV });
      lat(g, [jx + 0.5 * k, y + 1.25 * k, 0, jx - 0.1, y + 1.45 * k, 0], 0.34 * k, 0.4 * k, '#4b4d48');
      tyc(g, [jx - 3.05 * k, y + 2.3 * k, 0, jx - 3.05 * k, y + 1.5 * k, 0], 0.014, '#2a2927', { seg: 3 });
      tyc(g, [jx - 3.05 * k, y + 1.52 * k, 0, jx - 3.0 * k, y + 1.4 * k, 0, jx - 3.12 * k, y + 1.34 * k, 0], 0.035 * k, CERV, { seg: 5 });
    } else if (ploch)
      for (let i = 0; i < 7; i++) {
        const x = lp(a + 0.8, b - 0.8, i / 6),
          c = ['#7a5a3a', '#6b6f5a', '#8a6a42'][i % 3];
        dil(g, x, y + 0.02, (i % 2 ? 0.35 : -0.3) * m, 1.05 * m, 0.55 + 0.25 * nz(i, 2), 1.1 * m, lak(c, q, { bl: 0, s: i }), { b: 0.03 });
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
      reflektor(g, x, ry + 0.02, z * m, R * m, q, { kruh: CHROM, hl: 0.05, seg: 16 });
    }
    if (s6 > 1) {
      lat(g, [rx - 0.14, ry - 0.24 * m, -0.8 * m, rx - 0.14, ry - 0.24 * m, 0.8 * m], 0.07, 0.06, '#4b4d48', { e: KOV });
      if (s5 < 2)
        for (const s of [1, -1]) {
          dil(g, K.celo + 0.1, 1.42 * (maly ? 0.62 : 1), s * 0.5 * m, 0.12, 0.2, 0.26, '#34362f', { b: 0.02 });
          const [c, e] = zar('#ffc04a', 1.1);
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
  const s7 = t === 'obrneny' ? 0 : st('pancir');
  if (s7 > 1)
    obe(g, () => {
      // zástěra přes kola a pláty na vagonu
      const z = t === 'parni' ? 1.44 : maly ? 1.3 : 1.46,
        y1 = t === 'parni' ? 1.6 : maly ? 0.9 : 1.36,
        X = maly ? [-3.0, 0, 3.0] : t === 'parni' ? [2.5, 4.4, 6.3, 8.2, 9.7] : [0.7, 3.2, 5.7, 8.2, 10.6];
      for (let i = 0; i + 1 < X.length; i++)
        pancir(g, [X[i] + 0.02, y1 - 0.62 * m, z, X[i + 1] - 0.02, y1 - 0.62 * m, z, X[i + 1] - 0.02, y1, z, X[i] + 0.02, y1, z], q, {
          ny: 6,
          c: pl('#5d605b')
        });
      if (K.vuz && !maly) {
        const [a, b] = K.vuz,
          zz = t === 'parni' ? 1.48 : 1.58,
          n = t === 'parni' ? 3 : 4;
        for (let i = 0; i < n; i++) {
          const x0 = lp(a, b, i / n) + 0.03,
            x1 = lp(a, b, (i + 1) / n) - 0.03;
          pancir(g, [x0, 1.36, zz, x1, 1.36, zz, x1, 2.28, zz, x0, 2.28, zz], q, {
            ny: 6,
            c: pl('#6b6c66'),
            pr: i % 2 ? [0.36, 0.56, 0.64, 0.7] : undefined
          });
        }
      }
    });
  if (s7 > 2) {
    // hřbet z plátů přes celý stroj, na kabině pancéřové okenice
    const c = pl('#565a54'),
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
    if (s1 < 3 && !maly) for (let i = 0; i < 3; i++) dil(g, lp(a + 1, b - 1, i / 2), y1 - 0.02, 0, 0.6, 0.1, 0.7, dk(c, 1.2), { b: 0.03 });
  }

  // ——— zbraně ———
  const s8 = t === 'obrneny' ? 0 : st('kulomet');
  if (s8 > 1) vezicka(g, kx - 0.1, ky + (maly ? -0.02 : 0.02), maly ? 0.5 : s8 > 2 ? 0.86 : 0.68, s8 > 2, mx('#5b6350', telo, 0.2), q);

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
        t === 'parni' ? 0.7 : t === 'vlak' ? (s4 > 1 ? 1.75 : -1.6) : -4.9,
        t === 'vlak' && s4 < 2 ? 3.8 : t === 'obrneny' ? 3.2 : ky - 0.1,
        t === 'parni' ? 2.6 : s4 > 2 ? 0 : 3.4,
        q.on
      );
  }
}

// ═════════════ vagony ═════════════
/** Vylepšení a nátěr jednoho vozu za lokomotivou: L = délka, okna = středy oken; vz = kam na boku patří vzor. */
export function vybavaVozu(
  g: GB,
  up: string[] | undefined,
  o: { L: number; W: number; okna: number[]; telo: string; pruh: Cl; on: boolean; f: number; pas: [number, number]; dv: number; nakl?: boolean }
) {
  if (!up?.length) return;
  const { L, W, okna, telo, on, f, pas, dv } = o,
    pruh = barvaV(up, 'p') ?? o.pruh,
    st = (s: string) => stupen(up, s),
    x1 = dv - 0.44;
  // ——— vzor pod okny, mezi dveřmi ———
  const vz = vzhled(up, 'v');
  if (vz) obe(g, () => vzor(g, vz, -x1, x1, pas[0], pas[1], W + (o.nakl ? 0.12 : 0.055), pruh, telo, f));

  // ——— topení ———
  const t = st('kamna');
  if (t > 1) {
    // izolovaná parní trubka po hraně střechy, ventily a komínek
    obe(g, sd => {
      if (sd < 0 && t < 3) return;
      const y = 3.42,
        z = W - 0.16;
      rotX(g, -L / 2 + 0.2, y, z, [0.075, 0, 0.075, L - 0.4], (p: V3) => mx('#cfc6ae', '#8a8069', nz(p[0] * 2.2, sd)), 7);
      for (let i = 0; i < 8; i++) rotX(g, -L / 2 + 0.7 + i * ((L - 1.4) / 7), y, z, [0.095, 0, 0.095, 0.07], '#6b675d', 7, { e: KOV });
      for (const x of [-L / 4, L / 4]) {
        g.at(x, y + 0.06, z, g => rot(g, B2([0.03, 0, 0.03, 0.12, 0.1, 0.13, 0.1, 0.16, 0, 0.17]), CERV, { seg: 9 }));
        tyc(g, [x + 0.3, y, z + 0.02, x + 0.3, y - 0.5, W + 0.09, x + 0.3, 1.2, W + 0.09], 0.035, '#a89f88', { seg: 5 });
      }
    });
    g.at(-L * 0.12, 3.78, -0.5, g => {
      rot(g, B2([0.13, 0, 0.12, 0.62, 0.12, 0.62]), '#4a4640', { seg: 9 });
      rot(g, B2([0.22, 0.66, 0.05, 0.82, 0, 0.83]), '#34312d', { seg: 9 });
    });
  }
  if (t > 2 && !o.nakl)
    obe(g, () => {
      // dvojitá okna: bílé rámy, teplejší světlo a truhlík pod oknem
      for (const x of okna) {
        for (const [a, b, c, d] of [
          [-0.54, 1.94, 0.54, 1.94],
          [-0.54, 2.94, 0.54, 2.94],
          [-0.54, 1.94, -0.54, 2.94],
          [0.54, 1.94, 0.54, 2.94],
          [0, 1.98, 0, 2.62]
        ])
          nos(g, [x + a, b, W + 0.05], [x + c, d, W + 0.05], a === c ? (a ? 0.1 : 0.05) : 0.1, 0.06, '#efe7d2', { up: [0, 0, 1] });
        dil(g, x, 1.78, W + 0.11, 0.86, 0.13, 0.15, '#6b4527', { b: 0.02 });
        for (let i = 0; i < 5; i++)
          g.at(x - 0.32 + i * 0.16, 1.9, W + 0.12, g =>
            rot(g, B2([0.03, 0, 0.075, 0.06, 0.05, 0.13, 0, 0.15]), i % 2 ? '#c2452f' : '#4d7a4a', { seg: 6 })
          );
      }
    });

  // ——— odpružení ———
  const s = st('odpr'),
    // podvozky mají nákladní a osobní vůz jinde
    pod = o.nakl ? (3.7 * L) / 11.1 : L / 2 - 2.15,
    roz = o.nakl ? (0.92 * L) / 11.1 : 1.1,
    osy = [-pod - roz, -pod + roz, pod - roz, pod + roz],
    yk = 0.28 + 0.46;
  if (s)
    obe(g, () => {
      for (const p of [-pod, pod])
        for (const q of [-0.26, 0.26])
          for (let j = 0; j < 5; j++)
            g.at(p + q, 0.56 + j * 0.075, 1.14, g => rot(g, B2([0.085, 0, 0.11, 0.024, 0.085, 0.048]), C('#e0b23c'), { seg: 9 }));
    });
  if (s > 1)
    obe(g, () => {
      for (const p of [-pod, pod])
        for (const q of [-roz, roz]) {
          // bílé obruče kol a gumové vaky
          g.push().t(p + q, yk, 0.835);
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * TAU,
              b = ((i + 1) / 18) * TAU,
              F = (w: number, r: number): V3 => [Math.cos(w) * r, Math.sin(w) * r, 0];
            q4(g, F(a, 0.37), F(a, 0.46), F(b, 0.46), F(b, 0.37), '#eee7d4');
          }
          g.pop();
          for (let j = 0; j < 3; j++)
            g.at(p + q * 0.55, 0.78 + j * 0.09, 1.1, g => rot(g, B2([0.1, 0, 0.14, 0.045, 0.1, 0.09]), '#23211f', { seg: 10 }));
        }
    });
  if (s > 2)
    obe(g, () => {
      // zakrytý spodek: hladký plech s prolisy, u kol vykrojený
      const c = (p: V3): C3 => dk(telo, 0.62 + 0.24 * nz2(p[0] * 1.4 + f, p[1] * 3)),
        z = W + 0.03,
        a = -L / 2 + 1.3,
        b = L / 2 - 1.3,
        n = 34;
      for (let i = 0; i < n; i++) {
        const x0 = lp(a, b, i / n),
          x2 = lp(a, b, (i + 1) / n),
          Y = (x: number) => {
            let y = 0.4;
            for (const k of osy) {
              const d = 0.36 - (x - k) ** 2;
              if (d > 0) y = Math.max(y, yk + Math.sqrt(d) * 0.55);
            }
            for (const p of [-pod, pod]) if (Math.abs(x - p) < roz) y = Math.max(y, 0.96);
            return Math.min(1.08, y);
          };
        q4(g, [x0, Y(x0), z], [x2, Y(x2), z], [x2, 1.12, z], [x0, 1.12, z], c([x0, 0.5, z]), c([x2, 0.5, z]), c([x2, 1.1, z]), c([x0, 1.1, z]));
      }
      lat(g, [a, 1.1, z + 0.02, b, 1.1, z + 0.02], 0.04, 0.08, C(pruh), { n: 4 });
      lat(g, [-pod + roz + 0.65, 0.42, z + 0.01, pod - roz - 0.65, 0.42, z + 0.01], 0.05, 0.05, CHROM, { e: KOV });
    });

  // ——— světla ———
  const v = st('osv');
  if (v) {
    const [c, e] = zar('#ffb95e', 1.3);
    obe(g, () => {
      for (const x of [-dv - 0.02, dv + 0.02]) {
        const X = x + (x < 0 ? 0.56 : -0.56);
        g.at(X, 2.62, W + 0.16, g => {
          rot(g, B2([0.06, 0, 0.09, 0.03]), '#6b4f22', { seg: 6, e: KOV });
          rot(g, B2([0.075, 0.03, 0.1, 0.24]), on ? c : '#d8b070', { seg: 6, e: on ? e : -0.5 });
          rot(g, B2([0.13, 0.24, 0.05, 0.34, 0, 0.38]), '#6b4f22', { seg: 6, e: KOV });
        });
        lat(g, [X, 3.0, W + 0.02, X, 3.02, W + 0.18], 0.03, 0.03, '#6b4f22', { e: KOV });
      }
    });
  }
  if (v > 1)
    obe(g, () => {
      // girlanda pod okapem: drát se prověšuje mezi háčky a na něm žárovky
      const n = 6,
        z = W + 0.12,
        Y = (u: number) => 3.13 - 0.16 * Math.sin((u % 1) * PI);
      for (let i = 0; i < n * 5; i++) {
        const a = i / 5,
          b = (i + 1) / 5,
          X = (u: number) => lp(-L / 2 + 0.2, L / 2 - 0.2, u / n),
          kon = (u: number) => (Number.isInteger(u) ? 3.13 : Y(u));
        cara(g, [X(a), kon(a), z, X(b), kon(b), z], 0.018, [0, 0, 1], '#1d1a17');
        if (i % 5 === 0) continue;
        const [k, w] = zar(['#ffb95e', '#ffd890', '#ff9a4a', '#ffc97a'][i % 4], 1.7);
        g.at(X(a), kon(a) - 0.1, z, g => rot(g, B2([0, 0, 0.05, 0.025, 0.045, 0.07, 0.02, 0.1]), on ? k : '#e4c890', { seg: 6, e: on ? w : -0.5 }));
      }
    });
  if (v > 2) {
    const [c, e] = zar(mx(pruh, '#ffd9a0', 0.62), 1.5);
    obe(g, () => {
      for (const y of [1.06, 3.24])
        dil(g, 0, y, W + (y < 2 ? 0.07 : 0.03), L - 0.5, 0.05, 0.04, on ? c : '#d8c8a0', { rovny: true, ao: 0, e: on ? e : -0.4 });
    });
  }
}

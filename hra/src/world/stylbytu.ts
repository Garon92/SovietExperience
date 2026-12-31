// Jak je byt vymalovaný: tapety, podlahy a co visí v oknech. Druh a barvy se losují pro celý byt, takže pokoje drží pohromadě
// a sousedé vypadají jinak. Vzory jsou schválně velké, drobné by zmizely.
import type { GB } from '../render/geo';
import { hash, lerp, Rng } from '../core/rng';
import { TAPETY } from './povrchy';
import type { RT } from './plan';
export type Tap =
  'kosy' | 'pruhy' | 'kvety' | 'oblozeni' | 'olej' | 'noviny' | 'ovaly' | 'krize' | 'hola' | 'cihla' | 'zebra' | 'vlna' | 'medailony' | 'kachliky';
export type Pod = 'parkety' | 'rybina' | 'prkna' | 'natrena' | 'lino' | 'lino2' | 'koberec' | 'sach' | 'beton' | 'noviny' | 'ctverce';
export type Zav = 'zavesy' | 'zaclona' | 'noviny' | 'deka' | 'folie' | 'prkna' | 'zaluzie' | 'nic' | 'kvetinace' | 'tylova';
export type Foto = 'brizy' | 'more' | 'hory' | 'podzim' | 'vesmir' | 'palmy';
/** Co se s bytem stalo. */
export type Stav = 'ok' | 'ohen' | 'led' | 'vybrany' | 'prestavba' | 'propad';
export interface StylBytu {
  tap: Tap;
  pal: [string, string, string];
  pod: Pod;
  zav: Zav;
  /** barva závěsů */ cz: string;
  stav: Stav;
  /** obraz přes celou stěnu obýváku */ foto?: Foto;
  /** vybledlost 0–1 */ stari: number;
}
const PALETY: [string, string, string][] = [
  ['#8f7a54', '#7d6a48', '#5f4a2e'],
  ['#75805f', '#626d50', '#a39a62'],
  ['#8a5f50', '#74503f', '#b89a6c'],
  ['#66768a', '#55647a', '#a3a9b0'],
  ['#947f68', '#7f6c56', '#5f3f34'],
  ['#7d6a78', '#6a5868', '#b59a9a'],
  ['#a08a58', '#8a764a', '#7a4430'],
  ['#5f7f78', '#4f6c66', '#c2ad78'],
  ['#8a8478', '#75705f', '#4f5a6a'],
  ['#9a7038', '#845e2e', '#d0b070'],
  ['#6a7a4a', '#58683c', '#c29a4a'],
  ['#7a4a44', '#683c38', '#c4a27a'],
  ['#54606a', '#465159', '#b0764a'],
  ['#a39678', '#8f8266', '#5f7a5a']
];
const TAP: Tap[] = ['kosy', 'pruhy', 'kvety', 'oblozeni', 'olej', 'ovaly', 'krize', 'zebra', 'vlna', 'medailony'];
const POD: Pod[] = ['parkety', 'rybina', 'prkna', 'natrena', 'lino', 'lino2', 'koberec', 'ctverce'];
const ZAVB = ['#7a4a3a', '#6d7a5a', '#a09470', '#5c6a7a', '#8a3a34', '#6a4a62', '#8f7a3e', '#4a6a66'];
export function stylBytu(r: Rng, kraj: string, o: Partial<StylBytu> = {}): StylBytu {
  const K = TAPETY[kraj],
    f = r();
  return {
    tap: r.pick(TAP),
    pal: K && r.ch(0.45) ? r.pick(K) : r.pick(PALETY),
    pod: r.pick(POD),
    zav: f < 0.36 ? 'zavesy' : f < 0.6 ? 'zaclona' : f < 0.7 ? 'tylova' : f < 0.8 ? 'kvetinace' : f < 0.86 ? 'zaluzie' : f < 0.92 ? 'noviny' : 'nic',
    cz: r.pick(ZAVB),
    stav: 'ok',
    foto: r.ch(0.13) ? r.pick(['brizy', 'more', 'hory', 'podzim', 'palmy'] as Foto[]) : undefined,
    stari: r.f(0, 0.5),
    ...o
  };
}
/** Jak bývá vymalováno podle toho, jak si lidé žili: 0 bída až 4 zámožný byt. Prostřední se nechá náhodě. */
const PODLE: [Tap[], Pod[], Zav[], [number, number]][] = [
  [
    ['olej', 'noviny', 'hola', 'olej'],
    ['prkna', 'beton', 'prkna', 'natrena'],
    ['noviny', 'deka', 'nic', 'prkna'],
    [0.6, 0.95]
  ],
  [
    ['olej', 'pruhy', 'krize', 'kosy'],
    ['natrena', 'lino', 'lino2', 'prkna'],
    ['zaclona', 'noviny', 'nic', 'zavesy'],
    [0.35, 0.7]
  ],
  [[], [], [], [0, 0.5]],
  [
    ['kvety', 'ovaly', 'pruhy', 'medailony', 'vlna'],
    ['parkety', 'koberec', 'rybina'],
    ['zavesy', 'tylova', 'zaclona'],
    [0, 0.25]
  ],
  [
    ['medailony', 'oblozeni', 'medailony', 'ovaly'],
    ['rybina', 'rybina', 'koberec'],
    ['zavesy', 'zavesy', 'tylova'],
    [0, 0.08]
  ]
];
export function stylBlaha(bl: number, r: Rng): Partial<StylBytu> {
  const [t, p, z, s] = PODLE[bl];
  return t.length ? { tap: r.pick(t), pod: r.pick(p), zav: r.pick(z), stari: r.f(...s) } : {};
}
type Q4 = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: string, sh?: [number, number, number, number], j?: number) => void;
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const smes = (a: string, b: string, t: number) => {
  const A = hex(a),
    B = hex(b);
  return (
    '#' +
    A.map((x, i) =>
      Math.max(0, Math.min(255, Math.round(lerp(x, B[i], t))))
        .toString(16)
        .padStart(2, '0')
    ).join('')
  );
};
const SAZE = '#0e0c0b',
  NAMRAZA = '#a9bcc9';
/** Barva podle stavu bytu: saze sedají odshora, námraza leze odspodu. */
const zmen = (S: StylBytu, c: string, y: number, n: number) =>
  S.stav === 'ohen'
    ? smes(c, SAZE, Math.min(0.97, 0.45 + y * 0.28 + 0.2 * n))
    : S.stav === 'led'
      ? smes(c, NAMRAZA, Math.max(0, 0.62 - y * 0.3) * (0.5 + 0.8 * n))
      : c;
/** Obraz přes stěnu: barva v bodě u (metry podél zdi), v (0 dole, 1 nahoře), w = šířka stěny. */
function foto(f: Foto, u: number, v: number, w: number): string {
  const n = (a: number, b: number) => (hash(`${f}${Math.floor(a)}|${Math.floor(b)}`) % 1000) / 1000;
  switch (f) {
    case 'brizy': {
      // kmeny jdou odshora dolů, mezi nimi listí a tráva
      const k = Math.floor(u / 0.125),
        kmen = [0, 5, 7, 13, 18, 20, 27, 31, 36, 42, 45].includes(k % 48);
      if (kmen) return n(k, v * 11) > 0.76 ? '#3a3a36' : '#c4c4b6';
      if (v < 0.22) return n(k, v * 11) > 0.5 ? '#5f7338' : '#6f8340';
      return ['#7f9a5a', '#8fa862', '#a9b878', '#b9c9a0'][Math.floor(n(k, v * 11) * 4)];
    }
    case 'more': {
      const s = Math.abs(u / w - 0.62);
      if (v > 0.46)
        return Math.hypot((u / w - 0.62) * w, (v - 0.6) * 2.6) < 0.3
          ? '#f0d090'
          : smes('#d9925a', '#4a6284', Math.min(1, (v - 0.46) * 2.2 + s * 0.4));
      if (v < 0.1) return n(u * 8, v * 11) > 0.6 ? '#b59a6c' : '#a88e62';
      return s < 0.05 + 0.16 * (0.46 - v) && n(u * 8, v * 11) > 0.35 ? '#e0b070' : n(u * 4, v * 11) > 0.72 ? '#5f8494' : '#3f6478';
    }
    case 'hory': {
      const h = 0.52 + 0.3 * Math.abs(((u * 0.42 + 0.3) % 1) - 0.5) + 0.14 * Math.abs(((u * 0.9) % 1) - 0.5);
      if (v > h) return smes('#c4ccd0', '#6f8cab', Math.min(1, (v - h) * 2));
      if (v > h - 0.13) return '#dfe4e6';
      if (v > 0.24) return n(u * 8, v * 11) > 0.5 ? '#55657a' : '#4a5a6c';
      return n(u * 8, v * 11) > 0.45 ? '#3a5238' : '#2f4630';
    }
    case 'podzim': {
      const k = Math.floor(u / 0.125);
      if (k % 11 === 2 || k % 11 === 7) return v < 0.75 ? '#3a2a1e' : '#6a4424';
      if (v < 0.2) return n(k, v * 11) > 0.5 ? '#a8602a' : '#8a4a20';
      return ['#c98a2e', '#b8662a', '#d9a84a', '#a84a26', '#8a7a3a'][Math.floor(n(k, v * 11) * 5)];
    }
    case 'vesmir': {
      const d = Math.hypot((u / w - 0.3) * w, (v - 0.36) * 2.6);
      if (d < 0.62) return smes('#c98a4a', '#5a2f2a', Math.max(0, (u / w - 0.3) * w + 0.5)) + '';
      return n(u * 8, v * 13) > 0.94 ? '#d8dcd0' : n(u * 3, v * 5) > 0.7 ? '#262c48' : '#141a2c';
    }
    default: {
      const k = Math.floor(u / 0.125);
      if (v < 0.16) return '#c9ae78';
      if (v < 0.36) return n(k, v * 11) > 0.6 ? '#4f94a0' : '#3f8090';
      const p = [9, 30].find(
        q => Math.abs(k - q) < 5 && (k === q ? v < 0.78 : v > 0.7 - 0.02 * Math.abs(k - q) && v < 0.86 - 0.035 * Math.abs(k - q))
      );
      return p !== undefined ? (k === p ? '#6a5236' : '#3f6a3a') : smes('#d9c49a', '#7fa8b8', Math.min(1, (v - 0.36) * 1.8));
    }
  }
}
/**
 * Líc jednoho metru zdi od a do b, y0 až y1. m = kde na zdi ten metr je (vzor musí navazovat),
 * sirka/od = kde začíná stěna pokoje a jak je dlouhá, jen pro obraz přes celou stěnu.
 */
export function tapeta(
  Q: Q4,
  g: GB,
  S: StylBytu,
  a: number,
  b: number,
  y0: number,
  y1: number,
  zf: number,
  m: number,
  r: Rng,
  obraz?: { od: number; w: number }
) {
  if (b <= a || y1 <= y0) return;
  const n = () => r(),
    H = 2.62,
    P = (u0: number, v0: number, u1: number, v1: number, c: string, z = zf, sh?: [number, number, number, number], j = 0.035) => {
      const U0 = Math.max(a, u0),
        U1 = Math.min(b, u1),
        V0 = Math.max(y0, v0),
        V1 = Math.min(y1, v1);
      if (U1 - U0 > 0.004 && V1 - V0 > 0.004) Q(g, U0, V0, U1, V1, z, zmen(S, c, (V0 + V1) / 2, n()), sh, j);
    },
    [A, B, C] = S.pal,
    kosa = (u: number, v: number, w: number, h: number, c: string) => {
      if (u - w > a && u + w < b && v - h > y0 && v + h < y1)
        g.quad([u - w, v, zf + 0.004], [u, v - h, zf + 0.004], [u + w, v, zf + 0.004], [u, v + h, zf + 0.004], zmen(S, c, v, n()), { j: 0.08 });
    };
  if (obraz && S.foto) {
    const k = 0.125,
      h = H / 13;
    for (let u = Math.floor(a / k) * k; u < b - 0.001; u += k)
      for (let i = 0; i < 13; i++)
        P(u, i * h, u + k, (i + 1) * h, foto(S.foto, m + u + k / 2 - obraz.od, (i + 0.5) / 13, obraz.w), zf, undefined, 0.05);
    return;
  }
  const lista = (c = '#4a3322') => P(a, 0, b, 0.12, c, zf + 0.012),
    // u stropu bývá pruh, ať tapeta nekončí do ztracena
    kraj = (c: string) => P(a, 2.36, b, 2.42, c, zf + 0.006);
  switch (S.tap) {
    case 'pruhy':
      for (let i = 0; i < 4; i++) P(i * 0.25, 0.12, (i + 1) * 0.25, H, i & 1 ? B : A, zf, [0.84, 0.84, 1, 1]);
      for (let i = 0; i < 2; i++) P(i * 0.5 + 0.235, 0.12, i * 0.5 + 0.265, H, C, zf + 0.004);
      break;
    case 'zebra':
      for (let i = 0; i < 8; i++) P(i * 0.125, 0.12, (i + 1) * 0.125, H, i & 1 ? smes(A, C, 0.3) : A, zf, [0.84, 0.84, 1, 1]);
      break;
    case 'kvety':
      P(0, 0.12, 0.5, H, A, zf, [0.84, 0.84, 1, 1]);
      P(0.5, 0.12, 1, H, A, zf, [0.84, 0.84, 1, 1]);
      for (let i = 0; i < 2; i++)
        for (let k = 0; k < 4; k++) {
          const u = 0.25 + i * 0.5,
            v = 0.5 + k * 0.56 + (i ^ (m & 1) ? 0.28 : 0);
          kosa(u, v, 0.085, 0.085, C);
          kosa(u, v, 0.045, 0.12, smes(C, '#e0d0a0', 0.35));
          kosa(u + 0.09, v - 0.11, 0.05, 0.028, smes(B, '#4a6a3a', 0.6));
        }
      break;
    case 'ovaly':
      for (let i = 0; i < 2; i++) P(i * 0.5, 0.12, (i + 1) * 0.5, H, A, zf, [0.86, 0.86, 1, 1]);
      for (let i = 0; i < 2; i++)
        for (let k = 0; k < 5; k++) {
          const u = 0.25 + i * 0.5,
            v = 0.42 + k * 0.45;
          kosa(u, v, 0.2, 0.2, (i + k + m) & 1 ? C : B);
          kosa(u, v, 0.11, 0.11, (i + k + m) & 1 ? A : C);
        }
      break;
    case 'krize':
      for (let i = 0; i < 2; i++) P(i * 0.5, 0.12, (i + 1) * 0.5, H, A, zf, [0.84, 0.84, 1, 1]);
      for (let i = 0; i < 4; i++) P(i * 0.25 + 0.115, 0.12, i * 0.25 + 0.135, H, B, zf + 0.003);
      for (let k = 0; k < 9; k++) P(0, 0.3 + k * 0.26, 1, 0.318 + k * 0.26, B, zf + 0.004);
      break;
    case 'vlna':
      for (let k = 0; k < 8; k++) P(0, 0.12 + k * 0.31, 1, 0.12 + (k + 1) * 0.31, k & 1 ? B : A, zf);
      for (let k = 0; k < 8; k++) for (let i = 0; i < 4; i++) kosa(0.125 + i * 0.25, 0.12 + k * 0.31, 0.118, 0.055, k % 3 ? smes(A, B, 0.5) : C);
      break;
    case 'medailony':
      for (let i = 0; i < 2; i++) P(i * 0.5, 0.12, (i + 1) * 0.5, H, A, zf, [0.84, 0.84, 1, 1]);
      P(0.02, 0.24, 0.98, 0.9, B, zf + 0.004);
      P(0.07, 0.29, 0.93, 0.85, smes(A, B, 0.3), zf + 0.007);
      P(0.02, 1.02, 0.98, 2.28, B, zf + 0.004);
      P(0.07, 1.07, 0.93, 2.23, smes(A, C, 0.12), zf + 0.007);
      kosa(0.5, 1.65, 0.12, 0.22, C);
      break;
    case 'oblozeni':
      for (let i = 0; i < 6; i++)
        P(
          i / 6 + 0.004,
          0.12,
          (i + 1) / 6 - 0.004,
          1.24,
          ['#6b4a2e', '#5f4028', '#755234'][(i + m) % 3 < 0 ? 0 : Math.abs(i + m) % 3],
          zf + 0.008,
          [0.8, 0.8, 1, 1],
          0.07
        );
      P(0, 1.24, 1, 1.3, '#4a301c', zf + 0.026);
      for (let i = 0; i < 2; i++) P(i * 0.5, 1.3, (i + 1) * 0.5, H, A, zf);
      for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) kosa(0.25 + i * 0.5, 1.6 + k * 0.45 + (i ? 0.2 : 0), 0.05, 0.075, C);
      break;
    case 'olej':
      P(0, 0.12, 0.5, 1.45, smes(A, C, 0.25), zf, [0.72, 0.72, 1, 1]);
      P(0.5, 0.12, 1, 1.45, smes(A, C, 0.25), zf, [0.72, 0.72, 1, 1]);
      P(0, 1.45, 1, 1.5, C, zf + 0.004);
      for (let i = 0; i < 2; i++) P(i * 0.5, 1.5, (i + 1) * 0.5, H, '#a39c88', zf, [0.95, 0.95, 0.85, 0.85]);
      break;
    case 'noviny':
      // vylepeno novinami, na nové tapety už nedošlo
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 6; k++) {
          const u = i / 3,
            v = 0.12 + k * 0.42 - (i & 1 ? 0.1 : 0);
          P(u, v, u + 1 / 3, v + 0.42, ['#a59b80', '#958b72', '#b0a689'][(i * 2 + k + m * 5 + 60) % 3], zf + 0.002 * (i & 1));
          P(u + 0.03, v + 0.3, u + 0.27, v + 0.36, '#4a443a', zf + 0.005);
          for (let q = 0; q < 4; q++)
            P(u + 0.03 + (q & 1) * 0.13, v + 0.05 + (q >> 1) * 0.11, u + 0.13 + (q & 1) * 0.13, v + 0.13 + (q >> 1) * 0.11, '#6f6858', zf + 0.005);
        }
      break;
    case 'cihla':
      for (let k = 0; k < 12; k++)
        for (let i = 0; i < 3; i++)
          P(
            i / 3 + 0.006 + (k & 1 ? 0.02 : 0),
            k * 0.22,
            (i + 1) / 3 - 0.008,
            k * 0.22 + 0.2,
            r.pick(['#7a4734', '#6d3f2f', '#85503b', '#73453a']),
            zf,
            [0.85, 0.85, 1, 1],
            0.12
          );
      break;
    case 'kachliky':
      for (let k = 0; k < 8; k++)
        for (let i = 0; i < 3; i++)
          P(i / 3 + 0.006, k * 0.33 + 0.006, (i + 1) / 3 - 0.006, (k + 1) * 0.33 - 0.006, (i + k + m) % 5 === 0 ? C : A, zf, undefined, 0.08);
      break;
    case 'hola':
      for (let i = 0; i < 2; i++) P(i * 0.5, 0.12, (i + 1) * 0.5, H, '#8a8474', zf, [0.8, 0.8, 1, 1], 0.07);
      // cáry tapet, které držely nejlíp
      for (let i = 0; i < 3; i++) {
        const u = r.f(0, 0.8),
          v = r.f(0.3, 1.9);
        if (r.ch(0.6)) P(u, v, u + r.f(0.12, 0.3), v + r.f(0.3, 0.8), A, zf + 0.004);
      }
      break;
    default:
      for (let i = 0; i < 4; i++) P(i * 0.25, 0.12, (i + 1) * 0.25, H, i & 1 ? B : A, zf, [0.82, 0.82, 1, 1]);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) kosa(i * 0.25 + 0.125, 0.4 + (i & 1 ? 0.24 : 0) + k * 0.48, 0.045, 0.065, C);
  }
  if (S.tap !== 'cihla' && S.tap !== 'kachliky') lista(S.stav === 'ohen' ? '#1a1412' : undefined);
  if (!['cihla', 'kachliky', 'hola', 'olej', 'noviny'].includes(S.tap)) kraj(smes(B, '#2a1c12', 0.35));
  // stáří: odchlíplé cáry, světlá místa po obrazech, zatekliny
  if (r.ch(0.05 + S.stari * 0.16)) {
    const u = r.f(0.05, 0.6),
      v = r.f(1.1, 2);
    if (u + 0.4 < b && u > a && v > y0 && v + 0.5 < y1) {
      const w = r.f(0.2, 0.38);
      g.tri([u, v, zf + 0.007], [u + w, v + 0.12, zf + 0.007], [u + w * 0.5, v + 0.5, zf + 0.007], zmen(S, '#8f897a', v, 0.5));
      g.tri([u, v, zf + 0.012], [u + w * 0.5, v + 0.02, zf + 0.09], [u + w, v + 0.12, zf + 0.012], zmen(S, A, v, 0.5));
    }
  }
  if (S.stari > 0.25 && r.ch(0.12)) {
    const u = r.f(0.1, 0.8),
      L = r.f(0.5, 1.4);
    P(u, H - L, u + r.f(0.06, 0.16), H, smes(A, '#3a3426', 0.55), zf + 0.005);
  }
}
/** Který vzor patří do které místnosti: kuchyň a předsíň bývají natřené olejem, pokoje vytapetované. */
export function proMistnost(S: StylBytu, T: RT, kl: number): StylBytu {
  if (T === 'koupelna')
    return { ...S, tap: 'kachliky', pal: ['#98a09a', '#8b8a7e', ['#5f8296', '#7a9a7a', '#a8785a', '#8a7a9a'][kl % 4]], foto: undefined };
  if (S.stav === 'prestavba' && T !== 'kuchyn') return { ...S, tap: kl % 2 ? 'noviny' : 'hola', foto: undefined };
  if (T === 'kuchyn') return { ...S, tap: kl % 5 === 0 ? 'krize' : kl % 5 === 1 ? S.tap : 'olej', foto: undefined };
  if (T === 'predsin') return { ...S, tap: kl % 3 === 0 ? 'oblozeni' : kl % 3 === 1 ? 'olej' : S.tap, foto: undefined };
  if (T === 'spiz' || T === 'lodzie') return { ...S, tap: T === 'lodzie' ? 'cihla' : 'hola', foto: undefined };
  if (T === 'obyvak' || T === 'garsonka') return S;
  // ložnice a pokoje mají vlastní barvu, ale drží stejnou ruku
  return { ...S, tap: TAP[(TAP.indexOf(S.tap) + 1 + (kl % 4)) % TAP.length] ?? 'kosy', pal: PALETY[kl % PALETY.length], foto: undefined };
}
/** Jedna dlaždice podlahy 1×1 m. */
export function podlahaBytu(g: GB, S: StylBytu, T: RT, x: number, z: number, r: Rng, okraj: boolean) {
  const [A, B, C] = S.pal,
    c = (h: string) => (S.stav === 'ohen' ? smes(h, SAZE, 0.55 + 0.4 * r()) : S.stav === 'led' ? smes(h, NAMRAZA, 0.2 + 0.4 * r()) : h),
    F = (x0: number, z0: number, x1: number, z1: number, h: string, y = 0, j = 0.08) =>
      g.quad([x + x0, y, z + z1], [x + x1, y, z + z1], [x + x1, y, z + z0], [x + x0, y, z + z0], c(h), { j }),
    D: Pod =
      T === 'koupelna'
        ? 'sach'
        : T === 'lodzie' || S.stav === 'propad'
          ? 'beton'
          : T === 'kuchyn'
            ? S.pod === 'koberec' || S.pod === 'rybina'
              ? 'lino2'
              : S.pod === 'parkety'
                ? 'lino'
                : S.pod
            : T === 'predsin' && S.pod === 'koberec'
              ? 'natrena'
              : S.stav === 'prestavba' && T !== 'spiz'
                ? 'noviny'
                : S.pod;
  switch (D) {
    case 'rybina':
      // stromeček: šikmé lamely po dvou směrech
      F(0, 0, 1, 1, '#5a3f26', -0.004);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++) {
          const s = (i & 1) ^ 0 ? 1 : -1,
            u = i * 0.25,
            v = k * 0.25,
            h = c(r.pick(['#7a5a38', '#70512f', '#84633f', '#8c6a44']));
          g.quad(
            [x + u, 0, z + v + 0.24 + (s > 0 ? 0.12 : 0)],
            [x + u + 0.244, 0, z + v + 0.24 + (s > 0 ? 0 : 0.12)],
            [x + u + 0.244, 0, z + v + (s > 0 ? 0 : 0.12)],
            [x + u, 0, z + v + (s > 0 ? 0.12 : 0)],
            h,
            { j: 0.09 }
          );
        }
      break;
    case 'prkna':
      for (let i = 0; i < 4; i++)
        F(0, i / 4 + 0.007, 1, (i + 1) / 4 - 0.007, ['#6a5236', '#5c4630', '#74593a', '#63503a'][(i * 3 + Math.floor((x + i) / 3) + 40) & 3], 0, 0.1);
      break;
    case 'natrena':
      for (let i = 0; i < 4; i++) F(0, i / 4 + 0.006, 1, (i + 1) / 4 - 0.006, '#7a3f28', 0, 0.06);
      // prošlapaná cestička až na dřevo
      if (r.ch(0.22)) F(r.f(0, 0.4), r.f(0, 0.4), r.f(0.55, 1), r.f(0.55, 1), '#8a6644', 0.003, 0.1);
      break;
    case 'lino':
      F(0, 0, 1, 1, smes(A, '#6a5a44', 0.4), 0, 0.03);
      for (const [u, v] of [
        [0.25, 0.25],
        [0.75, 0.75]
      ])
        g.quad(
          [x + u - 0.2, 0.003, z + v],
          [x + u, 0.003, z + v + 0.2],
          [x + u + 0.2, 0.003, z + v],
          [x + u, 0.003, z + v - 0.2],
          c(smes(C, '#5a4a38', 0.35)),
          { j: 0.06 }
        );
      break;
    case 'lino2':
      for (let i = 0; i < 2; i++)
        for (let k = 0; k < 2; k++)
          F(i / 2, k / 2, (i + 1) / 2, (k + 1) / 2, (i + k) & 1 ? smes(B, '#4a3a2c', 0.4) : smes(A, '#8a7a5c', 0.35), 0, 0.05);
      break;
    case 'koberec':
      F(0, 0, 1, 1, okraj ? smes(C, '#3a2420', 0.45) : smes(B, '#5a3a34', 0.5), 0, 0.05);
      if (!okraj && ((x + z) & 1) === 0)
        g.quad(
          [x + 0.3, 0.003, z + 0.5],
          [x + 0.5, 0.003, z + 0.7],
          [x + 0.7, 0.003, z + 0.5],
          [x + 0.5, 0.003, z + 0.3],
          c(smes(C, '#5a3a34', 0.2)),
          { j: 0.06 }
        );
      break;
    case 'ctverce':
      for (let i = 0; i < 2; i++)
        for (let k = 0; k < 2; k++)
          if ((i + k) & 1)
            for (let q = 0; q < 4; q++)
              F(i / 2, k / 2 + q / 8, (i + 1) / 2, k / 2 + (q + 1) / 8 - 0.004, r.pick(['#7a5a38', '#70512f', '#84633f']), 0, 0.08);
          else
            for (let q = 0; q < 4; q++)
              F(i / 2 + q / 8, k / 2, i / 2 + (q + 1) / 8 - 0.004, (k + 1) / 2, r.pick(['#694a2b', '#74532f', '#7c5b39']), 0, 0.08);
      break;
    case 'sach':
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 3; k++) F(i / 3, k / 3, (i + 1) / 3, (k + 1) / 3, (i + k + x + z) & 1 ? '#8d8f88' : smes('#6f7672', C, 0.18), 0, 0.1);
      break;
    case 'beton':
      for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) F(i / 2, k / 2, (i + 1) / 2, (k + 1) / 2, '#6e6b62', 0, 0.08);
      break;
    case 'noviny':
      F(0, 0, 1, 1, '#6a5236', -0.003, 0.06);
      for (let i = 0; i < 4; i++) {
        const u = r.f(0, 0.55),
          v = r.f(0, 0.6),
          w = r.f(0.3, 0.42);
        F(u, v, u + w, v + 0.36, r.pick(['#a59b80', '#958b72', '#b0a689']), 0.002 + i * 0.002, 0.06);
        F(u + 0.03, v + 0.04, u + w - 0.04, v + 0.08, '#4a443a', 0.003 + i * 0.002);
      }
      if (r.ch(0.3)) F(r.f(0, 0.7), r.f(0, 0.7), r.f(0.75, 0.95), r.f(0.75, 0.95), '#c4bda8', 0.012, 0.05);
      break;
    default:
      for (let i = 0; i < 4; i++) {
        const u = i / 4;
        F(u, 0, u + 0.25, i & 1 ? 0.5 : 1, r.pick(['#7a5a38', '#70512f', '#84633f', '#694a2b']), 0, 0.09);
        if (i & 1) F(u, 0.5, u + 0.25, 1, r.pick(['#7a5a38', '#70512f', '#84633f']), 0, 0.09);
      }
  }
}
/** Propustí okno s touhle věcí světlo zvenku? */
export const SVETLE = new Set<Zav>(['zavesy', 'zaclona', 'nic', 'kvetinace', 'tylova', 'zaluzie']);
/** Co visí v okně (metr zdi, sklo od 0,88 do 2,32). lichy = který metr okna to je, ať závěs není dvakrát uprostřed. */
export function zaves(Q: Q4, g: GB, S: StylBytu, zf: number, r: Rng, vlevo: boolean, vpravo: boolean) {
  const c = S.stav === 'ohen' ? smes(S.cz, SAZE, 0.75) : S.cz,
    tyc = () => Q(g, -0.02, 2.44, 1.02, 2.475, zf + 0.07, '#4a3020'),
    kus = (u0: number, u1: number, v0: number, b: string, z: number, n = 3) => {
      for (let i = 0; i < n; i++) {
        const p = lerp(u0, u1, i / n),
          q = lerp(u0, u1, (i + 1) / n);
        Q(g, p, v0 + (i & 1 ? 0.012 : 0), q, 2.45, z, b, i & 1 ? [0.62, 0.8, 1.02, 0.86] : [0.8, 0.62, 0.86, 1.02], 0.05);
      }
    };
  switch (S.stav === 'propad' ? 'nic' : S.zav) {
    case 'zavesy':
      tyc();
      if (vlevo) kus(0.01, 0.27, 0.34, c, zf + 0.06);
      if (vpravo) kus(0.75, 0.99, 0.34, c, zf + 0.06);
      break;
    case 'zaclona':
      tyc();
      // krajka přes horní půlku, dole vidět ven
      for (let i = 0; i < 5; i++) Q(g, i * 0.2 + 0.02, 1.5 + 0.03 * (i & 1), i * 0.2 + 0.17, 2.45, zf + 0.045, '#b9b5a6', [0.75, 0.9, 1, 0.85], 0.04);
      for (let i = 0; i < 5; i++) Q(g, i * 0.2 + 0.02, 1.47, i * 0.2 + 0.18, 1.53, zf + 0.05, '#cfcaba');
      if (vlevo) kus(0, 0.16, 0.5, c, zf + 0.06, 2);
      if (vpravo) kus(0.86, 1, 0.5, c, zf + 0.06, 2);
      break;
    case 'tylova':
      tyc();
      for (let i = 0; i < 9; i++) Q(g, i / 9 + 0.012, 0.3, (i + 1) / 9 - 0.018, 2.45, zf + 0.05, '#aeb0a6', [0.7, 0.85, 1, 0.8], 0.04);
      break;
    case 'noviny':
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 4; k++) {
          if (r.ch(0.08)) continue;
          Q(
            g,
            i / 3,
            0.9 + k * 0.36,
            (i + 1) / 3 + 0.02,
            0.9 + (k + 1) * 0.36 + 0.02,
            zf - 0.09 + 0.002 * ((i + k) & 1),
            ['#a09678', '#8f866c', '#b0a689'][(i + k * 2) % 3]
          );
          Q(g, i / 3 + 0.04, 1.14 + k * 0.36, i / 3 + 0.28, 1.19 + k * 0.36, zf - 0.084, '#4a443a');
        }
      break;
    case 'deka':
      for (let i = 0; i < 5; i++)
        Q(
          g,
          i / 5 - 0.01,
          0.62 + 0.04 * (i & 1),
          (i + 1) / 5 + 0.01,
          2.44,
          zf + 0.03 + 0.008 * (i & 1),
          c,
          i & 1 ? [0.6, 0.78, 0.95, 0.75] : [0.78, 0.6, 0.75, 0.95],
          0.05
        );
      for (const k of [0.95, 1.45, 1.95]) Q(g, 0, k, 1, k + 0.06, zf + 0.044, smes(c, '#c9b88a', 0.4));
      for (const u of [0.03, 0.5, 0.95]) Q(g, u, 2.38, u + 0.03, 2.41, zf + 0.05, '#2a2624');
      break;
    case 'folie':
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++) {
          const u = i / 4,
            v = 0.88 + k * 0.36,
            q = 0.012 * r();
          g.quad(
            [u, v, zf - 0.08 + q],
            [u + 0.26, v, zf - 0.08],
            [u + 0.26, v + 0.37, zf - 0.08 + q],
            [u, v + 0.37, zf - 0.08],
            r.pick(['#8a939a', '#a4adb3', '#737c84']),
            { e: -0.6, j: 0.12 }
          );
        }
      break;
    case 'prkna':
      for (let k = 0; k < 5; k++) {
        const y = 0.86 + k * 0.3,
          s = r.f(-0.05, 0.05),
          b = r.pick(['#7a5a38', '#6a4c2e', '#8a6844']);
        g.quad(
          [-0.02, y + s, zf + 0.02],
          [1.02, y - s, zf + 0.02],
          [1.02, y - s + 0.2, zf + 0.02],
          [-0.02, y + s + 0.2, zf + 0.02],
          b,
          { j: 0.1 },
          [0.75, 0.75, 1, 1]
        );
        for (const u of [0.05, 0.93]) Q(g, u, y + 0.09, u + 0.02, y + 0.11, zf + 0.026, '#2a2624');
      }
      break;
    case 'zaluzie':
      for (let k = 0; k < 12; k++) {
        const y = 1.02 + k * 0.115,
          s = r.ch(0.1) ? 0.04 : 0;
        g.quad([0.02, y, zf + 0.03], [0.98, y - s, zf + 0.03], [0.98, y - s + 0.045, zf - 0.03], [0.02, y + 0.045, zf - 0.03], '#a8a290', {
          j: 0.04
        });
      }
      break;
    case 'kvetinace': {
      // na parapetu tři kořenáče
      for (let i = 0; i < 3; i++) {
        const u = 0.18 + i * 0.32,
          h = r.f(0.1, 0.32),
          z = zf - 0.01;
        g.at(u, 0.885, z, g => g.cyl(0.055, 0.042, 0.1, r.pick(['#8a4f34', '#9a6a4a', '#6f7a70']), { seg: 6 }));
        const l = S.stav === 'led' ? '#7a8a8a' : r.pick(['#4f7a3e', '#6a8a44', '#3f6a3a', '#7a6a3a']);
        for (let k = 0; k < 6; k++) {
          const t = (k / 6) * 6.283 + i,
            w = 0.05 + h * 0.3,
            y = 0.985 + h * (0.35 + 0.65 * (k / 6));
          g.tri(
            [u, 0.98, z],
            [u + Math.cos(t) * w, y, z + Math.sin(t) * w * 0.7],
            [u + Math.cos(t + 0.6) * w * 0.7, y * 1.0 + 0.03, z + Math.sin(t + 0.6) * w * 0.5],
            l,
            { j: 0.2 }
          );
          g.tri(
            [u, 0.98, z],
            [u + Math.cos(t + 0.6) * w * 0.7, y + 0.03, z + Math.sin(t + 0.6) * w * 0.5],
            [u + Math.cos(t) * w, y, z + Math.sin(t) * w * 0.7],
            l,
            { j: 0.2 }
          );
        }
      }
      if (vlevo) kus(0.01, 0.12, 1.3, c, zf + 0.06, 2);
      break;
    }
  }
  // led na skle: v nevytopeném bytě okno zarůstá od krajů
  if (S.stav === 'led') {
    for (const [p, q, w, h] of [
      [0, 0, 0.42, 0.55],
      [1, 0, -0.36, 0.7],
      [0, 1, 0.3, -0.4],
      [1, 1, -0.34, -0.34]
    ])
      g.tri(
        [p, 0.89 + q * 1.42, zf - 0.128],
        [p + (w * h > 0 ? w : 0), 0.89 + q * 1.42 + (w * h > 0 ? 0 : h), zf - 0.128],
        [p + (w * h > 0 ? 0 : w), 0.89 + q * 1.42 + (w * h > 0 ? h : 0), zf - 0.128],
        '#b9ccd8',
        { e: 0.05 }
      );
  }
}

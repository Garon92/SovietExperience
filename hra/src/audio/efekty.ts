// Druhá sada efektů: počasí, stroje, zvířata, řemesla a věci. Uzavřená funkce, nářadí dostane od sfxKit; běží i ve vedlejším vlákně.
import type { Rng } from '../core/rng';
import type { Arr, Dsp } from './dsp';
type St = [Arr, Arr];
/** Nářadí z sfxKit. */
export type Dilna = Pick<
  Dsp,
  'BP' | 'cents' | 'drive' | 'filt' | 'gain' | 'HP' | 'LP' | 'mix' | 'mtof' | 'peak' | 'pink' | 'PK' | 'ring' | 'room' | 'SVF' | 'TAU'
> & {
  S: number;
  N: (s: number) => Arr;
  ns: (s: number, r: Rng) => Arr;
  by: (x: Arr, f: (t: number) => number) => Arr;
  gen: (s: number, f: (t: number, i: number) => number) => Arr;
  up: (t: number, a: number) => number;
  bell: (t: number, c: number, w: number) => number;
  modes: (o: Arr, at: number, f0: number, M: number[][], k?: number) => Arr;
  grit: (
    o: Arr,
    at: number,
    len: number,
    count: number,
    r: Rng,
    f: [number, number],
    d: [number, number],
    k?: number,
    den?: (x: number) => number
  ) => Arr;
  rub: (s: number, r: Rng, f: (t: number) => number, a: (t: number) => number, R: [number, number, number][], jit?: number) => Arr;
  voice: (
    s: number,
    r: Rng,
    o: { f0: (t: number) => number; a: (t: number) => number; F: [(t: number) => number, number, number][]; air: number; rough?: number; rf?: number }
  ) => Arr;
  tone: (o: St, at: number, m: number, v: number, q: { a: number; d: number; b: number; bd?: number; det?: number }) => St;
  st: (s: number) => St;
  add: (a: St, b: Arr[], at?: number, k?: number) => St;
  thud: (o: Arr, at: number, f: number, d: number, k: number) => Arr;
  cloth: (s: number, r: Rng, f: (t: number) => number, a: (t: number) => number, q?: number) => Arr;
  clack: (o: Arr, at: number, r: Rng, f: number, k: number) => Arr;
  METAL: number[][];
  WOOD: number[][];
};
/** jméno: [variant, hlasitost dB, výroba, úspora: 1 = poloviční vzorkovačka, 2 = mono] */
export type Efekty = Record<string, [number, number, (r: Rng, v: number) => Arr[], number?]>;
export function efektyKit(H: Dilna): Efekty {
  const { S, N, by, gen, up, bell, modes, grit, rub, voice, st, thud, cloth, clack, METAL, WOOD } = H,
    { BP, cents, drive, filt, gain, HP, LP, mix, mtof, peak, pink, PK, ring, room, SVF, TAU } = H,
    E = Math.exp,
    sin = Math.sin,
    /** Šum o chlup delší než obálka, ať na posledním vzorku nechybí. */
    ns = (s: number, r: Rng) => H.ns(s + 2 / S, r),
    ruz = (s: number, r: Rng) => pink(((s * S) | 0) + 2, r);
  /** Šum přes filtry s obálkou, přičtený od `at`. */
  const sum = (o: Arr, at: number, s: number, r: Rng, F: ReturnType<typeof LP>[], f: (t: number) => number, k = 1) =>
    mix(o, by(filt(ns(s, r), F), f), at * S, k);
  /** Houkačka: jazýčky s bohatým spektrem; `gl` = o kolik centů naběhne zdola. */
  const houk = (s: number, F: [number, number][], r: Rng, o: { a: number; z: number; gl?: number; br?: number; air?: number }) => {
    const ph = F.map(() => r()),
      z = ns(s, r),
      q = new SVF(S).set(F[0][0] * 6, 0.9);
    return gen(s, (t, i) => {
      const c = cents(-(o.gl || 0) * E(-t / 0.07) - (t > s - o.z ? 160 * ((t - s + o.z) / o.z) ** 2 : 0));
      let y = 0;
      F.forEach(([f, g], j) => {
        ph[j] = (ph[j] + (f * c) / S) % 1;
        const u = TAU * ph[j],
          b = o.br || 1;
        y +=
          g *
          (sin(u) +
            0.6 * b * sin(2 * u + 0.5) +
            0.5 * b * sin(3 * u) +
            0.34 * b * sin(4 * u + 1) +
            0.24 * b * b * sin(5 * u) +
            0.15 * b * b * sin(7 * u));
      });
      q.run(z[i]);
      return (y * 0.3 + q.bp * (o.air ?? 0.15)) * (1 - E(-t / o.a)) * (t > s - o.z ? E((-(t - s + o.z) / o.z) * 4) : 1);
    });
  };
  /** Zvuk venku: ozvěna mezi domy. */
  const ven = (x: Arr, k = 0.2, rt = 2.2, damp = 1500, tail = 1.1) => room(x, S, { rt, mix: k, size: 2.8, damp, tail, pre: 0.03, fade: 0.3 });
  const dil = (x: Arr, k = 0.12, rt = 0.4) => room(x, S, { rt, mix: k, size: 0.9, tail: rt * 0.7, damp: 3200 });
  /** Klávesa starého pianina: pár harmonických, kladívko a rychlé utlumení. */
  const klapka = (o: Arr, at: number, m: number, k: number, d: number) => {
    const f = mtof(m);
    for (const [q, a] of [
      [1, 1],
      [2, 0.55],
      [3, 0.24],
      [4.02, 0.12],
      [5.05, 0.06]
    ])
      ring(o, (at * S) | 0, (TAU * f * q) / S, k * a, q, 0.002 * S, (d / q ** 0.6) * S, 5);
  };
  /** Drnknutá struna kytary: vyšší harmonické hasnou dřív, dřevo zvedne spodek, na začátku cvakne trsátko. */
  const strun = (o: Arr, at: number, m: number, k: number, d: number, r: Rng) => {
    const f = mtof(m) * cents(r.f(-5, 5)),
      p = r.f(0.15, 0.23);
    for (let h = 1; h < 24; h++) {
      const F = f * h * Math.sqrt(1 + 6e-5 * h * h);
      if (F > 6800) break;
      const t = 0.35 + 0.9 * bell(F, 112, 45) + 0.9 * bell(F, 215, 85) + 0.5 * bell(F, 430, 170) + 0.3 * bell(F, 2300, 800);
      ring(
        o,
        (at * S) | 0,
        (TAU * F) / S,
        (k * t * Math.abs(sin(Math.PI * h * p))) / h ** 0.95,
        r() * 0.4,
        0.0012 * S,
        (d * S) / (1 + h * 0.17 + (F / 2700) ** 2)
      );
    }
    sum(o, at, 0.03, r, [BP(2200, 1, S)], t => E(-t / 0.005) * k * 0.5);
  };
  const jazyk = (o: Arr, at: number, d: number, m: number, k: number) => {
    for (const c of [-8, 7]) {
      const f = mtof(m) * cents(c);
      for (let h = 1; h < 15 && f * h < 8000; h++) {
        const a = (Math.abs(sin(Math.PI * h * 0.17)) / h ** 0.6) * k * (0.5 + bell(f * h, 950, 450)),
          w = (TAU * f * h) / S,
          n = (d * S) | 0,
          i0 = (at * S) | 0;
        for (let i = 0; i < n && i0 + i < o.length; i++) {
          const t = i / S;
          o[i0 + i] += a * sin(w * i + h) * Math.min(1, t / 0.03) * Math.min(1, (d - t) / 0.07);
        }
      }
    }
  };
  const DEF: Efekty = {
    // 0–1 blízko: prásknutí a valení; 2–4 daleko: jen dunění
    hrom: [
      5,
      -11,
      (r, v) => {
        const bl = v < 2,
          s = bl ? 4.4 : 5,
          z = ruz(s, r),
          q = new SVF(S),
          H = Array.from({ length: 11 }, () => [(bl ? 0.05 : 0.4) + r() ** 1.4 * (s - 2), r.f(0.14, 0.45), r.f(0.3, 0.9)]);
        H.push([bl ? 0.004 : 0.2, bl ? 0.35 : 0.6, 1.2]);
        let e = 0,
          u = 0;
        const x = gen(s, (t, i) => {
          if (i % 48 === 0) {
            u = 0;
            for (const [a, d, g] of H) if (t > a) u += g * (1 - E(-(t - a) / (bl ? 0.012 : 0.08))) * E(-(t - a) / d);
            q.set(bl ? 120 + 2100 * E(-t / 0.13) + 330 * E(-t / 1.2) : 85 + 150 * E(-t / 1.3), 0.75);
          }
          e += (u - e) * 0.02;
          q.run(z[i]);
          return q.lp * e * 2.4;
        });
        if (bl) {
          grit(x, 0, 0.09, 120, r, [700, 8200], [0.0005, 0.004], 1.5, u => (1 - u) ** 2);
          grit(x, r.f(0.12, 0.2), 0.35, 70, r, [500, 4000], [0.001, 0.006], 0.7, u => 1 - u);
          sum(x, 0, 0.3, r, [HP(500, 0.6, S)], t => E(-t / 0.02), 1.4);
        }
        drive(x, bl ? 1.5 : 1.1);
        return room(x, S, { rt: bl ? 2.6 : 3.4, mix: 0.3, size: 3, damp: bl ? 1300 : 420, tail: 1, pre: 0.05, fade: 1 });
      },
      1
    ],
    klakson: [
      3,
      -17,
      (r, v) => {
        const F: [number, number][] = [
            [
              [349.2, 1],
              [440, 0.9]
            ],
            [
              [392, 1],
              [466.2, 0.8]
            ],
            [
              [220, 1],
              [277.2, 0.8],
              [222, 0.5]
            ]
          ][v] as [number, number][],
          o = N(1),
          T = [[0, 0.6], [0, 0.17], [0, 0.8]][v]; // prettier-ignore
        mix(o, houk(T[1], F, r, { a: 0.008, z: 0.05, br: 1.5, gl: 30 }), T[0] * S);
        if (v === 1) mix(o, houk(0.34, F, r, { a: 0.008, z: 0.05, br: 1.5, gl: 30 }), 0.27 * S);
        filt(o, [HP(260, 0.7, S), PK(2300, 0.9, 7, S), LP(5200, 0.7, S)]);
        return ven(drive(o, 1.3), 0.14, 1.6, 2000, 0.8);
      },
      3
    ],
    // starý motor: startér, první zápaly, chytne a uklidní se
    motor: [
      3,
      -17,
      (r, v) => {
        const s = 1.5,
          c = [0.42, 0.68, 0.5][v],
          st0 = by(rub(s, r, t => 11 + 2 * sin(t * 40), () => 1, [[96, 3, 1], [235, 5, 0.6], [610, 8, 0.3]], 0.12), t => (t < c + 0.05 ? 1 : E(-(t - c - 0.05) / 0.03))), // prettier-ignore
          x = rub(s, r, t => (t < c ? 9 + 9 * r() : 27 + 34 * bell(t, c + 0.24, 0.13) + 3 * r()), t => (t < c ? (r.ch(0.35) ? 0.5 : 0) : 0.75 + 0.4 * bell(t, c + 0.2, 0.15)), [[62, 1.6, 1], [118, 2.4, 0.9], [262, 3, 0.55], [540, 4, 0.3], [1250, 3, 0.13]], 0.22); // prettier-ignore
        mix(x, st0, 0, 0.55);
        mix(
          x,
          gen(s, t => (t < c ? sin(TAU * (470 * t + 0.7 * sin(TAU * 9 * t))) * 0.09 : 0))
        );
        sum(x, 0, s, r, [BP(900, 0.5, S)], t => (t < c ? 0.05 : 0.12) * up(s - t, 0.3), 1);
        if (v === 1) thud(x, 0.44, 90, 0.03, 0.8);
        by(drive(x, 1.6), t => up(t, 0.004) * up(s - t, 0.35));
        return ven(filt(x, [LP(3800, 0.7, S)]), 0.08, 0.9, 1800, 0.4);
      },
      3
    ],
    // houkne, trhne spřáhly a rozjede se
    vlak: [
      2,
      -16,
      (r, v) => {
        const s = 4.2,
          x = N(s),
          h: [number, number][] = v
            ? [
                [370, 1],
                [311.1, 0.8],
                [466.2, 0.5]
              ]
            : [
                [293.7, 1],
                [349.2, 0.9],
                [440, 0.6]
              ];
        mix(x, filt(houk(1.15, h, r, { a: 0.03, z: 0.12, gl: 60, air: 0.3 }), [HP(220, 0.7, S), LP(3000, 0.7, S)]), 0, 0.9);
        for (let i = 0, t = 1.25; i < 9; i++, t += 0.055 + r() * 0.03) {
          modes(x, t, 310 * r.f(0.8, 1.2), METAL, 0.35 * (1 - i * 0.07));
          thud(x, t, 74, 0.05, 0.8 * (1 - i * 0.07));
        }
        const z = filt(ruz(s, r), [LP(260, 0.7, S)]);
        by(z, t => (t < 1.3 ? 0 : 2.6 * up(t - 1.3, 1.6)) * (0.8 + 0.2 * sin(TAU * (3 * t + 0.6 * t * t))));
        mix(x, z);
        for (let t = 2, g = 0.62; t < s - 0.15; t += g, g *= 0.8)
          for (const q of [0, 0.11 * g + 0.04]) {
            modes(x, t + q, 430, [[1, 0.5, 0.05], [1.8, 0.4, 0.03], [3.1, 0.3, 0.02]], 0.5); // prettier-ignore
            thud(x, t + q, 68, 0.05, 0.7);
          }
        return ven(
          by(x, t => up(s - t, 1)),
          0.2,
          2.4,
          1500,
          0.9
        );
      },
      1
    ],
    lod: [
      2,
      -17,
      (r, v) => {
        const s = v ? 1.5 : 2.9,
          x = houk(
            s,
            v
              ? [
                  [220, 1],
                  [293.7, 0.6]
                ]
              : [
                  [73.4, 1],
                  [110, 0.85],
                  [146.8, 0.4]
                ],
            r,
            { a: v ? 0.04 : 0.16, z: 0.35, gl: 90, br: 0.85, air: 0.35 }
          );
        return room(filt(x, [LP(v ? 1900 : 1100, 0.7, S)]), S, { rt: 3.4, mix: 0.3, size: 3, damp: 1000, tail: 1.6, pre: 0.09, fade: 0.6 });
      },
      1
    ],
    // vrtulník přelétne, letadlo přebzučí
    vrtule: [
      2,
      -19,
      (r, v) => {
        const s = 3.4,
          a = (t: number) => 0.12 + bell(t, s * 0.48, 0.75),
          x = v
            ? rub(s, r, t => 74 - 9 * up(Math.max(0, t - 1.2), 0.9), a, [[150, 3, 1], [310, 4, 0.8], [640, 4, 0.5], [1300, 4, 0.22]], 0.05) // prettier-ignore
            : by(filt(ns(s, r), [LP(620, 0.8, S), HP(45, 0.7, S)]), t => a(t) * (0.12 + E(-((t * 10.4) % 1) * 7) * 1.5));
        if (!v)
          mix(
            x,
            gen(s, t => a(t) * 0.035 * sin(TAU * (1460 * t - 70 * t * t * 0.3)))
          );
        return ven(
          by(x, t => up(t, 0.5) * up(s - t, 0.7)),
          0.16,
          1.8,
          1200,
          0.5
        );
      },
      3
    ],
    // zvonek na dvě misky, mezi kterými běhá palička
    telefon: [
      2,
      -19,
      (r, v) => {
        const o = N(v ? 1.7 : 1.35),
          cr = (at: number, d: number) => {
            for (let i = 0; i * 0.0245 < d; i++) {
              const t = at + i * 0.0245 + r() * 0.001,
                f = i % 2 ? 1174.7 : 1396.9;
              modes(o, t, f, [[1, 1, 0.16], [2.02, 0.5, 0.09], [2.74, 0.45, 0.07], [4.1, 0.3, 0.04], [5.6, 0.2, 0.025]], 0.35 * r.f(0.8, 1)); // prettier-ignore
              clack(o, t, r, 2200, 0.12);
            }
          };
        cr(0, v ? 0.45 : 0.85);
        if (v) cr(0.65, 0.45);
        return dil(o, 0.16, 0.6);
      },
      3
    ],
    psaci: [
      3,
      -24,
      (r, v) => {
        const o = N(1.15);
        for (let i = 0, t = 0.01; i < (v === 2 ? 4 : 7); i++, t += r.pick([0.085, 0.11, 0.135, 0.2])) {
          clack(o, t, r, 1500 * r.f(0.92, 1.1), 0.9 * r.f(0.7, 1));
          thud(o, t + 0.004, 190, 0.014, 0.7);
          clack(o, t + 0.045, r, 900, 0.22);
        }
        if (v === 2) {
          modes(o, 0.62, 2349, [[1, 0.6, 0.18], [2.7, 0.3, 0.09]], 0.7); // prettier-ignore
          mix(o, rub(0.4, r, t => 60 + 40 * t, t => up(0.4 - t, 0.05), [[1300, 4, 1], [2600, 5, 0.6]]), 0.72 * S, 0.45); // prettier-ignore
          thud(o, 1.1, 130, 0.025, 0.9);
        }
        return dil(o, 0.1, 0.35);
      },
      2
    ],
    razitko: [
      3,
      -20,
      r => {
        const o = N(0.5);
        sum(o, 0, 0.09, r, [BP(1500, 0.8, S)], t => bell(t, 0.05, 0.02), 0.5);
        thud(o, 0.13, r.f(88, 104), 0.045, 1.4);
        modes(o, 0.13, r.f(240, 290), WOOD, 0.9);
        sum(o, 0.13, 0.08, r, [LP(2600, 0.7, S)], t => E(-t / 0.009), 0.9);
        grit(o, 0.24, 0.12, 10, r, [1800, 5200], [0.0006, 0.002], 0.25);
        return dil(o, 0.12, 0.35);
      },
      3
    ],
    // velký zvon: hluboký brum, moll tercie, úder
    zvon: [
      3,
      -17,
      (r, v) => {
        const f = [220, 293.7, 174.6][v],
          o = st(3.8);
        for (const c of [0, 1])
          for (const [q, a, d] of [
            [0.5, 0.26, 2.4],
            [1, 0.8, 1.6],
            [1.19, 0.6, 1.3],
            [1.5, 0.35, 0.9],
            [2, 1.2, 0.8],
            [2.52, 0.45, 0.5],
            [3.01, 0.5, 0.4],
            [4.1, 0.28, 0.25],
            [5.4, 0.2, 0.16],
            [6.8, 0.14, 0.1]
          ])
            // prettier-ignore
            ring(o[c], 0, (TAU * f * q * cents((c ? 2 : -2) * q)) / S, a, c * q, 0.0016 * S, d * S, 5);
        const k = by(filt(ns(0.06, r), [BP(1700, 0.8, S)]), t => E(-t / 0.006));
        for (const x of o) by(mix(x, k, 0, 0.8), t => up(3.8 - t, 1.6));
        return o.map((x, i) => room(x, S, { rt: 3, mix: 0.14, size: 2.7 + i * 0.2, damp: 1500, tail: 0.7, pre: 0.04, fade: 0.6 })[i]);
      },
      1
    ],
    // tahací harmonika: povzdech, dva akordy, kudrlinka
    harmonika: [
      3,
      -19,
      (r, v) => {
        const o = N(1.7),
          G = [
            [[0, 1.3, 50, 57, 62, 65]],
            [[0, 0.42, 57, 62, 65], [0.46, 0.9, 57, 61, 64, 67]],
            [[0, 0.13, 69], [0.14, 0.13, 74], [0.28, 0.26, 76], [0.56, 0.12, 74], [0.69, 0.85, 62, 65, 69]]
          ][v]; // prettier-ignore
        for (const [t, d, ...m] of G) for (const x of m) jazyk(o, t, d, x, 0.4 / Math.sqrt(m.length));
        sum(o, 0, 1.5, r, [BP(1100, 0.6, S)], t => 0.05 * up(1.4 - t, 0.3) * up(t, 0.06));
        by(o, t => 0.86 + 0.14 * sin(TAU * 5.4 * t));
        return dil(o, 0.16, 0.7);
      },
      3
    ],
    // kytara u ohně: rozložený akord, dvě hrábnutí, běh po base do akordu
    kytara: [
      3,
      -20,
      (r, v) => {
        const o = N(2.3),
          // [kdy, síla, dozvuk, rozestup strun, tóny…]
          G = [
            [[0, 1, 1.1, 0, 50], [0.19, 0.6, 0.9, 0, 57], [0.37, 0.66, 0.9, 0, 64], [0.56, 0.8, 0.9, 0, 65], [0.75, 0.6, 0.8, 0, 62], [1.12, 0.62, 0.75, 0.03, 50, 57, 60, 64]],
            [[0, 0.62, 0.5, 0.017, 43, 50, 58, 62, 65], [0.42, 0.3, 0.12, -0.009, 58, 62, 65], [0.62, 0.36, 0.3, 0.012, 50, 58, 62], [0.95, 0.62, 0.85, 0.02, 50, 57, 62, 64, 69]],
            [[0, 0.85, 0.5, 0, 58], [0.21, 0.8, 0.5, 0, 57], [0.42, 0.85, 0.5, 0, 53], [0.63, 0.9, 0.6, 0, 52], [0.78, 0.42, 0.4, 0, 61], [1.02, 0.6, 0.8, 0.026, 50, 57, 62, 65]]
          ][v]; // prettier-ignore
        for (const [t, k, d, roz, ...m] of G)
          m.forEach((x, i) =>
            strun(o, t + (roz < 0 ? m.length - 1 - i : i) * Math.abs(roz) + r() * 0.006, x, (k * r.f(0.88, 1.06)) / m.length ** 0.4, d, r)
          );
        by(o, t => up(2.3 - t, 0.5));
        return dil(o, 0.15, 0.7);
      },
      3
    ],
    // deska na rentgenu: jehla dosedne, praská to a zdálky hraje klavír s basou, chvíli a pryč
    deska: [
      3,
      -19,
      (r, v) => {
        const o = N(4.6),
          h = N(4.6),
          // houpavá doba: osmina je třetina a dvě třetiny
          D = 0.44,
          B = [
            [38, 41, 43, 45, 46, 45, 43, 40],
            [43, 46, 45, 41, 40, 43, 45, 49],
            [45, 43, 41, 40, 38, 40, 41, 43]
          ][v], // prettier-ignore
          // akordy se septimou a nónou, hrané po době
          A = [
            [[53, 57, 60, 64], [58, 62, 64, 67]],
            [[58, 62, 65, 69], [55, 61, 64, 70]],
            [[55, 60, 64, 67], [53, 57, 60, 64]]
          ][v], // prettier-ignore
          M = [
            [[1, 69], [1.67, 72], [2, 74], [3.67, 72], [4, 69], [5, 67], [5.67, 65], [6, 64]],
            [[0.67, 74], [1, 77], [2, 76], [2.67, 74], [3, 70], [4.67, 73], [5, 76], [6, 69]],
            [[1, 76], [1.67, 74], [2.67, 72], [3, 67], [4, 69], [4.67, 72], [5, 74], [6.67, 76]]
          ][v]; // prettier-ignore
        B.forEach((m, i) => strun(h, 0.5 + i * D + r() * 0.01, m, 0.9, 0.34, r));
        for (const [i, C] of A.entries()) for (const q of [0.67, 2]) for (const m of C) klapka(h, 0.5 + (i * 4 + q) * D + r() * 0.012, m, 0.17, 0.3);
        for (const [q, m] of M) klapka(h, 0.5 + q * D + r() * 0.012, m, 0.42, 0.5);
        // metličky na druhou a čtvrtou
        for (let i = 1; i < 8; i += 2) sum(h, 0.5 + i * D, 0.12, r, [BP(4200, 0.7, S)], t => 0.35 * E(-t / 0.04));
        // hraje to z žeber: úzké pásmo a deska je trochu vlnitá
        const u = by(filt(h, [HP(420, 0.8, S), LP(2600, 0.8, S)]), t => up(t - 0.42, 0.25) * up(4.5 - t, 1.1) * (0.9 + 0.1 * sin(TAU * 1.3 * t)));
        mix(o, u, 0, 1);
        // jehla
        clack(o, 0.06, r, 900, 0.5);
        sum(o, 0.06, 0.3, r, [BP(1500, 0.7, S)], t => 0.4 * E(-t / 0.07));
        // praskot, jednou za otáčku o něco hlasitější
        sum(o, 0.1, 4.4, r, [HP(2200, 0.7, S)], t => 0.022 * up(t, 0.2) * up(4.3 - t, 0.5));
        grit(o, 0.15, 4.2, 26, r, [1500, 6000], [0.0004, 0.0014], 0.32);
        for (let t = 0.4; t < 4.3; t += 0.77) grit(o, t, 0.05, 40, r, [900, 3000], [0.001, 0.003], 0.5);
        return dil(o, 0.13, 0.6);
      },
      2
    ],
    vrana: [
      3,
      -20,
      (r, v) => {
        const n = [2, 3, 1][v],
          o = N(0.36 * n + 0.25);
        for (let i = 0; i < n; i++) {
          const d = r.f(0.2, 0.28),
            f = r.f(420, 500);
          mix(
            o,
            voice(d, r, { f0: t => f * (0.86 + 0.3 * bell(t, d * 0.35, d * 0.3)), a: t => bell(t, d * 0.45, d * 0.22), F: [[() => 1150, 5, 1], [() => 1900, 6, 1.7], [() => 3100, 6, 1.4]], air: 0.7, rough: 0.75, rf: 74 }), // prettier-ignore
            (i * 0.36 + r() * 0.03) * S
          );
        }
        return ven(o, 0.16, 1.8, 2200, 0.7);
      },
      3
    ],
    vyti: [
      3,
      -20,
      (r, v) => {
        const o = N(3.1),
          howl = (at: number, s: number, f: number, k: number) =>
            mix(
              o,
              voice(s, r, { f0: t => f * (0.62 + 0.38 * (1 - E(-t / 0.22)) - 0.22 * up(Math.max(0, t - s * 0.72), s * 0.28)) * (1 + 0.008 * sin(TAU * 5.2 * t)), a: t => up(t, 0.18) * up(s - t, 0.5), F: [[() => 520, 3.5, 1], [() => 980, 5, 0.6], [() => 2400, 7, 0.08]], air: 0.1 }), // prettier-ignore
              at * S,
              k
            );
        howl(0, [2.4, 1.6, 2.2][v], [430, 520, 390][v], 1);
        if (v !== 1) howl(0.7, 2.1, [545, 0, 490][v], 0.4);
        return ven(o, 0.3, 3, 1700, 1.2);
      },
      3
    ],
    medved: [
      3,
      -16,
      (r, v) => {
        const s = [1.5, 0.9, 1.8][v],
          f = [92, 118, 76][v],
          x = voice(s, r, { f0: t => f * (0.8 + 0.45 * bell(t, s * 0.4, s * 0.25)), a: t => up(t, 0.09) * up(s - t, 0.4), F: [[t => 380 + 260 * bell(t, s * 0.4, s * 0.2), 3, 1], [() => 900, 4, 0.7], [() => 2100, 5, 0.28]], air: 0.5, rough: 0.85, rf: 31 }); // prettier-ignore
        return ven(drive(gain(1.6 / peak(x), x)[0], 1.5), 0.12, 1.2, 1500, 0.5);
      },
      3
    ],
    kocka: [
      3,
      -22,
      (r, v) => {
        const s = [0.75, 0.42, 0.95][v],
          f = r.f(520, 610),
          x = voice(s, r, { f0: t => f * (0.78 + 0.42 * bell(t, s * 0.38, s * 0.28)), a: t => up(t, 0.05) * up(s - t, 0.22), F: [[t => 700 + 650 * bell(t, s * 0.4, s * 0.2), 5, 1], [t => 2300 - 700 * bell(t, s * 0.6, s * 0.3), 5, 2.6], [() => 3700, 6, 2.4]], air: 0.12, rough: v === 1 ? 0.6 : 0, rf: 24 }); // prettier-ignore
        return dil(x, 0.12, 0.5);
      },
      3
    ],
    kohout: [
      2,
      -20,
      (r, v) => {
        const o = N(2.1),
          k = v ? 0.9 : 1;
        for (const [at, s, a, b] of [
          [0, 0.16, 560, 700],
          [0.2, 0.13, 760, 800],
          [0.37, 0.2, 820, 930],
          [0.62, 1.15, 980, 700]
        ])
          // prettier-ignore
          mix(
            o,
            voice(s, r, { f0: t => k * (a + (b - a) * (t / s) ** (s > 1 ? 2.2 : 1)) * (1 + 0.012 * sin(TAU * 13 * t)), a: t => up(t, 0.02) * up(s - t, s * 0.35), F: [[() => 1250, 4, 1], [() => 2350, 5, 2.4], [() => 3600, 6, 2.2]], air: 0.16, rough: 0.3, rf: 58 }), // prettier-ignore
            at * S
          );
        return ven(o, 0.2, 2, 2200, 0.8);
      },
      3
    ],
    potlesk: [
      2,
      -20,
      (r, v) => {
        const s = 2.6,
          o = N(s + 0.1);
        for (let i = 0; i < (v ? 420 : 130); i++) {
          const t = r() ** 0.9 * s,
            f = r.f(850, 1900),
            n = 900,
            a = (t * S) | 0,
            k = r.f(0.25, 1) * up(t, 0.25) * up(s - t, 1.1);
          let y = 0,
            z = 0;
          const w = (TAU * f) / S;
          for (let j = 0; j < n && a + j < o.length; j++) {
            y += (r() * 2 - 1 - y) * 0.7;
            z = y * 0.8 + 0.5 * sin(w * j);
            o[a + j] += k * z * E(-j / 150) * Math.min(1, j / 10);
          }
        }
        filt(o, [HP(500, 0.7, S)]);
        return room(o, S, { rt: 1.3, mix: 0.2, size: 2.2, damp: 2600, tail: 0.6, fade: 0.4 });
      },
      1
    ],
    mince: [
      3,
      -23,
      (r, v) => {
        const o = N(0.75);
        for (let i = 0, t = 0.005; i < [3, 5, 7][v]; i++, t += r.f(0.03, 0.12)) {
          const f = r.f(2900, 4600);
          modes(o, t, f, [[1, 0.7, 0.05], [1.52, 0.6, 0.06], [2.31, 0.5, 0.04], [3.2, 0.3, 0.025]], r.f(0.4, 1)); // prettier-ignore
          clack(o, t, r, 2600, 0.25);
        }
        return dil(o, 0.08, 0.25);
      },
      2
    ],
    karty: [
      3,
      -25,
      (r, v) => {
        const o = N(0.8);
        if (v < 2)
          for (let i = 0, t = 0.02, g = v ? 0.026 : 0.034; i < 22; i++, t += g * r.f(0.8, 1.2), g *= 0.975)
            sum(o, t, 0.02, r, [BP(2700 + i * 60, 1.1, S)], q => up(q, 0.001) * E(-q / 0.0035), 0.5 + 0.5 * sin((i / 22) * 3));
        for (let i = 0; i < (v < 2 ? 1 : 3); i++) {
          const t = v < 2 ? 0.6 : 0.02 + i * 0.21;
          mix(o, cloth(0.09, r, q => 2500 + 30000 * q, q => bell(q, 0.04, 0.018)), t * S, 1); // prettier-ignore
          thud(o, t + 0.075, 210, 0.012, 0.7);
          clack(o, t + 0.075, r, 1900, 0.35);
        }
        return dil(o, 0.08, 0.25);
      },
      2
    ],
    // jedna karta dopadne na stůl: šustne a plácne
    karta: [
      4,
      -24,
      (r, v) => {
        const o = N(0.24);
        mix(
          o,
          cloth(
            0.07,
            r,
            q => 2300 + 26000 * q,
            q => bell(q, 0.03, 0.015)
          ),
          0.004 * S,
          0.8
        );
        thud(o, 0.058, 190 + v * 14, 0.013, 0.8);
        clack(o, 0.058, r, 1700 + v * 160, 0.4);
        return dil(o, 0.08, 0.2);
      },
      2
    ],
    // zrcadlovka: zrcátko, lamely, natažení filmu
    foto: [
      2,
      -23,
      (r, v) => {
        const o = N(v ? 0.95 : 0.4);
        clack(o, 0.005, r, 1250, 0.9);
        thud(o, 0.005, 240, 0.016, 0.8);
        sum(o, 0.008, 0.06, r, [HP(2600, 0.7, S)], t => E(-t / 0.013), 0.5);
        clack(o, 0.058, r, 1700, 0.8);
        modes(o, 0.06, 3100, [[1, 0.4, 0.03], [1.6, 0.3, 0.02]], 0.4); // prettier-ignore
        if (v) {
          for (let i = 0; i < 13; i++) clack(o, 0.36 + i * 0.027 + r() * 0.004, r, 2300, 0.34);
          clack(o, 0.75, r, 1100, 0.7);
        }
        return dil(o, 0.07, 0.25);
      },
      2
    ],
    zapalka: [
      3,
      -24,
      r => {
        const s = 1.15,
          o = N(s),
          d = r.f(0.13, 0.2);
        mix(o, cloth(d, r, t => 3200 + 9000 * t, t => up(t, 0.02) * up(d - t, 0.02), 0.9), 0, 1.6); // prettier-ignore
        grit(o, 0, d, 60, r, [1800, 7800], [0.0004, 0.002], 0.8);
        const v = new SVF(S),
          z = ns(s, r);
        mix(
          o,
          gen(s, (t, i) => {
            const u = t - d;
            if (i % 24 === 0) v.set(700 + 4600 * E(-Math.max(0, u) / 0.12), 0.7);
            v.run(z[i]);
            return u < 0
              ? 0
              : (v.bp + v.hp * 0.15) *
                  (1 - E(-u / 0.012)) *
                  (1.5 * E(-u / 0.09) + 0.22 * E(-u / 0.5)) *
                  (0.85 + 0.15 * sin(t * 90 + 3 * sin(t * 31))) *
                  up(s - t, 0.2);
          })
        );
        grit(o, d + 0.1, 0.8, 16, r, [1500, 6000], [0.0005, 0.002], 0.3, x => 1 - x);
        return dil(o, 0.05, 0.25);
      },
      3
    ],
    // vzplanutí: nadechne se, bouchne a zapraská
    ohen: [
      3,
      -18,
      r => {
        const s = 1.7,
          z = ruz(s, r),
          v = new SVF(S),
          k = r.f(0.85, 1.15);
        const o = gen(s, (t, i) => {
          if (i % 24 === 0) v.set((160 + 1500 * bell(t, 0.17, 0.1) + 380 * E(-t / 0.7)) * k, 0.8);
          v.run(z[i]);
          return (
            (v.lp * 1.3 + v.bp * 0.5) *
            (bell(t, 0.17, 0.075) * 2.2 + 0.7 * up(t, 0.2) * E(-t / 0.6)) *
            (1 + 0.25 * sin(TAU * 11 * t + 4 * sin(t * 13))) *
            up(s - t, 0.4)
          );
        });
        thud(o, 0.12, 62, 0.09, 0.7);
        grit(o, 0.2, 1.3, 60, r, [700, 5200], [0.0006, 0.004], 0.55, x => (1 - x) ** 1.2);
        return room(o, S, { rt: 0.7, mix: 0.1, size: 1.5, damp: 2000, tail: 0.3 });
      },
      3
    ],
    splouch: [
      3,
      -20,
      r => {
        const s = 1,
          v = new SVF(S),
          z = ns(s, r),
          k = r.f(0.85, 1.15);
        const o = gen(s, (t, i) => {
          if (i % 24 === 0) v.set((600 + 2600 * bell(t, 0.05, 0.05) + 1500 * E(-t / 0.3)) * k, 0.7);
          v.run(z[i]);
          return v.bp * (bell(t, 0.045, 0.028) * 1.6 + 0.6 * up(t, 0.08) * E(-t / 0.2));
        });
        for (let i = 0; i < 16; i++) {
          const f = r.f(380, 1300),
            d = r.f(0.012, 0.035);
          let p = 0;
          mix(o, gen(d * 5, t => ((p += (TAU * f * (1 + t * 7)) / S), sin(p) * E(-t / d) * up(t, 0.002))), (0.06 + r() ** 1.5 * 0.7) * S, r.f(0.1, 0.4)); // prettier-ignore
        }
        thud(o, 0.02, 95, 0.04, 0.9);
        return room(o, S, { rt: 0.8, mix: 0.12, size: 1.6, tail: 0.35 });
      },
      3
    ],
    vytah: [
      2,
      -21,
      (r, v) => {
        const s = 2.6,
          o = N(s),
          a = (t: number) => up(Math.max(0, t - 0.12), 0.35) * up(Math.max(0, s - 0.45 - t), 0.25);
        clack(o, 0.01, r, 620, 1);
        thud(o, 0.012, 92, 0.05, 1.2);
        mix(o, gen(s, t => a(t) * (sin(TAU * 100 * t) + 0.6 * sin(TAU * 200 * t + 1) + 0.35 * sin(TAU * (v ? 300 : 400) * t) + 0.2 * sin(TAU * 47 * t)) * 0.16)); // prettier-ignore
        sum(o, 0, s, r, [LP(700, 0.7, S)], t => a(t) * 0.3);
        for (let t = 0.5; t < s - 0.7; t += r.f(0.28, 0.4)) clack(o, t, r, 480, 0.3);
        thud(o, s - 0.42, 84, 0.06, 1.3);
        clack(o, s - 0.41, r, 560, 1);
        for (let i = 0; i < 5; i++) modes(o, s - 0.3 + i * 0.045, 520 * r.f(0.9, 1.1), METAL, 0.16);
        return room(o, S, { rt: 1.1, mix: 0.16, size: 1.8, damp: 1700, tail: 0.6 });
      },
      3
    ],
    pojistky: [
      3,
      -19,
      (r, v) => {
        const o = N(0.95);
        clack(o, 0.004, r, 780, 1);
        thud(o, 0.004, 150, 0.022, 0.9);
        const d = [0.22, 0.34, 0.12][v],
          b = by(ns(d, r), t => (sin(TAU * 100 * t) > 0.25 ? 1 : 0.1) * up(d - t, 0.04));
        mix(o, filt(b, [BP(2600, 0.7, S), HP(500, 0.7, S)]), 0.05 * S, 1.3);
        mix(
          o,
          gen(d, t => (((t * 100) % 1) - 0.5) * 0.35 * up(d - t, 0.03)),
          0.05 * S
        );
        grit(o, 0.05, d + 0.12, 34, r, [2400, 9000], [0.0004, 0.002], 1);
        if (v !== 1) {
          sum(o, d + 0.06, 0.1, r, [LP(3500, 0.7, S)], t => E(-t / 0.008), 1.5);
          thud(o, d + 0.06, 120, 0.03, 1.2);
        }
        clack(o, d + 0.22, r, 640, 0.6);
        return dil(o, 0.12, 0.4);
      },
      2
    ],
    // šperhák: opatrné škrábání a stavítka
    paceni: [
      3,
      -27,
      r => {
        const o = N(0.95);
        for (let i = 0, t = 0.02; i < 6; i++, t += r.f(0.09, 0.2)) {
          const d = r.f(0.03, 0.07);
          mix(o, rub(d, r, q => 240 + 1500 * q, q => bell(q, d / 2, d / 4), [[2700, 9, 1], [4300, 11, 0.7], [6100, 10, 0.3]]), t * S, 0.35); // prettier-ignore
          clack(o, t + d, r, r.f(2300, 3300), r.f(0.3, 0.8));
        }
        modes(o, 0.86, 1500, [[1, 0.5, 0.02], [2.3, 0.3, 0.012]], 0.7); // prettier-ignore
        return dil(o, 0.07, 0.25);
      },
      2
    ],
    pila: [
      3,
      -21,
      r => {
        const n = 3,
          o = N(1.25),
          k = r.f(0.92, 1.1);
        for (let i = 0; i < n; i++) {
          const d = 0.3,
            x = by(ns(d, r), t => bell(t, d * 0.5, d * 0.22) * (0.35 + 0.65 * Math.abs(sin(Math.PI * (i % 2 ? 105 : 125) * k * t))));
          mix(o, filt(x, [BP((i % 2 ? 1700 : 2300) * k, 0.9, S), HP(500, 0.7, S)]), (0.01 + i * 0.37) * S, i % 2 ? 0.75 : 1);
          mix(
            o,
            gen(d, t => bell(t, d * 0.5, d * 0.2) * sin(TAU * 215 * k * t + 2 * sin(TAU * 60 * t)) * 0.045),
            (0.01 + i * 0.37) * S
          );
        }
        grit(o, 0.1, 1, 26, r, [900, 3600], [0.0006, 0.002], 0.25);
        return dil(o, 0.09, 0.35);
      },
      3
    ],
    svar: [
      3,
      -21,
      r => {
        const s = r.f(0.9, 1.3),
          o = by(ns(s, r), t => (0.3 + 0.7 * Math.abs(sin(TAU * 50 * t)) ** 3) * (0.75 + 0.25 * sin(t * 47 + 2 * sin(t * 13))));
        filt(o, [HP(1300, 0.7, S), PK(4200, 0.8, 5, S)]);
        mix(
          o,
          gen(s, t => sin(TAU * 100 * t) * 0.045 + sin(TAU * 200 * t + 1) * 0.035)
        );
        grit(o, 0, s, 130, r, [1600, 9500], [0.0003, 0.002], 1.3, () => 0.9);
        by(o, t => up(t, 0.008) * (t > s - 0.12 ? E(-(t - s + 0.12) / 0.03) : 1));
        return dil(o, 0.08, 0.4);
      },
      2
    ],
    skrip: [
      3,
      -22,
      (r, v) => {
        const s = [0.9, 1.3, 0.6][v],
          b = [1, 0.7, 1.5][v];
        return room(
          rub(s, r, t => (170 + 210 * sin((Math.PI * t) / s) + 26 * sin(t * 37)) * b, t => sin((Math.PI * t) / s) ** 0.8, [[820 * b, 22, 0.5], [1650 * b, 26, 1], [2480 * b, 24, 0.7], [3900 * b, 18, 0.3]], 0.08), // prettier-ignore
          S,
          { rt: 1.1, mix: 0.18, size: 1.8, damp: 2600, tail: 0.6 }
        );
      },
      3
    ],
    kapky: [
      3,
      -27,
      (r, v) => {
        const o = N(1.5);
        for (let i = 0; i < 4 + v; i++) {
          const f = r.f(700, 1500),
            d = r.f(0.01, 0.022);
          let p = 0;
          mix(o, gen(d * 6, t => ((p += (TAU * f * (1 + 10 * t)) / S), sin(p) * E(-t / d) * up(t, 0.001))), (0.02 + r() * 1.25) * S, r.f(0.4, 1)); // prettier-ignore
        }
        return room(o, S, { rt: 1.8, mix: 0.3, size: 2, damp: 3400, tail: 1.1, dry: 0.7 });
      },
      3
    ],
    // nádražní znělka na tři tóny: motiv hry z plechového tlampače
    gong: [
      2,
      -20,
      (r, v) => {
        const o = st(2.9);
        [
          [69, 76, 74],
          [74, 69, 76]
        ][v].forEach((m, i) => {
          for (const [q, a, d] of [[1, 1, 0.9], [2, 0.22, 0.4], [4, 0.3, 0.3], [9.2, 0.05, 0.05]]) for (const c of [0, 1]) ring(o[c], (i * 0.52 * S) | 0, (TAU * mtof(m) * q * cents(c ? 2 : -2)) / S, a * 0.5, 0, 0.002 * S, d * S); // prettier-ignore
        });
        sum(o[0], 0, 2.9, r, [BP(1500, 0.5, S)], t => 0.012 * up(t, 0.02) * up(2.9 - t, 0.5));
        const x = mix(o[0], o[1]);
        filt(x, [HP(380, 0.8, S), PK(1500, 0.8, 4, S), LP(3600, 0.8, S)]);
        return room(
          by(drive(x, 1.1), t => up(2.9 - t, 0.8)),
          S,
          { rt: 2.6, mix: 0.26, size: 2.9, damp: 2000, tail: 1.2, pre: 0.04, fade: 0.5 }
        );
      },
      1
    ],
    pipnuti: [
      3,
      -24,
      (_r, v) => {
        const o = N(0.36),
          b = (at: number, d: number, f: number) => mix(o, gen(d, t => (sin(TAU * f * t) + 0.33 * sin(3 * TAU * f * t) + 0.15 * sin(5 * TAU * f * t)) * up(t, 0.002) * up(d - t, 0.004)), at * S, 0.7); // prettier-ignore
        if (v === 0) b(0, 0.09, 1174.7);
        else if (v === 1) [0, 0.11].forEach(t => b(t, 0.06, 1318.5));
        else (b(0, 0.08, 880), b(0.09, 0.16, 587.3));
        return dil(filt(o, [HP(500, 0.7, S), LP(5000, 0.7, S)]), 0.05, 0.2);
      },
      3
    ],
    // start rakety: zážeh, burácení, které praská a chvěje se, a nakonec odchází do výšky
    start: [
      1,
      -11.5,
      r => {
        const s = 11.5,
          z = ruz(s, r),
          y = ns(s, r),
          lo = new SVF(S),
          hi = new SVF(S);
        let g = 0,
          v = 1;
        const x = gen(s, (t, i) => {
          if (i % 64 === 0) {
            const nab = up(t, 0.9),
              pryc = Math.max(0, (t - 4.4) / 7);
            lo.set(65 + 300 * nab * (1 - 0.72 * pryc), 0.75);
            hi.set(300 + 2100 * nab * (1 - pryc) ** 2.2, 0.6);
            g = up(t, 0.03) * (0.4 + 0.6 * nab) * (t > 4.4 ? E(-(t - 4.4) / 2.6) : 1);
            // výkon se nepravidelně chvěje, jako by šel skrz hrudník
            v = 0.78 + 0.22 * sin(TAU * 11 * t + 2.4 * sin(TAU * 1.7 * t)) * sin(TAU * 2.3 * t);
          }
          lo.run(z[i]);
          hi.run(y[i]);
          return (lo.lp * 3.1 + hi.bp * 0.42) * g * v;
        });
        thud(x, 0.02, 44, 0.5, 1.6);
        grit(x, 0.5, 6.5, 1500, r, [260, 3400], [0.0015, 0.009], 0.85, u => (1 - u) ** 1.4);
        drive(x, 1.5);
        return room(
          by(x, t => up(s - t, 1.6)),
          S,
          { rt: 3.2, mix: 0.24, size: 3, damp: 700, tail: 0.6, pre: 0.05, fade: 0.6 }
        );
      },
      1
    ],
    // vodní dělo: tlak bouchne a proud dorazí na zeď
    delo: [
      3,
      -14,
      r => {
        const s = 1.6,
          v = new SVF(S),
          z = ns(s, r),
          k = r.f(0.9, 1.12);
        const o = gen(s, (t, i) => {
          if (i % 24 === 0) v.set((700 + 2300 * up(t, 0.09) * E(-t / 0.9) + 260 * sin(t * 61)) * k, 0.6);
          v.run(z[i]);
          return (v.bp + v.lp * 0.6) * up(t, 0.03) * (t > 1 ? E(-(t - 1) / 0.17) : 1) * (0.85 + 0.15 * sin(TAU * 23 * t));
        });
        thud(o, 0.004, 58, 0.09, 2);
        sum(o, 0.16, 1.2, r, [HP(2600, 0.7, S), LP(9000, 0.7, S)], t => up(t, 0.1) * E(-t / 0.5), 0.5);
        grit(o, 0.3, 1.2, 60, r, [500, 2600], [0.002, 0.008], 0.5, x => 1 - x * 0.6);
        return ven(drive(o, 1.2), 0.12, 1.2, 2200, 0.4);
      },
      3
    ]
  };
  return DEF;
}

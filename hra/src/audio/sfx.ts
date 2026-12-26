// Efekty: krátké fyzikální modely (módy těles, drcení, třecí vrzání, hlasivky), hlasitost srovnaná výpočtem.
import type { Rng } from '../core/rng';
import { type Arr, D as K, type Dsp } from './dsp';
import { type Dilna, type Efekty, efektyKit } from './efekty';
import { dalsiKit } from './dalsi';
import { krokyKit } from './kroky';
import { nocniKit } from './nocni';
import { majakyKit } from './majaky';
export type Fx = { n: number; make: (r: Rng, v?: number) => { sr: number; c: Arr[] } };
/** Uzavřená funkce, běží i ve vedlejším vlákně: zvenku smí jen to, co dostane v `K`; `dal` = další sady efektů. */
export function sfxKit(
  { arr, BP, cents, db, drive, edges, filt, gain, HP, loud, LP, mix, mtof, nodc, peak, pink, PK, ring, rms, room, SVF, TAU, white }: Dsp,
  ...dal: ((h: Dilna) => Efekty)[]
) {
  const S = 48000,
    E = Math.exp,
    sin = Math.sin;
  type St = [Arr, Arr];
  const N = (s: number) => arr(s, S),
    ns = (s: number, r: Rng) => white((s * S) | 0, r),
    by = (x: Arr, f: (t: number) => number) => {
      for (let i = 0; i < x.length; i++) x[i] *= f(i / S);
      return x;
    },
    gen = (s: number, f: (t: number, i: number) => number) => {
      const o = N(s);
      for (let i = 0; i < o.length; i++) o[i] = f(i / S, i);
      return o;
    };
  const up = (t: number, a: number) => (t < a ? t / a : 1),
    bell = (t: number, c: number, w: number) => E(-0.5 * ((t - c) / w) ** 2);
  /** Úder do tělesa: součet doznívajících módů [poměr, síla, dozvuk]. */
  const modes = (o: Arr, at: number, f0: number, M: number[][], k = 1) => {
    for (const [q, v, d] of M) ring(o, (at * S) | 0, (TAU * f0 * q) / S, k * v, 0, 0, d * S);
    return o;
  };
  /** Drcení: spousta mikroprasklin, hustota podle `den`. */
  const grit = (
    o: Arr,
    at: number,
    len: number,
    count: number,
    r: Rng,
    f: [number, number],
    d: [number, number],
    k = 1,
    den = (x: number) => sin(Math.PI * x)
  ) => {
    for (let i = 0; i < count; i++) {
      let x = r();
      for (let j = 0; j < 6 && r() > den(x); j++) x = r();
      const a = ((at + x * len) * S) | 0,
        fr = f[0] * (f[1] / f[0]) ** r(),
        dc = r.f(d[0], d[1]),
        v = k * (r() ** 3 * 0.9 + 0.1),
        w = (TAU * fr) / S,
        p = r() * TAU,
        n = (dc * S * 6) | 0;
      let z = 0;
      for (let j = 0; j < n && a + j < o.length; j++) {
        z += (r() * 2 - 1 - z) * 0.6;
        o[a + j] += v * E(-j / S / dc) * (sin(w * j + p) * 0.6 + z * 0.8) * Math.min(1, j / 12);
      }
    }
    return o;
  };
  /** Tření: pulzy, které budí rezonance. */
  const rub = (s: number, r: Rng, f: (t: number) => number, a: (t: number) => number, R: [number, number, number][], jit = 0.25) => {
    const x = N(s);
    let p = 0,
      nx = 1;
    for (let i = 0; i < x.length; i++) {
      p += f(i / S) / S;
      if (p >= nx) {
        p -= nx;
        nx = 1 + r.f(-jit, jit);
        x[i] = a(i / S) * r.f(0.55, 1);
      }
    }
    const o = N(s);
    for (const [q, w, g] of R) {
      const y = filt(x.slice() as Arr, [BP(q, w, S)]);
      mix(o, y, 0, g * w);
    }
    return gain(1 / peak(o), o)[0];
  };
  /** Hlas: hlasivky a dech přes formanty. */
  const voice = (
    s: number,
    r: Rng,
    o: { f0: (t: number) => number; a: (t: number) => number; F: [(t: number) => number, number, number][]; air: number; rough?: number; rf?: number }
  ) => {
    const n = (s * S) | 0,
      out = new Float32Array(n),
      v = o.F.map(() => new SVF(S));
    let p = 0,
      l = 0,
      j = 1;
    for (let i = 0; i < n; i++) {
      const t = i / S,
        f = o.f0(t) * j;
      p += f / S;
      if (p >= 1) {
        p -= 1;
        j = 1 + r.f(-0.02, 0.02);
      }
      const g = (p < 0.6 ? sin((Math.PI * p) / 0.6) ** 2 : 0) - 0.3,
        rg = o.rough ? 1 - o.rough * (0.5 + 0.5 * sin(TAU * (o.rf || 28) * t + 2 * sin(17 * t))) : 1;
      l += (r() * 2 - 1 - l) * 0.75;
      const x = (g + l * o.air) * o.a(t) * rg;
      let y = 0;
      o.F.forEach(([c, q, k], m) => {
        if (i % 24 === 0) v[m].set(c(t), q);
        v[m].run(x);
        y += v[m].bp * k;
      });
      out[i] = y;
    }
    return out;
  };
  /** Tón se šesti harmonickými, které rozkvétají a hasnou různě rychle. */
  const tone = (o: St, at: number, m: number, v: number, q: { a: number; d: number; b: number; bd?: number; det?: number }) => {
    const f = mtof(m);
    for (const c of [0, 1])
      for (let h = 1; h <= 7; h++) {
        const F = f * h * cents((c ? 1 : -1) * (q.det ?? 2.5));
        if (F > 9000) break;
        ring(
          o[c],
          (at * S) | 0,
          (TAU * F) / S,
          (v * q.b ** (h - 1)) / h ** 0.5,
          h * c * 0.7,
          q.a * (1 + (h - 1) * 0.25) * S,
          (q.d / (1 + (h - 1) * (q.bd ?? 0.5))) * S
        );
      }
    return o;
  };
  const st = (s: number): St => [N(s), N(s)];
  const add = (a: St, b: Arr[], at = 0, k = 1) => {
    mix(a[0], b[0], at * S, k);
    mix(a[1], b[1] || b[0], at * S, k);
    return a;
  };
  const METAL = [
    [1, 1, 0.16],
    [1.59, 0.7, 0.12],
    [2.14, 0.55, 0.1],
    [2.92, 0.5, 0.075],
    [3.76, 0.35, 0.055],
    [4.61, 0.3, 0.04],
    [5.9, 0.2, 0.03],
    [7.3, 0.14, 0.02]
  ];
  const WOOD = [
    [1, 1, 0.03],
    [1.72, 0.5, 0.02],
    [2.6, 0.32, 0.014],
    [4.1, 0.2, 0.009]
  ];
  const thud = (o: Arr, at: number, f: number, d: number, k: number) =>
    mix(
      o,
      gen(d * 6, t => sin(TAU * (f * t + f * 0.6 * 0.02 * (1 - E(-t / 0.02)))) * (1 - E(-t / 0.0015)) * E(-t / d)),
      at * S,
      k
    );
  /** Výstřel: rána, tělo, ozvěna mezi paneláky. */
  const shotgun = (
    r: Rng,
    o: { crack: number; body: number; low: number; lf: number; ld: number; echo: number; rt: number; len: number; top: number }
  ) => {
    const x = N(0.5),
      a = by(filt(ns(0.5, r), [HP(900, 0.7, S), LP(o.top, 0.7, S)]), t => o.crack * (E(-t / 0.0016) + 0.28 * E(-t / 0.016))),
      b = by(filt(ns(0.5, r), [LP(1700, 0.8, S), HP(160, 0.7, S)]), t => o.body * (E(-t / 0.012) * 1.2 + 1.5 * E(-t / 0.07)));
    let p = 0;
    const c = gen(0.5, t => {
      p += (TAU * (o.lf + o.lf * 1.9 * E(-t / 0.016))) / S;
      return o.low * 0.75 * sin(p) * E(-t / o.ld);
    });
    mix(x, a);
    mix(x, b);
    mix(x, c);
    drive(x, 1.7);
    const e = filt(x.slice() as Arr, [LP(1500, 0.6, S), HP(120, 0.7, S)]),
      w = N(0.95);
    for (const [t, g] of [
      [0.17, 0.7],
      [0.29, 0.5],
      [0.43, 0.32]
    ])
      mix(w, e, (t + r.f(-0.03, 0.03)) * S, g);
    mix(w, x);
    const q = room(w, S, { rt: o.rt, mix: o.echo, size: 2.7, damp: 1500, tail: o.len, pre: 0.02, dry: 1 });
    return q;
  };
  const cloth = (s: number, r: Rng, f: (t: number) => number, a: (t: number) => number, q = 1.1) => {
    const x = ns(s, r),
      v = new SVF(S),
      o = N(s);
    let w = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / S;
      w += (r() - 0.5 - w) * 0.004;
      if (i % 16 === 0) v.set(Math.max(180, f(t) * (1 + w * 6)), q);
      v.run(x[i]);
      o[i] = v.bp * a(t) * (0.55 + Math.abs(w) * 22);
    }
    return o;
  };
  const clack = (o: Arr, at: number, r: Rng, f: number, k: number) => {
    modes(
      o,
      at,
      f * r.f(0.96, 1.04),
      [
        [1, 0.7, 0.012],
        [1.63, 0.6, 0.009],
        [2.71, 0.5, 0.006],
        [4.3, 0.35, 0.004]
      ],
      k
    );
    mix(
      o,
      by(filt(ns(0.02, r), [HP(1500, 0.7, S)]), t => E(-t / 0.0025)),
      at * S,
      k * 0.5
    );
    return o;
  };

  type D = Efekty;
  // jméno: [variant, hlasitost dB, výroba]
  const DEF: D = {
    // ——— ovládání: jedna tichá rodina, bakelit, relé, papír a smalt ———
    click: [
      5,
      -31,
      r => {
        const o = N(0.16),
          k = r.f(0.94, 1.07);
        modes(o, 0.001, 520 * k, [[1, 0.9, 0.011], [2.3, 0.5, 0.007], [3.7, 0.34, 0.004]], 0.9); // prettier-ignore
        thud(o, 0.001, 210 * k, 0.012, 0.6);
        clack(o, 0.0015, r, 2300 * k, 0.12);
        return room(filt(o, [LP(5200, 0.6, S)]), S, { rt: 0.14, mix: 0.06, size: 0.4, tail: 0.08 });
      }
    ],
    open: [
      3,
      -29,
      r => {
        const o = N(0.32);
        mix(
          o,
          cloth(
            0.2,
            r,
            t => 700 + 9000 * t,
            t => bell(t, 0.09, 0.045)
          ),
          0,
          1.3
        );
        clack(o, 0.16, r, 520, 0.4);
        thud(o, 0.16, 170, 0.025, 0.5);
        return room(o, S, { rt: 0.25, mix: 0.16, size: 0.5, tail: 0.2 });
      }
    ],
    close: [
      3,
      -30,
      r => {
        const o = N(0.32);
        mix(
          o,
          cloth(
            0.18,
            r,
            t => 2300 - 9000 * t,
            t => bell(t, 0.06, 0.04)
          ),
          0,
          1.1
        );
        clack(o, 0.13, r, 400, 0.5);
        thud(o, 0.13, 128, 0.035, 0.8);
        return room(o, S, { rt: 0.25, mix: 0.16, size: 0.5, tail: 0.2 });
      }
    ],
    // list papíru: krátké zašustění, žádné skřípání
    paper: [
      5,
      -31,
      r => {
        const o = N(0.3),
          k = r.f(0.88, 1.14),
          m = r.f(0.05, 0.08);
        mix(
          o,
          cloth(
            0.26,
            r,
            t => (1800 + 1400 * sin(t * 17)) * k,
            t => bell(t, m, 0.035) + 0.45 * bell(t, m + 0.09, 0.03),
            0.7
          )
        );
        grit(o, 0.01, 0.2, 14, r, [1500, 4200], [0.0006, 0.002], 0.3, x => bell(x, m, 0.06));
        return room(filt(o, [LP(6200, 0.6, S), HP(500, 0.7, S)]), S, { rt: 0.16, mix: 0.06, size: 0.35, tail: 0.08 });
      }
    ],
    clank: [
      5,
      -21,
      r => {
        const o = N(0.7),
          f = r.f(380, 560);
        modes(
          o,
          0.001,
          f,
          METAL.map(([a, b, c]) => [a * r.f(0.985, 1.015), b * r.f(0.6, 1.1), c])
        );
        modes(
          o,
          r.f(0.06, 0.1),
          f * 1.02,
          METAL.map(([a, b, c]) => [a, b * 0.4, c * 0.7])
        );
        mix(
          o,
          by(filt(ns(0.03, r), [HP(1800, 0.7, S)]), t => E(-t / 0.002)),
          0,
          0.7
        );
        filt(o, [PK(3200, 1, -4, S)]);
        return room(o, S, { rt: 0.7, mix: 0.2, size: 0.9, tail: 0.5, fade: 0.25 });
      }
    ],
    step_snow: [
      8,
      -27,
      r => {
        const o = N(0.4),
          v = r.f(0.85, 1.15);
        grit(o, 0, 0.13 * v, 80, r, [800, 4200], [0.0008, 0.005], 1, x => (1 - x) ** 0.6 * Math.min(1, x * 9));
        grit(o, 0.12 * v, 0.15, 52, r, [1300, 5200], [0.0008, 0.004], 0.75);
        mix(
          o,
          rub(
            0.22,
            r,
            t => 210 + 420 * t,
            t => bell(t, 0.1, 0.045),
            [
              [1150 * v, 9, 0.05],
              [1850 * v, 9, 0.035]
            ],
            0.3
          ),
          0.02 * S,
          0.3
        );
        thud(o, 0.003, 96, 0.02, 0.16);
        filt(o, [LP(6800, 0.6, S), PK(2900, 0.9, -3, S)]);
        return room(o, S, { rt: 0.12, mix: 0.04, size: 0.4, tail: 0.05 });
      }
    ],
    step_floor: [
      8,
      -27,
      r => {
        const o = N(0.2),
          k = r.f(0.9, 1.12);
        thud(o, 0.001, 128 * k, 0.018, 0.5);
        clack(o, 0.002, r, 620 * k, 0.4);
        grit(o, 0.01, 0.1, 16, r, [1800, 5600], [0.0005, 0.002], 0.3);
        mix(
          o,
          by(filt(ns(0.06, r), [LP(900, 0.7, S)]), t => E(-t / 0.009)),
          0,
          0.5
        );
        return room(o, S, { rt: 0.75, mix: 0.17, size: 1.1, damp: 2600, tail: 0.55 });
      }
    ],
    door: [
      3,
      -20,
      r => {
        const o = N(1.25),
          b = r.f(0.9, 1.15);
        clack(o, 0.005, r, 900, 0.45);
        clack(o, 0.07, r, 620, 0.35);
        mix(
          o,
          rub(
            0.62,
            r,
            t => (74 + 95 * sin(t * 4.6) ** 2 + 30 * sin(t * 13)) * b,
            t => bell(t, 0.3, 0.14) * 0.9,
            [
              [430 * b, 10, 0.06],
              [910 * b, 14, 0.07],
              [1480 * b, 12, 0.04],
              [2350, 10, 0.02]
            ],
            0.2
          ),
          0.12 * S,
          0.9
        );
        thud(o, 0.84, 72, 0.07, 1.5);
        thud(o, 0.84, 141, 0.04, 0.7);
        modes(o, 0.84, 230, METAL, 0.25);
        mix(
          o,
          by(filt(ns(0.2, r), [LP(1400, 0.7, S)]), t => E(-t / 0.022)),
          0.84 * S,
          0.9
        );
        return room(o, S, { rt: 1.1, mix: 0.2, size: 1.4, damp: 2200, tail: 0.9 });
      }
    ],
    // klouby prstů na bytových dveřích, třikrát; schodiště to vrátí
    klepani: [
      3,
      -19,
      r => {
        const o = N(1.1),
          f = r.f(0.92, 1.08);
        for (const [t, k] of [
          [0, 0.8],
          [0.21, 0.9],
          [0.4, 1]
        ]) {
          const a = t + r.f(0, 0.012);
          thud(o, a, 118 * f, 0.03, 1.1 * k);
          thud(o, a, 236 * f, 0.018, 0.6 * k);
          clack(o, a, r, 520 * f, 0.5 * k);
        }
        return room(o, S, { rt: 1.2, mix: 0.24, size: 1.4, damp: 2300, tail: 0.9, fade: 0.3 });
      }
    ],
    locked: [
      3,
      -21,
      r => {
        const o = N(0.55);
        for (const t of [0, 0.085, 0.21, 0.285]) {
          clack(o, t + r.f(0, 0.012), r, r.f(640, 780), 0.55);
          thud(o, t + 0.004, 165, 0.016, 0.8);
          modes(o, t, 310, METAL.slice(0, 5), 0.09);
        }
        return room(o, S, { rt: 0.6, mix: 0.16, size: 1, damp: 2400, tail: 0.45, fade: 0.2 });
      }
    ],
    search: [
      4,
      -25,
      r => {
        const o = N(1);
        mix(
          o,
          cloth(
            0.95,
            r,
            t => 1100 + 700 * sin(t * 11) + 500 * sin(t * 27),
            t => 0.5 + 0.5 * sin(t * 15 + (r.seed % 6)) * sin(t * 4)
          ),
          0,
          0.8
        );
        for (let i = 0; i < 5; i++) {
          const t = r.f(0.08, 0.85);
          if (r.ch(0.5)) modes(o, t, r.f(700, 1500), WOOD, 0.5);
          else
            modes(
              o,
              t,
              r.f(900, 2100),
              METAL.map(([a, b, c]) => [a, b, c * 0.3]),
              0.12
            );
          thud(o, t, 190, 0.012, 0.3);
        }
        grit(o, 0.1, 0.8, 24, r, [1500, 5000], [0.0006, 0.003], 0.4, () => 1);
        by(o, t => up(t, 0.05) * up(1 - t, 0.12));
        return room(o, S, { rt: 0.35, mix: 0.12, size: 0.7, tail: 0.25 });
      }
    ],
    loot: [
      4,
      -23,
      r => {
        const o = st(0.7),
          k = r.pick([0, 0, 5]);
        const c = cloth(
          0.14,
          r,
          t => 1500 + 6000 * t,
          t => bell(t, 0.05, 0.03)
        );
        add(o, [c], 0, 0.5);
        tone(o, 0.03, 69 + k, 0.34, { a: 0.002, d: 0.16, b: 0.4 });
        tone(o, 0.1, 74 + k, 0.4, { a: 0.002, d: 0.26, b: 0.42 });
        const w = N(0.1);
        modes(w, 0, 640, WOOD, 0.5);
        add(o, [w], 0.028);
        return o;
      }
    ],
    loot_rare: [
      2,
      -18,
      r => {
        const o = st(2.3);
        [62, 69, 74, 76, 81, 88].forEach((m, i) =>
          tone(o, i * 0.072, m, [0.34, 0.3, 0.28, 0.3, 0.26, 0.13][i], { a: 0.003, d: [1.3, 1.1, 1, 0.95, 0.8, 0.55][i], b: 0.42, bd: 0.8 })
        );
        [50, 57, 64].forEach(m => tone(o, 0.05, m, 0.14, { a: 0.22, d: 1.1, b: 0.5 }));
        const w = N(1.4);
        for (let i = 0; i < 26; i++) {
          const t = 0.35 + r() * 0.9;
          modes(w, t, r.pick([2349, 2637, 3520, 3136, 4699]) * r.f(0.998, 1.002), [[1, 0.03 * (1.4 - t), 0.09]]);
        }
        add(o, [w]);
        const a = room(o[0], S, { rt: 1.9, mix: 0.2, size: 1.7, damp: 5200, tail: 0.8, fade: 0.9 }),
          b = room(o[1], S, { rt: 1.9, mix: 0.2, size: 1.8, damp: 5200, tail: 0.8, fade: 0.9 });
        return [a[0], b[1]];
      }
    ],
    hit: [
      5,
      -17,
      r => {
        const o = N(0.35),
          k = r.f(0.9, 1.1);
        thud(o, 0.001, 104 * k, 0.034, 0.8);
        mix(
          o,
          by(filt(ns(0.2, r), [BP(1150 * k, 0.6, S)]), t => E(-t / 0.013) * 1.6 + 0.35 * E(-t / 0.05)),
          0,
          2.1
        );
        modes(o, 0.001, 290 * k, WOOD, 1);
        modes(o, 0.002, 640 * k, WOOD, 0.5);
        drive(o, 1.4);
        return room(o, S, { rt: 0.4, mix: 0.12, size: 0.8, damp: 2600, tail: 0.25 });
      }
    ],
    hit_flesh: [
      5,
      -18,
      r => {
        const o = N(0.4),
          k = r.f(0.88, 1.12);
        thud(o, 0.001, 98 * k, 0.04, 0.8);
        mix(
          o,
          by(filt(ns(0.25, r), [BP(620, 0.6, S)]), t => E(-t / 0.024)),
          0,
          2.4
        );
        const v = new SVF(S),
          z = ns(0.22, r);
        mix(
          o,
          gen(0.22, (t, i) => {
            if (i % 16 === 0) v.set(420 + 900 * E(-t / 0.03) + 260 * sin(t * 90), 5);
            v.run(z[i]);
            return v.bp * bell(t, 0.045, 0.03);
          }),
          0.01 * S,
          2.6
        );
        grit(o, 0.02, 0.12, 14, r, [500, 1600], [0.002, 0.007], 0.35);
        drive(o, 1.2);
        return room(o, S, { rt: 0.3, mix: 0.09, size: 0.7, damp: 2000, tail: 0.2 });
      }
    ],
    miss: [
      4,
      -25,
      r => {
        const k = r.f(0.88, 1.15),
          o = cloth(
            0.34,
            r,
            t => (480 + 1500 * bell(t, 0.14, 0.055)) * k,
            t => bell(t, 0.14, 0.05),
            2.4
          );
        return room(o, S, { rt: 0.3, mix: 0.1, size: 0.7, tail: 0.15 });
      }
    ],
    pistol: [3, -13, r => shotgun(r, { crack: 1.5, body: 1.2, low: 0.8, lf: 88, ld: 0.045, echo: 0.15, rt: 1.3, len: 1.1, top: 9000 })],
    // výstřel přes tlumič: krátké plácnutí a cvaknutí závěru
    tlumeny: [
      3,
      -21,
      r => {
        const o = shotgun(r, { crack: 0.18, body: 0.7, low: 0.55, lf: 74, ld: 0.03, echo: 0.05, rt: 0.5, len: 0.4, top: 2600 });
        for (const x of o) clack(x, 0.055, r, 1150, 0.3);
        return o;
      }
    ],
    rifle: [3, -11.5, r => shotgun(r, { crack: 2, body: 1.4, low: 1, lf: 66, ld: 0.07, echo: 0.2, rt: 1.9, len: 1.6, top: 11000 })],
    shotgun: [3, -11, r => shotgun(r, { crack: 1.2, body: 2, low: 1.5, lf: 58, ld: 0.1, echo: 0.2, rt: 1.6, len: 1.4, top: 6500 })],
    reload: [
      3,
      -22,
      r => {
        const o = N(1);
        clack(o, 0.01, r, 820, 0.6);
        mix(
          o,
          cloth(
            0.12,
            r,
            t => 2600 - 7000 * t,
            t => bell(t, 0.05, 0.025),
            2
          ),
          0.05 * S,
          0.7
        );
        clack(o, 0.33, r, 540, 0.8);
        thud(o, 0.33, 210, 0.018, 0.7);
        mix(
          o,
          rub(
            0.1,
            r,
            () => 420,
            t => bell(t, 0.05, 0.025),
            [
              [2100, 6, 0.1],
              [3300, 6, 0.06]
            ]
          ),
          0.58 * S,
          0.3
        );
        clack(o, 0.68, r, 690, 0.75);
        clack(o, 0.76, r, 980, 0.9);
        thud(o, 0.76, 240, 0.014, 0.7);
        return room(o, S, { rt: 0.35, mix: 0.1, size: 0.6, tail: 0.2 });
      }
    ],
    bark: [
      5,
      -17,
      r => {
        const o = N(0.75),
          k = r.f(0.86, 1.14),
          one = (at: number, v: number, q: number) =>
            mix(
              o,
              voice(0.24, r, {
                f0: t => (170 + 330 * bell(t, 0.045, 0.035)) * k * q,
                a: t => up(t, 0.008) * E(-Math.max(0, t - 0.05) / 0.035),
                F: [
                  [t => (560 + 520 * bell(t, 0.05, 0.035)) * k, 4, 1.1],
                  [t => (1250 + 420 * bell(t, 0.05, 0.04)) * k, 5, 0.8],
                  [() => 2500 * k, 5, 0.35]
                ],
                air: 0.55,
                rough: 0.35,
                rf: 62
              }),
              at * S,
              v
            );
        one(0.005, 1, 1);
        if (r.ch(0.75)) one(r.f(0.26, 0.33), 0.9, r.f(0.92, 1.05));
        drive(o, 1.6);
        return room(o, S, { rt: 0.9, mix: 0.16, size: 1.8, damp: 1900, tail: 0.7 });
      }
    ],
    growl: [
      3,
      -19,
      r => {
        const k = r.f(0.88, 1.12),
          o = voice(1.35, r, {
            f0: t => (62 + 14 * sin(t * 2.4) + 10 * t) * k,
            a: t => up(t, 0.16) * up(1.35 - t, 0.3),
            F: [
              [t => 330 + 110 * sin(t * 3), 3, 1.1],
              [t => 820 + 200 * sin(t * 2.2 + 1), 4, 1.3],
              [() => 1900, 4, 0.6]
            ],
            air: 0.5,
            rough: 0.75,
            rf: 27
          });
        filt(o, [HP(110, 0.7, S)]);
        drive(o, 2);
        return room(o, S, { rt: 0.4, mix: 0.08, size: 0.9, damp: 1800, tail: 0.25 });
      }
    ],
    static: [
      4,
      -21,
      r => {
        const s = 1.05,
          x = ns(s, r),
          y = N(s),
          v = [new SVF(S), new SVF(S), new SVF(S)],
          sy = [r.f(0, 1), r.f(0, 1)],
          A: [number, number, number][] = [
            [620, 1050, 2500],
            [380, 820, 2400],
            [700, 1200, 2600],
            [430, 1900, 2600]
          ],
          q = r.shuf([0, 1, 2, 3]);
        let h = 0;
        for (let i = 0; i < x.length; i++) {
          const t = i / S,
            z = t * 4.4 + sy[0],
            a = A[q[Math.floor(z) % 4]],
            syl = Math.max(0, sin(Math.PI * (z % 1))) ** 0.7;
          if (i % 6 === 0) h = x[i];
          const buzz = ((t * 104) % 1) * 2 - 1,
            e = x[i] * 0.7 + buzz * 0.55;
          let f = 0;
          a.forEach((c, j) => {
            if (i % 24 === 0) v[j].set(c, 9);
            v[j].run(e);
            f += v[j].bp * [1.5, 1, 0.55][j];
          });
          y[i] = (x[i] * 0.34 + h * 0.3) * (0.75 + 0.25 * sin(TAU * 50 * t)) + f * syl * 1.25;
        }
        filt(y, [HP(280, 0.7, S), LP(8200, 0.7, S), PK(3300, 0.8, -4, S)]);
        by(y, t => up(t, 0.004) * (t < 0.06 ? 1.4 - t * 6 : 1) * up(s - t, 0.03));
        return room(y, S, { rt: 0.3, mix: 0.1, size: 0.8, tail: 0.2 });
      }
    ],
    glass: [
      4,
      -19,
      r => {
        const o = N(1.1);
        mix(
          o,
          by(filt(ns(0.05, r), [HP(2200, 0.7, S)]), t => E(-t / 0.004)),
          0,
          0.8
        );
        thud(o, 0, 190, 0.015, 0.4);
        for (let i = 0; i < 44; i++) {
          const t = i < 9 ? r() * 0.02 : 0.02 + r() ** 1.9 * 0.75,
            f = r.f(1700, 6800);
          modes(
            o,
            t,
            f,
            [
              [1, 1, 0.03],
              [1.53, 0.5, 0.02],
              [2.31, 0.3, 0.012]
            ],
            r.f(0.05, 0.24) * E(-t * 2)
          );
        }
        filt(o, [LP(9500, 0.7, S), PK(3600, 0.8, -4, S)]);
        return room(o, S, { rt: 0.6, mix: 0.14, size: 0.9, tail: 0.4 });
      }
    ],
    geiger: [
      6,
      -27,
      r => {
        const o = N(0.6);
        let t = 0.004;
        while (t < 0.52) {
          const k = r.f(0.6, 1);
          mix(
            o,
            gen(0.006, q => E(-q / 0.0006) * (r() * 2 - 1) * 0.8 + sin(TAU * 2350 * q) * E(-q / 0.0011)),
            t * S,
            k
          );
          t += -Math.log(1 - r() * 0.96) * 0.085 + 0.004;
        }
        filt(o, [LP(5200, 0.8, S), HP(500, 0.7, S)]);
        return room(o, S, { rt: 0.1, mix: 0.08, size: 0.3, tail: 0.06 });
      }
    ],
    eat: [
      3,
      -24,
      r => {
        const o = N(1);
        for (const t of [0, 0.27, 0.53, 0.74]) {
          const k = t ? 0.8 : 1;
          grit(o, t + r.f(0, 0.03), 0.13, 40, r, [500, 2600], [0.001, 0.006], 0.7 * k, x => 1 - x);
          mix(
            o,
            by(filt(ns(0.12, r), [BP(720, 1.2, S)]), q => bell(q, 0.05, 0.025)),
            t * S,
            0.8 * k
          );
        }
        filt(o, [LP(4200, 0.7, S), PK(620, 1, 4, S)]);
        return room(o, S, { rt: 0.12, mix: 0.05, size: 0.3, tail: 0.06 });
      }
    ],
    drink: [
      3,
      -23,
      r => {
        const o = N(1.15);
        [0.04, 0.33, 0.61].forEach((t, i) => {
          let p = 0;
          const k = r.f(0.92, 1.1);
          mix(
            o,
            gen(0.15, q => {
              p += (TAU * (190 + 420 * (q / 0.15) ** 1.6) * k) / S;
              return sin(p) * bell(q, 0.06, 0.026) + 0.35 * sin(p * 2.02) * bell(q, 0.07, 0.02);
            }),
            t * S,
            0.9
          );
          mix(
            o,
            by(filt(ns(0.1, r), [BP(900, 2, S)]), q => bell(q, 0.03, 0.014)),
            (t + 0.06) * S,
            0.8
          );
          thud(o, t, 120, 0.02, 0.35);
        });
        mix(
          o,
          by(filt(ns(0.3, r), [BP(1500, 0.8, S)]), q => bell(q, 0.12, 0.06)),
          0.83 * S,
          0.35
        );
        return room(o, S, { rt: 0.15, mix: 0.07, size: 0.35, tail: 0.08 });
      }
    ],
    heal: [
      2,
      -21,
      r => {
        const o = st(1.7),
          c = N(0.4);
        mix(
          c,
          cloth(
            0.3,
            r,
            t => 1700 + 5200 * t,
            t => 0.4 + t * 2.2,
            1.2
          )
        );
        grit(c, 0, 0.3, 60, r, [1800, 5200], [0.0006, 0.002], 0.5, () => 1);
        by(c, t => up(t, 0.01) * up(0.32 - t, 0.02) * (t < 0.32 ? 1 : 0));
        add(o, [c], 0, 0.55);
        [
          [65, 0.22],
          [69, 0.28],
          [72, 0.34],
          [77, 0.42]
        ].forEach(([m, t], i) => tone(o, t, m, 0.24 - i * 0.02, { a: 0.05, d: 0.6, b: 0.4 }));
        tone(o, 0.22, 53, 0.2, { a: 0.12, d: 0.7, b: 0.4 });
        const a = room(o[0], S, { rt: 1.2, mix: 0.16, size: 1.4, tail: 0.5, fade: 0.7 }),
          b = room(o[1], S, { rt: 1.2, mix: 0.16, size: 1.5, tail: 0.5, fade: 0.7 });
        return [a[0], b[1]];
      }
    ],
    build: [
      3,
      -19,
      r => {
        const o = N(1.05);
        [0, 0.24, 0.48, 0.8].forEach((t, i) => {
          const at = t + r.f(0, 0.012),
            f = (i === 3 ? 330 : 400) * r.f(0.95, 1.05);
          modes(o, at, f, WOOD, 1);
          modes(
            o,
            at,
            1180 * r.f(0.98, 1.02),
            METAL.map(([a, b, c]) => [a, b * 0.22, c * 0.4]),
            1
          );
          thud(o, at, 130, 0.024, 0.9);
          mix(
            o,
            by(filt(ns(0.03, r), [BP(2300, 0.8, S)]), q => E(-q / 0.003)),
            at * S,
            0.8
          );
        });
        return room(o, S, { rt: 0.5, mix: 0.14, size: 0.9, tail: 0.35 });
      }
    ],
    light_on: [
      2,
      -17.5,
      r => {
        const o = st(3.6),
          k = N(0.3);
        clack(k, 0.001, r, 430, 0.9);
        thud(k, 0.001, 150, 0.02, 0.9);
        clack(k, 0.034, r, 640, 0.4);
        const h = by(
          gen(0.6, t => sin(TAU * 100 * t) * 0.6 + sin(TAU * 200 * t) * 0.3 + sin(TAU * 300 * t) * 0.25 + sin(TAU * 500 * t) * 0.1),
          t => up(t, 0.02) * E(-t / 0.16)
        );
        add(o, [k], 0, 0.62);
        add(o, [h], 0.045, 0.12);
        [
          [53, 0.1, 0.3],
          [60, 0.12, 0.26],
          [65, 0.16, 0.24],
          [69, 0.2, 0.24],
          [72, 0.25, 0.2],
          [79, 0.31, 0.17],
          [81, 0.4, 0.08]
        ].forEach(([m, t, v]) => {
          tone(o, t, m, v, { a: 0.11, d: 1.25, b: 0.56, bd: 0.75, det: 4 });
          tone(o, t + 0.02, m, v * 0.4, { a: 0.004, d: 0.5, b: 0.3, det: 1 });
        });
        const a = room(o[0], S, { rt: 2.4, mix: 0.2, size: 1.8, damp: 4200, tail: 1, fade: 1.6 }),
          b = room(o[1], S, { rt: 2.4, mix: 0.2, size: 1.9, damp: 4200, tail: 1, fade: 1.6 });
        return [a[0], b[1]];
      }
    ],
    level_up: [
      2,
      -17,
      r => {
        const o = st(2.8);
        [
          [60, 0],
          [65, 0.11],
          [67, 0.22],
          [72, 0.33],
          [77, 0.46]
        ].forEach(([m, t], i) => {
          tone(o, t, m, 0.3, { a: 0.004, d: i === 4 ? 1.1 : 0.4, b: 0.5 });
          tone(o, t, m + 12, 0.1, { a: 0.003, d: 0.35, b: 0.35 });
        });
        [
          [53, 0.24],
          [60, 0.2],
          [65, 0.18],
          [69, 0.2],
          [72, 0.16],
          [79, 0.16]
        ].forEach(([m, v]) => tone(o, 0.46, m, v, { a: 0.05, d: 1.05, b: 0.56, bd: 0.7, det: 5 }));
        const c = by(filt(ns(1.4, r), [HP(5000, 0.7, S), LP(10000, 0.7, S)]), t => E(-t / 0.35) * 0.16);
        add(o, [c], 0.46);
        thudSt(o, 0.46);
        const a = room(o[0], S, { rt: 1.8, mix: 0.18, size: 1.7, damp: 5000, tail: 0.8, fade: 1.2 }),
          b = room(o[1], S, { rt: 1.8, mix: 0.18, size: 1.8, damp: 5000, tail: 0.8, fade: 1.2 });
        return [a[0], b[1]];
      }
    ],
    trade: [
      4,
      -22,
      r => {
        const o = N(0.75);
        for (let i = 0; i < 6; i++) {
          const t = 0.01 + i * 0.055 + r.f(0, 0.03),
            f = r.pick([3050, 3420, 3900, 4350]) * r.f(0.98, 1.02);
          modes(
            o,
            t,
            f,
            [
              [1, 0.5, 0.07],
              [1.47, 0.4, 0.05],
              [2.09, 0.25, 0.03]
            ],
            r.f(0.35, 0.8)
          );
          modes(o, t, f * 0.36, [[1, 0.25, 0.012]], 0.5);
        }
        grit(o, 0.32, 0.22, 20, r, [2200, 6000], [0.0006, 0.002], 0.35);
        filt(o, [LP(9000, 0.7, S), PK(3500, 0.7, -3, S)]);
        return room(o, S, { rt: 0.3, mix: 0.1, size: 0.6, tail: 0.2 });
      }
    ],
    scale: [
      3,
      -23,
      r => {
        const o = N(1.05);
        modes(o, 0.002, 520 * r.f(0.96, 1.04), METAL, 0.55);
        thud(o, 0.002, 140, 0.03, 0.9);
        let p = 0;
        mix(
          o,
          gen(0.9, t => {
            p += (TAU * (760 + 46 * sin(TAU * 7.5 * t) * E(-t / 0.3))) / S;
            return sin(p) * 0.16 * up(t, 0.02) * E(-t / 0.26);
          }),
          0.03 * S
        );
        modes(
          o,
          0.36,
          2350,
          [
            [1, 0.3, 0.08],
            [1.52, 0.2, 0.05]
          ],
          0.7
        );
        modes(
          o,
          0.52,
          2080,
          [
            [1, 0.25, 0.08],
            [1.52, 0.16, 0.05]
          ],
          0.6
        );
        return room(o, S, { rt: 0.5, mix: 0.13, size: 0.9, tail: 0.35 });
      }
    ],
    siren: [
      1,
      -20,
      r => {
        const s = 6.4;
        let p = 0,
          q = 0;
        const f = (t: number) => 175 + 265 * (t < 2.6 ? 1 - E(-t / 0.95) : (1 - E(-2.6 / 0.95)) * E(-(t - 2.6) / 2.1)),
          x = gen(s, t => {
            const F = f(t);
            p += (TAU * F) / S;
            q += (TAU * F * 1.198) / S;
            const y = (a: number) => sin(a) + 0.5 * sin(2 * a + 0.4) + 0.28 * sin(3 * a) + 0.12 * sin(4 * a);
            return (y(p) + 0.7 * y(q)) * up(t, 0.5) * up(s - t, 1.6);
          });
        filt(x, [LP(1300, 0.7, S), HP(190, 0.7, S)]);
        drive(x, 0.6);
        return room(x, S, { rt: 2.6, mix: 0.3, size: 2.8, damp: 1300, tail: 1.8, pre: 0.05, dry: 0.5 });
      }
    ],
    radio: [
      3,
      -22,
      r => {
        const s = 1.7,
          x = ns(s, r),
          v = new SVF(S);
        let p = 0,
          q = 0;
        const o = gen(s, (t, i) => {
          const tune = Math.abs(sin(t * 3.1 + (r.seed % 3))),
            w = 380 + 2400 * tune ** 1.5;
          if (i % 24 === 0) v.set(1500 + 900 * sin(t * 7), 0.8);
          v.run(x[i]);
          p += (TAU * w) / S;
          q += (TAU * 587.33) / S;
          const beep = (t > 1.12 && t < 1.24) || (t > 1.36 && t < 1.48) ? 1 : 0;
          return (
            v.bp * (0.75 - 0.45 * (t > 1.05 ? 1 : 0)) +
            sin(p) * 0.16 * (t < 1.02 ? 0.4 + tune : 0) * up(1.02 - t, 0.05) +
            beep * (sin(q) + 0.2 * sin(3 * q)) * 0.42
          );
        });
        filt(o, [HP(420, 0.8, S), LP(3000, 0.8, S)]);
        drive(o, 1.4);
        by(o, t => up(t, 0.01) * up(s - t, 0.06));
        return room(o, S, { rt: 0.3, mix: 0.1, size: 0.6, tail: 0.2 });
      }
    ],
    sleep: [
      1,
      -22,
      r => {
        const o = st(3.4);
        [
          [69, 0],
          [65, 0.42],
          [62, 0.84],
          [57, 1.3]
        ].forEach(([m, t]) => tone(o, t, m, 0.3, { a: 0.05, d: 0.9, b: 0.32 }));
        [50, 57, 60, 64].forEach(m => tone(o, 1.3, m, 0.13, { a: 0.35, d: 1, b: 0.42 }));
        const b = by(filt(pink((2.6 * S) | 0, r), [BP(700, 0.7, S)]), t => 0.8 * bell(t, 0.55, 0.28) + 0.6 * bell(t, 1.75, 0.36));
        add(o, [b], 0.1, 0.5);
        const x = room(o[0], S, { rt: 2, mix: 0.2, size: 1.7, damp: 2400, tail: 0.8, fade: 1.3 }),
          y = room(o[1], S, { rt: 2, mix: 0.2, size: 1.8, damp: 2400, tail: 0.8, fade: 1.3 });
        return [x[0], y[1]];
      }
    ],
    death: [
      1,
      -17,
      r => {
        const s = 3.3,
          x = st(s);
        [38, 50, 57, 62, 65, 68].forEach((m, i) =>
          tone(x, 0, m, [0.4, 0.3, 0.22, 0.2, 0.2, 0.1][i], { a: 0.006, d: 2.4, b: 0.62, bd: 0.35, det: 5 })
        );
        const T = (t: number) => {
            const u = Math.min(1, Math.max(0, (t - 0.7) / 1.7));
            return 1 - u * u * 0.93;
          },
          o = st(s);
        let p = 0;
        for (let i = 0; i < o[0].length; i++) {
          const a = p | 0,
            f = p - a;
          for (const c of [0, 1]) o[c][i] = (x[c][a] || 0) * (1 - f) + (x[c][a + 1] || 0) * f;
          p += T(i / S);
        }
        for (const c of o) by(c, t => up(t, 0.003) * up(Math.max(0, 2.75 - t), 0.7));
        const b = N(0.7);
        thud(b, 0.002, 54, 0.16, 1.6);
        mix(
          b,
          by(filt(ns(0.3, r), [LP(700, 0.7, S)]), t => E(-t / 0.04)),
          0,
          1
        );
        add(o, [b]);
        const y = room(o[0], S, { rt: 2.2, mix: 0.16, size: 2, damp: 1700, tail: 0.6 }),
          z = room(o[1], S, { rt: 2.2, mix: 0.16, size: 2.1, damp: 1700, tail: 0.6 });
        return [y[0], z[1]];
      }
    ],
    explosion: [
      2,
      -10,
      r => {
        const s = 2.6,
          a = by(filt(ns(s, r), [LP(5200, 0.7, S)]), t => 1.6 * E(-t / 0.012) + 0.5 * E(-t / 0.09)),
          b = by(filt(pink((s * S) | 0, r), [LP(420, 0.8, S), HP(40, 0.7, S)]), t => 5 * (1 - E(-t / 0.008)) * (E(-t / 0.28) + 0.35 * E(-t / 0.85)));
        let p = 0;
        const c = gen(s, t => {
            p += (TAU * (44 + 75 * E(-t / 0.045))) / S;
            return 1.7 * sin(p) * E(-t / 0.24);
          }),
          o = N(s);
        mix(o, a);
        mix(o, b);
        mix(o, c);
        drive(o, 1.6);
        grit(o, 0.25, 1.7, 90, r, [350, 2600], [0.002, 0.01], 0.2, x => (1 - x) ** 1.4);
        return room(o, S, { rt: 2.1, mix: 0.17, size: 2.8, damp: 1300, tail: 1.4, pre: 0.03 });
      }
    ],
    squeak: [
      5,
      -26,
      r => {
        const o = N(0.5),
          k = r.f(0.88, 1.15);
        let t = 0.005;
        for (let i = 0, n = r.int(2, 3); i < n; i++) {
          let p = 0;
          const l = r.f(0.045, 0.08),
            f = r.f(2500, 3200) * k;
          mix(
            o,
            gen(l, q => {
              p += (TAU * (f + 900 * sin((Math.PI * q) / l) + 120 * sin(TAU * 60 * q))) / S;
              return (sin(p) + 0.3 * sin(2 * p) + 0.12 * (r() * 2 - 1)) * sin((Math.PI * q) / l) ** 0.7;
            }),
            t * S,
            r.f(0.5, 0.8)
          );
          t += l + r.f(0.03, 0.07);
        }
        return room(o, S, { rt: 0.4, mix: 0.14, size: 0.8, damp: 3500, tail: 0.25 });
      }
    ],
    breath: [
      4,
      -25,
      r => {
        const k = r.f(0.9, 1.12),
          o = voice(1.5, r, {
            f0: () => 90,
            a: t => 0.75 * bell(t, 0.3, 0.12) + 1 * bell(t, 0.95, 0.19),
            F: [
              [t => (t < 0.6 ? 750 : 520) * k, 2.2, 0.9],
              [t => (t < 0.6 ? 1900 : 1350) * k, 2.6, 0.8],
              [() => 3100 * k, 3, 0.3]
            ],
            air: 6,
            rough: 0.12,
            rf: 23
          });
        return room(o, S, { rt: 0.5, mix: 0.1, size: 0.9, damp: 2400, tail: 0.3 });
      }
    ],
    // ——— dvůr: stroje, pásy, obrana ———
    // těžký stroj dosedne: rána do země, plech, usazení, prach
    place: [
      4,
      -17,
      r => {
        const o = N(1.05),
          f = r.f(148, 190);
        thud(o, 0.002, 56, 0.09, 1.4);
        thud(o, 0.002, 121, 0.045, 1.1);
        modes(
          o,
          0.003,
          f,
          METAL.map(([a, b, c], i) => [a * r.f(0.97, 1.03), i ? b : 0.55, i ? c * 1.15 : 0.1]),
          0.7
        );
        mix(
          o,
          by(filt(ns(0.2, r), [LP(1700, 0.7, S)]), t => E(-t / 0.02)),
          0,
          1.6
        );
        for (const [t, g] of [
          [r.f(0.075, 0.1), 0.42],
          [r.f(0.15, 0.19), 0.22]
        ]) {
          modes(
            o,
            t,
            f * r.f(1.6, 2.1),
            METAL.map(([a, b, c]) => [a, b, c * 0.8]),
            g
          );
          thud(o, t, 98, 0.028, g);
        }
        mix(
          o,
          cloth(
            0.8,
            r,
            t => 1700 - 1000 * t,
            t => bell(t, 0.12, 0.06) + 0.6 * up(t, 0.1) * E(-t / 0.24),
            0.8
          ),
          0.03 * S,
          1.8
        );
        grit(o, 0.05, 0.6, 56, r, [600, 3200], [0.0008, 0.005], 0.45, x => (1 - x) ** 1.4);
        drive(o, 1.3);
        return room(o, S, { rt: 0.9, mix: 0.14, size: 1.7, damp: 2100, tail: 0.55, fade: 0.25 });
      }
    ],
    // dílek pásu: ťuknutí v pětitónové d moll, rychlé tažení skoro zpívá
    belt: [
      8,
      -28,
      (r, v) => {
        const o = N(0.05);
        modes(o, 0.0008, [587.3, 880, 698.5, 1046.5, 784, 1174.7, 880, 1396.9][v % 8], [
          [1, 0.8, 0.0085],
          [2.76, 0.5, 0.0045],
          [5.4, 0.22, 0.002]
        ]);
        thud(o, 0.001, 205, 0.007, 0.5);
        mix(
          o,
          by(filt(ns(0.012, r), [HP(1800, 0.7, S)]), t => E(-t / 0.0012)),
          0,
          0.35
        );
        return room(o, S, { rt: 0.08, mix: 0.08, size: 0.3, tail: 0.03, fade: 0.02 });
      }
    ],
    // rozebrání: ráčna povolí šrouby, plech se zvedne, fouknutí prachu
    unplace: [
      3,
      -20,
      r => {
        const o = N(0.85),
          b = r.f(0.93, 1.08);
        for (let i = 0; i < 7; i++) clack(o, 0.012 + i * 0.046 - i * i * 0.0018, r, (820 + i * 55) * b, 0.34 + i * 0.03);
        const f = r.f(300, 380);
        modes(
          o,
          0.315,
          f,
          METAL.map(([a, q, c]) => [a, q * r.f(0.7, 1.1), c * 0.9]),
          0.5
        );
        thud(o, 0.315, 132, 0.035, 0.8);
        mix(
          o,
          cloth(
            0.42,
            r,
            t => 900 + 5200 * t,
            t => bell(t, 0.15, 0.07),
            1
          ),
          0.33 * S,
          1
        );
        grit(o, 0.34, 0.3, 14, r, [900, 3600], [0.0008, 0.004], 0.3, x => 1 - x);
        return room(o, S, { rt: 0.5, mix: 0.13, size: 1, damp: 2600, tail: 0.3, fade: 0.15 });
      }
    ],
    // kulomet: tři rány, zámek a dvě nábojnice; krátký a ne moc basový, ať neunaví
    turret: [
      4,
      -16,
      r => {
        const o = N(0.62),
          k = r.f(0.95, 1.05);
        for (let i = 0; i < 3; i++) {
          const t = 0.001 + i * 0.077,
            g = r.f(0.86, 1);
          mix(
            o,
            by(filt(ns(0.12, r), [HP(850, 0.7, S), LP(7200, 0.7, S)]), q => 1.5 * E(-q / 0.0017) + 0.34 * E(-q / 0.011)),
            t * S,
            g
          );
          mix(
            o,
            by(filt(ns(0.14, r), [LP(1700, 0.8, S), HP(210, 0.7, S)]), q => 1.5 * E(-q / 0.009) + 0.9 * E(-q / 0.03)),
            t * S,
            g
          );
          thud(o, t, 104 * k, 0.017, 0.85 * g);
          clack(o, t + 0.04, r, 1250 * k, 0.16);
        }
        drive(o, 1.6);
        const e = filt(o.slice() as Arr, [LP(1300, 0.6, S), HP(180, 0.7, S)]);
        mix(o, e, 0.17 * S, 0.3);
        mix(o, e, 0.3 * S, 0.17);
        for (const t of [r.f(0.27, 0.32), r.f(0.37, 0.44)])
          modes(o, t, r.f(2700, 3500), [
            [1, 0.1, 0.03],
            [1.51, 0.06, 0.02]
          ]);
        return room(o, S, { rt: 0.8, mix: 0.1, size: 2.2, damp: 1700, tail: 0.4, fade: 0.2 });
      }
    ],
    // tovární houkačka: parní píšťaly d – a – f, náběh zdola, ozvěna mezi paneláky
    horn: [
      1,
      -17,
      r => {
        const s = 2.5,
          V: [number, number][] = [
            [146.83, 1],
            [147.5, 0.6],
            [220, 0.75],
            [220.9, 0.45],
            [349.23, 0.4]
          ],
          ph = V.map(() => r()),
          z = ns(s, r),
          q = new SVF(S).set(2300, 0.9);
        const x = gen(s, (t, i) => {
          const c = cents(-190 * E(-t / 0.075) - (t > 2.16 ? 260 * ((t - 2.16) / 0.34) ** 1.6 : 0) + 3 * sin(TAU * 5.6 * t)),
            a = (1 - E(-t / 0.05)) * (t > 2.12 ? E(-(t - 2.12) / 0.13) : 1);
          let y = 0;
          V.forEach(([f, g], j) => {
            ph[j] = (ph[j] + (f * c) / S) % 1;
            const u = ph[j];
            y +=
              g *
              (sin(TAU * u) +
                0.62 * sin(2 * TAU * u + 0.5) +
                0.5 * sin(3 * TAU * u) +
                0.34 * sin(4 * TAU * u + 1) +
                0.22 * sin(5 * TAU * u) +
                0.13 * sin(7 * TAU * u));
          });
          q.run(z[i]);
          return (y * 0.3 + q.bp * 0.22) * a;
        });
        drive(x, 1.3);
        filt(x, [HP(120, 0.7, S), PK(780, 0.9, 4, S), LP(2600, 0.7, S)]);
        const w = N(s + 0.8),
          e = filt(x.slice() as Arr, [LP(1200, 0.6, S)]);
        mix(w, x);
        mix(w, e, 0.36 * S, 0.3);
        mix(w, e, 0.61 * S, 0.16);
        return room(w, S, { rt: 2.4, mix: 0.2, size: 2.8, damp: 1500, tail: 1.3, pre: 0.04, fade: 0.5 });
      }
    ],
    // pára z ventilu
    steam: [
      4,
      -25,
      r => {
        const s = r.f(0.75, 1.05),
          x = ns(s, r),
          v = new SVF(S),
          k = r.f(0.88, 1.14);
        let w = 0;
        const o = gen(s, (t, i) => {
          w += (r() - 0.5 - w) * 0.012;
          if (i % 16 === 0) v.set((3000 + 2600 * E(-t / 0.18)) * k, 0.75);
          v.run(x[i] || 0);
          return (v.bp + v.hp * 0.25) * (1 - E(-t / 0.008)) * (0.75 * E(-t / 0.2) + 0.4 * E(-t / 0.5)) * (1 + w * 5) * up(s - t, 0.1);
        });
        mix(
          o,
          by(filt(ns(0.08, r), [BP(620, 0.8, S)]), t => E(-t / 0.014)),
          0,
          1.3
        );
        filt(o, [HP(420, 0.7, S), LP(9500, 0.7, S)]);
        return room(o, S, { rt: 0.5, mix: 0.09, size: 1.6, damp: 3600, tail: 0.25, fade: 0.1 });
      }
    ],
    // lopata do uhlí: plech zajede do hromady, kusy se sesypou
    dig: [
      5,
      -21,
      r => {
        const o = N(0.78),
          k = r.f(0.9, 1.12);
        mix(
          o,
          cloth(
            0.2,
            r,
            t => (900 + 9500 * t) * k,
            t => bell(t, 0.085, 0.04),
            1.6
          ),
          0,
          1.5
        );
        modes(
          o,
          0.02,
          760 * k,
          METAL.map(([a, b, c]) => [a, b * 0.5, c * 0.35]),
          0.4
        );
        grit(o, 0.015, 0.2, 80, r, [520, 3600], [0.0009, 0.006], 1, x => 0.3 + 0.7 * sin(Math.PI * x));
        for (let i = 0; i < 9; i++) {
          const t = 0.22 + r() ** 1.4 * 0.38;
          modes(o, t, r.f(330, 980), WOOD, r.f(0.15, 0.45) * (1.25 - t));
        }
        grit(o, 0.22, 0.42, 44, r, [600, 3000], [0.001, 0.006], 0.5, x => (1 - x) ** 1.3);
        thud(o, 0.05, 118, 0.03, 0.5);
        filt(o, [LP(5600, 0.7, S)]);
        return room(o, S, { rt: 0.35, mix: 0.07, size: 1, damp: 2400, tail: 0.18 });
      }
    ],
    // oprava: tři údery kladivem do oceli a západka
    repair: [
      3,
      -19,
      r => {
        const o = N(1),
          f = r.f(690, 780);
        [0, 0.19, 0.38].forEach((t, i) => {
          const at = t + r.f(0, 0.008),
            g = [0.8, 0.9, 1][i];
          modes(
            o,
            at,
            f * r.f(0.985, 1.015) * (i === 2 ? 1.12 : 1),
            METAL.map(([a, b, c]) => [a * r.f(0.99, 1.01), b * 0.7, c * 0.75]),
            g * 0.8
          );
          thud(o, at, 162, 0.022, 0.9 * g);
          mix(
            o,
            by(filt(ns(0.03, r), [BP(2600, 0.8, S)]), q => E(-q / 0.0025)),
            at * S,
            0.9 * g
          );
        });
        clack(o, 0.645, r, 1050, 0.75);
        clack(o, 0.69, r, 700, 0.95);
        thud(o, 0.69, 215, 0.016, 0.8);
        filt(o, [PK(3300, 0.9, -3, S)]);
        return room(o, S, { rt: 0.55, mix: 0.13, size: 1.1, tail: 0.35, fade: 0.2 });
      }
    ],
    // stroj se rozbije: náraz, trhaný plech, pára, padající kusy
    wreck: [
      3,
      -13.5,
      r => {
        const o = N(1.75),
          k = r.f(0.92, 1.1);
        thud(o, 0.001, 52, 0.13, 1.5);
        thud(o, 0.001, 104, 0.06, 1);
        mix(
          o,
          by(filt(ns(0.5, r), [LP(3600, 0.7, S)]), t => 1.5 * E(-t / 0.012) + 0.5 * E(-t / 0.08)),
          0,
          1.2
        );
        for (const [f, t, g] of [
          [137, 0.001, 0.7],
          [211, 0.006, 0.55],
          [338, 0.03, 0.45]
        ])
          modes(
            o,
            t,
            f * k,
            METAL.map(([a, b, c]) => [a * r.f(0.97, 1.03), b, c * 1.7]),
            g
          );
        mix(
          o,
          rub(
            0.55,
            r,
            t => 150 - 170 * t + 40 * sin(t * 37),
            t => bell(t, 0.2, 0.12),
            [
              [520 * k, 7, 0.08],
              [1130 * k, 9, 0.07],
              [2050 * k, 8, 0.04]
            ],
            0.35
          ),
          0.06 * S,
          0.8
        );
        mix(
          o,
          cloth(
            1,
            r,
            t => 4200 - 2200 * t,
            t => up(t, 0.03) * E(-t / 0.3),
            0.8
          ),
          0.16 * S,
          0.55
        );
        for (let i = 0; i < 9; i++) {
          const t = 0.2 + r() ** 1.3 * 1.15;
          modes(
            o,
            t,
            r.f(260, 1500),
            METAL.map(([a, b, c]) => [a, b, c * 0.55]),
            r.f(0.1, 0.32) * E(-t * 0.7)
          );
          if (i < 4) thud(o, t, r.f(90, 160), 0.025, 0.4);
        }
        grit(o, 0.12, 1.2, 80, r, [500, 4200], [0.0008, 0.006], 0.4, x => (1 - x) ** 1.2);
        drive(o, 1.4);
        return room(o, S, { rt: 1.3, mix: 0.15, size: 2, damp: 2000, tail: 0.8, fade: 0.3 });
      }
    ],
    // ——— jen pro hudební scény ———
    // nesrozumitelný hlas z vysílačky: slabiky z formantů, úzké pásmo, šum a cvaknutí klíče
    mumble: [
      4,
      -24,
      r => {
        const s = 3.6,
          V = [
            [730, 1090, 2440],
            [530, 1840, 2480],
            [300, 2250, 2950],
            [570, 840, 2410],
            [320, 900, 2240],
            [340, 1500, 2400]
          ],
          n = (s * S) | 0,
          seg: [number, number, number[], number][] = [];
        let t = 0.16;
        while (t < s - 0.5) {
          const d = r.f(0.1, 0.24);
          seg.push([t, d, r.pick(V), r.ch(0.45) ? r.f(0.03, 0.07) : 0]);
          t += d + (r.ch(0.25) ? r.f(0.12, 0.34) : r.f(0.015, 0.05));
        }
        const cur = [500, 1500, 2450];
        let g = 0,
          h = 0,
          at = 0;
        const f0 = (t: number) => 128 - 9 * t + 13 * sin(t * 5.1 + (r.seed % 7)) + 7 * sin(t * 11.3);
        const step = (t: number) => {
          while (at < seg.length - 1 && t > seg[at][0] + seg[at][1]) at++;
          const [a, d, v, c] = seg[at],
            on = t > a && t < a + d;
          for (let i = 0; i < 3; i++) cur[i] += (v[i] - cur[i]) * 0.22;
          g += ((on && t > a + c ? 1 : 0) - g) * 0.3;
          h += ((on && t <= a + c ? 1 : 0) - h) * 0.4;
        };
        const x = new Float32Array(n),
          w = ns(s, r),
          v = [0, 1, 2].map(() => new SVF(S)),
          z = new SVF(S).set(3000, 1.2);
        let p = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S;
          if (i % 96 === 0) {
            step(t);
            v.forEach((q, j) => q.set(cur[j], [6, 8, 9][j]));
          }
          p += f0(t) / S;
          if (p >= 1) p -= 1;
          const e = (p < 0.55 ? sin((Math.PI * p) / 0.55) ** 2 : 0) - 0.27 + w[i] * 0.05;
          let y = 0;
          v.forEach((q, j) => {
            q.run(e);
            y += q.bp * [1.3, 0.9, 0.5][j];
          });
          z.run(w[i]);
          x[i] = y * g + z.bp * h * 0.35;
        }
        drive(filt(x, [HP(420, 0.8, S), LP(2500, 0.8, S)]), 5);
        mix(x, filt(ns(s, r), [HP(600, 0.7, S), LP(2600, 0.7, S)]), 0, 0.055);
        for (const c of [0.02, s - 0.3])
          mix(
            x,
            by(filt(ns(0.03, r), [BP(1500, 1, S)]), t => E(-t / 0.004)),
            c * S,
            1.1
          );
        filt(x, [HP(420, 0.8, S), LP(2700, 0.8, S)]);
        return [by(x, t => up(t, 0.01) * (t > s - 0.27 ? E(-(t - s + 0.27) / 0.01) : 1))];
      }
    ],
    creak: [
      5,
      -20,
      r => {
        const s = r.f(0.9, 1.9),
          b = r.f(0.6, 1.3),
          w = r.f(2, 5),
          o = rub(
            s,
            r,
            t => (46 + 90 * sin(t * w) ** 2 + 26 * sin(t * 11)) * b,
            t => sin((Math.PI * t) / s) ** 1.4,
            [
              [320 * b, 16, 0.06],
              [690 * b, 20, 0.07],
              [1240 * b, 18, 0.05],
              [2050 * b, 14, 0.02]
            ],
            0.15
          );
        return room(o, S, { rt: 2, mix: 0.3, size: 2.4, damp: 1700, tail: 1.6, dry: 0.6 });
      }
    ],
    thud: [
      4,
      -20,
      r => {
        const o = N(0.4);
        thud(o, 0.002, r.f(58, 84), 0.07, 1.2);
        mix(
          o,
          by(filt(ns(0.2, r), [LP(950, 0.8, S)]), t => E(-t / 0.03)),
          0,
          1.4
        );
        return room(o, S, { rt: 2.2, mix: 0.3, size: 2.6, damp: 900, tail: 1.8, dry: 0.5 });
      }
    ],
    drip: [
      5,
      -28,
      r => {
        const o = N(0.3),
          k = r.f(0.85, 1.3);
        let p = 0;
        mix(
          o,
          gen(0.09, t => {
            p += (TAU * (980 + 900 * (t / 0.09)) * k) / S;
            return sin(p) * E(-t / 0.016);
          }),
          0
        );
        return room(o, S, { rt: 1.9, mix: 0.3, size: 2.1, damp: 3200, tail: 1.5, dry: 0.7 });
      }
    ]
  };
  for (const f of dal)
    Object.assign(
      DEF,
      f({
        S,
        N,
        ns,
        by,
        gen,
        up,
        bell,
        modes,
        grit,
        rub,
        voice,
        tone,
        st,
        add,
        thud,
        cloth,
        clack,
        METAL,
        WOOD,
        BP,
        cents,
        drive,
        filt,
        gain,
        HP,
        LP,
        mix,
        mtof,
        peak,
        pink,
        PK,
        ring,
        room,
        SVF,
        TAU
      })
    );
  /** Ořízne ticho na konci; co nemá výšky (nebo má `u` 1), uloží v poloviční vzorkovačce. Šetří paměť telefonu. */
  const pack = (c: Arr[], u = 0) => {
    const lim = peak(...c) * 0.0012;
    let n = c[0].length;
    while (n > 960 && c.every(x => Math.abs(x[n - 1]) < lim)) n--;
    c = edges(S, 0.0004, 0.03, ...c.map(x => x.slice(0, n + 480) as Arr));
    if (!(u & 1) && rms(...c.map(x => filt(x.slice() as Arr, [HP(6500, 0.54, S), HP(6500, 1.3, S)]))) > rms(...c) * 0.035) return { sr: S, c };
    const K = 31,
      h = Array.from(
        { length: K + 1 },
        (_, i) => (i ? sin(Math.PI * 0.44 * i) / (Math.PI * i) : 0.44) * (0.5 + 0.5 * Math.cos((Math.PI * i) / (K + 1)))
      );
    return {
      sr: S / 2,
      c: c.map(x => {
        const o = new Float32Array(x.length >> 1);
        for (let i = 0; i < o.length; i++) {
          let y = x[2 * i] * h[0];
          for (let j = 1; j <= K; j++) y += h[j] * ((x[2 * i - j] || 0) + (x[2 * i + j] || 0));
          o[i] = y;
        }
        return o;
      })
    };
  };
  function thudSt(o: St, at: number) {
    const b = N(0.5);
    thud(b, 0, 58, 0.09, 0.8);
    add(o, [b], at);
  }
  return Object.fromEntries(
    Object.entries(DEF).map(([k, [n, lv, f, u = 0]]) => [
      k,
      {
        n,
        make: (r, v = 0) => {
          let c = f(r, v);
          if (u & 2 && c[1]) c = gain(0.5, mix(c[0], c[1]));
          for (const x of c) for (let i = 0; i < x.length; i++) if (x[i] !== x[i]) x[i] = 0;
          /* jediné NaN by umlčelo filtry i dozvuk */ nodc(S, ...c);
          gain(db(lv - loud(S, ...c)), ...c);
          const p = peak(...c);
          if (p > 0.95) {
            const m = 0.95 / p;
            for (const x of c) for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * m * 1.15) / 1.15 / Math.min(1, m * 1.12);
          }
          return pack(c, u);
        }
      }
    ])
  ) as Record<string, Fx>;
}
export const FX = sfxKit(K, efektyKit, krokyKit, dalsiKit, majakyKit, nocniKit);

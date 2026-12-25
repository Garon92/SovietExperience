// Nástroje: všechno se spočítá jednou do paměti (žádné nahrávky) a pak už se jen přehrává. Peče se předem ve vedlejším vlákně.
import { type Arr, D, type Dsp, dspKit } from './dsp';
import { efektyKit } from './efekty';
import { krokyKit } from './kroky';
import { dalsiKit } from './dalsi';
import { nocniKit } from './nocni';
import { majakyKit } from './majaky';
import { nastrojeKit } from './nastroje';
import { FX, sfxKit } from './sfx';
import { smyckyKit } from './smycky';
export type Tone = 'warm' | 'cold' | 'str' | 'choir' | 'reed' | 'vox' | 'hum';
export type Drum =
  | 'kick'
  | 'kickS'
  | 'kickD'
  | 'snare'
  | 'snareS'
  | 'snareD'
  | 'rim'
  | 'hat'
  | 'hatO'
  | 'clap'
  | 'shaker'
  | 'tomH'
  | 'tomM'
  | 'tomL'
  | 'crash'
  | 'swell'
  | 'wood'
  | 'clunk'
  | 'heart'
  | 'press'
  | 'pressS'
  | 'kolej'
  | 'metla'
  | 'kovad'
  | 'kopyto'
  | 'cinel'
  | 'dum'
  | 'tek'
  | 'ka'
  | 'tymp';
type Rec = { sr: number; c: Arr[] };

/** Recepty: klíč („pad warm 45“, „fx click 2“) → vzorky. Uzavřená funkce, běží i ve vedlejším vlákně. */
export function bankKit(
  { rng, arr, BP, cents, drive, edges, ensemble, filt, gain, HP, HS, LP, mix, mtof, nodc, peak, pink, PK, ring, rms, TAU, white }: Dsp,
  FX: ReturnType<typeof sfxKit>,
  N: ReturnType<typeof nastrojeKit>,
  O: ReturnType<typeof smyckyKit>
) {
  const SR = 48000;
  const bump = (f: number, c: number, w: number) => Math.exp(-0.5 * ((f - c) / w) ** 2);
  const TONE: Record<Tone, { amp: (h: number, f: number) => number; lines: number[]; haze: number; bw: number; top?: number }> = {
    // měkké rozladěné pily, základ všeho
    warm: { amp: (h, f) => (h === 1 ? 1.2 : 1) / h ** 1.08 / (1 + (f / 5200) ** 2), lines: [-9.5, -3.1, 3.9, 10.2], haze: 0.42, bw: 24 },
    // dutý, studený, skoro foukaný
    cold: {
      amp: (h, f) => ((h % 2 ? 1 : 0.3) / h ** 1.2) * (0.35 + bump(f, 470, 210) + 0.5 * bump(f, 1050, 260) + 0.22 * bump(f, 2700, 500)),
      lines: [-6, 5.5],
      haze: 1,
      bw: 36
    },
    // smyčcový automat
    str: {
      amp: (h, f) => ((1 / h ** 0.9) * (f / 420)) / Math.sqrt(1 + (f / 420) ** 2) / (1 + (f / 4600) ** 2),
      lines: [-13, -4.5, 5.2, 12.4],
      haze: 0.5,
      bw: 30
    },
    // vzdálený sbor „ú“
    choir: {
      amp: (h, f) => (1 / h ** 0.75) * (0.03 + bump(f, 380, 130) + 0.42 * bump(f, 820, 150) + 0.1 * bump(f, 2650, 330) + 0.05 * bump(f, 3300, 300)),
      lines: [],
      haze: 1,
      bw: 40
    },
    // plátkový hlas harmoniky, tři jazýčky
    reed: {
      amp: (h, f) =>
        ((Math.abs(Math.sin(Math.PI * h * 0.17)) / h ** 0.55) * (0.5 + 1.1 * bump(f, 900, 420) + 0.5 * bump(f, 2300, 600))) / (1 + (f / 4200) ** 4),
      lines: [-9, 0, 9.5],
      haze: 0.06,
      bw: 10,
      top: 9000
    },
    ...N.TON
  };
  function bell(f: number): Arr[] {
    const P = [
        [1, 1, 1.25],
        [2.003, 0.4, 0.75],
        [3.012, 0.2, 0.42],
        [4.17, 0.13, 0.26],
        [5.43, 0.07, 0.15],
        [6.79, 0.05, 0.09]
      ],
      k = Math.min(1.3, (520 / f) ** 0.4);
    return edges(
      SR,
      0.0015,
      0.3,
      ...[-1, 1].map(s => {
        const o = arr(2.4, SR);
        P.forEach(([q, a, d], j) => {
          if (f * q < 11000) ring(o, 0, (TAU * f * q * cents(j ? s * j * 0.8 : 0)) / SR, a * 0.42, s * j * 0.5, 0, d * k * SR);
        });
        return o;
      })
    );
  }
  function ep(f: number): Arr[] {
    const n = (2.2 * SR) | 0;
    const c = [-1, 1].map(s => {
      const o = new Float32Array(n),
        w = (TAU * f) / SR,
        w2 = w * cents(s * 2.5);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        o[i] =
          (Math.sin(w * i + (1.05 * Math.exp(-t / 0.38) + 0.22) * Math.sin(w2 * i)) + 0.1 * Math.exp(-t / 0.04) * Math.sin(w2 * i * 7.02)) *
          (1 - Math.exp(-t / 0.0022)) *
          (0.35 * Math.exp(-t / 0.18) + 0.65 * Math.exp(-t / 0.85)) *
          (1 + s * 0.12 * Math.sin(TAU * 4.6 * t));
      }
      return o;
    });
    return edges(SR, 0.001, 0.25, ...gain(0.5, ...nodc(SR, ...c)));
  }
  /** Struna: Karplus–Strong s jemným doladěním. */
  function guitar(f: number): Arr {
    const r = rng('gtr' + Math.round(f)),
      n = (1.5 * SR) | 0,
      S = 0.42,
      P = SR / f - S,
      N = Math.floor(P - 0.3),
      d = P - N,
      C = (1 - d) / (1 + d),
      D = new Float32Array(N),
      ex = white(N, r),
      o = new Float32Array(n);
    filt(ex, [LP(5200, 0.6, SR)], true);
    const pk = Math.max(1, (N * 0.14) | 0);
    for (let i = 0; i < N; i++) D[i] = ex[i] - ex[(i + N - pk) % N] * 0.85;
    const rho = 10 ** (-3 / (f * (f < 300 ? 2.6 : 1.9)));
    let p = 0,
      x1 = 0,
      a1 = 0,
      y1 = 0;
    for (let i = 0; i < n; i++) {
      const x = D[p],
        l = rho * ((1 - S) * x + S * x1);
      x1 = x;
      const y = C * l + a1 - C * y1;
      a1 = l;
      y1 = y;
      D[p] = y;
      if (++p === N) p = 0;
      o[i] = x;
    }
    filt(o, [HP(150, 0.7, SR), PK(520, 0.8, -3, SR), PK(2500, 0.9, 3, SR), LP(6800, 0.7, SR)]);
    gain(1.5, o);
    drive(o, 1.1);
    gain(0.45 / peak(o), o);
    edges(SR, 0.0006, 0.3, o);
    return o;
  }

  const env = (s: number, f: (t: number) => number) => {
    const o = arr(s, SR);
    for (let i = 0; i < o.length; i++) o[i] = f(i / SR);
    return o;
  };
  const E = Math.exp;
  /** Bubínek jako z LinnDrumu: pokles výšky, trocha šumu. */
  const tom = (n: string, f: number) => () => {
    const r = rng(n);
    let p = 0;
    const b = env(0.55, t => {
      p += (TAU * (f + f * 0.55 * E(-t / 0.035))) / SR;
      return Math.sin(p) * E(-t / 0.16) * (1 - E(-t / 0.001)) + (r() * 2 - 1) * 0.16 * E(-t / 0.02);
    });
    const w = gate(0.34, 0.3, 'g' + n, 2600);
    drive(b, 1.3);
    return [0, 1].map(c => {
      mix(w[c], b, 0, 0.8);
      return edges(SR, 0.0004, 0.05, w[c])[0];
    });
  };
  /** Uťatý dozvuk (gated reverb): hustý šum, rovná plocha a střih. */
  const gate = (len: number, a: number, s: string, top: number) =>
    [0, 1].map(c => {
      const x = white(((len + 0.3) * SR) | 0, rng(s + c));
      filt(x, [HP(280, 0.7, SR), LP(top, 0.6, SR), PK(3200, 0.9, -5, SR)]);
      for (let i = 0; i < x.length; i++) {
        const t = i / SR;
        x[i] *= a * (1 - E(-t / 0.005)) * E(-t / 0.55) * (t < len ? 1 : E(-(t - len) / 0.018));
      }
      return x;
    });
  const metal = (n: number, k: number, r: () => number) => {
    const o = new Float32Array(n),
      B = [205.3, 304.4, 369.6, 522.7, 540, 800].map(f => f * k),
      p = B.map(() => r());
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) o[i] += ((p[j] + (B[j] * i) / SR) % 1 < 0.5 ? 1 : -1) / 6;
    return o;
  };
  const hat = (len: number, d: number, s: string) => () => {
    const r = rng(s),
      n = (len * SR) | 0,
      x = metal(n, 1.62, r),
      w = white(n, r);
    mix(x, w, 0, 0.75);
    filt(x, [HP(6600, 0.8, SR), HP(6000, 0.6, SR), LP(11500, 0.7, SR)]);
    for (let i = 0; i < n; i++) x[i] *= E(-i / SR / d) * 0.75;
    return edges(SR, 0.0006, 0.02, x);
  };
  const kick = (end: number, dec: number, click: number, sweep: number, s: string) => () => {
    const r = rng(s);
    let p = 0;
    const x = env(0.45, t => {
      p += (TAU * (end + sweep * E(-t / 0.023) + sweep * 1.6 * E(-t / 0.0045))) / SR;
      return Math.sin(p) * 1.4 * (1 - E(-t / 0.0008)) * E(-t / dec) + (r() * 2 - 1) * click * E(-t / 0.003);
    });
    drive(x, 1.15);
    filt(x, [HP(38, 0.75, SR), LP(6500, 0.6, SR)]);
    return edges(SR, 0.0003, 0.08, gain(0.8, x)[0]);
  };
  const snare = (o: { body: number; crack: number; dec: number; gate: number; len: number; f: number; top: number }, s: string) => () => {
    const r = rng(s),
      n = (0.62 * SR) | 0,
      z = white(n, r);
    filt(z, [HP(1300, 0.7, SR), LP(o.top, 0.7, SR), PK(3400, 0.8, -4, SR)]);
    let p = 0,
      q = 0;
    const b = env(0.62, t => {
      p += (TAU * (o.f + 34 * E(-t / 0.012))) / SR;
      q += (TAU * (o.f * 1.83 + 20 * E(-t / 0.01))) / SR;
      return o.body * (Math.sin(p) * E(-t / 0.09) + 0.42 * Math.sin(q) * E(-t / 0.05)) * (1 - E(-t / 0.0006));
    });
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      b[i] += z[i] * (o.crack * E(-t / 0.011) + o.crack * 0.62 * E(-t / o.dec));
    }
    drive(b, 1.2);
    if (!o.gate) return edges(SR, 0.0003, 0.05, b);
    const g = gate(o.len, o.gate, s + 'g', 4700);
    return edges(
      SR,
      0.0003,
      0.05,
      ...g.map(x => {
        const y = new Float32Array(n);
        mix(y, x);
        mix(y, b);
        return y;
      })
    );
  };
  const DRUMS: Partial<Record<Drum, () => Arr[]>> = {
    // těla bubnů ladí s d moll (A, F, D), ať netahají falešný tón pod akordy
    kick: kick(55, 0.15, 0.3, 84, 'k1'),
    kickS: kick(55, 0.13, 0.1, 56, 'k2'),
    kickD: kick(57, 0.1, 0.5, 105, 'k3'),
    snare: snare({ body: 0.72, crack: 0.9, dec: 0.11, gate: 0.6, len: 0.27, f: 174.6, top: 8200 }, 's1'),
    snareS: snare({ body: 0.5, crack: 0.42, dec: 0.07, gate: 0.16, len: 0.14, f: 220, top: 6000 }, 's2'),
    snareD: snare({ body: 0.52, crack: 1, dec: 0.075, gate: 0.22, len: 0.09, f: 220, top: 9000 }, 's3'),
    rim: () => {
      const M = [
        [440, 0.7, 0.016],
        [1760, 1, 0.012],
        [2630, 0.4, 0.007]
      ];
      return edges(
        SR,
        0.0002,
        0.02,
        env(0.12, t => M.reduce((s, [f, a, d]) => s + a * Math.sin(TAU * f * t) * E(-t / d), 0) * 0.45)
      );
    },
    hat: hat(0.13, 0.026, 'h1'),
    hatO: hat(0.5, 0.15, 'h2'),
    clap: () => {
      const x = white((0.32 * SR) | 0, rng('clap'));
      filt(x, [BP(1250, 0.8, SR), HP(600, 0.7, SR)]);
      for (let i = 0; i < x.length; i++) {
        const t = i / SR;
        let e = 0;
        for (const b of [0, 0.0105, 0.0215]) if (t >= b) e = Math.max(e, E(-(t - b) / 0.0035));
        if (t > 0.032) e = Math.max(e, 0.85 * E(-(t - 0.032) / 0.075));
        x[i] *= e * 1.7;
      }
      return edges(SR, 0.0004, 0.05, x);
    },
    shaker: () => {
      const x = white((0.12 * SR) | 0, rng('shk'));
      filt(x, [BP(6200, 0.7, SR), HP(3500, 0.7, SR), LP(10500, 0.7, SR)]);
      for (let i = 0; i < x.length; i++) {
        const t = i / SR;
        x[i] *= t < 0.014 ? (t / 0.014) ** 2 : E(-(t - 0.014) / 0.028);
      }
      return edges(SR, 0.001, 0.02, x);
    },
    tomH: tom('tomH', 146.8),
    tomM: tom('tomM', 110),
    tomL: tom('tomL', 73.4),
    crash: () => {
      const r = rng('crash'),
        n = (1.9 * SR) | 0,
        m = metal((n / 2) | 0, 2.13, r);
      return [0, 1].map(c => {
        const x = white(n, r);
        mix(x, m, 0, c ? -0.5 : 0.5);
        filt(x, [HP(3300, 0.6, SR), PK(4200, 0.8, -4, SR), LP(10500, 0.6, SR)]);
        let a = 0.44,
          b = 0.36;
        const A = E(-1 / (0.12 * SR)),
          B = E(-1 / (0.55 * SR));
        for (let i = 0; i < n; i++) {
          x[i] *= a + b;
          a *= A;
          b *= B;
        }
        return edges(SR, 0.0015, 0.4, x)[0];
      });
    },
    swell: () =>
      [0, 1].map(c => {
        const n = (2.4 * SR) | 0,
          x = white(n, rng('sw' + c));
        let a = 0,
          b = 0;
        for (let i = 0; i < n; i++) {
          const t = i / n,
            k = 1 - E((-TAU * (700 + 6500 * t * t)) / SR);
          a += (x[i] - a) * k;
          b += (a - b) * k;
          x[i] = (a * 0.6 + (a - b)) * t ** 3.2;
        }
        filt(x, [HP(500, 0.7, SR)]);
        return edges(SR, 0.01, 0.03, x)[0];
      }),
    wood: () =>
      edges(
        SR,
        0.0003,
        0.02,
        env(0.16, t => (Math.sin(TAU * 880 * t) * E(-t / 0.022) + 0.5 * Math.sin(TAU * 2093 * t) * E(-t / 0.009)) * 0.6)
      ),
    // klapnutí klávesy magnetofonu
    clunk: () => {
      const r = rng('clunk'),
        x = arr(0.34, SR);
      const hit = (at: number, a: number, f: number) => {
        const h = env(
          0.12,
          t =>
            (Math.sin(TAU * f * t) * E(-t / 0.016) +
              0.6 * Math.sin(TAU * f * 2.7 * t) * E(-t / 0.008) +
              0.45 * Math.sin(TAU * f * 6.3 * t) * E(-t / 0.004) +
              (r() * 2 - 1) * 0.5 * E(-t / 0.003)) *
            a
        );
        mix(x, h, at * SR);
      };
      hit(0, 0.55, 190);
      hit(0.031, 0.3, 310);
      hit(0.088, 0.8, 128);
      filt(x, [LP(4200, 0.6, SR)]);
      return edges(SR, 0.0004, 0.04, x);
    },
    // lis: velký dosedne s výdechem vzduchu, malý jen klapne
    press: () => {
      const r = rng('press'),
        n = (0.66 * SR) | 0,
        z = filt(white(n, r), [HP(1500, 0.7, SR), LP(6800, 0.7, SR)]);
      let p = 0;
      const x = env(0.66, t => {
        p += (TAU * (55 + 66 * E(-t / 0.028))) / SR;
        return 1.2 * Math.sin(p) * E(-t / 0.13) * (1 - E(-t / 0.001));
      });
      for (const [f, a, d] of [
        [146.8, 0.34, 0.1],
        [233, 0.24, 0.085],
        [349, 0.2, 0.06],
        [587, 0.13, 0.04],
        [1100, 0.1, 0.022],
        [2150, 0.06, 0.012]
      ])
        ring(x, 0, (TAU * f) / SR, a, 0, 0, d * SR);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        x[i] += z[i] * (0.55 * E(-t / 0.0035) + (t > 0.12 ? 0.15 * (1 - E(-(t - 0.12) / 0.012)) * E(-(t - 0.12) / 0.1) : 0));
      }
      drive(x, 1.15);
      return edges(SR, 0.0003, 0.06, x);
    },
    pressS: () => {
      const r = rng('pressS'),
        n = (0.34 * SR) | 0,
        z = filt(white(n, r), [HP(1900, 0.7, SR), LP(7500, 0.7, SR)]),
        x = env(0.34, t => 0.5 * Math.sin(TAU * (174.6 * t + 0.5 * (1 - E(-t / 0.01)))) * E(-t / 0.03));
      for (const [f, a, d] of [
        [440, 0.4, 0.035],
        [702, 0.3, 0.028],
        [1290, 0.22, 0.018],
        [2380, 0.14, 0.01]
      ])
        ring(x, 0, (TAU * f) / SR, a, 0, 0, d * SR);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        x[i] += z[i] * (0.5 * E(-t / 0.003) + (t > 0.035 ? 0.3 * E(-(t - 0.035) / 0.03) : 0));
      }
      return edges(SR, 0.0003, 0.04, x);
    },
    heart: () => {
      let p = 0;
      return edges(
        SR,
        0.002,
        0.06,
        filt(
          env(0.3, t => {
            p += (TAU * (47 + 26 * E(-t / 0.03))) / SR;
            return Math.tanh(1.8 * Math.sin(p) * (1 - E(-t / 0.006)) * E(-t / 0.075));
          }),
          [HP(36, 0.7, SR), LP(420, 0.6, SR)]
        )
      );
    }
  };
  const half = SR / 2,
    MAKE: Record<string, (a: string, b: string) => Rec> = {
      // držený tón: smyčka po pěti půltónech, zbytek dožene rychlost přehrávání
      pad: (tone, m) => {
        const f = mtof(+m);
        return { sr: half, c: ensemble(half, f < 170 ? 131072 : 65536, f, TONE[tone as Tone], rng(tone + m)) };
      },
      ...N.MAKE,
      drum: n => (N.BIC[n] ? N.BIC[n]() : { sr: SR, c: nodc(SR, ...DRUMS[n as Drum]()) }),
      bell: m => ({ sr: SR, c: bell(mtof(+m)) }),
      ep: m => ({ sr: SR, c: ep(mtof(+m)) }),
      gtr: m => ({ sr: SR, c: [guitar(mtof(+m))] }),
      // brnknutí arpeggia: vyšší harmonické hasnou dřív, jako když se zavírá filtr
      pluck: m => {
        const f = mtof(+m),
          sr = half,
          o = arr(0.62, sr);
        for (let h = 1; h < 26 && f * h < 9000; h++)
          ring(
            o,
            0,
            (TAU * f * h) / sr,
            Math.abs(Math.sin(Math.PI * h * 0.31)) / h ** 0.9,
            h * 1.3,
            0.0012 * sr,
            (sr * 0.62) / (1 + h * 0.55 + (f * h) / 2600)
          );
        gain(0.5 / peak(o), o);
        return { sr, c: edges(sr, 0.0004, 0.12, o) };
      },
      // laděná trubka: volný ocelový nosník, výška jasná, vyšší módy neladné
      pipe: m => {
        const f = mtof(+m),
          sr = half,
          k = Math.min(1.25, (440 / f) ** 0.35),
          r = rng('pipe' + m);
        return {
          sr,
          c: edges(
            sr,
            0.0004,
            0.2,
            ...[-1, 1].map(s => {
              const o = arr(1.1, sr);
              [
                [1, 1, 0.42],
                [2.756, 0.5, 0.17],
                [5.404, 0.3, 0.07],
                [8.933, 0.14, 0.03]
              ].forEach(([q, a, d], j) => {
                if (f * q < 10500) ring(o, 0, (TAU * f * q * cents(s * (1.5 + j))) / sr, a * 0.42, s * j * 0.4, 0, d * k * sr);
              });
              mix(o, filt(white(250, r), [HP(1500, 0.7, sr)]).map((x, i) => x * E(-i / 45)) as Arr, 0, 0.22);
              return o;
            })
          )
        };
      },
      // dynamo: točivý bzukot laděný na d (73,5 Hz), smyčka 2 s navazuje přesně
      dyn: () => {
        const sr = half,
          n = sr * 2,
          r = rng('dyn');
        return {
          sr,
          c: [0, 1].map(c => {
            const x = new Float32Array(n),
              H: [number, number][] = [
                [147, 0.55],
                [294, 1],
                [295, 0.35],
                [441, 0.42],
                [588, 0.5],
                [589, 0.2],
                [882, 0.3],
                [1176, 0.22],
                [1178, 0.1],
                [1764, 0.12],
                [2352, 0.1],
                [3528, 0.05]
              ];
            for (const [b, a] of H) {
              const p = r() * TAU,
                w = (TAU * b) / n;
              for (let i = 0; i < n; i++) x[i] += a * Math.sin(w * i + p);
            }
            const z = filt(white(n, r), [BP(1900, 0.8, sr)], true);
            for (let i = 0; i < n; i++)
              x[i] =
                x[i] * (1 + 0.16 * Math.sin((TAU * 49 * i) / n) + 0.1 * Math.sin((TAU * 12 * i) / n + c)) +
                z[i] * 0.5 * (0.6 + 0.4 * Math.sin((TAU * 49 * i) / n));
            gain(0.16 / rms(x), x);
            return x;
          })
        };
      },
      hiss: () => ({
        sr: SR,
        c: [0, 1].map(c => {
          const x = white((SR * 3.1) | 0, rng('hiss' + c));
          filt(x, [HP(700, 0.5, SR), HS(4200, 5, SR), LP(10500, 0.6, SR)], true);
          gain(0.1 / rms(x), x);
          return x;
        })
      }),
      // kolísání pásky: pomalé plavání a drobné chvění v jedné desetivteřinové smyčce
      wobble: () => {
        const x = arr(10, half),
          P = [
            [2, 0.5],
            [3, 0.42],
            [5, 0.55],
            [7, 0.3],
            [11, 0.1],
            [61, 0.021],
            [97, 0.009]
          ];
        for (const [c, a] of P) {
          const w = (TAU * c) / x.length;
          for (let i = 0; i < x.length; i++) x[i] += a * Math.sin(w * i + c * 1.7);
        }
        return { sr: half, c: [x] };
      },
      wind: () => ({
        sr: half,
        c: [0, 1].map(c => {
          const x = pink((SR * 2.9) | 0, rng('wind' + c));
          filt(x, [HP(90, 0.5, half)], true);
          gain(0.15 / rms(x), x);
          return x;
        })
      }),
      // síťový brum 50 Hz a jemný bzukot zářivky
      hum: () => {
        const x = arr(1, SR),
          r = rng('hum'),
          H: [number, number][] = [
            [50, 0.5],
            [100, 1],
            [150, 0.34],
            [200, 0.4],
            [300, 0.3],
            [400, 0.13],
            [500, 0.1],
            [600, 0.09],
            [700, 0.05],
            [900, 0.045],
            [1100, 0.03],
            [1300, 0.02],
            [1500, 0.02]
          ];
        for (const [f, a] of H) {
          const p = r() * TAU;
          for (let i = 0; i < x.length; i++) x[i] += a * Math.sin((TAU * f * i) / SR + p);
        }
        gain(0.2 / rms(x), x);
        return { sr: SR, c: [x] };
      },
      // rozptyl deskového dozvuku (0,42 s); dlouhý chvost z něj dělají smyčky ve stroji. Jen jednou, do stran ho rozdělí stroj. Musí mít vzorkovačku kontextu
      ir: q => {
        const sr = +q,
          n = (sr * 0.42) | 0,
          r = rng('plate0'),
          o = new Float32Array(n);
        let a = 0,
          b = 0,
          k = 0,
          e = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          if (i % 32 === 0) k = 1 - Math.exp((-TAU * (2600 + 6200 * Math.exp(-t / 0.12))) / sr);
          a += (r() * 2 - 1 - a) * k;
          b += (a - b) * k;
          o[i] = b * (1 - Math.exp(-t / 0.009)) * 10 ** ((-3 * t) / 3) * (t < 0.17 ? 1 : Math.cos(((Math.PI / 2) * (t - 0.17)) / 0.25) ** 2);
        }
        const x = filt(o, [PK(420, 0.8, -2.5, sr), PK(3000, 0.8, -2, sr)]);
        for (const v of x) e += v * v;
        return { sr, c: [gain(1 / Math.sqrt(e), x)[0]] };
      },
      fx: (n, v) => FX[n].make(rng(n + '#' + v), +v),
      okl: n => O[n]()
    };
  return (k: string) => {
    const [a, b, c] = k.split(' ');
    return MAKE[a](b, c);
  };
}
const makeKey = bankKit(D, FX, nastrojeKit(D), smyckyKit(D));
/** Po kolika půltónech se nástroj peče; mezi tím ho dožene rychlost přehrávání. */
const STEP: Record<string, number> = { gtr: 2 },
  krok = (n: string) => STEP[n] || (n[3] === ' ' ? 5 : 3);
/** Kdo zaskočí, než se nástroj kraje dopeče. */
const ZA: Record<string, string> = {
  'pad vox': 'pad choir',
  'pad hum': 'pad cold',
  'pad reed': 'pad str',
  'pad choir': 'pad cold',
  'pad cold': 'pad warm',
  'pad str': 'pad warm',
  kyt: 'gtr',
  dom: 'gtr',
  bal: 'gtr',
  band: 'pluck',
  kant: 'pluck',
  dut: 'gtr',
  pizz: 'pluck',
  led: 'bell',
  pipe: 'bell',
  gtr: 'pluck',
  bell: 'pluck',
  ep: 'pluck',
  'drum kolej': 'drum rim',
  'drum metla': 'drum shaker',
  'drum kovad': 'drum pressS',
  'drum kopyto': 'drum wood',
  'drum cinel': 'drum hat',
  'drum dum': 'drum tomL',
  'drum tek': 'drum rim',
  'drum ka': 'drum rim',
  'drum tymp': 'drum tomL'
};

export class Bank {
  m = new Map<string, AudioBuffer>();
  miss = 0;
  /** Naostro: co chybí, objedná se vedle a zatím zaskočí nejbližší příbuzný. Bez toho (dílna) se peče hned. */
  lazy = false;
  private q = new Set<string>();
  private w: Worker = null;
  private wt: any = 0;
  private wait = new Map<string, (() => void)[]>();
  /** Základ, který zůstává v paměti napořád; zbytek (nástroje krajů, vzácné efekty) se časem uvolní. */
  private base = new Set<string>();
  private use = new Map<string, number>();
  /** Výbava kraje, kde hráč je: neuvolňuje se. */
  drz = new Set<string>();
  private put(k: string, { sr, c }: Rec) {
    const b = new AudioBuffer({ numberOfChannels: c.length, length: c[0].length, sampleRate: sr });
    c.forEach((x, i) => b.copyToChannel(x, i));
    this.m.set(k, b);
    this.use.set(k, performance.now());
    const l = this.wait.get(k);
    if (l) {
      this.wait.delete(k);
      l.forEach(f => f());
    }
    return b;
  }
  /** Je po ruce? Co není, to se objedná a hudba to zatím vynechá, než aby zastavila obraz. */
  ok(k: string) {
    if (this.m.has(k) || !this.lazy) return true;
    this.order([k]);
    return false;
  }
  /** Totéž pro tón: je po ruce buňka, ze které se přeladí? */
  near(n: string, m: number, step = krok(n)) {
    return this.ok(n + ' ' + Math.round(m / step) * step);
  }
  /** Tohle bude potřeba dřív než ostatní: předběhne frontu. */
  soon(ks: string[]) {
    const a = this.q.size ? ks.filter(k => this.q.has(k)) : [];
    if (a.length) {
      this.q = new Set([...a, ...this.q]);
      this.w?.postMessage(a);
    }
  }
  /** Objednat, a hned na začátek fronty. */
  order(ks: string[]) {
    if (ks.every(k => this.m.has(k) || this.q.has(k))) return;
    this.warm(ks);
    this.soon(ks);
  }
  /** Zavolá `f`, jakmile je zvuk hotový. Peče se vedle, takže obraz nestojí. */
  when(k: string, f: () => void) {
    if (this.m.has(k) || !this.lazy) {
      this.get(k);
      f();
      return;
    }
    const l = this.wait.get(k);
    if (l) l.push(f);
    else this.wait.set(k, [f]);
    this.warm([k]);
    this.soon([k]);
  }
  private chybi: Set<string> = null;
  /** Spustí `f` nasucho: místo zvuků, které tu ještě nejsou, dostane ticho, a vrátí se jejich seznam. */
  nasucho(f: () => void) {
    const S = (this.chybi = new Set<string>());
    try {
      f();
    } finally {
      this.chybi = null;
    }
    return [...S];
  }
  get(k: string) {
    let b = this.m.get(k);
    if (b) {
      if (!this.base.has(k)) this.use.set(k, performance.now());
      return b;
    }
    if (this.chybi && this.lazy) {
      this.chybi.add(k);
      return new AudioBuffer({ length: 1, sampleRate: k.startsWith('ir ') ? +k.slice(3) : 24000, numberOfChannels: 1 });
    }
    const z = this.lazy && this.m.get(ZA[k]);
    if (z) {
      this.order([k]);
      return z;
    }
    this.miss++;
    this.q.delete(k);
    return this.put(k, makeKey(k));
  }
  /** Tón nástroje: nejbližší upečená buňka a rychlost, kterou se doladí. */
  at(n: string, m: number): { b: AudioBuffer; r: number } {
    const step = krok(n),
      k = Math.round(m / step) * step,
      T = (q: number) => ({ b: this.get(n + ' ' + q), r: 2 ** ((m - q) / 12) });
    if (!this.lazy || this.chybi || this.m.has(n + ' ' + k)) return T(k);
    this.order([n + ' ' + k]);
    for (let i = step; i < step * 5; i += step) for (const q of [k - i, k + i]) if (this.m.has(n + ' ' + q)) return T(q);
    return ZA[n] ? this.at(ZA[n], m) : T(k);
  }
  pad(t: Tone, m: number) {
    return this.at('pad ' + t, m);
  }
  bell(m: number) {
    return this.at('bell', m);
  }
  ep(m: number) {
    return this.at('ep', m);
  }
  pluck(m: number) {
    return this.at('pluck', m);
  }
  gtr(m: number) {
    return this.at('gtr', m);
  }
  pipe(m: number) {
    return this.at('pipe', m);
  }
  drum(n: Drum) {
    return this.get('drum ' + n);
  }
  hiss() {
    return this.get('hiss');
  }
  wobble() {
    return this.get('wobble');
  }
  wind() {
    return this.get('wind');
  }
  hum() {
    return this.get('hum');
  }
  dyn() {
    return this.get('dyn');
  }
  ir(sr: number) {
    return this.get('ir ' + sr);
  }
  fx(n: string, v: number) {
    return this.get(`fx ${n} ${v % FX[n].n}`);
  }
  /** Zůstává v paměti napořád? */
  jeZaklad(k: string) {
    return this.base.has(k);
  }
  /** Paměť v bajtech; `extra` jen to, co se smí uvolnit. */
  size(extra = false) {
    let s = 0;
    for (const [k, b] of this.m) if (!extra || !this.base.has(k)) s += b.length * b.numberOfChannels * 4;
    return s;
  }
  /** Uvolní, co není ze základu a `age` vteřin to nikdo nehrál; když je toho přes `cap` bajtů, tak od nejstaršího i mladší. */
  trim(age: number, cap: number) {
    if (this.w || this.q.size) return;
    const t = performance.now(),
      x = [...this.m.keys()].filter(k => !this.base.has(k) && !this.drz.has(k)).sort((a, b) => this.use.get(a) - this.use.get(b));
    let s = this.size(true);
    for (const k of x) {
      const old = (t - this.use.get(k)) / 1000;
      if (old < 20 || (old < age && s < cap)) break;
      const b = this.m.get(k);
      s -= b.length * b.numberOfChannels * 4;
      this.m.delete(k);
      this.use.delete(k);
    }
  }
  /** Upéct předem, v daném pořadí. Ve vedlejším vlákně, aby se obraz nezasekl; když to prohlížeč nedovolí, po kouscích v hlavním. */
  warm(keys: string[], base = false) {
    if (base) keys.forEach(k => this.base.add(k));
    const ks = keys.filter(k => !this.m.has(k) && !this.q.has(k));
    if (!ks.length) return;
    ks.forEach(k => this.q.add(k));
    clearTimeout(this.wt);
    const slow = () => {
      this.w = null;
      const f = () => {
        const k = this.q.values().next().value;
        if (!k) return;
        this.q.delete(k);
        if (!this.m.has(k)) this.put(k, makeKey(k));
        setTimeout(f, 40);
      };
      f();
    };
    try {
      if (!this.w) {
        const u = URL.createObjectURL(
            new Blob(
              [
                `const D=(${dspKit})(),M=(${bankKit})(D,(${sfxKit})(D,${efektyKit},${krokyKit},${dalsiKit},${majakyKit},${nocniKit}),(${nastrojeKit})(D),(${smyckyKit})(D)),C=new MessageChannel(),H=new Set();let Q=[],on=0;C.port1.onmessage=()=>{const k=Q.shift();if(!k){on=0;return}if(!H.has(k)){H.add(k);const r=M(k);postMessage({k,r},[...new Set(r.c.map(x=>x.buffer))])}C.port2.postMessage(0)};onmessage=e=>{Q=[...new Set([...e.data,...Q])];if(!on){on=1;C.port2.postMessage(0)}}`
              ],
              { type: 'text/javascript' }
            )
          ),
          w = (this.w = new Worker(u));
        w.onmessage = ({ data: { k, r } }) => {
          URL.revokeObjectURL(u);
          this.q.delete(k);
          if (!this.m.has(k)) this.put(k, r);
          if (!this.q.size) {
            // chvíli počká, jestli nepřijde další objednávka
            clearTimeout(this.wt);
            this.wt = setTimeout(() => {
              if (this.q.size || this.w !== w) return;
              w.terminate();
              this.w = null;
            }, 4000);
          }
        };
        w.onerror = e => {
          e.preventDefault?.();
          w.terminate();
          slow();
        };
      }
      this.w.postMessage(ks);
    } catch {
      slow();
    }
  }
}

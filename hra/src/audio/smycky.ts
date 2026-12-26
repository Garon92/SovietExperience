// Smyčky věcí, které kolem hráče samy zní: oheň, trafo, hodiny, voda, jedoucí stroje… Každá navazuje sama na sebe bez švu.
import type { Arr, Dsp } from './dsp';
/** Uzavřená funkce, běží i ve vedlejším vlákně: zvenku smí jen to, co dostane. */
export function smyckyKit({ rng, BP, filt, gain, HP, HS, LP, mtof, PK, pink, ring, rms, SVF, TAU, white }: Dsp) {
  const S = 24000,
    E = Math.exp,
    sin = Math.sin,
    N = (s: number) => new Float32Array(Math.round(s * S)) as Arr,
    /** Pomalé vlnění, které se za smyčku přesně vrátí: [kolik cyklů, síla]. */
    vln = (n: number, seed: string, C: [number, number][]) => {
      const r = rng(seed),
        P = C.map(([c, a]) => [(TAU * c) / n, a, r() * TAU]);
      return (i: number) => {
        let y = 0;
        for (const [w, a, p] of P) y += a * sin(w * i + p);
        return y;
      };
    },
    /** Co přesahuje konec, přičte se na začátek. */
    sval = (x: Arr, n: number): Arr => {
      const o = x.slice(0, n) as Arr;
      for (let i = n; i < x.length; i++) o[i % n] += x[i];
      return o;
    },
    /** Srovná hlasitost po váhování K na `L` dB. */
    srovnej = (L: number, ...c: Arr[]) => {
      const w = c.map(x => filt(x.slice() as Arr, [HS(1681, 4, S), HP(38, 0.5, S)], true));
      gain(10 ** (L / 20) / rms(...w), ...c);
      return { sr: S, c };
    },
    praskot = (x: Arr, at: number, v: number, f: number, d: number, r: () => number) => {
      const n = Math.min(x.length - at, (d * S * 7) | 0),
        w = (TAU * f) / S,
        p = r() * TAU;
      let z = 0;
      for (let j = 0; j < n; j++) {
        z += (r() * 2 - 1 - z) * 0.7;
        x[at + j] += v * E(-j / S / d) * (sin(w * j + p) * 0.55 + z * 0.8) * Math.min(1, j / 4);
      }
    };
  const O: Record<string, () => { sr: number; c: Arr[] }> = {
    // plameny se třepou v hlubokém šumu, nad nimi v trsech praská dřevo
    ohen: () => {
      const r = rng('ohen'),
        n = 9 * S,
        a = vln(n, 'oh1', [[2, 0.2], [5, 0.16], [9, 0.12], [47, 0.16], [71, 0.13], [103, 0.1]]), // prettier-ignore
        b = vln(n, 'oh2', [[3, 0.25], [7, 0.2], [29, 0.15]]), // prettier-ignore
        lo = filt(white(n, r), [LP(150, 0.6, S), LP(320, 0.6, S)], true),
        hi = filt(white(n, r), [BP(2100, 0.55, S)], true),
        x = N(9.6);
      gain(0.2 / rms(lo), lo);
      gain(0.02 / rms(hi), hi);
      for (let i = 0; i < n; i++) x[i] = lo[i] * Math.max(0.1, 0.7 + a(i)) + hi[i] * Math.max(0, 0.6 + b(i));
      for (let k = 0; k < 46; k++) {
        const t = r() * n,
          m = r.int(2, 11),
          s = r() ** 2 * 0.5 + 0.08;
        for (let j = 0; j < m; j++) praskot(x, (t + r() * r() * 0.16 * S) | 0, s * (0.2 + r() ** 2), 800 * 7 ** r(), r.f(0.0004, 0.003), r);
      }
      for (let k = 0; k < 7; k++) {
        const t = (r() * n) | 0;
        ring(x, t, (TAU * r.f(170, 330)) / S, r.f(0.1, 0.26), 0, 8, 0.022 * S);
        praskot(x, t, r.f(0.3, 0.6), r.f(700, 1800), 0.006, r);
      }
      return srovnej(-30, sval(x, n));
    },
    // starý naftový agregát: dva válce, jeden trochu slabší, a nad tím plechy
    generator: () => {
      const r = rng('agregat'),
        n = 4 * S,
        h = vln(n, 'ag', [[1, 0.0012], [2, 0.0018], [3, 0.0007]]), // prettier-ignore
        x = N(4.4),
        z = N(4.4);
      for (let k = 0; k < 100; k++) {
        const i = (k / 25) * S,
          at = Math.max(0, (i + h(i) * S) | 0),
          v = (k % 2 ? 0.8 : 1) * r.f(0.92, 1.06);
        ring(x, at, (TAU * 74) / S, v, 0, 40, 0.02 * S);
        ring(x, at, (TAU * 151) / S, v * 0.5, 0.5, 16, 0.012 * S);
        ring(z, at + 60, (TAU * 1180) / S, 0.05 * v, 0, 4, 0.004 * S);
        ring(z, at + 60, (TAU * 2060) / S, 0.03 * v, 0, 4, 0.003 * S);
        praskot(z, at + 30, 0.1 * v, 700, 0.005, r);
        if (k % 4 === 1) praskot(z, at + 420, 0.07, 1900, 0.003, r);
      }
      for (let i = 0; i < n; i++) x[i] += z[i] + 0.05 * sin((TAU * 100 * i) / S) + 0.03 * sin((TAU * 300 * i) / S);
      return srovnej(-28, filt(sval(x, n), [LP(3600, 0.7, S), PK(420, 1, 3, S)], true));
    },
    trafo: () => {
      const n = 4 * S,
        x = N(4),
        z = filt(white(n, rng('koróna')), [HP(4200, 0.7, S)], true),
        H = [[100, 1], [200, 0.62], [300, 0.36], [400, 0.3], [500, 0.12], [600, 0.2], [800, 0.1], [1000, 0.06], [1200, 0.05]]; // prettier-ignore
      H.forEach(([f, a], k) => {
        const m = vln(n, 'trafo' + k, [[1 + (k % 3), 0.18], [2 + (k % 2), 0.1]]); // prettier-ignore
        for (let i = 0; i < n; i++) x[i] += a * (1 + m(i)) * sin((TAU * f * i) / S + k);
      });
      for (let i = 0; i < n; i++) x[i] += z[i] * 0.1 * Math.abs(sin((TAU * 50 * i) / S)) ** 6;
      return srovnej(-33, x);
    },
    // výbojka bzučí sto krát za vteřinu a co chvíli zaškobrtne
    neon: () => {
      const r = rng('neon'),
        n = 6 * S,
        x = N(6.2);
      let zap = 1,
        do_ = 0;
      for (let k = 0; k < 600; k++) {
        if (k >= do_) {
          zap = zap === 1 ? (r.ch(0.7) ? 0.5 : 0) : 1;
          do_ = k + (zap === 1 ? r.int(25, 150) : r.int(3, 16));
          if (zap === 1) praskot(x, k * 240, 0.5, 1500, 0.002, r);
        }
        if (!zap || (zap < 1 && r.ch(0.5))) continue;
        const v = r.f(0.85, 1.1);
        ring(x, k * 240, (TAU * 1240) / S, 0.3 * v, 0, 3, 0.0016 * S);
        ring(x, k * 240, (TAU * 2130) / S, 0.16 * v, 1, 2, 0.001 * S);
        ring(x, k * 240, (TAU * 300) / S, 0.24 * v, 0, 12, 0.004 * S);
      }
      return srovnej(-35, filt(sval(x, n), [LP(4200, 0.6, S)], true));
    },
    // kyvadlovky: tik a o kousek hlubší tak
    hodiny: () => {
      const r = rng('hodiny'),
        x = N(1.9);
      [0, 0.8].forEach((t, k) => {
        const a = (t * S) | 0,
          q = k ? 0.86 : 1;
        for (const [f, v, d] of [[2080, 0.5, 0.004], [3240, 0.24, 0.0024], [760, 0.3, 0.008], [310, 0.34, 0.02], [182, 0.16, 0.034]]) ring(x, a, (TAU * f * q) / S, v, 0, 3, d * S); // prettier-ignore
        praskot(x, a, 0.3, 1700 * q, 0.0012, r);
        ring(x, a + 700, (TAU * 1490 * q) / S, 0.05, 0, 3, 0.006 * S);
      });
      return srovnej(-39, sval(x, Math.round(1.6 * S)));
    },
    lednice: () => {
      const n = 8 * S,
        x = N(8),
        z = filt(white(n, rng('lednice')), [BP(900, 0.7, S)], true),
        H = [[50, 0.7], [100, 1], [150, 0.5], [200, 0.22], [250, 0.3], [350, 0.12], [450, 0.09], [650, 0.05]]; // prettier-ignore
      H.forEach(([f, a], k) => {
        const m = vln(n, 'led' + k, [[1 + k, 0.12], [3 + k, 0.08]]); // prettier-ignore
        for (let i = 0; i < n; i++) x[i] += a * (1 + m(i)) * sin((TAU * f * i) / S + k * 2);
      });
      for (let i = 0; i < n; i++) x[i] += z[i] * 0.22 * Math.max(0, sin((TAU * 25 * i) / S)) ** 3;
      return srovnej(-34, x);
    },
    // tekoucí voda: tisíce bublinek, každá se při prasknutí krátce rozezní
    voda: () => {
      const r = rng('voda'),
        n = 8 * S,
        x = N(8.4),
        z = filt(pink(n, r), [BP(700, 0.45, S)], true),
        a = vln(n, 'vo', [[2, 0.14], [3, 0.12], [7, 0.1]]); // prettier-ignore
      for (let k = 0; k < 2200; k++) {
        const f = 330 * 8 ** r(),
          d = (0.016 * 330 ** 0.4) / f ** 0.4,
          at = (r() * n) | 0,
          v = r() ** 2.4 * 0.5,
          m = Math.min(x.length - at, (d * S * 6) | 0),
          up = r.f(0.1, 0.9);
        let p = 0;
        for (let j = 0; j < m; j++) {
          p += (TAU * f * (1 + (up * j) / m)) / S;
          x[at + j] += v * E(-j / S / d) * sin(p);
        }
      }
      const o = sval(x, n);
      gain(0.5 / rms(z), z);
      gain(1 / rms(o), o);
      for (let i = 0; i < n; i++) o[i] = o[i] * (1 + a(i)) + z[i];
      return srovnej(-31, o);
    },
    // úl: šest včel bručí u česna, pět jich prolétá kolem
    vcely: () => {
      const n = 8 * S,
        o = N(8),
        r = rng('vcely');
      for (let k = 0; k < 11; k++) {
        const f0 = r.f(172, 246),
          fm = vln(n, 'vc' + k, [[1 + (k % 3), 0.05], [5 + k, 0.02], [17 + k * 2, 0.008]]), // prettier-ignore
          c = r() * n,
          w = r.f(0.3, 0.8) * S,
          v = k < 6 ? 0.16 : 0.5,
          cykl = Math.round((f0 * n) / S); // celý počet kmitů, ať smyčka navazuje
        let p = 0;
        // srovnání fáze: vlnění má nulový průměr jen přibližně, zbytek se rozpustí
        let sum = 0;
        for (let i = 0; i < n; i += 8) sum += fm(i) * 8;
        const oprava = sum / n;
        for (let i = 0; i < n; i++) {
          p += ((TAU * cykl) / n) * (1 + fm(i) - oprava);
          let d = Math.abs(i - c);
          d = Math.min(d, n - d);
          const a = k < 6 ? v : v * E(-0.5 * (d / w) ** 2);
          if (a < 0.002) continue;
          o[i] += a * (sin(p) + 0.6 * sin(2 * p) + 0.42 * sin(3 * p) + 0.2 * sin(4 * p) + 0.16 * sin(5 * p) + 0.07 * sin(7 * p));
        }
      }
      return srovnej(-35, filt(o, [HP(120, 0.7, S), PK(420, 1, 4, S)], true));
    },
    // průvan ve škvíře: dvě úzké rezonance se vznášejí s poryvem
    pruvan: () => {
      const n = 10 * S,
        z = white(n, rng('pruvan')),
        o = N(10),
        f = vln(n, 'pr1', [[1, 0.5], [3, 0.34], [5, 0.2], [11, 0.06]]), // prettier-ignore
        a = vln(n, 'pr2', [[2, 0.42], [3, 0.3], [7, 0.16]]), // prettier-ignore
        v1 = new SVF(S),
        v2 = new SVF(S),
        lo = new SVF(S);
      for (let kolo = 0; kolo < 2; kolo++)
        for (let i = 0; i < n; i++) {
          if (i % 16 === 0) {
            const c = 500 * 2 ** (f(i) * 0.75);
            v1.set(c, 16);
            v2.set(c * 2.03, 20);
            lo.set(230 * 2 ** (f(i) * 0.4), 0.8);
          }
          v1.run(z[i]);
          v2.run(z[i]);
          lo.run(z[i]);
          const g = Math.max(0, 0.42 + a(i)) ** 1.6;
          o[i] = v1.bp * 1.1 * g + v2.bp * 0.4 * g * g + lo.bp * (0.16 + 0.2 * g);
        }
      return srovnej(-33, o);
    },
    // kotel: hučí, probublává a plech v něm cinká teplem
    kotel: () => {
      const r = rng('kotel'),
        n = 8 * S,
        x = N(8.6),
        lo = filt(white(n, r), [LP(95, 0.8, S), LP(210, 0.7, S)], true),
        para = filt(white(n, r), [BP(2600, 0.6, S)], true),
        a = vln(n, 'ko', [[2, 0.18], [3, 0.14], [41, 0.1], [67, 0.08]]); // prettier-ignore
      gain(0.2 / rms(lo), lo);
      gain(0.012 / rms(para), para);
      for (let i = 0; i < n; i++) x[i] = lo[i] * (0.8 + a(i)) + para[i];
      for (let k = 0; k < 90; k++) {
        const f = r.f(120, 380),
          d = r.f(0.018, 0.05),
          at = (r() * n) | 0,
          v = r() ** 2 * 0.22;
        let p = 0;
        for (let j = 0; j < d * S * 5 && at + j < x.length; j++) {
          p += (TAU * f * (1 + j / S / d / 6)) / S;
          x[at + j] += v * E(-j / S / d) * sin(p) * Math.min(1, j / 40);
        }
      }
      for (let k = 0; k < 6; k++) {
        const at = (r() * n) | 0,
          f = r.f(1500, 2100);
        for (const [q, v, d] of [[1, 0.05, 0.03], [1.52, 0.03, 0.02], [2.31, 0.02, 0.012]]) ring(x, at, (TAU * f * q) / S, v, 0, 4, d * S); // prettier-ignore
      }
      return srovnej(-31, sval(x, n));
    },
    // rádio u sousedů: malý reproduktor hraje pořád tentýž valčík
    radio: () => {
      const Q = 60 / 104,
        n = Math.round(24 * Q * S),
        x = N(24 * Q + 0.6),
        M: [number, number, number][] = [[0, 1.5, 65], [1.5, 0.5, 64], [2, 1, 65], [3, 3, 69], [6, 1.5, 70], [7.5, 0.5, 69], [8, 1, 67], [9, 3, 74], [12, 1.5, 69], [13.5, 0.5, 67], [14, 1, 65], [15, 2, 64], [17, 1, 67], [18, 1, 65], [19, 1, 64], [20, 1, 61], [21, 2.6, 62]], // prettier-ignore
        A = ['50 57 62 65', '50 57 62 65', '43 58 62 67', '43 58 62 67', '50 57 62 65', '45 57 61 67', '45 57 61 64', '50 57 62 65'],
        ton = (t: number, d: number, m: number, v: number, hl: number) => {
          for (const c of [-6, 5]) {
            const f = mtof(m + c / 100),
              L = d * S;
            for (let h = 1; h <= hl && f * h < 5000; h++) {
              const w = (TAU * f * h) / S,
                k = (v * Math.abs(sin(Math.PI * h * 0.17))) / h ** 0.6,
                a = (t * S) | 0;
              for (let j = 0; j < L; j++) x[a + j] += k * Math.min(1, j / 500, (L - j) / 900) * sin(w * j + h);
            }
          }
        };
      for (const [t, d, m] of M) ton(t * Q, d * Q * 0.94, m, 0.3, 9);
      A.forEach((b, i) => {
        const [bas, ...ch] = b.split(' ').map(Number);
        ton(i * 3 * Q, Q * 0.7, bas, 0.4, 4);
        for (const s of [1, 2]) for (const m of ch) ton((i * 3 + s) * Q, Q * 0.35, m, 0.1, 5);
      });
      return srovnej(-31, filt(sval(x, n), [HP(300, 0.8, S), PK(1100, 1.2, 5, S), LP(2400, 0.7, S)], true));
    },
    // promítačka a filmový valčík z plátna: nahrávka kolísá, okénka klapou čtyřiadvacetkrát za vteřinu
    kino: () => {
      const Q = 60 / 132,
        n = Math.round(36 * Q * S),
        x = N(36 * Q + 0.6),
        r = rng('kino'),
        M: [number, number, number][] = [[0, 2, 69], [2, 1, 74], [3, 2, 77], [5, 1, 76], [6, 3, 74], [9, 2, 70], [11, 1, 74], [12, 2, 79], [14, 1, 77], [15, 3, 76], [18, 2, 69], [20, 1, 76], [21, 2, 79], [23, 1, 77], [24, 2, 74], [26, 1, 72], [27, 2, 70], [29, 1, 69], [30, 2, 73], [32, 1, 76], [33, 3, 74]], // prettier-ignore
        A = ['50 57 62 65', '50 57 62 65', '50 57 62 65', '43 58 62 67', '43 58 62 67', '48 58 64 67', '53 57 60 65', '45 58 61 67', '50 57 62 65', '43 58 62 67', '45 57 61 67', '50 57 62 65'], // prettier-ignore
        ton = (t: number, d: number, m: number, v: number, hl: number, e: number) => {
          const f = mtof(m),
            L = d * S,
            a = (t * S) | 0;
          for (let h = 1; h <= hl && f * h < 4200; h++) {
            const k = v / h ** e;
            for (let j = 0; j < L && a + j < x.length; j++)
              // převíječka táhne nerovně: celý film o osminu tónu plave
              x[a + j] +=
                k *
                Math.min(1, j / 700, (L - j) / 1100) *
                sin(h * ((TAU * f * j) / S + 9 * sin((TAU * 2 * (a + j)) / n) + 0.35 * sin((TAU * 38 * (a + j)) / n)) + h);
          }
        };
      for (const [t, d, m] of M) ton(t * Q, d * Q * 0.96, m, 0.3, 8, 0.9);
      A.forEach((b, i) => {
        const [bas, ...ch] = b.split(' ').map(Number);
        ton(i * 3 * Q, Q * 0.8, bas, 0.42, 4, 1);
        for (const s of [1, 2]) for (const m of ch) ton((i * 3 + s) * Q, Q * 0.4, m, 0.1, 5, 1);
      });
      const o = filt(sval(x, n), [HP(260, 0.8, S), PK(900, 1.1, 4, S), LP(1500, 0.7, S)], true),
        z = N(n / S + 0.2),
        K = Math.round((n / S) * 24);
      gain(1 / rms(o), o);
      for (let k = 0; k < K; k++) {
        const at = Math.round((k / K) * n) + r.int(0, 30),
          v = k % 2 ? 0.7 : 1;
        ring(z, at, (TAU * 610) / S, 0.5 * v, 0, 4, 0.004 * S);
        ring(z, at, (TAU * 1650) / S, 0.22 * v, 1, 3, 0.002 * S);
        praskot(z, at, 0.4 * v, 1100, 0.0018, r);
      }
      const y = filt(sval(z, n), [LP(3000, 0.7, S)], true);
      gain(0.6 / rms(y), y);
      for (let k = 0; k < 40; k++) praskot(y, (r() * (n - 300)) | 0, 2 * r() ** 3, 1800, 0.0007, r);
      for (let i = 0; i < n; i++) o[i] += y[i];
      return srovnej(-31, o);
    },
    // čtrnáct obrazovek: každá bručí půlsnímkem o chlup jinak, sem tam v jedné někdo mluví; pískání řádků je skoro nad sluchem
    obrazovky: () => {
      const sr = 2 * S,
        n = 6 * sr,
        r = rng('obrazovky'),
        x = new Float32Array(n) as Arr,
        rec = filt(white(n, r), [BP(700, 1.1, sr), BP(1300, 0.6, sr)], true),
        sum = filt(white(n, r), [HP(2500, 0.7, sr), LP(7000, 0.7, sr)], true),
        m = vln(n, 'tv', [[13, 0.4], [19, 0.4], [31, 0.3], [47, 0.25]]), // prettier-ignore
        g = vln(n, 'tv2', [[1, 0.5], [2, 0.4]]); // prettier-ignore
      for (let k = 0; k < 9; k++) {
        const f = r() * TAU,
          a = r.f(0.6, 1);
        for (const [h, v] of [[1, 0.5], [2, 1], [3, 0.4], [4, 0.5], [6, 0.24], [8, 0.12]]) for (let i = 0; i < n; i++) x[i] += (a * v * sin((TAU * 50 * h * i) / sr + f * h)) / 9; // prettier-ignore
      }
      gain(1 / rms(x), x);
      gain(1 / rms(rec), rec);
      gain(0.1 / rms(sum), sum);
      for (let i = 0; i < n; i++) x[i] += rec[i] * 0.5 * Math.max(0, m(i)) * Math.max(0, 0.3 + g(i)) + sum[i] + 0.02 * sin((TAU * 15625 * i) / sr);
      const w = filt(x.slice() as Arr, [HS(1681, 4, sr), HP(38, 0.5, sr)], true);
      gain(10 ** (-34 / 20) / rms(w), x);
      return { sr, c: [x] };
    },
    // krátké vlny: šum se převaluje, dva hvizdy se míjejí a pod nimi někdo klíčuje
    kratke: () => {
      const n = 14 * S,
        r = rng('kratke'),
        z = white(n, r),
        o = N(14),
        c = vln(n, 'kr1', [[1, 0.5], [3, 0.3], [4, 0.2]]), // prettier-ignore
        a = vln(n, 'kr2', [[2, 0.25], [5, 0.2], [9, 0.12]]), // prettier-ignore
        v = new SVF(S);
      for (let kolo = 0; kolo < 2; kolo++)
        for (let i = 0; i < n; i++) {
          if (i % 32 === 0) v.set(1150 * 2 ** (c(i) * 0.7), 0.9);
          v.run(z[i]);
          o[i] = v.bp * Math.max(0.15, 0.75 + a(i)) * 0.5;
        }
      [
        [1480, 320, 1, 0.05],
        [760, 210, 2, 0.045]
      ].forEach(([f, d, k, g], q) => {
        // hvizd se za smyčku vrátí přesně tam, odkud vyšel
        const C = Math.round((f * n) / S);
        for (let i = 0; i < n; i++)
          o[i] += g * (0.55 + 0.45 * sin((TAU * (k + 1) * i) / n + q * 2)) * sin((TAU * C * i) / n + ((d * n) / (S * k)) * sin((TAU * k * i) / n));
      });
      let t = 0.6;
      for (const q of '-.. . .-..  -.. . -..  '.repeat(2)) {
        const d = q === '-' ? 0.2 : q === '.' ? 0.07 : 0.16;
        if (q !== ' ')
          for (let j = 0; j < d * S; j++) {
            const i = ((t * S) | 0) + j;
            if (i < n) o[i] += 0.075 * sin((TAU * 640 * j) / S) * Math.min(1, j / 90, (d * S - j) / 90);
          }
        t += d + 0.07;
      }
      return srovnej(-32, filt(o, [HP(280, 0.7, S), LP(2700, 0.8, S)], true));
    },
    // prázdné pódium pod proudem: brum aparatury a zpětná vazba, která se nadechne a zase poleví
    jeviste: () => {
      const n = 12 * S,
        x = N(12),
        z = filt(white(n, rng('jeviste')), [BP(1400, 0.6, S)], true),
        g = vln(n, 'jv', [[1, 0.5], [2, 0.42], [3, 0.2]]); // prettier-ignore
      for (const [f, a] of [[50, 0.5], [100, 1], [150, 0.35], [200, 0.4], [300, 0.22], [400, 0.08]]) for (let i = 0; i < n; i++) x[i] += a * sin((TAU * f * i) / S + f); // prettier-ignore
      gain(0.6 / rms(z), z);
      for (const [f, a, q] of [
        [440, 0.75, 0],
        [587.25, 0.3, 1.7]
      ]) {
        const C = Math.round((f * n) / S);
        for (let i = 0; i < n; i++) x[i] += a * Math.max(0, g(((i + q * S) % n) | 0)) ** 1.5 * sin((TAU * C * i) / n + 0.6 * sin((TAU * 7 * i) / n));
      }
      for (let i = 0; i < n; i++) x[i] += 0.16 * z[i];
      return srovnej(-34, filt(x, [LP(2600, 0.7, S)], true));
    },
    // zvon se ve větru nehne, jen hučí: moly se pomalu tlučou samy se sebou
    zvonice: () => {
      const n = 12 * S,
        o = N(12),
        z = white(n, rng('zvonice')),
        w = vln(n, 'zv', [[1, 0.4], [2, 0.3], [5, 0.12]]), // prettier-ignore
        v = new SVF(S);
      [
        [73.4, 1],
        [146.8, 0.9],
        [174.6, 0.55],
        [220, 0.4],
        [293.7, 0.5],
        [370, 0.12],
        [440, 0.16]
      ].forEach(([f, a], k) => {
        const C = Math.round((f * n) / S),
          m = vln(n, 'zvm' + k, [[1 + (k % 4), 0.3], [3 + (k % 3), 0.22]]); // prettier-ignore
        for (let i = 0; i < n; i++) o[i] += a * (0.55 + m(i)) * (sin((TAU * C * i) / n + k) + 0.6 * sin((TAU * (C + 5 + k) * i) / n));
      });
      gain(1 / rms(o), o);
      for (let kolo = 0; kolo < 2; kolo++)
        for (let i = 0; i < n; i++) {
          if (i % 32 === 0) v.set(330 * 2 ** (w(i) * 0.8), 1.1);
          v.run(z[i]);
          if (kolo) o[i] += v.bp * Math.max(0, 0.5 + w(i)) * 0.75;
        }
      return srovnej(-33, filt(o, [LP(1800, 0.7, S)], true));
    },
    // vítr listuje papírem: třepotání v závanech, mezi nimi nic
    papir: () => {
      const n = 10 * S,
        r = rng('papir'),
        z = filt(white(n, r), [HP(850, 0.7, S), BP(2300, 0.45, S)], true),
        lo = filt(white(n, r), [BP(340, 0.7, S)], true),
        g = vln(n, 'pa1', [[1, 0.4], [2, 0.36], [5, 0.22], [7, 0.16]]), // prettier-ignore
        o = N(10),
        // každé třepnutí má jinou délku i sílu; poslední se dopočítá, ať smyčka navazuje
        T: number[] = [0];
      while (T[T.length - 1] < n) T.push(T[T.length - 1] + r.f(0.036, 0.1) * S);
      const k = n / T[T.length - 1];
      let q = 0,
        s = 0.5;
      gain(1 / rms(z), z);
      gain(0.55 / rms(lo), lo);
      for (let i = 0; i < n; i++) {
        while (i >= T[q + 1] * k) (q++, (s = r.f(0.25, 1)));
        const u = (i - T[q] * k) / ((T[q + 1] - T[q]) * k),
          v = Math.max(0, 0.28 + g(i)) ** 1.4;
        o[i] = z[i] * s * v * E(-u * 3.4) * Math.min(1, u * 22) + lo[i] * (0.12 + 0.5 * v);
      }
      return srovnej(-33, filt(o, [LP(5200, 0.7, S)], true));
    },
    // uliční tlampač na drátě: brum a šum, hlášení do něj přijdou zaživa
    reproduktor: () => {
      const n = 6 * S,
        x = N(6),
        r = rng('tlampac'),
        z = filt(white(n, r), [BP(1700, 0.9, S)], true);
      for (const [f, a] of [[300, 0.3], [500, 0.2], [700, 0.13], [900, 0.08], [1300, 0.05]]) for (let i = 0; i < n; i++) x[i] += a * sin((TAU * f * i) / S + f); // prettier-ignore
      for (let i = 0; i < n; i++) x[i] = x[i] * 0.5 + z[i] * 0.4;
      for (let k = 0; k < 14; k++) praskot(x, (r() * (n - 400)) | 0, r() * 0.9, 1400, 0.001, r);
      return srovnej(-37, x);
    },
    // kola na kolejích: hluboké dunění, zpěv oceli a šustění vzduchu pod vagonem
    v_valeni: () => {
      const r = rng('valeni'),
        n = 7 * S,
        lo = filt(white(n, r), [LP(140, 0.7, S), PK(62, 1.4, 7, S)], true),
        mi = filt(pink(n, r), [BP(310, 0.8, S), PK(420, 2.5, 6, S)], true),
        hi = filt(pink(n, r), [BP(2300, 0.5, S)], true),
        x = N(7.3),
        a = vln(n, 'va1', [[2, 0.14], [5, 0.12], [11, 0.1], [31, 0.09]]), // prettier-ignore
        b = vln(n, 'va2', [[1, 0.3], [3, 0.3], [4, 0.2]]); // prettier-ignore
      gain(0.17 / rms(lo), lo);
      gain(0.055 / rms(mi), mi);
      gain(0.016 / rms(hi), hi);
      for (let i = 0; i < n; i++) {
        // ocel občas zazpívá v oblouku
        const z = Math.max(0, b(i) - 0.25);
        x[i] =
          lo[i] * (0.85 + a(i)) +
          mi[i] * (0.8 + a(i)) +
          hi[i] +
          z * 0.012 * (sin((TAU * 1171 * i) / S + 2 * sin((TAU * 2 * i) / n)) + 0.6 * sin((TAU * 1743 * i) / S));
      }
      for (let k = 0; k < 16; k++) ring(x, (r() * n) | 0, (TAU * r.f(48, 82)) / S, r.f(0.05, 0.16), 0, 60, 0.07 * S);
      return srovnej(-29, sval(x, n));
    },
    // kotel pod parou: sykot ventilu, vaření a občas kapka na plotnu
    v_kotel: () => {
      const r = rng('kotelv'),
        n = 6 * S,
        s1 = filt(white(n, r), [HP(1800, 0.6, S), LP(6800, 0.6, S)], true),
        s2 = filt(white(n, r), [BP(420, 1.1, S)], true),
        s3 = filt(white(n, r), [LP(90, 0.8, S)], true),
        a = vln(n, 'ko1', [[1, 0.25], [3, 0.2], [7, 0.12]]), // prettier-ignore
        b = vln(n, 'ko2', [[19, 0.3], [27, 0.3], [41, 0.2]]), // prettier-ignore
        x = N(6.4);
      gain(0.045 / rms(s1), s1);
      gain(0.05 / rms(s2), s2);
      gain(0.07 / rms(s3), s3);
      for (let i = 0; i < n; i++) x[i] = s1[i] * Math.max(0.15, 0.6 + a(i)) + s2[i] * Math.max(0, 0.5 + b(i)) + s3[i];
      for (let k = 0; k < 9; k++) praskot(x, (r() * n) | 0, r.f(0.05, 0.14), r.f(1400, 3200), 0.02, r);
      return srovnej(-33, filt(sval(x, n), [LP(7000, 0.6, S)], true));
    },
    // dvanáct válců na volnoběh: nerovné rány, pod nimi dlouhá vlna skříně
    v_diesel: () => {
      const r = rng('dieselv'),
        n = 5 * S,
        x = N(5.5),
        z = N(5.5),
        P = [1, 0.8, 0.93, 0.74, 0.97, 0.7, 1.04, 0.82, 0.9, 0.77, 0.95, 0.72],
        sum = filt(pink(n, r), [BP(760, 0.6, S)], true),
        a = vln(n, 'dv', [[2, 0.12], [3, 0.1], [7, 0.08]]); // prettier-ignore
      gain(0.03 / rms(sum), sum);
      // 192 zápalů na smyčku, 38 za vteřinu
      for (let k = 0; k < 192; k++) {
        const at = Math.max(0, ((k / 192) * n + r.f(-0.0009, 0.0009) * S) | 0),
          v = P[k % 12] * r.f(0.92, 1.06);
        ring(x, at, (TAU * 57) / S, v * 0.9, 0, 50, 0.032 * S);
        ring(x, at, (TAU * 114) / S, v * 0.6, 0.4, 24, 0.018 * S);
        ring(x, at, (TAU * 243) / S, v * 0.26, 0.2, 14, 0.009 * S);
        ring(z, at + 40, (TAU * 890) / S, v * 0.05, 0, 5, 0.004 * S);
        if (k % 12 === 5) praskot(z, at + 90, 0.07, 1500, 0.004, r);
      }
      for (let i = 0; i < n; i++) x[i] = x[i] * (0.9 + a(i)) + z[i] + sum[i];
      return srovnej(-27, filt(sval(x, n), [LP(3800, 0.7, S), PK(180, 1, 3, S)], true));
    },
    // turbína: dva čisté tóny, které spolu lehce zápolí, a vzduch v lopatkách
    v_turbo: () => {
      const r = rng('turbo'),
        n = 4 * S,
        h = filt(white(n, r), [BP(2900, 1.2, S)], true),
        v = filt(white(n, r), [BP(900, 0.7, S)], true),
        a = vln(n, 'tu', [[1, 0.1], [3, 0.12], [13, 0.08]]), // prettier-ignore
        x = N(4);
      gain(0.03 / rms(h), h);
      gain(0.03 / rms(v), v);
      for (let i = 0; i < n; i++) {
        const t = i / S;
        x[i] =
          (1 + a(i)) * (0.05 * sin(TAU * 1460 * t) + 0.034 * sin(TAU * 1463.5 * t + 1) + 0.018 * sin(TAU * 2920 * t) + 0.024 * sin(TAU * 730 * t)) +
          h[i] +
          v[i];
      }
      return srovnej(-32, x);
    },
    // motor drezíny: dva válce, každý jde jinak, občas vynechá a kapota na něm drnčí
    v_motorak: () => {
      const r = rng('motorak'),
        n = 4 * S,
        x = N(4.5),
        z = N(4.5),
        sum = filt(pink(n, r), [BP(900, 0.6, S)], true),
        a = vln(n, 'mo', [[1, 0.2], [3, 0.14], [5, 0.1]]); // prettier-ignore
      gain(0.022 / rms(sum), sum);
      for (let k = 0; k < 56; k++) {
        const at = Math.max(0, ((k / 56) * n + r.f(-0.005, 0.005) * S) | 0),
          v = (k % 2 ? 0.62 : 1) * r.f(0.82, 1.1) * (k % 19 === 9 ? 0.12 : 1);
        ring(x, at, (TAU * 84) / S, v * 0.8, 0, 40, 0.024 * S);
        ring(x, at, (TAU * 171) / S, v * 0.5, 0.4, 20, 0.015 * S);
        ring(x, at, (TAU * 430) / S, v * 0.2, 0.2, 10, 0.008 * S);
        praskot(z, at + 70 + ((r() * 260) | 0), 0.07 * v, r.f(1300, 2500), 0.006, r);
        if (k % 2) ring(z, at + 190, (TAU * 1260) / S, v * 0.05, 0, 6, 0.014 * S);
        if (k % 19 === 10) praskot(x, at, 0.8, 300, 0.012, r);
      }
      for (let i = 0; i < n; i++) x[i] = x[i] * (0.85 + a(i)) + z[i] * (0.8 + 1.4 * a(i)) + sum[i];
      return srovnej(-28, filt(sval(x, n), [LP(4600, 0.7, S), PK(150, 1, 3, S)], true));
    },
    // ruční drezína: páka nahoru a dolů, skřípe čep, cvaká rohatka a lomoz rámu
    v_pumpa: () => {
      const r = rng('pumpa'),
        n = 4 * S,
        x = N(4.8),
        z = N(4.8);
      for (let k = 0; k < 4; k++) {
        const t0 = k * S,
          f0 = k % 2 ? 236 : 318;
        let p = 0;
        for (let i = 0; i < 0.62 * S; i++) {
          const u = i / (0.62 * S);
          p += (TAU * f0 * (1 + 0.28 * u + 0.02 * sin(u * 40))) / S;
          const w = ((p / TAU) % 1) * 2 - 1;
          z[t0 + i] += w * w * w * sin(Math.PI * u) ** 2 * (0.5 + 0.5 * sin(u * 95 + 2 * sin(u * 17))) * (k % 2 ? 0.3 : 0.42);
        }
        ring(x, (t0 + 0.66 * S) | 0, (TAU * 128) / S, 0.55, 0, 30, 0.045 * S);
        praskot(x, (t0 + 0.66 * S) | 0, 0.4, 900, 0.007, r);
        for (let j = 0; j < 6; j++) praskot(x, (t0 + (0.08 + j * 0.095) * S) | 0, 0.1, 2300, 0.0022, r);
        for (let j = 0; j < 5; j++) praskot(x, (t0 + r() * 0.95 * S) | 0, r.f(0.05, 0.16), r.f(380, 900), 0.012, r);
      }
      const q = filt(z, [BP(1050, 0.8, S), LP(3400, 0.7, S)]);
      for (let i = 0; i < x.length; i++) x[i] += q[i] * 1.5;
      return srovnej(-31, sval(x, n));
    },
    // dva lodní diesely kolosu: hluboké nerovné dunění, které je víc cítit než slyšet, a ventilátory
    v_kolos: () => {
      const r = rng('kolosv'),
        n = 6 * S,
        x = N(6.6),
        z = N(6.6),
        P = [1, 0.86, 0.95, 0.78, 1.05, 0.82, 0.92, 0.88],
        v1 = filt(pink(n, r), [BP(420, 0.5, S)], true),
        lo = filt(white(n, r), [LP(75, 0.8, S)], true),
        a = vln(n, 'kl1', [[1, 0.16], [2, 0.12], [5, 0.08]]), // prettier-ignore
        b = vln(n, 'kl2', [[2, 0.2], [3, 0.16]]); // prettier-ignore
      gain(0.045 / rms(v1), v1);
      gain(0.08 / rms(lo), lo);
      // dva motory: 144 a 141 ran na smyčku, tak se do sebe pomalu zakusují
      for (const [m, w] of [
        [144, 1],
        [141, 0.8]
      ])
        // prettier-ignore
        for (let k = 0; k < m; k++) {
          const at = Math.max(0, ((k / m) * n + r.f(-0.0014, 0.0014) * S) | 0),
            v = w * P[k % 8] * r.f(0.92, 1.06);
          ring(x, at, (TAU * 41) / S, v * 1.0, 0, 90, 0.05 * S);
          ring(x, at, (TAU * 82) / S, v * 0.72, 0.3, 40, 0.032 * S);
          ring(x, at, (TAU * 163) / S, v * 0.34, 0.2, 20, 0.014 * S);
          ring(z, at + 60, (TAU * 610) / S, v * 0.05, 0, 6, 0.005 * S);
        }
      for (let i = 0; i < n; i++) {
        const t = i / S;
        x[i] = x[i] * (0.85 + a(i)) + z[i] + v1[i] * (0.9 + b(i)) + lo[i] + 0.02 * sin(TAU * 291 * t) * (1 + b(i)) + 0.012 * sin(TAU * 582 * t + 1);
      }
      return srovnej(-26, filt(sval(x, n), [LP(3000, 0.7, S), PK(90, 1, 3, S)], true));
    },
    // trakční motory pod podlahou: kvílení, které stoupá s rychlostí, a zuby převodů
    v_trakce: () => {
      const r = rng('trakce'),
        n = 5 * S,
        h = filt(white(n, r), [BP(1500, 1.4, S)], true),
        a = vln(n, 'tr1', [[1, 0.16], [2, 0.14], [7, 0.08]]), // prettier-ignore
        b = vln(n, 'tr2', [[3, 0.25], [4, 0.2]]), // prettier-ignore
        x = N(5);
      gain(0.02 / rms(h), h);
      for (let i = 0; i < n; i++) {
        const t = i / S,
          m = 1 + 0.35 * sin(TAU * 26 * t);
        x[i] =
          (1 + a(i)) *
            (0.05 * sin(TAU * 420 * t) + 0.036 * sin(TAU * 422.4 * t + 1) + 0.03 * sin(TAU * 840 * t) * m + 0.02 * sin(TAU * 1264 * t + 2)) +
          (0.7 + b(i)) * 0.014 * sin(TAU * 1900 * t) * m +
          h[i] * (0.6 + b(i));
      }
      return srovnej(-33, filt(x, [LP(4200, 0.7, S)], true));
    },
    // tuny pancíře: trup duní jako sud, pláty a řetězy o sebe klepou
    v_pancir: () => {
      const r = rng('pancirv'),
        n = 7 * S,
        x = N(7.8),
        lo = filt(white(n, r), [BP(47, 2.2, S)], true),
        mi = filt(white(n, r), [BP(92, 3, S)], true),
        a = vln(n, 'pn1', [[1, 0.24], [3, 0.2], [5, 0.15]]); // prettier-ignore
      gain(0.14 / rms(lo), lo);
      gain(0.07 / rms(mi), mi);
      for (let i = 0; i < n; i++) x[i] = lo[i] * (0.85 + a(i)) + mi[i] * (0.8 - a(i));
      for (let k = 0; k < 15; k++) {
        const t = r() * n,
          f = r.pick([212, 337, 518, 266]);
        for (let j = 0, m = r.int(2, 6); j < m; j++) {
          const at = (t + j * r.f(0.05, 0.11) * S) | 0,
            v = r.f(0.03, 0.1) * 0.8 ** j;
          ring(x, at, (TAU * f) / S, v, 0, 5, 0.05 * S);
          ring(x, at, (TAU * f * 2.76) / S, v * 0.5, 0, 4, 0.02 * S);
          praskot(x, at, v * 1.1, 1500, 0.003, r);
        }
      }
      return srovnej(-29, filt(sval(x, n), [LP(4800, 0.6, S)], true));
    },
    // brzdy: litinové špalky na obručích
    v_brzda: () => {
      const r = rng('brzda'),
        n = 5 * S,
        h = filt(white(n, r), [BP(2600, 0.8, S)], true),
        lo = filt(white(n, r), [BP(320, 1, S)], true),
        a = vln(n, 'br1', [[1, 0.3], [2, 0.25], [5, 0.2]]), // prettier-ignore
        b = vln(n, 'br2', [[2, 0.35], [3, 0.3]]), // prettier-ignore
        f = vln(n, 'br3', [[1, 0.0015], [2, 0.001]]), // prettier-ignore
        x = N(5);
      gain(0.035 / rms(h), h);
      gain(0.05 / rms(lo), lo);
      for (let i = 0; i < n; i++) {
        const t = i / S,
          d = f(i) * 900,
          k = 0.6 + 0.4 * sin(TAU * 31 * t + 3 * sin(TAU * 2 * t));
        x[i] =
          Math.max(0, 0.5 + a(i)) * k * (0.05 * sin(TAU * 1860 * t + d) + 0.03 * sin(TAU * 2790 * t + 1.5 * d)) +
          Math.max(0, 0.4 + b(i)) * 0.045 * sin(TAU * 1240 * t + d * 0.7) * k +
          h[i] * (0.7 + 0.5 * a(i)) +
          lo[i];
      }
      return srovnej(-32, x);
    },
    // agregát elektrárny za přepážkou: brum padesáti hertzů a klidné dvě rány za vteřinu navíc
    v_agregat: () => {
      const r = rng('agregatv'),
        n = 4 * S,
        x = N(4.4),
        a = vln(n, 'av', [[1, 0.1], [3, 0.08]]); // prettier-ignore
      for (let k = 0; k < 72; k++) {
        const at = ((k / 72) * n) | 0,
          v = (k % 3 ? 0.8 : 1) * r.f(0.94, 1.05);
        ring(x, at, (TAU * 72) / S, v * 0.36, 0, 40, 0.03 * S);
        ring(x, at, (TAU * 218) / S, v * 0.12, 0, 14, 0.01 * S);
      }
      for (let i = 0; i < n; i++) {
        const t = i / S;
        x[i] += (1 + a(i)) * (0.1 * sin(TAU * 50 * t) + 0.12 * sin(TAU * 100 * t + 1) + 0.05 * sin(TAU * 150 * t) + 0.045 * sin(TAU * 300 * t + 2));
      }
      return srovnej(-32, filt(sval(x, n), [LP(2400, 0.7, S)], true));
    },
    // cisterna: tuny nafty se převalují od čela k čelu
    v_nadrz: () => {
      const r = rng('nadrzv'),
        n = 9 * S,
        x = N(9.8),
        s = filt(white(n, r), [BP(260, 0.9, S)], true),
        q = filt(white(n, r), [BP(900, 1.2, S)], true),
        a = vln(n, 'na1', [[2, 0.5], [3, 0.4]]), // prettier-ignore
        b = vln(n, 'na2', [[5, 0.4], [7, 0.4]]); // prettier-ignore
      gain(0.08 / rms(s), s);
      gain(0.03 / rms(q), q);
      for (let i = 0; i < n; i++) x[i] = s[i] * Math.max(0.05, 0.4 + a(i)) + q[i] * Math.max(0, b(i) + 0.2 * a(i));
      for (let k = 0; k < 26; k++) {
        // bubliny a pleskání o přepážku
        const at = (r() * n) | 0,
          f = r.f(180, 520);
        for (let i = 0; i < 0.09 * S; i++)
          x[at + i] += r.f(0.9, 1) * 0.07 * sin((TAU * f * (1 + (1.6 * i) / (0.09 * S)) * i) / S) * E(-i / (0.026 * S)) * Math.min(1, i / 60);
      }
      for (let k = 0; k < 4; k++) ring(x, (((k + 0.4) / 4) * n) | 0, (TAU * r.f(66, 84)) / S, 0.3, 0, 200, 0.16 * S);
      return srovnej(-32, sval(x, n));
    },
    // kuchyně za jízdy: sklenice v držácích, příbory a hrnce na hácích
    v_nadobi: () => {
      const r = rng('nadobi'),
        n = 8 * S,
        x = N(8.8);
      for (let k = 0; k < 30; k++) {
        const t = r() * n,
          sklo = r() < 0.6,
          f = sklo ? r.f(2100, 4300) : r.f(620, 1300),
          m = r.int(1, sklo ? 7 : 3);
        for (let j = 0; j < m; j++) {
          const at = (t + j * r.f(0.045, 0.075) * S) | 0,
            v = r.f(0.03, 0.13) * 0.82 ** j;
          ring(x, at, (TAU * f) / S, v, 0, 3, (sklo ? 0.07 : 0.16) * S);
          ring(x, at, (TAU * f * (sklo ? 2.31 : 2.72)) / S, v * 0.4, 0, 3, (sklo ? 0.03 : 0.06) * S);
          if (!sklo) praskot(x, at, v, 1900, 0.003, r);
        }
      }
      return srovnej(-38, sval(x, n));
    },
    // řetězy, hák a volné nářadí
    v_retezy: () => {
      const r = rng('retezy'),
        n = 7 * S,
        x = N(7.8);
      for (let k = 0; k < 9; k++) {
        const t = r() * n;
        for (let j = 0, m = r.int(5, 14); j < m; j++) {
          const at = (t + j * r.f(0.02, 0.06) * S) | 0,
            f = r.f(1100, 2700),
            v = r.f(0.02, 0.09);
          ring(x, at, (TAU * f) / S, v, 0, 3, 0.028 * S);
          ring(x, at, (TAU * f * 1.62) / S, v * 0.6, 0, 3, 0.018 * S);
          praskot(x, at, v * 0.6, 3000, 0.0014, r);
        }
        if (k % 3 === 0) {
          ring(x, (t + 0.3 * S) | 0, (TAU * 118) / S, 0.24, 0, 20, 0.09 * S);
          ring(x, (t + 0.3 * S) | 0, (TAU * 402) / S, 0.12, 0, 8, 0.12 * S);
        }
      }
      return srovnej(-37, sval(x, n));
    },
    // topení v parních trubkách: tiché syčení a cvakání, jak se kov roztahuje
    v_trubky: () => {
      const r = rng('trubky'),
        n = 10 * S,
        x = N(10.8),
        s = filt(white(n, r), [HP(2600, 0.6, S), LP(7000, 0.6, S)], true),
        a = vln(n, 'ty', [[2, 0.4], [3, 0.3], [7, 0.15]]); // prettier-ignore
      gain(0.014 / rms(s), s);
      for (let i = 0; i < n; i++) x[i] = s[i] * Math.max(0.1, 0.5 + a(i));
      for (let k = 0; k < 7; k++) {
        const t = r() * n,
          f = r.f(480, 900);
        for (let j = 0, m = r.int(1, 4); j < m; j++) {
          const at = (t + j * r.f(0.18, 0.5) * S) | 0;
          ring(x, at, (TAU * f) / S, 0.09 * 0.8 ** j, 0, 4, 0.05 * S);
          ring(x, at, (TAU * f * 2.4) / S, 0.05 * 0.8 ** j, 0, 3, 0.02 * S);
        }
      }
      return srovnej(-40, sval(x, n));
    },
    // jedoucí náklaďák: motor na dlouhý převod, pérování a plachta
    jizda: () => {
      const r = rng('jizda'),
        n = 6 * S,
        x = N(6.4),
        cesta = filt(white(n, r), [LP(260, 0.6, S)], true),
        vzduch = filt(pink(n, r), [BP(900, 0.5, S)], true),
        h = vln(n, 'ji', [[1, 0.003], [2, 0.002], [5, 0.0008]]), // prettier-ignore
        a = vln(n, 'jj', [[2, 0.16], [5, 0.14], [9, 0.12], [23, 0.1]]); // prettier-ignore
      gain(0.11 / rms(cesta), cesta);
      gain(0.05 / rms(vzduch), vzduch);
      for (let k = 0; k < 348; k++) {
        const i = (k / 348) * n,
          at = Math.max(0, (i + h(i) * S) | 0),
          v = [1, 0.84, 0.95, 0.8][k % 4] * r.f(0.93, 1.05);
        ring(x, at, (TAU * 96) / S, 0.5 * v, 0, 26, 0.013 * S);
        ring(x, at, (TAU * 232) / S, 0.22 * v, 0.6, 10, 0.007 * S);
        ring(x, at, (TAU * 610) / S, 0.06 * v, 0.2, 6, 0.004 * S);
      }
      for (let i = 0; i < n; i++) x[i] += (cesta[i] + vzduch[i]) * (0.8 + a(i));
      for (let k = 0; k < 8; k++) {
        const at = (r() * n) | 0;
        ring(x, at, (TAU * r.f(60, 90)) / S, 0.3, 0, 30, 0.05 * S);
        for (let j = 0; j < 4; j++) praskot(x, at + ((r() * 0.09 * S) | 0), 0.14, r.f(900, 2400), 0.006, r);
      }
      return srovnej(-29, filt(sval(x, n), [LP(4200, 0.7, S)], true));
    }
  };
  return O;
}

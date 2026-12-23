// Stavebnice zvuku: FFT, filtry, šum, dozvuk. Počítá jen do polí, na AudioContext nesahá.
import type { Rng } from '../core/rng';
export type Arr = Float32Array<ArrayBuffer>;
/** Uzavřená funkce: její text se pouští i ve vedlejším vlákně (bank.ts), nesmí proto sahat na nic mimo sebe. */
export function dspKit() {
  /** Stejná náhoda jako v core/rng, jen uvnitř stavebnice. */
  const rng = (seed: string): Rng => {
    let a = 2166136261;
    for (const c of seed) {
      a ^= c.charCodeAt(0);
      a = Math.imul(a, 16777619);
    }
    a >>>= 0;
    const s0 = a;
    const r = (() => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }) as Rng;
    r.int = (x, y) => x + Math.floor(r() * (y - x + 1));
    r.f = (x, y) => x + r() * (y - x);
    r.pick = v => v[Math.floor(r() * v.length)];
    r.ch = p => r() < p;
    r.shuf = v => {
      for (let i = v.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [v[i], v[j]] = [v[j], v[i]];
      }
      return v;
    };
    r.seed = s0;
    return r;
  };
  const TAU = Math.PI * 2;
  const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const db = (d: number) => 10 ** (d / 20);
  const cents = (c: number) => 2 ** (c / 1200);
  const arr = (sec: number, sr: number): Arr => new Float32Array(Math.max(1, Math.ceil(sec * sr)));
  const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  /** 'C#5' → 73, 'Bb4' → 70 */
  const midi = (n: string) => {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
    if (!m) throw new Error('nota? ' + n);
    return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
  };

  const TW = new Map<number, [Float64Array, Float64Array]>();
  /** FFT na místě, délka mocnina dvou, bez dělení délkou. */
  function fft(re: Float64Array, im: Float64Array, inv = false) {
    const n = re.length;
    let w = TW.get(n);
    if (!w) {
      const c = new Float64Array(n >> 1),
        s = new Float64Array(n >> 1);
      for (let i = 0; i < n >> 1; i++) {
        c[i] = Math.cos((TAU * i) / n);
        s[i] = Math.sin((TAU * i) / n);
      }
      TW.set(n, (w = [c, s]));
    }
    const [C, S] = w;
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const h = len >> 1,
        st = n / len;
      for (let k = 0, t = 0; k < h; k++, t += st) {
        const c = C[t],
          s = inv ? S[t] : -S[t];
        for (let a = k; a < n; a += len) {
          const b = a + h,
            x = re[b] * c - im[b] * s,
            y = re[b] * s + im[b] * c;
          re[b] = re[a] - x;
          im[b] = im[a] - y;
          re[a] += x;
          im[a] += y;
        }
      }
    }
  }

  /** Bikvadratický filtr (RBJ). */
  class BQ {
    x1 = 0;
    x2 = 0;
    y1 = 0;
    y2 = 0;
    constructor(
      public b0: number,
      public b1: number,
      public b2: number,
      public a1: number,
      public a2: number
    ) {}
    run(x: number) {
      const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
      this.x2 = this.x1;
      this.x1 = x;
      this.y2 = this.y1;
      this.y1 = y;
      return y;
    }
  }
  const bq = (b0: number, b1: number, b2: number, a0: number, a1: number, a2: number) => new BQ(b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0);
  const w0 = (f: number, q: number, sr: number) => {
    const w = (TAU * Math.min(f, sr * 0.49)) / sr;
    return [Math.cos(w), Math.sin(w) / (2 * q)];
  };
  const LP = (f: number, q: number, sr: number) => {
    const [c, a] = w0(f, q, sr);
    return bq((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a);
  };
  const HP = (f: number, q: number, sr: number) => {
    const [c, a] = w0(f, q, sr);
    return bq((1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a);
  };
  const BP = (f: number, q: number, sr: number) => {
    const [c, a] = w0(f, q, sr);
    return bq(a, 0, -a, 1 + a, -2 * c, 1 - a);
  };
  const PK = (f: number, q: number, g: number, sr: number) => {
    const [c, a] = w0(f, q, sr),
      A = 10 ** (g / 40);
    return bq(1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A);
  };
  const HS = (f: number, g: number, sr: number) => {
    const [c, a] = w0(f, 0.7071, sr),
      A = 10 ** (g / 40),
      s = 2 * Math.sqrt(A) * a;
    return bq(
      A * (A + 1 + (A - 1) * c + s),
      -2 * A * (A - 1 + (A + 1) * c),
      A * (A + 1 + (A - 1) * c - s),
      A + 1 - (A - 1) * c + s,
      2 * (A - 1 - (A + 1) * c),
      A + 1 - (A - 1) * c - s
    );
  };
  /** Projede pole filtry; `loop` = kruhově, aby smyčka navazovala bez lupnutí. */
  function filt<T extends Arr>(x: T, f: BQ[], loop = false): T {
    for (const q of f) {
      if (loop) for (let i = Math.max(0, x.length - 9600); i < x.length; i++) q.run(x[i]);
      for (let i = 0; i < x.length; i++) x[i] = q.run(x[i]);
    }
    return x;
  }

  /** Filtr s proměnnou mezní frekvencí (TPT). `set` stačí volat jednou za pár vzorků; po `run` jsou k mání lp, bp (špička 1) i hp. */
  class SVF {
    a = 0;
    b = 0;
    lp = 0;
    bp = 0;
    hp = 0;
    g = 0;
    k = 1;
    a1 = 1;
    constructor(public sr: number) {}
    set(f: number, q: number) {
      this.g = Math.tan((Math.PI * Math.min(f, this.sr * 0.45)) / this.sr);
      this.k = 1 / q;
      this.a1 = 1 / (1 + this.g * (this.g + this.k));
      return this;
    }
    run(x: number) {
      const g = this.g,
        a1 = this.a1,
        v3 = x - this.b,
        v1 = a1 * this.a + g * a1 * v3,
        v2 = this.b + g * v1;
      this.a = 2 * v1 - this.a;
      this.b = 2 * v2 - this.b;
      this.lp = v2;
      this.bp = v1 * this.k;
      this.hp = x - this.k * v1 - v2;
      return v2;
    }
  }

  /** Sinus s náběhem a doznívaním, počítaný rekurzí (bez Math.sin na každý vzorek). */
  function ring(o: Arr, at: number, w: number, k: number, ph: number, att: number, dec: number, len = 7) {
    if (w > 2.8) return o;
    const n = Math.min(o.length - at, (dec * len) | 0),
      c = 2 * Math.cos(w),
      D = Math.exp(-1 / dec),
      A = att > 0 ? Math.exp(-1 / att) : 0;
    let y1 = Math.sin(ph - w),
      y2 = Math.sin(ph - 2 * w),
      d = k,
      a = 1;
    for (let i = 0; i < n; i++) {
      const y = c * y1 - y2;
      y2 = y1;
      y1 = y;
      o[at + i] += y * d * (1 - a);
      d *= D;
      a *= A;
    }
    return o;
  }

  const white = (n: number, r: Rng): Arr => {
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = r() * 2 - 1;
    return o;
  };
  function pink(n: number, r: Rng): Arr {
    const o = new Float32Array(n);
    let a = 0,
      b = 0,
      c = 0;
    for (let i = -4000; i < n; i++) {
      const w = r() * 2 - 1;
      a = 0.99765 * a + w * 0.099046;
      b = 0.963 * b + w * 0.2965164;
      c = 0.57 * c + w * 1.0526913;
      if (i >= 0) o[i] = (a + b + c + w * 0.1848) * 0.25;
    }
    return o;
  }

  const peak = (...c: Arr[]) => {
    let m = 1e-9;
    for (const x of c)
      for (let i = 0; i < x.length; i++) {
        const v = Math.abs(x[i]);
        if (v > m) m = v;
      }
    return m;
  };
  const rms = (...c: Arr[]) => {
    let s = 0,
      n = 0;
    for (const x of c) {
      for (let i = 0; i < x.length; i++) s += x[i] * x[i];
      n += x.length;
    }
    return Math.sqrt(s / n) + 1e-9;
  };
  const gain = (k: number, ...c: Arr[]) => {
    for (const x of c) for (let i = 0; i < x.length; i++) x[i] *= k;
    return c;
  };
  const mix = (to: Arr, x: Arr, at = 0, k = 1) => {
    at |= 0;
    const n = Math.min(x.length, to.length - at);
    for (let i = Math.max(0, -at); i < n; i++) to[at + i] += x[i] * k;
    return to;
  };
  const drive = (x: Arr, k: number) => {
    for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k);
    return x;
  };
  /** Začátek a konec do nuly, ať nic neluskne. */
  const edges = (sr: number, a: number, b: number, ...c: Arr[]) => {
    const A = Math.max(1, (a * sr) | 0),
      B = Math.max(1, (b * sr) | 0);
    for (const x of c) {
      const n = x.length;
      for (let i = 0; i < Math.min(A, n); i++) x[i] *= i / A;
      for (let i = 0; i < Math.min(B, n); i++) x[n - 1 - i] *= i / B;
    }
    return c;
  };
  /** Stejnosměrná složka pryč. */
  const nodc = (sr: number, ...c: Arr[]) => {
    for (const x of c) filt(x, [HP(24, 0.7, sr)]);
    return c;
  };

  /** Nejhlasitějších 125 ms po váhování K (dB) – podle toho se rovnají efekty. */
  function loud(sr: number, ...c: Arr[]) {
    const w = Math.min(c[0].length, (sr * 0.125) | 0),
      n = c[0].length,
      e = new Float64Array(n + 1);
    const E = new Float64Array(n);
    for (const x of c) {
      const f = [HS(1681, 4, sr), HP(38, 0.5, sr)];
      for (let i = 0; i < n; i++) {
        const y = f[1].run(f[0].run(x[i]));
        E[i] += y * y;
      }
    }
    for (let i = 0; i < n; i++) e[i + 1] = e[i] + E[i];
    let m = 1e-12;
    const W = sr * 0.125;
    for (let i = 0; i + w <= n; i += 48) m = Math.max(m, (e[i + w] - e[i]) / W);
    return 10 * Math.log10(m) - 0.7;
  }

  /** Smyčka „rozladěných strun“: přesně periodické pilové linky + rozmazané harmonické (PADsynth). Vrací L, R; vnitřní linky a půlka mlhy jsou společné, takže zvuk drží i v monu. */
  function ensemble(
    sr: number,
    N: number,
    f0: number,
    o: { amp: (h: number, f: number) => number; lines: number[]; haze: number; bw: number; top?: number },
    r: Rng
  ): [Arr, Arr] {
    const re = new Float64Array(N),
      im = new Float64Array(N),
      bin = N / sr,
      top = Math.min(sr * 0.46, o.top || 10500) * bin,
      U = 1024,
      cu = new Float64Array(U),
      su = new Float64Array(U);
    for (let i = 0; i < U; i++) {
      const p = r() * TAU;
      cu[i] = Math.cos(p);
      su[i] = Math.sin(p);
    }
    // spektrum dvou reálných signálů v jednom komplexním: L do reálné, R do imaginární části
    const put = (k: number, c: number, s: number, L: number, R: number) => {
      const j = N - k,
        a = c * L - s * R,
        b = s * L + c * R;
      re[k] += a;
      im[k] += b;
      re[j] += c * L + s * R;
      im[j] += c * R - s * L;
    };
    const Lk = 1 / Math.sqrt(Math.max(1, o.lines.length));
    let last = -1;
    const saw = (c: number, L: number, R: number) => {
      let k0 = Math.max(1, Math.round(f0 * cents(c) * bin));
      if (k0 === last) k0++;
      last = k0;
      const p0 = r() * TAU;
      for (let h = 1; k0 * h < top; h++) {
        const a = o.amp(h, (k0 * h) / bin) * Lk,
          p = p0 * h - Math.PI / 2;
        put(k0 * h, a * Math.cos(p), a * Math.sin(p), L, R);
      }
    };
    for (const c of o.lines)
      if (Math.abs(c) < 6) saw(c, 1, 1);
      else {
        saw(c, 1, 0.25);
        saw(-c + 0.7, 0.25, 1);
      }
    if (o.haze)
      for (let h = 1; f0 * h * bin < top; h++) {
        const mid = f0 * h * bin,
          sg = Math.max(0.7, (mid * (cents(o.bw) - 1)) / 2),
          K = Math.ceil(sg * 2.6),
          a = (o.amp(h, f0 * h) * o.haze) / Math.sqrt(sg * 1.7725);
        for (let k = Math.max(1, Math.round(mid - K)); k <= mid + K && k < N / 2; k++) {
          const g = a * Math.exp(-0.5 * ((k - mid) / sg) ** 2) * 0.58;
          let q = (r() * U) | 0;
          put(k, g * cu[q], g * su[q], 1, 1);
          q = (r() * U) | 0;
          put(k, g * cu[q], g * su[q], 1.4, 0);
          q = (r() * U) | 0;
          put(k, g * cu[q], g * su[q], 0, 1.4);
        }
      }
    fft(re, im, true);
    const L = new Float32Array(N),
      R = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      L[i] = re[i];
      R[i] = im[i];
    }
    gain(0.2 / rms(L, R), L, R);
    return [L, R];
  }

  /** Malý prostor (čtyři zpožďovací smyčky s křížením): mono dovnitř, stereo ven. */
  function room(
    x: Arr,
    sr: number,
    o: { rt: number; mix: number; size?: number; damp?: number; pre?: number; tail?: number; dry?: number; fade?: number }
  ): [Arr, Arr] {
    {
      const f = Math.min(x.length * 0.25, (o.fade ?? 0.06) * sr) | 0,
        e = x.length;
      for (let i = 1; i <= f; i++) x[e - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / f);
    } // vstup doznívá do ticha, ať konec neťukne
    const z = ((o.size || 1) * sr) / 48000,
      [d0, d1, d2, d3] = [1117, 1361, 1601, 1867].map(d => Math.round(d * z)),
      n = x.length + Math.round((o.tail ?? o.rt) * sr),
      L = new Float32Array(n),
      R = new Float32Array(n),
      G = (d: number) => 10 ** ((-3 * d) / sr / o.rt);
    const b0 = new Float32Array(d0),
      b1 = new Float32Array(d1),
      b2 = new Float32Array(d2),
      b3 = new Float32Array(d3),
      g0 = G(d0),
      g1 = G(d1),
      g2 = G(d2),
      g3 = G(d3),
      k = Math.exp((-TAU * (o.damp || 4200)) / sr),
      kk = 1 - k,
      pre = Math.round((o.pre || 0.004) * sr),
      dry = o.dry ?? 1,
      m = o.mix;
    const e0 = Math.round((229 * sr) / 48000),
      e1 = Math.round((647 * sr) / 48000),
      A = new Float32Array(e0),
      B = new Float32Array(e1);
    let i0 = 0,
      i1 = 0,
      i2 = 0,
      i3 = 0,
      j0 = 0,
      j1 = 0,
      l0 = 0,
      l1 = 0,
      l2 = 0,
      l3 = 0;
    for (let i = 0; i < n; i++) {
      let s = i >= pre && i - pre < x.length ? x[i - pre] : 0,
        v = A[j0],
        w = s - 0.62 * v;
      A[j0] = w;
      s = v + 0.62 * w;
      if (++j0 === e0) j0 = 0;
      v = B[j1];
      w = s - 0.55 * v;
      B[j1] = w;
      s = v + 0.55 * w;
      if (++j1 === e1) j1 = 0;
      l0 = b0[i0] * kk + l0 * k;
      l1 = b1[i1] * kk + l1 * k;
      l2 = b2[i2] * kk + l2 * k;
      l3 = b3[i3] * kk + l3 * k;
      const q0 = l0 * g0,
        q1 = l1 * g1,
        q2 = l2 * g2,
        q3 = l3 * g3,
        h = s - (q0 + q1 + q2 + q3) * 0.5;
      b0[i0] = q0 + h;
      b1[i1] = q1 + h;
      b2[i2] = q2 + h;
      b3[i3] = q3 + h;
      if (++i0 === d0) i0 = 0;
      if (++i1 === d1) i1 = 0;
      if (++i2 === d2) i2 = 0;
      if (++i3 === d3) i3 = 0;
      const d = i < x.length ? x[i] * dry : 0;
      L[i] = d + (q0 + q2) * m;
      R[i] = d + (q1 + q3) * m;
    }
    return [L, R];
  }
  return {
    rng,
    TAU,
    mtof,
    db,
    cents,
    arr,
    midi,
    fft,
    BQ,
    LP,
    HP,
    BP,
    PK,
    HS,
    filt,
    SVF,
    ring,
    white,
    pink,
    peak,
    rms,
    gain,
    mix,
    drive,
    edges,
    nodc,
    loud,
    ensemble,
    room
  };
}
export const D = dspKit();
export type Dsp = typeof D;
export const { mtof, cents, db, midi, HP, HS } = D;

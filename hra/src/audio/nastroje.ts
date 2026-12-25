// Nástroje krajů: struny, brumle, ledové zvonky, bubínky, sbory a zvuky počasí. Uzavřená funkce jako bankKit, běží i ve vedlejším vlákně.
import type { Arr, Dsp } from './dsp';
type Rec = { sr: number; c: Arr[] };
export function nastrojeKit({
  rng,
  arr,
  BP,
  cents,
  db,
  drive,
  edges,
  filt,
  gain,
  HP,
  LP,
  loud,
  mix,
  mtof,
  peak,
  pink,
  PK,
  ring,
  rms,
  SVF,
  TAU,
  white
}: Dsp) {
  const S = 24000,
    S2 = 48000,
    E = Math.exp,
    sin = Math.sin,
    bump = (f: number, c: number, w: number) => E(-0.5 * ((f - c) / w) ** 2),
    env = (s: number, sr: number, f: (t: number) => number) => {
      const o = arr(s, sr);
      for (let i = 0; i < o.length; i++) o[i] = f(i / sr);
      return o;
    },
    by = (x: Arr, sr: number, f: (t: number) => number) => {
      for (let i = 0; i < x.length; i++) x[i] *= f(i / sr);
      return x;
    },
    /** Srovná hlasitost (nejhlasitějších 125 ms) a začistí kraje. */
    hotovo = (sr: number, lv: number, a: number, b: number, ...c: Arr[]): Rec => {
      gain(db(lv - loud(sr, ...c)), ...c);
      const p = peak(...c);
      if (p > 0.98) gain(0.98 / p, ...c);
      return { sr, c: edges(sr, a, b, ...c) };
    };
  /** Struny: délka, místo drnknutí, strmost, dozvuk základu, o kolik dřív hasnou vyšší (řád, výška), tuhost, rozladění dvojice, tělo [výška, šířka, síla], náraz [výška, síla], ťuk těla, bzukot. */
  type Str = {
    s: number;
    p: number;
    a: number;
    d: number;
    h: number;
    hf: number;
    B: number;
    det: number;
    t: number[][];
    n: number[];
    k?: number[];
    buz?: number;
    at?: number;
  };
  const STR: Record<string, Str> = {
    // kytara u ohně: kulatá, kovové struny přes dřevo
    kyt: { s: 1.7, p: 0.19, a: 1.05, d: 0.85, h: 0.16, hf: 2700, B: 5e-5, det: 0.7, t: [[112, 40, 0.9], [215, 80, 0.9], [420, 170, 0.5], [2300, 700, 0.25]], n: [2100, 0.1], k: [108, 0.16] }, // prettier-ignore
    // bandura: jasný kov, dlouhý závoj
    band: { s: 1.9, p: 0.11, a: 0.86, d: 1.05, h: 0.09, hf: 4200, B: 4e-5, det: 2.4, t: [[330, 120, 0.7], [900, 300, 0.7], [2600, 900, 0.6]], n: [3400, 0.09] }, // prettier-ignore
    // kantele: čisté, skoro skleněné, dlouhé
    kant: { s: 2.3, p: 0.36, a: 1.35, d: 1.5, h: 0.2, hf: 3600, B: 2e-5, det: 1.3, t: [[260, 120, 0.6], [560, 200, 0.6], [1500, 600, 0.3]], n: [2600, 0.04], at: 0.0016 }, // prettier-ignore
    // dombra: dřevo, střeva, krátce
    dom: { s: 0.8, p: 0.29, a: 1.12, d: 0.3, h: 0.14, hf: 2300, B: 3e-5, det: 0.9, t: [[245, 80, 1], [480, 140, 0.8], [1150, 380, 0.5]], n: [1500, 0.2], k: [190, 0.34] }, // prettier-ignore
    // balalajka: malé trojhranné dřevo, tři krátké jasné struny
    bal: { s: 0.8, p: 0.16, a: 0.95, d: 0.27, h: 0.1, hf: 4300, B: 4e-5, det: 3.2, t: [[390, 120, 1], [820, 220, 0.9], [1750, 500, 0.65], [3200, 800, 0.4]], n: [3100, 0.16], k: [260, 0.2] }, // prettier-ignore
    // dutar: hedvábí, dvě struny proti sobě, bzučí
    dut: { s: 1.05, p: 0.08, a: 0.72, d: 0.44, h: 0.07, hf: 3900, B: 5e-5, det: 4.2, t: [[310, 110, 0.7], [760, 220, 0.8], [1900, 600, 0.6], [3300, 800, 0.4]], n: [2900, 0.14], k: [230, 0.18], buz: 1.6 }, // prettier-ignore
    // smyčce prstem
    pizz: { s: 0.75, p: 0.27, a: 1.1, d: 0.2, h: 0.13, hf: 2600, B: 2e-5, det: 5.5, t: [[290, 90, 0.9], [470, 130, 0.8], [1050, 380, 0.5]], n: [1300, 0.1], k: [280, 0.2], at: 0.0014 } // prettier-ignore
  };
  const struna = (n: string, m: number): Rec => {
    const o = STR[n],
      f = mtof(m),
      x = arr(o.s, S),
      r = rng(n + m),
      long = (330 / f) ** 0.45; // hluboké znějí déle
    [-1, 1].forEach((s, j) => {
      for (let h = 1; h < 64; h++) {
        const F = f * h * cents(s * o.det * (1 + 0.3 * r())) * Math.sqrt(1 + o.B * h * h);
        if (F > 10800) break;
        let b = 0.32;
        for (const [c, w, g] of o.t) b += g * bump(F, c, w);
        ring(
          x,
          j * 40,
          (TAU * F) / S,
          (Math.abs(sin(Math.PI * h * o.p)) / h ** o.a) * b * r.f(0.85, 1.15),
          r() * TAU,
          (o.at || 0.0007) * S,
          (o.d * long * (j ? 1 : 0.62) * S) / (1 + h * o.h + (F / o.hf) ** 2),
          6
        );
      }
    });
    const p = peak(x);
    mix(x, by(filt(white(1200, r), [BP(o.n[0], 0.8, S)]), S, t => E(-t / 0.005)), 0, p * o.n[1] * 3); // prettier-ignore
    if (o.k) ring(x, 0, (TAU * o.k[0]) / S, p * o.k[1], 0, 20, 0.028 * S);
    if (o.buz) {
      gain(o.buz / p, x);
      for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] + 0.35 * x[i] * x[i]) - 0.12 * x[i] * x[i];
    }
    filt(x, [HP(70, 0.7, S)]);
    return hotovo(S, -10, 0.0005, 0.2, x);
  };
  /** Ledový zvonek: sklo, ne kov; složky se jemně perou a nahoře zapraská mráz. */
  const led = (m: number): Rec => {
    const f = mtof(m),
      r = rng('led' + m),
      k = Math.min(1.4, (700 / f) ** 0.4);
    return hotovo(
      S,
      -9,
      0.0008,
      0.4,
      ...[-1, 1].map(s => {
        const o = arr(2.1, S);
        for (const [q, a, d] of [
          [1, 1, 1.1],
          [1.0035, 0.35, 0.9],
          [2.32, 0.34, 0.6],
          [4.25, 0.2, 0.34],
          [6.63, 0.13, 0.2],
          [9.38, 0.08, 0.12]
        ])
          if (f * q < 11000) ring(o, 0, (TAU * f * q * cents(s * q * 1.1)) / S, a, r() * 6, 0.0012 * S, d * k * S, 5);
        for (let i = 0; i < 9; i++) ring(o, r() ** 2 * 0.09 * S, (TAU * r.f(4800, 10500)) / S, 0.05 * r(), 0, 0, 0.004 * S);
        return o;
      })
    );
  };
  /** Brumle na základním tónu Es: jazýček bzučí pořád stejně, slova mu dělají ústa. */
  const brum = (v: number): Rec => {
    const r = rng('brum' + v),
      n = (1.25 * S) | 0,
      x = arr(1.25, S),
      f = mtof(39);
    for (let h = 1; h < 90; h++)
      ring(x, 0, (TAU * f * h * cents(r.f(-0.6, 0.6))) / S, 1 / h ** 0.42, h * 2.1, 0.0009 * S, (1.1 * S) / (1 + h * 0.012), 5);
    gain(1 / peak(x), x);
    const o = arr(1.25, S),
      a = new SVF(S),
      b = new SVF(S),
      ust = [
        (t: number) => 620 + 1150 * E(-(((t - 0.16) / 0.13) ** 2)),
        (t: number) => 1950 - 1350 * Math.min(1, t / 0.4),
        (t: number) => 520 + 900 * Math.min(1, t / 0.55),
        (t: number) => 900 + 520 * sin(TAU * 5.3 * t) * (t < 0.7 ? 1 : 0.4)
      ][v % 4];
    for (let i = 0; i < n; i++) {
      if (i % 16 === 0) {
        const F = ust(i / S);
        a.set(F, 9);
        b.set(F * 2.05, 11);
      }
      a.run(x[i]);
      b.run(x[i]);
      o[i] = x[i] * 0.12 + a.bp * 1.5 + b.bp * 0.7;
    }
    mix(o, by(filt(white(700, r), [BP(2400, 0.9, S)]), S, t => E(-t / 0.004)), 0, 0.25); // prettier-ignore
    return hotovo(S, -15.5, 0.0008, 0.3, o);
  };
  /** Úder: módy [výška, síla, dozvuk] a šum přes filtry. */
  const uder = (
    s: number,
    sr: number,
    lv: number,
    M: number[][],
    z?: { f: ReturnType<typeof LP>[]; k: number; e: (t: number) => number },
    pad?: [number, number, number]
  ): Rec => {
    const x = arr(s, sr),
      r = rng('u' + lv + s + M.length);
    for (const [f, a, d] of M) ring(x, 0, (TAU * f) / sr, a, 0, 0.0004 * sr, d * sr);
    if (pad) {
      let p = 0;
      mix(x, env(s, sr, t => ((p += (TAU * (pad[0] + pad[1] * E(-t / 0.02))) / sr), sin(p) * E(-t / pad[2])))); // prettier-ignore
    }
    if (z) mix(x, by(filt(white(x.length, r), z.f), sr, z.e), 0, z.k);
    return hotovo(sr, lv, 0.0004, 0.05, x);
  };
  const BIC: Record<string, () => Rec> = {
    // kolo přes spáru kolejí
    kolej: () => uder(0.34, S, -15, [[418, 0.5, 0.045], [760, 0.42, 0.034], [1325, 0.3, 0.022], [2140, 0.2, 0.014]], { f: [HP(700, 0.7, S), LP(5200, 0.7, S)], k: 0.5, e: t => E(-t / 0.006) }, [66, 40, 0.06]), // prettier-ignore
    metla: () => uder(0.24, S2, -17, [], { f: [BP(4300, 0.6, S2), HP(1500, 0.7, S2)], k: 1, e: t => (t < 0.012 ? t / 0.012 : 1) * (0.35 * E(-t / 0.012) + E(-t / 0.05)) }), // prettier-ignore
    // kovadlina
    kovad: () => uder(1.1, S, -14, [[873, 0.7, 0.4], [1283, 1, 0.3], [1824, 0.7, 0.24], [2236, 0.5, 0.18], [3431, 0.4, 0.1], [4540, 0.3, 0.07], [6410, 0.2, 0.04]], { f: [HP(2500, 0.7, S)], k: 0.6, e: t => E(-t / 0.002) }), // prettier-ignore
    kopyto: () => uder(0.16, S, -17, [[470, 1, 0.018], [905, 0.7, 0.013], [1540, 0.35, 0.008]], { f: [LP(2400, 0.7, S)], k: 0.3, e: t => E(-t / 0.005) }, [150, 60, 0.022]), // prettier-ignore
    // chřestítka tamburíny
    cinel: () => {
      const r = rng('cinel');
      return uder(0.32, S2, -21, Array.from({ length: 16 }, () => [r.f(5200, 11800), r.f(0.3, 1), r.f(0.02, 0.085)]), { f: [HP(6000, 0.7, S2)], k: 0.6, e: t => E(-t / 0.02) }); // prettier-ignore
    },
    // rámový buben: dlaň doprostřed, prsty na kraj
    dum: () => uder(0.55, S, -9, [[146, 0.28, 0.06], [196, 0.2, 0.05], [262, 0.12, 0.035]], { f: [LP(900, 0.7, S)], k: 0.5, e: t => E(-t / 0.012) }, [73.4, 34, 0.17]), // prettier-ignore
    tek: () => uder(0.2, S2, -14, [[523, 0.8, 0.03], [871, 0.7, 0.024], [1448, 0.5, 0.016], [2320, 0.35, 0.01]], { f: [HP(1900, 0.7, S2), LP(9000, 0.7, S2)], k: 1, e: t => E(-t / 0.008) + 0.25 * E(-t / 0.03) }), // prettier-ignore
    ka: () =>
      uder(
        0.12,
        S,
        -19,
        [
          [610, 0.7, 0.016],
          [1130, 0.5, 0.01]
        ],
        { f: [BP(2300, 0.8, S)], k: 0.8, e: t => E(-t / 0.007) }
      ),
    tymp: () => uder(1.5, S, -8, [[73.4, 1, 0.42], [110.1, 0.55, 0.36], [145.6, 0.35, 0.26], [180, 0.2, 0.18]], { f: [LP(520, 0.7, S)], k: 0.9, e: t => E(-t / 0.014) }, [73.4, 9, 0.2]) // prettier-ignore
  };
  /** Mužský sbor „ó“ a bručení se zavřenou pusou; tvar jako TONE v bankKit. */
  const TON = {
    vox: {
      amp: (h: number, f: number) =>
        (1 / h ** 0.72) * (0.03 + bump(f, 500, 140) + 0.75 * bump(f, 870, 170) + 0.22 * bump(f, 2550, 340) + 0.12 * bump(f, 3250, 320)),
      lines: [-6.5, 7.2],
      haze: 1,
      bw: 38
    },
    hum: {
      amp: (h: number, f: number) =>
        (1 / h ** 1.05) * (0.05 + bump(f, 190, 120) + 0.55 * bump(f, 330, 130) + 0.12 * bump(f, 1050, 230) + 0.05 * bump(f, 2300, 350)),
      lines: [-4.2, 4.8],
      haze: 0.9,
      bw: 24
    }
  };
  /** Smyčka ze šumu, konec navazuje na začátek. */
  const smycka = (sec: number, id: string, f: (x: Arr, r: ReturnType<typeof rng>, c: number) => void, lv: number): Rec => ({
    sr: S,
    c: [0, 1].map(c => {
      const r = rng(id + c),
        x = pink((sec * S) | 0, r);
      f(x, r, c);
      gain(lv / rms(x), x);
      return x;
    })
  });
  /** Kruhově přičte kapku nebo šplouch, ať smyčka nemá šev. */
  const kap = (x: Arr, at: number, f: number, k: number, d: number, up = 0) => {
    const n = (d * 6 * S) | 0;
    let p = 0;
    for (let i = 0; i < n; i++) {
      p += (TAU * (f + (up * i) / S)) / S;
      x[(at + i) % x.length] += k * sin(p) * E(-i / S / d) * Math.min(1, i / 8);
    }
  };
  const MAKE: Record<string, (a: string, b: string) => Rec> = {
    led: m => led(+m),
    brum: v => brum(+v),
    // déšť venku: hustý závoj a drobné kapky na plechu a v louži
    dest: () =>
      smycka(
        5.3,
        'dest',
        (x, r) => {
          filt(x, [HP(700, 0.5, S), PK(2600, 0.6, 5, S), LP(8200, 0.6, S)], true);
          gain(1 / rms(x), x);
          for (let i = 0; i < 520; i++) kap(x, (r() * x.length) | 0, r.f(1500, 6500), r() ** 3 * 5, r.f(0.001, 0.004), r.f(0, 60000));
        },
        0.1
      ),
    // déšť na okno zevnitř: tlumený šum a kapky na skle a parapetu
    okno: () =>
      smycka(
        7.1,
        'okno',
        (x, r) => {
          filt(x, [LP(420, 0.6, S), HP(90, 0.6, S)], true);
          gain(0.6 / rms(x), x);
          for (let i = 0; i < 150; i++)
            kap(x, (r() * x.length) | 0, r.pick([620, 940, 1380, 2100]) * r.f(0.9, 1.1), r() ** 2 * 3.4, r.f(0.002, 0.007));
        },
        0.08
      ),
    // moře: hladina bez vln, vlny z ní dělá scéna
    more: () => smycka(6.1, 'more', x => filt(x, [LP(2600, 0.5, S), HP(60, 0.6, S)], true), 0.12),
    // cvrčci: jeden nástup tří až pěti cvrnknutí
    cvrk: v => {
      const r = rng('cvrk' + v),
        f = r.f(3900, 4700),
        n = r.int(3, 5),
        d = r.f(0.021, 0.027),
        x = env(n * d * 1.6 + 0.05, S, t => {
          const i = Math.floor(t / (d * 1.6)),
            u = (t - i * d * 1.6) / d;
          return i < n && u < 1 ? sin(TAU * f * t + 0.4 * sin(TAU * 60 * t)) * sin(Math.PI * u) ** 2 * (0.6 + (0.4 * i) / n) : 0;
        });
      return hotovo(S, -20, 0.001, 0.01, x);
    },
    // ptáci: každý druh má svou větu
    ptak: v => {
      const r = rng('ptak' + v),
        x = arr(1.9, S),
        druh = +v % 4,
        base = [3300, 2500, 4300, 1900][druh] * r.f(0.92, 1.08);
      let at = 0.02;
      const pip = (d: number, a: number, b: number, k: number, tr = 0) => {
        let p = 0;
        const n = (d * S) | 0;
        for (let i = 0; i < n; i++) {
          const u = i / n;
          p += (TAU * (a + (b - a) * u + tr * sin(TAU * 34 * (i / S)))) / S;
          const j = ((at * S) | 0) + i;
          if (j < x.length) x[j] += k * sin(p) * sin(Math.PI * u) ** 0.7;
        }
        at += d;
      };
      if (druh === 0) for (let i = r.int(4, 7); i--; at += r.f(0.03, 0.06)) pip(r.f(0.05, 0.08), base * 1.25, base * 0.85, r.f(0.6, 1));
      else if (druh === 1)
        for (let i = r.int(2, 3); i--; at += 0.09) (pip(0.13, base, base * 1.18, 0.8), (at += 0.02), pip(0.2, base * 0.9, base * 0.82, 1));
      else if (druh === 2) for (let i = r.int(9, 15); i--; at += 0.018) pip(0.032, base * r.f(0.9, 1.15), base, r.f(0.5, 1));
      else for (let i = 3; i--; at += r.f(0.06, 0.12)) pip(r.f(0.12, 0.26), base * r.pick([1, 1.12, 1.33]), base * r.pick([1, 1.12, 0.89]), 0.9, 60);
      return hotovo(S, -20, 0.002, 0.05, x.slice(0, Math.min(x.length, ((at + 0.1) * S) | 0)) as Arr);
    }
  };
  for (const n in STR) MAKE[n] = m => struna(n, +m);
  return { MAKE, BIC, TON };
}

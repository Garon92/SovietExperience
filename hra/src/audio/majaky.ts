// POZOR, PROZRAZUJE: čím je ve tmě slyšet to jediné, co ve městě ještě svítí. Kdo jde za zvukem, dojde ke světlu.
// Nahoře tabulka (jeden řádek na druh), dole zvuky, které do ní patří. Smyčky peče smycky.ts.
import type { Rng } from '../core/rng';
import type { Arr } from './dsp';
import type { Dilna, Efekty } from './efekty';

/** Jak věc zní: `s` hlasitost hned u ní, `u` napětí, při kterém umlkne, `z` kolik z ní pak zbude, `smy` smyčka (a `r` její rychlost),
 * `co` = efekty, které se u ní ozvou jednou za `kus` vteřin, `kv` jejich síla, `kr` výška, `ladi` doladí se k místní hudbě, `plachy` = kdo stojí hned u ní, neuslyší to dvakrát po sobě. */
export type Vec = {
  s: number;
  u?: number;
  z?: number;
  smy?: string;
  r?: number;
  co?: string[];
  kus?: [number, number];
  kv?: number;
  kr?: number;
  ladi?: boolean;
  plachy?: boolean;
};
const ohen: Vec = { s: 0.95, u: 0.8, z: 0.3, smy: 'ohen', co: ['maj_struny'], kus: [4.5, 12], kv: 1.1, ladi: true },
  papir: Vec = { s: 1.3, u: 0.7, smy: 'papir' },
  sten = (r: number, kv = 1): Vec => ({ s: 1, smy: 'pruvan', r: 0.8 * r, co: ['maj_sten'], kus: [3, 9], kv: 0.9 * kv, kr: r });
export const MAJAKY: Record<string, Vec> = {
  kino: { s: 1.05, u: 0.5, smy: 'kino' },
  televize: { s: 1.5, u: 0.55, smy: 'obrazovky' },
  piano: { s: 1, u: 0.6, smy: 'pruvan', r: 1.1, co: ['maj_piano'], kus: [3.5, 9], kv: 1.05, ladi: true },
  telefony: { s: 0.7, co: ['telefon'], kus: [14, 34], kv: 0.62, plachy: true },
  zvon: { s: 1.1, u: 0.85, smy: 'zvonice', co: ['maj_ctvrt'], kus: [28, 65], kv: 0.5, ladi: true },
  kolo: { s: 1, u: 0.86, co: ['maj_kolo'], kus: [2, 5.5], kv: 1.3, kr: 0.82 },
  kolotoc: { s: 1, u: 0.86, co: ['maj_kolo'], kus: [1.6, 4.5], kv: 1.1, kr: 1.25 },
  jeviste: { s: 1, u: 0.6, smy: 'jeviste', co: ['maj_housle'], kus: [7, 18], kv: 1.2, ladi: true },
  radio: { s: 1.15, u: 0.45, smy: 'kratke' },
  antenky: { s: 1.05, u: 0.5, smy: 'kratke', r: 1.08, co: ['eter_klik'], kus: [7, 18], kv: 0.5 },
  ohne: { ...ohen, s: 1, kus: [8, 20] },
  tramvaj: ohen,
  busy: { ...ohen, kr: 0.9 },
  jurta: { ...ohen, kr: 0.75, kus: [3.5, 9] },
  svatba: { ...ohen, s: 0.8, kr: 1.12, kus: [3, 7.5] },
  lod: sten(0.8),
  letoun: sten(1.12),
  velryba: sten(0.62, 1.2),
  vrtulnik: { ...sten(1.3, 0.8), co: ['maj_sten', 'maj_platno'] },
  vetrniky: { s: 1, u: 0.88, smy: 'pruvan', co: ['maj_platno', 'maj_kolo'], kus: [1.4, 4.2], kv: 0.9, kr: 1.4 },
  hodiny: { s: 1.3, smy: 'hodiny', r: 0.86, co: ['maj_ctvrt'], kus: [17, 36], kv: 0.6, ladi: true },
  automaty: { s: 1.6, u: 0.6, smy: 'lednice', r: 0.9, co: ['mince'], kus: [24, 60], kv: 0.16 },
  sklenik: { s: 0.9, u: 0.55, smy: 'trafo', r: 1.5, co: ['kapky'], kus: [0.8, 2.8], kv: 1.2, kr: 1.1 },
  cekarna: { ...papir, r: 0.9, co: ['maj_platno'], kus: [5, 14], kv: 0.6 },
  knihovna: { ...papir, r: 1.08, co: ['paper'], kus: [4, 11], kv: 0.2, kr: 0.9 },
  posta: { ...papir, r: 1.2, co: ['paper'], kus: [6, 15], kv: 0.17, kr: 1.1 },
  zed: papir,
  sochy: { ...papir, r: 0.76, co: ['maj_platno'], kus: [3, 9], kr: 0.85 },
  zidle: { s: 1.65, u: 0.68, smy: 'neon', r: 0.94 },
  sachy: { s: 1.75, smy: 'hodiny', r: 1.3, co: ['maj_koule'], kus: [6, 16], kv: 0.7, kr: 0.62 },
  herna: { s: 1.35, u: 0.68, smy: 'neon', r: 1.06, co: ['maj_koule'], kus: [3.5, 10], kv: 1 },
  bazen: { s: 1, u: 0.88, z: 0.3, smy: 'voda', r: 0.9 },
  snehy: { s: 0.9, u: 0.8, smy: 'pruvan', r: 1.25, co: ['maj_led'], kus: [1.8, 5], kv: 1 },
  strom: { s: 1, u: 0.5, smy: 'pruvan', co: ['maj_hraci'], kus: [5, 13], kv: 0.8, ladi: true },
  studna: { s: 1.1, co: ['maj_studna'], kus: [2.2, 6.5], kv: 0.9 },
  kluziste: { s: 0.9, u: 0.8, smy: 'pruvan', r: 1.12, co: ['maj_led'], kus: [2.6, 8], kv: 0.9, kr: 0.85 },
  kotel: { ...ohen, kr: 0.82, kus: [5, 14] },
  pokoj: { s: 1.5, smy: 'hodiny', r: 1.05, co: ['maj_hraci'], kus: [11, 26], kv: 0.6, ladi: true },
  archa: sten(0.74, 1.1),
  skola: { ...papir, r: 1.14, co: ['maj_ctvrt'], kus: [22, 48], kv: 0.4, kr: 1.3 },
  krmitka: { s: 1, u: 0.88, smy: 'pruvan', r: 1.2, co: ['maj_kolo'], kus: [2.4, 7], kv: 0.7, kr: 1.55 },
  padak: { s: 1, u: 0.8, smy: 'pruvan', r: 0.94, co: ['maj_platno'], kus: [1.8, 5.5], kv: 1.2 }
};

export function majakyKit(H: Dilna): Efekty {
  const { S, N, by, up, bell, modes, rub, thud, clack, METAL, WOOD } = H,
    { BP, cents, filt, HP, LP, mix, mtof, PK, ring, room, TAU } = H,
    E = Math.exp,
    sin = Math.sin,
    sum = (o: Arr, at: number, s: number, r: Rng, F: ReturnType<typeof LP>[], f: (t: number) => number, k = 1) =>
      mix(o, by(filt(H.ns(s + 2 / S, r), F), f), at * S, k),
    /** Venku mezi domy: kousek odrazu, výšky pryč. */
    ven = (x: Arr, top: number, k = 0.28, rt = 2.2) =>
      room(filt(x, [LP(top, 0.6, S), HP(70, 0.7, S)]), S, { rt, mix: k, size: 2.4, damp: top, tail: rt * 0.6, pre: 0.03, fade: 0.25 }),
    /** Struna: vyšší složky slabší a kratší. */
    str = (o: Arr, at: number, m: number, v: number, q: { p: number; d: number; h: number; B?: number; top?: number; n?: number }) => {
      for (const c of [-3, 3]) {
        const f = mtof(m) * cents(c);
        for (let h = 1; h <= (q.n || 12); h++) {
          const F = f * h * Math.sqrt(1 + (q.B || 5e-5) * h * h);
          if (F > (q.top || 4200)) break;
          ring(o, (at * S) | 0, (TAU * F) / S, (v * Math.abs(sin(Math.PI * h * q.p))) / h ** 1.15, h, 8, (q.d / (1 + q.h * (h - 1))) * S);
        }
      }
    },
    zvonek = (o: Arr, at: number, f: number, v: number, d: number) => {
      for (const [q, g, z] of [[0.5, 0.5, 1.5], [1, 1, 1], [1.19, 0.6, 0.8], [1.5, 0.35, 0.7], [2, 0.6, 0.55], [2.66, 0.25, 0.3], [4.1, 0.12, 0.16]]) ring(o, (at * S) | 0, (TAU * f * q) / S, v * g * 0.5, q, 20, d * z * S); // prettier-ignore
    };
  return {
    // rozladěné křídlo ve sněhu: tón, dlouho nic, druhý
    maj_piano: [
      6,
      -27,
      (r, v) => {
        const o = N(4),
          M = [[[62, 0], [69, 1.05]], [[65, 0], [64, 0.8], [62, 1.7]], [[57, 0], [65, 1.25]], [[74, 0], [72, 0.95]], [[69, 0], [70, 0.7], [69, 1.5]], [[62, 0], [65, 0.55], [69, 1.4]]][v]; // prettier-ignore
        for (const [m, t] of M) {
          thud(o, 0.01 + t, 150, 0.014, 0.25);
          str(o, 0.01 + t, m + r.f(-0.14, 0.1), 0.5, { p: 0.13, d: 1.5, h: 0.32, B: 4e-4, top: 3600 });
        }
        return ven(o, 2900, 0.3, 2.6);
      },
      1
    ],
    // kdosi u ohně brnká: čtyři, pět tónů a odmlka
    maj_struny: [
      6,
      -27,
      (r, v) => {
        const o = N(3.6),
          M = [[62, 65, 69, 65, 62], [57, 62, 64, 65], [69, 67, 65, 64, 62], [50, 57, 62, 65, 69], [65, 64, 62, 57], [62, 69, 67, 65, 62]][v], // prettier-ignore
          d = r.f(0.25, 0.33);
        let t = 0.01;
        M.forEach((m, i) => {
          str(o, t, m - 5 + 5, 0.55 * r.f(0.8, 1.05), { p: 0.21, d: 0.75, h: 0.24, top: 3200 });
          sum(o, t, 0.02, r, [BP(1900, 0.8, S)], q => E(-q / 0.003), 0.16);
          t += v === 3 && i < 3 ? 0.028 : d * (i % 2 ? 1 : 1.5) * r.f(0.94, 1.08);
        });
        return ven(o, 3000, 0.16, 1.6);
      },
      3
    ],
    // plech, nýty a vítr: něco velkého se pohnulo a zase drží
    maj_sten: [
      4,
      -27,
      (r, v) => {
        const s = [2.4, 3, 1.9, 2.7][v],
          o = N(s + 0.4),
          k = r.f(0.9, 1.1);
        mix(o, rub(s, r, t => (20 + 16 * sin(t * (1.3 + v * 0.4) + v) ** 2) * k, t => up(t, 0.5) * up(s - t, 0.8), [[96 * k, 10, 0.14], [212 * k, 14, 0.1], [437 * k, 18, 0.05], [905 * k, 20, 0.02]], 0.22), 0, 0.9); // prettier-ignore
        mix(o, rub(s * 0.6, r, t => 88 + 40 * sin(t * 2.4), t => bell(t, s * 0.3, s * 0.12), [[318 * k, 24, 0.06], [655 * k, 26, 0.04]], 0.08), s * 0.3 * S, 0.3); // prettier-ignore
        if (v % 2) modes(o, s * 0.8, 143 * k, METAL, 0.3);
        return ven(o, 1500, 0.4, 3);
      },
      1
    ],
    // plachta se nafoukne a pleskne
    maj_platno: [
      4,
      -29,
      r => {
        const o = N(1.6);
        let t = 0.01;
        for (let i = 0; i < r.int(2, 5); i++) {
          const v = r.f(0.5, 1);
          sum(o, t, 0.16, r, [LP(760 * r.f(0.8, 1.3), 0.8, S)], q => up(q, 0.012) * E(-q / 0.035) * v, 1);
          sum(o, t + 0.01, 0.06, r, [BP(1700, 0.7, S)], q => E(-q / 0.01) * v, 0.3);
          thud(o, t + 0.008, 88, 0.03, 0.7 * v);
          t += r.f(0.09, 0.34);
        }
        return ven(o, 2200, 0.22, 1.5);
      },
      3
    ],
    // osa bez oleje: jedno pomalé zavrzání tam a druhé zpátky
    maj_kolo: [
      5,
      -29,
      r => {
        const o = N(2.3),
          k = r.f(0.9, 1.12),
          vrz = (at: number, s: number, a: number, b: number, v: number) =>
            mix(o, rub(s, r, t => (a + ((b - a) * t) / s) * k, t => up(t, 0.12) * up(s - t, 0.25), [[395 * k, 16, 0.08], [770 * k, 20, 0.07], [1290 * k, 22, 0.04]], 0.07), at * S, v); // prettier-ignore
        vrz(0.01, r.f(0.7, 1), 58, 96, 0.8);
        vrz(1.15, r.f(0.6, 0.9), 88, 52, 0.55);
        return ven(o, 2100, 0.3, 2.2);
      },
      1
    ],
    // led cinká o led
    maj_led: [
      5,
      -31,
      r => {
        const o = N(2.2);
        for (let i = 0; i < r.int(3, 7); i++) {
          const f = r.pick([1174.7, 1396.9, 1760, 1864.7, 2093]) * r.f(0.995, 1.005),
            t = 0.01 + r() ** 1.3 * 1.2;
          for (const [q, g, d] of [[1, 1, 0.3], [2.72, 0.24, 0.1], [5.1, 0.08, 0.04]]) ring(o, (t * S) | 0, (TAU * f * q) / S, 0.3 * g * r.f(0.3, 1), 0, 8, d * S); // prettier-ignore
        }
        return ven(o, 4200, 0.3, 2.2);
      },
      1
    ],
    // hrací strojek: začátek písně z domova, a dál se nedotočí
    maj_hraci: [
      3,
      -29,
      (r, v) => {
        const o = N(5.4),
          M = [[[81, 0, 1], [88, 1, 1.5], [89, 2.5, 1.5], [88, 4, 1], [86, 5, 3]], [[79, 0, 1], [86, 1, 1.5], [88, 2.5, 1.5], [86, 4, 1], [84, 5, 3]], [[89, 0, 1], [91, 1, 1.5], [89, 2.5, 0.5], [88, 3, 1], [86, 4, 1], [84, 5, 2.2]]][v]; // prettier-ignore
        let t = 0.02;
        M.forEach(([m, , d], i) => {
          const f = mtof(m - 0);
          for (const [q, g, z] of [[1, 1, 0.75], [2.01, 0.22, 0.3], [5.4, 0.12, 0.05]]) if (f * q < 9000) ring(o, (t * S) | 0, (TAU * f * q) / S, 0.32 * g, 0, 10, z * S); // prettier-ignore
          clack(o, t, r, 2100, 0.05);
          // pružina dochází: každý další tón přijde o kousek později
          t += d * 0.42 * (1 + i * 0.07);
        });
        return ven(o, 4400, 0.24, 2);
      },
      1
    ],
    // kapka do hluboké studny
    maj_studna: [
      4,
      -28,
      r => {
        const o = N(0.8),
          f = r.f(420, 780);
        for (const [t, k, g] of [
          [0.01, 1, 1],
          [0.13 * r.f(0.8, 1.4), 1.5, 0.35]
        ]) {
          let p = 0;
          const a = (t * S) | 0;
          for (let j = 0; j < 0.3 * S && a + j < o.length; j++) {
            p += (TAU * f * k * (1 + 0.6 * (1 - E(-j / S / 0.03)))) / S;
            o[a + j] += g * 0.6 * E(-j / S / 0.035) * sin(p) * Math.min(1, j / 30);
          }
        }
        return room(filt(o, [LP(2600, 0.6, S)]), S, { rt: 3.6, mix: 0.55, size: 1.4, damp: 1800, tail: 2.6, pre: 0.09, fade: 0.4 });
      },
      1
    ],
    // ťuknutí dvou koulí, sukno, a občas díra
    maj_koule: [
      5,
      -29,
      (r, v) => {
        const o = N(1.9),
          tuk = (t: number, k: number) => {
            modes(o, t, 1480 * r.f(0.97, 1.04), [[1, 1, 0.012], [1.83, 0.6, 0.007], [2.9, 0.3, 0.004]], k); // prettier-ignore
            clack(o, t, r, 1900, 0.4 * k);
          };
        tuk(0.01, 0.8);
        if (v > 1) tuk(0.01 + r.f(0.2, 0.5), 0.45);
        sum(o, 0.02, 1.1, r, [BP(320, 0.8, S)], t => E(-t / 0.4), 0.14);
        if (v % 2) {
          thud(o, 1.05, 104, 0.03, 0.8);
          modes(o, 1.06, 260, WOOD, 0.4);
        }
        return ven(o, 3600, 0.14, 1.1);
      },
      3
    ],
    // čtvrt a půl na věži
    maj_ctvrt: [
      2,
      -27,
      (r, v) => {
        const o = N(v ? 6 : 4.6);
        for (let i = 0; i <= v; i++) {
          zvonek(o, 0.02 + i * 1.5, mtof(74), 0.6, 1.5);
          zvonek(o, 0.7 + i * 1.5, mtof(69), 0.6, 1.8);
        }
        return ven(o, 2400, 0.36, 3.4);
      },
      1
    ],
    // houslista ladí: dvě struny proti sobě, jedna ještě dojíždí
    maj_housle: [
      4,
      -29,
      (r, v) => {
        const s = r.f(1.7, 2.3),
          o = N(s + 0.3),
          [a, b] = [[69, 62], [62, 55], [69, 76], [69, 62]][v]; // prettier-ignore
        for (const [m, roz, g] of [
          [a, 0, 1],
          [b, v === 3 ? 24 : -32, 0.8]
        ]) {
          const f = mtof(m);
          let p = r() * TAU;
          for (let i = 0; i < s * S; i++) {
            const t = i / S;
            p += (TAU * f * cents(roz * Math.max(0, 1 - t / (s * 0.7)) + 2.5 * sin(TAU * 4.6 * t))) / S;
            let y = 0;
            for (let h = 1; h < 14 && f * h < 5200; h++) y += ((h % 2 ? 1 : 0.8) * sin(h * p + h)) / h ** 1.05;
            o[i] += g * 0.2 * y * up(t, 0.16) * up(s - t, 0.25) * (0.86 + 0.14 * sin(TAU * 1.1 * t));
          }
        }
        sum(o, 0, s, r, [BP(2200, 0.8, S)], t => up(t, 0.1) * up(s - t, 0.2), 0.05);
        return ven(filt(o, [HP(190, 0.7, S), PK(480, 1.2, 3, S), PK(1200, 1, -3, S)]), 3000, 0.22, 1.8);
      },
      1
    ]
  };
}

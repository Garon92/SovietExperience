// Druhá půlka postav: novější věci do ruky, oděvy a pokrývky hlavy krajů, zvířata, pohyby a hotové vzhledy soupeřů.
// Navazuje na actors.ts (stavebnice SB, látky, kosti) a jen přes něj se taky používá; sám se neimportuje.
// Na nejvyšší úrovni jsou schválně jenom funkce a typy: oba soubory se odkazují navzájem a hodnoty se smí číst až za běhu.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../core/rng';
import { nabilo, stupBarva, SB, V3, ss, gs, n3, f3, lin, mixc, mul, tone, dark, curve, tab, gun, LATKY } from './actors';
import { RX, RY, RZ, RP, RR, HX, HY, HZ, HP, HW, HRo, SP, SW, SR, CP, CW, CR, NP, NW, NR, NS, AR, AL, LR, LL, LG, JW, TW, TU, ANY } from './actors';
import { kf, n1, set, stand, paw, HUMAN, Pose, Ctx, Sty, Dim, Anim, Look } from './actors';
import { wT, wC, wN, wA, wL, HC, PEL, SPI, CHE, HEA, URA, ULA, THR, THL, HIPX, shP, arD, AA, CUT } from './actors';

type V = THREE.Vector3;
type RGB = [number, number, number];
const { PI, sin, cos, abs, min, max, sqrt, floor, sign, hypot, atan2 } = Math;

// ───────────────────────── věci do ruky (úchop v počátku, +Y k hlavici, +Z ostří nebo hlaveň)
export interface Nastroj {
  b: (g: SB) => void;
  tip: [number, number, number];
  /** kam sahá levá ruka */ lg?: [number, number, number];
  cls: string;
  /** dlouhá násada: obě ruce se kolem ní natočí podle předloktí */ ty?: boolean;
  /** kolik ran v dávce a jak silně kopne */ dav?: number;
  raz?: number;
}
/** Dřevěná násada podél Y, na konci zesílená. */
export const nasada = (g: SB, y0: number, y1: number, r: number, c: string, bow = 0, kn = 0.22, nv = 6) =>
  g.rope(
    (v, o) => o.set(0, lerp(y0, y1, v), bow * sin(v * PI)),
    v => {
      const k = (v < 0.02 || v > 0.985 ? 0.55 : 1) * (1 + kn * Math.exp(-v * 16));
      return [r * 0.86 * k, r * k];
    },
    (v, p, o) => o.set(1, 0, 0),
    { nu: 6, nv, m: LATKY.WD, w: 0, c: tone(c, 0.22, 18) }
  );
/** Obdélníkový průřez pro rope: hranatá lišta. */
const hrana = (a: number, x: number, z: number): [number, number] => {
  const k = 1 / max(abs(cos(a)), abs(sin(a)));
  return [x * k, z * k];
};
/** Plochý kus z obrysu [y, z] v rovině YZ, tloušťka podél X; kraj může mít jinou barvu a střed může být prohnutý. */
export function deska(
  g: SB,
  P: [number, number][],
  th: number,
  c: string,
  o: { kraj?: string; k?: number; zad?: string; bok?: string; mis?: number; r?: number } = {}
) {
  const n = P.length;
  let cy = 0,
    cz = 0,
    ar = 0;
  for (const [y, z] of P) {
    cy += y / n;
    cz += z / n;
  }
  for (let i = 0; i < n; i++) ar += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1];
  const Q = ar > 0 ? P : [...P].reverse(),
    k = o.r ?? 0.8,
    h = th / 2;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const A = Q[i],
        B = Q[(i + 1) % n],
        q = (p: [number, number], k: number, d = 0): [number, number, number] => [s * h + d, cy + (p[0] - cy) * k, cz + (p[1] - cz) * k],
        m = s > 0 ? c : (o.zad ?? c),
        e = o.kraj ?? m,
        C: [number, number, number] = [s * h + (o.mis ?? 0), cy, cz],
        a = q(A, k, (o.mis ?? 0) * 0.35),
        b = q(B, k, (o.mis ?? 0) * 0.35);
      if (s > 0) {
        g.tri(C, a, b, m, { j: 0.02 });
        g.quad(a, q(A, 1), q(B, 1), b, e, { j: 0.03 });
      } else {
        g.tri(C, b, a, m, { j: 0.02 });
        g.quad(b, q(B, 1), q(A, 1), a, e, { j: 0.03 });
      }
    }
  if (th > 0.004)
    for (let i = 0; i < n; i++) {
      const A = Q[i],
        B = Q[(i + 1) % n];
      g.quad([h, A[0], A[1]], [-h, A[0], A[1]], [-h, B[0], B[1]], [h, B[0], B[1]], o.bok ?? o.kraj ?? c, { j: 0.03 });
    }
}
/** Čepel: hřbet a ostří jako dvě řady bodů [y, z]; hřbet je tlustý, ostří světlé. */
function cepel(g: SB, H: number[][], O: number[][], th: number, c: string, e: string, m = 0.62) {
  for (let i = 0; i < H.length - 1; i++) {
    const p = (j: number, t: number, s: number): [number, number, number] => [
        s * th * (t < 0.01 ? 0.7 : t > 0.99 ? 0.12 : 1),
        lerp(H[j][0], O[j][0], t),
        lerp(H[j][1], O[j][1], t)
      ],
      w = sign((H[i + 1][0] - H[i][0]) * (O[i][1] - H[i][1]) - (H[i + 1][1] - H[i][1]) * (O[i][0] - H[i][0])) || 1;
    for (const s of [1, -1])
      for (const [a, b, q] of [
        [0, m, c],
        [m, 1, e]
      ] as [number, number, string][]) {
        const A = p(i, a, s),
          B = p(i + 1, a, s),
          C = p(i + 1, b, s),
          D = p(i, b, s);
        s * w > 0 ? g.quad(A, B, C, D, q, { j: 0.02 }) : g.quad(D, C, B, A, q, { j: 0.02 });
      }
    const A = p(i, 0, 1),
      B = p(i, 0, -1),
      C = p(i + 1, 0, -1),
      D = p(i + 1, 0, 1);
    w > 0 ? g.quad(A, B, C, D, dark(c, 0.7), { j: 0.02 }) : g.quad(D, C, B, A, dark(c, 0.7), { j: 0.02 });
  }
}
/** Rotační kus podél +Z od místa (x, y, z). */
const podelZ = (g: SB, x: number, y: number, z: number, P: [number, number][], c: string, seg = 8, m = LATKY.ME, k = 0.6, e = 0) =>
  g.part(
    m,
    0,
    g => {
      g.push()
        .t(x, y, z)
        .rx(PI / 2);
      g.lathe(P, c, { seg, ao: 0, e }, true);
      g.pop();
    },
    k
  );

export function nastroje2(): Record<string, Nastroj> {
  const { WD, ME, LE, RU, WO, PL, GL } = LATKY;
  const palice = (g: SB, zhava: boolean) => {
    nasada(g, -0.42, 0.5, 0.0195, '#a37c4e');
    const c = zhava ? '#ff7a26' : '#8d9492',
      e = zhava ? 0.75 : 0,
      y = 0.455;
    podelZ(
      g,
      0,
      y,
      -0.15,
      [
        [0, 0],
        [0.052, 0],
        [0.067, 0.014],
        [0.067, 0.066],
        [0.056, 0.084]
      ],
      c,
      8,
      ME,
      0.75,
      e
    );
    podelZ(
      g,
      0,
      y,
      -0.066,
      [
        [0.056, 0],
        [0.056, 0.132]
      ],
      zhava ? '#c23f16' : '#8a3226',
      8,
      ME,
      0.8,
      e * 0.7
    );
    podelZ(
      g,
      0,
      y,
      0.066,
      [
        [0.056, 0],
        [0.067, 0.018],
        [0.067, 0.07],
        [0.052, 0.084],
        [0, 0.084]
      ],
      c,
      8,
      ME,
      0.75,
      e
    );
    g.part(LE, 0, g => g.at(0, -0.4, 0, g => g.cyl(0.021, 0.022, 0.16, '#3b2c20', { seg: 6, ao: 0, open: true })));
  };
  return {
    kladivo: { cls: 'dlo', ty: true, tip: [0, 0.455, 0.13], lg: [0, -0.31, 0], b: g => palice(g, false) },
    zhavice: { cls: 'dlo', ty: true, tip: [0, 0.455, 0.13], lg: [0, -0.31, 0], b: g => palice(g, true) },
    /** malé kladívko, kterým postava buší při práci */ kladivko: {
      cls: 'mel',
      tip: [0, 0.245, 0.075],
      b: g => {
        nasada(g, -0.1, 0.27, 0.0155, '#a37c4e', 0, 0.2, 4);
        podelZ(
          g,
          0,
          0.245,
          -0.068,
          [
            [0, 0],
            [0.017, 0],
            [0.018, 0.046],
            [0.023, 0.06],
            [0.03, 0.095],
            [0.033, 0.133],
            [0.028, 0.143],
            [0, 0.143]
          ],
          '#8d9492',
          6
        );
      }
    },
    krumpac: {
      cls: 'dlo',
      ty: true,
      tip: [0, 0.39, 0.33],
      lg: [0, -0.31, 0],
      b: g => {
        nasada(g, -0.42, 0.5, 0.0195, '#a37c4e');
        g.rope(
          (v, o) => {
            const z = lerp(-0.27, 0.35, v);
            o.set(0, 0.462 - 0.85 * z * z, z);
          },
          v => {
            const t = v * 0.62 - 0.27,
              a = t < 0 ? -t / 0.27 : t / 0.35;
            return t < 0 ? [lerp(0.021, 0.034, a * a), lerp(0.026, 0.005, a)] : [lerp(0.021, 0.004, a), lerp(0.026, 0.004, a)];
          },
          (v, p, o) => o.set(1, 0, 0),
          { nu: 6, nv: 12, m: ME, w: 0, k: 0.45, c: tone('#7c8381', 0.16, 20, p => (abs(p.z) > 0.17 ? 1.75 : 0.95)) }
        );
        g.part(ME, 0, g => g.at(0, 0.42, 0, g => g.box(0.056, 0.082, 0.08, '#5d6361', { bottom: true })), 0.4);
      }
    },
    kosa: {
      cls: 'kos',
      ty: true,
      tip: [0, 0.64, 0.6],
      lg: [0, -0.34, 0],
      b: g => {
        const S = curve([
          [0, -0.66, 0.045],
          [0, -0.33, -0.012],
          [0, 0, 0],
          [0, 0.4, 0.035],
          [0, 0.72, 0.02],
          [0, 0.84, -0.025]
        ]);
        g.rope(
          S,
          v => [v > 0.985 || v < 0.01 ? 0.008 : 0.0155, v > 0.985 || v < 0.01 ? 0.008 : 0.0165],
          (v, p, o) => o.set(1, 0, 0),
          { nu: 6, nv: 10, m: WD, w: 0, c: tone('#a68658', 0.22, 12) }
        );
        for (const y of [0.075, -0.265])
          g.part(WD, 0, g =>
            g.tube(
              [
                [0, y, 0.0],
                [0, y + 0.012, -0.1]
              ],
              0.012,
              '#7d5c39',
              { seg: 5 }
            )
          );
        const n = 9,
          H: number[][] = [],
          O: number[][] = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            z = -0.04 + t * 0.78,
            y = 0.79 + 0.1 * sin(t * 1.9) - 0.26 * t * t,
            w = 0.092 * Math.pow(max(0, 1 - Math.pow(t, 2.2)), 0.7);
          H.push([y, z]);
          O.push([y - w - 0.002, z - w * 0.16]);
        }
        g.part(ME, 0, g => cepel(g, H, O, 0.007, '#7f8785', '#e6ebe8'), 0.72);
        g.part(ME, 0, g => g.at(0, 0.74, 0.01, g => g.cyl(0.021, 0.021, 0.06, '#3a3d3c', { seg: 6, ao: 0 })), 0.4);
      }
    },
    lopatka: {
      cls: 'mel',
      tip: [0, 0.4, 0.05],
      b: g => {
        nasada(g, -0.12, 0.22, 0.0165, '#b08a56', 0, 0.35, 5);
        g.part(
          ME,
          0,
          g =>
            g.at(0, 0.14, 0, g =>
              g.lathe(
                [
                  [0.019, 0],
                  [0.022, 0.05],
                  [0.02, 0.1]
                ],
                '#4b5344',
                { seg: 7, ao: 0 }
              )
            ),
          0.5
        );
        const P: [number, number][] = [
          [0.225, -0.062],
          [0.225, 0.062],
          [0.25, 0.09],
          [0.36, 0.088],
          [0.41, 0.058],
          [0.435, 0],
          [0.41, -0.058],
          [0.36, -0.088],
          [0.25, -0.09]
        ];
        g.part(ME, 0, g => deska(g, P, 0.006, '#5f6b50', { kraj: '#c4cac5', mis: 0.012, r: 0.84 }), 0.7);
      }
    },
    hokejka: {
      cls: 'kos',
      ty: true,
      tip: [0, 0.96, 0.24],
      lg: [0, -0.26, 0],
      b: g => {
        const y0 = -0.36;
        let y = y0;
        for (const [h, c, k] of [
          [0.17, '#26262a', 1.12],
          [0.44, '#c39a62', 1],
          [0.09, '#a3302a', 1],
          [0.035, '#dcd3bd', 1],
          [0.09, '#35527c', 1],
          [0.42, '#c39a62', 1]
        ] as [number, string, number][]) {
          const Y = y;
          g.rope(
            (v, o) => o.set(0, Y + h * v, 0),
            (v, a) => hrana(a, 0.0115 * k, 0.0165 * k),
            (v, p, o) => o.set(1, 0, 0),
            { nu: 8, nv: 1, m: k > 1 ? WO : WD, w: 0, c: tone(c, 0.12, 20), uv: p => [p.z + p.x, p.y] }
          );
          y += h;
        }
        // čepel svírá s holí tupý úhel, omotaná páskou
        const P: [number, number][] = [],
          d = [0.66, 0.75],
          q = [0.75, -0.66];
        for (const [a, b] of [
          [-0.03, -0.03],
          [-0.03, 0.035],
          [0.1, 0.046],
          [0.24, 0.05],
          [0.315, 0.042],
          [0.335, 0.01],
          [0.31, -0.03],
          [0.14, -0.036]
        ])
          P.push([0.885 + a * d[0] + b * q[0], 0.0 + a * d[1] + b * q[1]]);
        g.part(WO, 0, g => deska(g, P, 0.017, '#2c2c30', { kraj: '#46464b', r: 0.72 }));
      }
    },
    veslo: {
      cls: 'kos',
      ty: true,
      tip: [0, 0.95, 0],
      lg: [0, -0.36, 0],
      b: g => {
        nasada(g, -0.62, 0.62, 0.0185, '#a68a62', 0, 0.3, 7);
        const P: [number, number][] = [
          [0.56, -0.03],
          [0.56, 0.03],
          [0.66, 0.082],
          [0.95, 0.094],
          [1.02, 0.07],
          [1.03, 0],
          [1.02, -0.07],
          [0.95, -0.094],
          [0.66, -0.082]
        ];
        g.part(WD, 0, g => deska(g, P, 0.018, '#b5a17c', { kraj: '#8f3a2c', bok: '#7c6646', r: 0.72 }));
      }
    },
    kotva: {
      cls: 'dlo',
      ty: true,
      tip: [0, 0.52, 0.2],
      lg: [0, -0.33, 0],
      b: g => {
        const c = tone('#7e8a90', 0.22, 14);
        g.rope(
          (v, o) => o.set(0, -0.46 + v * 1.1, 0),
          v => [0.0235 * (1 + 0.3 * v), 0.0235 * (1 + 0.3 * v)],
          (v, p, o) => o.set(1, 0, 0),
          { nu: 6, nv: 5, m: ME, w: 0, k: 0.3, c }
        );
        // ramena s drápy
        g.rope(
          (v, o) => {
            const a = lerp(-1.32, 1.32, v);
            o.set(0, 0.32 + cos(a) * 0.33, sin(a) * 0.33);
          },
          v => {
            const e = 1 - pow2(abs(v - 0.5) * 2) * 0.45;
            return [0.03 * e, 0.036 * e];
          },
          (v, p, o) => o.set(1, 0, 0),
          { nu: 6, nv: 12, m: ME, w: 0, k: 0.3, c: tone('#7e8a90', 0.22, 14, p => (abs(p.z) > 0.27 ? 1.35 : 1)) }
        );
        for (const s of [-1, 1])
          g.part(
            ME,
            0,
            g => {
              const P: [number, number][] = [
                [0.52, s * 0.2],
                [0.44, s * 0.41],
                [0.31, s * 0.4],
                [0.37, s * 0.23]
              ];
              deska(g, P, 0.03, '#98a4a8', { kraj: '#b9c4c6', r: 0.6 });
            },
            0.45
          );
        // příčka a kruh s kusem řetězu
        g.part(
          ME,
          0,
          g =>
            g.tube(
              [
                [-0.17, -0.3, 0],
                [0.17, -0.3, 0]
              ],
              0.014,
              '#5e686c',
              { seg: 5 }
            ),
          0.3
        );
        g.rope(
          (v, o) => o.set(sin(v * 6.283) * 0.05, -0.5 + cos(v * 6.283) * 0.05, 0),
          () => [0.01, 0.01],
          (v, p, o) => o.set(p.x, p.y + 0.5, 0),
          { nu: 5, nv: 9, m: ME, w: 0, k: 0.4, c: '#6b7478' }
        );
      }
    },
    obusek: {
      cls: 'mel',
      tip: [0, 0.42, 0],
      b: g => {
        g.part(
          RU,
          0,
          g =>
            g.at(0, -0.12, 0, g =>
              g.lathe(
                [
                  [0, 0],
                  [0.021, 0.002],
                  [0.023, 0.02],
                  [0.0175, 0.032],
                  [0.0175, 0.165],
                  [0.029, 0.172],
                  [0.029, 0.188],
                  [0.0195, 0.196],
                  [0.021, 0.5],
                  [0.0175, 0.535],
                  [0, 0.545]
                ],
                '#34363b',
                { seg: 8, ao: 0 }
              )
            ),
          0
        );
        g.part(PL, 0, g => {
          for (const y of [0.11, 0.33]) g.at(0, y, 0, g => g.cyl(0.0222, 0.0222, 0.045, '#c9c4b2', { seg: 8, ao: 0, open: true }));
        });
        g.rope(
          (v, o) => o.set(sin(v * 6.283) * 0.022, -0.165 + cos(v * 6.283) * 0.05, 0.012 * sin(v * 12)),
          () => [0.0025, 0.006],
          (v, p, o) => o.set(p.x, p.y + 0.165, 0),
          { nu: 4, nv: 8, m: LE, w: 0, c: '#5c432d' }
        );
      }
    },
    kytara: {
      cls: 'dlo',
      ty: true,
      tip: [0, 0.75, 0],
      lg: [0, -0.2, 0],
      b: g => {
        const W = [
            [0.255, 0.05],
            [0.275, 0.1],
            [0.32, 0.138],
            [0.375, 0.142],
            [0.43, 0.122],
            [0.475, 0.118],
            [0.53, 0.15],
            [0.59, 0.186],
            [0.65, 0.196],
            [0.71, 0.176],
            [0.755, 0.12],
            [0.775, 0.05]
          ],
          P: [number, number][] = [...W.map(w => [w[0], w[1]] as [number, number]), ...[...W].reverse().map(w => [w[0], -w[1]] as [number, number])],
          l = '#d3a05c';
        g.part(WD, 0, g => deska(g, P, 0.092, l, { kraj: '#a5652f', bok: '#5e3520', zad: '#70412a', r: 0.86 }), 0.5);
        // ozvučný otvor, kobylka, struny
        g.part(PL, 0, g => {
          for (const [r, c, x] of [
            [0.06, '#7d4a28', 0.0465],
            [0.05, '#1a120d', 0.0478]
          ] as [number, string, number][])
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * 2 * PI,
                b = ((i + 1) / 10) * 2 * PI;
              g.tri([x, 0.455, 0], [x, 0.455 + cos(a) * r, sin(a) * r], [x, 0.455 + cos(b) * r, sin(b) * r], c, { j: 0 });
            }
          g.at(0.05, 0.615, 0, g => g.box(0.012, 0.022, 0.12, '#2b1b12'));
          for (const z of [-0.012, 0.012])
            g.quad([0.054, -0.13, z - 0.002], [0.054, 0.62, z - 0.002], [0.054, 0.62, z + 0.002], [0.054, -0.13, z + 0.002], '#e8dfc6', { j: 0 });
        });
        g.rope(
          (v, o) => o.set(0.028, lerp(-0.17, 0.3, v), 0),
          (v, a) => hrana(a, 0.015, 0.0245),
          (v, p, o) => o.set(1, 0, 0),
          { nu: 8, nv: 3, m: WD, w: 0, c: (p, u) => mul(lin(p.x > 0.034 ? '#3a271b' : '#8a5a34'), 1) }
        );
        g.push().t(0.012, 0, 0);
        g.part(
          WD,
          0,
          g =>
            deska(
              g,
              [
                [-0.16, -0.028],
                [-0.16, 0.028],
                [-0.3, 0.042],
                [-0.33, 0.03],
                [-0.33, -0.03],
                [-0.3, -0.042]
              ],
              0.022,
              '#6b3f26',
              { r: 0.7 }
            ),
          0.5
        );
        g.pop();
        g.part(ME, 0, g => {
          for (const s of [-1, 1]) for (const y of [-0.2, -0.24, -0.28]) g.at(0.012, y, s * 0.052, g => g.box(0.012, 0.014, 0.018, '#c9c2a8'));
        });
      }
    },
    savle: {
      cls: 'sav',
      tip: [0, 0.8, -0.1],
      b: g => {
        const H: number[][] = [],
          O: number[][] = [],
          n = 9;
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            y = 0.065 + t * 0.79,
            z = 0.012 + 0.05 * t - 0.2 * t * t,
            w = 0.05 * (1 - 0.18 * t) * (t > 0.86 ? sqrt(max(0, 1 - pow2((t - 0.86) / 0.14))) : 1);
          H.push([y, z - 0.022]);
          O.push([y, z - 0.022 + w]);
        }
        g.part(ME, 0, g => cepel(g, H, O, 0.0075, '#a9b1b0', '#f4f8f5', 0.45), 1);
        g.rope(
          curve([
            [0, -0.075, -0.018],
            [0, -0.03, 0.002],
            [0, 0.03, 0.002],
            [0, 0.07, -0.002]
          ]),
          v => [0.0115 * (1 + 0.12 * sin(v * 26)), 0.016 * (1 + 0.12 * sin(v * 26))],
          (v, p, o) => o.set(1, 0, 0),
          { nu: 6, nv: 7, m: LE, w: 0, c: '#33261d' }
        );
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.052, 0.002, g => g.box(0.028, 0.02, 0.046, '#d2a748', { bottom: true }));
            g.push().t(0, -0.1, -0.024).rx(0.35);
            g.box(0.03, 0.04, 0.046, '#d2a748', { bottom: true });
            g.pop();
          },
          0.9
        );
      }
    },
    revolver: {
      cls: 'pis',
      tip: [0, 0.058, 0.205],
      lg: [0, -0.03, 0.012],
      b: g => {
        podelZ(
          g,
          0,
          0.044,
          0.004,
          [
            [0, 0],
            [0.021, 0],
            [0.0245, 0.007],
            [0.0245, 0.054],
            [0.02, 0.062]
          ],
          '#6a7175',
          7,
          ME,
          0.9
        );
        podelZ(
          g,
          0,
          0.056,
          0.064,
          [
            [0.0135, 0],
            [0.0105, 0.03],
            [0.0098, 0.128],
            [0.012, 0.132],
            [0.012, 0.142],
            [0.006, 0.142]
          ],
          '#4b5155',
          7,
          ME,
          0.85
        );
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.014, 0.022, g => g.box(0.02, 0.064, 0.1, '#4b5155', { bottom: true }));
            g.at(0, 0.03, 0.115, g => g.box(0.008, 0.01, 0.1, '#3d4246', { bottom: true }));
            g.at(0, 0.066, 0.192, g => g.box(0.004, 0.018, 0.016, '#3d4246'));
            g.push().t(0, 0.066, -0.03).rx(-0.55).box(0.009, 0.026, 0.012, '#6a7175').pop();
            g.tube(
              [
                [0, 0.016, 0.062],
                [0, -0.016, 0.05],
                [0, -0.018, 0.016],
                [0, 0.004, 0.0]
              ],
              0.0032,
              '#4b5155',
              { seg: 4 }
            );
          },
          0.85
        );
        g.rope(
          curve([
            [0, 0.03, -0.018],
            [0, -0.012, -0.026],
            [0, -0.05, -0.038],
            [0, -0.08, -0.044]
          ]),
          v => [(0.019 + 0.008 * v * v) * (v > 0.97 ? 0.3 : 1), (0.0135 + 0.003 * v) * (v > 0.97 ? 0.3 : 1)],
          (v, p, o) => o.set(0, 0, 1),
          { nu: 7, nv: 5, m: WD, w: 0, c: tone('#8a5230', 0.16, 30) }
        );
      }
    },
    raketnice: {
      cls: 'pis',
      tip: [0, 0.05, 0.2],
      lg: [0, -0.03, 0.012],
      b: g => {
        podelZ(
          g,
          0,
          0.05,
          0.02,
          [
            [0.0245, 0],
            [0.026, 0.02],
            [0.0225, 0.03],
            [0.0225, 0.13]
          ],
          '#8d8a7c',
          8,
          ME,
          0.75
        );
        podelZ(
          g,
          0,
          0.05,
          0.15,
          [
            [0.0265, 0],
            [0.0275, 0.02],
            [0.0275, 0.042],
            [0.02, 0.042],
            [0.018, 0.0]
          ],
          '#d0532c',
          8,
          PL,
          0.9
        );
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.012, 0.004, g => g.box(0.026, 0.066, 0.07, '#5a5d5c', { bottom: true }));
            g.push().t(0, 0.07, -0.024).rx(-0.5).box(0.01, 0.026, 0.012, '#7d8080').pop();
            g.tube(
              [
                [0, 0.014, 0.055],
                [0, -0.014, 0.045],
                [0, -0.016, 0.014],
                [0, 0.004, 0.0]
              ],
              0.0035,
              '#4b5155',
              { seg: 4 }
            );
          },
          0.6
        );
        g.rope(
          curve([
            [0, 0.03, -0.014],
            [0, -0.012, -0.022],
            [0, -0.05, -0.032],
            [0, -0.082, -0.036]
          ]),
          v => [0.021 * (v > 0.97 ? 0.3 : 1), 0.015 * (v > 0.97 ? 0.3 : 1)],
          (v, p, o) => o.set(0, 0, 1),
          { nu: 7, nv: 5, m: RU, w: 0, c: '#2c2622' }
        );
      }
    },
    obrez: {
      cls: 'obr',
      tip: [0, 0.058, 0.43],
      lg: [0, 0.018, 0.2],
      raz: 1.7,
      b: g => {
        for (const x of [-0.0165, 0.0165])
          podelZ(
            g,
            x,
            0.058,
            0.06,
            [
              [0.0185, 0],
              [0.0165, 0.1],
              [0.0165, 0.345],
              [0.0185, 0.35],
              [0.0185, 0.37],
              [0.011, 0.37],
              [0.01, 0.3]
            ],
            '#565c5f',
            7,
            ME,
            0.85
          );
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.014, 0.02, g => g.box(0.05, 0.062, 0.12, '#6b706e', { bottom: true }));
            for (const x of [-0.013, 0.013]) g.push().t(x, 0.074, -0.03).rx(-0.6).box(0.009, 0.026, 0.012, '#8b908d').pop();
            g.tube(
              [
                [0, 0.016, 0.07],
                [0, -0.016, 0.058],
                [0, -0.016, 0.012],
                [0, 0.012, 0.0]
              ],
              0.0035,
              '#4b5155',
              { seg: 4 }
            );
          },
          0.7
        );
        g.rope(
          (v, q) => q.set(0, 0.034, lerp(0.1, 0.27, v)),
          v => [0.02 * (v > 0.98 || v < 0.02 ? 0.5 : 1), 0.031 * (v > 0.98 || v < 0.02 ? 0.5 : 1)],
          (v, p, q) => q.set(0, 1, 0),
          { nu: 7, nv: 4, m: WD, w: 0, c: tone('#96623a', 0.2, 20) }
        );
        g.rope(
          curve([
            [0, 0.044, -0.03],
            [0, 0.028, -0.075],
            [0, -0.012, -0.115],
            [0, -0.06, -0.135]
          ]),
          v => [(0.025 - 0.004 * v) * (v > 0.97 ? 0.35 : 1), 0.018 * (v > 0.97 ? 0.35 : 1)],
          (v, p, o) => o.set(0, 0.6, 1),
          { nu: 7, nv: 6, m: WD, w: 0, c: tone('#96623a', 0.2, 20) }
        );
        g.part(WO, 0, g => g.at(0, -0.062, -0.132, g => g.cyl(0.021, 0.021, 0.02, '#c9c2ac', { seg: 7, ao: 0 })));
      }
    },
    kuse: {
      cls: 'gun',
      tip: [0, 0.075, 0.56],
      lg: [0, 0.012, 0.27],
      raz: 0.35,
      b: g => {
        const wd = tone('#8d5f38', 0.2, 16);
        g.rope(
          (v, q) => q.set(0, 0.04, lerp(-0.02, 0.5, v)),
          (v, a) => hrana(a, 0.022 * (v > 0.98 ? 0.6 : 1), 0.02 * (v > 0.98 ? 0.6 : 1)),
          (v, p, q) => q.set(0, 1, 0),
          { nu: 8, nv: 4, m: WD, w: 0, c: wd }
        );
        g.rope(
          (v, q) => q.set(0, lerp(0.034, -0.038, smooth(clamp(v))), -v * 0.32),
          v => [lerp(0.021, 0.056, ss(0.15, 1, v)) * (v > 0.985 ? 0.2 : 1), lerp(0.017, 0.02, v) * (v > 0.985 ? 0.2 : 1)],
          (v, p, q) => q.set(0, 1, 0),
          { nu: 7, nv: 6, m: WD, w: 0, c: wd }
        );
        // luk z listového pera, tětiva, třmen
        g.rope(
          (v, o) => {
            const x = lerp(-0.4, 0.4, v);
            o.set(x, 0.052, 0.47 - 0.85 * x * x - 0.02 * abs(x));
          },
          v => {
            const e = 1 - abs(v - 0.5) * 1.3;
            return [0.007 + 0.006 * e, 0.012 + 0.016 * e];
          },
          (v, p, o) => o.set(0, 0, 1),
          { nu: 6, nv: 12, m: ME, w: 0, k: 0.8, c: tone('#6d7678', 0.14, 14, p => (abs(p.x) > 0.3 ? 1.5 : 1)) }
        );
        g.part(WO, 0, g => {
          for (const s of [-1, 1])
            g.tube(
              [
                [s * 0.392, 0.054, 0.338],
                [s * 0.012, 0.07, 0.1]
              ],
              0.0042,
              '#e2d9c0',
              { seg: 4 }
            );
          g.at(0, 0.03, 0.44, g => g.box(0.06, 0.046, 0.05, '#c2b48f', { bottom: true }));
        });
        g.rope(
          (v, o) => o.set(sin(v * 5.4 - 2.7) * 0.05, 0.05, 0.545 - cos(v * 5.4 - 2.7) * 0.045),
          () => [0.005, 0.007],
          (v, p, o) => o.set(p.x, 0, p.z - 0.545),
          { nu: 4, nv: 8, m: ME, w: 0, k: 0.6, c: '#565d5f' }
        );
        // šipka s opeřením
        podelZ(
          g,
          0,
          0.074,
          0.11,
          [
            [0.0055, 0],
            [0.0055, 0.4]
          ],
          '#d8c69a',
          5,
          WD,
          0.5
        );
        podelZ(
          g,
          0,
          0.074,
          0.505,
          [
            [0.0075, 0],
            [0.012, 0.012],
            [0, 0.06]
          ],
          '#aab2b1',
          5,
          ME,
          0.9
        );
        g.part(PL, 0, g => g.at(0, 0.076, 0.135, g => g.box(0.004, 0.024, 0.07, '#b8402f')));
        g.part(
          ME,
          0,
          g => {
            g.tube(
              [
                [0, 0.018, 0.075],
                [0, -0.022, 0.04],
                [0, -0.03, -0.04]
              ],
              0.0045,
              '#4b5155',
              { seg: 4 }
            );
            g.at(0, 0.055, 0.085, g => g.box(0.026, 0.022, 0.03, '#6b706e'));
          },
          0.6
        );
      }
    },
    ppsh: {
      cls: 'gun',
      tip: [0, 0.055, 0.57],
      lg: [0, 0.0, 0.31],
      dav: 4,
      raz: 0.42,
      b: g => {
        const st = '#4a4f52',
          wd = tone('#99643a', 0.2, 16);
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.03, 0.05, g => g.box(0.044, 0.05, 0.24, st, { bottom: true }));
            g.at(0, 0.08, 0.06, g => g.box(0.026, 0.012, 0.18, '#5d6366'));
            g.at(0, 0.08, 0.5, g => g.box(0.005, 0.024, 0.012, '#33373a'));
            g.at(0.028, 0.056, 0.02, g => g.box(0.026, 0.012, 0.012, '#8b908d'));
            g.tube(
              [
                [0, 0.02, 0.1],
                [0, -0.014, 0.085],
                [0, -0.014, 0.03],
                [0, 0.014, 0.015]
              ],
              0.0035,
              '#33373a',
              { seg: 4 }
            );
          },
          0.8
        );
        // děrovaný plášť hlavně: světlé a tmavé kroužky
        podelZ(
          g,
          0,
          0.055,
          0.17,
          [
            [0.0235, 0],
            [0.0235, 0.3],
            [0.021, 0.34],
            [0.0215, 0.385],
            [0.011, 0.385],
            [0.009, 0.3]
          ],
          st,
          8,
          ME,
          0.85
        );
        g.part(PL, 0, g => {
          for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.at(s * 0.0205, 0.046, 0.205 + i * 0.055, g => g.box(0.008, 0.019, 0.026, '#121314'));
        });
        // buben: čela kolmo k hlavni, prolis a střed
        podelZ(
          g,
          0,
          -0.045,
          0.135,
          [
            [0, 0],
            [0.082, 0],
            [0.09, 0.008],
            [0.09, 0.062],
            [0.082, 0.07],
            [0.05, 0.072],
            [0.046, 0.066],
            [0.018, 0.066],
            [0.016, 0.078],
            [0, 0.078]
          ],
          '#646c6f',
          14,
          ME,
          0.85
        );
        g.rope(
          (v, q) => q.set(0, lerp(0.05, -0.052, smooth(clamp(v))), 0.05 - v * 0.38),
          v => [lerp(0.024, 0.056, ss(0.25, 1, v)) * (v > 0.985 || v < 0.01 ? 0.3 : 1), lerp(0.021, 0.02, v) * (v > 0.985 || v < 0.01 ? 0.3 : 1)],
          (v, p, q) => q.set(0, 1, 0),
          { nu: 8, nv: 8, m: WD, w: 0, c: wd }
        );
        g.rope(
          (v, q) => q.set(0.01, lerp(-0.02, 0.03, v) - sin(v * PI) * 0.1, lerp(-0.26, 0.42, v)),
          () => [0.003, 0.011],
          (v, p, q) => q.set(1, 0, 0),
          { nu: 4, nv: 8, m: LE, w: 0, c: '#5c4630' }
        );
      }
    },
    rpk: {
      cls: 'gun',
      tip: [0, 0.055, 0.98],
      lg: [0, 0.008, 0.3],
      dav: 4,
      raz: 0.6,
      b: g => {
        const st = '#474c4f',
          wd = tone('#99643a', 0.2, 16);
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.016, 0.07, g => g.box(0.05, 0.068, 0.34, st, { bottom: true }));
            g.at(0, 0.076, 0.8, g => g.box(0.005, 0.03, 0.012, '#33373a'));
            g.tube(
              [
                [0, 0.02, 0.06],
                [0, -0.014, 0.045],
                [0, -0.014, -0.01],
                [0, 0.012, -0.03]
              ],
              0.0035,
              '#33373a',
              { seg: 4 }
            );
            // dvojnožka, přiklopená šikmo dozadu
            for (const s of [-1, 1]) {
              g.tube(
                [
                  [0, 0.04, 0.66],
                  [s * 0.055, -0.1, 0.56],
                  [s * 0.075, -0.21, 0.49]
                ],
                0.0065,
                '#5d6366',
                { seg: 4 }
              );
              g.at(s * 0.075, -0.222, 0.488, g => g.box(0.034, 0.012, 0.03, '#5d6366', { bottom: true }));
            }
          },
          0.8
        );
        podelZ(
          g,
          0,
          0.055,
          0.24,
          [
            [0.021, 0],
            [0.021, 0.3],
            [0.0125, 0.32],
            [0.0125, 0.62],
            [0.012, 0.65],
            [0.024, 0.74],
            [0.012, 0.74]
          ],
          st,
          7,
          ME,
          0.85
        );
        // talíř zásobníku navrchu
        g.part(
          ME,
          0,
          g => {
            g.push().t(0, 0.092, 0.13);
            g.lathe(
              [
                [0.05, 0],
                [0.138, 0.004],
                [0.145, 0.014],
                [0.143, 0.024],
                [0.1, 0.036],
                [0.05, 0.04],
                [0.046, 0.05],
                [0.014, 0.05],
                [0, 0.056]
              ],
              '#70787b',
              { seg: 16, ao: 0 }
            );
            for (let i = 0; i < 8; i++) {
              g.push()
                .ry((i / 8) * 2 * PI)
                .t(0.098, 0.034, 0)
                .rz(-0.24);
              g.box(0.07, 0.006, 0.012, '#8b9396');
              g.pop();
            }
            g.pop();
          },
          0.9
        );
        g.rope(
          (v, q) => q.set(0, lerp(0.04, -0.05, smooth(clamp(v))), -0.09 - v * 0.28),
          v => [lerp(0.022, 0.062, ss(0.05, 1, v)) * (v > 0.985 || v < 0.01 ? 0.3 : 1), lerp(0.02, 0.022, v) * (v > 0.985 || v < 0.01 ? 0.3 : 1)],
          (v, p, q) => q.set(0, 1, 0),
          { nu: 8, nv: 6, m: WD, w: 0, c: wd }
        );
        g.rope(
          (v, q) => q.set(0, 0.03 - v * 0.105, -0.05 - v * 0.03),
          v => [0.019 * (v > 0.97 ? 0.4 : 1), 0.0145 * (v > 0.97 ? 0.4 : 1)],
          (v, p, q) => q.set(0, 0, 1),
          { nu: 6, nv: 3, m: WD, w: 0, c: wd }
        );
      }
    },
    sks: {
      cls: 'gun',
      tip: [0, 0.055, 0.86],
      lg: [0, 0.012, 0.33],
      b: g => {
        gun(g, { L: 0.76, r: 0.0098, two: false, wood: '#a06a3c', stock: 0.34, fore: [0.0, 0.5], mag: 0, sling: true });
        podelZ(
          g,
          0,
          0.082,
          0.16,
          [
            [0.0095, 0],
            [0.0095, 0.36],
            [0.013, 0.365],
            [0.013, 0.39]
          ],
          '#4a4f52',
          6,
          ME,
          0.8
        );
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.066, 0.04, g => g.box(0.03, 0.022, 0.2, '#575d60'));
            g.push().t(0, -0.05, 0.12).rx(0.18).box(0.024, 0.07, 0.08, '#4a4f52', { bottom: true }).pop();
            g.at(0, 0.064, 0.76, g => g.box(0.006, 0.034, 0.02, '#33373a'));
            // sklopený bodák pod hlavní
            g.at(0, 0.022, 0.66, g => g.box(0.007, 0.018, 0.3, '#d9dedb', { bottom: true }));
            g.at(0, 0.02, 0.8, g => g.box(0.016, 0.03, 0.026, '#5d6366', { bottom: true }));
          },
          0.9
        );
      }
    },
    svd: {
      cls: 'gun',
      tip: [0, 0.055, 1.02],
      lg: [0, 0.018, 0.36],
      raz: 1.25,
      b: g => {
        const st = '#474c4f',
          wd = tone('#a8642f', 0.18, 16);
        g.part(
          ME,
          0,
          g => {
            g.at(0, 0.022, 0.05, g => g.box(0.036, 0.056, 0.27, st, { bottom: true }));
            g.push().t(0, -0.06, 0.155).rx(0.22).box(0.024, 0.09, 0.07, '#3d4246', { bottom: true }).pop();
            g.at(0, 0.066, 0.74, g => g.box(0.005, 0.03, 0.014, '#33373a'));
            g.at(-0.022, 0.07, 0.05, g => g.box(0.014, 0.03, 0.08, '#4a4f52', { bottom: true }));
            g.tube(
              [
                [0, 0.02, 0.06],
                [0, -0.012, 0.045],
                [0, -0.012, -0.005],
                [0, 0.014, -0.02]
              ],
              0.0035,
              '#33373a',
              { seg: 4 }
            );
          },
          0.85
        );
        podelZ(
          g,
          0,
          0.055,
          0.18,
          [
            [0.01, 0],
            [0.0095, 0.7],
            [0.013, 0.71],
            [0.013, 0.84],
            [0.006, 0.84]
          ],
          st,
          7,
          ME,
          0.85
        );
        // dalekohled s gumovou očnicí a zelenavým sklem
        podelZ(
          g,
          -0.012,
          0.118,
          -0.075,
          [
            [0.012, 0],
            [0.021, 0.004],
            [0.021, 0.05],
            [0.0165, 0.066],
            [0.0165, 0.15],
            [0.0225, 0.18],
            [0.0225, 0.235],
            [0.017, 0.236],
            [0.016, 0.225],
            [0, 0.225]
          ],
          '#3e4643',
          8,
          ME,
          0.9
        );
        podelZ(
          g,
          -0.012,
          0.118,
          0.152,
          [
            [0.0165, 0],
            [0, 0.003]
          ],
          '#9fd8c4',
          8,
          PL,
          0,
          0.35
        );
        g.part(ME, 0, g => g.at(-0.012, 0.13, 0.03, g => g.cyl(0.009, 0.009, 0.022, '#565e5b', { seg: 6 })), 0.8);
        // předpažbí s průduchy a rámová pažba s otvorem
        g.rope(
          (v, q) => q.set(0, 0.044, lerp(0.19, 0.5, v)),
          v => [0.026 * (v > 0.98 || v < 0.02 ? 0.6 : 1 - 0.18 * v), 0.021 * (v > 0.98 || v < 0.02 ? 0.6 : 1)],
          (v, p, q) => q.set(0, 1, 0),
          { nu: 7, nv: 4, m: WD, w: 0, c: wd }
        );
        g.part(PL, 0, g => {
          for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.at(s * 0.0185, 0.05, 0.25 + i * 0.055, g => g.box(0.006, 0.011, 0.034, '#15110e'));
        });
        const lis = (P: number[][], r: [number, number]) =>
          g.rope(
            curve(P),
            v => [r[0] * (v < 0.01 || v > 0.985 ? 0.4 : 1), r[1] * (v < 0.01 || v > 0.985 ? 0.4 : 1)],
            (v, p, q) => q.set(0, 1, 0.2),
            { nu: 6, nv: 6, m: WD, w: 0, c: wd }
          );
        lis(
          [
            [0, 0.05, -0.03],
            [0, 0.046, -0.14],
            [0, 0.034, -0.26],
            [0, 0.026, -0.35]
          ],
          [0.015, 0.016]
        );
        lis(
          [
            [0, 0.02, -0.02],
            [0, -0.05, -0.045],
            [0, -0.075, -0.1],
            [0, -0.065, -0.2],
            [0, -0.075, -0.345]
          ],
          [0.016, 0.0155]
        );
        g.part(WD, 0, g => g.at(0, -0.092, -0.345, g => g.box(0.034, 0.135, 0.03, '#a8642f', { bottom: true })));
        g.part(RU, 0, g => g.at(0, -0.094, -0.363, g => g.box(0.034, 0.138, 0.012, '#2b2724', { bottom: true })));
        g.rope(
          (v, q) => q.set(0.012, lerp(-0.06, 0.03, v) - sin(v * PI) * 0.09, lerp(-0.3, 0.52, v)),
          () => [0.003, 0.011],
          (v, p, q) => q.set(1, 0, 0),
          { nu: 4, nv: 8, m: LE, w: 0, c: '#5c4630' }
        );
      }
    }
  };
}
const pow2 = (x: number) => x * x;

// ───────────────────────── oděv (doplňky střihů z tabulky CUT)
interface Telo {
  g: SB;
  S: Sty;
  D: (n: number) => number;
  H: any;
  cb: string;
  sk: string;
  wB: any;
  uvC: any;
  patch: any;
  button: any;
  ring: any;
  belt: any;
  radial: any;
  neckRing: any;
  collar: any;
  lay: any;
  lapel: any;
  hoodDown: any;
}
/** Popruh po plášti danými body [úhel, výška]. */
function popruh(g: SB, H: any, P: number[][], c: string, sir = 0.02, off = 0.014, nv = 7, w: any = wT, m = LATKY.LE) {
  const K = curve(P.map(p => [p[0], p[1], 0]));
  g.rope(
    (v, q) => {
      K(v, q);
      H.pt(q.x, q.y, off, q);
    },
    () => [0.006, sir],
    (v, p, q) => q.set(p.x, 0, p.z),
    { nu: 4, nv, m, w, c: tone(c, 0.14, 20) }
  );
}
/** Krabička přisazená na plášť: úhel, výška, odsazení, rozměry. */
function krabicka(
  g: SB,
  H: any,
  th: number,
  y: number,
  off: number,
  w: number,
  h: number,
  d: number,
  c: string,
  o: { m?: number; w?: any; k?: number; rz?: number; e?: number } = {}
) {
  const p = V3();
  H.pt(th, y, off, p);
  g.push().t(p.x, p.y, p.z).ry(th);
  if (o.rz) g.rz(o.rz);
  g.part(o.m ?? LATKY.LE, o.w ?? wT, g => g.box(w, h, d, c, { bottom: true, ao: 0.12, e: o.e }), o.k ?? 0);
  g.pop();
}
/** Kapuce shozená na záda v libovolné barvě. */
function kapuceDolu(g: SB, D: (n: number) => number, c: string, m: number, r = 0.04, cip = 0) {
  g.surf(
    (u, v, q) => {
      const t = lerp(-0.64, 0.64, u) * PI + PI,
        b = sin(v * PI),
        z = max(0, -cos(t));
      q.set(
        sin(t) * (0.112 + b * r) * (1 - cip * v * 0.5),
        1.515 - v * (0.125 + cip * z * 0.16) + b * 0.014,
        -0.022 + cos(t) * (0.097 + b * (r + 0.035) + cip * v * 0.03)
      );
    },
    { nu: D(13), nv: 5, m, w: wT, c: tone(c, 0.15, 9, (p, u, v) => 0.75 + 0.4 * sin(v * PI)), flip: true }
  );
}
export function telo2(o: Telo) {
  const { g, S, D, H, cb, wB, uvC, button, ring, neckRing, collar, hoodDown } = o,
    { WO, LE, ME, RU, KN, PL, MK } = LATKY,
    b = S.body,
    ak = S.ak,
    kus = (t0: number, t1: number, ...a: any[]) => o.patch(min(t0, t1), max(t0, t1), ...a),
    box = (th: number, y: number, off: number, w: number, h: number, d: number, c: string, x: any = {}) => krabicka(g, H, th, y, off, w, h, d, c, x),
    lim = (y: number, a: number, b: number, h: number, th: number, c: string, m = WO) =>
      g.rope(
        neckRing(y, a, b),
        () => [th, h],
        (v: number, p: V, q: V) => q.set(p.x, 0, p.z),
        { nu: 6, nv: D(13), m, w: wN, c: tone(c, 0.12), sw: true }
      );
  if (b === 'oblek') {
    // přetočený přední díl na patentky, stažený pas, dozimetr na řemínku
    const t = dark(cb, 0.46);
    kus(-0.1, 0.5, H.y0 + 0.03, 1.43, 0.012, tone(dark(cb, 0.8), 0.12), RU, 2, 8);
    ring(1.0, 0.044, 0.013, tone(t, 0.1), RU, 18, 0.008);
    box(0.02, 0.978, 0.02, 0.062, 0.046, 0.012, '#b3af98', { m: ME, k: 0.7 });
    for (const y of [1.15, 1.29]) {
      kus(0.22, 0.9, y - 0.015, y + 0.015, 0.022, tone(t, 0.1), RU, 1, 1);
      box(0.32, y - 0.012, 0.02, 0.024, 0.024, 0.006, '#d0cbb4', { m: ME, k: 0.8 });
    }
    popruh(
      g,
      H,
      [
        [-0.34, 1.45],
        [-0.56, 1.34],
        [-0.62, 1.24]
      ],
      '#4a3a28',
      0.012
    );
    box(-0.62, 1.13, 0.014, 0.08, 0.108, 0.04, '#59664a', { m: PL });
    box(-0.62, 1.196, 0.048, 0.052, 0.026, 0.008, '#ffb347', { m: PL, e: 0.55 });
    if (S.head !== 'kapuce' && S.znak !== 'sef_kazach') hoodDown(RU, 0.84, 0.05);
  } else if (b === 'chalat') {
    // výstřih s košilí, zapnutí přes sebe s lemem, široká šerpa se šátkem na boku
    const l = ak ?? '#c9a13e',
      s = S.v == 1 ? '#3f7f78' : S.v == 2 ? '#a83a30' : '#c98a2e',
      sr = ak ?? s;
    kus(
      -0.34,
      0.34,
      1.16,
      1.478,
      0.004,
      (p: V) => (p.y > 1.43 ? mul(lin(S.sk), 0.85) : mul(lin('#aaa390'), 0.84 + 0.2 * n3(p.x * 40, p.y * 25, 1))),
      WO,
      3,
      4
    );
    // odspodu nahoru, jinak by byl lem naruby
    const lem = (P: number[][], w: number, nv: number) => {
      const K = curve([...P].sort((a, b) => a[1] - b[1]).map(p => [p[0], p[1], 0])),
        q0 = V3();
      g.surf(
        (u, v, q) => {
          K(v, q0);
          H.pt(q0.x + ((u - 0.5) * w) / 0.19, q0.y, 0.012 + 0.008 * sin(u * PI), q);
        },
        { nu: 3, nv, m: WO, w: wB, c: tone(l, 0.16, 16, (p, u) => (u > 0.2 && u < 0.8 ? 1 : 0.6)), uv: uvC }
      );
    };
    lem(
      [
        [-0.44, 1.475],
        [-0.36, 1.38],
        [-0.16, 1.2],
        [0.1, 1.05]
      ],
      0.05,
      6
    );
    lem(
      [
        [0.44, 1.475],
        [0.36, 1.38],
        [0.22, 1.2],
        [0.12, 1.06]
      ].reverse(),
      0.05,
      5
    );
    lem(
      [
        [0.2, H.y0 + 0.02],
        [0.17, 0.6],
        [0.14, 0.82],
        [0.12, 1.0]
      ],
      0.05,
      5
    );
    ring(H.y0 + 0.035, 0.05, 0.008, tone(l, 0.16, 16), WO, 22, 0.002, wC);
    g.surf(
      (u, v, q) => {
        const a = (u - 0.5) * 2 * PI,
          y = 1.035 + (v - 0.5) * 0.115 + 0.012 * sin(a + 0.6);
        H.pt(a, y, 0.006 + sin(v * PI) * 0.02 + 0.004 * sin(v * 19 + a), q);
      },
      { nu: D(18), nv: 5, m: WO, w: wT, c: tone(sr, 0.14, 14, (p, u, v) => 0.66 + 0.5 * abs(sin(v * 9.4 + sin(u * 6.3)))), uv: uvC }
    );
    // uzel a cípy
    for (const k of [0, 1])
      g.rope(
        (v, q) => H.pt(0.46 + k * 0.16 + v * 0.05, 1.04 - v * (0.26 - k * 0.07), 0.03 + 0.016 * sin(v * PI), q),
        v => [0.01 + 0.006 * (1 - v), 0.018 + 0.022 * v],
        (v, p, q) => q.set(p.x, 0, p.z),
        { nu: 5, nv: 4, m: WO, w: wC, c: tone(sr, 0.16, 16, (p, u, v) => (v > 0.86 ? 1.5 : 0.9)) }
      );
  } else if (b === 'uniforma') {
    const r = ak ?? '#a8322a',
      zl = '#d9ad4a',
      rem = '#54371f';
    kus(-0.44, 0.1, H.y0 + 0.02, 1.4, 0.008, tone(dark(cb, 0.9), 0.13), WO, 2, 9);
    for (const y of [0.78, 0.91, 1.115, 1.22, 1.325]) for (const t of [-0.34, 0.24]) button(t * (y > 1.3 ? 1.25 : 1), y, zl, 0.0145);
    collar(1.5, 0.083, 0.081, 0.032, 0.014, WO, 0.86);
    for (const s of [-1, 1]) {
      kus(s * 0.2, s * 0.66, 1.424, 1.468, 0.022, tone(r, 0.08), WO, 1, 1);
      kus(s * 0.42, s * 0.88, 1.235, 1.28, 0.016, tone(dark(cb, 0.8)), WO, 1, 1);
      // nárameníky se zlatým pruhem
      g.push()
        .t(s * 0.156, 1.482, -0.006)
        .rz(-s * 0.2);
      g.part(WO, wA(s, false), g => g.box(0.118, 0.014, 0.066, r));
      g.part(
        ME,
        wA(s, false),
        g => g.at(0, 0.0135, 0, g => g.box(0.112, 0.004, 0.016, zl)) && g.at(s * 0.036, 0.015, 0, g => g.box(0.026, 0.006, 0.03, '#f3dc9a')),
        0.9
      );
      g.pop();
    }
    ring(1.03, 0.058, 0.014, tone(rem, 0.12), LE, 18, 0.008);
    box(0, 1.003, 0.022, 0.07, 0.054, 0.01, zl, { m: ME, k: 0.9 });
    popruh(
      g,
      H,
      [
        [-0.4, 1.455],
        [-0.22, 1.34],
        [0.2, 1.18],
        [0.66, 1.05]
      ],
      rem,
      0.019,
      0.016
    );
    popruh(
      g,
      H,
      [
        [PI + 0.4, 1.455],
        [PI + 0.25, 1.34],
        [PI - 0.2, 1.18],
        [PI - 0.6, 1.05]
      ],
      rem,
      0.019,
      0.014,
      6
    );
    box(-1.2, 0.86, 0.012, 0.08, 0.15, 0.055, rem, { w: wB, rz: 0.1 });
    box(-1.2, 0.975, 0.01, 0.09, 0.05, 0.064, dark(rem, 1.35), { w: wB, rz: 0.1 });
  } else if (b === 'cerkeska') {
    const be = ak ?? '#a8322a',
      st = '#b9b4a2',
      tm = '#2c221b';
    kus(-0.34, 0.34, 1.06, 1.478, 0.004, tone(be, 0.14, 14), WO, 4, 5);
    lim(1.507, 0.072, 0.07, 0.034, 0.011, be);
    for (let i = 0; i < 4; i++) box(0, 1.17 + i * 0.075, 0.006, 0.012, 0.012, 0.006, st, { m: ME, k: 0.9 });
    for (const s of [-1, 1]) {
      g.rope(
        (v, q) => H.pt(s * lerp(0.03, 0.42, Math.pow(max(0, v), 1.15)), lerp(1.06, 1.472, v), 0.012, q),
        () => [0.007, 0.014],
        (v, p, q) => q.set(p.x, 0, p.z),
        { nu: 4, nv: 6, m: WO, w: wT, c: st }
      );
      // pouzdra na náboje: tmavý sešívaný pás, z něj světlé konce
      g.surf(
        (u, v, q) => {
          const i = Math.round(u * 12),
            r = i % 2 ? 1 : 0;
          H.pt(s * lerp(0.44, 1.12, u), lerp(1.2, 1.318, v) + 0.026 * u, (v < 0.02 || v > 0.98 ? 0.004 : 0.01) + 0.013 * r, q);
        },
        {
          nu: 12,
          nv: 4,
          m: PL,
          w: wT,
          flip: s < 0,
          c: (p, u, v) =>
            v < 0.45 ? mul(lin(tm), Math.round(u * 12) % 2 ? 1.5 : 0.7) : mul(lin(v > 0.7 ? '#cfc8b2' : '#a57c44'), Math.round(u * 12) % 2 ? 1 : 0.3),
          uv: uvC
        }
      );
    }
    ring(1.035, 0.032, 0.011, tone(tm, 0.1), LE, 18, 0.007);
    for (const t of [-0.66, -0.4, 0.4, 0.66]) box(t, 1.022, 0.018, 0.026, 0.026, 0.005, st, { m: ME, k: 0.9 });
    box(0, 1.018, 0.018, 0.05, 0.034, 0.007, st, { m: ME, k: 0.9 });
    // dýka zavěšená šikmo přes klín
    g.rope(
      (v, q) => H.pt(lerp(-0.36, 0.34, v), lerp(1.075, 0.79, v), 0.03, q),
      v => {
        const k = v < 0.3 ? 0.8 + 0.35 * abs(v - 0.15) * 6 : v < 0.38 ? 1.5 : 1.35 * (1 - pow2(max(0, v - 0.4) / 0.62) * 0.8);
        return [0.011 * k, 0.0165 * k];
      },
      (v, p, q) => q.set(0, 0.2, 1),
      { nu: 5, nv: 10, m: ME, k: 0.8, w: wC, c: (p, u, v) => lin(v < 0.28 ? '#3a2a1e' : v < 0.42 || v > 0.86 ? '#c2b88f' : '#1f1b1a') }
    );
    if (S.head !== 'kapuce') kapuceDolu(g, D, be, WO, 0.036, 0.9);
  } else if (b === 'svetr') {
    // rolák, žebrovaný lem a dva pruhy přes prsa
    lim(1.505, 0.076, 0.074, 0.036, 0.015, dark(cb, 0.9), KN);
    ring(H.y0 + 0.028, 0.05, 0.007, tone(dark(cb, 0.78), 0.16, 30), KN, 24, 0.006);
    for (const y of [1.2, 1.245]) ring(y, 0.018, 0.004, tone('#c9bd9c', 0.14, 30), KN, 24, 0.003);
  } else if (b === 'monterky') {
    const c = S.cl,
      kv = '#d6ae4c',
      T = [
        [0.8, 0.166, 0.132],
        [0.87, 0.183, 0.15],
        [0.97, 0.19, 0.155],
        [1.06, 0.19, 0.153],
        [1.125, 0.195, 0.155]
      ];
    lim(1.5, 0.08, 0.078, 0.028, 0.014, dark(cb, 0.86), KN);
    g.surf(
      (u, v, q) => {
        const a = (u - 0.5) * 2 * PI,
          y = tab(T, v, 0),
          f = S.fat * gs(y - 1.03, 0.2),
          e = S.fem ? 0.96 : 1;
        q.set(sin(a) * (tab(T, v, 1) + f * 0.075) * e, y, 0.008 + f * 0.045 + cos(a) * (tab(T, v, 2) + f * 0.085) * e);
      },
      {
        nu: D(18),
        nv: 5,
        m: WO,
        w: (p: V, u: number, v: number) => {
          if (p.y > 0.96) return wT(p, u, v);
          const k = ss(0.94, 0.8, p.y) * 0.45;
          return [PEL, 1 - k, p.x < 0 ? THR : THL, k];
        },
        c: tone(c, 0.2, 8, (p, u, v) => (v > 0.9 ? 0.72 : 1)),
        uv: p => [atan2(p.x, p.z) * 0.18, p.y]
      }
    );
    kus(-0.66, 0.66, 1.095, 1.37, 0.018, tone(c, 0.16, 8), WO, 4, 4);
    kus(-0.32, 0.32, 1.2, 1.315, 0.031, tone(dark(c, 0.74), 0.12), WO, 1, 1);
    box(0.14, 1.29, 0.028, 0.016, 0.055, 0.012, '#e0b84e', { m: PL });
    box(0.05, 1.295, 0.028, 0.012, 0.04, 0.012, '#c4452f', { m: PL });
    kus(PI - 0.62, PI + 0.62, 1.095, 1.3, 0.016, tone(c, 0.16, 8), WO, 3, 3);
    for (const s of [-1, 1]) {
      const q = V3(),
        P = [
          [s * 0.52, 1.35, 0.022],
          [s * 0.6, 1.43, 0.014],
          [0, 0, 0],
          [PI - s * 0.5, 1.42, 0.012],
          [PI - s * 0.16, 1.28, 0.02]
        ].map(a => (H.pt(a[0], a[1], a[2], q), q.toArray()));
      P[2] = [s * 0.112, 1.488, -0.01];
      const K = curve(P);
      g.rope(
        (v, q) => K(v, q),
        () => [0.006, 0.02],
        (v, p, q) => q.set(p.x * 0.4, ss(1.36, 1.47, p.y) * 1.2, p.z),
        { nu: 4, nv: D(9), m: WO, w: wT, c: tone(dark(c, 0.8), 0.14, 20) }
      );
      box(s * 0.52, 1.325, 0.026, 0.042, 0.04, 0.009, kv, { m: ME, k: 0.9 });
      // záplaty na kolenou
      g.surf(
        (u, v, q) => {
          const y = lerp(0.43, 0.61, v),
            a = lerp(-0.85, 0.85, u),
            r = 0.099 + 0.004 * sin(u * PI) * sin(v * PI);
          q.set(s * HIPX + sin(a) * r * 0.96, y, cos(a) * r * 1.04 + 0.002);
        },
        { nu: 3, nv: 3, m: WO, w: wL(s), c: tone(dark(c, 0.62), 0.14), uv: p => [p.x, p.y] }
      );
    }
    g.push().t(-HIPX - 0.098, 0.66, 0.03);
    g.part(PL, wL(-1), g => g.box(0.014, 0.17, 0.03, '#dcb552', { bottom: true }));
    g.pop();
  } else if (b === 'maskac') {
    kus(-0.05, 0.05, H.y0 + 0.02, 1.43, 0.008, tone(dark(cb, 0.78), 0.1), WO, 1, 7);
    for (const y of [1.18, 1.3, 1.41]) box(0, y, 0.013, 0.08, 0.012, 0.006, '#9a937c', { m: WO });
    ring(1.03, 0.05, 0.014, tone('#5f4a2e', 0.14), LE, 18, 0.008);
    box(0, 1.006, 0.022, 0.054, 0.048, 0.008, '#a49a78', { m: ME, k: 0.6 });
    for (const s of [-1, 1]) {
      box(s * 0.56, 0.955, 0.018, 0.09, 0.092, 0.046, '#73603c');
      box(s * 0.56, 1.018, 0.016, 0.098, 0.036, 0.054, '#8a7449');
    }
    if (S.v > 0)
      popruh(
        g,
        H,
        [
          [0.42, 1.455],
          [0.2, 1.33],
          [-0.3, 1.16],
          [-0.74, 1.04]
        ],
        '#5f4a2e',
        0.018,
        0.016
      );
    if (S.head !== 'kapuce') hoodDown(MK, 0.94, 0.058);
  }
}

/** Vesta ze svařených ocelových plátů. */
export function plat(g: SB, S: Sty, D: (n: number) => number, H: any, uvC: any) {
  const { ME, LE } = LATKY,
    c0 = lin(stupBarva('#6a7270', S.stup?.vesta)),
    rez = lin('#7a4526'),
    kraj = lin((S.stup?.vesta ?? 0) > 3 ? '#d9a040' : '#a3aaa6'),
    mez = (x: number, n: number) => (x < 1 ? x * 0.05 : x > n - 1 ? 1 - 0.05 * (n - x) : lerp(0.05, 0.95, (x - 1) / (n - 2))),
    kus = (t0: number, t1: number, y0: number, y1: number, off: number, nu: number, nv: number, k = 1) =>
      g.surf(
        (u, v, q) => {
          const e = min(1, u * nu, (1 - u) * nu, v * nv, (1 - v) * nv);
          H.pt(lerp(t0, t1, mez(u * nu, nu)), lerp(y0, y1, mez(v * nv, nv)), lerp(0.004, off, clamp(e)), q, true);
        },
        {
          nu,
          nv,
          m: ME,
          k: 0.55,
          w: wT,
          c: (p, u, v) => {
            const e = min(u * nu, (1 - u) * nu, v * nv, (1 - v) * nv),
              r = ss(0.56, 0.74, f3(p.x * 13 + 3, p.y * 13, p.z * 13));
            return mul(
              mixc(e < 0.5 ? mul(c0, 0.4) : e < 1.5 ? mixc(c0, kraj, 0.45) : c0, rez, r * 0.7),
              k * (0.9 + 0.2 * n3(p.x * 9, p.y * 9, p.z * 9))
            );
          },
          uv: uvC
        }
      ),
    svar = (P: number[][]) => {
      const q = V3();
      for (const [t, y, off] of P) {
        H.pt(t, y, off, q, true);
        g.push().t(q.x, q.y, q.z).ry(t).rz(0.6);
        g.part(ME, wT, g => g.box(0.017, 0.017, 0.01, '#a9b0aa', { ao: 0 }), 0.9);
        g.pop();
      }
    };
  kus(-0.8, 0.8, 0.985, 1.085, 0.03, 5, 3, 0.86);
  kus(-0.8, 0.8, 1.07, 1.17, 0.039, 5, 3, 0.94);
  kus(-0.74, 0.74, 1.155, 1.405, 0.048, 5, 4, 1.06);
  kus(PI - 0.8, PI + 0.8, 1.02, 1.405, 0.042, 5, 4, 0.95);
  svar(
    [-0.5, -0.17, 0.17, 0.5].flatMap(t => [
      [t, 1.158, 0.044],
      [t, 1.072, 0.036]
    ])
  );
  for (const s of [-1, 1]) {
    svar([[s * 0.62, 1.375, 0.047]]);
    // ohnuté pláty na ramenou
    g.surf(
      (u, v, q) => {
        const t = lerp(-0.62, 1.42, mez(u * 6, 6)),
          e = min(1, u * 6, (1 - u) * 6, v * 4, (1 - v) * 4),
          r = lerp(0.072, 0.098, clamp(e));
        q.set(s * (0.176 + sin(t) * r * 1.06), 1.398 + cos(t) * r, -0.006 + lerp(-0.098, 0.098, mez(v * 4, 4)) * (1 - 0.16 * u));
      },
      {
        nu: 6,
        nv: 4,
        m: ME,
        k: 0.55,
        w: wA(s, false),
        flip: s > 0,
        c: (p, u, v) =>
          mul(
            mixc(
              min(u * 6, (1 - u) * 6, v * 4, (1 - v) * 4) < 0.5 ? mul(c0, 0.45) : c0,
              rez,
              ss(0.56, 0.74, f3(p.x * 15, p.y * 15 + 4, p.z * 15)) * 0.7
            ),
            1.1
          )
      }
    );
    for (const y of [1.09, 1.27])
      popruh(
        g,
        H,
        [
          [s * 0.72, y],
          [s * 1.55, y + 0.01],
          [s * (PI - 0.74), y]
        ],
        '#4c3826',
        0.018,
        0.022,
        5
      );
  }
}

/** Krosna: velký batoh na trubkovém rámu, pod ním srolovaná karimatka. */
export function krosna(g: SB, S: Sty, D: (n: number) => number, H: any) {
  const { WO, LE, ME, PL, FU } = LATKY,
    c = nabilo(stupBarva(['#a5532f', '#5d7048', '#41648c'][S.v], S.stup?.zada), S, 'zada'),
    km = ['#4f9090', '#c09437', '#b04a2a'][S.v],
    al = '#c2c7c2',
    back = H.row(1.22),
    z0 = -(back[2] - back[3]) - 0.024,
    bag = (cx: number, cy: number, cz: number, a: number, h: number, b: number, col: string, nu: number, nv: number, e = 0.42) =>
      g.surf(
        (u, v, q) => {
          const t = u * 2 * PI,
            p = (v - 0.5) * PI,
            s = sin(t),
            k = cos(t),
            r = Math.pow(max(0, cos(p)), 0.3),
            y = sign(sin(p)) * Math.pow(abs(sin(p)), 0.62);
          q.set(
            cx + sign(s) * Math.pow(abs(s), e) * a * r * (1 + 0.05 * (1 - y)),
            cy + y * h,
            cz + sign(k) * Math.pow(abs(k), e) * b * r * (1 - 0.06 * y) + (n3(s * 3 + cx * 9, y * 4, k * 3) - 0.5) * 0.02
          );
        },
        { nu, nv, m: WO, w: CHE, c: tone(col, 0.2, 9, p => 0.72 + 0.36 * ss(cy - h, cy + h, p.y)), uv: p => [abs(p.x) + abs(p.z), p.y] }
      );
  bag(0, 1.29, z0 - 0.12, 0.165, 0.3, 0.1, c, 12, 8);
  bag(0, 1.63, z0 - 0.115, 0.16, 0.062, 0.108, dark(c, 1.22), 10, 4, 0.5);
  bag(0, 1.17, z0 - 0.225, 0.12, 0.125, 0.036, dark(c, 0.82), 8, 5);
  for (const s of [-1, 1]) {
    bag(s * 0.19, 1.2, z0 - 0.115, 0.042, 0.14, 0.068, dark(c, 0.76), 7, 5);
    g.part(LE, CHE, g =>
      g.tube(
        [
          [s * 0.085, 1.56, z0 - 0.226],
          [s * 0.088, 1.42, z0 - 0.232],
          [s * 0.088, 1.3, z0 - 0.236]
        ],
        0.011,
        '#54402c',
        { seg: 4 }
      )
    );
    g.part(ME, CHE, g => g.at(s * 0.088, 1.41, z0 - 0.246, g => g.box(0.028, 0.026, 0.01, '#d5d0b8')), 0.9);
  }
  // rám
  g.part(
    ME,
    CHE,
    g => {
      g.tube(
        [
          [-0.15, 0.9, z0 - 0.012],
          [-0.15, 1.72, z0 - 0.02],
          [-0.105, 1.79, z0 - 0.022],
          [0.105, 1.79, z0 - 0.022],
          [0.15, 1.72, z0 - 0.02],
          [0.15, 0.9, z0 - 0.012]
        ],
        0.0115,
        al,
        { seg: 5 }
      );
      for (const s of [-1, 1])
        g.tube(
          [
            [s * 0.15, 0.905, z0 - 0.012],
            [s * 0.15, 0.9, z0 - 0.2]
          ],
          0.0115,
          al,
          { seg: 5 }
        );
      g.tube(
        [
          [-0.15, 0.9, z0 - 0.2],
          [0.15, 0.9, z0 - 0.2]
        ],
        0.0115,
        al,
        { seg: 5 }
      );
    },
    0.9
  );
  // karimatka, na koncích je vidět srolování
  const by = 0.965,
    bz = z0 - 0.105,
    R = 0.07;
  g.rope(
    (v, o) => o.set(v < 0.2 ? lerp(-0.274, -0.27, v * 5) : v > 0.8 ? lerp(0.27, 0.274, v * 5 - 4) : lerp(-0.27, 0.27, (v - 0.2) / 0.6), by, bz),
    v => {
      const e = v < 0.01 || v > 0.99 ? 0.05 : 1;
      return [R * e, R * e];
    },
    (v, p, o) => o.set(0, 1, 0),
    { nu: D(10), nv: 5, m: PL, w: CHE, c: tone(km, 0.1, 12, (p, u, v) => (v < 0.01 || v > 0.99 ? 0.3 : 1)), sw: true }
  );
  for (const x of [-0.15, 0.15])
    g.rope(
      (v, o) => o.set(x, by + cos(v * 2 * PI) * R * 1.05, bz + sin(v * 2 * PI) * R * 1.05),
      () => [0.004, 0.014],
      (v, p, o) => o.set(0, p.y - by, p.z - bz),
      { nu: 4, nv: 8, m: LE, w: CHE, c: '#3f3022' }
    );
  // ešus na boku
  g.push().t(0.245, 1.05, z0 - 0.1);
  g.part(
    ME,
    CHE,
    g =>
      g.lathe(
        [
          [0.034, 0],
          [0.04, 0.01],
          [0.04, 0.07],
          [0.034, 0.08],
          [0, 0.084]
        ],
        '#a8adab',
        { seg: 7, ao: 0.1 }
      ),
    0.8
  );
  g.pop();
  for (const s of [-1, 1]) {
    const K = curve([
        [s * 0.1, 1.42, z0 + 0.01],
        [s * 0.108, 1.489, -0.066],
        [s * 0.114, 1.502, 0.004],
        [s * 0.122, 1.452, 0.1],
        [s * 0.128, 1.33, 0.165],
        [s * 0.142, 1.2, 0.168],
        [s * 0.185, 1.09, 0.1],
        [s * 0.2, 1.04, -0.02]
      ]),
      q0 = V3();
    g.rope(
      (v, o) => {
        K(v, o);
        if (o.y < 1.42 && o.z > 0.02) {
          H.pt(atan2(o.x / 0.2, o.z / 0.15), o.y, 0.013, q0);
          o.copy(q0);
        }
      },
      () => [0.01, 0.025],
      (v, p, o) => o.set(p.x * 0.4, ss(1.36, 1.47, p.y) * 1.2, p.z),
      { nu: 4, nv: D(11), m: LE, w: wT, c: tone('#6d5335', 0.16, 20) }
    );
  }
}

/** Saze, jinovatka nebo žár na hotové postavě: přebarví vrcholy podle toho, kam to sedá. */
export function povlak(g: SB, S: Sty) {
  const { GL, TV } = LATKY,
    P = g.pos,
    N = g.nor,
    C = g.col,
    led = lin('#a9bac4'),
    saz = lin('#1a1613'),
    zar = lin('#ff6a1a');
  for (let i = 0; i < P.length; i += 3) {
    const m = g.am[(i / 3) * 4 + 2];
    if (m === GL || m === TV || g.am[(i / 3) * 4 + 3] >= 0.9) continue; // sklo, obrazovka a leštěné ozdoby zůstanou čisté
    const x = P[i],
      y = P[i + 1],
      z = P[i + 2],
      n = f3(x * 11 + 5, y * 11, z * 11);
    let a = led,
      k = 0;
    if (S.pov === 'jinovatka') k = clamp(0.12 + 0.62 * max(0, N[i + 1]) + (n - 0.42) * 1.15 + 0.25 * ss(0.55, 0.05, y)) * 0.82;
    else if (S.pov === 'saze') {
      a = saz;
      k = clamp((n - 0.36) * 1.9 + 0.12) * 0.62;
    } else {
      const q = abs(f3(x * 9, y * 9 + 3, z * 9) - 0.5);
      k = ss(0.036, 0.008, q) * ss(0.15, 0.7, y);
      a = zar;
      if (k > 0.05) g.emi[i / 3] = max(g.emi[i / 3], k * 0.32);
      const d = 1 - 0.45 * ss(0.12, 0.03, q);
      for (let j = 0; j < 3; j++) C[i + j] *= d;
    }
    for (let j = 0; j < 3; j++) C[i + j] = lerp(C[i + j], a[j], k);
  }
}

// ───────────────────────── pokrývky hlavy
interface Hlava {
  g: SB;
  S: Sty;
  D: (n: number) => number;
  at: (x: number, y: number, z: number, q: V) => V;
  ro: any;
  wNk: any;
  skull: any;
  shell: any;
  skirt: any;
  hc: string;
  hair: any;
  zezadu?: () => void;
}
/** Plocha otočená kolem hlavy z profilu [výška, šířka, hloubka]; f ji může ještě pomačkat. */
function dynko(
  o: Hlava,
  R: number[][],
  nu: number,
  nv: number,
  m: number,
  c: any,
  f?: (a: number, v: number, q: V) => void,
  x: { k?: number; z?: number; e?: number; flip?: boolean; w?: any } = {}
) {
  o.g.surf(
    (u, v, q) => {
      const a = (u - 0.5) * 2 * PI;
      o.at(sin(a) * tab(R, v, 1), tab(R, v, 0), (x.z ?? -0.006) + cos(a) * tab(R, v, 2), q);
      f?.(a, v, q);
    },
    { nu, nv, m, w: x.w ?? HEA, c, k: x.k, e: x.e, flip: x.flip }
  );
}
/** Řemínek pod bradou. */
function podbradek(o: Hlava, c = '#4a3826') {
  o.g.rope(
    (v, q) => {
      const a = lerp(-1.02, 1.02, v) * 1.5;
      o.at(sin(a) * 0.088, -0.112 + (1 - cos(a)) * 0.15, 0.03 + 0.012 * cos(a), q);
    },
    () => [0.003, 0.008],
    (v, p, q) => q.set(p.x, p.y - HC.y, 0.02),
    { nu: 4, nv: 8, m: LATKY.LE, w: HEA, c }
  );
}
export function hlava2(o: Hlava) {
  const { g, S, D, at, ro, wNk, shell, hc, hair } = o,
    { WO, LE, ME, RU, KN, PL, FU, HA } = LATKY,
    w = HEA,
    h = S.head,
    ak = S.ak;
  if (h === 'kukla') return;
  if (S.strih) S.dl && h !== 'tankukla' && o.zezadu?.();
  else if (S.fem && h !== 'tankukla')
    g.surf(
      (u, v, q) => {
        const t = lerp(-0.62, 0.62, u) * PI + PI;
        at(sin(t) * (0.093 + 0.014 * v), lerp(0.05, -0.15, v), -0.008 + cos(t) * (0.103 + 0.012 * v), q);
      },
      { nu: D(12), nv: 4, m: HA, w: wNk, c: hair, flip: true }
    );
  if (h === 'papacha') {
    // vysoká kudrnatá beranice s barevným dýnkem
    const t = S.znak === 'sef_kavkaz' ? 0.315 : 0.238,
      R = [
        [0.04, 0.098, 0.117],
        [0.046, 0.119, 0.139],
        [0.095, 0.127, 0.148],
        [t * 0.66, 0.133, 0.153],
        [t * 0.92, 0.13, 0.147],
        [t, 0.104, 0.118],
        [t - 0.007, 0.098, 0.111],
        [t - 0.004, 0, 0]
      ],
      fur = tone(hc, 0.34, 52),
      top = tone(ak ?? '#a8322a', 0.12);
    dynko(
      o,
      R,
      D(15),
      7,
      FU,
      (p: V, u: number, v: number, n: V) => (v > 0.8 ? mul(top(p, u, v, n), abs(sin(u * 4 * PI)) < 0.2 ? 1.7 : 1) : fur(p, u, v, n)),
      (a, v, q) => {
        const k = v > 0.9 ? 1 : 1 + (n3(q.x * 46 + 3, q.y * 40, q.z * 46) - 0.5) * 0.17;
        q.x = HC.x + (q.x - HC.x) * k;
        q.z = HC.z + (q.z - HC.z) * k;
        q.y += (1 - v) * 0.012 * cos(a);
      }
    );
    const T = V3();
    g.tufts(
      D(52),
      (i, p, d) => {
        const a = g.r() * 2 * PI,
          v = 0.16 + g.r() * 0.6;
        at(sin(a) * tab(R, v, 1), tab(R, v, 0), -0.006 + cos(a) * tab(R, v, 2), p);
        ro(0, p, T);
        d.set(g.r() - 0.5, g.r() - 0.5, g.r() - 0.5).addScaledVector(T.normalize(), 0.9);
      },
      0.015,
      0.011,
      hc,
      w
    );
  } else if (h === 'tubetejka') {
    const R = [
        [0.046, 0.0925, 0.1115],
        [0.054, 0.0975, 0.1165],
        [0.1, 0.1, 0.119],
        [0.132, 0.086, 0.102],
        [0.158, 0.046, 0.054],
        [0.168, 0, 0]
      ],
      hr = (a: number, v: number, q: V) => {
        const k = 1 - 0.05 * cos(4 * a) * (v > 0.3 ? 1 : 0.4);
        q.x = HC.x + (q.x - HC.x) * k;
        q.z = HC.z + (q.z - HC.z) * k;
      },
      bi = '#c4bfae',
      bod = (a: number, v: number, k = 1.025): [number, number, number] => {
        const q = V3();
        at(sin(a) * tab(R, v, 1), tab(R, v, 0), -0.006 + cos(a) * tab(R, v, 2), q);
        hr(a, v, q);
        return [HC.x + (q.x - HC.x) * k, q.y + 0.002, HC.z + (q.z - HC.z) * k];
      };
    dynko(
      o,
      R,
      16,
      5,
      WO,
      tone(hc, 0.12, 20, (p, u, v) => (abs(sin(u * 2 * PI * 2 + PI / 2)) < 0.3 && v > 0.35 ? 1.5 : 1)),
      hr
    );
    // výšivka: zoubky po obvodu a čtyři mandle
    dynko(
      o,
      [
        [0.05, 0.0985, 0.1175],
        [0.089, 0.1015, 0.1205]
      ],
      32,
      1,
      WO,
      (p: V, u: number, v: number) => mul(lin(v < 0.5 || Math.round(u * 32) % 2 ? bi : (ak ?? hc)), 1),
      hr
    );
    g.part(WO, w, g => {
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2;
        g.quad(bod(a, 0.47), bod(a + 0.3, 0.6), bod(a + 0.1, 0.87, 1.05), bod(a - 0.3, 0.6), bi, { j: 0.02 });
        g.quad(bod(a, 0.53, 1.045), bod(a + 0.15, 0.61, 1.045), bod(a + 0.05, 0.76, 1.06), bod(a - 0.15, 0.61, 1.045), ak ?? '#b23a32', { j: 0.02 });
      }
    });
  } else if (h === 'tankukla') {
    // vycpané válečky od čela k týlu, sluchátka, ohrnutý lem
    const c2 = dark(hc, 0.8);
    shell(
      (a: number) => 0.72 + 0.36 * Math.pow(abs(sin(a / 2)), 1.4),
      (a: number, v: number) => (Math.round((a + 2.34) / 0.26) % 2 ? 0.008 : 0.034) * (v < 0.03 ? 0.7 : 1),
      { nu: 18, nv: D(7), a0: -2.34, a1: 2.34, c: tone(hc, 0.16, 22, (p, u) => (Math.round(u * 18) % 2 ? 0.2 : 1.45)), m: WO }
    );
    g.rope(
      (v, q) => {
        const a = lerp(-1.25, 1.25, v);
        at(sin(a) * 0.1, 0.066 + 0.012 * cos(a), -0.004 + cos(a) * 0.117, q);
      },
      () => [0.016, 0.026],
      ro,
      { nu: 6, nv: D(9), m: LE, w, c: tone(c2, 0.14, 22) }
    );
    for (const s of [-1, 1]) {
      g.surf(
        (u, v, q) => {
          const a = u * 2 * PI,
            b = (v - 0.5) * PI;
          at(s * (0.094 + cos(b) * sin(a) * 0.03), -0.012 + sin(b) * 0.058, -0.004 + cos(b) * cos(a) * 0.05, q);
        },
        { nu: 8, nv: 5, m: LE, w, c: tone(c2, 0.14, 18, p => (abs(p.y - HC.y + 0.012) < 0.02 ? 1.5 : 0.9)), flip: s < 0 }
      );
      // bočnice až pod bradu
      g.surf(
        (u, v, q) => {
          const a = lerp(0.95, 2.5, u);
          at(s * sin(a) * (0.089 + 0.006 * sin(v * PI)), lerp(0.03, -0.118, v), cos(a) * 0.098 + 0.004, q);
        },
        { nu: 5, nv: 3, m: LE, w: wNk, c: tone(hc, 0.14, 18), flip: s > 0 }
      );
    }
    podbradek(o);
  } else if (h === 'hornicka') {
    // plastová přilba se svítící lampou a kabelem
    const R = [
      [0.044, 0.118, 0.137],
      [0.075, 0.12, 0.139],
      [0.115, 0.11, 0.128],
      [0.15, 0.084, 0.1],
      [0.172, 0.046, 0.055],
      [0.18, 0, 0]
    ];
    dynko(
      o,
      R,
      D(16),
      6,
      PL,
      tone(hc, 0.1, 10, (p, u, v) => (v < 0.05 ? 0.7 : 1.05)),
      undefined,
      { k: 0.8 }
    );
    for (const f of [false, true])
      g.surf(
        (u, v, q) => {
          const a = (u - 0.5) * 2 * PI,
            r = v * (0.026 + 0.026 * max(0, cos(a)));
          at(sin(a) * (0.117 + r), 0.05 - v * 0.012 - (f ? 0.005 : 0), -0.006 + cos(a) * (0.136 + r), q);
        },
        { nu: D(16), nv: 1, m: PL, w, c: tone(dark(hc, f ? 0.28 : 0.86), 0.06), flip: !f }
      );
    for (const x of [-0.036, 0, 0.036])
      g.rope(
        (v, q) => {
          const t = lerp(-1, 1, v),
            r = 1 - abs(t) * (x ? 0.6 : 0.72);
          at(x, tab(R, r, 0) - abs(x) * 0.16, -0.006 - sign(t) * tab(R, r, 2) * (x ? 0.95 : 1), q);
        },
        () => [0.009, 0.0085],
        (v, p, q) => q.set(0, p.y - HC.y - 0.04, p.z - HC.z),
        { nu: 4, nv: 8, m: PL, w, c: tone(dark(hc, 0.8), 0.05) }
      );
    g.push()
      .t(HC.x, HC.y + 0.094, HC.z + 0.118)
      .rx(PI / 2 - 0.12);
    g.part(
      ME,
      w,
      g =>
        g.lathe(
          [
            [0.03, -0.01],
            [0.034, 0.004],
            [0.037, 0.028],
            [0.031, 0.03]
          ],
          '#2f3230',
          { seg: 9, ao: 0 }
        ),
      0.8
    );
    g.part(PL, w, g =>
      g.t(0, 0.0315, 0).lathe(
        [
          [0.03, 0],
          [0.0, 0.004]
        ],
        '#ffe6a8',
        { seg: 9, ao: 0, e: 1 }
      )
    );
    g.pop();
    g.rope(
      curve([
        [HC.x - 0.03, HC.y + 0.1, HC.z + 0.115],
        [HC.x - 0.085, HC.y + 0.125, HC.z + 0.05],
        [HC.x - 0.105, HC.y + 0.09, HC.z - 0.05],
        [HC.x - 0.075, HC.y + 0.02, HC.z - 0.12],
        [HC.x - 0.06, HC.y - 0.16, HC.z - 0.13]
      ]),
      () => [0.0055, 0.0055],
      ro,
      { nu: 4, nv: 9, m: RU, w: wNk, c: '#202224' }
    );
    podbradek(o);
  } else if (h === 'furazka') {
    // důstojnická čepice: barevný okolek, široké dýnko vpředu zvednuté, lesklý štítek
    const b = ak ?? '#a8322a',
      R = [
        [0.05, 0.0945, 0.1135],
        [0.094, 0.0985, 0.119],
        [0.1, 0.101, 0.1215],
        [0.112, 0.122, 0.142],
        [0.138, 0.152, 0.168],
        [0.15, 0.15, 0.165],
        [0.156, 0.11, 0.12],
        [0.152, 0, 0]
      ],
      kr = tone(hc, 0.12, 14),
      ok = tone(b, 0.08, 14);
    dynko(
      o,
      R,
      D(18),
      7,
      WO,
      (p: V, u: number, v: number, n: V) =>
        v < 0.2 ? ok(p, u, v, n) : v < 0.32 ? mul(lin(b), 1.15) : v > 0.6 && v < 0.75 ? mul(lin(b), 1.1) : kr(p, u, v, n),
      (a, v, q) => {
        q.y += cos(a) * 0.036 * ss(0.3, 0.6, v) * min(1, tab(R, v, 1) / 0.15);
        q.z -= 0.012 * ss(0.3, 0.7, v);
      }
    );
    for (const f of [false, true])
      g.surf(
        (u, v, q) => {
          const a = lerp(-1.08, 1.08, u),
            r = lerp(0, 0.062, v) * Math.pow(max(0, cos(a * 1.1)), 0.5);
          at(sin(a) * (0.095 + r * 0.5), 0.058 - v * 0.028 - (f ? 0.004 : 0) - abs(sin(a)) * 0.006, -0.006 + cos(a) * 0.116 + r, q);
        },
        { nu: D(9), nv: 2, m: LE, w, k: 0.1, c: tone(f ? '#0c0c0d' : '#26282c', 0.06), flip: !f }
      );
    g.rope(
      (v, q) => {
        const a = lerp(-1.25, 1.25, v);
        at(sin(a) * 0.099, 0.064 - 0.004 * cos(a), -0.004 + cos(a) * 0.12, q);
      },
      () => [0.0045, 0.007],
      ro,
      { nu: 4, nv: 8, m: ME, w, k: 0.95, c: '#e0b653' }
    );
    g.push()
      .t(HC.x, HC.y + 0.083, HC.z + 0.114)
      .rx(PI / 2 - 0.1);
    g.part(
      ME,
      w,
      g =>
        g.lathe(
          [
            [0.02, 0],
            [0.013, 0.007]
          ],
          '#e6bf5e',
          { seg: 7, ao: 0 }
        ) &&
        g.t(0, 0.0065, 0).lathe(
          [
            [0.01, 0],
            [0.004, 0.004]
          ],
          '#c23327',
          { seg: 5, ao: 0 }
        ),
      0.95
    );
    g.pop();
  } else if (h === 'turban') {
    const big = S.znak === 'sef_asie' ? 1.22 : 1,
      R = [
        [0.03, 0.097, 0.117],
        [0.044, 0.126, 0.146],
        [0.092, 0.156, 0.17],
        [0.145, 0.16, 0.172],
        [0.188, 0.134, 0.146],
        [0.212, 0.078, 0.086],
        [0.216, 0, 0]
      ].map((r, i) => [i ? 0.03 + (r[0] - 0.03) * big : r[0], lerp(0.097, r[1], i ? big : 1), lerp(0.117, r[2], i ? big : 1)]),
      pr = (a: number, v: number) => abs(sin(PI * (v * 4.6 + (0.95 * abs(a - 0.25)) / PI)));
    dynko(
      o,
      R,
      D(22),
      D(14),
      WO,
      tone(hc, 0.12, 14, (p, u, v) => 0.3 + 0.82 * Math.pow(pr((u - 0.5) * 2 * PI, v), 0.6)),
      (a, v, q) => {
        const k = 1 + 0.075 * pr(a, v) * ss(0, 0.12, v) * ss(1, 0.85, v);
        q.x = HC.x + (q.x - HC.x) * k;
        q.z = HC.z + (q.z - HC.z) * k;
        q.y += 0.022 * cos(a) * (1 - v);
      }
    );
    g.rope(
      curve([
        [HC.x + 0.08, HC.y + 0.075, HC.z - 0.12],
        [HC.x + 0.098, HC.y - 0.02, HC.z - 0.135],
        [HC.x + 0.1, HC.y - 0.13, HC.z - 0.12],
        [HC.x + 0.108, HC.y - 0.26, HC.z - 0.135]
      ]),
      v => [0.01, 0.024 + 0.02 * v],
      ro,
      { nu: 5, nv: 6, m: WO, w: wNk, c: tone(hc, 0.16, 16, (p, u, v) => (v > 0.88 ? 0.55 : 0.95)) }
    );
  } else if (h === 'klobouk') {
    const sir = S.znak === 'sef_dalny' ? 1.26 : 1,
      R = [
        [0.058, 0.0965, 0.1155],
        [0.066, 0.1, 0.12],
        [0.096, 0.101, 0.121],
        [0.102, 0.098, 0.118],
        [0.15, 0.09, 0.112],
        [0.18, 0.074, 0.098],
        [0.186, 0.04, 0.066],
        [0.17, 0, 0]
      ],
      pas = lin(ak ?? '#1f1b1a'),
      ce = tone(hc, 0.16, 12);
    dynko(
      o,
      R,
      D(15),
      7,
      WO,
      (p: V, u: number, v: number, n: V) => (v < 0.36 ? mul(pas, 1) : ce(p, u, v, n)),
      (a, v, q) => {
        // promáčknutí vpředu
        q.x = HC.x + (q.x - HC.x) * (1 - 0.3 * ss(0.4, 0.8, v) * max(0, cos(a)));
        q.y += 0.012 * cos(a) * ss(0.5, 0.8, v);
      }
    );
    for (const f of [false, true])
      g.surf(
        (u, v, q) => {
          const a = (u - 0.5) * 2 * PI,
            r = v * 0.088 * sir;
          at(
            sin(a) * (0.096 + r),
            0.064 + v * v * (0.03 * sin(a) * sin(a) - 0.026 * cos(a) - 0.008) - (f ? 0.005 : 0),
            -0.006 + cos(a) * (0.115 + r * 1.02),
            q
          );
        },
        { nu: D(20), nv: f ? 1 : 2, m: WO, w, c: tone(dark(hc, f ? 0.34 : 0.94), 0.12, 12, (p, u, v) => (v > 0.95 ? 1.3 : 1)), flip: !f }
      );
  }
}

// ───────────────────────── tváře
export function tvar2(o: Hlava) {
  const { g, S, D, at, ro, wNk, skull } = o,
    { WO, LE, ME, RU, KN, GL, FU } = LATKY,
    w = HEA;
  if (S.face === 'svarbryle') {
    const cy = 0.016;
    for (const s of [-1, 1]) {
      const a = s * 0.3,
        X = HC.x + s * 0.037,
        Y = HC.y + cy,
        Z = HC.z + 0.094;
      g.push()
        .t(X, Y, Z)
        .ry(a)
        .rx(PI / 2);
      g.part(
        ME,
        w,
        g =>
          g.lathe(
            [
              [0.038, -0.012],
              [0.0375, 0.016],
              [0.033, 0.024],
              [0.0285, 0.019]
            ],
            '#94703a',
            { seg: 9, ao: 0 },
            false
          ),
        0.8
      );
      g.pop();
      g.surf(
        (u, v, q) => {
          const t = u * 2 * PI,
            r = (1 - v) * 0.03,
            h = 0.0195 + 0.003 * v,
            x = cos(t) * r;
          q.set(X + x * cos(a) + h * sin(a), Y + sin(t) * r, Z - x * sin(a) + h * cos(a));
        },
        { nu: 9, nv: 1, m: GL, w, c: '#17302a', uv: (p, u, v) => [cos(u * 2 * PI) * (1 - v), sin(u * 2 * PI) * (1 - v)] }
      );
    }
    g.part(LE, w, g => g.at(HC.x, HC.y + cy - 0.008, HC.z + 0.113, g => g.box(0.022, 0.016, 0.012, '#3a2a1e', { bottom: true })));
    const r = S.head === 'nic' ? 0 : 0.004;
    g.rope(
      (v, q) => {
        const a = lerp(0.62, 2 * PI - 0.62, v);
        at(sin(a) * (0.0885 + r), cy + 0.012 * (1 - cos(a)) * 0.5, -0.004 + cos(a) * (0.108 + r), q);
      },
      () => [0.0045, 0.014],
      ro,
      { nu: 4, nv: D(13), m: RU, w, c: '#2b2724' }
    );
  } else if (S.face === 'obvaz') {
    // obinadlo přes temeno a jedno oko, prosáklá skvrna
    const c = lin('#958f80'),
      kr = lin('#7a1f18');
    g.surf(
      (u, v, q) => {
        const t = u * 2 - 1,
          th = PI * sign(t) * Math.pow(abs(t), 1.25),
          low = 0.12 - 0.42 * gs(th - 0.42, 0.42) - 0.12 * ss(0.8, 2.2, abs(th));
        skull(u, lerp((low + 1.42) / 2.99, 1, v), q, 0.0085 + 0.0035 * abs(sin(v * 11 + th * 0.8)), true);
      },
      {
        nu: D(16),
        nv: 7,
        m: WO,
        w,
        c: (p, u, v) => {
          const k = 0.72 + 0.34 * abs(sin(v * 11 + (u - 0.5) * 5));
          return mixc(mul(c, k), kr, 0.8 * ss(0.044, 0.02, hypot(p.x - HC.x - 0.045, p.y - HC.y - 0.052)) * ss(0, 0.04, p.z - HC.z));
        }
      }
    );
    for (const [y, t, s] of [
      [0.064, 0.02, 1],
      [0.036, -0.034, -1]
    ] as number[][])
      g.rope(
        (v, q) => {
          const a = (v - 0.5) * 2 * PI;
          at(sin(a) * 0.0925, y + t * sin(a - 0.3) + (s < 0 ? -0.018 * gs(a - 0.45, 0.5) : 0), -0.002 + cos(a) * 0.1155, q);
        },
        () => [0.005, 0.019],
        ro,
        { nu: 4, nv: D(14), m: WO, w, c: tone('#a19a89', 0.12, 30) }
      );
    g.rope(
      curve([
        [HC.x - 0.07, HC.y + 0.05, HC.z - 0.09],
        [HC.x - 0.085, HC.y - 0.02, HC.z - 0.115],
        [HC.x - 0.075, HC.y - 0.1, HC.z - 0.125]
      ]),
      () => [0.004, 0.015],
      ro,
      { nu: 4, nv: 3, m: WO, w: wNk, c: '#958f80' }
    );
  } else if (S.face === 'kominek') {
    // šál omotaný až pod oči a přes čelo, na dechu namrzlý
    const c = lin(['#7d4a44', '#5c6a74', '#7a7058'][S.v]),
      led = lin('#aebdc6'),
      T = [
        [-0.006, 0.09, 0.112],
        [-0.034, 0.1, 0.133],
        [-0.075, 0.105, 0.134],
        [-0.11, 0.108, 0.122],
        [-0.15, 0.13, 0.13],
        [-0.19, 0.15, 0.142],
        [-0.206, 0.12, 0.11]
      ],
      rid = (a: number, v: number) => abs(sin(PI * (v * 4 + 0.12 * sin(a * 2 + 1)))),
      col = (p: V, k: number, mr: number) => mixc(mul(c, 0.55 + 0.6 * k), led, clamp(mr + (n3(p.x * 26, p.y * 26, p.z * 26) - 0.45) * 1.1) * 0.85);
    g.surf(
      (u, v, q) => {
        const a = (u - 0.5) * 2 * PI,
          k = 1 + 0.07 * (rid(a, v) - 0.5);
        at(
          sin(a) * tab(T, v, 1) * k,
          tab(T, v, 0) + 0.016 * (1 - v) * (1 - cos(a)) * 0.5,
          0.002 + cos(a) * tab(T, v, 2) * k * (cos(a) < 0 ? 0.92 : 1),
          q
        );
      },
      {
        nu: D(17),
        nv: 11,
        m: KN,
        w: wNk,
        c: (p, u, v) => col(p, rid((u - 0.5) * 2 * PI, v), 0.62 * gs(v - 0.2, 0.22) * max(0, cos((u - 0.5) * 2 * PI))),
        flip: true,
        uv: p => [atan2(p.x - HC.x, p.z - HC.z) * 0.12, p.y]
      }
    );
    g.rope(
      (v, q) => {
        const a = (v - 0.5) * 2 * PI;
        at(sin(a) * 0.092, 0.06 + 0.006 * cos(a) - 0.01 * sin(a), -0.002 + cos(a) * 0.115, q);
      },
      () => [0.011, 0.027],
      ro,
      { nu: 6, nv: D(14), m: KN, w, c: p => col(p, 0.8, 0.25) }
    );
    if (S.head === 'nic')
      g.surf((u, v, q) => skull(u, lerp(0.56, 1, v), q, 0.012 + 0.006 * abs(sin(v * 9 + u * 3)), true), {
        nu: D(14),
        nv: 5,
        m: KN,
        w,
        c: (p, u, v) => col(p, abs(sin(v * 9 + u * 3)), 0.3)
      });
    // rampouchy u úst
    g.tufts(
      D(26),
      (i, p, d) => {
        const a = (g.r() - 0.5) * 1.9;
        at(sin(a) * 0.1, -0.045 - g.r() * 0.05, 0.002 + cos(a) * 0.133, p);
        d.set(sin(a) * 0.5, -1.1, cos(a) * 0.55);
      },
      0.026,
      0.0085,
      '#b9c8d0',
      w,
      FU
    );
  }
}

// ───────────────────────── zvířata: medvěd, kočka, sob (stejná stavba jako pes a vlk: svaly slité z válečků)
/** Kosti čtyřnožce, stejné pořadí jako v actors.ts. */
const enum Z {
  PEL,
  SPI,
  CHE,
  NEC,
  HEA,
  JAW,
  TA1,
  TA2,
  FR,
  FL = 11,
  HR = 14,
  HL = 17
}
export interface Zver {
  dim: Dim;
  stav: (S: Sty, det: number) => THREE.BufferGeometry;
  pohyb: Partial<Record<Anim, (P: Pose, t: number, k: number, c: Ctx) => void>>;
}
/** Tělo z válečků [ax,ay,az,ra, bx,by,bz,rb, kost, zúžení do stran, vlas dolů]; n1 = kolik jich je trup, n2 = kam sahá hlava. */
function svaly(K: number[][], n1: number, n2: number, k: number[], q: number[], fu: (x: number, y: number, z: number) => number) {
  const L = K.map(c => {
      const X = c[4] - c[0],
        Y = c[5] - c[1],
        Z = c[6] - c[2];
      return [...c, X, Y, Z, 1 / (X * X + Y * Y + Z * Z), c[0] + X / 2, c[1] + Y / 2, c[2] + Z / 2, hypot(X, Y, Z) / 2 + max(c[3], c[7])];
    }),
    ds = new Float32Array(K.length);
  const cone = (c: number[], x: number, y: number, z: number) => {
    const px = x - c[0],
      py = y - c[1],
      pz = z - c[2],
      t = clamp((px * c[11] + py * c[12] + pz * c[13]) * c[14]),
      a = (px - c[11] * t) * c[9],
      b = py - c[12] * t,
      e = pz - c[13] * t;
    return (sqrt(a * a + b * b + e * e) - lerp(c[3], c[7], t)) / (1 + (c[9] - 1) * 0.6);
  };
  const sdf = (X: number, y: number, z: number) => {
    const x = abs(X);
    let r = 1;
    for (let i = 0; i < L.length; i++) {
      const c = L[i],
        m = i < n1 ? k[0] : i < n2 ? k[1] : k[2],
        dx = x - c[15],
        dy = y - c[16],
        dz = z - c[17],
        bo = c[18] + r + m + 0.03;
      if (dx * dx + dy * dy + dz * dz > bo * bo) continue;
      const v = cone(c, x, y, z),
        h = max(m - abs(r - v), 0) / m;
      r = min(r, v) - h * h * m * 0.25;
    }
    return r < 0.07 && r > -0.1 ? r - fu(x, y, z) : r;
  };
  const wt = (p: V) => {
    const B: Record<number, number> = {};
    let m = 1;
    for (let i = 0; i < L.length; i++) m = min(m, (ds[i] = cone(L[i], abs(p.x), p.y, p.z)));
    for (let i = 0; i < L.length; i++) {
      const w = Math.exp(-(ds[i] - m) / (i < n1 ? q[0] : q[1]));
      if (w < 0.02) continue;
      let b = L[i][8];
      if (b >= Z.FR && p.x > 0) b += 3;
      B[b] = (B[b] || 0) + w;
    }
    const o = Object.entries(B)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4),
      t = o.reduce((a, b) => a + b[1], 0);
    return o.flatMap(([b, w]) => [+b, w / t]);
  };
  const uv = (p: V): [number, number] => {
    let a = 0,
      b = 0;
    for (const c of L) {
      const w = Math.exp(-max(0, cone(c, abs(p.x), p.y, p.z)) / (q[1] * 1.4));
      a += w * c[10];
      b += w;
    }
    return [b ? a / b : 0, 0];
  };
  /** Posune bod na povrch a vrátí normálu. */
  const naPovrch = (o: V, n: V, e = 0.006) => {
    for (let r = 0; r < 4; r++) {
      const v = sdf(o.x, o.y, o.z);
      n.set(
        sdf(o.x + e, o.y, o.z) - sdf(o.x - e, o.y, o.z),
        sdf(o.x, o.y + e, o.z) - sdf(o.x, o.y - e, o.z),
        sdf(o.x, o.y, o.z + e) - sdf(o.x, o.y, o.z - e)
      );
      if (n.lengthSq() < 1e-12) n.set(0, 1, 0);
      n.normalize();
      o.addScaledVector(n, -v);
    }
    return o;
  };
  return { sdf, wt, uv, naPovrch };
}
type Svaly = ReturnType<typeof svaly>;
/** Chomáče srsti vyrůstající z povrchu těla. */
function srst(g: SB, T: Svaly, fur: any, n: number, len: number, wid: number, f: (o: V, q: V) => void, jas = 1.12) {
  const o = V3(),
    N = V3();
  g.tufts(
    n,
    (i, p, q) => {
      f(o, q);
      T.naPovrch(o, N);
      q.normalize().addScaledVector(N, 0.42);
      p.copy(o);
    },
    len,
    wid,
    (p, u, v, n) => mul(fur(p, 0, 0, n), jas),
    T.wt,
    LATKY.FB
  );
}
/** Oko přisazené na povrch hlavy. */
function oko(g: SB, T: Svaly, x: number, y: number, z: number, r: number, c: string, e: number) {
  const o = V3(x, y, z),
    n = V3();
  T.naPovrch(o, n);
  g.part(LATKY.PL, Z.HEA, g => g.at(o.x, o.y, o.z, g => g.sph(r, c, { seg: 6, e })));
}
const ovoid = (g: SB, x: number, y: number, z: number, a: number, b: number, c: number, nu: number, nv: number, m: number, w: any, col: any, k = 0) =>
  g.surf(
    (u, v, q) => {
      const t = u * 2 * PI,
        p = (v - 0.5) * PI;
      q.set(x + cos(p) * sin(t) * a, y + sin(p) * b, z + cos(p) * cos(t) * c);
    },
    { nu, nv, m, w, c: col, k, uv: () => [0, 0] }
  );
/** Dolní čelist s jazykem a zuby; [z od, z do, y, šířka, výška zubu]. */
function celist(g: SB, z0: number, z1: number, y: number, r: number, zub: number, c: string) {
  const { FB, PL } = LATKY;
  g.surf(
    (u, v, o) => {
      const a = u * 2 * PI,
        t = clamp(v),
        R = sin(PI * Math.pow(t, 0.75) * 0.9 + 0.2) * r + r * 0.15;
      o.set(sin(a) * R * 1.05, y - t * r * 0.35 + cos(a) * R * 0.6, lerp(z0, z1, t));
    },
    { nu: 6, nv: 4, m: FB, w: Z.JAW, c: (p, u, v) => (cos(u * 2 * PI) > 0.4 && v < 0.9 ? lin('#7a2a26') : mul(lin(c), 0.9)), uv: () => [0, 0] }
  );
  if (zub)
    for (const x of [-1, 1])
      g.part(PL, Z.JAW, g => g.at(x * r * 0.62, y + r * 0.2, lerp(z0, z1, 0.86), g => g.cyl(0, zub * 0.26, zub, '#cfc6aa', { seg: 4 })));
}
export function zver2(kind: string): Zver | null {
  return kind === 'medved' ? medved() : kind === 'kocka' ? kocka() : kind === 'jelen' ? jelen() : null;
}
const kosti = (o: number[][], F: number[][], H: number[][]) => {
  const P = o.map(p => V3(p[0], p[1], p[2]));
  for (const L of [F, H]) for (const x of [-1, 1]) for (const p of L) P.push(V3(x * p[0], p[1], p[2]));
  return P;
};
function medved(): Zver {
  const piv = kosti(
    [
      [0, 0.76, -0.4],
      [0, 0.78, -0.04],
      [0, 0.78, 0.28],
      [0, 0.86, 0.46],
      [0, 0.94, 0.72],
      [0, 0.865, 0.8],
      [0, 0.84, -0.64],
      [0, 0.78, -0.7]
    ],
    [
      [0.17, 0.68, 0.34],
      [0.2, 0.42, 0.25],
      [0.18, 0.11, 0.33]
    ],
    [
      [0.15, 0.68, -0.38],
      [0.19, 0.4, -0.22],
      [0.17, 0.11, -0.42]
    ]
  );
  return {
    dim: { s: 1, piv, rows: [], neck: [0, 0], ear: 0, tail: 0, furry: 1, h: 1.14, hk: 0.02, Tw: 0.78, Tr: 0.54, tl: 0.26, R: 2.1 },
    stav(S, det) {
      const { FB, RU, PL } = LATKY,
        g = new SB(S.v + 11),
        base = ['#6e4a2e', '#5b3d28', '#7c5938'][S.v],
        back = ['#3b271a', '#2e2019', '#4c3422'][S.v],
        tip = '#8d6a46',
        noha = '#33231a',
        cum = '#9a7850';
      const K: number[][] = [
        [0, 0.75, -0.52, 0.19, 0, 0.8, -0.28, 0.265, Z.PEL, 1.08, 0],
        [0, 0.8, -0.28, 0.265, 0, 0.765, 0.04, 0.282, Z.SPI, 1.08, 0],
        [0, 0.765, 0.04, 0.282, 0, 0.785, 0.33, 0.265, Z.CHE, 1.12, 0],
        [0, 0.95, 0.12, 0.11, 0, 0.985, 0.31, 0.125, Z.CHE, 0.95, 0],
        [0, 0.88, 0.38, 0.22, 0, 0.94, 0.62, 0.165, Z.NEC, 1.05, 0.2],
        [0, 0.74, 0.4, 0.17, 0, 0.85, 0.62, 0.125, Z.NEC, 1.02, 0.6],
        [0, 0.97, 0.69, 0.138, 0, 0.955, 0.79, 0.122, Z.HEA, 0.96, 0],
        [0.066, 0.92, 0.73, 0.09, 0.045, 0.9, 0.82, 0.068, Z.HEA, 1, 0.3],
        [0, 0.905, 0.82, 0.08, 0, 0.878, 0.985, 0.058, Z.HEA, 0.95, 0],
        [0.045, 1.01, 0.76, 0.045, 0.035, 0.995, 0.83, 0.03, Z.HEA, 1, 0],
        [0.13, 0.76, 0.3, 0.175, 0.19, 0.5, 0.27, 0.112, Z.FR, 1, 0.7],
        [0.19, 0.5, 0.27, 0.112, 0.195, 0.4, 0.25, 0.098, Z.FR, 1, 1],
        [0.195, 0.41, 0.25, 0.1, 0.182, 0.13, 0.33, 0.078, Z.FR + 1, 1, 1],
        [0.182, 0.075, 0.33, 0.07, 0.182, 0.055, 0.43, 0.062, Z.FR + 2, 0.86, 0.3],
        [0.11, 0.7, -0.42, 0.2, 0.18, 0.44, -0.24, 0.13, Z.HR, 1.02, 0.7],
        [0.18, 0.43, -0.24, 0.125, 0.172, 0.14, -0.41, 0.078, Z.HR + 1, 1, 1],
        [0.172, 0.075, -0.41, 0.066, 0.17, 0.05, -0.24, 0.058, Z.HR + 2, 0.86, 0.3],
        [0, 0.85, -0.66, 0.055, 0, 0.8, -0.72, 0.035, Z.TA1, 1, 1]
      ];
      const T = svaly(
        K,
        6,
        10,
        [0.1, 0.045, 0.06],
        [0.05, 0.028],
        (x, y, z) => (n3(x * 11 + 3, y * 14 + z * 5, z * 8 + S.v * 9) - 0.5) * 0.05 * (y > 0.35 ? 1 : 0.35) * (z > 0.68 ? 0.3 : 1)
      );
      const fur = (p: V, u: number, v: number, n: V) => {
        const q = f3(p.x * 7, p.y * 8, p.z * 6 + S.v * 5),
          up = clamp(n.y * 0.5 + 0.5),
          leg = ss(0.46, 0.2, p.y),
          hd = ss(0.62, 0.74, p.z);
        let c = mixc(mul(lin(base), 0.7), lin(base), ss(0.15, 0.55, up + (q - 0.5) * 0.4));
        c = mixc(c, lin(tip), ss(0.86, 1.0, p.y + (q - 0.5) * 0.2) * ss(0.62, 0.2, abs(p.z - 0.2)) * 0.6);
        c = mixc(c, lin(back), ss(0.72, 0.98, up + (q - 0.5) * 0.5) * (1 - hd) * ss(0.1, -0.3, p.z) * 0.6);
        c = mixc(c, lin(noha), leg * 0.85);
        c = mixc(c, lin(cum), ss(0.83, 0.93, p.z) * 0.85);
        return mul(c, 0.78 + 0.44 * q);
      };
      const e = det == 2 ? 0.7 : 1;
      g.iso(T.sdf, [-0.405, -0.03, -0.84], [0.41, 1.24, 1.14], [0.05 * e, 0.064 * e, 0.055 * e], FB, T.wt, fur, T.uv);
      celist(g, 0.8, 0.96, 0.85, 0.05, 0.034, '#8a6848');
      g.part(PL, Z.HEA, g => {
        for (const x of [-1, 1])
          g.push()
            .t(x * 0.034, 0.856, 0.985)
            .rx(PI)
            .cyl(0, 0.01, 0.038, '#d6cdb2', { seg: 4 })
            .pop();
      });
      ovoid(g, 0, 0.905, 1.035, 0.036, 0.027, 0.024, 7, 4, RU, Z.HEA, '#15110f');
      for (const x of [-1, 1]) {
        oko(g, T, x * 0.062, 0.975, 0.87, 0.0145, '#d08428', 0.22);
        ovoid(g, x * 0.106, 1.083, 0.68, 0.052, 0.058, 0.03, 8, 5, FB, Z.HEA, () => mul(lin(base), 1.05));
        ovoid(g, x * 0.108, 1.086, 0.704, 0.03, 0.035, 0.013, 6, 3, FB, Z.HEA, () => lin('#33221a'));
        // drápy
        for (let i = -2; i <= 2; i++)
          for (const [bo, z] of [
            [Z.FR + 2, 0.475],
            [Z.HR + 2, -0.2]
          ])
            g.part(PL, bo + (x > 0 ? 3 : 0), g =>
              g
                .push()
                .t(x * 0.178 + i * 0.026, 0.045, z - abs(i) * 0.008)
                .rx(1.85)
                .cyl(0, 0.0095, bo === Z.FR + 2 ? 0.062 : 0.04, '#cfc09a', { seg: 3 })
                .pop()
            );
      }
      srst(g, T, fur, 46, 0.075, 0.02, (o, q) => {
        const a = (g.r() - 0.5) * 5,
          t = g.r();
        o.set(sin(a) * 0.24, lerp(0.8, 0.92, t) + cos(a) * 0.18, lerp(0.34, 0.6, t));
        q.set((g.r() - 0.5) * 0.5, -0.5, -1);
      });
      srst(g, T, fur, 40, 0.065, 0.02, (o, q) => {
        const x = g.r() - 0.5;
        o.set(x * 0.34, 1.1, lerp(-0.5, 0.34, g.r()));
        q.set(x * 0.6, -0.05, -1);
      });
      srst(g, T, fur, 50, 0.07, 0.019, (o, q) => {
        const x = g.r() < 0.5 ? -1 : 1,
          h = g.r();
        if (h < 0.45) o.set(x * 0.1 * g.r(), 0.4, lerp(-0.3, 0.34, g.r()));
        else o.set(x * 0.26, lerp(0.42, 0.66, g.r()), h < 0.72 ? lerp(0.2, 0.3, g.r()) : lerp(-0.42, -0.26, g.r()));
        q.set((g.r() - 0.5) * 0.4, -1, -0.6);
      });
      const B: number[][] = [
        [0, 0.78, -0.38, 0.24],
        [0, 0.77, -0.05, 0.26],
        [0, 0.79, 0.28, 0.26],
        [0, 0.95, 0.74, 0.12]
      ];
      for (const x of [-1, 1]) for (const z of [0.29, -0.34]) for (const y of [0.42, 0.26, 0.1]) B.push([x * 0.185, y, z, 0.085]);
      g.bake(B, 1.1, 0.62);
      return g.done(true);
    },
    pohyb: {
      idle(P, t, k, c) {
        P.fill(0);
        const b = sin(t * 1.5 + c.sd),
          w = sin(t * 0.55 + c.sd * 2),
          cich = ss(0.55, 0.7, n3(t * 0.22, c.sd, 3));
        P[HY] = 0.006 * b;
        P[HX] = 0.022 * w;
        P[HRo] = 0.02 * w;
        P[CP] = 0.014 * b;
        P[NW] = clamp(n1(t * 0.28, c.sd) * 1.6, -0.8, 0.8) * 0.75 * (1 - cich * 0.5);
        P[NP] = 0.16 + 0.12 * n1(t * 0.3, c.sd + 3) - cich * (0.42 + 0.05 * sin(t * 9));
        P[JW] = 0.05 + 0.03 * b;
        P[AL] = 0.08;
        P[AR] = -0.03;
        P[LR] = -0.06;
        P[LL] = 0.05;
      },
      walk(P, t, k, c) {
        P.fill(0);
        const f = c.ph,
          a = f * 2 * PI,
          q = Math.pow(c.spd, 0.45),
          A = 0.74 * q;
        paw(P, LL, f, A, 0.1, 0.63);
        paw(P, AL, f + 0.2, A, 0.11, 0.63);
        paw(P, LR, f + 0.5, A, 0.1, 0.63);
        paw(P, AR, f + 0.7, A, 0.11, 0.63);
        for (const l of [AR, AL, LR, LL]) P[l + 2] *= 0.7;
        P[HY] = -0.02 + 0.012 * cos(a * 2);
        P[HX] = 0.03 * sin(a);
        P[HRo] = 0.075 * sin(a);
        P[CR] = -0.05 * sin(a + 0.8);
        P[SW] = 0.09 * sin(a);
        P[CW] = -0.09 * sin(a);
        P[NP] = 0.26 + 0.05 * cos(a * 2 + 0.6);
        P[NW] = 0.08 * sin(a);
        P[NR] = 0.05 * sin(a);
        P[JW] = 0.08;
      },
      run(P, t, k, c) {
        P.fill(0);
        const f = c.ph,
          a = f * 2 * PI,
          q = Math.pow(c.spd, 0.45),
          A = 0.66 * q;
        paw(P, LR, f, A, 0.19, 0.32);
        paw(P, LL, f + 0.12, A, 0.19, 0.32);
        paw(P, AR, f + 0.46, A, 0.22, 0.32);
        paw(P, AL, f + 0.6, A, 0.22, 0.32);
        P[HY] = 0.02 + 0.055 * sin(a - 0.6);
        P[HP] = 0.15 * cos(a + 0.4);
        P[SP] = -0.17 * cos(a + 0.2);
        P[CP] = -0.12 * cos(a - 0.3);
        P[NP] = 0.12 + 0.16 * cos(a);
        P[JW] = 0.2 + 0.08 * sin(a);
        P[HRo] = 0.03 * sin(a);
      },
      aim(P, t, k, c) {
        P.fill(0);
        const b = sin(t * 5 + c.sd),
          w = sin(t * 0.9 + c.sd);
        P[HY] = -0.05;
        P[HX] = 0.03 * w;
        P[HP] = -0.05;
        P[CP] = 0.09 + 0.008 * b;
        P[NP] = 0.3 + 0.03 * w;
        P[NW] = 0.16 * sin(t * 0.8);
        P[JW] = 0.42 + 0.07 * b;
        P[AR] = 0.12;
        P[AL] = -0.06;
        P[LR] = -0.1;
        P[LL] = 0.06;
        P[AR + 3] = -0.03;
        P[AL + 3] = 0.03;
      },
      attack(P, t, k, c) {
        P.fill(0);
        const T = [0, 0.3, 0.46, 0.6, 1],
          q = (...v: number[]) =>
            kf(
              k,
              T.map((x, i) => [x, v[i]])
            );
        P[HP] = q(-0.05, -1.12, -0.98, -0.35, -0.05);
        P[HY] = q(-0.05, 0.13, 0.08, -0.03, -0.05);
        P[HZ] = q(0, 0.0, 0.26, 0.3, 0);
        P[SP] = q(0, -0.1, 0.02, 0.05, 0);
        P[CP] = q(0.09, -0.1, 0.16, 0.16, 0.09);
        P[CW] = q(0, -0.3, 0.42, 0.2, 0);
        P[NP] = q(0.3, 1.0, 0.86, 0.45, 0.3);
        P[NW] = q(0, 0.2, -0.3, -0.1, 0);
        P[JW] = q(0.42, 0.85, 0.75, 0.3, 0.42);
        P[AR] = q(0.12, 0.02, 0.5, 0.42, 0.12);
        P[AR + 1] = q(0, 1.42, 0.98, 0.04, 0);
        P[AR + 2] = q(0, -1.2, 0.5, 0.2, 0);
        P[AR + 3] = q(-0.03, -0.26, 0.2, 0.1, -0.03);
        P[AL] = q(-0.06, 0.06, 0.14, 0.26, -0.06);
        P[AL + 1] = q(0, 1.12, 0.98, 0.04, 0);
        P[AL + 2] = q(0, -1.1, -0.5, 0.1, 0);
        P[AL + 3] = q(0.03, 0.14, 0.1, 0.03, 0.03);
        P[LR] = q(-0.1, -0.06, -0.06, -0.04, -0.1);
        P[LL] = q(0.06, 0.08, 0.12, 0.12, 0.06);
      },
      die(P, t, k, c) {
        spad(P, k, 0.55, 0.25);
      },
      sit(P, t, k, c) {
        P.fill(0);
        const b = sin(t * 1.4 + c.sd);
        P[HY] = -0.4;
        P[HZ] = -0.06;
        P[HP] = -0.95;
        P[CP] = 0.12 + 0.012 * b;
        P[NP] = 0.72 + 0.03 * b + n1(t * 0.3, c.sd) * 0.12;
        P[NW] = n1(t * 0.3, c.sd + 1) * 0.8;
        P[LR] = P[LL] = 0.3;
        P[LR + 1] = P[LL + 1] = 0.05;
        P[LR + 2] = P[LL + 2] = -0.9;
        P[AR] = -0.2;
        P[AL] = -0.17;
        P[JW] = 0.06;
      },
      search(P, t, k, c) {
        P.fill(0);
        P[HY] = -0.03;
        P[CP] = 0.14;
        P[NP] = 0.95 + 0.07 * sin(t * 4.6);
        P[NW] = 0.3 * sin(t * 1.1 + c.sd);
        P[JW] = 0.14 + 0.12 * sin(t * 7);
        P[AL] = 0.16;
        P[AR] = 0.02 + 0.09 * max(0, sin(t * 2.3));
        P[LR] = -0.05;
      },
      talk(P, t, k, c) {
        P.fill(0);
        const b = max(0, sin(t * 1.7 + c.sd));
        P[NP] = -0.05 - 0.28 * b;
        P[JW] = 0.75 * b;
        P[CP] = -0.05 * b;
        P[HZ] = 0.03 * b;
        P[NW] = 0.2 * sin(t * 0.7);
        P[AL] = 0.08;
      }
    }
  };
}
/** Pád na bok: x a y = o kolik se tělo posune, aby leželo na zemi. */
function spad(P: Pose, k: number, x: number, y: number) {
  P.fill(0);
  const f = Math.pow(clamp((k - 0.12) / 0.5), 1.8),
    z = ss(0.2, 0.75, k),
    im = k > 0.62 ? Math.exp(-(k - 0.62) * 18) * sin((k - 0.62) * 44) * 0.05 : 0;
  P[RR] = (1.5 + im) * f;
  P[RX] = x * z;
  P[RY] = y * z;
  P[HY] = -0.1 * y * 4 * sin(PI * z);
  P[NP] = lerp(-0.3, 0.22, z);
  P[NW] = -0.12 * z;
  P[JW] = 0.28 * z;
  P[TU] = -0.1;
  P[AR] = 0.5 * y * z;
  P[AL] = 0.85 * y * z;
  P[LR] = -0.5 * y * z;
  P[LL] = -0.1 * y * z;
  for (const l of [AR, AL, LR, LL]) {
    P[l + 2] = 0.5 * z;
    P[l + 1] = 0.12 * y * z;
  }
}
function kocka(): Zver {
  const piv = kosti(
    [
      [0, 0.262, -0.135],
      [0, 0.268, -0.01],
      [0, 0.258, 0.115],
      [0, 0.29, 0.17],
      [0, 0.358, 0.235],
      [0, 0.338, 0.262],
      [0, 0.285, -0.205],
      [0, 0.42, -0.285]
    ],
    [
      [0.04, 0.225, 0.13],
      [0.047, 0.135, 0.1],
      [0.043, 0.032, 0.12]
    ],
    [
      [0.038, 0.24, -0.14],
      [0.05, 0.16, -0.088],
      [0.045, 0.082, -0.178]
    ]
  );
  return {
    dim: { s: 1, piv, rows: [], neck: [0, 0], ear: 0, tail: 0, furry: 1, h: 0.44, hk: 0.02, Tw: 0.34, Tr: 0.32, tl: 0.07, R: 0.9 },
    stav(S, det) {
      const { FB, RU, PL } = LATKY,
        g = new SB(S.v + 17),
        base = ['#8a7a64', '#a8662f', '#3a3737'][S.v],
        pruh = ['#44382e', '#74401c', '#1f1d1f'][S.v],
        bila = '#a59f92';
      const K: number[][] = [
        [0, 0.258, -0.178, 0.05, 0, 0.264, -0.07, 0.056, Z.PEL, 1.08, 0],
        [0, 0.264, -0.07, 0.056, 0, 0.25, 0.04, 0.058, Z.SPI, 1.05, 0],
        [0, 0.25, 0.04, 0.058, 0, 0.252, 0.13, 0.058, Z.CHE, 1.08, 0],
        [0, 0.275, 0.13, 0.05, 0, 0.342, 0.21, 0.042, Z.NEC, 1.02, 0.3],
        [0, 0.366, 0.232, 0.054, 0, 0.36, 0.25, 0.049, Z.HEA, 0.92, 0],
        [0.022, 0.343, 0.25, 0.029, 0.012, 0.338, 0.28, 0.02, Z.HEA, 1, 0],
        [0, 0.35, 0.275, 0.02, 0, 0.344, 0.292, 0.014, Z.HEA, 1, 0],
        [0.03, 0.25, 0.115, 0.038, 0.045, 0.145, 0.104, 0.024, Z.FR, 1, 0.8],
        [0.045, 0.145, 0.104, 0.0235, 0.043, 0.04, 0.12, 0.0185, Z.FR + 1, 1, 1],
        [0.043, 0.024, 0.12, 0.0195, 0.043, 0.02, 0.148, 0.018, Z.FR + 2, 1, 0.2],
        [0.028, 0.245, -0.145, 0.05, 0.047, 0.165, -0.095, 0.032, Z.HR, 1.05, 0.7],
        [0.047, 0.165, -0.095, 0.03, 0.045, 0.085, -0.175, 0.0195, Z.HR + 1, 1, 1],
        [0.045, 0.085, -0.175, 0.0185, 0.043, 0.028, -0.155, 0.0175, Z.HR + 2, 1, 1],
        [0.043, 0.022, -0.15, 0.0185, 0.043, 0.018, -0.118, 0.0175, Z.HR + 2, 1, 0.2]
      ];
      const T = svaly(K, 4, 7, [0.028, 0.012, 0.016], [0.012, 0.007], (x, y, z) => (n3(x * 46 + 3, y * 50, z * 34 + S.v * 9) - 0.5) * 0.007);
      const fur = (p: V, u: number, v: number, n: V) => {
        const q = f3(p.x * 26, p.y * 28, p.z * 22 + S.v * 5),
          up = clamp(n.y * 0.5 + 0.5),
          hd = ss(0.19, 0.23, p.z) * ss(0.29, 0.32, p.y),
          pr =
            ss(0.45, 0.75, sin((p.z * (1 - hd) + abs(p.x) * 1.4 * hd) * 118 + p.y * 24 + n3(p.x * 18, p.y * 18, p.z * 12) * 3)) *
            ss(0.2, 0.5, up + 0.2);
        let c = mixc(lin(base), lin(pruh), pr * 0.75);
        const b = max(
          ss(0.42, 0.12, up + (q - 0.5) * 0.3) * ss(0.13, 0.19, p.y),
          S.v ? ss(0.075, 0.045, p.y) : 0,
          hd * ss(0.352, 0.34, p.y),
          ss(0.1, 0.14, p.z) * ss(0.3, 0.27, p.y) * ss(0.16, 0.2, p.y) * ss(0.2, 0.7, n.z)
        );
        c = mixc(c, lin(bila), b * 0.92);
        return mul(c, 0.82 + 0.36 * q);
      };
      const e = det == 2 ? 0.75 : 1;
      g.iso(T.sdf, [-0.094, -0.012, -0.262], [0.1, 0.45, 0.345], [0.0172 * e, 0.0225 * e, 0.0185 * e], FB, T.wt, fur, T.uv);
      celist(g, 0.248, 0.286, 0.329, 0.012, 0.007, bila);
      ovoid(g, 0, 0.354, 0.306, 0.0065, 0.005, 0.005, 5, 3, RU, Z.HEA, '#8a4a48');
      for (const x of [-1, 1]) {
        oko(g, T, x * 0.024, 0.372, 0.29, 0.0088, S.v == 2 ? '#d8b236' : '#8fbc46', 0.2);
        const E = curve([
          [x * 0.028, 0.4, 0.236],
          [x * 0.036, 0.424, 0.234],
          [x * 0.042, 0.448, 0.236],
          [x * 0.044, 0.462, 0.238]
        ]);
        g.rope(
          E,
          (v, a) => {
            const r = 1 - clamp(v) * 0.93;
            return [0.007 * r * (cos(a) > 0.2 ? 0.2 : 1), 0.0245 * r];
          },
          (v, p, o) => o.set(x * 0.35, 0, 1),
          {
            nu: 6,
            nv: 3,
            m: FB,
            w: Z.HEA,
            c: (p, u, v) => (cos(u * 2 * PI) > 0.5 && v < 0.85 ? lin('#a87468') : mul(lin(base), 0.8)),
            uv: () => [1, 0]
          }
        );
        // vousky
        g.part(PL, Z.HEA, g => {
          for (let i = 0; i < 2; i++)
            g.tri([x * 0.014, 0.344 - i * 0.006, 0.294], [x * 0.062, 0.35 - i * 0.022, 0.29], [x * 0.014, 0.3415 - i * 0.006, 0.294], '#d8d4c8', {
              j: 0
            }).tri([x * 0.014, 0.3415 - i * 0.006, 0.294], [x * 0.062, 0.35 - i * 0.022, 0.29], [x * 0.014, 0.344 - i * 0.006, 0.294], '#d8d4c8', {
              j: 0
            });
        });
      }
      // ocas do otazníku
      g.rope(
        curve([
          [0, 0.268, -0.2],
          [0, 0.32, -0.262],
          [0, 0.42, -0.288],
          [0, 0.52, -0.268],
          [0, 0.59, -0.222],
          [0, 0.615, -0.175]
        ]),
        v => [0.018 * (v > 0.96 ? 0.4 : 1 + 0.14 * sin(v * 3)), 0.018 * (v > 0.96 ? 0.4 : 1 + 0.14 * sin(v * 3))],
        (v, p, o) => o.set(1, 0, 0),
        {
          nu: 6,
          nv: 10,
          m: FB,
          w: (p: V, u: number, v: number) => {
            const b = ss(0.3, 0.55, v),
              a = ss(0, 0.12, v);
            return [Z.PEL, 1 - a, Z.TA1, a * (1 - b), Z.TA2, a * b];
          },
          c: (p, u, v) => mul(lin(v > 0.84 ? (S.v ? bila : pruh) : Math.round(v * 10) % 2 ? base : pruh), 0.95),
          uv: () => [1, 0]
        }
      );
      const B: number[][] = [
        [0, 0.26, -0.14, 0.05],
        [0, 0.255, -0.02, 0.054],
        [0, 0.255, 0.1, 0.055],
        [0, 0.365, 0.24, 0.044]
      ];
      for (const x of [-1, 1]) for (const z of [0.115, -0.14]) for (const y of [0.13, 0.06]) B.push([x * 0.045, y, z, 0.02]);
      g.bake(B, 0.42, 0.68);
      return g.done(true);
    },
    pohyb: {
      idle(P, t, k, c) {
        // sedí, rozhlíží se, chvílemi si olizuje tlapku a přejíždí si ucho
        P.fill(0);
        const u = ((t + c.sd * 1.7) % 9) / 9,
          liz = ss(0.3, 0.36, u) * ss(0.62, 0.57, u),
          ucho = ss(0.58, 0.64, u) * ss(0.93, 0.87, u),
          z = max(liz, ucho),
          b = sin(t * 2.2),
          l = sin(t * 11),
          o = sin(t * 5.2);
        P[HY] = -0.152;
        P[HZ] = 0.02;
        P[HP] = -0.86;
        P[SP] = -0.06;
        P[CP] = 0.14 + 0.012 * b + 0.06 * z;
        P[NP] = 0.5 + n1(t * 0.35, c.sd) * 0.12 * (1 - z) + 0.42 * liz + 0.5 * ucho + 0.06 * l * liz;
        P[NW] = n1(t * 0.32, c.sd) * 0.9 * (1 - z) - 0.4 * liz - 0.35 * ucho;
        P[NR] = -0.3 * ucho - 0.12 * liz;
        P[LR] = P[LL] = 0.062;
        P[LR + 2] = P[LL + 2] = -1.05;
        P[AL] = -0.034;
        P[AR] = -0.03 + 0.075 * liz + (0.085 + 0.012 * o) * ucho;
        P[AR + 1] = 0.21 * liz + (0.265 + 0.035 * o) * ucho;
        P[AR + 2] = -1.0 * z;
        P[AR + 3] = 0.03 * z;
        P[JW] = 0.16 * liz * (0.5 + 0.5 * l);
        P[TU] = -1.15 + 0.05 * b;
        P[TW] = 0.35 + 0.25 * sin(t * 1.6);
      },
      walk(P, t, k, c) {
        P.fill(0);
        const f = c.ph,
          a = f * 2 * PI,
          q = Math.pow(c.spd, 0.45),
          A = 0.27 * q;
        paw(P, LL, f, A, 0.035, 0.62);
        paw(P, AL, f + 0.24, A, 0.04, 0.62);
        paw(P, LR, f + 0.5, A, 0.035, 0.62);
        paw(P, AR, f + 0.74, A, 0.04, 0.62);
        P[HY] = -0.004 + 0.004 * cos(a * 2);
        P[HRo] = 0.05 * sin(a);
        P[SW] = 0.09 * sin(a);
        P[CW] = -0.09 * sin(a);
        P[NP] = 0.1 + 0.03 * cos(a * 2);
        P[TU] = 0.12;
        P[TW] = 0.2 * sin(a);
      },
      run(P, t, k, c) {
        P.fill(0);
        const f = c.ph,
          a = f * 2 * PI,
          q = Math.pow(c.spd, 0.45),
          A = 0.34 * q;
        paw(P, LR, f, A, 0.075, 0.3);
        paw(P, LL, f + 0.07, A, 0.075, 0.3);
        paw(P, AR, f + 0.48, A, 0.08, 0.3);
        paw(P, AL, f + 0.57, A, 0.08, 0.3);
        P[HY] = 0.006 + 0.028 * sin(a - 0.6);
        P[HP] = 0.24 * cos(a + 0.4);
        P[SP] = -0.3 * cos(a + 0.2);
        P[CP] = -0.16 * cos(a - 0.3);
        P[NP] = 0.24 + 0.18 * cos(a);
        P[TU] = -0.75 + 0.2 * sin(a);
        P[TW] = 0.12 * sin(a);
      },
      aim(P, t, k, c) {
        // naježený hřbet
        P.fill(0);
        const b = sin(t * 9 + c.sd);
        P[HY] = 0.022;
        P[HP] = 0.3;
        P[SP] = -0.26;
        P[CP] = 0.34;
        P[NP] = -0.1 + 0.02 * b;
        P[NW] = 0.2 * sin(t * 0.9);
        P[JW] = 0.5 + 0.06 * b;
        P[AR] = -0.025;
        P[AL] = -0.045;
        P[LR] = 0.04;
        P[LL] = 0.02;
        P[TU] = 0.32;
        P[TW] = 0.12 * b;
        P[HX] = 0.002 * b;
      },
      attack(P, t, k, c) {
        // vztyčí se a sekne tlapkou
        P.fill(0);
        const q = (...v: number[]) =>
          kf(
            k,
            [0, 0.3, 0.46, 0.62, 1].map((x, i) => [x, v[i]])
          );
        P[HY] = q(0.022, -0.03, -0.01, 0, 0.022);
        P[HZ] = q(0, 0, 0.05, 0.05, 0);
        P[HP] = q(0.3, -0.5, -0.42, 0, 0.3);
        P[SP] = q(-0.26, -0.05, 0, 0, -0.26);
        P[CP] = q(0.34, 0, 0.12, 0.2, 0.34);
        P[NP] = q(-0.1, 0.4, 0.3, 0.1, -0.1);
        P[JW] = q(0.5, 0.75, 0.7, 0.3, 0.5);
        P[AR] = q(-0.025, 0, 0.13, 0.09, -0.025);
        P[AR + 1] = q(0, 0.24, 0.15, 0.02, 0);
        P[AR + 2] = q(0, -1.1, 0.3, 0.1, 0);
        P[AL] = q(-0.045, -0.02, 0, 0.02, -0.045);
        P[AL + 1] = q(0, 0.09, 0.06, 0, 0);
        P[AL + 2] = q(0, -0.6, -0.3, 0, 0);
        P[LR] = 0.04;
        P[LL] = 0.02;
        P[TU] = q(0.32, -0.2, 0.1, 0.2, 0.32);
      },
      hit(P, t, k, c) {
        // odskočí a přikrčí se
        P.fill(0);
        const e = t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) * 7);
        P[HY] = -0.05 * e;
        P[HZ] = -0.05 * e;
        P[HP] = -0.12 * e;
        P[CW] = 0.35 * e;
        P[NP] = 0.1 - 0.5 * e;
        P[NW] = 0.6 * e;
        P[JW] = 0.6 * e;
        P[TU] = -0.5 * e;
      },
      die(P, t, k, c) {
        spad(P, k, 0.18, 0.055);
        P[TU] = -0.9 * ss(0.2, 0.75, k);
      },
      sit(P, t, k, c) {
        const p = kocka().pohyb;
        p.idle!(P, 0.4 + 0.2 * sin(t * 0.4) - c.sd * 1.7, k, c);
      },
      search(P, t, k, c) {
        P.fill(0);
        P[NP] = 0.95 + 0.05 * sin(t * 7);
        P[CP] = 0.12;
        P[NW] = 0.3 * sin(t * 1.3 + c.sd);
        P[HY] = -0.012;
        P[AL] = 0.04;
        P[TU] = 0.1;
        P[TW] = 0.3 * sin(t * 2);
      }
    }
  };
}
function jelen(): Zver {
  const piv = kosti(
    [
      [0, 0.88, -0.3],
      [0, 0.9, -0.02],
      [0, 0.87, 0.26],
      [0, 0.95, 0.36],
      [0, 1.15, 0.59],
      [0, 1.08, 0.66],
      [0, 0.94, -0.47],
      [0, 0.88, -0.52]
    ],
    [
      [0.1, 0.76, 0.3],
      [0.108, 0.43, 0.315],
      [0.1, 0.1, 0.3]
    ],
    [
      [0.09, 0.82, -0.32],
      [0.112, 0.62, -0.2],
      [0.1, 0.4, -0.41]
    ]
  );
  return {
    dim: { s: 1, piv, rows: [], neck: [0, 0], ear: 0, tail: 0, furry: 1, h: 1.42, hk: 0.05, kol: true, Tw: 0.74, Tr: 0.54, tl: 0.24, R: 2.1 },
    stav(S, det) {
      const { FB, RU, PL, WD } = LATKY,
        g = new SB(S.v + 23),
        base = ['#786655', '#695a4d', '#857463'][S.v],
        krk = '#a99d89',
        noha = '#42352b',
        bila = '#b5afa2',
        paroh = '#a98c62';
      const K: number[][] = [
        [0, 0.875, -0.42, 0.125, 0, 0.9, -0.2, 0.158, Z.PEL, 1.04, 0],
        [0, 0.9, -0.2, 0.158, 0, 0.855, 0.05, 0.17, Z.SPI, 1.04, 0],
        [0, 0.855, 0.05, 0.17, 0, 0.865, 0.27, 0.158, Z.CHE, 1.08, 0],
        [0, 0.97, 0.08, 0.065, 0, 1.0, 0.27, 0.07, Z.CHE, 1, 0],
        [0, 0.93, 0.32, 0.132, 0, 1.1, 0.53, 0.088, Z.NEC, 1.05, 0.2],
        [0, 0.83, 0.35, 0.095, 0, 1.0, 0.55, 0.066, Z.NEC, 1.1, 0.9],
        [0, 1.165, 0.575, 0.08, 0, 1.14, 0.69, 0.066, Z.HEA, 1, 0],
        [0, 1.135, 0.68, 0.062, 0, 1.075, 0.85, 0.045, Z.HEA, 0.98, 0],
        [0.03, 1.19, 0.63, 0.03, 0.026, 1.17, 0.69, 0.02, Z.HEA, 1, 0],
        [0.075, 0.83, 0.29, 0.12, 0.1, 0.6, 0.3, 0.063, Z.FR, 1.05, 0.7],
        [0.1, 0.6, 0.3, 0.063, 0.107, 0.45, 0.315, 0.042, Z.FR, 1, 1],
        [0.107, 0.45, 0.315, 0.046, 0.102, 0.34, 0.306, 0.036, Z.FR + 1, 1, 1],
        [0.066, 0.84, -0.34, 0.142, 0.108, 0.63, -0.22, 0.082, Z.HR, 1.05, 0.7],
        [0.108, 0.63, -0.22, 0.076, 0.1, 0.42, -0.4, 0.04, Z.HR + 1, 1, 1],
        [0, 0.95, -0.48, 0.045, 0, 0.87, -0.54, 0.03, Z.TA1, 1, 1]
      ];
      const T = svaly(
        K,
        6,
        9,
        [0.07, 0.03, 0.04],
        [0.036, 0.018],
        (x, y, z) => (n3(x * 15 + 3, y * 18, z * 11 + S.v * 9) - 0.5) * 0.024 * (z > 0.56 && y > 1 ? 0.25 : 1)
      );
      const fur = (p: V, u: number, v: number, n: V) => {
        const q = f3(p.x * 9, p.y * 10, p.z * 8 + S.v * 5),
          up = clamp(n.y * 0.5 + 0.5),
          nk = ss(0.3, 0.42, p.z + (p.y - 0.9) * 0.2),
          hd = ss(0.54, 0.64, p.z) * ss(1.02, 1.1, p.y);
        let c = mixc(mul(lin(base), 0.72), lin(base), ss(0.2, 0.6, up + (q - 0.5) * 0.3));
        c = mixc(c, lin(bila), ss(0.3, 0.1, up) * ss(0.6, 0.74, p.y) * 0.7);
        c = mixc(c, lin(krk), nk * (1 - hd) * 0.92);
        c = mixc(c, mul(lin(base), 0.8), hd * 0.9);
        c = mixc(c, lin(bila), ss(0.79, 0.85, p.z) * 0.6);
        c = mixc(c, lin(bila), ss(-0.42, -0.5, p.z) * ss(0.7, 0.8, p.y) * 0.95);
        c = mixc(c, lin(noha), ss(0.7, 0.5, p.y) * 0.85);
        return mul(c, 0.8 + 0.4 * q);
      };
      const e = det == 2 ? 0.72 : 1;
      g.iso(T.sdf, [-0.252, 0.29, -0.62], [0.26, 1.29, 0.96], [0.039 * e, 0.05 * e, 0.043 * e], FB, T.wt, fur, T.uv);
      celist(g, 0.68, 0.835, 1.062, 0.026, 0, '#6a5a4c');
      ovoid(g, 0, 1.085, 0.887, 0.03, 0.022, 0.018, 7, 4, RU, Z.HEA, '#221b18');
      for (const x of [-1, 1]) {
        const bf = x < 0 ? Z.FR : Z.FL,
          bh = x < 0 ? Z.HR : Z.HL;
        oko(g, T, x * 0.056, 1.168, 0.685, 0.0125, '#7a5226', 0.25);
        // nohy: přední holeň a zadní nárt, světlý kroužek nad kopytem
        const nh = (P: number[][], R: number[], w: any) =>
          g.rope(
            curve(P),
            v => {
              const r = tab(
                R.map(r => [r]),
                v,
                0
              );
              return [r, r * 1.12];
            },
            (v, p, o) => o.set(1, 0, 0),
            {
              nu: 6,
              nv: R.length + 2,
              m: FB,
              w,
              c: (p, u, v) => mul(mixc(lin(noha), lin(bila), gs(p.y - 0.085, 0.035) * 0.8), 0.9),
              uv: () => [1, 0]
            }
          );
        nh(
          [
            [x * 0.104, 0.42, 0.314],
            [x * 0.102, 0.33, 0.305],
            [x * 0.1, 0.2, 0.3],
            [x * 0.1, 0.1, 0.3],
            [x * 0.1, 0.04, 0.32]
          ],
          [0.036, 0.034, 0.024, 0.031, 0.027],
          (p: V) => {
            const k = ss(0.14, 0.08, p.y);
            return [bf + 1, 1 - k, bf + 2, k];
          }
        );
        nh(
          [
            [x * 0.1, 0.45, -0.385],
            [x * 0.1, 0.39, -0.408],
            [x * 0.1, 0.24, -0.39],
            [x * 0.1, 0.1, -0.366],
            [x * 0.1, 0.04, -0.342]
          ],
          [0.042, 0.036, 0.024, 0.031, 0.027],
          (p: V) => {
            const k = ss(0.44, 0.38, p.y);
            return [bh + 1, 1 - k, bh + 2, k];
          }
        );
        for (const [b, z] of [
          [bf + 2, 0.33],
          [bh + 2, -0.332]
        ])
          g.push()
            .t(x * 0.1, 0, z)
            .part(PL, b, g => g.cyl(0.028, 0.04, 0.055, '#1c1815', { seg: 6, ao: 0 }), 0)
            .pop();
        // uši do stran
        const E = curve([
          [x * 0.05, 1.215, 0.575],
          [x * 0.095, 1.235, 0.55],
          [x * 0.14, 1.24, 0.535],
          [x * 0.165, 1.235, 0.53]
        ]);
        g.rope(
          E,
          (v, a) => {
            const r = Math.pow(max(0, sin(PI * (0.18 + 0.82 * clamp(v)))), 0.7) + 0.04;
            return [0.012 * r * (cos(a) > 0.2 ? 0.25 : 1), 0.036 * r];
          },
          (v, p, o) => o.set(x * 0.2, 0.3, 1),
          { nu: 6, nv: 4, m: FB, w: Z.HEA, c: (p, u) => (cos(u * 2 * PI) > 0.5 ? lin('#a08c7a') : mul(lin(base), 0.9)), uv: () => [1, 0] }
        );
        // parohy: hlavní větev dozadu a nahoru, výsady dopředu
        const pa = (P: number[][], r0: number, r1: number, nv: number) =>
          g.rope(
            curve(P.map(p => [x * p[0], p[1], p[2]])),
            v => {
              const r = lerp(r0, r1, clamp(v)) * (v > 0.98 ? 0.4 : 1);
              return [r, r];
            },
            (v, p, o) => o.set(1, 0, 0),
            { nu: 5, nv, m: WD, w: Z.HEA, c: tone(paroh, 0.2, 20, (p, u, v) => 0.62 + 0.6 * v) }
          );
        pa(
          [
            [0.036, 1.225, 0.57],
            [0.1, 1.36, 0.47],
            [0.2, 1.55, 0.4],
            [0.27, 1.73, 0.47],
            [0.25, 1.88, 0.62]
          ],
          0.021,
          0.0095,
          9
        );
        pa(
          [
            [0.045, 1.25, 0.565],
            [0.05, 1.31, 0.66],
            [0.055, 1.35, 0.78]
          ],
          0.015,
          0.006,
          3
        );
        pa(
          [
            [0.13, 1.42, 0.445],
            [0.15, 1.49, 0.54],
            [0.15, 1.57, 0.62]
          ],
          0.014,
          0.006,
          3
        );
        pa(
          [
            [0.235, 1.63, 0.415],
            [0.29, 1.73, 0.35],
            [0.31, 1.84, 0.33]
          ],
          0.013,
          0.0055,
          3
        );
        pa(
          [
            [0.27, 1.77, 0.5],
            [0.33, 1.87, 0.51],
            [0.35, 1.96, 0.55]
          ],
          0.012,
          0.005,
          3
        );
      }
      srst(g, T, fur, 40, 0.075, 0.016, (o, q) => {
        const t = g.r();
        o.set((g.r() - 0.5) * 0.12, lerp(0.76, 0.94, t), lerp(0.34, 0.58, t));
        q.set((g.r() - 0.5) * 0.5, -1, 0.1);
      });
      srst(g, T, fur, 26, 0.045, 0.014, (o, q) => {
        const x = g.r() - 0.5;
        o.set(x * 0.2, 1.06, lerp(-0.42, 0.3, g.r()));
        q.set(x * 0.5, -0.1, -1);
      });
      const B: number[][] = [
        [0, 0.88, -0.32, 0.14],
        [0, 0.87, -0.05, 0.155],
        [0, 0.87, 0.2, 0.155],
        [0, 1.13, 0.64, 0.065]
      ];
      for (const x of [-1, 1]) for (const z of [0.31, -0.36]) for (const y of [0.5, 0.34, 0.16]) B.push([x * 0.1, y, z, 0.035]);
      g.bake(B, 1.15, 0.66);
      return g.done(true);
    },
    pohyb: {
      idle(P, t, k, c) {
        // pase se a občas zvedne hlavu
        P.fill(0);
        const u = n3(t * 0.17, c.sd, 5),
          d = ss(0.4, 0.56, u),
          b = sin(t * 1.9 + c.sd);
        P[HY] = 0.003 * b - 0.02 * d;
        P[CP] = 0.008 * b + 0.12 * d;
        P[NP] = lerp(0.02 + n1(t * 0.4, c.sd + 3) * 0.12, 1.62 + 0.05 * sin(t * 5.5), d);
        P[NW] = lerp(clamp(n1(t * 0.3, c.sd) * 1.7, -0.8, 0.8) * 0.9, 0.25 * sin(t * 0.7), d);
        P[JW] = 0.16 * max(0, sin(t * 7)) * (0.4 + 0.6 * d);
        P[AL] = 0.02 + 0.13 * d;
        P[AR] = -0.02;
        P[LR] = -0.07;
        P[LL] = 0.04;
        P[TU] = 0.15 * sin(t * 6) * ss(0.6, 0.7, n3(t * 0.5, c.sd, 1));
        P[TW] = 0.3 * sin(t * 9) * ss(0.6, 0.7, n3(t * 0.5, c.sd, 1));
      },
      walk(P, t, k, c) {
        P.fill(0);
        const f = c.ph,
          a = f * 2 * PI,
          q = Math.pow(c.spd, 0.45),
          A = 0.7 * q;
        paw(P, LL, f, A, 0.11, 0.63);
        paw(P, AL, f + 0.25, A, 0.13, 0.63);
        paw(P, LR, f + 0.5, A, 0.11, 0.63);
        paw(P, AR, f + 0.75, A, 0.13, 0.63);
        P[HY] = -0.015 + 0.012 * cos(a * 2);
        P[HRo] = 0.03 * sin(a);
        P[SW] = 0.04 * sin(a);
        P[CW] = -0.04 * sin(a);
        P[NP] = 0.18 + 0.09 * cos(a * 2 + 0.8);
        P[NW] = 0.03 * sin(a);
      },
      run(P, t, k, c) {
        // vyděšený úprk: dlouhé skoky, hlava vysoko
        P.fill(0);
        const f = c.ph,
          a = f * 2 * PI,
          q = Math.pow(c.spd, 0.45),
          A = 0.7 * q;
        paw(P, LR, f, A, 0.26, 0.29);
        paw(P, LL, f + 0.08, A, 0.26, 0.29);
        paw(P, AR, f + 0.46, A, 0.34, 0.29);
        paw(P, AL, f + 0.56, A, 0.34, 0.29);
        for (const l of [LR, LL]) P[l + 2] *= 1.25;
        P[HY] = 0.05 + 0.11 * sin(a - 0.7);
        P[HP] = 0.2 * cos(a + 0.4);
        P[SP] = -0.13 * cos(a + 0.2);
        P[CP] = -0.12 * cos(a - 0.3);
        P[NP] = -0.12 + 0.2 * cos(a + 0.2);
        P[NW] = 0.18 * sin(t * 2.3 + c.sd);
        P[JW] = 0.18;
        P[TU] = 0.9;
      },
      aim(P, t, k, c) {
        // strnule stojí, hrabe kopytem
        P.fill(0);
        const b = sin(t * 6 + c.sd),
          h = ss(0.35, 0.5, n3(t * 0.7, c.sd, 2)),
          r = (t * 1.6) % 1;
        P[HY] = -0.02;
        P[NP] = -0.12 + 0.015 * b;
        P[NW] = 0.25 * sin(t * 1.1);
        P[CP] = -0.03;
        P[AR] = h * (r < 0.4 ? lerp(0.05, 0.18, r / 0.4) : lerp(0.18, -0.08, (r - 0.4) / 0.6));
        P[AR + 1] = h * (r < 0.55 ? 0.13 * sin((r / 0.55) * PI) : 0);
        P[AR + 2] = h * 0.4;
        P[LR] = -0.08;
        P[LL] = 0.05;
        P[TU] = 0.7;
        P[JW] = 0.05;
      },
      attack(P, t, k, c) {
        P.fill(0);
        const q = (...v: number[]) =>
          kf(
            k,
            [0, 0.3, 0.48, 0.62, 1].map((x, i) => [x, v[i]])
          );
        P[HZ] = q(0, -0.14, 0.42, 0.36, 0);
        P[HY] = q(-0.02, -0.08, -0.03, -0.05, -0.02);
        P[HP] = q(0, 0.1, -0.06, 0.02, 0);
        P[CP] = q(-0.03, 0.2, 0.12, -0.08, -0.03);
        P[NP] = q(-0.12, 1.35, 1.2, 0.25, -0.12);
        P[TU] = 0.6;
        P[AR] = q(0, -0.06, 0.46, 0.42, 0);
        P[AL] = q(0, 0.06, 0.34, 0.32, 0);
        P[AR + 1] = q(0, 0, 0.12, 0, 0);
        P[AL + 1] = q(0, 0.08, 0.05, 0, 0);
        P[LR] = q(-0.08, -0.1, 0.0, 0.1, -0.08);
        P[LL] = q(0.05, 0.02, 0.12, 0.2, 0.05);
      },
      die(P, t, k, c) {
        spad(P, k, 0.62, 0.15);
        P[NP] = lerp(-0.3, 0.55, ss(0.2, 0.75, k));
      },
      search(P, t, k, c) {
        P.fill(0);
        P[HY] = -0.03;
        P[CP] = 0.13;
        P[NP] = 1.62 + 0.06 * sin(t * 5.5);
        P[NW] = 0.25 * sin(t * 0.8);
        P[JW] = 0.16 * max(0, sin(t * 7));
        P[AL] = 0.16;
        P[AR] = -0.04;
        P[LR] = -0.06;
      },
      sit(P, t, k, c) {
        // leží s nohama pod sebou
        P.fill(0);
        const b = sin(t * 1.6 + c.sd);
        P[HY] = -0.63 + 0.004 * b;
        P[NP] = 0.05 + n1(t * 0.3, c.sd) * 0.15;
        P[NW] = n1(t * 0.3, c.sd + 1) * 0.8;
        P[AR] = -0.1;
        P[AL] = -0.06;
        P[AR + 2] = P[AL + 2] = 1.35;
        P[LR] = P[LL] = 0.12;
        P[LR + 2] = P[LL + 2] = -1.35;
        P[JW] = 0.08 * max(0, sin(t * 5));
      }
    }
  };
}

// ───────────────────────── držení a rány novými věcmi (volá se z póz v actors.ts)
/** Obouruční úchop dlouhé násady: x, y, z = pravá pěst proti rameni (ven, nahoru, dopředu), pak sklon, stočení a náklon násady. */
const uchop = (P: Pose, x: number, y: number, z: number, p: number, yw: number, r: number, lok = 0.7, lokL = 0.6) => {
  set(P, AR, x, y, z, p, yw, r, 1, lok);
  P[LG] = 1;
  P[AL + 7] = lokL;
};
/** Vrací true, když si novou věc drží po svém a stará větev v hold() se má přeskočit. */
export function drz(P: Pose, c: Ctx, m: 'lo' | 'go' | 'up', t: number): boolean {
  const w = c.cls;
  if (w === 'dlo') {
    if (m === 'up') uchop(P, -0.01, -0.16, 0.27, 0.12, 0, 0.42, 0.9, 0.5);
    else uchop(P, -0.03, -0.105, 0.17, -0.78, 0.54, 0, 0.55, 0.5);
    return true;
  }
  if (w === 'kos') {
    if (m === 'up') uchop(P, 0.05, -0.22, 0.24, 0.05, 0.62, 0.95, 0.9, 0.4);
    else if (c.l.hand === 'kosa') uchop(P, 0.0, -0.14, 0.27, -0.384, 1.82, -0.302, 0.7, 0.45);
    else uchop(P, -0.03, -0.12, 0.17, -0.72, 0.54, 0, 0.55, 0.5);
    return true;
  }
  if (w === 'sav') {
    if (m === 'up') {
      set(P, AR, 0.13, 0.04, 0.2, -0.32, 0, -0.28, 1, 1.0);
      set(P, AL, 0.06, -0.2, 0.26, 0, 0, 0, 0, 0.9);
    } else set(P, AR, 0.105, -0.44, 0.13, 2.15, -0.32, 0, 1, 0.5);
    return true;
  }
  if (w === 'mel' && m !== 'up' && (c.l.hand === 'lopatka' || c.l.hand === 'obusek')) {
    set(P, AR, 0.1, -0.455, 0.11, 1.95, -0.22, 0, 1, 0.45);
    return true;
  }
  if (w === 'obr') {
    P[LG] = 1;
    P[AL + 7] = 0.55;
    if (m === 'up') set(P, AR, -0.03, -0.235, 0.3, 0.0, 0.04, 0, 1, 0.75);
    else set(P, AR, 0.0, -0.36, 0.2, 0.72, 0.5, 0, 1, 0.65);
    return true;
  }
  return false;
}
/** Úder novou věcí: shora (kladivo, krumpáč, kytara, kotva), kolem sebe (kosa, hokejka, veslo) a sek šavlí. */
export function rana(P: Pose, k: number, c: Ctx, q: (...v: number[]) => number): boolean {
  const w = c.cls;
  if (w === 'dlo') {
    P[AR] = q(-0.01, -0.02, -0.12, -0.13, -0.01);
    P[AR + 1] = q(-0.16, 0.27, -0.12, -0.27, -0.16);
    P[AR + 2] = q(0.27, -0.02, 0.5, 0.48, 0.27);
    P[AR + 3] = q(0.12, -1.95, 0.85, 1.35, 0.12);
    P[AR + 4] = q(0, 0.45, 0.02, 0, 0);
    P[AR + 5] = q(0.42, 0, 0, 0, 0.42);
    P[CW] = q(-0.12, -0.28, 0.1, 0.14, -0.12);
    P[HW] = q(-0.28, -0.32, 0.0, 0.03, -0.28);
    P[SP] = q(0.05, -0.16, 0.32, 0.4, 0.05);
    P[CP] = q(0.07, -0.14, 0.16, 0.22, 0.07);
    P[HZ] = q(0, -0.05, 0.13, 0.13, 0);
    P[HY] = q(-0.07, -0.03, -0.13, -0.16, -0.07);
    P[LL + 2] = q(0.185, 0.2, 0.36, 0.36, 0.185);
    P[LL + 1] = ANY + q(0, 0.04, 0, 0, 0);
    P[NP] = q(0.03, 0.05, -0.1, -0.12, 0.03);
    return true;
  }
  if (w === 'kos') {
    P[AR] = q(0.05, 0.13, -0.08, -0.17, 0.05);
    P[AR + 1] = q(-0.22, -0.17, -0.3, -0.27, -0.22);
    P[AR + 2] = q(0.24, 0.13, 0.46, 0.42, 0.24);
    P[AR + 3] = q(0.05, 0.05, 0.05, 0.05, 0.05);
    P[AR + 4] = q(0.62, 0.15, 1.45, 1.95, 0.62);
    P[AR + 5] = q(0.95, 1.35, 1.72, 1.66, 0.95);
    P[CW] = q(-0.12, -0.62, 0.42, 0.62, -0.12);
    P[SW] = q(0, -0.18, 0.12, 0.2, 0);
    P[HW] = q(-0.28, -0.5, 0.05, 0.16, -0.28);
    P[SP] = q(0.05, 0.02, 0.2, 0.16, 0.05);
    P[HZ] = q(0, -0.04, 0.1, 0.11, 0);
    P[HY] = q(-0.07, -0.09, -0.13, -0.12, -0.07);
    P[LL + 2] = q(0.185, 0.2, 0.31, 0.31, 0.185);
    P[LL + 1] = ANY + q(0, 0.02, 0, 0, 0);
    return true;
  }
  if (w === 'sav') {
    P[AR] = q(0.13, 0.17, -0.17, -0.22, 0.13);
    P[AR + 1] = q(0.04, 0.24, -0.1, -0.32, 0.04);
    P[AR + 2] = q(0.2, -0.08, 0.48, 0.38, 0.2);
    P[AR + 3] = q(-0.2, -1.75, 1.1, 1.85, -0.2);
    P[AR + 4] = q(0.4, -0.25, 0.25, 0.75, 0.4);
    P[AR + 5] = q(-0.28, 0.1, 0, 0, -0.28);
    P[CW] = q(-0.12, -0.66, 0.5, 0.58, -0.12);
    P[HW] = q(-0.28, -0.42, 0.04, 0.08, -0.28);
    P[SP] = q(0.05, -0.1, 0.26, 0.32, 0.05);
    P[HZ] = q(0, -0.05, 0.17, 0.17, 0);
    P[HY] = q(-0.07, -0.04, -0.12, -0.13, -0.07);
    P[LL + 2] = q(0.185, 0.2, 0.4, 0.4, 0.185);
    P[LL + 1] = ANY + q(0, 0.03, 0, 0, 0);
    P[AL] = q(0.06, 0.1, 0.16, 0.18, 0.06);
    P[AL + 1] = q(-0.2, -0.05, -0.28, -0.3, -0.2);
    P[AL + 2] = q(0.26, 0.3, -0.05, -0.12, 0.26);
    return true;
  }
  return false;
}
/** Vsedě: dlouhá věc stojí hlavicí na zemi mezi koleny, krátká zbraň leží na klíně. */
export function sedni(P: Pose, c: Ctx) {
  if (c.nt?.ty) uchop(P, -0.15, -0.39, 0.4, PI - 0.2, 0, 0, 0.7, 0.6);
  else if (c.cls === 'sav') set(P, AR, 0.02, -0.36, 0.26, 1.5, 0.9, 0.2, 1, 0.75);
  else if (c.cls === 'obr') {
    set(P, AR, 0.0, -0.33, 0.24, 0.12, 0.95, 0, 1, 0.8);
    P[LG] = 1;
  }
}
/** Po pádu zůstane dlouhá věc ležet naplocho vedle těla. */
export function lehni(P: Pose, c: Ctx, z: number, fwd: boolean) {
  if (!c.nt?.ty && c.cls !== 'sav') return;
  P[AR + 3] = lerp(0.6, 1.1, z);
  P[AR + 4] = lerp(0, fwd ? 1.57 : -1.57, z);
  P[AR + 5] = 0;
  P[AR + 6] = z;
}

// ───────────────────────── šéfové krajů: co má na sobě jen jeden z nich
export function znaky(g: SB, S: Sty, D: (n: number) => number, H: any) {
  const { WO, LE, ME, RU, PL, FU, HA, WD, KN } = LATKY,
    z = S.znak,
    wB = H.y0 < 0.8 ? wC : wT,
    q0 = V3(),
    zlato = '#d9ad4a';
  /** Bod na plášti jako trojice. */
  const na = (th: number, y: number, off: number, raw = false): [number, number, number] => {
    H.pt(th, y, off, q0, raw);
    return [q0.x, q0.y, q0.z];
  };
  /** Dlouhý vous od brady na prsa, dole se drží trupu. */
  const vous = (dl: number, sir: number, c: string) => {
    const y1 = HC.y - 0.11 - dl,
      P: number[][] = [
        [0, HC.y - 0.07, HC.z + 0.088],
        [0, HC.y - 0.12, HC.z + 0.115]
      ];
    for (const t of [0.38, 0.7, 1]) {
      const y = lerp(HC.y - 0.11, y1, t);
      H.pt(0, min(y, 1.44), 0.045 - 0.02 * t, q0);
      P.push([0, y, max(q0.z, lerp(HC.z + 0.118, 0.14, t))]);
    }
    const K = curve(P),
      w = (p: V) => {
        const k = ss(1.53, 1.34, p.y) * 0.85;
        return [HEA, 1 - k, CHE, k];
      };
    g.rope(
      (v, q) => K(v, q),
      v => {
        const r = tab([[0.72], [1], [1], [0.78], [0.42], [0.06]], v, 0);
        return [0.036 * r, sir * r];
      },
      (v, p, q) => q.set(0, 0.25, 1),
      { nu: 10, nv: 8, m: HA, w, c: tone(c, 0.2, 24, (p, u, v) => (0.6 + 0.52 * abs(sin(u * PI * 7 + v * 2.4))) * lerp(0.86, 1.08, v)), sw: true }
    );
    g.tufts(
      D(26),
      (i, p, d) => {
        const v = 0.35 + 0.62 * g.r(),
          a = (g.r() - 0.5) * 2.6,
          r = tab([[0.72], [1], [1], [0.78], [0.42], [0.06]], v, 0);
        K(v, p);
        p.x += sin(a) * sir * r * 0.92;
        p.z += cos(a) * 0.03 * r;
        d.set(sin(a) * 0.45, -1, 0.28 * cos(a));
      },
      0.06,
      0.013,
      c,
      w,
      HA
    );
  };
  /** Dlouhý knír; zved = o kolik míří konce nahoru. */
  const knir = (c: string, dl = 0.085, zved = -0.05, r = 0.0125) => {
    for (const s of [-1, 1])
      g.rope(
        curve([
          [s * 0.006, HC.y - 0.041, HC.z + 0.112],
          [s * 0.034, HC.y - 0.049, HC.z + 0.112],
          [s * 0.034 + s * dl * 0.45, HC.y - 0.056 + zved * 0.35, HC.z + 0.098],
          [s * 0.034 + s * dl * 0.75, HC.y - 0.05 + zved, HC.z + 0.09]
        ]),
        v => [r * (0.8 + 0.5 * sin(PI * min(1, v * 1.6))) * (1 - 0.85 * v), r * 0.85 * (1 - 0.8 * v)],
        (v, p, q) => q.set(0, 1, 0.2),
        { nu: 5, nv: 5, m: HA, w: HEA, c: tone(c, 0.2, 30), sw: true }
      );
  };
  /** Kožená zástěra na břiše a stehnech, chodí se sukní pláště. */
  const zastera = (y0: number, y1: number, sir: number, c: string, off = 0.026) => {
    g.surf(
      (u, v, q) => {
        const e = min(1, u * 8, (1 - u) * 8, v * 9);
        H.pt(lerp(-sir, sir, u) * lerp(1.12, 1, v), lerp(y0, y1, v), lerp(0.004, off + 0.012 * (1 - v), clamp(e)), q);
      },
      {
        nu: D(11),
        nv: 7,
        m: LE,
        w: wB,
        c: tone(c, 0.24, 9, (p, u, v) => (min(u, 1 - u) < 0.06 || v < 0.05 ? 0.55 : 1) * lerp(0.8, 1.1, v)),
        uv: p => [p.x, p.y]
      }
    );
  };
  /** Šňůra korálků po plášti od ramene k rameni. */
  const koralky = (n: number, y0: number, y1: number, r: number, c: string, e: number, sir = 0.5, k = 0.6) => {
    for (let i = 0; i < n; i++) {
      const t = lerp(-1, 1, i / (n - 1)),
        [x, y, z] = na(t * sir, lerp(y1, y0, Math.pow(abs(t), 1.8)), r * 1.1 + 0.008),
        R = r * (1.25 - 0.4 * abs(t));
      g.part(PL, wT, g => g.at(x, y, z, g => g.sph(R, c, { seg: 6, e, ao: 0 })), k);
    }
  };
  /** Plášť přes ramena a záda. R = [výška, šířka, hloubka] od krku dolů, A = půlka oblouku kolem zad. */
  const pelerina = (R: number[][], A: number, c: any, m: number, rub: string, nv = 8) => {
    const w = (p: V) => {
      if (p.y < 1.12) return wB(p, 0, 0);
      const k = 0.55 * ss(0.15, 0.25, abs(p.x)) * ss(1.2, 1.36, p.y),
        b = ss(1.12, 1.27, p.y);
      return [SPI, (1 - b) * (1 - k), CHE, b * (1 - k), p.x < 0 ? URA : ULA, k];
    };
    for (const f of [false, true])
      g.surf(
        (u, v, q) => {
          const a = PI + lerp(-A, A, u),
            i = f ? 0.014 : 0,
            r = 1 + 0.035 * sin(a * 9 + 1) * ss(0.25, 1, v);
          q.set(sin(a) * (tab(R, v, 1) * r - i), tab(R, v, 0) - i, cos(a) * (tab(R, v, 2) * r - i) - 0.012);
        },
        { nu: D(17), nv: f ? 4 : nv, m, w, c: f ? tone(rub, 0.12) : c, flip: !f }
      );
  };
  if (z === 'sef_sever') {
    // bílý vous a svítilna, kterou nezhasíná
    vous(0.33, 0.082, '#a19c90');
    knir('#aaa599', 0.075, -0.055, 0.015);
    const [x, y, Z] = na(0.62, 0.86, 0.075);
    popruh(
      g,
      H,
      [
        [-0.42, 1.455],
        [-0.1, 1.32],
        [0.35, 1.12],
        [0.62, 1.02]
      ],
      '#3a2a1c',
      0.013,
      0.02
    );
    g.push().t(x, y, Z);
    g.part(
      ME,
      wB,
      g => {
        g.lathe(
          [
            [0, -0.005],
            [0.052, 0],
            [0.054, 0.016],
            [0.042, 0.032]
          ],
          '#8d7a42',
          { seg: 8, ao: 0 }
        );
        g.at(0, 0.122, 0, g =>
          g.lathe(
            [
              [0.05, 0],
              [0.043, 0.018],
              [0.018, 0.04],
              [0.0, 0.046]
            ],
            '#8d7a42',
            { seg: 8, ao: 0 }
          )
        );
        for (const a of [0.4, 1.97, 3.54, 5.11]) g.at(cos(a) * 0.044, 0.03, sin(a) * 0.044, g => g.box(0.007, 0.094, 0.007, '#5b5030', { ao: 0 }));
        g.tube(
          [
            [-0.036, 0.15, 0],
            [-0.028, 0.2, 0],
            [0.028, 0.2, 0],
            [0.036, 0.15, 0]
          ],
          0.0045,
          '#6d6242',
          { seg: 4 }
        );
      },
      0.8
    );
    g.part(PL, wB, g =>
      g.at(0, 0.03, 0, g =>
        g.lathe(
          [
            [0.032, 0],
            [0.036, 0.045],
            [0.031, 0.094]
          ],
          '#ffb347',
          { seg: 7, ao: 0, e: 2.2 }
        )
      )
    );
    g.pop();
  } else if (z === 'sef_stred') {
    // kožená zástěra, náboje křížem přes prsa, na krku mosazný kohoutek od samovaru a lupa na šňůrce
    zastera(H.y0 + 0.02, 1.06, 0.74, '#5a3a24');
    for (const s of [-1, 1]) {
      popruh(
        g,
        H,
        [
          [s * 0.46, 1.45],
          [s * 0.22, 1.3],
          [-s * 0.12, 1.14],
          [-s * 0.44, 1.02]
        ],
        '#3b2a1b',
        0.017,
        0.026
      );
      for (let i = 0; i < 9; i++) {
        const t = i / 8,
          [x, y, Z] = na(s * lerp(0.4, -0.38, t), lerp(1.415, 1.035, t), 0.042);
        g.push().t(x, y, Z).ry(atan2(x, Z));
        g.part(ME, wT, g => g.box(0.011, 0.034, 0.011, '#c79a45', { ao: 0 }), 0.9);
        g.pop();
      }
    }
    const [, , Z] = na(0, 1.3, 0.05);
    g.push().t(0, 1.262, Z);
    g.part(
      ME,
      wT,
      g => {
        g.at(0, 0.03, 0, g => g.box(0.074, 0.012, 0.012, '#e0b452', { ao: 0 }));
        g.at(0, 0.008, 0, g => g.box(0.013, 0.036, 0.013, '#e0b452', { ao: 0 }));
        g.at(0, -0.012, 0, g => g.box(0.026, 0.026, 0.024, '#cf9f3c', { ao: 0 }));
        g.at(0, -0.026, 0.02, g => g.box(0.015, 0.015, 0.044, '#e0b452', { ao: 0 }));
        g.at(0, -0.042, 0.038, g => g.box(0.015, 0.022, 0.014, '#e0b452', { ao: 0 }));
      },
      0.95
    );
    g.pop();
    for (const s of [-1, 1]) popruhRukav(g, S, s, 0.4, '#a2382c');
  } else if (z === 'sef_moskva') {
    // obrovský zlatý klíč na řetězu, šňůry a řada vyznamenání
    for (const s of [-1, 1])
      popruh(
        g,
        H,
        [
          [s * 0.44, 1.455],
          [s * 0.3, 1.4],
          [s * 0.06, 1.315]
        ],
        zlato,
        0.008,
        0.022,
        5,
        wT,
        ME
      );
    const [, , Z] = na(0, 1.2, 0.055),
      cy = 1.268,
      cz = na(0, cy, 0.034)[2];
    g.rope(
      (v, q) => q.set(sin(v * 2 * PI) * 0.043, cy + cos(v * 2 * PI) * 0.043, cz),
      () => [0.0115, 0.0115],
      (v, p, q) => q.set(p.x, p.y - cy, 0),
      { nu: 5, nv: 12, m: ME, w: wT, k: 0.95, c: '#e6bb52' }
    );
    g.push()
      .t(0, cy - 0.045, cz)
      .rx(-atan2(Z - cz, 0.07) + PI);
    g.part(
      ME,
      wT,
      g => {
        g.at(0, 0, 0, g => g.box(0.044, 0.016, 0.026, '#f0cc6a', { bottom: true, ao: 0 }));
        g.at(0, 0, 0, g => g.box(0.021, 0.185, 0.019, '#e6bb52', { bottom: true, ao: 0 }));
        g.at(-0.03, 0.12, 0, g => g.box(0.05, 0.022, 0.016, '#e6bb52', { bottom: true, ao: 0 }));
        g.at(-0.034, 0.158, 0, g => g.box(0.058, 0.024, 0.016, '#e6bb52', { bottom: true, ao: 0 }));
      },
      0.95
    );
    g.pop();
    // zlaté šňůry od pravého ramene
    for (const k of [0, 1])
      g.rope(
        curve([na(-1.05, 1.45, 0.03), na(-0.95, 1.3 - k * 0.05, 0.03), na(-0.62, 1.24 - k * 0.055, 0.03), na(-0.3, 1.33, 0.024)]),
        () => [0.0075, 0.0075],
        (v, p, q) => q.set(p.x, 0, p.z),
        { nu: 4, nv: 8, m: WO, w: wT, c: tone('#cf9f3c', 0.14, 40) }
      );
    for (let i = 0; i < 4; i++) {
      const t = 0.36 + i * 0.16;
      krabicka(g, H, t, 1.318, 0.012, 0.024, 0.026, 0.006, ['#a8322a', '#3a5f9a', '#b98a2e', '#a8322a'][i], { m: WO });
      krabicka(g, H, t, 1.292, 0.014, 0.022, 0.022, 0.007, zlato, { m: ME, k: 0.95 });
    }
  } else if (z === 'sef_povolzi') {
    // zrzavý plnovous, lano přes rameno, tělňaška u krku
    vous(0.2, 0.1, '#7d4120');
    knir('#8a4a24', 0.09, -0.03, 0.017);
    for (let k = 0; k < 3; k++) {
      const d = k * 0.047,
        P = [
          na(0.5 - k * 0.16, 1.44, 0.03),
          na(0.12 - k * 0.08, 1.33 - d, 0.034),
          na(-0.5, 1.185 - d, 0.034),
          na(-1.3, 1.07 - d * 0.9, 0.032),
          na(-2.2, 1.08 - d * 0.9, 0.032),
          na(-2.9, 1.24 - d, 0.03),
          na(-3.45, 1.4 - d * 0.6, 0.026),
          [0.135 - k * 0.022, 1.5, -0.02],
          na(0.5 - k * 0.16, 1.44, 0.03)
        ],
        K = curve(P);
      g.rope(
        (v, q) => K(v, q),
        () => [0.0205, 0.0205],
        (v, p, q) => q.set(p.x, 0.3, p.z),
        { nu: 5, nv: D(20), m: KN, w: wT, c: tone(['#9c8558', '#8d7649', '#a58f62'][k], 0.2, 30) }
      );
    }
    for (const s of [-1, 1]) for (const y of [0.0, 0.035]) popruhRukav(g, S, s, 0.43 + y, zlato);
  } else if (z === 'sef_ural') {
    // slévačská zástěra až pod kolena, prokvetlá od jisker
    zastera(H.y0 + 0.02, 1.02, 0.78, '#4b3020');
    g.tufts(
      D(26),
      (i, p, d) => {
        H.pt((g.r() - 0.5) * 1.4, lerp(H.y0 + 0.05, 0.98, g.r()), 0.034, p);
        d.set(p.x, 0, p.z);
      },
      0.006,
      0.012,
      '#1a120d',
      wB,
      LE
    );
    knir('#4a3a2c', 0.08, -0.06, 0.016);
    for (const s of [-1, 1]) for (const y of [-0.045, 0.02]) popruhRukav(g, S, s, 0.4 + y, '#3a2416', 0.03, LE);
  } else if (z === 'sef_zsibir') {
    // hoří a nevadí mu to
    const pl = (x: number, y: number, Z: number, h: number, r: number, w: any, dx = 0, dz = -0.05) => {
      const K = curve([
        [x, y, Z],
        [x + dx * 0.1 + 0.012, y + h * 0.33, Z + dz * 0.2],
        [x + dx * 0.7 - 0.012, y + h * 0.68, Z + dz * 0.7],
        [x + dx * 1.3, y + h, Z + dz * 1.5]
      ]);
      g.rope(
        (v, q) => K(v, q),
        v => {
          const R = tab([[0.6], [1], [0.72], [0.36], [0.03]], v, 0) * r;
          return [R, R * 0.8];
        },
        (v, p, q) => q.set(0, 0.1, 1),
        {
          nu: 5,
          nv: 4,
          m: PL,
          w,
          k: 0.9,
          e: 0.55,
          c: (p, u, v) => mixc(mixc(lin('#ff9d24'), lin('#f0560c'), ss(0.05, 0.5, v)), lin('#8f180a'), ss(0.5, 1, v))
        }
      );
    };
    pl(0.03, HC.y + 0.09, HC.z - 0.03, 0.27, 0.062, HEA, 0.03, -0.06);
    pl(-0.055, HC.y + 0.07, HC.z - 0.04, 0.2, 0.05, HEA, -0.05, -0.06);
    pl(0.065, HC.y + 0.04, HC.z - 0.07, 0.16, 0.042, HEA, 0.05, -0.08);
    for (const s of [-1, 1]) {
      const wr = wA(s, false);
      pl(s * 0.185, 1.44, -0.02, 0.2, 0.05, wr, s * 0.05, -0.06);
      pl(s * 0.225, 1.38, -0.045, 0.14, 0.036, wr, s * 0.07, -0.07);
      pl(s * 0.1, 1.42, -0.1, 0.24, 0.05, CHE, s * 0.03, -0.1);
    }
    pl(0, 1.3, -0.15, 0.26, 0.06, CHE, 0.02, -0.12);
  } else if (z === 'sef_vsibir') {
    // medvědí kůže s hlavou místo kapuce, šedé copy
    const k = '#5d3f29',
      sr = tone(k, 0.3, 26),
      tm = '#2a1b13';
    ovoid(
      g,
      0,
      HC.y + 0.095,
      HC.z - 0.022,
      0.134,
      0.108,
      0.15,
      D(14),
      8,
      FU,
      HEA,
      (p: V, u: number, v: number, n: V) => mul(sr(p, u, v, n), 0.75 + 0.4 * v),
      0
    );
    ovoid(g, 0, HC.y + 0.108, HC.z + 0.125, 0.062, 0.045, 0.082, 10, 6, FU, HEA, (p: V) =>
      mul(lin('#8a6644'), 0.8 + 0.3 * n3(p.x * 40, p.y * 40, p.z * 40))
    );
    ovoid(g, 0, HC.y + 0.122, HC.z + 0.203, 0.024, 0.018, 0.013, 6, 4, RU, HEA, '#120e0c');
    for (const s of [-1, 1]) {
      ovoid(g, s * 0.1, HC.y + 0.2, HC.z - 0.035, 0.042, 0.046, 0.024, 8, 5, FU, HEA, () => mul(lin(k), 1.05));
      ovoid(g, s * 0.101, HC.y + 0.203, HC.z - 0.017, 0.024, 0.028, 0.012, 6, 3, FU, HEA, () => lin(tm));
      g.part(PL, HEA, g => g.at(s * 0.05, HC.y + 0.162, HC.z + 0.093, g => g.sph(0.0115, '#c07a24', { seg: 5, e: 0.2 })));
      for (const [x, z2, h] of [
        [0.042, 0.165, 0.034],
        [0.05, 0.13, 0.024],
        [0.02, 0.186, 0.022]
      ])
        g.part(PL, HEA, g =>
          g
            .push()
            .t(s * x, HC.y + 0.078, HC.z + z2)
            .rx(PI)
            .cyl(0, 0.0075, h, '#c9c1a8', { seg: 4, ao: 0 })
            .pop()
        );
      // copy
      const K = curve([
        [s * 0.082, HC.y - 0.06, HC.z + 0.05],
        [s * 0.112, 1.47, 0.11],
        na(s * 0.5, 1.36, 0.03),
        na(s * 0.46, 1.2, 0.034),
        na(s * 0.42, 1.1, 0.036)
      ]);
      g.rope(
        (v, q) => K(v, q),
        v => {
          const r = (0.0205 + 0.0055 * sin(v * 34)) * (v > 0.94 ? 0.5 : 1);
          return [r, r];
        },
        (v, p, q) => q.set(p.x * 0.3, 0.1, 1),
        { nu: 5, nv: 13, m: HA, w: wN, c: tone('#8f887a', 0.16, 30, (p, u, v) => (abs(v - 0.9) < 0.05 ? 0.35 : 0.72 + 0.4 * abs(sin(v * 17)))) }
      );
    }
    pelerina(
      [
        [1.56, 0.1, 0.1],
        [1.535, 0.17, 0.135],
        [1.475, 0.275, 0.17],
        [1.32, 0.325, 0.21],
        [1.08, 0.335, 0.235],
        [0.84, 0.325, 0.25]
      ],
      1.72,
      tone(k, 0.32, 22),
      FU,
      tm,
      7
    );
    g.tufts(
      D(110),
      (i, p, d) => {
        const a = PI + (g.r() - 0.5) * 3.44,
          v = Math.pow(g.r(), 0.8),
          R = [
            [1.56, 0.1, 0.1],
            [1.535, 0.17, 0.135],
            [1.475, 0.275, 0.17],
            [1.32, 0.325, 0.21],
            [1.08, 0.335, 0.235],
            [0.84, 0.325, 0.25]
          ];
        p.set(sin(a) * tab(R, v, 1), tab(R, v, 0), cos(a) * tab(R, v, 2) - 0.012);
        d.set(sin(a) * 0.55, -0.9, cos(a) * 0.55);
      },
      0.07,
      0.02,
      (p: V) => mul(lin(k), 0.75 + 0.6 * n3(p.x * 20, p.y * 20, p.z * 20)),
      (p: V) => (p.y < 1.12 ? wB(p, 0, 0) : [CHE, 1]),
      FU
    );
  } else if (z === 'sef_jakut') {
    // koruna, náramenice a vous z ledu, na prsou mu svítí
    const led = (x: number, y: number, Z: number, r: number, h: number, nx: number, nz: number, w: any, e = 0.08, s = 4) => {
      g.push().t(x, y, Z).rx(nx).rz(nz);
      g.part(PL, w, g => g.cyl(0, r, h, '#6b9ab4', { seg: s, ao: 0, e }), 0.9);
      g.pop();
    };
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 2 * PI,
        h = i % 2 ? 0.12 : 0.2 + 0.07 * max(0, cos(a));
      led(HC.x + sin(a) * 0.094, HC.y + 0.045, HC.z + cos(a) * 0.112, 0.03, h, 0.24 * cos(a), -0.24 * sin(a), HEA);
    }
    for (const s of [-1, 1]) {
      const wr = wA(s, false);
      led(s * 0.15, 1.45, 0.0, 0.05, 0.2, -0.12, -s * 0.35, wr);
      led(s * 0.2, 1.43, -0.03, 0.052, 0.25, -0.25, -s * 0.7, wr);
      led(s * 0.225, 1.38, 0.035, 0.042, 0.16, 0.2, -s * 1.05, wr);
    }
    for (let i = 0; i < 9; i++) {
      const t = (i - 4) / 4;
      led(
        HC.x + t * 0.066,
        HC.y - 0.075 - 0.02 * (1 - t * t),
        HC.z + 0.098 - 0.03 * t * t,
        0.015,
        0.2 - 0.1 * abs(t) + (i % 2) * 0.03,
        PI - 0.16,
        0,
        HEA,
        0.06
      );
    }
    const [x, y, Z] = na(0.12, 1.26, 0.012);
    ovoid(g, x, y, Z, 0.05, 0.06, 0.026, 7, 5, PL, wT, '#4fc4f0', 0.95);
    for (let i = g.emi.length - 1; i >= 0 && g.am[i * 4 + 3] === 0.95; i--) g.emi[i] = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI + 0.3;
      led(x + sin(a) * 0.045, y + cos(a) * 0.052, Z - 0.002, 0.014, 0.075, PI / 2 - 1.2 * cos(a) * 0.9, -a, wT, 0.35, 3);
    }
  } else if (z === 'sef_dalny') {
    // límec z černé lišky, perly, dlouhé rukavice
    const c = '#1b181b';
    g.rope(
      (v, q) => {
        const a = v * 2 * PI + PI;
        q.set(sin(a) * 0.152, 1.483 - 0.038 * max(0, cos(a)) + 0.028 * max(0, -cos(a)), cos(a) * 0.128 - 0.004);
      },
      (v, a) => [0.05, 0.046],
      (v, p, q) => q.set(p.x, 0.5, p.z),
      { nu: 7, nv: D(16), m: FU, w: wN, c: tone(c, 0.3, 30) }
    );
    g.tufts(
      D(84),
      (i, p, d) => {
        const a = g.r() * 2 * PI,
          b = (g.r() - 0.25) * PI;
        p.set(
          sin(a) * (0.152 + 0.05 * cos(b)),
          1.483 - 0.038 * max(0, cos(a)) + 0.028 * max(0, -cos(a)) + 0.045 * sin(b),
          cos(a) * (0.128 + 0.046 * cos(b))
        );
        d.set(sin(a) * cos(b), 0.7 * sin(b) - 0.25, cos(a) * cos(b));
      },
      0.036,
      0.014,
      (p: V) => mul(lin(c), 0.8 + 1.4 * n3(p.x * 30, p.y * 30, p.z * 30)),
      wN,
      FU
    );
    koralky(11, 1.4, 1.27, 0.0165, '#a09b90', 0, 0.42, 0.9);
    koralky(7, 1.38, 1.33, 0.013, '#a09b90', 0, 0.26, 0.9);
    g.part(PL, HEA, g => g.at(HC.x, HC.y - 0.0655, HC.z + 0.0985, g => g.box(0.034, 0.012, 0.008, '#a8201f', { bottom: true, ao: 0 })));
  } else if (z === 'sef_jih') {
    // černá burka s hranatými rameny a dlouhý knír
    knir('#1d1714', 0.13, -0.075, 0.0165);
    pelerina(
      [
        [1.545, 0.1, 0.095],
        [1.54, 0.2, 0.13],
        [1.515, 0.345, 0.16],
        [1.4, 0.352, 0.19],
        [1.12, 0.35, 0.23],
        [0.84, 0.37, 0.28],
        [0.56, 0.4, 0.325]
      ],
      1.86,
      tone('#232021', 0.32, 16),
      FU,
      '#4a1a18',
      9
    );
    for (const s of [-1, 1])
      popruh(
        g,
        H,
        [
          [s * 0.55, 1.45],
          [s * 0.3, 1.43],
          [s * 0.05, 1.42]
        ],
        '#c29a44',
        0.012,
        0.02,
        4,
        wT,
        ME
      );
    krabicka(g, H, 0, 1.4, 0.026, 0.04, 0.04, 0.01, zlato, { m: ME, k: 0.95, rz: PI / 4 });
  } else if (z === 'sef_ukraj') {
    // dýchací přístroj se svítící náplní a výstražný znak
    const zb = -na(PI, 1.2, 0.05, true)[2] + 0.01,
      lah = (x: number, y: number, Z: number, r: number, h: number, c: string, e = 0) => {
        g.push().t(x, y, Z);
        g.part(
          e ? PL : ME,
          CHE,
          g =>
            g.lathe(
              [
                [0, 0],
                [r * 0.7, 0.004],
                [r, 0.03],
                [r, h - 0.04],
                [r * 0.72, h - 0.008],
                [r * 0.3, h],
                [0, h + 0.004]
              ],
              c,
              { seg: 8, ao: 0.1, e }
            ),
          0.7
        );
        g.pop();
      };
    for (const s of [-1, 1]) {
      lah(s * 0.105, 1.02, -zb - 0.07, 0.064, 0.44, s < 0 ? '#7d7f5c' : '#8a5a2c');
      g.part(ME, CHE, g => g.at(s * 0.105, 1.462, -zb - 0.07, g => g.cyl(0.018, 0.022, 0.035, '#b3af98', { seg: 6, ao: 0 })), 0.9);
      g.rope(
        curve([
          [s * 0.105, 1.5, -zb - 0.07],
          [s * 0.15, 1.56, -zb],
          [s * 0.175, 1.545, 0.02],
          [s * 0.13, 1.5, 0.14],
          [s * 0.05, HC.y - 0.1, HC.z + 0.15]
        ]),
        v => {
          const r = 0.0165 + 0.003 * sin(v * 90);
          return [r, r];
        },
        (v, p, q) => q.set(p.x, 1, 0),
        { nu: 5, nv: D(15), m: RU, w: wN, c: tone('#2b2d2a', 0.1, 20, (p, u, v) => 0.8 + 0.4 * abs(sin(v * 45))) }
      );
    }
    lah(0, 1.05, -zb - 0.125, 0.045, 0.3, '#7cc038', 0.55);
    for (const y of [1.0, 1.36]) g.part(ME, CHE, g => g.at(0, y, -zb - 0.1, g => g.box(0.36, 0.03, 0.1, '#4a4d48', { bottom: true })), 0.6);
    const [x, y, Z] = na(0, 1.225, 0.056, true);
    g.push()
      .t(x, y + 0.045, Z)
      .rx(PI / 2 - 0.06);
    g.part(PL, wT, g =>
      g.lathe(
        [
          [0.066, 0],
          [0.066, 0.007],
          [0, 0.008]
        ],
        '#d9ab2c',
        { seg: 12, ao: 0 }
      )
    );
    g.part(PL, wT, g => {
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * PI) / 3 + PI / 2,
          b = (t: number, r: number): [number, number, number] => [cos(a + t) * r, 0.0105, sin(a + t) * r];
        g.quad(b(0.5, 0.018), b(0.5, 0.056), b(-0.5, 0.056), b(-0.5, 0.018), '#17140f', { j: 0 });
      }
      g.at(0, 0.0085, 0, g =>
        g.lathe(
          [
            [0.012, 0],
            [0, 0.002]
          ],
          '#17140f',
          { seg: 6, ao: 0 }
        )
      );
    });
    g.pop();
  } else if (z === 'sef_pobalti') {
    // hejkal: mech a listí na ramenou, koruna z větví, jantar
    const mech = ['#46552f', '#5a6a38', '#39452a', '#6d6a3a'];
    g.tufts(
      D(190),
      (i, p, d) => {
        const a = g.r() * 2 * PI,
          t = g.r(),
          y = lerp(1.5, 1.12, t * t * 0.4 + t * 0.6);
        if (g.r() < 0.45) {
          const s = g.r() < 0.5 ? -1 : 1,
            O = lerp(0.12, 0.25, g.r());
          p.set(s * O, 1.475 - (O - 0.12) * 0.5, (g.r() - 0.5) * 0.13);
          d.set(s * 0.8, -0.35, (g.r() - 0.5) * 1.4);
        } else {
          const b = PI + (a - PI) * 0.62;
          H.pt(b, min(y, 1.44), 0.012, p);
          d.set(p.x * 3, -0.9, p.z * 3);
        }
      },
      0.115,
      0.024,
      (p: V) => mul(lin(mech[floor(n3(p.x * 31, p.y * 31, p.z * 31) * 3.99)]), 1),
      (p: V) => {
        const k = 0.6 * ss(0.14, 0.22, abs(p.x)) * ss(1.3, 1.4, p.y);
        return p.y < 1.27 ? wT(p, 0, 0) : [CHE, 1 - k, p.x < 0 ? URA : ULA, k];
      },
      FU
    );
    const vet = (P: number[][], r: number, nv: number) =>
      g.rope(
        curve(P.map(p => [HC.x + p[0], HC.y + p[1], HC.z + p[2]])),
        v => [r * (1 - 0.72 * v), r * (1 - 0.72 * v)],
        (v, p, q) => q.set(0.3, 0, 1),
        { nu: 4, nv, m: WD, w: HEA, c: tone('#5d4730', 0.2, 20, (p, u, v) => 0.8 + 0.6 * v) }
      );
    for (const s of [-1, 1]) {
      vet(
        [
          [s * 0.05, 0.08, 0.1],
          [s * 0.1, 0.18, 0.06],
          [s * 0.19, 0.27, 0.05],
          [s * 0.21, 0.38, 0.0]
        ],
        0.0135,
        6
      );
      vet(
        [
          [s * 0.125, 0.205, 0.06],
          [s * 0.13, 0.28, 0.1],
          [s * 0.115, 0.35, 0.12]
        ],
        0.0095,
        3
      );
      vet(
        [
          [s * 0.17, 0.25, 0.05],
          [s * 0.25, 0.28, 0.03],
          [s * 0.3, 0.33, 0.05]
        ],
        0.0085,
        3
      );
      vet(
        [
          [s * 0.08, 0.09, 0.05],
          [s * 0.15, 0.14, -0.02],
          [s * 0.22, 0.17, -0.05]
        ],
        0.0105,
        3
      );
    }
    g.tufts(
      D(34),
      (i, p, d) => {
        const a = (g.r() - 0.5) * 4.4;
        p.set(HC.x + sin(a) * 0.105, HC.y + 0.08 + 0.02 * g.r(), HC.z + cos(a) * 0.12);
        d.set(sin(a), 0.7 * g.r() - 0.1, cos(a));
      },
      0.055,
      0.016,
      (p: V) => lin(mech[floor(n3(p.x * 41, p.y * 41, p.z * 41) * 3.99)]),
      HEA,
      FU
    );
    koralky(9, 1.41, 1.25, 0.022, '#c8700f', 0.14, 0.44, 0.9);
  } else if (z === 'sef_kavkaz') {
    // stoletý vous a zlatá dýka
    vous(0.37, 0.07, '#aaa69b');
    knir('#b1ada2', 0.12, -0.02, 0.0165);
    const w = wB;
    g.rope(
      (v, q) => H.pt(lerp(0.62, 0.2, v), lerp(1.1, 0.72, v), 0.042, q),
      v => {
        const k = v < 0.26 ? 0.75 + 0.5 * abs(v - 0.13) * 7 : v < 0.34 ? 2.1 : 1.5 * (1 - pow2(max(0, v - 0.36) / 0.66) * 0.85);
        return [0.012 * k, 0.018 * k];
      },
      (v, p, q) => q.set(0.2, 0.2, 1),
      { nu: 6, nv: 12, m: ME, k: 0.95, w, c: (p, u, v) => lin(v < 0.26 ? '#8c2a22' : (v * 12) % 2 < 1 ? '#e6bb52' : '#c2953a') }
    );
  } else if (z === 'sef_kazach') {
    // bílá přilba s odklopeným zlatým hledím, prstenec, hadice a panel na prsou
    const cx = HC.x,
      cy = HC.y + 0.018,
      cz = HC.z + 0.004,
      R = [0.158, 0.17, 0.172],
      ku = (t: number, a: number, k: number, q: V) => q.set(cx + sin(t) * sin(a) * R[0] * k, cy + sin(t) * cos(a) * R[1] * k, cz + cos(t) * R[2] * k),
      rim = (a: number) => 0.86 - 0.1 * cos(a) + 0.06 * abs(sin(a)),
      bi = tone('#b3afa6', 0.06);
    for (const f of [false, true])
      g.surf((u, v, q) => ku(lerp(rim((u - 0.5) * 2 * PI), PI - 0.02, v), (u - 0.5) * 2 * PI, f ? 0.94 : 1, q), {
        nu: D(20),
        nv: f ? 3 : 8,
        m: PL,
        k: 0.7,
        w: HEA,
        c: f ? '#4a4c4e' : (p, u, v) => (abs(p.x - cx) < 0.024 && p.y > cy + 0.06 ? lin('#a8281e') : bi(p, u, v, p)),
        flip: f
      });
    g.rope(
      (v, q) => ku(rim(v * 2 * PI) - 0.015, v * 2 * PI, 1.0, q),
      () => [0.0135, 0.0135],
      (v, p, q) => q.set(p.x - cx, p.y - cy, 0.6),
      { nu: 5, nv: D(22), m: ME, w: HEA, k: 0.9, c: '#8d9294' }
    );
    // odklopené hledí
    for (const f of [false, true])
      g.surf((u, v, q) => ku(lerp(0.72, 1.62, v), lerp(-1.12, 1.12, u), f ? 1.07 : 1.1, q), {
        nu: 9,
        nv: 4,
        m: ME,
        k: 1,
        w: HEA,
        c: f ? '#5b3f14' : (p, u, v) => mul(lin('#b87a1c'), min(u, 1 - u, v, 1 - v) < 0.02 ? 0.4 : 0.8 + 0.4 * v),
        flip: f
      });
    g.rope(
      (v, q) => q.set(sin(v * 2 * PI) * 0.148, 1.478 - 0.016 * cos(v * 2 * PI), cos(v * 2 * PI) * 0.138 - 0.004),
      () => [0.017, 0.022],
      (v, p, q) => q.set(p.x, 0, p.z),
      { nu: 6, nv: D(18), m: ME, w: wN, k: 0.9, c: '#a5aaaa' }
    );
    krabicka(g, H, 0, 1.17, 0.018, 0.2, 0.13, 0.05, '#a5a198', { m: PL });
    for (const [t, y, c, e] of [
      [-0.055, 1.265, '#e8402a', 0.5],
      [-0.02, 1.265, '#e8b03c', 0.4],
      [0.015, 1.265, '#6cc444', 0.4]
    ] as any[]) {
      const p = na(0, 1.2, 0.07);
      g.part(PL, wT, g => g.at(t, y - 0.012, p[2], g => g.box(0.02, 0.02, 0.008, c, { e, ao: 0, bottom: true })));
    }
    const p = na(0, 1.2, 0.07);
    g.part(PL, wT, g => g.at(0, 1.185, p[2], g => g.box(0.15, 0.04, 0.005, '#23282c', { bottom: true })));
    g.part(ME, wT, g => g.at(0.062, 1.25, p[2] + 0.004, g => g.rx(PI / 2).cyl(0.017, 0.017, 0.012, '#c9c5b8', { seg: 8, ao: 0 })), 0.9);
    for (const s of [-1, 1])
      g.rope(
        curve([
          [s * 0.075, 1.2, p[2] - 0.01],
          [s * 0.13, 1.13, p[2] + 0.03],
          [s * 0.21, 1.1, 0.1],
          [s * 0.2, 1.12, -0.06],
          [s * 0.1, 1.2, -0.17]
        ]),
        () => [0.0155, 0.0155],
        (v, p, q) => q.set(0, 1, 0.1),
        { nu: 5, nv: D(12), m: RU, w: wT, c: tone(s < 0 ? '#3f6fa3' : '#a8a294', 0.1, 20, (p, u, v) => 0.75 + 0.45 * abs(sin(v * 40))) }
      );
    // batoh s kyslíkem
    const zb = na(PI, 1.25, 0.01)[2];
    g.part(PL, CHE, g => g.at(0, 1.05, zb - 0.075, g => g.box(0.31, 0.38, 0.15, '#aca89d', { bottom: true })), 0.5);
    g.part(PL, CHE, g => g.at(0, 1.13, zb - 0.152, g => g.box(0.22, 0.2, 0.012, '#8a3a1c', { bottom: true })), 0.4);
    krabicka(g, H, -0.62, 1.31, 0.012, 0.075, 0.05, 0.006, '#a8281e', { m: WO });
  } else if (z === 'sef_asie') {
    // drahokam s pery, zlatý řetěz s medailonem
    knir('#17110f', 0.11, 0.03, 0.013);
    const y = HC.y + 0.135,
      Z = HC.z + 0.205;
    g.push()
      .t(HC.x, y, Z)
      .rx(PI / 2 - 0.1);
    g.part(
      ME,
      HEA,
      g =>
        g.lathe(
          [
            [0.041, -0.012],
            [0.044, 0.004],
            [0.03, 0.013]
          ],
          '#e6bb52',
          { seg: 9, ao: 0 }
        ),
      0.95
    );
    g.part(
      PL,
      HEA,
      g =>
        g.at(0, 0.013, 0, g =>
          g.lathe(
            [
              [0.027, 0],
              [0.018, 0.013],
              [0, 0.017]
            ],
            '#c41c28',
            { seg: 6, ao: 0, e: 0.22 }
          )
        ),
      1
    );
    g.pop();
    for (const [dx, h, c] of [
      [-0.075, 0.24, '#1f7f86'],
      [0.0, 0.32, '#2a9a8a'],
      [0.075, 0.24, '#1f7f86']
    ] as any[])
      g.rope(
        curve([
          [HC.x, y + 0.02, Z - 0.012],
          [HC.x + dx * 0.45, y + h * 0.45, Z - 0.004],
          [HC.x + dx, y + h * 0.82, Z - 0.03],
          [HC.x + dx * 1.35, y + h, Z - 0.085]
        ]),
        v => {
          const r = tab([[0.2], [0.6], [1], [1.15], [0.35]], v, 0);
          return [0.0055, 0.032 * r];
        },
        (v, p, q) => q.set(0, 0.25, 1),
        { nu: 5, nv: 6, m: FU, w: HEA, c: (p, u, v) => (v > 0.6 && v < 0.9 ? lin('#d9a93a') : mul(lin(c), 0.8 + 0.5 * v)) }
      );
    for (const s of [-1, 1])
      popruh(
        g,
        H,
        [
          [s * 0.5, 1.45],
          [s * 0.42, 1.36],
          [s * 0.1, 1.215]
        ],
        '#e0b34a',
        0.0165,
        0.024,
        6,
        wT,
        ME
      );
    const m = na(0, 1.18, 0.032);
    g.push()
      .t(m[0], m[1], m[2])
      .rx(PI / 2 + 0.15);
    g.part(
      ME,
      wT,
      g =>
        g.lathe(
          [
            [0.056, -0.004],
            [0.058, 0.009],
            [0.04, 0.015]
          ],
          '#e6bb52',
          { seg: 10, ao: 0 }
        ),
      0.95
    );
    g.part(
      PL,
      wT,
      g =>
        g.at(0, 0.014, 0, g =>
          g.lathe(
            [
              [0.036, 0],
              [0.02, 0.01],
              [0, 0.013]
            ],
            '#23855a',
            { seg: 7, ao: 0, e: 0.1 }
          )
        ),
      1
    );
    g.pop();
  }
}
/** Proužek kolem předloktí ve vzdálenosti t od ramene. */
function popruhRukav(g: SB, S: Sty, s: number, t: number, c: string, sir = 0.011, m = LATKY.WO) {
  const M = shP(s).addScaledVector(arD(s), t),
    b = V3(cos(AA), s * sin(AA), 0),
    r = lerp(0.062, 0.054, (t - 0.25) / 0.25) * CUT[S.body].sl * (S.fem ? 0.93 : 1) * (1 + S.fat * 0.08) + 0.007;
  g.rope(
    (v, q) => {
      q.copy(M).addScaledVector(b, cos(v * 2 * PI) * r);
      q.z += sin(v * 2 * PI) * r * 1.04;
    },
    () => [0.006, sir],
    (v, p, q) => q.subVectors(p, M),
    { nu: 4, nv: 9, m, w: wA(s, false), c: tone(c, 0.1) }
  );
}

// ───────────────────────── hotové vzhledy soupeřů krajů a jejich šéfů
export function looks2(): Record<string, Look> {
  const C = (l: Omit<Look, 'kind'>): Look => ({ kind: 'clovek', ...l }),
    sef = (znak: string, l: Omit<Look, 'kind'> & { kind?: Look['kind'] }): Look => ({ kind: 'clovek', ...l, znak });
  return {
    havir: C({
      body: 'vatnik',
      head: 'hornicka',
      face: 'oblicej',
      legs: 'holinky',
      hand: 'krumpac',
      povlak: 'saze',
      col: { body: '#4d463c', head: '#b98a2c', legs: '#2c2926' },
      seed: 91
    }),
    metrar: C({
      body: 'bunda',
      head: 'kapuce',
      face: 'svarbryle',
      legs: 'boty',
      hand: 'obusek',
      col: { body: '#3d4552', head: '#59616c', skin: '#aaa8a4', legs: '#2b2d33' },
      seed: 92
    }),
    prevoznik: C({
      body: 'kabat',
      head: 'cepice',
      face: 'vousy',
      legs: 'holinky',
      hand: 'veslo',
      col: { body: '#3f5a52', head: '#8a3b2c' },
      seed: 94
    }),
    ostraha: C({
      body: 'uniforma',
      head: 'furazka',
      face: 'oblicej',
      legs: 'boty',
      hand: 'samopal',
      col: { body: '#3b4757', head: '#3b4757', akcent: '#3f7d4c' },
      seed: 95
    }),
    vrtar: C({
      body: 'monterky',
      head: 'hornicka',
      face: 'vousy',
      legs: 'holinky',
      hand: 'hasak',
      povlak: 'saze',
      col: { body: '#b0591f', head: '#a9a59a', akcent: '#4a4f4a' },
      seed: 96
    }),
    lovec: C({ body: 'kozich', head: 'usanka', face: 'vousy', legs: 'valenky', hand: 'puska', col: { head: '#8a4a24' }, seed: 97 }),
    omrzlik: {
      kind: 'najemnik',
      body: 'vatnik',
      head: 'nic',
      face: 'kominek',
      legs: 'valenky',
      rukavice: false,
      povlak: 'jinovatka',
      col: { body: '#5f7688', skin: '#8ea6b4', legs: '#4a5a68' },
      seed: 98
    },
    paserak: C({
      body: 'bunda',
      head: 'nic',
      face: 'bryle',
      legs: 'boty',
      hand: 'obrez',
      col: { body: '#74421f', legs: '#39414e', vlasy: '#17120f' },
      seed: 99
    }),
    kozak: C({
      body: 'cerkeska',
      head: 'papacha',
      face: 'vousy',
      legs: 'boty',
      hand: 'savle',
      col: { body: '#2f3c5c', akcent: '#a8322a' },
      seed: 100
    }),
    stalker: C({ body: 'oblek', head: 'nic', face: 'gp5', legs: 'holinky', hand: 'samopal', pack: true, col: { body: '#5c6a48' }, seed: 101 }),
    partyzan: C({ body: 'maskac', head: 'usanka', face: 'vousy', legs: 'boty', hand: 'sks', seed: 102 }),
    horal: C({
      body: 'cerkeska',
      head: 'papacha',
      face: 'vousy',
      legs: 'boty',
      hand: 'puska',
      col: { body: '#2b2725', head: '#8f8a7c', akcent: '#6b6455' },
      seed: 103
    }),
    jezdec: C({ body: 'chalat', head: 'tubetejka', face: 'oblicej', legs: 'holinky', hand: 'obrez', seed: 104 }),
    basmac: C({ body: 'chalat', head: 'turban', face: 'sala', legs: 'boty', hand: 'puska', col: { body: '#7a5a34' }, seed: 105 }),
    medved: { kind: 'medved', seed: 81 },
    kocka: { kind: 'kocka', seed: 5 },
    jelen: { kind: 'jelen', seed: 7 },
    sef_sever: sef('sef_sever', {
      body: 'uniforma',
      head: 'hornicka',
      face: 'vousy',
      legs: 'holinky',
      hand: 'krumpac',
      fat: 0.4,
      tall: 1.17,
      col: { body: '#26262c', head: '#98927f', akcent: '#c2933a', vlasy: '#a19c90', skin: '#a57f66', legs: '#1d1c1f' },
      seed: 201
    }),
    sef_stred: sef('sef_stred', {
      body: 'monterky',
      head: 'satek',
      face: 'bryle',
      legs: 'boty',
      hand: 'puska',
      female: true,
      fat: 0.9,
      tall: 1.12,
      col: { body: '#3f4a3c', head: '#9a3326', akcent: '#c79a45', skin: '#bf9a82', vlasy: '#8d8478', legs: '#2a2622' },
      seed: 215
    }),
    sef_moskva: sef('sef_moskva', {
      body: 'uniforma',
      head: 'furazka',
      face: 'bryle',
      legs: 'boty',
      hand: 'revolver',
      fat: 0.8,
      tall: 1.13,
      col: { body: '#22335c', head: '#22335c', akcent: '#a8262a', skin: '#b39c8c', legs: '#1b2338' },
      seed: 202
    }),
    sef_povolzi: sef('sef_povolzi', {
      body: 'kabat',
      head: 'furazka',
      face: 'vousy',
      legs: 'holinky',
      hand: 'kotva',
      fat: 0.6,
      tall: 1.2,
      col: { body: '#27405a', head: '#b0ab9c', akcent: '#1d2738', vlasy: '#7d4120' },
      seed: 203
    }),
    sef_ural: sef('sef_ural', {
      body: 'kabat',
      head: 'klobouk',
      face: 'svarbryle',
      legs: 'boty',
      hand: 'zhavice',
      vest: 'plat',
      fat: 0.8,
      tall: 1.2,
      col: { body: '#6d5a45', head: '#4c3b2c', skin: '#a56f52', vlasy: '#4a3a2c' },
      seed: 204
    }),
    sef_zsibir: sef('sef_zsibir', {
      body: 'monterky',
      head: 'nic',
      face: 'obvaz',
      legs: 'boty',
      hand: 'hasak',
      fat: 0.2,
      tall: 1.17,
      povlak: 'zar',
      rukavice: false,
      col: { body: '#2e2521', akcent: '#3a2a22', skin: '#6a3a2a', legs: '#2a2220' },
      seed: 205
    }),
    sef_vsibir: sef('sef_vsibir', {
      body: 'kozich',
      head: 'kapuce',
      face: 'oblicej',
      legs: 'valenky',
      hand: 'puska',
      female: true,
      fat: 0.8,
      tall: 1.24,
      col: { body: '#8a5a34', head: '#5d3f29', vlasy: '#8f887a' },
      seed: 206
    }),
    sef_jakut: sef('sef_jakut', {
      kind: 'najemnik',
      body: 'kozich',
      head: 'nic',
      face: 'static',
      legs: 'valenky',
      povlak: 'jinovatka',
      rukavice: false,
      tall: 1.26,
      col: { body: '#5f8198', skin: '#8fb0c2', legs: '#3f5a6c', vlasy: '#8fa9b8' },
      seed: 207
    }),
    sef_dalny: sef('sef_dalny', {
      body: 'plast',
      head: 'klobouk',
      face: 'oblicej',
      legs: 'boty',
      hand: 'revolver',
      female: true,
      tall: 1.2,
      col: { body: '#7a1d24', head: '#1e1a1d', akcent: '#7a1d24', skin: '#bda08c', vlasy: '#17130f', legs: '#1b181b' },
      seed: 208
    }),
    sef_jih: sef('sef_jih', {
      body: 'cerkeska',
      head: 'papacha',
      face: 'oblicej',
      legs: 'boty',
      hand: 'savle',
      fat: 0.4,
      tall: 1.18,
      col: { body: '#8e2320', head: '#8f8a7e', akcent: '#2a2426', skin: '#a8765a', vlasy: '#1d1714' },
      seed: 209
    }),
    sef_ukraj: sef('sef_ukraj', {
      body: 'oblek',
      head: 'nic',
      face: 'gp5',
      legs: 'holinky',
      hand: 'samopal',
      vest: 'plat',
      fat: 0.8,
      tall: 1.18,
      col: { body: '#a57a24' },
      seed: 210
    }),
    sef_pobalti: sef('sef_pobalti', {
      body: 'kabat',
      head: 'kapuce',
      face: 'oblicej',
      legs: 'boty',
      hand: 'kuse',
      female: true,
      tall: 1.2,
      col: { body: '#4b5540', head: '#a9a698', skin: '#b5a698', vlasy: '#8f7a4c' },
      seed: 211
    }),
    sef_kavkaz: sef('sef_kavkaz', {
      body: 'cerkeska',
      head: 'papacha',
      face: 'vousy',
      legs: 'boty',
      hand: 'puska',
      tall: 1.2,
      col: { body: '#968a6e', head: '#9f9a8d', akcent: '#6a2028', vlasy: '#aaa69b', skin: '#a27358', legs: '#33291f' },
      seed: 212
    }),
    sef_kazach: sef('sef_kazach', {
      body: 'oblek',
      head: 'kukla',
      face: 'oblicej',
      legs: 'boty',
      hand: 'raketnice',
      fat: 0.4,
      tall: 1.16,
      col: { body: '#b8501a', head: '#6b645a', legs: '#a8481a' },
      seed: 213
    }),
    sef_asie: sef('sef_asie', {
      body: 'chalat',
      head: 'turban',
      face: 'vousy',
      legs: 'papuce',
      hand: 'ppsh',
      fat: 1.2,
      tall: 1.12,
      col: { body: '#5c2a70', head: '#b1a88e', akcent: '#d0a03a', skin: '#a5765a', vlasy: '#17110f' },
      seed: 214
    })
  };
}

// ───────────────────────── klidové činnosti: hřeje se, kouří, pracuje, spí
/** Cigareta v levé ruce: filtr míří do dlaně, žhavý konec ven. Uhlík je zvlášť, aby se při potáhnutí rozžhavil. */
export function cigareta(g: SB) {
  g.push()
    .t(-0.026, 0.02, 0.05)
    .rz(-PI / 2);
  g.part(
    LATKY.PL,
    0,
    g => g.cyl(0.0056, 0.0056, 0.02, '#a8702f', { seg: 5, ao: 0 }).at(0, 0.02, 0, g => g.cyl(0.0056, 0.0056, 0.052, '#b5b1a6', { seg: 5, ao: 0 })),
    0
  );
  g.pop();
}
/** Místo uhlíku proti pěsti. */
export const UHLIK: [number, number, number] = [0.049, 0.02, 0.05];
export function uhlik(g: SB) {
  g.part(LATKY.PL, 0, g => g.sph(0.016, '#ff5a14', { seg: 5, e: 5 }), 0);
}
/** Stojí u ohně s nataženýma rukama, přešlapuje a chvílemi si mne dlaně. */
export function hreje(P: Pose, t: number, k: number, c: Ctx) {
  stand(P);
  const a = t * 2.1 + c.sd * 3,
    q = sin(a),
    b = sin(t * 1.7 + c.sd),
    mne = ss(0.62, 0.72, n3(t * 0.19, c.sd * 3, 1)),
    r = 0.03 * sin(t * 15) * mne;
  P[HX] = 0.034 * q;
  P[HRo] = 0.045 * q;
  P[SR] = -0.05 * q;
  P[HY] = -0.024 - 0.008 * cos(a * 2);
  P[SP] = 0.09;
  P[CP] = 0.1 + 0.012 * b;
  P[NP] = 0.1 + 0.09 * n1(t * 0.3, c.sd) + 0.08 * mne;
  P[NW] = clamp(n1(t * 0.23, c.sd + 1) * 1.6, -0.7, 0.7) * 0.6;
  for (const [l, s] of [
    [LR, 1],
    [LL, -1]
  ]) {
    const u = clamp((q * s - 0.3) / 0.7);
    P[l] = 0.115;
    P[l + 1] = ANY + 0.075 * u;
    P[l + 2] = 0.02 + 0.02 * s * sin(c.sd * 9);
    P[l + 3] = 0.3 * u;
    P[l + 5] = 0.2;
  }
  const x = lerp(-0.02 + 0.02 * b, -0.137, mne),
    y = lerp(-0.175, -0.2, mne) + 0.014 * sin(t * 1.3 + c.sd * 2),
    z = lerp(0.485, 0.34, mne);
  set(P, AR, x, y, z + r, 0.25, 0.25, -1.35, 0.85, 0.45);
  set(P, AL, x, y - 0.012 * mne, z - r, 0.25, 0.25, 1.35, 0.85, 0.45);
}
/** Stojí, levá ruka s cigaretou; co pár vteřin potáhne, zakloní hlavu a vyfoukne. */
export function kouri(P: Pose, t: number, k: number, c: Ctx) {
  HUMAN.idle(P, t, k, c);
  const u = ((t + c.sd * 2.3) % 6.8) / 6.8,
    r = ss(0.04, 0.13, u) * ss(0.42, 0.32, u),
    tah = ss(0.14, 0.2, u) * ss(0.33, 0.28, u),
    vyd = ss(0.36, 0.44, u) * ss(0.66, 0.54, u),
    klep = u > 0.74 && u < 0.8 ? sin(((u - 0.74) / 0.06) * PI * 4) : 0;
  P[LG] = 0;
  if (!c.cls) set(P, AR, 0.052, -0.455, 0.055, 0, 0, 0, 0, 1.05);
  set(
    P,
    AL,
    lerp(0.02, -0.142, r),
    lerp(-0.285 + 0.012 * klep, 0.062, r),
    lerp(0.235, 0.152, r),
    lerp(-0.25, -1.02, r),
    lerp(-0.25, 1.5, r),
    lerp(0.3 + 0.25 * klep, 0, r),
    1,
    lerp(0.45, 0.75, r)
  );
  P[NW] *= 1 - 0.85 * r;
  P[NP] = lerp(P[NP], 0.09, r) - 0.24 * vyd;
  P[CP] += 0.03 * tah - 0.05 * vyd;
  c.zar = tah;
}
/** Buší kladívkem do věci před sebou ve výšce pasu, po pár ranách se podívá, co to dělá. */
export function prace(P: Pose, t: number, k: number, c: Ctx) {
  stand(P);
  const T = 0.94,
    n = floor((t + c.sd) / T),
    u = ((t + c.sd) % T) / T,
    pauza = ((n % 6) + 6) % 6 === 5,
    kl = (...v: number[]) =>
      kf(u, [
        [0, v[0]],
        [0.42, v[1]],
        [0.54, v[1]],
        [0.67, v[2]],
        [0.76, v[3]],
        [1, v[0]]
      ]),
    q = (...v: number[]) => (pauza ? v[0] : kl(...v)),
    ob = pauza ? sin(u * PI) : 0;
  set(
    P,
    AR,
    q(-0.05, 0.085, -0.115, -0.11),
    q(-0.27, 0.1, -0.33, -0.305),
    q(0.28, 0.13, 0.35, 0.35),
    q(0.75, -0.7, 1.62, 1.42),
    q(0.12, 0.0, 0.2, 0.2),
    0,
    1,
    0.62
  );
  set(P, AL, -0.075 + 0.03 * ob, -0.395 + 0.015 * sin(t * 9) * ob, 0.33, 0.6, 0.55, 0.9, 0.7, 0.55);
  P[HP] = 0.05;
  P[SP] = 0.13 + q(0, -0.05, 0.05, 0.03);
  P[CP] = 0.13 + q(0, -0.08, 0.07, 0.05) + 0.08 * ob;
  P[CW] = q(0, -0.13, 0.09, 0.07);
  P[HW] = -0.1;
  P[HY] = -0.055 + q(0, 0.012, -0.012, -0.008);
  P[HZ] = -0.03;
  P[NP] = 0.24 + 0.1 * ob;
  P[NW] = 0.08 * sin(t * 0.7) + 0.2 * ob * sin(c.sd + n);
  set(P, LR, 0.12, ANY, -0.09, 0, 0.35, 0.2);
  set(P, LL, 0.13, ANY, 0.13, 0, 0.12, 0.18);
}
/** Má na zádech něco, na čem se nedá ležet. */
export const naZadech = (l: Look) => (!!l.pack && l.pack !== 'avoska') || l.znak === 'sef_ukraj' || l.znak === 'sef_kazach';
/** Leží na zádech, střed těla je v místě postavy a hlava míří dozadu. S batohem se o něj opírá. */
export function spi(P: Pose, t: number, k: number, c: Ctx) {
  stand(P);
  const d = sin(t * 1.35 + c.sd),
    s = floor(c.sd * 53) % 2 ? 1 : -1,
    B = naZadech(c.l) ? (c.l.pack === 'krosna' ? 1.15 : 1) : 0,
    otoc = 0.35 + 0.25 * n1(t * 0.05, c.sd);
  P[NS] = 0;
  P[RP] = -1.545;
  P[RY] = (c.l.vest ? 0.185 : 0.165) + 0.02 * B;
  P[RZ] = 0.86;
  P[HY] = -0.012;
  P[SP] = 0.02 + 0.34 * B;
  P[CP] = 0.012 + 0.3 * B + 0.022 * d;
  P[NP] = 0.12 - 0.1 * B;
  P[NW] = s * otoc;
  P[NR] = s * 0.06;
  P[HRo] = s * 0.03;
  // jedna ruka na břiše se zvedá s dechem, druhá podél těla
  const na = s > 0 ? AR : AL,
    po = s > 0 ? AL : AR;
  set(P, na, -0.06, -0.33 - 0.05 * B, 0.175 + 0.012 * d, 0, 0, 0, 0, 0.95);
  set(P, po, 0.15, -0.47, -0.035 + 0.1 * B, 0, 0, 0, 0, 0.7);
  const l1 = s > 0 ? LL : LR,
    l2 = s > 0 ? LR : LL;
  set(P, l1, 0.13, ANY + 0.03, -0.045, 0.42, 0.6, 0.3);
  set(P, l2, 0.15, ANY + 0.2, -0.06, 0.2, 0.45, 0.35);
}

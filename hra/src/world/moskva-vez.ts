// POZOR, PROZRAZUJE: Moskva. Sedm věží: jak vypadají zvenku a jak jsou uvnitř rozdělená jejich patra.
// Věž stojí na políčku 26×16, podnož a křídla jsou jen model přes zabrané místo. Hvězdy tu žádné nejsou, nahoře je maják.
import { GB } from '../render/geo';
import { rng, Rng } from '../core/rng';
import type { Bld, Skorapka } from './panelak';
import type { RT, Tpl } from './plan';
import type { Zar } from './zarizeni';
import { CTVRTI_M, Patro, SCHODY2 } from '../data/moskva';
const PI = Math.PI;
export const VEZ_L = 26,
  VEZ_D = 16,
  VEZ_P = 10,
  /** kolik metrů má věž zvenku */ VEZ_H = 95;
/** Co všechno zabírá i s podnoží: od rohu domu. */
export const VEZ_KOLEM = { x0: -12, z0: -10, x1: 38, z1: 16 };

// ═════════════ zvenku ═════════════
interface Tvar {
  /** kámen, římsy, střechy, kov na špici */ k: string;
  k2: string;
  st: string;
  kov: string;
  /** podnož: šířka, výška, hloubka */ pod: [number, number, number];
  /** křídla: šířka, výška, hloubka, jak daleko od osy; nic = bez křídel */ kr?: [number, number, number, number];
  /** stupně hlavní věže odspoda: šířka, horní hrana, hloubka */ s: [number, number, number][];
  /** žebra mezi okny */ zebra: number;
  /** kreslí korunu: g je na ose věže ve výšce y */ kor: (g: GB, y: number) => void;
  /** co má navíc dole a na stupních */ navic?: (g: GB, r: Rng) => void;
}
const vizka = (g: GB, x: number, y: number, z: number, w: number, h: number, c: string, st: string) =>
  g.at(x, y, z, g => {
    g.box(w, h, w, c, { j: 0.05 });
    g.at(0, h, 0, g => g.box(w + 0.35, 0.25, w + 0.35, st, { j: 0.04 }));
    g.at(0, h + 0.25, 0, g => g.cyl(0.05, w * 0.48, h * 1.35, st, { seg: 4 }));
  });
/** Spodek lucerny s majákem: všude stejný ochoz, ať je poznat, že nahoře něco bývalo. */
const ochoz = (g: GB, R: number, c: string, kov: string) => {
  g.cyl(R + 0.5, R + 0.2, 0.5, c, { seg: 12 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    g.at(Math.cos(a) * (R + 0.25), 0.5, Math.sin(a) * (R + 0.25), g => g.box(0.12, 1.1, 0.12, kov, { j: 0.02 }));
  }
  // madlo zábradlí: prstenec, zblízka je skrz něj vidět na ochoz
  g.at(0, 1.55, 0, g =>
    g.lathe(
      [
        [R + 0.16, 0],
        [R + 0.36, 0],
        [R + 0.36, 0.1],
        [R + 0.16, 0.1],
        [R + 0.16, 0]
      ],
      kov,
      { seg: 12 },
      false
    )
  );
};
/** Velké sklo majáku: prstence čočky, mřížka a stříška. */
const lampa = (g: GB, R: number, kov: string, on = false) => {
  const sklo = on ? '#ffdf9a' : '#26323a',
    cocka = on ? '#fff0c4' : '#4d6670';
  g.cyl(R, R, 2.6, sklo, { seg: 12, e: on ? 1.5 : -0.9, j: on ? 0 : 0.12 });
  for (let i = 0; i < 7; i++)
    g.at(0, 0.24 + i * 0.31, 0, g => g.cyl(R + 0.01, R + 0.05, 0.2, cocka, { seg: 12, e: on ? 1.9 : -0.6, j: on ? 0 : 0.1 }));
  for (let i = 0; i < 6; i++)
    g.at(Math.cos((i / 6) * PI * 2) * (R + 0.05), 0, Math.sin((i / 6) * PI * 2) * (R + 0.05), g => g.cyl(0.05, 0.05, 2.7, kov, { seg: 5 }));
  for (const y of [0, 1.3, 2.6]) g.at(0, y, 0, g => g.cyl(R + 0.08, R + 0.08, 0.14, kov, { seg: 12 }));
  g.at(0, 2.74, 0, g => g.cyl(0.25, R + 0.3, 1.5, kov, { seg: 12 }));
};
/** Lucerna na vršku věže: [ochoz, sklo, kámen, kov, výška špice, šířka špice u paty, co je na špici]. */
const LUCERNY: [number, number, string, string, number, number, ((g: GB, kov: string) => void)?][] = [
  [2.4, 1.7, '#b9a689', '#a98a4c', 9.6, 0.3],
  [2.1, 1.55, '#c6c7c0', '#8d979e', 11.5, 0.22],
  [3.3, 2.3, '#7f9c8c', '#3d5f54', 5, 0.4],
  [2.4, 1.8, '#9aa0a2', '#5a6268', 9, 0.2, (g, kov) => [2.5, 4.4, 6.2].forEach(h => g.at(0, h, 0, g => g.box(2.6 - h * 0.28, 0.08, 0.08, kov)))],
  [2.3, 1.7, '#d2b98c', '#c49a45', 7, 0.25, (g, kov) => g.at(0, 2, 0, g => g.sph(0.62, kov, { seg: 8 }))],
  [2, 1.6, '#c2bba0', '#7a9a6a', 8, 0.25],
  [2, 1.5, '#9a93a4', '#b9975a', 11.5, 0.24]
];
/** Jedna a tatáž lucerna stojí na věži při pohledu z města i na střeše, kde u ní hráč stojí. */
export const lucerna = (g: GB, c: number, on = false) => {
  const [R, l, kamen, kov, h, w, navic] = LUCERNY[c];
  ochoz(g, R, kamen, kov);
  g.at(0, 0.5, 0, g => lampa(g, l, kov, on));
  g.at(0, 4.7, 0, g => {
    g.cyl(0.04, w, h, kov, { seg: 6 });
    navic?.(g, kov);
  });
};
/** Sklo lucerny: poloměr a výška. Svítí jím stejně velký válec, ať hráč kouká z ulice, nebo stojí vedle. */
export const skloLucerny = (c: number): [number, number] => [LUCERNY[c][1] + 0.1, 2.6];
/** Jak daleko od osy sahá ochoz lucerny. */
export const lucernaR = (c: number) => LUCERNY[c][0] + 0.5;
const TVARY: Tvar[] = [
  {
    // Tři nádraží: cihla, hodiny na čtyři strany a jehlan
    k: '#8f6a50',
    k2: '#b9a689',
    st: '#5a4a40',
    kov: '#a98a4c',
    pod: [50, 11, 26],
    kr: [10, 24, 17, 19],
    s: [
      [26, 36, 16],
      [19, 50, 13],
      [12.5, 63, 11]
    ],
    zebra: 2.6,
    kor(g, y) {
      g.at(0, y, 0, g => {
        g.box(10.5, 10, 10.5, '#8f6a50', { j: 0.05, ao: 0.2 });
        g.at(0, 9.4, 0, g => g.box(11.6, 1, 11.6, '#b9a689', { j: 0.04 }));
        for (const a of [0, PI / 2])
          g.at(
            0,
            4.9,
            0,
            g => {
              const z = 5.32;
              for (let i = 0; i < 24; i++) {
                const p = (i / 24) * PI * 2,
                  q = ((i + 1) / 24) * PI * 2;
                g.tri([0, 0, z], [Math.cos(p) * 3.7, Math.sin(p) * 3.7, z], [Math.cos(q) * 3.7, Math.sin(q) * 3.7, z], '#d9d2bd', { j: 0.03 });
                g.quad(
                  [Math.cos(p) * 3.7, Math.sin(p) * 3.7, z],
                  [Math.cos(p) * 4.1, Math.sin(p) * 4.1, z + 0.16],
                  [Math.cos(q) * 4.1, Math.sin(q) * 4.1, z + 0.16],
                  [Math.cos(q) * 3.7, Math.sin(q) * 3.7, z],
                  '#4a3a30'
                );
              }
              for (let i = 0; i < 12; i++) {
                const p = (i / 12) * PI * 2;
                g.at(Math.cos(p) * 3.1, Math.sin(p) * 3.1 - 0.25, z + 0.02, g => g.box(i % 3 ? 0.16 : 0.34, 0.5, 0.05, '#2a221c'));
              }
              // stojí na dvou minutách po třetí, hodiny si je hráč srovná uvnitř
              g.quad([-0.12, 0, z + 0.08], [0.12, 0, z + 0.08], [0.45, 2.9, z + 0.08], [0.2, 2.95, z + 0.08], '#1c1713');
              g.quad([0, -0.14, z + 0.08], [2, -0.12, z + 0.08], [2, 0.12, z + 0.08], [0, 0.14, z + 0.08], '#1c1713');
            },
            a
          );
        for (const a of [-1, 1]) for (const b of [-1, 1]) vizka(g, a * 4.9, 10.4, b * 4.9, 1.1, 1.5, '#b9a689', '#5a4a40');
        g.at(0, 10.4, 0, g => {
          g.cyl(2.5, 6.4, 6.6, '#5a4a40', { seg: 4 });
          g.at(0, 6.6, 0, g => {
            lucerna(g, 0);
          });
        });
      });
    }
  },
  {
    // Archiv: hladké bílé desky, úzká okna, nahoře rotunda se sloupy
    k: '#a9aba6',
    k2: '#c6c7c0',
    st: '#5f666c',
    kov: '#8d979e',
    pod: [50, 9, 26],
    kr: [9, 33, 14, 18.5],
    s: [
      [26, 44, 16],
      [18, 57, 13],
      [13, 67, 11]
    ],
    zebra: 1.75,
    kor(g, y) {
      g.at(0, y, 0, g => {
        g.cyl(5.4, 5.8, 1.4, '#c6c7c0', { seg: 16 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2;
          g.at(Math.cos(a) * 4.7, 1.4, Math.sin(a) * 4.7, g => g.cyl(0.34, 0.4, 6, '#c6c7c0', { seg: 7 }));
        }
        g.at(0, 1.4, 0, g => g.cyl(3.3, 3.3, 6, '#7f858a', { seg: 14 }));
        g.at(0, 7.4, 0, g => g.cyl(5.6, 5.4, 1.1, '#c6c7c0', { seg: 16 }));
        g.at(0, 8.5, 0, g => g.cyl(2.6, 5, 3, '#5f666c', { seg: 16 }));
        g.at(0, 11.5, 0, g => {
          lucerna(g, 1);
        });
      });
    }
  },
  {
    // Zátopa: měděná zeleň a nahoře opravdový maják s pruhy
    k: '#9a937c',
    k2: '#7f9c8c',
    st: '#4f7a6a',
    kov: '#4f7a6a',
    pod: [50, 12, 26],
    kr: [12, 28, 18, 19],
    s: [
      [26, 39, 16],
      [18, 52, 13],
      [11.5, 61, 10.5]
    ],
    zebra: 2.3,
    kor(g, y) {
      g.at(0, y, 0, g => {
        for (let i = 0; i < 6; i++)
          g.at(0, i * 2.4, 0, g => g.cyl(4.1 - i * 0.24, 4.34 - i * 0.24, 2.4, i % 2 ? '#c9c4b2' : '#4f7a6a', { seg: 14, j: 0.06 }));
        g.at(0, 14.4, 0, g => {
          lucerna(g, 2);
        });
      });
    },
    navic(g) {
      // čára, kam sahala voda, a řasy pod ní
      for (const [w, d] of [
        [50.3, 26.3],
        [26.2, 16.2]
      ])
        g.at(0, 0, d < 20 ? 0 : -5, g => g.box(w, 2.4, d, '#3a4a40', { j: 0.12, ao: 0.4 }));
    }
  },
  {
    // Bílá třída: vápenec, holé stěny a na stožáru talíře světlometů
    k: '#b7b9b6',
    k2: '#9aa0a2',
    st: '#6b7276',
    kov: '#5a6268',
    pod: [50, 13, 26],
    kr: [13, 30, 18, 18.5],
    s: [
      [26, 47, 16],
      [16, 60, 13],
      [10, 68, 10]
    ],
    zebra: 2.9,
    kor(g, y) {
      g.at(0, y, 0, g => {
        g.box(8, 3, 8, '#9aa0a2', { j: 0.04 });
        g.at(0, 3, 0, g => g.box(11, 0.5, 11, '#6b7276'));
        for (const [a, b] of [
          [1, 1],
          [1, -1],
          [-1, 1]
        ])
          g.at(a * 4.4, 3.5, b * 4.4, g => {
            g.cyl(0.18, 0.28, 1.4, '#5a6268', { seg: 6 });
            g.at(0, 1.5, 0, g => {
              g.push().ry(PI / 4);
              g.at(0, 0, 0, g => g.cyl(1.05, 1.05, 0.5, '#444c52', { seg: 10 }));
              g.pop();
            });
          });
        g.at(0, 3.5, 0, g => {
          for (const [a, b] of [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1]
          ])
            g.tube(
              [
                [a * 2.6, 0, b * 2.6],
                [a * 1.7, 7, b * 1.7]
              ],
              0.22,
              '#5a6268'
            );
          g.at(0, 7, 0, g => {
            lucerna(g, 3);
          });
        });
      });
    }
  },
  {
    // Tržiště: okrový hotel s nápisem přes půl fasády a cibulí
    k: '#b08a5c',
    k2: '#d2b98c',
    st: '#7a2f28',
    kov: '#c49a45',
    pod: [50, 12, 26],
    kr: [11, 26, 17, 19],
    s: [
      [26, 41, 16],
      [18.5, 54, 14],
      [11.5, 64, 11]
    ],
    zebra: 2.3,
    kor(g, y) {
      g.at(0, y, 0, g => {
        g.cyl(4.4, 5, 5.4, '#d2b98c', { seg: 8 });
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 8) * PI * 2;
          g.at(Math.cos(a) * 4.5, 0.6, Math.sin(a) * 4.5, g => g.cyl(0.3, 0.3, 4.2, '#b08a5c', { seg: 6 }));
        }
        g.at(0, 5.4, 0, g => {
          g.lathe(
            [
              [4.9, 0],
              [5.2, 1.6],
              [4.3, 3.6],
              [2.6, 5.4]
            ],
            '#7a2f28',
            { seg: 14, j: 0.07 }
          );
          g.at(0, 5.3, 0, g => {
            lucerna(g, 4);
          });
        });
      });
    }
  },
  {
    // Zahrady: nejširší, na stupních skleníky a nahoře skleněná báň
    k: '#a39a80',
    k2: '#c2bba0',
    st: '#5f7a52',
    kov: '#7a9a6a',
    pod: [50, 10, 26],
    kr: [13, 22, 20, 18.5],
    s: [
      [26, 34, 16],
      [21, 47, 14.5],
      [14, 60, 12]
    ],
    zebra: 2.3,
    kor(g, y) {
      g.at(0, y, 0, g => {
        g.cyl(5.4, 5.8, 2.4, '#c2bba0', { seg: 14 });
        g.at(0, 2.4, 0, g => {
          g.lathe(
            [
              [5.2, 0],
              [5, 2.4],
              [4.1, 4.6],
              [2.4, 6.4]
            ],
            '#5f8a7a',
            { seg: 14, e: -0.7, j: 0.16 }
          );
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2,
              q = (r: number, h: number): [number, number, number] => [Math.cos(a) * r, h, Math.sin(a) * r];
            g.tube([q(5.25, 0), q(5.05, 2.4), q(4.15, 4.6), q(2.45, 6.4)], 0.09, '#d8dccb', { seg: 4 });
          }
          g.at(0, 6.4, 0, g => {
            lucerna(g, 5);
          });
        });
      });
    },
    navic(g, r) {
      // na každém stupni zarostlá terasa
      for (const [w, y, d, n] of [
        [48, 10, 24, 22],
        [24, 34, 15, 11],
        [19, 47, 13, 8]
      ])
        for (let i = 0; i < n; i++) {
          const s = i % 3 === 0,
            x = s ? w / 2 - 0.6 : r.f(-w / 2, w / 2),
            z = (s ? r.f(-d / 2, d / 2) : d / 2 - 0.6) - (w > 40 ? 5 : 0);
          g.at(x, y + 0.8, z, g => {
            g.sph(r.f(0.7, 1.5), r.pick(['#5f7a3f', '#6d8a45', '#4c6a3a', '#8a9a4a']), { seg: 6, j: 0.2 });
            if (r.ch(0.4))
              g.at(0, 0, 0.7, g =>
                g.tube(
                  [
                    [0, 0, 0],
                    [0.2, -1.6, 0.25],
                    [0, -r.f(3, 6), 0.3]
                  ],
                  0.16,
                  '#5a7340',
                  { seg: 4 }
                )
              );
          });
        }
    }
  },
  {
    // Divadlo: tmavé stupňovité štíty a u špice zavěšené lešení s kulisami
    k: '#6f6a78',
    k2: '#9a93a4',
    st: '#2f2a48',
    kov: '#b9975a',
    pod: [50, 12, 26],
    kr: [10, 29, 16, 19],
    s: [
      [26, 42, 16],
      [18, 55, 12],
      [10.5, 65, 9]
    ],
    zebra: 2.05,
    kor(g, y) {
      g.at(0, y, 0, g => {
        g.box(9, 4, 7.6, '#9a93a4', { j: 0.05 });
        for (let i = 0; i < 4; i++) g.at(0, 4 + i * 1.5, 0, g => g.box(8.6 - i * 1.7, 1.5, 7 - i * 1.4, i % 2 ? '#2f2a48' : '#3d3760', { j: 0.05 }));
        g.at(0, 10, 0, g => {
          lucerna(g, 6);
        });
      });
    },
    navic(g) {
      // opona přes podnož
      for (let i = 0; i < 17; i++) g.at(-6.8 + i * 0.85, 4.2, 8.35, g => g.cyl(0.42, 0.5, 6.6, i % 2 ? '#7a2430' : '#8f2c38', { seg: 6, j: 0.06 }));
      g.at(0, 10.8, 8.4, g => g.box(15.4, 0.9, 1.1, '#b9975a', { j: 0.05 }));
    }
  }
];
export type Okno3 = [x: number, y: number, z: number, w: number, h: number, bok: 0 | 1];
/** Okna, která po rozsvícení majáku ožijí. Počítají se spolu se stěnami, ať sedí přesně na skla. */
export const oknaVeze = (c: number, seed: number): Okno3[] => {
  const o: Okno3[] = [];
  veze(new GB(seed), c, rng(seed), o);
  return o;
};
/** Kde má věž lampu: posun od rohu domu a výška. */
export const lampaVeze = (c: number): [number, number, number] => {
  const y = TVARY[c].s[2][1],
    k = [10.4 + 6.6, 11.5, 14.4, 10.5, 10.7, 8.8, 10][c];
  return [VEZ_L / 2, y + k + 1.8, VEZ_D / 2];
};
/** Celá věž; počátek je levý zadní roh políčka 26×16. */
function veze(g: GB, c: number, r: Rng, okna?: Okno3[], /** jen ozdoby zadních stran, které jsou vidět, když se věž obchází */ zezadu = false) {
  const V = TVARY[c],
    SK = '#1a232c',
    CX = VEZ_L / 2,
    CZ = VEZ_D / 2;
  // jen strany, které kamera vidí: čelo a pravý bok
  const telo = (dx: number, dz: number, w: number, y0: number, h: number, d: number, rada0 = 0) => {
    const x0 = CX + dx,
      z0 = CZ + dz,
      Y = h - y0;
    g.at(x0, y0, z0, g => {
      if (!zezadu) {
        g.box(w, Y, d, V.k, { j: 0.04, ao: y0 ? 0.12 : 0.3, top: '#5f5a50' });
        g.at(0, Y - 0.8, 0, g => g.box(w + 0.9, 0.9, d + 0.9, V.k2, { j: 0.04 }));
        g.at(0, Y + 0.1, 0, g => g.box(w - 0.9, 0.7, d - 0.9, V.k2, { j: 0.04, top: '#6d675a' }));
      }
      for (const bok of (zezadu ? [2, 3] : [0, 1]) as (0 | 1)[]) {
        const L = bok & 1 ? d : w,
          D = bok & 1 ? w : d,
          n = Math.max(1, Math.floor((L - 0.8) / V.zebra)),
          s = (L - 0.6) / n;
        g.at(
          0,
          0,
          0,
          g => {
            for (let i = 0; i <= n; i++) g.at(-L / 2 + 0.3 + i * s, 0, D / 2, g => g.box(0.46, Y - 0.9, 0.4, V.k2, { j: 0.05, ao: 0.2 }));
            for (let i = 0; i < n; i++)
              for (let y = 1.4 + rada0; y < Y - 2.6; y += 2.8) {
                const x = -L / 2 + 0.3 + (i + 0.5) * s,
                  z = D / 2 + 0.03,
                  a = Math.min(0.62, s * 0.29);
                g.quad([x - a, y, z], [x + a, y, z], [x + a, y + 1.65, z], [x - a, y + 1.65, z], SK, { e: -0.8, j: 0.25 });
                g.quad(
                  [x - a - 0.08, y - 0.14, z + 0.05],
                  [x + a + 0.08, y - 0.14, z + 0.05],
                  [x + a + 0.08, y, z + 0.05],
                  [x - a - 0.08, y, z + 0.05],
                  V.k2
                );
                okna?.push(
                  bok ? [x0 + D / 2 + 0.06, y0 + y + 0.82, z0 - x, a * 2, 1.65, 1] : [x0 + x, y0 + y + 0.82, z0 + D / 2 + 0.06, a * 2, 1.65, 0]
                );
              }
          },
          (bok * PI) / 2
        );
      }
    });
  };
  const [pw, ph, pd] = V.pod;
  telo(0, (VEZ_D - pd) / 2, pw, 0, ph, pd, 0.6);
  if (zezadu) {
    if (V.kr) for (const a of [-1, 1]) telo(a * V.kr[3], -2, V.kr[0], 0, V.kr[1], V.kr[2]);
    let y = 0;
    for (const [w, h, d] of V.s) (telo(0, 0, w, y, h, d), (y = h));
    return;
  }
  // vížky a atika na rozích podnože
  for (const a of [-1, 1])
    for (const b of [-1, 1]) vizka(g, CX + (a * (pw - 2)) / 2, ph, CZ + (VEZ_D - pd) / 2 + (b * (pd - 2)) / 2, 1.5, 2, V.k2, V.st);
  if (V.kr)
    for (const a of [-1, 1]) {
      const [w, h, d, o] = V.kr;
      telo(a * o, -2, w, 0, h, d);
      for (const p of [-1, 1])
        for (const q of [-1, 1]) vizka(g, CX + a * o + (p * (w - 1.6)) / 2, h, CZ - 2 + (q * (d - 1.6)) / 2, 1.2, 1.9, V.k2, V.st);
    }
  let y = 0;
  V.s.forEach(([w, h, d], i) => {
    telo(0, 0, w, y, h, d);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) vizka(g, CX + (a * (w - 1.5)) / 2, h, CZ + (b * (d - 1.5)) / 2, 1.3 - i * 0.15, 2.4 - i * 0.3, V.k2, V.st);
    y = h;
  });
  g.at(CX, 0, CZ, g => {
    V.kor(g, y);
    V.navic?.(g, r);
  });
  // hlavní vchod: schody, sloupy, římsa a dvojí dveře
  g.at(CX, 0, VEZ_D, g => {
    for (let i = 0; i < 3; i++) g.at(0, i * 0.16, 1.1 - i * 0.42, g => g.box(9 - i * 0.5, 0.17, 2.2 - i * 0.84, '#8d887a', { j: 0.05 }));
    for (const x of [-4.2, -2.3, 2.3, 4.2]) {
      g.at(x, 0, 0.9, g => g.cyl(0.36, 0.44, 6.4, V.k2, { seg: 9 }));
      g.at(x, 6.4, 0.9, g => g.box(1, 0.35, 1, V.k2));
    }
    g.at(0, 6.75, 0.55, g => g.box(10.4, 1.1, 2, V.k2, { j: 0.04 }));
    g.quad([-1.5, 0.4, 0.06], [1.5, 0.4, 0.06], [1.5, 5.6, 0.06], [-1.5, 5.6, 0.06], '#14181b', { e: -0.6 });
    for (const x of [-0.75, 0.75]) g.at(x, 0.45, 0.1, g => g.box(1.3, 3.4, 0.1, V.st, { j: 0.06 }));
    for (const x of [-3.2, 3.2]) g.at(x, 3.4, 0.35, g => g.box(0.4, 0.9, 0.4, V.kov));
  });
}
/** Skořápka pro město: okna majáku dokresluje obraz ulice, tady jsou jen skla. */
export function skorapkaVeze(b: Bld): Skorapka {
  const g = new GB(b.seed);
  veze(g, b.vez || 0, rng(b.seed));
  return { g, wins: [], doors: [{ sec: 0, u: VEZ_L / 2 }] };
}
/** Okna a pilastry na stranách, které shora vidět nejsou. */
export function zadVeze(b: Bld): GB {
  const g = new GB(b.seed + 1);
  veze(g, b.vez || 0, rng(b.seed), undefined, true);
  return g;
}
/** Celá věž pro pohled z jiné věže. `okna` dostane každé okno od levého zadního rohu. */
export const modelVeze = (g: GB, c: number, r: Rng, okna: Okno3[]) => veze(g, c, r, okna);
/** Zdi vlastní věže pod podlahou patra: osa v nule, podlaha ve výšce 0, dolů `H` metrů. Jen strany, které kamera vidí. */
export function plastVeze(g: GB, c: number, H: number, okna: Okno3[]) {
  const V = TVARY[c],
    SK = '#1a232c',
    pat = 2.8,
    n = Math.ceil(H / pat);
  for (const bok of [0, 1] as const) {
    const L = (bok ? VEZ_D : VEZ_L) + 0.56,
      D = (bok ? VEZ_L : VEZ_D) / 2 + 0.28,
      k = Math.max(1, Math.floor((L - 0.8) / V.zebra)),
      s = (L - 0.6) / k,
      a = Math.min(0.62, s * 0.29);
    g.at(
      0,
      0,
      0,
      g => {
        g.quad([-L / 2, -H, D], [L / 2, -H, D], [L / 2, -0.02, D], [-L / 2, -0.02, D], V.k, { j: 0 });
        // uvnitř je tma: dírou v podlaze a schodištěm není vidět skrz dům
        g.quad([-L / 2, -H, -D + 0.28], [L / 2, -H, -D + 0.28], [L / 2, -0.01, -D + 0.28], [-L / 2, -0.01, -D + 0.28], '#050608', { j: 0 });
        // římsa pod nohama a slabší po pěti patrech
        g.at(0, -0.72, D + 0.1, g => g.box(L + (bok ? 0 : 1.1), 0.7, 1.1, V.k2, { j: 0.03, ao: 0.35 }));
        g.at(0, -1.05, D + 0.05, g => g.box(L + (bok ? 0 : 0.6), 0.33, 0.6, V.k2, { j: 0.03, ao: 0.35 }));
        for (let y = 5; y < n; y += 5) g.at(0, -y * pat - 0.3, D, g => g.box(L + 0.5, 0.42, 0.7, V.k2, { j: 0.03 }));
        for (let i = 0; i <= k; i++) g.at(-L / 2 + 0.3 + i * s, -H, D, g => g.box(0.46, H - 1, 0.44, V.k2, { j: 0.05, ao: 0 }));
        for (let i = 0; i < k; i++)
          for (let f = 0; f < n; f++) {
            const x = -L / 2 + 0.3 + (i + 0.5) * s,
              y = -f * pat - 2.95,
              z = D + 0.03;
            if (y < -H) continue;
            g.quad([x - a, y, z], [x + a, y, z], [x + a, y + 1.65, z], [x - a, y + 1.65, z], SK, { e: -0.8, j: 0.25 });
            g.quad([x - 0.04, y, z + 0.02], [x + 0.04, y, z + 0.02], [x + 0.04, y + 1.65, z + 0.02], [x - 0.04, y + 1.65, z + 0.02], V.k2);
            g.at(x, y - 0.16, z, g => g.box(a * 2 + 0.24, 0.16, 0.26, V.k2, { j: 0.04 }));
            okna.push(bok ? [D + 0.07, y + 0.82, -x, a * 2, 1.65, 1] : [x, y + 0.82, D + 0.07, a * 2, 1.65, 0]);
          }
      },
      bok ? PI / 2 : 0
    );
  }
}
/** Hrubý obrys věže do dálky: osa v nule, vrací plochy [barva, x0, x1, y0, y1, z0, z1]. */
export function obrysVeze(c: number): [string, number, number, number, number][] {
  const V = TVARY[c],
    o: [string, number, number, number, number][] = [[V.k, V.pod[0], V.pod[2], 0, V.pod[1]]];
  let y = 0;
  for (const [w, h, d] of V.s) {
    o.push([V.k, w, d, y, h]);
    y = h;
  }
  if (V.kr) o.push([V.k2, V.kr[0], V.kr[2], 0, V.kr[1]]);
  o.push([V.st, 7, 7, y, y + 10], [V.k2, 3.4, 3.4, y + 10, y + 15], [V.kov, 0.7, 0.7, y + 15, VEZ_H]);
  return o;
}

// ═════════════ patra ═════════════
type Obd = [ch: string, x0: number, z0: number, x1: number, z1: number];
interface Pudorys {
  o: Obd[];
  m: Record<string, RT>;
  d: string;
  v?: string;
}
const S0: Obd = ['0', 0, 0, 4, 6],
  S1: Obd = ['1', 22, 0, 26, 6];
/** Podlaží jednotlivých překážek. M je hlavní prostor; schody nahoru jsou vždycky na opačné straně, než kudy se přišlo. */
const PUDORYS: Record<Patro, Pudorys> = {
  hala: { o: [S1, ['S', 0, 0, 7, 5], ['V', 0, 10, 5, 16]], m: { M: 'v_hala', S: 'v_sklad', V: 'v_pokoj' }, d: 'M! M1 MS MV' },
  straz: {
    o: [S0, S1, ['H', 0, 6, 4, 11], ['G', 22, 6, 26, 11], ['S', 0, 11, 26, 16]],
    m: { M: 'v_sal', H: 'v_sal', G: 'v_sal', S: 'v_tma' },
    d: '0H HM MG G1 HS SG'
  },
  para: {
    o: [S0, S1, ['A', 4, 0, 12, 6], ['B', 14, 0, 22, 6], ['K', 12, 0, 14, 6], ['C', 0, 13, 13, 16], ['D', 13, 13, 26, 16]],
    m: { M: 'v_stroj', A: 'v_sklad', B: 'v_sklad', K: 'v_stroj', C: 'v_sklad', D: 'v_sklad' },
    d: '0M M1 MA MB MC MD',
    v: 'KM'
  },
  tma: {
    o: [S0, S1, ['A', 4, 0, 12, 6], ['B', 12, 0, 22, 6], ['H', 0, 6, 26, 9], ['C', 0, 9, 8, 16], ['D', 8, 9, 17, 16], ['E', 17, 9, 26, 16]],
    m: { H: 'v_tma', A: 'v_tma', B: 'v_tma', C: 'v_tma', D: 'v_tma', E: 'v_tma' },
    d: '0H 1H HA HB HC HD HE'
  },
  dira: {
    o: [S0, S1, ['D', 9, 0, 17, 16], ['P', 17, 6, 26, 16], ['P', 17, 0, 22, 6]],
    m: { M: 'v_sal', P: 'v_sal', D: 'v_dira' },
    d: '0M P1',
    v: 'MD DP'
  },
  hodiny: { o: [S0, S1, ['K', 0, 11, 7, 16], ['L', 19, 11, 26, 16]], m: { M: 'v_stroj', K: 'v_pokoj', L: 'v_sklad' }, d: '0M M1 MK ML' },
  dveschody: {
    o: [
      ['0', 11, 0, 15, 6],
      ['1', 0, 0, 4, 6],
      ['2', 22, 0, 26, 6]
    ],
    m: { M: 'v_sal' },
    d: '0M M1 M2'
  },
  byt: {
    o: [S0, S1, ['K', 4, 0, 12, 6], ['L', 12, 0, 22, 6], ['H', 0, 6, 26, 9], ['B', 0, 9, 9, 16], ['D', 9, 9, 17, 16], ['T', 17, 9, 26, 16]],
    m: { K: 'kuchyn', L: 'obyvak', H: 'v_sal', B: 'loznice', D: 'detsky', T: 'loznice' },
    d: '0H 1H HK HL HB HD HT'
  },
  kartoteka: { o: [S0, S1, ['K', 0, 11, 6, 16], ['L', 20, 11, 26, 16]], m: { M: 'v_sal', K: 'v_pokoj', L: 'v_sklad' }, d: '0M M1 MK ML' },
  ticho: { o: [S0, S1, ['H', 0, 6, 4, 16], ['G', 22, 6, 26, 16]], m: { M: 'v_sal', H: 'v_sal', G: 'v_sal' }, d: '0H HM MG G1' },
  zamek: {
    o: [S0, S1, ['A', 0, 11, 9, 16], ['B', 9, 11, 18, 16], ['C', 18, 11, 26, 16]],
    m: { M: 'v_sal', A: 'v_pokoj', B: 'v_sklad', C: 'v_pokoj' },
    d: '0M M1 MA MB MC'
  },
  clovek: {
    o: [S0, S1, ['H', 0, 6, 26, 9], ['A', 0, 9, 7, 16], ['P', 7, 9, 19, 16], ['B', 19, 9, 26, 16], ['K', 4, 0, 13, 6], ['L', 13, 0, 22, 6]],
    m: { H: 'v_sal', P: 'v_pokoj', A: 'v_sklad', B: 'v_sklad', K: 'v_sklad', L: 'v_pokoj' },
    d: '0H 1H HP HA HB HK HL'
  },
  vitr: {
    o: [S0, S1, ['H', 0, 6, 4, 16], ['G', 22, 6, 26, 16], ['A', 4, 9, 13, 16], ['B', 13, 9, 22, 16]],
    m: { M: 'v_sal', H: 'v_sal', G: 'v_sal', A: 'v_sklad', B: 'v_sklad' },
    d: '0H HM MG G1 HA GB'
  },
  voda: { o: [S0, S1, ['A', 4, 0, 12, 4], ['B', 14, 0, 22, 4]], m: { M: 'v_voda', A: 'v_sklad', B: 'v_sklad' }, d: '0M M1 MA MB' },
  vytah: {
    o: [S0, S1, ['V', 10, 0, 16, 5], ['A', 0, 11, 8, 16], ['B', 18, 11, 26, 16]],
    m: { M: 'v_stroj', V: 'v_dira', A: 'v_sklad', B: 'v_pokoj' },
    d: '0M M1 MA MB',
    v: 'VM'
  },
  svetlomet: { o: [S0, S1, ['A', 4, 0, 13, 5], ['B', 13, 0, 22, 5]], m: { M: 'v_sal', A: 'v_sklad', B: 'v_sklad' }, d: '0M M1 MA MB' },
  trh: { o: [S0, S1, ['A', 4, 0, 13, 5], ['B', 13, 0, 22, 5]], m: { M: 'v_sal', A: 'v_sklad', B: 'v_pokoj' }, d: '0M M1 MA MB' },
  vahy: { o: [S0, S1, ['A', 0, 11, 8, 16], ['B', 18, 11, 26, 16]], m: { M: 'v_sal', A: 'v_sklad', B: 'v_pokoj' }, d: '0M M1 MA MB' },
  sklenik: { o: [S0, S1, ['A', 4, 0, 13, 4], ['B', 13, 0, 22, 4]], m: { M: 'v_zahrada', A: 'v_sklad', B: 'v_pokoj' }, d: '0M M1 MA MB' },
  figuriny: { o: [S0, S1, ['A', 0, 11, 7, 16], ['B', 19, 11, 26, 16]], m: { M: 'v_sal', A: 'v_sklad', B: 'v_sklad' }, d: '0M M1 MA MB' },
  satna: { o: [S0, S1, ['A', 4, 0, 13, 5], ['B', 13, 0, 22, 5]], m: { M: 'v_sal', A: 'v_sklad', B: 'v_pokoj' }, d: '0M M1 MA MB' },
  jeviste: { o: [S0, S1, ['J', 4, 0, 22, 6]], m: { M: 'v_sal', J: 'v_podium' }, d: '0M M1', v: 'JM' },
  pan: { o: [S0, S1, ['A', 0, 11, 6, 16], ['B', 20, 11, 26, 16]], m: { M: 'v_hala', A: 'v_sklad', B: 'v_pokoj' }, d: '0M M1 MA MB' },
  majak: { o: [S0], m: { M: 'v_strecha' }, d: '0M' }
};
/** Půdorys patra f ve věži čtvrti c. Na lichých patrech je zrcadlově obrácený, ať schody navazují. */
export function patroVeze(c: number, f: number): Tpl {
  const k = CTVRTI_M[c].p[f],
    P = PUDORYS[k],
    z = f % 2 === 1 && k !== 'dveschody',
    s2 = SCHODY2[`${c}/${f}`],
    M = Array.from({ length: VEZ_D }, () => Array<string>(VEZ_L).fill('M'));
  for (const [ch0, x0, z0, x1, z1] of P.o) {
    // správné schody jsou vlevo nebo vpravo podle čtvrti
    const ch = k === 'dveschody' && s2?.dobre === 1 && ch0 !== '0' ? (ch0 === '1' ? '2' : '1') : ch0;
    for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) M[j][z ? VEZ_L - 1 - i : i] = ch;
  }
  return {
    rows: M.map(q => q.join('')),
    map: { '0': 'schody', '1': 'schody', '2': 'schody', ...P.m },
    doors: P.d.split(' '),
    volne: P.v?.split(' '),
    // vchází se dvojími dveřmi uprostřed průčelí, mezi sloupy
    ...(k === 'hala' ? { osa: VEZ_L / 2 } : {})
  };
}
/** Celá věž: všechna patra naráz. */
export const patraVeze = (c: number): Tpl[] => Array.from({ length: VEZ_P }, (_, f) => patroVeze(c, f));

// ═════════════ zařízení ═════════════
/** Barva lamp podle čtvrti jako číslo. */
export const svetloVeze = (c: number) => parseInt(CTVRTI_M[c].svetlo.slice(1), 16);
/** Čím se která čtvrť zdobí: do rohů, ke zdem, doprostřed. */
const OZDOBY: { z: string[]; r: string[]; v: string[] }[] = [
  { z: ['mapa_stena', 'radiator', 'skrinky', 'tabule_cti'], r: ['hromada_uhli', 'kufry', 'uhelny_vozik'], v: ['kufr', 'lavice_cekarna', 'bedna'] },
  { z: ['regal_knihy', 'kartoteka', 'regal_knihy', 'psaci_stul'], r: ['globus', 'kvetina', 'busta'], v: ['stojan_kniha', 'krabice', 'kartoteka'] },
  { z: ['hromada_siti', 'regal', 'sudy_voda'], r: ['kotva', 'pytle', 'sudy_voda'], v: ['bedna', 'hromada_siti', 'krabice'] },
  { z: ['stojan_zbrani', 'mapa_stena', 'skrinky'], r: ['pytle', 'jezek', 'barel'], v: ['bedna_munice', 'pytle', 'bedna_munice'] },
  { z: ['koberce', 'pult_obchod', 'dzbany', 'kober_zed'], r: ['dzbany', 'kufry', 'sudy_vino'], v: ['stanek', 'krabice', 'bedna'] },
  { z: ['regal_dily', 'stul_lab', 'police_kompoty'], r: ['palma', 'palma', 'kvetina'], v: ['kvetina', 'zelnik', 'palma'] },
  { z: ['sedadla', 'piano', 'skrin'], r: ['figurina', 'promitacka', 'bubny'], v: ['figurina', 'sedadla', 'kufr'] }
];
/** Kde co na patře stojí: hra se ptá sem, ať má značku přesně u věci. */
export type Body = Record<string, [x: number, z: number, ry: number]>;
/** Zařídí místnost věže. Věci, na kterých záleží, mají přesné místo; zbytek je výzdoba čtvrti. */
export function zaridVez(z: Zar) {
  const { F, R, r, P } = z,
    b = F.b,
    c = b.vez!,
    f = F.f,
    k = CTVRTI_M[c].p[f],
    L = F.lvl,
    zrc = f % 2 === 1 && k !== 'dveschody',
    D = OZDOBY[c],
    body: Body = (F.body ||= {}),
    sv = svetloVeze(c);
  /** Věc na přesné místo v souřadnicích půdorysu (levý zadní roh), na lichých patrech zrcadlově. */
  const da = (co: string, x: number, zz: number, ry = 0, o: { on?: boolean; broken?: boolean; jm?: string } = {}) => {
    const s = Math.abs(Math.round(Math.sin(ry))) === 1,
      p = ROZMER(co),
      w = s ? p[1] : p[0],
      h = s ? p[0] : p[1],
      X = L.ox + (zrc ? VEZ_L - x - w : x),
      Z = L.oz + zz,
      a = zrc && s ? -ry : ry;
    if (o.jm) body[o.jm] = [X + w / 2, Z + h / 2, a];
    return F.polozka(R, co, X, Z, a, { on: o.on, broken: o.broken ?? false }, true);
  };
  const bod = (jm: string, x: number, zz: number) => void (body[jm] = [L.ox + (zrc ? VEZ_L - 1 - x : x) + 0.5, L.oz + zz + 0.5, 0]);
  const lampa = (x: number, zz: number, o: { c?: number; i?: number; d?: number; b?: number; y?: number } = {}) =>
    F.lamps.push({
      x: L.ox + (zrc ? VEZ_L - x : x),
      y: F.y + (o.y ?? 2.4),
      z: L.oz + zz,
      color: o.c ?? sv,
      int: o.i ?? 9,
      dist: o.d ?? 10,
      flicker: o.b,
      room: R.id
    });
  const zdobi = (n: number) => {
    for (let i = 0; i < n; i++) P(r.pick(D.z), { walls: 'NW' });
    for (let i = 0; i < Math.ceil(n / 2); i++) P(r.pick(D.r));
  };
  const M = R.ch === 'M';
  if (R.type === 'schody') return;
  if (R.type === 'v_sklad') {
    // skladiště: za odbočku se něco najde
    const S: Record<number, string[]> = {
      0: ['kufry', 'regal_dily', 'bedna', 'skrinky'],
      1: ['kartoteka', 'regal_knihy', 'krabice', 'skrin'],
      2: ['hromada_siti', 'regal', 'bedna', 'truhla_malovana'],
      3: ['bedna_munice', 'zbrojnice', 'bedna', 'stojan_zbrani'],
      4: ['kufry', 'pult_obchod', 'krabice', 'kasa'],
      5: ['police_kompoty', 'regal_dily', 'skrin_leky', 'bedna'],
      6: ['skrin', 'kufr', 'regal', 'botnik']
    };
    for (let i = 0; i < 3 + (R.cells.length > 40 ? 1 : 0); i++) P(S[c][i % 4], { walls: i < 2 ? 'NW' : undefined });
    P(r.pick(['krabice', 'bedna', 'sut']));
    if (r.ch(0.7))
      F.lamps.push({ x: (R.x0 + R.x1) / 2, y: F.y + 2.2, z: (R.z0 + R.z1) / 2, color: 0xffb060, int: 5, dist: 7, flicker: 0.3, room: R.id });
    return;
  }
  if (R.type === 'v_pokoj' && !(k === 'clovek' && R.ch === 'P')) {
    P('psaci_stul', { on: true, mid: R.cells.length > 40 });
    P('skrin', { walls: 'NW' });
    P(r.pick(['postel', 'pohovka', 'kreslo']), { walls: 'NW' });
    P(r.pick(['kvetina', 'knihovna', 'radiator']), { walls: 'NW' });
    P('zidle');
    F.lamps.push({ x: (R.x0 + R.x1) / 2, y: F.y + 2.2, z: (R.z0 + R.z1) / 2, color: 0xffb060, int: 8, dist: 8, room: R.id });
    return;
  }
  if (!M && R.ch !== 'P' && R.ch !== 'J') {
    // podesty a chodby
    if (R.type === 'v_sal') {
      if (k === 'byt') {
        P('kober_zed', { walls: 'NW' });
        P('botnik', { walls: 'NW' });
        P('kvetina');
        P('kolo');
      } else P(r.pick(D.r));
      F.lamps.push({
        x: (R.x0 + R.x1) / 2,
        y: F.y + 2.3,
        z: (R.z0 + R.z1) / 2,
        color: sv,
        int: 7,
        dist: 8,
        flicker: r.ch(0.3) ? 0.5 : 0,
        room: R.id
      });
    } else if (R.type === 'v_tma') {
      for (let i = 0; i < Math.max(2, Math.round(R.cells.length / 18)); i++) P(r.pick([...D.v, ...D.z, 'sut', 'krabice']));
      if (k === 'tma' && R.ch === 'CDE'[(c * 5 + 1) % 3]) {
        const q = P('rozvadec', { walls: 'NW' }) || P('rozvadec');
        if (q) body.pojistky = [q.x, q.z, q.ry];
      }
    }
    return;
  }
  switch (k) {
    case 'hala': {
      for (const [x, zz] of [
        [9, 4],
        [16, 4],
        [9, 10],
        [16, 10]
      ])
        da('sloup_metro', x, zz, 0, { on: true });
      da('vytah_dvere', 11, 0, 0, { jm: 'vytah' });
      da('recepce', 6, 8, PI / 2, { on: true, jm: 'vratny' });
      da('koberec_dlouhy', 12, 6);
      da('koberec_dlouhy', 13, 6);
      da('koberec_dlouhy', 12, 10);
      da('koberec_dlouhy', 13, 10);
      zdobi(3);
      lampa(13, 7, { i: 12, d: 14, y: 3 });
      lampa(6, 8, { c: 0xffc27a, i: 6, d: 7 });
      break;
    }
    case 'straz':
      da('stul', 12, 4, 0, { jm: 'stul' });
      da('zidle', 11, 4, PI / 2);
      da('zidle', 14, 4, -PI / 2);
      zdobi(3);
      P('kamna_plech', { on: true });
      lampa(13, 4.5, { i: 12, d: 9, y: 2 });
      break;
    case 'para':
    case 'svetlomet':
      if (k === 'para') {
        for (const x of [5, 9, 15, 19]) da('trubka_svisla', x, 6, 0);
        da('ventil', 23, 8, -PI / 2, { jm: 'spinac' });
        lampa(3, 9, { i: 8 });
        lampa(12.5, 9, { i: 7, c: 0xff7a3a });
        lampa(23, 9, { i: 9 });
      } else {
        da('rozvadec', 25, 9, -PI / 2, { jm: 'spinac', on: true });
        for (const [x, zz] of [
          [6, 8],
          [6, 12],
          [10, 6],
          [10, 13],
          [14, 9],
          [14, 14],
          [18, 6],
          [18, 11]
        ])
          da(x % 4 === 2 ? 'pytle' : 'bedna_munice', x, zz);
        lampa(2, 8, { i: 5 });
        lampa(24, 10, { i: 5 });
      }
      P(r.pick(D.r));
      break;
    case 'voda':
      // ostrůvky: palety, stoly, vana; po nich se chodí suchou nohou
      da('rozvadec', 25, 8, -PI / 2, { jm: 'spinac', on: true });
      for (const [x, zz] of [
        [4, 7],
        [8, 9],
        [12, 6],
        [12, 11],
        [16, 8],
        [20, 10],
        [20, 6]
      ])
        da('paleta', x, zz);
      da('sudy_voda', 7, 14, 0);
      da('kancl_plove', 15, 13, 0);
      lampa(3, 8, { i: 7 });
      lampa(13, 9, { i: 8 });
      lampa(23, 9, { i: 7, b: 0.6 });
      break;
    case 'vitr':
      for (let i = 0; i < 6; i++) P(r.pick([...D.v, 'zidle', 'sut']));
      da('okenice', 20, 0, 0, { jm: 'spinac' });
      lampa(6, 4, { i: 6, b: 0.5 });
      lampa(20, 4, { i: 7, b: 0.4 });
      break;
    case 'sklenik':
      da('klika_svetliku', 24, 7, -PI / 2, { jm: 'spinac' });
      for (const x of [5, 9, 13, 17]) {
        da('truhlik_rajce', x, 5, 0);
        da('truhlik_rajce', x, 12, 0);
      }
      for (let i = 0; i < 4; i++) P('palma');
      lampa(6, 9, { c: 0xff60c0, i: 9 });
      lampa(13, 9, { c: 0xff60c0, i: 9 });
      lampa(20, 9, { c: 0xff60c0, i: 9 });
      break;
    case 'dira':
      zdobi(2);
      if (M) {
        bod('okraj', 8, 8);
        da('sut', 7, 1);
        lampa(5, 9, { i: 10 });
      } else {
        bod('naproti', 17, 8);
        lampa(21, 9, { i: 9 });
      }
      break;
    case 'hodiny':
      da('hodinovy_stroj', 9, 0, 0, { jm: 'spinac', on: true });
      da('ozubena', 6, 9, 0);
      da('ozubena', 17, 9, 0);
      zdobi(2);
      lampa(13, 3, { i: 14, d: 13, c: 0xffd9a0, y: 3.4 });
      lampa(4, 9, { i: 6 });
      lampa(22, 9, { i: 6 });
      break;
    case 'dveschody': {
      const d = SCHODY2[`${c}/${f}`].dobre;
      bod('znak0', 5, 4);
      bod('znak1', 20, 4);
      // co je u kterých schodů vidět, tomu odpovídá i věc
      if (c === 0) da('hromada_uhli_mala', d ? 20 : 4, 6, 0);
      zdobi(4);
      lampa(13, 9, { i: 11, d: 13 });
      lampa(4, 7, { i: 5 });
      lampa(22, 7, { i: 5 });
      break;
    }
    case 'kartoteka':
      for (let i = 0; i < 6; i++) {
        const x = 5 + (i % 3) * 6;
        da('skrin_listky', x, i < 3 ? 6 : 10, 0, { jm: 'k' + i });
      }
      da('psaci_stul', 12, 13, PI, { on: true });
      zdobi(1);
      lampa(8, 8, { i: 9 });
      lampa(18, 8, { i: 9 });
      break;
    case 'ticho':
      for (const x of [6, 11, 16]) da('stul_dlouhy', x, 3, 0);
      da('regal_knihy', 5, 0);
      da('regal_knihy', 9, 0);
      da('regal_knihy', 14, 0);
      da('regal_knihy', 18, 0);
      da('stul_dlouhy', 6, 13, 0);
      da('stul_dlouhy', 16, 13, 0);
      bod('spac0', 10, 3);
      bod('spac1', 15, 13);
      lampa(8, 5, { i: 6, c: 0x7fd0a0, d: 7 });
      lampa(17, 11, { i: 6, c: 0x7fd0a0, d: 7 });
      break;
    case 'zamek':
      zdobi(4);
      lampa(13, 7, { i: 11, d: 12 });
      break;
    case 'clovek':
      if (R.ch === 'P') {
        P('postel', { walls: 'NW' });
        P('stul', { mid: true });
        P('zidle');
        P('kober_zem', { mid: true });
        P('knihovna', { walls: 'NW' });
        P('kamna_plech', { on: true });
        bod('osoba', 13, 12);
        lampa(13, 12, { i: 11, c: 0xffb870 });
      }
      break;
    case 'vytah':
      da('vytah_stroj', 17, 2, 0, { jm: 'spinac' });
      bod('sachta', 13, 5);
      zdobi(2);
      lampa(13, 8, { i: 9 });
      lampa(20, 5, { i: 7, c: 0xffb060 });
      break;
    case 'trh':
      for (const [x, zz] of [
        [5, 8],
        [10, 13],
        [15, 8],
        [19, 13]
      ])
        da('pult_obchod', x, zz, 0, { on: true });
      bod('prodavac0', 6, 7);
      bod('prodavac1', 11, 12);
      bod('prodavac2', 16, 7);
      da('koberce', 1, 15, 0);
      zdobi(2);
      lampa(7, 9, { i: 10, c: 0xff8a4a });
      lampa(17, 9, { i: 10, c: 0xff5a3a });
      break;
    case 'vahy':
      for (let i = 0; i < 4; i++) {
        da('pult_obchod', 4 + i * 5, 5, 0);
        da('vaha', 5 + i * 5, 6, 0, { jm: 'v' + i });
      }
      zdobi(1);
      lampa(8, 7, { i: 10 });
      lampa(18, 7, { i: 10 });
      break;
    case 'figuriny':
      [
        [6, 4],
        [10, 7],
        [15, 3],
        [19, 7],
        [12, 11],
        [8, 9],
        [17, 11]
      ].forEach(([x, zz], i) => bod('fig' + i, x, zz));
      zdobi(2);
      lampa(8, 6, { i: 8, y: 0.6 });
      lampa(17, 7, { i: 8, y: 0.6 });
      break;
    case 'satna':
      ['osatka_inspektor', 'osatka_kuchar', 'osatka_namornik', 'osatka_babka'].forEach((o, i) => da(o, 5 + i * 4, 7, 0, { jm: 'o' + i }));
      da('plakat_dnes', 12, 5, 0, { jm: 'plakat' });
      bod('vratny', 21, 7);
      zdobi(1);
      lampa(8, 8, { i: 8 });
      lampa(18, 8, { i: 9 });
      break;
    case 'jeviste':
      if (R.ch === 'J') {
        [5, 11, 17].forEach((x, i) => da('opona', x, 0, 0, { jm: 'o' + i }));
        for (const x of [5, 11, 17]) lampa(x + 2, 4.6, { y: 0.5, i: 8, d: 7, c: [0xffc27a, 0x7da8ff, 0xff6a5a][(x - 5) / 6] });
      } else {
        for (const zz of [9, 12]) for (const x of [5, 10, 15]) da('sedadla', x, zz, PI);
        lampa(13, 11, { i: 4, c: 0x7da8ff });
      }
      break;
    case 'pan':
      zaridPana(c, da, bod, lampa);
      zdobi(2);
      break;
    case 'majak':
      da(c ? 'majak_lampa' + c : 'majak_lampa', 10, 4, 0, { jm: 'majak', on: F.o.sviti });
      da('zabradli', 5, 15, 0);
      da('zabradli', 18, 15, 0);
      da('lavicka', 21, 12, -PI / 2);
      da('antenky', 21, 1);
      da('zavej', 6, 0);
      da('zavej', 17, 0);
      da('zavej', 2, 14);
      lampa(5, 5, { i: 6 });
      break;
  }
}
type Da = (co: string, x: number, z: number, ry?: number, o?: { on?: boolean; jm?: string }) => unknown;
/** Sál pána čtvrti: každý si ho zařídil po svém. */
function zaridPana(c: number, da: Da, bod: (jm: string, x: number, z: number) => void, lampa: (x: number, z: number, o?: any) => void) {
  bod('pan', 13, 4);
  bod('s0', 9, 5);
  bod('s1', 17, 5);
  bod('s2', 9, 9);
  bod('s3', 17, 9);
  da('koberec_dlouhy', 12, 6);
  da('koberec_dlouhy', 13, 6);
  da('koberec_dlouhy', 12, 9);
  da('koberec_dlouhy', 13, 9);
  if (c === 0) {
    da('pult_vypravci', 11, 2, 0, { on: true });
    da('mapa_stena', 6, 0, 0, { on: true });
    da('mapa_stena', 17, 0, 0, { on: true });
    da('kormidlo', 20, 8);
  } else if (c === 1) {
    da('recepce', 11, 2, 0, { on: true });
    for (const x of [5, 8, 15, 18]) da('regal_knihy', x, 0);
    da('kartoteka', 7, 8);
    da('kartoteka', 19, 8);
  } else if (c === 2) {
    da('kormidlo', 13, 2, 0);
    da('sudy_vino', 6, 1);
    da('sudy_vino', 18, 1);
    da('kotva', 5, 8);
    da('hromada_siti', 19, 9);
    da('stul_dlouhy', 6, 5, 0);
  } else if (c === 3) {
    da('okno_pusky', 12, 0, 0);
    da('stojan_zbrani', 6, 0);
    da('stojan_zbrani', 18, 0);
    da('pytle', 9, 2);
    da('pytle', 16, 2);
    da('kamna_plech', 20, 8, 0, { on: true });
  } else if (c === 4) {
    da('trun_koberce', 11, 1, 0);
    da('koberce', 5, 0);
    da('koberce', 18, 0);
    da('dzbany', 8, 2);
    da('dzbany', 16, 2);
    da('stul_hostina', 4, 6, 0, { on: true });
  } else if (c === 5) {
    da('stul_lab', 12, 2, 0, { on: true });
    for (const x of [5, 8, 16, 19]) da('truhlik_rajce', x, 1);
    da('palma', 6, 6);
    da('palma', 19, 6);
    da('palma', 6, 10);
    da('palma', 19, 10);
  } else {
    da('opona', 11, 0, 0);
    da('kreslo', 13, 2, 0);
    da('reflektor_maly', 6, 3, PI / 4, { on: true });
    da('reflektor_maly', 19, 3, -PI / 4, { on: true });
  }
  lampa(13, 4, { i: 13, d: 12 });
  lampa(6, 9, { i: 6 });
  lampa(20, 9, { i: 6 });
}
/** Rozměry věcí se berou z rejstříku až za běhu, ať se soubory nezacyklí. */
let ROZMER: (k: string) => [number, number] = () => [1, 1];
export const rozmeryVeci = (f: (k: string) => [number, number]) => void (ROZMER = f);

/** Nebezpečná políčka patra a co je na nich bezpečné: hra podle nich počítá zásah, obraz je kreslí. */
export interface Zona {
  /** políčka po pásech; pás i je horký, když mu to takt dovolí */ pasy: [number, number][][];
  /** políčka, kde se nic nestane */ klid: Set<string>;
}
export function zonaVeze(c: number, f: number, ox: number, oz: number): Zona | null {
  const k = CTVRTI_M[c].p[f],
    z = f % 2 === 1,
    X = (x: number) => ox + (z ? VEZ_L - 1 - x : x),
    pas = (xs: number[], z0: number, z1: number): [number, number][] =>
      xs.flatMap(x => Array.from({ length: z1 - z0 }, (_, i) => [X(x), oz + z0 + i] as [number, number])),
    klid = new Set<string>(),
    tich = (x: number, zz: number, w: number, h: number) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) klid.add(X(x + i) + ',' + (oz + zz + j));
    };
  if (k === 'para') return { pasy: [pas([5, 6], 6, 13), pas([9, 10], 6, 13), pas([15, 16], 6, 13), pas([19, 20], 6, 13)], klid };
  if (k === 'vitr') return { pasy: [pas([6, 7], 0, 9), pas([10, 11], 0, 9), pas([14, 15], 0, 9), pas([18, 19], 0, 9)], klid };
  if (k === 'sklenik') return { pasy: [pas([6, 7, 8], 4, 16), pas([10, 11, 12], 4, 16), pas([14, 15, 16], 4, 16), pas([18, 19, 20], 4, 16)], klid };
  if (k === 'voda') {
    for (const [x, zz] of [
      [4, 7],
      [8, 9],
      [12, 6],
      [12, 11],
      [16, 8],
      [20, 10],
      [20, 6]
    ])
      tich(x, zz, 2, 2);
    return { pasy: [pas([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], 4, 16)], klid };
  }
  if (k === 'svetlomet') {
    // stín je za každou překážkou: světlo jde od okna, tedy zezadu dopředu
    for (const [x, zz, w] of [
      [6, 9, 2],
      [6, 13, 2],
      [10, 7, 2],
      [10, 14, 2],
      [14, 10, 2],
      [14, 15, 2],
      [18, 7, 2],
      [18, 12, 2]
    ])
      tich(x, zz, w, 1);
    return { pasy: Array.from({ length: 20 }, (_, i) => pas([3 + i], 5, 16)), klid };
  }
  return null;
}

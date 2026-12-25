// POZOR, PROZRAZUJE: jak vypadají nejlepší kusy výstroje a kdo je nosí.
// Nejlepší kusy z každého kraje mění celou siluetu: paroží, komíny samovaru, reflektory náklaďáku, kolo lamp, stožár…
// A pojmenované věci mají každá své znamení. Kreslí se díly z vystroj.ts; vlastní barvy a vzory kraje jsou v MOTIV.
import * as THREE from 'three';
import { lerp } from '../core/rng';
import { V3, n3, lin, mul, tone, dark, curve, tab, LATKY } from './actors';
import { wT, wA, wL, HC, CHE, HEA, HIPX, shP, arD, AA } from './actors';
import { SV, type Naradi } from './vystroj';
type V = THREE.Vector3;
const { PI, sin, cos, abs, min, max } = Math;

/** Plášť po lýtka, výška, šířka a hloubka shora dolů. */
const DLOUHY = [
    [1.505, 0.115, 0.108],
    [1.455, 0.235, 0.158],
    [1.37, 0.296, 0.196],
    [1.2, 0.322, 0.236],
    [0.9, 0.342, 0.282],
    [0.42, 0.378, 0.336]
  ],
  KRATKY = [
    [1.51, 0.12, 0.112],
    [1.462, 0.24, 0.162],
    [1.38, 0.304, 0.2],
    [1.22, 0.33, 0.236],
    [0.98, 0.342, 0.264]
  ];
/** Hrudní plát přes celá prsa. */
const hrud = (n: Naradi, c: string, off: number, y0 = 1.06, y1 = 1.42, A = 0.82, rez = 0.2, lem = '') =>
  n.plech(
    (u, v, q) => {
      const e = min(1, u * 7, (1 - u) * 7, v * 6, (1 - v) * 6),
        a = lerp(-A, A, u) * (1 - 0.18 * v * v);
      n.H.pt(a, lerp(y0, y1, v), lerp(0.004, off, e) + 0.014 * cos(a * 1.4) * sin(v * PI), q, true);
    },
    8,
    7,
    wT,
    c,
    { rez, lem }
  );

export const SADY: Record<string, (n: Naradi) => void> = {
  /** Sever: sobí plášť, paroží z ramen, v lemu běží polární záře. */
  sever(n) {
    n.plast(DLOUHY, 1.72, '#a39a88', LATKY.FU, n.mt.r, { zar: 0.9, lem: 0.11 });
    n.hune(70, 1.44, 0.7, 1.62, '#c4bbA8', 0.075, DLOUHY);
    n.limec('#7d6c57', 0.056, 70);
    n.pasVys(n.H.y0 + 0.012, 0.085);
    for (const s of [-1, 1]) {
      const z = n.bat ? -0.04 : -0.1,
        kost = '#e2d6ba';
      n.vetev(
        [
          [s * 0.15, 1.45, z],
          [s * 0.255, 1.58, z - 0.07],
          [s * 0.35, 1.76, z - 0.08],
          [s * 0.345, 1.98, z - 0.02]
        ],
        0.027,
        0.009,
        kost,
        CHE
      );
      n.vetev(
        [
          [s * 0.262, 1.59, z - 0.07],
          [s * 0.3, 1.66, z + 0.03],
          [s * 0.29, 1.77, z + 0.1]
        ],
        0.018,
        0.006,
        kost,
        CHE
      );
      n.vetev(
        [
          [s * 0.335, 1.72, z - 0.085],
          [s * 0.42, 1.8, z - 0.12],
          [s * 0.44, 1.92, z - 0.12]
        ],
        0.017,
        0.006,
        kost,
        CHE
      );
      n.vetev(
        [
          [s * 0.352, 1.86, z - 0.055],
          [s * 0.41, 1.93, z + 0.01],
          [s * 0.42, 2.02, z + 0.02]
        ],
        0.014,
        0.005,
        kost,
        CHE
      );
      // rolničky z kosti na šňůrce
      n.trubka(
        [
          [s * 0.262, 1.585, z - 0.07],
          [s * 0.28, 1.5, z - 0.05],
          [s * 0.285, 1.43, z - 0.03]
        ],
        0.004,
        n.mt.b,
        CHE,
        LATKY.KN
      );
      n.kulka(s * 0.286, 1.415, z - 0.028, 0.017, n.mt.sv, CHE, 1.4);
    }
  },
  /** Střed: mosazný pancíř ze samovaru, dva komínky se žhavým uhlím a tlakoměr. */
  stred(n) {
    const { g } = n,
      ms = n.mt.kov;
    if (!n.S.vest) hrud(n, ms, 0.046, 1.05, 1.42, 0.84, 0.08);
    n.opasek('#3a281b', 0.032, ms);
    n.pasVys(n.H.y0 + 0.012, 0.085);
    for (const s of [-1, 1]) {
      n.naramenik(s, 3, ms, { R: 0.104, rez: 0.06, sir: 0.108 });
      // nýty po okraji
      if (!n.S.vest) for (const y of [1.1, 1.2, 1.3, 1.38]) n.krabicka(s * 0.7, y, 0.052, 0.014, 0.014, 0.01, '#f0cf83', LATKY.ME);
      const x = s * (n.bat ? 0.235 : 0.105),
        z = n.bat ? -0.13 : -0.2;
      n.trubka(
        [
          [x * 0.8, 1.04, z + 0.02],
          [x, 1.2, z - 0.02],
          [x, 1.42, z - 0.02],
          [x * 1.05, 1.66, z - 0.01]
        ],
        0.027,
        dark(ms, 0.85),
        CHE,
        LATKY.ME,
        0,
        0.8
      );
      g.push().t(x * 1.05, 1.65, z - 0.01);
      g.part(
        LATKY.ME,
        CHE,
        g =>
          g.lathe(
            [
              [0.029, 0],
              [0.043, 0.016],
              [0.046, 0.05],
              [0.036, 0.058],
              [0.03, 0.05]
            ],
            ms,
            { seg: 10, ao: 0 }
          ),
        0.85
      );
      g.part(LATKY.PL, CHE, g => g.at(0, 0.046, 0, g => g.sph(0.031, '#ff8a34', { seg: 8, e: 2.3 * SV, ao: 0 })), 0);
      g.pop();
      n.trubka(
        [
          [x, 1.36, z - 0.02],
          [s * 0.2, 1.47, -0.07],
          [s * 0.19, 1.45, 0.07],
          [s * 0.13, 1.33, 0.16]
        ],
        0.013,
        '#8a6428',
        wT,
        LATKY.ME
      );
    }
    // tlakoměr na prsou
    if (!n.S.vest) {
      const [x, y, z] = n.na(-0.42, 1.29, 0.06);
      g.push()
        .t(x, y, z)
        .ry(-0.42)
        .rx(PI / 2);
      g.part(
        LATKY.ME,
        wT,
        g =>
          g.lathe(
            [
              [0.036, -0.008],
              [0.041, 0],
              [0.041, 0.016],
              [0.034, 0.02]
            ],
            '#e6bb62',
            { seg: 12, ao: 0 }
          ),
        0.9
      );
      g.part(LATKY.PL, wT, g => g.at(0, 0.013, 0, g => g.cyl(0.034, 0.034, 0.004, '#ffe0a0', { seg: 12, e: 0.9 * SV, ao: 0 })), 0.4);
      g.part(LATKY.PL, wT, g => g.at(0.006, 0.019, -0.006, g => g.box(0.005, 0.003, 0.028, '#7a1c14', { ao: 0 }), 0.7), 0);
      g.pop();
    }
  },
  /** Povolží: pérování náklaďáku na ramenou, maska chladiče a dva reflektory. */
  povolzi(n) {
    const { g } = n,
      ch = n.mt.kov;
    for (const s of [-1, 1]) {
      // listové pero: čtyři pruhy oceli přes sebe
      for (let i = 0; i < 4; i++) {
        const l = 0.2 - i * 0.035;
        n.trubka(
          [
            [s * 0.2, 1.462 + i * 0.013 - 0.05, l - 0.01],
            [s * 0.21, 1.485 + i * 0.013, l * 0.4],
            [s * 0.21, 1.485 + i * 0.013, -l * 0.4],
            [s * 0.2, 1.462 + i * 0.013 - 0.05, -l - 0.01]
          ],
          0.006,
          i % 2 ? '#4d5256' : '#6d7479',
          wA(s, false),
          LATKY.ME,
          0,
          0.8,
          0.036
        );
      }
      n.lampa(s * 0.215, 1.575, 0.035, s * 0.1, 0.06, 0.058, wA(s, false), 1.5);
      n.lampa(s * 0.215, 1.575, -0.1, PI, 0.05, 0.026, wA(s, false), 1.5, '#ff4a30');
      n.trubka(
        [
          [s * 0.2, 1.5, -0.03],
          [s * 0.212, 1.545, -0.01]
        ],
        0.013,
        '#4d5256',
        wA(s, false)
      );
      // lapače blata na bocích
      g.surf(
        (u, v, q) => {
          n.H.pt(s * lerp(1.1, 2.0, u), lerp(1.0, 0.62, v), 0.03 + 0.03 * v, q);
        },
        { nu: 4, nv: 5, m: LATKY.RU, w: n.wB, c: tone('#26282a', 0.2, 12, (p, u, v) => (v > 0.88 ? 2.6 : 1)), flip: s > 0 }
      );
    }
    if (!n.S.vest) {
      hrud(n, '#4a5563', 0.044, 1.06, 1.41, 0.8, 0.35, ch);
      // maska chladiče
      for (let i = 0; i < 5; i++) {
        const y = 1.12 + i * 0.045;
        n.trubka([n.na(-0.42, y, 0.058), n.na(-0.2, y, 0.066), n.na(0.2, y, 0.066), n.na(0.42, y, 0.058)], 0.0075, '#d5dadb', wT, LATKY.ME, 0, 0.95);
      }
      n.krabicka(0, 1.35, 0.06, 0.09, 0.03, 0.014, '#d5dadb', LATKY.ME);
    }
    n.opasek('#2b2521', 0.034, ch);
    n.pasVys(n.H.y0 + 0.012, 0.07);
    n.predlokti('#4a5563', 0.3, 0.49, 0.4);
  },
  /** Ural: kované pláty, mezi kterými je vidět žhavý kov. */
  ural(n) {
    const ko = '#4b4f53';
    for (const s of [-1, 1]) {
      n.naramenik(s, 3, ko, { R: 0.118, sir: 0.128, rez: 0.5, zved: 0.016 });
      const w = wA(s, false);
      for (const t of [0.24, 0.86]) {
        const r = 0.124;
        n.g.rope(
          (v, q) => q.set(s * (0.172 + sin(t) * r * 1.08), 1.392 + cos(t) * r, -0.006 + lerp(-0.11, 0.11, v)),
          () => [0.0075, 0.0075],
          (v, p, q) => q.set(s, 1, 0),
          { nu: 4, nv: 6, m: LATKY.PL, w, e: 2.1 * SV, c: tone(n.mt.sv, 0.35, 26) }
        );
      }
      // malachitový klín na předním plátu
      n.kulka(s * 0.2, 1.47, 0.115, 0.024, n.mt.a, w, 0, LATKY.PL, 0.9);
    }
    // páteř z kovaných šupin; u batohu se posune na boky
    for (let i = 0; i < 5; i++)
      for (const s of n.bat ? [-1, 1] : [0]) {
        const y = 1.02 + i * 0.09,
          a = PI - s * 0.95,
          [x, , z] = n.na(a, y, 0.03);
        n.g.push().t(x, y, z).ry(a);
        n.g.part(
          LATKY.ME,
          wT,
          g =>
            g
              .push()
              .rx(-0.5)
              .box(0.11 - i * 0.006 - abs(s) * 0.04, 0.085, 0.022, ko, { bottom: true, ao: 0.15 })
              .pop(),
          0.5
        );
        n.g.part(LATKY.PL, wT, g => g.at(0, 0.004, 0.018, g => g.box(0.075 - abs(s) * 0.03, 0.011, 0.012, n.mt.sv, { e: 2.1 * SV, ao: 0 })), 0);
        n.g.pop();
      }
    if (!n.S.vest) {
      hrud(n, ko, 0.05, 1.18, 1.42, 0.8, 0.5);
      hrud(n, dark(ko, 0.85), 0.044, 1.04, 1.16, 0.76, 0.5);
      n.g.rope(
        (v, q) => void n.H.pt(lerp(-0.7, 0.7, v), 1.17, 0.04, q),
        () => [0.008, 0.008],
        (v, p, q) => q.set(p.x, 0, p.z),
        { nu: 4, nv: 10, m: LATKY.PL, w: wT, e: 2.1 * SV, c: tone(n.mt.sv, 0.35, 26) }
      );
    }
    n.opasek('#2b211a', 0.036, ko);
    for (const s of [-1, 1])
      n.plech(
        (u, v, q) => {
          const e = min(1, u * 5, (1 - u) * 5, v * 5, (1 - v) * 5);
          n.H.pt(s * lerp(0.35, 1.35, u), lerp(1.0, max(0.62, n.H.y0 + 0.02), v), lerp(0.01, 0.04, e) + 0.02 * v, q);
        },
        5,
        5,
        n.wB,
        dark(ko, 0.9),
        { rez: 0.5, flip: s > 0 }
      );
    n.predlokti(ko, 0.28, 0.5, 0.5);
  },
  /** Západní Sibiř: rám z potrubí, kolo ventilu na prsou a hořák nad ramenem. */
  zsibir(n) {
    const { g } = n,
      ro = '#5d6266';
    for (const s of [-1, 1]) {
      const w = wA(s, false),
        O = shP(s),
        d = arD(s),
        at = (t: number, o: number, z: number) => [O.x + d.x * t + s * o, O.y + d.y * t, z];
      // potrubí podél paže s přírubami
      n.trubka(
        [[s * 0.1, 1.42, -0.17], [s * 0.2, 1.5, -0.11], at(0.02, 0.1, -0.03), at(0.2, 0.095, 0.0), at(0.4, 0.085, 0.02), at(0.5, 0.075, 0.03)],
        0.017,
        ro,
        w
      );
      for (const t of [0.06, 0.24, 0.46]) {
        const p = at(t, 0.093 - t * 0.03, 0.0);
        g.push()
          .t(p[0], p[1], p[2])
          .rz(s * AA);
        g.part(LATKY.ME, w, g => g.at(0, -0.01, 0, g => g.cyl(0.028, 0.028, 0.02, '#8a6a34', { seg: 8, ao: 0 })), 0.7);
        g.pop();
      }
      n.trubka(
        [
          [s * 0.1, 1.42, -0.17],
          [s * 0.13, 1.25, -0.19],
          [s * 0.15, 1.05, -0.17],
          [s * 0.19, 0.98, -0.05],
          [s * 0.17, 0.99, 0.1]
        ],
        0.016,
        ro,
        wT
      );
      n.trubka(
        [
          [s * 0.19, 1.47, -0.06],
          [s * 0.17, 1.46, 0.08],
          [s * 0.13, 1.35, 0.17],
          [s * 0.06, 1.24, 0.19]
        ],
        0.013,
        '#8a6a34',
        wT
      );
    }
    // ventil
    if (!n.S.vest) {
      const [x, y, z] = n.na(0, 1.22, 0.06);
      g.push()
        .t(x, y, z)
        .rx(PI / 2);
      g.part(
        LATKY.ME,
        wT,
        g => {
          for (let i = 0; i < 12; i++) {
            const a = (i * PI) / 6;
            g.at(sin(a) * 0.062, 0.012, cos(a) * 0.062, g => g.box(0.036, 0.013, 0.013, '#a8382a', { ao: 0 }), a);
          }
          for (const a of [0, PI / 3, (2 * PI) / 3]) g.at(0, 0.014, 0, g => g.box(0.118, 0.008, 0.012, '#a8382a', { ao: 0 }), a);
          g.at(0, -0.02, 0, g => g.cyl(0.016, 0.02, 0.045, '#c9a24a', { seg: 8, ao: 0 }));
        },
        0.6
      );
      g.pop();
    }
    // hořák s plamenem nad pravým ramenem
    const hx = -0.205,
      hz = n.bat ? -0.05 : -0.13;
    n.trubka(
      [
        [hx, 1.43, hz],
        [hx - 0.012, 1.58, hz - 0.01],
        [hx - 0.012, 1.76, hz - 0.01]
      ],
      0.02,
      ro,
      CHE
    );
    g.push().t(hx - 0.012, 1.75, hz - 0.01);
    g.part(
      LATKY.ME,
      CHE,
      g =>
        g.lathe(
          [
            [0.02, 0],
            [0.036, 0.03],
            [0.04, 0.06],
            [0.034, 0.062]
          ],
          '#3d4043',
          { seg: 9, ao: 0 }
        ),
      0.6
    );
    g.pop();
    for (const [dy, r, c, e] of [
      [0.065, 0.034, '#ff7a22', 2.2],
      [0.105, 0.03, '#ff9a34', 2.4],
      [0.148, 0.02, '#ffc45c', 2.6],
      [0.182, 0.011, '#ffe0a0', 2.6]
    ] as [number, number, string, number][])
      n.kulka(hx - 0.012 + (dy > 0.1 ? 0.008 : 0), 1.75 + dy, hz - 0.01, r, c, CHE, e);
    n.opasek('#1d1c1b', 0.034, ro);
    n.pasVys(n.H.y0 + 0.012, 0.07);
    n.limec('#2a2521', 0.05, 40);
  },
  /** Východní Sibiř: medvědí kůže i s hlavou, tlapy zkřížené na prsou. */
  vsibir(n) {
    const { g } = n,
      hn = '#4a3322',
      sv = '#6d4d33',
      wh = CHE;
    n.plast(DLOUHY, 1.95, hn, LATKY.FU, '#5b3f2b', { lem: 0, vlna: 0.06, mez: n.bat ? 0.55 : 0 });
    n.hune(150, 1.46, 0.5, 1.9, '#5a3f2a', 0.085, DLOUHY);
    n.limec('#5a3f2a', 0.062, 80);
    // hlava leží na levém rameni a kouká dopředu
    const X = 0.215,
      Y = 1.555,
      Z = -0.01,
      koule = (x: number, y: number, z: number, a: number, b: number, c: number, col: string, m = LATKY.FU) =>
        g.surf(
          (u, v, q) => {
            const t = u * 2 * PI,
              p = (v - 0.5) * PI;
            q.set(X + x + cos(p) * sin(t) * a, Y + y + sin(p) * b, Z + z + cos(p) * cos(t) * c);
          },
          { nu: 10, nv: 7, m, w: wh, c: tone(col, 0.25, 24) }
        );
    koule(0, 0, 0, 0.088, 0.078, 0.1, hn);
    koule(0, -0.022, 0.105, 0.05, 0.042, 0.068, sv);
    koule(0, -0.004, 0.168, 0.022, 0.017, 0.016, '#16100c', LATKY.LE);
    for (const s of [-1, 1]) {
      koule(s * 0.066, 0.068, -0.02, 0.031, 0.034, 0.018, sv);
      n.kulka(X + s * 0.036, Y + 0.016, Z + 0.09, 0.0095, '#ffae4a', wh, 1.6);
      for (const k of [0, 1]) krystalek(n, X + s * (0.018 + k * 0.014), Y - 0.05, Z + 0.14 - k * 0.02, '#e0d4b4');
    }
    // tlapy na prsou s drápy
    for (const s of [-1, 1]) {
      const P = [n.na(s * 1.1, 1.42, 0.03), n.na(s * 0.7, 1.35, 0.04), n.na(s * 0.25, 1.24, 0.05), n.na(-s * 0.05, 1.16, 0.05)];
      n.vetev(P, 0.045, 0.036, hn, wT, LATKY.FU);
      const [x, y, z] = P[3];
      for (const k of [-1, 0, 1])
        n.vetev(
          [
            [x + k * 0.017, y - 0.018, z + 0.026],
            [x + k * 0.02, y - 0.05, z + 0.034],
            [x + k * 0.02, y - 0.075, z + 0.02]
          ],
          0.0065,
          0.002,
          '#d8caa4',
          wT
        );
    }
    n.opasek('#3a281b', 0.034, n.mt.kov);
  },
  /** Jakutsko: bílá kožešina prorostlá ledem, který svítí studeně. */
  jakut(n) {
    const sv = n.mt.sv;
    n.plast(KRATKY, 1.7, '#c3c9cc', LATKY.FU, n.mt.r, { zar: 0.8, lem: 0.09 });
    n.hune(80, 1.46, 1.0, 1.65, '#dfe3e4', 0.07, KRATKY);
    n.limec('#dfe3e4', 0.058, 80);
    n.pasVys(n.H.y0 + 0.012, 0.09, 0.008, '#7f93a3');
    // led z ramen a z páteře
    for (const s of [-1, 1]) {
      const w = CHE,
        T: number[][] = [
          [0.2, 1.46, -0.03, 0.55, -0.1, 0.03, 0.26],
          [0.165, 1.47, -0.08, 0.25, -0.35, 0.034, 0.36],
          [0.235, 1.43, 0.03, 0.85, 0.15, 0.024, 0.18],
          [0.245, 1.42, -0.07, 1.05, -0.3, 0.021, 0.16],
          [0.12, 1.46, -0.12, 0.08, -0.62, 0.027, 0.27]
        ];
      for (const [x, y, z, rz, rx, r, h] of T) if (!(n.bat && z < -0.1)) n.krystal(s * x, y, z, -s * rz, rx, r, h, sv, w, 0.5);
    }
    if (!n.S.vest)
      for (const [i, t] of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].entries()) {
        const [x, y, z] = n.na(t, 1.24 + abs(i - 2.5) * 0.03, 0.03);
        n.kulka(x, y, z, 0.014 + (i === 2 || i === 3 ? 0.006 : 0), sv, wT, 1.5);
      }
    n.opasek('#5f7688', 0.032, n.mt.kov);
    n.manzety('#dfe3e4', 0.021);
  },
  /** Dálný východ: měděný límec potápěče, síť a skleněné plováky, které svítí. */
  dalny(n) {
    const { g } = n,
      md = n.mt.kov;
    // síť: provazy křížem přes ramena a záda
    const R = KRATKY,
      bod = (a: number, v: number): number[] => [sin(a) * tab(R, v, 1) * 1.02, tab(R, v, 0), cos(a) * tab(R, v, 2) * 1.02 - 0.012],
      w = n.wP;
    for (let i = -7; i <= 7; i++)
      for (const s of [-1, 1]) {
        const a0 = PI + i * 0.25;
        if (n.bat && abs(i * 0.25) < 0.55) continue;
        n.trubka([bod(a0, 0.12), bod(a0 + s * 0.12, 0.42), bod(a0 + s * 0.25, 0.75), bod(a0 + s * 0.33, 1.0)], 0.0065, '#a99468', w as any, LATKY.KN);
      }
    for (const [a, v, r] of [
      [PI - 1.55, 0.6, 0.052],
      [PI + 1.5, 0.66, 0.046],
      [PI - 1.0, 0.95, 0.055],
      [PI + 0.85, 0.98, 0.05],
      [PI + 1.75, 0.96, 0.036],
      [PI - 1.8, 0.98, 0.034],
      [PI - 0.3, 0.97, 0.044]
    ]) {
      if (n.bat && abs(a - PI) < 0.6) continue;
      const [x, y, z] = bod(a, v);
      n.kulka(x * 1.08, y, z * 1.08, r, n.mt.sv, w as any, 0.75, LATKY.GL);
      n.g.rope(
        (t, q) => q.set(x * 1.08 + sin(t * 2 * PI) * r * 1.03, y + cos(t * 2 * PI) * r * 1.03, z * 1.08),
        () => [0.005, 0.005],
        (t, p, q) => q.set(p.x - x * 1.08, p.y - y, 0.01),
        { nu: 4, nv: 10, m: LATKY.KN, w: w as any, c: '#8f7c52' }
      );
    }
    // límec potápěče
    g.surf(
      (u, v, q) => {
        const a = (u - 0.5) * 2 * PI,
          r = lerp(0.235, 0.118, Math.pow(max(0, v), 0.8));
        q.set(sin(a) * r, lerp(1.395, 1.53, Math.pow(max(0, v), 0.6)) - 0.012 * cos(a), -0.012 + cos(a) * r * 0.78);
      },
      { nu: 22, nv: 5, m: LATKY.ME, k: 0.75, w: wT, c: tone(md, 0.18, 12, (p, u, v) => (v < 0.12 || v > 0.9 ? 1.5 : 1)) }
    );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI + 0.3;
      n.kulka(sin(a) * 0.212, 1.438 - 0.012 * cos(a), -0.012 + cos(a) * 0.168, 0.012, '#e0a468', wT, 0, LATKY.ME);
    }
    n.lampa(0, 1.44, 0.185, 0, 0.12, 0.034, wT, 1.8, '#ffd9a0', md);
    n.pasVys(n.H.y0 + 0.012, 0.08);
    n.opasek('#6b5638', 0.03, md);
    for (let k = 0; k < 3; k++)
      n.g.rope(
        (v, q) => {
          n.H.pt(-1.45, 0.93, 0.045 + k * 0.014, q);
          q.y += cos(v * 2 * PI) * 0.07;
          q.z += sin(v * 2 * PI) * 0.07;
        },
        () => [0.011, 0.011],
        (v, p, q) => q.set(-1, 0, 0),
        { nu: 5, nv: 12, m: LATKY.KN, w: n.wB, c: tone('#a08a5e', 0.2, 30) }
      );
  },
  /** Jih: půlplášť na jednom rameni a slunečnice s lampou místo jádra. */
  jih(n) {
    const { g } = n;
    // půlplášť přes levé rameno a záda
    for (const f of [false, true])
      g.surf(
        (u, v, q) => {
          const a = lerp(0.75, n.bat ? 2.55 : 3.75, u),
            k = 1 + 0.05 * sin(a * 8) * v,
            i = f ? 0.013 : 0;
          q.set(sin(a) * (tab(DLOUHY, v, 1) * k - i), tab(DLOUHY, v, 0) - i, cos(a) * (tab(DLOUHY, v, 2) * k - i) - 0.01);
        },
        {
          nu: 16,
          nv: f ? 5 : 10,
          m: LATKY.WO,
          w: n.wP as any,
          c: f ? tone(n.mt.r, 0.14) : (p, u, v) => mul(lin(v > 0.93 || u < 0.03 ? n.mt.a : n.mt.l), 0.8 + 0.4 * n3(p.x * 12, p.y * 8, p.z * 12)),
          flip: !f
        }
      );
    for (const s of [-1, 1]) {
      const w = wA(s, false),
        cx = s * 0.225,
        cy = 1.475,
        cz = 0.03;
      g.push()
        .t(cx, cy, cz)
        .ry(s * 0.75)
        .rx(PI / 2 - 0.5);
      g.part(
        LATKY.LE,
        w,
        g => {
          for (let k = 0; k < 2; k++)
            for (let i = 0; i < 13; i++) {
              const a = ((i + k * 0.5) / 13) * 2 * PI,
                r = 0.075 - k * 0.012;
              g.push()
                .ry(a)
                .t(0, k * 0.008, r)
                .rx(-0.28 + k * 0.14);
              g.box(0.028, 0.007, 0.07 - k * 0.01, k ? '#e8b642' : '#b9862a', { ao: 0.1, bottom: true });
              g.pop();
            }
        },
        0.3
      );
      g.part(
        LATKY.PL,
        w,
        g => {
          g.at(0, 0.004, 0, g => g.cyl(0.044, 0.05, 0.02, '#2f1f14', { seg: 12, ao: 0 }));
          g.at(0, 0.024, 0, g => g.sph(0.027, n.mt.sv, { seg: 9, e: 2 * SV, ao: 0 }));
        },
        0.3
      );
      g.pop();
    }
    // bašlyk: dva cípy zkřížené přes prsa
    for (const s of [-1, 1]) {
      const K = curve([
        n.na(s * 1.3, 1.45, 0.02),
        n.na(s * 0.6, 1.4, 0.03),
        n.na(s * 0.12, 1.28, 0.036),
        n.na(-s * 0.24, 1.12, 0.036),
        n.na(-s * 0.36, 0.98, 0.03)
      ]);
      n.g.rope(
        (v, q) => K(v, q),
        v => [0.012, 0.045 * (1 - 0.3 * v)],
        (v, p, q) => q.set(p.x, 0, p.z),
        { nu: 6, nv: 12, m: LATKY.WO, w: n.wB, c: tone(s > 0 ? n.mt.r : dark(n.mt.r, 0.8), 0.16, 16) }
      );
    }
    n.opasek('#3a281b', 0.032, n.mt.kov);
    n.pasVys(n.H.y0 + 0.012, 0.085);
    n.limec('#3b2a20', 0.044, 50);
  },
  /** Ukrajina: na zádech kolo z vozu a v něm osm lamp, plášť s křížkovou výšivkou. */
  ukraj(n) {
    const { g } = n,
      cz = n.bat ? -0.44 : -0.235,
      cy = 1.5,
      R = 0.36,
      dr = '#6d4a2c';
    n.plast(KRATKY, 1.72, n.mt.l, LATKY.WO, n.mt.r, { lem: 0.15 });
    g.rope(
      (v, q) => q.set(sin(v * 2 * PI) * R, cy + cos(v * 2 * PI) * R, cz),
      () => [0.026, 0.02],
      (v, p, q) => q.set(p.x, p.y - cy, 0),
      { nu: 6, nv: 36, m: LATKY.WD, w: CHE, c: tone(dr, 0.25, 14) }
    );
    g.rope(
      (v, q) => q.set(sin(v * 2 * PI) * (R + 0.026), cy + cos(v * 2 * PI) * (R + 0.026), cz),
      () => [0.006, 0.022],
      (v, p, q) => q.set(p.x, p.y - cy, 0),
      { nu: 4, nv: 36, m: LATKY.ME, k: 0.6, w: CHE, c: '#5b5d5e' }
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI + PI / 8;
      n.vetev(
        [
          [sin(a) * 0.05, cy + cos(a) * 0.05, cz],
          [sin(a) * R, cy + cos(a) * R, cz]
        ],
        0.015,
        0.012,
        dr,
        CHE,
        LATKY.WD,
        0,
        2
      );
      if (cos(a) > -0.75) n.lampa(sin(a) * (R + 0.012), cy + cos(a) * (R + 0.012), cz + 0.035, 0, 0, 0.03, CHE, 2);
    }
    n.kulka(0, cy, cz, 0.058, dr, CHE, 0, LATKY.WD);
    n.trubka(
      [
        [0, 1.42, -0.15],
        [0, 1.46, cz + 0.03]
      ],
      0.018,
      '#5b5d5e',
      CHE
    );
    n.pasVys(n.H.y0 + 0.012, 0.1, 0.008, '#c9bfa6');
    n.opasek('#7a2620', 0.04);
    for (const s of [0, 1])
      n.trubka(
        [n.na(-0.5 - s * 0.12, 1.03, 0.02), n.na(-0.55 - s * 0.14, 0.9, 0.034), n.na(-0.52 - s * 0.16, 0.76 - s * 0.03, 0.036)],
        0.007,
        '#8f2e25',
        n.wB as any,
        LATKY.WO,
        0,
        0,
        0.02
      );
    n.limec('#8f7f69', 0.042, 40);
  },
  /** Pobaltí: jantar vyrůstá z ramen jako límec a svítí sám od sebe. */
  pobalti(n) {
    n.plast(DLOUHY, 1.6, '#56656a', LATKY.KN, n.mt.r, { lem: 0.14, zar: 0.55 });
    const w = CHE,
      jan = ['#ff9a24', '#e87d16', '#ffb347'];
    for (const s of [-1, 1])
      for (const [i, [a, h, r]] of (
        [
          [0.35, 0.24, 0.031],
          [0.75, 0.34, 0.036],
          [1.12, 0.29, 0.034],
          [1.45, 0.2, 0.028],
          [1.72, 0.13, 0.022]
        ] as number[][]
      ).entries()) {
        const x = sin(a) * 0.205,
          z = -cos(a) * 0.15 - (n.bat ? 0.0 : 0.02);
        if (n.bat && a < 0.6) continue;
        n.krystal(s * x, 1.435, z, -s * (0.16 + a * 0.36), -0.42 * cos(a), r, h, jan[i % 3], w, 0.62);
      }
    for (let i = 0; i < 11; i++) {
      const t = lerp(-1, 1, i / 10),
        [x, y, z] = n.na(t * 0.6, lerp(1.21, 1.42, t * t), 0.03 + (n.S.vest ? 0.05 : 0));
      n.kulka(x, y, z, 0.021 - 0.007 * abs(t), jan[i % 3], wT, 1.0);
    }
    n.opasek('#3b332c', 0.03, '#d08a2a');
    n.pasVys(n.H.y0 + 0.012, 0.1, 0.008, '#8f9ea2');
    n.limec('#7f8a8c', 0.036, 26);
  },
  /** Kavkaz: burka s hranatými rameny, stříbrné trubičky na prsou. */
  kavkaz(n) {
    const { g } = n,
      R = [
        [1.505, 0.125, 0.118],
        [1.5, 0.31, 0.172],
        [1.47, 0.405, 0.192],
        [1.36, 0.4, 0.222],
        [1.05, 0.395, 0.272],
        [0.7, 0.42, 0.318],
        [0.34, 0.46, 0.366]
      ];
    n.plast(R, 2.28, '#2b2725', LATKY.FU, n.mt.r, { lem: 0, vlna: 0.03, nv: 13, mez: n.bat ? 0.01 : 0 });
    n.hune(130, 1.44, 0.36, 2.2, '#3a3431', 0.09, R);
    // stříbrná obruba předních hran a ramen
    for (const s of [-1, 1]) {
      const a = PI + s * 2.28;
      n.trubka(
        R.slice(1).map(r => [sin(a) * r[1] * 1.01, r[0], cos(a) * r[2] * 1.01 - 0.008]),
        0.007,
        '#c4c8c8',
        n.wP as any,
        LATKY.ME,
        14,
        0.9,
        0.014
      );
      n.lampa(s * 0.375, 1.51, 0.02, s * 0.2, 0.1, 0.027, wA(s, false), 1.9);
      if (!n.S.vest)
        for (let i = 0; i < 6; i++) {
          const [x, y, z] = n.na(s * (0.16 + i * 0.075), 1.27 + i * 0.012, 0.028);
          g.push()
            .t(x, y, z)
            .ry(s * 0.35);
          g.part(LATKY.ME, wT, g => g.cyl(0.0095, 0.0105, 0.078, '#b9bebf', { seg: 6, ao: 0 }), 0.9);
          g.part(LATKY.ME, wT, g => g.at(0, 0.076, 0, g => g.sph(0.012, '#e8ecec', { seg: 6, ao: 0 })), 0.95);
          g.pop();
        }
    }
    g.surf(
      (u, v, q) => {
        const a = lerp(-2.4, 2.4, u) + PI,
          r = lerp(0.12, 0.128, v);
        q.set(sin(a) * r, lerp(1.48, 1.6, v), -0.012 + cos(a) * r * 0.96);
      },
      { nu: 14, nv: 3, m: LATKY.FU, w: wT, c: tone('#2b2725', 0.2, 20, (p, u, v) => (v > 0.9 ? 4 : 1)) }
    );
    n.opasek('#211a16', 0.026, '#c4c8c8');
  },
  /** Kazachstán: díly skafandru, prstenec světla kolem hlavy a přístroj na prsou. */
  kazach(n) {
    const { g } = n,
      bi = '#c4bca8',
      or = '#c9682a';
    // prstenec kolem krku a světelná obruč
    for (const [y, r, rr, c, m, e] of [
      [1.49, 0.158, 0.021, '#aeb5b8', LATKY.ME, 0],
      [1.53, 0.152, 0.013, or, LATKY.PL, 0]
    ] as [number, number, number, string, number, number][])
      g.rope(
        (v, q) => q.set(sin(v * 2 * PI) * r, y + 0.012 * cos(v * 2 * PI) * -1, -0.012 + cos(v * 2 * PI) * r * 0.92),
        () => [rr, rr],
        (v, p, q) => q.set(p.x, 0, p.z),
        { nu: 6, nv: 24, m, k: 0.85, w: wT, e, c: tone(c, 0.12, 14) }
      );
    g.rope(
      (v, q) => {
        const a = lerp(-2.0, 2.0, v) + PI;
        q.set(sin(a) * 0.2, 1.66 + 0.06 * cos(a - PI), -0.02 + cos(a) * 0.17);
      },
      () => [0.011, 0.011],
      (v, p, q) => q.set(p.x, 0, p.z),
      { nu: 5, nv: 22, m: LATKY.PL, w: HEA, e: 0.85 * SV, c: tone(n.mt.sv, 0.12) }
    );
    for (const s of [-1, 1]) {
      n.trubka(
        [
          [s * 0.15, 1.5, -0.06],
          [s * 0.19, 1.56, -0.03],
          [s * 0.196, 1.63, 0.0]
        ],
        0.008,
        '#8d9498',
        CHE
      );
      const w = wA(s, false);
      n.naramenik(s, 2, bi, { R: 0.1, sir: 0.112, rez: 0, lem: or });
      // vroubkované klouby skafandru
      for (const t of [0.24, 0.265, 0.29, 0.315]) kruh(n, s, t, 0.017, bi, w);
      kruh(n, s, 0.47, 0.012, or, w);
      n.trubka(
        [
          [s * 0.06, 1.2, 0.2],
          [s * 0.17, 1.13, 0.2],
          [s * 0.225, 1.22, 0.08],
          [s * 0.19, 1.34, -0.11]
        ],
        0.017,
        '#7f878a',
        wT,
        LATKY.RU
      );
    }
    const z = n.S.vest ? 0.075 : 0.045;
    n.krabicka(0, 1.11, z, 0.19, 0.15, 0.07, '#8d9498', LATKY.ME);
    n.krabicka(0, 1.215, z + 0.038, 0.13, 0.02, 0.012, or, LATKY.PL);
    for (const [i, c] of ['#ffb347', '#8fe08a', '#8fc7ff'].entries()) n.kulka(...n.na(-0.2 + i * 0.2, 1.165, z + 0.045), 0.0145, c, wT, 2);
    if (!n.bat) {
      n.krabicka(PI, 1.06, 0.07, 0.26, 0.34, 0.12, bi, LATKY.WO, 0, CHE);
      for (const s of [-1, 1]) {
        g.push().t(s * 0.075, 1.02, -0.32);
        g.part(
          LATKY.ME,
          CHE,
          g =>
            g.lathe(
              [
                [0.02, 0],
                [0.047, 0.02],
                [0.047, 0.36],
                [0.02, 0.4]
              ],
              s > 0 ? '#aeb5b8' : or,
              { seg: 10, ao: 0 }
            ),
          0.8
        );
        g.pop();
      }
      n.lampa(0, 1.45, -0.27, PI, 0, 0.026, CHE, 1.8, '#ff6a3a');
    }
    n.opasek('#6d6a60', 0.034, '#aeb5b8');
    n.pasVys(n.H.y0 + 0.012, 0.07, 0.008, bi);
  },
  /** Střední Asie: ramena zvednutá jako okap čajovny, ikatový plášť a zrcátka. */
  asie(n) {
    const { g } = n,
      br = n.mt.kov;
    n.plast(DLOUHY, 1.75, n.mt.l, LATKY.VS, n.mt.r, { lem: 0.16 });
    // ikatové jazyky po plášti
    for (const s of [-1, 1]) {
      const w = wA(s, false);
      for (let i = 2; i >= 0; i--)
        n.plech(
          (u, v, q) => {
            const e = min(1, u * 6, (1 - u) * 6, v * 4, (1 - v) * 4),
              x = 0.13 + u * (0.21 - i * 0.02);
            q.set(
              s * x,
              1.452 - i * 0.045 + Math.pow(max(0, u), 2.4) * (0.155 - i * 0.03) + 0.012 * e,
              -0.012 + lerp(-0.125, 0.125, v) * (1 - 0.62 * u * u)
            );
          },
          7,
          4,
          w,
          i === 0 ? br : dark(br, 0.72),
          { rez: 0.05, flip: s < 0, lem: '#f3d48a' }
        );
      n.kulka(s * 0.352, 1.625, -0.012, 0.02, n.mt.sv, w, 2);
      // zrcátka na šňůrách
      for (let i = 0; i < 4; i++) {
        const [x, y, z] = n.na(s * (0.24 + i * 0.12), 1.36 - i * 0.075, 0.034 + (n.S.vest ? 0.05 : 0));
        g.push()
          .t(x, y, z)
          .ry(s * (0.24 + i * 0.12))
          .rx(PI / 2);
        g.part(
          LATKY.ME,
          wT,
          g =>
            g.lathe(
              [
                [0.023, -0.003],
                [0.026, 0.003],
                [0.018, 0.007]
              ],
              br,
              { seg: 9, ao: 0 }
            ),
          0.9
        );
        g.part(LATKY.PL, wT, g => g.at(0, 0.006, 0, g => g.cyl(0.0165, 0.0165, 0.002, '#fff0cc', { seg: 9, e: 0.8 * SV, ao: 0 })), 1);
        g.pop();
      }
    }
    // třásně na lemu pláště
    n.opasek('#8a2f3f', 0.046, br);
    n.pasVys(n.H.y0 + 0.012, 0.12, 0.008, '#3a2350');
    n.limec('#6d4a33', 0.034, 24);
  },
  /** Moskva: stožár vysílače s červeným majákem, na ramenou lampy z metra. */
  moskva(n) {
    const { g } = n,
      z = n.bat ? -0.43 : -0.24,
      ko = '#7d858b';
    n.plast(DLOUHY, 1.7, n.mt.l, LATKY.WO, n.mt.r, { lem: 0.1, mez: n.bat ? 0.62 : 0.24 });
    const h0 = 1.02,
      h1 = 2.22;
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ])
      n.trubka(
        [
          [x * 0.055, h0, z + y * 0.045],
          [x * 0.036, 1.62, z + y * 0.03],
          [x * 0.007, h1, z + y * 0.006]
        ],
        0.0065,
        ko,
        CHE,
        LATKY.ME,
        6
      );
    for (let i = 0; i < 8; i++) {
      const y = lerp(h0 + 0.05, 2.0, i / 8),
        y1 = lerp(h0 + 0.05, 2.0, (i + 1) / 8),
        k = 1 - (y - h0) / (h1 - h0),
        k1 = 1 - (y1 - h0) / (h1 - h0),
        s = i % 2 ? 1 : -1;
      for (const q of [-1, 1])
        n.trubka(
          [
            [s * 0.055 * k, y, z + q * 0.045 * k],
            [-s * 0.055 * k1, y1, z + q * 0.045 * k1]
          ],
          0.004,
          ko,
          CHE,
          LATKY.ME,
          1
        );
    }
    n.kulka(0, h1 + 0.02, z, 0.028, n.mt.sv, CHE, 2.6);
    n.kulka(0, 1.78, z, 0.017, n.mt.sv, CHE, 1.8);
    n.g.rope(
      (v, q) => q.set(sin(v * 2 * PI) * 0.1, 1.9, z + cos(v * 2 * PI) * 0.1),
      () => [0.005, 0.005],
      (v, p, q) => q.set(p.x, 0, p.z - z),
      { nu: 4, nv: 16, m: LATKY.ME, k: 0.9, w: CHE, c: '#a9863c' }
    );
    for (const s of [-1, 1]) {
      n.trubka(
        [
          [s * 0.24, 1.36, -0.1],
          [s * 0.1, 1.66, z + 0.02],
          [s * 0.02, 1.95, z]
        ],
        0.003,
        '#9aa1a6',
        CHE
      );
      // kulové lampy na mosazných patkách
      g.push().t(s * 0.225, 1.47, -0.005);
      g.part(
        LATKY.ME,
        wA(s, false),
        g =>
          g.lathe(
            [
              [0.055, 0],
              [0.05, 0.014],
              [0.026, 0.03],
              [0.03, 0.04]
            ],
            n.mt.a,
            { seg: 10, ao: 0 }
          ),
        0.85
      );
      g.part(LATKY.PL, wA(s, false), g => g.at(0, 0.08, 0, g => g.sph(0.05, '#ffdf9e', { seg: 10, e: 1.5 * SV, ao: 0 })), 0.6);
      g.pop();
      n.popruh(
        [
          [s * 0.5, 1.44],
          [s * 0.42, 1.25],
          [s * 0.4, 1.06]
        ],
        n.mt.a,
        0.012,
        0.018 + (n.S.vest ? 0.05 : 0),
        wT,
        LATKY.WO
      );
    }
    if (!n.S.vest)
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) n.kulka(...n.na(s * 0.14, 1.32 - i * 0.1, 0.022), 0.013, '#c9a24a', wT, 0, LATKY.ME);
    n.opasek('#1f1c1b', 0.032, n.mt.a);
    n.pasVys(n.H.y0 + 0.012, 0.08);
    n.limec('#2f2a28', 0.045, 40);
  }
};
/** Zub: krátký bílý kuželík dolů. */
function krystalek(n: Naradi, x: number, y: number, z: number, c: string) {
  n.vetev(
    [
      [x, y, z],
      [x, y - 0.022, z + 0.004]
    ],
    0.0055,
    0.0015,
    c,
    CHE,
    LATKY.PL,
    0,
    1
  );
}
/** Vroubek na rukávu skafandru. */
function kruh(n: Naradi, s: number, t: number, r: number, c: string, w: any) {
  const O = shP(s).addScaledVector(arD(s), t),
    b = V3(cos(AA), s * sin(AA), 0),
    R = 0.071;
  n.g.rope(
    (v, q) => {
      q.copy(O).addScaledVector(b, cos(v * 2 * PI) * R);
      q.z += sin(v * 2 * PI) * R;
    },
    () => [r * 0.7, r],
    (v, p, q) => q.subVectors(p, O),
    { nu: 5, nv: 12, m: LATKY.WO, w, c: tone(c, 0.12, 20) }
  );
}

/** Znamení pojmenovaných věcí. Zbraně je mají v tools (zbrane.ts), tady je jen to, co se nosí na těle. */
export const JMENNE: Record<string, (n: Naradi) => void> = {
  bilatma(n) {
    n.plast(DLOUHY, 1.9, '#d9dcdc', LATKY.FU, '#aeb6ba', { lem: 0, vlna: 0.05 });
    n.hune(140, 1.46, 0.46, 1.85, '#eceeee', 0.08, DLOUHY);
    n.limec('#eceeee', 0.066, 90);
  },
  kozichmatky(n) {
    SADY.vsibir(n);
  },
  hrda(n) {
    // stříbrný pás a pero na beranici
    n.vetev(
      [
        [0.1, HC.y + 0.16, HC.z + 0.1],
        [0.15, HC.y + 0.3, HC.z + 0.05],
        [0.13, HC.y + 0.44, HC.z - 0.03]
      ],
      0.013,
      0.004,
      '#c9cfd0',
      HEA,
      LATKY.HA
    );
    n.kulka(0.09, HC.y + 0.15, HC.z + 0.115, 0.021, '#7a1f1c', HEA, 0.5);
  },
  jurij(n) {
    // čára světla kolem přilby
    n.g.rope(
      (v, q) => {
        const a = (v - 0.5) * 2 * PI;
        q.set(HC.x + sin(a) * 0.14, HC.y + 0.085, HC.z + cos(a) * 0.158);
      },
      () => [0.007, 0.007],
      (v, p, q) => q.set(p.x, 0, p.z),
      { nu: 4, nv: 24, m: LATKY.PL, w: HEA, e: 1.7 * SV, c: '#bfe2ff' }
    );
    for (const s of [-1, 1]) n.lampa(HC.x + s * 0.13, HC.y + 0.1, HC.z + 0.09, s * 0.35, 0, 0.022, HEA, 2.2, '#dff0ff', '#c4bca8');
  },
  domovoj(n) {
    // měkké valenky s domečkem ze světýlek
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI;
        n.kulka(s * HIPX + sin(a) * 0.092, 0.35 + 0.02 * (i % 2), -0.004 + cos(a) * 0.094, 0.0095, '#ffc46a', wL(s), 1.8);
      }
  },
  bezedny(n) {
    const z = -(n.H.row(1.22)[2] - n.H.row(1.22)[3]) - 0.2;
    // z batohu se ven derou ranečky a svítí v něm lampa
    n.kulka(0.09, 1.44, z, 0.075, '#7a4a3a', CHE, 0, LATKY.WO, 0);
    n.kulka(-0.08, 1.46, z + 0.02, 0.068, '#5f6d7a', CHE, 0, LATKY.WO, 0);
    n.kulka(0.0, 1.53, z - 0.01, 0.06, '#a08a5e', CHE, 0, LATKY.WO, 0);
    n.lampa(0.02, 1.36, z - 0.08, PI, 0, 0.036, CHE, 1.7);
  },
  kapsar(n) {
    for (const s of [-1, 1]) kruh(n, s, 0.5, 0.011, '#c9a24a', wA(s, false));
  },
  kosile(n) {
    // čtyřlístky vyšité na vestě
    for (const [t, y] of [
      [-0.4, 1.3],
      [0.4, 1.3],
      [0, 1.2]
    ])
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4,
          [x, yy, z] = n.na(t, y, 0.05);
        n.kulka(x + sin(a) * 0.017, yy + cos(a) * 0.017, z + 0.004, 0.0155, '#4f9a55', wT, 0.35, LATKY.WO);
      }
  },
  olovo(n) {
    for (const s of [-1, 1]) n.naramenik(s, 3, '#5b6063', { R: 0.128, sir: 0.13, rez: 0.12, zved: 0.02 });
    hrud(n, '#5b6063', 0.075, 1.05, 1.42, 0.86, 0.12);
    for (const y of [1.12, 1.35]) for (const t of [-0.6, 0, 0.6]) n.kulka(...n.na(t, y, 0.09), 0.014, '#8d9498', wT, 0, LATKY.ME);
  },
  skafandr(n) {
    SADY.kazach(n);
  },
  turban(n) {
    n.kulka(HC.x, HC.y + 0.13, HC.z + 0.168, 0.027, '#b3202e', HEA, 1.3);
    n.vetev(
      [
        [0, HC.y + 0.14, HC.z + 0.16],
        [0.01, HC.y + 0.26, HC.z + 0.17],
        [0.03, HC.y + 0.37, HC.z + 0.13]
      ],
      0.016,
      0.005,
      '#e8e0c8',
      HEA,
      LATKY.HA
    );
  }
};

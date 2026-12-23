// Chemie a výbušniny: prachy, kyselina, světlice, plyn, granát, nálože, mina, past.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, brass, alu, wood, glass, liquid, label, paper, rubber, paint as pmet } from './mats';
import {
  grp,
  put,
  sub,
  lathe,
  ext,
  sweep,
  rope,
  rbox,
  surf,
  sdf,
  sd,
  cyl,
  sph,
  tor,
  cr,
  rect,
  cnv,
  txt,
  arcTxt,
  age,
  tear,
  blot,
  merge,
  move,
  hitS,
  fb,
  n3,
  rd,
  mix,
  ss,
  cl,
  mixc,
  rng,
  F,
  TAU,
  PI,
  type P3,
  type P2,
  type Geo,
  type Ctx
} from './kit';
import { lay } from './i04_zbrane';
import { blob } from './i01_jidlo';
import { pas, roj, obvod, pytlik } from './i10_suroviny';

/** Plechová nádoba s půdorysem zaobleného obdélníku: P = [odsazení od kraje, výška] zdola nahoru. */
export const nadoba = (W: number, D: number, r: number, P: P2[], n = 120, hr = 34) => {
  const O = P.map(([o]) => obvod(W - 2 * o, D - 2 * o, Math.max(0.002, r - o)));
  return surf(
    (u, v) => {
      const i = Math.round(v * (P.length - 1)),
        [x, z] = O[i](u);
      return [x, P[i][1], z];
    },
    n,
    P.length - 1,
    { cu: true, cr: hr }
  );
};
/** Oblá hromádka na zemi kolem [x0,z0]: výška v bodě a bod podle úhlu a vzdálenosti 0..1. */
const kupa = (x0: number, z0: number, a: number, b: number, h: number, s = 1) => ({
  H: (x: number, z: number) => h * Math.pow(cl(1 - ((x - x0) / a) ** 2 - ((z - z0) / b) ** 2), 1.15) * (0.8 + 0.4 * n3(x * 4 + s, z * 4)),
  P: (t: number, k: number): P2 => {
    const w = 1 + 0.08 * Math.sin(t * 3 + s) + 0.05 * Math.sin(t * 5 + 2 * s);
    return [x0 + Math.cos(t) * a * k * w, z0 + Math.sin(t) * b * k * w];
  }
});
type Kupa = ReturnType<typeof kupa>;
const kupaG = (K: Kupa) =>
  surf(
    (u, v) => {
      const [x, z] = K.P(u * TAU, v);
      return [x, K.H(x, z) + 0.002, z];
    },
    60,
    18,
    { cu: true }
  );
/** Výstražný trojúhelník s lebkou. */
const lebka = (c: Ctx, x: number, y: number, s: number, col: string, bg: string) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = c.strokeStyle = col;
  c.lineWidth = 15;
  for (const q of [-1, 1]) {
    c.beginPath();
    c.moveTo(-88 * q, 18);
    c.lineTo(88 * q, 92);
    c.stroke();
    for (const [a, b] of [
      [-88 * q, 18],
      [88 * q, 92]
    ])
      for (const d of [-9, 9]) {
        c.beginPath();
        c.arc(a, b + d, 12, 0, TAU);
        c.fill();
      }
  }
  c.beginPath();
  c.ellipse(0, -28, 62, 58, 0, 0, TAU);
  c.fill();
  c.fillRect(-34, 14, 68, 38);
  c.fillStyle = bg;
  for (const q of [-1, 1]) {
    c.beginPath();
    c.ellipse(q * 25, -22, 17, 19, 0, 0, TAU);
    c.fill();
  }
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(-9, 14);
  c.lineTo(9, 14);
  c.fill();
  for (const q of [-14, 0, 14]) c.fillRect(q - 2.5, 28, 5, 26);
  c.restore();
};

I.prach = () => {
  const g = grp(),
    r = rng(21),
    a = sub(g, [-0.12, 0, -0.2], [0, -0.05, 0]),
    W = 1.36,
    D = 0.66,
    H = 1.3,
    ob = obvod(W, D, 0.2),
    pl = pmet('#9a3320', { w: 0.6, ru: 0.22, sc: 0.5 });
  put(
    a,
    nadoba(W, D, 0.2, [
      [0.33, 0.01],
      [0.03, 0],
      [0, 0.02],
      [0, 0.06],
      [0.02, 0.08],
      [0.02, H - 0.1],
      [0, H - 0.08],
      [0, H - 0.02],
      [0.03, H],
      [0.05, H - 0.02],
      [0.1, H + 0.02],
      [0.33, H + 0.06]
    ]),
    pl
  );
  // potisk: letící kachna
  const L = cnv(2000, 900, (c, w, h) => {
    c.fillStyle = '#9a3320';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8d8ac';
    c.fillRect(0, h * 0.07, w, h * 0.5);
    c.fillStyle = '#1c1916';
    c.fillRect(0, h * 0.6, w, h * 0.012);
    c.save();
    c.translate(w / 2, h * 0.215);
    c.scale(1.12, 1.12);
    c.fillStyle = '#1c1916';
    c.beginPath();
    c.moveTo(-190, 22);
    c.quadraticCurveTo(-175, -2, -140, -6);
    c.quadraticCurveTo(-100, 6, -62, 2);
    c.quadraticCurveTo(-50, -70, 30, -118);
    c.quadraticCurveTo(20, -50, 40, -2);
    c.quadraticCurveTo(110, 6, 175, 34);
    c.quadraticCurveTo(100, 62, 20, 54);
    c.quadraticCurveTo(30, 90, 92, 118);
    c.quadraticCurveTo(-20, 110, -46, 44);
    c.quadraticCurveTo(-100, 34, -140, 26);
    c.quadraticCurveTo(-165, 30, -190, 22);
    c.fill();
    c.restore();
    txt(c, 'ПОРОХ', w / 2, h * 0.445, 235, '#9a3320', { f: F.r, max: 900, sp: 10 });
    txt(c, 'ОХОТНИЧИЙ ДЫМНЫЙ', w / 2, h * 0.7, 108, '#e8d8ac', { f: F.o, w: 700, max: 960 });
    txt(c, 'нетто 250 г · беречь от огня', w / 2, h * 0.86, 84, '#e8d8ac', { f: F.n, b: true, max: 900 });
    age(c, w, h, 83, { st: 4, scr: 40, fade: 0.3, edge: 0.2, holes: 5 });
  });
  put(
    a,
    surf(
      (u, v) => {
        const [x, z] = ob((u - 0.5) * 0.66),
          k = 1 - 0.016 / Math.hypot(x, z);
        return [x * k, 0.09 + v * (H - 0.2), z * k];
      },
      90,
      4
    ),
    label(L, { r: 0.42, coat: 0.3, coatR: 0.2, b: 0 })
  );
  // hrdlo se závitem, sundaný uzávěr
  put(
    a,
    lathe(
      [
        [0.17, H + 0.01],
        [0.165, H + 0.07, 0.02],
        [0.135, H + 0.09, 0.01],
        ...Array.from({ length: 9 }, (_, i) => [0.135 + (i % 2) * 0.012, H + 0.1 + i * 0.014]),
        [0.135, H + 0.24, 0.01],
        [0.11, H + 0.24, 0.01],
        [0.11, H + 0.05],
        [0, H + 0.05]
      ],
      { seg: 60 }
    ),
    mod(brass, { d: 0.5 }),
    [0.32, 0, 0]
  );
  const uz = lathe(
    [
      [0, 0.17],
      [0.15, 0.17, 0.02],
      [0.17, 0.15, 0.01],
      [0.17, 0.01, 0.01],
      [0.145, 0, 0.01],
      [0.14, 0.12],
      [0, 0.12]
    ],
    { seg: 60 }
  );
  put(g, uz, mod(brass, { b: 7, bs: 60, ba: 0.25 }), [0.98, 0.1, 0.52], [1.15, 0.3, -0.5]);
  // vysypaná zrnka
  const K = kupa(0.14, 0.62, 0.74, 0.36, 0.24, 2),
    zm = M({ c: '#1e1f22', r: 0.4, coat: 0.4, coatR: 0.2, va: 0.4, d: 0.1 });
  put(g, kupaG(K), M({ c: '#101012', r: 0.9 }));
  put(
    g,
    roj(blob(1, 3, 0.3, 1.4, 6), 760, i => {
      const [x, z] = K.P(r() * TAU, i < 640 ? Math.sqrt(r()) : r.f(1, 1.5));
      return [[x, K.H(x, z) + 0.012, z], [r() * 6, r() * 6, 0], r.f(0.017, 0.034)];
    }),
    zm
  );
  return { g, v: { az: 12, el: 24 } };
};

I.ledek = () => {
  const g = grp(),
    r = rng(29),
    b = sub(g, [-0.06, 0, -0.14], [0, -0.05, 0]),
    pm = paper('#b89a68', { ba: 0.3, bs: 4, d: 0.5 }),
    W = 1.36,
    H = 1.5,
    D = 0.78;
  const L = cnv(1000, 1100, (c, w, h) => {
    c.fillStyle = '#b89a68';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2f6b3c';
    c.fillRect(0, h * 0.11, w, h * 0.035);
    c.fillRect(0, h * 0.9, w, h * 0.05);
    // klíček v kruhu
    c.beginPath();
    c.arc(w / 2, h * 0.31, 138, 0, TAU);
    c.fill();
    c.fillStyle = c.strokeStyle = '#d9c391';
    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(w / 2, h * 0.41);
    c.quadraticCurveTo(w / 2 - 12, h * 0.34, w / 2, h * 0.29);
    c.stroke();
    for (const q of [-1, 1]) {
      c.beginPath();
      c.moveTo(w / 2, h * 0.31);
      c.quadraticCurveTo(w / 2 + q * 14, h * 0.215, w / 2 + q * 108, h * 0.225);
      c.quadraticCurveTo(w / 2 + q * 96, h * 0.315, w / 2, h * 0.31);
      c.fill();
    }
    c.fillStyle = '#23201b';
    txt(c, 'СЕЛИТРА', w / 2, h * 0.56, 230, '#23201b', { f: F.r, max: 880 });
    txt(c, 'АММИАЧНАЯ', w / 2, h * 0.7, 128, '#2f6b3c', { f: F.o, w: 700, max: 760, sp: 8 });
    txt(c, 'удобрение · 10 кг', w / 2, h * 0.815, 96, '#23201b', { f: F.n, b: true, max: 720 });
    age(c, w, h, 44, { st: 3, scr: 20, fade: 0.4, edge: 0.3, fold: 4 });
  });
  pytlik(b, W, H, D, pm, L, 3, 0);
  // zašitý vršek
  const vr = (x: number, y: number): P3 => [x, y, 0.03 * Math.sin(x * 5 + 1) + 0.012 * Math.sin(x * 17)];
  put(
    b,
    surf(
      (u, v) => {
        const p = vr((u - 0.5) * W * (0.97 + 0.05 * v), H - 0.05 + v * 0.24 + 0.02 * Math.sin(u * 9));
        return [p[0], p[1], p[2] + 0.02];
      },
      60,
      4,
      { th: 0.04, cr: 30 }
    ),
    pm
  );
  const ni = M({ c: '#d8d0bc', r: 1, b: 14, bs: 40, ba: 0.4 }),
    S = Array.from({ length: 49 }, (_, i) => {
      const x = (i / 48 - 0.5) * W * 0.98,
        p = vr(x, H + 0.075 + (i % 2) * 0.05);
      return [p[0], p[1], p[2] + 0.032] as P3;
    });
  put(b, sweep(S, 0.014, { rs: 6 }), ni);
  put(
    b,
    rope(
      cr(
        [
          [W * 0.49, H + 0.1, 0.05],
          [W * 0.56, H + 0.06, 0.12],
          [W * 0.55, H - 0.12, 0.2],
          [W * 0.59, H - 0.26, 0.22]
        ],
        20
      ),
      0.018,
      { n: 2 }
    ),
    ni
  );
  // bílé kuličky z natrženého rohu
  const K = kupa(0.44, 0.62, 0.6, 0.36, 0.26, 4);
  put(g, kupaG(K), M({ c: '#cfc8b8', r: 0.9 }));
  put(
    g,
    roj(sph(1, 7), 620, i => {
      const [x, z] = K.P(r() * TAU, i < 540 ? Math.sqrt(r()) : r.f(1, 1.4));
      return [[x, K.H(x, z) + 0.015, z], [0, 0, 0], r.f(0.022, 0.036)];
    }),
    M({ c: '#f3f0e8', r: 0.45, coat: 0.3, coatR: 0.2, va: 0.12, d: 0.1 })
  );
  return { g, v: { az: 14, el: 21 } };
};

/** Krystal: dvojjehlan ze šikmých rovin s uříznutými špičkami. */
const krystal = (seed: number) => {
  const r = rng(seed * 31 + 7),
    P: number[][] = [];
  for (const sy of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) * (PI / 2) + r.f(-0.22, 0.22),
        y = sy * r.f(0.3, 0.5),
        q = Math.sqrt(1 - y * y);
      P.push([Math.cos(a) * q, y, Math.sin(a) * q, r.f(0.25, 0.33)]);
    }
  P.push([r.f(-0.3, 0.3), 1, r.f(-0.3, 0.3), r.f(0.42, 0.62)], [0.1, -1, 0, r.f(0.4, 0.6)]);
  return sdf(
    (x, y, z) => {
      let d = -9;
      for (const [a, b, c, h] of P) d = Math.max(d, a * x + b * y + c * z - h);
      return d + 0.012 * (fb(x * 5 + seed, y * 5, z * 5, 2) - 0.5);
    },
    [-0.5, -0.72, -0.5, 0.5, 0.72, 0.5],
    22
  );
};

I.sira = () => {
  const g = grp(),
    r = rng(12),
    R = 0.98;
  // smaltovaná miska s modrým okrajem
  const sm = pmet('#e9e6dc', { r: 0.25, coat: 0.7, coatR: 0.08, w: 0.35, wc: '#23262c', wr: 0.6, wm: 0, ru: 0.06, sc: 0.2, va: 0.12, ba: 0.04 });
  put(
    g,
    lathe(
      [
        [0, 0.03],
        [0.46, 0.03],
        [0.5, 0, 0.02],
        [0.55, 0.03, 0.02],
        [0.78, 0.2, 0.16],
        [R - 0.04, 0.46, 0.05],
        [R - 0.07, 0.47, 0.02],
        [0.7, 0.2, 0.14],
        [0, 0.12]
      ],
      { seg: 110 }
    ),
    sm
  );
  put(
    g,
    tor(R - 0.035, 0.034, 110, 12),
    pmet('#24508f', { r: 0.25, coat: 0.7, coatR: 0.08, w: 0.5, wc: '#23262c', wm: 0, ru: 0.1, sc: 0.2 }),
    [0, 0.465, 0],
    [PI / 2, 0, 0]
  );
  // krystaly na žlutém prachu
  const zl = (c: string) => M({ c, r: 0.3, coat: 0.65, coatR: 0.1, va: 0.3, b: 1, bs: 9, ba: 0.1, d: 0.05, dc: '#8a6a10', sh: 0.2, shc: '#fff29a' }),
    m = [zl('#edc51c'), zl('#f4d63c'), zl('#dfae12')],
    K = [1, 2, 3, 4, 5].map(krystal);
  const H = (q: number) => 0.34 + 0.24 * (1 - (q / 0.8) ** 2);
  put(
    g,
    surf(
      (u, v) => {
        const q = v * 0.86,
          x = Math.sin(u * TAU) * q,
          z = Math.cos(u * TAU) * q;
        return [x, H(q) - 0.04 + 0.05 * (fb(x * 6, z * 6, 1, 3) - 0.5), z];
      },
      70,
      16,
      { cu: true }
    ),
    M({ c: '#d9ae16', r: 0.9, b: 1, bs: 40, ba: 0.4 })
  );
  const N = 25;
  for (let i = 0; i < N; i++) {
    const q = 0.7 * Math.sqrt((i + 0.3) / N),
      t = i * 2.39996 + 0.5,
      s = mix(0.56, 0.4, i / N) * r.f(0.85, 1.15);
    put(g, K[i % 5], m[i % 3], [Math.sin(t) * q, H(q) + s * 0.24, Math.cos(t) * q], [r.f(-0.7, 0.7), r() * 6, r.f(-0.7, 0.7)], s, { seed: i });
  }
  for (const [x, z, s] of [
    [-0.78, 0.86, 0.3],
    [-0.5, 1.02, 0.2],
    [0.72, 0.92, 0.34],
    [0.98, 0.72, 0.17]
  ])
    put(g, K[Math.round(s * 30) % 5], m[1], [x, s * 0.34, z], [0.5, x * 5, 0.8], s);
  put(
    g,
    roj(blob(1, 2, 0.3, 1.4, 6), 60, () => [[r.f(-0.9, 1.05), 0.008, r.f(0.7, 1.1)], [r() * 6, 0, 0], r.f(0.008, 0.022)]),
    m[0]
  );
  return { g, v: { az: 0, el: 36 } };
};

I.kourovka = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 0.1, -0.1]),
    r = rng(17),
    R = 0.46,
    H = 1.42,
    izo = M({ c: '#2257a8', r: 0.32, coat: 0.45, coatR: 0.14, va: 0.2, b: 5, bs: 4, ba: 0.16, w: 0.2, wc: '#6f93c4', wm: 0, d: 0.35, sc: 0.3 });
  // tuba z lepenky vinutá do spirály
  put(
    a,
    lathe(
      [
        [0, 0],
        [R - 0.01, 0, 0.02],
        ...Array.from({ length: 20 }, (_, i) => [R, 0.03 + (i * (H - 0.06)) / 19]),
        [R - 0.01, H, 0.015],
        [R - 0.06, H, 0.012],
        [R - 0.065, H - 0.1],
        [0, H - 0.1]
      ],
      { seg: 100 }
    ),
    paper('#a8845a', { bs: 10, ba: 0.1, pat: 3, c2: '#8f6d45', pa: 0.2, ps: 1.2, d: 0.5 })
  );
  const sev = Array.from({ length: 90 }, (_, i) => {
    const t = (i / 89) * 2.6 * TAU;
    return [Math.sin(t) * (R + 0.001), 0.03 + (i / 89) * (H - 0.06), Math.cos(t) * (R + 0.001)] as P3;
  });
  put(a, sweep(sev, 0.008, { rs: 5 }), M({ c: '#6f5232', r: 1 }));
  // sádrová zátka
  put(
    a,
    surf(
      (u, v) => {
        const q = v * (R - 0.055),
          t = u * TAU;
        return [Math.sin(t) * q, H - 0.06 + 0.05 * (fb(Math.sin(t) * q * 6, Math.cos(t) * q * 6, 2, 3) - 0.3) + 0.05 * (1 - v), Math.cos(t) * q];
      },
      50,
      12,
      { cu: true }
    ),
    M({ c: '#cfc8b6', r: 0.95, va: 0.3, b: 1, bs: 24, ba: 0.4, d: 0.5 })
  );
  // modrá páska: spirálové závity dole i nahoře, odchlíplý konec
  const pask = (y0: number, n: number, k: number, s: number) =>
    surf(
      (u, v) => {
        const t = u * n * TAU + s;
        return [
          Math.sin(t) * (R + 0.008 + 0.008 * u + 0.004 * Math.sin(v * PI)),
          y0 + u * n * k + (v - 0.5) * 0.2 + 0.012 * Math.sin(t * 2 + s),
          Math.cos(t) * (R + 0.008 + 0.008 * u + 0.004 * Math.sin(v * PI))
        ];
      },
      Math.round(n * 60),
      4,
      { th: 0.007, cr: 50 }
    );
  put(a, pask(0.13, 2.3, 0.035, 1), izo);
  put(a, pask(H - 0.27, 2.6, 0.045, 2), izo);
  // nápis na leukoplasti
  const L = cnv(1000, 620, (c, w, h) => {
    c.fillStyle = '#e3d8bd';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(120,96,60,.16)';
    for (let i = 0; i < 60; i++) c.fillRect(0, (i * h) / 60, w, 2);
    c.strokeStyle = '#1d1c1b';
    c.lineWidth = 62;
    // psáno štětcem: Д Ы М
    const ln = (P: number[][]) => {
      c.beginPath();
      P.forEach(([x, y]) => c.lineTo(x * w, y * h));
      c.stroke();
    };
    ln([
      [0.07, 0.86],
      [0.08, 0.7],
      [0.33, 0.69],
      [0.345, 0.87]
    ]);
    ln([
      [0.13, 0.68],
      [0.2, 0.18],
      [0.29, 0.2],
      [0.3, 0.68]
    ]);
    ln([
      [0.42, 0.2],
      [0.415, 0.76],
      [0.53, 0.74],
      [0.55, 0.55],
      [0.42, 0.48]
    ]);
    ln([
      [0.635, 0.19],
      [0.63, 0.78]
    ]);
    ln([
      [0.715, 0.8],
      [0.735, 0.2],
      [0.82, 0.55],
      [0.915, 0.18],
      [0.93, 0.8]
    ]);
    age(c, w, h, 27, { st: 4, scr: 0, fade: 0.4, edge: 0.5 });
    tear(c, w, h, 'l', 0.03, 3);
    tear(c, w, h, 'r', 0.04, 5);
  });
  put(a, pas(R + 0.012, 1.85, 0.37, 0.95, { a0: 0.04, roh: 0.02 }), label(L), [0, 0, 0], [0, 0, 0.03]);
  // doutnák se žhavým koncem
  const C = cr(
    [
      [0.05, H - 0.1, 0.05],
      [0.06, H + 0.12, 0.06],
      [0.2, H + 0.36, 0.1],
      [0.46, H + 0.42, 0.1],
      [0.6, H + 0.26, 0.12],
      [0.8, H + 0.24, 0.12],
      [0.94, H + 0.4, 0.1]
    ],
    60
  );
  put(a, rope(C, 0.036, { n: 3 }), M({ c: '#6e7a52', r: 0.95, b: 14, bs: 40, ba: 0.4, d: 0.4 }));
  const E = C[60];
  put(a, blob(0.05, 4, 0.3, 1.5, 14), M({ c: '#1c1816', r: 0.9, e: '#ff5a14', ei: 2.2 }), [E.x, E.y, E.z]);
  put(
    a,
    roj(sph(1, 6), 16, () => [[E.x + r.f(-0.14, 0.2), E.y + r.f(-0.08, 0.24), E.z + r.f(-0.1, 0.1)], [0, 0, 0], r.f(0.007, 0.015)]),
    M({ c: '#ffb040', e: '#ff8a20', ei: 4 })
  );
  return { g, v: { az: 0, el: 22 } };
};

I.kyselina = () => {
  const g = grp(),
    r = rng(33);
  put(
    g,
    lathe(
      [
        [0, 0.05],
        [0.4, 0.04, 0.04],
        [0.52, 0, 0.05],
        [0.6, 0.08, 0.08],
        [0.6, 0.98, 0.26],
        [0.21, 1.28, 0.14],
        [0.2, 1.46],
        [0.29, 1.49, 0.025],
        [0.29, 1.56, 0.03],
        [0.17, 1.57, 0.02],
        [0.15, 1.3]
      ],
      { seg: 100, cr: 60 }
    ),
    glass('#a85a1c', { r: 0.03 })
  );
  put(
    g,
    lathe(
      [
        [0, 0.09],
        [0.48, 0.09, 0.05],
        [0.56, 0.15, 0.06],
        [0.56, 0.86],
        [0, 0.86]
      ],
      { seg: 80, cr: 60 }
    ),
    liquid([0.5, 1.5, 3.2], { c: '#e0a050' })
  );
  // zabroušená zátka s plochou hlavou
  const zt = glass('#b8752e', { r: 0.12 });
  put(g, cyl(0.15, 0.3, 0.02, { r2: 0.17, seg: 50 }), mod(zt, { r: 0.35 }), [0, 1.44, 0]);
  put(
    g,
    lathe(
      [
        [0, 1.57],
        [0.12, 1.58, 0.03],
        [0.09, 1.66, 0.04],
        [0.25, 1.75, 0.06],
        [0.27, 1.85, 0.05],
        [0.2, 1.96, 0.06],
        [0, 1.98]
      ],
      { seg: 8, cr: 20 }
    ),
    M({ c: '#8a4a18', r: 0.12, coat: 1, coatR: 0.05, va: 0.2, d: 0.1, sh: 0.1, shc: '#e8a860' })
  );
  const L = cnv(1300, 900, (c, w, h) => {
    c.fillStyle = '#e6b122';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1d1a16';
    c.lineWidth = 20;
    c.strokeRect(30, 30, w - 60, h - 60);
    c.save();
    c.beginPath();
    c.rect(30, h * 0.83, w - 60, h * 0.13);
    c.clip();
    c.fillStyle = '#1d1a16';
    c.fillRect(0, h * 0.83, w, h * 0.2);
    c.fillStyle = '#e6b122';
    for (let i = -2; i < 20; i++) {
      c.beginPath();
      c.moveTo(i * 110, h);
      c.lineTo(i * 110 + 90, h * 0.8);
      c.lineTo(i * 110 + 145, h * 0.8);
      c.lineTo(i * 110 + 55, h);
      c.fill();
    }
    c.restore();
    lebka(c, w / 2, h * 0.245, 1.42, '#1d1a16', '#e6b122');
    txt(c, 'КИСЛОТА', w / 2, h * 0.565, 235, '#a81d14', { f: F.r, max: 900 });
    txt(c, 'СЕРНАЯ 96%', w / 2, h * 0.745, 104, '#1d1a16', { f: F.o, w: 700, max: 800 });
    age(c, w, h, 58, { st: 4, scr: 14, fade: 0.3, edge: 0.5, col: '#5a2a10' });
    c.globalCompositeOperation = 'destination-out';
    for (const [x, y, q] of [
      [0.27, 0.0, 70],
      [0.31, 0.08, 46],
      [0.29, 0.19, 34],
      [0.3, 0.27, 20]
    ])
      blot(c, w * x, h * y, q, '#000', x * 40, 0.4);
  });
  put(
    g,
    pas(() => 0.602, 2.5, 0.17, 0.94, { roh: 0.012 }),
    label(L)
  );
  // stékající kapky a loužička
  const kap = M({ c: '#7a4a14', r: 0.06, coat: 1, coatR: 0.03, d: 0, al: 1 });
  for (const [t, y0, y1, q] of [
    [-0.53, 1.0, 0.66, 0.026],
    [0.75, 1.04, 0.95, 0.022]
  ]) {
    const P: P3[] = Array.from({ length: 12 }, (_, i) => {
      const y = mix(y0, y1, i / 11),
        R = 0.602 - 0.12 * ss(0.9, 1.1, y) * 1.2;
      return [Math.sin(t) * R, y, Math.cos(t) * R];
    });
    put(g, sweep(P, q, { rs: 8, cap: 'round', s: k => 0.6 + 0.8 * k * k }), kap);
  }
  put(
    g,
    surf(
      (u, v) => {
        const t = u * TAU,
          k = v * (1 + 0.22 * Math.sin(t * 3 + 1) + 0.1 * Math.sin(t * 7));
        return [0.62 + Math.cos(t) * k * 0.26, 0.004 + 0.022 * Math.pow(1 - v * v, 0.5), 0.62 + Math.sin(t) * k * 0.15];
      },
      50,
      10,
      { cu: true }
    ),
    kap
  );
  put(
    g,
    roj(sph(1, 10), 5, i => [
      [0.3 + i * 0.16 + r.f(-0.05, 0.05), 0.004, 0.78 + r.f(-0.04, 0.08)],
      [0, 0, 0],
      [0.03, 0.014, 0.022]
    ]),
    kap
  );
  return { g, v: { az: 4, el: 18, q: 1.7, ground: '#a8743c' } as any };
};

I.svetlice = () => {
  const g = grp(),
    a = lay(g, 44, 0.28),
    R = 0.27;
  // papírová tuba, osa podél x
  const L = cnv(2000, 1000, (c, w, h) => {
    c.fillStyle = '#bf2a1c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#eadfc2';
    c.fillRect(w * 0.2, 0, w * 0.56, h);
    c.fillStyle = '#1e1a17';
    c.fillRect(w * 0.185, 0, w * 0.012, h);
    c.fillRect(w * 0.763, 0, w * 0.012, h);
    c.fillStyle = '#eadfc2';
    for (const x of [0.06, 0.1, 0.84, 0.88, 0.92]) c.fillRect(w * x, 0, w * 0.014, h);
    txt(c, 'СИГНАЛ', w * 0.48, h * 0.44, 270, '#bf2a1c', { f: F.r, max: w * 0.5, sp: 10 });
    txt(c, 'РАКЕТА · красный огонь', w * 0.48, h * 0.63, 118, '#1e1a17', { f: F.o, w: 700, max: w * 0.5 });
    // šipka výstřelu
    c.fillStyle = '#1e1a17';
    c.fillRect(w * 0.27, h * 0.77, w * 0.32, 26);
    c.beginPath();
    c.moveTo(w * 0.69, h * 0.77 + 13);
    c.lineTo(w * 0.59, h * 0.71);
    c.lineTo(w * 0.59, h * 0.86);
    c.fill();
    age(c, w, h, 61, { st: 5, scr: 40, fade: 0.35, edge: 0.2, holes: 12 });
  });
  const val = (x0: number, x1: number, q: number, b0 = -PI - 0.4, b1 = PI - 0.4) =>
    surf(
      (u, v) => {
        const t = mix(b0, b1, v);
        return [mix(x0, x1, u), Math.sin(t) * q, Math.cos(t) * q];
      },
      6,
      60,
      { cv: b1 - b0 > 6 }
    );
  const T = lathe(
    [
      [0, -1.1],
      [R, -1.1, 0.02],
      [R, 1.16, 0.015],
      [R - 0.035, 1.16, 0.012],
      [R - 0.04, 1.06],
      [0, 1.06]
    ],
    { seg: 70 }
  );
  put(a, T, paper('#c8a878', { bs: 9 }), [0, 0, 0], [0, 0, -PI / 2]);
  put(a, val(-0.98, 1.13, R + 0.003), label(L, { r: 0.6, coat: 0.15 }));
  // čelo: vosková zátka
  put(
    a,
    lathe(
      [
        [0, 0.05],
        [0.1, 0.045],
        [0.19, 0.02, 0.02],
        [0.232, 0]
      ],
      { seg: 40 }
    ),
    M({ c: '#a81f16', r: 0.35, coat: 0.5, va: 0.3 }),
    [1.06, 0, 0],
    [0, 0, -PI / 2]
  );
  // hliníková patka s vroubkováním, uvnitř provázek s kroužkem
  put(
    a,
    lathe(
      [
        [0, -1.24],
        [0.09, -1.24],
        [0.1, -1.36, 0.01],
        [R - 0.03, -1.36, 0.015],
        [R + 0.03, -1.33, 0.02],
        [R + 0.03, -1.02, 0.02],
        [R, -1.0]
      ],
      { seg: 80 }
    ),
    mod(alu, { b: 7, bs: 34, ba: 0.4, sc: 0.6 }),
    [0, 0, 0],
    [0, 0, -PI / 2]
  );
  put(a, cyl(0.1, 0.02, 0.004), M({ c: '#171513', r: 0.9 }), [-1.355, 0, 0], [0, 0, PI / 2]);
  const C = cr(
    [
      [-1.26, 0, 0],
      [-1.5, -0.03, 0.02],
      [-1.56, -0.26, -0.12],
      [-1.28, -0.42, -0.22],
      [-0.94, -0.44, -0.22],
      [-0.72, -0.62, -0.23],
      [-0.42, -0.62, -0.23]
    ],
    60
  );
  put(a, rope(C, 0.028, { n: 3 }), M({ c: '#e2d7ba', r: 0.95, b: 14, bs: 40, ba: 0.4, d: 0.4 }));
  put(a, tor(0.15, 0.03, 50, 12), mod(steel, { r: 0.25 }), [-0.26, -0.62, -0.22], [0.12, 0.1, 0]);
  return { g, v: { az: 0, el: 60 } };
};

I.plyn = () => {
  const g = grp(),
    R = 0.56,
    kov = pmet('#7f8a8c', { w: 0.6, ru: 0.24, sc: 0.6, wc: '#b9bdbc', d: 0.55 });
  put(
    g,
    lathe(
      [
        [0, 0.06],
        [0.4, 0.06],
        [0.42, 0, 0.015],
        [0.47, 0, 0.015],
        [0.47, 0.09, 0.02],
        [R, 0.2, 0.1],
        [R, 0.72],
        [R + 0.012, 0.735, 0.01],
        [R, 0.75],
        [R, 1.12, 0.3],
        [0.2, 1.42, 0.12],
        [0.17, 1.46],
        [0, 1.46]
      ],
      { seg: 110 }
    ),
    kov
  );
  // žlutý pruh s nápisem
  const L = cnv(1600, 520, (c, w, h) => {
    c.fillStyle = '#e8b51c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d1b18';
    c.fillRect(0, h * 0.05, w, 16);
    c.fillRect(0, h * 0.92, w, 16);
    txt(c, 'ГАЗ', w * 0.5, h * 0.52, 360, '#1d1b18', { f: F.r, sp: 14, max: 560 });
    for (const s of [-1, 1]) {
      // plamínek
      c.save();
      c.translate(w * (0.5 + s * 0.27), h * 0.53);
      c.fillStyle = '#b3241a';
      c.beginPath();
      c.moveTo(0, -150);
      c.bezierCurveTo(30, -70, 100, -30, 92, 60);
      c.bezierCurveTo(86, 130, 40, 150, 0, 150);
      c.bezierCurveTo(-40, 150, -92, 130, -92, 60);
      c.bezierCurveTo(-92, 0, -50, -20, -44, -70);
      c.bezierCurveTo(-20, -50, -14, -40, -10, -20);
      c.bezierCurveTo(14, -60, 6, -110, 0, -150);
      c.fill();
      c.restore();
    }
    age(c, w, h, 72, { st: 3, scr: 60, fade: 0.25, edge: 0.15, holes: 5 });
  });
  put(g, pas(R + 0.003, 3.3, 0.36, 0.7, { m: 2 }), label(L, { r: 0.42, coat: 0.3, coatR: 0.2, b: 0 }));
  put(g, pas(R + 0.002, TAU, 0.36, 0.7, { m: 2 }), pmet('#e8b51c', { w: 0.6, ru: 0.15 }));
  // ventil: tělo, vývod se závitem, vroubkované kolečko
  const ms = mod(brass, { d: 0.5, sc: 0.5 });
  put(
    g,
    lathe(
      [
        [0.21, 1.4],
        [0.21, 1.5, 0.02],
        [0.13, 1.52, 0.02],
        [0.13, 1.62, 0.01],
        [0.16, 1.63, 0.01],
        [0.16, 1.78, 0.02],
        [0.08, 1.8, 0.02],
        [0.06, 1.95],
        [0, 1.95]
      ],
      { seg: 60 }
    ),
    ms
  );
  put(
    g,
    lathe(
      [
        [0, 0],
        [0.1, 0],
        [0.1, 0.16, 0.01],
        ...Array.from({ length: 9 }, (_, i) => [0.085 + (i % 2) * 0.014, 0.17 + i * 0.016]),
        [0.085, 0.33, 0.01],
        [0.055, 0.33],
        [0.05, 0.24],
        [0, 0.24]
      ],
      { seg: 50 }
    ),
    ms,
    [0.08, 1.7, 0.03],
    [PI / 2 - 0.1, 0, -1.0, 'YXZ'] as any
  );
  const kol = sdf(
    (x, y, z) => {
      const q = Math.hypot(x, z),
        t = Math.atan2(x, z),
        d = sd.tor ? Math.hypot(Math.max(0, Math.abs(q - 0.27) - 0.015), y) - 0.05 - 0.018 * Math.cos(t * 8) : 0,
        s = Math.max(Math.abs(y) - 0.022, q - 0.28, Math.min(Math.abs(Math.sin(t * 1.5 + 0.4)) * q, 9) - 0.04);
      return sd.u(sd.u(d, s, 0.03), sd.cyl(x, y, z, 0.085, 0.05, 0.02), 0.03);
    },
    [-0.36, -0.09, -0.36, 0.36, 0.09, 0.36],
    64
  );
  put(g, kol, pmet('#b02a1c', { w: 0.7, ru: 0.12 }), [0, 1.95, 0], [0.05, 0.4, 0.04]);
  put(g, cyl(0.05, 0.05, 0.012, { seg: 6 }), steel, [0, 2.01, 0]);
  return { g, v: { az: 8, el: 20 } };
};

I.granat = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 0, 0.12]),
    Y = [-0.42, -0.21, 0, 0.21, 0.42];
  const f = (x: number, y: number, z: number) => {
    const q = Math.hypot(x, z),
      t = Math.atan2(x, z),
      d0 = sd.ell(x, y, z, 0.53, 0.68, 0.53),
      dt = Math.abs((((((t / TAU) * 8 + 0.25) % 1) + 1) % 1) - 0.5) * (TAU / 8) * q,
      dy = Math.min(...Y.map(k => Math.abs(y - k))),
      r = Math.max(ss(0.05, 0.018, dt) * ss(0.66, 0.5, Math.abs(y)), ss(0.05, 0.018, dy));
    let d = d0 + 0.06 * r;
    d = sd.u(d, sd.cyl(x, y - 0.66, z, 0.2, 0.09, 0.02), 0.03);
    d = Math.max(d, -(y + 0.655));
    return d + 0.012 * (fb(x * 9, y * 9, z * 9, 2) - 0.5);
  };
  const b = sub(a, [0, 0.66, 0]);
  put(
    b,
    sdf(f, [-0.6, -0.72, -0.6, 0.6, 0.8, 0.6], 86, { lip: 1.6 }),
    pmet('#4c5733', { w: 0.6, wc: '#6f6c5e', wr: 0.5, ru: 0.22, b: 1, bs: 26, ba: 0.22, r: 0.5, coat: 0.2 })
  );
  // zapalovač, páka přitisklá k tělu
  const za = pmet('#6d7450', { w: 0.7, wc: '#a9aaa2', ru: 0.12, r: 0.4 });
  put(
    b,
    lathe(
      [
        [0.15, 0.72],
        [0.15, 0.8, 0.02],
        [0.11, 0.82, 0.01],
        [0.11, 0.98, 0.01],
        [0.135, 0.99, 0.01],
        [0.135, 1.1, 0.03],
        [0, 1.13]
      ],
      { seg: 50 }
    ),
    za
  );
  put(
    b,
    sweep(
      cr(
        [
          [-0.17, 1.02, 0],
          [-0.12, 1.15, 0],
          [0.08, 1.17, 0],
          [0.27, 1.08, 0],
          [0.4, 0.86, 0],
          [0.5, 0.56, 0],
          [0.6, 0.2, 0],
          [0.63, -0.12, 0],
          [0.7, -0.3, 0]
        ],
        44
      ),
      [
        [-0.1, -0.03],
        [-0.085, 0.012],
        [0.085, 0.012],
        [0.1, -0.03],
        [0.082, -0.03],
        [0.07, -0.006],
        [-0.07, -0.006],
        [-0.082, -0.03]
      ],
      { up: [0.5, 1, 0], s: t => [1 - 0.25 * ss(0.5, 1, t), 1], cr: 30 }
    ),
    za
  );
  // závlačka s kroužkem
  const zv = mod(steel, { r: 0.22, d: 0.3 });
  put(b, cyl(0.016, 0.42, 0.004, { seg: 12 }), zv, [0, 1.04, 0.02], [PI / 2, 0, 0]);
  put(b, tor(0.2, 0.024, 60, 12), zv, [-0.14, 0.9, 0.27], [0.25, 0.5, 0]);
  for (const q of [-0.02, 0.025]) put(b, cyl(0.013, 0.1, 0.004, { seg: 10 }), zv, [q, 1.04, -0.23], [PI / 2 + q * 9, 0, 0]);
  return { g, v: { az: 16, el: 16 } };
};

I.dynamit = () => {
  const g = grp(),
    a = lay(g, 40, 0.2),
    R = 0.215,
    r = rng(14),
    pap = (seed: number) =>
      cnv(1600, 1000, (c, w, h) => {
        c.fillStyle = '#b32a1c';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1f1a16';
        for (const x of [0.045, 0.94]) c.fillRect(w * x, 0, 22, h);
        for (const y of [0.17, 0.5, 0.83]) {
          txt(c, 'АММОНИТ', w * 0.5, h * y, 150, '#ecdcb4', { f: F.r, max: w * 0.33, sp: 4 });
          txt(c, '№ 6 · 200 г', w * 0.5, h * (y + 0.1), 74, '#1f1a16', { f: F.o, w: 700 });
        }
        age(c, w, h, seed, { st: 4, scr: 30, fade: 0.35, edge: 0.1, holes: 8 });
      }),
    S: [number, number, number, number][] = [
      [-0.225, 0, 0.0, 0.62],
      [0.225, 0, -0.06, 0.3],
      [0.0, 0.385, 0.05, 0.5]
    ];
  S.forEach(([y, z, x, ro], i) => {
    const h = sub(a, [x, y, z], [ro, 0, 0]);
    // navoskovaný papír, na koncích přehnutý do hvězdičky
    put(
      h,
      surf(
        (u, v) => {
          const t = v * TAU,
            k = 1 + 0.02 * (fb(u * 9, Math.cos(t) * 2, Math.sin(t) * 2 + i, 2) - 0.5);
          return [mix(-1.02, 1.02, u), Math.sin(t) * R * k, Math.cos(t) * R * k];
        },
        30,
        54,
        { cv: true }
      ),
      M({ c: '#fff', tex: pap(40 + i), tm: 1, r: 0.5, coat: 0.25, coatR: 0.25, va: 0.2, b: 5, bs: 7, ba: 0.14, d: 0.35 })
    );
    const ce = (s: number) =>
      surf(
        (u, v) => {
          const t = u * TAU * s,
            q = R * (1 - v);
          return [
            s * (1.02 + 0.035 * Math.sin(v * PI) - 0.05 * v + 0.016 * Math.sin(u * TAU * 9 + v * 5) * Math.sin(v * PI)),
            Math.sin(t) * q,
            Math.cos(t) * q
          ];
        },
        72,
        8,
        { cu: true, cr: 30 }
      );
    for (const s of [-1, 1]) put(h, ce(s), paper('#c0432c', { bs: 9, wc: '#e2a08a' }));
  });
  // modrá páska kolem všech tří: obálka tří kruhů
  const ob = (t: number, k: number): P2 => {
    let m = -9;
    const c = Math.cos(t),
      s = Math.sin(t);
    let e = [0, 0];
    for (const [y, z] of S) {
      const d = y * c + z * s;
      if (d > m) {
        m = d;
        e = [y, z];
      }
    }
    return [e[0] + c * (R + k), e[1] + s * (R + k)];
  };
  const izo = M({ c: '#2257a8', r: 0.32, coat: 0.45, coatR: 0.14, va: 0.2, b: 5, bs: 4, ba: 0.16, w: 0.2, wc: '#6f93c4', wm: 0, d: 0.35, sc: 0.3 });
  for (const [x0, s] of [
    [-0.62, 1],
    [0.62, 2]
  ])
    put(
      a,
      surf(
        (u, v) => {
          const n = 2.4,
            t = u * n * TAU + s,
            [y, z] = ob(t, 0.01 + 0.012 * u);
          return [x0 + (u - 0.5) * 0.1 + (v - 0.5) * 0.24 + 0.012 * Math.sin(t * 2), y, z];
        },
        200,
        4,
        { th: 0.007, cr: 50 }
      ),
      izo
    );
  // doutnák z horní nálože
  const C = cr(
    [
      [0.98, 0, 0.4],
      [1.2, 0.02, 0.42],
      [1.42, 0.12, 0.32],
      [1.44, 0.34, 0.12],
      [1.2, 0.46, 0.0],
      [0.96, 0.52, -0.06],
      [0.86, 0.68, -0.1],
      [1.0, 0.8, -0.12],
      [1.2, 0.78, -0.12]
    ],
    70
  );
  put(a, rope(C, 0.036, { n: 3 }), M({ c: '#d9cba6', r: 0.95, b: 14, bs: 40, ba: 0.4, d: 0.45 }));
  const E = C[70];
  put(a, blob(0.055, 4, 0.35, 1.5, 14), M({ c: '#1c1816', r: 0.9, e: '#ff5a14', ei: 2.4 }), [E.x, E.y, E.z]);
  put(
    a,
    roj(sph(1, 6), 20, () => [[E.x + r.f(-0.05, 0.24), E.y + r.f(-0.13, 0.15), E.z + r.f(0, 0.14)], [0, 0, 0], r.f(0.007, 0.016)]),
    M({ c: '#ffb040', e: '#ff8a20', ei: 4 })
  );
  return { g, v: { az: 0, el: 54 } };
};

I.mina = () => {
  const g = grp(),
    zel = pmet('#56663a', { w: 0.6, ru: 0.14, sc: 0.5, d: 0.6, wc: '#8f9184' }),
    H = 0.46,
    // vršek: mírný kužel s dvanácti žebry
    vrch = (q: number, t: number) =>
      H + 0.02 * ss(0.9, 0.5, q) - 0.03 * ss(0.86, 0.95, q) + 0.032 * ss(0.2, 0.75, Math.cos(t * 12)) * ss(0.56, 0.62, q) * ss(0.86, 0.79, q);
  const P: P2[] = [
    [0, 0.02],
    [0.8, 0.02],
    [0.92, 0],
    [0.97, 0.03],
    [0.985, 0.1],
    [0.985, 0.3],
    [1.0, 0.31],
    [1.02, 0.33],
    [1.0, 0.36],
    [0.985, 0.365],
    [0.97, 0.4]
  ];
  put(
    g,
    surf(
      (u, v) => {
        const i = Math.round(v * 22),
          t = u * TAU,
          bok = i === 4 || i === 5 ? 0.022 * ss(0.1, 0.6, Math.cos(t * 24)) : 0,
          q = i < 11 ? P[i][0] - bok : 0.94 - (i - 11) * 0.045;
        return [Math.sin(t) * q, i < 11 ? P[i][1] : vrch(q, t), Math.cos(t) * q];
      },
      240,
      22,
      { cu: true, cr: 30 }
    ),
    zel
  );
  // přítlačný talíř a zapalovač
  put(
    g,
    lathe(
      [
        [0.52, H],
        [0.52, H + 0.05, 0.015],
        [0.49, H + 0.065, 0.015],
        [0.45, H + 0.05, 0.01],
        [0.4, H + 0.05, 0.01],
        [0.36, H + 0.12, 0.03],
        [0.2, H + 0.135, 0.02],
        [0.18, H + 0.1, 0.01],
        [0, H + 0.1]
      ],
      { seg: 110 }
    ),
    rubber('#2b2d28', { w: 0.4, d: 0.6 })
  );
  put(
    g,
    lathe(
      [
        [0.17, H + 0.08],
        [0.165, H + 0.17, 0.02],
        [0.13, H + 0.185, 0.015],
        [0, H + 0.185]
      ],
      { seg: 60 }
    ),
    pmet('#b3281c', { w: 0.7, ru: 0.1 })
  );
  put(g, rbox(0.2, 0.02, 0.036, 0.006), M({ c: '#16130f', r: 0.9 }), [0, H + 0.186, 0], [0, 0.6, 0]);
  // nápis podle šablony na vršku
  const L = cnv(1400, 1400, (c, w) => {
    arcTxt(c, 'ОПАСНО', w / 2, w / 2, w * 0.365, 185, '#ecbb1e', { f: F.r, sp: 16 });
    arcTxt(c, 'МИНА', w / 2, w / 2, w * 0.365, 185, '#ecbb1e', { f: F.r, sp: 26, inn: true });
    age(c, w, w, 91, { st: 0, scr: 60, fade: 0.15, edge: 0, holes: 8 });
  });
  put(
    g,
    surf(
      (u, v) => {
        const t = u * TAU,
          q = mix(0.53, 0.92, v);
        return [Math.sin(t) * q, vrch(q, t) + 0.005, Math.cos(t) * q];
      },
      240,
      12,
      {
        cu: true,
        uv: (u, v) => {
          const q = mix(0.53, 0.92, v) / 2;
          return [0.5 + q * Math.sin(u * TAU), 0.5 - q * Math.cos(u * TAU)];
        }
      }
    ),
    M({ c: '#fff', tex: L, tm: 2, r: 0.6, d: 0.3 })
  );
  // ucho na přenášení a pojistka s kroužkem
  const dr = mod(steel, { r: 0.3, ru: 0.15 }),
    U: P3[] = [
      [0.86, 0.26, 0.5],
      [1.06, 0.24, 0.62],
      [1.2, 0.14, 0.42],
      [1.24, 0.1, 0.16],
      [1.12, 0.22, -0.1],
      [0.98, 0.26, -0.08]
    ];
  put(g, sweep(cr(U, 40), 0.03, { rs: 10, cap: 'round' }), dr);
  const p = sub(g, [-0.72, 0.21, 0.68], [0, -0.82, 0]);
  put(p, cyl(0.024, 0.3, 0.006, { seg: 14 }), dr, [0, 0, 0.1], [PI / 2, 0, 0]);
  put(p, tor(0.13, 0.024, 44, 10), dr, [0, -0.1, 0.2], [0.25, 0.3, 0]);
  return { g, v: { az: 0, el: 46 } };
};

I.past = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, -0.3, 0]),
    ze = mod(iron, { c: '#5c564f', ru: 0.42, w: 0.6, r: 0.5, b: 1, bs: 18, ba: 0.2 }),
    R = 0.95,
    fi = 0.2;
  // příčka, stojky pantů, destička spouště
  put(a, rbox(2.1, 0.05, 0.17, 0.015), ze, [0, 0.03, 0]);
  put(a, rbox(0.15, 0.05, 1.1, 0.015), ze, [0, 0.045, 0]);
  for (const s of [-1, 1]) {
    put(a, rbox(0.05, 0.24, 0.24, 0.015), ze, [s * (R + 0.02), 0.14, 0]);
    put(a, cyl(0.032, 0.18, 0.008, { seg: 16 }), ze, [s * (R + 0.02), 0.2, 0.06], [0, 0, PI / 2]);
    put(a, cyl(0.032, 0.18, 0.008, { seg: 16 }), ze, [s * (R + 0.02), 0.2, -0.06], [0, 0, PI / 2]);
  }
  put(
    a,
    lathe(
      [
        [0, 0.15],
        [0.27, 0.15, 0.01],
        [0.3, 0.17, 0.01],
        [0.3, 0.2, 0.01],
        [0.26, 0.19, 0.01],
        [0, 0.18]
      ],
      { seg: 60 }
    ),
    mod(ze, { c: '#6a6259', ru: 0.3 })
  );
  put(a, cyl(0.05, 0.14, 0.01, { seg: 20 }), ze, [0, 0.1, 0]);
  put(a, rbox(0.06, 0.03, 0.62, 0.01), ze, [0.12, 0.2, 0.42], [0.18, 0.1, 0]);
  // čelisti se zuby, pootevřené
  for (const s of [-1, 1]) {
    const B = (t: number, k = 1): P3 => [
      -Math.cos(t) * R * k,
      0.2 + Math.sin(t) * R * 1.02 * k * Math.sin(fi),
      s * (0.06 + Math.sin(t) * R * 1.02 * k * Math.cos(fi))
    ];
    put(
      a,
      sweep(
        Array.from({ length: 49 }, (_, i) => B((i / 48) * PI)),
        rect(0.19, 0.075, 0.3),
        { up: [0, -Math.cos(fi), s * Math.sin(fi)] }
      ),
      ze
    );
    const z = lathe(
      [
        [0.085, 0],
        [0.07, 0.06],
        [0.002, 0.34],
        [0, 0.34]
      ],
      { seg: 7, cr: 25 }
    );
    put(
      a,
      roj(z, 11, i => {
        const p = B(((i + 1) / 12) * PI);
        return [[p[0], p[1] + Math.cos(fi) * 0.03, p[2] - s * Math.sin(fi) * 0.03], [-s * fi, 0, 0], 1];
      }),
      mod(steel, { c: '#8b8780', ru: 0.25, r: 0.4 })
    );
  }
  // ploché pružiny po stranách
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      put(
        a,
        sweep(
          cr(
            [
              [s * (R - 0.06), q > 0 ? 0.34 : 0.05, 0],
              [s * (R + 0.2), q > 0 ? 0.34 : 0.05, 0],
              [s * (R + 0.36), q > 0 ? 0.28 : 0.08, 0],
              [s * (R + 0.5), 0.17, 0]
            ],
            26
          ),
          rect(0.2, 0.035, 0.3),
          { up: [0, 1, 0], s: t => [1.1 - 0.35 * t, 1] }
        ),
        mod(ze, { c: '#4e4a46' })
      );
  // řetízek s kruhem
  const C = cr(
      [
        [-1.42, 0.12, 0.05],
        [-1.6, 0.05, 0.4],
        [-1.5, 0.04, 0.8],
        [-1.22, 0.04, 1.16],
        [-0.8, 0.04, 1.36],
        [-0.34, 0.04, 1.42]
      ],
      200
    ),
    n = 15,
    cl0 = sweep(
      Array.from({ length: 28 }, (_, i) => {
        const t = (i / 28) * TAU;
        return [Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.7) * 0.105, Math.sin(t) * 0.055, 0] as P3;
      }),
      0.02,
      { rs: 7, closed: true }
    ),
    L: Geo[] = [];
  for (let i = 0; i < n; i++) {
    const k = Math.round(((i + 0.5) / n) * 199),
      p = C[k],
      T = C[k + 1].clone().sub(C[k]).normalize(),
      q = new THREE.Quaternion()
        .setFromUnitVectors(new THREE.Vector3(1, 0, 0), T)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? 0.25 : 1.35));
    L.push(
      cl0
        .clone()
        .applyQuaternion(q)
        .translate(p.x, p.y + 0.02, p.z)
    );
  }
  put(a, merge(L), mod(iron, { c: '#6a6560', ru: 0.35 }));
  put(a, tor(0.17, 0.034, 40, 12), ze, [-0.14, 0.04, 1.42], [PI / 2, 0, 0]);
  return { g, v: { az: 0, el: 46 } };
};

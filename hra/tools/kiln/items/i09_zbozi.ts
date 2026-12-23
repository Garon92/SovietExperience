// Zboží pro obchod mezi městy: obilí, sůl, ropa, bavlna. Ostatní zboží (uhlí, ocel, prkna, léky, čaj…) má obrázek už jako věc.
import { I } from './reg';
import { M, mod, steel, cloth, paper, paint as pmet } from './mats';
import {
  grp,
  put,
  sub,
  lathe,
  surf,
  sweep,
  sdf,
  sd,
  sph,
  tor,
  warp,
  merge,
  move,
  cr,
  rope,
  cnv,
  txt,
  age,
  rect,
  fb,
  n3,
  mix,
  ss,
  cl,
  rng,
  F,
  TAU,
  PI,
  type P3,
  type Geo
} from './kit';

/** Zvlnění plátna: boule od obsahu, záhyby u hrdla. */
const zahyb =
  (seed: number, y0: number, y1: number, k = 0.05) =>
  (x: number, y: number, z: number): P3 => {
    const a = Math.atan2(z, x),
      q = ss(y0, y1, y),
      b = 1 + 0.1 * (fb(x * 1.9 + seed, y * 1.9, z * 1.9, 3) - 0.5) * ss(0, 0.2, y) + k * q * Math.sin(a * 11 + 4 * n3(a * 2 + seed, y * 2));
    return [x * b * 1.04, y + 0.03 * (n3(x * 2 + seed, z * 2) - 0.5) * ss(0.3, 1, y), z * b * 0.96];
  };
/** Nápis natištěný na pytli: pás povrchu, který se vlní s ním. */
const potisk = (R: (y: number) => number, a: number, y0: number, y1: number) =>
  surf(
    (u, v) => {
      const t = PI / 2 + (0.5 - u) * a,
        y = mix(y0, y1, v),
        r = R(y) + 0.004;
      return [Math.cos(t) * r, y, Math.sin(t) * r];
    },
    60,
    34
  );
const zrna = (n: number, seed: number, at: (r: any) => P3, s: P3): Geo => {
  const r = rng(seed),
    b = sph(1, 8);
  return merge(Array.from({ length: n }, () => move(b.clone(), at(r), [r() * 6, r() * 6, r() * 6], s)));
};
/** Kudrnaté chomáče: oblé kopečky místo hran. */
const rng1 = (x: number, y: number, z: number) => {
  const a = Math.abs(2 * n3(x, y, z) - 1),
    b = Math.abs(2 * n3(x * 2.1 + 7, y * 2.1, z * 2.1) - 1);
  return Math.sqrt(a) * 0.7 + Math.sqrt(b) * 0.3;
};
/** Obrys pytle: poloměr podle výšky. */
const lin = (P: [number, number][]) => (y: number) => {
  for (let i = 1; i < P.length; i++)
    if (y <= P[i][1]) {
      const t = cl((y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]));
      return mix(P[i - 1][0], P[i][0], t * t * (3 - 2 * t));
    }
  return P[P.length - 1][0];
};

I.obili = () => {
  const g = grp(),
    r = rng(31),
    w = zahyb(3, 0.75, 1.15, 0.03),
    P: [number, number][] = [
      [0.52, 0],
      [0.67, 0.24],
      [0.71, 0.58],
      [0.63, 0.94],
      [0.56, 1.14]
    ],
    R = lin(P),
    ju = cloth('#a98d5e', { va: 0.5, bs: 44, ba: 0.5, d: 0.5, sh: 0.16, shc: '#e0cb98' });
  put(
    g,
    warp(
      lathe(
        [
          [0, 0.02],
          [0.42, 0.0, 0.08],
          ...Array.from({ length: 22 }, (_, i) => [R(0.05 + i * 0.05), 0.05 + i * 0.05]),
          [0.5, 1.14],
          [0.48, 1.0],
          [0, 0.98]
        ],
        { seg: 150 }
      ),
      w,
      60
    ),
    ju,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 3 }
  );
  const T = cnv(1024, 640, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    txt(c, 'ЗЕРНО', W / 2, H * 0.36, 250, '#3a2a18', { f: F.r, max: 880 });
    txt(c, '50 кг', W / 2, H * 0.74, 130, '#3a2a18', { f: F.o, w: 600 });
    age(c, W, H, 7, { st: 0, scr: 40, fade: 0.55, edge: 0, holes: 60, spots: 0 });
  });
  put(g, warp(potisk(R, 1.5, 0.26, 0.86), w, 60), mod(ju, { tex: T, tm: 0 }), [0, 0, 0], [0, 0, 0], 1, { seed: 3 });
  const lem = tor(0.535, 0.075, 150, 16);
  lem.rotateX(PI / 2);
  lem.translate(0, 1.15, 0);
  put(
    g,
    warp(
      lem,
      (x, y, z) => {
        const [X, Y, Z] = w(x, y, z),
          a = Math.atan2(z, x);
        return [X, Y - 0.035 * Math.sin(a * 2 + 0.6) - 0.03 * (z > 0 ? 1 : 0) + 0.02 * Math.sin(a * 13), Z];
      },
      60
    ),
    mod(ju, { c: '#b89c6c' }),
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 5 }
  );
  // hromada zrní a pár rozsypaných
  const zl = M({ c: '#cf9a3c', r: 0.48, va: 0.5, b: 1, bs: 46, ba: 0.8, d: 0.4, dc: '#4a2c0c' }),
    vys = (p: number) => 1.1 + 0.27 * (1 - (p / 0.5) ** 2);
  put(
    g,
    surf(
      (u, v) => {
        const p = v * 0.5,
          a = u * TAU;
        return [Math.cos(a) * p, vys(p) + 0.02 * n3(Math.cos(a) * p * 9, Math.sin(a) * p * 9), Math.sin(a) * p];
      },
      60,
      20,
      { cu: true }
    ),
    zl
  );
  for (const [n, s, c] of [
    [230, 11, '#dba94a'],
    [200, 12, '#c98f35'],
    [120, 13, '#e6bd66']
  ] as const)
    put(
      g,
      zrna(
        n,
        s,
        q => {
          const p = Math.sqrt(q()) * 0.49,
            a = q() * TAU;
          return [Math.cos(a) * p, vys(p) + 0.008, Math.sin(a) * p];
        },
        [0.044, 0.021, 0.021]
      ),
      M({ c, r: 0.4, coat: 0.25, coatR: 0.3, va: 0.4, d: 0.2 })
    );
  put(
    g,
    zrna(
      46,
      14,
      q => {
        const a = q.f(0.4, 2.2),
          p = q.f(0.72, 1.02);
        return [Math.cos(a) * p, 0.02, Math.sin(a) * p];
      },
      [0.044, 0.021, 0.021]
    ),
    M({ c: '#d09b40', r: 0.4, coat: 0.25, va: 0.4 })
  );
  // tři klasy opřené o lem
  const kl = M({ c: '#d8ad58', r: 0.5, coat: 0.2, va: 0.4, d: 0.25 }),
    k1 = sph(1, 12);
  for (const [x, z, a, b, s] of [
    [-0.12, 0.16, -0.44, 0.16, 1],
    [0.1, 0.1, 0.3, 0.1, 1.08],
    [0.02, -0.05, -0.04, -0.12, 1.15]
  ] as const) {
    const h = sub(g, [x, 1.16, z], [b, 0, -a], s);
    put(
      h,
      sweep(
        cr(
          [
            [0, -0.1, 0],
            [0.01, 0.2, 0],
            [0.05, 0.42, 0.01]
          ],
          14
        ),
        0.012,
        { rs: 6, cap: 'round' }
      ),
      kl
    );
    for (let i = 0; i < 9; i++)
      for (const q of [-1, 1, 0]) {
        const y = 0.4 + i * 0.042,
          e = 1 - i * 0.055;
        put(h, k1, kl, [0.05 + i * 0.008 + q * 0.042 * e, y, q ? 0 : 0.035], [0, 0, -q * 0.5], [0.024 * e, 0.046 * e, 0.022 * e]);
      }
    for (let i = 0; i < 7; i++) {
      const q = (i - 3) / 3;
      put(
        h,
        sweep(
          cr(
            [
              [0.09 + q * 0.04, 0.66, 0],
              [0.1 + q * 0.1, 0.84, 0.02],
              [0.12 + q * 0.18, 1.0 - Math.abs(q) * 0.06, 0.03]
            ],
            8
          ),
          0.0045,
          { rs: 5 }
        ),
        kl
      );
    }
  }
  return { g, v: { az: 8, el: 20 } };
};

I.sul = () => {
  const g = grp(),
    w = zahyb(9, 0.85, 1.12, 0.1),
    P: [number, number][] = [
      [0.5, 0],
      [0.66, 0.22],
      [0.68, 0.5],
      [0.55, 0.84],
      [0.24, 1.08],
      [0.15, 1.17],
      [0.22, 1.27],
      [0.34, 1.42]
    ],
    R = lin(P),
    pl = cloth('#d8d3c4', { va: 0.35, bs: 70, ba: 0.28, d: 0.45, sh: 0.12 });
  put(
    g,
    warp(
      lathe(
        [
          [0, 0.02],
          [0.4, 0, 0.08],
          ...Array.from({ length: 28 }, (_, i) => [R(0.05 + i * 0.05), 0.05 + i * 0.05]),
          [0.3, 1.41],
          [0.12, 1.2],
          [0, 1.18]
        ],
        { seg: 170 }
      ),
      w,
      62
    ),
    pl,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 4 }
  );
  const T = cnv(1024, 700, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = '#27508c';
    c.lineWidth = 20;
    c.strokeRect(70, 60, W - 140, H - 120);
    txt(c, 'СОЛЬ', W / 2, H * 0.42, 270, '#27508c', { f: F.r, max: 760 });
    txt(c, 'ПОВАРЕННАЯ', W / 2, H * 0.72, 92, '#27508c', { f: F.o, w: 600, max: 740 });
    age(c, W, H, 17, { st: 0, scr: 24, fade: 0.35, edge: 0, holes: 26, spots: 0 });
  });
  put(g, warp(potisk(R, 1.45, 0.16, 0.78), w, 62), mod(pl, { tex: T, tm: 0 }), [0, 0, 0], [0, 0, 0], 1, { seed: 4 });
  const pr = cloth('#8a6f42', { bs: 60 });
  for (const y of [1.15, 1.2])
    put(
      g,
      rope(
        Array.from({ length: 25 }, (_, i) => {
          const a = (i / 24) * TAU;
          return [Math.cos(a) * 0.185, y + 0.008 * Math.sin(a * 2), Math.sin(a) * 0.18] as P3;
        }),
        0.026,
        { n: 3 }
      ),
      pr
    );
  put(
    g,
    rope(
      [
        [0.05, 1.17, 0.19],
        [0.14, 1.08, 0.3],
        [0.2, 0.94, 0.42],
        [0.23, 0.8, 0.52]
      ],
      0.024,
      { n: 3 }
    ),
    pr
  );
  put(
    g,
    rope(
      [
        [-0.02, 1.17, 0.19],
        [-0.1, 1.06, 0.31],
        [-0.13, 0.95, 0.43]
      ],
      0.024,
      { n: 3 }
    ),
    pr
  );
  // hromádka soli vpředu
  const s0 = M({ c: '#eeeae0', r: 0.7, va: 0.1, b: 1, bs: 60, ba: 0.6, b2: 1, bs2: 130, ba2: 0.4, sh: 0.1 }),
    H = (p: number) => 0.24 * Math.pow(1 - cl(p / 0.4), 1.25);
  put(
    g,
    surf(
      (u, v) => {
        const p = v * 0.42,
          a = u * TAU;
        return [0.62 + Math.cos(a) * p, H(p) + 0.012 * n3(Math.cos(a) * p * 20, Math.sin(a) * p * 20), 0.66 + Math.sin(a) * p * 0.8];
      },
      60,
      24,
      { cu: true }
    ),
    s0
  );
  put(
    g,
    zrna(
      150,
      5,
      q => {
        const p = Math.sqrt(q()) * 0.46,
          a = q() * TAU;
        return [0.62 + Math.cos(a) * p, H(p) + 0.008, 0.66 + Math.sin(a) * p * 0.8];
      },
      [0.013, 0.011, 0.012]
    ),
    s0
  );
  return { g, v: { az: 6, el: 19 } };
};

I.ropa = () => {
  const g = grp(),
    R = 0.57,
    H = 1.62,
    ba = pmet('#28485a', { w: 0.75, ru: 0.42, d: 0.7, sc: 0.9, coat: 0.3, r: 0.38, wc: '#98958c' }),
    rib = (y: number) => [
      [R, y - 0.045, 0.015],
      [R + 0.035, y, 0.025],
      [R, y + 0.045, 0.015]
    ],
    dn = (x: number, y: number, z: number): P3 => {
      const a = Math.atan2(x, z),
        k =
          1 -
          0.07 * Math.exp(-(((a - 0.75) / 0.26) ** 2) - ((y - 0.82) / 0.15) ** 2) -
          0.035 * Math.exp(-(((a + 0.9) / 0.3) ** 2) - ((y - 0.28) / 0.12) ** 2);
      return [x * k, y, z * k];
    };
  put(
    g,
    warp(
      lathe(
        [
          [0, 0.03],
          [R - 0.02, 0.03, 0.01],
          [R, 0.06, 0.01],
          ...rib(0.54),
          ...rib(1.08),
          [R, H - 0.04, 0.01],
          [R - 0.03, H - 0.05, 0.01],
          [0, H - 0.05]
        ],
        { seg: 130, k: 4 }
      ),
      dn
    ),
    ba,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 8 }
  );
  for (const y of [0.035, H - 0.02]) {
    const t = tor(R + 0.004, 0.024, 130, 12);
    t.rotateX(PI / 2);
    t.translate(0, y, 0);
    put(g, t, mod(ba, { w: 0.9 }));
  }
  const pas = (y0: number, y1: number, a: number, off = 0.004) =>
    surf(
      (u, v) => {
        const t = PI / 2 + (0.5 - u) * a,
          y = mix(y0, y1, v);
        return dn(Math.cos(t) * (R + off), y, Math.sin(t) * (R + off));
      },
      90,
      20
    );
  const T = cnv(1100, 420, (c, W, h) => {
    c.fillStyle = '#c9b98f';
    c.fillRect(0, 0, W, h);
    txt(c, 'НЕФТЬ', W / 2, h * 0.5, 270, '#1d1a14', { f: F.r, max: 900 });
    age(c, W, h, 27, { st: 3, scr: 70, fade: 0.45, edge: 0.5, holes: 40 });
  });
  put(g, pas(0.64, 0.98, 1.9), mod(ba, { tex: T, tm: 0, ru: 0.08, w: 0.15, sc: 0.4 }), [0, 0, 0], [0, 0, 0], 1, { seed: 8 });
  // víko: zátky a rozlitá ropa, která stéká dolů
  for (const [x, z, s] of [
    [0.26, 0.18, 0.11],
    [-0.3, -0.16, 0.06]
  ] as const) {
    put(
      g,
      lathe(
        [
          [0, H - 0.05],
          [s, H - 0.05],
          [s, H + 0.015, 0.012],
          [s * 0.7, H + 0.02, 0.008],
          [0, H + 0.02]
        ],
        { seg: 40 }
      ),
      mod(steel, { ru: 0.3 }),
      [x, 0, z]
    );
  }
  const ol = M({ c: '#0b0a0c', r: 0.08, coat: 1, coatR: 0.03, va: 0.1, d: 0 }),
    st = (x: number, y: number, z: number) => {
      let d = sd.i(sd.sph(x - 0.2, (y - H + 0.035) * 5, z - 0.3, 0.26), -(y - H + 0.055), 0.02);
      for (const [a, l, q] of [
        [0.62, 0.62, 0.052],
        [0.4, 0.95, 0.06],
        [0.18, 0.4, 0.046]
      ] as const) {
        const [X, , Z] = dn(Math.sin(a) * (R + 0.012), H - 0.2, Math.cos(a) * (R + 0.012));
        d = sd.u(d, sd.cap(x, y, z, [X, H + 0.01, Z], [X * 1.005, H - l, Z * 1.005], q * 0.7, q), 0.06);
      }
      return d;
    };
  put(g, sdf(st, [-0.2, 0.5, 0.1, 0.56, 1.72, 0.72], 120), ol);
  put(
    g,
    sdf(
      (x, y, z) => {
        const q = Math.hypot(x * 0.8, z * 1.15) - 0.42 - 0.09 * Math.sin(Math.atan2(z, x) * 3 + 1);
        return sd.i(q, Math.abs(y) - 0.016, 0.03);
      },
      [-0.75, -0.05, -0.6, 0.75, 0.05, 0.6],
      110
    ),
    ol,
    [0.42, 0.012, 0.6]
  );
  return { g, v: { az: 10, el: 21 } };
};

I.bavlna = () => {
  const g = grp(),
    X = [-0.46, 0, 0.46],
    f = (x: number, y0: number, z: number) => {
      const y = y0 - 0.56;
      let d = sd.box(x, y, z, 0.86, 0.52, 0.56, 0.2);
      for (const a of X) d += 0.085 * Math.exp(-((x - a) ** 2) / 0.0042);
      return d - 0.13 * (fb(x * 3.4 + 3, y * 3.4, z * 3.4, 4) - 0.46) - 0.06 * (rng1(x * 7.5, y * 7.5, z * 7.5) - 0.4);
    },
    ba = cloth('#f6f1e4', { va: 0.12, b: 1, bs: 60, ba: 0.5, b2: 1, bs2: 120, ba2: 0.4, sh: 0.75, shc: '#ffffff', d: 0.12, dc: '#a08a60' });
  put(g, sdf(f, [-1.05, -0.05, -0.75, 1.05, 1.25, 0.75], 170), ba);
  const dr = mod(steel, { c: '#6c665c', ru: 0.5 });
  for (const a of X) {
    const P: P3[] = rect(1.06, 1.0, 0.26).map(([z, y]) => [a + 0.012 * Math.sin(y * 9), y + 0.56, z] as P3);
    P.push(P[0]);
    put(g, sweep(P, 0.017, { rs: 7, closed: false }), dr);
  }
  // chomáče: nahoře, vpředu na zemi
  const ch = (s: number) =>
    sdf(
      (x, y, z) => {
        let d = 9;
        const r = rng(s);
        for (let i = 0; i < 6; i++) d = sd.u(d, sd.sph(x - r.f(-0.22, 0.22), y - r.f(-0.08, 0.1), z - r.f(-0.18, 0.18), r.f(0.12, 0.19)), 0.08);
        return d - 0.1 * (rng1(x * 8 + s, y * 8, z * 8) - 0.4);
      },
      [-0.5, -0.36, -0.46, 0.5, 0.38, 0.46],
      80
    );
  put(g, ch(1), ba, [-0.22, 1.13, 0.1], [0, 0.4, 0], 0.82);
  put(g, ch(2), ba, [0.7, 0.16, 0.8], [0, 1.2, 0], 0.84);
  put(g, ch(3), ba, [-0.62, 0.1, 0.86], [0, 2.2, 0], 0.5);
  const T = cnv(900, 560, (c, W, H) => {
    c.fillStyle = '#c9b68a';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#5a2418';
    c.lineWidth = 16;
    c.strokeRect(30, 30, W - 60, H - 60);
    txt(c, 'ХЛОПОК', W / 2, H * 0.4, 190, '#5a2418', { f: F.r, max: 760 });
    txt(c, 'УзССР', W / 2, H * 0.74, 110, '#5a2418', { f: F.o, w: 600 });
    age(c, W, H, 37, { st: 5, scr: 12, fade: 0.4, edge: 0.8, fold: 2 });
  });
  put(
    g,
    surf((u, v) => [(u - 0.5) * 0.62, (v - 0.5) * 0.4, 0.02 * Math.sin(u * 5 + v * 2)], 20, 14, { th: 0.012 }),
    mod(paper('#c9b68a'), { tex: T, tm: 0 }),
    [0.0, 0.6, 0.655],
    [-0.05, 0, -0.05]
  );
  return { g, v: { az: 18, el: 24 } };
};

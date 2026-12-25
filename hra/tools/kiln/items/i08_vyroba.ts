// Suroviny pro výrobu. Jezdí po pásech jako ~40px obrázky, proto velké tvary, málo dílů a světlý obrys: silnější zadní světlo, slabší tmavá linka.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, wood, paint as pmet } from './mats';
import {
  grp,
  put,
  sub,
  lathe,
  ext,
  sweep,
  rbox,
  surf,
  sdf,
  sd,
  warp,
  cyl,
  tor,
  cr,
  cnv,
  txt,
  age,
  fb,
  n3,
  ss,
  rng,
  F,
  TAU,
  PI,
  type P3,
  type P2
} from './kit';
import { pl } from './i05_pristroje';

/** Kus uhlí: průnik náhodných rovin (lasturový lom) s oblými vrypy. */
export const kus = (seed: number, sx = 1, sy = 1, sz = 1) => {
  const r = rng(seed * 77 + 5),
    P = Array.from({ length: 15 }, () => {
      const y = r.f(-1, 1),
        a = r() * TAU,
        q = Math.sqrt(1 - y * y);
      return [Math.cos(a) * q, y, Math.sin(a) * q, r.f(0.3, 0.47)] as const;
    }),
    C = Array.from({ length: 4 }, () => {
      const a = r() * TAU,
        y = r.f(-0.5, 0.8),
        q = r.f(0.62, 0.74);
      return [Math.cos(a) * q, y * q, Math.sin(a) * q, r.f(0.24, 0.34)] as const;
    });
  return sdf(
    (x0, y0, z0) => {
      const x = x0 / sx,
        y = y0 / sy,
        z = z0 / sz;
      let d = Math.hypot(x, y, z) - 0.5;
      for (const [a, b, c, h] of P) d = sd.i(d, a * x + b * y + c * z - h, 0.022);
      for (const [a, b, c, q] of C) d = sd.s(d, sd.sph(x - a, y - b, z - c, q), 0.015);
      return (d + 0.018 * (fb(x * 6 + seed, y * 6, z * 6, 3) - 0.5)) * Math.min(sx, sy, sz);
    },
    [-0.55 * sx, -0.55 * sy, -0.55 * sz, 0.55 * sx, 0.55 * sy, 0.55 * sz],
    46
  );
};

I.uhli = () => {
  const g = grp(),
    K = [kus(1, 1.1, 0.9, 1), kus(2, 1, 1, 1.1), kus(3, 1.15, 0.85, 0.95), kus(4), kus(5, 0.95, 1.05, 1.05), kus(6, 1.2, 0.8, 1)],
    r = rng(8);
  const uh = (i: number) =>
    M({
      // na pásu je jich vidět padesát vedle sebe: ostré odlesky by vypadaly jako sníh
      c: ['#17191d', '#1c1e23', '#131519'][i % 3],
      r: 0.62,
      coat: 0.3,
      coatR: 0.42 + 0.04 * (i % 3),
      va: 0.5,
      b: 1,
      bs: 6,
      ba: 0.12,
      b2: 1,
      bs2: 38,
      ba2: 0.05,
      w: 0.55,
      wc: '#9aa6b4',
      wm: 0,
      wr: 0.28,
      d: 0.05,
      sh: 0.42,
      shc: '#a6bfdb'
    });
  let n = 0;
  const u = (x: number, y: number, z: number, s: number) => {
    n++;
    put(g, K[n % 6], uh(n), [x, y, z], [r() * 6, r() * 6, r() * 6], s);
  };
  // plechový kbelík: prolisy, promáčkliny, rolovaný okraj
  const dn = (x: number, y: number, z: number): P3 => {
    const a = Math.atan2(x, z),
      k =
        1 -
        0.085 * Math.exp(-(((a - 0.62) / 0.34) ** 2) - ((y - 0.46) / 0.2) ** 2) -
        0.06 * Math.exp(-(((a + 0.75) / 0.3) ** 2) - ((y - 0.7) / 0.16) ** 2) +
        0.008 * Math.sin(a * 3 + y * 4);
    return [x * k * 1.02, y + 0.012 * Math.sin(a * 2 + 1) * ss(0.6, 0.95, y), z * k * 0.98];
  };
  const zn = mod(tin, {
      c: '#aeb3b4',
      c2: '#8d9698',
      pat: 4,
      ps: [8, 8, 8],
      pa: 0.35,
      r: 0.4,
      va: 0.5,
      ru: 0.17,
      d: 0.45,
      sc: 0.6,
      w: 0.7,
      wc: '#eef1f0'
    }),
    R = (y: number) => 0.46 + (0.185 * y) / 0.92,
    rib = (y: number) => [
      [R(y - 0.035), y - 0.035, 0.01],
      [R(y) + 0.022, y, 0.02],
      [R(y + 0.035), y + 0.035, 0.01]
    ];
  put(
    g,
    warp(
      lathe(
        [
          [0, 0.02],
          [0.4, 0.02, 0.01],
          [0.42, 0, 0.01],
          [0.462, 0, 0.02],
          ...rib(0.24),
          ...rib(0.66),
          [R(0.92), 0.92],
          [R(0.92) - 0.022, 0.92],
          [0.44, 0.05, 0.03],
          [0, 0.05]
        ],
        { seg: 110, k: 3 }
      ),
      dn
    ),
    zn,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 3 }
  );
  const rim = tor(R(0.92) + 0.004, 0.03, 110, 14);
  rim.rotateX(PI / 2);
  rim.translate(0, 0.925, 0);
  put(g, warp(rim, dn), mod(zn, { ru: 0.1 }), [0, 0, 0], [0, 0, 0], 1, { seed: 3 });
  for (const s of [-1, 1]) {
    put(g, rbox(0.035, 0.17, 0.15, 0.012), mod(steel, { ru: 0.2 }), [s * 0.665, 0.83, 0], [0, 0, -s * 0.19]);
    put(g, cyl(0.032, 0.05, 0.01), steel, [s * 0.695, 0.82, 0], [0, 0, PI / 2]);
  }
  put(
    g,
    sweep(
      cr(
        [
          [-0.7, 0.82, 0.01],
          [-0.7, 0.6, 0.3],
          [-0.46, 0.37, 0.54],
          [0, 0.29, 0.64],
          [0.46, 0.37, 0.54],
          [0.7, 0.6, 0.3],
          [0.7, 0.82, 0.01]
        ],
        70
      ),
      0.023,
      { rs: 10, cap: 'round' }
    ),
    mod(steel, { c: '#b4b6b4', ru: 0.12 })
  );
  put(
    g,
    sweep(
      cr(
        [
          [-0.19, 0.305, 0.622],
          [0, 0.29, 0.645],
          [0.19, 0.305, 0.622]
        ],
        20
      ),
      0.058,
      { rs: 18, cap: 'round' }
    ),
    wood('#9a6a3c', '#5a3518', { w: 0.5 })
  );
  // hromada nad okrajem a kusy na zemi
  put(g, cyl(0.58, 0.02, 0), M({ c: '#0c0c0e', r: 1 }), [0, 0.8, 0]);
  u(0, 0.92, 0, 0.62);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    u(Math.sin(a) * 0.43, 0.93 + r.f(-0.02, 0.04), Math.cos(a) * 0.42, r.f(0.42, 0.52));
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.55;
    u(Math.sin(a) * 0.235, 1.15 + r.f(-0.02, 0.03), Math.cos(a) * 0.22, r.f(0.44, 0.54));
  }
  u(-0.02, 1.37, 0.02, 0.52);
  u(0.68, 0.2, 0.5, 0.56);
  u(0.4, 0.135, 0.82, 0.37);
  u(-0.66, 0.17, 0.52, 0.47);
  u(-0.36, 0.08, 0.84, 0.22);
  u(0.8, 0.07, 0.86, 0.19);
  for (let i = 0; i < 7; i++) u(r.f(-0.7, 0.84), 0.022, r.f(0.74, 1.02), r.f(0.05, 0.09));
  return { g, v: { az: 6, el: 25, rim: 2.7, edge: 0.18, fil: 2, env: 1.3, ground: '#8f8a80' } };
};

I.srot = () => {
  const g = grp(),
    rz = M({
      c: '#9a5228',
      c2: '#5e2e17',
      pat: 1,
      ps: [3, 3, 3],
      pa: 0.7,
      r: 0.9,
      va: 0.6,
      b: 1,
      bs: 22,
      ba: 0.3,
      b2: 1,
      bs2: 70,
      ba2: 0.18,
      w: 0.56,
      wc: '#e6ab70',
      wm: 0,
      wr: 0.75,
      d: 0.5,
      dc: '#2a160c'
    });
  // zvlněný plech s utrženým horním okrajem a ohnutým rohem
  const sh = (a: number, v: number): P3 => {
    const c = ss(0.6, 1, a) * ss(0.45, 1, v),
      H = 1.22 + 0.26 * (n3(a * 7, 3, 1) - 0.5) - 0.22 * Math.exp(-(((a - 0.36) / 0.05) ** 2)) + 0.05 * (n3(a * 31, 1, 4) - 0.5);
    return [(a - 0.5) * 1.86 + 0.05 * v, v * H - 0.2 * c * c, 0.062 * Math.sin(a * TAU * 5.5) - 0.3 * v + 0.46 * c * c];
  };
  put(
    g,
    surf(sh, 150, 60, { th: 0.028 }),
    pmet('#6d9296', { w: 0.75, wc: '#d5d3c6', ru: 0.46, d: 0.5, sc: 0.8, r: 0.5 }),
    [0.02, 0.0, -0.34],
    [0, 0.06, 0]
  );
  // velké rezavé kolo s vylámanými zuby
  const kolo = (R: number, n: number, th: number, hub: number, out: number[]) => {
    const p: P2[] = [],
      h = R * 0.21;
    for (let i = 0; i < n; i++)
      for (const [a, q] of out.includes(i)
        ? [
            [-0.31, R - h],
            [-0.12, R - h * 0.85],
            [0.03, R - h * 0.55],
            [0.13, R - h * 0.9],
            [0.31, R - h]
          ]
        : [
            [-0.31, R - h],
            [-0.17, R],
            [0.17, R],
            [0.31, R - h]
          ])
        p.push([Math.cos(((i + a) / n) * TAU) * q, Math.sin(((i + a) / n) * TAU) * q]);
    const S = new THREE.Shape(p.map(q => new THREE.Vector2(...q))),
      C = (x: number, y: number, q: number) => {
        const c = new THREE.Path();
        c.absarc(x, y, q, 0, TAU, true);
        S.holes.push(c);
      };
    C(0, 0, hub);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.5;
      C(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.155);
    }
    return ext(S, th, 0.022, { cs: 30 });
  };
  const A = sub(g, [-0.3, 0.735, 0.06], [-0.24, 0.2, 0.16]);
  put(A, kolo(0.78, 12, 0.22, 0.14, [2, 9]), rz);
  put(
    A,
    lathe(
      [
        [0.14, -0.2],
        [0.27, -0.2, 0.02],
        [0.27, 0.2, 0.02],
        [0.14, 0.2]
      ],
      { seg: 50 }
    ),
    mod(rz, { c: '#8a4a26' }),
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  // kus trubky s nátrubkem, trčí ven
  const T = sub(g, [0.66, 0.74, 0.02], [-0.3, 0, -0.42]);
  put(
    T,
    lathe(
      [
        [0.095, -0.8],
        [0.145, -0.8, 0.01],
        [0.145, 0.8, 0.01],
        [0.095, 0.8],
        [0.095, -0.8]
      ],
      { seg: 50 }
    ),
    mod(steel, { c: '#9ba0a1', r: 0.42, ru: 0.36, w: 0.6, wc: '#e6e8e6', d: 0.5 })
  );
  put(
    T,
    lathe(
      [
        [0.13, 0.5],
        [0.2, 0.5, 0.015],
        [0.2, 0.74, 0.015],
        [0.13, 0.74]
      ],
      { seg: 50 }
    ),
    mod(rz, { c: '#a35a2c' })
  );
  // zmačkaná plechovka se zbytkem etikety
  const L = cnv(900, 500, (c, w, h) => {
      c.fillStyle = '#a8322a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e6d8b0';
      c.fillRect(0, h * 0.12, w, h * 0.07);
      c.fillRect(0, h * 0.81, w, h * 0.07);
      txt(c, 'КОНСЕРВЫ', w / 2, h / 2, 190, '#e6d8b0', { f: F.r, max: 700 });
      age(c, w, h, 12, { st: 5, scr: 40, fade: 0.3, edge: 0.6, holes: 26 });
    }),
    mk = (x: number, y: number, z: number): P3 => {
      const a = Math.atan2(x, z),
        e = Math.exp(-(((y - 0.02) / 0.13) ** 2)),
        k = 1 - 0.36 * e * (0.55 + 0.45 * Math.cos(a * 2 + 0.6)) - 0.05 * e * Math.sin(a * 5) + 0.02 * Math.sin(a * 3 + y * 9);
      return [x * k + 0.07 * e, y * (1 - 0.06 * Math.cos(a)), z * k];
    };
  const Q = sub(g, [0.52, 0.235, 0.74], [0.1, 0.62, PI / 2 - 0.1]),
    ti = mod(tin, { ru: 0.24, d: 0.4, w: 0.5, wc: '#f0f0ea', r: 0.34 });
  put(
    Q,
    warp(
      lathe(
        [
          [0, -0.31],
          [0.2, -0.31, 0.01],
          [0.215, -0.335, 0.01],
          [0.23, -0.32, 0.01],
          [0.225, -0.3],
          [0.222, 0],
          [0.225, 0.3],
          [0.235, 0.325, 0.01],
          [0.215, 0.33, 0.01],
          [0.205, 0.3],
          [0.2, -0.29],
          [0, -0.29]
        ],
        { seg: 90, k: 3 }
      ),
      mk
    ),
    ti
  );
  put(
    Q,
    surf(
      (a, v) => {
        const t = (a - 0.5) * TAU * 0.96 + 2.4,
          p = mk(Math.sin(t) * 0.2275, -0.255 + v * 0.51, Math.cos(t) * 0.2275);
        return p;
      },
      90,
      40
    ),
    M({ c: '#fff', tex: L, tm: 2, r: 0.6, d: 0.4, va: 0.2 })
  );
  // matka a střep plechu
  const S6 = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i / 6) * TAU) * 0.19, Math.sin((i / 6) * TAU) * 0.19)));
  {
    const c = new THREE.Path();
    c.absarc(0, 0, 0.1, 0, TAU, true);
    S6.holes.push(c);
  }
  put(g, ext(S6, 0.14, 0.02, { cs: 20 }), mod(rz, { c: '#a86232' }), [-0.72, 0.085, 0.8], [-PI / 2, 0, 0.4]);
  put(
    g,
    surf((a, v) => [(a - 0.5) * 0.5, 0.03 + 0.1 * Math.sin(a * 3) * v, (v - 0.5) * (0.22 + 0.1 * Math.sin(a * 7))], 20, 8, { th: 0.016 }),
    mod(steel, { ru: 0.4, w: 0.5 }),
    [-0.12, 0.0, 0.92],
    [0, 0.35, 0]
  );
  return { g, v: { az: 4, el: 24, rim: 1.7, edge: 0.34, fil: 1.3, env: 1.12 } };
};

I.ocel = () => {
  const g = grp(),
    W = 1.62,
    H = 0.138,
    D = 1.12,
    dy = H + 0.034,
    st = (c: string, o: any = {}) =>
      mod(steel, {
        c,
        c2: '#8794a3',
        pat: 1,
        ps: [2.2, 2.2, 2.2],
        pa: 0.28,
        r: 0.32,
        va: 0.3,
        sc: 0.6,
        ru: 0.12,
        d: 0.25,
        w: 0.56,
        wc: '#ffffff',
        wr: 0.22,
        ...o
      });
  // volně narovnané pláty s mezerami, ať je i na 40 px vidět, že je jich víc; v rohu díra na závěs
  const S = new THREE.Shape();
  {
    const a = W / 2,
      b = D / 2,
      q = 0.07;
    S.moveTo(-a + q, -b);
    S.lineTo(a - q, -b);
    S.lineTo(a, -b + q);
    S.lineTo(a, b - q);
    S.lineTo(a - q, b);
    S.lineTo(-a + q, b);
    S.lineTo(-a, b - q);
    S.lineTo(-a, -b + q);
    S.closePath();
    for (const x of [-1, 1]) {
      const c = new THREE.Path();
      c.absarc(x * (a - 0.15), -b + 0.15, 0.055, 0, TAU, true);
      S.holes.push(c);
    }
  }
  const G = ext(S, H, 0.016, { cs: 24 }),
    P: [number, number, number, string][] = [
      [0, 0.0, 0.02, '#8f9aa6'],
      [0.075, 0.03, 0.075, '#b3bbc2'],
      [-0.06, -0.02, -0.055, '#96a1ad'],
      [0.05, 0.045, 0.1, '#b9c1c8'],
      [-0.02, -0.01, -0.045, '#c2cad0']
    ];
  P.forEach(([x, z, a, c], i) => put(g, G, st(c), [x, H / 2 + i * dy, z], [-PI / 2, 0, a], 1, { seed: i * 3 + 1 }));
  // vyražená značka na horním
  const [X, Z, ry, c4] = P[4],
    y = 4 * dy + H,
    B = cnv(1000, 520, (c, w, h) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, h);
      c.filter = 'blur(6px)';
      c.strokeStyle = '#000';
      c.lineWidth = 28;
      c.strokeRect(50, 40, w - 100, h - 80);
      txt(c, 'СТ-3', w / 2, h / 2 + 4, 330, '#000', { f: F.r, max: 780 });
    }),
    T = cnv(1000, 520, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.globalAlpha = 0.94;
      c.strokeStyle = '#1f2730';
      c.lineWidth = 26;
      c.strokeRect(50, 40, w - 100, h - 80);
      txt(c, 'СТ-3', w / 2, h / 2 + 4, 330, '#1f2730', { f: F.r, max: 780 });
    });
  put(g, pl(0, 0, 1.22, 0.63), mod(st(c4), { bt: B, bta: 2.2, tex: T, tm: 0, w: 0 }), [X, y + 0.003, Z - 0.06], [-PI / 2, 0, ry], 1, {
    seed: 13,
    part: 5
  });
  return { g, v: { az: 27, el: 34, rim: 1.4, edge: 0.36, fil: 2.0, env: 1.2, ground: '#9ea6ae' } };
};

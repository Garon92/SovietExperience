// Drobnosti, poklady a věci na výměnu.
import * as THREE from 'three';
import { I } from './reg';
import {
  M,
  mod,
  tin,
  steel,
  iron,
  alu,
  brass,
  copper,
  chrome,
  paint as pmet,
  wood,
  leather,
  cloth,
  rubber,
  bake,
  plast,
  paper,
  label,
  glass
} from './mats';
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
  split,
  sd,
  puff,
  round,
  warp,
  crease,
  paint,
  puv,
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
  star,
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
  D2R,
  fil,
  d2,
  type P3,
  type P2,
  type Geo,
  type Ctx
} from './kit';
import { lay } from './i04_zbrane';
import { pl } from './i05_pristroje';
const gold = mod(brass, { c: '#c99a3e', r: 0.2, d: 0.55, w: 0.2 }),
  redw = M({ c: '#a12a1a', r: 0.3, coat: 0.6, coatR: 0.1, va: 0.3, d: 0.4, w: 0.5, wc: '#c9a070', wm: 0, sc: 0.4 });

I.cigarety = () => {
  const g = grp(),
    W = 0.98,
    H = 1.36,
    D = 0.42,
    b = sub(g, [-0.1, 0, 0], [-0.05, 0.0, 0.0]),
    r = rng(4);
  const T = cnv(980, 1360, (c, w, h) => {
    const G = c.createLinearGradient(0, 0, 0, h);
    G.addColorStop(0, '#12263f');
    G.addColorStop(0.55, '#24557a');
    G.addColorStop(1, '#4f8a9c');
    c.fillStyle = G;
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = ['rgba(120,200,160,.30)', 'rgba(150,215,190,.28)', 'rgba(210,230,190,.22)'][k];
      c.beginPath();
      for (let x = 0; x <= w; x += 20) c.lineTo(x, h * (0.36 + 0.05 * k) - 90 * Math.sin((x / w) * 4 + k * 0.7) - 40 * k);
      for (let x = w; x >= 0; x -= 20) c.lineTo(x, h * (0.47 + 0.05 * k) - 70 * Math.sin((x / w) * 4 + k * 0.7) - 30 * k);
      c.fill();
    }
    star(c, w * 0.8, h * 0.085, 60, '#f0e6c4', 0.3);
    for (let i = 0; i < 26; i++) star(c, r() * w, r() * h * 0.4, r.f(3, 9), '#e6e2cc');
    c.fillStyle = '#e8e4d2';
    c.beginPath();
    c.moveTo(0, h * 0.74);
    for (const [x, y] of [
      [0.12, 0.64],
      [0.24, 0.7],
      [0.38, 0.56],
      [0.5, 0.66],
      [0.62, 0.6],
      [0.78, 0.69],
      [0.9, 0.62],
      [1, 0.68],
      [1, 1],
      [0, 1]
    ])
      c.lineTo(w * x, h * y);
    c.fill();
    c.fillStyle = '#9fb9bf';
    for (const L of [
      [
        [0.38, 0.56],
        [0.5, 0.66],
        [0.44, 0.8],
        [0.4, 0.7]
      ],
      [
        [0.12, 0.64],
        [0.24, 0.7],
        [0.19, 0.8]
      ],
      [
        [0.62, 0.6],
        [0.78, 0.69],
        [0.68, 0.78]
      ],
      [
        [0.9, 0.62],
        [1, 0.68],
        [1, 0.8]
      ]
    ]) {
      c.beginPath();
      L.forEach(([x, y]) => c.lineTo(w * x, h * y));
      c.fill();
    }
    c.fillStyle = '#7a1f16';
    c.fillRect(0, h * 0.82, w, h * 0.18);
    c.fillStyle = '#e8dcb4';
    c.fillRect(0, h * 0.815, w, 12);
    txt(c, 'СЕВЕР', w / 2, h * 0.25, 250, '#f2ead0', { f: F.r, max: 880, st: '#12263f', sw: 18 });
    txt(c, 'СИГАРЕТЫ', w / 2, h * 0.885, 104, '#f0e4bc', { f: F.o, w: 700, max: 700 });
    txt(c, '20 шт.   цена 14 коп.', w / 2, h * 0.955, 58, '#e0cfa0', { f: F.n, b: true, max: 760 });
    age(c, w, h, 52, { st: 5, scr: 40, fade: 0.3, edge: 0.8, fold: 3 });
  });
  const S = cnv(420, 1360, (c, w, h) => {
    c.fillStyle = '#1c3a58';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7a1f16';
    c.fillRect(0, h * 0.82, w, h * 0.18);
    txt(c, 'СЕВЕР', w * 0.5, h * 0.42, 210, '#e8dcb4', { f: F.r, rot: -PI / 2, max: 800 });
    age(c, w, h, 53, { st: 4, scr: 20, fade: 0.35, edge: 0.8 });
  });
  const cb = paper('#c9b78f', { d: 0.4, b: 5, bs: 5, ba: 0.2 }),
    f = (x: number, y: number, z: number): P3 => [x + 0.012 * Math.sin(y * 5), y, z + 0.022 * (fb(x * 2.4, y * 2.4, z, 2) - 0.5)];
  put(b, rbox(W, H, D, 0.035, 8, { f }), mod(cb, { c: '#27455f' }), [0, H / 2, 0]);
  put(
    b,
    surf(
      (u, v) => {
        const q = f((u - 0.5) * (W - 0.05), (v - 0.5) * (H - 0.02), D / 2);
        return [q[0], q[1] + H / 2, q[2] + 0.004];
      },
      20,
      24
    ),
    mod(cb, { c: '#fff', tex: T, tm: 1, w: 0, coat: 0.2, coatR: 0.25 })
  );
  put(
    b,
    surf(
      (u, v) => {
        const q = f(W / 2, (v - 0.5) * (H - 0.02), (0.5 - u) * (D - 0.05));
        return [q[0] + 0.004, q[1] + H / 2, q[2]];
      },
      10,
      24
    ),
    mod(cb, { c: '#fff', tex: S, tm: 1, w: 0 })
  );
  // natržený vršek: fólie a papír
  put(b, rbox(W * 0.95, 0.02, D * 0.9, 0.004), M({ c: '#1a120c', r: 1 }), [0, H + 0.004, 0]);
  const fo = M({ c: '#c6c5bf', m: 0.9, r: 0.32, b: 5, bs: 9, ba: 0.8, d: 0.3 });
  const rim = (x0: number, z0: number, x1: number, z1: number, h: number, sd_: number, m: any, out: number) => {
    const nx = z1 - z0,
      nz = x0 - x1,
      l = Math.hypot(nx, nz);
    put(
      b,
      surf(
        (u, v) => {
          const e = v * h * (0.55 + 0.8 * n3(u * 7, sd_) + 0.25 * n3(u * 22, sd_ + 5));
          return [mix(x0, x1, u) + (nx / l) * out * e, H - 0.02 + e, mix(z0, z1, u) + (nz / l) * out * e];
        },
        40,
        6,
        { th: 0.012 }
      ),
      m
    );
  };
  const a = W / 2 - 0.02,
    d = D / 2 - 0.02;
  rim(-a, d, a * 0.1, d, 0.16, 1, fo, -0.5);
  rim(a * 0.1, d, a, d, 0.3, 2, fo, -0.9);
  rim(a, d, a, -d, 0.2, 3, fo, -0.4);
  rim(-a, -d, -a, d, 0.22, 4, fo, -0.5);
  rim(a, -d, -a, -d, 0.34, 6, mod(cb, { c: '#24415c' }), 0.25);
  const ci = (h: THREE.Object3D, p: P3, rr: P3, L = 1.3) => {
    const q = sub(h, p, rr),
      R = 0.064;
    put(
      q,
      lathe(
        [
          [0, 0],
          [R, 0, 0.004],
          [R, L - 0.4]
        ],
        { seg: 26 }
      ),
      paper('#e4dcc6', { b: 5, bs: 9, ba: 0.1, d: 0.3, w: 0 })
    );
    put(
      q,
      lathe(
        [
          [R + 0.002, L - 0.4],
          [R + 0.002, L, 0.006],
          [R - 0.012, L + 0.001],
          [0, L - 0.006]
        ],
        { seg: 26 }
      ),
      M({ c: '#c4873f', c2: '#8a5524', pat: 1, ps: [16, 16, 16], pa: 0.5, r: 0.8, va: 0.3, d: 0.35 })
    );
    put(
      q,
      lathe(
        [
          [R + 0.003, L - 0.42],
          [R + 0.003, L - 0.395]
        ],
        { seg: 26 }
      ),
      gold
    );
    put(q, cyl(R - 0.014, 0.01, 0, { seg: 20 }), M({ c: '#e6dbc0', r: 1, b: 8, bs: 60, ba: 0.4 }), [0, L + 0.001, 0]);
    put(q, cyl(R - 0.008, 0.02, 0.002, { seg: 20 }), M({ c: '#7a4a20', r: 1, b: 8, bs: 60, ba: 0.8 }), [0, -0.006, 0]);
  };
  for (const [x, z, h, t, tz] of [
    [-0.2, 0.07, 0.62, -0.05, 0.06],
    [-0.02, 0.09, 0.36, 0.02, 0.02],
    [0.15, 0.06, 0.8, 0.03, -0.05],
    [0.33, 0.08, 0.28, 0.02, -0.04],
    [-0.36, 0.05, 0.22, 0, 0.03],
    [-0.1, -0.08, 0.2, 0, 0.02],
    [0.24, -0.07, 0.34, -0.02, -0.02],
    [0.06, -0.08, 0.14, 0, 0]
  ] as const)
    ci(b, [x, H + h - 1.3, z], [t, 0, tz]);
  ci(g, [-0.52, 0.068, 0.6], [PI / 2, 0, -1.28], 1.3);
  return { g, v: { az: 20, el: 17 } };
};

I.zapalky = () => {
  const g = grp(),
    W = 1.36,
    H = 0.42,
    D = 0.94,
    a = sub(g, [-0.24, 0, -0.12], [0, 0.2, 0]),
    r = rng(9),
    cb = paper('#b49a6a', { d: 0.4, w: 0.4 });
  const T = cnv(1360, 940, (c, w, h) => {
    c.fillStyle = '#d9b545';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e9dcae';
    c.beginPath();
    c.arc(w * 0.27, h * 0.5, h * 0.36, 0, TAU);
    c.fill();
    c.save();
    c.beginPath();
    c.arc(w * 0.27, h * 0.5, h * 0.36, 0, TAU);
    c.clip();
    c.fillStyle = '#b8c79a';
    c.fillRect(0, h * 0.72, w * 0.6, h);
    const fir = (x: number, y: number, s: number, col: string) => {
      c.fillStyle = col;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(x, y - s * (1.0 - i * 0.19));
        c.lineTo(x - s * (0.17 + i * 0.085), y - s * (0.62 - i * 0.19));
        c.lineTo(x + s * (0.17 + i * 0.085), y - s * (0.62 - i * 0.19));
        c.fill();
      }
      c.fillStyle = '#5a3a20';
      c.fillRect(x - s * 0.035, y - s * 0.06, s * 0.07, s * 0.12);
    };
    fir(w * 0.16, h * 0.78, h * 0.42, '#4f7a4a');
    fir(w * 0.385, h * 0.8, h * 0.4, '#4f7a4a');
    fir(w * 0.27, h * 0.84, h * 0.64, '#234f35');
    c.restore();
    c.strokeStyle = '#234f35';
    c.lineWidth = 14;
    c.beginPath();
    c.arc(w * 0.27, h * 0.5, h * 0.36, 0, TAU);
    c.stroke();
    txt(c, 'БЕРЕГИ', w * 0.725, h * 0.31, 185, '#a1261a', { f: F.r, max: 600 });
    txt(c, 'ЛЕС!', w * 0.725, h * 0.52, 200, '#a1261a', { f: F.r, max: 600 });
    txt(c, 'СПИЧКИ  60 шт.', w * 0.725, h * 0.71, 86, '#234f35', { f: F.o, w: 700, max: 560 });
    txt(c, 'фабрика «Искорка»   цена 1 коп.', w * 0.725, h * 0.81, 52, '#3a2d1a', { f: F.n, b: true, max: 580 });
    c.strokeStyle = '#a1261a';
    c.lineWidth = 12;
    c.strokeRect(26, 26, w - 52, h - 52);
    age(c, w, h, 72, { st: 7, scr: 40, fade: 0.35, edge: 0.9, fold: 2 });
  });
  const wl = 0.022;
  put(a, rbox(W, wl, D, 0.006), cb, [0, wl / 2, 0]);
  put(a, rbox(W, wl, D, 0.006), cb, [0, H - wl / 2, 0]);
  for (const s of [-1, 1]) {
    put(a, rbox(W, H, wl, 0.008), cb, [0, H / 2, s * (D / 2 - wl / 2)]);
    put(
      a,
      surf((u, v) => [(u - 0.5) * W * 0.985 * s, 0.03 + v * (H - 0.06), s * (D / 2 + 0.003)], 4, 4),
      M({ c: '#4a2a22', c2: '#241512', pat: 1, ps: [5, 14, 5], pa: 0.7, r: 0.95, b: 13, bs: 60, ba: 0.5, d: 0.3, sc: 1.4, wc: '#c9b08a' })
    );
  }
  put(
    a,
    surf((u, v) => [(u - 0.5) * W * 0.985, H + 0.003, (0.5 - v) * D * 0.985], 6, 6),
    mod(cb, { c: '#fff', tex: T, tm: 1, w: 0, coat: 0.15, coatR: 0.3 })
  );
  // zásuvka se sirkami
  const t = sub(a, [0.7, 0.03, 0]),
    cg = paper('#a99c84', { d: 0.4 }),
    h = H - 0.09,
    d = D - 0.07;
  put(t, rbox(W - 0.04, 0.02, d, 0.004), cg, [0, 0.01, 0]);
  for (const s of [-1, 1]) put(t, rbox(W - 0.04, h, 0.018, 0.005), cg, [0, h / 2, (s * d) / 2]);
  put(t, rbox(0.018, h, d, 0.005), cg, [W / 2 - 0.02, h / 2, 0]);
  const st = rbox(1.14, 0.044, 0.044, 0.004),
    hd = warp(sph(0.044, 14), (x, y, z) => [x * 1.6, y * (1 + 0.2 * n3(x * 40, z * 40)), z]),
    ma = (h_: THREE.Object3D, p: P3, rr: P3, bu = false) => {
      const q = sub(h_, p, rr, 1, 'YXZ');
      put(
        q,
        bu ? warp(rbox(1.14, 0.044, 0.044, 0.004, 8), (x, y, z) => [x, y + (x > 0 ? 0.16 * x * x : 0), z]) : st,
        wood(bu ? '#6b5238' : ['#d3ad74', '#c79f66', '#dcb981'][(r() * 3) | 0], '#a37c4a', { ps: [1, 10, 10], w: 0.2, d: 0.3 })
      );
      put(
        q,
        hd,
        bu ? M({ c: '#14100e', r: 1, b: 1, bs: 40, ba: 0.6 }) : M({ c: '#7a2318', r: 0.75, va: 0.4, b: 1, bs: 50, ba: 0.25, d: 0.2 }),
        [0.58, bu ? 0.16 * 0.33 : 0, 0],
        [0, 0, 0],
        bu ? 0.9 : 1
      );
    };
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 13; i++) {
      if (k === 3 && (i < 3 || i > 10)) continue;
      ma(t, [r.f(-0.03, 0.01), 0.05 + k * 0.064, -0.37 + i * 0.0615 + r.f(-0.008, 0.008)], [r() * 0.4, r.f(-0.025, 0.025), r.f(-0.012, 0.012)]);
    }
  ma(t, [0.1, 0.3, 0.02], [0.2, 0.16, 0.03]);
  ma(g, [-0.44, 0.024, 0.86], [0, 0.34, 0]);
  ma(g, [0.1, 0.024, 0.98], [0, -0.3, 0]);
  ma(g, [0.62, 0.024, 0.8], [0, 0.1, 0], true);
  ma(g, [0.02, 0.065, 0.88], [0.3, 0.95, 0.03]);
  return { g, v: { az: 0, el: 34 } };
};

I.svicka = () => {
  const g = grp(),
    en = M({ c: '#d9d2bf', r: 0.22, coat: 0.7, coatR: 0.08, va: 0.2, d: 0.55, dc: '#4a3c2a', w: 0.5, wc: '#23262a', wm: 0.4, wr: 0.6, sc: 0.3 }),
    bl = mod(en, { c: '#2b4f86' });
  const sa = sub(g, [0, 0.01, 0], [0, 0, 0], [0.86, 0.92, 0.86]);
  put(
    sa,
    lathe(
      [
        [0, 0.03],
        [0.4, 0.03, 0.02],
        [0.42, 0.0, 0.01],
        [0.48, 0.0, 0.01],
        [0.52, 0.04, 0.03],
        [0.8, 0.13, 0.1],
        [0.99, 0.27, 0.02]
      ],
      { seg: 110 }
    ),
    en
  );
  put(
    sa,
    lathe(
      [
        [0.975, 0.262],
        [1.0, 0.272, 0.012],
        [1.0, 0.3, 0.014],
        [0.965, 0.3, 0.012],
        [0.95, 0.285]
      ],
      { seg: 110 }
    ),
    bl
  );
  put(
    sa,
    lathe(
      [
        [0.955, 0.29],
        [0.78, 0.17, 0.1],
        [0.52, 0.085, 0.06],
        [0.0, 0.075]
      ],
      { seg: 110 }
    ),
    en
  );
  put(
    sa,
    sweep(
      cr(
        [
          [0.93, 0.27, 0.12],
          [1.1, 0.33, 0.16],
          [1.24, 0.27, 0.1],
          [1.24, 0.2, -0.06],
          [1.1, 0.2, -0.12],
          [0.93, 0.24, -0.1]
        ],
        40
      ),
      rect(0.045, 0.1, 0.4),
      { up: [0, 1, 0] }
    ),
    bl
  );
  // vosk s potůčky
  const r = rng(14),
    dr = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * TAU + r.f(-0.2, 0.2),
        y1 = r.f(0.12, 0.55),
        R = 0.285;
      return [a, y1, r.f(0.035, 0.065), R] as const;
    }),
    f = (x: number, y: number, z: number) => {
      const a = Math.atan2(x, z),
        tp = 0.92 + 0.045 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 5);
      let d = sd.i(Math.hypot(x, z) - 0.275 - 0.012 * Math.sin(y * 9 + a * 2) - 0.05 * ss(0.22, 0.05, y), y - tp, 0.05);
      for (const [b, y1, q, R] of dr)
        d = sd.u(
          d,
          sd.cap(
            x,
            y,
            z,
            [Math.sin(b) * (R - 0.02), tp - 0.05, Math.cos(b) * (R - 0.02)],
            [Math.sin(b + 0.1) * (R + 0.015), y1, Math.cos(b + 0.1) * (R + 0.015)],
            q * 0.8,
            q * 1.15
          ),
          0.045
        );
      d = sd.u(d, sd.ell(x - 0.06, y - 0.09, z - 0.1, 0.46, 0.055, 0.42) + 0.06 * (fb(x * 4, z * 4, 3, 2) - 0.5), 0.07);
      d = sd.s(d, sd.ell(x, y - tp - 0.02, z, 0.205, 0.11, 0.205), 0.04);
      return Math.max(d, -(y - 0.07));
    };
  const wx = M({ c: '#e3d5a8', r: 0.38, coat: 0.45, coatR: 0.18, va: 0.25, b: 1, bs: 8, ba: 0.1, d: 0.35, dc: '#6b5634', sh: 0.25, shc: '#ffd9a0' }),
    m = sdf(f, [-0.55, 0.05, -0.55, 0.62, 1.05, 0.62], 130),
    L = 13;
  split(m, (x, y) => Math.min(L - 1, Math.max(0, Math.floor((y - 0.24) / 0.055))), L).forEach((q, i) =>
    put(g, q, i ? mod(wx, { e: '#ff9a3c', ei: 0.0016 * i * i * i }) : wx, [0, 0, 0], [0, 0, 0], 1, { seed: 6, part: 99 })
  );
  put(g, cyl(0.17, 0.01, 0.002), M({ c: '#f0d890', r: 0.05, coat: 1, coatR: 0.03, e: '#ffb04a', ei: 0.7, d: 0 }), [0, 0.855, 0]);
  put(
    g,
    sweep(
      cr(
        [
          [0, 0.8, 0],
          [0.005, 0.95, 0],
          [0.03, 1.04, 0.01]
        ],
        12
      ),
      0.017,
      { rs: 8 }
    ),
    M({ c: '#17110d', r: 1 })
  );
  const fl = (w: number, h: number) =>
    warp(
      lathe(
        [
          [0, 0],
          ...Array.from({ length: 24 }, (_, i) => {
            const t = (i + 1) / 25;
            return [w * Math.pow(Math.sin(Math.pow(t, 0.62) * PI), 0.9) * (1 - 0.25 * t), h * t];
          }),
          [0, h]
        ],
        { seg: 40, cr: 60 }
      ),
      (x, y, z) => [x + 0.05 * Math.pow(y / h, 2) * Math.sin(y * 5), y, z],
      60
    );
  const FL = sub(g, [0.025, 0.97, 0.01]);
  put(FL, fl(0.13, 0.66), M({ c: '#000', r: 1, e: '#ff8a22', ei: 1.9, al: 0.5, d: 0, va: 0 }));
  put(FL, fl(0.088, 0.5), M({ c: '#000', r: 1, e: '#ffd070', ei: 4.2, d: 0, va: 0 }), [0, 0.02, 0]);
  return { g, v: { az: 14, el: 23, key: 0.72, pt: { p: [0.03, 1.36, 0.05], c: '#ffa24a', i: 1.5 } } as any };
};

I.mydlo = () => {
  const g = grp(),
    T = cnv(1200, 760, (c, w, h) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, h);
      c.filter = 'blur(5px)';
      c.strokeStyle = '#000';
      c.lineWidth = 20;
      c.beginPath();
      c.roundRect(80, 70, w - 160, h - 140, 110);
      c.stroke();
      txt(c, '72%', w / 2, h * 0.43, 330, '#000', { f: F.r, max: 800 });
      txt(c, 'МЫЛО ХОЗЯЙСТВЕННОЕ', w / 2, h * 0.735, 88, '#000', { f: F.o, w: 700, max: 820 });
    });
  const bar = (p: P3, r: P3, c: string, seed: number, tex: boolean) => {
    const q = sub(g, p, r),
      W = 0.84,
      H = 0.27,
      D = 0.53,
      f = (x: number, y: number, z: number) => {
        let d = sd.box(x, y, z, W, H, D, 0.11);
        d += 0.03 * Math.exp(-((x / 0.55) ** 2 + (z / 0.32) ** 2)) * ss(0.0, 0.2, y) + 0.022 * (fb(x * 3 + seed, y * 3, z * 3, 3) - 0.5);
        const cx = x - 0.5 - 0.1 * Math.sin(z * 5 + seed),
          ck = Math.abs(cx + 0.05 * (n3(z * 14, y * 14, seed) - 0.5));
        d += 0.022 * ss(0.022, 0.0, ck) * ss(-0.1, 0.25, z + 0.2 * Math.sin(seed));
        return sd.s(d, sd.sph(x + W - 0.02, y - H + 0.03, z - D + 0.02, 0.1) + 0.04 * (fb(x * 12, y * 12, z * 12, 2) - 0.5), 0.03);
      },
      m = sdf(f, [-0.9, -0.32, -0.6, 0.9, 0.32, 0.6], 120),
      mt = M({
        c,
        r: 0.42,
        coat: 0.45,
        coatR: 0.22,
        va: 0.55,
        b: 1,
        bs: 8,
        ba: 0.14,
        b2: 13,
        bs2: 40,
        ba2: 0.1,
        d: 0.6,
        dc: '#33200f',
        sh: 0.3,
        shc: '#d9a05a',
        w: 0.5,
        wc: '#c79a5c',
        wm: 0,
        wr: 0.6
      }),
      [A, B] = split(m, (x, y) => (y > H - 0.055 ? 1 : 0), 2);
    put(q, A, mt, [0, 0, 0], [0, 0, 0], 1, { seed });
    put(q, puv(B, 0, 2, [-0.74, 0.46, 0.74, -0.46]), tex ? mod(mt, { bt: T, bta: 2.6, w: 0.3 }) : mt, [0, 0, 0], [0, 0, 0], 1, { seed });
  };
  bar([0.05, 0.27, -0.1], [0, -0.1, 0], '#7d4f26', 3, false);
  bar([-0.06, 0.8, 0.02], [0.02, 0.36, -0.03], '#93622f', 8, true);
  return { g, v: { az: 0, el: 40 } };
};

I.samovar = () => {
  const g = grp(),
    br = mod(brass, { c: '#c28f36', r: 0.19, d: 0.75, w: 0, sc: 0.3, va: 0.45 }),
    pr = cr(
      [
        [0.3, 0.44, 0],
        [0.44, 0.52, 0],
        [0.6, 0.74, 0],
        [0.7, 1.04, 0],
        [0.715, 1.34, 0],
        [0.665, 1.6, 0],
        [0.6, 1.7, 0]
      ],
      70
    );
  put(g, rbox(0.96, 0.1, 0.96, 0.03, 3), br, [0, 0.17, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, sph(0.085, 24), br, [x * 0.4, 0.08, z * 0.4]);
  put(
    g,
    lathe(
      [
        [0.44, 0.21],
        [0.44, 0.25, 0.02],
        [0.36, 0.28, 0.03],
        [0.24, 0.34, 0.04],
        [0.22, 0.39, 0.03],
        [0.31, 0.43, 0.02],
        [0.31, 0.46, 0.01],
        [0.28, 0.47]
      ],
      { seg: 90 }
    ),
    br
  );
  put(
    g,
    surf(
      (u, v) => {
        const a = u * TAU,
          i = v * 70,
          k = Math.min(69, i | 0),
          p = pr[k].clone().lerp(pr[k + 1], i - k),
          q = ss(0.0, 0.16, v) * ss(0.62, 0.5, v),
          r = p.x * (1 - 0.052 * q * Math.pow(Math.abs(Math.sin(a * 9)), 0.7) * 1);
        return [Math.sin(a) * r, p.y - 0.012, Math.cos(a) * r];
      },
      240,
      90,
      { cu: true, cr: 40 }
    ),
    br
  );
  for (const [y, r] of [
    [1.075, 0.712],
    [1.665, 0.632]
  ])
    put(g, tor(r, 0.02, 100, 12), br, [0, y, 0], [PI / 2, 0, 0]);
  put(
    g,
    lathe(
      [
        [0.62, 1.68],
        [0.66, 1.69, 0.012],
        [0.66, 1.73, 0.012],
        [0.6, 1.75, 0.02],
        [0.4, 1.84, 0.06],
        [0.24, 1.9, 0.03],
        [0.215, 1.94, 0.02],
        [0.215, 2.08, 0.02],
        [0.31, 2.12, 0.02],
        [0.34, 2.15, 0.012],
        [0.34, 2.24, 0.012],
        [0.31, 2.24],
        [0.3, 2.16],
        [0.19, 2.14],
        [0.18, 2.0]
      ],
      { seg: 100 }
    ),
    br
  );
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    put(g, cyl(0.022, 0.012, 0.002, { seg: 12 }), M({ c: '#1c1108', r: 1 }), [Math.sin(a) * 0.341, 2.195, Math.cos(a) * 0.341], [PI / 2, 0, -a], 1);
  }
  put(
    g,
    lathe(
      [
        [0, 2.17],
        [0.2, 2.17, 0.02],
        [0.17, 2.25, 0.04],
        [0.05, 2.3, 0.02],
        [0.035, 2.33],
        [0, 2.335]
      ],
      { seg: 60 }
    ),
    br
  );
  put(g, sph(0.062, 24), redw, [0, 2.38, 0]);
  for (const s of [-1, 1]) {
    put(g, cyl(0.02, 0.08, 0.004), br, [s * 0.47, 1.84, 0]);
    put(
      g,
      warp(sph(0.062, 24), (x, y, z) => [x, y * 0.8, z]),
      redw,
      [s * 0.47, 1.9, 0]
    );
  }
  // držadla s červenými válečky
  for (const s of [-1, 1]) {
    put(
      g,
      sweep(
        cr(
          [
            [s * 0.68, 1.5, 0],
            [s * 0.86, 1.56, 0],
            [s * 0.985, 1.46, 0],
            [s * 0.99, 1.36, 0]
          ],
          24
        ),
        0.032,
        { rs: 12 }
      ),
      br
    );
    put(
      g,
      sweep(
        cr(
          [
            [s * 0.99, 1.1, 0],
            [s * 0.975, 1.0, 0],
            [s * 0.86, 0.92, 0],
            [s * 0.67, 0.98, 0]
          ],
          24
        ),
        0.032,
        { rs: 12 }
      ),
      br
    );
    put(
      g,
      lathe(
        [
          [0, -0.15],
          [0.045, -0.15, 0.01],
          [0.075, -0.1, 0.03],
          [0.085, 0, 0.05],
          [0.075, 0.1, 0.03],
          [0.045, 0.15, 0.01],
          [0, 0.15]
        ],
        { seg: 40 }
      ),
      redw,
      [s * 0.992, 1.23, 0]
    );
  }
  // kohout s ozdobným klíčem
  const k = sub(g, [0, 0.72, 0.56]);
  put(
    k,
    lathe(
      [
        [0.13, 0],
        [0.13, 0.06, 0.02],
        [0.07, 0.09, 0.02],
        [0.062, 0.3, 0.01],
        [0.085, 0.32, 0.015],
        [0.085, 0.4, 0.015],
        [0.055, 0.42, 0.01],
        [0.05, 0.56, 0.01],
        [0, 0.56]
      ],
      { seg: 40 }
    ),
    br,
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  put(
    k,
    lathe(
      [
        [0, -0.16],
        [0.045, -0.16, 0.01],
        [0.05, -0.02, 0.01],
        [0.085, 0.0, 0.02],
        [0.085, 0.1, 0.02],
        [0.05, 0.12]
      ],
      { seg: 36 }
    ),
    br,
    [0, -0.02, 0.36]
  );
  put(
    k,
    sweep(
      cr(
        [
          [0, 0.0, 0.5],
          [0, -0.02, 0.6],
          [0, -0.12, 0.64],
          [0, -0.24, 0.64]
        ],
        16
      ),
      0.048,
      { rs: 14, s: t => 1 + 0.25 * t }
    ),
    br
  );
  put(
    k,
    puff(
      'M -.035 0 L .035 0 L .04 .10 C .10 .08 .20 .10 .22 .20 C .23 .30 .14 .34 .08 .29 C .10 .36 .06 .42 0 .42 C -.06 .42 -.10 .36 -.08 .29 C -.14 .34 -.23 .30 -.22 .20 C -.20 .10 -.10 .08 -.04 .10 Z',
      d => Math.min(0.028, 0.008 + d * 0.6),
      0.04,
      90,
      { nz: 12 }
    ),
    br,
    [0, 0.09, 0.36],
    [0, 0.35, 0]
  );
  for (const [A, Y] of [
    [-0.5, 1.33],
    [-0.25, 1.39],
    [0, 1.41],
    [0.25, 1.39],
    [0.5, 1.33]
  ]) {
    const q = sub(g, [Math.sin(A) * 0.712, Y, Math.cos(A) * 0.712], [-0.03, A, 0]);
    put(q, cyl(0.082, 0.022, 0.008), br, [0, 0, 0], [PI / 2, 0, 0]);
    put(q, tor(0.06, 0.0085, 40, 8), br, [0, 0, 0.012]);
    put(
      q,
      ext(
        'M 0 .036 L .010 .011 L .034 .011 L .015 -.005 L .022 -.030 L 0 -.015 L -.022 -.030 L -.015 -.005 L -.034 .011 L -.010 .011 Z',
        0.012,
        0.003
      ),
      br,
      [0, 0, 0.013]
    );
  }
  return { g, v: { az: 21, el: 12 } };
};

const doll = (P: { sc: string; sk: string; ap: string; dr: string; fl: string }) =>
  cnv(2400, 1390, (c, w, h) => {
    const X = (d: number) => w * (0.5 + d / 360),
      Y = (y: number) => h * (1 - y / 2),
      K = '#1f1712',
      el = (d: number, y: number, rx: number, ry: number, col: string, ro = 0) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(X(d), Y(y), (rx / 360) * w, (ry / 2) * h, ro, 0, TAU);
        c.fill();
      };
    c.fillStyle = P.dr;
    c.fillRect(0, 0, w, h);
    c.fillStyle = P.sc;
    c.fillRect(0, 0, w, Y(1.02));
    // šátek s puntíky, cípy přes ramena
    c.fillStyle = P.sc;
    c.beginPath();
    c.moveTo(X(-180), Y(1.05));
    c.quadraticCurveTo(X(-90), Y(0.78), X(0), Y(0.98));
    c.quadraticCurveTo(X(90), Y(0.78), X(180), Y(1.05));
    c.lineTo(X(180), 0);
    c.lineTo(X(-180), 0);
    c.fill();
    c.strokeStyle = K;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(X(-180), Y(1.05));
    c.quadraticCurveTo(X(-90), Y(0.78), X(0), Y(0.98));
    c.quadraticCurveTo(X(90), Y(0.78), X(180), Y(1.05));
    c.stroke();
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 18; i++) {
        const d = -180 + i * 20 + (j % 2) * 10,
          y = 1.0 + j * 0.145;
        if (Math.hypot(d / 60, (y - 1.5) / 0.36) < 1) continue;
        c.fillStyle = P.fl;
        c.beginPath();
        c.arc(X(d), Y(y), 20, 0, TAU);
        c.fill();
        c.fillStyle = '#f0e2b8';
        c.beginPath();
        c.arc(X(d), Y(y), 8, 0, TAU);
        c.fill();
      }
    // zástěra a kytice
    el(0, 0.52, 63, 0.47, K);
    el(0, 0.52, 60.5, 0.455, P.ap);
    const rose = (d: number, y: number, r: number, a: string, b: string) => {
        const x = X(d),
          q = Y(y);
        c.fillStyle = K;
        c.beginPath();
        c.arc(x, q, r + 6, 0, TAU);
        c.fill();
        c.fillStyle = a;
        c.beginPath();
        c.arc(x, q, r, 0, TAU);
        c.fill();
        c.strokeStyle = b;
        c.lineWidth = r * 0.13;
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.arc(x + Math.cos(i * 1.05) * r * 0.34, q + Math.sin(i * 1.05) * r * 0.34, r * 0.52, i * 1.05 - 0.9, i * 1.05 + 1.1);
          c.stroke();
        }
        c.fillStyle = b;
        c.beginPath();
        c.arc(x, q, r * 0.2, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(255,240,215,.75)';
        c.lineWidth = r * 0.08;
        c.beginPath();
        c.arc(x, q, r * 0.78, 3.5, 4.7);
        c.stroke();
      },
      leaf = (d: number, y: number, L: number, ro: number) => {
        c.save();
        c.translate(X(d), Y(y));
        c.rotate(ro);
        c.fillStyle = K;
        c.beginPath();
        c.ellipse(L / 2, 0, L / 2 + 5, L * 0.23 + 5, 0, 0, TAU);
        c.fill();
        c.fillStyle = '#3f6b3a';
        c.beginPath();
        c.ellipse(L / 2, 0, L / 2, L * 0.23, 0, 0, TAU);
        c.fill();
        c.strokeStyle = '#a9b86a';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(8, 0);
        c.lineTo(L - 10, 0);
        c.stroke();
        c.restore();
      };
    for (const [d, y, L, r] of [
      [-20, 0.62, 150, 2.6],
      [20, 0.62, 150, 0.5],
      [-26, 0.4, 150, 3.4],
      [26, 0.4, 150, -0.3],
      [0, 0.8, 120, -1.57],
      [-10, 0.28, 130, 2.0],
      [10, 0.28, 130, 1.1],
      [-14, 0.78, 110, -2.3],
      [14, 0.78, 110, -0.8]
    ])
      leaf(d, y, L, r);
    rose(-21, 0.46, 104, '#b3241a', '#6e120d');
    rose(21, 0.48, 104, '#c9742a', '#7e3a12');
    rose(0, 0.66, 116, '#c02c40', '#74121f');
    rose(0, 0.28, 78, '#d8a92e', '#8a5a12');
    for (const [d, y] of [
      [-39, 0.62],
      [39, 0.62],
      [-34, 0.27],
      [34, 0.27],
      [-12, 0.86],
      [12, 0.86]
    ]) {
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#3c66a0';
        c.beginPath();
        c.arc(X(d) + Math.cos(i * 1.257) * 20, Y(y) + Math.sin(i * 1.257) * 20, 15, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#f0d060';
      c.beginPath();
      c.arc(X(d), Y(y), 11, 0, TAU);
      c.fill();
    }
    // uzel šátku
    c.strokeStyle = K;
    c.lineWidth = 6;
    for (const s of [-1, 1]) {
      c.fillStyle = P.sc;
      c.beginPath();
      c.moveTo(X(0), Y(1.17));
      c.quadraticCurveTo(X(s * 13), Y(1.19), X(s * 23), Y(1.03));
      c.quadraticCurveTo(X(s * 12), Y(1.0), X(0), Y(1.13));
      c.closePath();
      c.fill();
      c.stroke();
    }
    el(0, 1.155, 5, 0.035, P.fl);
    // obličej
    el(0, 1.5, 48, 0.315, K);
    el(0, 1.5, 45.5, 0.3, P.fl);
    el(0, 1.5, 41, 0.27, '#e9c9a2');
    c.fillStyle = '#3a2214';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(X(0), Y(1.755));
      c.quadraticCurveTo(X(s * 36), Y(1.77), X(s * 40), Y(1.44));
      c.quadraticCurveTo(X(s * 33), Y(1.6), X(0), Y(1.69));
      c.fill();
      c.lineWidth = 9;
      c.strokeStyle = '#3a2214';
      c.beginPath();
      c.arc(X(s * 35), Y(1.45), 24, s > 0 ? -0.5 : 1.6, s > 0 ? 1.6 : 3.6);
      c.stroke();
    }
    for (const s of [-1, 1]) {
      const G = c.createRadialGradient(X(s * 21), Y(1.405), 4, X(s * 21), Y(1.405), 62);
      G.addColorStop(0, 'rgba(206,62,44,.85)');
      G.addColorStop(1, 'rgba(206,62,44,0)');
      c.fillStyle = G;
      c.fillRect(X(s * 21) - 64, Y(1.405) - 64, 128, 128);
      el(s * 14.5, 1.515, 6.6, 0.036, '#f6ecd8');
      el(s * 14, 1.513, 3.9, 0.034, '#34608c');
      el(s * 14, 1.513, 1.9, 0.017, K);
      c.strokeStyle = K;
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(X(s * 14.5), Y(1.508), (7.4 / 360) * w, (0.044 / 2) * h, 0, PI * 1.08, PI * 1.92);
      c.stroke();
      c.lineWidth = 7;
      for (let i = 0; i < 4; i++) {
        const a = PI * (s > 0 ? 1.55 + i * 0.11 : 1.45 - i * 0.11);
        c.beginPath();
        c.moveTo(X(s * 14.5) + Math.cos(a) * 48, Y(1.508) + Math.sin(a) * 30);
        c.lineTo(X(s * 14.5) + Math.cos(a) * 68, Y(1.508) + Math.sin(a) * 50);
        c.stroke();
      }
      c.lineWidth = 8;
      c.strokeStyle = '#3a2214';
      c.beginPath();
      c.ellipse(X(s * 14.5), Y(1.55), (8.5 / 360) * w, (0.055 / 2) * h, 0, PI * 1.15, PI * 1.85);
      c.stroke();
    }
    c.strokeStyle = '#b07a55';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(X(0), Y(1.445), 13, 0.3, PI - 0.3);
    c.stroke();
    c.fillStyle = '#b3221c';
    c.beginPath();
    c.moveTo(X(-6.2), Y(1.372));
    c.quadraticCurveTo(X(-2.5), Y(1.398), X(0), Y(1.385));
    c.quadraticCurveTo(X(2.5), Y(1.398), X(6.2), Y(1.372));
    c.quadraticCurveTo(X(0), Y(1.325), X(-6.2), Y(1.372));
    c.fill();
    // spodní lem
    c.fillStyle = K;
    c.fillRect(0, Y(0.1), w, h);
    c.fillStyle = P.sc;
    for (let i = 0; i < 40; i++) {
      c.beginPath();
      c.arc((w * (i + 0.5)) / 40, Y(0.05), 13, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgba(30,20,12,.9)';
    c.fillRect(0, Y(0.885), w, 5);
    age(c, w, h, 31, { st: 0, scr: 60, fade: 0.12, edge: 0, holes: 0, spots: 0 });
  });
I.matrjoska = () => {
  const g = grp(),
    pr = cr(
      [
        [0.45, 0, 0],
        [0.505, 0.1, 0],
        [0.6, 0.4, 0],
        [0.61, 0.62, 0],
        [0.55, 0.9, 0],
        [0.445, 1.1, 0],
        [0.415, 1.24, 0],
        [0.435, 1.44, 0],
        [0.42, 1.62, 0],
        [0.335, 1.82, 0],
        [0.17, 1.96, 0],
        [0, 2.0, 0]
      ],
      80
    ),
    mk = (q: THREE.Object3D, P: any, seed: number) => {
      const m = M({
        c: '#fff',
        tex: doll(P),
        tm: 1,
        r: 0.4,
        coat: 0.75,
        coatR: 0.07,
        va: 0.16,
        d: 0.35,
        dc: '#4a3018',
        w: 0.3,
        wc: '#c9a26a',
        wm: 0,
        sc: 0.35
      });
      put(
        q,
        surf(
          (u, v) => {
            const i = v * 80,
              k = Math.min(79, i | 0),
              p = pr[k].clone().lerp(pr[k + 1], i - k),
              a = (u - 0.5) * TAU;
            return [Math.sin(a) * p.x, p.y, Math.cos(a) * p.x];
          },
          100,
          100,
          {
            uv: (u, v) => {
              const i = v * 80,
                k = Math.min(79, i | 0);
              return [u, mix(pr[k].y, pr[k + 1].y, i - k) / 2];
            },
            cr: 60
          }
        ),
        m,
        [0, 0, 0],
        [0, 0, 0],
        1,
        { seed }
      );
      put(q, cyl(0.45, 0.02, 0.004), wood('#c9a26a'), [0, 0.008, 0]);
      put(
        q,
        lathe(
          [
            [0.558, 0.872],
            [0.565, 0.878, 0.004],
            [0.562, 0.892, 0.004],
            [0.552, 0.895]
          ],
          { seg: 90 }
        ),
        M({ c: '#2a1a10', r: 0.8 })
      );
    };
  mk(sub(g, [-0.22, 0, -0.12], [0, -0.02, 0]), { sc: '#d39a2c', ap: '#e8d6a6', dr: '#9c2419', fl: '#a5281c' }, 3);
  mk(sub(g, [0.6, 0, 0.46], [0, 0.14, 0], 0.56), { sc: '#2f6a62', ap: '#ead9ac', dr: '#c0862a', fl: '#d8b040' }, 9);
  return { g, v: { az: 7, el: 13 } };
};

I.odznak = () => {
  const g = grp(),
    a = lay(g, 8, 0.16, -4),
    st = (R: number, q = 0.42) => {
      const p: P2[] = [];
      for (let i = 0; i < 10; i++) {
        const an = PI / 2 + (i * PI) / 5,
          r = i % 2 ? R * q : R;
        p.push([Math.cos(an) * r, Math.sin(an) * r]);
      }
      return new THREE.Shape(p.map(v => new THREE.Vector2(...v)));
    },
    go = mod(gold, { c: '#c9973a', r: 0.2, d: 0.7, w: 0.25 }),
    en = M({ c: '#a3160f', r: 0.12, coat: 1, coatR: 0.035, va: 0.3, d: 0.3, dc: '#2a0906', sc: 0.5, w: 0.42, wc: '#8a8478', wm: 0.6, wr: 0.5 });
  put(
    a,
    puff(st(1.0), d => 0.095 * ss(-0.004, 0.03, d) - 0.05 * ss(0.052, 0.074, d), 0.11, 230, { nz: 24, k: 0.006 }),
    go
  );
  put(
    a,
    puff(st(0.815), d => 0.03 + d * 0.62, 0.22, 220, { nz: 28, k: 0.006 }),
    en,
    [0, 0, 0.012]
  );
  // střed: modrý smalt a atom
  put(
    a,
    lathe(
      [
        [0, 0.03],
        [0.335, 0.03],
        [0.335, 0.165, 0.02],
        [0.285, 0.175, 0.01],
        [0.28, 0.15],
        [0, 0.15]
      ],
      { seg: 90 }
    ),
    go,
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  put(a, cyl(0.281, 0.02, 0.002), M({ c: '#173a66', r: 0.1, coat: 1, coatR: 0.03, va: 0.3, d: 0.2 }), [0, 0, 0.152], [PI / 2, 0, 0]);
  for (const r of [0, 1, 2])
    put(
      a,
      sweep(
        Array.from({ length: 60 }, (_, i) => {
          const t = (i / 60) * TAU,
            x = Math.cos(t) * 0.225,
            y = Math.sin(t) * 0.082,
            c = Math.cos((r * PI) / 3 + 0.2),
            s = Math.sin((r * PI) / 3 + 0.2);
          return [x * c - y * s, x * s + y * c, 0.168] as P3;
        }),
        0.0125,
        { closed: true, rs: 8 }
      ),
      go
    );
  put(a, sph(0.052, 24), go, [0, 0, 0.168]);
  for (const [r, t] of [
    [0, 0.6],
    [1, 2.6],
    [2, 4.4]
  ]) {
    const x = Math.cos(t) * 0.225,
      y = Math.sin(t) * 0.082,
      c = Math.cos((r * PI) / 3 + 0.2),
      s = Math.sin((r * PI) / 3 + 0.2);
    put(a, sph(0.026, 14), go, [x * c - y * s, x * s + y * c, 0.172]);
  }
  return { g, v: { az: 0, el: 60 } };
};

I.harmonika = () => {
  const g = grp(),
    H = 1.62,
    D = 0.8,
    L0 = 0.5,
    red = M({
      c: '#8e1b16',
      c2: '#c4493a',
      pat: 8,
      ps: [3, 3, 3],
      pa: 0.5,
      r: 0.22,
      coat: 0.8,
      coatR: 0.06,
      va: 0.5,
      d: 0.4,
      w: 0.35,
      wc: '#d9b9a0',
      wm: 0,
      sc: 0.5
    }),
    an = 0.17,
    HW = 0.5,
    R = sub(g, [HW, 0.06, 0], [0, -0.1, -an]),
    L = sub(g, [-HW, 0.06, 0], [0, 0.1, an]);
  put(R, rbox(L0, H, D, 0.06, 5), red, [L0 / 2, H / 2, 0]);
  put(L, rbox(L0, H, D, 0.06, 5), red, [-L0 / 2, H / 2, 0]);
  for (const [q, s] of [
    [R, 1],
    [L, -1]
  ] as const)
    for (const y of [0.035, H - 0.035]) put(q, rbox(L0 + 0.02, 0.055, D + 0.02, 0.015), gold, [(s * L0) / 2, y, 0]);
  // měch: skládané záhyby do vějíře
  const n = 11,
    C = (t: number) => {
      const a = mix(an, -an, t),
        x = mix(-HW, HW, t),
        y = 0.06 + 0.05 * Math.sin(t * PI);
      return { a, x, y };
    };
  const sec = (t: number, k: number, u: number): P3 => {
    const q = C(t),
      w = (D / 2 - 0.02) * k,
      y0 = 0.02 + (1 - k) * 0.4,
      y1 = H - 0.02 - (1 - k) * 0.4,
      P = [
        [y0, -w],
        [y1, -w],
        [y1, w],
        [y0, w]
      ],
      e = (u * 4) % 4,
      i = e | 0,
      f = e - i,
      A = P[i],
      B = P[(i + 1) % 4],
      yy = mix(A[0], B[0], f),
      zz = mix(A[1], B[1], f);
    return [q.x - Math.sin(q.a) * yy, q.y + Math.cos(q.a) * yy, zz];
  };
  put(
    g,
    surf(
      (u, v) => {
        const k = v * n,
          f = Math.abs((k % 1) - 0.5) * 2;
        return sec(v, mix(1.02, 0.86, f), u);
      },
      80,
      n * 8,
      { cr: 24 }
    ),
    M({ c: '#2a2422', r: 0.55, b: 5, bs: 7, ba: 0.1, d: 0.5, dc: '#6b5a45', w: 0.6, wc: '#a89478', wm: 0 })
  );
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n;
    for (const [u0, u1] of [
      [0.0, 0.25],
      [0.25, 0.5],
      [0.5, 0.75]
    ])
      put(
        g,
        sweep(
          Array.from({ length: 14 }, (_, k) => sec(v, 1.035, mix(u0 + 0.012, u1 - 0.012, k / 13))),
          0.017,
          { rs: 7 }
        ),
        M({ c: '#b7352a', r: 0.5, d: 0.4 })
      );
    for (const u of [0.25, 0.5, 0.75]) {
      const p = sec(v, 1.04, u);
      put(g, rbox(0.055, 0.07, 0.07, 0.015), gold, p, [0, 0, C(v).a]);
    }
  }
  // pravá strana: klávesy; mřížka s výřezy
  for (let i = 0; i < 11; i++) {
    const y = 0.13 + i * 0.126;
    put(
      R,
      rbox(0.27, 0.117, 0.09, 0.015),
      M({ c: '#e2d8bd', r: 0.22, coat: 0.6, coatR: 0.07, va: 0.2, d: 0.4, w: 0.2, wc: '#b79f74', wm: 0 }),
      [L0 + 0.07, y + 0.05, D / 2 - 0.1],
      [0, -0.12, 0]
    );
    if (![2, 6, 9].includes(i) && i < 10)
      put(R, rbox(0.16, 0.064, 0.07, 0.012), bake('#15110f', { d: 0.25 }), [L0 + 0.02, y + 0.116, D / 2 - 0.035], [0, -0.12, 0]);
  }
  put(R, rbox(0.05, H - 0.08, 0.16, 0.015), red, [L0 - 0.02, H / 2, D / 2 - 0.06]);
  const O = cnv(500, 1300, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#d9b04a';
    c.lineWidth = 16;
    c.strokeRect(24, 24, w - 48, h - 48);
    txt(c, 'ГАРМОНЬ', w * 0.5, h * 0.5, 120, '#d9b04a', { f: F.r, rot: PI / 2, max: 640 });
    c.fillStyle = '#17100c';
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        c.beginPath();
        c.ellipse(w / 2 + Math.cos(a) * 82, h * (0.5 + s * 0.355) + Math.sin(a) * 82, 56, 26, a, 0, TAU);
        c.fill();
      }
    for (const s of [-1, 1]) {
      c.fillStyle = '#d9b04a';
      c.beginPath();
      c.arc(w / 2, h * (0.5 + s * 0.355), 22, 0, TAU);
      c.fill();
    }
  });
  put(R, pl(L0 / 2 - 0.03, H / 2, 0.38, H - 0.22, D / 2 + 0.004), mod(red, { tex: O, tm: 0, w: 0 }));
  // levá strana: knoflíky a řemen
  const O2 = cnv(500, 1300, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#d9b04a';
    c.lineWidth = 16;
    c.strokeRect(24, 24, w - 48, h - 48);
  });
  put(L, pl(-L0 / 2, H / 2, 0.42, H - 0.22, D / 2 + 0.004), mod(red, { tex: O2, tm: 0, w: 0 }));
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 3; i++)
      put(
        L,
        lathe(
          [
            [0, 0.035],
            [0.026, 0.032, 0.008],
            [0.034, 0.015, 0.006],
            [0.034, 0]
          ],
          { seg: 20 }
        ),
        M({ c: (i + j) % 5 ? '#e4dabd' : '#2458a6', r: 0.2, coat: 0.7, coatR: 0.06, d: 0.25 }),
        [-L0 / 2 + (i - 1) * 0.115, 0.25 + j * 0.185 + (i % 2) * 0.06, D / 2 + 0.003],
        [PI / 2, 0, 0]
      );
  put(
    L,
    sweep(
      cr(
        [
          [-L0 * 0.55, H - 0.02, -0.05],
          [-L0 * 0.72, H + 0.13, 0.1],
          [-L0 * 0.95, H + 0.02, 0.3],
          [-L0 * 1.06, H * 0.72, 0.34],
          [-L0 * 1.05, H * 0.32, 0.3],
          [-L0 * 0.98, H * 0.06, 0.2]
        ],
        60
      ),
      rect(0.15, 0.028, 0.3),
      { up: [-1, 0.5, 0.3] }
    ),
    leather('#5b3820', { d: 0.5 })
  );
  return { g, v: { az: 14, el: 14 } };
};

I.klice = () => {
  const g = grp(),
    a = lay(g, 0, 0.06),
    R = 0.34,
    st = mod(steel, { c: '#9a9a96', ru: 0.22, d: 0.65, w: 0.3, sc: 0.6 }),
    br = mod(brass, { d: 0.7, w: 0.3, sc: 0.5 }),
    dk = mod(iron, { c: '#6a665e', ru: 0.35, d: 0.6 });
  put(
    a,
    sweep(
      Array.from({ length: 150 }, (_, i) => {
        const t = (i / 149) * TAU * 1.9;
        return [Math.cos(t) * R, Math.sin(t) * R, 0.02 + (i / 149) * 0.05] as P3;
      }),
      0.031,
      { rs: 10, cap: 'round' }
    ),
    mod(steel, { r: 0.2, c: '#b5b5b1' })
  );
  // zubový klíč: oko, dřík, brada
  const K = (an: number, z: number, L: number, m: any, k: number, tl = 0) => {
    const q = sub(a, [Math.cos(an) * R, Math.sin(an) * R, z], [tl, 0, an]);
    if (k === 0)
      put(
        q,
        warp(tor(0.165, 0.046, 60, 14), (x, y, z) => [x * 1.05 + 0.1, y * 1.15, z]),
        m
      );
    if (k === 1)
      for (const [x, y] of [
        [0.02, 0],
        [0.17, 0.12],
        [0.17, -0.12]
      ])
        put(q, tor(0.102, 0.04, 40, 12), m, [x, y, 0]);
    if (k === 2)
      put(
        q,
        ext(
          (() => {
            const S = new THREE.Shape(
                [
                  [-0.07, 0],
                  [0.02, 0.17],
                  [0.22, 0.2],
                  [0.32, 0.06],
                  [0.32, -0.06],
                  [0.22, -0.2],
                  [0.02, -0.17]
                ].map(p => new THREE.Vector2(p[0], p[1]))
              ),
              c = new THREE.Path();
            c.absellipse(0.03, 0, 0.055, 0.085, 0, TAU, true);
            S.holes.push(c);
            return S;
          })(),
          0.062,
          0.016
        ),
        m
      );
    const x0 = 0.26;
    if (k < 2) {
      put(q, cyl(0.052, L, 0.01, { seg: 22 }), m, [x0 + L / 2, 0, 0], [0, 0, PI / 2]);
      for (const x of [0.04, 0.09]) put(q, cyl(0.074, 0.03, 0.008, { seg: 24 }), m, [x0 + x, 0, 0], [0, 0, PI / 2]);
      put(
        q,
        ext(
          k
            ? 'M 0 -.02 L 0 -.23 L .05 -.23 L .05 -.15 L .08 -.15 L .08 -.23 L .13 -.23 L .13 -.10 L .17 -.10 L .17 -.23 L .22 -.23 L .22 -.02 Z'
            : 'M 0 -.02 L 0 -.22 L .07 -.22 L .07 -.12 L .11 -.12 L .11 -.22 L .19 -.22 L .19 -.02 Z',
          0.052,
          0.01
        ),
        m,
        [x0 + L - 0.25, 0, 0]
      );
    } else {
      put(
        q,
        ext(
          `M .28 -.075 L .28 .075 L ${x0 + L - 0.06} .075 L ${x0 + L} .02 L ${x0 + L - 0.03} -.03 ${Array.from({ length: 6 }, (_, i) => {
            const x = x0 + L - 0.08 - (i * (L - 0.2)) / 6;
            return `L ${x} ${[-0.09, -0.03, -0.07, -0.02, -0.085, -0.04][i]} L ${x - (L - 0.2) / 12} ${[-0.04, -0.085, -0.03, -0.08, -0.03, -0.07][i]}`;
          }).join(' ')} Z`,
          0.05,
          0.01
        ),
        m
      );
      put(q, rbox(L * 0.8, 0.022, 0.053, 0.004), mod(m, { c: '#5a4a30' }), [x0 + L * 0.48, 0.03, 0.001]);
    }
  };
  const A = (d: number) => d * D2R;
  K(A(-8), 0.03, 0.92, dk, 0, 0.1);
  K(A(-36), 0.07, 0.86, br, 2);
  K(A(-64), 0.035, 1.02, st, 1, -0.08);
  K(A(-95), 0.075, 0.84, mod(st, { c: '#b1b0aa' }), 2);
  K(A(-124), 0.03, 0.78, mod(br, { c: '#a8803a' }), 0, 0.1);
  // cedulka s číslem na řetízku
  for (let i = 0; i < 4; i++)
    put(
      a,
      warp(tor(0.045, 0.012, 24, 8), (x, y, z) => [x * 1.35, y, z]),
      st,
      [-0.36 - i * 0.055, 0.1 + i * 0.085, 0.05],
      [i % 2 ? 1.2 : 0, 0, 2.15]
    );
  const T = cnv(600, 860, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      txt(c, '47', w / 2, h * 0.6, 380, '#efe3c0', { f: F.r });
      txt(c, '№', w / 2, h * 0.32, 150, '#efe3c0', { f: F.o, w: 700 });
      age(c, w, h, 3, { st: 0, scr: 50, fade: 0.2, edge: 0, holes: 12, spots: 0 });
    }),
    tg = sub(a, [-0.64, 0.6, 0.04], [0, 0, 0.5]),
    rm = plast('#9c2a1c', { r: 0.35, d: 0.5, w: 0.5, wc: '#d8a08c', sc: 0.7 });
  put(
    tg,
    ext(
      'M -.20 -.30 L .20 -.30 Q .26 -.30 .26 -.24 L .26 .24 Q .26 .30 .20 .30 L .20 .30 L -.20 .30 Q -.26 .30 -.26 .24 L -.26 -.24 Q -.26 -.30 -.20 -.30 Z',
      0.06,
      0.018
    ),
    rm,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 2 }
  );
  put(tg, pl(0, 0, 0.46, 0.56, 0.0312), mod(rm, { tex: T, tm: 0, w: 0 }), [0, 0, 0], [0, 0, 0], 1, { seed: 2 });
  put(tg, tor(0.05, 0.016, 24, 8), br, [0.02, -0.235, 0.03]);
  return { g, v: { az: 0, el: 64 } };
};

I.noviny = () => {
  const g = grp(),
    a = lay(g, 21, 0.02),
    W = 1.44,
    H = 1.92,
    r = rng(6);
  const lines = (c: Ctx, x: number, y: number, w: number, n: number, s: number) => {
    for (let i = 0; i < n; i++) {
      const L = i === n - 1 ? w * r.f(0.3, 0.7) : w * r.f(0.94, 1);
      let q = x + (i === 0 ? 16 : 0);
      while (q < x + L) {
        const k = Math.min(r.f(14, 52), x + L - q);
        c.fillStyle = `rgba(38,32,26,${r.f(0.55, 0.85)})`;
        c.fillRect(q, y + i * s, k, s * 0.48);
        q += k + 8;
      }
    }
  };
  const T = cnv(1440, 1920, (c, w, h) => {
    c.fillStyle = '#d0c3a0';
    c.fillRect(0, 0, w, h);
    txt(c, 'НОВОСТИ', w / 2, 170, 270, '#231c16', { f: F.r, max: 1300 });
    c.fillStyle = '#231c16';
    c.fillRect(56, 318, w - 112, 10);
    c.fillRect(56, 384, w - 112, 5);
    txt(c, '№ 214   суббота   цена 3 коп.', w / 2, 357, 50, '#231c16', { f: F.o, w: 600, max: 1100 });
    txt(c, 'ПЕРВЫЙ СНЕГ', w * 0.5, 480, 150, '#231c16', { f: F.o, w: 700, max: 1280 });
    // fotka: paneláky pod sněhem
    const X = 56,
      Y = 590,
      P = 800,
      Q = 560,
      G = c.createLinearGradient(0, Y, 0, Y + Q);
    G.addColorStop(0, '#7c7466');
    G.addColorStop(1, '#bdb296');
    c.fillStyle = G;
    c.fillRect(X, Y, P, Q);
    for (const [x, y, ww, hh, k] of [
      [60, 190, 170, 330, '#5a5348'],
      [260, 120, 210, 400, '#3f3a32'],
      [500, 220, 150, 300, '#5f584c'],
      [660, 160, 140, 360, '#48423a']
    ] as const) {
      c.fillStyle = k;
      c.fillRect(X + x, Y + y, ww, hh);
      c.fillStyle = '#e2d8bd';
      c.fillRect(X + x - 4, Y + y - 12, ww + 8, 14);
      for (let j = 0; j < hh / 36 - 1; j++)
        for (let i = 0; i < ww / 30 - 1; i++) {
          c.fillStyle = r() < 0.3 ? '#e8d9a8' : '#29251f';
          c.fillRect(X + x + 14 + i * 30, Y + y + 18 + j * 36, 15, 19);
        }
    }
    c.fillStyle = '#e2d8bd';
    c.beginPath();
    c.moveTo(X, Y + Q);
    c.lineTo(X, Y + Q - 70);
    c.quadraticCurveTo(X + P / 2, Y + Q - 130, X + P, Y + Q - 56);
    c.lineTo(X + P, Y + Q);
    c.fill();
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(240,232,210,.8)';
      c.beginPath();
      c.arc(X + r() * P, Y + r() * Q, r.f(2, 6), 0, TAU);
      c.fill();
    }
    c.strokeStyle = '#231c16';
    c.lineWidth = 5;
    c.strokeRect(X, Y, P, Q);
    lines(c, 900, 590, 230, 24, 25);
    lines(c, 1156, 590, 230, 24, 25);
    lines(c, 56, 1200, 380, 26, 25);
    lines(c, 474, 1200, 380, 26, 25);
    txt(c, 'ПОГОДА', 1142, 1245, 88, '#231c16', { f: F.r, max: 460 });
    lines(c, 900, 1310, 486, 6, 25);
    const cw = 44,
      cx = 912,
      cy = 1490;
    c.fillStyle = '#231c16';
    c.fillRect(cx - 5, cy - 5, cw * 11 - 10, cw * 9 + 6);
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 10; i++) {
        if (r() < 0.27) continue;
        c.fillStyle = '#d8ccaa';
        c.fillRect(cx + i * cw * 1.06, cy + j * cw, cw - 5, cw - 6);
      }
    lines(c, 56, 1870, 800, 1, 25);
    age(c, w, h, 88, { st: 6, scr: 0, fade: 0.25, edge: 0.7, fold: 2, spots: 5 });
  });
  // listy složené na sebe, hřbet vlevo, horní roh se zvedá
  const z = (x: number, y: number, k: number) =>
      0.012 + k * 0.02 + 0.016 * Math.sin(x * 3.1 + 1) * Math.sin(y * 2.3) * (k / 7) + ((0.012 * k) / 7) * Math.sin(y * 7 + x * 2) * ss(-0.7, 0.7, x),
    pg = paper('#cdbf9b', { b: 5, bs: 3.6, ba: 0.16, d: 0.4, w: 0.3, wc: '#e6dabb' });
  for (let k = 0; k < 8; k++) {
    const o = r.f(-0.022, 0.022),
      q = r.f(-0.018, 0.018);
    put(
      a,
      surf(
        (u, v) => {
          const x = (u - 0.5) * W + o * u,
            y = (v - 0.5) * H + q;
          return [x, y, z(x, y, k)];
        },
        24,
        30,
        { th: 0.008 }
      ),
      mod(pg, { c: k % 2 ? '#c6b792' : '#d3c6a3' })
    );
  }
  const cu = (x: number, y: number): P3 => {
    const s = (x + y) * 0.7071 - 0.72,
      Rr = 0.17;
    if (s <= 0) return [x, y, z(x, y, 8) + 0.01];
    const t = s / Rr,
      m = Math.min(t, 2.5),
      d = Rr * Math.sin(m) + (t > 2.5 ? (s - 2.5 * Rr) * Math.cos(2.5) : 0) - s;
    return [x + d * 0.7071, y + d * 0.7071, z(x, y, 8) + 0.01 + Rr * (1 - Math.cos(m)) + (t > 2.5 ? (s - 2.5 * Rr) * Math.sin(2.5) : 0)];
  };
  put(
    a,
    surf((u, v) => cu((u - 0.5) * W, (v - 0.5) * H), 70, 90, { th: 0.008 }),
    mod(pg, { tex: T, tm: 1, c: '#fff' })
  );
  put(
    a,
    sweep(
      Array.from({ length: 20 }, (_, i) => {
        const y = (i / 19 - 0.5) * H * 0.995;
        return [-W / 2 - 0.004, y, 0.095 + 0.01 * Math.sin(y * 3)] as P3;
      }),
      0.09,
      { rs: 18, s: () => [0.32, 1], up: [0, 0, 1] }
    ),
    pg
  );
  return { g, v: { az: 0, el: 50 } };
};

I.kniha = () => {
  const g = grp(),
    a = lay(g, 24, 0.0),
    W = 1.34,
    H = 1.86,
    T = 0.36,
    cc = '#2c4a40',
    cl_ = cloth(cc, { bs: 80, ba: 0.22, w: 0.62, wc: '#a99a76', wm: 0, wr: 0.95, d: 0.6, dc: '#17170f', sh: 0.1, va: 0.45 });
  const S = cnv(1340, 1860, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const G = '#cfa24a';
    c.strokeStyle = G;
    c.lineWidth = 16;
    c.strokeRect(120, 100, w - 220, h - 200);
    c.lineWidth = 6;
    c.strokeRect(152, 132, w - 284, h - 264);
    txt(c, 'ТАЙГА', w * 0.51, h * 0.205, 210, G, { f: F.r, max: 860 });
    const fir = (x: number, y: number, s: number) => {
      c.fillStyle = G;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(x, y - s * (1 - i * 0.165));
        c.lineTo(x - s * (0.11 + i * 0.055), y - s * (0.72 - i * 0.165));
        c.lineTo(x + s * (0.11 + i * 0.055), y - s * (0.72 - i * 0.165));
        c.fill();
      }
      c.fillRect(x - s * 0.02, y - s * 0.08, s * 0.04, s * 0.08);
    };
    c.save();
    c.beginPath();
    c.arc(w * 0.51, h * 0.54, 330, 0, TAU);
    c.clip();
    c.fillStyle = 'rgba(207,162,74,.22)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = G;
    c.beginPath();
    c.arc(w * 0.63, h * 0.45, 74, 0, TAU);
    c.fill();
    fir(w * 0.36, h * 0.68, 330);
    fir(w * 0.66, h * 0.69, 280);
    fir(w * 0.51, h * 0.71, 520);
    c.fillRect(0, h * 0.69, w, 12);
    c.restore();
    c.strokeStyle = G;
    c.lineWidth = 14;
    c.beginPath();
    c.arc(w * 0.51, h * 0.54, 330, 0, TAU);
    c.stroke();
    txt(c, 'рассказы', w * 0.51, h * 0.845, 130, G, { f: F.c, b: true, i: true, max: 620 });
    age(c, w, h, 45, { st: 0, scr: 90, fade: 0.3, edge: 0, holes: 5, spots: 0 });
  });
  const bd =
    (z: number, w: number) =>
    (x: number, y: number, z0: number): P3 => [
      x,
      y,
      z0 + z + w * (0.035 * ss(0.3, 0.72, x) * ss(0.2, 0.95, Math.abs(y)) + 0.012 * Math.sin(y * 2.2 + x))
    ];
  put(a, rbox(W, H, 0.046, 0.016, 10, { f: bd(0.026, 0) }), cl_);
  put(a, rbox(W, H, 0.046, 0.016, 14, { f: bd(T, 1) }), cl_, [0, 0, 0], [0, 0, 0], 1, { seed: 5 });
  put(
    a,
    surf(
      (u, v) => {
        const p = bd(T, 1)((u - 0.5) * (W - 0.03), (v - 0.5) * (H - 0.03), 0.0242);
        return p;
      },
      30,
      40
    ),
    mod(cl_, { tex: S, tm: 0, w: 0 }),
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 5 }
  );
  // blok listů a hřbet
  const pb = M({ c: '#d6c69c', r: 0.95, va: 0.3, b: 14, bs: [1, 1, 1], ba: 0, d: 0.5, dc: '#5a4526' });
  for (let i = 0; i < 26; i++) {
    const z = 0.056 + (i * (T - 0.085)) / 25.5,
      r = rng(i * 7 + 1);
    put(
      a,
      rbox(W - 0.1 + r.f(-0.012, 0.012), H - 0.11 + r.f(-0.012, 0.012), 0.0125, 0.002, 2, {
        f: (x, y, q) => [x, y, q + 0.01 * Math.sin(x * 4 + i) * ss(0.3, 0.7, x)]
      }),
      mod(pb, { c: ['#d9caa0', '#cbb98c', '#d2c296', '#c2ae80'][i % 4] }),
      [0.015, 0, z]
    );
  }
  put(
    a,
    surf(
      (u, v) => {
        const t = (u - 0.5) * PI,
          y = (v - 0.5) * H;
        return [-W / 2 + 0.02 - 0.085 * Math.cos(t) - 0.012, y, T / 2 + 0.012 + Math.sin(t) * (T / 2 + 0.012)];
      },
      24,
      40,
      { th: 0.035 }
    ),
    cl_,
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 5 }
  );
  for (const y of [-0.62, -0.52, 0.52, 0.62])
    put(
      a,
      surf(
        (u, v) => {
          const t = (u - 0.5) * PI * 0.96;
          return [-W / 2 + 0.02 - 0.0885 * Math.cos(t) - 0.0125, y + (v - 0.5) * 0.022, T / 2 + 0.012 + Math.sin(t) * (T / 2 + 0.015)];
        },
        24,
        1
      ),
      mod(gold, { d: 0.7 })
    );
  put(
    a,
    sweep(
      cr(
        [
          [0.1, -H / 2 + 0.2, 0.24],
          [0.11, -H / 2 - 0.02, 0.23],
          [0.13, -H / 2 - 0.12, 0.12],
          [0.1, -H / 2 - 0.24, 0.025],
          [0.16, -H / 2 - 0.4, 0.02]
        ],
        40
      ),
      rect(0.075, 0.008, 0.3),
      { up: [0, 0.3, 1] }
    ),
    M({ c: '#a3261c', r: 0.5, sh: 0.3, shc: '#e08a70', b: 14, bs: 60, ba: 0.15, d: 0.3 })
  );
  return { g, v: { az: 0, el: 47 } };
};

I.sachy = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 38 * D2R, 0]),
    S = 2.0,
    T = 0.15,
    q = S / 8.6,
    wd = wood('#8a5228', '#4a2612', { ps: [0.9, 8, 8], coat: 0.4, coatR: 0.16, r: 0.4, d: 0.5, w: 0.5 }),
    sg = wood('#d3ab6c', '#a87a42', { ps: [1.2, 9, 9], coat: 0.4, coatR: 0.14, r: 0.38, d: 0.45, w: 0.2 }),
    dk = wood('#4a2614', '#28120a', { ps: [1.2, 9, 9], coat: 0.4, coatR: 0.14, r: 0.36, d: 0.4, w: 0.2, wc: '#8a5a38' });
  for (const s of [-1, 1]) put(a, rbox(S / 2 - 0.004, T, S, 0.02, 3), wd, [(s * S) / 4, T / 2, 0], [0, 0, 0], 1, { seed: s + 4 });
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++)
      put(a, rbox(q - 0.003, 0.012, q - 0.003, 0.002), (i + j) % 2 ? sg : dk, [(i - 3.5) * q + (i < 4 ? -0.004 : 0.004), T + 0.002, (j - 3.5) * q]);
  for (const z of [-0.55, 0.55])
    put(a, rbox(0.16, 0.05, 0.012, 0.004), mod(brass, { ru: 0.1 }), [0, T - 0.04, S / 2 + 0.004 - (z > 0 ? 0 : S + 0.008)]);
  put(
    a,
    sweep(
      cr(
        [
          [-0.14, 0.09, S / 2 + 0.01],
          [0, 0.115, S / 2 + 0.03],
          [0.12, 0.09, S / 2 + 0.012]
        ],
        14
      ),
      0.013
    ),
    brass
  );
  const w_ = M({
      c: '#d9b06a',
      c2: '#a87a3c',
      pat: 2,
      ps: [9, 1.4, 9],
      pa: 0.5,
      r: 0.3,
      coat: 0.6,
      coatR: 0.09,
      va: 0.3,
      d: 0.45,
      w: 0.35,
      wc: '#efdcae',
      wm: 0
    }),
    b_ = M({ c: '#2a211d', r: 0.26, coat: 0.7, coatR: 0.08, va: 0.3, d: 0.35, w: 0.5, wc: '#8a6a48', wm: 0 }),
    bs: number[][] = [
      [0, 0],
      [0.122, 0, 0.01],
      [0.126, 0.05, 0.015],
      [0.105, 0.075, 0.01],
      [0.108, 0.095, 0.01],
      [0.075, 0.13, 0.03]
    ];
  const PC: Record<string, (h: THREE.Object3D, m: any, o: any) => void> = {
    p: (h, m) =>
      put(
        h,
        lathe(
          [
            ...bs,
            [0.045, 0.27, 0.03],
            [0.078, 0.29, 0.01],
            [0.05, 0.315, 0.01],
            [0.045, 0.32],
            ...Array.from({ length: 12 }, (_, i) => {
              const t = -1.0 + (i / 11) * 2.57;
              return [0.078 * Math.cos(t), 0.385 + 0.078 * Math.sin(t)];
            })
          ],
          { seg: 44, cr: 30 }
        ),
        m
      ),
    r: (h, m) => {
      put(h, lathe([...bs, [0.062, 0.32, 0.04], [0.095, 0.35, 0.01], [0.095, 0.46, 0.008], [0.066, 0.46], [0.066, 0.42], [0, 0.42]], { seg: 44 }), m);
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * TAU;
        put(h, rbox(0.062, 0.05, 0.032, 0.006), m, [Math.sin(t) * 0.081, 0.475, Math.cos(t) * 0.081], [0, t, 0]);
      }
    },
    b: (h, m, o) => {
      put(
        h,
        lathe(
          [
            ...bs,
            [0.044, 0.38, 0.05],
            [0.083, 0.405, 0.01],
            [0.05, 0.43, 0.01],
            [0.078, 0.5, 0.05],
            [0.05, 0.6, 0.05],
            [0.018, 0.645, 0.01],
            [0, 0.65]
          ],
          { seg: 44, k: 5 }
        ),
        m
      );
      put(h, sph(0.026, 16), o, [0, 0.665, 0]);
    },
    q: (h, m, o) => {
      put(
        h,
        lathe([...bs, [0.048, 0.5, 0.06], [0.088, 0.53, 0.01], [0.05, 0.555, 0.01], [0.092, 0.7, 0.01], [0.07, 0.7], [0, 0.68]], { seg: 44, k: 4 }),
        m
      );
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * TAU;
        put(h, sph(0.02, 10), m, [Math.sin(t) * 0.082, 0.705, Math.cos(t) * 0.082]);
      }
      put(h, sph(0.04, 18), o, [0, 0.72, 0]);
    },
    k: (h, m, o) => {
      put(
        h,
        lathe([...bs, [0.05, 0.54, 0.06], [0.092, 0.57, 0.01], [0.052, 0.595, 0.01], [0.092, 0.74, 0.02], [0.055, 0.79, 0.02], [0, 0.8]], {
          seg: 44,
          k: 4
        }),
        m
      );
      put(
        h,
        lathe(
          [
            [0.018, 0.79],
            [0.012, 0.83],
            [0.034, 0.87, 0.01],
            [0.0, 0.91]
          ],
          { seg: 18 }
        ),
        o
      );
    },
    n: (h, m) => {
      put(h, lathe([...bs, [0.09, 0.15, 0.01], [0, 0.155]], { seg: 44 }), m);
      put(
        h,
        puff(
          'M -.075 .14 C -.09 .26 -.07 .33 -.03 .39 L -.05 .47 L -.005 .435 C .05 .44 .10 .40 .135 .335 C .155 .30 .15 .265 .12 .26 C .09 .255 .07 .285 .035 .28 C .075 .24 .085 .19 .08 .14 Z',
          d => Math.min(0.052, 0.012 + d * 1.25),
          0.055,
          100,
          { nz: 22 }
        ),
        m
      );
    }
  };
  const P = (k: string, i: number, j: number, wh: boolean, ry = 0, s = 1.42) =>
    PC[k](sub(a, [(i - 3.5) * q, T + 0.008, (j - 3.5) * q], [0, ry, 0], s), wh ? w_ : b_, wh ? b_ : w_);
  P('k', 2, 1, false);
  P('q', 5, 2, true);
  P('r', 0, 0, false);
  P('n', 3, 5, true, -0.9);
  P('p', 1, 4, false);
  P('p', 5, 5, true);
  P('b', 7, 4, true);
  P('p', 4, 3, false);
  P('p', 2, 7, true);
  P('n', 6, 0, false, 2.2);
  const l = sub(a, [(6.6 - 3.5) * q, T + 0.17, (6.7 - 3.5) * q], [0, 0.5, PI / 2], 1.42);
  PC.p(l, b_, w_);
  return { g, v: { az: 0, el: 33 } };
};

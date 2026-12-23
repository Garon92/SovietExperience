// Materiál a suroviny.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, alu, brass, copper, chrome, paint as pmet, wood, leather, cloth, rubber, bake, plast, paper, label } from './mats';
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
  pshape,
  circ,
  type P3,
  type P2,
  type Geo
} from './kit';
import { lay } from './i04_zbrane';
import { pl } from './i05_pristroje';
const hemp = M({
  c: '#a5834f',
  c2: '#6d5330',
  pat: 1,
  ps: [9, 9, 9],
  pa: 0.5,
  r: 1,
  va: 0.45,
  b: 14,
  bs: 60,
  ba: 0.35,
  b2: 8,
  bs2: 40,
  ba2: 0.35,
  d: 0.7,
  dc: '#3a2a16',
  sh: 0.2,
  shc: '#dcc79a'
});

I.hrebiky = () => {
  const g = grp(),
    W = 1.02,
    H = 0.92,
    D = 0.64,
    cb = paper('#a5834f', { ba: 0.14, d: 0.5, w: 0.5, wc: '#d9c69a' }),
    r = rng(21),
    nl = lathe(
      [
        [0, 0],
        [0.018, 0.07],
        [0.021, 0.1],
        [0.021, 0.8, 0.004],
        [0.052, 0.81, 0.006],
        [0.052, 0.832, 0.006],
        [0, 0.836]
      ],
      { seg: 14, k: 2 }
    ),
    ms = [mod(steel, { ru: 0.12, c: '#a3a3a0' }), mod(steel, { ru: 0.34, c: '#8d8c88' }), mod(steel, { ru: 0.55, c: '#85827c' })],
    N = (p: P3, rr: P3, s = 1) => put(g, nl, ms[(r() * 2.6) | 0], p, rr, s);
  const L = cnv(1100, 1000, (c, w, h) => {
    c.fillStyle = '#c9b182';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#8f2a1a';
    c.fillRect(0, h * 0.13, w, h * 0.3);
    txt(c, 'ГВОЗДИ', w / 2, h * 0.285, 205, '#ecdcb0', { f: F.r, max: 850 });
    txt(c, '3 × 70', w / 2, h * 0.57, 190, '#2b2118', { f: F.o, w: 700 });
    txt(c, 'строительные', w / 2, h * 0.725, 82, '#2b2118', { f: F.n, b: true });
    txt(c, 'вес 1 кг   ГОСТ 4028', w / 2, h * 0.82, 66, '#2b2118', { f: F.n, b: true });
    c.strokeStyle = '#2b2118';
    c.lineWidth = 8;
    c.strokeRect(26, 26, w - 52, h - 52);
    age(c, w, h, 63, { st: 7, scr: 16, fade: 0.35, edge: 0.6, fold: 3 });
  });
  const b = sub(g, [-0.34, 0, -0.22], [0, 0.12, 0]),
    wl = (w: number, x: number, z: number, ry: number, m?: any) => {
      put(b, rbox(w, H, 0.024, 0.008), cb, [x, H / 2, z], [0, ry, 0]);
      if (m)
        put(
          b,
          surf((u, v) => [(u - 0.5) * w * 0.99, v * H * 0.99, 0], 6, 6),
          m,
          [x + Math.sin(ry) * 0.0145, 0, z + Math.cos(ry) * 0.0145],
          [0, ry, 0]
        );
    };
  wl(W, 0, D / 2, 0, mod(cb, { tex: L, tm: 1, c: '#fff', w: 0 }));
  wl(W, 0, -D / 2, 0);
  wl(D, W / 2, 0, PI / 2);
  wl(D, -W / 2, 0, PI / 2);
  for (const [s, an, L2] of [
    [-1, 1.0, 0.34],
    [1, 0.55, 0.34]
  ] as const)
    put(
      b,
      surf((u, v) => [s * (W / 2 + Math.sin(an) * v * L2), H + Math.cos(an) * v * L2 + 0.015 * Math.sin(u * 6) * v, (u - 0.5) * D * 0.95], 10, 6, {
        th: 0.02
      }),
      cb
    );
  put(
    b,
    surf((u, v) => [(u - 0.5) * W * 0.98, H + Math.cos(0.9) * v * 0.4 + 0.02 * Math.sin(u * 5) * v, -D / 2 - Math.sin(0.9) * v * 0.4], 10, 6, {
      th: 0.02
    }),
    cb
  );
  put(b, rbox(W * 0.96, 0.02, D * 0.94, 0.004), M({ c: '#3c3228', r: 1 }), [0, H * 0.55, 0]);
  for (let i = 0; i < 62; i++) {
    const x = r.f(-0.44, 0.44),
      z = r.f(-0.25, 0.25),
      q = sub(b, [x, r.f(0.18, 0.4), z], [r.f(-0.28, 0.28) - z, 0 * r(), r.f(-0.3, 0.3) + x * 0.6]);
    put(q, nl, ms[(r() * 2.6) | 0]);
  }
  for (let i = 0; i < 6; i++)
    put(
      b,
      nl,
      ms[(r() * 2.4) | 0],
      [r.f(0.12, 0.34), H + r.f(0.02, 0.1), r.f(-0.2, 0.2)],
      [r.f(-0.25, 0.25), r.f(-0.5, 0.5), PI / 2 + r.f(-0.25, 0.1)]
    );
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU,
      k = Math.pow(r(), 0.6),
      x = 0.42 + Math.cos(a) * k * 0.74,
      z = 0.58 + Math.sin(a) * k * 0.38,
      y = 0.035 + (1 - k) * 0.13 * r(),
      q = sub(g, [x, y, z], [0, r() * TAU, 0]);
    put(q, nl, ms[(r() * 2.6) | 0], [-0.4, 0, 0], [0, 0, -PI / 2 + 0.035]);
  }
  return { g, v: { az: 14, el: 27 } };
};

I.prkna = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 33 * D2R, 0]),
    r = rng(8),
    T = 0.125,
    W = 0.43,
    cs = [
      ['#a8824f', '#6b4a28'],
      ['#98764c', '#5a3f24'],
      ['#b08d5c', '#735131'],
      ['#8a7355', '#4f3d29'],
      ['#a57f4e', '#604226'],
      ['#9b8059', '#5c452b']
    ];
  const E = (seed: number) =>
    cnv(512, 160, (c, w, h) => {
      c.fillStyle = '#c69d63';
      c.fillRect(0, 0, w, h);
      const q = rng(seed);
      c.lineWidth = 6;
      const cx = w * q.f(0.2, 0.8),
        cy = h * q.f(1.6, 3.2);
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = i % 2 ? 'rgba(110,68,32,.65)' : 'rgba(150,100,52,.5)';
        c.beginPath();
        c.arc(cx, cy, 60 + i * 22, 0, TAU);
        c.stroke();
      }
      c.strokeStyle = 'rgba(40,24,12,.8)';
      c.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const x = q.f(0.1, 0.9) * w;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + q.f(-26, 26), h * q.f(0.4, 1));
        c.stroke();
      }
    });
  let k = 0;
  const pk = (x: number, y: number, z: number, L: number, ry: number, w = W) => {
    const c = cs[k % 6],
      q = sub(a, [x, y, z], [r.f(-0.02, 0.02), ry, r.f(-0.008, 0.008)]),
      s = k++ * 9.1,
      f = (X: number, Y: number, Z: number): P3 => [
        X + 0.018 * (n3(Z * 14, Y * 14, s) - 0.5) * ss(0.42, 0.5, Math.abs(X) / L),
        Y + 0.012 * (fb(X * 2, Z * 5, s, 2) - 0.5) + 0.012 * Math.cos(X * 1.4 + s),
        Z + 0.014 * (fb(X * 3, s, Y * 6, 2) - 0.5)
      ];
    put(
      q,
      rbox(L, T, w, 0.018, 9, { f }),
      wood(c[0], c[1], { ps: [0.55, 7, 7], bs: [22, 22, 22], ba: 0.24, d: 0.55, w: 0.55, wc: '#d4b483', va: 0.5, r: 0.75, sc: 0.5 })
    );
    for (const e of [-1, 1])
      put(
        q,
        surf((u, v) => [e * (L / 2 + 0.003), (v - 0.5) * (T - 0.02), (u - 0.5) * -e * (w - 0.02)], 8, 3),
        M({ c: '#fff', tex: E(k * 7), tm: 1, r: 0.9, va: 0.4, d: 0.5, b: 1, bs: 40, ba: 0.2 })
      );
    for (const e of [-1, 1])
      if (r() > 0.3) put(q, cyl(0.018, 0.012, 0.003, { seg: 12 }), mod(steel, { ru: 0.6 }), [e * (L / 2 - 0.12), T / 2 + 0.004, r.f(-0.12, 0.12)]);
    if (r() > 0.25)
      put(
        q,
        lathe(
          [
            [0, 0.003],
            [0.05, 0.002],
            [0.07, -0.004]
          ],
          { seg: 24 }
        ),
        M({ c: '#3b2412', r: 0.7, b: 12, bs: 60, ba: 0.4, d: 0.3 }),
        [r.f(-0.7, 0.7), T / 2 + 0.006, r.f(-0.1, 0.1)],
        [0, 0, 0],
        [1.4, 1, 0.8]
      );
  };
  pk(0.02, T / 2, -0.225, 2.3, 0.01);
  pk(-0.06, T / 2, 0.225, 2.36, -0.008);
  pk(0.08, T * 1.53, -0.215, 2.22, -0.012);
  pk(-0.02, T * 1.53, 0.22, 2.28, 0.014);
  pk(-0.05, T * 2.56, -0.2, 2.34, 0.01);
  pk(0.09, T * 2.56, 0.225, 2.12, -0.02);
  pk(0.02, T * 3.6, 0.02, 2.2, 0.055, 0.44);
  // provaz na dvou místech a uzel
  for (const [x, s] of [
    [-0.62, 0],
    [0.6, 3]
  ]) {
    const h = T * 3.08,
      d = 0.465,
      P: P3[] = [
        [x, 0.0, -d],
        [x + 0.01, h * 0.5, -d - 0.025],
        [x, h + 0.0, -d + 0.01],
        [x + 0.01, h + 0.1, -0.24],
        [x + 0.015, h + 0.175, -0.02],
        [x, h + 0.15, 0.24],
        [x, h + 0.02, d - 0.0],
        [x - 0.01, h * 0.5, d + 0.025],
        [x, 0.0, d],
        [x, -0.02, 0]
      ];
    for (const o of [0, 0.075])
      put(
        a,
        rope(
          cr(
            P.map(p => [p[0] + o + 0.02 * Math.sin(p[2] * 7 + s), p[1] + 0.03, p[2]] as P3),
            60,
            true
          ),
          0.036,
          { closed: true, pitch: 0.15 }
        ),
        hemp
      );
    if (!s) {
      put(
        a,
        rope(
          cr(
            [
              [x + 0.03, h + 0.2, 0.05],
              [x + 0.1, h + 0.27, 0.02],
              [x + 0.06, h + 0.29, -0.07],
              [x - 0.03, h + 0.25, -0.03],
              [x - 0.05, h + 0.21, 0.06],
              [x + 0.02, h + 0.26, 0.08]
            ],
            40
          ),
          0.036,
          { pitch: 0.15 }
        ),
        hemp
      );
      put(
        a,
        rope(
          cr(
            [
              [x + 0.06, h + 0.24, 0.06],
              [x + 0.16, h + 0.22, 0.18],
              [x + 0.25, h + 0.16, 0.3],
              [x + 0.3, h + 0.06, 0.47],
              [x + 0.33, h - 0.14, 0.54]
            ],
            40
          ),
          0.034,
          { pitch: 0.15 }
        ),
        hemp
      );
      put(
        a,
        rope(
          cr(
            [
              [x - 0.02, h + 0.24, 0.02],
              [x - 0.13, h + 0.2, 0.1],
              [x - 0.22, h + 0.12, 0.26]
            ],
            24
          ),
          0.034,
          { pitch: 0.15 }
        ),
        hemp
      );
    }
  }
  return { g, v: { az: 0, el: 33 } };
};

I.drevo = () => {
  const g = grp(),
    bk = M({
      c: '#6b533c',
      c2: '#33261b',
      pat: 11,
      ps: [3, 14, 14],
      pa: 0.6,
      r: 1,
      va: 0.5,
      b: 11,
      bs: 13,
      ba: 0.8,
      b2: 1,
      bs2: 50,
      ba2: 0.3,
      d: 0.5
    }),
    sp = wood('#c1935a', '#8a5f33', { ps: [0.8, 8, 8], bs: [20, 20, 20], ba: 0.3, r: 0.85, d: 0.35, w: 0, va: 0.45 });
  const E = (seed: number) =>
    cnv(900, 900, (c, w) => {
      const q = rng(seed);
      c.fillStyle = '#d0a468';
      c.fillRect(0, 0, w, w);
      c.translate(w / 2, w / 2);
      for (let i = 30; i > 0; i--) {
        c.strokeStyle = i % 2 ? 'rgba(122,76,36,.6)' : 'rgba(170,118,62,.5)';
        c.lineWidth = q.f(4, 11);
        c.beginPath();
        for (let k = 0; k <= 60; k++) {
          const a = (k / 60) * TAU,
            r = i * 15 * (1 + 0.07 * Math.sin(a * 2 + seed) + 0.05 * fb(Math.cos(a) * 2 + seed, Math.sin(a) * 2, i * 0.05));
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
      }
      c.fillStyle = 'rgba(90,52,24,.45)';
      c.beginPath();
      c.arc(0, 0, 130, 0, TAU);
      c.fill();
      c.strokeStyle = '#2a190c';
      for (let i = 0; i < 9; i++) {
        const a = q() * TAU,
          L = q.f(120, 420);
        c.lineWidth = q.f(4, 13);
        c.beginPath();
        c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        c.lineTo(Math.cos(a + 0.05) * L * 0.6, Math.sin(a + 0.05) * L * 0.6);
        c.lineTo(Math.cos(a) * L, Math.sin(a) * L);
        c.stroke();
      }
    });
  const lg = (p: P3, rx: number, ry: number, R: number, L: number, k: number, seed: number) => {
    // k: 0 celé, 1 půlka, 2 čtvrtka
    const q = sub(sub(g, p, [0, ry, 0]), [0, 0, 0], [rx, 0, 0]),
      rr = (y: number, z: number, x: number) =>
        R * (1 + 0.1 * (fb(y / R + seed, z / R, x * 1.5, 2) - 0.5)) + 0.03 * (rd(x * 2.2 + seed, Math.atan2(y, z) * 1.8) - 0.5),
      f = (x: number, y: number, z: number) => {
        let d = Math.hypot(y, z) - rr(y, z, x);
        const e = 0.02 * (rd(x * 2.5 + seed, z * 9 + y * 9) - 0.5) + 0.012 * Math.sin((z + y) * 40 + x * 2);
        if (k === 1) d = Math.max(d, -y + e);
        if (k === 2) d = Math.max(d, -y + e, -z + e);
        return Math.max(d, Math.abs(x + 0.03 * z) - L / 2 + 0.012 * n3(y * 16, z * 16, seed));
      },
      m = sdf(f, [-L / 2 - 0.06, k ? -0.06 : -R * 1.2, k === 2 ? -0.06 : -R * 1.2, L / 2 + 0.06, R * 1.2, R * 1.2], 110);
    const [A, B, C] = split(m, (x, y, z) => (Math.abs(x + 0.03 * z) > L / 2 - 0.025 ? 1 : Math.hypot(y, z) > rr(y, z, x) - 0.022 ? 0 : 2), 3);
    put(q, A, bk);
    put(
      q,
      puv(B, 2, 1, [-R * 1.15, -R * 1.15, R * 1.15, R * 1.15]),
      M({ c: '#fff', tex: E(seed), tm: 1, r: 0.9, va: 0.35, d: 0.3, b: 4, bs: 50, ba: 0.1 })
    );
    put(q, C, sp);
  };
  const y = 62 * D2R;
  lg([-0.62, 0.3, 0.02], 0.3, y, 0.3, 1.25, 0, 3);
  lg([0.04, 0.02, 0.06], 0.1, y + 0.05, 0.37, 1.32, 1, 7);
  lg([0.72, 0.27, -0.03], 1.9, y - 0.04, 0.28, 1.22, 0, 12);
  lg([-0.32, 0.52, -0.02], -0.35, y + 0.1, 0.4, 1.28, 2, 17);
  lg([0.36, 0.6, 0.02], 2.4, y - 0.06, 0.27, 1.3, 0, 22);
  lg([0.02, 0.84, 0.0], 0.75, y + 0.16, 0.37, 1.18, 2, 28);
  return { g, v: { az: 0, el: 21 } };
};

I.latka = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 0.42, 0]),
    T = cnv(1024, 1024, (c, w) => {
      c.fillStyle = '#24406a';
      c.fillRect(0, 0, w, w);
      const r = rng(4),
        fl = (x: number, y: number, s: number, k: number, ro: number) => {
          for (const dx of [-w, 0, w])
            for (const dy of [-w, 0, w]) {
              c.save();
              c.translate(x + dx, y + dy);
              c.rotate(ro);
              c.scale(s, s);
              c.strokeStyle = '#7f9460';
              c.lineWidth = 7;
              c.beginPath();
              c.moveTo(0, 0);
              c.quadraticCurveTo(26, 40, 8, 88);
              c.stroke();
              c.fillStyle = '#7f9460';
              for (const q of [-1, 1]) {
                c.beginPath();
                c.ellipse(16 + q * 22, 60, 24, 10, q * 0.7, 0, TAU);
                c.fill();
              }
              for (let i = 0; i < 5; i++) {
                c.rotate(TAU / 5);
                c.fillStyle = k ? '#ddcfa6' : '#b93a28';
                c.beginPath();
                c.ellipse(0, -30, 21, 28, 0, 0, TAU);
                c.fill();
                c.fillStyle = k ? '#c2ac78' : '#8b2417';
                c.beginPath();
                c.ellipse(0, -20, 6, 14, 0, 0, TAU);
                c.fill();
              }
              c.fillStyle = k ? '#b93a28' : '#e6bf4a';
              c.beginPath();
              c.arc(0, 0, 14, 0, TAU);
              c.fill();
              c.restore();
            }
        };
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++)
          fl(((i + 0.5 + (j % 2) * 0.5) * w) / 4 + r.f(-14, 14), ((j + 0.5) * w) / 4 + r.f(-14, 14), 1.12, (i + j) % 2, r() * TAU);
      c.fillStyle = '#ddcfa6';
      for (let i = 0; i < 70; i++) {
        c.beginPath();
        c.arc(r() * w, r() * w, 5, 0, TAU);
        c.fill();
      }
    });
  // jeden pruh látky poskládaný do hada
  const D = 1.18,
    W = 1.62,
    h = 0.098,
    n = 7,
    Q: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const y = h * (n - 1 - i) + 0.05,
      d = i % 2 ? 1 : -1,
      ex = 0.035 * Math.sin(i * 2.7),
      z0 = ((-d * D) / 2) * -1;
    for (let k = 0; k <= 14; k++) Q.push([mix(-d * -1 * (D / 2 - 0.06), d * -1 * (D / 2 - 0.06), k / 14) * -1 + ex * (d > 0 ? 1 : -1), y]);
    if (i < n - 1)
      for (let k = 1; k < 7; k++) {
        const t = (k / 7) * PI;
        Q.push([(D / 2 - 0.06 + (h / 2 + 0.02) * Math.sin(t)) * -d * -1 * 1 + ex * (d > 0 ? 1 : -1), y - h / 2 + (h / 2) * Math.cos(t)]);
      }
  }
  const m = cloth('#ffffff', { tex: T, tm: 1, bs: 90, ba: 0.16, d: 0.35, va: 0.3, sh: 0.25 }),
    C = cr(
      Q.map(q => [0, q[1], q[0]] as P3),
      520
    ),
    per = 74;
  for (let s = 0; s * per < 520; s++)
    put(
      a,
      surf(
        (u, v) => {
          const k = Math.min(520, s * per + v * per),
            i = Math.min(519, k | 0),
            p = C[i].clone().lerp(C[i + 1], k - i),
            x = (u - 0.5) * W * (1 - 0.025 * (p.y < 0.3 ? 1 : 0)) + 0.02 * Math.sin(p.y * 23 + p.z * 2),
            e = Math.abs(u - 0.5) * 2,
            sag = -0.05 * Math.pow(e, 4) * ss(0.1, 0.7, p.y);
          return [
            x,
            p.y + sag + 0.02 * (rd(x * 2.2, p.z * 2.2 + p.y * 0.6, 1) - 0.5) * ss(0.1, 0.6, p.y) * 2,
            p.z + 0.016 * Math.sin(x * 3.2 + p.y * 9)
          ];
        },
        46,
        60,
        { th: 0.034, uv: (u, v) => [u, v] }
      ),
      m
    );
  // přehozený roh navrchu
  const top = h * (n - 1) + 0.1;
  put(
    a,
    surf(
      (u, v) => {
        const x = mix(-0.1, 0.8, u),
          z = mix(-0.52, 0.58, v),
          k = ss(0.0, 1.3, u + v * 1.0 - 0.62),
          R = 0.1,
          t = Math.max(0, z - 0.54);
        return [
          x + 0.03 * Math.sin(z * 5),
          top + 0.02 + 0.035 * (rd(x * 3 + 4, z * 3) - 0.3) - 0.1 * ss(0.66, 0.82, x) - 0.24 * ss(0.44, 0.6, z) * k,
          z + 0.05 * Math.sin(x * 4) - 0.02 * t
        ];
      },
      40,
      48,
      { th: 0.026, uv: (u, v) => [u * 0.55 + 0.2, v * 0.68 + 0.1] }
    ),
    mod(m, { c: '#e9e2d6' })
  );
  return { g, v: { az: 0, el: 33 } };
};

I.drat = () => {
  const g = grp(),
    a = sub(g, [0, 0.22, 0], [0.0, 0, 0.0]),
    r = rng(5),
    m = mod(steel, { c: '#b0afa8', r: 0.36, ru: 0.26, d: 0.4, w: 0, sc: 0 }),
    R = 0.8,
    wr = 0.0245,
    C = 19;
  for (let i = 0; i < C; i++) {
    const p0 = r() * TAU,
      q0 = Math.sqrt(r()) * 0.15,
      e = r.f(-0.05, 0.05),
      f = r() * TAU,
      P: P3[] = [];
    for (let k = 0; k < 90; k++) {
      const t = (k / 90) * TAU,
        an = p0 + 0.9 * Math.sin(t + f),
        q = q0 * (1 + 0.3 * Math.sin(t * 2 + f)),
        rr = R + Math.cos(an) * q * 1.15 + e * Math.cos(t * 2 + f) + 0.008 * Math.sin(t * 7 + f);
      P.push([Math.cos(t) * rr * 1.04, Math.sin(an) * q * 0.95, Math.sin(t) * rr]);
    }
    put(a, sweep(P, wr, { closed: true, rs: 7 }), m);
  }
  // omotávky a volný konec
  for (const t of [0.6, 2.75, 4.7])
    for (let k = 0; k < 4; k++) {
      const T = t + k * 0.056,
        P: P3[] = Array.from({ length: 22 }, (_, i) => {
          const an = (i / 22) * TAU,
            rr = R + Math.cos(an) * 0.245;
          return [Math.cos(T + 0.02 * Math.sin(an)) * rr * 1.04, Math.sin(an) * 0.2, Math.sin(T + 0.02 * Math.sin(an)) * rr];
        });
      put(a, sweep(P, wr * 0.95, { closed: true, rs: 7 }), mod(m, { c: '#9a9992' }));
    }
  put(
    a,
    sweep(
      cr(
        [
          [-0.55, 0.1, 0.66],
          [-0.1, 0.2, 0.92],
          [0.36, 0.17, 0.98],
          [0.78, 0.02, 0.92],
          [1.08, -0.14, 0.7],
          [1.22, -0.15, 0.4],
          [1.14, -0.1, 0.18],
          [1.18, 0.05, 0.08]
        ],
        90
      ),
      wr,
      { rs: 8 }
    ),
    m
  );
  put(
    a,
    sweep(
      cr(
        [
          [0.62, 0.15, -0.55],
          [0.3, 0.27, -0.8],
          [-0.05, 0.34, -0.84],
          [-0.3, 0.46, -0.74],
          [-0.36, 0.56, -0.62]
        ],
        50
      ),
      wr,
      { rs: 8 }
    ),
    m
  );
  return { g, v: { az: 0, el: 47 } };
};

I.izolepa = () => {
  const g = grp(),
    t = sub(sub(g, [-0.06, 0.84, 0], [0, 47 * D2R, 0]), [0, 0, 0], [0, 0, PI / 2]),
    bl = M({ c: '#1f5cb4', r: 0.26, coat: 0.35, coatR: 0.12, va: 0.3, b: 1, bs: 7, ba: 0.16, d: 0.3, dc: '#1a1d26', sc: 0.5, wc: '#7fa6dc' }),
    H = 0.5,
    R1 = 0.84;
  put(
    t,
    lathe(
      [
        [0.45, -H / 2 + 0.012],
        [0.46, -H / 2],
        [R1, -H / 2 + 0.006, 0.02],
        [R1 + 0.005, 0, 0.4],
        [R1, H / 2 - 0.006, 0.02],
        [0.46, H / 2],
        [0.45, H / 2 - 0.012]
      ],
      { seg: 130, k: 5, cr: 30 }
    ),
    mod(bl, { b2: 12, bs2: 30, ba2: 0.35 }),
    [0, 0, 0],
    [0, 0, 0],
    1,
    { noseed: true }
  );
  const K = cnv(1024, 256, (c, w, h) => {
    c.fillStyle = '#b8975f';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) txt(c, i % 2 ? 'ПВХ' : 'ИЗОЛЕНТА', w * (0.125 + i * 0.25), h / 2, 74, '#5b2a1a', { f: F.o, w: 700 });
    age(c, w, h, 3, { st: 6, fade: 0.3 });
  });
  put(
    t,
    lathe(
      [
        [0.4, -H / 2 - 0.012, 0.006],
        [0.455, -H / 2 - 0.012, 0.006],
        [0.455, H / 2 + 0.012, 0.006],
        [0.4, H / 2 + 0.012, 0.006],
        [0.4, -H / 2 - 0.012]
      ],
      { seg: 100 }
    ),
    paper('#b8975f', { d: 0.5, w: 0.6, wc: '#e2cb9a' })
  );
  put(
    t,
    surf(
      (u, v) => {
        const a = u * TAU;
        return [Math.sin(-a) * 0.398, (v - 0.5) * H * 0.96, Math.cos(a) * 0.398];
      },
      90,
      2
    ),
    mod(paper('#fff'), { tex: K, tm: 1, w: 0 })
  );
  // odlepený konec: z obvodu na zem a zvlnit
  const G = sub(g, [-0.06, 0, 0], [0, 47 * D2R, 0]),
    P = cr(
      [
        [0, 0.84 + 0.84 * Math.cos(0.9), 0.846 * Math.sin(0.9)],
        [0, 0.84 + 0.85 * Math.cos(1.45), 0.856 * Math.sin(1.45)],
        [0, 0.56, 0.93],
        [0, 0.25, 1.02],
        [0, 0.05, 1.18],
        [0, 0.025, 1.42],
        [0, 0.06, 1.62],
        [0, 0.2, 1.72],
        [0, 0.31, 1.66],
        [0, 0.29, 1.54]
      ],
      90
    );
  put(
    G,
    surf(
      (u, v) => {
        const k = Math.min(89, (v * 90) | 0),
          f = v * 90 - k,
          p = P[k].clone().lerp(P[k + 1], f),
          e = ss(0.95, 1, v) * 0.03 * (n3(u * 20, 3) - 0.5);
        return [
          (u - 0.5) * (H - 0.02) + 0.05 * ss(0.35, 1, v) + 0.02 * Math.sin(v * 9),
          p.y + 0.012 * Math.sin(u * 6 + v * 12) * ss(0.3, 0.6, v),
          p.z + e
        ];
      },
      14,
      110,
      { th: 0.013, cr: 50 }
    ),
    bl
  );
  return { g, v: { az: 0, el: 20 } };
};

I.lano = () => {
  const g = grp(),
    R = 0.72,
    rr = 0.088,
    P: P3[] = [],
    r = rng(3),
    T = 5.0;
  for (let i = 0; i <= 260; i++) {
    const t = (i / 260) * T,
      a = t * TAU + 0.4,
      L = [
        [0, 0],
        [0.17, 0.0],
        [0.085, 0.15],
        [0.255, 0.14],
        [0.02, 0.28],
        [0.19, 0.28]
      ],
      k = Math.min(4, t | 0),
      f = ss(0.75, 1, t - k),
      o = [mix(L[k][0], L[k + 1][0], f), mix(L[k][1], L[k + 1][1], f)],
      q = R - 0.1 + o[0] + 0.02 * Math.sin(a * 2 + k * 2);
    P.push([Math.cos(a) * q * 1.05, 0.1 + o[1] + 0.014 * Math.sin(a * 3 + k), Math.sin(a) * q]);
  }
  const e = P[P.length - 1];
  P.push([e[0] * 0.72, e[1] + 0.05, e[2] * 0.9 + 0.02]);
  put(g, rope(P, rr, { pitch: 0.4, dens: 14, rs: 8 }), hemp);
  // omotávka na boku a volný roztřepený konec
  for (let k = 0; k < 5; k++) {
    const a = 0.98 + k * 0.175,
      c = Math.cos(a),
      s = Math.sin(a),
      Q: P3[] = Array.from({ length: 24 }, (_, i) => {
        const t = (i / 24) * TAU,
          q = R + Math.cos(t) * 0.275 - 0.005,
          y = 0.235 + Math.sin(t) * 0.265;
        return [c * q * 1.05 - s * 0.04 * Math.sin(t), y, s * q + c * 0.04 * Math.sin(t)];
      });
    put(g, rope(Q, rr * 0.92, { closed: true, pitch: 0.36, dens: 14, rs: 8 }), hemp);
  }
  const E: P3[] = [
    [-0.3, 0.3, 0.62],
    [-0.62, 0.42, 0.74],
    [-0.95, 0.22, 0.8],
    [-1.12, 0.09, 0.62],
    [-1.18, 0.09, 0.36],
    [-1.12, 0.09, 0.16]
  ];
  put(g, rope(cr(E, 60), rr, { pitch: 0.4, dens: 14, rs: 8 }), hemp);
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU,
      q = r() * 0.075,
      l = r.f(0.1, 0.26),
      x = -1.12 + Math.cos(a) * q,
      y = 0.09 + Math.sin(a) * q;
    put(
      g,
      sweep(
        cr(
          [
            [x, y, 0.18],
            [x + r.f(-0.03, 0.05), y + r.f(-0.02, 0.03), 0.18 - l * 0.5],
            [x + r.f(-0.08, 0.12), Math.max(0.012, y + r.f(-0.08, 0.05)), 0.18 - l]
          ],
          8
        ),
        0.0085,
        { rs: 5 }
      ),
      mod(hemp, { c: '#c0a067' })
    );
  }
  put(
    g,
    sweep(
      cr(
        [
          [-1.2, 0.09, 0.2],
          [-1.12, 0.18, 0.2],
          [-1.03, 0.09, 0.2],
          [-1.12, 0, 0.2]
        ],
        24,
        true
      ),
      0.022,
      { closed: true, rs: 8 }
    ),
    M({ c: '#7a2a1c', r: 0.9 })
  );
  return { g, v: { az: 0, el: 44 } };
};

I.kanystr = () => {
  const g = grp(),
    W = 0.64,
    H = 0.8,
    D = 0.29,
    Y = 0.82,
    X = (x: number, y: number) => {
      const a = Math.abs(Math.abs(x) * 1.06 - Math.abs(y) * 0.8) / 1.33;
      return Math.max(a - 0.035, Math.abs(x) - 0.44, Math.abs(y) - 0.56);
    },
    f = (x: number, y0: number, z: number) => {
      const y = y0 - Y;
      let d = sd.box(x, y, z, W, H, D, 0.15);
      const c = (x - W + (y - H)) * 0.7071 + 0.2;
      d = sd.i(d, c, 0.08);
      const pn = Math.max(Math.abs(x) - 0.5, Math.abs(y + 0.03) - 0.63),
        g1 = X(x, y + 0.03);
      d += 0.03 * ss(0.012, -0.03, pn) * 1 - 0.04 * ss(0.02, -0.03, g1) * ss(0.0, -0.03, pn);
      d -= 0.02 * Math.exp(-(z * z) / 0.0003);
      return (
        d + 0.02 * Math.exp(-(((x + 0.28) / 0.16) ** 2 + ((y + 0.35) / 0.14) ** 2)) * (z > 0 ? 1 : 0) + 0.008 * (fb(x * 3, y * 3, z * 3, 2) - 0.5)
      );
    };
  const T = cnv(1024, 1024, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      txt(c, 'БЕНЗИН', w / 2, h * 0.5, 175, '#e6d8b0', { f: F.r, max: 700 });
      age(c, w, h, 23, { st: 0, scr: 60, fade: 0.3, edge: 0, holes: 14, spots: 0 });
    }),
    rd_ = pmet('#96261a', { w: 0.7, ru: 0.34, d: 0.75, sc: 1, coat: 0.3, r: 0.4, wc: '#8c8880' });
  const m = sdf(f, [-0.72, -0.02, -0.36, 0.72, 1.68, 0.36], 150),
    [A, B] = split(m, (x, y, z) => (z > 0.16 ? 1 : 0), 2);
  put(g, A, rd_, [0, 0, 0], [0, 0, 0], 1, { seed: 17 });
  put(g, puv(B, 0, 1, [-0.62, 0.16, 0.62, 1.4]), mod(rd_, { tex: T, tm: 0 }), [0, 0, 0], [0, 0, 0], 1, { seed: 17 });
  // tři držadla, hrdlo s pákovým uzávěrem
  for (const z of [-0.17, 0, 0.17])
    put(
      g,
      sweep(
        cr(
          [
            [-0.5, 1.55, z],
            [-0.5, 1.7, z],
            [-0.42, 1.8, z],
            [-0.1, 1.815, z],
            [0.16, 1.8, z],
            [0.235, 1.7, z],
            [0.24, 1.55, z]
          ],
          50
        ),
        rect(0.075, 0.055, 0.4),
        { up: [0, 0, 1] }
      ),
      rd_,
      [0, 0, 0],
      [0, 0, 0],
      1,
      { seed: 17 }
    );
  const n = sub(g, [0.5, 1.5, 0], [0, 0, -PI / 4]);
  put(
    n,
    lathe(
      [
        [0.15, -0.1],
        [0.15, 0.06, 0.02],
        [0.19, 0.07, 0.012],
        [0.19, 0.12, 0.012],
        [0.0, 0.12]
      ],
      { seg: 50 }
    ),
    rd_
  );
  put(
    n,
    lathe(
      [
        [0, 0.115],
        [0.175, 0.115, 0.01],
        [0.18, 0.2, 0.03],
        [0.1, 0.225, 0.02],
        [0, 0.23]
      ],
      { seg: 50 }
    ),
    mod(iron, { c: '#5a5a58', ru: 0.35 })
  );
  put(
    n,
    sweep(
      cr(
        [
          [-0.22, 0.04, 0],
          [-0.22, 0.2, 0],
          [-0.1, 0.275, 0],
          [0.1, 0.27, 0],
          [0.24, 0.2, 0],
          [0.3, 0.06, 0]
        ],
        40
      ),
      rect(0.12, 0.03, 0.3),
      { up: [0, 1, 0] }
    ),
    mod(steel, { ru: 0.3 })
  );
  for (const s of [-1, 1]) put(n, cyl(0.03, 0.34, 0.006), mod(steel, { ru: 0.2 }), [s * 0.215, 0.06, 0], [PI / 2, 0, 0]);
  put(n, tor(0.06, 0.012, 24, 8), steel, [0.3, 0.02, 0.0]);
  return { g, v: { az: 27, el: 14 } };
};

const gear = (R: number, n: number, th: number, hub: number, o: { sp?: number; win?: number } = {}) => {
  const p: P2[] = [],
    h = R * 0.17;
  for (let i = 0; i < n; i++)
    for (const [a, r] of [
      [-0.3, R - h],
      [-0.155, R],
      [0.155, R],
      [0.3, R - h]
    ])
      p.push([Math.cos(((i + a) / n) * TAU) * r, Math.sin(((i + a) / n) * TAU) * r]);
  const S = new THREE.Shape(p.map(q => new THREE.Vector2(...q))),
    C = (x: number, y: number, r: number) => {
      const c = new THREE.Path();
      c.absarc(x, y, r, 0, TAU, true);
      S.holes.push(c);
    };
  C(0, 0, hub);
  if (o.sp)
    for (let i = 0; i < o.sp; i++) {
      const a = (i / o.sp) * TAU + 0.3;
      C(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, o.win ?? R * 0.15);
    }
  return ext(S, th, 0.016, { cs: 30 });
};
I.soucastky = () => {
  const g = grp(),
    st = mod(steel, { c: '#8f8f8c', ru: 0.24, d: 0.7, w: 0.5, sc: 0.7 }),
    ir = mod(iron, { c: '#595958', ru: 0.26, d: 0.7 }),
    hx = (r: number) =>
      new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i / 6) * TAU) * r, Math.sin((i / 6) * TAU) * r)));
  const A = sub(g, [-0.36, 0.715, -0.34], [-0.2, 0.3, 0.12]);
  put(A, gear(0.76, 20, 0.2, 0.15, { sp: 5 }), st);
  put(
    A,
    lathe(
      [
        [0.15, -0.18],
        [0.25, -0.18, 0.015],
        [0.25, 0.18, 0.015],
        [0.15, 0.18]
      ],
      { seg: 50 }
    ),
    st,
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  put(A, rbox(0.07, 0.07, 0.34, 0.01), ir, [0, 0.15, 0]);
  const B = sub(g, [0.56, 0.115, 0.06], [-PI / 2 + 0.1, 0, 0.2]);
  put(B, gear(0.42, 14, 0.17, 0.085, {}), mod(brass, { d: 0.7, ru: 0.06, w: 0.5 }));
  put(
    B,
    lathe(
      [
        [0.085, -0.12],
        [0.16, -0.12, 0.01],
        [0.16, 0.16, 0.012],
        [0.085, 0.16]
      ],
      { seg: 40 }
    ),
    mod(brass, { d: 0.6 }),
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  // pružina
  const sp = sub(sub(g, [-0.62, 0.145, 0.66], [0, 0.32, 0]), [0, 0, 0], [0, 0, 0]),
    Q: P3[] = [];
  for (let i = 0; i <= 260; i++) {
    const t = i / 260,
      a = t * TAU * 8.5,
      k = ss(0, 0.07, t) * ss(1, 0.93, t);
    Q.push([mix(-0.44, 0.44, t < 0.07 ? t * 0.4 : t > 0.93 ? 1 - (1 - t) * 0.4 : t), Math.cos(a) * 0.125, Math.sin(a) * 0.125 + k * 0]);
  }
  put(sp, sweep(Q, 0.03, { rs: 9, cap: 'round' }), mod(steel, { c: '#a5a6a4', ru: 0.1, r: 0.25 }));
  // šroub s matkou, volná matka, podložka
  const bo = (p: P3, r: P3, L: number, nut: number) => {
    const b = sub(g, p, r);
    put(b, ext(hx(0.155), 0.125, 0.018), st, [0, -0.06, 0], [PI / 2, 0, 0]);
    put(
      b,
      surf(
        (u, v) => {
          const a = u * TAU,
            y = v * L,
            s = Math.abs(((((y / 0.042 - u) % 1) + 1) % 1) - 0.5) * 2,
            q = y > L * 0.32 ? 0.078 + 0.016 * s : 0.088,
            e = y > L - 0.03 ? 1 - (0.35 * (y - L + 0.03)) / 0.03 : 1;
          return [Math.sin(a) * q * e, y, Math.cos(a) * q * e];
        },
        36,
        200,
        { cu: true, cr: 50 }
      ),
      st
    );
    put(b, cyl(0.058, 0.01, 0), st, [0, L, 0]);
    if (nut) put(b, ext(hx(0.155), 0.11, 0.018), ir, [0, nut, 0], [PI / 2, 0, 0.3]);
  };
  bo([0.2, 0.155, 0.56], [PI / 2 - 0.05, 0, -0.95], 0.86, 0.52);
  bo([0.92, 0.15, 0.6], [0.16, 0.4, 0.12], 0.44, 0);
  const nu = hx(0.16);
  {
    const c = new THREE.Path();
    c.absarc(0, 0, 0.085, 0, TAU, true);
    nu.holes.push(c);
  }
  put(g, ext(nu, 0.12, 0.018, { cs: 20 }), ir, [-0.02, 0.06, 0.98], [-PI / 2, 0, 0.3]);
  put(
    g,
    lathe(
      [
        [0.085, -0.012],
        [0.17, -0.012, 0.006],
        [0.17, 0.012, 0.006],
        [0.085, 0.012],
        [0.085, -0.012]
      ],
      { seg: 40 }
    ),
    mod(copper, { d: 0.5 }),
    [-0.44, 0.022, 1.02]
  );
  return { g, v: { az: 6, el: 29 } };
};

I.cihly = () => {
  const g = grp(),
    W = 0.5,
    H = 0.15,
    D = 0.245,
    mk = (seed: number, brk = 0) => {
      const ch = Array.from({ length: 7 }, (_, i) => {
          const r = rng(seed * 31 + i);
          return [r() < 0.5 ? -W : W, r() < 0.5 ? -H : H, r() < 0.5 ? -D : D, r.f(0.04, 0.11), r.f(-0.7, 0.7)] as const;
        }),
        f = (x: number, y: number, z: number) => {
          let d = sd.box(x, y, z, W, H, D, 0.022);
          for (const [a, b, c, q, k] of ch)
            d = sd.s(d, sd.sph(x - a * (0.75 + 0.25 * Math.sign(k)), y - b, z - c, q) + 0.05 * (fb(x * 14 + seed, y * 14, z * 14, 3) - 0.5), 0.012);
          if (brk)
            d = Math.max(d, x * 0.9 + z * 0.3 - 0.02 + 0.16 * (fb(x * 4 + seed, y * 6, z * 5, 4) - 0.5) + 0.05 * (n3(x * 22, y * 22, z * 22) - 0.5));
          return d + 0.01 * (fb(x * 7 + seed, y * 7, z * 7, 3) - 0.5);
        };
      return sdf(f, [-W - 0.03, -H - 0.03, -D - 0.03, W + 0.03, H + 0.03, D + 0.03], 74, {
        col: (x, y, z) => {
          const o = W - Math.abs(x) < 0.012 || H - Math.abs(y) < 0.012 || D - Math.abs(z) < 0.012;
          return o ? '#ffffff' : '#ffd9c0';
        }
      });
    },
    G = [mk(1), mk(2), mk(3), mk(4), mk(5)],
    cs = ['#8c4a37', '#96573f', '#7d4231', '#9a6147', '#874b36'];
  const S = cnv(700, 300, (c, w, h) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, h);
      c.filter = 'blur(5px)';
      c.strokeStyle = '#000';
      c.lineWidth = 16;
      c.strokeRect(50, 40, w - 100, h - 80);
      txt(c, 'КЗ-7', w / 2, h / 2, 170, '#000', { f: F.r, max: 460 });
    }),
    mm = (i: number, o: any = {}) =>
      M({
        c: cs[i % 5],
        c2: '#5f3226',
        pat: 1,
        ps: [4, 4, 4],
        pa: 0.45,
        r: 0.97,
        va: 0.65,
        b: 1,
        bs: 26,
        ba: 0.2,
        b2: 13,
        bs2: 44,
        ba2: 0.16,
        d: 0.6,
        dc: '#3b2a22',
        w: 0.25,
        wc: '#c98a68',
        wm: 0,
        wr: 0.95,
        ...o
      }),
    mo = M({ c: '#b5aa98', r: 1, b: 1, bs: 16, ba: 0.7, b2: 1, bs2: 60, ba2: 0.4, d: 0.4, va: 0.4 });
  const put_ = (i: number, p: P3, ry: number, rz = 0, rx = 0) => put(g, G[i % 5], mm(i), p, [rx, ry, rz]);
  const a = 0.06;
  put_(0, [-0.1, H, -0.56], a);
  put_(1, [-0.08, H, -0.045], a - 0.03);
  put_(2, [-0.13, H, 0.47], a + 0.02);
  put_(3, [-0.36, H * 3.05, -0.1], PI / 2 + 0.05);
  put_(4, [0.17, H * 3.05, -0.07], PI / 2 - 0.04);
  put_(1, [-0.1, H * 5.12, -0.02], 0.3);
  put(g, pl(0, 0, 0.5, 0.2, 0), mm(1, { bt: S, bta: 1.6, w: 0 }), [-0.1, H * 6.12 + 0.005, -0.02], [-PI / 2, 0, 0.3]);
  // zlomená půlka, zbytky malty, drť
  put(g, mk(9, 1), mm(3), [0.83, H, 0.6], [0, 0.75, 0]);
  const r = rng(12),
    sm = sdf((x, y, z) => sd.ell(x, y, z, 0.16, 0.05, 0.11) + 0.09 * (fb(x * 9, y * 9, z * 9, 3) - 0.5), [-0.24, -0.12, -0.2, 0.24, 0.12, 0.2], 40);
  put(g, sm, mo, [-0.3, H * 4.12, 0.3], [0, 0.4, 0]);
  put(g, sm, mo, [0.36, H * 4.1, -0.36], [0, 1.9, 0], 0.9);
  put(g, sm, mo, [-0.42, H * 2.05, 0.66], [0, 1.2, 0], 0.75);
  const cr_ = sdf(
    (x, y, z) => sd.ell(x, y, z, 0.1, 0.08, 0.09) + 0.1 * (fb(x * 11, y * 11, z * 11, 2) - 0.5),
    [-0.16, -0.16, -0.16, 0.16, 0.16, 0.16],
    26
  );
  for (let i = 0; i < 15; i++) put(g, cr_, i % 4 ? mm(i) : mo, [r.f(-0.1, 1.25), 0.03, r.f(0.72, 1.02)], [r() * 6, r() * 6, 0], r.f(0.25, 0.75));
  return { g, v: { az: 22, el: 23 } };
};

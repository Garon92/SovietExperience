// Přístroje a elektrika. Značky jsou vymyšlené (ptáci a kosmos).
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
  glass,
  liquid,
  paper,
  label
} from './mats';
import {
  grp,
  put,
  sub,
  lathe,
  ext,
  shp,
  sweep,
  rope,
  rbox,
  surf,
  sdf,
  sd,
  puff,
  round,
  warp,
  crease,
  paint,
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
  rgb,
  rng,
  F,
  TAU,
  PI,
  D2R,
  fil,
  type P3,
  type P2,
  type Geo,
  type Ctx
} from './kit';
import { lay } from './i04_zbrane';
/** Rovná potištěná ploška ve výšce z. */
export const pl = (x: number, y: number, w: number, h: number, z = 0, r = 0) =>
  surf(
    (u, v) => {
      const a = (u - 0.5) * w,
        b = (v - 0.5) * h,
        c = Math.cos(r),
        s = Math.sin(r);
      return [x + a * c - b * s, y + a * s + b * c, z];
    },
    4,
    4
  );
const blk = M({ c: '#0c0b0a', r: 0.9 }),
  dark = plast('#262524', { r: 0.42, d: 0.5, dc: '#6b5f4c', wc: '#8a8478', w: 0.3 });

I.baterka = () => {
  const g = grp(),
    t = sub(sub(g, [0, 0.27, 0], [0, -47 * D2R, 0]), [0, 0, 0], [1.475, 0, 0]),
    dent = (x: number, y: number, z: number) => 1 - 0.07 * Math.exp(-(((y - 0.18) / 0.16) ** 2 + ((x + 0.2) / 0.16) ** 2 + ((z + 0.16) / 0.2) ** 2));
  const en = pmet('#35564e', { w: 0.62, ru: 0.14, sc: 0.8, wc: '#b9b7ae', d: 0.5 }),
    cm = mod(chrome, { c: '#c3c5c4', r: 0.17, d: 0.55, ru: 0.1, sc: 0.5 });
  put(
    t,
    surf(
      (u, v) => {
        const a = u * TAU,
          k = ss(0, 0.06, v) * ss(1, 0.94, v),
          r = 0.262 - 0.017 * k * Math.pow(Math.abs(Math.sin(a * 9)), 0.6),
          x = Math.sin(a) * r,
          y = -0.62 + v * 1.36,
          z = Math.cos(a) * r,
          d = dent(x, y, z);
        return [x * d, y, z * d];
      },
      216,
      50,
      { cu: true, cr: 50 }
    ),
    en
  );
  put(
    t,
    lathe(
      [
        [0, -0.9],
        [0.14, -0.9, 0.02],
        [0.17, -0.86, 0.02],
        [0.24, -0.84, 0.05],
        [0.278, -0.76, 0.02],
        [0.278, -0.6, 0.015],
        [0.255, -0.585]
      ],
      { seg: 90 }
    ),
    mod(cm, { b: 9, bs: 34, ba: 0.25 })
  );
  put(t, tor(0.1, 0.018, 40, 10), cm, [0, -0.99, 0.02], [0.3, 0.5, 0]);
  put(
    t,
    lathe(
      [
        [0.255, 0.7],
        [0.285, 0.71, 0.012],
        [0.285, 0.8, 0.012],
        [0.262, 0.815],
        [0.262, 0.85],
        [0.31, 0.98, 0.08],
        [0.45, 1.22, 0.08],
        [0.485, 1.26, 0.015],
        [0.485, 1.33, 0.012],
        [0.47, 1.345],
        [0.485, 1.36, 0.012],
        [0.485, 1.5, 0.02],
        [0.455, 1.525, 0.01],
        [0.43, 1.52],
        [0.43, 1.46]
      ],
      { seg: 110 }
    ),
    cm
  );
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    put(t, rbox(0.022, 0.11, 0.022, 0.006), cm, [Math.sin(a) * 0.487, 1.43, Math.cos(a) * 0.487], [0, a, 0]);
  }
  put(
    t,
    lathe(
      [
        [0.055, 1.1],
        [0.13, 1.13],
        [0.25, 1.22],
        [0.36, 1.34],
        [0.43, 1.46]
      ],
      { seg: 80 }
    ),
    mod(chrome, { r: 0.1, c: '#d9d6cc', d: 0.15, sc: 0 })
  );
  put(t, cyl(0.055, 0.12, 0.01), brass, [0, 1.14, 0]);
  put(t, sph(0.06, 20), M({ c: '#f3ead0', r: 0.05, coat: 1, coatR: 0.03, va: 0, d: 0, e: '#ffcf8a', ei: 0.25 }), [0, 1.24, 0]);
  put(
    t,
    lathe(
      [
        [0, 1.495],
        [0.3, 1.49],
        [0.435, 1.475]
      ],
      { seg: 60 }
    ),
    glass('#f4f7f2', { r: 0.015 })
  );
  put(t, rbox(0.17, 0.46, 0.05, 0.02), cm, [0, 0.06, -0.265]);
  put(t, rbox(0.1, 0.15, 0.06, 0.02), M({ c: '#a8281a', r: 0.35, coat: 0.4, va: 0.2, d: 0.4, w: 0.4, wc: '#d58a78', wm: 0 }), [0, 0.13, -0.295]);
  for (const y of [-0.12, 0.245]) put(t, sph(0.018, 12), steel, [0, y, -0.288]);
  return { g, v: { az: 0, el: 31, ground: '#a08a63' } };
};

I.baterie = () => {
  const g = grp(),
    R = 0.235,
    Fq = 0.44,
    H = 1.34,
    per = 2 * Fq + PI * R,
    P = (s: number, r = R): P2 => {
      const q = Math.abs(s);
      if (q < Fq) return [s, r];
      const a = (q - Fq) / R;
      return [Math.sign(s) * (Fq + r * Math.sin(a)), r * Math.cos(a)];
    };
  const T = cnv(1560, 1300, (c, w, h) => {
    c.fillStyle = '#d9ae3a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#22406b';
    c.fillRect(0, 0, w, h * 0.25);
    c.fillRect(0, h * 0.8, w, h * 0.2);
    c.fillStyle = '#efe3bd';
    c.fillRect(0, h * 0.25, w, 14);
    c.fillRect(0, h * 0.79, w, 14);
    txt(c, 'СВЕТЛЯК', w / 2, h * 0.135, 200, '#f2e4b8', { f: F.r, max: 850 });
    txt(c, 'КБС  Л-0,7   ТУ 16-729', w / 2, h * 0.875, 74, '#e9dcb4', { f: F.n, b: true, max: 800 });
    txt(c, 'цена 17 коп.', w / 2, h * 0.94, 62, '#e9dcb4', { f: F.n, max: 700 });
    c.save();
    c.translate(w * 0.335, h * 0.52);
    for (let i = 0; i < 16; i++) {
      c.rotate(TAU / 16);
      c.fillStyle = '#c4391f';
      c.beginPath();
      c.moveTo(-9, -118);
      c.lineTo(9, -118);
      c.lineTo(i % 2 ? 15 : 22, i % 2 ? -165 : -205);
      c.lineTo(i % 2 ? -15 : -22, i % 2 ? -165 : -205);
      c.fill();
    }
    c.fillStyle = '#f6e6a6';
    c.beginPath();
    c.arc(0, 0, 100, 0, TAU);
    c.fill();
    c.fillStyle = '#2a2015';
    c.beginPath();
    c.ellipse(0, 12, 34, 62, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(0, -58, 24, 0, TAU);
    c.fill();
    c.strokeStyle = '#2a2015';
    c.lineWidth = 9;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 10, -76);
      c.quadraticCurveTo(s * 20, -100, s * 38, -96);
      c.stroke();
      for (const y of [-10, 14, 38]) {
        c.beginPath();
        c.moveTo(s * 30, y);
        c.lineTo(s * 64, y + 12);
        c.stroke();
      }
    }
    c.fillStyle = '#e8b52a';
    c.beginPath();
    c.ellipse(0, 52, 25, 24, 0, 0, TAU);
    c.fill();
    c.restore();
    txt(c, '4,5', w * 0.615, h * 0.5, 330, '#22406b', { f: F.r, max: 400 });
    txt(c, 'вольт', w * 0.615, h * 0.69, 120, '#22406b', { f: F.o, w: 700, max: 330 });
    txt(c, '+', w * 0.8, h * 0.34, 170, '#b8321c', { f: F.r });
    txt(c, '−', w * 0.2, h * 0.34, 170, '#22406b', { f: F.r });
    age(c, w, h, 41, { st: 7, scr: 40, fade: 0.35, edge: 0.6, fold: 2 });
    tear(c, w, h, 'b', 0.09, 3);
    tear(c, w, h, 'r', 0.12, 6);
  });
  const st = (o: number) => {
    const p: P2[] = [];
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU,
        s = Math.sin(a),
        c = Math.cos(a);
      p.push([Math.sign(s) * Fq + (R + o) * s, (R + o) * c]);
    }
    return p;
  };
  put(
    g,
    warp(ext(new THREE.Shape(st(0).map(p => new THREE.Vector2(...p))), H, 0.02), (x, y, z) => [x, z, y]),
    paper('#3a332a', { ba: 0.1 }),
    [0, H / 2, 0]
  );
  put(
    g,
    surf(
      (u, v) => {
        const [x, z] = P((u - 0.5) * per, R + 0.006 + 0.012 * ss(0.12, 0, v) * n3(u * 6, 1));
        return [x, 0.015 + v * (H - 0.03), z];
      },
      90,
      12
    ),
    label(T)
  );
  put(
    g,
    warp(ext(new THREE.Shape(st(-0.03).map(p => new THREE.Vector2(...p))), 0.04, 0.012), (x, y, z) => [x, z + 0.012 * fb(x * 5, y * 5, 2), y]),
    M({ c: '#2b1d14', r: 0.35, b: 1, bs: 10, ba: 0.5, d: 0.4 }),
    [0, H + 0.005, 0]
  );
  const S = (p: P3[]) =>
    put(g, sweep(cr(p, 40), rect(0.19, 0.016, 0.4), { up: [0, 0.15, 1] }), mod(brass, { r: 0.3, d: 0.25, ru: 0, sc: 0.6, c: '#cfa552' }));
  S([
    [0.3, H - 0.03, 0],
    [0.3, H + 0.1, 0.005],
    [0.305, H + 0.24, 0.03],
    [0.31, H + 0.36, 0.075]
  ]);
  S([
    [-0.28, H - 0.03, 0],
    [-0.285, H + 0.12, -0.005],
    [-0.3, H + 0.32, 0.0],
    [-0.33, H + 0.52, 0.06],
    [-0.37, H + 0.64, 0.18],
    [-0.4, H + 0.62, 0.3]
  ]);
  return { g, v: { az: 22, el: 20 } };
};

I.radio = () => {
  const g = grp(),
    W = 2.04,
    H = 1.26,
    D = 0.54,
    bk = bake('#54301d', { va: 0.4, w: 0.4, wc: '#a8774e', d: 0.55, sc: 0.6 }),
    cm = plast('#d3c8a8', { r: 0.45, d: 0.6, w: 0.3 }),
    y0 = H / 2;
  put(g, rbox(W, H, D, 0.11, 7), bk, [0, y0, 0]);
  const A = cnv(1800, 1020, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    txt(c, 'Сойка', w * 0.795, h * 0.845, 165, '#8c2316', { f: F.c, b: true, i: true, max: 480 });
    txt(c, '7 транзисторов', w * 0.795, h * 0.945, 56, '#5a4530', { f: F.n, b: true, max: 420 });
  });
  put(g, rbox(W * 0.93, H * 0.86, 0.05, 0.02), mod(cm, {}), [0, y0, D / 2 + 0.005]);
  put(g, pl(0, y0, W * 0.925, H * 0.85, D / 2 + 0.034), mod(cm, { tex: A, tm: 0, w: 0 }));
  // mřížka reproduktoru
  put(g, rbox(1.1, 0.92, 0.02, 0.01), M({ c: '#1b1511', r: 1, b: 3, bs: 60, ba: 0.4 }), [-0.33, y0, D / 2 + 0.028]);
  for (let i = 0; i < 17; i++)
    put(
      g,
      rbox(0.034, 0.92, 0.045, 0.012),
      mod(alu, { c: '#b2aa94', d: 0.55, r: 0.35, w: 0.3 }),
      [-0.85 + i * 0.065, y0, D / 2 + 0.048],
      [0, 0, i === 11 ? 0.02 : 0]
    );
  for (const y of [-0.47, 0.47]) put(g, rbox(1.14, 0.03, 0.05, 0.012), alu, [-0.33, y0 + y, D / 2 + 0.05]);
  // kulatá stupnice
  const S = cnv(1024, 1024, (c, w) => {
      const m = w / 2;
      c.fillStyle = '#e6d9b2';
      c.fillRect(0, 0, w, w);
      c.translate(m, m);
      for (let i = 0; i <= 60; i++) {
        const a = (-130 + (i * 260) / 60) * D2R;
        c.save();
        c.rotate(a);
        c.fillStyle = '#33261a';
        c.fillRect(-4, -470, 8, i % 5 ? 34 : 70);
        c.restore();
      }
      ['55', '65', '80', '100', '120', '140', '160'].forEach((s, i) => {
        const a = (-130 + (i * 260) / 6) * D2R;
        txt(c, s, Math.sin(a) * 340, -Math.cos(a) * 340, 104, '#33261a', { f: F.o, w: 700 });
      });
      c.fillStyle = '#23415f';
      c.beginPath();
      c.arc(0, 0, 210, 0, TAU);
      c.fill();
      txt(c, 'СВ', 0, 300, 100, '#8c2316', { f: F.r });
    }),
    dx = 0.63,
    dy = y0 + 0.17;
  const q = sub(g, [dx, dy, D / 2 + 0.03], [PI / 2, 0, 0]);
  put(
    q,
    lathe(
      [
        [0.375, 0],
        [0.375, 0.05, 0.015],
        [0.325, 0.06, 0.01],
        [0.32, 0.02]
      ],
      { seg: 90 }
    ),
    mod(chrome, { d: 0.5, r: 0.2 })
  );
  put(
    g,
    pl(dx, dy, 0.655, 0.655, D / 2 + 0.042),
    M({
      c: '#fff',
      tex: cnv(1024, 1024, (c, w) => {
        c.beginPath();
        c.arc(w / 2, w / 2, w / 2, 0, TAU);
        c.clip();
        c.drawImage(S, 0, 0);
        age(c, w, w, 5, { st: 4, scr: 10, fade: 0.2, edge: 0 });
      }),
      tm: 2,
      r: 0.5,
      d: 0.2
    })
  );
  put(g, rbox(0.022, 0.3, 0.012, 0.004), M({ c: '#c2301c', r: 0.4 }), [dx + 0.085, dy + 0.12, D / 2 + 0.062], [0, 0, -0.62]);
  put(
    q,
    lathe(
      [
        [0.15, 0.02],
        [0.15, 0.1, 0.02],
        [0.125, 0.115, 0.01],
        [0, 0.108]
      ],
      { seg: 60 }
    ),
    mod(bake('#2a1a12'), {})
  );
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU;
    put(q, rbox(0.016, 0.08, 0.016, 0.005), bake('#2a1a12'), [Math.sin(a) * 0.15, 0.055, Math.cos(a) * 0.15], [0, a, 0]);
  }
  // kolečka na boku, držadlo, anténa, oprava modrou páskou
  for (const [y, r] of [
    [0.92, 0.16],
    [0.42, 0.13]
  ] as const)
    put(g, cyl(r, 0.07, 0.015), mod(bake('#1f1510'), { b: 9, bs: 20, ba: 0.3 }), [W / 2 + 0.02, y, 0.02], [0, 0, PI / 2]);
  put(
    g,
    sweep(
      cr(
        [
          [-0.86, H - 0.06, 0],
          [-0.88, H + 0.13, 0],
          [-0.7, H + 0.27, 0],
          [-0.2, H + 0.315, 0],
          [0.22, H + 0.3, 0],
          [0.5, H + 0.22, 0],
          [0.6, H - 0.04, 0]
        ],
        70
      ),
      rect(0.17, 0.05, 0.4),
      { up: [0, 1, 0] }
    ),
    leather('#6b4426', { d: 0.5 })
  );
  for (const x of [-0.86, 0.6]) put(g, cyl(0.05, 0.24, 0.01), chrome, [x, H + 0.02, 0], [PI / 2, 0, 0]);
  const an = sub(g, [0.86, H - 0.02, -0.14], [-0.06, 0, -0.16]);
  for (const [a, b, r] of [
    [0, 0.3, 0.034],
    [0.28, 0.56, 0.026],
    [0.54, 0.8, 0.018]
  ])
    put(an, cyl(r, b - a, 0.004), chrome, [0, (a + b) / 2, 0]);
  put(an, sph(0.036, 16), chrome, [0, 0.83, 0]);
  put(
    g,
    rbox(0.21, H + 0.024, D + 0.115, 0.11, 6),
    M({ c: '#2458a6', r: 0.32, va: 0.25, b: 5, bs: 5, ba: 0.16, d: 0.4, sc: 0.3, coat: 0.25 }),
    [-0.77, y0, 0.025],
    [0, 0, 0.05]
  );
  return { g, v: { az: 21, el: 15 } };
};

I.budik = () => {
  const g = grp(),
    cy = 1.02,
    q = sub(g, [0, cy, 0], [PI / 2, 0, 0]),
    en = pmet('#3b7a78', { w: 0.62, ru: 0.16, d: 0.45, coat: 0.6, coatR: 0.1, wc: '#a5a49c' }),
    cm = mod(chrome, { c: '#cbc8bd', d: 0.5, r: 0.16, ru: 0.06 });
  put(
    q,
    lathe(
      [
        [0, -0.34],
        [0.6, -0.34, 0.12],
        [0.8, -0.2, 0.1],
        [0.84, 0.16, 0.02],
        [0.84, 0.18]
      ],
      { seg: 110 }
    ),
    en
  );
  put(
    q,
    lathe(
      [
        [0.8, 0.16],
        [0.87, 0.17, 0.02],
        [0.885, 0.23, 0.03],
        [0.83, 0.3, 0.02],
        [0.755, 0.295, 0.01],
        [0.745, 0.25]
      ],
      { seg: 110 }
    ),
    cm
  );
  const S = cnv(1024, 1024, (c, w) => {
    const m = w / 2;
    c.beginPath();
    c.arc(m, m, m, 0, TAU);
    c.clip();
    c.fillStyle = '#e4d8b4';
    c.fillRect(0, 0, w, w);
    c.translate(m, m);
    for (let i = 0; i < 60; i++) {
      c.save();
      c.rotate(i * 6 * D2R);
      c.fillStyle = '#2b2118';
      c.fillRect(i % 5 ? -4 : -9, -485, i % 5 ? 8 : 18, i % 5 ? 30 : 48);
      c.restore();
    }
    for (let i = 1; i <= 12; i++) {
      const a = i * 30 * D2R;
      txt(c, '' + i, Math.sin(a) * 365, -Math.cos(a) * 365, 152, '#2b2118', { f: F.o, w: 700 });
    }
    c.save();
    c.translate(0, -190);
    c.fillStyle = '#a62d1a';
    c.beginPath();
    c.ellipse(0, 10, 46, 32, -0.2, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-34, 0);
    c.bezierCurveTo(-70, -10, -86, -48, -70, -72);
    c.bezierCurveTo(-50, -70, -30, -40, -14, -10);
    c.fill();
    c.beginPath();
    c.moveTo(24, 6);
    c.lineTo(34, -44);
    c.lineTo(58, -40);
    c.lineTo(52, 12);
    c.fill();
    for (const x of [36, 46, 56]) {
      c.beginPath();
      c.arc(x, -52, 9, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.moveTo(58, -36);
    c.lineTo(76, -30);
    c.lineTo(56, -24);
    c.fill();
    c.fillRect(-6, 38, 7, 26);
    c.fillRect(12, 38, 7, 26);
    c.restore();
    txt(c, 'ПЕТУШОК', 0, -98, 60, '#2b2118', { f: F.r, max: 270 });
    txt(c, '11 камней', 0, 215, 46, '#4a3a28', { f: F.n, b: true });
    c.setTransform(1, 0, 0, 1, 0, 0);
    age(c, w, w, 14, { st: 5, scr: 0, fade: 0.25, edge: 0.8, spots: 1 });
  });
  put(g, pl(0, cy, 1.52, 1.52, 0.2), M({ c: '#fff', tex: S, tm: 2, r: 0.7, d: 0.2 }));
  const hd = (a: number, L: number, w: number, z: number, col: string, lum = true) => {
    const h = sub(g, [0, cy, z], [0, 0, -a * D2R]);
    put(h, ext(`M ${-w} -.12 L ${w} -.12 L ${w * 1.5} ${L * 0.55} L 0 ${L} L ${-w * 1.5} ${L * 0.55} Z`, 0.014, 0.003), M({ c: col, r: 0.4 }));
    if (lum)
      put(
        h,
        ext(`M ${-w * 0.4} .1 L ${w * 0.4} .1 L ${w * 0.8} ${L * 0.55} L 0 ${L * 0.82} L ${-w * 0.8} ${L * 0.55} Z`, 0.008, 0.002),
        M({ c: '#b9c98a', r: 0.8 }),
        [0, 0, 0.008]
      );
  };
  hd(-52, 0.4, 0.034, 0.222, '#211a14');
  hd(60, 0.6, 0.027, 0.242, '#211a14');
  hd(178, 0.24, 0.012, 0.215, '#b5301c', false);
  put(q, cyl(0.05, 0.05, 0.01), brass, [0, 0.235, 0]);
  put(
    q,
    lathe(
      [
        [0, 0.285],
        [0.4, 0.28],
        [0.75, 0.262]
      ],
      { seg: 60 }
    ),
    glass('#f6f8f4', { r: 0.012 })
  );
  // zvonky, palička, držadlo, nohy
  for (const s of [-1, 1]) {
    const b = sub(g, [s * 0.47, cy + 0.74, 0], [0, 0, -s * 0.42]);
    put(b, cyl(0.035, 0.3, 0.004), steel, [0, 0.02, 0]);
    put(
      b,
      lathe(
        [
          [0.395, 0.055],
          [0.415, 0.06, 0.008],
          [0.415, 0.085, 0.008],
          ...Array.from({ length: 22 }, (_, i) => {
            const a = (i / 21) * 1.45;
            return [0.4 * Math.cos(a), 0.09 + 0.33 * Math.sin(a)];
          }),
          [0.045, 0.425],
          [0.04, 0.45],
          [0, 0.452]
        ],
        { seg: 100, cr: 30 }
      ),
      mod(cm, { c: '#c9b57a', r: 0.2 })
    );
    put(
      b,
      lathe(
        [
          [0.39, 0.06],
          [0.32, 0.28],
          [0.19, 0.365],
          [0, 0.39]
        ],
        { seg: 60 }
      ),
      iron
    );
    put(b, sph(0.05, 20), steel, [0, 0.455, 0]);
    put(
      g,
      sweep(
        cr(
          [
            [s * 0.5, 0.34, 0.02],
            [s * 0.58, 0.14, 0.06],
            [s * 0.64, 0.0, 0.1]
          ],
          12
        ),
        0.05,
        { rs: 12, s: t => 1 - 0.25 * t }
      ),
      cm
    );
    put(g, sph(0.075, 20), cm, [s * 0.64, 0.05, 0.1]);
  }
  put(
    g,
    sweep(
      cr(
        [
          [0, cy + 0.8, 0],
          [0, cy + 1.02, 0]
        ],
        8
      ),
      0.026
    ),
    steel
  );
  put(g, sph(0.085, 24), steel, [0, cy + 1.06, 0]);
  put(
    g,
    sweep(
      cr(
        [
          [-0.55, cy + 1.13, 0],
          [-0.52, cy + 1.36, 0],
          [-0.3, cy + 1.5, 0],
          [0, cy + 1.54, 0],
          [0.3, cy + 1.5, 0],
          [0.52, cy + 1.36, 0],
          [0.55, cy + 1.13, 0]
        ],
        60
      ),
      0.034,
      { rs: 12 }
    ),
    cm
  );
  return { g, v: { az: 33, el: 14, ground: '#b5a27a' } };
};

I.hodinky = () => {
  const g = grp(),
    a = lay(g, -38, 0.16),
    cs = mod(chrome, { c: '#c9b98a', r: 0.18, d: 0.5, sc: 0.5, w: 0.2 }),
    le = leather('#5d3820', { d: 0.55, w: 0.4, sc: 0.6, coat: 0.15, bs: 62, ba: 0.1 }),
    th = M({ c: '#c9b88e', r: 0.9 });
  // řemínek: dva díly, přezka, poutka, dírky
  const Z = (y: number) => 0.02 + 0.07 * Math.sin(cl((y - 0.5) / 1.2) * PI) * (1 - 0.2 * cl(y - 1)),
    wd = (y: number) => mix(0.29, 0.205, ss(0.55, 1.7, y)),
    half = (s: number, L: number, tip: boolean) => {
      put(
        a,
        surf(
          (u, v) => {
            const y = 0.5 + v * (L - 0.5),
              e = tip ? Math.sqrt(1 - Math.pow(cl((v - 0.86) / 0.14), 2)) : 1,
              x = (u - 0.5) * 2 * wd(y) * Math.max(0.02, e);
            return [x, s * y, Z(y) + 0.03 * (1 - Math.pow(Math.abs(u - 0.5) * 2, 4))];
          },
          24,
          70,
          { th: 0.05, cr: 40 }
        ),
        le
      );
      for (const q of [-1, 1])
        for (let i = 0; i < 17; i++) {
          const y = 0.66 + i * 0.064;
          if (y > L - 0.14) continue;
          put(a, rbox(0.014, 0.042, 0.012, 0.004), th, [q * (wd(y) - 0.045), s * y, Z(y) + 0.034]);
        }
    };
  half(1, 1.62, false);
  half(-1, 1.92, true);
  for (let i = 0; i < 6; i++) {
    const y = 1.22 + i * 0.1;
    put(a, cyl(0.026, 0.02, 0.003, { seg: 18 }), blk, [0, -y, Z(y) + 0.034], [PI / 2, 0, 0]);
  }
  const bz = Z(1.62) + 0.05;
  put(
    a,
    sweep(
      fil(
        [
          [-0.27, 1.58, 0.05],
          [0.27, 1.58, 0.05],
          [0.27, 1.86, 0.06],
          [-0.27, 1.86, 0.06]
        ],
        true,
        5
      ).map(p => [p[0], p[1], bz] as P3),
      0.032,
      { closed: true, rs: 10 }
    ),
    cs
  );
  put(
    a,
    sweep(
      cr(
        [
          [0, 1.6, bz + 0.02],
          [0.0, 1.72, bz + 0.045],
          [0, 1.9, bz + 0.03]
        ],
        10
      ),
      0.02,
      { rs: 8 }
    ),
    cs
  );
  put(a, rbox(0.5, 0.1, 0.075, 0.02), le, [0, 1.36, Z(1.36) + 0.035]);
  // pouzdro s oušky, korunka, ciferník
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      put(
        a,
        ext('M -.07 0 L .07 0 L .055 .26 Q .0 .31 -.055 .26 Z', 0.12, 0.03),
        cs,
        [q * 0.345, s * 0.44, 0.06],
        [s * -0.18, 0, s < 0 ? PI + q * 0.12 : -q * 0.12]
      );
  const q = sub(a, [0, 0, 0], [PI / 2, 0, 0]);
  put(
    q,
    lathe(
      [
        [0, -0.06],
        [0.5, -0.06, 0.05],
        [0.6, 0.02, 0.05],
        [0.62, 0.12, 0.04],
        [0.585, 0.19, 0.02],
        [0.53, 0.205, 0.015],
        [0.515, 0.165]
      ],
      { seg: 110 }
    ),
    cs
  );
  put(a, cyl(0.075, 0.11, 0.015), mod(cs, { b: 9, bs: 24, ba: 0.4 }), [0.68, 0, 0.08], [0, 0, PI / 2]);
  const S = cnv(1024, 1024, (c, w) => {
    const m = w / 2;
    c.beginPath();
    c.arc(m, m, m, 0, TAU);
    c.clip();
    c.fillStyle = '#ddd0aa';
    c.fillRect(0, 0, w, w);
    c.translate(m, m);
    for (let i = 0; i < 60; i++) {
      c.save();
      c.rotate(i * 6 * D2R);
      c.fillStyle = '#241c14';
      c.fillRect(i % 5 ? -4 : -8, -490, i % 5 ? 8 : 16, i % 5 ? 28 : 46);
      c.restore();
    }
    for (let i = 1; i <= 12; i++) {
      if (i === 6) continue;
      const a = i * 30 * D2R;
      txt(c, '' + i, Math.sin(a) * 375, -Math.cos(a) * 375, 150, '#241c14', { f: F.o, w: 700 });
    }
    txt(c, 'Иволга', 0, -205, 110, '#8a2415', { f: F.c, b: true, i: true });
    txt(c, '17 камней', 0, -122, 54, '#3a2d20', { f: F.n, b: true });
    c.strokeStyle = '#3a2d20';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 270, 130, 0, TAU);
    c.stroke();
    for (let i = 0; i < 12; i++) {
      c.save();
      c.translate(0, 270);
      c.rotate(i * 30 * D2R);
      c.fillRect(-4, -128, 8, 24);
      c.restore();
    }
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(0, 270);
    c.lineTo(70, 190);
    c.stroke();
    c.setTransform(1, 0, 0, 1, 0, 0);
    age(c, w, w, 8, { st: 6, scr: 0, fade: 0.25, edge: 0.9, spots: 1 });
  });
  put(a, pl(0, 0, 1.05, 1.05, 0.165), M({ c: '#fff', tex: S, tm: 2, r: 0.6, d: 0.15 }));
  const hd = (an: number, L: number, w: number, z: number) =>
    put(
      a,
      ext(`M ${-w} -.08 L ${w} -.08 L ${w * 1.3} ${L * 0.5} L 0 ${L} L ${-w * 1.3} ${L * 0.5} Z`, 0.012, 0.003),
      M({ c: '#1d2c4a', r: 0.25, m: 0.6 }),
      [0, 0, z],
      [0, 0, -an * D2R]
    );
  hd(305, 0.27, 0.024, 0.182);
  hd(48, 0.41, 0.018, 0.196);
  put(a, cyl(0.03, 0.02, 0.005), brass, [0, 0, 0.2], [PI / 2, 0, 0]);
  put(
    q,
    lathe(
      [
        [0, 0.262],
        [0.25, 0.255],
        [0.42, 0.235],
        [0.52, 0.2]
      ],
      { seg: 60 }
    ),
    glass('#f7f8f4', { r: 0.012 })
  );
  return { g, v: { az: 0, el: 57, ground: '#c4b38a' } };
};

I.magnetofon = () => {
  const g = grp(),
    a = lay(g, 14, 0.23),
    W = 2.1,
    H = 1.4,
    bk = dark,
    al = mod(alu, { c: '#b7b5ab', b: 7, bs: 30, ba: 0.1, r: 0.36, d: 0.5, sc: 0.7, w: 0.3 }),
    z0 = 0.21;
  put(a, rbox(W, H, 0.42, 0.07, 5), bk);
  put(a, rbox(W - 0.1, 0.98, 0.03, 0.012), al, [0, 0.16, z0]);
  const P = cnv(2000, 980, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    txt(c, 'СКВОРЕЦ-302', w * 0.735, h * 0.9, 92, '#1d1a17', { f: F.r, max: 640 });
    txt(c, 'УРОВЕНЬ', w * 0.885, h * 0.2, 46, '#1d1a17', { f: F.n, b: true, max: 180 });
    txt(c, 'ГРОМК.', w * 0.885, h * 0.74, 46, '#1d1a17', { f: F.n, b: true, max: 180 });
  });
  put(a, pl(0, 0.16, W - 0.11, 0.97, z0 + 0.0165), mod(al, { tex: P, tm: 0, w: 0 }));
  // okénko s kazetou
  put(a, rbox(1.02, 0.74, 0.05, 0.03), mod(dark, { c: '#1a1918' }), [-0.44, 0.2, z0 + 0.01]);
  const K = cnv(1100, 780, (c, w, h) => {
    c.fillStyle = '#2c2a29';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e4d6b0';
    c.fillRect(40, 40, w - 80, h * 0.62);
    c.fillStyle = '#c2491f';
    c.fillRect(40, 40, w - 80, 66);
    c.fillRect(40, h * 0.52, w - 80, 22);
    txt(c, 'МК-60', 170, 73, 58, '#f0e4c0', { f: F.r });
    txt(c, 'лето 1984', w * 0.46, 165, 116, '#27407a', { f: F.c, i: true, max: 520, rot: -0.02 });
    txt(c, 'А', w - 110, 165, 120, '#2c2a29', { f: F.r });
    c.fillStyle = '#1b1210';
    c.beginPath();
    c.roundRect(w * 0.17, h * 0.34, w * 0.66, h * 0.35, 40);
    c.fill();
    for (const [x, r] of [
      [0.31, 118],
      [0.69, 78]
    ]) {
      c.save();
      c.beginPath();
      c.roundRect(w * 0.17, h * 0.34, w * 0.66, h * 0.35, 40);
      c.clip();
      c.fillStyle = '#4a2a18';
      c.beginPath();
      c.arc(w * x, h * 0.515, r, 0, TAU);
      c.fill();
      c.strokeStyle = '#6b4027';
      c.lineWidth = 3;
      for (let k = 70; k < r; k += 11) {
        c.beginPath();
        c.arc(w * x, h * 0.515, k, 0, TAU);
        c.stroke();
      }
      c.restore();
      c.fillStyle = '#eee8d8';
      c.beginPath();
      c.arc(w * x, h * 0.515, 64, 0, TAU);
      c.fill();
      c.fillStyle = '#1b1210';
      c.beginPath();
      c.arc(w * x, h * 0.515, 40, 0, TAU);
      c.fill();
      c.fillStyle = '#eee8d8';
      for (let k = 0; k < 6; k++) {
        c.save();
        c.translate(w * x, h * 0.515);
        c.rotate((k * PI) / 3 + x);
        c.fillRect(-8, -44, 16, 20);
        c.restore();
      }
    }
    c.fillStyle = '#3a3836';
    c.beginPath();
    c.moveTo(w * 0.2, h);
    c.lineTo(w * 0.25, h * 0.82);
    c.lineTo(w * 0.75, h * 0.82);
    c.lineTo(w * 0.8, h);
    c.fill();
  });
  put(a, pl(-0.44, 0.2, 0.92, 0.64, z0 + 0.038), M({ c: '#fff', tex: K, tm: 1, r: 0.45, d: 0.1 }));
  put(a, rbox(0.94, 0.66, 0.012, 0.005), glass('#dfe6e4', { r: 0.015 }), [-0.44, 0.2, z0 + 0.062]);
  for (const y of [-1, 1]) put(a, rbox(1.03, 0.035, 0.035, 0.012), al, [-0.44, 0.2 + y * 0.365, z0 + 0.045]);
  for (const x of [-1, 1]) put(a, rbox(0.035, 0.74, 0.035, 0.012), al, [-0.44 + x * 0.505, 0.2, z0 + 0.045]);
  // reproduktor, ukazatel, kolečko
  put(a, rbox(0.6, 0.66, 0.02, 0.01), blk, [0.4, 0.24, z0 + 0.012]);
  for (let i = 0; i < 12; i++) put(a, rbox(0.6, 0.026, 0.035, 0.01), mod(al, { d: 0.6 }), [0.4, -0.065 + i * 0.055, z0 + 0.025]);
  const V = cnv(400, 300, (c, w, h) => {
    c.fillStyle = '#efe2b4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#241c14';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(w / 2, h * 1.15, h * 0.8, PI * 1.22, PI * 1.62);
    c.stroke();
    c.strokeStyle = '#b52d18';
    c.lineWidth = 22;
    c.beginPath();
    c.arc(w / 2, h * 1.15, h * 0.8, PI * 1.62, PI * 1.78);
    c.stroke();
    c.lineWidth = 9;
    c.strokeStyle = '#241c14';
    c.beginPath();
    c.moveTo(w / 2, h);
    c.lineTo(w * 0.3, h * 0.3);
    c.stroke();
  });
  put(a, rbox(0.27, 0.22, 0.04, 0.015), dark, [0.86, 0.36, z0 + 0.02]);
  put(a, pl(0.86, 0.36, 0.22, 0.165, z0 + 0.042), M({ c: '#fff', tex: V, tm: 1, r: 0.3, coat: 0.8, coatR: 0.04 }));
  put(a, cyl(0.115, 0.09, 0.015, { seg: 40 }), mod(chrome, { b: 9, bs: 20, ba: 0.4, d: 0.5 }), [0.86, 0.04, z0 + 0.04], [PI / 2, 0, 0]);
  // klávesy
  const sym = (k: number) =>
    cnv(300, 220, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#efe6cf';
      const t = (x: number, s: number) => {
        c.beginPath();
        c.moveTo(x - s * 32, h / 2 - 46);
        c.lineTo(x + s * 36, h / 2);
        c.lineTo(x - s * 32, h / 2 + 46);
        c.fill();
      };
      if (k === 0) {
        c.beginPath();
        c.arc(w / 2, h / 2, 46, 0, TAU);
        c.fill();
      }
      if (k === 1) {
        t(w / 2 - 34, -1);
        t(w / 2 + 34, -1);
      }
      if (k === 2) t(w / 2, 1);
      if (k === 3) {
        t(w / 2 - 34, 1);
        t(w / 2 + 34, 1);
      }
      if (k === 4) c.fillRect(w / 2 - 42, h / 2 - 42, 84, 84);
      if (k === 5) {
        c.fillRect(w / 2 - 40, h / 2 - 44, 26, 88);
        c.fillRect(w / 2 + 14, h / 2 - 44, 26, 88);
      }
    });
  for (let i = 0; i < 6; i++) {
    const k = sub(a, [-0.8 + i * 0.32, -0.53, z0 + (i === 2 ? -0.02 : 0.03)], [i === 2 ? 0.2 : 0.06, 0, 0]),
      m = i ? plast('#3b3936', { d: 0.5, w: 0.45, wc: '#99927f' }) : plast('#a02a1a', { d: 0.4, w: 0.4, wc: '#d88f78' });
    put(k, rbox(0.295, 0.27, 0.14, 0.03, 4), m);
    put(k, pl(0, 0.0, 0.2, 0.15, 0.0715), mod(m, { tex: sym(i), tm: 0, w: 0 }));
  }
  put(
    a,
    sweep(
      cr(
        [
          [-0.98, 0.6, 0.1],
          [-0.98, 0.78, 0.12],
          [-0.86, 0.92, 0.13],
          [0, 0.95, 0.13],
          [0.86, 0.92, 0.13],
          [0.98, 0.78, 0.12],
          [0.98, 0.6, 0.1]
        ],
        70
      ),
      rect(0.13, 0.06, 0.4),
      { up: [0, 0, 1] }
    ),
    mod(chrome, { r: 0.22, d: 0.5 })
  );
  return { g, v: { az: 0, el: 48, ground: '#8a7552' } };
};

I.fotak = () => {
  const g = grp(),
    W = 2.0,
    H = 0.92,
    D = 0.46,
    al = mod(alu, { c: '#bdbcb4', r: 0.3, d: 0.45, sc: 0.6, w: 0.35, wc: '#c9a45a' }),
    lt = leather('#1d1b1a', { bs: 60, ba: 0.3, r: 0.55, d: 0.4, dc: '#5d503c', w: 0.3, wc: '#6e665a' }),
    cap = (d: number, h: number, e: number) => {
      const p: P2[] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * TAU,
          s = Math.sin(a),
          c = Math.cos(a),
          r = D / 2 + d;
        p.push([Math.sign(s) * (W / 2 - D / 2) + r * s, r * c]);
      }
      return warp(ext(new THREE.Shape(p.map(q => new THREE.Vector2(...q))), h, e), (x, y, z) => [x, z, y]);
    };
  put(g, cap(0, 0.62, 0.01), lt, [0, 0.41, 0]);
  put(g, cap(0.012, 0.12, 0.03), al, [0, 0.06, 0]);
  put(g, cap(0.012, 0.26, 0.035), al, [0, 0.84, 0]);
  put(g, rbox(1.02, 0.2, 0.4, 0.05, 5), al, [-0.12, 1.03, 0]);
  // okénka, nápis, ovládání nahoře
  const win = (x: number, w: number, h: number, c: string) => {
    put(g, rbox(w + 0.05, h + 0.05, 0.03, 0.012), al, [x, 0.955, D / 2 + 0.01]);
    put(g, rbox(w, h, 0.03, 0.01), M({ c, r: 0.05, coat: 1, coatR: 0.02, va: 0.1, d: 0.1 }), [x, 0.955, D / 2 + 0.016]);
  };
  win(-0.42, 0.2, 0.15, '#1a2230');
  win(0.2, 0.15, 0.13, '#3a3424');
  const N = cnv(700, 240, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    txt(c, 'ОКО-2', w / 2, h / 2, 170, '#1d1a17', { f: F.r, max: 620 });
  });
  put(g, pl(-0.115, 0.955, 0.36, 0.125, D / 2 + 0.0125), mod(al, { tex: N, tm: 0, w: 0 }));
  const kn = (x: number, y: number, r: number, h: number, m: any) => {
    put(g, cyl(r, h, 0.012), m, [x, y + h / 2, 0]);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      put(g, rbox(0.014, h * 0.7, 0.014, 0.004), m, [x + Math.sin(a) * r, y + h / 2, Math.cos(a) * r], [0, a, 0]);
    }
  };
  kn(-0.8, 0.97, 0.17, 0.12, al);
  kn(0.56, 0.97, 0.13, 0.1, al);
  kn(0.84, 0.97, 0.16, 0.13, al);
  put(g, cyl(0.045, 0.1, 0.01), chrome, [0.7, 1.0, 0.1]);
  for (const s of [-1, 1]) put(g, rbox(0.03, 0.05, 0.22, 0.008), chrome, [-0.12 + s * 0.1, 1.15, 0]);
  put(g, rbox(0.23, 0.02, 0.22, 0.005), chrome, [-0.12, 1.135, 0]);
  // objektiv
  const L = sub(g, [0.05, 0.44, D / 2], [PI / 2, 0, 0]),
    rg = (a: number, b: number, r: number, m: any, k = 0) => {
      put(L, cyl(r, b - a, 0.012, { seg: 90 }), m, [0, (a + b) / 2, 0]);
      for (let i = 0; i < k; i++) {
        const q = (i / k) * TAU;
        put(L, rbox(0.026, (b - a) * 0.8, 0.026, 0.006), m, [Math.sin(q) * r, (a + b) / 2, Math.cos(q) * r], [0, q, 0]);
      }
    };
  rg(-0.02, 0.07, 0.43, al);
  rg(0.07, 0.18, 0.4, mod(dark, { r: 0.35 }), 40);
  rg(0.18, 0.27, 0.375, al);
  rg(0.27, 0.38, 0.355, mod(dark, { r: 0.35 }), 36);
  put(
    L,
    lathe(
      [
        [0.355, 0.38],
        [0.345, 0.46, 0.012],
        [0.315, 0.47, 0.01],
        [0.3, 0.4],
        [0.22, 0.36],
        [0.215, 0.35]
      ],
      { seg: 90 }
    ),
    mod(dark, { r: 0.3 })
  );
  const sc = cnv(1024, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    ['∞', '20', '10', '5', '3', '2', '1,5', '1'].forEach((s, i) => {
      txt(c, s, 64 + i * 128, h / 2, 84, i % 2 ? '#8a2415' : '#1d1a17', { f: F.o, w: 700 });
    });
  });
  put(
    L,
    lathe(
      [
        [0.3775, 0.185],
        [0.3775, 0.262]
      ],
      { seg: 90 }
    ),
    mod(al, { tex: sc, tm: 0, w: 0 })
  );
  put(
    L,
    lathe(
      [
        [0, 0.405],
        [0.12, 0.395],
        [0.215, 0.355]
      ],
      { seg: 60 }
    ),
    M({ c: '#1c1f3a', r: 0.03, coat: 1, coatR: 0.02, m: 0.55, va: 0.5, d: 0 })
  );
  put(
    L,
    lathe(
      [
        [0.215, 0.352],
        [0.23, 0.365, 0.005],
        [0.245, 0.37]
      ],
      { seg: 60 }
    ),
    al
  );
  const RT = cnv(1024, 1024, (c, w) => {
    c.clearRect(0, 0, w, w);
    arcTxt(c, 'ОКО-2  1:3,5  f=5 cm  П  № 048217', w / 2, w / 2, 425, 66, '#d9d2bd', { f: F.o, w: 600, sp: 12 });
  });
  put(g, pl(0.05, 0.44, 0.6, 0.6, D / 2 + 0.405), M({ c: '#000', tex: RT, tm: 2, r: 0.5 }));
  put(g, rbox(0.05, 0.22, 0.04, 0.015), chrome, [-0.62, 0.42, D / 2 + 0.02], [0, 0, 0.12]);
  put(g, cyl(0.05, 0.05, 0.01), chrome, [-0.62, 0.52, D / 2 + 0.02], [PI / 2, 0, 0]);
  // řemínek
  const le = leather('#6b4224', { d: 0.5 });
  for (const s of [-1, 1]) put(g, tor(0.05, 0.014, 24, 8), chrome, [s * (W / 2 + 0.04), 0.8, 0], [0, 0, 0]);
  put(
    g,
    sweep(
      cr(
        [
          [W / 2 + 0.05, 0.74, 0],
          [W / 2 + 0.16, 0.45, 0.06],
          [W / 2 + 0.13, 0.12, 0.2],
          [W / 2 - 0.06, 0.025, 0.52],
          [0.52, 0.02, 0.82],
          [0.0, 0.03, 0.92],
          [-0.42, 0.02, 0.8],
          [-0.8, 0.025, 0.56],
          [-W / 2 - 0.1, 0.06, 0.3],
          [-W / 2 - 0.17, 0.42, 0.08],
          [-W / 2 - 0.05, 0.74, 0]
        ],
        130
      ),
      rect(0.09, 0.022, 0.3),
      { tw: t => 0.35 * Math.sin(t * 7), up: [0, 1, 0.15] }
    ),
    le
  );
  return { g, v: { az: -21, el: 19 } };
};

I.zarovka = () => {
  const g = grp(),
    t = sub(sub(g, [0, 0.56, 0], [0, 43 * D2R, 0]), [0, 0, 0], [0, 0, -PI / 2 + 0.2]);
  const prof = [
      [0.245, 0.0],
      [0.25, 0.12],
      [0.29, 0.3],
      [0.42, 0.55],
      [0.56, 0.8],
      [0.635, 1.08],
      [0.6, 1.34],
      [0.46, 1.56],
      [0.25, 1.68],
      [0, 1.72]
    ],
    P = cr(
      prof.map(p => [p[0], p[1], 0] as P3),
      60
    ).map(v => [v.x, v.y]);
  put(t, lathe(P, { seg: 100, cr: 60 }), glass('#f6f8f8', { r: 0.012 }));
  put(
    t,
    lathe(
      [
        [0, 0.0],
        [0.12, 0.02, 0.04],
        [0.1, 0.3, 0.06],
        [0.045, 0.42, 0.03],
        [0.04, 0.78, 0.02],
        [0.07, 0.82, 0.02],
        [0, 0.84]
      ],
      { seg: 40 }
    ),
    M({ c: '#c8d4ce', r: 0.08, coat: 0.8, coatR: 0.04, va: 0.1, d: 0 })
  );
  const wi = mod(steel, { c: '#8c8b86', d: 0.1 }),
    sp = 5;
  for (const s of [-1, 1])
    put(
      t,
      sweep(
        cr(
          [
            [s * 0.05, 0.36, 0],
            [s * 0.12, 0.6, 0],
            [s * 0.27, 0.98, 0]
          ],
          20
        ),
        0.013,
        { rs: 7 }
      ),
      wi
    );
  const fl: P3[] = [];
  for (let i = 0; i <= sp; i++) fl.push([mix(-0.27, 0.27, i / sp), i % 2 ? 0.9 : 1.05, 0.06 * Math.sin(i * 2.2)]);
  for (let i = 1; i < sp; i++)
    put(
      t,
      sweep(
        [
          [0, 0.82, 0],
          [fl[i][0], fl[i][1] - 0.02, fl[i][2]]
        ],
        0.007,
        { rs: 6 }
      ),
      wi
    );
  const C = cr(fl, 700, false, 0.15),
    co: P3[] = C.map((v, i) => [v.x + 0.016 * Math.cos(i * 0.9), v.y + 0.016 * Math.sin(i * 0.9), v.z + 0.016 * Math.sin(i * 0.9 + 1)]);
  put(t, sweep(co, 0.0065, { rs: 5 }), M({ c: '#7a4a24', m: 0.8, r: 0.4, e: '#ffb25a', ei: 0.3 }));
  // patice se závitem
  const th = (y: number, a: number) => 0.262 + 0.02 * Math.cos((y / 0.105 - a / TAU) * TAU),
    br = mod(brass, { c: '#b9a26a', d: 0.5, ru: 0.12, r: 0.3 });
  put(
    t,
    surf(
      (u, v) => {
        const a = u * TAU,
          y = -0.52 + v * 0.56,
          r = v > 0.9 ? 0.262 : v < 0.03 ? 0.245 : th(y, a);
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      80,
      90,
      { cu: true, cr: 60 }
    ),
    br
  );
  put(
    t,
    lathe(
      [
        [0.245, -0.52],
        [0.2, -0.58, 0.02],
        [0.13, -0.62, 0.02],
        [0.09, -0.63]
      ],
      { seg: 50 }
    ),
    bake('#1f1a18')
  );
  put(
    t,
    lathe(
      [
        [0.1, -0.625],
        [0.085, -0.66, 0.015],
        [0, -0.665]
      ],
      { seg: 30 }
    ),
    mod(tin, { c: '#c0beb4' })
  );
  const N = cnv(700, 500, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    txt(c, '220 В', w / 2, h * 0.33, 150, '#2b3a55', { f: F.o, w: 700 });
    txt(c, '60 Вт', w / 2, h * 0.68, 150, '#2b3a55', { f: F.o, w: 700 });
  });
  put(
    t,
    surf(
      (u, v) => {
        const a = -0.62 - (v - 0.5) * 0.62,
          y = 1.1 + (u - 0.5) * 0.46,
          i = Math.max(
            1,
            P.findIndex(p => p[1] > y)
          ),
          k = (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]),
          r = mix(P[i - 1][0], P[i][0], k) + 0.012;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      24,
      24
    ),
    M({ c: '#2b3a55', tex: N, tm: 2, r: 0.6 })
  );
  return { g, v: { az: 0, el: 40, ground: '#cdc8b8' } };
};

const tube = (g: THREE.Object3D, h: number, o: { st?: boolean; txt: string; seed: number }) => {
  const bk = bake('#3a2015', { d: 0.4, w: 0.4, wc: '#8a6248' }),
    N = cnv(800, 300, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      txt(c, o.txt, w / 2, h * 0.42, 190, '#e6dcc0', { f: F.r, max: 560 });
      txt(c, 'III-79', w / 2, h * 0.82, 70, '#e6dcc0', { f: F.n, b: true });
    });
  put(
    g,
    lathe(
      [
        [0, 0],
        [0.1, 0],
        [0.12, 0.02],
        [0.4, 0.02, 0.03],
        [0.44, 0.06, 0.03],
        [0.44, 0.36, 0.04],
        [0.4, 0.42, 0.02],
        [0.36, 0.43]
      ],
      { seg: 90 }
    ),
    bk
  );
  put(
    g,
    surf(
      (u, v) => {
        const a = (u - 0.5) * 1.5 + 0.12;
        return [Math.sin(a) * 0.4435, 0.1 + v * 0.24, Math.cos(a) * 0.4435];
      },
      20,
      2
    ),
    mod(bk, { tex: N, tm: 0, w: 0 })
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    put(
      g,
      lathe(
        [
          [0, -0.22],
          [0.028, -0.21, 0.015],
          [0.034, -0.17],
          [0.034, 0.04]
        ],
        { seg: 16 }
      ),
      mod(chrome, { d: 0.3, r: 0.25 }),
      [Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27]
    );
  }
  put(g, cyl(0.085, 0.25, 0.015), bk, [0, -0.1, 0]);
  const P = cr(
    (o.st
      ? [
          [0.37, 0.4],
          [0.42, 0.52],
          [0.56, 0.72],
          [0.6, 0.95],
          [0.52, 1.22],
          [0.4, 1.46],
          [0.385, 1.66],
          [0.36, 1.86],
          [0.22, 1.99],
          [0.05, 2.03],
          [0, 2.04]
        ]
      : [
          [0.37, 0.4],
          [0.42, 0.5],
          [0.43, 0.9],
          [0.43, 1.5],
          [0.4, 1.72],
          [0.24, 1.84],
          [0, 1.87]
        ]
    ).map(p => [p[0], p[1] * h, 0] as P3),
    70
  ).map(v => [v.x, v.y]);
  put(g, lathe(P, { seg: 100, cr: 60 }), glass('#f3f7f7', { r: 0.012 }));
  // vnitřek: anoda s žebry, slídové kotouče, sloupky, getr
  const an = M({ c: '#7d8084', m: 0.75, r: 0.46, va: 0.4, d: 0.25, dc: '#17120e' });
  for (const s of [0, PI])
    put(
      g,
      warp(ext('M -.27 -.42 L .27 -.42 L .27 .42 L -.27 .42 Z', 0.02, 0.004), (x, y, z) => [x, y, z + 0.2 - 0.5 * x * x]),
      an,
      [0, 1.02 * h, 0],
      [0, s, 0]
    );
  for (const s of [-1, 1]) {
    put(g, rbox(0.03, 0.84, 0.3, 0.008), an, [s * 0.27, 1.02 * h, 0]);
    put(g, rbox(0.012, 0.9, 0.1, 0.004), an, [s * 0.31, 1.02 * h, 0]);
  }
  for (const y of [-0.24, 0, 0.24]) put(g, rbox(0.5, 0.035, 0.44, 0.012), an, [0, 1.02 * h + y, 0]);
  for (const [y, r] of [
    [0.55, 0.34],
    [1.49, 0.36]
  ])
    put(g, cyl(r, 0.018, 0.004), M({ c: '#cbbd98', r: 0.35, coat: 0.4, va: 0.5 }), [0, y * h, 0]);
  for (const [x, z] of [
    [-0.18, 0.1],
    [0.18, 0.1],
    [-0.18, -0.1],
    [0.18, -0.1]
  ])
    put(g, cyl(0.016, 1.22 * h, 0.002, { seg: 10 }), mod(copper, { d: 0.1 }), [x, 1.02 * h, z]);
  put(g, tor(0.1, 0.014, 30, 8), steel, [0, 1.66 * h, 0.0], [PI / 2, 0, 0]);
  const G = cnv(1024, 512, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = (x / w) * TAU,
          k = y / h + 0.3 * (fb(Math.cos(a) * 1.6 + o.seed, Math.sin(a) * 1.6, (y / h) * 2, 3) - 0.5),
          al = k < 0.62 ? 255 : 0,
          i = (y * w + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = al;
      }
    c.putImageData(im, 0, 0);
  });
  const top = P.filter(p => p[1] > (o.st ? 1.5 : 1.42) * h).map(p => [p[0] * 0.985, p[1] - 0.008]),
    y0 = top[0][1],
    y1 = top[top.length - 1][1];
  const ge = lathe(top, { seg: 80, cr: 60 }),
    pp = ge.attributes.position,
    uu = ge.attributes.uv;
  for (let i = 0; i < pp.count; i++) uu.setXY(i, uu.getX(i), (pp.getY(i) - y0) / (y1 - y0));
  put(g, ge, M({ c: '#70747a', m: 1, r: 0.16, tex: G, tm: 2, va: 0.5, d: 0.1 }));
};
I.elektronka = () => {
  const g = grp();
  tube(sub(g, [-0.5, 0.22, -0.1], [0, 0.25, 0]), 1.05, { st: true, txt: '6П7С', seed: 3 });
  const b = sub(sub(g, [0.36, 0.345, 0.34], [0, 1.02, 0]), [0, 0, 0], [PI / 2 - 0.05, -0.5, 0], 0.78);
  tube(b, 0.8, { txt: '5Ц9', seed: 8 });
  return { g, v: { az: 6, el: 19, ground: '#cbc5b2' } };
};

I.hra = () => {
  const g = grp(),
    a = lay(g, 15, 0.1),
    W = 2.24,
    H = 1.34,
    bd = plast('#7a2417', { r: 0.4, d: 0.5, w: 0.45, wc: '#c98c74', sc: 0.7 }),
    or = M({ c: '#d8611c', r: 0.3, coat: 0.5, coatR: 0.1, va: 0.15, d: 0.35, w: 0.3, wc: '#f0b080', wm: 0 });
  put(a, rbox(W, H, 0.19, 0.075, 6), bd);
  put(a, rbox(W - 0.12, H - 0.12, 0.02, 0.008), mod(alu, { c: '#c6c3b6', r: 0.32, d: 0.3 }), [0, 0, 0.095]);
  const T = cnv(2120, 1220, (c, w, h) => {
    const G = c.createLinearGradient(0, 0, 0, h);
    G.addColorStop(0, '#22406b');
    G.addColorStop(1, '#142845');
    c.fillStyle = '#d3cdb8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = G;
    c.beginPath();
    c.roundRect(34, 34, w - 68, h - 68, 60);
    c.fill();
    const r = rng(5);
    for (let i = 0; i < 70; i++) star(c, r.f(60, w - 60), r.f(60, h - 60), r.f(3, 11), '#e8dcb4');
    c.strokeStyle = '#d8c98f';
    c.lineWidth = 7;
    c.beginPath();
    c.ellipse(w * 0.5, h * 0.55, w * 0.43, h * 0.3, -0.12, 0, TAU);
    c.stroke();
    txt(c, 'ЗВЕЗДОЛОВ', w * 0.39, h * 0.115, 128, '#f0c24a', { f: F.r, max: 900 });
    ['ИГРА А', 'ИГРА Б', 'ВРЕМЯ'].forEach((s, i) => txt(c, s, w * (0.715 + i * 0.095), h * 0.19, 42, '#e8dcb4', { f: F.n, b: true, max: 180 }));
    c.save();
    c.translate(w * 0.085, h * 0.13);
    c.rotate(0.6);
    c.fillStyle = '#d8452a';
    c.beginPath();
    c.moveTo(0, -80);
    c.quadraticCurveTo(38, -30, 26, 40);
    c.lineTo(-26, 40);
    c.quadraticCurveTo(-38, -30, 0, -80);
    c.fill();
    c.beginPath();
    c.moveTo(-26, 10);
    c.lineTo(-56, 60);
    c.lineTo(-20, 42);
    c.moveTo(26, 10);
    c.lineTo(56, 60);
    c.lineTo(20, 42);
    c.fill();
    c.fillStyle = '#f0e4c0';
    c.beginPath();
    c.arc(0, -22, 13, 0, TAU);
    c.fill();
    c.restore();
    age(c, w, h, 77, { st: 0, scr: 0, fade: 0.1, edge: 0, holes: 0, spots: 0 });
  });
  put(a, pl(0, 0, W - 0.14, H - 0.14, 0.1065), M({ c: '#fff', tex: T, tm: 1, r: 0.34, m: 0.35, va: 0.15, d: 0.3, sc: 0.6 }));
  // displej: měsíc, hvězdy na drahách, kosmonaut se síťkou
  const L = cnv(1280, 900, (c, w, h) => {
    const G = c.createLinearGradient(0, 0, 0, h);
    G.addColorStop(0, '#a9b79a');
    G.addColorStop(1, '#bcc3a0');
    c.fillStyle = G;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#8fa07e';
    c.beginPath();
    c.ellipse(w / 2, h * 1.14, w * 0.66, h * 0.34, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#7d9070';
    for (const [x, y, q] of [
      [0.25, 0.9, 44],
      [0.62, 0.92, 60],
      [0.8, 0.95, 36]
    ]) {
      c.beginPath();
      c.ellipse(w * x, h * y, q, q * 0.4, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#c9845a';
    c.beginPath();
    c.arc(w * 0.86, h * 0.2, 70, 0, TAU);
    c.fill();
    c.strokeStyle = '#a8643e';
    c.lineWidth = 12;
    c.beginPath();
    c.ellipse(w * 0.86, h * 0.2, 112, 26, -0.3, 0, TAU);
    c.stroke();
    const K = '#1c211a';
    txt(c, '027', w * 0.155, h * 0.145, 150, K, { f: F.m, b: true });
    for (const [s, y] of [
      [-1, 0.4],
      [-1, 0.66],
      [1, 0.44],
      [1, 0.68]
    ] as const) {
      c.strokeStyle = '#5c6b50';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(w / 2 + s * w * 0.47, h * (y - 0.06));
      c.lineTo(w / 2 + s * w * 0.24, h * (y + 0.05));
      c.stroke();
    }
    star(c, w * 0.1, h * 0.33, 40, K, 0.45);
    star(c, w * 0.2, h * 0.385, 40, K, 0.45, 0.4);
    star(c, w * 0.13, h * 0.6, 40, K, 0.45, 0.2);
    star(c, w * 0.9, h * 0.37, 40, K, 0.45);
    star(c, w * 0.8, h * 0.665, 40, K, 0.45, 0.3);
    c.save();
    c.translate(w * 0.52, h * 0.6);
    c.scale(1.28, 1.28);
    c.fillStyle = K;
    c.beginPath();
    c.roundRect(-74, -40, 148, 170, 46);
    c.fill();
    c.beginPath();
    c.arc(0, -108, 92, 0, TAU);
    c.fill();
    c.fillStyle = '#b3bd9b';
    c.beginPath();
    c.ellipse(6, -106, 62, 52, 0, 0, TAU);
    c.fill();
    c.fillStyle = K;
    c.beginPath();
    c.arc(-14, -114, 9, 0, TAU);
    c.arc(26, -114, 9, 0, TAU);
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = K;
    c.beginPath();
    c.arc(6, -98, 22, 0.3, PI - 0.3);
    c.stroke();
    c.lineWidth = 42;
    c.beginPath();
    c.moveTo(-56, 0);
    c.lineTo(-150, -56);
    c.moveTo(56, 0);
    c.lineTo(130, 40);
    c.stroke();
    c.lineWidth = 46;
    c.beginPath();
    c.moveTo(-36, 120);
    c.lineTo(-52, 206);
    c.lineTo(-84, 212);
    c.moveTo(36, 120);
    c.lineTo(52, 206);
    c.lineTo(84, 212);
    c.stroke();
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(-150, -56);
    c.lineTo(-206, -150);
    c.stroke();
    c.beginPath();
    c.ellipse(-236, -176, 62, 24, 0.45, 0, TAU);
    c.stroke();
    c.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(-290 + i * 26, -196 + i * 12);
      c.lineTo(-262 + i * 9, -96);
      c.stroke();
    }
    c.restore();
  });
  put(a, rbox(1.24, 0.9, 0.03, 0.012), mod(chrome, { d: 0.3, r: 0.2 }), [0, -0.065, 0.112]);
  put(a, rbox(1.18, 0.84, 0.03, 0.01), dark, [0, -0.065, 0.1165]);
  put(a, pl(0, -0.065, 1.1, 0.775, 0.133), M({ c: '#fff', tex: L, tm: 1, r: 0.3, va: 0.1, d: 0.1, coat: 0.9, coatR: 0.035 }));
  for (const x of [-1, 1])
    for (const y of [-0.34, 0.16]) {
      const q = sub(a, [x * 0.855, y, 0.1], [PI / 2, 0, 0]);
      put(
        q,
        lathe(
          [
            [0.155, 0],
            [0.155, 0.025, 0.008],
            [0.135, 0.03],
            [0.13, 0.01]
          ],
          { seg: 50 }
        ),
        mod(chrome, { d: 0.4 })
      );
      put(
        q,
        lathe(
          [
            [0.122, 0],
            [0.122, 0.055, 0.02],
            [0.09, 0.075, 0.02],
            [0, 0.068]
          ],
          { seg: 50 }
        ),
        or
      );
    }
  for (let i = 0; i < 3; i++) put(a, rbox(0.13, 0.06, 0.04, 0.015), or, [0.455 + i * 0.2, 0.515, 0.115]);
  return { g, v: { az: 0, el: 57, ground: '#9a865f' } };
};

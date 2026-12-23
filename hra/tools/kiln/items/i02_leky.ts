// Lékárna a filtr.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, alu, brass, chrome, paint as pmet, wood, cloth, glass, liquid, label, paper, plast, bake, rubber } from './mats';
import {
  puv,
  roll,
  grp,
  put,
  sub,
  lathe,
  ext,
  shp,
  sweep,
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
  geo,
  pshape,
  merge,
  move,
  fil,
  type P3,
  type P2,
  type Geo,
  type Ctx
} from './kit';
const cross = (c: Ctx, x: number, y: number, r: number, col: string, k = 0.34) => {
  c.fillStyle = col;
  c.fillRect(x - r * k, y - r, r * k * 2, r * 2);
  c.fillRect(x - r, y - r * k, r * 2, r * k * 2);
};

I.obvaz = () => {
  const g = grp(),
    ga = M({
      c: '#d9d3c0',
      c2: '#a89a7c',
      pat: 1,
      ps: 1.8,
      pc: 0.4,
      pa: 0.55,
      r: 0.95,
      va: 0.3,
      b: 3,
      bs: 44,
      ba: 0.42,
      sh: 0.1,
      d: 0.5,
      dc: '#6a5638'
    });
  // rozbalená role: spirála gázy s volným koncem
  const R = 0.46,
    W = 0.98,
    q = sub(g, [-0.5, R, 0.4], [0, 0.42, 0]),
    sp = (u: number): [number, number] => {
      const a = u * TAU * 9,
        r = 0.1 + (R - 0.1) * u + 0.006 * Math.sin(a * 3);
      return [Math.sin(a) * r, Math.cos(a) * r];
    };
  put(
    q,
    surf(
      (u, v) => {
        const [a, b] = sp(u),
          e = 0.012 * Math.sin(u * 50) + 0.01 * n3(u * 60, v * 2);
        return [(v - 0.5) * (W + e), b, a];
      },
      420,
      4,
      { th: 0.018, cr: 30 }
    ),
    ga
  );
  put(
    q,
    lathe(
      [
        [0, -W * 0.47],
        [R * 0.95, -W * 0.47],
        [R * 0.95, W * 0.47],
        [0, W * 0.47]
      ],
      { seg: 50 }
    ),
    mod(ga, { c: '#9a8f76' }),
    [0, 0, 0],
    [0, 0, PI / 2]
  );
  put(
    q,
    surf(
      (u, v) => {
        const s = u * 1.05,
          x = (v - 0.5) * W;
        return [x + 0.05 * Math.sin(s * 3), -R + 0.012 + 0.05 * Math.pow(Math.sin(s * 4.2), 2) * s, 0.0 + s + 0.03 * Math.sin(v * 5) * s];
      },
      60,
      10,
      { th: 0.012 }
    ),
    ga
  );
  const r = rng(5),
    th: Geo[] = [];
  for (let i = 0; i < 44; i++) {
    const x = (r() - 0.5) * W;
    th.push(
      sweep(
        cr(
          [
            [x + 0.05 * Math.sin(3.15), -R + 0.06, 1.03],
            [x + r.f(-0.03, 0.03), -R + 0.03, 1.1],
            [x + r.f(-0.06, 0.06), -R + 0.015, 1.12 + r() * 0.09]
          ],
          6
        ),
        0.0065,
        { rs: 4 }
      )
    );
  }
  put(q, merge(th), ga);
  // zabalená role stojící vzadu
  const L = cnv(1400, 900, (c, w, h) => {
    c.fillStyle = '#cfc4a4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#b8ab88';
    for (let i = 0; i < 16; i++) c.fillRect((i * w) / 16, 0, 2, h);
    cross(c, w / 2, h * 0.31, 128, '#a3251c');
    txt(c, 'БИНТ', w / 2, h * 0.655, 218, '#2d2a24', { f: F.r, max: 560 });
    txt(c, 'СТЕРИЛЬНЫЙ', w / 2, h * 0.845, 84, '#2d2a24', { f: F.o, w: 600, max: 520 });
    txt(c, '5 м × 10 см', w * 0.2, h * 0.5, 70, '#2d2a24', { f: F.n, b: true });
    txt(c, 'ГОСТ 1172', w * 0.82, h * 0.5, 70, '#2d2a24', { f: F.n, b: true });
    age(c, w, h, 7, { st: 7, scr: 0, fade: 0.45, edge: 0.6, fold: 6 });
  });
  const p = sub(g, [0.46, 0, -0.36], [0, 0.16, 0]),
    pw = paper('#cfc4a4', { ba: 0.24, bs: 6, d: 0.5, w: 0 }),
    H = 1.42,
    rr = 0.47,
    wob = (a: number, y: number) => 1 + 0.03 * (rd(a * 2.2, y * 3.4, 1) - 0.5) + 0.014 * (rd(a * 6, y * 8, 4) - 0.5);
  put(
    p,
    warp(
      lathe(
        [
          [0, 0.02],
          [rr * 0.75, 0.015, 0.06],
          [rr, 0.05, 0.04],
          ...Array.from({ length: 16 }, (_, i) => [rr, 0.08 + (i / 15) * (H - 0.16)]),
          [rr, H - 0.03, 0.05],
          [rr * 0.7, H, 0.04],
          [rr * 0.3, H - 0.03, 0.05],
          [0, H - 0.06]
        ],
        { seg: 90, cr: 24 }
      ),
      (x, y, z) => {
        const a = Math.atan2(x, z),
          k = wob(a, y) * (y > H - 0.1 ? 1 + 0.02 * Math.sin(a * 13) : 1);
        return [x * k, y + (y > H - 0.06 ? 0.02 * Math.sin(a * 13) : 0), z * k];
      },
      24
    ),
    pw
  );
  put(
    p,
    surf(
      (u, v) => {
        const a = (u - 0.5) * 3.1,
          y = 0.09 + v * (H - 0.18),
          k = (rr + 0.005) * wob(a, y);
        return [Math.sin(a) * k, y, Math.cos(a) * k];
      },
      80,
      26,
      { cr: 24 }
    ),
    mod(pw, { tex: L, tm: 0, c: '#fff' })
  );
  put(
    p,
    sweep(
      cr(
        [
          [rr * 1.03, 0.52, 0],
          [0, 0.5, rr * 1.03],
          [-rr * 1.03, 0.52, 0],
          [0, 0.54, -rr * 1.03]
        ],
        60,
        true
      ),
      0.013,
      { closed: true, rs: 6 }
    ),
    M({ c: '#8a7a58', r: 0.9 })
  );
  return { g, v: { az: 12, el: 24 } };
};

I.jod = () => {
  const g = grp();
  put(
    g,
    lathe(
      [
        [0, 0.04],
        [0.36, 0.04, 0.04],
        [0.52, 0, 0.06],
        [0.58, 0.07, 0.06],
        [0.58, 1.05, 0.24],
        [0.25, 1.34, 0.16],
        [0.23, 1.5]
      ],
      { seg: 90, cr: 60 }
    ),
    glass('#7a3c14', { r: 0.03 })
  );
  put(
    g,
    lathe(
      [
        [0, 0.09],
        [0.5, 0.1, 0.06],
        [0.535, 0.16, 0.05],
        [0.535, 0.98, 0.06],
        [0, 0.98]
      ],
      { seg: 80, cr: 50 }
    ),
    liquid([2.6, 5.2, 9], { c: '#d99a5c' })
  );
  put(
    g,
    lathe(
      [
        [0.532, 0.2],
        [0.532, 1.0, 0.22],
        [0.2, 1.31, 0.1]
      ],
      { seg: 60 }
    ),
    glass('#5e2c0e')
  );
  const cap = lathe(
    [
      [0.0, 1.86],
      [0.27, 1.86, 0.05],
      [0.3, 1.8, 0.03],
      [0.31, 1.4, 0.02],
      [0.285, 1.37],
      [0.2, 1.37]
    ],
    { seg: 144 }
  );
  put(
    g,
    warp(
      cap,
      (x, y, z) => {
        const a = Math.atan2(x, z),
          k = y > 1.4 && y < 1.82 ? 1 + 0.028 * Math.sign(Math.sin(a * 24)) * ss(0.03, 0.06, Math.min(y - 1.38, 1.84 - y)) : 1;
        return [x * k, y, z * k];
      },
      24
    ),
    bake('#1b1714', { w: 0.5, d: 0.5 })
  );
  put(g, tor(0.27, 0.03, 60, 10), glass('#8a4a1c'), [0, 1.35, 0], [PI / 2, 0, 0]);
  const L = cnv(1300, 800, (c, w, h) => {
    c.fillStyle = '#d9cba4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a211a';
    c.lineWidth = 12;
    c.strokeRect(34, 34, w - 68, h - 68);
    c.lineWidth = 4;
    c.strokeRect(56, 56, w - 112, h - 112);
    txt(c, 'ЙОД', w / 2, h * 0.46, 380, '#8e1f16', { f: F.r, max: 720 });
    txt(c, 'РАСТВОР 5%', w / 2, h * 0.8, 108, '#2a211a', { f: F.o, w: 700, max: 620 });
    txt(c, 'НАРУЖНОЕ', w / 2, h * 0.155, 80, '#2a211a', { f: F.o, w: 600, sp: 10 });
    age(c, w, h, 12, { st: 5, scr: 8, fade: 0.5, edge: 0.8 });
    const r = rng(3);
    c.globalCompositeOperation = 'multiply';
    for (const [x, l, k] of [
      [0.27, 0.72, 34],
      [0.335, 0.42, 22],
      [0.72, 0.55, 28],
      [0.76, 0.3, 18]
    ]) {
      const q = c.createLinearGradient(0, 0, 0, h * l);
      q.addColorStop(0, 'rgba(140,66,16,.85)');
      q.addColorStop(1, 'rgba(120,52,12,.7)');
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(w * x - k, 0);
      c.quadraticCurveTo(w * x - k * 0.7, h * l * 0.5, w * x - k * 0.9, h * l);
      c.arc(w * x, h * l, k * 0.9, PI, 0, true);
      c.quadraticCurveTo(w * x + k * 0.5, h * l * 0.5, w * x + k * 1.2, 0);
      c.fill();
    }
    blot(c, w * 0.6, h * 0.98, 90, 'rgba(130,60,15,.7)', 3, 0.4);
    tear(c, w, h, 'r', 0.045, 4);
  });
  const A = 164 * D2R;
  put(
    g,
    surf(
      (u, v) => {
        const a = (u - 0.5) * A,
          r = 0.589 + 0.02 * ss(0.92, 1, u);
        return [Math.sin(a) * r, 0.17 + v * 0.76, Math.cos(a) * r];
      },
      70,
      8
    ),
    label(L)
  );
  // kapka na podložce
  put(g, sph(0.11, 24), M({ c: '#5a260a', r: 0.06, coat: 1, coatR: 0.04 }), [0.44, 0.006, 0.66], [0, 0.4, 0], [1.4, 0.16, 0.8]);
  put(g, sph(0.04, 16), M({ c: '#5a260a', r: 0.06, coat: 1, coatR: 0.04 }), [0.68, 0.006, 0.52], [0, 0, 0], [1.2, 0.2, 1]);
  return { g, v: { az: 8, el: 17, ground: '#a5865c' } };
};

I.penicilin = () => {
  const g = grp(),
    v = sub(g, [-0.16, 0, -0.28], [0, 0, 0], 1.12);
  put(
    v,
    lathe(
      [
        [0, 0.04],
        [0.36, 0.04, 0.04],
        [0.44, 0, 0.05],
        [0.48, 0.06, 0.05],
        [0.48, 0.92, 0.22],
        [0.25, 1.14, 0.1],
        [0.25, 1.2]
      ],
      { seg: 80, cr: 60 }
    ),
    glass('#e2ece6', { r: 0.03 })
  );
  put(
    v,
    sdf(
      (x, y, z) => Math.max(sd.cyl(x, y - 0.28, z, 0.445, 0.22, 0.04), y - 0.43 - 0.08 * (fb(x * 4, z * 4, 2) - 0.5) - 0.12 * x),
      [-0.5, 0, -0.5, 0.5, 0.6, 0.5],
      60
    ),
    M({ c: '#e9e3cf', r: 0.95, va: 0.1, b: 1, bs: 40, ba: 0.2, d: 0 })
  );
  put(
    v,
    lathe(
      [
        [0, 1.36],
        [0.15, 1.36, 0.02],
        [0.27, 1.35, 0.02],
        [0.29, 1.32, 0.02],
        [0.29, 1.13, 0.02],
        [0.26, 1.11],
        [0.2, 1.11]
      ],
      { seg: 70 }
    ),
    mod(alu, { r: 0.32, c: '#b9babb' })
  );
  put(v, cyl(0.145, 0.03, 0.012), M({ c: '#8a3a28', r: 0.7, b: 1, bs: 40, ba: 0.1 }), [0, 1.372, 0]);
  put(v, cyl(0.235, 0.16, 0.02), rubber('#7a3424'), [0, 1.14, 0]);
  const L = cnv(1200, 620, (c, w, h) => {
    c.fillStyle = '#dfe0d0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#23487a';
    c.fillRect(0, 0, w, 90);
    c.fillRect(0, h - 60, w, 60);
    txt(c, 'ПЕНИЦИЛЛИН', w / 2, h * 0.42, 168, '#a3251c', { f: F.o, w: 700, max: 830 });
    txt(c, '1 000 000 ЕД', w / 2, h * 0.68, 100, '#23487a', { f: F.o, w: 700 });
    txt(c, 'антибиотик', w / 2, 46, 62, '#e6e2cf', { f: F.n, b: true, sp: 8 });
    age(c, w, h, 14, { st: 4, scr: 8, fade: 0.35, edge: 0.5 });
  });
  const A = 170 * D2R;
  put(
    v,
    surf(
      (u, w) => {
        const a = (u - 0.5) * A + 0.25;
        return [Math.sin(a) * 0.486, 0.2 + w * 0.56, Math.cos(a) * 0.486];
      },
      60,
      4
    ),
    label(L)
  );
  // skleněná stříkačka s kovovým pístem
  const s = sub(g, [-0.86, 0.17, 0.6], [0, 0.34, 0]),
    X = sub(s, [0, 0, 0], [0, 0, -PI / 2]);
  const cm = mod(chrome, { r: 0.18, c: '#c2c4c4', d: 0.4, sc: 0.5 }),
    sc = cnv(1600, 700, (c, w, h) => {
      c.strokeStyle = '#2a2a26';
      c.fillStyle = '#2a2a26';
      for (let i = 0; i <= 20; i++) {
        c.lineWidth = i % 5 ? 9 : 14;
        const x = w * (0.06 + i * 0.044);
        c.beginPath();
        c.moveTo(x, h * 0.3);
        c.lineTo(x, h * (i % 5 ? 0.5 : 0.64));
        c.stroke();
        if (i % 5 === 0 && i) txt(c, String((i / 5) * 2), x, h * 0.84, 150, '#2a2a26', { f: F.o, w: 600, rot: 0 });
      }
    });
  put(
    X,
    lathe(
      [
        [0.16, 0.42],
        [0.175, 0.42],
        [0.175, 1.42],
        [0.16, 1.42]
      ],
      { seg: 60 }
    ),
    glass('#dfeaea', { r: 0.02 })
  );
  put(
    X,
    surf(
      (u, w) => {
        const a = 0.55 + (w - 0.5) * 1.6 + PI * 0.5;
        return [Math.sin(a) * 0.178, 0.44 + u * 0.96, Math.cos(a) * 0.178];
      },
      4,
      24
    ),
    M({ c: '#fff', tex: sc, tm: 2, r: 0.5, d: 0 })
  );
  put(
    X,
    lathe(
      [
        [0, 1.62],
        [0.05, 1.62, 0.01],
        [0.055, 1.55, 0.01],
        [0.12, 1.52, 0.02],
        [0.19, 1.49, 0.02],
        [0.19, 1.36, 0.015],
        [0.17, 1.35]
      ],
      { seg: 50 }
    ),
    cm
  );
  put(
    X,
    lathe(
      [
        [0, 0.33],
        [0.045, 0.33],
        [0.05, 0.34],
        [0.215, 0.36, 0.02],
        [0.215, 0.47, 0.015],
        [0.18, 0.48]
      ],
      { seg: 50 }
    ),
    cm
  );
  put(
    X,
    lathe(
      [
        [0, 0.7],
        [0.155, 0.7, 0.01],
        [0.155, 0.86, 0.01],
        [0.04, 0.87],
        [0.04, 0.02],
        [0, 0.02]
      ],
      { seg: 40 }
    ),
    cm
  );
  put(X, tor(0.13, 0.032, 40, 12), cm, [0, -0.1, 0], [0, PI / 2, 0]);
  put(X, cyl(0.15, 0.035, 0.012), cm, [0, 0.03, 0]);
  put(
    X,
    lathe(
      [
        [0, 1.6],
        [0.06, 1.6, 0.01],
        [0.06, 1.7, 0.01],
        [0.035, 1.74],
        [0.013, 1.76],
        [0.0115, 2.12],
        [0, 2.17]
      ],
      { seg: 20 }
    ),
    cm
  );
  put(X, cyl(0.152, 0.46, 0.01), liquid([0.12, 0.1, 0.2], { c: '#f4f6ea' }), [0, 1.11, 0]);
  return { g, v: { az: 10, el: 30, ground: '#b3a588', q: 1.8 } as any };
};

I.zelenka = () => {
  const g = grp(),
    v = sub(g, [-0.16, 0, 0]);
  put(
    v,
    lathe(
      [
        [0, 0.04],
        [0.34, 0.04, 0.04],
        [0.46, 0, 0.06],
        [0.51, 0.07, 0.05],
        [0.51, 0.98, 0.28],
        [0.21, 1.24, 0.12],
        [0.2, 1.42]
      ],
      { seg: 90, cr: 60 }
    ),
    glass('#cfe6d8', { r: 0.03 })
  );
  put(
    v,
    lathe(
      [
        [0, 0.09],
        [0.43, 0.1, 0.06],
        [0.465, 0.16, 0.05],
        [0.465, 0.86, 0.05],
        [0, 0.86]
      ],
      { seg: 80, cr: 50 }
    ),
    liquid([5.5, 0.55, 3.6], { c: '#7fdca6' })
  );
  put(
    v,
    warp(
      lathe(
        [
          [0, 1.8],
          [0.2, 1.8, 0.04],
          [0.24, 1.74, 0.03],
          [0.27, 1.36, 0.02],
          [0.24, 1.33],
          [0.18, 1.33]
        ],
        { seg: 120 }
      ),
      (x, y, z) => {
        const a = Math.atan2(x, z),
          k = y > 1.37 && y < 1.74 ? 1 + 0.022 * Math.sign(Math.sin(a * 20)) : 1;
        return [x * k, y, z * k];
      },
      24
    ),
    plast('#c9c2ae', { d: 0.7 })
  );
  const L = cnv(1300, 640, (c, w, h) => {
    c.fillStyle = '#e0d9c2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#17633f';
    c.fillRect(0, 0, w, 40);
    c.fillRect(0, h - 40, w, 40);
    txt(c, 'ЗЕЛЁНКА', w / 2, h * 0.46, 230, '#125a38', { f: F.r, max: 830 });
    txt(c, 'спиртовой раствор 1%', w / 2, h * 0.77, 80, '#2a2a22', { f: F.n, b: true, max: 700 });
    cross(c, w / 2, h * 0.175, 44, '#a3251c');
    age(c, w, h, 18, { st: 3, scr: 6, fade: 0.4, edge: 0.6 });
    c.globalCompositeOperation = 'multiply';
    for (const [x, l, k] of [
      [0.3, 0.5, 30],
      [0.34, 0.8, 22],
      [0.68, 0.36, 26]
    ]) {
      c.fillStyle = 'rgba(14,110,66,.8)';
      c.beginPath();
      c.moveTo(w * x - k, 0);
      c.lineTo(w * x - k * 0.7, h * l);
      c.arc(w * x, h * l, k * 0.8, PI, 0, true);
      c.lineTo(w * x + k, 0);
      c.fill();
    }
    blot(c, w * 0.8, h * 0.8, 70, 'rgba(14,110,66,.65)', 2, 0.5);
  });
  put(
    v,
    surf(
      (u, w) => {
        const a = (u - 0.5) * 170 * D2R,
          r = 0.518 + 0.02 * ss(0.9, 1, u) * ss(0.5, 1, w);
        return [Math.sin(a) * r, 0.2 + w * 0.6, Math.cos(a) * r];
      },
      70,
      6
    ),
    label(L)
  );
  // tampon na špejli a skvrna
  const q = sub(g, [0.18, 0.07, 0.7], [0, 0.22, 0]);
  put(
    q,
    sweep(
      [
        [0.06, 0, 0],
        [1.0, 0.02, 0]
      ],
      0.02,
      { rs: 8 }
    ),
    wood('#b08c5c', '#8a6a40', { ps: 8, bs: 30, d: 0.3 })
  );
  put(
    q,
    sdf((x, y, z) => sd.ell(x, y, z, 0.17, 0.075, 0.08) + 0.03 * (fb(x * 14, y * 14, z * 14, 3) - 0.5), [-0.22, -0.1, -0.12, 0.22, 0.12, 0.12], 50, {
      col: x => mixc('#14704a', '#d8d6c4', ss(-0.02, 0.14, x))
    }),
    M({ c: '#fff', r: 0.95, va: 0.2, b: 8, bs: 30, ba: 0.4, d: 0 })
  );
  const gr = M({ c: '#0d5a38', r: 0.08, coat: 1, coatR: 0.04, va: 0.2, d: 0 });
  put(g, sph(0.12, 24), gr, [0.02, 0.004, 0.72], [0, 0.5, 0], [1.6, 0.12, 0.9]);
  put(g, sph(0.05, 16), gr, [-0.42, 0.004, 0.66], [0, 0, 0], [1.3, 0.16, 1]);
  put(g, sph(0.03, 12), gr, [-0.24, 0.004, 0.78], [0, 0, 0], [1, 0.2, 1]);
  return { g, v: { az: 6, el: 19, ground: '#b0a07c', q: 1.8 } as any };
};

I.lekarnicka = () => {
  const g = grp(),
    W = 1.72,
    D = 1.5,
    H = 0.42,
    or = M({
      c: '#c8501a',
      r: 0.36,
      coat: 0.25,
      coatR: 0.2,
      va: 0.22,
      b: 1,
      bs: 60,
      ba: 0.04,
      w: 0.3,
      wc: '#e39a62',
      wm: 0,
      wr: 0.7,
      d: 0.6,
      dc: '#3a2212',
      sc: 0.8
    });
  const q = sub(g, [0, 0, 0], [0, -0.42, 0]),
    sh = (w: number, d: number, r: number) =>
      pshape(
        [
          [-w / 2, -d / 2, r],
          [w / 2, -d / 2, r],
          [w / 2, d / 2, r],
          [-w / 2, d / 2, r]
        ],
        10
      );
  put(q, ext(sh(W, D, 0.2), H * 0.55, 0.05, { bs: 5 }), or, [0, H * 0.275, 0], [-PI / 2, 0, 0]);
  put(q, ext(sh(W * 0.985, D * 0.985, 0.2), 0.03, 0.006), mod(or, { c: '#7a2c0c' }), [0, H * 0.56, 0], [-PI / 2, 0, 0]);
  // víko s reliéfem
  const bt = cnv(1024, 1024, (c, w, h) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
      c.filter = 'blur(2.5px)';
      c.strokeStyle = '#fff';
      c.lineWidth = 13;
      c.beginPath();
      (c as any).roundRect(70, 80, w - 140, h - 160, 90);
      c.stroke();
      cross(c, w / 2, h * 0.33, 150, '#fff', 0.32);
      txt(c, 'АИ-2', w / 2, h * 0.655, 215, '#fff', { f: F.r, max: 620, sp: 6 });
      txt(c, 'АПТЕЧКА', w / 2, h * 0.82, 104, '#fff', { f: F.o, w: 700, sp: 18, max: 620 });
    }),
    ink = cnv(1024, 1024, (c, w, h) => {
      cross(c, w / 2, h * 0.33, 142, '#efe6d2', 0.32);
      txt(c, 'АИ-2', w / 2, h * 0.655, 215, '#efe6d2', { f: F.r, max: 612, sp: 6 });
      txt(c, 'АПТЕЧКА', w / 2, h * 0.82, 104, '#efe6d2', { f: F.o, w: 700, sp: 18, max: 620 });
      age(c, w, h, 8, { st: 2, scr: 70, fade: 0.3, edge: 0, holes: 12 });
    });
  const lid = ext(sh(W, D, 0.2), H * 0.44, 0.07, { bs: 6 });
  put(q, puv(lid, 0, 1, [-W / 2, -D / 2, W / 2, D / 2]), mod(or, { bt, bta: 5, tex: ink, tm: 0 }), [0, H * 0.78, 0], [-PI / 2, 0, 0]);
  put(q, rbox(0.34, 0.14, 0.06, 0.02), mod(or, { c: '#b2440f' }), [0, H * 0.6, D / 2 + 0.012]);
  for (const s of [-1, 1]) put(q, cyl(0.045, 0.3, 0.01), or, [s * 0.5, H * 0.58, -D / 2 - 0.01], [0, 0, PI / 2]);
  // špric-tubička
  const s = sub(g, [0.5, 0.085, 1.02], [0, 0.35, 0]),
    t = sub(s, [0, 0, 0], [0, 0, PI / 2]);
  put(
    t,
    sdf(
      (x, y, z) => {
        const k = ss(-0.3, 0.12, y);
        return Math.max(
          sd.ell(x, y * 0.5, z, 1, 1, 1) * 0 + Math.hypot(x / mix(1.7, 1, k), z / mix(0.16, 1, k)) * mix(0.5, 1, k) - 0.085 * mix(0.62, 1, k),
          Math.abs(y + 0.06) - 0.27
        );
      },
      [-0.2, -0.36, -0.12, 0.2, 0.26, 0.12],
      60
    ),
    plast('#ddd6c2', { r: 0.25, coat: 0.5 })
  );
  put(
    t,
    lathe(
      [
        [0.085, 0.2],
        [0.05, 0.25, 0.02],
        [0.05, 0.3],
        [0.062, 0.31],
        [0.062, 0.52, 0.02],
        [0.0, 0.54]
      ],
      { seg: 30 }
    ),
    plast('#b3221a', { r: 0.3 })
  );
  return { g, v: { az: 0, el: 40 } };
};

I.prasky = () => {
  const g = grp(),
    W = 0.92,
    Lg = 2.0,
    L = cnv(700, 1520, (c, w, h) => {
      c.fillStyle = '#cdc5ab';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 2; i++) {
          const x = w * (0.27 + i * 0.46),
            y = h * (0.1 + j * 0.2);
          c.strokeStyle = '#7f94a8';
          c.lineWidth = 5;
          c.beginPath();
          c.arc(x, y, 118, 0, TAU);
          c.stroke();
          txt(c, 'АНАЛЬГИН', x, y - 8, 56, '#23487a', { f: F.o, w: 700, max: 200 });
          txt(c, '0,5 г', x, y + 44, 48, '#23487a', { f: F.n, b: true });
        }
      c.setLineDash([14, 12]);
      c.strokeStyle = 'rgba(60,45,25,.75)';
      c.lineWidth = 5;
      for (let j = 1; j < 5; j++) {
        c.beginPath();
        c.moveTo(0, (j * h) / 5);
        c.lineTo(w, (j * h) / 5);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(w / 2, 0);
      c.lineTo(w / 2, h);
      c.stroke();
      c.setLineDash([]);
      age(c, w, h, 22, { st: 6, scr: 0, fade: 0.4, edge: 0.5, spots: 60 });
    });
  const strip = (seed: number, gone: [number, number][]) => {
    const f = (u: number, v: number): P3 => {
      const x = (u - 0.5) * W,
        z = (0.5 - v) * Lg;
      let y = 0.014 + 0.03 * Math.sin(v * 3 + seed) + 0.012 * rd(x * 6 + seed, z * 6, 1);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 2; i++) {
          const cx = (i - 0.5) * W * 0.46,
            cz = (0.5 - (j * 0.2 + 0.1)) * Lg,
            d = Math.hypot(x - cx, z - cz);
          y += gone.some(q => q[0] === i && q[1] === j) ? 0.0 : 0.085 * ss(0.175, 0.115, d);
        }
      return [x, y, z];
    };
    return surf(f, 64, 130, { cr: 40 });
  };
  const pm = M({ c: '#ffffff', tex: L, tm: 1, r: 0.8, va: 0.15, b: 5, bs: 10, ba: 0.12, d: 0.5, dc: '#5a4a30' }),
    a = sub(g, [-0.24, 0.05, 0.06], [0.0, -0.52, 0]);
  put(a, strip(1, []), pm, [0, 0, 0], [0.02, 0, 0.03]);
  // druhá: kovová fólie s prázdným lůžkem
  const b = sub(g, [0.44, 0, -0.1], [0, -0.18, 0]),
    foil = M({ c: '#c4c5c2', m: 1, r: 0.28, va: 0.25, b: 5, bs: 7, ba: 0.28, b2: 9, bs2: 34, ba2: 0.25, d: 0.5, sc: 0.4 });
  put(
    b,
    strip(2.4, [
      [0, 1],
      [1, 4]
    ]),
    foil
  );
  for (const [i, j] of [
    [0, 1],
    [1, 4]
  ]) {
    const cx = (i - 0.5) * W * 0.46,
      cz = (0.5 - (j * 0.2 + 0.1)) * Lg;
    put(
      b,
      surf(
        (u, v) => {
          const t = u * TAU,
            r = 0.115 * (0.86 + 0.2 * n3(Math.cos(t) * 3, Math.sin(t) * 3, i + 9)) * v;
          return [cx + Math.cos(t) * r, 0.052, cz - Math.sin(t) * r];
        },
        30,
        2
      ),
      M({ c: '#1b1711', r: 0.9, d: 0 })
    );
    for (let k = 0; k < 5; k++) {
      const t = k * 1.26;
      put(
        b,
        ext(shp('M -.045 0 L .045 0 L .01 .1 Z'), 0.006, 0.001),
        foil,
        [cx + Math.cos(t) * 0.11, 0.05, cz + Math.sin(t) * 0.11],
        [-0.7, PI / 2 - t, 0]
      );
    }
  }
  const pill = lathe(
      [
        [0, 0],
        [0.105, 0, 0.02],
        [0.115, 0.02, 0.01],
        [0.115, 0.055, 0.01],
        [0.105, 0.075, 0.02],
        [0, 0.08]
      ],
      { seg: 40 }
    ),
    pc = M({ c: '#e6e1d3', r: 0.7, va: 0.1, b: 1, bs: 40, ba: 0.12, d: 0.25 });
  for (const [x, y, z, r1, r2] of [
    [0.7, 0, 0.92, 0, 0],
    [0.98, 0.0, 0.7, 0, 0],
    [0.5, 0.1, 1.02, -0.9, 0.3]
  ] as const) {
    put(g, pill, pc, [x, y, z], [r1, r2, 0], 1.12);
    put(g, rbox(0.2, 0.008, 0.012, 0.002), M({ c: '#8d8775', r: 0.9 }), [x, y + 0.092, z], [r1, r2 + 0.4, 0]);
  }
  return { g, v: { az: 0, el: 54 } };
};

I.filtr = () => {
  const g = grp(),
    R = 0.86,
    H = 1.12,
    gm = pmet('#465034', { w: 0.62, ru: 0.3, d: 0.65, sc: 0.8 }),
    dn = (a: number, y: number) =>
      0.07 * Math.exp(-(((a - 0.75) / 0.3) ** 2 + ((y - 0.62) / 0.2) ** 2)) + 0.05 * Math.exp(-(((a + 0.8) / 0.25) ** 2 + ((y - 0.35) / 0.16) ** 2));
  const p = [
    [0, 0.05],
    [R - 0.1, 0.05],
    [R - 0.06, 0, 0.02],
    [R + 0.02, 0, 0.03],
    [R + 0.02, 0.09, 0.02],
    [R - 0.02, 0.11],
    [R - 0.02, 0.26],
    [R + 0.025, 0.29, 0.02],
    [R + 0.025, 0.33, 0.02],
    [R - 0.02, 0.36],
    [R - 0.02, 0.5],
    [R - 0.02, 0.66],
    [R + 0.025, 0.69, 0.02],
    [R + 0.025, 0.73, 0.02],
    [R - 0.02, 0.76],
    [R - 0.02, 0.92],
    [R + 0.02, 0.94, 0.02],
    [R + 0.02, 1.03, 0.03],
    [R - 0.05, 1.05, 0.02],
    [R - 0.11, 1.02, 0.02],
    [0.5, 1.06, 0.03],
    [0.47, 1.13, 0.03],
    [0.36, 1.15, 0.03],
    [0.33, 1.14]
  ];
  put(
    g,
    warp(
      lathe(p, { seg: 150 }),
      (x, y, z) => {
        const k = 1 - dn(Math.atan2(x, z), y) / Math.max(0.3, Math.hypot(x, z));
        return [x * k, y, z * k];
      },
      34
    ),
    gm
  );
  const th: number[][] = [[0.33, 1.1]];
  for (let i = 0; i < 5; i++) th.push([0.355, 1.15 + i * 0.05], [0.325, 1.175 + i * 0.05]);
  th.push([0.33, 1.4, 0.01], [0.27, 1.4, 0.01], [0.27, 1.12]);
  put(g, lathe(th, { seg: 70, cr: 20 }), mod(steel, { c: '#85847a', ru: 0.22, d: 0.7 }));
  put(g, cyl(0.27, 0.02, 0), M({ c: '#14120e', r: 0.9 }), [0, 1.18, 0]);
  for (let i = 0; i < 6; i++) put(g, rbox(0.5, 0.02, 0.03, 0.004), mod(steel, { c: '#6c6a60' }), [0, 1.2, 0], [0, (i * PI) / 6, 0]);
  const L = cnv(1400, 500, (c, w, h) => {
    txt(c, 'ГП-5', w / 2, h * 0.36, 250, '#d8cfae', { f: F.r, sp: 14 });
    txt(c, 'Б-38  4-86', w / 2, h * 0.8, 120, '#d8cfae', { f: F.o, w: 600, sp: 14 });
    age(c, w, h, 4, { st: 0, scr: 60, fade: 0.2, edge: 0, holes: 5, spots: 0 });
  });
  put(
    g,
    surf(
      (u, v) => {
        const a = (u - 0.5) * 1.7,
          y = 0.37 + v * 0.29,
          r = R - 0.017 - dn(a, y);
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      50,
      10
    ),
    mod(gm, { tex: L, tm: 2, w: 0, ru: 0, d: 0.2, c: '#fff', coat: 0, r: 0.7 })
  );
  // zátka na řetízku
  const c = sub(g, [0.78, 0.1, 0.72], [0, 0.3, 0]);
  put(
    c,
    lathe(
      [
        [0, -0.08],
        [0.24, -0.08, 0.02],
        [0.26, 0.04, 0.02],
        [0.2, 0.07, 0.02],
        [0.08, 0.07, 0.02],
        [0.07, 0.1, 0.02],
        [0, 0.1]
      ],
      { seg: 50 }
    ),
    rubber('#2a2622', { d: 0.7 })
  );
  const pts = cr(
    [
      [0.78, 0.2, 0.72],
      [0.9, 0.16, 0.5],
      [0.98, 0.06, 0.3],
      [0.9, 0.3, 0.1],
      [0.82, 0.55, 0.05]
    ],
    26
  );
  pts.forEach((q, i) => {
    const t = (i / 26) * 9;
    put(g, tor(0.028, 0.008, 14, 6), steel, [q.x, q.y, q.z], [t, i % 2 ? 1.5 : 0, 0.6]);
  });
  return { g, v: { az: 6, el: 27 } };
};

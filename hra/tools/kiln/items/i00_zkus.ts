// První šestka: ladění světla a malby.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, brass, alu, paint as pmet, wood, leather, cloth, rubber, bake, plast, glass, liquid, label, chrome } from './mats';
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
  cyl,
  sph,
  tor,
  cr,
  fil,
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
  css,
  rng,
  F,
  TAU,
  PI,
  D2R,
  geo,
  pshape,
  circ,
  merge,
  move,
  type P3,
  type P2
} from './kit';

I.tusonka = () => {
  const g = grp(),
    R = 1,
    H = 1.3;
  const D: [number, number, number, number, number][] = [
      [0.95, 0.78, 0.1, 0.3, 0.22],
      [-1.15, 0.45, 0.07, 0.26, 0.3],
      [0.35, 0.3, 0.03, 0.3, 0.16]
    ],
    dent = (a: number, y: number) => {
      let s = 0;
      for (const [b, c, d, e, f] of D) {
        const u = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / e,
          v = (y - c) / f;
        s += d * Math.exp(-(u * u + v * v) * 1.4);
      }
      return s;
    },
    dn = (x: number, y: number, z: number): P3 => {
      const k = 1 - dent(Math.atan2(x, z), y) / Math.max(0.3, Math.hypot(x, z));
      return [x * k, y, z * k];
    };
  const body: number[][] = [
    [0, 0.05],
    [R - 0.05, 0.05],
    [R - 0.03, 0.0, 0.015],
    [R + 0.035, 0.0, 0.02],
    [R + 0.035, 0.085, 0.02],
    [R, 0.1]
  ];
  for (let i = 1; i < 26; i++) body.push([R, 0.1 + ((H - 0.2) * i) / 26]);
  body.push(
    [R, H - 0.1],
    [R + 0.035, H - 0.085, 0.02],
    [R + 0.04, H, 0.025],
    [R - 0.03, H, 0.02],
    [R - 0.045, H - 0.075, 0.02],
    [0.88, H - 0.08, 0.02],
    [0.845, H - 0.045, 0.02],
    [0.79, H - 0.045, 0.02],
    [0.755, H - 0.075, 0.02],
    [0.7, H - 0.075, 0.02],
    [0.665, H - 0.045, 0.02],
    [0.61, H - 0.045, 0.02],
    [0.575, H - 0.07, 0.01]
  );
  const pl = mod(tin, { ru: 0.34, d: 0.45 });
  put(g, warp(lathe(body, { seg: 150 }), dn), pl, [0, 0, 0], [0, 0, 0], 1, { seed: 1 });
  const st = cnv(512, 512, (c, w, h) => {
    c.fillStyle = '#555';
    c.fillRect(0, 0, w, h);
    txt(c, 'А 28', w / 2, h * 0.4, 96, '#fff', { f: F.o, w: 600, sp: 6 });
    txt(c, '1 0986', w / 2, h * 0.6, 80, '#fff', { f: F.o, w: 600, sp: 6 });
  });
  put(
    g,
    puv(
      lathe(
        [
          [0.576, H - 0.07],
          [0.3, H - 0.067],
          [0, H - 0.066]
        ],
        { seg: 90 }
      ),
      0,
      2,
      [-0.6, 0.6, 0.6, -0.6]
    ),
    mod(pl, { bt: st, bta: 2.4 }),
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 1 }
  );
  const L = cnv(1400, 620, (c, w, h) => {
    c.fillStyle = '#dcc89a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#8e2a1d';
    c.fillRect(0, h * 0.5, w, h * 0.33);
    c.fillStyle = '#d8b45a';
    c.fillRect(0, h * 0.475, w, 9);
    c.fillRect(0, h * 0.84, w, 9);
    c.fillStyle = '#8e2a1d';
    c.fillRect(0, 0, w, 24);
    c.fillRect(0, h - 22, w, 22);
    txt(c, 'ТУШЁНКА', w / 2, h * 0.672, 186, '#f3e3b8', { f: F.r, sx: 0.8, sp: 4, st: '#4b120c', sw: 9 });
    c.save();
    c.translate(w * 0.5, h * 0.245);
    c.scale(1.12, 1.12);
    c.fillStyle = '#5b2a1a';
    c.beginPath();
    c.moveTo(0, -52);
    c.bezierCurveTo(-26, -58, -44, -50, -56, -42);
    c.bezierCurveTo(-92, -34, -128, -56, -124, -106);
    c.bezierCurveTo(-160, -66, -142, -14, -82, -8);
    c.bezierCurveTo(-104, -4, -126, 4, -136, 20);
    c.bezierCurveTo(-106, 34, -78, 26, -62, 14);
    c.bezierCurveTo(-58, 44, -46, 66, -40, 88);
    c.bezierCurveTo(-34, 122, 34, 122, 40, 88);
    c.bezierCurveTo(46, 66, 58, 44, 62, 14);
    c.bezierCurveTo(78, 26, 106, 34, 136, 20);
    c.bezierCurveTo(126, 4, 104, -4, 82, -8);
    c.bezierCurveTo(142, -14, 160, -66, 124, -106);
    c.bezierCurveTo(128, -56, 92, -34, 56, -42);
    c.bezierCurveTo(44, -50, 26, -58, 0, -52);
    c.fill();
    c.fillStyle = '#dcc89a';
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(q * 34, 12, 9, 7, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(q * 16, 88, 7, 10, q * 0.5, 0, TAU);
      c.fill();
    }
    c.restore();
    txt(c, 'ГОВЯДИНА', w * 0.185, h * 0.2, 56, '#5b2a1a', { f: F.o, w: 600, sp: 3 });
    txt(c, 'высший сорт', w * 0.185, h * 0.34, 46, '#5b2a1a', { f: F.s, i: true });
    txt(c, 'МЯСОКОМБИНАТ', w * 0.815, h * 0.2, 44, '#5b2a1a', { f: F.o, w: 500 });
    txt(c, '№ 7', w * 0.815, h * 0.35, 66, '#8e2a1d', { f: F.r });
    txt(c, 'масса нетто 338 г  ·  цена 1 р. 70 к.', w / 2, h * 0.912, 38, '#5b2a1a', { f: F.n, b: true, sp: 2 });
    age(c, w, h, 5, { st: 7, scr: 18, fade: 0.5, edge: 0.7 });
    tear(c, w, h, 'r', 0.12, 3);
    tear(c, w, h, 'b', 0.03, 8);
    blot(c, w * 0.07, h * 0.02, 90, '#000', 2);
  });
  const lc = L.getContext('2d')!;
  lc.globalCompositeOperation = 'destination-out';
  blot(lc, 1400 * 0.06, 620 * 0.98, 120, '#000', 6, 0.4);
  const A = 176 * D2R;
  put(
    g,
    surf(
      (u, v) => {
        const a = (u - 0.5) * A,
          y = 0.12 + v * (H - 0.24),
          cu = ss(0.86, 1, u) * 0.05 * (1 + 0.6 * Math.sin(v * 5)),
          r = R + 0.012 + cu - dent(a, y);
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      90,
      26
    ),
    label(L, { d: 0.3 })
  );
  return { g, v: { az: 4, el: 28 } };
};

I.vodka = () => {
  const g = grp(),
    b = sub(sub(g, [0, 0.37, 0], [0, -38 * D2R, 0]), [0, -1.35, 0]);
  b.rotation.set(-PI / 2, 0, 0);
  b.position.set(0, 0, 1.35);
  const out = [
    [0, 0.03],
    [0.2, 0.03, 0.05],
    [0.33, 0.0, 0.05],
    [0.37, 0.06, 0.06],
    [0.37, 1.5, 0.3],
    [0.17, 1.98, 0.22],
    [0.145, 2.42],
    [0.17, 2.44, 0.01],
    [0.17, 2.52, 0.02],
    [0.13, 2.56]
  ];
  put(b, lathe(out, { seg: 90, cr: 60 }), glass('#d9ebe6', { r: 0.03 }));
  const inn = [
    [0, 0.08],
    [0.31, 0.09, 0.05],
    [0.335, 0.14, 0.04],
    [0.335, 1.48, 0.28],
    [0.14, 1.96, 0.2],
    [0.115, 2.3, 0.02],
    [0, 2.3]
  ];
  put(
    b,
    warp(lathe(inn, { seg: 90, cr: 60 }), (x, y, z) => [x, y, Math.min(z, 0.235 + 0.004 * Math.sin(y * 9))], 30),
    liquid([0.3, 0.1, 0.08])
  );
  const L = cnv(1000, 1000, (c, w, h) => {
      c.fillStyle = '#e6dcc0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#2f5a3c';
      c.fillRect(0, 0, w, 150);
      c.fillRect(0, h - 120, w, 120);
      c.fillStyle = '#b7882f';
      c.fillRect(0, 150, w, 14);
      c.fillRect(0, h - 134, w, 14);
      c.fillStyle = '#9b2a20';
      c.fillRect(0, 610, w, 40);
      txt(c, 'ТРЕТЬЯ СМЕНА', w / 2, 80, 84, '#e8d9a8', { f: F.o, w: 600, sp: 4, max: 600 });
      txt(c, 'ВОДКА', w / 2, 425, 330, '#8c1f17', { f: F.r, max: 690, st: '#e8d49a', sw: 14 });
      txt(c, 'ОСОБАЯ', w / 2, 236, 82, '#2f5a3c', { f: F.o, w: 600, sp: 22 });
      c.strokeStyle = '#2f5a3c';
      c.lineWidth = 7;
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.moveTo(w * (0.12 + i * 0.125), 800);
        c.lineTo(w * (0.12 + i * 0.125) - 34, 745);
        c.lineTo(w * (0.12 + i * 0.125), 690);
        c.lineTo(w * (0.12 + i * 0.125) + 34, 745);
        c.closePath();
        c.stroke();
      }
      txt(c, '40%  ·  0,5 л  ·  4 р. 12 к.', w / 2, h - 58, 74, '#e8d9a8', { f: F.n, b: true, sp: 2, max: 600 });
      age(c, w, h, 9, { st: 6, scr: 14, fade: 0.5, edge: 0.6 });
      tear(c, w, h, 'b', 0.035, 2);
    }),
    A = 168 * D2R,
    RO = roll(38, 62);
  put(
    b,
    surf(
      (u, v) => {
        const a = (u - 0.5) * A + RO,
          r = 0.377 + ss(0.9, 1, u) * ss(0.6, 1, v) * 0.03;
        return [Math.sin(a) * r, 0.28 + v * 0.95, Math.cos(a) * r];
      },
      60,
      8
    ),
    label(L)
  );
  const cap = lathe(
    [
      [0.0, 2.6],
      [0.13, 2.6, 0.03],
      [0.182, 2.55, 0.02],
      [0.186, 2.3],
      [0.176, 2.2],
      [0.182, 2.16],
      [0.176, 2.1]
    ],
    { seg: 120 }
  );
  put(
    b,
    warp(
      cap,
      (x, y, z) => {
        const a = Math.atan2(x, z),
          q = y < 2.5 ? 1 + 0.022 * Math.sin(a * 26) * ss(2.5, 2.3, y) + 0.03 * (fb(a * 4, y * 9, 1) - 0.5) : 1;
        return [x * q, y, z * q];
      },
      50
    ),
    M({ c: '#c9a24c', m: 1, r: 0.28, va: 0.35, d: 0.4, sc: 0.4, b: 5, bs: 14, ba: 0.25 })
  );
  put(
    b,
    surf((u, v) => [(u - 0.5) * 0.1, 2.36 + Math.sin(v * 2) * 0.03, 0.185 + v * 0.2], 4, 8, { th: 0.008 }),
    M({ c: '#c9a24c', m: 1, r: 0.3, d: 0.3, b: 5, bs: 14, ba: 0.2 })
  );
  return { g, v: { az: 0, el: 62, ground: '#c9c6b8', q: 1.8 } as any };
};

I.sekera = () => {
  const g = grp(),
    a = sub(sub(g, [0, 0.13, 0], [0, -44 * D2R, 0]), [0, 0, 1.35], [-PI / 2, 0, 0]);
  const hd =
    'M .0 .02 C -.05 -.03 .22 -.07 .27 .06 C .3 .2 .18 .32 .16 .5 C .14 .8 .22 1.05 .22 1.4 C .22 1.7 .15 1.9 .15 2.1 L .15 2.72 L -.17 2.72 L -.17 2.1 C -.13 1.9 -.03 1.7 -.03 1.4 C -.02 1.1 -.09 .8 -.08 .5 C -.07 .33 .05 .2 .0 .02 Z';
  put(
    a,
    puff(hd, round(0.105, 0.1), 0.11, 240, { nz: 18 }),
    wood('#8f6238', '#4f2f16', { ps: [5, 0.8, 5], bs: [30, 30, 30], w: 0.5, d: 0.75, wc: '#b98d58', r: 0.48 })
  );
  const hp =
      'M .3 2.02 C .36 2.2 .36 2.4 .31 2.6 L -.24 2.62 C -.5 2.63 -.82 2.78 -1.12 2.96 C -1.28 2.5 -1.26 1.95 -1.06 1.42 C -.84 1.66 -.56 1.94 -.24 2.02 Z',
    H = puff(hp, (d, x) => Math.min(mix(0.2, 0.012, ss(-0.16, -1.22, x) ** 0.8), 0.03 + d * 1.6), 0.21, 230, { nz: 28, k: 0.014 }),
    edge = (x: number, y: number) => x < -0.88 + 0.07 * (fb(x * 9, y * 9, 1) - 0.5) + 0.1 * Math.sin((y - 1.35) * 2.1) - 0.1,
    [A, B] = split(H, (x, y) => (edge(x, y) ? 1 : 0), 2);
  put(a, A, pmet('#6d2419', { w: 0.82, ru: 0.36, wc: '#6f6c66', sc: 1, d: 0.7 }));
  put(a, B, mod(steel, { r: 0.38, sc: 1, ru: 0.24, wc: '#c4c2b8', c: '#84857f' }));
  put(a, ext('M -.13 2.71 L -.03 2.71 L -.03 2.77 L -.13 2.77 Z', 0.13, 0.01), steel);
  put(a, ext('M .04 2.71 L .1 2.71 L .1 2.76 L .04 2.76 Z', 0.13, 0.01), steel);
  return { g, v: { az: 0, el: 66 } };
};

I.gp5 = () => {
  const g = grp(),
    Lp: P3 = [0.37, 0.16, 0.79],
    Ln = new THREE.Vector3(0.36, 0.06, 0.93).normalize();
  const f = (x0: number, y: number, z: number) => {
    const x = Math.abs(x0);
    let d = sd.ell(x, y - 0.16, z + 0.02, 0.8, 0.92, 0.93);
    d = sd.u(d, sd.ell(x, y + 0.28, z - 0.25, 0.58, 0.66, 0.62), 0.3); // lebka + tvář
    d = sd.u(d, sd.cap(x, y, z, [0, -0.5, 0.55], [0, -0.72, 0.78], 0.27, 0.25), 0.22);
    d = sd.u(d, sd.cap(x, y, z, [0, -0.5, -0.18], [0, -1.12, -0.2], 0.56, 0.6), 0.22); // ventilová komora, krk
    d = sd.u(d, sd.cap(x, y, z, [0.13, -0.42, 0.86], [0.33, -0.08, 0.84], 0.075, 0.06), 0.1);
    d = sd.u(d, sd.ell(x - 0.78, y - 0.08, z + 0.12, 0.1, 0.27, 0.22), 0.12); // vzduchové kanálky, uši
    const lx = x - Lp[0],
      ly = y - Lp[1],
      lz = z - Lp[2],
      n = lx * Ln.x + ly * Ln.y + lz * Ln.z,
      rr = Math.hypot(lx - n * Ln.x, ly - n * Ln.y, lz - n * Ln.z);
    d = sd.u(d, Math.max(Math.hypot(rr - 0.27, n - 0.01) - 0.058, -1), 0.07);
    d = Math.max(d, -Math.max(rr - 0.235, -n - 0.06)); // obruba průzoru
    d +=
      0.014 * Math.sin(y * 34 + 3 * fb(x0 * 2, z * 2, 1)) * ss(-0.55, -0.85, y) * ss(0.5, 0.2, z) +
      0.02 * (fb(x0 * 3, y * 3, z * 3, 3) - 0.5) +
      0.012 * Math.exp(-(x ** 2) * 900) * ss(0.1, 0.5, y);
    return sd.s(Math.max(d, -(y + 1.14)), sd.cap(x, y, z, [0, -1.4, -0.2], [0, -0.7, -0.2], 0.52), 0.03);
  };
  put(
    g,
    sdf(f, [-1.05, -1.2, -1.1, 1.05, 1.15, 1.25], 150),
    rubber('#858673', { r: 0.5, va: 0.6, d: 1, dc: '#2a2519', b: 1, bs: 34, ba: 0.08, coat: 0.18, coatR: 0.3, w: 0.2, wc: '#cfcdb8' })
  );
  for (const s of [-1, 1]) {
    const e = sub(g, [Lp[0] * s, Lp[1], Lp[2]], [0, 0, 0]);
    e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Ln.x * s, Ln.y, Ln.z));
    put(
      e,
      lathe(
        [
          [0.2, 0.0],
          [0.2, 0.035, 0.01],
          [0.245, 0.04, 0.015],
          [0.25, -0.03]
        ],
        { seg: 60 }
      ),
      mod(steel, { c: '#8a8878', ru: 0.25, d: 0.6 })
    );
    put(
      e,
      lathe(
        [
          [0, 0.012],
          [0.12, 0.008],
          [0.21, -0.01]
        ],
        { seg: 50 }
      ),
      M({ c: '#1a201d', r: 0.06, coat: 0.8, coatR: 0.03, va: 0.1, d: 0.25, dc: '#6b6350' })
    );
  }
  const c = sub(g, [0, -0.74, 0.84]);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.62, 0.78).normalize());
  put(
    c,
    lathe(
      [
        [0.25, -0.1],
        [0.25, 0.06, 0.02],
        [0.2, 0.08],
        [0.2, 0.16],
        [0.24, 0.17, 0.01],
        [0.24, 0.2, 0.02],
        [0.44, 0.235, 0.05],
        [0.47, 0.28, 0.02],
        [0.47, 0.36, 0.01],
        [0.455, 0.375],
        [0.47, 0.39, 0.01],
        [0.47, 0.74, 0.01],
        [0.455, 0.755],
        [0.47, 0.77, 0.01],
        [0.47, 0.84, 0.03],
        [0.43, 0.86],
        [0.4, 0.845],
        [0.16, 0.845],
        [0.15, 0.83],
        [0, 0.83]
      ],
      { seg: 90 }
    ),
    pmet('#4c5638', { ru: 0.2, w: 0.5, d: 0.6 })
  );
  return { g, v: { az: 33, el: 13 } };
};

I.usanka = () => {
  const g = grp(),
    r = rng(11);
  const crown = (x: number, y: number, z: number) => {
    let d = sd.cyl(x * 1.0, y - 0.55, z * 0.92, 0.82, 0.5, 0.34);
    const a = Math.atan2(x, z);
    d += 0.03 * Math.exp(-Math.pow(Math.sin(a * 2 + 0.78), 2) * 260) * ss(0.5, 0.9, y) * ss(0.02, 0.2, Math.hypot(x, z));
    return d + 0.03 * (fb(x * 3, y * 3, z * 3, 3) - 0.5);
  };
  put(g, sdf(crown, [-1, 0, -1, 1, 1.15, 1], 100), leather('#4d4437', { r: 0.6, bs: 44, d: 0.55, w: 0.35, wc: '#8d806a' }));
  // kožešinový pás: přední štítek, klapky, zadek
  const band = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z),
      q = Math.hypot(x, z * 0.94),
      t = 0.125,
      seg = (c: number, hw: number, y0: number, y1: number, R: number, tilt: number) => {
        const da = Math.atan2(Math.sin(a - c), Math.cos(a - c)) * R;
        return sd.box(da, y - (y0 + y1) / 2, q - R - (y - 0.4) * tilt, hw, (y1 - y0) / 2, t, 0.11);
      };
    return Math.min(
      seg(0, 0.64, 0.03, 0.8, 0.93, 0.1),
      seg(1.52, 0.72, 0.02, 1.02, 0.92, -0.06),
      seg(-1.52, 0.72, 0.02, 1.02, 0.92, -0.06),
      seg(PI, 0.75, 0.02, 0.7, 0.92, 0)
    );
  };
  const base = sdf(band, [-1.3, -0.05, -1.3, 1.3, 1.2, 1.3], 90);
  put(g, base, M({ c: '#a0866a', r: 1, va: 0.3, d: 0.1 }));
  // srst: ohnuté pramínky na povrchu
  const bg = base.toNonIndexed(),
    P = bg.attributes.position.array as Float32Array,
    N = bg.attributes.normal.array as Float32Array,
    nt = P.length / 9,
    ar = new Float32Array(nt);
  let S = 0;
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (let i = 0; i < nt; i++) {
    a.fromArray(P, i * 9);
    b.fromArray(P, i * 9 + 3).sub(a);
    c.fromArray(P, i * 9 + 6).sub(a);
    S += b.cross(c).length();
    ar[i] = S;
  }
  const pos: number[] = [],
    col: number[] = [],
    nor: number[] = [],
    Q = 62000;
  const p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    d = new THREE.Vector3(),
    w = new THREE.Vector3();
  for (let k = 0; k < Q; k++) {
    const t = r() * S;
    let lo = 0,
      hi = nt - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      ar[m] < t ? (lo = m + 1) : (hi = m);
    }
    let u = r(),
      v = r();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const o = lo * 9;
    for (let x = 0; x < 3; x++) {
      const q = P[o + x] * (1 - u - v) + P[o + 3 + x] * u + P[o + 6 + x] * v;
      p.setComponent(x, q);
      n.setComponent(x, N[o + x] * (1 - u - v) + N[o + 3 + x] * u + N[o + 6 + x] * v);
    }
    n.normalize();
    if (p.y < 0.04 && n.y < -0.7) continue;
    const cx = n3(p.x * 6, p.y * 6, p.z * 6) - 0.5,
      cy = n3(p.x * 6 + 9, p.y * 6, p.z * 6) - 0.5,
      cz = n3(p.x * 6, p.y * 6 + 9, p.z * 6) - 0.5;
    d.copy(n)
      .multiplyScalar(0.8)
      .add(w.set(cx * 1.5, 0.55 + cy * 1.2, cz * 1.5))
      .normalize();
    const L = r.f(0.09, 0.19) * (0.75 + 0.5 * n3(p.x * 3, p.y * 3, p.z * 3 + 4)),
      wd = r.f(0.006, 0.011);
    const sd_ = w.crossVectors(d, n).normalize().clone(),
      tip = p
        .clone()
        .addScaledVector(d, L * 0.55)
        .addScaledVector(n, L * 0.25),
      end = p
        .clone()
        .addScaledVector(d, L)
        .add(new THREE.Vector3(0, -L * 0.32, 0));
    const sh = 1 + 0.4 * r(),
      cc = mixc('#c4a67c', n3(p.x * 2.2, p.y * 2.2, p.z * 2.2 + 7) > 0.5 ? '#80634a' : '#a58259', r()),
      root = cc.map(v => v * 0.85) as P3,
      md = cc.map(v => cl(v * sh)) as P3,
      tp = mixc(cc, '#e6d6b2', r() * 0.85);
    const A0 = p.clone().addScaledVector(sd_, wd),
      A1 = p.clone().addScaledVector(sd_, -wd),
      B0 = tip.clone().addScaledVector(sd_, wd * 0.7),
      B1 = tip.clone().addScaledVector(sd_, -wd * 0.7);
    const sn = n.clone().multiplyScalar(0.75).addScaledVector(d, 0.1).normalize();
    for (const [X, Y, Z, x, y, z] of [
      [A0, A1, B0, root, root, md],
      [A1, B1, B0, root, md, md],
      [B0, B1, end, md, md, tp]
    ] as any) {
      pos.push(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z);
      col.push(...x, ...y, ...z);
      for (let q = 0; q < 3; q++) nor.push(sn.x, sn.y, sn.z);
    }
  }
  const fg = geo(pos, undefined, undefined, col);
  fg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  put(g, fg, M({ c: '#ffffff', r: 0.62, va: 0.1, d: 0 }));
  // tkanice nahoře
  const lace = M({ c: '#4a3c2a', r: 0.9, d: 0.3, b: 3, bs: 60, ba: 0.3 });
  put(
    g,
    sweep(
      cr(
        [
          [-0.8, 1.0, 0.1],
          [-0.4, 1.13, 0.06],
          [0, 1.13, 0.05],
          [0.4, 1.13, 0.04],
          [0.8, 1.0, 0.06]
        ],
        30
      ),
      rect(0.09, 0.02),
      { up: [0, 1, 0] }
    ),
    lace
  );
  for (const s of [-1, 1])
    put(
      g,
      sweep(
        cr(
          [
            [0, 1.14, 0.05],
            [s * 0.16, 1.22, 0.12],
            [s * 0.32, 1.18, 0.2],
            [s * 0.2, 1.13, 0.16],
            [0, 1.15, 0.06]
          ],
          26
        ),
        rect(0.075, 0.018),
        { up: [0, 1, 0] }
      ),
      lace
    );
  for (const s of [-1, 1])
    put(
      g,
      sweep(
        cr(
          [
            [0, 1.15, 0.06],
            [s * 0.1, 1.15, 0.25],
            [s * 0.2, 1.1, 0.42],
            [s * 0.24, 1.0, 0.56]
          ],
          18
        ),
        rect(0.075, 0.018),
        { up: [0, 1, 0.3] }
      ),
      lace
    );
  put(g, sph(0.06), lace, [0, 1.16, 0.06], [0, 0, 0], [1.2, 0.7, 1]);
  // hvězdička
  const s = sub(g, [0, 0.44, 1.3], [-0.1, 0, 0], 1.5),
    sp = (R: number, q: number) => {
      const a: number[][] = [];
      for (let i = 0; i < 10; i++) {
        const t = PI / 2 + (i * PI) / 5,
          k = i % 2 ? R * q : R;
        a.push([Math.cos(t) * k, Math.sin(t) * k]);
      }
      return pshape(a);
    };
  put(
    s,
    puff(sp(0.2, 0.42), d => Math.min(0.05, 0.02 + d * 0.55), 0.05, 70),
    mod(brass, { d: 0.3 })
  );
  put(
    s,
    puff(sp(0.155, 0.42), d => 0.045 + Math.min(0.03, d * 0.5), 0.08, 70),
    M({ c: '#a51d16', r: 0.2, coat: 1, coatR: 0.06, d: 0.25, va: 0.2 })
  );
  return { g, v: { az: 24, el: 17 } };
};

I.dozimetr = () => {
  const g = grp(),
    W = 1.62,
    H = 0.62,
    D = 1.05,
    ol = pmet('#5a6145', { w: 0.55, ru: 0.12, d: 0.55 });
  put(g, rbox(W, H, D, 0.07, 4), ol, [0, H / 2, 0]);
  put(g, rbox(W + 0.03, 0.05, D + 0.03, 0.02), ol, [0, H - 0.04, 0]);
  put(g, rbox(W - 0.1, 0.04, D - 0.1, 0.015), bake('#2b2d2a', { r: 0.5 }), [0, H + 0.015, 0]);
  // stupnice
  const dial = cnv(900, 700, (c, w, h) => {
    c.fillStyle = '#e9e2c6';
    c.fillRect(0, 0, w, h);
    const X = w / 2,
      Y = h * 0.93,
      R = h * 0.66;
    c.strokeStyle = '#1a1712';
    for (let i = 0; i <= 50; i++) {
      const a = -PI / 2 + (i / 50 - 0.5) * 1.5,
        l = i % 10 === 0 ? 74 : i % 5 === 0 ? 50 : 30;
      c.lineWidth = i % 10 === 0 ? 11 : 6;
      c.beginPath();
      c.moveTo(X + Math.cos(a) * R, Y + Math.sin(a) * R);
      c.lineTo(X + Math.cos(a) * (R + l), Y + Math.sin(a) * (R + l));
      c.stroke();
      if (i % 10 === 0) txt(c, String(i / 10), X + Math.cos(a) * (R + 118), Y + Math.sin(a) * (R + 118), 74, '#1a1712', { f: F.o, w: 600 });
    }
    c.lineWidth = 9;
    c.beginPath();
    c.arc(X, Y, R, -PI / 2 - 0.75, -PI / 2 + 0.75);
    c.stroke();
    c.strokeStyle = '#a82a1e';
    c.lineWidth = 26;
    c.beginPath();
    c.arc(X, Y, R - 24, -PI / 2 + 0.3, -PI / 2 + 0.75);
    c.stroke();
    txt(c, 'мР/ч', X, Y - R * 0.42, 84, '#1a1712', { f: F.o, w: 500 });
    age(c, w, h, 3, { st: 3, scr: 0, fade: 0.4, edge: 0.9 });
  });
  const gx = -0.36,
    gz = -0.05,
    gy = H + 0.035;
  put(g, rbox(0.72, 0.09, 0.62, 0.05), bake('#191815'), [gx, gy + 0.03, gz]);
  put(
    g,
    surf((u, v) => [(u - 0.5) * 0.6, 0, (0.5 - v) * 0.47], 2, 2),
    M({ c: '#fff', tex: dial, tm: 1, r: 0.7, d: 0.15 }),
    [gx, gy + 0.078, gz - 0.02]
  );
  put(
    g,
    ext('M -.008 0 L .008 0 L .003 .36 L -.003 .36 Z', 0.006, 0.001),
    M({ c: '#a3170f', r: 0.5 }),
    [gx, gy + 0.09, gz + 0.19],
    [-PI / 2, 0, -0.42]
  );
  put(g, rbox(0.64, 0.012, 0.51, 0.005), glass('#f2f5f0', { r: 0.02 }), [gx, gy + 0.105, gz - 0.02]);
  put(g, cyl(0.05, 0.04, 0.012), bake('#191815'), [gx, gy + 0.1, gz + 0.235]);
  // přepínač a knoflíky
  const kx = 0.36,
    kz = 0.1;
  put(g, cyl(0.27, 0.02, 0.005), alu, [kx, gy, kz]);
  const sc = cnv(600, 600, (c, w, h) => {
    c.fillStyle = '#23231f';
    c.fillRect(0, 0, w, h);
    const T = ['0', '5', '50', '500', '×1', '×.1', 'К'];
    T.forEach((t, i) => {
      const a = -PI / 2 + (i - 3) * 0.62;
      txt(c, t, w / 2 + Math.cos(a) * 236, h / 2 + Math.sin(a) * 236, 74, '#e8dfc0', { f: F.o, w: 600 });
    });
  });
  put(
    g,
    surf((u, v) => [(u - 0.5) * 0.86, 0, (0.5 - v) * 0.86], 1, 1),
    M({ c: '#fff', tex: sc, tm: 1, r: 0.5, d: 0.3 }),
    [kx, gy + 0.001, kz - 0.02]
  );
  const kn = shp('M 0 .2 C .1 .19 .19 .1 .2 0 C .2 -.1 .12 -.19 0 -.2 C -.12 -.19 -.2 -.1 -.2 0 C -.19 .1 -.1 .19 0 .2 Z');
  put(g, ext(kn, 0.1, 0.03), bake('#151412', { w: 0.4 }), [kx, gy + 0.05, kz], [-PI / 2, 0, 0]);
  put(g, rbox(0.11, 0.12, 0.38, 0.04), bake('#151412', { w: 0.45 }), [kx, gy + 0.14, kz], [0, 0.5, 0]);
  put(g, rbox(0.018, 0.01, 0.16, 0.003), M({ c: '#e8e0c8', r: 0.6 }), [kx - 0.055, gy + 0.2, kz - 0.1], [0, 0.5, 0]);
  for (const [x, z, r, c] of [
    [0.68, -0.34, 0.075, '#151412'],
    [0.68, 0.36, 0.07, '#151412'],
    [0.08, 0.4, 0.055, '#8e2118']
  ] as const) {
    put(
      g,
      warp(
        cyl(r, 0.11, 0.02, { seg: 40 }),
        (a, b, c) => {
          const t = Math.atan2(a, c),
            k = b < 0.03 ? 1 + 0.05 * Math.sign(Math.sin(t * 12)) : 1;
          return [a * k, b, c * k];
        },
        25
      ),
      bake(c),
      [x, gy + 0.05, z]
    );
  }
  put(g, cyl(0.06, 0.05, 0.01), brass, [0.09, gy + 0.02, -0.4]);
  put(g, cyl(0.035, 0.03, 0.01), M({ c: '#d23a22', r: 0.15, coat: 1, coatR: 0.05, e: '#ff3a1a', ei: 0.25 }), [0.09, gy + 0.06, -0.4]);
  const pl = cnv(700, 200, (c, w, h) => {
    c.fillStyle = '#23231f';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#cbbf98';
    c.lineWidth = 8;
    c.strokeRect(12, 12, w - 24, h - 24);
    txt(c, 'ДП-7  ДОЗИМЕТР', w / 2, h / 2, 92, '#e8dfc0', { f: F.o, w: 600, max: w - 70 });
    age(c, w, h, 4, { st: 2, scr: 12, fade: 0.2 });
  });
  put(
    g,
    surf((u, v) => [(u - 0.5) * 0.74, v * 0.2, 0], 1, 1),
    M({ c: '#fff', tex: pl, tm: 0, r: 0.5, d: 0.3 }),
    [0, 0.2, D / 2 + 0.004]
  );
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1])
    for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) put(g, cyl(0.035, 0.02, 0.008), steel, [x, gy + 0.005, z]);
  for (const s of [-1, 1]) put(g, rbox(0.12, 0.16, 0.03, 0.012), steel, [s * 0.55, 0.47, D / 2 + 0.012]);
  // popruh
  const le = leather('#5b3a20', { d: 0.6 });
  put(
    g,
    sweep(
      cr(
        [
          [-W / 2 - 0.02, 0.45, -0.1],
          [-W / 2 - 0.2, 0.75, -0.2],
          [-0.75, 1.12, -0.45],
          [0, 1.22, -0.62],
          [0.7, 1.08, -0.5],
          [W / 2 + 0.16, 0.75, -0.2],
          [W / 2 + 0.02, 0.45, -0.1]
        ],
        60
      ),
      rect(0.13, 0.025),
      { up: [0, 0, 1] }
    ),
    le
  );
  for (const s of [-1, 1]) put(g, rbox(0.03, 0.14, 0.2, 0.01), steel, [s * (W / 2 + 0.015), 0.42, -0.1]);
  // sonda s kabelem
  const pr = sub(g, [-0.1, 0.12, 0.98], [0, 0.12, PI / 2]);
  put(
    pr,
    lathe(
      [
        [0, -0.95],
        [0.06, -0.95, 0.02],
        [0.075, -0.8],
        [0.075, -0.35, 0.01],
        [0.095, -0.33, 0.01],
        [0.095, 0.3, 0.01],
        [0.12, 0.32, 0.01],
        [0.12, 0.46, 0.01],
        [0.1, 0.48],
        [0.1, 0.82, 0.02],
        [0.07, 0.86, 0.02],
        [0, 0.86]
      ],
      { seg: 50 }
    ),
    mod(alu, { c: '#a9aba6', ru: 0.06, d: 0.5 })
  );
  put(pr, cyl(0.1, 0.5, 0.01), pmet('#5a6145', { w: 0.6 }), [0, -0.02, 0], [0, 0, 0], [1.02, 1, 1.02]);
  put(pr, cyl(0.085, 0.4, 0.02), rubber('#1d1c1a', { b: 14, bs: 14, ba: 0.3 }), [0, -0.6, 0]);
  put(
    g,
    sweep(
      cr(
        [
          [0.85, 0.12, 0.92],
          [1.1, 0.1, 0.86],
          [1.22, 0.07, 0.5],
          [1.12, 0.1, 0.15],
          [0.95, 0.2, 0.12],
          [0.8, 0.24, 0.12]
        ],
        60
      ),
      0.035,
      { rs: 12 }
    ),
    rubber('#1b1a18', { b: 10, bs: 9, ba: 0.1 })
  );
  return { g, v: { az: 24, el: 35 } };
};

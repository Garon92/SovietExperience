// Elektrické a strojní díly, stavební kusy a pár cenností.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, steel, iron, brass, copper, alu, chrome, paint as pmet, wood, leather, cloth, rubber, bake, plast, label } from './mats';
import {
  grp,
  put,
  sub,
  ext,
  sweep,
  rbox,
  surf,
  sdf,
  puff,
  round,
  puv,
  sd,
  cyl,
  sph,
  tor,
  cr,
  rect,
  fil,
  paint,
  cnv,
  txt,
  arcTxt,
  age,
  blot,
  fb,
  mix,
  ss,
  cl,
  mixc,
  rng,
  F,
  TAU,
  PI,
  type P3,
  type P2
} from './kit';
import { lay } from './i04_zbrane';
import { pl } from './i05_pristroje';
import { bod, rot, tah, kv, kvh, raw, dira } from './i14_zbrane2';
import { RUKA, ram } from './i15_nastroje';

/** Rotační díl osou podél x. */
const osa = (g: THREE.Object3D, s: string, m: any, p: P3 = [0, 0, 0], seg = 48, o: any = {}) => put(g, rot(s, seg, o), m, p, [0, 0, -PI / 2]);
/** Šroub: šestihranná hlava s podložkou, osa podél y. */
const sroub = (g: THREE.Object3D, p: P3, r: number, m: any, rr: P3 = [0, 0, 0]) => {
  const q = sub(g, p, rr);
  put(q, cyl(r * 1.35, r * 0.3, r * 0.1, { seg: 22 }), m, [0, r * 0.15, 0]);
  put(q, cyl(r, r * 0.75, r * 0.16, { seg: 6 }), m, [0, r * 0.65, 0], [0, 0.4, 0]);
};

I.civka = () => {
  const g = grp(),
    a = sub(g, [0, 0.93, 0]),
    tx = bake('#7a4520', { b: 3, bs: 46, ba: 0.14, w: 0.45, wc: '#b98a58', d: 0.5 }),
    me = mod(copper, { c: '#c8703a', r: 0.24, d: 0.55 });
  // čela, jádro z plechů
  for (const s of [-1, 1]) {
    osa(a, '.24 -.06, .9 -.06 .02, .93 -.03 .01, .93 .03 .01, .9 .06 .02, .24 .06', tx, [s * 0.74, 0, 0], 72);
    for (let i = 0; i < 4; i++)
      put(
        a,
        cyl(0.045, 0.13, 0.01, { seg: 16 }),
        i % 2 ? brass : dira,
        [s * 0.74, Math.cos(i * 1.57 + 0.5) * 0.76, Math.sin(i * 1.57 + 0.5) * 0.76],
        [0, 0, PI / 2]
      );
  }
  put(a, rbox(2.2, 0.46, 0.46, 0.012), mod(iron, { c: '#6d6e6f', b: 14, bs: 34, ba: 0.4, ru: 0.24 }));
  // vinutí závit vedle závitu, poslední vrstva nedovinutá
  let p = '.3 -.68';
  for (let i = 0; i < 27; i++) {
    const x = -0.655 + i * 0.05,
      R = i < 19 ? 0.66 : 0.605;
    p += `, ${R - 0.02} ${x - 0.024}, ${R + 0.006} ${x - 0.012}, ${R + 0.006} ${x + 0.012}, ${R - 0.02} ${x + 0.024}`;
  }
  osa(a, p + ', .3 .68', me, [0, 0, 0], 66);
  // papírový štítek a vývody v barevných trubičkách
  const T = cnv(1000, 560, (c, w, h) => {
    c.fillStyle = '#ddd2b2';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8c2a1c';
    c.lineWidth = 20;
    c.strokeRect(24, 24, w - 48, h - 48);
    txt(c, 'L-2', w / 2, h * 0.32, 230, '#8c2a1c', { f: F.r });
    txt(c, '2400 витков', w / 2, h * 0.68, 130, '#2b2620', { f: F.n, w: 700 });
    age(c, w, h, 5, { st: 2, scr: 10, fade: 0.4, edge: 0.4 });
  });
  put(
    a,
    surf(
      (u, v) => {
        const f = 0.62 - v * 0.62 + 0.18;
        return [mix(-0.5, 0.26, u), Math.sin(f) * 0.685, Math.cos(f) * 0.685];
      },
      4,
      16,
      { uv: (u, v) => [u, 1 - v] }
    ),
    label(T, { b: 0 })
  );
  for (const [x, z, c, q] of [
    [0.55, 0.3, '#b3301e', 1],
    [-0.55, 0.24, '#d3a11c', -1]
  ] as const) {
    put(
      a,
      tah(`${x} .5 ${z}, ${x + q * 0.06} .82 ${z + 0.2}, ${x + q * 0.3} 1.04 ${z + 0.26}, ${x + q * 0.62} .98 ${z + 0.3}`, 0.05, { rs: 12 }),
      M({ c, r: 0.5, b: 3, bs: 90, ba: 0.2 })
    );
    put(a, tah(`${x + q * 0.6} .985 ${z + 0.3}, ${x + q * 0.82} .9 ${z + 0.34}, ${x + q * 0.9} .74 ${z + 0.4}`, 0.026, { rs: 9, cap: 'round' }), me);
  }
  return { g, v: { az: 32, el: 24 } };
};

I.lozisko = () => {
  const g = grp(),
    a = sub(g, [0, 0.98, 0], [1.02, 0, -0.3], 1, 'YXZ'),
    ch = mod(chrome, { c: '#c3c8cc', r: 0.14, d: 0.6, sc: 0.5 });
  put(a, rot('.8 -.28, 1 -.28 .05, 1 .28 .05, .8 .28 .02, .8 .16 .01, .85 0 .12, .8 -.16 .01, .8 -.28', 110), ch);
  put(a, rot('.34 -.28 .04, .55 -.28 .02, .55 -.16 .01, .5 0 .12, .55 .16 .01, .55 .28 .02, .34 .28 .04, .34 -.28', 84), ch);
  // kuličky v mosazné kleci s mazivem
  for (let i = 0; i < 9; i++) {
    const f = (i * TAU) / 9;
    put(a, sph(0.165, 34), mod(chrome, { c: '#e2e6e8', r: 0.07, d: 0.2 }), [Math.cos(f) * 0.675, 0, Math.sin(f) * 0.675]);
    put(sub(a, [0, 0, 0], [0, f + PI / 9, 0]), cyl(0.028, 0.18, 0.012, { seg: 14 }), brass, [0.675, 0, 0]);
  }
  put(a, rot('.6 -.05, .75 -.05 .01, .75 .05 .01, .6 .05 .01, .6 -.05', 90), mod(brass, { d: 0.7 }));
  put(a, rot('.54 -.12, .81 -.12', 60), M({ c: '#2b2118', r: 0.25, coat: 0.6 }));
  const T = cnv(1024, 1024, (c, w) => {
    arcTxt(c, '6308 · ГПЗ-4 · 1979', w / 2, w / 2, w * 0.445, 62, '#2a2d30', { f: F.o, w: 600, a: 0.3, sp: 10 });
  });
  put(a, pl(0, 0, 2, 2), label(T, { m: 0.6, b: 0, r: 0.5 }), [0, 0.2825, 0], [-PI / 2, 0, 0]);
  return { g, v: { az: 24, el: 24 } };
};

I.kabel = () => {
  const g = grp(),
    ru = rubber('#2f2f2e', { r: 0.42, sh: 0.18, shc: '#9aa4b0', w: 0.3, wc: '#7a776e', d: 0.3 });
  // volně stočené závity ve třech vrstvách
  bod('.0 .1 .0, .2 .1 1, -.2 .1 2, .1 .28 3, -.12 .29 4, .02 .46 5, .23 .3 6').forEach(([o, y, k]) =>
    put(
      g,
      sweep(
        Array.from({ length: 80 }, (_, i) => {
          const t = (i / 80) * TAU,
            R = 0.86 + o + 0.035 * Math.sin(t * 2 + k * 2);
          return [Math.cos(t) * R * 1.05, y + 0.035 * Math.sin(t * 3 + k), Math.sin(t) * R * 0.98] as P3;
        }),
        0.098,
        { closed: true, rs: 14 }
      ),
      ru
    )
  );
  // stažené tkanicí
  for (const f of [0.35, 2.5, 4.3])
    for (const o of [0, 0.07])
      put(
        g,
        tah(
          Array.from({ length: 16 }, (_, i) => {
            const t = (i / 16) * TAU,
              R = 0.88 + Math.cos(t) * 0.34;
            return [Math.cos(f + o) * R * 1.04, 0.28 + Math.sin(t) * 0.31, Math.sin(f + o) * R * 0.98] as P3;
          }),
          rect(0.022, 0.075, 0.3),
          { closed: true, up: [-Math.sin(f), 0, Math.cos(f)] },
          48
        ),
        cloth('#c9bfa2', { b: 3, bs: 90, ba: 0.25 })
      );
  // odizolovaný konec se třemi žílami
  put(g, tah('-.4 .5 .84, .1 .54 .98, .62 .44 .98, 1.06 .26 .86, 1.36 .16 .62', 0.1, { rs: 16 }, 60), ru);
  const e = sub(g, [1.36, 0.16, 0.62], [0, 0.72, -0.2]);
  for (const [y, z, c, d] of [
    [0.045, 0, '#c0341f', 0.16],
    [-0.03, 0.045, '#2d5c9c', -0.02],
    [-0.03, -0.045, '#d9c62c', -0.2]
  ] as const) {
    put(
      e,
      tah(`-.04 ${y} ${z}, .14 ${y * 1.4} ${z * 1.6}, .3 ${y * 2 + 0.05} ${z * 1.6 - d * 0.5}, .44 ${y * 2.6 + 0.12} ${z * 1.6 - d}`, 0.042, {
        rs: 12
      }),
      plast(c)
    );
    put(e, tah(`.43 ${y * 2.56 + 0.115} ${z * 1.6 - d * 0.97}, .6 ${y * 3 + 0.2} ${z * 1.6 - d * 1.5}`, 0.026, { rs: 9, cap: 'round' }, 6), copper);
  }
  return { g, v: { az: 4, el: 42, rim: 2.2, edge: 0.3, fil: 1.8, env: 1.25 } };
};

I.cip = () => {
  const g = grp(),
    zl = M({ c: '#f6c652', m: 0.85, r: 0.3, va: 0.15, d: 0.15, sc: 0.2 }),
    ke = M({ c: '#d8d2c6', r: 0.42, coat: 0.3, coatR: 0.2, va: 0.12, d: 0.3, b: 1, bs: 60, ba: 0.04 });
  // pěnová destička s promáčklými otvory
  put(
    g,
    rbox(2.3, 0.5, 1.6, 0.05, 8, {
      f: (x, y, z) => [
        x + 0.03 * (fb(x * 4, y * 4, z * 4, 2) - 0.5),
        y + 0.04 * (fb(x * 3 + 5, y, z * 3, 2) - 0.5),
        z + 0.03 * (fb(x * 4, y * 4 + 7, z * 4, 2) - 0.5)
      ]
    }),
    M({ c: '#c4687c', r: 1, va: 0.3, b: 13, bs: 34, ba: 0.5, sh: 0.15, shc: '#f0b8c2', d: 0.35 }),
    [0, 0.25, 0]
  );
  // keramické pouzdro ve třech vrstvách, zlaté víčko a nožičky
  const y = 0.8;
  put(g, rbox(1.86, 0.1, 0.72, 0.018), ke, [0, y, 0]);
  put(g, rbox(1.86, 0.08, 0.72, 0.018), mod(ke, { c: '#b9b2a6' }), [0, y + 0.08, 0]);
  put(g, rbox(1.86, 0.06, 0.72, 0.018), ke, [0, y + 0.14, 0]);
  put(g, rbox(0.66, 0.05, 0.52, 0.018), zl, [0, y + 0.185, 0]);
  put(g, rbox(0.54, 0.02, 0.4, 0.008), mod(zl, { c: '#ffd669', r: 0.38 }), [0, y + 0.213, 0]);
  for (let i = 0; i < 11; i++)
    for (const s of [-1, 1]) {
      const x = -0.78 + i * 0.156;
      put(g, kv(0.095, 0.26, 0.026), zl, [x, y - 0.03, s * 0.375]);
      put(g, kv(0.046, 0.34, 0.026), zl, [x, y - 0.24, s * 0.375]);
    }
  put(g, cyl(0.1, 0.02, 0, { seg: 24 }), dira, [-0.93, y + 0.163, 0]);
  put(g, cyl(0.034, 0.006, 0, { seg: 16 }), zl, [-0.76, y + 0.173, 0.24]);
  const T = cnv(1024, 360, (c, w, h) => {
    txt(c, 'КМ1813', w / 2, h * 0.32, 180, '#2a2622', { f: F.o, w: 700, max: 900 });
    txt(c, '84 12', w / 2, h * 0.76, 130, '#2a2622', { f: F.m });
  });
  for (const x of [-0.56, 0.62]) put(g, pl(0, 0, 0.5, 0.3), label(T, { r: 0.6, b: 0 }), [x, y + 0.1725, 0], [-PI / 2, 0, 0]);
  return { g, v: { az: 28, el: 34 } };
};

I.aku = () => {
  const g = grp(),
    ce = plast('#2a2a2c', { w: 0.35, wc: '#84817a', d: 0.55, sc: 0.6 }),
    vi = plast('#3a3a3d', { w: 0.35, wc: '#97948c', d: 0.55 }),
    ol = M({ c: '#8f9296', m: 0.8, r: 0.5, va: 0.4, d: 0.5, b: 1, bs: 24, ba: 0.15 }),
    W = 2.1,
    H = 1.2,
    D = 1.12;
  put(g, rbox(W, H, D, 0.05), ce, [0, H / 2, 0]);
  for (let i = 0; i < 13; i++) put(g, kvh(0.05, 0.98, 0.05), ce, [-0.96 + i * 0.16, 0.56, D / 2 + 0.01]);
  for (let i = 0; i < 6; i++) put(g, kvh(0.05, 0.98, 0.05), ce, [W / 2 + 0.01, 0.56, -0.42 + i * 0.168]);
  put(g, rbox(W + 0.08, 0.2, D + 0.08, 0.05), vi, [0, H + 0.02, 0]);
  put(g, rbox(W - 0.2, 0.09, 0.44, 0.03), vi, [0, H + 0.15, -0.16]);
  for (let i = 0; i < 6; i++) {
    put(g, rot('0 0, .12 0 .01, .12 .07 .02, .1 .08, .1 .1 .01, 0 .1', 26), plast('#d9a21e', { w: 0.2 }), [-0.75 + i * 0.3, H + 0.19, -0.16]);
    put(g, kv(0.13, 0.014, 0.028), dira, [-0.75 + i * 0.3, H + 0.295, -0.16], [0, 0.5 + i, 0]);
  }
  // olověné svorky, na plusu objímka s červeným kabelem
  for (const s of [-1, 1]) {
    put(g, rot('0 0, .17 0 .02, .17 .03 .01, .115 .05, .1 .26 .015, 0 .26', 30), ol, [s * 0.82, H + 0.12, 0.33]);
    put(g, rot('.17 .0, .21 .0 .01, .21 .045 .01, .17 .045', 30), plast(s < 0 ? '#c0341f' : '#2d5c9c'), [s * 0.82, H + 0.12, 0.33]);
  }
  const k = sub(g, [-0.82, H + 0.27, 0.33], [0, 0.2, 0]);
  put(k, rot('.1 -.06, .175 -.06 .02, .175 .06 .02, .1 .06', 34), mod(brass, { d: 0.7 }));
  put(k, rbox(0.2, 0.11, 0.12, 0.02), mod(brass, { d: 0.7 }), [-0.2, 0, 0.0]);
  put(k, cyl(0.036, 0.26, 0.01, { seg: 6 }), steel, [-0.24, 0, 0], [PI / 2, 0, 0]);
  put(
    g,
    tah(`-1.1 ${H + 0.27} .38, -1.3 ${H + 0.2} .5, -1.36 .9 .72, -1.3 .4 .86, -1.16 .1 .98, -.9 .08 1.16`, 0.075, { rs: 14 }, 50),
    rubber('#a02c1c', { w: 0.2, wc: '#d08a74' })
  );
  put(g, tah(`-.94 .08 1.13, -.74 .08 1.26`, 0.04, { rs: 10 }, 4), copper);
  // štítek
  const T = cnv(1200, 620, (c, w, h) => {
    c.fillStyle = '#d9cfae';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#a3271b';
    c.fillRect(0, 0, w, 130);
    txt(c, 'АККУМУЛЯТОР', w / 2, 68, 92, '#ecdcae', { f: F.r, max: w * 0.9 });
    txt(c, '6СТ-55', w * 0.42, 300, 250, '#24221e', { f: F.r, max: 860 });
    txt(c, '12 В   ГОСТ 959', w * 0.42, 500, 110, '#24221e', { f: F.o, w: 600 });
    c.fillStyle = '#a3271b';
    c.beginPath();
    for (const [x, y] of bod('70 -130, -50 24, 6 24, -40 150, 84 -20, 26 -20, 92 -130')) c.lineTo(w * 0.88 + x, 370 + y);
    c.fill();
    age(c, w, h, 15, { st: 3, scr: 30, fade: 0.4, edge: 0.45 });
  });
  put(g, rbox(1.34, 0.72, 0.03, 0.01), label(T, { b: 0 }), [0.14, 0.62, D / 2 + 0.045]);
  return { g, v: { az: 24, el: 28, rim: 1.5, fil: 1.4 } };
};

I.pneu = () => {
  const g = grp(),
    a = sub(g, [0, 1.06, 0], [1.2, 0, 0.0], 1, 'YXZ'),
    ru = rubber('#32322f', { r: 0.62, sh: 0.2, shc: '#9aa4ae', w: 0.45, wc: '#87837a', d: 0.55, dc: '#6b5a42', sc: 0.4 });
  put(
    a,
    rot(
      '.56 -.24 .04, .62 -.31 .05, .84 -.37 .12, .955 -.31 .06, .955 .31 .06, .84 .37 .12, .62 .31 .05, .56 .24 .04, .72 .1 .1, .72 -.1 .1, .56 -.24',
      96
    ),
    ru
  );
  for (const y of [0.34, 0.372]) put(a, tor(y > 0.35 ? 0.82 : 0.68, 0.012, 90, 6), ru, [0, y - 0.006, 0], [PI / 2, 0, 0]);
  // hluboký šípový vzorek a boční figury
  const B = kvh(0.15, 0.12, 0.36, 0.022),
    C = kvh(0.13, 0.13, 0.17, 0.022);
  for (let i = 0; i < 26; i++)
    for (const s of [-1, 1]) {
      const q = sub(a, [0, 0, 0], [0, ((i + (s > 0 ? 0.5 : 0)) * TAU) / 26, 0]);
      put(q, B, ru, [0.985, s * 0.15, 0], [PI / 2 + s * 0.5, 0, 0]);
      put(q, C, ru, [0.945, s * 0.335, 0.02], [PI / 2, 0, -s * 0.62]);
    }
  const T = cnv(1024, 1024, (c, w) => {
    arcTxt(c, 'ШИНА  6.95-16', w / 2, w / 2, w * 0.415, 84, '#8f8c82', { f: F.r, a: 0.15, sp: 6 });
    arcTxt(c, 'МОДЕЛЬ М-93 · 1981', w / 2, w / 2, w * 0.415, 66, '#8f8c82', { f: F.r, a: PI, sp: 6 });
  });
  put(a, pl(0, 0, 1.76, 1.76), label(T, { b: 0, r: 0.8 }), [0, 0.375, 0], [-PI / 2, 0, 0]);
  return { g, v: { az: -34, el: 18, rim: 2.2, edge: 0.3, fil: 1.9, env: 1.3 } };
};

I.motor = () => {
  const g = grp(),
    li = M({ c: '#4c5a5c', m: 0.35, r: 0.5, va: 0.35, b: 1, bs: 26, ba: 0.16, w: 0.55, wc: '#a5a8a4', d: 0.6, ru: 0.16, sc: 0.4 }),
    al = mod(alu, { c: '#a9adae', r: 0.42, d: 0.7, b: 1, bs: 30, ba: 0.14 }),
    ce = pmet('#1f2123', { w: 0.5, ru: 0.1 }),
    rz = raw({ c: '#7d6a5c', ru: 0.55, w: 0.3 }),
    dr = wood('#9c7446', '#5f4224', { ps: [0.9, 6, 6], bs: [24, 24, 24], w: 0.5, d: 0.7, r: 0.8, wc: '#cfa877' });
  // paleta
  for (let i = 0; i < 5; i++) put(g, kvh(2.6, 0.07, 0.29, 0.014), dr, [0, 0.33, -0.66 + i * 0.33], [0, 0.004 * (i % 3), 0], 1, { seed: i + 1 });
  for (const x of [-1.12, 0, 1.12]) put(g, kvh(1.62, 0.2, 0.2, 0.016), dr, [x, 0.195, 0], [0, PI / 2, 0], 1, { seed: 9 + x });
  for (const x of [-1.12, 0, 1.12]) put(g, kvh(1.62, 0.07, 0.24, 0.014), dr, [x, 0.06, 0], [0, PI / 2, 0], 1, { seed: 13 + x });
  // vana, blok se zátkami, hlava, víko ventilů
  const m = sub(g, [0.04, 0.36, 0]);
  put(m, ext('M -.72 .3 L .72 .3 L .72 .12 L .3 .0 L -.2 .0 L -.72 .14 Z', 0.62, 0.05), ce, [0, 0, 0]);
  put(m, rbox(1.52, 0.6, 0.7, 0.05), li, [0, 0.6, 0]);
  for (const x of [-0.5, 0, 0.5]) put(m, cyl(0.1, 0.03, 0.01, { seg: 28 }), brass, [x, 0.62, 0.352], [PI / 2, 0, 0]);
  for (const x of [-0.72, -0.25, 0.25, 0.72]) put(m, rbox(0.06, 0.56, 0.05, 0.014, 1), li, [x, 0.6, 0.36]);
  put(m, rbox(1.56, 0.2, 0.62, 0.03), al, [0, 1.0, 0]);
  put(m, rbox(1.46, 0.2, 0.42, 0.08, 4), pmet('#a3301c', { w: 0.45, ru: 0.06 }), [0, 1.19, 0]);
  for (const x of [-0.4, 0, 0.4]) put(m, rbox(0.3, 0.03, 0.34, 0.012, 1), pmet('#a3301c', { w: 0.6 }), [x, 1.295, 0]);
  put(m, rot('0 0, .11 0 .02, .11 .08 .02, .06 .1, .05 .14, 0 .14', 24), ce, [0.56, 1.28, 0]);
  // výfukové svody
  for (let i = 0; i < 4; i++) {
    const x = -0.54 + i * 0.36;
    put(m, rbox(0.2, 0.16, 0.05, 0.014, 1), rz, [x, 0.98, 0.335]);
    put(m, tah(`${x} .98 .34, ${x * 0.98} .97 .5, ${x * 0.9 + 0.04} .84 .56, ${x * 0.72 + 0.12} .66 .57`, 0.072, { rs: 14 }, 24), rz);
  }
  put(m, tah('-.44 .66 .57, .1 .62 .59, .56 .56 .57, .78 .36 .54, .86 .08 .52', 0.1, { rs: 18, cap: 'round' }, 40), rz);
  // řemenice, větrák a řemen
  const rem = (y: number, z: number, r: number, x: number, mt: any) =>
    osa(
      m,
      `.0 -.06, ${r} -.06 .01, ${r} -.03, ${r - 0.05} 0 .01, ${r} .03, ${r} .06 .01, ${r - 0.08} .07 .01, ${r - 0.09} .03, .08 .03, .07 .08 .01, 0 .08`,
      mt,
      [x, y, z],
      40
    );
  for (const [y, z, r] of bod('.32 0 .25, .86 -.02 .2, .84 .36 .13')) rem(y, z, r, -0.86, raw({ c: '#8c8f90', ru: 0.12 }));
  put(
    m,
    tah(
      '-.86 .32 .245, -.86 .5 .33, -.86 .84 .49, -.86 .97 .4, -.86 1.06 .0, -.86 .98 -.16, -.86 .84 -.21, -.86 .34 -.245, -.86 .12 -.16, -.86 .07 0, -.86 .14 .18',
      rect(0.03, 0.07, 0.3),
      { closed: true, up: [1, 0, 0] },
      90
    ),
    rubber('#262524')
  );
  for (let i = 0; i < 5; i++) {
    const q = sub(m, [-0.99, 0.86, -0.02], [(i * TAU) / 5 + 0.3, 0, 0]);
    put(
      q,
      surf((u, v) => [0.07 * (v - 0.5) * 2 * (0.5 + u * 0.5), 0.1 + u * 0.42, (v - 0.5) * (0.13 + 0.13 * u)], 6, 4, { th: 0.02 }),
      plast('#d8a62a', { d: 0.6 })
    );
  }
  osa(m, '0 -.05, .12 -.05 .01, .12 .05 .02, 0 .05', plast('#d8a62a'), [-0.99, 0.86, -0.02], 26);
  // alternátor, vzduchový filtr, rozdělovač s kabely
  osa(m, '0 -.2, .2 -.2 .03, .21 -.06 .01, .19 -.05, .19 .05, .21 .06 .01, .2 .2 .03, 0 .2', al, [-0.58, 0.84, 0.36], 36);
  put(
    m,
    rot('0 0, .4 0 .03, .43 .04 .02, .43 .18 .03, .4 .22 .03, .1 .25 .02, .06 .3 .02, 0 .3', 60),
    pmet('#24507a', { w: 0.55, ru: 0.1 }),
    [0.02, 1.38, -0.1]
  );
  put(
    m,
    tah('.3 1.48 .04, .56 1.48 .2, .78 1.46 .32', 1, { rs: 16, up: [0, 1, 0], s: () => [0.11, 0.075] }, 14),
    pmet('#24507a', { w: 0.55, ru: 0.1 })
  );
  put(m, rot('.1 1.0, .1 1.18, .14 1.2 .01, .15 1.32 .04, .1 1.36 .02, 0 1.36', 26), bake('#6a2a16'), [0.86, 0, -0.06]);
  for (let i = 0; i < 4; i++)
    put(
      m,
      tah(
        `.86 1.34 -.06, ${0.8 - i * 0.05} ${1.56 - i * 0.02} ${0.02 + i * 0.03}, ${0.66 - i * 0.26} ${1.44 - i * 0.02} .22, ${0.54 - i * 0.36} 1.12 .32`,
        0.024,
        { rs: 8 },
        30
      ),
      rubber('#1f1e1d')
    );
  // skříň setrvačníku
  osa(m, '.0 0, .5 0 .03, .5 .1 .03, .4 .16 .04, .3 .42 .04, .2 .44 .02, 0 .44', al, [0.74, 0.5, 0], 44);
  return { g, v: { az: -30, el: 24 } };
};

I.kolej = () => {
  const g = grp(),
    P =
      'M -.46 0 L .46 0 L .46 .08 C .24 .13 .09 .19 .075 .32 L .075 .68 C .085 .76 .14 .8 .25 .84 L .25 .99 Q .25 1.08 .16 1.08 L -.16 1.08 Q -.25 1.08 -.25 .99 L -.25 .84 C -.14 .8 -.085 .76 -.075 .68 L -.075 .32 C -.09 .19 -.24 .13 -.46 .08 Z',
    rz = M({
      c: '#7a4326',
      c2: '#43261a',
      pat: 1,
      ps: [3, 3, 3],
      pa: 0.7,
      r: 0.9,
      va: 0.45,
      b: 1,
      bs: 30,
      ba: 0.3,
      b2: 13,
      bs2: 18,
      ba2: 0.2,
      d: 0.5,
      w: 0.3,
      wc: '#9a8f86',
      wr: 0.4
    }),
    le = raw({ c: '#c9cccd', ru: 0.03, r: 0.16, ba: 0.05, sc: 0.8 }),
    a = sub(g, [0, 0, 0], [0, 0.62, 0]),
    L = 2.7;
  put(a, ext(P, L, 0.014), rz);
  // vyleštěná hlava a čerstvý řez
  put(a, ext('M -.17 1.083 L .17 1.083 L .17 1.06 L -.17 1.06 Z', L * 0.996, 0.004), le);
  put(a, ext(P, 0.02, 0.006), raw({ c: '#aeb1b2', ru: 0.12, b: 14, bs: 40, ba: 0.25 }), [0, 0.0, L / 2 + 0.006]);
  // spojka se šrouby na stojině
  const sp = sub(a, [0, 0, 0], [0, PI, 0]);
  put(sp, ext('M .08 .2 L .17 .2 L .2 .3 L .15 .5 L .2 .7 L .17 .78 L .08 .78 Z', 1.3, 0.014), rz, [0, 0, 0.0]);
  for (const z of [-0.45, 0, 0.45]) {
    sroub(sp, [0.155, 0.5, z], 0.125, raw({ c: '#8f8c88', ru: 0.26 }), [0, 0, -PI / 2]);
    put(sp, cyl(0.062, 0.22, 0.012, { seg: 18 }), raw({ c: '#a5a29c', ru: 0.2, b: 14, bs: 50, ba: 0.5 }), [0.33, 0.5, z], [0, 0, PI / 2]);
  }
  // vrut a matice vepředu
  const v = sub(g, [-0.66, 0.11, 1.12], [0, 0.35, 0]),
    sm = raw({ c: '#96928c', ru: 0.3 });
  osa(v, '0 0, .07 .06, .1 .14', sm, [0.62, 0, 0], 20);
  let z = '.07 0';
  for (let i = 0; i < 9; i++) z += `, .108 ${0.03 + i * 0.07} .006, .072 ${0.06 + i * 0.07} .006`;
  osa(v, z, sm, [0.02, 0, 0], 28);
  osa(v, '.075 -.3, .075 .04', sm, [0, 0, 0], 28);
  osa(v, '0 0, .13 0 .02, .2 .16 .02, .2 .2 .02, 0 .2', sm, [-0.48, 0, 0], 32);
  put(v, rbox(0.2, 0.17, 0.17, 0.02, 1), sm, [-0.56, 0, 0]);
  return { g, v: { az: 6, el: 26 } };
};

I.panel = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [-0.1, 0, 0]),
    W = 1.42,
    H = 2.2;
  // deska s oknem a otlučenými hranami, na líci drobný obklad
  const f = (x: number, y: number, z: number) => {
    const n = fb(x * 5, y * 5, z * 5, 3) - 0.5,
      k = 0.05 * ss(0.12, 0.3, fb(x * 2.2 + 9, y * 2.2, z * 2.2, 3) - 0.42),
      d = sd.box(x, y - H / 2, z, W, H / 2, 0.19, 0.025),
      o = sd.box(x - 0.08, y - 1.28, z, 0.62, 0.5, 0.6, 0.02);
    return Math.max(d + k * 1.6 + 0.022 * n, -(o - k * 0.8 + 0.02 * n));
  };
  const T = cnv(1536, 1200, (c, w, h) => {
    const r = rng(3),
      n = 34,
      m = 26,
      sx = w / n,
      sy = h / m;
    for (let j = 1; j < m - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        const x = (i / n - 0.5) * 2 * W,
          y = (1 - j / m) * H;
        if (Math.abs(x + 0.04 - 0.08) < 0.76 && Math.abs(y - 0.05 - 1.28) < 0.62) continue;
        if (fb(i * 0.21 + 3, j * 0.21, 1, 3) > 0.63 || r.ch(0.025)) continue;
        const q = r.f(-10, 10);
        c.fillStyle = r.ch(0.14) ? `rgb(${196 + q},${190 + q},${170 + q})` : `rgb(${96 + q},${140 + q},${158 + q})`;
        c.beginPath();
        c.roundRect(i * sx + 3, j * sy + 3, sx - 6, sy - 6, 5);
        c.fill();
      }
  });
  put(
    a,
    puv(sdf(f, [-W - 0.05, -0.05, -0.24, W + 0.05, H + 0.05, 0.24], 108), 0, 1, [-W, 0, W, H]),
    M({ c: '#a5a39b', r: 0.92, va: 0.3, b: 1, bs: 40, ba: 0.2, b2: 13, bs2: 22, ba2: 0.25, d: 0.55, w: 0.2, wc: '#c9c6bc', wm: 0, tex: T, tm: 0 })
  );
  // závěsná oka a výztuž
  const oc = raw({ c: '#7a726c', ru: 0.42 });
  for (const x of [-0.86, 0.86])
    put(
      a,
      tah(
        `${x - 0.17} ${H - 0.12} 0, ${x - 0.17} ${H + 0.08} 0, ${x - 0.1} ${H + 0.26} 0, ${x + 0.1} ${H + 0.26} 0, ${x + 0.17} ${H + 0.08} 0, ${x + 0.17} ${H - 0.12} 0`,
        0.046,
        { rs: 12 }
      ),
      oc
    );
  for (const y of [0.4, 1.0, 1.7]) put(a, tah(`${W - 0.1} ${y} .02, ${W + 0.1} ${y} .02, ${W + 0.2} ${y - 0.05} .05`, 0.03, { rs: 9 }, 12), oc);
  return { g, v: { az: 28, el: 16 } };
};

I.trafo = () => {
  const g = grp(),
    pm = pmet('#5f6f62', { w: 0.62, ru: 0.26, sc: 0.6, d: 0.65 }),
    po = M({ c: '#7a3518', r: 0.12, coat: 1, coatR: 0.04, va: 0.25, d: 0.35 }),
    bi = M({ c: '#dcd6c6', r: 0.18, coat: 0.9, coatR: 0.05, va: 0.15, d: 0.45 });
  // podvozek, nádoba, žebra chladiče
  for (const s of [-1, 1]) put(g, rbox(1.9, 0.14, 0.16, 0.02), pmet('#2c2f2e', { ru: 0.3 }), [0, 0.07, s * 0.36]);
  put(g, rbox(1.62, 1.18, 0.86, 0.05), pm, [0, 0.74, 0]);
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) put(g, kvh(0.055, 0.96, 0.26), pm, [-0.7 + i * 0.14, 0.74, s * 0.54]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(g, kvh(0.22, 0.96, 0.055), pm, [s * 0.9, 0.74, -0.3 + i * 0.15]);
  put(g, rbox(1.84, 0.07, 1.06, 0.02), pm, [0, 1.36, 0]);
  for (let i = 0; i < 9; i++) put(g, cyl(0.034, 0.06, 0, { seg: 6 }), steel, [-0.8 + i * 0.2, 1.42, 0.47]);
  // průchodky: tři hnědé vysokého napětí, čtyři bílé nízkého
  const zv = (n: number, r: number, h: number) => {
    let p = `0 0, ${r * 0.62} 0, ${r * 0.62} .04`;
    for (let i = 0; i < n; i++)
      p += `, ${r * (1 - i * 0.05)} ${0.05 + i * h} .012, ${r * (0.96 - i * 0.05)} ${0.05 + (i + 0.3) * h} .012, ${r * 0.52} ${0.05 + (i + 0.55) * h} .01`;
    const H = 0.05 + n * h;
    return { p: p + `, ${r * 0.5} ${H} .02, 0 ${H}`, H };
  };
  const vn = zv(5, 0.2, 0.125),
    nn = zv(2, 0.11, 0.1);
  for (const x of [-0.56, 0, 0.56]) {
    const q = sub(g, [x, 1.38, -0.12], [-0.1, 0, -x * 0.28]);
    put(q, rot('0 0, .17 0 .01, .17 .05 .01, 0 .05', 34), steel);
    put(q, rot(vn.p, 30, { k: 2 }), po, [0, 0.03, 0]);
    put(q, rot('0 0, .07 0 .01, .07 .05 .01, .035 .06, .035 .18 .01, 0 .18', 20), brass, [0, vn.H + 0.02, 0]);
  }
  for (let i = 0; i < 4; i++) {
    const q = sub(g, [-0.45 + i * 0.3, 1.38, 0.3], [0.14, 0, 0]);
    put(q, rot(nn.p, 22, { k: 2 }), bi);
    put(q, rot('0 0, .045 0, .045 .05 .01, .024 .06, .024 .13, 0 .13', 16), brass, [0, nn.H, 0]);
  }
  // konzervátor oleje
  osa(g, '0 -.62, .2 -.62 .05, .22 -.56 .02, .22 .56 .02, .2 .62 .05, 0 .62', pm, [0.02, 2.2, -0.5], 44);
  for (const x of [-0.42, 0.46]) put(g, tah(`${x} 1.38 -.46, ${x} 2.05 -.5`, 0.045, { rs: 10 }, 2), pm);
  put(g, cyl(0.1, 0.02, 0.004, { seg: 26 }), M({ c: '#d9c26a', r: 0.1, coat: 1, coatR: 0.03 }), [0.65, 2.2, -0.5], [0, 0, PI / 2]);
  // výstražný štítek, výpustný kohout
  const T = cnv(700, 640, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.lineJoin = 'round';
    c.fillStyle = '#e3b21c';
    c.strokeStyle = '#1f1d1a';
    c.lineWidth = 42;
    c.beginPath();
    c.moveTo(w / 2, 60);
    c.lineTo(w - 50, h - 50);
    c.lineTo(50, h - 50);
    c.closePath();
    c.stroke();
    c.fill();
    c.fillStyle = '#1f1d1a';
    c.beginPath();
    for (const [x, y] of bod('40 -170, -80 40, -6 40, -50 210, 96 -16, 16 -16, 76 -170')) c.lineTo(w / 2 + x, h * 0.6 + y);
    c.fill();
    age(c, w, h, 4, { st: 0, scr: 30, fade: 0.2, edge: 0, holes: 6, spots: 10 });
  });
  put(g, rbox(0.62, 0.56, 0.02, 0.006), pmet('#cfc7ae', { ru: 0.1, w: 0.4 }), [-0.34, 0.86, 0.685]);
  put(g, pl(-0.34, 0.86, 0.56, 0.51, 0.697), label(T, { b: 0 }));
  put(g, cyl(0.05, 0.2, 0.012, { seg: 16 }), brass, [0.7, 0.24, 0.52], [PI / 2, 0, 0]);
  put(g, tor(0.075, 0.018, 24, 8), pmet('#a3271b'), [0.7, 0.24, 0.64]);
  return { g, v: { az: 28, el: 20 } };
};

I.turbina = () => {
  const g = grp(),
    a = sub(g, [0, 1.12, 0], [1.08, 0, 0.0], 1, 'YXZ'),
    st = raw({ c: '#aab0b4', ru: 0.08, r: 0.24, w: 0.4, ba: 0.06 }),
    lo = mod(st, { c: '#c4c8ca', r: 0.2, ru: 0.05 }),
    N = 30;
  // disk s odlehčovacími otvory a nábojem
  put(
    a,
    rot(
      '0 -.16, .6 -.16 .02, .68 -.2 .03, .74 -.2 .02, .74 .2 .02, .68 .2 .03, .6 .12 .05, .36 .1 .05, .32 .22 .03, .2 .24 .02, .17 .22 .01, .17 -.1, 0 -.1',
      96
    ),
    mod(st, { c: '#8d9296', ru: 0.12 })
  );
  for (let i = 0; i < 8; i++) put(sub(a, [0, 0, 0], [0, (i * TAU) / 8, 0]), cyl(0.065, 0.02, 0, { seg: 22 }), dira, [0.49, 0.118, 0], [0, 0, 0.06]);
  for (let i = 0; i < 6; i++) sroub(sub(a, [0, 0, 0], [0, (i * TAU) / 6 + 0.2, 0]), [0.26, 0.225, 0], 0.032, steel);
  // zkroucené lopatky
  const L = surf(
    (u, v) => {
      const r = mix(0.72, 1.14, u),
        tw = mix(0.35, 1.0, u),
        c = (v - 0.5) * 0.42,
        k = 0.075 * (1 - (2 * v - 1) ** 2);
      return [r, c * Math.cos(tw) - k * Math.sin(tw), c * Math.sin(tw) + k * Math.cos(tw)];
    },
    8,
    8,
    { th: 0.022 }
  );
  for (let i = 0; i < N; i++) put(a, L, lo, [0, 0, 0], [0, (i * TAU) / N, 0], 1, { seed: i % 5 });
  // hřídel
  put(a, rot('0 .1, .165 .1, .165 .42 .02, .13 .44 .01, .13 .62 .02, 0 .62', 36), mod(st, { c: '#74797d', ru: 0.1 }));
  return { g, v: { az: 26, el: 20 } };
};

I.uran = () => {
  const g = grp(),
    ol = M({ c: '#5d6266', m: 0.7, r: 0.5, va: 0.35, b: 1, bs: 22, ba: 0.16, w: 0.5, wc: '#a9adae', d: 0.6, sc: 0.6 }),
    zl = pmet('#d3a21c', { w: 0.45, ru: 0, wc: '#7d7f80', sc: 0.8, d: 0.6 }),
    sv = (c: string, i: number, m = 0) => M({ c: m ? '#a9bcb8' : '#0a1a18', m, r: 0.3, e: c, ei: i, d: 0, va: 0 });
  // olověný kontejner se silnou stěnou a žlutým pásem
  put(
    g,
    rot('0 0, .92 0 .05, .96 .08 .03, .96 .2 .03, .9 .24 .02, .9 1.0 .02, .96 1.04 .03, .96 1.22 .04, .62 1.24 .03, .6 1.2 .01, .6 .7, 0 .7', 90),
    ol
  );
  put(g, rot('.905 .42, .925 .43 .008, .925 .84 .008, .905 .85', 90), zl);
  for (let i = 0; i < 8; i++) sroub(sub(g, [0, 0, 0], [0, (i * TAU) / 8 + 0.4, 0]), [0.79, 1.235, 0], 0.062, steel);
  // výstražný trojlist na pásu
  const T = cnv(1024, 512, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.fillStyle = '#1f1d1a';
    c.beginPath();
    c.arc(0, 0, 40, 0, TAU);
    c.fill();
    for (let i = 0; i < 3; i++) {
      const f = PI / 6 + (i * TAU) / 3;
      c.beginPath();
      c.arc(0, 0, 200, f - PI / 6, f + PI / 6);
      c.arc(0, 0, 66, f + PI / 6, f - PI / 6, true);
      c.fill();
    }
  });
  put(g, rot('.93 .42, .93 .85', 40, { a0: -0.24, arc: 0.94 }), label(T, { b: 0 }));
  // madla
  for (const s of [-1, 1])
    put(
      sub(g, [0, 0, 0], [0, s > 0 ? -0.15 : PI - 0.15, 0]),
      tah('.88 .72 -.2, 1.1 .74 -.2, 1.18 .74 -.12, 1.18 .74 .12, 1.1 .74 .2, .88 .72 .2', 0.045, { rs: 12 }),
      raw({ ru: 0.16 })
    );
  // povytažený palivový článek: svazek proutků v mřížkách
  const b = sub(g, [0, 0.72, 0], [0, 0.3, 0]),
    pr: [number, number][] = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4) pr.push([i * 0.165, j * 0.165]);
  for (const [x, z] of pr) {
    put(b, cyl(0.058, 1.3, 0, { seg: 12 }), sv('#22d8bb', 0.24, 0.7), [x, 0.66, z]);
    put(b, rot('0 0, .064 0, .064 .09 .02, .03 .12, 0 .12', 12, { k: 2 }), chrome, [x, 1.3, z]);
  }
  for (const y of [0.62, 1.12]) {
    put(b, ram(0.86, 0.86, y, 0.03, 0.12), steel);
    for (let i = -2; i <= 2; i++) {
      put(b, kv(0.84, 0.07, 0.02), steel, [0, y, i * 0.165 + 0.082]);
      put(b, kv(0.02, 0.07, 0.84), steel, [i * 0.165 + 0.082, y, 0]);
    }
  }
  put(b, tah('-.2 1.4 0, -.2 1.6 0, -.1 1.7 0, .1 1.7 0, .2 1.6 0, .2 1.4 0', 0.036, { rs: 10 }), steel);
  put(g, rot('0 .74, .59 .74', 40), sv('#1fd8c0', 1.1));
  return { g, v: { az: 20, el: 27, pt: { p: [0, 1.5, 0.5], c: '#35f5d8', i: 0.7 }, key: 0.88 } as any };
};

I.kytara = () => {
  const g = grp(),
    a = lay(g, 46, 0.3, 10, [0.86, 0, 0]),
    pr = bod('-1.16 0, -1.1 .38, -.88 .68, -.54 .8, -.2 .7, .04 .54, .26 .5, .5 .59, .72 .54, .86 .34, .9 0').map(([x, y]) => [x, y] as P2),
    ob = cr(
      [
        ...pr,
        ...pr
          .slice(1, -1)
          .reverse()
          .map(([x, y]) => [x, -y] as P2)
      ].map(([x, y]) => [x, y, 0] as P3),
      96,
      true
    ),
    d = 'M ' + ob.map(p => `${p.x.toFixed(4)} ${p.y.toFixed(4)}`).join(' L ') + ' Z',
    bo = wood('#5e2410', '#2c0f06', { ps: [0.9, 5, 5], coat: 0.6, coatR: 0.08, r: 0.3, w: 0.35, wc: '#a86a3c' }),
    tm = wood('#33190e', '#1a0b06', { ps: [1, 8, 8], coat: 0.25, r: 0.4, w: 0.35, wc: '#7d5234' });
  // luby a vrchní deska s lazurovaným okrajem
  put(a, ext(d, 0.44, 0.02, { cs: 1 }), bo);
  const T = cnv(1400, 1088, (c, w, h) => {
    const X = (x: number) => ((x + 1.16) / 2.06) * w,
      Y = (y: number) => (0.5 - y / 1.6) * h,
      q = c.createRadialGradient(X(-0.4), h / 2, 90, X(-0.3), h / 2, 640);
    q.addColorStop(0, '#e9a23c');
    q.addColorStop(0.45, '#d9832a');
    q.addColorStop(0.72, '#8e3414');
    q.addColorStop(1, '#2c0c06');
    c.fillStyle = q;
    c.fillRect(0, 0, w, h);
    const r = rng(4);
    for (let i = 0; i < 190; i++) {
      c.strokeStyle = `rgba(70,30,10,${r.f(0.05, 0.2)})`;
      c.lineWidth = r.f(1, 4);
      const y = r() * h;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(w * 0.3, y + r.f(-9, 9), w * 0.6, y + r.f(-9, 9), w, y + r.f(-6, 6));
      c.stroke();
    }
    for (const [R, l, s] of [
      [166, 10, '#ecd9a6'],
      [150, 14, '#1c0d07'],
      [134, 8, '#c0392b'],
      [122, 8, '#ecd9a6']
    ] as const) {
      c.strokeStyle = s;
      c.lineWidth = l;
      c.beginPath();
      c.arc(X(0.16), h / 2, R, 0, TAU);
      c.stroke();
    }
    c.fillStyle = '#0d0705';
    c.beginPath();
    c.arc(X(0.16), h / 2, 118, 0, TAU);
    c.fill();
    c.strokeStyle = '#ecd9a6';
    c.lineWidth = 11;
    c.beginPath();
    ob.forEach((p, i) => (i ? c.lineTo(X(p.x * 0.975 - 0.003), Y(p.y * 0.965)) : c.moveTo(X(p.x * 0.975 - 0.003), Y(p.y * 0.965))));
    c.closePath();
    c.stroke();
    age(c, w, h, 8, { st: 0, scr: 0, fade: 0.15, edge: 0, spots: 20 });
  });
  put(
    a,
    ext(d, 0.036, 0.008, { cs: 1 }),
    M({ c: '#ffffff', tex: T, tm: 1, r: 0.3, coat: 0.65, coatR: 0.07, va: 0.12, d: 0.2, sc: 0.3 }),
    [0, 0, 0.232]
  );
  // krk, hmatník s pražci, kobylka
  put(a, ext('M .8 -.16 L 2.2 -.13 L 2.2 .13 L .8 .16 Z', 0.15, 0.04), bo, [0, 0, 0.19]);
  put(a, ext('M .36 -.19 L 2.2 -.145 L 2.2 .145 L .36 .19 Z', 0.05, 0.01), tm, [0, 0, 0.29]);
  for (let i = 0; i < 17; i++) {
    const x = 2.16 - 1.86 * (1 - Math.pow(0.5, i / 11));
    put(a, kv(0.016, 0.372 - 0.048 * (x - 0.4), 0.018), chrome, [x, 0, 0.321]);
    if ([3, 5, 7, 9].includes(i)) put(a, cyl(0.026, 0.006, 0, { seg: 14 }), M({ c: '#ece2c8', r: 0.3 }), [x + 0.05, 0, 0.317], [PI / 2, 0, 0]);
  }
  put(a, rbox(0.17, 0.68, 0.06, 0.02), tm, [-0.56, 0, 0.275]);
  put(a, kv(0.026, 0.42, 0.04), M({ c: '#ece2c8', r: 0.4 }), [-0.52, 0, 0.315]);
  put(a, kv(0.03, 0.29, 0.05), M({ c: '#ece2c8', r: 0.4 }), [2.2, 0, 0.31]);
  // hlavice se sedmi kolíky a struny
  const h = sub(a, [2.2, 0, 0.28], [0, 0.16, 0]);
  put(h, ext('M 0 -.14 L .1 -.21 L .66 -.24 Q .74 0 .66 .24 L .1 .21 L 0 .14 Z', 0.1, 0.02), bo, [0, 0, -0.03]);
  const ko = plast('#ece2c8', { coat: 0.5 });
  for (let i = 0; i < 7; i++) {
    const s = i < 4 ? -1 : 1,
      k = i < 4 ? i : 6.35 - i,
      x = 0.14 + k * 0.14,
      y0 = -0.117 + i * 0.039,
      Y = s * (0.17 + 0.01 * k);
    put(h, cyl(0.026, 0.1, 0.006, { seg: 12 }), chrome, [x, Y * 0.76, 0.05], [PI / 2, 0, 0]);
    put(h, cyl(0.017, 0.2, 0, { seg: 10 }), chrome, [x, s * 0.29, -0.04]);
    put(h, puff('M -.05 -.05 Q 0 -.075 .05 -.05 L .045 .05 Q 0 .07 -.045 .05 Z', round(0.026, 0.03), 0.03, 20), ko, [x, s * 0.4, -0.04]);
    put(
      a,
      tah(
        [
          [-0.56, y0 * 1.5, 0.335],
          [2.2, y0, 0.342]
        ],
        0.006 + 0.0012 * (6 - i),
        { rs: 6 },
        2
      ),
      i < 3 ? mod(chrome, { r: 0.3 }) : mod(brass, { c: '#d3a462' })
    );
    put(
      h,
      tah(
        [
          [0, y0, 0.055],
          [x, Y * 0.76, 0.075]
        ],
        0.007,
        { rs: 5 },
        2
      ),
      chrome
    );
  }
  return { g, v: { az: 0, el: 62 } };
};

I.razitko = () => {
  const g = grp(),
    dr = wood('#8a4a22', '#4a2210', { ps: [7, 1, 7], bs: [30, 30, 30], coat: 0.6, coatR: 0.1, r: 0.35, w: 0.45, wc: '#c98e58', d: 0.45 }),
    pm = pmet('#2d5c8a', { w: 0.65, ru: 0.12, sc: 0.8 }),
    ink = M({ c: '#33287a', r: 0.7, va: 0.45, b: 3, bs: 44, ba: 0.35, sh: 0.1, shc: '#7f78c8', d: 0 });
  // soustružené razítko mírně nakloněné
  const a = sub(g, [0.62, 0.03, 0.42], [0.06, 0, -0.1]);
  put(a, rot('0 0, .5 0 .01, .5 .07 .01, 0 .07', 60), M({ c: '#2a2150', r: 0.55, d: 0.2 }));
  put(
    a,
    rot(
      '0 .07, .54 .07 .02, .56 .12 .02, .56 .22 .04, .5 .28 .03, .3 .36 .08, .17 .54 .1, .16 .72 .08, .23 .84 .04, .21 .9 .02, .33 1.06 .12, .36 1.24 .14, .28 1.42 .12, .1 1.5 .06, 0 1.5',
      72
    ),
    dr
  );
  put(a, rot('.562 .15, .574 .155 .004, .574 .185 .004, .562 .19', 72), brass);
  // plechový polštářek s odklopeným víčkem
  const b = sub(g, [-0.5, 0, -0.12], [0, 0.34, 0]),
    W = 1.7,
    D = 1.12;
  put(b, rbox(W, 0.16, D, 0.05), pm, [0, 0.08, 0]);
  put(b, ram(W - 0.06, D - 0.06, 0.17, 0.026, 0.07), pm);
  put(
    b,
    rbox(W - 0.14, 0.07, D - 0.14, 0.03, 8, {
      f: (x, y, z) => [x, y + (y > 0 ? -0.025 * Math.exp(-((x - 0.3) ** 2 + (z - 0.1) ** 2) * 7) + 0.012 * (fb(x * 5, z * 5, 1, 2) - 0.5) : 0), z]
    }),
    ink,
    [0, 0.17, 0]
  );
  const l = sub(b, [0, 0.18, -D / 2], [-1.9, 0, 0]);
  put(l, rbox(W, 0.1, D, 0.045), pm, [0, 0.05, D / 2]);
  const T = cnv(1100, 700, (c, w, h) => {
    c.fillStyle = '#d9cfae';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#33287a';
    c.lineWidth = 16;
    c.strokeRect(26, 26, w - 52, h - 52);
    txt(c, 'ШТЕМПЕЛЬНАЯ', w / 2, h * 0.24, 130, '#33287a', { f: F.r, max: w * 0.84 });
    txt(c, 'ПОДУШКА', w / 2, h * 0.47, 160, '#33287a', { f: F.r, max: w * 0.8 });
    txt(c, 'краска фиолетовая', w / 2, h * 0.68, 84, '#2b2620', { f: F.n, w: 700 });
    txt(c, 'Ц. 65 коп.', w / 2, h * 0.84, 80, '#a3271b', { f: F.n, w: 700 });
    age(c, w, h, 19, { st: 3, scr: 12, fade: 0.4, edge: 0.4 });
    for (const [x, y, q] of bod('190 560 46, 930 210 34, 820 600 26')) blot(c, x, y, q, 'rgba(51,40,122,.75)', x);
  });
  put(l, pl(0, 0, W - 0.24, D - 0.2), label(T, { b: 0 }), [0, -0.003, D / 2], [PI / 2, 0, 0]);
  return { g, v: { az: 14, el: 30 } };
};

I.propustka = () => {
  const g = grp(),
    T = cnv(1500, 1020, (c, w, h) => {
      c.fillStyle = '#dfe0c4';
      c.fillRect(0, 0, w, h);
      // ochranný rastr
      c.lineWidth = 2;
      for (let i = 0; i < 46; i++) {
        c.strokeStyle = i % 2 ? 'rgba(80,130,100,.4)' : 'rgba(170,110,80,.32)';
        c.beginPath();
        for (let x = 0; x <= w; x += 20) c.lineTo(x, 190 + i * 19 + 22 * Math.sin(x * 0.011 + i * 0.5) * Math.cos(x * 0.004));
        c.stroke();
      }
      c.fillStyle = '#9c2418';
      c.fillRect(0, 0, w, 196);
      txt(c, 'ПРОПУСК', w * 0.5, 104, 176, '#efe2bd', { f: F.r, sp: 14, max: w * 0.8 });
      // neurčitá fotka
      const X = 70,
        Y = 262,
        pw = 420,
        ph = 540;
      c.fillStyle = '#efe9d8';
      c.fillRect(X - 14, Y - 14, pw + 28, ph + 28);
      c.save();
      c.beginPath();
      c.rect(X, Y, pw, ph);
      c.clip();
      const q = c.createLinearGradient(X, Y, X + pw, Y + ph);
      q.addColorStop(0, '#a39a88');
      q.addColorStop(1, '#6f675a');
      c.fillStyle = q;
      c.fillRect(X, Y, pw, ph);
      c.filter = 'blur(10px)';
      c.fillStyle = '#3a3630';
      c.beginPath();
      c.ellipse(X + pw / 2, Y + ph + 30, 210, 210, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#a99b81';
      c.fillRect(X + pw / 2 - 48, Y + 290, 96, 90);
      c.fillStyle = '#d2c4a8';
      c.beginPath();
      c.ellipse(X + pw / 2, Y + 218, 92, 122, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#2f2a25';
      c.beginPath();
      c.ellipse(X + pw / 2, Y + 130, 108, 70, 0, 0, TAU);
      c.fill();
      c.restore();
      // údaje a rukopis
      const ra = ['Цех', 'Смена', 'Допуск', 'Выдан'],
        ru = ['№ 3, сборочный', 'вторая', 'зона А', '14.II.1984'];
      ra.forEach((s, i) => {
        const y = 330 + i * 122;
        txt(c, s, 570, y, 66, '#2b2a24', { f: F.n, w: 700, al: 'left' });
        c.strokeStyle = 'rgba(40,40,40,.6)';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(780, y + 34);
        c.lineTo(w - 70, y + 34);
        c.stroke();
        txt(c, ru[i], 800, y - 4, 104, '#22357e', { f: RUKA, al: 'left', max: 600 });
      });
      txt(c, '№ 004417', 1190, 850, 110, '#a3271b', { f: F.m, max: 460 });
      // kulaté razítko přes roh fotky
      c.globalAlpha = 0.8;
      c.strokeStyle = '#4a3a9c';
      c.lineWidth = 11;
      for (const R of [176, 118]) {
        c.beginPath();
        c.arc(560, 796, R, 0, TAU);
        c.stroke();
      }
      arcTxt(c, 'БЮРО ПРОПУСКОВ · ЗАВОД ·', 560, 796, 132, 39, '#4a3a9c', { f: F.o, w: 600, sp: 3 });
      txt(c, '17', 560, 798, 110, '#4a3a9c', { f: F.r });
      c.globalAlpha = 1;
      age(c, w, h, 27, { st: 2, scr: 14, fade: 0.3, edge: 0.45, fold: 1 });
    }),
    a = lay(g, 9, 0.02, 0);
  // červené koženkové desky, na nich kartička se zvednutým rohem
  const de = leather('#7e1c18', { bs: 42, ba: 0.16, w: 0.5, wc: '#c98a70', sc: 0.4, coat: 0.3, coatR: 0.25 });
  put(a, rbox(2.62, 1.86, 0.05, 0.022, 4), de, [0.05, -0.02, 0.02], [0, 0, -0.1]);
  put(a, rbox(2.62, 1.86, 0.05, 0.022, 4), de, [0.02, 0.02, 0.075], [0, 0, 0.055]);
  put(
    a,
    surf(
      (u, v) => {
        const x = (u - 0.5) * 2.5,
          y = (v - 0.5) * 1.7,
          q = Math.max(0, x + y - 1.62);
        return [x - q * 0.4, y - q * 0.4, 0.125 + 0.028 * Math.sin(x * 1.6 + 0.5) + q * q * 1.6];
      },
      40,
      28,
      { th: 0.014 }
    ),
    label(T, { tm: 1, ba: 0.05, coat: 0.25, coatR: 0.15 })
  );
  // kovový klips
  put(a, rbox(0.34, 0.2, 0.05, 0.02), chrome, [-0.98, 0.86, 0.17]);
  put(a, cyl(0.05, 0.03, 0.008, { seg: 20 }), brass, [-0.98, 0.86, 0.2], [PI / 2, 0, 0]);
  return { g, v: { az: 0, el: 54 } };
};

I.televizor = () => {
  const g = grp(),
    pm = plast('#b8431f', { w: 0.35, wc: '#e2a07c', coat: 0.35, d: 0.5, sc: 0.5 }),
    ce = plast('#26272a', { w: 0.3, wc: '#85827a', d: 0.4 }),
    Z = 0.6;
  put(g, rbox(2.3, 1.62, 1.2, 0.16, 5), pm, [0, 0.89, 0]);
  put(g, rbox(2.12, 1.44, 0.08, 0.036), ce, [0, 0.89, Z]);
  // vypouklá obrazovka se zrněním
  const r = rng(23),
    sc = surf(
      (u, v) => {
        const X = u * 2 - 1,
          Y = v * 2 - 1;
        return [
          -0.33 + 0.66 * X * Math.sqrt(1 - 0.1 * Y * Y),
          0.9 + 0.55 * Y * Math.sqrt(1 - 0.12 * X * X),
          Z + 0.052 + 0.075 * (1 - X * X) * (1 - Y * Y)
        ];
      },
      74,
      56
    );
  paint(sc, (x, y) => {
    const pr = 0.75 + 0.25 * Math.sin(y * 21) + 0.55 * Math.exp(-(((y - 1.08) / 0.05) ** 2)),
      k = Math.pow(r(), 1.5) * pr,
      e = Math.min(1, 5 * Math.max(0, 1 - ((x + 0.33) / 0.66) ** 2) * Math.max(0, 1 - ((y - 0.9) / 0.55) ** 2) + 0.35);
    return mixc('#16306e', '#d5ecff', cl(k)).map(c => c * e) as P3;
  });
  put(g, sc, M({ c: '#0b1018', r: 0.12, coat: 1, coatR: 0.03, e: '#ffffff', ei: 1.5, va: 0, d: 0 }));
  const L = (R: number, m: any, z: number) =>
    put(
      g,
      sweep(
        Array.from({ length: 60 }, (_, i) => {
          const f = (i / 60) * TAU,
            q = 1 / Math.pow(Math.abs(Math.cos(f)) ** 7 + Math.abs(Math.sin(f)) ** 7, 1 / 7);
          return [-0.33 + 0.69 * q * Math.cos(f), 0.9 + 0.575 * q * Math.sin(f), z] as P3;
        }),
        R,
        { closed: true, rs: 8 }
      ),
      m
    );
  L(0.045, plast('#c9c3b2', { d: 0.5 }), Z + 0.05);
  // ovládání: přepínač kanálů, knoflíky, reproduktor, značka
  const kn = (y: number, R: number) => {
    put(g, rot(`0 0, ${R} 0 .01, ${R} .04 .01, ${R * 0.8} .06, ${R * 0.74} .15 .02, 0 .15`, 28), chrome, [0.76, y, Z + 0.03], [PI / 2, 0, 0]);
    put(g, kv(0.022, R * 1.2, 0.01), dira, [0.76, y, Z + 0.185], [0, 0, 0.7 - y]);
  };
  kn(1.32, 0.18);
  kn(0.98, 0.1);
  for (let i = 0; i < 6; i++) put(g, kvh(0.42, 0.028, 0.03, 0.008), M({ c: '#85827a', m: 0.8, r: 0.4 }), [0.76, 0.42 + i * 0.066, Z + 0.045]);
  const T = cnv(700, 160, (c, w, h) => {
    txt(c, 'ЧИБИС-404', w / 2, h / 2, 120, '#e6e0cf', { f: F.r, max: w * 0.96 });
  });
  put(g, pl(0.76, 0.285, 0.56, 0.128, Z + 0.043), label(T, { b: 0 }));
  // madlo, nožky, teleskopická anténa
  put(g, tah('-.72 1.68 .1, -.68 1.82 .1, -.5 1.9 .1, .5 1.9 .1, .68 1.82 .1, .72 1.68 .1', rect(0.18, 0.05, 0.4), { up: [0, 1, 0] }), ce);
  for (const x of [-0.86, 0.86]) for (const z of [-0.42, 0.44]) put(g, cyl(0.09, 0.1, 0.02, { seg: 20 }), rubber('#232220'), [x, 0.05, z]);
  put(g, sph(0.075, 18), ce, [0.86, 1.7, -0.3]);
  const an: [number, number, number][] = [
    [0, 0.42, 0.028],
    [0.42, 0.78, 0.021],
    [0.78, 1.08, 0.014]
  ];
  for (const [d, e, y, z] of [
    [0.46, 1, -0.16, 0],
    [-0.62, 0.92, 0.1, 0]
  ]) {
    const q = sub(g, [0.86, 1.72, -0.3], [y, 0, -d]);
    for (const [y0, y1, R] of an) put(q, cyl(R, (y1 - y0) * e, 0.004, { seg: 12 }), chrome, [0, ((y0 + y1) / 2) * e, 0]);
    put(q, sph(0.03, 12), chrome, [0, 1.09 * e, 0]);
  }
  return { g, v: { az: 20, el: 17, key: 0.88, pt: { p: [-0.33, 0.95, 1.5], c: '#7fb2ff', i: 0.45 } } as any };
};

I.talony = () => {
  const g = grp(),
    zb = [
      ['МЯСО', '500 г', '#d99a8c'],
      ['САХАР', '1 кг', '#a9c4cf'],
      ['МАСЛО', '200 г', '#e3cd84'],
      ['КРУПА', '800 г', '#c9b48a'],
      ['ЧАЙ', '50 г', '#a8bf94'],
      ['МЫЛО', '1 шт.', '#d3adc0'],
      ['МУКА', '1 кг', '#ddd2b0'],
      ['ВОДКА', '1 бут.', '#a9c4cf'],
      ['СОЛЬ', '400 г', '#d99a8c']
    ],
    N = 3,
    hl = 190,
    ku = (c: any, i: number, x: number, y: number, w: number, h: number) => {
      const [a, b, q] = zb[i];
      c.fillStyle = q;
      c.fillRect(x + 12, y + 12, w - 24, h - 24);
      c.strokeStyle = 'rgba(60,50,40,.28)';
      c.lineWidth = 3;
      for (let k = 0; k < 9; k++) {
        c.beginPath();
        for (let t = 0; t <= w - 24; t += 12) c.lineTo(x + 12 + t, y + 40 + k * ((h - 80) / 8) + 9 * Math.sin(t * 0.04 + k));
        c.stroke();
      }
      txt(c, 'ТАЛОН', x + w / 2, y + 62, 66, '#7c2016', { f: F.o, w: 600, sp: 8 });
      txt(c, a, x + w / 2, y + h * 0.5, 136, '#26211a', { f: F.r, max: w * 0.84 });
      txt(c, b, x + w / 2, y + h * 0.79, 98, '#26211a', { f: F.o, w: 700 });
    },
    T = cnv(1410, 1510, (c, w, h) => {
      const W = w / N,
        H = (h - hl) / N;
      c.fillStyle = '#e4dabd';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#7c2016';
      c.fillRect(16, 16, w - 32, hl - 34);
      txt(c, 'ПРОДУКТЫ · ДЕКАБРЬ 1984', w / 2, hl / 2, 104, '#eadfbe', { f: F.o, w: 700, max: w * 0.9 });
      for (let i = 0; i < 9; i++) ku(c, i, (i % N) * W, hl + Math.floor(i / N) * H, W, H);
      c.strokeStyle = '#26211a';
      c.lineWidth = 13;
      c.setLineDash([40, 26]);
      c.lineCap = 'butt';
      for (let i = 0; i <= N; i++) {
        c.beginPath();
        if (i < N) {
          c.moveTo(0, hl + i * H);
          c.lineTo(w, hl + i * H);
        }
        if (i && i < N) {
          c.moveTo(i * W, hl);
          c.lineTo(i * W, h);
        }
        c.stroke();
      }
      c.setLineDash([]);
      // razítko přes kupony
      c.globalAlpha = 0.72;
      c.strokeStyle = '#4a3a9c';
      c.lineWidth = 13;
      for (const R of [190, 132]) {
        c.beginPath();
        c.arc(W * 1.02, hl + H * 1.06, R, 0, TAU);
        c.stroke();
      }
      arcTxt(c, 'ДОМОУПРАВЛЕНИЕ № 12 ·', W * 1.02, hl + H * 1.06, 146, 46, '#4a3a9c', { f: F.o, w: 600, sp: 4 });
      c.globalAlpha = 1;
      age(c, w, h, 33, { st: 3, scr: 0, fade: 0.35, edge: 0.4, fold: 0 });
      // jeden kupon už je odstřižený
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = '#000';
      c.fillRect(2 * W, hl + 2 * H, W + 5, H + 5);
    }),
    a = sub(g, [0, 0.02, 0], [0, 0.14, 0]),
    A = 2.2,
    B = 2.36;
  const ohyb = (x: number, z: number) =>
    0.03 + 0.05 * Math.sin(x * 1.9 + 1) * Math.cos(z * 1.4) + 0.05 * Math.abs(x + 0.36) + 0.3 * Math.max(0, -x - z - 1.5) ** 1.6;
  put(
    a,
    surf(
      (u, v) => {
        const x = (u - 0.5) * A,
          z = (0.5 - v) * B;
        return [x, ohyb(x, z), z];
      },
      40,
      40,
      { th: 0.01 }
    ),
    label(T, { ba: 0.05 })
  );
  const K = cnv(470, 440, (c, w, h) => {
    c.fillStyle = '#e4dabd';
    c.fillRect(0, 0, w, h);
    ku(c, 8, 0, 0, w, h);
    age(c, w, h, 3, { st: 1, scr: 0, fade: 0.3, edge: 0.3 });
  });
  put(
    sub(g, [1.02, 0.03, 1.2], [0, -0.34, 0]),
    surf((u, v) => [(u - 0.5) * 0.735, 0.02 + 0.16 * (u - 0.4) ** 2, (0.5 - v) * 0.69], 14, 6, { th: 0.01 }),
    label(K, { ba: 0.05 })
  );
  return { g, v: { az: 0, el: 54 } };
};

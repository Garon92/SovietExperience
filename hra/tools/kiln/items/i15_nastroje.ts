// Nástroje a výbava na cestu: kompas, triedr, kufřík, paklíče, prut, vařič, spacák, mapa, kazeta, vysílačka, lampa, svářečka, pila, film.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, steel, brass, alu, chrome, paint as pmet, leather, cloth, rubber, bake, plast, glass, label } from './mats';
import {
  grp,
  put,
  sub,
  ext,
  sweep,
  rbox,
  surf,
  sdf,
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
  age,
  fb,
  mix,
  ss,
  cl,
  mixc,
  rng,
  F,
  TAU,
  PI,
  type P3
} from './kit';
import { lay } from './i04_zbrane';
import { pl } from './i05_pristroje';
import { bod, rot, tah, kv, nasada, ash, raw, dira } from './i14_zbrane2';

/** Psací písmo pro ručně psané štítky. */
export const RUKA = '"Brush Script MT"';
/** Plamen z jazyků [x, z, výška, poloměr], obarvený podle výšky 0..1. */
export const plamen = (js: number[][], col: (t: number) => string | P3, res = 56) => {
  const H = Math.max(...js.map(j => j[2])),
    R = Math.max(...js.map(j => Math.max(Math.abs(j[0]), Math.abs(j[1])) + j[3])) + 0.06;
  return sdf(
    (x, y, z) => {
      let d = 9;
      for (const [a, b, h, r] of js)
        d = sd.u(d, sd.cap(x - 0.07 * Math.sin(y * 5 + a * 9) * y, y, z, [a, r * 0.6, b], [a * 0.6, h, b * 0.6], r, 0.008), 0.08);
      return d;
    },
    [-R, -0.03, -R, R, H + 0.04, R],
    res,
    { col: (_, y) => col(cl(y / H)) }
  );
};
/** Uzavřený obdélníkový rám v rovině XZ (lem plechovky, okraj krabice). */
export const ram = (W: number, D: number, y: number, r: number, R = 0.06) =>
  sweep(
    fil(
      [
        [-W / 2, -D / 2, R],
        [W / 2, -D / 2, R],
        [W / 2, D / 2, R],
        [-W / 2, D / 2, R]
      ],
      true,
      4
    ).map(([x, z]) => [x, y, z] as P3),
    r,
    { closed: true, rs: 8 }
  );

I.kompas = () => {
  const g = grp(),
    br = mod(brass, { c: '#a8823c', d: 0.7, w: 0.5, sc: 0.7 }),
    ol = pmet('#3d4530', { w: 0.8, wc: '#b99448', wr: 0.3, ru: 0, sc: 0.9 });
  put(g, rot('0 0, .92 0 .04, 1 .06 .04, 1 .34 .03, .93 .37 .02, .93 .3 .01, 0 .3', 84), ol);
  put(g, rot('.94 .34, .95 .42 .02, .86 .44 .015, .84 .33', 84), br);
  for (let i = 0; i < 40; i++) put(sub(g, [0, 0, 0], [0, (i * TAU) / 40, 0]), kv(0.05, 0.13, 0.03), ol, [0, 0.2, 1.005]);
  // číselník a střelka
  const T = cnv(1000, 1000, (c, w) => {
    const C = w / 2;
    c.fillStyle = '#d9d0ae';
    c.beginPath();
    c.arc(C, C, C - 4, 0, TAU);
    c.fill();
    c.strokeStyle = '#25221d';
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU,
        k = i % 6 ? 40 : 84;
      c.lineWidth = i % 6 ? 6 : 15;
      c.beginPath();
      c.moveTo(C + Math.cos(a) * (C - 24), C + Math.sin(a) * (C - 24));
      c.lineTo(C + Math.cos(a) * (C - 24 - k), C + Math.sin(a) * (C - 24 - k));
      c.stroke();
    }
    c.lineWidth = 7;
    c.beginPath();
    c.arc(C, C, 215, 0, TAU);
    c.stroke();
    for (const [s, x, y, q] of [
      ['С', 0, -1, '#a8281a'],
      ['В', 1, 0, '#25221d'],
      ['Ю', 0, 1, '#25221d'],
      ['З', -1, 0, '#25221d']
    ] as const)
      txt(c, s, C + x * 300, C + y * 300, 190, q, { f: F.o, w: 700 });
    age(c, w, w, 5, { st: 2, scr: 10, fade: 0.4, edge: 0.25 });
  });
  put(g, pl(0, 0, 1.72, 1.72), label(T, { coat: 0.5, coatR: 0.08, r: 0.5 }), [0, 0.335, 0], [-PI / 2, 0, 0]);
  const s = sub(g, [0, 0.4, 0], [-PI / 2, 0, -0.62]);
  put(s, ext('M 0 .66 L .1 0 L -.1 0 Z', 0.03, 0.008), pmet('#c02a1a', { w: 0.15, ru: 0 }));
  put(s, ext('M 0 -.66 L -.1 0 L .1 0 Z', 0.03, 0.008), pmet('#27303c', { w: 0.15, ru: 0 }));
  put(g, cyl(0.075, 0.07, 0.02, { seg: 24 }), br, [0, 0.41, 0]);
  // odklopené víčko s průzorem, dole poutko
  const l = sub(g, [0, 0.39, -1.0], [-1.98, 0, 0]);
  put(l, rot('0 .06, .9 .06 .02, .95 .02 .02, .95 -.08 .008, .99 -.08 .008, .99 .05 .05, .93 .1 .04, 0 .1', 84), ol, [0, 0, 0.99]);
  put(l, rot('0 .045, .9 .045', 60), mod(steel, { c: '#a9aba8', sc: 0.9, r: 0.3, ru: 0.08 }), [0, 0, 0.99]);
  put(l, rbox(0.12, 0.02, 1.1, 0.004), dira, [0, 0.036, 0.99]);
  put(l, kv(0.018, 0.02, 1.1), brass, [0, 0.022, 0.99]);
  put(g, cyl(0.07, 0.5, 0.01, { seg: 20 }), br, [0, 0.39, -1.02], [0, 0, PI / 2]);
  put(g, rbox(0.34, 0.16, 0.2, 0.03), ol, [0, 0.2, 1.04]);
  put(g, tor(0.3, 0.045, 50, 12), br, [0, 0.13, 1.38], [PI / 2 - 0.16, 0, 0]);
  return { g, v: { az: 24, el: 44 } };
};

I.dalekohled = () => {
  const g = grp(),
    ko = leather('#25221f', { b: 2, bs: 30, ba: 0.22, w: 0.4, wc: '#5e4a34', d: 0.4 }),
    ce = pmet('#26262a', { w: 0.85, wc: '#b48d44', wr: 0.3, ru: 0, sc: 0.8, coat: 0.5 }),
    skl = M({ c: '#3a2458', r: 0.05, m: 0.7, coat: 1, coatR: 0.02, va: 0, d: 0 });
  for (const s of [-1, 1]) {
    const b = sub(g, [s * 0.6, 0.52, 0]);
    // hranolová skříňka s víčky
    put(b, rbox(0.98, 0.86, 0.72, 0.24, 5), ko);
    for (const z of [-0.4, 0.4])
      put(
        b,
        ext(
          'M -.3 -.44 L .3 -.44 Q .5 -.44 .5 -.24 L .5 .24 Q .5 .44 .3 .44 L -.3 .44 Q -.5 .44 -.5 .24 L -.5 -.24 Q -.5 -.44 -.3 -.44 Z',
          0.09,
          0.03
        ),
        ce,
        [0, 0, z]
      );
    // tubus s objektivem
    put(
      b,
      rot('.28 0, .33 0 .02, .34 .12 .05, .4 .5 .05, .44 .66 .02, .47 .68 .02, .47 .92 .02, .42 .92 .01, .4 .8', 60),
      ce,
      [s * 0.09, -0.02, 0.42],
      [PI / 2, 0, 0]
    );
    put(b, rot('.345 .1, .41 .47 .01, .42 .47', 60), ko, [s * 0.09, -0.02, 0.425], [PI / 2, 0, 0], 1.012);
    put(b, rot('0 .86, .2 .845, .42 .79', 48), skl, [s * 0.09, -0.02, 0.42], [PI / 2, 0, 0]);
    // okulár
    put(
      b,
      rot('.2 0, .2 .16 .02, .24 .18 .01, .24 .36 .02, .3 .42 .03, .31 .54 .04, .2 .56, .17 .48, 0 .48', 48),
      ce,
      [-s * 0.16, 0.02, -0.42],
      [-PI / 2, 0, 0]
    );
  }
  // můstek s ostřicím kolečkem
  put(g, cyl(0.11, 1.06, 0.02, { seg: 30 }), ce, [0, 0.56, 0], [PI / 2, 0, 0]);
  for (const z of [-0.44, 0.44]) put(g, rbox(0.5, 0.26, 0.07, 0.02), ce, [0, 0.56, z]);
  put(g, rot('0 -.1, .2 -.1 .02, .2 .1 .02, 0 .1', 50), mod(ce, { b: 9, bs: 26, ba: 0.5 }), [0, 0.58, -0.64], [PI / 2, 0, 0]);
  // řemínek
  const re = leather('#5a3820', { d: 0.55 });
  put(
    g,
    tah(
      '-1.08 .6 -.1, -1.32 .5 0, -1.42 .16 .3, -1.36 .03 .8, -1.0 .03 1.3, -.3 .03 1.62, .5 .03 1.6, 1.15 .03 1.25, 1.44 .05 .7, 1.4 .22 .25, 1.24 .52 .02, 1.08 .6 -.1',
      rect(0.1, 0.028, 0.3),
      { up: [0.2, 1, 0] },
      110
    ),
    re
  );
  for (const s of [-1, 1]) put(g, tor(0.07, 0.018, 24, 8), brass, [s * 1.1, 0.6, -0.1], [0, 0, 0.4]);
  return { g, v: { az: 24, el: 40, rim: 1.4, fil: 1.4 } };
};

I.naradi = () => {
  const g = grp(),
    pm = pmet('#7a2f22', { w: 0.72, ru: 0.26, sc: 0.8, d: 0.6 }),
    W = 2.5,
    D = 1.3,
    H = 0.6,
    t = 0.04;
  // spodek a odklopené víko
  put(g, rbox(W, t, D, 0.01), pm, [0, t / 2, 0]);
  for (const s of [-1, 1]) {
    put(g, rbox(W, H, t, 0.012), pm, [0, H / 2, s * (D / 2 - t / 2)]);
    put(g, rbox(t, H, D - t, 0.012), pm, [s * (W / 2 - t / 2), H / 2, 0]);
  }
  put(g, ram(W, D, H, 0.032), pm);
  const l = sub(g, [0, H + 0.03, -D / 2 - 0.02], [-1.92, 0, 0]);
  put(l, rbox(W + 0.06, t, D + 0.06, 0.012), pm, [0, 0.24, D / 2]);
  for (const s of [-1, 1]) {
    put(l, rbox(W + 0.06, 0.24, t, 0.012), pm, [0, 0.12, D / 2 + s * (D / 2 + 0.01)]);
    put(l, rbox(t, 0.24, D, 0.012), pm, [s * (W / 2 + 0.01), 0.12, D / 2]);
  }
  const T = cnv(1100, 300, (c, w, h) => {
    txt(c, 'ИНСТРУМЕНТ', w / 2, h * 0.5, 190, '#d9d0b4', { f: F.o, w: 700, max: w * 0.94 });
    age(c, w, h, 8, { st: 0, scr: 40, fade: 0.2, edge: 0, holes: 5, spots: 0 });
  });
  put(l, pl(0, 0, 1.9, 0.46), mod(pm, { tex: T, tm: 0, w: 0, ru: 0 }), [0, 0.218, D / 2], [PI / 2, 0, 0]);
  for (const x of [-0.75, 0.75]) {
    put(g, rbox(0.2, 0.26, 0.05, 0.014), steel, [x, H - 0.12, D / 2 + 0.02]);
    put(g, rbox(0.12, 0.07, 0.06, 0.012), steel, [x, H - 0.02, D / 2 + 0.05]);
  }
  put(
    g,
    tah(`-.36 .3 ${D / 2 + 0.02}, -.34 .24 ${D / 2 + 0.12}, 0 .22 ${D / 2 + 0.16}, .34 .24 ${D / 2 + 0.12}, .36 .3 ${D / 2 + 0.02}`, 0.04, {
      cap: 'round'
    }),
    steel
  );
  // nářadí navrchu
  put(g, rbox(W - 0.1, 0.05, D - 0.1, 0.01), cloth('#4a3b28', { d: 0.8 }), [0, 0.36, 0]);
  const na = (x: number, y: number, z: number, r: number, tilt = 0) => sub(g, [x, y, z], [-PI / 2 + tilt, 0, r]);
  let q = na(-0.62, 0.66, 0.16, 0.42, 0.06);
  put(
    q,
    nasada(1.45, u => 0.062 + 0.016 * ss(0.2, 0, u)),
    ash(),
    [-0.62, 0, 0]
  );
  put(q, rbox(0.2, 0.44, 0.21, 0.03), raw({ c: '#74777a' }), [0.78, 0.0, 0]);
  put(q, ext('M -.1 .2 L .1 .2 L .035 .5 L -.035 .5 Z', 0.2, 0.02), raw({ c: '#74777a' }), [0.78, 0, 0]);
  put(q, cyl(0.13, 0.08, 0.02, { seg: 28 }), raw({ c: '#b0b1ae', ru: 0.05 }), [0.78, -0.24, 0]);
  q = na(0.42, 0.55, 0.14, -0.5);
  const cv = pmet('#c2351f', { ru: 0, wm: 0, wc: '#3a1a12', w: 0.3, coat: 0.4 });
  for (const s of [-1, 1])
    put(q, tah(`${s * 0.02} -.02 0, ${s * 0.13} -.3 0, ${s * 0.15} -.56 0, ${s * 0.1} -.86 0`, 0.055, { rs: 14, cap: 'round' }), cv);
  put(q, ext('M -.13 -.06 C -.15 .1 -.1 .2 -.06 .4 L .06 .4 C .1 .2 .15 .1 .13 -.06 Q 0 -.14 -.13 -.06 Z', 0.12, 0.03), chrome);
  put(q, cyl(0.055, 0.15, 0.012, { seg: 20 }), steel, [0, 0.02, 0], [PI / 2, 0, 0]);
  q = sub(na(0.94, 0.5, -0.06, 0.3), [0, 0, 0], [0, 0, 0], 0.8);
  put(q, rbox(0.13, 0.9, 0.05, 0.015), chrome, [0, -0.2, 0]);
  for (const s of [1, -1])
    put(
      q,
      ext('M -.08 -.05 C -.2 .02 -.24 .18 -.16 .3 L -.08 .3 L -.08 .14 L .08 .14 L .08 .3 L .16 .3 C .24 .18 .2 .02 .08 -.05 Z', 0.07, 0.015),
      chrome,
      [0, s > 0 ? 0.24 : -0.62, 0],
      [0, 0, s > 0 ? 0.25 : PI + 0.25]
    );
  for (const [x, z, r, c] of [
    [-0.2, -0.36, -1.35, '#d69a1c'],
    [0.42, -0.42, 1.8, '#2c5c94']
  ] as const) {
    q = na(x, 0.5, z, r);
    put(q, rot('0 0, .08 0 .03, .1 .06 .02, .1 .4 .04, .055 .48 .02, 0 .48', 8), plast(c, { coat: 0.5 }));
    put(q, cyl(0.03, 0.8, 0.005, { seg: 14 }), chrome, [0, 0.86, 0]);
  }
  return { g, v: { az: 20, el: 36 } };
};

I.paklice = () => {
  const g = grp(),
    a = lay(g, 6, 0.05, 0),
    le = leather('#5b3820', { d: 0.6, w: 0.45, sc: 0.5 }),
    li = cloth('#8a3a26', { b: 3, bs: 70, ba: 0.25, d: 0.5 }),
    Hh = 1.7;
  // rozvinutý pruh, vpravo ještě svinutý
  const P = (u: number, o: number): [number, number] => {
      if (u < 0.55) return [mix(-1.45, 0.82, u / 0.55), 0.012 * Math.sin(u * 40) + o];
      const t = (u - 0.55) / 0.45,
        f = t * 1.7 * TAU,
        r = mix(0.25, 0.09, t) - o;
      return [0.82 + r * Math.sin(f), 0.25 - r * Math.cos(f)];
    },
    list = (o: number, y0: number, y1: number, th: number) =>
      surf(
        (u, v) => {
          const [x, z] = P(u, o);
          return [x, mix(y0, y1, v), z];
        },
        110,
        6,
        { th }
      );
  put(a, list(0, -Hh / 2, Hh / 2, 0.03), le);
  put(a, list(0.012, -Hh / 2 + 0.05, Hh / 2 - 0.05, 0.01), li);
  // kapsy: přední díl s prošitím
  const kp = (x: number) => 0.05 + 0.035 * Math.abs(Math.sin(((x + 1.4) / 0.24) * PI));
  put(
    a,
    surf(
      (u, v) => {
        const x = mix(-1.4, 0.8, u);
        return [x, mix(-0.8, -0.1, v), kp(x)];
      },
      90,
      4,
      { th: 0.02 }
    ),
    le
  );
  const st = M({ c: '#d9c08a', r: 0.9 });
  for (let i = 0; i < 40; i++) put(a, kv(0.034, 0.014, 0.01), st, [-1.38 + i * 0.0555, -0.135, kp(-1.38 + i * 0.0555) + 0.004]);
  // planžety s různými hroty a rukojeti
  const hr = [
      'L .03 .98 C .03 1.12 -.03 1.18 -.12 1.14 L -.1 1.08 C -.04 1.1 -.02 1.06 -.02 .98 Z',
      'L .024 .96 L .1 1.06 L .024 1.18 L -.024 1.2 L -.024 .98 Z',
      'L .024 .84 L .07 .89 L .024 .94 L .07 1.0 L .024 1.05 L .07 1.1 L .02 1.18 L -.024 1.18 Z',
      'L .024 .94 C .1 .96 .1 1.1 0 1.12 C -.1 1.1 -.1 .96 -.024 .94 Z',
      'L .024 1.06 L .2 1.12 L .2 1.17 L -.024 1.14 Z'
    ],
    ru = [null, '#b3301e', null, '#2a2826', '#c8962a', null, '#2c5c94', null, '#b3301e'];
  for (let i = 0; i < 9; i++) {
    const q = sub(a, [-1.28 + i * 0.24, -0.62, 0.06], [0, 0, (i % 3) * 0.02 - 0.02]),
      k = 0.98 + 0.1 * ((i * 7) % 4) * 0.4;
    put(
      q,
      ext('M -.055 0 L .055 0 L .055 .6 Q .05 .68 .024 .7 ' + hr[(i * 2) % 5].replace(/Z$/, 'L -.024 .7 Q -.05 .68 -.055 .6 Z'), 0.034, 0.008),
      mod(chrome, { r: 0.22, c: '#d6d8d8' }),
      [0, 0, 0],
      [0, 0, 0],
      [1.15, k * 1.12, 1]
    );
    if (ru[i]) put(q, rbox(0.15, 0.66, 0.075, 0.03), plast(ru[i]!, { coat: 0.45, coatR: 0.12 }), [0, 0.42, 0.0]);
  }
  // tkanice
  for (const s of [
    '-1.45 .1 .02, -1.62 .16 .02, -1.72 .02 .02, -1.6 -.14 .02, -1.66 -.34 .02',
    '-1.45 .04 .02, -1.58 -.02 .05, -1.78 .22 .02, -1.7 .44 .02'
  ])
    put(a, tah(s, 0.022, { rs: 8, cap: 'round' }), leather('#7a5230'));
  return { g, v: { az: 0, el: 52 } };
};

I.udice = () => {
  const g = grp(),
    a = lay(g, 43, 0.12, 0, [1.5, -0.25, 0]),
    kor = M({ c: '#c79a62', c2: '#7a5230', pat: 1, ps: [16, 16, 16], pa: 0.75, r: 0.85, b: 13, bs: 26, ba: 0.3, d: 0.55, va: 0.4 }),
    lak = M({ c: '#4a2410', r: 0.24, coat: 0.6, coatR: 0.08, va: 0.35, d: 0.3, sc: 0.4, w: 0.3, wc: '#b98a55', wm: 0 });
  const po = (s: string, m: any, x: number, seg = 28) => put(a, rot(s, seg), m, [x, 0, 0], [0, 0, -PI / 2]);
  // korková rukojeť, sedlo navijáku, teleskopické díly
  po('0 0, .1 0 .03, .125 .06 .04, .125 .14 .03, .105 .2', rubber('#26231f'), 0);
  po('.1 0, .105 .5, .12 .56 .03, .1 .62', kor, 0.18);
  po('.1 0, .115 .1 .03, .105 .3, .08 .46 .03, .06 .47', kor, 1.08);
  po('.08 0, .082 .5', alu, 0.72);
  for (const x of [0.8, 1.08]) po('.09 -.05, .112 -.05 .012, .112 .05 .012, .09 .05', brass, x);
  po('.066 0, .06 .5, .06 .52 .01, .048 .53, .044 1.0, .044 1.02, .032 1.03, .026 1.62, .0 1.63', lak, 1.5);
  for (const x of [1.56, 2.0, 2.5, 3.08])
    po('.02 -.05, .07 -.045 .01, .07 .045 .01, .02 .05', M({ c: x > 2.2 ? '#b8301c' : '#d2a02c', r: 0.4, b: 14, bs: 60, ba: 0.3 }), x, 20);
  for (const [x, r] of [
    [2.0, 0.085],
    [2.5, 0.07],
    [3.1, 0.055]
  ])
    put(a, tor(r, 0.018, 30, 8), chrome, [x, -0.06 - r, 0], [0, 0.9, 0]);
  // setrvačný naviják
  const n = sub(a, [0.94, -0.52, 0.02]);
  put(
    n,
    rot(
      '0 -.08, .4 -.08 .02, .42 -.06 .01, .42 -.03 .01, .33 -.02, .33 .02, .42 .03 .01, .42 .06 .01, .4 .08 .02, .3 .08 .01, .28 .05 .01, .12 .05 .01, .1 .1 .02, 0 .1',
      72
    ),
    mod(alu, { c: '#a9acac', sc: 0.8, d: 0.6 }),
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  for (let i = 0; i < 6; i++)
    put(n, cyl(0.055, 0.02, 0, { seg: 22 }), dira, [Math.cos((i * TAU) / 6) * 0.2, Math.sin((i * TAU) / 6) * 0.2, 0.055], [PI / 2, 0, 0]);
  put(n, cyl(0.335, 0.05, 0, { seg: 50 }), M({ c: '#3f5a44', r: 0.4, b: 14, bs: 40, ba: 0.4 }), [0, 0, 0], [PI / 2, 0, 0]);
  for (const s of [-1, 1])
    put(n, rot('0 0, .05 0 .01, .04 .06, .065 .16 .03, 0 .18', 24), bake('#1f1a17'), [s * 0.26, s * 0.2, 0.06], [PI / 2, 0, 0]);
  put(a, ext('M -.2 0 L .2 0 L .07 -.2 L .06 -.5 L -.06 -.5 L -.07 -.2 Z', 0.05, 0.012), steel, [0.94, -0.07, -0.1]);
  // vlasec, splávek, háček
  const vl = M({ c: '#dfe6e2', r: 0.3 });
  put(a, tah('1.28 -.42 0, 2.0 -.16 0, 2.5 -.13 0, 3.12 -.09 0, 3.24 -.3 0, 3.1 -.7 0, 2.72 -.98 .02, 2.5 -1.1 .02', 0.011, { rs: 6 }, 60), vl);
  const sp = sub(a, [2.62, -1.02, 0.05], [0, 0, 2.1]);
  put(
    sp,
    paint(rot('0 0, .03 0, .035 .16 .02, .12 .3 .08, .175 .52 .1, .12 .76 .08, .035 .9 .03, .028 1.2 .01, 0 1.21', 36), (_, y) =>
      y < 0.5 ? '#efe9da' : y > 1.06 ? '#efe9da' : '#d0301a'
    ),
    M({ c: '#ffffff', r: 0.3, coat: 0.5, coatR: 0.08, d: 0.3, sc: 0.3, va: 0.15 })
  );
  put(a, tah('1.62 -1.62 .02, 1.46 -1.5 .02, 1.3 -1.34 .02', 0.011, { rs: 6 }), vl);
  put(a, tah('1.32 -1.36 .02, 1.16 -1.22 .02, 1.02 -1.24 .02, 1.0 -1.38 .02, 1.1 -1.44 .02', 0.022, { rs: 8 }), chrome);
  return { g, v: { az: 0, el: 62 } };
};

I.varic = () => {
  const g = grp(),
    br = mod(brass, { sc: 0.7, d: 0.65, w: 0.4 }),
    dr = raw({ c: '#8d8f8f', ru: 0.2 });
  // mosazný hořák s otvory po obvodu
  put(
    g,
    rot('0 .06, .66 .06 .04, .7 .1 .04, .7 .44 .05, .62 .52 .04, .5 .52 .02, .46 .46 .02, .38 .44 .01, .36 .52 .02, .3 .52 .01, .28 .3, 0 .3', 84),
    br
  );
  for (let i = 0; i < 18; i++) put(sub(g, [0, 0, 0], [0, (i * TAU) / 18, 0]), cyl(0.024, 0.02, 0, { seg: 10 }), dira, [0, 0.5, 0.645], [0.75, 0, 0]);
  put(g, rot('.7 .2, .715 .22 .008, .7 .24', 84), br);
  // drátěný stojánek
  for (const y of [0.05, 0.98]) put(g, tor(y > 0.5 ? 0.62 : 0.94, 0.034, 64, 10), dr, [0, y, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) {
    const q = sub(g, [0, 0, 0], [0, (i * TAU) / 3 + 0.35, 0]);
    put(q, tah('0 .05 .94, 0 .3 .96, 0 .74 .84, 0 .98 .62, 0 1.0 .4, 0 .99 .2', 0.036, { rs: 10, cap: 'round' }), dr);
  }
  // plamen: modrá pata, žluté špičky
  const ko = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * TAU + 0.3;
      return [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.42 + 0.16 * ((i * 5) % 3), 0.1];
    }),
    js = [[0, 0, 1.15, 0.24], [0.2, 0.12, 0.8, 0.17], [-0.2, 0.08, 0.92, 0.17], [0.03, -0.2, 0.75, 0.16], ...ko];
  put(
    g,
    plamen(js, t => (t < 0.22 ? mixc('#3f7dff', '#7a6cff', t / 0.22) : mixc('#ff8a2a', '#ff6a14', ss(0.3, 0.9, t))), 64),
    M({ c: '#000', r: 1, e: '#ffffff', ei: 1.7, al: 0.5, d: 0, va: 0 }),
    [0, 0.42, 0]
  );
  put(
    g,
    plamen(
      [
        [0, 0.02, 0.86, 0.13],
        [0.16, 0.12, 0.52, 0.09],
        [-0.17, 0.08, 0.62, 0.09]
      ],
      t => mixc('#ffe9a0', '#ffc04a', t),
      44
    ),
    M({ c: '#000', r: 1, e: '#ffffff', ei: 3.6, d: 0, va: 0 }),
    [0, 0.5, 0]
  );
  return { g, v: { az: 18, el: 26, key: 0.78, pt: { p: [0, 0.95, 0.1], c: '#ffa24a', i: 1.1 } } as any };
};

I.spacak = () => {
  const g = grp(),
    a = sub(g, [0, 0.74, 0]),
    la = cloth('#4f5a3a', { b: 3, bs: 80, ba: 0.16, b2: 5, bs2: 9, ba2: 0.3, sh: 0.16, d: 0.5 }),
    po = M({ c: '#b9472c', c2: '#d9c79a', pat: 7, ps: [11, 11, 11], pa: 0.8, r: 0.95, b: 3, bs: 60, ba: 0.25, sh: 0.15, d: 0.4 }),
    L = 1.28,
    k = 3.6;
  // svinutý prošívaný pás: venku plátno, uvnitř kostkovaná podšívka
  const sv = (o: number, th: number, m: any, e: number) =>
    put(
      a,
      surf(
        (u, v) => {
          const t = 1 - u,
            f = t * k * TAU - 0.9,
            x = (v - 0.5) * 2 * (L - e),
            pr = Math.abs(Math.sin((x / 0.34) * PI)),
            q = ss(0.72, 1, t),
            pas = Math.exp(-(((Math.abs(x) - 0.62) / 0.1) ** 2)),
            r = mix(0.1, 0.66, t) - o + q * (0.075 * Math.sqrt(pr) - 0.07 * pas + 0.03 * (fb(x * 3, Math.cos(f) * 2, Math.sin(f) * 2, 3) - 0.5));
          return [x + 0.03 * Math.sin(f * 3), r * Math.sin(f) * 1.03, r * Math.cos(f)];
        },
        170,
        th > 0.05 ? 56 : 16,
        { th }
      ),
      m
    );
  sv(0, 0.075, la, 0);
  sv(0.085, 0.045, po, 0.03);
  // kožené popruhy s přezkami a držadlo
  const le = leather('#6b4224', { d: 0.55, w: 0.45 });
  for (const s of [-1, 1]) {
    put(
      a,
      tah(
        Array.from({ length: 24 }, (_, i) => {
          const t = (i / 24) * TAU;
          return [s * 0.62, Math.sin(t) * 0.715, Math.cos(t) * 0.7] as P3;
        }),
        rect(0.035, 0.15, 0.3),
        { closed: true, up: [1, 0, 0] },
        72
      ),
      le
    );
    const p = sub(a, [s * 0.62, 0.24, 0.69], [-0.34, 0, 0]);
    put(
      p,
      sweep(
        fil(
          [
            [-0.12, -0.1, 0.03],
            [0.12, -0.1, 0.03],
            [0.12, 0.1, 0.03],
            [-0.12, 0.1, 0.03]
          ],
          true,
          3
        ).map(([x, y]) => [x, y, 0.02] as P3),
        0.02,
        { closed: true, rs: 8 }
      ),
      brass
    );
    put(p, tah('0 .1 .03, 0 0 .045, 0 -.12 .035', 0.014, { rs: 6 }), brass);
    put(p, rbox(0.14, 0.34, 0.03, 0.012), le, [0, -0.22, 0.02], [0.24, 0, 0.05]);
  }
  put(a, tah('-.62 .72 0, -.52 .86 .02, -.26 .95 .03, .26 .95 .03, .52 .86 .02, .62 .72 0', rect(0.13, 0.035, 0.3), { up: [0, 1, 0] }), le);
  return { g, v: { az: 30, el: 24 } };
};

I.mapa = () => {
  const g = grp(),
    T = cnv(1500, 1020, (c, w, h) => {
      // les, louky, voda a vrstevnice z výškového šumu
      const W = 750,
        H = 510,
        t = document.createElement('canvas'),
        E = new Float32Array(W * H);
      t.width = W;
      t.height = H;
      const x = t.getContext('2d')!,
        im = x.createImageData(W, H);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) E[j * W + i] = fb(i * 0.0088 + 3.4, j * 0.0088 + 1.2, 0, 3) * 17;
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const o = j * W + i,
            e = E[o],
            gr = Math.hypot(E[j * W + Math.min(W - 1, i + 1)] - e, E[Math.min(H - 1, j + 1) * W + i] - e) + 0.004,
            n = Math.round(e),
            k = Math.abs(e - n) / gr,
            v = e < 5.4,
            le = !v && fb(i * 0.014 + 40, j * 0.014 + 7, 0, 3) > 0.53;
          let q = v ? [140, 178, 190] : le ? [176, 194, 134] : [228, 217, 180];
          if (v && e > 5.15) q = [66, 108, 140];
          if (!v && k < (n % 4 ? 1.15 : 2.1)) q = [150, 84, 40];
          im.data.set([q[0], q[1], q[2], 255], o * 4);
        }
      x.putImageData(im, 0, 0);
      c.fillStyle = '#e6dcc0';
      c.fillRect(0, 0, w, h);
      const m = 58;
      c.imageSmoothingEnabled = true;
      c.drawImage(t, m, m, w - 2 * m, h - 2 * m);
      // síť, cesty, trať a vesnice
      c.strokeStyle = 'rgba(40,60,90,.5)';
      c.lineWidth = 3;
      for (let i = 1; i < 9; i++) {
        c.strokeRect(m, m, ((w - 2 * m) * i) / 9, h - 2 * m);
        if (i < 6) c.strokeRect(m, m, w - 2 * m, ((h - 2 * m) * i) / 6);
      }
      const cara = (b: number[], s: string, l: number, d: number[] = []) => {
        c.strokeStyle = s;
        c.lineWidth = l;
        c.setLineDash(d);
        c.beginPath();
        c.moveTo(b[0], b[1]);
        for (let i = 2; i < b.length; i += 4) c.quadraticCurveTo(b[i], b[i + 1], b[i + 2], b[i + 3]);
        c.stroke();
        c.setLineDash([]);
      };
      const ce = [m, 700, 330, 560, 560, 640, 900, 740, 1060, 500, 1250, 330, w - m, 300];
      cara(ce, '#5a3a22', 17);
      cara(ce, '#d98f4a', 10);
      const tr = [420, m, 520, 300, 760, 470, 1000, 640, 960, h - m];
      cara(tr, '#2a2622', 11);
      cara(tr, '#e6dcc0', 6, [26, 26]);
      c.fillStyle = '#2a2622';
      const r = rng(9);
      for (const [px, py] of [
        [560, 640],
        [1090, 470],
        [300, 300]
      ])
        for (let i = 0; i < 16; i++) c.fillRect(px + r.f(-80, 80), py + r.f(-56, 56), r.f(14, 34), r.f(12, 22));
      txt(c, 'Сосновка', 600, 545, 52, '#22201c', { f: F.s, i: true, w: 700 });
      txt(c, 'Озёрное', 1180, 560, 52, '#22201c', { f: F.s, i: true, w: 700 });
      txt(c, 'У-34-17   МЕСТНОСТЬ   1 : 50 000', w / 2, 30, 38, '#2a2622', { f: F.n, w: 700, sp: 6 });
      // červená a modrá tužka
      c.globalAlpha = 0.9;
      cara([250, 880, 330, 700, 520, 760, 720, 830, 760, 640, 800, 460, 980, 400, 1130, 350, 1220, 190], '#c3221a', 20);
      cara([1220, 190, 1180, 210, 1150, 236], '#c3221a', 20);
      cara([1220, 190, 1235, 230, 1240, 270], '#c3221a', 20);
      cara([1040, 860, 1110, 700, 1310, 720], '#c3221a', 15, [44, 30]);
      cara([180, 420, 330, 470, 470, 330], '#2b4fa0', 16);
      c.strokeStyle = '#c3221a';
      c.lineWidth = 15;
      c.beginPath();
      c.ellipse(1095, 470, 130, 96, 0.2, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
      for (const [fx, a] of [
        [0.25, 0.3],
        [0.5, 0.36],
        [0.75, 0.3]
      ]) {
        const q = c.createLinearGradient(w * fx - 14, 0, w * fx + 14, 0);
        q.addColorStop(0, 'rgba(90,60,30,0)');
        q.addColorStop(0.5, `rgba(90,60,30,${a})`);
        q.addColorStop(1, 'rgba(90,60,30,0)');
        c.fillStyle = q;
        c.fillRect(w * fx - 14, 0, 28, h);
      }
      age(c, w, h, 21, { st: 3, scr: 0, fade: 0.35, edge: 0.4, fold: 0 });
    }),
    zz = (u: number) => {
      const t = u * 4,
        i = Math.floor(Math.min(t, 3.999)),
        f = t - i;
      return i % 2 ? 1 - f : f;
    },
    pm = label(T, { tm: 1, ba: 0.1 });
  const a = sub(g, [0, 0.03, 0], [0, 0.16, 0]);
  put(
    a,
    surf(
      (u, v) => {
        const roh = Math.max(0, u + (1 - v) - 1.78);
        return [
          mix(-1.42, 1.42, u) - roh * 0.5,
          0.02 + 0.26 * zz(u) * (1 - 0.25 * v) + 0.02 * Math.sin(v * 5 + u * 7) + roh * 0.9,
          mix(0.98, -0.98, v) - roh * 0.4
        ];
      },
      80,
      30,
      { th: 0.012 }
    ),
    pm
  );
  // dvoubarevná tužka
  const t = sub(a, [0.42, 0.34, 0.66], [0, 0.42, 0.02]);
  put(t, rot('.06 -.62, .066 0', 6), pmet('#b5281a', { ru: 0, wm: 0, wc: '#caa46a', w: 0.3 }), [0, 0, 0], [0, 0, PI / 2]);
  put(t, rot('.066 0, .06 .62', 6), pmet('#2a4a94', { ru: 0, wm: 0, wc: '#caa46a', w: 0.3 }), [0, 0, 0], [0, 0, PI / 2]);
  for (const s of [-1, 1]) {
    put(t, rot('.06 0, .022 .15', 12), ash({ c: '#d6b07a' }), [s * 0.62, 0, 0], [0, 0, (-s * PI) / 2]);
    put(t, rot('.022 0, 0 .06', 10), M({ c: s > 0 ? '#c02a1c' : '#2a4a94', r: 0.5 }), [s * 0.77, 0, 0], [0, 0, (-s * PI) / 2]);
  }
  return { g, v: { az: 0, el: 52 } };
};

I.kazeta = () => {
  const g = grp(),
    a = lay(g, 12, 0.2, 4, [0, 0, 0]),
    pl0 = plast('#2b2c2f', { w: 0.35, wc: '#8d8a82', d: 0.5, sc: 0.6 });
  put(
    a,
    ext(`M -1.2 -.7 Q -1.2 -.77 -1.13 -.77 L 1.13 -.77 Q 1.2 -.77 1.2 -.7 L 1.2 .7 Q 1.2 .77 1.13 .77 L -1.13 .77 Q -1.2 .77 -1.2 .7 Z`, 0.26, 0.035),
    pl0
  );
  put(a, ext('M -.86 -.765 L .86 -.765 L .78 -.4 L -.78 -.4 Z', 0.36, 0.03), pl0);
  for (const x of [-0.62, -0.2, 0.2, 0.62]) put(a, cyl(0.055, 0.02, 0, { seg: 22 }), dira, [x, -0.6, 0.176], [PI / 2, 0, 0]);
  for (const [x, y] of [
    [-1.08, 0.65],
    [1.08, 0.65],
    [-1.08, -0.65],
    [1.08, -0.65],
    [0, -0.47]
  ]) {
    put(a, cyl(0.055, 0.02, 0.006, { seg: 20 }), chrome, [x, y, y === -0.47 ? 0.182 : 0.133], [PI / 2, 0, 0]);
    put(a, kv(0.08, 0.014, 0.01), dira, [x, y, y === -0.47 ? 0.193 : 0.143], [0, 0, x + y]);
  }
  // štítek s ručním nápisem a okénkem
  const T = cnv(1500, 760, (c, w, h) => {
    c.fillStyle = '#ddd3b8';
    c.beginPath();
    c.roundRect(0, 0, w, h, 34);
    c.fill();
    c.fillStyle = '#c0392b';
    c.fillRect(0, h - 214, w, 70);
    c.fillStyle = '#23548c';
    c.fillRect(0, h - 144, w, 40);
    txt(c, '1', 88, 116, 170, '#c0392b', { f: F.r });
    txt(c, 'МК-60', w - 150, 60, 74, '#2a2622', { f: F.r });
    txt(c, 'ГОСТ 20492   Ц. 4 р.', w / 2, h - 50, 58, '#2a2622', { f: F.n, w: 700, sp: 3 });
    c.strokeStyle = 'rgba(60,60,80,.45)';
    c.lineWidth = 4;
    for (const y of [176, 300]) {
      c.beginPath();
      c.moveTo(190, y);
      c.lineTo(w - 60, y);
      c.stroke();
    }
    txt(c, 'Песни у костра', 720, 128, 178, '#1f3f92', { f: RUKA, rot: -0.025, max: 1020 });
    txt(c, 'лето 84', 1150, 262, 110, '#1f3f92', { f: RUKA, rot: -0.03 });
    age(c, w, h, 12, { st: 2, scr: 10, fade: 0.35, edge: 0.3 });
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.roundRect(w / 2 - 480, 320, 960, 214, 107);
    c.fill();
  });
  put(a, pl(0, 0.12, 2.1, 1.06, 0.1335), label(T));
  // okénko s cívkami
  put(a, pl(0, 0.0, 1.3, 0.31, 0.1322), M({ c: '#17130f', r: 0.12, coat: 1, coatR: 0.04, va: 0.1, d: 0 }));
  put(
    a,
    ext('M -.24 -.13 L .24 -.13 L .24 .13 L -.24 .13 Z', 0.02, 0.004),
    M({ c: '#4a2c1a', r: 0.25, coat: 0.8, coatR: 0.05, b: 14, bs: 60, ba: 0.1 }),
    [0, 0, 0.128]
  );
  for (const x of [-0.44, 0.44]) {
    put(a, rot('.09 0, .15 0 .01, .15 .03 .01, .09 .03', 36), plast('#e9e3d2'), [x, 0, 0.12], [PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) put(sub(a, [x, 0, 0.135], [0, 0, (i * TAU) / 6 + 0.2]), kv(0.05, 0.035, 0.03), plast('#e9e3d2'), [0.075, 0, 0]);
  }
  return { g, v: { az: 0, el: 60 } };
};

I.vysilacka = () => {
  const g = grp(),
    ol = pmet('#4b5236', { w: 0.72, ru: 0.12, sc: 0.8, wc: '#a9a797' }),
    ce = bake('#1d1b19', { w: 0.35 });
  // pouzdro se zesíleným víkem a gumovými rohy
  put(g, rbox(1.16, 1.62, 0.56, 0.09, 4), ol, [0, 0.83, 0]);
  put(g, rbox(1.2, 0.2, 0.6, 0.07, 3), ol, [0, 1.56, 0]);
  put(g, rbox(1.22, 0.16, 0.62, 0.07, 3), rubber('#2a2926'), [0, 0.1, 0]);
  // mřížka reproduktoru, stupnice, štítek
  const z = 0.284;
  put(g, rbox(0.86, 0.62, 0.03, 0.012), ce, [-0.04, 1.08, z]);
  for (let i = 0; i < 6; i++) put(g, kv(0.74, 0.034, 0.02), dira, [-0.04, 0.86 + i * 0.088, z + 0.012]);
  const T = cnv(1000, 560, (c, w, h) => {
    c.fillStyle = '#c9c2a4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2b2a22';
    c.lineWidth = 12;
    c.strokeRect(18, 18, w - 36, h - 36);
    txt(c, 'СИНИЦА-3', w / 2, 150, 190, '#2b2a22', { f: F.r, max: 860 });
    txt(c, 'РАДИОСТАНЦИЯ  ПЕРЕНОСНАЯ', w / 2, 298, 74, '#2b2a22', { f: F.n, w: 700, max: 880 });
    txt(c, '№ 40417   1978 г.   12 В', w / 2, 420, 88, '#8c2a1c', { f: F.m, max: 860 });
    age(c, w, h, 5, { st: 2, scr: 26, fade: 0.4, edge: 0.4 });
  });
  put(g, pl(-0.04, 0.5, 0.86, 0.46, z + 0.004), label(T, { m: 0.3, b: 0 }));
  for (const [x, y] of [
    [-0.43, 0.31],
    [0.35, 0.31],
    [-0.43, 0.69],
    [0.35, 0.69]
  ])
    put(g, sph(0.022, 10), steel, [x, y, z + 0.004]);
  // knoflíky, kontrolka, anténa, tlačítko na boku
  const kn = '0 0, .13 0 .01, .13 .05 .01, .11 .06, .1 .2 .025, 0 .2';
  for (const [x, r] of [
    [0.36, 0.5],
    [0.02, -0.4]
  ]) {
    put(g, rot(kn, 26), ce, [x, 1.66, 0.02]);
    put(g, kv(0.02, 0.012, 0.1), M({ c: '#e8e0c8', r: 0.6 }), [x + Math.sin(r) * 0.05, 1.862, 0.02 + Math.cos(r) * 0.05], [0, r, 0]);
  }
  put(g, sph(0.05, 18), M({ c: '#5a0d08', e: '#ff3a20', ei: 1.6, r: 0.2, coat: 0.8, coatR: 0.05, d: 0 }), [0.46, 1.5, 0.29]);
  put(
    g,
    rot('0 0, .1 0 .01, .1 .1 .01, .075 .13 .02, .07 .3 .03, .05 .34, .044 1.0, .05 1.02 .01, .05 1.1 .03, 0 1.12', 26),
    rubber('#262422', { b: 10, bs: 30, ba: 0.25 }),
    [-0.4, 1.66, 0.02]
  );
  put(g, rbox(0.07, 0.46, 0.26, 0.03), rubber('#8e2a1c', { wc: '#c98a70' }), [-0.6, 1.02, 0.02]);
  // popruh přes bok
  put(
    g,
    tah(
      '.6 1.5 .02, .74 1.52 .04, .9 1.28 .1, .96 .8 .16, .86 .3 .26, .72 .05 .46, .5 .04 .62, .3 .04 .66',
      rect(0.13, 0.03, 0.3),
      { up: [0.35, 0.3, 1], tw: (t: number) => 1.2 * t },
      70
    ),
    cloth('#6d6644', { b: 3, bs: 80, ba: 0.25, d: 0.5 })
  );
  put(g, rbox(0.06, 0.12, 0.2, 0.02), steel, [0.61, 1.5, 0.02]);
  return { g, v: { az: 22, el: 20 } };
};

I.petrolejka = () => {
  const g = grp(),
    pm = pmet('#2d5a55', { w: 0.75, ru: 0.28, sc: 0.8, d: 0.6 }),
    dr = raw({ c: '#8b8c8a', ru: 0.25 });
  // nádržka s plnicím hrdlem, hořák, talíř
  put(g, rot('0 0, .7 0 .03, .74 .04 .03, .74 .34 .1, .5 .46 .08, .3 .5 .03, .27 .56, 0 .56', 72), pm);
  put(g, rot('.735 .12, .755 .14 .01, .735 .16', 72), pm);
  put(g, rot('0 0, .12 0 .01, .12 .1 .02, 0 .1', 20), brass, [0.36, 0.4, 0.36], [0.35, 0, -0.35]);
  put(g, rot('.24 .5, .27 .54 .02, .27 .64 .02, .4 .66 .02, .42 .7 .02, .3 .72 .02, .16 .72, .13 .82 .02, 0 .82', 54), brass);
  // trubky rámu
  for (const s of [-1, 1])
    put(
      g,
      tah(
        `${s * 0.6} .28 0, ${s * 0.76} .5 0, ${s * 0.78} 1.0 0, ${s * 0.76} 1.5 0, ${s * 0.6} 1.86 0, ${s * 0.3} 1.98 0, ${s * 0.12} 1.98 0`,
        0.068,
        { rs: 14 },
        50
      ),
      pm
    );
  // sklo, drátěný koš
  const sk = '.29 .72, .3 .76 .02, .5 1.02 .2, .5 1.18 .2, .33 1.56 .06, .31 1.62';
  put(g, rot(sk, 60), glass('#fff2d8', { r: 0.03 }));
  for (const y of [0.98, 1.26]) put(g, tor(0.53, 0.018, 60, 8), dr, [0, y, 0], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) for (const y of [0.98, 1.26]) put(g, tah(`${s * 0.52} ${y} 0, ${s * 0.78} ${y} 0`, 0.018, { rs: 8 }, 2), dr);
  // komínek a závěsné oko
  put(
    g,
    rot('.33 1.58, .38 1.6 .02, .38 1.7 .02, .28 1.76 .02, .28 1.9 .02, .34 1.93 .02, .32 2.02 .03, .2 2.12 .04, .08 2.15 .02, .08 2.2, 0 2.2', 54),
    pm
  );
  for (let i = 0; i < 10; i++) put(sub(g, [0, 0, 0], [0, (i * TAU) / 10, 0]), rbox(0.05, 0.09, 0.02, 0.008), dira, [0, 1.83, 0.279]);
  put(
    g,
    tah('-.8 1.44 0, -.86 1.5 .02, -.74 2.0 .16, -.4 2.42 .3, 0 2.54 .34, .4 2.42 .3, .74 2.0 .16, .86 1.5 .02, .8 1.44 0', 0.026, { rs: 10 }, 60),
    dr
  );
  put(g, rot('.05 -.2, .06 -.18 .02, .06 .18 .02, .05 .2', 16), ash(), [0, 2.54, 0.34], [0, 0, PI / 2]);
  // plochý plamen
  const fl = (k: number) =>
    sdf(
      (x, y, z) =>
        sd.u(
          sd.ell(x, y - 0.12 * k, z, 0.15 * k, 0.14 * k, 0.06 * k),
          sd.cap(x - 0.03 * Math.sin(y * 9), y, z, [0, 0.12 * k, 0], [0, 0.42 * k, 0], 0.1 * k, 0.006),
          0.05
        ),
      [-0.2, -0.04, -0.14, 0.2, 0.5, 0.14],
      40
    );
  put(g, fl(1), M({ c: '#000', r: 1, e: '#ff9a2e', ei: 2.4, al: 0.55, d: 0, va: 0 }), [0, 0.8, 0]);
  put(g, fl(0.62), M({ c: '#000', r: 1, e: '#ffdc86', ei: 5, d: 0, va: 0 }), [0, 0.82, 0]);
  return { g, v: { az: 16, el: 14, key: 0.8, q: 1.8, pt: { p: [0, 1.06, 0.05], c: '#ffa84e', i: 1.5 } } as any };
};

I.svarecka = () => {
  const g = grp(),
    pm = pmet('#2f5d78', { w: 0.7, ru: 0.22, sc: 0.8, d: 0.6 }),
    tm = pmet('#24282c', { w: 0.6, ru: 0.12 }),
    ka = rubber('#2a2927', { sh: 0.14, wc: '#6d6a62' });
  // skříň s víkem, madlem a kolečky
  put(g, rbox(1.7, 1.24, 1.14, 0.08, 4), pm, [0, 0.8, 0]);
  put(g, rbox(1.76, 0.12, 1.2, 0.05), tm, [0, 1.44, 0]);
  put(g, rbox(1.76, 0.1, 1.2, 0.04), tm, [0, 0.2, 0]);
  put(g, tah('-.5 1.46 0, -.5 1.66 0, -.38 1.76 0, .38 1.76 0, .5 1.66 0, .5 1.46 0', 0.052, { rs: 14 }), tm);
  for (const s of [-1, 1]) {
    put(
      g,
      rot('.05 -.07, .19 -.07 .02, .21 -.04 .02, .21 .04 .02, .19 .07 .02, .05 .07', 40),
      rubber('#232220'),
      [s * 0.8, 0.21, -0.42],
      [0, 0, PI / 2]
    );
    put(g, rbox(0.12, 0.17, 0.14, 0.03), tm, [s * 0.72, 0.085, 0.46]);
  }
  // větrací štěrbiny, stupnice s knoflíkem, štítek
  for (let i = 0; i < 6; i++) put(g, rbox(0.03, 0.05, 0.72, 0.012), dira, [0.846, 0.62 + i * 0.12, 0]);
  const T = cnv(1300, 760, (c, w, h) => {
    c.fillStyle = '#d3ccb4';
    c.beginPath();
    c.roundRect(0, 0, w, h, 40);
    c.fill();
    txt(c, 'СВАРКА', w * 0.3, 130, 190, '#a3271b', { f: F.r, max: 640 });
    txt(c, 'ТРАНСФОРМАТОР', w * 0.3, 270, 90, '#26231d', { f: F.o, w: 600, max: 640 });
    txt(c, 'ТС-125   220 В', w * 0.3, 390, 96, '#26231d', { f: F.m, max: 640 });
    c.fillStyle = '#e3b21c';
    c.beginPath();
    c.moveTo(w * 0.3, 470);
    c.lineTo(w * 0.3 + 140, 710);
    c.lineTo(w * 0.3 - 140, 710);
    c.fill();
    c.fillStyle = '#26231d';
    c.beginPath();
    for (const [x, y] of [
      [14, 520],
      [-44, 612],
      [-6, 612],
      [-26, 690],
      [46, 588],
      [8, 588],
      [34, 520]
    ])
      c.lineTo(w * 0.3 + x, y);
    c.fill();
    const X = w * 0.775,
      Y = h * 0.52;
    c.lineWidth = 44;
    for (const [a, b, q] of [
      [2.4, 4.0, '#4f7a3a'],
      [4.0, 5.5, '#d3a11c'],
      [5.5, 7.0, '#b3301e']
    ] as const) {
      c.strokeStyle = q;
      c.lineCap = 'butt';
      c.beginPath();
      c.arc(X, Y, 222, a, b);
      c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = 2.4 + (i * 4.6) / 5;
      txt(c, String(40 + i * 17), X + Math.cos(a) * 296, Y + Math.sin(a) * 296, 62, '#26231d', { f: F.o, w: 600 });
    }
    age(c, w, h, 14, { st: 2, scr: 30, fade: 0.35, edge: 0.4 });
  });
  put(g, pl(0, 0.95, 1.46, 0.82, 0.573), label(T, { b: 0 }));
  put(g, rot('0 0, .17 0 .01, .17 .04 .01, .13 .05, .12 .16 .03, 0 .16', 32), bake('#1c1917'), [0.4, 0.935, 0.575], [PI / 2, 0, 0]);
  put(g, rbox(0.035, 0.2, 0.02, 0.006), M({ c: '#e9e2ce', r: 0.5 }), [0.44, 0.99, 0.735], [0, 0, -0.7]);
  // svorky, kabely, kleště na elektrodu a zemnicí svěrka
  for (const [x, c] of [
    [-0.45, '#a3271b'],
    [0.45, '#26231f']
  ] as const) {
    put(g, rot('.0 0, .13 0 .01, .13 .06 .02, .07 .07, .07 .16 .01, 0 .16', 28), bake(c, { w: 0.3 }), [x, 0.4, 0.56], [PI / 2, 0, 0]);
    put(g, cyl(0.036, 0.12, 0.01, { seg: 16 }), brass, [x, 0.4, 0.77], [PI / 2, 0, 0]);
  }
  put(
    g,
    tah(
      '-.45 .4 .74, -.5 .3 .92, -.74 .09 1.12, -1.16 .07 1.2, -1.42 .07 .92, -1.2 .07 .66, -.9 .08 .86, -.76 .08 1.3, -.44 .1 1.5',
      0.062,
      { rs: 12 },
      80
    ),
    ka
  );
  put(g, tah('.45 .4 .74, .52 .3 .94, .8 .09 1.04, 1.2 .07 .86, 1.44 .07 .5, 1.5 .07 .1', 0.062, { rs: 12 }, 60), ka);
  const d = sub(g, [-0.46, 0.13, 1.5], [0, -0.16, 0.1]);
  put(
    d,
    rot('0 0, .06 0, .085 .05 .02, .095 .3, .085 .52 .02, .13 .54 .02, .13 .58 .02, .07 .6, 0 .6', 26),
    bake('#8e2a1c'),
    [0, 0, 0],
    [0, 0, -PI / 2]
  );
  put(d, rbox(0.34, 0.07, 0.08, 0.015), brass, [0.76, 0.03, 0]);
  put(d, rbox(0.3, 0.05, 0.07, 0.012), brass, [0.76, -0.05, 0], [0, 0, 0.1]);
  put(d, tah('.86 -.01 0, 1.0 .42 .16', 0.026, { rs: 10 }, 2), steel);
  put(d, tah('.88 .06 .02, 1.13 .82 .31', 0.038, { rs: 12 }, 2), M({ c: '#8d8b80', r: 0.95, b: 1, bs: 40, ba: 0.2 }));
  return { g, v: { az: 24, el: 25 } };
};

I.pila = () => {
  const g = grp(),
    a = lay(g, 33, 0.09, 0, [0, 0.12, 0]),
    pm = pmet('#a8301c', { w: 0.7, ru: 0.2, sc: 0.8 });
  // trubkový oblouk
  put(
    a,
    tah('-1.4 -.5 0, -1.5 -.2 0, -1.42 .2 0, -1.1 .56 0, -.5 .76 0, .2 .8 0, .86 .66 0, 1.28 .3 0, 1.42 -.1 0, 1.42 -.5 0', 0.072, { rs: 18 }, 90),
    pm
  );
  // rukojeť a napínací páčka
  put(a, tah('-1.49 -.3 0, -1.49 -.02 0, -1.36 .28 0, -1.16 .5 0', 0.098, { rs: 18, cap: 'round' }), rubber('#23221f', { b: 10, bs: 24, ba: 0.3 }));
  put(a, tah('-1.36 -.46 .05, -1.2 -.2 .06, -1.08 .06 .06, -1.02 .34 .05', rect(0.07, 0.03, 0.3), { up: [0, 0, 1] }), raw({ ru: 0.2 }));
  // list s trojúhelníkovými zuby
  let zu = 'M -1.52 -.5 L -1.52 -.62 L -1.4 -.64';
  for (let i = 0; i < 24; i++) {
    const x = -1.38 + i * 0.115;
    zu += i % 6 === 5 ? ` L ${x + 0.03} -.6 L ${x + 0.085} -.6 L ${x + 0.115} -.65` : ` L ${x + 0.052} -.76 L ${x + 0.115} -.65`;
  }
  put(a, ext(zu + ' L 1.52 -.62 L 1.52 -.5 Q 0 -.47 -1.52 -.5 Z', 0.03, 0.006), raw({ c: '#c3c5c5', ru: 0.22, w: 0.4, r: 0.26 }));
  for (const s of [-1, 1]) {
    put(a, cyl(0.075, 0.2, 0.02, { seg: 6 }), steel, [s * 1.42, -0.54, 0], [PI / 2, 0, 0]);
    put(a, cyl(0.036, 0.26, 0.012, { seg: 16 }), brass, [s * 1.42, -0.54, 0], [PI / 2, 0, 0]);
  }
  return { g, v: { az: 0, el: 60 } };
};

I.film = () => {
  const g = grp(),
    ce = pmet('#232326', { w: 0.45, ru: 0.02, coat: 0.6 }),
    R = 0.52,
    H = 1.12;
  // kazetka s papírovým štítkem
  const T = cnv(1600, 640, (c, w, h) => {
    c.fillStyle = '#d8a81e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d2a4a';
    c.fillRect(0, h * 0.62, w, h * 0.38);
    txt(c, 'ФОТО', w * 0.46, h * 0.32, 230, '#1d2a4a', { f: F.r, max: 470 });
    txt(c, '65 · 36 кадров', w * 0.46, h * 0.79, 104, '#ecdcae', { f: F.n, w: 700, max: 450 });
    age(c, w, h, 6, { st: 1, scr: 40, fade: 0.25, edge: 0.3, holes: 4 });
  });
  const k = sub(g, [-0.02, 0, 0.42]);
  put(
    k,
    rot(
      `0 .03, .2 .03, .2 0 .01, ${R - 0.05} 0 .02, ${R + 0.02} .02 .02, ${R + 0.02} .09 .02, ${R} .1, ${R} ${H - 0.1}, ${R + 0.02} ${H - 0.09} .02, ${R + 0.02} ${H - 0.02} .02, ${R - 0.05} ${H} .02, .26 ${H} .01, .24 ${H - 0.03}, 0 ${H - 0.03}`,
      72
    ),
    ce
  );
  put(k, rot(`${R + 0.006} .12, ${R + 0.006} ${H - 0.12}`, 72, { a0: -2.2, arc: 4.4 }), label(T, { b: 0 }));
  put(k, rot('0 0, .15 0 .01, .15 .2 .02, .1 .2 .01, .1 .08, 0 .08', 30), bake('#1f1c1a'), [0, H - 0.05, 0]);
  put(k, kv(0.22, 0.05, 0.04), bake('#1f1c1a'), [0, H + 0.08, 0]);
  // vyčnívající film s perforací
  const P = cnv(1600, 560, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, w, 0);
    q.addColorStop(0, '#5a4636');
    q.addColorStop(1, '#8a7560');
    c.fillStyle = q;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(40,30,26,.55)';
    for (let i = 0; i < 4; i++) c.fillRect(60 + i * 390, 110, 350, h - 220);
    txt(c, '12', 240, 38, 40, '#e0b050', { f: F.o });
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++)
      for (const y of [30, h - 78]) {
        c.beginPath();
        c.roundRect(18 + i * 61.5, y, 34, 48, 8);
        c.fill();
      }
    c.fillRect(w - 420, 0, 420, 210);
  });
  put(
    k,
    surf(
      (() => {
        const L = cr(bod('.36 0 .36, .62 0 .42, .96 0 .34, 1.24 0 .08, 1.36 0 -.3, 1.26 0 -.62, 1.02 0 -.72, .86 0 -.56, .9 0 -.38'), 80);
        return (u: number, v: number) => {
          const p = L[Math.round(u * 80)];
          return [p.x, 0.12 + v * (H - 0.24) + 0.1 * u * u, p.z] as P3;
        };
      })(),
      80,
      3,
      { th: 0.008 }
    ),
    label(P, { r: 0.14, coat: 0.8, coatR: 0.05, b: 0, va: 0.1, d: 0.1 })
  );
  put(k, rbox(0.2, H - 0.1, 0.07, 0.02), ce, [0.36, H / 2, 0.38], [0, -0.2, 0]);
  // papírová krabička
  const K = (s: number) =>
    cnv(700, 1000, (c, w, h) => {
      c.fillStyle = s ? '#c99a1a' : '#d8a81e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1d2a4a';
      c.fillRect(0, 0, w, 250);
      c.fillStyle = '#b3301e';
      c.fillRect(0, 250, w, 40);
      txt(c, 'ФОТО', w / 2, 130, 190, '#ecdcae', { f: F.r, max: 600 });
      txt(c, '65', w / 2, 500, 330, '#1d2a4a', { f: F.r });
      txt(c, 'ПЛЁНКА НЕГАТИВНАЯ', w / 2, 730, 92, '#1d2a4a', { f: F.n, w: 700, max: 600 });
      txt(c, 'ГОСТ 24876   Ц. 35 коп.', w / 2, 870, 74, '#1d2a4a', { f: F.n, max: 600 });
      age(c, w, h, 31 + s, { st: 2, scr: 26, fade: 0.35, edge: 0.45 });
    });
  const b = sub(g, [-0.72, 0, -0.52], [0, 0.42, 0]);
  put(b, rbox(1.0, 1.42, 1.0, 0.02), label(K(0), { b: 5, bs: 5, ba: 0.08 }), [0, 0.71, 0]);
  put(b, rbox(0.98, 0.03, 0.98, 0.012), pmet('#1d2a4a', { ru: 0, wm: 0, wc: '#cfc3a0', w: 0.6 }), [0, 1.42, 0]);
  return { g, v: { az: 18, el: 24 } };
};

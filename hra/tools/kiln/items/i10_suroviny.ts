// Suroviny na jídlo a pití, léky do lékárny.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, alu, wood, cloth, glass, liquid, label, paper, paint as pmet, leather, rubber } from './mats';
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
  puff,
  round,
  warp,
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
  merge,
  move,
  d2,
  hitS,
  roll,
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
  type P3,
  type P2,
  type Geo,
  type Ctx
} from './kit';
import { lay } from './i04_zbrane';
import { blob } from './i01_jidlo';

/** Obarví plochu podle jejích UV (žilky, proužky, stárnutí). */
export const uvc = (g: Geo, f: (u: number, v: number) => string | P3) => {
  const t = g.attributes.uv;
  return paint(g, (_x, _y, _z, i) => f(t.getX(i), t.getY(i)));
};
/** List rostliny podél křivky: W šířka, tvar po délce, lo = prohnutí do žlábku, vl = zvlnění kraje. */
export const list = (
  P: P3[],
  W: number,
  o: { up?: P3; lo?: number; vl?: number; f?: number; tv?: (t: number) => number; n?: number; s?: number } = {}
) => {
  const n = o.n ?? 22,
    C = cr(P, n),
    U = new THREE.Vector3(...(o.up ?? [0, 0, 1])),
    tv = o.tv ?? ((t: number) => Math.pow(Math.sin(Math.pow(t, 0.75) * PI), 0.8));
  return surf(
    (u, v) => {
      const i = Math.round(v * n),
        T = C[Math.min(n, i + 1)]
          .clone()
          .sub(C[Math.max(0, i - 1)])
          .normalize(),
        S = new THREE.Vector3().crossVectors(T, U).normalize(),
        N = new THREE.Vector3().crossVectors(S, T),
        e = (u - 0.5) * 2,
        w = W * tv(v),
        r = (o.vl ?? 0.12) * w * Math.abs(e) * e * e * Math.sin(v * (o.f ?? 26) + (o.s ?? 0) + (e > 0 ? 1.3 : 0)),
        p = C[i].clone().addScaledVector(S, e * w * (1 + 0.12 * Math.sin(v * 31 + (e > 0 ? 2 : 0)) * Math.abs(e)));
      p.addScaledVector(N, (o.lo ?? 0.25) * w * Math.abs(e) + r);
      return [p.x, p.y, p.z];
    },
    10,
    n,
    { th: 0.007, cr: 60 }
  );
};
/** Potisk plechovky, sklenice nebo tuby: pás na válci o poloměru R(y), střed natočený o a0. */
export const pas = (
  R: number | ((y: number) => number),
  a: number,
  y0: number,
  y1: number,
  o: { a0?: number; n?: number; m?: number; roh?: number } = {}
) =>
  surf(
    (u, v) => {
      const t = (u - 0.5) * a + (o.a0 ?? 0),
        y = mix(y0, y1, v),
        r = (typeof R === 'number' ? R : R(y)) + 0.004 + (o.roh ?? 0) * ss(0.88, 1, u) * ss(0.5, 1, v);
      return [Math.sin(t) * r, y, Math.cos(t) * r];
    },
    o.n ?? 60,
    o.m ?? 8
  );
/** Roj kopií jednoho tvaru slitý do jedné sítě: f(i) → [poloha, natočení, měřítko]. */
export const roj = (g: Geo, n: number, f: (i: number) => [P3, P3, number | P3]): Geo =>
  merge(Array.from({ length: n }, (_, i) => move(g.clone(), ...f(i))));
/** Obvod zaobleného obdélníku podle délky: u 0..1, začíná uprostřed přední stěny (z+) a jde doprava. */
export const obvod = (W: number, D: number, r: number) => {
  const a = W / 2 - r,
    b = D / 2 - r,
    q = (r * PI) / 2,
    L = 4 * (a + b + q),
    oblouk = (x: number, z: number, t: number): P2 => [x + r * Math.sin(t), z + r * Math.cos(t)];
  return (u: number): P2 => {
    let s = (u - Math.floor(u)) * L;
    if (s < a) return [s, D / 2];
    if ((s -= a) < q) return oblouk(a, b, s / r);
    if ((s -= q) < 2 * b) return [W / 2, b - s];
    if ((s -= 2 * b) < q) return oblouk(a, -b, PI / 2 + s / r);
    if ((s -= q) < 2 * a) return [a - s, -D / 2];
    if ((s -= 2 * a) < q) return oblouk(-a, -b, PI + s / r);
    if ((s -= q) < 2 * b) return [-W / 2, -b + s];
    if ((s -= 2 * b) < q) return oblouk(-a, b, 1.5 * PI + s / r);
    return [-a + s - q, D / 2];
  };
};
/** Sazba novin: titulek a šedé sloupce řádků. */
export const sazba = (c: Ctx, w: number, h: number, titul: string, seed: number, barva = '#2b2620') => {
  const r = rng(seed);
  txt(c, titul, w * 0.5, h * 0.085, h * 0.13, barva, { f: F.r, max: w * 0.86 });
  c.fillStyle = barva;
  c.fillRect(w * 0.04, h * 0.17, w * 0.92, h * 0.008);
  for (let k = 0; k < 4; k++) {
    const x = w * (0.045 + k * 0.232),
      W = w * 0.205;
    for (let y = h * 0.205; y < h * 0.96; y += h * 0.021) {
      if (r.ch(0.05)) {
        y += h * 0.012;
        c.globalAlpha = 0.85;
        c.fillRect(x, y, W * r.f(0.6, 0.95), h * 0.02);
        y += h * 0.026;
      }
      c.globalAlpha = r.f(0.42, 0.62);
      c.fillRect(x, y, W * (r.ch(0.12) ? r.f(0.3, 0.8) : 1), h * 0.0085);
    }
  }
  c.globalAlpha = 1;
};

I.maso = () => {
  const g = grp(),
    q = sub(g, [0, 0, 0], [0, 0.5, 0]);
  // zmačkaný list novin
  const T = cnv(1200, 1000, (c, w, h) => {
    c.fillStyle = '#d3c8a6';
    c.fillRect(0, 0, w, h);
    sazba(c, w, h, 'СЕЛЬСКИЕ ВЕСТИ', 5);
    age(c, w, h, 15, { st: 5, scr: 0, fade: 0.4, edge: 0.6, fold: 4 });
    c.globalCompositeOperation = 'multiply';
    for (const [x, y, k] of [
      [0.42, 0.55, 300],
      [0.7, 0.66, 210],
      [0.28, 0.76, 190]
    ])
      blot(c, w * x, h * y, k, 'rgba(150,40,28,.62)', x * 9, 0.4);
  });
  put(
    q,
    surf(
      (u, v) => {
        const x = (u - 0.5) * 2.2,
          z = (0.5 - v) * 1.85,
          e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2;
        return [
          x + 0.05 * Math.sin(z * 4),
          0.012 + 0.2 * ss(0.62, 1, e) * (0.3 + n3(x * 1.7 + 3, z * 1.7)) + 0.05 * rd(x * 1.6, z * 1.9, 2) * ss(0.3, 0.7, e),
          z + 0.05 * Math.sin(x * 3)
        ];
      },
      70,
      56,
      { th: 0.01, cr: 22 }
    ),
    M({ c: '#fff', tex: T, tm: 1, r: 0.9, va: 0.15, b: 5, bs: 7, ba: 0.14, d: 0.25 })
  );
  // flák: řez nahoře, tuk jen po zadní straně, mramorování
  const D = d2(
      'M -.95 -.1 C -1.02 .3 -.72 .62 -.3 .66 C .15 .7 .55 .62 .8 .36 C 1.0 .12 .95 -.2 .7 -.4 C .42 -.6 .2 -.42 -.1 -.5 C -.5 -.62 -.9 -.5 -.95 -.1 Z',
      0.2,
      160
    ),
    sev = (x: number, y: number) => Math.abs(Math.hypot(x + 0.72, (y + 0.5) * 1.05) - 0.92 - 0.06 * Math.sin(y * 7)),
    f = (x: number, y: number, z: number) =>
      sd.i(
        D(x, y) + 0.06 * (fb(x * 3, y * 3, z * 5, 3) - 0.5),
        Math.abs(z) - 0.27 - 0.07 * (fb(x * 2.4 + 4, y * 2.4, 1, 2) - 0.5) + 0.014 * ss(0.05, 0, sev(x, y)),
        0.15
      );
  const s = sub(q, [-0.12, 0.31, 0.0], [-PI / 2, 0, 0]);
  put(
    s,
    sdf(f, [-1.15, -0.8, -0.38, 1.1, 0.85, 0.38], 116, {
      col: (x, y, z, _nx, _ny, nz) => {
        const d = D(x, y),
          tl = -0.03 + 0.17 * ss(-0.35, 0.5, y - x * 0.35),
          tuk = ss(-tl - 0.025, -tl + 0.015, d + 0.05 * (fb(x * 7, y * 7, 3, 2) - 0.5)),
          mr = ss(0.925, 0.98, rd(x * 3.4 + 1.8 * fb(x * 2, y * 2, 5, 2), y * 4.6, 2)) * 0.6,
          sv = ss(0.034, 0.008, sev(x, y) + 0.02 * (n3(x * 12, y * 12) - 0.5)),
          m = mixc('#ad2c26', '#6f110e', ss(0.3, 0.75, fb(x * 3.2, y * 8, z * 4, 3)));
        return mixc(mixc(m, '#efd9bd', cl(Math.max(tuk, nz > 0.3 ? Math.max(mr, sv) : 0))), '#6b0f0d', (1 - Math.abs(nz)) * 0.45 * (1 - tuk));
      }
    }),
    M({ c: '#fff', r: 0.3, coat: 0.7, coatR: 0.13, va: 0.2, b: 4, bs: [20, 20, 20], ba: 0.1, d: 0 })
  );
  // žebro trčí ven
  put(
    s,
    sdf(
      (x, y, z) => {
        let d = sd.cap(x, y, z * 1.2, [0.5, -0.16, 0.02], [1.24, 0.3, 0.06], 0.135, 0.115);
        d = sd.u(d, sd.sph(x - 1.28, y - 0.42, z - 0.06, 0.155), 0.09);
        d = sd.u(d, sd.sph(x - 1.38, y - 0.25, z - 0.05, 0.145), 0.07);
        return d + 0.02 * (fb(x * 6, y * 6, z * 6, 2) - 0.5);
      },
      [0.35, -0.4, -0.2, 1.6, 0.65, 0.32],
      66,
      { col: (x, y) => mixc('#e9d9bb', '#b4553f', ss(0.98, 0.75, x + y * 0.2 + 0.12 * (n3(x * 9, y * 9) - 0.5))) }
    ),
    M({ c: '#fff', r: 0.5, coat: 0.25, coatR: 0.25, va: 0.25, b: 1, bs: 14, ba: 0.12, d: 0.35, dc: '#7a4a2c' })
  );
  return { g, v: { az: 0, el: 50 } };
};

/** Ploutev: paprsky z hřbetu A→B, délka L(u), směr se stáčí z úhlu a na b (stupně). */
const ploutev = (A: P2, B: P2, L: (u: number) => number, a: number, b: number, n: number, c1 = '#8f8a63', c2 = '#3d3f2a') =>
  uvc(
    surf(
      (u, v) => {
        const t = mix(a, b, u) * D2R,
          l = L(u) * v,
          z = 0.014 * Math.cos(u * n * TAU) * (1 - 0.6 * v) + 0.03 * v * Math.sin(u * 4);
        return [mix(A[0], B[0], u) + Math.cos(t) * l, mix(A[1], B[1], u) + Math.sin(t) * l, z];
      },
      n * 6,
      7,
      { th: 0.014 }
    ),
    (u, v) => mixc(mixc(c1, c2, 0.5 - 0.5 * Math.cos(u * n * TAU)), '#b3a97c', 0.35 * v)
  );

I.ryba = () => {
  const g = grp(),
    a = lay(g, 41, 0.2, 0, [1.5, 0, 0]),
    telo =
      'M 0 -.02 C .16 .1 .42 .29 .8 .38 C 1.2 .45 1.65 .36 2.05 .2 C 2.25 .12 2.4 .1 2.52 .1 L 2.52 -.1 C 2.35 -.12 2.15 -.17 1.9 -.25 C 1.5 -.39 1.05 -.44 .72 -.37 C .4 -.29 .14 -.17 0 -.02 Z',
    ob = round(0.23, 0.36),
    zab = (x: number, y: number) => x - 0.74 + 0.9 * (y + 0.02) ** 2,
    hub = (x: number, y: number) => y + 0.045 + 0.17 * x,
    h = (d: number, x: number, y: number) =>
      ob(d) -
      0.03 * Math.exp(-((zab(x, y) / 0.014) ** 2)) * ss(0.36, 0.28, Math.abs(y + 0.02)) -
      0.03 * Math.exp(-((hub(x, y) / 0.01) ** 2)) * ss(0.36, 0.3, x) +
      0.012 * ss(0.02, -0.05, zab(x, y)),
    D = d2(telo, 0.12),
    e = (x: number) => 0.4 * ss(-0.2, 0.75, x) * (1 - 0.74 * ss(1.05, 2.5, x)) + 0.02;
  put(
    a,
    puff(telo, h, 0.24, 190, {
      nz: 24,
      k: 0.006,
      col: (x: number, y: number, z: number) => {
        const q = y / e(x) + 0.18 * (n3(x * 7, y * 7, z * 4) - 0.5) - (z < 0 ? 0 : 0.05),
          pr = ss(0.42, 0.72, 0.5 + 0.5 * Math.sin(x * 17 + 2.2 * n3(x * 3, y * 5))) * ss(-0.35, 0.35, q) * ss(0.7, 0.85, x);
        let c = mixc(mixc('#efeadb', '#b9bcab', ss(-0.55, -0.1, q)), '#565a3c', ss(-0.05, 0.75, q));
        c = mixc(c, '#2f3320', pr * 0.75);
        if (zab(x, y) < 0) c = mixc(c, '#7d7648', 0.45 * ss(-0.5, 0.2, q));
        return mixc(c, '#2b2a1c', 0.7 * Math.exp(-((zab(x, y) / 0.018) ** 2)) + (x < 0.34 ? 0.8 * Math.exp(-((hub(x, y) / 0.012) ** 2)) : 0));
      }
    }),
    M({ c: '#fff', r: 0.3, m: 0.15, coat: 0.75, coatR: 0.14, va: 0.2, b: 6, bs: 30, ba: 0.16, d: 0.12 })
  );
  // oko
  const oz = h(-D(0.33, 0.115), 0.33, 0.115);
  put(a, sph(0.07, 24), M({ c: '#c9a640', r: 0.2, coat: 1, coatR: 0.05, d: 0.1 }), [0.33, 0.115, oz - 0.025], [0, 0, 0], [1, 1, 0.75]);
  put(a, sph(0.043, 20), M({ c: '#0c0b0a', r: 0.05, coat: 1, coatR: 0.03, d: 0 }), [0.33, 0.115, oz + 0.008], [0, 0, 0], [1, 1, 0.6]);
  // ploutve: ostnatá, měkká, řitní, břišní, ocas, prsní
  const pm = M({ c: '#fff', r: 0.42, coat: 0.4, coatR: 0.2, va: 0.25, d: 0.15 }),
    zl = ['#b99a64', '#7a5c38'] as const;
  put(
    a,
    ploutev([0.86, 0.36], [1.52, 0.35], u => (0.36 - 0.17 * u) * (0.72 + 0.28 * Math.cos(u * 9 * TAU)) * ss(-0.12, 0.1, u), 78, 58, 9),
    pm
  );
  put(
    a,
    ploutev([1.6, 0.32], [2.16, 0.14], u => 0.31 * (1 - 0.6 * u) * ss(-0.15, 0.12, u), 80, 35, 10),
    pm
  );
  put(
    a,
    ploutev([2.1, -0.16], [1.72, -0.28], u => 0.27 * (0.45 + 0.55 * u) * ss(1.12, 0.9, u), -32, -75, 7, ...zl),
    pm
  );
  put(
    a,
    ploutev([1.06, -0.38], [0.88, -0.38], u => 0.3 * (0.6 + 0.4 * u), -35, -62, 5, ...zl),
    pm
  );
  put(
    a,
    ploutev([2.48, 0.09], [2.48, -0.09], u => 0.6 - 0.2 * Math.sin(u * PI), 42, -42, 13),
    pm
  );
  put(
    a,
    ploutev([0.82, 0.0], [0.8, -0.12], u => 0.32 * (0.75 + 0.25 * Math.sin(u * PI)), -8, -38, 6, '#b7a26c', '#6d6040'),
    pm,
    [0, 0, 0.215],
    [0, -0.12, 0]
  );
  return { g, v: { az: 0, el: 63 } };
};

I.repa = () => {
  const g = grp(),
    r = rng(12),
    sl = M({ c: '#fff', r: 0.6, coat: 0.12, coatR: 0.3, va: 0.35, b: 1, bs: 24, ba: 0.16, d: 0.45, dc: '#5a452e' }),
    st = M({ c: '#a3244c', r: 0.4, coat: 0.35, coatR: 0.2, va: 0.35, b: 4, bs: 20, ba: 0.1, d: 0.2 }),
    lm = M({ c: '#fff', r: 0.5, coat: 0.3, coatR: 0.25, va: 0.35, b: 5, bs: 9, ba: 0.2, d: 0.2 });
  const repa = (p: P3, rr: P3, s: number, seed: number, L: [number, number, number][]) => {
    const h = sub(g, p, rr, s);
    put(
      h,
      sdf(
        (x, y, z) => {
          let d = sd.ell(x, y, z, 0.5, 0.44, 0.5);
          d = sd.u(d, sd.cap(x, y, z, [0, -0.36, 0], [0.1, -0.72, 0.16], 0.1, 0.012), 0.22);
          d = sd.u(d, sd.cap(x, y, z, [0, 0.4, 0], [0, 0.52, 0], 0.17, 0.15), 0.14);
          return d + 0.035 * (fb(x * 2.6 + seed, y * 2.6, z * 2.6, 3) - 0.5) + 0.006 * Math.sin(y * 60) * ss(0.24, 0.36, y);
        },
        [-0.6, -0.8, -0.6, 0.6, 0.62, 0.6],
        64,
        {
          col: (x, y, z) =>
            mixc(
              mixc('#7a1c3c', '#4a1026', ss(0.35, 0.7, fb(x * 3 + seed, y * 9, z * 3, 3))),
              '#7d6243',
              cl(0.8 * ss(-0.24, -0.5, y + 0.2 * (fb(x * 7, y * 7, z * 7, 2) - 0.5)) + 0.65 * ss(0.62, 0.75, fb(x * 4 + 9, y * 5, z * 4, 3)))
            )
        }
      ),
      sl
    );
    // řapíky a listy
    for (const [an, vy, od] of L) {
      const A: P3 = [Math.sin(an) * 0.07, 0.46, Math.cos(an) * 0.07],
        K = (t: number): P3 => [Math.sin(an) * (0.08 + od * t * t), 0.46 + vy * t - 0.12 * od * t * t, Math.cos(an) * (0.08 + od * t * t)],
        lo = { up: [Math.sin(an), 0.25, Math.cos(an)] as P3, lo: -0.2, vl: 0.3, f: 24, s: r() * 6 };
      put(h, sweep(cr([A, K(0.2), K(0.42), K(0.62)], 14), 0.046, { rs: 9, s: t => 1 - 0.45 * t }), st);
      put(
        h,
        uvc(list([K(0.36), K(0.55), K(0.78), K(1)], 0.2 * (0.8 + 0.4 * r()), lo), (u, v) => {
          const e = Math.abs(u - 0.5) * 2,
            z = Math.abs((((v * 9 - e * 2.2) % 1) + 1) % 1) < 0.22 ? 0.55 : 0;
          return mixc(mixc('#46682c', '#2f4a20', n3(u * 5, v * 9, seed + an)), '#b0325a', e < 0.14 ? 0.95 * (1 - v * 0.5) : z * (1 - e) * 0.9);
        }),
        lm
      );
    }
  };
  repa([-0.42, 0.5, -0.12], [0.1, 0.3, 0.2], 1, 2, [
    [-1.6, 1.25, 0.5],
    [-0.5, 1.35, 0.42],
    [0.5, 1.45, 0.3],
    [2.6, 1.4, 0.3],
    [-2.6, 1.3, 0.4]
  ]);
  repa([0.5, 0.42, 0.34], [-0.1, -0.4, -0.34], 0.86, 7, [
    [1.6, 1.25, 0.5],
    [0.6, 1.4, 0.45],
    [-0.4, 1.35, 0.3],
    [2.9, 1.5, 0.25]
  ]);
  return { g, v: { az: 6, el: 20 } };
};

/** Cop ze tří pramenů podél křivky. */
export const cop = (P: P3[], R: number, n: number, sirka = 0.6): Geo => {
  const N = n * 18,
    C = cr(P, N);
  return merge(
    [0, 1, 2].map(s =>
      sweep(
        C.map((p, i) => {
          const a = (i / N) * n * TAU + (s * TAU) / 3,
            T = C[Math.min(N, i + 1)]
              .clone()
              .sub(C[Math.max(0, i - 1)])
              .normalize(),
            S = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 0, 1)).normalize();
          return p
            .clone()
            .addScaledVector(S, R * Math.sin(a))
            .add(new THREE.Vector3(0, 0, R * 0.5 * Math.sin(2 * a)));
        }),
        R * sirka,
        { rs: 9, cap: 'round' }
      )
    )
  );
};

I.cibule = () => {
  const g = grp(),
    a = lay(g, 10, 0.34),
    r = rng(3),
    slama = M({ c: '#c0a468', c2: '#8d7340', pat: 11, ps: [6, 22, 22], pa: 0.6, r: 0.85, va: 0.4, b: 7, bs: 26, ba: 0.4, d: 0.4 }),
    prov = M({ c: '#8d7a54', r: 1, b: 14, bs: 50, ba: 0.4 });
  const cib = (seed: number) =>
    paint(
      warp(
        lathe(
          [
            [0, -0.3],
            [0.05, -0.31, 0.01],
            [0.16, -0.285, 0.05],
            [0.33, -0.17, 0.12],
            [0.36, 0.02, 0.14],
            [0.27, 0.2, 0.12],
            [0.11, 0.31, 0.08],
            [0.06, 0.42, 0.05],
            [0.05, 0.56],
            [0, 0.57]
          ],
          { seg: 54, cr: 60 }
        ),
        (x, y, z) => {
          const k = 1 + 0.07 * (fb(x * 3 + seed, y * 3, z * 3, 2) - 0.5) + 0.012 * Math.sin(Math.atan2(x, z) * 9 + seed);
          return [x * k, y, z * k];
        },
        70
      ),
      (x, y, z) => {
        const t = Math.atan2(x, z),
          p = n3(Math.cos(t) * 7 + seed, Math.sin(t) * 7, y * 0.9),
          s = 0.5 * ss(0.62, 0.8, n3(Math.cos(t) * 15, Math.sin(t) * 15, seed));
        return mixc(mixc(mixc('#d28a3e', '#8f4419', 0.8 * ss(0.25, 0.8, p)), '#e2b06a', s), '#c2a56a', ss(0.26, 0.42, y));
      }
    );
  const cm = M({ c: '#fff', r: 0.32, coat: 0.55, coatR: 0.14, va: 0.25, b: 5, bs: 6, ba: 0.08, d: 0.25, sh: 0.1, shc: '#ffd9a0' }),
    ko = M({ c: '#b59b6c', r: 1, d: 0.4 }),
    V = [cib(1), cib(5), cib(9)];
  const O: [number, number, number, number, number, number][] = [
    [-0.36, 0.42, -0.02, -0.75, 0.1, 0.86],
    [0.38, 0.3, 0.0, 0.8, -0.1, 0.9],
    [-0.42, -0.14, 0.02, -0.85, 0.1, 1.0],
    [0.4, -0.3, 0.04, 0.8, 0.0, 1.02],
    [0.0, 0.02, 0.24, 0.15, 0.5, 0.92],
    [-0.27, -0.74, 0.03, -0.5, 0.2, 1.0],
    [0.26, -0.92, 0.08, 0.42, 0.3, 0.98]
  ];
  O.forEach(([x, y, z, rz, rx, s], i) => {
    const h = sub(a, [x, y, z], [rx, 0, rz], s);
    put(h, V[i % 3], cm, [0, 0, 0], [0, r() * TAU, 0], 1, { seed: i });
    // kořínky
    const K: Geo[] = [];
    for (let k = 0; k < 12; k++) {
      const t = r() * TAU,
        q = r.f(0.02, 0.09),
        P: P3[] = [
          [0, -0.29, 0],
          [Math.cos(t) * q * 0.6, -0.34, Math.sin(t) * q * 0.6],
          [Math.cos(t) * q, -0.4 + r() * 0.03, Math.sin(t) * q]
        ];
      K.push(sweep(P, 0.006, { rs: 4 }));
    }
    put(h, merge(K), ko);
  });
  // slaměný cop nahoru do oka
  const C: P3[] = [
      [0, -0.55, 0],
      [0, 0.1, 0.02],
      [0.02, 0.6, 0.06],
      [0, 1.08, 0.04]
    ],
    OK: P3[] = [
      [0, 0.98, 0.04],
      [-0.12, 1.12, 0.05],
      [-0.09, 1.32, 0.04],
      [0.06, 1.36, 0.04],
      [0.13, 1.2, 0.04],
      [0.02, 0.99, 0.08]
    ];
  put(a, cop(C, 0.085, 6, 0.62), slama);
  put(a, rope(cr(OK, 40), 0.03), prov);
  for (const y of [0.9, 0.95]) put(a, tor(0.115, 0.022, 30, 8), prov, [0.01, y, 0.05], [PI / 2, 0, 0], [1, 0.8, 1]);
  return { g, v: { az: 0, el: 56 } };
};

I.cesnek = () => {
  const g = grp(),
    r = rng(6),
    sk = M({ c: '#fff', r: 0.55, coat: 0.2, coatR: 0.25, va: 0.18, b: 7, bs: 22, ba: 0.1, d: 0.25, dc: '#8a7350', sh: 0.12 }),
    ko = M({ c: '#a8926a', r: 1, d: 0.4 });
  const pal = (seed: number, n: number) =>
    sdf(
      (x, y, z) => {
        const a = Math.atan2(x, z) + 0.25 * Math.sin(y * 2),
          q = Math.hypot(x, z),
          l = Math.pow(Math.abs(Math.cos((a * n) / 2 + seed)), 0.55);
        let d = sd.ell(x, y, z, 0.5, 0.4, 0.5) - 0.075 * (l - 0.55) * ss(0.02, 0.3, q) * ss(0.42, 0.1, y);
        d = sd.u(d, sd.cap(x, y, z, [0, 0.26, 0], [0.03, 0.56, 0.02], 0.17, 0.075), 0.16);
        d = sd.u(d, sd.cap(x, y, z, [0.03, 0.5, 0.02], [0.12, 0.98, 0.05], 0.075, 0.06), 0.06);
        return d + 0.012 * (fb(x * 6 + seed, y * 3, z * 6, 2) - 0.5);
      },
      [-0.64, -0.5, -0.64, 0.64, 1.08, 0.64],
      84,
      {
        col: (x, y, z) => {
          const a = Math.atan2(x, z),
            p = n3(Math.cos(a) * 9 + seed, Math.sin(a) * 9, y * 1.3),
            f = ss(0.52, 0.75, p) * ss(0.42, 0.05, y),
            b = mixc('#f1e9d8', '#d9c9ae', n3(Math.cos(a) * 14, Math.sin(a) * 14, y * 2));
          return mixc(mixc(b, '#9b6f86', f * 0.62), '#bda671', ss(0.42, 0.72, y) * 0.8);
        }
      }
    );
  const hl = (p: P3, rr: P3, s: number, seed: number, n: number) => {
    const h = sub(g, p, rr, s);
    put(h, pal(seed, n), sk);
    const K: Geo[] = [];
    for (let k = 0; k < 26; k++) {
      const t = r() * TAU,
        q = r.f(0.05, 0.16),
        P = ([a, y]: P2): P3 => [Math.cos(t) * a, y, Math.sin(t) * a];
      K.push(sweep([P([0.04, -0.37]), P([q * 0.7, -0.43]), P([q, -0.47])], 0.008, { rs: 4 }));
    }
    put(h, merge(K), ko);
  };
  hl([-0.36, 0.46, -0.3], [0, 0.3, 0.14], 1, 0.4, 9);
  hl([0.5, 0.44, 0.22], [1.0, 0, -0.75], 0.9, 1.7, 8);
  // stroužky: srpek se špičkou, zploštělý bok
  const cz = sdf(
    (x, y, z) => sd.i(sd.cap(x, y - 1.1 * x * x, z, [-0.1, 0, 0], [0.3, 0.02, 0], 0.15, 0.012), z - 0.07, 0.05) + 0.003 * Math.sin(z * 50),
    [-0.3, -0.2, -0.18, 0.36, 0.26, 0.18],
    46,
    { col: x => mixc(mixc('#f0e4cf', '#b98d9a', ss(-0.05, 0.2, x) * 0.6), '#9c7d50', ss(-0.2, -0.24, x)) }
  );
  put(g, cz, sk, [-0.42, 0.1, 0.62], [0.2, 0.5, 0.05], 1.15);
  put(g, cz, sk, [-0.02, 0.1, 0.82], [-0.3, -0.4, 0], 1.05);
  return { g, v: { az: 10, el: 24 } };
};

I.houby = () => {
  const g = grp(),
    a = lay(g, 0, 0.16),
    r = rng(8);
  // sušený hřib: svraštělý klobouk, bledý třeň
  const hrib = (seed: number) =>
    sdf(
      (x, y, z) => {
        const q = Math.hypot(x, z);
        let d = sd.i(sd.ell(x, y - 0.1, z, 0.34, 0.24, 0.34), 0.06 + 0.05 * Math.sin(Math.atan2(x, z) * 3 + seed) + 0.25 * q * q - y, 0.06);
        d = sd.u(d, sd.cap(x, y, z, [0, 0.1, 0], [0.05 * Math.sin(seed), -0.42, 0], 0.1, 0.13), 0.05);
        return d + 0.05 * (rd(x * 5 + seed, y * 5, z * 5) - 0.5) + 0.02 * (rd(x * 11, y * 9 + seed, z * 11) - 0.5);
      },
      [-0.42, -0.6, -0.42, 0.42, 0.42, 0.42],
      40,
      {
        col: (x, y, z, _nx, ny) => {
          const k = ss(0.3, 0.75, fb(x * 6 + seed, y * 6, z * 6, 3)),
            kl = y > 0.03 + 0.2 * Math.hypot(x, z) ** 2 && ny > -0.35;
          return kl ? mixc('#8a5228', '#4a2713', k) : mixc('#d9c08e', '#a07c48', cl(k + 0.4 * ss(-0.3, -0.5, y)));
        }
      }
    );
  const V = [hrib(1), hrib(4), hrib(7), hrib(11)],
    hm = M({ c: '#fff', r: 0.78, coat: 0.1, coatR: 0.35, va: 0.3, b: 5, bs: 10, ba: 0.25, d: 0.35, dc: '#3a2614' }),
    nit = M({ c: '#cbb58a', r: 1, b: 14, bs: 40, ba: 0.4, d: 0.3 }),
    // smyčka otevřená nahoře
    K = (t: number): P3 => {
      const u = PI / 2 + 0.42 + t * (TAU - 0.84);
      return [Math.cos(u) * 0.86, Math.sin(u) * 0.86, 0.02 + 0.03 * Math.sin(u * 3)];
    },
    n = 9;
  for (let i = 0; i < n; i++) {
    const p = K((i + 0.5) / n),
      an = Math.atan2(p[1], p[0]) - PI / 2;
    put(a, V[i % 4], hm, [p[0], p[1], 0.1 + r.f(-0.02, 0.06)], [r.f(0.35, 0.75), r() * 6, an + r.f(-0.3, 0.3)], r.f(0.92, 1.12), { seed: i });
  }
  const sm = Array.from({ length: 15 }, (_, i) => K(i / 14));
  put(
    a,
    rope(cr([[-0.3, 1.36, 0.02], [-0.02, 1.12, 0.05], ...sm.reverse(), [0.02, 1.12, 0.07], [0.24, 1.32, 0.02], [0.38, 1.22, 0]], 120), 0.024, {
      n: 2
    }),
    nit
  );
  put(a, sph(0.055, 14), nit, [0, 1.12, 0.06], [0, 0, 0], [1.2, 0.9, 1]);
  return { g, v: { az: 0, el: 54 } };
};

I.med = () => {
  const g = grp();
  put(
    g,
    lathe(
      [
        [0, 0.03],
        [0.45, 0.03, 0.04],
        [0.62, 0, 0.07],
        [0.7, 0.1, 0.09],
        [0.72, 0.62, 0.3],
        [0.7, 1.12, 0.2],
        [0.55, 1.34, 0.1],
        [0.54, 1.46]
      ],
      { seg: 90, cr: 60 }
    ),
    glass('#eef2e6', { r: 0.03 })
  );
  put(
    g,
    lathe(
      [
        [0, 0.08],
        [0.6, 0.09, 0.07],
        [0.66, 0.16, 0.06],
        [0.68, 0.62, 0.3],
        [0.66, 1.1, 0.18],
        [0.5, 1.29, 0.04],
        [0, 1.29]
      ],
      { seg: 80, cr: 60 }
    ),
    liquid([0.12, 0.72, 3.8], { c: '#ffeec0' })
  );
  // etiketa s plástem a včelou
  const L = cnv(1100, 760, (c, w, h) => {
    c.fillStyle = '#e9dcb4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8a4a12';
    c.lineWidth = 16;
    c.strokeRect(30, 30, w - 60, h - 60);
    c.lineWidth = 9;
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++)
        for (const s of [-1, 1]) {
          const x = w / 2 + s * (w * 0.43 - i * 74 - j * 37),
            y = h * 0.17 + j * 64;
          c.fillStyle = ['#e2a126', '#efbd4a', '#d08c18'][(i + j) % 3];
          c.beginPath();
          for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos((k * PI) / 3 + PI / 6) * 41, y + Math.sin((k * PI) / 3 + PI / 6) * 41);
          c.closePath();
          c.fill();
          c.stroke();
        }
    c.save();
    c.translate(w / 2, h * 0.2);
    c.fillStyle = '#e8a92a';
    c.beginPath();
    c.ellipse(0, 0, 82, 48, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#2b1a0c';
    for (const x of [-26, 10, 44]) c.fillRect(x, -44, 17, 88);
    c.beginPath();
    c.arc(-86, -2, 32, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(140,120,80,.75)';
    for (const s of [-0.5, 0.4]) {
      c.beginPath();
      c.ellipse(4 + s * 40, -62, 30, 52, s, 0, TAU);
      c.fill();
    }
    c.restore();
    txt(c, 'МЁД', w / 2, h * 0.58, 330, '#7a2f0c', { f: F.r, max: 780 });
    txt(c, 'ЛИПОВЫЙ · 500 г', w / 2, h * 0.86, 92, '#4a2a12', { f: F.o, w: 700, max: 820 });
    age(c, w, h, 33, { st: 4, scr: 8, fade: 0.35, edge: 0.7 });
    tear(c, w, h, 'r', 0.03, 4);
  });
  put(
    g,
    pas(y => 0.722 - 0.02 * ss(0.3, 0.1, y), 2.35, 0.24, 1.02, { roh: 0.02 }),
    label(L)
  );
  // plátýnko převázané provázkem
  const P = cnv(1024, 1024, (c, w) => {
    c.fillStyle = '#eae2cf';
    c.fillRect(0, 0, w, w);
    const n = 13,
      q = w / n;
    c.fillStyle = 'rgba(178,44,34,.55)';
    for (let i = 0; i < n; i += 2) {
      c.fillRect(i * q, 0, q, w);
      c.fillRect(0, i * q, w, q);
    }
  });
  put(
    g,
    surf(
      (u, v) => {
        const t = u * TAU,
          sk = ss(0.62, 1, v),
          vl = Math.sin(t * 11 + 1.5 * Math.sin(t * 2)) * 0.5 + 0.5 * Math.sin(t * 7 + 2),
          q = v < 0.55 ? v : 0.555 + 0.3 * sk * (0.8 + 0.28 * vl) + 0.02 * vl * ss(0.5, 0.7, v),
          y =
            v < 0.5
              ? 1.51 + 0.025 * (n3(Math.cos(t) * v * 5, Math.sin(t) * v * 5) - 0.5)
              : 1.51 - 0.17 * ss(0.5, 0.7, v) - 0.17 * sk - 0.05 * sk * vl;
        return [Math.sin(t) * q, y, Math.cos(t) * q];
      },
      130,
      26,
      { cu: true, th: 0.012, cr: 50, uv: (u, v) => [0.5 + 0.5 * v * Math.sin(u * TAU), 0.5 + 0.5 * v * Math.cos(u * TAU)] }
    ),
    cloth('#ffffff', { tex: P, tm: 1, bs: 80, ba: 0.2, d: 0.3, sh: 0.15 })
  );
  const pr = M({ c: '#b49a66', r: 1, b: 14, bs: 40, ba: 0.4 }),
    kruh = (y: number) => Array.from({ length: 30 }, (_, i) => [Math.sin((i / 30) * TAU) * 0.6, y, Math.cos((i / 30) * TAU) * 0.6] as P3);
  for (const y of [1.335, 1.375]) put(g, rope(kruh(y), 0.022, { closed: true, n: 2 }), pr);
  for (const s of [-1, 1]) {
    const S = (x: number, y: number, z: number): P3 => [0.1 + s * x, y, z];
    put(g, rope(cr([S(0, 1.36, 0.6), S(0.12, 1.44, 0.68), S(0.24, 1.36, 0.68), S(0.13, 1.31, 0.67), S(0, 1.35, 0.62)], 26), 0.02, { n: 2 }), pr);
    put(g, rope(cr([S(0, 1.36, 0.62), S(0.05, 1.25, 0.69), S(0.13, 1.1, 0.745)], 16), 0.02, { n: 2 }), pr);
  }
  return { g, v: { az: 6, el: 19, ground: '#c9a868', q: 1.6 } as any };
};

/** Papírový pytlík s přehnutým vrškem; T = potisk přední stěny. Vrací tvar, ať jde něco přilepit na povrch. */
export const pytlik = (g: THREE.Object3D, W: number, H: number, D: number, pm: any, T: HTMLCanvasElement, seed = 0, preh = 0.34) => {
  const f = (x: number, y: number, z: number): P3 => {
    const t = y / H + 0.5,
      b = Math.sin(cl(t) * PI),
      hor = ss(0.72, 1, t),
      kr = 0.055 * (rd(x * 3.1 + seed, y * 3.1, z * 3.1) - 0.5) + 0.03 * (rd(x * 6.5, y * 6.5 + seed, z * 6.5) - 0.5),
      X = x * (1 + 0.06 * b) + kr * Math.sign(x) * ss(0.3, 0.55, Math.abs(x) / W),
      Z = z * (0.98 + 0.1 * b) * (1 + 0.22 * Math.sin(cl(t * 1.2) * PI) * (1 - Math.pow((Math.abs(x) / W) * 2, 2))) + kr * Math.sign(z);
    return [X * (1 - 0.04 * hor), y + 0.02 * Math.sin(x * 4 + seed) * hor, Z * (1 - 0.9 * hor)];
  };
  put(g, warp(rbox(W, H, D, 0.035, 22), f, 26), pm, [0, H / 2, 0]);
  put(
    g,
    surf(
      (u, v) => {
        const p = f((u - 0.5) * W * 0.985, (v - 0.5) * H * 0.985, D / 2);
        return [p[0], p[1], p[2] + 0.004];
      },
      50,
      58,
      { cr: 26 }
    ),
    mod(pm, { tex: T, tm: 0, c: '#ffffff', w: 0 }),
    [0, H / 2, 0]
  );
  if (preh)
    put(
      g,
      surf(
        (u, v) => {
          const x = (u - 0.5) * W * 0.96,
            s = v * preh,
            w = 0.012 * Math.sin(u * 14 + v * 3 + seed);
          return s < 0.05
            ? [x, H + 0.035 * Math.sin((s / 0.05) * 1.57) - 0.01, 0.02 + s * 0.6]
            : [x * (1 + 0.02 * v), H + 0.03 - (s - 0.05) * 0.92, 0.055 + (s - 0.05) * 0.52 + w];
        },
        36,
        12,
        { th: 0.014, cr: 26 }
      ),
      pm
    );
  return f;
};
/** Obilný klas na etiketu. */
export const klas = (c: Ctx, x: number, y: number, s: number, rot: number, col: string) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.fillStyle = c.strokeStyle = col;
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(0, 230);
  c.quadraticCurveTo(-12, 60, 0, -120);
  c.stroke();
  for (let i = 0; i < 7; i++)
    for (const q of [-1, 1]) {
      c.save();
      c.translate(0, 40 - i * 27);
      c.rotate(q * 0.55);
      c.beginPath();
      c.ellipse(q * 13, -24, 11, 27, 0, 0, TAU);
      c.fill();
      c.restore();
    }
  c.lineWidth = 4;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 3, -130);
    c.lineTo(i * 15, -225 + Math.abs(i) * 9);
    c.stroke();
  }
  c.restore();
};

I.mouka = () => {
  const g = grp(),
    b = sub(g, [-0.08, 0, -0.1], [0, -0.06, 0]),
    r = rng(17);
  const L = cnv(1000, 1300, (c, w, h) => {
    c.fillStyle = '#e4dbc4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#24457a';
    c.fillRect(0, h * 0.86, w, h * 0.14);
    c.fillRect(0, 0, w, h * 0.05);
    c.fillStyle = '#d9a02e';
    c.beginPath();
    c.arc(w / 2, h * 0.31, 205, 0, TAU);
    c.fill();
    for (const q of [-1, 0, 1]) klas(c, w / 2 + q * 88, h * 0.325 + Math.abs(q) * 22, 1.12, q * 0.42, '#7d3f12');
    txt(c, 'МУКА', w / 2, h * 0.63, 320, '#24457a', { f: F.r, max: 860 });
    txt(c, 'ПШЕНИЧНАЯ', w / 2, h * 0.775, 120, '#a8321e', { f: F.o, w: 700, max: 760, sp: 6 });
    txt(c, 'высший сорт · 2 кг · 92 коп.', w / 2, h * 0.925, 84, '#ece2c6', { f: F.n, b: true, max: 860 });
    age(c, w, h, 71, { st: 4, scr: 0, fade: 0.25, edge: 0.4, fold: 4, col: '#a89876' });
  });
  pytlik(b, 1.2, 1.46, 0.68, paper('#e4dbc4', { ba: 0.26, bs: 4.5, d: 0.35 }), L, 7);
  // vysypaná mouka a poprašek
  const mo = M({ c: '#f3eee2', r: 1, va: 0.06, b: 1, bs: 34, ba: 0.2, b2: 1, bs2: 110, ba2: 0.2, sh: 0.18, d: 0.02 }),
    H = (x: number, z: number) => {
      const q = Math.hypot((x - 0.3) / 0.62, (z - 0.72) / 0.33);
      return 0.36 * Math.pow(cl(1 - q * q), 1.5) * (0.75 + 0.5 * fb(x * 4, z * 4, 2, 3)) + 0.02 * cl(1 - q);
    };
  put(
    g,
    surf(
      (u, v) => {
        const t = u * TAU,
          k = v * (1.04 + 0.12 * Math.sin(t * 3 + 1) + 0.07 * Math.sin(t * 7)),
          x = 0.3 + Math.cos(t) * k * 0.64,
          z = 0.72 + Math.sin(t) * k * 0.35;
        return [x, 0.004 + H(x, z), z];
      },
      80,
      26,
      { cu: true }
    ),
    mo
  );
  const Z: Geo[] = [];
  for (let i = 0; i < 90; i++) {
    const t = r() * TAU,
      k = r.f(0.95, 1.4);
    Z.push(move(sph(1, 6), [0.3 + Math.cos(t) * k * 0.64, 0.004, 0.72 + Math.sin(t) * k * 0.36], [0, 0, 0], r.f(0.006, 0.02)));
  }
  put(g, merge(Z), mo);
  return { g, v: { az: 15, el: 21 } };
};

I.ryze = () => {
  const g = grp(),
    r = rng(41),
    // pytlík leží na boku hrdlem k nám, osa y = od dna k hrdlu, nahoru je místní +x
    b = sub(sub(g, [0.72, 0.45, -0.5], [0, 0.62, 0]), [0, 0, 0], [0, 0, PI / 2]),
    ju = cloth('#c3b08a', { va: 0.45, bs: 46, ba: 0.42, d: 0.45, sh: 0.15, shc: '#efe2bd' }),
    R = (y: number) => 0.56 * Math.pow(cl((y + 0.02) / 0.3), 0.42) * (1 - 0.16 * ss(0.7, 1.45, y)),
    w = (x: number, y: number, z: number): P3 => {
      const a = Math.atan2(z, x),
        k = 1 + 0.12 * (fb(x * 2 + 5, y * 2, z * 2, 3) - 0.5) + 0.035 * ss(0.8, 1.4, y) * Math.sin(a * 9 + 3 * n3(a * 2, y * 2)),
        X = x * k * 0.95;
      return [X < -0.4 ? -0.4 + (X + 0.4) * 0.2 : X - 0.05 * ss(0.8, 1.45, y), y, z * k * 1.06];
    };
  put(
    b,
    warp(
      lathe([...Array.from({ length: 30 }, (_, i) => [R(i * 0.05), i * 0.05]), [0.47, 1.52, 0.03], [0.4, 1.47], [0.42, 1.2], [0, 1.1]], {
        seg: 130,
        cr: 60
      }),
      w,
      62
    ),
    ju
  );
  // ohrnutý lem
  const lem = tor(0.475, 0.055, 120, 12);
  lem.rotateX(PI / 2);
  lem.translate(0, 1.47, 0);
  put(b, warp(lem, w, 62), mod(ju, { c: '#d3c19b' }));
  const T = cnv(1000, 620, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    txt(c, 'РИС', W / 2, H * 0.44, 420, '#8a2a1c', { f: F.r, max: 800 });
    txt(c, 'КРУГЛЫЙ · 1 кг', W / 2, H * 0.83, 104, '#3a2a18', { f: F.o, w: 700, max: 760 });
    age(c, W, H, 9, { st: 0, scr: 40, fade: 0.4, edge: 0, holes: 16, spots: 0 });
  });
  put(
    b,
    warp(
      surf(
        (u, v) => {
          const y = mix(1.32, 0.18, u),
            a = mix(-0.32, 1.02, v),
            q = R(y) + 0.016;
          return [Math.sin(a) * q, y, Math.cos(a) * q];
        },
        50,
        36
      ),
      w,
      62
    ),
    mod(ju, { tex: T, tm: 0 })
  );
  // hromádka rýže teče z hrdla
  const H = (x: number, z: number) => {
      const X = x + 0.62,
        Z = z - 0.42,
        q = Math.hypot(X / 0.74, Z / 0.52),
        q2 = Math.hypot((x + 0.42) / 0.34, (z - 0.24) / 0.36);
      return 0.3 * Math.pow(cl(1 - q * q), 1.2) + 0.3 * Math.pow(cl(1 - q2 * q2), 1.1);
    },
    P = (t: number, k: number): P2 => [
      -0.62 + Math.cos(t) * k * 0.74 * (1 + 0.07 * Math.sin(t * 5)),
      0.42 + Math.sin(t) * k * 0.52 * (1 + 0.07 * Math.sin(t * 4 + 1))
    ];
  put(
    g,
    surf(
      (u, v) => {
        const [x, z] = P(u * TAU, v);
        return [x, H(x, z) - 0.004, z];
      },
      70,
      26,
      { cu: true }
    ),
    M({ c: '#a3957a', r: 0.95, d: 0.3 })
  );
  // zrnka ve třech odstínech, ať je vidět, že to není mouka
  ['#fbf7ec', '#eee6d3', '#ddd2ba'].forEach((c, m) =>
    put(
      g,
      roj(sph(1, 7), 320, i => {
        const [x, z] = P(r() * TAU, i < 290 ? Math.sqrt(r()) : r.f(1, 1.4));
        return [
          [x, H(x, z) + r.f(0.004, 0.026), z],
          [r.f(-0.5, 0.5), r() * 6.3, r.f(-0.5, 0.5)],
          [0.078, 0.029, 0.03]
        ];
      }),
      M({ c, r: 0.4, coat: 0.3, coatR: 0.2, va: 0.1, d: 0.1 }),
      [0, 0, 0],
      [0, 0, 0],
      1,
      { seed: m }
    )
  );
  return { g, v: { az: 0, el: 34 } };
};

I.salo = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 0.72, 0]),
    r = rng(5);
  // prkénko s uchem
  const o = ext(
    'M -1.18 -.6 Q -1.25 -.6 -1.25 -.52 L -1.25 .52 Q -1.25 .6 -1.18 .6 L .92 .6 Q 1.02 .6 1.06 .42 Q 1.1 .2 1.28 .19 L 1.5 .19 Q 1.7 .17 1.7 0 Q 1.7 -.17 1.5 -.19 L 1.28 -.19 Q 1.1 -.2 1.06 -.42 Q 1.02 -.6 .92 -.6 Z M 1.56 0 Q 1.56 .07 1.49 .07 Q 1.42 .07 1.42 0 Q 1.42 -.07 1.49 -.07 Q 1.56 -.07 1.56 0 Z',
    0.11,
    0.025
  );
  put(a, o, wood('#a87642', '#6e4420', { ps: [0.9, 8, 8], w: 0.35, d: 0.45 }), [0, 0.055, 0], [-PI / 2, 0, 0]);
  // barva řezu podle výšky: kůže, tuk, dva proužky masa
  const col = (x: number, y: number, z: number): P3 => {
      const q = y + 0.05 * Math.sin(x * 3.1 + 0.6) + 0.04 * Math.sin(z * 6 + x) + 0.03 * (fb(x * 6, y * 6, z * 6, 2) - 0.5),
        p = (c: number, w: number) => ss(w, w * 0.55, Math.abs(q - c)),
        m = Math.max(p(0.44, 0.052) * ss(0.2, 0.42, n3(x * 2.2 + 3, z * 2.6)), 0.95 * p(0.545, 0.034), 0.8 * p(0.35, 0.016)),
        t = mixc(mixc('#f6eee1', '#ecd9c4', fb(x * 3, y * 3, z * 3, 3)), '#e8b7a2', 0.6 * ss(0.17, 0.02, Math.abs(q - 0.47)));
      return mixc(mixc(t, '#a8443a', m), '#b0804a', ss(0.075, 0.045, y));
    },
    tm = M({ c: '#fff', r: 0.38, coat: 0.45, coatR: 0.2, va: 0.12, b: 1, bs: 16, ba: 0.08, d: 0.05, sh: 0.16, shc: '#ffeede' });
  put(
    a,
    sdf(
      (x, y, z) =>
        sd.box(x, y - 0.35, z, 0.6, 0.35, 0.37, 0.05) +
        0.045 * (fb(x * 2.2, y * 2.2, z * 2.2, 3) - 0.5) +
        0.008 * Math.sin(y * 34 + 3 * z) * ss(0.5, 0.6, x),
      [-0.72, -0.05, -0.48, 0.72, 0.8, 0.48],
      74,
      { col }
    ),
    tm,
    [-0.52, 0.11, 0]
  );
  // ukrojené plátky
  const pl = sdf(
    (x, y, z) => sd.box(x + 0.05 * Math.sin(z * 4) * 0.4, y - 0.35, z, 0.034, 0.35, 0.37, 0.02) + 0.03 * (fb(x * 2, y * 2.6, z * 2.6, 2) - 0.5),
    [-0.12, -0.05, -0.46, 0.12, 0.78, 0.46],
    48,
    { col }
  );
  put(a, pl, tm, [0.3, 0.14, 0.02], [0, 0.08, -0.62]);
  put(a, pl, tm, [0.52, 0.13, 0.05], [0, -0.1, -1.1], 0.98);
  put(a, pl, tm, [0.74, 0.15, 0.0], [0, 0.12, -1.38], 0.95);
  // sůl a pepř
  const S: Geo[] = [],
    B: Geo[] = [];
  for (let i = 0; i < 120; i++) {
    const na = i < 85,
      x = na ? r.f(-1.08, 0.02) : r.f(-1.1, 0.9),
      z = na ? r.f(-0.32, 0.32) : r.f(0.36, 0.55),
      y = na ? 0.8 + 0.02 * n3(x * 3, z * 3) : 0.115;
    (i % 3 ? S : B).push(move(sph(1, 5), [x, y, z], [r() * 3, r() * 3, 0], r.f(0.009, 0.017)));
  }
  put(a, merge(S), M({ c: '#ffffff', r: 0.2, coat: 0.5, d: 0 }));
  put(a, merge(B), M({ c: '#2c2119', r: 0.8, d: 0 }));
  return { g, v: { az: 0, el: 40 } };
};

I.suchary = () => {
  const g = grp(),
    r = rng(27);
  // suchar: zoubkovaný okraj, vpichy
  const S = cnv(512, 512, (c, w, h) => {
      c.fillStyle = '#cf9a52';
      c.fillRect(0, 0, w, h);
      const im = c.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const e = Math.min(x, y, w - x, h - y) / w,
            q = mixc(
              mixc('#e0b56c', '#b97a34', ss(0.4, 0.72, fb(x / 70, y / 70, 2, 4))),
              '#7c4617',
              0.9 * ss(0.1, 0.0, e) + 0.35 * ss(0.62, 0.8, fb(x / 28 + 9, y / 28, 5, 3))
            );
          for (let k = 0; k < 3; k++) im.data[(y * w + x) * 4 + k] = q[k] * 255;
        }
      c.putImageData(im, 0, 0);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          c.fillStyle = 'rgba(70,34,10,.92)';
          c.beginPath();
          c.arc(w * (0.2 + i * 0.2), h * (0.2 + j * 0.2), 14, 0, TAU);
          c.fill();
        }
    }),
    zub = (W: number, H: number, n: number, m: number) => {
      const P: number[][] = [],
        q = 0.016;
      for (let i = 0; i < n * 4; i++) P.push([-W / 2 + (W * i) / (n * 4), -H / 2 + q * Math.cos((i / 4) * TAU)]);
      for (let i = 0; i < m * 4; i++) P.push([W / 2 - q * Math.cos((i / 4) * TAU), -H / 2 + (H * i) / (m * 4)]);
      for (let i = 0; i < n * 4; i++) P.push([W / 2 - (W * i) / (n * 4), H / 2 - q * Math.cos((i / 4) * TAU)]);
      for (let i = 0; i < m * 4; i++) P.push([-W / 2 + q * Math.cos((i / 4) * TAU), H / 2 - (H * i) / (m * 4)]);
      return 'M ' + P.map(p => p.map(v => v.toFixed(4)).join(' ')).join(' L ') + ' Z';
    },
    su = ext(zub(0.92, 0.84, 9, 8), 0.13, 0.03),
    sm = M({ c: '#fff', tex: S, tm: 1, r: 0.85, va: 0.2, b: 1, bs: 22, ba: 0.22, b2: 1, bs2: 80, ba2: 0.15, d: 0.2 });
  // balíček: papír s odtrženým vrškem
  const b = sub(g, [-0.1, 0, -0.18], [0, 0.0, 0]),
    W = 1.16,
    D = 0.72,
    km = paper('#a9834f', { ba: 0.28, bs: 4.6, d: 0.45, wc: '#d8bf90' }),
    ob = obvod(W, D, 0.07),
    vr = (u: number) =>
      0.98 +
      0.09 * (n3(Math.cos(u * TAU) * 4, Math.sin(u * TAU) * 4, 3) - 0.5) +
      0.045 * (rd(u * 46, 2) - 0.5) -
      0.12 * ss(0.05, 0.01, Math.abs(u - 0.06)),
    vlna = (x: number, y: number, z: number) => 1 + 0.07 * (rd(x * 2.6 + 3, y * 2.8, z * 2.6) - 0.5) + 0.05 * Math.sin(cl(y) * PI);
  put(
    b,
    surf(
      (u, v) => {
        const [x, z] = ob(u),
          y = v * vr(u),
          k = vlna(x, y, z);
        return [x * k, y, z * k * (1 + 0.05 * v)];
      },
      180,
      24,
      { cu: true, th: 0.014, cr: 30 }
    ),
    km
  );
  const L = cnv(1000, 820, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#3a2413';
    c.lineWidth = 14;
    c.strokeRect(60, 90, w - 120, h - 180);
    txt(c, 'СУХАРИ', w / 2, h * 0.38, 250, '#7a1f16', { f: F.r, max: 780 });
    c.fillStyle = '#3a2413';
    c.fillRect(100, h * 0.55, w - 200, 112);
    txt(c, 'АРМЕЙСКИЕ', w / 2, h * 0.622, 96, '#c9a670', { f: F.o, w: 700, max: 640, sp: 8 });
    txt(c, 'масса 500 г · ГОСТ 686-83', w / 2, h * 0.79, 74, '#3a2413', { f: F.n, b: true, max: 700 });
    age(c, w, h, 21, { st: 0, scr: 30, fade: 0.35, edge: 0, holes: 40, spots: 0 });
  });
  put(
    b,
    surf(
      (u, v) => {
        // stejná stěna jako balíček, jen kousek před ní
        const [x, z] = ob((u - 0.5) * 0.27),
          q = 0.05 + v * 0.84,
          y = q * vr(0),
          k = vlna(x, y, z);
        return [x * k, y, z * k * (1 + 0.05 * q) + 0.012];
      },
      44,
      36,
      { cr: 30 }
    ),
    mod(km, { tex: L, tm: 0, w: 0 })
  );
  for (const [z, y, rz, rx, x] of [
    [-0.24, 0.96, 0.05, -0.08, -0.02],
    [-0.09, 1.1, -0.07, -0.03, 0.05],
    [0.06, 0.92, 0.1, 0.02, -0.05],
    [0.21, 0.85, -0.04, 0.08, 0.03]
  ])
    put(b, su, sm, [x, y, z], [rx, 0, rz], [1.04, 1, 1]);
  // dva vedle balíčku, drobky
  put(g, su, sm, [0.42, 0.07, 0.62], [-PI / 2, 0, 0.5], 0.86);
  put(g, su, sm, [0.74, 0.3, 0.42], [-0.95, -0.5, 0.25], 0.86);
  const K: Geo[] = [];
  for (let i = 0; i < 26; i++)
    K.push(move(blob(1, i, 0.4, 1.5, 7), [r.f(-0.55, 0.05), 0.012, r.f(0.35, 0.72)], [r() * 3, r() * 3, 0], r.f(0.01, 0.032)));
  put(g, merge(K), M({ c: '#cc9850', r: 0.95 }));
  return { g, v: { az: 14, el: 25 } };
};

I.kompot = () => {
  const g = grp(),
    r = rng(23);
  put(
    g,
    lathe(
      [
        [0, 0.03],
        [0.48, 0.03, 0.04],
        [0.62, 0, 0.07],
        [0.75, 0.1, 0.1],
        [0.77, 0.6, 0.3],
        [0.76, 1.16, 0.34],
        [0.47, 1.6, 0.14],
        [0.42, 1.66, 0.04],
        [0.42, 1.78]
      ],
      { seg: 100, cr: 60 }
    ),
    glass('#e6efe6', { r: 0.03 })
  );
  put(
    g,
    lathe(
      [
        [0, 0.08],
        [0.6, 0.09, 0.07],
        [0.71, 0.17, 0.07],
        [0.73, 0.6, 0.3],
        [0.72, 1.14, 0.3],
        [0.5, 1.47],
        [0, 1.47]
      ],
      { seg: 90, cr: 60 }
    ),
    liquid([0.1, 1.55, 1.75], { c: '#ffe2d8' })
  );
  // třešně, švestky, meruňky
  const tr = M({ c: '#7c0f1c', r: 0.25, coat: 0.7, coatR: 0.08, va: 0.3, d: 0 }),
    me = M({ c: '#e08a2c', r: 0.4, coat: 0.5, coatR: 0.12, va: 0.3, b: 1, bs: 12, ba: 0.1, d: 0 }),
    sv = M({ c: '#4a1838', r: 0.3, coat: 0.6, coatR: 0.12, va: 0.4, d: 0 }),
    pul = sdf(
      (x, y, z) => sd.s(sd.i(sd.sph(x, y, z, 0.2), -z - 0.02, 0.03), sd.sph(x, y, z + 0.06, 0.085), 0.02),
      [-0.22, -0.22, -0.1, 0.22, 0.22, 0.22],
      22
    );
  for (let k = 0; k < 6; k++) {
    const n = k < 5 ? 9 : 8,
      y = 0.22 + k * 0.17;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + k * 0.37,
        q = 0.53 + r.f(-0.03, 0.03),
        x = Math.sin(a) * q,
        z = Math.cos(a) * q;
      if (z < -0.25) continue;
      const t = (i * 2 + k * 3) % 7;
      if (t < 4) put(g, blob(0.13, i + k * 9, 0.05, 1, 15), tr, [x, y, z], [r() * 6, r() * 6, 0]);
      else if (t < 6) put(g, pul, me, [x, y, z], [r.f(-0.5, 0.5), a + (t === 5 ? PI : 0), r() * 3], 0.95);
      else put(g, blob(0.15, i, 0.05, 1, 15, [0.85, 1.15, 0.85]), sv, [x, y, z], [r.f(-0.4, 0.4), 0, r.f(-0.6, 0.6)]);
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 - 2.4;
    put(
      g,
      i % 3 ? blob(0.12, i + 60, 0.05, 1, 14) : pul,
      i % 3 ? tr : me,
      [Math.sin(a) * 0.42, 1.37 + r.f(-0.03, 0.03), Math.cos(a) * 0.42],
      [r() * 6, r() * 6, 0]
    );
  }
  // plechové víčko se zaválcovaným lemem
  put(
    g,
    lathe(
      [
        [0.44, 1.66],
        [0.49, 1.665, 0.02],
        [0.5, 1.72, 0.03],
        [0.475, 1.76, 0.02],
        [0.475, 1.85, 0.03],
        [0.4, 1.86, 0.02],
        [0.38, 1.835, 0.02],
        [0.24, 1.835, 0.01],
        [0.22, 1.85, 0.01],
        [0, 1.85]
      ],
      { seg: 110 }
    ),
    mod(tin, { c: '#c0ae78', ru: 0.42, d: 0.5 })
  );
  // rukou psaný štítek
  const L = cnv(800, 560, (c, w, h) => {
    c.fillStyle = '#e8dfc6';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#7d8fa8';
    c.lineWidth = 3;
    for (let y = 130; y < h; y += 78) {
      c.beginPath();
      c.moveTo(20, y);
      c.lineTo(w - 20, y);
      c.stroke();
    }
    txt(c, 'Компот', w / 2, h * 0.36, 215, '#28356b', { f: F.c, i: true, b: true, max: 680, rot: -0.03 });
    txt(c, 'лето 1986', w / 2, h * 0.73, 128, '#28356b', { f: F.c, i: true, max: 560, rot: -0.02 });
    age(c, w, h, 12, { st: 3, scr: 0, fade: 0.4, edge: 0.6, col: '#8a2a2a' });
    tear(c, w, h, 'b', 0.05, 3);
  });
  put(
    g,
    pas(() => 0.776, 1.1, 0.42, 0.98, { a0: -0.12, roh: 0.02 }),
    label(L),
    [0, 0, 0],
    [0, 0, 0.03]
  );
  return { g, v: { az: 6, el: 18, ground: '#b98a68', q: 1.7 } as any };
};

/** Skopový roh: dvojitá spirála stepního ornamentu, s = velikost, zrcadlí se podle svislé osy. */
export const roh = (c: Ctx, x: number, y: number, s: number, rot: number, col: string, sir = 0.2) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = col;
  c.lineWidth = s * sir;
  for (const q of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, s * 0.95);
    c.bezierCurveTo(q * s * 0.05, s * 0.2, q * s * 0.2, -s * 0.55, q * s * 0.62, -s * 0.55);
    c.bezierCurveTo(q * s * 1.05, -s * 0.55, q * s * 1.05, s * 0.12, q * s * 0.68, s * 0.12);
    c.bezierCurveTo(q * s * 0.42, s * 0.12, q * s * 0.42, -s * 0.22, q * s * 0.66, -s * 0.2);
    c.stroke();
  }
  c.restore();
};

I.kumys = () => {
  const g = grp(),
    a = sub(g, [-0.12, 0, -0.1], [-0.1, 0.12, 0]);
  // měch: kulaté břicho, dvě ramena stočená do rohů, hrdlo
  const f = (x: number, y: number, z: number) => {
    const X = Math.abs(x);
    let d = sd.ell(x, y - 0.66, z, 0.74, 0.68, 0.34);
    d = sd.u(d, sd.cap(X, y, z, [0.42, 0.95, 0], [0.72, 1.32, 0], 0.24, 0.15), 0.2);
    d = sd.u(d, sd.cap(X, y, z, [0.72, 1.32, 0], [0.97, 1.36, 0], 0.15, 0.115), 0.06);
    d = sd.u(d, sd.cap(X, y, z, [0.97, 1.36, 0], [1.02, 1.18, 0], 0.115, 0.085), 0.05);
    d = sd.u(d, sd.cap(x, y, z, [0, 1.1, 0], [0, 1.62, 0], 0.24, 0.15), 0.2);
    d = sd.u(d, sd.cyl(x, y - 1.66, z, 0.185, 0.045, 0.02), 0.02);
    d = Math.max(d, y - 1.71);
    return d + 0.012 * (fb(x * 3, y * 3, z * 3, 3) - 0.5);
  };
  const O = cnv(1024, 1024, (c, w) => {
    // výšivka: rohy, střední terč, lem
    c.clearRect(0, 0, w, w);
    const z = '#e3b154',
      k = '#e9dfc4',
      Y = (y: number) => w * (1 - y / 1.8),
      X = (x: number) => w * (0.5 + x / 2.4);
    const kr = (r: number, l: number, col: string, da: number[] = []) => {
      c.strokeStyle = col;
      c.lineWidth = l;
      c.setLineDash(da);
      c.beginPath();
      c.ellipse(X(0), Y(0.66), (w * r) / 2.4, (w * r) / 1.8, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    };
    kr(0.565, 15, z);
    kr(0.51, 7, k, [16, 15]);
    c.save();
    c.translate(X(0), Y(0.66));
    c.scale(1, 2.4 / 1.8);
    for (let i = 0; i < 4; i++) roh(c, Math.sin((i * PI) / 2) * 118, -Math.cos((i * PI) / 2) * 118, 84, (i * PI) / 2, i % 2 ? k : z, 0.26);
    c.fillStyle = '#b5301f';
    c.beginPath();
    c.arc(0, 0, 42, 0, TAU);
    c.fill();
    c.strokeStyle = k;
    c.lineWidth = 9;
    c.stroke();
    c.restore();
    for (const s of [-1, 1]) {
      c.strokeStyle = z;
      c.lineWidth = 12;
      c.beginPath();
      c.arc(X(s * 0.72), Y(1.24), 27, 0, TAU);
      c.stroke();
      c.fillStyle = '#b5301f';
      c.fill();
    }
    c.fillStyle = z;
    c.fillRect(X(-0.3), Y(1.43), w * 0.25, 15);
    c.fillRect(X(-0.3), Y(1.33), w * 0.25, 15);
    c.fillStyle = k;
    for (let i = -4; i <= 4; i++) {
      c.beginPath();
      c.arc(X(i * 0.05), Y(1.373), 9, 0, TAU);
      c.fill();
    }
  });
  const T = puv(sdf(f, [-1.2, -0.1, -0.45, 1.2, 1.78, 0.45], 118, { lip: 1.5 }), 0, 1, [-1.2, 0, 1.2, 1.8]),
    ku = leather('#6d3a1c', { b: 2, bs: 26, ba: 0.14, coat: 0.25, coatR: 0.25, d: 0.5, w: 0.35, wc: '#a87446' });
  put(a, T, mod(ku, { tex: O, tm: 0, bt: O, bta: 0.35 }));
  // šev po obvodu
  const sv: Geo[] = [];
  for (let i = 0; i < 46; i++) {
    const t = PI * 0.5 + 0.55 + (i / 45) * (TAU - 1.1),
      p = hitS(f, [Math.cos(t) * 1.1, 0.62 + Math.sin(t) * 1.0, 0.06], [-Math.cos(t), -Math.sin(t), 0], 0.004);
    if (p[1] < 1.02)
      sv.push(
        move(
          sweep(
            [
              [0, 0, -0.045],
              [0, 0, 0],
              [0, 0, 0.045]
            ],
            0.013,
            { rs: 5, cap: 'round' }
          ),
          p,
          [0, 0.5, t]
        )
      );
  }
  put(a, merge(sv), M({ c: '#dcc08a', r: 0.9 }));
  // dřevěná zátka na šňůrce
  put(
    a,
    lathe(
      [
        [0, 1.62],
        [0.12, 1.62, 0.02],
        [0.125, 1.74, 0.02],
        [0.17, 1.78, 0.03],
        [0.17, 1.86, 0.04],
        [0.1, 1.9, 0.03],
        [0.12, 2.0, 0.05],
        [0, 2.06]
      ],
      { seg: 40 }
    ),
    wood('#b98a4e', '#7a4c22', { coat: 0.2 })
  );
  const po = M({ c: '#b03a22', r: 0.95, b: 14, bs: 30, ba: 0.4 });
  put(
    a,
    rope(
      cr(
        [
          [0.02, 1.88, 0.11],
          [0.2, 1.84, 0.16],
          [0.34, 1.6, 0.2],
          [0.3, 1.42, 0.24],
          [0.16, 1.44, 0.25]
        ],
        40
      ),
      0.022
    ),
    po
  );
  // řemen přes ramena
  put(
    a,
    sweep(
      cr(
        [
          [-0.98, 1.3, -0.04],
          [-0.86, 1.62, -0.3],
          [-0.3, 1.95, -0.52],
          [0.3, 1.95, -0.52],
          [0.86, 1.62, -0.3],
          [0.98, 1.3, -0.04]
        ],
        50
      ),
      rect(0.12, 0.03, 0.3),
      { up: [0, 0.4, 1] }
    ),
    leather('#4a2614')
  );
  // miska kumysu
  const m = sub(g, [0.82, 0, 0.62]);
  put(
    m,
    lathe(
      [
        [0, 0.02],
        [0.17, 0, 0.02],
        [0.18, 0.05, 0.02],
        [0.33, 0.16, 0.08],
        [0.4, 0.34, 0.015],
        [0.37, 0.345, 0.015],
        [0.3, 0.2, 0.06],
        [0, 0.12]
      ],
      { seg: 70 }
    ),
    wood('#a5642f', '#5f3114', { coat: 0.35, coatR: 0.15, ps: [3, 5, 5] })
  );
  put(
    m,
    lathe(
      [
        [0, 0.292],
        [0.33, 0.29, 0.01],
        [0.36, 0.3]
      ],
      { seg: 60 }
    ),
    M({ c: '#f6f1e6', r: 0.3, coat: 0.5, d: 0, b: 1, bs: 9, ba: 0.05 })
  );
  return { g, v: { az: 4, el: 20 } };
};

I.vino = () => {
  const g = grp(),
    yaw = 42,
    b = sub(sub(g, [0, 0.38, 0], [0, -yaw * D2R, 0]), [0, 0, 1.25], [-PI / 2, 0, 0]),
    RO = roll(yaw, 62);
  put(
    b,
    lathe(
      [
        [0, 0.09],
        [0.2, 0.05, 0.05],
        [0.33, 0, 0.05],
        [0.38, 0.06, 0.06],
        [0.38, 1.5, 0.18],
        [0.15, 1.78, 0.2],
        [0.135, 2.32],
        [0.165, 2.33, 0.02],
        [0.165, 2.42, 0.02],
        [0.13, 2.43]
      ],
      { seg: 90, cr: 60 }
    ),
    glass('#5d7a35', { r: 0.03 })
  );
  put(
    b,
    lathe(
      [
        [0, 0.12],
        [0.33, 0.1, 0.06],
        [0.345, 1.48, 0.18],
        [0.125, 1.74, 0.16],
        [0.11, 2.1],
        [0, 2.1]
      ],
      { seg: 70, cr: 60 }
    ),
    liquid([0.9, 3.4, 3.6], { c: '#c98a78' })
  );
  const L = cnv(1000, 980, (c, w, h) => {
    c.fillStyle = '#e9dfc3';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#a57a2c';
    c.lineWidth = 16;
    c.strokeRect(34, 34, w - 68, h - 68);
    c.lineWidth = 5;
    c.strokeRect(58, 58, w - 116, h - 116);
    // hory a slunce
    c.save();
    c.beginPath();
    c.rect(60, 60, w - 120, h * 0.33);
    c.clip();
    c.fillStyle = '#e8b765';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#b8452a';
    c.beginPath();
    c.arc(w * 0.3, h * 0.24, 78, 0, TAU);
    c.fill();
    c.fillStyle = '#5c6d58';
    c.beginPath();
    for (const [x, y] of [
      [0, 0.32],
      [0.14, 0.24],
      [0.26, 0.3],
      [0.44, 0.17],
      [0.56, 0.27],
      [0.72, 0.14],
      [0.9, 0.28],
      [1, 0.22],
      [1, 0.42],
      [0, 0.42]
    ])
      c.lineTo(w * x, h * y);
    c.fill();
    c.restore();
    // hrozen a list
    for (const [i, n] of [5, 4, 5, 4, 3, 2, 1].entries())
      for (let k = 0; k < n; k++) {
        const x = w * 0.72 + (k - (n - 1) / 2) * 50,
          y = h * 0.21 + i * 38;
        c.fillStyle = i + k > 6 ? '#3f1433' : '#5d1c49';
        c.beginPath();
        c.arc(x, y, 29, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(255,220,240,.5)';
        c.beginPath();
        c.arc(x - 9, y - 10, 7, 0, TAU);
        c.fill();
      }
    c.fillStyle = '#46642a';
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * TAU,
        q = 88 * (0.72 + 0.28 * Math.cos(t * 5));
      c.lineTo(w * 0.6 + Math.sin(t) * q, h * 0.17 - Math.cos(t) * q * 0.85);
    }
    c.fill();
    txt(c, 'ВИНО', w / 2, h * 0.57, 300, '#7c1622', { f: F.r, max: 780, st: '#e9dfc3', sw: 26 });
    txt(c, 'ГРУЗИНСКОЕ', w / 2, h * 0.75, 112, '#2f2417', { f: F.o, w: 700, max: 720, sp: 8 });
    txt(c, 'красное сухое · 0,7 л', w / 2, h * 0.87, 76, '#2f2417', { f: F.s, i: true, b: true, max: 700 });
    age(c, w, h, 52, { st: 5, scr: 14, fade: 0.35, edge: 0.7 });
    tear(c, w, h, 'l', 0.04, 8);
  });
  put(b, pas(0.382, 2.35, 0.3, 1.26, { a0: RO }), label(L));
  // fólie na hrdle a proužek pod ní
  const fo = M({ c: '#8a1622', r: 0.3, m: 0.6, coat: 0.3, coatR: 0.15, b: 5, bs: 8, ba: 0.22, w: 0.4, wc: '#d8b0a0', d: 0.35 });
  put(
    b,
    warp(
      lathe(
        [
          [0.158, 1.93],
          [0.162, 2.31, 0.02],
          [0.185, 2.33, 0.015],
          [0.185, 2.43, 0.03],
          [0, 2.445]
        ],
        { seg: 64 }
      ),
      (x, y, z) => {
        const k = 1 + 0.03 * (rd(x * 14, y * 9, z * 14) - 0.5);
        return [x * k, y + (y < 1.95 ? 0.02 * Math.sin(Math.atan2(x, z) * 6) : 0), z * k];
      },
      40
    ),
    fo
  );
  put(b, pas(0.166, TAU, 2.02, 2.08, { n: 40, m: 1 }), brass0);
  return { g, v: { az: 0, el: 62, q: 1.8 } as any };
};

/** Zlatý tisk a proužky. */
const brass0 = M({ c: '#d3a743', m: 0.8, r: 0.28, d: 0.3 });
/** Zlatavý lak uvnitř konzerv. */
const lak = M({ c: '#c9a44e', m: 1, r: 0.3, va: 0.25, d: 0.35 });

I.kaviar = () => {
  const g = grp(),
    r = rng(19),
    a = sub(g, [-0.18, 0, -0.16]),
    mo = pmet('#1f4f93', { coat: 0.5, coatR: 0.12, w: 0.35, ru: 0.12, sc: 0.35 });
  const R = 0.9;
  put(
    a,
    lathe(
      [
        [0, 0.04],
        [R - 0.06, 0.04],
        [R - 0.03, 0, 0.015],
        [R + 0.02, 0, 0.02],
        [R + 0.02, 0.05, 0.02],
        [R, 0.07],
        [R, 0.42],
        [R + 0.02, 0.45, 0.012],
        [R, 0.48, 0.012],
        [R - 0.025, 0.47, 0.012],
        [R - 0.03, 0.2],
        [0, 0.2]
      ],
      { seg: 120 }
    ),
    lak
  );
  const S = cnv(1600, 240, (c, w, h) => {
    c.fillStyle = '#1f4f93';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e6dfca';
    c.fillRect(0, 12, w, 14);
    c.fillRect(0, h - 26, w, 14);
    txt(c, 'ИКРА ЗЕРНИСТАЯ', w * 0.4, h * 0.52, 140, '#efe6cc', { f: F.r, max: 980 });
    age(c, w, h, 15, { st: 3, scr: 40, fade: 0.25, edge: 0.3, holes: 12 });
  });
  put(a, pas(R + 0.002, 3.0, 0.075, 0.42, { m: 2, a0: 0.05 }), mod(mo, { tex: S, tm: 0 }));
  // kaviár: kupka lesklých kuliček
  const H = (q: number) => 0.4 + 0.2 * Math.pow(cl(1 - (q / 0.86) ** 2), 0.8);
  put(
    a,
    lathe(
      Array.from({ length: 10 }, (_, i) => [0.87 * (1 - i / 9), H(0.87 * (1 - i / 9)) - 0.045]),
      { seg: 60, raw: true }
    ),
    M({ c: '#0b0c0e', r: 0.4 })
  );
  const kul = (od: number) =>
      roj(sph(1, 9), 143, n => {
        const i = n * 3 + od,
          q = Math.sqrt((i + 0.5) / 430) * 0.845,
          t = i * 2.39996 + r.f(-0.1, 0.1);
        return [[Math.sin(t) * q, H(q) - 0.02 + r.f(-0.01, 0.022), Math.cos(t) * q], [0, 0, 0], r.f(0.044, 0.053)];
      }),
    km = (c: string) => M({ c, r: 0.12, coat: 1, coatR: 0.04, va: 0.3, d: 0 });
  put(a, merge([kul(0), kul(1)]), km('#15171b'));
  put(a, kul(2), km('#3a4146'));
  // víčko opřené zepředu: jeseter
  const V = cnv(1000, 1000, (c, w) => {
    c.fillStyle = '#1f4f93';
    c.fillRect(0, 0, w, w);
    c.strokeStyle = '#e6dfca';
    for (const [q, l] of [
      [0.43, 16],
      [0.4, 6]
    ]) {
      c.lineWidth = l;
      c.beginPath();
      c.arc(w / 2, w / 2, w * q, 0, TAU);
      c.stroke();
    }
    txt(c, 'ИКРА', w / 2, w * 0.34, 215, '#efe6cc', { f: F.r, max: 560 });
    c.save();
    c.translate(w / 2, w * 0.58);
    c.fillStyle = '#e6dfca';
    c.beginPath();
    c.moveTo(-345, 28);
    c.bezierCurveTo(-250, -30, -190, -62, -90, -66);
    c.lineTo(100, -48);
    c.lineTo(130, -98);
    c.lineTo(182, -34);
    c.quadraticCurveTo(250, -20, 290, -50);
    c.lineTo(348, -120);
    c.quadraticCurveTo(320, -20, 340, 48);
    c.lineTo(280, 0);
    c.quadraticCurveTo(210, 18, 170, 24);
    c.lineTo(150, 66);
    c.lineTo(108, 36);
    c.quadraticCurveTo(-20, 62, -120, 52);
    c.lineTo(-138, 92);
    c.lineTo(-190, 46);
    c.quadraticCurveTo(-270, 40, -345, 28);
    c.fill();
    c.fillStyle = '#1f4f93';
    c.beginPath();
    c.arc(-248, 2, 11, 0, TAU);
    c.fill();
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(-160 + i * 48, -12);
      c.lineTo(-142 + i * 48, -26 + i);
      c.lineTo(-124 + i * 48, -12);
      c.lineTo(-142 + i * 48, 2);
      c.fill();
    }
    c.restore();
    txt(c, 'ОСЕТРОВАЯ', w / 2, w * 0.75, 88, '#d9b45a', { f: F.o, w: 700, max: 430, sp: 6 });
    age(c, w, w, 24, { st: 3, scr: 60, fade: 0.25, edge: 0, holes: 7 });
  });
  const v = sub(sub(g, [0.52, 0.42, 0.86], [0, 0.3, 0]), [0, 0, 0], [1.02, 0, 0]);
  put(
    v,
    lathe(
      [
        [0.86, -0.12],
        [0.92, -0.12, 0.012],
        [0.925, 0, 0.035],
        [0.84, 0.012, 0.02],
        [0.8, -0.012, 0.02],
        [0, -0.01]
      ],
      { seg: 110 }
    ),
    mo,
    [0, 0, 0],
    [0, 0, 0],
    0.84
  );
  put(
    v,
    surf((u, w) => [Math.sin(u * TAU) * w * 0.655, -0.003, Math.cos(u * TAU) * w * 0.655], 80, 3, {
      cu: true,
      uv: (u, w) => [0.5 + 0.455 * w * Math.sin(u * TAU), 0.5 - 0.455 * w * Math.cos(u * TAU)]
    }),
    mod(mo, { tex: V, tm: 0, ru: 0.05 })
  );
  return { g, v: { az: 0, el: 40 } };
};

I.kava = () => {
  const g = grp(),
    r = rng(31),
    R = 0.66,
    H = 1.62;
  // plechovka: dno, tělo, zamáčknuté víčko
  put(
    g,
    lathe(
      [
        [0, 0.05],
        [R - 0.05, 0.05],
        [R - 0.03, 0, 0.015],
        [R + 0.03, 0, 0.02],
        [R + 0.03, 0.07, 0.02],
        [R, 0.09],
        [R, H - 0.1],
        [R + 0.03, H - 0.08, 0.015],
        [R + 0.03, H - 0.02, 0.02],
        [R - 0.05, H - 0.02, 0.015],
        [R - 0.08, H - 0.07, 0.012],
        [R - 0.1, H - 0.07, 0.01],
        [R - 0.11, H + 0.015, 0.02],
        [R - 0.17, H + 0.015, 0.02],
        [R - 0.2, H - 0.05, 0.02],
        [0, H - 0.045]
      ],
      { seg: 130 }
    ),
    mod(tin, { c: '#bfa972', ru: 0.25 })
  );
  const zrn = (c: Ctx, x: number, y: number, s: number, rot: number, a: string, b: string) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.fillStyle = a;
      c.beginPath();
      c.ellipse(0, 0, s, s * 0.68, 0, 0, TAU);
      c.fill();
      c.strokeStyle = b;
      c.lineWidth = s * 0.16;
      c.beginPath();
      c.moveTo(-s * 0.9, 0);
      c.bezierCurveTo(-s * 0.3, -s * 0.3, s * 0.3, s * 0.3, s * 0.9, 0);
      c.stroke();
      c.restore();
    },
    L = cnv(1500, 1100, (c, w, h) => {
      c.fillStyle = '#e6d3a4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#5a2a12';
      c.fillRect(0, h * 0.47, w, h * 0.33);
      c.fillStyle = '#a8301c';
      c.fillRect(0, h * 0.44, w, h * 0.03);
      c.fillRect(0, h * 0.8, w, h * 0.03);
      c.fillRect(0, 0, w, h * 0.045);
      const x0 = w / 2;
      // šálek s párou
      c.fillStyle = '#a8301c';
      c.beginPath();
      c.moveTo(x0 - 150, h * 0.23);
      c.lineTo(x0 + 150, h * 0.23);
      c.quadraticCurveTo(x0 + 140, h * 0.385, x0 + 62, h * 0.39);
      c.lineTo(x0 - 62, h * 0.39);
      c.quadraticCurveTo(x0 - 140, h * 0.385, x0 - 150, h * 0.23);
      c.fill();
      c.strokeStyle = '#a8301c';
      c.lineWidth = 24;
      c.beginPath();
      c.arc(x0 + 156, h * 0.292, 42, -1.4, 1.7);
      c.stroke();
      c.beginPath();
      c.moveTo(x0 - 205, h * 0.408);
      c.lineTo(x0 + 205, h * 0.408);
      c.stroke();
      c.strokeStyle = '#5a2a12';
      c.lineWidth = 17;
      for (const q of [-70, 0, 70]) {
        c.beginPath();
        c.moveTo(x0 + q, h * 0.205);
        c.bezierCurveTo(x0 + q - 42, h * 0.165, x0 + q + 42, h * 0.125, x0 + q, h * 0.075);
        c.stroke();
      }
      txt(c, 'КОФЕ', x0, h * 0.635, 330, '#ecd9a8', { f: F.r, max: 800, sp: 10 });
      txt(c, 'РАСТВОРИМЫЙ', x0, h * 0.9, 118, '#5a2a12', { f: F.o, w: 700, max: 700, sp: 6 });
      for (const s of [-1, 1])
        for (const [x, y, q] of [
          [330, 0.13, 0.5],
          [420, 0.26, -0.6],
          [320, 0.36, 1.2],
          [540, 0.12, -0.3],
          [560, 0.35, 0.8]
        ])
          zrn(c, x0 + s * x, h * y, 48, q * s, '#6b3516', '#e6d3a4');
      age(c, w, h, 66, { st: 4, scr: 50, fade: 0.3, edge: 0.5, holes: 9 });
    });
  put(g, pas(R + 0.002, 3.3, 0.1, H - 0.115, { roh: 0 }), label(L, { r: 0.45, coat: 0.3, coatR: 0.2, b: 0 }));
  // kávová zrna u paty
  const z = sdf(
      (x, y, z) =>
        sd.s(sd.i(sd.ell(x, y, z, 0.15, 0.1, 0.105), -y - 0.02, 0.03), sd.ell(x, y - 0.1, z - 0.018 * Math.sin(x * 18), 0.17, 0.05, 0.016), 0.012),
      [-0.18, -0.06, -0.13, 0.18, 0.13, 0.13],
      30
    ),
    zm = M({ c: '#5b3016', r: 0.4, coat: 0.4, coatR: 0.2, va: 0.35, b: 1, bs: 20, ba: 0.08, d: 0.2 });
  for (const [x, zz, ry, rx, rz] of [
    [-0.62, 0.6, 0.4, 0.2, 0.1],
    [-0.3, 0.84, -0.7, 0.5, 0],
    [0.02, 0.76, 1.2, -0.1, 0.2],
    [0.36, 0.86, 0.2, 0.3, -0.2],
    [0.68, 0.62, -1, 0.2, 0.15],
    [0.72, 0.9, 0.7, 0.1, 0],
    [0.08, 1.02, -0.3, 0.4, 0.1]
  ])
    put(g, z, zm, [x, 0.06, zz], [rx, ry, rz], 1.12, { seed: x });
  const Z: Geo[] = [];
  for (let i = 0; i < 70; i++)
    Z.push(move(blob(1, i % 9, 0.4, 1.6, 6), [r.f(-0.8, 0.95), 0.01, r.f(0.66, 1.05)], [r() * 3, r() * 3, 0], r.f(0.01, 0.026)));
  put(g, merge(Z), M({ c: '#4a2611', r: 0.8 }));
  return { g, v: { az: 4, el: 22 } };
};

I.bylinky = () => {
  const g = grp(),
    a = lay(g, 45, 0.14),
    r = rng(9),
    lis = surf(
      (u, v) => [v, (u - 0.5) * 0.42 * Math.pow(Math.sin(Math.pow(v, 0.8) * PI), 0.8), 0.16 * Math.sin(v * 2.6) + 0.22 * Math.abs(u - 0.5)],
      2,
      5
    ),
    kul = sph(1, 7),
    St: Geo[] = [],
    Li: Geo[][] = [[], [], [], []],
    Kv: Geo[][] = [[], [], []],
    n = 44;
  for (let i = 0; i < n; i++) {
    const q = (((i * 17) % n) / (n - 1)) * 2 - 1,
      z = r.f(0, 0.26) * (1 - 0.5 * q * q),
      C = cr(
        [
          [r.f(-1.3, -1.05), q * 0.22 + r.f(-0.03, 0.03), z * 0.7],
          [-0.52, q * 0.11, z * 0.5 + 0.02],
          [0.15, q * 0.3 + r.f(-0.04, 0.04), z],
          [r.f(0.75, 1.32) * (1 - 0.22 * q * q), q * 0.66 + r.f(-0.07, 0.07), z + r.f(-0.04, 0.12)]
        ],
        20
      ),
      e = C[20],
      T = e.clone().sub(C[17]).normalize(),
      uh = Math.atan2(T.y, T.x),
      k = i % 5;
    St.push(sweep(C, 0.012, { rs: 5, s: t => 1.15 - 0.5 * t }));
    for (let j = 0; j < 9; j++) {
      const p = C[9 + Math.floor((j * 11) / 9)],
        s = j % 2 ? 1 : -1;
      Li[(i + j) % 4].push(move(lis.clone(), [p.x, p.y, p.z + 0.01], [r.f(-0.7, 0.7), r.f(-0.5, 0.25), uh + s * r.f(0.35, 1.0)], r.f(0.15, 0.27)));
    }
    if (k === 0) {
      // heřmánek: okvětí a žlutý střed
      const h = roj(kul, 11, j => {
        const t = (j / 11) * TAU;
        return [
          [Math.cos(t) * 0.085, Math.sin(t) * 0.085, 0],
          [0, 0, t],
          [0.062, 0.026, 0.009]
        ];
      });
      const N: P3 = [r.f(-0.4, 0.4), r.f(-0.4, 0.4), 0];
      Kv[0].push(move(h, [e.x, e.y, e.z + 0.06], N));
      Kv[1].push(move(kul.clone(), [e.x, e.y, e.z + 0.075], N, [0.05, 0.05, 0.035]));
    } else if (k === 2)
      // vratič
      Kv[1].push(
        roj(kul, 9, j => {
          const w = 0.035 * Math.sqrt(j);
          return [
            [e.x + Math.cos(j * 2.4) * w, e.y + Math.sin(j * 2.4) * w, e.z + 0.05 - w * 0.2],
            [0, 0, 0],
            [0.034, 0.034, 0.024]
          ];
        })
      );
    else if (k === 3)
      // šalvěj
      Kv[2].push(
        roj(kul, 22, j => {
          const p = C[20 - Math.floor((j * 5) / 22)];
          return [
            [p.x + T.x * r.f(0, 0.05), p.y + Math.cos(j * 2.1) * 0.035, p.z + 0.02 + Math.sin(j * 2.1) * 0.035],
            [0, 0, j * 2.1],
            [0.04, 0.02, 0.02]
          ];
        })
      );
  }
  put(a, merge(St), M({ c: '#8d7c48', r: 0.85, va: 0.5, d: 0.3 }));
  ['#8b8f58', '#6f7a42', '#a39c68', '#8a7646'].forEach((c, i) => put(a, merge(Li[i]), M({ c, r: 0.85, va: 0.5, b: 5, bs: 12, ba: 0.2, d: 0.2 })));
  ['#efe8d4', '#d99a1e', '#7a5a96'].forEach((c, i) => put(a, merge(Kv[i]), M({ c, r: 0.8, va: 0.3, b: 6, bs: 60, ba: 0.2, d: 0.1 })));
  // provázek: pět závitů, mašle, konce
  const pr = M({ c: '#c4a873', r: 1, b: 14, bs: 40, ba: 0.4 }),
    Z = Array.from({ length: 80 }, (_, i) => {
      const t = (i / 79) * 5 * TAU;
      return [-0.62 + (i / 79) * 0.19, Math.cos(t) * 0.165, 0.09 + Math.sin(t) * 0.135] as P3;
    });
  put(a, rope(Z, 0.022, { n: 2 }), pr);
  for (const s of [-1, 1]) {
    const B = (x: number, y: number, z: number): P3 => [-0.52 + s * x, y, z];
    put(a, rope(cr([B(0, 0, 0.23), B(0.12, -0.12, 0.29), B(0.24, -0.3, 0.2), B(0.08, -0.26, 0.22), B(0, -0.02, 0.25)], 30), 0.02, { n: 2 }), pr);
    put(a, rope(cr([B(0, 0, 0.24), B(0.06, -0.22, 0.2), B(0.2, -0.46, 0), B(0.24, -0.6, -0.06)], 24), 0.02, { n: 2 }), pr);
  }
  return { g, v: { az: 0, el: 60 } };
};

I.esus = () => {
  const g = grp(),
    // ledvinový půdorys: vpředu vypouklý, vzadu prohnutý k tělu
    kid = (u: number, k = 1): P2 => {
      const c = Math.cos(u * TAU),
        s = Math.sin(u * TAU),
        x = 0.96 * Math.sign(c) * Math.pow(Math.abs(c), 0.8) * k,
        z = 0.5 * Math.sign(s) * Math.pow(Math.abs(s), 0.82) * k;
      return [x, z - 0.27 * x * x + 0.1];
    },
    la = pmet('#56623c', { w: 0.85, wc: '#b9bcba', wr: 0.4, sc: 0.7, ru: 0.03, d: 0.55 }),
    B = [
      [0.9, 0],
      [0.97, 0.03],
      [1, 0.1],
      ...Array.from({ length: 12 }, (_, i) => [1, 0.2 + i * 0.085]),
      [1.005, 1.2],
      [1.0, 1.23],
      [0.965, 1.2],
      [0.955, 0.8]
    ];
  put(
    g,
    surf(
      (u, v) => {
        const [k, y] = B[Math.round(v * (B.length - 1))],
          [x, z] = kid(u, k),
          d = 0.05 * Math.exp(-(((x + 0.45) / 0.16) ** 2 + ((y - 0.45) / 0.14) ** 2)) * (z > 0 ? 1 : 0);
        return [x, y, z - d];
      },
      150,
      B.length - 1,
      { cu: true, cr: 40 }
    ),
    la
  );
  const lem = Array.from({ length: 90 }, (_, i) => [kid(i / 90, 1.005)[0], 1.225, kid(i / 90, 1.005)[1]] as P3);
  put(g, sweep(lem, 0.03, { rs: 10, closed: true }), mod(alu, { r: 0.35 }));
  // guláš: omáčka, brambory, maso, mrkev, petržel
  put(
    g,
    surf(
      (u, v) => {
        const [x, z] = kid(u, v * 0.96);
        return [x, 1.06 + 0.05 * (1 - v * v) + 0.035 * (fb(x * 3.4, z * 3.4, 1, 3) - 0.5), z];
      },
      90,
      22,
      { cu: true, cr: 60 }
    ),
    M({ c: '#a2521d', c2: '#c97a2b', pat: 1, ps: 5, pa: 0.8, pc: 0.4, r: 0.22, coat: 0.8, coatR: 0.07, b: 1, bs: 9, ba: 0.12, d: 0 })
  );
  const kostka = (s: number) =>
      sdf(
        (x, y, z) => sd.box(x + 0.25 * y, y, z - 0.2 * x, 0.1, 0.09, 0.1, 0.03) + 0.11 * (fb(x * 5 + s, y * 5, z * 5, 3) - 0.5),
        [-0.24, -0.2, -0.24, 0.24, 0.2, 0.24],
        26,
        { col: (_x, y, _z, _a, ny) => mixc('#e6c878', '#b8651f', ss(0.03, -0.05, y) + 0.35 * ss(0.4, 0, ny)) }
      ),
    K = [kostka(1), kostka(4), kostka(8)],
    bm = M({ c: '#fff', r: 0.5, coat: 0.35, coatR: 0.15, va: 0.3, b: 1, bs: 16, ba: 0.15, d: 0 }),
    mm = M({ c: '#7c4424', r: 0.55, coat: 0.35, coatR: 0.18, va: 0.5, b: 8, bs: [8, 30, 8], ba: 0.5, d: 0 }),
    cm = M({ c: '#e2701a', r: 0.35, coat: 0.5, coatR: 0.12, va: 0.2, d: 0 });
  [
    [-0.7, 0.04, 0, 0.4, 1.0],
    [-0.38, 0.36, 1, 1.0, 1.1],
    [-0.12, 0.04, 0, 2.0, 1.2],
    [0.14, 0.4, 0, 0.2, 1.1],
    [-0.42, -0.1, 1, 0.1, 0.9],
    [0.62, 0.14, 0, 1.3, 1.0],
    [0.24, -0.14, 1, 2.2, 1.2],
    [-0.12, 0.42, 1, 0.7, 0.85],
    [-0.56, 0.2, 0, 2.6, 0.75],
    [0.42, 0.34, 1, 1.9, 0.8]
  ].forEach(([x, z, t, ry, s], i) =>
    put(g, t ? blob(0.13, i, 0.34, 1.5, 22, [1.15, 0.7, 0.9]) : K[i % 3], t ? mm : bm, [x, 1.105, z], [ry * 0.2, ry, 0.1], s, { seed: i })
  );
  for (const [x, z, rx] of [
    [-0.24, 0.2, 0.3],
    [0.36, 0.22, -0.3],
    [-0.58, 0.26, 0.2],
    [0.06, 0.2, 0.5],
    [-0.24, -0.2, -0.3]
  ])
    put(g, cyl(0.09, 0.05, 0.015, { seg: 26 }), cm, [x, 1.15, z], [rx, 0, rx * 0.8]);
  const r = rng(4),
    ptz = surf((u, v) => [v, (u - 0.5) * 0.7 * Math.sin(v * PI), 0], 2, 3);
  put(
    g,
    roj(ptz, 34, () => {
      const [x, z] = kid(r(), Math.sqrt(r()) * 0.85);
      return [[x, 1.13 + r() * 0.05, z], [-PI / 2 + r.f(-0.4, 0.4), 0, r() * 6], r.f(0.05, 0.09)];
    }),
    M({ c: '#4f7a2a', r: 0.5 })
  );
  // lžíce opřená o okraj
  const S = sub(g, [0.42, 1.12, 0.1], [0.12, -0.35, -0.86]),
    dr = mod(steel, { r: 0.32, d: 0.4 });
  put(
    S,
    sweep(
      cr(
        [
          [0, -0.1, 0],
          [0, 0.25, 0.02],
          [0, 0.7, 0],
          [0, 1.12, 0.03],
          [0, 1.3, 0]
        ],
        26
      ),
      rect(0.1, 0.028, 0.4),
      { up: [0, 0, 1], s: t => [0.75 + 0.75 * ss(0.4, 0.95, t), 1] }
    ),
    mod(alu, { c: '#c4c6c6', r: 0.3, sc: 0.6 })
  );
  // drátěné ucho s oušky
  const ucho = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * PI,
      h = Math.pow(Math.sin(t), 0.62) * 0.74;
    return [-Math.cos(t) * 1.03, 1.05 + h * 0.72, -0.16 - h * 0.7] as P3;
  });
  put(g, sweep(ucho, 0.03, { rs: 10, cap: 'round' }), dr);
  for (const s of [-1, 1]) {
    const o = ext('M -.09 -.2 Q -.1 -.24 0 -.24 Q .1 -.24 .09 -.2 L .07 .05 Q 0 .13 -.07 .05 Z', 0.03, 0.01);
    put(g, o, la, [s * 0.985, 1.03, -0.15], [0, (s * PI) / 2 + s * 0.12, 0]);
    for (const y of [-0.15, -0.05]) put(g, sph(0.022, 12), dr, [s * 1.005, 1.03 + y, -0.15]);
  }
  return { g, v: { az: 8, el: 37 } };
};

I.uhlicko = () => {
  const g = grp(),
    a = sub(g, [-0.2, 0, -0.25]),
    r = rng(3),
    R = 0.52,
    H = 1.46;
  const L = cnv(1400, 1000, (c, w, h) => {
    c.fillStyle = '#e4dcc6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f7a68';
    c.fillRect(0, 0, w, h * 0.17);
    c.fillRect(0, h * 0.83, w, h * 0.17);
    c.fillStyle = '#1b1a19';
    c.fillRect(0, h * 0.3, w, h * 0.3);
    txt(c, 'УГОЛЬ', w / 2, h * 0.455, 270, '#efe6cc', { f: F.r, max: 740, sp: 6 });
    txt(c, 'АКТИВИРОВАННЫЙ', w / 2, h * 0.68, 104, '#1b1a19', { f: F.o, w: 700, max: 730 });
    txt(c, '50 таблеток по 0,25 г', w / 2, h * 0.77, 68, '#1b1a19', { f: F.n, b: true, max: 620 });
    txt(c, 'АПТЕКА', w / 2, h * 0.09, 104, '#e4dcc6', { f: F.r, sp: 14 });
    txt(c, 'Ц. 5 коп.', w / 2, h * 0.92, 92, '#e4dcc6', { f: F.o, w: 600 });
    age(c, w, h, 38, { st: 5, scr: 26, fade: 0.4, edge: 0.4, holes: 8 });
  });
  put(
    a,
    lathe(
      [
        [0, 0.02],
        [R - 0.02, 0.02],
        [R, 0, 0.01],
        [R + 0.012, 0.05, 0.015],
        [R, 0.07],
        [R, H, 0.012],
        [R - 0.05, H, 0.012],
        [R - 0.05, 0.9],
        [0, 0.9]
      ],
      { seg: 110 }
    ),
    paper('#dbd0b4', { bs: 9, ba: 0.08 })
  );
  put(a, pas(R + 0.002, 3.6, 0.09, H - 0.03, { m: 4 }), label(L));
  // tablety: čočka s půlicí rýhou
  const T = sdf(
      (x, y, z) => {
        const c = sd.i(sd.cyl(x, y, z, 0.19, 0.062, 0.012), sd.i(sd.sph(x, y + 0.4, z, 0.475), sd.sph(x, y - 0.4, z, 0.475), 0.01), 0.02);
        return sd.s(c, sd.box(x, y - 0.085, z, 0.3, 0.03, 0.013, 0.004), 0.012);
      },
      [-0.21, -0.09, -0.21, 0.21, 0.09, 0.21],
      21
    ),
    tm = M({ c: '#26262a', r: 0.62, coat: 0.12, coatR: 0.35, va: 0.3, b: 1, bs: 40, ba: 0.14, w: 0.5, wc: '#6e6d6c', wm: 0, d: 0.3, dc: '#8a867c' });
  for (const [x, y, z, ry] of [
    [-0.2, 0.95, 0.12, 0.4],
    [0.12, 0.98, -0.1, 1.4]
  ])
    put(a, T, tm, [x, y, z], [0.4, ry, 0.3], 0.9);
  [
    [-0.72, 0.07, 0.56, 0, 0.5, 0],
    [-0.36, 0.07, 0.64, 0, 1.2, 0],
    [0.02, 0.07, 0.6, 0, -0.4, 0],
    [-0.56, 0.2, 0.62, 0.1, 2.2, 0.16],
    [-0.16, 0.2, 0.64, -0.12, 0.1, -0.12],
    [0.38, 0.07, 0.9, 0, 0.9, 0],
    [-0.12, 0.07, 1.0, 0, 0.2, 0],
    [-0.54, 0.07, 1.0, 0, 1.8, 0],
    [-0.86, 0.07, 0.96, 0, 0.8, 0],
    [0.2, 0.16, 0.98, 0.1, 1.5, -0.5]
  ].forEach(([x, y, z, rx, ry, rz], i) => put(g, T, tm, [x, y, z], [rx, ry, rz], 1, { seed: i }));
  put(
    g,
    roj(sph(1, 6), 50, () => [[r.f(-0.8, 0.7), 0.004, r.f(0.55, 1.25)], [0, 0, 0], r.f(0.006, 0.018)]),
    tm
  );
  // víčko opřené o dózu
  put(
    g,
    lathe(
      [
        [0, 0],
        [0.53, 0, 0.02],
        [0.55, 0.03, 0.02],
        [0.55, 0.26, 0.012],
        [0.51, 0.26, 0.012],
        [0.5, 0.05],
        [0, 0.05]
      ],
      { seg: 90 }
    ),
    paper('#1f7a68', { wc: '#d8cfb4', w: 0.7, bs: 9, ba: 0.08 }),
    [0.68, 0.53, 0.34],
    [PI / 2 - 0.32, 0, -0.35]
  );
  return { g, v: { az: 0, el: 27 } };
};

I.dlaha = () => {
  const g = grp(),
    a = lay(g, 44, 0.1),
    r = rng(6),
    dr = wood('#c39a62', '#86592c', { ps: [0.8, 9, 9], d: 0.5, w: 0.3, sc: 0.3 }),
    ga = M({ c: '#e9e1cd', r: 0.95, va: 0.22, b: 3, bs: 70, ba: 0.5, d: 0.45, dc: '#8a6f4c', sh: 0.15 });
  // dvě laťky
  const la = ext(
    'M -1.36 -.18 L 1.36 -.18 Q 1.48 -.18 1.48 0 Q 1.48 .18 1.36 .18 L -1.36 .18 Q -1.48 .18 -1.48 0 Q -1.48 -.18 -1.36 -.18 Z',
    0.09,
    0.02
  );
  put(a, la, dr, [0.03, 0.23, 0], [0, 0, 0.012], 1, { seed: 1 });
  put(a, la, dr, [-0.04, -0.23, 0], [0, 0, -0.016], 1, { seed: 7 });
  // závity obvazu kolem obou latí: x0 střed, n počet, sk zešikmení
  const ob = obvod(0.92, 0.2, 0.09),
    omot = (x0: number, n: number, krok: number, sk: number, s: number) =>
      put(
        a,
        surf(
          (u, v) => {
            const t = u * n,
              [y, z] = ob(t + 0.25 + s * 0.1),
              k = 1 + 0.02 * s * 0.5 + 0.035 * (t / n) + 0.018 * (n3(t * 9, v * 2, s) - 0.5),
              x = x0 + (t - n / 2) * krok + (v - 0.5) * 0.26 + (sk * y) / 0.92;
            return [x + 0.018 * Math.sin(t * 9 + s) + 0.012 * (n3(t * 14, v * 5, s) - 0.5), y * k, z * k * 1.08 + 0.004 * Math.sin(v * 9 + t * 5)];
          },
          Math.round(n * 46),
          5,
          { th: 0.012, cr: 60 }
        ),
        ga,
        [0, 0, 0],
        [0, 0, 0],
        1,
        { seed: s }
      );
  omot(-0.92, 4.1, 0.085, 0.05, 1);
  omot(0.92, 4.1, 0.085, -0.04, 2);
  omot(-0.02, 2.2, 0.05, 0.62, 3);
  omot(0.02, 2.2, 0.05, -0.62, 6);
  // volný konec s třásněmi
  const C = cr(
      [
        [0.98, 0.1, 0.13],
        [1.0, -0.36, 0.13],
        [1.03, -0.56, 0],
        [1.17, -0.72, -0.06],
        [1.08, -0.86, 0.02],
        [1.13, -1.02, -0.07]
      ],
      40
    ),
    E = C[40];
  put(a, sweep(C, rect(0.23, 0.014, 0.4), { up: [0.1, 0.1, 1], tw: t => 0.25 * Math.sin(t * 7) }), ga);
  const N = Array.from({ length: 16 }, () => {
    const x = r.f(-0.1, 0.1),
      P = (k: number, dx: number, dy: number): P3 => [E.x + x * k + dx, E.y + x * 0.5 - dy, E.z];
    return sweep([P(0.9, 0, -0.02), P(1.1, 0.03, 0.05), P(1.2, r.f(0.04, 0.09), r.f(0.09, 0.16))], 0.006, { rs: 4 });
  });
  put(a, merge(N), ga);
  // zavírací špendlík
  const sp = mod(steel, { r: 0.2 }),
    D: P3[] = [
      [-0.12, 0.02, 0],
      [0.1, 0.045, 0.02],
      [0.17, 0, 0],
      [0.1, -0.045, 0],
      [-0.12, -0.02, 0]
    ];
  put(a, sweep(cr(D, 24), 0.011, { rs: 7, cap: 'round' }), sp, [0.94, 0.12, 0.14], [0, 0, 0.5]);
  put(a, rbox(0.07, 0.085, 0.035, 0.015), sp, [0.835, 0.062, 0.145], [0, 0, 0.5]);
  return { g, v: { az: 0, el: 60 } };
};

/** Ampulka podél osy y: skleněné tělíčko s náplní, krček, barevný kroužek, případně potisk. */
export const ampule = (g: THREE.Object3D, p: P3, r: P3, s: number, ab: P3, krouzek: string, tisk?: any) => {
  const h = sub(g, p, r, s);
  put(
    h,
    lathe(
      [
        [0, 0.02],
        [0.12, 0, 0.05],
        [0.16, 0.08, 0.05],
        [0.16, 0.78, 0.09],
        [0.062, 0.94, 0.05],
        [0.062, 1.0, 0.03],
        [0.085, 1.12, 0.06],
        [0.03, 1.42, 0.04],
        [0, 1.44]
      ],
      { seg: 40, cr: 60 }
    ),
    glass('#e9f1ee', { r: 0.02 })
  );
  put(
    h,
    lathe(
      [
        [0, 0.05],
        [0.125, 0.04, 0.04],
        [0.14, 0.76, 0.08],
        [0, 0.78]
      ],
      { seg: 32, cr: 60 }
    ),
    liquid(ab)
  );
  put(h, pas(0.066, TAU, 0.945, 1.005, { n: 24, m: 1 }), M({ c: krouzek, r: 0.4 }));
  if (tisk) put(h, pas(0.161, 3.4, 0.2, 0.66, { n: 30, m: 2 }), tisk);
  return h;
};

I.morfium = () => {
  const g = grp(),
    a = sub(g, [0, 0, -0.18]),
    W = 1.9,
    D = 1.12,
    pl = pmet('#4d5a49', { w: 0.7, ru: 0.16, sc: 0.6, coat: 0.25 });
  // miska z plechu: dno i víčko
  const miska = (H: number) => {
    const P = [
        [0.5, 0],
        [0.035, 0],
        [0.01, 0.015],
        [0, 0.04],
        [0, H],
        [0.022, H],
        [0.03, 0.045],
        [0.5, 0.04]
      ],
      O = P.map(([o]) => obvod(W - 2 * o, D - 2 * o, Math.max(0.002, 0.13 - o)));
    return surf(
      (u, v) => {
        const i = Math.round(v * 7),
          [x, z] = O[i](u);
        return [x, P[i][1], z];
      },
      120,
      7,
      { cu: true, cr: 34 }
    );
  };
  put(a, miska(0.26), pl);
  const vi = sub(sub(a, [0, 0.27, -D / 2 - 0.01], [1.08, 0, 0]), [0, 0, -D / 2]);
  put(vi, miska(0.14), pl);
  for (const x of [-0.55, 0.55]) put(a, cyl(0.035, 0.32, 0.01, { seg: 20 }), mod(steel, { ru: 0.2 }), [x, 0.27, -D / 2 - 0.02], [0, 0, PI / 2]);
  // štítek uvnitř víčka
  const L = cnv(1300, 700, (c, w, h) => {
    c.fillStyle = '#e8dfc6';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#a3201c';
    c.lineWidth = 16;
    c.strokeRect(26, 26, w - 52, h - 52);
    txt(c, 'МОРФИН', w / 2, h * 0.35, 265, '#a3201c', { f: F.r, max: 1080 });
    c.fillStyle = '#1d1a17';
    c.fillRect(70, h * 0.57, w - 140, h * 0.18);
    txt(c, 'ОБЕЗБОЛИВАЮЩЕЕ', w / 2, h * 0.665, 100, '#e8dfc6', { f: F.o, w: 700, max: 1000, sp: 8 });
    txt(c, 'раствор 1% · 6 ампул по 1 мл', w / 2, h * 0.85, 84, '#1d1a17', { f: F.n, b: true, max: 1060 });
    age(c, w, h, 63, { st: 5, scr: 10, fade: 0.35, edge: 0.6 });
  });
  put(
    vi,
    surf((u, v) => [(u - 0.5) * (W - 0.2), 0.052, (0.5 - v) * (D - 0.18)], 6, 6),
    label(L)
  );
  // vlnitá lepenka s ampulkami
  put(
    a,
    surf((u, v) => [(u - 0.5) * (W - 0.1), 0.1 + 0.05 * Math.cos(u * 6 * TAU), (0.5 - v) * (D - 0.1)], 96, 2, { cr: 60 }),
    paper('#c9b78e', { bs: 20 })
  );
  const T = cnv(512, 256, (c, w, h) => {
      txt(c, 'МОРФИН', w / 2, h * 0.36, 100, '#7a1a16', { f: F.o, w: 700, max: 400 });
      txt(c, '1% 1 мл', w / 2, h * 0.76, 84, '#2a2a28', { f: F.o, w: 600, max: 360 });
    }),
    ti = M({ c: '#fff', tex: T, tm: 2, r: 0.6, d: 0 });
  for (let i = 0; i < 6; i++) if (i !== 4) ampule(a, [(i - 2.5) * 0.3, 0.24, 0.4], [-PI / 2, 0, 0], 0.62, [0.35, 0.6, 1.5], '#2a5ca8', ti);
  // syreta: zploštělá cínová tuba s jehlou v krytce
  const y = sub(g, [0.1, 0.13, 0.86], [0, 0.2, -PI / 2]),
    cer = M({ c: '#b3241e', r: 0.4, coat: 0.3 });
  put(
    y,
    surf(
      (u, v) => {
        const t = u * TAU,
          f = ss(0.55, 0, v),
          k = v > 0.94 ? mix(1, 0.35, (v - 0.94) / 0.06) : 1,
          p = 0.012 * (rd(Math.cos(t) * 2 + v * 5, Math.sin(t) * 2, 3) - 0.5);
        return [Math.cos(t) * (mix(0.14, 0.016, f) + p) * k, -0.62 + v * 0.8, Math.sin(t) * (mix(0.14, 0.2, f) + p) * k];
      },
      44,
      30,
      { cu: true, cr: 50 }
    ),
    M({ c: '#d5d0c0', r: 0.35, m: 0.25, coat: 0.3, coatR: 0.2, va: 0.25, b: 5, bs: 5, ba: 0.12, d: 0.4, w: 0.5, wc: '#a9aaa8' })
  );
  put(y, rbox(0.045, 0.09, 0.42, 0.012), alu, [0, -0.6, 0]);
  put(y, pas(0.145, TAU, -0.08, 0.1, { n: 40, m: 1 }), cer);
  put(
    y,
    lathe(
      [
        [0, 0.17],
        [0.075, 0.17, 0.01],
        [0.075, 0.28, 0.01],
        [0.05, 0.29],
        [0, 0.3]
      ],
      { seg: 30 }
    ),
    cer
  );
  put(y, cyl(0.011, 0.36, 0.002, { seg: 10 }), steel, [0, 0.46, 0]);
  put(
    y,
    lathe(
      [
        [0.062, 0.29],
        [0.062, 0.68, 0.03],
        [0.02, 0.74, 0.02],
        [0, 0.745]
      ],
      { seg: 30, cr: 60 }
    ),
    glass('#dfe9e4')
  );
  return { g, v: { az: 0, el: 38, q: 1.4 } as any };
};

I.adrenalin = () => {
  const g = grp(),
    a = lay(g, 44, 0.26),
    X = sub(a, [0, 0, 0], [0, 0, -PI / 2]),
    cm = mod(steel, { c: '#b9bcbc', r: 0.2, sc: 0.5, d: 0.4 }),
    ko = (P: number[][], m: any, seg = 60) => put(X, lathe(P, { seg, cr: 50 }), m);
  // sklo, roztok, píst
  ko(
    [
      [0.235, -0.62],
      [0.25, -0.62],
      [0.25, 0.86],
      [0.235, 0.86]
    ],
    glass('#dfeaea', { r: 0.02 })
  );
  ko(
    [
      [0, -0.15],
      [0.222, -0.15, 0.01],
      [0.222, 0.83, 0.02],
      [0, 0.85]
    ],
    liquid([0.5, 0.25, 0.9])
  );
  ko(
    [
      [0, -0.33],
      [0.225, -0.32, 0.015],
      [0.225, -0.15, 0.015],
      [0, -0.15]
    ],
    rubber('#2b2a2a', { r: 0.5 })
  );
  ko(
    [
      [0, -1.21],
      [0.06, -1.21],
      [0.06, -0.32],
      [0, -0.32]
    ],
    cm,
    30
  );
  // kovové objímky, křidélka, prstenec, jehla
  ko(
    [
      [0.245, 0.73],
      [0.275, 0.74, 0.015],
      [0.275, 0.88, 0.02],
      [0.2, 0.94, 0.03],
      [0.085, 0.98, 0.02],
      [0.075, 1.06, 0.01],
      [0, 1.06]
    ],
    cm
  );
  ko(
    [
      [0.06, -0.72],
      [0.275, -0.7, 0.02],
      [0.275, -0.56, 0.015],
      [0.245, -0.55]
    ],
    cm
  );
  const kr = ext('M -.52 -.09 Q -.56 0 -.52 .09 L -.26 .2 Q 0 .3 .26 .2 L .52 .09 Q .56 0 .52 -.09 L .26 -.2 Q 0 -.3 -.26 -.2 Z', 0.05, 0.015);
  put(X, kr, cm, [0, -0.72, 0], [PI / 2, 0, 0]);
  put(X, tor(0.16, 0.036, 50, 14), cm, [0, -1.36, 0]);
  ko(
    [
      [0, 1.05],
      [0.055, 1.05, 0.01],
      [0.07, 1.12, 0.01],
      [0.07, 1.22, 0.02],
      [0.03, 1.26],
      [0.017, 1.27],
      [0.0145, 1.86],
      [0, 1.93]
    ],
    mod(steel, { c: '#d4d6d6', r: 0.18 }),
    24
  );
  // červený pás s nápisem a stupnice
  const P = cnv(1000, 800, (c, w, h) => {
      c.fillStyle = '#c3201b';
      c.fillRect(0, 0, w, h);
      txt(c, 'АДРЕНАЛИН', w / 2, h / 2, 210, '#f3ead2', { f: F.r, max: 900 });
      age(c, w, h, 14, { st: 2, scr: 24, fade: 0.2, edge: 0.2, holes: 2 });
    }),
    s = cnv(1000, 500, (c, w, h) => {
      c.strokeStyle = '#23231f';
      for (let i = 0; i <= 12; i++) {
        c.lineWidth = i % 4 ? 12 : 18;
        c.beginPath();
        c.moveTo(w * (0.04 + i * 0.077), h * 0.98);
        c.lineTo(w * (0.04 + i * 0.077), h * (i % 4 ? 0.6 : 0.36));
        c.stroke();
      }
    }),
    // u podél stříkačky zleva doprava, v nahoru; čelem ke kameře
    st = (y0: number, y1: number, b0: number, b1: number, R: number) =>
      surf(
        (u, v) => {
          const t = mix(b0, b1, v);
          return [-Math.sin(t) * R, mix(y0, y1, u), Math.cos(t) * R];
        },
        4,
        40
      );
  put(X, st(-0.14, 0.7, -1.9, 1.9, 0.256), M({ c: '#fff', tex: P, tm: 0, r: 0.35, coat: 0.4, coatR: 0.12, d: 0.15 }));
  put(X, st(-0.52, -0.2, -0.9, 0.6, 0.253), M({ c: '#fff', tex: s, tm: 2, r: 0.5, d: 0 }));
  // ampulka s červeným proužkem
  const am = ampule(a, [0.2, -0.62, -0.08], [0, 0, -PI / 2 - 0.16], 0.92, [0.5, 0.25, 0.9], '#c3201b');
  put(am, pas(0.162, TAU, 0.34, 0.6, { n: 40, m: 1 }), M({ c: '#c3201b', r: 0.35, coat: 0.4 }));
  return { g, v: { az: 0, el: 62, q: 1.5 } as any };
};

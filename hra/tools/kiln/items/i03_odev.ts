// Oblečení a výstroj – tesané z SDF hmoty.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, alu, brass, paint as pmet, wood, leather, cloth, rubber, bake, plast } from './mats';
import {
  puv,
  hitS,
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
  type Geo
} from './kit';
/** Přezka na řemen. */
const buckle = (g: THREE.Object3D, p: P3, r: P3, w = 0.13, h = 0.11, m = steel) => {
  const s = sub(g, p, r),
    q = w / 2,
    e = h / 2;
  put(
    s,
    sweep(
      [
        [-q, -e, 0],
        [q, -e, 0],
        [q, e, 0],
        [-q, e, 0]
      ].flatMap((a, i, L) => {
        const b = L[(i + 1) % 4];
        return [0, 0.33, 0.66].map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t), 0] as P3);
      }),
      0.0135,
      { closed: true, rs: 8 }
    ),
    m
  );
  put(
    s,
    sweep(
      [
        [0, e, 0],
        [0, -e * 0.9, 0.012]
      ],
      0.009,
      { rs: 6 }
    ),
    m
  );
  return s;
};

I.vatnik = () => {
  const g = grp(),
    S = 0.205,
    seam = (s: number, y: number, a = 1) => {
      const q = Math.abs(((((s / S) % 1) + 1) % 1) - 0.5) * S,
        e = S / 2 - q;
      return (
        a *
        (0.015 * Math.exp(-(e * e) / 0.00034) -
          0.015 * Math.sin((cl(e / (S / 2)) * PI) / 2) +
          0.0045 * Math.sin(y * 48 + 9 * n3(s * 9, y * 5)) * Math.exp(-(e * e) / 0.0012))
      );
    };
  const sl = (x: number, y: number, z: number) => {
    const A: P3 = [0.55, 1.44, 0],
      B: P3 = [0.76, 0.92, 0.04],
      C: P3 = [0.81, 0.34, 0.16],
      d1 = sd.cap(x, y, z, A, B, 0.215, 0.195),
      d2 = sd.cap(x, y, z, B, C, 0.195, 0.172),
      t = cl((1.44 - y) / 1.1),
      cx = t < 0.5 ? mix(A[0], B[0], t * 2) : mix(B[0], C[0], t * 2 - 1),
      cz = t < 0.5 ? mix(A[2], B[2], t * 2) : mix(B[2], C[2], t * 2 - 1),
      a = Math.atan2(x - cx, z - cz);
    let d = sd.u(d1, d2, 0.1) + seam(a * 0.19 + 0.03, y);
    d += 0.05 * (rd(x * 2.2, y * 5.5 + z * 3, z * 2.2) - 0.5) * ss(0.55, 0.8, y) * ss(1.2, 0.95, y) + 0.02 * (fb(x * 5, y * 5, z * 5, 2) - 0.5);
    return Math.max(d, -(y - 0.33 + 0.15 * (z - 0.17)));
  };
  const tor_ = (x0: number, y: number, z: number) => {
    const x = Math.abs(x0);
    let d = sd.box(x0, y - 0.76, z, 0.62 + 0.03 * ss(0.5, 0, y), 0.78, 0.3, 0.26);
    d = sd.u(d, sd.cap(x, y, z, [0, 1.5, 0], [0.4, 1.47, 0], 0.25, 0.235), 0.16);
    const s = z > 0 || Math.abs(x0) < 0.5 ? x0 : x0;
    d += seam(
      Math.abs(x0) < 0.46 ? s : Math.sign(x0) * (0.46 + Math.atan2(Math.abs(x0) - 0.46, Math.abs(z) + 0.05) * 0.3),
      y,
      z > 0 && x0 > -0.05 && x0 < 0.11 ? 0 : 1
    );
    d += 0.03 * (fb(x0 * 2.6, y * 3.2, z * 2.6, 3) - 0.5) + 0.02 * (rd(x0 * 3, y * 7, z * 3 + 5) - 0.5) * ss(0.7, 0.1, y);
    if (z > 0) {
      const pl = Math.max(-0.045 - x0, x0 - 0.105);
      d -= 0.016 * ss(0.012, -0.012, pl);
      d += 0.012 * Math.exp(-(pl * pl) / 0.00012);
      const px = Math.abs(x - 0.335) - 0.175,
        py = Math.abs(y - 0.47) - 0.19,
        pk = Math.max(px, py);
      d -= 0.022 * ss(0.012, -0.012, pk);
      d += 0.014 * Math.exp(-((pk + 0.022) ** 2) / 0.00008);
      const fl = Math.max(px - 0.01, Math.abs(y - 0.62) - 0.065);
      d -= 0.018 * ss(0.01, -0.01, fl);
    }
    return Math.max(d, -(y - 0.02 - 0.02 * Math.sin(x0 * 5)));
  };
  const f = (x0: number, y: number, z: number) => {
    const x = Math.abs(x0);
    let d = sd.u(tor_(x0, y, z), sl(x, y, z + (x0 < 0 ? 0.03 : 0)), 0.05);
    const R = Math.hypot(x0, (z + 0.01) * 1.12),
      col = Math.max(Math.abs(R - 0.245 - 0.05 * (y - 1.7)) - 0.042, Math.abs(y - 1.76 + 0.1 * z) - 0.15),
      gap = z > 0 ? 0.05 + 0.32 * Math.max(0, y - 1.62) - x : -1;
    d = sd.u(d, Math.max(col, gap), 0.05);
    d = sd.s(d, sd.cap(x0, y, z, [0, 1.62, 0], [0, 2.3, 0], 0.205), 0.03);
    return sd.s(d, sd.ell(x0 + 0.4, y - 1.13, z - 0.33, 0.045, 0.1, 0.07), 0.02);
  };
  put(
    g,
    sdf(f, [-1.15, -0.02, -0.5, 1.15, 2.02, 0.56], 170, {
      lip: 1.5,
      col: (x, y, z) =>
        mixc(
          mixc('#ffffff', '#c9c2b0', fb(x * 3, y * 3, z * 3, 3)),
          '#5d5140',
          cl(ss(0.3, 0.0, y) * 0.5 + ss(0.55, 0.32, y) * ss(0.65, 0.8, Math.abs(x)) * 0.55 + ss(0.6, 0.8, fb(x * 4 + 5, y * 4, z * 4, 3)) * 0.4)
        )
    }),
    cloth('#767050', { bs: 74, ba: 0.2, w: 0, d: 0.5, dc: '#3a3220', va: 0.5 })
  );
  // vata z díry, límec, knoflíky, záplata
  put(
    g,
    sdf(
      (x, y, z) => sd.ell(x + 0.4 - 0.05 * Math.sin(y * 14), y - 1.12, z - 0.295, 0.075, 0.115, 0.045) + 0.1 * (fb(x * 19, y * 19, z * 19, 4) - 0.5),
      [-0.56, 0.92, 0.2, -0.24, 1.32, 0.42],
      80
    ),
    M({ c: '#ddd5c0', r: 1, b: 8, bs: 24, ba: 0.5, d: 0.2, sh: 0.2 })
  );
  for (let i = 0; i < 5; i++) {
    const y = 0.26 + i * 0.32,
      p = hitS(f, [0.03, y, 1], [0, 0, -1], 0.004);
    put(
      g,
      lathe(
        [
          [0, 0.012],
          [0.012, 0.012],
          [0.03, 0.016],
          [0.043, 0.012, 0.004],
          [0.046, 0]
        ],
        { seg: 24 }
      ),
      bake('#2a2018', { d: 0.3 }),
      p,
      [PI / 2, 0, 0]
    );
  }
  const P = (u: number, v: number): P3 =>
    hitS(f, [0.36 + (u - 0.5) * 0.26 + 0.02 * Math.sin(v * 5), 1.12 + (v - 0.5) * 0.24 + 0.015 * Math.sin(u * 6), 1], [0, 0, -1], 0.016);
  put(g, surf(P, 16, 16, {}), cloth('#4d4a42', { ps: 9, pat: 7, c2: '#6a5f50', pa: 0.5, bs: 60, d: 0.5, w: 0 }));
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * 4,
      k = t | 0,
      e = t - k,
      a: P2 = k === 0 ? [e, 0] : k === 1 ? [1, e] : k === 2 ? [1 - e, 1] : [0, 1 - e],
      b: P2 = [0.5 + (a[0] - 0.5) * 0.84, 0.5 + (a[1] - 0.5) * 0.84],
      p0 = P(...a),
      p1 = P(...b);
    put(
      g,
      sweep(
        [
          [p0[0] + (p0[0] - p1[0]) * 0.4, p0[1] + (p0[1] - p1[1]) * 0.4, p0[2] + 0.004],
          [p1[0], p1[1], p1[2] + 0.012]
        ],
        0.006,
        { rs: 5 }
      ),
      M({ c: '#d4c9a8', r: 0.9, d: 0.2 })
    );
  }
  return { g, v: { az: 17, el: 12 } };
};

I.valenky = () => {
  const g = grp(),
    foot = (x: number, y: number, z: number) => {
      let d = sd.cap(x * 1.0, y, z, [0, 0.24, -0.12], [0, 0.2, 0.52], 0.255, 0.215);
      d = sd.u(d, sd.ell(x, y - 0.2, z - 0.5, 0.235, 0.2, 0.27), 0.12);
      return d;
    };
  const boot = (sd_: number, fold: boolean) => (x: number, y: number, z: number) => {
    const s = sd.cap(x, y * 1, (z + 0.13 - 0.035 * Math.sin(y * 2)) * 0.9, [0, 0.3, 0], [0, 1.72, 0], 0.27, 0.3);
    let d = sd.u(foot(x, y, z), s, 0.24);
    d = Math.max(d, y - 1.62);
    d += 0.05 * (rd(x * 1.6 + sd_, y * 4.2, z * 1.9) - 0.5) * ss(0.35, 0.6, y) * ss(1.45, 1.1, y) + 0.03 * (fb(x * 4 + sd_, y * 4, z * 4, 3) - 0.5);
    if (fold)
      d = sd.u(
        d,
        Math.max(
          sd.cap(x, y, (z + 0.15) * 0.9, [0, 1.2, 0], [0, 1.72, 0], 0.335, 0.345) + 0.02 * (fb(x * 5, y * 5, z * 5, 2) - 0.5),
          y - 1.625,
          1.26 + 0.05 * Math.sin(x * 6 + z * 3) - y
        ),
        0.015
      );
    d = sd.s(d, sd.cap(x, y, (z + 0.15) * 0.9, [0, 0.7, 0], [0, 2, 0], 0.215, 0.235), 0.05);
    return Math.max(d, -y + 0.015);
  };
  const lo = (x: number, y: number, z: number) =>
    sd.u(foot(x, y, z), sd.cap(x, y, (z + 0.13 - 0.035 * Math.sin(y * 2)) * 0.9, [0, 0.3, 0], [0, 0.9, 0], 0.27, 0.28), 0.24);
  const fe = (c: string) => M({ c, r: 1, va: 0.4, b: 8, bs: 15, ba: 0.42, b2: 1, bs2: 60, ba2: 0.3, sh: 0.3, shc: '#cfc7b8', d: 0.6, dc: '#2e271d' }),
    gal = (s: number) => (x: number, y: number, z: number) => {
      const e = lo(x, y, z) - 0.04,
        t = y - 0.27 - 0.05 * Math.cos((z - 0.2) * 3) + 0.1 * Math.exp(-((z - 0.18) ** 2) * 26);
      let d = sd.i(e, t, 0.02);
      d = sd.i(d, -y, 0.03);
      return d - 0.006 * ss(0.05, 0.035, y) + 0.004 * Math.sin(z * 60) * ss(0.09, 0.06, y);
    };
  const ru = rubber('#1e1c1b', { r: 0.16, coat: 0.6, coatR: 0.1, d: 0.55, dc: '#4a3b28', va: 0.3, sc: 0.4, wc: '#77716a' });
  const B = (p: P3, ry: number, s: number, fold: boolean, c: string) => {
    const h = sub(g, p, [0, ry, 0]);
    put(h, sdf(boot(s, fold), [-0.42, 0, -0.56, 0.42, 1.68, 0.86], 120), fe(c));
    put(h, sdf(gal(s), [-0.4, -0.02, -0.5, 0.4, 0.5, 0.9], 110), ru);
    put(
      h,
      sdf(
        (x, y, z) => {
          const e = lo(x, y, z) - 0.014,
            t = y - 0.285 - 0.05 * Math.cos((z - 0.2) * 3) + 0.1 * Math.exp(-((z - 0.18) ** 2) * 26);
          return sd.i(e, Math.abs(t) - 0.02, 0.01);
        },
        [-0.4, 0.05, -0.5, 0.4, 0.5, 0.9],
        100
      ),
      M({ c: '#8f2318', r: 0.95, b: 8, bs: 40, ba: 0.3, d: 0.4 })
    );
    return h;
  };
  B([-0.36, 0, -0.2], 1.02, 3, true, '#6c6862');
  const q = B([0.02, 0, 0.4], 0.78, 8, false, '#77736a');
  const f = boot(8, false),
    pa = (u: number, v: number): P3 =>
      hitS(f, [1, 0.98 + (v - 0.5) * 0.3 + 0.02 * Math.sin(u * 7), -0.1 + (u - 0.5) * 0.28 + 0.015 * Math.sin(v * 6)], [-1, 0, 0], 0.014);
  put(
    q,
    surf((u, v) => pa(1 - u, v), 14, 14),
    leather('#5a3a22', { d: 0.5 })
  );
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * 4,
      k = t | 0,
      e = t - k,
      a: P2 = k === 0 ? [e, 0] : k === 1 ? [1, e] : k === 2 ? [1 - e, 1] : [0, 1 - e],
      b: P2 = [0.5 + (a[0] - 0.5) * 0.8, 0.5 + (a[1] - 0.5) * 0.8],
      p0 = pa(...a),
      p1 = pa(...b);
    put(
      q,
      sweep(
        [
          [p0[0] + 0.004, mix(p1[1], p0[1], 1.35), mix(p1[2], p0[2], 1.35)],
          [p1[0] + 0.012, p1[1], p1[2]]
        ],
        0.0085,
        { rs: 5 }
      ),
      M({ c: '#cbbf9e', r: 0.9, d: 0.2 })
    );
  }
  return { g, v: { az: 8, el: 21 } };
};

I.bagancata = () => {
  const g = grp(),
    up = (x: number, y: number, z: number) => {
      let d = sd.ell(x, y - 0.27, z - 0.68, 0.255, 0.2, 0.31);
      d = sd.u(d, sd.cap(x, y, z, [0, 0.3, 0.52], [0, 0.44, 0.06], 0.2, 0.245), 0.13);
      d = sd.u(d, sd.ell(x, y - 0.34, z + 0.15, 0.235, 0.33, 0.27), 0.1);
      d = sd.u(d, sd.cap(x, y, z * 0.92, [0, 0.55, -0.07], [0, 1.34, -0.12], 0.235, 0.275), 0.16);
      return d;
    };
  const TZ = Array.from({ length: 41 }, (_, i) => hitS(up, [0, 0.4 + i * 0.025, 1.2], [0, 0, -1])[2]),
    uz = (y: number) => {
      const q = cl((y - 0.4) / 0.025, 0, 39.99),
        i = q | 0;
      return mix(TZ[i], TZ[i + 1], q - i);
    },
    sh = (s: number) => (x: number, y: number, z: number) => {
      let d = up(x, y, z);
      d +=
        0.035 * (rd(x * 2 + s, y * 7 - z * 3, z * 2.4) - 0.5) * ss(0.45, 0.6, y) * ss(1.15, 0.8, y) + 0.014 * (fb(x * 7 + s, y * 7, z * 7, 3) - 0.5);
      const tc = z - 0.56 - 0.06 * Math.cos(x * 6);
      d -= 0.008 * ss(0, 0.015, tc) * ss(0.5, 0.4, y);
      d += 0.012 * Math.exp(-(tc * tc) / 0.00008);
      const hc = z + 0.03 + 0.16 * (y - 0.3);
      d -= 0.008 * ss(0, -0.015, hc) * ss(0.66, 0.62, y);
      d += 0.01 * Math.exp(-(hc ** 2) / 0.00008) * ss(0.68, 0.6, y);
      d = Math.max(d, y - 1.3 - 0.03 * Math.sin(z * 6 + s));
      d = sd.u(d, Math.max(up(x, y, z) - 0.03, Math.abs(y - 1.27 - 0.03 * Math.sin(z * 6 + s)) - 0.035), 0.02);
      const gp = Math.max(Math.abs(x) - 0.045 - 0.05 * ss(0.7, 1.3, y), 0.44 - y, -(z - uz(y) + 0.12));
      d = sd.s(d, gp, 0.02);
      d = sd.s(d, sd.cap(x, y, z * 0.92, [0, 0.75, -0.12], [0, 1.9, -0.12], 0.205, 0.235), 0.03);
      return Math.max(d, 0.1 - y);
    };
  const mud = (x: number, y: number, z: number): P3 =>
      mixc(mixc('#ffffff', '#b9aa98', fb(x * 4, y * 4, z * 4, 3)), '#a58a62', cl(ss(0.42, 0.1, y + 0.28 * (fb(x * 6, y * 6, z * 6, 3) - 0.5)) * 1.0)),
    le = leather('#3a281c', { r: 0.42, coat: 0.22, coatR: 0.3, w: 0.5, wc: '#7a5a3e', d: 0.75, dc: '#5b4830', bs: 40, ba: 0.1, sc: 0.6 });
  const outl =
    'M 0 -.45 C .16 -.45 .235 -.36 .24 -.2 C .245 -.02 .2 .1 .215 .3 C .235 .5 .285 .56 .28 .72 C .27 .92 .14 1.02 0 1.02 C -.14 1.02 -.27 .92 -.28 .72 C -.285 .56 -.235 .5 -.215 .3 C -.2 .1 -.245 -.02 -.24 -.2 C -.235 -.36 -.16 -.45 0 -.45 Z';
  const boot = (p: P3, r: P3, s: number, un: boolean) => {
    const h = sub(g, p, r),
      f = sh(s);
    put(h, sdf(f, [-0.34, 0.08, -0.5, 0.34, 1.4, 1.06], 140, { col: mud }), le);
    const so = rubber('#22201e', { d: 0.9, dc: '#6b563a', w: 0.4 });
    put(
      h,
      warp(ext(outl, 0.085, 0.015), (x, y, z) => [x, y, z]),
      so,
      [0, 0.125, 0],
      [PI / 2, 0, 0],
      [1, 1, 1]
    );
    put(
      h,
      ext(shp('M 0 -.44 C .16 -.44 .225 -.35 .23 -.2 L .215 .02 L -.215 .02 L -.23 -.2 C -.225 -.35 -.16 -.44 0 -.44 Z'), 0.1, 0.012),
      so,
      [0, 0.045, 0],
      [PI / 2, 0, 0]
    );
    for (let i = 0; i < 8; i++) {
      const z = 0.24 + i * 0.098,
        w = z > 0.72 ? 0.245 * Math.sqrt(Math.max(0.05, 1 - ((z + 0.05 - 0.68) / 0.36) ** 2)) : 0.19 + 0.08 * Math.sin((z - 0.1) * 3.0);
      put(h, rbox(w * 2, 0.085, 0.058, 0.012), so, [0, 0.055, z]);
    }
    put(
      h,
      sweep(
        cr(
          [
            [0, 0.172, 1.0],
            [0.2, 0.172, 0.92],
            [0.262, 0.172, 0.7],
            [0.21, 0.172, 0.3],
            [0.23, 0.172, -0.2],
            [0.15, 0.172, -0.41],
            [0, 0.172, -0.44],
            [-0.15, 0.172, -0.41],
            [-0.23, 0.172, -0.2],
            [-0.21, 0.172, 0.3],
            [-0.262, 0.172, 0.7],
            [-0.2, 0.172, 0.92]
          ],
          90,
          true
        ),
        0.012,
        { closed: true, rs: 6 }
      ),
      M({ c: '#8a7450', r: 0.9, b: 14, bs: 24, ba: 0.5 })
    );
    put(
      h,
      sdf(
        (x, y, z) => {
          const c = uz(Math.min(y, 1.28)) - 0.035 + 0.1 * ss(1.18, 1.5, y);
          return sd.i(sd.i(Math.abs(z - c) - 0.02, Math.abs(x) - 0.12 - 0.02 * ss(1.1, 1.4, y), 0.03), Math.abs(y - 0.92) - 0.47, 0.06);
        },
        [-0.2, 0.4, -0.1, 0.2, 1.56, 0.5],
        80
      ),
      mod(le, { c: '#2f2219' })
    );
    // tkaničky
    const lc = M({ c: '#a08c62', r: 0.9, b: 14, bs: 40, ba: 0.4, d: 0.6 }),
      E = (i: number, q: number): P3 => {
        const y = 0.5 + i * 0.122;
        return hitS(up, [q * (0.085 + (0.045 * i) / 6), y + 0.06, 1.2], [0, -0.05, -1], 0.03);
      };
    for (let i = 0; i < 6; i++)
      for (const q of [-1, 1]) {
        put(h, tor(0.022, 0.009, 16, 8), brass, E(i, q), [-0.35, q * 0.35, 0]);
        if (i < 5) {
          const a = E(i, q),
            b = E(i + 1, -q);
          put(
            h,
            sweep(cr([a, [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5), Math.max(a[2], b[2]) + 0.03 + (q > 0 ? 0.014 : 0)], b], 12), 0.0165, { rs: 7 }),
            lc
          );
        }
      }
    const a = E(5, 1),
      b = E(5, -1);
    un
      ? (put(
          h,
          sweep(
            cr(
              [
                a,
                [a[0] + 0.1, a[1] + 0.06, a[2] + 0.1],
                [a[0] + 0.22, a[1] - 0.2, a[2] + 0.12],
                [a[0] + 0.2, a[1] - 0.5, a[2] + 0.1],
                [a[0] + 0.26, 0.3, 0.42],
                [a[0] + 0.3, 0.02, 0.62],
                [a[0] + 0.2, 0.02, 0.85]
              ],
              50
            ),
            0.0165,
            { rs: 7 }
          ),
          lc
        ),
        put(
          h,
          sweep(
            cr([b, [b[0] - 0.08, b[1] + 0.07, b[2] + 0.1], [b[0] - 0.17, b[1] - 0.15, b[2] + 0.1], [b[0] - 0.15, b[1] - 0.42, b[2] + 0.13]], 30),
            0.0165,
            { rs: 7 }
          ),
          lc
        ))
      : (put(
          h,
          sweep(
            cr(
              [a, [0, a[1] + 0.05, a[2] + 0.06], [-0.17, a[1] + 0.06, a[2] + 0.1], [-0.2, a[1] - 0.07, a[2] + 0.12], [0, a[1] + 0.02, a[2] + 0.07]],
              24
            ),
            0.0165,
            { rs: 7 }
          ),
          lc
        ),
        put(
          h,
          sweep(
            cr(
              [b, [0, a[1] + 0.05, a[2] + 0.06], [0.17, a[1] + 0.06, a[2] + 0.1], [0.21, a[1] - 0.08, a[2] + 0.12], [0, a[1] + 0.02, a[2] + 0.07]],
              24
            ),
            0.0165,
            { rs: 7 }
          ),
          lc
        ),
        put(
          h,
          sweep(
            cr(
              [
                [0, a[1] + 0.02, a[2] + 0.07],
                [0.07, a[1] - 0.16, a[2] + 0.16],
                [0.1, a[1] - 0.3, a[2] + 0.17]
              ],
              14
            ),
            0.0165,
            { rs: 7 }
          ),
          lc
        ));
    return h;
  };
  boot([-0.4, 0, -0.22], [0, 0.98, 0], 2, false);
  boot([0.05, 0, 0.42], [0, 0.7, 0], 7, true);
  return { g, v: { az: 6, el: 24 } };
};

I.helma = () => {
  const g = grp(),
    pr = cr(
      [
        [0, 1.3, 0],
        [0.28, 1.265, 0],
        [0.54, 1.16, 0],
        [0.75, 0.98, 0],
        [0.885, 0.74, 0],
        [0.95, 0.5, 0],
        [0.98, 0.3, 0],
        [1.01, 0.15, 0],
        [1.085, 0.0, 0]
      ],
      60
    ),
    dent = (x: number, y: number, z: number) =>
      0.06 * Math.exp(-(((x - 0.55) / 0.2) ** 2 + ((y - 0.85) / 0.18) ** 2 + ((z - 0.55) / 0.25) ** 2)) +
      0.035 * Math.exp(-(((x + 0.5) / 0.16) ** 2 + ((y - 0.6) / 0.14) ** 2 + ((z - 0.75) / 0.2) ** 2));
  const P = (u: number, v: number): P3 => {
    const a = u * TAU,
      p = pr[Math.round(v * 60)],
      fr = Math.cos(a),
      k = ss(0.72, 1, v);
    const x = p.x * Math.sin(a) * 0.9,
      z = p.x * Math.cos(a) * 1.05 + k * 0.05 * Math.max(0, fr);
    let y = p.y - k * (0.07 * Math.max(0, fr) ** 2 + 0.05 * Math.max(0, -fr) ** 2) + k * 0.03 * (1 - fr * fr) + 0.09;
    const d = 1 - dent(x, y, z);
    return [x * d, y * (1 - dent(x, y, z) * 0.3), z * d];
  };
  const st = cnv(1024, 1024, (c, w, h) => {
    c.save();
    c.translate(w / 2, h * 0.6);
    c.scale(1, 1.06);
    star(c, 0, 0, 100, '#9e2417', 0.42);
    c.restore();
    c.strokeStyle = '#c9b88a';
    c.lineWidth = 0;
    age(c, w, h, 9, { st: 0, scr: 90, fade: 0.2, edge: 0, holes: 14, spots: 0 });
  });
  const gm = pmet('#4b5237', { w: 0.78, ru: 0.34, sc: 1, d: 0.6, r: 0.5, coat: 0.15, wc: '#8b8a82' }),
    shell = surf((u, v) => P(-u, v), 150, 60, { th: 0.03, cu: true, cr: 60 });
  puv(shell, 0, 1, [-1, 0, 1, 2]);
  const [bk, ft] = split(shell, (x, y, z) => (z > 0.25 ? 1 : 0), 2);
  put(g, bk, gm, [0, 0, 0], [0, 0, 0], 1, { seed: 3 });
  put(g, ft, mod(gm, { tex: st, tm: 0 }), [0, 0, 0], [0, 0, 0], 1, { seed: 3 });
  put(
    g,
    sweep(
      Array.from({ length: 120 }, (_, i) => P(i / 120, 1)),
      0.026,
      { closed: true, rs: 8 }
    ),
    mod(gm, { w: 0.9, ru: 0.4 }),
    [0, 0, 0],
    [0, 0, 0],
    1,
    { seed: 3 }
  );
  for (const a of [0.35, 1.05, 2.0, -0.35, -1.05, -2.0]) {
    const q = P((((a / TAU) % 1) + 1) % 1, 0.66);
    put(g, sph(0.038, 16), mod(steel, { ru: 0.3 }), q, [0, 0, 0], [1, 1, 1]);
  }
  // podbradník
  const le = leather('#5a3a20', { d: 0.6 });
  put(
    g,
    sweep(
      cr(
        [
          [0.88, 0.16, 0.1],
          [0.97, 0.04, 0.32],
          [0.92, 0.022, 0.68],
          [0.62, 0.022, 1.08],
          [0.2, 0.03, 1.3],
          [-0.18, 0.022, 1.33]
        ],
        60
      ),
      rect(0.12, 0.026),
      { up: [0, 1, 0] }
    ),
    le
  );
  put(
    g,
    sweep(
      cr(
        [
          [-0.86, 0.16, 0.1],
          [-1.0, 0.04, 0.35],
          [-0.94, 0.025, 0.72],
          [-0.66, 0.03, 1.08]
        ],
        40
      ),
      rect(0.12, 0.026),
      { up: [0, 1, 0] }
    ),
    le
  );
  buckle(g, [-0.68, 0.05, 1.06], [-PI / 2, 0, 0.8], 0.17, 0.14);
  for (let i = 0; i < 4; i++) put(g, cyl(0.013, 0.01, 0.002), M({ c: '#1a120b', r: 0.9 }), [0.12 - i * 0.07, 0.045, 1.325 + 0.002 * i]);
  return { g, v: { az: 24, el: 20 } };
};

I.vesta = () => {
  const g = grp(),
    core = (x: number, y: number, z: number) => {
      const t = ss(0.75, 1.5, y),
        a = 0.66 - 0.26 * t,
        b = 0.4 - 0.1 * t,
        k = Math.pow(Math.pow(Math.abs(x / a), 2.4) + Math.pow(Math.abs(z / b), 2.4), 1 / 2.4);
      return (k - 1) * b * (0.86 + (0.3 * Math.abs(x)) / a);
    },
    sh = (x: number, y: number, z: number) => {
      let d = Math.abs(core(x, y, z) + 0.05) - 0.062;
      d = sd.i(d, Math.abs(y - 0.74) - 0.76, 0.07);
      const ax = Math.abs(x);
      d = sd.s(d, sd.ell(ax - 0.74, y - 1.1, z, 0.3, 0.42, 0.34), 0.05);
      d = sd.s(d, sd.ell(x, y - 1.55, z - 0.28, 0.25, 0.42, 0.32), 0.05);
      d = sd.s(d, sd.ell(x, y - 1.62, z + 0.1, 0.22, 0.25, 0.5), 0.05);
      return d;
    };
  const br = (x: number, y: number, z: number) => {
    let d = sh(x, y, z);
    d += 0.022 * (fb(x * 3.5, y * 3.5, z * 3.5, 3) - 0.5) + 0.016 * (rd(x * 3, y * 6, z * 3) - 0.5);
    if (z > 0)
      for (const q of [0.6, 0.93]) {
        const e = y - q - 0.02 * Math.cos(x * 3);
        d += 0.012 * Math.exp(-(e * e) / 0.00012);
      }
    return d;
  };
  const pouch = (cx: number, w: number, h: number, y0: number, t: number) => (x: number, y: number, z: number) => {
    const zz = 0.43 - 0.2 * Math.pow(Math.abs(cx) / 0.6, 2) + t / 2,
      dx = (x - cx) * Math.cos(cx * 0.7) + (z - zz) * -Math.sin(cx * 0.7),
      dz = (x - cx) * Math.sin(cx * 0.7) + (z - zz) * Math.cos(cx * 0.7);
    let d = sd.box(dx, y - y0 - h / 2, dz, w / 2, h / 2, t / 2, 0.035) + 0.014 * (fb(x * 7, y * 7, z * 7, 2) - 0.5);
    const f = Math.max(sd.box(dx, y - y0 - h * 0.82, dz + 0.0, w / 2 + 0.016, h * 0.24, t / 2 + 0.02, 0.035), -1);
    return Math.min(d, f);
  };
  const pch = [
      pouch(-0.4, 0.3, 0.46, 0.07, 0.15),
      pouch(0, 0.32, 0.48, 0.05, 0.16),
      pouch(0.4, 0.3, 0.46, 0.07, 0.15),
      pouch(-0.27, 0.26, 0.25, 0.72, 0.09)
    ],
    f = (x: number, y: number, z: number) => {
      let d = br(x, y, z);
      for (const p of pch) d = Math.min(d, sd.u(d, p(x, y, z), 0.015));
      const h = Math.hypot(x - 0.24, y - 0.92) - 0.035;
      if (z > 0) d = sd.s(d, Math.max(h, -z), 0.02) - 0.012 * Math.exp(-(h * h) / 0.0006);
      return d;
    };
  put(
    g,
    sdf(f, [-0.8, -0.05, -0.55, 0.8, 1.62, 0.72], 165, {
      lip: 1.5,
      col: (x, y, z) => {
        const h = Math.hypot(x - 0.24, y - 0.92);
        return mixc(
          mixc('#ffffff', '#bdb79f', fb(x * 4, y * 4, z * 4, 3)),
          z > 0 && h < 0.09 ? '#1b1612' : '#4c4433',
          z > 0 && h < 0.09 ? ss(0.085, 0.035, h + 0.02 * n3(x * 40, y * 40)) : ss(0.55, 0.8, fb(x * 3 + 2, y * 3, z * 3, 3)) * 0.5
        );
      }
    }),
    cloth('#5b6040', { bs: 52, ba: 0.26, w: 0, d: 0.7, dc: '#231e14' })
  );
  // lemy, popruhy, patenty
  const web = cloth('#7a7550', { bs: 80, ba: 0.4, d: 0.6 }),
    ring = (y: number, a0: number, a1: number) =>
      Array.from({ length: 22 }, (_, i) => {
        const a = mix(a0, a1, i / 21),
          D: P3 = [Math.sin(a), 0, Math.cos(a)];
        return hitS(br, [D[0] * 1.6, y + 0.015 * Math.sin(a * 2), D[2] * 1.6], [-D[0], 0, -D[2]], 0.014);
      });
  for (const s of [-1, 1]) {
    for (const y of [0.26, 0.6]) put(g, sweep(cr(ring(y, s * 1.02, s * 2.3), 30), rect(0.026, 0.1), { up: [0, 1, 0] }), web);
    const L: P3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        a = mix(-0.25, 2.5, t),
        D: P3 = [0, Math.sin(a), Math.cos(a)],
        o: P3 = [s * mix(0.36, 0.33, t), 1.12 + D[1] * 1.2, D[2] * 1.2 - 0.02];
      L.push(hitS(br, o, [0, -D[1], -D[2]], 0.016));
    }
    put(g, sweep(cr(L, 34), rect(0.17, 0.028), { up: [0, 0.5, 1] }), web);
    const q = hitS(br, [s * 0.36, 1.02, 1.2], [0, 0, -1], 0.05);
    buckle(g, q, [-0.12, s * 0.25, 0], 0.21, 0.14, iron);
  }
  for (const [x, y, z, r] of [
    [-0.4, 0.37, 0.47, -0.28],
    [0, 0.37, 0.625, 0],
    [0.4, 0.37, 0.47, 0.28],
    [-0.27, 0.87, 0.5, -0.18]
  ] as const)
    put(
      g,
      lathe(
        [
          [0, 0.022],
          [0.012, 0.022],
          [0.03, 0.014, 0.004],
          [0.034, 0]
        ],
        { seg: 24 }
      ),
      mod(steel, { ru: 0.1 }),
      [x, y, z],
      [PI / 2, 0, -r * 0]
    );
  return { g, v: { az: 22, el: 13 } };
};

I.batoh = () => {
  const g = grp(),
    body = (x: number, y: number, z: number) => {
      let d = sd.box(x, y - 0.74, z, 0.63 + 0.05 * ss(0.9, 0.2, y), 0.74, 0.34 + 0.04 * ss(0.9, 0.2, y), 0.24);
      d = sd.u(d, sd.box(x, y - 0.38, z - 0.4, 0.42, 0.3, 0.12, 0.1), 0.05);
      for (const s of [-1, 1]) d = sd.u(d, sd.box(x - s * 0.7, y - 0.42, z + 0.02, 0.12, 0.3, 0.23, 0.1), 0.04);
      d +=
        0.055 * (rd(x * 2.0 + 3, y * 3.0, z * 2.2) - 0.5) +
        0.03 * (rd(x * 4.4, y * 5.5 + 3, z * 4.4) - 0.5) +
        0.012 * (fb(x * 9, y * 9, z * 9, 2) - 0.5);
      return d;
    };
  const flap = (x: number, y: number, z: number) => {
    const b = body(x, y, z),
      e = y - 0.93 - 0.05 * Math.cos(x * 4.4) + 0.03 * Math.sin(x * 9),
      e2 = Math.max(0.61 - y - 0.02 * Math.sin(x * 8), Math.abs(x) - 0.46, 0.3 - z);
    return Math.min(
      Math.max(Math.abs(b - 0.022) - 0.02, z > -0.25 ? -e : 1, Math.abs(x) - 0.73),
      Math.max(Math.abs(b - 0.02) - 0.018, Math.max(0.46 - y - 0.02 * Math.sin(x * 8), y - 0.72, Math.abs(x) - 0.45, 0.3 - z)),
      9 + e2 * 0
    );
  };
  const cv = (c: string) => cloth(c, { bs: 46, ba: 0.34, w: 0, d: 0.8, dc: '#2a2115', va: 0.5 }),
    co = (x: number, y: number, z: number): P3 =>
      mixc('#ffffff', '#6a5a42', cl(ss(0.5, 0.78, fb(x * 3, y * 3, z * 3, 3)) * 0.55 + ss(0.25, 0, y) * 0.4));
  put(g, sdf(body, [-0.95, -0.05, -0.5, 0.95, 1.6, 0.68], 130, { col: co }), cv('#7a6f4a'));
  put(g, sdf(flap, [-0.95, 0.38, -0.5, 0.95, 1.68, 0.75], [150, 104, 100], { col: co, it: 2 }), cv('#857950'));
  // řemeny přes klopu s přezkami, kapsa
  const all = (x: number, y: number, z: number) => Math.min(body(x, y, z), flap(x, y, z)),
    le = leather('#54341d', { d: 0.55, w: 0.4 }),
    strap = (x: number, y0: number, y1: number, w = 0.1) => {
      const p: P3[] = [];
      for (let i = 0; i <= 16; i++) {
        const y = mix(y0, y1, i / 16);
        p.push(hitS(all, [x + 0.01 * Math.sin(y * 9), y, 1.2], [0, 0, -1], 0.016));
      }
      return p;
    };
  for (const s of [-1, 1]) {
    const p = strap(s * 0.33, 1.4, 0.7),
      top: P3[] = [
        [s * 0.33, 1.6, -0.24],
        [s * 0.33, 1.6, -0.02],
        [s * 0.33, 1.565, 0.14]
      ];
    put(g, sweep(cr([...top, ...p], 50), rect(0.105, 0.024), { up: [s * 0.05, 0.5, 1] }), le);
    const b = hitS(all, [s * 0.33, 0.9, 1.2], [0, 0, -1], 0.045);
    buckle(g, b, [-0.05, 0, 0], 0.155, 0.125);
  }
  {
    const p = strap(0, 0.66, 0.3, 0.09);
    put(g, sweep(cr(p, 24), rect(0.095, 0.022), { up: [0, 0.2, 1] }), le);
    const b = hitS(all, [0, 0.43, 1.2], [0, 0, -1], 0.04);
    buckle(g, b, [0, 0, 0], 0.14, 0.11);
  }
  // deka srolovaná nahoře
  const bl = M({ c: '#6d6b62', c2: '#8c2a1e', r: 1, va: 0.35, b: 8, bs: 16, ba: 0.35, b2: 3, bs2: 60, ba2: 0.25, sh: 0.25, d: 0.5 }),
    rl = sub(g, [0, 1.76, -0.02], [0, 0, PI / 2]);
  put(
    rl,
    warp(
      lathe(
        [
          [0, -0.8],
          [0.15, -0.82, 0.04],
          [0.195, -0.76, 0.04],
          ...Array.from({ length: 24 }, (_, i) => [0.2, -0.74 + (i / 23) * 1.48]),
          [0.195, 0.76, 0.04],
          [0.15, 0.82, 0.04],
          [0, 0.8]
        ],
        { seg: 60 }
      ),
      (x, y, z) => {
        const k = 1 + 0.1 * (rd(x * 4, y * 2.6, z * 4) - 0.5) - 0.1 * (Math.exp(-(((y - 0.33) / 0.06) ** 2)) + Math.exp(-(((y + 0.33) / 0.06) ** 2)));
        return [x * k, y, z * k];
      },
      50
    ),
    bl
  );
  for (const s of [-1, 1])
    for (const [y, w] of [
      [0.6, 0.035],
      [0.52, 0.014]
    ])
      put(
        rl,
        lathe(
          [
            [0.206, y - (w / 2) * 1],
            [0.21, y - w / 2],
            [0.21, y + w / 2],
            [0.206, y + w / 2]
          ].map(q => [q[0], q[1] * s]),
          { seg: 60 }
        ),
        M({ c: '#8c2a1e', r: 1, b: 8, bs: 30, ba: 0.3, d: 0.4 })
      );
  for (const s of [-1, 1]) {
    put(
      rl,
      surf(
        (u, v) => {
          const a = u * TAU * 3.2,
            r = 0.02 + 0.16 * u;
          return [Math.cos(a) * r, s * (0.815 - 0.008) + s * v * 0.012, Math.sin(a) * r];
        },
        140,
        1,
        { th: 0.012 }
      ),
      mod(bl, { c: '#4d4b45' })
    );
    put(
      rl,
      sweep(
        cr(
          [
            [0.215, s * 0.33, 0],
            [0, s * 0.33, 0.215],
            [-0.215, s * 0.33, 0],
            [0, s * 0.33, -0.215]
          ],
          40,
          true
        ),
        rect(0.026, 0.09),
        { closed: true, up: [0, 1, 0] }
      ),
      le
    );
  }
  // ramenní popruh
  for (const s of [-1, 1])
    put(
      g,
      sweep(
        cr(
          [
            [s * 0.4, 1.4, -0.36],
            [s * 0.66, 1.44, -0.52],
            [s * 0.92, 1.1, -0.42],
            [s * 0.94, 0.62, -0.36],
            [s * 0.74, 0.26, -0.3]
          ],
          40
        ),
        rect(0.13, 0.035),
        { up: [s, 0.2, 0.5] }
      ),
      cloth('#6b6242', { bs: 70, d: 0.7 })
    );
  return { g, v: { az: 24, el: 15 } };
};

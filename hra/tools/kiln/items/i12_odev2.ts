// Oděv podruhé: kožichy, pláště, pokrývky hlavy, zbroj ze šrotu, zavazadla, lyže.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, brass, copper, chrome, alu, wood, leather, cloth, rubber, paint as pmet } from './mats';
import {
  geo,
  rgb,
  grp,
  put,
  sub,
  lathe,
  sweep,
  rope,
  rbox,
  surf,
  sdf,
  sd,
  puff,
  round,
  puv,
  cyl,
  sph,
  tor,
  cr,
  rect,
  cnv,
  txt,
  age,
  paint,
  merge,
  move,
  d2,
  hitS,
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
  type P3,
  type P2,
  type Geo
} from './kit';
import { lay } from './i04_zbrane';
import { blob } from './i01_jidlo';
import { pas, roj } from './i10_suroviny';

/** Kudrnaté chomáče: oblé kopečky, 0..1. */
const kudr = (x: number, y: number, z: number) =>
  Math.sqrt(Math.abs(2 * n3(x, y, z) - 1)) * 0.7 + Math.sqrt(Math.abs(2 * n3(x * 2.1 + 7, y * 2.1, z * 2.1) - 1)) * 0.3;
/** Náhodné body povrchu sítě: vrací losovač [bod, normála] a plochu. */
export const vzorky = (b: Geo, r: () => number) => {
  const g = b.index ? b.toNonIndexed() : b,
    P = g.attributes.position,
    N = g.attributes.normal,
    V = () => new THREE.Vector3(),
    nt = P.count / 3,
    pl = new Float32Array(nt),
    A = V(),
    B = V(),
    C = V();
  let S = 0;
  for (let i = 0; i < nt; i++) {
    A.fromBufferAttribute(P, i * 3);
    B.fromBufferAttribute(P, i * 3 + 1).sub(A);
    C.fromBufferAttribute(P, i * 3 + 2).sub(A);
    pl[i] = S += B.cross(C).length();
  }
  const bod = () => {
    const t = r() * S;
    let lo = 0,
      hi = nt - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (pl[m] < t) lo = m + 1;
      else hi = m;
    }
    let u = r(),
      v = r();
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const mis = (a: any) =>
      V()
        .fromBufferAttribute(a, lo * 3)
        .multiplyScalar(1 - u - v)
        .addScaledVector(V().fromBufferAttribute(a, lo * 3 + 1), u)
        .addScaledVector(V().fromBufferAttribute(a, lo * 3 + 2), v);
    return [mis(P), mis(N).normalize()] as const;
  };
  return { bod, S };
};
/** Beránek: Q pramínků na povrchu sítě, stočených kolem k náhodných středů do kudrlin. col = kořen, půlka, špička. */
export const beran = (
  b: Geo,
  Q: number,
  k: number,
  seed: number,
  o: { L: P2; w: P2; col: [string, string, string]; vst?: number; stin?: number }
) => {
  const r = rng(seed),
    { bod, S } = vzorky(b, r),
    V = () => new THREE.Vector3();
  const K = Array.from({ length: k }, () => bod()[0]),
    R = Math.sqrt(S / 2 / k) * 0.72,
    st = o.stin ?? 0.5,
    pos: number[] = [],
    col: number[] = [],
    nor: number[] = [];
  for (let q = 0; q < Q; q++) {
    const [p, n] = bod();
    let c = K[0],
      m = 1e9;
    for (const x of K) {
      const d = x.distanceToSquared(p);
      if (d < m) {
        m = d;
        c = x;
      }
    }
    const kolem = (x: THREE.Vector3) => {
        const e = x.clone().sub(c);
        return e.addScaledVector(n, -e.dot(n)).normalize();
      },
      e = kolem(p),
      ro = Math.sqrt(m) / R,
      L = r.f(...o.L),
      w = r.f(...o.w),
      t1 = V().crossVectors(n, e),
      p1 = p
        .clone()
        .addScaledVector(t1, L * 0.5)
        .addScaledVector(n, L * (o.vst ?? 0.4))
        .addScaledVector(e, L * r.f(-0.2, 0.1)),
      e2 = kolem(p1),
      p2 = p1
        .clone()
        .addScaledVector(V().crossVectors(n, e2), L * 0.42)
        .addScaledVector(e2, -L * 0.34)
        .addScaledVector(n, L * r.f(-0.16, 0.06)),
      bok = V().crossVectors(t1, n).normalize(),
      sv = (1 - st * ss(0.45, 0.05, ro)) * (1 - 0.8 * st * ss(0.8, 1.35, ro)) * r.f(0.88, 1.12),
      ba = o.col.map(x => rgb(x).map(y => cl(y * sv)) as P3),
      sn = n
        .clone()
        .multiplyScalar(0.8)
        .addScaledVector(e, cl((ro - 0.6) * 1.1, -0.7, 0.7))
        .normalize(),
      T = [
        [p.clone().addScaledVector(bok, w), 0],
        [p.clone().addScaledVector(bok, -w), 0],
        [p1.clone().addScaledVector(bok, w * 0.85), 1],
        [p1.clone().addScaledVector(bok, -w * 0.85), 1],
        [p2, 2]
      ] as [THREE.Vector3, number][];
    for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4]) {
      pos.push(...T[i][0].toArray());
      col.push(...ba[T[i][1]]);
      nor.push(sn.x, sn.y, sn.z);
    }
  }
  const h = geo(pos, undefined, undefined, col);
  h.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  return h;
};
/** Pletenina: nx × ny oček tvaru V, f(i, j) = barva (řádek 0 dole). Vrací obrázek barvy a výšky. */
export const uplet = (nx: number, ny: number, f: (i: number, j: number) => string) => {
  const kr = (vys: boolean) =>
    cnv(1024, 1024, (c, w, h) => {
      const a = w / nx,
        b = h / ny;
      if (vys) c.fillStyle = '#000';
      else c.fillStyle = '#1a1512';
      c.fillRect(0, 0, w, h);
      for (let j = ny; j >= -1; j--)
        for (let i = 0; i < nx; i++)
          for (const s of [-1, 1]) {
            c.save();
            c.translate((i + 0.5) * a + s * a * 0.235, h - (j + 0.5) * b);
            c.rotate(s * Math.atan2(a * 0.3, b));
            c.fillStyle = vys ? '#fff' : f(i, cl(j, 0, ny - 1));
            c.beginPath();
            c.ellipse(0, 0, a * 0.235, b * 0.78, 0, 0, TAU);
            c.fill();
            if (!vys) {
              c.fillStyle = 'rgba(255,255,255,.13)';
              c.beginPath();
              c.ellipse(-a * 0.05, -b * 0.1, a * 0.09, b * 0.5, 0, 0, TAU);
              c.fill();
            }
            c.restore();
          }
      if (vys) {
        c.filter = `blur(${a * 0.12}px)`;
        c.drawImage(c.canvas, 0, 0);
        c.filter = 'none';
      }
    });
  return [kr(false), kr(true)] as const;
};
export const vlna = (T: readonly [HTMLCanvasElement, HTMLCanvasElement], o: any = {}) =>
  M({ c: '#fff', tex: T[0], tm: 1, bt: T[1], bta: 0.5, r: 1, va: 0.2, sh: 0.22, shc: '#cfc6b4', b: 8, bs: 50, ba: 0.2, d: 0.3, ...o });
/** Stehy podél čáry. */
export const stehy = (P: P3[], n: number, r = 0.009, k = 0.55): Geo => {
  const C = cr(P, n * 4);
  return merge(
    Array.from({ length: n }, (_, i) => {
      const a = C[i * 4],
        b = C[i * 4 + 4];
      return sweep([a.clone(), a.clone().lerp(b, k * 0.5), a.clone().lerp(b, k)], r, { rs: 5, cap: 'round' });
    })
  );
};
/** Přezka: obdélníkový rámek s trnem. */
export const prezka = (g: THREE.Object3D, p: P3, r: P3, w: number, h: number, m: any, t = 0.016) => {
  const s = sub(g, p, r),
    a = w / 2,
    b = h / 2;
  put(
    s,
    sweep(
      [
        [-a, -b, 0],
        [0, -b, 0],
        [a, -b, 0],
        [a, 0, 0],
        [a, b, 0],
        [0, b, 0],
        [-a, b, 0],
        [-a, 0, 0]
      ],
      t,
      { rs: 8, closed: true }
    ),
    m
  );
  put(
    s,
    sweep(
      [
        [0, b, 0],
        [0, 0, 0.008],
        [0, -b * 1.05, 0.014]
      ],
      t * 0.7,
      { rs: 6, cap: 'round' }
    ),
    m
  );
};
/** Pás kolem těla ve výšce y (obejde SDF po obvodu). */
export const obruc = (f: (x: number, y: number, z: number) => number, y: (t: number) => number, off: number, n = 72, t0 = 0, t1 = TAU): P3[] =>
  Array.from({ length: n }, (_, i) => {
    const t = mix(t0, t1, i / (t1 - t0 >= TAU - 0.01 ? n : n - 1));
    return hitS(f, [Math.sin(t) * 2, y(t), Math.cos(t) * 2], [-Math.sin(t), 0, -Math.cos(t)], off, 160);
  });
export type Fn = (x: number, y: number, z: number) => number;

I.kozich = () => {
  const g = grp(),
    trup: Fn = (x, y, z) => {
      const t = cl(y / 1.5);
      let d = sd.box(x, y - 0.76, z, mix(0.74, 0.6, t), 0.78, mix(0.4, 0.3, t), 0.24);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0, 1.5, 0], [0.42, 1.46, 0], 0.25, 0.24), 0.16);
      return d + 0.035 * Math.sin(Math.atan2(x, z) * 7) * ss(1.0, 0.1, y) + 0.035 * (fb(x * 2.4, y * 2.4, z * 2.4, 3) - 0.5);
    },
    ruk: Fn = (x, y, z) =>
      sd.u(
        sd.cap(x, y, z, [0.58, 1.42, 0], [0.84, 0.94, 0.05], 0.235, 0.21),
        sd.cap(x, y, z, [0.84, 0.94, 0.05], [0.9, 0.46, 0.15], 0.21, 0.195),
        0.1
      ) +
      0.05 * (rd(x * 2.2, y * 5, z * 2.2) - 0.5) * ss(0.55, 0.8, y) * ss(1.25, 1, y),
    svy = (x: number, y: number, z: number) =>
      z > 0
        ? Math.min(
            Math.abs(y - 1.12 - 0.05 * Math.cos(x * 4)) + (Math.abs(x) > 0.62 ? 1 : 0),
            Math.abs(Math.abs(x) - 0.36 - 0.05 * y) + (y > 1.15 ? 1 : 0)
          )
        : 1,
    f: Fn = (x, y, z) => {
      const X = Math.abs(x);
      return Math.max(sd.u(trup(x, y, z), ruk(X, y, z), 0.05) + 0.014 * Math.exp(-((svy(x, y, z) / 0.013) ** 2)), -(y - 0.03));
    };
  put(
    g,
    sdf(f, [-1.2, 0, -0.5, 1.2, 1.8, 0.56], 88, {
      lip: 1.6,
      col: (x, y, z) =>
        mixc(
          mixc('#bb8149', '#94602f', ss(0.3, 0.7, fb(x * 3, y * 3, z * 3, 3))),
          '#5d391a',
          cl(0.75 * Math.exp(-((svy(x, y, z) / 0.022) ** 2)) + 0.45 * ss(0.4, 0.05, y) + 0.4 * ss(0.62, 0.8, fb(x * 5 + 3, y * 5, z * 5, 3)))
        )
    }),
    M({ c: '#fff', r: 0.85, va: 0.35, b: 1, bs: 16, ba: 0.16, b2: 8, bs2: 60, ba2: 0.2, sh: 0.2, shc: '#e8c08a', d: 0.4 })
  );
  // beránek: límec s klopami, přední lem, manžety, dolní lem, kapsy
  const F0: Fn = (x, y, z) => {
    const X = Math.abs(x),
      t = trup(x, y, z);
    let d = Math.hypot(Math.hypot(x, (z + 0.02) * 1.12) - 0.31, (y - 1.66 + 0.16 * z) * 0.78) - 0.135;
    d = sd.u(d, sd.cap(X, y, z, [0.27, 1.62, 0.2], [0.1, 1.2, 0.37], 0.14, 0.09), 0.08);
    d = Math.min(d, Math.max(t - 0.05, Math.abs(x - 0.03) - 0.075, -z, y - 1.3));
    d = Math.min(d, Math.max(t - 0.055, Math.abs(y - 0.07) - 0.1));
    d = Math.min(d, sd.cap(X, y, z, [0.885, 0.54, 0.135], [0.905, 0.36, 0.17], 0.215, 0.215));
    d = Math.min(d, sd.cap(X, y, z, [0.29, 0.72, 0.36], [0.5, 0.58, 0.3], 0.04, 0.04));
    return d * 0.85 - 0.03 * (kudr(x * 4, y * 4, z * 4) - 0.5);
  };
  const be = sdf(F0, [-1.25, -0.08, -0.56, 1.25, 2.0, 0.62], 84, { lip: 2 }),
    vl = (c: string) => M({ c, r: 0.85, va: 0.2, d: 0.05 });
  put(g, be, vl('#cdb588'));
  put(g, beran(be, 19000, 760, 5, { L: [0.05, 0.1], w: [0.009, 0.016], col: ['#d9c498', '#f3e6c6', '#fffaea'], stin: 0.16 }), vl('#ffffff'));
  // roubíky na kožených poutkách
  const ro = wood('#6a3f1f', '#3a2010'),
    ko = leather('#4a2a14');
  for (const y of [0.42, 0.72, 1.02]) {
    const p = hitS(trup, [0.13, y, 1.4], [0, 0, -1], 0.085);
    put(
      g,
      sweep(
        [
          [-0.1, 0, 0],
          [0, 0, 0.01],
          [0.1, 0, 0]
        ],
        0.034,
        { rs: 10, cap: 'round', s: t => 0.75 + Math.sin(t * PI) * 0.35 }
      ),
      ro,
      [p[0] - 0.07, p[1], p[2] + 0.03],
      [0, 0.15, 0.06]
    );
    put(
      g,
      sweep(
        cr(
          [
            [0.26, y + 0.04, p[2] - 0.05],
            [0.1, y + 0.05, p[2] + 0.02],
            [0.03, y, p[2] + 0.07],
            [0.1, y - 0.05, p[2] + 0.02],
            [0.26, y - 0.04, p[2] - 0.05]
          ],
          24
        ),
        0.014,
        { rs: 7 }
      ),
      ko
    );
  }
  return { g, v: { az: 17, el: 12 } };
};

I.plast = () => {
  const g = grp(),
    pasY = 1.2,
    trup: Fn = (x, y, z) => {
      const t = cl(y / 1.75),
        sk = ss(1.15, 0.15, y);
      let d = sd.box(x, y - 0.95, z, mix(0.72, 0.52, Math.pow(t, 0.8)), 0.97, mix(0.4, 0.26, Math.pow(t, 0.8)), 0.24);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0, 1.86, 0], [0.4, 1.8, 0], 0.2, 0.2), 0.16);
      d += 0.05 * Math.sin(Math.atan2(x, z) * 8 + 0.6) * sk + 0.03 * (fb(x * 2.4, y * 2.4, z * 2.4, 3) - 0.5);
      d += 0.035 * Math.exp(-(((y - pasY) / 0.07) ** 2));
      return z > 0 ? d - 0.018 * ss(0.012, -0.012, x - 0.2 + 0.06 * ss(1.2, 1.7, y)) * ss(0.7, 0.5, Math.abs(x)) : d;
    },
    ruk: Fn = (x, y, z) => {
      const d = sd.u(
        sd.cap(x, y, z, [0.52, 1.74, 0], [0.74, 1.28, 0.04], 0.205, 0.18),
        sd.cap(x, y, z, [0.74, 1.28, 0.04], [0.8, 0.8, 0.15], 0.18, 0.165),
        0.1
      );
      return Math.max(
        d + 0.045 * (rd(x * 2.2, y * 5, z * 2.2) - 0.5) * ss(0.85, 1.1, y) * ss(1.6, 1.4, y) - 0.02 * ss(0.012, -0.012, y - 0.93 - 0.1 * (z - 0.1)),
        0.66 + 0.12 * (z - 0.14) - y
      );
    },
    kl = d2('M .03 1.42 L .3 1.92 L .5 1.8 L .4 1.68 L .5 1.63 L .2 1.24 Z', 0.12, 160),
    f: Fn = (x, y, z) => {
      const X = Math.abs(x),
        t = trup(x, y, z),
        kapsa = z > 0 ? Math.max(Math.abs(X - 0.43) - 0.15, Math.abs(y - 0.86 + 0.12 * (X - 0.43)) - 0.055) : 1;
      let d = sd.u(t - 0.02 * ss(0.012, -0.012, kapsa), ruk(X, y, z), 0.05);
      if (z > 0) d = Math.min(d, Math.max(t - 0.045, kl(X, y)));
      // stojatý límec přeložený ven
      const R = Math.hypot(x, (z + 0.02) * 1.1),
        gap = z > 0 ? 0.03 + 0.7 * Math.max(0, y - 1.84) - X : -1;
      d = sd.u(d, Math.max(Math.abs(R - 0.24 - 0.62 * Math.max(0, 2.08 - y)) - 0.035, Math.abs(y - 1.95) - 0.14, gap), 0.03);
      d = sd.s(d, sd.cap(x, y, z, [0, 1.95, 0], [0, 2.4, 0], 0.19), 0.03);
      return Math.max(d, -(y - 0.03 - 0.025 * Math.sin(x * 6)));
    };
  put(
    g,
    sdf(f, [-1.08, 0, -0.54, 1.08, 2.14, 0.58], 104, {
      lip: 1.8,
      col: (x, y, z) =>
        mixc(
          '#ffffff',
          '#4f4334',
          cl(
            ss(0.5, 0, y) * 0.55 +
              ss(0.58, 0.8, fb(x * 4 + 5, y * 4, z * 4, 3)) * 0.4 +
              (z > 0 ? 0.6 * Math.exp(-(((x - 0.21 + 0.06 * ss(1.2, 1.7, y)) / 0.012) ** 2)) : 0)
          )
        )
    }),
    M({ c: '#857a66', r: 1, va: 0.4, b: 8, bs: 34, ba: 0.24, b2: 1, bs2: 90, ba2: 0.15, sh: 0.22, shc: '#cbbfa6', d: 0.5 })
  );
  // opasek s mosaznou přezkou, dvě řady knoflíků, nárameníky
  const op = leather('#5b3417', { coat: 0.3, coatR: 0.2 }),
    ms = mod(brass, { r: 0.22, d: 0.4 });
  put(
    g,
    sweep(
      obruc(trup, () => pasY, 0.012),
      rect(0.15, 0.028, 0.3),
      { closed: true, up: [0, 1, 0], tw: () => PI / 2 }
    ),
    op
  );
  const b = hitS(trup, [0.02, pasY, 1.4], [0, 0, -1], 0.03);
  put(g, rbox(0.26, 0.19, 0.03, 0.012), ms, b);
  put(g, rbox(0.19, 0.12, 0.012, 0.005), mod(brass, { r: 0.4, d: 0.9 }), [b[0], b[1], b[2] + 0.013]);
  const kn = lathe(
    [
      [0, 0.034],
      [0.03, 0.03, 0.01],
      [0.044, 0.014, 0.01],
      [0.046, 0]
    ],
    { seg: 26 }
  );
  for (const y of [0.42, 0.74, 1.0, 1.42])
    for (const x of [-0.13, 0.13]) put(g, kn, ms, hitS(f, [x + 0.01, y, 1.4], [0, 0, -1], 0.002), [PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    const nr = [0.29, 0.36, 0.44, 0.52, 0.6, 0.66].map(x => hitS(f, [s * x, 2.6, 0.01], [0, -1, 0], 0.016));
    put(g, sweep(cr(nr, 16), rect(0.16, 0.034, 0.35), { up: [0, 1, 0] }), M({ c: '#6c6252', r: 1, b: 8, bs: 34, ba: 0.24, d: 0.4 }));
    put(g, kn, ms, [nr[1][0], nr[1][1] + 0.012, nr[1][2]], [0, 0, -s * 0.3], 0.75);
    put(g, kn, ms, hitS(f, [s * 0.8, 0.86, 1.4], [0, 0, -1], 0.002), [PI / 2, 0, 0], 0.7);
  }
  return { g, v: { az: 17, el: 12 } };
};

I.oblek = () => {
  const g = grp(),
    // pomačkaná pogumovaná látka: ostré hřebínky, silnější u kloubů
    zv = (x: number, y: number, z: number, k: number, s: number, c: number, w: number) =>
      k * (0.5 - Math.pow(rd(x * 2.6 + s, y * 5 + 2.2 * x, z * 2.6), 2)) * (0.35 + 0.65 * Math.exp(-(((y - c) / w) ** 2))),
    f: Fn = (x0, y, z) => {
      const x = Math.abs(x0);
      // kalhoty zastrčené do holínek
      let n = sd.u(
        sd.cap(x, y, z, [0.15, 1.22, 0], [0.19, 0.78, 0.03], 0.18, 0.165),
        sd.cap(x, y, z, [0.19, 0.78, 0.03], [0.205, 0.4, 0], 0.165, 0.14),
        0.05
      );
      n += zv(x0, y, z, 0.075, 1, 0.6, 0.25);
      let b = sd.u(
        sd.cap(x, y, z, [0.21, 0.42, 0], [0.22, 0.12, -0.02], 0.125, 0.1),
        sd.cap(x, y, z, [0.225, 0.1, 0], [0.275, 0.085, 0.24], 0.1, 0.095),
        0.06
      );
      b = Math.min(
        Math.max(b, 0.02 - y),
        Math.max(sd.cap(x, y, z, [0.225, 0.03, -0.03], [0.28, 0.03, 0.25], 0.115, 0.115), Math.abs(y - 0.03) - 0.03)
      );
      n = Math.min(n, b);
      // blůza se sukní přes kalhoty, přední légou a páskem
      const sk = ss(1.5, 1.08, y);
      let t = sd.box(x0, y - 1.54, z, 0.33 + 0.07 * sk, 0.47, 0.19 + 0.06 * sk, 0.16);
      t = sd.u(t, sd.cap(x, y, z, [0, 1.93, 0], [0.27, 1.9, 0], 0.14, 0.13), 0.12) + zv(x0, y, z, 0.07, 4, 1.4, 0.3);
      t += 0.032 * Math.exp(-(((y - 1.4) / 0.045) ** 2)) - (z > 0 ? 0.014 * ss(0.01, -0.01, Math.abs(x0 - 0.02) - 0.055) : 0);
      // rukávy a rukavice
      let r =
        sd.u(sd.cap(x, y, z, [0.33, 1.89, 0], [0.57, 1.5, 0], 0.13, 0.128), sd.cap(x, y, z, [0.57, 1.5, 0], [0.71, 1.12, 0.1], 0.128, 0.115), 0.06) +
        zv(x0, y, z, 0.07, 7, 1.45, 0.25);
      r = Math.min(
        r,
        sd.u(sd.ell(x - 0.735, y - 0.97, z - 0.15, 0.07, 0.17, 0.09), sd.cap(x, y, z, [0.7, 1.02, 0.19], [0.655, 0.9, 0.27], 0.04, 0.032), 0.04)
      );
      let d = Math.min(n, sd.u(t, r, 0.05));
      // kapuce s otvorem pro obličej a stahovacím lemem
      let k = sd.ell(x0, y - 2.26, z + 0.02, 0.225, 0.28, 0.25);
      k = sd.u(k, sd.cap(x0, y, z, [0, 2.1, 0], [0, 1.98, 0.02], 0.17, 0.23), 0.1) + zv(x0, y, z, 0.05, 11, 2.04, 0.1);
      k = sd.s(k, sd.ell(x0, y - 2.25, z - 0.24, 0.135, 0.175, 0.21), 0.02);
      k = sd.u(k, Math.hypot((Math.hypot(x0 / 0.143, (y - 2.25) / 0.186) - 1) * 0.16, z - 0.195 + 0.4 * (x0 * x0 + (y - 2.25) ** 2)) - 0.022, 0.02);
      return Math.min(d, k);
    };
  put(
    g,
    sdf(f, [-0.9, 0, -0.34, 0.9, 2.58, 0.4], 145, {
      lip: 1.9,
      col: (x, y, z) => {
        if (z > 0 && z < 0.17 && Math.hypot(x / 0.135, (y - 2.25) / 0.175) < 0.97) return '#0b0c0a';
        const c = mixc('#8b967a', '#6d785c', ss(0.3, 0.7, fb(x * 3, y * 3, z * 3, 3))),
          sp = cl(0.6 * ss(0.6, 0.78, fb(x * 4 + 9, y * 4, z * 4, 3)) + 0.45 * ss(0.8, 0.42, y));
        return y < 0.43 ? mixc('#35382f', '#22241f', n3(x * 6, y * 6, z * 6)) : mixc(c, '#4a4a34', sp);
      }
    }),
    M({ c: '#fff', r: 0.55, coat: 0.22, coatR: 0.26, va: 0.3, b: 1, bs: 34, ba: 0.1, d: 0.6, dc: '#2c2a1c', w: 0.35, wc: '#c3c7ae', wm: 0 })
  );
  // stahovací pásky s přezkami: krk, pas, zápěstí, kotníky
  const st = M({ c: '#3f4436', r: 0.8, b: 3, bs: 60, ba: 0.3, d: 0.5 }),
    ko = mod(steel, { r: 0.28 }),
    pasek = (y: number, X: number, a: number, w: number) => {
      const P = Array.from({ length: 34 }, (_, i) => {
        const t = mix(-a, a, i / 33);
        return hitS(f, [Math.sin(t) * X, y - 0.03 * Math.cos(t), Math.cos(t) * 0.8], [-Math.sin(t) * X, 0, -Math.cos(t) * 0.8], 0.008);
      });
      put(g, sweep(P, rect(w, 0.02, 0.3), { up: [0, 1, 0], tw: () => PI / 2 }), st);
      prezka(g, hitS(f, [-0.09, y - 0.03, 1.4], [0, 0, -1], 0.028), [0, -0.1, PI / 2], w * 1.35, w * 1.6, ko);
    };
  pasek(2.05, 0.32, 1.4, 0.07);
  pasek(1.43, 0.42, 1.5, 0.08);
  for (const s of [-1, 1]) {
    put(g, tor(0.118, 0.02, 40, 8), st, [s * 0.708, 1.12, 0.1], [PI / 2 + 0.25, s * 0.35, 0], [1, 1, 1.6]);
    put(g, tor(0.138, 0.02, 40, 8), st, [s * 0.21, 0.43, 0], [PI / 2, 0, 0], [1, 1, 1.6]);
  }
  return { g, v: { az: 14, el: 9 } };
};

I.chalat = () => {
  const g = grp(),
    // proužky ikatu: šířky a barvy
    PR: [number, string][] = [
      [0.075, '#b3262a'],
      [0.018, '#f0e4c6'],
      [0.05, '#e4ab2a'],
      [0.018, '#5b1d4e'],
      [0.06, '#1f7a68'],
      [0.018, '#f0e4c6'],
      [0.045, '#d4581c'],
      [0.05, '#5b2a7a'],
      [0.018, '#e4ab2a'],
      [0.045, '#23538f'],
      [0.018, '#f0e4c6']
    ],
    per = PR.reduce((a, b) => a + b[0], 0),
    pruh = (s: number, t: number): P3 => {
      const zub = 0.011 * (Math.abs(((((t * 9) % 1) + 1) % 1) - 0.5) * 4 - 1) + 0.006 * (n3(s * 40, t * 30) - 0.5);
      let q = (((s + zub) % per) + per) % per;
      for (const [w, c] of PR) {
        if (q < w) return mixc(c, '#4a3526', 0.1 + 0.32 * ss(0.45, 0.8, fb(s * 5, t * 5, 3, 3)));
        q -= w;
      }
      return mixc(PR[0][1], PR[0][1], 0);
    },
    A: P3 = [0.46, 1.58, 0],
    B: P3 = [1.02, 0.74, 0.1],
    trup: Fn = (x, y, z) => {
      const t = cl(y / 1.6);
      let d = sd.box(x, y - 0.83, z, mix(0.7, 0.5, t), 0.85, mix(0.36, 0.25, t), 0.22);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0, 1.62, 0], [0.38, 1.58, 0], 0.2, 0.2), 0.16);
      return (
        d +
        0.045 * Math.sin(Math.atan2(x, z) * 7 + 1) * ss(0.95, 0.1, y) +
        0.03 * (fb(x * 2.4, y * 2.4, z * 2.4, 3) - 0.5) +
        0.05 * Math.exp(-(((y - 0.98) / 0.08) ** 2))
      );
    },
    ruk: Fn = (x, y, z) => sd.cap(x, y, z, A, B, 0.235, 0.275) + 0.05 * (rd(x * 4 + y * 2, y * 3 - x * 2, z * 2.2) - 0.5),
    vyst = (y: number) => 0.012 + 0.42 * Math.max(0, y - 1.06),
    kraj = (x: number, y: number, z: number) => (z > 0 ? Math.abs(x) - vyst(y) : 1),
    // otevřený předek do V, nahoře stojáček
    f: Fn = (x, y, z) => {
      const X = Math.abs(x),
        ko =
          (X - A[0]) * (B[0] - A[0]) +
          (y - A[1]) * (B[1] - A[1]) +
          z * (B[2] - A[2]) -
          ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 + (B[2] - A[2]) ** 2);
      let r = Math.max(ruk(X, y, z), ko);
      r = sd.s(r, Math.max(sd.cap(X, y, z, A, [1.3, 0.32, 0.15], 0.17, 0.235), -ko - 0.34), 0.02);
      let d = sd.u(trup(x, y, z), r, 0.06);
      d = Math.max(d, -Math.max(kraj(x, y, z), 0.02 - z, -(d + 0.09) * 1));
      const R = Math.hypot(x, (z + 0.03) * 1.1);
      d = sd.s(d, sd.cap(x, y, z, [0, 1.86, -0.03], [0, 2.4, -0.03], 0.19), 0.02);
      d = Math.min(d, Math.max(Math.abs(R - 0.225) - 0.03, Math.abs(y - 1.8) - 0.09, z > 0 ? vyst(y) - 0.02 - X : -1));
      return Math.max(d, -(y - 0.03));
    };
  put(
    g,
    sdf(f, [-1.36, 0, -0.5, 1.36, 1.94, 0.54], 132, {
      lip: 2,
      col: (x, y, z) => {
        const X = Math.abs(x),
          t = trup(x, y, z),
          ux = B[0] - A[0],
          uy = B[1] - A[1],
          L = Math.hypot(ux, uy),
          po = ((X - A[0]) * ux + (y - A[1]) * uy) / L,
          pr = ((X - A[0]) * -uy + (y - A[1]) * ux) / L,
          e = kraj(x, y, z),
          uvn = (z > 0 && e < -0.004 && t < -0.012) || (y > 1.6 && Math.hypot(x, (z + 0.03) * 1.1) < 0.21);
        if (uvn || (X > 0.7 && po > L - 0.33 && ruk(X, y, z) < -0.05)) return '#7c1f2a';
        const lem = Math.min(
          Math.abs(e - 0.045),
          y > 1.66 && Math.hypot(x, (z + 0.03) * 1.1) < 0.29 ? 0 : 9,
          Math.abs(y - 0.07),
          X > 0.75 ? Math.abs(po - L + 0.045) : 9
        );
        if (lem < 0.05) return Math.abs(lem - 0.02) < 0.008 ? '#e4ab2a' : '#231a35';
        return X - A[0] > 0.0 && pr > -0.32 && po > 0.05 && ruk(X, y, z) < t + 0.03
          ? pruh(pr + 0.03, po)
          : pruh(X + 0.05 * (y < 1 ? (1 - y) * -X * 0.6 : 0), y);
      }
    }),
    M({ c: '#fff', r: 0.75, coat: 0.12, coatR: 0.3, va: 0.2, b: 3, bs: 60, ba: 0.24, sh: 0.18, shc: '#f0d8b0', d: 0.4 })
  );
  // šátek místo pásku, uzel a cípy
  const sa = M({ c: '#d9cfae', c2: '#b3262a', pat: 11, ps: [3, 26, 26], pa: 0.5, pc: 0.3, r: 0.9, va: 0.3, b: 5, bs: 7, ba: 0.4, d: 0.35, sh: 0.15 });
  for (const [dy, k] of [
    [0.05, 0.0],
    [-0.035, 0.012]
  ])
    put(
      g,
      sweep(
        obruc(trup, t => 0.98 + dy + 0.02 * Math.sin(t * 3), 0.02 + k),
        0.058,
        { rs: 10, closed: true, s: t => 1 + 0.12 * Math.sin(t * 40) }
      ),
      sa
    );
  const uz = hitS(trup, [0.1, 0.97, 1.4], [0, 0, -1], 0.05);
  put(g, blob(0.11, 3, 0.2, 1.6, 24, [1.1, 0.95, 0.8]), sa, uz);
  for (const [dx, L, s] of [
    [-0.12, 0.62, 1],
    [0.14, 0.5, 2]
  ]) {
    const P = cr(
      [
        [uz[0], uz[1] - 0.04, uz[2] + 0.02],
        [uz[0] + dx * 0.6, uz[1] - L * 0.4, uz[2] + 0.07],
        [uz[0] + dx, uz[1] - L * 0.75, uz[2] + 0.06],
        [uz[0] + dx * 1.35, uz[1] - L, uz[2] + 0.07]
      ],
      24
    );
    put(g, sweep(P, rect(0.2, 0.03, 0.4), { up: [0.1 * s, 0, 1], s: t => [0.4 + 0.75 * ss(0, 0.7, t), 1], tw: t => 0.35 * Math.sin(t * 5 + s) }), sa);
  }
  return { g, v: { az: 13, el: 12 } };
};

I.rukavice = () => {
  const g = grp(),
    ve = '#a02a23',
    kr = '#efe5cd',
    // osmicípá hvězda ze čtyř kosodélníků na každou stranu
    hv = (a: number, b: number) => {
      const m = Math.max(Math.abs(a), Math.abs(b)),
        n = Math.min(Math.abs(a), Math.abs(b));
      return n >= 1 && n <= 4 && m - n >= 1 && m - n <= 4;
    },
    nx = 31,
    ny = 44,
    T = uplet(nx, ny, (i, j) => {
      const a = i - 11,
        b = j - 21;
      if (j < 3 || (j > 34 && j < 37)) return j % 2 ? kr : ve;
      if (j === 5 || j === 6 || j === 7) return (i + (j - 5)) % 4 < 2 ? kr : ve;
      if (Math.abs(a) <= 9 && hv(a, b)) return kr;
      if (Math.abs(b) < 10 && (Math.abs(a) === 10 || i > 22)) return (i + j) % 2 ? kr : ve;
      return (i * 3 + j * 5) % 17 === 0 && Math.abs(b) > 10 ? kr : ve;
    }),
    Zb = uplet(30, 16, (_i, j) => (j % 6 < 2 ? kr : j % 6 === 3 ? '#2c2a4a' : ve)),
    ruka =
      'M -.4 -.5 C -.47 -.1 -.48 .4 -.36 .72 C -.26 .96 -.12 1.04 .02 1.03 C .2 1.02 .34 .86 .39 .6 C .42 .42 .42 .28 .42 .16 C .54 .3 .7 .5 .84 .47 C 1.0 .42 .9 .16 .76 -.06 C .64 -.26 .5 -.38 .42 -.5 Z',
    ob = round(0.2, 0.3);
  const pal = (h: THREE.Object3D) => {
    put(
      h,
      puv(
        puff(
          ruka,
          (d, x, y) => ob(d) - 0.02 * Math.exp(-(((x - 0.41 + 0.05 * y) / 0.02) ** 2)) * ss(0.3, 0.05, y) + 0.02 * (n3(x * 4, y * 4) - 0.5),
          0.23,
          92,
          { nz: 20 }
        ),
        0,
        1,
        [-0.5, -0.5, 0.95, 1.05]
      ),
      vlna(T)
    );
    // žebrovaný lem
    put(
      h,
      puv(
        puff(
          'M -.37 -1.02 Q -.4 -1.08 -.32 -1.08 L .34 -1.08 Q .42 -1.08 .39 -1.02 L .42 -.5 Q .42 -.44 .36 -.44 L -.36 -.44 Q -.41 -.44 -.4 -.5 Z',
          (d, x) => ob(d) * 1.04 + 0.016 * Math.cos(x * 62) * ss(0, 0.06, d),
          0.23,
          70,
          { nz: 16 }
        ),
        0,
        1,
        [-0.42, -1.08, 0.42, -0.44]
      ),
      vlna(Zb)
    );
  };
  const L = sub(lay(g, 14, 0.2), [-0.5, -0.02, 0]),
    P = sub(lay(g, -20, 0.52, 4), [0.42, 0.02, 0], [0, 0, 0], [-1, 1, 1]);
  pal(L);
  pal(P);
  return { g, v: { az: 0, el: 62 } };
};

I.svarbryle = () => {
  const g = grp(),
    ku = leather('#5a3318', { bs: 24, ba: 0.2, d: 0.5 }),
    ko = mod(brass, { c: '#a9905a', d: 0.55, ru: 0.12, sc: 0.5 }),
    H = 0.56;
  for (const s of [-1, 1]) {
    const h = sub(g, [s * 0.56, H, 0], [0, s * 0.22, 0]),
      c = sub(h, [0, 0, 0], [PI / 2, 0, 0]);
    // kožená miska k obličeji
    put(
      c,
      surf(
        (u, v) => {
          const t = u * TAU,
            q = mix(0.43, 0.54 + 0.05 * Math.cos(2 * t) + 0.03 * s * Math.sin(t), v);
          return [Math.sin(t) * q * (1 + 0.012 * Math.sin(t * 16) * v), 0.1 - 0.42 * v - 0.08 * v * Math.cos(2 * t), Math.cos(t) * q];
        },
        90,
        12,
        { cu: true, th: 0.035 }
      ),
      ku
    );
    // kovová obruba se závitem a vroubkovaným prstencem
    put(
      c,
      lathe(
        [
          [0.4, 0.02],
          [0.47, 0.02, 0.015],
          [0.47, 0.1, 0.01],
          [0.45, 0.11],
          [0.45, 0.17],
          [0.5, 0.18, 0.015],
          [0.5, 0.34, 0.025],
          [0.45, 0.37, 0.02],
          [0.4, 0.36, 0.015],
          [0.385, 0.27, 0.01]
        ],
        { seg: 120 }
      ),
      ko
    );
    put(
      c,
      roj(rbox(0.018, 0.12, 0.03, 0.005, 1), 40, i => [
        [Math.sin((i / 40) * TAU) * 0.503, 0.26, Math.cos((i / 40) * TAU) * 0.503],
        [0, (i / 40) * TAU, 0],
        1
      ]),
      ko
    );
    // tmavé sklo
    put(
      c,
      lathe(
        [
          [0, 0.31],
          [0.2, 0.3],
          [0.39, 0.28]
        ],
        { seg: 70 }
      ),
      M({ c: '#14492f', r: 0.05, coat: 1, coatR: 0.025, va: 0.15, d: 0.12, sc: 0.3 })
    );
    // větrací dírky na boku a držák pásku
    for (let i = 0; i < 4; i++)
      put(c, sph(0.022, 10), M({ c: '#120f0c', r: 0.9 }), [
        Math.sin(s * (PI / 2) + (i - 1.5) * 0.28) * 0.462,
        0.06,
        Math.cos(s * (PI / 2) + (i - 1.5) * 0.28) * 0.462
      ]);
    prezka(h, [s * 0.6, 0, -0.2], [0, s * 0.9, 0], 0.13, 0.36, mod(steel, { r: 0.3, d: 0.5 }), 0.022);
  }
  // nosní můstek: kůže a dva řetízkové šrouby
  put(
    g,
    sweep(
      cr(
        [
          [-0.17, H + 0.05, 0.1],
          [0, H + 0.1, 0.2],
          [0.17, H + 0.05, 0.1]
        ],
        16
      ),
      rect(0.17, 0.045, 0.3),
      { up: [0, 0.3, 1] }
    ),
    ku
  );
  for (const s of [-1, 1]) put(g, sph(0.03, 14), ko, [s * 0.1, H + 0.085, 0.185]);
  // gumový pásek dozadu
  const gu = M({ c: '#3b3a38', c2: '#8d8674', pat: 10, ps: [1, 9, 1], pa: 0.45, pc: 0.1, r: 0.9, b: 14, bs: 60, ba: 0.4, d: 0.4 }),
    P = cr(
      [
        [-1.16, H, -0.22],
        [-1.34, H + 0.02, -0.55],
        [-1.18, H + 0.12, -1.0],
        [-0.55, H + 0.2, -1.32],
        [0.1, H + 0.2, -1.36],
        [0.75, H + 0.2, -1.26],
        [1.24, H + 0.12, -0.94],
        [1.34, H + 0.02, -0.52],
        [1.16, H, -0.22]
      ],
      80
    );
  put(g, sweep(P, rect(0.27, 0.035, 0.3), { up: [0, 1, 0], tw: () => PI / 2 }), gu);
  return { g, v: { az: 12, el: 26 } };
};

I.sala = () => {
  const g = grp(),
    a = lay(g, 0, 0.1),
    r = rng(5),
    mo = '#2b4a6e',
    kr = '#e8dcc0',
    ce = '#a5302a',
    // smyčka s překříženými konci
    C = cr(
      [
        [0.66, -1.16, 0.02],
        [0.42, -0.72, 0.0],
        [-0.06, -0.2, 0.02],
        [-0.56, 0.34, 0.04],
        [-0.46, 0.92, 0.04],
        [0.04, 1.12, 0.05],
        [0.54, 0.86, 0.08],
        [0.56, 0.3, 0.16],
        [0.06, -0.24, 0.25],
        [-0.36, -0.72, 0.16],
        [-0.58, -1.2, 0.04]
      ],
      130
    ),
    NY = 118,
    T = uplet(36, NY, (_i, j) => {
      const e = Math.min(j, NY - 1 - j);
      if (e < 4) return kr;
      if (e < 24) return Math.floor((e - 4) / 4) % 2 ? kr : ce;
      return e < 27 || (e > 42 && e < 45) ? kr : mo;
    });
  const ri = rect(0.56, 0.13, 0.48),
    ol = ri.reduce((L, p, i) => [...L, L[i] + Math.hypot(p[0] - ri[(i + 1) % ri.length][0], p[1] - ri[(i + 1) % ri.length][1])], [0]),
    s = sweep(C, ri, {
      up: [0, 0, 1],
      s: t => [
        1 + 0.07 * Math.sin(t * 23) - 0.14 * Math.exp(-(((t - 0.22) / 0.05) ** 2)) - 0.14 * Math.exp(-(((t - 0.78) / 0.05) ** 2)),
        1 + 0.15 * Math.sin(t * 17)
      ],
      tw: t => 0.14 * Math.sin(t * 14)
    }),
    uv = s.attributes.uv;
  // obrázek běží napříč, řady po délce
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ol[Math.round(uv.getY(i) * ri.length)] / ol[ri.length], uv.getX(i));
  put(a, s, vlna(T));
  // třásně
  const N: Geo[][] = [[], []];
  for (const [E, D] of [
    [C[0], C[2]],
    [C[130], C[128]]
  ]) {
    const t = E.clone().sub(D).normalize(),
      n = new THREE.Vector3(-t.y, t.x, 0);
    for (let i = 0; i < 17; i++) {
      const o = (i / 16 - 0.5) * 0.52,
        P = (k: number, x: number, z: number): P3 => [E.x + n.x * (o + x) + t.x * k, E.y + n.y * (o + x) + t.y * k, E.z + z];
      N[i % 2].push(
        sweep(cr([P(-0.03, 0, 0), P(0.1, r.f(-0.02, 0.02), 0.02), P(r.f(0.2, 0.27), r.f(-0.04, 0.04), -0.05)], 8), 0.021, {
          rs: 6,
          cap: 'round',
          s: q => 0.8 + 0.5 * q
        })
      );
    }
  }
  [mo, kr].forEach((c, i) => put(a, merge(N[i]), M({ c, r: 1, b: 14, bs: 50, ba: 0.4, sh: 0.2, d: 0.3 })));
  return { g, v: { az: 0, el: 62 } };
};

I.kukla = () => {
  const g = grp(),
    ot = (x: number, y: number) =>
      Math.min(
        Math.hypot(Math.max(0, Math.abs(Math.abs(x) - 0.29) - 0.085), y - 0.27 - 0.12 * (Math.abs(x) - 0.29)) - 0.085,
        Math.hypot(Math.max(0, Math.abs(x) - 0.13), y + 0.32 - 0.25 * x * x) - 0.062
      ),
    hl: Fn = (x, y, z) => {
      let d = sd.ell(x, y - 0.24, z + 0.02, 0.7, 0.82, 0.76);
      d = sd.u(d, sd.ell(x, y + 0.3, z - 0.18, 0.5, 0.5, 0.52), 0.24);
      d = sd.u(d, sd.cap(x, y, z, [0, -0.45, -0.06], [0, -0.98, -0.02], 0.5, 0.62), 0.2);
      d = sd.u(d, sd.ell(x, y - 0.02, z - 0.74, 0.1, 0.16, 0.12), 0.14);
      const v = 0.02 * (fb(x * 3, y * 3, z * 3, 3) - 0.5) + 0.05 * (rd(x * 1.6, y * 5, z * 1.6) - 0.5) * ss(-0.35, -0.55, y);
      return d + v + 0.014 * Math.cos(Math.atan2(x, z) * 44) * ss(-0.72, -0.78, y);
    },
    f: Fn = (x, y, z) => {
      const d = hl(x, y, z),
        o = z > 0.1 ? ot(x, y) : 1;
      let s = Math.max(d, -(d + 0.075), -o, -(y + 0.96));
      if (z > 0.1) s = sd.u(s, Math.hypot(o, d + 0.02) - 0.034, 0.015);
      return s;
    };
  // svislé sloupky oček kolem hlavy, lemy otvorů červeně
  const T = uplet(64, 62, (i, j) => (j < 8 ? (i % 2 ? '#212227' : '#383a41') : j > 9 && j < 13 ? '#8d2620' : '#2f3137')),
    G = sdf(f, [-0.85, -0.98, -0.9, 0.85, 1.12, 0.95], 80, { lip: 1.7, col: (x, y, z) => (z > 0.1 && ot(x, y) < 0.032 ? '#b3352a' : '#ffffff') }),
    P = G.attributes.position,
    uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    uv[i * 2] = 0.5 + Math.atan2(P.getX(i), P.getZ(i)) / TAU;
    uv[i * 2 + 1] = (P.getY(i) + 0.98) / 2.1;
  }
  G.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  put(g, G, vlna(T, { sh: 0.3, shc: '#a9a9b0' }));
  put(g, sph(1, 30), M({ c: '#090808', r: 1 }), [0, 0.12, -0.03], [0, 0, 0], [0.56, 0.74, 0.6]);
  return { g, v: { az: 20, el: 10 } };
};

I.holinky = () => {
  const g = grp(),
    osa = (y: number) => -0.12 + 0.05 * Math.sin(y * 2.1),
    holen = (x: number, y: number, z: number, q: number) => {
      const t = cl((y - 0.3) / 1.4);
      return (Math.hypot(x, (z - osa(y)) * 0.88) - mix(0.235, 0.33, t * t) + 0.02 * Math.sin(t * PI) - q) * 0.92;
    },
    bota =
      (s: number): Fn =>
      (x, y, z) => {
        let n = sd.cap(x, y, z, [0, 0.27, -0.14], [0.02, 0.2, 0.5], 0.25, 0.205);
        n = sd.u(n, sd.ell(x - 0.02, y - 0.2, z - 0.52, 0.235, 0.19, 0.27), 0.1);
        let d = sd.u(n, Math.max(holen(x, y, z, 0), 0.25 - y, y - 1.78), 0.2);
        d += 0.05 * (rd(x * 1.5 + s, y * 6, z * 1.8) - 0.5) * ss(0.4, 0.55, y) * ss(0.98, 0.75, y) + 0.018 * (fb(x * 3 + s, y * 3, z * 3, 2) - 0.5);
        d -= 0.014 * ss(0.02, 0, Math.abs(y - 1.68 - 0.06 * z) - 0.05) + 0.012 * Math.exp(-(((y - 0.42 - 0.24 * ss(0.35, -0.1, z)) / 0.016) ** 2));
        d = Math.max(d, y - 1.74 - 0.08 * z);
        d = sd.s(d, Math.max(holen(x, y, z, -0.035), 1.02 - y), 0.02);
        return Math.max(d, 0.03 - y);
      },
    podr =
      (s: number): Fn =>
      (x, y, z) => {
        const n = sd.u(sd.cap(x, y, z, [0, 0.2, -0.16], [0.02, 0.17, 0.5], 0.25, 0.215), sd.ell(x - 0.02, y - 0.18, z - 0.52, 0.25, 0.22, 0.28), 0.1);
        const d = Math.max(n - 0.012, y - 0.13 - 0.03 * Math.sin(z * 4), -y, y < 0.075 ? 0.03 - Math.min(Math.abs(z - 0.02) + 0.0, 1) : -1);
        return d - 0.006 * Math.sin(z * 62 + s) * ss(0.08, 0.05, y);
      };
  const gu = rubber('#1d1f23', { r: 0.2, coat: 0.85, coatR: 0.09, va: 0.25, d: 0.22, dc: '#4a4238', sc: 0.35, w: 0.25, wc: '#6d6f72', ba: 0.03 });
  const B = (p: P3, ry: number, s: number) => {
    const h = sub(g, p, [0, ry, 0]);
    put(h, sdf(bota(s), [-0.4, 0, -0.55, 0.4, 1.84, 0.86], 80, { lip: 1.5 }), gu);
    put(h, sdf(podr(s), [-0.4, -0.02, -0.55, 0.4, 0.3, 0.88], 72, { lip: 1.5 }), rubber('#6b5136', { r: 0.7, d: 0.6 }));
    // plátěná podšívka uvnitř
    put(
      h,
      surf(
        (u, v) => {
          const t = u * TAU,
            y = mix(1.715, 1.05, v) + 0.08 * Math.cos(t) * 0.3,
            k = mix(0.235, 0.33, cl((y - 0.3) / 1.4) ** 2) - 0.02 * Math.sin(cl((y - 0.3) / 1.4) * PI) - 0.04;
          return [Math.sin(t) * k, y, osa(y) + (Math.cos(t) * k) / 0.88];
        },
        60,
        10,
        { cu: true, th: 0.004 }
      ),
      cloth('#c9b48c', { bs: 70, d: 0.4 })
    );
  };
  B([-0.38, 0, -0.18], 1.0, 3);
  B([0.04, 0, 0.42], 0.74, 8);
  return { g, v: { az: 8, el: 21 } };
};

I.papacha = () => {
  const g = grp(),
    R = (y: number) => mix(0.7, 0.88, cl(y / 1.4)),
    // kožešinová stěna, nahoře přehnutá
    f: Fn = (x, y, z) => {
      const q = Math.hypot(x, z * 1.03);
      return (
        sd.box(q - R(y) + 0.12, y - 0.72 - 0.04 * Math.sin(Math.atan2(x, z) * 2 + 1), 0, 0.12, 0.7, 1, 0.11) * 0.95 -
        0.05 * (kudr(x * 3.6, y * 3.6, z * 3.6) - 0.5)
      );
    },
    b = sdf(f, [-1.06, -0.04, -1.06, 1.06, 1.56, 1.06], 62, { lip: 1.7 }),
    vl = (c: string) => M({ c, r: 0.75, va: 0.15, d: 0.05 });
  put(g, b, vl('#a79e92'));
  put(
    g,
    beran(b, 21000, 520, 3, { L: [0.09, 0.17], w: [0.012, 0.022], col: ['#8f867b', '#d0c8bc', '#fbf7ee'], vst: 0.45, stin: 0.3 }),
    vl('#ffffff')
  );
  // soukenné dno s křížem ze zlaté prýmky
  const dno = (x: number, z: number): number => 1.26 + 0.1 * (1 - (x * x + z * z) / 0.6) + 0.02 * Math.sin(x * 5 + z * 3);
  put(
    g,
    surf(
      (u, v) => [Math.sin(u * TAU) * v * 0.8, dno(Math.sin(u * TAU) * v * 0.8, Math.cos(u * TAU) * v * 0.8), Math.cos(u * TAU) * v * 0.8],
      50,
      12,
      { cu: true }
    ),
    cloth('#a32a22', { va: 0.3, sh: 0.3, shc: '#ff9a80' })
  );
  for (const t of [0.6, 0.6 + PI / 2])
    put(
      g,
      sweep(
        Array.from({ length: 20 }, (_, i) => {
          const q = mix(-0.76, 0.76, i / 19);
          return [Math.sin(t) * q, dno(Math.sin(t) * q, Math.cos(t) * q) + 0.012, Math.cos(t) * q] as P3;
        }),
        rect(0.1, 0.03, 0.4),
        { up: [0, 1, 0] }
      ),
      M({ c: '#d8a63c', m: 0.6, r: 0.4, b: 3, bs: 60, ba: 0.4 })
    );
  return { g, v: { az: 0, el: 27, fil: 1.8, env: 1.25, ground: '#b5a98f' } as any };
};

I.tubetejka = () => {
  const g = grp(),
    kr = '#efe9da',
    R = (t: number) => 0.98 / Math.pow(Math.pow(Math.abs(Math.cos(t)), 3) + Math.pow(Math.abs(Math.sin(t)), 3), 1 / 3),
    lem = (t: number) => 0.52 - 0.13 * (1 - Math.abs(Math.sin(2 * t))),
    lm = (T: HTMLCanvasElement) =>
      M({ c: '#fff', tex: T, tm: 1, bt: T, bta: 0.35, r: 0.95, va: 0.2, b: 3, bs: 70, ba: 0.16, sh: 0.25, shc: '#8f8ca0', d: 0.25 });
  // vyšité „papričky“ na čtyřech polích, řetízky po hranách
  const mandle = (c: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    c.lineWidth = 11;
    c.strokeStyle = c.fillStyle = kr;
    const tv = (k: number) => {
      c.beginPath();
      c.moveTo(0, 96 * k);
      c.bezierCurveTo(-82 * k, 92 * k, -78 * k, -18 * k, -8 * k, -66 * k);
      c.bezierCurveTo(14 * k, -84 * k, 44 * k, -104 * k, 66 * k, -86 * k);
      c.bezierCurveTo(40 * k, -72 * k, 46 * k, -52 * k, 58 * k, -14 * k);
      c.bezierCurveTo(80 * k, 48 * k, 50 * k, 96 * k, 0, 96 * k);
    };
    tv(1.12);
    c.stroke();
    tv(0.74);
    c.fill();
    c.fillStyle = '#a92b2b';
    c.beginPath();
    c.ellipse(-4, 26, 19, 26, 0, 0, TAU);
    c.fill();
    for (let i = 0; i < 9; i++) {
      const t = PI * 0.08 + (i / 8) * PI * 0.84;
      c.fillStyle = i % 2 ? '#e0a93a' : kr;
      c.beginPath();
      c.arc(Math.cos(t) * 118, 14 + Math.sin(t) * 122, 10, 0, TAU);
      c.fill();
    }
    c.restore();
  };
  const V = cnv(1024, 1024, (c, w) => {
    c.fillStyle = '#19171c';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++) {
      const t = (i * PI) / 2;
      mandle(c, w / 2 + Math.sin(t) * 262, w / 2 - Math.cos(t) * 262, 1.34, t);
      // řetízek po hraně
      const e = t + PI / 4;
      for (let k = 2; k < 22; k++) {
        c.save();
        c.translate(w / 2 + Math.sin(e) * k * 31, w / 2 - Math.cos(e) * k * 31);
        c.rotate(e);
        c.strokeStyle = k % 3 ? kr : '#e0a93a';
        c.lineWidth = 7;
        c.beginPath();
        c.ellipse(0, 0, 11, 17, 0, 0, TAU);
        c.stroke();
        c.restore();
      }
    }
    c.fillStyle = '#a92b2b';
    c.beginPath();
    c.arc(w / 2, w / 2, 30, 0, TAU);
    c.fill();
  });
  put(
    g,
    surf(
      (u, v) => {
        const t = u * TAU,
          q = v * 1.0,
          h = Math.abs(Math.sin(2 * t));
        return [
          Math.sin(t) * R(t) * 0.9 * q,
          mix(0.86, lem(t), Math.pow(q, 1.7)) + 0.085 * Math.pow(h, 16) * Math.sin(cl(q) * PI * 0.72) - 0.03 * (1 - h) * Math.sin(q * PI),
          Math.cos(t) * R(t) * 0.9 * q
        ];
      },
      160,
      26,
      { cu: true, cr: 60, uv: (u, v) => [0.5 + 0.47 * v * R(u * TAU) * Math.sin(u * TAU), 0.5 - 0.47 * v * R(u * TAU) * Math.cos(u * TAU)] }
    ),
    lm(V)
  );
  // bok: řada oblouků s kvítky
  const B = cnv(1024, 1024, (c, w, h) => {
    c.fillStyle = '#19171c';
    c.fillRect(0, 0, w, h);
    const n = 16,
      q = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * q;
      c.strokeStyle = kr;
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(x - q * 0.4, h * 0.8);
      c.lineTo(x - q * 0.4, h * 0.45);
      c.quadraticCurveTo(x - q * 0.36, h * 0.2, x, h * 0.1);
      c.quadraticCurveTo(x + q * 0.36, h * 0.2, x + q * 0.4, h * 0.45);
      c.lineTo(x + q * 0.4, h * 0.8);
      c.stroke();
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * TAU;
        c.fillStyle = kr;
        c.beginPath();
        c.ellipse(x + Math.cos(t) * 10, h * 0.5 + Math.sin(t) * 78, 7, 46, 0, 0, TAU);
        c.fill();
      }
      c.fillStyle = i % 2 ? '#a92b2b' : '#e0a93a';
      c.beginPath();
      c.ellipse(x, h * 0.5, 7, 46, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = kr;
    c.fillRect(0, h * 0.86, w, h * 0.035);
  });
  put(
    g,
    surf(
      (u, v) => {
        const t = u * TAU,
          y = mix(0.02, lem(t), v),
          k = R(t) * (mix(0.97, 0.9, v) + 0.035 * Math.sin(v * PI));
        return [Math.sin(t) * k, y, Math.cos(t) * k];
      },
      160,
      12,
      { cu: true, cr: 60 }
    ),
    lm(B)
  );
  const O = (k: number, y: (t: number) => number) =>
    Array.from({ length: 100 }, (_, i) => {
      const t = (i / 100) * TAU;
      return [Math.sin(t) * R(t) * k, y(t), Math.cos(t) * R(t) * k] as P3;
    });
  put(
    g,
    rope(
      O(0.98, () => 0.035),
      0.036,
      { closed: true, n: 3 }
    ),
    M({ c: '#b98a34', r: 0.7, d: 0.4 })
  );
  put(g, sweep(O(0.905, lem), 0.02, { rs: 8, closed: true }), M({ c: '#2a262e', r: 0.95, sh: 0.2 }));
  return { g, v: { az: 24, el: 33 } };
};

I.tankukla = () => {
  const g = grp(),
    lb: Fn = (x, y, z) => {
      let d = sd.ell(x, y - 0.1, z, 0.74, 0.8, 0.86);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0.46, -0.1, -0.12], [0.5, -0.66, -0.06], 0.3, 0.24), 0.16);
      return sd.u(d, sd.cap(x, y, z, [-0.3, -0.5, -0.5], [0.3, -0.5, -0.5], 0.3, 0.3), 0.2);
    },
    // vycpané válečky: tři přes temeno, jeden kolem čela
    val = (x: number, y: number, z: number, d: number) => {
      const X = Math.abs(x);
      let v = 9;
      if (y > 0.16) v = Math.min(Math.hypot(X - 0.33 * ss(1.05, 0.6, Math.abs(z)), d), Math.hypot(x, d)) - 0.1;
      v = Math.min(v, Math.hypot(y - 0.2 + 0.1 * ss(0.2, -0.7, z), d) - 0.105);
      return v;
    },
    f: Fn = (x, y, z) => {
      const X = Math.abs(x),
        d0 = lb(x, y, z);
      let d = sd.u(d0, val(x, y, z, d0), 0.035);
      // pouzdra sluchátek
      d = sd.u(d, sd.cyl(y + 0.3, X - 0.74, z + 0.02, 0.27, 0.1, 0.07), 0.04);
      d = sd.u(d, Math.hypot(Math.hypot(y + 0.3, z + 0.02) - 0.2, X - 0.835) - 0.03, 0.02);
      // výřez obličeje, dutina, spodní okraj
      d = sd.s(d, sd.box(x, y + 0.42, z - 0.8, 0.44, 0.52, 0.62, 0.2), 0.04);
      d = sd.s(d, sd.u(sd.ell(x, y - 0.06, z, 0.62, 0.68, 0.74), sd.cap(x, y, z, [0, -0.2, -0.05], [0, -1.2, 0], 0.46, 0.5), 0.1), 0.03);
      return Math.max(d + 0.016 * (fb(x * 4, y * 4, z * 4, 3) - 0.5), -(y + 0.78));
    };
  put(
    g,
    sdf(f, [-1.0, -0.8, -1.02, 1.0, 1.04, 1.02], 90, {
      lip: 1.7,
      col: (x, y, z, nx, ny, nz) => {
        const uv = lb(x, y, z) < -0.05 || nx * x + ny * (y + 0.1) + nz * z < -0.05;
        return uv ? mixc('#a5794a', '#7a5630', n3(x * 9, y * 9, z * 9)) : mixc('#3b3a3c', '#28282b', ss(0.3, 0.7, fb(x * 4, y * 4, z * 4, 3)));
      }
    }),
    M({ c: '#fff', r: 0.55, coat: 0.22, coatR: 0.25, va: 0.3, b: 2, bs: 30, ba: 0.12, w: 0.35, wc: '#8d8a84', wm: 0, d: 0.4, sc: 0.3 })
  );
  // prošití válečků
  const ni = M({ c: '#c9bfa6', r: 0.9, d: 0.3 });
  for (const x0 of [-0.165, 0.165]) {
    const P = Array.from({ length: 28 }, (_, i) => {
      const t = mix(-0.95, 1.2, i / 27);
      return hitS(f, [x0, 0.1 + Math.cos(t) * 1.6, Math.sin(t) * 1.6 + 0.05], [0, -Math.cos(t), -Math.sin(t)], 0.002);
    });
    put(
      g,
      stehy(
        P.filter(p => p[1] > 0.36),
        26,
        0.0075
      ),
      ni
    );
  }
  for (const s of [-1, 1]) {
    // mřížka sluchátka a řemínek s přezkou
    const e = sub(g, [s * 0.86, -0.3, -0.02], [0, 0, (-s * PI) / 2]);
    put(e, cyl(0.17, 0.03, 0.01, { seg: 40 }), bakelit);
    for (let i = 0; i < 7; i++)
      put(e, sph(0.02, 8), M({ c: '#0a0909', r: 0.9 }), [i ? Math.cos((i / 6) * TAU) * 0.09 : 0, 0.016, i ? Math.sin((i / 6) * TAU) * 0.09 : 0]);
  }
  const le = leather('#5b351a', { coat: 0.2 }),
    R1 = cr(
      [
        [-0.62, -0.62, 0.22],
        [-0.55, -0.82, 0.34],
        [-0.22, -0.98, 0.46],
        [0.14, -1.0, 0.48],
        [0.44, -0.88, 0.42],
        [0.62, -0.62, 0.22]
      ],
      40
    );
  put(g, sweep(R1, rect(0.11, 0.024, 0.3), { up: [0, -0.5, 1] }), le);
  prezka(g, [R1[9].x - 0.02, R1[9].y - 0.005, R1[9].z + 0.03], [-0.5, -0.1, -0.5], 0.13, 0.16, mod(steel, { r: 0.25 }));
  // kabel s konektorem
  const K = cr(
    [
      [0.8, -0.44, 0.06],
      [0.92, -0.74, 0.16],
      [0.96, -0.98, 0.36],
      [0.66, -1.02, 0.66],
      [0.24, -1.02, 0.78],
      [-0.12, -1.02, 0.92]
    ],
    60
  );
  put(g, sweep(K, 0.034, { rs: 10 }), rubber('#1f1e1e'));
  const k = sub(g, [-0.12, -1.0, 0.92], [0, 0, 0]);
  k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), K[60].clone().sub(K[57]).normalize());
  put(
    k,
    lathe(
      [
        [0, -0.04],
        [0.045, -0.04],
        [0.06, 0.02, 0.02],
        [0.085, 0.05, 0.02],
        [0.085, 0.26, 0.01],
        [0.07, 0.27],
        [0.07, 0.22],
        [0, 0.22]
      ],
      { seg: 36 }
    ),
    bakelit
  );
  for (let i = 0; i < 4; i++)
    put(k, cyl(0.012, 0.12, 0.004, { seg: 8 }), brass, [Math.cos((i * PI) / 2) * 0.035, 0.28, Math.sin((i * PI) / 2) * 0.035]);
  return { g, v: { az: 27, el: 15 } };
};
/** Černý bakelit na sluchátka a zástrčky. */
const bakelit = M({ c: '#1d1b1a', r: 0.3, coat: 0.4, coatR: 0.12, va: 0.2, w: 0.3, wc: '#6a625a', wm: 0, d: 0.4 });

I.pancir = () => {
  const g = grp(),
    a0 = (y: number) => 0.6 + 0.06 * ss(0.5, 1.2, y) - 0.03 * Math.exp(-(((y - 0.45) / 0.2) ** 2)),
    trup: Fn = (x, y, z) => {
      const q = Math.pow(Math.pow(Math.abs(x / a0(y)), 2.6) + Math.pow(Math.abs(z / 0.38), 2.6), 1 / 2.6);
      return (q - 1) * 0.36;
    },
    // podklad: prošívaná vesta s výstřihem a průramky
    f: Fn = (x, y, z) => {
      const X = Math.abs(x);
      let d = trup(x, y, z) + 0.012 * Math.cos(y * 30);
      d = sd.i(d, y - 1.62 + 0.35 * ss(0.3, 0.62, X), 0.08);
      d = Math.max(d, -y);
      d = sd.s(d, sd.cap(X, y, z, [0.86, 1.16, -0.6], [0.86, 1.16, 0.6], 0.32), 0.05);
      d = sd.s(d, sd.cap(x, y, z, [0, 1.72, z > 0 ? 0.6 : -0.6], [0, 1.72, 0], z > 0 ? 0.36 : 0.26), 0.05);
      return sd.s(d, sd.box(x, y - 0.9, z, 0.5, 1.4, 0.27, 0.12), 0.02);
    };
  put(g, sdf(f, [-0.8, -0.02, -0.5, 0.8, 1.7, 0.5], 96, { lip: 1.7 }), cloth('#5d583f', { bs: 60, ba: 0.3, d: 0.7 }));
  // plát prohnutý podle hrudi: střed [x,y], rozměr, natočení, odstup; v rozích nýty
  const ny: Geo[] = [],
    plat = (x0: number, y0: number, w: number, h: number, rot: number, off: number, m: any, sd0: number, n: P2 = [2, 2], tex?: any) => {
      const c = Math.cos(rot),
        s = Math.sin(rot),
        Q = (p: number, q: number, o: number): P3 => {
          const t = (x0 + p * c - q * s) / 0.62,
            y = y0 + p * s + q * c,
            a = a0(y),
            k = Math.pow(Math.pow(Math.abs(Math.sin(t)), 2.6) + Math.pow(Math.abs(Math.cos(t)), 2.6), -1 / 2.6),
            v = off + o + 0.02 * (fb(p * 3 + sd0, q * 3, sd0, 2) - 0.5);
          return [Math.sin(t) * k * (a + v), y, Math.cos(t) * k * (0.38 + v)];
        },
        ro = 0.045,
        fr = (u: number) => u * w * 0.5;
      put(
        g,
        surf(
          (u, v) => {
            const U = u * 2 - 1,
              V = v * 2 - 1,
              e = 1 - (ro / w) * 2 * ss(0.8, 1, Math.abs(V)) * ss(0.8, 1, Math.abs(U)) * 1.0;
            return Q(fr(U) * e, V * h * 0.5 * e, 0);
          },
          30,
          16,
          { th: -0.032, cr: 40 }
        ),
        tex ?? m,
        [0, 0, 0],
        [0, 0, 0],
        1,
        { seed: sd0 }
      );
      for (let i = 0; i < n[0]; i++)
        for (let j = 0; j < n[1]; j++) {
          const p = (n[0] === 1 ? 0 : (i / (n[0] - 1)) * 2 - 1) * (w / 2 - 0.06),
            q = (n[1] === 1 ? 0 : (j / (n[1] - 1)) * 2 - 1) * (h / 2 - 0.055);
          ny.push(move(sph(0.026, 10), Q(p, q, 0.036)));
        }
      return Q;
    };
  const re = mod(iron, { c: '#7b746a', ru: 0.55, r: 0.5, w: 0.5, b: 1, bs: 16, ba: 0.16 }),
    lak = (c: string) => pmet(c, { w: 0.85, ru: 0.32, sc: 0.8, d: 0.6 });
  plat(0, 0.16, 1.5, 0.26, 0.02, 0.03, lak('#4e5c3a'), 1, [4, 1]);
  plat(0.01, 0.37, 1.46, 0.27, -0.03, 0.055, re, 2, [4, 1]);
  plat(-0.02, 0.6, 1.42, 0.28, 0.02, 0.08, lak('#8c9aa0'), 3, [4, 1]);
  // hruď: kus dopravní značky a kus kapoty
  const zn = cnv(900, 900, (c, w) => {
    c.fillStyle = '#b3271d';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#e6dfcc';
    c.fillRect(0, w * 0.52, w, w * 0.2);
    c.fillRect(0, 0, w, w * 0.05);
    c.fillRect(w * 0.94, 0, w * 0.06, w);
    txt(c, 'СТОП', w * 0.52, w * 0.29, 330, '#e6dfcc', { f: F.r, max: w * 0.82 });
    age(c, w, w, 23, { st: 3, scr: 80, fade: 0.3, edge: 0.4, holes: 26 });
  });
  plat(
    0.33,
    1.02,
    0.66,
    0.58,
    -0.05,
    0.075,
    re,
    5,
    [2, 2],
    M({ c: '#7d5a42', tex: zn, tm: 0, r: 0.42, coat: 0.3, coatR: 0.2, d: 0.5, sc: 0.6, b: 1, bs: 12, ba: 0.08 })
  );
  plat(-0.35, 1.03, 0.66, 0.6, 0.05, 0.095, lak('#3f6a8c'), 6, [2, 2]);
  // značka z auta přes břicho
  const sp = cnv(1100, 300, (c, w, h) => {
    c.fillStyle = '#e4e0d2';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1b1a18';
    c.lineWidth = 14;
    c.strokeRect(14, 14, w - 28, h - 28);
    txt(c, '47-16 ТАЙ', w / 2, h * 0.54, 210, '#1b1a18', { f: F.o, w: 600, max: w * 0.86, sp: 8 });
    age(c, w, h, 31, { st: 3, scr: 50, fade: 0.3, edge: 0.3, holes: 8 });
  });
  plat(0.05, 0.6, 0.72, 0.21, 0.07, 0.115, re, 7, [2, 1], M({ c: '#7d5a42', tex: sp, tm: 0, r: 0.45, coat: 0.2, d: 0.4, sc: 0.4 }));
  put(g, merge(ny), mod(steel, { c: '#b5b1a6', ru: 0.12, r: 0.35 }));
  // ramena z pneumatiky, řemeny s přezkami
  const gu = rubber('#262627', { r: 0.75, d: 0.6 }),
    le = leather('#6a3d1c', { coat: 0.2 }),
    ko = mod(steel, { r: 0.28 });
  for (const s of [-1, 1]) {
    const h = sub(g, [s * 0.52, 1.44, -0.02], [0, s * 0.1, -s * 0.5]);
    put(
      h,
      surf(
        (u, v) => {
          const t = mix(-1.35, 1.35, u),
            x = (v - 0.5) * 0.46,
            dz = 0.026 * ss(0.1, 0.5, Math.sin(t * 15 + (Math.abs(x) > 0.11 ? 1.6 : 0))) * (Math.abs(Math.abs(x) - 0.11) < 0.02 ? 0 : 1);
          return [x, Math.cos(t) * (0.34 + dz) - 0.16 - 0.5 * x * x, Math.sin(t) * (0.4 + dz)];
        },
        90,
        23,
        { th: 0.05, cr: 30 }
      ),
      gu
    );
    const P = (z: number, y: number, o: number): P3 => [s * (0.36 + o), y, z];
    put(
      g,
      sweep(
        cr([P(0.47, 1.2, 0), P(0.44, 1.42, 0), P(0.32, 1.62, 0.0), P(0.0, 1.7, 0.02), P(-0.3, 1.6, 0), P(-0.42, 1.36, 0)], 40),
        rect(0.13, 0.03, 0.3),
        { up: [0, 0.6, 1] }
      ),
      le
    );
    prezka(g, [s * 0.36, 1.35, 0.485], [-0.18, 0, 0], 0.18, 0.13, ko);
    // boční řemeny
    for (const y of [0.3, 0.72]) {
      const R = Array.from({ length: 16 }, (_, i) => {
        const t = s * mix(1.02, 2.2, i / 15);
        return hitS(trup, [Math.sin(t) * 2, y, Math.cos(t) * 2], [-Math.sin(t), 0, -Math.cos(t)], mix(0.13, 0.03, ss(1.1, 1.45, Math.abs(t))));
      });
      put(g, sweep(R, rect(0.11, 0.028, 0.3), { up: [0, 1, 0], tw: () => PI / 2 }), le);
    }
  }
  return { g, v: { az: 14, el: 13 } };
};

I.krosna = () => {
  const g = grp(),
    tel: Fn = (x, y, z) => {
      let d = sd.box(x, y - 1.18, z, 0.56 + 0.03 * Math.sin(y * 4), 0.78, 0.33, 0.2);
      d = sd.u(d, sd.box(x, y - 0.9, z - 0.38, 0.38, 0.36, 0.13, 0.1), 0.04);
      for (const s of [-1, 1]) for (const Y of [0.78, 1.42]) d = sd.u(d, sd.box(x - s * 0.62, y - Y, z - 0.02, 0.13, 0.25, 0.22, 0.09), 0.03);
      return d + 0.045 * (rd(x * 2.2 + 1, y * 3.2, z * 2.2) - 0.5) + 0.025 * (rd(x * 5, y * 6 + 3, z * 5) - 0.5);
    },
    klop: Fn = (x, y, z) => {
      const e = y - 1.62 - 0.05 * Math.cos(x * 5) + (z > 0.2 ? 0.04 : 0);
      return Math.max(sd.box(x, y - 1.82, z + 0.0, 0.62, 0.24, 0.41, 0.19) + 0.05 * (rd(x * 2.4 + 5, y * 3, z * 2.4) - 0.5), -e);
    },
    pl = (c: string) => cloth(c, { bs: 56, ba: 0.26, d: 0.55, va: 0.35, dc: '#3a2413' }),
    sv = (x: number, y: number, z: number) => mixc('#ffffff', '#c0a58a', cl(ss(0.45, 0.8, fb(x * 3, y * 3, z * 3, 3)) * 0.8));
  put(g, sdf(tel, [-0.86, 0.32, -0.42, 0.86, 2.02, 0.6], 86, { lip: 1.5, col: sv }), pl('#c4531f'));
  put(g, sdf(klop, [-0.72, 1.5, -0.5, 0.72, 2.14, 0.5], 62, { lip: 1.5, col: sv }), pl('#2f4a63'));
  const all: Fn = (x, y, z) => Math.min(tel(x, y, z), klop(x, y, z)),
    po = M({ c: '#d8ccaa', r: 0.9, b: 3, bs: 60, ba: 0.3, d: 0.5 }),
    ko = mod(steel, { r: 0.26 });
  // popruhy přes klopu a kapsu
  for (const s of [-1, 1]) {
    const P = Array.from({ length: 20 }, (_, i) => hitS(all, [s * 0.28, mix(1.98, 1.14, i / 19), 1.4], [0, 0, -1], 0.014));
    put(g, sweep([[s * 0.28, 2.09, -0.2], [s * 0.28, 2.085, 0.1], ...P.slice(1)] as P3[], rect(0.09, 0.022, 0.3), { up: [0, 0.5, 1] }), po);
    prezka(g, hitS(all, [s * 0.28, 1.42, 1.4], [0, 0, -1], 0.035), [0, 0, 0], 0.14, 0.12, ko);
    // klopičky bočních kapes
    for (const Y of [0.98, 1.62]) put(g, rbox(0.06, 0.13, 0.4, 0.02), pl('#2f4a63'), [s * 0.775, Y, 0.02], [0, 0, s * 0.18]);
  }
  put(
    g,
    surf((u, v) => hitS(tel, [(u - 0.5) * 0.74, 1.2 - v * 0.16, 1.4], [0, 0, -1], 0.022), 20, 5, { th: 0.02 }),
    pl('#2f4a63')
  );
  const pz = Array.from({ length: 8 }, (_, i) => hitS(tel, [0, 1.2 - i * 0.045, 1.4], [0, 0, -1], 0.04));
  put(g, sweep(pz, rect(0.07, 0.018, 0.3), { up: [0, 0, 1] }), po);
  // kulatá nášivka s horami
  const N = cnv(512, 512, (c, w) => {
    c.fillStyle = '#e6d9b4';
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.47, 0, TAU);
    c.fill();
    c.fillStyle = '#2f4a63';
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.41, 0, TAU);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#e8b53a';
    c.beginPath();
    c.arc(w * 0.66, w * 0.32, 44, 0, TAU);
    c.fill();
    c.fillStyle = '#e6d9b4';
    c.beginPath();
    for (const [x, y] of [
      [0, 0.8],
      [0.33, 0.3],
      [0.5, 0.58],
      [0.66, 0.44],
      [1, 0.82],
      [1, 1],
      [0, 1]
    ])
      c.lineTo(w * x, w * y);
    c.fill();
    c.restore();
  });
  put(
    g,
    surf((u, v) => hitS(tel, [(u - 0.5) * 0.36, 0.84 + (v - 0.5) * 0.36, 1.4], [0, 0, -1], 0.008), 14, 14),
    M({ c: '#fff', tex: N, tm: 2, r: 0.9, b: 3, bs: 70, ba: 0.25, d: 0.3 })
  );
  // rám z trubek: dvě stojky spojené obloukem, příčky
  const al = mod(alu, { r: 0.3, c: '#c3c6c6', sc: 0.6 }),
    Z = -0.47;
  put(
    g,
    sweep(
      cr(
        [
          [-0.5, 0.02, Z + 0.1],
          [-0.5, 0.2, Z],
          [-0.5, 1.0, Z],
          [-0.5, 2.1, Z],
          [-0.44, 2.42, Z],
          [-0.2, 2.55, Z],
          [0.2, 2.55, Z],
          [0.44, 2.42, Z],
          [0.5, 2.1, Z],
          [0.5, 1.0, Z],
          [0.5, 0.2, Z],
          [0.5, 0.02, Z + 0.1]
        ],
        110
      ),
      0.045,
      { rs: 14, cap: 'round' }
    ),
    al
  );
  for (const y of [0.34, 2.24])
    put(
      g,
      sweep(
        [
          [-0.5, y, Z],
          [0, y, Z - 0.02],
          [0.5, y, Z]
        ],
        0.034,
        { rs: 12 }
      ),
      al
    );
  // karimatka pod krosnou
  const ka = sub(g, [0, 0.2, 0.0], [0, 0, PI / 2]),
    pe = M({ c: '#5f7d70', r: 0.95, va: 0.25, b: 6, bs: 40, ba: 0.25, d: 0.4 });
  put(
    ka,
    lathe(
      [
        [0, -0.74],
        [0.17, -0.74, 0.02],
        [0.19, -0.72, 0.02],
        [0.19, 0.72, 0.02],
        [0.17, 0.74, 0.02],
        [0, 0.74]
      ],
      { seg: 50 }
    ),
    pe
  );
  for (const s of [-1, 1]) {
    put(
      ka,
      surf(
        (u, v) => {
          const t = u * TAU * 3.4,
            q = 0.02 + 0.16 * u + v * 0.02;
          return [Math.cos(t) * q, s * 0.745, Math.sin(t) * q];
        },
        130,
        1,
        { th: 0.006 }
      ),
      M({ c: '#2f4038', r: 1 })
    );
    put(ka, tor(0.2, 0.02, 44, 8), po, [0, s * 0.36, 0], [PI / 2, 0, 0], [1, 1, 2.4]);
  }
  // ramenní popruhy vykukují zezadu
  for (const s of [-1, 1])
    put(
      g,
      sweep(
        cr(
          [
            [s * 0.3, 1.95, Z],
            [s * 0.56, 1.9, Z - 0.26],
            [s * 0.86, 1.5, Z - 0.22],
            [s * 0.88, 0.9, Z - 0.12],
            [s * 0.56, 0.4, Z]
          ],
          40
        ),
        rect(0.14, 0.045, 0.4),
        { up: [s, 0.2, 0.4] }
      ),
      leather('#6a3d1c')
    );
  return { g, v: { az: 24, el: 14 } };
};

I.avoska = () => {
  const g = grp(),
    // nákup: pomeranče, kefír, bílá veka, konzerva
    O: [P3, number][] = [
      [[-0.38, 0.25, 0.32], 0.25],
      [[0.12, 0.24, 0.45], 0.245],
      [[0.54, 0.27, 0.2], 0.25],
      [[-0.14, 0.62, 0.38], 0.24],
      [[0.36, 0.66, 0.32], 0.235]
    ];
  O.forEach(([p, q], i) => {
    const h = sub(g, p, [0.5 + i, i * 1.7, 0.4 * i]);
    put(
      h,
      blob(q, i + 3, 0.05, 1.2, 34, [1, 0.94, 1]),
      M({ c: '#e67a17', r: 0.4, coat: 0.35, coatR: 0.2, va: 0.25, b: 13, bs: 34, ba: 0.3, d: 0.15 })
    );
    put(h, sph(0.035, 10), M({ c: '#6c6a2c', r: 0.9 }), [0, q * 0.93, 0], [0, 0, 0], [1, 0.4, 1]);
  });
  const L = sub(g, [-0.36, 0.12, -0.12], [0, 0, 0.1]);
  put(
    L,
    paint(
      lathe(
        [
          [0, 0],
          [0.2, 0, 0.03],
          [0.225, 0.06, 0.03],
          [0.225, 0.86, 0.16],
          [0.125, 1.2, 0.1],
          [0.125, 1.44, 0.02],
          [0.15, 1.47, 0.02],
          [0.15, 1.55, 0.02],
          [0, 1.55]
        ],
        { seg: 56 }
      ),
      (_x, y) => (y > 1.3 ? '#c3d2c6' : '#f5f1e6')
    ),
    M({ c: '#fff', r: 0.12, coat: 0.9, coatR: 0.04, va: 0.05, d: 0.08 })
  );
  put(
    L,
    lathe(
      [
        [0.158, 1.42],
        [0.162, 1.5, 0.01],
        [0.158, 1.575, 0.02],
        [0.1, 1.58, 0.01],
        [0, 1.565]
      ],
      { seg: 60 }
    ),
    M({ c: '#3f9a57', m: 1, r: 0.3, b: 5, bs: 22, ba: 0.5 })
  );
  const V = sub(g, [0.46, 0.98, -0.14], [0.05, 0.25, -0.2]);
  put(
    V,
    sdf(
      (x, y, z) => {
        let d = sd.ell(x, y, z, 0.27, 0.86, 0.22);
        d = sd.u(d, sd.cap(x, y, z, [0, -0.4, 0], [0, 0.42, 0], 0.23, 0.23), 0.1);
        for (const q of [-0.45, -0.1, 0.25, 0.6]) d += 0.045 * Math.exp(-(((y - q - x * 0.9) / 0.045) ** 2)) * ss(0, 0.1, z);
        return d + 0.02 * (fb(x * 5, y * 5, z * 5, 3) - 0.5);
      },
      [-0.36, -0.95, -0.32, 0.36, 0.95, 0.32],
      64,
      {
        lip: 1.5,
        col: (x, y, z) => {
          let k = 0;
          for (const q of [-0.45, -0.1, 0.25, 0.6]) k = Math.max(k, Math.exp(-(((y - q - x * 0.9) / 0.06) ** 2)) * ss(0, 0.1, z));
          return mixc(mixc('#c17a31', '#94531d', fb(x * 4, y * 4, z * 4, 3)), '#efcf92', k);
        }
      }
    ),
    M({ c: '#fff', r: 0.55, coat: 0.2, coatR: 0.3, va: 0.2, b: 1, bs: 30, ba: 0.12, d: 0.1 })
  );
  const K = sub(g, [0.02, 1.0, 0.06], [0.25, -0.2, 0.12]);
  put(K, cyl(0.235, 0.34, 0.02, { seg: 60 }), tin);
  put(
    K,
    pas(0.236, TAU, -0.14, 0.14, { n: 60, m: 2 }),
    M({
      c: '#fff',
      tex: cnv(1400, 280, (c, w, h) => {
        c.fillStyle = '#3f7d3a';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#efe6c8';
        c.fillRect(0, h * 0.08, w, h * 0.06);
        c.fillRect(0, h * 0.86, w, h * 0.06);
        for (const x of [0.25, 0.5, 0.75]) txt(c, 'ГОРОШЕК', w * x, h * 0.52, 130, '#efe6c8', { f: F.r, max: 310 });
      }),
      tm: 1,
      r: 0.5,
      d: 0.3
    })
  );
  // tvar tašky a síť z uzlíků
  const hull: Fn = (x, y, z) => {
      let d = sd.ell(x, y - 0.62, z + 0.02, 0.74, 0.62, 0.5);
      for (const [p, q] of O) d = sd.u(d, sd.sph(x - p[0], y - p[1], z - p[2], q), 0.12);
      d = sd.u(d, sd.cap(x, y, z, [-0.36, 0.3, -0.12], [-0.45, 1.5, -0.12], 0.225, 0.2), 0.12);
      d = sd.u(d, sd.cap(x, y, z, [0.34, 0.4, -0.14], [0.62, 1.6, -0.14], 0.25, 0.22), 0.12);
      return sd.u(d, sd.ell(x, y - 1.1, z, 0.5, 0.3, 0.32), 0.16) - 0.022;
    },
    bod = (th: number, t: number): P3 => {
      const k = 0.25 + 0.75 * ss(0, 0.16, t),
        D: P3 = [Math.sin(th) * 0.75 * k, mix(-0.75, 0.78, t), Math.cos(th) * 0.52 * k],
        l = 2 / Math.hypot(...D),
        p = hitS(hull, [D[0] * l, 0.6 + D[1] * l, D[2] * l], [-D[0], -D[1], -D[2]], 0, 120);
      return [p[0], Math.max(0.014, p[1]), p[2]];
    },
    si = M({ c: '#2f62a8', r: 0.8, d: 0.25, va: 0.25, b: 14, bs: 30, ba: 0.3 }),
    NA = 17,
    NV = 11,
    G: Geo[] = [];
  for (const s of [-1, 1])
    for (let i = 0; i < NA; i++)
      G.push(
        sweep(
          Array.from({ length: 66 }, (_, k) => bod(((i + (s * (k / 65) * NV) / 2) / NA) * TAU, k / 65)),
          0.0145,
          { rs: 5 }
        )
      );
  for (let k = 1; k < NV; k++) for (let i = 0; i < NA; i++) G.push(move(sph(0.027, 7), bod(((i + (k % 2 ? 0.5 : 0)) / NA) * TAU, k / NV)));
  put(g, merge(G), si);
  // lem a dvě ucha
  put(
    g,
    rope(
      Array.from({ length: 48 }, (_, i) => bod((i / 48) * TAU, 1)),
      0.032,
      { closed: true }
    ),
    si
  );
  for (const s of [0, 1]) {
    const a = bod(s * PI - 0.75, 1),
      b = bod(s * PI + 0.75, 1),
      z = s ? -0.1 : 0.08,
      h = s ? 2.12 : 2.0;
    put(
      g,
      rope(
        cr(
          [
            a,
            [mix(a[0], 0, 0.25), mix(a[1], h, 0.55), mix(a[2], z, 0.7)],
            [a[0] * 0.3, h, z],
            [b[0] * 0.3, h, z],
            [mix(b[0], 0, 0.25), mix(b[1], h, 0.55), mix(b[2], z, 0.7)],
            b
          ],
          50
        ),
        0.036
      ),
      si
    );
  }
  return { g, v: { az: 8, el: 14 } };
};

I.dziny = () => {
  const g = grp(),
    a = lay(g, 16, 0),
    // dva přehnuté díly na sobě, nahoře pasový límec
    f: Fn = (x, y, z) => {
      let d = 9;
      for (const [z0, dx, dy] of [
        [0.115, 0.03, 0.01],
        [0.325, -0.01, -0.01]
      ]) {
        let e = sd.box(x - dx, y - dy, z - z0 - 0.02 * Math.sin(x * 3 + z0 * 9) * ss(0.2, -0.8, y), 0.68, 0.84, 0.104, 0.1);
        e = sd.s(e, sd.box(x, y - 0.12, z - z0, 1, 0.84, 0.002, 0.001), 0.035);
        d = Math.min(d, e);
      }
      d = sd.u(d, sd.box(x + 0.01, y - 0.7, z - 0.43, 0.675, 0.115, 0.024, 0.02), 0.008);
      return d - 0.03 * (rd(x * 2.4 + 3, y * 2.4, z * 2.4) - 0.4) * ss(0.62, 0.5, y) + 0.006 * (fb(x * 9, y * 9, z * 9, 2) - 0.5);
    },
    nit = M({ c: '#d98a2b', r: 0.75, d: 0.2 }),
    na = (x: number, y: number, o = 0.004): P3 => hitS(f, [x, y, 1.4], [0, 0, -1], o),
    de = (o: any = {}) =>
      M({ c: '#fff', r: 0.95, va: 0.25, b: 3, bs: 74, ba: 0.34, b2: 7, bs2: 60, ba2: 0.1, sh: 0.15, shc: '#c9d6ea', d: 0.25, ...o }),
    mo = (x: number, y: number, o: number) =>
      mixc(mixc('#2c4f8c', '#234075', fb(x * 5, y * 5, 2, 3)), '#a9c1de', cl(o + 0.4 * (fb(x * 7, y * 7, 5, 3) - 0.5)));
  const hrana = (x: number, y: number) => 0.55 * ss(0.56, 0.68, Math.abs(x)) + 0.6 * ss(-0.66, -0.82, y);
  put(
    a,
    sdf(f, [-0.76, -0.92, -0.02, 0.78, 0.92, 0.52], 104, {
      lip: 1.6,
      col: (x, y, z) =>
        mo(
          x,
          y,
          z < 0.36
            ? 0.18 + 0.35 * ss(-0.72, -0.86, y)
            : 0.12 + hrana(x, y) + 0.4 * Math.exp(-((x * x + (y + 0.1) ** 2) / 0.2)) + (y > 0.58 ? 0.3 * ss(0.78, 0.82, y) : 0)
        )
    }),
    de()
  );
  // zadní kapsa
  const kap = 'M -.35 .3 L .35 .3 L .33 -.24 L 0 -.42 L -.33 -.24 Z',
    k = sub(a, na(-0.08, -0.12, -0.012), [0, 0, 0.05]);
  put(
    k,
    puff(kap, d => 0.03 * ss(0, 0.03, d) + 0.02 * ss(0, 0.2, d), 0.07, [110, 110, 16], {
      col: (x: number, y: number) => mo(x, y, 0.15 + 0.7 * ss(0.05, 0.0, 0.3 - y) + 0.35 * Math.exp(-((x * x + y * y) / 0.05)))
    }),
    de()
  );
  const sv = (P: P2[], n: number) =>
    put(
      k,
      stehy(
        P.map(([x, y]) => [x, y, 0.052] as P3),
        n,
        0.0085,
        0.62
      ),
      nit
    );
  for (const o of [0.035, 0.075]) {
    sv(
      [
        [-0.35 + o, 0.29],
        [-0.33 + o, -0.24 + o * 0.6],
        [0, -0.42 + o * 1.15]
      ],
      15
    );
    sv(
      [
        [0.35 - o, 0.29],
        [0.33 - o, -0.24 + o * 0.6],
        [0, -0.42 + o * 1.15]
      ],
      15
    );
  }
  sv(
    [
      [-0.33, 0.22],
      [0, 0.22],
      [0.33, 0.22]
    ],
    15
  );
  for (const s of [-1, 1]) put(k, sph(0.03, 14), copper, [s * 0.3, 0.255, 0.05], [0, 0, 0], [1, 1, 0.6]);
  // prošitý kosočtverec uprostřed kapsy
  for (const q of [0.15, 0.1])
    sv(
      [
        [0, q - 0.05],
        [q * 0.5, q * 0.5 - 0.05],
        [q, -0.05],
        [q * 0.5, -q * 0.5 - 0.05],
        [0, -q - 0.05],
        [-q * 0.5, -q * 0.5 - 0.05],
        [-q, -0.05],
        [-q * 0.5, q * 0.5 - 0.05],
        [0, q - 0.05]
      ],
      Math.round(q * 120)
    );
  // švy: pas, sedlo, bok
  const st = (P: P2[], n: number) =>
    put(
      a,
      stehy(
        cr(
          P.map(([x, y]) => [x, y, 0] as P3),
          40
        ).map(p => na(p.x, p.y)),
        n,
        0.0085,
        0.62
      ),
      nit
    );
  for (const y of [0.615, 0.785])
    st(
      [
        [-0.66, y],
        [0, y],
        [0.64, y]
      ],
      30
    );
  for (const o of [0, 0.045]) {
    st(
      [
        [-0.66, 0.5 - o],
        [0, 0.43 - o],
        [0.65, 0.33 - o]
      ],
      30
    );
    st(
      [
        [0.5 - o, 0.3],
        [0.52 - o, -0.2],
        [0.5 - o, -0.8]
      ],
      25
    );
  }
  // poutka na opasek
  for (const x of [-0.5, 0.0]) {
    const p = [0.87, 0.8, 0.7, 0.6, 0.52].map((y, i) => na(x, Math.min(y, 0.8), [0.0, 0.02, 0.035, 0.02, 0.004][i])) as P3[];
    p[0][1] = 0.84;
    put(a, sweep(cr(p, 16), rect(0.085, 0.028, 0.35), { up: [0, 0, 1] }), de({ c: '#4a6fa8' }));
    for (const s of [-1, 1])
      put(
        a,
        stehy(
          cr(p, 16).map(q => [q.x + s * 0.027, q.y, q.z + 0.013] as P3),
          7,
          0.0075,
          0.6
        ),
        nit
      );
  }
  // kožený štítek
  const T = cnv(640, 400, (c, w, h) => {
    c.fillStyle = '#a7652c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#4a2510';
    c.lineWidth = 9;
    c.strokeRect(46, 46, w - 92, h - 92);
    txt(c, 'ДЖИНСЫ', w / 2, h * 0.4, 150, '#43200d', { f: F.r, max: w * 0.74 });
    txt(c, 'р. 48 · рост 3', w / 2, h * 0.7, 74, '#43200d', { f: F.o, w: 600 });
    age(c, w, h, 12, { st: 3, scr: 30, fade: 0.3, edge: 0.5 });
  });
  const q = sub(a, na(0.37, 0.69, 0.012), [0, 0, -0.03]);
  put(q, puv(rbox(0.42, 0.27, 0.03, 0.012), 0, 1, [-0.21, -0.135, 0.21, 0.135]), leather('#ffffff', { tex: T, tm: 1, coat: 0.15 }));
  put(
    q,
    stehy(
      rect(0.38, 0.23, 0.12)
        .concat([rect(0.38, 0.23, 0.12)[0]])
        .map(([x, y]) => [x, y, 0.017] as P3),
      40,
      0.007,
      0.6
    ),
    M({ c: '#f0dfb4', r: 0.8 })
  );
  return { g, v: { az: 0, el: 57 } };
};

I.lyze = () => {
  const g = grp(),
    a = lay(g, 0, 0.12),
    // lyže podél y: s = délka po skluznici, špička se zvedá do oblouku
    S0 = -1.45,
    S1 = 1.78,
    ob = 1.08,
    Ro = 0.74,
    os = (s: number, o = 0): P3 => {
      const q = Math.max(0, s - ob) / Ro;
      return s < ob ? [0, s, o] : [0, ob + (Ro - o) * Math.sin(q), Ro - (Ro - o) * Math.cos(q)];
    },
    sir = (s: number) =>
      s < ob
        ? mix(0.15, 0.178, ss(-0.2, ob, s)) * (1 - 0.35 * ss(S0 + 0.12, S0, s))
        : 0.178 * Math.pow(1 - cl((s - ob) / (S1 + 0.03 - ob)) ** 2.4, 0.6),
    tl = (s: number) => mix(0.045, 0.1, Math.exp(-(((s + 0.15) / 0.7) ** 2)));
  const T = (sd0: number) =>
    cnv(256, 2048, (c, w, h) => {
      const Y = (s: number) => h * (1 - (s - S0) / (S1 - S0));
      c.fillStyle = '#b3271f';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#efe3c4';
      c.fillRect(0, Y(1.02), w, 26);
      c.fillRect(0, Y(0.95), w, 12);
      c.fillRect(0, Y(-0.98), w, 26);
      c.fillRect(0, Y(-0.91), w, 12);
      c.fillStyle = '#23426b';
      c.fillRect(0, 0, w, Y(1.06));
      c.fillRect(0, Y(-1.05), w, h);
      txt(c, 'СНЕЖИНКА', w / 2, Y(0.52), 150, '#efe3c4', { f: F.r, rot: -PI / 2, max: 460 });
      // vločka
      for (const s of [1.28, -1.24]) {
        c.save();
        c.translate(w / 2, Y(s));
        c.strokeStyle = '#efe3c4';
        c.lineWidth = 9;
        for (let i = 0; i < 6; i++) {
          c.rotate(PI / 3);
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(0, -66);
          c.moveTo(-19, -58);
          c.lineTo(0, -36);
          c.lineTo(19, -58);
          c.stroke();
        }
        c.restore();
      }
      age(c, w, h, sd0, { st: 4, scr: 130, fade: 0.25, edge: 0.6 });
    });
  const lyz = (rot: number, x: number, z: number, sd0: number) => {
    const h = sub(a, [x, 0, z], [0, 0, rot]),
      n = 90;
    put(
      h,
      sweep(
        Array.from({ length: n + 1 }, (_, i) => os(mix(S0, S1, i / n))),
        rect(1, 1, 0.24),
        { up: [0, 0, 1], s: t => [Math.max(0.02, sir(mix(S0, S1, t)) * 2), tl(mix(S0, S1, t))] }
      ),
      wood('#c08a4c', '#7d4d22', { ps: [6, 0.8, 6], coat: 0.4, coatR: 0.2, w: 0.3 })
    );
    put(
      h,
      surf(
        (u, v) => {
          const s = mix(S0 + 0.02, S1 - 0.03, v),
            p = os(s, tl(s) / 2 + 0.003);
          return [(u - 0.5) * 2 * sir(s) * 0.9, p[1], p[2]];
        },
        6,
        110
      ),
      M({ c: '#b98a52', tex: T(sd0), tm: 0, r: 0.32, coat: 0.6, coatR: 0.12, va: 0.15, d: 0.3, sc: 0.5 })
    );
    // vázání: plech s oušky a drátem, gumová opěrka paty
    const v = sub(h, [0, -0.32, tl(-0.32) / 2 + 0.01]);
    put(v, rbox(0.21, 0.3, 0.022, 0.008), steel);
    for (const q of [-1, 1]) put(v, rbox(0.024, 0.24, 0.12, 0.01), steel, [q * 0.12, 0.0, 0.05], [0, q * 0.2, q * -0.12]);
    put(
      v,
      sweep(
        cr(
          [
            [-0.13, -0.04, 0.08],
            [-0.12, 0.14, 0.13],
            [-0.05, 0.22, 0.12],
            [0.05, 0.22, 0.12],
            [0.12, 0.14, 0.13],
            [0.13, -0.04, 0.08]
          ],
          30
        ),
        0.016,
        { rs: 8, cap: 'round' }
      ),
      chrome
    );
    for (const q of [-0.05, 0.05]) put(v, sph(0.022, 10), steel, [q, -0.07, 0.014], [0, 0, 0], [1, 1, 0.6]);
    const p = sub(h, [0, -0.74, tl(-0.74) / 2 + 0.012]);
    put(p, rbox(0.2, 0.3, 0.03, 0.012), rubber('#242424'));
    for (let i = 0; i < 6; i++) put(p, rbox(0.17, 0.022, 0.02, 0.006), rubber('#242424'), [0, -0.11 + i * 0.044, 0.02]);
  };
  // bambusové hůlky s koženým košíčkem
  const hul = (rot: number, x: number, z: number) => {
    const h = sub(a, [x, 0, z], [0, 0, rot]),
      ba = wood('#d0a052', '#8c5f25', { ps: [8, 0.7, 8], coat: 0.5, coatR: 0.15, r: 0.35 }),
      le = leather('#4a2814');
    put(h, cyl(0.036, 2.3, 0.01, { r2: 0.044, seg: 20 }), ba, [0, -0.1, 0]);
    put(h, merge([-0.95, -0.55, -0.15, 0.25, 0.65].map(y => move(tor(0.041, 0.01, 20, 6), [0, y, 0], [PI / 2, 0, 0]))), mod(ba, { c: '#8f6328' }));
    put(h, cyl(0.03, 0.2, 0.01, { r2: 0.036, seg: 18 }), steel, [0, -1.3, 0]);
    put(
      h,
      lathe(
        [
          [0, -1.52],
          [0.03, -1.4, 0.01],
          [0.03, -1.36],
          [0, -1.36]
        ],
        { seg: 16 }
      ),
      steel
    );
    put(
      h,
      lathe(
        [
          [0, 0.96],
          [0.055, 0.96, 0.01],
          [0.055, 1.24, 0.02],
          [0.07, 1.3, 0.03],
          [0.055, 1.35, 0.03],
          [0, 1.36]
        ],
        { seg: 26 }
      ),
      rubber('#26211d')
    );
    put(
      h,
      sweep(
        cr(
          [
            [0.03, 1.28, 0.05],
            [0.16, 1.2, 0.06],
            [0.24, 0.98, 0.04],
            [0.14, 0.84, 0.05],
            [0.04, 1.02, 0.07],
            [0.0, 1.27, 0.06]
          ],
          36
        ),
        rect(0.05, 0.016, 0.3),
        { up: [0, 0, 1] }
      ),
      le
    );
    const k = sub(h, [0, -1.16, 0.03], [0.32, 0, 0]);
    put(k, tor(0.2, 0.022, 40, 10), ba);
    for (const q of [0, PI / 2]) put(k, rbox(0.4, 0.035, 0.014, 0.005), le, [0, 0, 0.01], [0, 0, q + PI / 4]);
  };
  hul(0.2, 0.02, 0.0);
  hul(-0.2, -0.02, 0.06);
  lyz(0.6, 0.06, 0.17, 5);
  lyz(-0.6, -0.06, 0.29, 9);
  return { g, v: { az: 0, el: 62 } };
};

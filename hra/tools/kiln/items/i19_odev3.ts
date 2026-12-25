// Oděv potřetí: co má člověk na sobě na fotce v pase. Zimník, parka, kožená bunda, kulich, kšiltovka, květovaný šátek.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, steel, brass, leather, cloth } from './mats';
import {
  hitS,
  grp,
  put,
  lathe,
  sweep,
  surf,
  sdf,
  sd,
  merge,
  cr,
  rect,
  cnv,
  fb,
  n3,
  rd,
  mix,
  ss,
  cl,
  mixc,
  rng,
  sph,
  d2,
  TAU,
  PI,
  type P3,
  type Geo
} from './kit';
import { beran, uplet, vlna, stehy, obruc, type Fn } from './i12_odev2';

/** Rukáv: rameno, loket, zápěstí a tři tloušťky; v lokti se láme do záhybů. */
const rukav =
  (A: P3, B: P3, C: P3, r: P3, zahyb = 0.05): Fn =>
  (x, y, z) =>
    sd.u(sd.cap(x, y, z, A, B, r[0], r[1]), sd.cap(x, y, z, B, C, r[1], r[2]), 0.1) +
    zahyb * (rd(x * 2.2, y * 5.2 + z * 2, z * 2.2) - 0.5) * ss(A[0], A[0] + 0.2, x) * ss(A[1] - 0.12, A[1] - 0.4, y);
/** Knoflík se čtyřmi dírkami. */
const knoflik = (r: number): Geo =>
  lathe(
    [
      [0, r * 0.3],
      [r * 0.5, r * 0.3],
      [r * 0.72, r * 0.48],
      [r * 0.95, r * 0.34],
      [r, 0]
    ],
    { seg: 28 }
  );

I.kabat = () => {
  const g = grp(),
    trup: Fn = (x, y, z) => {
      const t = cl(y / 1.8),
        sk = ss(1.1, 0.1, y);
      let d = sd.box(x, y - 0.98, z, mix(0.66, 0.55, Math.pow(t, 0.8)), 1.0, mix(0.36, 0.27, Math.pow(t, 0.8)), 0.24);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0, 1.9, 0], [0.42, 1.86, 0], 0.21, 0.21), 0.16);
      d += 0.032 * Math.sin(Math.atan2(x, z) * 6 + 0.9) * sk + 0.026 * (fb(x * 2.2, y * 2.2, z * 2.2, 3) - 0.5);
      // pravý přední díl leží přes levý
      return z > 0 ? d - 0.02 * ss(0.014, -0.014, x - 0.17 - 0.05 * ss(1.2, 0.2, y)) * ss(0.66, 0.5, Math.abs(x)) : d;
    },
    ruk = rukav([0.54, 1.78, 0], [0.76, 1.28, 0.04], [0.8, 0.76, 0.14], [0.21, 0.186, 0.17], 0.04),
    // široká klopa od límce k prsům
    kl = d2('M .02 1.36 L .26 1.88 L .5 1.86 L .46 1.68 L .56 1.6 L .22 1.2 Z', 0.12, 160),
    f: Fn = (x, y, z) => {
      const X = Math.abs(x),
        t = trup(x, y, z),
        kp = z > 0 ? Math.max(Math.abs(X - 0.42) - 0.16, Math.abs(y - 0.92 + 0.1 * (X - 0.42)) - 0.06) : 1;
      let d = sd.u(t - 0.022 * ss(0.012, -0.012, kp), Math.max(ruk(X, y, z), 0.68 + 0.1 * (z - 0.14) - y), 0.05);
      if (z > 0) d = Math.min(d, Math.max(t - 0.045, kl(X, y)));
      d = sd.s(d, sd.cap(x, y, z, [0, 1.98, 0], [0, 2.4, 0], 0.2), 0.03);
      return Math.max(d, -(y - 0.03 - 0.02 * Math.sin(x * 6 + 1)));
    };
  put(
    g,
    sdf(f, [-1.08, 0, -0.52, 1.08, 2.14, 0.56], 108, {
      lip: 1.8,
      col: (x, y, z) =>
        mixc(
          mixc('#ffffff', '#c9c6c4', fb(x * 3, y * 3, z * 3, 3)),
          '#5a5048',
          cl(
            ss(0.42, 0, y) * 0.5 +
              ss(0.6, 0.82, fb(x * 4 + 2, y * 4, z * 4, 3)) * 0.3 +
              (z > 0 ? 0.55 * Math.exp(-(((x - 0.175 - 0.05 * ss(1.2, 0.2, y)) / 0.012) ** 2)) : 0)
          )
        )
    }),
    M({ c: '#4d5667', r: 1, va: 0.35, b: 8, bs: 40, ba: 0.22, b2: 1, bs2: 95, ba2: 0.18, sh: 0.26, shc: '#aab4c4', d: 0.45 })
  );
  // perziánový límec položený na klopách
  const F0: Fn = (x, y, z) => {
      const X = Math.abs(x);
      let d = Math.hypot(Math.hypot(x, (z + 0.02) * 1.12) - 0.3, (y - 1.98 + 0.2 * z) * 0.8) - 0.12;
      d = sd.u(d, sd.cap(X, y, z, [0.26, 1.92, 0.17], [0.3, 1.66, 0.33], 0.125, 0.09), 0.08);
      return Math.max(d, z > 0 ? 0.035 + 0.32 * Math.max(0, 1.98 - y) - X : -1) * 0.85;
    },
    be = sdf(F0, [-0.6, 1.4, -0.5, 0.6, 2.24, 0.6], 80, { lip: 2 });
  put(g, be, M({ c: '#1a1716', r: 0.8, d: 0.05 }));
  put(
    g,
    beran(be, 9000, 330, 8, { L: [0.05, 0.09], w: [0.01, 0.017], col: ['#17130f', '#2f2923', '#5a5047'], stin: 0.3 }),
    M({ c: '#ffffff', r: 0.55, va: 0.2, d: 0.05, sh: 0.3, shc: '#8a8078' })
  );
  const bk = M({ c: '#1c1816', r: 0.25, coat: 0.6, coatR: 0.1, d: 0.3 });
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y = 0.44 + i * 0.27,
        x = 0.03 + s * (0.14 + 0.012 * i);
      put(g, knoflik(0.052), bk, hitS(trup, [x, y, 1.2], [0, 0, -1], 0.004), [PI / 2, 0, 0]);
    }
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++)
      put(
        g,
        knoflik(0.034),
        bk,
        hitS((x, y, z) => ruk(Math.abs(x), y, z), [s * (0.86 - i * 0.012), 0.86 + i * 0.1, 1], [0, 0, -1], 0.004),
        [PI / 2, 0, 0]
      );
  return { g, v: { az: 18, el: 10 } };
};

I.parka = () => {
  const g = grp(),
    pas = 0.86,
    trup: Fn = (x, y, z) => {
      const t = cl(y / 1.5);
      let d = sd.box(x, y - 0.78, z, mix(0.68, 0.6, t), 0.8, mix(0.38, 0.31, t), 0.26);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0, 1.52, 0], [0.43, 1.48, 0], 0.25, 0.24), 0.16);
      // stažená šňůrkou v pase, nad ní i pod ní nabraná
      const s = Math.exp(-(((y - pas) / 0.055) ** 2)),
        o = Math.exp(-(((y - pas) / 0.2) ** 2));
      d += 0.06 * s + 0.03 * Math.sin(Math.atan2(x, z) * 17) * o * (1 - s) + 0.03 * (fb(x * 2.6, y * 2.6, z * 2.6, 3) - 0.5);
      return d + 0.03 * (rd(x * 2.4, y * 3.6 + 2, z * 2.4) - 0.5);
    },
    ruk = rukav([0.57, 1.42, 0], [0.8, 0.94, 0.04], [0.85, 0.42, 0.15], [0.235, 0.215, 0.18], 0.06),
    f: Fn = (x, y, z) => {
      const X = Math.abs(x),
        t = trup(x, y, z);
      let d = sd.u(t, ruk(X, y, z), 0.05);
      if (z > 0) {
        // léga přes zip, měchové kapsy s klopou dole a náprsní nahoře
        d = Math.min(d, Math.max(t - 0.03, Math.abs(x - 0.03) - 0.085, y - 1.5));
        const k1 = Math.max(Math.abs(X - 0.4) - 0.2, Math.abs(y - 0.46) - 0.22),
          k2 = Math.max(Math.abs(X - 0.4) - 0.215, Math.abs(y - 0.65) - 0.075),
          k3 = Math.max(Math.abs(X - 0.38) - 0.15, Math.abs(y - 1.2 + 0.08 * (X - 0.38)) - 0.055);
        d = Math.min(d, Math.max(t - 0.05, k1) - 0.012, Math.max(t - 0.072, k2) - 0.01, Math.max(t - 0.03, k3) - 0.008);
      }
      d = Math.min(d, sd.cap(X, y, z, [0.85, 0.44, 0.145], [0.86, 0.35, 0.17], 0.165, 0.158) + 0.01 * Math.sin(Math.atan2(X - 0.85, z - 0.15) * 22));
      return Math.max(d, -(y - 0.03 - 0.02 * Math.sin(x * 7)), 0.3 - y - (X > 0.66 ? 0 : 9));
    };
  put(
    g,
    sdf(f, [-1.12, 0, -0.52, 1.12, 1.84, 0.6], 108, {
      lip: 1.7,
      col: (x, y, z) =>
        mixc(
          mixc('#ffffff', '#bdb9a2', fb(x * 3, y * 3, z * 3, 3)),
          '#4d452f',
          cl(ss(0.35, 0, y) * 0.55 + ss(0.58, 0.8, fb(x * 4 + 5, y * 4, z * 4, 3)) * 0.42 + 0.5 * Math.exp(-(((y - pas) / 0.03) ** 2)))
        )
    }),
    cloth('#6d7650', { r: 0.85, bs: 92, ba: 0.16, va: 0.35, dc: '#2f2c1c' })
  );
  // kapuce spuštěná na záda s kožešinovým lemem
  const kap: Fn = (x, y, z) => {
      let d = sd.ell(x, y - 1.78, z + 0.2, 0.47, 0.34, 0.33);
      d = sd.s(d, sd.ell(x, y - 1.94, z + 0.04, 0.33, 0.3, 0.33), 0.06);
      d = sd.u(d, Math.hypot(Math.hypot(x, (z + 0.02) * 1.1) - 0.3, (y - 1.66 + 0.12 * z) * 0.7) - 0.085, 0.07);
      return d + 0.04 * (rd(x * 3, y * 3, z * 3) - 0.5);
    },
    ol = '#677049';
  put(g, sdf(kap, [-0.62, 1.4, -0.66, 0.62, 2.2, 0.42], 76, { lip: 1.7 }), cloth(ol, { r: 0.85, bs: 92, ba: 0.16, va: 0.35 }));
  const F0: Fn = (x, y, z) => {
      const X = Math.abs(x);
      let d = 9;
      // lem běží od krku nahoru přes okraj kapuce
      const P: P3[] = [
        [0.1, 1.5, 0.36],
        [0.27, 1.66, 0.3],
        [0.4, 1.86, 0.1],
        [0.36, 2.02, -0.12],
        [0.18, 2.1, -0.26],
        [0, 2.12, -0.3]
      ];
      for (let i = 0; i < P.length - 1; i++) d = sd.u(d, sd.cap(X, y, z, P[i], P[i + 1], 0.085, 0.085), 0.03);
      return d;
    },
    lem = sdf(F0, [-0.6, 1.36, -0.5, 0.6, 2.28, 0.54], 72, { lip: 1.6 });
  put(g, lem, M({ c: '#7d6446', r: 0.9, d: 0.05 }));
  put(
    g,
    beran(lem, 12000, 1200, 3, { L: [0.1, 0.18], w: [0.006, 0.011], vst: 0.75, col: ['#5a4430', '#a98a62', '#e6d3ae'], stin: 0.2 }),
    M({ c: '#ffffff', r: 0.8, va: 0.2, d: 0.05, sh: 0.2, shc: '#d8c4a0' })
  );
  // šňůrka v pase, patentky
  const sn = M({ c: '#cfc6a8', r: 0.9, b: 14, bs: 60, ba: 0.4, d: 0.4 });
  for (const s of [-1, 1]) {
    const a = hitS(f, [0.03 + s * 0.1, pas, 1.2], [0, 0, -1], 0.02);
    put(
      g,
      sweep(cr([a, [a[0] + s * 0.03, a[1] - 0.1, a[2] + 0.05], [a[0] + s * 0.015, a[1] - 0.25, a[2] + 0.02]], 14), 0.014, { rs: 7, cap: 'round' }),
      sn
    );
    put(g, sph(0.03, 14), sn, [a[0] + s * 0.015, a[1] - 0.27, a[2] + 0.02], [0, 0, 0], [0.8, 1.3, 0.8]);
  }
  const pt = mod(brass, { r: 0.3, d: 0.5 });
  for (const y of [0.16, 0.4, 0.64, 1.06, 1.3]) put(g, knoflik(0.032), pt, hitS(f, [0.06, y, 1.2], [0, 0, -1], 0.003), [PI / 2, 0, 0]);
  for (const s of [-1, 1])
    for (const [x, y] of [
      [0.4, 0.61],
      [0.38, 1.17]
    ])
      put(g, knoflik(0.028), pt, hitS(f, [s * x, y, 1.2], [0, 0, -1], 0.003), [PI / 2, 0, 0]);
  return { g, v: { az: 18, el: 10 } };
};

I.bunda = () => {
  const g = grp(),
    dole = 0.2,
    trup: Fn = (x, y, z) => {
      const t = cl(y / 1.2),
        q = ss(0.04, 0.42, t);
      let d = sd.box(x, y - 0.74, z, mix(0.52, 0.62, q), 0.74, mix(0.25, 0.32, q), 0.24);
      d = sd.u(d, sd.cap(Math.abs(x), y, z, [0, 1.46, 0], [0.43, 1.43, 0], 0.23, 0.225), 0.16);
      d += 0.05 * (rd(x * 2 + 3, y * 3.6, z * 2) - 0.5) * ss(0.12, 0.35, y) + 0.018 * (fb(x * 5, y * 5, z * 5, 3) - 0.5);
      // pas: pevný pruh, nad ním se kůže nafoukne
      return d + 0.028 * Math.exp(-(((y - dole - 0.03) / 0.02) ** 2));
    },
    ruk = rukav([0.57, 1.38, 0], [0.78, 0.9, 0.05], [0.8, 0.38, 0.17], [0.215, 0.19, 0.155], 0.085),
    kl = d2('M .04 .86 L .2 1.46 L .46 1.44 L .4 1.28 L .52 1.2 L .3 .92 Z', 0.12, 160),
    zip = (y: number) => 0.05 + 0.03 * (y - 0.8),
    f: Fn = (x, y, z) => {
      const X = Math.abs(x),
        t = trup(x, y, z);
      let d = sd.u(t, ruk(X, y, z), 0.04);
      if (z > 0) {
        d += 0.02 * Math.exp(-(((x - zip(y)) / 0.02) ** 2)) * ss(0.98, 0.9, y);
        d = Math.min(d, Math.max(t - 0.042, kl(X, y)) - 0.004);
        // šikmé kapsy
        const k = Math.abs((X - 0.36) * 0.86 - (y - 0.6) * 0.5) - 0.02,
          l = Math.abs((X - 0.36) * 0.5 + (y - 0.6) * 0.86) - 0.2;
        d += 0.022 * ss(0.012, -0.012, Math.max(k, l));
      }
      // přeložený límec
      const R = Math.hypot(x, (z + 0.02) * 1.1),
        gap = z > 0 ? 0.1 + 0.5 * Math.max(0, y - 1.5) - X : -1;
      d = sd.u(d, Math.max(Math.abs(R - 0.25 - 0.55 * Math.max(0, 1.68 - y)) - 0.034, Math.abs(y - 1.58) - 0.12, gap), 0.02);
      d = sd.s(d, sd.cap(x, y, z, [0, 1.54, 0], [0, 2.2, 0], 0.2), 0.03);
      d = Math.min(d, sd.cap(X, y, z, [0.8, 0.42, 0.16], [0.803, 0.3, 0.19], 0.158, 0.15));
      return Math.max(d, -(y - 0.03), 0.27 - y - (X > 0.62 ? 0 : 9));
    };
  put(
    g,
    sdf(f, [-1.04, 0, -0.5, 1.04, 1.74, 0.56], 112, {
      lip: 1.7,
      col: (x, y, z) =>
        mixc(
          mixc('#ffffff', '#b9a590', fb(x * 3, y * 3, z * 3, 3)),
          '#d8b48c',
          cl(
            0.6 * ss(0.62, 0.78, rd(x * 2 + 3, y * 3.6, z * 2)) * ss(0.55, 0.75, fb(x * 7, y * 7, z * 7, 3)) +
              0.25 * ss(0.7, 0.85, fb(x * 4 + 5, y * 4, z * 4, 3))
          )
        )
    }),
    leather('#5e3a24', { r: 0.42, coat: 0.45, coatR: 0.22, bs: 30, ba: 0.16, w: 0.45, wc: '#a8794f', d: 0.45 })
  );
  // zipy: hlavní, kapsy; jezdce s poutkem
  const zub = (P: P3[], n: number) =>
      merge(
        cr(P, n).map((p, i) => {
          const h = sph(0.0125, 7);
          h.scale(1.7, 0.75, 0.8);
          h.translate(p.x + (i % 2 ? 0.008 : -0.008), p.y, p.z);
          return h;
        })
      ),
    na = (x: number, y: number, o = 0.004): P3 => hitS(f, [x, y, 1.2], [0, 0, -1], o),
    ko = mod(steel, { r: 0.24 });
  put(
    g,
    zub(
      Array.from({ length: 12 }, (_, i) => na(zip(0.06 + i * 0.075), 0.06 + i * 0.075)),
      66
    ),
    ko
  );
  for (const s of [-1, 1]) {
    const L = Array.from({ length: 7 }, (_, i) => {
      const q = (i / 6 - 0.5) * 0.36;
      return na(s * (0.36 + q * 0.5), 0.6 + q * 0.86);
    });
    put(g, zub(L, 26), ko);
    const p = L[6];
    put(
      g,
      sweep(cr([p, [p[0] + s * 0.012, p[1] - 0.05, p[2] + 0.03], [p[0] + s * 0.006, p[1] - 0.12, p[2] + 0.02]], 10), rect(0.034, 0.012, 0.3), {}),
      ko
    );
  }
  const j = na(zip(0.9), 0.9, 0.012);
  put(g, sweep(cr([j, [j[0], j[1] - 0.05, j[2] + 0.02], [j[0] + 0.01, j[1] - 0.14, j[2] + 0.012]], 10), rect(0.042, 0.014, 0.3), {}), ko);
  // prošití na klopách a v pase
  const nt = M({ c: '#b98f5e', r: 0.9 });
  for (const s of [-1, 1])
    put(
      g,
      stehy(
        [
          [0.075, 0.91],
          [0.29, 0.965],
          [0.485, 1.2]
        ].map(([x, y]) => na(s * x, y, 0.002)),
        22,
        0.006
      ),
      nt
    );
  put(
    g,
    sweep(
      obruc(trup, () => dole + 0.03, -0.012),
      0.008,
      { rs: 6, closed: true }
    ),
    M({ c: '#2b190e', r: 0.8 })
  );
  return { g, v: { az: 18, el: 10 } };
};

I.kulich = () => {
  const g = grp(),
    N = 72,
    NY = 58,
    mo = '#27405f',
    kr = '#efe4c8',
    ce = '#a92f2a',
    // norský vzor: pruh s kosočtverci a zoubky
    T = uplet(N, NY, (i, j) => {
      const k = (i % 12) - 5.5,
        q = j - 27;
      if (j < 9) return i % 4 < 2 ? '#22384f' : mo;
      if (j === 19 || j === 35) return kr;
      if (j === 20 || j === 34) return i % 2 ? ce : kr;
      if (q > -6 && q < 6) {
        const d = Math.abs(k) + Math.abs(q);
        return d < 1.6 ? ce : (d > 3.4 && d < 5.6) || d > 9 ? kr : mo;
      }
      if (j > 37 && j < 41) return (i + j) % 4 === 0 ? kr : mo;
      return mo;
    }),
    tv: Fn = (x, y, z) => {
      let d = sd.ell(x, y - 0.12, z, 0.86, 1.0, 0.86);
      d = sd.u(d, sd.ell(x + 0.05, y - 0.86, z + 0.04, 0.42, 0.3, 0.42), 0.2);
      return d + 0.012 * Math.cos(Math.atan2(x, z) * 36) * ss(0.95, 0.5, y) + 0.03 * (fb(x * 2.4, y * 2.4, z * 2.4, 3) - 0.5);
    },
    uvk = (G: Geo, y0: number, y1: number, v0: number, v1: number) => {
      const P = G.attributes.position,
        u = new Float32Array(P.count * 2);
      for (let i = 0; i < P.count; i++) {
        u[i * 2] = 0.5 + Math.atan2(P.getX(i), P.getZ(i)) / TAU;
        u[i * 2 + 1] = mix(v0, v1, (P.getY(i) - y0) / (y1 - y0));
      }
      G.setAttribute('uv', new THREE.BufferAttribute(u, 2));
      return G;
    };
  const cep = sdf((x, y, z) => Math.max(tv(x, y, z), -(tv(x, y, z) + 0.09), -(y + 0.06)), [-1, -0.1, -1, 1, 1.32, 1], 92, { lip: 1.6 });
  put(g, uvk(cep, -0.06, 1.24, 0.14, 1), vlna(T, { sh: 0.3, shc: '#c8cede' }));
  // ohrnutý lem s žebry
  const lem = sdf(
    (x, y, z) => {
      const R = Math.hypot(x, z),
        a = Math.atan2(x, z);
      return Math.hypot(Math.max(0, Math.abs(y - 0.02) - 0.13), (R - 0.87 - 0.02 * Math.sin(a * 3)) * 1) - 0.075 + 0.016 * Math.cos(a * 40);
    },
    [-1.06, -0.24, -1.06, 1.06, 0.28, 1.06],
    92,
    { lip: 1.6 }
  );
  put(g, uvk(lem, -0.2, 0.24, 0.0, 0.15), vlna(T, { sh: 0.3, shc: '#c8cede' }));
  put(g, sph(1, 30), M({ c: '#0b0a0b', r: 1 }), [0, 0.16, 0], [0, 0, 0], [0.76, 0.3, 0.76]);
  // bambule z přízí
  const r = rng(11),
    B: Geo[][] = [[], [], []];
  for (let i = 0; i < 520; i++) {
    const z = r.f(-1, 1),
      a = r.f(0, TAU),
      q = Math.sqrt(1 - z * z),
      n: P3 = [Math.cos(a) * q, z, Math.sin(a) * q],
      R = 0.29 * r.f(0.88, 1.1),
      h: P3 = [r.f(-0.05, 0.05), r.f(-0.05, 0.05), r.f(-0.05, 0.05)];
    B[i % 7 === 0 ? 1 : i % 3 === 0 ? 2 : 0].push(
      sweep(
        cr(
          [
            [0, 0, 0],
            [n[0] * R * 0.6 + h[0], n[1] * R * 0.6 + h[1], n[2] * R * 0.6 + h[2]],
            [n[0] * R, n[1] * R, n[2] * R]
          ],
          5
        ),
        0.017,
        { rs: 5, cap: 'round', s: q => 0.7 + 0.6 * q }
      )
    );
  }
  [kr, ce, '#d5c8a8'].forEach((c, i) => put(g, merge(B[i]), M({ c, r: 1, b: 14, bs: 60, ba: 0.4, sh: 0.3, d: 0.2 }), [-0.04, 1.33, -0.03]));
  return { g, v: { az: 16, el: 14 } };
};

I.kepka = () => {
  const g = grp(),
    // osmidílná čepice: vršek přepadává přes pásek, dopředu skoro až ke kšiltu
    R = (a: number) => 1.0 + 0.1 * Math.cos(a) + 0.03 * Math.sin(a * 2),
    vr: Fn = (x, y, z) => {
      const a = Math.atan2(x, z),
        k = R(a);
      let d = sd.ell(x / k, y - 0.32 + 0.12 * z, (z - 0.08) / k, 0.98, 0.34, 0.98);
      d = sd.u(d, sd.ell(x, y - 0.22, z - 0.42, 0.74, 0.26, 0.58), 0.14);
      const s = Math.abs((((((a + PI / 8) / (PI / 4)) % 1) + 1) % 1) - 0.5) * 2;
      return (
        d +
        0.022 * Math.exp(-(((1 - s) / 0.09) ** 2)) * ss(0.12, 0.4, Math.hypot(x, z)) +
        0.05 * (fb(x * 2.6, y * 2.6, z * 2.6, 3) - 0.5) +
        0.03 * (rd(x * 3, y * 6, z * 3) - 0.5) * ss(0.35, 0.1, y)
      );
    };
  const T = cnv(1024, 1024, (c, w, h) => {
    // tvíd: rybí kost a kostka
    c.fillStyle = '#8a7a60';
    c.fillRect(0, 0, w, h);
    const q = 32;
    c.lineWidth = 7;
    for (let j = 0; j < h / 10; j++)
      for (let i = 0; i < w / q; i++) {
        c.strokeStyle = (j + i) % 2 ? '#a4967a' : '#5f5341';
        c.beginPath();
        c.moveTo(i * q, j * 10 + (i % 2 ? 0 : 16));
        c.lineTo(i * q + q, j * 10 + (i % 2 ? 16 : 0));
        c.stroke();
      }
    c.globalAlpha = 0.5;
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#3f3a30' : '#6d3a28';
      c.fillRect(i * 128 + 58, 0, 9, h);
      c.fillRect(0, i * 128 + 58, w, 9);
    }
  });
  const lat = (G: Geo, k = 0.42) => {
      const P = G.attributes.position,
        u = new Float32Array(P.count * 2);
      for (let i = 0; i < P.count; i++) {
        u[i * 2] = P.getX(i) * k + 0.5;
        u[i * 2 + 1] = P.getZ(i) * k + P.getY(i) * k * 0.7 + 0.5;
      }
      G.setAttribute('uv', new THREE.BufferAttribute(u, 2));
      return G;
    },
    tk = M({ c: '#fff', tex: T, tm: 1, r: 1, va: 0.25, b: 8, bs: 60, ba: 0.25, sh: 0.25, shc: '#e0d2b4', d: 0.35 });
  put(g, lat(sdf((x, y, z) => Math.max(vr(x, y, z), -(y - 0.02)), [-1.2, 0, -1.2, 1.2, 0.86, 1.2], 108, { lip: 1.7 })), tk);
  // pásek
  put(
    g,
    lat(
      surf(
        (u, v) => {
          const t = u * TAU,
            k = 0.8 + 0.02 * Math.sin(v * PI);
          return [Math.sin(t) * k, mix(-0.16, 0.14, v), 0.06 + Math.cos(t) * k * 1.04];
        },
        96,
        8,
        { cu: true, cr: 60 }
      )
    ),
    tk
  );
  // kšilt
  const ks: Fn = (x, y, z) => {
    const e = Math.hypot(x / 0.72, (z - 0.72) / 0.72) - 1,
      yy = y - 0.03 + 0.2 * Math.pow(Math.max(0, z - 0.72), 1.3) + 0.3 * x * x;
    return Math.max(e * 0.62, Math.abs(yy) - 0.03, 0.72 - z - 0.06 + 0.35 * x * x) - 0.022;
  };
  put(g, lat(sdf(ks, [-0.84, -0.7, 0.4, 0.84, 0.22, 1.56], 84, { lip: 1.8 })), mod(tk, { c: '#d8d0c0' }));
  put(
    g,
    stehy(
      Array.from({ length: 15 }, (_, i) => {
        const a = mix(-1.2, 1.2, i / 14),
          x = Math.sin(a) * 0.62,
          z = 0.72 + Math.cos(a) * 0.61;
        return hitS(ks, [x, 1, z], [0, -1, 0], 0.003);
      }),
      44,
      0.007
    ),
    M({ c: '#4a3f2e', r: 1 })
  );
  put(g, sph(0.085, 24), tk, [0, 0.69, -0.02], [0, 0, 0], [1, 0.55, 1]);
  put(g, sph(1, 24), M({ c: '#120f0c', r: 1 }), [0, -0.06, 0.04], [0, 0, 0], [0.76, 0.14, 0.78]);
  return { g, v: { az: 28, el: 20 } };
};

I.satek = () => {
  const g = grp(),
    K: P3 = [0.02, -0.66, 0.6],
    // šátek na neviditelné hlavě: přes čelo, pod bradou uzel, vzadu cíp
    hl: Fn = (x, y, z) => {
      let d = sd.ell(x, y - 0.24, z + 0.04, 0.76, 0.84, 0.82);
      d = sd.u(d, sd.cap(x, y, z, [0, -0.2, 0.06], [0, -0.56, 0.3], 0.56, 0.36), 0.22);
      d = sd.u(d, sd.cap(x, y, z, [0, -0.36, -0.2], [0, -0.86, -0.32], 0.58, 0.6), 0.22);
      // záhyby se sbíhají k uzlu
      const a = Math.atan2(x, y - K[1]),
        r = Math.hypot(x - K[0], y - K[1], z - K[2]);
      return (
        d +
        0.026 * Math.sin(a * 21 + 3 * n3(x * 2, y * 2, z * 2)) * ss(1.25, 0.25, r) +
        0.03 * (fb(x * 2.4, y * 2.4, z * 2.4, 3) - 0.5) +
        0.035 * Math.sin(Math.atan2(x, z) * 9) * ss(-0.35, -0.8, y)
      );
    },
    obl = (x: number, y: number) => Math.hypot(x / 0.5, (y - 0.1) / 0.66) - 1,
    f: Fn = (x, y, z) => {
      const d = hl(x, y, z);
      let s = Math.max(
        d,
        -(d + 0.07),
        z > 0 ? -obl(x, y) * 0.46 : -1,
        -(y + 1.02 + 0.32 * ss(0.1, -0.5, z) * (0.5 - Math.abs(x)) - 0.5 * ss(-0.1, 0.35, z))
      );
      // lem kolem obličeje
      if (z > 0) s = sd.u(s, Math.hypot(obl(x, y) * 0.46, d + 0.03) - 0.034, 0.02);
      return s;
    };
  const kvet = (c: CanvasRenderingContext2D, x: number, y: number, r: number, ba: string[], seed: number) => {
    const q = rng(seed);
    c.save();
    c.translate(x, y);
    // listy
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate((i / 5) * TAU + q.f(0, 0.6));
      c.fillStyle = i % 2 ? '#4f7a4a' : '#7d9a55';
      c.beginPath();
      c.ellipse(r * 1.12, 0, r * 0.46, r * 0.2, 0.2, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(20,40,20,.55)';
      c.lineWidth = r * 0.05;
      c.beginPath();
      c.moveTo(r * 0.8, 0);
      c.lineTo(r * 1.5, r * 0.04);
      c.stroke();
      c.restore();
    }
    // růže: plátky od kraje ke středu
    for (let k = 0; k < 4; k++) {
      const n = 7 - k,
        R = r * (1 - k * 0.24);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU + k * 0.5 + q.f(-0.1, 0.1);
        c.fillStyle = ba[(k + (i % 2)) % ba.length];
        c.beginPath();
        c.arc(Math.cos(t) * R * 0.55, Math.sin(t) * R * 0.55, R * 0.46, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(60,8,12,.4)';
        c.lineWidth = r * 0.035;
        c.stroke();
      }
    }
    c.fillStyle = '#e7c05a';
    c.beginPath();
    c.arc(0, 0, r * 0.13, 0, TAU);
    c.fill();
    c.restore();
  };
  const T = cnv(2048, 1024, (c, w, h) => {
      c.fillStyle = '#1f3552';
      c.fillRect(0, 0, w, h);
      const q = rng(4),
        CE = ['#8f1f2a', '#c5363c', '#e2716a', '#f0a79a'],
        RU = ['#b4577a', '#e08aa2', '#f3bcc4', '#f8dcd8'],
        KR = ['#c9a35c', '#ead09a', '#f6ead0', '#fff7e6'];
      for (let i = 0; i < 260; i++) {
        c.fillStyle = q.ch(0.5) ? '#d9c48a' : '#7fa0b8';
        c.beginPath();
        c.arc(q.f(0, w), q.f(0, h), q.f(3, 6), 0, TAU);
        c.fill();
      }
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 12; i++) {
          const x = (i + (j % 2) * 0.5) * (w / 12),
            y = (j + 0.5) * (h / 5),
            n = (i * 5 + j * 3) % 6,
            vel = n < 2 ? 86 : n < 4 ? 66 : 48;
          kvet(c, x, y, vel, n % 3 === 0 ? CE : n % 3 === 1 ? RU : KR, i * 31 + j * 7);
          if (x < 90) kvet(c, x + w, y, vel, n % 3 === 0 ? CE : n % 3 === 1 ? RU : KR, i * 31 + j * 7);
        }
    }),
    uvs = (G: Geo) => {
      const P = G.attributes.position,
        u = new Float32Array(P.count * 2);
      for (let i = 0; i < P.count; i++) {
        u[i * 2] = 0.5 + Math.atan2(P.getX(i), P.getZ(i) + 0.1) / TAU;
        u[i * 2 + 1] = (P.getY(i) + 1.2) / 2.5;
      }
      G.setAttribute('uv', new THREE.BufferAttribute(u, 2));
      return G;
    },
    la = M({ c: '#fff', tex: T, tm: 1, r: 0.8, va: 0.2, b: 3, bs: 80, ba: 0.14, sh: 0.3, shc: '#d8c8c0', d: 0.3 });
  put(g, uvs(sdf(f, [-0.96, -1.4, -1.1, 0.96, 1.16, 1.0], 112, { lip: 1.8 })), la);
  put(g, sph(1, 30), M({ c: '#0b090a', r: 1 }), [0, 0.1, -0.08], [0, 0, 0], [0.6, 0.72, 0.62]);
  // uzel a dva cípy
  const uz: Fn = (x, y, z) => {
    let d = sd.ell(x - K[0], y - K[1], z - K[2], 0.17, 0.13, 0.13);
    for (const [s, l, q] of [
      [-1, 0.52, 0.34],
      [1, 0.46, 0.4]
    ]) {
      const t = cl((K[1] - y) / l),
        cx = K[0] + s * (0.05 + q * t),
        w = mix(0.05, 0.2, Math.pow(t, 0.7));
      d = sd.u(
        d,
        Math.max(
          Math.abs(x - cx) - w * (1 - 0.0 * t),
          Math.abs(z - K[2] - 0.05 * Math.sin(t * PI) - 0.03 * Math.sin((x - cx) * 26)) - 0.026,
          y - K[1],
          K[1] - l - y + 0.5 * Math.abs(x - cx - s * 0.08)
        ) *
          0.75 -
          0.012,
        0.05
      );
    }
    return d + 0.02 * (rd(x * 5, y * 5, z * 5) - 0.5);
  };
  put(g, uvs(sdf(uz, [-0.6, -1.32, 0.36, 0.66, -0.46, 0.86], 84, { lip: 2 })), mod(la, { c: '#f4ece8' }));
  return { g, v: { az: 20, el: 6 } };
};

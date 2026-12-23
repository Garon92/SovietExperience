// Jídlo a pití.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, steel, iron, alu, paint as pmet, wood, cloth, glass, liquid, label, paper } from './mats';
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
  type Geo
} from './kit';

/** Hrouda: koule rozvlněná šumem. */
export const blob = (r: number, seed: number, amp = 0.2, fr = 1.6, seg = 30, sc: P3 = [1, 1, 1]) =>
  warp(
    new THREE.SphereGeometry(r, seg, (seg * 0.7) | 0),
    (x, y, z) => {
      const l = Math.hypot(x, y, z) || 1,
        k = 1 + amp * 2 * (fb((x / r) * fr + seed * 7.3, (y / r) * fr + seed, (z / r) * fr, 3) - 0.5);
      return [x * k * sc[0], y * k * sc[1], z * k * sc[2]];
    },
    80
  );
/** Plechovka s víčkem do prolisů. */
export function can(R: number, H: number, dent: (a: number, y: number) => number, seg = 140, prol = true) {
  const b: number[][] = [
    [0, 0.05],
    [R - 0.05, 0.05],
    [R - 0.03, 0, 0.015],
    [R + 0.03, 0, 0.02],
    [R + 0.03, 0.075, 0.02],
    [R, 0.09]
  ];
  for (let i = 1; i < 24; i++) b.push([R, 0.09 + ((H - 0.18) * i) / 24]);
  b.push([R, H - 0.09], [R + 0.03, H - 0.075, 0.02], [R + 0.035, H, 0.022], [R - 0.025, H, 0.018], [R - 0.04, H - 0.07, 0.018]);
  if (prol)
    b.push(
      [R * 0.87, H - 0.075, 0.02],
      [R * 0.84, H - 0.045, 0.02],
      [R * 0.78, H - 0.045, 0.02],
      [R * 0.74, H - 0.072, 0.02],
      [R * 0.5, H - 0.07],
      [0, H - 0.066]
    );
  else b.push([R * 0.5, H - 0.07], [0, H - 0.068]);
  return warp(lathe(b, { seg }), (x, y, z) => {
    const k = 1 - dent(Math.atan2(x, z), y) / Math.max(0.3, Math.hypot(x, z));
    return [x * k, y, z * k];
  });
}
const dents = (L: [number, number, number, number, number][]) => (a: number, y: number) => {
  let s = 0;
  for (const [b, c, d, e, f] of L) {
    const u = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / e,
      v = (y - c) / f;
    s += d * Math.exp(-(u * u + v * v) * 1.4);
  }
  return s;
};

I.sguscenka = () => {
  const g = grp(),
    R = 0.78,
    H = 1.5,
    dn = dents([
      [1.0, 0.95, 0.07, 0.35, 0.25],
      [-1.2, 0.4, 0.05, 0.3, 0.2]
    ]);
  put(g, can(R, H, dn), mod(tin, { ru: 0.22 }));
  const L = cnv(1500, 900, (c, w, h) => {
    c.fillStyle = '#e6e3d4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d4b8f';
    c.fillRect(0, 0, w, 70);
    c.fillRect(0, h - 70, w, 70);
    for (const [y, d] of [
      [70, 1],
      [h - 70, -1]
    ] as const) {
      c.beginPath();
      c.moveTo(0, y);
      for (let i = 0; i <= 30; i++) {
        const x = (i * w) / 30;
        c.quadraticCurveTo(x + w / 60, y + d * 78, x + w / 30, y);
      }
      c.lineTo(w, y - d * 60);
      c.lineTo(0, y - d * 60);
      c.fill();
    } // vlnky
    c.fillStyle = '#5f8fc9';
    for (let i = 0; i < 30; i++)
      for (const y of [150, h - 150]) {
        c.beginPath();
        c.arc(((i + 1) * w) / 30, y, 9, 0, TAU);
        c.fill();
      }
    c.fillStyle = '#1d4b8f';
    c.beginPath();
    c.moveTo(0, h * 0.37);
    c.quadraticCurveTo(w / 2, h * 0.29, w, h * 0.37);
    c.lineTo(w, h * 0.64);
    c.quadraticCurveTo(w / 2, h * 0.72, 0, h * 0.64);
    c.fill();
    c.strokeStyle = '#e6e3d4';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, h * 0.4);
    c.quadraticCurveTo(w / 2, h * 0.32, w, h * 0.4);
    c.moveTo(0, h * 0.61);
    c.quadraticCurveTo(w / 2, h * 0.69, w, h * 0.61);
    c.stroke();
    txt(c, 'СГУЩЁНКА', w / 2, h * 0.505, 215, '#f2efe2', { f: F.r, max: 830 });
    txt(c, 'МОЛОКО ЦЕЛЬНОЕ', w / 2, h * 0.235, 74, '#1d4b8f', { f: F.o, w: 700, sp: 6 });
    txt(c, 'с сахаром', w / 2, h * 0.765, 88, '#1d4b8f', { f: F.s, i: true, b: true });
    age(c, w, h, 21, { st: 5, scr: 46, fade: 0.3, edge: 0.3, holes: 7, col: '#8a7a55' });
  });
  const A = 184 * D2R;
  put(
    g,
    surf(
      (u, v) => {
        const a = (u - 0.5) * A,
          y = 0.1 + v * (H - 0.2),
          r = R + 0.006 - dn(a, y);
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      90,
      30
    ),
    mod(tin, { tex: L, tm: 0, ru: 0.2, r: 0.36 })
  );
  // prorazené dírky a stružka
  const milk = M({ c: '#efe0b8', r: 0.16, coat: 0.8, coatR: 0.06, va: 0.12, d: 0.12 });
  for (const [x, z] of [
    [0.28, 0.34],
    [-0.36, -0.3]
  ] as const) {
    put(
      g,
      lathe(
        [
          [0.075, 0.006],
          [0.05, -0.004],
          [0.045, -0.05]
        ],
        { seg: 9, cr: 10 }
      ),
      mod(iron, { c: '#777' }),
      [x, H - 0.062, z]
    );
    put(g, cyl(0.05, 0.01, 0), M({ c: '#120d08', r: 0.9 }), [x, H - 0.066, z]);
  }
  put(
    g,
    sdf(
      (x, y, z) => {
        let d = sd.ell(x - 0.27, y - H + 0.062, z - 0.37, 0.17, 0.026, 0.13);
        d = sd.u(d, sd.cap(x, y, z, [0.3, H - 0.05, 0.48], [0.345, H + 0.008, 0.66], 0.05), 0.06);
        d = sd.u(d, sd.cap(x, y, z, [0.345, H + 0.012, 0.66], [0.365, H - 0.03, 0.765], 0.05), 0.04);
        d = sd.u(d, sd.cap(x, y, z, [0.365, H - 0.03, 0.765], [0.37, H - 0.5, 0.74], 0.042, 0.036), 0.04);
        return sd.u(d, sd.ell(x - 0.37, y - H + 0.54, z - 0.745, 0.062, 0.09, 0.05), 0.05);
      },
      [0.05, H - 0.68, 0.2, 0.6, H + 0.08, 0.9],
      90
    ),
    milk
  );
  return { g, v: { az: 10, el: 27 } };
};

I.chleb = () => {
  const g = grp(),
    LX = 0.98,
    prof = (y: number, z: number) => {
      const w = 0.5 + 0.05 * ss(0, 0.5, y) - 0.02 * ss(0.6, 0.9, y);
      const top = 0.86 - 0.3 * Math.pow(Math.abs(z) / 0.56, 2.6);
      return sd.i(sd.i(Math.abs(z) - w, y - top, 0.3), -y, 0.16);
    };
  const loaf = (x: number, y: number, z: number) => {
    let d = sd.i(prof(y, z), Math.abs(x) - LX, 0.3) + 0.05 * (fb(x * 3, y * 3, z * 3, 3) - 0.5);
    const cr_ = Math.abs(z - 0.05 - 0.07 * Math.sin(x * 3.1) - 0.06 * (n3(x * 5, 1, 1) - 0.5));
    d += 0.05 * Math.exp(-cr_ * cr_ * 900) * ss(0.55, 0.75, y);
    for (const q of [-0.5, 0.02, 0.46]) {
      const e = Math.abs(x - q - z * 0.35);
      d += 0.03 * Math.exp(-e * e * 1500) * ss(0.62, 0.8, y);
    }
    return d;
  };
  const crust = (d: number, x: number, y: number, z: number): P3 => {
    const n = fb(x * 4, y * 4, z * 4, 4),
      t = ss(0.52, 0.84, y),
      fl = ss(0.48, 0.74, fb(x * 15 + 3, y * 15, z * 15, 3)) * ss(0.42, 0.6, fb(x * 3, 2, z * 3, 2)) * ss(0.66, 0.86, y);
    return mixc(mixc(mixc('#94602f', '#7a4a24', ss(0.3, 0.7, n)), mixc('#5a2f16', '#3a1d0e', ss(0.35, 0.7, n)), t * 0.85), '#dccba6', fl * 0.55);
  };
  const crumb = (x: number, y: number, z: number): P3 => {
    const p =
      ss(0.62, 0.76, n3(x * 34, y * 34, z * 34)) * 0.5 +
      0.3 * ss(0.55, 0.75, n3(x * 60, y * 60, z * 60)) +
      0.4 * ss(0.72, 0.82, n3(x * 15, y * 15, z * 15));
    return mixc(mixc('#c4a271', '#a9855a', fb(x * 5, y * 5, z * 5, 3)), '#76552f', cl(p * 0.7));
  };
  const cut = 0.34,
    col = (x: number, y: number, z: number, nx: number): P3 => {
      const d = loaf(x, y, z);
      return nx > 0.6 && d < -0.035 ? crumb(x, y, z) : crust(d, x, y, z);
    };
  const mt = M({ c: '#ffffff', r: 0.78, va: 0.2, b: 1, bs: 22, ba: 0.2, b2: 1, bs2: 60, ba2: 0.2, d: 0.3 });
  put(
    g,
    sdf(
      (x, y, z) => {
        const c = x - cut - 0.012 * Math.sin(y * 9 + z * 4);
        return (
          sd.i(loaf(x, y, z), c, 0.015) +
          (c > -0.05 ? 0.006 * ss(0.62, 0.76, n3(x * 34, y * 34, z * 34)) + 0.01 * ss(0.72, 0.82, n3(x * 15, y * 15, z * 15)) : 0)
        );
      },
      [-1.12, -0.06, -0.7, 0.5, 1.0, 0.7],
      150,
      { col }
    ),
    mt,
    [-0.12, 0.02, -0.1],
    [0, -0.52, 0]
  );
  const slice = (x0: number, th: number) =>
    sdf(
      (x, y, z) => {
        const c = Math.abs(x - x0) - th / 2;
        return (
          sd.i(loaf(x, y, z), c, 0.02) +
          (0.006 * ss(0.62, 0.76, n3(x * 34, y * 34, z * 34)) + 0.01 * ss(0.72, 0.82, n3(x * 15, y * 15, z * 15))) * (c > -0.05 ? 1 : 0)
        );
      },
      [x0 - th, -0.06, -0.7, x0 + th, 1.0, 0.7],
      [18, 110, 130],
      {
        col: (x, y, z, nx) => {
          const d = loaf(x, y, z);
          return Math.abs(nx) > 0.6 && d < -0.035 ? crumb(x, y, z) : crust(d, x, y, z);
        }
      }
    );
  const s1 = sub(g, [0.62, 0.02, 0.28], [0, -0.6, 0]);
  const t1 = sub(s1, [0, 0, 0], [0, 0, -0.42]);
  put(t1, move(slice(0.42, 0.15), [-0.42, 0, 0]), mt);
  const s2 = sub(g, [0.4, 0.1, 0.84], [0, 0.5, 0]);
  const t2 = sub(s2, [0, 0, 0], [0, 0, PI / 2]);
  put(t2, move(slice(0.6, 0.15), [-0.6, -0.42, 0]), mt);
  const r = rng(4);
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU,
      q = r.f(0.5, 1.15);
    put(g, blob(r.f(0.012, 0.035), i, 0.5, 2, 8), M({ c: '#8a6038', r: 0.9 }), [Math.cos(a) * q * 0.9 + 0.1, 0.015, Math.sin(a) * 0.35 + 0.75]);
  }
  return { g, v: { az: 14, el: 33 } };
};

I.sproty = () => {
  const g = grp(),
    a = 1.18,
    b = 0.74,
    H = 0.36,
    el = (r: number, y: number, t: number): P3 => {
      const c = Math.cos(t),
        s = Math.sin(t),
        k = Math.pow(Math.pow(Math.abs(c), 2.5) + Math.pow(Math.abs(s), 2.5), -1 / 2.5);
      return [c * k * (a + r), y, s * k * (b + r)];
    };
  const pr = fil([
    [-0.4, 0.02],
    [-0.05, 0.02],
    [-0.02, 0, 0.015],
    [0.03, 0, 0.02],
    [0.03, 0.05, 0.02],
    [0, 0.06],
    [0, H - 0.06],
    [0.03, H - 0.05, 0.02],
    [0.035, H, 0.02],
    [-0.015, H, 0.015],
    [-0.025, H - 0.07],
    [-0.025, 0.06],
    [-0.4, 0.06]
  ]);
  put(
    g,
    surf(
      (u, v) => {
        const q = v * (pr.length - 1),
          i = Math.min(pr.length - 2, q | 0),
          f = q - i;
        return el(mix(pr[i][0], pr[i + 1][0], f), mix(pr[i][1], pr[i + 1][1], f), -u * TAU);
      },
      120,
      pr.length - 1,
      { cu: true, cr: 35 }
    ),
    mod(tin, { ru: 0.2, c: '#b9b3a0' })
  );
  put(
    g,
    surf(
      (u, v) => {
        const p = el(0, 0, u * TAU);
        return [p[0] * v, 0.05, p[2] * v];
      },
      60,
      2,
      {}
    ),
    mod(tin, { c: '#a99a70' })
  );
  // olej a rybky
  put(
    g,
    surf(
      (u, v) => {
        const p = el(-0.03, 0, -u * TAU);
        return [p[0] * v, 0.2 + 0.004 * Math.sin(p[0] * 9) * v, p[2] * v];
      },
      80,
      6
    ),
    M({ c: '#8a5410', r: 0.08, coat: 1, coatR: 0.04, va: 0.3, d: 0 })
  );
  const fish = (i: number, L: number) => {
    const ring: P2[] = Array.from({ length: 16 }, (_, k) => [Math.cos((k / 16) * TAU) * 0.085, Math.sin((k / 16) * TAU) * 0.115]);
    return sweep(
      cr(
        [
          [-L, 0, 0],
          [-L * 0.3, 0.012, 0.02 * Math.sin(i)],
          [L * 0.4, 0.012, -0.02 * Math.cos(i * 2)],
          [L, -0.01, 0]
        ],
        40
      ),
      ring,
      {
        up: [0, 1, 0],
        s: t => {
          const q = Math.pow(Math.sin(cl(t * 1.02 + 0.012) ** 0.72 * PI), 0.62) * (t > 0.9 ? 0.8 : 1);
          return [q * 0.98 + 0.02, q + 0.02];
        },
        col: (t, an) => {
          const up = Math.sin(an * TAU + PI / 2 - PI / 2),
            n = n3(t * 40, an * 12, i);
          return mixc(
            mixc('#d8a44e', '#8b5a1e', cl(0.35 + n * 0.5 - up * 0.1)),
            '#2c1b0d',
            ss(0.45, 0.95, Math.abs(Math.cos((an - 0.25) * TAU)) * (an < 0.5 ? 1 : 0)) * 0.8 + (t > 0.86 ? 0.35 : 0)
          );
        }
      }
    );
  };
  const fm = M({ c: '#ffffff', r: 0.22, coat: 0.9, coatR: 0.07, va: 0.2, b: 6, bs: 24, ba: 0.07, d: 0 });
  for (let i = 0; i < 6; i++) {
    const z = -0.48 + i * 0.195,
      L = 1.0 * Math.sqrt(1 - Math.pow(Math.abs(z) / 0.82, 2.4));
    put(g, fish(i, L), fm, [i % 2 ? 0.02 : -0.03, 0.225, z], [i % 2 ? 0.1 : -0.05, i % 2 ? PI : 0, 0]);
  }
  // víčko stočené dozadu
  const zw = (x: number) => {
      const q = cl(Math.abs(x) / a, 0, 0.9999);
      return b * Math.pow(1 - Math.pow(q, 2.5), 1 / 2.5);
    },
    x0 = -0.26,
    R0 = 0.17;
  put(
    g,
    surf(
      (u, v) => {
        const x = -a * 0.995 + u * 1.92,
          w = Math.max(0.02, zw(x) - 0.005) * (v * 2 - 1);
        if (x < x0) return [x, H + 0.004 + 0.012 * Math.sin((x + a) * 3), -w];
        const s = x - x0,
          R = R0 - s * 0.018,
          t = s / R0;
        return [x0 + Math.sin(t) * R, H + R0 + 0.004 - Math.cos(t) * R, -w];
      },
      110,
      16,
      { th: 0.012 }
    ),
    mod(tin, { c: '#c2b283', ru: 0.14, sc: 0.8, r: 0.24 })
  );
  const L = cnv(1800, 260, (c, w, h) => {
    c.fillStyle = '#16202c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c89a3a';
    c.fillRect(0, 0, w, 22);
    c.fillRect(0, h - 22, w, 22);
    txt(c, 'ШПРОТЫ', w * 0.5, h * 0.5, 170, '#e3bd62', { f: F.r, max: 700 });
    txt(c, 'В МАСЛЕ', w * 0.83, h * 0.52, 84, '#d8d2bd', { f: F.o, w: 600 });
    txt(c, 'БАЛТИКА', w * 0.17, h * 0.52, 84, '#d8d2bd', { f: F.o, w: 600 });
    age(c, w, h, 31, { st: 3, scr: 60, fade: 0.25, edge: 0.2 });
  });
  put(
    g,
    surf((u, v) => el(0.004, 0.07 + v * (H - 0.14), PI * 0.5 + (0.5 - u) * PI * 0.98), 90, 2, {}),
    mod(tin, { tex: L, tm: 0, r: 0.3 }),
    [0, 0, 0]
  );
  return { g, v: { az: 16, el: 40 } };
};

I.okurky = () => {
  const g = grp(),
    r = rng(8);
  const pf = [
    [0, 0.03],
    [0.4, 0.03, 0.04],
    [0.55, 0, 0.06],
    [0.66, 0.08, 0.08],
    [0.66, 1.32, 0.3],
    [0.44, 1.62, 0.12],
    [0.42, 1.72]
  ];
  put(g, lathe(pf, { seg: 100, cr: 60 }), glass('#dcebdc', { r: 0.03 }));
  const inn = [
    [0, 0.07],
    [0.56, 0.07, 0.06],
    [0.62, 0.13, 0.05],
    [0.62, 1.3, 0.28],
    [0.4, 1.56, 0.1],
    [0.395, 1.6],
    [0, 1.6]
  ];
  put(g, lathe(inn, { seg: 90, cr: 60 }), liquid([0.42, 0.26, 1.0], { c: '#f6f1d8' }));
  const cuc = (L: number, R: number, s: number, c1: string, c2: string) => {
    const k = sweep(
      cr(
        [
          [0, -L / 2, 0],
          [0.03 * Math.sin(s), 0, 0.03],
          [0, L / 2, 0]
        ],
        26
      ),
      R,
      {
        rs: 22,
        cap: 'round',
        s: t => 0.84 + 0.28 * Math.sin(t * PI),
        col: (t, a) =>
          mixc(mixc(c1, c2, ss(0.3, 0.8, Math.abs(t - 0.5) * 1.7 + 0.25 * Math.sin(a * TAU * 5))), '#d6d08a', 0.16 * n3(a * 40, t * 30, s))
      }
    );
    return warp(
      k,
      (x, y, z) => {
        const q = 1 + 0.1 * Math.pow(n3(x * 26 + s, y * 26, z * 26), 5) * 2.4;
        return [x * q, y, z * q];
      },
      70
    );
  };
  const cm = M({ c: '#ffffff', r: 0.35, coat: 0.4, coatR: 0.15, va: 0.25, b: 6, bs: 20, ba: 0.12, d: 0.1 }),
    pos: [number, number, number, number, number][] = [
      [0.4, 0.46, 0.2, 0.72, 0.13],
      [0.12, 0.47, 0.43, 0.74, 0.14],
      [-0.22, 0.45, 0.38, 0.7, 0.13],
      [-0.43, 0.46, 0.08, 0.74, 0.135],
      [0.33, 0.46, -0.25, 0.72, 0.13],
      [-0.05, 0.45, -0.05, 0.7, 0.15],
      [-0.3, 0.46, -0.32, 0.7, 0.13],
      [0.36, 1.13, 0.13, 0.58, 0.125],
      [0.05, 1.15, 0.4, 0.6, 0.13],
      [-0.3, 1.13, 0.29, 0.56, 0.125],
      [-0.38, 1.14, -0.1, 0.58, 0.13],
      [0.2, 1.14, -0.3, 0.6, 0.13],
      [0, 1.15, 0, 0.6, 0.13]
    ];
  pos.forEach(([x, y, z, L, R], i) => put(g, cuc(L, R, i, '#5f6126', '#92904a'), cm, [x, y, z], [r.f(-0.14, 0.14), r() * 6, r.f(-0.16, 0.16)]));
  // kopr, česnek, pepř
  const dl = M({ c: '#3f5a1c', r: 0.8 });
  for (let k = 0; k < 5; k++) {
    const a = r.f(-1.4, 1.4),
      R = 0.56,
      y0 = r.f(0.15, 0.8),
      tw: Geo[] = [];
    const P = (t: number, o = 0): P3 => {
      const q = a + t * 0.5 * (k % 2 ? 1 : -1) + o;
      return [Math.sin(q) * R, y0 + t * 0.62, Math.cos(q) * R];
    };
    tw.push(sweep(cr([P(0), P(0.5), P(1)], 12), 0.009, { rs: 5 }));
    for (let i = 3; i < 22; i++) {
      const t = i / 22,
        d = (i % 2 ? 1 : -1) * r.f(0.1, 0.24);
      tw.push(sweep([P(t), P(t + 0.06, d * 0.6), P(t + 0.13, d)], 0.006, { rs: 4 }));
    }
    put(g, merge(tw), dl);
  }
  for (let i = 0; i < 3; i++) {
    const a = [-0.62, 0.55, 1.0][i];
    put(
      g,
      blob(0.085, i, 0.12, 1, 18, [0.8, 1.25, 0.6]),
      M({ c: '#e9e0c4', r: 0.4, coat: 0.3 }),
      [Math.sin(a) * 0.53, [0.82, 0.24, 0.92][i], Math.cos(a) * 0.53],
      [0, a, 0.5]
    );
  }
  for (let i = 0; i < 14; i++) {
    const a = r.f(-1.5, 1.5);
    put(g, sph(0.024, 10), M({ c: '#1d140c', r: 0.7 }), [Math.sin(a) * r.f(0.35, 0.56), 0.1, Math.cos(a) * 0.56]);
  }
  // víčko a ručně psaná cedulka
  put(
    g,
    warp(
      lathe(
        [
          [0.4, 1.66],
          [0.475, 1.655, 0.015],
          [0.485, 1.7, 0.02],
          [0.47, 1.72],
          [0.47, 1.8, 0.03],
          [0.4, 1.82, 0.02],
          [0.36, 1.8, 0.02],
          [0.3, 1.8, 0.02],
          [0.27, 1.825, 0.02],
          [0, 1.82]
        ],
        { seg: 110 }
      ),
      (x, y, z) => {
        const a = Math.atan2(x, z),
          k = y > 1.71 && y < 1.79 ? 1 + 0.008 * Math.sin(a * 40) : 1;
        return [x * k, y, z * k];
      },
      40
    ),
    mod(tin, { c: '#c2a24e', ru: 0.26, d: 0.5 })
  );
  const L = cnv(900, 620, (c, w, h) => {
    c.fillStyle = '#e2d6b4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9db0b8';
    c.lineWidth = 4;
    for (let i = 1; i < 8; i++) {
      c.beginPath();
      c.moveTo(0, (i * h) / 8);
      c.lineTo(w, (i * h) / 8);
      c.stroke();
    }
    txt(c, 'Огурцы', w / 2, h * 0.38, 220, '#2a3f86', { f: F.s, i: true, b: true, max: 780, rot: -0.04 });
    txt(c, '1986 г.', w / 2, h * 0.74, 150, '#2a3f86', { f: F.s, i: true, max: 560, rot: -0.04 });
    age(c, w, h, 17, { st: 5, scr: 5, fade: 0.5, edge: 0.8 });
    tear(c, w, h, 'r', 0.05, 2);
    tear(c, w, h, 'b', 0.04, 5);
  });
  put(
    g,
    surf(
      (u, v) => {
        const a = (u - 0.5) * 0.98 + 0.1,
          q = 0.668 + 0.02 * ss(0.8, 1, u) * ss(0.4, 0, v);
        return [Math.sin(a) * q, 0.55 + v * 0.46, Math.cos(a) * q];
      },
      24,
      10
    ),
    label(L)
  );
  return { g, v: { az: 4, el: 17, ground: '#c0b496', q: 1.8 } as any };
};

I.pohanka = () => {
  const g = grp(),
    W = 1.16,
    H = 1.5,
    D = 0.66,
    kr = '#b08a58';
  const L = cnv(1000, 1300, (c, w, h) => {
    c.fillStyle = kr;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7c2f1c';
    c.fillRect(0, h * 0.43, w, h * 0.22);
    txt(c, 'ГРЕЧКА', w / 2, h * 0.543, 236, '#ecdcb0', { f: F.r, max: 860 });
    txt(c, 'КРУПА ЯДРИЦА', w / 2, h * 0.725, 96, '#4b2612', { f: F.o, w: 700, max: 780, sp: 4 });
    txt(c, '1 сорт · 900 г', w / 2, h * 0.81, 86, '#4b2612', { f: F.n, b: true });
    c.save();
    c.translate(w / 2, h * 0.24);
    c.fillStyle = '#4b2612';
    c.strokeStyle = '#4b2612';
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(0, 190);
    c.quadraticCurveTo(-14, 40, 6, -170);
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const y = 120 - i * 34,
        s = i % 2 ? 1 : -1;
      c.save();
      c.translate(s * 8, y);
      c.rotate(s * 0.8);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(34, -62, 0, -104);
      c.quadraticCurveTo(-34, -62, 0, 0);
      c.fill();
      c.restore();
    }
    c.restore();
    c.strokeStyle = '#7c2f1c';
    c.lineWidth = 12;
    c.strokeRect(46, 46, w - 92, h - 92);
    age(c, w, h, 41, { st: 8, scr: 0, fade: 0.4, edge: 0.5, fold: 5 });
  });
  const f = (x: number, y: number, z: number): P3 => {
    const t = y / H + 0.5,
      k = 1 + 0.1 * Math.sin(cl(t) * PI) - 0.02,
      top = ss(0.72, 1, t),
      cre = 0.055 * (rd(x * 3.1 + 2, y * 3.1, z * 3.1) - 0.5) + 0.03 * (rd(x * 6.5, y * 6.5 + 3, z * 6.5) - 0.5);
    let X = x * (1 + 0.06 * Math.sin(cl(t) * PI)) + cre * Math.sign(x) * ss(0.3, 0.55, Math.abs(x) / W),
      Z = z * k * (1 + 0.22 * Math.sin(cl(t * 1.2) * PI) * (1 - Math.pow((Math.abs(x) / W) * 2, 2))) + cre * Math.sign(z);
    Z *= 1 - 0.9 * top;
    X *= 1 - 0.04 * top;
    return [X, y + 0.02 * Math.sin(x * 4) * top, Z];
  };
  const pm = paper(kr, { ba: 0.3, bs: 4.5, d: 0.4 });
  put(g, warp(rbox(W, H, D, 0.035, 26), f, 26), pm, [0, H / 2, 0]);
  put(
    g,
    surf(
      (u, v) => {
        const p = f((u - 0.5) * W * 0.985, (v - 0.5) * H * 0.985, D / 2);
        return [p[0], p[1], p[2] + 0.004];
      },
      60,
      70,
      { cr: 26 }
    ),
    mod(pm, { tex: L, tm: 0, c: '#ffffff', w: 0 }),
    [0, H / 2, 0]
  );
  // přehnutý vršek
  put(
    g,
    surf(
      (u, v) => {
        const x = (u - 0.5) * W * 0.96,
          s = v * 0.34,
          w = 0.012 * Math.sin(u * 14 + v * 3);
        return s < 0.05
          ? [x, H + 0.035 * Math.sin((s / 0.05) * 1.57) - 0.01, 0.02 + s * 0.6]
          : [x * (1 + 0.02 * v), H + 0.03 - (s - 0.05) * 0.92, 0.055 + (s - 0.05) * 0.52 + w];
      },
      40,
      14,
      { th: 0.014, cr: 26 }
    ),
    pm
  );
  // vysypané zrní
  const r = rng(6),
    gr = warp(
      new THREE.OctahedronGeometry(0.027, 1),
      (x, y, z) => [x * (1 - ((0.5 * y) / 0.036) * 0.4), y * 1.15, z * (1 - ((0.5 * y) / 0.036) * 0.4)],
      40
    );
  for (let i = 0; i < 420; i++) {
    const a = r() * TAU,
      q = Math.pow(r(), 0.62),
      x = 0.36 + Math.cos(a) * q * 0.6,
      z = 0.6 + Math.sin(a) * q * 0.28,
      hh = Math.max(0, 1 - q) * 0.17;
    put(
      g,
      gr,
      M({ c: r.pick(['#6e4a2c', '#7f5836', '#523520', '#8f6a44']), r: 0.6, va: 0.4 }),
      [x, 0.025 + hh * r(), z],
      [r() * 6, r() * 6, r() * 6],
      r.f(0.8, 1.15)
    );
  }
  return { g, v: { az: 17, el: 20 } };
};

I.caj = () => {
  const g = grp(),
    W = 1.12,
    H = 1.42,
    D = 0.58,
    ye = '#c98f12';
  const L = cnv(1000, 1270, (c, w, h) => {
    c.fillStyle = ye;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1f4d33';
    c.lineWidth = 26;
    c.strokeRect(38, 38, w - 76, h - 76);
    c.strokeStyle = '#8e2418';
    c.lineWidth = 9;
    c.strokeRect(74, 74, w - 148, h - 148);
    for (const [x, y] of [
      [74, 74],
      [w - 74, 74],
      [74, h - 74],
      [w - 74, h - 74]
    ]) {
      c.fillStyle = '#8e2418';
      c.beginPath();
      c.arc(x, y, 40, 0, TAU);
      c.fill();
      star(c, x, y, 24, '#e9c65a', 0.45);
    }
    txt(c, 'ЧАЙ', w / 2, h * 0.7, 400, '#8e2418', { f: F.r, max: 720, st: '#f0d684', sw: 16 });
    txt(c, 'БАЙХОВЫЙ ЧЁРНЫЙ', w / 2, h * 0.885, 74, '#1f4d33', { f: F.o, w: 700, max: 730 });
    c.save();
    c.translate(w / 2, h * 0.33);
    c.fillStyle = '#f0dc9a';
    c.beginPath();
    c.arc(0, 0, 215, 0, TAU);
    c.fill();
    c.strokeStyle = '#1f4d33';
    c.lineWidth = 11;
    c.beginPath();
    c.arc(0, 0, 215, 0, TAU);
    c.stroke(); // sklenice v podstakaníku s párou
    c.fillStyle = '#8a3a12';
    c.beginPath();
    c.moveTo(-72, -70);
    c.lineTo(72, -70);
    c.lineTo(62, 60);
    c.lineTo(-62, 60);
    c.fill();
    c.fillStyle = '#1f4d33';
    c.beginPath();
    c.moveTo(-82, -20);
    c.lineTo(82, -20);
    c.lineTo(70, 112);
    c.lineTo(-70, 112);
    c.fill();
    c.fillRect(-92, 104, 184, 20);
    c.strokeStyle = '#1f4d33';
    c.lineWidth = 21;
    c.beginPath();
    c.arc(92, 42, 44, -1.5, 1.5);
    c.stroke();
    star(c, 0, 46, 40, '#e2b43a', 0.5);
    c.strokeStyle = '#8e2418';
    c.lineWidth = 11;
    for (const x of [-34, 4, 42]) {
      c.beginPath();
      c.moveTo(x, -92);
      c.bezierCurveTo(x - 36, -124, x + 34, -142, x - 4, -186);
      c.stroke();
    }
    c.restore();
    age(c, w, h, 51, { st: 5, scr: 0, fade: 0.28, edge: 0.6, fold: 4 });
  });
  const f = (x: number, y: number, z: number): P3 => {
    const q = 0.02 * (rd(x * 2.7 + 5, y * 2.7, z * 3) - 0.5) + 0.012 * (rd(x * 7, y * 7 + 3, z * 7) - 0.5),
      t = Math.sin((y / H + 0.5) * PI) * (1 - Math.pow((Math.abs(x) / W) * 2, 2));
    return [x * (1 + 0.012 * Math.sin((y / H + 0.5) * PI)) + q, y + q, z + Math.sign(z) * (0.035 * t) + q];
  };
  const pm = paper(ye, { ba: 0.16, bs: 5, d: 0.35, r: 0.62 });
  put(g, warp(rbox(W, H, D, 0.03, 20), f, 30), pm, [0, H / 2, 0]);
  put(
    g,
    surf(
      (u, v) => {
        const p = f((u - 0.5) * W * 0.975, (v - 0.5) * H * 0.975, D / 2);
        return [p[0], p[1], p[2] + 0.004];
      },
      40,
      50,
      { cr: 30 }
    ),
    mod(pm, { tex: L, tm: 0, c: '#fff', w: 0 }),
    [0, H / 2, 0]
  );
  const side = cnv(500, 1270, (c, w, h) => {
    c.fillStyle = ye;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f4d33';
    c.fillRect(30, 60, w - 60, h - 120);
    txt(c, 'ЧАЙ', w / 2, h * 0.28, 210, '#e9c65a', { f: F.r, max: 380 });
    for (let i = 0; i < 6; i++)
      txt(c, ['1 сорт', '50 г', 'цена 38 к.', 'ГОСТ', '1938-73', 'фабрика'][i], w / 2, h * (0.46 + i * 0.078), 66, '#e6d9a4', {
        f: F.n,
        b: true,
        max: 380
      });
    age(c, w, h, 52, { st: 3, scr: 0, fade: 0.3, edge: 0.6, fold: 2 });
  });
  put(
    g,
    surf(
      (u, v) => {
        const p = f(W / 2, (v - 0.5) * H * 0.975, (0.5 - u) * D * 0.95);
        return [p[0] + 0.004, p[1], p[2]];
      },
      20,
      50,
      { cr: 30 }
    ),
    mod(pm, { tex: side, tm: 0, c: '#fff', w: 0 }),
    [0, H / 2, 0]
  );
  // skládaný vršek
  put(
    g,
    surf((u, v) => [(u - 0.5) * W * 0.97, 0.012 + 0.02 * v + 0.008 * Math.sin(u * 9), (0.5 - v) * D * 0.62 + 0.1], 24, 8, { th: 0.012 }),
    pm,
    [0, H, 0]
  );
  for (const s of [-1, 1])
    put(g, ext(shp('M 0 0 L .27 .25 L 0 .5 Z'), 0.014, 0.004), pm, [((s * W) / 2) * 0.98, H + 0.012, 0.25], [-PI / 2, 0, 0], [-s, 1, 1]);
  put(g, rbox(0.3, 0.012, 0.2, 0.004), M({ c: '#d8cba4', r: 0.8, d: 0.3 }), [0.02, H + 0.042, 0.02], [0.05, 0.1, 0]);
  const r = rng(3);
  for (let i = 0; i < 260; i++) {
    const a = r() * TAU,
      q = Math.pow(r(), 0.6);
    put(
      g,
      sweep(
        cr(
          [
            [0, 0, 0],
            [0.02, 0.01, 0.006],
            [0.04, 0, 0.008]
          ],
          4
        ),
        0.0085,
        { rs: 5 }
      ),
      M({ c: r.pick(['#1c120a', '#2b1a0d', '#3b2412', '#4a3018']), r: 0.7 }),
      [0.34 + Math.cos(a) * q * 0.42, 0.012 + (1 - q) * 0.07 * r() * 1.6, 0.5 + Math.sin(a) * q * 0.17],
      [r.f(-0.5, 0.5), r() * 6, r.f(-0.4, 0.4)]
    );
  }
  return { g, v: { az: 24, el: 21 } };
};

I.cukr = () => {
  const g = grp(),
    W = 1.7,
    H = 0.62,
    D = 0.96,
    t = 0.02,
    bl = '#1f4f94';
  const L = cnv(1500, 460, (c, w, h) => {
    c.fillStyle = '#e4dfcd';
    c.fillRect(0, 0, w, h);
    c.fillStyle = bl;
    c.fillRect(0, 0, w, h * 0.16);
    c.fillRect(0, h * 0.84, w, h * 0.16);
    c.beginPath();
    c.moveTo(0, h * 0.16);
    for (let i = 0; i < 15; i++) {
      c.lineTo(((i + 0.5) * w) / 15, h * 0.27);
      c.lineTo(((i + 1) * w) / 15, h * 0.16);
    }
    c.fill();
    c.beginPath();
    c.moveTo(0, h * 0.84);
    for (let i = 0; i < 15; i++) {
      c.lineTo(((i + 0.5) * w) / 15, h * 0.73);
      c.lineTo(((i + 1) * w) / 15, h * 0.84);
    }
    c.fill();
    txt(c, 'САХАР', w * 0.43, h * 0.5, 230, bl, { f: F.r, max: 760 });
    txt(c, 'РАФИНАД', w * 0.82, h * 0.41, 84, '#a82c20', { f: F.o, w: 700, max: 360 });
    txt(c, 'быстрорастворимый', w * 0.82, h * 0.59, 50, bl, { f: F.n, b: true, max: 380 });
    age(c, w, h, 61, { st: 5, scr: 4, fade: 0.4, edge: 0.5, fold: 2 });
  });
  const cb = paper('#cfc7ae', { r: 0.8, ba: 0.06, d: 0.45, w: 0.5 }),
    pr = mod(cb, { tex: L, tm: 0, c: '#fff', w: 0 }),
    sd2 = cnv(900, 460, (c, w, h) => {
      c.fillStyle = bl;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#e4dfcd';
      c.lineWidth = 12;
      c.strokeRect(36, 36, w - 72, h - 72);
      txt(c, 'САХАР', w / 2, h * 0.42, 170, '#e4dfcd', { f: F.r, max: 700 });
      txt(c, '1 кг', w / 2, h * 0.72, 90, '#e4dfcd', { f: F.o, w: 600 });
      age(c, w, h, 62, { st: 3, scr: 4, fade: 0.3, edge: 0.5 });
    });
  const wall = (w: number, x: number, z: number, ry: number, m: any) => {
    put(g, rbox(w, H, t, 0.006), cb, [x, H / 2, z], [0, ry, 0]);
    put(
      g,
      surf((u, v) => [(u - 0.5) * w * 0.995, v * H * 0.995, 0], 6, 3),
      m,
      [x + Math.sin(ry) * (t / 2 + 0.003), 0, z + Math.cos(ry) * (t / 2 + 0.003)],
      [0, ry, 0]
    );
  };
  wall(W, 0, D / 2, 0, pr);
  wall(W, 0, -D / 2, PI, pr);
  wall(D, W / 2, 0, PI / 2, mod(pr, { tex: sd2 }));
  wall(D, -W / 2, 0, -PI / 2, mod(pr, { tex: sd2 }));
  put(g, rbox(W, t, D, 0.006), cb, [0, t / 2, 0]);
  // otevřené klopy
  put(
    g,
    surf((u, v) => [(u - 0.5) * W, H + Math.sin(1.15 + v * 0.15) * v * 0.62, -D / 2 - Math.cos(1.15 + v * 0.15) * v * 0.62], 12, 8, { th: 0.018 }),
    mod(cb, {
      tex: cnv(1500, 540, (c, w, h) => {
        c.fillStyle = '#d6cfb8';
        c.fillRect(0, 0, w, h);
        age(c, w, h, 63, { st: 7, scr: 0, fade: 0.6, edge: 0.9, fold: 2 });
      }),
      tm: 0
    })
  );
  for (const s of [-1, 1])
    put(
      g,
      surf((u, v) => [s * (W / 2 + Math.sin(0.6 + v * 0.3) * v * 0.26), H + Math.cos(0.6 + v * 0.3) * v * 0.26 - 0.0, (u - 0.5) * D * 0.94], 8, 5, {
        th: 0.016
      }),
      cb
    );
  const sg = M({ c: '#e9e6dc', r: 0.62, va: 0.08, b: 1, bs: 60, ba: 0.35, b2: 1, bs2: 130, ba2: 0.3, d: 0.06, dc: '#8a7a60', sh: 0.06 }),
    r = rng(9),
    cu = () =>
      rbox(0.185, 0.13, 0.165, 0.018, 3, {
        f: (x, y, z) => {
          const q = 0.012 * (n3(x * 30, y * 30, z * 30) - 0.5);
          return [x + q, y + q, z + q];
        }
      }),
    C = [cu(), cu(), cu()];
  for (let y = 0; y < 3; y++)
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 5; k++) {
        if (y < 2 && i > 0 && i < 7 && k > 0 && k < 4) continue;
        if (y === 2 && ((i > 5 && k > 2) || (i === 5 && k === 4))) continue;
        put(
          g,
          C[(i + k) % 3],
          sg,
          [-W / 2 + 0.13 + i * 0.206 + r.f(-0.006, 0.006), 0.19 + y * 0.136, -D / 2 + 0.115 + k * 0.18 + r.f(-0.006, 0.006)],
          [0, r.f(-0.05, 0.05), 0]
        );
      }
  put(g, rbox(1.4, 0.3, 0.7, 0.02), sg, [0, 0.2, 0]);
  for (const [x, y, z, a, b] of [
    [0.62, 0.068, 0.74, 0.4, 0],
    [0.36, 0.068, 0.86, -0.5, 0],
    [0.9, 0.068, 0.6, 1.0, 0],
    [0.55, 0.2, 0.8, 0.2, 0.1],
    [-0.3, 0.068, 0.82, 0.9, 0]
  ] as const)
    put(g, C[0], sg, [x, y, z], [0, a, b]);
  return { g, v: { az: 20, el: 30 } };
};

I.voda = () => {
  const g = grp(),
    yaw = 40,
    elv = 62,
    b = sub(sub(g, [0, 0.43, 0], [0, -yaw * D2R, 0]), [0, 0, 1.15], [-PI / 2, 0, 0]);
  const RO = roll(yaw, elv),
    L = cnv(1100, 900, (c, w, h) => {
      // etiketa minerálky: hory, pramen, vlnky
      c.fillStyle = '#e4dcc4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#23548a';
      c.fillRect(0, 0, w, h * 0.3);
      c.fillStyle = '#7fa9b8';
      c.fillRect(0, h * 0.3, w, h * 0.34);
      c.fillStyle = '#e4dcc4';
      c.beginPath();
      c.moveTo(0, h * 0.64);
      for (const [x, y] of [
        [0.1, 0.5],
        [0.22, 0.58],
        [0.38, 0.37],
        [0.5, 0.52],
        [0.64, 0.4],
        [0.8, 0.56],
        [0.92, 0.47],
        [1, 0.58],
        [1, 0.66],
        [0, 0.66]
      ])
        c.lineTo(w * x, h * y);
      c.fill();
      c.fillStyle = '#5c8496';
      for (const T of [
        [
          [0.38, 0.37],
          [0.5, 0.52],
          [0.44, 0.64],
          [0.4, 0.52]
        ],
        [
          [0.64, 0.4],
          [0.8, 0.56],
          [0.7, 0.64],
          [0.66, 0.53]
        ],
        [
          [0.1, 0.5],
          [0.22, 0.58],
          [0.16, 0.64]
        ]
      ]) {
        c.beginPath();
        T.forEach(([x, y]) => c.lineTo(w * x, h * y));
        c.fill();
      }
      c.strokeStyle = '#23548a';
      for (let k = 0; k < 3; k++) {
        c.lineWidth = 13 - k * 3;
        c.beginPath();
        for (let x = 0; x <= w; x += 12) c.lineTo(x, h * (0.685 + k * 0.035) + 9 * Math.sin(x / 38 + k));
        c.stroke();
      }
      txt(c, 'ВОДА', w / 2, h * 0.155, 236, '#eee4c4', { f: F.r, max: 720, sp: 14 });
      txt(c, 'минеральная', w / 2, h * 0.845, 112, '#23548a', { f: F.o, w: 700, max: 700 });
      txt(c, 'ключ № 7    0,5 л', w / 2, h * 0.94, 66, '#3a3a34', { f: F.n, b: true, max: 600 });
      age(c, w, h, 47, { st: 6, scr: 20, fade: 0.4, edge: 0.7 });
      tear(c, w, h, 'l', 0.05, 4);
      tear(c, w, h, 'b', 0.03, 2);
    });
  const out = [
    [0, 0.04],
    [0.24, 0.04, 0.05],
    [0.38, 0, 0.06],
    [0.43, 0.07, 0.07],
    [0.43, 1.06, 0.34],
    [0.24, 1.62, 0.26],
    [0.225, 2.0, 0.06],
    [0.262, 2.05, 0.03],
    [0.262, 2.17, 0.03],
    [0.2, 2.2]
  ];
  put(b, lathe(out, { seg: 90, cr: 60 }), glass('#deeaea', { r: 0.03 }));
  const inn = [
    [0, 0.09],
    [0.34, 0.09, 0.05],
    [0.39, 0.15, 0.05],
    [0.39, 1.06, 0.32],
    [0.2, 1.6, 0.24],
    [0.19, 2.02, 0.03],
    [0, 2.02]
  ];
  put(
    b,
    warp(lathe(inn, { seg: 90, cr: 60 }), (x, y, z) => [x, y, Math.min(z, 0.2 + 0.006 * Math.sin(y * 8))], 30),
    liquid([0.42, 0.13, 0.055], { c: '#f3f8f8' })
  );
  const cap = lathe(
    [
      [0, 2.235],
      [0.2, 2.235, 0.03],
      [0.275, 2.2, 0.03],
      [0.28, 2.02],
      [0.262, 1.9],
      [0.272, 1.86]
    ],
    { seg: 110 }
  );
  put(
    b,
    warp(
      cap,
      (x, y, z) => {
        const a = Math.atan2(x, z),
          q = y < 2.18 ? 1 + 0.03 * Math.sin(a * 22) * ss(2.18, 1.95, y) + 0.05 * (fb(a * 4, y * 9, 1) - 0.5) : 1;
        return [x * q, y, z * q];
      },
      50
    ),
    M({ c: '#b9bfc4', m: 1, r: 0.24, va: 0.3, d: 0.35, sc: 0.3, b: 5, bs: 13, ba: 0.3 })
  );
  put(
    b,
    surf(
      (u, v) => {
        const a = (u - 0.5) * 158 * D2R + RO,
          r = 0.437 + 0.03 * ss(0.12, 0, u) * ss(0.5, 1, v);
        return [Math.sin(a) * r, 0.24 + v * 0.72, Math.cos(a) * r];
      },
      60,
      10
    ),
    label(L)
  );
  // kapky
  const r = rng(5);
  for (let i = 0; i < 16; i++) {
    const a = RO + r.f(-1.1, 1.1),
      y = r() < 0.5 ? r.f(0.06, 0.2) : r.f(1.0, 1.35);
    if (y > 1.05) continue;
    put(b, sph(r.f(0.012, 0.028), 12), M({ c: '#ffffff', t: 1, ior: 1.33, r: 0.02 }), [Math.sin(a) * 0.435, y, Math.cos(a) * 0.435]);
  }
  return { g, v: { az: 0, el: elv, ground: '#cbc9bd', q: 1.8 } as any };
};

I.brambory = () => {
  const g = grp(),
    r = rng(14),
    P: [number, number, number, number, P3][] = [
      [-0.38, 0.3, 0.3, 0.33, [1.15, 0.9, 1]],
      [0.36, 0.3, 0.34, 0.34, [1.1, 0.92, 1]],
      [0, 0.32, -0.32, 0.36, [1.2, 0.9, 1]],
      [0.55, 0.42, -0.12, 0.3, [1, 1.05, 1]],
      [-0.58, 0.44, -0.12, 0.3, [1, 1.05, 1]],
      [0.0, 0.6, 0.42, 0.33, [1.2, 0.95, 0.9]],
      [0, 0.22, 0.5, 0.24, [1.3, 0.85, 0.9]],
      [-0.32, 0.86, 0.08, 0.32, [1.05, 1, 1]],
      [0.36, 0.88, 0.06, 0.32, [1.1, 0.95, 1]],
      [0.02, 1.14, 0.02, 0.28, [1.1, 0.95, 1]],
      [0, 0.68, -0.3, 0.32, [1, 1, 1]]
    ];
  const pm = M({
    c: '#b8986a',
    c2: '#8a6a44',
    pat: 1,
    ps: 5,
    pc: 0.35,
    r: 0.92,
    va: 0.5,
    b: 1,
    bs: 16,
    ba: 0.3,
    b2: 1,
    bs2: 50,
    ba2: 0.22,
    d: 0.85,
    dc: '#4a3826'
  });
  P.forEach(([x, y, z, q, s], i) =>
    put(
      g,
      warp(
        blob(q, i + 1, 0.16, 1.1, 40, s),
        (a, b, c) => {
          const w = Math.pow(n3(a * 7 + i, b * 7, c * 7), 7) * 0.16;
          const l = Math.hypot(a, b, c) || 1;
          return [a * (1 - w / l), b * (1 - w / l), c * (1 - w / l)];
        },
        80
      ),
      pm,
      [x, y, z],
      [r() * 0.6, r() * 6, r.f(-0.4, 0.4)]
    )
  );
  const hull = (x: number, y: number, z: number) => {
      let d = 9;
      for (const [a, b, c, q, s] of P) d = sd.u(d, sd.ell(x - a, y - b, z - c, q * s[0], q * s[1], q * s[2]), 0.16);
      d = sd.u(d, sd.cap(x, y, z, [0, 1.1, 0], [0, 1.66, 0], 0.16, 0.06), 0.3);
      return d - 0.025;
    },
    C: P3 = [0, 0.62, 0];
  const hit = (th: number, ph: number): P3 => {
    const s = Math.sin(ph),
      D: P3 = [Math.sin(th) * s, Math.cos(ph), Math.cos(th) * s];
    let t = 1.7;
    for (let i = 0; i < 60; i++) {
      const d = hull(C[0] + D[0] * t, C[1] + D[1] * t, C[2] + D[2] * t);
      if (d < 0.002) break;
      t -= d * 0.8;
    }
    return [C[0] + D[0] * t, Math.max(0.014, C[1] + D[1] * t), C[2] + D[2] * t];
  };
  const net = M({ c: '#d9cfae', r: 0.85, d: 0.5, va: 0.3, b: 14, bs: 30, ba: 0.3 }),
    NA = 15,
    NV = 13,
    gs: Geo[] = [];
  for (let s = -1; s <= 1; s += 2)
    for (let i = 0; i < NA; i++) {
      const pts: P3[] = [];
      for (let k = 0; k <= 78; k++) {
        const t = k / 78,
          ph = PI - 0.22 - t * (PI - 0.3);
        pts.push(hit(((i + (s * t * NV) / 2) / NA) * TAU, ph));
      }
      gs.push(sweep(pts, 0.0135, { rs: 6 }));
    }
  put(g, merge(gs), net);
  const kn: Geo[] = [];
  for (let k = 1; k < NV * 1; k++)
    for (let i = 0; i < NA; i++) {
      const t = k / NV,
        ph = PI - 0.22 - t * (PI - 0.3),
        p = hit(((i + (k % 2 ? 0.5 : 0)) / NA) * TAU, ph);
      kn.push(move(sph(0.024, 8), p));
    }
  put(g, merge(kn), net);
  put(
    g,
    rope(
      cr(
        [
          [0.07, 1.6, 0],
          [0, 1.6, 0.07],
          [-0.07, 1.6, 0],
          [0, 1.6, -0.07]
        ],
        24,
        true
      ),
      0.035,
      { closed: true }
    ),
    net
  );
  put(
    g,
    rope(
      cr(
        [
          [-0.05, 1.6, 0.03],
          [-0.36, 1.86, 0.05],
          [-0.42, 2.12, 0.02],
          [-0.05, 2.2, 0],
          [0.2, 1.98, 0],
          [0.05, 1.62, 0.02]
        ],
        50
      ),
      0.034
    ),
    net
  );
  put(
    g,
    rope(
      cr(
        [
          [0.05, 1.6, -0.03],
          [0.42, 1.76, -0.05],
          [0.62, 1.98, 0.02],
          [0.34, 2.12, 0.08],
          [0.1, 1.9, 0.06],
          [-0.04, 1.62, 0.02]
        ],
        50
      ),
      0.034
    ),
    net
  );
  return { g, v: { az: 12, el: 20 } };
};

I.cokolada = () => {
  const g = grp(),
    W = 1.04,
    Lg = 2.1,
    T = 0.13,
    q = sub(sub(g, [0, 0, 0], [0, -34 * D2R, 0]), [0, 0, 0]);
  // tabulka: 3×6 dílků, ukousnutý roh
  const ch = M({ c: '#3a1c0f', r: 0.3, coat: 0.3, coatR: 0.22, va: 0.25, d: 0.12, w: 0.35, wc: '#6e4228', wm: 0, wr: 0.6, b: 1, bs: 24, ba: 0.05 }),
    bite = (x: number, z: number) =>
      Math.min(Math.hypot(x - 0.5, z + 1.02) - 0.28, Math.hypot(x - 0.24, z + 1.14) - 0.16, Math.hypot(x - 0.6, z + 0.76) - 0.15);
  put(
    q,
    sdf(
      (x, y, z) => {
        const cx = ((x + W / 2) / (W / 3)) % 1,
          cz = ((z + Lg / 2) / (Lg / 7)) % 1,
          e = (Math.min(cx, 1 - cx) * W) / 3,
          f = (Math.min(cz, 1 - cz) * Lg) / 7,
          bv = 0.055 * ss(0.045, 0, Math.min(e, f));
        const d = sd.box(x, y - T / 2, z, W / 2, T / 2, Lg / 2, 0.02);
        let top = y - T + bv;
        const star_ = Math.hypot(((cx - 0.5) * W) / 3, ((cz - 0.5) * Lg) / 7);
        top += 0.012 * ss(0.07, 0.055, star_) * ss(0.03, 0.045, star_);
        const b = -bite(x, z) + 0.015 * (n3(x * 20, y * 20, z * 20) - 0.5);
        return Math.max(d, top, b);
      },
      [-W / 2 - 0.03, -0.03, -Lg / 2 - 0.03, W / 2 + 0.03, T + 0.03, 0.1],
      [120, 20, 134]
    ),
    ch
  );
  // alobal: potrhaný a odhrnutý
  const foil = M({ c: '#c9c9c4', m: 1, r: 0.2, va: 0.2, d: 0.2, b: 5, bs: 8, ba: 0.55, b2: 5, bs2: 26, ba2: 0.3 });
  const jag = (u: number, s: number) => 0.16 * fb(u * 7 + s, s, 0, 4) + 0.05 * n3(u * 30, s, 1);
  put(
    q,
    surf(
      (u, v) => {
        const x = (u - 0.5) * (W + 0.05),
          e = -0.2 - jag(u, 3) - 0.1 * Math.sin(u * PI),
          z = mix(0.35, e, v),
          k = ss(0.72, 1, v);
        return [x * (1 + 0.05 * k), T + 0.014 + k * k * (0.1 + 0.1 * n3(u * 6, 1, 2)) + 0.008 * rd(u * 9, v * 9, 1), z + k * k * 0.12];
      },
      70,
      26,
      { th: 0.006, cr: 24 }
    ),
    foil
  );
  for (const s of [-1, 1])
    put(
      q,
      surf(
        (u, v) => {
          const z = mix(0.35, -0.46 - jag(u, 5 + s) * 1.6, u),
            k = ss(0.35, 1, u),
            y = T * (1 - v) + 0.01;
          return [s * (W / 2 + 0.02 + k * (0.05 + 0.16 * v * v + 0.05 * n3(u * 8, v * 3, s))), y + 0.02 * k * n3(u * 9, v * 5, 3), z];
        },
        50,
        10,
        { th: 0.006, cr: 24 }
      ),
      foil
    );
  // papírový přebal
  const L = cnv(1000, 1250, (c, w, h) => {
      c.fillStyle = '#6e1b20';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1c2a4d';
      c.fillRect(0, h * 0.36, w, h * 0.3);
      c.fillStyle = '#d0a24a';
      c.fillRect(0, h * 0.35, w, 13);
      c.fillRect(0, h * 0.655, w, 13);
      txt(c, 'ШОКОЛАД', w / 2, h * 0.512, 215, '#edd58e', { f: F.r, max: 850 });
      txt(c, 'ЗВЁЗДНЫЙ', w / 2, h * 0.765, 118, '#edd58e', { f: F.s, i: true, b: true, max: 640 });
      txt(c, '100 г · 1 р. 80 к.', w / 2, h * 0.9, 72, '#d9bd7e', { f: F.n, b: true });
      for (let i = 0; i < 9; i++) {
        const a = rng(i + 3);
        star(c, a() * w, h * (0.05 + a() * 0.26), 12 + a() * 34, '#e3bd62', 0.3, a() * 2);
      }
      c.strokeStyle = '#e3bd62';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(w * 0.16, h * 0.29);
      c.quadraticCurveTo(w * 0.4, h * 0.11, w * 0.74, h * 0.1);
      c.stroke();
      star(c, w * 0.77, h * 0.097, 66, '#f1dc9a', 0.4, 0.3);
      age(c, w, h, 71, { st: 3, scr: 16, fade: 0.15, edge: 0.4, fold: 4 });
    }),
    pw = M({ c: '#ffffff', tex: L, tm: 0, r: 0.42, coat: 0.25, coatR: 0.25, va: 0.12, b: 5, bs: 6, ba: 0.2, d: 0.3, w: 0.12, wc: '#d8c8a4', wm: 0 });
  put(
    q,
    warp(
      rbox(W + 0.07, T + 0.055, Lg * 0.625, 0.03, 22),
      (x, y, z) => {
        const k = 0.012 * (rd(x * 4, z * 4, 2) - 0.5),
          e = z < -Lg * 0.31 + 0.02 ? 0.02 * Math.sin(x * 21) : 0;
        return [x, y + (y > 0 ? k : 0), z + e];
      },
      30
    ),
    pw,
    [0, T / 2 + 0.012, 0.42]
  );
  const r = rng(2);
  for (let i = 0; i < 9; i++) put(q, blob(r.f(0.015, 0.04), i, 0.5, 2, 8), ch, [0.35 + r.f(-0.2, 0.35), 0.02, -1.05 + r.f(-0.2, 0.25)]);
  return { g, v: { az: 0, el: 56 } };
};

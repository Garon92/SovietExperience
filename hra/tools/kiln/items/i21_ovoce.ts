// Co roste na stromech, na vinici a v slunečnicích: jablka, hrozny a semínka v kornoutu z novin.
import { I } from './reg';
import { M, paper } from './mats';
import { grp, put, sub, sdf, sd, sweep, warp, paint, sph, cr, merge, move, cnv, txt, age, surf, fb, n3, mixc, ss, cl, rng, F, TAU, PI, type P3, type Geo } from './kit'; // prettier-ignore
import { list, uvc, roj } from './i10_suroviny';

/** Lístek s žilkami, stejný pro jabloň i révu. */
const listek = (P: P3[], W: number, up: P3, seed: number, a: string, b: string) =>
  uvc(list(P, W, { up, lo: 0.3, vl: 0.16, f: 22, s: seed }), (u, v) => {
    const e = Math.abs(u - 0.5) * 2,
      z = Math.abs((((v * 8 - e * 2) % 1) + 1) % 1) < 0.14 || e < 0.08 ? 0.5 : 0;
    return mixc(mixc(a, b, n3(u * 5, v * 7, seed)), '#a9b46a', z);
  });

I.jablka = () => {
  const g = grp(),
    r = rng(31),
    sl = M({ c: '#fff', r: 0.34, coat: 0.6, coatR: 0.14, va: 0.25, b: 1, bs: 30, ba: 0.05, d: 0.12, dc: '#4a3a22' }),
    dr = M({ c: '#4c3a22', r: 0.9, b: 14, bs: 40, ba: 0.3 }),
    lm = M({ c: '#fff', r: 0.5, coat: 0.25, coatR: 0.3, va: 0.3 });
  // antonovka i červené: každé jinak vybarvené od slunce
  const jablko = (p: P3, rr: P3, s: number, seed: number, cerv: number, lis = false) => {
    const h = sub(g, p, rr, s);
    put(
      h,
      sdf(
        (x, y, z) => {
          const q = Math.hypot(x, z),
            v = Math.atan2(x, z);
          let d = sd.ell(x, y * (1 - 0.06 * y), z, 0.5, 0.46, 0.5);
          d += 0.2 * Math.exp(-(q * q) / 0.02) * (y > 0 ? 1 : 0.55);
          d += 0.012 * Math.sin(v * 5 + seed) * ss(0.1, -0.45, y);
          return d + 0.02 * (fb(x * 2 + seed, y * 2, z * 2, 2) - 0.5);
        },
        [-0.58, -0.56, -0.58, 0.58, 0.58, 0.58],
        64,
        {
          col: (x, y, z) => {
            const pr = fb(x * 1.6 + seed, y * 1.6, z * 1.6 + seed, 2),
              zih = fb(Math.atan2(x, z) * 9, y * 1.4, seed, 3),
              k = cl(ss(0.3, 0.72, pr + 0.32 * cerv + 0.25 * (zih - 0.5)) * (0.35 + 0.75 * cerv)),
              tecky = n3(x * 34, y * 34, z * 34) > 0.8 ? 0.35 : 0;
            let c = mixc(mixc('#b9bb52', '#cfc07a', ss(-0.2, 0.4, y)), mixc('#8e1f1c', '#a8342a', zih), k);
            c = mixc(c, '#e2d6a0', tecky * 0.6);
            return mixc(c, '#6d5a30', 0.8 * ss(0.15, 0.05, Math.hypot(x, z)) * ss(0.2, 0.35, Math.abs(y)));
          }
        }
      ),
      sl
    );
    put(h, sweep(cr([[0, 0.24, 0], [0.02, 0.42, 0.01], [0.07, 0.6, 0.02]], 12), 0.022, { rs: 8, s: t => 0.8 + 0.5 * t }), dr); // prettier-ignore
    if (lis) put(h, listek([[0.04, 0.48, 0], [0.24, 0.62, 0.08], [0.48, 0.6, 0.16], [0.7, 0.46, 0.2]], 0.15, [0, 1, 0.3], seed, '#4c6a2c', '#34501f'), lm); // prettier-ignore
  };
  jablko([-0.56, 0.44, 0.1], [0.1, 0.4, 0.16], 0.98, 2, 0.75);
  jablko([0.5, 0.45, -0.06], [-0.12, 1.6, -0.18], 1, 11, 0.2, true);
  jablko([0.04, 0.42, 0.62], [0.3, 2.6, 0.12], 0.94, 23, 1);
  jablko([-0.02, 1.12, 0.16], [-0.06, 0.8, 0.2], 0.95, 37, 0.6, true);
  jablko([-0.12, 0.4, -0.62], [0.2, 3.4, -0.1], 0.9, 41, 0.4);
  // spadlý lístek
  put(g, listek([[0.78, 0.03, 0.62], [0.95, 0.07, 0.7], [1.14, 0.06, 0.74], [1.3, 0.02, 0.72]], 0.13, [0, 1, 0], r() * 9, '#8a7a34', '#6d5a28'), lm); // prettier-ignore
  return { g, v: { az: 12, el: 24 } };
};

I.hrozny = () => {
  const g = grp(),
    r = rng(8),
    kul = sph(1, 22),
    dr = M({ c: '#6a5230', r: 0.85, b: 14, bs: 30, ba: 0.3 }),
    lm = M({ c: '#fff', r: 0.5, coat: 0.25, coatR: 0.3, va: 0.3 }),
    B: Geo[][] = [[], [], []];
  // hrozen leží na boku a zužuje se ke špičce
  const P: [P3, number][] = [];
  for (let i = 0; i < 900 && P.length < 92; i++) {
    const t = Math.pow(r(), 0.8),
      R = 0.56 * Math.pow(1 - t, 0.62) + 0.05,
      a = r() * TAU,
      q = Math.sqrt(r()) * R,
      s = 0.115 + 0.03 * r() - 0.02 * t,
      p: P3 = [-0.85 + t * 1.85, Math.max(s, 0.42 * (1 - 0.35 * t) + Math.sin(a) * q * 0.82), Math.cos(a) * q * 1.12];
    if (P.every(([o, u]) => Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) > (u + s) * 0.86)) P.push([p, s]);
  }
  P.forEach(([p, s], i) =>
    B[i % 3].push(
      paint(
        move(
          warp(kul.clone(), (x, y, z) => [x, y * 1.08, z]),
          p,
          [r() * 3, r() * 3, r() * 3],
          s
        ),
        (x, y, z) =>
          // ojínění: bobule jsou shora zaprášené
          mixc(
            ['#3a1638', '#4a1d3c', '#2c1534'][i % 3],
            '#8d86a8',
            0.5 * ss(0.42, 0.75, fb(x * 7, y * 7, z * 7, 3)) * ss(p[1] - s * 0.6, p[1] + s, y)
          )
      )
    )
  );
  const bm = M({ c: '#fff', r: 0.36, coat: 0.35, coatR: 0.22, va: 0.2, d: 0 });
  for (const L of B) put(g, merge(L), bm);
  put(g, sweep(cr([[-0.7, 0.5, 0], [-0.98, 0.62, 0.02], [-1.2, 0.66, 0.1], [-1.42, 0.6, 0.12]], 20), 0.034, { rs: 8, s: t => 0.8 + 0.5 * t }), dr); // prettier-ignore
  put(g, sweep(cr([[-1.18, 0.66, 0.08], [-1.24, 0.8, 0.26], [-1.12, 0.92, 0.4], [-1.02, 0.86, 0.46]], 20), 0.014, { rs: 6 }), dr); // prettier-ignore
  // vinný list: pět laloků z jednoho místa
  const lis = (o: P3, uhel: number, s: number, seed: number) => {
    for (const [u, d] of [
      [0, 1],
      [0.72, 0.8],
      [-0.72, 0.8],
      [1.4, 0.55],
      [-1.4, 0.55]
    ]) {
      // prettier-ignore
      const a = uhel + u,
        k = (t: number): P3 => [o[0] + Math.cos(a) * d * s * t, o[1] + 0.12 * Math.sin(t * PI) - 0.16 * t * t, o[2] + Math.sin(a) * d * s * t];
      put(g, listek([k(0), k(0.35), k(0.7), k(1)], 0.24 * s, [0, 1, 0], seed + u, '#5c7434', '#3f5a26'), lm);
    }
  };
  lis([-0.98, 0.66, 0.02], 2.3, 0.62, 3);
  lis([-0.9, 0.7, -0.05], -1.1, 0.7, 9);
  return { g, v: { az: 10, el: 30 } };
};

I.seminka = () => {
  const g = grp(),
    r = rng(5);
  // kornout z Pravdy: bez značky, jen řádky
  const T = cnv(1100, 1100, (c, w, h) => {
    c.fillStyle = '#d3c8a8';
    c.fillRect(0, 0, w, h);
    txt(c, 'НОВОСТИ', w * 0.36, h * 0.12, 104, '#2b2620', { f: F.r, max: 600 });
    c.fillStyle = '#3a342a';
    for (let s = 0; s < 5; s++)
      for (let y = h * 0.2; y < h * 0.97; y += 15)
        if (n3(s * 7, y * 0.02) > 0.24) c.fillRect(w * (0.04 + s * 0.19), y, w * (0.15 + 0.022 * n3(s, y)), 5);
    age(c, w, h, 17, { st: 7, scr: 0, fade: 0.4, edge: 0.5, fold: 4 });
  });
  const h = sub(g, [-0.42, 0.335, -0.22], [0, -0.6, -1.239], 1),
    kor = (u: number, v: number): P3 => {
      const a = u * TAU * 1.12,
        q = 0.02 + 0.52 * v + 0.012 * u,
        k = 1 + 0.03 * Math.sin(a * 3 + v * 5);
      return [Math.cos(a) * q * k, -0.95 + 1.55 * v + 0.05 * Math.sin(a * 2) * v, Math.sin(a) * q * k];
    };
  put(h, surf(kor, 96, 30), paper('#fff', { tex: T, tm: 0, r: 0.92, ba: 0.16, d: 0.3, w: 0.2, ds: 1 } as any));
  // semínko: kapka s bílými proužky
  const sem = paint(
      warp(sph(1, 16), (x, y, z) => [x * 0.42 * (1 - 0.32 * y), y, z * 0.2 * (1 - 0.25 * y)]),
      (x, y, z) => mixc('#211d1b', '#cfc6b4', ss(0.35, 0.75, Math.abs(Math.sin(Math.atan2(z * 2, x) * 3))) * 0.8 * ss(1, 0.7, Math.abs(y)))
    ),
    sm = M({ c: '#fff', r: 0.55, coat: 0.15, coatR: 0.3, d: 0.1 });
  // plný kornout: vrstva u okraje, pak hromádka, co se vysypala
  put(
    h,
    roj(sem, 170, () => {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.47;
      return [[Math.cos(a) * q * 0.95, 0.4 + 0.12 * (1 - q / 0.5) + r.f(-0.04, 0.04), Math.sin(a) * q * 0.95], [r() * 6, r() * 6, r() * 6], 0.105];
    }),
    sm
  );
  put(
    g,
    roj(sem, 120, i => {
      const a = 0.6 + r.f(-1.5, 1.5),
        q = Math.pow(r(), 0.75) * 0.7,
        vys = Math.max(0, 0.26 - q * 0.42);
      return [
        [0.2 + Math.cos(a) * q, 0.03 + r() * vys, 0.22 + Math.sin(a) * q * 0.9],
        [PI / 2 + r.f(-0.35, 0.35), r.f(-0.3, 0.3), r() * TAU],
        i % 9 ? 0.105 : 0.09
      ];
    }),
    sm
  );
  return { g, v: { az: 16, el: 30 } };
};

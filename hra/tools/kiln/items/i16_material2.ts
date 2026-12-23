// Další materiál: kůže, kožešina, guma, sklo, kovy, cement, bakelit, papír, barva, trubky.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, tin, alu, copper, brass, paint as pmet, leather, rubber, bake, paper, glass, label } from './mats';
import {
  grp,
  put,
  sub,
  ext,
  sweep,
  rope,
  rbox,
  surf,
  puff,
  puv,
  pshape,
  crease,
  geo,
  cyl,
  sph,
  cr,
  fil,
  paint,
  cnv,
  txt,
  age,
  fb,
  n3,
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
import { pl } from './i05_pristroje';
import { bod, rot, tah, kv, ash, raw, dira } from './i14_zbrane2';

/** Konopný motouz. */
export const motouz = M({
  c: '#a5834f',
  c2: '#6d5330',
  pat: 1,
  ps: [9, 9, 9],
  pa: 0.5,
  r: 1,
  va: 0.45,
  b: 14,
  bs: 60,
  ba: 0.35,
  d: 0.6,
  dc: '#3a2a16',
  sh: 0.2,
  shc: '#dcc79a'
});
/** Ražba do plechu: hloubka i ztmavený otisk. */
export const razba = (w: number, h: number, f: (c: any, w: number, h: number, q: string) => void, col = '#1f2730') => ({
  bt: cnv(w, h, c => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    c.filter = 'blur(5px)';
    f(c, w, h, '#000');
  }),
  bta: 2.2,
  tex: cnv(w, h, c => {
    c.clearRect(0, 0, w, h);
    c.globalAlpha = 0.9;
    f(c, w, h, col);
  }),
  tm: 0,
  w: 0
});
/** Srst: ohnuté pramínky rozeseté po hmotě. sm = směr česání, L = délka, bar = barva kořene a špičky. */
export function srst(
  base: Geo,
  Q: number,
  seed: number,
  wd: number,
  L: (x: number, y: number, z: number) => number,
  sm: (x: number, y: number, z: number) => P3,
  bar: (x: number, y: number, z: number, r: number) => [P3, P3]
) {
  const b = base.index ? base.toNonIndexed() : base,
    P = b.attributes.position.array as Float32Array,
    N = b.attributes.normal.array as Float32Array,
    nt = P.length / 9,
    ar = new Float32Array(nt),
    r = rng(seed),
    V = () => new THREE.Vector3(),
    p = V(),
    n = V(),
    d = V(),
    e = V(),
    f = V(),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [];
  let S = 0;
  for (let i = 0; i < nt; i++) {
    p.fromArray(P, i * 9);
    e.fromArray(P, i * 9 + 3).sub(p);
    f.fromArray(P, i * 9 + 6).sub(p);
    ar[i] = S += e.cross(f).length();
  }
  for (let k = 0; k < Q; k++) {
    const t = r() * S;
    let lo = 0,
      hi = nt - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      ar[m] < t ? (lo = m + 1) : (hi = m);
    }
    const o = lo * 9,
      q = Math.sqrt(r()),
      u = q * (1 - r()),
      v = q - u;
    for (let x = 0; x < 3; x++) {
      p.setComponent(x, P[o + x] * (1 - u - v) + P[o + 3 + x] * u + P[o + 6 + x] * v);
      n.setComponent(x, N[o + x] * (1 - u - v) + N[o + 3 + x] * u + N[o + 6 + x] * v);
    }
    n.normalize();
    const g = sm(p.x, p.y, p.z),
      l = L(p.x, p.y, p.z) * r.f(0.7, 1.25);
    d.set(
      g[0] + 1.3 * (n3(p.x * 7, p.y * 7, p.z * 7) - 0.5),
      g[1] + 1.3 * (n3(p.x * 7 + 9, p.y * 7, p.z * 7) - 0.5),
      g[2] + 0.9 * (n3(p.x * 7, p.y * 7 + 9, p.z * 7) - 0.5)
    )
      .addScaledVector(n, 0.55)
      .normalize();
    const s = e.crossVectors(d, n).normalize(),
      w = wd * r.f(0.7, 1.2),
      A = p.clone().addScaledVector(s, w),
      B = p.clone().addScaledVector(s, -w),
      m = p
        .clone()
        .addScaledVector(d, l * 0.55)
        .addScaledVector(n, l * 0.16),
      C = m.clone().addScaledVector(s, w * 0.8),
      D = m.clone().addScaledVector(s, -w * 0.8),
      E = p.clone().addScaledVector(d, l),
      [c0, c1] = bar(p.x, p.y, p.z, r()),
      cm = mixc(c0, c1, 0.4);
    f.copy(n).multiplyScalar(0.8).addScaledVector(d, 0.12).normalize();
    for (const [X, Y, Z, a, h, i] of [
      [A, B, C, c0, c0, cm],
      [B, D, C, c0, cm, cm],
      [C, D, E, cm, cm, c1]
    ] as any) {
      pos.push(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z);
      col.push(...a, ...h, ...i);
      for (let j = 0; j < 3; j++) nor.push(f.x, f.y, f.z);
    }
  }
  const h = geo(pos, undefined, undefined, col);
  h.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  return h;
}

I.kuze = () => {
  const g = grp(),
    R = 0.47,
    zc = -0.1,
    // dráha pásu: chlopeň na zemi, pak smotek dozadu a nahoru
    P = (u: number, o: number, v: number): P2 => {
      if (u < 0.36) return [0.03 + o + 0.025 * Math.sin(u * 22 + v * 4) * (1 - u / 0.36), mix(1.12 + 0.1 * Math.sin(v * 7 + 1), zc, u / 0.36)];
      const t = (u - 0.36) / 0.64,
        f = t * 2.7 * TAU,
        r = mix(R, 0.11, t) - o + 0.015 * Math.sin(f * 1.7 + v * 3);
      return [0.03 + R - r * Math.cos(f), zc - r * Math.sin(f)];
    },
    sir = (u: number) => 1.16 + 0.24 * (fb(u * 7, 3, 0, 3) - 0.5) - 0.22 * ss(0.1, 0, u),
    pas = (o: number, th: number, m: any) =>
      put(
        g,
        surf(
          (u, v) => {
            const [y, z] = P(u, o, v);
            return [(v - 0.5) * 2 * sir(u) + 0.05 * Math.sin(u * 30), y, z];
          },
          150,
          22,
          { th }
        ),
        m
      );
  pas(0, 0.026, leather('#74401c', { coat: 0.35, coatR: 0.22, d: 0.45, w: 0.35, wc: '#b07a48', sc: 0.45, b2: 5, bs2: 5, ba2: 0.35 }));
  pas(0.028, 0.02, M({ c: '#b98a58', r: 0.98, va: 0.4, b: 1, bs: 70, ba: 0.25, sh: 0.2, shc: '#e2c294', d: 0.4 }));
  // stažené koženými šňůrkami
  for (const x of [-0.56, 0.5]) {
    const sm = Array.from({ length: 22 }, (_, i) => {
      const f = (i / 22) * TAU,
        q = mix(R, 0.11, f / 2.7 / TAU) + 0.03;
      return [x + 0.03 * Math.sin(f * 2), 0.03 + R - q * Math.cos(f), zc - q * Math.sin(f)] as P3;
    });
    put(g, tah(sm, 0.034, { closed: true, rs: 10 }, 60), leather('#3c2214'));
    put(g, sph(0.075, 16), leather('#3c2214'), [x, 0.8, zc + 0.27], [0, 0, 0], [1.1, 0.8, 1]);
    for (const s of [-1, 1])
      put(
        g,
        tah(`${x} .8 ${zc + 0.27}, ${x + s * 0.12} .78 ${zc + 0.38}, ${x + s * 0.2} .58 ${zc + 0.47}, ${x + s * 0.17} .36 ${zc + 0.48}`, 0.028, {
          rs: 8,
          cap: 'round'
        }),
        leather('#3c2214')
      );
  }
  return { g, v: { az: 28, el: 30 } };
};

I.kozesina = () => {
  const g = grp(),
    a = lay(g, 42, 0.12, 0, [0, -0.35, 0]);
  // obrys stažené lišky: hlava nahoře, dole huňatá oháňka
  const pr = bod(
      '0 1.5, .09 1.46, .15 1.3, .2 1.2, .32 1.32, .34 1.12, .27 .95, .32 .84, .6 .95, .86 1.04, .93 .92, .8 .8, .58 .62, .52 .3, .53 -.05, .6 -.3, .86 -.5, 1.02 -.72, .94 -.84, .74 -.76, .46 -.72, .2 -.86, .24 -1.1, .36 -1.45, .37 -1.8, .26 -2.1, .1 -2.28'
    ).map(([x, y]) => [x, y] as P2),
    ob = cr(
      [
        ...pr,
        [0, -2.32],
        ...pr
          .slice(1)
          .reverse()
          .map(([x, y]) => [-x, y] as P2)
      ].map(([x, y]) => [x, y, 0] as P3),
      150,
      true
    ).map(p => [p.x, p.y]),
    oh = (y: number) => ss(-0.75, -1.2, y),
    base = puff(pshape(ob), (d, _, y) => mix(0.1, 0.24, oh(y)) * Math.sqrt(1 - (1 - cl(d / 0.2)) ** 2), 0.26, 70, { nz: 12 });
  put(a, base, M({ c: '#7a3c18', r: 1, d: 0.1 }));
  const bar = (x: number, y: number, _: number, r: number): [P3, P3] => {
    const X = Math.abs(x),
      noha = Math.max(ss(0.6, 0.85, X), ss(0.98, 1.1, y) * ss(0.16, 0.28, X)),
      spi = ss(-1.82, -2.0, y + 0.1 * (n3(x * 9, y * 9) - 0.5)),
      hr = ss(0.2, 0.02, X) * (1 - oh(y)),
      bok = ss(0.26, 0.5, X) * (1 - oh(y));
    let c = mixc('#c2591c', '#8a3610', r * 0.7 + hr * 0.5);
    c = mixc(c, '#e2a86a', bok * 0.7);
    c = mixc(c, '#6a2c12', oh(y) * 0.35 * r);
    c = mixc(c, '#231611', noha * 0.92);
    c = mixc(c, '#f3ead8', spi);
    return [c.map(v => v * 0.55) as P3, mixc(c, spi > 0.5 ? '#ffffff' : '#f0b878', (1 - noha) * (0.15 + 0.45 * r))];
  };
  put(
    a,
    srst(
      base,
      15000,
      7,
      0.014,
      (x, y) => mix(0.17, 0.34, oh(y)) * mix(1, 0.6, ss(0.6, 0.85, Math.abs(x))) * mix(1, 0.5, ss(1.0, 1.2, y)),
      (x, y) => [x * (1 + oh(y) * 1.4), -1, 0.2],
      bar
    ),
    M({ c: '#ffffff', r: 0.55, va: 0.1, d: 0 })
  );
  for (const s of [-1, 1]) put(a, sph(0.03, 12), M({ c: '#0c0908', r: 0.1, coat: 1 }), [s * 0.085, 1.27, 0.13]);
  put(a, sph(0.05, 14), M({ c: '#120d0b', r: 0.25, coat: 0.8 }), [0, 1.49, 0.06], [0, 0, 0], [1.1, 0.8, 0.8]);
  return { g, v: { az: 0, el: 60 } };
};

I.guma = () => {
  const g = grp(),
    gu = rubber('#33322f', { r: 0.5, sh: 0.18, shc: '#98a2ae', w: 0.4, wc: '#7d7a72', d: 0.35 }),
    cu = mod(gu, { c: '#4a4945', sh: 0.25 });
  // rýhovaný plát s ohnutým rohem a křídovou značkou
  const PL = (o: number) =>
    surf(
      (u, v) => {
        const x = mix(1.0, -1.35, u),
          z = mix(-0.85, 0.75, v),
          k = Math.max(0, -x - 0.62 + (z - 0.1) * 0.35);
        return [x + k * k * 0.9, 0.25 + o + k * k * 1.15 + 0.012 * Math.abs(Math.sin(u * 60)), z - 0.0 * k];
      },
      130,
      14,
      { th: 0.12, uv: (u, v) => [1 - u, 1 - v] }
    );
  const T = cnv(1410, 960, (c, w, h) => {
    txt(c, '10 мм', w * 0.475, h * 0.83, 225, '#e9e5d8', { f: '"Brush Script MT"', sp: 4 });
    age(c, w, h, 4, { st: 0, scr: 30, fade: 0.1, edge: 0, holes: 0, spots: 0 });
  });
  put(g, PL(0), mod(gu, { tex: T, tm: 0 }));
  // svinutá hadice s textilní vložkou na řezu
  const H: P3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60,
      f = t * 2.6 * TAU + 0.4;
    H.push([0.42 + Math.cos(f) * (0.56 - 0.05 * t), 0.25 + 0.36 * t, -0.16 + Math.sin(f) * (0.52 - 0.05 * t)]);
  }
  const K = H[60],
    ho = [...H, [K[0] + 0.25, K[1] + 0.06, K[2] + 0.24], [K[0] + 0.5, K[1] - 0.04, K[2] + 0.62], [K[0] + 0.62, K[1] - 0.22, K[2] + 0.98]] as P3[];
  put(g, tah(ho, 0.105, { rs: 18 }, 190), mod(gu, { b: 10, bs: 40, ba: 0.12, r: 0.42 }));
  const e = ho[ho.length - 1],
    q = sub(g, e, [0.32, 0.32, 0]);
  put(q, rot('.055 .005, .108 .005, .108 -.05', 30), cu, [0, 0, 0], [PI / 2, 0, 0]);
  put(q, rot('.074 .012, .09 .012', 30), M({ c: '#cbbd98', r: 0.9 }), [0, 0, 0], [PI / 2, 0, 0]);
  put(q, cyl(0.058, 0.016, 0, { seg: 24 }), dira, [0, 0, 0.004], [PI / 2, 0, 0]);
  // odřezky a těsnicí kroužky
  put(g, rot('.13 -.03, .26 -.03 .015, .26 .03 .015, .13 .03 .015, .13 -.03', 44), cu, [-0.92, 0.04, 1.06]);
  put(
    g,
    rot('.1 -.03, .19 -.03 .015, .19 .03 .015, .1 .03 .015, .1 -.03', 40),
    M({ c: '#8e2f1e', r: 0.55, sh: 0.15, d: 0.4 }),
    [-0.62, 0.1, 1.12],
    [0.2, 0, -0.16]
  );
  put(g, rbox(0.46, 0.2, 0.3, 0.02), gu, [0.05, 0.1, 1.06], [0, 0.5, 0]);
  return { g, v: { az: 16, el: 38, rim: 2.1, edge: 0.3, fil: 1.8, env: 1.25 } };
};

I.sklo = () => {
  const g = grp(),
    a = sub(g, [0, 0.02, 0], [-0.42, 0, 0]),
    sk = glass('#bfe0d6', { r: 0.02, coat: 0.4, coatR: 0.02 }),
    hr = M({ c: '#7fc0ae', r: 0.12, coat: 1, coatR: 0.04, va: 0.1, d: 0 }),
    W = 1.9,
    H = 2.3,
    ta = (x: number, z: number, r: number) => {
      const q = sub(a, [x, 0, z], [0, 0, r]);
      put(q, rbox(W, H, 0.012, 0.004), sk, [0, H / 2, 0]);
      for (const s of [-1, 1]) put(q, kv(0.035, H, 0.05), hr, [(s * W) / 2, H / 2, 0]);
      put(q, kv(W + 0.03, 0.035, 0.05), hr, [0, H, 0]);
      return q;
    };
  ta(0.1, -0.12, -0.035);
  const q = ta(-0.04, 0.04, 0.02);
  // prasklina: paprsky a lomené kruhy z místa úderu
  const r = rng(8),
    bi = M({ c: '#f4fbf8', r: 0.3 }),
    c0: P2 = [0.34, 1.72],
    A = Array.from({ length: 11 }, (_, i) => (i / 11) * TAU + r.f(-0.2, 0.2)),
    pt = (i: number, d: number): P3 => [cl(c0[0] + Math.cos(A[i % 11]) * d, -W / 2, W / 2), cl(c0[1] + Math.sin(A[i % 11]) * d, 0, H), 0.012];
  A.forEach((_, i) => {
    const l = [1.3, 0.6, 0.9][i % 3] * r.f(0.8, 1.2);
    put(
      q,
      tah(
        [pt(i, 0.03), pt(i, l * 0.5).map((v, k) => (k < 2 ? v + r.f(-0.03, 0.03) : v)) as P3, pt(i, l)],
        0.011,
        { rs: 5, s: (t: number) => 1 - 0.7 * t },
        12
      ),
      bi
    );
  });
  for (const d of [0.13, 0.31])
    for (let i = 0; i < 11; i++)
      if ((i * 7 + d * 10) % 4 > 0.8) put(q, tah([pt(i, d * r.f(0.9, 1.1)), pt(i + 1, d * r.f(0.9, 1.1))], 0.008, { rs: 5 }, 2), bi);
  // balicí papír s lepicí páskou a motouzem
  const pa = paper('#a98352', { ba: 0.3, bs: 5, d: 0.5, w: 0.5, wc: '#d8bd8c' }),
    ho = (x: number) => 1.08 + 0.16 * Math.sin(x * 2.1 + 0.6) + 0.07 * (fb(x * 7, 2, 0, 3) - 0.5),
    ob = (s: number) =>
      put(
        a,
        surf(
          (u, v) => {
            const x = mix(-1.1, 1.12, u),
              e = 1 - Math.exp(-(1.12 - Math.abs(x)) * 14);
            return [x, v * ho(x) * (s > 0 ? 1 : 1.12), -0.04 + s * (0.02 + 0.13 * e + 0.02 * fb(x * 4, v * 5, s, 3))];
          },
          60,
          24,
          { th: 0.012 }
        ),
        pa
      );
  ob(1);
  ob(-1);
  const zn = cnv(900, 420, (c, w, h) => {
    txt(c, 'СТЕКЛО', w / 2, h * 0.34, 210, '#8e2418', { f: F.o, w: 700, max: 820 });
    txt(c, 'ОСТОРОЖНО', w / 2, h * 0.76, 130, '#2b2118', { f: F.o, w: 600, max: 760 });
    age(c, w, h, 6, { st: 0, scr: 50, fade: 0.3, edge: 0, holes: 16, spots: 0 });
  });
  put(a, pl(-0.16, 0.5, 1.06, 0.5, 0.128), mod(pa, { tex: zn, tm: 0, w: 0 }));
  for (const x of [-0.78, 0.66])
    put(
      a,
      rope(
        [
          [x, 0, 0.13],
          [x + 0.01, 0.6, 0.155],
          [x, ho(x), 0.13],
          [x, ho(x) + 0.02, -0.04],
          [x, 0.6, -0.24],
          [x, 0, -0.2]
        ],
        0.034,
        { closed: true, pitch: 0.2, dens: 8, rs: 5 }
      ),
      motouz
    );
  put(
    a,
    rope(
      [
        [-1.13, 0.2, -0.04],
        [-0.8, 0.22, 0.155],
        [0, 0.2, 0.17],
        [0.7, 0.22, 0.155],
        [1.15, 0.2, -0.04],
        [0, 0.2, -0.24]
      ],
      0.034,
      { closed: true, pitch: 0.2, dens: 8, rs: 5 }
    ),
    motouz
  );
  return { g, v: { az: 24, el: 14, q: 1.6 } as any };
};

I.cu = () => {
  const g = grp(),
    r = rng(12),
    me = mod(copper, { c: '#c9743c', r: 0.26, d: 0.5, sc: 0.5, w: 0.3, wc: '#f0b080' }),
    a = sub(g, [-0.1, 0.92, -0.14], [0.98, 0, 0.1]);
  // svitek silného drátu opřený o ingot
  for (let i = 0; i < 17; i++) {
    const p = r() * TAU,
      q = Math.sqrt(r()) * 0.17,
      f = r() * TAU;
    put(
      a,
      sweep(
        Array.from({ length: 72 }, (_, k) => {
          const t = (k / 72) * TAU,
            an = p + 0.8 * Math.sin(t + f),
            rr = 0.86 + Math.cos(an) * q * 1.1;
          return [Math.cos(t) * rr, Math.sin(an) * q, Math.sin(t) * rr] as P3;
        }),
        0.036,
        { closed: true, rs: 8 }
      ),
      mod(me, { c: ['#c9743c', '#b9622e', '#d88a50'][i % 3] })
    );
  }
  for (const t of [0.5, 2.5, 4.4])
    for (let k = 0; k < 4; k++) {
      const T = t + k * 0.075;
      put(
        a,
        sweep(
          Array.from({ length: 20 }, (_, i) => {
            const an = (i / 20) * TAU,
              rr = 0.86 + Math.cos(an) * 0.27;
            return [Math.cos(T) * rr, Math.sin(an) * 0.23, Math.sin(T) * rr] as P3;
          }),
          0.034,
          { closed: true, rs: 8 }
        ),
        mod(me, { c: '#b9622e' })
      );
    }
  put(a, tah('.4 .16 .78, .8 .26 .66, 1.14 .3 .5, 1.36 .22 .3, 1.42 .3 .08', 0.036, { rs: 9, cap: 'round' }), me);
  // ingot s vyraženou značkou
  const G = ext('M -.33 0 L .33 0 L .25 .36 L -.25 .36 Z', 1.5, 0.05, { bs: 4 }),
    im = mod(me, { c: '#d9834e', r: 0.36, b: 1, bs: 7, ba: 0.22, sc: 0.8, d: 0.6 });
  put(g, G, im, [0.06, 0, 0.76], [0, PI / 2 - 0.16, 0], 1, { seed: 4 });
  put(g, G, im, [0.1, 0, -0.42], [0, PI / 2 + 0.1, 0], 1, { seed: 9 });
  put(
    g,
    pl(0, 0, 1.06, 0.36),
    mod(
      im,
      razba(1000, 340, (c, w, h, q) => txt(c, 'Cu 99,9', w / 2, h / 2, 270, q, { f: F.r, max: 920 }), '#5a2410')
    ),
    [0.06, 0.363, 0.76],
    [-PI / 2, 0, -0.16]
  );
  return { g, v: { az: 14, el: 32 } };
};

I.hlinik = () => {
  const g = grp(),
    al = (o: any = {}) => mod(alu, { c: '#b4babf', r: 0.36, b: 7, bs: 30, ba: 0.12, sc: 0.7, d: 0.35, va: 0.25, w: 0.3, wc: '#ffffff', ...o });
  // dva tenké plechy, horní s ohrnutým rohem
  const pp = (y: number, ry: number, k: number, m: any) =>
    put(
      sub(g, [0, y, 0], [0, ry, 0]),
      surf(
        (u, v) => {
          const x = mix(-1.35, 1.35, u),
            z = mix(-0.92, 0.92, v),
            q = Math.max(0, z - x - 1.86) * k;
          return [x + q * 0.5, q * q * 1.5 + 0.01 * Math.sin(x * 3), z - q * 0.5];
        },
        40,
        28,
        { th: 0.035 }
      ),
      m
    );
  pp(0.04, 0.12, 0, al({ c: '#838b92' }));
  pp(0.11, -0.04, 1, al());
  put(
    sub(g, [-0.1, 0.152, 0.7], [-PI / 2, 0, -0.04]),
    pl(0, 0, 0.8, 0.3),
    mod(
      al(),
      razba(900, 340, (c, w, h, q) => txt(c, 'АД-31', w / 2, h / 2, 260, q, { f: F.r, max: 820 }), '#3a4248')
    )
  );
  // svazek prutů a profilů
  const s = sub(g, [0.16, 0.12, -0.14], [0, -0.16, 0]),
    ty = (y: number, z: number, x: number, r: number, c: string) => {
      put(s, cyl(r, 2.7, 0.012, { seg: 30 }), al({ c, b: 1, ba: 0.06, r: 0.2 }), [x, y, z], [0, 0, PI / 2]);
    };
  ty(0.12, -0.3, 0.05, 0.12, '#ccd2d6');
  ty(0.12, -0.05, -0.08, 0.12, '#bcc3c8');
  ty(0.32, -0.17, 0.0, 0.11, '#e0e4e6');
  const pr = (d: string, p: P3, m: any) => put(s, ext(d, 2.6, 0.006), m, p, [0, PI / 2, 0]);
  pr('M -.13 -.13 L .13 -.13 L .13 .13 L -.13 .13 Z M -.095 -.095 L -.095 .095 L .095 .095 L .095 -.095 Z', [0.1, 0.13, 0.22], al({ c: '#b9c0c5' }));
  pr('M 0 0 L .24 0 L .24 .035 L .035 .035 L .035 .24 L 0 .24 Z', [-0.06, 0.27, 0.32], al({ c: '#c9ced2' }));
  for (const x of [-0.75, 0.72])
    for (const o of [0, 0.045])
      put(
        s,
        tah(
          [
            [x + o, 0.0, -0.42],
            [x + o, 0.24, -0.44],
            [x + o, 0.45, -0.2],
            [x + o, 0.53, 0.22],
            [x + o, 0.42, 0.36],
            [x + o, 0.0, 0.37]
          ],
          0.018,
          { closed: true, rs: 6 },
          50
        ),
        raw({ c: '#77797a' })
      );
  return { g, v: { az: 28, el: 34 } };
};

I.titan = () => {
  const g = grp(),
    ti = (o: any = {}) =>
      M({
        c: '#ffffff',
        m: 0.85,
        r: 0.52,
        va: 0.3,
        sc: 0.35,
        w: 0.35,
        wc: '#aebccd',
        wr: 0.35,
        d: 0.3,
        b: 1,
        bs: 36,
        ba: 0.05,
        b2: 7,
        bs2: 30,
        ba2: 0.05,
        ...o
      }),
    // náběhové barvy na uříznutém konci
    G = (() => {
      const q = ext('M -.95 -.62 L .72 -.62 L .95 -.4 L .95 .62 L -.95 .62 Z M -.76 .4 L -.76 .5 L -.66 .5 L -.66 .4 Z', 0.2, 0.022);
      return paint(warp6(q), (x, y) => {
        const t = 0.95 - x + 0.1 * (fb(x * 4, y * 4, 3, 3) - 0.5) + 0.04 * Math.sin(y * 9);
        const st: [number, string][] = [
          [0.05, '#c9a052'],
          [0.12, '#a8603e'],
          [0.19, '#7c4a86'],
          [0.28, '#4a62a8'],
          [0.4, '#6f8fae'],
          [0.55, '#7f8d9e']
        ];
        for (let i = 1; i < st.length; i++) if (t < st[i][0]) return mixc(st[i - 1][1], st[i][1], cl((t - st[i - 1][0]) / (st[i][0] - st[i - 1][0])));
        return '#7f8d9e';
      });
    })();
  const R = razba(
    1520,
    990,
    (c, w, h, q) => {
      txt(c, 'ВТ-6', w * 0.4, h * 0.4, 300, q, { f: F.r, max: 800 });
      txt(c, '№ 0417', w * 0.4, h * 0.7, 190, q, { f: F.m, max: 760 });
    },
    '#2c3542'
  );
  for (const [x, z, a, i] of bod('-.05 .02 .03 0, .08 -.04 -.09 1, -.02 .05 .1 2') as any)
    put(
      g,
      i === 2 ? puv(G.clone(), 0, 1, [-0.95, -0.62, 0.95, 0.62]) : G,
      ti(i === 2 ? { ...R, w: 0.35 } : {}),
      [x, 0.1 + i * 0.215, z],
      [-PI / 2, 0, a],
      1,
      { seed: i * 4 + 1 }
    );
  return { g, v: { az: 24, el: 42 } };
};
/** Zjemní velké trojúhelníky výlisku, aby šly barvit po vrcholech. */
function warp6(q: Geo): Geo {
  const h = q.index ? q.toNonIndexed() : q,
    P = h.attributes.position.array as Float32Array,
    o: number[] = [],
    dl = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, n: number) => {
      const l = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)],
        m = Math.max(...l);
      if (!n || m < 0.09) return void o.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      const k = l.indexOf(m),
        [x, y, z] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b],
        s = x.clone().add(y).multiplyScalar(0.5);
      dl(x, s, z, n - 1);
      dl(s, y, z, n - 1);
    };
  for (let i = 0; i < P.length; i += 9)
    dl(new THREE.Vector3().fromArray(P, i), new THREE.Vector3().fromArray(P, i + 3), new THREE.Vector3().fromArray(P, i + 6), 9);
  return crease(geo(o), 32);
}

I.cement = () => {
  const g = grp(),
    a = sub(g, [-0.12, 0.02, 0], [-0.2, 0, 0.03]),
    pa = paper('#c6b48e', { ba: 0.34, bs: 4.5, b2: 5, bs2: 16, ba2: 0.12, d: 0.55, w: 0.4, wc: '#e8dcc0' });
  // nacpaný papírový pytel, nahoře přešitý
  const T = cnv(1100, 1500, (c, w, h) => {
    c.fillStyle = '#2d4460';
    c.fillRect(0, h * 0.13, w, h * 0.05);
    c.fillRect(0, h * 0.86, w, h * 0.05);
    c.fillStyle = '#a3301e';
    c.fillRect(0, h * 0.2, w, h * 0.024);
    c.fillRect(0, h * 0.82, w, h * 0.024);
    txt(c, 'ЦЕМЕНТ', w / 2, h * 0.36, 250, '#2d4460', { f: F.r, max: w * 0.84 });
    txt(c, 'М 400', w / 2, h * 0.54, 270, '#a3301e', { f: F.r, max: w * 0.7 });
    txt(c, 'портландцемент  ГОСТ 10178', w / 2, h * 0.655, 78, '#2b2620', { f: F.n, w: 700, max: w * 0.84 });
    txt(c, '50 кг', w / 2, h * 0.745, 130, '#2b2620', { f: F.o, w: 700 });
    age(c, w, h, 17, { st: 0, scr: 60, fade: 0.5, edge: 0, holes: 8, spots: 0 });
  });
  put(
    a,
    puv(
      puff(
        'M -.78 .08 Q -.82 0 -.7 0 L .7 0 Q .82 0 .8 .1 C .84 .5 .84 1.4 .78 1.86 L .72 2.1 L -.72 2.1 L -.78 1.86 C -.85 1.4 -.84 .5 -.78 .08 Z',
        (d, x, y) =>
          0.4 * Math.sqrt(1 - (1 - cl(d / 0.5)) ** 2) * mix(1.06, 0.7, ss(0.4, 1.9, y)) * (1 - 0.86 * ss(1.86, 2.08, y)) +
          0.02 +
          0.05 * (fb(x * 3.2, y * 3.2, 5, 3) - 0.5) * ss(0.02, 0.2, d),
        0.5,
        106,
        { nz: 38 }
      ),
      0,
      1,
      [-0.84, 0, 0.84, 2.1]
    ),
    mod(pa, { tex: T, tm: 0 })
  );
  put(a, rbox(1.5, 0.13, 0.07, 0.02), paper('#b39a68', { ba: 0.2 }), [0, 2.06, 0]);
  for (let i = 0; i < 26; i++) put(a, kv(0.04, 0.02, 0.012), M({ c: '#efe7d2', r: 0.9 }), [-0.7 + i * 0.056, 2.05 + (i % 2) * 0.02, 0.04]);
  put(a, tah('.72 2.05 .04, .86 2.0 .08, .9 1.84 .14, .84 1.7 .2', 0.014, { rs: 6 }), M({ c: '#efe7d2', r: 0.9 }));
  // vysypaný prášek a zednická lžíce
  const ce = M({ c: '#8f9290', r: 1, va: 0.25, b: 1, bs: 40, ba: 0.3, b2: 13, bs2: 30, ba2: 0.2, d: 0 });
  put(
    g,
    surf(
      (u, v) => {
        const f = u * TAU,
          q = 1 - v,
          R = 0.62 * (1 + 0.2 * (fb(Math.cos(f) * 1.6 + 4, Math.sin(f) * 1.6, 1, 3) - 0.5) * 2);
        return [
          0.72 + Math.cos(f) * R * q,
          0.36 * Math.pow(1 - q, 1.25) + 0.03 * (fb(Math.cos(f) * q * 5, Math.sin(f) * q * 5, 3, 3) - 0.5) * q,
          0.62 + Math.sin(f) * R * 0.78 * q
        ];
      },
      72,
      22
    ),
    ce
  );
  const l = sub(g, [0.62, 0.36, 0.72], [-1.15, 0.5, -0.3]);
  put(
    l,
    ext('M 0 -.42 C .16 -.24 .25 -.02 .24 .16 Q .14 .24 0 .24 Q -.14 .24 -.24 .16 C -.25 -.02 -.16 -.24 0 -.42 Z', 0.024, 0.008),
    raw({ c: '#a5a7a7', ru: 0.16 })
  );
  put(l, tah('0 .14 .01, 0 .34 .05, 0 .42 .16, 0 .52 .2', 0.03, { rs: 10 }), raw());
  put(l, rot('0 0, .05 0 .01, .07 .14, .055 .4, .068 .5 .03, 0 .52', 18), ash({ c: '#a2442c', c2: '#6a2616' }), [0, 0.48, 0.2]);
  return { g, v: { az: 20, el: 17 } };
};

I.bakelit = () => {
  const g = grp(),
    bk = (c = '#5e2a14', o: any = {}) =>
      bake(c, { c2: '#2c0f07', pat: 8, ps: [3, 3, 3], pa: 0.5, w: 0.35, wc: '#a87048', sc: 0.5, coat: 0.5, coatR: 0.08, d: 0.4, ...o }),
    li = M({ c: '#e6dcc2', r: 0.6 });
  // deska s otvory a výstupky
  const d = sub(g, [-0.12, 0, -0.4], [0.32 - PI / 2 + 0.42, 0.16, 0], 1, 'YXZ');
  put(
    d,
    ext('M -1.05 .1 Q -1.05 0 -.95 0 L .95 0 Q 1.05 0 1.05 .1 L 1.05 1.34 Q 1.05 1.44 .95 1.44 L -.95 1.44 Q -1.05 1.44 -1.05 1.34 Z', 0.14, 0.03),
    bk('#4b2010')
  );
  for (const [x, y] of bod('-.9 .15, .9 .15, -.9 1.29, .9 1.29')) {
    put(d, cyl(0.055, 0.02, 0.004, { seg: 20 }), brass, [x, y, 0.075], [PI / 2, 0, 0]);
    put(d, kv(0.08, 0.016, 0.01), dira, [x, y, 0.088], [0, 0, x + y]);
  }
  for (let i = 0; i < 5; i++) put(d, rbox(1.3, 0.05, 0.05, 0.02), bk('#4b2010'), [0, 1.18 - i * 0.1, 0.08]);
  // otočný vypínač s páčkou
  const v = sub(g, [-0.5, 0, 0.5], [0, 0.2, 0]);
  put(v, rot('0 0, .6 0 .02, .62 .06 .03, .58 .16 .05, .46 .3 .08, .4 .34 .03, .3 .36 .02, .28 .34, 0 .34', 72), bk('#6e3318'));
  put(v, rot('0 .34, .2 .34 .01, .19 .42 .02, 0 .42', 44), bk('#3a180c'));
  put(
    v,
    puff('M -.27 -.07 Q -.33 0 -.27 .07 L .27 .07 Q .33 0 .27 -.07 Q 0 -.13 -.27 -.07 Z', () => 0.12, 0.14, 40),
    bk('#3a180c'),
    [0, 0.52, 0],
    [-PI / 2, 0, 0.6]
  );
  put(v, kv(0.16, 0.012, 0.03), li, [0.14, 0.643, -0.1], [0, 0.6, 0]);
  for (const s of [-1, 1]) put(v, cyl(0.04, 0.02, 0.004, { seg: 16 }), brass, [s * 0.5, 0.225, 0], [0, 0, -s * 0.72]);
  // knoflík přístroje a zástrčka
  const k = sub(g, [0.62, 0, 0.6]);
  put(k, rot('0 0, .36 0 .02, .36 .07 .02, .29 .1 .02, .26 .36 .04, 0 .37', 26, { cr: 12 }), bk('#7a3a1a'));
  put(k, kv(0.026, 0.012, 0.24), li, [0.07, 0.372, 0.11], [0, 0.55, 0]);
  put(k, rot('.362 .012, .372 .03 .01, .362 .055', 60), brass);
  const z = sub(g, [1.1, 0.17, 0.02], [0, -0.7, 0]);
  put(z, rot('0 0, .19 0 .02, .19 .16 .04, .12 .34 .06, .09 .5 .02, .06 .5, .06 .4', 40), bk('#5e2a14'), [0, 0, 0], [0, 0, PI / 2]);
  for (const s of [-1, 1]) put(z, cyl(0.036, 0.34, 0.012, { seg: 16 }), brass, [0.16, 0, s * 0.095], [0, 0, PI / 2]);
  return { g, v: { az: 16, el: 34 } };
};

I.papir = () => {
  const g = grp(),
    r = rng(17),
    W = 2.1,
    D = 1.48,
    n = 17,
    dy = 0.046;
  // vrstvy archů, mírně rozházené a zažloutlé
  for (let i = 0; i < n; i++) {
    const c = mixc('#e9dfc4', i < 3 ? '#b99a68' : '#cdb98e', r() * 0.6);
    put(
      g,
      kv(W, dy * 0.8, D),
      paper(
        '#' +
          c
            .map(v =>
              Math.round(v * 255)
                .toString(16)
                .padStart(2, '0')
            )
            .join(''),
        { ba: 0.05, w: 0.2, d: 0.35 }
      ),
      [r.f(-0.022, 0.022), dy * (i + 0.5), r.f(-0.022, 0.022)],
      [0, r.f(-0.014, 0.014), 0]
    );
  }
  const H = n * dy,
    T = cnv(1500, 1050, (c, w, h) => {
      c.fillStyle = '#e4d9bb';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#8c2a1c';
      c.lineWidth = 12;
      c.strokeRect(w * 0.56, h * 0.56, w * 0.36, h * 0.32);
      txt(c, 'БУМАГА', w * 0.74, h * 0.65, 120, '#8c2a1c', { f: F.r, max: w * 0.31 });
      txt(c, 'писчая № 1', w * 0.74, h * 0.745, 74, '#2b2620', { f: F.n, w: 700 });
      txt(c, '500 л.  Ц. 1 р. 20 к.', w * 0.74, h * 0.825, 60, '#2b2620', { f: F.n, max: w * 0.31 });
      age(c, w, h, 9, { st: 4, scr: 6, fade: 0.5, edge: 0.5, fold: 1 });
    });
  // vrchní arch se zvednutým rohem
  put(
    g,
    surf(
      (u, v) => {
        const x = (u - 0.5) * W,
          z = (0.5 - v) * D,
          q = Math.max(0, x - z - 1.5);
        return [x - q * 0.4, H + 0.006 + q * q * 1.5 + 0.008 * Math.sin(x * 4), z + q * 0.4];
      },
      36,
      26,
      { th: 0.008 }
    ),
    label(T, { tm: 1, ba: 0.08 })
  );
  // motouz do kříže s mašlí
  const X = -0.22,
    Z = -0.06,
    lo = (f: (t: number) => P3, m: number) =>
      put(
        g,
        rope(
          Array.from({ length: m }, (_, i) => f(i / m)),
          0.036,
          { closed: true, pitch: 0.18, dens: 9, rs: 6 }
        ),
        motouz
      ),
    ob = (t: number, L: number): P2 => {
      const p = fil(
          [
            [-L / 2 - 0.02, -0.01, 0.08],
            [L / 2 + 0.02, -0.01, 0.08],
            [L / 2 + 0.02, H + 0.045, 0.06],
            [-L / 2 - 0.02, H + 0.045, 0.06]
          ],
          true,
          3
        ),
        q = t * p.length;
      return p[Math.floor(q) % p.length];
    };
  lo(t => {
    const [z, y] = ob(t, D);
    return [X, y, z];
  }, 16);
  lo(t => {
    const [x, y] = ob(t, W);
    return [x, y, Z];
  }, 16);
  put(g, sph(0.075, 16), motouz, [X, H + 0.09, Z], [0, 0, 0], [1.2, 0.8, 1]);
  for (const s of [
    '0 .08 0, -.2 .22 .1, -.46 .2 .26, -.5 .1 .4, -.28 .08 .3, 0 .08 0',
    '0 .08 0, .2 .22 .06, .46 .22 .14, .54 .1 .26, .32 .08 .22, 0 .08 0',
    '0 .08 0, .1 .08 .24, .06 .05 .46, .16 .05 .62',
    '0 .08 0, -.1 .1 .2, -.2 .05 .42, -.14 .05 .6'
  ])
    put(
      g,
      rope(
        cr(
          bod(s).map(([x, y, z]) => [X + x, H + y, Z + z] as P3),
          26
        ),
        0.032,
        { pitch: 0.16, dens: 9, rs: 6 }
      ),
      motouz
    );
  return { g, v: { az: 24, el: 34 } };
};

I.barva = () => {
  const g = grp(),
    R = 0.72,
    H = 1.34,
    cv = M({ c: '#b3190e', r: 0.14, coat: 1, coatR: 0.05, va: 0.12, d: 0.08 });
  // plechovka s etiketou
  put(
    g,
    rot(
      `0 .03, ${R - 0.05} .03, ${R - 0.03} 0 .01, ${R + 0.02} .01 .015, ${R + 0.02} .05 .015, ${R} .07, ${R} ${H - 0.07}, ${R + 0.025} ${H - 0.05} .015, ${R + 0.025} ${H} .015, ${R - 0.06} ${H} .012, ${R - 0.07} ${H - 0.05} .01, ${R - 0.03} ${H - 0.08}, ${R - 0.03} ${H - 0.3}`,
      84
    ),
    mod(tin, { ru: 0.3 })
  );
  const T = cnv(2048, 640, (c, w, h) => {
    c.fillStyle = '#d8cda9';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#23405e';
    c.fillRect(0, 0, w, 110);
    c.fillRect(0, h - 70, w, 70);
    for (const x of [0.25, 0.75]) {
      txt(c, 'ЭМАЛЬ', w * x, 262, 200, '#a3271b', { f: F.r, max: 430 });
      txt(c, 'ПФ-115', w * x, 418, 150, '#23405e', { f: F.r, max: 400 });
      txt(c, 'красная  2,8 кг', w * x, 522, 74, '#2b2620', { f: F.n, w: 700 });
      txt(c, 'ЛАКИ И КРАСКИ', w * x, 58, 74, '#d8cda9', { f: F.o, w: 600, sp: 10 });
    }
    age(c, w, h, 23, { st: 4, scr: 26, fade: 0.4, edge: 0.4 });
  });
  put(g, rot(`${R + 0.004} .16, ${R + 0.004} ${H - 0.2}`, 84, { a0: 0.22 - PI / 2 }), label(T, { b: 0 }));
  // hladina, zateklý okraj a stékající pramínky
  put(g, rot(`0 ${H - 0.16}, ${R - 0.02} ${H - 0.16}`, 60), cv);
  put(
    g,
    sweep(
      Array.from({ length: 60 }, (_, i) => {
        const f = -0.95 + (i / 59) * 2.5;
        return [Math.sin(f) * (R - 0.01), H + 0.006, Math.cos(f) * (R - 0.01)] as P3;
      }),
      1,
      {
        rs: 12,
        up: [0, 1, 0],
        s: (t: number) => {
          const k = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 6));
          return [0.075 * k + 0.004, 0.036 * k + 0.002];
        }
      }
    ),
    cv
  );
  for (const [f, y, w] of bod('-.72 .84 .05, -.5 .3 .07, -.22 .94 .046, .1 1.04 .042, .84 .16 .075, 1.08 .72 .05, 1.3 .5 .056')) {
    const s = Math.sin(f),
      c = Math.cos(f),
      q = R + 0.03;
    put(
      g,
      sweep(
        cr(
          [
            [s * (R - 0.04), H + 0.012, c * (R - 0.04)],
            [s * q, H - 0.01, c * q],
            [s * q, H - 0.16, c * q],
            [s * (q - 0.01), mix(H, y, 0.6), c * (q - 0.01)],
            [s * (q - 0.005), y, c * (q - 0.005)]
          ],
          40
        ),
        w,
        { rs: 12, cap: 'round', up: [s, 0, c], s: (t: number) => [0.72 + 0.34 * ss(0.78, 1, t), 0.5 + 0.35 * ss(0.8, 1, t)] }
      ),
      cv
    );
  }
  // kaluž a štětec
  put(
    g,
    puff(
      'M -.3 -.06 C -.32 -.24 .02 -.24 .22 -.18 C .46 -.16 .5 .08 .28 .14 C .1 .2 -.26 .16 -.3 -.06 Z',
      d => 0.03 * Math.sqrt(1 - (1 - cl(d / 0.05)) ** 2),
      0.04,
      70
    ),
    cv,
    [0.42, 0.01, 0.86],
    [-PI / 2, 0, 0]
  );
  const b = sub(g, [0.98, 0.1, 0.86], [0, 0.72, 0.03]);
  put(
    b,
    puff(
      'M .1 -.17 C .3 -.17 .36 -.08 .5 -.07 L 1.1 -.075 Q 1.24 -.07 1.24 0 Q 1.24 .07 1.1 .075 L .5 .07 C .36 .08 .3 .17 .1 .17 Z',
      d => 0.062 * Math.sqrt(1 - (1 - cl(d / 0.06)) ** 2),
      0.08,
      90,
      { nz: 12 }
    ),
    ash({ c: '#c79a4e', coat: 0.4 }),
    [0, 0, 0],
    [-PI / 2, 0, 0]
  );
  put(b, rbox(0.24, 0.14, 0.38, 0.03), mod(tin, { ru: 0.2 }), [0.06, 0, 0]);
  const st: Geo[] = [],
    rr = rng(6);
  for (let i = 0; i < 90; i++) {
    const z = rr.f(-0.17, 0.17),
      y = rr.f(-0.045, 0.045);
    st.push(
      tah(
        [
          [-0.04, y, z],
          [-0.26, y * 1.1, z * 1.05],
          [-0.46 - rr() * 0.05, y * 1.2 - 0.02, z * 1.12 + rr.f(-0.02, 0.02)]
        ],
        0.014,
        { rs: 5 },
        5
      )
    );
  }
  put(b, st, M({ c: '#3a2a20', r: 0.7 }));
  put(b, rbox(0.3, 0.12, 0.42, 0.05), cv, [-0.38, -0.01, 0]);
  return { g, v: { az: 16, el: 27 } };
};

I.trubka = () => {
  const g = grp(),
    oc = raw({ c: '#8e9295', ru: 0.24, w: 0.5 }),
    su = pmet('#8a3420', { w: 0.66, ru: 0.2, sc: 0.8 }),
    s = sub(g, [0, 0, 0], [0, 0.26, 0]),
    ro = (L: number, R: number, m: any, p: P3) => {
      const q = sub(s, p, [0, 0, -PI / 2]);
      put(
        q,
        rot(
          `${R * 0.76} ${-L / 2 + 0.5}, ${R * 0.76} ${-L / 2} .008, ${R} ${-L / 2} .008, ${R} ${L / 2} .008, ${R * 0.76} ${L / 2} .008, ${R * 0.76} ${L / 2 - 0.5}`,
          44
        ),
        m
      );
      put(q, rot(`${R * 0.765} ${L / 2 - 0.012}, ${R * 0.99} ${L / 2 + 0.002}`, 44), raw({ c: '#c4c6c5', ru: 0.05 }));
      put(q, rot(`${R * 0.76} ${L / 2 - 0.5}, 0 ${L / 2 - 0.5}`, 30), dira);
      return q;
    };
  ro(2.7, 0.27, su, [0.05, 0.27, 0.28]);
  ro(2.6, 0.27, oc, [-0.06, 0.27, -0.28]);
  // horní trubka s kolenem a závitem
  const y = 0.76,
    q = sub(s, [0, y, 0.02], [0.5, 0, 0]);
  put(q, tah('-1.4 0 0, .4 0 0', 0.24, { rs: 36 }, 2), oc);
  const ko = Array.from({ length: 17 }, (_, i) => {
    const f = ((i / 16) * PI) / 2;
    return [0.62 + Math.sin(f) * 0.42, 0.42 - Math.cos(f) * 0.42, 0] as P3;
  });
  put(q, sweep([[0.42, 0, 0], ...ko, [1.04, 0.56, 0]], 0.275, { rs: 40, cap: 'none' }), mod(oc, { c: '#6f7376', ru: 0.3 }));
  for (const [p, r] of [
    [
      [0.44, 0, 0],
      [0, 0, PI / 2]
    ],
    [
      [1.04, 0.52, 0],
      [0, 0, 0]
    ]
  ] as any)
    put(q, rot('.22 -.08, .33 -.08 .02, .33 .08 .02, .22 .08', 44), mod(oc, { c: '#7c8083', ru: 0.3 }), p, r);
  put(q, rot('.18 0, .235 0, .235 .34 .01, .18 .34 .01, .18 -.1', 44), raw({ c: '#b5b8b8', ru: 0.12, b: 14, bs: 26, ba: 0.6 }), [1.04, 0.58, 0]);
  put(q, rot('.18 0, 0 0', 30), dira, [1.04, 0.62, 0]);
  return { g, v: { az: 26, el: 27 } };
};

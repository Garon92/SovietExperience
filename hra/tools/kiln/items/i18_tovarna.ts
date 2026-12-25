// Továrna: ruda, plošný spoj, šest barev výkresů, tři moduly, díl rakety a družice.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, steel, iron, brass, copper, alu, chrome, paint as pmet, wood, rubber, plast, label } from './mats';
import { grp, put, sub, rbox, surf, cyl, sph, tor, rect, cnv, txt, star, age, rng, fb, ss, F, TAU, PI, type P3, type Ctx } from './kit';
import { pl } from './i05_pristroje';
import { ash, bod, rot, tah, kv, kvh, dira } from './i14_zbrane2';
import { kus } from './i08_vyroba';

const osa = (g: THREE.Object3D, s: string, m: any, p: P3 = [0, 0, 0], seg = 48, o: any = {}) => put(g, rot(s, seg, o), m, p, [0, 0, -PI / 2]);
/** Sroubek: šestihran s podložkou, osa podél y. */
const sroub = (g: THREE.Object3D, p: P3, r: number, m: any, rr: P3 = [0, 0, 0]) => {
  const q = sub(g, p, rr);
  put(q, cyl(r * 1.35, r * 0.3, r * 0.1, { seg: 20 }), m, [0, r * 0.15, 0]);
  put(q, cyl(r, r * 0.75, r * 0.16, { seg: 6 }), m, [0, r * 0.65, 0], [0, 0.4, 0]);
};
/** Ozubené kolo do plátna. */
const kolo = (c: Ctx, x: number, y: number, r: number, n = 12, dira = 0.36) => {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      d = TAU / n;
    for (const [q, k] of [
      [0.02, 0.8],
      [0.17, 1],
      [0.4, 1],
      [0.55, 0.8]
    ])
      c.lineTo(x + Math.cos(a + q * d) * r * k, y + Math.sin(a + q * d) * r * k);
  }
  c.closePath();
  c.moveTo(x + r * dira, y);
  c.arc(x, y, r * dira, 0, TAU, true);
};
const cara = (c: Ctx, ...P: number[]) => {
  c.beginPath();
  for (let i = 0; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]);
  c.stroke();
};
const blesk = (c: Ctx, x: number, y: number, s: number) => {
  c.beginPath();
  for (const [a, b] of bod('14 -100, -52 14, -8 14, -26 100, 52 -26, 8 -26, 44 -100')) c.lineTo(x + a * s, y + b * s);
  c.closePath();
};

// ——— ruda ———
I.ruda = () => {
  const g = grp(),
    K = [kus(11, 1.15, 0.95, 1), kus(12, 1, 1.05, 1.05), kus(13, 1.2, 0.85, 0.95), kus(14, 0.95, 1.1, 1)],
    malach = (i: number) =>
      M({
        c: ['#2f8f68', '#3aa377', '#25745a'][i % 3],
        c2: ['#6a4a33', '#1f5a48', '#7a563a'][i % 3],
        pat: 1,
        ps: [2.6, 3.4, 2.6],
        pa: 0.85,
        r: 0.62,
        coat: 0.18,
        coatR: 0.3,
        va: 0.45,
        b: 1,
        bs: 9,
        ba: 0.28,
        b2: 13,
        bs2: 44,
        ba2: 0.18,
        w: 0.5,
        wc: '#a9dcc0',
        wm: 0,
        wr: 0.6,
        d: 0.55,
        dc: '#20140c'
      }),
    kov = mod(copper, { c: '#d2733a', r: 0.3, b: 1, bs: 12, ba: 0.3, d: 0.4, w: 0.5, wc: '#ffc08a' }),
    azur = M({ c: '#2a5fc0', c2: '#173a86', pat: 1, ps: 5, pa: 0.6, r: 0.3, coat: 0.5, coatR: 0.15, b: 1, bs: 16, ba: 0.25, d: 0.3 });
  const r = rng(5);
  // jeden velký balvan s měděnou žílou, kolem menší kusy
  put(g, K[0], malach(0), [-0.1, 0.72, -0.12], [0.3, 0.5, 0.1], 1.72);
  put(g, K[1], malach(1), [0.86, 0.34, 0.5], [1.2, 0.2, 0.8], 0.86);
  put(g, K[2], malach(2), [-0.82, 0.3, 0.68], [0.4, 2.1, 0.2], 0.8);
  put(g, K[3], azur, [0.2, 0.15, 0.98], [2.2, 0.7, 0.3], 0.5);
  put(g, K[0], kov, [0.98, 0.13, -0.42], [0.8, 1.7, 0.4], 0.44);
  put(g, K[2], malach(0), [-1.16, 0.12, 0.02], [1.8, 0.4, 1], 0.4);
  put(g, K[1], kov, [-0.3, 0.09, 1.12], [0.2, 2.7, 0.9], 0.32);
  // žíly ryzí mědi vystupující z balvanu
  for (const s of [
    '-.62 .5 .52, -.36 .74 .62, -.1 .92 .6, .18 1.02 .5, .4 1.2 .3, .5 1.34 .06',
    '-.1 .92 .6, .0 .66 .66, .2 .44 .64',
    '.18 1.02 .5, .06 1.24 .3, -.14 1.42 .06'
  ])
    put(
      g,
      tah(
        bod(s).map(([x, y, z]) => [x + r.f(-0.02, 0.02), y + r.f(-0.02, 0.02), z] as P3),
        0.085,
        { rs: 9, cap: 'round', s: (t: number) => 0.7 + 0.5 * Math.sin(t * 9) ** 2 },
        46
      ),
      kov
    );
  put(g, K[3], azur, [0.36, 1.18, 0.14], [0.6, 1.1, 2], 0.42);
  put(g, K[3], azur, [-0.6, 1.02, 0.16], [2.6, 0.1, 1], 0.34);
  return { g, v: { az: 18, el: 26, env: 1.15, fil: 1.3 } };
};

// ——— písek ———
I.pisek = () => {
  const g = grp(),
    zrno = (o: any = {}) =>
      M({
        c: '#dca445',
        c2: '#b87a2a',
        pat: 1,
        ps: 4,
        pa: 0.45,
        r: 1,
        va: 0.4,
        b: 1,
        bs: 46,
        ba: 0.34,
        b2: 13,
        bs2: 26,
        ba2: 0.16,
        w: 0.25,
        wc: '#f3cf83',
        wm: 0,
        d: 0.3,
        dc: '#5c3a14',
        ...o
      }),
    cerv = pmet('#b5301f', { w: 0.6, wc: '#c9c4b8', ru: 0.1 }),
    zlut = pmet('#e0a92c', { w: 0.45, wc: '#c9c4b8' }),
    drat = mod(steel, { c: '#8d8e8c', ru: 0.2 });
  // hromádka z pískoviště: nahoře otisk bábovky, po stranách sesutá
  const vys = (x: number, z: number) => {
    const q = Math.hypot(x / 1.02, z / 0.92);
    return 0.74 * (0.5 + 0.5 * Math.cos(Math.min(1, q) * PI)) ** 0.8 + 0.07 * (fb(x * 2.6 + 3, z * 2.6, 2, 3) - 0.5) * ss(1, 0.7, q);
  };
  put(
    g,
    surf(
      (u, v) => {
        const f = u * TAU,
          q = 1 - v,
          R = 1 + 0.14 * (fb(Math.cos(f) * 1.5 + 2, Math.sin(f) * 1.5, 7, 3) - 0.5) * 2,
          x = Math.cos(f) * 1.02 * R * q,
          z = Math.sin(f) * 0.92 * R * q;
        return [x, vys(x / R, z / R), z];
      },
      110,
      44
    ),
    zrno()
  );
  // dětský kyblík s hvězdou, napůl plný
  const k = sub(g, [-0.42, 0.24, 0.42], [0.36, 0.2, 0.3], 1.28),
    T = cnv(1400, 420, (c, w, h) => {
      c.fillStyle = '#b5301f';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e0a92c';
      c.fillRect(0, h * 0.8, w, h * 0.07);
      for (const x of [0.12, 0.37, 0.62, 0.87]) star(c, w * x, h * 0.44, h * 0.24, '#f0c24a');
      age(c, w, h, 21, { st: 5, scr: 70, fade: 0.25, edge: 0.4, holes: 0, spots: 14 });
    });
  put(k, rot('.33 0, .345 .02 .01, .45 .7 .01, .475 .72 .015, .45 .745 .01, .43 .72, .325 .03, .3 .03', 80), cerv);
  put(
    k,
    surf(
      (u, v) => {
        const f = u * TAU,
          r = 0.349 + 0.1 * v;
        return [Math.sin(f) * r, 0.03 + 0.66 * v, Math.cos(f) * r];
      },
      80,
      4,
      { cu: true }
    ),
    label(T, { m: 0.2, r: 0.35 })
  );
  put(k, rot('0 .02, .33 .02', 60), cerv);
  put(
    k,
    surf(
      (u, v) => {
        const f = u * TAU,
          q = 1 - v;
        return [
          Math.cos(f) * 0.415 * q,
          0.6 + 0.17 * (1 - q * q) + 0.03 * (fb(Math.cos(f) * q * 4, Math.sin(f) * q * 4, 4, 2) - 0.5),
          Math.sin(f) * 0.415 * q
        ];
      },
      60,
      16
    ),
    zrno({ c: '#d09a40' })
  );
  put(k, tah('-.46 .7 0, -.52 .92 .16, -.32 1.16 .34, 0 1.24 .4, .32 1.16 .34, .52 .92 .16, .46 .7 0', 0.016, { rs: 8 }), drat);
  // lopatka zapíchnutá do písku
  const l = sub(g, [0.54, 0.58, 0.4], [-0.3, 0.3, -0.34], 1.2);
  put(
    l,
    surf(
      (u, v) => {
        // plechový list prohnutý do žlábku, dole zaoblený
        const x = (u - 0.5) * 0.44,
          y = 0.16 - v * (0.66 - 0.16 * Math.pow(Math.abs(u - 0.5) * 2, 3));
        return [x, y, 0.09 * Math.pow(Math.abs(u - 0.5) * 2, 2) - 0.02 + 0.05 * v * v];
      },
      26,
      20,
      { th: 0.022 }
    ),
    zlut
  );
  put(l, rot('0 0, .035 0 .01, .032 .3, .04 .6 .02, .05 .66 .02, .03 .72 .01, 0 .72', 28), ash({ c: '#c9783a', c2: '#7a3f1a' }), [0, 0.12, 0.02]);
  return { g, v: { az: 16, el: 24 } };
};

// ——— plošný spoj ———
I.spoj = () => {
  const g = grp(),
    d = sub(g, [0, 0.62, 0], [-0.98, 0, 0]),
    W = 2.3,
    H = 1.62,
    r = rng(4);
  const T = cnv(1840, 1296, (c, w, h) => {
    c.fillStyle = '#1f6a3c';
    c.fillRect(0, 0, w, h);
    // spoje v pravých a šikmých úhlech
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let i = 0; i < 64; i++) {
      let x = Math.round(r.f(2, 44)) * 40,
        y = Math.round(r.f(2, 29)) * 40;
      c.strokeStyle = i % 4 ? '#3f9a58' : '#57b06c';
      c.lineWidth = i % 5 ? 13 : 24;
      const P = [x, y];
      for (let k = 0; k < 4; k++) {
        const L = Math.round(r.f(2, 8)) * 40,
          a = Math.floor(r() * 4) * (PI / 2) + (r() < 0.25 ? PI / 4 : 0);
        x = Math.min(w - 60, Math.max(60, x + Math.cos(a) * L));
        y = Math.min(h - 170, Math.max(60, y + Math.sin(a) * L));
        P.push(x, y);
      }
      cara(c, ...P);
      for (const j of [0, P.length - 2]) {
        c.fillStyle = '#d9b36a';
        c.beginPath();
        c.arc(P[j], P[j + 1], 17, 0, TAU);
        c.fill();
        c.fillStyle = '#14301e';
        c.beginPath();
        c.arc(P[j], P[j + 1], 7, 0, TAU);
        c.fill();
      }
    }
    // zlaté kontakty konektoru
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 9 === 4 ? '#1f6a3c' : '#f0bf52';
      c.fillRect(120 + i * 62, h - 128, 40, 118);
    }
    txt(c, 'ЭВМ-85  ПЛ.17', 420, 78, 62, '#e9e4c8', { f: F.o, w: 600 });
    txt(c, 'R12  C7  D3', 1420, 80, 46, '#e9e4c8', { f: F.m });
  });
  put(d, rbox(W, H, 0.055, 0.012, 2), M({ c: '#1c5a34', r: 0.35, coat: 0.6, coatR: 0.15 }), [0, 0, 0]);
  put(d, pl(0, 0, W - 0.03, H - 0.03), label(T, { r: 0.35, coat: 0.55, coatR: 0.12, b: 0, ba2: 0, d: 0.12 }), [0, 0, 0.03]);
  // pouzdra s nožičkami
  const cer = M({ c: '#1d1d20', r: 0.42, coat: 0.25, coatR: 0.25, w: 0.3, wc: '#6d6d70', wm: 0, d: 0.25 }),
    noz = mod(chrome, { c: '#d6d2c4' }),
    ic = (x: number, y: number, n: number, s: string, f = 0) => {
      const q = sub(d, [x, y, 0.03], [0, 0, f]);
      put(q, rbox(n * 0.1 + 0.06, 0.32, 0.13, 0.014, 2), cer, [0, 0, 0.1]);
      for (let i = 0; i < n; i++)
        for (const z of [-1, 1]) {
          put(q, kv(0.05, 0.07, 0.022), noz, [(i - (n - 1) / 2) * 0.1, z * 0.185, 0.1]);
          put(q, kv(0.036, 0.022, 0.1), noz, [(i - (n - 1) / 2) * 0.1, z * 0.21, 0.05]);
        }
      put(
        q,
        pl(0, 0, n * 0.09, 0.22),
        label(
          cnv(900, 260, (c, w, h) => {
            c.fillStyle = '#1d1d20';
            c.fillRect(0, 0, w, h);
            txt(c, s, w / 2, h / 2, 150, '#cfcabb', { f: F.o, w: 600, max: w * 0.85 });
          }),
          { r: 0.45, b: 0, ba2: 0 }
        ),
        [0, 0, 0.1665]
      );
    };
  ic(-0.38, 0.3, 8, 'К580ВМ80');
  ic(0.62, 0.42, 6, 'К155ЛА3');
  ic(0.58, -0.06, 6, 'К565РУ3');
  // elektrolyty nastojato
  for (const [x, y, R, L, c] of [
    [-0.92, -0.16, 0.13, 0.44, '#2458a6'],
    [-0.62, -0.18, 0.13, 0.44, '#2458a6'],
    [-0.96, 0.52, 0.1, 0.32, '#b8431f']
  ] as const) {
    const q = sub(d, [x, y, 0.03], [PI / 2, 0, 0]);
    put(q, cyl(R, L, 0.03, { seg: 36 }), plast(c, { r: 0.28 }), [0, L / 2, 0]);
    put(q, cyl(R * 0.86, 0.02, 0.004, { seg: 30 }), alu, [0, L + 0.004, 0]);
    put(q, kv(0.02, 0.014, R * 1.5), dira, [0, L + 0.016, 0]);
    put(q, kv(R * 1.5, 0.014, 0.02), dira, [0, L + 0.016, 0]);
  }
  // odpory s proužky, tranzistory v plechovce
  for (let i = 0; i < 6; i++) {
    const q = sub(d, [-0.28 + i * 0.13, -0.24, 0.09], [0, 0, 0]);
    put(q, cyl(0.045, 0.24, 0.02, { seg: 18 }), M({ c: ['#c9a36c', '#a8c4cf', '#c98a5c'][i % 3], r: 0.4 }));
    for (const [k, c] of [
      [-0.06, '#a02818'],
      [0, '#20201e'],
      [0.06, '#d8a41e']
    ] as const)
      put(q, cyl(0.0465, 0.026, 0, { seg: 18 }), M({ c, r: 0.4 }), [0, k, 0]);
    for (const s of [-1, 1]) put(q, cyl(0.011, 0.1, 0, { seg: 8 }), noz, [0, s * 0.16, 0]);
  }
  for (const [x, y] of [
    [0.98, 0.1],
    [0.98, -0.18]
  ]) {
    const q = sub(d, [x, y, 0.03], [PI / 2, 0, 0]);
    put(q, rot('0 0, .115 0 .01, .115 .03 .01, .085 .04, .085 .16 .03, 0 .17', 30), mod(chrome, { c: '#c9c6b8', r: 0.22 }));
  }
  // červená kontrolka svítí
  put(d, sph(0.05, 20), M({ c: '#ff3a1c', r: 0.2, e: '#ff3418', ei: 1.4, d: 0 }), [-1.0, 0.18, 0.08]);
  // kovové úchyty v rozích a stojánek, ať karta nevisí ve vzduchu
  for (const s of [-1, 1]) {
    put(d, rbox(0.12, 0.34, 0.12, 0.02, 2), alu, [s * (W / 2 - 0.02), H / 2 - 0.2, 0]);
    sroub(d, [s * (W / 2 - 0.02), H / 2 - 0.2, 0.06], 0.035, steel, [PI / 2, 0, 0]);
  }
  return { g, v: { az: 24, el: 30, env: 1.2 } };
};

// ——— výkresy ———
type Kresba = (c: Ctx, w: number, h: number, q: string) => void;
/** Rozbalený výkres: oba konce stočené, na něm znak oboru a tužka. */
const vykres = (papir: string, rub: string, linka: string, tuzka: string, znak: Kresba, seed: number, o: any = {}) => {
  const g = grp(),
    D = 1.56,
    Wm = 1.9,
    R0 = 0.2,
    n1 = 1.35,
    n2 = 1.7,
    // délky: levý svitek, rovná část, pravý svitek
    L1 = TAU * n1 * R0 * 0.8,
    L2 = TAU * n2 * R0 * 0.8,
    L = L1 + Wm + L2,
    P = (s: number, off: number): [number, number] => {
      const x = s * L;
      if (x >= L1 && x <= L1 + Wm) {
        const u = x - L1 - Wm / 2;
        return [u, 0.012 + 0.02 * (1 + Math.cos(u * 4 + seed)) + off];
      }
      const lev = x < L1,
        k = lev ? 1 - x / L1 : (x - L1 - Wm) / L2,
        n = lev ? n1 : n2,
        R = R0 * (1 - 0.34 * k) - off,
        a = -PI / 2 + k * TAU * n,
        cx = (lev ? -1 : 1) * (Wm / 2),
        y0 = 0.012 + 0.02 * (1 + Math.cos((((lev ? -1 : 1) * Wm) / 2) * 4 + seed));
      return [cx + (lev ? -1 : 1) * Math.cos(a) * R, y0 + R0 + Math.sin(a) * R];
    },
    T = cnv(2300, 1100, (c, w, h) => {
      const X = (x: number) => (x / L) * w;
      c.fillStyle = papir;
      c.fillRect(0, 0, w, h);
      c.save();
      c.globalAlpha = 0.28;
      c.strokeStyle = linka;
      c.lineWidth = 2.5;
      for (let x = 0; x < w; x += 44) cara(c, x, 0, x, h);
      for (let y = 0; y < h; y += 44) cara(c, 0, y, w, y);
      c.restore();
      c.save();
      c.translate(X(L1), 0);
      const W = X(Wm);
      c.strokeStyle = linka;
      c.fillStyle = linka;
      c.lineJoin = c.lineCap = 'round';
      c.lineWidth = 9;
      c.strokeRect(34, 40, W - 68, h - 80);
      // razítko výkresu
      c.lineWidth = 6;
      c.strokeRect(W - 344, h - 210, 310, 170);
      cara(c, W - 344, h - 130, W - 34, h - 130);
      txt(c, 'ЧЕРТЁЖ', W - 189, h - 168, 58, linka, { f: F.o, w: 600, max: 280 });
      txt(c, '№ ' + (100 + seed * 17), W - 189, h - 85, 52, linka, { f: F.m });
      znak(c, W, h, linka);
      c.restore();
      age(c, w, h, seed, { st: 2, scr: 8, fade: 0.22, edge: 0.3, col: '#2a1a10' });
    }),
    list = (off: number) =>
      surf(
        (u, v) => {
          const [x, y] = P(u, off);
          return [x, y, (v - 0.5) * D];
        },
        150,
        6,
        { uv: (u, v) => [u, 1 - v] }
      );
  put(g, list(0.006), label(T, { b: 0, r: 0.7, d: 0.12, ...o }));
  put(g, list(-0.006), M({ c: rub, r: 0.85, va: 0.2, b: 5, bs: 6, ba: 0.06, d: 0.35, w: 0.3, wc: '#f4ead0', wm: 0 }));
  // tužka
  const t = sub(g, [0.42, 0.115, 0.56], [0, 0.22, 0]);
  osa(t, '0 -.55, .052 -.55 .004, .052 .4, .018 .53, 0 .53', M({ c: tuzka, r: 0.3, coat: 0.7, coatR: 0.1, d: 0.2 }), [0, 0, 0], 6);
  osa(t, '0 .395, .0525 .395, .0525 .4, .017 .535, 0 .535', wood('#d9ab72', '#b98548', { ps: [4, 20, 20] }), [0, 0, 0], 6);
  osa(t, '0 .52, .0185 .52, .002 .575', M({ c: '#201d1a', r: 0.4 }), [0, 0, 0], 12);
  osa(t, '0 -.62, .046 -.62 .015, .046 -.55, 0 -.55', M({ c: '#c4604c', r: 0.9 }), [0, 0, 0], 16);
  return { g, v: { az: 16, el: 50, env: 1.15, fil: 1.25 } };
};
I.v_cerv = () => {
  return vykres(
    '#a8281a',
    '#e6cfa8',
    '#ffe9c4',
    '#2f6f3c',
    (c, w, h, q) => {
      const x = w * 0.44,
        y = h * 0.47;
      c.lineWidth = 15;
      kolo(c, x, y, 330, 12, 0.4);
      c.save();
      c.globalAlpha = 0.9;
      c.fill();
      c.restore();
      c.lineWidth = 7;
      c.setLineDash([46, 16, 10, 16]);
      cara(c, x - 410, y, x + 410, y);
      cara(c, x, y - 400, x, y + 400);
      c.setLineDash([]);
      txt(c, '⌀ 120', x + 330, h * 0.14, 62, q, { f: F.m });
    },
    1
  );
};
I.v_zel = () => {
  return vykres(
    '#23663a',
    '#dfe0b8',
    '#f0f6c8',
    '#b5321c',
    (c, w, h, q) => {
      // náklaďák z boku
      const x = w * 0.5,
        y = h * 0.47;
      c.save();
      c.globalAlpha = 0.94;
      c.beginPath();
      for (const [a, b] of bod('-400 -170, 90 -170, 90 130, -400 130')) c.lineTo(x + a, y + b);
      c.closePath();
      c.fill();
      c.beginPath();
      for (const [a, b] of bod('120 -120, 270 -120, 330 -10, 420 20, 420 130, 120 130')) c.lineTo(x + a, y + b);
      c.closePath();
      c.fill();
      c.restore();
      c.fillStyle = '#23663a';
      c.beginPath();
      for (const [a, b] of bod('160 -84, 252 -84, 294 -8, 160 -8')) c.lineTo(x + a, y + b);
      c.fill();
      c.fillRect(x - 372, y - 70, 434, 16);
      for (const k of [-290, -130, 300]) {
        c.fillStyle = '#23663a';
        c.beginPath();
        c.arc(x + k, y + 140, 98, 0, TAU);
        c.fill();
        c.fillStyle = q;
        c.beginPath();
        c.arc(x + k, y + 140, 78, 0, TAU);
        c.arc(x + k, y + 140, 30, 0, TAU, true);
        c.fill();
      }
      c.lineWidth = 8;
      cara(c, x - 420, y + 292, x + 440, y + 292);
      cara(c, x - 420, y + 262, x - 420, y + 322);
      cara(c, x + 440, y + 262, x + 440, y + 322);
      txt(c, '7980', x, y - 270, 66, q, { f: F.m });
    },
    2
  );
};
I.v_modr = () => {
  return vykres(
    '#1c4c96',
    '#d5dde0',
    '#e2f1ff',
    '#d8a41e',
    (c, w, h, q) => {
      // žárovka s bleskem místo vlákna
      const x = w * 0.45,
        y = h * 0.42;
      c.lineWidth = 26;
      c.beginPath();
      c.arc(x, y, 262, PI * 0.78, PI * 2.22);
      c.lineTo(x + 118, y + 318);
      c.lineTo(x - 118, y + 318);
      c.closePath();
      c.stroke();
      c.lineWidth = 24;
      for (let i = 0; i < 3; i++) cara(c, x - 104, y + 362 + i * 42, x + 104, y + 350 + i * 42);
      blesk(c, x, y + 10, 1.75);
      c.fill();
      c.lineWidth = 14;
      for (let i = 0; i < 9; i++) {
        const a = PI + (i / 8) * PI;
        cara(c, x + Math.cos(a) * 312, y + Math.sin(a) * 312, x + Math.cos(a) * 384, y + Math.sin(a) * 384);
      }
    },
    3
  );
};
I.v_cern = () => {
  return vykres(
    '#25282c',
    '#c9c4b4',
    '#f2e4bc',
    '#c23a20',
    (c, w, h, q) => {
      // štít s hvězdou a zaměřovač
      const x = w * 0.45,
        y = h * 0.46;
      c.beginPath();
      c.moveTo(x, y - 372);
      c.bezierCurveTo(x + 130, y - 292, x + 230, y - 280, x + 312, y - 284);
      c.bezierCurveTo(x + 322, y + 60, x + 200, y + 262, x, y + 372);
      c.bezierCurveTo(x - 200, y + 262, x - 322, y + 60, x - 312, y - 284);
      c.bezierCurveTo(x - 230, y - 280, x - 130, y - 292, x, y - 372);
      c.lineWidth = 36;
      c.stroke();
      star(c, x, y - 6, 224, '#d8412a');
    },
    4
  );
};
I.v_zlat = () => {
  return vykres(
    '#d59a22',
    '#f0e2b4',
    '#3a1f0a',
    '#234f8a',
    (c, w, h, q) => {
      // atom
      const x = w * 0.45,
        y = h * 0.47;
      c.lineWidth = 28;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.ellipse(x, y, 385, 142, (i * PI) / 3 + PI / 6, 0, TAU);
        c.stroke();
      }
      c.beginPath();
      c.arc(x, y, 74, 0, TAU);
      c.fill();
      for (const [a, i] of [
        [0.6, 0],
        [2.5, 1],
        [4.3, 2]
      ]) {
        const f = (i * PI) / 3 + PI / 6,
          u = Math.cos(a) * 385,
          v = Math.sin(a) * 142;
        c.beginPath();
        c.arc(x + u * Math.cos(f) - v * Math.sin(f), y + u * Math.sin(f) + v * Math.cos(f), 40, 0, TAU);
        c.fill();
      }
    },
    5
  );
};
I.v_hvez = () => {
  return vykres(
    '#2b2159',
    '#cfc8dc',
    '#f4e8ff',
    '#d8a41e',
    (c, w, h, q) => {
      // hvězdná mapa: souhvězdí ve dvou kružnicích
      const x = w * 0.45,
        y = h * 0.47,
        r = rng(9);
      c.lineWidth = 12;
      for (const R of [395, 262, 128]) {
        c.beginPath();
        c.arc(x, y, R, 0, TAU);
        c.stroke();
      }
      c.lineWidth = 5;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        cara(c, x + Math.cos(a) * 128, y + Math.sin(a) * 128, x + Math.cos(a) * 395, y + Math.sin(a) * 395);
      }
      for (let i = 0; i < 110; i++) {
        const a = r() * TAU,
          R = Math.sqrt(r()) * 380;
        c.beginPath();
        c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r.f(3, 9), 0, TAU);
        c.fill();
      }
      const V = bod('-300 -90, -190 -170, -70 -140, 30 -60, 60 80, 230 110, 260 -50').map(([a, b]) => [x + a, y + b]);
      c.lineWidth = 13;
      c.strokeStyle = '#ffd24a';
      cara(c, ...V.flat(), V[3][0], V[3][1]);
      for (const [a, b] of V) star(c, a, b, 56, '#ffd24a');
    },
    6
  );
};

// ——— moduly ———
/** Zásuvný modul: plechová kazeta s čelem v barvě, okénkem a zlatým konektorem. */
const modul = (barva: string, svit: string, kresba: Kresba, napis: string) => {
  const g = grp(),
    a = sub(g, [0, 0.98, 0], [-0.16, 0, 0]),
    W = 1.46,
    H = 1.5,
    D = 0.52,
    ce = pmet(barva, { w: 0.55, ru: 0.05, va: 0.25 }),
    pl2 = mod(alu, { c: '#a4a8aa', r: 0.4, d: 0.6 });
  put(a, rbox(W, H, D, 0.05, 4), pl2);
  // žebra chladiče po stranách
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) put(a, kvh(0.09, 0.05, D * 0.9, 0.01), pl2, [s * (W / 2 + 0.03), -0.56 + i * 0.14, 0]);
  // barevné čelo
  put(a, rbox(W - 0.1, H - 0.1, 0.08, 0.035, 4), ce, [0, 0, D / 2 + 0.02]);
  // kulaté okénko se svítícím znakem
  const z = D / 2 + 0.062;
  put(a, tor(0.47, 0.055, 80, 14), mod(chrome, { c: '#d2cfc4', r: 0.2 }), [0, 0.16, z]);
  const T = cnv(1000, 1000, (c, w, h) => {
    c.fillStyle = '#12110f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = svit;
    c.lineCap = c.lineJoin = 'round';
    kresba(c, w, h, svit);
  });
  put(a, pl(0, 0, 0.94, 0.94), label(T, { r: 0.25, b: 0, ba2: 0, d: 0, coat: 0.7, coatR: 0.06 }), [0, 0.16, z + 0.002]);
  // štítek
  const S = cnv(1000, 230, (c, w, h) => {
    c.fillStyle = '#e4d9b8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a2420';
    c.lineWidth = 12;
    c.strokeRect(12, 12, w - 24, h - 24);
    txt(c, napis, w / 2, h * 0.54, 140, '#2a2420', { f: F.r, max: w * 0.88 });
    age(c, w, h, 7, { st: 1, scr: 8, fade: 0.25, edge: 0.3 });
  });
  put(a, rbox(0.94, 0.22, 0.02, 0.006, 2), label(S, { b: 0 }), [0, -0.5, z]);
  // kontrolky
  for (const x of [-0.56, 0.56]) {
    put(a, rot('0 0, .07 0 .01, .07 .02 .01, .05 .03, 0 .03', 24), chrome, [x, 0.56, z - 0.01], [PI / 2, 0, 0]);
    put(a, sph(0.048, 18), M({ c: svit, r: 0.2, e: svit, ei: 1.6, d: 0 }), [x, 0.56, z + 0.03]);
  }
  for (const x of [-1, 1]) sroub(a, [x * 0.56, -0.5, z - 0.006], 0.04, steel, [PI / 2, 0, 0]);
  // madlo nahoře
  put(a, tah('-.4 .74 0, -.4 .98 0, -.3 1.04 0, .3 1.04 0, .4 .98 0, .4 .74 0', 0.055, { rs: 14 }, 50), rubber('#26241f'));
  // zlatý konektor dole
  put(a, rbox(1.12, 0.2, 0.17, 0.02, 2), plast('#20201f'), [0, -H / 2 - 0.08, 0]);
  for (let i = 0; i < 13; i++) put(a, kv(0.05, 0.17, 0.02), mod(brass, { c: '#f3c14e', r: 0.2 }), [-0.48 + i * 0.08, -H / 2 - 0.09, 0.093]);
  return { g, v: { az: -24, el: 16, env: 1.2, fil: 1.3 } };
};
I.m_tempo = () => {
  return modul(
    '#b52c1a',
    '#ffb43a',
    (c, w, h, q) => {
      // tachometr
      c.lineWidth = 52;
      c.beginPath();
      c.arc(w / 2, h * 0.56, 330, PI * 0.86, PI * 2.14);
      c.stroke();
      c.lineWidth = 34;
      for (let i = 0; i < 7; i++) {
        const a = PI * 0.9 + (i / 6) * PI * 1.2;
        cara(c, w / 2 + Math.cos(a) * 270, h * 0.56 + Math.sin(a) * 270, w / 2 + Math.cos(a) * 205, h * 0.56 + Math.sin(a) * 205);
      }
      c.strokeStyle = c.fillStyle = '#ff5a2a';
      c.lineWidth = 48;
      cara(c, w / 2, h * 0.56, w * 0.73, h * 0.36);
      c.beginPath();
      c.arc(w / 2, h * 0.56, 62, 0, TAU);
      c.fill();
    },
    'ТЕМП'
  );
};
I.m_uspora = () => {
  return modul(
    '#2c7a42',
    '#8dff7a',
    (c, w, h) => {
      blesk(c, w * 0.4, h * 0.5, 3.2);
      c.fill();
      c.lineWidth = 60;
      cara(c, w * 0.76, h * 0.2, w * 0.76, h * 0.76);
      cara(c, w * 0.62, h * 0.62, w * 0.76, h * 0.78, w * 0.9, h * 0.62);
    },
    'ЭКОНОМ'
  );
};
I.m_vytezek = () => {
  return modul(
    '#2a5a9c',
    '#7fd8ff',
    (c, w, h) => {
      kolo(c, w * 0.42, h * 0.56, 300, 10, 0.42);
      c.fill();
      c.lineWidth = 66;
      c.strokeStyle = '#ffd24a';
      cara(c, w * 0.76, h * 0.13, w * 0.76, h * 0.41);
      cara(c, w * 0.62, h * 0.27, w * 0.9, h * 0.27);
    },
    'ВЫХОД'
  );
};

// ——— díl rakety: motor s tryskou ———
I.dil_rak = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [0, 0, 0]),
    // plášť trysky: opálený kov
    pl1 = M({ c: '#8b8f94', m: 1, r: 0.3, va: 0.35, b: 1, bs: 30, ba: 0.05, w: 0.4, wc: '#dfe3e6', d: 0.45, sc: 0.5 }),
    med = mod(copper, { c: '#c06a34', r: 0.28, d: 0.5 }),
    cer = pmet('#b02a1a', { w: 0.5, ru: 0.08 }),
    bil = pmet('#d8d4c4', { w: 0.5, ru: 0.1 });
  // zvon trysky (ústím dolů), hrdlo, spalovací komora, hlava
  put(a, rot('.98 .1, 1.0 .1 .01, .96 .3, .86 .56, .7 .82, .5 1.02, .3 1.14 .05, .26 1.2 .05', 96), pl1);
  put(a, rot('.95 .1, .92 .3, .82 .56, .66 .8, .46 1.0, .27 1.12', 96), M({ c: '#33241c', r: 0.7, va: 0.4 }));
  put(a, tor(0.985, 0.045, 100, 12), pl1, [0, 0.1, 0], [PI / 2, 0, 0]);
  for (const [y, R] of [
    [0.42, 0.915],
    [0.72, 0.785],
    [0.96, 0.57]
  ])
    put(a, tor(R, 0.036, 90, 10), med, [0, y, 0], [PI / 2, 0, 0]);
  // chladicí trubky po plášti
  for (let i = 0; i < 44; i++) {
    const f = (i / 44) * TAU;
    put(
      sub(a, [0, 0, 0], [0, f, 0]),
      tah('.985 .12 0, .945 .32 0, .85 .58 0, .69 .83 0, .5 1.02 0, .32 1.14 0', 0.026, { rs: 6 }, 16),
      i % 2 ? pl1 : med
    );
  }
  put(
    a,
    rot(
      '.24 1.16, .27 1.2 .03, .4 1.32 .05, .44 1.42 .05, .44 1.82 .03, .5 1.84 .015, .5 1.94 .015, .42 1.98 .06, .2 2.08 .05, .12 2.1, .12 2.2 .02, 0 2.2',
      72
    ),
    bil
  );
  for (let i = 0; i < 14; i++) sroub(sub(a, [0, 0, 0], [0, (i / 14) * TAU, 0]), [0.47, 1.94, 0], 0.028, steel);
  put(a, rot('.442 1.5, .45 1.5 .004, .45 1.62 .004, .442 1.62', 72), cer);
  // turbočerpadlo s potrubím a červenou krytkou
  const t = sub(a, [0.74, 1.46, 0.2]);
  osa(t, '0 -.3, .14 -.3 .03, .16 -.16 .03, .26 -.12 .04, .26 .1 .04, .16 .14 .03, .15 .3 .03, 0 .3', iron, [0, 0, 0], 44);
  osa(t, '0 .29, .165 .29 .02, .165 .42 .03, 0 .42', cer, [0, 0, 0], 32);
  put(a, tah('.74 1.62 .2, .74 1.86 .2, .6 2.1 .14, .34 2.18 .05, .08 2.16 0', 0.075, { rs: 16 }), steel);
  put(a, tah('.74 1.3 .2, .78 1.08 .24, .74 .92 .3, .56 .94 .3', 0.065, { rs: 16 }), med);
  put(a, tah('-.42 1.5 .1, -.62 1.46 .16, -.74 1.22 .22, -.78 .8 .26, -.74 .56 .3', 0.05, { rs: 14 }), steel);
  put(a, tah('-.4 1.72 .2, -.56 1.76 .3, -.6 1.94 .26, -.4 2.04 .16', 0.036, { rs: 12 }), copper);
  // vzpěry rámu
  for (const f of [0.4, 2.0, 3.6, 5.2]) {
    const q = sub(a, [0, 0, 0], [0, f, 0]);
    put(q, tah('.5 1.9 0, .92 2.26 0', 0.032, { rs: 8 }, 3), bil);
  }
  put(a, tor(0.92, 0.045, 90, 12), bil, [0, 2.26, 0], [PI / 2, 0, 0]);
  const T = cnv(900, 260, (c, w, h) => {
    c.fillStyle = '#d8d4c4';
    c.fillRect(0, 0, w, h);
    txt(c, 'РД-107', w / 2, h * 0.52, 190, '#a3271b', { f: F.r, max: w * 0.92 });
  });
  put(a, rot('.4465 1.63, .4465 1.8', 40, { a0: -0.62, arc: 1.24 }), label(T, { b: 0, d: 0.1 }));
  return { g, v: { az: 22, el: 14, env: 1.25, fil: 1.2 } };
};

// ——— družice ———
I.druzice = () => {
  const g = grp(),
    a = sub(g, [0, 1.12, 0], [0.16, 0.12, -0.2]),
    fol = M({ c: '#e2a83a', m: 1, r: 0.24, va: 0.3, b: 1, bs: 7, ba: 0.5, b2: 1, bs2: 22, ba2: 0.22, d: 0.2, sc: 0.2 }),
    ram2 = mod(alu, { c: '#c9ccce' });
  // tělo ve zlaté fólii
  put(a, rbox(0.72, 0.86, 0.72, 0.05, 10, { f: (x, y, z) => [x + 0.02 * Math.sin(y * 9 + z * 5), y, z + 0.02 * Math.sin(x * 8 + y * 6)] }), fol);
  for (const y of [-0.45, 0.45]) put(a, rbox(0.78, 0.06, 0.78, 0.015, 2), ram2, [0, y, 0]);
  // sluneční panely
  const T = cnv(800, 800, (c, w, h) => {
    c.fillStyle = '#d5dbe2';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const q = c.createLinearGradient(i * 200, j * 200, i * 200 + 200, j * 200 + 200);
        q.addColorStop(0, '#4f8df0');
        q.addColorStop(1, '#1d4bb0');
        c.fillStyle = q;
        c.fillRect(i * 200 + 9, j * 200 + 9, 182, 182);
        c.fillStyle = '#9fb8e0';
        c.fillRect(i * 200 + 66, j * 200 + 9, 5, 182);
        c.fillRect(i * 200 + 130, j * 200 + 9, 5, 182);
      }
  });
  for (const s of [-1, 1]) {
    const q = sub(a, [s * 0.36, 0.05, 0], [0.5, 0, 0]);
    osa(q, '0 -.06, .05 -.06, .05 .26, 0 .26', ram2, [s * 0.1, 0, 0], 18);
    put(q, rbox(0.86, 0.9, 0.035, 0.01, 2), ram2, [s * 0.68, 0, 0]);
    put(q, pl(0, 0, 0.8, 0.84), label(T, { r: 0.22, coat: 0.5, coatR: 0.08, b: 0, ba2: 0, d: 0 }), [s * 0.68, 0, 0.0195]);
  }
  // talíř antény nahoře
  const n = sub(a, [0, 0.5, 0.05], [0.55, 0, 0.12]);
  put(n, cyl(0.05, 0.2, 0.01, { seg: 18 }), ram2, [0, 0.06, 0]);
  put(n, rot('0 .16, .2 .18, .38 .26, .5 .38, .515 .385, .39 .25, .2 .16, 0 .14', 64), mod(alu, { c: '#e6e2d6', m: 0.2, r: 0.4 }));
  for (let i = 0; i < 3; i++) put(sub(n, [0, 0, 0], [0, (i * TAU) / 3, 0]), tah('.4 .28 0, .2 .46 0, 0 .56 0', 0.014, { rs: 6 }, 8), steel);
  put(n, cyl(0.06, 0.08, 0.02, { seg: 20 }), M({ c: '#b8341f', r: 0.35 }), [0, 0.56, 0]);
  // hvězda a čidla na čele
  const S = cnv(500, 500, (c, w, h) => star(c, w / 2, h / 2, 230, '#b8241a'));
  put(a, pl(0, 0, 0.42, 0.42), label(S, { tm: 2, b: 0, r: 0.4 }), [0, 0.08, 0.39]);
  for (const x of [-0.2, 0.2]) {
    put(a, cyl(0.07, 0.12, 0.012, { seg: 22 }), ram2, [x, -0.27, 0.4], [PI / 2, 0, 0]);
    put(a, sph(0.056, 18), M({ c: '#16263a', r: 0.05, coat: 1, coatR: 0.03 }), [x, -0.27, 0.455]);
  }
  // prutové antény
  for (const [x, z] of [
    [-0.3, -0.3],
    [0.3, -0.3],
    [0.3, 0.3]
  ])
    put(
      a,
      tah(
        [
          [x, -0.46, z],
          [x * 2.3, -1.0, z * 2.3]
        ],
        0.016,
        { rs: 7 },
        3
      ),
      chrome
    );
  // převozní kozlík
  const dr = wood('#8a5a30', '#4e2c14');
  for (const s of [-1, 1]) {
    put(
      g,
      tah(
        [
          [s * 0.5, 0, 0.42],
          [s * 0.2, 0.78, 0]
        ],
        rect(0.1, 0.1),
        {},
        2
      ),
      dr
    );
    put(
      g,
      tah(
        [
          [s * 0.5, 0, -0.42],
          [s * 0.2, 0.78, 0]
        ],
        rect(0.1, 0.1),
        {},
        2
      ),
      dr
    );
  }
  put(g, kvh(0.9, 0.09, 0.1), dr, [0, 0.3, 0.27]);
  return { g, v: { az: 14, el: 20, env: 1.3, fil: 1.3 } };
};

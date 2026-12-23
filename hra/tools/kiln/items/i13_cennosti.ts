// Cennosti, dárky a věci na výměnu.
import * as THREE from 'three';
import { I } from './reg';
import { M, mod, steel, brass, chrome, wood, leather, cloth, rubber, bake, paper, glass, liquid, label } from './mats';
import {
  geo,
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
  puv,
  cyl,
  sph,
  tor,
  cr,
  rect,
  cnv,
  txt,
  arcTxt,
  age,
  merge,
  move,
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
  type Geo,
  type Ctx
} from './kit';
import { lay } from './i04_zbrane';
import { vzorky } from './i12_odev2';

const zlato = M({ c: '#e3a93a', m: 1, r: 0.27, va: 0.25, sc: 0.5, wc: '#ffe39a', d: 0.45, dc: '#4a2606', b: 1, bs: 20, ba: 0.05 });
/** Tvar z SVG cesty: výplň a obrys. */
const tvar = (c: Ctx, d: string, vypln?: string | CanvasGradient, obrys?: string, sir = 6) => {
  const p = new Path2D(d);
  if (vypln) {
    c.fillStyle = vypln;
    c.fill(p);
  }
  if (obrys) {
    c.strokeStyle = obrys;
    c.lineWidth = sir;
    c.stroke(p);
  }
};
/** Rám z profilu [ven, výška][] kolem obdélníku W × H, v rozích pokosy. */
const ram = (W: number, H: number, P: P2[]) =>
  surf(
    (u, v) => {
      const s = Math.min(3, Math.floor(u * 4 + 1e-6)),
        f = u * 4 - s,
        k = v * (P.length - 1),
        i = Math.min(P.length - 2, Math.floor(k + 1e-6)),
        o = mix(P[i][0], P[i + 1][0], k - i),
        z = mix(P[i][1], P[i + 1][1], k - i),
        a = W / 2 + o,
        b = H / 2 + o;
      const [x, y] = [
        [mix(-a, a, f), -b],
        [a, mix(-b, b, f)],
        [mix(a, -a, f), b],
        [-a, mix(b, -b, f)]
      ][s];
      return [x, y, z];
    },
    48,
    P.length - 1,
    { cu: true, cr: 28 }
  );

I.ikona = () => {
  const g = grp(),
    a = sub(g, [0, 0, 0], [-0.1, 0, 0]),
    h = sub(a, [0, 1.19, 0]),
    W = 1.42,
    H = 1.86,
    kuze = '#b9793c',
    tma = '#3c1c0b';
  // zlatý podklad s vytlačenou svatozáří
  const Z = cnv(840, 1100, (c, w, hh) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, hh);
    c.translate(w / 2, 410);
    c.strokeStyle = '#ffffff';
    for (const [q, l] of [
      [262, 16],
      [228, 7]
    ]) {
      c.lineWidth = l;
      c.beginPath();
      c.arc(0, 0, q, 0, TAU);
      c.stroke();
    }
    for (let i = 0; i < 40; i++) {
      c.rotate(TAU / 40);
      c.beginPath();
      c.lineWidth = 7;
      c.moveTo(0, -150);
      c.lineTo(0, -222);
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(0, -245, 8, 0, TAU);
      c.fill();
    }
  });
  put(h, rbox(W + 0.06, H + 0.06, 0.08, 0.01), wood('#6b4020'), [0, 0, -0.03]);
  put(
    h,
    surf((u, v) => [(u - 0.5) * W, (v - 0.5) * H, 0.012], 2, 2),
    mod(zlato, { c: '#dda33a', r: 0.36, bt: Z, bta: 0.8, pat: 9, ps: 5, c2: '#8a5212', pa: 0.35, w: 0, sc: 0.8, d: 0.35 })
  );
  // malba: světec s bradou, žehnající ruka, kniha
  const T = cnv(840, 1100, (c, w, hh) => {
    c.save();
    c.translate(-30, 0);
    c.strokeStyle = '#7c1f12';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(450, 410, 278, 0, TAU);
    c.stroke();
    // spodní roucho a plášť
    tvar(c, 'M 120 1110 L 140 880 C 165 760 270 700 380 655 C 400 705 500 705 520 655 C 630 700 735 760 760 880 L 780 1110 Z', '#6d7440', tma, 7);
    for (const d of ['M 420 720 L 380 1100', 'M 452 730 L 440 1100', 'M 484 716 L 500 900', 'M 350 860 L 330 1100'])
      tvar(c, d, undefined, '#c3c47e', 9);
    tvar(c, 'M 380 655 C 270 700 165 760 140 880 L 120 1110 L 214 1110 C 222 1000 262 890 326 800 C 360 750 378 710 380 655 Z', '#7d4526', tma, 7);
    tvar(c, 'M 520 655 C 630 700 735 760 760 880 L 780 1110 L 300 1110 C 380 1010 470 880 500 760 C 512 715 520 690 520 655 Z', '#7d4526', tma, 7);
    for (const d of [
      'M 250 760 C 200 830 175 920 168 1100',
      'M 318 745 C 270 800 225 880 206 1000',
      'M 560 720 C 545 850 460 990 370 1100',
      'M 630 740 C 640 860 570 1000 470 1100',
      'M 700 800 C 730 900 700 1020 640 1100'
    ])
      tvar(c, d, undefined, '#c98a52', 11);
    tvar(c, 'M 520 655 C 520 690 512 715 500 760 C 470 880 380 1010 300 1110', undefined, '#efc458', 14);
    // vlasy, krk, obličej
    tvar(
      c,
      'M 336 430 C 318 380 322 300 372 262 C 410 232 490 232 528 262 C 578 300 582 380 564 430 C 560 470 548 490 530 500 L 370 500 C 352 490 340 470 336 430 Z',
      '#c9c0b0',
      tma,
      7
    );
    tvar(c, 'M 396 560 L 380 660 C 400 712 500 712 520 660 L 504 560 Z', '#8f5626');
    const G = c.createRadialGradient(440, 370, 20, 450, 400, 190);
    G.addColorStop(0, '#edbe7c');
    G.addColorStop(0.55, kuze);
    G.addColorStop(1, '#7e4518');
    tvar(c, 'M 354 400 C 346 290 396 236 450 236 C 504 236 554 290 546 400 C 544 480 514 556 450 576 C 386 556 356 480 354 400 Z', G, tma, 6);
    // vousy
    tvar(
      c,
      'M 356 430 C 362 520 372 610 450 690 C 528 610 538 520 544 430 C 532 496 510 520 484 508 C 466 496 434 496 416 508 C 390 520 368 496 356 430 Z',
      '#d6cebe',
      tma,
      5
    );
    for (const x of [-60, -36, -12, 12, 36, 60])
      tvar(c, `M ${450 + x} 545 C ${450 + x * 0.95} 590 ${450 + x * 0.6} 630 ${450 + x * 0.25} 668`, undefined, '#8d8474', 6);
    tvar(c, 'M 424 528 Q 450 520 476 528 Q 450 548 424 528 Z', '#a4452c');
    tvar(c, 'M 450 500 C 426 494 398 512 386 542 C 414 522 436 522 450 516 C 464 522 486 522 514 542 C 502 512 474 494 450 500 Z', '#e6dfd0', tma, 4);
    // nos, oči, obočí
    tvar(c, 'M 440 352 C 446 400 442 440 432 466 C 434 484 446 488 454 484 C 466 486 470 476 466 466', undefined, tma, 7);
    tvar(c, 'M 455 350 L 456 462', undefined, '#f6d398', 12);
    for (const s of [-1, 1]) {
      const x = 450 + s * 48;
      tvar(c, `M ${x - 34} 394 Q ${x} 364 ${x + 34} 394 Q ${x} 414 ${x - 34} 394 Z`, '#f0e2c2');
      c.fillStyle = '#1d0d05';
      c.beginPath();
      c.arc(x, 390, 13, 0, TAU);
      c.fill();
      tvar(c, `M ${x - 36} 394 Q ${x} 360 ${x + 36} 394`, undefined, tma, 9);
      tvar(c, `M ${x - 28} 418 Q ${x} 432 ${x + 28} 418`, undefined, '#7e4518', 5);
      tvar(c, `M ${x - s * 30} 354 Q ${x} 326 ${x + s * 42} 356`, undefined, '#e6dfd0', 17);
      tvar(c, `M ${x - s * 30} 362 Q ${x} 336 ${x + s * 42} 362`, undefined, tma, 5);
    }
    for (const y of [280, 302]) tvar(c, `M 404 ${y} Q 450 ${y - 16} 496 ${y}`, undefined, '#8a5220', 5);
    // kniha v levici
    c.save();
    c.translate(640, 950);
    c.rotate(-0.1);
    c.fillStyle = '#7c1f12';
    c.fillRect(-106, -138, 212, 276);
    c.fillStyle = '#e8b645';
    c.fillRect(-96, -130, 184, 260);
    c.strokeStyle = tma;
    c.lineWidth = 7;
    c.strokeRect(-96, -130, 184, 260);
    c.strokeRect(-74, -106, 140, 212);
    c.fillStyle = '#8f2417';
    c.fillRect(-13, -84, 18, 168);
    c.fillRect(-52, -34, 96, 18);
    for (const [x, y] of [
      [-56, -88],
      [48, -88],
      [-56, 88],
      [48, 88]
    ]) {
      c.fillStyle = '#23505a';
      c.beginPath();
      c.arc(x, y, 13, 0, TAU);
      c.fill();
    }
    c.restore();
    for (let i = 0; i < 4; i++) tvar(c, `M 516 ${900 + i * 36} L 566 ${896 + i * 34}`, undefined, tma, 34);
    for (let i = 0; i < 4; i++) tvar(c, `M 516 ${900 + i * 36} L 566 ${896 + i * 34}`, undefined, '#d99a58', 24);
    // žehnající pravice
    const prst = (d: string) => {
      tvar(c, d, undefined, tma, 40);
      tvar(c, d, undefined, '#d99a58', 29);
    };
    prst('M 262 900 L 232 850');
    prst('M 292 884 L 280 772');
    prst('M 326 882 L 330 764');
    prst('M 356 900 L 362 836');
    tvar(c, 'M 262 890 C 280 868 360 868 372 896 C 382 940 368 985 350 1000 L 288 1000 C 262 976 250 920 262 890 Z', '#d99a58', tma, 6);
    prst('M 262 916 L 338 922');
    tvar(c, 'M 268 992 L 366 992 L 382 1050 L 258 1050 Z', '#e8b645', tma, 6);
    c.restore();
    // opuš po kraji
    c.strokeStyle = '#8f2417';
    c.lineWidth = 34;
    c.strokeRect(17, 17, w - 34, hh - 34);
    c.strokeStyle = '#f0dfae';
    c.lineWidth = 6;
    c.strokeRect(38, 38, w - 76, hh - 76);
    age(c, w, hh, 14, { st: 0, scr: 60, fade: 0.2, edge: 0.35, holes: 5 });
  });
  put(
    h,
    surf((u, v) => [(u - 0.5) * W, (v - 0.5) * H, 0.017], 2, 2),
    M({ c: '#ffffff', tex: T, tm: 2, r: 0.42, coat: 0.45, coatR: 0.14, va: 0.12, pat: 9, ps: 7, c2: '#2a1206', pa: 0.35, d: 0.25 })
  );
  // rám: ořech a zlatá lišta
  put(
    h,
    ram(W, H, [
      [0.11, -0.08],
      [0.27, -0.08],
      [0.29, -0.05],
      [0.29, 0.06],
      [0.26, 0.1],
      [0.2, 0.12],
      [0.14, 0.1],
      [0.12, 0.075],
      [0.075, 0.07]
    ]),
    wood('#6f3f1d', '#2f1608', { coat: 0.4, coatR: 0.18, r: 0.45, w: 0.6, wc: '#b07c48', ps: [3, 3, 3], bs: [20, 20, 20] })
  );
  put(
    h,
    ram(W, H, [
      [0.085, 0.06],
      [0.08, 0.1],
      [0.05, 0.115],
      [0.02, 0.1],
      [-0.005, 0.05],
      [-0.012, 0.015]
    ]),
    mod(zlato, { w: 0.3, wc: '#7a3a18', wm: 0 })
  );
  return { g, v: { az: 15, el: 7 } };
};

I.deska = () => {
  const g = grp(),
    a = lay(g, -12, 0.03, 4),
    r = rng(8);
  // rentgen hrudníku: světlé kosti, tmavé plíce
  const T = cnv(1024, 1024, (c, w) => {
    const q = c.createRadialGradient(w / 2, w / 2, 60, w / 2, w / 2, w / 2);
    q.addColorStop(0, '#5d86a0');
    q.addColorStop(0.45, '#21435c');
    q.addColorStop(1, '#0d2032');
    c.fillStyle = q;
    c.fillRect(0, 0, w, w);
    const mlha = (d: string, col: string, sir: number, bl: number) => {
      c.filter = `blur(${bl}px)`;
      tvar(c, d, undefined, col, sir);
      c.filter = 'none';
    };
    // plíce
    c.filter = 'blur(22px)';
    c.fillStyle = 'rgba(4,14,26,.85)';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(w / 2 + s * 215, 520, 150, 350, -s * 0.12, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgba(150,196,214,.55)';
    c.beginPath();
    c.ellipse(590, 640, 130, 165, -0.5, 0, TAU);
    c.fill();
    c.filter = 'none';
    // klíční kosti, žebra, páteř
    for (const s of [-1, 1]) {
      const X = (x: number) => w / 2 + s * x;
      mlha(`M ${X(30)} 170 C ${X(150)} 130 ${X(260)} 175 ${X(400)} 120`, 'rgba(214,238,244,.85)', 30, 4);
      for (let i = 0; i < 9; i++) {
        const y = 175 + i * 78,
          k = 0.72 + 0.28 * Math.sin(((i + 1.2) / 10) * PI),
          d = `M ${X(34)} ${y} C ${X(150)} ${y - 52} ${X(330 * k)} ${y - 22} ${X(392 * k)} ${y + 88} C ${X(410 * k)} ${y + 150} ${X(330 * k)} ${y + 190} ${X(250 * k)} ${y + 205}`;
        mlha(d, `rgba(190,226,236,${0.62 - i * 0.025})`, 34, 5);
        mlha(d, 'rgba(236,250,252,.75)', 7, 2);
      }
    }
    for (let i = 0; i < 14; i++) {
      const y = 70 + i * 66;
      c.filter = 'blur(3px)';
      c.fillStyle = 'rgba(214,238,244,.78)';
      c.beginPath();
      c.roundRect(w / 2 - 38, y, 76, 48, 16);
      c.fill();
      c.fillStyle = 'rgba(150,196,214,.8)';
      c.fillRect(w / 2 - 9, y + 6, 18, 36);
    }
    c.filter = 'none';
    // drážky
    c.lineWidth = 2;
    for (let i = 0; i < 74; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.28)';
      c.beginPath();
      c.arc(w / 2, w / 2, 178 + i * 4.3, 0, TAU);
      c.stroke();
    }
    // střed popsaný inkoustem
    c.fillStyle = 'rgba(225,233,226,.34)';
    c.beginPath();
    c.arc(w / 2, w / 2, 160, 0, TAU);
    c.fill();
    arcTxt(c, 'буги-вуги', w / 2, w / 2, 112, 66, '#c9281c', { f: F.c, w: 700, a: 0 });
    arcTxt(c, '78 об/мин', w / 2, w / 2, 112, 46, '#c9281c', { f: F.c, w: 700, a: 0, inn: true });
  });
  const B = cnv(1024, 1024, (c, w) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 46; i++) {
      c.strokeStyle = 'rgba(0,0,0,.75)';
      c.lineWidth = 3.2;
      c.beginPath();
      c.arc(w / 2, w / 2, 180 + i * 6.9, 0, TAU);
      c.stroke();
    }
  });
  const kraj = Array.from({ length: 13 }, () => r.f(-0.012, 0.012)),
    vlna = (x: number, y: number) =>
      0.05 * ss(0.5, 1.1, x * 0.8 + y * 0.7) + 0.035 * ss(0.5, 1.05, -x * 0.9 - y * 0.35) + 0.012 * Math.sin(x * 4 + y * 2);
  put(
    a,
    surf(
      (u, v) => {
        const t = -u * TAU,
          k = (u * 13) % 13,
          e = mix(kraj[Math.floor(k) % 13], kraj[(Math.floor(k) + 1) % 13], k % 1),
          q = mix(0.035, 1 + e, v),
          x = Math.sin(t) * q,
          y = Math.cos(t) * q;
        return [x, y, 0.012 + vlna(x, y)];
      },
      120,
      34,
      {
        cu: true,
        th: 0.014,
        cr: 40,
        uv: (u, v) => {
          const q = mix(0.035, 1, v) * 0.495;
          return [0.5 + Math.sin(-u * TAU) * q, 0.5 + Math.cos(-u * TAU) * q];
        }
      }
    ),
    M({ c: '#ffffff', tex: T, tm: 1, bt: B, bta: 0.35, r: 0.2, coat: 0.7, coatR: 0.07, va: 0.05, d: 0.08, sc: 0.35, wc: '#cfe2ea' })
  );
  return { g, v: { az: 0, el: 58, ground: '#9fb0ba' } as any };
};

I.zlato = () => {
  const g = grp(),
    r = rng(21);
  // líc: věnec, číslo, hvězda
  const kr = (c: Ctx, w: number, sv: string, tm: string) => {
    c.fillStyle = tm;
    c.fillRect(0, 0, w, w);
    c.strokeStyle = c.fillStyle = sv;
    c.lineWidth = 34;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.455, 0, TAU);
    c.stroke();
    for (let i = 0; i < 60; i++) {
      c.beginPath();
      c.arc(w / 2 + Math.cos((i / 60) * TAU) * w * 0.405, w / 2 + Math.sin((i / 60) * TAU) * w * 0.405, 5, 0, TAU);
      c.fill();
    }
    txt(c, '10', w / 2, w * 0.47, w * 0.4, sv, { f: F.c, w: 700 });
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const t = PI / 2 - s * (0.3 + i * 0.25);
        c.save();
        c.translate(w / 2 + Math.cos(t) * w * 0.325, w / 2 + Math.sin(t) * w * 0.325);
        c.rotate(t - s * 0.6);
        c.beginPath();
        c.ellipse(0, 0, 26, 11, 0, 0, TAU);
        c.fill();
        c.restore();
      }
    arcTxt(c, 'РУБЛЕЙ', w / 2, w / 2, w * 0.31, w * 0.105, sv, { f: F.c, w: 700, a: 0 });
  };
  const C = cnv(512, 512, (c, w) => kr(c, w, '#ffffff', '#eaa25c')),
    B = cnv(512, 512, (c, w) => kr(c, w, '#ffffff', '#303030')),
    lic = mod(zlato, { m: 0.72, c: '#ffcf52', tex: C, tm: 1, bt: B, bta: 0.55, r: 0.3, d: 0.3 }),
    hrana = mod(zlato, { m: 0.75, c: '#f6ba46', b: 14, bs: 1, ba: 0, d: 0.35 }),
    R = 0.36,
    te = lathe(
      [
        [0, -0.029],
        [R - 0.01, -0.029],
        [R, -0.02],
        [R, 0.02],
        [R - 0.01, 0.029],
        [0, 0.029]
      ],
      { seg: 34 }
    ),
    vr = (s: number) =>
      surf((u, v) => [Math.sin(-u * TAU * s) * v * (R - 0.008), s * 0.031, -Math.cos(-u * TAU * s) * v * (R - 0.008)], 30, 1, {
        cu: true,
        uv: (u, v) => [0.5 + 0.5 * v * Math.sin(-u * TAU * s), 0.5 + 0.5 * v * Math.cos(-u * TAU * s)]
      }),
    hor = vr(1),
    dol = vr(-1);
  const E: Geo[] = [],
    L: Geo[] = [];
  const mince = (p: P3, nx: number, nz: number, sk: number, ot: number) => {
    // osa mince se kloní o sk ve směru [nx, nz]
    const q = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(nz, 0, -nx).normalize(), sk)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ot)),
      m = new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1));
    E.push(te.clone().applyMatrix4(m));
    L.push(hor.clone().applyMatrix4(m), dol.clone().applyMatrix4(m));
  };
  // hromada po patrech, pod ní výplň
  put(
    g,
    lathe(
      [
        [0, 0],
        [0.96, 0],
        [0.7, 0.3, 0.05],
        [0.34, 0.66, 0.1],
        [0, 0.8]
      ],
      { seg: 40 }
    ),
    mod(zlato, { c: '#a9731f', r: 0.5 })
  );
  for (const [q, y, n, sk] of [
    [1.04, 0.05, 11, 0.16],
    [0.86, 0.2, 10, 0.46],
    [0.66, 0.4, 8, 0.56],
    [0.45, 0.6, 6, 0.56],
    [0.23, 0.77, 4, 0.44],
    [0.03, 0.88, 1, 0.12]
  ])
    for (let i = 0; i < n; i++) {
      const t = ((i + r.f(-0.2, 0.2)) / n) * TAU + q * 3,
        d = q + r.f(-0.05, 0.05);
      mince(
        [Math.sin(t) * d, y + r.f(0, 0.05), Math.cos(t) * d],
        Math.sin(t) + r.f(-0.3, 0.3),
        Math.cos(t) + r.f(-0.3, 0.3),
        sk + r.f(-0.12, 0.12),
        r.f(-0.5, 0.5)
      );
    }
  // komínek, odkutálená a jedna opřená o hromadu
  for (let i = 0; i < 8; i++) mince([-1.0 + r.f(-0.03, 0.03), 0.03 + i * 0.058, 0.92 + r.f(-0.03, 0.03)], 0, 1, 0, r.f(-1, 1));
  mince([1.12, 0.03, 0.98], 0, 1, 0, -0.5);
  mince([0.3, 0.35, 1.3], 0.1, 1, 1.12, 0.1);
  put(g, merge(E), hrana);
  put(g, merge(L), lic);
  return { g, v: { az: 0, el: 30, ground: '#c9a052', env: 1.35, fil: 1.6 } as any };
};

I.dolary = () => {
  const g = grp(),
    a = lay(g, 24, 0),
    r = rng(4),
    ze = '#2c5a3e';
  // vymyšlená bankovka: rozeta místo portrétu
  const T = cnv(1400, 620, (c, w, h) => {
    c.fillStyle = '#d5dcbf';
    c.fillRect(0, 0, w, h);
    c.fillStyle = ze;
    c.fillRect(28, 28, w - 56, h - 56);
    c.fillStyle = '#d5dcbf';
    c.fillRect(92, 92, w - 184, h - 184);
    // vlnky rámu
    c.lineWidth = 4;
    c.strokeStyle = '#d5dcbf';
    for (const [y, f] of [
      [60, 0],
      [60, PI],
      [h - 60, 0],
      [h - 60, PI]
    ]) {
      c.beginPath();
      for (let x = 40; x < w - 40; x += 6) c.lineTo(x, y + Math.sin(x / 15 + f) * 20);
      c.stroke();
    }
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(60,110,76,.45)';
    for (let i = 0; i < 22; i++) {
      c.beginPath();
      for (let x = 92; x < w - 92; x += 10) c.lineTo(x, 110 + i * 19 + Math.sin(x / 40 + i * 0.7) * 8);
      c.stroke();
    }
    // rozeta s dolarem
    c.fillStyle = '#e4e9d2';
    c.beginPath();
    c.ellipse(w / 2, h / 2, 215, 236, 0, 0, TAU);
    c.fill();
    c.strokeStyle = ze;
    for (let i = 0; i < 26; i++) {
      c.lineWidth = 3;
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate((i / 26) * PI);
      c.beginPath();
      c.ellipse(0, 0, 208, 96, 0, 0, TAU);
      c.stroke();
      c.restore();
    }
    c.fillStyle = '#e4e9d2';
    c.beginPath();
    c.arc(w / 2, h / 2, 104, 0, TAU);
    c.fill();
    c.lineWidth = 10;
    c.stroke();
    txt(c, '$', w / 2, h / 2 + 8, 210, ze, { f: F.c, w: 700 });
    for (const s of [-1, 1]) txt(c, '100', w / 2 + s * 385, h * 0.5, 190, ze, { f: F.c, w: 700, st: '#e4e9d2', sw: 12 });
    for (const x of [130, w - 130])
      for (const y of [84, h - 84]) {
        c.fillStyle = ze;
        c.beginPath();
        c.ellipse(x, y, 104, 58, 0, 0, TAU);
        c.fill();
        txt(c, '100', x, y + 4, 86, '#e4e9d2', { f: F.c, w: 700 });
      }
    txt(c, 'DOLLARS', w / 2 + 385, h * 0.74, 56, ze, { f: F.c, w: 700, max: 250 });
    txt(c, 'B 0419873 K', w / 2 - 385, h * 0.27, 50, '#a03a24', { f: F.m, b: true });
    age(c, w, h, 6, { st: 2, scr: 0, fade: 0.25, edge: 0.35, fold: 2 });
  });
  const W = 2.1,
    H = 0.93,
    X0 = 0.36,
    // gumička stáhne svazek, konce se rozevřou
    zv = (x: number, k: number) =>
      mix(0.03, 0.4, k) * (1 - 0.26 * Math.exp(-(((x - X0) / 0.2) ** 2))) + (0.05 + 0.13 * k * k) * ss(0.35, 1.15, Math.abs(x - X0) * 0.9);
  const pa = paper('#cfd3b4', { b: 7, bs: 60, ba: 0.2, w: 0, d: 0.35 }),
    n = 11;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1),
      dx = i === n - 1 ? 0 : r.f(-0.05, 0.05),
      dy = i === n - 1 ? 0 : r.f(-0.028, 0.028),
      ro = i === n - 1 ? 0 : r.f(-0.02, 0.02);
    put(
      a,
      surf(
        (u, v) => {
          const x0 = (u - 0.5) * W,
            y0 = (v - 0.5) * H,
            x = x0 + dx - y0 * ro,
            y = y0 + dy + x0 * ro;
          return [x, y, zv(x, k) + 0.012 * Math.sin(y0 * 5 + i) * ss(0.4, 1, Math.abs(x0))];
        },
        30,
        6,
        { th: 0.03 }
      ),
      i === n - 1 ? mod(pa, { c: '#ffffff', tex: T, tm: 1 }) : mod(pa, { c: i % 3 ? '#c6ccaa' : '#a9b790' })
    );
  }
  // jedna vyklouzlá bankovka
  put(
    a,
    surf(
      (u, v) => {
        const x = (u - 0.5) * W,
          y = (v - 0.5) * H;
        return [x, y, zv(x, 0.86) + 0.006];
      },
      30,
      6,
      { th: 0.012 }
    ),
    mod(pa, { c: '#ffffff', tex: T, tm: 1 }),
    [-0.12, -0.05, 0],
    [0, 0, -0.13]
  );
  // gumička dvakrát dokola
  const gu = rubber('#b8452b', { r: 0.5, coat: 0.2, d: 0.15 });
  for (const [o, s] of [
    [-0.045, 0.05],
    [0.05, -0.04]
  ])
    put(
      a,
      sweep(
        rect(H + 0.1, zv(X0, 1) + 0.03, 0.3)
          .flatMap((p, i, P) => {
            const q = P[(i + 1) % P.length];
            return [0, 0.25, 0.5, 0.75].map(t => [mix(p[0], q[0], t), mix(p[1], q[1], t)] as P2);
          })
          .map(([y, z]) => [X0 + o + (s * y) / H, y, z + zv(X0, 1) / 2 + 0.005] as P3),
        rect(0.06, 0.028, 0.45),
        { closed: true, up: [1, 0, 0], tw: () => PI / 2 }
      ),
      gu
    );
  return { g, v: { az: 0, el: 42 } };
};

I.vonavka = () => {
  const g = grp();
  // hranatý flakon: silné sklo, uvnitř jantarová voňavka
  put(g, rbox(1.16, 1.2, 0.56, 0.07, 6), glass('#f4f3ea', { r: 0.02 }), [0, 0.62, 0]);
  put(g, rbox(0.98, 0.86, 0.38, 0.06, 5), liquid([0.35, 1.5, 5.2], { c: '#ffdf9a' }), [0, 0.57, 0]);
  // broušené hrany
  for (const x of [-1, 1])
    for (const z of [-1, 1]) put(g, cyl(0.03, 1.02, 0.02, { seg: 6 }), glass('#ffffff', { r: 0.01 }), [x * 0.555, 0.62, z * 0.255]);
  // etiketa se šeříkem
  const T = cnv(760, 860, (c, w, h) => {
    c.fillStyle = '#efe0b8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#8c1f2c';
    c.fillRect(26, 26, w - 52, h - 52);
    c.strokeStyle = '#e6b64a';
    c.lineWidth = 12;
    c.strokeRect(50, 50, w - 100, h - 100);
    c.lineWidth = 5;
    c.strokeRect(72, 72, w - 144, h - 144);
    const r = rng(3);
    tvar(c, `M ${w / 2 - 10} 470 C ${w / 2 - 10} 420 ${w / 2} 360 ${w / 2} 300`, undefined, '#6f9a4a', 14);
    for (const s of [-1, 1])
      tvar(
        c,
        `M ${w / 2} 440 C ${w / 2 + s * 60} 350 ${w / 2 + s * 170} 360 ${w / 2 + s * 190} 400 C ${w / 2 + s * 140} 470 ${w / 2 + s * 60} 480 ${w / 2} 440 Z`,
        '#7fa851',
        '#4a6d2c',
        5
      );
    for (let i = 0; i < 70; i++) {
      const k = r(),
        x = w / 2 + r.f(-1, 1) * 92 * Math.sin(cl(k + 0.12) * PI * 0.62) * 1.05,
        y = 120 + k * 270;
      c.fillStyle = r.pick(['#c9a4e0', '#a878cc', '#e4cdf2', '#8f5bb8']);
      for (let q = 0; q < 4; q++) {
        c.beginPath();
        c.arc(x + Math.cos(q * 1.57 + i) * 11, y + Math.sin(q * 1.57 + i) * 11, 10, 0, TAU);
        c.fill();
      }
    }
    txt(c, 'СИРЕНЬ', w / 2, h * 0.66, 128, '#f0c860', { f: F.c, w: 700, max: 540 });
    txt(c, 'ДУХИ', w / 2, h * 0.8, 84, '#f0c860', { f: F.c, w: 700, sp: 14 });
  });
  put(
    g,
    surf((u, v) => [(u - 0.5) * 0.7, (v - 0.5) * 0.78, 0], 2, 2),
    label(T, { r: 0.45, coat: 0.3, coatR: 0.2, b: 1, bs: 40, ba: 0.05 }),
    [0, 0.6, 0.286]
  );
  // hrdlo, zlatý límec, zátka
  put(g, cyl(0.2, 0.09, 0.015, { seg: 50 }), zlato, [0, 1.26, 0]);
  put(g, cyl(0.16, 0.1, 0.01, { seg: 50 }), zlato, [0, 1.34, 0]);
  put(
    g,
    lathe(
      [
        [0, 1.38],
        [0.17, 1.38, 0.02],
        [0.27, 1.5, 0.02],
        [0.27, 1.72, 0.03],
        [0.17, 1.86, 0.02],
        [0, 1.88]
      ],
      { seg: 8, cr: 20 }
    ),
    M({ c: '#7c1522', r: 0.12, coat: 0.9, coatR: 0.03, va: 0.1, d: 0.1 }),
    [0, 0, 0],
    [0, PI / 8, 0]
  );
  // šňůrka a střapec
  const hd = M({ c: '#c22a35', r: 0.55, sh: 0.5, shc: '#ff9c9c', b: 14, bs: 60, ba: 0.4, d: 0.15 }),
    kr = Array.from({ length: 28 }, (_, i) => [Math.sin((i / 28) * TAU) * 0.2, 1.335 + 0.01 * Math.sin(i), Math.cos((i / 28) * TAU) * 0.2] as P3);
  put(g, rope(kr, 0.028, { closed: true, n: 3 }), hd);
  put(
    g,
    rope(
      cr(
        [
          [0.12, 1.335, 0.17],
          [0.28, 1.3, 0.3],
          [0.44, 1.12, 0.35],
          [0.5, 0.92, 0.36]
        ],
        24
      ),
      0.026,
      { n: 3 }
    ),
    hd
  );
  const s = sub(g, [0.5, 0.84, 0.37], [0.06, 0, 0.04]);
  put(s, sph(0.085, 22), hd, [0, 0.05, 0]);
  put(s, tor(0.062, 0.018, 24, 8), zlato, [0, -0.03, 0], [PI / 2, 0, 0]);
  const r = rng(9);
  put(
    s,
    merge(
      Array.from({ length: 46 }, (_, i) => {
        const t = (i / 46) * TAU * 5,
          q = 0.02 + 0.045 * Math.sqrt(i / 46),
          l = r.f(0.48, 0.56);
        return sweep(
          cr(
            [
              [Math.sin(t) * q, -0.02, Math.cos(t) * q],
              [Math.sin(t) * q * 1.7, -0.2, Math.cos(t) * q * 1.5],
              [Math.sin(t) * q * 2.1 + r.f(-0.01, 0.01), -l, Math.cos(t) * q * 1.7]
            ],
            8
          ),
          0.013,
          { rs: 5 }
        );
      })
    ),
    hd
  );
  return { g, v: { az: 16, el: 13, q: 1.7, ground: '#c9b48a' } as any };
};

I.sputnik = () => {
  const g = grp(),
    C = new THREE.Vector3(0.5, 1.42, 0.1),
    R = 0.52,
    // osa letu doprava nahoru, antény míří dozadu
    A = new THREE.Vector3(0.84, 0.34, 0.42).normalize(),
    E1 = new THREE.Vector3(0, 1, 0).cross(A).normalize(),
    E2 = A.clone().cross(E1),
    lesk = mod(chrome, { c: '#dfe2e4', r: 0.1, d: 0.12, sc: 0.35 }),
    na = (o: THREE.Object3D, d: THREE.Vector3) => o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  put(g, sph(R, 64), lesk, C.toArray() as P3);
  // příruba se šrouby kolem rovníku
  const p = sub(g, C.toArray() as P3);
  na(p, A);
  for (const y of [-0.02, 0.02]) put(p, tor(R + 0.004, 0.017, 90, 10), lesk, [0, y, 0], [PI / 2, 0, 0]);
  put(
    p,
    merge(
      Array.from({ length: 30 }, (_, i) => move(sph(0.017, 8), [Math.sin((i / 30) * TAU) * (R + 0.022), 0, Math.cos((i / 30) * TAU) * (R + 0.022)]))
    ),
    steel
  );
  // čtyři antény s patkami
  for (let i = 0; i < 4; i++) {
    const t = PI / 4 + (i * PI) / 2,
      s = E1.clone().multiplyScalar(Math.cos(t)).addScaledVector(E2, Math.sin(t)),
      n = A.clone().multiplyScalar(0.42).addScaledVector(s, 0.9).normalize(),
      b = C.clone().addScaledVector(n, R * 0.98),
      d = A.clone().multiplyScalar(-Math.cos(0.56)).addScaledVector(s, Math.sin(0.56)).normalize(),
      k = sub(g, b.toArray() as P3);
    na(k, n);
    put(k, cyl(0.085, 0.04, 0.01, { seg: 28 }), lesk);
    const u = sub(g, b.clone().addScaledVector(n, 0.03).toArray() as P3);
    na(u, d);
    put(u, sph(0.052, 18), lesk);
    put(u, cyl(0.05, 0.26, 0.01, { r2: 0.036, seg: 20 }), lesk, [0, 0.12, 0]);
    put(u, cyl(0.032, 1.5, 0.008, { r2: 0.021, seg: 14 }), lesk, [0, 0.95, 0]);
    put(u, sph(0.036, 12), lesk, [0, 1.7, 0]);
  }
  // podstavec ze dřeva s prohnutou tyčí a štítkem
  const dr = wood('#5a2a16', '#28100a', { coat: 0.7, coatR: 0.08, r: 0.35, w: 0.35, ps: [1.2, 8, 8] });
  put(g, rbox(1.36, 0.13, 0.82, 0.025, 4), dr, [0.18, 0.065, 0.05]);
  put(g, rbox(1.1, 0.15, 0.6, 0.03, 4), dr, [0.18, 0.2, 0.05]);
  put(g, cyl(0.12, 0.05, 0.015, { seg: 36 }), lesk, [0.18, 0.3, 0.02]);
  put(
    g,
    sweep(
      cr(
        [
          [0.18, 0.3, 0.02],
          [0.2, 0.5, 0.02],
          [0.33, 0.75, 0.04],
          [0.47, 0.98, 0.09]
        ],
        30
      ),
      0.045,
      { rs: 16, s: t => 1.1 - 0.35 * t }
    ),
    lesk
  );
  const T = cnv(1000, 200, (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a1606';
    c.lineWidth = 8;
    c.strokeRect(16, 16, w - 32, h - 32);
    txt(c, 'СПУТНИК · 1957', w / 2, h * 0.53, 124, '#2a1606', { f: F.o, w: 600, max: w * 0.86, sp: 6 });
  });
  put(
    g,
    puv(rbox(0.84, 0.17, 0.02, 0.006), 0, 1, [-0.42, -0.085, 0.42, 0.085]),
    mod(brass, { c: '#e0b04c', tex: T, tm: 1, d: 0.2, w: 0 }),
    [0.18, 0.2, 0.36]
  );
  return { g, v: { az: 8, el: 11, env: 1.25 } as any };
};

I.medaile = () => {
  const g = grp(),
    a = lay(g, -7, 0.06),
    // cíp hvězdy jako dvě plošky s hřebenem
    cip = (n: number, R1: number, R0: number, h: number, z: number, ot = 0) => {
      const p: number[] = [],
        b = (k: number, q: number, y: number): P3 => [Math.sin((k * PI) / n + ot) * q, Math.cos((k * PI) / n + ot) * q, y];
      for (let k = 0; k < 2 * n; k++) {
        const V = [b(k, k % 2 ? R0 : R1, z), b(k + 1, k % 2 ? R1 : R0, z)];
        p.push(0, 0, z + h, ...V[1], ...V[0]);
        // bok k podložce
        const D = V.map(([x, y]) => [x, y, z - 0.05]);
        p.push(...V[0], ...V[1], ...D[0], ...V[1], ...D[1], ...D[0]);
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
      q.computeVertexNormals();
      return q;
    },
    s = sub(a, [0, -0.46, 0.05]),
    str = mod(steel, { c: '#d8d8d4', r: 0.24, ru: 0, d: 0.4, sc: 0.5 });
  // stříbrné paprsky mezi cípy, zlatá hvězda, smaltovaný střed
  for (let i = 0; i < 5; i++)
    for (let k = -3; k <= 3; k++) {
      const t = ((i + 0.5) / 5) * TAU + k * 0.105,
        l = 0.72 - 0.05 * Math.abs(k),
        q = sub(s, [0, 0, 0], [0, 0, -t]);
      put(q, move(cyl(0.05, l, 0.004, { r2: 0.03, seg: 4 }), [0, l / 2, 0], [0, PI / 4, 0]), str, [0, 0, 0.0], [0, 0, 0], [0.9, 1, 0.8]);
    }
  put(s, cip(5, 0.98, 0.42, 0.2, 0.05), mod(zlato, { r: 0.2, b: 1, bs: 60, ba: 0.02, d: 0.3 }));
  const T = cnv(700, 700, (c, w) => {
    c.fillStyle = '#a3171c';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#f1ead6';
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.29, 0, TAU);
    c.fill();
    c.strokeStyle = '#e2ab3c';
    c.lineWidth = 16;
    c.stroke();
    arcTxt(c, 'ЗА ЗАСЛУГИ', w / 2, w / 2, w * 0.385, 88, '#f3cf6a', { f: F.o, w: 700, a: 0, sp: 8 });
    c.fillStyle = '#c98d20';
    for (const q of [-1, 1]) {
      c.save();
      c.translate(w / 2, w / 2);
      // vavřínová větvička
      c.strokeStyle = '#c98d20';
      c.lineWidth = 9;
      c.beginPath();
      c.arc(0, -8, 118, PI / 2 + q * 0.1, PI / 2 - q * 2.1, q > 0);
      c.stroke();
      for (let i = 0; i < 7; i++)
        for (const o of [-1, 1]) {
          const t = PI / 2 - q * (0.3 + i * 0.27);
          c.save();
          c.translate(Math.cos(t) * (118 + o * 17), -8 + Math.sin(t) * (118 + o * 17));
          c.rotate(t - q * (PI / 2 - o * q * 0.0) + o * 0.5);
          c.beginPath();
          c.ellipse(0, 0, 25, 10, 0, 0, TAU);
          c.fill();
          c.restore();
        }
      c.restore();
    }
    c.fillStyle = '#a3171c';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const q = i % 2 ? 26 : 66,
        t = (i / 10) * TAU;
      c.lineTo(w / 2 + Math.sin(t) * q, w / 2 - 10 - Math.cos(t) * q);
    }
    c.fill();
  });
  put(
    s,
    lathe(
      [
        [0, 0.1],
        [0.4, 0.1],
        [0.4, 0.2, 0.02],
        [0.37, 0.235, 0.015],
        [0.345, 0.21]
      ],
      { seg: 70 }
    ),
    zlato,
    [0, 0, 0],
    [PI / 2, 0, 0]
  );
  put(
    s,
    surf((u, v) => [Math.sin(-u * TAU) * v * 0.352, Math.cos(-u * TAU) * v * 0.352, 0.235 - 0.02 * v * v], 60, 6, {
      cu: true,
      uv: (u, v) => [0.5 + 0.5 * v * Math.sin(-u * TAU), 0.5 + 0.5 * v * Math.cos(-u * TAU)]
    }),
    M({ c: '#ffffff', tex: T, tm: 1, r: 0.2, coat: 0.9, coatR: 0.04, va: 0.05, d: 0.12 })
  );
  // ouško, kroužek, pětiúhelná stužka
  put(s, tor(0.07, 0.022, 26, 10), zlato, [0, 0.99, 0.05], [0, PI / 2, 0]);
  put(a, tor(0.115, 0.022, 36, 10), zlato, [0, 0.6, 0.08], [0.25, 0, 0]);
  const B = cnv(512, 512, (c, w) => {
    c.fillStyle = '#a81d22';
    c.fillRect(0, 0, w, w);
    for (const [x, q, col] of [
      [0.1, 0.07, '#e9bf4a'],
      [0.83, 0.07, '#e9bf4a'],
      [0.44, 0.12, '#e9bf4a'],
      [0.485, 0.03, '#23436e']
    ] as const) {
      c.fillStyle = col;
      c.fillRect(w * x, 0, w * q, w);
    }
  });
  const st = M({
    c: '#ffffff',
    tex: B,
    tm: 1,
    r: 0.5,
    sh: 0.45,
    shc: '#ffd9c0',
    b: 14,
    bs: 70,
    ba: 0.4,
    va: 0.2,
    pat: 10,
    ps: 14,
    c2: '#000000',
    pa: 0.08,
    d: 0.2
  });
  put(
    a,
    surf(
      (u, v) => {
        const x = (u - 0.5) * 1.06,
          y0 = 0.72 + (0.36 * Math.abs(x)) / 0.53,
          y = mix(y0, 1.5, v);
        return [x, y, 0.09 + 0.02 * Math.sin(v * PI)];
      },
      40,
      14,
      { th: 0.05, cr: 30 }
    ),
    st
  );
  // přehyby stužky dole a kovová lišta
  for (const q of [-1, 1])
    put(
      a,
      sweep(
        [
          [q * 0.53, 1.085, 0.09],
          [q * 0.27, 0.905, 0.1],
          [0.0, 0.725, 0.09]
        ],
        rect(0.05, 0.05, 0.45),
        { up: [0, 0, 1] }
      ),
      cloth('#8a161b', { sh: 0.3 })
    );
  put(a, rbox(1.14, 0.1, 0.12, 0.025), zlato, [0, 1.52, 0.08]);
  return { g, v: { az: 0, el: 63 } };
};

I.dopis = () => {
  const g = grp(),
    a = lay(g, 0, 0),
    ruka = '#2c3f8f';
  const raz = (c: Ctx, x: number, y: number, R: number, mesto: string, rot: number, vlny = 2) => {
    // kulaté razítko s vlnovkami
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = 0.85;
    c.strokeStyle = '#1f1d24';
    c.lineWidth = 9;
    for (const q of [R, R * 0.62]) {
      c.beginPath();
      c.arc(0, 0, q, 0, TAU);
      c.stroke();
    }
    arcTxt(c, mesto, 0, 0, R * 0.8, R * 0.3, '#1f1d24', { f: F.o, w: 700, a: 0 });
    txt(c, '23.2', 0, -R * 0.18, R * 0.36, '#1f1d24', { f: F.o, w: 700 });
    txt(c, '1983', 0, R * 0.2, R * 0.36, '#1f1d24', { f: F.o, w: 700 });
    c.lineWidth = 8;
    for (let i = -vlny; i <= vlny; i++) {
      c.beginPath();
      for (let k = 0; k <= 24; k++) c.lineTo(-R - 10 - k * 11, i * R * 0.34 + Math.sin(k * 0.8) * 9);
      c.stroke();
    }
    c.restore();
  };
  // rukopis: nakloněné smyčky
  const psani = (c: Ctx, x: number, y: number, l: number, vys: number, sd0: number) => {
    const r = rng(sd0);
    c.strokeStyle = ruka;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x, y);
    let p = x;
    while (p < x + l) {
      const h = vys * (r.ch(0.25) ? 1.9 : r.f(0.7, 1.1)),
        q = r.f(16, 27);
      c.bezierCurveTo(p + q * 0.2, y - h * 0.2, p + q + h * 0.35, y - h, p + q * 0.7, y - h * 0.1);
      c.quadraticCurveTo(p + q * 0.7, y + 5, p + q * 1.15, y);
      p += q * 1.15;
      if (r.ch(0.13)) {
        p += 26;
        c.moveTo(p, y);
      }
    }
    c.stroke();
  };
  // letecká obálka
  const E = cnv(1500, 1000, (c, w, h) => {
    c.fillStyle = '#eee4c6';
    c.fillRect(0, 0, w, h);
    const n = 38;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? '#b8322a' : '#2f55a0';
      const q = w / n;
      for (const y of [0, h - 46]) {
        c.beginPath();
        c.moveTo(i * q, y + 46);
        c.lineTo(i * q + 26, y);
        c.lineTo(i * q + 26 + q * 0.55, y);
        c.lineTo(i * q + q * 0.55, y + 46);
        c.fill();
        if (y === 0 && i < 26) {
          for (const x of [0, w - 46]) {
            const m = h / 26;
            c.beginPath();
            c.moveTo(x, i * m + 26);
            c.lineTo(x + 46, i * m);
            c.lineTo(x + 46, i * m + m * 0.55);
            c.lineTo(x, i * m + 26 + m * 0.55);
            c.fill();
          }
        }
      }
    }
    txt(c, 'АВИА', 300, 150, 130, '#2f55a0', { f: F.r, i: true });
    // známky: letadlo a květ
    const zn = (x: number, y: number, col: string, f: () => void) => {
      c.save();
      c.translate(x, y);
      c.fillStyle = '#f7f2e2';
      c.fillRect(-118, -146, 236, 292);
      c.fillStyle = '#eee4c6';
      for (let i = 0; i < 11; i++) for (const q of [-146, 146]) (c.beginPath(), c.arc(-110 + i * 22, q, 7, 0, TAU), c.fill());
      for (let i = 0; i < 13; i++) for (const q of [-118, 118]) (c.beginPath(), c.arc(q, -134 + i * 22, 7, 0, TAU), c.fill());
      c.fillStyle = col;
      c.fillRect(-96, -124, 192, 248);
      f();
      txt(c, 'ПОЧТА', 0, 98, 42, '#f7f2e2', { f: F.o, w: 700 });
      c.restore();
    };
    zn(1290, 230, '#2f6f9c', () => {
      tvar(c, 'M -78 20 L 70 -46 L 82 -36 L 12 6 L 40 52 L 24 56 L -14 18 L -56 36 Z', '#f7f2e2');
      txt(c, '6к', -56, -92, 54, '#f7f2e2', { f: F.o, w: 700 });
    });
    zn(1030, 236, '#b8442c', () => {
      c.fillStyle = '#f3c24a';
      for (let i = 0; i < 9; i++)
        (c.beginPath(), c.ellipse(Math.cos((i / 9) * TAU) * 38, -14 + Math.sin((i / 9) * TAU) * 38, 30, 15, (i / 9) * TAU, 0, TAU), c.fill());
      c.fillStyle = '#6b2a12';
      c.beginPath();
      c.arc(0, -14, 22, 0, TAU);
      c.fill();
      txt(c, '4к', 60, -92, 54, '#f7f2e2', { f: F.o, w: 700 });
    });
    raz(c, 985, 400, 128, 'ИРКУТСК', -0.16);
    for (const [s, y, l, k] of [
      ['Куда', 590, 560, 3],
      ['Кому', 730, 640, 7]
    ] as const) {
      txt(c, s, 610, y - 6, 50, '#7a4a3a', { f: F.s, i: true, al: 'left' });
      c.strokeStyle = 'rgba(122,74,58,.7)';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(730, y + 18);
      c.lineTo(1400, y + 18);
      c.stroke();
      psani(c, 745, y + 6, l, 38, k);
    }
    psani(c, 745, 852, 420, 38, 15);
    age(c, w, h, 17, { st: 4, scr: 0, fade: 0.35, edge: 0.4, fold: 1 });
  });
  const e = sub(a, [0.12, 0.2, 0], [0, 0, -0.12]);
  put(
    e,
    surf((u, v) => [(u - 0.5) * 2.16, (v - 0.5) * 1.44, 0.035 + 0.03 * Math.sin(u * 4 + v * 2) + 0.05 * ss(0.8, 1, u) * ss(0.6, 1, v)], 40, 24, {
      th: 0.03
    }),
    paper('#ffffff', { tex: E, tm: 1, b: 5, bs: 4, ba: 0.08 })
  );
  // polní trojúhelník z linkovaného papíru
  const P: P2[] = [
      [-0.86, -0.42],
      [0.86, -0.42],
      [0, 0.8]
    ],
    ob: [number, number, number, number] = [-0.9, -0.46, 0.9, 0.84];
  const L = cnv(1400, 1010, (c, w, h) => {
    c.fillStyle = '#d9c391';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(86,110,150,.35)';
    c.lineWidth = 3;
    for (let y = 30; y < h; y += 40) (c.beginPath(), c.moveTo(0, y), c.lineTo(w, y), c.stroke());
    txt(c, 'Полевая почта', w * 0.485, h * 0.56, 78, ruka, { f: F.s, i: true, b: true });
    txt(c, '№ 28713', w * 0.45, h * 0.655, 84, ruka, { f: F.s, i: true, b: true });
    psani(c, w * 0.2, h * 0.79, 480, 46, 21);
    psani(c, w * 0.14, h * 0.9, 560, 46, 5);
    raz(c, w * 0.735, h * 0.79, 122, 'ПОЧТА', 0.22, -1);
    age(c, w, h, 41, { st: 5, scr: 0, fade: 0.45, edge: 0 });
  });
  const troj = (Q: P2[], z: number, t: number, m: any) =>
    put(
      k,
      puv(
        surf(
          (u, v) => {
            const p = mix(Q[0][0], Q[1][0], u),
              q = mix(Q[0][1], Q[1][1], u),
              w = v * 0.985;
            return [mix(p, Q[2][0], w), mix(q, Q[2][1], w), z + 0.018 * Math.sin(p * 3 + q * 2) * (1 - v)];
          },
          30,
          20,
          { th: t, cr: 30 }
        ),
        0,
        1,
        ob
      ),
      m
    );
  const k = sub(a, [-0.32, -0.62, 0.12], [0.04, 0, 0.14]),
    pm = paper('#ffffff', { tex: L, tm: 1, b: 5, bs: 6, ba: 0.14, d: 0.35 });
  troj(P, 0.05, 0.05, pm);
  // zasunutý cíp: druhá vrstva s ostrou hranou
  troj(
    [
      [-0.85, -0.415],
      [0.34, -0.415],
      [0, 0.79]
    ],
    0.075,
    0.02,
    pm
  );
  return { g, v: { az: 0, el: 60 } };
};

I.mic = () => {
  const g = grp(),
    a = sub(g, [0, 1, 0], [0.42, -0.42, 0.16]),
    ku = ['#a5652f', '#8f5326', '#b57539'];
  // krychlová koule: na každé stěně tři pruhy kůže, směry se střídají
  const osy: [P3, P3, P3][] = [
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ],
    [
      [-1, 0, 0],
      [0, 1, 0],
      [0, 0, -1]
    ],
    [
      [0, 0, -1],
      [1, 0, 0],
      [0, 1, 0]
    ],
    [
      [0, 0, 1],
      [1, 0, 0],
      [0, -1, 0]
    ],
    [
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 0]
    ],
    [
      [0, 1, 0],
      [0, 0, -1],
      [-1, 0, 0]
    ]
  ];
  const bod = (o: number, u: number, v: number, q = 0): P3 => {
      const [U, V, N] = osy[o],
        s = Math.tan((u - 0.5) * (PI / 2)),
        t = Math.tan((v - 0.5) * (PI / 2)),
        l = Math.hypot(s, t, 1),
        // vzdálenost ke švu: kraje stěny a dvě dělení
        e = Math.min(u, 1 - u, Math.abs(v - 1 / 3), Math.abs(v - 2 / 3), v, 1 - v),
        r = 1 - 0.05 * Math.exp(-e / 0.02) - 0.02 * Math.exp(-e / 0.07) + q;
      return [0, 1, 2].map(i => ((U[i] * s + V[i] * t + N[i]) / l) * r) as P3;
    },
    K = (sd0: number, napis: boolean) =>
      cnv(768, 768, (c, w) => {
        for (let i = 0; i < 3; i++) {
          c.fillStyle = ku[(i + sd0) % 3];
          c.fillRect(0, (i * w) / 3, w, w / 3 + 1);
        }
        // tmavé švy a stehy
        c.strokeStyle = 'rgba(38,16,6,.8)';
        c.lineWidth = 15;
        for (const y of [0, 1 / 3, 2 / 3, 1]) (c.beginPath(), c.moveTo(0, y * w), c.lineTo(w, y * w), c.stroke());
        for (const x of [0, w]) (c.beginPath(), c.moveTo(x, 0), c.lineTo(x, w), c.stroke());
        c.strokeStyle = '#e2c48e';
        c.lineWidth = 6;
        const krok = 26;
        for (let i = 0; i < w / krok; i++) {
          for (const y of [1 / 3, 2 / 3]) (c.beginPath(), c.moveTo(i * krok + 8, y * w - 17), c.lineTo(i * krok + 8, y * w + 17), c.stroke());
          for (const y of [16, w - 16]) (c.beginPath(), c.moveTo(i * krok + 8, y - 8), c.lineTo(i * krok + 8, y + 8), c.stroke());
          for (const x of [16, w - 16]) (c.beginPath(), c.moveTo(x - 8, i * krok + 8), c.lineTo(x + 8, i * krok + 8), c.stroke());
        }
        if (napis) {
          txt(c, 'МЯЧ ФУТБОЛЬНЫЙ', w / 2, w * 0.135, 66, '#3a1a08', { f: F.r, max: w * 0.76 });
          txt(c, '№ 5 · ГОСТ · Ц. 9 р. 50 к.', w / 2, w * 0.235, 42, '#3a1a08', { f: F.o, w: 600, max: w * 0.7 });
        }
        age(c, w, w, 30 + sd0, { st: 5, scr: 0, fade: 0.45, edge: 0.15, spots: 60 });
      });
  for (let o = 0; o < 6; o++)
    put(
      a,
      surf((u, v) => bod(o, u, v), 54, 54, { cr: 70 }),
      leather('#ffffff', { tex: K(o, o === 0), tm: 1, r: 0.48, coat: 0.25, coatR: 0.25, w: 0.4, wc: '#d9a873', b: 2, bs: 24, ba: 0.14, sc: 0.5 }),
      [0, 0, 0],
      [0, 0, 0],
      1,
      { seed: o }
    );
  // rozparek se šněrováním na středním pruhu
  const re = leather('#e0bd84', { r: 0.6, d: 0.35, w: 0 });
  put(
    a,
    sweep(
      Array.from({ length: 22 }, (_, i) => bod(0, mix(0.22, 0.78, i / 21), 0.5, 0.004)),
      rect(0.055, 0.02, 0.4),
      { up: [0, 0, 1] }
    ),
    M({ c: '#1c0c05', r: 0.9 })
  );
  for (let i = 0; i < 7; i++) {
    const u = mix(0.25, 0.75, i / 6);
    put(
      a,
      sweep(
        cr(
          [bod(0, u - 0.008, 0.392, 0.004), bod(0, u, 0.42, 0.035), bod(0, u, 0.5, 0.045), bod(0, u, 0.58, 0.035), bod(0, u + 0.008, 0.608, 0.004)],
          16
        ),
        rect(0.07, 0.03, 0.45),
        { up: [0, 0, 1] }
      ),
      re
    );
    for (const v of [0.39, 0.61]) put(a, tor(0.028, 0.011, 16, 6), brass, bod(0, u, v, 0.008), [v < 0.5 ? 0.18 : -0.18, (u - 0.5) * 1.5, 0]);
  }
  // uzel a volné konce
  put(
    a,
    sweep(cr([bod(0, 0.75, 0.42, 0.04), bod(0, 0.8, 0.5, 0.07), bod(0, 0.86, 0.45, 0.05), bod(0, 0.93, 0.37, 0.03)], 22), rect(0.06, 0.026, 0.45), {
      up: [0.3, 0, 1]
    }),
    re
  );
  put(
    a,
    sweep(cr([bod(0, 0.75, 0.58, 0.04), bod(0, 0.8, 0.5, 0.05), bod(0, 0.88, 0.58, 0.05), bod(0, 0.92, 0.68, 0.03)], 22), rect(0.06, 0.026, 0.45), {
      up: [0.3, 0, 1]
    }),
    re
  );
  return { g, v: { az: 0, el: 14 } };
};

I.misa = () => {
  const g = grp(),
    hn = '#a56c3a',
    sv = '#e0b981';
  const f = (x0: number, y: number, z: number) => {
    const x = Math.abs(x0),
      // hlava mírně nakloněná
      c = Math.cos(0.09),
      s = Math.sin(0.09),
      hx = x0 * c + (y - 1.38) * s,
      hy = -x0 * s + (y - 1.38) * c,
      ax = Math.abs(hx);
    let d = sd.ell(x0, y - 0.62, z, 0.47, 0.6, 0.42);
    // nohy dopředu s chodidly, ruce
    d = sd.u(d, sd.cap(x, y, z, [0.28, 0.24, 0.12], [0.52, 0.22, 0.66], 0.2, 0.19), 0.08);
    d = sd.u(d, sd.ell(x - 0.54, y - 0.28, z - 0.76, 0.215, 0.275, 0.13), 0.06);
    d = sd.u(d, sd.cap(x, y, z, [0.38, 0.98, 0.02], [0.66, 0.6, 0.26], 0.155, 0.165), 0.06);
    let h = sd.ell(hx, hy, z - 0.02, 0.47, 0.43, 0.42);
    h = sd.u(h, sd.ell(hx, hy + 0.13, z - 0.4, 0.215, 0.17, 0.17), 0.05);
    // uši s důlkem
    let u = sd.ell(ax - 0.37, hy - 0.36, z + 0.02, 0.185, 0.185, 0.09);
    u = sd.s(u, sd.ell(ax - 0.37, hy - 0.36, z - 0.12, 0.12, 0.12, 0.08), 0.04);
    h = sd.u(h, u, 0.04);
    return Math.min(d, h);
  };
  // světlý čumák, chodidla, tlapky, vnitřek uší; odřená místa
  const barva = (x: number, y: number, z: number): P3 => {
    const hx = x * 0.996 + (y - 1.38) * 0.09,
      hy = -x * 0.09 + (y - 1.38) * 0.996,
      X = Math.abs(x);
    let k = ss(0.02, -0.02, sd.ell(hx, hy + 0.13, z - 0.42, 0.225, 0.18, 0.2));
    k = Math.max(k, ss(0.82, 0.85, z) * ss(0.02, -0.03, Math.hypot((X - 0.54) / 0.15, (y - 0.28) / 0.2) * 0.17 - 0.17));
    k = Math.max(k, ss(0.02, -0.01, Math.hypot(Math.abs(hx) - 0.37, hy - 0.36) - 0.115) * ss(0.0, 0.03, z));
    const o = ss(0.62, 0.74, fb(x * 2.6 + 5, y * 2.6, z * 2.6, 3));
    return mixc(mixc(mixc(hn, '#85522a', fb(x * 4, y * 4, z * 4, 3)), '#c99a66', o * 0.8), sv, cl(k));
  };
  const b = sdf(f, [-0.95, -0.02, -0.5, 0.95, 2.0, 0.98], 96, { lip: 1.6, col: (x, y, z) => barva(x, y, z) });
  put(g, b, M({ c: '#ffffff', r: 1, va: 0.25, b: 8, bs: 40, ba: 0.35, sh: 0.3, shc: '#f0c890', d: 0.25 }));
  // plyš: krátké chlupy sčesané dolů
  const r = rng(12),
    { bod } = vzorky(b, r),
    pos: number[] = [],
    col: number[] = [],
    nor: number[] = [];
  for (let i = 0; i < 26000; i++) {
    const [p, n] = bod(),
      c = barva(p.x, p.y, p.z),
      o = ss(0.62, 0.74, fb(p.x * 2.6 + 5, p.y * 2.6, p.z * 2.6, 3));
    if (r() < o * 0.75) continue;
    const L = r.f(0.028, 0.055),
      w = r.f(0.006, 0.01),
      d = n
        .clone()
        .multiplyScalar(0.75)
        .add(
          new THREE.Vector3(
            n3(p.x * 9, p.y * 9, p.z * 9) - 0.5,
            -0.42 + 0.5 * (n3(p.x * 8 + 9, p.y * 8, p.z * 8) - 0.5),
            n3(p.x * 9, p.y * 9 + 5, p.z * 9) - 0.5
          )
        )
        .normalize(),
      q = new THREE.Vector3().crossVectors(d, n).normalize().multiplyScalar(w),
      e = p
        .clone()
        .addScaledVector(d, L)
        .add(new THREE.Vector3(0, -L * 0.2, 0)),
      k = r.f(0.8, 1.25),
      sn = n.clone().addScaledVector(d, 0.2).normalize();
    pos.push(...p.clone().add(q).toArray(), ...p.clone().sub(q).toArray(), ...e.toArray());
    col.push(...c.map(v => v * 0.8), ...c.map(v => v * 0.8), ...c.map(v => cl(v * k * 1.25)));
    for (let j = 0; j < 3; j++) nor.push(sn.x, sn.y, sn.z);
  }
  const sr = geo(pos, undefined, undefined, col);
  sr.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  put(g, sr, M({ c: '#ffffff', r: 0.75, va: 0.1, d: 0.05 }));
  // každé oko jiný knoflík, vyšívaný nos a pusa
  const cern = M({ c: '#171210', r: 0.18, coat: 0.8, coatR: 0.05, d: 0.1 }),
    nit = M({ c: '#1c130e', r: 0.8, b: 14, bs: 60, ba: 0.4 }),
    na = (x: number, y: number, o: number): P3 => hitS(f, [x, y, 2], [0, 0, -1], o);
  const knof = (x: number, y: number, m: any, R: number) => {
    const h = sub(g, na(x, y, 0.035), [PI / 2 - 0.12, 0, -x * 0.7], 1, 'YXZ');
    put(
      h,
      lathe(
        [
          [0, 0.0],
          [R * 0.62, 0.0, 0.004],
          [R * 0.75, 0.018, 0.008],
          [R, 0.012, 0.008],
          [R, -0.025, 0.008],
          [0, -0.025]
        ],
        { seg: 30 }
      ),
      m
    );
    for (const s of [-1, 1])
      put(
        h,
        sweep(
          [
            [-R * 0.32, 0.004, -s * R * 0.32],
            [0, 0.016, 0],
            [R * 0.32, 0.004, s * R * 0.32]
          ],
          R * 0.1,
          { rs: 6 }
        ),
        M({ c: '#d8cdb0', r: 0.9 })
      );
  };
  knof(-0.19, 1.47, cern, 0.075);
  knof(0.2, 1.44, M({ c: '#3f7f8f', r: 0.2, coat: 0.8, coatR: 0.05 }), 0.085);
  put(
    g,
    merge(
      Array.from({ length: 7 }, (_, i) => {
        const y = 1.352 - i * 0.017,
          w = 0.085 * (1 - i / 8.5);
        return sweep([na(-w, y, 0.028), na(0, y, 0.036), na(w, y, 0.028)], 0.0125, { rs: 6, cap: 'round' });
      })
    ),
    nit
  );
  put(g, sweep([na(0, 1.24, 0.03), na(0, 1.2, 0.03), na(0, 1.165, 0.03)], 0.011, { rs: 6 }), nit);
  for (const s of [-1, 1])
    put(g, sweep(cr([na(0, 1.165, 0.03), na(s * 0.055, 1.14, 0.03), na(s * 0.11, 1.17, 0.03)], 10), 0.011, { rs: 6, cap: 'round' }), nit);
  // záplata na bříšku
  const Z = cnv(400, 400, (c, w) => {
    c.fillStyle = '#5b7fa3';
    c.fillRect(0, 0, w, w);
    c.fillStyle = 'rgba(240,232,208,.6)';
    for (let i = 0; i < 8; i += 2) (c.fillRect((i * w) / 8, 0, w / 8, w), c.fillRect(0, (i * w) / 8, w, w / 8));
  });
  const zx = 0.13,
    zy = 0.62,
    zr = 0.15,
    zb = (u: number, v: number, o: number) => na(zx + (u * 0.98 - v * 0.14) * zr, zy + (v * 0.98 + u * 0.14) * zr, o);
  put(
    g,
    surf((u, v) => zb(u * 2 - 1, v * 2 - 1, 0.05), 10, 10, { th: 0.02 }),
    cloth('#ffffff', { tex: Z, tm: 1, d: 0.2 })
  );
  for (let i = 0; i < 20; i++) {
    const k = Math.floor(i / 5),
      t = ((i % 5) + 0.5) / 2.5 - 1,
      [a, b] = [
        [t, 1],
        [1, -t],
        [-t, -1],
        [-1, t]
      ][k],
      q = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0]
      ][k];
    put(
      g,
      sweep([zb(a - q[0] * 0.14, b - q[1] * 0.14, 0.056), zb(a, b, 0.066), zb(a + q[0] * 0.16, b + q[1] * 0.16, 0.05)], 0.009, {
        rs: 5,
        cap: 'round'
      }),
      M({ c: '#efe3c2', r: 0.9 })
    );
  }
  // vybledlá mašle
  const ma = cloth('#a8322c', { sh: 0.3, shc: '#ff9c88', va: 0.35, bs: 70 }),
    ms = sub(g, [0.02, 1.05, 0.44], [-0.35, 0, -0.05]);
  put(
    g,
    sweep(
      Array.from({ length: 40 }, (_, i) => {
        const t = (i / 40) * TAU;
        return [Math.sin(t) * 0.36, 1.055 - 0.03 * Math.cos(t), 0.02 + Math.cos(t) * 0.38] as P3;
      }),
      rect(0.12, 0.05, 0.4),
      { closed: true, up: [0, 1, 0], tw: () => PI / 2 }
    ),
    ma
  );
  for (const s of [-1, 1]) {
    put(
      ms,
      sdf(
        (x, y, z) => {
          const t = cl(x / 0.34),
            h = 0.045 + 0.13 * Math.pow(t, 0.8);
          let d = sd.box(x - 0.17, y, z, 0.17, h, 0.045 + 0.035 * Math.sin(t * PI), 0.04);
          d = sd.s(d, sd.box(x - 0.3, y, z, 0.12, h - 0.045, 0.028, 0.02), 0.02);
          return d + 0.012 * Math.sin(y * 48) * (1 - t);
        },
        [-0.05, -0.24, -0.12, 0.42, 0.24, 0.12],
        40
      ),
      ma,
      [s * 0.03, 0.01, 0],
      [0, s > 0 ? 0.15 : PI - 0.15, s * 0.16]
    );
    put(
      ms,
      sweep(
        cr(
          [
            [s * 0.02, -0.02, 0.0],
            [s * 0.08, -0.16, 0.04],
            [s * 0.17, -0.32, 0.02]
          ],
          12
        ),
        rect(0.13, 0.022, 0.4),
        { up: [0, 0, 1], s: t => [0.7 + 0.6 * t, 1] }
      ),
      ma
    );
  }
  put(ms, sph(0.062, 20), ma, [0, 0, 0.03], [0, 0, 0], [1, 1.1, 0.8]);
  return { g, v: { az: 10, el: 12 } };
};

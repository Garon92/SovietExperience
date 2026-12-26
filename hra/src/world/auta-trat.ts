// Kolejová vozidla: šlapací a motorová drezína, parní vlak, dieselový vlak a obrněnec. Předek míří k +X, temeno kolejí je ve výšce 0,2.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { PropDef } from './props';
import { PI, C, dk, hx, mx, sst, lp, nz, nz2, q4, patch, pn, ext, disc, type V3, type C3, type Cl, type CF } from './props-street';
import { zar, rot, valec, napis, type Svetlo } from './dominanty';
import {
  GUMA,
  B2,
  bar,
  pos,
  stav,
  lak,
  drev,
  latka,
  obe,
  naBok,
  buch,
  dil,
  tyc,
  lat,
  cara,
  reflektor,
  svetylko,
  bedna,
  pytel,
  naklad,
  kulomet,
  antena,
  kominek,
  pluh,
  skrys,
  pancir,
  nadrz,
  TMA,
  okno,
  ohrada,
  rotX,
  zelkolo,
  kolejX,
  strecha,
  zebrikX,
  kupa,
  prkna,
  DREVO,
  KOV,
  OCEL,
  CHROM,
  RED,
  type AutoOpt,
  type Stav
} from './auta-dily';
import { lakVozu, natery, platy, vybava } from './vlak-vybava';
import { barvaV, vzhled } from '../data/tuning';

/** Parní lokomotiva s tendrem a nízkostěnným vagonem, stojí na kousku vlastní koleje. */
function parni(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    yK = 0.2,
    N = natery(o.up, '#46564a', '#d0c7ac'),
    P = lak(N[0], q, { bl: 0, f: 1.1 }),
    CK = lak('#33342f', q, { bl: 0, f: 1.3, k: 0.9, s: 6 }),
    RU = lak('#a23a28', q, { bl: 0, f: 1.5, k: 0.7, s: 2 }),
    KR = lak(N[1], q, { bl: 0, f: 2, k: 0.7, s: 3 }),
    MO = '#a88442',
    D = lak(lakVozu(o.up, '#7d4634', 1), q, { bl: 0, f: 1.3, k: 0.5, s: 8 }),
    w = drev('#7a5a3a', q);
  if (!o.bezKoleji) kolejX(g, r, -10.95, 10.75, q);
  // ═══ lokomotiva ═══
  g.push();
  if (V) g.t(0, -0.12, 0.08).rx(-0.03).rz(-0.012);
  let od = g.pos.length;
  const yB = 2.42;
  // rám, čelník s nárazníky
  dil(g, 5.9, 0.86, 0, 8.4, 0.3, 1.1, p => dk(RU(p), 0.7), { rovny: true });
  dil(g, 5.4, 1.1, 0, 7.6, 0.55, 0.9, TMA, { rovny: true, ao: 0 });
  dil(g, 10.02, 0.98, 0, 0.16, 0.42, 2.7, RU, { b: 0.03 });
  for (const s of [1, -1]) {
    q4(
      g,
      [10.112, 1.0, s * 1.33 + (s > 0 ? 0 : 0.26)],
      [10.112, 1.0, s * 1.33 - (s > 0 ? 0.26 : 0)],
      [10.112, 1.38, s * 1.33 - (s > 0 ? 0.26 : 0)],
      [10.112, 1.38, s * 1.33 + (s > 0 ? 0 : 0.26)],
      KR([10, 1, s])
    );
    if (!(V && s > 0)) rotX(g, 10.1, 1.2, s * 0.88, [0.13, 0, 0.1, 0.06, 0.085, 0.3, 0.2, 0.31, 0.215, 0.34, 0, 0.375], CK, 10, { e: KOV * 0.5 });
    // spodní světla
    dil(g, 10.0, 1.4, s * 0.92, 0.14, 0.2, 0.2, CK, { rovny: true });
    reflektor(g, 10.09, 1.52, s * 0.92, 0.11, q, { pryc: V || (q.zle && s < 0), kruh: KR, hl: 0.05 });
  }
  dil(g, 10.18, 1.06, 0, 0.2, 0.24, 0.16, '#4b4742', { rovny: true, e: KOV });
  tyc(g, [10.26, 1.1, 0, 10.36, 0.86, 0, 10.24, 0.72, 0], 0.03, '#4b4742', { seg: 4, e: KOV });
  // kotel, dýmnice, dvířka dýmnice
  const kot = (p: V3): C3 => dk(P(p), lp(0.5, 1.12, sst(1.7, 3.1, p[1])));
  rotX(g, 2.7, yB, 0, [0.77, 0, 0.77, 1.4, 0.77, 2.8, 0.77, 4.2, 0.77, 5.55], kot, 18, { e: -0.1 });
  for (const x of [2.95, 4.15, 5.4, 6.6, 7.85]) rotX(g, x, yB, 0, [0.785, -0.03, 0.785, 0.03], MO, 18, { e: KOV });
  const dy = (p: V3): C3 => dk(CK(p), lp(0.55, 1.15, sst(1.7, 3.1, p[1])));
  rotX(g, 8.25, yB, 0, [0.79, 0, 0.82, 0.03, 0.82, 0.7, 0.82, 1.3, 0.76, 1.36, 0.68, 1.36], dy, 18);
  if (V) {
    // otevřená dýmnice: trubky a saze, víko visí na pantu
    rotX(g, 9.3, yB, 0, [0.7, 0.31, 0.68, 0, 0, 0.0], '#0b0a09', 14);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        R = 0.14 * Math.sqrt(i + 0.6);
      g.push()
        .t(9.32, yB + Math.sin(a) * R, Math.cos(a) * R)
        .ry(PI / 2);
      disc(g, 0.05, '#5b4a3c', { seg: 6, mid: '#0a0908' });
      g.pop();
    }
    g.push().t(9.62, yB, -0.74).ry(2.0).t(0, 0, 0.7);
    rotX(g, 0, 0, 0, [0.7, 0, 0.66, 0.07, 0.4, 0.16, 0, 0.2], CK, 14);
    rotX(g, 0, 0, 0, [0, 0.0, 0.7, -0.004], '#14110f', 14);
    g.pop();
  } else {
    rotX(g, 9.6, yB, 0, [0.7, 0, 0.67, 0.07, 0.42, 0.16, 0, 0.2], dy, 16);
    rotX(g, 9.6, yB, 0, [0.75, -0.04, 0.75, 0.015, 0.69, 0.02], KR, 16);
    for (const y of [-0.3, 0.3]) lat(g, [9.72, yB + y, 0.6, 9.78, yB + y, 0.05], 0.07, 0.03, '#4b4742', { cap: false, up: [1, 0, 0] });
    tyc(g, [9.8, yB, 0, 9.92, yB, 0], 0.035, OCEL, { seg: 6, e: KOV });
    tyc(g, [9.9, yB - 0.16, -0.1, 9.9, yB + 0.16, 0.1], 0.02, OCEL, { seg: 4, e: KOV });
  }
  // číslo na čele a hlavní reflektor nad ním
  g.at(
    9.79,
    yB - 0.62,
    0,
    g => (g.box(0.6, 0.2, 0.02, hx(RU([9, 2, 0])), { ao: 0 }), g.t(0, 0.045, 0.014), napis(g, '417', 0.11, '#d8cfb4')),
    PI / 2
  );
  dil(g, 9.42, yB + 0.8, 0, 0.3, 0.1, 0.24, CK, { rovny: true });
  rotX(g, 9.28, yB + 1.05, 0, [0, 0, 0.17, 0.02, 0.2, 0.1, 0.2, 0.3], CK, 12);
  reflektor(g, 9.58, yB + 1.05, 0, 0.18, q, { pryc: V, kruh: KR, hl: 0.06, seg: 14 });
  // komín, písečník, parojem, pojistky, píšťala
  const ko = (x: number, y: number, Q: number[], c: CF, seg = 14, e = 0) =>
    g.at(x, y, 0, g => rot(g, B2(Q), typeof c === 'function' ? pos(c, x, y, 0) : c, { seg, e }));
  ko(8.85, yB + 0.72, [0.36, 0, 0.27, 0.12, 0.25, 0.5, 0.29, 0.82, 0.36, 0.86, 0.36, 0.95, 0.27, 0.95, 0.24, 0.6], CK);
  ko(8.85, yB + 1.36, [0.25, 0, 0, 0], q.on ? zar('#ff6a20', 0.8)[0] : '#0b0a09', 10, q.on ? zar('#ff6a20', 0.8)[1] : 0);
  ko(6.95, yB + 0.68, [0.46, 0, 0.38, 0.12, 0.38, 0.4, 0.3, 0.55, 0.14, 0.62, 0, 0.64], (p: V3) => dk(P(p), 1.05));
  ko(6.95, yB + 0.82, [0.395, 0, 0.395, 0.07], MO, 14, KOV);
  ko(5.3, yB + 0.68, [0.4, 0, 0.33, 0.1, 0.33, 0.34, 0.2, 0.46, 0, 0.48], P);
  for (const z of [-0.13, 0.13])
    g.at(3.9, yB + 0.72, z, g => rot(g, B2([0.07, 0, 0.06, 0.2, 0.09, 0.22, 0.05, 0.32, 0, 0.32]), MO, { seg: 7, e: KOV }));
  g.at(3.45, yB + 0.74, 0.16, g => rot(g, B2([0.03, 0, 0.03, 0.14, 0.055, 0.16, 0.055, 0.34, 0, 0.36]), MO, { seg: 7, e: KOV }));
  // lávky s bílou hranou, zábradlí, kompresor, vzduchojem, parní trubky
  obe(g, sd => {
    lat(g, [2.8, 1.66, 1.02, 9.0, 1.66, 1.02], 0.76, 0.05, CK, { n: 5 });
    lat(g, [9.0, 1.66, 1.02, 9.72, 1.42, 1.02], 0.76, 0.05, CK, { n: 1 });
    cara(g, [2.8, 1.66, 1.41, 9.0, 1.66, 1.41], 0.075, [0, 0, 1], bar(KR, [5, 1, sd]));
    cara(g, [9.0, 1.66, 1.41, 9.72, 1.42, 1.41], 0.075, [0, 0, 1], bar(KR, [9, 1, sd]));
    tyc(g, [2.8, yB + 0.42, 0.78, 5.2, yB + 0.42, 0.78, 9.3, yB + 0.42, 0.8], 0.022, MO, { seg: 4, e: KOV });
    for (const x of [3.6, 5.2, 6.8, 8.4]) dil(g, x, yB + 0.39, 0.74, 0.04, 0.06, 0.1, MO, { rovny: true, e: KOV });
    tyc(g, [8.5, yB + 0.35, 0.72, 8.45, yB - 0.2, 0.95, 8.4, 1.35, 1.02], 0.11, CK, { seg: 7 });
    if (sd > 0) {
      nadrz(g, 4.4, 1.38, 1.12, 0.17, 1.9, '#46564a', q);
      rotX(g, 6.05, 1.87, 1.08, [0, 0, 0.14, 0.01, 0.14, 0.5, 0, 0.52], CK, 8);
    } else {
      for (const y of [1.72, 2.12]) g.at(5.9, y, 0.98, g => rot(g, B2([0.17, 0, 0.17, 0.34, 0.1, 0.37]), CK, { seg: 9 }));
      dil(g, 7.4, 1.7, 1.05, 0.7, 0.42, 0.36, CK, { b: 0.03 });
    }
    // válec, křižák, ojnice
    rotX(g, 7.95, 1.02, 1.14, [0, 0, 0.27, 0.01, 0.3, 0.06, 0.3, 0.95, 0.27, 1.0, 0, 1.03], p => dk(RU(p), lp(0.7, 1.05, sst(0.7, 1.3, p[1]))), 12);
    rotX(g, 8.0, 1.44, 1.06, [0, 0, 0.15, 0.01, 0.15, 0.88, 0, 0.9], CK, 9);
    lat(g, [6.9, 1.2, 1.12, 7.95, 1.2, 1.12], 0.06, 0.05, OCEL, { cap: false, e: KOV });
    lat(g, [6.9, 0.86, 1.12, 7.95, 0.86, 1.12], 0.06, 0.05, OCEL, { cap: false, e: KOV });
    dil(g, 7.3, 0.88, 1.12, 0.26, 0.3, 0.12, '#8f8a7e', { rovny: true, e: KOV });
    tyc(g, [7.3, 1.03, 1.12, 7.98, 1.03, 1.12], 0.035, '#a8a396', { seg: 5, e: KOV });
    // stupátka
    for (const y of [0.55, 0.95]) dil(g, 2.6, y, 1.24, 0.42, 0.03, 0.2, CK, { rovny: true });
    for (const x of [2.42, 2.78]) lat(g, [x, 0.55, 1.33, x, 1.5, 1.33], 0.03, 0.05, CK, { cap: false });
  });
  // žár pod topeništěm
  dil(g, 2.75, 0.86, 0, 0.9, 0.16, 1.1, q.on ? zar('#ff6a20', 0.8)[0] : TMA, { rovny: true, ao: 0, e: q.on ? zar('#ff6a20', 0.8)[1] : 0 });
  // kabina
  const kab = (p: V3): C3 => dk(P(p), lp(0.8, 1.08, sst(1.5, 3.4, p[1]))),
    X0 = 0.95,
    X1 = 2.55,
    hzc = 1.38;
  dil(g, 1.75, 1.42, 0, 1.6, 0.1, hzc * 2, CK, { rovny: true, dno: true });
  dil(g, 2.62, 1.0, 0, 0.5, 2.0, 1.5, CK, { rovny: true });
  obe(g, sd => {
    const K2 = (p: V3) => kab([p[0], p[1], p[2] * sd]);
    pn(g, [X0, 1.5, hzc], [X1, 1.5, hzc], [X1, 3.5, hzc], [X0, 3.5, hzc], 4, 5, K2);
    okno(
      g,
      r,
      q,
      [
        [1.1, 2.42, hzc],
        [1.68, 2.42, hzc],
        [1.68, 3.18, hzc],
        [1.1, 3.18, hzc]
      ],
      { sv: 0.6, sil: sd > 0 ? [[0.55, 0.6, 0.6]] : [], w: 0.05, c: '#8a7a58' }
    );
    okno(
      g,
      r,
      q,
      [
        [1.84, 2.42, hzc],
        [2.4, 2.42, hzc],
        [2.4, 3.18, hzc],
        [1.84, 3.18, hzc]
      ],
      { sv: 0.6, w: 0.05, c: '#8a7a58' }
    );
    for (const L of [
      [X0 + 0.08, 1.6, X1 - 0.08, 1.6],
      [X0 + 0.08, 2.24, X1 - 0.08, 2.24]
    ])
      cara(g, [L[0], L[1], hzc + 0.006, L[2], L[3], hzc + 0.006], 0.035, [0, 0, 1], bar(KR, [1, 2, sd]));
    naBok(g, sd, 1.75, 1.76, hzc + 0.012, () => napis(g, '417', 0.32, p => KR(p), { t: 0.055 }));
    // čelní okna vedle kotle
    pn(g, [X1, 1.7, hzc], [X1, 1.7, 0.7], [X1, 3.5, 0.55], [X1, 3.5, hzc], 2, 3, K2);
    okno(
      g,
      r,
      q,
      [
        [X1, 2.62, 1.26],
        [X1, 2.62, 0.92],
        [X1, 3.2, 0.92],
        [X1, 3.2, 1.26]
      ],
      { sv: 0.6, w: 0.035, c: '#8a7a58' }
    );
    lat(g, [X0, 1.5, hzc - 0.03, X0, 3.5, hzc - 0.03], 0.06, 0.06, KR, { cap: false });
  });
  pn(g, [X1, 3.05, 0.7], [X1, 3.05, -0.7], [X1, 3.6, -0.6], [X1, 3.6, 0.6], 2, 1, kab);
  q4(
    g,
    [X0 + 0.25, 1.5, -1.3],
    [X0 + 0.25, 1.5, 1.3],
    [X0 + 0.25, 3.5, 1.3],
    [X0 + 0.25, 3.5, -1.3],
    q.on ? zar('#c8541c', 0.35)[0] : TMA,
    undefined,
    q.on ? zar('#5a240c', 0.35)[0] : TMA,
    undefined,
    q.on ? zar('#c8541c', 0.35)[1] : 0
  );
  strecha(g, 0.42, 2.78, 1.47, 3.46, 0.44, p => dk(CK(p), 1.15));
  dil(g, 1.35, 3.86, 0, 0.6, 0.09, 0.7, CK, { rovny: true });
  if (q.zle)
    buch(g, od, [
      [6.2, 3.0, 0.6, 0.9, 0, -0.1, -0.12],
      [1.6, 2.0, 1.38, 0.7, 0, 0, -0.14],
      [10.0, 1.2, 1.2, 0.6, -0.14, -0.1, 0],
      ...(V
        ? [
            [1.4, 3.8, 0.6, 0.9, 0, -0.22, 0],
            [4.6, 2.9, 0.7, 0.9, 0, -0.16, -0.2]
          ]
        : [])
    ]);
  // kola: hnací s ojnicemi, vpředu malá běžná
  const hn = [3.4, 4.88, 6.36],
    kl = -0.5;
  obe(g, sd => {
    for (const x of hn) {
      if (V && sd > 0 && x === hn[1]) continue;
      g.at(x, yK + 0.68, 0.76, g => zelkolo(g, 0.66, p => dk(RU([p[0] + x, p[1], sd]), 1), { lou: 9, prot: kl + PI }));
    }
    if (!V) g.at(8.55, yK + 0.42, 0.76, g => zelkolo(g, 0.42, RU, { seg: 12 }));
    const cy = yK + 0.68 + Math.sin(kl) * 0.3,
      dx = Math.cos(kl) * 0.3,
      oc = lak('#a09a8c', q, { bl: 0, k: 0.8 });
    if (!(V && sd > 0)) {
      lat(g, [hn[0] + dx - 0.12, cy, 0.95, hn[2] + dx + 0.12, cy, 0.95], 0.05, 0.12, oc, { n: 4, e: KOV });
      lat(g, [hn[1] + dx, cy, 1.05, 7.3, 1.03, 1.08], 0.05, 0.11, oc, { n: 2, e: KOV });
    }
    for (const x of hn) if (!(V && sd > 0)) valec(g, [x + dx, cy, 0.86], [x + dx, cy, 1.02], 0.085, RU, 7);
  });
  for (const x of [...hn, 8.55])
    if (!(V && x > 8)) tyc(g, [x, yK + (x > 8 ? 0.42 : 0.68), -0.7, x, yK + (x > 8 ? 0.42 : 0.68), 0.7], 0.08, '#2b2825', { seg: 5 });
  if (up('pancir'))
    obe(g, () => {
      for (const [a, b] of [
        [2.98, 4.92],
        [4.98, 6.92],
        [6.98, 8.72]
      ])
        pancir(g, [a, 1.71, 1.42, b, 1.71, 1.42, b - 0.03, 2.62, 1.36, a + 0.03, 2.62, 1.36], q, {
          ny: 6,
          pr: [0.3, 0.52, 0.7, 0.64],
          c: platy(o.up, '#6b6c66')
        });
      pancir(g, [0.98, 2.3, 1.425, 2.52, 2.3, 1.425, 2.52, 3.36, 1.425, 0.98, 3.36, 1.425], q, {
        ny: 5,
        pr: [0.15, 0.42, 0.85, 0.56],
        c: platy(o.up, '#76756f')
      });
    });
  if (up('kulomet') && !up('kulomet2'))
    g.at(1.62, 3.9, 0, g => (rot(g, B2([0.5, 0, 0.5, 0.07, 0.42, 0.07]), '#4a4c40', { seg: 12 }), kulomet(g, q, { h: 0.32, k: 1.3 })));
  if (up('radio') && !up('radio2')) antena(g, 0.62, 3.66, -0.86, 2.1);
  if (up('pluh') && !up('pluh2') && !V) pluh(g, 10.99, 0.27, 1.42, 0.95, 0.62, q, { zad: 0.28 });
  g.pop();
  if (V) {
    // hranice z pražců pod předkem, vypadlé kolo vedle
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        dil(g, 8.6 + (i % 2 ? s * 0.4 : 0), yK + i * 0.2, i % 2 ? 0 : s * 0.4, i % 2 ? 0.24 : 1.2, 0.19, i % 2 ? 1.2 : 0.24, w, { rovny: true });
    g.push().t(6.0, 0.13, 1.02).rx(-1.32).rz(0.4);
    g.s(0.68);
    zelkolo(g, 0.66, RU, { lou: 9, prot: 1 });
    g.pop();
  }

  // ═══ tendr ═══
  g.push();
  if (V) g.t(0, -0.02, 0).rx(0.03);
  od = g.pos.length;
  const tA = -3.55,
    tB = 0.22,
    tm = (tA + tB) / 2;
  dil(g, tm, 1.0, 0, tB - tA, 0.24, 2.3, p => dk(RU(p), 0.62), { rovny: true });
  dil(g, tm, 1.24, 0, tB - tA - 0.1, 1.42, 2.7, p => dk(P(p), lp(0.8, 1.08, sst(1.2, 2.6, p[1]))), { b: 0.07 });
  obe(g, sd => {
    for (const y of [1.36, 2.48]) cara(g, [tA + 0.2, y, 1.357, tB - 0.2, y, 1.357], 0.035, [0, 0, 1], bar(KR, [0, 2, sd]));
    // prkenný nástavek na uhlí
    prkna(g, -2.0, tB - 0.1, 2.66, 2.98, 1.3, 7, w, V ? i => i % 3 === 1 : undefined);
    g.push().t(0, 0, 2.56).s(1, 1, 1);
    g.pop();
    // podvozek: rám, ložiska, pera
    lat(g, [tA + 0.1, 0.92, 1.02, tB - 0.05, 0.92, 1.02], 0.06, 0.16, RU, { n: 3 });
    for (const x of [-0.42, -1.66, -2.9]) {
      if (V && sd > 0 && x === -1.66) continue;
      g.at(x, yK + 0.44, 0.76, g => zelkolo(g, 0.44, RU, { seg: 12 }));
      dil(g, x, 0.54, 1.03, 0.26, 0.26, 0.14, CK, { b: 0.03 });
      tyc(g, [x - 0.42, 0.98, 1.09, x, 0.86, 1.1, x + 0.42, 0.98, 1.09], 0.035, '#3a3630', { seg: 4 });
    }
    lat(g, [tB + 0.02, 1.0, 1.28, tB + 0.02, 2.7, 1.28], 0.03, 0.04, MO, { cap: false });
  });
  for (const z of [1.27, -1.27]) lat(g, [-2.0, 2.82, z, tB - 0.1, 2.82, z], 0.03, 0.34, p => dk(w(p), 0.8), { n: 3 });
  lat(g, [-2.02, 2.82, -1.28, -2.02, 2.82, 1.28], 0.04, 0.34, w, { n: 2 });
  if (V) q4(g, [-1.98, 2.69, 1.22], [tB - 0.12, 2.69, 1.22], [tB - 0.12, 2.69, -1.22], [-1.98, 2.69, -1.22], TMA);
  else {
    const s = q.s;
    patch(
      g,
      9,
      8,
      (u, v) => {
        const z = v * 2 - 1,
          h = (1 - Math.abs(z) ** 2.6) * (0.35 + 0.65 * sst(0, 0.35, u) * sst(1.05, 0.7, u));
        return [lp(-1.98, tB - 0.12, u), 2.74 + 0.46 * h + 0.13 * (nz2(u * 9 + s, v * 8) - 0.4), -z * 1.24];
      },
      p => dk('#25282d', 0.5 + 1.2 * nz(p[0] * 6, p[2] * 6, s)),
      { flat: true, e: GUMA, j: 0.35 }
    );
    for (let i = 0; i < 9; i++)
      (g
        .push()
        .t(r.f(-1.7, -0.1), 3.0 + r.f(0, 0.1), r.f(-0.7, 0.7))
        .ry(r.f(0, 3))
        .rx(r.f(-0.4, 0.4)),
        g.box(0.24, 0.17, 0.2, '#34383f', { j: 0.3, e: GUMA }),
        g.pop());
  }
  ko(-2.62, 2.66, [0.26, 0, 0.26, 0.12, 0.2, 0.17, 0, 0.18], CK, 10);
  zebrikX(g, tA - 0.03, 0.7, 1.35, 2.66, 0.42, 5, CK);
  for (const s of [1, -1])
    if (!(V && s < 0)) rotX(g, tA - 0.42, 1.12, s * 0.88, [0, 0, 0.21, 0.02, 0.2, 0.06, 0.085, 0.08, 0.1, 0.42], CK, 9, { e: KOV * 0.5 });
  for (const s of [1, -1]) svetylko(g, tA + 0.05, 2.35, s * 1.1, 0.12, 0.12, '#a02a20', q.on, -1, 0.06);
  if (q.zle)
    buch(g, od, [
      [-2.4, 1.9, 1.35, 0.7, 0, 0, -0.16],
      [-0.4, 2.2, -1.35, 0.7, 0, 0, 0.12]
    ]);
  if (up('nadrz')) nadrz(g, -3.02, 3.06, 0, 0.32, 2.3, '#8c3b28', q, true);
  g.pop();

  // ═══ vagon ═══
  g.push();
  if (V) g.t(-7.4, 0, 0).rz(0.028).rx(-0.012).t(7.4, -0.03, 0);
  od = g.pos.length;
  const vA = -10.55,
    vB = -4.15,
    vm = (vA + vB) / 2,
    vL = vB - vA,
    hv = 1.36,
    bud = -9.72;
  dil(g, vm, 0.98, 0, vL, 0.24, 2.3, p => dk(D(p), 0.55), { rovny: true });
  latka(g, DREVO, () => {
    pn(g, [vA, 1.25, hv], [vB, 1.25, hv], [vB, 1.25, -hv], [vA, 1.25, -hv], 4, 2, p => dk(w([p[0], 7, p[2]]), 0.7));
  });
  ohrada(g, vA, vB, hv, 1.26, 1.05, 5, D, { sl: 6, ks: '#3a3430', chybi: V ? 0.3 : 0 });
  for (const z of [-1, 1]) lat(g, [vA, 2.33, z * hv, vB, 2.33, z * hv], 0.07, 0.05, '#3a3430', { n: 1 });
  obe(g, sd => {
    if (!vzhled(o.up, 'v')) naBok(g, sd, -6.5, 1.5, hv + 0.045, () => napis(g, '40-268', 0.3, p => dk(KR([p[0], p[1], 3]), 0.95), { t: 0.05 }));
    for (const x of [-9.3, -5.4]) {
      if (V && x < -9) continue;
      g.at(x, yK + 0.48, 0.76, g => zelkolo(g, 0.48, dk('#6a4030', 1), { seg: 12 }));
      dil(g, x, 0.56, 1.04, 0.28, 0.28, 0.14, CK, { b: 0.03 });
      tyc(g, [x - 0.62, 0.98, 1.1, x, 0.86, 1.12, x + 0.62, 0.98, 1.1], 0.045, '#3a3630', { seg: 4 });
      for (const s of [-1, 1]) lat(g, [x + s * 0.2, 0.55, 1.05, x + s * 0.34, 1.0, 1.05], 0.04, 0.07, CK, { cap: false });
    }
    lat(g, [-8.4, 0.72, 1.02, -6.3, 0.72, 1.02], 0.04, 0.05, CK, { cap: false });
    for (const [a, b] of [
      [-8.8, -8.4],
      [-5.9, -6.3]
    ])
      lat(g, [a, 1.0, 1.02, b, 0.72, 1.02], 0.04, 0.05, CK, { cap: false });
  });
  for (const s of [1, -1]) {
    rotX(g, vA - 0.4, 1.12, s * 0.88, [0, 0, 0.21, 0.02, 0.2, 0.06, 0.085, 0.08, 0.1, 0.4], CK, 9, { e: KOV * 0.5 });
    rotX(g, vB, 1.12, s * 0.88, [0.1, 0, 0.085, 0.14, 0.2, 0.15, 0.21, 0.18, 0, 0.21], CK, 9, { e: KOV * 0.5 });
  }
  if (!V) tyc(g, [vB, 1.06, 0, -3.88, 0.96, 0, tA, 1.06, 0], 0.05, '#4b4742', { seg: 5, e: KOV });
  // brzdařská budka na konci
  const bm = (vA + bud) / 2 - 0.02,
    bW = bud - vA;
  dil(g, bm, 1.3, 0.1, bW, 2.1, 1.5, p => dk(D(p), 1.05), { b: 0.02 });
  for (const x of [-0.27, 0, 0.27]) cara(g, [bm + x, 1.4, 0.862, bm + x, 3.36, 0.862], 0.016, [0, 0, 1], '#3a2018');
  okno(
    g,
    r,
    q,
    [
      [bm - 0.2, 2.62, 0.866],
      [bm + 0.2, 2.62, 0.866],
      [bm + 0.2, 3.05, 0.866],
      [bm - 0.2, 3.05, 0.866]
    ],
    { sv: 0.5, w: 0.04, c: '#c9bf9e' }
  );
  okno(
    g,
    r,
    q,
    [
      [bud + 0.0, 2.62, 0.5],
      [bud + 0.0, 2.62, -0.2],
      [bud + 0.0, 3.05, -0.2],
      [bud + 0.0, 3.05, 0.5]
    ],
    { sv: 0.5, w: 0.04, c: '#c9bf9e' }
  );
  g.push().t(0, 0, 0.1);
  strecha(g, vA - 0.12, bud + 0.14, 0.88, 3.38, 0.2, CK);
  g.pop();
  if (q.zle)
    buch(g, od, [
      [-6.4, 1.8, 1.4, 0.9, 0, -0.05, 0.08],
      [-8.6, 2.0, -1.4, 0.8, 0, 0, -0.14]
    ]);
  const korba = up('korba') && !up('korba2'),
    kab2 = korba ? -7.05 : vB;
  if (korba) {
    // nástavba: prkenná bouda s plechovou střechou přes půl vagonu
    const n = drev('#94754a', q, 2);
    obe(g, sd => {
      prkna(g, kab2, vB + 0.02, 2.36, 3.62, hv, 9, p => n([p[0], p[1], p[2] * sd]));
      okno(
        g,
        r,
        q,
        [
          [-5.3, 2.76, hv],
          [-4.7, 2.76, hv],
          [-4.7, 3.26, hv],
          [-5.3, 3.26, hv]
        ],
        { sv: 0.5, w: 0.05, c: '#5b4a34' }
      );
      dil(g, -6.25, 2.36, hv + 0.03, 0.8, 1.2, 0.05, p => dk(n(p), 0.7), { rovny: true });
    });
    for (const [x, s] of [
      [kab2, -1],
      [vB + 0.02, 1]
    ]) {
      g.push()
        .t(x, 0, 0)
        .ry((s * PI) / 2);
      prkna(g, -hv, hv, x < -7 ? 1.3 : 2.36, 3.62, 0, 8, p => n([p[2], p[1], p[0]]));
      ext(
        g,
        [
          [-hv, 3.62],
          [hv, 3.62],
          [hv * 0.6, 3.9],
          [0, 4.0],
          [-hv * 0.6, 3.9]
        ],
        0,
        p => n([0, p[1], p[0]]),
        n,
        { back: false }
      );
      g.pop();
    }
    strecha(g, kab2 - 0.16, vB + 0.18, hv + 0.1, 3.58, 0.44, lak('#6d6a62', q, { bl: 0, k: 1.3 }));
  }
  if (up('kamna')) {
    if (korba) kominek(g, -5.9, 3.92, -0.5, 0.85, q, { R: 0.09 });
    else {
      dil(g, -4.62, 1.27, 0.92, 0.5, 0.62, 0.5, '#2c2a27', { b: 0.05, e: KOV });
      kominek(g, -4.62, 1.89, 0.92, 1.75, q, { R: 0.09 });
    }
  }
  if (q.nak > 0 && !up('korba3')) {
    const m = korba ? kab2 : -6.35;
    if (!up('korba')) kupa(g, q, m, up('kamna') ? -5.0 : vB - 0.06, hv - 0.05, 2.1, 2.45 + 0.7 * q.nak, 1.3, '#66684a');
    naklad(g, r, q, bud + 0.05, m - 0.12, -1.28, 1.28, 1.27, 3, { krok: 0.86, h: 0.6, sud: true, hrube: true, nak: q.nak * 0.85 });
  }
  if (up('skrys')) skrys(g, -7.4, 0.46, 0, 1.6, 0.46, 1.7, q);
  g.pop();
  if (V) for (let i = 0; i < 4; i++) dil(g, -9.3, yK + i * 0.19, 0, i % 2 ? 0.26 : 1.3, 0.18, i % 2 ? 2.0 : 0.26, w, { rovny: true });
  vybava(g, 'parni', q, o.up, ['#46564a', '#d0c7ac']);
}
/** Temeno kolejí a čelo rámu s nárazníky, spřáhlem a trubkami; dir = +1 předek. */
const YK = 0.2;
function celnik(g: GB, x: number, y: number, dir: number, c: CF, q: Stav, o: { w?: number; bez?: boolean } = {}) {
  dil(g, x, y - 0.14, 0, 0.16, 0.4, o.w ?? 2.6, c, { b: 0.03 });
  for (const s of [1, -1]) {
    if (o.bez && s > 0) continue;
    const P = [0.1, 0, 0.09, 0.2, 0.2, 0.21, 0.22, 0.25, 0, 0.28];
    if (dir > 0) rotX(g, x + 0.06, y + 0.08, s * 0.88, P, '#33342f', 10, { e: KOV * 0.5 });
    else rotX(g, x - 0.34, y + 0.08, s * 0.88, [0, 0, 0.22, 0.03, 0.2, 0.07, 0.09, 0.08, 0.1, 0.3], '#33342f', 10, { e: KOV * 0.5 });
  }
  tyc(g, [x + dir * 0.08, y + 0.02, 0, x + dir * 0.24, y - 0.06, 0, x + dir * 0.2, y - 0.3, 0], 0.035, '#4b4742', { seg: 5, e: KOV });
  void q;
}
/** Podvozek se dvěma nebo třemi nápravami pod středem x: kola, rám, ložiska a pružiny. */
function podvozekX(g: GB, x: number, N: number[], R: number, c: CF, chybi = -1) {
  const y = YK + R,
    a = N[0] - R * 0.7,
    b = N[N.length - 1] + R * 0.7;
  obe(g, sd => {
    N.forEach((n, i) => {
      if (i === chybi && sd > 0) return;
      g.at(x + n, y, 0.76, g => zelkolo(g, R, dk('#5d5048', 1), { seg: 12 }));
      dil(g, x + n, y - 0.13, 1.0, 0.26, 0.3, 0.15, c, { b: 0.025 });
    });
    lat(g, [x + a, y + 0.2, 0.99, x + b, y + 0.2, 0.99], 0.11, 0.18, c, { n: 2 });
    for (let i = 0; i < N.length - 1; i++) {
      const m = x + (N[i] + N[i + 1]) / 2;
      for (const k of [-0.09, 0.09]) g.at(m + k, y - 0.12, 1.04, g => rot(g, B2([0.055, 0, 0.055, 0.24]), '#2c2925', { seg: 7 }));
      dil(g, m, y - 0.2, 1.0, 0.42, 0.09, 0.16, c, { rovny: true });
    }
  });
  for (const n of N) tyc(g, [x + n, y, -0.7, x + n, y, 0.7], 0.075, '#2b2825', { seg: 5 });
}
/** Zábradlí podél boku: sloupky a dvě madla. */
function zabradli(g: GB, x0: number, x1: number, y: number, z: number, h: number, n: number, c: CF) {
  for (let i = 0; i <= n; i++) lat(g, [lp(x0, x1, i / n), y, z, lp(x0, x1, i / n), y + h, z], 0.028, 0.028, c, { cap: false });
  for (const k of [0.55, 1]) lat(g, [x0, y + h * k, z, x1, y + h * k, z], 0.028, 0.028, c, { cap: false });
}
/** Lucerna: plechový domek se skly, svítí, když je zapnuto. */
function lucerna(g: GB, x: number, y: number, z: number, q: Stav, k = 1) {
  g.push().t(x, y, z).s(k);
  g.box(0.17, 0.03, 0.17, '#2c2925', { ao: 0 });
  const [c, e] = zar('#ffc070', 1.3);
  g.at(0, 0.03, 0, g => g.box(0.13, 0.17, 0.13, q.on ? hx(c) : '#6f7b78', { ao: 0, e: q.on ? e : -0.6 }));
  for (const a of [-0.07, 0.07]) for (const b of [-0.07, 0.07]) g.at(a, 0.03, b, g => g.box(0.018, 0.18, 0.018, '#2c2925', { ao: 0 }));
  g.t(0, 0.2, 0);
  rot(g, B2([0.12, 0, 0.05, 0.07, 0.03, 0.12, 0, 0.12]), '#2c2925', { seg: 6 });
  tyc(g, [0, 0.11, -0.05, 0, 0.19, 0, 0, 0.11, 0.05], 0.01, '#2c2925', { seg: 3 });
  g.pop();
}
/** Šlapací drezína: prkenná plošina na čtyřech kolech, uprostřed kozlík s vahadlem pro dva. */
function drezina(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    w = drev('#8a6a44', q, 2),
    w2 = drev('#6d5134', q),
    Z = lak('#8c3b28', q, { bl: 0, f: 3, k: 1.1 }),
    CK = lak('#33342f', q, { bl: 0, f: 3, k: 0.9, s: 5 }),
    y0 = 0.78,
    hz = 0.86;
  if (!o.bezKoleji) kolejX(g, r, -2.3, 2.3, q);
  g.push();
  if (V) g.t(0, -0.05, 0).rx(0.05).rz(-0.03);
  // podélníky, příčníky a prkna plošiny
  for (const z of [-0.52, 0.52]) lat(g, [-1.42, y0 - 0.1, z, 1.42, y0 - 0.1, z], 0.13, 0.17, w2, { n: 3 });
  for (const x of [-1.3, 0, 1.3]) lat(g, [x, y0 - 0.02, -hz + 0.05, x, y0 - 0.02, hz - 0.05], 0.12, 0.07, w2, { n: 2 });
  latka(g, DREVO, () => {
    for (let i = 0; i < 15; i++) {
      if (V && (i === 4 || i === 10)) continue;
      const x = -1.4 + (i + 0.5) * 0.187;
      dil(g, x, y0, r.f(-0.02, 0.02), 0.172, 0.055, hz * 2, p => dk(w(p), 0.78 + 0.4 * nz(i * 2.7, 3)), {
        rovny: true,
        ry: V ? r.f(-0.04, 0.04) : 0
      });
    }
  });
  for (const x of [-0.82, 0.82]) {
    tyc(g, [x, YK + 0.25, -0.74, x, YK + 0.25, 0.74], 0.04, '#3a3632', { seg: 6 });
  }
  obe(g, sd => {
    for (const x of [-0.82, 0.82]) {
      if (V && x > 0 && sd > 0) continue;
      g.at(x, YK + 0.25, 0.76, g => zelkolo(g, 0.25, Z, { seg: 13, lou: 6 }));
      dil(g, x, YK + 0.16, 0.56, 0.18, 0.2, 0.12, CK, { b: 0.02 });
    }
  });
  // ozubené kolo a řetěz pod plošinou
  g.at(0.1, YK + 0.27, 0.3, g => zelkolo(g, 0.19, CK, { seg: 11, lou: 5 }));
  // kozlík: dvě áčka spojená čepem
  const vr = 1.66;
  for (const z of [-0.2, 0.2]) {
    tyc(g, [-0.42, y0 + 0.05, z * 1.5, 0, vr, z, 0.42, y0 + 0.05, z * 1.5], 0.036, Z, { seg: 6 });
    tyc(g, [-0.24, y0 + 0.44, z * 1.25, 0.24, y0 + 0.44, z * 1.25], 0.024, Z, { seg: 5 });
  }
  tyc(g, [0, vr, -0.26, 0, vr, 0.26], 0.045, OCEL, { seg: 7, e: KOV });
  // vahadlo s madly na obou koncích, táhlo dolů ke klice
  const nk = V ? 0.34 : 0.2;
  g.push().t(0, vr, 0).rz(nk);
  lat(g, [V ? -0.4 : -1.08, 0.03, 0, 1.08, 0.03, 0], 0.075, 0.1, w2, { n: 3 });
  for (const x of V ? [1.08] : [-1.08, 1.08]) {
    tyc(g, [x, 0.03, -0.46, x, 0.03, 0.46], 0.026, OCEL, { seg: 6, e: KOV });
    for (const s of [-1, 1]) tyc(g, [x, 0.03, s * 0.24, x, 0.03, s * 0.46], 0.036, '#2a2018', { seg: 6 });
  }
  g.pop();
  tyc(g, [0.42, vr + Math.sin(nk) * 0.42, 0.06, 0.22, YK + 0.42, 0.2], 0.024, OCEL, { seg: 5, e: KOV });
  // sedátko z bedny, brzda, lucerna na tyči vpředu
  if (!V) {
    tyc(g, [1.3, y0 + 0.05, 0.7, 1.33, 1.6, 0.7], 0.024, CK, { seg: 5 });
    lucerna(g, 1.34, 1.58, 0.7, q, 1.25);
    tyc(g, [-0.62, y0 + 0.05, 0.62, -0.72, 1.18, 0.62], 0.02, OCEL, { seg: 5, e: KOV });
    g.at(-0.72, 1.18, 0.62, g => rot(g, B2([0.035, 0, 0.035, 0.05, 0, 0.06]), RED, { seg: 6 }));
  }
  // nářadí: lopata a páčidlo přivázané na kraji, bedýnka
  latka(g, DREVO, () => tyc(g, [-1.2, y0 + 0.1, -0.74, 0.5, y0 + 0.1, -0.7], 0.022, '#8a6b42', { seg: 5 }));
  dil(g, 0.68, y0 + 0.07, -0.7, 0.34, 0.025, 0.26, OCEL, { b: 0.02, e: KOV });
  if (!V) bedna(g, 1.02, y0 + 0.055, -0.36, 0.44, 0.26, 0.6, '#5f6a48', q, 0.05, true);
  if (up('korba')) {
    ohrada(g, -1.44, -0.5, hz + 0.02, y0 + 0.06, 0.36, 2, w2, { sl: 2, ks: '#3a3631', tl: 0.03, sp: 0.7 });
  }
  if (q.nak > 0) naklad(g, r, q, -1.38, -0.56, -0.72, 0.72, y0 + 0.055, up('korba') ? 3 : 2, { krok: 0.42, h: 0.3, kufry: true, hrube: true });
  if (up('pluh') && !V) pluh(g, 1.86, YK + 0.03, 0.98, 0.42, 0.36, q, { zad: 0.12 });
  g.pop();
  if (V) {
    g.push().t(1.5, 0.12, 1.32).rx(-1.4).rz(0.5);
    zelkolo(g, 0.25, Z, { seg: 13, lou: 6 });
    g.pop();
  }
}
/** Motorová drezína: oprýskaná oranžová kabina s krátkým čumákem, za ní korba s jeřábkem na kolejnice. */
function motorova(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    N = natery(o.up, '#c07a2a', '#d8ceb0'),
    P = lak(N[0], q, { bl: 0.9, f: 1.7 }),
    KR = lak(N[1], q, { bl: 0, f: 1.9, k: 0.8, s: 3 }),
    CK = lak('#33342f', q, { bl: 0, f: 1.8, k: 0.9, s: 6 }),
    w = drev('#7a5a3a', q),
    hc = 1.22,
    yR = 0.92;
  if (!o.bezKoleji) kolejX(g, r, -3.9, 3.9, q);
  g.push();
  if (V) g.t(0, -0.06, 0).rx(-0.035).rz(0.015);
  const od = g.pos.length;
  // rám a čelníky
  dil(g, 0, 0.68, 0, 6.5, 0.24, 1.9, p => dk(CK(p), 0.8), { rovny: true });
  celnik(g, 3.26, 0.82, 1, lak('#a23a28', q, { bl: 0, f: 2 }), q, { w: 2.4, bez: V });
  celnik(g, -3.26, 0.82, -1, lak('#a23a28', q, { bl: 0, f: 2 }), q, { w: 2.4 });
  obe(g, sd => {
    for (const x of [-1.95, 1.95]) {
      if (V && x > 0 && sd > 0) continue;
      g.at(x, YK + 0.37, 0.76, g => zelkolo(g, 0.37, dk('#6a4030', 1), { seg: 13 }));
      dil(g, x, YK + 0.24, 1.02, 0.28, 0.28, 0.14, CK, { b: 0.03 });
      tyc(g, [x - 0.55, 0.72, 1.08, x, 0.6, 1.1, x + 0.55, 0.72, 1.08], 0.038, '#3a3630', { seg: 4 });
    }
    // stupátko ke dveřím a výstražné pruhy na rámu
    dil(g, 0.95, 0.38, 1.18, 0.6, 0.03, 0.24, CK, { rovny: true });
    for (const x of [0.68, 1.22]) lat(g, [x, 0.38, 1.2, x, 0.74, 1.02], 0.03, 0.04, CK, { cap: false });
    for (let i = 0; i < 5; i++)
      q4(
        g,
        [-2.9 + i * 0.6, 0.7, 0.956],
        [-2.7 + i * 0.6, 0.7, 0.956],
        [-2.55 + i * 0.6, 0.9, 0.956],
        [-2.75 + i * 0.6, 0.9, 0.956],
        bar(KR, [i, 1, sd])
      );
  });
  for (const x of [-1.95, 1.95]) tyc(g, [x, YK + 0.37, -0.7, x, YK + 0.37, 0.7], 0.07, '#2b2825', { seg: 5 });
  // čumák s mřížkou a dvěma světly
  dil(g, 2.62, yR, 0, 1.02, 0.82, 1.7, P, { b: 0.1 });
  for (let i = 0; i < 5; i++) lat(g, [3.14, yR + 0.24 + i * 0.09, -0.4, 3.14, yR + 0.24 + i * 0.09, 0.4], 0.02, 0.045, '#1d1a17', { cap: false });
  for (const s of [1, -1]) reflektor(g, 3.14, yR + 0.42, s * 0.62, 0.15, q, { kruh: KR, pryc: V && s > 0 });
  for (const [a, b, f] of [
    [0, 0.42, 1],
    [0.42, 0.84, -1]
  ])
    q4(g, [3.138, yR + 0.06, a * 0.9 - 0.4 * f], [3.138, yR + 0.06, a * 0.9 - 0.4 * f - 0.16], [3.138, yR + 0.17, b * 0.9 - 0.4 * f - 0.16], [3.138, yR + 0.17, b * 0.9 - 0.4 * f], '#1d1a17'); // prettier-ignore
  // kabina: dole barva, nahoře smetanová, okna kolem dokola
  const X0 = 0.18,
    X1 = 2.14,
    yS = 1.78,
    yT = 2.66;
  obe(g, sd => {
    const K = (c: (p: V3) => C3) => (p: V3) => c([p[0], p[1], p[2] * sd]);
    pn(g, [X0, yR, hc], [X1, yR, hc], [X1, yS, hc], [X0, yS, hc], 5, 3, K(P));
    pn(g, [X0, yS, hc], [X1, yS, hc], [X1 - 0.1, yT, hc - 0.06], [X0, yT, hc - 0.06], 5, 2, K(KR));
    if (V && sd > 0) dil(g, 1.0, yR + 0.04, hc - 0.02, 0.66, 1.6, 0.06, TMA, { rovny: true });
    else {
      for (const x of [0.66, 1.34]) cara(g, [x, yR + 0.06, hc + 0.006, x, yS, hc + 0.006], 0.02, [0, 0, 1], '#3a2412');
      dil(g, 1.26, yR + 0.66, hc + 0.02, 0.12, 0.03, 0.03, CHROM, { rovny: true, e: KOV });
      okno(g, r, q, [[0.72, yS + 0.08, hc], [1.28, yS + 0.08, hc], [1.28, yT - 0.12, hc - 0.05], [0.72, yT - 0.12, hc - 0.05]], { sv: 0.6, w: 0.04, sil: sd > 0 ? [[0.5, 0.6, 0.62]] : [] }); // prettier-ignore
    }
    okno(g, r, q, [[1.42, yS + 0.08, hc], [1.98, yS + 0.08, hc], [1.92, yT - 0.12, hc - 0.05], [1.42, yT - 0.12, hc - 0.05]], { sv: 0.6, w: 0.04 }); // prettier-ignore
    okno(g, r, q, [[0.26, yS + 0.08, hc], [0.58, yS + 0.08, hc], [0.58, yT - 0.12, hc - 0.05], [0.26, yT - 0.12, hc - 0.05]], { sv: 0.5, w: 0.04 }); // prettier-ignore
    if (!vzhled(o.up, 'v')) naBok(g, sd, 1.68, yR + 0.24, hc + 0.012, () => napis(g, '07', 0.3, p => KR(p), { t: 0.055 }));
  });
  pn(g, [X1, yR, hc], [X1, yR, -hc], [X1, yS, -hc], [X1, yS, hc], 4, 2, P);
  pn(g, [X1, yS, hc], [X1, yS, -hc], [X1 - 0.1, yT, -hc + 0.06], [X1 - 0.1, yT, hc - 0.06], 4, 2, KR);
  for (const s of [1, -1])
    okno(g, r, q, [[X1 - 0.008, yS + 0.07, s * 0.58 + 0.5], [X1 - 0.008, yS + 0.07, s * 0.58 - 0.5], [X1 - 0.09, yT - 0.1, s * 0.58 - 0.48], [X1 - 0.09, yT - 0.1, s * 0.58 + 0.48]], { sv: 0.7, w: 0.05, sil: s > 0 ? [[0.5, 0.5, 0.7]] : [], prask: s < 0 }); // prettier-ignore
  pn(g, [X0, yR, -hc], [X0, yR, hc], [X0, yT, hc - 0.06], [X0, yT, -hc + 0.06], 3, 3, p => dk(P(p), 0.85));
  okno(g, r, q, [[X0, yS + 0.08, -0.6], [X0, yS + 0.08, 0.6], [X0, yT - 0.14, 0.6], [X0, yT - 0.14, -0.6]], { sv: 0.5, w: 0.04 }); // prettier-ignore
  strecha(g, X0 - 0.12, X1 + 0.06, hc + 0.08, yT - 0.02, 0.22, p => dk(CK(p), 1.25));
  // houkačka, maják, výfuk
  tyc(g, [1.5, yT + 0.18, -0.4, 1.5, yT + 0.3, -0.4, 1.95, yT + 0.32, -0.4], [0.03, 0.03, 0.07], CHROM, { seg: 7, e: KOV });
  if (!V) {
    const [c, e] = zar('#ffa030', 0.9);
    g.at(0.7, yT + 0.18, 0.45, g => (rot(g, B2([0.09, 0, 0.08, 0.05]), CK, { seg: 8 }), g.at(0, 0.05, 0, g => rot(g, B2([0.075, 0, 0.07, 0.11, 0, 0.15]), q.on ? c : '#9a5a20', { seg: 8, e: q.on ? e : -0.5 })))); // prettier-ignore
  }
  tyc(g, [2.3, yR + 0.7, -0.92, 2.2, 1.9, -1.3, 2.18, yT + 0.36, -1.3], 0.05, '#4a3a30', { seg: 6 });
  reflektor(g, X1 - 0.02, yT + 0.12, 0.0, 0.11, q, { kruh: CK, hl: 0.12, pryc: V });
  // korba a jeřábek
  const kA = -3.14,
    kB = 0.06;
  latka(g, DREVO, () => pn(g, [kA, yR + 0.02, hc], [kB, yR + 0.02, hc], [kB, yR + 0.02, -hc], [kA, yR + 0.02, -hc], 4, 2, p => dk(w([p[0], 7, p[2]]), 0.75))); // prettier-ignore
  const vy = up('korba') && !up('korba2') ? 0.95 : 0.5;
  ohrada(g, kA, kB, hc, yR + 0.03, vy, up('korba') && !up('korba2') ? 4 : 2, P, { sl: 4, ks: '#3a3430', chybi: V ? 0.35 : 0 });
  if (!up('kamna')) {
    tyc(g, [-0.24, yR, -0.86, -0.24, 2.72, -0.86], 0.065, KR, { seg: 7 });
    tyc(g, [-0.24, 2.66, -0.86, -2.1, 3.0, -0.3], 0.045, KR, { seg: 6 });
    tyc(g, [-0.24, 1.9, -0.86, -1.2, 2.82, -0.57], 0.03, KR, { seg: 5 });
    if (!V) (tyc(g, [-2.06, 2.98, -0.31, -2.06, 2.24, -0.31], 0.012, '#8f8b82', { seg: 3 }), g.at(-2.06, 2.12, -0.31, g => rot(g, B2([0.05, 0, 0.05, 0.08, 0, 0.12]), RED, { seg: 6 }))); // prettier-ignore
  }
  if (q.nak > 0) {
    if ((up('korba') && !up('korba2'))) kupa(g, q, kA + 0.08, kB - 0.1, hc - 0.05, yR + 0.9, yR + 1.05 + 0.6 * q.nak, yR + 0.55, '#66684a');
    else naklad(g, r, q, kA + 0.1, kB - 0.3, -hc + 0.12, hc - 0.12, yR + 0.03, 2, { krok: 0.62, h: 0.42, sud: true, hrube: true });
  } else if (!V) for (let i = 0; i < 3; i++) lat(g, [kA + 0.2, yR + 0.1 + i * 0.03, 0.5 + i * 0.16, kB - 0.4, yR + 0.1 + i * 0.03, 0.42 + i * 0.16], 0.07, 0.12, '#7a5a48', { n: 2, e: KOV * 0.5 }); // prettier-ignore
  if (up('kamna')) kominek(g, 0.5, yT + 0.12, -0.62, 0.8, q, { R: 0.08 });
  if (up('nadrz')) nadrz(g, -1.4, 0.52, 1.12, 0.2, 1.4, '#8c3b28', q);
  if (up('skrys')) skrys(g, 0, 0.36, 0, 1.4, 0.34, 1.4, q);
  if (up('radio') && !up('radio2')) antena(g, 0.42, yT + 0.12, 0.7, 1.7);
  if (up('kulomet') && !up('kulomet2')) g.at(1.2, yT + 0.17, 0, g => (rot(g, B2([0.42, 0, 0.42, 0.06, 0.34, 0.06]), '#4a4c40', { seg: 12 }), kulomet(g, q, { h: 0.3, k: 1.1 }))); // prettier-ignore
  if (up('pancir'))
    obe(g, () => {
      pancir(g, [X0 + 0.06, yR + 0.1, hc + 0.03, X1 - 0.1, yR + 0.1, hc + 0.03, X1 - 0.14, yT - 0.3, hc + 0.01, X0 + 0.06, yT - 0.3, hc + 0.01], q, { ny: 6, pr: [0.24, 0.68, 0.66, 0.82], c: platy(o.up, '#6b6c66') }); // prettier-ignore
      pancir(g, [kA + 0.1, yR + 0.04, hc + 0.05, kB - 0.1, yR + 0.04, hc + 0.05, kB - 0.1, yR + 0.8, hc + 0.05, kA + 0.1, yR + 0.8, hc + 0.05], q, { ny: 6, c: platy(o.up, '#6b6c66') }); // prettier-ignore
    });
  if (up('pluh') && !up('pluh2') && !V) pluh(g, 4.16, YK + 0.05, 1.34, 0.72, 0.5, q, { zad: 0.2 });
  if (q.zle)
    buch(g, od, [
      [2.9, 1.5, 0.8, 0.6, -0.12, -0.08, -0.06],
      [0.5, 1.4, 1.2, 0.6, 0, 0, -0.1],
      [-2.4, 1.3, 1.2, 0.7, 0, -0.04, -0.08]
    ]);
  g.pop();
  if (V) for (let i = 0; i < 3; i++) dil(g, 1.95, YK + i * 0.14, i % 2 ? 0 : 0.2, i % 2 ? 1.0 : 0.22, 0.13, i % 2 ? 0.22 : 1.3, w, { rovny: true });
  vybava(g, 'motorova', q, o.up, ['#c07a2a', '#d8ceb0']);
}
/** Dieselová lokomotiva s dlouhou kapotou a krytý vagon: tahoun, který se rozjede na první zatočení. */
function vlak(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    N = natery(o.up, '#35604a', '#d8b04a'),
    P = lak(N[0], q, { bl: 0, f: 1.1 }),
    ZL = lak(N[1], q, { bl: 0, f: 1.6, k: 0.8, s: 3 }),
    CK = lak('#33342f', q, { bl: 0, f: 1.3, k: 0.9, s: 6 }),
    RU = lak('#a23a28', q, { bl: 0, f: 1.5, k: 0.7, s: 2 }),
    KR = lak('#d0c7ac', q, { bl: 0, f: 2, k: 0.7, s: 8 }),
    D = lak(lakVozu(o.up, '#7d4634', 1), q, { bl: 0, f: 1.2, k: 0.5, s: 8 }),
    w = drev('#6f5a44', q);
  if (!o.bezKoleji) kolejX(g, r, -11.4, 11.2, q);
  // ═══ lokomotiva ═══
  g.push();
  if (V) g.t(0, -0.06, 0.05).rx(-0.02).rz(-0.008);
  let od = g.pos.length;
  const xA = 0.55,
    xB = 10.7,
    yL = 1.42;
  dil(g, (xA + xB) / 2, 1.08, 0, xB - xA, 0.3, 2.5, p => dk(CK(p), 0.85), { rovny: true });
  dil(g, (xA + xB) / 2, 1.38, 0, xB - xA, 0.05, 2.86, p => dk(CK(p), 1.1), { rovny: true });
  podvozekX(g, 2.55, [-1.08, 0, 1.08], 0.47, CK, V ? 1 : -1);
  podvozekX(g, 8.6, [-1.08, 0, 1.08], 0.47, CK);
  // palivová nádrž mezi podvozky a vzduchojemy
  dil(g, 5.6, 0.5, 0, 2.3, 0.6, 2.1, p => dk(CK(p), 0.9), { b: 0.12 });
  for (const s of [1, -1]) nadrz(g, 5.6, 1.12, s * 1.16, 0.13, 1.8, '#46564a', q);
  celnik(g, xB + 0.02, 1.14, 1, RU, q, { bez: V });
  celnik(g, xA - 0.02, 1.14, -1, RU, q);
  // kapota: skříň s mřížemi a dvířky, nahoře výdechy
  const hA = 3.72,
    hB = 10.12,
    hk = 0.92,
    yH = 2.98;
  dil(g, (hA + hB) / 2, yL, 0, hB - hA, yH - yL, hk * 2, p => dk(P(p), lp(0.82, 1.08, sst(1.4, 2.8, p[1]))), { b: 0.12, top: p => dk(CK(p), 1.2) });
  obe(g, sd => {
    // žlutý pás podél kapoty
    q4(g, [hA + 0.06, 2.02, hk + 0.006], [hB - 0.1, 2.02, hk + 0.006], [hB - 0.1, 2.18, hk + 0.006], [hA + 0.06, 2.18, hk + 0.006], bar(ZL, [4, 2, sd]), bar(ZL, [8, 2, sd])); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const x = hA + 0.36 + i * 0.86;
      cara(g, [x, yL + 0.1, hk + 0.008, x, yH - 0.16, hk + 0.008], 0.02, [0, 0, 1], '#1a2620');
      if (i < 6 && i !== 2) dil(g, x + 0.72, 1.86, hk + 0.01, 0.04, 0.16, 0.03, OCEL, { rovny: true, e: KOV });
    }
    // mříže chladiče u předku a sání uprostřed
    for (const [a, b, y0, y1] of [
      [8.4, 9.72, 2.26, 2.84],
      [5.5, 6.5, 2.34, 2.8]
    ]) {
      q4(g, [a, y0, hk + 0.007], [b, y0, hk + 0.007], [b, y1, hk + 0.007], [a, y1, hk + 0.007], '#12100e');
      for (let i = 0; i < 6; i++) lat(g, [a, lp(y0, y1, (i + 0.5) / 6), hk + 0.02, b, lp(y0, y1, (i + 0.5) / 6), hk + 0.02], 0.03, 0.035, '#53584f', { cap: false }); // prettier-ignore
    }
    if (!o.up?.some(u => u.startsWith('j:'))) naBok(g, sd, 7.45, 2.36, hk + 0.012, () => napis(g, '3-52', 0.34, p => ZL(p), { t: 0.06 }));
    // ochoz se zábradlím a schůdky
    zabradli(g, hA + 0.1, xB - 0.12, yL, 1.36, 0.86, 7, ZL);
    for (const x of [xB - 0.3, xA + 0.34]) for (const y of [0.52, 0.9]) dil(g, x, y, 1.24, 0.42, 0.035, 0.26, CK, { rovny: true });
    dil(g, xB - 0.02, 1.62, sd * 0 + 0.98, 0.06, 0.2, 0.2, CK, { rovny: true });
    reflektor(g, xB + 0.02, 1.72, 0.98, 0.1, q, { pryc: V, kruh: KR, hl: 0.05 });
  });
  zabradliX(g, xB - 0.1, yL, 1.36, 0.86, ZL);
  // čelo kapoty: velký reflektor, číslo, výstražné pruhy
  g.push();
  reflektor(g, hB + 0.02, 2.74, 0, 0.2, q, { pryc: V, kruh: KR, hl: 0.08, seg: 14 });
  g.pop();
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1]) {
      const z = s * (0.1 + i * 0.21);
      q4(g, [hB + 0.008, 1.62, z + 0.06], [hB + 0.008, 1.62, z - 0.05], [hB + 0.008, 2.1, z - 0.05 - s * 0.12], [hB + 0.008, 2.1, z + 0.06 - s * 0.12], bar(ZL, [i, 1, s])); // prettier-ignore
    }
  // komín výfuku, ventilátor, houkačky
  g.at(6.0, yH - 0.02, 0, g => (rot(g, B2([0.2, 0, 0.18, 0.26, 0.21, 0.3, 0.14, 0.3, 0.13, 0.05]), CK, { seg: 12 }), g.t(0, 0.1, 0), rot(g, B2([0.14, 0, 0, 0]), TMA, { seg: 10 }))); // prettier-ignore
  g.at(9.0, yH, 0, g => {
    rot(g, B2([0.62, 0, 0.62, 0.09, 0.54, 0.11, 0.52, 0.03, 0, 0.03]), CK, { seg: 16 });
    for (let i = 0; i < 6; i++) (g.push().ry((i / 6) * PI), g.at(0, 0.07, 0, g => g.box(1.1, 0.02, 0.05, '#4d5049', { ao: 0 })), g.pop());
  });
  for (const x of [4.6, 7.5]) dil(g, x, yH, 0, 0.8, 0.08, 1.1, CK, { rovny: true });
  // kabina vzadu, vyšší než kapota
  const c0 = 1.42,
    c1 = 3.72,
    hz = 1.38,
    yC = 3.56;
  obe(g, sd => {
    const K = (p: V3): C3 => dk(P([p[0], p[1], p[2] * sd]), lp(0.82, 1.06, sst(1.4, 3.4, p[1])));
    pn(g, [c0, yL, hz], [c1, yL, hz], [c1, yC, hz], [c0, yC, hz], 5, 5, K);
    q4(g, [c0, 2.02, hz + 0.006], [c1, 2.02, hz + 0.006], [c1, 2.18, hz + 0.006], [c0, 2.18, hz + 0.006], bar(ZL, [1, 2, sd]), bar(ZL, [3, 2, sd]));
    okno(g, r, q, [[1.62, 2.5, hz], [2.48, 2.5, hz], [2.48, 3.24, hz], [1.62, 3.24, hz]], { sv: 0.65, w: 0.05, sil: sd > 0 ? [[0.6, 0.42, 0.66]] : [], c: '#c9bf9e' }); // prettier-ignore
    okno(g, r, q, [[2.66, 2.5, hz], [3.5, 2.5, hz], [3.5, 3.24, hz], [2.66, 3.24, hz]], { sv: 0.65, w: 0.05, c: '#c9bf9e' }); // prettier-ignore
    naBok(g, sd, 2.55, 1.58, hz + 0.012, () => napis(g, '3-52', 0.28, p => KR(p), { t: 0.05 }));
    okno(g, r, q, [[c1, 3.06, 1.3], [c1, 3.06, 0.98], [c1, 3.38, 0.98], [c1, 3.38, 1.3]], { sv: 0.6, w: 0.03, c: '#c9bf9e' }); // prettier-ignore
  });
  pn(g, [c1, yL, hz], [c1, yL, -hz], [c1, yC, -hz], [c1, yC, hz], 4, 4, p => dk(P(p), 0.95));
  okno(g, r, q, [[c1, 3.06, 0.86], [c1, 3.06, -0.86], [c1, 3.4, -0.86], [c1, 3.4, 0.86]], { sv: 0.6, w: 0.04, n: 3, c: '#c9bf9e' }); // prettier-ignore
  pn(g, [c0, yL, -hz], [c0, yL, hz], [c0, yC, hz], [c0, yC, -hz], 4, 4, p => dk(P(p), 0.85));
  for (const s of [1, -1]) okno(g, r, q, [[c0, 2.5, s * 0.66 - 0.42], [c0, 2.5, s * 0.66 + 0.42], [c0, 3.24, s * 0.66 + 0.42], [c0, 3.24, s * 0.66 - 0.42]], { sv: 0.55, w: 0.04, c: '#c9bf9e' }); // prettier-ignore
  strecha(g, c0 - 0.14, c1 + 0.16, hz + 0.08, yC - 0.02, 0.3, p => dk(CK(p), 1.2));
  for (const z of [0.4, 0.62]) tyc(g, [2.9, yC + 0.22, z, 2.9, yC + 0.36, z, 3.4, yC + 0.38, z], [0.03, 0.03, 0.075], CHROM, { seg: 7, e: KOV });
  // krátká přístavba za kabinou
  dil(g, 1.02, yL, 0, 0.78, 0.92, 1.9, p => dk(P(p), 0.95), { b: 0.08 });
  if (V) {
    // otevřená dvířka kapoty a vybraný motor
    q4(g, [4.2, 1.56, hk + 0.012], [5.3, 1.56, hk + 0.012], [5.3, 2.74, hk + 0.012], [4.2, 2.74, hk + 0.012], TMA);
    g.push().t(5.32, 1.56, hk).ry(-1.1);
    dil(g, 0.52, 0, 0, 1.04, 1.18, 0.04, P, { rovny: true });
    g.pop();
    for (let i = 0; i < 4; i++) tyc(g, [4.4 + i * 0.22, 1.6, 0.98, 4.5 + i * 0.2, 1.3, 1.2, 4.44 + i * 0.24, 1.0, 1.3], 0.02, '#5a2f1c', { seg: 4 });
  }
  if (q.zle)
    buch(g, od, [
      [9.6, 2.5, 0.9, 0.9, -0.06, -0.08, -0.1],
      [2.0, 2.0, 1.38, 0.7, 0, 0, -0.13],
      ...(V
        ? [
            [2.6, 3.7, 0.4, 0.9, 0, -0.2, 0],
            [7.0, 2.9, 0.6, 0.9, 0, -0.16, -0.12]
          ]
        : [])
    ]);
  if (up('pancir'))
    obe(g, () => {
      for (const [a, b] of [
        [3.9, 5.9],
        [5.96, 7.96],
        [8.02, 10.0]
      ])
        pancir(g, [a, 1.5, hk + 0.05, b, 1.5, hk + 0.05, b, 2.7, hk + 0.05, a, 2.7, hk + 0.05], q, {
          ny: 6,
          pr: [0.3, 0.6, 0.7, 0.72],
          c: platy(o.up, '#6b6c66')
        });
      pancir(g, [c0 + 0.03, 2.3, hz + 0.05, c1 - 0.03, 2.3, hz + 0.05, c1 - 0.03, 3.4, hz + 0.05, c0 + 0.03, 3.4, hz + 0.05], q, { ny: 6, pr: [0.15, 0.42, 0.85, 0.56] , c: platy(o.up, '#76756f') }); // prettier-ignore
    });
  if (up('kulomet') && !up('kulomet2')) g.at(2.3, yC + 0.24, 0, g => (rot(g, B2([0.5, 0, 0.5, 0.07, 0.42, 0.07]), '#4a4c40', { seg: 12 }), kulomet(g, q, { h: 0.32, k: 1.3 }))); // prettier-ignore
  if (up('radio') && !up('radio2')) antena(g, 1.62, yC + 0.12, -0.9, 2.1);
  if (up('nadrz')) nadrz(g, 1.02, 2.6, 0, 0.28, 1.7, '#8c3b28', q, true);
  if (up('pluh') && !up('pluh2') && !V) pluh(g, 11.62, 0.27, 1.42, 0.95, 0.62, q, { zad: 0.28 });
  g.pop();
  if (V) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) dil(g, 2.55 + (i % 2 ? s * 0.4 : 0), YK + i * 0.2, i % 2 ? 0 : s * 0.4, i % 2 ? 0.24 : 1.2, 0.19, i % 2 ? 1.2 : 0.24, w, { rovny: true }); // prettier-ignore

  // ═══ krytý vagon ═══
  g.push();
  if (V) g.t(-5.5, 0, 0).rz(-0.02).rx(0.02).t(5.5, 0, 0);
  od = g.pos.length;
  const vA = -10.7,
    vB = -0.75,
    vm = (vA + vB) / 2,
    vz = 1.42,
    yV = 1.24,
    yN = 3.42;
  dil(g, vm, 0.98, 0, vB - vA, 0.26, 2.4, p => dk(CK(p), 0.9), { rovny: true });
  podvozekX(g, -2.75, [-0.86, 0.86], 0.46, CK);
  podvozekX(g, -8.7, [-0.86, 0.86], 0.46, CK, V ? 0 : -1);
  celnik(g, vB + 0.02, 1.14, 1, dk('#3a3430', 1), q);
  celnik(g, vA - 0.02, 1.14, -1, dk('#3a3430', 1), q);
  const dA = vm - 1.05,
    dB = vm + 1.05,
    otev = q.nak > 0.3 || V;
  obe(g, sd => {
    const T = (p: V3): C3 => dk(D([p[0], p[1], p[2] * sd]), lp(0.8, 1.08, sst(1.2, 3.2, p[1])));
    prkna(g, vA, dA, yV, yN, vz, 18, T, V && sd > 0 ? i => i === 5 || i === 11 : undefined);
    prkna(g, dB, vB, yV, yN, vz, 18, T, V && sd > 0 ? i => i === 9 : undefined);
    // ocelové sloupky, vzpěry a lišty
    for (const x of [vA + 0.05, vA + 1.95, dA, dB, vB - 1.95, vB - 0.05]) lat(g, [x, yV - 0.06, vz + 0.03, x, yN, vz + 0.03], 0.06, 0.1, CK, { cap: false, up: [1, 0, 0] }); // prettier-ignore
    for (const [a, b] of [
      [vA + 0.05, vA + 1.95],
      [vB - 0.05, vB - 1.95]
    ])
      lat(g, [a, yN - 0.1, vz + 0.03, b, yV + 0.06, vz + 0.03], 0.05, 0.08, CK, { cap: false });
    lat(g, [vA, yN, vz + 0.02, vB, yN, vz + 0.02], 0.08, 0.1, CK, { cap: false });
    // posuvná vrata: zavřená, nebo odsunutá a za nimi teplo a náklad
    const po = otev && sd > 0 ? 1.72 : 0;
    if (po) {
      const [c, e] = zar('#ff9a3c', 0.5),
        zz = vz - 1.05,
        S = (k: number) => (q.on ? dk(c, k) : dk('#2a211a', k)),
        E = q.on ? e : 0;
      q4(g, [dA, yV, zz], [dB, yV, zz], [dB, yN, zz], [dA, yN, zz], S(0.5), S(0.5), S(0.9), S(0.9), E);
      q4(g, [dA, yV + 0.01, vz], [dB, yV + 0.01, vz], [dB, yV + 0.01, zz], [dA, yV + 0.01, zz], S(0.22), S(0.22), S(0.4), S(0.4), E);
      q4(g, [dB, yV, zz], [dB, yV, vz], [dB, yN, vz], [dB, yN, zz], S(0.4), S(0.15), S(0.25), S(0.6), E);
      q4(g, [dA, yV, vz], [dA, yV, zz], [dA, yN, zz], [dA, yN, vz], S(0.15), S(0.4), S(0.6), S(0.25), E);
      if (q.nak > 0) naklad(g, r, q, dA + 0.1, dB - 0.1, vz - 0.95, vz - 0.12, yV, 3, { krok: 0.62, h: 0.5, hrube: true, nak: 0.45 + 0.4 * q.nak });
    }
    g.push().t(po, 0, 0.07);
    prkna(g, dA - 0.06, dB + 0.06, yV + 0.02, yN - 0.06, vz, 8, p => dk(T(p), 1.12));
    for (const y of [yV + 0.3, yN - 0.4]) lat(g, [dA - 0.06, y, vz + 0.02, dB + 0.06, y, vz + 0.02], 0.03, 0.1, CK, { cap: false });
    lat(g, [dA, yV + 0.34, vz + 0.02, dB, yN - 0.44, vz + 0.02], 0.03, 0.08, CK, { cap: false });
    g.pop();
    lat(g, [dA - 0.1, yN - 0.03, vz + 0.1, dB + 1.8, yN - 0.03, vz + 0.1], 0.05, 0.06, CK, { cap: false });
    naBok(g, sd, vA + 3.0, 2.62, vz + 0.016, () => napis(g, '40-268', 0.32, p => dk(KR([p[0], p[1], 3]), 0.95), { t: 0.05 }));
    // okýnka pod střechou
    for (const x of [vA + 1.0, vB - 1.0])
      okno(g, r, q, [[x - 0.34, 2.86, vz + 0.01], [x + 0.34, 2.86, vz + 0.01], [x + 0.34, 3.2, vz + 0.01], [x - 0.34, 3.2, vz + 0.01]], { sv: up('kamna') || q.on ? 0.5 : 0, w: 0.05, c: '#3a3430' }); // prettier-ignore
  });
  for (const [x, s] of [
    [vA, -1],
    [vB, 1]
  ]) {
    g.push()
      .t(x, 0, 0)
      .ry((s * PI) / 2);
    prkna(g, -vz, vz, yV, yN, 0, 10, p => dk(D([p[2], p[1], p[0]]), 0.92));
    ext(g, [[-vz, yN], [vz, yN], [vz * 0.6, yN + 0.27], [0, yN + 0.36], [-vz * 0.6, yN + 0.27]], 0, p => D([0, p[1], p[0]]), D, { back: false }); // prettier-ignore
    g.pop();
  }
  strecha(g, vA - 0.14, vB + 0.14, vz + 0.12, yN - 0.02, 0.42, lak('#6d6a62', q, { bl: 0, k: 1.3 }));
  zebrikX(g, vA - 0.06, -0.9, yV, yN + 0.1, 0.42, 7, CK);
  if (q.zle)
    buch(g, od, [
      [-3.4, 2.4, 1.4, 0.9, 0, -0.05, -0.1],
      [-9.6, 2.0, 1.4, 0.8, 0, 0, -0.14]
    ]);
  if (up('korba') && !up('korba2')) {
    kupa(g, q, vA + 0.5, vB - 0.5, 1.2, yN + 0.12, yN + 0.78, yN + 0.05, '#66684a');
  }
  if (up('kamna')) kominek(g, vB - 2.3, yN + 0.3, 0.5, 0.95, q, { R: 0.09 });
  if (up('skrys')) skrys(g, vm, 0.46, 0, 1.6, 0.46, 1.7, q);
  g.pop();
  tyc(g, [vB + 0.1, 1.06, 0, -0.1, 0.96, 0, xA, 1.06, 0], 0.05, '#4b4742', { seg: 5, e: KOV });
  vybava(g, 'vlak', q, o.up, ['#35604a', '#d8b04a']);
}
/** Zábradlí napříč (rovina x = konst.). */
function zabradliX(g: GB, x: number, y: number, hz: number, h: number, c: CF) {
  for (const z of [-hz, -hz / 3, hz / 3, hz]) lat(g, [x, y, z, x, y + h, z], 0.028, 0.028, c, { cap: false });
  for (const k of [0.55, 1]) lat(g, [x, y + h * k, -hz, x, y + h * k, hz], 0.028, 0.028, c, { cap: false });
}
/** Pancéřovaný trup vozu: dole svislé pláty, nahoře zkosené dovnitř; n = na kolik plátů je bok dělený, pr = průzory. */
function trup(
  g: GB,
  q: Stav,
  x0: number,
  x1: number,
  o: {
    hz: number;
    hv: number;
    y0: number;
    y1: number;
    y2: number;
    n: number;
    c: Cl;
    pr?: (i: number) => number[] | undefined;
    ph?: (i: number) => number[] | undefined;
    zk?: number;
  }
) {
  const { hz, hv, y0, y1, y2, n, c } = o,
    k = o.zk ?? 0.35,
    L = (x1 - x0) / n;
  obe(g, () => {
    for (let i = 0; i < n; i++) {
      const a = x0 + i * L,
        b = a + L,
        A = a + (i === 0 ? k : 0),
        B = b - (i === n - 1 ? k : 0);
      pancir(g, [a + 0.012, y0, hz, b - 0.012, y0, hz, b - 0.012, y1, hz, a + 0.012, y1, hz], q, { ny: 5, pr: o.pr?.(i), c, t: 0.03 });
      pancir(g, [a + 0.012, y1 + 0.01, hz, b - 0.012, y1 + 0.01, hz, B - 0.012, y2, hv, A + 0.012, y2, hv], q, { ny: 5, pr: o.ph?.(i), c, t: 0.03 });
      // zásuvka přes spáru
      if (i) lat(g, [a, y0 + 0.04, hz + 0.02, a, y1 - 0.02, hz + 0.02], 0.02, 0.09, dk(c, 0.8), { cap: false, up: [1, 0, 0] });
    }
  });
  const P = lak(c, q, { bl: 0, f: 1.4, k: 1.2 });
  for (const [x, X, s] of [
    [x1, x1 - k, 1],
    [x0, x0 + k, -1]
  ]) {
    pancir(g, [x, y0, s * hz, x, y0, -s * hz, x, y1, -s * hz, x, y1, s * hz], q, { ny: 5, c, t: 0.03 });
    pancir(g, [x, y1 + 0.01, s * hz, x, y1 + 0.01, -s * hz, X, y2, -s * hv, X, y2, s * hv], q, { ny: 5, c, t: 0.03 });
  }
  pn(g, [x0 + k, y2, hv], [x1 - k, y2, hv], [x1 - k, y2, -hv], [x0 + k, y2, -hv], 6, 2, p => dk(P(p), 1.12));
}
/** Otočná věž: válec se zkoseným vrškem, poklop, hlaveň o délce L natočená o ry. */
function vez(g: GB, q: Stav, x: number, y: number, z: number, R: number, L: number, ry: number, c: Cl) {
  const P = lak(c, q, { bl: 0, f: 1.8, k: 1.1, s: x });
  g.push().t(x, y, z).ry(ry);
  rot(g, B2([R * 1.12, 0, R * 1.12, 0.07]), dk(c, 0.7), { seg: 18 });
  rot(g, B2([R, 0.07, R * 0.97, 0.42, R * 0.74, 0.62, 0, 0.66]), p => dk(P(p), lp(0.85, 1.12, p[1] / 0.6)), { seg: 18 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    dil(g, Math.cos(a) * R * 0.99, 0.12, Math.sin(a) * R * 0.99, 0.045, 0.045, 0.045, '#8f8a7e', { rovny: true, e: KOV, ry: -a });
  }
  // maska a hlaveň s úsťovou brzdou
  dil(g, R * 0.93, 0.12, 0, 0.2, 0.32, 0.46, dk(c, 0.9), { b: 0.05 });
  if (!q.vrak) {
    g.push().t(R, 0.29, 0).rz(0.06);
    rotX(g, 0, 0, 0, [0.12, 0, 0.12, 0.5, 0.085, 0.55, 0.075, L - 0.3, 0.12, L - 0.28, 0.12, L - 0.02, 0.07, L], '#3a3c36', 10, { e: KOV * 0.7 });
    rotX(g, L, 0, 0, [0.07, 0.002, 0, 0.002], TMA, 8);
    g.pop();
  }
  g.at(-R * 0.28, 0.63, R * 0.2, g => (rot(g, B2([R * 0.36, 0, R * 0.36, 0.09, R * 0.3, 0.12, 0, 0.13]), p => dk(P(p), 1.05), { seg: 12 }), dil(g, R * 0.36, 0.03, 0, 0.05, 0.06, 0.18, TMA, { rovny: true }))); // prettier-ignore
  g.pop();
}
/** Obrněný vlak: dělový vůz, pancéřová lokomotiva a vůz pro lidi. Všechno z plátů, které uvařil Ural. */
function obrneny(g: GB, r: Rng, o: AutoOpt) {
  const q = stav(r, o),
    V = q.vrak,
    up = q.up,
    lakB = barvaV(o.up, 'b'),
    // lak na plátech je matnější, ať pod ním zůstane ocel
    C1 = lakB ? hx(mx(lakB, '#5b6350', 0.22)) : '#5b6350',
    C2 = lakB ? hx(dk(mx(lakB, '#666d5c', 0.3), 1.1)) : '#666d5c',
    CK = lak('#2f312c', q, { bl: 0, f: 1.3, k: 0.9, s: 6 }),
    RU = lak('#8a3626', q, { bl: 0, f: 1.5, k: 0.7, s: 2 }),
    KR = lak(barvaV(o.up, 'p') ?? '#d8d0b8', q, { bl: 0, f: 2, k: 0.7, s: 3 });
  if (!o.bezKoleji) kolejX(g, r, -12.7, 12.6, q);
  g.push();
  // ═══ dělový vůz vpředu ═══
  const a0 = 4.75,
    a1 = 11.9;
  dil(g, (a0 + a1) / 2, 0.94, 0, a1 - a0, 0.24, 2.4, p => dk(CK(p), 0.9), { rovny: true });
  podvozekX(g, 6.35, [-0.8, 0.8], 0.45, CK);
  podvozekX(g, 10.3, [-0.8, 0.8], 0.45, CK);
  trup(g, q, a0, a1, {
    hz: 1.42,
    hv: 1.08,
    y0: 0.86,
    y1: 1.92,
    y2: 2.42,
    n: 4,
    c: C1,
    pr: i => (i === 1 || i === 2 ? [0.3, 0.5, 0.7, 0.62] : undefined)
  });
  vez(g, q, 9.0, 2.42, 0, 1.02, 2.9, 0.12, C2);
  vez(g, q, 5.9, 2.42, 0, 0.62, 1.2, -0.5, C2);
  // pytle s pískem na čele a zástěna s pruhy
  for (let i = 0; i < 4; i++) pytel(g, a1 - 0.75, 2.42, -0.84 + i * 0.56, 0.34, 0.22, 0.56, '#8d7c5c', q, 0.05 * i);
  for (let i = 0; i < 5; i++)
    for (const s of [1, -1]) {
      const z = s * (0.14 + i * 0.26);
      q4(g, [a1 + 0.035, 0.98, z + 0.08], [a1 + 0.035, 0.98, z - 0.06], [a1 + 0.035, 1.42, z - 0.06 - s * 0.14], [a1 + 0.035, 1.42, z + 0.08 - s * 0.14], bar(KR, [i, 1, s])); // prettier-ignore
    }
  for (const s of [1, -1]) reflektor(g, a1 + 0.05, 1.62, s * 0.98, 0.15, q, { pryc: V, kruh: KR, hl: 0.08 });
  celnik(g, a1 + 0.02, 0.92, 1, RU, q);
  if (up('pluh') && !up('pluh2') && !V) pluh(g, 12.95, 0.27, 1.42, 0.8, 0.6, q, { zad: 0.26 });
  // ═══ lokomotiva v pancíři ═══
  const l0 = -3.7,
    l1 = 4.2;
  dil(g, (l0 + l1) / 2, 0.94, 0, l1 - l0, 0.24, 2.4, p => dk(CK(p), 0.9), { rovny: true });
  obe(g, sd => {
    for (const x of [-0.9, 0.55, 2.0]) g.at(x, YK + 0.62, 0.76, g => zelkolo(g, 0.62, p => dk(RU([p[0] + x, p[1], sd]), 1), { lou: 9, prot: 1.2 }));
    lat(g, [-1.1, YK + 0.42, 0.96, 2.2, YK + 0.42, 0.96], 0.05, 0.11, '#a09a8c', { n: 3, e: KOV });
    for (const x of [-2.6, 3.35]) g.at(x, YK + 0.4, 0.76, g => zelkolo(g, 0.4, RU, { seg: 12 }));
  });
  trup(g, q, l0 + 2.15, l1, {
    hz: 1.4,
    hv: 0.78,
    y0: 1.12,
    y1: 2.25,
    y2: 3.12,
    n: 4,
    c: C2,
    pr: i => (i % 2 ? [0.25, 0.55, 0.75, 0.66] : undefined),
    zk: 0.5
  });
  // komín a kupole trčí ze zkosených plátů
  g.at(3.0, 3.05, 0, g => (rot(g, B2([0.38, 0, 0.3, 0.12, 0.28, 0.42, 0.36, 0.5, 0.36, 0.6, 0.26, 0.6, 0.24, 0.3]), CK, { seg: 14 }), g.t(0, 0.42, 0), rot(g, B2([0.25, 0, 0, 0]), q.on ? zar('#ff6a20', 0.8)[0] : TMA, { seg: 10, e: q.on ? zar('#ff6a20', 0.8)[1] : 0 }))); // prettier-ignore
  g.at(1.3, 3.08, 0, g => rot(g, B2([0.42, 0, 0.4, 0.22, 0.2, 0.36, 0, 0.38]), p => dk(C(C2), 0.95 + p[1] * 0.4), { seg: 14 }));
  // kabina: vyšší, se světlem ve škvírách
  trup(g, q, l0, l0 + 2.1, { hz: 1.42, hv: 1.16, y0: 1.12, y1: 2.9, y2: 3.5, n: 1, c: C1, zk: 0.2 });
  obe(
    g,
    () =>
    okno(g, r, q, [[-3.3, 2.36, 1.44], [-2.0, 2.36, 1.44], [-2.0, 2.58, 1.44], [-3.3, 2.58, 1.44]], { sv: 0.9, w: 0.05, n: 2, c: '#3a3c36' }) // prettier-ignore
  );
  g.at(l0 + 1.05, 3.5, 0, g => {
    rot(g, B2([0.56, 0, 0.56, 0.3, 0.4, 0.42, 0, 0.44]), p => dk(C(C2), 0.95 + p[1] * 0.3), { seg: 14 });
    const [c, e] = zar('#ff9a3c', 0.8);
    for (const a of [0.2, -0.9, -1.8]) (g.push().ry(a), dil(g, 0.555, 0.13, 0, 0.02, 0.07, 0.3, q.on ? c : TMA, { rovny: true, ao: 0, e: q.on ? e : 0 }), g.pop()); // prettier-ignore
  });
  obe(
    g,
    sd =>
      vzhled(o.up, 'v') || o.up?.some(u => u.startsWith('j:')) || naBok(g, sd, 1.45, 1.36, 1.44, () => napis(g, '7', 0.6, p => KR(p), { t: 0.12 }))
  );
  celnik(g, l1 + 0.02, 0.92, 1, RU, q);
  // ═══ vůz pro lidi ═══
  const b0 = -12.1,
    b1 = -4.2;
  dil(g, (b0 + b1) / 2, 0.94, 0, b1 - b0, 0.24, 2.4, p => dk(CK(p), 0.9), { rovny: true });
  podvozekX(g, -5.95, [-0.86, 0.86], 0.45, CK);
  podvozekX(g, -10.4, [-0.86, 0.86], 0.45, CK);
  trup(g, q, b0, b1, { hz: 1.42, hv: 1.1, y0: 0.86, y1: 2.6, y2: 3.2, n: 4, c: C1, zk: 0.25 });
  obe(g, sd => {
    for (let i = 0; i < 4; i++) {
      const x = b0 + 0.98 + i * 1.98;
      if (i === 2) {
        // dveře se stupátky
        pancir(g, [x - 0.42, 1.0, 1.47, x + 0.42, 1.0, 1.47, x + 0.42, 2.5, 1.47, x - 0.42, 2.5, 1.47], q, { ny: 4, c: C2, pr: [0.3, 0.78, 0.7, 0.85] });
        for (const y of [0.42, 0.68]) dil(g, x, y, 1.46, 0.6, 0.03, 0.22, CK, { rovny: true });
      } else okno(g, r, q, [[x - 0.36, 1.94, 1.45], [x + 0.36, 1.94, 1.45], [x + 0.36, 2.18, 1.45], [x - 0.36, 2.18, 1.45]], { sv: 0.8, w: 0.06, c: '#3a3c36' }); // prettier-ignore
    }
    void sd;
  });
  vez(g, q, -6.0, 3.2, 0, 0.66, 1.3, 0.5, C2);
  kominek(g, -9.0, 3.16, -0.4, 0.85, q, { R: 0.09 });
  antena(g, -11.2, 3.18, -0.7, 2.2);
  kupa(g, q, -10.9, -9.5, 0.9, 3.2, 3.2 + 0.34 + 0.4 * q.nak, 3.16, '#5d6148');
  if (up('korba') && !up('korba2')) kupa(g, q, -8.5, -6.9, 0.95, 3.2, 3.75, 3.16, '#66684a');
  if (up('radio') && !up('radio2')) antena(g, -10.6, 3.18, 0.8, 2.7, { ohyb: 0.2 });
  if (up('nadrz')) nadrz(g, -4.0, 1.7, 0, 0.26, 2.0, '#8c3b28', q, true);
  if (up('skrys')) skrys(g, -8.2, 0.4, 0, 1.6, 0.44, 1.7, q);
  celnik(g, b1 + 0.02, 0.92, 1, dk('#3a3430', 1), q);
  celnik(g, b0 - 0.02, 0.92, -1, RU, q);
  for (const s of [1, -1]) svetylko(g, b0 - 0.03, 1.5, s * 1.1, 0.14, 0.14, '#a02a20', q.on, -1, 0.06);
  g.pop();
  for (const x of [4.47, -3.95]) tyc(g, [x + 0.34, 0.96, 0, x, 0.84, 0, x - 0.34, 0.96, 0], 0.055, '#4b4742', { seg: 5, e: KOV });
  vybava(g, 'obrneny', q, o.up, ['#5b6350', '#d8d0b8']);
}
export const DEF_TRATNI: Record<string, PropDef> = {
  drezina: { w: 3, d: 2, h: 1.9, solid: true, cs: 'Drezína' },
  motorova: { w: 7, d: 3, h: 3.1, solid: true, cs: 'Motorová drezína' },
  parni: { w: 22, d: 3, h: 4, solid: true, cs: 'Parní vlak' },
  vlak: { w: 23, d: 3, h: 4, solid: true, cs: 'Dieselový vlak' },
  obrneny: { w: 26, d: 3, h: 4.2, solid: true, cs: 'Obrněný vlak' }
};
export const TRATNI3D: Record<string, (g: GB, r: Rng, o: AutoOpt) => void> = { drezina, motorova, parni, vlak, obrneny };
export const SVETLA_TRATNI: Partial<Record<string, Svetlo & { x?: number }>> = {
  drezina: { color: 0xffbb6a, int: 3, dist: 6, y: 1.5, x: 1.7, z: 0.7 },
  motorova: { color: 0xffcf8a, int: 8, dist: 10, y: 1.5, x: 4.8 },
  parni: { color: 0xffcf8a, int: 12, dist: 14, y: 2.4, x: 12 },
  vlak: { color: 0xffdc9a, int: 12, dist: 14, y: 2.4, x: 12.6 },
  obrneny: { color: 0xffdc9a, int: 14, dist: 16, y: 1.8, x: 14.2 }
};

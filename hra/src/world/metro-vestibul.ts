// Vestibul metra: mramorová hala, turnikety v řadě a za nimi oblouk, do kterého sjíždějí tři eskalátory.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { lerp, rng } from '../core/rng';
import type { P2 } from './level';
import type { RT } from './plan';
import type { Zar } from './zarizeni';
import type { Floor, Room } from './interior';
import { napis } from './dominanty';
type V3 = [number, number, number];
/** Hala má 10 × 8 m; šachta s eskalátory je v ní vzadu uprostřed. */
const X0 = 2.1,
  X1 = 7.9,
  /** kde se začíná klesat */ Z = 3,
  SK = 0.577,
  /** líc zadní zdi, za ním už je jen tma */ ZZ = 0.13,
  /** středy madel a jejich šířka */ MADLA = [2.32, 4.1, 5.9, 7.68],
  MS = 0.36,
  /** oblouk nad šachtou: pata nad schody a výška */ PATA = 1.2,
  VRCH = 2.02,
  STUP = 0.38,
  /** kde na madlech stojí koule */ KOULE = [2.35, 0.75, -0.85, -2.45, -4.05],
  KV = 1.5;
const yS = (z: number) => -(Z - z) * SK;
/** Je tohle přízemí metra s halou? */
export const jeVestibul = (b: { kind: string }, f: number, R: { type: RT; x0: number; x1: number; z0: number; z1: number }) =>
  b.kind === 'metro' && f === 0 && R.type === 'schody' && R.x1 - R.x0 === 10 && R.z1 - R.z0 === 4;
/** Kudy se schází dolů: před prostředním eskalátorem. První políčko nese značku. */
export function eskalatoryDolu(R: Room): { at: P2; tiles: P2[] } {
  const tiles: P2[] = [[R.x0 + 4, R.z0 + 2]];
  for (let z = 0; z < 3; z++) for (let x = 2; x < 8; x++) if (x !== 4 || z !== 2) tiles.push([R.x0 + x, R.z0 + z]);
  return { at: [R.x0 + 5, R.z0 + 3], tiles };
}
/** Co v hale stojí. Turnikety jsou v řadě a mezi nimi se projde. */
export function zaridVestibul({ F, R, r }: Zar, on: boolean) {
  const L = F.lvl,
    x0 = L.ox,
    z0 = L.oz,
    E = F.rooms.find(q => q.type === 'schody')!,
    dej = (q: Room, k: string, x: number, z: number, ry: number, o = {}) => F.polozka(q, k, x0 + x, z0 + z, ry, o),
    H = Math.PI / 2;
  // mezi vchodem a eskalátory musí zůstat volno
  for (const [x, z] of [
    [4, 4],
    [5, 4],
    [4, 5],
    [5, 5],
    [4, 6],
    [5, 6]
  ])
    F.keep.add(L.i(x0 + x, z0 + z));
  for (const x of [1, 3, 7, 9]) dej(R, 'turniket', x, 4, 0, { on, broken: !on && r.ch(0.3) });
  dej(R, 'pokladna', 0, 5, H, { on, broken: false });
  dej(E, 'telefon_boudy', 0, 0, H, { on });
  dej(E, 'automat_voda', 0, 2, H, { on, broken: !on && r.ch(0.4) });
  dej(E, 'lavicka_metro', 9, 1, -H);
  dej(R, 'kufry', 7, 7, 0);
  dej(E, 'bedna', 9, 0, 0);
  if (!on) dej(R, 'sut', 2, 7, 0);
}
/** Kam dohlédne paprsek, který obloukem vletí do šachty: barva a svit. Kamera se dívá pořád stejně, tak se to dá spočítat předem. */
function tunel(u: number, v: number, on: boolean): [string, number] {
  const S = (X0 + X1) / 2,
    A = (X1 - X0) / 2,
    B = VRCH - yS(ZZ) - PATA;
  for (let t = 0; t < 9; t += 0.025) {
    const x = u - t,
      z = ZZ - t,
      h = v - 0.92 * t - yS(z),
      sv = Math.max(0.035, Math.exp(-t * 0.34) * (on ? 0.62 : 0.4)),
      c = (r: number, g: number, b: number, k = 1): [string, number] => [
        '#' +
          [r, g, b]
            .map(q =>
              Math.round(Math.min(255, q * sv * k))
                .toString(16)
                .padStart(2, '0')
            )
            .join(''),
        0
      ];
    for (const m of [MADLA[1], MADLA[2]])
      for (const k of KOULE)
        if (k < ZZ && Math.hypot(x - m, h - KV - 0.05, z - k) < 0.19) return on ? ['#ffdca0', Math.max(0.16, 0.42 - t * 0.05)] : c(150, 145, 132);
    if (h <= 0) {
      const q = (((z / STUP) % 1) + 1) % 1;
      return q < 0.12 ? c(205, 170, 84) : q < 0.3 ? c(70, 66, 60) : c(128, 121, 108, 0.75 + q * 0.3);
    }
    for (const m of MADLA) if (Math.abs(x - m) < MS / 2 && h < 0.86) return h > 0.79 ? c(44, 38, 34) : c(126, 82, 52, h < 0.12 ? 0.6 : 1);
    if (h < PATA ? x < X0 : ((x - S) / A) ** 2 + ((h - PATA) / B) ** 2 > 1) {
      // žebra klenby po metru, dole pás tmavšího mramoru
      const q = (((z / 1.1) % 1) + 1) % 1;
      if (q < 0.13) return c(178, 146, 78);
      return h < 0.95 ? c(112, 88, 72) : c(208, 198, 176, 0.88 + 0.12 * Math.sin(q * 3));
    }
  }
  return ['#050505', 0];
}
/**
 * Nakreslí šachtu, eskalátory, oblouk a výzdobu. `g` má počátek v rohu haly na podlaze. Vrací místa světel.
 * Do `dal` přijde výhled za oblouk: je spočítaný pro pohled shora, z očí ho vystřídá opravdová šachta (sachtaZOci).
 */
export function kresliVestibul(g: GB, on: boolean, seed: number, dal = g): V3[] {
  const r = rng(seed),
    S = (X0 + X1) / 2,
    A = (X1 - X0) / 2,
    yz = yS(ZZ),
    B = VRCH - yz - PATA,
    MR = '#b8ae98',
    MT = '#6f5a4c',
    MO = '#c9a04a',
    kv = (a: number, b: number, c: number, d: number, e: number, f: number, k: string, o = {}) =>
      g.at((a + d) / 2, b, (c + f) / 2, g => g.box(d - a, e - b, f - c, k, o));
  // ——— tma za obloukem ———
  const NX = 74,
    NY = 58,
    obl = (x: number) => yz + PATA + B * Math.sqrt(Math.max(0, 1 - ((x - S) / A) ** 2));
  for (let i = 0; i < NX; i++) {
    const a = lerp(X0, X1, i / NX),
      b = lerp(X0, X1, (i + 1) / NX),
      h0 = obl(a),
      h1 = obl(b);
    for (let j = 0; j < NY; j++) {
      const p = j / NY,
        q = (j + 1) / NY,
        [c, e] = tunel((a + b) / 2, lerp(yz, (h0 + h1) / 2, (p + q) / 2), on);
      dal.quad([a, lerp(yz, h0, p), ZZ], [b, lerp(yz, h1, p), ZZ], [b, lerp(yz, h1, q), ZZ], [a, lerp(yz, h0, q), ZZ], c, { e, j: 0 });
    }
  }
  // ——— šachta v hale: boky, schody, madla ———
  g.quad([X0, yS(ZZ) - 0.4, Z], [X0, yS(ZZ) - 0.4, ZZ], [X0, 0, ZZ], [X0, 0, Z], '#7a6656', { j: 0.03 }, [0.35, 0.35, 0.9, 0.9]);
  const N = Math.round((Z - ZZ) / STUP);
  for (let q = 0; q < 3; q++) {
    const a = MADLA[q] + MS / 2,
      b = MADLA[q + 1] - MS / 2;
    for (let i = 0; i < N; i++) {
      const z1 = Z - i * STUP,
        z0 = Math.max(ZZ, z1 - STUP),
        y = yS(z1) - 0.05,
        k = lerp(1, 0.8, i / N),
        t = (s: number) =>
          '#' +
          [s, s * 0.95, s * 0.86]
            .map(v =>
              Math.round(v * k)
                .toString(16)
                .padStart(2, '0')
            )
            .join('');
      g.quad([a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0], t(132), { j: 0.03 });
      // žebrování a žlutá hrana
      for (let s = 1; s < 9; s++) {
        const x = lerp(a, b, s / 9);
        g.quad([x - 0.018, y + 0.003, z1], [x + 0.018, y + 0.003, z1], [x + 0.018, y + 0.003, z0], [x - 0.018, y + 0.003, z0], t(78), { j: 0 });
      }
      g.quad([a, y + 0.005, z0 + 0.05], [b, y + 0.005, z0 + 0.05], [b, y + 0.005, z0], [a, y + 0.005, z0], '#c9a94e', { j: 0.04 });
    }
    // hřeben a ocelová plošina nahoře
    kv(a, 0, Z, b, 0.025, Z + 0.62, '#7d7a72', { j: 0.04, top: '#96928a' });
    for (let s = 0; s < 12; s++) kv(lerp(a, b, (s + 0.2) / 12), 0.025, Z, lerp(a, b, (s + 0.7) / 12), 0.034, Z + 0.2, '#c9a94e');
  }
  for (const [i, m] of MADLA.entries()) {
    const a = m - MS / 2,
      b = m + MS / 2,
      T = (z: number) => yS(z) + 0.86;
    // bok k hráči, deska a pás madla
    g.quad([b, yS(Z) - 0.1, Z], [b, yS(ZZ) - 0.1, ZZ], [b, T(ZZ), ZZ], [b, T(Z), Z], '#7f5435', { j: 0.03 }, [0.7, 0.55, 0.85, 1]);
    g.quad([a, T(Z), Z], [b, T(Z), Z], [b, T(ZZ), ZZ], [a, T(ZZ), ZZ], '#94653f', { j: 0.03 });
    for (const s of [a + 0.02, b - 0.1])
      g.quad([s, T(Z) + 0.035, Z], [s + 0.08, T(Z) + 0.035, Z], [s + 0.08, T(ZZ) + 0.035, ZZ], [s, T(ZZ) + 0.035, ZZ], '#1f1b19', { e: -0.3 });
    for (let k = 0; k < 5; k++) {
      const z = lerp(Z, ZZ, (k + 0.5) / 5);
      g.quad(
        [b + 0.004, yS(z + 0.02), z + 0.02],
        [b + 0.004, yS(z - 0.02), z - 0.02],
        [b + 0.004, T(z - 0.02), z - 0.02],
        [b + 0.004, T(z + 0.02), z + 0.02],
        MO,
        { e: -0.3 }
      );
    }
    // zaoblené čelo na podlaze haly
    kv(a, 0, Z, b, 0.86, Z + 0.55, '#8a5c3a', { j: 0.03, top: '#94653f' });
    g.at(m, 0, Z + 0.55, g => g.cyl(MS / 2, MS / 2, 0.86, '#8a5c3a', { seg: 12 }));
    g.at(m, 0.86, Z + 0.55, g => g.cyl(MS / 2 + 0.01, MS / 2 + 0.01, 0.045, '#1f1b19', { seg: 12 }));
    kv(a, 0, Z - 0.01, b + 0.012, 0.1, Z + 0.56, '#2b2522');
    if (i === 1 || i === 2)
      for (const z of KOULE)
        if (z > ZZ)
          g.at(m, T(z), z, g => {
            g.cyl(0.075, 0.1, 0.08, MO, { seg: 10 });
            g.cyl(0.03, 0.04, KV - 0.86, MO, { seg: 7 });
            g.at(0, KV - 0.86 + 0.13, 0, g => g.sph(0.185, on ? '#ffdca0' : '#b9b3a2', { e: on ? 0.42 : 0, seg: 12 }));
          });
  }
  // zábradlí podél šachty, aby nikdo nespadl
  for (const x of [X0 - 0.06, X1 + 0.06]) {
    kv(x - 0.05, 0, ZZ, x + 0.05, 0.14, Z + 0.1, MT, { j: 0.04 });
    for (let k = 0; k < 7; k++) g.at(x, 0.14, lerp(ZZ + 0.15, Z, k / 6), g => g.cyl(0.018, 0.018, 0.78, MO, { seg: 6 }));
    kv(x - 0.035, 0.9, ZZ, x + 0.035, 0.96, Z + 0.1, MO, { e: -0.3 });
  }
  // ——— oblouk: klenáky z mramoru, mosazná lišta, svítící nápis ———
  const K = 17,
    bod = (k: number, d: number): [number, number] => {
      const f = Math.PI * (1 - k / K);
      return [S + Math.cos(f) * (A + d), Math.max(0, yz + PATA + Math.sin(f) * (B + d))];
    };
  for (let k = 0; k < K; k++) {
    const [ax, ay] = bod(k, 0),
      [bx, by] = bod(k + 1, 0),
      [cx, cy] = bod(k + 1, 0.42),
      [dx, dy] = bod(k, 0.42),
      z = ZZ + (k % 2 ? 0.1 : 0.07),
      c = k === (K - 1) / 2 ? '#a2402e' : k % 2 ? '#c4bba6' : '#9c907b';
    if (ay + by < 0.01) continue;
    g.quad([ax, ay, z], [bx, by, z], [cx, cy, z], [dx, dy, z], c, { j: 0.04 });
    g.quad([dx, dy, z], [cx, cy, z], [cx, cy, ZZ - 0.06], [dx, dy, ZZ - 0.06], '#8b806d', { j: 0.03 });
    g.quad([bx, by, z], [ax, ay, z], [ax, ay, ZZ - 0.02], [bx, by, ZZ - 0.02], '#5f5648');
    const [ex, ey] = bod(k, 0.07),
      [fx, fy] = bod(k + 1, 0.07);
    g.quad([ax, ay, z + 0.012], [bx, by, z + 0.012], [fx, fy, z + 0.012], [ex, ey, z + 0.012], MO, { e: -0.3 });
  }
  for (const s of [-1, 1]) {
    // pilastry po stranách oblouku a na nich koule
    for (const x of [S + s * (A + 0.72), S + s * 4.72]) {
      kv(x - 0.2, 0, 0.06, x + 0.2, 0.22, 0.32, MT, { j: 0.04 });
      kv(x - 0.15, 0.22, 0.06, x + 0.15, 2.3, 0.24, MR, { j: 0.04 });
      for (const d of [-0.07, 0.02]) kv(x + d, 0.3, 0.24, x + d + 0.05, 2.2, 0.252, '#9d927d');
      kv(x - 0.22, 2.3, 0.06, x + 0.22, 2.44, 0.34, '#cfc6b0', { j: 0.03 });
    }
  }
  // tabule nad schody: kudy k vlakům
  kv(S - 1.75, 2.12, 0.2, S + 1.75, 2.58, 0.34, '#1f2a33');
  kv(S - 1.8, 2.08, 0.18, S + 1.8, 2.12, 0.36, MO, { e: -0.3 });
  kv(S - 1.8, 2.58, 0.18, S + 1.8, 2.62, 0.36, MO, { e: -0.3 });
  g.at(S, 2.23, 0.35, g => napis(g, 'К ПОЕЗДАМ', 0.25, on ? '#ffd890' : '#a39a80', { hl: 0.02, t: 0.045, e: on ? 0.12 : 0 }));
  // červené М v kruhu a hodiny, každé na jedné straně
  g.at(1.16, 1.62, 0.1, g => {
    g.push().rx(Math.PI / 2);
    g.cyl(0.36, 0.36, 0.06, '#e8e0cc', { seg: 22 });
    g.pop();
    g.at(0, -0.2, 0.09, g => napis(g, 'М', 0.42, '#c2321f', { hl: 0.02, t: 0.09, e: on ? 0.2 : 0 }));
  });
  g.at(8.84, 1.62, 0.1, g => {
    g.push().rx(Math.PI / 2);
    g.cyl(0.36, 0.36, 0.08, MO, { seg: 22 });
    g.at(0, 0.081, 0, g => g.cyl(0.31, 0.31, 0.01, '#efe7d2', { seg: 22, e: on ? 0.25 : 0 } as any));
    g.pop();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.at(Math.sin(a) * 0.25, Math.cos(a) * 0.25 - 0.02, 0.1, g => g.box(0.025, 0.04, 0.01, '#26221f'));
    }
    const a = r.f(0, 6);
    for (const [l, q] of [
      [0.15, a],
      [0.23, a * 5]
    ])
      g.quad(
        [0.012, 0, 0.105],
        [Math.sin(q) * l, Math.cos(q) * l, 0.105],
        [Math.sin(q) * l - 0.012, Math.cos(q) * l, 0.105],
        [-0.012, 0, 0.105],
        '#1a1715'
      );
  });
  // ——— růžice v mramoru uprostřed haly ———
  g.at(S, 0.006, 5.95, g => {
    const kruh = (R: number, y: number, c: string) => {
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2,
          b = ((i + 1) / 28) * Math.PI * 2;
        g.tri([0, y, 0], [Math.cos(b) * R, y, Math.sin(b) * R], [Math.cos(a) * R, y, Math.sin(a) * R], c, { j: 0.02 });
      }
    };
    kruh(1.42, 0, '#4b3a33');
    kruh(1.34, 0.002, MO);
    kruh(1.3, 0.004, '#c9bfa8');
    for (const [n, R, o, y] of [
      [8, 1.02, Math.PI / 8, 0.006],
      [8, 1.26, 0, 0.008]
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + o,
          d = Math.PI / n,
          P: V3 = [Math.cos(a) * R, y, Math.sin(a) * R],
          Q = (s: number): V3 => [Math.cos(a + s * d) * R * 0.38, y, Math.sin(a + s * d) * R * 0.38];
        g.tri([0, y, 0], P, Q(-1), y > 0.007 ? '#8e3426' : '#5d6a66', { j: 0.03 });
        g.tri([0, y, 0], Q(1), P, y > 0.007 ? '#6e261b' : '#485450', { j: 0.03 });
      }
    kruh(0.16, 0.01, MO);
  });
  // tmavý pás kolem stěn
  for (const [a, b, c, d] of [
    [0.1, 4, 0.24, 7.9],
    [9.76, 4, 9.9, 7.9],
    [0.1, 7.76, 4.2, 7.9],
    [5.8, 7.76, 9.9, 7.9]
  ])
    g.quad([a, 0.005, d], [c, 0.005, d], [c, 0.005, b], [a, 0.005, b], '#4b3a33', { j: 0.05 });
  return on
    ? [
        [S, 1.7, 2.2],
        [S, 0.2, 0.7]
      ]
    : [];
}

/** Kam až šachta z očí vede. Dál už je jen tma. */
const KON = -12.5;
/**
 * Šachta pro pohled z očí: pokračuje opravdu dolů, i za zdí haly. Kreslí se jako první a přes ni neviditelný otvor:
 * zeď za obloukem ani zem pod halou už ho pak nepřekreslí.
 */
export function sachtaZOci(on: boolean): THREE.Group {
  const G = new THREE.Group(),
    S = (X0 + X1) / 2,
    A = (X1 - X0) / 2,
    yz = yS(ZZ),
    B = VRCH - yz - PATA,
    /** čím hlouběji, tím méně světla */ sv = (z: number) => Math.exp((z - ZZ) * 0.16) * (on ? 0.2 : 0.02),
    barva = (k: string, z: number) => '#' + new THREE.Color(k).multiplyScalar(Math.max(0.06, Math.exp((z - ZZ) * 0.2))).getHexString(),
    // ——— otvor ———
    P = [
      [X0, yz, ZZ - 0.004],
      [X1, yz, ZZ - 0.004]
    ] as V3[],
    /** hrana podlahy kolem šachty */ YP = 0.004;
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    P.push([S + Math.cos(a) * A, yz + PATA + Math.sin(a) * B, ZZ - 0.004]);
  }
  const n = P.length;
  P.push([X0, YP, Z], [X1, YP, Z], [X1, YP, ZZ], [X0, YP, ZZ]);
  const d = new THREE.BufferGeometry(),
    otvor = new THREE.Mesh(d, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
  d.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  d.setIndex([...Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]).flat(), n, n + 1, n + 2, n, n + 2, n + 3]);
  otvor.renderOrder = -11;
  G.add(otvor);
  // ——— za obloukem: schody, madla, klenba ———
  const g = new GB(7),
    /** řez šachtou: kde je zeď a v jaké výšce nad schody */ rez: [number, number][] = [
      [X0, 0],
      [X0, 0.95],
      ...Array.from({ length: 15 }, (_, i): [number, number] => [S - Math.cos((i / 14) * Math.PI) * A, PATA + Math.sin((i / 14) * Math.PI) * B]),
      [X1, 0.95],
      [X1, 0]
    ],
    /** kus stěny mezi dvěma místy šachty */ pas = (z1: number, z0: number, k: (j: number) => string, o = 0) => {
      for (let j = 0; j + 1 < rez.length; j++) {
        const [a, b] = rez[j],
          [c, e] = rez[j + 1],
          q = (x: number, h: number, z: number): V3 => [x + (S - x) * o, yS(z) + h - (h > PATA ? o * 1.4 : 0), z];
        g.quad(q(a, b, z1), q(c, e, z1), q(c, e, z0), q(a, b, z0), barva(k(j), z0), { e: sv(z0), j: 0.03 });
      }
    };
  for (let z = ZZ; z > KON; z -= 1.1) {
    const z0 = Math.max(KON, z - 0.96);
    pas(z, z0, j => (j === 0 || j === rez.length - 2 ? '#7a6050' : '#d8ceb8'));
    pas(z0, Math.max(KON, z - 1.1), () => '#b29250', 0.012);
  }
  for (let q = 0; q < 3; q++) {
    const a = MADLA[q] + MS / 2,
      b = MADLA[q + 1] - MS / 2;
    for (let z1 = Z; z1 > KON; z1 -= STUP) {
      const z0 = z1 - STUP,
        y = yS(z1) - 0.05;
      g.quad([a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0], barva('#645e55', z0), { e: sv(z0) * 0.3, j: 0.03 });
      g.quad([a, y + 0.005, z0 + 0.05], [b, y + 0.005, z0 + 0.05], [b, y + 0.005, z0], [a, y + 0.005, z0], barva('#b0923f', z0), { e: sv(z0) * 0.3 });
    }
  }
  for (const m of MADLA) {
    // o chlup užší než madla v hale, ať se s nimi nahoře nepere
    const a = m - MS / 2 + 0.004,
      b = m + MS / 2 - 0.004,
      T = (z: number) => yS(z) + 0.856;
    for (let z1 = Z; z1 > KON; z1 -= 1.1) {
      const z0 = Math.max(KON, z1 - 1.1),
        o = { e: sv(z0) * 0.7, j: 0.03 };
      for (const x of [a, b]) g.quad([x, yS(z1) - 0.1, z1], [x, yS(z0) - 0.1, z0], [x, T(z0), z0], [x, T(z1), z1], barva('#7f5435', z0), o);
      g.quad([a, T(z1), z1], [b, T(z1), z1], [b, T(z0), z0], [a, T(z0), z0], barva('#94653f', z0), o);
      for (const s of [a + 0.02, b - 0.1])
        g.quad([s, T(z1) + 0.03, z1], [s + 0.08, T(z1) + 0.03, z1], [s + 0.08, T(z0) + 0.03, z0], [s, T(z0) + 0.03, z0], '#1f1b19', { e: -0.3 });
    }
    // bok madla, na který shora není vidět
    g.quad([a, yS(Z) - 0.1, Z], [a, yS(ZZ) - 0.1, ZZ], [a, T(ZZ), ZZ], [a, T(Z), Z], '#7f5435', { j: 0.03 }, [0.7, 0.55, 0.85, 1]);
  }
  // boky šachty pod podlahou haly
  for (const x of [X0, X1]) g.tri([x, 0, Z], [x, 0, ZZ], [x, yS(ZZ) - 0.1, ZZ], '#7a6656', { e: sv(ZZ) * 0.6, j: 0.03 });
  for (const m of [MADLA[1], MADLA[2]])
    for (let z = KOULE[0]; z > KON + 1; z -= 1.6)
      g.at(m, yS(z) + 0.86, z, g => {
        g.cyl(0.029, 0.039, KV - 0.86, barva('#c9a04a', z), { seg: 7, e: sv(z) });
        if (z < ZZ) g.at(0, KV - 0.73, 0, g => g.sph(0.185, on ? '#ffdca0' : barva('#b9b3a2', z), { e: on ? 0.42 : 0, seg: 12 }));
      });
  g.quad([X0, yS(KON) - 0.3, KON], [X1, yS(KON) - 0.3, KON], [X1, yS(KON) + 4, KON], [X0, yS(KON) + 4, KON], '#050505');
  const o = new THREE.Mesh(g.build(), wmat({ grunge: 0.6, double: true }));
  o.renderOrder = -12;
  G.add(o);
  return G;
}

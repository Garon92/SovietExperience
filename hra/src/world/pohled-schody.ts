// POZOR, PROZRAZUJE: co čeká za prvními dveřmi.
// Pohled z očí: poprvé v cizím tmavém domě. Dveře se zavřou, světlo zvenku zmizí a zůstane jen to, co máš v ruce.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Kuzel, Lamp } from '../render/engine';
import { GB } from '../render/geo';
import { S, maSvetlo, nabiti } from '../core/state';
import { rng } from '../core/rng';
import { audio } from '../audio/audio';
import { Unit } from '../game/units';
import { napis, nos } from './dominanty';
import type { VolbyPohledu, Zaber } from './oci';
import { naladaOci } from './pohled-ven';
import { hladce, hladceji, hlava, kus, li, mezi, V3, zareTex } from './pohled-ramy';

/** Barvy olejového nátěru, jak je po republikách natírali. */
const NATER = ['#4c6656', '#46607a', '#6b6a4c', '#5a5f58', '#7a5a48'],
  // rozměry: jdeme směrem −Z, schody vlevo nahoru, nad hlavou se vracejí
  W = 1.42,
  Z1 = -1.75,
  N = 9,
  HL = 0.292,
  VY = 0.158,
  ZP = Z1 - N * HL,
  YP = N * VY;
export function vchod(G: Game, o: VolbyPohledu): Zaber | null {
  void o;
  const e = G.e,
    en = G.floor ? G.floor.b : null,
    r = rng(((G.c.seed ^ ((en?.id ?? 1) * 7919)) >>> 0) + 5),
    barva = r.pick(NATER),
    B = '#8f8a7a',
    J = new THREE.Group(),
    g = new GB(11),
    stena = (a: V3, b: V3, c: V3, d: V3, col: string, k = 1) => {
      // stěna po dílech: špína u podlahy a u stropu, sem tam odloupaný nátěr
      const nx = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.55)),
        ny = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 0.5));
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const P = (u: number, v: number) => mezi(mezi(a, b, u / nx), mezi(d, c, u / nx), v / ny);
          g.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), col, { j: 0.035 * k });
        }
    };
  // podlaha: šachovnice dlaždic, u schodů prošlapaná
  for (let x = -5; x < 5; x++)
    for (let z = 0; z < 11; z++) {
      const X = x * 0.29,
        Z = 1.2 - z * 0.29;
      if (Z - 0.29 < Z1 - 0.1) continue;
      g.quad([X, 0, Z], [X + 0.28, 0, Z], [X + 0.28, 0, Z - 0.28], [X, 0, Z - 0.28], (x + z) & 1 ? '#6c5a48' : '#4a4640', { j: 0.09 });
    }
  g.quad([-W, -0.004, 1.3], [W, -0.004, 1.3], [W, -0.004, ZP - 2], [-W, -0.004, ZP - 2], '#2f2c28');
  // boční stěny: dole olej, nahoře bílá
  for (const s of [-1, 1]) {
    const x = s * W,
      q = (z0: number, z1: number, y0: number, y1: number, c: string) =>
        s < 0 ? stena([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c) : stena([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c);
    // nátěr jde podél schodů nahoru
    q(1.3, Z1, 0, 1.5, barva);
    q(1.3, Z1, 1.5, 4.2, B);
    for (let i = 0; i < N; i++) {
      const y = s < 0 ? (i + 1) * VY : 0,
        z0 = Z1 - i * HL;
      q(z0, z0 - HL, y - 0.2, y + 1.5, barva);
      q(z0, z0 - HL, y + 1.5, 4.4, B);
    }
    q(ZP, ZP - 1.7, YP - 0.1, YP + 1.5, barva);
    q(ZP, ZP - 1.7, YP + 1.5, 4.4, B);
    // tmavá linka mezi barvou a vápnem
    nos(g, [x - s * 0.004, 1.5, 1.3], [x - s * 0.004, 1.5, Z1], 0.03, 0.008, '#2c3430', { cap: false, up: [s, 0, 0] });
  }
  // zadní stěna podesty se dvěma dveřmi
  stena([-W, YP, ZP - 1.7], [W, YP, ZP - 1.7], [W, YP + 1.5, ZP - 1.7], [-W, YP + 1.5, ZP - 1.7], barva);
  stena([-W, YP + 1.5, ZP - 1.7], [W, YP + 1.5, ZP - 1.7], [W, 4.4, ZP - 1.7], [-W, 4.4, ZP - 1.7], B);
  // pod vracejícím se ramenem je výklenek
  stena([0.05, 0, ZP], [W, 0, ZP], [W, YP, ZP], [0.05, YP, ZP], '#5a574e');
  // strop nad vchodem a nad podestou
  g.quad([-W, 2.75, Z1 + 0.1], [W, 2.75, Z1 + 0.1], [W, 2.75, 1.3], [-W, 2.75, 1.3], B);
  g.at(0, 2.75, Z1 + 0.1, g => g.box(2 * W, 0.22, 0.05, '#6d695d', { bottom: true }));
  g.quad([-W, 4.4, ZP - 1.7], [W, 4.4, ZP - 1.7], [W, 4.4, Z1], [-W, 4.4, Z1], '#4a473f');
  // stupně: ošlapané hrany
  const stupne = (x0: number, x1: number, z: number, y: number, dz: number, dy: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const Z = z + i * dz,
        Y = y + i * dy,
        zz = Math.min(Z, Z + dz),
        zv = Math.max(Z, Z + dz);
      g.quad([x0, Y, zv], [x1, Y, zv], [x1, Y + dy, zv], [x0, Y + dy, zv], '#5d5a52', { j: 0.08 }, [0.7, 0.7, 1, 1]);
      g.quad([x0, Y + dy, zv], [x1, Y + dy, zv], [x1, Y + dy, zz], [x0, Y + dy, zz], '#77736a', { j: 0.08 });
      g.at((x0 + x1) / 2, Y + dy - 0.022, zv - 0.012, g => g.box(x1 - x0, 0.024, 0.03, i % 4 === 2 ? '#8f8a7e' : '#847f73', { j: 0.1, ao: 0 }));
      if (r.ch(0.5))
        g.at(
          r.f(x0 + 0.2, x1 - 0.2),
          Y + dy + 0.002,
          zv - r.f(0.08, 0.2),
          g => g.box(r.f(0.03, 0.11), 0.004, r.f(0.02, 0.05), '#a49c86', { ao: 0 }),
          r.f(0, 3)
        );
    }
  };
  stupne(-W, -0.05, Z1, 0, -HL, VY, N);
  // podesta
  g.quad([-W, YP, ZP], [W, YP, ZP], [W, YP, ZP - 1.7], [-W, YP, ZP - 1.7], '#716d63');
  g.at(0.72, YP - 0.2, ZP, g => g.box(1.34, 0.2, 0.06, '#605d54'));
  // druhé rameno se vrací nad námi: vidět je hlavně zespodu
  {
    const n = 9,
      z0 = ZP + 0.02,
      A: V3 = [0.05, YP - 0.02, z0],
      E: V3 = [0.05, YP + n * VY - 0.1, z0 + n * HL];
    g.quad([0.05, A[1] - 0.12, A[2]], [W, A[1] - 0.12, A[2]], [W, E[1] - 0.12, E[2]], [0.05, E[1] - 0.12, E[2]], '#6f6b60', { j: 0.05 });
    for (let i = 0; i < n; i++) {
      const Y = YP + i * VY,
        Z = z0 + i * HL;
      // z boku: zuby schodů
      g.quad([0.05, Y - 0.14, Z], [0.05, Y - 0.14 + VY, Z + HL], [0.05, Y + VY, Z + HL], [0.05, Y + VY, Z], '#67635a', { j: 0.05 });
      g.quad([0.05, Y, Z], [W, Y, Z], [W, Y + VY, Z], [0.05, Y + VY, Z], '#5d5a52', { j: 0.08 });
    }
  }
  // zábradlí s dřevěným madlem
  const KOV = '#34383a',
    MADLO = '#5f2a1e',
    zab = (a: V3, b: V3, n: number) => {
      nos(g, [a[0], a[1] + 0.9, a[2]], [b[0], b[1] + 0.9, b[2]], 0.055, 0.035, MADLO, { cap: true });
      nos(g, [a[0], a[1] + 0.86, a[2]], [b[0], b[1] + 0.86, b[2]], 0.03, 0.01, KOV, { cap: false });
      nos(g, [a[0], a[1] + 0.12, a[2]], [b[0], b[1] + 0.12, b[2]], 0.022, 0.022, KOV, { cap: false });
      for (let i = 0; i <= n; i++) {
        const p = mezi(a, b, i / n);
        // pár prutů někdo vylomil
        if (i % 7 === 5 && i !== n) continue;
        nos(
          g,
          [p[0], p[1] + (i % 4 ? 0.12 : -0.02), p[2]],
          [p[0] + (i % 9 === 4 ? 0.05 : 0), p[1] + 0.86, p[2]],
          i % 4 ? 0.014 : 0.024,
          i % 4 ? 0.014 : 0.024,
          KOV,
          { cap: false }
        );
      }
    };
  zab([-0.02, VY, Z1 - 0.1], [-0.02, YP + VY * 0.4, ZP + 0.05], 17);
  zab([0.02, YP + VY, ZP + 0.1], [0.02, YP + 9 * VY, ZP + 0.1 + 8.4 * HL], 16);
  // dopisní schránky vlevo u vchodu
  g.at(-W + 0.09, 1.02, -1.05, g => {
    g.ry(Math.PI / 2);
    g.box(1.06, 0.72, 0.16, '#2f4257', { ao: 0.1, j: 0.03 });
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        const X = -0.395 + i * 0.263,
          Y = 0.03 + (1 - j) * 0.345,
          pryc = i === 2 && j === 1,
          c = r.pick(['#48627d', '#435b74', '#4e6983']);
        if (pryc) {
          g.at(X, Y, 0.081, g => g.box(0.245, 0.325, 0.002, '#0d1014', { ao: 0 }));
          // vylomená dvířka visí
          g.at(X - 0.12, Y, 0.085, g => g.ry(-1.9).t(0.12, -0.03, 0).box(0.24, 0.32, 0.008, c, { ao: 0.1 }));
          continue;
        }
        g.at(X, Y, 0.081, g => {
          g.box(0.245, 0.325, 0.008, c, { ao: 0.12, j: 0.06 });
          g.at(0, 0.24, 0.0085, g => g.box(0.15, 0.022, 0.002, '#0e1216', { ao: 0 }));
          for (const q of [-0.045, 0, 0.045]) g.at(q, 0.05, 0.0085, g => g.cyl(0.011, 0.011, 0.002, '#0e1216', { seg: 8 }));
          napis(g.push().t(0, 0.13, 0.0095), String(1 + i + j * 4), 0.055, '#d8d2bc', { t: 0.012 });
          g.pop();
        });
        // z jedné trčí staré noviny
        if (i === 1 && j === 0) g.at(X, Y + 0.225, 0.1, g => g.rx(0.7).box(0.13, 0.01, 0.12, '#b9b19a', { ao: 0 }));
      }
  });
  // vyhláška vpravo
  g.at(
    W - 0.02,
    1.25,
    -0.55,
    g => {
      g.box(0.46, 0.62, 0.012, '#8a8068', { ao: 0.05 });
      g.at(0, 0.03, 0.013, g => g.box(0.4, 0.55, 0.002, '#cfc7ae', { ao: 0, j: 0.03 }));
      napis(g.push().t(0, 0.47, 0.017), 'ТИШЕ', 0.075, '#8f2a1c', { t: 0.017 });
      g.pop();
      for (let i = 0; i < 7; i++) g.at(r.f(-0.03, 0.01), 0.39 - i * 0.05, 0.016, g => g.box(r.f(0.24, 0.32), 0.008, 0.001, '#5a5648', { ao: 0 }));
    },
    -Math.PI / 2
  );
  // radiátor, kočárek ve výklenku, trubky, prach a střepy
  g.at(W - 0.08, 0.14, -1.35, g => {
    for (let i = 0; i < 6; i++) g.at(0, 0, i * 0.07, g => g.box(0.1, 0.5, 0.05, '#8b8676', { j: 0.06 }));
  });
  for (const y of [0.1, 2.3]) nos(g, [W - 0.05, y, 1.2], [W - 0.05, y, ZP], 0.05, 0.05, '#6f6b5e', { cap: false });
  g.at(
    0.78,
    0,
    -3.2,
    g => {
      g.at(0, 0.36, 0, g => g.box(0.36, 0.26, 0.62, '#4a2f3a', { j: 0.05 }));
      g.at(0, 0.6, 0.16, g => g.rx(-0.5).box(0.37, 0.3, 0.03, '#3d2731', { ao: 0 }));
      nos(g, [-0.17, 0.55, -0.32], [-0.17, 0.95, -0.52], 0.02, 0.02, '#77736a');
      nos(g, [0.17, 0.55, -0.32], [0.17, 0.95, -0.52], 0.02, 0.02, '#77736a');
      nos(g, [-0.18, 0.95, -0.52], [0.18, 0.95, -0.52], 0.028, 0.028, '#2c2a28');
      for (const [x, z] of [
        [-0.2, -0.22],
        [0.2, -0.22],
        [-0.2, 0.24],
        [0.2, 0.24]
      ])
        g.at(x, 0.11, z, g => {
          g.rz(Math.PI / 2);
          g.lathe(
            [
              [0.085, -0.015],
              [0.11, -0.012],
              [0.11, 0.012],
              [0.085, 0.015]
            ],
            '#26241f',
            { seg: 14 },
            false
          );
          g.cyl(0.02, 0.02, 0.02, '#77736a', { seg: 6 });
        });
    },
    0.5
  );
  for (let i = 0; i < 16; i++)
    g.at(
      r.f(-W + 0.1, W - 0.1),
      0.001,
      r.f(Z1 + 0.1, 0.9),
      g => g.box(r.f(0.02, 0.09), 0.005, r.f(0.01, 0.06), r.pick(['#a49c86', '#3a3630', '#8a7f68']), { ao: 0 }),
      r.f(0, 3)
    );
  // zeď s dveřmi za zády: pustí dovnitř jen pruh světla
  for (const [x, w] of [
    [-0.98, 0.9],
    [0.98, 0.9]
  ])
    g.at(x, 0, 1.36, g => g.box(w, 2.8, 0.12, '#5a574e'));
  g.at(0, 2.1, 1.36, g => g.box(1.1, 0.7, 0.12, '#5a574e'));
  g.at(0, -0.1, 1.42, g => g.box(1.2, 0.1, 0.3, '#6a665c'));
  // zdivo kolem dokola, ať světlo zvenku neprojde skrz tenkou stěnu
  for (const s of [-1, 1]) g.at(s * (W + 0.12), -0.2, ZP / 2, g => g.box(0.2, 4.9, 9, '#3a382f'));
  g.at(0, 4.42, ZP / 2, g => g.box(3.2, 0.2, 9, '#3a382f'));
  const telo = kus(g, { grunge: 0.35 });
  J.add(telo);
  // dveře bytů: koženka s hřeby, číslo, kukátko
  const dvere = (x: number, cislo: string, otev = 0) => {
    const d = new GB(3),
      KZ = r.pick(['#4d2c20', '#2f2a26', '#3f2a30']);
    d.at(0.4, 0, 0, g => {
      g.box(0.8, 1.98, 0.05, KZ, { ao: 0.08, j: 0.03 });
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3 + (j & 1); i++)
          g.at(-0.24 + i * 0.24 - (j & 1 ? 0.12 : 0), 0.25 + j * 0.3, 0.026, g => g.sph(0.011, '#b59a5a', { seg: 6 }));
      nos(g, [-0.36, 0.1, 0.028], [-0.36, 1.9, 0.028], 0.012, 0.006, '#8a7444');
      nos(g, [0.36, 0.1, 0.028], [0.36, 1.9, 0.028], 0.012, 0.006, '#8a7444');
      g.at(0, 1.5, 0.027, g => g.cyl(0.014, 0.014, 0.01, '#c9b27a', { seg: 8 }));
      g.at(0, 1.66, 0.027, g => g.box(0.13, 0.09, 0.006, '#d8d2bc', { ao: 0 }));
      napis(g.push().t(0, 1.678, 0.035), cislo, 0.055, '#2a2620', { t: 0.011 });
      g.pop();
      g.at(0.32, 0.98, 0.03, g => g.box(0.03, 0.14, 0.02, '#8f8a7a'));
      nos(g, [0.32, 1.02, 0.06], [0.22, 1.02, 0.06], 0.018, 0.018, '#a8a392');
    });
    const m = new THREE.Group();
    m.add(kus(d, { grunge: 0.3 }));
    m.position.set(x, YP, ZP - 1.67);
    m.rotation.y = otev;
    J.add(m);
    return m;
  };
  const DX = -1.2,
    leve = dvere(DX, '1', 0.16);
  dvere(0.35, '2');
  {
    // zárubně a tma za pootevřenými dveřmi
    const z = new GB(4);
    for (const x of [DX, 0.35]) {
      for (const q of [-0.05, 0.85]) z.at(x + q, YP, ZP - 1.665, g => g.box(0.1, 2.08, 0.07, '#6d6048'));
      z.at(x + 0.4, YP + 2, ZP - 1.665, g => g.box(1, 0.09, 0.07, '#6d6048'));
      z.at(x + 0.4, YP, ZP - 1.696, g => g.box(0.8, 2, 0.01, '#030303', { ao: 0, j: 0 }));
      z.at(x + 0.4, YP + 0.002, ZP - 1.36, g => g.box(0.6, 0.014, 0.4, x < 0 ? '#5c4a38' : '#454037', { ao: 0 }));
    }
    J.add(kus(z, { grunge: 0.3 }));
  }
  // za prahem někdo svítí: úzký teplý proužek ve škvíře
  const skvira = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 1.94), new THREE.MeshBasicMaterial({ color: 0 }));
  skvira.position.set(DX + 0.785, YP + 0.98, ZP - 1.689);
  const zare = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: zareTex(), color: 0xff9440, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  zare.position.set(DX + 0.8, YP + 1, ZP - 1.45);
  zare.scale.set(0.55, 2.2, 1);
  J.add(skvira, zare);
  // domovní dveře za zády
  const vrata = new THREE.Group(),
    gV = new GB(9);
  gV.at(0.52, 0, 0, g => {
    g.box(1.04, 2.1, 0.05, '#4a3826', { ao: 0.1 });
    for (const x of [-0.25, 0.25]) g.at(x, 1.15, 0.03, g => g.box(0.36, 0.7, 0.01, '#5c4a34', { ao: 0 }));
  });
  vrata.add(kus(gV));
  vrata.position.set(-0.52, 0.02, 1.3);
  J.add(vrata);
  // vlastní stín na schodech: postava stojí těsně za okem
  const X0 = -0.34;
  const ja = new Unit('ociJa', { ...G.me.a.look, hand: undefined } as any, 0, 0, 0, 'npc');
  ja.a.root.position.set(X0 + 0.02, 0, 0.62);
  ja.a.root.rotation.y = Math.PI;
  ja.a.play('idle');
  ja.a.update(0.2);
  J.add(ja.a.root);
  const para = [0, 1].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), color: 0x9fb4c8, transparent: true, depthWrite: false, opacity: 0 }));
    J.add(s);
    return s;
  });
  const baterka = maSvetlo() && nabiti() > 1,
    sirka: Lamp = { x: 0.3, y: 1.3, z: -0.5, color: 0xff9a48, int: 0, dist: 7, flicker: 0.12, prio: 200, plamen: true, quiet: true },
    tam: Lamp = { x: DX + 0.85, y: YP + 0.9, z: ZP - 1.3, color: 0xff9440, int: 0, dist: 3, quiet: true, prio: 100 },
    n = naladaOci(
      {
        sunI: 0,
        hemI: 0.2,
        sky: 0x2b3c52,
        gnd: 0x0a0a0c,
        haze: 0x05070b,
        hazeA: 0.6,
        bg: 0x020305,
        expo: 1.72,
        vig: 0.82,
        fog: 0.2,
        vol: 1,
        snow: 0,
        mraky: 0
      },
      0.9
    );
  // kam svítí ruka: pod nohy, na schránky, po schodech nahoru a nakonec na dveře
  const cesta: [number, V3][] = [
      [4.9, [-0.1, 0.25, -2.1]],
      [5.6, [-1.36, 1.3, -1.25]],
      [6.2, [-1.36, 1.42, -1.55]],
      [6.95, [-0.7, 1.7, ZP]],
      [7.25, [DX + 0.62, YP + 1.05, ZP - 1.7]],
      [9.4, [DX + 0.6, YP + 1.1, ZP - 1.7]]
    ],
    kamSviti = (T: number) => {
      let k = cesta[0][1];
      for (let i = 1; i < cesta.length; i++)
        if (T >= cesta[i - 1][0]) k = mezi(cesta[i - 1][1], cesta[i][1], hladceji(cesta[i - 1][0], cesta[i][0], T));
      return k;
    };
  let zni = 0;
  const zvuk = (i: number, f: () => void) => {
    if (zni < i) {
      zni = i;
      f();
    }
  };
  return {
    s: [9.4, 5.6],
    jeviste: J,
    nalada: n,
    lampy: [sirka, tam],
    pred: 3,
    kus: 14,
    kraj: [0.9, 0.7],
    tik(t, p, dt) {
      const T = p * 9.4,
        h = hlava(t, 0.9),
        otevri = hladceji(0.35, 1.7, T) * (1 - hladceji(3.1, 4.15, T)),
        krok = hladceji(1.5, 3.1, T),
        svit = T > 4.95 ? (T < 5.25 ? (Math.sin(T * 70) > -0.2 ? 1 : 0.12) : 1) : 0,
        zhasni = 1 - hladce(7.15, 7.3, T),
        zavri = hladceji(7.35, 7.95, T);
      if (T > 0.4) zvuk(1, () => audio.sfx('skrip', { vol: 0.5, pan: 0 }));
      if (T > 1.7) zvuk(2, () => audio.sfx('step_floor', { vol: 0.5 }));
      if (T > 2.3) zvuk(3, () => audio.sfx('step_floor', { vol: 0.45, rate: 0.94 }));
      if (T > 4.05) zvuk(4, () => audio.sfx('door', { vol: 0.8, rate: 0.8 }));
      if (T > 4.92) zvuk(5, () => audio.sfx(baterka ? 'light_on' : 'zapalka', { vol: 0.7 }));
      if (T > 7.8) zvuk(6, () => audio.sfx('door', { vol: 0.16, pan: -0.35, rate: 1.1 }));
      vrata.rotation.y = -1.75 * otevri;
      ja.a.root.position.z = 0.62 - krok * 0.5;
      ja.a.update(dt);
      // pára od úst je vidět jen proti světlu
      para.forEach((s, i) => {
        const f = (((t * 0.31 + i * 0.5) % 1) + 1) % 1;
        s.position.set(X0 + 0.03 + i * 0.02, 1.5 + f * 0.12, -0.35 - krok * 0.5 - f * 0.5);
        s.scale.setScalar(0.12 + f * 0.55);
        s.material.opacity = 0.09 * Math.sin(f * Math.PI) * (0.35 + 0.65 * Math.max(otevri, svit));
      });
      (skvira.material as THREE.MeshBasicMaterial).color.setRGB(0.62 * zhasni, 0.2 * zhasni, 0.045 * zhasni);
      zare.material.opacity = 0.075 * zhasni * (0.9 + 0.1 * Math.sin(t * 11));
      tam.int = 0.55 * zhasni;
      leve.rotation.y = 0.16 * (1 - zavri);
      const oko: V3 = [X0 + h.x * 1.2, 1.6 + h.y * 1.5 + Math.sin(krok * Math.PI * 2) * 0.012, 0.28 - krok * 0.55],
        sv = kamSviti(T),
        kam: V3 = [sv[0] + Math.sin(t * 2.1) * 0.03, sv[1] + Math.sin(t * 2.9 + 1) * 0.03, sv[2]],
        // pohled jde za světlem, ale o chvilku později
        za = kamSviti(T - 0.24);
      const K: Kuzel[] = [];
      if (svit && baterka)
        K.push({ p: [oko[0] + 0.24, 1.22 + h.y * 2, oko[2] - 0.3], l: kam, barva: 0xffe2b4, int: 21 * svit, uhel: 0.4, dal: 16, mlha: 0.07 * svit });
      if (otevri > 0.004) K.push({ p: [0.9, 2.75, 6.6], l: [-0.35, 0.75, -3.2], barva: 0x9cc0ee, int: 40, uhel: 0.42, dal: 24, mlha: 0.16 * otevri });
      e.kuzely = K;
      sirka.x = oko[0] + 0.3;
      sirka.y = 1.32;
      sirka.z = oko[2] - 0.62;
      sirka.int = baterka ? 0 : 3.4 * svit * (1 + Math.sin(t * 17) * 0.06 + Math.sin(t * 29) * 0.05);
      const cil: V3 =
        T < 4.95
          ? mezi([-0.4, 0.95, -3.4], [-0.55, 1.25, -3.6], krok)
          : mezi([-0.55, 1.25, -3.6], [li(-0.55, za[0], 0.86), li(1.2, za[1], 0.8), li(-3.6, za[2], 0.86)], hladceji(5, 5.75, T));
      return {
        p: oko,
        l: [cil[0] + h.lx * 0.06, cil[1] + h.ly * 0.08, cil[2]],
        f: 54,
        roll: h.roll,
        near: 0.16,
        opar: 6,
        dal: 26,
        hvezdy: 0,
        den: 0,
        mraky: 0
      };
    },
    konec() {
      ja.a.root.removeFromParent();
      ja.dispose();
    }
  };
}

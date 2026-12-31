// POZOR, PROZRAZUJE: jak vypadá odjezd z domova.
// Poslední ohlédnutí: z plošinky posledního vagonu nebo z korby auta se vzdaluje vlastní dům s rozsvícenými okny.
import * as THREE from 'three';
import type { Game } from '../game/game';
import { Unit } from '../game/units';
import { podoba } from '../game/podoba';
import type { Kuzel, Lamp } from '../render/engine';
import { GB } from '../render/geo';
import { S, sviti } from '../core/state';
import { clamp, hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { hrajVuz } from '../audio/vozy';
import { MESTO } from '../data/cities';
import { AUTA } from '../data/auta';
import { tma } from '../game/nebe';
import { SEZ } from './sezona';
import { napis, nos } from './dominanty';
import { addProp } from './props';
import type { VolbyPohledu, Zaber } from './oci';
import { naladaOci } from './pohled-ven';
import { krajina, kolejnice, patniky, silnice, sloupy, znak } from './krajina';
import { hladce, hladceji, hlava, kus, V3, zareTex } from './pohled-ramy';

const noc = () => clamp(tma() * 1.15 - 0.1, 0, 1);
const dil = (g: GB, o: Parameters<typeof kus>[1] = {}) => kus(g, { ...o, pevne: true });
interface Zad {
  g: THREE.Group;
  oko: V3;
  /** odkud svítí červená koncová lucerna */ cervena: V3;
  lucerna: V3;
  tik(t: number, v: number): void;
}
const zare = (barva: number, k: number, o = 0.6) => {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: zareTex(), color: barva, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o })
  );
  s.scale.setScalar(k);
  return s;
};
/** Otevřená plošinka posledního vagonu: zábradlí, brzdové kolo, červená lucerna. Počátek na kolejích pod okem, dozadu je −X. */
function plosinka(): Zad {
  const G = new THREE.Group(),
    g = new GB(31),
    K = '#33383a',
    X = -1.55,
    P = 1.18,
    H = P + 1.02;
  // podlaha s rýhovaným plechem a hrana střechy
  g.at(X + 0.7, P - 0.08, 0, g => g.box(1.75, 0.08, 2.7, '#3a3631', { j: 0.05 }));
  for (let i = 0; i < 7; i++) g.at(X + 0.05 + i * 0.16, P, 0, g => g.box(0.03, 0.012, 2.6, '#57534b', { ao: 0 }));
  g.at(X + 0.62, P + 2.3, 0, g => g.box(1.7, 0.07, 2.86, '#4a4f49', { bottom: true, j: 0.03 }));
  g.at(X - 0.2, P + 2.24, 0, g => g.box(0.05, 0.13, 2.86, '#3c423d', { bottom: true }));
  // sloupky, madlo a mříž zábradlí
  for (const s of [-1, 1]) {
    nos(g, [X, P, s * 1.27], [X, P + 2.26, s * 1.27], 0.055, 0.055, K);
    nos(g, [X, H, s * 1.27], [X, H, s * 0.36], 0.05, 0.06, '#54483a', { cap: false });
    nos(g, [X, P + 0.14, s * 1.27], [X, P + 0.14, s * 0.36], 0.03, 0.03, K, { cap: false });
    nos(g, [X, P, s * 0.36], [X, H + 0.03, s * 0.36], 0.045, 0.045, K);
    for (let i = 1; i < 7; i++) nos(g, [X, P + 0.14, s * (0.36 + i * 0.13)], [X, H, s * (0.36 + i * 0.13)], 0.014, 0.014, K, { cap: false });
    nos(g, [X, P + 0.55, s * 1.27], [X + 1.4, P + 0.55, s * 1.3], 0.03, 0.03, K, { cap: false });
  }
  // brána v zábradlí: tam se chodí mezi vagony, teď je zavřená
  nos(g, [X, H - 0.04, -0.34], [X, H - 0.04, 0.34], 0.035, 0.035, K, { cap: false });
  nos(g, [X, P + 0.2, -0.34], [X, P + 0.2, 0.34], 0.03, 0.03, K, { cap: false });
  nos(g, [X, P + 0.2, -0.34], [X, H - 0.04, 0.34], 0.022, 0.022, K, { cap: false });
  // brzdové kolo na hřídeli
  nos(g, [X + 0.12, P, -0.86], [X + 0.12, H + 0.1, -0.86], 0.04, 0.04, '#6a665e');
  g.tube(
    Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2;
      return [X + 0.12 + Math.cos(a) * 0.17, H + 0.12, -0.86 + Math.sin(a) * 0.17] as V3;
    }),
    0.016,
    '#7a3428',
    { seg: 6 }
  );
  for (const a of [0, 1.05, 2.1])
    nos(g, [X + 0.12 + Math.cos(a) * 0.16, H + 0.12, -0.86 + Math.sin(a) * 0.16], [X + 0.12 - Math.cos(a) * 0.16, H + 0.12, -0.86 - Math.sin(a) * 0.16], 0.014, 0.014, '#7a3428'); // prettier-ignore
  // rance na podlaze v rohu
  g.at(X + 0.36, P, 0.98, g => g.s(1, 0.75, 1).sph(0.27, '#6a5a44', { seg: 9, j: 0.1 }));
  g.at(X + 0.34, P + 0.33, 0.92, g => g.s(1, 0.7, 1.1).sph(0.2, '#55604a', { seg: 9, j: 0.1 }));
  // vlastní palčák na madle
  g.at(X + 0.02, H + 0.035, 0.6, g => {
    g.s(1, 0.8, 1.25).sph(0.05, '#5b4a38', { seg: 9, j: 0.06 });
    g.tube(
      [
        [0.03, 0.01, 0],
        [0.2, 0.03, 0.03],
        [0.55, 0.1, 0.12]
      ],
      0.058,
      '#4a4636',
      { seg: 8, j: 0.05 }
    );
  });
  // červená lucerna
  g.at(X - 0.06, H + 0.42, 1.24, g => {
    g.cyl(0.055, 0.06, 0.05, '#2c2f31', { seg: 10 });
    g.at(0, 0.05, 0, g => g.cyl(0.045, 0.045, 0.1, '#ff3418', { seg: 10, e: 1.5, ao: 0 }));
    g.at(0, 0.15, 0, g => g.cyl(0.03, 0.06, 0.05, '#2c2f31', { seg: 10 }));
  });
  G.add(dil(g, { snih: SEZ.snih * 0.7, grunge: 0.5 }));
  const s = zare(0xff2a10, 1.1, 0.7);
  s.position.set(X - 0.08, H + 0.52, 1.24);
  G.add(s);
  return {
    g: G,
    oko: [0, P + 1.52, 0.02],
    cervena: [X - 0.1, H + 0.5, 1.2],
    lucerna: [0.5, P + 1.9, 0],
    tik(t) {
      s.material.opacity = 0.66 + 0.08 * Math.sin(t * 9);
    }
  };
}
/** Zadek korby pod plachtou: oblouk z plátna, bočnice, rance a houpavá lucerna. */
function korba(): Zad {
  const G = new THREE.Group(),
    g = new GB(32),
    X = -1.75,
    P = 1.15,
    W = 1.12,
    N = 16,
    obl = (R: number, x: number, dy = 0): V3[] =>
      Array.from({ length: N + 1 }, (_, i) => {
        // dole rovné stěny, nahoře půlkruh
        const u = i / N,
          a = Math.PI * u;
        return [x, P + 0.72 + dy + Math.sin(a) * R * 0.98, -Math.cos(a) * R] as V3;
      });
  // plachta zevnitř: pruhy mezi oblouky
  for (let k = 0; k < 3; k++) {
    const A = obl(W + 0.02, X + k * 0.75),
      B = obl(W + 0.02, X + (k + 1) * 0.75, k % 2 ? 0 : 0);
    for (let i = 0; i < N; i++) g.quad(B[i], A[i], A[i + 1], B[i + 1], i % 5 === 2 ? '#5d5a40' : '#666347', { j: 0.05 });
  }
  for (const k of [0, 1, 2]) g.tube(obl(W, X + k * 0.75), 0.024, '#4b4a40', { seg: 6 });
  // roztřepený okraj plachty a provaz
  const O = obl(W, X - 0.02),
    kraj = O.map(([, y, z], i): V3 => {
      const d = 0.06 + 0.05 * Math.abs(Math.sin(i * 2.3)),
        m = Math.hypot(y - P - 0.72, z) || 1;
      return [X - 0.03, y - ((y - P - 0.72) / m) * d, z * (1 - d / m)];
    });
  for (let i = 0; i < N; i++) g.quad(O[i], O[i + 1], kraj[i + 1], kraj[i], '#575439', { j: 0.08 });
  for (const s of [-1, 1]) {
    g.at(X + 1.1, P, s * (W + 0.02), g => g.box(2.4, 0.74, 0.05, '#5a6248', { j: 0.05 }));
    nos(g, [X - 0.03, P + 0.6, s * W], [X - 0.12, P + 0.3, s * W * 0.86], 0.018, 0.018, KOVY);
  }
  // zadní čelo korby
  for (let i = 0; i < 3; i++) g.at(X - 0.03, P + i * 0.17, 0, g => g.box(0.045, 0.16, W * 2.04, '#5f684c', { j: 0.07 }));
  g.at(X + 0.7, P - 0.05, 0, g => g.box(2.2, 0.06, W * 2, '#6a5a44', { j: 0.08 }));
  for (const z of [-0.7, 0.7]) nos(g, [X - 0.06, P - 0.02, z], [X - 0.06, P + 0.52, z], 0.05, 0.02, '#4a4d44');
  // rance, bedna a stočená deka
  g.at(X + 0.42, P, -0.72, g => g.s(1, 0.9, 1.1).sph(0.33, '#6a5a44', { seg: 9, j: 0.1 }));
  g.at(X + 0.36, P + 0.36, -0.8, g => g.s(1, 0.75, 1).sph(0.24, '#55604a', { seg: 9, j: 0.1 }));
  g.at(X + 0.44, P, 0.76, g => {
    g.box(0.52, 0.4, 0.52, '#7a6040', { j: 0.07 });
    g.at(0, 0.41, 0, g =>
      g
        .push()
        .rz(Math.PI / 2)
        .t(0, -0.24, 0)
        .cyl(0.13, 0.13, 0.48, '#7a4438', { seg: 10, j: 0.06 })
    );
    g.pop();
  });
  G.add(dil(g, { grunge: 0.5 }));
  // lucerna visí z posledního oblouku
  const L = new THREE.Group(),
    l = new GB(3);
  nos(l, [0, 0, 0], [0, -0.12, 0], 0.006, 0.006, KOVY, { cap: false });
  l.at(0, -0.17, 0, g => g.cyl(0.02, 0.045, 0.05, '#4c463a', { seg: 9 }));
  l.at(0, -0.3, 0, g => g.cyl(0.036, 0.036, 0.13, '#ffb35a', { seg: 9, e: 1.5, ao: 0 }));
  l.at(0, -0.35, 0, g => g.cyl(0.05, 0.055, 0.05, '#4c463a', { seg: 9 }));
  const zl = zare(0xff9a40, 0.8, 0.5);
  zl.position.y = -0.24;
  L.add(dil(l, { stin: false, grunge: 0.2 }), zl);
  L.position.set(X + 0.02, P + 0.72 + W * 0.95, 0.34);
  G.add(L);
  const c = [-1, 1].map(s => {
    const q = zare(0xff2a10, 0.8, 0.55);
    q.position.set(X - 0.12, P - 0.2, s * 0.95);
    G.add(q);
    return q;
  });
  return {
    g: G,
    oko: [0, P + 1.12, 0.04],
    cervena: [X - 0.15, P - 0.2, 0],
    lucerna: [X - 0.05, P + 0.72 + W * 0.95 - 0.26, 0.34],
    tik(t, v) {
      L.rotation.set(Math.sin(t * 3.1) * 0.12, 0, Math.sin(t * 2.3 + 0.6) * (0.05 + v * 0.012));
      for (const q of c) q.material.opacity = 0.5 + 0.06 * Math.sin(t * 8);
    }
  };
}
const KOVY = '#8c8a84';

/** Odjezd z domova: jede se směrem +X a kouká se zpátky. */
export function odjezd(G: Game, o: VolbyPohledu): Zaber | null {
  const e = G.e,
    c = G.c,
    me = G.me!,
    sh =
      G.view.shells.find(s => s.b.id === c.base.b) ??
      // odjezd odjinud než z domova: dům, u kterého hráč stojí
      [...G.view.shells].sort((a, b) => Math.hypot(a.b.x - me.x, a.b.z - me.z) - Math.hypot(b.b.x - me.x, b.b.z - me.z))[0];
  if (!sh) return null;
  const mesto = MESTO[S.city],
    kraj = mesto?.kraj ?? 'stred',
    vlakem = (AUTA.find(q => q.id === o.auto)?.kudy ?? 'koleje') === 'koleje',
    seed = hash('odjezd' + S.city) >>> 0,
    r = rng(seed),
    sv = sviti(S.city),
    F = G.floor,
    J = new THREE.Group(),
    b = sh.b,
    w = b.dir ? b.D : b.L,
    h = b.dir ? b.L : b.D,
    // vlastní dům stojí hned za nástupištěm, ostatní domy tam, kde vůči němu opravdu jsou
    tx = -13 - (b.x + w),
    tz = -15 - (b.z + h),
    ZAC = 1.2,
    ZRYCH = vlakem ? 1.75 : 2.1,
    VMAX = vlakem ? 17 : 14,
    kde = (T: number) => {
      const t = Math.max(0, T - ZAC),
        t1 = VMAX / ZRYCH;
      return t < t1 ? (ZRYCH * t * t) / 2 : (VMAX * t1) / 2 + VMAX * (t - t1);
    },
    DOBA = 11,
    KON = kde(DOBA);
  // domy: skutečné skořápky i se světly v oknech, jen posunuté
  G.view.cut(null);
  const D = G.view.shells
    .filter(s => {
      const W = s.b.dir ? s.b.D : s.b.L,
        H = s.b.dir ? s.b.L : s.b.D,
        x = s.b.x + tx,
        z = s.b.z + tz;
      // dům, který by při odjezdu zakryl ten vlastní, se vynechá
      return s === sh || (z + H < (x + W > -16 ? tz + b.z - 6 : -9) && x + W > -230 && x < KON * 0.6 && z > -150);
    })
    .sort((p, q) => Math.hypot(p.b.x - b.x, p.b.z - b.z) - Math.hypot(q.b.x - b.x, q.b.z - b.z))
    .slice(0, [6, 10, 15][e.q] ?? 10);
  const mestem = new THREE.Group();
  mestem.position.set(tx, 0, tz);
  for (const s of D) {
    const m = s.mesh.clone();
    m.visible = true;
    mestem.add(m);
    const l = G.view.svetla(s.b.id);
    if (l) {
      const q = l.clone();
      q.visible = true;
      mestem.add(q);
    }
  }
  J.add(mestem);
  const dumX: [number, number] = [Math.min(-60, b.x + tx - 12), 24],
    K = krajina({
      kraj,
      seed,
      x0: -260,
      x1: KON + 60,
      obe: true,
      hloubka: 225,
      cesta: vlakem ? 'kolej' : 'silnice',
      nasep: vlakem ? 0.55 : 0.3,
      q: e.q,
      // tam, kde stojí domy, je rovina a nerostou tam stromy
      volno: (x, z) => (z < 0 && z > -170 ? hladce(dumX[0] - 190, dumX[0] - 160, x) * (1 - hladce(KON * 0.6 + 10, KON * 0.6 + 40, x)) : 0),
      holo: (x, z) =>
        Math.abs(z) < 9 ||
        (z < 0 && z > -26 && x > dumX[0] && x < dumX[1]) ||
        D.some(s => {
          const W = s.b.dir ? s.b.D : s.b.L,
            H = s.b.dir ? s.b.L : s.b.D;
          return x > s.b.x + tx - 5 && x < s.b.x + tx + W + 7 && z > s.b.z + tz - 5 && z < s.b.z + tz + H + 8;
        })
    });
  J.add(K.g, vlakem ? kolejnice(-240, KON + 30, 0) : silnice(-240, KON + 30, seed & 1023));
  J.add(sloupy(K.Y, -240, KON + 40, vlakem ? 5.6 : 8.4, 42));
  if (!vlakem) J.add(patniky(K.Y, 34, KON + 30).g);
  J.add(znak(K.Y, kraj, -176, 92, (seed & 255) + 3));
  // nástupiště, tabule, lampy a sud s ohněm
  const g = new GB(seed & 511),
    NY = vlakem ? 0.62 : 0.02,
    NZ = vlakem ? -4.2 : -7.4,
    ru = (mesto?.ru ?? '').toUpperCase(),
    H = Math.min(0.42, 4.2 / Math.max(1, ru.length * 0.98)),
    W = ru.length * 0.98 * H + 0.5;
  if (vlakem)
    g.at(-13, -0.7, -4.35, g => {
      g.box(54, 1.32, 5, '#6f6b62', { j: 0.03 });
      for (let i = 0; i < 44; i++) g.at(-26.4 + i * 1.2, 1.32, 2.32, g => g.box(1.16, 0.05, 0.4, '#a29d8f', { j: 0.1 }));
    });
  if (ru)
    g.at(
      -9.5,
      NY,
      NZ - 1.6,
      g => {
        for (const x of [-W * 0.36, W * 0.36]) g.at(x, 0, 0, g => g.cyl(0.045, 0.05, 3, '#4b5358', { seg: 8 }));
        g.at(0, 1.9, 0.03, g => g.box(W, 0.92, 0.06, '#c9c4b2', { j: 0.02, ao: 0 }));
        for (const y of [1.88, 2.78]) g.at(0, y, 0.065, g => g.box(W + 0.06, 0.06, 0.03, '#33454f', { ao: 0 }));
        g.push().t(0, 2.36 - H / 2, 0.075);
        napis(g, ru, H, '#1b2830', { t: H * 0.17 });
        g.pop();
      },
      Math.PI / 2 - 0.42
    );
  for (const x of [-30, -13.5, 6]) g.at(x, NY, NZ - 1.9, g => addProp(g, 'lampa_ulice', 4 + x, { on: sv }), 0);
  g.at(-6.4, NY, NZ - 0.5, g => addProp(g, 'barel', 7, { on: true }));
  g.at(-20, NY, NZ - 1.5, g => addProp(g, 'lavicka', 5, {}));
  J.add(kus(g, { snih: SEZ.snih * 0.85 }));
  const ohen = zare(0xff8a30, 2.6, 0.5);
  ohen.position.set(-6.4, NY + 1.15, NZ - 0.5);
  J.add(ohen);
  // okna vlastního bytu svítí určitě, i kdyby doma zrovna bylo zhasnuto
  const okna = sh.wins.filter(x => x.sec === c.base.sec && x.floor === c.base.floor && x.flat === c.base.flat),
    vl = (sh.b.id === c.base.b && okna.length ? okna : sh.wins.slice(0, 2)).slice(0, 5),
    gO = new GB(6),
    zO = vl.map(q => {
      const a = q.w / 2 - 0.06,
        v = q.h / 2 - 0.06;
      gO.push().t(q.x + tx, q.y, q.z + tz);
      if (q.n) gO.ry(Math.PI / 2);
      gO.quad([-a, -v, 0.03], [a, -v, 0.03], [a, v, 0.03], [-a, v, 0.03], '#ffb45a', { e: 1.15, ao: 0, j: 0.02 });
      for (const x of [-a, 0, a]) gO.at(x, -v, 0.035, g => g.box(0.06, v * 2, 0.02, '#2a1c10', { ao: 0 }));
      gO.at(0, v * 0.42, 0.035, g => g.box(a * 2, 0.05, 0.02, '#2a1c10', { ao: 0 }));
      gO.pop();
      const s = zare(0xffa850, 6, 0.4);
      s.position.set(q.x + tx + (q.n ? 0.7 : 0), q.y, q.z + tz + (q.n ? 0 : 0.7));
      J.add(s);
      return s;
    });
  J.add(kus(gO, { stin: false, grunge: 0 }));
  // kdo zůstává, přišel se rozloučit; pes chvíli běží s vlakem
  const lide = [
      [-2.6, 0.6, 1],
      [-4.4, -0.3, 0],
      [-8.2, 0.5, 2],
      [-9.8, -0.5, 0],
      [-12.6, 0.4, 0],
      [-17, 0.3, 1],
      [-18.6, -0.4, 0],
      [5.5, 0.2, 0]
    ].map(([x, z, co], i) => {
      const u = new Unit('ociLoucim' + i, podoba('l' + (((seed >>> 4) + i * 7) % 40), seed + i * 13, kraj), 0, 0, 0, 'npc');
      u.a.root.position.set(x, NY + (vlakem ? 0.05 : 0), NZ + z + 0.6);
      u.a.play(co === 1 ? 'talk' : 'idle', { speed: 0.8 + r() * 0.4 });
      u.a.update(i * 0.37);
      J.add(u.a.root);
      return u;
    }),
    pes = new Unit('ociPes', { kind: 'pes', seed: 7 + (seed % 50), col: { body: r.pick(['#6b5a44', '#4a4642', '#8a7a62']) } } as any, 0, 0, 0, 'npc');
  J.add(pes.a.root);
  // lucerny v rukou
  const luc = [0, 2, 5].map(i => {
    const q = new THREE.Group(),
      l = new GB(4);
    nos(l, [0, 0, 0], [0, -0.13, 0], 0.006, 0.006, KOVY, { cap: false });
    l.at(0, -0.28, 0, g => g.cyl(0.036, 0.036, 0.12, '#ffb35a', { seg: 8, e: 1.5, ao: 0 }));
    l.at(0, -0.16, 0, g => g.cyl(0.02, 0.05, 0.04, '#4c463a', { seg: 8 }));
    l.at(0, -0.33, 0, g => g.cyl(0.05, 0.055, 0.05, '#4c463a', { seg: 8 }));
    const s = zare(0xff9a40, 1.5, 0.6);
    s.position.y = -0.22;
    q.add(kus(l, { stin: false, grunge: 0 }), s);
    J.add(q);
    return { q, s, i };
  });
  const Z = vlakem ? plosinka() : korba(),
    // víření sněhu za posledním vagonem
    prach = Array.from({ length: e.q ? 14 : 7 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), color: 0x8797ab, transparent: true, depthWrite: false, opacity: 0 }));
      J.add(s);
      return { s, i };
    }),
    dym = Array.from({ length: vlakem ? 9 : 0 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), color: 0x55606c, transparent: true, depthWrite: false, opacity: 0 }));
      J.add(s);
      return { s, i };
    });
  J.add(Z.g);
  const lampy: Lamp[] = [
      { x: -6.4, y: NY + 1.3, z: NZ - 0.4, color: 0xff8a34, int: 9, dist: 13, flicker: 0.2, prio: 190, plamen: true, quiet: true },
      { x: 0, y: 0, z: 0, color: 0xffa040, int: 3.4, dist: 8, flicker: 0.08, prio: 180, quiet: true },
      { x: 0, y: 0, z: 0, color: 0xffa040, int: 3, dist: 7, flicker: 0.08, prio: 120, quiet: true },
      { x: 0, y: 0, z: 0, color: 0xffb060, int: vlakem ? 1.1 : 2.2, dist: 5, flicker: 0.05, prio: 200, quiet: true },
      ...(sv ? [-30, -13.5, 6].map(x => ({ x, y: 5, z: NZ - 1.2, color: 0xffc27a, int: 26, dist: 17, prio: 60 }) as Lamp) : [])
    ],
    den = 1 - noc(),
    n = naladaOci({ hazeA: 0.95, fog: 0.035, vig: 0.7 });
  if (den < 0.5) {
    n.expo = 1.8;
    n.sunI = 1.0;
  }
  let zni = 0,
    spoj = 0,
    klepK = 9;
  return {
    s: [DOBA, 7.4],
    jeviste: J,
    nalada: n,
    lampy,
    pred: 26,
    kus: 100,
    dolu: 2,
    kraj: [1.4, 1.5],
    tik(t, p, dt) {
      // podruhé se začíná, až když se vlak pohne
      const T0 = DOBA * (1 - 7.4 / DOBA),
        T = p > 0 && t / p < DOBA - 0.5 ? T0 * 0.6 + p * (DOBA - T0 * 0.6) : p * DOBA,
        X = kde(T),
        v = clamp((T - ZAC) * ZRYCH, 0, VMAX),
        rel = v / VMAX,
        hl = hlava(t, 1);
      if (zni < 1) {
        zni = 1;
        hrajVuz('jed', o.auto || (vlakem ? 'parni' : 'zil'));
      }
      let hazi = 0;
      if (vlakem) {
        const sp = Math.floor((X + 6) / 12.5);
        klepK += dt;
        if (sp !== spoj) {
          spoj = sp;
          klepK = 0;
          audio.sfx('koleje', { vol: 0.2 + 0.25 * rel, rate: 0.8 + 0.25 * rel });
        }
        hazi = Math.exp(-klepK * 10) * 0.013;
      } else hazi = (Math.sin(X * 0.9) * 0.4 + Math.sin(X * 2.3 + 1) * 0.3) * 0.012 * Math.min(1, v / 5);
      // cuknutí, když se spřáhla napnou
      const cuk = Math.exp(-Math.max(0, T - ZAC) * 3.2) * Math.sin(Math.max(0, T - ZAC) * 11) * (T > ZAC ? 1 : 0),
        kolebe = Math.sin(X * 0.42) * 0.006 * rel;
      Z.g.position.set(X, hazi * 0.5, 0);
      Z.g.rotation.set(kolebe, 0, 0);
      Z.tik(t, v);
      const M = (q: V3): V3 => [X + q[0], q[1] + hazi * 0.5, q[2]];
      // lidé se otáčejí za vlakem
      lide.forEach((u, i) => {
        const q = u.a.root.position;
        u.a.root.rotation.y = Math.atan2(X - q.x, 0.6 - q.z);
        u.a.update(dt);
        void i;
      });
      for (const { q, s, i } of luc) {
        const u = lide[i],
          mava = i === 5 ? Math.sin(t * 2.6) : Math.sin(t * 1.7 + i) * 0.25,
          H = u.a.hand;
        u.a.root.updateMatrixWorld(true);
        H.getWorldPosition(q.position);
        // jeden mává lucernou obloukem na rozloučenou
        if (i === 5)
          q.position.set(
            u.a.root.position.x + 0.1,
            NY + 1.55 + Math.cos(mava * 1.1) * 0.35,
            u.a.root.position.z + 0.35 + Math.sin(mava * 1.1) * 0.55
          );
        q.rotation.set(mava * 0.3, 0, 0);
        s.material.opacity = 0.55 + 0.08 * Math.sin(t * 8 + i);
      }
      const l0 = luc[0].q.position,
        l1 = luc[1].q.position;
      Object.assign(lampy[1], { x: l0.x + 0.15, y: l0.y - 0.1, z: l0.z + 0.2 });
      Object.assign(lampy[2], { x: l1.x + 0.15, y: l1.y - 0.1, z: l1.z + 0.2 });
      [lampy[3].x, lampy[3].y, lampy[3].z] = M(Z.lucerna);
      ohen.material.opacity = 0.42 + 0.1 * Math.sin(t * 7) * Math.sin(t * 4.3);
      // pes: rozběhne se, chvíli stačí, pak zůstane stát uprostřed trati
      const bezi = kde(Math.min(T, ZAC + 5.2)),
        px = -5.5 + bezi * 1.02,
        dobehl = T > ZAC + 5.2 || T < ZAC + 0.15;
      pes.a.root.position.set(
        px,
        px < 13.5 ? NY + 0.05 : hladce(17, 13.5, px) * (NY + 0.05) + K.Y(px, -2.6) * hladce(13.5, 17, px),
        px < 13.5 ? NZ + 1.9 : NZ + 1.9 + 0.4
      );
      pes.a.root.rotation.y = Math.atan2(X - px, 2.4);
      pes.a.play(dobehl ? 'idle' : 'run', { speed: 1.25 });
      pes.a.update(dt);
      // sníh, který vlak zvedne, a kouř, který se přes něj převalí
      for (const { s, i } of prach) {
        const f = (((t * 0.8 + i / prach.length) % 1) + 1) % 1;
        s.position.set(X - 2.2 - f * (3 + v * 0.75), 0.25 + f * 1.1, Math.sin(i * 2.4) * (0.7 + f * 1.4));
        s.scale.setScalar(0.8 + f * 3.4);
        s.material.opacity = 0.16 * rel * (0.35 + 0.65 * SEZ.snih) * hladce(0, 0.15, f) * (1 - f);
      }
      for (const { s, i } of dym) {
        const f = (((t * 0.32 + i / dym.length) % 1) + 1) % 1;
        s.position.set(X + 6 - f * (16 + v * 1.4), 4.9 + f * 2.2 + Math.sin(i * 1.7) * 0.5, Math.sin(i * 2.9 + t * 0.2) * (1 + f * 3.4) + 1.6);
        s.scale.setScalar(2.6 + f * 6.5);
        s.material.opacity = 0.3 * hladce(0.12, 0.4, f) * (1 - f);
      }
      // vlastní okna mizejí jako poslední
      const dal = hladce(35, 105, X);
      zO.forEach((s, i) => {
        s.scale.setScalar(5 + dal * 11);
        s.material.opacity = (i ? 0.26 : 0.4) + dal * 0.42 + 0.02 * Math.sin(t * 5 + i);
      });
      const oko = M([Z.oko[0] + cuk * -0.05, Z.oko[1] + hl.y, Z.oko[2] + hl.x]),
        // nejdřív se kouká na lidi, pak na dům a nakonec už jen dozadu
        kLidem = 1 - hladceji(ZAC + 0.4, ZAC + 5.5, T),
        KY = clamp(vl[0]?.y ?? 5, 2, 14),
        f = Math.atan2(11, X + 26),
        cil: V3 = [
          oko[0] - 14,
          oko[1] - 0.55 + clamp((KY - oko[1]) / (X + 34), -0.05, 0.16) * 14 * (1 - kLidem * 0.7),
          oko[2] - Math.tan(f * 0.55 + kLidem * 0.13) * 14
        ];
      const K3: Kuzel[] = [
        { p: M([0.4, Z.oko[1] + 0.5, 0]), l: M([-9, 0, 0]), barva: 0xffb468, int: vlakem ? 12 : 5, uhel: 0.62, dal: 24, mlha: 0.012 },
        { p: M(Z.cervena), l: M([-11, 0, 0.6]), barva: 0xff2a12, int: vlakem ? 6 : 3, uhel: 0.6, dal: 17, mlha: 0.008 }
      ];
      e.kuzely = K3;
      return {
        p: oko,
        l: [cil[0] + hl.lx * 0, cil[1] + hl.ly * 0.9, cil[2] + hl.lx * 0.9],
        f: 50,
        roll: hl.roll + kolebe * 0.6 + cuk * 0.006,
        near: 0.12,
        far: 560,
        opar: 34,
        dal: 230,
        vlocky: 1.4,
        box: 34,
        svit: [-0.55, den > 0.5 ? 0.5 : 0.3, 0.62]
      };
    },
    konec() {
      for (const u of [...lide, pes]) {
        u.a.root.removeFromParent();
        u.dispose();
      }
      // skořápky patří městu: jejich tvary a barvy se nesmějí uklidit s jevištěm
      mestem.clear();
      if (F) G.view.cut(F.f < 0 ? null : F.b.id, F.y);
    }
  };
}

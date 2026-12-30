// Čím hráč jede, viděno vlastníma očima: volant a palubní deska, řídítka, spřežení, páka drezíny, budka lokomotivy.
// Počátek je na zemi uprostřed vozu, jede se ve směru +X, vlevo je −Z.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { clamp, rng } from '../core/rng';
import { makeActor } from '../render/actors';
import { podobaParty } from '../game/podoba';
import type { Crew } from '../core/state';
import { naUhli } from '../data/auta';
import type { Kuzel } from '../render/engine';
import { nos } from './dominanty';
import { SEZ } from './sezona';
import { hladce, kus, TAU, V3, zareTex } from './pohled-ramy';

export interface Vuz {
  g: THREE.Group;
  oko: V3;
  /** o kolik se kouká dolů */ dolu: number;
  /** metrů za vteřinu */ v: number;
  cesta: 'kolej' | 'silnice';
  /** jak moc to hází */ tres: number;
  /** světlomety (souřadnice vozu); první je nejdůležitější, slabý obraz jiný nemá */ svetla: Kuzel[];
  /** světýlko uvnitř nebo lucerna */ lampa?: { p: V3; color: number; int: number; dist: number; plamen?: boolean };
  tik(t: number, dt: number, rychlost: number, zatoc: number): void;
  konec?(): void;
}
/** Díl vozu: jede s hráčem, špína a sníh na něm drží. */
const dil = (g: GB, o: Parameters<typeof kus>[1] = {}) => kus(g, { ...o, pevne: true });
const GUMA = '#1d1c1c',
  PLAST = '#2b2927',
  KOV = '#8c8a84',
  RUKAV = '#4a4636',
  PALEC = '#5b4a38',
  elipsa = (n: number, f: (a: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => f((i / n) * TAU));
/** Palčák, který něco svírá: hřbet nahoře, prsty dopředu dolů, rukáv jde zpátky k tělu. */
function palcak(g: GB, p: V3, k: V3, s: number) {
  g.at(p[0], p[1], p[2], g => {
    g.push().s(1.25, 0.85, 1);
    g.sph(0.046, PALEC, { seg: 10, j: 0.06, ao: 0.1 });
    g.pop();
    g.at(0.032, -0.012, 0, g => g.s(0.9, 0.95, 1.05).sph(0.036, PALEC, { seg: 9, j: 0.06, ao: 0 }));
    g.at(0.012, 0.004, -s * 0.044, g => g.s(1.3, 0.7, 0.7).sph(0.022, PALEC, { seg: 7, j: 0.06, ao: 0 }));
  });
  const d: V3 = [k[0] - p[0], k[1] - p[1], k[2] - p[2]],
    l = Math.hypot(...d),
    q = (t: number): V3 => [p[0] + (d[0] / l) * t, p[1] + (d[1] / l) * t, p[2] + (d[2] / l) * t];
  g.tube([q(0.03), q(0.075)], 0.042, '#6a5844', { seg: 9, j: 0.05 });
  g.tube([q(0.07), q(0.16), [p[0] + d[0] * 0.6, p[1] + d[1] * 0.62, p[2] + d[2] * 0.6 + s * 0.02], k], 0.062, RUKAV, { seg: 9, j: 0.05 });
}
/** Budík: tmavý ciferník s ryskami, který sám slabě svítí. */
function budik(g: GB, r: number, barva: string, od = -2.2, az = 2.2) {
  // kreslí se do roviny XY čelem k +Z
  g.push().rx(Math.PI / 2);
  g.cyl(r * 1.12, r * 1.16, 0.014, KOV, { seg: 22, ao: 0, j: 0.03 });
  g.at(0, 0.0145, 0, g => g.cyl(r, r, 0.001, '#0d0f10', { seg: 22, ao: 0, j: 0, e: -0.4 }));
  g.pop();
  for (let i = 0; i <= 10; i++) {
    const a = od + ((az - od) * i) / 10,
      l = i % 5 ? 0.1 : 0.2;
    nos(
      g,
      [Math.sin(a) * r * 0.88, Math.cos(a) * r * 0.88, 0.0165],
      [Math.sin(a) * r * (0.88 - l), Math.cos(a) * r * (0.88 - l), 0.0165],
      r * 0.05,
      0.001,
      barva,
      { cap: false, e: 1.1 }
    );
  }
}
const rucicka = (r: number) => {
  const g = new GB(1);
  g.at(0, r * 0.32, 0, g => g.box(r * 0.07, r * 0.78, 0.001, '#ff7a3a', { ao: 0, e: 1.2, j: 0 }));
  const m = dil(g, { stin: false, grunge: 0 });
  // střed otáčení je v ose budíku
  m.geometry.translate(0, -r * 0.5, 0);
  return m;
};
interface AutoT {
  oko: number;
  /** palubní deska: výška a jak daleko před očima začíná */ deska: number;
  sirka: number;
  volant: number;
  /** kapota: délka a výška, bez ní se sedí nad koly */ kapota: number;
  vyska: number;
  barva: string;
  delene: boolean;
  /** kde sedí řidič napříč vozem */ z: number;
  v: number;
  lezaty: number;
}
const TYPY: Record<string, AutoT> = {
  ziguli: {
    oko: 1.13,
    deska: 0.84,
    sirka: 1.4,
    volant: 0.19,
    kapota: 1.2,
    vyska: 0.86,
    barva: '#a8a294',
    delene: false,
    z: -0.35,
    v: 18,
    lezaty: 0.42
  },
  uaz: { oko: 1.74, deska: 1.42, sirka: 1.66, volant: 0.2, kapota: 0, vyska: 1.3, barva: '#6f7a66', delene: true, z: -0.42, v: 15, lezaty: 0.8 },
  zil: { oko: 2.0, deska: 1.67, sirka: 1.8, volant: 0.22, kapota: 1.75, vyska: 1.62, barva: '#4d7a92', delene: true, z: -0.46, v: 15, lezaty: 0.75 },
  kamaz: { oko: 2.35, deska: 1.98, sirka: 2.1, volant: 0.24, kapota: 0, vyska: 1.8, barva: '#b0552e', delene: true, z: -0.55, v: 16, lezaty: 0.85 },
  motorova: { oko: 1.95, deska: 1.55, sirka: 1.7, volant: 0, kapota: 0.6, vyska: 1.42, barva: '#8a6a2c', delene: true, z: -0.4, v: 13, lezaty: 0.6 }
};
/** Zasněžené čelní sklo se dvěma výsečemi od stěračů. */
function sklo(w: number, h: number, osy: [number, number][], R: number, snih: number) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d')!,
    r = rng(5),
    K = 1024 / w;
  if (snih > 0.05) {
    g.fillStyle = `rgba(205,220,236,${0.1 + 0.3 * snih})`;
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 900 * snih; i++) {
      const q = r();
      g.fillStyle = `rgba(225,236,248,${0.1 + r() * 0.4})`;
      g.beginPath();
      g.ellipse(r() * c.width, c.height * (1 - q * q), 2 + r() * 9, 1.5 + r() * 5, r() * 3, 0, TAU);
      g.fill();
    }
  } else {
    g.fillStyle = 'rgba(170,170,160,.07)';
    g.fillRect(0, 0, c.width, c.height);
  }
  g.globalCompositeOperation = 'destination-out';
  for (const [x, y] of osy) {
    const X = c.width / 2 + x * K,
      Z = c.height - y * K,
      G = g.createRadialGradient(X, Z, R * K * 0.12, X, Z, R * K * 1.03);
    G.addColorStop(0, 'rgba(0,0,0,.2)');
    G.addColorStop(0.12, 'rgba(0,0,0,.96)');
    G.addColorStop(0.95, 'rgba(0,0,0,.97)');
    G.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = G;
    g.beginPath();
    g.moveTo(X, Z);
    g.arc(X, Z, R * K * 1.03, -Math.PI * 0.98, -Math.PI * 0.06);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Pancíř zevnitř: před sklem plechy a mezi nimi úzký průzor, stejně v bočních oknech. */
function plechy(g: GB, T: AutoT, W: number, D: number, X1: number, XH: number, H1: number) {
  const L = Math.hypot(H1 - D, X1 - XH),
    a = Math.atan2(X1 - XH, H1 - D),
    k = (y: number) => clamp((y - D) / (H1 - D)) * L,
    // průzor je ve výšce očí a kousek pod nimi, ať je vidět na cestu
    od = k(T.oko - 0.15),
    kam = k(T.oko + 0.07),
    C = ['#4a4741', '#565048', '#3f3d39'],
    plech = (y0: number, y1: number, z0: number, z1: number, c: string) =>
      g.at(0, y0, (z0 + z1) / 2, g => {
        g.box(0.014, y1 - y0, z1 - z0, c, { j: 0.05, ao: 0.12, bottom: true });
        // nýty po obvodu
        for (let z = z0 + 0.06; z < z1 - 0.03; z += 0.14)
          for (const y of [0.025, y1 - y0 - 0.025]) g.at(-0.012, y, z - (z0 + z1) / 2, g => g.box(0.012, 0.018, 0.018, '#8b8374', { ao: 0 }));
      });
  g.push()
    .t(X1 + 0.05, D, 0)
    .rz(a);
  for (const [i, s] of [-1, 0, 1].entries()) {
    const z0 = (s * W) / 3 - W / 6 - 0.01,
      z1 = z0 + W / 3 + 0.02;
    plech(-0.06, od - (i === 1 ? 0.012 : 0), z0, z1, C[i]);
    plech(kam + (i === 2 ? 0.014 : 0), L + 0.05, z0, z1, C[(i + 1) % 3]);
  }
  // svary drží plechy pohromadě přes průzor
  for (const s of [-1, -0.34, 0.34, 1])
    g.at(-0.016, od - 0.03, s * (W / 2 - 0.05), g => g.box(0.02, kam - od + 0.06, 0.035, '#6c6557', { j: 0.04, ao: 0 }));
  g.pop();
  for (const s of [-1, 1]) {
    const y0 = T.oko - 0.13,
      y1 = T.oko + 0.06,
      z = s * (W / 2 + 0.035);
    g.at(0.5, D - 0.05, z, g => g.box(1.0, y0 - D + 0.05, 0.014, C[s > 0 ? 0 : 1], { j: 0.05, ao: 0.1 }));
    g.at(0.5, y1, z, g => g.box(1.0, H1 + 0.06 - y1, 0.014, C[2], { j: 0.05, ao: 0.1, bottom: true }));
    for (const x of [0.16, 0.86]) g.at(x, y0 - 0.02, z - s * 0.014, g => g.box(0.04, y1 - y0 + 0.04, 0.02, '#6c6557', { ao: 0 }));
  }
}
function auto(id: string, dalka: boolean, pancir = false): Vuz {
  const T = TYPY[id],
    G = new THREE.Group(),
    g = new GB(21),
    W = T.sirka,
    D = T.deska,
    X0 = 0.52,
    X1 = 0.98,
    /** horní hrana čelního skla */ H1 = T.oko + 0.27,
    XH = 0.72;
  // palubní deska
  g.at(X0 + 0.2, D - 0.26, 0, g => g.box(0.44, 0.26, W, PLAST, { j: 0.02, top: '#35322e', ao: 0.1 }));
  g.at(X0 + 0.02, D - 0.035, 0, g => g.box(0.06, 0.045, W, '#37332f', { ao: 0, j: 0.02 }));
  g.at(X0 + 0.2, D - 0.9, 0, g => g.box(0.4, 0.64, W, '#1c1a19', { ao: 0 }));
  // kryt budíků před řidičem
  g.at(X0 + 0.06, D, T.z, g => {
    g.box(0.16, 0.115, 0.4, '#1f1d1c', { ao: 0, j: 0.02 });
    g.at(-0.05, 0.115, 0, g => g.box(0.26, 0.014, 0.42, '#2b2826', { ao: 0 }));
  });
  g.push()
    .t(X0 - 0.024, D + 0.055, T.z - 0.1)
    .ry(-Math.PI / 2);
  budik(g, 0.045, '#d8b070');
  g.pop();
  g.push()
    .t(X0 - 0.024, D + 0.055, T.z + 0.02)
    .ry(-Math.PI / 2);
  budik(g, 0.045, '#d8b070', -1.2, 1.2);
  g.pop();
  for (const [i, c] of ['#ff5a3a', '#6ad08a', '#ffb45c'].entries())
    g.at(X0 - 0.022, D + 0.03 + i * 0.024, T.z + 0.13, g => g.box(0.004, 0.009, 0.009, c, { ao: 0, e: i === 2 ? 1.4 : -0.3 }));
  // rádio uprostřed: stupnice svítí
  g.at(X0 - 0.012, D - 0.13, 0.06, g => {
    g.box(0.05, 0.075, 0.2, '#171615', { ao: 0 });
    g.at(-0.026, 0.036, 0, g => g.box(0.002, 0.022, 0.13, '#ffb45c', { ao: 0, e: 1.5, j: 0 }));
    for (let i = 0; i < 9; i++) g.at(-0.0275, 0.038, -0.055 + i * 0.0138, g => g.box(0.001, i % 2 ? 0.008 : 0.016, 0.0016, '#4a2c10', { ao: 0 }));
    for (const z of [-0.083, 0.083]) g.at(-0.026, 0.022, z, g => g.rz(Math.PI / 2).cyl(0.011, 0.012, 0.014, KOV, { seg: 10 }));
  });
  // přihrádka spolujezdce
  g.at(X0 - 0.006, D - 0.14, W * 0.32, g => g.box(0.02, 0.11, 0.34, '#33302c', { ao: 0 }));
  // rám čelního skla
  for (const s of [-1, 1]) nos(g, [X1, D - 0.04, (s * W) / 2], [XH, H1 + 0.02, (s * (W - 0.12)) / 2], 0.075, 0.05, T.barva, { cap: false });
  if (T.delene) nos(g, [X1 + 0.02, D - 0.04, 0.02], [XH + 0.02, H1, 0.02], 0.035, 0.03, '#2b2a28', { cap: false });
  nos(g, [XH, H1 + 0.04, -W / 2], [XH, H1 + 0.04, W / 2], 0.11, 0.09, '#8a8474', { cap: false });
  g.at(XH - 0.55, H1 + 0.08, 0, g => g.box(1.2, 0.03, W, '#7a7566', { bottom: true, ao: 0 }));
  nos(g, [X1, D - 0.015, -W / 2], [X1, D - 0.015, W / 2], 0.05, 0.05, GUMA, { cap: false });
  // sluneční clona řidiče
  g.at(XH - 0.06, H1 - 0.02, T.z, g => g.rz(0.5).box(0.16, 0.012, 0.36, '#6f6a5a', { ao: 0, bottom: true }));
  // dveře po stranách, okénka
  for (const s of [-1, 1]) {
    g.at(0.2, D - 0.75, (s * W) / 2, g => g.box(1.5, 0.72, 0.05, '#34312c', { ao: 0 }));
    nos(g, [0.02, D - 0.05, (s * W) / 2], [0.02, H1 + 0.02, (s * (W - 0.1)) / 2], 0.05, 0.05, T.barva, { cap: false });
  }
  if (pancir) plechy(g, T, W, D, X1, XH, H1);
  if (T.kapota) {
    // kapota s prolisem a ozdobou
    g.at(X1 + T.kapota / 2, T.vyska - 0.5, 0, g => g.box(T.kapota, 0.5, W * 0.8, T.barva, { j: 0.02 }));
    g.at(X1 + T.kapota / 2, T.vyska, 0, g => g.box(T.kapota * 0.98, 0.045, W * 0.52, T.barva, { j: 0.02 }));
    if (id === 'zil')
      for (const s of [-1, 1]) g.at(X1 + T.kapota * 0.6, T.vyska - 0.42, s * W * 0.5, g => g.box(T.kapota * 0.8, 0.14, 0.42, '#23303a', { j: 0.03 }));
    if (id === 'motorova') g.at(X1 + 0.3, T.vyska + 0.04, 0.3, g => g.cyl(0.035, 0.035, 0.3, '#26241f', { seg: 8 }));
  }
  G.add(dil(g, { snih: SEZ.snih * 0.5, grunge: 0.25 }));
  // vpředu na skle sníh; stěrače ho drží čisté
  const w = W - 0.08,
    h = Math.hypot(H1 - D, X1 - XH),
    naklon = Math.atan2(X1 - XH, H1 - D),
    osy: [number, number][] = [
      [T.z - 0.02, 0.0],
      [T.z + 0.02 + W * 0.42, 0.0]
    ],
    R = Math.min(h * 0.94, 0.44),
    mS = new THREE.MeshBasicMaterial({ map: sklo(w, h, osy, R, SEZ.snih), transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    S = new THREE.Group(),
    pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mS);
  // rovina skla: místní x = doprava (+Z), y = nahoru po skle
  S.position.set((X1 + XH) / 2, (D + H1) / 2, 0);
  S.rotation.set(0, -Math.PI / 2, 0);
  const vnitrni = new THREE.Group();
  vnitrni.rotation.x = -naklon;
  S.add(vnitrni);
  pl.renderOrder = 60;
  vnitrni.add(pl);
  const sterace = osy.map(([x, y]) => {
    const q = new THREE.Group(),
      s = new GB(2);
    s.at(0, 0, -0.012, g => g.box(0.009, R * 0.82, 0.008, '#22211f', { ao: 0 }));
    s.at(0, R * 0.34, -0.004, g => g.box(0.007, R * 0.64, 0.012, '#0f0f10', { ao: 0 }));
    q.add(dil(s, { stin: false, grunge: 0 }));
    q.position.set(x, y - h / 2, 0.0);
    vnitrni.add(q);
    return q;
  });
  G.add(S);
  // volant nebo u drezíny páka plynu
  const vol = new THREE.Group(),
    gv = new GB(8);
  if (T.volant) {
    const R = T.volant;
    gv.tube(
      elipsa(28, a => [0, Math.cos(a) * R, Math.sin(a) * R]),
      0.0135,
      '#4a413a',
      { seg: 8, j: 0 }
    );
    for (const a of [0, 2.1, -2.1]) nos(gv, [0, 0, 0], [0, -Math.cos(a) * R, Math.sin(a) * R], 0.02, 0.012, '#3b3531', { cap: false });
    gv.at(0, 0, 0, g =>
      g
        .push()
        .rz(Math.PI / 2)
        .cyl(0.042, 0.05, 0.03, '#23201e', { seg: 14 })
    );
    for (const s of [-1, 1]) palcak(gv, [-0.004, R * 0.62, s * R * 0.79], [-0.5, -0.2, s * (R + 0.16)], s);
    vol.add(dil(gv, { grunge: 0.1 }));
    const drz = new THREE.Group();
    drz.position.set(X0 - 0.13, D + 0.045 + Math.max(0, T.lezaty - 0.42) * 0.16, T.z);
    drz.rotation.z = T.lezaty;
    drz.add(vol);
    G.add(drz);
  } else {
    gv.at(0, 0, 0, g => {
      nos(g, [0, -0.3, 0], [0, 0.12, 0], 0.022, 0.022, KOV);
      g.at(0, 0.13, 0, g => g.sph(0.03, '#8a2f22', { seg: 10 }));
      palcak(g, [0, 0.13, 0], [-0.42, -0.3, 0.12], 1);
    });
    vol.add(dil(gv, { grunge: 0.1 }));
    vol.position.set(X0 - 0.06, D - 0.02, T.z + 0.26);
    G.add(vol);
  }
  const ruc = [-0.1, 0.02].map(z => {
    const m = rucicka(0.045);
    m.position.set(X0 - 0.042, D + 0.055, T.z + z);
    m.rotation.order = 'YZX';
    m.rotation.y = -Math.PI / 2;
    G.add(m);
    return m;
  });
  // zrcátko a figurka z hadičky na niti
  const zr = new GB(4);
  zr.at(XH - 0.07, H1 - 0.075, 0.03, g => g.box(0.02, 0.055, 0.19, '#1c1b1a', { ao: 0 }));
  zr.at(XH - 0.0815, H1 - 0.07, 0.03, g => g.box(0.001, 0.045, 0.178, '#27323c', { ao: 0, e: -0.3 }));
  nos(zr, [XH - 0.05, H1 - 0.04, 0.03], [XH, H1 + 0.02, 0.03], 0.012, 0.012, KOV);
  G.add(dil(zr, { grunge: 0.1 }));
  const fig = new THREE.Group(),
    gf = new GB(3),
    Z = '#8fae4a',
    CR = '#b8452f';
  nos(gf, [0, 0, 0], [0, -0.07, 0], 0.0018, 0.0018, '#b0aa98', { cap: false });
  gf.at(0, -0.088, 0, g => g.sph(0.014, Z, { seg: 9 }));
  for (const s of [-1, 1]) {
    nos(gf, [0, -0.078, s * 0.007], [0, -0.066, s * 0.015], 0.004, 0.004, CR);
    gf.tube(
      [
        [0, -0.106, s * 0.006],
        [-0.004, -0.114, s * 0.02],
        [0, -0.132, s * 0.024]
      ],
      0.0032,
      Z,
      { seg: 5 }
    );
    gf.tube(
      [
        [0, -0.128, s * 0.005],
        [0, -0.144, s * 0.009],
        [0, -0.162, s * 0.012]
      ],
      0.0036,
      CR,
      { seg: 5 }
    );
  }
  gf.at(0, -0.133, 0, g => g.s(0.8, 1.25, 1).sph(0.0125, Z, { seg: 8 }));
  fig.add(dil(gf, { grunge: 0 }));
  fig.position.set(XH - 0.075, H1 - 0.07, 0.03);
  G.add(fig);
  const cx = T.kapota ? X1 + T.kapota : X1 + 0.12,
    cy = T.vyska - (T.kapota ? 0.24 : 0.75);
  return {
    g: G,
    oko: [0, T.oko, T.z],
    dolu: 0.13,
    v: T.v,
    cesta: id === 'motorova' ? 'kolej' : 'silnice',
    tres: id === 'ziguli' ? 1 : 0.8,
    svetla: [
      { p: [cx, cy, 0], l: [cx + 26, 0.1, 0.4], barva: 0xffe6bc, int: 60, uhel: 0.4, dal: dalka ? 85 : 60, mlha: 0.1 },
      { p: [cx, cy, W * 0.36], l: [cx + 40, 0.6, 5.5], barva: 0xffe6bc, int: 34, uhel: 0.2, dal: 80, mlha: 0.05 },
      { p: [cx, cy, -W * 0.36], l: [cx + 40, 0.6, -4], barva: 0xffe6bc, int: 34, uhel: 0.2, dal: 80, mlha: 0.05 }
    ],
    lampa: { p: [X0 - 0.34, D + 0.2, T.z + 0.03], color: 0xffb870, int: 0.13, dist: 1.6 },
    tik(t, dt, v, zatoc) {
      void dt;
      if (T.volant) vol.rotation.x = zatoc * 0.55 + Math.sin(t * 3.7) * 0.02;
      else vol.rotation.z = Math.sin(t * 1.1) * 0.06 - 0.2;
      const st = 0.5 - 0.5 * Math.cos((t * TAU) / 1.9);
      for (const q of sterace) q.rotation.z = 1.42 - st * 2.7;
      ruc[0].rotation.x = 0;
      ruc[0].rotation.z = 2.2 - (v / 20) * 3.4 - Math.sin(t * 5) * 0.03;
      ruc[1].rotation.z = 0.7 + Math.sin(t * 0.7) * 0.05;
      fig.rotation.set(Math.sin(t * 2.9) * 0.12 + zatoc * 0.5, t * 0.4, Math.sin(t * 3.7 + 1) * 0.1);
      mS.color.setScalar(0.14 + 0.02 * Math.sin(t * 9));
    }
  };
}
/** Kolo a Ural: řídítka, světlo a silnice pod nohama. */
function riditka(id: 'kolo' | 'ural'): Vuz {
  const G = new THREE.Group(),
    R = new THREE.Group(),
    g = new GB(14),
    ural = id === 'ural',
    y = ural ? 1.2 : 1.3,
    X = 0.6;
  // osa řídítek
  g.tube(
    ural
      ? [
          [-0.16, 0.0, -0.4],
          [-0.06, 0.03, -0.24],
          [0.02, 0.0, -0.09],
          [0.02, 0.0, 0.09],
          [-0.06, 0.03, 0.24],
          [-0.16, 0.0, 0.4]
        ]
      : [
          [-0.2, -0.01, -0.29],
          [-0.04, 0.03, -0.23],
          [0.03, -0.01, -0.07],
          [0.03, -0.01, 0.07],
          [-0.04, 0.03, 0.23],
          [-0.2, -0.01, 0.29]
        ],
    0.012,
    KOV,
    { seg: 8 }
  );
  const zr = ural ? 0.35 : 0.27;
  for (const s of [-1, 1]) {
    palcak(g, [-0.14, 0.012, s * zr], [-0.62, -0.18, s * (zr + 0.12)], s);
    // brzdová páčka
    nos(g, [-0.06, -0.01, s * (zr - 0.08)], [-0.05, -0.015, s * (zr + 0.06)], 0.008, 0.008, KOV);
  }
  // světlo
  g.at(ural ? 0.2 : 0.14, ural ? -0.07 : -0.13, 0, g => {
    g.push().rz(-Math.PI / 2);
    g.lathe(
      ural
        ? [
            [0.02, -0.1],
            [0.075, -0.07],
            [0.098, 0],
            [0.102, 0.05],
            [0.09, 0.055]
          ]
        : [
            [0.012, -0.05],
            [0.04, -0.03],
            [0.05, 0.02],
            [0.05, 0.035]
          ],
      ural ? '#2a2d2a' : '#8c8a84',
      { seg: 18, j: 0.03 }
    );
    g.pop();
  });
  if (ural) {
    // tachometr v krytu světla
    g.push()
      .t(0.13, 0.026, 0)
      .rx(-Math.PI / 2 + 0.0001)
      .rz(-Math.PI / 2);
    g.pop();
    g.push()
      .t(0.13, 0.024, 0)
      .ry(-Math.PI / 2)
      .rx(-1.05);
    budik(g, 0.036, '#d8c08a');
    g.pop();
    for (const s of [-1, 1]) nos(g, [0.1, -0.1, s * 0.09], [0.32, -0.62, s * 0.09], 0.04, 0.04, '#23241f');
  } else {
    nos(g, [0.03, 0, 0], [-0.02, -0.2, 0], 0.03, 0.03, '#7a2f26');
    nos(g, [0.0, -0.2, 0.05], [0.26, -0.72, 0.05], 0.018, 0.018, '#7a2f26');
    nos(g, [0.0, -0.2, -0.05], [0.26, -0.72, -0.05], 0.018, 0.018, '#7a2f26');
    // zvonek
    g.at(-0.03, 0.045, -0.14, g => g.sph(0.024, '#b5b2a8', { seg: 10 }));
  }
  R.add(dil(g, { snih: SEZ.snih * 0.3, grunge: 0.3 }));
  R.position.set(X, y, 0);
  G.add(R);
  // přední kolo s blatníkem
  const kolo = new THREE.Group(),
    gk = new GB(5),
    rr = ural ? 0.33 : 0.34;
  gk.tube(
    elipsa(26, a => [Math.cos(a) * rr, Math.sin(a) * rr, 0]),
    ural ? 0.048 : 0.018,
    GUMA,
    { seg: 7, j: 0.03 }
  );
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    nos(gk, [0, 0, 0], [Math.cos(a) * rr, Math.sin(a) * rr, 0], 0.004, 0.004, KOV, { cap: false });
  }
  kolo.add(dil(gk, { grunge: 0.2 }));
  kolo.position.set(X + 0.28, rr, 0);
  G.add(kolo);
  const t = new GB(6);
  if (ural) {
    // blatník, nádrž a sajdkára
    t.tube(
      Array.from({ length: 9 }, (_, i) => {
        const a = 0.35 + (i / 8) * 2.3;
        return [X + 0.28 + Math.cos(a) * 0.41, rr + Math.sin(a) * 0.41, 0] as V3;
      }),
      0.06,
      '#3f4636',
      { seg: 7 }
    );
    t.at(0.08, 0.72, 0, g => g.s(1.75, 0.8, 0.86).sph(0.17, '#3f4636', { seg: 14, j: 0.03 }));
    t.at(0.42, 0.35, 0.98, g => {
      g.box(1.55, 0.36, 0.56, '#3f4636', { j: 0.03 });
      g.at(0.78, 0.02, 0, g => g.s(1.35, 1.0, 1.55).sph(0.2, '#3f4636', { seg: 12, j: 0.03 }));
      g.at(-0.1, 0.36, 0, g => g.box(0.95, 0.09, 0.5, '#6a5a3c', { j: 0.08 }));
      g.at(0.32, 0.4, 0, g => g.box(0.5, 0.12, 0.46, '#55603e', { j: 0.08 }), 0.1);
    });
  } else t.at(-0.06, 0.62, 0, g => g.box(0.05, 0.05, 0.03, '#7a2f26'));
  G.add(dil(t, { snih: SEZ.snih * 0.5, grunge: 0.3 }));
  const ruc = rucicka(0.036);
  ruc.position.set(X + 0.115, y + 0.042, 0);
  ruc.visible = ural;
  G.add(ruc);
  return {
    g: G,
    oko: [-0.08, ural ? 1.53 : 1.61, 0],
    dolu: 0.17,
    v: ural ? 13 : 5.5,
    cesta: 'silnice',
    tres: ural ? 1.2 : 0.7,
    svetla: [
      {
        p: [X + (ural ? 0.3 : 0.2), y - 0.1, 0],
        l: [X + (ural ? 22 : 9), 0.1, 0.2],
        barva: ural ? 0xffe2b0 : 0xffd596,
        int: ural ? 40 : 17,
        uhel: ural ? 0.36 : 0.34,
        dal: ural ? 60 : 30,
        mlha: ural ? 0.1 : 0.09
      }
    ],
    lampa: ural
      ? { p: [X - 0.02, y + 0.12, 0], color: 0xffbc78, int: 0.09, dist: 1.1 }
      : { p: [X - 0.12, y + 0.26, 0], color: 0xffdca8, int: 0.07, dist: 1.2 },
    tik(t, dt, v, zatoc) {
      R.rotation.y = -zatoc * 0.35 + Math.sin(t * (ural ? 2.3 : 1.7)) * (ural ? 0.012 : 0.035);
      kolo.rotation.z -= (v * dt) / rr;
      kolo.rotation.y = R.rotation.y;
      ruc.rotation.set(-1.05, -Math.PI / 2, 0, 'YXZ');
      ruc.rotateZ(1.6 - v * 0.14 + Math.sin(t * 6) * 0.04);
    }
  };
}
const PSI = [
    [0, -0.42, '#6b6660'],
    [0, 0.42, '#8a7a66'],
    [1.5, -0.4, '#3f3c3a'],
    [1.5, 0.4, '#a59a88'],
    [3, 0, '#5a5148']
  ],
  SOBI = [
    [0.5, -0.5, '#8d7f6c'],
    [0.5, 0.5, '#b8ab96']
  ];
/** Pět psů po dvou, nebo dva sobi před saněmi, první pár na `x0`: stejní z očí i při pohledu zvenku. */
export function sprezeni(G: THREE.Object3D, x0: number, sobi = false) {
  const psi = (sobi ? SOBI : PSI).map(([x, z, body], i) => {
    const q = makeActor((sobi ? { kind: 'jelen', seed: 7 + i } : { kind: 'pes', seed: 31 + i * 5, col: { body } }) as any);
    q.root.position.set(x0 + +x, 0, +z);
    q.root.rotation.y = Math.PI / 2;
    q.play('run', { speed: 1.5 + i * 0.03 });
    q.update(i * 0.17);
    G.add(q.root);
    return q;
  });
  return {
    krok(t: number, dt: number) {
      psi.forEach((q, i) => {
        q.root.position.y = Math.abs(Math.sin(t * 6.4 + i * 1.3)) * 0.05;
        q.update(dt);
      });
    },
    bez(ano: boolean) {
      psi.forEach((q, i) => q.play(ano ? 'run' : 'idle', { speed: ano ? 1.5 + i * 0.03 : 1 }));
    },
    konec() {
      for (const q of psi) (q as any).dispose?.();
    }
  };
}
/** Psí nebo sobí sáně: spřežení po dvou, lucerna na tyči. */
function sane(sobi = false): Vuz {
  const G = new THREE.Group(),
    g = new GB(12),
    D = '#6b5236';
  // korba a zahnuté skluznice
  for (const s of [-1, 1]) {
    g.tube(
      [
        [-0.6, 0.12, s * 0.28],
        [1.5, 0.12, s * 0.28],
        [1.9, 0.24, s * 0.26],
        [2.08, 0.5, s * 0.2],
        [2.05, 0.68, s * 0.1]
      ],
      0.024,
      D,
      { seg: 6 }
    );
    nos(g, [-0.5, 0.55, s * 0.3], [1.7, 0.42, s * 0.28], 0.03, 0.03, D);
    for (const x of [0, 0.6, 1.2]) nos(g, [x, 0.12, s * 0.28], [x, 0.5, s * 0.3], 0.024, 0.024, D);
  }
  nos(g, [2.05, 0.68, -0.12], [2.05, 0.68, 0.12], 0.045, 0.045, D);
  for (let i = 0; i < 9; i++) g.at(-0.4 + i * 0.24, 0.3, 0, g => g.box(0.19, 0.025, 0.56, '#7a6040', { j: 0.08 }));
  // náklad pod plachtou a provazem
  g.at(0.95, 0.33, 0, g => {
    g.box(1.1, 0.24, 0.5, '#5f6046', { j: 0.06 });
    g.at(0.1, 0.24, 0.02, g => g.s(1.9, 0.5, 1.05).sph(0.22, '#666848', { seg: 10, j: 0.08 }));
    for (const x of [-0.3, 0.15, 0.5]) g.at(x, 0.0, 0, g => g.box(0.018, 0.262, 0.52, '#b49a68', { ao: 0 }));
  });
  // vlastní kolena pod dekou
  for (const s of [-1, 1]) g.at(0.16, 0.5, s * 0.12, g => g.s(2.1, 0.8, 0.95).sph(0.13, '#5a3f34', { seg: 10, j: 0.06 }));
  // tyč s lucernou
  nos(g, [1.62, 0.4, -0.26], [1.72, 1.5, -0.3], 0.03, 0.03, D);
  nos(g, [1.72, 1.48, -0.3], [1.94, 1.5, -0.3], 0.02, 0.02, D);
  // opratě v rukou
  for (const s of [-1, 1]) palcak(g, [0.36, 0.86, s * 0.15], [-0.12, 0.72, s * 0.32], s);
  const psi = sprezeni(G, 3.7, sobi),
    R = '#8c6a44';
  g.tube(
    [
      [2.05, 0.55, 0],
      ...((sobi
        ? [[4.3, 0.6, 0]]
        : [
            [4.2, 0.46, 0],
            [6.4, 0.5, 0]
          ]) as [number, number, number][])
    ],
    0.011,
    R,
    { seg: 5 }
  );
  for (const [x, z] of sobi
    ? [[4.2, 0.5]]
    : [
        [3.7, 0.42],
        [5.2, 0.4]
      ])
    for (const s of [-1, 1]) nos(g, [x - 0.75, 0.48, 0], [x + 0.28, 0.5, s * z], 0.01, 0.01, R, { cap: false });
  for (const s of [-1, 1])
    g.tube(
      [
        [0.4, 0.85, s * 0.15],
        [1.6, 0.9, s * 0.12],
        [3.4, 0.62, s * 0.3]
      ],
      0.007,
      R,
      { seg: 4 }
    );
  G.add(dil(g, { snih: SEZ.snih * 0.6, grunge: 0.4 }));
  const luc = lucerna();
  luc.position.set(1.93, 1.46, -0.3);
  G.add(luc);
  return {
    g: G,
    oko: [-0.05, 1.32, 0],
    dolu: 0.1,
    v: 6,
    cesta: 'silnice',
    tres: 0.9,
    svetla: [{ p: [1.95, 1.3, -0.2], l: [12, 0.1, 0.3], barva: 0xffb866, int: 15, uhel: 0.55, dal: 26, mlha: 0.06 }],
    lampa: { p: [1.93, 1.3, -0.3], color: 0xffa040, int: 2.6, dist: 9, plamen: true },
    tik(t, dt) {
      luc.rotation.set(Math.sin(t * 3.1) * 0.16, 0, Math.sin(t * 4.3) * 0.2);
      psi.krok(t, dt);
    },
    konec: psi.konec
  };
}
/** Petrolejová lucerna, visí za ucho v počátku. */
function lucerna(): THREE.Group {
  const G = new THREE.Group(),
    g = new GB(7);
  g.tube(
    [
      [0, 0, 0],
      [0, -0.03, 0.05],
      [0, -0.14, 0.055]
    ],
    0.003,
    KOV,
    { seg: 4 }
  );
  g.tube(
    [
      [0, 0, 0],
      [0, -0.03, -0.05],
      [0, -0.14, -0.055]
    ],
    0.003,
    KOV,
    { seg: 4 }
  );
  g.at(0, -0.1, 0, g => g.cyl(0.018, 0.036, 0.04, '#57503f', { seg: 10 }));
  g.at(0, -0.26, 0, g => g.cyl(0.05, 0.056, 0.05, '#57503f', { seg: 12 }));
  g.at(0, -0.21, 0, g => g.cyl(0.034, 0.034, 0.11, '#ffb35a', { seg: 12, e: 1.5, ao: 0 }));
  const m = dil(g, { stin: false, grunge: 0.2 });
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: zareTex(),
      color: 0xff9a40,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.55
    })
  );
  s.position.y = -0.16;
  s.scale.setScalar(0.8);
  G.add(m, s);
  return G;
}
/** Ruční drezína: pumpuje se pákou, ruce jdou nahoru a dolů. */
function drezina(druh?: Crew): Vuz {
  const G = new THREE.Group(),
    g = new GB(15),
    D = '#6d5438',
    // na druhém konci páky pumpuje ten, kdo jede s hráčem, a kouká proti němu
    q = druh ? makeActor(podobaParty(druh)) : null;
  if (q) {
    q.root.position.set(2.12, 0.61, 0.12);
    q.root.rotation.y = -Math.PI / 2;
    // ruce před sebou v pase: přesně tam, kde je madlo páky
    q.play('hreje');
    G.add(q.root);
  }
  for (let i = 0; i < (q ? 12 : 9); i++) g.at(-0.7 + i * 0.27, 0.56, 0, g => g.box(0.25, 0.05, 1.9, D, { j: 0.09 }));
  for (const s of [-1, 1]) g.at(0.38, 0.42, s * 0.62, g => g.box(2.5, 0.14, 0.12, '#55432d', { j: 0.06 }));
  // stojan páky
  for (const s of [-1, 1]) {
    nos(g, [0.55, 0.6, s * 0.2], [0.9, 1.58, s * 0.09], 0.055, 0.055, '#55432d');
    nos(g, [1.25, 0.6, s * 0.2], [0.9, 1.58, s * 0.09], 0.055, 0.055, '#55432d');
  }
  nos(g, [0.9, 1.58, -0.16], [0.9, 1.58, 0.16], 0.04, 0.04, KOV);
  // bedna s nářadím a ranec
  g.at(1.35, 0.61, 0.6, g => {
    g.box(0.46, 0.26, 0.5, '#7a6040', { j: 0.07 });
    g.at(0, 0.26, 0, g => g.box(0.49, 0.03, 0.53, '#6b5236'));
  });
  g.at(1.3, 0.61, -0.62, g => g.s(1.1, 0.8, 1.1).sph(0.22, '#5f6046', { seg: 9, j: 0.1 }));
  nos(g, [1.62, 0.6, -0.82], [1.62, 1.55, -0.82], 0.035, 0.035, D);
  nos(g, [1.62, 1.52, -0.82], [1.84, 1.54, -0.82], 0.022, 0.022, D);
  G.add(dil(g, { snih: SEZ.snih * 0.5, grunge: 0.5 }));
  const P = new THREE.Group(),
    p = new GB(3);
  nos(p, [-0.66, 0.02, 0], [0.66, 0.02, 0], 0.06, 0.05, '#4a4c4c');
  for (const x of [-0.66, 0.66]) p.at(x, 0.02, -0.34, g => g.rx(Math.PI / 2).cyl(0.021, 0.021, 0.68, '#7a6040', { seg: 9 }));
  for (const s of [-1, 1]) palcak(p, [-0.66, 0.045, s * 0.2], [-1.05, 0.12, s * 0.36], s);
  P.add(dil(p, { grunge: 0.3 }));
  P.position.set(0.9, 1.6, 0);
  G.add(P);
  const kola = [-0.42, 1.18].map(x => {
    const q = new THREE.Group(),
      k = new GB(2);
    for (const s of [-1, 1]) {
      k.at(0, 0, s * 0.76, g => g.rx(Math.PI / 2).cyl(0.25, 0.25, 0.05, '#5a4a40', { seg: 16 }));
      for (let i = 0; i < 5; i++)
        nos(k, [0, 0, s * 0.8], [Math.cos((i / 5) * TAU) * 0.2, Math.sin((i / 5) * TAU) * 0.2, s * 0.8], 0.04, 0.03, '#3a3430');
    }
    q.add(dil(k, { grunge: 0.4 }));
    q.position.set(x, 0.43, 0);
    G.add(q);
    return q;
  });
  const luc = lucerna();
  luc.position.set(1.83, 1.52, -0.82);
  G.add(luc);
  let faze = 0;
  return {
    g: G,
    oko: [-0.42, 2.16, 0],
    dolu: 0.2,
    v: 6.5,
    cesta: 'kolej',
    tres: 0.7,
    svetla: [{ p: [1.95, 1.35, -0.6], l: [14, 0.1, 0.3], barva: 0xffbc6c, int: 19, uhel: 0.52, dal: 32, mlha: 0.05 }],
    // když proti hráči někdo stojí, svítí se mu do tváře, ne zespodu
    lampa: q
      ? { p: [1.2, 1.95, -0.7], color: 0xffa858, int: 3.4, dist: 9, plamen: true }
      : { p: [1.84, 1.34, -0.8], color: 0xffa040, int: 2.8, dist: 9, plamen: true },
    tik(t, dt, v) {
      faze += dt * v * 0.62;
      P.rotation.z = Math.sin(faze) * 0.37;
      for (const k of kola) k.rotation.z -= (v * dt) / 0.25;
      luc.rotation.set(Math.sin(t * 2.7) * 0.12, 0, Math.sin(t * 3.9) * 0.16);
      if (q) {
        // s pákou jde nahoru a dolů celé tělo
        q.root.position.y = 0.58 + Math.sin(faze) * 0.07;
        q.update(dt);
      }
    },
    konec: () => (q as any)?.dispose?.()
  };
}
/** Budka parní lokomotivy: vlevo dlouhý kotel, za zády hučí topeniště. */
function lokomotiva(pancir: boolean): Vuz {
  const G = new THREE.Group(),
    g = new GB(16),
    CERNA = pancir ? '#4a5140' : '#24262a',
    Z = 0.95,
    Y = 2.95;
  // kotel, dóm, komín
  g.push()
    .t(1.1, 2.55, -0.55)
    .rz(-Math.PI / 2);
  g.cyl(0.84, 0.9, 6.9, CERNA, { seg: 22, j: 0.02, ao: 0 });
  for (const y of [0.4, 2.1, 3.8, 5.5, 6.75]) g.at(0, y, 0, g => g.cyl(0.93, 0.93, 0.07, '#3a3c40', { seg: 22, ao: 0 }));
  g.pop();
  g.at(4.4, 3.35, -0.55, g => {
    g.cyl(0.32, 0.36, 0.42, CERNA, { seg: 14 });
    g.at(0, 0.42, 0, g => g.s(1, 0.5, 1).sph(0.32, CERNA, { seg: 12 }));
  });
  g.at(7.1, 3.3, -0.55, g => {
    g.cyl(0.3, 0.24, 0.95, '#1c1d20', { seg: 14 });
    g.at(0, 0.95, 0, g => g.cyl(0.36, 0.34, 0.1, '#1c1d20', { seg: 14 }));
  });
  // zábradlí podél kotle a lávka
  nos(g, [1.1, 3.02, 0.3], [7.4, 3.02, 0.3], 0.035, 0.035, KOV);
  for (let i = 0; i < 6; i++) nos(g, [1.3 + i * 1.2, 2.9, 0.22], [1.3 + i * 1.2, 3.02, 0.3], 0.03, 0.03, KOV);
  g.at(4.3, 1.72, 0.55, g => g.box(6.4, 0.05, 0.75, '#3a3a38', { j: 0.05 }));
  if (pancir)
    for (let i = 0; i < 4; i++)
      g.at(2 + i * 1.6, 1.75, 0.95, g => {
        g.box(1.56, 0.85, 0.05, '#5c6350', { j: 0.05 });
        for (const [x, y] of [[-0.7, 0.08], [0.7, 0.08], [-0.7, 0.76], [0.7, 0.76]]) g.at(x, y, 0.03, g => g.sph(0.022, '#7b8069', { seg: 5 })); // prettier-ignore
      });
  // přední okénko budky: rám, kterým se dívá
  for (const [y, h] of [
    [Y - 1.6, 1.24],
    [Y + 0.34, 0.8]
  ])
    g.at(0.62, y, Z, g => g.box(0.06, h, 3.4, '#2e3b34', { j: 0.03, ao: 0 }));
  for (const [z, w] of [
    [Z - 1.12, 1.4],
    [Z + 0.75, 0.6]
  ])
    g.at(0.62, Y - 0.4, z, g => g.box(0.06, 0.78, w, '#2e3b34', { j: 0.03, ao: 0 }));
  g.at(0.585, Y - 0.38, Z + 0.02, g => {
    for (const s of [-1, 1]) g.at(0, 0, s * 0.44, g => g.box(0.03, 0.74, 0.05, '#6f5a3a', { ao: 0 }));
    for (const y of [0, 0.7]) g.at(0, y, 0, g => g.box(0.03, 0.05, 0.92, '#6f5a3a', { ao: 0 }));
  });
  // tlakoměr, trubky a kohouty
  g.push()
    .t(0.57, Y + 0.04, Z - 0.53)
    .ry(-Math.PI / 2);
  budik(g, 0.07, '#e2d2a8');
  g.pop();
  g.tube(
    [
      [0.52, Y - 1.2, Z - 0.5],
      [0.52, Y - 0.6, Z - 0.52],
      [0.56, Y - 0.04, Z - 0.53]
    ],
    0.016,
    '#9a6a38',
    { seg: 7 }
  );
  g.tube(
    [
      [0.5, Y + 0.44, Z - 1.6],
      [0.5, Y + 0.42, Z + 0.9]
    ],
    0.02,
    '#9a6a38',
    { seg: 7 }
  );
  for (const z of [Z - 0.9, Z - 0.42])
    g.at(0.5, Y - 0.62, z, g => {
      g.tube(
        elipsa(12, a => [0, Math.cos(a) * 0.055, Math.sin(a) * 0.055]),
        0.009,
        '#8a2f22',
        { seg: 6 }
      );
      nos(g, [0, -0.055, 0], [0, 0.055, 0], 0.01, 0.01, '#8a2f22');
      nos(g, [0, 0, -0.055], [0, 0, 0.055], 0.01, 0.01, '#8a2f22');
    });
  // regulátor v ruce
  nos(g, [0.5, Y - 0.72, Z - 0.2], [0.2, Y - 0.5, Z + 0.02], 0.03, 0.03, KOV);
  palcak(g, [0.21, Y - 0.49, Z + 0.02], [-0.3, Y - 0.85, Z + 0.22], 1);
  G.add(dil(g, { snih: SEZ.snih * 0.35, grunge: 0.35 }));
  const ruc = rucicka(0.07);
  ruc.position.set(0.552, Y + 0.04, Z - 0.53);
  ruc.rotation.order = 'YZX';
  ruc.rotation.y = -Math.PI / 2;
  G.add(ruc);
  // pára od válců a dým z komína
  const dym = Array.from({ length: 12 }, (_, i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: zareTex(), color: i < 8 ? 0x66717f : 0x9fb0c2, transparent: true, depthWrite: false, opacity: 0 })
    );
    G.add(s);
    return s;
  });
  return {
    g: G,
    oko: [-0.1, Y, Z],
    dolu: 0.02,
    v: 15,
    cesta: 'kolej',
    tres: 1,
    svetla: [
      { p: [8.3, 3.1, -0.3], l: [40, 0.2, 0.2], barva: 0xffe2b0, int: 80, uhel: 0.28, dal: 95, mlha: 0.16 },
      { p: [8.3, 2.0, -0.3], l: [22, 0.1, 1], barva: 0xffd9a0, int: 26, uhel: 0.42, dal: 45, mlha: 0.04 }
    ],
    lampa: { p: [-0.55, Y - 0.75, Z - 1.2], color: 0xff6a24, int: 1.7, dist: 4.5, plamen: true },
    tik(t, dt, v) {
      void dt;
      ruc.rotation.z = -0.5 + Math.sin(t * 2.3) * 0.12;
      dym.forEach((s, i) => {
        const kotel = i < 8,
          N = kotel ? 8 : 4,
          f = (((t * (kotel ? 0.62 : 0.9) + i / N) % 1) + 1) % 1;
        if (kotel) s.position.set(7.1 - f * v * 0.42, 4.3 + f * 1.9, -0.55 + Math.sin(i * 3) * 0.3 * f + f * 0.5);
        else s.position.set(6.6 - f * v * 0.3, 0.9 + f * 0.9, 1.1 + f * 1.3);
        s.scale.setScalar(0.7 + f * (kotel ? 3.6 : 2.6));
        s.material.opacity = (kotel ? 0.55 : 0.16) * hladce(0, 0.12, f) * (1 - f) ** 1.4;
      });
    }
  };
}
/** Kabina dieselu: pult s budíky, kolo kontroléru, dvě okna se stěrači a před nimi kapota motoru. Kolos má pancíř a jen úzké průzory. */
function dieselka(kolos: boolean): Vuz {
  const G = new THREE.Group(),
    g = new GB(27),
    BARVA = kolos ? '#4c5444' : '#355244',
    UVNITR = kolos ? '#454a3e' : '#7d8a74',
    Y = 3.05,
    Z = 0.62,
    D = 2.62,
    W = 2.9,
    X = 0.92,
    /** spodní a horní hrana oken */ O0 = kolos ? 2.86 : 2.72,
    O1 = kolos ? 3.24 : 3.44,
    L = kolos ? 6.4 : 5.2,
    KAP = 2.42,
    /** budíky: posun napříč a poloměr */ BUD: [number, number][] = [
      [-0.24, 0.042],
      [-0.12, 0.042],
      [0.03, 0.064],
      [0.18, 0.042],
      [0.3, 0.042]
    ],
    ZB = Z + 0.16,
    YB = D + 0.105;
  // pult: šikmá deska přes celou šířku, pod ní skříň
  g.at(X - 0.26, D - 0.95, 0, g => g.box(0.5, 0.86, W, '#2f3a34', { j: 0.03, ao: 0.1 }));
  g.push()
    .t(X - 0.28, D - 0.03, 0)
    .rz(0.42);
  g.box(0.56, 0.05, W, '#39443d', { j: 0.03, ao: 0 });
  // páčky a kontrolky po celé délce pultu
  for (let i = 0; i < 9; i++) {
    const z = Z - 0.36 + i * 0.075;
    g.at(-0.13, 0.05, z, g => g.cyl(0.007, 0.009, 0.045, KOV, { seg: 6, ao: 0 }));
    g.at(-0.05, 0.05, z, g =>
      g.cyl(0.009, 0.009, 0.006, ['#6ad08a', '#ffb45c', '#ff5a3a'][((i * 5) % 7) % 3], { seg: 8, ao: 0, e: i % 3 === 1 ? 1.3 : -0.2 })
    );
  }
  g.pop();
  // budíky: tlak vzduchu, rychlost, otáčky, teplota
  g.at(X - 0.1, YB - 0.085, ZB + 0.03, g => g.box(0.12, 0.17, 0.74, '#222a26', { ao: 0, j: 0.02 }));
  for (const [z, r] of BUD) {
    g.push()
      .t(X - 0.165, YB, ZB + z)
      .ry(-Math.PI / 2);
    budik(g, r, '#d9e0a8', -2.1, 2.1);
    g.pop();
  }
  // čelní stěna: pod okny, nad okny a sloupky mezi nimi
  g.at(X, D - 0.7, 0, g => g.box(0.09, O0 - D + 0.7, W, UVNITR, { ao: 0, j: 0.03 }));
  g.at(X, O1, 0, g => g.box(0.09, 0.5, W, UVNITR, { ao: 0, j: 0.03 }));
  for (const [z, w] of kolos
    ? [
        [-W / 2, 0.42],
        [-0.42, 0.62],
        [W / 2, 0.42]
      ]
    : [
        [-W / 2, 0.2],
        [-0.06, 0.16],
        [W / 2, 0.2]
      ])
    g.at(X, O0, z, g => g.box(0.1, O1 - O0, w, UVNITR, { ao: 0, j: 0.03 }));
  // rámy a parapet
  for (const y of [O0, O1]) nos(g, [X - 0.05, y, -W / 2], [X - 0.05, y, W / 2], 0.03, 0.035, '#23211f', { cap: false });
  g.at(X - 0.35, O1 + 0.26, 0, g => g.box(1.6, 0.05, W, '#5a6456', { bottom: true, ao: 0 }));
  for (const s of [-1, 1]) {
    g.at(0.1, D - 1, (s * W) / 2, g => g.box(1.8, 1.1, 0.06, UVNITR, { ao: 0, j: 0.03 }));
    nos(g, [0.35, D, (s * W) / 2], [0.35, O1 + 0.2, (s * W) / 2], 0.07, 0.06, UVNITR, { cap: false });
  }
  if (kolos)
    // pancíř nad průzory je sešroubovaný
    for (let i = 0; i < 11; i++) for (const y of [O1 + 0.07, O0 - 0.08]) g.at(X - 0.05, y, -1.3 + i * 0.26, g => g.sph(0.016, '#6f7462', { seg: 5 }));
  // houkačka na řetízku a rukavice na pultu
  nos(g, [X - 0.12, O1 + 0.24, Z - 0.5], [X - 0.12, O1 - 0.02, Z - 0.5], 0.006, 0.006, KOV, { cap: false });
  g.at(X - 0.12, O1 - 0.05, Z - 0.5, g => g.sph(0.02, '#8a2f22', { seg: 8 }));
  // brzdič: mosazný ventil s klikou po pravé ruce
  g.at(X - 0.42, D - 0.1, Z + 0.46, g => {
    g.cyl(0.035, 0.045, 0.16, '#9a7a3a', { seg: 12, ao: 0 });
    g.at(0, 0.16, 0, g => g.cyl(0.05, 0.05, 0.02, '#b08a44', { seg: 14, ao: 0 }));
    nos(g, [0, 0.175, 0], [-0.13, 0.2, -0.03], 0.018, 0.022, '#6a4a26');
    palcak(g, [-0.13, 0.205, -0.03], [-0.62, -0.18, 0.12], 1);
  });
  // ——— před okny ———
  // kapota motoru s bočními mřížemi, lávka a zábradlí
  g.at(X + 0.1 + L / 2, 1.5, 0, g => g.box(L, KAP - 1.5, 1.7, BARVA, { j: 0.03 }));
  g.at(X + 0.1 + L / 2, KAP, 0, g => g.box(L, 0.07, 1.36, BARVA, { j: 0.03 }));
  for (let i = 0; i < (kolos ? 3 : 2); i++) {
    // větráky chladiče a výfuk na střeše kapoty
    const x = X + 1.7 + i * 1.35;
    g.at(x, KAP + 0.07, 0, g => {
      g.cyl(0.42, 0.45, 0.07, '#26302a', { seg: 20 });
      g.at(0, 0.07, 0, g => {
        for (let k = 0; k < 4; k++)
          nos(
            g,
            [Math.cos(k * 0.785) * 0.4, 0.01, Math.sin(k * 0.785) * 0.4],
            [-Math.cos(k * 0.785) * 0.4, 0.01, -Math.sin(k * 0.785) * 0.4],
            0.02,
            0.025,
            '#5c665c'
          );
      });
    });
  }
  g.at(X + 0.75, KAP + 0.05, -0.42, g => g.cyl(0.11, 0.13, 0.34, '#1d1c1b', { seg: 12 }));
  for (const s of [-1, 1]) {
    g.at(X + 0.1 + L / 2, 1.42, s * 1.12, g => g.box(L, 0.05, 0.55, '#33352f', { j: 0.05 }));
    nos(g, [X + 0.3, 2.3, s * 1.34], [X + L, 2.3, s * 1.34], 0.035, 0.035, '#c9b25a');
    for (let i = 0; i < 5; i++)
      nos(g, [X + 0.4 + (i * (L - 0.5)) / 4, 1.45, s * 1.34], [X + 0.4 + (i * (L - 0.5)) / 4, 2.3, s * 1.34], 0.03, 0.03, '#c9b25a');
    if (kolos) for (let i = 0; i < 4; i++) g.at(X + 0.9 + i * 1.5, 1.45, s * 1.38, g => g.box(1.46, 0.7, 0.05, '#5a614e', { j: 0.05 }));
  }
  // reflektor na konci kapoty
  g.at(X + L - 0.1, KAP + 0.07, 0, g => {
    g.box(0.34, 0.32, 0.44, '#2b2f2a', { j: 0.03 });
  });
  G.add(dil(g, { snih: SEZ.snih * 0.4, grunge: 0.35 }));
  // sklo se sněhem a se stěrači, pro každé okno zvlášť
  const mS: THREE.MeshBasicMaterial[] = [],
    ster: THREE.Group[] = [],
    okna = kolos
      ? [
          [-0.98, 0.52],
          [0.57, 1.36]
        ]
      : [
          [-0.75, 1.2],
          [0.7, 1.36]
        ];
  for (const [z, w] of okna) {
    const h = O1 - O0,
      R = Math.min(h * 0.95, 0.62),
      m = new THREE.MeshBasicMaterial({ map: sklo(w, h, [[0.02, 0]], R, SEZ.snih), transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      S = new THREE.Group(),
      pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m),
      q = new THREE.Group(),
      s = new GB(2);
    mS.push(m);
    pl.renderOrder = 60;
    S.position.set(X + 0.03, (O0 + O1) / 2, z);
    S.rotation.y = -Math.PI / 2;
    s.at(0, 0, -0.012, g => g.box(0.012, R * 0.82, 0.01, '#22211f', { ao: 0 }));
    s.at(0, R * 0.3, -0.004, g => g.box(0.009, R * 0.68, 0.014, '#0f0f10', { ao: 0 }));
    q.add(dil(s, { stin: false, grunge: 0 }));
    q.position.set(0.02, -h / 2, 0);
    S.add(pl, q);
    ster.push(q);
    G.add(S);
  }
  // kolo kontroléru: jako kormidlo, zuby po obvodu a levá ruka na něm
  const kolo = new THREE.Group(),
    gk = new GB(8),
    RK = 0.17;
  gk.tube(
    elipsa(28, a => [Math.cos(a) * RK, 0, Math.sin(a) * RK]),
    0.014,
    '#2b2624',
    { seg: 8, j: 0 }
  );
  for (let i = 0; i < 4; i++) nos(gk, [0, 0, 0], [Math.cos(i * 1.571) * RK, 0, Math.sin(i * 1.571) * RK], 0.022, 0.014, '#8d8a80', { cap: false });
  for (let i = 0; i < 8; i++)
    nos(
      gk,
      [Math.cos(i * 0.785) * RK, 0, Math.sin(i * 0.785) * RK],
      [Math.cos(i * 0.785) * (RK + 0.045), 0, Math.sin(i * 0.785) * (RK + 0.045)],
      0.018,
      0.018,
      '#2b2624'
    );
  gk.cyl(0.04, 0.05, 0.035, '#8d8a80', { seg: 14 });
  palcak(gk, [RK * 0.45, 0.02, RK * 0.88], [-0.5, 0.12, RK + 0.2], 1);
  kolo.add(dil(gk, { grunge: 0.1 }));
  const drz = new THREE.Group();
  drz.position.set(X - 0.3, D + 0.03, Z - 0.42);
  drz.rotation.z = 0.95;
  drz.add(kolo);
  G.add(drz);
  const ruc = BUD.map(([z, r]) => {
    const m = rucicka(r);
    m.position.set(X - 0.185, YB, ZB + z);
    m.rotation.order = 'YZX';
    m.rotation.y = -Math.PI / 2;
    G.add(m);
    return m;
  });
  const cx = X + L + 0.15;
  return {
    g: G,
    oko: [-0.08, Y, Z],
    dolu: 0.13,
    v: 16,
    cesta: 'kolej',
    tres: 1,
    svetla: [
      { p: [cx, KAP + 0.25, 0], l: [cx + 34, 0.2, 0.3], barva: 0xffe2b0, int: 85, uhel: 0.28, dal: 100, mlha: 0.13 },
      { p: [cx, 1.5, 0], l: [cx + 14, 0.1, 0.5], barva: 0xffd9a0, int: 24, uhel: 0.46, dal: 42, mlha: 0.04 }
    ],
    lampa: { p: [X - 0.5, D + 0.32, Z], color: 0xc8e0a0, int: 0.45, dist: 2 },
    tik(t, dt, v) {
      void dt;
      // dva velké motory třesou budkou, ručičky se chvějí s nimi
      const chv = Math.sin(t * 41) * 0.012;
      [0.8 + Math.sin(t * 0.8) * 0.06, 1.3, 2 - (v / 20) * 3.4, -0.5 + Math.sin(t * 0.5) * 0.12, 0.2 - Math.sin(t * 0.3) * 0.05].forEach(
        (a, i) => (ruc[i].rotation.z = a + chv)
      );
      kolo.rotation.y = Math.sin(t * 0.33) * 0.16;
      const st = 0.5 - 0.5 * Math.cos((t * TAU) / 2.2);
      ster.forEach((q, i) => (q.rotation.z = 1.25 - st * 2.5 + i * 0.06));
      for (const m of mS) m.color.setScalar(0.14 + 0.02 * Math.sin(t * 9));
    }
  };
}
/** Pěšky: jen krok, dech a světlo v ruce. */
function pesky(): Vuz {
  const G = new THREE.Group();
  return {
    g: G,
    oko: [0, 1.66, 0],
    dolu: 0.1,
    v: 1.7,
    cesta: 'silnice',
    tres: 0,
    svetla: [{ p: [0.35, 1.15, 0.32], l: [9, 0.0, -0.3], barva: 0xffdda8, int: 22, uhel: 0.42, dal: 30, mlha: 0.09 }],
    tik() {}
  };
}
/** Pohled hráče podle toho, čím jede; čím se z očí nedívá, na to vrátí null. */
export function vozidlo(id: string, druh?: Crew, up: string[] = []): Vuz | null {
  if (TYPY[id]) return auto(id, id !== 'motorova', up.includes('pancir'));
  if (id === 'kolo' || id === 'ural') return riditka(id);
  if (id === 'sane' || id === 'sobi') return sane(id === 'sobi');
  if (id === 'drezina') return drezina(druh);
  // kotel, kouř a topeniště má jen to, co topí uhlím
  if (naUhli(id)) return lokomotiva(id === 'obrneny');
  if (id === 'vlak' || id === 'kolos') return dieselka(id === 'kolos');
  if (id === 'pesky') return pesky();
  return null;
}

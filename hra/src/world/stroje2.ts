// Druhá sada strojů na dvůr: druhé a třetí patro výroby, pole, zdroje proudu a obrana. Sourozenci strojů ze stroje.ts:
// stejná stavebnice, stejné měřítko, jen barvy vrcholů a svit (záporný svit = lesk kovu, skla a vody).
// Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z, horní plocha pásu 0,34 m.
// Pozor: stroje.ts a tenhle soubor se importují navzájem. Co je ze stroje.ts, smí se volat jen uvnitř funkcí.
import * as THREE from 'three';
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import type { StrojDef } from './stroje';
import { bx, BB, tram, strana, budik, lampa, suse, pytel, bedynka, CIHLA } from './stroje';
import {
  V2,
  V3,
  C3,
  Cl,
  CF,
  PI,
  TAU,
  mx,
  dk,
  hx,
  sst,
  lp,
  nz,
  nz2,
  worn,
  q4,
  t3,
  patch,
  pn,
  pipe,
  crv,
  ext,
  tiles,
  ln,
  disc,
  blob,
  mound,
  chunk,
  txt,
  SOOT
} from './props-street';

export const STROJE2 = {
  vrt: { w: 2, d: 2, h: 4.45, cs: 'Vrt' },
  katr: { w: 2, d: 2, h: 2, cs: 'Katr' },
  slevarna: { w: 2, d: 2, h: 2.8, cs: 'Slévárna' },
  tkalcovna: { w: 2, d: 2, h: 2.1, cs: 'Tkalcovna' },
  betonarka: { w: 2, d: 2, h: 2.55, cs: 'Betonárka' },
  rafinerie: { w: 3, d: 2, h: 4.8, cs: 'Rafinerie' },
  kabelovna: { w: 2, d: 2, h: 1.86, cs: 'Kabelovna' },
  montaz: { w: 3, d: 2, h: 3, cs: 'Montážní hala' },
  pole: { w: 3, d: 3, h: 1.6, cs: 'Pole' },
  mlyn: { w: 2, d: 2, h: 3, cs: 'Mlýn' },
  konzervarna: { w: 2, d: 2, h: 1.95, cs: 'Konzervárna' },
  vetrnik: { w: 2, d: 2, h: 7.6, cs: 'Větrník' },
  agregat: { w: 2, d: 2, h: 1.85, cs: 'Agregát' },
  vodni: { w: 2, d: 2, h: 2.56, cs: 'Vodní kolo' },
  akumulator: { w: 1, d: 1, h: 1.58, cs: 'Akumulátor' },
  opravna: { w: 2, d: 2, h: 2.9, cs: 'Údržba' },
  zed: { w: 1, d: 1, h: 1.6, cs: 'Betonová zeď' },
  vez: { w: 2, d: 2, h: 7.42, cs: 'Strážní věž' },
  delo: { w: 1, d: 1, h: 1.25, cs: 'Vodní dělo' },
  sirena: { w: 1, d: 1, h: 4.38, cs: 'Siréna' }
} as const satisfies Record<string, StrojDef>;
type K = keyof typeof STROJE2;
/** Pohyblivé díly: osa, otáčky za sekundu; kyv = místo otáčení se kývá o tolik radiánů. */
export const CASTI2: Partial<Record<K, { x: number; y: number; z: number; ax: 'x' | 'y' | 'z'; sp: number; kyv?: number }>> = {
  vrt: { x: 0.67, y: 1.46, z: -0.05, ax: 'x', sp: 0.16, kyv: 0.33 },
  katr: { x: 0.2, y: 0.86, z: 0.12, ax: 'x', sp: 1.6 },
  slevarna: { x: 0.26, y: 1.02, z: 0.12, ax: 'x', sp: 0.09, kyv: 0.22 },
  tkalcovna: { x: -0.23, y: 1.6, z: 0.06, ax: 'x', sp: 0.7, kyv: 0.16 },
  betonarka: { x: -0.06, y: 1.42, z: -0.32, ax: 'x', sp: 0.22 },
  rafinerie: { x: -0.92, y: 0.92, z: 0.52, ax: 'y', sp: 0.9 },
  kabelovna: { x: -0.36, y: 0.68, z: 0.5, ax: 'z', sp: 0.13 },
  montaz: { x: 1.02, y: 1.89, z: 0.68, ax: 'z', sp: 0.22, kyv: 0.12 },
  mlyn: { x: -0.2, y: 0.88, z: 0.44, ax: 'y', sp: 0.35 },
  konzervarna: { x: 0.14, y: 0.74, z: 0.24, ax: 'y', sp: 0.16 },
  vetrnik: { x: 0, y: 6.24, z: 0.46, ax: 'z', sp: 0.35 },
  agregat: { x: -0.08, y: 0.75, z: 0.78, ax: 'z', sp: 2.2 },
  vodni: { x: -0.26, y: 1.2, z: 0, ax: 'x', sp: 0.12 },
  opravna: { x: 0.52, y: 1.8, z: 0.57, ax: 'x', sp: 0.25, kyv: 0.16 },
  delo: { x: 0, y: 0.71, z: 0, ax: 'y', sp: 0 },
  sirena: { x: 0, y: 3.86, z: 0, ax: 'y', sp: 0.3 }
};
export const KOUR2: Partial<Record<K, [number, number, number]>> = {
  slevarna: [-0.5, 2.85, -0.46],
  rafinerie: [-1.14, 4.9, -0.6],
  konzervarna: [-0.5, 1.8, -0.48],
  agregat: [-0.52, 1.9, -0.5]
};
/** Světla běžícího stroje zapečená do vrcholů: [x, y, z, dosah, síla]. */
type Svetlo = [number, number, number, number, number];
const SVETLA: Partial<Record<K, Svetlo[]>> = {
  vrt: [
    [0, 1.6, 0.18, 2.2, 1.4],
    [-0.3, 4.35, -0.32, 0.9, 0.7]
  ],
  katr: [[0.34, 1.7, -0.08, 2, 1.3]],
  slevarna: [
    [-0.02, 0.5, 0.75, 0.8, 0.25],
    [-0.5, 0.4, 0.2, 0.8, 0.4]
  ],
  tkalcovna: [[-0.74, 1.4, 0.46, 1.8, 0.9]],
  betonarka: [[0.64, 1.75, 0.32, 1.9, 1.3]],
  rafinerie: [
    [0.1, 1.45, 0.42, 1.5, 0.8],
    [-1.14, 4.4, -0.6, 1.6, 0.5],
    [-0.92, 0.4, 1, 0.8, 0.4]
  ],
  kabelovna: [
    [-0.06, 1.25, -0.2, 1.8, 1],
    [-0.6, 0.95, -0.1, 0.8, 0.5]
  ],
  montaz: [
    [-0.86, 1.6, 0.42, 1.6, 0.35],
    [0.14, 1.6, 0.42, 1.9, 0.35]
  ],
  pole: [[0, 0.85, -0.05, 1.1, 0.8]],
  mlyn: [
    [-0.76, 1.5, 0.3, 1.7, 1],
    [0.04, 1.4, 0.05, 0.9, 0.5]
  ],
  konzervarna: [
    [0.56, 1.7, -0.5, 1.9, 1.1],
    [-0.3, 0.3, 0.1, 0.9, 0.4]
  ],
  vetrnik: [
    [0, 6.45, -0.1, 0.9, 0.6],
    [-0.16, 0.55, 1, 0.8, 0.4]
  ],
  agregat: [[0.72, 0.85, 0.75, 0.9, 0.5]],
  vodni: [[0.8, 1.35, -0.22, 1.7, 0.65]],
  akumulator: [[-0.2, 1.33, 0.42, 0.9, 0.6]],
  opravna: [
    [-0.55, 1.75, 0.02, 1.7, 0.8],
    [0.2, 1.75, 0.02, 1.6, 0.8]
  ],
  vez: [
    [0.98, 5.1, 1.2, 1.3, 0.45],
    [0.4, 4.8, 0.72, 1.6, 0.3]
  ],
  delo: [[0.33, 0.5, 0.45, 0.6, 0.4]],
  sirena: [
    [0, 4.4, 0, 0.9, 0.7],
    [0, 1.2, 0.35, 0.6, 0.5]
  ]
};
type Draw = (g: GB, r: Rng, o: { on?: boolean }) => void;

// ═════════════ barvy ═════════════
// Svit: tmavá barva a silné e, aby žár zůstal barevný i ve světle hry.
const ZAR = dk('#ff7f22', 0.34),
  TAV = dk('#ffae42', 0.36),
  TEPLO = dk('#ffbf6a', 0.42),
  ZELENE = dk('#7ee060', 0.4),
  RUDE = dk('#ff4a28', 0.42),
  TMA = '#15110f',
  LITINA = '#45433e',
  MED = '#b8693a',
  MOSAZ = '#b08d42',
  PRKNO = '#8a6c48';
/** Lesk: matný kov, leštěný kov, sklo a voda. */
const KOV = -0.25,
  LESK = -0.5,
  SKLO = -0.9;

/** Dynamických světel je ve hře málo, a tak si stroj svit lamp nese ve vrcholech: teplý nádech a mírné „emi“ podle vzdálenosti a sklonu. */
const zapec = (g: GB, od: number, L: Svetlo[]) => {
  const S = L.map(([x, y, z, R, k]) => ({ p: new THREE.Vector3(x, y, z).applyMatrix4(g.M), R, k }));
  for (let i = od; i < g.emi.length; i++) {
    if (g.emi[i] > 0.6) {
      // žár: tmavší barva a o to silnější svit, aby ho blízká lampa hry nepřepálila do běla
      for (let j = 0; j < 3; j++) g.col[i * 3 + j] /= 6;
      g.emi[i] *= 6;
    }
    if (g.emi[i] > 0.02) continue;
    let s = 0;
    for (const { p, R, k } of S) {
      const a = p.x - g.pos[i * 3],
        b = p.y - g.pos[i * 3 + 1],
        c = p.z - g.pos[i * 3 + 2],
        d = Math.hypot(a, b, c) + 1e-3;
      if (d < R) s += k * (1 - d / R) ** 2 * Math.max(0, 0.2 + (0.8 * (a * g.nor[i * 3] + b * g.nor[i * 3 + 1] + c * g.nor[i * 3 + 2])) / d);
    }
    if (s < 0.02) continue;
    const q = Math.min(1, s * 1.4);
    g.emi[i] = Math.min(0.9, s);
    g.col[i * 3 + 1] *= 1 - 0.14 * q;
    g.col[i * 3 + 2] *= 1 - 0.42 * q;
  }
};

// ═════════════ tvary ═════════════
/** Podlaha z fošen podél Z dělená i napříč, aby na ní bylo vidět světlo lampy. */
const fosny = (g: GB, w: number, d: number, h: number, c: Cl, n: number, m = 4) => {
  const y = h - 0.002;
  for (const q of [0, 1, 2, 3])
    strana(g, q, (q % 2 ? w : d) / 2, g =>
      q4(g, [-(q % 2 ? d : w) / 2, 0, 0], [(q % 2 ? d : w) / 2, 0, 0], [(q % 2 ? d : w) / 2, h, 0], [-(q % 2 ? d : w) / 2, h, 0], dk(c, 0.62))
    );
  for (let i = 0; i < n; i++) {
    const a = lp(-w / 2, w / 2, i / n) + (i ? 0.012 : 0),
      b = lp(-w / 2, w / 2, (i + 1) / n) - (i < n - 1 ? 0.012 : 0),
      k = dk(c, g.r.f(0.82, 1.2));
    for (let j = 0; j < m; j++)
      q4(
        g,
        [a, y, lp(d / 2, -d / 2, j / m)],
        [b, y, lp(d / 2, -d / 2, j / m)],
        [b, y, lp(d / 2, -d / 2, (j + 1) / m)],
        [a, y, lp(d / 2, -d / 2, (j + 1) / m)],
        k
      );
    if (i)
      q4(
        g,
        [a - 0.026, y - 0.012, d / 2],
        [a + 0.002, y - 0.012, d / 2],
        [a + 0.002, y - 0.012, -d / 2],
        [a - 0.026, y - 0.012, -d / 2],
        dk(c, 0.35)
      );
  }
};
/** Betonová nebo hliněná deska dělená na n × n, okraje olámané. */
const deska = (g: GB, w: number, d: number, h: number, c: CF, n = 5) => {
  for (const q of [0, 1, 2, 3])
    strana(g, q, (q % 2 ? w : d) / 2, g =>
      q4(
        g,
        [-(q % 2 ? d : w) / 2, 0, 0],
        [(q % 2 ? d : w) / 2, 0, 0],
        [(q % 2 ? d : w) / 2, h, 0],
        [-(q % 2 ? d : w) / 2, h, 0],
        typeof c == 'function' ? c([0, 0, 0], 0, 0) : dk(c, 0.7)
      )
    );
  pn(g, [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], n, n, c);
};
const B3 = (a: number[]): V3[] => Array.from({ length: a.length / 3 }, (_, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]);
/** Trubka z řady čísel x,y,z,x,y,z… */
const tyc = (g: GB, a: number[], R: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number } = {}) =>
  pipe(g, B3(a), R, c, { seg: o.seg ?? 4, cap: o.cap, e: o.e });
/** Hladká trubka: řada čísel se proloží křivkou o n dílech. */
const hadice = (g: GB, a: number[], n: number, R: number | number[], c: CF, o: { seg?: number; cap?: boolean; e?: number } = {}) =>
  pipe(g, crv(B3(a), n), R, c, { seg: o.seg ?? 4, cap: o.cap, e: o.e });
/** Rotační těleso kolem svislé osy: profil [poloměr, výška] zdola nahoru, hrany profilu ostré, barva může být funkce bodu. */
const rot = (g: GB, P: V2[], c: CF, o: { seg?: number; e?: number; j?: number } = {}) => {
  for (let k = 0; k < P.length - 1; k++)
    patch(
      g,
      o.seg ?? 10,
      1,
      (u, v) => {
        const [R, y] = P[k + v],
          a = -u * TAU;
        return [Math.cos(a) * R, y, Math.sin(a) * R];
      },
      c,
      { wrap: true, e: o.e, j: o.j ?? 0.05 }
    );
};
/** Válec nebo kužel se středem ve [x,y,z] a osou ax; víko = 0 žádné, 1 jen vepředu (nahoře), 2 obě. */
const vl = (
  g: GB,
  x: number,
  y: number,
  z: number,
  ax: 'x' | 'y' | 'z',
  R: number,
  L: number,
  c: Cl,
  o: { seg?: number; cap?: Cl; e?: number; R1?: number; vik?: 0 | 1 | 2; j?: number } = {}
) => {
  const s = { seg: o.seg ?? 9, ao: 0, j: o.j ?? 0.07, e: o.e },
    R1 = o.R1 ?? R,
    h = L / 2,
    q = o.vik ?? 1;
  g.push().t(x, y, z);
  if (ax == 'x') g.rz(-PI / 2);
  if (ax == 'z') g.rx(PI / 2);
  const P: [number, number][] = [
    [R, -h],
    [R1, h]
  ];
  if (q > 0) P.push([0, h]);
  if (q > 1) P.unshift([0, -h]);
  if (o.cap === undefined) g.lathe(P, hx(c), s, false);
  else {
    g.lathe(P.slice(q > 1 ? 1 : 0, q > 1 ? 3 : 2), hx(c), s, false);
    if (q > 0) g.lathe(P.slice(-2), hx(o.cap), s, false);
    if (q > 1) g.lathe(P.slice(0, 2), hx(o.cap), s, false);
  }
  g.pop();
};
const UP = new THREE.Vector3(0, 1, 0),
  ONE = new THREE.Vector3(1, 1, 1);
/** Soustava s osou Y od a k b: f dostane délku. */
const podel = (g: GB, a: V3, b: V3, f: (L: number) => void) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = d.length();
  g.push();
  g.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), ONE));
  f(L);
  g.pop();
};
/** Kulatina z a do b: kůra na boku, na koncích světlé dřevo. */
const kmen = (g: GB, a: V3, b: V3, R: number, c: Cl, o: { seg?: number; konec?: Cl; dole?: boolean; R1?: number } = {}) =>
  podel(g, a, b, L => {
    const seg = o.seg ?? 6,
      R1 = o.R1 ?? R * 0.92;
    g.lathe(
      [
        [R, 0],
        [R1, L]
      ],
      hx(c),
      { seg, ao: 0, j: 0.16 },
      false
    );
    g.push()
      .t(0, L, 0)
      .rx(-PI / 2);
    disc(g, R1, dk(o.konec ?? '#b8945f', 0.8), { seg, mid: o.konec ?? '#b8945f' });
    g.pop();
    if (o.dole) {
      g.push().rx(PI / 2);
      disc(g, R, dk(o.konec ?? '#b8945f', 0.8), { seg, mid: o.konec ?? '#b8945f' });
      g.pop();
    }
  });
/** Dřevo s kresbou podél osy (0 = x, 1 = y, 2 = z). */
const fosna =
  (c: Cl, osa = 1, s = 0) =>
  (p: V3): C3 =>
    dk(c, 0.72 + 0.56 * nz(p[0] * (osa == 0 ? 1.6 : 15) + s, p[1] * (osa == 1 ? 1.6 : 15) + s, p[2] * (osa == 2 ? 1.6 : 15)));
/** Plechový skluz k pásu: z (z0,y0) dolů k +Z do (z1,y1), šířka w. */
const zlab = (g: GB, x: number, w: number, z0: number, y0: number, z1: number, y1: number, c: CF = '#7f7d75', lip = 0.07) => {
  const a = x - w / 2,
    b = x + w / 2;
  pn(g, [a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], 2, 2, c, { e: KOV });
  for (const [q, e] of [
    [a, -1],
    [b, 1]
  ]) {
    const A: V3 = [q, y1 - 0.03, z1],
      B: V3 = [q, y0 - 0.03, z0],
      D: V3 = [q, y0 + lip, z0],
      E: V3 = [q, y1 + lip, z1];
    e > 0 ? q4(g, A, B, D, E, '#8b887e') : q4(g, B, A, E, D, '#8b887e');
  }
  q4(g, [a, y1 - 0.05, z1], [b, y1 - 0.05, z1], [b, y1, z1], [a, y1, z1], '#a5a196');
};
/** Zdivo na stěně w×h čelem k +Z: cihly na vazbu, soot = začouzení, hole = kde není. */
const zdivo = (
  g: GB,
  w: number,
  h: number,
  nx: number,
  ny: number,
  o: { soot?: (x: number, y: number) => number; hole?: (x: number, y: number) => boolean; pal?: Cl[] } = {}
) => {
  const bw = w / nx,
    bh = h / ny;
  for (let k = 0; k < ny; k++) {
    let x = -w / 2,
      i = 0;
    const y = k * bh;
    while (x < w / 2 - 1e-4) {
      const x1 = Math.min(w / 2, x + (!i && k % 2 ? bw / 2 : bw)),
        m = (x + x1) / 2;
      i++;
      const c = dk(mx(g.r.pick(o.pal ?? CIHLA), SOOT, o.soot?.(m, y + bh / 2) ?? 0), g.r.f(0.84, 1.16)),
        b = dk(c, 0.7);
      if (!o.hole?.(m, y + bh / 2)) q4(g, [x, y, 0], [x1, y, 0], [x1, y + bh, 0], [x, y + bh, 0], b, b, c, c);
      x = x1;
    }
  }
};
/** Kruhová vyzdívka: spodní a horní poloměr, výška, cihel dokola, řad; hole(úhel, výška). */
const skruz = (
  g: GB,
  R0: number,
  R1: number,
  h: number,
  n: number,
  ny: number,
  o: { soot?: (a: number, y: number) => number; hole?: (a: number, y: number) => boolean; pal?: Cl[] } = {}
) => {
  const bh = h / ny,
    P = (a: number, y: number): V3 => {
      const R = lp(R0, R1, y / h);
      return [Math.cos(a) * R, y, Math.sin(a) * R];
    };
  for (let k = 0; k < ny; k++)
    for (let i = 0; i < n; i++) {
      const a0 = ((i + (k % 2) / 2) / n) * TAU,
        a1 = a0 + TAU / n,
        m = (a0 + a1) / 2,
        y = k * bh,
        c = dk(mx(g.r.pick(o.pal ?? CIHLA), SOOT, o.soot?.(m, y + bh / 2) ?? 0), g.r.f(0.84, 1.16)),
        b = dk(c, 0.7);
      if (!o.hole?.(m, y + bh / 2)) q4(g, P(a1, y), P(a0, y), P(a0, y + bh), P(a1, y + bh), b, b, c, c);
    }
};
/** Ruční kolo ventilu v rovině XY čelem k +Z. */
const kolecko = (g: GB, R: number, c: Cl, seg = 8, n = 2) => {
  g.push().rx(PI / 2);
  g.lathe(
    [
      [R * 0.8, 0.012],
      [R * 1.02, 0.018],
      [R, -0.018]
    ],
    hx(c),
    { seg, ao: 0, e: KOV },
    false
  );
  g.pop();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI + 0.4;
    ln(
      g,
      [-Math.cos(a) * R * 0.85, -Math.sin(a) * R * 0.85, 0.004],
      [Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85, 0.004],
      R * 0.24,
      [0, 0, 1],
      dk(c, 0.8)
    );
  }
  disc(g, R * 0.24, '#c4c0b3', { seg: 6 });
};
/** Kontrolka: kostička, která svítí, když stroj běží. */
const kontrolka = (g: GB, x: number, y: number, z: number, on: boolean | undefined, c: Cl = ZELENE, q = 0.05, tma: Cl = '#3c4a34') =>
  bx(g, x, y, z, q, q, q * 0.6, on ? c : tma, { e: on ? 1.7 : 0, ao: 0 });
/** Ozubené kolo čelem k +Z, střed v počátku. */
const zubate = (g: GB, R: number, n: number, d: number, c: Cl, o: { dira?: number; e?: number } = {}) => {
  const P: V2[] = [];
  for (let i = 0; i < n; i++)
    for (const [k, q] of [
      [0, 0.82],
      [0.2, 1],
      [0.5, 1],
      [0.7, 0.82]
    ]) {
      const a = ((i + k) / n) * TAU;
      P.push([Math.cos(a) * R * q, Math.sin(a) * R * q]);
    }
  ext(g, P, d, c, dk(c, 0.72), { back: false, e: o.e });
  g.push().t(0, 0, 0.004);
  disc(g, R * (o.dira ?? 0.3), '#1d1815', { seg: 7 });
  g.pop();
};
/** Hromada u země: kopec o poloměru R a výšce h. */
const kopec = (g: GB, x: number, z: number, R: number, h: number, c: CF, s: number, seg = 9, n = 3) =>
  g.at(x, 0, z, () => suse(g, () => mound(g, R, R, h, c, { seg, n, s, amp: 0.22, j: 0.06 })));

// ═════════════ suroviny ═════════════
/** Vrt: příhradová věž se soutyčím, vpravo kývavá pumpa, vpředu kalová jímka. */
const vrt: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    R = worn('#a84a34', 0.16, { s, dirt: 0.18 }),
    W = worn('#b9b3a2', 0.18, { s: s + 4, dirt: 0.2 }),
    Y = worn('#c79a34', 0.18, { s: s + 9, dirt: 0.2 }),
    cx = -0.3,
    cz = -0.32,
    y0 = 0.6,
    y1 = 4.02,
    hw = (y: number) => lp(0.62, 0.13, (y - y0) / (y1 - y0)),
    N = (i: number, y: number): V3 => {
      const a = (i * PI) / 2 + PI / 4,
        k = hw(y) * Math.SQRT2;
      return [cx + Math.cos(a) * k, y, cz + Math.sin(a) * k];
    };
  fosny(g, 1.94, 1.94, 0.06, '#7d6546', 5, 3);
  // podstavec: nohy, výztuhy, preventr a plošina z fošen
  for (const x of [-0.58, 0.58]) for (const z of [-0.58, 0.58]) bx(g, cx + x, 0.06, cz + z, 0.1, 0.46, 0.1, '#6d3a2b');
  tyc(g, [cx - 0.58, 0.1, cz + 0.6, cx, 0.5, cz + 0.6, cx + 0.58, 0.1, cz + 0.6], 0.022, '#7d4030');
  tyc(g, [cx + 0.6, 0.1, cz + 0.58, cx + 0.6, 0.5, cz, cx + 0.6, 0.1, cz - 0.58], 0.022, '#7d4030');
  g.at(cx, 0.06, cz, g =>
    rot(
      g,
      [
        [0.1, 0],
        [0.1, 0.12],
        [0.17, 0.13],
        [0.17, 0.3],
        [0.1, 0.31],
        [0.1, 0.46]
      ],
      '#8a2f22',
      { seg: 8, e: KOV }
    )
  );
  BB(g, cx, 0.52, cz, 1.36, 0.08, 1.36, worn('#5d5a52', 0.3, { s }), 0.012);
  suse(g, () =>
    tiles(
      g,
      1,
      7,
      (u, v) => [cx + (u - 0.5) * 1.3, 0.603, cz + (0.5 - v) * 1.3],
      (_, k) => dk('#a5835a', 0.72 + 0.5 * nz(k * 1.7, s))
    )
  );
  // věž: nohy, prstence a křížové výztuhy, nahoře střídavě červená a bílá
  const L = [y0, 1.42, 2.12, 2.72, 3.22, 3.64, y1];
  for (let k = 0; k < 6; k++) {
    const c = k > 2 && k % 2 ? W : R,
      a = L[k],
      b = L[k + 1];
    for (let i = 0; i < 4; i++) {
      pipe(g, [N(i, a), N(i, b)], 0.042 - k * 0.003, c, { seg: 4 });
      pipe(g, [N(i, b), N(i + 1, b)], 0.021, c, { seg: 3 });
      if (k || i < 1) pipe(g, [N(i, a), N(i + 1, b)], 0.015, c, { seg: 3 });
      if ((k && k < 2) || i < 1) pipe(g, [N(i + 1, a), N(i, b)], 0.015, c, { seg: 3 });
    }
  }
  // závětří vzadu ze tří plechů, každý odjinud
  {
    const F = ['#86a2ad', '#a59a84', '#8a5a40'].map((c, i) => worn(c, 0.3, { s: s + i * 5 }));
    patch(
      g,
      12,
      1,
      (u, v) => {
        const y = lp(y0, 1.6 + 0.12 * Math.sin(Math.floor(u * 2.99) * 2.4 + 1), v),
          A = N(2, y),
          B = N(3, y);
        return [lp(A[0], B[0], u), y, A[2] - (Math.round(u * 12) % 2 ? 0.025 : 0)];
      },
      (p, u) => F[Math.min(2, Math.floor(u * 3))](p),
      { flat: true }
    );
  }
  // otočný stůl, kelly, kladkostroj a lana
  suse(g, () => vl(g, cx, 0.65, cz, 'y', 0.24, 0.09, '#6b685f', { seg: 10, e: KOV }));
  vl(g, cx, 0.72, cz, 'y', 0.1, 0.1, '#c09a38', { seg: 6 });
  tyc(g, [cx, 0.7, cz, cx, 2.3, cz], 0.036, '#cbc6b8', { e: KOV });
  bx(g, cx, 2.28, cz, 0.14, 0.1, 0.12, '#45433e');
  for (let i = 0; i < 4; i++) bx(g, cx, 2.38 + i * 0.09, cz, 0.24, 0.09, 0.16, i % 2 ? '#1f1c19' : '#d0a53c', { ao: 0 });
  for (const q of [-0.07, 0.07]) tyc(g, [cx + q, 2.74, cz, cx + q, 4.0, cz], 0.009, '#1b1917', { seg: 3 });
  // soutyčí opřené v rohu o podlážku
  for (let i = 0; i < 5; i++) {
    const x = cx - 0.44 + (i % 3) * 0.085,
      z = cz - 0.42 + Math.floor(i / 3) * 0.09;
    tyc(g, [x, 0.6, z, x + 0.16, 2.9, z + 0.14], 0.026, i % 2 ? '#b9b3a5' : '#9c7654', { seg: 4, e: KOV });
  }
  // plošinka věžaře se zábradlím a žebřík k ní
  {
    const y = 2.72,
      x0 = cx + hw(y) - 0.04,
      x1 = x0 + 0.4;
    bx(g, (x0 + x1) / 2, y, cz, 0.4, 0.035, 0.62, '#7d6242');
    for (const q of [-0.3, 0.3]) tyc(g, [x1 - 0.02, y, cz + q, x1 - 0.02, y + 0.42, cz + q, x0 - 0.05, y + 0.42, cz + q], 0.013, Y, { seg: 3 });
    tyc(g, [x1 - 0.02, y + 0.42, cz - 0.3, x1 - 0.02, y + 0.42, cz + 0.3], 0.013, Y, { seg: 3 });
    for (const q of [-0.27, 0.27]) tyc(g, [x1 - 0.03, y, cz + q, x0 - 0.04, y - 0.34, cz + q], 0.013, R, { seg: 3 });
    const A: V3 = [cx + hw(0.6) + 0.02, 0.6, cz + 0.32],
      B: V3 = [x0 + 0.05, y, cz + 0.24];
    for (const q of [-0.08, 0.08]) tyc(g, [A[0], A[1], A[2] + q, B[0], B[1], B[2] + q], 0.012, '#c0b9a4', { seg: 3 });
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      ln(
        g,
        [lp(A[0], B[0], t), lp(A[1], B[1], t), lp(A[2], B[2], t) - 0.08],
        [lp(A[0], B[0], t), lp(A[1], B[1], t), lp(A[2], B[2], t) + 0.08],
        0.022,
        [1, 0.2, 0],
        '#c0b9a4'
      );
    }
  }
  // koruna s kladkami a maják
  BB(g, cx, y1 - 0.02, cz, 0.42, 0.06, 0.42, R, 0.01);
  for (const q of [-0.06, 0.06]) vl(g, cx + q, y1 + 0.17, cz, 'x', 0.13, 0.04, q > 0 ? '#c79a34' : '#8d8b83', { seg: 9, vik: 2 });
  tyc(g, [cx - 0.16, y1 + 0.04, cz, cx - 0.11, y1 + 0.2, cz, cx + 0.11, y1 + 0.2, cz, cx + 0.16, y1 + 0.04, cz], 0.018, '#6d3a2b', { seg: 3 });
  g.at(cx, y1 + 0.3, cz, g =>
    g.lathe(
      [
        [0.03, 0],
        [0.055, 0.04],
        [0.045, 0.1],
        [0, 0.13]
      ],
      hx(on ? RUDE : '#5a2a22'),
      { seg: 6, ao: 0, e: on ? 2 : 0 },
      false
    )
  );
  // kalová jímka: ocelová vana, vibrační síto, hadice ke kelly
  {
    const c = worn('#5c7078', 0.3, { s: s + 2, low: 0.2 }),
      x0 = -0.95,
      x1 = 0.24,
      z0 = 0.45,
      z1 = 0.95,
      h = 0.36;
    for (const z of [z0, z1]) BB(g, (x0 + x1) / 2, 0.02, z, x1 - x0, h - 0.02, 0.045, c, 0.008);
    for (const x of [x0 + 0.02, x1 - 0.02]) BB(g, x, 0.02, (z0 + z1) / 2, 0.045, h - 0.02, z1 - z0 - 0.04, c, 0.008);
    suse(g, () =>
      patch(
        g,
        7,
        3,
        (u, v) => [lp(x0 + 0.03, x1 - 0.03, u), 0.29 + 0.012 * nz(u * 9 + s, v * 5), lp(z1 - 0.02, z0 + 0.02, v)],
        (p, u, v) => mx('#5a4028', '#a07c52', nz2(u * 5 + s + 0.8 * Math.sin(v * 4), v * 3)),
        { e: -0.4 }
      )
    );
    zlab(g, -0.62, 0.34, 0.37, 0.64, 0.66, 0.42, '#77614a', 0.06);
    zlab(g, -0.5, 0.44, 0.9, 0.36, 0.995, 0.35, '#8b887e', 0.03);
    g.push().t(0.0, 0.3, 0.7).ry(0.5);
    BB(g, 0, 0.06, 0, 0.24, 0.16, 0.18, Y, 0.012);
    vl(g, 0, 0.27, 0, 'x', 0.08, 0.3, '#4d6a58', { seg: 7, vik: 2 });
    g.pop();
    hadice(g, [0.05, 0.58, 0.66, 0.24, 1.2, 0.44, 0.14, 2.1, 0.16, -0.06, 2.44, 0.0, -0.2, 2.26, -0.2, cx, 2.24, cz], 8, 0.021, '#2f2a25', {
      seg: 4
    });
  }
  // kývavá pumpa: saně, kozlík, převodovka s klikami, ústí vrtu s ventilem
  const X = 0.67;
  for (const q of [-0.13, 0.13]) bx(g, X + q, 0.06, -0.02, 0.06, 0.09, 1.86, '#5a4a30');
  for (const q of [-1, 1]) {
    tyc(g, [X + q * 0.17, 0.15, 0.24, X + q * 0.06, 1.42, -0.05], 0.034, Y, { cap: true });
    tyc(g, [X + q * 0.17, 0.15, -0.32, X + q * 0.06, 1.42, -0.05], 0.034, Y, { cap: true });
  }
  tyc(g, [X - 0.12, 0.72, 0.1, X + 0.12, 0.72, 0.1], 0.02, Y, { seg: 3 });
  bx(g, X, 1.38, -0.05, 0.18, 0.05, 0.14, '#6d5522');
  BB(g, X, 0.15, -0.66, 0.2, 0.42, 0.34, worn('#4f6652', 0.14, { s }), 0.02);
  for (const q of [-1, 1]) vl(g, X + q * 0.15, 0.4, -0.66, 'x', 0.19, 0.06, '#3f4a40', { seg: 9, vik: 2, cap: '#77736a' });
  vl(g, X + 0.02, 0.27, -0.36, 'x', 0.11, 0.24, '#51606b', { seg: 7, vik: 2 });
  g.at(X, 0.06, 0.8, g => {
    rot(
      g,
      [
        [0.15, 0],
        [0.15, 0.05],
        [0.07, 0.06],
        [0.07, 0.24],
        [0.12, 0.25],
        [0.12, 0.3],
        [0.05, 0.31],
        [0.045, 0.48],
        [0, 0.48]
      ],
      '#7d7a70',
      { seg: 7, e: KOV }
    );
    tyc(g, [0, 0.42, 0, 0, 1.42, 0], 0.012, '#d5d0c2', { seg: 3, e: LESK });
    tyc(g, [-0.2, 0.16, 0, 0.16, 0.16, 0], 0.035, '#7d7a70', { seg: 5, cap: true });
    g.push().t(0, 0.16, 0.09);
    kolecko(g, 0.085, '#b03a28', 7);
    g.pop();
  });
  tyc(g, [0.47, 0.22, 0.8, 0.32, 0.22, 0.8, 0.32, 0.4, 0.8, 0.26, 0.42, 0.8], 0.03, '#7d7a70', { seg: 4 });
  // světlo na plošině, visí na výložníku z věže
  ln(g, [cx + 0.26, 1.9, cz + 0.3], [cx + 0.3, 1.86, cz + 0.5], 0.028, [1, 0.6, 0], '#3b3a36');
  ln(g, [cx + 0.3, 1.86, cz + 0.5], [cx + 0.3, 1.7, cz + 0.5], 0.022, [1, 0, 1], '#3b3a36');
  lampa(g, cx + 0.3, 1.62, cz + 0.5, 0.13, '#4f6a58', on);
  tyc(g, [cx + 0.3, 1.7, cz + 0.5, cx + 0.42, 1.86, cz + 0.46], 0.01, '#2b2926', { seg: 3 });
};
/** Kozlík pumpy: vahadlo, koňská hlava k +Z, protizávaží. Osa x. */
const vrtDil = (g: GB) => {
  const Y = worn('#d0a238', 0.14, { s: 3, dirt: 0.15 });
  BB(g, 0, -0.02, -0.03, 0.1, 0.15, 1.44, Y, 0.014);
  for (const q of [-1, 1]) ln(g, [q * 0.052, 0.055, -0.7], [q * 0.052, 0.055, 0.62], 0.05, [q, 0, 0], '#8f6a1f');
  vl(g, 0, 0, 0, 'x', 0.075, 0.24, '#55514a', { seg: 7, vik: 2 });
  g.push()
    .t(0.075, 0.03, 0)
    .ry(PI / 2);
  const P: V2[] = [];
  for (let i = 0; i <= 6; i++) {
    const a = -0.56 + i * 0.187;
    P.push([-Math.cos(a) * 0.85, Math.sin(a) * 0.85]);
  }
  ext(g, [...P, [-0.64, 0.34], [-0.54, 0.1], [-0.54, -0.06], [-0.64, -0.36]], 0.15, p => mx('#b03a28', '#d0a238', sst(-0.74, -0.7, p[0])), '#c9c2b0');
  g.pop();
  for (let i = 0; i < 3; i++) BB(g, 0, -0.17, -0.5 - i * 0.115, 0.3, 0.32, 0.1, i % 2 ? '#8a3527' : '#6b685f', 0.012);
  for (const q of [-1, 1]) tyc(g, [q * 0.17, 0, -0.62, q * 0.17, -0.94, -0.6], 0.022, '#77736a', { cap: true });
};
/** Katr: kláda na vozíku projíždí litinovým rámem, vedle běží okružní kotouč, vlevo hráň prken, vpravo piliny. */
const katr: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    G = worn('#5f7a62', 0.14, { s }),
    D = '#c99a5c',
    lx = -0.1,
    ly = 0.68,
    R = 0.31;
  fosny(g, 1.94, 1.94, 0.06, '#806749', 6);
  // koleje a vozík
  for (const x of [-0.34, 0.14]) bx(g, x, 0.06, 0, 0.05, 0.07, 1.92, '#7d7a72', { e: KOV });
  for (const x of [-0.27, 0.07]) bx(g, x, 0.22, 0.0, 0.09, 0.1, 1.62, '#6d4a34');
  for (const z of [-0.6, 0.05, 0.68]) {
    bx(g, lx, 0.3, z, 0.62, 0.08, 0.12, '#7d5638');
    tyc(g, [lx - 0.27, 0.34, z, lx - 0.33, 0.7, z, lx - 0.24, 0.78, z], 0.02, '#3b3a36', { seg: 4 });
  }
  for (const x of [-0.34, 0.14]) for (const z of [-0.52, 0.56]) vl(g, x, 0.2, z, 'x', 0.09, 0.06, '#55524b', { seg: 7, vik: 2 });
  // kláda: kůra dokola, vpravo čerstvý řez, na čele letokruhy
  {
    const th = Math.acos(0.25 / R),
      Z0 = -0.93,
      Z1 = 0.86,
      n = 11,
      P = (a: number, z: number, k = 1): V3 => [lx + Math.cos(a) * R * k, ly + Math.sin(a) * R * k, z],
      am = (u: number) => lp(th, TAU - th, u);
    patch(
      g,
      n,
      5,
      (u, v) => P(am(u), lp(Z1, Z0, v), 1 + 0.05 * (nz(u * 9 + s, v * 4) - 0.5) - 0.05 * v),
      (p, u) => dk('#7a5d40', 0.62 + 0.8 * nz(u * 26 + s, p[2] * 2.2)),
      { flat: true, flip: true, j: 0.07 }
    );
    const y = Math.sin(th) * R,
      x = lx + 0.25;
    pn(g, [x, ly - y, Z1], [x, ly - y, Z0], [x, ly + y, Z0], [x, ly + y, Z1], 5, 3, (_, u, v) => dk('#e0b878', 0.8 + 0.34 * nz(u * 2.4 + s, v * 13)));
    for (const [z, f] of [
      [Z1, 1],
      [Z0, -1]
    ])
      for (let i = 0; i <= n; i++) {
        const a = i < n ? am(i / n) : -th,
          b = i < n ? am((i + 1) / n) : th,
          A = P(a, z),
          B = P(b, z),
          M: V3 = [lx, ly, z],
          a2 = P(a, z, 0.86),
          b2 = P(b, z, 0.86);
        if (i == n) f > 0 ? t3(g, M, A, B, '#b9844a', D, D) : t3(g, M, B, A, '#b9844a', D, D);
        else if (f > 0) {
          t3(g, M, a2, b2, '#b07a42', '#dcb173', '#dcb173');
          q4(g, a2, A, B, b2, '#5a4431');
        } else t3(g, M, B, A, '#b9844a', D, D);
      }
    // letokruhy
    for (const k of [0.32, 0.58])
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU,
          b = ((i + 1) / 7) * TAU;
        ln(g, P(a, Z1 + 0.003, k), P(b, Z1 + 0.003, k), 0.018, [0, 0, 1], '#a8733c');
      }
  }
  // litinový rám s pilovými listy, na něm setrvačník a štít
  const fz = -0.5;
  for (const x of [-0.56, 0.36]) {
    BB(g, x, 0.06, fz, 0.13, 1.62, 0.2, G, 0.02);
    bx(g, x, 0.06, fz, 0.2, 0.12, 0.32, '#45564a');
  }
  BB(g, lx, 1.62, fz, 1.14, 0.17, 0.24, G, 0.025);
  for (const y of [0.32, 1.46]) bx(g, lx, y, fz, 0.76, 0.06, 0.07, '#8d8b83', { e: KOV });
  for (let i = 0; i < 6; i++)
    ln(g, [lx - 0.3 + i * 0.12, 0.36, fz], [lx - 0.3 + i * 0.12, 1.48, fz], 0.05, [0, 0, 1], i % 2 ? '#c4c0b3' : '#a5a196', KOV);
  g.at(lx, 1.645, fz + 0.124, g => {
    q4(g, [-0.3, -0.005, 0], [0.3, -0.005, 0], [0.3, 0.13, 0], [-0.3, 0.13, 0], '#8a3527');
    g.t(0, 0.02, 0.004);
    txt(g, 'КАТР', 0.09, '#e0d6b6', { t: 0.018 });
  });
  vl(g, lx, 1.86, fz, 'x', 0.05, 0.7, '#8d8b83', { seg: 6, vik: 2 });
  for (const q of [-0.2, 0.2]) bx(g, lx + q, 1.79, fz, 0.08, 0.09, 0.14, '#45564a');
  g.push()
    .t(lx - 0.38, 1.86, fz)
    .ry(-PI / 2);
  disc(g, 0.17, '#3f4a40', { seg: 10, mid: '#8d8b83' });
  g.pop();
  // hřídel kotouče, ložisko, motor s řemenem pod kapotou z osobáku
  const bz = 0.12,
    by = 0.86;
  vl(g, 0.42, by, bz, 'x', 0.035, 0.5, '#b3afa2', { seg: 6, vik: 1, e: KOV });
  BB(g, 0.47, 0.06, bz, 0.15, 0.7, 0.24, G, 0.02);
  bx(g, 0.47, 0.74, bz, 0.17, 0.2, 0.17, '#3f4a40');
  vl(g, 0.64, by, bz, 'x', 0.11, 0.08, '#6b685f', { seg: 8, vik: 2, cap: '#8d8b83' });
  vl(g, 0.7, 0.3, -0.5, 'x', 0.18, 0.36, '#51606b', { seg: 8, vik: 2, cap: '#3b464e' });
  bx(g, 0.7, 0.06, -0.5, 0.34, 0.08, 0.3, LITINA);
  {
    const a = [by, bz],
      b = [0.3, -0.5],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    for (const q of [1, -1])
      ln(
        g,
        [0.64, a[0] + n[0] * 0.115 * q, a[1] + n[1] * 0.115 * q],
        [0.64, b[0] + n[0] * 0.1 * q, b[1] + n[1] * 0.1 * q],
        0.07,
        [0, n[0] * q, n[1] * q],
        '#2c241d'
      );
  }
  {
    const c = worn('#6f98a8', 0.24, { s: s + 5 });
    g.push().t(0.7, 0.62, -0.56).rx(0.16);
    patch(g, 4, 3, (u, v) => [(u - 0.5) * 0.5, 0.05 * (1 - (2 * u - 1) ** 4) + (Math.abs(u - 0.5) < 0.2 ? 0.02 : 0), (0.5 - v) * 0.62], c, {
      flat: true,
      e: -0.12
    });
    q4(g, [-0.25, -0.04, 0.31], [0.25, -0.04, 0.31], [0.25, 0.02, 0.31], [-0.25, 0.02, 0.31], '#5a7f8e');
    q4(g, [0.25, -0.04, 0.31], [0.25, -0.04, -0.31], [0.25, 0.0, -0.31], [0.25, 0.0, 0.31], '#4d6e7b');
    g.pop();
    for (const x of [0.5, 0.92]) tyc(g, [x, 0.06, -0.8, x, 0.68, -0.8], 0.018, '#4a4640', { seg: 3 });
  }
  // hráň prken na prokladech
  for (let k = 0; k < 5; k++) {
    const y = 0.12 + k * 0.1;
    for (const z of [-0.55, 0.5]) bx(g, -0.76, y - 0.045, z, 0.4, 0.045, 0.05, '#7d6242');
    for (let i = 0; i < 3; i++) {
      const L = r.f(1.5, 1.74);
      bx(g, -0.9 + i * 0.137, y, r.f(-0.04, 0.04), 0.125, 0.052, L, dk(r.pick(['#d9ae72', '#cfa066', '#e2bd84']), r.f(0.88, 1.08)));
    }
  }
  // piliny a krajiny
  kopec(g, 0.62, 0.55, 0.36, 0.3, p => dk('#dba95a', 0.72 + 0.6 * nz(p[0] * 8 + s, p[1] * 9, p[2] * 8)), s, 10, 3);
  kopec(g, 0.22, 0.42, 0.2, 0.09, '#d0a055', s + 3, 7, 2);
  for (let i = 0; i < 3; i++) {
    g.push()
      .t(0.88, 0.1 + i * 0.05, -0.05 + i * 0.02)
      .ry(r.f(-0.05, 0.05));
    patch(g, 3, 1, (u, v) => [Math.cos(u * PI) * 0.09, Math.sin(u * PI) * 0.06, (0.5 - v) * 0.8], dk('#7d5f42', r.f(0.85, 1.2)), { flip: true });
    g.pop();
  }
  // válečky k pásu
  for (const z of [0.86, 0.95]) vl(g, 0.5, 0.295, z, 'x', 0.045, 0.5, '#8d8b83', { seg: 6, vik: 2, e: KOV });
  for (const x of [0.23, 0.77]) bx(g, x, 0.06, 0.905, 0.05, 0.28, 0.16, '#c79a34');
  // lampa na rámu
  tyc(g, [0.36, 1.7, fz + 0.1, 0.4, 1.9, fz + 0.2, 0.35, 1.87, fz + 0.38, 0.34, 1.8, fz + 0.42], 0.013, '#3b3a36', { seg: 3 });
  lampa(g, 0.34, 1.72, fz + 0.42, 0.13, '#8a3527', on);
};
/** Kotouč s hrubými zuby, osa x. */
const katrDil = (g: GB) => {
  const n = 18,
    R = 0.5,
    Q = 0.86,
    P = (a: number, k: number, z: number): V3 => [Math.cos(a) * R * k, Math.sin(a) * R * k, z],
    // odlesk: dva světlé klíny proti sobě, aby bylo vidět, že se točí
    b = (a: number) => dk('#aaa79c', 0.86 + 0.5 * sst(0.55, 1, Math.abs(Math.cos(a - 0.4))));
  g.push().ry(PI / 2);
  for (const q of [1, -1]) {
    g.push();
    if (q < 0) g.ry(PI);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        c = ((i + 1) / n) * TAU,
        A = P(a, Q, 0.006),
        B = P(c, Q, 0.006);
      t3(g, [0, 0, 0.012], A, B, '#8f8c82', b(a), b(c), LESK, 0.02);
      const T = P(q > 0 ? a + 0.05 : c - 0.05, 1, 0);
      t3(g, A, T, B, '#e6e2d6', '#f2eee2', '#a39f93', LESK, 0.02);
    }
    disc(g.t(0, 0, 0.016), 0.17, '#b03a28', { seg: 10, mid: '#d0644a' });
    disc(g.t(0, 0, 0.004), 0.07, '#3b3a36', { seg: 6 });
    g.pop();
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.3;
    ln(
      g,
      [Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0.016],
      [Math.cos(a + 0.24) * 0.34, Math.sin(a + 0.24) * 0.34, 0.014],
      0.028,
      [0, 0, 1],
      '#4d4a44'
    );
  }
  g.pop();
};
/** Slévárna: cihlová pícka s komínem, jeřábek s naklánějící se pánví, vpředu formy v písku. */
const slevarna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    IR = worn('#88826f', 0.3, { s }),
    fx = -0.5,
    fz = -0.46,
    X = 0.26,
    Z = 0.12,
    Y = 1.02;
  deska(g, 1.94, 1.94, 0.06, p => dk('#6a5c4c', 0.8 + 0.4 * nz(p[0] * 3 + s, p[2] * 3)), 5);
  // pícka: skruž, obruče, kuželový nástavec a komín
  g.at(fx, 0.06, fz, g => {
    skruz(g, 0.46, 0.4, 1.32, 13, 9, {
      pal: ['#b0603f', '#a35538', '#bd7050', '#96503a'],
      soot: (a, y) => 0.4 * sst(0.9, 1.3, y) + 0.45 * sst(0.6, 0.1, Math.abs(Math.sin((a - PI / 2) / 2)) * 2) * sst(0.75, 0.4, y),
      hole: (a, y) => Math.abs(a - PI / 2) < 0.42 && y > 0.12 && y < 0.55
    });
    for (const [y, R] of [
      [0.62, 0.446],
      [1.18, 0.418]
    ])
      rot(
        g,
        [
          [R, y],
          [R + 0.02, y + 0.01],
          [R + 0.018, y + 0.07],
          [R - 0.01, y + 0.08]
        ],
        IR,
        { seg: 13, e: KOV * 0.6 }
      );
    rot(
      g,
      [
        [0.43, 1.3],
        [0.44, 1.38],
        [0.2, 1.74],
        [0.13, 1.8],
        [0.13, 2.62],
        [0.17, 2.64],
        [0.17, 2.74],
        [0.12, 2.74],
        [0.1, 2.6]
      ],
      p => mx(IR(p), SOOT, 0.08 + 0.62 * sst(2.1, 2.65, p[1])),
      { seg: 9 }
    );
    // topný otvor k +Z
    g.push().t(0, 0.1, 0.43);
    q4(
      g,
      [-0.19, 0, -0.08],
      [0.19, 0, -0.08],
      [0.19, 0.46, -0.1],
      [-0.19, 0.46, -0.1],
      on ? TAV : TMA,
      on ? TAV : TMA,
      on ? ZAR : TMA,
      on ? ZAR : TMA,
      on ? 2.2 : 0
    );
    for (const q of [-0.21, 0.21]) bx(g, q, 0, 0, 0.07, 0.5, 0.09, LITINA);
    bx(g, 0, 0.47, 0, 0.5, 0.08, 0.1, LITINA);
    bx(g, 0, -0.02, 0.03, 0.46, 0.06, 0.12, LITINA);
    for (const q of [-0.07, 0.07]) bx(g, q, 0.03, -0.02, 0.025, 0.44, 0.03, '#1d1b19');
    g.pop();
    // odpich: výtoková dírka a žlábek k pánvi
    g.push().ry(0.72);
    bx(g, 0, 0.96, 0.42, 0.24, 0.2, 0.1, LITINA);
    q4(
      g,
      [-0.07, 0.98, 0.474],
      [0.07, 0.98, 0.474],
      [0.07, 1.1, 0.474],
      [-0.07, 1.1, 0.474],
      on ? TAV : TMA,
      on ? TAV : TMA,
      on ? ZAR : TMA,
      on ? ZAR : TMA,
      on ? 2.4 : 0
    );
    pn(g, [-0.07, 0.93, 0.62], [0.07, 0.93, 0.62], [0.07, 0.98, 0.46], [-0.07, 0.98, 0.46], 1, 1, on ? TAV : '#55504a', { e: on ? 1.9 : 0 });
    for (const q of [-0.085, 0.085]) bx(g, q, 0.9, 0.54, 0.03, 0.11, 0.18, LITINA);
    g.pop();
  });
  // jeřábek: sloup, rameno, táhlo, kladka, řetěz a třmen pánve
  {
    const px = 0.76,
      pz = -0.74,
      C = worn('#c79a34', 0.22, { s: s + 6 }),
      dx = X - px,
      dz = Z - pz,
      q = Math.hypot(dx, dz),
      ex = X + (dx / q) * 0.14,
      ez = Z + (dz / q) * 0.14;
    BB(g, px, 0.06, pz, 0.34, 0.08, 0.34, LITINA);
    vl(g, px, 1.28, pz, 'y', 0.065, 2.3, '#c79a34', { seg: 7 });
    for (let i = 0; i < 3; i++) vl(g, px, 0.34 + i * 0.3, pz, 'y', 0.069, 0.15, '#26231f', { seg: 7, vik: 0 });
    tram(g, [px - dx * 0.08, 2.12, pz - dz * 0.08], [ex, 2.12, ez], 0.06, C);
    tram(g, [px, 1.62, pz], [px + dx * 0.42, 2.09, pz + dz * 0.42], 0.03, C);
    tyc(g, [px, 2.4, pz, ex, 2.17, ez], 0.014, '#1b1917', { seg: 3 });
    g.push().t(X, 1.98, Z).ry(Math.atan2(dx, dz));
    vl(g, 0, 0, 0, 'x', 0.1, 0.09, '#8a3527', { seg: 8, vik: 2, cap: '#c4c0b3' });
    bx(g, 0, -0.02, 0, 0.16, 0.13, 0.08, LITINA);
    g.pop();
    tyc(g, [X, 1.92, Z, X, 1.62, Z], 0.018, '#8d8b83', { seg: 3 });
    tyc(
      g,
      [X - 0.34, Y - 0.05, Z, X - 0.34, 1.36, Z, X - 0.12, 1.6, Z, X + 0.12, 1.6, Z, X + 0.34, 1.36, Z, X + 0.34, Y - 0.05, Z],
      0.028,
      '#77736a',
      { seg: 4 }
    );
  }
  // hladina kovu zůstává vodorovná, i když se pánev nakloní
  g.push()
    .t(X, Y + 0.09, Z + 0.02)
    .rx(-PI / 2);
  suse(g, () => disc(g, 0.225, on ? ZAR : '#3a3129', { seg: 10, e: on ? 1.7 : 0, mid: on ? TAV : '#5a4a3c' }));
  g.pop();
  // formy v písku: rámy, písek a otisky
  const f = (x: number, w: number, z: number, d: number) => {
    for (const q of [-1, 1]) {
      bx(g, x, 0.06, z + (q * d) / 2, w, 0.25, 0.04, '#a5764a');
      bx(g, x + (q * w) / 2, 0.06, z, 0.04, 0.25, d + 0.04, '#8f6540');
      bx(g, x + q * (w / 2 - 0.05), 0.12, z + d / 2 + 0.022, 0.07, 0.1, 0.02, '#b3afa2');
    }
    suse(g, () =>
      pn(g, [x - w / 2, 0.285, z + d / 2], [x + w / 2, 0.285, z + d / 2], [x + w / 2, 0.285, z - d / 2], [x - w / 2, 0.285, z - d / 2], 3, 3, p =>
        dk('#5c4a3a', 0.7 + 0.6 * nz(p[0] * 9 + s, p[2] * 9))
      )
    );
  };
  const kov: Cl = on ? ZAR : '#a5a196',
    ko2: Cl = on ? TAV : '#c0bcae',
    ke = on ? 1.5 : KOV,
    zf = 0.7;
  f(-0.64, 0.54, zf, 0.46);
  f(-0.02, 0.6, zf, 0.46);
  f(0.62, 0.56, zf, 0.46);
  suse(g, () => {
    // kolejnice
    for (const [z, w] of [
      [-0.11, 0.05],
      [0.0, 0.03],
      [0.11, 0.07]
    ])
      ln(g, [-0.86, 0.292, zf + z], [-0.42, 0.292, zf + z], w, [0, 1, 0], z ? kov : ko2, ke);
    for (let i = 0; i < 4; i++) ln(g, [-0.84 + i * 0.133, 0.291, zf - 0.13], [-0.84 + i * 0.133, 0.291, zf + 0.13], 0.03, [0, 1, 0], kov, ke);
    // ozubené kolo
    g.push()
      .t(-0.02, 0.292, zf)
      .rx(-PI / 2);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        b = a + TAU / 10,
        c = Math.cos,
        d = Math.sin;
      q4(
        g,
        [c(a) * 0.08, d(a) * 0.08, 0],
        [c(a) * 0.17, d(a) * 0.17, 0],
        [c(b) * 0.17, d(b) * 0.17, 0],
        [c(b) * 0.08, d(b) * 0.08, 0],
        ko2,
        kov,
        kov,
        ko2,
        ke
      );
      t3(
        g,
        [c(a + 0.1) * 0.165, d(a + 0.1) * 0.165, 0],
        [c(a + 0.3) * 0.225, d(a + 0.3) * 0.225, 0],
        [c(b - 0.1) * 0.165, d(b - 0.1) * 0.165, 0],
        kov,
        kov,
        kov,
        ke
      );
    }
    g.pop();
    // trubky
    for (let i = 0; i < 3; i++) {
      ln(g, [0.42, 0.292, zf - 0.13 + i * 0.13], [0.82, 0.292, zf - 0.13 + i * 0.13], 0.075, [0, 1, 0], kov, ke);
      ln(g, [0.42, 0.295, zf - 0.13 + i * 0.13], [0.82, 0.295, zf - 0.13 + i * 0.13], 0.03, [0, 1, 0], ko2, ke);
    }
    ln(g, [0.42, 0.293, zf - 0.16], [0.42, 0.293, zf + 0.16], 0.05, [0, 1, 0], kov, ke);
  });
  // hotové odlitky: trubky a ozubené kolo opřené o sloup
  for (let i = 0; i < 5; i++)
    vl(g, 0.72 + (i > 2 ? 0.055 : 0) + (i % 3) * 0.11 - 0.05, 0.115 + (i > 2 ? 0.095 : 0), 0.0, 'z', 0.052, 0.62, i % 2 ? '#7d7a72' : '#8f8b82', {
      seg: 6,
      cap: '#1b1816',
      e: KOV
    });
  g.push().t(0.5, 0.33, -0.66).ry(0.5).rx(-0.25);
  zubate(g, 0.27, 9, 0.08, '#99958a', { e: KOV });
  g.pop();
  // hromada písku s lopatou, kelímky
  kopec(g, 0.12, -0.72, 0.24, 0.24, p => dk('#6a5844', 0.7 + 0.6 * nz(p[0] * 9, p[2] * 9, s)), s, 8, 3);
  g.push().t(0.1, 0.12, -0.68).rz(0.28).rx(-0.15);
  tyc(g, [0, 0, 0, 0, 0.82, 0], 0.018, PRKNO, { cap: true });
  g.pop();
  for (const [x, z] of [
    [-0.92, 0.28],
    [-0.9, 0.06]
  ])
    g.at(x, 0.06, z, g =>
      rot(
        g,
        [
          [0.05, 0],
          [0.085, 0.16],
          [0.07, 0.16],
          [0, 0.06]
        ],
        '#8a7a66',
        { seg: 7 }
      )
    );
  // proud kovu do formy
  if (on)
    tyc(g, [X, Y + 0.18, Z + 0.25, X, Y + 0.07, Z + 0.36, X - 0.02, 0.86, Z + 0.43, X - 0.05, 0.3, Z + 0.46], [0.03, 0.036, 0.028, 0.03], TAV, {
      seg: 5,
      e: 2.4
    });
};
/** Pánev ve čepech, osa x: v klidu trochu nakloněná k formám. */
const slevarnaDil = (g: GB) => {
  g.push().rx(0.2);
  const P = worn('#8d8474', 0.3, { s: 6, rust: '#8a4a2a' });
  rot(
    g,
    [
      [0, -0.3],
      [0.2, -0.28],
      [0.25, 0.02],
      [0.275, 0.17],
      [0.3, 0.18],
      [0.3, 0.23],
      [0.255, 0.23],
      [0.235, 0.02]
    ],
    p => mx(P(p), '#2a211b', p[1] > 0.2 || (p[1] < 0.05 && Math.hypot(p[0], p[2]) < 0.236 && p[1] > 0) ? 0.55 : 0),
    { seg: 11, e: KOV * 0.6 }
  );
  rot(
    g,
    [
      [0.252, -0.03],
      [0.272, -0.02],
      [0.276, 0.04],
      [0.262, 0.05]
    ],
    '#45433e',
    { seg: 11 }
  );
  // hubička, struska, čepy a kolo na naklápění
  for (const q of [1, -1]) {
    const a: V3 = [q * 0.09, 0.235, 0.27],
      b: V3 = [0, 0.215, 0.37],
      c: V3 = [q * 0.05, 0.08, 0.26];
    q > 0 ? t3(g, a, b, c, '#7a5a40', '#a5683a', '#57524a') : t3(g, b, a, c, '#7a5a40', '#a5683a', '#57524a');
  }
  vl(g, 0, 0, 0, 'x', 0.035, 0.76, '#8d8b83', { seg: 6, vik: 2 });
  g.push()
    .t(0.4, 0, 0)
    .ry(PI / 2);
  kolecko(g, 0.15, '#b03a28', 9);
  g.pop();
  g.pop();
};
/** Tkalcovna: stav s osnovou a rozdělanou látkou, nad ním pruhovaná plachta, vpravo cívky barevných nití. */
const tkalcovna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    D = fosna('#9a7850', 1, s),
    Dz = fosna('#a5835a', 2, s),
    Dx = fosna('#a5835a', 0, s),
    x0 = -0.88,
    x1 = 0.42,
    mx0 = (x0 + x1) / 2,
    W = 1.08;
  fosny(g, 1.94, 1.94, 0.06, '#85694a', 7);
  // bočnice stavu
  for (const x of [x0, x1]) {
    for (const [z, h] of [
      [-0.78, 1.0],
      [0.0, 1.6],
      [0.72, 0.8]
    ])
      BB(g, x, 0.06, z, 0.09, h, 0.1, D, 0.012);
    BB(g, x, 0.74, -0.03, 0.08, 0.09, 1.6, Dz, 0.012);
    BB(g, x, 0.2, -0.03, 0.07, 0.08, 1.56, Dz, 0.012);
    tyc(g, [x, 0.84, -0.66, x, 1.5, -0.04], 0.03, D);
  }
  BB(g, mx0, 1.58, 0.0, x1 - x0 + 0.2, 0.09, 0.13, Dx, 0.014);
  BB(g, mx0, 1.5, -0.32, x1 - x0 + 0.02, 0.06, 0.06, Dx, 0.01);
  for (const x of [x0, x1]) tyc(g, [x, 1.53, -0.32, x, 1.6, 0], 0.03, D);
  // osnovní a zbožový vál
  vl(g, mx0, 0.93, -0.78, 'x', 0.13, W, '#ddd0ae', { seg: 10 });
  for (const q of [-1, 1]) vl(g, mx0 + (q * W) / 2, 0.93, -0.78, 'x', 0.2, 0.035, '#8a6b48', { seg: 11, vik: 2, cap: '#a5835a' });
  vl(g, mx0, 0.8, 0.72, 'x', 0.055, x1 - x0, '#a5835a', { seg: 7 });
  // osnova: dva listy nití, uprostřed se rozevírají
  const n = 18,
    nit = (k: number) => ['#efe6cc', '#e2d5b2', '#efe6cc', '#d6c69c'][k % 4];
  for (let i = 0; i < n; i++) {
    const x = mx0 + ((i + 0.5) / n - 0.5) * (W - 0.06),
      up = i % 2 ? 0.075 : -0.075,
      w = 0.036;
    ln(g, [x, 1.05, -0.74], [x, 0.93 + up, -0.26], w, [0, 1, 0.1], nit(i));
    ln(g, [x, 0.93 + up, -0.26], [x, 0.88, 0.2], w, [0, 1, 0.1], nit(i + 1));
  }
  // listy s nitěnkami
  for (const [z, y] of [
    [-0.24, 0.05],
    [-0.31, -0.05]
  ]) {
    for (const k of [0.62, 1.2]) bx(g, mx0, k + y, z, W + 0.02, 0.045, 0.03, k > 1 ? '#7d5a3a' : '#6d4e34');
    for (let i = 0; i < 9; i++) ln(g, [mx0 - 0.48 + i * 0.12, 0.66 + y, z], [mx0 - 0.48 + i * 0.12, 1.2 + y, z], 0.014, [0, 0, 1], '#d8d0b8');
    for (const q of [-0.36, 0.36]) tyc(g, [mx0 + q, 1.24 + y, z, mx0 + q, 1.56, -0.16], 0.008, '#3a3026', { seg: 3 });
  }
  // látka se vzorem: na stavu, přes prsník dolů a do koše
  const P = ['#a3302a', '#e6d9b4', '#2f4a63', '#d09a3a'],
    vzor = (i: number, k: number) => {
      const a = Math.abs((i % 6) - 2.5) - 0.5,
        b = Math.abs((k % 6) - 2.5) - 0.5;
      return k % 6 == 5 ? P[3] : a + b < 1.5 ? P[1] : a + b < 2.5 ? P[2] : P[0];
    },
    NX = 12;
  suse(g, () => {
    tiles(
      g,
      NX,
      5,
      (u, v) => [mx0 + (u - 0.5) * (W - 0.05), lp(0.865, 0.885, v), lp(0.74, 0.2, v)],
      (i, k) => vzor(i, 11 - k),
      { merge: true, j: 0.05 }
    );
    tiles(
      g,
      NX,
      5,
      (u, v) => [mx0 + (u - 0.5) * (W - 0.05), lp(0.36, 0.865, v), lp(0.84, 0.785, v) - 0.03 * Math.sin(v * PI)],
      (i, k) => vzor(i, 16 - k),
      { merge: true, j: 0.05 }
    );
  });
  // koš se složenou látkou ve výšce pásu
  g.at(mx0, 0.06, 0.86, g => {
    for (const z of [-0.1, 0.1]) bx(g, 0, 0, z, 1.0, 0.2, 0.025, '#8f7148');
    for (const x of [-0.5, 0.5]) bx(g, x, 0, 0, 0.025, 0.2, 0.2, '#7d6242');
    for (let i = 0; i < 3; i++) bx(g, r.f(-0.02, 0.02), 0.12 + i * 0.055, 0, 0.92, 0.055, 0.17, P[(i * 2) % 4]);
  });
  // cívečnice vpravo: šikmá deska s kužely nití, každá jiná barva
  const B = ['#c23a2c', '#d9a53a', '#3f6f9a', '#5f8f4a', '#e2d8ba', '#8a4a86', '#d0702c', '#3f8f8a'];
  for (const z of [-0.62, 0.62]) {
    bx(g, 0.6, 0.06, z, 0.05, 0.86, 0.05, '#7d5a3a');
    bx(g, 0.86, 0.06, z, 0.05, 0.36, 0.05, '#7d5a3a');
  }
  pn(g, [0.88, 0.4, 0.7], [0.88, 0.4, -0.7], [0.53, 0.9, -0.7], [0.53, 0.9, 0.7], 5, 1, (_, u) => dk('#a5835a', Math.round(u * 5) % 2 ? 0.85 : 1.1));
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 4; i++) {
      const t = k ? 0.74 : 0.24;
      g.push()
        .t(lp(0.87, 0.54, t), lp(0.44, 0.9, t), -0.5 + i * 0.335)
        .rz(-0.55);
      const c = B[(i * 2 + k * 5) % 8];
      g.lathe(
        [
          [0.125, 0.01],
          [0.115, 0.06],
          [0.06, 0.25],
          [0, 0.25]
        ],
        hx(c),
        { seg: 8, ao: 0.3, j: 0.1 },
        false
      );
      vl(g, 0, 0.27, 0, 'y', 0.026, 0.06, '#d8c69a', { seg: 5 });
      g.pop();
      tyc(g, [lp(0.87, 0.54, t) + 0.15, lp(0.44, 0.9, t) + 0.24, -0.5 + i * 0.335, 0.54, 1.4, -0.3 + i * 0.12], 0.007, c, { seg: 3 });
    }
  tyc(g, [0.56, 0.9, -0.66, 0.56, 1.4, -0.4, 0.56, 1.4, 0.2, 0.56, 0.9, 0.66], 0.018, '#7d5a3a', { seg: 4 });
  // plachta na čtyřech tyčích: pruhy, prověšená, okraj se zuby
  {
    const zA = -0.98,
      zB = 0.12,
      yA = 1.66,
      yB = 2.02,
      XA = -0.98,
      XB = 0.98,
      nu = 12,
      nv = 4,
      F = (u: number, v: number): V3 => {
        const t = 1 - v;
        return [lp(XA, XB, u), lp(yA, yB, t) - 0.13 * Math.sin(u * PI) * Math.sin(t * PI) - 0.05 * Math.sin(u * PI), lp(zA, zB, t)];
      };
    tiles(g, nu, nv, F, (i, k) => dk(i % 2 ? '#d9ccaa' : '#a8402f', 0.9 + 0.2 * nz(i * 1.7, k * 1.3 + s)), { j: 0.05 });
    for (let i = 0; i < nu; i++) {
      const a = F(i / nu, 0),
        b = F((i + 1) / nu, 0),
        c = i % 2 ? '#c9bb98' : '#97382a';
      q4(g, [a[0], a[1] - 0.09, a[2] + 0.015], [b[0], b[1] - 0.09, b[2] + 0.015], b, a, c);
      t3(g, [a[0], a[1] - 0.09, a[2] + 0.015], [(a[0] + b[0]) / 2, a[1] - 0.15, a[2] + 0.02], [b[0], b[1] - 0.09, b[2] + 0.015], c);
    }
    for (let k = 0; k < nv; k++) {
      const a = F(1, k / nv),
        b = F(1, (k + 1) / nv);
      q4(g, [a[0], a[1] - 0.12, a[2]], [b[0], b[1] - 0.12, b[2]], b, a, '#97382a');
    }
    for (const x of [XA + 0.03, XB - 0.03]) {
      tyc(g, [x, 0.06, zA + 0.03, x, yA + 0.05, zA + 0.03], 0.03, D, { seg: 5 });
      tyc(g, [x, 0.06, zB - 0.03, x, yB + 0.06, zB - 0.03], 0.03, D, { seg: 5, cap: true });
    }
    tyc(g, [XA, yB - 0.0, zB - 0.02, XB, yB - 0.0, zB - 0.02], 0.018, '#7d5a3a');
  }
  // lampa nad látkou, pedály
  tyc(g, [x0, 1.62, 0.05, x0 + 0.08, 1.66, 0.4, x0 + 0.14, 1.51, 0.46], 0.012, '#3b3a36', { seg: 3 });
  lampa(g, x0 + 0.14, 1.42, 0.46, 0.14, '#4f6a58', on);
  for (let i = 0; i < 3; i++) bx(g, mx0 - 0.2 + i * 0.2, 0.1, 0.3, 0.09, 0.03, 0.62, '#6d4e34', { rx: 0.12 });
};
/** Přírazový rám zavěšený nahoře: ramena, lať a paprsek, osa x. */
const tkalcovnaDil = (g: GB) => {
  const W = 1.14;
  for (const q of [-1, 1]) BB(g, (q * W) / 2, -0.76, 0, 0.06, 0.8, 0.07, '#b98f58', 0.01);
  BB(g, 0, -0.84, 0.01, W + 0.1, 0.09, 0.1, '#a87c48', 0.012);
  BB(g, 0, -0.56, 0.01, W + 0.06, 0.07, 0.08, '#b98f58', 0.012);
  for (let i = 0; i < 14; i++) ln(g, [-0.52 + i * 0.08, -0.76, 0.012], [-0.52 + i * 0.08, -0.54, 0.012], 0.02, [0, 0, 1], '#cbbf9c');
  vl(g, 0, 0, 0, 'x', 0.028, W + 0.16, '#6d4e34', { seg: 6 });
  // člunek ve žlábku
  g.push().t(0.22, -0.735, 0.06);
  BB(g, 0, 0, 0, 0.26, 0.05, 0.06, '#c23a2c', 0.018);
  g.pop();
};
/** Betonárka: velký hruškový buben s pruhem, vlevo násypka, vpředu hotový panel s oknem a pytle cementu. */
const betonarka: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    K0 = worn('#5d6a70', 0.24, { s, low: 0.2 }),
    Y = worn('#c79a34', 0.22, { s: s + 5, dirt: 0.25 }),
    bx0 = -0.06,
    bz = -0.32;
  deska(g, 1.94, 1.94, 0.06, p => dk('#827d71', 0.82 + 0.36 * nz(p[0] * 3 + s, p[2] * 3)), 5);
  // rám se čtyřmi nohami, příčky a kladky pod bubnem
  for (const x of [-0.62, 0.5]) {
    for (const q of [-1, 1]) tram(g, [bx0 + x, 0.06, bz + q * 0.56], [bx0 + x, x < 0 ? 0.98 : 1.1, bz + q * 0.36], 0.055, K0);
    tram(g, [bx0 + x, 0.34, bz - 0.52], [bx0 + x, 0.34, bz + 0.52], 0.035, K0);
    BB(g, bx0 + x, x < 0 ? 0.92 : 1.04, bz, 0.12, 0.09, 0.86, K0, 0.01);
    for (const q of [-1, 1]) vl(g, bx0 + x, x < 0 ? 1.03 : 1.12, bz + q * 0.26, 'x', 0.075, 0.1, '#2b2926', { seg: 7, vik: 2, cap: '#a5a196' });
  }
  for (const q of [-1, 1]) {
    tram(g, [bx0 - 0.66, 0.9, bz + q * 0.4], [bx0 + 0.56, 1.02, bz + q * 0.4], 0.04, K0);
    tyc(g, [bx0 - 0.62, 0.16, bz + q * 0.52, bx0 + 0.5, 0.92, bz + q * 0.42], 0.018, '#4a5458', { seg: 3 });
  }
  // motor s převodovkou vzadu
  BB(g, bx0 - 0.02, 0.06, bz + 0.02, 0.5, 0.46, 0.4, worn('#4f6652', 0.18, { s: s + 2 }), 0.025);
  for (let i = 0; i < 4; i++) ln(g, [bx0 - 0.18 + i * 0.1, 0.14, bz + 0.224], [bx0 - 0.18 + i * 0.1, 0.44, bz + 0.224], 0.04, [0, 0, 1], '#26302a');
  kontrolka(g, bx0 + 0.19, 0.4, bz + 0.23, on);
  // násypka vlevo: trychtýř na nohách, uvnitř štěrk, skluz do bubnu
  {
    const hx0 = -0.72,
      hz = bz - 0.02,
      A = 0.27,
      a = 0.09,
      y0 = 1.98,
      y1 = 2.5,
      Q = (w: number, y: number, q: number): V3 => {
        const t = (q * PI) / 2 + PI / 4;
        return [hx0 + Math.cos(t) * w * Math.SQRT2, y, hz + Math.sin(t) * w * Math.SQRT2 * 1.25];
      };
    for (let q = 0; q < 4; q++) {
      pn(g, Q(a, y0, q + 1), Q(a, y0, q), Q(A, y1, q), Q(A, y1, q + 1), 2, 2, Y);
      tyc(g, [...Q(A, y1, q), ...Q(A, y1, q + 1)], 0.024, '#8f6a1f');
      const u = Q(A * 0.94, y1 - 0.06, q);
      tyc(g, [u[0], u[1], u[2], hx0 + (u[0] - hx0) * 0.86, 0.06, u[2]], 0.026, K0);
    }
    suse(g, () => g.at(hx0, y1 - 0.13, hz, g => mound(g, 0.21, 0.26, 0.15, '#8f8a7e', { seg: 7, n: 2, s })));
    for (let i = 0; i < 4; i++)
      (g
        .push()
        .t(hx0 + r.f(-0.1, 0.1), y1 - 0.04, hz + r.f(-0.14, 0.14))
        .ry(r() * 6),
        chunk(g, 0.12, 0.09, 0.1, r.pick(['#a39d8f', '#77736a', '#8a7a66']), r),
        g.pop());
    tyc(g, [hx0 + 0.02, y0 + 0.04, hz, hx0 - 0.1, 1.72, hz, hx0 - 0.02, 1.5, hz], [0.1, 0.11, 0.12], Y, { seg: 6 });
  }
  // výsypka vpravo: hotový beton teče do formy
  g.push().t(0.72, 0, bz);
  pn(g, [-0.13, 0.66, 0.62], [0.13, 0.66, 0.62], [0.13, 1.1, -0.02], [-0.13, 1.1, -0.02], 2, 3, worn('#8d8b83', 0.25, { s }), { e: KOV * 0.5 });
  for (const q of [-1, 1]) {
    const A: V3 = [q * 0.13, 0.64, 0.62],
      B: V3 = [q * 0.13, 1.08, -0.02],
      C: V3 = [q * 0.15, 1.2, -0.02],
      D: V3 = [q * 0.15, 0.76, 0.62];
    q > 0 ? q4(g, A, B, C, D, '#77736a') : q4(g, B, A, D, C, '#77736a');
    tyc(g, [q * 0.13, 0.06, 0.4, q * 0.13, 0.82, 0.38], 0.02, K0, { seg: 3 });
  }
  suse(g, () =>
    pn(
      g,
      [-0.08, 0.69, 0.6],
      [0.08, 0.69, 0.6],
      [0.09, 1.13, -0.04],
      [-0.09, 1.13, -0.04],
      1,
      3,
      (_, u, v) => dk('#8d897d', 0.85 + 0.3 * nz(v * 5 + u, s)),
      { e: -0.3 }
    )
  );
  g.pop();
  // forma s čerstvým betonem na podlaze vpravo
  for (const q of [-1, 1]) {
    bx(g, 0.72, 0.06, 0.47 + q * 0.2, 0.44, 0.22, 0.035, '#8a6c48');
    bx(g, 0.72 + q * 0.21, 0.06, 0.47, 0.035, 0.22, 0.4, '#7d6242');
  }
  suse(g, () =>
    pn(
      g,
      [0.52, 0.25, 0.66],
      [0.92, 0.25, 0.66],
      [0.92, 0.25, 0.28],
      [0.52, 0.25, 0.28],
      2,
      2,
      p => dk('#9a968a', 0.9 + 0.25 * nz(p[0] * 9, p[2] * 9)),
      { e: -0.35 }
    )
  );
  // hotový panel s oknem opřený vpředu
  g.push().t(-0.3, 0.06, 0.66).rx(-0.2);
  const pc = (p: V3) =>
    mx(dk('#b9b4a4', 0.86 + 0.26 * nz2(p[0] * 3 + s, p[1] * 3)), '#7a6e5c', 0.45 * sst(0.55, 0.85, nz2(p[0] * 2 + s + 7, p[1] * 5)));
  ext(
    g,
    [
      [-0.6, 0],
      [0.6, 0],
      [0.6, 0.98],
      [-0.6, 0.98]
    ],
    0.12,
    pc,
    '#8f8a7c',
    {
      holes: [
        [
          [-0.3, 0.34],
          [0.24, 0.34],
          [0.24, 0.8],
          [-0.3, 0.8]
        ]
      ]
    }
  );
  // obložení drobnými kachlíky a oka na závěs
  for (let i = 0; i < 5; i++) ln(g, [-0.59, 0.06 + i * 0.06, 0.004], [0.59, 0.06 + i * 0.06, 0.004], 0.012, [0, 0, 1], '#8d8776');
  for (const x of [-0.45, 0.4]) ln(g, [x, 0.3, 0.004], [x, 0.97, 0.004], 0.012, [0, 0, 1], '#8d8776');
  bx(g, -0.03, 0.3, 0.02, 0.62, 0.035, 0.07, '#cbc6b6');
  for (const x of [-0.36, 0.36])
    tyc(g, [x - 0.05, 0.97, -0.06, x - 0.04, 1.06, -0.06, x + 0.04, 1.06, -0.06, x + 0.05, 0.97, -0.06], 0.012, '#6b3a20', { seg: 3 });
  g.pop();
  // pytle cementu, lopata, louže mléka
  for (let i = 0; i < 5; i++) {
    g.push()
      .t(-0.7 + (i > 2 ? 0.1 : 0) - (i % 3) * 0.0, 0.06 + Math.floor(i / 2) * 0.13, 0.12 + (i % 2) * 0.24 - (i > 3 ? -0.1 : 0))
      .ry(r.f(-0.12, 0.12));
    pytel(g, r, 0.44, 0.15, 0.25, i % 2 ? '#b9b2a0' : '#a89f8a', 5);
    g.pop();
  }
  g.push().t(0.36, 0.06, 0.62).rz(0.1).rx(-0.32);
  tyc(g, [0, 0.12, 0, 0, 0.95, 0], 0.018, PRKNO, { cap: true });
  bx(g, 0, -0.02, 0, 0.18, 0.24, 0.018, '#8d8b83');
  g.pop();
  suse(g, () => {
    g.push()
      .t(0.35, 0.064, 0.8)
      .rx(-PI / 2);
    disc(g, 0.2, '#8f8b80', { seg: 7, mid: '#a5a196', ry: 0.12, e: -0.4 });
    g.pop();
  });
  // lampa nad výsypkou
  tyc(g, [bx0 + 0.5, 1.1, bz + 0.44, 0.52, 1.86, bz + 0.5, 0.62, 1.98, bz + 0.61, 0.64, 1.9, bz + 0.64], 0.016, '#3b3a36', { seg: 3 });
  lampa(g, 0.64, 1.82, bz + 0.64, 0.13, '#c79a34', on);
};
/** Buben míchačky, osa x: vzadu dno, vpředu hrdlo; po plášti běží bílá šroubovice. */
const betonarkaDil = (g: GB) => {
  const P: V2[] = [
      [0.0, -0.78],
      [0.26, -0.78],
      [0.34, -0.72],
      [0.6, -0.3],
      [0.62, 0.02],
      [0.56, 0.26],
      [0.36, 0.62],
      [0.33, 0.74]
    ],
    B = worn('#5f8fa3', 0.2, { s: 4, dirt: 0.3 }),
    Bt = (p: V3) => mx(B(p), '#a9a596', 0.75 * sst(0.52, 0.72, nz2(p[0] * 4, p[1] * 4 + 3, p[2] * 4)) + 0.5 * sst(0.45, 0.74, p[1])),
    seg = 14;
  g.push().rz(-PI / 2);
  rot(g, P, Bt, { seg, e: -0.1 });
  // věnec a hrdlo
  rot(
    g,
    [
      [0.6, -0.12],
      [0.67, -0.11],
      [0.67, -0.03],
      [0.6, -0.02]
    ],
    '#45433e',
    { seg }
  );
  rot(
    g,
    [
      [0.33, 0.72],
      [0.38, 0.73],
      [0.38, 0.79],
      [0.31, 0.79],
      [0.26, 0.5]
    ],
    p => (p[1] < 0.6 ? dk('#2a2724', 1) : mx('#c79a34', '#6d5522', nz(p[0] * 9, p[2] * 9))),
    { seg: 12 }
  );
  g.push().t(0, 0.52, 0);
  g.push().rx(-PI / 2);
  disc(g, 0.27, '#77736a', { seg: 9, mid: '#3a3733' });
  g.pop();
  g.pop();
  // šroubovice
  const R = (y: number) => {
    for (let i = 1; i < P.length; i++) if (y <= P[i][1]) return lp(P[i - 1][0], P[i][0], (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]));
    return 0.33;
  };
  for (const f of [0, 7]) {
    const n = 13,
      Q = (i: number, w: number): V3 => {
        const y = lp(-0.64, 0.6, i / n) + w,
          a = (-(i + f) / seg) * TAU,
          q = R(y) + 0.014;
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      };
    for (let i = 0; i < n; i++) q4(g, Q(i + 1, -0.05), Q(i, -0.05), Q(i, 0.05), Q(i + 1, 0.05), f ? '#e6dfc9' : '#cf6a44');
  }
  g.pop();
};
/** Rafinerie: dvě stříbrné kolony se žebříky a ochozem, pruhovaný komín s plamenem, kvasová cisterna, barevné trubky. */
const rafinerie: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    S = worn('#aeb0a8', 0.24, { s, rust: '#9a5a34', dirt: 0.25 }),
    S2 = worn('#a8a493', 0.3, { s: s + 7, rust: '#9a5a34', dirt: 0.25 }),
    ZL = '#d0a238',
    CE = '#b8432c',
    MO = '#4a80a0';
  deska(g, 2.94, 1.94, 0.06, p => dk('#827d71', 0.8 + 0.4 * nz(p[0] * 2.4 + s, p[2] * 2.4)), 6);
  // komín fléry: kotvený stožár, červené a bílé pruhy, hořák s plamenem
  const kx = -1.14,
    kz = -0.6;
  {
    bx(g, kx, 0.06, kz, 0.44, 0.16, 0.44, '#9a9485');
    rot(
      g.push().t(kx, 0, kz),
      [
        [0.17, 0.22],
        [0.17, 0.27],
        [0.095, 0.29],
        [0.088, 1.0],
        [0.085, 1.0],
        [0.082, 1.7],
        [0.08, 1.7],
        [0.077, 2.4],
        [0.075, 2.4],
        [0.072, 3.1],
        [0.07, 3.1],
        [0.066, 3.8]
      ],
      (() => {
        const A = worn('#c2492f', 0.16, { s, dirt: 0.15 }),
          B = worn('#d8d2c0', 0.18, { s: s + 3, dirt: 0.2 });
        return (p: V3) => (Math.floor((p[1] - 0.3) / 0.7) % 2 ? A(p) : B(p));
      })(),
      { seg: 8 }
    );
    rot(
      g,
      [
        [0.066, 3.8],
        [0.13, 3.9],
        [0.15, 4.12],
        [0.12, 4.12],
        [0.09, 3.94]
      ],
      p => mx('#5a5148', SOOT, 0.3 + 0.6 * sst(3.85, 4.1, p[1])),
      { seg: 8 }
    );
    g.pop();
    for (const [x, z] of [
      [-1.42, 0.0],
      [-0.5, -0.92]
    ])
      tyc(g, [kx, 2.9, kz, x, 0.06, z], 0.009, '#2b2926', { seg: 3 });
  }
  // kolona: patky, plášť s obručemi, kopule, ochoz se zábradlím, žebřík s košem
  const kolona = (x: number, z: number, R: number, h: number, c: CF, och: number[], zq: number) => {
    g.at(x, 0.06, z, g => {
      rot(
        g,
        [
          [R + 0.08, 0],
          [R + 0.06, 0.08],
          [R + 0.02, 0.22],
          [R, 0.24],
          [R, h * 0.5],
          [R, h - R * 0.55],
          [R * 0.8, h - R * 0.16],
          [R * 0.36, h],
          [0, h + 0.02]
        ],
        c,
        { seg: 12, e: -0.2 }
      );
      for (const y of [h * 0.28, h * 0.5, h * 0.72])
        rot(
          g,
          [
            [R, y],
            [R + 0.022, y + 0.012],
            [R + 0.022, y + 0.05],
            [R, y + 0.06]
          ],
          '#7d7a70',
          { seg: 12 }
        );
      vl(g, 0, h + 0.07, 0, 'y', 0.05, 0.14, '#8d8b83', { seg: 6 });
      for (const y of och) {
        const Ra = R + 0.03,
          Rb = R + 0.21,
          a0 = zq - 1.5,
          a1 = zq + 1.5,
          n = 7,
          P = (i: number, q: number, k: number): V3 => {
            const a = lp(a0, a1, i / n);
            return [Math.cos(a) * q, y + k, Math.sin(a) * q];
          };
        for (let i = 0; i < n; i++) {
          q4(g, P(i, Ra, 0), P(i + 1, Ra, 0), P(i + 1, Rb, 0), P(i, Rb, 0), '#8d8a7e');
          q4(g, P(i + 1, Rb, -0.04), P(i, Rb, -0.04), P(i, Rb, 0.02), P(i + 1, Rb, 0.02), '#b8923a');
          q4(g, P(i + 1, Rb, 0.2), P(i, Rb, 0.2), P(i, Rb, 0.235), P(i + 1, Rb, 0.235), ZL);
        }
        for (let i = 0; i <= n; i++)
          if (i % 2 == 0 || i == n) ln(g, P(i, Rb, 0), P(i, Rb, 0.23), 0.026, [Math.cos(lp(a0, a1, i / n)), 0, Math.sin(lp(a0, a1, i / n))], ZL);
      }
      // žebřík po straně
      const a = zq + 0.3,
        L = R + 0.07,
        C: V3 = [Math.cos(a) * L, 0, Math.sin(a) * L],
        t: V3 = [-Math.sin(a) * 0.075, 0, Math.cos(a) * 0.075],
        N: V3 = [Math.cos(a), 0, Math.sin(a)],
        y1 = och[och.length - 1] + 0.2;
      for (const q of [-1, 1]) ln(g, [C[0] + t[0] * q, 0.1, C[2] + t[2] * q], [C[0] + t[0] * q, y1, C[2] + t[2] * q], 0.026, N, '#d8d2c0');
      for (let y = 0.24; y < y1; y += 0.17) ln(g, [C[0] - t[0], y, C[2] - t[2]], [C[0] + t[0], y, C[2] + t[2]], 0.026, N, '#c4beac');
    });
  };
  kolona(-0.3, -0.46, 0.35, 3.7, S, [1.72, 3.05], 0.95);
  kolona(0.56, -0.52, 0.26, 2.75, S2, [2.1], 0.9);
  // trubky mezi kolonami a flérou
  hadice(g, [-0.3, 3.9, -0.46, -0.3, 4.12, -0.46, 0.1, 4.16, -0.46, 0.5, 4.0, -0.5, 0.56, 3.4, -0.52, 0.56, 2.9, -0.52], 9, 0.055, ZL, { seg: 6 });
  tyc(g, [-0.62, 1.2, -0.56, -1.0, 1.2, -0.6, -1.14, 1.2, -0.6], 0.045, CE, { seg: 5 });
  hadice(g, [0.8, 1.5, -0.52, 1.1, 1.5, -0.52, 1.24, 1.36, -0.5, 1.26, 0.9, -0.42, 1.26, 0.72, -0.1, 1.26, 0.7, 0.2], 9, 0.05, MO, { seg: 6 });
  tyc(g, [-0.06, 0.55, -0.2, -0.06, 0.55, 0.12, -0.72, 0.55, 0.12, -0.72, 0.55, 0.3], 0.045, CE, { seg: 5 });
  tyc(g, [0.34, 0.4, -0.3, 0.34, 0.4, 0.0, 0.34, 0.86, 0.02, 0.34, 0.86, 0.2], 0.045, ZL, { seg: 5 });
  // ventily s koly
  for (const [x, y, z, R, c] of [
    [-0.4, 0.55, 0.12, 0.13, '#c79a34'],
    [0.34, 0.6, 0.02, 0.1, '#b03a28'],
    [1.26, 1.1, -0.47, 0.11, '#b03a28']
  ] as [number, number, number, number, string][]) {
    bx(g, x, y - 0.07, z, 0.13, 0.14, 0.12, '#55534c');
    vl(g, x, y, z + 0.1, 'z', 0.02, 0.12, '#a5a196', { seg: 5 });
    g.push().t(x, y, z + 0.17);
    kolecko(g, R, c, 8);
    g.pop();
  }
  // pec: cihlová skříň s hořáky a štěrbinami, kde je vidět oheň
  g.push().t(-0.92, 0.06, 0.52);
  for (let q = 0; q < 4; q++)
    strana(g, q, q % 2 ? 0.36 : 0.32, g =>
      zdivo(g, q % 2 ? 0.64 : 0.72, 0.62, 4, 6, {
        pal: ['#a85c3e', '#95503a', '#b56a4c'],
        soot: (x, y) => 0.5 * sst(0.25, 0.05, Math.abs(y - 0.42)) * sst(0.3, 0.1, Math.abs(x))
      })
    );
  bx(g, 0, 0.62, 0, 0.8, 0.06, 0.72, '#5d5a52');
  for (let i = 0; i < 3; i++) {
    const x = -0.2 + i * 0.2;
    q4(
      g,
      [x - 0.06, 0.22, 0.335],
      [x + 0.06, 0.22, 0.335],
      [x + 0.06, 0.42, 0.335],
      [x - 0.06, 0.42, 0.335],
      on ? TAV : TMA,
      on ? TAV : TMA,
      on ? ZAR : TMA,
      on ? ZAR : TMA,
      on ? 2.2 : 0
    );
    ln(g, [x - 0.08, 0.2, 0.34], [x + 0.08, 0.2, 0.34], 0.04, [0, 0, 1], LITINA);
    ln(g, [x - 0.08, 0.44, 0.34], [x + 0.08, 0.44, 0.34], 0.04, [0, 0, 1], LITINA);
  }
  // chladič s kruhovým krytem, uvnitř se točí ventilátor
  bx(g, 0, 0.68, 0, 0.7, 0.1, 0.62, '#6f98a8');
  suse(g, () => {
    g.push()
      .t(0, 0.785, 0)
      .rx(-PI / 2);
    disc(g, 0.3, '#1d1b19', { seg: 12, mid: '#2b2824' });
    g.pop();
  });
  rot(
    g,
    [
      [0.33, 0.78],
      [0.33, 0.92],
      [0.29, 0.92],
      [0.29, 0.78]
    ],
    '#d8d2c0',
    { seg: 14 }
  );
  g.pop();
  // cisterna od kvasu na sedlech, z ní se stáčí do kanystrů
  g.push().t(0.68, 0.72, 0.52);
  const KV = worn('#dba02c', 0.2, { s: s + 9, dirt: 0.22 });
  g.push().rz(-PI / 2);
  rot(
    g,
    [
      [0, -0.66],
      [0.2, -0.64],
      [0.33, -0.55],
      [0.36, -0.42],
      [0.36, 0.42],
      [0.33, 0.55],
      [0.2, 0.64],
      [0, 0.66]
    ],
    KV,
    { seg: 12, e: -0.15 }
  );
  for (const y of [-0.42, 0.42])
    rot(
      g,
      [
        [0.36, y - 0.03],
        [0.375, y - 0.025],
        [0.375, y + 0.025],
        [0.36, y + 0.03]
      ],
      '#d8d2c0',
      { seg: 12 }
    );
  g.pop();
  g.push().t(0.04, 0.03, 0.4).rx(-0.35);
  txt(g, 'КВАС', 0.215, '#7a2a1c', { t: 0.048 });
  g.pop();
  suse(g, () => vl(g, -0.05, 0.4, 0, 'y', 0.12, 0.1, '#b8923a', { seg: 8 }));
  for (const x of [-0.42, 0.42]) {
    bx(g, x, -0.66, 0, 0.1, 0.4, 0.56, '#5d5a52');
    bx(g, x, -0.3, 0, 0.12, 0.08, 0.6, '#6d6a60');
  }
  tyc(g, [0.1, -0.3, 0.2, 0.1, -0.36, 0.36, 0.1, -0.44, 0.38], 0.025, MOSAZ, { seg: 5, e: KOV });
  g.pop();
  // kanystry pod kohoutem, sud
  for (let i = 0; i < 3; i++) BB(g, 0.5 + i * 0.2, 0.06, 0.86, 0.15, 0.26, 0.13, ['#6a7a4a', '#a83c2c', '#5b7f96'][i], 0.02);
  g.at(1.3, 0.06, 0.78, g =>
    rot(
      g,
      [
        [0.14, 0],
        [0.14, 0.2],
        [0.15, 0.215],
        [0.14, 0.23],
        [0.14, 0.42],
        [0, 0.41]
      ],
      worn('#4a80a0', 0.3, { s: s + 2 }),
      { seg: 9 }
    )
  );
  lampa(g, 0.1, 1.5, 0.42, 0.13, '#4f6a58', on);
  tyc(g, [0.1, 0.06, 0.3, 0.1, 1.72, 0.3, 0.1, 1.7, 0.42], 0.018, '#55534c', { seg: 4 });
  // plamen na fléře
  if (on) {
    const ZL1 = dk('#ffa040', 0.36),
      CE1 = dk('#ff5a18', 0.33);
    g.push().t(kx, 4.0, kz);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI;
      g.push().ry(a + 0.4);
      const P: V2[] = [
        [-0.07, 0],
        [0.07, 0],
        [0.15, 0.22],
        [0.1, 0.42],
        [0.05, 0.6],
        [0.02, 0.8]
      ];
      t3(g, [P[0][0], P[0][1], 0], [P[1][0], P[1][1], 0], [P[2][0], P[2][1], 0], ZL1, ZL1, ZAR, 1.7);
      t3(g, [-0.07, 0, 0], [0.15, 0.22, 0], [-0.13, 0.25, 0], ZL1, ZAR, ZAR, 1.7);
      t3(g, [-0.13, 0.25, 0], [0.15, 0.22, 0], [0.05, 0.52, 0], ZAR, ZAR, CE1, 1.6);
      t3(g, [-0.13, 0.25, 0], [0.05, 0.52, 0], [-0.02, 0.74 - i * 0.07, 0], ZAR, CE1, dk('#d8300c', 0.3), 1.5);
      g.pop();
    }
    g.pop();
  }
};
/** Ventilátor chladiče, osa y. */
const rafinerieDil = (g: GB) => {
  for (let i = 0; i < 5; i++) {
    g.push().ry((i / 5) * TAU);
    const c = i ? '#d8d2c0' : '#c2492f';
    q4(g, [0.05, 0.0, 0.05], [0.27, -0.03, 0.09], [0.27, 0.05, -0.05], [0.05, 0.03, -0.04], c, dk(c, 0.85), c, c, -0.2);
    g.pop();
  }
  vl(g, 0, 0.02, 0, 'y', 0.06, 0.09, '#45433e', { seg: 7 });
};
/** Bubnové čelo z fošen: pravidelný 2n-úhelník složený z n svislých prken, líc k +Z. */
const celo = (g: GB, R: number, n: number, c: Cl, s: number) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI,
      b = ((i + 1) / n) * PI,
      x0 = -Math.cos(a) * R,
      x1 = -Math.cos(b) * R,
      y0 = Math.sin(a) * R,
      y1 = Math.sin(b) * R,
      k = dk(c, 0.8 + 0.42 * nz(i * 2.3 + s, 1.7)),
      m = 0.006;
    q4(g, [x0 + m, -y0, 0], [x1 - m, -y1, 0], [x1 - m, y1, 0], [x0 + m, y0, 0], dk(k, 0.86), dk(k, 0.86), k, k);
  }
};
/** Kabelový buben s osou Z: dvě dřevěná čela, mezi nimi návin s oblými závity. */
const buben = (g: GB, R: number, w: number, Rn: number, zavit: CF, o: { e?: number; s?: number; seg?: number } = {}) => {
  const s = o.s ?? 0,
    n = 8,
    t = 0.05;
  for (const q of [1, -1]) {
    g.push().t(0, 0, (q * w) / 2);
    if (q < 0) g.ry(PI);
    celo(g, R, n, '#c79c62', s + q);
    // obvod čela
    for (let i = 0; i < 2 * n; i++) {
      const a = (i / (2 * n)) * TAU,
        b = ((i + 1) / (2 * n)) * TAU,
        P = (a: number, z: number): V3 => [Math.cos(a) * R, Math.sin(a) * R, z];
      q4(g, P(a, -t), P(b, -t), P(b, 0), P(a, 0), i % 2 ? '#8f6c42' : '#9c774a');
    }
    g.push().t(0, 0, -t).ry(PI);
    disc(g, R, '#7d5f3c', { seg: 2 * n });
    g.pop();
    // příčná svlaka, náboj a šrouby
    g.push()
      .t(0, 0, 0.012)
      .rz(0.5 + s);
    for (const y of [-0.24, 0.24])
      ln(g, [-Math.sqrt(R * R - 0.0576) + 0.03, y, 0], [Math.sqrt(R * R - 0.0576) - 0.03, y, 0], 0.085, [0, 0, 1], y > 0 ? '#a87f4c' : '#97703f');
    g.t(0, 0, 0.006);
    disc(g, 0.13, '#6d6a60', { seg: 8, mid: '#8d8b83', e: KOV });
    g.t(0, 0, 0.004);
    disc(g, 0.05, '#1d1916', { seg: 6 });
    g.pop();
    for (let i = 0; i < 6 && q > 0; i++) {
      const a = (i / 6) * TAU + 0.2 + s;
      g.push().t(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, 0.01);
      disc(g, 0.025, '#45433e', { seg: 4 });
      g.pop();
    }
    g.pop();
  }
  // návin
  const P: V2[] = [],
    k = 5,
    L = w - 2 * t;
  for (let i = 0; i <= 2 * k; i++) P.push([Rn - (i % 2 ? 0 : 0.035), -L / 2 + (L * i) / (2 * k)]);
  g.push().rx(PI / 2);
  rot(g, P, p => dk(typeof zavit == 'function' ? zavit(p, 0, 0) : zavit, Math.hypot(p[0], p[2]) < Rn - 0.02 ? 0.5 : 1.08), {
    seg: o.seg ?? 12,
    e: o.e
  });
  g.pop();
};
/** Smyčka drátu ležící naplocho: vnější poloměr, výška, závitů. */
const smycka = (g: GB, R: number, h: number, k: number, c: Cl, seg = 11) => {
  const P: V2[] = [];
  for (let i = 0; i <= 2 * k; i++) P.push([R - (i % 2 ? 0 : 0.03), (h * i) / (2 * k)]);
  P.push([R * 0.66, h], [R * 0.62, h * 0.5], [R * 0.66, 0]);
  rot(g, P, p => dk(c, Math.hypot(p[0], p[2]) < R - 0.02 && p[1] < h * 0.98 ? 0.6 : 1.1), { seg, e: -0.3 });
};
/** Kabelovna: vzadu buben s mědí, uprostřed lis na izolaci, vepředu buben s hotovým černým kabelem. */
const kabelovna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    G = worn('#5f8070', 0.2, { s, dirt: 0.2 });
  deska(g, 1.94, 1.94, 0.06, p => dk('#7f796c', 0.8 + 0.4 * nz(p[0] * 3 + s, p[2] * 3)), 5);
  // zadní buben s měděným drátem na kozách
  const ax = 0.42,
    ay = 0.68,
    az = -0.5;
  g.push().t(ax, ay, az);
  buben(g, 0.56, 0.52, 0.42, '#d07a42', { s: 1.3, e: -0.35 });
  g.pop();
  vl(g, ax, ay, az, 'z', 0.035, 0.8, '#a5a196', { seg: 6, vik: 2 });
  for (const z of [az - 0.35, az + 0.35]) for (const q of [-1, 1]) tyc(g, [ax + q * 0.3, 0.06, z, ax, ay, z], 0.032, G, { cap: true });
  // lis: skříň, násypka s granulí, žhavá hlava, z ní leze černý kabel
  const lx = -0.6,
    lz = -0.5;
  BB(g, lx, 0.06, lz, 0.62, 0.76, 0.6, G, 0.025);
  BB(g, lx, 0.82, lz, 0.5, 0.26, 0.34, worn('#7a9a88', 0.2, { s: s + 3 }), 0.02);
  g.at(lx - 0.1, 1.06, lz, g => {
    for (let q = 0; q < 4; q++)
      strana(g, q, 0, g => {
        const A = 0.24,
          a = 0.08;
        q4(g, [-a, 0, a], [a, 0, a], [A, 0.4, A], [-A, 0.4, A], '#a5772a', '#a5772a', '#d9ac44', '#d9ac44');
        ln(g, [-A, 0.4, A], [A, 0.4, A], 0.05, [0, 0, 1], '#e0bc62');
      });
    suse(g, () => g.at(0, 0.3, 0, g => mound(g, 0.2, 0.2, 0.13, '#c2492f', { seg: 7, n: 2, s })));
  });
  vl(g, lx + 0.34, 0.95, lz, 'x', 0.085, 0.2, '#8d8b83', { seg: 8, vik: 1, cap: '#55534c', e: KOV });
  // hlava lisu vpředu, žhavý prstenec
  vl(g, lx, 0.95, lz + 0.24, 'z', 0.12, 0.16, '#55534c', { seg: 9 });
  g.push().t(lx, 0.95, lz + 0.325);
  disc(g, 0.1, on ? ZAR : '#3a332c', { seg: 9, e: on ? 1.9 : 0, mid: on ? TAV : '#1d1916' });
  g.pop();
  // drát z bubnu do lisu, kabel přes kladku na přední buben
  tyc(g, [ax - 0.12, ay + 0.4, az, lx + 0.4, 0.95, lz], 0.014, '#e08a4c', { seg: 4, e: -0.3 });
  const mx1 = -0.72,
    mz = 0.52;
  hadice(
    g,
    [
      lx,
      0.95,
      lz + 0.34,
      lx,
      1.0,
      -0.02,
      lx - 0.02,
      1.42,
      0.24,
      mx1 + 0.02,
      1.66,
      0.46,
      mx1 - 0.08,
      1.52,
      mz,
      mx1 - 0.04,
      1.2,
      mz,
      mx1 + 0.0,
      0.82,
      mz
    ],
    14,
    0.028,
    '#2b2a2d',
    { seg: 5, e: -0.3 }
  );
  tyc(g, [-0.93, 0.06, 0.14, -0.93, 1.62, 0.14, -0.78, 1.72, 0.4, mx1 - 0.0, 1.56, mz], 0.026, '#c79a34', { seg: 5 });
  tyc(g, [-0.93, 0.9, 0.14, -0.93, 0.06, -0.14], 0.02, '#c79a34');
  g.push().t(mx1 + 0.03, 1.53, mz - 0.02);
  vl(g, 0, 0, 0, 'z', 0.13, 0.05, '#b03a28', { seg: 10, vik: 2, cap: '#d8d2c0' });
  g.pop();
  // válečky pod předním bubnem
  for (const q of [-1, 1]) {
    vl(g, -0.36 + q * 0.3, 0.13, 0.5, 'z', 0.062, 0.76, '#8d8b83', { seg: 7, vik: 2, e: KOV });
    for (const z of [0.1, 0.9]) bx(g, -0.36 + q * 0.3, 0.06, z, 0.15, 0.13, 0.05, '#c79a34');
  }
  bx(g, -0.36, 0.06, 0.1, 0.62, 0.05, 0.06, '#55534c');
  bx(g, -0.36, 0.06, 0.9, 0.62, 0.05, 0.06, '#55534c');
  // měděné smyčky na paletě vpravo vpředu
  g.push().t(0.6, 0.06, 0.56);
  for (const z of [-0.26, 0, 0.26]) bx(g, 0, 0, z, 0.68, 0.09, 0.09, '#8a6c48');
  for (let i = 0; i < 4; i++) bx(g, -0.26 + i * 0.173, 0.09, 0, 0.14, 0.03, 0.66, i % 2 ? '#a5835a' : '#b8945f');
  g.t(0, 0.12, 0);
  smycka(g, 0.32, 0.15, 3, '#c8703a');
  g.push().t(0.03, 0.15, -0.02);
  smycka(g, 0.29, 0.13, 3, '#dd8a4e', 10);
  g.pop();
  g.pop();
  // tabule nad bubnem na dvou sloupcích
  for (const x of [-0.12, 0.92]) tyc(g, [x, 0.06, -0.92, x, 1.86, -0.92], 0.03, '#77736a');
  g.push().t(0.4, 1.5, -0.89);
  q4(g, [-0.55, 0, 0], [0.55, 0, 0], [0.55, 0.32, 0], [-0.55, 0.32, 0], '#3d6f94', '#3d6f94', '#4a80a6', '#4a80a6');
  g.push().ry(PI);
  q4(g, [-0.55, 0, 0.02], [0.55, 0, 0.02], [0.55, 0.32, 0.02], [-0.55, 0.32, 0.02], '#6d6a60');
  g.pop();
  for (const y of [0.015, 0.305]) ln(g, [-0.55, y, 0.004], [0.55, y, 0.004], 0.03, [0, 0, 1], '#d8d2c0');
  g.t(0, 0.08, 0.006);
  txt(g, 'КАБЕЛЬ', 0.17, '#e6dfc9', { t: 0.034 });
  g.pop();
  // rozvaděč s kontrolkami a budíkem na lisu, lampa
  bx(g, lx + 0.0, 0.4, lz + 0.315, 0.34, 0.3, 0.04, '#c9c2ae');
  kontrolka(g, lx - 0.1, 0.6, lz + 0.345, on);
  kontrolka(g, lx - 0.02, 0.6, lz + 0.345, on, '#8a2a1a', 0.05, '#4a2a22');
  budik(g, lx + 0.09, 0.56, lz + 0.342, 0.075, 0.9, on ? 0.5 : 0);
  tyc(g, [-0.12, 1.42, -0.9, 0.0, 1.5, -0.55, -0.05, 1.48, -0.32, -0.06, 1.38, -0.28], 0.013, '#3b3a36', { seg: 3 });
  lampa(g, -0.06, 1.3, -0.28, 0.13, '#8a3527', on);
};
/** Přední buben s hotovým kabelem, osa z. */
const kabelovnaDil = (g: GB) => buben(g, 0.56, 0.56, 0.4, p => mx('#3b3d44', '#2a2a2f', nz(p[1] * 20, p[0] * 2)), { s: 0.4, e: -0.06 });
/** Televizor čelem k +Z: dřevěná skříň, obrazovka, knoflíky. */
const televizor = (g: GB, w: number, h: number, d: number, on: boolean | undefined, c: Cl, obr: Cl = '#9fc4e8') => {
  BB(g, 0, 0, 0, w, h, d, c, 0.015);
  g.push().t(0, 0, d / 2 + 0.004);
  q4(g, [-w * 0.44, h * 0.12, 0], [w * 0.44, h * 0.12, 0], [w * 0.44, h * 0.9, 0], [-w * 0.44, h * 0.9, 0], '#a59d86');
  const S = on ? dk(obr, 0.5) : '#2c3a3c',
    P: V2[] = [
      [-0.36, 0.24],
      [0.14, 0.24],
      [0.19, 0.5],
      [0.14, 0.8],
      [-0.36, 0.8],
      [-0.41, 0.5]
    ];
  for (let i = 0; i < 6; i++) {
    const a = P[i],
      b = P[(i + 1) % 6];
    t3(
      g,
      [-0.11 * w, 0.52 * h, 0.022],
      [a[0] * w, a[1] * h, 0.006],
      [b[0] * w, b[1] * h, 0.006],
      on ? dk(obr, 0.6) : '#46585a',
      S,
      S,
      on ? 1.15 : SKLO
    );
  }
  for (const y of [0.66, 0.42]) {
    g.push().t(w * 0.32, h * y, 0.008);
    disc(g, w * 0.065, '#3b3a36', { seg: 6, mid: '#8d8b83' });
    g.pop();
  }
  g.pop();
};
/** Montážní hala: pilová střecha se světlíky na ocelových rámech, na hřebeni neonový nápis, dole stůl s televizory, rádiem a motorem. */
const montaz: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    F = worn('#6d92a8', 0.22, { s, dirt: 0.2 }),
    y0 = 2.18,
    y1 = 2.64,
    zp = 0.6,
    zm = -0.15,
    zz = -0.9;
  // hra má lampu těsně před průčelím: pod střechou je proto sucho a barvy jsou tmavší, aby se nepřepálily do běla
  suse(g, () => deska(g, 2.94, 1.94, 0.06, p => dk('#6d685d', 0.8 + 0.4 * nz(p[0] * 2.4 + s, p[2] * 2.4)), 6));
  suse(g, () => {
    ln(g, [-1.42, 0.063, 0.9], [1.42, 0.063, 0.9], 0.05, [0, 1, 0], '#d0a238');
    ln(g, [1.42, 0.063, 0.9], [1.42, 0.063, -0.9], 0.05, [0, 1, 0], '#d0a238');
  });
  // rámy
  for (const [x, z] of [
    [-1.4, zp],
    [1.4, zp],
    [-1.4, zm],
    [1.4, zm],
    [-1.4, zz],
    [0, zz],
    [1.4, zz]
  ]) {
    BB(g, x, 0.06, z, 0.09, y0 - 0.06, 0.09, F, 0.012);
    bx(g, x, 0.06, z, 0.17, 0.05, 0.17, '#4d616c');
  }
  for (const z of [zp, zm, zz]) BB(g, 0, y0 - 0.1, z, 2.9, 0.12, 0.08, z == zp ? '#33444e' : F, 0.012);
  for (const x of [-1.4, 1.4]) {
    BB(g, x, y0 - 0.1, (zp + zz) / 2, 0.08, 0.12, zp - zz, F, 0.012);
    tyc(g, [x, y0 - 0.34, zp, x, y0 - 0.06, zp - 0.3], 0.022, F);
    tyc(g, [x, y0 - 0.34, zp, x - Math.sign(x) * 0.3, y0 - 0.06, zp], 0.022, F);
    // zavětrování boků
    tyc(g, [x, 0.12, zz + 0.05, x, y0 - 0.12, zm - 0.05], 0.013, '#8d8b83', { seg: 3 });
    tyc(g, [x, 0.12, zm - 0.05, x, y0 - 0.12, zz + 0.05], 0.013, '#8d8b83', { seg: 3 });
  }
  // pilová střecha: prosklená čela, plechové hřbety, trojúhelníky na bocích
  [zp, zm].forEach((a, k) => {
    const b = k ? zz - 0.06 : zm,
      n = 8;
    for (let i = 0; i < n; i++) {
      const xa = lp(-1.42, 1.42, i / n),
        xb = lp(-1.42, 1.42, (i + 1) / n),
        rozb = (i * 5 + k * 3) % 11 == 7,
        q = nz(i * 1.9, k + s),
        c = rozb ? '#4a3c2e' : on ? mx(dk('#ffa840', 0.036), dk('#ffc880', 0.05), q) : mx('#3f5866', '#5b7a88', nz(i * 1.7, k * 3 + s));
      q4(g, [xa, y0, a], [xb, y0, a], [xb, y1 - 0.02, a], [xa, y1 - 0.02, a], dk(c, 0.7), dk(c, 0.7), c, c, rozb ? 0 : on ? (k ? 2.2 : 4) : SKLO);
    }
    for (let i = 0; i <= n; i++) ln(g, [lp(-1.42, 1.42, i / n), y0, a + 0.012], [lp(-1.42, 1.42, i / n), y1, a + 0.012], 0.032, [0, 0, 1], '#2f3b42');
    ln(g, [-1.42, (y0 + y1) / 2, a + 0.014], [1.42, (y0 + y1) / 2, a + 0.014], 0.024, [0, 0, 1], '#2f3b42');
    const R = [worn('#b0583a', 0.3, { s: s + k }), worn('#8c8a80', 0.3, { s: s + k + 4 })];
    patch(
      g,
      16,
      2,
      (u, v) => [lp(1.48, -1.48, u), lp(y1 + 0.02, y0 + 0.03, v) + (Math.round(u * 16) % 2 ? 0.03 : 0), lp(a + 0.07, b + 0.02, v)],
      (p, u) => R[Math.floor(u * 5.99) % 3 == 1 ? 1 : 0](p),
      { flat: true, flip: true }
    );
    for (const q of [-1, 1]) {
      const x = q * 1.44,
        A: V3 = [x, y0 - 0.02, a],
        B: V3 = [x, y1, a],
        C: V3 = [x, y0 - 0.02, b + 0.03];
      q > 0 ? t3(g, A, C, B, '#8fb0c0', '#6d92a8', '#a5c4d2') : t3(g, A, B, C, '#7d99a8', '#8fb0c0', '#5f7f92');
    }
  });
  // zadní stěna: vlnitý plech a pás oken
  g.push().t(0, 0.06, zz - 0.02);
  patch(g, 20, 1, (u, v) => [lp(-1.36, 1.36, u), v * 1.2, Math.round(u * 20) % 2 ? 0.022 : 0], worn('#5f7a6c', 0.3, { s: s + 8 }), { flat: true });
  for (let i = 0; i < 6; i++) {
    const a = -1.34 + i * 0.4545;
    // zevnitř tmavé sklo, zvenku je vidět světlo haly
    q4(
      g,
      [a, 1.26, 0],
      [a + 0.42, 1.26, 0],
      [a + 0.42, 1.92, 0],
      [a, 1.92, 0],
      on ? '#22303a' : '#4f6672',
      undefined,
      undefined,
      undefined,
      on ? 0 : SKLO
    );
    q4(
      g,
      [a + 0.42, 1.26, -0.02],
      [a, 1.26, -0.02],
      [a, 1.92, -0.02],
      [a + 0.42, 1.92, -0.02],
      on ? TEPLO : '#4f6672',
      undefined,
      undefined,
      undefined,
      on ? 0.9 : SKLO
    );
  }
  for (const y of [1.22, 1.96]) bx(g, 0, y - 0.03, 0, 2.76, 0.06, 0.05, '#8f8a78');
  g.pop();
  // stůl s válečkovou tratí
  const ty = 0.76,
    tz = 0.24;
  for (const x of [-1.2, -0.3, 0.6]) for (const q of [-0.22, 0.22]) bx(g, x, 0.06, tz + q, 0.07, ty - 0.1, 0.07, '#7d5a3a');
  for (const q of [-0.25, 0.25]) bx(g, -0.3, ty - 0.08, tz + q, 1.96, 0.1, 0.05, '#a5683f');
  suse(g, () =>
    tiles(
      g,
      9,
      1,
      (u, v) => [lp(-1.27, 0.67, u), ty, tz + (0.5 - v) * 0.46],
      (i, _) => (i % 2 ? '#86673f' : '#96754a')
    )
  );
  bx(g, -0.3, 0.3, tz, 1.84, 0.04, 0.44, '#8a6c48');
  // na stole: dva televizory, rádio, motor
  suse(g, () => {
    g.push().t(-0.98, ty, tz).ry(0.08);
    televizor(g, 0.46, 0.4, 0.34, on, '#8a3f1e');
    g.pop();
    g.push().t(-0.42, ty, tz).ry(-0.06);
    televizor(g, 0.46, 0.4, 0.34, on, '#a05a26', '#a8d0c4');
    g.pop();
  });
  for (const x of [-0.98, -0.42])
    for (const q of [-1, 1]) tyc(g, [x, ty + 0.4, tz - 0.04, x + q * 0.12, ty + 0.62, tz - 0.08], 0.008, '#c4c0b3', { seg: 3 });
  g.push()
    .t(0.06, ty, tz + 0.02)
    .ry(0.05);
  suse(g, () => BB(g, 0, 0, 0, 0.36, 0.25, 0.2, '#a8321c', 0.02));
  q4(g, [-0.15, 0.04, 0.104], [0.04, 0.04, 0.104], [0.04, 0.21, 0.104], [-0.15, 0.21, 0.104], '#a89f82');
  q4(
    g,
    [0.06, 0.13, 0.104],
    [0.16, 0.13, 0.104],
    [0.16, 0.2, 0.104],
    [0.06, 0.2, 0.104],
    on ? TEPLO : '#5a5040',
    undefined,
    undefined,
    undefined,
    on ? 1.6 : 0
  );
  g.push().t(0.11, 0.08, 0.106);
  disc(g, 0.032, '#2b2926', { seg: 6 });
  g.pop();
  g.pop();
  g.push().t(0.45, ty + 0.13, tz);
  suse(g, () => vl(g, 0, 0, 0, 'x', 0.125, 0.26, '#5a7a4a', { seg: 9, vik: 2, cap: '#c8642c' }));
  vl(g, 0.16, 0, 0, 'x', 0.025, 0.12, '#c4c0b3', { seg: 5 });
  bx(g, 0, -0.13, 0, 0.2, 0.06, 0.22, '#45433e');
  g.pop();
  // pod stolem bedny se součástkami
  for (const [x, c] of [
    [-1.0, '#a5835a'],
    [-0.45, '#5f8aa5'],
    [0.2, '#a5835a']
  ] as [number, string][]) {
    BB(g, x, 0.34, tz + 0.03, 0.42, 0.2, 0.34, c, 0.012);
    suse(g, () => {
      for (let i = 0; i < 3; i++)
        bx(g, x - 0.12 + i * 0.12, 0.54, tz + 0.03 + r.f(-0.06, 0.06), 0.08, 0.045, 0.14, r.pick(['#c8703a', '#d8d2c0', '#c2492f', '#8d8b83']));
    });
  }
  // zářivky na závěsech
  for (const x of [-0.86, 0.14]) {
    bx(g, x, 1.7, 0.36, 0.8, 0.05, 0.12, '#46564e');
    vl(g, x, 1.67, 0.36, 'x', 0.034, 0.74, on ? dk('#dfeaf4', 0.2) : '#a5a89f', { seg: 5, vik: 2, e: on ? 2.6 : -0.3 });
    for (const q of [-0.3, 0.3]) tyc(g, [x + q, 1.74, 0.36, x + q, 2.1, 0.36], 0.008, '#2b2926', { seg: 3 });
  }
  // neonový nápis na hřebeni
  g.push().t(-0.1, y1 + 0.03, zp + 0.05);
  for (const y of [0.03, 0.27]) ln(g, [-0.92, y, -0.02], [0.92, y, -0.02], 0.022, [0, 0, 1], '#55534c');
  for (const x of [-0.8, 0, 0.8]) tyc(g, [x, -0.04, -0.03, x, 0.3, -0.03, x, 0.0, -0.22], 0.012, '#55534c', { seg: 3 });
  txt(g, 'МОНТАЖ', 0.3, on ? dk('#38e8d4', 0.1) : '#a9c4be', { t: 0.066, e: on ? 9 : 0 });
  g.pop();
  // jeřábová dráha s kočkou a řetězem na ovládání
  bx(g, 1.02, y0 - 0.2, 0.3, 0.07, 0.1, 1.3, '#d0a238');
  bx(g, 1.02, y0 - 0.3, 0.68, 0.17, 0.13, 0.2, '#c2492f');
  for (const q of [-1, 1]) vl(g, 1.02 + q * 0.07, y0 - 0.14, 0.68, 'x', 0.05, 0.03, '#45433e', { seg: 6, vik: 2 });
  tyc(g, [1.16, y0 - 0.26, 0.72, 1.2, 1.1, 0.76], 0.008, '#1b1917', { seg: 3 });
  bx(g, 1.2, 0.98, 0.76, 0.07, 0.14, 0.05, '#d0a238');
  // vpravo hotový televizor na bedně, vlevo skluz k pásu, vpředu válečky
  g.push().t(1.06, 0.06, -0.42);
  suse(g, () => bedynka(g, 0.6, 0.4, 0.5, '#a5835a', true));
  g.push().t(0.02, 0.41, 0.02).ry(-0.1);
  suse(g, () => televizor(g, 0.44, 0.36, 0.34, false, '#8a4a2c'));
  g.pop();
  g.pop();
  zlab(g, -1.0, 0.44, 0.52, 0.6, 0.97, 0.36, '#7d7a70');
  for (const x of [-1.2, -0.8]) bx(g, x, 0.06, 0.86, 0.05, 0.3, 0.05, '#c79a34');
  bx(g, 0.2, 0.06, 0.8, 0.5, 0.2, 0.3, '#a5835a');
  for (const z of [0.7, 0.8, 0.9]) vl(g, 0.2, 0.295, z, 'x', 0.042, 0.46, '#a5a196', { seg: 6, vik: 2, e: KOV });
};
/** Háček jeřábku s motorem z osobáku na řetězu, osa z. */
const montazDil = (g: GB) => {
  tyc(g, [0, 0, 0, 0, -0.56, 0], 0.014, '#c4c0b3', { seg: 4, e: KOV });
  bx(g, 0, -0.62, 0, 0.1, 0.1, 0.07, '#d0a238');
  for (const q of [-1, 1]) tyc(g, [0, -0.6, 0, q * 0.1, -0.76, 0], 0.01, '#8d8b83', { seg: 3 });
  BB(g, 0, -1.02, 0, 0.25, 0.26, 0.36, worn('#7f8f96', 0.2, { s: 4 }), 0.02);
  BB(g, 0, -0.78, 0, 0.17, 0.05, 0.32, '#c2492f', 0.012);
  bx(g, 0, -1.09, 0.02, 0.18, 0.08, 0.28, '#45433e');
  g.push().t(0.02, -0.92, 0.185);
  vl(g, 0, 0, 0.02, 'z', 0.085, 0.04, '#2b2926', { seg: 8, cap: '#8d8b83' });
  g.t(-0.08, 0.11, 0.0);
  vl(g, 0, 0, 0.02, 'z', 0.05, 0.04, '#d0a238', { seg: 7 });
  g.pop();
  tyc(g, [0.13, -0.86, 0.1, 0.18, -0.96, 0.06, 0.17, -1.08, -0.08], 0.03, '#8a4a2a', { seg: 5 });
};
/** Pole: oraná hlína s řádky plodin, část roste ve smaltovaných vanách, nad tím závlaha a strašák v obnošeném kabátě. */
const pole: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40);
  // brázdy podél X: hřbety světlejší a suché, dna tmavá a vlhká
  suse(g, () =>
    patch(
      g,
      5,
      24,
      (u, v) => {
        const k = Math.round(v * 24),
          kr = u < 0.01 || u > 0.99 || k == 0 || k == 24;
        return [lp(-1.46, 1.46, u), kr ? 0.0 : (k % 2 ? 0.14 : 0.03) + 0.03 * (nz(u * 7 + s, k * 1.7) - 0.5), lp(1.46, -1.46, v)];
      },
      (p, u, v) => mx('#4d3726', '#8f6a48', sst(0.03, 0.12, p[1]) * (0.7 + 0.5 * nz(u * 9 + s, v * 20))),
      { flat: true, j: 0.08 }
    )
  );
  const zem = 0.11;
  // vana se smaltem: bílá, uvnitř hlína
  const vana = (x: number, z: number, L: number, f: (g: GB) => void) => {
    g.push().t(x, 0, z);
    const n = 10,
      T = (a: number, k: number, y: number): V3 => {
        const c = Math.cos(a),
          q = Math.sin(a);
        return [Math.sign(c) * Math.abs(c) ** 0.55 * (L / 2) * k, y, Math.sign(q) * Math.abs(q) ** 0.75 * 0.25 * k];
      };
    const rada = (k0: number, y0: number, k1: number, y1: number, c: string, d: string, e: number) => {
      for (let i = 0; i < n; i++) {
        const a = -(i / n) * TAU,
          b = -((i + 1) / n) * TAU;
        q4(g, T(a, k0, y0), T(b, k0, y0), T(b, k1, y1), T(a, k1, y1), c, c, d, d, e);
      }
    };
    rada(0.8, 0.05, 1.03, 0.36, '#a8a596', '#efece2', -0.3);
    suse(g, () => {
      rada(1.03, 0.36, 0.92, 0.35, '#f2efe6', '#c9c5b8', -0.4);
      for (let i = 0; i < n; i++) {
        const a = -(i / n) * TAU,
          b = -((i + 1) / n) * TAU;
        t3(g, [0, 0.35, 0], T(a, 0.92, 0.35), T(b, 0.92, 0.35), '#7a5a40', '#5a4230', '#5a4230');
      }
    });
    // rez u výpusti
    ln(g, [L * 0.3, 0.1, 0.243], [L * 0.31, 0.3, 0.262], 0.05, [0, 0, 1], '#a8643c');
    g.t(0, 0.35, 0);
    f(g);
    g.pop();
  };
  /** Trs obilí: stéblo a klas, natočené ke kameře. */
  const klas = (x: number, z: number, h: number, y = 0) => {
    const q = r.f(-0.07, 0.07),
      w = r.f(-0.05, 0.05),
      c = r.pick(['#f0c05a', '#e8b248', '#f8d47a', '#dda63e']);
    ln(g, [x, y, z], [x + q, y + h * 0.72, z + w], 0.028, [0.25, 0.3, 1], '#b89c4c');
    const A: V3 = [x + q, y + h * 0.66, z + w],
      B: V3 = [x + q * 1.7, y + h, z + w * 1.7];
    ln(g, A, B, 0.095, [0.2, 0.35, 1], c);
  };
  // dvě vany s žitem vzadu, mezi nimi žito rovnou v zemi
  suse(g, () => {
    for (const x of [-0.92, 0.32])
      vana(x, -1.12, 1.06, g => {
        for (let i = 0; i < 15; i++) klas(lp(-0.42, 0.42, i / 14) + r.f(-0.03, 0.03), r.f(-0.15, 0.15), r.f(0.38, 0.5));
        void g;
      });
    for (let i = 0; i < 20; i++)
      klas(lp(-1.36, -0.45, (i % 10) / 9) + r.f(-0.03, 0.03), -0.63 + (i > 9 ? 0.2 : 0) + r.f(-0.05, 0.05), r.f(0.55, 0.74), zem);
  });
  // slunečnice vpravo vzadu
  for (let i = 0; i < 3; i++) {
    const x = 1.27 - (i % 2) * 0.05,
      z = [0.18, -0.52, -0.98][i],
      h = 0.66 + (i % 3) * 0.06;
    tyc(g, [x, 0.08, z, x + 0.02, h, z], 0.014, '#6f8f3a', { seg: 3 });
    for (const [q, y] of [
      [1, 0.3],
      [-1, 0.42]
    ])
      t3(g, [x, y, z], [x + 0.14, y + 0.05, z + 0.12 * q], [x + 0.02, y + 0.14, z + 0.04 * q], '#5f8436', '#7fa548', '#6f9440');
    g.push()
      .t(x + 0.03, h, z + 0.03)
      .ry(0.3)
      .rx(-0.5)
      .s(1.35, 1.35, 1.35);
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * TAU,
        b = a + TAU / 16,
        c = a + TAU / 8;
      t3(
        g,
        [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0],
        [Math.cos(b) * 0.145, Math.sin(b) * 0.145, 0.01],
        [Math.cos(c) * 0.05, Math.sin(c) * 0.05, 0],
        '#d8901c',
        '#f0b830',
        '#d8901c'
      );
    }
    g.t(0, 0, 0.012);
    disc(g, 0.066, '#4a2f1a', { seg: 7, mid: '#6d4a28' });
    g.pop();
  }
  // zelí: rozložené listy a hlávka
  for (let i = 0; i < 9; i++) {
    const x = -1.16 + (i % 5) * 0.55 + (i > 4 ? 0.27 : 0),
      z = i > 4 ? 0.34 : 0.02,
      k = r.f(0.9, 1.15),
      a0 = r() * 6;
    if (Math.abs(x - 0.4) < 0.24 && z < 0.1) continue;
    g.push()
      .t(x, zem - 0.02, z)
      .s(k, k, k);
    for (let j = 0; j < 5; j++) {
      const a = a0 + (j / 5) * TAU,
        P = (q: number, R: number, y: number): V3 => [Math.cos(a + q) * R, y, Math.sin(a + q) * R];
      const c = j % 2 ? '#74a85e' : '#86ba6e';
      q4(g, P(-0.42, 0.06, 0.02), P(0.42, 0.06, 0.02), P(0.5, 0.21, 0.13), P(-0.5, 0.21, 0.13), '#5a8f50', '#5a8f50', c, c);
      t3(g, P(-0.5, 0.21, 0.13), P(0.5, 0.21, 0.13), P(0, 0.27, 0.09), c, c, '#a3c98a');
    }
    g.t(0, 0.1, 0);
    blob(g, 0.12, 0.1, 0.12, '#bfe0a0', { seg: 6, n: 2, s: i, amp: 0.12 });
    g.pop();
  }
  // vana s řepou vpředu a řádek mrkve
  const nat = (x: number, z: number, y: number, h: number, c: Cl, k: Cl, m: number) => {
    const a0 = r() * 6;
    for (let j = 0; j < m; j++) {
      const a = a0 + (j / m) * TAU,
        c0 = Math.cos(a),
        q = Math.sin(a),
        R = h * 0.55;
      t3(
        g,
        [x + q * 0.02, y, z - c0 * 0.02],
        [x - q * 0.02, y, z + c0 * 0.02],
        [x + c0 * R * 0.7 - q * 0.08, y + h * 0.75, z + q * R * 0.7 + c0 * 0.08],
        k,
        k,
        c
      );
      t3(
        g,
        [x + q * 0.02, y, z - c0 * 0.02],
        [x + c0 * R * 0.7 - q * 0.08, y + h * 0.75, z + q * R * 0.7 + c0 * 0.08],
        [x + c0 * R * 1.2 + q * 0.06, y + h * 0.82, z + q * R * 1.2 - c0 * 0.04],
        k,
        c,
        dk(c, 1.25)
      );
    }
  };
  suse(g, () => {
    vana(-0.72, 1.06, 1.16, g => {
      for (let i = 0; i < 6; i++) {
        const x = lp(-0.45, 0.45, i / 5),
          z = i % 2 ? 0.07 : -0.07;
        g.at(x, 0, z, g =>
          g.lathe(
            [
              [0.07, 0],
              [0.05, 0.05],
              [0, 0.06]
            ],
            hx('#a8325a'),
            { seg: 5, ao: 0 },
            false
          )
        );
        nat(x, z, 0.03, 0.32, '#6fb054', '#b03a5a', 4);
      }
    });
    for (let i = 0; i < 7; i++) {
      const x = 0.12 + i * 0.19,
        z = 0.94 + r.f(-0.02, 0.02);
      g.at(x, zem - 0.02, z, g =>
        g.lathe(
          [
            [0.05, 0],
            [0.045, 0.06],
            [0, 0.07]
          ],
          hx('#e07a2a'),
          { seg: 5, ao: 0 },
          false
        )
      );
      nat(x, z, zem + 0.03, 0.34, '#84c456', '#5f9440', 3);
    }
  });
  // závlaha: hlavní trubka na stojáncích podél levého okraje a dvě větve s tryskami
  const T = '#5f98b8';
  tyc(g, [-1.4, 0.0, 1.4, -1.4, 0.5, 1.4, -1.4, 0.5, -0.24], 0.034, T, { seg: 5 });
  for (const z of [0.64, -0.24]) {
    tyc(g, [-1.4, 0.5, z, 1.36, 0.5, z], 0.028, T, { seg: 4, cap: true });
    for (const x of [0.45, 1.34]) tyc(g, [x, 0.02, z, x, 0.5, z], 0.018, '#8a6c48', { seg: 3 });
    for (const x of [-0.95, -0.02, 0.9]) {
      tyc(g, [x, 0.52, z, x, 0.62, z], 0.02, MOSAZ, { seg: 3 });
      tyc(g, [x - 0.06, 0.64, z, x + 0.06, 0.64, z], 0.028, '#d0a238', { seg: 3, cap: true });
    }
  }
  g.push().t(-1.36, 0.36, 1.42);
  kolecko(g, 0.1, '#c23a2c', 8);
  g.pop();
  // strašák: kůl, kabát bez knoflíků a výložek, pytel místo hlavy, ušanka
  g.push().t(0.4, 0, -0.34).ry(0.42);
  tyc(g, [0, 0.04, 0, 0, 1.3, 0], 0.03, '#8a6c48', { seg: 4 });
  tyc(g, [-0.62, 1.08, 0.02, 0.62, 1.14, 0.0], 0.022, '#9c7a50', { seg: 4, cap: true });
  const K0 = worn('#7d97b4', 0.12, { s, dirt: 0.3 });
  {
    const P: [number, number, number][] = [
        [0.42, 0.34, 0.26],
        [0.6, 0.27, 0.2],
        [0.82, 0.19, 0.14],
        [1.06, 0.22, 0.13],
        [1.22, 0.08, 0.06]
      ],
      n = 8;
    for (let k = 0; k < P.length - 1; k++)
      patch(
        g,
        n,
        1,
        (u, v) => {
          const [y, a, b] = P[k + v],
            q = -u * TAU + 0.2;
          return [Math.cos(q) * a, y - (k + v == 0 && Math.round(u * n) % 2 ? 0.07 : 0), Math.sin(q) * b];
        },
        K0,
        { wrap: true, j: 0.06 }
      );
    // opasek z provazu, klopy, záplata
    rot(
      g.push().s(1, 1, 0.75),
      [
        [0.205, 0.79],
        [0.205, 0.84]
      ],
      '#c9a36c',
      { seg: 8 }
    );
    g.pop();
    ln(g, [0.01, 0.46, 0.262], [0.0, 1.16, 0.115], 0.02, [0, 0, 1], '#3a4552');
    q4(g, [-0.16, 0.56, 0.19], [-0.05, 0.54, 0.222], [-0.045, 0.67, 0.19], [-0.15, 0.68, 0.16], '#a8543a');
    for (const q of [-1, 1]) {
      const B: V3 = [q * 0.56, 1.11, 0.0];
      pipe(g, [[q * 0.12, 1.1, 0.0], B], [0.09, 0.095], K0, { seg: 6 });
      ln(g, [q * 0.5, 1.02, 0.02], [q * 0.52, 0.84, 0.02], 0.1, [0, 0, 1], dk('#7d97b4', 0.7));
      for (let i = 0; i < 4; i++)
        ln(
          g,
          [q * 0.55, 1.1 + (i - 1.5) * 0.03, 0.01],
          [q * 0.72, 1.06 + (i - 1.5) * 0.07, 0.02 * i],
          0.022,
          [0, 0.2, 1],
          i % 2 ? '#e0bc62' : '#c9a040'
        );
    }
    // hlava z pytle s namalovaným obličejem
    g.push().t(0, 1.2, 0.01);
    rot(
      g,
      [
        [0.05, 0],
        [0.12, 0.06],
        [0.125, 0.18],
        [0.08, 0.26]
      ],
      '#d2b88a',
      { seg: 7 }
    );
    for (const q of [-1, 1]) {
      g.push().t(q * 0.045, 0.15, 0.125);
      disc(g, 0.022, '#2b2018', { seg: 4 });
      g.pop();
    }
    ln(g, [-0.05, 0.08, 0.122], [0.05, 0.09, 0.122], 0.016, [0, 0, 1], '#8a2a1c');
    // ušanka s jednou klapkou dolů
    rot(
      g.push().t(0, 0.19, -0.01),
      [
        [0.155, 0],
        [0.165, 0.09],
        [0.125, 0.1],
        [0, 0.2]
      ],
      p => (p[1] < 0.095 ? dk('#8a6a48', 0.9 + 0.3 * nz(p[0] * 30, p[2] * 30)) : dk('#5c5a42', 1)),
      { seg: 7 }
    );
    g.pop();
    bx(g, -0.155, 0.02, 0, 0.035, 0.2, 0.11, '#7d5f40', { rz: -0.15 });
    bx(g, 0.2, 0.2, 0, 0.16, 0.03, 0.1, '#7d5f40', { rz: 0.35 });
    g.pop();
  }
  // lucerna v rukávu a vrána na druhém rameni
  tyc(g, [-0.6, 1.08, 0.02, -0.6, 0.98, 0.04], 0.008, '#2b2926', { seg: 3 });
  g.at(-0.6, 0.76, 0.04, g => {
    vl(g, 0, 0.02, 0, 'y', 0.06, 0.04, '#8a3527', { seg: 6 });
    vl(g, 0, 0.1, 0, 'y', 0.05, 0.12, on ? TEPLO : '#8a9a9a', { seg: 6, e: on ? 2.1 : SKLO });
    vl(g, 0, 0.18, 0, 'y', 0.065, 0.05, '#8a3527', { seg: 6, R1: 0.03 });
  });
  g.push().t(0.42, 1.17, 0.0).ry(0.6);
  g.push().rx(-0.35);
  blob(g, 0.055, 0.06, 0.11, '#2b2c33', { seg: 5, n: 2, s: 2, amp: 0.05 });
  g.pop();
  g.at(0, 0.08, 0.09, g => blob(g, 0.04, 0.04, 0.045, '#33343c', { seg: 4, n: 2, s: 1, amp: 0.05 }));
  t3(g, [-0.012, 0.1, 0.12], [0.012, 0.1, 0.12], [0, 0.085, 0.19], '#a59a84');
  t3(g, [-0.035, 0.03, -0.08], [0.035, 0.03, -0.08], [0, -0.03, -0.2], '#23242a');
  g.pop();
  g.pop();
  // když jede závlaha, z trysek stříká voda
  if (on)
    for (const z of [0.64, -0.24])
      for (const x of [-0.95, -0.02, 0.9])
        for (let i = 0; i < 10; i++) {
          // kapky: krátké čárky na parabolách
          const q = i % 2 ? 1 : -1,
            v = 0.14 + 0.035 * (i % 5),
            t = 0.25 + ((i * 0.37) % 0.75),
            F = (t: number): V3 => [x + q * (0.05 + v * t * 1.3), 0.66 + 0.42 * t - 0.62 * t * t, z + (((i * 7) % 5) - 2) * 0.05 * t],
            A = F(t),
            B = F(t + 0.16);
          t3(g, [A[0], A[1] + 0.012, A[2]], [A[0], A[1] - 0.012, A[2]], B, '#dff0f8', '#bcdcec', dk('#bcdcec', 0.5), 0.3);
        }
};
/** Mlýn: cihlová věžička se šindelovou střechou a zdvihákem na pytle, před ní mlýnské kameny s násypkou. */
const mlyn: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    D = fosna('#9c7a50', 1, s);
  deska(
    g,
    1.94,
    1.94,
    0.06,
    p =>
      mx(
        dk('#857c6c', 0.8 + 0.4 * nz(p[0] * 3 + s, p[2] * 3)),
        '#e6e0d0',
        0.75 * sst(0.75, 0.2, Math.hypot(p[0] - 0.35, p[2] - 0.62)) * nz2(p[0] * 5 + s, p[2] * 5)
      ),
    7
  );
  // věžička: zdivo na omítce, okno, dvířka
  const cx = -0.22,
    cz = -0.52,
    w = 1.36,
    d = 0.8,
    h = 2.0,
    pal: Cl[] = ['#b5674a', '#a85a3f', '#c07a58', '#9c5038'];
  g.push().t(cx, 0.06, cz);
  strana(g, 0, d / 2, g =>
    zdivo(g, w, h, 6, 16, {
      pal,
      soot: (x, y) => 0.4 * nz(x * 2 + s, y * 2) * sst(0.6, 0, y),
      hole: (x, y) => x > 0.06 && x < 0.46 && y > 1.12 && y < 1.62
    })
  );
  strana(g, 1, w / 2, g => zdivo(g, d, h, 4, 16, { pal, soot: (x, y) => 0.4 * nz(x * 2 + s + 9, y * 2) * sst(0.6, 0, y) }));
  strana(g, 2, d / 2, g => zdivo(g, w, h, 6, 8, { pal }));
  strana(g, 3, w / 2, g => zdivo(g, d, h, 4, 8, { pal }));
  // okno s rámem
  g.push().t(0.265, 1.12, d / 2);
  q4(
    g,
    [-0.2, 0, -0.05],
    [0.2, 0, -0.05],
    [0.2, 0.5, -0.05],
    [-0.2, 0.5, -0.05],
    on ? TEPLO : '#33444a',
    undefined,
    undefined,
    undefined,
    on ? 1.5 : SKLO
  );
  for (const x of [-0.21, 0, 0.21]) bx(g, x, -0.02, 0, x ? 0.05 : 0.03, 0.54, x ? 0.05 : 0.02, '#e0d8c2');
  for (const y of [-0.03, 0.24, 0.5]) bx(g, 0, y, 0, 0.47, y == 0.24 ? 0.03 : 0.05, 0.05, '#e0d8c2');
  g.pop();
  g.pop();
  // střecha: šindele ve čtyřech řadách, štíty z prken
  {
    const x0 = cx - w / 2 - 0.12,
      x1 = cx + w / 2 + 0.14,
      ye = 2.05,
      yr = 2.95,
      zr = cz,
      zo = d / 2 + 0.2,
      n = 11,
      m = 4;
    for (const q of [1, -1])
      for (let k = 0; k < m; k++)
        for (let i = 0; i < n; i++) {
          const a = lp(x0, x1, i / n) + (k % 2 && i ? (x1 - x0) / n / 2 : 0),
            b = Math.min(x1, lp(x0, x1, (i + 1) / n) + (k % 2 ? (x1 - x0) / n / 2 : 0));
          if (b - a < 0.02) continue;
          const t0 = k / m,
            t1 = (k + 1) / m + 0.05,
            P = (x: number, t: number, e: number): V3 => [x, lp(ye, yr, Math.min(1, t)) + e, zr + q * lp(zo, 0, Math.min(1, t))],
            c = dk(r.pick(['#8a5f42', '#7d5a40', '#9c6e4a', '#6d5442']), r.f(0.85, 1.15)),
            dn = -r.f(0, 0.03);
          q > 0
            ? q4(
                g,
                P(a + 0.006, t0 + dn, 0.045),
                P(b - 0.006, t0 + dn, 0.045),
                P(b - 0.006, t1, 0.01),
                P(a + 0.006, t1, 0.01),
                c,
                c,
                dk(c, 0.7),
                dk(c, 0.7)
              )
            : q4(
                g,
                P(b - 0.006, t0 + dn, 0.045),
                P(a + 0.006, t0 + dn, 0.045),
                P(a + 0.006, t1, 0.01),
                P(b - 0.006, t1, 0.01),
                c,
                c,
                dk(c, 0.7),
                dk(c, 0.7)
              );
        }
    bx(g, (x0 + x1) / 2, yr - 0.01, zr, x1 - x0, 0.06, 0.12, '#6d4e34');
    for (const q of [-1, 1]) {
      const x = q > 0 ? cx + w / 2 : cx - w / 2;
      for (let i = 0; i < 6; i++) {
        const za = lp(-d / 2, d / 2, i / 6),
          zb = lp(-d / 2, d / 2, (i + 1) / 6),
          Y = (z: number) => lp(yr - 0.02, ye + 0.3, Math.abs(z) / (d / 2)),
          c = dk('#b8945f', r.f(0.82, 1.14)),
          A: V3 = [x, 2.05, cz + za],
          B: V3 = [x, 2.05, cz + zb - 0.01],
          C: V3 = [x, Y(zb), cz + zb - 0.01],
          E: V3 = [x, Y(za), cz + za];
        q > 0 ? q4(g, B, A, E, C, c) : q4(g, A, B, C, E, c);
      }
    }
    // krokve pod přesahem
    for (const x of [x0 + 0.05, x1 - 0.05])
      for (const q of [-1, 1]) ln(g, [x, ye - 0.03, zr + q * zo], [x, yr - 0.03, zr], 0.07, [x > 0 ? 1 : -1, 0, 0], '#7d5a3a');
  }
  // zdvihák na pravém štítu: trám, kladka, pytel na laně
  {
    const x = cx + w / 2;
    tram(g, [x - 0.1, 2.6, cz], [x + 0.44, 2.6, cz], 0.045, D);
    tram(g, [x, 2.3, cz], [x + 0.3, 2.58, cz], 0.03, D);
    vl(g, x + 0.34, 2.5, cz, 'z', 0.075, 0.05, '#77736a', { seg: 8, vik: 2, cap: '#a5a196' });
    tyc(g, [x + 0.4, 2.5, cz, x + 0.4, 1.52, cz], 0.012, '#c9a36c', { seg: 3 });
    g.push().t(x + 0.39, 1.1, cz);
    rot(
      g,
      [
        [0, 0],
        [0.13, 0.03],
        [0.15, 0.18],
        [0.11, 0.33],
        [0.035, 0.38],
        [0.06, 0.44]
      ],
      p => dk('#ddd6c4', 0.82 + 0.3 * nz(p[0] * 9, p[1] * 6, p[2] * 9)),
      { seg: 7 }
    );
    g.pop();
    // dvířka pod štítem
    BB(g, x + 0.015, 1.18, cz - 0.02, 0.03, 0.56, 0.4, fosna('#7f9a72', 1, s), 0.008);
  }
  // sokl kamenů: osmiboká bedna z trámků, spodní kámen, kolem plechový lub na mouku
  const mx1 = -0.2,
    mz = 0.44;
  g.push().t(mx1, 0.06, mz);
  rot(
    g,
    [
      [0.46, 0],
      [0.46, 0.5],
      [0.56, 0.52],
      [0.56, 0.62],
      [0.48, 0.63]
    ],
    p => dk(p[1] < 0.51 ? '#a5835a' : '#8a6b48', 0.78 + 0.44 * nz(Math.atan2(p[0], p[2]) * 5 + s, 1.3)),
    { seg: 10 }
  );
  suse(g, () =>
    rot(
      g,
      [
        [0.54, 0.6],
        [0.4, 0.61]
      ],
      '#ece6d6',
      { seg: 10 }
    )
  );
  rot(
    g,
    [
      [0.46, 0.56],
      [0.46, 0.72],
      [0.1, 0.725]
    ],
    p => dk('#a5a092', 0.8 + 0.36 * nz(p[0] * 9, p[2] * 9, p[1] * 9)),
    { seg: 12 }
  );
  g.pop();
  // násypka na čtyřech nohách, zlaté zrno
  {
    const X = mx1,
      Z = mz - 0.06,
      yA = 1.18,
      yB = 1.56,
      A = 0.25,
      a = 0.07;
    for (const q of [-1, 1]) for (const k of [-1, 1]) tyc(g, [X + q * 0.44, 0.68, Z + k * 0.4, X + q * 0.23, 1.5, Z + k * 0.23], 0.024, D);
    for (let q = 0; q < 4; q++)
      g.at(X, 0, Z, g =>
        strana(g, q, 0, g => {
          q4(g, [-a, yA, a], [a, yA, a], [A, yB, A], [-A, yB, A], '#8a6b48', '#8a6b48', '#c49a66', '#c49a66');
          ln(g, [-A - 0.02, yB, A + 0.012], [A + 0.02, yB, A + 0.012], 0.05, [0, 0, 1], '#7d5a3a');
        })
      );
    suse(g, () =>
      g.at(X, yB - 0.08, Z, g => mound(g, 0.21, 0.21, 0.13, p => dk('#e0a838', 0.8 + 0.45 * nz(p[0] * 20, p[2] * 20)), { seg: 8, n: 2, s }))
    );
    tyc(g, [X, yA + 0.02, Z, X, 0.98, Z + 0.02], 0.05, '#8a6b48', { seg: 5 });
  }
  // moučný skluz k pásu a pytle
  g.push()
    .t(mx1 + 0.4, 0, mz + 0.16)
    .ry(1.0);
  zlab(g, 0, 0.2, 0.06, 0.58, 0.4, 0.4, '#c9a36c', 0.06);
  suse(g, () => pn(g, [-0.07, 0.41, 0.4], [0.07, 0.41, 0.4], [0.06, 0.6, 0.06], [-0.06, 0.6, 0.06], 1, 2, '#f2eee2'));
  g.pop();
  suse(g, () => {
    g.at(0.52, 0.06, 0.78, g => {
      rot(
        g,
        [
          [0.13, 0],
          [0.17, 0.06],
          [0.165, 0.24],
          [0.18, 0.31],
          [0.15, 0.31]
        ],
        p => dk('#d8d0bc', 0.85 + 0.25 * nz(p[0] * 9, p[1] * 8, p[2] * 9)),
        { seg: 8 }
      );
      g.at(0, 0.24, 0, g => mound(g, 0.16, 0.16, 0.1, '#f6f3ea', { seg: 7, n: 2, s }));
    });
  });
  for (const [x, z, a, k] of [
    [0.72, 0.1, 0.05, 0],
    [0.72, 0.38, -0.08, 0],
    [0.72, 0.22, 0.1, 1]
  ]) {
    g.push()
      .t(x, 0.06 + k * 0.2, z)
      .ry(a);
    pytel(g, r, 0.46, 0.22, 0.27, k ? '#e6e0d0' : '#d8d0bc', 5);
    if (k) {
      g.t(0, 0.09, 0.138);
      txt(g, 'МУКА', 0.1, '#8a3527', { t: 0.02 });
    }
    g.pop();
  }
  // řemen z věžičky na kámen, lampa u okna
  bx(g, mx1 - 0.02, 1.0, cz + d / 2 + 0.03, 0.16, 0.16, 0.06, LITINA);
  tyc(g, [-0.78, 1.72, cz + d / 2, -0.78, 1.8, cz + d / 2 + 0.24, -0.76, 1.74, cz + d / 2 + 0.33, -0.76, 1.61, cz + d / 2 + 0.36], 0.013, '#3b3a36', {
    seg: 3
  });
  lampa(g, -0.76, 1.52, cz + d / 2 + 0.36, 0.14, '#4f6a58', on);
};
/** Běhoun: horní mlýnský kámen s obručemi, osa y. */
const mlynDil = (g: GB) => {
  const C = (p: V3) => dk('#c4bdac', 0.82 + 0.34 * nz(p[0] * 7, p[2] * 7, p[1] * 7));
  rot(
    g,
    [
      [0.47, -0.09],
      [0.48, -0.03],
      [0.48, 0.07],
      [0.44, 0.1],
      [0.12, 0.12],
      [0.1, 0.02]
    ],
    p => (Math.hypot(p[0], p[2]) < 0.11 && p[1] < 0.1 ? dk('#2b2620', 1) : C(p)),
    { seg: 14 }
  );
  for (const y of [-0.05, 0.04])
    rot(
      g,
      [
        [0.483, y - 0.018],
        [0.492, y],
        [0.483, y + 0.018]
      ],
      '#7a4a32',
      { seg: 14 }
    );
  // rýhy, prach od mouky a železný křížek
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    ln(g, [Math.cos(a) * 0.14, 0.123, Math.sin(a) * 0.14], [Math.cos(a + 0.35) * 0.43, 0.106, Math.sin(a + 0.35) * 0.43], 0.03, [0, 1, 0], '#7d7667');
  }
  suse(g, () => ln(g, [-0.13, 0.13, 0], [0.13, 0.13, 0], 0.05, [0, 1, 0], '#4d4a44'));
};
/** Plechovka se štítkem: tělo, papírový pruh, lesklé víčko. */
const plechovka = (g: GB, R: number, h: number, c: Cl, o: { seg?: number; vicko?: boolean } = {}) => {
  const seg = o.seg ?? 8;
  g.lathe(
    [
      [R, 0],
      [R, h * 0.16]
    ],
    hx('#b9b7ad'),
    { seg, ao: 0, e: -0.3 },
    false
  );
  g.lathe(
    [
      [R * 1.02, h * 0.16],
      [R * 1.02, h * 0.82]
    ],
    hx(c),
    { seg, ao: 0.1 },
    false
  );
  g.lathe(
    [
      [R, h * 0.82],
      [R, h],
      [0, h * 0.97]
    ],
    hx(o.vicko === false ? '#8a5a3a' : '#d8d6ca'),
    { seg, ao: 0, e: o.vicko === false ? 0 : -0.35 },
    false
  );
};
const STITKY = ['#c2392a', '#e0b43c', '#3d7a9a', '#c2392a', '#5f9a52', '#e0b43c'];
/** Konzervárna: vzadu parní kotel s budíky, uprostřed točna s plechovkami pod zavíračkou, vpředu hotové konzervy. */
const konzervarna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    K0 = worn('#e0d8c0', 0.18, { s, dirt: 0.22 }),
    C = worn('#b8402c', 0.16, { s: s + 4, dirt: 0.2 });
  // kachličková podlaha
  for (let q = 0; q < 4; q++) strana(g, q, 0.97, g => q4(g, [-0.97, 0, 0], [0.97, 0, 0], [0.97, 0.06, 0], [-0.97, 0.06, 0], '#6d6a60'));
  tiles(
    g,
    6,
    6,
    (u, v) => [lp(-0.97, 0.97, u), 0.06, lp(0.97, -0.97, v)],
    (i, k) => dk((i + k) % 2 ? '#c9c4b2' : '#8fa8a2', 0.82 + 0.3 * nz(i * 1.7 + s, k * 1.9))
  );
  // kotel na topeništi: cihly, žár, plášť s obručemi, víko s maticemi, pojistka
  const kx = -0.5,
    kz = -0.48;
  g.at(kx, 0.06, kz, g => {
    skruz(g, 0.44, 0.44, 0.42, 12, 4, { pal: ['#b0603f', '#a35538', '#bd7050'], hole: (a, y) => Math.abs(a - 1.1) < 0.36 && y > 0.1 && y < 0.32 });
    g.push().ry(PI / 2 - 1.1);
    q4(
      g,
      [-0.17, 0.08, 0.36],
      [0.17, 0.08, 0.36],
      [0.17, 0.34, 0.36],
      [-0.17, 0.34, 0.36],
      on ? TAV : TMA,
      on ? TAV : TMA,
      on ? ZAR : TMA,
      on ? ZAR : TMA,
      on ? 2 : 0
    );
    for (const x of [-0.08, 0.02, 0.11]) bx(g, x, 0.08, 0.4, 0.025, 0.26, 0.02, '#2b2926');
    g.pop();
    rot(
      g,
      [
        [0.46, 0.42],
        [0.46, 0.46],
        [0.42, 0.47],
        [0.42, 1.16],
        [0.46, 1.17],
        [0.46, 1.25],
        [0.4, 1.27],
        [0.3, 1.42],
        [0.12, 1.5],
        [0, 1.51]
      ],
      p => (p[1] > 1.16 || p[1] < 0.465 ? C(p) : K0(p)),
      { seg: 12, e: -0.16 }
    );
    for (const y of [0.66, 0.95])
      rot(
        g,
        [
          [0.42, y],
          [0.437, y + 0.027],
          [0.42, y + 0.055]
        ],
        MOSAZ,
        { seg: 12, e: KOV }
      );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      bx(g, Math.cos(a) * 0.43, 1.25, Math.sin(a) * 0.43, 0.045, 0.045, 0.045, '#d0a238', { ry: -a });
    }
    // pojistný ventil s kouřkem a páka
    vl(g, 0, 1.56, 0, 'y', 0.05, 0.14, MOSAZ, { seg: 7, e: KOV });
    vl(g, 0, 1.68, 0, 'y', 0.075, 0.09, '#b03a28', { seg: 7 });
    tyc(g, [-0.02, 1.6, 0, -0.34, 1.64, 0.02], 0.014, '#8d8b83', { seg: 4 });
    vl(g, -0.32, 1.58, 0.02, 'y', 0.05, 0.08, '#45433e', { seg: 6 });
  });
  // budíky a vodoznak na kotli, natočené ke kameře
  g.push().t(kx, 0, kz).ry(0.62);
  budik(g, -0.13, 1.08, 0.43, 0.13, 1.7, on ? 0.45 : 0);
  budik(g, 0.17, 0.98, 0.42, 0.09, 0.7, on ? 0.45 : 0);
  tyc(g, [0.02, 0.58, 0.43, 0.02, 0.86, 0.43], 0.022, on ? '#7fb8c8' : '#5a7a82', { seg: 5, e: -0.7 });
  g.pop();
  // parní trubka do zavíračky s červeným kolem
  hadice(g, [kx + 0.3, 1.36, kz, -0.02, 1.62, -0.52, 0.34, 1.66, -0.5, 0.56, 1.5, -0.46], 6, 0.042, '#b8693a', { seg: 6, e: KOV });
  g.push().t(0.14, 1.65, -0.45);
  kolecko(g, 0.11, '#c23a2c', 8);
  g.pop();
  // zavíračka: litinový stojan, hlava s přítlakem nad točnou, setrvačník
  const zx = 0.6,
    zz = -0.42,
    Z = worn('#5f8a7a', 0.16, { s: s + 8 });
  BB(g, zx, 0.06, zz, 0.42, 0.2, 0.42, Z, 0.02);
  BB(g, zx, 0.26, zz, 0.24, 1.08, 0.24, Z, 0.025);
  BB(g, zx - 0.13, 1.26, zz + 0.19, 0.3, 0.24, 0.62, Z, 0.03);
  vl(g, zx - 0.2, 1.17, 0.02, 'y', 0.06, 0.22, '#c4c0b3', { seg: 7, e: KOV });
  vl(g, zx - 0.2, 1.05, 0.02, 'y', 0.105, 0.06, '#8d8b83', { seg: 9, vik: 2, e: KOV });
  g.push()
    .t(zx + 0.15, 1.1, zz)
    .ry(PI / 2);
  kolecko(g, 0.26, '#c23a2c', 11, 3);
  g.pop();
  vl(g, zx + 0.12, 1.1, zz, 'x', 0.03, 0.12, '#8d8b83', { seg: 5 });
  g.push().t(zx - 0.13, 1.33, zz + 0.503);
  q4(g, [-0.11, 0, 0], [0.11, 0, 0], [0.11, 0.12, 0], [-0.11, 0.12, 0], '#e0d8c0');
  g.pop();
  kontrolka(g, zx - 0.18, 1.365, zz + 0.51, on);
  kontrolka(g, zx - 0.08, 1.365, zz + 0.51, on, RUDE, 0.05, '#4a2a22');
  // podstavec točny
  const tx = 0.14,
    tz = 0.24;
  g.at(tx, 0.06, tz, g =>
    rot(
      g,
      [
        [0.3, 0],
        [0.28, 0.06],
        [0.13, 0.1],
        [0.12, 0.56],
        [0.26, 0.62]
      ],
      Z,
      { seg: 9 }
    )
  );
  // vpředu stolek s hotovými konzervami, naskládané do pyramidy, skluz k pásu
  g.push().t(-0.4, 0, 0.68);
  for (const x of [-0.46, 0.46]) for (const z of [-0.17, 0.17]) bx(g, x, 0.06, z, 0.05, 0.28, 0.05, '#7d5a3a');
  BB(g, 0, 0.32, 0, 1.06, 0.05, 0.46, '#b8945f', 0.01);
  let k = 0;
  for (let y = 0; y < 3; y++)
    for (let i = 0; i < 4 - y; i++) {
      g.at(-0.31 + y * 0.105 + i * 0.21, 0.37 + y * 0.2, 0.05, g => plechovka(g, 0.098, 0.2, STITKY[(k++ * 5 + y) % 6], { seg: 6 }));
    }
  g.pop();
  // bedna s rybami a zelím čekajícími na zpracování
  g.push().t(0.66, 0.06, 0.62).ry(-0.12);
  for (const q of [-1, 1]) {
    for (const y of [0.02, 0.15]) bx(g, 0, y, q * 0.24, 0.5, 0.11, 0.03, y > 0.1 ? '#b8945f' : '#a5835a');
    for (const y of [0.02, 0.15]) bx(g, q * 0.25, y, 0, 0.03, 0.11, 0.46, y > 0.1 ? '#a5835a' : '#97703f');
  }
  suse(g, () => {
    q4(g, [-0.24, 0.16, 0.23], [0.24, 0.16, 0.23], [0.24, 0.16, -0.23], [-0.24, 0.16, -0.23], '#3a342c');
    for (let i = 0; i < 6; i++) {
      // ryba: tělo ze dvou trojbokých půlek a ocas
      g.push()
        .t(-0.13 + (i % 3) * 0.13, 0.2 + (i > 2 ? 0.05 : 0), (i > 2 ? 0.05 : -0.03) + r.f(-0.03, 0.03))
        .ry(r.f(-0.25, 0.25) + (i % 2 ? PI : 0));
      const T: V3 = [0, 0, -0.17],
        N: V3 = [0, 0, 0.13],
        L: V3 = [-0.055, 0, -0.03],
        R: V3 = [0.055, 0, -0.03],
        H: V3 = [0, 0.05, -0.02],
        c = '#a9bcc4',
        d = '#5f7884';
      t3(g, L, H, T, c, d, c, -0.5);
      t3(g, H, R, T, d, c, c, -0.5);
      t3(g, N, H, L, c, d, c, -0.5);
      t3(g, N, R, H, c, c, d, -0.5);
      t3(g, [-0.05, 0.015, 0.2], [0.05, 0.015, 0.2], [0, 0.015, 0.1], '#8fa5ae', '#8fa5ae', '#6d828c');
      g.pop();
    }
  });
  g.pop();
  // lampa na stožáru nad zavíračkou
  tyc(g, [0.92, 0.06, -0.9, 0.92, 1.9, -0.9, 0.6, 1.94, -0.66, 0.56, 1.82, -0.6], 0.022, '#77736a', { seg: 4 });
  lampa(g, 0.56, 1.74, -0.6, 0.14, '#3f6f5c', on);
};
/** Točna s otevřenými plechovkami, osa y. */
const konzervarnaDil = (g: GB) => {
  rot(
    g,
    [
      [0.44, -0.05],
      [0.47, -0.04],
      [0.47, 0.0],
      [0.1, 0.012]
    ],
    p => dk('#c4c2b8', 0.86 + 0.24 * nz(p[0] * 6, p[2] * 6)),
    { seg: 14, e: -0.35 }
  );
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    g.at(Math.cos(a) * 0.34, 0.005, Math.sin(a) * 0.34, g => plechovka(g, 0.098, 0.21, STITKY[i % 6], { seg: 6, vicko: i % 3 != 0 }));
  }
  vl(g, 0, 0.08, 0, 'y', 0.09, 0.16, '#b03a28', { seg: 8, R1: 0.05 });
};
/** Větrník: příhradový stožár na patkách, nahoře dynamo z osobáku s kormidlem, dráty do skříňky s bateriemi. */
const vetrnik: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    A = worn('#5f8a7c', 0.2, { s, rust: '#9a5a34', dirt: 0.2 }),
    B = worn('#c2492f', 0.16, { s: s + 3, dirt: 0.15 }),
    y0 = 0.2,
    y1 = 6.0,
    hw = (y: number) => lp(0.72, 0.15, ((y - y0) / (y1 - y0)) ** 0.9),
    N = (i: number, y: number): V3 => {
      const a = (i * PI) / 2 + PI / 4,
        k = hw(y) * Math.SQRT2;
      return [Math.cos(a) * k, y, Math.sin(a) * k];
    };
  // betonová deska a patky
  g.push().ry(PI / 4);
  deska(g, 1.16, 1.16, 0.05, p => dk('#8f897b', 0.8 + 0.4 * nz(p[0] * 4 + s, p[2] * 4)), 3);
  g.pop();
  for (let i = 0; i < 4; i++) {
    const p = N(i, y0);
    BB(g, p[0], 0, p[2], 0.34, 0.2, 0.34, worn('#a5a092', 0.1, { s: s + i }), 0.03);
  }
  // stožár
  const L = [y0, 1.35, 2.4, 3.35, 4.2, 4.95, 5.55, y1];
  for (let k = 0; k < L.length - 1; k++) {
    const c = k > 4 ? B : A,
      a = L[k],
      b = L[k + 1];
    for (let i = 0; i < 4; i++) {
      pipe(g, [N(i, a), N(i, b)], 0.062 - k * 0.0035, c, { seg: 4 });
      pipe(g, [N(i, b), N(i + 1, b)], 0.028, c, { seg: 3 });
      pipe(g, [N(i, a), N(i + 1, b)], 0.021, c, { seg: 3 });
      if (k < 5) pipe(g, [N(i + 1, a), N(i, b)], 0.021, c, { seg: 3 });
    }
  }
  // žebřík na pravé straně, odpočívadlo se zábradlím pod hlavou
  {
    const P = (y: number, q: number): V3 => [hw(y) + 0.03, y, q * 0.11];
    for (const q of [-1, 1]) ln(g, P(0.2, q), P(5.0, q), 0.03, [1, 0.1, 0], '#d8a83c');
    for (let y = 0.45; y < 5; y += 0.3) ln(g, P(y, -1), P(y, 1), 0.03, [1, 0.1, 0], '#d8a83c');
    const y = 5.0,
      w = 0.44;
    bx(g, 0, y, 0, w * 2, 0.04, w * 2, '#8a6c48');
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4,
        b = a + PI / 2,
        k = w * 1.38,
        E: V3 = [Math.cos(a) * k, y, Math.sin(a) * k],
        F: V3 = [Math.cos(b) * k, y, Math.sin(b) * k];
      tyc(g, [...E, E[0], y + 0.42, E[2], F[0], y + 0.42, F[2]], 0.016, '#d8a83c', { seg: 3 });
      tyc(g, [E[0], y + 0.22, E[2], F[0], y + 0.22, F[2]], 0.011, '#d8a83c', { seg: 3 });
    }
  }
  // hlava: točnice, dynamo, kapota, hřídel, kormidlo z dveří osobáku
  const Y = 6.24;
  vl(g, 0, 6.03, 0, 'y', 0.2, 0.1, '#55534c', { seg: 8 });
  BB(g, 0, 6.08, 0.02, 0.32, 0.3, 0.62, worn('#5f8aa5', 0.18, { s: s + 5 }), 0.05);
  vl(g, 0, Y, 0.36, 'z', 0.12, 0.12, '#77736a', { seg: 8, cap: '#45433e' });
  vl(g, 0, Y, -0.34, 'z', 0.1, 0.12, '#45433e', { seg: 7, vik: 2 });
  tyc(g, [0, Y + 0.04, -0.3, 0, Y + 0.1, -0.66], 0.03, A, { seg: 4 });
  g.push()
    .t(0.012, Y + 0.06, -0.97)
    .ry(PI / 2);
  // dveře: spodek plech, nahoře okno, klika; vidět z obou stran
  {
    const D: V2[] = [
        [-0.42, -0.36],
        [0.36, -0.36],
        [0.42, -0.02],
        [0.38, 0.06],
        [0.12, 0.44],
        [-0.38, 0.44],
        [-0.42, 0.06]
      ],
      O: V2[] = [
        [-0.33, 0.1],
        [0.25, 0.1],
        [0.08, 0.37],
        [-0.33, 0.37]
      ],
      c = worn('#d9a53a', 0.2, { s: s + 6 });
    ext(g, D, 0.05, c, '#a5772a', { holes: [O], back: true });
    for (const z of [0.004, -0.054]) {
      ln(g, [-0.41, -0.08, z], [0.4, -0.08, z], 0.03, [0, 0, z > 0 ? 1 : -1], '#d8d2c0');
      ln(g, [-0.32, 0.0, z], [-0.2, 0.0, z], 0.035, [0, 0, z > 0 ? 1 : -1], '#3b3a36');
    }
  }
  g.pop();
  // maják
  g.at(0, 6.38, -0.1, g =>
    g.lathe(
      [
        [0.035, 0],
        [0.05, 0.04],
        [0.04, 0.09],
        [0, 0.11]
      ],
      hx(on ? RUDE : '#5a2a22'),
      { seg: 6, ao: 0, e: on ? 2 : 0 },
      false
    )
  );
  // dráty dolů po noze do skříňky
  {
    const q = N(1, 5.0);
    hadice(
      g,
      [0, 6.05, 0, q[0] * 0.8, 5.7, q[2] * 0.8, q[0] - 0.03, 4.6, q[2] + 0.03, ...N(1, 2.4), -0.6, 1.3, 0.56, -0.5, 0.92, 0.62],
      9,
      0.022,
      '#23211f',
      { seg: 4 }
    );
  }
  // skříňka: baterie ve vaně z ledničky, budík, kontrolka
  g.push().t(-0.18, 0.06, 0.66);
  BB(g, 0, 0, 0, 0.72, 0.62, 0.42, worn('#ded8c6', 0.16, { s: s + 9, dirt: 0.25 }), 0.03);
  bx(g, 0, 0.62, 0, 0.78, 0.04, 0.48, '#5f8aa5');
  budik(g, -0.2, 0.42, 0.215, 0.1, on ? 0.7 : 2.3, on ? 0.5 : 0);
  kontrolka(g, 0.02, 0.42, 0.215, on, ZELENE, 0.07);
  kontrolka(g, 0.14, 0.42, 0.215, false, RUDE, 0.05, '#4a2a22');
  for (let i = 0; i < 3; i++) ln(g, [-0.28, 0.1 + i * 0.05, 0.213], [0.26, 0.1 + i * 0.05, 0.213], 0.022, [0, 0, 1], '#55534c');
  // blesk ve žlutém poli
  g.t(0.23, 0.3, 0.213);
  t3(g, [-0.1, -0.02, 0], [0.1, -0.02, 0], [0, 0.17, 0], '#e0b43c');
  t3(g, [-0.01, 0.0, 0.003], [0.03, 0.07, 0.003], [-0.03, 0.06, 0.003], '#2b2722');
  t3(g, [0.01, 0.13, 0.003], [-0.03, 0.06, 0.003], [0.03, 0.07, 0.003], '#2b2722');
  g.pop();
  // dvě trolejbusové baterie vedle a kabel k pásu
  for (let i = 0; i < 2; i++) {
    BB(g, 0.38 + i * 0.26, 0.05, 0.72, 0.22, 0.26, 0.34, i ? '#3f4a40' : '#4a3a34', 0.015);
    for (const q of [-0.09, 0.09]) vl(g, 0.38 + i * 0.26, 0.34, 0.72 + q, 'y', 0.026, 0.06, q > 0 ? '#c23a2c' : '#8d8b83', { seg: 5 });
  }
  tyc(g, [0.18, 0.5, 0.72, 0.3, 0.52, 0.8, 0.38, 0.38, 0.81], 0.018, '#c23a2c', { seg: 4 });
  tyc(g, [0.38, 0.37, 0.63, 0.5, 0.44, 0.66, 0.64, 0.37, 0.63], 0.018, '#23211f', { seg: 4 });
};
/** Vrtule z ohýbaných plechů, každý list jiný, osa z. */
const vetrnikDil = (g: GB) => {
  const n = 6,
    B = ['#d8d2c0', '#c2492f', '#d8d2c0', '#5f8aa5', '#d8d2c0', '#d9a53a'];
  for (let i = 0; i < n; i++) {
    g.push().rz((i / n) * TAU);
    const c = worn(B[i], 0.2, { s: i * 7, dirt: 0.2 });
    tyc(g, [0, 0.05, 0.02, 0, 0.62, 0.02], 0.02, '#77736a', { seg: 4 });
    patch(
      g,
      2,
      3,
      (u, v) => {
        const y = lp(0.32, 1.36, v),
          w = lp(0.26, 0.5, v) * (v > 0.99 ? 0.86 : 1),
          t = lp(0.62, 0.24, v),
          x = (u - 0.5) * w;
        return [x * Math.cos(t), y, 0.04 + x * Math.sin(t) + 0.03 * (1 - (2 * u - 1) ** 2)];
      },
      c,
      { flat: true, e: -0.15 }
    );
    g.pop();
  }
  // poklice z kola a kužel
  g.push().t(0, 0, 0.05);
  vl(g, 0, 0, 0, 'z', 0.17, 0.07, '#c4c0b3', { seg: 10, vik: 2, e: KOV, cap: '#d8d4c8' });
  vl(g, 0, 0, 0.09, 'z', 0.1, 0.13, '#c23a2c', { seg: 8, R1: 0.02 });
  g.pop();
};
/** Agregát: naftový motor na saních s velkým chladičem, dynamem, tlumičem výfuku a modrým sudem. */
const agregat: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    G = worn('#6f8a52', 0.2, { s, dirt: 0.25 }),
    G2 = worn('#5c7546', 0.24, { s: s + 6, dirt: 0.25 }),
    S = worn('#8d5a3a', 0.2, { s: s + 3 }),
    mx0 = -0.08;
  // saně z traverz: vpředu a vzadu ohnuté nahoru, příčky z pražců
  for (const x of [-0.5, 0.36]) {
    const P: V3[] = [
      [x, 0.3, 0.94],
      [x, 0.1, 0.78],
      [x, 0.08, 0.0],
      [x, 0.1, -0.78],
      [x, 0.3, -0.94]
    ];
    for (let i = 0; i < 4; i++) {
      tram(g, P[i], P[i + 1], 0.055, S);
    }
  }
  for (const z of [-0.6, -0.1, 0.42]) BB(g, mx0, 0.14, z, 1.06, 0.1, 0.16, fosna('#8a6c48', 0, s + z), 0.012);
  tyc(g, [-0.5, 0.3, 0.92, mx0, 0.34, 0.96, 0.36, 0.3, 0.92], 0.026, '#8d8b83', { seg: 4 });
  // dynamo vzadu: válec s žebry a rozvodnou krabicí
  vl(g, mx0, 0.62, -0.62, 'z', 0.33, 0.52, '#5c7546', { seg: 12, vik: 2, cap: '#7f8f6a' });
  for (let i = 0; i < 3; i++)
    (rot(
      g
        .push()
        .t(mx0, 0.62, -0.8 + i * 0.17)
        .rx(PI / 2),
      [
        [0.33, -0.03],
        [0.355, -0.02],
        [0.355, 0.02],
        [0.33, 0.03]
      ],
      '#7f9a62',
      { seg: 12 }
    ),
      g.pop());
  bx(g, mx0, 0.24, -0.62, 0.5, 0.16, 0.4, LITINA);
  // motor: blok, hlava válců s vahadly, sací potrubí, dekly
  BB(g, mx0, 0.24, -0.02, 0.56, 0.5, 0.8, G, 0.03);
  BB(g, mx0, 0.74, -0.02, 0.4, 0.14, 0.76, G2, 0.02);
  for (let i = 0; i < 4; i++) {
    BB(g, mx0, 0.88, -0.29 + i * 0.18, 0.24, 0.11, 0.13, i % 2 ? '#c2492f' : '#b03a28', 0.02);
    vl(g, mx0 + 0.24, 0.8, -0.29 + i * 0.18, 'x', 0.04, 0.12, '#a5a196', { seg: 6 });
  }
  tyc(g, [mx0 + 0.33, 0.8, -0.34, mx0 + 0.33, 0.8, 0.32], 0.055, '#c4bfae', { seg: 6, cap: true });
  for (let i = 0; i < 4; i++) {
    g.push()
      .t(mx0 + 0.284, 0.46, -0.29 + i * 0.18)
      .ry(PI / 2);
    q4(g, [-0.07, -0.1, 0], [0.07, -0.1, 0], [0.07, 0.1, 0], [-0.07, 0.1, 0], '#8fa56e');
    g.pop();
  }
  // olejový filtr a setrvačník mezi motorem a dynamem
  vl(g, mx0 + 0.36, 0.42, -0.36, 'y', 0.07, 0.24, '#d0a238', { seg: 7 });
  vl(g, mx0, 0.62, -0.36, 'z', 0.39, 0.09, '#45433e', { seg: 12, vik: 2, cap: '#5d5a52' });
  // chladič vpředu: mosazný rám, voštiny, kruhový kryt ventilátoru
  const zc = 0.62;
  BB(g, mx0, 0.22, zc, 0.98, 1.06, 0.16, worn('#c79a34', 0.2, { s: s + 8, dirt: 0.25 }), 0.03);
  BB(g, mx0, 1.26, zc, 0.6, 0.09, 0.14, '#b8923a', 0.02);
  vl(g, mx0 + 0.12, 1.38, zc, 'y', 0.06, 0.07, '#8d8b83', { seg: 7 });
  g.push().t(mx0, 0.75, zc + 0.083);
  q4(g, [-0.42, -0.45, 0], [0.42, -0.45, 0], [0.42, 0.44, 0], [-0.42, 0.44, 0], '#2b2824');
  for (let i = 0; i < 9; i++) ln(g, [-0.38 + i * 0.095, -0.44, 0.003], [-0.38 + i * 0.095, 0.43, 0.003], 0.025, [0, 0, 1], '#5a5348');
  g.pop();
  g.push()
    .t(mx0, 0.75, zc + 0.08)
    .rx(PI / 2);
  rot(
    g,
    [
      [0.41, 0],
      [0.45, 0.01],
      [0.45, 0.17],
      [0.41, 0.18],
      [0.4, 0.0]
    ],
    '#d8d2c0',
    { seg: 14 }
  );
  g.pop();
  // ochranný koš: dva pruty přes ventilátor
  for (const a of [0.5, 0.5 + PI / 2])
    ln(
      g,
      [mx0 + Math.cos(a) * 0.43, 0.75 + Math.sin(a) * 0.43, zc + 0.262],
      [mx0 - Math.cos(a) * 0.43, 0.75 - Math.sin(a) * 0.43, zc + 0.262],
      0.024,
      [0, 0, 1],
      '#8d8b83'
    );
  // hadice chladiče
  hadice(g, [mx0 + 0.2, 1.2, zc - 0.08, mx0 + 0.2, 1.2, zc - 0.26, mx0 + 0.12, 1.0, 0.28], 4, 0.05, '#2b2824', { seg: 6 });
  // výfuk: sběrné potrubí, tlumič, komínek s klapkou
  tyc(g, [mx0 - 0.27, 0.8, 0.3, mx0 - 0.4, 0.82, 0.24, mx0 - 0.4, 0.82, -0.42], 0.055, '#a85c36', { seg: 6 });
  for (let i = 0; i < 3; i++) tyc(g, [mx0 - 0.2, 0.8, -0.2 + i * 0.2, mx0 - 0.4, 0.82, -0.2 + i * 0.2], 0.036, '#a85c36', { seg: 5 });
  g.at(mx0 - 0.44, 0.8, -0.5, g => {
    rot(
      g,
      [
        [0.05, 0],
        [0.05, 0.12],
        [0.12, 0.17],
        [0.12, 0.62],
        [0.055, 0.68],
        [0.055, 1.0],
        [0.045, 1.0],
        [0.04, 0.9]
      ],
      p => mx(worn('#9a6a4a', 0.35, { s })(p), SOOT, 0.7 * sst(0.7, 1.0, p[1])),
      { seg: 9 }
    );
    bx(g, 0.02, 1.02, 0, 0.13, 0.018, 0.12, '#45433e', { rz: 0.5 });
  });
  // rozvaděč s budíky a pákou, čelem k +Z vedle chladiče
  g.push().t(0.72, 0.06, 0.34);
  for (const x of [-0.17, 0.17]) bx(g, x, 0, -0.06, 0.05, 0.6, 0.05, '#55534c');
  BB(g, 0, 0.5, 0, 0.46, 0.62, 0.2, worn('#b9b6a8', 0.16, { s: s + 4 }), 0.02);
  for (const [x, a] of [
    [-0.11, 0.8],
    [0.11, 1.5]
  ])
    budik(g, x, 0.94, 0.105, 0.09, on ? a : 2.3, on ? 0.5 : 0);
  kontrolka(g, -0.13, 0.7, 0.11, on, ZELENE, 0.065);
  kontrolka(g, 0.0, 0.7, 0.11, false, RUDE, 0.05, '#4a2a22');
  bx(g, 0.13, 0.66, 0.11, 0.05, 0.18, 0.05, '#c23a2c', { rx: on ? -0.3 : 0.4 });
  g.t(0, 0.555, 0.104);
  txt(g, 'ДЭС', 0.085, '#3b3a36', { t: 0.018 });
  g.pop();
  hadice(g, [0.6, 0.62, 0.28, 0.5, 0.36, 0.0, 0.3, 0.4, -0.4, mx0 + 0.26, 0.6, -0.6], 6, 0.03, '#23211f', { seg: 5 });
  hadice(g, [0.84, 0.62, 0.3, 0.9, 0.2, 0.3, 0.86, 0.1, 0.62, 0.7, 0.05, 0.94], 6, 0.03, '#23211f', { seg: 5 });
  // sud s naftou na kozlíku a hadička k motoru
  g.push().t(0.68, 0.0, -0.52);
  for (const z of [-0.24, 0.24]) {
    tyc(g, [-0.22, 0.0, z, 0.0, 0.36, z, 0.22, 0.0, z], 0.03, '#8a6c48', { seg: 4 });
    bx(g, 0, 0.3, z, 0.42, 0.06, 0.06, '#7d5a3a');
  }
  const M = worn('#3f7aa8', 0.26, { s: s + 7, dirt: 0.2 });
  g.push()
    .t(0, 0.62, 0)
    .rx(PI / 2);
  rot(
    g,
    [
      [0, -0.39],
      [0.27, -0.4],
      [0.27, -0.14],
      [0.285, -0.12],
      [0.27, -0.1],
      [0.27, 0.1],
      [0.285, 0.12],
      [0.27, 0.14],
      [0.27, 0.4],
      [0, 0.39]
    ],
    M,
    { seg: 11 }
  );
  g.pop();
  suse(g, () => vl(g, 0.0, 0.9, 0.12, 'y', 0.05, 0.05, '#c4c0b3', { seg: 6 }));
  tyc(g, [-0.02, 0.46, 0.4, -0.02, 0.44, 0.47, -0.02, 0.36, 0.48], 0.025, MOSAZ, { seg: 5 });
  g.pop();
  hadice(g, [0.66, 0.4, -0.04, 0.5, 0.28, 0.06, 0.3, 0.5, 0.1], 4, 0.016, '#c9a36c', { seg: 4 });
};
/** Ventilátor chladiče, osa z. */
const agregatDil = (g: GB) => {
  for (let i = 0; i < 6; i++) {
    g.push().rz((i / 6) * TAU);
    const c = i % 3 ? '#e0b43c' : '#c23a2c';
    q4(g, [-0.05, 0.06, -0.02], [0.05, 0.06, 0.03], [0.14, 0.37, 0.05], [-0.09, 0.38, -0.04], dk(c, 0.8), dk(c, 0.8), c, c, -0.2);
    g.pop();
  }
  vl(g, 0, 0, 0.02, 'z', 0.09, 0.08, '#8d8b83', { seg: 8, vik: 1, cap: '#c4c0b3' });
};
/** Vodní kolo: velké lopatkové kolo na trámových kozách, vzadu nahoře koryto s vodou, vpředu dynamo na řemen. */
const vodni: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    D = fosna('#97754c', 1, s),
    Dz = fosna('#a5835a', 2, s),
    wx = -0.26,
    wy = 1.2,
    V = (p: V3) => mx('#33586a', '#7fb4c4', nz2(p[0] * 5 + s, p[2] * 5, p[1] * 3));
  // spodní nádrž z fošen, v ní voda; kolem hlína s kamením
  deska(g, 1.94, 1.94, 0.05, p => dk('#6d5f4c', 0.8 + 0.4 * nz(p[0] * 3 + s, p[2] * 3)), 5);
  for (const x of [wx - 0.42, wx + 0.42]) BB(g, x, 0.05, 0, 0.07, 0.34, 1.9, Dz, 0.012);
  for (const z of [-0.92, 0.92]) BB(g, wx, 0.05, z, 0.8, 0.34, 0.07, fosna('#a5835a', 0, s), 0.012);
  suse(g, () => patch(g, 2, 8, (u, v) => [lp(wx - 0.39, wx + 0.39, u), 0.27 + 0.02 * nz(u * 4, v * 14 + s), lp(0.89, -0.89, v)], V, { e: -0.85 }));
  // kozy po obou stranách, ložiska
  for (const q of [-1, 1]) {
    const x = wx + q * 0.52;
    for (const k of [-1, 1]) tram(g, [x, 0.05, k * 0.72], [x, wy + 0.02, k * 0.06], 0.07, D);
    tram(g, [x, 0.52, -0.52], [x, 0.52, 0.52], 0.045, Dz);
    BB(g, x, wy - 0.06, 0, 0.13, 0.16, 0.3, '#6d4e34', 0.02);
    vl(g, x + q * 0.07, wy, 0, 'x', 0.075, 0.04, '#77736a', { seg: 8, vik: 2, cap: '#c4c0b3' });
  }
  // horní koryto na stojkách, z něj padá voda na lopatky
  {
    const y = 2.34,
      z0 = -0.98,
      z1 = -0.12;
    for (const x of [wx - 0.3, wx + 0.3]) {
      tram(g, [x + (x < wx ? -0.18 : 0.18), 0.05, -0.92], [x, y, -0.92], 0.055, D);
      BB(g, x, y, (z0 + z1) / 2, 0.045, 0.22, z1 - z0, Dz, 0.01);
    }
    bx(g, wx, y - 0.03, (z0 + z1) / 2, 0.62, 0.045, z1 - z0, '#8a6c48');
    bx(g, wx, y, z0 + 0.02, 0.6, 0.2, 0.045, '#8a6c48');
    tram(g, [wx - 0.42, y - 0.06, -0.92], [wx + 0.42, y - 0.06, -0.92], 0.045, D);
    for (const q of [-1, 1]) tyc(g, [wx + q * 0.42, 1.9, -0.92, wx + q * 0.3, y - 0.04, -0.3], 0.03, D);
    suse(g, () => {
      patch(g, 2, 4, (u, v) => [lp(wx - 0.27, wx + 0.27, u), y + 0.14, lp(z1, z0 + 0.04, v)], V, { e: -0.85 });
      // přepad: běží = proud vody, stojí = rampouchy
      if (on)
        for (let i = 0; i < 5; i++) {
          // provazce vody různě dlouhé
          const a = wx - 0.26 + i * 0.104,
            b = a + 0.092,
            l = 0.3 + 0.16 * nz(i * 3.1, s),
            c = mx('#4f8ea6', '#a9d2e0', nz(i * 2.3, s + 2));
          for (const [t0, t1] of [
            [0, 0.5],
            [0.5, 1]
          ])
            q4(
              g,
              [a, y + 0.14 - l * t1 * t1, z1 + 0.17 * t1],
              [b, y + 0.14 - l * t1 * t1, z1 + 0.17 * t1],
              [b, y + 0.14 - l * t0 * t0, z1 + 0.17 * t0],
              [a, y + 0.14 - l * t0 * t0, z1 + 0.17 * t0],
              t1 > 0.9 ? '#d8ecf2' : c,
              t1 > 0.9 ? '#d8ecf2' : c,
              c,
              c,
              -0.5
            );
        }
      else
        for (let i = 0; i < 6; i++) {
          const x = wx - 0.23 + i * 0.092,
            l = 0.12 + 0.13 * nz(i * 2.7, s);
          t3(g, [x - 0.028, y + 0.02, z1 + 0.012], [x, y - l, z1 + 0.012], [x + 0.028, y + 0.02, z1 + 0.012], '#d8e8ee', '#a9c8d6', '#d8e8ee', -0.8);
          t3(g, [x - 0.028, y + 0.02, z1 + 0.012], [x + 0.028, y + 0.02, z1 + 0.012], [x, y - l, z1 + 0.012], '#d8e8ee', '#d8e8ee', '#a9c8d6', -0.8);
        }
    });
  }
  // dynamo vpravo vpředu na trámech, řemen z kola, rozvaděč
  const dx = 0.62,
    dy = 0.46,
    dz = 0.52;
  for (const z of [0.3, 0.72]) bx(g, dx, 0.05, z, 0.6, 0.14, 0.1, '#7d5a3a');
  vl(g, dx + 0.06, dy, dz, 'x', 0.23, 0.42, '#5f8a7a', { seg: 11, vik: 2, cap: '#c79a34' });
  for (const x of [-0.08, 0.06, 0.2])
    (g
      .push()
      .t(dx + x, dy, dz)
      .rz(-PI / 2),
      rot(
        g,
        [
          [0.232, -0.02],
          [0.25, 0],
          [0.232, 0.02]
        ],
        '#7fa898',
        { seg: 11 }
      ),
      g.pop());
  bx(g, dx + 0.06, 0.19, dz, 0.4, 0.09, 0.3, LITINA);
  vl(g, dx - 0.23, dy, dz, 'x', 0.1, 0.08, '#8d8b83', { seg: 8, vik: 2 });
  vl(g, wx + 0.66, wy, 0, 'x', 0.3, 0.07, '#b03a28', { seg: 12, vik: 2, cap: '#c9573e' });
  vl(g, wx + 0.56, wy, 0, 'x', 0.05, 0.3, '#77736a', { seg: 6 });
  {
    const X = wx + 0.66,
      a = [wy, 0],
      b = [dy, dz],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    for (const q of [1, -1])
      ln(
        g,
        [X, a[0] + n[0] * 0.305 * q, a[1] + n[1] * 0.305 * q],
        [X, b[0] + n[0] * 0.105 * q, b[1] + n[1] * 0.105 * q],
        0.06,
        [0, n[0] * q, n[1] * q],
        '#4a3a2c'
      );
  }
  // rozvaděč na sloupku s lampou
  bx(g, 0.84, 0.05, -0.56, 0.08, 1.5, 0.08, '#8a6c48');
  g.push().t(0.78, 0.86, -0.48);
  BB(g, 0, 0, 0, 0.3, 0.4, 0.13, worn('#d8d2c0', 0.16, { s: s + 6 }), 0.018);
  budik(g, 0, 0.27, 0.068, 0.095, on ? 0.7 : 2.3, on ? 0.5 : 0);
  kontrolka(g, -0.07, 0.07, 0.07, on, ZELENE, 0.06);
  kontrolka(g, 0.06, 0.07, 0.07, false, RUDE, 0.05, '#4a2a22');
  g.pop();
  tyc(g, [0.84, 1.52, -0.56, 0.84, 1.62, -0.44, 0.8, 1.6, -0.3, 0.8, 1.51, -0.26], 0.014, '#3b3a36', { seg: 3 });
  lampa(g, 0.8, 1.42, -0.26, 0.14, '#8a3527', on);
  hadice(g, [0.8, 0.88, -0.44, 0.9, 0.4, -0.2, 0.92, 0.3, 0.3, 0.86, 0.5, 0.52], 6, 0.022, '#23211f', { seg: 4 });
  // kameny a trs rákosu
  for (const [x, z, k] of [
    [0.42, -0.78, 0.3],
    [0.68, -0.84, 0.22],
    [-0.88, 0.7, 0.2],
    [0.3, 0.84, 0.2]
  ])
    (g
      .push()
      .t(x, 0.03, z)
      .ry(k * 20),
      chunk(g, k, k * 0.7, k * 0.8, dk('#8f8a7e', r.f(0.85, 1.15)), r),
      g.pop());
};
/** Kolo: dva věnce z fošen, osm ramen, šestnáct korečků, osa x. */
const vodniDil = (g: GB) => {
  const R = 0.98,
    Ri = 0.76,
    W = 0.29,
    n = 16,
    P = (a: number, k: number, x: number): V3 => [x, Math.sin(a) * k, Math.cos(a) * k];
  for (const q of [1, -1])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        c = dk(q > 0 ? '#cfa36a' : '#a5835a', 0.82 + 0.36 * nz(i * 2.7, q + 3)),
        x = q * W;
      // boční věnec, vnější hrana
      q > 0 ? q4(g, P(b, Ri, x), P(b, R, x), P(a, R, x), P(a, Ri, x), c) : q4(g, P(a, Ri, x), P(a, R, x), P(b, R, x), P(b, Ri, x), c);
      q > 0
        ? q4(g, P(a, R, x - 0.05), P(b, R, x - 0.05), P(b, Ri, x - 0.05), P(a, Ri, x - 0.05), dk(c, 0.7))
        : q4(g, P(b, R, x + 0.05), P(a, R, x + 0.05), P(a, Ri, x + 0.05), P(b, Ri, x + 0.05), dk(c, 0.7));
      const x0 = q > 0 ? x - 0.05 : x,
        x1 = x0 + 0.05;
      q4(g, P(a, R, x0), P(a, R, x1), P(b, R, x1), P(b, R, x0), dk(c, 0.92));
    }
  // korečky: šikmé prkno a dno
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      c = dk(i % 4 ? '#b8905a' : '#8fa56e', 0.85 + 0.3 * nz(i * 1.9, 7));
    q4(
      g,
      P(a + 0.12, Ri, -W + 0.05),
      P(a + 0.12, Ri, W - 0.05),
      P(a - 0.1, R + 0.015, W - 0.05),
      P(a - 0.1, R + 0.015, -W + 0.05),
      dk(c, 0.7),
      dk(c, 0.7),
      c,
      c
    );
    q4(
      g,
      P(a + 0.12, Ri, -W + 0.05),
      P(a + 0.12 + TAU / n, Ri, -W + 0.05),
      P(a + 0.12 + TAU / n, Ri, W - 0.05),
      P(a + 0.12, Ri, W - 0.05),
      '#6d5234'
    );
  }
  // ramena a hřídel
  for (const q of [1, -1])
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI + 0.2;
      tram(g, P(a, Ri + 0.04, q * (W - 0.02)), P(a + PI, Ri + 0.04, q * (W - 0.02)), 0.04, fosna('#a87f4c', 1, i));
    }
  vl(g, 0, 0, 0, 'x', 0.09, 0.98, '#7d5a3a', { seg: 8, vik: 2, cap: '#c4c0b3' });
  for (const q of [1, -1]) vl(g, q * (W + 0.03), 0, 0, 'x', 0.17, 0.05, '#6d6a60', { seg: 8, vik: 2, e: KOV });
};
/** Akumulátor: skříň z boku trolejbusu, v policích baterie, nahoře velká ručička, izolátory a světlomet jako kontrolka. */
const akumulator: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    K0 = worn('#e6dcbe', 0.16, { s, dirt: 0.2 }),
    M = worn('#3f78a5', 0.18, { s: s + 4, dirt: 0.15 }),
    H = 1.02;
  for (const x of [-0.28, 0.28]) bx(g, x, 0, 0, 0.14, 0.1, 0.92, '#7d5f3f');
  // skříň: záda, boky, strop a dno, vpředu otevřená
  BB(g, 0, 0.1, -0.2, 0.84, H, 0.5, K0, 0.02);
  for (const q of [-1, 1]) {
    bx(g, q * 0.4, 0.1, 0.2, 0.05, H, 0.4, '#d8ceb0');
    g.push()
      .t(q * 0.427, 0, 0)
      .ry((q * PI) / 2);
    const a = q > 0 ? -0.4 : -0.45;
    q4(g, [a, 0.36, 0], [a + 0.85, 0.36, 0], [a + 0.85, 0.62, 0], [a, 0.62, 0], '#3f78a5', undefined, undefined, undefined, -0.15);
    g.pop();
  }
  BB(g, 0, 0.1 + H, -0.03, 0.92, 0.07, 0.88, M, 0.016);
  bx(g, 0, 0.1, 0.21, 0.8, 0.06, 0.4, '#3f78a5');
  bx(g, 0, 0.58, 0.2, 0.76, 0.04, 0.38, '#8a6c48');
  q4(g, [-0.38, 0.16, 0.052], [0.38, 0.16, 0.052], [0.38, 1.1, 0.052], [-0.38, 1.1, 0.052], '#2b2824');
  // baterie: dvě police po čtyřech, na nich svorky a propojky
  for (let k = 0; k < 2; k++) {
    const y = k ? 0.62 : 0.16;
    for (let i = 0; i < 4; i++) {
      const x = -0.282 + i * 0.188;
      bx(g, x, y, 0.2, 0.166, 0.27, 0.3, i % 2 ? '#3d4a42' : '#4d3a33', { top: '#8d8b83' });
      q4(g, [x - 0.06, y + 0.07, 0.352], [x + 0.06, y + 0.07, 0.352], [x + 0.06, y + 0.17, 0.352], [x - 0.06, y + 0.17, 0.352], '#e0b43c');
      for (const q of [-1, 1]) {
        const a = x + q * 0.045,
          c = q > 0 ? '#c23a2c' : '#c4c0b3';
        q4(g, [a - 0.026, y + 0.27, 0.31], [a + 0.026, y + 0.27, 0.31], [a + 0.026, y + 0.32, 0.3], [a - 0.026, y + 0.32, 0.3], c);
        q4(g, [a - 0.026, y + 0.32, 0.3], [a + 0.026, y + 0.32, 0.3], [a + 0.026, y + 0.32, 0.24], [a - 0.026, y + 0.32, 0.24], c);
      }
      if (i < 3) ln(g, [x + 0.045, y + 0.325, 0.28], [x + 0.143, y + 0.325, 0.28], 0.03, [0, 0.8, 0.6], MED, KOV);
    }
  }
  // ukazatel: šikmý pultík s velkým budíkem
  g.push()
    .t(0.14, H + 0.17, 0.1)
    .ry(0.35);
  BB(g, 0, 0, -0.06, 0.44, 0.38, 0.16, K0, 0.02);
  budik(g, 0, 0.2, 0.024, 0.165, on ? 0.6 : 2.5, on ? 0.6 : 0);
  g.pop();
  // světlomet z trolejbusu: svítí zeleně, když se nabíjí
  g.push()
    .t(-0.27, H + 0.31, 0.2)
    .ry(0.3)
    .rx(-0.15);
  vl(g, 0, 0, -0.05, 'z', 0.1, 0.12, '#8d8b83', { seg: 9, R1: 0.14, vik: 0, e: KOV });
  g.t(0, 0, 0.012);
  disc(g, 0.14, '#d8d4c8', { seg: 9 });
  g.t(0, 0, 0.004);
  disc(g, 0.115, on ? dk('#4fb040', 0.4) : '#4f6a5a', { seg: 9, mid: on ? dk('#9af07a', 0.4) : '#7f9a88', e: on ? 1.25 : SKLO });
  g.pop();
  bx(g, -0.27, H + 0.17, 0.12, 0.05, 0.1, 0.05, '#55534c');
  // izolátory vzadu a silné kabely
  for (let i = 0; i < 3; i++) {
    g.at(-0.28 + i * 0.28, H + 0.17, -0.32, g =>
      rot(
        g,
        [
          [0.06, 0],
          [0.035, 0.05],
          [0.06, 0.08],
          [0.035, 0.13],
          [0, 0.19]
        ],
        '#e6e0d0',
        { seg: 6, e: -0.3 }
      )
    );
  }
  hadice(g, [-0.28, H + 0.35, -0.32, -0.42, H + 0.32, -0.12, -0.46, 0.9, 0.18, -0.44, 0.7, 0.4, -0.32, 0.94, 0.3], 7, 0.028, '#c23a2c', { seg: 5 });
  hadice(
    g,
    [0.28, H + 0.35, -0.32, 0.42, H + 0.3, -0.36, 0.468, 0.95, -0.38, 0.465, 0.45, -0.33, 0.462, 0.07, -0.16, 0.462, 0.034, 0.12, 0.4, 0.03, 0.45],
    8,
    0.028,
    '#2b2824',
    { seg: 5 }
  );
  // výstražný trojúhelník s bleskem na pravém boku
  g.push()
    .t(0.43, 0.7, -0.06)
    .ry(PI / 2);
  t3(g, [-0.15, 0, 0], [0.15, 0, 0], [0, 0.26, 0], '#f0c040');
  t3(g, [-0.01, 0.03, 0.003], [0.045, 0.12, 0.003], [-0.045, 0.1, 0.003], '#2b2722');
  t3(g, [0.01, 0.2, 0.003], [-0.045, 0.1, 0.003], [0.045, 0.12, 0.003], '#2b2722');
  g.pop();
};
/** Klíč jako výkres v rovině XY, délka L, líc k +Z: vpravo vidlice, vlevo očko (nebo druhá vidlice). */
const klic = (g: GB, L: number, d: number, c: Cl, ocko = false) => {
  const k = L / 10.9,
    vid: V2[] = [
      [2.9, 0.62],
      [3.4, 1.45],
      [4.3, 1.9],
      [5.2, 1.65],
      [5.45, 0.95],
      [4.1, 0.8],
      [4.1, -0.8],
      [5.45, -0.95],
      [5.2, -1.65],
      [4.3, -1.9],
      [3.4, -1.45],
      [2.9, -0.62]
    ],
    oko: V2[] = [],
    dira: V2[] = [];
  for (let i = 0; i < 9; i++) {
    const a = PI + 0.42 - PI + (i / 8) * (TAU - 0.84);
    oko.push([-4.05 + Math.cos(a) * 1.6, Math.sin(a) * 1.6]);
  }
  for (let i = 0; i < 6; i++) dira.push([-4.05 + Math.cos((i / 6) * TAU) * 0.85, Math.sin((i / 6) * TAU) * 0.85]);
  const P = [...(ocko ? oko : vid.map(([x, y]) => [-x, -y] as V2).reverse()), ...[...vid].reverse()].map(([x, y]) => [x * k, y * k] as V2);
  ext(g, ocko ? P : P, d, c, dk(c, 0.7), { back: ocko, holes: ocko ? [dira.map(([x, y]) => [x * k, y * k] as V2)] : undefined });
};
/** Údržba: půlka plechového hangáru, uvnitř panel s nářadím a svěrák, na střeše obří klíč, vpravo jeřábek s ozubeným kolem. */
const opravna: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    D = fosna('#a07a4e', 0, s),
    Z = (f: number): V2 => [-0.95 + 0.98 * (1 - Math.cos(f)), 0.06 + 2.02 * Math.sin(f)],
    fm = 1.42;
  deska(
    g,
    1.94,
    1.94,
    0.06,
    p => mx(dk('#857d6e', 0.8 + 0.4 * nz(p[0] * 3 + s, p[2] * 3)), '#2f2a25', 0.6 * sst(0.62, 0.8, nz2(p[0] * 2.2 + s + 3, p[2] * 2.2))),
    6
  );
  // plášť: vlny napříč, oblouk odzadu nahoru; plechy tří barev
  {
    const F = [
      worn('#5f8aa5', 0.24, { s }),
      worn('#a3a092', 0.3, { s: s + 3 }),
      worn('#5f8aa5', 0.24, { s: s + 6 }),
      worn('#a8603c', 0.3, { s: s + 9 })
    ];
    patch(
      g,
      18,
      8,
      (u, v) => {
        const [z, y] = Z(fm * v),
          k = Math.round(u * 18) % 2 ? 0.028 : 0,
          f = fm * v;
        return [lp(0.93, -0.93, u), y + k * Math.sin(f), z - k * Math.cos(f)];
      },
      (p, u) => F[Math.min(3, Math.floor(u * 3.99))](p),
      { flat: true }
    );
    for (const x of [-0.93, 0.93]) {
      const P: V3[] = [];
      for (let i = 0; i <= 7; i++) {
        const [z, y] = Z((fm * i) / 7);
        P.push([x, y - 0.03, z + 0.03]);
      }
      pipe(g, P, 0.036, '#45433e', { seg: 4, cap: true });
      // sloupek vpředu
      tyc(g, [x, 0.06, -0.1, x, 2.0, -0.1], 0.036, '#45433e');
    }
    bx(g, 0, 1.99, -0.1, 1.9, 0.08, 0.06, '#c79a34');
    // levý bok z prken
    for (let i = 0; i < 5; i++) {
      const z0 = lp(-0.88, -0.13, i / 5),
        z1 = lp(-0.88, -0.13, (i + 1) / 5) - 0.012,
        Y = (z: number) => 0.06 + 2.02 * Math.sin(Math.acos(Math.max(-1, 1 - (z + 0.95) / 0.98))) - 0.04,
        c = dk('#a07a4e', r.f(0.8, 1.15));
      q4(g, [-0.92, 0.06, z0], [-0.92, 0.06, z1], [-0.92, Y(z1), z1], [-0.92, Y(z0), z0], c);
    }
  }
  // panel s nářadím: červená deska, na ní bílé obrysy a skutečné kusy
  g.push().t(-0.12, 0.96, -0.5);
  q4(g, [-0.66, 0, 0], [0.66, 0, 0], [0.66, 0.68, 0], [-0.66, 0.68, 0], '#a83c2c', '#a83c2c', '#b8462f', '#b8462f');
  for (const y of [0.0, 0.68]) ln(g, [-0.67, y, 0.01], [0.67, y, 0.01], 0.04, [0, 0, 1], '#d8c69a');
  for (const x of [-0.66, 0.66]) ln(g, [x, 0, 0.01], [x, 0.68, 0.01], 0.04, [0, 0, 1], '#d8c69a');
  g.push()
    .t(-0.5, 0.36, 0.03)
    .rz(PI / 2);
  klic(g, 0.5, 0.02, '#d8d4c8');
  g.pop();
  g.push()
    .t(-0.32, 0.38, 0.03)
    .rz(PI / 2 + 0.05);
  klic(g, 0.38, 0.02, '#c4c0b3');
  g.pop();
  // drátěný kartáč, pila, šroubováky
  ln(g, [-0.13, 0.3, 0.02], [-0.13, 0.56, 0.02], 0.045, [0, 0, 1], '#d8a860');
  bx(g, -0.13, 0.12, 0.03, 0.13, 0.2, 0.05, '#3a3631', { top: '#c4c0b3' });
  t3(g, [0.02, 0.18, 0.02], [0.1, 0.12, 0.02], [0.12, 0.6, 0.02], '#d8d4c8', '#c4c0b3', '#d8d4c8', KOV);
  bx(g, 0.07, 0.08, 0.02, 0.13, 0.09, 0.025, '#d8a860');
  for (let i = 0; i < 3; i++) {
    const x = 0.27 + i * 0.12;
    ln(g, [x, 0.14, 0.02], [x, 0.38, 0.02], 0.022, [0, 0, 1], '#d8d4c8');
    ln(g, [x, 0.36, 0.024], [x, 0.54, 0.024], 0.05, [0, 0, 1], ['#e0b43c', '#5f98b8', '#5f9a52'][i]);
  }
  g.pop();
  // ponk se svěrákem, brusným kotoučem a krabičkami
  for (const x of [-0.78, 0.4]) for (const z of [-0.5, -0.14]) bx(g, x, 0.06, z, 0.08, 0.68, 0.08, '#7d5a3a');
  BB(g, -0.19, 0.74, -0.32, 1.32, 0.09, 0.52, D, 0.012);
  bx(g, -0.19, 0.26, -0.32, 1.2, 0.04, 0.4, '#8a6c48');
  for (let i = 0; i < 3; i++) BB(g, -0.62 + i * 0.36, 0.3, -0.3, 0.28, 0.24, 0.32, ['#5f7a8a', '#c79a34', '#6f7a5a'][i], 0.012);
  g.push().t(-0.56, 0.83, -0.16);
  bx(g, 0, 0, 0, 0.18, 0.06, 0.18, '#3f6a86');
  BB(g, 0, 0.06, -0.03, 0.2, 0.17, 0.09, '#4a80a6', 0.012);
  BB(g, 0, 0.06, 0.11, 0.2, 0.17, 0.07, '#4a80a6', 0.012);
  bx(g, 0, 0.1, 0.05, 0.1, 0.07, 0.12, '#8d8b83');
  vl(g, 0, 0.12, 0.19, 'z', 0.022, 0.12, '#c4c0b3', { seg: 5 });
  tyc(g, [-0.13, 0.12, 0.24, 0.13, 0.12, 0.24], 0.012, '#c4c0b3', { seg: 3 });
  vl(g, 0, 0.29, 0.04, 'x', 0.04, 0.36, '#c8703a', { seg: 6, vik: 2 });
  g.pop();
  g.push().t(0.02, 0.83, -0.26);
  BB(g, 0, 0, 0, 0.16, 0.14, 0.16, '#5f7a52', 0.015);
  vl(g, 0, 0.17, 0, 'x', 0.06, 0.3, '#6f8f60', { seg: 7, vik: 2 });
  for (const q of [-1, 1]) vl(g, q * 0.17, 0.17, 0, 'x', 0.11, 0.05, '#a59a84', { seg: 9, vik: 2, cap: '#c4bba6' });
  g.pop();
  // rozdělaná práce vpředu: převodovka na stojánku, kola, kapky oleje
  g.push().t(-0.52, 0.06, 0.52).ry(0.25);
  for (const x of [-0.2, 0.2]) for (const z of [-0.14, 0.14]) bx(g, x, 0, z, 0.05, 0.28, 0.05, '#c79a34');
  bx(g, 0, 0.26, 0, 0.52, 0.04, 0.36, '#c79a34');
  BB(g, 0, 0.3, 0, 0.42, 0.26, 0.28, worn('#8d8b83', 0.16, { s: s + 5 }), 0.03);
  vl(g, 0.02, 0.44, 0.17, 'z', 0.13, 0.08, '#a5a196', { seg: 9, cap: '#55534c' });
  g.push().t(0.02, 0.44, 0.216);
  zubate(g, 0.09, 7, 0.02, '#d0a238');
  g.pop();
  vl(g, 0, 0.61, 0, 'y', 0.06, 0.12, '#c8703a', { seg: 7 });
  g.pop();
  for (let i = 0; i < 2; i++)
    g.at(0.12 + i * 0.03, 0.06 + i * 0.13, 0.78, g =>
      rot(
        g,
        [
          [0.13, 0],
          [0.2, 0.01],
          [0.215, 0.065],
          [0.2, 0.12],
          [0.13, 0.13],
          [0.11, 0.065]
        ],
        p => dk('#33302c', Math.hypot(p[0], p[2]) < 0.14 ? 1.7 : 1),
        { seg: 11 }
      )
    );
  // obří klíč na střeše jako vývěsní štít
  g.push().t(-0.1, 2.42, -0.12).rz(0.3);
  klic(g, 1.55, 0.06, '#e8bc44', true);
  g.pop();
  for (const x of [-0.5, 0.28]) tyc(g, [x, 2.0, -0.16, x, 2.42 + x * 0.3, -0.16], 0.02, '#45433e');
  // zářivka pod okrajem
  bx(g, -0.2, 1.86, 0.0, 0.9, 0.05, 0.12, '#46564e');
  vl(g, -0.2, 1.83, 0.0, 'x', 0.034, 0.84, on ? dk('#dfeaf4', 0.5) : '#a5a89f', { seg: 5, vik: 2, e: on ? 1.5 : -0.3 });
  // otočný jeřábek vpravo: sloup, rameno, kladka
  {
    const x = 0.8,
      z = 0.16,
      C = worn('#c79a34', 0.18, { s: s + 7 });
    bx(g, x, 0.06, z, 0.3, 0.06, 0.3, LITINA);
    vl(g, x, 1.0, z, 'y', 0.055, 1.8, '#c79a34', { seg: 7 });
    for (let i = 0; i < 2; i++) vl(g, x, 0.3 + i * 0.28, z, 'y', 0.059, 0.14, '#26231f', { seg: 7, vik: 0 });
    tram(g, [x + 0.02, 1.86, z - 0.06], [x - 0.3, 1.86, z + 0.44], 0.045, C);
    tram(g, [x, 1.5, z], [x - 0.17, 1.83, z + 0.27], 0.025, C);
    vl(g, x - 0.28, 1.8, z + 0.41, 'x', 0.07, 0.06, '#b03a28', { seg: 8, vik: 2, cap: '#c4c0b3' });
  }
  // sud s hadrem
  g.at(0.72, 0.06, 0.72, g => {
    rot(
      g,
      [
        [0.18, 0],
        [0.18, 0.18],
        [0.192, 0.2],
        [0.18, 0.22],
        [0.18, 0.44],
        [0.16, 0.44],
        [0.15, 0.36],
        [0, 0.36]
      ],
      worn('#4f6b58', 0.3, { s: s + 2 }),
      { seg: 9 }
    );
  });
};
/** Hák jeřábku s ozubeným kolem, osa x. */
const opravnaDil = (g: GB) => {
  tyc(g, [0, 0, 0, 0, -0.34, 0], 0.014, '#c4c0b3', { seg: 3 });
  bx(g, 0, -0.42, 0, 0.09, 0.1, 0.07, '#c23a2c');
  tyc(g, [0, -0.4, 0, 0, -0.56, 0.05, 0, -0.6, 0], 0.016, '#8d8b83', { seg: 4 });
  g.push().t(0, -0.82, 0.045).ry(0.45);
  zubate(g, 0.29, 10, 0.1, '#b0aa9a', { e: KOV });
  g.t(0, 0, 0.006);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    g.push().t(Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0);
    disc(g, 0.042, '#2b2722', { seg: 5 });
    g.pop();
  }
  g.pop();
};

// ═════════════ obrana ═════════════
/** Betonová zeď: sloup uprostřed a čtyři panely s jehlanovým vzorem až k okrajům dílku, takže navazuje všemi směry. Nahoře ostnatý drát. */
const zed: Draw = (g, r) => {
  const s = r.f(0, 40),
    B = (p: V3) => mx(dk('#b3ad9d', 0.84 + 0.3 * nz(p[0] * 5 + s, p[1] * 4, p[2] * 5)), '#6d5f4c', 0.5 * sst(0.3, 0.0, p[1])),
    H = 1.16,
    t = 0.06;
  // sloup se stříškou a výložníkem na drát
  bx(g, 0, 0, 0, 0.22, 1.32, 0.22, '#a8a292', { top: '#c4beae' });
  g.at(0, 1.32, 0, g => {
    for (let q = 0; q < 4; q++) strana(g, q, 0, g => t3(g, [-0.12, 0, 0.12], [0.12, 0, 0.12], [0, 0.07, 0], '#8f8a7c', '#8f8a7c', '#c4beae'));
  });
  ln(g, [0, 1.3, 0], [0, 1.6, 0], 0.045, [1, 0, 1], '#7a4a32');
  ln(g, [0, 1.3, 0], [0, 1.6, 0], 0.045, [1, 0, -1], '#7a4a32');
  for (let q = 0; q < 4; q++)
    strana(g, q, 0, g => {
      // panel od sloupu k okraji se dvěma jehlany nad sebou, na okraji půlka žebra (druhou přidá soused)
      const z0 = 0.1,
        z1 = 0.43,
        ze = 0.5,
        tr = 0.09,
        Hr = 1.22;
      for (const e of [1, -1]) {
        const A = (z: number, y: number): V3 => [e * t, y, z];
        for (const [y0, y1] of [
          [0.12, 0.63],
          [0.63, H]
        ]) {
          const M: V3 = [e * (t + 0.055), (y0 + y1) / 2, (z0 + z1) / 2],
            P = [A(z0, y0), A(z1, y0), A(z1, y1), A(z0, y1)];
          for (let i = 0; i < 4; i++) {
            const a = P[i],
              b = P[(i + 1) % 4],
              c = B(a),
              d = B(b);
            e > 0 ? t3(g, b, a, M, d, c, '#dcd6c6') : t3(g, a, b, M, c, d, '#dcd6c6');
          }
        }
        // bok žebra a jeho vnitřní líc
        const a: V3 = [e * tr, 0, ze],
          b: V3 = [e * tr, 0, z1],
          c: V3 = [e * tr, Hr, z1],
          d: V3 = [e * tr, Hr, ze];
        e > 0 ? q4(g, a, b, c, d, '#8d8778', '#8d8778', '#b8b2a2') : q4(g, b, a, d, c, '#8d8778', '#8d8778', '#b8b2a2');
      }
      q4(g, [-tr, 0, ze], [tr, 0, ze], [tr, Hr, ze], [-tr, Hr, ze], '#8f897a', '#8f897a', '#b3ad9d', '#b3ad9d');
      q4(g, [tr, 0, z1], [-tr, 0, z1], [-tr, Hr, z1], [tr, Hr, z1], '#8f897a');
      q4(g, [-tr, Hr, ze], [tr, Hr, ze], [tr, Hr, z1], [-tr, Hr, z1], '#d0cabb');
      q4(g, [-t, H, z1], [t, H, z1], [t, H, z0], [-t, H, z0], '#c4beae');
      bx(g, 0, 0, 0.27, 0.27, 0.13, 0.33, '#8f8a7c', { ao: 0.2 });
      // drát: napnutý pramen a smyčky žiletky
      ln(g, [0, 1.56, 0], [0, 1.42, 0.49], 0.016, [1, 0.2, 0], '#5a4a42');
      const W: V3[] = [
        [0, 1.48, 0.04],
        [0.09, 1.22, 0.16],
        [-0.02, 1.46, 0.28],
        [-0.09, 1.24, 0.39],
        [0, 1.4, 0.49]
      ];
      for (let i = 0; i < 4; i++) ln(g, W[i], W[i + 1], 0.02, [i % 2 ? -1 : 1, 0.4, 0], i % 2 ? '#8d6a58' : '#6d4a3c');
    });
};
/** Strážní věž z kulatiny: podlaha 4,05 m, uvnitř volno, nahoře stříška z plechu, pytle s pískem, žebřík a světlomet. */
const vez: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    K0 = () => dk('#8f6f4c', r.f(0.86, 1.14)),
    Y = 4.05,
    N = (y: number) => lp(0.88, 0.7, y / 3.9),
    P = (i: number, y: number): V3 => {
      const [a, b] = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1]
      ][(i + 4) % 4];
      return [a * N(y), y, b * N(y)];
    };
  // nohy, vodorovné kleštiny a kříže
  for (let i = 0; i < 4; i++) {
    bx(g, P(i, 0)[0], 0, P(i, 0)[2], 0.24, 0.1, 0.24, '#8f897b');
    kmen(g, P(i, 0.05), P(i, 3.86), 0.1, K0(), { seg: 7, R1: 0.085 });
    const a = P(i, 1.3),
      b = P(i + 1, 1.3),
      e = (p: V3, q: V3, k: number): V3 => [p[0] + (p[0] - q[0]) * k, p[1], p[2] + (p[2] - q[2]) * k];
    kmen(g, e(a, b, 0.04), e(b, a, 0.04), 0.06, K0(), { seg: 6, dole: true });
    const c = P(i, 2.7),
      d = P(i + 1, 2.7);
    kmen(g, e(c, d, 0.05), e(d, c, 0.05), 0.055, K0(), { seg: 6, dole: true });
    // kříže; vpředu dole jen jedna vzpěra, aby bylo kudy k žebříku
    tram(g, P(i, 0.3), P(i + 1, 1.25), 0.04, fosna('#7d5f40', 1, s + i));
    if (i) tram(g, P(i + 1, 0.3), P(i, 1.25), 0.04, fosna('#7d5f40', 1, s + i));
    tram(g, P(i, 1.42), P(i + 1, 2.62), 0.038, fosna('#86674a', 1, s + i));
    tram(g, P(i + 1, 1.42), P(i, 2.62), 0.038, fosna('#7d5f40', 1, s + i));
    // vzpěry pod plošinou ven
    const q = P(i, 3.1);
    tram(g, q, [Math.sign(q[0]) * 1.0, 3.84, Math.sign(q[2]) * 1.0], 0.04, fosna('#86674a', 1, s));
  }
  // plošina: trámy a fošny, horní plocha přesně 4,05
  for (const z of [-0.72, 0, 0.72]) kmen(g, [-1.16, 3.86, z], [1.16, 3.86, z], 0.085, K0(), { seg: 6, dole: true });
  for (const z of [-1.08, 1.08]) bx(g, 0, 3.88, z, 2.24, 0.13, 0.06, '#7d5f40');
  for (let i = 0; i < 9; i++) {
    const x = lp(-1.1, 1.1, (i + 0.5) / 9),
      c = dk('#a5835a', r.f(0.84, 1.14));
    suse(g, () => bx(g, x, Y - 0.07, r.f(-0.02, 0.02), 0.236, 0.07, 2.22, c));
  }
  // u žebříku kus gumového pásu; tmavý je i proto, že hra má lampu půl metru nad ním
  suse(g, () =>
    patch(
      g,
      4,
      5,
      (u, v) => [lp(-0.2, 0.73, u), Y + 0.012, lp(1.09, -0.14, v)],
      (p, u, v) => dk(Math.round(v * 5) % 2 ? '#3a3631' : '#2f2c29', lp(0.7, 1.7, sst(0.3, 0.75, Math.hypot(p[0] - 0.4, p[2] - 0.6)))),
      { flat: true }
    )
  );
  // sloupky zábradlí a střechy
  // střechu nesou sloupky uprostřed stran se vzpěrami do rohů, takže hlídač zůstane z každého rohu vidět
  const E = 0.98,
    ye = 6.6,
    Es = 0.8;
  for (const [x, z] of [
    [E, E],
    [-E, E],
    [-E, -E],
    [E, -E]
  ])
    kmen(g, [x, Y, z], [x, Y + 1.04, z], 0.055, x > 0 && z > 0 ? dk('#8f6f4c', 0.36) : K0(), { seg: 6 });
  for (let q = 0; q < 4; q++)
    strana(g, q, 0, g => {
      const y = Y + 0.98,
        m = E;
      kmen(g, [0, Y, E], [0, ye, Es - 0.04], 0.055, q ? K0() : dk('#8f6f4c', 0.42), { seg: 6 });
      for (const k of [-1, 1]) tram(g, [0, 5.82, lp(E, Es, 0.7)], [k * (Es - 0.1), ye - 0.02, Es - 0.04], 0.035, fosna('#86674a', 1, s + q));
      // vepředu mezera pro žebřík
      if (q == 0) {
        kmen(g, [-m - 0.05, y, m], [0.24, y, m], 0.045, K0(), { seg: 5, dole: true });
        bx(g, 0.24, Y, 0.96, 0.07, 1.0, 0.07, dk('#86674a', 0.3));
      } else kmen(g, [-m - 0.05, y, m], [m + 0.05, y, m], 0.045, K0(), { seg: 5, dole: true });
    });
  // nízké prkenné stěny vzadu a vlevo
  for (const q of [2, 3])
    strana(g, q, 0.99, g => {
      for (let i = 0; i < 6; i++) {
        const a = lp(-0.92, 0.92, i / 6);
        bx(g, a + 0.153, Y + 0.02, 0, 0.29, r.f(0.46, 0.56), 0.03, dk(r.pick(['#c4a878', '#b8945f', '#cfb88a']), r.f(0.9, 1.12)));
      }
    });
  // pytle s pískem vpředu a vpravo, dvě řady
  const pyt = (x: number, y: number, z: number, a: number) => {
    g.push().t(x, y, z).ry(a);
    // pytle u lampy jsou z tmavší plachtoviny
    const c = r.pick(['#b8a67e', '#a89670', '#c4b38c']);
    pytel(g, r, 0.46, 0.19, 0.27, mx('#4a4532', c, sst(0.45, 1.25, Math.hypot(x - 0.4, z - 0.6))), 5);
    g.pop();
  };
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 3 - k; i++) pyt(-0.72 + i * 0.44 + k * 0.2, Y + k * 0.165, 0.84, r.f(-0.06, 0.06));
    for (let i = 0; i < 4 - k; i++) pyt(0.86, Y + k * 0.165, -0.68 + i * 0.44 + k * 0.2, PI / 2 + r.f(-0.06, 0.06));
  }
  // střecha: jehlan z vlnitého plechu, krokve, špička s maketou větrné šipky
  {
    const a = 0.84,
      yv = 7.12;
    for (let q = 0; q < 4; q++)
      strana(g, q, 0, g => {
        const n = 8,
          F = worn(q % 2 ? '#a8573a' : '#b5613f', 0.26, { s: s + q * 3, rust: '#6d3a24' });
        patch(
          g,
          n,
          2,
          (u, v) => {
            const w = a * (1 - v) + 0.02,
              k = Math.round(u * n) % 2 ? 0.026 : 0;
            return [lp(-w, w, u), lp(ye, yv, v) + k * (1 - v), a * (1 - v) + 0.02];
          },
          F,
          { flat: true }
        );
        ln(g, [-a, ye - 0.02, a + 0.02], [a, ye - 0.02, a + 0.02], 0.07, [0, 0, 1], '#7d5f40');
        tyc(g, [a, ye + 0.03, a, 0, yv + 0.03, 0], 0.03, '#8a4630', { seg: 3 });
      });
    // spodek střechy, aby zezdola nebyla vidět prázdnota
    q4(g, [-a, ye - 0.03, -a], [a, ye - 0.03, -a], [a, ye - 0.03, a], [-a, ye - 0.03, a], '#6d5238');
    tyc(g, [0, yv - 0.02, 0, 0, yv + 0.3, 0], 0.018, '#45433e', { seg: 4 });
    q4(g, [-0.17, yv + 0.2, 0.004], [0.1, yv + 0.2, 0.004], [0.1, yv + 0.27, 0.004], [-0.17, yv + 0.27, 0.004], '#c23a2c');
    t3(g, [0.1, yv + 0.16, 0.004], [0.22, yv + 0.235, 0.004], [0.1, yv + 0.31, 0.004], '#c23a2c');
  }
  // žebřík vpředu
  {
    const x = 0.5,
      A = (t: number, q: number): V3 => [x + q * 0.17, lp(0.02, Y + 0.72, t), lp(0.87, 1.14, t)];
    // nahoře okované a očazené od lucerny
    const zl = (c: string) => (p: V3) => mx(c, '#2f2b27', sst(2.9, 3.95, p[1]));
    for (const q of [-1, 1]) tyc(g, [...A(0, q), ...A(0.6, q), ...A(0.84, q), ...A(1, q)], 0.032, zl('#b8945f'), { seg: 4, cap: true });
    for (let i = 0; i < 14; i++) {
      const t = 0.05 + i * 0.066;
      bx(g, x, A(t, 0)[1], A(t, 0)[2], 0.36, 0.035, 0.05, zl('#c9a36c')(A(t, 0)), { ao: 0 });
    }
  }
  // světlomet na rameni, zvonek z kusu kolejnice, lucerna pod střechou
  tyc(g, [E, 5.05, E, E, 5.2, E], 0.03, '#45433e', { seg: 4 });
  g.push()
    .t(E, 5.26, E)
    .ry(PI / 4)
    .rx(0.45);
  vl(g, 0, 0, -0.03, 'z', 0.1, 0.24, '#4f6a58', { seg: 9, R1: 0.17, vik: 0 });
  g.t(0, 0, 0.088);
  disc(g, 0.17, on ? TEPLO : '#7f9298', { seg: 9, mid: on ? dk('#fff0c8', 0.5) : '#a9bcc0', e: on ? 1.7 : SKLO });
  g.pop();
  tyc(g, [-0.62, ye - 0.05, 0.8, -0.62, 6.1, 0.8], 0.008, '#2b2926', { seg: 3 });
  bx(g, -0.62, 5.8, 0.8, 0.08, 0.32, 0.05, '#c4c0b3', { e: KOV });
  tyc(g, [0.24, 5.0, 0.96, 0.36, 5.02, 0.84, 0.4, 4.86, 0.78], 0.014, '#2b2926', { seg: 3 });
  vl(g, 0.4, 4.84, 0.78, 'y', 0.075, 0.05, '#8a3527', { seg: 7, R1: 0.03 });
  vl(g, 0.4, 4.74, 0.78, 'y', 0.055, 0.14, on ? TEPLO : '#8a9a9a', { seg: 7, vik: 0, e: on ? 1.9 : SKLO });
  vl(g, 0.4, 4.64, 0.78, 'y', 0.075, 0.06, '#8a3527', { seg: 7 });
};
/** Vodní dělo: požární podstavec na trojnožce, ventil, hadice stočená do kola, sud a tlakoměr. */
const delo: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40),
    C = worn('#c23a2c', 0.16, { s, dirt: 0.18 }),
    hc = '#c9b98f';
  // betonová dlaždice, nohy
  deska(g, 0.92, 0.92, 0.05, p => dk('#8b8577', 0.82 + 0.36 * nz(p[0] * 5 + s, p[2] * 5)), 2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + PI / 4;
    tyc(g, [Math.cos(a) * 0.38, 0.05, Math.sin(a) * 0.38, Math.cos(a) * 0.1, 0.44, Math.sin(a) * 0.1], 0.036, '#8d2f22', { seg: 4 });
  }
  // stoupačka s přírubami
  rot(
    g,
    [
      [0.09, 0.14],
      [0.09, 0.31],
      [0.15, 0.32],
      [0.085, 0.37],
      [0.085, 0.57],
      [0.16, 0.59],
      [0.16, 0.66]
    ],
    p => (p[1] > 0.585 || (p[1] > 0.315 && p[1] < 0.325) ? dk('#d8d2c0', 0.9) : C(p)),
    { seg: 8 }
  );
  // přívod vpředu s kolem ventilu
  tyc(g, [0, 0.24, 0.05, 0, 0.24, 0.36], 0.06, C, { seg: 6, cap: true });
  g.push().t(0, 0.24, 0.4);
  kolecko(g, 0.12, '#d0a238', 8);
  g.pop();
  // hadice: smyčka na zemi a přívod
  g.at(-0.27, 0, 0.26, g =>
    rot(
      g,
      [
        [0.21, 0.05],
        [0.21, 0.1],
        [0.18, 0.1],
        [0.18, 0.16],
        [0.1, 0.17]
      ],
      p => dk(hc, (p[1] < 0.06 || Math.hypot(p[0], p[2]) < 0.12 ? 0.6 : 0.9) + 0.25 * nz(p[0] * 12, p[2] * 12)),
      { seg: 9 }
    )
  );
  tyc(g, [0.0, 0.2, -0.02, -0.24, 0.14, 0.02, -0.32, 0.12, 0.12], 0.036, hc, { seg: 4 });
  // sud s vodou vzadu vpravo, na něm led
  g.at(0.28, 0.05, -0.27, g => {
    rot(
      g,
      [
        [0.17, 0],
        [0.17, 0.18],
        [0.185, 0.2],
        [0.17, 0.22],
        [0.17, 0.44]
      ],
      worn('#3f7aa8', 0.28, { s: s + 3 }),
      { seg: 8 }
    );
    suse(g, () => {
      g.push()
        .t(0, 0.41, 0)
        .rx(-PI / 2);
      disc(g, 0.17, '#5f98b0', { seg: 8, mid: '#a9d0de', e: -0.85 });
      g.pop();
    });
  });
  tyc(g, [0.29, 0.44, -0.27, 0.26, 0.56, -0.2, 0.08, 0.5, -0.05], 0.028, hc, { seg: 4 });
  // tlakoměr vpravo vpředu, svítí, když je tlak
  g.push().t(0.33, 0.05, 0.3).ry(0.7);
  bx(g, 0, 0, 0, 0.05, 0.28, 0.05, '#55534c');
  budik(g, 0, 0.36, 0.03, 0.105, on ? 0.9 : 2.4, on ? 0.6 : 0);
  g.pop();
  kontrolka(g, 0.33, 0.52, 0.3, on, ZELENE, 0.055);
};
/** Otočná proudnice s hlavní k +Z, osa y. */
const deloDil = (g: GB) => {
  const C = worn('#d0442f', 0.12, { s: 5, dirt: 0.12 });
  vl(g, 0, 0.0, 0, 'y', 0.13, 0.12, '#c4c0b3', { seg: 8, e: KOV });
  // vidlice
  for (const q of [-1, 1]) {
    bx(g, q * 0.12, 0.05, -0.02, 0.04, 0.32, 0.12, '#8d2f22');
    vl(g, q * 0.15, 0.3, -0.02, 'x', 0.05, 0.04, '#d8d2c0', { seg: 6, vik: 2 });
  }
  g.push().t(0, 0.3, -0.02).rx(-0.2);
  // tělo, mosazná proudnice, hubice s límcem
  g.push().rx(PI / 2);
  rot(
    g,
    [
      [0, -0.3],
      [0.085, -0.27],
      [0.09, 0.14],
      [0.118, 0.15],
      [0.118, 0.21],
      [0.08, 0.22]
    ],
    C,
    { seg: 8 }
  );
  rot(
    g,
    [
      [0.08, 0.22],
      [0.05, 0.6],
      [0.08, 0.63],
      [0.085, 0.76],
      [0.05, 0.76],
      [0.04, 0.66]
    ],
    p => (p[1] > 0.755 && Math.hypot(p[0], p[2]) < 0.06 ? dk('#4a3518', 1) : mx('#e0b050', '#b08434', nz(p[0] * 20, p[1] * 5, p[2] * 20))),
    { seg: 8, e: -0.4 }
  );
  g.pop();
  // madla vzadu
  tyc(g, [-0.2, 0.05, -0.36, -0.2, 0.0, -0.24, 0.2, 0.0, -0.24, 0.2, 0.05, -0.36], 0.024, '#2b2926', { seg: 3, cap: true });
  // rampouchy
  for (const [x, z, l] of [
    [0.03, 0.7, 0.13],
    [-0.03, 0.5, 0.1],
    [0.0, 0.32, 0.14]
  ])
    t3(g, [x, -0.05, z - 0.02], [x, -0.05 - l, z], [x, -0.05, z + 0.02], '#d8e8ee', '#a9c8d6', '#d8e8ee', -0.7);
  g.pop();
};
/** Siréna: pruhovaný sloup se stupačkami a tlampači, nahoře otočná motorová siréna. */
const sirena: Draw = (g, r, o) => {
  const on = o.on,
    s = r.f(0, 40);
  // betonová patka se šrouby
  rot(
    g,
    [
      [0.42, 0],
      [0.38, 0.12],
      [0, 0.17]
    ],
    worn('#a5a092', 0.12, { s }),
    { seg: 8 }
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + PI / 4;
    tyc(g, [Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2, Math.cos(a) * 0.06, 0.62, Math.sin(a) * 0.06], 0.022, '#45433e', { seg: 3 });
  }
  // sloup: červené a bílé pruhy
  for (let k = 0; k < 6; k++) {
    const a = 0.16 + k * 0.56,
      R = 0.085 - k * 0.005;
    g.at(0, a, 0, g =>
      rot(
        g,
        [
          [R, 0],
          [R - 0.004, 0.56]
        ],
        worn(k % 2 ? '#ddd6c4' : '#c23a2c', 0.14, { s: s + k, dirt: 0.15 }),
        { seg: 6 }
      )
    );
  }
  // stupačky
  for (let i = 0; i < 6; i++) {
    const y = 0.72 + i * 0.32,
      q = i % 2 ? 1 : -1;
    tyc(g, [0, y, 0, q * 0.2, y + 0.01, 0], 0.014, '#2b2926', { seg: 3, cap: true });
  }
  // čtyři tlampače dokola
  for (let i = 0; i < 4; i++) {
    g.push()
      .t(0, 2.62 + (i % 2) * 0.42, 0)
      .ry((i / 4) * TAU + 0.32)
      .rx(0.14);
    rot(
      g.push().rx(PI / 2),
      [
        [0.04, 0.07],
        [0.065, 0.27],
        [0.2, 0.43]
      ],
      p => dk(p[1] > 0.41 ? '#f0ead8' : '#8fa0a0', 0.95),
      { seg: 7, e: -0.12 }
    );
    g.pop();
    g.push().t(0, 0, 0.37);
    disc(g, 0.14, '#2b2824', { seg: 7, mid: '#6d6a60' });
    g.pop();
    g.pop();
  }
  // skříňka s pákou a kabel vzhůru
  g.push().t(0, 1.0, 0.09);
  bx(g, 0, 0, 0.05, 0.24, 0.32, 0.13, '#d0a238');
  bx(g, 0.07, 0.12, 0.13, 0.035, 0.14, 0.05, '#c23a2c', { rx: on ? 0.5 : -0.4 });
  kontrolka(g, -0.05, 0.2, 0.125, on, RUDE, 0.06, '#4a2a22');
  g.pop();
  tyc(g, [0.05, 1.3, 0.09, 0.06, 3.4, 0.07], 0.012, '#1b1917', { seg: 3 });
  // ložisko, čep skrz rotor a maják nad ním
  vl(g, 0, 3.56, 0, 'y', 0.13, 0.08, '#55534c', { seg: 8 });
  vl(g, 0, 3.86, 0, 'y', 0.03, 0.6, '#8d8b83', { seg: 5, vik: 0 });
  g.at(0, 4.14, 0, g => {
    vl(g, 0, 0.02, 0, 'y', 0.12, 0.04, '#45433e', { seg: 7 });
    rot(
      g,
      [
        [0.09, 0.04],
        [0.09, 0.15],
        [0, 0.23]
      ],
      on ? dk('#ff3a20', 0.42) : '#8a2a1e',
      { seg: 7, e: on ? 1.5 : -0.6 }
    );
  });
};
/** Rotor sirény: válec s výřezy a dva rohy proti sobě, osa y. */
const sirenaDil = (g: GB) => {
  const C = worn('#d0442f', 0.14, { s: 3, dirt: 0.15 });
  vl(g, 0, 0, 0, 'y', 0.17, 0.3, '#d0442f', { seg: 9, vik: 1, cap: '#8d2f22' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.2;
    ln(
      g,
      [Math.cos(a) * 0.174, -0.1, Math.sin(a) * 0.174],
      [Math.cos(a) * 0.174, 0.1, Math.sin(a) * 0.174],
      0.055,
      [Math.cos(a), 0, Math.sin(a)],
      '#2b1a16'
    );
  }
  for (const q of [0, 1]) {
    g.push()
      .ry(q * PI)
      .rx(PI / 2);
    rot(
      g,
      [
        [0.085, 0.13],
        [0.1, 0.24],
        [0.27, 0.45],
        [0.235, 0.45],
        [0.05, 0.24]
      ],
      p => (p[1] > 0.44 ? dk('#ece2c4', 1) : Math.hypot(p[0], p[2]) < 0.06 ? dk('#1d1512', 1) : C(p)),
      { seg: 9 }
    );
    g.pop();
  }
  // motor s kapotou dole
  vl(g, 0, -0.2, 0, 'y', 0.13, 0.12, '#55534c', { seg: 8, vik: 0 });
};

const TELA: Record<K, Draw> = {
  vrt,
  katr,
  slevarna,
  tkalcovna,
  betonarka,
  rafinerie,
  kabelovna,
  montaz,
  pole,
  mlyn,
  konzervarna,
  vetrnik,
  agregat,
  vodni,
  akumulator,
  opravna,
  zed,
  vez,
  delo,
  sirena
};
/** Statická část stroje; když běží, přidá se svit jeho lamp. */
export const KRESLI2 = Object.fromEntries(
  (Object.keys(STROJE2) as K[]).map(k => [
    k,
    (g: GB, r: Rng, o: { on?: boolean }) => {
      const od = g.emi.length;
      TELA[k](g, r, o);
      if (o.on) zapec(g, od, SVETLA[k] ?? []);
    }
  ])
) as unknown as Record<K, Draw>;
export const DILY2: Partial<Record<K, (g: GB) => void>> = {
  vrt: vrtDil,
  katr: katrDil,
  slevarna: slevarnaDil,
  tkalcovna: tkalcovnaDil,
  betonarka: betonarkaDil,
  rafinerie: rafinerieDil,
  kabelovna: kabelovnaDil,
  montaz: montazDil,
  mlyn: mlynDil,
  konzervarna: konzervarnaDil,
  vetrnik: vetrnikDil,
  agregat: agregatDil,
  vodni: vodniDil,
  opravna: opravnaDil,
  delo: deloDil,
  sirena: sirenaDil
};
// stavebnici si bere i třetí sada
export {
  fosny,
  deska,
  tyc,
  hadice,
  rot,
  vl,
  podel,
  kmen,
  fosna,
  zlab,
  zdivo,
  skruz,
  kolecko,
  kontrolka,
  zubate,
  zapec,
  televizor,
  ZAR,
  TEPLO,
  ZELENE,
  RUDE,
  TMA,
  LITINA,
  MED,
  MOSAZ,
  KOV,
  LESK,
  SKLO
};
export type { Svetlo };

// Rekvizity krajů: menší věci do ulic, podle kterých se pozná, kde hráč je. Tvary berou ze stavebnic props-street.ts
// a dominanty.ts. Počátek = střed půdorysu na zemi, záda k −Z, čelo k +Z. Jen barvy vrcholů a svit; sníh přidává materiál.
import type { GB } from '../render/geo';
import { rng, type Rng } from '../core/rng';
import { jeSnih, SEZ } from './sezona';
import {
  V2,
  V3,
  C3,
  Cl,
  CF,
  PI,
  TAU,
  C,
  mx,
  dk,
  sst,
  lp,
  nz,
  nz2,
  worn,
  sub,
  add,
  crs,
  nrm,
  q4,
  t3,
  patch,
  pn,
  tiles,
  rug,
  pipe,
  crv,
  arc,
  ext,
  blob,
  mound,
  chunk,
  stone,
  debris,
  tyre,
  disc,
  rb
} from './props-street';
import {
  Kresli,
  Svetlo,
  slovnik,
  zar,
  zatek,
  nos,
  mezi,
  roh,
  mriz,
  krabice,
  strana,
  okno,
  napis,
  rampouchy,
  lano,
  zebrik,
  kv,
  rot,
  valec,
  sud,
  svitidlo,
  vlnity,
  sedlo,
  stit,
  kolo,
  pas,
  klenba,
  bouda,
  prorva,
  priruba,
  bezSnehu
} from './dominanty';

// ═════════════ společné díly ═════════════
const TM = '#2a2623',
  KOV = '#66645e',
  SEDE = '#8b8172';
/** Dřevo a jiné nestejné povrchy: jemné skvrny kolem základní barvy. */
export const drev =
  (c: Cl, s = 0, k = 0.42) =>
  (p: V3): C3 =>
    dk(c, 1 - k / 2 + k * nz2(p[0] * 3.1 + s, p[1] * 3.1 + s * 1.7, p[2] * 3.1));
/** Kláda z a do b: kůra a na koncích světlé řezy s letokruhy. */
function klada(g: GB, a: V3, b: V3, R: number, s: number, o: { seg?: number; kura?: Cl; rez?: Cl; R2?: number; n?: number } = {}) {
  const seg = o.seg ?? 9,
    R2 = o.R2 ?? R,
    n = o.n ?? 3,
    KU = o.kura ?? '#54402f',
    RZ = o.rez ?? '#c39b68',
    L = Array.from({ length: n + 1 }, (_, i) => i / n);
  pipe(
    g,
    L.map(t => [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)] as V3),
    L.map(t => lp(R, R2, t)),
    p => {
      const q = nz2(p[0] * 2.2 + s, p[1] * 2.2, p[2] * 2.2 + s);
      return mx(dk(KU, 0.7 + 0.6 * q), '#9c7b55', sst(0.64, 0.72, q));
    },
    { seg }
  );
  const T = nrm(sub(b, a)),
    U = nrm(crs(T, Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    W = crs(T, U);
  for (const d of [-1, 1]) {
    const q = d > 0 ? b : a,
      Q = d > 0 ? R2 : R,
      P = (i: number, k: number): V3 => {
        const w = (i / seg) * TAU * d;
        return add(add(q, U, Math.cos(w) * Q * k), W, Math.sin(w) * Q * k);
      };
    for (let i = 0; i < seg; i++) {
      t3(g, q, P(i, 0.5), P(i + 1, 0.5), dk(RZ, 0.78), RZ, RZ);
      q4(g, P(i, 0.5), P(i, 1), P(i + 1, 1), P(i + 1, 0.5), dk(RZ, 0.8), dk(RZ, 0.58), dk(RZ, 0.58), dk(RZ, 0.8));
    }
  }
}
/** Ležící pytel. */
const pytel = (g: GB, x: number, y: number, z: number, c: Cl, s: number, seg = 10) =>
  blob(g, x, y, z, p => dk(c, 0.72 + 0.45 * nz2(p[0] * 4 + s, p[1] * 5, p[2] * 4) + p[1] * 0.5), { seg, n: 6, pow: 0.72, amp: 0.14, s });
/** Kusy uhlí, kamení, ovoce na hromadě: h(x,z) = výška povrchu. */
function hromada(g: GB, r: Rng, n: number, x: number, z: number, s: number, h: (x: number, z: number) => number, col: (i: number) => Cl) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r()),
      X = Math.cos(a) * q * x,
      Z = Math.sin(a) * q * z;
    g.push()
      .t(X, h(X, Z) - s * 0.35, Z)
      .ry(r() * TAU)
      .rz(r.f(-0.4, 0.4));
    chunk(g, s * r.f(0.7, 1.4), s * r.f(0.6, 1.1), s * r.f(0.7, 1.3), col(i), r);
    g.pop();
  }
}
/** Louže na zemi (olej, víno, voda) s leskem. */
const louze = (g: GB, x: number, z: number, c: CF, s: number, e = -1, y = 0.012, seg = 14) => {
  const od = g.nor.length;
  patch(
    g,
    seg,
    2,
    (u, v) => {
      const a = -u * TAU,
        q = (1 - v) * (0.72 + 0.5 * nz(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5 + s));
      return [Math.cos(a) * q * x, y + v * 0.004, Math.sin(a) * q * z];
    },
    c,
    { wrap: true, e }
  );
  bezSnehu(g, od);
};
/** Stěna karoserie mezi dvěma body obrysu: p plech, o okno, d dveře, x rozbité okno. */
type Stena = [number, number, string?];
interface Karos {
  y: [number, number, number, number, number] /*spodek, lišta, okno od–do, střecha*/;
  dole: CF;
  lista: CF;
  nahore: CF;
  strecha: CF;
  on: boolean;
  s: number;
  ram?: Cl;
  vyska?: number;
  sviti?: (i: number) => boolean;
}
/** Tramvaj, trolejbus: obrys (shora proti směru hodin od levého předního rohu) se zdvihne po pásech, okna mají hloubku. */
function karoserie(g: GB, r: Rng, S: Stena[], o: Karos) {
  const [y0, y1, y2, y3, y4] = o.y,
    n = S.length,
    ram = o.ram ?? '#3a3733',
    hx0 = Math.max(...S.map(p => Math.abs(p[0]))),
    hz = Math.max(...S.map(p => Math.abs(p[1]))),
    V = o.vyska ?? 0.32;
  for (let i = 0; i < n; i++) {
    const A = S[i],
      B = S[(i + 1) % n],
      dx = B[0] - A[0],
      dz = B[1] - A[1],
      L = Math.hypot(dx, dz),
      ux = dx / L,
      uz = dz / L,
      P = (x: number, y: number, d = 0): V3 => [A[0] + ux * x - uz * d, y, A[1] + uz * x + ux * d],
      druh = A[2] ?? 'p',
      m = L > 0.8 ? 2 : 1,
      pl = (x0: number, x1: number, a: number, b: number, c: CF, k = m, d = 0) => {
        for (let j = 0; j < k; j++) {
          const Q = [P(lp(x0, x1, j / k), a, d), P(lp(x0, x1, (j + 1) / k), a, d), P(lp(x0, x1, (j + 1) / k), b, d), P(lp(x0, x1, j / k), b, d)],
            K = Q.map(p => (typeof c === 'function' ? c(p, 0, 0) : C(c)));
          q4(g, Q[0], Q[1], Q[2], Q[3], dk(K[0], 0.88), dk(K[1], 0.88), K[2], K[3]);
        }
      },
      sv = o.on && (o.sviti?.(i) ?? true),
      W = '#ffa94d',
      sklo = (x0: number, x1: number, a: number, b: number, d: number) => {
        if (druh == 'x' || !sv) {
          const c = druh == 'x' ? '#0d0c0b' : '#26343b';
          q4(
            g,
            P(x0, a, d),
            P(x1, a, d),
            P(x1, b, d),
            P(x0, b, d),
            dk(c, 0.7),
            dk(c, 0.8),
            mx(c, '#5d7078', druh == 'x' ? 0 : 0.55),
            c,
            druh == 'x' ? 0 : -0.9
          );
        } else {
          const q = (k: number) => dk(mx(W, '#fff0c8', k * 0.5), 0.3 * lp(0.45, 1, k));
          q4(g, P(x0, a, d), P(x1, a, d), P(x1, b, d), P(x0, b, d), q(0.1), q(0.2), q(1), q(0.8), 2, 0.12);
        }
      };
    if (druh == 'd') {
      const D = -0.13;
      for (const [a, b, c, d] of [
        [P(0, y0), P(0, y0, D), P(0, y3, D), P(0, y3)],
        [P(L, y0, D), P(L, y0), P(L, y3), P(L, y3, D)],
        [P(0, y0), P(L, y0), P(L, y0, D), P(0, y0, D)]
      ] as V3[][])
        q4(g, a, b, c, d, '#3b352e', '#1f1b18', '#1f1b18', '#3b352e');
      pl(0, L, y0, y3, dk(ram, 0.8), 1, D);
      for (const k of [0, 1]) {
        const a = (L * k) / 2 + L * 0.07,
          b = (L * (k + 1)) / 2 - L * 0.07;
        sklo(a, b, y1 + 0.05, y3 - 0.1, D + 0.015);
        pl(a, b, y0 + 0.08, y1 - 0.02, o.dole, 1, D + 0.015);
      }
      pl(0, L, y3, y4, o.nahore);
      continue;
    }
    pl(0, L, y0, y1, o.dole);
    pl(0, L, y1, y2, o.lista, 1, 0.012);
    if (druh == 'p') {
      pl(0, L, y2, y4, o.nahore);
      continue;
    }
    const t = Math.min(0.07, L * 0.14),
      D = -0.05;
    pl(0, t, y2, y3, o.nahore, 1);
    pl(L - t, L, y2, y3, o.nahore, 1);
    pl(0, L, y3, y4, o.nahore);
    q4(g, P(t, y2), P(L - t, y2), P(L - t, y2, D), P(t, y2, D), ram);
    q4(g, P(t, y3, D), P(L - t, y3, D), P(L - t, y3), P(t, y3), dk(ram, 0.5));
    q4(g, P(t, y2, D), P(t, y3, D), P(t, y3), P(t, y2), dk(ram, 0.6));
    q4(g, P(L - t, y2), P(L - t, y3), P(L - t, y3, D), P(L - t, y2, D), dk(ram, 0.6));
    sklo(t, L - t, y2, y3, D);
    if (L > 0.8) pl(t, L - t, lp(y2, y3, 0.7), lp(y2, y3, 0.7) + 0.045, ram, 1, D + 0.015);
    if (druh == 'x')
      for (let k = 0; k < 3; k++) {
        const x = r.f(t, L - t - 0.25),
          up = k == 1,
          q = r.f(0.25, 0.6) * (y3 - y2);
        t3(
          g,
          P(x, up ? y3 : y2, D + 0.01),
          up ? P(x + 0.1, y3 - q, D + 0.01) : P(x + 0.28, y2, D + 0.01),
          up ? P(x + 0.26, y3, D + 0.01) : P(x + 0.06, y2 + q, D + 0.01),
          '#7d9298',
          '#4b5b60',
          '#7d9298',
          -0.8
        );
      }
  }
  // střecha: okraj se zaoblí dovnitř
  const R: [number, number][] = [
    [0, y4],
    [0.1, y4 + V * 0.45],
    [0.34, y4 + V * 0.86],
    [Math.min(0.8, hz * 0.7), y4 + V]
  ];
  for (let k = 0; k < R.length; k++)
    for (let i = 0; i < n; i++) {
      const F = (q: Stena, j: number): V3 => {
          const w = R[Math.min(j, R.length - 1)][0];
          return j < R.length ? [q[0] * (1 - w / hx0), R[j][1], q[1] * (1 - w / hz)] : [q[0] * (1 - w / hx0), R[R.length - 1][1] + 0.015, 0];
        },
        A = S[i],
        B = S[(i + 1) % n],
        Q = [F(A, k), F(B, k), F(B, k + 1), F(A, k + 1)],
        K = Q.map(p => (typeof o.strecha === 'function' ? o.strecha(p, 0, 0) : C(o.strecha)));
      q4(g, Q[0], Q[1], Q[2], Q[3], K[0], K[1], K[2], K[3]);
    }
}
/** Loukoťové dřevěné kolo vozu ve svislé rovině, osa Z, střed v počátku. */
function koloVoz(g: GB, R: number, c: Cl, o: { lou?: number; ch?: number[]; seg?: number } = {}) {
  const seg = o.seg ?? 14,
    n = o.lou ?? 8,
    P = (i: number, q: number, z: number): V3 => [Math.cos((i / seg) * TAU) * q, Math.sin((i / seg) * TAU) * q, z];
  for (let i = 0; i < seg; i++) {
    if (o.ch?.includes(i)) continue;
    const k = dk(c, 0.85 + 0.3 * nz(i * 1.7, R * 9));
    for (const z of [0.045, -0.045]) q4(g, P(i, R - 0.09, z), P(i, R, z), P(i + 1, R, z), P(i + 1, R - 0.09, z), k, k, k, k);
    q4(g, P(i, R, 0.045), P(i, R, -0.045), P(i + 1, R, -0.045), P(i + 1, R, 0.045), '#4d4a46', undefined, undefined, undefined, -0.3);
    q4(g, P(i, R - 0.09, -0.045), P(i, R - 0.09, 0.045), P(i + 1, R - 0.09, 0.045), P(i + 1, R - 0.09, -0.045), dk(c, 0.6));
  }
  for (let i = 0; i < n; i++) {
    if (o.ch && i == n - 1) continue;
    const a = ((i + 0.4) / n) * TAU;
    nos(g, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0], [Math.cos(a) * (R - 0.06), Math.sin(a) * (R - 0.06), 0], 0.05, 0.05, dk(c, 0.9), {
      up: [0, 0, 1],
      cap: false
    });
  }
  valec(g, [0, 0, -0.1], [0, 0, 0.1], 0.085, dk(c, 0.7), 8);
}
/** Kus látky mezi čtyřmi rohy s prověšením a záhyby. */
const plachta = (
  g: GB,
  a: V3,
  b: V3,
  c: V3,
  d: V3,
  nu: number,
  nv: number,
  col: CF,
  o: { pruves?: number; zah?: number; s?: number; hole?: (i: number, k: number) => boolean } = {}
) =>
  patch(
    g,
    nu,
    nv,
    (u, v) => {
      const p = [0, 1, 2].map(i => lp(lp(a[i], b[i], u), lp(d[i], c[i], u), v)) as V3;
      p[1] -= (o.pruves ?? 0.1) * 16 * u * (1 - u) * v * (1 - v) + (nz(u * nu * 0.7 + (o.s ?? 0), v * nv * 0.7) - 0.5) * (o.zah ?? 0.04);
      return p;
    },
    col,
    { hole: o.hole }
  );

// ═════════════ seznam ═════════════
/** Ručička pouličních hodin: osa v počátku, špička nahoru. */
export const rucicka = (g: GB, velka: boolean) =>
  velka ? pas(g, [0, -0.06], [0, 0.31], 0.04, 0.018, '#17130f') : pas(g, [0, -0.05], [0, 0.2], 0.055, 0.02, '#17130f');
export const DEF_KRAJOVE = slovnik({
  // sever
  uhelny_vozik: { w: 3, d: 1, h: 1.6, solid: true, box: 'uhlak', cs: 'Uhelný vozík' },
  uzka_kolej: { w: 3, d: 1, h: 0.2, solid: false, cs: 'Úzkokolejka' },
  susak_ryb: { w: 3, d: 1, h: 2, solid: true, cs: 'Sušák ryb' },
  sane_naklad: { w: 3, d: 1, h: 1.3, solid: true, box: 'kozesiny', cs: 'Naložené saně' },
  sudy_nafty: { w: 2, d: 2, h: 1.4, solid: true, box: 'nafta', cs: 'Sudy nafty' },
  // střed
  tramvaj: { w: 12, d: 3, h: 3.4, solid: true, box: 'autobus', cs: 'Tramvaj' },
  hodiny_ulice: { w: 1, d: 1, h: 4, solid: true, cs: 'Hodiny' },
  poutac: { w: 4, d: 1, h: 4, solid: true, cs: 'Poutač' },
  prekazky: { w: 3, d: 1, h: 1.3, solid: true, cs: 'Zátarasy' },
  // povolží
  barka: { w: 12, d: 4, h: 3, solid: true, box: 'naklad', cs: 'Říční bárka' },
  pytle_obili: { w: 2, d: 1, h: 1, solid: true, box: 'obili', cs: 'Pytle obilí' },
  traktor: { w: 4, d: 2, h: 2.4, solid: true, box: 'auto', cs: 'Starý traktor' },
  mlyn_vetrny: { w: 4, d: 4, h: 9, solid: true, box: 'obili', cs: 'Větrný mlýn' },
  // ural
  drat_ostnaty: { w: 3, d: 1, h: 1.1, solid: true, cs: 'Ostnatý drát' },
  hlidkova_vez: { w: 3, d: 3, h: 7, solid: true, box: 'vojsko', cs: 'Hlídková věž' },
  panev: { w: 3, d: 2, h: 2, solid: true, cs: 'Licí pánev' },
  ingoty: { w: 2, d: 1, h: 0.8, solid: true, cs: 'Ingoty' },
  zavora: { w: 5, d: 2, h: 2.8, solid: true, box: 'straz', cs: 'Budka u závory' },
  // západní sibiř
  ropovod: { w: 4, d: 1, h: 1.6, solid: true, cs: 'Ropovod' },
  ropovod_dira: { w: 4, d: 1, h: 1.6, solid: false, kraje: true /*pevné jsou jen oba konce, prasklým místem se projde*/, cs: 'Prasklý ropovod' },
  cisterna: { w: 4, d: 4, h: 4, solid: true, cs: 'Nádrž' },
  chodnik_prkna: { w: 4, d: 2, h: 0.25, solid: false, cs: 'Prkenný chodník' },
  sudy_ropy: { w: 2, d: 1, h: 1, solid: true, cs: 'Sudy z vrtu' },
  // východní sibiř
  klady: { w: 4, d: 2, h: 1.7, solid: true, cs: 'Hromada klád' },
  pila_okruzni: { w: 3, d: 2, h: 1.5, solid: true, box: 'truhlarna', cs: 'Okružní pila' },
  smrk: { w: 2, d: 2, h: 12, solid: true, cs: 'Smrk' },
  parez: { w: 1, d: 1, h: 1, solid: true, cs: 'Pařez' },
  // jakutsko
  teplovod: { w: 4, d: 1, h: 3, solid: true, cs: 'Teplovod' },
  teplovod_brana: { w: 1, d: 6, h: 5, solid: false, kraje: true /*nohy stojí jen na krajních dlaždicích, pod obloukem se projde*/, cs: 'Teplovod' },
  sobi_sane: { w: 3, d: 1, h: 1.6, solid: true, box: 'kozesiny', cs: 'Sobí saně' },
  ledove_bloky: { w: 2, d: 1, h: 1.3, solid: true, cs: 'Ledové kvádry' },
  // dálný východ
  kontejnery: { w: 6, d: 3, h: 5, solid: true, box: 'naklad', cs: 'Lodní kontejnery' },
  site: { w: 3, d: 1, h: 2, solid: true, cs: 'Rybářské sítě' },
  lodka: { w: 4, d: 2, h: 1, solid: true, box: 'paluba', cs: 'Loďka' },
  majak: { w: 4, d: 4, h: 14, solid: true, cs: 'Maják' },
  // jih
  altan: { w: 4, d: 4, h: 5, solid: true, cs: 'Altán' },
  stoh: { w: 3, d: 3, h: 3.4, solid: true, cs: 'Stoh sena' },
  stanek_melouny: { w: 3, d: 2, h: 2.7, solid: true, box: 'ovoce', cs: 'Stánek melounů' },
  vuz: { w: 3, d: 2, h: 1.7, solid: true, cs: 'Selský vůz' },
  // ukrajina
  cedule_zareni: { w: 1, d: 1, h: 2.2, solid: true, cs: 'Pozor záření' },
  trolejbus: { w: 10, d: 3, h: 4, solid: true, box: 'autobus', cs: 'Trolejbus' },
  studna: { w: 2, d: 2, h: 5, solid: true, cs: 'Vahadlová studna' },
  kolonka: { w: 1, d: 1, h: 1.4, solid: true, cs: 'Uliční pumpa' },
  // pobaltí
  lucerna: { w: 1, d: 1, h: 4, solid: true, cs: 'Lucerna' },
  raselina: { w: 2, d: 1, h: 1.3, solid: true, cs: 'Borky rašeliny' },
  kasna: { w: 3, d: 3, h: 3, solid: true, cs: 'Kašna' },
  vyveska: { w: 1, d: 1, h: 3.2, solid: true, cs: 'Vývěska' },
  // kavkaz
  stul_hostina: { w: 4, d: 2, h: 1.4, solid: true, cs: 'Prostřený stůl' },
  zidka_kamen: { w: 3, d: 1, h: 1.1, solid: true, cs: 'Kamenná zídka' },
  sudy_vino: { w: 2, d: 1, h: 1.5, solid: true, box: 'vino', cs: 'Sudy vína' },
  pec_tone: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Hliněná pec' },
  // kazachstán
  jurta: { w: 5, d: 5, h: 3.5, solid: true, box: 'jurta', cs: 'Jurta' },
  velbloud: { w: 2, d: 1, h: 2, solid: true, cs: 'Velbloud' },
  stupen_rakety: { w: 8, d: 3, h: 2.8, solid: true, cs: 'Raketový stupeň' },
  vetrnik: { w: 2, d: 2, h: 8, solid: true, cs: 'Větrná pumpa' },
  // střední asie
  bazar: { w: 3, d: 2, h: 2.7, solid: true, box: 'bazar', cs: 'Tržní stánek' },
  koberce: { w: 3, d: 1, h: 1.8, solid: true, cs: 'Koberce' },
  dzbany: { w: 2, d: 1, h: 1.3, solid: true, box: 'dzbany', cs: 'Hliněné džbány' },
  cajovna: { w: 3, d: 3, h: 2.8, solid: true, box: 'cajovna', cs: 'Čajovna' },
  saxaul: { w: 2, d: 2, h: 3, solid: true, cs: 'Saxaul' }
});
export type Rekvizita = keyof typeof DEF_KRAJOVE;

/** Světla rekvizit (stejný tvar jako LIGHTS v props.ts), svítí při on. */
export const SVETLA_KRAJOVE: Partial<Record<Rekvizita, Svetlo>> = {
  tramvaj: { color: 0xffb35a, int: 7, dist: 9, y: 1.9, z: 2.1 },
  hodiny_ulice: { color: 0xffd9a0, int: 20, dist: 9, y: 3.3, z: 0.4 },
  poutac: { color: 0xffc27a, int: 26, dist: 9, y: 4.3, z: 0.95 },
  barka: { color: 0xffb35a, int: 6, dist: 8, y: 2.5, z: 1.6 },
  hlidkova_vez: { color: 0xffe2b0, int: 60, dist: 15, y: 5.2, z: 2.2 },
  panev: { color: 0xff6a24, int: 9, dist: 9, y: 2.5, z: 0.5, flicker: 0.15 },
  ingoty: { color: 0xff6a2a, int: 1.8, dist: 5, y: 1.05, flicker: 0.12 },
  zavora: { color: 0xffb35a, int: 6, dist: 8, y: 2.1, z: 1.7 },
  majak: { color: 0xffd9a0, int: 110, dist: 26, y: 12.6 },
  altan: { color: 0xffa850, int: 6, dist: 8, y: 2.35, flicker: 0.12 },
  stanek_melouny: { color: 0xffb35a, int: 5, dist: 7, y: 1.75, z: 0.55 },
  trolejbus: { color: 0xffb35a, int: 6, dist: 8, y: 1.9, z: 2.1 },
  lucerna: { color: 0xffb35a, int: 20, dist: 9, y: 3.1 },
  stul_hostina: { color: 0xffa850, int: 4, dist: 6, y: 1.75, z: 0.2, flicker: 0.25 },
  pec_tone: { color: 0xff7a30, int: 4, dist: 6, y: 1.2, flicker: 0.3 },
  jurta: { color: 0xffa04a, int: 9, dist: 9, y: 1.4, z: 3.3, flicker: 0.2 },
  bazar: { color: 0xffb35a, int: 6, dist: 7, y: 2.0, z: 1.2 },
  cajovna: { color: 0xffa94d, int: 8, dist: 8, y: 2.0, z: 0.6 }
};

/** Kus úzkokolejky přesně na tři dlaždice: pražce shnilé, díly na sebe navazují. */
function uzkaKolej(g: GB, r: Rng, s: number) {
  for (let i = 0; i < 6; i++)
    kv(g, -1.25 + i * 0.5 + r.f(-0.04, 0.04), 0, 0, 0.19, 0.08, 0.96, dk('#4a3a2a', r.f(0.7, 1.15)), { ry: r.f(-0.06, 0.06), b: 0.02 });
  for (const z of [-0.29, 0.29]) {
    nos(g, [-1.5, 0.1, z], [1.5, 0.1, z], 0.1, 0.04, '#5b3a26', { n: 4 });
    nos(g, [-1.5, 0.17, z], [1.5, 0.17, z], 0.05, 0.1, (p: V3) => mx('#8a7a6a', '#5b3a26', sst(0.4, 0.6, nz(p[0] * 2 + s, z))), { n: 6, e: -0.3 });
  }
}

/** Takhle je u mlýna napsané, že se točí: křídla kreslí hybe.ts. */
export const TOCI = 'toci';
/** Kde má mlýn osu křídel. */
export const MLYN_OSA = [-0.07, 5.27, 1.71] as const;
/** Čtyři mřížová křídla kolem osy. Ve starém mlýně drží plátno na dvou a jedno je ulomené, `cela` = opravená. */
export function mlynKridla(g: GB, s: number, cela: boolean) {
  const TR = drev('#6b563f', s, 0.5),
    r = rng(Math.round(s * 1e4) + 7);
  kv(g, 0, -0.2, -0.14, 0.42, 0.4, 0.24, '#4a3a2a', { b: 0.04 });
  for (let k = 0; k < 4; k++) {
    g.push().rz((k * PI) / 2);
    const L = k == 1 && !cela ? 2.0 : 3.45;
    nos(g, [0, 0, 0], [0, L, 0], 0.13, 0.1, TR, { n: 3 });
    const m = Math.floor((L - 0.6) / 0.33);
    for (let i = 0; i <= m; i++) {
      if (!cela && ((k == 0 && i == 5) || (k == 3 && i == 3))) continue;
      const y = 0.62 + i * 0.33;
      nos(g, [-0.1, y, 0.03], [0.72, y + r.f(-0.03, 0.03), 0.03 + 0.08], 0.05, 0.05, SEDE, { cap: false });
    }
    nos(g, [0.7, 0.6, 0.1], [0.7, 0.62 + m * 0.33, 0.1], 0.05, 0.05, SEDE, { n: 2 });
    nos(g, [0.34, 0.6, 0.07], [0.34, 0.62 + m * 0.33, 0.07], 0.04, 0.04, SEDE, { cap: false });
    if (cela || k != 1)
      patch(
        g,
        4,
        9,
        (u, v) => {
          const yy = k == 3 && !cela ? lp(0.6, 1.9, v) : lp(0.6, L - 0.12, v);
          return [0.03 + u * 0.69, yy, 0.0 - 0.05 + 0.1 * Math.sin(u * PI) * 0.5 + 0.04 * nz(u * 4, yy * 3, s)];
        },
        p => dk('#cdbf9f', 0.72 + 0.4 * nz2(p[0] * 3 + s, p[1] * 2)),
        {
          both: true,
          hole: (i, j) =>
            !cela &&
            ((k == 0 && j > 6 && i > 1) ||
              (k == 2 && ((j == 3 && i > 0) || (j == 4 && i > 1) || (j > 7 && i < 2))) ||
              (k == 3 && j == 8 && i % 2 == 0))
        }
      );
    if (k == 1 && !cela) for (const x of [-0.04, 0.03]) nos(g, [x, L - 0.05, 0], [x * 2.4, L + 0.22, 0.02], 0.04, 0.05, '#b39468');
    g.pop();
  }
}
export const KRAJOVE: Record<Rekvizita, Kresli> = {
  // ——— sever ———
  uhelny_vozik(g, r) {
    const s = r.f(0, 40),
      MO = worn('#4d6c7a', 0.46, { s, f: 2.6, low: 0.75 }),
      RZ = worn('#4a4340', 0.5, { s: s + 3, f: 3 }),
      ZL = worn('#c99a34', 0.3, { s: s + 5, f: 4 });
    uzkaKolej(g, r, s);
    // některému vozíku vyskočilo kolo a naklání se, ostatní stojí na kolejích
    const sel = r.ch(0.35) ? 1 : 0.15,
      cislo = r.ch(0.8) ? String(r.int(2, 48)) : '';
    g.push()
      .t(-0.12 * sel, 0.2, -0.03 * sel)
      .rz(0.045 * sel)
      .rx(0.05 * sel)
      .ry(-0.03 * sel)
      .s(1, 1, 0.92);
    for (const x of [-0.5, 0.5]) {
      valec(g, [x, 0.14, -0.4], [x, 0.14, 0.4], 0.035, TM, 6);
      for (const z of [-0.3, 0.3]) {
        priruba(g, [x, 0.14, z], [0, 0, 1], 0.17, 0.09, RZ, 12);
        priruba(g, [x, 0.14, z + Math.sign(z) * 0.06], [0, 0, 1], 0.07, 0.06, '#7a6a58', 7);
      }
    }
    for (const z of [-0.2, 0.2]) kv(g, 0, 0.2, z, 1.95, 0.13, 0.1, RZ, { b: 0.015 });
    for (const x of [-1, 1]) (kv(g, x * 1.0, 0.18, 0, 0.12, 0.17, 0.5, RZ, { b: 0.02 }), kv(g, x * 1.1, 0.23, 0, 0.12, 0.08, 0.16, TM, { b: 0.02 }));
    // koryto do V z plechu, na čelech rozevřené
    const PR: V2[] = [
      [0.455, 1.12],
      [0.43, 0.72],
      [0.24, 0.35],
      [-0.24, 0.35],
      [-0.43, 0.72],
      [-0.455, 1.12]
    ];
    patch(
      g,
      6,
      5,
      (u, v) => {
        const p = PR[Math.round(v * 5)],
          x = (u - 0.5) * lp(1.55, 1.95, sst(0.35, 1.1, p[1]));
        return [-x, p[1], p[0]];
      },
      p => dk(MO(p), lp(0.6, 1.1, sst(0.35, 1.0, p[1]))),
      { flat: true, both: true }
    );
    for (const q of [-1, 1]) {
      const F = PR.map(p => [q * lp(0.775, 0.975, sst(0.35, 1.1, p[1])), p[1], p[0]] as V3),
        M: V3 = [q * 0.88, 0.74, 0];
      for (let i = 0; i < 6; i++) {
        const a = F[i],
          b = F[(i + 1) % 6],
          K = (p: V3) => dk(MO(p), lp(0.6, 1.1, sst(0.35, 1.0, p[1])));
        q > 0 ? t3(g, M, b, a, K(M), K(b), K(a)) : t3(g, M, a, b, K(M), K(a), K(b));
      }
    }
    for (const z of [-0.46, 0.46]) nos(g, [-0.99, 1.12, z], [0.99, 1.12, z], 0.06, 0.07, ZL, { n: 4 });
    for (const x of [-0.98, 0.98]) nos(g, [x, 1.12, -0.46], [x, 1.12, 0.46], 0.06, 0.07, ZL, { n: 2 });
    for (const x of [-0.55, 0, 0.55]) for (const q of [-1, 1]) nos(g, [x, 0.4, q * 0.29], [x, 1.08, q * 0.475], 0.07, 0.04, RZ, { cap: false });
    // číslo a závěsný hák
    g.push().t(-0.275, 0.73, 0.463).rx(0.05);
    // každý vozík má svoje číslo, na některém už ho rez sežrala
    if (cislo) napis(g, cislo, 0.24, '#d8cfb4', { t: 0.045 });
    g.pop();
    pipe(
      g,
      crv(
        [
          [1.12, 0.3, 0],
          [1.24, 0.28, 0],
          [1.28, 0.2, 0],
          [1.2, 0.14, 0]
        ],
        6
      ),
      0.025,
      KOV,
      { seg: 5 }
    );
    // uhlí: lesklé kusy na kopci
    const H = (x: number, z: number) => 1.02 + 0.3 * Math.max(0, 1 - (x / 0.95) ** 2) * Math.max(0, 1 - (z / 0.5) ** 2);
    patch(
      g,
      8,
      5,
      (u, v) => {
        const x = (u - 0.5) * 1.9,
          z = (0.5 - v) * 0.88;
        return [x, H(x, z), z];
      },
      p => dk('#1b1b1e', 0.8 + nz(p[0] * 6, p[2] * 6, s)),
      { flat: true }
    );
    hromada(g, r, 14, 0.86, 0.4, 0.17, H, () => dk('#1f1f23', r.f(0.7, 1.3)));
    // čerstvě nasypané kusy zůstávají černé, sníh drží jen na starých
    const od = g.nor.length;
    hromada(
      g,
      r,
      32,
      0.84,
      0.38,
      0.2,
      (x, z) => H(x, z) + 0.03,
      i => dk(i % 5 ? '#26262b' : '#454850', r.f(0.6, 1.5))
    );
    bezSnehu(g, od);
    // lopata zapíchnutá do uhlí
    nos(g, [-0.35, 1.05, 0.05], [-0.62, 1.5, -0.1], 0.04, 0.04, '#a07c50', { n: 2 });
    nos(g, [-0.7, 1.46, -0.12], [-0.54, 1.54, -0.08], 0.04, 0.04, '#a07c50');
    kv(g, -0.32, 0.98, 0.06, 0.24, 0.22, 0.03, KOV, { rz: 0.5, plain: true, e: -0.35 });
    g.pop();
    for (let i = 0; i < 9; i++) {
      g.push()
        .t(r.f(0.7, 1.3), 0, r.f(0.05, 0.36))
        .ry(r() * 6);
      const q = r.f(0.08, 0.17);
      chunk(g, q, q * 0.8, q, '#1f1f23', r);
      g.pop();
    }
  },
  uzka_kolej(g, r) {
    uzkaKolej(g, r, r.f(0, 40));
  },
  susak_ryb(g, r) {
    const s = r.f(0, 40),
      D = drev('#8b7f6e', s, 0.5),
      ryba = (L: number, c: Cl, br: Cl, ot: boolean) => {
        const T: V2[] = [
          [0.13, 0],
          [0.035, -0.12],
          [0.1, -0.3],
          [0.125, -0.52],
          [0.1, -0.76],
          [0.055, -0.92],
          [0, -1]
        ];
        patch(
          g,
          6,
          6,
          (u, v) => {
            const [w, y] = T[Math.round(v * 6)],
              a = u * TAU,
              z = y > -0.05 ? 0.16 : 0.42;
            return [Math.cos(a) * w * L * 1.15, y * L, Math.sin(a) * w * L * z];
          },
          (p, u, v) => {
            const l = Math.sin(u * TAU);
            return v > 0.8 ? dk(c, 0.42) : mx(mx(c, br, sst(-0.2, 0.7, ot ? l : -l)), '#2c2f31', 0.35 * (v < 0.1 ? 1 : 0));
          },
          { wrap: true, flip: true, e: -0.25 }
        );
      };
    // kozy ze zkřížených klacků
    for (const x of [-1.3, 1.3]) {
      const k = Math.sign(x);
      pipe(
        g,
        [
          [x + 0.06 * k, 0, 0.44],
          [x, 0.9, 0.18],
          [x - 0.02 * k, 1.96, -0.16]
        ],
        [0.05, 0.045, 0.035],
        D,
        { seg: 6 }
      );
      pipe(
        g,
        [
          [x - 0.05 * k, 0, -0.44],
          [x, 0.9, -0.16],
          [x + 0.03 * k, 1.92, 0.15]
        ],
        [0.05, 0.045, 0.035],
        D,
        { seg: 6 }
      );
      nos(g, [x, 0.55, -0.32], [x, 0.55, 0.32], 0.05, 0.05, D);
      for (let i = 0; i < 3; i++) priruba(g, [x, 1.42 + i * 0.035, 0], [0, 1, 0], 0.085 - i * 0.012, 0.035, '#b7a784', 6);
    }
    pipe(
      g,
      [
        [-1.48, 1.52, 0.02],
        [0, 1.46, 0],
        [1.48, 1.53, -0.02]
      ],
      [0.045, 0.04, 0.035],
      D,
      { seg: 6 }
    );
    pipe(
      g,
      [
        [-1.46, 0.98, 0.3],
        [0.2, 0.95, 0.3],
        [1.44, 1.0, 0.29]
      ],
      [0.035, 0.035, 0.03],
      D,
      { seg: 6 }
    );
    // horní řada velkých ryb, dolní řada menších; dvě místa prázdná
    for (let i = 0; i < 9; i++) {
      if (i == 6) continue;
      const or = i % 3 != 1;
      g.push()
        .t(-1.08 + i * 0.27 + r.f(-0.03, 0.03), 1.5, 0.045)
        .ry(r.f(-0.25, 0.35))
        .rz(r.f(-0.05, 0.05));
      ryba(r.f(0.56, 0.68), or ? '#8b9599' : '#7c878c', or ? '#d0602f' : '#b9c0bf', true);
      g.pop();
    }
    for (let i = 0; i < 8; i++) {
      if (i == 2) continue;
      g.push()
        .t(-1.0 + i * 0.29 + r.f(-0.03, 0.03), 0.97, 0.33)
        .ry(r.f(-0.3, 0.3))
        .rz(r.f(-0.06, 0.06));
      ryba(r.f(0.4, 0.5), '#7f8a8e', i % 2 ? '#c96a3a' : '#aeb6b6', true);
      g.pop();
    }
    // bednička se solí a nožem, spadlá ryba
    g.push().t(0.95, 0, 0.08).ry(0.2);
    bouda(g, 0.62, 0.3, 0.44, '#9a8361');
    q4(g, [-0.3, 0.24, 0.21], [0.3, 0.24, 0.21], [0.3, 0.24, -0.21], [-0.3, 0.24, -0.21], '#c9cdcb', '#dcdedb');
    g.pop();
    g.push()
      .t(-0.95, 0.06, 0.05)
      .ry(0.7)
      .rx(PI / 2);
    ryba(0.55, '#8b9599', '#d0602f', true);
    g.pop();
  },
  sane_naklad(g, r) {
    const s = r.f(0, 40),
      D = drev('#8a6a45', s, 0.5),
      PL = (p: V3): C3 => dk('#5f6a4b', 0.62 + 0.75 * nz2(p[0] * 2.6 + s, p[1] * 3.4, p[2] * 2.6));
    for (const z of [-0.37, 0.37]) {
      pipe(
        g,
        crv(
          [
            [-1.42, 0.05, z],
            [-0.5, 0.05, z],
            [0.7, 0.05, z],
            [1.12, 0.12, z],
            [1.36, 0.36, z * 0.96],
            [1.38, 0.68, z * 0.9]
          ],
          14
        ),
        0.045,
        D,
        { seg: 6, cap: true }
      );
      for (const x of [-1.1, -0.45, 0.2, 0.8]) nos(g, [x, 0.06, z], [x, 0.36, z * 0.92], 0.06, 0.06, D, { cap: false });
      nos(g, [-1.3, 0.37, z * 0.94], [1.0, 0.37, z * 0.94], 0.06, 0.07, D, { n: 4 });
      nos(g, [1.0, 0.37, z * 0.94], [1.38, 0.6, z * 0.9], 0.045, 0.045, D);
    }
    nos(g, [1.37, 0.66, -0.36], [1.37, 0.66, 0.36], 0.06, 0.06, D);
    for (let i = 0; i < 9; i++)
      if (i != 5) kv(g, -1.18 + i * 0.27, 0.4, 0, 0.2, 0.035, 0.86, dk('#8a6a45', r.f(0.65, 1.15)), { ry: r.f(-0.05, 0.05), plain: true });
    // náklad: plachtou krytý ranec, bedna, kanystr, stočená houně
    g.push().t(-0.45, 0.74, 0);
    blob(g, 0.72, 0.42, 0.42, PL, { seg: 14, n: 8, pow: 0.62, amp: 0.16, s });
    for (const x of [-0.36, 0.05, 0.42]) {
      const P = Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * TAU,
          c = Math.cos(a),
          t = Math.sin(a),
          k = 1 / (Math.abs(c) ** 3 + Math.abs(t) ** 3) ** 0.33;
        return [x + 0.03 * Math.sin(a * 2), t * k * 0.42, c * k * 0.44] as V3;
      });
      pipe(g, P, 0.02, '#c2ab7c', { seg: 4 });
    }
    g.pop();
    g.push().t(0.56, 0.42, 0.02).ry(0.06);
    bouda(g, 0.62, 0.48, 0.66, '#a5834f');
    kv(g, 0, 0.47, 0, 0.66, 0.04, 0.7, dk('#a5834f', 1.05), { b: 0.01 });
    for (const x of [-0.2, 0.2]) nos(g, [x, 0.0, 0.345], [x, 0.5, 0.345], 0.06, 0.03, '#5a4630');
    // červený kanystr nahoře
    g.push().t(0.05, 0.51, 0.02).ry(0.5);
    kv(g, 0, 0, 0, 0.34, 0.42, 0.15, worn('#a5281c', 0.22, { s, f: 5 }), { b: 0.03 });
    for (const d of [-1, 1]) nos(g, [-0.11 * d, 0.07, 0.08], [0.11 * d, 0.34, 0.08], 0.03, 0.02, '#7c1c14', { up: [0, 0, 1] });
    nos(g, [-0.09, 0.47, 0], [0.07, 0.47, 0], 0.03, 0.03, '#7c1c14');
    valec(g, [0.12, 0.4, 0], [0.15, 0.48, 0], 0.035, TM, 6);
    g.pop();
    g.pop();
    valec(g, [-0.98, 1.16, -0.26], [-0.1, 1.2, -0.2], 0.13, p => mx('#8c2f24', '#3b4a5c', Math.floor(p[0] * 9) % 2 ? 1 : 0), 9);
    // lopata po straně, tažné lano na zemi
    nos(g, [-1.38, 0.52, 0.46], [0.1, 0.62, 0.465], 0.035, 0.035, '#b08a58');
    kv(g, -1.36, 0.38, 0.47, 0.2, 0.26, 0.02, KOV, { plain: true, e: -0.35 });
    pipe(
      g,
      crv(
        [
          [1.38, 0.58, -0.3],
          [1.44, 0.2, -0.1],
          [1.4, 0.025, 0.12],
          [1.15, 0.025, 0.2],
          [0.98, 0.025, 0.05]
        ],
        12
      ),
      0.022,
      '#c2ab7c',
      { seg: 4 }
    );
    pipe(
      g,
      crv(
        [
          [1.38, 0.58, 0.3],
          [1.45, 0.25, 0.24],
          [1.4, 0.03, 0.14]
        ],
        6
      ),
      0.022,
      '#c2ab7c',
      { seg: 4 }
    );
  },
  sudy_nafty(g, r) {
    const s = r.f(0, 40),
      S = (c: Cl, k: number, pr?: Cl) => {
        const f = worn(c, 0.34, { s: s + k, f: 3.4, low: 0.25 });
        return (p: V3): C3 => (pr && p[1] > 0.32 && p[1] < 0.56 ? mx(f(p), pr, 0.72) : f(p));
      },
      R = 0.3,
      H = 0.92;
    louze(g, 0.45, 0.42, p => mx('#0d0c10', '#33405a', sst(0.45, 0.7, nz2(p[0] * 4 + s, p[2] * 4))), s, -1);
    const L: [number, number, Cl, Cl?][] = [
      [-0.62, -0.58, '#3f6b86', '#d2ccb8'],
      [0.04, -0.62, '#8c3426'],
      [0.66, -0.55, '#5f6a48', '#d0a83a'],
      [-0.64, 0.12, '#8c3426', '#d2ccb8']
    ];
    for (const [x, z, c, pr] of L)
      (g
        .push()
        .t(x, 0, z)
        .ry(r() * 6)
        .rz(r.f(-0.02, 0.02)),
        sud(g, R, H, S(c, x * 7, pr), 12),
        kv(g, 0.14, H * 0.965, 0, 0.09, 0.05, 0.09, TM, { plain: true }),
        g.pop());
    // převržený sud s vytékající naftou
    (g
      .push()
      .t(-0.18, 0.31, 0.62)
      .ry(0.22)
      .rz(-PI / 2),
      sud(g, R, H, S('#3f6b86', 9), 12),
      priruba(g, [0.16, H, 0.1], [0, 1, 0], 0.045, 0.06, TM, 6),
      g.pop());
    pipe(
      g,
      [
        [0.73, 0.2, 0.48],
        [0.8, 0.08, 0.5],
        [0.72, 0.02, 0.52]
      ],
      [0.03, 0.035, 0.05],
      '#121015',
      { seg: 5, e: -1 }
    );
    // ruční pumpa na prostředním sudu, hadice visí k zemi
    g.push().t(0.02, H, -0.6);
    valec(g, [0, 0, 0], [0, 0.42, 0], 0.045, KOV, 7);
    priruba(g, [0, 0.34, 0], [0, 0, 1], 0.12, 0.13, worn('#b3352a', 0.25, { s, f: 5 }), 10);
    nos(g, [0, 0.34, 0.09], [0.17, 0.5, 0.09], 0.03, 0.03, KOV);
    valec(g, [0.17, 0.5, 0.06], [0.17, 0.5, 0.2], 0.022, '#a07c50', 5);
    pipe(
      g,
      crv(
        [
          [-0.05, 0.38, 0.04],
          [-0.24, 0.42, 0.2],
          [-0.32, 0.0, 0.42],
          [-0.26, -0.6, 0.52],
          [-0.05, -0.86, 0.62],
          [0.2, -0.88, 0.68]
        ],
        14
      ),
      0.03,
      '#1d1b1a',
      { seg: 5 }
    );
    g.pop();
    // kanystr a trychtýř
    g.push().t(0.72, 0, 0.06).ry(-0.4);
    kv(g, 0, 0, 0, 0.36, 0.46, 0.17, worn('#5f6a48', 0.3, { s: s + 4, f: 5 }), { b: 0.03 });
    for (const d of [-1, 1]) nos(g, [-0.12 * d, 0.08, 0.09], [0.12 * d, 0.36, 0.09], 0.03, 0.02, '#454d34', { up: [0, 0, 1] });
    for (const x of [-0.08, 0, 0.08]) nos(g, [x - 0.03, 0.5, 0], [x + 0.03, 0.5, 0], 0.03, 0.05, '#454d34');
    g.pop();
  },
  // ——— střed ———
  tramvaj(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      // na staré pohlednici ještě jezdí
      cela = o.txt === 'cele',
      CE = worn(cela ? '#a8301f' : '#8f2a1f', cela ? 0.06 : 0.36, { s, f: 1.1, low: cela ? 0.2 : 0.85 }),
      KR = worn(cela ? '#e2d3a8' : '#cfc09a', cela ? 0.05 : 0.26, { s: s + 4, f: 1.0 }),
      ST = worn('#8a8576', cela ? 0.1 : 0.34, { s: s + 8, f: 1.2 }),
      // obrys: čelo +X zaoblené, okna, dvoje dveře na straně k divákovi
      Zs = 1.2,
      S: Stena[] = [[-5.55, Zs, 'd']];
    const dr = ['o', 'o', 'x', 'd', 'o', 'o', 'o', 'x', 'd'].map(k => (cela && k === 'x' ? 'o' : k));
    let x = -4.55;
    for (const k of dr) (S.push([x, Zs, k]), (x += k == 'd' ? 1.15 : 1.09));
    S.push([x, Zs, 'p'], [5.55, 1.02, 'o'], [5.86, 0.55, 'o'], [5.86, -0.55, 'o'], [5.55, -1.02, 'p'], [x, -Zs, 'o']);
    for (let i = 1; i < 9; i++) S.push([x - i * 1.15, -Zs, i % 4 == 3 && !cela ? 'x' : 'o']);
    S.push([-5.55, -Zs, 'p'], [-5.86, -0.75, 'o'], [-5.86, 0.75, 'p']);
    // podvozky
    for (const X of [-3.5, 3.5]) {
      kv(g, X, 0.2, 0, 2.1, 0.42, 1.9, '#26221f', { b: 0.05 });
      for (const q of [-0.72, 0.72])
        for (const z of [-0.86, 0.86])
          (priruba(g, [X + q, 0.33, z], [0, 0, 1], 0.33, 0.12, '#4d4540', 14),
            priruba(g, [X + q, 0.33, z * 1.09], [0, 0, 1], 0.12, 0.08, '#6b5a4a', 8));
    }
    // vůz vyjetý z kolejí: předek kleslý a stočený
    g.push();
    if (!cela) g.t(0, 0.02, 0).ry(0.018).rz(-0.014).rx(0.014);
    karoserie(g, r, S, {
      y: [0.44, 1.18, 1.32, 2.32, 2.62],
      dole: CE,
      lista: '#d8caa2',
      nahore: KR,
      strecha: ST,
      on,
      s,
      vyska: 0.3,
      sviti: i => (i < 12 ? i % 5 != 1 : i < 15 || i % 3 == 0)
    });
    // čelo: světlomet, spřáhlo, nárazník, číslo linky
    g.push()
      .t(5.87, 0, 0)
      .ry(PI / 2);
    priruba(g, [0, 0.86, 0.02], [0, 0, 1], 0.2, 0.1, ST, 14);
    g.push().t(0, 0.86, 0.08);
    {
      const [c, e] = zar('#ffe0a8', 0.9);
      disc(g, 0.16, on ? c : '#6d7a7c', { seg: 12, e: on ? e : -0.9 });
    }
    g.pop();
    kv(g, 0, 0.36, 0.02, 1.7, 0.16, 0.12, TM, { b: 0.03 });
    kv(g, 0, 0.42, 0.06, 0.24, 0.14, 0.18, KOV, { b: 0.03 });
    g.pop();
    g.push()
      .t(5.62, 2.5, 0)
      .ry(PI / 2);
    kv(g, 0, 0, 0, 0.8, 0.44, 0.34, KR, { b: 0.04 });
    {
      const [c, e] = zar('#ffe6b8', 0.55);
      q4(
        g,
        [-0.32, 0.06, 0.175],
        [0.32, 0.06, 0.175],
        [0.32, 0.38, 0.175],
        [-0.32, 0.38, 0.175],
        on ? c : '#c9bf9f',
        undefined,
        undefined,
        undefined,
        on ? e : 0
      );
    }
    (g.t(0, 0.09, 0.185), napis(g, cela || !o.txt ? '5' : o.txt, 0.26, '#1a1512', { t: 0.06 }));
    g.pop();
    // střecha: větráky, odporník, složený sběrač nakřivo
    for (const X of [-4.6, -2.6, 2.4, 4.2]) kv(g, X, 2.86, 0, 0.62, 0.14, 0.42, ST, { b: 0.04 });
    kv(g, -1.1, 2.86, 0, 1.3, 0.22, 0.95, worn('#5a5650', 0.4, { s, f: 2 }), { b: 0.04 });
    for (const z of [-0.5, 0.5]) nos(g, [0.2, 3.02, z], [1.7, 3.02, z], 0.05, 0.05, TM);
    for (const X of [0.3, 1.6]) for (const z of [-0.5, 0.5]) kv(g, X, 2.86, z, 0.1, 0.16, 0.1, '#7c4a34', { plain: true });
    for (const z of [-0.45, 0.45])
      (nos(g, [0.3, 3.06, z], [2.0, 3.2, z * 0.8], 0.04, 0.04, '#a5442c'),
        nos(g, [2.0, 3.2, z * 0.8], [0.5, 3.34, z * 0.9], 0.035, 0.035, '#a5442c'));
    nos(g, [0.5, 3.36, -0.82], [0.62, 3.36, 0.82], 0.07, 0.05, '#a5442c');
    g.pop();
    if (cela) return;
    // utržený kus drátu přes střechu na zem
    pipe(
      g,
      crv(
        [
          [-3.4, 0.03, 1.42],
          [-2.9, 0.4, 1.38],
          [-2.6, 1.8, 1.32],
          [-2.2, 2.96, 0.8],
          [-1.6, 3.1, -0.4],
          [-0.8, 2.98, -1.0]
        ],
        16
      ),
      0.022,
      '#171513',
      { seg: 4 }
    );
  },
  hodiny_ulice(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZE = worn('#33473e', 0.4, { s, f: 3.2, low: 0.7 }),
      ZL = '#a5854a';
    kv(g, 0, 0, 0, 0.8, 0.14, 0.8, zatek('#8b877b', { s }), { b: 0.03 });
    g.push().t(-0.06, 0.12, -0.04).rz(-0.03).rx(0.02);
    rot(
      g,
      [
        [0.3, 0],
        [0.31, 0.1],
        [0.22, 0.18],
        [0.2, 0.62],
        [0.25, 0.68],
        [0.24, 0.76],
        [0.12, 0.86],
        [0.085, 1.0],
        [0.075, 2.4],
        [0.13, 2.46],
        [0.13, 2.54],
        [0.08, 2.6],
        [0.08, 2.78],
        [0.24, 2.9]
      ],
      ZE,
      { seg: 12 }
    );
    for (const y of [0.4])
      for (let i = 0; i < 4; i++)
        (g
          .push()
          .ry((i * PI) / 2)
          .t(0, y, 0.19),
          kv(g, 0, -0.12, 0, 0.2, 0.26, 0.05, ZE, { b: 0.02 }),
          g.pop());
    for (const q of [-1, 1])
      pipe(
        g,
        crv(
          [
            [q * 0.07, 2.42, 0],
            [q * 0.26, 2.52, 0],
            [q * 0.3, 2.72, 0],
            [q * 0.18, 2.74, 0]
          ],
          8
        ),
        0.022,
        ZE,
        { seg: 5 }
      );
    // hlava: krychle s ciferníkem na každé straně
    g.push().t(0, 2.88, 0);
    kv(g, 0, 0, 0, 0.92, 0.07, 0.92, ZE, { b: 0.02 });
    kv(g, 0, 0.07, 0, 0.84, 0.82, 0.84, dk('#33473e', 0.6), { b: 0.02 });
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) nos(g, [x, 0.05, z], [x, 0.9, z], 0.08, 0.08, ZE);
    kv(g, 0, 0.88, 0, 0.96, 0.06, 0.96, ZE, { b: 0.02 });
    rot(
      g,
      [
        [0.62, 0.94],
        [0.3, 1.02],
        [0.09, 1.1],
        [0, 1.13]
      ],
      ZE,
      { seg: 4, a0: PI / 4, a1: PI / 4 + TAU, flat: true }
    );
    for (let S = 0; S < 4; S++)
      strana(g, 0.84, 0.84, S, g => {
        const ro = S == 3,
          [c, e] = zar('#ffe2b4', 0.4),
          sv = on && !ro;
        g.t(0, 0.48, 0.006);
        disc(g, 0.375, p => (sv ? dk(c, 1 - 0.25 * Math.hypot(p[0], p[1])) : C('#cfc8b2')), { seg: 18, e: sv ? e : 0, mid: sv ? c : '#ddd6c0' });
        const P = Array.from({ length: 19 }, (_, i) => [Math.cos((i / 18) * TAU) * 0.385, Math.sin((i / 18) * TAU) * 0.385, 0.01] as V3);
        pipe(g, P, 0.028, ZL, { seg: 4 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          pas(g, [Math.cos(a) * 0.27, Math.sin(a) * 0.27], [Math.cos(a) * 0.345, Math.sin(a) * 0.345], i % 3 ? 0.028 : 0.05, 0.012, '#17130f');
        }
        // zastavené: všechny strany ukazují totéž, jen na jedné malá ručička spadla. Natáhl je někdo? Pak jsou ručičky zvlášť (hodiny.ts)
        if (o.txt !== 'jde') {
          const t = +(o.txt || 113);
          g.push().rz((-TAU * (t % 60)) / 60);
          rucicka(g, true);
          g.pop();
          g.push().rz(S === 1 && !o.txt ? 2.9 : (-TAU * (t % 720)) / 720);
          rucicka(g, false);
          g.pop();
        }
        if (S == 1) t3(g, [0.1, -0.35, 0.014], [0.34, -0.12, 0.014], [0.08, -0.06, 0.014], '#1a1613');
      });
    g.pop();
    g.pop();
  },
  poutac(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      OC = worn('#5b5f5c', 0.42, { s, f: 2.2, low: 1 }),
      PA = (p: V3): C3 =>
        mx(dk('#d6c7a0', 0.86 + 0.22 * nz2(p[0] * 1.6 + s, p[1] * 1.6)), '#7a6444', 0.55 * sst(0.55, 0.75, nz2(p[0] * 1.3 + 4, p[1] * 0.5 + s))),
      CE = (p: V3): C3 => dk('#b1261a', 0.78 + 0.36 * nz2(p[0] * 2.2 + s, p[1] * 2.2)),
      CR = '#1d1a19',
      OR = '#d98a2b',
      W = 3.84,
      H = 2.62;
    for (const x of [-1.45, 1.45]) {
      nos(g, [x, 0, -0.02], [x, 3.95, -0.02], 0.14, 0.16, OC, { n: 5 });
      nos(g, [x, 0.02, -0.46], [x, 2.6, -0.08], 0.09, 0.09, OC, { n: 3 });
      kv(g, x, 0, -0.18, 0.42, 0.18, 0.62, '#7a766b', { b: 0.04 });
    }
    // tabule z prken v rámu, na ní nalepený plakát s utrženým rohem
    g.push().t(0, 1.18, 0.09).rz(-0.012);
    for (let i = 0; i < 8; i++) kv(g, 0, (i * H) / 8, 0, W, H / 8 - 0.02, 0.06, dk('#6b553c', r.f(0.7, 1.15)), { plain: true });
    for (const y of [-0.04, H + 0.02]) nos(g, [-W / 2 - 0.05, y, 0.03], [W / 2 + 0.05, y, 0.03], 0.12, 0.1, OC, { n: 3 });
    for (const x of [-W / 2 - 0.02, W / 2 + 0.02]) nos(g, [x, 0, 0.03], [x, H, 0.03], 0.12, 0.1, OC, { n: 2 });
    const X0 = -W / 2 + 0.06,
      X1 = W / 2 - 0.06,
      Y1 = H - 0.06,
      roh2 = (x: number, y: number) => x > 0.95 && y < 0.95 - (1.86 - x) * 0.62 + 0.12 * Math.sin(x * 9 + s);
    patch(g, 22, 15, (u, v) => [lp(X0, X1, u), lp(0.04, Y1, v), 0.045], PA, {
      flat: true,
      j: 0.015,
      hole: (i, k) => roh2(lp(X0, X1, (i + 0.5) / 22), lp(0.04, Y1, (k + 0.5) / 15))
    });
    // skladba: černý kotouč, soustředné oblouky, rudý klín a šikmý trám, oranžové paprsky
    const z = (k: number) => 0.05 + k * 0.004,
      F = (P: V2[], k: number, c: CF) => (g.push().t(0, 0, z(k)), ext(g, P, 0, c, c, { back: false, j: 0 }), g.pop()),
      kr = (cx: number, cy: number, R: number, a0 = 0, a1 = TAU, n = 22) => arc(cx, cy, R, a0, a1, n);
    for (let i = 0; i < 7; i++) {
      const a = 0.06 + i * 0.215;
      F(
        [
          [-1.1 + Math.cos(a) * 0.95, 0.9 + Math.sin(a) * 0.95],
          [-1.1 + Math.cos(a - 0.05) * (i % 2 ? 2.0 : 1.62), Math.min(Y1, 0.9 + Math.sin(a - 0.05) * (i % 2 ? 2.0 : 1.62))],
          [-1.1 + Math.cos(a + 0.05) * (i % 2 ? 2.0 : 1.62), Math.min(Y1, 0.9 + Math.sin(a + 0.05) * (i % 2 ? 2.0 : 1.62))]
        ],
        0,
        OR
      );
    }
    F(kr(-1.02, 0.98, 0.78, 0, TAU * 0.985), 1, CR);
    F(kr(-1.02, 0.98, 0.56, 0, TAU * 0.985), 2, PA);
    F(kr(-1.02, 0.98, 0.42, 0, TAU * 0.985), 3, '#3d5560');
    F(
      [
        [-1.86, 0.06],
        [-1.18, 0.06],
        [1.86, 1.98],
        [1.86, 2.5],
        [1.62, 2.5],
        [-1.86, 0.47]
      ],
      4,
      CE
    );
    F(
      [
        [-1.0, 0.06],
        [-0.84, 0.06],
        [1.86, 1.74],
        [1.86, 1.85]
      ],
      5,
      CR
    );
    // tovární komíny s kouřem jako tvary
    for (const [x, y] of [
      [0.3, 1.02],
      [0.62, 1.28]
    ])
      F(
        [
          [x - 0.1, 0.06],
          [x + 0.1, 0.06],
          [x + 0.065, y - 0.3],
          [x - 0.065, y - 0.3]
        ],
        6,
        CR
      );
    for (const [x, y, R] of [
      [-0.62, 2.12, 0.2],
      [-0.36, 2.26, 0.24],
      [-0.05, 2.2, 0.17]
    ] as V3[])
      F(kr(x, y, R, 0, TAU * 0.96, 12), 6, '#3d5560');
    // místo hesla jen bloky, zbytky písmen
    for (const [x, y, w] of [
      [-1.55, 2.2, 0.5],
      [-1.62, 1.98, 0.32],
      [1.0, 1.12, 0.3]
    ] as V3[])
      F(
        [
          [x, y],
          [x + w, y],
          [x + w, y + 0.13],
          [x, y + 0.13]
        ],
        6,
        x > 0 ? CE : CR
      );
    // odchlíplý papír
    patch(
      g,
      4,
      4,
      (u, v) => [0.86 + u * 0.5 - v * 0.22, 0.98 - v * 0.52 + u * 0.12, 0.06 + 0.34 * Math.sin(v * 2.1) * (0.5 + u * 0.5)],
      (p, u, v) => dk(v > 0.3 ? '#a08e6c' : '#d6c7a0', lp(1, 0.7, v)),
      { both: true }
    );
    g.pop();
    // lampy na obloucích
    for (const x of [-1.0, 1.0]) {
      pipe(
        g,
        crv(
          [
            [x, 3.86, 0.04],
            [x, 4.0, 0.2],
            [x, 3.98, 0.4],
            [x, 3.88, 0.47]
          ],
          7
        ),
        0.025,
        OC,
        { seg: 5 }
      );
      g.push().t(x, 3.86, 0.43).rx(0.5);
      rot(
        g,
        [
          [0.13, -0.12],
          [0.1, -0.02],
          [0.03, 0.03],
          [0, 0.04]
        ],
        '#33473e',
        { seg: 9, both: true }
      );
      {
        const sv = on && (x < 0 || !o.broken),
          [c, e] = zar('#ffd08a', 0.9);
        (g
          .push()
          .t(0, -0.1, 0)
          .rx(PI / 2),
          disc(g, 0.1, sv ? c : '#5d6a6e', { seg: 8, e: sv ? e : -0.8 }),
          g.pop());
      }
      g.pop();
    }
  },
  prekazky(g, r) {
    const s = r.f(0, 40),
      OC = worn('#6a5a4c', 0.62, { s, f: 3.4 }),
      BE = zatek('#9b968a', { s, f: 2.4, low: 0.3 }),
      I = (a: V3, b: V3) => {
        const T = nrm(sub(b, a)),
          U = nrm(crs(T, [0.3, 0.2, 0.9]));
        for (const q of [-1, 1]) nos(g, add(a, U, q * 0.075), add(b, U, q * 0.075), 0.17, 0.025, OC, { up: U, n: 3 });
        nos(g, a, b, 0.025, 0.15, OC, { up: U, n: 3 });
      };
    // dva ocelové ježky
    for (const [x, z, a, k] of [
      [-0.98, 0.0, 0.3, 0.9],
      [0.98, 0, -0.42, 0.84]
    ]) {
      g.push().t(x, 0, z).ry(a).s(k, k, k);
      I([-0.42, 0.02, -0.34], [0.44, 1.32, 0.36]);
      I([0.46, 0.02, -0.3], [-0.42, 1.28, 0.3]);
      I([0.02, 0.04, 0.47], [-0.04, 1.24, -0.44]);
      kv(g, 0.0, 0.52, 0, 0.3, 0.3, 0.3, '#4a3c32', { rx: 0.5, rz: 0.6, b: 0.03 });
      g.pop();
    }
    // betonový zub mezi nimi
    g.push().t(0.02, 0, -0.04).ry(0.12);
    kv(g, 0, 0, 0, 0.86, 0.16, 0.82, BE, { b: 0.04 });
    rot(
      g,
      [
        [0.53, 0.14],
        [0.17, 0.98],
        [0, 1.02]
      ],
      BE,
      { seg: 4, a0: PI / 4, a1: PI / 4 + TAU, flat: true }
    );
    pipe(
      g,
      [
        [0.05, 1.0, 0],
        [0.1, 1.14, 0.02],
        [0.2, 1.16, 0.02]
      ],
      0.02,
      '#7d3f1d',
      { seg: 4 }
    );
    g.pop();
    // pruhované prkno drží zátaras pohromadě
    g.push().t(-0.05, 0.62, 0.42).rz(-0.1).rx(-0.12);
    for (let i = 0; i < 9; i++) {
      const x = -1.25 + i * 0.28,
        f = worn(i % 2 ? '#d5cbb2' : '#a82a1e', 0.2, { s: s + i, f: 4 });
      if (i == 8) continue;
      ext(
        g,
        [
          [x, -0.09],
          [x + 0.28, -0.09],
          [x + 0.36, 0.09],
          [x + 0.08, 0.09]
        ],
        0.035,
        f,
        dk('#6b553c', 0.9),
        { j: 0.03 }
      );
    }
    g.pop();
    // kotouč ostnatého drátu
    const Q = Array.from({ length: 73 }, (_, i) => {
      const t = i / 72,
        a = t * TAU * 7;
      return [-0.66 + t * 1.36, 0.27 + Math.sin(a) * 0.24, 0.24 + Math.cos(a) * 0.2 * (0.8 + 0.4 * nz(i * 0.7, s))] as V3;
    });
    pipe(g, Q, 0.012, '#8a7a68', { seg: 3, e: -0.3 });
    for (let i = 2; i < 72; i += 4) {
      const p = Q[i];
      t3(g, [p[0] - 0.05, p[1] - 0.04, p[2]], [p[0] + 0.05, p[1] + 0.05, p[2] + 0.02], [p[0] + 0.01, p[1] - 0.01, p[2]], '#a5947e');
    }
  },
  // ——— povolží ———
  barka(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      TR = worn('#2d2b2a', 0.4, { s, f: 1.3 }),
      PA = worn('#3f6b5a', 0.36, { s: s + 4, f: 1.5 }),
      PAL = (p: V3): C3 => dk('#7c674c', 0.7 + 0.4 * nz(Math.floor(p[2] / 0.24) * 3.7, p[0] * 0.8 + s) + 0.1 * nz(p[0] * 4, p[2] * 4)),
      KR = worn('#c9bd9d', 0.3, { s: s + 7, f: 1.4 });
    // trup: obrys paluby od zádě (−X) k přídi (+X), dno užší; loď sedí nakloněná v bahně
    g.push().t(0, 0.02, 0).rx(0.035).rz(0.012);
    const n = 16,
      hw = (u: number) => 1.78 * (u < 0.7 ? lp(0.94, 1, sst(0, 0.15, u)) : Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.302) ** 2)) * 0.995 + 0.005),
      yd = (u: number) => 1.12 + 0.5 * sst(0.62, 1, u) ** 1.4 + 0.12 * sst(0.2, 0, u),
      X = (u: number) => -5.82 + u * 11.64;
    for (const q of [1, -1])
      patch(
        g,
        n,
        4,
        (u, v) => {
          const y = [0, 0.3, 0.72, 0.9, 1][Math.round(v * 4)],
            k = lp(0.74, 1, sst(0, 0.75, y)),
            U = q > 0 ? u : 1 - u;
          return [X(U) - (1 - y) * 0.55 * sst(0.7, 1, U), y * yd(U), q * hw(U) * k];
        },
        (p, u, v) => (v > 0.7 ? PA(p) : v > 0.4 && v < 0.6 ? mx(TR(p), '#7d3f1d', 0.35) : TR(p)),
        { j: 0.04 }
      );
    // zrcadlo zádě, paluba, obruba
    pn(g, [X(0), 0, -1.3], [X(0), 0, 1.3], [X(0), yd(0), 1.67], [X(0), yd(0), -1.67], 5, 3, p => (p[1] > 0.85 ? PA(p) : TR(p)));
    patch(g, n, 6, (u, v) => [X(u), yd(u) - 0.1, hw(u) * (1 - 2 * v)], PAL, { flat: true });
    for (const q of [-1, 1])
      for (let i = 0; i < n; i++) {
        const a = i / n,
          b = (i + 1) / n;
        nos(g, [X(a), yd(a) + 0.02, q * hw(a)], [X(b), yd(b) + 0.02, q * hw(b)], 0.12, 0.14, KR, { cap: false });
      }
    // nákladový prostor s hromadou zrna, půlka pod plachtou
    for (const q of [-1, 1]) nos(g, [-2.1, 1.2, q * 1.2], [3.3, 1.2, q * 1.2], 0.1, 0.42, TR, { n: 5 });
    for (const x of [-2.1, 3.3]) nos(g, [x, 1.2, -1.25], [x, 1.2, 1.25], 0.1, 0.42, TR, { n: 2 });
    const HZ = (x: number, z: number) =>
      1.22 + 0.72 * Math.max(0, 1 - ((x - 0.6) / 2.75) ** 2) * Math.max(0, 1 - (z / 1.25) ** 2) * (0.8 + 0.5 * nz(x * 1.1 + s, z * 1.1));
    patch(
      g,
      16,
      8,
      (u, v) => {
        const x = -2.05 + u * 5.3,
          z = 1.15 - v * 2.3;
        return [x, HZ(x, z), z];
      },
      p => dk('#c4913f', 0.72 + 0.5 * nz2(p[0] * 2.4 + s, p[2] * 2.4)),
      { j: 0.05 }
    );
    patch(
      g,
      8,
      8,
      (u, v) => {
        const x = 1.2 + u * 2.2 + 0.25 * Math.sin(v * 7 + s) * (1 - u),
          z = 1.34 - v * 2.68;
        return [x, Math.max(HZ(x, z * 0.86) + 0.07 + 0.06 * nz(x * 3, z * 3), 1.45) - (Math.abs(z) > 1.28 ? 0.3 : 0), z];
      },
      p => dk('#5d6a58', 0.62 + 0.7 * nz2(p[0] * 1.6 + s, p[2] * 1.8)),
      { both: true }
    );
    for (const x of [1.75, 2.75])
      pipe(
        g,
        Array.from({ length: 9 }, (_, i) => {
          const z = 1.36 - i * 0.34;
          return [x, Math.max(HZ(x, z * 0.86) + 0.16, 1.5) - (Math.abs(z) > 1.28 ? 0.3 : 0), z] as V3;
        }),
        0.025,
        '#c2ab7c',
        { seg: 4 }
      );
    // kormidelna na zádi
    g.push().t(-3.75, 1.05, 0);
    krabice(g, 2.0, 2.0, 0, 1.55, KR, {
      krok: 0.6,
      cx: [[-0.65, 0.05, 0.4, 0.8], [-0.7, 0.7], [], [-0.6, 0.6]],
      cy: [0.7, 1.32],
      dira: (S, x, y) => (S == 0 && y > 0.7 && y < 1.32 && ((x > -0.65 && x < 0.05) || false)) || (S == 1 && y > 0.7 && y < 1.32 && Math.abs(x) < 0.7)
    });
    strana(g, 2, 2, 0, g => {
      g.at(-0.3, 0.7, 0, g => okno(g, r, 0.7, 0.62, { sv: on, nx: 2, ny: 1, hl: 0.08, t: 0.06, ram: '#6a4a34' }));
      kv(g, 0.6, 0.05, 0.0, 0.5, 1.3, 0.05, '#6a4a34', { b: 0.01 });
    });
    strana(g, 2, 2, 1, g => g.at(0, 0.7, 0, g => okno(g, r, 1.4, 0.62, { sv: on, nx: 3, ny: 1, hl: 0.08, t: 0.06, ram: '#6a4a34' })));
    kv(g, 0, 1.55, 0, 2.3, 0.1, 2.3, worn('#8c3426', 0.3, { s, f: 2 }), { b: 0.03 });
    valec(g, [-0.55, 1.6, -0.4], [-0.55, 2.0, -0.4], 0.12, TR, 9);
    pas(g, [-1, 0.42], [1, 0.42], 0.12, 1.012, '#8c3426');
    // záchranný kruh na boku kormidelny
    g.push().t(0.6, 0.92, 1.06);
    {
      const P = (i: number): V3 => [Math.cos((i / 16) * TAU) * 0.23, Math.sin((i / 16) * TAU) * 0.23, 0];
      for (let k = 0; k < 4; k++)
        (pipe(
          g,
          [0, 1, 2].map(j => P(k * 4 + j)),
          0.07,
          '#a82a1e',
          { seg: 6 }
        ),
          pipe(
            g,
            [2, 3, 4].map(j => P(k * 4 + j)),
            0.07,
            '#ddd6c4',
            { seg: 6 }
          ));
    }
    g.pop();
    g.pop();
    // stožár se světlem na přídi, vinšna, pacholata, kotva
    nos(g, [4.3, 1.3, 0], [4.3, 2.75, 0.05], 0.08, 0.08, TR, { n: 2 });
    svitidlo(g, 4.3, 2.82, 0.05, 0.11, '#ffc27a', on);
    lano(g, [4.3, 2.7, 0.05], [5.6, 1.6, 0], 0.1, 0.018, TM);
    for (const z of [-0.55, 0.55]) valec(g, [4.95, 1.4, z], [4.95, 1.72, z], 0.08, TR, 7);
    valec(g, [4.62, 1.55, -0.3], [4.62, 1.55, 0.3], 0.14, KOV, 9);
    for (const z of [-0.36, 0.36]) kv(g, 4.62, 1.25, z, 0.3, 0.45, 0.06, TR, { plain: true });
    for (const x of [-5.4, -2.45]) valec(g, [x, 1.0, 1.35], [x, 1.42, 1.35], 0.07, TR, 6);
    g.push().t(5.0, 1.0, 1.23).ry(0.75);
    nos(g, [0, 0.42, 0.03], [0, -0.35, 0.05], 0.06, 0.06, KOV);
    pipe(
      g,
      crv(
        [
          [-0.27, -0.12, 0.05],
          [-0.18, -0.32, 0.05],
          [0, -0.38, 0.05],
          [0.18, -0.32, 0.05],
          [0.27, -0.12, 0.05]
        ],
        8
      ),
      0.035,
      KOV,
      { seg: 4 }
    );
    nos(g, [-0.16, 0.3, 0.04], [0.16, 0.3, 0.04], 0.05, 0.05, KOV);
    g.pop();
    // pneumatiky místo nárazníků, prkno na břeh
    for (const x of [-1.6, 0.4, 2.4])
      (g.push().t(x, 0.72, 1.76).rx(-0.12),
        tyre(g, 0.27, 0.15, null, { seg: 10 }),
        g.pop(),
        lano(g, [x, 1.15, 1.8], [x, 0.98, 1.8], 0, 0.015, '#c2ab7c', 1));
    g.pop();
    nos(g, [-2.7, 1.24, 1.5], [-3.5, 0.06, 1.78], 0.36, 0.05, drev('#8b7a5e', s), { n: 3 });
  },
  pytle_obili(g, r) {
    const s = r.f(0, 40),
      J: Cl[] = ['#b0945f', '#a3895a', '#b79c6b', '#93794c'];
    // tři dole, dva nahoře, jeden stojí otevřený, z protrženého se sype zrno
    for (const [i, x, y, z, a] of [
      [0, -0.52, 0.18, -0.14, 0.06],
      [1, 0.26, 0.18, -0.16, -0.05],
      [2, -0.14, 0.5, -0.16, 0.08],
      [3, -0.1, 0.8, -0.18, -0.12]
    ] as number[][]) {
      g.push().t(x, y, z).ry(a);
      pytel(g, 0.42, 0.2, 0.29, J[i], s + i * 7, 12);
      for (const q of [-1, 1]) t3(g, [q * 0.38, 0.06, 0.2], [q * 0.48, 0.12, 0.27], [q * 0.4, 0.13, 0.12], J[i]);
      // tištěný pruh
      pas(g, [-0.2, 0.02], [0.2, 0.02], 0.07, 0.292, '#6b2f22');
      pas(g, [-0.12, -0.08], [0.12, -0.08], 0.05, 0.285, '#6b2f22');
      g.pop();
    }
    g.push().t(0.72, 0, 0.02);
    patch(
      g,
      14,
      6,
      (u, v) => {
        const [q, y] = (
            [
              [0.2, 0],
              [0.27, 0.1],
              [0.28, 0.34],
              [0.25, 0.52],
              [0.24, 0.6],
              [0.29, 0.62],
              [0.27, 0.54]
            ] as V2[]
          )[Math.round(v * 6)],
          a = -u * TAU,
          k = 1 + 0.12 * (nz(u * 9, s, y) - 0.5) + (Math.round(u * 14) % 2 ? 0.03 : -0.03);
        return [Math.cos(a) * q * k, y, Math.sin(a) * q * k * 0.9];
      },
      (p, u, v) => dk(J[1], (v > 0.7 ? 1.15 : 0.7 + v * 0.5) * (Math.round(u * 14) % 2 ? 0.9 : 1.08)),
      { wrap: true, both: true }
    );
    rot(
      g,
      [
        [0.25, 0.5],
        [0.14, 0.58],
        [0, 0.6]
      ],
      p => dk('#d9a548', 0.8 + 0.4 * nz(p[0] * 9 + s, p[2] * 9)),
      { seg: 12 }
    );
    // naběrák
    nos(g, [0.02, 0.6, 0.02], [0.2, 0.84, 0.12], 0.035, 0.035, '#8a6a45');
    g.pop();
    g.push().t(0.02, 0, 0.27);
    mound(g, 0.42, 0.2, 0.25, p => dk('#d9a548', 0.72 + 0.5 * nz2(p[0] * 7 + s, p[2] * 7)), { s, seg: 16, n: 4, amp: 0.1 });
    g.pop();
    // tekoucí pramen ze spodního pytle
    patch(g, 3, 4, (u, v) => [0.0 + (u - 0.5) * lp(0.26, 0.08, v), lp(0.1, 0.3, v), 0.3 - 0.17 * v + 0.05 * Math.sin(u * PI)], '#e0ad50', {});
    for (let i = 0; i < 26; i++) {
      const x = r.f(-0.85, 0.85),
        z = r.f(0.2, 0.46),
        q = 0.018;
      q4(g, [x - q, 0.02, z + q], [x + q, 0.02, z + q], [x + q, 0.02, z - q], [x - q, 0.02, z - q], '#d9a548');
    }
  },
  traktor(g, r, o) {
    const s = r.f(0, 40),
      MO = worn('#3b7390', 0.36, { s, f: 2.2 }),
      CE = worn('#a2352a', 0.3, { s: s + 5, f: 3 }),
      KR = worn('#cbbf9f', 0.34, { s: s + 9, f: 2.4 }),
      on = !!o.on;
    g.push().t(-0.05, 0, -0.03).rz(-0.045).rx(0.03);
    // rám, motor, kapota
    kv(g, 0.2, 0.52, 0, 2.7, 0.24, 0.42, TM, { b: 0.03 });
    kv(g, 0.98, 0.7, 0, 1.3, 0.26, 0.46, '#3c3733', { b: 0.03 });
    for (let i = 0; i < 4; i++) kv(g, 0.6 + i * 0.22, 0.74, 0.25, 0.14, 0.2, 0.06, '#5d564e', { plain: true });
    g.push().t(0.98, 0.94, 0);
    patch(
      g,
      5,
      8,
      (u, v) => {
        const a = lp(-0.35, PI + 0.35, v),
          c = Math.cos(a),
          t = Math.sin(a),
          x = (u - 0.5) * 1.46;
        return [-x, 0.12 + Math.sign(t) * Math.abs(t) ** 0.7 * 0.42, c * 0.35 * (1 + 0.1 * (x < 0 ? 1 : 0))];
      },
      MO,
      { flat: true, both: true }
    );
    g.pop();
    // maska chladiče s mřížkou a světly
    g.push()
      .t(1.72, 0.72, 0)
      .ry(PI / 2);
    kv(g, 0, 0, -0.03, 0.72, 0.82, 0.12, KR, { b: 0.05 });
    kv(g, 0, 0.08, 0.035, 0.46, 0.6, 0.02, '#171513', { plain: true });
    for (let i = 0; i < 6; i++) nos(g, [-0.23, 0.14 + i * 0.1, 0.055], [0.23, 0.14 + i * 0.1, 0.055], 0.03, 0.035, KR, { cap: false });
    for (const x of [-0.46, 0.46]) {
      priruba(g, [x, 0.52, 0.0], [0, 0, 1], 0.13, 0.14, KR, 10);
      const sv = on && x < 0,
        [c, e] = zar('#ffe0a0', 0.9);
      (g.push().t(x, 0.52, 0.075), disc(g, 0.105, sv ? c : '#5d6a6e', { seg: 10, e: sv ? e : -0.9 }), g.pop());
    }
    g.pop();
    // komín výfuku, sání
    pipe(
      g,
      [
        [0.98, 1.4, 0.12],
        [0.98, 2.0, 0.12],
        [0.98, 2.04, 0.12]
      ],
      [0.05, 0.05, 0.065],
      '#4a3a30',
      { seg: 7, cap: true }
    );
    valec(g, [0.98, 1.6, 0.12], [0.98, 1.86, 0.12], 0.085, '#6b4330', 8);
    valec(g, [1.35, 1.38, -0.14], [1.35, 1.7, -0.14], 0.075, TM, 7);
    // kabina: sloupky, střecha, rozbité sklo
    const C0 = roh(-1.35, 0.12, -0.56, 0.56, 1.0),
      C1 = roh(-1.28, 0.02, -0.5, 0.5, 2.2);
    for (let i = 0; i < 4; i++) nos(g, C0[i], C1[i], 0.07, 0.07, MO, { n: 2 });
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0]
    ])
      (nos(g, C1[a], C1[b], 0.07, 0.08, MO, { cap: false }), nos(g, mezi(C0, C1)(0.3)[a], mezi(C0, C1)(0.3)[b], 0.06, 0.06, MO, { cap: false }));
    const M = mezi(C0, C1),
      D = M(0.31),
      E = M(0.96);
    q4(g, D[1], D[2], E[2], E[1], '#2a383f', '#2a383f', '#61757d', '#4d6068', -0.9);
    q4(
      g,
      D[0],
      [lp(D[0][0], D[1][0], 0.5), D[0][1], D[0][2]],
      [lp(E[0][0], E[1][0], 0.3), lp(D[0][1], E[0][1], 0.8), lp(D[0][2], E[0][2], 0.8)],
      E[0],
      '#2a383f',
      '#2a383f',
      '#61757d',
      '#4d6068',
      -0.9
    );
    q4(g, D[3], D[0], E[0], E[3], '#161514', '#161514', '#201e1b', '#201e1b');
    pn(g, C0[0], C0[1], M(0.3)[1], M(0.3)[0], 3, 1, MO, { both: true });
    pn(g, C0[1], C0[2], M(0.3)[2], M(0.3)[1], 2, 1, MO, { both: true });
    pn(g, C0[3], C0[0], M(0.3)[0], M(0.3)[3], 2, 1, MO, { both: true });
    kv(g, -0.63, 2.2, 0, 1.55, 0.12, 1.26, KR, { b: 0.05 });
    kv(g, -0.8, 1.05, 0, 0.42, 0.14, 0.5, '#4a2c22', { b: 0.04 });
    kv(g, -1.02, 1.15, 0, 0.1, 0.42, 0.5, '#4a2c22', { b: 0.03 });
    // zadní kola s drapáky a blatníky
    for (const z of [-0.74, 0.76]) {
      g.push().t(-0.92, 0.72, z);
      if (z < 0) g.ry(PI);
      g.rz(r() * 6);
      tyre(g, 0.72, 0.34, null, { seg: 16 });
      priruba(g, [0, 0, 0.04], [0, 0, 1], 0.46, 0.05, CE, 14);
      priruba(g, [0, 0, 0.09], [0, 0, 1], 0.17, 0.12, KR, 8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        priruba(g, [Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.07], [0, 0, 1], 0.045, 0.03, TM, 5);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          q = i % 2 ? 1 : -1;
        nos(g, [Math.cos(a) * 0.73, Math.sin(a) * 0.73, q * 0.15], [Math.cos(a + 0.16) * 0.73, Math.sin(a + 0.16) * 0.73, 0], 0.06, 0.05, '#2b2927', {
          up: [Math.cos(a), Math.sin(a), 0],
          cap: false
        });
      }
      g.pop();
      patch(
        g,
        7,
        2,
        (u, v) => {
          const a = lp(-0.1, PI * 0.86, u);
          return [-0.92 + Math.cos(a) * 0.84, 0.72 + Math.sin(a) * 0.84, z + (v - 0.5) * 0.4];
        },
        z < 0 ? MO : p => MO(p),
        { both: true, flat: true }
      );
    }
    // přední kolo jen jedno, druhá náprava na špalku
    valec(g, [1.2, 0.4, -0.6], [1.2, 0.4, 0.62], 0.05, TM, 6);
    (g.push().t(1.2, 0.4, -0.68).ry(PI), tyre(g, 0.4, 0.2, C('#a2352a'), { seg: 12 }), g.pop());
    priruba(g, [1.2, 0.4, 0.64], [0, 0, 1], 0.12, 0.08, CE, 8);
    g.pop();
    klada(g, [1.16, 0, 0.52], [1.16, 0.4, 0.52], 0.19, s, { seg: 9, n: 1 });
    // ležící kolo opřené o zem, hák vzadu
    (g
      .push()
      .t(1.52, 0.12, 0.61)
      .ry(0.4)
      .rx(-PI / 2 + 0.16),
      tyre(g, 0.38, 0.19, C('#a2352a'), { seg: 12 }),
      g.pop());
    kv(g, -1.68, 0.5, 0, 0.4, 0.07, 0.14, TM, { b: 0.02 });
  },
  mlyn_vetrny(g, r, o) {
    const s = r.f(0, 40),
      PR = (p: V3): C3 => dk('#a2957e', 0.8 + 0.34 * nz2(p[0] * 2 + s, p[1] * 0.5, p[2] * 2)),
      TR = drev('#6b563f', s, 0.5),
      KL = '#5e4a37';
    // srubový podstavec z klád, zužuje se
    for (let i = 0; i < 6; i++) {
      const q = lp(1.62, 1.12, i / 5),
        y = 0.16 + i * 0.27;
      for (const z of [-1, 1])
        i % 2 == 0
          ? klada(g, [-q - 0.22, y, z * q], [q + 0.22, y, z * q], 0.145, s + i + z, { seg: 6, n: 1, kura: KL })
          : klada(g, [z * q, y, -q - 0.22], [z * q, y, q + 0.22], 0.145, s + i + z, { seg: 6, n: 1, kura: KL });
    }
    rot(
      g,
      [
        [2.0, 0],
        [1.5, 1.6]
      ],
      '#1d1813',
      { seg: 4, a0: PI / 4, a1: PI / 4 + TAU, flat: true }
    );
    // tělo mlýna na sloupu, dole užší než nahoře
    g.push().t(0, 1.72, -0.1).rz(0.02);
    kv(g, 0, -0.1, 0, 2.5, 0.2, 2.7, TR, { b: 0.03 });
    const W = 2.2,
      Dd = 2.5,
      H = 3.7;
    for (let S = 0; S < 4; S++)
      strana(g, W, Dd, S, g => {
        const L = S % 2 ? Dd : W,
          n = Math.round(L / 0.2);
        for (let i = 0; i < n; i++) {
          if ((S == 0 && i == 2) || (S == 1 && i == 9)) continue;
          const a = -L / 2 + (L * i) / n,
            b = a + L / n - 0.025,
            k = lp(0.7, 1.15, nz(i * 1.7 + S * 5 + s, 3)),
            y0 = r.f(-0.22, -0.04),
            P: V3[] = [
              [a, y0, 0.03],
              [b, y0 + r.f(-0.04, 0.04), 0.03],
              [b, H, 0.03],
              [a, H, 0.03]
            ];
          q4(
            g,
            P[0],
            P[1],
            P[2],
            P[3],
            dk(PR([i + S * 9, 0, 1]), k * 0.72),
            dk(PR([i + S * 9, 0, 1]), k * 0.72),
            dk(PR([i + S * 9, 3, 1]), k),
            dk(PR([i + S * 9, 3, 1]), k)
          );
        }
        q4(g, [-L / 2, 0, 0], [L / 2, 0, 0], [L / 2, H, 0], [-L / 2, H, 0], '#17120e');
        for (const x of [-L / 2 + 0.04, L / 2 - 0.04]) nos(g, [x, -0.1, 0.05], [x, H, 0.05], 0.12, 0.08, TR, { n: 2 });
        nos(g, [-L / 2, H * 0.52, 0.05], [L / 2, H * 0.52, 0.05], 0.09, 0.06, TR, { cap: false });
      });
    // sedlová střecha s hřebenem ve směru hřídele
    g.push()
      .t(0, H - 0.05, 0)
      .ry(PI / 2);
    sedlo(g, Dd + 0.5, W + 0.55, 1.35, worn('#54483c', 0.2, { s, f: 1.6, rust: '#6f7a4e' }), {
      krok: 0.35,
      nv: 5,
      lem: '#4a3a2a',
      dira: (S, i, k) => S == 1 && ((i == 6 && k == 2) || (i == 5 && k == 2) || (i == 6 && k == 1))
    });
    g.pop();
    for (const S of [0, 2])
      strana(
        g,
        W,
        Dd,
        S,
        g => (
          g.push().t(0, H, 0.02),
          stit(g, W + 0.05, 1.18, p => dk('#7d705c', 0.75 + 0.4 * nz(Math.floor((p[0] + 5) / 0.22) * 2.3, S + s)), 4),
          g.pop()
        )
      );
    // dveře a schody na pravé straně
    strana(g, W, Dd, 1, g => {
      kv(g, 0.35, 0, 0.03, 0.72, 1.4, 0.06, '#5a4330', { b: 0.01 });
      kv(g, 0.35, 0.1, 0.08, 0.6, 0.09, 0.03, TM, { plain: true });
      kv(g, 0.35, 1.1, 0.08, 0.6, 0.09, 0.03, TM, { plain: true });
      kv(g, 0.35, -0.12, 0.3, 0.95, 0.08, 0.55, TR, { b: 0.02 });
      const [sc, se] = zar('#ffa84a', 0.55);
      g.at(
        -0.6,
        1.9,
        0.045,
        g => (
          kv(g, 0, 0, 0, 0.5, 0.5, 0.02, o.on ? sc : '#14100d', { plain: true, e: o.on ? se : 0 }),
          nos(g, [-0.32, -0.02, 0.03], [0.32, -0.02, 0.03], 0.08, 0.08, TR),
          pas(g, [0, 0], [0, 0.5], 0.05, 0.03, '#6b563f')
        )
      );
      for (const x of [-0.05, 0.75]) nos(g, [x, -0.1, 0.55], [x, -1.7, 0.78], 0.07, 0.12, TR);
      for (let i = 0; i < 6; i++)
        if (i != 3) nos(g, [-0.05, -0.32 - i * 0.24, 0.6 + i * 0.03], [0.75, -0.32 - i * 0.24, 0.6 + i * 0.03], 0.2, 0.04, TR);
    });
    // hřídel
    g.push().t(0, 3.55, Dd / 2);
    valec(g, [0, 0, -0.1], [0, 0, 0.62], 0.17, TR, 8);
    g.pop();
    // ocas na natáčení vzadu
    nos(g, [0.3, 1.2, -Dd / 2], [0.45, -1.45, -1.75], 0.14, 0.14, TR, { n: 3 });
    g.pop();
    // křídla se kreslí zvlášť, ať se můžou točit
    if (o.txt !== TOCI) g.at(...MLYN_OSA, g => (g.rz(0.62), mlynKridla(g, s, false)));
  },
  // ——— ural ———
  drat_ostnaty(g, r) {
    const s = r.f(0, 40),
      D = drev('#7a6a54', s, 0.5),
      Q: V3[] = Array.from({ length: 145 }, (_, i) => {
        const t = i / 144,
          a = t * TAU * 12;
        return [
          -1.36 + t * 2.72 + 0.04 * Math.sin(i * 1.3 + s),
          0.55 + Math.sin(a) * 0.43 * (0.94 + 0.12 * nz(i * 0.31, s)),
          Math.cos(a) * 0.42
        ] as V3;
      });
    // dva dřevěné kozlíky spojené břevnem
    for (const x of [-1.2, 1.2])
      for (const q of [-1, 1]) nos(g, [x + q * 0.05, 0, q * 0.42], [x + q * 0.05, 1.08, -q * 0.4], 0.09, 0.09, D, { n: 3 });
    klada(g, [-1.46, 0.56, 0], [1.46, 0.6, 0], 0.055, s, { seg: 6, kura: '#7a6a54', n: 3 });
    pipe(g, Q, 0.014, '#8f8072', { seg: 3, e: -0.35 });
    for (let i = 1; i < 144; i += 3) {
      const p = Q[i],
        d = nrm(sub(Q[i + 1], p)),
        n: V3 = [d[1], -d[0], 0.3];
      t3(g, add(p, n, -0.07), add(p, d, 0.02), add(p, n, 0.07), '#b3a48e', undefined, undefined, -0.3);
      t3(g, add(p, [0, 0.06, 0.06]), add(p, d, 0.02), add(p, [0, -0.06, -0.06]), '#8f8072', undefined, undefined, -0.3);
    }
    // cáry látky a plechovky na drátě
    patch(
      g,
      4,
      5,
      (u, v) => [
        -0.42 + u * 0.36 + 0.05 * Math.sin(v * 5),
        0.94 - v * (0.5 + 0.12 * Math.sin(u * 9 + s)),
        0.2 + 0.18 * v + 0.05 * Math.sin(u * 7 + v * 3)
      ],
      (p, u, v) => dk('#a5291c', lp(1.05, 0.55, v) * (0.85 + 0.3 * nz(u * 5, v * 5))),
      { both: true }
    );
    patch(g, 2, 3, (u, v) => [0.72 + u * 0.2, 0.3 - v * 0.24, 0.42 + 0.03 * Math.sin(v * 5)], '#6d6a5e', { both: true });
    for (const [x, c] of [
      [0.3, '#a7a49a'],
      [0.98, '#8f9a92'],
      [-0.92, '#a7a49a']
    ] as [number, Cl][]) {
      lano(g, [x, 0.72, 0.36], [x, 0.5, 0.41], 0, 0.008, '#8f8072', 1);
      (g.push().t(x, 0.34, 0.41).rz(0.12),
        rot(
          g,
          [
            [0.055, 0],
            [0.055, 0.15],
            [0, 0.15]
          ],
          c,
          { seg: 8, e: -0.4 }
        ),
        g.pop());
    }
  },
  hlidkova_vez(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      D = drev('#6f5b44', s, 0.55),
      YP = 4.15,
      A = mezi(roh(-1.36, 1.36, -1.36, 1.36, 0), roh(-0.92, 0.92, -0.92, 0.92, YP));
    // čtyři šikmé klády, kříže, ztužující pásy
    for (let i = 0; i < 4; i++) klada(g, A(0)[i], A(1)[i], 0.105, s + i, { seg: 7, n: 3, kura: '#5d4a38', R2: 0.09 });
    for (let i = 0; i < 4; i++) {
      const q = (i + 1) % 4;
      for (const [a, b] of [
        [0.06, 0.5],
        [0.52, 0.94]
      ]) {
        if (i == 1 && a > 0.5) {
          nos(g, A(a)[i], A(b)[q], 0.05, 0.13, D, { n: 2 });
          continue;
        }
        nos(g, A(a)[i], A(b)[q], 0.05, 0.13, D, { n: 2 });
        nos(g, A(a)[q], A(b)[i], 0.05, 0.13, D, { n: 2 });
      }
      nos(g, A(0.51)[i], A(0.51)[q], 0.09, 0.09, D, { n: 2 });
    }
    // plošina
    for (let i = 0; i < 10; i++) kv(g, -1.14 + i * 0.254, YP, 0, 0.235, 0.07, 2.62, dk('#77634a', r.f(0.7, 1.15)), { plain: true });
    for (const z of [-1.1, 1.1]) nos(g, [-1.32, YP - 0.08, z], [1.32, YP - 0.08, z], 0.12, 0.16, D, { n: 2 });
    const Y = YP + 0.07;
    for (const x of [-1.12, 1.12]) for (const z of [-1.12, 1.12]) nos(g, [x, Y, z], [x * 0.98, Y + 1.98, z * 0.98], 0.11, 0.11, D, { n: 2 });
    // prkenné zábradlí, na straně k divákovi chybí prkna
    for (let S = 0; S < 4; S++)
      strana(g, 2.3, 2.3, S, g => {
        for (let i = 0; i < 11; i++) {
          if ((S == 1 && (i == 7 || i == 8)) || (S == 0 && i == 3)) continue;
          const x = -1.1 + i * 0.22,
            h = 0.98 + r.f(-0.04, 0.04);
          kv(g, x, Y, 0, 0.195, h, 0.035, dk('#7f6a4f', r.f(0.68, 1.15)), { plain: true });
        }
        nos(g, [-1.15, Y + 0.94, 0.04], [1.15, Y + 0.94, 0.04], 0.06, 0.1, D, { n: 2 });
      });
    // stanová střecha z prken a lepenky
    g.push()
      .t(0, Y + 1.94, 0)
      .rz(0.03);
    kv(g, 0, 0, 0, 2.5, 0.09, 2.5, D, { b: 0.02 });
    rot(
      g,
      [
        [2.02, 0.05],
        [1.0, 0.52],
        [0.06, 0.9]
      ],
      worn('#3f4a42', 0.4, { s, f: 1.6 }),
      { seg: 4, a0: PI / 4, a1: PI / 4 + TAU, flat: true }
    );
    rot(
      g,
      [
        [2.02, 0.05],
        [0, 0.09]
      ],
      '#231c16',
      { seg: 4, a0: PI / 4, a1: PI / 4 + TAU, flip: true }
    );
    nos(g, [0, 0.85, 0], [0, 1.02, 0], 0.05, 0.05, TM);
    g.pop();
    // reflektor na předním zábradlí, míří dolů před věž
    g.push().t(0.1, Y + 1.02, 1.16);
    valec(g, [0, 0, 0], [0, 0.2, 0], 0.035, TM, 6);
    g.t(0, 0.42, 0.04).ry(0.25).rx(0.42);
    reflektor(g, on);
    g.pop();
    // siréna, žebřík vpravo
    (g
      .push()
      .t(1.02, Y + 1.5, 1.05)
      .ry(0.8),
      pipe(
        g,
        [
          [0, 0, 0],
          [0, 0, 0.14],
          [0, 0.01, 0.38]
        ],
        [0.05, 0.07, 0.19],
        '#8f9a92',
        { seg: 9 }
      ),
      g.push().t(0, 0.01, 0.35),
      disc(g, 0.15, '#191512', { seg: 9 }),
      g.pop(),
      g.pop());
    zebrik(g, [1.42, 0.02, 0.25], [1.2, Y + 0.5, 0.25], 0.5, 13, D, [0, 0, 1], 0.055);
  },
  panev(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZE = worn('#4b413c', 0.6, { s, f: 2.4 }),
      PO = worn('#6a4a34', 0.5, { s: s + 6, f: 2.4 }),
      zh = (y: number) => sst(1.1, 1.75, y) * (on ? 1 : 0);
    // podvozek na kolejích
    for (const z of [-0.5, 0.5]) nos(g, [-1.48, 0.07, z], [1.48, 0.07, z], 0.09, 0.14, '#6d5a4b', { n: 5, e: -0.3 });
    for (let i = 0; i < 5; i++) kv(g, -1.2 + i * 0.6, 0, 0, 0.2, 0.06, 1.5, dk('#4a3a2a', r.f(0.7, 1.1)), { plain: true });
    for (const x of [-0.85, 0.85])
      for (const z of [-0.5, 0.5])
        (priruba(g, [x, 0.32, z], [0, 0, 1], 0.2, 0.12, '#544a42', 12), priruba(g, [x, 0.32, z * 1.15], [0, 0, 1], 0.08, 0.07, '#7a6a58', 7));
    for (const z of [-0.36, 0.36]) kv(g, 0, 0.36, z, 2.5, 0.18, 0.14, PO, { b: 0.02 });
    for (const x of [-1.15, 1.15]) {
      kv(g, x, 0.36, 0, 0.2, 0.2, 1.0, PO, { b: 0.03 });
      // stojany pro čepy
      for (const z of [-0.3, 0.3]) nos(g, [x, 0.5, z], [x, 1.32, z * 0.35], 0.16, 0.13, PO, { n: 2 });
      kv(g, x, 1.22, 0, 0.24, 0.24, 0.36, PO, { b: 0.04 });
      priruba(g, [x * 1.06, 1.34, 0], [1, 0, 0], 0.13, 0.2, '#8a7a68', 10);
    }
    // pánev: tlustý kotel, nahoře rozžhavený okraj
    g.push().rz(0.02).s(0.95, 1, 0.95);
    rot(
      g,
      [
        [0.3, 0.42],
        [0.55, 0.46],
        [0.68, 0.72],
        [0.8, 1.15],
        [0.84, 1.3],
        [0.9, 1.32],
        [0.9, 1.44],
        [0.85, 1.46],
        [0.9, 1.72],
        [0.97, 1.74],
        [0.97, 1.88],
        [0.88, 1.9],
        [0.8, 1.76]
      ],
      p => mx(ZE(p), '#7a2410', 0.6 * zh(p[1])),
      { seg: 20 }
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.2;
      nos(g, [Math.cos(a) * 0.7, 0.72, Math.sin(a) * 0.7], [Math.cos(a) * 0.86, 1.3, Math.sin(a) * 0.86], 0.1, 0.06, ZE, {
        up: [Math.cos(a), 0, Math.sin(a)],
        cap: false
      });
    }
    // hladina strusky s krustami
    const K = 0.3;
    patch(
      g,
      18,
      5,
      (u, v) => {
        const a = -u * TAU,
          q = (1 - v) * 0.84;
        return [Math.cos(a) * q, 1.79 + 0.03 * nz(Math.cos(a) * q * 4 + s, Math.sin(a) * q * 4), Math.sin(a) * q];
      },
      p => {
        const c = nz2(p[0] * 3.6 + s, p[2] * 3.6);
        return on ? mx(dk('#ff7a1e', K), '#1d1310', sst(0.52, 0.66, c)) : mx('#4a2c20', '#1d1613', c);
      },
      {
        wrap: true,
        j: 0.04,
        e: (u, v) => {
          const a = -u * TAU,
            q = (1 - v) * 0.84,
            c = nz2(Math.cos(a) * q * 3.6 + s, Math.sin(a) * q * 3.6);
          return on ? (0.62 * (1 - sst(0.5, 0.64, c))) / K : 0;
        }
      }
    );
    // přeteklá struska na boku: dole ztuhlá, nahoře žhne
    for (const [a, w, L] of [
      [-0.5, 0.2, 0.85],
      [-1.15, 0.13, 0.55],
      [-1.7, 0.16, 1.05],
      [0.4, 0.12, 0.4]
    ] as V3[])
      patch(
        g,
        4,
        6,
        (u, v) => {
          const y = 1.93 - v * L,
            R = (y > 1.74 ? 0.99 : lp(0.72, 0.92, sst(0.72, 1.72, y))) + 0.05 * Math.sin(u * PI) + 0.015,
            b = -a + (u - 0.5) * (w / R) * 2 * lp(1.2, 0.5, v);
          return [Math.cos(b) * R, y, Math.sin(b) * R];
        },
        (p, u, v) => (on ? mx(dk('#ff6a1a', K), '#231713', sst(0.15, 0.75, v)) : C('#2f221c')),
        { flip: true, e: (u, v) => (on ? (0.55 * (1 - sst(0.1, 0.7, v))) / K : 0), both: true }
      );
    g.pop();
    // kaluž ztuhlé strusky pod vozem
    g.push().t(0.35, 0, 0.72);
    mound(g, 0.5, 0.24, 0.1, p => (on ? mx('#231713', '#8a2c10', sst(0.5, 0.75, nz2(p[0] * 7 + s, p[2] * 7))) : C('#231713')), { s, seg: 12, n: 3 });
    g.pop();
  },
  ingoty(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      // slitek podél X: lichoběžníkový průřez, konce zkosené, horní hrana lesklá
      slitek = (L: number, i: number, hor: boolean) => {
        const w0 = 0.15,
          w1 = 0.11,
          h = 0.17,
          B = [
            [-L / 2, 0, w0],
            [L / 2, 0, w0],
            [L / 2, 0, -w0],
            [-L / 2, 0, -w0]
          ] as V3[],
          T = B.map(p => [p[0] * (1 - (0.05 / L) * 2), h, Math.sign(p[2]) * w1] as V3),
          f = worn(i % 3 ? '#7f8890' : '#8c8378', 0.26, { s: s + i, f: 5, rust: '#6d4a34' }),
          zh = (p: V3) => 1 - sst(0.22, 0.5, Math.abs(p[0] + 0.05) / L + 0.1 * nz(p[0] * 9 + s, p[2] * 9)),
          c = (p: V3) => (hor && on ? mx(dk('#7a1c08', 0.3), dk('#ff7a2a', 0.3), zh(p)) : f(p)),
          e = hor && on ? 0.95 : -0.5;
        const n = hor ? 5 : 1,
          X = (A: V3[], a: number, b: number, t: number) => [lp(A[a][0], A[b][0], t), A[a][1], lp(A[a][2], A[b][2], t)] as V3;
        for (let k = 0; k < 4; k++) {
          const q = (k + 1) % 4,
            m = k % 2 ? 1 : n;
          for (let j = 0; j < m; j++) {
            const P = [X(B, k, q, j / m), X(B, k, q, (j + 1) / m), X(T, k, q, (j + 1) / m), X(T, k, q, j / m)];
            q4(g, P[0], P[1], P[2], P[3], dk(c(P[0]), 0.7), dk(c(P[1]), 0.7), c(P[2]), c(P[3]), e, 0.05);
          }
        }
        for (let j = 0; j < n; j++) {
          const P = [X(T, 0, 1, j / n), X(T, 0, 1, (j + 1) / n), X(T, 3, 2, (j + 1) / n), X(T, 3, 2, j / n)];
          q4(g, P[0], P[1], P[2], P[3], dk(c(P[0]), 1.15), dk(c(P[1]), 1.12), dk(c(P[2]), 1.12), dk(c(P[3]), 1.15), e, 0.05);
        }
        // vyražená prohlubeň
        q4(
          g,
          [-L * 0.18, h + 0.004, 0.05],
          [L * 0.18, h + 0.004, 0.05],
          [L * 0.18, h + 0.004, -0.05],
          [-L * 0.18, h + 0.004, -0.05],
          dk(c(T[0]), 0.6),
          undefined,
          undefined,
          undefined,
          e,
          0
        );
      };
    for (const z of [-0.33, 0.33]) kv(g, 0, 0, z, 1.92, 0.09, 0.12, drev('#5e4c38', s), { b: 0.015 });
    let k = 0;
    // odnesené ingoty: zůstal podklad, řetěz a jeden přeražený
    if (o.txt === 'dno') (g.push().t(-0.5, 0.09, 0.04).ry(0.3), slitek(0.5, k++, false), g.pop());
    else {
      for (let i = 0; i < 6; i++)
        (g
          .push()
          .t(-0.8 + i * 0.32, 0.09, r.f(-0.02, 0.02))
          .ry(PI / 2 + r.f(-0.03, 0.03)),
          slitek(0.92, k++, false),
          g.pop());
      for (let i = 0; i < 3; i++)
        (g
          .push()
          .t(r.f(-0.08, 0.04), 0.265, -0.3 + i * 0.31)
          .ry(r.f(-0.03, 0.03)),
          slitek(1.62, k++, false),
          g.pop());
      for (let i = 0; i < 4; i++)
        (g
          .push()
          .t(-0.62 + i * 0.33, 0.44, r.f(-0.03, 0.03))
          .ry(PI / 2 + r.f(-0.06, 0.06)),
          slitek(0.88, k++, false),
          g.pop());
      (g.push().t(-0.22, 0.615, -0.02).ry(0.5), slitek(0.86, k++, true), g.pop());
    }
    // řetěz přes hromadu
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        x = 0.52 + 0.1 * Math.sin(i),
        z = 0.42 - t * 0.2,
        y = o.txt === 'dno' ? 0.12 : i < 5 ? 0.03 + i * 0.1 : 0.5 + (i - 5) * 0.02;
      g.push()
        .t(x, y, z + (i < 5 ? 0.05 : -0.08 * (i - 5)))
        .ry(i % 2 ? 1.2 : 0.2)
        .rx(i % 2 ? 0.7 : -0.2);
      const P = Array.from({ length: 7 }, (_, j) => [Math.cos((j / 6) * TAU) * 0.045, Math.sin((j / 6) * TAU) * 0.07, 0] as V3);
      pipe(g, P, 0.014, '#4a4440', { seg: 3, e: -0.3 });
      g.pop();
    }
  },
  zavora(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      zlom = o.broken ?? !on,
      ZE = worn('#4f6a5a', 0.34, { s, f: 2.4, low: 0.6 }),
      KR = '#cfc4a6';
    // budka z prken se svítícím oknem
    g.push().t(-1.72, 0, -0.2);
    kv(g, 0, 0, 0, 1.44, 0.14, 1.44, '#7a766b', { b: 0.03 });
    const W = 1.24,
      H = 2.1;
    for (let S = 0; S < 4; S++)
      strana(g, W, W, S, g => {
        g.t(0, 0.14, 0);
        const ok = S == 0 || S == 3,
          dv = S == 1;
        for (let i = 0; i < 7; i++) {
          const a = -W / 2 + (W * i) / 7,
            b = a + W / 7 - 0.012,
            f = (y0: number, y1: number) => {
              const k = lp(0.78, 1.12, nz(i * 1.9 + S * 4 + s, 2));
              q4(
                g,
                [a, y0, 0],
                [b, y0, 0],
                [b, y1, 0],
                [a, y1, 0],
                dk(ZE([i + S * 8, y0, 0]), k * 0.85),
                dk(ZE([i + S * 8 + 0.2, y0, 0]), k * 0.85),
                dk(ZE([i + S * 8 + 0.2, y1, 0]), k),
                dk(ZE([i + S * 8, y1, 0]), k)
              );
            };
          if (ok && i > 0 && i < 6) (f(0, 0.95), f(1.65, H));
          else f(0, H);
        }
        q4(g, [-W / 2, 0, -0.02], [W / 2, 0, -0.02], [W / 2, 0.95, -0.02], [-W / 2, 0.95, -0.02], '#1a1613');
        if (ok) g.at(0, 0.95, 0.0, g => okno(g, r, 0.87, 0.7, { sv: on, nx: 2, ny: 1, hl: 0.07, t: 0.055, ram: KR, parapet: KR }));
        if (dv) {
          kv(g, 0.05, 0.02, 0.02, 0.74, 1.8, 0.04, dk('#4f6a5a', 0.7), { b: 0.01 });
          g.at(0.05, 1.05, 0.05, g => okno(g, r, 0.4, 0.45, { sv: on, nx: 1, ny: 1, hl: 0.0, t: 0.05, ram: KR, parapet: null }));
          kv(g, -0.24, 0.9, 0.05, 0.05, 0.16, 0.04, '#a5854a', { plain: true });
        }
        for (const x of [-W / 2, W / 2]) nos(g, [x, 0, 0], [x, H, 0], 0.08, 0.08, KR, { cap: false });
      });
    g.push()
      .t(0, H + 0.14, 0)
      .rx(0.1);
    kv(g, 0, 0, 0, 1.6, 0.09, 1.62, worn('#54524d', 0.4, { s, f: 2 }), { b: 0.02 });
    g.pop();
    valec(g, [0.3, H + 0.2, -0.3], [0.3, H + 0.55, -0.3], 0.07, '#4a3a30', 7);
    svitidlo(g, 0, H - 0.02, 0.76, 0.085, '#ffb45c', on);
    nos(g, [0, H + 0.06, 0.6], [0, H + 0.06, 0.78], 0.03, 0.03, TM);
    g.pop();
    // sloupek závory s protizávažím
    kv(g, -0.72, 0, 0.55, 0.46, 0.12, 0.5, '#7a766b', { b: 0.03 });
    for (const z of [0.43, 0.67]) kv(g, -0.72, 0.1, z, 0.2, 0.98, 0.07, worn('#8c3426', 0.3, { s, f: 4 }), { b: 0.02 });
    valec(g, [-0.72, 0.98, 0.38], [-0.72, 0.98, 0.72], 0.05, KOV, 7);
    // rameno červenobílé: u rozbité závory je v půlce nalomené a konec visí
    const PRU = (i: number) => worn(i % 2 ? '#d5cbb2' : '#ad2a1e', 0.18, { s: s + i, f: 4 });
    g.push().t(-0.72, 0.98, 0.55).rz(0.075);
    for (let i = 0; i < (zlom ? 5 : 8); i++) nos(g, [i * 0.4 - 0.1, 0, 0], [i * 0.4 + 0.3, 0, 0], 0.08, 0.13, PRU(i), { cap: i == (zlom ? 4 : 7) });
    nos(g, [-0.72, 0, 0], [-0.1, 0, 0], 0.08, 0.13, PRU(1));
    kv(g, -0.72, -0.22, 0, 0.32, 0.42, 0.26, worn('#4a4642', 0.4, { s, f: 4 }), { b: 0.03 });
    // výstražný terč uprostřed
    g.push().t(0.85, 0.02, 0.07);
    priruba(g, [0, 0, 0], [0, 0, 1], 0.3, 0.03, '#d5cbb2', 16);
    (g.push().t(0, 0, 0.02), disc(g, 0.255, '#ad2a1e', { seg: 16 }), pas(g, [-0.17, 0], [0.17, 0], 0.1, 0.006, '#e0d8c2'), g.pop());
    g.pop();
    svitidlo(g, 1.42, 0.14, 0, 0.085, '#ff2a14', on, 1.0);
    if (zlom) {
      g.push().t(1.72, -0.02, 0).rz(-0.42);
      for (let i = 0; i < 4; i++) nos(g, [i * 0.38, 0, 0], [i * 0.38 + 0.38, 0, 0], 0.075, 0.125, PRU(i + 1), { cap: i == 3 || i == 0 });
      for (const y of [-0.04, 0.05]) nos(g, [0.02, y, 0.01], [-0.16, y * 1.5, 0.02], 0.03, 0.03, '#c2a06c');
      g.pop();
    }
    g.pop();
    // vidlice na konci, kužel z kamení
    nos(g, [2.36, 0, 0.55], [2.36, zlom ? 0.78 : 1.06, 0.55], 0.09, 0.09, worn('#8c3426', 0.3, { s, f: 4 }), { n: 2 });
    for (const z of [0.47, 0.63]) nos(g, [2.36, zlom ? 0.76 : 1.04, 0.55], [2.36, zlom ? 0.95 : 1.24, z], 0.05, 0.05, KOV);
    for (let i = 0; i < 7; i++)
      (g.push().t(-0.72 + r.f(-0.3, 0.3), 0, 0.75 + r.f(-0.05, 0.12)),
        stone(g, r, r.f(0.12, 0.24), r.f(0.1, 0.18), r.f(0.12, 0.2), '#7d786c'),
        g.pop());
  },
  // ——— západní sibiř ———
  ropovod(g, r) {
    const s = r.f(0, 40),
      R = 0.4,
      Y = 0.86,
      TR = (p: V3): C3 => {
        const c = worn('#8d938e', 0.42, { s, f: 1.5 })(p);
        return p[1] < Y - 0.16 ? mx(c, '#2a221c', 0.55) : c;
      },
      ZL = worn('#c99a34', 0.3, { s: s + 3, f: 3 }),
      OC = worn('#5d5650', 0.45, { s: s + 6, f: 3, low: 0.5 }),
      ku = (x0: number, x1: number, q: number, c: CF, n = 1, seg = 14) =>
        patch(
          g,
          seg,
          n,
          (u, v) => {
            const a = -u * TAU;
            return [lp(x0, x1, v), Y + Math.cos(a) * q, Math.sin(a) * q];
          },
          c,
          { wrap: true, flip: true }
        );
    // roura na celou délku, konce navazují na další díl
    ku(-2, 2, R, TR, 8);
    for (const x of [-1.98, 1.98]) ku(x - 0.02, x + 0.02, R + 0.03, OC);
    // rezavé objímky, žlutý pás a šipka
    ku(-0.62, -0.46, R + 0.012, ZL);
    ku(-0.4, -0.34, R + 0.012, ZL);
    // příruba s šoupátkem a červeným kolem
    for (const x of [0.52, 0.66, 1.06, 1.2]) priruba(g, [x, Y, 0], [1, 0, 0], R + 0.1, 0.055, OC, 14);
    for (const x of [0.59, 1.13])
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        valec(
          g,
          [x - 0.12, Y + Math.cos(a) * (R + 0.055), Math.sin(a) * (R + 0.055)],
          [x + 0.12, Y + Math.cos(a) * (R + 0.055), Math.sin(a) * (R + 0.055)],
          0.022,
          '#8a7a68',
          4
        );
      }
    g.push().t(0.86, Y, 0);
    rot(
      g,
      [
        [0.44, -0.3],
        [0.47, 0],
        [0.44, 0.3],
        [0.26, 0.44],
        [0.2, 0.5],
        [0.26, 0.52],
        [0.26, 0.58],
        [0.1, 0.6]
      ],
      worn('#5c6d62', 0.4, { s, f: 3 }),
      { seg: 12 }
    );
    valec(g, [0, 0.55, 0], [0, 0.72, 0], 0.035, KOV, 6);
    (g
      .push()
      .t(0, 0.68, 0)
      .rz(0.06)
      .rx(PI / 2),
      kolo(g, 0.3, 0.045, worn('#b02a1c', 0.2, { s, f: 5 }), { lou: 5, seg: 14 }),
      g.pop());
    g.pop();
    // sedla podpěr
    for (const x of [-1.25, 1.55]) {
      kv(g, x, 0, 0, 0.42, 0.16, 0.96, zatek('#928d80', { s: s + x, low: 0.2 }), { b: 0.04 });
      for (const z of [-0.3, 0.3]) nos(g, [x, 0.12, z], [x, 0.62, z * 1.15], 0.14, 0.12, OC, { n: 2 });
      nos(g, [x, 0.46, -0.42], [x, 0.46, 0.42], 0.14, 0.12, OC);
      ku(x - 0.07, x + 0.07, R + 0.02, OC);
    }
    // prasklý spoj: černé cákance a kaluž
    patch(
      g,
      5,
      7,
      (u, v) => {
        const a = lp(-0.9, 2.6, v),
          x = -0.05 + (u - 0.5) * (0.5 - 0.22 * v) * (0.7 + 0.6 * nz(u * 4, v * 5, s));
        return [-x, Y + Math.cos(a) * (R + 0.008), Math.sin(a) * (R + 0.008)];
      },
      '#0e0d0f',
      { e: -1 }
    );
    louze(g, 0.7, 0.4, p => mx('#0b0a0d', '#2d3550', sst(0.5, 0.75, nz2(p[0] * 3 + s, p[2] * 3))), s + 4);
    for (let i = 0; i < 4; i++) {
      const x = -0.12 + i * 0.09,
        y = r.f(0.05, 0.25);
      t3(g, [x - 0.03, Y - R + 0.02, 0.1], [x, Y - R - y, 0.1], [x + 0.03, Y - R + 0.02, 0.1], '#0e0d0f', undefined, undefined, -1);
    }
  },
  /** Tady roura praskla a kus z ní chybí: zubaté konce, kaluž a ohnutý plech. Středem se projde. */
  ropovod_dira(g, r) {
    const s = r.f(0, 40),
      R = 0.4,
      Y = 0.86,
      TR = (p: V3): C3 => {
        const c = worn('#8d938e', 0.42, { s, f: 1.5 })(p),
          k = mx(c, '#2a221c', p[1] < Y - 0.16 ? 0.55 : 0);
        return mx(k, '#141214', sst(1.25, 0.95, Math.abs(p[0])));
      },
      OC = worn('#5d5650', 0.45, { s: s + 6, f: 3, low: 0.5 });
    for (const q of [-1, 1]) {
      // utržený konec: každý kousek obvodu končí jinde, uvnitř je tma
      const zub = (a: number) => 1 + 0.22 * nz(Math.cos(a) * 2.2 + s + q * 7, Math.sin(a) * 2.2),
        trubka = (rr: number, c: CF, ven: boolean) =>
          patch(
            g,
            18,
            5,
            (u, v) => {
              const a = -u * TAU * q * (ven ? 1 : -1);
              return [q * lp(2, zub(a), v), Y + Math.cos(a) * rr, Math.sin(a) * rr];
            },
            c,
            { wrap: true, flip: true }
          );
      trubka(R, TR, true);
      trubka(R - 0.035, '#0c0b0d', false);
      const x = q * 1.55;
      kv(g, x, 0, 0, 0.42, 0.16, 0.96, zatek('#928d80', { s: s + x, low: 0.2 }), { b: 0.04 });
      for (const z of [-0.3, 0.3]) nos(g, [x, 0.12, z], [x, 0.62, z * 1.15], 0.14, 0.12, OC, { n: 2 });
      nos(g, [x, 0.46, -0.42], [x, 0.46, 0.42], 0.14, 0.12, OC);
      // co z trubky vyteklo a zaschlo
      for (let i = 0; i < 5; i++) {
        const z = r.f(-0.2, 0.2),
          y = r.f(0.12, 0.42);
        t3(g, [q * 1.12, Y - R + 0.04, z - 0.04], [q * 1.1, Y - R - y, z], [q * 1.12, Y - R + 0.04, z + 0.04], '#0e0d0f', undefined, undefined, -1);
      }
    }
    louze(g, 0, 0.1, p => mx('#0b0a0d', '#2d3550', sst(0.5, 0.75, nz2(p[0] * 3 + s, p[2] * 3))), s + 4);
    // kus pláště, co odletěl
    g.push().t(r.f(-0.4, 0.4), 0.06, 0.42).ry(r.f(-0.6, 0.6)).rx(0.12);
    patch(g, 6, 2, (u, v) => [lp(-0.42, 0.42, v), Math.sin(u * PI) * 0.14, lp(-0.26, 0.26, u)], TR, { flat: true, both: true });
    g.pop();
  },
  cisterna(g, r, o) {
    const s = r.f(0, 40),
      R = 1.72,
      H = 3.05,
      ST = (p: V3): C3 => {
        const c = zatek('#b7b5aa', { s, k: 0.5, spina: '#6b3a20', low: 0.5 })(p);
        return p[1] > 1.72 && p[1] < 2.2 ? mx(c, worn('#c2622a', 0.2, { s, f: 1.2 })(p), 0.85) : c;
      },
      OC = worn('#6a5f54', 0.5, { s: s + 3, f: 2.4 }),
      ZL = worn('#c99a34', 0.3, { s: s + 5, f: 3 });
    rot(
      g,
      [
        [1.97, 0],
        [1.97, 0.14],
        [1.72, 0.2]
      ],
      zatek('#8b867a', { s, low: 0.2 }),
      { seg: 20 }
    );
    g.push().t(0, 0.18, 0).rz(-0.012);
    rot(
      g,
      [
        [R, 0],
        [R, 0.6],
        [R, 1.1],
        [R, 1.71],
        [R, 1.73],
        [R, 2.19],
        [R, 2.21],
        [R, H]
      ],
      ST,
      { seg: 26 }
    );
    for (const y of [0.02, 1.02, 2.62, H])
      rot(
        g,
        [
          [R, y - 0.045],
          [R + 0.045, y - 0.03],
          [R + 0.045, y + 0.03],
          [R, y + 0.045]
        ],
        OC,
        { seg: 26 }
      );
    rot(
      g,
      [
        [R + 0.03, H],
        [R * 0.5, H + 0.26],
        [0.22, H + 0.4],
        [0.22, H + 0.52],
        [0, H + 0.54]
      ],
      worn('#8f8d84', 0.42, { s: s + 7, f: 1.3 }),
      { seg: 26 }
    );
    // roztržená nádrž: díra s ohnutými plechy, za ní tma a pod ní vytekl zbytek
    if (o.broken) {
      const K = 13,
        A0 = 1.05,
        Y0 = 1.32,
        ob = (i: number, q: number, v = 0.015): V3 => {
          const a = (i / K) * TAU,
            d = (0.62 + 0.3 * nz(i * 1.7 + s, 3)) * q,
            u = A0 + (Math.cos(a) * d * 0.95) / R;
          return [Math.cos(u) * (R + v), Y0 + Math.sin(a) * d, Math.sin(u) * (R + v)];
        },
        ST0: V3 = [Math.cos(A0) * (R + 0.012), Y0, Math.sin(A0) * (R + 0.012)];
      for (let i = 0; i < K; i++) {
        g.tri(ST0, ob(i + 1, 1), ob(i, 1), '#0d0b0a', { j: 0.02 });
        g.tri(ST0, ob(i, 1), ob(i + 1, 1), '#0d0b0a', { j: 0.02 });
        // plech se vyhrnul ven
        const v = 0.16 + 0.26 * nz(i * 2.3, s);
        q4(g, ob(i, 1), ob(i + 1, 1), ob(i + 0.85, 1.22, v), ob(i + 0.2, 1.2, v * 0.8), '#6b3a20', '#6b3a20', '#a59f90', '#8d8779');
        q4(g, ob(i + 0.2, 1.2, v * 0.8), ob(i + 0.85, 1.22, v), ob(i + 1, 1), ob(i, 1), '#4a2a1a', '#4a2a1a', '#2b1a12', '#2b1a12');
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          b = ((i + 1) / 16) * TAU,
          q = (t: number) => 0.62 + 0.24 * nz(t * 1.9 + s, 8),
          x = Math.cos(A0) * (R + 0.62),
          z = Math.sin(A0) * (R + 0.5);
        g.tri(
          [x, 0.012, z],
          [x + Math.cos(b) * q(b), 0.012, z + Math.sin(b) * q(b) * 0.7],
          [x + Math.cos(a) * q(a), 0.012, z + Math.sin(a) * q(a) * 0.7],
          '#14110f',
          { j: 0.03 }
        );
      }
    }
    // točité schodiště po plášti od čela doprava
    const n = 15,
      SC = (i: number, q: number, y = 0): V3 => {
        const a = 2.25 - (i / n) * 2.75;
        return [Math.cos(a) * q, 0.1 + ((i + 0.5) / n) * (H - 0.1) + y, Math.sin(a) * q];
      };
    for (let i = 0; i < n; i++) {
      if (i == 6) continue;
      const A = SC(i - 0.5, R),
        B = SC(i - 0.5, R + 0.27),
        D = SC(i + 0.5, R + 0.27),
        E = SC(i + 0.5, R),
        y = SC(i, R)[1];
      for (const p of [A, B, D, E]) p[1] = y;
      q4(g, A, B, D, E, OC(A), OC(B), OC(D), OC(E));
      q4(g, add(A, [0, -0.05, 0]), add(B, [0, -0.05, 0]), B, A, dk(OC(A), 0.6));
      q4(g, add(B, [0, -0.05, 0]), add(D, [0, -0.05, 0]), D, B, dk(OC(B), 0.8));
    }
    for (const h of [0.45, 0.85])
      pipe(
        g,
        Array.from({ length: n }, (_, i) => SC(i, R + 0.24, h)),
        0.022,
        ZL,
        { seg: 4 }
      );
    for (let i = 0; i < n; i += 2) nos(g, SC(i, R + 0.24, 0), SC(i, R + 0.24, 0.86), 0.035, 0.035, ZL, { cap: false });
    // zábradlí na střeše, poklop s kolem
    for (const h of [0.32, 0.58])
      pipe(
        g,
        Array.from({ length: 15 }, (_, i) => {
          const a = -0.55 - (i / 14) * 3.6;
          return [Math.cos(a) * (R - 0.08), H + h, Math.sin(a) * (R - 0.08)] as V3;
        }),
        0.02,
        ZL,
        { seg: 3 }
      );
    for (let i = 0; i < 8; i++) {
      const a = -0.55 - (i / 7) * 3.6;
      nos(
        g,
        [Math.cos(a) * (R - 0.08), H, Math.sin(a) * (R - 0.08)],
        [Math.cos(a) * (R - 0.08), H + 0.6, Math.sin(a) * (R - 0.08)],
        0.035,
        0.035,
        ZL,
        { cap: false }
      );
    }
    // číslo na plášti
    napis(g, '3', 0.95, '#d9d2bd', {
      t: 0.17,
      n: 3,
      f: (x, y) => {
        const a = PI / 2 - 0.05 - x / R;
        return [Math.cos(a) * (R + 0.02), 0.62 + y * 0.98, Math.sin(a) * (R + 0.02)];
      }
    });
    // odtržený plát pláště s ropným výtokem na pravém boku
    prorva(
      g,
      r,
      10,
      (x, y) => {
        const Y = 0.86 + y * 0.32,
          a = 0.28 - (x * 0.4) / R;
        return [Math.cos(a) * (R + 0.012), Y, Math.sin(a) * (R + 0.012)];
      },
      '#0d0b0a',
      '#7d4a2c'
    );
    patch(
      g,
      5,
      5,
      (u, v) => {
        const a = 0.28 + (u - 0.5) * lp(0.62, 0.28, v) * (0.8 + 0.4 * nz(u * 5, v * 3, s)),
          y = lp(0.0, 0.72, v);
        return [Math.cos(a) * (R + 0.022), y, Math.sin(a) * (R + 0.022)];
      },
      '#0d0c0e',
      { e: -1, flip: true }
    );
    g.pop();
    // výtokové potrubí s ventilem
    pipe(
      g,
      crv(
        [
          [-0.95, 0.5, 1.4],
          [-0.95, 0.5, 1.68],
          [-0.95, 0.42, 1.78],
          [-0.95, 0.05, 1.8]
        ],
        6
      ),
      0.1,
      OC,
      { seg: 8 }
    );
    (g.push().t(-0.95, 0.5, 1.66),
      priruba(g, [0, 0, 0], [0, 0, 1], 0.16, 0.06, ZL, 9),
      valec(g, [0, 0, 0], [0, 0.28, 0], 0.025, KOV, 5),
      g
        .push()
        .t(0, 0.28, 0)
        .rx(PI / 2),
      kolo(g, 0.14, 0.035, '#b02a1c', { lou: 4, seg: 10 }),
      g.pop(),
      g.pop());
    (g.push().t(1.78, 0, 0.5), louze(g, 0.18, 0.7, '#0c0b0e', s + 2, -1, 0.02), g.pop());
  },
  chodnik_prkna(g, r) {
    const s = r.f(0, 40);
    for (const z of [-0.72, 0.72]) kv(g, 0, 0, z, 4, 0.1, 0.13, drev('#4b3c2c', s), { b: 0.015 });
    const n = 19;
    for (let i = 0; i < n; i++) {
      if (i == 5 || i == 13) continue;
      const x = -2 + ((i + 0.5) * 4) / n,
        pul = i == 12,
        L = pul ? 0.95 : 1.84 + r.f(-0.1, 0.06),
        c = dk(r.pick(['#8c8069', '#9a8c72', '#7c705b', '#a3957a']), r.f(0.8, 1.12));
      g.push()
        .t(x, 0.1 + r.f(0, 0.02), (pul ? -0.42 : 0) + r.f(-0.02, 0.02))
        .ry(r.f(-0.03, 0.03));
      if (i == 4) g.rx(0.05);
      rb(g, 0.185, 0.06, L, 0.02, p => dk(c, 0.78 + 0.4 * nz(p[0] * 26 + i * 3, p[2] * 1.4, s)), { t: 0.012, n: 1, m: 1 });
      for (const z of pul ? [-0.3] : [-0.72, 0.72])
        for (const q of [-0.04, 0.04])
          q4(
            g,
            [q - 0.014, 0.062, z + 0.014],
            [q + 0.014, 0.062, z + 0.014],
            [q + 0.014, 0.062, z - 0.014],
            [q - 0.014, 0.062, z - 0.014],
            '#3c2318'
          );
      g.pop();
    }
    // ulomený zbytek prkna v blátě, louže v mezeře
    (g.push().t(0.68, 0.02, 0.5).ry(0.35).rx(0.1), kv(g, 0, 0, -0.1, 0.18, 0.045, 0.6, dk('#8c8069', 0.9), { b: 0.01 }), g.pop());
    (g.push().t(-0.86, 0, 0.1), louze(g, 0.3, 0.6, '#2b3338', s, -1, 0.015, 10), g.pop());
  },
  sudy_ropy(g, r) {
    const s = r.f(0, 40),
      R = 0.29,
      H = 0.88,
      // černý sud s mastnými stékanci přes rezavý plášť
      SU = (c: Cl, k: number) => {
        const f = worn(c, 0.42, { s: s + k, f: 3 });
        return (p: V3): C3 => {
          const a = Math.atan2(p[2], p[0]),
            t = nz(a * 2.6 + k, s) * 0.9;
          return p[1] > H * (1 - t) ? mx(f(p), '#0c0b0d', 0.92) : f(p);
        };
      };
    (g.push().t(0.26, 0, 0.07),
      louze(g, 0.6, 0.35, p => mx('#0a090c', '#3a3560', 0.75 * sst(0.52, 0.72, nz2(p[0] * 3.2 + s, p[2] * 3.2))), s, -1, 0.014, 20),
      g.pop());
    for (const [x, z, c, k] of [
      [-0.6, -0.17, '#8a4a26', 1],
      [0.02, -0.2, '#3b3a3c', 2]
    ] as [number, number, Cl, number][]) {
      g.push()
        .t(x, 0, z)
        .ry(k * 2);
      sud(g, R, H, SU(c, k), 13);
      // otevřené víko: černá hladina
      const od = g.nor.length;
      rot(
        g,
        [
          [R * 0.88, H * 0.972],
          [0, H * 0.975]
        ],
        '#08080a',
        { seg: 13, e: -1 }
      );
      bezSnehu(g, od);
      g.pop();
    }
    g.push()
      .t(-0.1, 0.3, 0.16)
      .ry(-0.1)
      .rz(-PI / 2 + 0.03);
    sud(g, R, H, SU('#8a4a26', 5), 13);
    rot(
      g,
      [
        [R * 0.88, H * 0.972],
        [0, H * 0.975]
      ],
      '#08080a',
      { seg: 13, e: -1 }
    );
    g.pop();
    // proud ropy z ležícího sudu
    patch(g, 4, 4, (u, v) => [lp(0.86, 0.79, v), lp(0.012, 0.32, v), 0.24 + (0.5 - u) * lp(0.42, 0.24, v)], '#0a090b', { e: -1 });
    // trychtýř a hadr
    (g.push().t(0.66, 0, -0.26).rz(0.25),
      rot(
        g,
        [
          [0.03, 0],
          [0.035, 0.14],
          [0.15, 0.28],
          [0.15, 0.32]
        ],
        '#8f8d84',
        { seg: 10, both: true, e: -0.4 }
      ),
      g.pop());
    patch(
      g,
      4,
      3,
      (u, v) => [-0.78 + u * 0.3, 0.895 + 0.02 * Math.sin(u * 9) - (v > 0.6 ? (v - 0.6) * 0.8 : 0), 0.02 + v * 0.22],
      p => dk('#a5422c', 0.7 + 0.5 * nz(p[0] * 9, p[1] * 9)),
      { both: true }
    );
  },
  // ——— východní sibiř ———
  klady(g, r, o) {
    const s = r.f(0, 40),
      K: Cl[] = ['#5b4632', '#4d3b2c', '#6a5240', '#574a3c'],
      R = 0.29;
    // tři dole, dvě a jedna nahoře; konce v různé délce, jedna odvalená
    const V: [number, number, number][] = o.broken
      ? // hromada se rozjela: vzadu dvě zbyly, jedna se svalila přes ně a přední se odkutálela
        [
          [-0.62, R, 0],
          [-0.02, R, 1],
          [-0.3, R + 0.5, 3],
          [0.78, R + 0.01, 2]
        ]
      : [
          [-0.6, R, 0],
          [0.0, R, 1],
          [0.6, R + 0.01, 2],
          [-0.3, R + 0.51, 3],
          [0.3, R + 0.51, 4],
          [0.02, R + 1.01, 5]
        ];
    for (const [z, y, i] of V) {
      const a = r.f(-0.12, 0.1),
        q = R * r.f(0.9, 1.04);
      klada(g, [-1.86 + a, y, z + r.f(-0.02, 0.02)], [1.86 + a * 0.8, y + r.f(-0.02, 0.02), z + r.f(-0.02, 0.02)], q, s + i * 3, {
        seg: 11,
        n: 5,
        kura: K[i % 4],
        R2: q * 0.9,
        rez: i % 2 ? '#e0b880' : '#cfa268'
      });
      // pahýly větví
      for (let k = 0; k < 2; k++) {
        const x = r.f(-1.3, 1.3),
          b = r.f(0.3, 1.2);
        klada(
          g,
          [x, y + Math.sin(b) * q * 0.85, z + Math.cos(b) * q * 0.85],
          [x + 0.05, y + Math.sin(b) * (q + 0.07), z + Math.cos(b) * (q + 0.07)],
          0.05,
          s,
          { seg: 5, n: 1, kura: '#4d3b2c' }
        );
      }
    }
    // kůly, které hromadu drží, řetěz, zaražená sekera
    for (const x of [-1.2, 1.15])
      for (const z of [-0.94, 0.94]) nos(g, [x, 0, z], [x + 0.03, z > 0 && x > 0 ? 0.42 : 1.0, z * 0.985], 0.09, 0.09, drev('#8a6d4a', s), { n: 2 });
    for (const x of [-0.62])
      pipe(
        g,
        crv(
          [
            [x, 0.1, 0.93],
            [x, 0.55, 0.93],
            [x, 1.02, 0.6],
            [x + 0.02, 1.62, 0.12],
            [x, 1.62, -0.12],
            [x, 1.02, -0.6],
            [x, 0.4, -0.92]
          ],
          14
        ),
        0.03,
        '#6b5a4c',
        { seg: 4, e: -0.3 }
      );
    g.push().t(0.75, 1.27, 0.42).rz(-0.6).rx(0.25);
    nos(g, [0, 0, 0], [0, 0.72, 0], 0.045, 0.06, '#c09a62', { n: 2 });
    kv(g, 0.04, 0.0, 0, 0.26, 0.14, 0.05, KOV, { b: 0.015, e: -0.5 });
    g.pop();
    // odřezky kůry na zemi
    for (let i = 0; i < 8; i++)
      (g
        .push()
        .t(r.f(-1.7, 1.8), 0.012, r.f(0.84, 0.9))
        .ry(r() * 3),
        kv(g, 0, 0, 0, r.f(0.1, 0.2), 0.025, 0.07, i % 2 ? '#b98c5a' : '#4d3b2c', { plain: true }),
        g.pop());
  },
  pila_okruzni(g, r) {
    const s = r.f(0, 40),
      D = drev('#7d6245', s, 0.5),
      OC = worn('#5d6b66', 0.42, { s, f: 3 }),
      yT = 0.72;
    // stůl: dva trámy, nohy, příčky
    for (const z of [-0.2, 0.36]) nos(g, [-1.42, yT - 0.06, z], [1.42, yT - 0.06, z], 0.13, 0.13, D, { n: 4 });
    for (const x of [-1.2, 0.05, 1.2]) {
      for (const z of [-0.2, 0.36]) nos(g, [x, 0, z * 1.35], [x, yT - 0.1, z], 0.1, 0.1, D);
      nos(g, [x, 0.25, -0.24], [x, 0.25, 0.44], 0.06, 0.09, D);
    }
    for (const x of [-1.05, -0.62, 0.75, 1.15]) valec(g, [x, yT + 0.03, -0.26], [x, yT + 0.03, 0.42], 0.05, KOV, 7, { e: -0.4 });
    // kotouč se zuby, z půlky nad stolem
    g.push().t(0.02, yT + 0.12, 0.09);
    const Z = 20,
      RK = 0.54;
    for (const q of [1, -1])
      for (let i = 0; i < Z; i++) {
        const a = (i / Z) * TAU,
          b = ((i + 1) / Z) * TAU,
          P = (w: number, k: number): V3 => [Math.cos(w) * k, Math.sin(w) * k, q * 0.012],
          c = (w: number, k: number) => mx('#a9b0b0', '#7d3f1d', 0.8 * sst(0.52, 0.72, nz2(Math.cos(w) * k * 3 + s, Math.sin(w) * k * 3)));
        const T: V3[] = [P(a, 0.12), P(a, RK * 0.82), P(b, RK * 0.82), P(b, 0.12)],
          K = [c(a, 0.12), c(a, RK), c(b, RK), c(b, 0.12)];
        q > 0 ? q4(g, T[0], T[1], T[2], T[3], K[0], K[1], K[2], K[3], -0.7) : q4(g, T[3], T[2], T[1], T[0], K[3], K[2], K[1], K[0], -0.7);
        if (i == 4) continue;
        t3(g, P(a, RK * 0.82), P(a + 0.02, RK), P(b, RK * 0.82), '#c3c9c8', undefined, undefined, -0.7);
      }
    priruba(g, [0, 0, 0], [0, 0, 1], 0.13, 0.1, OC, 9);
    valec(g, [0, 0, 0], [0, 0, -0.68], 0.035, KOV, 6);
    priruba(g, [0, 0, -0.6], [0, 0, 1], 0.15, 0.1, OC, 10);
    g.pop();
    // ochranný kryt odklopený, motor vzadu s řemenem
    kv(g, 0.72, 0, -0.68, 0.62, 0.42, 0.42, OC, { b: 0.05 });
    for (let i = 0; i < 4; i++) kv(g, 0.5 + i * 0.13, 0.42, -0.68, 0.05, 0.06, 0.4, dk('#5d6b66', 0.7), { plain: true });
    priruba(g, [0.72, 0.24, -0.5], [0, 0, 1], 0.12, 0.1, '#8c3426', 10);
    for (const k of [-1, 1])
      nos(g, [0.02 + k * 0.03, yT + 0.12 + 0.14 * k, -0.5], [0.72 + 0.02 * k, 0.24 + 0.12 * k, -0.48], 0.07, 0.015, '#1d1b1a', {
        up: [0, 1, 0],
        cap: false
      });
    // kláda napůl rozříznutá
    klada(g, [-1.38, yT + 0.28, 0.08], [-0.42, yT + 0.28, 0.1], 0.2, s + 3, { seg: 12, n: 3, kura: '#5b4632' });
    g.push()
      .t(1.02, yT + 0.1, 0.2)
      .ry(0.05);
    for (const [z, y] of [
      [-0.12, 0],
      [0.13, 0],
      [0.0, 0.06]
    ])
      prkno(g, 0.82, 0.05, 0.22, z, y, r.f(0.85, 1.1));
    g.pop();
    // kopec pilin, hraňoly u nohou
    (g.push().t(0.0, 0, 0.62),
      mound(g, 0.62, 0.34, 0.3, p => dk('#d3a45c', 0.78 + 0.4 * nz2(p[0] * 8 + s, p[2] * 8)), { s, seg: 16, n: 4, amp: 0.2 }),
      g.pop());
    for (let i = 0; i < 4; i++)
      (g
        .push()
        .t(-0.95, 0.03 + (i > 2 ? 0.13 : 0), 0.62 + (i % 3) * 0.13 - (i > 2 ? 0 : 0))
        .ry(r.f(-0.04, 0.04)),
        kv(g, 0, 0, 0, 0.85, 0.12, 0.11, dk('#c0925a', r.f(0.8, 1.1)), { b: 0.01 }),
        g.pop());
  },
  smrk(g, r) {
    const s = r.f(0, 40),
      KU = drev('#4a3a2c', s, 0.6),
      osa = (y: number): V2 => [0.12 * Math.sin(y * 0.28 + s) * (y / 12), 0.1 * Math.sin(y * 0.35 + s * 2) * (y / 12)];
    pipe(
      g,
      [0, 0.25, 1.2, 3, 6, 9.4].map(y => [osa(y)[0], y, osa(y)[1]] as V3),
      [0.36, 0.24, 0.21, 0.18, 0.12, 0.04],
      KU,
      { seg: 8 }
    );
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + s;
      pipe(
        g,
        [
          [Math.cos(a) * 0.12, 0.26, Math.sin(a) * 0.12],
          [Math.cos(a) * 0.42, 0.05, Math.sin(a) * 0.42],
          [Math.cos(a) * 0.66, -0.03, Math.sin(a) * 0.66]
        ],
        [0.12, 0.07, 0.02],
        KU,
        { seg: 5 }
      );
    }
    // suché spodní větve
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + s,
        y = 1.3 + i * 0.17,
        L = r.f(0.4, 0.78);
      pipe(
        g,
        [
          [0, y, 0],
          [Math.cos(a) * L * 0.6, y - 0.04, Math.sin(a) * L * 0.6],
          [Math.cos(a) * L, y - 0.18, Math.sin(a) * L]
        ],
        [0.035, 0.022, 0.006],
        '#5b4a3a',
        { seg: 4 }
      );
    }
    // patra větví: střídavě dlouhé a krátké prsty, převislé špičky
    const N = 14;
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1),
        y = lp(4.2, 11.2, t ** 0.94),
        R = lp(2.12, 0.34, t ** 0.86) * r.f(0.93, 1.05),
        n = Math.round(lp(13, 6, t)) * 2,
        o0 = osa(y),
        f = r() * 6,
        dh = lp(0.95, 0.62, t);
      patch(
        g,
        n,
        3,
        (u, v) => {
          const i = Math.round(u * n) % n,
            w = Math.round(v * 3),
            dl = i % 2 ? lp(0.55, 0.72, nz(i * 1.3 + f, k)) : lp(0.82, 1.08, nz(i * 1.7 + f, k + 9)),
            q = [dl * R, dl * R * 0.66, dl * R * 0.3, 0.03][w],
            a = -(u * TAU + f + (nz(i * 2.1, k, s) - 0.5) * 0.12),
            Y = [y - R * (i % 2 ? 0.34 : 0.56), y - R * (i % 2 ? 0.04 : 0.14), y + dh * 0.32, y + dh][w];
          return [o0[0] + Math.cos(a) * q, Math.max(Y, k ? 0 : 3.02), o0[1] + Math.sin(a) * q];
        },
        (p, u, v) => mx(mx('#54744f', '#30503a', sst(0, 0.5, v)), '#141d18', sst(0.35, 1, v) * 0.85),
        { wrap: true, j: 0.1 }
      );
    }
    const T = osa(11.6);
    rot(
      g.push().t(T[0], 0, T[1]),
      [
        [0.16, 11.25],
        [0.05, 11.7],
        [0, 12.0]
      ],
      '#3a5642',
      { seg: 6 }
    );
    g.pop();
  },
  parez(g, r, o) {
    const s = r.f(0, 40),
      KU = (p: V3): C3 =>
        mx(
          dk('#5d4936', 0.62 + 0.75 * nz(Math.atan2(p[2], p[0]) * 7 + s, p[1] * 1.4)),
          '#6b7a4a',
          0.55 * sst(0.55, 0.75, nz2(p[0] * 3 + s, p[1] * 3, p[2] * 3)) * sst(0.5, 0.1, p[1])
        );
    const n = 18,
      kor = (a: number) => Math.max(0, Math.cos(a * 5 + s)) ** 3;
    // kmen se rozšiřuje do kořenů
    patch(
      g,
      n,
      5,
      (u, v) => {
        const a = -u * TAU,
          y = [0, 0.1, 0.24, 0.4, 0.5, 0.56][Math.round(v * 5)],
          q = [0.36, 0.34, 0.31, 0.3, 0.3, 0.29][Math.round(v * 5)] + kor(a) * [0.14, 0.09, 0.03, 0.01, 0, 0][Math.round(v * 5)];
        return [Math.cos(a) * q, y + (v > 0.95 ? 0.05 * Math.sin(a * 2 + s) : 0), Math.sin(a) * q];
      },
      KU,
      { wrap: true }
    );
    // řez s letokruhy, vylomená tříska
    for (let k = 0; k < 4; k++)
      patch(
        g,
        n,
        1,
        (u, v) => {
          const a = -u * TAU,
            q = lp(0.29, 0, (k + v) / 4);
          return [Math.cos(a) * q, 0.56 + 0.05 * Math.sin(a * 2 + s) * (q / 0.29), Math.sin(a) * q];
        },
        () => dk(k % 2 ? '#d8b27a' : '#bd9058', k == 0 ? 0.72 : 1),
        { wrap: true }
      );
    for (let i = 0; i < 4; i++)
      t3(
        g,
        [-0.2 + i * 0.05, 0.54, -0.2],
        [-0.16 + i * 0.05, r.f(0.68, 0.84), -0.23],
        [-0.13 + i * 0.05, 0.54, -0.2],
        '#b98c5a',
        '#d8b27a',
        '#b98c5a'
      );
    // sekera s červenou hlavou
    g.push().t(-0.1, 0.72, 0.1).ry(0.5).rz(-0.98);
    pipe(
      g,
      [
        [0, -0.05, 0],
        [0.02, 0.3, 0],
        [-0.02, 0.54, 0],
        [0.03, 0.66, 0]
      ],
      [0.028, 0.024, 0.026, 0.034],
      '#c9a064',
      { seg: 6, cap: true }
    );
    g.t(0, 0, 0.03);
    ext(
      g,
      [
        [-0.08, -0.05],
        [-0.08, 0.08],
        [0.06, 0.07],
        [0.19, 0.14],
        [0.19, -0.13],
        [0.06, -0.05]
      ],
      0.06,
      p => (p[0] > 0.11 ? C('#c3c9c8') : C('#a5281c')),
      '#6a6e6c',
      { e: -0.5 }
    );
    g.pop();
    // polena a třísky
    for (const [x, z, a] of [
      [0.24, 0.38, 0.4],
      [-0.3, 0.36, -0.7]
    ])
      (g.push().t(x, 0.07, z).ry(a).rx(0.6), klada(g, [-0.17, 0, 0], [0.17, 0, 0], 0.075, s + x, { seg: 5, n: 1 }), g.pop());
    for (let i = 0; i < 10; i++)
      (g
        .push()
        .t(r.f(-0.4, 0.42), 0.012, r.f(0.2, 0.44))
        .ry(r() * 3),
        kv(g, 0, 0, 0, r.f(0.05, 0.11), 0.018, 0.035, '#d8b27a', { plain: true }),
        g.pop());
    // podzim: věneček hub na vlhké straně, po sběru zbyde jedna
    if (o.txt === 'houby' || o.txt === 'houba')
      for (let i = 0; i < (o.txt === 'houba' ? 1 : 11); i++) {
        const a = 0.3 + i * 0.27 + r.f(-0.08, 0.08),
          q = i % 3 === 2 ? 0.52 : 0.4,
          v = r.f(0.06, 0.13),
          R = r.f(0.055, 0.095);
        g.push()
          .t(Math.cos(a) * q, i % 3 ? r.f(0.02, 0.2) : 0, Math.sin(a) * q)
          .rz(r.f(-0.2, 0.2));
        rot(
          g,
          [
            [0.022, 0],
            [0.018, v],
            [R, v + 0.012],
            [R * 0.8, v + 0.05],
            [0, v + 0.066]
          ],
          (p: V3) => (p[1] > v + 0.01 ? dk('#a8672e', 0.8 + 0.5 * nz(p[0] * 30, p[2] * 30)) : C('#e2d3b2')),
          { seg: 8 }
        );
        g.pop();
      }
    // sucho nebo mráz: houby někdo usušil a pověsil na sekeru
    if (o.txt === 'sacek' || o.txt === 'provazek') {
      pipe(
        g,
        [
          [0.3, 0.98, 0.16],
          [0.33, 0.86, 0.2],
          [0.32, 0.74, 0.21]
        ],
        0.008,
        '#cbb88f',
        { seg: 4 }
      );
      if (o.txt === 'sacek') {
        kv(g, 0.32, 0.46, 0.22, 0.22, 0.28, 0.13, '#b89a6a', { b: 0.02 });
        kv(g, 0.32, 0.72, 0.22, 0.13, 0.05, 0.07, '#a5875a', { b: 0.01 });
      }
    }
  },
  // ——— jakutsko ———
  teplovod(g, r) {
    const s = r.f(0, 40);
    trubky(
      g,
      [
        [-2, 2.42, 0],
        [2, 2.42, 0]
      ],
      s,
      7
    );
    // betonové stojky s ocelovou příčkou
    for (const x of [-1.15, 1.15]) {
      kv(g, x, 0, 0, 0.46, 0.2, 0.92, zatek('#918c80', { s: s + x, low: 0.3 }), { b: 0.04 });
      for (const z of [-0.26, 0.26]) nos(g, [x, 0.15, z * 1.25], [x, 2.1, z], 0.14, 0.14, zatek('#8a857a', { s: s + x + z, f: 1.6 }), { n: 4 });
      nos(g, [x, 0.55, -0.32], [x, 1.55, 0.28], 0.05, 0.05, RZ2, { cap: false });
      nos(g, [x, 2.06, -0.48], [x, 2.06, 0.48], 0.2, 0.14, RZ2, { n: 2 });
    }
    if (SEZ.snih < 0.3) return;
    // v mrazu rampouchy a velký ledopád z prasklého místa
    rampouchy(g, r, [-1.9, 2.14, 0.24], [1.9, 2.14, 0.24], 26, 0.62);
    rampouchy(g, r, [-1.9, 2.14, -0.24], [1.9, 2.14, -0.24], 10, 0.5);
    ledopad(g, r, 0.18, 2.2, 0.26, s);
  },
  teplovod_brana(g, r) {
    const s = r.f(0, 40);
    // stejné trubky jako teplovod, jen přes cestu: nahoru, přes a zase dolů
    g.push().ry(PI / 2);
    trubky(
      g,
      [
        [-3, 2.42, 0],
        [-2.55, 2.42, 0],
        [-2.28, 2.56, 0],
        [-2.2, 2.9, 0],
        [-2.2, 4.1, 0],
        [-2.1, 4.44, 0],
        [-1.75, 4.56, 0],
        [0, 4.56, 0],
        [1.75, 4.56, 0],
        [2.1, 4.44, 0],
        [2.2, 4.1, 0],
        [2.2, 2.9, 0],
        [2.28, 2.56, 0],
        [2.55, 2.42, 0],
        [3, 2.42, 0]
      ],
      s,
      1
    );
    for (const x of [-2.6, 2.6]) {
      kv(g, x, 0, 0, 0.6, 0.22, 0.92, zatek('#918c80', { s: s + x, low: 0.3 }), { b: 0.04 });
      for (const z of [-0.28, 0.28]) nos(g, [x, 0.15, z * 1.2], [x, 2.1, z], 0.16, 0.16, zatek('#8a857a', { s: s + x + z, f: 1.6 }), { n: 4 });
      nos(g, [x, 2.05, -0.48], [x, 2.05, 0.48], 0.24, 0.14, RZ2, { n: 2 });
      nos(g, [x, 0.5, -0.33], [x, 1.6, 0.3], 0.05, 0.05, RZ2, { cap: false });
      // vzpěry ke svislé části
      for (const z of [-0.42, 0.42]) nos(g, [x, 2.1, z], [Math.sign(x) * 1.6, 4.3, z], 0.07, 0.07, RZ2, { cap: false });
    }
    for (const z of [-0.42, 0.42]) nos(g, [-1.62, 4.28, z], [1.62, 4.28, z], 0.08, 0.12, RZ2, { n: 3 });
    for (const x of [-1.2, 0, 1.2]) nos(g, [x, 4.26, -0.46], [x, 4.26, 0.46], 0.1, 0.1, RZ2, { cap: false });
    if (SEZ.snih > 0.3) {
      rampouchy(g, r, [-1.9, 4.27, 0.3], [1.9, 4.27, 0.3], 20, 0.72);
      rampouchy(g, r, [-1.9, 4.27, -0.3], [1.9, 4.27, -0.3], 18, 0.72);
      for (const x of [-2.78, 2.78]) rampouchy(g, r, [x - 0.18, 2.14, 0.22], [x + 0.18, 2.14, 0.22], 4, 0.5);
    }
    g.pop();
    // cedulka s výškou průjezdu
    g.push()
      .t(0.5, 4.02, 0.7)
      .ry(PI / 2)
      .rz(0.05);
    kv(g, 0, 0, 0, 0.62, 0.36, 0.03, worn('#c99a34', 0.25, { s, f: 4 }), { b: 0.01 });
    (g.t(0, 0.08, 0.022), napis(g, '3-5', 0.2, '#1a1512', { t: 0.045 }));
    g.pop();
  },
  sobi_sane(g, r) {
    const s = r.f(0, 40),
      D = drev('#a07c52', s, 0.45),
      KO =
        (c: Cl, k: number) =>
        (p: V3): C3 =>
          dk(c, 0.62 + 0.75 * nz2(p[0] * 5 + s + k, p[1] * 5, p[2] * 5));
    // lehké vysoké saně: ohnuté skluznice, šikmé nohy
    for (const z of [-0.38, 0.38]) {
      pipe(
        g,
        crv(
          [
            [-1.3, 0.05, z],
            [-0.4, 0.04, z],
            [0.75, 0.04, z],
            [1.16, 0.14, z * 0.97],
            [1.42, 0.44, z * 0.88],
            [1.3, 0.72, z * 0.8]
          ],
          14
        ),
        0.04,
        D,
        { seg: 6, cap: true }
      );
      for (const x of [-1.0, -0.4, 0.2, 0.75]) nos(g, [x + 0.06, 0.05, z], [x - 0.06, 0.6, z * 0.66], 0.055, 0.055, D, { cap: false });
      nos(g, [-1.2, 0.6, z * 0.67], [1.3, 0.72, z * 0.74], 0.055, 0.055, D, { n: 4 });
    }
    for (let i = 0; i < 6; i++)
      nos(g, [-1.1 + i * 0.42, 0.62 + i * 0.015, -0.32], [-1.1 + i * 0.42, 0.62 + i * 0.015, 0.32], 0.09, 0.03, D, { cap: false });
    // kožešiny přes sedák, visí přes bok
    for (const [x0, x1, c, k, y, dz] of [
      [-1.05, 0.25, '#8f8778', 0, 0.7, 0.46],
      [-0.75, 0.05, '#d3cab8', 4, 0.76, 0.42],
      [0.05, 0.95, '#6d5a48', 7, 0.7, 0.44]
    ] as [number, number, Cl, number, number, number][])
      patch(
        g,
        7,
        10,
        (u, v) => {
          const z = (0.5 - v) * 2 * dz,
            q = Math.abs(z),
            x = lp(x0, x1, u) + 0.05 * Math.sin(v * 9 + k),
            y1 = y + 0.05 * nz(x * 4, z * 5, k);
          return [x, q > 0.3 ? y1 - (q - 0.3) * 1.9 - 0.06 * nz(u * 8, k) : y1, Math.sign(z) * Math.min(q, 0.3 + (q - 0.3) * 0.45)];
        },
        KO(c, k),
        { both: true, j: 0.12 }
      );
    // opěradlo s lidovým vzorem
    g.push().t(-1.08, 0.66, 0).rz(0.22);
    for (const z of [-0.3, 0.3]) nos(g, [0, 0, z], [0, 0.55, z], 0.05, 0.05, D);
    g.push()
      .ry(PI / 2)
      .t(0, 0.1, 0.03);
    const VZ = (i: number, k: number): Cl => {
      const a = Math.abs((i % 6) - 2.5) + Math.abs(k - 3.5);
      return k == 0 || k == 7 ? '#e2dac4' : a < 1.2 ? '#e2dac4' : a < 2.3 ? '#1d2c3c' : a < 3.3 ? '#2f9c9a' : '#b02a1c';
    };
    tiles(g, 12, 8, (u, v) => [-0.32 + u * 0.64, v * 0.42, 0], VZ, { both: true, merge: true });
    g.pop();
    g.pop();
    // paroží přivázané vpředu na nákladu
    for (const q of [-1, 1]) {
      const P = (t: number): V3 => [0.52 - 0.3 * Math.sin(t * 2.6), 0.78 + t * 0.82, q * (0.05 + 0.42 * Math.sin(t * 2.3))];
      pipe(
        g,
        Array.from({ length: 8 }, (_, i) => P(i / 7)),
        [0.042, 0.038, 0.036, 0.033, 0.03, 0.026, 0.02, 0.008],
        '#d9ccb0',
        { seg: 5 }
      );
      for (const [t, dx, dy] of [
        [0.12, 0.32, 0.12],
        [0.45, -0.22, 0.2],
        [0.68, -0.2, 0.22],
        [0.84, 0.12, 0.2]
      ] as V3[]) {
        const p = P(t);
        pipe(g, [p, add(p, [dx * 0.6, dy * 0.5, q * 0.03]), add(p, [dx, dy, q * 0.02])], [0.026, 0.02, 0.005], '#d9ccb0', { seg: 4 });
      }
    }
    kv(g, 0.52, 0.74, 0, 0.18, 0.12, 0.2, '#8f7c62', { b: 0.03 });
    // postroj s červenými střapci
    pipe(
      g,
      crv(
        [
          [1.3, 0.7, -0.28],
          [1.42, 0.4, 0.0],
          [1.34, 0.03, 0.2],
          [1.0, 0.025, 0.42],
          [0.6, 0.025, 0.45]
        ],
        12
      ),
      0.02,
      '#5a3a26',
      { seg: 4 }
    );
    for (const [x, y, z] of [
      [1.3, 0.72, -0.3],
      [1.3, 0.72, 0.3],
      [-1.02, 1.2, 0.3]
    ])
      for (let k = 0; k < 3; k++)
        t3(g, [x - 0.02 + k * 0.02, y, z + 0.03], [x - 0.05 + k * 0.05, y - 0.22, z + 0.05], [x + 0.02 + k * 0.02, y, z + 0.03], '#b02a1c');
  },
  ledove_bloky(g, r, o) {
    const s = r.f(0, 40),
      // v teple leží zbytek ledu pod pilinami a kape do vany
      taje = o.txt !== 'netaje' && !jeSnih() && !SEZ.mrzne,
      // kvádr říčního ledu: průsvitně modrý, hrany bílé, uvnitř praskliny
      led = (w: number, h: number, d: number, k: number) => {
        const c = (p: V3): C3 =>
          mx(
            mx('#5fa6c6', '#b9e2ef', sst(0.0, 1.0, p[1] / h) * 0.75 + 0.35 * nz2(p[0] * 3 + s + k, p[1] * 3, p[2] * 3)),
            '#e4f2f6',
            0.5 * sst(0.62, 0.8, nz2(p[0] * 5 + k, p[1] * 5, p[2] * 5 + s))
          );
        for (let S = 0; S < 4; S++)
          strana(g, w, d, S, g => {
            const L = S % 2 ? d : w;
            pn(
              g,
              [-L / 2 + 0.02, 0, 0],
              [L / 2 - 0.02, 0, 0],
              [L / 2 - 0.02, h - 0.02, 0],
              [-L / 2 + 0.02, h - 0.02, 0],
              3,
              4,
              p => dk(c([p[0] + S * 3, p[1], p[2]]), S % 2 ? 0.85 : 1),
              { e: -0.95, j: 0.02 }
            );
            for (let i = 0; i < 2; i++) {
              const x = r.f(-L * 0.3, L * 0.3),
                y = r.f(h * 0.2, h * 0.7);
              pas(g, [x, y], [x + r.f(-0.12, 0.12), y + r.f(0.1, 0.24)], 0.012, 0.004, '#eaf6fa');
            }
          });
        kv(g, 0, h - 0.025, 0, w - 0.005, 0.025, d - 0.005, '#d7ecf2', { b: 0.012, e: -0.9 });
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            nos(g, [(x * (w - 0.02)) / 2, 0, (z * (d - 0.02)) / 2], [(x * (w - 0.02)) / 2, h, (z * (d - 0.02)) / 2], 0.03, 0.03, '#dff0f5', {
              e: -0.8,
              cap: false
            });
      };
    for (const [x, y, z, a, w, h, d, k] of taje
      ? [
          [-0.5, 0.1, -0.12, 0.05, 0.56, 0.3, 0.5, 1],
          [0.08, 0.1, -0.14, -0.1, 0.5, 0.24, 0.46, 2]
        ]
      : [
          [-0.62, 0, -0.1, 0.05, 0.62, 0.52, 0.66, 1],
          [0.06, 0, -0.12, -0.06, 0.6, 0.5, 0.62, 2],
          [-0.34, 0.52, -0.12, 0.12, 0.66, 0.5, 0.56, 3],
          [0.7, 0, -0.1, 0.16, 0.46, 0.86, 0.5, 4]
        ])
      (g.push().t(x, y, z).ry(a), led(w, h, d, k), g.pop());
    if (taje) {
      // rošt z prken, piliny, mokrý pytel přes led a plechová vana s vodou
      for (let i = 0; i < 3; i++) kv(g, -0.2, 0, -0.36 + i * 0.24, 1.36, 0.09, 0.12, '#7a6246', { b: 0.01 });
      for (const [x, z, R, h] of [
        [-0.78, -0.1, 0.24, 0.2],
        [-0.22, -0.34, 0.34, 0.26],
        [-0.2, 0.16, 0.26, 0.15],
        [0.32, -0.2, 0.2, 0.17]
      ])
        (g.push().t(x, 0.04, z),
          mound(g, R, R * 0.8, h, (p: V3) => mx('#c8a56a', '#a37f4c', nz(p[0] * 14 + s, p[1] * 14, p[2] * 14)), { s: s + x }),
          g.pop());
      g.push().t(-0.5, 0.4, -0.12).ry(0.05);
      patch(
        g,
        8,
        6,
        (u, v) => {
          const X = (u - 0.5) * 0.7,
            Z = (v - 0.5) * 0.62,
            kr = Math.max(Math.abs(X) - 0.28, Math.abs(Z) - 0.25, 0);
          return [X, 0.014 - kr * 2.6 + 0.012 * nz(X * 9 + s, Z * 9), Z];
        },
        (p: V3) => mx('#7d7050', '#5a5038', nz(p[0] * 20, p[1] * 20, p[2] * 20)),
        { flat: true }
      );
      g.pop();
      g.push().t(0.66, 0, 0.02);
      rot(
        g,
        [
          [0.25, 0],
          [0.3, 0.02],
          [0.34, 0.26],
          [0.36, 0.27],
          [0.355, 0.285],
          [0.33, 0.27]
        ],
        worn('#8d979a', 0.3, { s }),
        { seg: 14, e: -0.4 }
      );
      g.push()
        .t(0, 0.2, 0)
        .rx(-PI / 2);
      disc(g, 0.32, '#4a6470', { seg: 14, e: -0.95 });
      g.pop();
      g.pop();
      return;
    }
    // kleště na led a pěchovák opřené vpředu
    g.push().t(0.2, 0, 0.42).rx(-0.32).rz(0.1);
    nos(g, [0, 0, 0], [0, 1.02, 0], 0.04, 0.04, '#a07c50', { n: 2 });
    kv(g, 0, 0, 0, 0.09, 0.2, 0.03, KOV, { b: 0.01, e: -0.5 });
    g.pop();
    for (const q of [-1, 1])
      pipe(
        g,
        crv(
          [
            [-0.5 + q * 0.05, 1.24, 0.1],
            [-0.5 + q * 0.12, 1.16, 0.14],
            [-0.5 - q * 0.05, 1.06, 0.16],
            [-0.5 - q * 0.2, 0.86, 0.17],
            [-0.5 - q * 0.13, 0.74, 0.17]
          ],
          8
        ),
        0.02,
        '#3a3633',
        { seg: 4, e: -0.4 }
      );
    for (let i = 0; i < 10; i++)
      (g
        .push()
        .t(r.f(-0.9, 0.85), 0, r.f(0.28, 0.44))
        .ry(r() * 3),
        chunk(g, r.f(0.05, 0.13), r.f(0.04, 0.1), r.f(0.05, 0.1), '#b5d8e4', r),
        g.pop());
  },
  // ——— dálný východ ———
  kontejnery(g, r) {
    const s = r.f(0, 40),
      W = 2.36,
      H = 2.36,
      box = (c: Cl, k: number, otev: boolean, L = 5.8) => {
        const BA = worn(c, 0.4, { s: s + k, f: 1.1, low: 0.4 }),
          RA = worn(dk(c, 0.75), 0.4, { s: s + k + 3, f: 2 });
        for (const S of [0, 2])
          strana(g, L, W, S, g => g.at(0, 0.16, -0.05, g => vlnity(g, L - 0.24, H - 0.32, BA, { krok: 0.29, hl: 0.035, nv: 3, tab: 1.2, s: k + S })));
        strana(g, L, W, 3, g => g.at(0, 0.16, -0.05, g => vlnity(g, W - 0.24, H - 0.32, BA, { krok: 0.29, hl: 0.035, nv: 2, tab: 1.2, s: k })));
        pn(
          g,
          [-L / 2 + 0.1, H - 0.03, W / 2 - 0.1],
          [L / 2 - 0.1, H - 0.03, W / 2 - 0.1],
          [L / 2 - 0.1, H - 0.03, -W / 2 + 0.1],
          [-L / 2 + 0.1, H - 0.03, -W / 2 + 0.1],
          10,
          4,
          BA
        );
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            nos(g, [x * (L / 2 - 0.07), 0, z * (W / 2 - 0.07)], [x * (L / 2 - 0.07), H, z * (W / 2 - 0.07)], 0.14, 0.14, RA, { n: 2 });
            for (const y of [0, H - 0.13]) kv(g, x * (L / 2 - 0.08), y, z * (W / 2 - 0.08), 0.17, 0.13, 0.17, '#3a3633', { plain: true });
          }
        for (const y of [0.08, H - 0.07]) {
          for (const z of [-1, 1]) nos(g, [-L / 2, y, z * (W / 2 - 0.05)], [L / 2, y, z * (W / 2 - 0.05)], 0.1, 0.16, RA, { n: 4, cap: false });
          for (const x of [-1, 1]) nos(g, [x * (L / 2 - 0.05), y, -W / 2], [x * (L / 2 - 0.05), y, W / 2], 0.1, 0.16, RA, { cap: false });
        }
        // čelo s vraty na +X
        strana(g, L, W, 1, g => {
          const list = (x0: number, x1: number, f: CF) => {
            pn(g, [x0, 0.16, 0], [x1, 0.16, 0], [x1, H - 0.15, 0], [x0, H - 0.15, 0], 2, 4, f, { both: true });
            for (const t of [0.28, 0.72])
              nos(g, [lp(x0, x1, t), 0.14, 0.05], [lp(x0, x1, t), H - 0.13, 0.05], 0.045, 0.045, '#8f8d84', { cap: false });
            nos(g, [lp(x0, x1, 0.28), 0.95, 0.07], [lp(x0, x1, 0.8), 0.95, 0.07], 0.03, 0.05, '#8f8d84');
          };
          if (!otev) (list(-W / 2 + 0.14, -0.02, BA), list(0.02, W / 2 - 0.14, BA));
          else {
            // otevřená vrata: tma, v ní bedny
            q4(
              g,
              [-W / 2 + 0.12, 0.14, -0.9],
              [W / 2 - 0.12, 0.14, -0.9],
              [W / 2 - 0.12, H - 0.14, -0.9],
              [-W / 2 + 0.12, H - 0.14, -0.9],
              '#0c0b0a'
            );
            q4(
              g,
              [-W / 2 + 0.12, 0.14, 0],
              [W / 2 - 0.12, 0.14, 0],
              [W / 2 - 0.12, 0.14, -0.9],
              [-W / 2 + 0.12, 0.14, -0.9],
              '#4a3a2a',
              '#4a3a2a',
              '#14100d',
              '#14100d'
            );
            for (const q of [-1, 1])
              q4(
                g,
                [q * (W / 2 - 0.12), 0.14, -0.9],
                [q * (W / 2 - 0.12), 0.14, 0],
                [q * (W / 2 - 0.12), H - 0.14, 0],
                [q * (W / 2 - 0.12), H - 0.14, -0.9],
                '#14100d',
                dk(c, 0.4),
                dk(c, 0.4),
                '#14100d'
              );
            kv(g, -0.45, 0.15, -0.42, 0.8, 0.62, 0.7, dk('#a5834f', 0.8), { b: 0.02 });
            kv(g, -0.5, 0.78, -0.5, 0.6, 0.45, 0.5, dk('#8f7750', 0.75), { b: 0.02 });
            kv(g, 0.5, 0.15, -0.35, 0.62, 0.45, 0.6, dk('#7d8a6a', 0.7), { b: 0.02 });
            (g
              .push()
              .t(-W / 2 - 0.05, 0, 0.02)
              .ry(-4.6),
              list(0, W / 2 - 0.12, BA),
              g.pop());
            (g
              .push()
              .t(W / 2 - 0.1, 0, 0.02)
              .ry(1.6),
              list(-W / 2 + 0.12, 0, BA),
              g.pop());
          }
        });
        strana(
          g,
          L,
          W,
          0,
          g => (g.push().t(k ? -1.1 : -1.55, 1.35, 0.01), napis(g, k ? '2047' : '513', 0.5, '#d9d2bd', { t: 0.09, gap: 1.6 }), g.pop())
        );
      };
    (g.push().t(-0.02, 0, -0.1), box('#2f6f7c', 0, false), g.pop());
    // horní stojí nakřivo a přečnívá
    (g
      .push()
      .t(-0.5, H + 0.01, -0.02)
      .ry(0.07)
      .rz(0.01),
      box('#b04a24', 9, true, 4.7),
      g.pop());
    // trámky pod spodním, lano
    for (const x of [-2.2, 2.2]) kv(g, x, 0, 1.18, 0.2, 0.1, 0.4, '#5e4c38', { plain: true });
    pipe(
      g,
      crv(
        [
          [-2.75, 4.8, 1.0],
          [-2.7, 4.7, 1.32],
          [-2.72, 3.2, 1.3],
          [-2.6, 1.6, 1.28],
          [-2.5, 0.05, 1.36],
          [-2.0, 0.03, 1.42]
        ],
        14
      ),
      0.03,
      '#a5915f',
      { seg: 4 }
    );
  },
  site(g, r) {
    const s = r.f(0, 40),
      D = drev('#8b8172', s, 0.5),
      BA: Cl[] = ['#2f9c9a', '#d9752a', '#2f9c9a', '#d9c26a', '#d9752a'];
    for (const x of [-1.35, 0.05, 1.35])
      klada(g, [x, 0, r.f(-0.1, 0.0)], [x + r.f(-0.05, 0.05), x == 0.05 ? 1.98 : 1.86, -0.05], 0.055, s + x, { seg: 6, n: 2, kura: '#7a6c58' });
    pipe(
      g,
      [
        [-1.47, 1.72, 0.03],
        [0.05, 1.78, 0.03],
        [1.47, 1.7, 0.03]
      ],
      0.04,
      D,
      { seg: 6 }
    );
    // síť: řídká oka, prověšená mezi kůly, dole se sbírá na zem; vpravo velká díra
    const nx = 26,
      ny = 13,
      F = (i: number, k: number): V3 => {
        const u = i / nx,
          v = k / ny,
          x = -1.4 + u * 2.8,
          pr = 0.16 * Math.sin(u * TAU) ** 2,
          y = 1.72 - pr * (1 - v) - v * (1.62 - pr * 0.5);
        return [x + 0.03 * Math.sin(v * 7 + i), Math.max(0.04, y), 0.05 + 0.1 * Math.sin(u * 13 + s) * v + 0.34 * v ** 2.2];
      },
      dira = (i: number, k: number) => Math.hypot((i - 19) / 3.6, (k - 6) / 3) < 1 + 0.3 * nz(i * 0.9, k * 0.9, s) || (i < 3 && k > 9);
    const nit = (a: V3, b: V3, c: Cl) => {
      const d = nrm(sub(b, a)),
        n = nrm(crs([0.7, 0.4, 0.7], d)),
        w = 0.0085;
      q4(g, add(a, n, -w), add(b, n, -w), add(b, n, w), add(a, n, w), c);
    };
    for (let k = 0; k <= ny; k++)
      for (let i = 0; i <= nx; i++) {
        if (dira(i, k)) continue;
        const c = dk('#5f7f74', 0.8 + 0.5 * nz(i * 0.7, k * 0.7, s));
        if (i < nx && k < ny && !dira(i + 1, k + 1)) nit(F(i, k), F(i + 1, k + 1), c);
        if (i > 0 && k < ny && !dira(i - 1, k + 1)) nit(F(i, k), F(i - 1, k + 1), c);
      }
    // plováky podél horního lana a na zemi
    for (let i = 0; i < 8; i++) {
      const p = F(i * 3.6 + 0.4, 0);
      g.push().t(p[0], p[1] - 0.07, p[2] + 0.05);
      blob(g, 0.075, 0.075, 0.075, BA[i % 5], { seg: 8, n: 5 });
      g.pop();
    }
    for (const [x, z, R, c] of [
      [-0.95, 0.3, 0.17, '#2f9c9a'],
      [-0.62, 0.36, 0.11, '#d9752a'],
      [0.85, 0.28, 0.14, '#d9752a']
    ] as [number, number, number, Cl][]) {
      g.push().t(x, R, z);
      patch(
        g,
        10,
        6,
        (u, v) => {
          const a = -u * TAU,
            b = (v - 0.5) * PI;
          return [Math.cos(b) * Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * Math.sin(a) * R];
        },
        p => mx(c, '#dff2ee', sst(0.5, 1, p[1] / R) * 0.5),
        { wrap: true, e: -0.95 }
      );
      const Q = Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * TAU) * R * 1.03, 0, Math.sin((i / 10) * TAU) * R * 1.03] as V3);
      (g.rz(0.5), pipe(g, Q, 0.012, '#a5915f', { seg: 3 }), g.rx(PI / 2), pipe(g, Q, 0.012, '#a5915f', { seg: 3 }));
      g.pop();
    }
    // smotek sítě s lanem
    (g.push().t(1.02, 0, -0.18),
      mound(g, 0.4, 0.26, 0.3, p => dk('#4d6a60', 0.55 + 0.9 * nz(p[0] * 14 + s, p[1] * 14, p[2] * 14)), { s, seg: 12, n: 4 }),
      g.pop());
  },
  lodka(g, r) {
    const s = r.f(0, 40),
      L = 1.86,
      VN = (p: V3): C3 =>
        p[1] > 0.42 ? worn('#d3c9ae', 0.3, { s: s + 3, f: 2.6, rust: '#7d6245' })(p) : worn('#2f8688', 0.36, { s, f: 2.2, rust: '#7d6245' })(p),
      UV = (p: V3): C3 => dk('#8a7354', 0.62 + 0.5 * nz(p[0] * 1.5 + s, Math.floor((p[1] + Math.abs(p[2])) / 0.1) * 2.7));
    // trup nakloněný na bok: dvojitá stěna, kýl, zrcadlo na zádi
    g.push().t(-0.05, 0.14, 0.0).ry(0.06).rx(0.3);
    const hw = (u: number) => 0.74 * Math.max(0, Math.sin(lp(0.66, PI, u))) ** 0.72 + 0.004,
      H = (u: number) => 0.52 + 0.24 * sst(0.55, 1, u) + 0.05 * sst(0.2, 0, u),
      F = (u: number, a: number, k: number): V3 => {
        const w = hw(u),
          h = H(u),
          c = Math.cos(a),
          t = Math.sin(a);
        return [
          -L + u * 2 * L,
          h * (1 - Math.abs(t) ** 0.8) * 1 + (1 - Math.abs(c)) * 0 + (1 - k) * 0.04,
          Math.sign(c) * Math.abs(c) ** 0.72 * w * k
        ];
      };
    const n = 12,
      m = 10,
      dir = (i: number, k: number) => i > 3 && i < 6 && (k == 7 || (k == 8 && i == 4));
    // průřez: a od 0 (pravý bok nahoře) přes kýl k PI (levý bok nahoře)
    const G = (u: number, v: number, k: number) => F(u, v * PI, k);
    patch(g, n, m, (u, v) => G(u, v, 1), VN, { hole: dir });
    patch(
      g,
      n,
      m,
      (u, v) => {
        const p = G(u, v, 0.94);
        p[1] += 0.03;
        return p;
      },
      UV,
      { flip: true, hole: dir }
    );
    for (const v of [0, 1])
      pipe(
        g,
        Array.from({ length: n + 1 }, (_, i) => add(G(i / n, v, 1), [0, 0.01, 0])),
        0.035,
        drev('#a07c50', s),
        { seg: 5 }
      );
    // zrcadlo, kýl, lavičky
    {
      const P = Array.from({ length: 9 }, (_, i) => G(0, i / 8, 0.99)),
        M: V3 = [-L, 0.34, 0];
      for (let i = 0; i < 8; i++)
        (t3(g, M, P[i + 1], P[i], VN(M), VN(P[i + 1]), VN(P[i])),
          t3(g, add(M, [0.03, 0, 0]), add(P[i], [0.03, 0, 0]), add(P[i + 1], [0.03, 0, 0]), '#6f5a42'));
    }
    pipe(
      g,
      [
        [-L, -0.01, 0],
        [0.6, -0.02, 0],
        [1.5, 0.12, 0],
        [L, 0.74, 0]
      ],
      [0.03, 0.03, 0.035, 0.04],
      '#5a4632',
      { seg: 5 }
    );
    for (const [u, w] of [
      [0.24, 0.24],
      [0.52, 0.22],
      [0.8, 0.2]
    ]) {
      const z = hw(u) * 0.9;
      kv(g, -L + u * 2 * L, H(u) * 0.62, 0, w, 0.04, z * 1.86, drev('#a58a62', s + u), { b: 0.01 });
    }
    // voda na dně, v mrazu zamrzlá
    if (SEZ.mrzne)
      q4(g, [-1.3, 0.13, 0.3], [0.7, 0.13, 0.3], [0.7, 0.13, -0.28], [-1.3, 0.13, -0.28], '#7fa3b0', '#8fb4c0', '#a9c8d2', '#8fb4c0', -0.95);
    else q4(g, [-1.3, 0.13, 0.3], [0.7, 0.13, 0.3], [0.7, 0.13, -0.28], [-1.3, 0.13, -0.28], '#2c4240', '#35504c', '#46625c', '#35504c', -0.95);
    // jedno veslo uvnitř, druhé opřené přes bok
    nos(g, [-1.1, 0.42, -0.12], [1.15, 0.5, 0.18], 0.045, 0.045, '#c09a62', { n: 3 });
    kv(g, 1.3, 0.48, 0.2, 0.42, 0.03, 0.15, '#c8553a', { ry: -0.13, b: 0.01 });
    g.pop();
    nos(g, [-1.5, 0.05, 0.9], [0.35, 0.72, 0.62], 0.045, 0.045, '#c09a62', { n: 3 });
    (g.push().t(-1.62, 0.03, 0.9).ry(0.15).rz(0.32), kv(g, 0, 0, 0, 0.44, 0.03, 0.14, '#c8553a', { b: 0.01 }), g.pop());
    // lano s kotevním kolíkem, dvě polena pod kýlem
    pipe(
      g,
      crv(
        [
          [1.72, 0.85, 0.12],
          [1.84, 0.4, 0.4],
          [1.72, 0.03, 0.66],
          [1.3, 0.03, 0.78],
          [1.05, 0.03, 0.6]
        ],
        12
      ),
      0.022,
      '#c2ab7c',
      { seg: 4 }
    );
    for (const x of [-0.9, 0.75]) klada(g, [x, 0.09, -0.62], [x + 0.05, 0.09, 0.62], 0.09, s + x, { seg: 7, n: 1 });
  },
  majak(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      BI = zatek('#d8d1c0', { s, k: 0.5, spina: '#7a5236', low: 0.6 }),
      CE = (p: V3): C3 => {
        const k = nz2(p[0] * 1.3 + s, p[1] * 0.9, p[2] * 1.3);
        return mx(dk('#b02a1c', 0.8 + 0.4 * k), '#cfc6b2', 0.75 * sst(0.63, 0.7, k));
      },
      OC = worn('#3a4a44', 0.4, { s, f: 2.4 }),
      RR = (y: number) => lp(1.42, 0.92, sst(0.6, 10.6, y) * 0.6 + ((y - 0.6) / 10) * 0.4);
    // skaliska u paty
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU + 0.2,
        q = r.f(1.45, 1.62);
      if (i == 2) continue;
      (g.push().t(Math.cos(a) * q, 0, Math.sin(a) * q), stone(g, r, r.f(0.45, 0.72), r.f(0.35, 0.75), r.f(0.4, 0.6), '#6d6a66'), g.pop());
    }
    rot(
      g,
      [
        [1.62, 0],
        [1.58, 0.5],
        [1.45, 0.62]
      ],
      zatek('#837f76', { s, low: 0.4 }),
      { seg: 18 }
    );
    // věž s pruhy
    const Y = [0.6, 2.55, 2.56, 4.5, 4.51, 6.45, 6.46, 8.4, 8.41, 10.4];
    rot(
      g,
      Y.map(y => [RR(y), y] as V2),
      p => {
        const k = Math.floor((p[1] - 0.595) / 1.953);
        return k % 2 ? CE(p) : BI(p);
      },
      { seg: 20 }
    );
    // dveře, okna po výšce, prasklina
    g.push().t(0, 0.6, RR(1.4) - 0.02);
    kv(g, 0, 0, -0.1, 0.86, 1.62, 0.26, '#837f76', { b: 0.03 });
    kv(g, 0, 0.02, 0.0, 0.62, 1.42, 0.17, worn('#3d6b6a', 0.3, { s, f: 4 }), { b: 0.02 });
    kv(g, 0, -0.32, 0.22, 0.9, 0.3, 0.5, '#7a766b', { b: 0.03 });
    g.pop();
    svitidlo(g, 0.0, 2.42, RR(2.4) + 0.12, 0.09, '#ffb45c', on);
    for (const [y, a] of [
      [3.6, 1.2],
      [5.6, 0.35],
      [7.5, 1.1],
      [9.2, 0.5]
    ]) {
      (g
        .push()
        .ry(PI / 2 - a)
        .t(0, y, RR(y) - 0.015),
        kv(g, 0, -0.06, 0, 0.52, 0.76, 0.07, '#837f76', { b: 0.02 }),
        g.t(0, 0, 0.04),
        okno(g, r, 0.32, 0.56, { sv: on && y < 8, nx: 1, ny: 2, hl: 0.0, t: 0.05, parapet: null }),
        g.pop());
    }
    // ochoz a lucerna
    g.push().t(0, 10.4, 0);
    rot(
      g,
      [
        [0.92, 0],
        [1.1, 0.16],
        [1.42, 0.34],
        [1.42, 0.46],
        [0, 0.46]
      ],
      OC,
      { seg: 18 }
    );
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU,
        b = ((i + 1) / 18) * TAU,
        P = (w: number, h: number): V3 => [Math.cos(w) * 1.35, 0.46 + h, Math.sin(w) * 1.35];
      if (i % 2 == 0) nos(g, P(a, 0), P(a, 0.72), 0.045, 0.045, OC, { cap: false });
      if (i == 5) continue;
      for (const h of [0.38, 0.72]) nos(g, P(a, h), P(b, h), 0.04, 0.04, OC, { cap: false });
    }
    rot(
      g,
      [
        [0.78, 0.46],
        [0.78, 0.86],
        [0.84, 0.88],
        [0.84, 0.96],
        [0.7, 0.97]
      ],
      CE,
      { seg: 12, flat: true }
    );
    // skla lucerny a svítící čočka
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        b = ((i + 1) / 12) * TAU,
        P = (w: number, h: number): V3 => [Math.cos(w) * 0.74, h, Math.sin(w) * 0.74];
      nos(g, P(a, 0.95), P(a, 2.05), 0.06, 0.06, OC, { cap: false });
      nos(g, P(a, 1.5), P(b, 1.5), 0.04, 0.04, OC, { cap: false });
    }
    {
      const [c, e] = zar('#ffd89a', 0.95);
      rot(
        g,
        [
          [0.2, 0.97],
          [0.34, 1.15],
          [0.42, 1.5],
          [0.34, 1.85],
          [0.2, 2.0],
          [0, 2.02]
        ],
        p => (on ? dk(c, 0.75 + 0.25 * Math.cos(p[1] * 40)) : dk('#8fa7a5', 0.8)),
        { seg: 12, e: on ? e : -0.9 }
      );
    }
    rot(
      g,
      [
        [0.98, 2.03],
        [0.98, 2.13],
        [0.74, 2.45],
        [0.36, 2.78],
        [0.14, 2.92],
        [0.14, 3.05],
        [0.2, 3.14],
        [0.14, 3.24],
        [0, 3.28]
      ],
      CE,
      { seg: 16 }
    );
    rot(
      g,
      [
        [0.96, 2.04],
        [0, 2.1]
      ],
      '#241d18',
      { seg: 12, flip: true }
    );
    nos(g, [0, 3.2, 0], [0, 3.6, 0], 0.035, 0.035, TM);
    g.pop();
  },
  // ——— jih ———
  altan(g, r, o) {
    const s = r.f(0, 40),
      BI = zatek('#ddd5c2', { s, k: 0.5, spina: '#8a7458', low: 0.5 }),
      TY = (p: V3): C3 => {
        const k = nz2(p[0] * 1.1 + s, p[1] * 1.4, p[2] * 1.1);
        return mx(dk('#3f8f86', 0.75 + 0.5 * k), '#7d4a2c', 0.85 * sst(0.58, 0.7, nz2(p[0] * 1.6 + 7, p[1] * 0.8, p[2] * 1.6 + s)));
      },
      N = 8,
      U = (i: number) => (i / N) * TAU + TAU / 16,
      P = (i: number, q: number, y: number): V3 => [Math.cos(U(i)) * q, y, Math.sin(U(i)) * q];
    // osmiboká podesta se dvěma stupni
    for (const [q, y0, y1] of [
      [2.12, 0, 0.17],
      [1.96, 0.17, 0.36]
    ])
      rot(
        g,
        [
          [q, y0],
          [q, y1],
          [0, y1]
        ],
        zatek('#a59d8c', { s: s + y0 * 9, low: 0.2 }),
        { seg: N, a0: TAU / 16, a1: TAU / 16 + TAU, flat: true }
      );
    // sloupy: jeden zlomený, z jiného opadala omítka
    for (let i = 0; i < N; i++) {
      const [x, , z] = P(i, 1.62, 0),
        zl = i == 0;
      g.push().t(x, 0.36, z);
      kv(g, 0, 0, 0, 0.38, 0.16, 0.38, BI, { b: 0.03 });
      if (zl) {
        rot(
          g,
          [
            [0.15, 0.16],
            [0.14, 0.55],
            [0.135, 0.9]
          ],
          BI,
          { seg: 9 }
        );
        (g.push().t(0, 0.88, 0),
          rot(
            g,
            [
              [0.135, 0],
              [0.09, 0.12],
              [0, 0.05]
            ],
            '#9a5a40',
            { seg: 9 }
          ),
          g.pop(),
          pipe(
            g,
            [
              [0, 0.9, 0],
              [0.03, 1.12, 0.02]
            ],
            0.014,
            RUST2B,
            { seg: 3 }
          ));
      } else {
        rot(
          g,
          [
            [0.15, 0.16],
            [0.155, 0.9],
            [0.125, 2.05]
          ],
          p => (i == 2 && nz2(p[1] * 3 + s, p[0] * 7, p[2] * 7) > 0.5 ? C('#9a5a40') : BI(p)),
          { seg: 9 }
        );
        kv(g, 0, 2.03, 0, 0.27, 0.08, 0.27, BI, { b: 0.02 });
        kv(g, 0, 2.11, 0, 0.36, 0.1, 0.36, BI, { b: 0.03 });
      }
      g.pop();
    }
    // spadlý kus sloupu před altánem
    {
      const [x, , z] = P(0, 1.6, 0);
      g.push()
        .t(x - 0.35, 0.5, z + 0.15)
        .ry(0.55);
      valec(g, [-0.55, 0, 0], [0.5, 0.0, 0], 0.13, BI, 9);
      g.pop();
    }
    // římsa
    for (let i = 0; i < N; i++) {
      nos(g, P(i, 1.64, 2.7), P(i + 1, 1.64, 2.7), 0.26, 0.28, BI, { n: 3, cap: false });
      nos(g, P(i, 1.8, 2.88), P(i + 1, 1.8, 2.88), 0.16, 0.12, BI, { n: 3, cap: false });
    }
    // střecha: osm zakřivených polí, dvě propadlá, žebra zůstala
    const RK: V2[] = [
      [2.12, 2.86],
      [1.72, 3.12],
      [1.2, 3.62],
      [0.7, 4.0],
      [0.28, 4.22]
    ];
    patch(
      g,
      N * 2,
      4,
      (u, v) => {
        const w = u * N,
          i = Math.floor(w),
          a = P(-i, 1, 0),
          b = P(-i - 1, 1, 0),
          t = w - i,
          [q, y] = RK[Math.round(v * 4)],
          dk2 = lp(1, 1, t);
        return [lp(a[0], b[0], t) * q * dk2, y, lp(a[2], b[2], t) * q * dk2];
      },
      TY,
      { wrap: true, flat: true, both: true, j: 0.07, hole: (i, k) => (i == 14 && (k == 1 || k == 2)) || (i == 15 && k == 1) || (i == 11 && k == 0) }
    );
    for (let i = 0; i < N; i++)
      for (let k = 0; k < 4; k++)
        nos(g, P(i, RK[k][0] * 1.005, RK[k][1] + 0.02), P(i, RK[k + 1][0] * 1.005, RK[k + 1][1] + 0.02), 0.06, 0.05, '#2c5f5a', { cap: false });
    rot(
      g,
      [
        [0.3, 4.18],
        [0.3, 4.34],
        [0.12, 4.42],
        [0.08, 4.55],
        [0.17, 4.66],
        [0.17, 4.76],
        [0.05, 4.86],
        [0.015, 5.1],
        [0, 5.12]
      ],
      worn('#c9a25a', 0.3, { s, f: 5 }),
      { seg: 8 }
    );
    // mřížové zábradlí mezi sloupy, vchod vpředu volný
    for (let i = 0; i < N; i++) {
      if (i == 1 || i == 0) continue;
      const A = P(i, 1.62, 0.36),
        B = P(i + 1, 1.62, 0.36),
        Q = (t: number, y: number): V3 => [lp(A[0], B[0], t), 0.36 + y, lp(A[2], B[2], t)];
      nos(g, Q(0.1, 0.75), Q(0.9, 0.75), 0.08, 0.07, BI, { cap: false });
      nos(g, Q(0.1, 0.12), Q(0.9, 0.12), 0.06, 0.06, BI, { cap: false });
      for (let k = 0; k < 4; k++) {
        if (i == 7 && k == 2) continue;
        nos(g, Q(0.14 + k * 0.18, 0.12), Q(0.32 + k * 0.18, 0.75), 0.035, 0.035, BI, { cap: false });
        nos(g, Q(0.32 + k * 0.18, 0.12), Q(0.14 + k * 0.18, 0.75), 0.035, 0.035, BI, { cap: false });
      }
    }
    // suchá réva kolem pravého sloupu až na střechu
    {
      const [x, , z] = P(7, 1.62, 0);
      pipe(
        g,
        Array.from({ length: 16 }, (_, i) => {
          const a = i * 0.95 + 1,
            q = 0.18 + 0.03 * Math.sin(i * 2),
            y = 0.05 + i * 0.19;
          return [x + Math.cos(a) * q + (y > 2.6 ? 0.2 : 0), y, z + Math.sin(a) * q] as V3;
        }),
        [0.05, 0.04, 0.035, 0.03, 0.03, 0.025],
        '#5a4030',
        { seg: 4 }
      );
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU,
          y = r.f(0.6, 3.0),
          q = r.f(0.2, 0.34),
          p: V3 = [x + Math.cos(a) * q, y, z + Math.sin(a) * q],
          w = r.f(0.05, 0.1);
        t3(g, [p[0] - w, p[1], p[2] + w], [p[0], p[1] - w * 1.6, p[2]], [p[0] + w, p[1], p[2] - w], i % 3 ? '#a8432a' : '#c97a34');
      }
    }
    debris(g, r, 9, 0.7, 0.25, 0.14, ['#3f8f86', '#ddd5c2', '#9a5a40'], 0.36);
    // lucerna na řetězu, je vidět dírou ve střeše
    pipe(
      g,
      [
        [0, 4.2, 0],
        [0.02, 2.6, 0]
      ],
      0.014,
      '#2a2522',
      { seg: 3 }
    );
    svitidlo(g, 0.02, 2.42, 0, 0.13, '#ffb35a', !!o.on, 1);
  },
  stoh(g, r) {
    const s = r.f(0, 40),
      SE = (p: V3): C3 => {
        const a = Math.atan2(p[2], p[0]);
        return mx(dk('#c9a552', 0.6 + 0.62 * nz2(a * 5 + s, p[1] * 1.3, 2) + 0.14 * nz(a * 21, p[1] * 5)), '#6b5530', 0.55 * sst(0.7, 0, p[1]));
      },
      PR: V2[] = [
        [1.22, 0],
        [1.36, 0.22],
        [1.4, 0.6],
        [1.32, 1.1],
        [1.14, 1.6],
        [0.88, 2.1],
        [0.56, 2.55],
        [0.26, 2.85],
        [0.07, 2.98]
      ],
      rez = (a: number, y: number) => sst(0.55, 0.28, Math.abs(((a - 0.35 + PI * 3) % TAU) - PI)) * sst(1.75, 1.5, y);
    // kupa kolem kůlu, vpravo z ní někdo odkrojil
    klada(g, [0, 0, 0], [0.05, 3.42, 0.02], 0.055, s, { seg: 6, n: 2, kura: '#6b5a46' });
    patch(
      g,
      30,
      8,
      (u, v) => {
        const a = u * TAU,
          [q, y] = PR[Math.round(v * 8)],
          k =
            q *
            (1 + (nz2(Math.cos(a) * 2.4 + s, Math.sin(a) * 2.4, y * 1.7) - 0.5) * 0.2 + (Math.round(u * 30) % 2 ? 0.018 : -0.018)) *
            (1 - 0.42 * rez(a, y));
        return [Math.cos(a) * k, y + 0.05 * nz(a * 3, y * 3), Math.sin(a) * k];
      },
      SE,
      { wrap: true, flip: true, j: 0.1 }
    );
    // vrstvy: roztřepené lemy jako u došků
    for (const [l, y] of [0.42, 0.86, 1.32, 1.78, 2.2, 2.56].entries()) {
      const n = Math.round(lp(40, 15, l / 5));
      for (let i = 0; i < n; i++) {
        const a = ((i + r()) / n) * TAU,
          k = 1 - 0.42 * rez(a, y);
        if (k < 0.9) continue;
        let j = 0;
        while (j < 7 && PR[j + 1][1] < y) j++;
        const q =
            lp(PR[j][0], PR[j + 1][0], (y - PR[j][1]) / (PR[j + 1][1] - PR[j][1])) *
            (1 + (nz2(Math.cos(a) * 2.4 + s, Math.sin(a) * 2.4, y * 1.7) - 0.5) * 0.2),
          w = r.f(0.06, 0.12) / q,
          P = (b: number, R: number, Y: number): V3 => [Math.cos(b) * R, Y, Math.sin(b) * R],
          c = dk('#cfab57', r.f(0.62, 1.12));
        t3(
          g,
          P(a + w, q * 0.985, y + 0.1),
          P(a - w, q * 0.985, y + 0.1),
          P(a + r.f(-0.05, 0.05), Math.min(q + r.f(0.06, 0.13), 1.48), y - r.f(0.1, 0.26)),
          dk(c, 1.1),
          dk(c, 1.1),
          dk(c, 0.7)
        );
      }
    }
    // trčící stébla
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU,
        y = r.f(0.05, 2.7),
        k = 1 - 0.42 * rez(a, y);
      let j = 0;
      while (j < 7 && PR[j + 1][1] < y) j++;
      const q = lp(PR[j][0], PR[j + 1][0], (y - PR[j][1]) / (PR[j + 1][1] - PR[j][1])) * k * 0.98,
        L = Math.min(r.f(0.08, 0.24), 1.47 - q),
        p: V3 = [Math.cos(a) * q, y, Math.sin(a) * q],
        e: V3 = [Math.cos(a + r.f(-0.3, 0.3)) * (q + L), y - r.f(-0.05, 0.2), Math.sin(a + r.f(-0.3, 0.3)) * (q + L)],
        t: V3 = [-Math.sin(a) * 0.022, 0.012, Math.cos(a) * 0.022];
      t3(g, add(p, t, -1), e, add(p, t), dk('#dcbc6a', r.f(0.7, 1.1)));
    }
    // klacky přehozené přes vršek
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + 0.5;
      pipe(
        g,
        [
          [Math.cos(a) * -0.05, 3.04, Math.sin(a) * -0.05],
          [Math.cos(a) * 0.62, 2.62, Math.sin(a) * 0.62],
          [Math.cos(a) * 1.12, 1.82, Math.sin(a) * 1.12]
        ],
        [0.03, 0.03, 0.02],
        '#5e4c38',
        { seg: 4 }
      );
    }
    // vidle zapíchnuté zepředu, rozsypané seno
    g.push().t(0.52, 0.36, 1.41).rx(-0.24).rz(-0.16);
    nos(g, [0, 0, 0], [0, 1.35, 0], 0.045, 0.045, '#d8b27a', { n: 2 });
    for (const x of [-0.12, 0, 0.12]) nos(g, [x, -0.34, 0], [x, 0, 0], 0.022, 0.022, KOV, { cap: false });
    nos(g, [-0.14, 0, 0], [0.14, 0, 0], 0.035, 0.035, KOV);
    g.pop();
    for (const [x, z, a, b] of [
      [1.12, 0.62, 0.34, 0.26],
      [-0.55, 1.28, 0.42, 0.2]
    ])
      (g.push().t(x, 0, z),
        mound(g, a, b, 0.16, p => dk('#c9a552', 0.7 + 0.5 * nz(p[0] * 9 + s, p[2] * 9)), { s: s + x, seg: 11, n: 3, amp: 0.2 }),
        g.pop());
  },
  stanek_melouny(g, r, o) {
    const s = r.f(0, 40),
      D = drev('#8a6d4a', s, 0.5),
      meloun = (R: number, k: number) =>
        patch(
          g,
          12,
          6,
          (u, v) => {
            const a = -u * TAU,
              b = (v - 0.5) * PI;
            return [Math.sin(b) * R * 1.14, R + Math.cos(b) * Math.sin(a) * R, Math.cos(b) * Math.cos(a) * R];
          },
          (p, u, v) => {
            const w = Math.round(u * 12) % 2;
            return dk(w ? '#2f5a34' : '#7fa35a', 0.75 + 0.4 * nz(k * 7, v * 5, u * 9));
          },
          { wrap: true, flip: true, e: -0.35 }
        ),
      PRU = ['#b52d1f', '#e2d9c3'];
    for (const [x, z, h] of [
      [-1.36, 0.72, 2.08],
      [1.36, 0.72, 2.0],
      [-1.36, -0.82, 2.62],
      [1.36, -0.82, 2.62]
    ])
      nos(g, [x, 0, z], [x + r.f(-0.03, 0.03), h, z], 0.08, 0.08, D, { n: 2 });
    for (const [z, h] of [
      [0.72, 2.06],
      [-0.82, 2.6]
    ])
      nos(g, [-1.42, h, z], [1.42, h - 0.04, z], 0.07, 0.08, D, { n: 2 });
    // pruhovaná stříška s volánem, vpravo roztržená
    const n = 12;
    for (let i = 0; i < n; i++) {
      const x0 = -1.46 + (i / n) * 2.92,
        x1 = x0 + 2.92 / n,
        c = PRU[i % 2],
        tr = i == 8 || i == 9,
        z1 = tr ? 0.1 + (i - 8) * 0.22 : 0.86;
      patch(
        g,
        1,
        6,
        (u, v) => {
          const z = lp(z1, -0.9, v),
            t = (0.86 - z) / 1.76;
          return [lp(x0, x1, u), 2.12 + t * 0.56 - 0.1 * Math.sin(t * PI) - 0.02 * (i % 2) + (tr ? -0.12 * (1 - v) : 0), z];
        },
        p => dk(c, 0.78 + 0.34 * nz2(p[0] * 2 + s, p[2] * 2)),
        { both: true }
      );
      if (!tr) {
        const y = 2.12 - 0.02 * (i % 2);
        q4(g, [x0, y - 0.2, 0.9], [x1, y - 0.2, 0.9], [x1, y, 0.865], [x0, y, 0.865], dk(c, 0.7), undefined, dk(c, 0.95));
        t3(g, [x0, y - 0.2, 0.9], [(x0 + x1) / 2, y - 0.29, 0.905], [x1, y - 0.2, 0.9], dk(c, 0.65));
      } else
        patch(g, 1, 3, (u, v) => [lp(x0, x1, u) - v * 0.1, 2.24 - v * (0.55 - (i - 8) * 0.2), z1 + 0.06 * Math.sin(v * 4)], dk(c, 0.8), {
          both: true
        });
    }
    // pult s cedulí, na něm váha a rozkrojený meloun
    kv(g, 0, 0.86, 0.32, 2.66, 0.07, 0.7, D, { b: 0.015 });
    for (let i = 0; i < 4; i++)
      nos(g, [-1.3, 0.1 + i * 0.21, 0.64], [1.3, 0.1 + i * 0.21, 0.64], 0.03, 0.19, dk('#4f7a4a', r.f(0.75, 1.1)), { n: 3 });
    for (const x of [-1.28, 0, 1.28]) kv(g, x, 0, 0.6, 0.09, 0.86, 0.07, D, { plain: true });
    (g.push().t(0, 0.36, 0.662), napis(g, 'АРБУЗЫ', 0.36, '#e6dcc2', { t: 0.07, gap: 1.8 }), g.pop());
    for (const x of [-1.3, 1.3])
      for (let i = 0; i < 4; i++) nos(g, [x, 0.1 + i * 0.21, 0.62], [x, 0.1 + i * 0.21, 0.0], 0.03, 0.19, dk('#4f7a4a', r.f(0.7, 1.0)));
    if (o.txt === 'zima') {
      // přes zimu je stažená okenice a za ní jen prázdné bedny
      for (let i = 0; i < 6; i++)
        nos(g, [-1.3, 1.02 + i * 0.2, 0.6], [1.3, 1.02 + i * 0.2, 0.6], 0.03, 0.19, dk('#8d8a7c', r.f(0.78, 1.05)), { n: 3 });
      for (const x of [-1.3, 1.3])
        for (let i = 0; i < 6; i++) nos(g, [x, 1.02 + i * 0.2, 0.58], [x, 1.02 + i * 0.2, -0.3], 0.03, 0.19, dk('#8d8a7c', r.f(0.7, 0.95)));
      (g.push().t(0, 1.42, 0.63), napis(g, 'ЗАКРЫТО', 0.26, '#7a2f22', { t: 0.05, gap: 1.8 }), g.pop());
      return;
    }
    const M: V3[] = [
      [-1.05, 0.93, 0.35],
      [-0.66, 0.93, 0.4],
      [-0.86, 0.93, 0.1],
      [-0.84, 1.24, 0.28]
    ];
    M.forEach(
      ([x, y, z], i) => (
        g
          .push()
          .t(x, y, z)
          .ry(i * 1.3),
        meloun(0.19 + (i % 3) * 0.012, i + s),
        g.pop()
      )
    );
    // rozkrojená půlka: rudá dužina k divákovi
    g.push().t(-0.18, 0.93, 0.42).ry(0.5).rx(0.35);
    {
      const R = 0.21;
      rot(
        g
          .push()
          .t(0, R, 0)
          .rx(PI / 2),
        [
          [0.0, -R],
          [R * 0.6, -R * 0.8],
          [R * 0.93, -R * 0.36],
          [R, 0]
        ],
        '#3a6a3a',
        { seg: 12, e: -0.3 }
      );
      g.pop();
      g.push().t(0, R, 0.0);
      disc(g, R, '#d9e0b8', { seg: 12 });
      (g.t(0, 0, 0.004), disc(g, R * 0.88, '#c8261c', { seg: 12, mid: '#e0453a', e: 0.12 }));
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          q = R * (0.45 + 0.2 * (i % 2));
        q4(
          g,
          [Math.cos(a) * q - 0.01, Math.sin(a) * q - 0.014, 0.004],
          [Math.cos(a) * q + 0.01, Math.sin(a) * q - 0.014, 0.004],
          [Math.cos(a) * q + 0.01, Math.sin(a) * q + 0.014, 0.004],
          [Math.cos(a) * q - 0.01, Math.sin(a) * q + 0.014, 0.004],
          '#17110e'
        );
      }
      g.pop();
    }
    g.pop();
    g.push().t(0.62, 0.93, 0.36);
    kv(g, 0, 0, 0, 0.42, 0.16, 0.3, worn('#3f6b86', 0.3, { s, f: 5 }), { b: 0.03 });
    kv(g, 0, 0.16, -0.06, 0.07, 0.24, 0.07, KOV, { plain: true });
    (g.push().t(0, 0.42, -0.02),
      disc(g, 0.14, '#ddd6c4', { seg: 10 }),
      pas(g, [0, 0], [0.06, 0.09], 0.02, 0.006, '#b52d1f'),
      g.pop(),
      priruba(g, [0, 0.42, -0.06], [0, 0, 1], 0.155, 0.06, '#3f6b86', 10));
    rot(
      g.push().t(0, 0.17, 0.05),
      [
        [0.08, 0],
        [0.19, 0.05],
        [0.2, 0.07]
      ],
      '#a7a49a',
      { seg: 10, both: true, e: -0.5 }
    );
    g.pop();
    g.pop();
    // holá žárovka pod roztrženou plachtou
    pipe(
      g,
      [
        [0.7, 2.42, -0.1],
        [0.68, 1.86, 0.32]
      ],
      0.012,
      '#1d1b19',
      { seg: 3 }
    );
    svitidlo(g, 0.68, 1.78, 0.33, 0.075, '#ffc070', !!o.on, 1.2);
    // hromada na zemi vlevo vpředu a bedna
    for (const [x, y, z, i] of [
      [-1.18, 0, 0.84, 5],
      [-0.78, 0, 0.82, 6],
      [-0.4, 0, 0.84, 7],
      [0.9, 0, 0.82, 8]
    ] as number[][])
      (g
        .push()
        .t(x, y, z * 0.94)
        .ry(i * 1.7),
        meloun(0.16 + (i % 2) * 0.012, i + s),
        g.pop());
    for (let i = 0; i < 6; i++) kv(g, -1.2 + i * 0.48, 1.3, -0.86, 0.42, 1.2, 0.03, dk('#8a6d4a', r.f(0.65, 1.05)), { plain: true });
  },
  vuz(g, r) {
    const s = r.f(0, 40),
      D = drev('#7d6245', s, 0.5),
      MO = worn('#3f6f8a', 0.4, { s, f: 3, rust: '#7d6245' });
    // korba nakloněná k ulomenému kolu
    g.push().t(0.02, 0, -0.02).rz(-0.055).rx(0.09);
    for (const z of [-0.3, 0.3]) nos(g, [-1.2, 0.66, z], [1.1, 0.66, z], 0.1, 0.12, D, { n: 4 });
    for (let i = 0; i < 6; i++)
      if (i != 4) nos(g, [-1.24, 0.75, -0.42 + i * 0.168], [1.16, 0.75, -0.42 + i * 0.168], 0.15, 0.035, dk('#8a6d4a', r.f(0.7, 1.12)), { n: 3 });
    // žebřiny po stranách, rozevřené
    for (const q of [-1, 1]) {
      const A = (x: number, t: number): V3 => [x, 0.76 + t * 0.62, q * (0.5 + t * 0.24)];
      for (const t of [0.05, 0.55, 1]) nos(g, A(-1.32, t), A(1.24, t), 0.06, 0.07, MO, { n: 4 });
      for (let i = 0; i < 9; i++) {
        if (q > 0 && (i == 5 || i == 6)) continue;
        nos(g, A(-1.2 + i * 0.29, 0), A(-1.2 + i * 0.29, 1), 0.045, 0.045, MO, { cap: false });
      }
    }
    for (const x of [-1.27, 1.2])
      for (const t of [0.15, 0.6]) nos(g, [x, 0.78 + t * 0.6, -0.5 - t * 0.2], [x, 0.78 + t * 0.6, 0.5 + t * 0.2], 0.04, 0.1, MO, { cap: false });
    // seno a dýně
    patch(
      g,
      12,
      6,
      (u, v) => {
        const x = -1.18 + u * 1.5,
          z = 0.5 - v;
        return [x, 0.78 + 0.42 * Math.sin(u * PI) ** 0.6 * Math.sin(v * PI) ** 0.6 * (0.8 + 0.5 * nz(x * 3 + s, z * 3)), z * 1.1];
      },
      p => dk('#c9a552', 0.62 + 0.6 * nz2(p[0] * 6 + s, p[2] * 9)),
      { flat: true, j: 0.1 }
    );
    for (const [x, y, z, R] of [
      [0.5, 0.78, 0.2, 0.2],
      [0.85, 0.78, -0.16, 0.22],
      [0.5, 0.78, -0.26, 0.17],
      [0.74, 1.08, 0.04, 0.16]
    ]) {
      g.push()
        .t(x, y + R * 0.72, z)
        .ry(x * 9);
      patch(
        g,
        16,
        6,
        (u, v) => {
          const a = -u * TAU,
            b = (v - 0.5) * PI,
            k = 1 + 0.045 * (Math.round(u * 16) % 2 ? -1 : 1) * Math.cos(b);
          return [Math.cos(b) * Math.cos(a) * R * k, Math.sin(b) * R * 0.76, Math.cos(b) * Math.sin(a) * R * k];
        },
        (p, u) => dk(Math.round(u * 16) % 2 ? '#b0500f' : '#e08a22', 0.85 + 0.25 * nz(p[0] * 9, p[1] * 9, s)),
        { wrap: true, e: -0.25 }
      );
      nos(g, [0, R * 0.7, 0], [0.03, R * 0.98, 0.01], 0.04, 0.04, '#5e6b3a');
      g.pop();
    }
    // nápravy a tři kola
    for (const x of [-0.85, 0.82]) nos(g, [x, 0.5, -0.86], [x, 0.5, 0.86], 0.1, 0.1, D, { n: 2 });
    for (const [x, z, R] of [
      [-0.85, -0.82, 0.5],
      [-0.85, 0.82, 0.5],
      [0.82, -0.82, 0.46]
    ])
      (g
        .push()
        .t(x, R + 0.02, z)
        .rz(r() * 3),
        koloVoz(g, R, '#8a6d4a'),
        g.pop());
    g.pop();
    // ulomené kolo leží u předku, náprava podepřená kamenem
    (g
      .push()
      .t(0.98, 0.07, 0.62)
      .rx(-PI / 2 + 0.14)
      .rz(0.7),
      koloVoz(g, 0.4, '#8a6d4a', { ch: [2, 3] }),
      g.pop());
    (g.push().t(0.8, 0, 0.62 - 0.05), stone(g, r, 0.3, 0.42, 0.28, '#8a857a'), g.pop());
    // oj spuštěná k zemi
    nos(g, [1.0, 0.52, 0.0], [1.46, 0.06, 0.05], 0.09, 0.09, D, { n: 2 });
    nos(g, [-1.1, 1.05, 0.62], [-1.42, 0.05, 0.86], 0.035, 0.035, '#b08a58');
  },
  // ——— ukrajina ———
  cedule_zareni(g, r) {
    const s = r.f(0, 40),
      ZL = (p: V3): C3 => {
        const k = nz2(p[0] * 4 + s, p[1] * 4);
        return mx(dk('#e0ab1c', 0.84 + 0.3 * k), '#7d4a2c', 0.9 * sst(0.64, 0.72, nz2(p[0] * 3.4 + 5, p[1] * 3.4 + s)));
      },
      CR = '#161310';
    kv(g, 0, 0, -0.05, 0.42, 0.14, 0.4, zatek('#8f8a7e', { s, low: 0.2 }), { b: 0.04 });
    g.push().t(0.09, 0.1, -0.08).rz(0.085).rx(-0.04);
    nos(g, [0, 0, 0], [0, 2.02, 0], 0.09, 0.09, worn('#6f6a60', 0.5, { s, f: 4 }), { n: 5 });
    // trojúhelník se zaoblenými rohy, černý lem, trojlístek
    const T = (R: number): V2[] =>
      [0, 1, 2].flatMap(k =>
        arc(
          Math.cos(PI / 2 + (k * TAU) / 3) * (R - 0.1),
          Math.sin(PI / 2 + (k * TAU) / 3) * (R - 0.1),
          0.1,
          PI / 2 + ((k - 0.5) * TAU) / 3,
          PI / 2 + ((k + 0.5) * TAU) / 3,
          3
        )
      );
    g.push().t(0, 1.4, 0.07);
    ext(g, T(0.56), 0.025, CR, KOV);
    (g.t(0, 0, 0.004), ext(g, T(0.488), 0, ZL, ZL, { back: false }));
    g.t(0, -0.02, 0.004);
    for (let k = 0; k < 3; k++) {
      const a = PI / 2 + (k * TAU) / 3 + PI;
      ext(g, [...arc(0, 0, 0.25, a - 0.5, a + 0.5, 6), ...arc(0, 0, 0.08, a + 0.5, a - 0.5, 3)], 0, CR, CR, { back: false, j: 0 });
    }
    disc(g, 0.055, CR, { seg: 9 });
    // díry po střelách
    for (const [x, y] of [
      [0.24, -0.16],
      [-0.12, 0.3],
      [-0.3, -0.2]
    ])
      (g.push().t(x, y, 0.002), disc(g, 0.034, '#8a7a68', { seg: 7 }), g.t(0, 0, 0.002), disc(g, 0.018, '#0c0b0a', { seg: 6 }), g.pop());
    g.pop();
    // červená tabulka pod ní visí za jeden roh
    g.push().t(-0.27, 0.86, 0.075).rz(-0.24);
    kv(g, 0.29, -0.24, 0, 0.62, 0.25, 0.02, worn('#a82a1e', 0.26, { s, f: 5 }), { b: 0.006 });
    (g.push().t(0.29, -0.185, 0.014), napis(g, 'СТОЙ', 0.14, '#e6dcc2', { t: 0.028 }), g.pop());
    g.pop();
    g.pop();
    // ostnatý drát kolem sloupku a suchá tráva
    pipe(
      g,
      Array.from({ length: 34 }, (_, i) => {
        const a = i * 0.62,
          q = 0.16 + 0.12 * nz(i * 0.7, s);
        return [Math.cos(a) * q, 0.22 + i * 0.013 + 0.05 * Math.sin(i), Math.sin(a) * q] as V3;
      }),
      0.01,
      '#8f8072',
      { seg: 3, e: -0.3 }
    );
    for (let i = 0; i < 22; i++) {
      const a = r() * TAU,
        q = r.f(0.2, 0.42),
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        h = r.f(0.14, 0.36);
      t3(g, [x - 0.018, 0, z + 0.01], [x + 0.018, 0, z - 0.01], [x + r.f(-0.07, 0.07), h, z + r.f(-0.07, 0.07)], '#7a6a42', '#7a6a42', '#c2a868');
    }
  },
  trolejbus(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      MO = worn('#2f658c', 0.34, { s, f: 1.1, low: 1.0 }),
      BI = worn('#d3cbb4', 0.28, { s: s + 4, f: 1.0 }),
      ST = worn('#9aa09a', 0.34, { s: s + 8, f: 1.2 }),
      Zs = 1.2,
      S: Stena[] = [];
    let x = -4.62;
    for (const k of ['d', 'o', 'x', 'o', 'd', 'o', 'o', 'd']) (S.push([x, Zs, k]), (x += k == 'd' ? 1.2 : 1.09));
    S.push([x, Zs, 'p'], [4.72, 1.06, 'o'], [4.9, 0.7, 'o'], [4.9, 0, 'o'], [4.9, -0.7, 'o'], [4.72, -1.06, 'p'], [x, -Zs, 'o']);
    for (let i = 1; i < 7; i++) S.push([x - i * 1.2, -Zs, i % 3 == 2 ? 'x' : 'o']);
    S.push([-4.62, -Zs, 'p'], [-4.86, -0.95, 'o'], [-4.86, 0.95, 'p']);
    kv(g, 0, 0.32, 0, 8.6, 0.3, 1.9, '#201d1a', { b: 0.05 });
    // prasklá zadní pneumatika: vůz sedí nakřivo
    g.push().t(0, 0, 0).rz(0.022).rx(0.02);
    karoserie(g, r, S, {
      y: [0.5, 1.2, 1.34, 2.3, 2.62],
      dole: MO,
      lista: '#d3cbb4',
      nahore: BI,
      strecha: ST,
      on,
      s,
      vyska: 0.28,
      sviti: i => (i > 7 && i < 13) || i == 3 || i == 5 || i == 16
    });
    for (const X of [-2.35, 2.7])
      for (const z of [-1, 1]) {
        g.push().t(X, 0.5, z * 1.215);
        if (z < 0) g.ry(PI);
        const n = 11;
        for (let i = 0; i < n; i++) {
          const a = lp(-0.35, PI + 0.35, i / n),
            b = lp(-0.35, PI + 0.35, (i + 1) / n),
            P = (w: number, q: number): V3 => [Math.cos(w) * q, Math.sin(w) * q * 0.98, 0];
          t3(g, [0, 0, 0], P(a, 0.6), P(b, 0.6), '#14110f');
          nos(g, add(P(a, 0.62), [0, 0, 0.01]), add(P(b, 0.62), [0, 0, 0.01]), 0.05, 0.05, MO, { up: [0, 0, 1], cap: false });
        }
        g.t(0, -0.03, 0.02);
        if (X < 0 && z > 0) g.s(1.05, 0.86, 1);
        tyre(g, 0.47, 0.2, '#8f8a7a', { seg: 14 });
        g.pop();
      }
    // čelo: dvojice světel, linka
    g.push()
      .t(4.91, 0, 0)
      .ry(PI / 2);
    for (const q of [-0.72, 0.72]) {
      const sv = on && q < 0,
        [c, e] = zar('#ffe0a8', 0.9);
      priruba(g, [q, 0.86, 0.0], [0, 0, 1], 0.15, 0.08, ST, 10);
      (g.push().t(q, 0.86, 0.045), disc(g, 0.12, sv ? c : '#5d6a6e', { seg: 10, e: sv ? e : -0.9 }), g.pop());
    }
    kv(g, 0, 0.5, 0.0, 2.1, 0.14, 0.14, ST, { b: 0.03 });
    kv(g, 0, 2.34, -0.02, 1.1, 0.26, 0.08, '#1a1613', { b: 0.02 });
    {
      const [c, e] = zar('#ffd9a0', 0.45);
      (g.push().t(0, 2.38, 0.025), napis(g, o.txt || '12', 0.18, on ? c : '#cfc4a6', { t: 0.045, e: on ? e : 0 }), g.pop());
    }
    g.pop();
    // střecha: skříně, sběrací tyče; jedna trčí dozadu, druhá spadla podél boku
    kv(g, 1.6, 2.86, 0, 2.2, 0.2, 1.3, ST, { b: 0.06 });
    kv(g, -1.0, 2.86, 0, 1.1, 0.26, 0.9, worn('#5a5650', 0.4, { s, f: 2 }), { b: 0.05 });
    for (const X of [3.6, -3.4]) kv(g, X, 2.84, 0, 0.6, 0.13, 0.5, ST, { b: 0.04 });
    for (const z of [-0.28, 0.28]) valec(g, [-1.0, 3.1, z], [-1.0, 3.26, z], 0.08, '#7c4a34', 7);
    pipe(
      g,
      [
        [-1.0, 3.22, -0.28],
        [-3.4, 3.62, -0.36],
        [-5.5, 3.95, -0.42]
      ],
      [0.05, 0.042, 0.032],
      TM,
      { seg: 5 }
    );
    kv(g, -5.55, 3.92, -0.42, 0.18, 0.1, 0.07, '#a5442c', { plain: true });
    pipe(
      g,
      crv(
        [
          [-1.0, 3.22, 0.28],
          [-1.6, 3.2, 0.75],
          [-2.4, 2.75, 1.27],
          [-3.5, 1.4, 1.36],
          [-4.4, 0.12, 1.42]
        ],
        12
      ),
      [0.05, 0.05, 0.048, 0.046, 0.044, 0.042, 0.04, 0.038, 0.036, 0.035, 0.034, 0.033, 0.032],
      TM,
      { seg: 5 }
    );
    pipe(
      g,
      crv(
        [
          [-4.4, 0.12, 1.42],
          [-4.7, 0.03, 1.38],
          [-4.4, 0.03, 1.3],
          [-4.0, 0.03, 1.42]
        ],
        8
      ),
      0.018,
      '#c2ab7c',
      { seg: 3 }
    );
    g.pop();
  },
  /** Litinová pumpa z rohu ulice: žebrovaný sloupek, páka vzadu, hubice vpředu, pod ní led nebo louže. */
  kolonka(g, r) {
    const s = r.f(0, 40),
      KO = worn(['#3f6e84', '#4c7a5c', '#3c5f8e'][((s * 7) % 3) | 0], 0.34, { s, f: 5, rust: '#5e3b27' }),
      BE = zatek('#9b958a', { s, k: 0.45, low: 0.3 }),
      KV = worn('#5f6466', 0.3, { s: s + 3, f: 7, rust: '#53382a' });
    kv(g, 0, 0, 0, 0.94, 0.1, 0.94, BE);
    // žlab pro vodu, co přeteče
    kv(g, 0, 0.1, 0.43, 0.4, 0.035, 0.06, BE);
    rot(
      g,
      [
        [0.2, 0.1],
        [0.2, 0.17],
        [0.15, 0.2],
        [0.135, 0.26],
        [0.128, 0.9],
        [0.16, 0.93],
        [0.165, 1.0],
        [0.13, 1.03],
        [0.125, 1.12],
        [0.09, 1.2],
        [0.035, 1.25],
        [0.03, 1.3],
        [0.001, 1.32]
      ],
      KO,
      { seg: 12 }
    );
    // žebra po obvodu
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      valec(g, [Math.cos(a) * 0.132, 0.28, Math.sin(a) * 0.132], [Math.cos(a) * 0.126, 0.88, Math.sin(a) * 0.126], 0.013, KO, 5);
    }
    // hubice a páka
    pipe(
      g,
      crv(
        [
          [0, 0.78, 0.1],
          [0, 0.84, 0.2],
          [0, 0.83, 0.31],
          [0, 0.72, 0.36]
        ],
        8
      ),
      [0.045, 0.03],
      KV,
      { seg: 8, cap: true }
    );
    pipe(
      g,
      crv(
        [
          [0, 1.08, -0.08],
          [0, 1.2, -0.2],
          [0, 1.18, -0.42],
          [0, 1.06, -0.56]
        ],
        8
      ),
      [0.028, 0.02],
      KV,
      { seg: 6, cap: true }
    );
    valec(g, [-0.17, 1.07, -0.09], [0.17, 1.07, -0.09], 0.022, KV, 7);
    const od = g.nor.length;
    g.push()
      .t(0, 0.112, 0.3)
      .rx(-PI / 2);
    disc(g, 0.2, (p: V3): C3 => mx('#5d8b9e', '#d6ecf2', nz2(p[0] * 5 + s, 1, p[1] * 5)), { seg: 14, e: -0.9, ry: 0.13 });
    g.pop();
    bezSnehu(g, od);
    // plechový kýbl, co tu někdo nechal
    if (r() < 0.7) {
      g.push().t(r.f(-0.36, -0.28), 0.1, r.f(0.18, 0.3));
      rot(
        g,
        [
          [0.085, 0],
          [0.12, 0.25],
          [0.127, 0.25],
          [0.112, 0.24],
          [0.08, 0.02],
          [0.001, 0.02]
        ],
        KV,
        { seg: 11, both: true }
      );
      g.pop();
    }
  },
  studna(g, r) {
    const s = r.f(0, 40),
      D = drev('#7d6a52', s, 0.5),
      zx = 0.42,
      zz = -0.42;
    // roubený věnec studny
    g.push().t(zx, 0, zz);
    for (let i = 0; i < 4; i++)
      for (const q of [-1, 1]) {
        const y = 0.11 + i * 0.205;
        klada(g, [-0.56, y, q * 0.43], [0.56, y, q * 0.43], 0.105, s + i + q, { seg: 7, n: 1, kura: '#6b5a46' });
        klada(g, [q * 0.43, y + 0.1, -0.56], [q * 0.43, y + 0.1, 0.56], 0.105, s + i * 3 + q, { seg: 7, n: 1, kura: '#6b5a46' });
      }
    {
      const od = g.nor.length;
      q4(g, [-0.36, 0.5, 0.36], [0.36, 0.5, 0.36], [0.36, 0.5, -0.36], [-0.36, 0.5, -0.36], '#0b0f12', '#16232a', '#0b0f12', '#0b0f12', -1);
      bezSnehu(g, od);
    }
    for (const q of [-1, 1])
      (q4(
        g,
        [q * 0.33, 0.5, -0.34],
        [q * 0.33, 0.5, 0.34],
        [q * 0.33, 0.92, 0.34],
        [q * 0.33, 0.92, -0.34],
        '#14110e',
        '#14110e',
        '#3a2f24',
        '#3a2f24'
      ),
        q4(
          g,
          [-0.34, 0.5, q * 0.33],
          [0.34, 0.5, q * 0.33],
          [0.34, 0.92, q * 0.33],
          [-0.34, 0.92, q * 0.33],
          '#14110e',
          '#14110e',
          '#3a2f24',
          '#3a2f24'
        ));
    g.pop();
    // rozsocha: kmen s vidlicí
    const K: V3 = [-0.28, 3.22, 0.28];
    pipe(
      g,
      [
        [-0.34, 0, 0.34],
        [-0.3, 1.4, 0.3],
        [-0.28, 2.75, 0.28]
      ],
      [0.15, 0.115, 0.1],
      drev('#6b5a46', s, 0.6),
      { seg: 8 }
    );
    for (const q of [-1, 1])
      pipe(
        g,
        [
          [-0.28, 2.62, 0.28],
          [-0.28 + q * 0.12, 3.05, 0.28 + q * 0.12],
          [-0.28 + q * 0.16, 3.48, 0.28 + q * 0.16]
        ],
        [0.08, 0.06, 0.045],
        drev('#6b5a46', s, 0.6),
        { seg: 6 }
      );
    valec(g, [K[0] - 0.2, K[1], K[2] - 0.2], [K[0] + 0.2, K[1], K[2] + 0.2], 0.03, KOV, 5);
    // vahadlo: těžký konec se závažím dole vlevo, lehký nad studnou
    const A: V3 = [-0.82, 1.5, 0.82],
      B: V3 = [0.48, 5.02, -0.48];
    pipe(g, [A, [K[0], K[1] + 0.06, K[2]], [0.16, 4.3, -0.16], B], [0.1, 0.078, 0.055, 0.03], D, { seg: 7, cap: true });
    g.push()
      .t(-0.72, 1.72, 0.72)
      .ry(-PI / 4)
      .rz(-1.2);
    for (const y of [-0.12, 0.2]) priruba(g, [y, 0, 0], [1, 0, 0], 0.24, 0.16, drev('#54402f', s + y, 0.6), 9);
    for (const y of [-0.03, 0.3]) priruba(g, [y, 0, 0], [1, 0, 0], 0.15, 0.03, KOV, 8);
    g.pop();
    // tyč s vědrem
    nos(g, [B[0], B[1], B[2]], [zx + 0.03, 1.75, zz + 0.02], 0.045, 0.045, '#a58a62', { n: 3 });
    g.push()
      .t(zx + 0.03, 1.32, zz + 0.02)
      .rz(0.07);
    pipe(
      g,
      crv(
        [
          [-0.15, 0.28, 0],
          [-0.1, 0.42, 0],
          [0, 0.46, 0],
          [0.1, 0.42, 0],
          [0.15, 0.28, 0]
        ],
        8
      ),
      0.013,
      KOV,
      { seg: 4 }
    );
    rot(
      g,
      [
        [0.11, 0],
        [0.135, 0.15],
        [0.155, 0.3]
      ],
      '#8fa0a0',
      { seg: 11, both: true, e: -0.55 }
    );
    rot(
      g,
      [
        [0.11, 0.01],
        [0, 0.01]
      ],
      '#4a5254',
      { seg: 9 }
    );
    for (const y of [0.05, 0.22])
      rot(
        g,
        [
          [0.12 + y * 0.12, y],
          [0.13 + y * 0.12, y + 0.02]
        ],
        KOV,
        { seg: 11 }
      );
    g.pop();
    // napáječka s ledem
    g.push().t(0.42, 0, 0.62).ry(0.08);
    kv(g, 0, 0.08, 0, 0.96, 0.3, 0.36, drev('#6b5a46', s), { b: 0.03 });
    {
      const od = g.nor.length;
      q4(g, [-0.42, 0.385, 0.12], [0.42, 0.385, 0.12], [0.42, 0.385, -0.12], [-0.42, 0.385, -0.12], '#8fb9c8', '#a9d0de', '#8fb9c8', '#7fa9b8', -1);
      bezSnehu(g, od);
    }
    for (const x of [-0.32, 0.32]) kv(g, x, 0, 0, 0.1, 0.1, 0.4, '#54402f', { plain: true });
    g.pop();
  },
  // ——— pobaltí ———
  lucerna(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      ZE = worn('#26332f', 0.36, { s, f: 4, low: 0.4 }),
      ZL = '#a5854a';
    kv(g, 0, 0, 0, 0.62, 0.12, 0.62, zatek('#8b877b', { s }), { b: 0.03 });
    g.push().t(0, 0.1, 0).rz(0.02);
    rot(
      g,
      [
        [0.22, 0],
        [0.23, 0.08],
        [0.16, 0.16],
        [0.15, 0.5],
        [0.19, 0.56],
        [0.18, 0.64],
        [0.1, 0.72],
        [0.07, 0.86],
        [0.055, 1.9],
        [0.09, 1.95],
        [0.09, 2.02],
        [0.05, 2.08],
        [0.045, 2.78],
        [0.11, 2.86],
        [0.05, 2.92]
      ],
      ZE,
      { seg: 10 }
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      nos(g, [Math.cos(a) * 0.155, 0.17, Math.sin(a) * 0.155], [Math.cos(a) * 0.15, 0.5, Math.sin(a) * 0.15], 0.025, 0.025, ZL, { cap: false });
    }
    // příčka pro žebřík a svinuté konzoly
    nos(g, [-0.3, 2.45, 0], [0.3, 2.45, 0], 0.035, 0.035, ZE);
    for (const q of [-1, 1]) {
      (g.push().t(q * 0.3, 2.45, 0), svitek(g, q), g.pop());
      pipe(
        g,
        crv(
          [
            [q * 0.04, 2.5, 0],
            [q * 0.16, 2.6, 0],
            [q * 0.24, 2.76, 0],
            [q * 0.16, 2.88, 0],
            [q * 0.1, 2.8, 0]
          ],
          9
        ),
        0.018,
        ZE,
        { seg: 4 }
      );
    }
    // skleněná lucerna: šest stěn rozšířených nahoru, jedna rozbitá
    g.push().t(0, 2.92, 0);
    const N = 6,
      P = (i: number, q: number, y: number): V3 => {
        const a = (i / N) * TAU + PI / 6;
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      };
    rot(
      g,
      [
        [0.17, 0],
        [0.19, 0.04]
      ],
      ZE,
      { seg: 6, a0: -PI / 6, a1: TAU - PI / 6, flat: true }
    );
    const [c, e] = zar('#ffc46a', 0.5);
    for (let i = 0; i < N; i++) {
      const a = P(i, 0.18, 0.04),
        b = P(i + 1, 0.18, 0.04),
        d = P(i + 1, 0.3, 0.62),
        f = P(i, 0.3, 0.62);
      if (i != 5)
        q4(g, b, a, f, d, on ? dk(c, 0.75) : '#4d5c5c', on ? dk(c, 0.75) : '#4d5c5c', on ? c : '#7d9298', on ? c : '#7d9298', on ? e : -0.9, 0.05);
      nos(g, a, f, 0.035, 0.035, ZE, { cap: false });
      nos(g, a, b, 0.035, 0.035, ZE, { cap: false });
      nos(g, f, d, 0.045, 0.045, ZE, { cap: false });
    }
    if (on) svitidlo(g, 0, 0.3, 0, 0.09, '#ffd890', true, 1.1);
    rot(
      g,
      [
        [0.36, 0.62],
        [0.34, 0.66],
        [0.2, 0.84],
        [0.13, 0.88],
        [0.13, 0.96],
        [0.04, 1.02],
        [0.05, 1.07],
        [0, 1.14]
      ],
      ZE,
      { seg: 6, a0: -PI / 6, a1: TAU - PI / 6, flat: true }
    );
    g.pop();
    g.pop();
  },
  raselina(g, r) {
    const s = r.f(0, 40),
      BO = (k: number): Cl => dk(['#4a2f1e', '#573824', '#3d2719', '#63412a'][k % 4], r.f(0.8, 1.2)),
      bor = (x: number, y: number, z: number, a: number, k: number) => {
        g.push().t(x, y, z).ry(a).rz(r.f(-0.05, 0.05));
        const c = BO(k);
        bbor(g, r, 0.3, 0.135, 0.17, c);
        g.pop();
      };
    let k = 0;
    // komín z borek: vazby se střídají, mezery na vítr, nahoru se zužuje
    for (let l = 0; l < 7; l++) {
      const R = lp(0.42, 0.2, l / 6),
        n = [9, 8, 8, 7, 6, 5, 4][l];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + (l % 2) * (PI / n) + s;
        bor(-0.45 + Math.cos(a) * R, l * 0.14, 0 + Math.sin(a) * R * 0.86, -a + (l % 2 ? PI / 2 : 0) + r.f(-0.1, 0.1), k++);
      }
    }
    bor(-0.45, 0.98, 0, 0.4, k++);
    // druhá řádka rovnaná na sucho, dvojice opřené o sebe
    for (let i = 0; i < 5; i++) {
      const x = 0.32 + (i % 3) * 0.24,
        z = i < 3 ? -0.22 : 0.02;
      (g
        .push()
        .t(x, 0.0, z)
        .rz(PI / 2 - 0.2 * (i % 2 ? 1 : -1)),
        bbor(g, r, 0.3, 0.13, 0.17, BO(k++)),
        g.pop());
    }
    // proutěný koš s borkami
    g.push().t(0.6, 0, 0.24);
    patch(
      g,
      14,
      5,
      (u, v) => {
        const a = -u * TAU,
          q =
            [0.17, 0.2, 0.225, 0.235, 0.24, 0.255][Math.round(v * 5)] + (Math.round(u * 14) % 2 ? 0.008 : -0.008) * (Math.round(v * 5) % 2 ? 1 : -1);
        return [Math.cos(a) * q, [0, 0.08, 0.16, 0.24, 0.3, 0.33][Math.round(v * 5)], Math.sin(a) * q * 0.9];
      },
      (p, u, v) => dk('#b08a50', (Math.round(u * 14) + Math.round(v * 5)) % 2 ? 0.72 : 1.1),
      { wrap: true, both: true, flat: true }
    );
    pipe(
      g,
      crv(
        [
          [-0.25, 0.32, 0],
          [-0.16, 0.56, 0],
          [0, 0.63, 0],
          [0.16, 0.56, 0],
          [0.25, 0.32, 0]
        ],
        9
      ),
      0.018,
      '#8f6e3e',
      { seg: 4 }
    );
    for (const [x, z, a] of [
      [-0.06, 0.05, 0.4],
      [0.07, -0.05, 1.5]
    ])
      bor(x, 0.26, z, a, k++);
    g.pop();
    // rýč s dlouhou násadou opřený o hromadu
    g.push().t(0.02, 0, 0.36).rx(-0.2).rz(0.3);
    nos(g, [0, 0.28, 0], [0, 1.32, 0], 0.035, 0.035, '#b99258', { n: 2 });
    nos(g, [-0.08, 1.33, 0], [0.08, 1.33, 0], 0.04, 0.04, '#b99258');
    kv(g, 0, 0, 0, 0.15, 0.32, 0.03, '#8f8d84', { b: 0.008, e: -0.45 });
    kv(g, 0.085, 0, 0.05, 0.02, 0.26, 0.12, '#8f8d84', { plain: true, e: -0.45 });
    g.pop();
    for (let i = 0; i < 12; i++)
      (g
        .push()
        .t(r.f(-0.9, 0.9), 0, r.f(0.3, 0.46))
        .ry(r() * 3),
        chunk(g, r.f(0.05, 0.12), 0.04, r.f(0.05, 0.1), BO(i), r),
        g.pop());
  },
  kasna(g, r) {
    const s = r.f(0, 40),
      KA = zatek('#a59d8e', { s, k: 0.45, low: 0.25 }),
      BR = worn('#4f8a78', 0.3, { s, f: 4, rust: '#3a3228' }),
      N = 8,
      a0 = TAU / 16,
      O = { seg: N, a0, a1: a0 + TAU, flat: true } as const,
      ledC = (p: V3): C3 =>
        SEZ.mrzne
          ? mx(
              mx('#6fa9c0', '#cfe8f0', nz2(p[0] * 2.4 + s, p[1] * 2.4, p[2] * 2.4)),
              '#4f8fae',
              0.4 * sst(0.6, 0.8, nz2(p[0] * 4, p[1] * 1.5 + s, p[2] * 4))
            )
          : // tmavá voda, kolem středu kruhy od pramínků
            mx(
              '#22403f',
              '#6f8f8c',
              0.75 * sst(0.55, 1, 0.5 + 0.5 * Math.sin(Math.hypot(p[0], p[2]) * 26 + s)) * sst(1.15, 0.6, Math.hypot(p[0], p[2]))
            );
    // osmihranná nádrž s profilovanou obrubou, vepředu ulomený roh
    rot(
      g,
      [
        [1.6, 0],
        [1.6, 0.12],
        [1.44, 0.14],
        [1.4, 0.2],
        [1.38, 0.46],
        [1.46, 0.52],
        [1.54, 0.56],
        [1.54, 0.66],
        [1.28, 0.67],
        [1.26, 0.4]
      ],
      KA,
      { ...O, hole: (i, k) => i == 6 && k > 5 }
    );
    for (let i = 0; i < 5; i++) {
      const a = 0.75 + r.f(-0.3, 0.3),
        q = r.f(1.05, 1.3);
      (g
        .push()
        .t(Math.cos(a) * q, i % 2 ? 0.02 : 0.5, Math.sin(a) * q)
        .ry(r() * 3),
        chunk(g, r.f(0.14, 0.26), r.f(0.1, 0.17), 0.18, '#a59d8e', r),
        g.pop());
    }
    // led s prasklinami, v teple hladina
    {
      const od = g.nor.length;
      patch(
        g,
        20,
        5,
        (u, v) => {
          const a = -u * TAU,
            q = (1 - v) * 1.3 * (1 / Math.cos((((u * N) % 1) - 0.5) * (TAU / N))) * Math.cos(PI / N);
          return [Math.cos(a - a0) * q, 0.47 + 0.02 * nz(Math.cos(a) * q * 3, Math.sin(a) * q * 3, s), Math.sin(a - a0) * q];
        },
        ledC,
        { wrap: true, e: -0.95 }
      );
      bezSnehu(g, od);
      for (let i = 0; i < (SEZ.mrzne ? 7 : 0); i++) {
        const a = i * 0.9 + s;
        let p: V3 = [Math.cos(a) * 0.3, 0.495, Math.sin(a) * 0.3];
        for (let k = 0; k < 3; k++) {
          const q: V3 = [p[0] + Math.cos(a + r.f(-0.7, 0.7)) * 0.28, 0.495, p[2] + Math.sin(a + r.f(-0.7, 0.7)) * 0.28],
            o2 = g.nor.length,
            d = nrm(sub(q, p));
          q4(
            g,
            [p[0] + d[2] * 0.01, p[1], p[2] - d[0] * 0.01],
            [q[0] + d[2] * 0.01, q[1], q[2] - d[0] * 0.01],
            [q[0] - d[2] * 0.01, q[1], q[2] + d[0] * 0.01],
            [p[0] - d[2] * 0.01, p[1], p[2] + d[0] * 0.01],
            '#e8f5f9'
          );
          bezSnehu(g, o2);
          p = q;
        }
      }
    }
    // sloup s mísou
    rot(
      g,
      [
        [0.4, 0.4],
        [0.4, 0.62],
        [0.26, 0.7],
        [0.18, 0.86],
        [0.2, 1.05],
        [0.15, 1.2],
        [0.3, 1.3],
        [0.62, 1.42],
        [0.76, 1.56],
        [0.76, 1.63],
        [0.6, 1.64],
        [0.2, 1.56],
        [0.24, 1.72],
        [0.24, 1.8],
        [0, 1.82]
      ],
      KA,
      { seg: 16 }
    );
    // zamrzlé pramínky: závěsy ledu z mísy až na hladinu; v teple z nich teče tenký proud
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3,
        dl = i == 3 || i == 6 ? 0.5 : 1,
        w = r.f(0.07, 0.14);
      patch(
        g,
        6,
        5,
        (u, v) => {
          const b = -u * TAU,
            t = 1 - v,
            q = lp(0.76, 0.7, t),
            R = SEZ.mrzne ? w * lp(0.5, dl < 1 ? 0.05 : 1.25, t ** 1.4) * (Math.round(u * 6) % 2 ? 1.15 : 0.85) : w * lp(0.22, 0.12, t);
          return [Math.cos(a) * q + Math.cos(b) * R, 1.62 - t * 1.14 * (SEZ.mrzne ? dl : 1), Math.sin(a) * q + Math.sin(b) * R];
        },
        (_, u) => C(Math.round(u * 6) % 2 ? '#d5ecf3' : '#86b8cc'),
        { wrap: true, e: -0.95 }
      );
    }
    // volavka z bronzu, zelená patinou
    g.push().t(0, 1.8, 0).ry(-0.5);
    for (const z of [-0.05, 0.06])
      pipe(
        g,
        [
          [0.02, 0, z],
          [0.05, 0.24, z],
          [0, 0.46, z * 0.8]
        ],
        0.018,
        BR,
        { seg: 4 }
      );
    (g.push().t(-0.03, 0.58, 0).rz(0.35), blob(g, 0.26, 0.13, 0.12, BR, { seg: 10, n: 6, s }), g.pop());
    (t3(g, [-0.2, 0.52, 0.06], [-0.44, 0.38, 0], [-0.2, 0.46, -0.06], BR([0, 0, 0])),
      t3(g, [-0.2, 0.52, 0.07], [-0.2, 0.44, 0.02], [-0.44, 0.38, 0], BR([1, 0, 0])));
    pipe(
      g,
      crv(
        [
          [0.16, 0.62, 0],
          [0.28, 0.72, 0],
          [0.22, 0.88, 0],
          [0.14, 1.0, 0],
          [0.22, 1.12, 0],
          [0.32, 1.1, 0]
        ],
        12
      ),
      [0.075, 0.06, 0.05, 0.045, 0.042, 0.04, 0.038, 0.038, 0.04, 0.045, 0.05, 0.05, 0.03],
      BR,
      { seg: 6 }
    );
    pipe(
      g,
      [
        [0.32, 1.1, 0],
        [0.62, 1.04, 0]
      ],
      [0.032, 0.003],
      '#6b7a5a',
      { seg: 5 }
    );
    t3(g, [0.2, 1.16, 0], [0.02, 1.2, 0.02], [0.24, 1.12, 0], '#3a6a5c');
    g.pop();
  },
  vyveska(g, r) {
    const s = r.f(0, 40),
      DR = drev('#5e4632', s, 0.5),
      ZE = worn('#25282a', 0.3, { s, f: 5 }),
      ZL = (p: V3): C3 =>
        mx(dk('#d49a34', 0.75 + 0.5 * nz2(p[0] * 5 + s, p[1] * 5)), '#7a4a24', 0.7 * sst(0.64, 0.74, nz2(p[0] * 6 + 3, p[1] * 6 + s)));
    // tesaný sloupek v kamenné patce, svinutá konzola do strany
    kv(g, -0.29, 0, -0.05, 0.4, 0.3, 0.4, zatek('#8f8a7e', { s, low: 0.2 }), { b: 0.05 });
    g.push().t(-0.29, 0.2, -0.05).rz(-0.012);
    kv(g, 0, 0, 0, 0.17, 2.85, 0.17, DR, { b: 0.03 });
    for (const y of [0.5, 2.1]) kv(g, 0, y, 0, 0.21, 0.06, 0.21, ZE, { b: 0.01 });
    rot(
      g
        .push()
        .t(0, 2.85, 0)
        .ry(PI / 4),
      [
        [0.17, 0],
        [0.17, 0.05],
        [0, 0.17]
      ],
      DR,
      { seg: 4, flat: true }
    );
    g.pop();
    nos(g, [0, 2.62, 0], [0.7, 2.62, 0], 0.04, 0.05, ZE, { n: 2 });
    pipe(
      g,
      crv(
        [
          [0.06, 1.98, 0],
          [0.1, 2.3, 0],
          [0.28, 2.5, 0],
          [0.5, 2.58, 0]
        ],
        9
      ),
      0.022,
      ZE,
      { seg: 5 }
    );
    pipe(
      g,
      Array.from({ length: 15 }, (_, i) => {
        const a = i * 0.55,
          q = 0.135 * (1 - i / 17);
        return [0.25 + Math.cos(a) * q, 2.4 + Math.sin(a) * q - 0.02, 0] as V3;
      }),
      0.016,
      ZE,
      { seg: 4 }
    );
    (g.push().t(0.7, 2.62, 0), svitek(g, 1), g.pop());
    // zlatý preclík na řetízkách, trochu nakřivo
    g.push().t(0.4, 1.9, 0.12).rz(0.1).ry(0.5).s(0.92);
    for (const x of [-0.24, 0.24]) lano(g, [x, 0.33, 0], [x * 0.95, 0.72 - x * 0.1, -0.02], 0, 0.012, ZE, 1);
    preclik(g, ZL);
    g.pop();
    g.pop();
  },
  // ——— kavkaz ———
  stul_hostina(g, r, o) {
    const s = r.f(0, 40),
      D = drev('#7a5a3c', s, 0.5),
      BI = (p: V3): C3 =>
        mx(dk('#ddd3bd', 0.8 + 0.28 * nz2(p[0] * 2.4 + s, p[1] * 3, p[2] * 2.4)), '#7a2a2a', 0.8 * sst(0.68, 0.74, nz2(p[0] * 2 + 4, p[2] * 3 + s))),
      Y = 0.8;
    // stůl na kozách, ubrus s červeným lemem visí přes okraj
    for (const x of [-1.3, 1.3])
      for (const q of [-1, 1])
        (nos(g, [x + q * 0.24, 0, 0.34 * q], [x - q * 0.2, Y - 0.04, 0.34 * q], 0.08, 0.08, D),
          nos(g, [x - q * 0.24, 0, 0.34 * q], [x + q * 0.2, Y - 0.04, 0.34 * q], 0.08, 0.08, D));
    kv(g, 0, Y - 0.06, 0, 3.3, 0.06, 0.96, D, { b: 0.01 });
    const T = (u: number, v: number): V3 => {
      const x = -1.72 + u * 3.44,
        w = (v - 0.5) * 2,
        q = Math.abs(w),
        z = q < 0.62 ? (w / 0.62) * 0.5 : Math.sign(w) * (0.51 + 0.035 * Math.sin(x * 9 + s) * (q - 0.62) * 2.6),
        y = q < 0.62 ? Y + 0.012 : Y - (q - 0.62) * (1.1 + 0.25 * Math.sin(x * 1.7 + s));
      return [x, y, -z];
    };
    patch(
      g,
      24,
      10,
      T,
      (p, u, v) => {
        const w = Math.abs(v - 0.5) * 2;
        return w > 0.86 ? (Math.round(u * 24) % 2 && w < 0.95 ? C('#ddd3bd') : dk('#a8281e', 0.9)) : BI(p);
      },
      { hole: (i, k) => k == 0 && i > 15 && i < 19 }
    );
    for (const q of [-1, 1])
      patch(
        g,
        5,
        3,
        (u, v) => [q * (1.72 + 0.02 * Math.sin(u * 9)), Y - v * 0.3, (u - 0.5) * q * -1.0],
        (p, u, v) => (v > 0.8 ? C('#a8281e') : BI(p)),
        { both: true }
      );
    // jídlo: chleby, mísy, ovoce, sýr
    const y = Y + 0.015;
    for (const [x, z, R, c] of [
      [-1.15, 0.12, 0.2, '#c98d45'],
      [0.12, 0.2, 0.19, '#d09a50']
    ] as [number, number, number, Cl][]) {
      g.push().t(x, y, z);
      rot(
        g,
        [
          [R, 0],
          [R * 1.06, 0.035],
          [R * 0.86, 0.075],
          [0, 0.07]
        ],
        c,
        { seg: 13 }
      );
      (g.push().t(0, 0.076, 0),
        rot(
          g,
          [
            [R * 0.62, 0],
            [0, 0.012]
          ],
          '#ecd68c',
          { seg: 10 }
        ),
        g.pop());
      g.pop();
    }
    (g.push().t(-0.5, y, 0.02),
      rot(
        g,
        [
          [0.1, 0],
          [0.25, 0.09],
          [0.27, 0.11],
          [0.22, 0.08],
          [0, 0.06]
        ],
        '#8f4a2c',
        { seg: 13 }
      ));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        q = 0.055 * Math.sqrt(i) + 0.01;
      (g.push().t(Math.cos(a) * q, 0.12 + (i < 3 ? 0.07 : 0), Math.sin(a) * q),
        blob(g, 0.062, 0.058, 0.062, i % 3 == 2 ? '#c98a2c' : '#a5251c', { seg: 6, n: 4 }),
        g.pop());
    }
    g.pop();
    // hrozny
    g.push().t(0.62, y, 0.05);
    kv(g, 0, 0, 0, 0.42, 0.025, 0.28, '#8a6038', { b: 0.01 });
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      (g.push().t(-0.13 + t * 0.26, 0.055 + 0.035 * (i % 3), (i % 4) * 0.045 - 0.07),
        blob(g, 0.034, 0.034, 0.034, dk('#4d2a56', 0.8 + (i % 3) * 0.25), { seg: 5, n: 3 }),
        g.pop());
    }
    g.pop();
    // džbán, převržený pohár s rozlitým vínem, svícen
    (g.push().t(1.12, y, 0.14),
      rot(
        g,
        [
          [0.09, 0],
          [0.15, 0.1],
          [0.15, 0.2],
          [0.07, 0.32],
          [0.065, 0.4],
          [0.095, 0.44]
        ],
        '#a5532e',
        { seg: 11, both: true }
      ),
      pipe(
        g,
        crv(
          [
            [0.07, 0.4, 0],
            [0.2, 0.36, 0],
            [0.2, 0.22, 0],
            [0.14, 0.16, 0]
          ],
          7
        ),
        0.018,
        '#8f4424',
        { seg: 4 }
      ),
      g.pop());
    louzicka(g, 0.86, y + 0.004, -0.14, 0.24, 0.13, s);
    (g
      .push()
      .t(0.92, y + 0.05, -0.06)
      .rz(PI / 2 - 0.1)
      .ry(0.5),
      rot(
        g,
        [
          [0.045, 0],
          [0.012, 0.025],
          [0.012, 0.08],
          [0.05, 0.11],
          [0.055, 0.18]
        ],
        '#b5a06a',
        { seg: 8, both: true, e: -0.5 }
      ),
      g.pop());
    for (const x of [-0.82, 0.38]) {
      const sv = !!o.on;
      valec(g, [x, y, -0.18], [x, y + 0.2, -0.18], 0.028, '#e2dac4', 6);
      rot(
        g.push().t(x, y, -0.18),
        [
          [0.07, 0],
          [0.075, 0.03],
          [0.03, 0.04]
        ],
        '#8f7a45',
        { seg: 8 }
      );
      g.pop();
      if (sv) {
        const [c, e] = zar('#ffb347', 1);
        (g.push().t(x, y + 0.2, -0.18),
          rot(
            g,
            [
              [0.004, 0],
              [0.024, 0.035],
              [0.012, 0.075],
              [0, 0.11]
            ],
            c,
            { seg: 5, e, j: 0 }
          ),
          g.pop());
      }
    }
    // roh na pití, talíře
    pipe(
      g,
      crv(
        [
          [-0.1, y + 0.04, -0.22],
          [0.04, y + 0.04, -0.3],
          [0.18, y + 0.07, -0.26],
          [0.24, y + 0.14, -0.18]
        ],
        8
      ),
      [0.045, 0.043, 0.04, 0.034, 0.028, 0.022, 0.016, 0.01, 0.004],
      '#3a2c22',
      { seg: 6 }
    );
    for (const [x, z] of [
      [-1.42, -0.2],
      [-0.95, 0.36],
      [-0.25, 0.38],
      [0.42, 0.38],
      [1.45, -0.16],
      [0.88, 0.36]
    ])
      (g.push().t(x, y, z),
        rot(
          g,
          [
            [0.05, 0],
            [0.11, 0.022],
            [0.115, 0.026],
            [0.06, 0.012],
            [0, 0.012]
          ],
          '#cfd2cc',
          { seg: 9, e: -0.4 }
        ),
        g.pop());
    // lavice: jedna stojí, druhá převržená
    const lav = () => {
      kv(g, 0, 0.4, 0, 2.7, 0.06, 0.26, D, { b: 0.012 });
      for (const x of [-1.1, 1.1]) for (const q of [-1, 1]) nos(g, [x + 0.04 * Math.sign(x), 0, q * 0.12], [x, 0.41, q * 0.08], 0.06, 0.06, D);
    };
    (g.push().t(-0.1, 0, -0.82).ry(0.02), lav(), g.pop());
    (g.push().t(0.15, 0.14, 0.5).ry(-0.04).rx(1.42), lav(), g.pop());
  },
  zidka_kamen(g, r) {
    const s = r.f(0, 40),
      K: Cl[] = ['#8f897b', '#7d776a', '#a19a8a', '#6e6a60', '#94866f'],
      kam = (x: number, y: number, z: number, w: number, h: number, d: number) => {
        g.push().t(x, y, z).ry(r.f(-0.12, 0.12)).rz(r.f(-0.05, 0.05));
        const c = dk(r.pick(K), r.f(0.8, 1.15));
        kamen(g, r, w, h, d, p => mx(c, '#b9a04a', 0.7 * sst(0.7, 0.78, nz2(p[0] * 5 + x * 3 + s, p[1] * 5 + y * 4, p[2] * 5))));
        g.pop();
      };
    kv(g, 0, 0, 0, 2.86, 0.46, 0.4, '#2a251f', { plain: true });
    for (const x of [-0.95, 1.2]) kv(g, x, 0.4, 0, x < 0 ? 0.95 : 0.45, 0.36, 0.34, '#2a251f', { plain: true });
    for (let i = 0; i < 12; i++)
      kam(
        lp(-0.05, 1.05, i / 11),
        0.36 + 0.16 * Math.abs(i / 11 - 0.52) * 2 + r.f(0, 0.05),
        r.f(-0.12, 0.12),
        r.f(0.17, 0.27),
        r.f(0.1, 0.17),
        r.f(0.2, 0.3)
      );
    // řádky kamenů na sucho, líc vpředu i vzadu, vršek vydrolený
    let y = 0;
    for (let l = 0; l < 5; l++) {
      const h = [0.24, 0.2, 0.19, 0.17, 0.16][l],
        z0 = lp(0.3, 0.2, l / 4);
      for (const q of [1, -1]) {
        let x = -1.5;
        while (x < 1.46) {
          let w = r.f(0.2, 0.46);
          if (x + w > 1.4) w = 1.5 - x;
          const cx = x + w / 2,
            dir = 0.98 - 0.42 * Math.exp(-(((cx - 0.55) / 0.42) ** 2)) - 0.12 * nz(cx * 2 + s, 1);
          if (y + h * 0.5 < dir) kam(cx, y, q * z0, w * 0.97, h * 0.96, q > 0 ? 0.34 : 0.3);
          x += w;
        }
      }
      if (l == 1) for (const x of [1.36]) kam(x, y, 0, 0.26, h, 0.5);
      y += h;
    }
    for (const [x, w] of [
      [-1.2, 0.5],
      [-0.66, 0.46],
      [-0.1, 0.44],
      [1.24, 0.44]
    ])
      kam(x, y - 0.16 * nz(x * 3, s) - 0.03, 0, w, 0.15, 0.5);
    // vypadlé kameny, suchá tráva
    for (const [x, z, w] of [
      [0.5, 0.36, 0.24],
      [0.86, 0.38, 0.17],
      [0.2, 0.4, 0.14],
      [0.66, 0.38, 0.18]
    ])
      (g
        .push()
        .t(x, 0, z)
        .ry(r() * 3),
        kamen(g, r, w, w * 0.66, w * 0.6, dk(r.pick(K), 1)),
        g.pop());
    for (let i = 0; i < 24; i++) {
      const x = r.f(-1.42, 1.42),
        z = r.f(0.4, 0.47),
        h = r.f(0.1, 0.28);
      t3(g, [x - 0.018, 0, z], [x + 0.018, 0, z], [x + r.f(-0.06, 0.06), h, z], '#7a6a42', '#7a6a42', '#c2a868');
    }
  },
  sudy_vino(g, r) {
    const s = r.f(0, 40),
      sudD = (k: number, vic: boolean) => {
        const L = 0.86,
          PR: V2[] = [
            [0.31, -L / 2],
            [0.36, -L * 0.3],
            [0.385, 0],
            [0.36, L * 0.3],
            [0.31, L / 2]
          ],
          n = 16;
        g.push().rx(PI / 2);
        patch(
          g,
          n,
          4,
          (u, v) => {
            const a = -u * TAU,
              [q, y] = PR[Math.round(v * 4)];
            return [Math.cos(a) * q, y, Math.sin(a) * q];
          },
          (p, u) => dk('#8a5a34', 0.68 + 0.5 * nz(Math.round(u * n) * 2.7 + k, s) + 0.1 * nz(p[1] * 9, k)),
          { wrap: true, flat: true, j: 0.09 }
        );
        for (const y of [-0.38, -0.22, 0.22, 0.38]) {
          const q = lp(0.385, 0.31, (Math.abs(y) / (L / 2)) ** 1.6) + 0.012;
          rot(
            g,
            [
              [q, y - 0.028],
              [q, y + 0.028]
            ],
            worn('#5b5650', 0.5, { s: s + k, f: 5 }),
            { seg: n, e: -0.35 }
          );
        }
        g.pop();
        // dno z prken
        for (const q of [1, -1]) {
          g.push().t(0, 0, q * (L / 2 - 0.035));
          if (q < 0) g.ry(PI);
          for (let i = 0; i < 6; i++) {
            const x0 = -0.3 + i * 0.1,
              x1 = x0 + 0.095,
              H = (x: number) => Math.sqrt(Math.max(0, 0.305 ** 2 - x * x)),
              c = dk('#a57442', 0.72 + 0.45 * nz(i * 3.1 + k * 7, s));
            q4(g, [x0, -H(x0), 0], [x1, -H(x1), 0], [x1, H(x1), 0], [x0, H(x0), 0], dk(c, 0.8), dk(c, 0.8), c, c);
          }
          if (vic && q > 0) {
            valec(g, [0, -0.17, 0], [0, -0.17, 0.09], 0.028, '#b5924a', 7, { e: -0.4 });
            kv(g, 0, -0.14, 0.05, 0.03, 0.09, 0.03, '#b5924a', { plain: true });
          }
          g.pop();
        }
      };
    // dva sudy v kolébce, třetí nahoře
    for (const z of [-0.26, 0.26]) {
      nos(g, [-0.96, 0.08, z], [0.96, 0.08, z], 0.1, 0.13, drev('#5e4632', s), { n: 3 });
      for (const x of [-0.84, 0, 0.84]) (g.push().t(x, 0.14, z), t3(g, [-0.15, 0, 0.04], [0.15, 0, 0.04], [0, 0.16, 0.04], '#5e4632'), g.pop());
    }
    (g.push().t(-0.42, 0.5, 0).rz(0.4), sudD(1, true), g.pop());
    (g.push().t(0.42, 0.5, 0).rz(1.4), sudD(2, false), g.pop());
    (g.push().t(0.02, 1.13, -0.02).rz(-0.3).ry(0.04), sudD(3, false), g.pop());
    // čep kape do dřevěné misky, rudá kaluž
    g.push().t(-0.4, 0, 0.42);
    louze(g, 0.32, 0.07, p => dk('#6b141c', 0.8 + 0.5 * nz(p[0] * 9, p[2] * 9)), s, -1, 0.012, 12);
    g.pop();
    pipe(
      g,
      [
        [-0.375, 0.3, 0.455],
        [-0.375, 0.02, 0.46]
      ],
      [0.012, 0.016],
      '#7a1620',
      { seg: 4, e: -0.8 }
    );
    // svazek révy se suchými listy a hroznem
    pipe(
      g,
      crv(
        [
          [0.1, 1.5, 0.2],
          [0.42, 1.36, 0.4],
          [0.72, 1.1, 0.42],
          [0.86, 0.8, 0.44]
        ],
        9
      ),
      0.018,
      '#5a4030',
      { seg: 4 }
    );
    for (let i = 0; i < 14; i++) {
      const t = r(),
        x = lp(0.15, 0.86, t),
        yy = lp(1.5, 0.8, t ** 1.3),
        w = r.f(0.05, 0.085);
      t3(g, [x - w, yy + 0.03, 0.44], [x, yy - w * 1.7, 0.47], [x + w, yy + 0.02, 0.45], i % 3 ? '#a8432a' : '#c98a34');
    }
    for (let i = 0; i < 12; i++)
      (g.push().t(0.6 + (i % 3) * 0.05 - 0.05, 1.02 - Math.floor(i / 3) * 0.055, 0.44 + (i % 2) * 0.02),
        blob(g, 0.035, 0.035, 0.035, '#4d2a56', { seg: 5, n: 3 }),
        g.pop());
  },
  pec_tone(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      HL = (p: V3): C3 =>
        mx(
          dk('#b07a50', 0.72 + 0.5 * nz2(p[0] * 4 + s, p[1] * 5, p[2] * 4)),
          '#2a1d16',
          0.75 * sst(0.72, 0.98, p[1]) * nz2(p[0] * 6, p[2] * 6 + s) * 1.3
        ),
      K = 0.3;
    // hliněný zvon s otvorem nahoře; uvnitř žár
    rot(
      g,
      [
        [0.46, 0],
        [0.47, 0.1],
        [0.46, 0.4],
        [0.42, 0.66],
        [0.35, 0.84],
        [0.33, 0.9],
        [0.29, 0.93],
        [0.25, 0.9],
        [0.26, 0.8]
      ],
      HL,
      { seg: 18 }
    );
    rot(
      g,
      [
        [0.26, 0.8],
        [0.35, 0.55],
        [0.33, 0.32]
      ],
      p => (on ? mx(dk('#ff7a22', K), dk('#8a2a10', K * 1.4), sst(0.4, 0.85, p[1])) : C('#2a1d16')),
      { seg: 16, flip: false, both: true, e: on ? 0.42 / K : 0 }
    );
    {
      const od = g.nor.length;
      patch(
        g,
        14,
        4,
        (u, v) => {
          const a = -u * TAU,
            q = (1 - v) * 0.31;
          return [Math.cos(a) * q, 0.62 + 0.03 * nz(u * 9, v * 5, s), Math.sin(a) * q];
        },
        p => (on ? mx(dk('#ff8a2a', K), '#2a100a', sst(0.5, 0.66, nz2(p[0] * 9 + s, p[2] * 9))) : mx('#4a3a30', '#1d1613', nz(p[0] * 9, p[2] * 9))),
        {
          wrap: true,
          e: (u, v) => {
            const a = -u * TAU,
              q = (1 - v) * 0.31;
            return on ? (0.6 * (1 - sst(0.48, 0.64, nz2(Math.cos(a) * q * 9 + s, Math.sin(a) * q * 9)))) / K : 0;
          }
        }
      );
      bezSnehu(g, od);
    }
    // praskliny s prosvitem, průduch dole
    for (const [a, y0, L] of [
      [1.1, 0.72, 0.42],
      [0.35, 0.6, 0.34],
      [2.0, 0.5, 0.3]
    ] as V3[]) {
      let A = a,
        y = y0;
      for (let k = 0; k < 4; k++) {
        const B = A + r.f(-0.12, 0.14),
          yy = y - L / 4,
          q = (y: number) => (y > 0.66 ? lp(0.42, 0.35, (y - 0.66) / 0.18) : lp(0.465, 0.42, sst(0.3, 0.66, y))) + 0.006,
          P = (w: number, y: number, d: number): V3 => [Math.cos(w + d) * q(y), y, Math.sin(w + d) * q(y)],
          [c, e] = zar('#ff6a1a', 0.45);
        q4(g, P(B, yy, 0.016), P(B, yy, -0.016), P(A, y, -0.02), P(A, y, 0.02), on ? c : '#1d1512', undefined, undefined, undefined, on ? e : 0);
        A = B;
        y = yy;
      }
    }
    g.push().ry(0.55).t(0, 0, 0.455);
    {
      const [c, e] = zar('#ff7a22', 0.5);
      ext(g, klenba(0.22, 0.2, 0, 4), 0, on ? c : '#14100d', undefined, { back: false, e: on ? e : 0 });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * PI;
      kv(g, Math.cos(a) * 0.15, 0.04 + Math.sin(a) * 0.15, 0, 0.08, 0.07, 0.05, dk('#8f5a3c', r.f(0.8, 1.1)), { b: 0.01, rz: a });
    }
    g.pop();
    // prkno s chleby opřené o pec, háček
    kv(g, -0.1, 0.02, 0.42, 0.62, 0.03, 0.12, '#9a7448', { b: 0.008 });
    for (const [x, a] of [
      [-0.27, 0.35],
      [0.0, 0.2]
    ])
      (g.push().t(x, 0.075, 0.42).ry(a),
        blob(g, 0.15, 0.045, 0.05, p => mx('#d9a55c', '#8f5526', sst(0.2, 1, p[1] / 0.045) * 0.6), { seg: 9, n: 5 }),
        g.pop());
    pipe(
      g,
      [
        [0.36, 1.02, 0.12],
        [0.1, 0.96, 0.08],
        [-0.02, 0.93, 0.06],
        [-0.05, 0.86, 0.05]
      ],
      0.012,
      KOV,
      { seg: 4 }
    );
    // poklop ležící stranou
    (g.push().t(0.33, 0.12, 0.36).rx(-0.35), priruba(g, [0, 0, 0], [0, 0, 1], 0.12, 0.025, '#5a3e2a', 12), g.pop());
  },
  // ——— kazachstán ———
  jurta(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      R = 2.3,
      YW = 1.5,
      PL = (p: V3): C3 => {
        const a = Math.atan2(p[2], p[0]),
          k = nz2(a * 2.2 + s, p[1] * 1.6);
        return mx(
          mx(dk('#d6ccb6', 0.76 + 0.34 * k), '#6b5a44', 0.5 * sst(0.5, 0, p[1])),
          '#8a7458',
          0.55 * sst(0.62, 0.68, nz2(a * 1.6 + 9, p[1] * 1.1 + s))
        );
      },
      W = (a: number, q: number, y: number): V3 => [Math.cos(a) * q, y, Math.sin(a) * q],
      DA = PI / 2,
      dw = 0.24,
      // utržená plsť vpravo: je vidět dřevěná mříž
      dira = (a: number, y: number) => Math.abs(a - 0.42) < 0.42 * (0.75 + 0.4 * nz(y * 3 + s, 2)) && y > 0.2 && y < 1.2 + 0.15 * Math.sin(a * 9);
    rot(
      g,
      [
        [2.44, 0],
        [2.4, 0.1],
        [2.2, 0.14]
      ],
      '#6b5a44',
      { seg: 28 }
    );
    const n = 44;
    patch(
      g,
      n,
      6,
      (u, v) => {
        const a = u * TAU,
          y = 0.05 + v * (YW - 0.05);
        return W(a, R + 0.03 * Math.sin(a * 11 + s) * (1 - v) + 0.02 * (Math.round(u * n) % 2), y);
      },
      PL,
      {
        wrap: true,
        flip: true,
        hole: (i, k) => {
          const a = ((i + 0.5) / n) * TAU,
            y = 0.05 + ((k + 0.5) / 6) * (YW - 0.05);
          return Math.abs(a - DA) < dw || dira(a, y);
        }
      }
    );
    // mříž a teplý vnitřek v díře
    {
      const [c, e] = zar('#ff9a3c', 0.3),
        A = (t: number) => lp(-0.08, 0.92, t);
      for (let i = 0; i < 5; i++)
        q4(
          g,
          W(A((i + 1) / 5), R - 0.22, 0.12),
          W(A(i / 5), R - 0.22, 0.12),
          W(A(i / 5), R - 0.22, 1.42),
          W(A((i + 1) / 5), R - 0.22, 1.42),
          on ? dk(c, 0.5) : '#15100c',
          on ? dk(c, 0.5) : '#15100c',
          on ? c : '#1d1611',
          on ? c : '#1d1611',
          on ? e : 0
        );
      for (let i = -3; i < 9; i++)
        for (const q of [-1, 1]) {
          const a0 = A(i / 7),
            P: V3[] = [];
          for (let k = 0; k <= 3; k++) {
            const a = a0 + q * (k / 3) * 0.42,
              y = 0.12 + (k / 3) * 1.3;
            if (a > -0.1 && a < 0.95) P.push(W(a, R - 0.05 + 0.02 * q, y));
          }
          for (let k = 0; k < P.length - 1; k++) nos(g, P[k], P[k + 1], 0.05, 0.03, '#9a5a34', { cap: false });
        }
    }
    // střecha: kužel přechází do kopule, švy a záplata
    const ST: V2[] = [
      [R + 0.1, YW - 0.08],
      [R + 0.02, YW + 0.05],
      [1.95, 1.92],
      [1.42, 2.36],
      [0.9, 2.68],
      [0.52, 2.84]
    ];
    patch(
      g,
      32,
      5,
      (u, v) => {
        const [q, y] = ST[Math.round(v * 5)],
          a = u * TAU;
        return W(a, q * (1 + 0.012 * (Math.round(u * 32) % 2 ? 1 : -1)), y - 0.03 * nz(a * 4, v * 3, s));
      },
      p => dk(PL([p[0], p[1] * 0.6 + 0.6, p[2]]), 1.02),
      { wrap: true, flip: true }
    );
    // vzorovaný pás pod okapem
    const m = 56;
    for (let S = 0; S < m; S += 4)
      tiles(
        g,
        4,
        5,
        (u, v) => {
          const a = PI / 2 + dw + (1 - (S + u * 4) / m) * (TAU - 2 * dw);
          return W(a, R + 0.085, 0.99 + v * 0.36);
        },
        (j, k) => {
          const i = S + j,
            a = PI / 2 + dw + (1 - (i + 0.5) / m) * (TAU - 2 * dw),
            am = a % TAU;
          if (dira(am, 0.96 + k * 0.07) && k < 3) return null;
          const q = Math.abs((i % 8) - 3.5);
          return k == 0 || k == 4 ? '#7a2a1e' : k == 2 ? (q < 1.6 ? '#d49a34' : '#a5321f') : q < 1 ? '#a5321f' : q < 2.6 ? '#e2d8c0' : '#a5321f';
        },
        { merge: true }
      );
    // lana přes střechu a kolem stěny
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.16,
        b = a + (i % 2 ? 0.34 : -0.34);
      pipe(
        g,
        ST.slice()
          .reverse()
          .map(([q, y], k) => W(lp(a, b, k / 5), q + 0.035, y + 0.035)),
        0.02,
        '#6b4a30',
        { seg: 4 }
      );
    }
    for (const y of [0.4, 0.78])
      for (let i = 0; i < 26; i++) {
        const a = PI / 2 + dw + 0.03 + (i / 26) * (TAU - 2 * dw - 0.06),
          b = a + (TAU - 2 * dw - 0.06) / 26;
        if (dira(((a + b) / 2) % TAU, y)) continue;
        nos(g, W(b, R + 0.05, y), W(a, R + 0.05, y), 0.045, 0.02, '#6b4a30', { up: [0, 1, 0], cap: false });
      }
    // vrcholový kruh s kouřovodem
    rot(
      g,
      [
        [0.56, 2.8],
        [0.58, 2.9],
        [0.5, 2.96],
        [0.44, 2.92]
      ],
      '#a5321f',
      { seg: 16 }
    );
    rot(
      g,
      [
        [0.46, 2.9],
        [0, 2.94]
      ],
      on ? '#5a2c12' : '#17110d',
      { seg: 12, e: on ? 0.6 : 0 }
    );
    for (const q of [0, PI / 2])
      pipe(
        g,
        Array.from({ length: 7 }, (_, i) => {
          const t = (i / 6) * PI;
          return [Math.cos(t) * 0.5 * Math.cos(q), 2.93 + Math.sin(t) * 0.16, Math.cos(t) * 0.5 * Math.sin(q)] as V3;
        }),
        0.025,
        '#a5321f',
        { seg: 4 }
      );
    valec(g, [-0.18, 2.86, -0.2], [-0.18, 3.42, -0.2], 0.09, '#3a332d', 8);
    rot(
      g.push().t(-0.18, 3.44, -0.2),
      [
        [0.16, 0],
        [0.02, 0.09]
      ],
      '#3a332d',
      { seg: 8 }
    );
    g.pop();
    // vchod: malované zárubně, otevřené křídlo, srolovaná plsť
    g.push().t(0, 0, R + 0.02);
    {
      const [c, e] = zar('#ffa446', 0.55);
      ext(
        g,
        [
          [-0.48, 0.08],
          [0.48, 0.08],
          [0.48, 1.42],
          [-0.48, 1.42]
        ],
        0,
        on ? p => dk(c, lp(0.4, 1.1, sst(0.1, 1.2, p[1]))) : '#17110d',
        undefined,
        { back: false, e: on ? e : 0 }
      );
    }
    g.t(0, 0, 0.04);
    for (const x of [-0.52, 0.52]) kv(g, x, 0, 0, 0.13, 1.5, 0.12, worn('#c2622a', 0.2, { s, f: 4, rust: '#7d6245' }), { b: 0.015 });
    kv(g, 0, 1.42, 0, 1.24, 0.15, 0.14, worn('#c2622a', 0.2, { s, f: 4, rust: '#7d6245' }), { b: 0.015 });
    kv(g, 0, 0, 0.05, 1.2, 0.12, 0.2, '#6b4a30', { b: 0.02 });
    for (let i = 0; i < 5; i++)
      (g
        .push()
        .t(-0.48 + i * 0.24, 1.495, 0.074)
        .rz(PI / 4),
        kv(g, 0, -0.035, 0, 0.07, 0.07, 0.01, i % 2 ? '#e2d8c0' : '#2f9c9a', { plain: true }),
        g.pop());
    g.push().t(0.46, 0.12, 0.05).ry(-1.95);
    kv(g, -0.42, 0, 0, 0.82, 1.28, 0.05, worn('#c2622a', 0.2, { s: s + 3, f: 4, rust: '#7d6245' }), { b: 0.012 });
    for (const y of [0.12, 0.72]) {
      g.push().t(-0.42, y, 0);
      for (const q of [-1, 1])
        (kv(g, 0, 0, q * 0.03, 0.56, 0.46, 0.012, '#2f7f86', { plain: true }),
          kv(g, 0, 0.13, q * 0.038, 0.24, 0.2, 0.012, '#d9a53c', { plain: true }));
      g.pop();
    }
    g.pop();
    valec(g, [-0.62, 1.66, 0.02], [0.62, 1.66, 0.02], 0.1, dk('#c9bea6', 0.9), 8);
    g.pop();
  },
  velbloud(g, r) {
    const s = r.f(0, 40),
      SR = (p: V3): C3 => dk('#cf9f66', 0.68 + 0.5 * nz2(p[0] * 5 + s, p[1] * 4, p[2] * 5) + 0.12 * sst(0.2, 1, p[1])),
      TS = (p: V3): C3 => dk('#70472a', 0.65 + 0.6 * nz2(p[0] * 9 + s, p[1] * 6, p[2] * 9));
    g.push().t(-0.1, 0, 0).s(0.88, 1, 0.98);
    // ležící tělo, dva hrby, zadní mírně převislý
    (g.push().t(-0.08, 0.46, 0), blob(g, 0.72, 0.38, 0.36, SR, { seg: 16, n: 9, pow: 0.86, amp: 0.07, s }), g.pop());
    for (const [x, h, k] of [
      [-0.47, 0.54, -0.12],
      [0.2, 0.6, 0.05]
    ] as V3[]) {
      g.push().t(x, 0.64, 0);
      patch(
        g,
        12,
        6,
        (u, v) => {
          const i = Math.round(v * 6),
            a = -u * TAU,
            q = [0.31, 0.29, 0.25, 0.205, 0.15, 0.085, 0][i],
            t = [0, 0.22, 0.48, 0.7, 0.86, 0.97, 1][i];
          return [Math.cos(a) * q + k * t * t, h * t, Math.sin(a) * q * 0.86 + (k < 0 ? 0.13 * t * t * t : 0)];
        },
        p => mx(SR([p[0] + x, p[1] + 0.6, p[2]]), TS(p), sst(0.3, 0.52, p[1])),
        { wrap: true, j: 0.08 }
      );
      // huňatý chomáč na vršku
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          y = h * (0.62 + 0.3 * (i / 9)),
          q = lp(0.2, 0.09, i / 9),
          X = Math.cos(a) * q + k * 0.7,
          Z = Math.sin(a) * q * 0.86;
        t3(
          g,
          [X - Math.sin(a) * 0.05, y + 0.05, Z + Math.cos(a) * 0.05],
          [X + Math.sin(a) * 0.05, y + 0.05, Z - Math.cos(a) * 0.05],
          [X + Math.cos(a) * 0.075, y - 0.13, Z + Math.sin(a) * 0.075],
          dk('#6b4426', 1.1),
          dk('#6b4426', 1.1),
          dk('#4a2d18', 0.9)
        );
      }
      g.pop();
    }
    (g.push().t(-0.5, 0.42, 0), blob(g, 0.36, 0.36, 0.38, SR, { seg: 11, n: 6, amp: 0.05, s: s + 3 }), g.pop());
    // krk a hlava
    pipe(
      g,
      crv(
        [
          [0.5, 0.5, 0],
          [0.78, 0.46, 0.0],
          [0.96, 0.72, 0.01],
          [0.92, 1.1, 0.02],
          [0.88, 1.42, 0.03],
          [0.93, 1.6, 0.03]
        ],
        14
      ),
      [0.28, 0.26, 0.23, 0.2, 0.18, 0.165, 0.15, 0.14, 0.13, 0.12, 0.115, 0.11, 0.108, 0.105, 0.1],
      SR,
      { seg: 9 }
    );
    // hříva pod krkem
    for (let i = 0; i < 22; i++) {
      const t = i / 21,
        y = lp(0.38, 1.4, t),
        x = lp(0.92, 0.98, sst(0, 0.35, t)) + 0.1 * Math.sin(t * PI) - 0.02,
        z = r.f(-0.07, 0.09),
        w = r.f(0.03, 0.055);
      t3(
        g,
        [x - 0.06, y + 0.06, z - w],
        [x + 0.07, y - r.f(0.1, 0.2), z],
        [x - 0.02, y + 0.06, z + w],
        TS([x, y, z]),
        dk(TS([x, y, z]), 0.75),
        TS([x, y, z])
      );
    }
    g.push().t(0.95, 1.68, 0.035).ry(-0.35).rz(-0.16);
    blob(g, 0.15, 0.115, 0.095, SR, { seg: 9, n: 6, s });
    pipe(
      g,
      [
        [0.05, 0.0, 0],
        [0.2, -0.045, 0],
        [0.31, -0.07, 0],
        [0.33, -0.075, 0]
      ],
      [0.09, 0.072, 0.062, 0.03],
      SR,
      { seg: 8, cap: true }
    );
    q4(g, [0.31, -0.115, 0.045], [0.345, -0.11, 0], [0.345, -0.06, 0], [0.31, -0.06, 0.05], '#3a2a20');
    for (const q of [-1, 1]) {
      t3(g, [-0.09, 0.07, q * 0.06], [-0.05, 0.08, q * 0.09], [-0.12, 0.19, q * 0.1], '#8a5c36');
      (g.push().t(0.085, 0.045, q * 0.083), g.sph(0.017, '#0f0c0a', { seg: 5 }), g.pop());
    }
    blob(g.push().t(-0.03, 0.09, 0), 0.09, 0.06, 0.06, TS, { seg: 6, n: 4 });
    g.pop();
    // ohlávka
    for (const [x, R0] of [
      [0.07, 0.108],
      [0.2, 0.082]
    ])
      pipe(
        g,
        Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8) * TAU;
          return [x, -0.015 - x * 0.12 + Math.sin(a) * R0, Math.cos(a) * R0 * 0.92] as V3;
        }),
        0.012,
        '#b02a1c',
        { seg: 4 }
      );
    g.pop();
    pipe(
      g,
      crv(
        [
          [1.1, 1.6, 0.1],
          [0.98, 1.15, 0.26],
          [0.72, 0.9, 0.34],
          [0.35, 0.86, 0.34]
        ],
        9
      ),
      0.013,
      '#b02a1c',
      { seg: 3 }
    );
    // složené nohy
    for (const q of [-1, 1]) {
      pipe(
        g,
        crv(
          [
            [0.36, 0.34, q * 0.27],
            [0.62, 0.17, q * 0.31],
            [0.5, 0.07, q * 0.33],
            [0.12, 0.06, q * 0.34]
          ],
          8
        ),
        [0.12, 0.1, 0.085, 0.07, 0.06, 0.055, 0.055, 0.065, 0.04],
        SR,
        { seg: 6 }
      );
      pipe(
        g,
        crv(
          [
            [-0.55, 0.42, q * 0.24],
            [-0.28, 0.22, q * 0.36],
            [-0.5, 0.08, q * 0.36],
            [-0.78, 0.06, q * 0.34]
          ],
          8
        ),
        [0.17, 0.15, 0.12, 0.09, 0.075, 0.06, 0.055, 0.06, 0.04],
        SR,
        { seg: 6 }
      );
    }
    pipe(
      g,
      crv(
        [
          [-0.78, 0.56, 0],
          [-0.86, 0.4, 0.05],
          [-0.85, 0.18, 0.08]
        ],
        5
      ),
      [0.035, 0.03, 0.02, 0.018, 0.03, 0.004],
      TS,
      { seg: 5 }
    );
    // vzorovaná houně mezi hrby, střapce, vaky
    const HO = (i: number, k: number): Cl => {
      const m = Math.min(k, 15 - k),
        q = Math.abs((i % 4) - 1.5);
      return i == 0 || i == 7 ? '#d9a53c' : m == 0 ? '#1d2c3c' : m == 1 ? '#d9a53c' : m == 3 ? (q < 1 ? '#e2d8c0' : '#2f7f86') : '#a5281c';
    };
    tiles(
      g,
      8,
      16,
      (u, v) => {
        const w = (v - 0.5) * 2,
          a = w * 1.75,
          x = -0.33 + u * 0.44;
        return [x, 0.44 + Math.cos(a) * 0.42 + (Math.abs(w) < 0.3 ? 0.0 : 0), -Math.sin(a) * 0.41 * (1 + 0.04 * Math.abs(w))];
      },
      HO,
      { both: true, j: 0.08 }
    );
    for (const q of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = -0.31 + i * 0.08;
        t3(g, [x - 0.025, 0.36, q * 0.42], [x, 0.2, q * 0.45], [x + 0.025, 0.36, q * 0.42], i % 2 ? '#d9a53c' : '#a5281c');
      }
    g.pop();
  },
  stupen_rakety(g, r, o) {
    const s = r.f(0, 40),
      R = 1.2,
      BI = worn('#c6c2b4', 0.3, { s, f: 0.9, rust: '#8a5a3c' }),
      OR = worn('#b5622c', 0.34, { s: s + 5, f: 1.4 }),
      ME = worn('#a5643c', 0.4, { s: s + 9, f: 3, rust: '#3c2318' }),
      SA = (p: V3): C3 => {
        let c = p[0] > 1.75 ? OR(p) : BI(p);
        if (p[0] > -1.05 && p[0] < -0.72) c = mx(c, '#a5281c', 0.85);
        return mx(c, '#1b1714', 0.85 * sst(0.52, 0.74, nz2(p[0] * 0.55 + s, Math.atan2(p[2], p[1]) * 1.2) + 0.32 * sst(0.8, 2.6, p[0])));
      };
    // stupeň leží zabořený, přední konec utržený
    g.push().t(-0.18, 1.13, -0.1).ry(0.05).rz(0.055).rx(0.5);
    const n = 24,
      XS = [-3.3, -2.7, -2.1, -1.45, -1.08, -0.7, 0, 0.75, 1.5, 1.78, 2.35],
      V = (i: number, q: number, x: number): V3 => {
        const a = -(i / n) * TAU;
        return [x, Math.cos(a) * q, Math.sin(a) * q];
      },
      okr = (i: number) => 0.55 * nz(i * 0.9 + s, 4) + (i % 3 == 0 ? 0.28 : 0),
      dir = (i: number, k: number) => (k == 2 && i > 1 && i < 5) || (k == 1 && i > 2 && i < 6) || (k == 3 && i == 2);
    patch(
      g,
      n,
      XS.length - 1,
      (u, v) => {
        const k = Math.round(v * (XS.length - 1)),
          i = Math.round(u * n) % n,
          x = k ? XS[k] : XS[0] + okr(i);
        return V(i, R * (k == 0 ? 0.96 + 0.1 * nz(i, s) : 1), x);
      },
      SA,
      { wrap: true, flip: false, j: 0.05, hole: dir }
    );
    // vnitřek: tma, prstence a podélníky viditelné utrženým koncem a dírou
    patch(
      g,
      14,
      2,
      (u, v) => {
        const a = -u * TAU;
        return [lp(-3.1, 1.0, v), Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86];
      },
      '#1a1613',
      { wrap: true, flip: true }
    );
    patch(
      g,
      14,
      2,
      (u, v) => {
        const a = -u * TAU,
          q = (1 - v) * R * 0.86;
        return [-1.9, Math.cos(a) * q, Math.sin(a) * q];
      },
      p => dk('#6b655a', 0.5 + 0.4 * nz(p[1] * 3, p[2] * 3, s)),
      { wrap: true, both: true }
    );
    for (const x of [-2.95, -2.3])
      for (let i = 0; i < n; i += 2) nos(g, V(i, R * 0.93, x), V(i + 2, R * 0.93, x), 0.09, 0.07, '#7a7468', { up: [1, 0, 0], cap: false });
    for (let i = 0; i < n; i += 3) nos(g, V(i, R * 0.93, -3.25 + okr(i)), V(i, R * 0.93, -1.6), 0.05, 0.06, '#7a7468', { cap: false });
    for (const x of [-1.08, -0.7, 0.75, 1.78, 2.35])
      patch(
        g,
        n,
        2,
        (u, v) => {
          const a = -u * TAU,
            k = Math.round(v * 2);
          return [x - 0.05 + 0.05 * k, Math.cos(a) * (R + (k == 1 ? 0.04 : 0)), Math.sin(a) * (R + (k == 1 ? 0.04 : 0))];
        },
        dk('#7a7468', 0.8),
        { wrap: true }
      );
    // číslo na boku
    napis(g, r.pick(['07', '12', '03', '19']), 0.96, '#a5281c', {
      t: 0.19,
      n: 5,
      f: (x, y) => {
        const a = 1.0 - y / R;
        return [x + 0.03, Math.cos(a) * (R + 0.022), Math.sin(a) * (R + 0.022)];
      }
    });
    // motorová část: dno a čtyři trysky
    patch(
      g,
      n,
      3,
      (u, v) => {
        const a = -u * TAU,
          q = [R, R * 0.8, R * 0.72, 0][Math.round(v * 3)],
          x = [2.35, 2.48, 2.4, 2.4][Math.round(v * 3)];
        return [x, Math.cos(a) * q, Math.sin(a) * q];
      },
      '#3a302a',
      { wrap: true }
    );
    for (let k = 0; k < 4; k++) {
      // vybrakovaný stupeň: trysky už někdo odvezl, zůstala po nich hrdla
      if (o.broken && k !== 2) {
        const a = (k / 4) * TAU + 0.5;
        g.push()
          .t(2.36, Math.cos(a) * 0.6, Math.sin(a) * 0.6)
          .rz(-PI / 2);
        rot(
          g,
          [
            [0.13, 0],
            [0.13, 0.1],
            [0.05, 0.1],
            [0.05, 0]
          ],
          '#1c1512',
          { seg: 10 }
        );
        g.pop();
        continue;
      }
      const a = (k / 4) * TAU + 0.5,
        q = 0.6,
        kr = k == 1 ? 0.24 : 0;
      g.push()
        .t(2.36, Math.cos(a) * q, Math.sin(a) * q)
        .rz(-PI / 2 + kr)
        .rx(kr);
      rot(
        g,
        [
          [0.13, 0],
          [0.13, 0.24],
          [0.18, 0.36],
          [0.3, 0.62],
          [0.42, 1.0],
          [0.44, 1.03],
          [0.3, 0.68],
          [0.12, 0.34]
        ],
        ME,
        { seg: 12 }
      );
      for (const y of [0.52, 0.8])
        rot(
          g,
          [
            [0.24 + (y - 0.5) * 0.36, y],
            [0.29 + (y - 0.5) * 0.36, y + 0.03],
            [0.26 + (y - 0.5) * 0.36, y + 0.06]
          ],
          '#6b4a34',
          { seg: 12 }
        );
      g.pop();
    }
    pipe(
      g,
      crv(
        [
          [1.9, 1.2, 0.1],
          [2.5, 1.18, 0.1],
          [2.72, 0.9, 0.2],
          [2.62, 0.62, 0.3]
        ],
        8
      ),
      0.07,
      '#8f8d84',
      { seg: 6 }
    );
    g.pop();
    // vyrytá brázda, odhozené plechy
    for (const [x, z, a, b, h] of [
      [-1.4, 0.98, 1.5, 0.42, 0.5],
      [1.0, 0.98, 1.2, 0.4, 0.42],
      [-2.9, 0.42, 0.85, 0.8, 0.42],
      [-0.6, -1.08, 2.2, 0.32, 0.45]
    ])
      (g.push().t(x, 0, z),
        mound(
          g,
          a,
          b,
          h,
          p => mx(dk('#8a6d48', 0.7 + 0.5 * nz2(p[0] * 2.4 + s, p[2] * 2.4)), '#3a2f24', 0.6 * sst(0.55, 0.75, nz2(p[0] * 1.4 + 7, p[2] * 1.4))),
          { s: s + x, seg: 11, n: 3, amp: 0.16 }
        ),
        g.pop());
    for (const [x, z, a, k] of [
      [-3.35, 1.0, 0.4, 0.5],
      [2.4, 1.1, 1.2, 0.42],
      [0.1, 1.12, 2.2, 0.36]
    ]) {
      g.push().t(x, 0.1, z).ry(a).rx(-0.35);
      patch(
        g,
        4,
        2,
        (u, v) => {
          const x = (u - 0.5) * 1.5 * k,
            y = (v - 0.5) * 1.1 * k;
          return [x + 0.1 * Math.sin(v * 5), 0.18 - 0.9 * x * x, -y];
        },
        p => SA([p[0] * 3 + 0.4, p[1] * 3, p[2] * 3]),
        { both: true, flat: true }
      );
      g.pop();
    }
  },
  vetrnik(g, r) {
    const s = r.f(0, 40),
      ZE = worn('#8a8d88', 0.42, { s, f: 2.4 }),
      LI = worn('#b9bcb4', 0.34, { s: s + 4, f: 3 }),
      CE = worn('#a82a1e', 0.3, { s: s + 7, f: 3 }),
      YT = 6.45,
      A = mezi(roh(-0.86, 0.86, -0.86, 0.86, 0), roh(-0.16, 0.16, -0.16, 0.16, YT));
    mriz(g, A, 6, 0.075, 0.075, ZE, {
      vzor: 'X',
      t: k => [0, 0.22, 0.42, 0.6, 0.76, 0.89, 1][k],
      chybi: (i, k) => (i == 0 && k == 3) || (i == 1 && k == 1)
    });
    for (const x of [-0.86, 0.86]) for (const z of [-0.86, 0.86]) kv(g, x * 0.98, 0, z * 0.98, 0.24, 0.14, 0.24, '#8f8a7e', { b: 0.02 });
    // plošinka, žebřík, táhlo čerpadla
    kv(g, 0, YT - 0.62, 0, 0.86, 0.05, 0.86, drev('#7d6245', s), { b: 0.01 });
    zebrik(g, [0.88, 0.05, 0.3], [0.3, YT - 0.6, 0.1], 0.32, 17, ZE, [0, 0, 1], 0.035);
    nos(g, [0, 0.5, 0], [0, YT, 0], 0.035, 0.035, TM, { n: 3 });
    valec(g, [0, 0, 0], [0, 0.95, 0], 0.09, CE, 8);
    pipe(
      g,
      crv(
        [
          [0, 0.8, 0.05],
          [0, 0.84, 0.3],
          [0, 0.72, 0.42],
          [0, 0.6, 0.43]
        ],
        7
      ),
      0.045,
      CE,
      { seg: 6 }
    );
    // hlava s růžicí lopatek, tři chybějí, jedna visí
    g.push()
      .t(0, YT + 0.1, 0)
      .ry(0.1);
    kv(g, 0, -0.1, 0, 0.22, 0.24, 0.42, ZE, { b: 0.04 });
    valec(g, [0, 0.03, 0.2], [0, 0.03, 0.52], 0.05, TM, 7);
    g.push().t(0, 0.03, 0.46).rz(0.12);
    const n = 16,
      R = 1.24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        ch = i == 3 || i == 4 || i == 11;
      if (ch) continue;
      const P = (q: number, w: number, z: number): V3 => [Math.cos(a) * q - Math.sin(a) * w, Math.sin(a) * q + Math.cos(a) * w, z],
        c = (p: V3) => (i % 4 == 0 ? CE(p) : LI(p)),
        v = i == 5 ? 0.24 : 0;
      const Q: V3[] = [P(0.36, -0.06, 0.03), P(R, -0.17 - v, 0.075), P(R, 0.17 - v, -0.075), P(0.36, 0.06, -0.03)];
      q4(g, Q[0], Q[1], Q[2], Q[3], dk(c(Q[0]), 0.85), c(Q[1]), c(Q[2]), dk(c(Q[3]), 0.85), -0.3);
      q4(g, Q[1], Q[0], Q[3], Q[2], dk(c(Q[1]), 0.8), dk(c(Q[0]), 0.7), dk(c(Q[3]), 0.7), dk(c(Q[2]), 0.8), -0.3);
    }
    for (const q of [0.5, 1.0])
      pipe(
        g,
        Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * q, Math.sin((i / 24) * TAU) * q, -0.03] as V3),
        0.018,
        ZE,
        { seg: 3 }
      );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.1;
      nos(g, [0, 0, 0], [Math.cos(a) * 1.0, Math.sin(a) * 1.0, -0.03], 0.03, 0.03, ZE, { up: [0, 0, 1], cap: false });
    }
    priruba(g, [0, 0, 0.02], [0, 0, 1], 0.12, 0.12, CE, 9);
    g.pop();
    // ocas s korouhví
    nos(g, [0, 0.05, -0.2], [0, 0.12, -1.55], 0.05, 0.05, ZE, { n: 2 });
    nos(g, [0, -0.06, -0.2], [0, 0.0, -1.2], 0.03, 0.03, ZE);
    g.push()
      .t(0, 0.1, -1.2)
      .ry(PI / 2);
    ext(
      g,
      [
        [-0.12, -0.12],
        [0.98, -0.42],
        [0.92, -0.1],
        [1.02, 0.1],
        [0.98, 0.5],
        [-0.12, 0.16]
      ],
      0.02,
      p => (p[0] > 0.28 && p[0] < 0.5 ? C('#ddd6c4') : CE(p))
    );
    g.pop();
    g.pop();
    // koryto s ledem
    g.push().t(0.0, 0, 0.72);
    kv(g, 0, 0.06, 0, 1.3, 0.34, 0.44, zatek('#9a958a', { s, low: 0.3 }), { b: 0.04 });
    {
      const od = g.nor.length;
      q4(
        g,
        [-0.58, 0.405, 0.15],
        [0.58, 0.405, 0.15],
        [0.58, 0.405, -0.15],
        [-0.58, 0.405, -0.15],
        SEZ.mrzne ? '#8fb9c8' : '#2f4a4a',
        SEZ.mrzne ? '#a9d0de' : '#46625c',
        '#8fb9c8',
        '#7fa9b8',
        -1
      );
      bezSnehu(g, od);
    }
    g.pop();
    rampouchy(g, r, [-0.04, 0.6, 1.15 - 0.72 + 0.72 - 0.72], [0.04, 0.6, 0.44], 3, 0.16);
  },
  // ——— střední asie ———
  bazar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      D = drev('#8a6d4a', s, 0.5),
      BA: Cl[] = ['#1f8f94', '#d99a2c', '#a8281e', '#e2d6b8', '#5a2f5e', '#d99a2c', '#1f8f94', '#c2552a'];
    for (const [x, z, h] of [
      [-1.38, 0.8, 2.1],
      [1.38, 0.8, 2.02],
      [-1.38, -0.86, 2.6],
      [1.38, -0.86, 2.55]
    ])
      klada(g, [x, 0, z], [x * 0.98 + r.f(-0.04, 0.04), h, z], 0.045, s + x + z, { seg: 6, n: 2, kura: '#7d6245' });
    // střecha sešitá z pruhů látek, prověšená, okraj se střapci
    const n = 16,
      F = (u: number, v: number): V3 => {
        const x = lp(-1.46, 1.46, u),
          z = lp(1.0, -0.98, v);
        return [
          x,
          lp(lp(2.1, 2.02, u), lp(2.6, 2.55, u), v) - 0.26 * 4 * v * (1 - v) * (0.6 + 1.6 * u * (1 - u)) + 0.03 * Math.sin(u * 23) * (1 - v),
          z
        ];
      };
    tiles(
      g,
      n,
      7,
      F,
      (i, k) =>
        (i == 11 && (k == 3 || k == 4)) || (i == 12 && k == 3)
          ? null
          : dk(BA[((i >> 1) + (k > 3 ? 3 : 0)) % 8], 0.8 + 0.34 * nz2(i * 0.5 + s, k * 0.6)),
      { both: true, j: 0.05 }
    );
    for (let i = 0; i < 24; i++) {
      const a = F(i / 24, 0),
        b = F((i + 1) / 24, 0),
        c = BA[Math.floor(i / 3) % 8];
      q4(g, add(a, [0, -0.15, 0.02]), add(b, [0, -0.15, 0.02]), b, a, dk(c, 0.7), undefined, c);
      t3(g, add(a, [0, -0.15, 0.02]), [(a[0] + b[0]) / 2, a[1] - 0.25, a[2] + 0.02], add(b, [0, -0.15, 0.02]), i % 2 ? '#d9a53c' : dk(c, 0.75));
    }
    // zadní závěs
    patch(
      g,
      10,
      5,
      (u, v) => [lp(-1.34, 1.34, u), 0.35 + v * 2.1, -0.86 + 0.05 * Math.sin(u * 19)],
      p => dk(Math.floor((p[0] + 2) / 0.45) % 2 ? '#8a3226' : '#a5643c', 0.62 + 0.4 * nz2(p[0] * 3, p[1] * 2 + s)),
      { both: true, hole: (i, k) => i > 7 && k < 2 }
    );
    // pult krytý kobercem
    kv(g, 0, 0.62, 0.28, 2.5, 0.06, 0.86, D, { b: 0.012 });
    for (const x of [-1.15, 0, 1.15]) for (const z of [-0.08, 0.62]) kv(g, x, 0, z, 0.08, 0.62, 0.08, D, { plain: true });
    const V = rug(26, 9, 1);
    tiles(
      g,
      26,
      9,
      (u, v) => [-1.22 + u * 2.44, 0.1 + v * 0.585 + 0.02 * Math.sin(u * 17), 0.725 + 0.02 * Math.sin(u * 23) * (1 - v)],
      (i, k) => V(i, k),
      { merge: true, j: 0.08 }
    );
    kv(g, 0, 0.68, 0.3, 2.46, 0.015, 0.86, '#6e2030', { plain: true });
    // koření v miskách: barevné kužely
    const MI = (x: number, z: number, R: number, c: Cl, h: number) => {
      g.push().t(x, 0.695, z);
      rot(
        g,
        [
          [R * 0.7, 0],
          [R, 0.07],
          [R * 0.98, 0.09]
        ],
        '#8f6e3e',
        { seg: 11 }
      );
      rot(
        g,
        [
          [R * 0.94, 0.075],
          [R * 0.5, 0.075 + h * 0.55],
          [R * 0.12, 0.075 + h],
          [0, 0.075 + h]
        ],
        p => dk(c, 0.82 + 0.3 * nz(p[0] * 13 + s, p[2] * 13)),
        { seg: 11 }
      );
      g.pop();
    };
    MI(-1.0, 0.46, 0.17, '#e0a21e', 0.17);
    MI(-0.62, 0.5, 0.16, '#b5301c', 0.16);
    MI(-0.84, 0.12, 0.15, '#6f7a34', 0.13);
    MI(-0.48, 0.14, 0.16, '#d9cfae', 0.14);
    MI(-0.24, 0.48, 0.15, '#7a4526', 0.15);
    // granátová jablka a melouny
    for (let i = 0; i < 11; i++) {
      const l = i < 7 ? 0 : i < 10 ? 1 : 2,
        x = 0.3 + (l == 0 ? (i % 4) * 0.15 : l == 1 ? 0.08 + (i - 7) * 0.15 : 0.22),
        z = l == 0 ? 0.36 + Math.floor(i / 4) * 0.16 : 0.42;
      (g.push().t(x, 0.77 + l * 0.12, z), blob(g, 0.077, 0.074, 0.077, i % 4 == 3 ? '#c9582c' : '#a8241c', { seg: 7, n: 4 }), g.pop());
    }
    for (const [x, z, R] of [
      [0.98, 0.14, 0.15],
      [1.05, 0.46, 0.13],
      [0.68, 0.08, 0.13]
    ])
      (g
        .push()
        .t(x, 0.69 + R * 0.86, z)
        .ry(x * 5),
        blob(g, R * 1.3, R * 0.86, R, p => dk('#d9b13c', 0.78 + 0.35 * nz(p[0] * 12, p[1] * 12, s)), { seg: 9, n: 5 }),
        g.pop());
    // šňůry papriček a česneku, lampa
    for (const [x, c] of [
      [-1.2, '#a8241c'],
      [-0.98, '#d9cfae'],
      [1.18, '#a8241c']
    ] as [number, Cl][])
      for (let i = 0; i < 9; i++) {
        const y = 1.98 - i * 0.085,
          a = i * 2.1;
        t3(g, [x, y + 0.03, 0.86], [x + Math.cos(a) * 0.075, y - 0.08, 0.86 + Math.sin(a) * 0.05], [x + 0.03, y, 0.88], c);
        t3(g, [x, y + 0.03, 0.86], [x - Math.cos(a) * 0.075, y - 0.07, 0.86 - Math.sin(a) * 0.05], [x - 0.03, y, 0.88], dk(c, 0.8));
      }
    lano(g, [0.1, 2.18, 0.5], [0.1, 1.86, 0.5], 0, 0.01, TM, 1);
    rot(
      g.push().t(0.1, 1.68, 0.5),
      [
        [0.05, 0],
        [0.1, 0.05],
        [0.1, 0.15],
        [0.03, 0.2]
      ],
      on ? zar('#ffb95c', 0.8)[0] : '#8f7a45',
      { seg: 7, e: on ? zar('#ffb95c', 0.8)[1] : -0.4 }
    );
    g.pop();
    // pytel a koš na zemi
    (g.push().t(1.28, 0, 0.62 + 0.12), pytel(g.push().t(-0.06, 0.2, 0.02), 0.13, 0.2, 0.13, '#b0945f', s, 8), g.pop(), g.pop());
  },
  koberce(g, r) {
    const s = r.f(0, 40),
      D = drev('#6b4f36', s, 0.5),
      kob = (x: number, w: number, h: number, sd: number, tr: boolean) => {
        const nx = 13,
          ny = 17,
          V0 = rug(nx, ny, sd),
          V = (i: number, k: number): Cl =>
            sd == 1
              ? (({ '#1f2c33': '#1d6a72', '#6e2030': '#a8321f', '#8f4a2a': '#d9a03a' } as Record<string, string>)[V0(i, k) as string] ?? V0(i, k))
              : (({ '#7c2620': '#a52c20', '#a8552c': '#cf8a34' } as Record<string, string>)[V0(i, k) as string] ?? V0(i, k)),
          f = (u: number, v: number): V3 => {
            const X = x + (0.5 - u) * -w,
              y = 1.68 - h + v * h;
            return [X + 0.02 * Math.sin(v * 5 + sd), y, 0.05 + 0.05 * (1 - v) + 0.025 * Math.sin(u * 11 + sd) * (1 - v)];
          };
        const od = (i: number, k: number) => tr && k < 5 && i > 8 + k + (k % 2);
        tiles(g, nx, ny, f, (i, k) => (od(i, k) ? null : dk(V(i, k), 0.85 + 0.25 * nz(i * 0.4, k * 0.4, s + sd))), { j: 0.05 });
        // rub a přehyb přes břevno
        patch(
          g,
          4,
          3,
          (u, v) => {
            const a = v * PI;
            return [x + (u - 0.5) * w, 1.68 + Math.sin(a) * 0.06, 0.05 - (1 - Math.cos(a)) * 0.05];
          },
          dk('#7c2620', 0.9),
          {}
        );
        pn(
          g,
          [x + w / 2, 0.72, -0.1],
          [x - w / 2, 0.72, -0.1],
          [x - w / 2, 1.68, -0.05],
          [x + w / 2, 1.68, -0.05],
          3,
          3,
          p => dk('#7a4a34', 0.7 + 0.3 * nz(p[0] * 5, p[1] * 5)),
          { both: true }
        );
        // třásně
        for (let i = 0; i < nx; i++) {
          if (od(i, 0)) continue;
          const a = f((i + 0.15) / nx, 0),
            b = f((i + 0.85) / nx, 0);
          t3(g, a, [(a[0] + b[0]) / 2, a[1] - 0.075, a[2] + 0.01], b, '#d8c9a2');
        }
      };
    // stojan ze sloupků a břevna
    for (const x of [-1.42, 1.42]) {
      nos(g, [x, 0, 0.4], [x, 1.76, -0.02], 0.075, 0.075, D, { n: 2 });
      nos(g, [x, 0, -0.42], [x, 1.76, 0.02], 0.075, 0.075, D, { n: 2 });
    }
    nos(g, [-1.49, 1.7, 0], [1.49, 1.7, 0], 0.07, 0.07, D, { n: 3 });
    kob(-0.7, 1.18, 1.46, 0, false);
    kob(0.6, 1.2, 1.5, 1, true);
    // srolované koberce: ležící a opřený
    const role = (L: number, R: number, c: Cl, c2: Cl) => {
      patch(
        g,
        12,
        6,
        (u, v) => {
          const a = -u * TAU;
          return [(v - 0.5) * L, Math.cos(a) * R, Math.sin(a) * R];
        },
        (p, u, v) => dk(Math.round(v * 6) % 6 == 0 || Math.round(v * 6) == 5 || Math.round(v * 6) == 1 ? c2 : c, 0.75 + 0.4 * nz(u * 9 + s, v * 7)),
        { wrap: true, flat: true }
      );
      for (const q of [-1, 1]) {
        g.push()
          .t((q * L) / 2, 0, 0)
          .ry((q * PI) / 2);
        for (let k = 3; k > 0; k--) (g.t(0, 0, 0.002), disc(g, (R * k) / 3, k % 2 ? dk(c, 0.8) : c2, { seg: 10 }));
        g.pop();
      }
    };
    (g.push().t(-0.55, 0.13, 0.32).ry(0.06), role(1.5, 0.13, '#1f5f6a', '#c2a878'), g.pop());
    (g.push().t(0.42, 0.11, 0.36).ry(-0.1), role(0.9, 0.11, '#7c2620', '#c9b07c'), g.pop());
    (g
      .push()
      .t(1.16, 0.7, 0.2)
      .rz(PI / 2 - 0.12)
      .rx(0.2),
      role(1.42, 0.115, '#8f4a2a', '#e0cfa2'),
      g.pop());
  },
  dzbany(g, r) {
    const s = r.f(0, 40),
      HL = (p: V3): C3 => dk('#b5714a', 0.7 + 0.5 * nz2(p[0] * 3.4 + s, p[1] * 5, p[2] * 3.4)),
      TY = '#1f9aa0',
      dz = (h: number, R: number, k: number, glaz: number, ucha: boolean) => {
        const P: V2[] = [
          [0.42, 0],
          [0.6, 0.1],
          [0.9, 0.32],
          [1, 0.52],
          [0.9, 0.7],
          [0.6, 0.83],
          [0.4, 0.88],
          [0.4, 0.94],
          [0.52, 1],
          [0.38, 1.0],
          [0.34, 0.86]
        ];
        rot(
          g,
          P.map(([q, y]) => [q * R, y * h] as V2),
          p => {
            const a = Math.atan2(p[2], p[0]),
              kap = glaz - 0.22 * nz(a * 3.2 + k, s),
              y = p[1] / h;
            return y > kap ? mx(TY, '#2fb6b0', nz(a * 4, y * 5, k)) : HL([p[0] + k, p[1], p[2]]);
          },
          { seg: 18, e: glaz < 0.9 ? -0.4 : 0 }
        );
        rot(
          g,
          [
            [0.34 * R, 0.86 * h],
            [0, 0.84 * h]
          ],
          '#120e0b',
          { seg: 12 }
        );
        // malovaný pás
        if (k % 2)
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * TAU,
              b = ((i + 1) / 14) * TAU,
              q = R * 1.012,
              y = 0.44 * h,
              M = (a + b) / 2,
              T = (w: number, yy: number): V3 => [Math.cos(w) * q, yy, Math.sin(w) * q];
            t3(g, T(b, y), T(a, y), T(M, y + 0.13 * h), i % 2 ? '#1f4f8a' : '#e2dcc8');
          }
        if (ucha)
          for (const q of [-1, 1])
            pipe(
              g,
              crv(
                [
                  [q * R * 0.5, h * 0.86, 0],
                  [q * R * 0.98, h * 0.86, 0],
                  [q * R * 1.02, h * 0.7, 0],
                  [q * R * 0.88, h * 0.62, 0]
                ],
                7
              ),
              0.035,
              HL,
              { seg: 6 }
            );
      };
    (g.push().t(-0.56, 0, -0.1).ry(0.6), dz(1.26, 0.39, 1, 0.8, true), g.pop());
    (g.push().t(0.13, 0, -0.17).ry(-0.4), dz(0.98, 0.31, 2, 0.62, true), g.pop());
    (g.push().t(0.72, 0, -0.18), dz(0.72, 0.25, 3, 1.2, false), g.pop());
    (g.push().t(-0.12, 0, 0.28), dz(0.44, 0.15, 4, 0.45, true), g.pop());
    // převržený a rozbitý džbán se střepy
    g.push()
      .t(0.46, 0.2, 0.26)
      .ry(-0.25)
      .rz(PI / 2 - 0.08);
    const P: V2[] = [
      [0.1, 0.1],
      [0.17, 0.02],
      [0.21, -0.1],
      [0.19, -0.24],
      [0.12, -0.32],
      [0.08, -0.36],
      [0.11, -0.4]
    ];
    rot(g, P.slice().reverse(), HL, { seg: 14, both: true, hole: (i, k) => (k > 3 && i > 2 && i < 8) || (k == 3 && i > 3 && i < 6) });
    g.pop();
    for (let i = 0; i < 8; i++) {
      g.push()
        .t(0.3 + r.f(-0.12, 0.58), 0.02, r.f(0.3, 0.4))
        .ry(r() * 6)
        .rx(-1.3 + r.f(-0.2, 0.2));
      const w = r.f(0.05, 0.1),
        c = i % 3 ? '#b5714a' : TY;
      (t3(g, [-w, -w * 0.6, 0], [w, -w * 0.4, 0], [r.f(-w, w), w, 0.02], c), t3(g, [w, -w * 0.4, 0], [-w, -w * 0.6, 0], [0, w, 0.02], dk(c, 0.7)));
      g.pop();
    }
  },
  cajovna(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      TY = worn('#2a8f90', 0.32, { s, f: 3, rust: '#7d6245' }),
      D = drev('#7d6245', s, 0.5),
      Y = 0.52;
    // pódium na soustružených nohách
    kv(g, 0, Y - 0.14, 0, 2.76, 0.14, 2.76, D, { b: 0.02 });
    for (const x of [-1.24, 1.24])
      for (const z of [-1.24, 1.24])
        (rot(
          g.push().t(x, 0, z),
          [
            [0.12, 0],
            [0.07, 0.15],
            [0.12, 0.3],
            [0.1, 0.38]
          ],
          TY,
          { seg: 7 }
        ),
          g.pop());
    for (let S = 0; S < 2; S++)
      strana(g, 2.76, 2.76, S, g => {
        for (let i = 0; i < 9; i++)
          t3(g, [-1.35 + i * 0.3, Y - 0.14, 0.01], [-1.2 + i * 0.3, Y - 0.26, 0.01], [-1.05 + i * 0.3, Y - 0.14, 0.01], TY([i, S, 0]));
      });
    // koberec přes celé pódium
    const N = 15,
      V = rug(N, N, 0);
    tiles(
      g,
      N,
      N,
      (u, v) => [-1.2 + u * 2.4, Y + 0.012, 1.2 - v * 2.4],
      (i, k) => V(i, k),
      { merge: true, j: 0.06 }
    );
    // zábradlí na třech stranách, vepředu nízké sloupky; vpravo kus vylomený
    for (const S of [1, 2, 3])
      strana(g, 2.64, 2.64, S, g => {
        const zl = S == 1;
        nos(g, [-1.3, Y + 0.5, 0], [zl ? 0.35 : 1.3, Y + (zl ? 0.46 : 0.5), 0], 0.07, 0.07, TY, { n: 2 });
        nos(g, [-1.3, Y + 0.1, 0], [zl ? 0.55 : 1.3, Y + 0.1, 0], 0.05, 0.05, TY, { cap: false });
        for (let i = 0; i < 8; i++) {
          const x = -1.14 + i * 0.32;
          if (zl && i > 4) continue;
          (rot(
            g.push().t(x, Y + 0.1, 0),
            [
              [0.026, 0],
              [0.05, 0.2],
              [0.026, 0.4]
            ],
            TY,
            { seg: 4 }
          ),
            g.pop());
        }
      });
    // rohové sloupy s trámky, část stínidla
    for (const [x, z] of [
      [-1.3, 1.3],
      [1.3, 1.3],
      [1.3, -1.3],
      [-1.3, -1.3]
    ])
      (rot(
        g.push().t(x, Y - 0.1, z),
        [
          [0.08, 0],
          [0.08, 0.32],
          [0.055, 0.4],
          [0.09, 0.66],
          [0.055, 0.9],
          [0.055, 1.9],
          [0.095, 2.1]
        ],
        TY,
        { seg: 6 }
      ),
        g.pop());
    for (const q of [-1.3, 1.3]) (nos(g, [-1.42, 2.5, q], [1.42, 2.5, q], 0.09, 0.11, TY), nos(g, [q, 2.5, -1.42], [q, 2.5, 1.42], 0.09, 0.11, TY));
    for (let i = 1; i < 5; i++) nos(g, [-1.38, 2.6, -1.3 + i * 0.2], [1.38, 2.6, -1.3 + i * 0.2], 0.05, 0.05, D, { cap: false });
    plachta(
      g,
      [-1.36, 2.64, -0.42],
      [1.36, 2.64, -0.42],
      [1.36, 2.66, -1.42],
      [-1.36, 2.66, -1.42],
      12,
      3,
      (p, u) => dk(['#a8281e', '#d99a2c'][Math.floor(u * 12 - 0.01) % 2], 0.75 + 0.35 * nz2(p[0] * 3, p[2] * 3 + s)),
      { pruves: 0.05, zah: 0.06, s }
    );
    // nízký stůl, konvice s miskami, placky
    kv(g, 0.05, Y + 0.24, 0.12, 1.0, 0.05, 0.72, D, { plain: true });
    for (const x of [-0.38, 0.48]) for (const z of [-0.16, 0.4]) kv(g, x, Y, z, 0.07, 0.24, 0.07, D, { plain: true });
    const T = Y + 0.29;
    konvice(g, 0.02, T, 0.1, 1);
    for (const [x, z] of [
      [0.36, 0.0],
      [-0.28, 0.32],
      [0.3, 0.32],
      [-0.28, -0.08]
    ])
      (rot(
        g.push().t(x, T, z),
        [
          [0.03, 0],
          [0.062, 0.035],
          [0.07, 0.065],
          [0.05, 0.035],
          [0, 0.035]
        ],
        '#dfe6e8',
        { seg: 7, e: -0.6 }
      ),
        g.pop());
    for (const [x, z, k] of [
      [0.04, 0.38, 0],
      [0.09, 0.36, 1]
    ])
      (rot(
        g.push().t(x, T + k * 0.04, z),
        [
          [0.13, 0],
          [0.14, 0.03],
          [0.1, 0.045],
          [0.05, 0.025],
          [0, 0.025]
        ],
        '#cf9648',
        { seg: 11 }
      ),
        g.pop());
    // polštáře a válce kolem stolu
    for (const [x, z, a, c, k] of [
      [-0.95, 0.1, PI / 2, '#5a2f5e', 0],
      [0.06, -0.78, 0, '#1f8f94', 1],
      [0.94, -0.35, 1.45, '#d99a2c', 2],
      [-0.7, 0.92, 0.5, '#c2552a', 3]
    ] as [number, number, number, Cl, number][]) {
      g.push()
        .t(x, Y + 0.12, z)
        .ry(a);
      blob(
        g,
        k == 3 ? 0.24 : 0.5,
        0.115,
        k == 3 ? 0.22 : 0.14,
        p => dk(Math.abs((p[0] * 6 + 20) % 1) < 0.28 ? '#e2d6b8' : c, 0.75 + 0.35 * nz(p[0] * 4, p[1] * 6, s)),
        { seg: 8, n: 4, pow: 0.7 }
      );
      g.pop();
    }
    // samovar v zadním rohu: žhne v něm
    g.push().t(-0.92, Y, -0.88);
    const [zc, ze] = zar('#ff8a30', 0.7);
    rot(
      g,
      [
        [0.16, 0],
        [0.15, 0.05],
        [0.09, 0.09],
        [0.1, 0.16],
        [0.2, 0.26],
        [0.21, 0.42],
        [0.15, 0.53],
        [0.09, 0.56],
        [0.07, 0.7]
      ],
      worn('#c9963c', 0.16, { s, f: 6 }),
      { seg: 11, e: -0.75 }
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      kv(g, Math.cos(a) * 0.096, 0.09, Math.sin(a) * 0.096, 0.035, 0.05, 0.035, on ? zc : '#1a1310', { plain: true, e: on ? ze : 0 });
    }
    pipe(
      g,
      [
        [0.12, 0.28, 0.14],
        [0.17, 0.27, 0.2],
        [0.18, 0.22, 0.215]
      ],
      0.018,
      '#c9963c',
      { seg: 5, e: -0.6 }
    );
    for (const q of [-1, 1])
      pipe(
        g,
        crv(
          [
            [q * 0.17, 0.46, 0],
            [q * 0.27, 0.46, 0],
            [q * 0.27, 0.36, 0],
            [q * 0.2, 0.33, 0]
          ],
          6
        ),
        0.018,
        '#8a5a24',
        { seg: 4 }
      );
    rot(
      g,
      [
        [0.05, 0.69],
        [0.085, 0.74],
        [0.07, 0.81],
        [0.02, 0.84],
        [0, 0.87]
      ],
      '#dfe6e8',
      { seg: 8, e: -0.7 }
    );
    g.pop();
    // lampiony na trámech
    for (const [x, y, z, R] of [
      [0.35, 1.94, 1.3, 0.13],
      [-0.62, 1.78, 1.3, 0.11],
      [1.3, 1.86, 0.2, 0.12]
    ]) {
      lano(g, [x, 2.46, z], [x, y + R, z], 0, 0.01, TM, 1);
      const [c, e] = zar('#ffb04a', 0.62);
      g.push().t(x, y, z);
      rot(
        g,
        [
          [R * 0.35, -R * 1.1],
          [R * 0.9, -R * 0.55],
          [R, 0],
          [R * 0.9, R * 0.55],
          [R * 0.35, R * 1.1]
        ],
        on ? c : '#c98f3a',
        { seg: 8, e: on ? e : -0.3 }
      );
      for (const q of [-1, 1])
        rot(
          g,
          [
            [R * 0.4, q * R * 1.1 - 0.015],
            [R * 0.4, q * R * 1.1 + 0.015]
          ],
          '#7a4a20',
          { seg: 6 }
        );
      g.pop();
    }
    // schůdek a boty
    kv(g, 0.1, 0, 1.42, 0.8, 0.2, 0.14, D, { plain: true });
    for (const x of [-0.05, 0.12]) (g.push().t(x, 0.2, 1.42).ry(0.2), blob(g, 0.045, 0.045, 0.1, '#2a211c', { seg: 6, n: 4 }), g.pop());
  },
  saxaul(g, r) {
    const s = r.f(0, 40),
      KU = (p: V3): C3 => dk(mx('#94846e', '#c2b298', nz2(p[0] * 5 + s, p[1] * 6, p[2] * 5)), 0.66 + 0.5 * nz(p[0] * 13, p[1] * 3, p[2] * 13)),
      // koruna se u kraje půdorysu měkce stočí zpět dovnitř
      M = (p: V3): V3 => {
        const q = Math.hypot(p[0], p[2]) + 1e-6,
          k = (0.93 * Math.tanh(q / 0.93)) / q,
          y = p[1] > 2.3 ? 2.3 + 0.68 * Math.tanh((p[1] - 2.3) / 0.68) : p[1];
        return [p[0] * k, Math.max(0.06, y), p[2] * k];
      };
    // pokroucená větev: klikatí se, na konci se dělí, tenké konce nesou převislé metličky
    const vet = (p: V3, d: V3, R: number, L: number, u: number, a0: number) => {
      const P: V3[] = [p],
        n = u < 2 ? 4 : u < 4 ? 3 : 2;
      let q = p,
        e = d;
      for (let i = 0; i < n; i++) {
        const w = u ? 0.62 : 0.3;
        e = nrm([e[0] + r.f(-w, w), e[1] + r.f(-0.2, 0.36), e[2] + r.f(-w, w)]);
        q = add(q, e, L / n);
        P.push(q);
      }
      pipe(
        g,
        P.map(M),
        P.map((_, i) => lp(R, R * 0.62, i / n) * (1 + (u < 2 ? 0.17 : 0.08) * Math.sin(i * 2.9 + s + u))),
        KU,
        { seg: [8, 7, 5, 4, 3][u] }
      );
      if (u < 4) {
        const k = [3, 3, 2, 2][u];
        for (let i = 0; i < k; i++) {
          const a = a0 + (i / k) * TAU + r.f(-0.4, 0.4),
            w = [0.95, 0.85, 0.8, 0.85][u];
          vet(
            P[n - (i == 2 && u ? 1 : 0)],
            nrm([e[0] * 0.6 + Math.cos(a) * w, e[1] * 0.55 + 0.34, e[2] * 0.6 + Math.sin(a) * w]),
            R * [0.68, 0.6, 0.58, 0.55][u],
            L * [0.94, 0.82, 0.8, 0.8][u],
            u + 1,
            a + 1.1
          );
        }
      }
      if (u > 2)
        for (let i = 0; i < (u > 3 ? 9 : 4); i++) {
          const a = r() * TAU,
            w = r.f(0.06, 0.2),
            b = M(P[1 + (i % n)]),
            c = dk(i % 3 ? '#8d8f5c' : '#b3a468', r.f(0.75, 1.15)),
            v = 0.013;
          t3(
            g,
            add(b, [-Math.sin(a) * v, 0, Math.cos(a) * v]),
            [
              Math.max(-0.99, Math.min(0.99, b[0] + Math.cos(a) * w)),
              Math.max(0.05, b[1] + r.f(-0.34, 0.06)),
              Math.max(-0.99, Math.min(0.99, b[2] + Math.sin(a) * w))
            ],
            add(b, [Math.sin(a) * v, 0.012, -Math.cos(a) * v]),
            c,
            dk(c, 1.25),
            c
          );
        }
    };
    vet([0.05, -0.05, 0.05], nrm([-0.18, 1, 0.1]), 0.2, 0.9, 0, 0.5 + s);
    // naběhlé kořeny, navátý písek, odlomená větev
    for (const a of [0.3, 1.5, 2.6, 4.1, 5.2])
      pipe(
        g,
        [
          [0.03 + Math.cos(a) * 0.08, 0.2, 0.05 + Math.sin(a) * 0.08],
          [0.03 + Math.cos(a) * 0.24, 0.1, 0.05 + Math.sin(a) * 0.24],
          [0.03 + Math.cos(a + 0.3) * 0.5, 0.02, 0.05 + Math.sin(a + 0.3) * 0.5]
        ],
        [0.1, 0.07, 0.03],
        KU,
        { seg: 5 }
      );
    mound(g, 0.84, 0.7, 0.13, p => dk('#b8945f', 0.75 + 0.4 * nz2(p[0] * 3 + s, p[2] * 3)), { s, seg: 13, n: 3, amp: 0.2 });
    pipe(
      g,
      [
        [0.2, 0.09, 0.86],
        [0.45, 0.13, 0.8],
        [0.7, 0.07, 0.62],
        [0.86, 0.14, 0.42]
      ],
      [0.055, 0.05, 0.035, 0.01],
      KU,
      { seg: 6 }
    );
    pipe(
      g,
      [
        [0.45, 0.13, 0.8],
        [0.58, 0.28, 0.88],
        [0.72, 0.3, 0.94]
      ],
      [0.035, 0.022, 0.006],
      KU,
      { seg: 4 }
    );
  }
};
/** Reflektor: bubnové těleso, svítící sklo k +Z. */
function reflektor(g: GB, on: boolean) {
  const [c, e] = zar('#ffe2b0', 1);
  pipe(
    g,
    [
      [0, 0, -0.2],
      [0, 0, -0.12],
      [0, 0, 0.16],
      [0, 0, 0.2]
    ],
    [0.12, 0.25, 0.27, 0.29],
    '#3f4a42',
    { seg: 12, cap: false }
  );
  (g.push().t(0, 0, -0.2).ry(PI), disc(g, 0.12, '#3f4a42', { seg: 12 }), g.pop());
  (g.push().t(0, 0, 0.17), disc(g, 0.25, on ? c : '#6d7a7c', { seg: 14, e: on ? e : -0.9 }), g.pop());
}
/** Prkno podél X na pile. */
function prkno(g: GB, L: number, h: number, d: number, z: number, y: number, k: number) {
  kv(g, 0, y, z, L, h, d, dk('#cfa268', k), { b: 0.01 });
}
const RZ2 = '#6b4630';
/** Dvojice zateplených trubek podél lomené čáry (běží podle X): plech, pásky, místy vylézá vata. n = dílů na úsek. */
function trubky(g: GB, P: V3[], s: number, n: number) {
  const R = 0.23,
    L: V3[] = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) L.push([0, 1, 2].map(j => lp(P[i][j], P[i + 1][j], k / n)) as V3);
  L.push(P[P.length - 1]);
  for (const q of [-1, 1]) {
    const Q = L.map(p => [p[0], p[1], p[2] + q * 0.25] as V3),
      vata = (p: V3) => nz2(p[0] * 0.9 + s + q * 7, p[1] * 0.9, 3),
      c = (p: V3): C3 => {
        const v = vata(p),
          pl = dk('#a3a9a8', 0.72 + 0.42 * nz(Math.floor(p[0] * 1.4 + p[1] * 1.4 + 90) * 1.9, q + s)),
          t = mx(pl, '#7d4a2c', 0.75 * sst(0.55, 0.72, nz2(p[0] * 2 + s, p[1] * 2 + 5, p[2] * 2)));
        return mx(t, dk('#c9a45c', 0.7 + 0.6 * nz(p[0] * 9, p[1] * 9, p[2] * 9)), sst(0.6, 0.63, v));
      };
    pipe(
      g,
      Q,
      Q.map(p => R * (1 + 0.16 * sst(0.58, 0.64, vata(p)))),
      c,
      { seg: 9 }
    );
    for (let i = 1; i < Q.length - 1; i += n > 1 ? 2 : 1) {
      const T = nrm(sub(Q[i + 1], Q[i - 1]));
      priruba(g, Q[i], T, R * 1.05, 0.05, '#5d6260', 9);
    }
  }
  // cár izolace visí dolů
  const m = L[Math.floor(L.length * 0.3)];
  patch(
    g,
    3,
    4,
    (u, v) => [m[0] + u * 0.34 + 0.06 * Math.sin(v * 5), m[1] - 0.16 - v * 0.42, 0.25 + 0.2 * Math.cos(v * 1.2) + 0.03 * Math.sin(u * 7)],
    (p, u, v) => dk('#c9a45c', lp(1.05, 0.6, v) * (0.8 + 0.4 * nz(u * 6, v * 6, s))),
    { both: true }
  );
}
/** Zmrzlý výtok z trubky až na zem. */
function ledopad(g: GB, r: Rng, x: number, y: number, z: number, s: number) {
  const n = 12;
  patch(
    g,
    n,
    9,
    (u, v) => {
      const a = -u * TAU,
        t = 1 - v,
        q = lp(0.09, 0.3, t ** 2.2) * (0.8 + 0.4 * nz(Math.cos(a) * 2 + s, Math.sin(a) * 2, v * 4)) * (Math.round(u * n) % 2 ? 1.12 : 0.88);
      return [x + Math.cos(a) * q, t < 0.02 ? y : y * v, z * lp(0.55, 1, v) + Math.sin(a) * q * 0.72];
    },
    (p, u) => mx(Math.round(u * n) % 2 ? '#c6e2ec' : '#7fb0c6', '#4f8fae', 0.5 * nz2(p[0] * 5, p[1] * 2 + s, p[2] * 5)),
    { wrap: true, e: -0.95 }
  );
  for (let i = 0; i < 5; i++)
    (g.push().t(x + r.f(-0.4, 0.4), 0, r.f(0.2, 0.38)), chunk(g, r.f(0.08, 0.2), r.f(0.05, 0.1), r.f(0.08, 0.16), '#a9d0de', r), g.pop());
}
const RUST2B = '#7d3f1d';
/** Malá kovaná spirála na konci tyče (q = směr ven). */
function svitek(g: GB, q: number) {
  pipe(
    g,
    Array.from({ length: 9 }, (_, i) => {
      const a = -PI / 2 + i * 0.62,
        R = 0.055 * (1 - i / 14);
      return [q * (Math.cos(a) * R), -Math.sin(a) * R - 0.055, 0] as V3;
    }),
    0.014,
    '#25282a',
    { seg: 4 }
  );
}
/** Pečený preclík čelem k +Z, šířka asi 0,8 m. */
function preclik(g: GB, c: CF) {
  // vnější oblouk (srdce) a dva konce překřížené přes střed
  const O: V3[] = [
    [-0.02, 0.08, 0.0],
    [-0.12, 0.27, 0.0],
    [-0.29, 0.29, 0.0],
    [-0.4, 0.12, 0.0],
    [-0.35, -0.12, 0.0],
    [-0.18, -0.29, 0.0],
    [0, -0.33, 0.0],
    [0.18, -0.29, 0.0],
    [0.35, -0.12, 0.0],
    [0.4, 0.12, 0.0],
    [0.29, 0.29, 0.0],
    [0.12, 0.27, 0.0],
    [0.02, 0.08, 0.0]
  ];
  pipe(g, crv(O, 34), 0.062, c, { seg: 7, cap: true, e: -0.3 });
  for (const q of [-1, 1])
    pipe(
      g,
      crv(
        [
          [q * -0.03, 0.12, 0.02 + q * 0.02],
          [q * 0.03, 0.0, 0.05 + q * 0.02],
          [q * 0.14, -0.14, 0.05],
          [q * 0.24, -0.25, 0.05]
        ],
        8
      ),
      [0.055, 0.05, 0.048, 0.046, 0.045, 0.045, 0.046, 0.05, 0.03],
      c,
      { seg: 6, cap: true, e: -0.3 }
    );
}
/** Borka rašeliny: kvádr s otřelými, nerovnými hranami. */
function bbor(g: GB, r: Rng, w: number, h: number, d: number, c: Cl) {
  chunk(g, w, h, d, c, r, 0.14);
}
/** Kámen zdi: osmistěnný kvádr s náhodně posunutými rohy, barva podle bodu (lišejník). */
function kamen(g: GB, r: Rng, w: number, h: number, d: number, c: CF) {
  const P: V3[] = [];
  for (let i = 0; i < 8; i++)
    P.push([(i & 1 ? 0.5 : -0.5) * w * r.f(0.86, 1), (i & 2 ? 1 : 0) * h * r.f(0.88, 1), (i & 4 ? 0.5 : -0.5) * d * r.f(0.82, 1)]);
  const K = (p: V3, k: number) => dk(typeof c === 'function' ? c(p, 0, 0) : C(c), k);
  // boční stěny mají uprostřed vypouklý bod, ať kámen není krabice
  for (const [a, b, e, f] of [
    [4, 5, 7, 6],
    [1, 0, 2, 3],
    [5, 1, 3, 7],
    [0, 4, 6, 2]
  ]) {
    const M = [0, 1, 2].map(i => (P[a][i] + P[b][i] + P[e][i] + P[f][i]) / 4) as V3,
      n = nrm(crs(sub(P[b], P[a]), sub(P[f], P[a]))),
      m = add(M, n, 0.035);
    for (const [x, y] of [
      [a, b],
      [b, e],
      [e, f],
      [f, a]
    ])
      t3(g, m, P[x], P[y], K(m, 1.05), K(P[x], x & 2 ? 0.95 : 0.6), K(P[y], y & 2 ? 0.95 : 0.6), 0, 0.05);
  }
  q4(g, P[6], P[7], P[3], P[2], K(P[6], 1.1), K(P[7], 1.1), K(P[3], 1.1), K(P[2], 1.1), 0, 0.06);
}
/** Rozlité víno na stole. */
function louzicka(g: GB, x: number, y: number, z: number, a: number, b: number, s: number) {
  g.push().t(x, y, z);
  louze(g, a, b, '#6b141c', s, -0.9, 0, 11);
  g.pop();
}
/** Čajová konvice, výška asi 0,2 m × k: bílomodrá. */
function konvice(g: GB, x: number, y: number, z: number, k: number) {
  g.push().t(x, y, z).s(k);
  rot(
    g,
    [
      [0.06, 0],
      [0.115, 0.05],
      [0.12, 0.1],
      [0.09, 0.16],
      [0.055, 0.18],
      [0.06, 0.19],
      [0.02, 0.21],
      [0.022, 0.235],
      [0, 0.24]
    ],
    p => (p[1] > 0.045 && p[1] < 0.105 ? mx('#1f4f8a', '#dfe6e8', Math.floor(Math.atan2(p[2], p[0]) * 3.2 + 20) % 2 ? 0.9 : 0) : C('#dfe6e8')),
    { seg: 10, e: -0.7 }
  );
  pipe(
    g,
    [
      [0.1, 0.06, 0],
      [0.16, 0.09, 0],
      [0.185, 0.15, 0]
    ],
    [0.03, 0.02, 0.014],
    '#dfe6e8',
    { seg: 6, e: -0.7 }
  );
  pipe(
    g,
    crv(
      [
        [-0.1, 0.13, 0],
        [-0.18, 0.13, 0],
        [-0.18, 0.06, 0],
        [-0.11, 0.05, 0]
      ],
      4
    ),
    0.013,
    '#1f4f8a',
    { seg: 4, e: -0.6 }
  );
  g.pop();
}

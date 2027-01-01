// Bytové domy a chalupy druhé generace, čtrnáct krajových podob.
//
// Shora dolů: stavebnice (plochy na stěně, zdivo, okna, šambrány, balkony, římsy, vchody, střechy, mozaiky), tabulka krajů
// a stavitelé jednotlivých druhů. Kraj dává barvy, materiál a ozdoby, druh dává tvar a siluetu.
// Dům stojí místně: x podél délky, y nahoru, z ke průčelí. Kamera vidí průčelí, jeden štít a střechu, proto se drobnosti
// skládají jen z ploch, které může vidět: líc, vršek a bok na straně vs. Spodek mají jen tam, kde vrhá stín.
import { pisBalkon } from './balkony';
import { GB } from '../render/geo';
import { hash, rng, Rng } from '../core/rng';
import { Bld, BK, digits, FH, hole, Skorapka, toWorld, Win } from './panelak';
import { patro } from './domy';
import { hasWindow, Run, runs } from './plan';
import { OsudDomu, osudDomu, vOsudu } from './osud';
import { addProp } from './props';
import { entU } from './estate';
import { C, Cl, dk, ext, hx, lp, mx, nz, nz2, patch, PI, pipe, q4, sst, t3, TAU, V2, V3 } from './props-street';
import { napis, nos } from './dominanty';

// ═════════════ rozdělaná stavba ═════════════
/** Kam se kreslí. */ let g: GB;
/** Náhoda domu. */ let r: Rng;
/** Náhoda stavu oken: vlastní řada, ať se okna nezmění s ročním obdobím ani s hrubostí. */ let ro: Rng;
/** Který bok drobností vidí kamera: 1 pravý, −1 levý. */ let vs = 1;
/** Rampouchy, převisy sněhu, závěje. */ let zima = false;
/** Jak moc šetřit: 1 = malý dům se vším, 0 = devět pater se čtyřmi vchody. */ let jemne = 1;
/** Hodnota mezi jemným a hrubým provedením podle velikosti domu. */
const usp = (a: number, b: number) => lp(b, a, jemne);
/** Hoří na domě společná světla (nad vchodem, hodiny, lucerny, maják)? V rozbitých domech a v každém třetím ne. */ let zive = false;
/** Stupeň vchodu, který se zrovna staví: 0 vybydlený, 1 zabydlený, 2 opravený, 3 natřený, 4 zvelebený. */ let stT = 0;
/** Kdo bydlí v domku, který se zrovna staví: 0 nikdo, 1 někdo cizí, 2 hráč. */ let kdoT = 0;
/** Čím hráč dům natřel. */ let barva: Cl = '#fff';
/** Stěna podle toho, jestli už je natřená; vzor kraje pod nátěrem zůstane znát. */
const nater = (c: Cl): Cl => {
  if (stT < 3) return c;
  // sytější a světlejší, s nádechem vybrané barvy
  const q = C(c),
    s = (q[0] + q[1] + q[2]) / 3,
    k = (x: number) => Math.min(0.92, Math.max(0, s + (x - s) * 1.3) * 1.22 + 0.015);
  return mx([k(q[0]), k(q[1]), k(q[2])], barva, 0.34);
};
/** Tmavé sklo, za kterým v živém domě hoří lampa: barva a svit. */
const lc = (c: Cl): Cl => (zive ? '#dc9846' : c);
const le = (e = 0, s = 0.32) => (zive ? s : e);
const zr = rng(5);

// ═════════════ plochy na stěně ═════════════
// Stěna je rovina z = 0 čelem k +Z, x doprava, y nahoru. Obdélník se píše x0, y0, x1, y1.
/** Obdélník; k0 a k1 = jas dole a nahoře. */
const pl = (x0: number, y0: number, x1: number, y1: number, z: number, c: Cl, k0 = 1, k1 = k0, j = 0.04, e = 0) => {
  const a = dk(c, k0),
    b = k0 === k1 ? a : dk(c, k1);
  q4(g, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], a, a, b, b, e, j);
};
interface KO {
  /** barva vršku */ t?: Cl;
  /** spodek kvůli stínu */ s?: boolean;
  /** jas dole */ k?: number;
  e?: number;
  j?: number;
  /** oba boky */ b?: boolean;
  /** bez vršku */ v?: boolean;
}
/** Kvádr přilepený na stěnu, vystupuje z hloubky z0 do z1. */
function kb(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, c: Cl, o: KO = {}) {
  const e = o.e ?? 0,
    j = o.j ?? 0.04,
    a = dk(c, o.k ?? 0.86),
    b = C(c);
  q4(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], a, a, b, b, e, j);
  if (!o.v) {
    const t = o.t === undefined ? dk(c, 1.08) : C(o.t);
    q4(g, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t, t, t, t, e, j);
  }
  if (vs > 0 || o.b) q4(g, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], dk(a, 0.8), dk(a, 0.7), dk(b, 0.8), dk(b, 0.9), e, j);
  if (vs < 0 || o.b) q4(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], dk(a, 0.7), dk(a, 0.8), dk(b, 0.9), dk(b, 0.8), e, j);
  if (o.s ?? (vs > 0 && z1 - z0 > 0.2))
    q4(g, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], dk(a, 0.5), dk(a, 0.5), dk(a, 0.6), dk(a, 0.6), 0, 0);
}
/** Kvádr stojící volně (na střeše, na zemi): čtyři boky a vršek. */
function kr(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, c: Cl, t: Cl = c, k = 0.8) {
  const a = dk(c, k);
  q4(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], a, a, c, c);
  q4(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], a, a, c, c);
  q4(g, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], a, a, c, c);
  q4(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], a, a, c, c);
  q4(g, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t, t, t, t);
}
/** Rovný pruh z bodu do bodu. */
const cara = (ax: number, ay: number, bx: number, by: number, w: number, z: number, c: Cl, k = 1) => {
  const L = Math.hypot(bx - ax, by - ay) || 1,
    x = (-(by - ay) / L) * w * 0.5,
    y = ((bx - ax) / L) * w * 0.5,
    b = dk(c, k);
  q4(g, [ax - x, ay - y, z], [bx - x, by - y, z], [bx + x, by + y, z], [ax + x, ay + y, z], c, b, b, c, 0, 0.05);
};
/** Vypuklý mnohoúhelník proti směru hodin. */
const mn = (P: V2[], z: number, c: Cl, j = 0.04, e = 0) => {
  for (let i = 1; i < P.length - 1; i++) t3(g, [P[0][0], P[0][1], z], [P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z], c, c, c, e, j);
};
/** Kotouč nebo elipsa. */
const kruh = (x: number, y: number, R: number, z: number, c: Cl, n = 10, ry = R, mid: Cl = c, e = 0) => {
  for (let i = 0; i < n; i++) {
    const P = (k: number): V3 => [x + Math.cos((k / n) * TAU) * R, y + Math.sin((k / n) * TAU) * ry, z];
    t3(g, [x, y, z], P(i), P(i + 1), mid, c, c, e, 0.02);
  }
};
/** Kosočtverec. */
const kos = (x: number, y: number, w: number, h: number, z: number, c: Cl, j = 0.05) =>
  q4(g, [x, y - h / 2, z], [x + w / 2, y, z], [x, y + h / 2, z], [x - w / 2, y, z], c, c, c, c, 0, j);
/** Trubka jako pár hranatých ploch: levná, z dálky stejná. */
const trub = (P: V3[], R: number, c: Cl, seg = 4) => pipe(g, P, R, c, { seg });
/** Posune počátek, provede f a vrátí se. */
const na = (x: number, y: number, z: number, f: () => void, ry = 0) => {
  g.push().t(x, y, z);
  if (ry) g.ry(ry);
  f();
  g.pop();
};
/** Body oblouku nad otvorem šířky w a výšky h zleva doprava; q = 0 půlkruh, q > 0 lomený, q < 0 stlačený. */
function oblouk(w: number, h: number, q = 0, n = 6): V2[] {
  const P: V2[] = [];
  if (q < 0) {
    const s = -q * w,
      R = (w * w * 0.25 + s * s) / (2 * s),
      a = Math.asin(Math.min(1, w / 2 / R));
    for (let i = 0; i <= n; i++) {
      const t = lp(-a, a, i / n);
      P.push([Math.sin(t) * R, h - R + Math.cos(t) * R]);
    }
    return P;
  }
  const R = w * (0.5 + q),
    a1 = Math.acos(Math.max(-1, (R - w / 2) / R)),
    y0 = h - R * Math.sin(a1),
    m = Math.ceil(n / 2);
  for (let i = 0; i <= m; i++) P.push([-(w / 2 - R + R * Math.cos((a1 * i) / m)), y0 + R * Math.sin((a1 * i) / m)]);
  for (let i = m - 1; i >= 0; i--) P.push([-P[i][0], P[i][1]]);
  return P;
}
/** Zeď nad obloukem až do výšky y1; x = střed otvoru, y0 = práh. */
const cipy = (x: number, y0: number, y1: number, P: V2[], z: number, c: Cl, k = 1) => {
  const C2 = dk(c, k);
  for (let i = 0; i < P.length - 1; i++)
    q4(
      g,
      [x + P[i][0], y0 + P[i][1], z],
      [x + P[i + 1][0], y0 + P[i + 1][1], z],
      [x + P[i + 1][0], y1, z],
      [x + P[i][0], y1, z],
      C2,
      C2,
      C2,
      C2,
      0,
      0.02
    );
};
/** Lem kolem oblouku šířky w, vystouplý o hl. */
const lemO = (x: number, y0: number, P: V2[], w: number, z: number, c: Cl, hl = 0, st?: Cl) => {
  const O = P.map((p, i): V2 => {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(P.length - 1, i + 1)],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / L) * w, p[1] + ((b[0] - a[0]) / L) * w];
  });
  for (let i = 0; i < P.length - 1; i++) {
    const k = st !== undefined && i % 2 ? st : c;
    q4(
      g,
      [x + P[i][0], y0 + P[i][1], z],
      [x + P[i + 1][0], y0 + P[i + 1][1], z],
      [x + O[i + 1][0], y0 + O[i + 1][1], z],
      [x + O[i][0], y0 + O[i][1], z],
      k,
      k,
      k,
      k,
      0,
      0.08
    );
    if (hl)
      q4(
        g,
        [x + O[i][0], y0 + O[i][1], z],
        [x + O[i + 1][0], y0 + O[i + 1][1], z],
        [x + O[i + 1][0], y0 + O[i + 1][1], z - hl],
        [x + O[i][0], y0 + O[i][1], z - hl],
        k
      );
  }
};
/** Zešeřelá nebo přešlá barva: o kolik se smí lišit jas a jak moc je ošuntělá. */
const od = (c: Cl, a = 0.08) => dk(c, r.f(1 - a, 1 + a));

// ═════════════ zdivo ═════════════
/** Otvor ve zdi: x0, y0, x1, y1. */
type Otvor = [number, number, number, number];
type Mat = 'hladka' | 'cihla' | 'srub' | 'prkna' | 'desky' | 'kvadry' | 'kamen' | 'hlina';
/** Řádky výšky h; mezi otvory zavolá f(od, do, dole, nahoře, řada). */
function rady(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  h: number,
  otv: Otvor[],
  f: (a: number, b: number, ya: number, yb: number, k: number) => void
) {
  const n = Math.max(1, Math.round((y1 - y0) / h)),
    H = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const ya = y0 + k * H,
      yb = ya + H,
      m = ya + H / 2;
    let a = x0;
    if (H > 0.36) {
      // vysoká řada se kolem otvorů řeže přesně, jinak by kus okna zakryla
      const O = otv.filter(o => o[1] < yb - 0.04 && o[3] > ya + 0.04 && o[2] > x0 && o[0] < x1).sort((p, q) => p[1] - q[1]),
        X = [...new Set([x0, x1, ...O.flatMap(o => [o[0], o[2]])])].filter(x => x >= x0 && x <= x1).sort((p, q) => p - q);
      for (let i = 0; i < X.length - 1; i++) {
        const l = X[i],
          p = X[i + 1],
          K = O.filter(o => o[0] < (l + p) / 2 && o[2] > (l + p) / 2);
        if (!K.length) continue;
        if (l > a + 0.02) f(a, l, ya, yb, k);
        a = p;
        let y = ya;
        for (const o of K) {
          if (o[1] > y + 0.04) f(l, p, y, o[1], k);
          y = Math.max(y, o[3]);
        }
        if (y < yb - 0.04) f(l, p, y, yb, k);
      }
      if (x1 > a + 0.02) f(a, x1, ya, yb, k);
      continue;
    }
    for (const o of otv.filter(o => o[1] < m && o[3] > m).sort((p, q) => p[0] - q[0])) {
      if (o[0] > a + 0.02) f(a, o[0], ya, ya + H, k);
      a = Math.max(a, o[2]);
    }
    if (x1 > a + 0.02) f(a, x1, ya, ya + H, k);
  }
}
/** Rozřízne obdélník s otvory na co nejmíň obdélníků. */
function kusy(x0: number, x1: number, y0: number, y1: number, otv: Otvor[], f: (a: number, b: number, ya: number, yb: number) => void) {
  const Y = [...new Set([y0, y1, ...otv.flatMap(o => [o[1], o[3]])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let i = 0; i < Y.length - 1; i++) if (Y[i + 1] - Y[i] > 0.01) rady(x0, x1, Y[i], Y[i + 1], 99, otv, f);
}
/** Vyplní stěnu materiálem. m = měřítko řad (vysoké domy je mají větší, ať se vejdou do rozpočtu). */
function zdivo(mat: Mat, x0: number, x1: number, y0: number, y1: number, otv: Otvor[], c: Cl, m = 1) {
  m *= usp(1, 1.7);
  c = nater(c);
  if (mat === 'srub') {
    rady(x0, x1, y0, y1, Math.min(0.7, 0.28 * m), otv, (a, b, ya, yb) => {
      const t = mx(dk(c, r.f(0.78, 1.18)), '#6f6a60', r.f(0, 0.22)),
        ym = lp(ya, yb, 0.46),
        // tlustší klády nesmí přerůst okenice a šambrány
        z = Math.min(0.12, 0.085 * m);
      // dlouhý dům: kláda jen jednou šikmou plochou, stín pod další kládou drží barva
      if (jemne < 0.15) return q4(g, [a, ya, z], [b, ya, z], [b, yb, 0], [a, yb, 0], dk(t, 1.08), dk(t, 1.08), dk(t, 0.42), dk(t, 0.42), 0, 0.03);
      q4(g, [a, ya, 0], [b, ya, 0], [b, ym, z], [a, ym, z], dk(t, 0.3), dk(t, 0.3), t, t, 0, 0.03);
      q4(g, [a, ym, z], [b, ym, z], [b, yb, 0], [a, yb, 0], dk(t, 1.12), dk(t, 1.12), dk(t, 0.72), dk(t, 0.72), 0, 0.03);
    });
    return;
  }
  if (mat === 'prkna') {
    rady(x0, x1, y0, y1, Math.min(0.6, 0.23 * m), otv, (a, b, ya, yb) => {
      const t = dk(c, r.f(0.84, 1.13)),
        d = dk(t, 0.62);
      q4(g, [a, ya, 0.035], [b, ya, 0.035], [b, yb, 0.004], [a, yb, 0.004], t, t, d, d, 0, 0.03);
    });
    return;
  }
  if (mat === 'desky') {
    const n = Math.max(1, Math.round((x1 - x0) / (0.3 * m))),
      W = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * W,
        t = dk(c, r.f(0.74, 1.12) * (i % 2 ? 0.9 : 1.04));
      kusy(
        a,
        a + W,
        y0,
        y1,
        otv.filter(o => o[0] < a + W / 2 && o[2] > a + W / 2).map(o => [a, o[1], a + W, o[3]]),
        (p, q, ya, yb) => pl(p, ya, q, yb, i % 2 ? 0 : 0.03, t, 0.86, 1, 0.03)
      );
    }
    kusy(x0, x1, y0, y1, otv, (a, b, ya, yb) => pl(a, ya, b, yb, -0.01, c, 0.4));
    return;
  }
  if (mat === 'kvadry' || mat === 'kamen') {
    const hr = mat === 'kamen',
      h = Math.min(0.95, (hr ? 0.36 : 0.44) * m);
    kusy(x0, x1, y0, y1, otv, (a, b, ya, yb) => pl(a, ya, b, yb, 0, c, hr ? 0.5 : 0.62));
    rady(x0, x1, y0, y1, h, otv, (a, b, ya, yb, k) => {
      let x = a;
      while (x < b - 0.03) {
        const w = Math.min(b - x, r.f(0.5, 1.15) * m * (hr ? 0.85 : 1) * (x === a && k % 2 ? 0.6 : 1)),
          v = b - x - w < 0.28 ? b - x : w,
          t = mx(dk(c, r.f(0.78, 1.2)), hr ? '#7d7a72' : '#cbb9a4', r.f(0, hr ? 0.4 : 0.22)),
          q = () => (hr ? r.f(0.015, 0.07) : 0.022);
        if (hr)
          mn(
            [
              [x + q(), ya + q()],
              [x + v - q(), ya + q()],
              [x + v - q(), yb - q()],
              [x + q(), yb - q()]
            ],
            0.03,
            t,
            0.05
          );
        else pl(x + 0.022, ya + 0.02, x + v - 0.022, yb - 0.02, 0.025, t, 0.9, 1.04, 0.03);
        x += v;
      }
    });
    return;
  }
  kusy(x0, x1, y0, y1, otv, (a, b, ya, yb) => pl(a, ya, b, yb, 0, c, ya < y0 + 0.2 ? 0.88 : 0.97, 1, 0.035));
  if (mat === 'cihla' && jemne > 0.12) rady(x0, x1, y0, y1, 0.31 * m, otv, (a, b, ya) => pl(a, ya - 0.012, b, ya + 0.03 * m, 0.006, c, 0.72));
}

// ═════════════ okna ═════════════
/** Dělení okna na tabule: x0, y0, x1, y1 v poměru k otvoru. */
type Tabule = [number, number, number, number][];
const mrizka = (nx: number, ny: number): Tabule =>
  Array.from({ length: nx * ny }, (_, i) => [(i % nx) / nx, Math.floor(i / nx) / ny, ((i % nx) + 1) / nx, (Math.floor(i / nx) + 1) / ny]);
const TAB: Record<string, Tabule> = {
  jedno: [[0, 0, 1, 1]],
  dvoj: [
    [0, 0, 0.5, 0.7],
    [0, 0.7, 0.5, 1],
    [0.5, 0, 1, 1]
  ],
  troj: [
    [0, 0, 0.3, 1],
    [0.3, 0, 0.7, 1],
    [0.7, 0, 1, 0.7],
    [0.7, 0.7, 1, 1]
  ],
  kriz: [
    [0, 0, 0.5, 0.64],
    [0.5, 0, 1, 0.64],
    [0, 0.64, 0.5, 1],
    [0.5, 0.64, 1, 1]
  ],
  tri: [
    [0, 0, 0.333, 0.72],
    [0.333, 0, 0.667, 0.72],
    [0.667, 0, 1, 0.72],
    [0, 0.72, 0.333, 1],
    [0.333, 0.72, 0.667, 1],
    [0.667, 0.72, 1, 1]
  ],
  stal: [
    [0, 0, 0.26, 0.68],
    [0.26, 0, 0.74, 0.68],
    [0.74, 0, 1, 0.68],
    [0, 0.68, 0.26, 1],
    [0.26, 0.68, 0.74, 1],
    [0.74, 0.68, 1, 1]
  ],
  sest: mrizka(2, 3),
  devet: mrizka(3, 3),
  pas: mrizka(4, 1)
};
const SKLO = '#1c2730',
  PRKNA = ['#6d5b43', '#5b4a36', '#7a6a50', '#4c4032', '#85765a'];
interface OO {
  /** hloubka zapuštění */ d?: number;
  /** barva ostění */ ost?: Cl;
  /** parapet, null = žádný */ par?: Cl | null;
  /** tloušťka rámu */ f?: number;
  /** barva zdi kolem, kvůli sazím */ zed?: Cl;
  /** horní hrana zdi nad oknem, kam smí saze */ strop?: number;
  /** bez drobností */ klid?: boolean;
}
/** Okno zapuštěné do stěny. Rozsvícený pokoj hra kreslí v hloubce 0.1, proto musí být sklo hlouběji a ozdoby před ním. */
function okno(x0: number, y0: number, x1: number, y1: number, st: string, ram: Cl, tab: Tabule, o: OO = {}) {
  const d = o.d ?? 0.17,
    w = x1 - x0,
    h = y1 - y0,
    os = o.ost ?? '#4a453c',
    f = o.f ?? 0.055;
  if (vs > 0) {
    q4(g, [x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], os, dk(os, 0.6), dk(os, 0.5), os);
    if (jemne > 0) q4(g, [x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], '#1e1d1a');
  } else q4(g, [x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], dk(os, 0.6), os, os, dk(os, 0.5));
  if (o.par !== null) kb(x0 - 0.07, y0 - 0.07, x1 + 0.07, y0, -d, 0.11, o.par ?? '#8b8d8c', { k: 0.8, s: vs > 0 && jemne > 0 });
  else q4(g, [x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d], os);
  if (st === 'boards') return zabedneno(x0, y0, x1, y1, d);
  if (stT > 2) ram = '#e6e2d4';
  if (st === 'broken' || st === 'burnt') {
    pl(x0, y0, x1, y1, -d, '#07080a', 1, 1, 0);
    if (st === 'burnt') {
      const z = o.zed;
      if (z !== undefined) {
        const t = Math.min(y1 + r.f(0.5, 1.1), o.strop ?? y1 + 0.4);
        q4(
          g,
          [x0 - 0.05, y1, 0.014],
          [x1 + 0.05, y1, 0.014],
          [x1 - w * r.f(0.05, 0.3), t, 0.014],
          [x0 + w * r.f(0.05, 0.3), t, 0.014],
          '#0d0c0b',
          '#0d0c0b',
          dk(z, 0.62),
          dk(z, 0.62),
          0,
          0
        );
        for (const [a, b] of [
          [x0 - 0.22, x0],
          [x1, x1 + 0.22]
        ])
          pl(a, y0 + h * 0.4, b, y1, 0.012, z, 0.8, 0.3, 0);
      }
      cara(x0 + w * 0.2, y0, x0 + w * r.f(0.3, 0.6), y0 + h * 0.6, 0.05, -d + 0.04, '#15110e');
      return;
    }
    for (let i = 0; i < 3; i++) {
      const a = r.f(x0, x1 - 0.3),
        up = r.ch(0.35);
      t3(
        g,
        [a, up ? y1 : y0, -d + 0.02],
        up ? [a + 0.12, y1 - r.f(0.2, 0.6), -d + 0.02] : [a + r.f(0.2, 0.5), y0, -d + 0.02],
        up ? [a + 0.36, y1, -d + 0.02] : [a + r.f(0, 0.3), y0 + r.f(0.25, 0.8) * h, -d + 0.02],
        '#3d4d57',
        '#2c3942',
        '#536770',
        -0.8
      );
    }
    const z = -d + 0.03;
    pl(x0, y0, x0 + f, y1, z, ram, 0.8);
    pl(x1 - f, y0, x1, y1, z, ram, 0.8);
    pl(x0, y1 - f, x1, y1, z, ram, 0.7);
    if (r.ch(0.6)) pl(x0 + w * 0.5 - f / 2, y0, x0 + w * 0.5 + f / 2, y1, z, ram, 0.8);
    if (r.ch(0.4) && !o.klid) {
      // záclona vyfouknutá ven
      const c = od(r.pick(['#a39a84', '#8a5f4c', '#6d7a72', '#b3a98e']), 0.12),
        a = r.f(x0 + 0.1, x1 - 0.5),
        b = a + r.f(0.25, 0.45),
        l = r.f(0.5, 1.1);
      q4(g, [a, y0 + h * 0.75, -0.02], [b, y0 + h * 0.7, 0], [b + 0.1, y0 - 0.02, 0.17], [a + 0.05, y0 - 0.02, 0.17], c, c, dk(c, 0.8), dk(c, 0.8));
      q4(
        g,
        [a + 0.12, y0 - l, 0.13],
        [b + 0.12, y0 - l * 0.8, 0.13],
        [b + 0.1, y0 - 0.02, 0.17],
        [a + 0.05, y0 - 0.02, 0.17],
        dk(c, 0.9),
        dk(c, 0.7),
        c,
        c
      );
    }
    return;
  }
  pl(x0, y0, x1, y1, -d, ram, 0.85, 0.95, 0.03);
  if (jemne < 0.4 && tab.length > 4) tab = TAB.kriz;
  if (jemne < 0.12 && tab.length > 3) tab = TAB.dvoj;
  const S = r.f(0.85, 1.25);
  for (const [a, b, c, e] of tab)
    pl(
      x0 + a * w + (a ? f / 2 : f),
      y0 + b * h + (b ? f / 2 : f),
      x0 + c * w - (c < 1 ? f / 2 : f),
      y0 + e * h - (e < 1 ? f / 2 : f),
      -d + 0.014,
      SKLO,
      0.5 * S,
      1.65 * S,
      0.12,
      -0.95
    );
  if (st === 'folie' || st === 'zalep' || st === 'zaves') return zabydlene(x0, y0, x1, y1, st);
  const z = -d + 0.026;
  if (st === 'curtain') {
    const c = od(r.pick(['#8c8268', '#8a4f3c', '#5d6f52', '#a08a58', '#5a6c7c', '#a39c88']), 0.1),
      k = r.f(0.22, 0.46);
    pl(x0 + f, y0 + f, x0 + w * k, y1 - f, z, c, 0.6, 0.95);
    if (r.ch(0.7) && jemne > -0.3) pl(x1 - w * r.f(0.18, 0.4), y0 + f, x1 - f, y1 - f, z, c, 0.6, 0.95);
    return;
  }
  if (o.klid) return;
  const q = r();
  if (q < 0.09) {
    // papírové pásky proti tlakové vlně
    for (const [a, b] of [
      [x0 + f, x0 + w * 0.5],
      [x0 + w * 0.5, x1 - f]
    ]) {
      cara(a, y0 + f, b, y1 - f, 0.045, z, '#a8a18c', 0.9);
      cara(a, y1 - f, b, y0 + f, 0.045, z, '#a8a18c', 0.9);
    }
  } else if (q < 0.15) pl(x0 + f, y0 + f, x1 - f, y0 + h * r.f(0.35, 0.6), z, r.pick(['#8f8a78', '#77807e', '#9a8f70']), 0.8, 1, 0.08);
  else if (q < 0.2) {
    // květináče za sklem
    for (let x = x0 + 0.2; x < x1 - 0.2; x += r.f(0.3, 0.5)) {
      pl(x - 0.07, y0 + f, x + 0.07, y0 + 0.2, z, '#8a4a30');
      t3(g, [x - 0.14, y0 + 0.2, z], [x + 0.14, y0 + 0.2, z], [x + r.f(-0.08, 0.08), y0 + r.f(0.4, 0.62), z], '#4d6338', '#3c4f2c', '#6a7d48');
    }
  }
}
/** Okno, za kterým se bydlí: igelit na latích, zalepené sklo, nebo závěsy. Rozsvícený pokoj hra kreslí v hloubce 0.1, tohle je před ním. */
function zabydlene(x0: number, y0: number, x1: number, y1: number, st: string) {
  const w = x1 - x0,
    h = y1 - y0,
    z = -0.085;
  if (st === 'zaves') {
    const c = r.pick(['#a8452f', '#c79a45', '#4f7f6a', '#b0607a', '#5f7fae', '#d8cba8', '#8a5a9a']),
      ym = y0 + h * r.f(0.32, 0.46);
    for (const s of [-1, 1]) {
      // stažený v půlce, pod ní se zase rozevře
      const kraj = s < 0 ? x0 + 0.04 : x1 - 0.04,
        P = (k: number, y: number): V3 => [kraj - s * w * k, y, z],
        [a, b, e] = [r.f(0.2, 0.28), r.f(0.07, 0.1), r.f(0.13, 0.18)],
        pas = (k0: number, ya: number, k1: number, yb: number, j0: number, j1: number) =>
          s < 0
            ? q4(g, P(0, ya), P(k0, ya), P(k1, yb), P(0, yb), dk(c, j0 * 0.8), dk(c, j0), dk(c, j1), dk(c, j1 * 0.8), 0, 0.03)
            : q4(g, P(k0, ya), P(0, ya), P(0, yb), P(k1, yb), dk(c, j0), dk(c, j0 * 0.8), dk(c, j1 * 0.8), dk(c, j1), 0, 0.03);
      pas(b, ym, a, y1 - 0.05, 0.62, 1);
      pas(e, y0 + 0.05, b, ym, 0.75, 0.62);
    }
    pl(x0 + 0.04, y1 - 0.22, x1 - 0.04, y1 - 0.04, z + 0.008, dk(c, 0.92), 0.8, 1.05);
    return;
  }
  if (st === 'folie') {
    const c = r.pick(PRKNA),
      f = od('#8fa0a6', 0.12);
    // cípy igelitu, které nejsou vypnuté
    for (const [a, b, u, v] of [
      [x0, y0, 0.3, 0.24],
      [x1, y0, -0.34, 0.2],
      [x0, y1, 0.26, -0.22],
      [x1, y1, -0.3, -0.28]
    ])
      if (r.ch(0.75)) {
        const p: V3 = [a, b, 0.012],
          q: V3 = [a + u * w, b, 0.02],
          t: V3 = [a, b + v * h, 0.02];
        u * v > 0 ? t3(g, p, q, t, dk(f, 1.1), dk(f, 0.7), dk(f, 0.8), -0.5) : t3(g, p, t, q, dk(f, 1.1), dk(f, 0.8), dk(f, 0.7), -0.5);
      }
    for (const y of [y0, y1]) pl(x0 - 0.07, y - 0.045, x1 + 0.07, y + 0.045, 0.026, c, 0.9, 1.05, 0.08);
    for (const x of [x0, (x0 + x1) / 2, x1]) pl(x - 0.04, y0, x + 0.04, y1, 0.022, c, 0.8, 1, 0.08);
    if (r.ch(0.5)) cara(x0, y0 + h * 0.3, x1, y0 + h * 0.72, 0.07, 0.03, dk(c, 1.12));
    return;
  }
  // sklo přelepené papírem a jedna tabulka z překližky
  const m = (x0 + x1) / 2,
    p = r.int(0, 2);
  for (const [i, a, b] of [
    [0, x0 + 0.05, m - 0.03],
    [1, m + 0.03, x1 - 0.05]
  ]) {
    if (p === i) {
      const y = y0 + h * r.f(0.35, 0.6);
      pl(a, y0 + 0.04, b, y, -0.05, r.pick(['#a08a62', '#8d7a58', '#77736a']), 0.8, 1, 0.08);
      for (const q of [a + 0.06, b - 0.06]) kos(q, y - 0.08, 0.05, 0.05, -0.04, '#3a352c');
    } else {
      cara(a, y0 + 0.06, b, y1 - 0.06, 0.05, z, '#b5ad96', 0.9);
      cara(a, y1 - 0.06, b, y0 + 0.06, 0.05, z, '#b5ad96', 0.9);
    }
  }
}
/** Čím si lidé zatloukli okno. */
function zabedneno(x0: number, y0: number, x1: number, y1: number, d: number) {
  const w = x1 - x0,
    h = y1 - y0,
    k = r();
  if (k > 0.55) pl(x0, y0, x1, y1, -d, '#0b0c0d', 1, 1, 0);
  if (k > 0.55) {
    let y = y0 + 0.03;
    while (y < y1 - 0.1) {
      const t = r.f(0.16, 0.24),
        q = r.f(-0.05, 0.05),
        c = r.pick(PRKNA);
      q4(
        g,
        [x0 - 0.08, y + q, 0.03],
        [x1 + 0.08, y - q, 0.03],
        [x1 + 0.08, y - q + t, 0.03],
        [x0 - 0.08, y + q + t, 0.03],
        dk(c, 0.9),
        c,
        c,
        dk(c, 0.9),
        0,
        0.12
      );
      y += t + r.f(0.03, 0.13);
    }
  } else if (k > 0.36) {
    // plech nebo překližka
    const c = r.pick(['#7d7a70', '#8a6a48', '#6d4a34', '#8f7f5e']);
    pl(x0 - 0.05, y0 - 0.02, x1 + 0.05, y1 + 0.04, 0.02, c, 0.82, 1.05, 0.08);
    for (let i = 1; i < 3; i++) pl(x0 + (w * i) / 3 - 0.02, y0, x0 + (w * i) / 3 + 0.02, y1, 0.026, c, 0.6);
    if (r.ch(0.4))
      (cara(x0 + w * 0.25, y0 + h * 0.25, x0 + w * 0.75, y0 + h * 0.75, 0.07, 0.03, '#c9c3b2'),
        cara(x0 + w * 0.25, y0 + h * 0.75, x0 + w * 0.75, y0 + h * 0.25, 0.07, 0.03, '#c9c3b2'));
  } else if (k > 0.2) {
    // koberec přibitý přes okno
    const c = r.pick(['#7c2f28', '#6e2a38', '#35506a']);
    pl(x0 - 0.1, y0 - 0.12, x1 + 0.1, y1 + 0.05, 0.03, c, 0.8, 1);
    for (const y of [y0, y1 - 0.12]) pl(x0 - 0.1, y, x1 + 0.1, y + 0.06, 0.036, '#c2a468', 0.8);
    kos((x0 + x1) / 2, (y0 + y1) / 2, w * 0.6, h * 0.55, 0.036, '#c2a468');
    kos((x0 + x1) / 2, (y0 + y1) / 2, w * 0.36, h * 0.34, 0.042, c);
  } else {
    // pytle s pískem a nahoře škvíra na hlídku
    pl(x0, y0, x1, y1, -d, '#0b0c0d', 1, 1, 0);
    pytle(x0, x1, y0, Math.max(2, Math.round((h * 0.62) / 0.24)), -0.1);
    if (r.ch(0.5)) kb(x0 - 0.05, y1 - 0.3, x1 + 0.05, y1 - 0.06, -0.06, 0.03, r.pick(PRKNA));
  }
}
/** Pytle s pískem v n řadách, líc v z + 0.24. */
function pytle(x0: number, x1: number, y: number, n: number, z: number) {
  const m = Math.max(1, Math.round((x1 - x0) / 0.5)),
    W = (x1 - x0) / m;
  for (let k = 0; k < n; k++)
    for (let i = 0; i < m; i++) {
      const c = od(r.pick(['#8d8060', '#7f7355', '#97895f']), 0.12),
        a = x0 + i * W + (k % 2 ? 0.08 : -0.02),
        b = a + W - 0.02,
        u = y + k * 0.23,
        t = z + r.f(0.2, 0.27);
      q4(g, [a, u, t - 0.05], [b, u, t - 0.05], [b, u + 0.13, t], [a, u + 0.13, t], dk(c, 0.45), dk(c, 0.45), c, c, 0, 0.05);
      q4(
        g,
        [a, u + 0.13, t],
        [b, u + 0.13, t],
        [b - 0.04, u + 0.24, z],
        [a + 0.04, u + 0.24, z],
        dk(c, 1.05),
        dk(c, 1.05),
        dk(c, 0.7),
        dk(c, 0.7),
        0,
        0.05
      );
    }
}

// ═════════════ šambrány: co je kolem okna ═════════════
type Samb = (x0: number, y0: number, x1: number, y1: number) => void;
const SAMB = {
  nic: (): Samb => () => {},
  /** Natřený pruh. */
  pruh:
    (c: Cl, w = 0.12): Samb =>
    (x0, y0, x1, y1) => {
      pl(x0 - w, y0 - w * 0.6, x0, y1 + w, 0.02, c, 0.9);
      pl(x1, y0 - w * 0.6, x1 + w, y1 + w, 0.02, c, 0.9);
      pl(x0, y1, x1, y1 + w, 0.02, c);
    },
  /** Štukový rám s římsou; hl = co je nad ní. */
  stuk:
    (c: Cl, hl: 'nic' | 'klenak' | 'troj' | 'obl' = 'nic', w = 0.14): Samb =>
    (x0, y0, x1, y1) => {
      const m = (x0 + x1) / 2,
        W = (x1 - x0) / 2 + w + 0.1;
      kb(x0 - w, y0 - 0.02, x0, y1, 0, 0.06, c, { v: true });
      kb(x1, y0 - 0.02, x1 + w, y1, 0, 0.06, c, { v: true });
      kb(x0 - w - 0.03, y1, x1 + w + 0.03, y1 + 0.13, 0, 0.07, c);
      if (hl === 'klenak') {
        kb(x0 - w - 0.09, y1 + 0.13, x1 + w + 0.09, y1 + 0.21, 0, 0.17, c, { s: vs > 0 });
        mn(
          [
            [m - 0.09, y1 - 0.06],
            [m + 0.09, y1 - 0.06],
            [m + 0.14, y1 + 0.2],
            [m - 0.14, y1 + 0.2]
          ],
          0.12,
          dk(c, 1.06)
        );
      } else if (hl !== 'nic') {
        const y = y1 + 0.15,
          H = hl === 'troj' ? 0.34 : 0.3;
        kb(m - W, y, m + W, y + 0.08, 0, 0.18, c, { s: vs > 0 });
        const P: V2[] =
          hl === 'troj'
            ? [
                [-W, 0],
                [0, H],
                [W, 0]
              ]
            : oblouk(W * 2, H, -H / (W * 2), 6);
        for (let i = 0; i < P.length - 1; i++) {
          const [a, b] = [P[i], P[i + 1]];
          t3(g, [m, y + 0.08, 0.08], [m + b[0], y + 0.08 + b[1], 0.08], [m + a[0], y + 0.08 + a[1], 0.08], dk(c, 0.72));
          q4(
            g,
            [m + a[0], y + 0.03 + a[1], 0.18],
            [m + b[0], y + 0.03 + b[1], 0.18],
            [m + b[0], y + 0.12 + b[1], 0.18],
            [m + a[0], y + 0.12 + a[1], 0.18],
            c
          );
          q4(
            g,
            [m + a[0], y + 0.12 + a[1], 0.18],
            [m + b[0], y + 0.12 + b[1], 0.18],
            [m + b[0], y + 0.12 + b[1], 0],
            [m + a[0], y + 0.12 + a[1], 0],
            dk(c, 1.08)
          );
        }
      }
    },
  /** Cihlový rám se zuby po stranách a stupňovitým kokošníkem nahoře. */
  cihla:
    (c: Cl, c2: Cl = c, bohate = true): Samb =>
    (x0, y0, x1, y1) => {
      const n = bohate && jemne > 0.45 ? 5 : 3,
        h = (y1 - y0 + 0.16) / n,
        m = (x0 + x1) / 2,
        w = x1 - x0;
      for (let k = 0; k < n; k++)
        for (const s of [-1, 1]) {
          const e = s < 0 ? x0 : x1,
            q = s * (k % 2 ? 0.13 : 0.27);
          pl(Math.min(e, e + q), y0 - 0.08 + k * h, Math.max(e, e + q), y0 - 0.08 + (k + 1) * h - 0.02, 0.03, k % 2 ? c2 : c, 0.92, 1, 0.07);
        }
      kb(x0 - 0.27, y1, x1 + 0.27, y1 + 0.13, 0, 0.07, c);
      if (!bohate) return;
      for (const [k, t] of [
        [0.36, 0.13],
        [0.2, 0.25]
      ] as const)
        pl(m - w * k, y1 + t, m + w * k, y1 + t + 0.12, 0.05, k > 0.3 ? c2 : c, 0.95, 1.05, 0.06);
      kos(m, y1 + 0.2, 0.18, 0.2, 0.06, c);
    },
  /** Ocelový překlad přes okno, nýty a rez stékající po zdi. */
  ocel:
    (c: Cl, zed: Cl): Samb =>
    (x0, y0, x1, y1) => {
      kb(x0 - 0.3, y1 + 0.01, x1 + 0.3, y1 + 0.2, 0, 0.08, c, { k: 0.7 });
      pl(x0 - 0.3, y1 + 0.085, x1 + 0.3, y1 + 0.125, 0.084, dk(c, 0.55));
      for (const x of [x0 - 0.2, x0 - 0.04, x1 + 0.04, x1 + 0.2])
        if (r.ch(0.55)) pl(x - 0.035, y1 - r.f(0.35, 1.1), x + 0.035, y1 + 0.01, 0.012, mx(zed, c, 0.75), 0.75, 1.1, 0);
      kb(x0 - 0.1, y0 - 0.12, x1 + 0.1, y0 - 0.05, 0, 0.1, c, { k: 0.7 });
    },
  /** Vyřezávaný dřevěný rám s korunou a visací krajkou. */
  vyrez:
    (c: Cl, c2: Cl, typ: number, w = 0.15): Samb =>
    (x0, y0, x1, y1) => {
      const m = (x0 + x1) / 2,
        W = (x1 - x0) / 2 + w,
        y = y1 + 0.02;
      if (jemne < 0.4) {
        // z dálky stačí obrys
        for (const x of [x0 - w, x1]) pl(x, y0 - 0.12, x + w, y1, 0.05, c, 0.92);
        jemne < -0.1 ? pl(m - W - 0.07, y, m + W + 0.07, y + 0.13, 0.1, c) : kb(m - W - 0.07, y, m + W + 0.07, y + 0.13, 0, 0.13, c, { s: false });
        mn(
          typ === 0
            ? [
                [m - W, y + 0.13],
                [m + W, y + 0.13],
                [m, y + 0.52]
              ]
            : typ === 1
              ? [
                  [m - W, y + 0.13],
                  [m + W, y + 0.13],
                  [m + 0.16, y + 0.5],
                  [m - 0.16, y + 0.5]
                ]
              : [
                  [m - W, y + 0.13],
                  [m + W, y + 0.13],
                  [m + W * 0.6, y + 0.36],
                  [m, y + 0.48],
                  [m - W * 0.6, y + 0.36]
                ],
          0.09,
          c
        );
        kos(m, y + 0.28, 0.3, 0.26, 0.1, c2);
        for (const s of jemne < -0.1 ? [-1, 1] : [-1, 0, 1])
          t3(g, [m + s * W * 0.66 - 0.2, y0 - 0.12, 0.07], [m + s * W * 0.66, y0 - 0.36, 0.07], [m + s * W * 0.66 + 0.2, y0 - 0.12, 0.07], c);
        return;
      }
      kb(x0 - w, y0 - 0.12, x0, y1, 0, 0.07, c, { v: true });
      kb(x1, y0 - 0.12, x1 + w, y1, 0, 0.07, c, { v: true });
      for (const x of [x0 - w / 2, x1 + w / 2]) for (const k of [0.25, 0.62]) kos(x, lp(y0, y1, k), w * 0.62, 0.26, 0.078, c2);
      kb(m - W - 0.07, y, m + W + 0.07, y + 0.13, 0, 0.13, c, { s: vs > 0 });
      // koruna
      const z = 0.09;
      if (typ === 0) {
        mn(
          [
            [m - W, y + 0.13],
            [m + W, y + 0.13],
            [m + W * 0.62, y + 0.27],
            [m, y + 0.52],
            [m - W * 0.62, y + 0.27]
          ],
          z,
          c
        );
        kruh(m, y + 0.27, 0.12, z + 0.012, c2, 8);
        for (const s of [-1, 1])
          mn(
            [
              [m + s * W - 0.05, y + 0.13],
              [m + s * W + 0.05, y + 0.13],
              [m + s * W, y + 0.38]
            ],
            z,
            c
          );
      } else if (typ === 1) {
        for (const s of [-1, 1]) {
          const P: V2[] = [
            [0, 0.13],
            [W, 0.13],
            [W * 0.92, 0.25],
            [W * 0.5, 0.31],
            [0.12, 0.5],
            [0, 0.5]
          ];
          mn(
            (s > 0 ? P : P.map(([a, b]): V2 => [-a, b]).reverse()).map(([a, b]): V2 => [m + a, y + b]),
            z,
            c
          );
          kruh(m + s * W * 0.5, y + 0.21, 0.06, z + 0.012, c2, 6);
        }
        kos(m, y + 0.36, 0.17, 0.26, z + 0.012, c2);
      } else {
        for (const [u, h] of [
          [-0.66, 0.22],
          [0, 0.34],
          [0.66, 0.22]
        ]) {
          kruh(m + u * W, y + 0.13, W * 0.34, z, c, Math.round(usp(10, 5)), h);
          kruh(m + u * W, y + 0.14, W * 0.19, z + 0.012, c2, Math.round(usp(8, 4)), h * 0.6);
        }
      }
      // krajka pod parapetem
      const n = Math.max(3, Math.round((W * 2) / usp(0.24, 0.5))),
        q = (W * 2) / n;
      for (let i = 0; i < n; i++)
        t3(
          g,
          [m - W + i * q, y0 - 0.12, 0.07],
          [m - W + (i + 0.5) * q, y0 - 0.32 - (i % 2 ? 0 : 0.06), 0.07],
          [m - W + (i + 1) * q, y0 - 0.12, 0.07],
          c
        );
    },
  /** Okrajové kachle ve dvou barvách. */
  kachle:
    (c: Cl, c2: Cl, w = 0.16): Samb =>
    (x0, y0, x1, y1) => {
      const n = Math.max(3, Math.round((y1 - y0) / usp(0.3, 0.52))),
        h = (y1 - y0) / n,
        m = Math.max(3, Math.round((x1 - x0 + 2 * w) / usp(0.3, 0.52))),
        b = (x1 - x0 + 2 * w) / m;
      for (let k = 0; k < n; k++)
        for (const x of [x0 - w, x1]) pl(x, y0 + k * h, x + w, y0 + (k + 1) * h - 0.015, 0.03, k % 2 ? c : c2, 0.95, 1.03, 0.1);
      for (let i = 0; i < m; i++) pl(x0 - w + i * b, y1, x0 - w + (i + 1) * b - 0.015, y1 + w, 0.03, i % 2 ? c2 : c, 1, 1, 0.1);
    },
  /** Kamenné kvádry kolem okna. */
  kamen:
    (c: Cl): Samb =>
    (x0, y0, x1, y1) => {
      if (jemne < 0.4) {
        // velký dům: kameny jen plošně, klenák vcelku
        for (let k = 0; k < 3; k++)
          for (const s of [-1, 1]) {
            const q = k % 2 ? 0.17 : 0.28,
              a = (y1 - y0) / 3;
            pl(s < 0 ? x0 - q : x1, y0 + k * a, s < 0 ? x0 : x1 + q, y0 + (k + 1) * a - 0.03, 0.03, c, 0.95, 1.02, 0.12);
          }
        mn(
          [
            [x0 - 0.18, y1 + 0.01],
            [x1 + 0.18, y1 + 0.01],
            [x1 + 0.26, y1 + 0.3],
            [x0 - 0.26, y1 + 0.3]
          ],
          0.05,
          c,
          0.08
        );
        return kos((x0 + x1) / 2, y1 + 0.17, 0.3, 0.42, 0.06, dk(c, 1.1));
      }
      const n = 4,
        h = (y1 - y0) / n;
      for (let k = 0; k < n; k++)
        for (const s of [-1, 1]) {
          const q = k % 2 ? 0.16 : 0.27,
            e = s < 0 ? x0 - q : x1;
          kb(e, y0 + k * h + 0.012, e + q, y0 + (k + 1) * h - 0.012, 0, 0.05, od(c, 0.1), { v: true });
        }
      const m = 5,
        W = x1 - x0 + 0.36;
      for (let i = 0; i < m; i++) {
        const a = x0 - 0.18 + (W * i) / m,
          b = a + W / m,
          s = (i - 2) * 0.03;
        mn(
          [
            [a + 0.01, y1 + 0.01],
            [b - 0.01, y1 + 0.01],
            [b + s + 0.01, y1 + (i === 2 ? 0.36 : 0.28)],
            [a + s - 0.01, y1 + (i === 2 ? 0.36 : 0.28)]
          ],
          i === 2 ? 0.08 : 0.055,
          od(c, 0.12)
        );
      }
    }
};
/** Dřevěné okenice po stranách. s = šířka křídla. */
function okenice(x0: number, y0: number, x1: number, y1: number, c: Cl, c2: Cl, s = 0.46, m = 0.02) {
  for (const k of [-1, 1]) {
    const q = r();
    if (q < 0.05) continue;
    const vis = q < 0.12 ? r.f(-0.16, 0.16) : 0,
      e = k < 0 ? x0 - m : x1 + m,
      a = Math.min(e, e + k * s),
      C2 = od(c, 0.08);
    g.push()
      .t(a + s / 2, (y0 + y1) / 2, 0.05)
      .rz(vis);
    const h = (y1 - y0) / 2 + 0.04;
    if (jemne < 0.4) {
      pl(-s / 2, -h, s / 2, h, 0.02, C2, 0.88, 1);
      pl(-s / 2 + 0.07, -h + 0.1, s / 2 - 0.07, h - 0.1, 0.026, c2, 0.8, 0.95);
      pl(-s / 2, -0.06, s / 2, 0.06, 0.03, C2);
      g.pop();
      continue;
    }
    kb(-s / 2, -h, s / 2, h, -0.03, 0.02, C2, { k: 0.88 });
    for (const [u, v] of [
      [-h + 0.08, -0.06],
      [0.06, h - 0.08]
    ]) {
      pl(-s / 2 + 0.07, u, s / 2 - 0.07, v, 0.026, c2, 0.8, 0.95);
      for (let y = u + 0.08; y < v - 0.03; y += usp(0.11, 0.42)) pl(-s / 2 + 0.07, y, s / 2 - 0.07, y + usp(0.035, 0.07), 0.032, C2, 0.62);
    }
    g.pop();
  }
}
/** Truhlík s kytkami, v zimě s kostrami kytek. */
function truhlik(x0: number, x1: number, y: number, z: number, c: Cl, kvet: Cl) {
  kb(x0, y, x1, y + 0.17, z, z + 0.18, c);
  const n = Math.round((x1 - x0) / 0.16);
  for (let i = 0; i < n; i++) {
    const x = lp(x0 + 0.08, x1 - 0.08, i / Math.max(1, n - 1)),
      h = r.f(0.12, 0.3);
    t3(
      g,
      [x - 0.1, y + 0.16, z + 0.1],
      [x + 0.1, y + 0.16, z + 0.12],
      [x + r.f(-0.1, 0.1), y + 0.16 + h, z + 0.14],
      zima ? '#5a4a34' : '#46602f',
      '#33481f',
      zima ? '#6d5a3e' : '#5c7a3c'
    );
    if (!zima && r.ch(0.6)) kos(x, y + 0.14 + h, 0.1, 0.1, z + 0.17, kvet, 0.2);
  }
}

// ═════════════ římsy a ozdoby na stěně ═════════════
interface RO {
  /** kostky pod římsou: barva a rozteč */ zub?: Cl;
  krok?: number;
  /** druhý, menší stupeň pod ní */ st?: boolean;
  t?: Cl;
}
/** Vodorovná římsa: výška h, vyložení v. */
function rimsa(x0: number, x1: number, y: number, h: number, v: number, c: Cl, o: RO = {}) {
  kb(x0, y, x1, y + h, 0, v, c, { s: vs > 0 && v > 0.12, t: o.t });
  if (o.st) kb(x0, y - h * 0.8, x1, y, 0, v * 0.5, c, { v: true, k: 0.72 });
  if (o.zub !== undefined) {
    const n = Math.max(1, Math.round((x1 - x0) / ((o.krok ?? 0.5) * usp(1, 1.8)))),
      q = (x1 - x0) / n,
      yy = y - (o.st ? h * 0.8 : 0),
      hh = h * 0.9;
    for (let i = 0; i < n; i++) {
      const a = x0 + (i + 0.25) * q;
      pl(a, yy - hh, a + q * 0.5, yy, v * 0.42, o.zub, 0.8, 0.95);
      const s = vs > 0 ? a + q * 0.5 : a;
      if (vs > 0) q4(g, [s, yy - hh, v * 0.42], [s, yy - hh, 0], [s, yy, 0], [s, yy, v * 0.42], dk(o.zub, 0.6));
      else q4(g, [s, yy - hh, 0], [s, yy - hh, v * 0.42], [s, yy, v * 0.42], [s, yy, 0], dk(o.zub, 0.7));
    }
  }
}
/** Řada trojúhelníčků (krajka, pila) špičkou dolů, nebo nahoru. */
const krajka = (x0: number, x1: number, y: number, h: number, krok: number, z: number, c: Cl) => {
  const n = Math.max(1, Math.round((x1 - x0) / (krok * usp(1, 1.6)))),
    q = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * q;
    h < 0
      ? t3(g, [a, y, z], [a + q / 2, y + h * (i % 2 ? 0.75 : 1), z], [a + q, y, z], c)
      : t3(g, [a, y, z], [a + q, y, z], [a + q / 2, y + h * (i % 2 ? 0.75 : 1), z], c);
  }
};
/** Spáry mezi panely: svislé v místech X, vodorovná dole. */
const spary = (X: number[], x0: number, x1: number, y0: number, y1: number, c: Cl, w = 0.075, kde = true) => {
  for (const x of X) if (r.ch(0.95)) pl(x - w / 2, y0, x + w / 2, y1, 0.008, c, 1, 1, 0.12);
  if (kde) pl(x0, y0 - w / 2, x1, y0 + w / 2, 0.009, c, 1, 1, 0.12);
};
/** Beraní rohy (košqar müjiz): dvě spirály na stonku, výška s. */
function rohy(x: number, y: number, s: number, z: number, c: Cl, w = 0.13, stonek = true) {
  const P: V2[] = [
    [0, -0.05],
    [0.2, 0.3],
    [0.5, 0.42],
    [0.8, 0.24],
    [0.78, -0.06],
    [0.52, -0.14],
    [0.42, 0.06]
  ];
  for (const k of [-1, 1])
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        b = P[i + 1];
      k > 0
        ? cara(x + a[0] * s, y + a[1] * s, x + b[0] * s * 1.03, y + b[1] * s * 1.03, w * s, z, c)
        : cara(x - b[0] * s * 1.03, y + b[1] * s * 1.03, x - a[0] * s, y + a[1] * s, w * s, z, c);
    }
  if (stonek) {
    pl(x - (w * s) / 2, y - 0.42 * s, x + (w * s) / 2, y, z, c);
    kos(x, y - 0.42 * s, 0.34 * s, 0.3 * s, z + 0.004, c);
  }
}
/** Vlnitý pás tloušťky w. */
function vlnovka(x0: number, x1: number, y: number, a: number, L: number, w: number, z: number, c: Cl, faze = 0, n = 6) {
  const m = Math.max(2, Math.round(((x1 - x0) / L) * n)),
    P = (i: number): V2 => {
      const x = lp(x0, x1, i / m);
      return [x, y + Math.sin(((x + faze) / L) * TAU) * a];
    };
  for (let i = 0; i < m; i++) {
    const p = P(i),
      q = P(i + 1);
    q4(g, [p[0], p[1] - w / 2, z], [q[0], q[1] - w / 2, z], [q[0], q[1] + w / 2, z], [p[0], p[1] + w / 2, z], c, c, c, c, 0, 0.05);
  }
}
/** Křížková výšivka: vzor v řádcích shora, opakuje se po šířce; znak → barva, mezera = nic. */
function vysivka(
  x0: number,
  y0: number,
  w: number,
  h: number,
  vz: string[],
  bar: Record<string, Cl>,
  z: number,
  o: { px?: number; svisle?: boolean; chyby?: number } = {}
) {
  const V = o.svisle ? Array.from({ length: vz[0].length }, (_, i) => vz.map(q => q[i]).join('')) : vz,
    ny0 = V.length,
    px = o.px ?? h / ny0,
    ny = Math.round(h / px),
    nx = Math.round(w / px),
    qx = w / nx,
    qy = h / ny,
    ch = o.chyby ?? 0,
    // vzor se zrcadlí kolem středu, aby oba konce skončily stejně
    sx = Math.floor(V[0].length / 2) - Math.floor(nx / 2) + V[0].length * 40,
    sy = o.svisle ? Math.floor(ny0 / 2) - Math.floor(ny / 2) + ny0 * 40 : 0;
  if (jemne < 0.55 && (w > h * 2.4 || h > w * 2.4)) {
    // dlouhý pás na velkém domě: místo křížků celé motivy
    const B = Object.values(bar),
      [a, b] = [B[0], B[1] ?? B[0]],
      sv = h > w,
      q = Math.min(w, h),
      n = Math.max(1, Math.round(Math.max(w, h) / (q * usp(0.8, 1.15)))),
      K = Math.max(w, h) / n;
    for (let i = 0; i < n; i++) {
      const X = sv ? x0 + w / 2 : x0 + (i + 0.5) * K,
        Y = sv ? y0 + (i + 0.5) * K : y0 + h / 2,
        [u, v] = sv ? [q * 0.86, K * 0.86] : [K * 0.86, q * 0.86],
        c = i % 2 ? b : a;
      kos(X, Y, u, v, z, c);
      kos(X, Y, u * 0.55, v * 0.55, z + 0.006, i % 2 ? a : '#d9d4c4');
      // čtvrtky dalšího motivu v rozích
      const d = i % 2 ? a : b,
        s = q * 0.24;
      if (sv)
        for (const k of [-1, 1])
          k > 0
            ? t3(g, [x0 + w, Y + K / 2 - s, z], [x0 + w, Y + K / 2 + s, z], [x0 + w - s * 1.3, Y + K / 2, z], d)
            : t3(g, [x0, Y + K / 2 + s, z], [x0, Y + K / 2 - s, z], [x0 + s * 1.3, Y + K / 2, z], d);
      else
        (t3(g, [X + K / 2 - s, y0, z], [X + K / 2 + s, y0, z], [X + K / 2, y0 + s * 1.3, z], d),
          t3(g, [X + K / 2 + s, y0 + h, z], [X + K / 2 - s, y0 + h, z], [X + K / 2, y0 + h - s * 1.3, z], d));
    }
    return;
  }
  for (let k = 0; k < ny; k++) {
    const R = V[(k + sy) % ny0];
    for (let i = 0; i < nx;) {
      const q = R[(i + sx) % R.length];
      let n = 1;
      while (i + n < nx && n < 5 && R[(i + n + sx) % R.length] === q) n++;
      if (bar[q] !== undefined && !(ch && r.ch(ch)))
        pl(x0 + i * qx, y0 + h - (k + 1) * qy, x0 + (i + n) * qx, y0 + h - k * qy, z, bar[q], 1, 1, 0.12);
      i += n;
    }
  }
}
// ——— mozaiky ———
/** Kus obrazu: elipsa e [x, y, rx, ry, natočení], tah k [x0, y0, x1, y1, r0, r1], mnohoúhelník p, nebo podmínka f. Platí poslední, který bod zakryje. */
interface Tvar {
  c: Cl;
  e?: [number, number, number, number, number?];
  k?: [number, number, number, number, number, number?];
  p?: V2[];
  f?: (x: number, y: number) => boolean;
}
/** Obraz v souřadnicích x −1..1, y podle poměru stran; pozadí je barva podle bodu. */
interface Obraz {
  poz: (x: number, y: number) => Cl;
  t: Tvar[];
}
const uvnitr = (q: Tvar, x: number, y: number) => {
  if (q.e) {
    const [a, b, rx, ry, u = 0] = q.e,
      X = x - a,
      Y = y - b,
      c = Math.cos(u),
      s = Math.sin(u);
    return ((X * c + Y * s) / rx) ** 2 + ((-X * s + Y * c) / ry) ** 2 < 1;
  }
  if (q.k) {
    const [a, b, c, d, r0, r1 = r0] = q.k,
      L = (c - a) ** 2 + (d - b) ** 2 || 1,
      t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L));
    return Math.hypot(x - lp(a, c, t), y - lp(b, d, t)) < lp(r0, r1, t);
  }
  if (q.p) {
    let u = false;
    for (let i = 0, j = q.p.length - 1; i < q.p.length; j = i++) {
      const [a, b] = q.p[i],
        [c, d] = q.p[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) u = !u;
    }
    return u;
  }
  return !!q.f?.(x, y);
};
/** Mozaika z dlaždic px na ploše w×h; sousední stejné dlaždice se slévají, část jich chybí. */
function mozaika(x0: number, y0: number, w: number, h: number, O: Obraz, o: { px?: number; ram?: Cl; chybi?: number; z?: number } = {}) {
  const nx = Math.round(w / (o.px ?? 0.34)),
    ny = Math.round(h / (o.px ?? 0.34)),
    qx = w / nx,
    qy = h / ny,
    z = o.z ?? 0.03,
    ch = o.chybi ?? 0.03;
  for (let k = 0; k < ny; k++) {
    const y = (((k + 0.5) / ny - 0.5) * 2 * h) / w,
      R: (Cl | null)[] = [];
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx) * 2 - 1;
      let c: Cl | null = null;
      for (let q = O.t.length - 1; q >= 0 && c === null; q--) if (uvnitr(O.t[q], x, y)) c = O.t[q].c;
      R.push(r.ch(ch) ? null : (c ?? O.poz(x, y)));
    }
    for (let i = 0; i < nx;) {
      let n = 1;
      while (i + n < nx && n < 3 && R[i + n] === R[i]) n++;
      if (R[i] !== null) pl(x0 + i * qx, y0 + k * qy, x0 + (i + n) * qx, y0 + (k + 1) * qy, z, R[i]!, 1, 1, 0.13);
      i += n;
    }
  }
  if (o.ram !== undefined) {
    const c = o.ram,
      t = 0.16;
    pl(x0 - t, y0 - t, x0 + w + t, y0, z + 0.01, c);
    pl(x0 - t, y0 + h, x0 + w + t, y0 + h + t, z + 0.01, c);
    pl(x0 - t, y0, x0, y0 + h, z + 0.01, c);
    pl(x0 + w, y0, x0 + w + t, y0 + h, z + 0.01, c);
  }
}
/** Paprsčité slunce jako tvary do mozaiky. */
const paprsky = (x: number, y: number, r0: number, r1: number, n: number, c: Cl, o = 0): Tvar => ({
  c,
  f: (X, Y) => {
    const d = Math.hypot(X - x, Y - y);
    return d > r0 && d < r1 && ((Math.atan2(Y - y, X - x) / TAU + 2) * n + o) % 1 < 0.5;
  }
});

/** Vyšívané vzory, shora dolů: r červená, k černá, z žlutá, m modrá, tečka plátno. */
const VZOR: Record<string, string[]> = {
  kriz: ['r..k.k..r', '.r.....r.', '..r.k.r..', 'k..rkr..k', '.k.krk.k.', 'k..rkr..k', '..r.k.r..', '.r.....r.'],
  hvezda: [
    'r...k.r.k...r',
    '.r..rk.kr..r.',
    '..rr.rrr.rr..',
    'k.rrr.r.rrr.k',
    '.k.rrr.rrr.k.',
    'r.r..rkr..r.r',
    '.rr.rk.kr.rr.',
    'r.r..rkr..r.r',
    '.k.rrr.rrr.k.',
    'k.rrr.r.rrr.k',
    '..rr.rrr.rr..',
    '.r..rk.kr..r.'
  ],
  ruze: [
    '....rr.rr....',
    '...rrrrrrr...',
    '.k.rrkkkrr.k.',
    'kkk.rrkrr.kkk',
    '.kkk.rrr.kkk.',
    'r.kkk.k.kkk.r',
    'rr.kk.k.kk.rr',
    'r.k..kkk..k.r',
    '.....k.k.....',
    'r.r.k...k.r.r',
    '.r.k..r..k.r.',
    'r.k..rrr..k.r'
  ],
  pas: ['rrrrrrrr', '........', 'r.k..k.r', '.rk..kr.', 'k.rrrr.k', '.rk..kr.', 'r.k..k.r', '........', 'rrrrrrrr'],
  vlna: ['..mm....', '.mmmm...', 'mm..mm..', 'm....mmm', '......mm'],
  /** kobercové rohy do pásu */ kosk: ['tt.tt.tt.', 't...t...t', '.tt.t.tt.', '.t..t..t.', '..ttttt..', '....t....', 'ttttttttt']
};

// ═════════════ balkony ═════════════
// Počítá se od podlahy patra: y = 0 je podlaha, stěna v z = 0, balkon vyčnívá do z = d.
interface BO {
  c: Cl;
  c2?: Cl;
  ram?: Cl;
  d?: number;
  /** stav okna za balkonem */ st: string;
  /** co na balkonech bývá */ co: string[];
  /** šetřit */ hrub?: boolean;
}
/** Zasklený balkon vrací, kde svítí: x0, y0, x1, y1, z. */
type Balkon = (x0: number, x1: number, o: BO) => [number, number, number, number, number] | void;
/** Svislá plocha napříč stěnou, obrácená k viditelnému boku. */
const bok = (x: number, y0: number, y1: number, z0: number, z1: number, c: Cl, k0 = 0.68, k1 = 0.84, e = 0) => {
  const a = dk(c, k0),
    b = dk(c, k1);
  vs > 0
    ? q4(g, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], a, a, b, b, e)
    : q4(g, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], a, a, b, b, e);
};
/** Podlaha balkonu nebo pavlače; v zimě s převisem a rampouchy. */
function deska(x0: number, x1: number, d: number, c: Cl, o: { t?: Cl; h?: number; led?: number; y?: number } = {}) {
  const h = o.h ?? 0.15,
    y = o.y ?? 0;
  kb(x0, y - h, x1, y, 0, d, c, { t: o.t ?? '#8a8d8e', s: vs > 0, k: 0.8 });
  if (zima && (o.led ?? 1)) ledy(x0, x1, y - h + 0.02, d + 0.01, 0.8 * (o.led ?? 1));
}
/** Rampouchy pod hranou: tučné, ať jsou vidět i z výšky. */
function ledy(x0: number, x1: number, y: number, z: number, k = 1) {
  let x = x0 + zr.f(0, 0.4);
  while (x < x1 - 0.05) {
    if (zr.ch(0.7)) {
      const l = zr.f(0.12, 0.42) * k * (zr.ch(0.16) ? 2 : 1),
        w = 0.03 + l * 0.06;
      t3(g, [x - w, y, z], [x, y - l, z + 0.01], [x + w, y, z], '#9fbccd', '#d5e4ec', '#9fbccd', -0.85, 0.1);
    }
    x += zr.f(0.12, 0.42) * (jemne > 0.5 ? 1 : 1.5);
  }
}
/** Převis sněhu na hraně, čtyři plochy na metr. */
function previs(x0: number, x1: number, y: number, z: number, R = 0.15) {
  const n = Math.max(1, Math.round((x1 - x0) / (jemne > 0.5 ? 1.3 : 2.4))),
    c = '#b9c5ce';
  let a = R * zr.f(0.7, 1.2);
  for (let i = 0; i < n; i++) {
    const b = R * zr.f(0.5, 1.35),
      u = lp(x0, x1, i / n),
      v = lp(x0, x1, (i + 1) / n);
    q4(
      g,
      [u, y - a * 0.7, z + a * 0.5],
      [v, y - b * 0.7, z + b * 0.5],
      [v, y + b * 0.35, z + b * 1.15],
      [u, y + a * 0.35, z + a * 1.15],
      dk(c, 0.8),
      dk(c, 0.8),
      c,
      c
    );
    q4(g, [u, y + a * 0.35, z + a * 1.15], [v, y + b * 0.35, z + b * 1.15], [v, y + b, z - 0.12], [u, y + a, z - 0.12], c);
    a = b;
  }
}
const HADRY = ['#a9a08c', '#8c3b32', '#53708a', '#9a9a8e', '#7b8052', '#b88a4a', '#5a4a66', '#c2b79c'];
/** Šňůra s prádlem mezi dvěma body ve stejné hloubce; vitr = o kolik ho odfukuje. */
function pradlo(x0: number, x1: number, y: number, z: number, vitr = 0, hust = 0.8) {
  pl(x0, y - 0.012, x1, y + 0.02, z - 0.01, '#2a2824');
  let x = x0 + r.f(0.08, 0.3);
  while (x < x1 - 0.35) {
    const w = r.f(0.32, 0.62),
      h = r.f(0.45, 0.95),
      c = r.pick(HADRY),
      s = vitr * r.f(0.6, 1.2);
    if (r.ch(hust)) {
      const k = r();
      q4(
        g,
        [x + s, y - h + Math.abs(s) * 0.35, z + Math.abs(s) * 0.5],
        [x + w + s, y - h * 0.93 + Math.abs(s) * 0.35, z + Math.abs(s) * 0.5],
        [x + w, y, z],
        [x, y, z],
        dk(c, 0.72),
        dk(c, 0.8),
        c,
        c
      );
      // košile má rukávy, prostěradlo pruh
      if (k < 0.35)
        for (const u of [0, 1])
          t3(
            g,
            [x + u * w, y, z + 0.01],
            [x + u * w + (u ? 0.2 : -0.2) + s * 0.5, y - h * 0.5, z + 0.01],
            [x + u * w + (u ? -0.1 : 0.1), y - 0.22, z + 0.01],
            dk(c, 0.85)
          );
      else if (k < 0.55) pl(x + 0.02, y - h * 0.35, x + w - 0.02, y - h * 0.2, z + 0.02, dk(c, 0.55));
    }
    x += w + r.f(0.06, 0.32);
  }
}
/** Zmrzlé ryby a kusy masa zavěšené na tyči. */
function ryby(x0: number, x1: number, y: number, z: number) {
  kb(x0, y, x1, y + 0.05, z - 0.03, z + 0.03, '#4a3c2c', { s: false });
  for (let x = x0 + 0.16; x < x1 - 0.1; x += r.f(0.24, 0.36)) {
    if (r.ch(0.12)) continue;
    if (r.ch(0.2)) {
      const h = r.f(0.4, 0.6);
      mn(
        [
          [x - 0.1, y - h],
          [x + 0.12, y - h * 0.9],
          [x + 0.13, y - h * 0.35],
          [x + 0.03, y],
          [x - 0.04, y],
          [x - 0.14, y - h * 0.4]
        ],
        z + 0.03,
        '#7a2e28'
      );
      pl(x - 0.05, y - h * 0.75, x + 0.03, y - h * 0.25, z + 0.036, '#c9a898');
      continue;
    }
    const h = r.f(0.5, 0.95),
      w = h * 0.15,
      c = od(r.pick(['#8fa0aa', '#7b8d96', '#a3aca8', '#8a8f7c']), 0.1);
    t3(g, [x - w * 1.1, y, z + 0.02], [x, y - h * 0.2, z + 0.02], [x + w * 1.1, y, z + 0.02], dk(c, 0.7));
    q4(
      g,
      [x, y - h, z + 0.04],
      [x + w, y - h * 0.55, z + 0.04],
      [x, y - h * 0.16, z + 0.03],
      [x - w, y - h * 0.55, z + 0.04],
      dk(c, 1.15),
      c,
      dk(c, 0.7),
      dk(c, 0.62),
      -0.35
    );
  }
}
/** Televizní talíř na držáku. */
function talir(x: number, y: number, z: number, R: number, c: Cl = '#a9a89f') {
  g.push()
    .t(x, y, z)
    .ry(vs * 0.35)
    .rx(-0.5);
  kruh(0, 0, R, 0, c, 10, R, dk(c, 0.62));
  kruh(0, 0, R * 0.22, 0.012, dk(c, 0.5), 6);
  cara(0, -R * 0.9, 0, 0, 0.05, 0.02, '#3d3b36');
  g.pop();
}
/** Věci na balkoně. */
function veci(x0: number, x1: number, d: number, o: BO, vyska = 1.02) {
  const w = x1 - x0,
    // tyčky u zábradlí, na kterých drží šňůra
    tyce = (a: number, b: number, y: number, z: number) => {
      for (const x of [a, b]) pl(x - 0.028, vyska - 0.12, x + 0.028, y + 0.07, z, '#3b362e');
    };
  for (let i = 0; i < 2; i++) {
    if (!r.ch(i ? 0.35 : 0.72)) continue;
    const k = r.pick(o.co);
    if (k === 'pradlo') (tyce(x0 + 0.1, x1 - 0.1, 2.1, d - 0.16), pradlo(x0 + 0.1, x1 - 0.1, 2.1, d - 0.14));
    else if (k === 'vitr') (tyce(x0 + 0.08, x1 - 0.08, 2.15, d - 0.02), pradlo(x0 + 0.06, x1 - 0.06, 2.15, d + 0.02, vs * 0.45, 0.95));
    else if (k === 'ryby') (tyce(x0 + 0.14, x1 - 0.14, 2.12, d - 0.12), ryby(x0 + 0.12, x1 - 0.12, 2.12, d - 0.1));
    else if (k === 'bedny') {
      const x = r.f(x0 + 0.1, x1 - 0.8),
        h = r.f(0.9, 1.5);
      kr(x, 0, x + r.f(0.5, 0.75), h, 0.25, 0.75, od('#6d5638', 0.2), '#7d6848');
      if (r.ch(0.5)) kr(x + 0.06, h, x + 0.5, h + 0.35, 0.3, 0.7, od('#59665a', 0.2));
    } else if (k === 'lyze')
      for (const s of [0, 0.14]) cara(x1 - 0.3 - s, 0.1, x1 - 0.16 - s, 2.2, 0.07, d - 0.12, r.pick(['#8a3a2a', '#3d5f78', '#a8842f']));
    else if (k === 'kytky') truhlik(x0 + w * 0.12, x1 - w * 0.12, vyska - 0.16, d + 0.02, '#6b4a30', r.pick(['#b8412f', '#c98aa0', '#d2b04a']));
    else if (k === 'talir') talir(r.f(x0 + 0.5, x1 - 0.5), vyska + 0.35, d + 0.12, r.f(0.36, 0.55));
    else if (k === 'koberec') {
      const x = r.f(x0 + 0.1, x1 - 1.3),
        c = r.pick(['#7c2a26', '#6e2438', '#2f4d6a', '#7a4a22']),
        q = x + r.f(0.9, 1.25);
      kb(x, 0.02, q, vyska + 0.05, d - 0.02, d + 0.05, c, { j: 0.02 });
      for (const [a, b] of [
        [0.06, 0.12],
        [vyska - 0.16, vyska - 0.1]
      ])
        pl(x, a, q, b, d + 0.056, '#c9ab6c');
      for (let i = 0; i < 3; i++) kos((x + q) / 2, 0.26 + i * 0.26, (q - x) * 0.6, 0.25, d + 0.058, i % 2 ? '#c9ab6c' : '#2c3a4a');
    } else if (k === 'drevo') {
      const a = x0 + 0.1,
        q = a + w * r.f(0.4, 0.7);
      kr(a, 0, q, 1.25, 0.3, 0.85, '#6d5034', '#80623f');
      for (let i = 0; i < 9; i++) kos(r.f(a + 0.1, q - 0.1), r.f(vyska - 0.05, 1.18), 0.16, 0.16, 0.86, '#a5835a', 0.2);
    } else if (k === 'papriky') {
      tyce(x0 + 0.08, x1 - 0.08, 2.2, d - 0.12);
      pl(x0 + 0.05, 2.18, x1 - 0.05, 2.215, d - 0.11, '#2a2824');
      for (let x = x0 + 0.2; x < x1 - 0.1; x += r.f(0.22, 0.4)) {
        const h = r.f(0.35, 0.75);
        mn(
          [
            [x - 0.02, 2.2 - h],
            [x + 0.07, 2.2 - h * 0.7],
            [x + 0.03, 2.2],
            [x - 0.03, 2.2],
            [x - 0.07, 2.2 - h * 0.6]
          ],
          d - 0.1,
          r.pick(['#a32a1c', '#8c3418', '#c0682a', '#6a3a1c'])
        );
      }
    } else if (k === 'pytle') pytle(x0 + 0.05, x1 - 0.05, vyska, 2, d - 0.3);
    else if (k === 'sud') kr(x0 + 0.2, 0, x0 + 0.75, 1.2, 0.3, 0.85, od('#4d6a78', 0.2), '#2b3438');
    else if (k === 'antena') {
      const x = r.f(x0 + 0.3, x1 - 0.3);
      cara(x, 0.9, x, 2.7, 0.06, d + 0.05, '#4a4740');
      for (let i = 0; i < 4; i++) cara(x - 0.45 + i * 0.07, 2.55 - i * 0.2, x + 0.45 - i * 0.07, 2.55 - i * 0.2, 0.045, d + 0.06, '#5a564c');
    }
  }
}
/** Utržený balkon: jen kus desky a pruty. */
function utrzeny(x0: number, x1: number, d: number) {
  const m = lp(x0, x1, r.f(0.35, 0.7));
  kb(x0, -0.15, m, 0, 0, d * 0.8, '#6d695f', { t: '#7f7f7a' });
  mn(
    [
      [m, -0.15],
      [m + 0.4, -0.05],
      [m, 0]
    ],
    d * 0.5,
    '#5f5b53'
  );
  for (let i = 0; i < 4; i++) {
    const x = lp(m, x1, i / 4);
    trub(
      [
        [x, -0.08, 0],
        [x + r.f(-0.1, 0.1), -0.12, d * r.f(0.4, 0.8)],
        [x + r.f(-0.2, 0.2), -r.f(0.4, 0.9), d * r.f(0.7, 1)]
      ],
      0.03,
      '#5a3426',
      3
    );
  }
}
/** Zábradlí z tyček. */
function tycky(x0: number, x1: number, y0: number, y1: number, d: number, c: Cl, krok = 0.24, w = 0.05) {
  krok *= usp(1, 1.6);
  const n = Math.max(2, Math.round((x1 - x0) / krok));
  for (let i = 1; i < n; i++) if (r.ch(0.96)) pl(lp(x0, x1, i / n) - w / 2, y0, lp(x0, x1, i / n) + w / 2, y1, d, c, 0.8, 1);
  kb(x0, y1, x1, y1 + 0.07, d - 0.05, d + 0.03, c);
  pl(x0, y0, x1, y0 + 0.05, d + 0.005, c);
  for (const x of [x0 + 0.03, x1 - 0.03]) pl(x - 0.035, 0, x + 0.035, y1, d + 0.008, c);
  // bok
  const m = Math.max(2, Math.round(d / krok));
  for (const x of [x0, x1]) {
    bok(x, y1, y1 + 0.07, 0, d, c);
    for (let i = 1; i < m; i++) bok(x, y0, y1, (d * i) / m - w / 2, (d * i) / m + w / 2, c);
  }
}
/** Plné zábradlí z dílů: přední strana po kusech a oba boky (bližší zvenku, vzdálenější zevnitř). */
function plne(x0: number, x1: number, y0: number, y1: number, d: number, c: Cl, n = 3, madlo: Cl = '#8d8a80') {
  const W = (x1 - x0) / n;
  for (let i = 0; i < n; i++) if (r.ch(0.96)) pl(x0 + i * W + 0.02, y0, x0 + (i + 1) * W - 0.02, y1, d, c, 0.78, 1.04, 0.07);
  for (const x of [x0, x1]) bok(x, y0, y1, 0, d, c);
  kb(x0 - 0.03, y1, x1 + 0.03, y1 + 0.06, d - 0.06, d + 0.04, madlo);
  if (zima) previs(x0, x1, y1 + 0.06, d - 0.02, 0.09);
}
const BALK = {
  /** Betonová deska a barevné výplně. */
  panel: ((x0, x1, o) => {
    const d = o.d ?? 1.1;
    if (r.ch(0.05) || (o.st === 'burnt' && r.ch(0.4))) return utrzeny(x0, x1, d);
    deska(x0, x1, d, '#77736a');
    plne(x0, x1, 0.1, 1.0, d, o.c, o.hrub ? 2 : 3);
    veci(x0 + 0.05, x1 - 0.05, d, o);
  }) as Balkon,
  /** Výplň s pruhem v druhé barvě. */
  pruh: ((x0, x1, o) => {
    const d = o.d ?? 1.1;
    if (r.ch(0.05)) return utrzeny(x0, x1, d);
    deska(x0, x1, d, '#77736a');
    plne(x0, x1, 0.1, 1.0, d, o.c, 1);
    pl(x0 + 0.02, 0.4, x1 - 0.02, 0.7, d + 0.012, o.c2 ?? o.c, 0.95);
    veci(x0 + 0.05, x1 - 0.05, d, o);
  }) as Balkon,
  /** Zasklený po celé šířce, každý z jiných prken, a svítí do ulice celý. */
  sklo: ((x0, x1, o) => {
    const d = o.d ?? 1.12,
      y0 = 1.02,
      y1 = 2.5,
      zle = o.st === 'broken' || o.st === 'burnt';
    deska(x0, x1, d, '#77736a');
    const k = r.int(0, 2),
      c = r.ch(0.7) ? o.c : od(r.pick(['#8c7a56', '#5f7682', '#8a8c80', '#7c4c3a']), 0.1),
      ram = r.ch(0.75) ? (o.ram ?? '#b9b4a4') : od(r.pick(['#5d7f8c', '#7d5a38', '#58765a']), 0.1);
    if (k === 0) plne(x0, x1, 0.02, y0, d, c, 1);
    else {
      zdivoNa(d, () => zdivo(k === 1 ? 'desky' : 'prkna', x0, x1, 0.02, y0, [], c, o.hrub ? 2.4 : 1.6));
      for (const x of [x0, x1]) bok(x, 0.02, y0, 0, d, c);
      kb(x0 - 0.03, y0 - 0.06, x1 + 0.03, y0, d - 0.06, d + 0.05, ram);
    }
    // bok zasklení a stříška
    bok(vs > 0 ? x1 : x0, y0, y1, 0, d, ram, 0.7, 0.8);
    bok((vs > 0 ? x1 : x0) + vs * 0.012, y0 + 0.08, y1 - 0.08, 0.1, d * 0.5 - 0.03, SKLO, 0.7, 1.5, -0.95);
    bok((vs > 0 ? x1 : x0) + vs * 0.012, y0 + 0.08, y1 - 0.08, d * 0.5 + 0.03, d - 0.1, SKLO, 0.7, 1.5, -0.95);
    kb(x0 - 0.06, y1, x1 + 0.06, y1 + 0.1, 0, d + 0.09, od('#7d7b72', 0.1), { s: vs > 0 });
    if (zima) {
      previs(x0 - 0.05, x1 + 0.05, y1 + 0.1, d + 0.06, 0.1);
      ledy(x0, x1, y1 + 0.02, d + 0.1, 0.9);
    }
    const n = Math.max(2, Math.round((x1 - x0) / 0.85)),
      W = (x1 - x0) / n;
    if (zle || o.st === 'boards') {
      pl(x0, y0, x1, y1, d - 0.3, '#0a0c0e', 1, 1, 0);
      for (let i = 0; i < n; i++) {
        const a = x0 + i * W;
        if (o.st === 'boards' || r.ch(0.35)) {
          const c = r.pick(PRKNA);
          for (let y = y0; y < y1 - 0.2; y += 0.3) pl(a - 0.03, y, a + W + 0.03, y + 0.26, d + 0.01, c, 0.85, 1, 0.12);
        }
      }
    } else {
      pl(x0, y0, x1, y1, d - 0.16, SKLO, 0.7, 1.7, 0.08, -0.95);
      // pár tabulí nahradili plechem, dekou nebo igelitem
      if (r.ch(0.4)) {
        const a = x0 + r.int(0, n - 1) * W;
        pl(a, y0, a + W, y1, d - 0.02, r.pick(['#7f7c70', '#6d5b43', '#9aa3a4', '#6b4a3c']), 0.8, 1);
      }
    }
    for (let i = 0; i <= n; i++) pl(x0 + i * W - 0.045, y0, x0 + i * W + 0.045, y1, d + 0.016, ram, 0.9, 1);
    pl(x0, y1 - 0.4, x1, y1 - 0.33, d + 0.012, ram);
    for (const [a, b] of [
      [y0, y0 + 0.07],
      [y1 - 0.07, y1]
    ])
      pl(x0, a, x1, b, d + 0.014, ram);
    if (r.ch(0.3) && o.co.includes('lyze')) for (const s of [0, 0.14]) cara(x0 + 0.25 + s, 0.05, x0 + 0.45 + s, 1.9, 0.07, d + 0.04, '#8a4a2a');
    return [x0 + 0.05, y0 + 0.05, x1 - 0.05, y1 - 0.05, d] as [number, number, number, number, number];
  }) as Balkon,
  /** Kované zábradlí. */
  mriz: ((x0, x1, o) => {
    const d = o.d ?? 1;
    if (r.ch(0.04)) return utrzeny(x0, x1, d);
    deska(x0, x1, d, o.c2 ?? '#8a8578');
    for (const s of [x0 + 0.25, x1 - 0.25])
      mn(
        [
          [s - 0.09, -0.15],
          [s - 0.09, -0.5],
          [s + 0.09, -0.5],
          [s + 0.09, -0.15]
        ],
        0.16,
        dk(o.c2 ?? '#8a8578', 0.8)
      );
    veci(x0 + 0.05, x1 - 0.05, d - 0.05, o);
    tycky(x0, x1, 0.12, 0.98, d, o.c, o.hrub ? 0.36 : 0.22);
    for (let i = 0, n = Math.round((x1 - x0) / 0.8); i < n; i++) kos(lp(x0, x1, (i + 0.5) / n), 0.55, 0.3, 0.36, d + 0.012, o.c);
  }) as Balkon,
  /** Kamenné kuželky. */
  kuzelky: ((x0, x1, o) => {
    const d = o.d ?? 1.05,
      c = o.c;
    deska(x0 - 0.08, x1 + 0.08, d + 0.08, c, { h: 0.2, t: dk(c, 0.95) });
    // konzoly pod deskou
    for (const x of [x0 + 0.2, x1 - 0.2]) {
      kb(x - 0.12, -0.46, x + 0.12, -0.2, 0, d * 0.75, c, { k: 0.7 });
      kb(x - 0.12, -0.72, x + 0.12, -0.46, 0, d * 0.4, c, { k: 0.7 });
    }
    veci(x0 + 0.05, x1 - 0.05, d - 0.05, o);
    kb(x0, 0, x1, 0.12, d - 0.12, d + 0.02, c);
    const n = Math.max(3, Math.round((x1 - x0) / (o.hrub ? 0.42 : 0.3)));
    pl(x0, 0.1, x1, 0.85, d - 0.13, dk(c, 0.34));
    for (let i = 0; i < n; i++) {
      const x = lp(x0, x1, (i + 0.5) / n);
      mn(
        [
          [x - 0.05, 0.12],
          [x + 0.05, 0.12],
          [x + 0.095, 0.36],
          [x + 0.045, 0.82],
          [x - 0.045, 0.82],
          [x - 0.095, 0.36]
        ],
        d - 0.02,
        c
      );
    }
    for (const x of [x0, x1]) bok(x, 0.1, 0.85, 0, d - 0.05, c, 0.62, 0.8);
    kb(x0 - 0.06, 0.82, x1 + 0.06, 0.98, d - 0.16, d + 0.06, c);
    for (const x of [x0 + 0.1, x1 - 0.1]) kb(x - 0.12, 0, x + 0.12, 1.04, d - 0.16, d + 0.05, c);
    if (zima) previs(x0, x1, 0.99, d, 0.1);
  }) as Balkon,
  /** Lodžie s obloukem: vystouplý arkýř, za obloukem okno. */
  oblouk: ((x0, x1, o) => {
    const d = o.d ?? 1.15,
      c = o.c,
      li = o.c2 ?? '#c9c1ae',
      p = 0.24,
      w = x1 - x0 - 2 * p,
      m = (x0 + x1) / 2,
      h = 2.5,
      P = oblouk(w, h, -0.32, 6);
    deska(x0, x1, d, dk(c, 0.9), { h: 0.16, t: '#8a7a66', led: 0.8 });
    veci(x0 + p, x1 - p, d - 0.2, o);
    zdivoNa(d, () => {
      pl(x0, 0, x0 + p, FH, 0, c, 0.92, 1);
      pl(x1 - p, 0, x1, FH, 0, c, 0.92, 1);
      cipy(m, 0, FH, P, 0, c);
      lemO(m, 0, P, 0.16, 0.02, li);
      for (const s of [x0 + p - 0.02, x1 - p + 0.02]) kb(s - 0.13, P[0][1] - 0.12, s + 0.13, P[0][1] + 0.03, 0, 0.07, li);
    });
    // zábradlí mezi pilíři
    if (o.ram !== undefined) tycky(x0 + p, x1 - p, 0.1, 0.95, d - 0.06, o.ram, 0.26);
    else {
      pl(x0 + p, 0, x1 - p, 0.92, d - 0.03, dk(c, 1.03), 0.85, 1);
      kb(x0 + p - 0.04, 0.92, x1 - p + 0.04, 1.0, d - 0.16, d + 0.05, li);
    }
    // bok s menším obloukem
    const X = vs > 0 ? x1 : x0;
    bok(X, 0, 0.92, 0, d, c, 0.62, 0.74);
    bok(X, 2.2, FH, 0, d, c, 0.74, 0.78);
    bok(X, 0.92, 2.2, 0, 0.2, c, 0.7, 0.74);
    bok(X, 0.92, 2.2, d - 0.24, d, c, 0.7, 0.74);
    bok(vs > 0 ? x0 + p : x1 - p, 0, 2.3, 0, d, c, 0.5, 0.58);
  }) as Balkon,
  /** Betonová mříž přes celý balkon. */
  pandzara: ((x0, x1, o) => {
    const d = o.d ?? 1.05,
      c = o.c,
      c2 = o.c2 ?? '#2f7f86';
    deska(x0, x1, d, dk(c, 0.85), { h: 0.16, t: '#9a8d74', led: 0 });
    if (r.ch(0.5)) veci(x0 + 0.1, x1 - 0.1, d - 0.15, o);
    // parapet s pásem kachlů
    const malo = jemne < -0.45;
    pl(x0, 0, x1, 0.85, d, c, 0.85, 1);
    const n = Math.round((x1 - x0) / usp(0.5, 0.8));
    for (let i = 0; i < n; i++) {
      const x = lp(x0, x1, (i + 0.5) / n);
      pl(x - 0.21, 0.2, x + 0.21, 0.62, d + 0.012, i % 2 ? c2 : dk(c2, 0.72), 1, 1, 0.08);
      if (!malo) kos(x, 0.41, 0.3, 0.3, d + 0.02, i % 2 ? '#d8cfb4' : c2);
    }
    // mříž
    const y0 = 0.85,
      y1 = 2.62,
      nx = Math.max(2, Math.round((x1 - x0) / (o.hrub ? usp(0.8, 1.05) : 0.62))),
      ny = malo ? 1 : o.hrub ? 2 : 3,
      W = (x1 - x0) / nx,
      H = (y1 - y0) / ny,
      k = r.ch(0.88) ? 0 : 1;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        if (k && r.ch(0.4)) continue;
        const a = x0 + i * W,
          b = y0 + j * H,
          mxx = a + W / 2,
          my = b + H / 2;
        // čtyři šikminy tvoří kosočtverec, stačí dvě plochy na buňku navíc
        cara(a, my, mxx, b, 0.085, d - 0.03, c, 0.92);
        cara(mxx, b, a + W, my, 0.085, d - 0.03, c, 0.92);
        cara(a + W, my, mxx, b + H, 0.085, d - 0.03, c, 0.92);
        cara(mxx, b + H, a, my, 0.085, d - 0.03, c, 0.92);
      }
    for (let i = 0; i <= nx; i++) pl(x0 + i * W - 0.04, y0, x0 + i * W + 0.04, y1, d - 0.015, c, 0.95);
    kb(x0 - 0.05, y1, x1 + 0.05, FH - 0.06, d - 0.2, d + 0.05, c);
    kb(x0 - 0.04, y0 - 0.02, x1 + 0.04, y0 + 0.07, d - 0.1, d + 0.05, c);
    const X = vs > 0 ? x1 : x0;
    bok(X, 0, 0.9, 0, d, c, 0.62, 0.74);
    for (let j = 0; j < 4; j++) bok(X, y0 + j * 0.45, y0 + j * 0.45 + 0.1, 0, d, c, 0.72, 0.74);
    bok(X, y0, FH - 0.06, d - 0.12, d + 0.02, c, 0.7, 0.75);
  }) as Balkon,
  /** Betonové lamely proti slunci. */
  slunolam: ((x0, x1, o) => {
    const d = o.d ?? 1.1,
      c = o.c,
      c2 = o.c2 ?? '#2f8f8c';
    deska(x0, x1, d, c, { t: '#a59c86', led: 0 });
    veci(x0 + 0.1, x1 - 0.1, d - 0.25, o);
    pl(x0, 0.06, x1, 0.9, d - 0.1, c2, 0.8, 1);
    const n = Math.max(3, Math.round((x1 - x0) / (o.hrub ? 0.9 : 0.62)));
    for (let i = 0; i <= n; i++) {
      const x = lp(x0 + 0.05, x1 - 0.05, i / n);
      kb(x - 0.05, 0, x + 0.05, FH - 0.15, d - 0.32, d + 0.1, c, { v: true, s: false });
    }
  }) as Balkon,
  /** Rezavý plech na ocelových konzolách. */
  zelezo: ((x0, x1, o) => {
    const d = o.d ?? 1.05,
      c = o.c;
    if (r.ch(0.08)) return utrzeny(x0, x1, d);
    deska(x0, x1, d, '#4b4640', { h: 0.1, t: '#6d665c' });
    for (const x of [x0 + 0.2, x1 - 0.2]) {
      bok(x, -0.12, -0.02, 0, d, '#3c332c');
      cara(x, -0.75, x, -0.1, 0.09, 0.05, '#3c332c');
    }
    const n = Math.round((x1 - x0) / (o.hrub ? 0.5 : 0.3)),
      W = (x1 - x0) / n;
    for (let i = 0; i < n; i++) pl(x0 + i * W, 0.06, x0 + (i + 1) * W, 1.0, d + (i % 2 ? 0 : 0.03), c, i % 2 ? 0.62 : 0.85, i % 2 ? 0.8 : 1.06, 0.16);
    for (const x of [x0, x1]) bok(x, 0.06, 1, 0, d, c);
    kb(x0 - 0.03, 1.0, x1 + 0.03, 1.07, d - 0.06, d + 0.05, '#4a3a30');
    if (zima) previs(x0, x1, 1.07, d, 0.08);
    veci(x0 + 0.05, x1 - 0.05, d, o);
  }) as Balkon,
  /** Zábradlí zarostlé révou. */
  reva: ((x0, x1, o) => {
    const d = o.d ?? 1;
    deska(x0, x1, d, o.c2 ?? '#a89a84', { t: '#9a7f66', led: 0.6 });
    veci(x0 + 0.05, x1 - 0.05, d - 0.08, o);
    tycky(x0, x1, 0.12, 0.95, d, o.c, 0.3);
    listi(r.f(x0, lp(x0, x1, 0.4)), r.f(lp(x0, x1, 0.65), x1), -0.75, 1.25, d + 0.03, 1);
  }) as Balkon
};
/** Přenese kreslení na rovinu z = d (materiál na líci balkonu). */
const zdivoNa = (d: number, f: () => void) => na(0, 0, d, f);
/** Popínavé listí: shluky na ploše x0..x1, y0..y1; v zimě holé pruty a pár suchých listů. */
function listi(x0: number, x1: number, y0: number, y1: number, z: number, hust = 1) {
  const S = (x1 - x0) * (y1 - y0),
    n = Math.round(S * (zima ? 3 : 7) * hust * lp(0.6, 1, jemne));
  for (let i = 0; i < Math.max(2, Math.round((x1 - x0) * 1.2)); i++) {
    const x = r.f(x0, x1);
    cara(x, y0 + r.f(0, 0.3), x + r.f(-0.4, 0.4), y1, 0.05, z - 0.01, zima ? '#5a4632' : '#4a3d28');
  }
  for (let i = 0; i < n; i++) {
    // hustší nahoře, dolů visí cípy
    const x = r.f(x0, x1),
      t = 1 - r() ** 1.5,
      y = lp(y1, y0 + (nz(x * 1.7, 3) * (y1 - y0)) / 2, 1 - t),
      s = r.f(0.14, 0.26),
      c = zima ? r.pick(['#6b4a2c', '#7d5a34', '#5a3c26']) : r.pick(['#4c6430', '#5d7a38', '#3d5328', '#6f8a42', '#7a6a2c']),
      a = r.f(0, 6);
    t3(
      g,
      [x + Math.cos(a) * s, y + Math.sin(a) * s, z + r.f(0, 0.06)],
      [x + Math.cos(a + 2.1) * s, y + Math.sin(a + 2.1) * s, z + r.f(0.02, 0.1)],
      [x + Math.cos(a + 4.2) * s, y + Math.sin(a + 4.2) * s, z + r.f(0, 0.06)],
      c,
      dk(c, 0.75),
      dk(c, 1.15),
      0,
      0.1
    );
  }
  if (!zima)
    for (let i = 0; i < S * 0.8 * hust; i++) {
      const x = r.f(x0 + 0.1, x1 - 0.1),
        y = r.f(lp(y0, y1, 0.25), y1 - 0.2);
      t3(g, [x - 0.07, y, z + 0.09], [x, y - 0.26, z + 0.1], [x + 0.07, y, z + 0.09], '#4a2a4a', '#2f1a34', '#5d3a58');
    }
}
/** Vyřezávaná dřevěná pavlač přes celou šířku: sloupky, oblouky, zábradlí se vzorem. */
function pavlac(
  x0: number,
  x1: number,
  d: number,
  o: { c: Cl; c2: Cl; pole?: number; h?: number; vzor?: number; co?: string[]; podper?: boolean; strech?: Cl }
) {
  const { c, c2 } = o,
    h = o.h ?? 2.5,
    n = Math.max(1, Math.round((x1 - x0) / Math.max(jemne < -0.1 ? 2 : 0, o.pole ?? 2))),
    W = (x1 - x0) / n;
  deska(x0, x1, d, dk(c, 0.8), { h: 0.14, t: dk(c, 0.9) });
  if (o.podper !== false)
    for (let i = 0; i <= n; i++) {
      const x = Math.min(x1 - 0.06, Math.max(x0 + 0.06, x0 + i * W));
      // šikmá konzola
      q4(g, [x - 0.06, -0.75, 0.02], [x + 0.06, -0.75, 0.02], [x + 0.06, -0.12, d * 0.8], [x - 0.06, -0.12, d * 0.8], dk(c, 0.6), dk(c, 0.6), c, c);
    }
  if (o.co)
    for (let i = 0; i < n; i++)
      if (r.ch(jemne < 0 ? 0.22 : 0.4)) veci(x0 + i * W + 0.12, x0 + (i + 1) * W - 0.12, d - 0.1, { c, st: '', co: o.co }, 0.95);
  const v = o.vzor ?? 0;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * W + 0.06,
      b = x0 + (i + 1) * W - 0.06,
      m = (a + b) / 2,
      w = b - a;
    if (r.ch(0.04)) continue;
    // zábradlí
    pl(a, 0.08, b, 0.16, d, c);
    kb(a, 0.88, b, 0.97, d - 0.06, d + 0.05, c);
    if (v === 0) {
      const k = Math.max(3, Math.round(w / usp(0.3, 0.6)));
      for (let q = 0; q < k; q++) {
        const x = lp(a, b, (q + 0.5) / k);
        if (jemne < -0.1) pl(x - 0.06, 0.16, x + 0.06, 0.88, d + 0.005, q % 2 ? c : c2, 0.85, 1);
        else
          mn(
            [
              [x - 0.04, 0.16],
              [x + 0.04, 0.16],
              [x + 0.085, 0.42],
              [x + 0.03, 0.62],
              [x + 0.07, 0.88],
              [x - 0.07, 0.88],
              [x - 0.03, 0.62],
              [x - 0.085, 0.42]
            ].filter((_, z) => z !== 3 && z !== 6) as V2[],
            d + 0.005,
            q % 2 ? c : c2
          );
      }
    } else if (v === 1) {
      const k = Math.max(1, Math.round(w / usp(0.85, 1.3)));
      for (let q = 0; q < k; q++) {
        const p = lp(a, b, q / k),
          s = lp(a, b, (q + 1) / k);
        cara(p, 0.16, s, 0.88, 0.07, d + 0.004, c);
        cara(p, 0.88, s, 0.16, 0.07, d + 0.008, c);
        kos((p + s) / 2, 0.52, 0.26, 0.3, d + 0.012, c2);
      }
    } else {
      pl(a, 0.16, b, 0.88, d, c2, 0.8, 0.95);
      const k = Math.max(2, Math.round(w / usp(0.55, 0.9)));
      for (let q = 0; q < k; q++) {
        const x = lp(a, b, (q + 0.5) / k);
        kruh(x, 0.52, 0.2, d + 0.008, c, Math.round(usp(8, 6)));
        if (jemne > -0.1) kruh(x, 0.52, 0.09, d + 0.014, c2, Math.round(usp(6, 4)));
      }
    }
    // vyřezávaný oblouk mezi sloupky
    const y1 = h,
      z = d - 0.03;
    for (const s of [-1, 1]) {
      const e = m + (s * w) / 2,
        P: V2[] =
          jemne < -0.1
            ? [
                [0, -0.85],
                [w * 0.36, -0.2],
                [w / 2, 0],
                [0, 0]
              ]
            : jemne < 0.68
              ? [
                  [0, -0.85],
                  [0.3, -0.4],
                  [w / 2, -0.14],
                  [w / 2, 0],
                  [0, 0]
                ]
              : v === 1
                ? [
                    [0, -0.95],
                    [0.12, -0.6],
                    [0.36, -0.36],
                    [w / 2, -0.12],
                    [w / 2, 0],
                    [0, 0]
                  ]
                : [
                    [0, -0.8],
                    [0.1, -0.52],
                    [0.3, -0.46],
                    [0.42, -0.24],
                    [w / 2, -0.16],
                    [w / 2, 0],
                    [0, 0]
                  ];
      // vějíř z rohu, tvar není vypuklý
      for (let q = 0; q < P.length - 2; q++) {
        const A = P[q],
          B2 = P[q + 1],
          t = (p: V2): V3 => [e - s * p[0], y1 + p[1], z];
        s < 0 ? t3(g, [e, y1, z], t(A), t(B2), c) : t3(g, [e, y1, z], t(B2), t(A), c);
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = Math.min(x1 - 0.07, Math.max(x0 + 0.07, x0 + i * W));
    kb(x - 0.07, 0, x + 0.07, h, d - 0.1, d + 0.03, c, { v: true, s: false, k: 0.8 });
    kb(x - 0.11, h - 0.16, x + 0.11, h, d - 0.12, d + 0.06, c2, { v: true, s: false });
  }
  kb(x0, h, x1, h + 0.17, d - 0.14, d + 0.05, c, { s: vs > 0 });
  // bok
  for (const x of [x0, x1]) {
    bok(x, 0.86, 0.97, 0, d, c);
    for (let z = 0.25; z < d - 0.1; z += 0.3) bok(x, 0.1, 0.86, z, z + 0.08, c);
  }
  bok(vs > 0 ? x1 : x0, h, h + 0.17, 0, d, c);
}

// ═════════════ vchody ═════════════
// Vždycky otvor 2 × 2.3 m se středem v cx; co stojí na zemi, nechává před dveřmi volno, stříška smí 2 m ven.
interface VO {
  /** barva stavby */ c: Cl;
  /** ozdoba */ c2: Cl;
  /** dveře */ dv: Cl;
  no: number;
  s: number;
}
type Vchod = (cx: number, o: VO) => void;
/** Dvoukřídlé dveře v zapuštění. */
function dvere(
  cx: number,
  c: Cl,
  typ: 'sklo' | 'prkna' | 'kazety' | 'polstr' | 'rezba' = 'sklo',
  o: { c2?: Cl; ost?: Cl; w?: number; h?: number } = {}
) {
  const hl = 0.3,
    w = o.w ?? 1.05,
    h = o.h ?? 2.3,
    os = o.ost ?? '#5a554b',
    c2 = o.c2 ?? dk(c, 1.4);
  pl(cx - w, 0, cx + w, h, -hl - 0.02, '#0a0b0c', 1, 1, 0);
  if (vs > 0) {
    bok(cx - w, 0, h, -hl, 0, os, 0.7, 0.55);
    q4(g, [cx - w, h, -hl], [cx + w, h, -hl], [cx + w, h, 0], [cx - w, h, 0], '#1b1a17');
  } else bok(cx + w, 0, h, -hl, 0, os, 0.7, 0.55);
  q4(g, [cx - w, 0.01, 0], [cx + w, 0.01, 0], [cx + w, 0.01, -hl], [cx - w, 0.01, -hl], '#6b675d');
  const L = w - 0.05;
  for (const s of [-1, 1]) {
    const otevr = r.ch(0.25) ? r.f(0.4, 1.1) : 0;
    g.push()
      .t(cx + s * (w - 0.03), 0, -hl + 0.04)
      .ry(s * otevr);
    const a = s < 0 ? 0 : -L,
      b = s < 0 ? L : 0,
      m = (a + b) / 2;
    if (typ === 'prkna') {
      for (let i = 0; i < 4; i++) pl(a + (L * i) / 4, 0.02, a + (L * (i + 1)) / 4 - 0.015, h - 0.04, i % 2 ? 0 : 0.015, c, 0.68, 1, 0.12);
      for (const y of [0.35, 1.75]) pl(a, y, b, y + 0.14, 0.024, c2, 0.8);
      cara(a + 0.08, 0.45, b - 0.08, 1.78, 0.12, 0.022, c2, 0.85);
    } else {
      pl(a, 0.02, b, h - 0.04, 0, c, 0.68, 1.02);
      if (typ === 'sklo') {
        pl(a + 0.16, 1.1, b - 0.16, h - 0.24, 0.012, SKLO, 0.7, 1.6, 0.1, -0.95);
        pl(a + 0.14, 0.2, b - 0.14, 0.95, 0.012, c, 0.5, 0.72);
        if (r.ch(0.3)) cara(a + 0.18, 1.2, b - 0.18, h - 0.35, 0.05, 0.02, '#a39c88');
      } else if (typ === 'kazety' || typ === 'rezba') {
        for (const [p, q] of [
          [0.16, 0.7],
          [0.82, 1.4],
          [1.52, h - 0.2]
        ]) {
          pl(a + 0.13, p, b - 0.13, q, 0.012, c, 0.5, 0.7);
          if (typ === 'rezba') (kos(m, (p + q) / 2, L * 0.55, (q - p) * 0.82, 0.02, c2), kruh(m, (p + q) / 2, 0.09, 0.03, c, 6));
          else pl(a + 0.22, p + 0.09, b - 0.22, q - 0.09, 0.02, c2, 0.8);
        }
      } else {
        // prošívaná koženka
        for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) kos(lp(a, b, (i + 0.5) / 3), 0.28 + j * 0.42, L / 3.3, 0.36, 0.014, c2, 0.1);
      }
    }
    pl(s < 0 ? b - 0.13 : a + 0.05, 1.0, s < 0 ? b - 0.05 : a + 0.13, 1.22, 0.03, '#a89a72', 0.8, 1.1, 0, -0.3);
    g.pop();
  }
}
/** Číslo domu na plechové tabulce. */
function cislo(x: number, y: number, z: number, no: number, c: Cl = '#24486e', px = 0.065) {
  const w = String(no).length * px * 2 + px * 1.6;
  pl(x - w, y - px * 1.2, x + w, y + px * 6.2, z, c, 0.9, 1);
  g.push().t(x, y, z + 0.008);
  digits(g, no, px, '#d8d2bc');
  g.pop();
}
/** Nástěnka se vzkazy a křídou psaný vzkaz. */
function vzkazy(x: number, s: number) {
  for (let i = 0; i < 3; i++)
    pl(x - 0.15 + (i % 2) * 0.05, 1.05 + i * 0.3, x + 0.15 + (i % 2) * 0.05, 1.3 + i * 0.3, 0.02, i === 1 ? '#a8a294' : '#b5af9d', 0.9, 1);
  const T = ['ЖИВЫ', 'ВОДЫ НЕТ', 'ХЛЕБ ТУТ', 'НЕ ВХОДИ', 'МЫ ТУТ', 'ТЕПЛО'];
  if (r.ch(0.4)) na(x + (s ? 0.1 : -0.1), 0.62, 0.02, () => napis(g, r.pick(T), 0.24, '#c9c4b2', { t: 0.045, gap: 1.4 }));
}
/** Schody od země k prahu ve výšce h; lícem dolů po metru a půl. */
function schody(cx: number, w: number, h: number, hl: number, c: Cl, zab: Cl | null = '#6d675c') {
  const n = Math.max(2, Math.round(h / 0.2)),
    H = h / n,
    D = hl / n;
  for (let i = 0; i < n; i++) {
    const z1 = (n - i) * D + 0.25,
      y = -h + i * H;
    kb(cx - w, y, cx + w, y + H, 0, z1, c, { s: false, k: 0.62, t: dk(c, 1.12) });
  }
  if (zab === null) return;
  for (const s of [-1, 1]) {
    const x = cx + s * (w + 0.02);
    for (const [z, y] of [
      [0.1, 0],
      [hl * 0.5, -h * 0.45],
      [hl + 0.15, -h + 0.1]
    ])
      kb(x - 0.04, y - 0.1, x + 0.04, y + 0.92, z - 0.04, z + 0.04, zab, { s: false });
    trub(
      [
        [x, 0.92, 0.05],
        [x, 0.92 - h + 0.1, hl + 0.15]
      ],
      0.05,
      zab,
      4
    );
    trub(
      [
        [x, 0.5, 0.05],
        [x, 0.5 - h + 0.1, hl + 0.15]
      ],
      0.035,
      zab,
      3
    );
  }
}
/** Sedlová stříška nad vchodem: hřeben kolmo na stěnu, y = výška okapu, h = výška štítu. */
function stitek3(cx: number, w: number, y: number, h: number, d: number, c: Cl, kr2: Cl, stit: Cl | null, tl = 0.12) {
  // dvě šikmé plochy
  for (const s of [-1, 1]) {
    const A: V3 = [cx + s * w, y, d],
      B2: V3 = [cx + s * w, y, 0],
      T1: V3 = [cx, y + h, 0],
      T2: V3 = [cx, y + h, d],
      n = 3;
    for (let i = 0; i < n; i++) {
      const L = (a: V3, b: V3, t: number): V3 => [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)],
        p = [L(A, T2, i / n), L(B2, T1, i / n), L(B2, T1, (i + 1) / n), L(A, T2, (i + 1) / n)],
        k = od(c, 0.1);
      s > 0 ? q4(g, p[0], p[1], p[2], p[3], k, k, dk(k, 0.75), dk(k, 0.75)) : q4(g, p[1], p[0], p[3], p[2], k, k, dk(k, 0.75), dk(k, 0.75));
    }
    // čelní prkno
    const N: V2 = [cx + s * w, y - tl],
      M: V2 = [cx, y + h - tl];
    s < 0
      ? q4(g, [N[0], N[1], d + 0.01], [M[0], M[1], d + 0.01], [M[0], M[1] + tl * 1.5, d + 0.01], [N[0], N[1] + tl * 1.5, d + 0.01], kr2)
      : q4(g, [M[0], M[1], d + 0.01], [N[0], N[1], d + 0.01], [N[0], N[1] + tl * 1.5, d + 0.01], [M[0], M[1] + tl * 1.5, d + 0.01], kr2);
  }
  if (stit !== null)
    t3(g, [cx - w + 0.1, y, d - 0.06], [cx + w - 0.1, y, d - 0.06], [cx, y + h - 0.05, d - 0.06], dk(stit, 0.85), dk(stit, 0.85), stit);
  if (vs > 0) q4(g, [cx - w, y, 0], [cx + w, y, 0], [cx + w, y, d], [cx - w, y, d], '#2a2621');
  if (zima)
    for (const s of [-1, 1]) {
      // sníh přečuhující přes štít
      const a: V3 = [cx + s * w, y + 0.03, d + 0.06],
        b: V3 = [cx, y + h + 0.05, d + 0.06];
      trub(s < 0 ? [a, b] : [b, a], 0.075, '#b9c5ce', 4);
    }
}
/** Lampa nad vchodem: podle ní se dveře najdou i v noci. */
function svitidlo(x: number, y: number, z: number) {
  if (!zive) return;
  kb(x - 0.13, y - 0.12, x + 0.13, y + 0.07, z, z + 0.16, '#e6b05a', { e: 0.75, s: false });
  kb(x - 0.18, y + 0.07, x + 0.18, y + 0.12, z, z + 0.2, '#2a2723', { s: false });
}
/** Šňůra barevných žárovek přes body. */
function zarovky(P: V3[]) {
  if (!zive) return;
  trub(P, 0.02, '#2a2622', 3);
  const K = ['#e8b050', '#c8482c', '#e8b050', '#4f9a6c', '#e8b050', '#3f7fc0'];
  P.slice(1, -1).forEach(([x, y, z], i) => {
    const c = K[i % 6],
      R = 0.1,
      Y = y - 0.12;
    q4(g, [x, Y - R * 1.3, z], [x + R, Y, z], [x, Y + R, z], [x - R, Y, z], c, c, c, c, 0.8);
    vs > 0
      ? q4(g, [x, Y - R * 1.3, z], [x, Y, z - R], [x, Y + R, z], [x, Y, z + R], c, c, c, c, 0.8)
      : q4(g, [x, Y - R * 1.3, z], [x, Y, z + R], [x, Y + R, z], [x, Y, z - R], c, c, c, c, 0.8);
  });
}
/** Body prověšené šňůry od x0 do x1. */
const sprohyb = (x0: number, x1: number, y: number, z: number, n: number, q = 0.3): V3[] =>
  Array.from({ length: n + 1 }, (_, i): V3 => [lp(x0, x1, i / n), y - Math.sin((i / n) * PI) * q, z]);
const VCHOD: Record<string, Vchod> = {
  /** Zateplená předsíňka z prken. */
  tambur: (cx, o) => {
    dvere(cx, o.dv, 'polstr', { c2: dk(o.dv, 1.35) });
    const d = 1.25,
      w = 1.2,
      T = 0.2;
    for (const s of [-1, 1]) {
      const a = s < 0 ? cx - w - T : cx + w;
      zdivoNa(d, () => zdivo('desky', a, a + T, 0, 2.55, [], o.c, 0.4));
      bok(s === vs ? cx + s * (w + T) : cx - vs * w, 0, 2.55, 0, d, o.c);
      // lepenka přibitá latěmi
      if (s === vs) for (const y of [0.3, 1.2, 2.1]) bok(cx + s * (w + T + 0.012), y, y + 0.1, 0, d, o.c2, 0.8, 0.85);
    }
    zdivoNa(d, () => zdivo('prkna', cx - w - T, cx + w + T, 2.3, 2.62, [], o.c2, 0.7));
    stitek3(cx, w + T + 0.22, 2.6, 0.72, d + 0.25, od('#6d5a48', 0.1), o.c2, o.c);
    cislo(cx, 2.68, d + 0.21, o.no);
    svitidlo(cx + vs * (w + 0.02), 2.2, d);
    vzkazy(cx - 1.9, o.s);
    if (zima) ledy(cx - w - 0.4, cx + w + 0.4, 2.56, d + 0.24, 1.2);
  },
  /** Štukový portál se sloupy a obloukovým nadpražím. */
  portal: (cx, o) => {
    dvere(cx, o.dv, 'kazety', { ost: dk(o.c, 0.7) });
    const c = o.c;
    for (const s of [-1, 1]) {
      const x = cx + s * 1.38;
      kb(x - 0.27, 0, x + 0.27, 0.42, 0, 0.42, c, { k: 0.72 });
      // polosloup: tři plochy
      for (const [a, b, z0, z1, k] of [
        [-0.2, -0.09, 0.2, 0.36, vs > 0 ? 1 : 0.82],
        [-0.09, 0.09, 0.36, 0.36, 1.05],
        [0.09, 0.2, 0.36, 0.2, vs > 0 ? 0.82 : 1]
      ] as const)
        q4(
          g,
          [x + a, 0.42, z0],
          [x + b, 0.42, z1],
          [x + b * 0.88, 2.55, z1],
          [x + a * 0.88, 2.55, z0],
          dk(c, k * 0.85),
          dk(c, k * 0.85),
          dk(c, k),
          dk(c, k)
        );
      bok(x + vs * 0.2, 0.42, 2.55, 0, 0.2, c);
      kb(x - 0.26, 2.55, x + 0.26, 2.72, 0, 0.42, c);
    }
    kb(cx - 1.75, 2.72, cx + 1.75, 2.98, 0, 0.46, c, { s: vs > 0 });
    pl(cx - 1.05, 2.3, cx + 1.05, 2.72, 0.05, dk(c, 0.9));
    cislo(cx, 2.36, 0.06, o.no, '#2b3a44', 0.045);
    // obloukový štít s mušlí
    const P = oblouk(3.5, 0.95, -0.27, 8);
    for (let i = 0; i < P.length - 1; i++)
      t3(g, [cx, 2.98, 0.2], [cx + P[i + 1][0], 2.98 + P[i + 1][1], 0.2], [cx + P[i][0], 2.98 + P[i][1], 0.2], o.c2);
    lemO(cx, 2.98, P, 0.2, 0.42, c, 0.42);
    for (let i = 0; i < 7; i++) {
      const a = PI * (0.12 + (0.76 * i) / 6);
      cara(cx, 3.05, cx + Math.cos(a) * 0.72, 3.05 + Math.sin(a) * 0.62, 0.11, 0.22, c);
    }
    kruh(cx, 3.08, 0.2, 0.25, c, 8);
    for (const s of [-1, 1]) svitidlo(cx + s * 1.38, 2.2, 0.36);
    if (zima) previs(cx - 1.6, cx + 1.6, 2.99, 0.44, 0.08);
  },
  /** Cihlový portál s kokošníkem. */
  kokosnik: (cx, o) => {
    dvere(cx, o.dv, 'prkna', { c2: dk(o.dv, 1.3) });
    const c = o.c,
      c2 = o.c2;
    for (const s of [-1, 1]) {
      const x = cx + s * 1.36;
      for (let k = 0; k < 6; k++)
        kb(x - (k % 2 ? 0.24 : 0.29), k * 0.44, x + (k % 2 ? 0.24 : 0.29), (k + 1) * 0.44, 0, k % 2 ? 0.26 : 0.32, k % 2 ? c2 : c, { v: k < 5 });
    }
    kb(cx - 1.75, 2.64, cx + 1.75, 2.84, 0, 0.42, c2, { s: vs > 0 });
    // tři stupňované oblouky se špičkou
    for (const [R, H, z, q] of [
      [1.62, 1.35, 0.24, c],
      [1.3, 1.08, 0.29, c2],
      [0.98, 0.82, 0.34, c]
    ] as const) {
      const P: V2[] = [
        [R, 0],
        [R * 0.97, H * 0.34],
        [R * 0.72, H * 0.64],
        [R * 0.3, H * 0.8],
        [0, H],
        [-R * 0.3, H * 0.8],
        [-R * 0.72, H * 0.64],
        [-R * 0.97, H * 0.34],
        [-R, 0]
      ];
      mn(
        P.map(([a, b]): V2 => [cx + a, 2.84 + b]),
        z,
        q
      );
      if (R > 1.5)
        for (let i = 0; i < P.length - 1; i++) {
          const [a, b] = [P[i], P[i + 1]];
          q4(g, [cx + a[0], 2.84 + a[1], z], [cx + a[0], 2.84 + a[1], 0], [cx + b[0], 2.84 + b[1], 0], [cx + b[0], 2.84 + b[1], z], dk(q, 0.95));
        }
    }
    cislo(cx, 2.98, 0.35, o.no, '#2c4a3c');
    for (const s of [-1, 1]) svitidlo(cx + s * 1.36, 2.1, 0.3);
    if (zima) ledy(cx - 1.7, cx + 1.7, 2.66, 0.43);
  },
  /** Ocelová stříška na táhlech, klec s lampou, potrubí. */
  ocel: (cx, o) => {
    dvere(cx, o.dv, 'sklo');
    for (const s of [-1, 1]) kb(cx + s * 1.17 - 0.12, 0, cx + s * 1.17 + 0.12, 2.42, 0, 0.12, o.c, { k: 0.6 });
    kb(cx - 1.3, 2.3, cx + 1.3, 2.52, 0, 0.15, o.c, { k: 0.7 });
    const n = 9,
      W = 3.5 / n;
    for (let i = 0; i < n; i++) {
      const a = cx - 1.75 + i * W,
        k = i % 2 ? 0.7 : 1,
        c = od(o.c2, 0.14);
      q4(g, [a, 2.62, 1.75], [a + W, 2.62, 1.75], [a + W, 2.98, 0.05], [a, 2.98, 0.05], dk(c, k), dk(c, k), dk(c, k * 0.85), dk(c, k * 0.85));
    }
    kb(cx - 1.78, 2.5, cx + 1.78, 2.64, 1.66, 1.78, o.c, { s: true });
    for (const s of [-1, 1]) {
      trub(
        [
          [cx + s * 1.6, 2.6, 1.6],
          [cx + s * 1.6, 4.0, 0.03]
        ],
        0.035,
        '#3a332d',
        4
      );
      if (s === vs) bok(cx + s * 1.75, 2.55, 2.75, 0.1, 1.7, o.c);
    }
    if (vs > 0) q4(g, [cx - 1.75, 2.9, 0], [cx + 1.75, 2.9, 0], [cx + 1.75, 2.56, 1.7], [cx - 1.75, 2.56, 1.7], '#1d1a17');
    if (zima) (previs(cx - 1.75, cx + 1.75, 2.64, 1.72, 0.12), ledy(cx - 1.75, cx + 1.75, 2.52, 1.78, 1.2));
    cislo(cx + 1.75, 1.8, 0.03, o.no, '#5a2c22', 0.08);
    svitidlo(cx, 2.45, 1.78);
    vzkazy(cx - 1.7, o.s);
  },
  /** Betonová markýza osmdesátých let na šikmých stěnách. */
  markyza: (cx, o) => {
    dvere(cx, o.dv, 'sklo');
    for (const s of [-1, 1]) {
      const x = cx + s * 1.42;
      if (s === vs) {
        const P: V3[] = [
          [x + s * 0.12, 0, 0],
          [x + s * 0.12, 0, 0.9],
          [x + s * 0.12, 2.5, 1.75],
          [x + s * 0.12, 2.5, 0]
        ];
        s > 0
          ? q4(g, P[1], P[0], P[3], P[2], dk(o.c, 0.65), dk(o.c, 0.65), dk(o.c, 0.8))
          : q4(g, P[0], P[1], P[2], P[3], dk(o.c, 0.65), dk(o.c, 0.65), dk(o.c, 0.8));
      }
      q4(g, [x - 0.12, 0, 0.9], [x + 0.12, 0, 0.9], [x + 0.12, 2.5, 1.75], [x - 0.12, 2.5, 1.75], dk(o.c, 0.7), dk(o.c, 0.7), dk(o.c, 0.8));
    }
    kb(cx - 1.9, 2.5, cx + 1.9, 2.95, 0, 1.95, o.c, { s: true, t: '#9a9c98' });
    pl(cx - 1.9, 2.6, cx + 1.9, 2.8, 1.96, o.c2);
    cislo(cx + 1.2, 2.56, 1.97, o.no, o.c2, 0.055);
    svitidlo(cx - 1.2, 2.64, 1.95);
    if (zima) (previs(cx - 1.9, cx + 1.9, 2.95, 1.92, 0.13), ledy(cx - 1.9, cx + 1.9, 2.52, 1.95, 1.1));
    vzkazy(cx - 1.95, o.s);
  },
  /** Vyřezávané krylečko: soustružené sloupky, štít s krajkou. */
  krylecko: (cx, o) => {
    dvere(cx, o.dv, 'prkna', { c2: o.c2 });
    const d = 1.5,
      w = 1.42;
    for (const s of [-1, 1]) {
      const x = cx + s * w;
      kr(x - 0.11, 0, x + 0.11, 2.5, d - 0.22, d, o.c);
      kb(x - 0.17, 0.95, x + 0.17, 1.15, d - 0.28, d + 0.05, o.c2, { s: false });
      kb(x - 0.17, 2.1, x + 0.17, 2.3, d - 0.28, d + 0.05, o.c2, { s: false });
      // zábradlí z boku
      bok(x, 0.85, 0.97, 0.05, d - 0.2, o.c2);
      for (let z = 0.2; z < d - 0.25; z += 0.28) bok(x, 0.1, 0.85, z, z + 0.12, o.c);
      // šikmé vzpěry
      cara(x, 2.05, x - s * 0.5, 2.5, 0.12, d - 0.02, o.c2);
    }
    kb(cx - w - 0.12, 2.5, cx + w + 0.12, 2.66, d - 0.24, d + 0.03, o.c, { s: true });
    krajka(cx - w, cx + w, 2.5, -0.2, 0.24, d + 0.035, o.c2);
    stitek3(cx, w + 0.45, 2.66, 1.15, d + 0.32, od('#5b5248', 0.1), o.c2, o.c, 0.2);
    // sluníčko ve štítu
    na(cx, 2.86, d + 0.28, () => {
      for (let i = 0; i < 7; i++) {
        const a = (PI * (i + 0.5)) / 7;
        cara(0, 0, Math.cos(a) * 0.62, Math.sin(a) * 0.56, 0.09, 0, o.c2);
      }
      kruh(0, 0.02, 0.18, 0.01, o.c2, 8);
    });
    if (zima) ledy(cx - w - 0.35, cx + w + 0.35, 2.62, d + 0.33, 1.1);
    cislo(cx + 1.95, 1.9, 0.12, o.no);
    svitidlo(cx + vs * w, 1.75, d);
  },
  /** Markýza do vlny, kulatá okna v kachlích. */
  vlna: (cx, o) => {
    dvere(cx, o.dv, 'sklo');
    // kachlový lem
    SAMB.kachle(o.c2, dk(o.c2, 1.5), 0.24)(cx - 1.05, 0, cx + 1.05, 2.3);
    const n = 10,
      W = 3.9 / n,
      Y = (i: number) => 2.78 + Math.sin(i * 0.95) * 0.16;
    for (let i = 0; i < n; i++) {
      const a = cx - 1.95 + i * W,
        y0 = Y(i),
        y1 = Y(i + 1);
      q4(g, [a, y0 + 0.2, 1.9], [a + W, y1 + 0.2, 1.9], [a + W, y1 + 0.2, 0], [a, y0 + 0.2, 0], dk(o.c, 1.05));
      q4(g, [a, y0, 1.9], [a + W, y1, 1.9], [a + W, y1 + 0.2, 1.9], [a, y0 + 0.2, 1.9], o.c2);
      if (vs > 0) q4(g, [a, y0, 0], [a + W, y1, 0], [a + W, y1, 1.9], [a, y0, 1.9], dk(o.c, 0.45));
    }
    bok(cx + vs * 1.95, 2.72, 2.95, 0, 1.9, o.c2);
    for (const s of [-1, 1]) kr(cx + s * 1.7 - 0.07, 0, cx + s * 1.7 + 0.07, 2.75, 1.55, 1.69, o.c);
    cislo(cx + 1.45, 2.05, 0.03, o.no);
    svitidlo(cx, 2.62, 1.9);
    if (zima) ledy(cx - 1.9, cx + 1.9, 2.74, 1.9);
  },
  /** Kulaté okno vedle vchodu zvlášť, volá se tam, kde je místo. */
  /** Oblouk s pergolou zarostlou révou. */
  loubi: (cx, o) => {
    dvere(cx, o.dv, 'kazety', { c2: dk(o.dv, 1.3) });
    const P = oblouk(2.5, 3.1, 0, 8);
    for (let i = 0; i < P.length - 1; i++)
      if (P[i][1] >= 2.28 || P[i + 1][1] >= 2.28)
        t3(g, [cx, 2.3, 0.03], [cx + P[i + 1][0], Math.max(2.3, P[i + 1][1]), 0.03], [cx + P[i][0], Math.max(2.3, P[i][1]), 0.03], o.c2);
    lemO(cx, 0, P, 0.3, 0.12, o.c, 0.12, dk(o.c, 0.88));
    for (const s of [-1, 1]) {
      kb(cx + s * 1.4 - 0.15, 0, cx + s * 1.4 + 0.15, P[0][1], 0, 0.12, o.c);
      kb(cx + s * 1.4 - 0.2, P[0][1] - 0.16, cx + s * 1.4 + 0.2, P[0][1], 0, 0.17, o.c);
      kr(cx + s * 1.85 - 0.08, 0, cx + s * 1.85 + 0.08, 2.75, 1.72, 1.88, '#7d6a50');
      nos(g, [cx + s * 1.85, 2.82, 0], [cx + s * 1.85, 2.82, 2.1], 0.1, 0.14, '#7d6a50');
    }
    for (let i = 0; i < 5; i++) nos(g, [cx - 2.2, 2.95, 0.25 + i * 0.44], [cx + 2.2, 2.95, 0.25 + i * 0.44], 0.08, 0.1, '#8a765a');
    g.push()
      .t(0, 3.02, 2.1)
      .rx(-PI / 2);
    listi(cx - 2.1, cx + 2.1, 0, 2, 0, 0.9);
    g.pop();
    listi(cx - 2.2, cx - 1.6, 0.2, 3.1, 1.95, 1);
    zarovky(sprohyb(cx - 2.2, cx + 2.2, 2.85, 2.16, 8));
    cislo(cx, 2.42, 0.05, o.no, '#8a4a34', 0.045);
  },
  /** Stříška s vyšívaným ručníkem po stranách. */
  rusnik: (cx, o) => {
    dvere(cx, o.dv, 'kazety', { c2: o.c2 });
    for (const s of [-1, 1]) {
      const x = cx + s * 1.55;
      kr(x - 0.1, 0, x + 0.1, 2.6, 1.3, 1.5, o.c);
      cara(x, 2.1, x - s * 0.5, 2.6, 0.1, 1.42, o.c);
      vysivka(cx + s * 1.36 - 0.24, 0.25, 0.48, 2.4, VZOR.kriz, { r: '#a3242a', k: '#1e1c1c', '.': '#d6d0bf' }, 0.02, { px: 0.08 });
    }
    kb(cx - 1.75, 2.6, cx + 1.75, 2.78, 1.24, 1.54, o.c, { s: true });
    stitek3(cx, 2.0, 2.76, 0.95, 1.85, '#8a4430', o.c, '#cfc9b8', 0.18);
    kruh(cx, 3.12, 0.24, 1.82, '#c99a34', 10, 0.24, '#4a3220');
    cislo(cx, 2.36, 0.03, o.no, '#2f4a6a', 0.045);
    svitidlo(cx + vs * 1.55, 2.1, 1.5);
    if (zima) ledy(cx - 1.9, cx + 1.9, 2.74, 1.86);
  },
  /** Kamenný odstupňovaný portál, lucerna a vývěsní štít. */
  kamenny: (cx, o) => {
    dvere(cx, o.dv, 'prkna', { c2: '#2d2a26' });
    for (const [w, z, k] of [
      [2.15, 0.05, 0.8],
      [2.6, 0.13, 0.92],
      [3.05, 0.22, 1.04]
    ] as const) {
      const P = oblouk(w, 2.5 + (w - 2.15) * 0.55, w > 2.2 ? 0.12 : 0, 8);
      lemO(cx, 0, P, 0.24, z, dk(o.c, k), 0.1, dk(o.c, k * 0.9));
      for (const s of [-1, 1]) kb(cx + s * (w / 2 + 0.12) - 0.12, 0, cx + s * (w / 2 + 0.12) + 0.12, P[0][1], 0, z, dk(o.c, k));
      if (w < 2.2) for (let i = 0; i < P.length - 1; i++) if (P[i][1] > 1.9) cipy(cx, 0, 2.9, [P[i], P[i + 1]], 0.02, dk(o.c, 0.85));
    }
    lucerna(cx + vs * 1.95, 2.35, 0);
    cislo(cx, 3.42, 0.03, o.no, '#22384a', 0.055);
  },
  /** Mohutný kamenný oblouk a dřevěná stříška. */
  klenak: (cx, o) => {
    dvere(cx, o.dv, 'rezba', { c2: dk(o.dv, 1.5) });
    const n = 9,
      R0 = 1.12,
      R1 = 1.72,
      y = 1.62;
    for (let i = 0; i < n; i++) {
      const a = PI - (PI * i) / n - 0.015,
        b = PI - (PI * (i + 1)) / n + 0.015,
        P = (t: number, R: number): V3 => [cx + Math.cos(t) * R, y + Math.sin(t) * R * 0.92, 0.2],
        c = od(o.c, 0.16),
        k = i === n >> 1 ? 1.1 : 1;
      q4(g, P(b, R0), P(b, R1 * k), P(a, R1 * k), P(a, R0), c);
      const u = P(a, R1 * k),
        v = P(b, R1 * k);
      q4(g, u, v, [v[0], v[1], 0], [u[0], u[1], 0], dk(c, 0.9));
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) kb(cx + s * 1.42 - 0.31, k * 0.54, cx + s * 1.42 + 0.31, (k + 1) * 0.54 - 0.02, 0, 0.2, od(o.c, 0.14));
    for (const s of [-1, 1])
      q4(g, [cx + s * 1.75 - 0.08, 2.9, 0], [cx + s * 1.75 + 0.08, 2.9, 0], [cx + s * 1.75 + 0.08, 3.4, 1.2], [cx + s * 1.75 - 0.08, 3.4, 1.2], o.c2);
    kb(cx - 2.05, 3.4, cx + 2.05, 3.52, 0, 1.45, o.c2, { s: true, t: '#7d4a36' });
    krajka(cx - 2.05, cx + 2.05, 3.41, -0.22, 0.3, 1.46, o.c2);
    cislo(cx, 2.75, 0.24, o.no, '#3a2c28', 0.045);
    for (const s of [-1, 1]) svitidlo(cx + s * 1.42, 1.95, 0.2);
  },
  /** Deska s beraními rohy a tyrkysovými pilíři. */
  rohy: (cx, o) => {
    dvere(cx, o.dv, 'sklo');
    for (const s of [-1, 1]) {
      const x = cx + s * 1.4;
      kr(x - 0.22, 0, x + 0.22, 2.7, 1.1, 1.55, o.c);
      pl(x - 0.12, 0.2, x + 0.12, 2.5, 1.56, o.c2);
      for (let k = 0; k < 4; k++) kos(x, 0.55 + k * 0.55, 0.2, 0.4, 1.57, o.c);
    }
    kb(cx - 2, 2.7, cx + 2, 3.55, 0, 1.75, o.c, { s: true, t: '#a59c86' });
    na(cx, 3.02, 1.76, () => {
      for (const x of [-1.25, 0, 1.25]) rohy(x, 0, 0.52, 0, o.c2, 0.17);
    });
    cislo(cx + 1.6, 1.7, 0.03, o.no, dk(o.c2, 0.7));
    svitidlo(cx, 2.68, 1.75);
  },
  /** Portál s lomeným obloukem v kachlovém rámu. */
  pestak: (cx, o) => {
    dvere(cx, o.dv, 'rezba', { c2: dk(o.dv, 1.5) });
    const W = 2.0,
      H = 4.1,
      P = oblouk(2.5, 3.35, 0.22, 8);
    zdivoNa(0.3, () => {
      cipy(cx, 0, H - 0.4, P, 0, o.c);
      for (const s of [-1, 1]) pl(Math.min(cx + s * 1.25, cx + s * W), 0, Math.max(cx + s * 1.25, cx + s * W), H - 0.4, 0, o.c, 0.8, 1);
      pl(cx - W, H - 0.4, cx + W, H, 0, o.c, 0.95, 1);
      lemO(cx, 0, P, 0.14, 0.02, '#d8d0b8');
      const px = 0.3;
      for (let i = 0; i < Math.round((2 * W) / px); i++)
        pl(cx - W + i * px + 0.015, H - 0.36, cx - W + (i + 1) * px - 0.015, H - 0.06, 0.015, i % 2 ? o.c2 : dk(o.c2, 0.6), 1, 1, 0.1);
      for (const s of [-1, 1])
        for (let k = 0; k < 11; k++) {
          const x = cx + s * (W - 0.22);
          pl(x - 0.15, 0.1 + k * 0.33, x + 0.15, 0.41 + k * 0.33, 0.015, k % 2 ? o.c2 : dk(o.c2, 0.6), 1, 1, 0.1);
          if (k % 2) kos(x, 0.255 + k * 0.33, 0.2, 0.2, 0.02, '#d8d0b8');
        }
      for (const s of [-1, 1]) kruh(cx + s * 0.95, 3.1, 0.24, 0.02, o.c2, 8, 0.24, '#d8d0b8');
    });
    bok(cx + vs * W, 0, H, 0, 0.3, o.c);
    kb(cx - W - 0.06, H, cx + W + 0.06, H + 0.14, 0, 0.38, '#d0c6ac');
    // výplň oblouku nad dveřmi
    for (let i = 0; i < P.length - 1; i++)
      if (P[i][1] > 2.2 || P[i + 1][1] > 2.2)
        t3(g, [cx, 2.3, 0.02], [cx + P[i + 1][0], Math.max(2.3, P[i + 1][1]), 0.02], [cx + P[i][0], Math.max(2.3, P[i][1]), 0.02], dk(o.c2, 0.8));
    kos(cx, 2.72, 0.5, 0.5, 0.03, '#d8d0b8');
    cislo(cx, 2.62, 0.035, o.no, dk(o.c2, 0.6), 0.04);
    for (const s of [-1, 1]) svitidlo(cx + s * 1.52, 2.5, 0.31);
    // vnitřní ostění
    bok(vs > 0 ? cx - 1.25 : cx + 1.25, 0, P[0][1], 0, 0.3, o.c, 0.55, 0.65);
  }
};
/** Kovaná lucerna na rameni. */
function lucerna(x: number, y: number, z: number) {
  trub(
    [
      [x, y + 0.5, z],
      [x, y + 0.62, z + 0.3],
      [x, y + 0.5, z + 0.5]
    ],
    0.035,
    '#2a2723',
    4
  );
  g.push().t(x, y, z + 0.5);
  g.cyl(0.17, 0.11, 0.34, zive ? '#e2a850' : '#8a8468', { seg: 6, open: true, e: zive ? 0.7 : -0.5, ao: 0.3 });
  g.at(0, 0.34, 0, g => g.cyl(0.02, 0.22, 0.18, '#2a2723', { seg: 6 }));
  g.at(0, -0.06, 0, g => g.cyl(0.13, 0.08, 0.06, '#2a2723', { seg: 6 }));
  g.pop();
}
/** Kulaté okno v kachlovém kruhu. */
function kajuta(x: number, y: number, R: number, c: Cl, z = 0) {
  kruh(x, y, R * 1.32, z + 0.03, c, 12, R * 1.32, dk(c, 0.8));
  kruh(x, y, R, z + 0.045, '#c9c4b2', 12);
  kruh(x, y, R * 0.82, z + 0.055, '#2c3f4a', 12, R * 0.82, '#141c22', -0.95);
  pl(x - 0.035, y - R * 0.82, x + 0.035, y + R * 0.82, z + 0.065, '#c9c4b2');
}
// ═════════════ zem u zdi a zima ═════════════
/** Závěj nebo písek navátý ke stěně. */
function zavej(x: number, w: number, d: number, h: number, c: Cl = '#b4c0ca') {
  const n = 6,
    m = 2,
    f = r.f(0, 9),
    H = (a: number, b: number): V3 => {
      const u = (a / n) * 2 - 1,
        v = b / m,
        s = Math.max(0, 1 - u * u);
      return [x + u * w, h * s * (1 - v) ** 1.4 * (1 + 0.25 * Math.sin(a * 2.3 + f)), v * d * (0.5 + 0.5 * s) + 0.01];
    };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) q4(g, H(i, j + 1), H(i + 1, j + 1), H(i + 1, j), H(i, j), c, c, c, c, -7, 0.03);
}
/** Ledopád po zdi: od římsy až k zemi, dole vybouleniny. */
function ledopad(x: number, y1: number, w: number, z = 0) {
  const n = Math.max(3, Math.round(y1 / 1.1)),
    f = zr.f(0, 50),
    W = (k: number) => w * (0.35 + 0.9 * nz(k * 1.3, f) + (k < 0.7 ? 0.9 - k : 0) * 0.8),
    Z = (k: number) => z + 0.1 + 0.16 * nz(k * 1.1 + 5, f) + (k < 0.7 ? 0.7 - k : 0) * 0.55,
    X = (k: number) => x + (nz(k * 0.7, f + 9) - 0.5) * 0.35;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * y1,
      b = ((i + 1) / n) * y1,
      c = zr.pick(['#9dbccd', '#b5cdd9', '#86a9bd']);
    for (const s of [-1, 1]) {
      const p: V3 = [X(a) + (s * W(a)) / 2, a, z + 0.01],
        q: V3 = [X(b) + (s * W(b)) / 2, b, z + 0.01],
        P: V3 = [X(a), a, Z(a)],
        Q: V3 = [X(b), b, Z(b)];
      s < 0
        ? q4(g, p, P, Q, q, dk(c, 0.8), dk(c, 1.15), dk(c, 1.1), dk(c, 0.75), -0.85, 0.08)
        : q4(g, P, p, q, Q, dk(c, 1.1), dk(c, 0.7), dk(c, 0.65), dk(c, 1.05), -0.85, 0.08);
    }
  }
}

// ═════════════ střechy ═════════════
// Odsud dál v osách domu: x podél délky, z od zadní zdi (0) k průčelí.
type Kryt = 'taska' | 'plech' | 'dosek' | 'sindel' | 'prkna' | 'eternit';
interface KR {
  typ: Kryt;
  c: Cl;
  /** jak moc je děravá 0..1 */ der?: number;
  /** měřítko řad a pásů */ m?: number;
  /** plachta přes část střechy */ plachta?: Cl;
}
/** Stará prkna na střeše: vyšisovaná do stříbra, ať se odliší od teplých klád. */ const STARA: Cl[] = ['#8a8578', '#7b7d6c', '#777f84'];
/** Nátěr okenic východní Sibiře: modrá, zelená, tyrkysová. */ const SIBIR: Cl[] = ['#3688d6', '#3ca468', '#2aa4ae'];
/** Krytina na lichoběžníku: a→b okap (zvenku zleva doprava), d→c hřeben. */
function krytina(a: V3, b: V3, c: V3, d: V3, o: KR) {
  const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    L = Math.hypot(...ab),
    e1: V3 = [ab[0] / L, ab[1] / L, ab[2] / L],
    ot = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
    ad: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
    ac: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
    sd = ot(ad, e1),
    sc = ot(ac, e1),
    up: V3 = [ad[0] - e1[0] * sd, ad[1] - e1[1] * sd, ad[2] - e1[2] * sd],
    H = Math.hypot(...up),
    e2: V3 = [up[0] / H, up[1] / H, up[2] / H],
    n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
    P = (x: number, y: number, h = 0): V3 => [
      a[0] + e1[0] * x + e2[0] * y + n[0] * h,
      a[1] + e1[1] * x + e2[1] * y + n[1] * h,
      a[2] + e1[2] * x + e2[2] * y + n[2] * h
    ],
    xl = (y: number) => (sd * y) / H,
    xr = (y: number) => L - ((L - sc) * y) / H,
    yt = (x: number) => H * Math.min(1, sd > 0.01 ? x / sd : 1, L - sc > 0.01 ? (L - x) / (L - sc) : 1),
    // hřeben delší než okap (štít zajetý do hlavní střechy): dole ho ohraničuje úžlabí
    yd = (x: number) => H * Math.max(0, sd < -0.01 ? x / sd : 0, sc - L > 0.01 ? (x - L) / (sc - L) : 0),
    X0 = Math.min(0, sd),
    X1 = Math.max(L, sc),
    m = (o.m ?? 1) * usp(1, 1.5),
    der = o.der ?? 0,
    f = r.f(0, 90),
    dira = (x: number, y: number) => der > 0 && nz2(x * 0.42 + f, y * 0.5 + f) > 1.02 - der * 0.62;
  if (der > 0) {
    // pod krytinou tma, latě a krokve
    q4(g, P(0, 0, -0.16), P(L, 0, -0.16), P(sc, H, -0.16), P(sd, H, -0.16), '#0d0b0a', undefined, undefined, undefined, 0, 0);
    for (let x = X0 + 0.5; x < X1; x += 1.05 * m) {
      const t = yt(x),
        u = yd(x);
      if (t > u + 0.4) q4(g, P(x - 0.06, u, -0.1), P(x + 0.06, u, -0.1), P(x + 0.06, t, -0.1), P(x - 0.06, t, -0.1), '#4a3826');
    }
    for (let y = 0.3; y < H; y += 0.62 * m)
      q4(g, P(xl(y), y, -0.07), P(xr(y), y, -0.07), P(xr(y), y + 0.07, -0.07), P(xl(y), y + 0.07, -0.07), '#5d4830');
  }
  if (o.typ === 'plech' || o.typ === 'prkna') {
    const pr = o.typ === 'prkna',
      k = Math.max(2, Math.round((X1 - X0) / ((pr ? 0.34 : 0.72) * m))),
      W = (X1 - X0) / k;
    for (let i = 0; i < k; i++) {
      const x0 = X0 + i * W,
        x1 = x0 + W,
        t0 = yt(x0 + 0.001),
        t1 = yt(x1 - 0.001),
        b0 = Math.min(t0, yd(x0)),
        b1 = Math.min(t1, yd(x1)),
        xm = (x0 + x1) / 2,
        cc = od(o.c, pr ? 0.18 : 0.07),
        // mech drží u okapu a ve vlhkých pruzích
        mech = pr ? sst(0.42, 0.78, nz2(xm * 0.3 + f, 4.7)) : 0,
        h = pr && i % 2 ? 0.045 : 0,
        u = (q: number, lo: number, hi: number) => Math.max(lo, Math.min(q, hi));
      let y = Math.min(b0, b1);
      const T = Math.max(t0, t1);
      while (y < T - 0.05) {
        const y1 = der > 0 ? Math.min(T, y + usp(1.05, 1.9) * m) : T;
        if (!dira(xm, (y + y1) / 2)) {
          const rez = pr ? cc : mx(cc, '#6b3a20', r.ch(0.3) ? r.f(0.2, 0.6) : 0.06);
          q4(
            g,
            P(x0, u(y, b0, t0), h),
            P(x1, u(y, b1, t1), h),
            P(x1, u(y1, b1, t1), h),
            P(x0, u(y1, b0, t0), h),
            mx(dk(rez, 0.94), '#5f6f38', mech * 0.75),
            mx(dk(rez, 0.94), '#5f6f38', mech * 0.75),
            mx(dk(cc, 1.06), '#5f6f38', mech * 0.2),
            mx(dk(cc, 1.06), '#5f6f38', mech * 0.2),
            pr ? 0 : -0.15
          );
          if (!pr) {
            const s = 0.05 * Math.sqrt(m),
              p = Math.max(y, b1),
              q = Math.min(y1, t1);
            if (q > p + 0.1) {
              q4(g, P(x1 - 2 * s, p, 0.012), P(x1, p, 0.09), P(x1, q, 0.09), P(x1 - 2 * s, q, 0.012), dk(cc, 0.62));
              if (x1 < X1 - 0.1) q4(g, P(x1, p, 0.09), P(x1 + 1.6 * s, p, 0.012), P(x1 + 1.6 * s, q, 0.012), P(x1, q, 0.09), dk(cc, 1.35));
            }
          }
        }
        y = y1;
      }
    }
  } else {
    const [rh, sl, tl, ks] = {
        taska: [0.42, 2.6, 0.06, 0.64],
        eternit: [0.62, 1.5, 0.045, 0.74],
        sindel: [0.44, 0.75, 0.05, 0.6],
        dosek: [0.5, 1.3, 0.15, 0.6]
      }[o.typ as 'taska'],
      R = Math.max(2, Math.round(H / (rh * m))),
      h = H / R,
      S = (der > 0 ? Math.min(sl, 1.05) : sl) * m;
    for (let k = 0; k < R; k++) {
      const y0 = k * h,
        y1 = Math.min(H, y0 + h * 1.18),
        A = xl(y0),
        B = xr(y0),
        A1 = xl(y1),
        B1 = xr(y1),
        q = Math.max(1, Math.round((B - A) / S)),
        W = (B - A) / q,
        po = q > 1 ? r.f(-0.25, 0.25) * W : 0;
      for (let i = 0; i < q; i++) {
        const u0 = i ? A + i * W + po : A,
          u1 = i < q - 1 ? A + (i + 1) * W + po : B;
        if (dira((u0 + u1) / 2, y0 + h / 2)) continue;
        const kk = r() < 0.05 ? mx(o.c, r.pick(['#8d8a80', '#6b4a36', '#9a7a52']), 0.5) : od(o.c, o.typ === 'sindel' ? 0.2 : 0.1),
          z = o.typ === 'dosek' ? tl * r.f(0.7, 1.2) : tl;
        q4(
          g,
          P(u0, y0, z),
          P(u1, y0, z),
          P(Math.min(u1, B1), y1, -0.01),
          P(Math.max(u0, A1), y1, -0.01),
          dk(kk, 1.1),
          dk(kk, 1.1),
          dk(kk, ks),
          dk(kk, ks)
        );
        if (o.typ === 'dosek')
          q4(g, P(u0, y0 - 0.02, 0), P(u1, y0 - 0.02, 0), P(u1, y0, z), P(u0, y0, z), dk(kk, 0.5), dk(kk, 0.5), dk(kk, 0.85), dk(kk, 0.85));
      }
    }
    // u tašek svislé rýhy, ať střecha nevypadá jako schody
    if (o.typ === 'taska' && !der)
      for (let x = X0 + 0.4; x < X1; x += 0.8 * m) {
        const t = yt(x),
          u = yd(x) + 0.02;
        if (t > u + 0.5)
          q4(
            g,
            P(x - 0.045, u, 0.068),
            P(x + 0.045, u, 0.068),
            P(x + 0.045, t - 0.05, 0.03),
            P(x - 0.045, t - 0.05, 0.03),
            dk(o.c, 0.62),
            undefined,
            dk(o.c, 0.5),
            undefined,
            0,
            0.12
          );
      }
  }
  if (o.plachta !== undefined && L > 3) {
    const w = Math.min(L * 0.6, r.f(2.6, 4.6)),
      x0 = r.f(sd * 0.5 + 0.2, Math.max(sd * 0.5 + 0.3, L - w - (L - sc) * 0.5 - 0.2)),
      y0 = H * r.f(0.05, 0.3),
      y1 = Math.min(yt(x0) - 0.1, yt(x0 + w) - 0.1, y0 + H * r.f(0.4, 0.65));
    if (y1 > y0 + 0.5) {
      const K = 3;
      for (let i = 0; i < K; i++) {
        const u = (t: number) => x0 + w * t,
          s = (t: number) => (t % 2 ? 0.2 : 0.11);
        q4(
          g,
          P(u(i / K), y0 + 0.1 * (i % 2), s(i)),
          P(u((i + 1) / K), y0 + 0.1 * ((i + 1) % 2), s(i + 1)),
          P(u((i + 1) / K), y1, s(i + 1)),
          P(u(i / K), y1, s(i)),
          o.plachta,
          undefined,
          dk(o.plachta, 0.86),
          undefined,
          0,
          0.1
        );
      }
      for (const t of [0.05, 0.5, 0.95])
        q4(
          g,
          P(x0 + w * t - 0.03, y0 - 0.5, 0.2),
          P(x0 + w * t + 0.03, y0 - 0.5, 0.2),
          P(x0 + w * t + 0.03, y1 + 0.2, 0.24),
          P(x0 + w * t - 0.03, y1 + 0.2, 0.24),
          '#b0a78c'
        );
    }
  }
}
interface SO extends KR {
  /** přesah okapu */ pr?: number;
  /** přesah štítu */ ps?: number;
  /** štítová prkna */ prk?: Cl;
  /** vyřezávaná krajka na štítových prknech a okapu */ kraj?: Cl;
  /** otevřený konec po zřícené sekci: [levý, pravý] */ otev?: [boolean, boolean];
  /** bez žlabu */ holy?: boolean;
}
/** Vnitřní strana střechy kvůli stínům: slunce kreslí do stínu jen plochy odvrácené. */
const rub = (a: V3, b: V3, c: V3, d: V3) => q4(g, d, c, b, a, '#2a241d', undefined, undefined, undefined, 0, 0);
/** Sedlová střecha s hřebenem podél x: y = vršek zdi, h = výška štítu. Vrací sklon. */
function sedlo(x0: number, x1: number, z0: number, z1: number, y: number, h: number, o: SO) {
  const pr = o.pr ?? 0.5,
    ps = o.ps ?? 0.4,
    zm = (z0 + z1) / 2,
    T = h / (zm - z0),
    ey = y - pr * T,
    A = x0 - (o.otev?.[0] ? 0 : ps),
    B = x1 + (o.otev?.[1] ? 0 : ps),
    pk = o.prk ?? '#6d5a44',
    F: [V3, V3, V3, V3] = [
      [A, ey, z1 + pr],
      [B, ey, z1 + pr],
      [B, y + h, zm],
      [A, y + h, zm]
    ],
    Z: [V3, V3, V3, V3] = [
      [B, ey, z0 - pr],
      [A, ey, z0 - pr],
      [A, y + h, zm],
      [B, y + h, zm]
    ];
  krytina(...F, o);
  krytina(...Z, { ...o, plachta: undefined, m: (o.m ?? 1) * 1.4 });
  const dol = (p: V3): V3 => [p[0], p[1] - 0.2, p[2]];
  rub(...(F.map(dol) as [V3, V3, V3, V3]));
  rub(...(Z.map(dol) as [V3, V3, V3, V3]));
  // okapová hrana a žlab
  na(0, 0, z1 + pr, () => {
    pl(A, ey - 0.2, B, ey + 0.06, 0, pk, 0.8, 1);
    if (o.kraj !== undefined) krajka(A, B, ey - 0.18, -0.26, 0.34, 0.01, o.kraj);
    if (!o.holy) {
      kb(A, ey - 0.04, B, ey + 0.07, 0, 0.13, '#6b6860', { s: false });
      // svody
      for (const x of [x0 + 0.25, x1 - 0.25])
        trub(
          [
            [x, ey - 0.02, 0.05],
            [x, ey - 0.4, -pr + 0.1],
            [x, r.ch(0.8) ? 0.15 : y * 0.4, -pr + 0.1]
          ],
          0.065,
          '#7a766a',
          4
        );
    }
    if (zima) {
      previs(A, B, ey + 0.09, 0.06, 0.17);
      ledy(A, B, ey - 0.02, 0.14, 1.5);
    }
  });
  // hřeben
  if (o.typ !== 'dosek')
    trub(
      [
        [A, y + h + 0.03, zm],
        [B, y + h + 0.03, zm]
      ],
      o.typ === 'plech' ? 0.07 : 0.12,
      o.typ === 'taska' ? dk(o.c, 0.9) : o.typ === 'plech' ? dk(o.c, 1.1) : pk,
      5
    );
  else {
    trub(
      [
        [A, y + h - 0.02, zm],
        [B, y + h - 0.02, zm]
      ],
      0.24,
      dk(o.c, 0.85),
      6
    );
    for (let x = A + 0.4; x < B; x += 0.75)
      for (const s of [-1, 1])
        nos(g, [x - s * 0.1, y + h + 0.42, zm - s * 0.16], [x + s * 0.14, y + h - 0.42, zm + s * 0.62], 0.07, 0.07, '#5d4a32', { cap: false });
  }
  // štítová prkna na viditelném boku
  const X = vs > 0 ? B : A;
  if (!(vs > 0 ? o.otev?.[1] : o.otev?.[0])) {
    const w = o.typ === 'dosek' ? 0.34 : 0.26,
      hr = (za: number, ya: number, zb: number, yb: number) => {
        const p: V3 = [X + vs * 0.02, ya - w, za],
          q: V3 = [X + vs * 0.02, yb - w, zb],
          R: V3 = [X + vs * 0.02, yb + 0.07, zb],
          S: V3 = [X + vs * 0.02, ya + 0.07, za];
        vs > 0 === za > zb ? q4(g, p, q, R, S, dk(pk, 0.95), dk(pk, 0.95), pk) : q4(g, q, p, S, R, dk(pk, 0.95), dk(pk, 0.95), pk);
      };
    hr(z1 + pr, ey, zm, y + h);
    hr(z0 - pr, ey, zm, y + h);
    if (o.kraj !== undefined) {
      const L = Math.hypot(zm - z0 + pr, h + pr * T),
        n = Math.round(L / 0.36);
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const a = i / n,
            b = (i + 1) / n,
            zz = (t: number) => zm + s * (zm - z0 + pr) * (1 - t),
            yy = (t: number) => lp(ey, y + h, t) - w,
            p: V3 = [X + vs * 0.02, yy(a), zz(a)],
            q: V3 = [X + vs * 0.02, yy(b), zz(b)],
            m: V3 = [X + vs * 0.02, (yy(a) + yy(b)) / 2 - 0.26, (zz(a) + zz(b)) / 2];
          vs > 0 === s > 0 ? t3(g, p, m, q, o.kraj) : t3(g, q, m, p, o.kraj);
        }
    }
    // spodek přesahu
    if (vs > 0 || true) {
      const w0 = vs > 0 ? x1 : x0;
      for (const s of [-1, 1]) {
        const a: V3 = [X, ey - 0.12, zm + s * (zm - z0 + pr)],
          b: V3 = [X, y + h - 0.12, zm],
          c: V3 = [w0, y + h - 0.12, zm],
          d: V3 = [w0, ey - 0.12, zm + s * (zm - z0 + pr)];
        vs > 0 === s > 0 ? q4(g, a, b, c, d, '#2c251d') : q4(g, d, c, b, a, '#2c251d');
      }
    }
    if (zima && ps > 0.1) {
      const p: V3 = [X, ey + 0.08, z1 + pr],
        q: V3 = [X, y + h + 0.1, zm],
        R: V3 = [X, ey + 0.08, z0 - pr];
      trub([p, q, R], 0.1, '#b9c5ce', 5);
    }
  }
  // otevřené konce: krov
  o.otev?.forEach((je, i) => {
    if (!je || (i === 1) !== vs > 0) return;
    const x = i ? x1 : x0;
    na(
      x,
      0,
      i ? z1 : z0,
      () => {
        const D = z1 - z0;
        mn(
          [
            [0, y],
            [D, y],
            [D / 2, y + h]
          ],
          -0.5,
          '#0e0c0a'
        );
        cara(0.1, y + 0.05, D / 2, y + h - 0.1, 0.2, -0.02, '#5d4a34');
        cara(D / 2, y + h - 0.1, D - 0.1, y + 0.05, 0.2, -0.02, '#5d4a34');
        cara(D * 0.24, y + h * 0.46, D * 0.76, y + h * 0.46, 0.16, -0.03, '#6b5640');
        cara(0, y + 0.08, D, y + 0.08, 0.2, -0.01, '#6b5640');
        cara(D / 2, y, D / 2, y + h, 0.16, -0.05, '#54432f');
      },
      i ? PI / 2 : -PI / 2
    );
  });
  return T;
}
/** Valbová střecha; hb = o kolik je hřeben kratší na každé straně. */
function valba(x0: number, x1: number, z0: number, z1: number, y: number, h: number, o: SO & { hb?: number }) {
  const pr = o.pr ?? 0.5,
    zm = (z0 + z1) / 2,
    T = h / (zm - z0),
    ey = y - pr * T,
    ot = o.otev ?? [false, false],
    hb = o.hb ?? zm - z0,
    A = x0 - (ot[0] ? 0 : pr),
    B = x1 + (ot[1] ? 0 : pr),
    a = ot[0] ? x0 : x0 + hb,
    b = ot[1] ? x1 : x1 - hb,
    Y = y + h,
    F: [V3, V3, V3, V3] = [
      [A, ey, z1 + pr],
      [B, ey, z1 + pr],
      [b, Y, zm],
      [a, Y, zm]
    ],
    Z: [V3, V3, V3, V3] = [
      [B, ey, z0 - pr],
      [A, ey, z0 - pr],
      [a, Y, zm],
      [b, Y, zm]
    ],
    R: [V3, V3, V3, V3] = [
      [B, ey, z1 + pr],
      [B, ey, z0 - pr],
      [b, Y, zm],
      [b, Y, zm]
    ],
    L: [V3, V3, V3, V3] = [
      [A, ey, z0 - pr],
      [A, ey, z1 + pr],
      [a, Y, zm],
      [a, Y, zm]
    ];
  krytina(...F, o);
  krytina(...Z, { ...o, plachta: undefined, m: (o.m ?? 1) * 1.4 });
  if (!ot[1]) vs > 0 ? krytina(...R, { ...o, plachta: undefined }) : t3(g, R[0], R[1], R[2], o.c);
  if (!ot[0]) vs < 0 ? krytina(...L, { ...o, plachta: undefined }) : t3(g, L[0], L[1], L[2], o.c);
  const dol = (p: V3): V3 => [p[0], p[1] - 0.2, p[2]];
  for (const q of [F, Z, ...(ot[1] ? [] : [R]), ...(ot[0] ? [] : [L])]) rub(...(q.map(dol) as [V3, V3, V3, V3]));
  const hc = o.typ === 'taska' ? dk(o.c, 0.95) : dk(o.c, 1.12),
    hr = o.typ === 'plech' ? 0.07 : 0.12;
  trub(
    [
      [a, Y + 0.02, zm],
      [b, Y + 0.02, zm]
    ],
    hr,
    hc,
    5
  );
  if (!ot[1])
    (trub(
      [
        [B, ey + 0.05, z1 + pr],
        [b, Y + 0.02, zm]
      ],
      hr,
      hc,
      4
    ),
      vs > 0 &&
        trub(
          [
            [B, ey + 0.05, z0 - pr],
            [b, Y + 0.02, zm]
          ],
          hr,
          hc,
          4
        ));
  if (!ot[0])
    (trub(
      [
        [A, ey + 0.05, z1 + pr],
        [a, Y + 0.02, zm]
      ],
      hr,
      hc,
      4
    ),
      vs < 0 &&
        trub(
          [
            [A, ey + 0.05, z0 - pr],
            [a, Y + 0.02, zm]
          ],
          hr,
          hc,
          4
        ));
  const pk = o.prk ?? '#6d6558',
    hrana = (u: number, v: number) => {
      pl(u, ey - 0.2, v, ey + 0.06, 0, pk, 0.8, 1);
      if (!o.holy) kb(u, ey - 0.04, v, ey + 0.07, 0, 0.13, '#6b6860', { s: false });
      if (zima) (previs(u, v, ey + 0.09, 0.06, 0.17), ledy(u, v, ey - 0.02, 0.14, 1.4));
    };
  na(0, 0, z1 + pr, () => hrana(A, B));
  if (vs > 0 ? !ot[1] : !ot[0]) naStit(vs > 0 ? B : A, z0, z1, () => hrana(-pr, z1 - z0 + pr));
  if (!o.holy)
    for (const x of [x0 + 0.25, x1 - 0.25])
      trub(
        [
          [x, ey - 0.02, z1 + pr],
          [x, ey - 0.5, z1 + 0.1],
          [x, r.ch(0.8) ? 0.15 : y * 0.35, z1 + 0.1]
        ],
        0.065,
        '#7a766a',
        4
      );
  return T;
}
/** Přenese kreslení na viditelný štít v místě x: počátek vlevo dole při pohledu zvenku, u běží 0..hloubka. */
const naStit = (x: number, z0: number, z1: number, f: () => void) => {
  const v = vs;
  g.push();
  v > 0 ? g.t(x, 0, z1).ry(PI / 2) : g.t(x, 0, z0).ry(-PI / 2);
  vs = -v;
  f();
  vs = v;
  g.pop();
};
/** Stan nad n-úhelníkem: střed x, z, poloměr ke stěně R, okap y, výška h. */
function stan(x: number, z: number, y: number, R: number, h: number, n: number, o: KR, nat = PI / 4) {
  const q = R / Math.cos(PI / n),
    P = (i: number): V3 => [x + Math.cos(nat - (i / n) * TAU) * q, y, z + Math.sin(nat - (i / n) * TAU) * q],
    v: V3 = [x, y + h, z];
  for (let i = 0; i < n; i++) {
    // strany odvrácené od kamery stačí jako trojúhelník
    const a = nat - ((i + 0.5) / n) * TAU,
      vid = Math.sin(a) + Math.cos(a) * vs > -0.75;
    vid ? krytina(P(i), P(i + 1), v, v, o) : t3(g, P(i), P(i + 1), v, o.c);
    if (vid) trub([P(i), v], 0.06, dk(o.c, 1.15), 3);
    t3(g, P(i + 1), P(i), [x, y, z], '#25201a');
  }
}
/** Kopule s žebry, tvar q: 1 polokoule, víc = špičatější. */
function kopule(
  x: number,
  z: number,
  y: number,
  R: number,
  h: number,
  c: Cl,
  c2: Cl,
  o: { n?: number; q?: number; zeb?: number; spice?: Cl; rad?: number } = {}
) {
  const n = o.n ?? 16,
    m = o.rad ?? 6,
    q = o.q ?? 1.25,
    zeb = o.zeb ?? 0.06,
    PR = (t: number): V2 => {
      const a = (t * PI) / 2;
      return [R * Math.cos(a) ** (1 / q) * (1 + 0.1 * Math.sin(t * PI) * (q - 1) * 2), h * (Math.sin(a) * 0.86 + 0.14 * t ** 3)];
    };
  // hladká kopule s žebry a kachlovými pruhy
  patch(
    g,
    n,
    m,
    (u, v) => {
      const [R0, H] = PR(v),
        a = -u * TAU,
        w = Math.round(u * n) % 2 ? 1 + zeb : 1;
      return [x + Math.cos(a) * R0 * w, y + H, z + Math.sin(a) * R0 * w];
    },
    (_, u, v) => dk(Math.round(u * n) % 2 ? c2 : c, (Math.round(u * n) % 2 ? 1.12 : 0.86) * lp(0.86, 1.1, v)),
    { wrap: true, e: -0.3, j: 0.06 }
  );
  if (o.spice !== undefined) {
    g.push().t(x, y + h - 0.1, z);
    g.lathe(
      [
        [0.1, 0],
        [0.06, 0.5],
        [0.17, 0.7],
        [0.05, 0.92],
        [0.11, 1.1],
        [0, 1.7]
      ],
      hx(o.spice),
      { seg: 6, e: -0.3 }
    );
    g.pop();
  }
}
/** Vikýř na přední straně střechy: x střed, yb = výška paty, zf = líc, T = sklon střechy. */
function vikyr(
  x: number,
  yb: number,
  zf: number,
  T: number,
  w: number,
  h: number,
  hr: number,
  o: { zed: Cl; ram: Cl; kr: KR; lem: Cl; tvar?: 'sedlo' | 'oblouk' | 'pult'; tab?: string }
) {
  const p = 0.18,
    zb = zf - h / T,
    zr2 = zf - (h + hr) / T;
  na(x, yb, zf, () => {
    pl(-w / 2, 0, w / 2, h, 0, o.zed, 0.85, 1);
    const st = r.ch(0.2) ? 'broken' : r.ch(0.15) ? 'boards' : 'dark';
    const a = w * 0.3;
    pl(-a - 0.07, 0.2, a + 0.07, h - 0.02, 0.02, o.ram, 0.9, 1);
    for (const s of [-1, 1])
      pl(s < 0 ? -a : 0.03, 0.27, s < 0 ? -0.03 : a, h - 0.1, 0.03, st === 'dark' ? SKLO : '#08090a', 0.6, 1.6, 0.1, st === 'dark' ? -0.95 : 0);
    if (st === 'boards') for (const y of [0.35, 0.62]) cara(-a, y, a, y + 0.1, 0.16, 0.05, PRKNA[0]);
  });
  // viditelný bok
  const X = x + (vs * w) / 2;
  vs > 0
    ? t3(g, [X, yb, zf], [X, yb + h, zb], [X, yb + h, zf], dk(o.zed, 0.75))
    : t3(g, [X, yb, zf], [X, yb + h, zf], [X, yb + h, zb], dk(o.zed, 0.75));
  const Y = yb + h;
  if (o.tvar === 'pult') {
    const q: [V3, V3, V3, V3] = [
      [x - w / 2 - p, Y - 0.05, zf + p],
      [x + w / 2 + p, Y - 0.05, zf + p],
      [x + w / 2 + p, Y + hr * 0.4, zr2],
      [x - w / 2 - p, Y + hr * 0.4, zr2]
    ];
    q4(g, ...q, o.kr.c);
    na(0, 0, zf + p, () => pl(x - w / 2 - p, Y - 0.2, x + w / 2 + p, Y, 0, o.lem));
    return;
  }
  const P: V2[] =
    o.tvar === 'oblouk'
      ? oblouk(w + 2 * p, hr, -Math.min(0.5, hr / (w + 2 * p)), 6)
      : [
          [-w / 2 - p, 0],
          [0, hr],
          [w / 2 + p, 0]
        ];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = [P[i], P[i + 1]],
      zz = (v: V2) => zf - (h + v[1]) / T,
      c = od(o.kr.c, 0.06);
    q4(
      g,
      [x + a[0], Y + a[1], zf + p],
      [x + b[0], Y + b[1], zf + p],
      [x + b[0], Y + b[1], zz(b)],
      [x + a[0], Y + a[1], zz(a)],
      dk(c, 1.06),
      undefined,
      dk(c, 0.85),
      undefined
    );
    t3(g, [x, Y, zf + 0.01], [x + b[0], Y + b[1], zf + 0.01], [x + a[0], Y + a[1], zf + 0.01], o.zed);
    q4(
      g,
      [x + a[0], Y + a[1] - 0.14, zf + p + 0.01],
      [x + b[0], Y + b[1] - 0.14, zf + p + 0.01],
      [x + b[0], Y + b[1] + 0.04, zf + p + 0.01],
      [x + a[0], Y + a[1] + 0.04, zf + p + 0.01],
      o.lem
    );
  }
  if (zima)
    trub(
      P.map(([a, b]): V3 => [x + a, Y + b + 0.05, zf + p]),
      0.07,
      '#b9c5ce',
      4
    );
}
// ——— co stojí na střeše ———
/** Zděný komín s hlavou; kour = jak moc se z něj kouří. */
function komin(x: number, y: number, z: number, h: number, c: Cl, o: { w?: number; d?: number; hlava?: Cl; kour?: number; pruh?: Cl } = {}) {
  const w = (o.w ?? 0.7) / 2,
    d = (o.d ?? 0.6) / 2,
    n = Math.max(2, Math.round(h / 0.42));
  for (let i = 0; i < n; i++)
    kr(
      x - w,
      y + (h * i) / n,
      x + w,
      y + (h * (i + 1)) / n - 0.015,
      z - d,
      z + d,
      od(o.pruh !== undefined && i === n - 2 ? o.pruh : c, 0.1),
      c,
      0.86
    );
  kr(x - w - 0.09, y + h, x + w + 0.09, y + h + 0.14, z - d - 0.09, z + d + 0.09, o.hlava ?? '#6b675d', '#1b1917');
  dym(x, y + h + 0.1, z, o.kour || 0.9, !!o.kour);
}
/** Ústí komína; `on` = kouří se z něj, když je doma někdo, kdo topí. */
const dym = (x: number, y: number, z: number, k: number, on = true) => void g.kour(x, y, z, k, on);
/** Větrací blok panelového domu. */
function vetrak(x: number, y: number, z: number, c: Cl, w = 1.5, h = 1.35) {
  kr(x - w / 2, y, x + w / 2, y + h, z - 0.4, z + 0.4, od(c, 0.08), '#8d8d88');
  na(x, y, z + 0.41, () => {
    for (let i = 0; i < 3; i++) pl(lp(-w / 2, w / 2, (i + 0.2) / 3), h - 0.5, lp(-w / 2, w / 2, (i + 0.8) / 3), h - 0.16, 0, '#15130f');
  });
  kr(x - w / 2 - 0.12, y + h, x + w / 2 + 0.12, y + h + 0.13, z - 0.52, z + 0.52, '#6b675d', '#8a877d');
}
/** Plechová větrací hlavice. */
function hlavice(x: number, y: number, z: number, h: number, c: Cl = '#7d7a70') {
  g.push().t(x, y, z);
  g.cyl(0.15, 0.17, h, hx(c), { seg: 6, open: true, e: -0.25 });
  g.at(0, h + 0.05, 0, g => g.cyl(0.02, 0.33, 0.22, hx(dk(c, 0.85)), { seg: 7, e: -0.25 }));
  g.pop();
}
/** Televizní anténa: tučná, ať ji filtr obrazu nesmaže. */
function antena(x: number, y: number, z: number, h: number, c: Cl = '#3f3b35') {
  const a = r.f(-0.5, 0.5),
    k = r.f(-0.08, 0.08),
    X = Math.cos(a),
    Z = Math.sin(a);
  trub(
    [
      [x, y, z],
      [x + k * h, y + h, z]
    ],
    0.045,
    c,
    4
  );
  for (let i = 0; i < 4; i++) {
    const L = 0.75 - i * 0.12,
      t = 1 - i * 0.1,
      q: V3 = [x + k * h * t, y + h * t - 0.06, z];
    trub(
      [
        [q[0] - X * L, q[1], q[2] - Z * L],
        [q[0] + X * L, q[1], q[2] + Z * L]
      ],
      0.035,
      c,
      3
    );
  }
}
/** Televizní talíř na trojnožce, kouká k jihu. */
function velkyTalir(x: number, y: number, z: number, R: number, c: Cl = '#a5a49b') {
  trub(
    [
      [x, y, z],
      [x, y + R * 0.9, z]
    ],
    0.07,
    '#4a463e',
    4
  );
  for (const a of [0.5, 2.6, 4.7])
    trub(
      [
        [x, y + R * 0.6, z],
        [x + Math.cos(a) * R * 0.6, y, z + Math.sin(a) * R * 0.6]
      ],
      0.04,
      '#4a463e',
      3
    );
  g.push()
    .t(x, y + R * 1.1, z)
    .ry(vs * 0.45)
    .rx(-0.75);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const P = (k: number, q: number, h: number): V3 => [Math.cos((k / n) * TAU) * R * q, Math.sin((k / n) * TAU) * R * q, h];
    q4(g, P(i, 0.55, 0.07 * R), P(i, 1, 0.3 * R), P(i + 1, 1, 0.3 * R), P(i + 1, 0.55, 0.07 * R), dk(c, 0.8), c, c, dk(c, 0.8), -0.2);
    t3(g, [0, 0, 0], P(i, 0.55, 0.07 * R), P(i + 1, 0.55, 0.07 * R), dk(c, 0.62), dk(c, 0.8), dk(c, 0.8), -0.2);
    q4(g, P(i, 1, 0.3 * R), P(i, 0.6, 0), P(i + 1, 0.6, 0), P(i + 1, 1, 0.3 * R), dk(c, 0.55));
  }
  for (const a of [0.6, 2.7, 4.8])
    trub(
      [
        [Math.cos(a) * R, Math.sin(a) * R, 0.3 * R],
        [0, 0, R * 0.95]
      ],
      0.03,
      '#4a463e',
      3
    );
  g.at(0, 0, R * 0.95, g => g.sph(0.1, '#3a3732', { seg: 5 }));
  g.pop();
}
/** Vodní nádrž na ocelových nohách. */
function nadrz(x: number, y: number, z: number, R: number, h: number, c: Cl, o: { nohy?: number; pas?: Cl; strecha?: Cl } = {}) {
  const n = o.nohy ?? 1.2;
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1]
  ])
    trub(
      [
        [x + a * R * 0.75, y, z + b * R * 0.75],
        [x + a * R * 0.62, y + n, z + b * R * 0.62]
      ],
      0.07,
      '#4a4038',
      4
    );
  for (const s of [-1, 1])
    trub(
      [
        [x - s * R * 0.72, y + 0.1, z + R * 0.72],
        [x + s * R * 0.64, y + n, z + R * 0.64]
      ],
      0.035,
      '#4a4038',
      3
    );
  g.push().t(x, y + n, z);
  g.lathe(
    [
      [R, 0],
      [R, h * 0.3],
      [R * 1.015, h * 0.3],
      [R * 1.015, h * 0.38],
      [R, h * 0.38],
      [R, h]
    ],
    hx(c),
    { seg: 12, e: -0.15 },
    true
  );
  if (o.pas !== undefined) g.at(0, h * 0.5, 0, g => g.cyl(R * 1.02, R * 1.02, h * 0.2, hx(o.pas!), { seg: 12, open: true, ao: 0 }));
  g.at(0, h, 0, g => g.cyl(0.06, R * 1.08, h * 0.28, hx(o.strecha ?? dk(c, 0.8)), { seg: 12 }));
  g.pop();
  na(x, y, z + R + 0.03, () => {
    for (const s of [-0.18, 0.18]) pl(s - 0.03, 0, s + 0.03, n + h, 0, '#3a332c');
    for (let q = 0.2; q < n + h; q += 0.34) pl(-0.18, q, 0.18, q + 0.05, 0.004, '#3a332c');
  });
}
/** Holubník z prken a pletiva s holuby kolem. */
function holubnik(x: number, y: number, z: number, c: Cl) {
  const w = 1.1,
    h = 1.5;
  kr(x - w, y + 0.45, x + w, y + h, z - 0.7, z + 0.7, od(c, 0.1), '#7a766a');
  for (const a of [-1, 1])
    for (const b of [-1, 1]) kr(x + a * (w - 0.1) - 0.06, y, x + a * (w - 0.1) + 0.06, y + 0.45, z + b * 0.6 - 0.06, z + b * 0.6 + 0.06, '#5d4a34');
  na(x, y, z + 0.71, () => {
    pl(-w + 0.1, 0.55, 0.1, 1.38, 0, '#1a1815');
    for (let i = 0; i < 6; i++) pl(-w + 0.1 + i * 0.2, 0.55, -w + 0.15 + i * 0.2, 1.38, 0.01, '#8a8778');
    for (let i = 0; i < 3; i++) kruh(0.4 + (i % 2) * 0.35, 0.75 + i * 0.22, 0.09, 0.01, '#14110e', 6);
    kb(-w, 0.45, w, 0.52, 0, 0.35, '#6d5a40');
  });
  // stříška z vlnitého plechu
  q4(
    g,
    [x - w - 0.15, y + h, z + 0.95],
    [x + w + 0.15, y + h, z + 0.95],
    [x + w + 0.15, y + h + 0.42, z - 0.85],
    [x - w - 0.15, y + h + 0.42, z - 0.85],
    '#6f5a48',
    undefined,
    '#7d6a58'
  );
  na(0, 0, z + 0.95, () => pl(x - w - 0.15, y + h - 0.1, x + w + 0.15, y + h, 0, '#55483a'));
  for (let i = 0; i < 4; i++) holub(x + r.f(-1.2, 1.2), y + (i < 2 ? h + 0.2 : 0.02), z + (i < 2 ? 0.2 : 1.2));
}
/** Holub: tělo, hlava, ocas. */
function holub(x: number, y: number, z: number) {
  const c = r.pick(['#7d8894', '#6a7480', '#a8a49a', '#5a5550', '#c4c0b6']),
    s = r.ch(0.5) ? 1 : -1;
  t3(
    g,
    [x - s * 0.24, y + 0.16, z],
    s > 0 ? [x + 0.02, y, z + 0.08] : [x + 0.12, y + 0.22, z + 0.05],
    s > 0 ? [x + 0.12, y + 0.22, z + 0.05] : [x - 0.02, y, z + 0.08],
    c
  );
  kos(x + s * 0.13, y + 0.26, 0.13, 0.14, z + 0.06, dk(c, 0.7));
  t3(g, [x - s * 0.24, y + 0.16, z], [x + s * 0.12, y + 0.22, z + 0.05], [x + s * 0.05, y + 0.2, z - 0.12], dk(c, 1.2));
}
/** Hnízdo z pytlů s prkennou stříškou: někdo tu hlídal. */
function hlidka(x: number, y: number, z: number) {
  na(x, y, z, () => pytle(-1.1, 1.1, 0, 4, 0));
  bokPytle(x + vs * 1.1, y, z - 1.5, z);
  for (const a of [-1, 1])
    for (const b of [0, 1]) kr(x + a * 1.0 - 0.05, y, x + a * 1.0 + 0.05, y + 1.9 - b * 0.2, z - 0.1 - b * 1.4, z - b * 1.4, '#5a4a34');
  q4(
    g,
    [x - 1.3, y + 1.9, z + 0.25],
    [x + 1.3, y + 1.9, z + 0.25],
    [x + 1.3, y + 1.66, z - 1.7],
    [x - 1.3, y + 1.66, z - 1.7],
    '#5f6b4c',
    undefined,
    '#4c573d'
  );
  na(0, 0, z + 0.25, () => pl(x - 1.3, y + 1.72, x + 1.3, y + 1.9, 0, '#48533a'));
}
const bokPytle = (x: number, y: number, z0: number, z1: number) => {
  const v = vs;
  g.push();
  v > 0 ? g.t(x - 0.24, y, z1).ry(PI / 2) : g.t(x + 0.24, y, z0).ry(-PI / 2);
  vs = -v;
  pytle(0, z1 - z0, 0, 4, 0);
  vs = v;
  g.pop();
};
/** Skleník ze starých oken. */
function sklenik(x: number, y: number, z: number, L = 3) {
  const w = 0.95,
    h = 0.85,
    c = '#b9b4a2';
  kr(x - L / 2, y, x + L / 2, y + 0.4, z - w, z + w, '#6d5a42', '#3d3222');
  for (let i = 0; i < 12; i++) {
    const a = x + r.f(-L / 2 + 0.2, L / 2 - 0.2),
      b = z + r.f(-0.6, 0.7);
    t3(g, [a - 0.2, y + 0.4, b], [a + 0.2, y + 0.4, b], [a, y + r.f(0.75, 1.1), b], '#4d6a34', '#3c5528', '#6d8a42');
  }
  const n = Math.round(L / 0.75);
  for (let i = 0; i <= n; i++) {
    const u = x - L / 2 + (L * i) / n;
    trub(
      [
        [u, y + 0.4, z + w],
        [u, y + 0.4 + h * 0.5, z + w],
        [u, y + 0.5 + h, z],
        [u, y + 0.4 + h * 0.5, z - w]
      ],
      0.045,
      c,
      4
    );
  }
  for (const [a, b] of [
    [0.4 + h * 0.5, w],
    [0.5 + h, 0]
  ])
    trub(
      [
        [x - L / 2, y + a, z + b],
        [x + L / 2, y + a, z + b]
      ],
      0.045,
      c,
      4
    );
  for (let i = 0; i < n; i++)
    if (r.ch(0.5)) {
      const u = x - L / 2 + (L * i) / n;
      q4(
        g,
        [u, y + 0.4 + h * 0.5, z + w],
        [u + L / n, y + 0.4 + h * 0.5, z + w],
        [u + L / n, y + 0.5 + h, z],
        [u, y + 0.5 + h, z],
        '#46606a',
        undefined,
        '#7d98a2',
        undefined,
        -0.9
      );
    }
}
/** Šňůry s prádlem mezi kůly na střeše. */
function susak(x: number, y: number, z: number, L: number, vitr = 0.25) {
  for (const s of [-1, 1]) {
    kr(x + (s * L) / 2 - 0.05, y, x + (s * L) / 2 + 0.05, y + 1.9, z - 0.05, z + 0.05, '#5a5046');
    kr(x + (s * L) / 2 - 0.05, y + 1.8, x + (s * L) / 2 + 0.05, y + 1.9, z - 0.55, z + 0.55, '#5a5046');
  }
  for (const q of [-0.45, 0.45]) pradlo(x - L / 2 + 0.1, x + L / 2 - 0.1, y + 1.85, z + q, vitr);
}
/** Lůžko na střeše: rošt se zábradlím, koberec, polštáře, stříška z rákosu. */
function topcan(x: number, y: number, z: number, c: Cl, strecha = true) {
  const w = 1.25,
    d = 0.95;
  kr(x - w, y + 0.35, x + w, y + 0.5, z - d, z + d, '#6d5034', '#7d5e3e');
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      kr(
        x + a * (w - 0.07) - 0.07,
        y,
        x + a * (w - 0.07) + 0.07,
        y + (strecha ? 2.3 : 1.05),
        z + b * (d - 0.07) - 0.07,
        z + b * (d - 0.07) + 0.07,
        '#5a4028'
      );
  for (const q of [0.75, 1.0]) kr(x - w, y + q, x + w, y + q + 0.06, z - d, z - d + 0.06, '#6d5034');
  for (const q of [0.75, 1.0]) kr(x - vs * w - 0.03, y + q, x - vs * w + 0.03, y + q + 0.06, z - d, z + d, '#6d5034');
  const u = (a: number, b: number, a1: number, b1: number, h: number, cc: Cl) =>
    q4(g, [x + a, y + h, z + b1], [x + a1, y + h, z + b1], [x + a1, y + h, z + b], [x + a, y + h, z + b], cc);
  u(-w + 0.12, -d + 0.12, w - 0.12, d - 0.08, 0.52, c);
  u(-w + 0.24, -d + 0.24, w - 0.24, d - 0.2, 0.53, '#c2a260');
  u(-w + 0.34, -d + 0.34, w - 0.34, d - 0.3, 0.54, dk(c, 0.8));
  for (const a of [-0.7, 0, 0.7])
    kr(x + a - 0.28, y + 0.54, x + a + 0.28, y + 0.72, z - d + 0.12, z - d + 0.42, r.pick(['#8a3440', '#2f6a78', '#a8762c', '#5a3a66']));
  if (strecha) {
    q4(
      g,
      [x - w - 0.2, y + 2.25, z + d + 0.25],
      [x + w + 0.2, y + 2.25, z + d + 0.25],
      [x + w + 0.2, y + 2.55, z - d - 0.2],
      [x - w - 0.2, y + 2.55, z - d - 0.2],
      '#9a8250',
      undefined,
      '#ab935e'
    );
    na(0, 0, z + d + 0.25, () => krajka(x - w - 0.2, x + w + 0.2, y + 2.26, -0.16, 0.2, 0, '#8a7040'));
  }
}
/** Sudy na dešťovou vodu a bedny. */
function kramy(x: number, y: number, z: number) {
  g.at(x, y, z, g => g.cyl(0.3, 0.3, 0.85, hx(od(r.pick(['#4d6a78', '#7a4a30', '#5d6a48']), 0.15)), { seg: 8, top: '#1f2a30' }));
  kr(x + 0.5, y, x + 1.3, y + 0.6, z - 0.3, z + 0.35, od('#6d5638', 0.2), '#7f6846');
  if (r.ch(0.5)) kr(x + 0.6, y + 0.6, x + 1.1, y + 1, z - 0.2, z + 0.25, od('#59665a', 0.2));
}
/** Plochá střecha s atikou; tvar atiky dělá siluetu. */
interface PLO {
  c: Cl;
  h?: number;
  /** oplechování */ t?: Cl;
  /** lepenka nebo hlína */ deck?: Cl;
  tvar?: 'rovna' | 'cimburi' | 'vlna' | 'zuby' | 'stupne';
  c2?: Cl;
  /** zakončit atikou i levý a pravý konec */ kon?: [boolean, boolean];
  bezLedu?: boolean;
}
function plocha(x0: number, x1: number, z0: number, z1: number, y: number, o: PLO) {
  const h = o.h ?? 0.6,
    t = 0.26,
    tc = o.t ?? '#8f9290',
    [ka, kb2] = o.kon ?? [true, true],
    dc = o.deck ?? '#4f4d48',
    n = Math.max(1, Math.round((x1 - x0) / 5));
  for (let i = 0; i < n; i++)
    q4(
      g,
      [lp(x0, x1, i / n), y + 0.05, z1],
      [lp(x0, x1, (i + 1) / n), y + 0.05, z1],
      [lp(x0, x1, (i + 1) / n), y + 0.05, z0],
      [lp(x0, x1, i / n), y + 0.05, z0],
      od(dc, 0.12)
    );
  // spodní plocha pro stín a záplaty lepenky
  q4(g, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], '#222');
  for (let i = 0; i < n * 2; i++) {
    const a = r.f(x0 + 0.5, x1 - 2.5),
      b = r.f(z0 + 0.5, z1 - 2);
    q4(
      g,
      [a, y + 0.06, b + r.f(0.6, 1.4)],
      [a + r.f(1, 2), y + 0.06, b + r.f(0.6, 1.4)],
      [a + r.f(1, 2), y + 0.06, b],
      [a, y + 0.06, b],
      dk(dc, r.f(0.6, 1.25))
    );
  }
  const at = (u0: number, u1: number, f: (a: number, b: number, h: number) => void) => {
    const L = u1 - u0;
    if (o.tvar === 'cimburi') {
      f(u0, u1, h * 0.55);
      const m = Math.max(2, Math.round(L / 1.5)),
        W = L / m;
      for (let i = 0; i < m; i++) f(u0 + (i + 0.2) * W, u0 + (i + 0.8) * W, h * 1.45);
    } else if (o.tvar === 'zuby') {
      const m = Math.max(2, Math.round(L / 1.1));
      f(u0, u1, h * 0.7);
      for (let i = 0; i < m; i++) f(u0 + ((i + 0.28) * L) / m, u0 + ((i + 0.72) * L) / m, h * 1.15);
    } else if (o.tvar === 'stupne') {
      const m = (u0 + u1) / 2;
      f(u0, u1, h);
      for (const [w, k] of [
        [0.3, 1.7],
        [0.16, 2.3]
      ])
        f(m - L * w * 0.5, m + L * w * 0.5, h * k);
    } else f(u0, u1, h);
  };
  if (o.tvar === 'vlna') {
    // oblá vlna z plechu: průčelí i konce
    const vlna = (L: number) => {
      const m = Math.max(6, Math.round(L / 0.7)),
        k = Math.max(1, Math.round(L / 5.4)),
        Y = (i: number) => y + h * (0.82 + 0.5 * Math.sin((i / m) * k * TAU - PI / 2));
      for (let i = 0; i < m; i++) {
        const a = (L * i) / m,
          b = (L * (i + 1)) / m,
          p = Y(i),
          q = Y(i + 1);
        q4(g, [a, y - 0.02, 0.05], [b, y - 0.02, 0.05], [b, q, 0.05], [a, p, 0.05], dk(o.c, 0.86), undefined, o.c);
        q4(g, [a, p - 0.16, 0.07], [b, q - 0.16, 0.07], [b, q + 0.02, 0.07], [a, p + 0.02, 0.07], tc);
        q4(g, [a, p + 0.02, 0.07], [b, q + 0.02, 0.07], [b, q + 0.02, -t], [a, p + 0.02, -t], tc);
        q4(g, [b, y, -t], [a, y, -t], [a, p, -t], [b, q, -t], dk(o.c, 0.8));
      }
    };
    na(x0, 0, z1, () => vlna(x1 - x0));
    kr(x0, y - 0.02, x1, y + h * 0.8, z0 - 0.05, z0 + t, o.c, tc, 0.9);
    for (const [je, x, s] of [
      [ka, x0, -1],
      [kb2, x1, 1]
    ] as const)
      if (je)
        s === vs
          ? naStit(x, z0, z1, () => vlna(z1 - z0))
          : kr(Math.min(x, x - s * t), y - 0.02, Math.max(x, x - s * t), y + h * 0.8, z0, z1, o.c, tc, 0.9);
    return;
  }
  at(x0, x1, (a, b, H) => {
    kr(a, y - 0.02, b, y + H, z1 - t, z1 + 0.05, o.c, tc, 0.9);
    if (o.tvar === undefined || o.tvar === 'rovna')
      na(0, 0, z1 + 0.05, () => kb(a - 0.04, y + H - 0.02, b + 0.04, y + H + 0.08, -t - 0.08, 0.07, tc, { s: false }));
  });
  kr(x0, y - 0.02, x1, y + h * 0.9, z0 - 0.05, z0 + t, o.c, tc, 0.9);
  if (ka) at(z0, z1, (a, b, H) => kr(x0 - 0.05, y - 0.02, x0 + t, y + H, a, b, o.c, tc, 0.9));
  if (kb2) at(z0, z1, (a, b, H) => kr(x1 - t, y - 0.02, x1 + 0.05, y + H, a, b, o.c, tc, 0.9));
  if (zima) {
    const H = y + h * (o.tvar === 'cimburi' ? 0.55 : o.tvar === 'zuby' ? 0.7 : 1);
    na(0, 0, z1 + 0.05, () => (previs(x0, x1, H + 0.06, 0, 0.17), o.bezLedu || ledy(x0, x1, H - 0.03, 0.09, 1.5)));
    if (vs > 0 ? kb2 : ka)
      naStit(vs > 0 ? x1 + 0.05 : x0 - 0.05, z0, z1, () => (previs(0, z1 - z0, H + 0.06, 0, 0.17), ledy(0, z1 - z0, H - 0.03, 0.09, 1.4)));
  }
}
/** Hranol se čtyřmi stěnami jako věžička: f kreslí na průčelí a na štít (šířka, výška). */
function vezik(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, c: Cl, f?: (w: number, h: number, stit: boolean) => void) {
  kr(x0, y0, x1, y1, z0, z1, c, c, 0.92);
  if (!f) return;
  na(x0, y0, z1, () => f(x1 - x0, y1 - y0, false));
  naStit(vs > 0 ? x1 : x0, z0, z1, () => na(0, y0, 0, () => f(z1 - z0, y1 - y0, true)));
}
/** Hodiny na zdi. */
function hodiny(x: number, y: number, R: number, z: number, c: Cl = '#cfc8b4') {
  kruh(x, y, R * 1.16, z, '#4a4338', 14);
  kruh(x, y, R, z + 0.02, zive ? '#c9a868' : c, 14, R, zive ? '#ecd49a' : c, zive ? 0.2 : 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    cara(
      x + Math.cos(a) * R * 0.76,
      y + Math.sin(a) * R * 0.76,
      x + Math.cos(a) * R * 0.92,
      y + Math.sin(a) * R * 0.92,
      R * 0.09,
      z + 0.03,
      '#2a2622'
    );
  }
  const h = r.f(0, TAU),
    m = r.f(0, TAU);
  cara(x, y, x + Math.cos(h) * R * 0.5, y + Math.sin(h) * R * 0.5, R * 0.13, z + 0.04, '#1c1917');
  cara(x, y, x + Math.cos(m) * R * 0.76, y + Math.sin(m) * R * 0.76, R * 0.09, z + 0.045, '#1c1917');
}
/** Tyč s koulí a praporkem nebo korouhvičkou. */
function spice(x: number, y: number, z: number, h: number, c: Cl, typ: 'hvezda' | 'kohout' | 'koule' | 'lod' = 'koule') {
  trub(
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.05,
    c,
    4
  );
  g.at(x, y + h * 0.45, z, g => g.sph(0.14, hx(c), { seg: 6, e: -0.4 }));
  g.push()
    .t(x, y + h, z)
    .ry(vs * PI * 0.25);
  if (typ === 'hvezda') {
    const R = 0.55,
      P: V2[] = Array.from({ length: 10 }, (_, i) => [
        Math.cos(PI / 2 + (i * PI) / 5) * R * (i % 2 ? 0.42 : 1),
        0.3 + Math.sin(PI / 2 + (i * PI) / 5) * R * (i % 2 ? 0.42 : 1)
      ]);
    for (let i = 0; i < 10; i++)
      t3(
        g,
        [0, 0.3, 0.12],
        [P[i][0], P[i][1], 0],
        [P[(i + 1) % 10][0], P[(i + 1) % 10][1], 0],
        c,
        dk(c, i % 2 ? 0.7 : 1.1),
        dk(c, i % 2 ? 0.7 : 1.1),
        zive ? 0.4 : -0.4
      );
  } else if (typ === 'kohout') {
    mn(
      [
        [-0.5, 0.1],
        [0.1, 0],
        [0.34, 0.2],
        [0.36, 0.5],
        [0.2, 0.52],
        [0.06, 0.26],
        [-0.34, 0.5]
      ].slice(0, 5) as V2[],
      0,
      c
    );
    mn(
      [
        [-0.55, 0.62],
        [-0.5, 0.1],
        [-0.1, 0.06]
      ] as V2[],
      0,
      dk(c, 0.8)
    );
  } else if (typ === 'lod') {
    mn(
      [
        [-0.5, 0.12],
        [-0.3, -0.06],
        [0.34, -0.06],
        [0.55, 0.14]
      ],
      0,
      c
    );
    mn(
      [
        [-0.02, 0.16],
        [0.42, 0.2],
        [0.02, 0.74]
      ],
      0.01,
      dk(c, 1.3)
    );
    mn(
      [
        [-0.38, 0.2],
        [-0.08, 0.16],
        [-0.06, 0.62]
      ],
      0.01,
      dk(c, 1.2)
    );
  }
  g.pop();
}

// ═════════════ obrazy z kachlů ═════════════
// x −1..1 zleva doprava, y nahoru ve stejném měřítku (střed 0).
const bila = '#d8dcd6';
const slunecnice = (x: number, y: number, R: number, stonek: number): Tvar[] => [
  { c: '#4d6b34', k: [x, y, x + 0.04, stonek, 0.045] },
  { c: '#5d7a3a', e: [x + 0.12, lp(y, stonek, 0.55), 0.13, 0.06, 0.5] },
  { c: '#5d7a3a', e: [x - 0.1, lp(y, stonek, 0.7), 0.13, 0.06, -0.5] },
  { c: '#d79a26', e: [x, y, R, R] },
  paprsky(x, y, R * 0.8, R * 1.35, 9, '#e0ae3a'),
  { c: '#4a2e1a', e: [x, y, R * 0.52, R * 0.52] }
];
const jedle = (x: number, y: number, h: number, c: Cl): Tvar[] =>
  [0, 1, 2].map(i => ({
    c,
    p: [
      [x - h * (0.3 - i * 0.07), y + h * i * 0.26],
      [x + h * (0.3 - i * 0.07), y + h * i * 0.26],
      [x, y + h * (0.48 + i * 0.26)]
    ] as V2[]
  }));
const racek = (x: number, y: number, s: number, c: Cl = bila): Tvar[] => [
  { c, k: [x, y, x - s, y + s * 0.42, s * 0.16, s * 0.05] },
  { c, k: [x, y, x + s, y + s * 0.5, s * 0.16, s * 0.05] },
  { c, e: [x, y - s * 0.05, s * 0.2, s * 0.13] }
];
const MOZA: Record<string, Obraz[]> = {
  sever: [
    {
      // lední medvěd pod polární září
      poz: (x, y) => {
        const v = y - 0.22 * Math.sin(x * 2.6 + 0.6);
        if (y < -0.72 + 0.06 * Math.sin(x * 7)) return y < -0.95 ? '#8fb0c0' : '#c3d3d9';
        if (v > 0.35 && v < 0.55) return '#4f9c78';
        if (v > 0.55 && v < 0.72) return '#6cc09a';
        if (v > 0.72 && v < 0.86) return '#4c8a92';
        if (v > 0.98 && v < 1.12) return '#6a5a92';
        return y > 0.1 && Math.sin(x * 37 + 1) * Math.cos(y * 29) > 0.93 ? '#d8d4b4' : y > 0.3 ? '#1e3350' : '#27466a';
      },
      t: [
        { c: '#b8c3c4', k: [-0.42, -0.4, -0.36, -0.82, 0.14, 0.09] },
        { c: '#b8c3c4', k: [0.34, -0.4, 0.3, -0.84, 0.13, 0.09] },
        { c: bila, e: [0, -0.32, 0.5, 0.27] },
        { c: bila, e: [-0.36, -0.3, 0.26, 0.27] },
        { c: bila, k: [-0.5, -0.4, -0.56, -0.84, 0.15, 0.1] },
        { c: bila, k: [0.18, -0.45, 0.14, -0.86, 0.13, 0.1] },
        { c: bila, k: [0.36, -0.2, 0.62, -0.02, 0.2, 0.14] },
        { c: bila, e: [0.66, 0.01, 0.17, 0.13] },
        { c: bila, k: [0.7, -0.01, 0.86, -0.06, 0.1, 0.07] },
        { c: bila, e: [0.57, 0.15, 0.06, 0.06] },
        { c: '#22282c', e: [0.91, -0.05, 0.05, 0.05] },
        { c: '#22282c', e: [0.73, 0.05, 0.035, 0.035] }
      ]
    },
    {
      // ledoborec
      poz: (x, y) =>
        y < -0.5
          ? Math.floor((y + 3) * 6 + Math.sin(x * 5)) % 2
            ? '#2f5f78'
            : '#3f7690'
          : Math.hypot(x - 0.45, y - 0.55) < 0.3
            ? '#d99a48'
            : y > 0.75
              ? '#28456a'
              : y > 0.3
                ? '#3f6d88'
                : '#6f9aa4',
      t: [
        paprsky(0.45, 0.55, 0.34, 0.6, 10, '#c9844a'),
        {
          c: '#22262a',
          p: [
            [-0.8, -0.32],
            [0.86, -0.2],
            [0.55, -0.72],
            [-0.68, -0.72]
          ]
        },
        {
          c: '#a8392a',
          p: [
            [-0.74, -0.52],
            [0.7, -0.48],
            [0.55, -0.74],
            [-0.68, -0.74]
          ]
        },
        {
          c: '#cfcab8',
          p: [
            [-0.62, -0.3],
            [0.28, -0.26],
            [0.28, -0.04],
            [-0.62, -0.04]
          ]
        },
        {
          c: '#cfcab8',
          p: [
            [-0.45, -0.04],
            [0.16, -0.04],
            [0.16, 0.2],
            [-0.45, 0.2]
          ]
        },
        {
          c: '#2b3a44',
          p: [
            [-0.38, 0.05],
            [0.1, 0.05],
            [0.1, 0.13],
            [-0.38, 0.13]
          ]
        },
        {
          c: '#a8392a',
          p: [
            [-0.34, 0.2],
            [-0.12, 0.2],
            [-0.12, 0.52],
            [-0.34, 0.52]
          ]
        },
        {
          c: '#22262a',
          p: [
            [-0.34, 0.42],
            [-0.12, 0.42],
            [-0.12, 0.52],
            [-0.34, 0.52]
          ]
        },
        { c: '#3a3f42', k: [0.08, 0.2, 0.08, 0.72, 0.035] },
        {
          c: bila,
          p: [
            [-1, -0.78],
            [-0.45, -0.72],
            [-0.2, -0.95],
            [-0.9, -1.05]
          ]
        },
        {
          c: bila,
          p: [
            [0.1, -0.88],
            [0.62, -0.72],
            [1, -0.82],
            [0.7, -1.08],
            [0.2, -1.05]
          ]
        }
      ]
    }
  ],
  stred: [
    {
      // slunce nad městem a klasy
      poz: (x, y) => (y > 0.1 ? '#b98a4a' : y > -0.35 ? '#9c6a3c' : '#5d5a3a'),
      t: [
        paprsky(0, -0.15, 0.4, 1.9, 14, '#d0a45c'),
        { c: '#c2512e', e: [0, -0.15, 0.42, 0.42] },
        {
          c: '#8c4a34',
          p: [
            [-1, -0.5],
            [-1, 0.05],
            [-0.72, 0.05],
            [-0.72, 0.3],
            [-0.5, 0.3],
            [-0.5, -0.1],
            [-0.25, -0.1],
            [-0.25, -0.5]
          ]
        },
        {
          c: '#5a4a48',
          p: [
            [0.2, -0.5],
            [0.2, 0.12],
            [0.34, 0.12],
            [0.34, 0.42],
            [0.42, 0.62],
            [0.5, 0.42],
            [0.5, 0.12],
            [0.66, 0.12],
            [0.66, -0.12],
            [1, -0.12],
            [1, -0.5]
          ]
        },
        ...[-0.78, -0.45, -0.12, 0.2, 0.52, 0.84].flatMap((x, i): Tvar[] => [
          { c: '#d2a845', k: [x, -1.1, x + 0.06, -0.62, 0.03] },
          { c: '#e0bc5e', e: [x + 0.08, -0.52 - (i % 2) * 0.08, 0.075, 0.17, -0.2] }
        ])
      ]
    },
    {
      // raketa mezi oběžnými drahami
      poz: (x, y) => (Math.sin(x * 31 + 2) * Math.cos(y * 27 + 1) > 0.94 ? '#d9cfa4' : y > 0.4 ? '#233a58' : y > -0.3 ? '#2f4f70' : '#41677f'),
      t: [
        { c: '#b98a3c', f: (x, y) => Math.abs(Math.hypot((x * 0.8 + y * 0.6) / 0.95, (-x * 0.6 + y * 0.8) / 0.4) - 1) < 0.1 },
        { c: '#8a4a34', e: [-0.55, 0.72, 0.2, 0.2] },
        { c: '#c9824a', e: [-0.55, 0.72, 0.13, 0.13] },
        {
          c: '#d8d0b6',
          p: [
            [-0.17, -0.45],
            [0.17, -0.45],
            [0.19, 0.25],
            [0.1, 0.6],
            [0, 0.82],
            [-0.1, 0.6],
            [-0.19, 0.25]
          ]
        },
        {
          c: '#b03a28',
          p: [
            [-0.13, 0.52],
            [0.13, 0.52],
            [0, 0.86]
          ]
        },
        {
          c: '#b03a28',
          p: [
            [-0.17, -0.12],
            [-0.42, -0.55],
            [-0.17, -0.45]
          ]
        },
        {
          c: '#b03a28',
          p: [
            [0.17, -0.12],
            [0.42, -0.55],
            [0.17, -0.45]
          ]
        },
        { c: '#28465e', e: [0, 0.24, 0.09, 0.09] },
        {
          c: '#dd8a34',
          p: [
            [-0.15, -0.48],
            [0.15, -0.48],
            [0, -1.05]
          ]
        },
        {
          c: '#ecc668',
          p: [
            [-0.07, -0.48],
            [0.07, -0.48],
            [0, -0.82]
          ]
        }
      ]
    }
  ],
  povolzi: [
    {
      // jeseter pod parníkem
      poz: (x, y) =>
        y < 0.05 + 0.04 * Math.sin(x * 9)
          ? Math.floor(y * 9 + Math.sin(x * 6) * 0.7 + 90) % 2
            ? '#2f6a7c'
            : '#26566a'
          : y > 0.62
            ? '#c78c4a'
            : '#d3a866',
      t: [
        { c: '#c4512e', e: [-0.5, 0.62, 0.2, 0.2] },
        {
          c: '#d9d2bd',
          p: [
            [-0.55, 0.06],
            [0.72, 0.06],
            [0.86, 0.22],
            [-0.66, 0.22]
          ]
        },
        {
          c: '#d9d2bd',
          p: [
            [-0.4, 0.22],
            [0.52, 0.22],
            [0.52, 0.4],
            [-0.4, 0.4]
          ]
        },
        {
          c: '#8a3a2a',
          p: [
            [-0.4, 0.29],
            [0.52, 0.29],
            [0.52, 0.34],
            [-0.4, 0.34]
          ]
        },
        {
          c: '#2a2a2a',
          p: [
            [0, 0.4],
            [0.14, 0.4],
            [0.14, 0.72],
            [0, 0.72]
          ]
        },
        { c: '#8a8a86', e: [0.3, 0.82, 0.2, 0.09] },
        { c: '#8a8a86', e: [0.62, 0.92, 0.18, 0.08] },
        { c: '#8a9a94', e: [0, -0.48, 0.62, 0.17, 0.06] },
        { c: '#b9c0b2', e: [0.02, -0.54, 0.5, 0.09, 0.06] },
        { c: '#8a9a94', k: [0.5, -0.44, 0.95, -0.36, 0.1, 0.03] },
        {
          c: '#8a9a94',
          p: [
            [-0.5, -0.5],
            [-0.95, -0.22],
            [-0.8, -0.52],
            [-0.92, -0.78]
          ]
        },
        {
          c: '#6d7d78',
          p: [
            [-0.2, -0.34],
            [0.02, -0.33],
            [-0.18, -0.16]
          ]
        },
        { c: '#d8b45a', f: (x, y) => Math.abs(y + 0.42 - x * 0.06) < 0.035 && Math.abs(x) < 0.55 && Math.floor(x * 11 + 40) % 2 === 0 },
        { c: '#1e2426', e: [0.58, -0.4, 0.035, 0.035] }
      ]
    },
    {
      // snop
      poz: (x, y) => (y < -0.7 ? '#7a4a2e' : Math.floor((Math.atan2(y + 0.2, x) / PI + 2) * 9) % 2 ? '#b8452e' : '#c86a3a'),
      t: [
        ...[-0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62].flatMap((a): Tvar[] => [
          { c: '#d8a83c', k: [a * 0.25, -0.35, a, 0.45 - Math.abs(a) * 0.35, 0.05] },
          { c: '#ecc866', e: [a * 1.12, 0.6 - Math.abs(a) * 0.45, 0.09, 0.22, -a * 0.9] },
          { c: '#c89430', k: [a * 0.25, -0.35, a * 0.7, -0.95, 0.07] }
        ]),
        {
          c: '#2f5a78',
          p: [
            [-0.24, -0.45],
            [0.24, -0.45],
            [0.24, -0.27],
            [-0.24, -0.27]
          ]
        }
      ]
    }
  ],
  ural: [
    {
      // ještěrka na malachitu
      poz: (x, y) => {
        const d = Math.hypot(x + 0.3, y - 0.4) * 5 + Math.sin(x * 4) * 0.6;
        return ['#1f5a48', '#2f7a5e', '#4a9a78', '#266a52'][Math.floor(d) % 4];
      },
      t: [
        ...[
          [-0.62, 0.55, 0.32],
          [-0.3, 0.75, 0.44],
          [0.02, 0.6, 0.3]
        ].flatMap(([x, y, h]): Tvar[] => [
          {
            c: '#8fb8c4',
            p: [
              [x - 0.12, y - h],
              [x + 0.12, y - h],
              [x + 0.1, y],
              [x, y + 0.16],
              [x - 0.1, y]
            ]
          },
          {
            c: '#c4dde0',
            p: [
              [x - 0.03, y - h],
              [x + 0.12, y - h],
              [x + 0.1, y],
              [x, y + 0.16]
            ]
          }
        ]),
        { c: '#d2a53a', k: [-0.1, -0.35, 0.34, 0.02, 0.17, 0.14] },
        { c: '#d2a53a', k: [0.34, 0.02, 0.6, 0.3, 0.13, 0.12] },
        { c: '#d2a53a', k: [-0.1, -0.35, -0.5, -0.55, 0.15, 0.08] },
        { c: '#d2a53a', k: [-0.5, -0.55, -0.75, -0.85, 0.08, 0.04] },
        { c: '#d2a53a', k: [-0.75, -0.85, -0.35, -0.98, 0.05, 0.03] },
        { c: '#d2a53a', k: [0.1, -0.2, 0.42, -0.42, 0.07, 0.05] },
        { c: '#d2a53a', k: [0.3, 0, 0.02, 0.26, 0.07, 0.05] },
        { c: '#d2a53a', k: [-0.28, -0.42, -0.1, -0.78, 0.07, 0.05] },
        {
          c: '#e8d070',
          p: [
            [0.46, 0.32],
            [0.54, 0.46],
            [0.62, 0.36],
            [0.72, 0.46],
            [0.72, 0.28]
          ]
        },
        { c: '#8a3a22', f: (x, y) => Math.abs(y - x * 0.85 + 0.27) < 0.045 && x > -0.4 && x < 0.55 && Math.floor(x * 12 + 40) % 2 === 0 }
      ]
    },
    {
      // proud oceli
      poz: (x, y) => (y > 0.3 ? '#2b2a30' : y > -0.45 ? '#3a3238' : '#4a2e28'),
      t: [
        paprsky(0.12, -0.62, 0.1, 1.1, 12, '#8a3a1c'),
        {
          c: '#6d6a66',
          p: [
            [-0.75, 0.75],
            [0.05, 0.75],
            [0.16, 0.35],
            [-0.62, 0.28]
          ]
        },
        {
          c: '#8d8a84',
          p: [
            [-0.75, 0.75],
            [0.05, 0.75],
            [0.03, 0.62],
            [-0.72, 0.62]
          ]
        },
        { c: '#4a4844', k: [-0.35, 0.75, -0.35, 1.3, 0.04] },
        { c: '#e8a040', k: [0.08, 0.5, 0.12, -0.6, 0.1, 0.06] },
        { c: '#f2d480', k: [0.08, 0.46, 0.12, -0.6, 0.045, 0.03] },
        { c: '#e8a040', e: [0.12, -0.66, 0.4, 0.13] },
        { c: '#f2d480', e: [0.12, -0.66, 0.24, 0.07] },
        {
          c: '#77736c',
          p: [
            [-0.45, -0.72],
            [0.7, -0.72],
            [0.6, -1],
            [-0.35, -1]
          ]
        },
        { c: '#e8a040', f: (x, y) => y > -0.6 && y < 0.2 && Math.hypot(x - 0.12, y + 0.6) < 0.8 && Math.sin(x * 41) * Math.cos(y * 37) > 0.88 }
      ]
    }
  ],
  zsibir: [
    {
      // vrtná věž nad tajgou
      poz: (x, y) => (Math.hypot(x - 0.42, y - 0.42) < 0.26 ? '#d98a3a' : y > 0.5 ? '#2f5f8c' : y > 0 ? '#4a82a8' : y > -0.5 ? '#86a9b8' : '#dfe3e0'),
      t: [
        paprsky(0.42, 0.42, 0.3, 0.52, 8, '#d9a45a'),
        ...[-0.9, -0.62, 0.3, 0.58, 0.86].flatMap((x, i) => jedle(x, -0.62 - (i % 2) * 0.12, 0.62, i % 2 ? '#2a5a50' : '#1f4a48')),
        { c: '#c2562a', k: [-0.5, -0.7, -0.17, 0.72, 0.05, 0.04] },
        { c: '#c2562a', k: [0.16, -0.7, -0.13, 0.72, 0.05, 0.04] },
        ...[-0.45, -0.15, 0.12, 0.36].map((y, i): Tvar => ({ c: '#c2562a', k: [-0.43 + i * 0.075, y, 0.1 - i * 0.06, y, 0.035] })),
        ...[-0.45, -0.15, 0.12].flatMap((y, i): Tvar[] => [{ c: '#a84722', k: [-0.43 + i * 0.075, y, 0.03 - i * 0.05, y + 0.28, 0.028] }]),
        {
          c: '#22303c',
          p: [
            [-0.28, 0.72],
            [-0.02, 0.72],
            [-0.02, 0.84],
            [-0.28, 0.84]
          ]
        },
        { c: '#1a1c20', e: [-0.15, -0.82, 0.5, 0.12] }
      ]
    },
    {
      // molekuly
      poz: (_, y) => (y > 0.45 ? '#3a6f9c' : y > -0.35 ? '#5488ac' : '#7fa6bc'),
      t: (
        [
          [0, 0.3],
          [-0.52, 0],
          [0.52, 0],
          [0, -0.32],
          [-0.52, 0.6],
          [0.52, -0.62],
          [-0.52, -0.62],
          [0.52, 0.6]
        ] as V2[]
      ).flatMap(([x, y], i): Tvar[] => {
        const R = 0.3,
          H = (q: number): V2[] => Array.from({ length: 6 }, (_, k) => [x + Math.cos((k * PI) / 3) * q, y + Math.sin((k * PI) / 3) * q]);
        return [
          { c: '#dfe3de', p: H(R) },
          { c: ['#d9772e', '#2f5f8c', '#e0a040', '#2f7f86'][i % 4], p: H(R * 0.74) },
          { c: '#dfe3de', e: [x, y, 0.08, 0.08] }
        ];
      })
    }
  ],
  vsibir: [
    {
      // medvěd v tajze
      poz: (x, y) => (y < -0.7 ? '#4a5a34' : Math.hypot(x + 0.5, y - 0.65) < 0.22 ? '#d8b04a' : y > 0.35 ? '#5f8a94' : '#8aa88e'),
      t: [
        ...[-0.85, -0.5, 0.05, 0.45, 0.82].flatMap((x, i) => jedle(x, -0.68, 1.1 + (i % 2) * 0.35, i % 2 ? '#2f5a40' : '#234a38')),
        { c: '#4a2e1c', k: [0.32, -0.45, 0.36, -0.86, 0.13, 0.1] },
        { c: '#4a2e1c', k: [-0.36, -0.45, -0.3, -0.86, 0.13, 0.1] },
        { c: '#6d452a', e: [0, -0.36, 0.52, 0.29] },
        { c: '#6d452a', e: [-0.2, -0.22, 0.24, 0.24] },
        { c: '#6d452a', k: [-0.5, -0.45, -0.5, -0.88, 0.14, 0.1] },
        { c: '#6d452a', k: [0.16, -0.45, 0.16, -0.88, 0.14, 0.1] },
        { c: '#6d452a', e: [-0.62, -0.2, 0.2, 0.18] },
        { c: '#8a5e3c', k: [-0.7, -0.24, -0.84, -0.3, 0.1, 0.07] },
        { c: '#6d452a', e: [-0.52, -0.02, 0.07, 0.07] },
        { c: '#1a1614', e: [-0.9, -0.28, 0.05, 0.05] },
        { c: '#1a1614', e: [-0.68, -0.15, 0.035, 0.035] }
      ]
    },
    {
      // tuleň a ryby v jezeře
      poz: (x, y) =>
        y > 0.62 + 0.12 * Math.abs(Math.sin(x * 3))
          ? '#c9b98a'
          : y > 0.5
            ? '#6a8f98'
            : ['#1f5470', '#276481', '#1b4a64'][Math.floor((y + 3) * 4 + Math.sin(x * 4) * 0.5) % 3],
      t: [
        { c: '#8a969c', e: [-0.05, -0.05, 0.55, 0.24, 0.35] },
        { c: '#8a969c', e: [0.42, 0.2, 0.2, 0.18] },
        { c: '#c2c9c6', e: [-0.02, -0.12, 0.42, 0.12, 0.35] },
        {
          c: '#8a969c',
          p: [
            [-0.42, -0.15],
            [-0.86, -0.18],
            [-0.72, -0.42],
            [-0.48, -0.32]
          ]
        },
        {
          c: '#6d7a82',
          p: [
            [0.12, -0.08],
            [0.3, -0.42],
            [0.36, -0.08]
          ]
        },
        { c: '#14181c', e: [0.5, 0.26, 0.05, 0.05] },
        { c: '#14181c', e: [0.6, 0.15, 0.04, 0.04] },
        ...(
          [
            [-0.4, -0.75, 1],
            [0.35, -0.68, -1],
            [-0.6, 0.35, 1],
            [0.05, -0.95, -1]
          ] as const
        ).flatMap(([x, y, s]): Tvar[] => [
          { c: '#d08a3a', e: [x, y, 0.19, 0.07] },
          {
            c: '#d08a3a',
            p: [
              [x - s * 0.15, y],
              [x - s * 0.31, y + 0.1],
              [x - s * 0.31, y - 0.1]
            ]
          }
        ])
      ]
    }
  ],
  jakut: [
    {
      // mamut a slunce
      poz: (x, y) => (y < -0.72 ? '#dfe4e6' : y > 0.42 ? '#c25a78' : y > -0.1 ? '#d98a6a' : '#e0b45a'),
      t: [
        paprsky(-0.5, 0.62, 0.24, 0.46, 8, '#ecd08a'),
        { c: '#ecd08a', e: [-0.5, 0.62, 0.2, 0.2] },
        { c: '#4a2c22', k: [-0.42, -0.4, -0.42, -0.86, 0.12] },
        { c: '#4a2c22', k: [0.26, -0.4, 0.26, -0.86, 0.12] },
        { c: '#6d4230', e: [-0.1, -0.16, 0.52, 0.36] },
        { c: '#6d4230', e: [0.12, 0.12, 0.26, 0.24] },
        { c: '#6d4230', e: [0.5, 0.12, 0.24, 0.29] },
        { c: '#6d4230', k: [-0.24, -0.35, -0.24, -0.9, 0.13] },
        { c: '#6d4230', k: [0.42, -0.2, 0.42, -0.9, 0.13] },
        { c: '#6d4230', k: [0.66, 0, 0.78, -0.55, 0.1, 0.06] },
        { c: '#6d4230', k: [0.78, -0.55, 0.92, -0.6, 0.06, 0.05] },
        { c: '#efe6cc', k: [0.56, -0.12, 0.72, -0.4, 0.055, 0.05] },
        { c: '#efe6cc', k: [0.72, -0.4, 0.98, -0.28, 0.05, 0.025] },
        { c: '#14100e', e: [0.6, 0.18, 0.035, 0.035] },
        { c: '#54321f', e: [0.36, 0.1, 0.1, 0.15] }
      ]
    },
    {
      // diamant
      poz: (x, y) => {
        const a = Math.floor((Math.atan2(y - 0.05, x) / PI + 2) * 8) % 2;
        return a ? '#2f5f96' : '#3f78ac';
      },
      t: [
        {
          c: '#e8f0f2',
          p: [
            [-0.62, 0.25],
            [-0.36, 0.56],
            [0.36, 0.56],
            [0.62, 0.25],
            [0, -0.72]
          ]
        },
        {
          c: '#9fd0e0',
          p: [
            [-0.62, 0.25],
            [-0.36, 0.56],
            [-0.2, 0.25]
          ]
        },
        {
          c: '#b8dfe8',
          p: [
            [-0.2, 0.25],
            [0, 0.56],
            [0.2, 0.25]
          ]
        },
        {
          c: '#7fb8d0',
          p: [
            [0.2, 0.25],
            [0.36, 0.56],
            [0.62, 0.25]
          ]
        },
        {
          c: '#8cc4d8',
          p: [
            [-0.62, 0.25],
            [-0.2, 0.25],
            [0, -0.72]
          ]
        },
        {
          c: '#c8e6ee',
          p: [
            [-0.2, 0.25],
            [0.2, 0.25],
            [0, -0.72]
          ]
        },
        {
          c: '#6aa8c4',
          p: [
            [0.2, 0.25],
            [0.62, 0.25],
            [0, -0.72]
          ]
        },
        ...(
          [
            [-0.75, 0.9],
            [0.75, 0.9],
            [-0.78, -0.8],
            [0.78, -0.8]
          ] as V2[]
        ).map(([x, y]): Tvar => ({ c: '#e8c45a', f: (X, Y) => Math.abs(X - x) + Math.abs(Y - y) < 0.16 }))
      ]
    }
  ],
  dalny: [
    {
      // vlny a racci
      poz: (x, y) => {
        const v = y + 0.1 * Math.sin(x * 5.5) + 0.05;
        if (v < 0.02) {
          const q = y + 0.09 * Math.sin(x * 6 + Math.floor((y + 3) * 4) * 1.7);
          return ['#1f5a86', '#dfe5e2', '#2f7aa0', '#174a72'][((Math.floor((q + 3) * 6) % 4) + 4) % 4];
        }
        return Math.hypot(x + 0.45, y - 0.5) < 0.24 ? '#d8623a' : y > 0.6 ? '#bcd2d6' : '#d6dcd2';
      },
      t: [...racek(0.32, 0.72, 0.4, '#3a6a8c'), ...racek(-0.05, 0.34, 0.26, '#5a86a0'), ...racek(0.62, 0.3, 0.2, '#5a86a0')]
    },
    {
      // velryba
      poz: (x, y) => (y > 0.5 ? '#d6dcd2' : ['#2a6a94', '#23608a', '#3a7ca4'][Math.floor((y + 3) * 4 + Math.sin(x * 5) * 0.6) % 3]),
      t: [
        { c: '#1c3a56', e: [0, -0.1, 0.68, 0.36] },
        {
          c: '#dfe3dc',
          f: (x, y) =>
            ((x - 0.12) / 0.55) ** 2 + ((y + 0.3) / 0.2) ** 2 < 1 &&
            (x / 0.68) ** 2 + ((y + 0.1) / 0.36) ** 2 < 1 &&
            Math.floor((x + 2) * 14) % 2 === 0
        },
        { c: '#1c3a56', k: [-0.5, 0, -0.82, 0.32, 0.14, 0.06] },
        {
          c: '#1c3a56',
          p: [
            [-0.82, 0.3],
            [-1, 0.62],
            [-0.72, 0.48],
            [-0.5, 0.62],
            [-0.68, 0.3]
          ]
        },
        { c: '#e8ece6', e: [0.42, 0.02, 0.05, 0.05] },
        { c: '#dfe8ea', k: [0.2, 0.3, 0.12, 0.72, 0.04] },
        { c: '#dfe8ea', k: [0.12, 0.72, -0.12, 0.84, 0.04, 0.03] },
        { c: '#dfe8ea', k: [0.16, 0.72, 0.42, 0.86, 0.04, 0.03] }
      ]
    }
  ],
  jih: [
    {
      // slunce, moře, plachta
      poz: (x, y) =>
        y < -0.2 + 0.05 * Math.sin(x * 7)
          ? Math.floor((y + 3) * 7 + Math.sin(x * 6)) % 2
            ? '#2f7f96'
            : '#4a9aa8'
          : y > 0.55
            ? '#e0a878'
            : '#e8c494',
      t: [
        paprsky(-0.42, 0.45, 0.3, 0.6, 9, '#e08a4a'),
        { c: '#d8562e', e: [-0.42, 0.45, 0.26, 0.26] },
        {
          c: '#efe6d2',
          p: [
            [0.2, -0.12],
            [0.2, 0.78],
            [0.72, -0.12]
          ]
        },
        {
          c: '#d8705a',
          p: [
            [0.12, -0.12],
            [0.12, 0.62],
            [-0.18, -0.12]
          ]
        },
        {
          c: '#6d3a28',
          p: [
            [-0.24, -0.16],
            [0.8, -0.16],
            [0.64, -0.36],
            [-0.08, -0.36]
          ]
        },
        { c: '#34506a', k: [-0.6, -0.72, -0.3, -0.5, 0.05, 0.1] },
        { c: '#34506a', k: [-0.3, -0.5, 0.04, -0.62, 0.11, 0.05] },
        {
          c: '#34506a',
          p: [
            [-0.34, -0.42],
            [-0.18, -0.42],
            [-0.3, -0.24]
          ]
        },
        {
          c: '#34506a',
          p: [
            [-0.6, -0.7],
            [-0.82, -0.62],
            [-0.72, -0.9]
          ]
        }
      ]
    },
    {
      // hrozny
      poz: (x, y) => ((Math.floor((x + 5) * 5) + Math.floor((y + 5) * 5)) % 2 ? '#e2c69a' : '#d8b684'),
      t: [
        { c: '#6d4a2c', k: [-0.8, 0.85, 0.7, 0.72, 0.05] },
        { c: '#6d4a2c', k: [0, 0.78, 0, 0.45, 0.04] },
        { c: '#5d7a34', e: [-0.42, 0.55, 0.3, 0.22, 0.4] },
        { c: '#6f8c3c', e: [0.46, 0.52, 0.3, 0.22, -0.4] },
        ...(
          [
            [-0.3, 0.3],
            [0, 0.32],
            [0.3, 0.3],
            [-0.42, 0.08],
            [-0.15, 0.06],
            [0.15, 0.06],
            [0.42, 0.08],
            [-0.28, -0.18],
            [0, -0.2],
            [0.28, -0.18],
            [-0.14, -0.44],
            [0.14, -0.44],
            [0, -0.7]
          ] as V2[]
        ).flatMap(([x, y], i): Tvar[] => [
          { c: i % 3 ? '#5a2c56' : '#6d3a68', e: [x, y, 0.16, 0.16] },
          { c: '#a87aa0', e: [x - 0.05, y + 0.06, 0.05, 0.05] }
        ])
      ]
    }
  ],
  ukraj: [
    {
      // atom a slunečnice
      poz: (_, y) => (y < -0.72 ? '#5a6a34' : y > 0.55 ? '#3f78a4' : y > -0.1 ? '#5a93b4' : '#86b0bc'),
      t: [
        ...[0, 1, 2].map((i): Tvar => ({
          c: ['#e6e0c8', '#d8562e', '#e6e0c8'][i],
          f: (x, y) => {
            const a = (i * PI) / 3 + 0.3,
              u = x * Math.cos(a) + (y - 0.42) * Math.sin(a),
              v = -x * Math.sin(a) + (y - 0.42) * Math.cos(a);
            return Math.abs(Math.hypot(u / 0.78, v / 0.3) - 1) < 0.12;
          }
        })),
        { c: '#e0a030', e: [0, 0.42, 0.15, 0.15] },
        ...slunecnice(-0.6, -0.36, 0.24, -1.2),
        ...slunecnice(0.62, -0.42, 0.22, -1.2),
        ...slunecnice(0.02, -0.52, 0.27, -1.3)
      ]
    },
    {
      // čáp nad polem
      poz: (x, y) =>
        y < -0.45
          ? Math.floor((x + 5) * 5) % 2
            ? '#c89a34'
            : '#d8b04a'
          : Math.hypot(x - 0.5, y - 0.6) < 0.25
            ? '#d8562e'
            : y > 0.3
              ? '#7fb0c4'
              : '#b8cfc6',
      t: [
        { c: '#e8e6da', e: [-0.12, 0.02, 0.36, 0.2, 0.25] },
        {
          c: '#22262a',
          p: [
            [-0.4, 0.1],
            [-0.72, -0.14],
            [-0.3, -0.12]
          ]
        },
        { c: '#e8e6da', k: [0.12, 0.1, 0.24, 0.42, 0.08, 0.055] },
        { c: '#e8e6da', e: [0.27, 0.48, 0.1, 0.085] },
        { c: '#c8442a', k: [0.33, 0.47, 0.72, 0.36, 0.04, 0.02] },
        { c: '#c8442a', k: [-0.14, -0.14, -0.16, -0.78, 0.03] },
        { c: '#c8442a', k: [0, -0.12, 0.04, -0.78, 0.03] },
        ...slunecnice(-0.68, -0.5, 0.17, -1.2),
        ...slunecnice(0.66, -0.58, 0.19, -1.2)
      ]
    }
  ],
  pobalti: [
    {
      // koga a jantarové slunce
      poz: (x, y) =>
        y < -0.45 + 0.05 * Math.sin(x * 8)
          ? Math.floor((y + 3) * 8 + Math.sin(x * 7)) % 2
            ? '#2f4f5c'
            : '#42707a'
          : y > 0.6
            ? '#8a9a98'
            : '#b0b4a4',
      t: [
        { c: '#c8862e', e: [0.5, 0.4, 0.28, 0.28] },
        { c: '#e0ac52', e: [0.44, 0.46, 0.15, 0.15] },
        {
          c: '#5a3a26',
          p: [
            [-0.72, -0.2],
            [-0.66, -0.36],
            [0.62, -0.36],
            [0.72, -0.14],
            [0.5, -0.62],
            [-0.52, -0.62]
          ]
        },
        {
          c: '#5a3a26',
          p: [
            [-0.72, -0.16],
            [-0.42, -0.16],
            [-0.42, -0.4],
            [-0.68, -0.4]
          ]
        },
        { c: '#5a3a26', k: [0, -0.4, 0, 0.85, 0.035] },
        {
          c: '#e0d8c0',
          p: [
            [-0.5, 0.62],
            [0.5, 0.62],
            [0.58, -0.16],
            [-0.44, -0.16]
          ]
        },
        { c: '#a83a2c', f: (x, y) => y > -0.16 && y < 0.62 && x > -0.48 && x < 0.55 && Math.floor((x + 0.5) * 4.6) % 2 === 1 }
      ]
    },
    {
      // borovice na dunách
      poz: (x, y) => (y < -0.5 + 0.14 * Math.sin(x * 2.4 + 1) ? '#d0b47c' : y < -0.2 ? '#4a7480' : y > 0.55 ? '#a8b4a8' : '#c4c4ae'),
      t: [
        { c: '#7a4a30', k: [-0.4, -0.75, -0.25, 0.4, 0.06, 0.04] },
        { c: '#7a4a30', k: [0.45, -0.7, 0.32, 0.2, 0.05, 0.035] },
        { c: '#2f5442', e: [-0.2, 0.55, 0.42, 0.2] },
        { c: '#3f6a50', e: [-0.36, 0.38, 0.28, 0.13] },
        { c: '#2f5442', e: [0.36, 0.3, 0.3, 0.15] },
        ...racek(0.55, 0.75, 0.22, '#e0dccb')
      ]
    }
  ],
  kavkaz: [
    {
      // rozpuklé granátové jablko
      poz: (x, y) => ((Math.floor((x + y + 9) * 3.2) + Math.floor((x - y + 9) * 3.2)) % 2 ? '#c89a5a' : '#bf8c4c'),
      t: [
        { c: '#4a6a34', e: [-0.62, 0.48, 0.3, 0.12, 0.7] },
        { c: '#4a6a34', e: [0.62, 0.5, 0.3, 0.12, -0.7] },
        { c: '#5d7d3c', e: [-0.7, -0.5, 0.26, 0.11, -0.7] },
        { c: '#5d7d3c', e: [0.7, -0.52, 0.26, 0.11, 0.7] },
        { c: '#9c2a24', e: [0, -0.06, 0.58, 0.58] },
        {
          c: '#9c2a24',
          p: [
            [-0.2, 0.42],
            [-0.26, 0.84],
            [-0.1, 0.66],
            [0, 0.88],
            [0.1, 0.66],
            [0.26, 0.84],
            [0.2, 0.42]
          ]
        },
        { c: '#ecd8b4', e: [0.06, -0.1, 0.4, 0.42] },
        ...(
          [
            [-0.12, 0.12],
            [0.08, 0.16],
            [0.26, 0.08],
            [-0.2, -0.08],
            [0, -0.06],
            [0.18, -0.1],
            [0.34, -0.12],
            [-0.14, -0.28],
            [0.06, -0.28],
            [0.25, -0.3],
            [0.04, -0.44]
          ] as V2[]
        ).map(([x, y]): Tvar => ({ c: '#c22a34', e: [x, y, 0.082, 0.082] }))
      ]
    },
    {
      // orel nad horami
      poz: (x, y) => (y > 0.5 ? '#c8744a' : y > 0 ? '#d8a068' : '#d8b888'),
      t: [
        {
          c: '#5a4a58',
          p: [
            [-1, -1.4],
            [-1, -0.2],
            [-0.62, 0.2],
            [-0.2, -0.3],
            [0.25, 0.32],
            [0.7, -0.2],
            [1, 0.05],
            [1, -1.4]
          ]
        },
        {
          c: '#e6e2d8',
          p: [
            [-0.8, 0.01],
            [-0.62, 0.2],
            [-0.44, 0],
            [-0.6, -0.06]
          ]
        },
        {
          c: '#e6e2d8',
          p: [
            [0.04, 0.05],
            [0.25, 0.32],
            [0.48, 0.04],
            [0.3, -0.06],
            [0.2, 0.04]
          ]
        },
        {
          c: '#7a4438',
          p: [
            [-1, -1.4],
            [-1, -0.75],
            [-0.4, -0.5],
            [0.1, -0.8],
            [0.6, -0.55],
            [1, -0.8],
            [1, -1.4]
          ]
        },
        { c: '#2a2220', k: [0, 0.72, -0.72, 0.95, 0.13, 0.04] },
        { c: '#2a2220', k: [0, 0.72, 0.72, 0.98, 0.13, 0.04] },
        { c: '#2a2220', e: [0, 0.66, 0.1, 0.18] },
        { c: '#e6e2d8', e: [0, 0.86, 0.06, 0.06] }
      ]
    }
  ],
  kazach: [
    {
      // kůň ve stepi
      poz: (x, y) =>
        Math.hypot(x, y - 0.35) < 0.5
          ? '#e0b04a'
          : y < -0.62
            ? Math.floor((x + 5) * 7) % 2
              ? '#b0924e'
              : '#a0843e'
            : y > 0.3
              ? '#2f8f96'
              : '#4aa4a4',
      t: [
        paprsky(0, 0.35, 0.54, 0.78, 12, '#e0b04a'),
        { c: '#5a3424', e: [0, -0.12, 0.42, 0.2, 0.08] },
        { c: '#5a3424', k: [0.3, -0.02, 0.56, 0.3, 0.14, 0.09] },
        { c: '#5a3424', k: [0.56, 0.32, 0.78, 0.2, 0.09, 0.06] },
        { c: '#2a1a14', k: [0.28, 0.14, 0.52, 0.42, 0.06, 0.05] },
        { c: '#5a3424', k: [0.28, -0.2, 0.62, -0.4, 0.08, 0.05] },
        { c: '#5a3424', k: [0.62, -0.4, 0.78, -0.24, 0.05, 0.04] },
        { c: '#5a3424', k: [0.2, -0.22, 0.32, -0.68, 0.08, 0.045] },
        { c: '#5a3424', k: [-0.32, -0.2, -0.62, -0.48, 0.09, 0.05] },
        { c: '#5a3424', k: [-0.62, -0.48, -0.86, -0.4, 0.05, 0.04] },
        { c: '#5a3424', k: [-0.24, -0.24, -0.34, -0.68, 0.08, 0.045] },
        { c: '#2a1a14', k: [-0.4, -0.02, -0.86, 0.02, 0.07, 0.03] }
      ]
    },
    {
      // sokol
      poz: (x, y) => (Math.floor((Math.atan2(y - 0.05, x) / PI + 2) * 10) % 2 ? '#2f8a90' : '#3f9ea0'),
      t: [
        { c: '#e0b04a', e: [0, 0.05, 0.42, 0.42] },
        { c: '#d8d0b4', k: [0, 0.05, -0.92, 0.42, 0.18, 0.05] },
        { c: '#d8d0b4', k: [0, 0.05, 0.92, 0.42, 0.18, 0.05] },
        { c: '#8a6a3c', k: [-0.1, -0.08, -0.7, 0.18, 0.12, 0.04] },
        { c: '#8a6a3c', k: [0.1, -0.08, 0.7, 0.18, 0.12, 0.04] },
        { c: '#d8d0b4', e: [0, -0.02, 0.15, 0.28] },
        { c: '#d8d0b4', e: [0, 0.3, 0.1, 0.1] },
        {
          c: '#8a6a3c',
          p: [
            [-0.12, -0.22],
            [0.12, -0.22],
            [0.24, -0.66],
            [-0.24, -0.66]
          ]
        }
      ]
    }
  ],
  asie: [
    {
      // hvězdicový ornament
      poz: (x, y) => {
        const s = 0.5,
          X = ((((x / s) % 2) + 2) % 2) - 1,
          Y = (((((y + 0.5) / s) % 2) + 2) % 2) - 1,
          a = Math.abs(X),
          b = Math.abs(Y),
          st = Math.max(a, b),
          di = (a + b) / 1.41;
        if (Math.min(st, di) < 0.3) return '#e0b85a';
        if (Math.max(st, di) < 0.62) return '#1f5a94';
        if (Math.min(st, di) < 0.62) return '#2f9aa4';
        return di > 1.05 ? '#1f5a94' : '#d8d2b8';
      },
      t: []
    },
    {
      // páv pod granátovníkem
      poz: (x, y) => ((Math.floor((x + 5) * 4) + Math.floor((y + 5) * 4)) % 2 ? '#2a5f92' : '#2f6a9c'),
      t: [
        { c: '#2f9a94', e: [-0.3, -0.25, 0.62, 0.5, 0.5] },
        paprsky(0.1, -0.4, 0.45, 0.95, 16, '#e0b85a', 0.2),
        ...(
          [
            [-0.72, -0.02],
            [-0.5, 0.26],
            [-0.2, 0.42],
            [-0.78, -0.36]
          ] as V2[]
        ).flatMap(([x, y]): Tvar[] => [
          { c: '#e0b85a', e: [x, y, 0.13, 0.13] },
          { c: '#a8322a', e: [x, y, 0.07, 0.07] }
        ]),
        { c: '#1a3f6a', e: [0.24, -0.42, 0.28, 0.18, 0.4] },
        { c: '#1a3f6a', k: [0.4, -0.3, 0.46, 0.18, 0.1, 0.06] },
        { c: '#1a3f6a', e: [0.5, 0.24, 0.1, 0.08] },
        { c: '#e0b85a', k: [0.57, 0.24, 0.72, 0.2, 0.035, 0.015] },
        { c: '#d8d2b8', k: [0.46, 0.3, 0.42, 0.5, 0.02] },
        { c: '#8a5a34', k: [0.2, -0.58, 0.2, -0.95, 0.03] },
        { c: '#5d7a3c', k: [-0.9, -0.95, 0.9, -0.95, 0.06] },
        { c: '#5d7a3c', k: [0.8, -0.95, 0.72, 0.85, 0.045] },
        { c: '#a8322a', e: [0.74, 0.62, 0.15, 0.15] },
        { c: '#a8322a', e: [0.5, 0.82, 0.13, 0.13] }
      ]
    }
  ]
};

// ═════════════ kostra domu ═════════════
interface Dum {
  b: Bld;
  wins: Win[];
  doors: { sec: number; u: number }[];
  /** kolik pater zbylo v sekci */ top: number[];
  /** začátek a šířka sekce */ U: number[];
  W: number[];
  /** varianta 0..2 */ v: number;
  /** dům s desítkami vchodů a stovkami oken: méně, zato větších prvků */ vel: boolean;
  /** člen řady domů postavených jako jedna stavba: 'uvnitr' má místo štítu souseda; kůly a řezy dělá celá řada */ clen?: 'kraj' | 'uvnitr';
}
function zacni(b: Bld, cold: boolean, setri = 0): Dum {
  g = new GB(b.seed);
  r = rng(b.seed ^ 0x51a7);
  ro = rng(b.seed ^ 0x2c9b);
  vs = b.dir ? -1 : 1;
  zima = cold;
  stT = Math.max(0, ...(b.stav?.k ?? []));
  kdoT = b.stav?.byt['0/0/1'] ?? 0;
  barva = r0nater(b);
  zive = stT > 1 || (b.ruin < 0.5 && (b.seed >>> 13) % 3 > 0);
  const W = b.tpl.map(t => t.rows[0].length),
    U = W.map((_, i) => W.slice(0, i).reduce((a, q) => a + q, 0));
  jemne = Math.max(0, Math.min(1, 1.2 - (b.L * b.floors) / 544)) - setri;
  g.t(0, b.y0 ?? 0, 0);
  return { b, wins: [], doors: [], top: b.top ?? b.tpl.map(() => b.floors), U, W, v: (b.seed >>> 3) % 3, vel: b.L * b.floors >= 400 };
}
/** Zapíše okno, které jde rozsvítit. u podél domu, y od podlahy přízemí, z = jak daleko před stěnou je. */
function sviti(d: Dum, s: number, f: number, q: Run, x0: number, y0: number, x1: number, y1: number, z: number, bal: boolean, state: string) {
  const { b } = d,
    [x, zz] = toWorld(b, (x0 + x1) / 2, b.D + z);
  d.wins.push({
    b: b.id,
    sec: s,
    floor: f,
    flat: q.flat,
    ch: q.ch,
    x,
    y: (y0 + y1) / 2 + (b.y0 ?? 0),
    z: zz,
    n: b.dir,
    w: x1 - x0,
    h: y1 - y0,
    bal,
    state
  });
}
const stavOkna = (ruin: number, kdo = kdoT) => {
  const k = ro(),
    n = Math.floor(k * 9973) % 100,
    s = k < ruin * 0.35 ? 'broken' : k < ruin * 0.5 ? 'boards' : k < ruin * 0.62 ? 'burnt' : k < ruin * 0.62 + 0.2 ? 'curtain' : 'dark';
  // kde se bydlí, tam nejsou díry; čím lepší dům, tím víc skla a záclon
  if (kdo) return stT > 1 || n < 38 ? 'zaves' : n < 68 ? 'folie' : 'zalep';
  if (stT < 2 || s === 'curtain' || s === 'dark') return s;
  return stT > 2 ? (n < 50 ? 'curtain' : 'dark') : n < 40 ? 'boards' : n < 75 ? 'folie' : 'zalep';
};
/** Barva, kterou hráč dům natře; dřevo snese sytější. */
const r0nater = (b: Bld): Cl => {
  const L = ['drevak', 'chalupa', 'jurta'].includes(b.kind)
    ? ['#3f7fa0', '#5a9057', '#c08238', '#a84a36', '#7a9aa0']
    : ['#d0a552', '#86b597', '#cf8f74', '#86a8cc', '#d9cfa6', '#b58fb0'];
  return L[(b.seed >>> 6) % L.length];
};
/** Pixelový vzor s dlaždicí px; f vrací barvu, nebo null. Stejné sousedy slévá. */
function vzor(
  x0: number,
  y0: number,
  w: number,
  h: number,
  px: number,
  z: number,
  f: (i: number, j: number, nx: number, ny: number) => Cl | null,
  j = 0.09,
  sliti = 4
) {
  const nx = Math.max(1, Math.round(w / px)),
    ny = Math.max(1, Math.round(h / px)),
    qx = w / nx,
    qy = h / ny;
  for (let k = 0; k < ny; k++)
    for (let i = 0; i < nx;) {
      const c = f(i, k, nx, ny);
      let n = 1;
      while (i + n < nx && n < sliti && f(i + n, k, nx, ny) === c) n++;
      if (c !== null) pl(x0 + i * qx, y0 + k * qy, x0 + (i + n) * qx, y0 + (k + 1) * qy, z, c, 1, 1, j);
      i += n;
    }
}
/** Trojúhelníkový štít z materiálu; x0..x1 u paty, vrchol uprostřed. */
function trojstit(mat: Mat, x0: number, x1: number, y: number, h: number, c: Cl, m = 1) {
  const xm = (x0 + x1) / 2,
    W = x1 - x0;
  t3(g, [x0, y, -0.012], [x1, y, -0.012], [xm, y + h, -0.012], dk(c, mat === 'hladka' || mat === 'cihla' ? 0.96 : 0.5), undefined, c);
  if (mat === 'hladka') return;
  if (mat === 'desky') {
    const n = Math.round(W / (0.3 * m)),
      q = W / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * q,
        H = (x: number) => h * (1 - Math.abs(x - xm) / (W / 2)),
        t = dk(c, r.f(0.74, 1.12)),
        z = i % 2 ? 0.004 : 0.03;
      q4(g, [a, y, z], [a + q, y, z], [a + q, y + Math.max(0.01, H(a + q)), z], [a, y + Math.max(0.01, H(a)), z], dk(t, 0.88), undefined, t);
    }
    return;
  }
  const rh = { srub: 0.28, prkna: 0.23, cihla: 0.62, kvadry: 0.44, kamen: 0.36, hlina: 0.5 }[mat] * m,
    n = Math.max(2, Math.round(h / rh));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.55) / n,
      a = x0 + (W / 2) * t,
      b = x1 - (W / 2) * t;
    if (b - a > 0.2) zdivo(mat, a, b, y + (h * k) / n, y + (h * (k + 1)) / n, [], c, m);
  }
}
/** Suť na useknuté sekci a podlaha posledního patra. */
function sut(U: number, tw: number, y: number, D: number, c: Cl) {
  q4(g, [U, y + 0.04, D], [U + tw, y + 0.04, D], [U + tw, y + 0.04, 0], [U, y + 0.04, 0], '#57544c');
  for (let i = 0; i < 26; i++) {
    g.push()
      .t(U + r.f(0.4, tw - 0.4), y - 0.05, r.f(0.8, D - 0.1))
      .ry(r.f(0, 3))
      .rz(r.f(-0.4, 0.4));
    const w = r.f(0.4, 2.2) / 2,
      h = r.f(0.2, 0.9),
      t = r.f(0.3, 1.3) / 2,
      k = r.ch(0.35) ? od(c, 0.2) : r.pick(['#77736a', '#69655c', '#8a8375', '#7a4a38']);
    kr(-w, 0, w, h, -t, t, k, dk(k, 1.15));
    g.pop();
  }
  // roztrhané zdi po okraji
  for (let x = U; x < U + tw - 0.2;) {
    const w = r.f(0.5, 1.8),
      h = r.ch(0.4) ? r.f(0.4, 1.5) : r.f(0.05, 0.3);
    kr(x, y, Math.min(U + tw, x + w), y + h, D - 0.25, D, od(c, 0.12), '#8a8375');
    x += w;
  }
  for (let i = 0; i < 7; i++) {
    const x = U + r.f(0.5, tw - 0.5),
      z = r.f(1, D);
    trub(
      [
        [x, y, z],
        [x + r.f(-0.3, 0.3), y + r.f(0.6, 1.5), z + r.f(-0.2, 0.2)],
        [x + r.f(-0.7, 0.7), y + r.f(1, 1.9), z + r.f(-0.4, 0.6)]
      ],
      0.03,
      '#5a3426',
      3
    );
  }
}
/** Odhalené pokoje vedle zřícené sekce a bok, který by jinak chyběl. */
function rez(d: Dum, s: number) {
  const { b, top, U, W } = d,
    fl = top[s];
  for (const sd of [-1, 1]) {
    const o = top[s + sd];
    if (o == null || o >= fl) continue;
    const x = sd > 0 ? U[s] + W[s] : U[s];
    if (sd === vs)
      naStit(x, 0, b.D, () => {
        const c = '#6d695f';
        for (let f = o; f < fl; f++) {
          for (let i = 0; i < 3; i++) hole(g, r, (i * b.D) / 3 + 0.08, f * FH + 0.14, ((i + 1) * b.D) / 3 - 0.08, (f + 1) * FH - 0.12);
          for (let i = 0; i <= 3; i++) pl(Math.max(0, (i * b.D) / 3 - 0.1), f * FH, Math.min(b.D, (i * b.D) / 3 + 0.1), (f + 1) * FH, 0, c, 0.9, 1);
        }
        for (let f = o; f <= fl; f++) kb(0, f * FH - 0.14, b.D, f * FH + 0.14, -0.1, 0.06, c, { t: '#8a877d' });
        for (let i = 0; i < 8; i++) {
          const u = r.f(0.3, b.D - 0.3),
            y = r.int(o + 1, fl) * FH;
          trub(
            [
              [u, y, 0],
              [u + r.f(-0.2, 0.2), y - r.f(0.3, 0.6), 0.4],
              [u + r.f(-0.4, 0.4), y - r.f(0.8, 1.6), 0.5]
            ],
            0.028,
            '#5a3426',
            3
          );
        }
      });
    else {
      const y0 = o * FH,
        y1 = fl * FH;
      sd > 0
        ? q4(g, [x, y0, b.D], [x, y0, 0], [x, y1, 0], [x, y1, b.D], '#6d695f')
        : q4(g, [x, y0, 0], [x, y0, b.D], [x, y1, b.D], [x, y1, 0], '#6d695f');
    }
  }
}
/** Kreslí se právě zadní průčelí (zady.ts): jen stěny s okny, bez vchodů, střechy a všeho kolem. */
let zadkem: { c: Cl; H: number; /** dům má zadek už sám */ hotovo?: boolean } | null = null;
/** Odvrácená strana domu stejným slohem jako líc. `b` už je dům otočený o půl kruhu; `c` a `H` = barva a výška zdi, když druh nemá svoji. */
export function zadekBydleni(b: Bld, cold: boolean, c: string, H: number): Skorapka | null {
  const f = BYDLENI[b.kind];
  if (!f || b.kind === 'jurta') return null;
  zadkem = { c, H };
  try {
    const S = f(b, cold);
    return zadkem.hotovo ? null : S;
  } finally {
    zadkem = null;
  }
}
/** Zadní stěna a odvrácený štít: jen kvůli stínům. */
function zada(d: Dum, c: Cl) {
  const { b, top, U, W } = d,
    N = W.length - 1;
  W.forEach((w, s) => q4(g, [U[s] + w, 0, 0], [U[s], 0, 0], [U[s], top[s] * FH, 0], [U[s] + w, top[s] * FH, 0], dk(c, 0.8)));
  vs > 0
    ? q4(g, [0, 0, 0], [0, 0, b.D], [0, top[0] * FH, b.D], [0, top[0] * FH, 0], dk(c, 0.8))
    : q4(g, [b.L, 0, b.D], [b.L, 0, 0], [b.L, top[N] * FH, 0], [b.L, top[N] * FH, b.D], dk(c, 0.8));
}
/** Souvislé úseky celých sekcí: [x0, x1, první sekce, poslední sekce]. */
function useky(d: Dum): [number, number, number, number][] {
  const o: [number, number, number, number][] = [];
  d.top.forEach((t, s) => {
    if (t !== d.b.floors) return;
    const p = o.at(-1);
    if (p && p[3] === s - 1) ((p[1] = d.U[s] + d.W[s]), (p[3] = s));
    else o.push([d.U[s], d.U[s] + d.W[s], s, s]);
  });
  return o;
}
/** Kůly, trámy, tma pod domem a potrubí v zateplení. */
function kuly(d: Dum, c: Cl = '#6d6a60') {
  const { b } = d,
    y = b.y0 ?? 0;
  if (!y) return;
  const od0 = g.nor.length;
  if (!zadkem)
    q4(
      g,
      [0, -y + 0.03, b.D - 0.1],
      [b.L, -y + 0.03, b.D - 0.1],
      [b.L, -y + 0.03, 0],
      [0, -y + 0.03, 0],
      '#15171a',
      undefined,
      undefined,
      undefined,
      0,
      0
    );
  for (let i = od0; i < g.nor.length; i += 3) ((g.nor[i] = 0.64), (g.nor[i + 1] = 0.42), (g.nor[i + 2] = 0.64));
  if (!zadkem) q4(g, [0, 0, 0], [b.L, 0, 0], [b.L, 0, b.D], [0, 0, b.D], '#1a1a1a');
  const rada = (L: number) => {
    pl(0, -y, L, 0, -2.2, '#0c0d0f', 1, 1, 0);
    kb(0, -0.32, L, 0, -0.3, 0.06, c, { s: vs > 0, k: 0.8 });
    const n = Math.max(2, Math.round(L / 3.2));
    for (let i = 0; i <= n; i++) {
      const x = Math.min(L - 0.35, Math.max(0.35, (L * i) / n));
      kb(x - 0.22, -y, x + 0.22, -0.3, -0.5, -0.06, dk(c, 0.92), { v: true, s: false, k: 0.7 });
      if (i < n) kb(x + 1.4, -y, x + 1.75, -0.3, -2.1, -1.7, dk(c, 0.5), { v: true, s: false });
    }
  };
  na(0, 0, b.D, () => rada(b.L));
  naStit(vs > 0 ? b.L : 0, 0, b.D, () => rada(b.D));
}
/** Zateplené potrubí: tlustá roura v dehtované lepence stažená drátem. */
function teplovod(P: V3[], R = 0.2, c: Cl = '#7d7466') {
  trub(P, R, c, 6);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      b = P[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.floor(L / 1.6),
      u: V3 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L];
    for (let k = 1; k <= n; k++) {
      const t = k * 1.6 - 0.8,
        p: V3 = [a[0] + u[0] * t, a[1] + u[1] * t, a[2] + u[2] * t],
        q: V3 = [p[0] + u[0] * 0.12, p[1] + u[1] * 0.12, p[2] + u[2] * 0.12];
      trub([p, q], R * 1.13, k % 3 ? dk(c, 0.6) : '#a8a598', 6);
    }
  }
}
/** Dráha potrubí po ploché střeše jedné sekce: navazuje na sousedy, na krajích se zanoří do střechy, od xa do xb má kompenzační smyčku. */
function poStrese(d: Dum, s: number, s0: number, s1: number, H: number, y: number, z: number, xa: number, xb: number, dy: number): V3[] {
  const a = d.U[s],
    e = a + d.W[s];
  return [
    ...(s > s0
      ? [[a, y, z] as V3]
      : ([
          [a + 0.9, H - 0.05, z],
          [a + 0.9, y, z]
        ] as V3[])),
    [xa, y, z],
    [xa, y + dy, z],
    [xb, y + dy, z],
    [xb, y, z],
    ...(s < s1
      ? [[e, y, z] as V3]
      : ([
          [e - 0.9, y, z],
          [e - 0.9, H - 0.05, z]
        ] as V3[]))
  ];
}
/** Oprýskaná omítka: světlý lom po okraji, uvnitř vybledlé cihly a nad nimi vlasová trhlina. */
function oprys(x: number, y: number, w: number, h: number, c: Cl = '#8d6d5e', z = 0.014) {
  const n = jemne > 0.5 ? 11 : 7,
    c2 = mx(c, '#8d8474', 0.3),
    K = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      // spíš roztažený flek než kolo
      return [Math.cos(a) * r.f(0.62, 1.08), Math.sin(a) * r.f(0.5, 1.1)] as V2;
    }),
    P = (k: number, o = 0): V2[] => K.map(([u, v]) => [x + (u * w * k) / 2, y + (v * h * k) / 2 + o]);
  mn(P(1.2, 0.02), z, mx(c, '#b9b0a0', 0.72), 0.06);
  mn(P(1), z + 0.004, dk(c2, 0.8), 0.05);
  const rad = Math.max(2, Math.round(h / 0.17));
  for (let k = 0; k < rad; k++) {
    const t = (k + 0.5) / rad - 0.5,
      W = w * 0.74 * Math.sqrt(1 - (2 * t) ** 2 * 0.8),
      yy = y + t * h * 0.86,
      m = Math.max(1, Math.round(W / 0.34));
    for (let i = 0; i < m; i++)
      if (r.ch(0.8))
        pl(
          x - W / 2 + ((i + (k % 2 ? 0.1 : 0.02)) * W) / m,
          yy - 0.055,
          x - W / 2 + ((i + (k % 2 ? 1 : 0.9)) * W) / m,
          yy + 0.055,
          z + 0.008,
          od(c2, 0.2),
          0.95,
          1.05
        );
  }
  if (r.ch(0.6)) {
    let a = x + r.f(-0.3, 0.3) * w,
      q = y + h * 0.5;
    for (let i = 0; i < 3; i++) {
      const b = a + r.f(-0.3, 0.3),
        t = q + r.f(0.25, 0.5);
      cara(a, q, b, t, 0.035, z, dk(c, 0.5));
      a = b;
      q = t;
    }
  }
}
/** Díry po střelách. */
const strely = (x: number, y: number, w: number, h: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const a = x + r.f(-w, w) / 2,
      b = y + r.f(-h, h) / 2,
      R = r.f(0.05, 0.11);
    kos(a, b, R * 3, R * 3, 0.016, '#a59f90');
    kos(a, b, R * 1.6, R * 1.6, 0.02, '#14120f');
  }
};
/** Plachta přes díru ve zdi: visí z trámu, dole je potrhaná a drží ji lana s kameny. */
function zaplachta(x0: number, x1: number, y0: number, y1: number, c: Cl) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.8)),
    W = (x1 - x0) / n;
  pl(x0, y0, x1, y1, -0.06, '#100f0e', 1, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * W,
      e = r.f(0.05, 0.5),
      z0 = i % 2 ? 0.24 : 0.08,
      z1 = i % 2 ? 0.08 : 0.24;
    q4(
      g,
      [a, y0 + e, z0],
      [a + W, y0 + r.f(0.05, 0.4), z1],
      [a + W, y1 - 0.06, 0.1],
      [a, y1 - 0.06, 0.1],
      dk(c, i % 2 ? 0.62 : 0.85),
      dk(c, i % 2 ? 0.8 : 0.7),
      dk(c, 1.1),
      dk(c, 1.02),
      0,
      0.05
    );
  }
  if (r.ch(0.7)) pl(lp(x0, x1, 0.3), y0 + 0.9, lp(x0, x1, 0.3) + 0.6, y0 + 1.5, 0.26, dk(c, 1.35), 0.9, 1);
  kb(x0 - 0.15, y1 - 0.14, x1 + 0.15, y1 + 0.02, 0, 0.16, '#5d4830', { s: false });
  for (const x of [x0 + 0.3, (x0 + x1) / 2, x1 - 0.3]) cara(x, y0 - r.f(0.4, 0.9), x + r.f(-0.1, 0.1), y1 - 0.1, 0.035, 0.28, '#b0a585');
}
const VZKAZ = ['ЖИВЫХ НЕТ', 'ВОДЫ НЕТ', 'ХЛЕБ ТУТ', 'НЕ ВХОДИ', 'МЫ ЖИВЫ', 'МИН НЕТ', 'ДЕТИ ТУТ', 'СВОИ', 'УШЛИ В ЛЕС', 'ТЕПЛО ТУТ'];
/** Co po sobě nechaly boje a lidé: trhliny, díry po střelách, pytle u vchodu, nápis křídou na štítu; na jmenovaném domě i tabule. */
function zkaza(d: Dum) {
  const { b, top, U, W } = d,
    R = b.ruin,
    zed = b.kind !== 'drevak' && b.kind !== 'mestan';
  if (b.name)
    na(d.doors[0].u, 2.62, b.D + 0.5, () => {
      const h = 0.42,
        w = Math.min(b.L / 2 - 0.2, b.name!.length * 0.21 + 0.3);
      kb(-w, -0.14, w, h + 0.14, -0.1, 0, '#3f4a4c', { s: vs > 0 });
      napis(g, b.name!, h, '#d8cfb4', { t: 0.075, gap: 1.4, f: (x, y) => [x, y, 0.02] });
    });
  const K = (s: number) => b.stav?.k[s] ?? 0;
  if (d.clen !== 'uvnitr' && K(vs > 0 ? W.length - 1 : 0) < 2)
    naStit(vs > 0 ? b.L : 0, 0, b.D, () => {
      if (r.ch(0.1 + R * 0.75))
        na(b.D * r.f(0.48, 0.62), zed ? 0.95 : 0.12, 0.13, () =>
          napis(g, r.pick(VZKAZ), zed ? 0.72 : 0.42, r.ch(0.7) ? '#d2ccba' : '#a2382c', { t: zed ? 0.12 : 0.08, gap: 1.5 })
        );
      if (zed && R > 0.3) for (let i = 0; i < 1 + R * 3; i++) strely(r.f(1.4, b.D - 1.4), r.f(0.8, 2.3), 2, 0.9, 9);
    });
  if (R < 0.3) return;
  na(0, 0, b.D, () =>
    W.forEach((w, s) => {
      const Q = runs(patro(b, s, 0), 'F'),
        cx = d.doors.find(q => q.sec === s)?.u ?? 0;
      if (K(s) > 1) {
        // spravené díry: světlé fleky nové omítky, než se dům natře
        if (K(s) === 2 && zed)
          for (let i = 0; i < Math.round(2 + R * 7); i++) {
            const q = r.pick(Q),
              x = U[s] + q.b + r.f(-0.25, 0.25),
              y = r.int(0, top[s] - 1) * FH + r.f(0.5, 2.3),
              h = r.f(0.3, 0.8);
            if (q.b < w)
              mn(
                oblouk(r.f(0.5, 0.8), h, 0, 5)
                  .map(([u, v]): V2 => [x + u, y + v - h * 0.5])
                  .concat([[x + 0.2, y - h * 0.8]])
                  .reverse(),
                0.013,
                '#b9b2a2',
                0.05
              );
          }
        return;
      }
      for (let i = 0; i < Math.round(R * 4); i++) {
        const q = r.pick(Q),
          f = r.int(0, Math.min(2, top[s] - 1));
        if (q.a > 0) strely(U[s] + q.a, f * FH + r.f(0.8, 2.2), 0.6, 1.3, 8);
      }
      if (R > 0.45 && s && r.ch(0.75) && top[s] > 1 && top[s - 1] > 1) {
        // trhlina od střechy po spáře mezi sekcemi
        let x = U[s] + r.f(-0.2, 0.2),
          y = Math.min(top[s], top[s - 1]) * FH - 0.1;
        const konec = y * r.f(0.1, 0.5);
        for (let k = 0; y > konec; k++) {
          const X = U[s] + (k % 2 ? 1 : -1) * r.f(0.1, 0.45),
            Y = y - r.f(0.5, 1.2),
            t = lp(0.16, 0.05, 1 - y / (b.floors * FH));
          cara(X, Y, x, y, t, 0.035, '#201d1a');
          if (r.ch(0.4)) cara(X, Y, X + r.f(-0.8, 0.8), Y - r.f(0.3, 0.7), 0.05, 0.034, '#2a2622');
          x = X;
          y = Y;
        }
      }
      if (!b.y0 && r.ch(0.25 + R * 0.4)) {
        const k = r.pick([-1, 1]);
        pytle(cx + k * 2.35 - 0.8, cx + k * 2.35 + 0.8, 0, r.int(3, 5), 1.15);
        bokPytle(cx + k * 2.35 + vs * 0.8, 0, 0.35, 1.35);
      }
    })
  );
}
/** Svislé rezavé a špinavé stékance. */
const stekance = (x0: number, x1: number, y1: number, n: number, c: Cl, L = 2) => {
  for (let i = 0; i < n; i++) {
    const x = r.f(x0, x1),
      w = r.f(0.06, 0.16),
      l = r.f(0.4, 1) * L;
    q4(
      g,
      [x - w * 0.3, y1 - l, 0.012],
      [x + w * 0.3, y1 - l, 0.012],
      [x + w, y1, 0.012],
      [x - w, y1, 0.012],
      c,
      c,
      dk(c, 0.72),
      dk(c, 0.72),
      0,
      0.05
    );
  }
};

// ═════════════ co se domu stalo a co pro něj udělal hráč ═════════════
/** Kdo bydlí v bytě: 0 nikdo, 1 někdo cizí, 2 hráč. */
const kdoBydli = (b: Bld, s: number, f: number, flat: number) => b.stav?.byt[`${s}/${f}/${flat}`] ?? 0;
const TAPETY: Cl[] = ['#8d9a78', '#a8876a', '#7d8fa0', '#b09a72', '#94707a', '#6f8f86', '#a3785a'];
/** Průčelí spadlo a do pokoje je vidět jako do domečku pro panenky. */
function pokojVen(a: number, e: number, zed: Cl) {
  const hl = 3.1,
    w = e - a,
    tap = r.pick(TAPETY),
    pod = r.pick<Cl>(['#6d5238', '#7a4a34', '#5f5a4e']),
    H = FH - 0.14,
    y = 0.05;
  q4(g, [a, y, 0], [e, y, 0], [e, y, -hl], [a, y, -hl], dk(pod, 1.05), dk(pod, 0.95), dk(pod, 0.5), dk(pod, 0.5), 0, 0.12);
  pl(a, y, e, H, -hl, tap, 0.8, 1.2);
  const n = Math.max(3, Math.round(w / 0.42)),
    vz = r.int(0, 2);
  if (vz === 0) for (let i = 1; i < n; i++) pl(a + (w * i) / n - 0.05, y, a + (w * i) / n + 0.05, H - 0.2, -hl + 0.01, dk(tap, 1.35), 0.8, 1.2);
  else if (vz === 1) {
    pl(a, y, e, 1.05, -hl + 0.01, mx(tap, '#3f5a4a', 0.7), 0.8, 1);
    pl(a, 1.05, e, 1.12, -hl + 0.015, '#d0c6aa', 0.9);
  } else for (let i = 0; i < n * 3; i++) kos(a + w * ((i + 0.5) / n / 3), 0.4 + (i % 3) * 0.75 + (i % 2) * 0.2, 0.2, 0.26, -hl + 0.012, dk(tap, 1.4));
  q4(g, [a, y, 0], [a, y, -hl], [a, H, -hl], [a, H, 0], dk(tap, 1), dk(tap, 0.7), dk(tap, 0.95), dk(tap, 1.25));
  q4(g, [e, y, -hl], [e, y, 0], [e, H, 0], [e, H, -hl], dk(tap, 0.7), dk(tap, 1), dk(tap, 1.25), dk(tap, 0.95));
  // ulomený okraj podlahy a stropu
  for (let x = a; x < e - 0.05;) {
    const q = Math.min(e, x + r.f(0.35, 0.9)),
      z = r.f(-0.22, 0.14);
    kb(x, -0.15, q, y, -0.4, z, '#8a877d', { j: 0.1, t: '#77736a' });
    if (r.ch(0.5))
      trub(
        [
          [(x + q) / 2, -0.05, z],
          [(x + q) / 2 + r.f(-0.1, 0.1), r.f(-0.3, -0.1), z + r.f(0.15, 0.4)],
          [(x + q) / 2 + r.f(-0.3, 0.3), r.f(-0.9, -0.4), z + r.f(0.2, 0.4)]
        ],
        0.022,
        '#5a3426',
        3
      );
    x = q;
  }
  for (const x of [a, e])
    for (let yy = 0; yy < FH; yy += 0.62) {
      const s = x === a ? 1 : -1,
        q = s * r.f(0.04, 0.42);
      pl(Math.min(x, x + q), yy, Math.max(x, x + q), Math.min(FH, yy + 0.6), 0.004, dk(zed, r.f(0.6, 0.9)), 0.9, 1, 0.08);
    }
  // co po lidech zbylo
  const veci: [string, number][] = [
      ['skrin', 1],
      ['stenka', 3],
      ['knihovna', 1],
      ['postel', 2],
      ['pohovka', 2],
      ['piano', 2],
      ['sporak', 1],
      ['kamna', 1],
      ['lednice', 1]
    ],
    kus = (k: string, x: number, z: number, ry = 0, rx = 0) => {
      g.push().t(x, y, z).ry(ry);
      if (rx) g.rx(rx);
      addProp(g, k as any, r.int(1, 1e9), { broken: r.ch(0.4) });
      g.pop();
    };
  let x = a + 0.3 + r.f(0, 0.8);
  // velký dům unese míň nábytku
  for (let i = jemne > 0.6 ? 3 : 2; i > 0 && x < e - 1.2; i--) {
    const [k, sw] = r.pick(veci.filter(q => q[1] < e - x - 0.2));
    if (r.ch(0.85)) kus(k, x + sw / 2, -hl + 0.55);
    x += sw + r.f(0.2, 1);
  }
  if (w > 3 && r.ch(0.55)) kus('kober_zed', r.f(a + 1.2, e - 1.2), -hl + 0.5);
  // něco visí přes okraj
  if (w > 2.4 && r.ch(0.6))
    kus(r.pick(['postel', 'stul', 'pohovka', 'vana', 'kreslo']), r.f(a + 1.1, e - 1.1), -0.25, r.f(-0.4, 0.4), r.f(0.25, 0.6));
  else kus('zidle', r.f(a + 0.6, e - 0.6), -0.7, r.f(0, 6));
  const lx = (a + e) / 2 + r.f(-0.4, 0.4),
    ly = H - r.f(0.55, 0.9);
  trub(
    [
      [lx, H, -1.4],
      [lx + r.f(-0.1, 0.1), ly, -1.4]
    ],
    0.018,
    '#1c1b19',
    3
  );
  g.at(lx, ly - 0.2, -1.4, g => g.cyl(0.24, 0.1, 0.22, '#a8823f', { seg: 7, open: true }));
}
/** Zazděná díra: nové cihly, uprostřed malé okno. */
function zazdivka(a: number, e: number, c: Cl) {
  const m = (a + e) / 2,
    w = Math.min(0.7, (e - a) / 3),
    O: Otvor = [m - w, 0.95, m + w, 2.15],
    s = stT;
  stT = 0;
  zdivo('cihla', a, e, 0, FH, s > 2 ? [] : [O], s > 2 ? c : '#9a6048', 0.8);
  stT = s;
  if (s > 2) return zdivo('hladka', a, e, 0, FH, [O], c);
  for (const y of [0, FH - 0.12]) pl(a, y, e, y + 0.1, 0.02, '#b5ad9c', 0.9, 1, 0.1);
}
const ZAZDENO = (a: number, e: number): Otvor => [(a + e) / 2 - Math.min(0.7, (e - a) / 3), 0.95, (a + e) / 2 + Math.min(0.7, (e - a) / 3), 2.15];
/** Zásah do průčelí: proražená díra přes dvě patra, praskliny do stran, dráty ven. */
function zasah(x: number, y: number, R: number) {
  const n = 13,
    K = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU,
        q = R * r.f(0.72, 1.12);
      return [Math.cos(a) * q, Math.sin(a) * q * 0.92] as V2;
    }),
    P = (k: number): V2[] => K.map(([u, v]) => [x + u * k, y + v * k]),
    lom = P(1.16),
    dira = P(1);
  // lom omítky, pak hloubka se dvěma pokoji nad sebou
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      c = dk(r.pick<Cl>(['#a8a294', '#8d6d5e', '#99917f']), r.f(0.75, 1.1));
    q4(
      g,
      [dira[i][0], dira[i][1], 0.03],
      [lom[i][0], lom[i][1], 0.016],
      [lom[j][0], lom[j][1], 0.016],
      [dira[j][0], dira[j][1], 0.03],
      dk(c, 0.6),
      c,
      c,
      dk(c, 0.6)
    );
  }
  mn(dira, 0.022, '#0d0d0e', 0);
  const t1 = r.pick(TAPETY),
    t2 = r.pick(TAPETY);
  pl(x - R * 0.58, y + 0.16, x + R * 0.5, y + R * 0.55, 0.026, t1, 0.2, 0.42);
  pl(x - R * 0.5, y - R * 0.6, x + R * 0.58, y - 0.2, 0.026, t2, 0.14, 0.34);
  kb(x - R * 0.93, y - 0.14, x + R * 0.9, y + 0.14, 0, 0.09, '#8a877d', { j: 0.1 });
  for (let i = 0; i < 9; i++) {
    const a = r.f(0, TAU),
      q = R * r.f(0.7, 0.95),
      X = x + Math.cos(a) * q,
      Y = y + Math.sin(a) * q;
    trub(
      [
        [X, Y, 0.03],
        [X - Math.cos(a) * r.f(0.1, 0.3), Y - Math.sin(a) * 0.1 - 0.05, r.f(0.15, 0.35)],
        [X - Math.cos(a) * r.f(0.2, 0.6), Y - r.f(0.2, 0.6), r.f(0.2, 0.45)]
      ],
      0.024,
      '#5a3426',
      3
    );
  }
  for (let i = 0; i < 6; i++) {
    let a = r.f(0, TAU),
      X = x + Math.cos(a) * R,
      Y = y + Math.sin(a) * R;
    for (let k = 0; k < 3; k++) {
      a += r.f(-0.5, 0.5);
      const l = r.f(0.4, 1),
        X2 = X + Math.cos(a) * l,
        Y2 = Y + Math.sin(a) * l;
      cara(X, Y, X2, Y2, 0.09 - k * 0.025, 0.018, '#201d1a');
      X = X2;
      Y = Y2;
    }
  }
  strely(x, y, R * 4, R * 3, 16);
}
/** Panel uvolněný z průčelí visí na drátech; za ním je holý pokoj. */
function visiPanel(a: number, e: number, c: Cl) {
  pokojVen(a, e, c);
  g.push()
    .t(a, FH - 0.05, 0.12)
    .rz(r.f(-0.05, 0.05))
    .rx(-r.f(0.2, 0.42));
  const w = e - a,
    o = w * 0.27,
    P: [number, number, number, number][] = [
      [0, -FH, w, -FH + 0.9],
      [0, -0.45, w, 0],
      [0, -FH + 0.9, o, -0.45],
      [w - o, -FH + 0.9, w, -0.45]
    ];
  for (const [x0, y0, x1, y1] of P) kr(x0, y0, x1, y1, 0, 0.2, dk(c, 0.92), dk(c, 1.05));
  g.pop();
  for (const x of [a + 0.3, (a + e) / 2, e - 0.3])
    trub(
      [
        [x, FH, -0.05],
        [x, FH + 0.05, 0.12],
        [x, FH - 0.15, 0.2]
      ],
      0.03,
      '#5a3426',
      3
    );
}
/** Lešení, které už nikdo nesundal: trubky, prkna, cár plachty. */
function leseni(x0: number, x1: number, pater: number) {
  const n = Math.max(2, Math.round((x1 - x0) / 2)),
    X = (i: number) => lp(x0, x1, i / n),
    [za, ze] = [0.18, 0.82],
    H = pater * FH + 0.9,
    c = '#8a7a5c';
  for (let i = 0; i <= n; i++)
    for (const z of [za, ze]) {
      if (z === za && vs < 0 && i === n) continue;
      kb(X(i) - 0.045, 0, X(i) + 0.045, H - (i % 2) * 0.4, z - 0.04, z + 0.04, '#6d5a40', { v: true, s: false, j: 0.1 });
    }
  for (let f = 1; f <= pater; f++) {
    const y = f * FH - 0.35;
    for (let i = 0; i < n; i++) {
      if (r.ch(0.18)) continue;
      const k = r.f(-0.05, 0.05);
      for (const [a, b] of [
        [za - 0.05, 0.42],
        [0.46, ze + 0.1]
      ])
        q4(
          g,
          [X(i) - 0.1, y - k, b],
          [X(i + 1) + 0.1, y + k, b],
          [X(i + 1) + 0.1, y + k, a],
          [X(i) - 0.1, y - k, a],
          od(c, 0.15),
          undefined,
          undefined,
          undefined,
          0,
          0.08
        );
      pl(X(i) - 0.1, y - 0.07, X(i + 1) + 0.1, y, ze + 0.1, dk(c, 0.7), 0.8, 1);
    }
    pl(x0 - 0.1, y + 0.92, x1 + 0.1, y + 0.99, ze + 0.05, '#7a6a4c', 0.9, 1);
    if (f % 2) cara(X(0), y - FH + 0.4, X(Math.min(n, 2)), y, 0.07, ze + 0.06, '#7a6a4c');
    else cara(X(n), y - FH + 0.4, X(Math.max(0, n - 2)), y, 0.07, ze + 0.06, '#7a6a4c');
  }
  // plachta na horním patře, spodek se třepe
  const f = r.int(Math.max(1, pater - 1), pater),
    a = X(r.int(0, Math.max(0, n - 2))),
    e = Math.min(x1, a + r.f(2, 3.6)),
    yt = f * FH + 0.6,
    b = r.pick<Cl>(['#4f7a64', '#3f6f8a', '#8a7a4a']),
    m = Math.max(3, Math.round((e - a) / 0.5));
  for (let i = 0; i < m; i++) {
    const p = lp(a, e, i / m),
      q = lp(a, e, (i + 1) / m),
      k = i % 2 ? 0.78 : 1;
    q4(
      g,
      [p, yt - r.f(1.6, 2.4), ze + 0.12 + (i % 2) * 0.16],
      [q, yt - r.f(1.6, 2.4), ze + 0.28 - (i % 2) * 0.16],
      [q, yt, ze + 0.1],
      [p, yt, ze + 0.1],
      dk(b, 0.7 * k),
      dk(b, 0.8 * k),
      dk(b, 1.1 * k),
      dk(b, k),
      0,
      0.04
    );
  }
}
/** Roura od kamínek ven oknem: plech místo skla, koleno a kus nahoru. */
function rourka(x1: number, y1: number, zed: Cl, H = 1.05) {
  const x = x1 - 0.3,
    y = y1 - 0.3,
    z = 0.4;
  pl(x1 - 0.6, y1 - 0.6, x1 - 0.03, y1 - 0.03, -0.07, '#8f8f88', 0.75, 1.05, 0.06);
  trub(
    [
      [x, y, -0.08],
      [x, y, z],
      [x, y + H, z]
    ],
    0.09,
    '#4f4a43',
    5
  );
  for (const k of [0.35, 0.75]) trub([[x, y + H * k, z] as V3, [x, y + H * k + 0.06, z] as V3], 0.115, '#2f2b27', 5);
  trub([[x, y + H - 0.02, z] as V3, [x, y + H + 0.12, z] as V3], 0.15, '#37322d', 5);
  cara(x, y + H * 0.55, x, y + H * 0.55 + 0.05, 0.4, z - 0.12, '#37322d');
  // saze na zdi za rourou
  q4(
    g,
    [x - 0.12, y + 0.25, 0.012],
    [x + 0.12, y + 0.25, 0.012],
    [x + 0.3, y + H + 0.5, 0.012],
    [x - 0.3, y + H + 0.5, 0.012],
    mx(zed, '#1a1816', 0.7),
    undefined,
    dk(zed, 0.9),
    dk(zed, 0.9),
    0,
    0
  );
  dym(x, y + H + 0.15, z, 0.55);
}
/** Síťka s jídlem za oknem: v zimě nejlepší lednice. */
function sitka(x: number, y: number) {
  const z = 0.16,
    c = r.pick<Cl>(['#8a3a2c', '#c9b27a', '#5d7a4a']);
  cara(x - 0.02, y - 0.24, x, y, 0.03, z, '#c9c3ae');
  mn(
    [
      [x - 0.07, y - 0.62],
      [x + 0.08, y - 0.62],
      [x + 0.17, y - 0.42],
      [x + 0.05, y - 0.22],
      [x - 0.06, y - 0.22],
      [x - 0.17, y - 0.42]
    ],
    z + 0.03,
    c,
    0.1
  );
  for (const k of [-0.1, 0, 0.1]) cara(x + k, y - 0.6, x - k * 0.4, y - 0.24, 0.018, z + 0.04, '#d8d2be');
  t3(g, [x - 0.05, y - 0.55, z + 0.05], [x + 0.09, y - 0.5, z + 0.05], [x + 0.01, y - 0.36, z + 0.05], '#d9dde0');
}
/** Co má venku na zdi ten, kdo za oknem bydlí. */
function zaZdi(b: Bld, s: number, f: number, q: Run, k: number, x0: number, y0: number, x1: number, y1: number, zed: Cl, balkon: boolean) {
  const kdo = kdoBydli(b, s, f, q.flat);
  if (!kdo) return;
  const n = hash(`${b.seed}/${s}/${f}/${q.flat}/${q.ch}/${k}`),
    m = (n >>> 9) % 100;
  if (k === 0 && !balkon && (q.type === 'obyvak' || q.type === 'garsonka' || q.type === 'kuchyn') && (kdo === 2 || n % 100 < 42)) rourka(x1, y1, zed);
  if (balkon) return;
  if (stT > 2)
    truhlik(
      x0 + 0.05,
      x1 - 0.05,
      y0 - 0.12,
      0.1,
      r.pick<Cl>(['#8a4a30', '#5a7a4c', '#c9c3ae']),
      r.pick<Cl>(['#c8432f', '#d8a03a', '#c86a8a', '#e0dcd0'])
    );
  else if (m < 45 && zima) sitka(x0 + 0.25, y0 - 0.04);
  else if (m < 62) na(x0 + (x1 - x0) * 0.3, y0 + 0.02, 0.05, () => veci(-0.3, 0.5, 0.2, { co: ['kvet'] } as any, 0.2));
  else if (m < 74) antena(x0 - 0.2, y1 - 0.2, 0.3, 0.9);
  else if (m < 88 && !zima) pradlo(x0 - 0.1, x1 + 0.1, y0 - 0.12, 0.32, 0.1, 1);
}
/** Vchod, o který se někdo stará: lucerna, dříví, lavice, zeleň a nakonec žárovky. */
function uVchodu(cx: number, K: number, L: number, R: number, y = FH + 0.35) {
  // lucerna se svíčkou visí hned první den
  if (K < 2) {
    const x = cx + vs * 1.62;
    cara(x, 1.98, x, 2.16, 0.03, 0.2, '#2a2723');
    kb(x - 0.1, 1.7, x + 0.1, 1.98, 0.06, 0.24, '#eeb45c', { e: 0.9, s: false });
    kb(x - 0.13, 1.98, x + 0.13, 2.03, 0.03, 0.27, '#2a2723', { s: false });
    kb(x - 0.13, 1.65, x + 0.13, 1.7, 0.03, 0.27, '#2a2723', { s: false });
  }
  hranice(cx + 2.15, Math.min(R - 0.2, cx + 2.15 + (K > 1 ? 2.2 : 1.3)), K > 1 ? 0.78 : 0.5, 0.5);
  if (K < 2) return;
  // lopata a koště opřené o zeď
  for (const [x, c, sir] of [
    [cx - 1.62, '#8a8a80', 0.3],
    [cx - 1.9, '#b08a4a', 0.24]
  ] as [number, Cl, number][]) {
    trub(
      [
        [x, 0.3, 0.42],
        [x, 1.55, 0.06]
      ],
      0.03,
      '#8a6a44',
      4
    );
    q4(g, [x - sir / 2, 0.02, 0.5], [x + sir / 2, 0.02, 0.5], [x + sir * 0.36, 0.42, 0.4], [x - sir * 0.36, 0.42, 0.4], dk(c, 0.8), dk(c, 0.8), c, c);
  }
  const lx = Math.max(L + 1.1, cx - 3.4),
    lc2: Cl = K > 2 ? barva : '#8a6a44';
  if (lx < cx - 2.6) {
    for (const [y, a, e] of [
      [0.46, 0.12, 0.5],
      [0.82, 0.06, 0.12]
    ])
      kb(lx - 0.85, y, lx + 0.85, y + (y < 0.6 ? 0.07 : 0.24), a, e, lc2, { s: vs > 0 });
    for (const x of [lx - 0.7, lx + 0.64]) kb(x, 0, x + 0.07, 0.46, 0.14, 0.46, '#4a4138', { v: true, s: false });
  }
  if (K < 3) return;
  // strůmky v sudech; ve zvelebeném domě v nich svítí žárovky
  for (const s of [-1, 1]) {
    const x = cx + s * 1.6;
    g.push().t(x, 0, 1.15);
    g.cyl(0.24, 0.3, 0.42, '#7a4f34', { seg: 8 });
    g.at(0, 0.42, 0, g => g.cyl(0.27, 0.27, 0.04, '#3a2c20', { seg: 8 }));
    for (let i = 0; i < 3; i++) g.at(0, 0.5 + i * 0.36, 0, g => g.cyl(0.36 - i * 0.09, 0.03, 0.5, i % 2 ? '#2f5a3c' : '#386a46', { seg: 7, j: 0.1 }));
    if (K > 3)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          q = 0.34 - i * 0.028;
        kb(
          Math.cos(a) * q - 0.03,
          0.62 + i * 0.1,
          Math.cos(a) * q + 0.03,
          0.68 + i * 0.1,
          Math.sin(a) * q,
          Math.sin(a) * q + 0.05,
          ['#eab04e', '#d8553a', '#6fb27c'][i % 3],
          { e: 0.9, s: false }
        );
      }
    g.pop();
  }
  if (K < 4) return;
  const z = 1.05;
  for (const s of [-1, 1]) {
    const e = s < 0 ? Math.max(L + 0.3, cx - 5.4) : Math.min(R - 0.3, cx + 5.4);
    zarovky(
      (s < 0 ? sprohyb(e, cx, y, 0, 9, 0.55) : sprohyb(cx, e, y, 0, 9, 0.55)).map(([x, yy], i, A): V3 => [
        x,
        yy,
        z * Math.sin((PI / 2) * (s < 0 ? i / (A.length - 1) : 1 - i / (A.length - 1))) + 0.12
      ])
    );
  }
  kruh(cx, y, 0.16, z + 0.14, '#e8a845', 8, 0.16, '#ffd58a', 0.8);
}
/** Co si lidé postavili na ploché střeše: skleník, větrník, nádrž, talíř. */
function naStrese(x0: number, x1: number, y: number, D: number, sd: number) {
  const x = (x0 + x1) / 2,
    k = sd % 3;
  if (k !== 1) sklenik(x - 3.4, y, D * 0.45, 3);
  if (k !== 2) {
    // větrník na stožáru
    const X = x + 3,
      z = D * 0.35,
      h = 4.2;
    trub(
      [
        [X, y, z],
        [X, y + h, z]
      ],
      0.07,
      '#6d6a62',
      5
    );
    for (const [a, b] of [
      [-1.1, 0.3],
      [1.1, 0.3],
      [0, -1.2]
    ])
      cara(X, y + h * 0.7, X + a, y + 0.02, 0.03, z + b * 0.02, '#3a3833');
    kb(X - 0.1, y + h - 0.1, X + 0.1, y + h + 0.12, z - 0.1, z + 0.34, '#c9c3ae', { s: false });
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + (i * TAU) / 3;
      cara(X, y + h, X + Math.cos(a) * 1.25, y + h + Math.sin(a) * 1.25, 0.2, z + 0.37, i ? '#d8d2c0' : '#c8432f');
    }
  }
  if (k) velkyTalir(x + 0.4, y, D * 0.62, 0.75);
}
/** Osud domu tam, kde se kreslí přes hotové průčelí. */
function osudVen(d: Dum, o: OsudDomu) {
  const { b, U, W } = d,
    s = o.s,
    tw = W[s],
    x0 = o.p ? tw / 2 + 2.2 : 0.25,
    x1 = o.p ? tw - 0.25 : tw / 2 - 2.2,
    m = (x0 + x1) / 2,
    y0 = -(b.y0 ?? 0);
  na(U[s], 0, b.D, () => {
    if (o.d === 'zasah') zasah(m + r.f(-0.5, 0.5), o.f1 * FH, Math.min(1.9, (x1 - x0) * 0.34));
    else if (o.d === 'leseni') na(0, y0, 0, () => leseni(x0, x1, o.f1 + 1));
    else if (o.d === 'ledopad') {
      const Y = o.f1 * FH + 0.86 - y0;
      na(0, y0, 0, () => {
        ledopad(m, Y, 1.5);
        ledopad(m - 1.05, Y * r.f(0.72, 0.95), 0.9);
        ledopad(m + 1, Y * r.f(0.6, 0.9), 0.8);
        for (let f = 1; f <= o.f1; f++) ledy(m - 1.9, m + 1.9, f * FH - 0.02, 0.16, 2.2);
        zavej(m, 2.5, 1.9, 0.55, '#9dbccd');
      });
    } else if (o.d === 'porost') na(0, y0, 0, () => listi(x0 - 0.2, x1 + 0.2, 0, (o.f1 + 1) * FH - y0, 0.1, 1.1));
    else if (o.d === 'zavej') {
      const c: Cl = b.styl === 'asie' || b.styl === 'kazach' ? '#b59a6a' : '#b4c0ca',
        w = (x1 - x0) / 2;
      na(0, y0, 0, () => {
        zavej(m, w + 0.3, 2.6, r.f(1.5, 2.3), c);
        zavej(m + (o.p ? w * 0.5 : -w * 0.5), w * 0.7, 2.1, r.f(1.9, 2.7), c);
      });
    }
  });
}

// ═════════════ panelový dům ═════════════
/** Podoba panelového domu: kraj ji vyplní, stavitel podle ní postaví p5, p9 i věžák. */
interface Pod {
  mat?: Mat;
  m?: number;
  /** barva stěny: sekce, patro, pořadí úseku v sekci */ zed: (s: number, f: number, i: number) => Cl;
  sokl: Cl;
  matS?: Mat;
  spara?: Cl;
  ram: Cl;
  tab: string;
  /** výška okna */ okno?: [number, number];
  /** kolik oken a jak širokých má úsek šířky w */ roz?: (w: number) => [number, number];
  /** 0 půlkruh, >0 lomené, <0 stlačený oblouk */ obl?: number;
  /** lem oblouku */ lemO?: Cl;
  samb?: Samb | ((f: number) => Samb);
  poPatrech?: boolean;
  okn?: [Cl, Cl];
  par?: Cl | null;
  ost?: Cl;
  balk?: Balkon | null;
  bc?: (s: number, f: number) => Cl;
  bc2?: Cl;
  bram?: Cl;
  /** má tenhle úsek balkon */ kde?: (s: number, f: number, k: number) => boolean;
  /** kde na úseku: vnější půlka, celý, střed, jen pole jednoho okna */ kam?: 'pul' | 'cely' | 'stred' | 'okno';
  co?: string[];
  /** schodiště nad vchodem */ sch?: 'okno' | 'oblouk' | 'lomene' | 'kruh' | 'pas' | 'luxfer' | 'mriz' | 'zadne';
  schC?: Cl;
  vchod: string;
  vo: { c: Cl; c2: Cl; dv: Cl };
  /** doplňky patra: římsy, pásy; volá se v počátku sekce a patra */ patro?: (s: number, f: number, tw: number, R: Run[], ot: Otvor[]) => void;
  /** doplňky celého průčelí */ navic?: () => void;
  stit: (W: number, H: number, fl: number) => void;
  strecha: (x0: number, x1: number, H: number, ot: [boolean, boolean], s0: number, s1: number) => void;
  /** barva zad */ zad?: Cl;
}
const DVERE: Cl[] = ['#2f6f62', '#9a3a2c', '#2f5f94', '#b5802c', '#6a4a7a'],
  PLOCHE = new Set<BK>(['p5', 'p9', 'vez']);
const ROZ = (w: number): [number, number] => (w >= 6 ? [2, 1.9] : [1, w >= 4.5 ? 2.2 : Math.min(w - 0.9, 1.6)]);
function panelovy(d: Dum, P: Pod) {
  const { b, top, U, W } = d,
    mat = P.mat ?? 'hladka',
    m = P.m ?? 1,
    [oy0, oy1] = P.okno ?? [0.88, 2.32],
    tab = TAB[P.tab],
    co = P.co ?? ['pradlo', 'bedny'];
  const os = osudDomu(b),
    ruin0 = b.ruin,
    ziv0 = zive;
  let kolikBalkonu = 0;
  W.forEach((tw, s) => {
    stT = b.stav?.k[s] ?? 0;
    zive = stT > 1 || ziv0;
    const ruin = [ruin0, ruin0, ruin0 * 0.3, 0, 0][stT],
      vO = (f: number, q: Run) => (stT < 2 && !kdoBydli(b, s, f, q.flat) && vOsudu(os, s, f, q, tw) ? os!.d : undefined),
      Z = (f: number, i: number, q: Run): Cl => (vO(f, q) === 'pozar' ? mx(P.zed(s, f, i), '#15110e', 0.52) : P.zed(s, f, i));
    for (let f = 0; f < top[s]; f++) {
      g.push().t(U[s], f * FH, b.D);
      const R = runs(patro(b, s, f), 'F'),
        ot: Otvor[] = [],
        potom: (() => void)[] = [],
        sk = f === 0;
      R.forEach((q, i) => {
        const w = q.b - q.a,
          c = nater(sk ? P.sokl : Z(f, i, q)),
          ud = vO(f, q),
          st0 = stavOkna(ruin, kdoBydli(b, s, f, q.flat)),
          st = ud === 'pozar' ? 'burnt' : ud === 'ledopad' && f === os!.f1 ? 'broken' : st0;
        if (q.type === 'schody') {
          const cx = (q.a + q.b) / 2;
          if (sk) {
            ot.push([cx - 1.05, 0, cx + 1.05, 2.3]);
            d.doors.push({ sec: s, u: U[s] + cx });
            potom.push(() => {
              if (b.y0) schody(cx, 1.25, b.y0, 1.75, '#8b8778');
              const dv: Cl = stT > 1 ? DVERE[(b.seed >>> 9) % DVERE.length] : P.vo.dv;
              VCHOD[P.vchod](cx, { ...P.vo, c: nater(P.vo.c), dv, no: b.no, s });
              if (stT) na(0, -(b.y0 ?? 0), 0, () => uVchodu(cx, stT, 0, tw));
            });
            return;
          }
          const T = P.sch ?? 'okno';
          if (T === 'zadne') return;
          if (T === 'luxfer' || T === 'pas') {
            // svislý prosklený pás přes všechna patra
            const h = T === 'luxfer' ? 1.35 : 1.1,
              z = T === 'luxfer' ? 0.55 : 0.12,
              sc = P.schC ?? '#8d8a80';
            potom.push(() => {
              if (z > 0.3)
                (bok(cx + vs * (h + 0.22), 0, FH, 0, z, sc),
                  vs > 0 &&
                    f === 1 &&
                    q4(g, [cx - h - 0.22, 0, 0], [cx + h + 0.22, 0, 0], [cx + h + 0.22, 0, z], [cx - h - 0.22, 0, z], dk(sc, 0.4)));
              for (const k of [-1, 1]) kb(cx + k * (h + 0.11) - 0.11, 0, cx + k * (h + 0.11) + 0.11, FH, 0, z, sc, { v: true, s: false });
              na(0, 0, z, () => {
                const zle = st === 'broken' || st === 'burnt';
                pl(cx - h, 0, cx + h, FH, -0.17, zle ? '#0b0d0f' : T === 'luxfer' ? '#4a6b74' : SKLO, 0.7, 1.35, 0.1, zle ? 0 : -0.8);
                const nx = T === 'luxfer' ? 5 : 3,
                  ny = T === 'luxfer' ? 5 : 3,
                  t = T === 'luxfer' ? 0.05 : 0.045,
                  rc = T === 'luxfer' ? '#a9b3ae' : P.ram;
                for (let k = 1; k < nx; k++) pl(lp(cx - h, cx + h, k / nx) - t, 0, lp(cx - h, cx + h, k / nx) + t, FH, -0.04, rc, 0.85);
                for (let k = 0; k < ny; k++) pl(cx - h, (k * FH) / ny - t, cx + h, (k * FH) / ny + t, -0.035, rc, 0.85);
                if (zle)
                  for (let k = 0; k < 4; k++) {
                    const a = r.int(0, nx - 1),
                      e = r.int(0, ny - 1);
                    pl(
                      lp(cx - h, cx + h, a / nx) + t,
                      (e * FH) / ny + t,
                      lp(cx - h, cx + h, (a + 1) / nx) - t,
                      ((e + 1) * FH) / ny - t,
                      -0.1,
                      '#5b7a80',
                      0.8,
                      1.2,
                      0.1,
                      -0.7
                    );
                  }
              });
            });
            sviti(d, s, f, q, U[s] + cx - h + 0.1, f * FH + 0.7, U[s] + cx + h - 0.1, f * FH + 2.3, z, false, st);
            return;
          }
          const [hw, y0, y1] = T === 'okno' ? [0.75, 1, 2] : T === 'kruh' ? [0.72, 0.8, 2.24] : T === 'mriz' ? [0.95, 0.5, 2.3] : [0.72, 0.62, 2.4];
          ot.push([cx - hw, y0, cx + hw, y1]);
          potom.push(() => {
            okno(cx - hw, y0, cx + hw, y1, st, P.ram, T === 'okno' ? TAB.pas : T === 'kruh' ? TAB.kriz : TAB.sest, {
              zed: c,
              par: T === 'kruh' ? null : P.par,
              ost: P.ost,
              klid: true
            });
            if (T === 'kruh') {
              const n = 16;
              for (let k = 0; k < n; k++) {
                const a = (k / n) * TAU,
                  e = ((k + 1) / n) * TAU,
                  B = (t: number): V2 => {
                    const u = Math.cos(t),
                      v = Math.sin(t),
                      l = 1 / Math.max(Math.abs(u), Math.abs(v));
                    return [u * l * hw * 1.02, v * l * hw * 1.02];
                  },
                  M = (y0 + y1) / 2,
                  [p, t] = [B(a), B(e)],
                  R1 = hw * 0.98,
                  R2 = hw * 1.26;
                q4(
                  g,
                  [cx + Math.cos(a) * R1, M + Math.sin(a) * R1, 0.004],
                  [cx + p[0], M + p[1], 0.004],
                  [cx + t[0], M + t[1], 0.004],
                  [cx + Math.cos(e) * R1, M + Math.sin(e) * R1, 0.004],
                  c
                );
                q4(
                  g,
                  [cx + Math.cos(a) * R1, M + Math.sin(a) * R1, 0.05],
                  [cx + Math.cos(a) * R2, M + Math.sin(a) * R2, 0.03],
                  [cx + Math.cos(e) * R2, M + Math.sin(e) * R2, 0.03],
                  [cx + Math.cos(e) * R1, M + Math.sin(e) * R1, 0.05],
                  k % 2 ? (P.lemO ?? P.ram) : dk(P.lemO ?? P.ram, 0.8)
                );
              }
            } else if (T === 'oblouk' || T === 'lomene') {
              const A = oblouk(hw * 2, y1 - y0, T === 'oblouk' ? 0 : 0.22, 6);
              cipy(cx, y0, y1 + 0.01, A, 0.004, c);
              lemO(cx, y0, A, 0.17, 0.05, P.lemO ?? P.ram, 0.05);
              for (const k of [-1, 1])
                pl(
                  Math.min(cx + k * hw, cx + k * (hw + 0.17)),
                  y0,
                  Math.max(cx + k * hw, cx + k * (hw + 0.17)),
                  y0 + A[0][1],
                  0.05,
                  P.lemO ?? P.ram,
                  0.9
                );
            } else if (T === 'mriz' && st !== 'boards') {
              const n = d.vel ? 2 : 4,
                u = (2 * hw) / n,
                k = d.vel ? 3 : 4,
                h = (y1 - y0) / k,
                C1 = P.schC ?? '#cfc3a4';
              for (let i = 0; i < n; i++)
                for (let j = 0; j < k; j++) {
                  const X = cx - hw + (i + 0.5) * u,
                    Y = y0 + (j + 0.5) * h;
                  for (const [a, e] of [
                    [-1, -1],
                    [1, -1],
                    [1, 1],
                    [-1, 1]
                  ]) {
                    const p: V2 = [X + (a * u) / 2, Y],
                      t: V2 = [X, Y + (e * h) / 2];
                    a * e < 0 ? cara(t[0], t[1], p[0], p[1], 0.07, 0.01, C1) : cara(p[0], p[1], t[0], t[1], 0.07, 0.01, C1);
                  }
                }
            }
          });
          sviti(d, s, f, q, U[s] + cx - hw, f * FH + y0, U[s] + cx + hw, f * FH + y1, 0, false, st);
          return;
        }
        // díra po výbuchu; v opraveném domě je zazděná
        const vedle = vs > 0 ? s + 1 : s - 1,
          kraj = f > 0 && top[vedle] != null && f >= top[vedle] && (vs > 0 ? q.b === tw : q.a === 0),
          dira = ruin0 > 0.35 && f > 0 && ro.ch((ruin0 - 0.25) * 0.2),
          otev = ((ud === 'otevreny' || ud === 'panel') && !sk) || (kraj && !stT && ro.ch(0.55 + 0.1 * (f - (top[vedle] ?? 0))));
        if (dira && stT > 1 && !kdoBydli(b, s, f, q.flat)) {
          ot.push([q.a, 0, q.b, FH]);
          potom.push(() => {
            zazdivka(q.a, q.b, c);
            okno(...ZAZDENO(q.a, q.b), st, P.ram, TAB.dvoj, { par: P.par, ost: P.ost, klid: true });
          });
          return;
        }
        if (otev || (dira && !kdoBydli(b, s, f, q.flat))) {
          ot.push([q.a, 0, q.b, FH]);
          potom.push(() => {
            if (ud === 'panel') return visiPanel(q.a, q.b, c);
            if (!otev && r.ch(0.35)) return zaplachta(q.a, q.b, 0.1, FH - 0.05, r.pick(['#4f6a5a', '#3f6f8a', '#7a6a48', '#6a4a40']));
            pokojVen(q.a, q.b, c);
            for (const x of [q.a, q.b])
              for (let y = 0; y < FH; y += 0.7)
                mn(
                  [
                    [x - 0.18, y],
                    [x + 0.2, y + 0.1],
                    [x + r.f(0.05, 0.3), y + 0.55],
                    [x - 0.22, y + 0.62]
                  ],
                  0.02,
                  dk(c, r.f(0.6, 0.85))
                );
          });
          return;
        }
        if (!hasWindow(q.type)) {
          const x = (q.a + q.b) / 2;
          ot.push([x - 0.3, 1.55, x + 0.3, 2.15]);
          potom.push(() =>
            okno(x - 0.3, 1.55, x + 0.3, 2.15, r.ch(0.25) ? 'broken' : 'dark', P.ram, TAB.jedno, { par: P.par, ost: P.ost, klid: true })
          );
          return;
        }
        const [cnt, ww] = (P.roz ?? ROZ)(w),
          pw = w / cnt,
          /** lodžie z půdorysu se pozná i zvenku: je zasklená */ lod = f > 0 && !!P.balk && q.type === 'lodzie',
          balk = lod ? BALK.sklo : P.balk,
          mel = lod || (f > 0 && !!P.balk && (q.type === 'obyvak' || q.type === 'garsonka') && (P.kde?.(s, f, kolikBalkonu++) ?? true)),
          vlevo = q.a < tw / 2,
          ko = cnt % 2 ? cnt >> 1 : vlevo ? 0 : cnt - 1,
          [bx0, bx1] =
            P.kam === 'okno'
              ? [q.a + ko * pw + 0.1, q.a + (ko + 1) * pw - 0.1]
              : P.kam === 'cely' || cnt < 2
                ? [q.a + 0.18, q.b - 0.18]
                : P.kam === 'stred'
                  ? [q.a + w * 0.2, q.b - w * 0.2]
                  : vlevo
                    ? [q.a + 0.18, q.a + w / 2]
                    : [q.a + w / 2, q.b - 0.18];
        let zakryt: [number, number] | null = null;
        if (mel) {
          pisBalkon(b, s, f, q.flat, [0, bx0, bx1]);
          potom.push(() => {
            const v = balk!(bx0, bx1, { c: P.bc?.(s, f) ?? c, c2: P.bc2, ram: P.bram, st, co, hrub: jemne < 0.62 });
            if (v) sviti(d, s, f, q, U[s] + v[0], f * FH + v[1], U[s] + v[2], f * FH + v[3], v[4], true, st);
            if (v) na(0, 0, v[4], () => zaZdi(b, s, f, q, 0, v[0], v[1], v[2], v[3], c, true));
          });
          if (balk === BALK.sklo) zakryt = [bx0, bx1];
        }
        for (let k = 0; k < cnt; k++) {
          const xm = q.a + (k + 0.5) * pw,
            x0 = xm - ww / 2,
            x1 = xm + ww / 2;
          if (zakryt && xm > zakryt[0] && xm < zakryt[1]) continue;
          ot.push([x0, oy0, x1, oy1]);
          potom.unshift(() => {
            okno(x0, oy0, x1, oy1, st, P.ram, tab, { zed: c, par: P.par, ost: P.ost, strop: FH });
            zaZdi(b, s, f, q, k, x0, oy0, x1, oy1, c, mel && xm > bx0 && xm < bx1);
            if (P.obl !== undefined) {
              const A = oblouk(ww, oy1 - oy0, P.obl, jemne > 0.7 ? 6 : 4);
              cipy(xm, oy0, oy1 + 0.01, A, 0.004, c);
              if (P.lemO !== undefined) {
                lemO(xm, oy0, A, 0.15, 0.045, P.lemO, jemne > 0.55 ? 0.045 : 0);
                if (jemne > 0.3)
                  for (const k of [-1, 1])
                    pl(
                      Math.min(xm + (k * ww) / 2, xm + k * (ww / 2 + 0.15)),
                      oy0,
                      Math.max(xm + (k * ww) / 2, xm + k * (ww / 2 + 0.15)),
                      oy0 + A[0][1],
                      0.045,
                      P.lemO,
                      0.9
                    );
              }
            }
            if (P.samb) (P.poPatrech ? (P.samb as (f: number) => Samb)(f) : (P.samb as Samb))(x0, oy0, x1, oy1);
            if (P.okn && !(mel && xm > bx0 && xm < bx1))
              okenice(x0, oy0, x1, oy1, P.okn[0], P.okn[1], Math.min(0.5, (pw - ww) / 2 - 0.12), P.samb ? 0.15 : 0.02);
          });
          sviti(d, s, f, q, U[s] + x0, f * FH + oy0, U[s] + x1, f * FH + oy1, 0, mel, st);
        }
      });
      // zdivo po barevných polích
      if (sk) zdivo(P.matS ?? 'hladka', 0, tw, 0, FH, ot, P.sokl, m);
      else {
        let a = 0;
        for (let i = 1; i <= R.length; i++) {
          if (i < R.length && P.zed(s, f, i) === P.zed(s, f, i - 1) && vO(f, R[i]) === vO(f, R[i - 1])) continue;
          zdivo(mat, R[a].a, R[i - 1].b, 0, FH, ot, Z(f, a, R[a]), m);
          a = i;
        }
      }
      if (P.spara !== undefined)
        spary(
          R.map(q => q.a),
          0,
          tw,
          0,
          FH,
          P.spara
        );
      P.patro?.(s, f, tw, R, ot);
      potom.forEach(q => q());
      g.pop();
    }
    if (top[s] < b.floors && !zadkem) sut(U[s], tw, top[s] * FH, b.D, P.zed(s, 1, 0));
    rez(d, s);
    if (os && !zadkem && os.s === s && (stT < 2 || os.d === 'porost') && !(stT && os.d === 'zavej')) osudVen(d, os);
    if (stT > 3 && !zadkem && PLOCHE.has(b.kind) && top[s] === b.floors) naStrese(U[s], U[s] + tw, b.floors * FH + 0.1, b.D, b.seed >>> 5);
  });
  // štít a střecha patří krajnímu vchodu
  stT = b.stav?.k[vs > 0 ? W.length - 1 : 0] ?? 0;
  zive = stT > 1 || ziv0;
  const kon = vs > 0 ? W.length - 1 : 0,
    vH = top[kon] * FH;
  if (d.clen !== 'uvnitr') naStit(vs > 0 ? b.L : 0, 0, b.D, () => P.stit(b.D, vH, top[kon]));
  if (zadkem) {
    stT = 0;
    if (!d.clen) kuly(d);
    return;
  }
  zada(d, P.zad ?? P.zed(0, 1, 0));
  for (const [x0, x1, s0, s1] of useky(d)) P.strecha(x0, x1, b.floors * FH, [s0 > 0, s1 < W.length - 1], s0, s1);
  if (P.navic) na(0, 0, b.D, P.navic);
  stT = 0;
  zkaza(d);
  if (!d.clen) kuly(d);
}
/** Štít z panelů: pole s malým rozdílem jasu a spáry, u rozbitých domů díry. */
function stitPanel(W: number, fl: number, ruin: number, c: (f: number, i: number) => Cl, sp: Cl | null, sokl: Cl, n = 3, ot: Otvor[] = []) {
  const w = W / n;
  for (let f = 0; f < fl; f++)
    for (let i = 0; i < n; i++) {
      const y = f * FH;
      const o = ot.filter(q => q[2] > i * w && q[0] < (i + 1) * w && q[3] > y && q[1] < y + FH);
      if (ruin > 0.5 && f > 1 && !o.length && stT < 2 && r.ch((ruin - 0.4) * 0.16)) {
        na(0, y, 0, () => pokojVen(i * w, (i + 1) * w, c(f, i)));
        continue;
      }
      if (o.length) {
        const k = dk(nater(f ? c(f, i) : sokl), r.f(0.96, 1.03));
        kusy(i * w, (i + 1) * w, y, y + FH, o, (a, b, ya, yb) => pl(a, ya, b, yb, 0, k, 1, 1, 0.01));
      } else pl(i * w, y, (i + 1) * w, y + FH, 0, nater(f ? c(f, i) : sokl), 0.97, 1.02, 0.05);
    }
  if (sp !== null) {
    for (let i = 0; i <= n; i++) pl(Math.max(0, i * w - 0.045), 0, Math.min(W, i * w + 0.045), fl * FH, 0.007, sp, 1, 1, 0.1);
    for (let f = 1; f < fl; f++) pl(0, f * FH - 0.045, W, f * FH + 0.045, 0.008, sp, 1, 1, 0.1);
  }
}
/** Mozaika na štít tak velká, jak se vejde; vrátí, jestli se vešla. */
function stitMozaika(
  W: number,
  H: number,
  styl: string,
  k: number,
  ruin: number,
  o: { ram?: Cl; px?: number; w?: number; pomer?: number; y?: number; z?: number } = {}
) {
  // vysoký dům má obraz větší a protáhlejší
  const v = H > 15 && o.y === undefined,
    w = Math.min(W - 1.8, (o.w ?? Math.min(W - 2.2, 8)) * (v ? 1.24 : 1)),
    h = Math.min(H - FH - (v ? 3.4 : 2.2), w * (o.pomer ?? 1.3) * (v ? 1.3 : 1));
  if (h < 4) return false;
  const y = o.y ?? Math.max(FH + 0.8, H - h - 1.6);
  na(0, 0, o.z ?? 0, () =>
    mozaika((W - w) / 2, y, w, h, MOZA[styl][k % MOZA[styl].length], { px: (o.px ?? 0.36) * (v ? 1.2 : 1), ram: o.ram, chybi: 0.015 + ruin * 0.1 })
  );
  return true;
}
/** Závěje, písek, ledopády a drobnosti u země podél průčelí i štítu. */
function uZeme(d: Dum, o: { c?: Cl; kolik?: number; led?: number; h?: number } = {}) {
  const { b, U, W, top } = d,
    y = -(b.y0 ?? 0),
    dv = d.doors.map(q => q.u),
    volno = (x: number, w: number) => dv.every(u => Math.abs(x - u) > w + 1.6);
  if (!zima && o.c === undefined) return;
  na(0, y, b.D, () => {
    for (let x = 1; x < b.L; x += r.f(2.4, 4.4) / (o.kolik ?? 1)) {
      const w = r.f(1.1, 2.4);
      if (volno(x, w * 0.8)) zavej(x, w, r.f(0.7, 1.5), r.f(0.25, 0.7) * (o.h ?? 1), o.c);
    }
  });
  naStit(vs > 0 ? b.L : 0, 0, b.D, () =>
    na(0, y, 0, () => {
      for (let x = 1.4; x < b.D; x += r.f(2.6, 4)) zavej(x, r.f(1.2, 2.4), r.f(0.6, 1.3), r.f(0.3, 0.8) * (o.h ?? 1), o.c);
    })
  );
  if (zima && o.led)
    for (let i = 0; i < o.led; i++) {
      const s = r.int(0, W.length - 1),
        x = U[s] + r.pick([0.35, W[s] - 0.35, W[s] * 0.375 - 0.1]);
      if (volno(x, 0.4)) na(0, 0, b.D, () => ledopad(x, top[s] * FH + 0.4, r.f(0.45, 0.85)));
    }
}

// ═════════════ kraje: panelové domy ═════════════
/** Obyčejné vybavení ploché střechy nad sekcemi s0..s1. */
function nahore(
  d: Dum,
  y: number,
  s0: number,
  s1: number,
  o: { vetrak?: Cl; hlavic?: number; anten?: number; navic?: ((x: number, y: number, z: number) => void)[]; kolik?: number }
) {
  const D = d.b.D;
  for (let s = s0; s <= s1; s++) {
    const U = d.U[s],
      w = d.W[s],
      Y = y + 0.05,
      X = osa(d, s) - U,
      // nad schodištěm stojí strojovna nebo kopule, věci patří vedle ní; druhá na opačnou stranu
      st0 = r.int(0, 1),
      vedle = (i: number) => ((i + st0) % 2 ? r.f(Math.min(X + 3.6, w - 2.2), w - 2) : r.f(2, Math.max(2.2, X - 3.6)));
    if (o.vetrak !== undefined) for (const x of [w * 0.2, w * 0.8]) vetrak(U + x, Y, D * 0.4, o.vetrak);
    for (let i = 0; i < (o.hlavic ?? 2); i++) hlavice(U + r.f(0.8, w - 0.8), Y, r.pick([D * 0.2, D * 0.7]) + r.f(-0.5, 0.5), r.f(0.6, 1.3));
    for (let i = 0; i < (o.anten ?? 2); i++) antena(U + r.f(1, w - 1), Y, r.f(1.5, D - 1.5), r.f(2, 4.2));
    const dira = d.b.ruin > 0.4 && r.ch(d.b.ruin * 1.1);
    if (dira) propad(U + vedle(1), Y, D * r.f(0.48, 0.56), r.f(1.2, 1.75));
    if (o.navic) for (let i = 0; i < (dira ? 1 : (o.kolik ?? 1)); i++) if (r.ch(0.75)) r.pick(o.navic)(U + vedle(i), Y, r.f(D * 0.35, D * 0.72));
    if (r.ch(0.5)) for (let i = 0; i < 3; i++) holub(U + r.f(1, w - 1), y + 0.75, D - 0.1);
  }
}
/** Propadlá plochá střecha: černá díra s ulámaným okrajem, holé trámy, zkroucená výztuž, suť a občas plachta. */
function propad(x: number, y: number, z: number, R: number) {
  const n = 12,
    q = Array.from({ length: n }, () => r.f(0.62, 1.12) * R),
    P = (i: number, h: number, p = 0): V3 => {
      const a = (-(i % n) / n) * TAU;
      return [x + Math.cos(a) * q[i % n] * 1.3 + p * vs, y + h, z + Math.sin(a) * q[i % n] + p];
    },
    o = g.nor.length;
  for (let i = 0; i < n; i++) t3(g, [x, y + 0.03, z], P(i, 0.03), P(i + 1, 0.03), '#0c0b0a');
  // zlomená hrana stropu na odvrácené straně: kreslí se do roviny střechy, posunutá ke kameře
  for (let i = 0; i < n; i++) {
    const a = (-(i + 0.5) / n) * TAU;
    if (Math.cos(a) * vs + Math.sin(a) < -0.2) {
      const c = od('#6d675c', 0.2);
      q4(g, P(i, 0.045), P(i + 1, 0.045), P(i + 1, 0.045, 0.3), P(i, 0.045, 0.3), c, c, dk(c, 0.45), dk(c, 0.45));
      q4(g, P(i, 0.045), P(i, 0.045, 0.3), P(i + 1, 0.045, 0.3), P(i + 1, 0.045), c, dk(c, 0.45), dk(c, 0.45), c);
    }
  }
  // na díru nesmí napadnout sníh, proto normála leží
  for (let i = o; i < g.nor.length; i += 3) ((g.nor[i] = 0), (g.nor[i + 1] = 0.2), (g.nor[i + 2] = 0.98));
  for (const k of [-0.45, 0.15, 0.6])
    if (r.ch(0.75))
      nos(
        g,
        [x + R * k * 1.2, y + 0.1, z - R * 1.05],
        [x + R * k * 1.2 + r.f(-0.3, 0.3), y + r.f(-0.05, 0.1), z + R * r.f(0.2, 1.05)],
        0.14,
        0.16,
        '#5d4a36'
      );
  for (let i = 0; i < 4; i++) {
    const A = P(r.int(0, n - 1), 0.05),
      m: V3 = [lp(A[0], x, 0.25), y + r.f(0.2, 0.5), lp(A[2], z, 0.25)];
    trub([A, m, [lp(A[0], x, 0.5), y + r.f(0, 0.4), lp(A[2], z, 0.5)]], 0.03, '#6a3f28', 3);
  }
  for (let i = 0; i < 6; i++) {
    const a = r.f(0, TAU),
      s = r.f(0.25, 0.6);
    g.push()
      .t(x + Math.cos(a) * R * r.f(1.2, 1.9), y + 0.1, z + Math.sin(a) * R * r.f(1, 1.4))
      .ry(r.f(0, 3))
      .rz(r.f(-0.3, 0.3));
    kr(-s, -0.05, s, 0.14, -s * 0.6, s * 0.6, od('#8a8375', 0.2));
    g.pop();
  }
  if (r.ch(0.4)) {
    const c = r.pick(['#4f6a5a', '#3f6f8a', '#7a6a48']),
      a = R * 0.75;
    q4(
      g,
      [x - a * 1.5, y + 0.16, z + a * 1.5],
      [x + a * 0.2, y + 0.3, z + a * 1.6],
      [x + a * 0.3, y + 0.34, z - a * 1.3],
      [x - a * 1.6, y + 0.18, z - a * 1.4],
      c,
      dk(c, 0.75),
      dk(c, 0.9),
      dk(c, 1.1)
    );
    for (const [u, w] of [
      [-1.4, 1.35],
      [-1.45, -1.25],
      [0.1, 1.4]
    ])
      kr(x + a * u - 0.16, y + 0.1, x + a * u + 0.16, y + 0.4, z + a * w - 0.12, z + a * w + 0.12, '#7a4a3a');
  }
}
/** Strojovna výtahu nad schodištěm. */
function strojovna(x: number, y: number, z: number, w: number, d: number, h: number, c: Cl, st: Cl, dv: Cl = '#4a3a2e') {
  kr(x - w / 2, y, x + w / 2, y + h, z - d / 2, z + d / 2, c, c, 0.85);
  kr(x - w / 2 - 0.2, y + h, x + w / 2 + 0.2, y + h + 0.2, z - d / 2 - 0.2, z + d / 2 + 0.2, st, '#6d6a62');
  na(x, y, z + d / 2 + 0.01, () => {
    pl(-w * 0.32, 0, -w * 0.32 + 0.85, 1.95, 0, dv, 0.8, 1);
    for (let i = 0; i < 3; i++) pl(w * 0.1, 1.1 + i * 0.28, w * 0.36, 1.28 + i * 0.28, 0, '#1b1a18');
  });
  if (zima) na(0, 0, z + d / 2 + 0.2, () => previs(x - w / 2 - 0.2, x + w / 2 + 0.2, y + h + 0.2, 0, 0.14));
}
/** Osa vchodu sekce podél domu. */
const osa = (d: Dum, s: number) => d.U[s] + entU(patro(d.b, s, 0));
const PAN: Record<string, (d: Dum) => Pod> = {
  // ——— Sever: syté bloky, bílé spáry, zasklené balkony ———
  sever: d => {
    const { b, v } = d,
      ry: Cl[][] = [
        ['#b9813a', '#a2492f', '#2f8285', '#c99b35'],
        ['#2d7f86', '#c79a38', '#a54c33', '#3b6d8c'],
        ['#c4923a', '#2f7c78', '#b1583a', '#b9813a']
      ],
      L = ry[(b.seed >>> 6) % 3],
      p = (b.seed >>> 9) % 4,
      sp = '#c3c8c8',
      zed = (s: number, f: number, i: number): Cl =>
        v === 0 ? L[(s + p) % 4] : v === 1 ? L[(p + ((s * 3 + i + f) % 2 ? 0 : 1)) % 4] : L[(p + (((s * 3 + i + f) >> 1) % 3)) % 4],
      bile = '#c9cdca';
    return {
      zed,
      sokl: '#6d6a62',
      spara: sp,
      ram: bile,
      tab: 'troj',
      balk: BALK.sklo,
      bc: (s, f) => (v === 1 ? bile : L[(s + f + p + 2) % 4]),
      bram: bile,
      kde: (_, __, k) => (v === 2 ? k % 3 !== 1 : true),
      co: ['lyze', 'bedny', 'drevo', 'ryby'],
      sch: 'okno',
      vchod: 'tambur',
      vo: { c: r.pick(['#7a5a3a', '#5d6f72', '#8a4a32']), c2: '#c3b48e', dv: '#4a2c22' },
      patro: (s, f, tw) => {
        // bílý lem mezi přízemím a patrem
        if (f === 1) kb(0, -0.12, tw, 0.12, 0, 0.09, bile);
        if (f && v === 0) for (const x of [0, tw]) pl(x - 0.14, 0, x + 0.14, FH, 0.012, bile);
        void s;
      },
      stit: (W, H, fl) => {
        const A = L[(p + d.W.length) % 4],
          B = L[(p + 2) % 4];
        if (v === 2) {
          // ledové hory přes celý štít
          stitPanel(W, fl, b.ruin, (f, i) => (f > fl * 0.62 ? '#2c4f74' : dk('#33688c', 1 + i * 0.03)), null, '#6d6a62');
          const y0 = FH + 0.1,
            Q = H - 1.2;
          kruh(W * 0.72, Q * 0.84, 1.15, 0.02, '#d3a640', 14);
          for (const [a, w, h, c1, c2] of [
            [0.16, 5.4, 0.66, '#cfd6d6', '#8fb2c2'],
            [0.62, 6.4, 0.52, '#dfe3e0', '#7fa6ba'],
            [0.36, 4.6, 0.34, A, dk(A, 0.7)],
            [0.88, 4, 0.36, B, dk(B, 0.7)]
          ] as const) {
            const x = W * a,
              hh = (Q - y0) * h,
              u = Math.max(0, x - w / 2),
              e = Math.min(W, x + w / 2),
              yy = (q: number) => y0 + hh * (1 - Math.abs(q - x) / (w / 2)),
              z = 0.024 + a * 0.004;
            mn(
              [
                [u, y0],
                [x, y0],
                [x, y0 + hh],
                [u, yy(u)]
              ],
              z,
              c1
            );
            mn(
              [
                [x, y0],
                [e, y0],
                [e, yy(e)],
                [x, y0 + hh]
              ],
              z,
              c2
            );
          }
          spary([0, W / 3, (2 * W) / 3, W], 0, W, 0, H, sp, 0.07, false);
          for (let f = 1; f < fl; f++) pl(0, f * FH - 0.035, W, f * FH + 0.035, 0.05, sp);
        } else {
          stitPanel(W, fl, b.ruin, (f, i) => (v === 1 ? ((f + i) % 2 ? A : B) : A), sp, '#6d6a62');
          stitMozaika(W, H, 'sever', b.seed >>> 5, b.ruin, { ram: bile });
        }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const A = L[(p + 1) % 4];
        plocha(x0, x1, 0, b.D, H, { c: v === 1 ? bile : A, h: 0.72, t: bile, kon: [!ot[0], !ot[1]] });
        nahore(d, H, s0, s1, {
          vetrak: '#7a4c38',
          hlavic: 3,
          anten: 2,
          navic: [holubnik as any, kramy, hlidka].map(f => (x: number, y: number, z: number) => (f as any)(x, y, z, '#5d7a78'))
        });
        if (b.floors > 5) for (let s = s0; s <= s1; s++) strojovna(osa(d, s), H, b.D * 0.42, 4.4, 3.4, 2.7, L[(s + p + 2) % 4], bile);
        else for (let s = s0; s <= s1; s++) komin(osa(d, s) + 1.6, H, b.D * 0.3, 2, '#7a4636', { w: 1.3, kour: r.ch(0.4) ? 0.8 : 0 });
      },
      navic: () => {}
    };
  },
  // ——— Střed: štuky a římsy, nebo šedý konstruktivismus ———
  stred: d => {
    const { b, v } = d,
      sede = v === 2,
      c = sede ? '#d3c6a2' : v ? '#c9a25a' : '#cdbd98',
      st = sede ? '#8d8470' : '#d8d2c0',
      cerv = sede ? '#b04a30' : '#8a3f2e';
    if (sede)
      return {
        zed: (_, f, i) => (i === 1 ? '#a08c68' : f % 2 ? c : dk(c, 1.05)),
        sokl: '#7a7264',
        ram: '#3a3a38',
        tab: 'pas',
        okno: [0.95, 2.25],
        roz: w => (w >= 6 ? [1, 4.7] : [1, Math.min(w - 0.7, 2.4)]),
        par: null,
        ost: '#4a4843',
        balk: BALK.pruh,
        kam: 'cely',
        kde: (s, f, k) => (s + f + (k & 1)) % 3 === 0,
        bc: () => '#e2dac4',
        bc2: cerv,
        co: ['pradlo', 'bedny', 'kytky', 'antena'],
        sch: 'pas',
        schC: '#8d897e',
        vchod: 'markyza',
        vo: { c: '#8d897e', c2: cerv, dv: '#2f3a40' },
        patro: (_, f, tw, __, ot) => {
          if (!f) return;
          // pásová okna spojují tmavé pruhy
          kusy(0, tw, 0.95, 2.25, ot, (a, e, ya, yb) => pl(a, ya, e, yb, 0.006, '#7d7462', 0.9, 1));
          kb(0, 2.25, tw, 2.37, 0, 0.12, st, { s: vs > 0 });
        },
        stit: (W, H, fl) => {
          const ot: Otvor[] = [];
          for (let f = 1; f < fl; f++) for (const x of [W * 0.16, W * 0.84]) ot.push([x - 0.9, f * FH + 0.95, x + 0.9, f * FH + 2.25]);
          stitPanel(W, fl, b.ruin, () => c, null, '#7a7264', 1, ot);
          // svislá prosklená věž a velké písmo
          for (const q of ot) okno(...q, stavOkna(b.ruin), '#3a3a38', TAB.pas, { klid: true, par: null });
          pl(W * 0.36, FH, W * 0.64, H, 0.03, cerv, 0.8, 1);
          for (let y = FH + 0.5; y < H - 2.4; y += 1.1) kb(W * 0.4, y, W * 0.6, y + 0.18, 0, 0.12, st);
          hodiny(W / 2, H - 1.35, 0.95, 0.05);
        },
        strecha: (x0, x1, H, ot, s0, s1) => {
          plocha(x0, x1, 0, b.D, H, { c: dk(c, 1.05), h: 0.6, t: '#b3a88e', kon: [!ot[0], !ot[1]] });
          nahore(d, H, s0, s1, { vetrak: '#6d6a64', anten: 1, navic: [(x, y, z) => susak(x, y, z, 4), kramy, (x, y, z) => sklenik(x, y, z)] });
          // schodišťové věže a kryté patro na sloupkách
          for (let s = s0; s <= s1; s++) {
            const x = osa(d, s);
            vezik(x - 1.6, x + 1.6, b.D - 3.4, b.D + 0.12, H, H + 3.1, '#8d897e', (w, h, S) => {
              if (S) return;
              pl(0.35, 0, w - 0.35, h - 0.5, 0.01, SKLO, 0.7, 1.5, 0.1, -0.9);
              for (let i = 0; i <= 3; i++) pl(lp(0.35, w - 0.35, i / 3) - 0.05, 0, lp(0.35, w - 0.35, i / 3) + 0.05, h - 0.5, 0.02, '#3a3a38');
              for (const y of [0.05, 0.95, 1.85]) pl(0.35, y, w - 0.35, y + 0.09, 0.02, '#3a3a38');
            });
            kr(x - 1.85, H + 3.1, x + 1.85, H + 3.32, b.D - 3.6, b.D + 0.4, st, '#5d5a54');
          }
          const X = vs > 0 ? x1 : x0;
          // rohová pergola
          for (let i = 0; i < 4; i++) {
            const x = X - vs * (0.6 + i * 1.5);
            for (const z of [1, b.D - 0.6]) kr(x - 0.13, H, x + 0.13, H + 2.5, z - 0.13, z + 0.13, '#8d897e');
            nos(g, [x, H + 2.6, 0.4], [x, H + 2.6, b.D], 0.2, 0.22, st);
          }
          for (const z of [1, b.D * 0.5, b.D - 0.6]) nos(g, [X - vs * 0.2, H + 2.8, z], [X - vs * 5.6, H + 2.8, z], 0.2, 0.18, st);
        }
      };
    const stresni = r.pick(['#5d7a66', '#7a4434', '#5f6a70']);
    return {
      zed: (s, f, i) => (v && i === 1 ? dk(c, 1.12) : f >= b.floors - 1 ? dk(c, 0.93) : c),
      sokl: '#8a8070',
      ram: '#d0cab8',
      tab: 'kriz',
      roz: w => (w >= 6 ? [2, 1.75] : [1, Math.min(w - 1, 1.8)]),
      poPatrech: true,
      samb: ((f: number) => SAMB.stuk(st, f === 1 ? 'troj' : f === 2 ? 'obl' : f === b.floors - 1 ? 'nic' : 'klenak')) as any,
      par: st,
      balk: b.floors > 6 ? BALK.kuzelky : BALK.kuzelky,
      kam: 'pul',
      kde: (s, f, k) => (v ? f === 2 || f === 4 || f === 7 : (f + (k >> 1)) % 2 === 0),
      bc: () => st,
      co: ['pradlo', 'kytky', 'bedny'],
      sch: 'oblouk',
      lemO: st,
      vchod: 'portal',
      vo: { c: st, c2: c, dv: '#5a3622' },
      patro: (s, f, tw) => {
        if (f === 0) {
          // bosáž v přízemí
          for (let k = 1; k < 5; k++) pl(0, k * 0.56 - 0.03, tw, k * 0.56 + 0.03, 0.005, '#5a5245');
        }
        if (f === 1) rimsa(0, tw, -0.2, 0.26, 0.22, st, { st: true });
        if (b.floors > 6 && f === b.floors - 2) rimsa(0, tw, -0.14, 0.2, 0.18, st);
        if (f === b.floors - 1) rimsa(0, tw, FH - 0.42, 0.36, 0.42, st, { zub: st, krok: 0.55, st: true });
        // lizény na rozhraní sekcí
        if (f)
          for (const x of s ? [0] : [0.3])
            (kb(x - 0.3, 0, x + 0.3, FH, 0, 0.13, st, { v: true }), f === b.floors - 1 && kb(x - 0.38, FH - 0.95, x + 0.38, FH - 0.72, 0, 0.2, st));
      },
      stit: (W, H, fl) => {
        const ot: Otvor[] = [];
        for (let f = 1; f < fl; f++)
          for (const x of [W * 0.27, W * 0.73]) if ((f + b.seed) % 3) ot.push([x - 0.75, f * FH + 0.88, x + 0.75, f * FH + 2.32]);
        stitPanel(W, fl, b.ruin, f => (f === fl - 1 ? dk(c, 0.93) : c), null, '#8a8070', 1, ot);
        for (let k = 1; k < 5; k++) pl(0, k * 0.56 - 0.03, W, k * 0.56 + 0.03, 0.005, '#5a5245');
        for (const x of [0, W - 0.55])
          for (let y = FH; y < H - 0.6; y += 0.62)
            kb(x + (x ? (Math.round(y) % 2 ? 0 : 0.14) : 0), y + 0.03, x + 0.55 - (x ? 0 : Math.round(y) % 2 ? 0 : 0.14), y + 0.6, 0, 0.08, st, {
              v: true
            });
        rimsa(0, W, FH - 0.2, 0.26, 0.22, st, { st: true });
        if (fl === b.floors) rimsa(0, W, H - 0.42, 0.36, 0.42, st, { zub: st, krok: 0.55, st: true });
        for (let f = 1; f < fl; f++)
          for (const x of [W * 0.27, W * 0.73]) {
            const y = f * FH;
            if ((f + b.seed) % 3 === 0) {
              pl(x - 0.75, y + 0.88, x + 0.75, y + 2.32, 0.004, dk(c, 0.82));
              SAMB.stuk(st, 'klenak')(x - 0.75, y + 0.88, x + 0.75, y + 2.32);
            } else {
              okno(x - 0.75, y + 0.88, x + 0.75, y + 2.32, stavOkna(b.ruin), '#d0cab8', TAB.kriz, { par: st, klid: true });
              SAMB.stuk(st, f === 1 ? 'troj' : 'klenak')(x - 0.75, y + 0.88, x + 0.75, y + 2.32);
            }
          }
        if (H > 12) (kruh(W / 2, H * 0.55, 1.5, 0.02, st, 16), kruh(W / 2, H * 0.55, 1.25, 0.03, dk(c, 0.8), 16), hodiny(W / 2, H * 0.55, 1, 0.05));
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const D = b.D;
        if (b.floors < 7) {
          const T = valba(x0, x1, 0, D, H + 0.05, 3.3, {
            typ: 'plech',
            c: stresni,
            m: 1.1,
            pr: 0.6,
            prk: st,
            otev: ot,
            der: b.ruin > 0.4 ? b.ruin * 0.8 : 0,
            plachta: b.ruin > 0.3 && r.ch(0.6) ? '#4f6a5a' : undefined
          });
          for (let s = s0; s <= s1; s++)
            for (const x of [0.24, 0.5, 0.76])
              if (x !== 0.5 || v)
                vikyr(d.U[s] + d.W[s] * x, H + 0.55, D - 0.55, T, 1.5, 1.15, 0.55, {
                  zed: c,
                  ram: st,
                  kr: { typ: 'plech', c: stresni },
                  lem: st,
                  tvar: s % 2 ? 'oblouk' : 'sedlo'
                });
          for (let s = s0; s <= s1; s++)
            for (const x of [0.36, 0.64]) komin(d.U[s] + d.W[s] * x, H + 2, D * 0.36, 2.3, '#8a5a44', { w: 0.9, hlava: st });
          // věžička s hodinami nad vchodem
          const x = osa(d, v ? s0 : (s0 + s1) >> 1);
          vezik(x - 1.75, x + 1.75, D - 3.6, D + 0.1, H - 0.05, H + 4.1, c, (w, h, S) => {
            for (const u of [0, w - 0.4]) kb(u, 0, u + 0.4, h, 0, 0.1, st, { v: true });
            kb(-0.15, h - 0.35, w + 0.15, h, 0, 0.25, st, { s: true });
            hodiny(w / 2, h * 0.56, 1.05, 0.04);
            if (!S) kb(0.5, 0.5, w - 0.5, 0.7, 0, 0.2, st);
          });
          stan(x, D - 1.75, H + 4.05, 2.15, 2.6, 4, { typ: 'plech', c: stresni }, PI / 4);
          spice(x, H + 6.5, D - 1.75, 1.6, '#b89a4a', b.seed & 64 ? 'hvezda' : 'kohout');
        } else {
          plocha(x0, x1, 0, D, H, { c: st, h: 0.9, t: st, tvar: 'zuby', kon: [!ot[0], !ot[1]], bezLedu: false });
          nahore(d, H, s0, s1, {
            vetrak: '#8a5a44',
            anten: 1,
            navic: [(x, y, z) => susak(x, y, z, 4), (x, y, z) => holubnik(x, y, z, '#6d8a78'), (x, y, z) => sklenik(x, y, z)]
          });
          for (let s = s0; s <= s1; s++) {
            const x = osa(d, s);
            vezik(x - 2, x + 2, D * 0.3, D * 0.3 + 4, H, H + 3.2, c, (w, h, S) => {
              for (const u of [0, w - 0.4]) kb(u, 0, u + 0.4, h, 0, 0.1, st, { v: true });
              kb(-0.15, h - 0.35, w + 0.15, h, 0, 0.25, st, { s: true });
              if ((s - s0) % 2 && S === false) hodiny(w / 2, h * 0.52, 0.95, 0.04);
              else {
                const A = oblouk(1.4, 2.1, 0, 6);
                mn(
                  A.map(([p, q]): V2 => [w / 2 + p, 0.35 + q])
                    .concat([
                      [w / 2 + 0.7, 0.35],
                      [w / 2 - 0.7, 0.35]
                    ] as V2[])
                    .reverse(),
                  0.02,
                  SKLO,
                  0.1,
                  -0.8
                );
                lemO(w / 2, 0.35, A, 0.18, 0.05, st);
              }
            });
            stan(x, D * 0.3 + 2, H + 3.2, 2.3, 2.5, 4, { typ: 'plech', c: stresni });
            spice(x, H + 5.6, D * 0.3 + 2, 1.7, '#b89a4a', (s + b.seed) % 2 ? 'hvezda' : 'koule');
          }
        }
      }
    };
  },
  // ——— Východní Sibiř: klády, okenice, strmá střecha ———
  vsibir: d => {
    const { b, v } = d,
      c = ['#a07c58', '#94805f', '#ab8560'][(b.seed >>> 6) % 3],
      barva = SIBIR[v],
      sv = '#c9c0a8',
      m = b.floors > 6 ? 2 : 1.25,
      D = b.D,
      samb = SAMB.vyrez(v === 1 ? sv : v === 2 ? sv : '#c4bda6', barva, v, 0.17);
    return {
      mat: v === 1 ? 'prkna' : 'srub',
      m,
      zed: (_, f, i) => (v === 2 && f >= b.floors - 2 ? dk('#7a6448', 1) : i === 1 ? dk(c, 0.92) : c),
      sokl: v === 0 ? dk(c, 0.72) : '#7d776a',
      matS: v === 0 ? 'srub' : 'kamen',
      ram: sv,
      tab: 'sest',
      roz: w => (w >= 6 ? [2, 1.35] : [1, Math.min(w - 1.5, 1.4)]),
      okno: [0.86, 2.18],
      samb,
      okn: [barva, dk(barva, 0.7)],
      par: sv,
      balk: ((x0, x1) =>
        pavlac(x0, x1, 1.05, { c: '#7d5e40', c2: v === 1 ? '#3f7a58' : sv, pole: 1.5, vzor: v, h: 2.35, co: ['drevo', 'pradlo', 'lyze'] })) as Balkon,
      kde: (s, f, k) => (f + s + (k & 1)) % 2 === 0,
      sch: 'okno',
      vchod: 'krylecko',
      vo: { c: '#7a5c3e', c2: SIBIR[v], dv: '#4a3626' },
      patro: (s, f, tw) => {
        // svislé stažení klád mezi sekcemi
        if (f && v !== 1) for (const x of s ? [0] : []) kb(x - 0.2, 0, x + 0.2, FH, 0, 0.22, dk(c, 0.85), { v: true });
        if (f && (f === 1 || (b.floors > 6 && f % 3 === 1))) {
          kb(0, -0.14, tw, 0.12, 0, 0.18, '#7d6248', { s: vs > 0 });
          krajka(0, tw, -0.12, -0.26, 0.42, 0.19, sv);
        }
      },
      stit: (W, H, fl) => {
        const mt: Mat = v === 1 ? 'prkna' : 'srub';
        zdivo(v === 0 ? 'srub' : 'kamen', 0, W, 0, FH, [], v === 0 ? dk(c, 0.72) : '#7d776a', m);
        const ot: Otvor[] = [];
        for (let f = 1; f < fl; f++) for (const x of [0.28, 0.72]) ot.push([W * x - 0.65, f * FH + 0.86, W * x + 0.65, f * FH + 2.18]);
        zdivo(mt, 0, W, FH, H, ot, c, m);
        for (const q of ot) {
          okno(...q, stavOkna(b.ruin), sv, TAB.sest, { klid: true, par: sv });
          samb(...q);
          okenice(...q, barva, dk(barva, 0.7), 0.42, 0.17);
        }
        // konce klád na rozích
        if (v !== 1)
          for (const x of [0.12, W - 0.12])
            for (let y = 0.1; y < H; y += 0.28 * m) kruh(x, y + 0.13 * m, 0.13 * m, 0.14, '#9a7a54', 6, 0.13 * m, '#7a5a3a');
        kb(0, FH - 0.14, W, FH + 0.12, 0, 0.18, '#7d6248', { s: vs > 0 });
        krajka(0, W, FH - 0.12, -0.26, 0.42, 0.19, sv);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = b.floors > 6 ? 5.2 : 6,
          sc = r.pick(STARA),
          T = sedlo(x0, x1, 0, D, H, h, {
            typ: 'prkna',
            c: sc,
            m: 1.7,
            pr: 0.5,
            ps: 0.7,
            prk: '#8a6a48',
            kraj: sv,
            otev: ot,
            der: b.ruin > 0.4 ? b.ruin * 0.8 : 0,
            plachta: b.ruin > 0.3 && r.ch(0.6) ? '#4f6a5a' : undefined
          });
        // štít s podkrovním oknem a sluncem
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit(v === 1 ? 'prkna' : 'desky', 0, D, H, h, '#7a6448', 1.4);
            kb(-0.2, H - 0.12, D + 0.2, H + 0.16, 0, 0.24, '#8a6a48', { s: vs > 0 });
            krajka(0, D, H - 0.1, -0.28, 0.42, 0.25, sv);
            const m = D / 2;
            okno(m - 0.55, H + 0.9, m + 0.55, H + 2.1, 'dark', sv, TAB.kriz, { klid: true, par: sv });
            samb(m - 0.55, H + 0.9, m + 0.55, H + 2.1);
            for (let i = 0; i < 9; i++) {
              const a = PI * (0.06 + (0.88 * i) / 8);
              cara(
                m + Math.cos(a) * 0.45,
                H + 2.95 + Math.sin(a) * 0.4,
                m + Math.cos(a) * 1.15,
                H + 2.95 + Math.sin(a) * 1.05,
                0.16,
                0.06,
                i % 2 ? sv : barva
              );
            }
            kruh(m, H + 2.95, 0.4, 0.07, sv, 10);
          });
        for (let s = s0; s <= s1; s++) {
          // příčný štít nad vchodem
          const x = osa(d, s),
            w = 2.3,
            hh = Math.min(h - 0.6, 3.5);
          pricny(x, H, D + 0.25, w, hh, T, { typ: 'prkna', c: sc, m: 1.3 }, '#8a6a48', sv, () => {
            trojstit('desky', -w, w, 0, hh, '#7a6448', 1.2);
            okno(-0.5, 0.5, 0.5, 1.55, 'dark', sv, TAB.kriz, { klid: true, par: sv });
            SAMB.vyrez(sv, barva, 2, 0.13)(-0.5, 0.5, 0.5, 1.55);
          });
          for (const k of [0.2, 0.8])
            komin(d.U[s] + d.W[s] * k, H + h * 0.42, D * 0.34, h * 0.78, '#8a5240', { w: 0.95, d: 0.8, kour: r.ch(0.5) ? 1.1 : 0 });
        }
        for (const x of [x0 - 0.5, x1 + 0.5]) konik(x, H + h + 0.1, D / 2, '#8a6a48');
      }
    };
  }
};
/** Štít do ulice: krátká sedlová střecha s hřebenem kolmo na průčelí, zajetá do hlavní střechy se sklonem T. */
function pricny(x: number, y: number, zf: number, w: number, h: number, T: number, k: KR, pk: Cl, kraj: Cl | undefined, f: () => void, ps = 0.4) {
  const o = 0.35,
    t = h / w,
    ey = y - o * t,
    zH = zf - h / T,
    zE = (yy: number) => zf - Math.max(0, yy - y) / T;
  const A: V3 = [x - w - o, ey, zf + ps],
    B: V3 = [x + w + o, ey, zf + ps],
    V1: V3 = [x, y + h, zf + ps],
    V2_: V3 = [x, y + h, zH],
    a: V3 = [x - w - o, ey, zE(ey)],
    b: V3 = [x + w + o, ey, zE(ey)];
  krytina(B, b, V2_, V1, { ...k, plachta: undefined });
  krytina(a, A, V1, V2_, { ...k, plachta: undefined });
  t3(g, A, V1, a, '#2a241d');
  q4(g, a, V2_, V1, A, '#2a241d');
  q4(g, V1, V2_, b, B, '#2a241d');
  trub([V2_, V1], 0.1, pk, 4);
  na(0, 0, zf + ps, () => {
    for (const s of [-1, 1]) {
      const P: V2 = [x + s * (w + o), ey - 0.22],
        Q: V2 = [x, y + h - 0.22];
      s < 0
        ? q4(g, [P[0], P[1], 0], [Q[0], Q[1], 0], [Q[0], Q[1] + 0.3, 0], [P[0], P[1] + 0.3, 0], pk)
        : q4(g, [Q[0], Q[1], 0], [P[0], P[1], 0], [P[0], P[1] + 0.3, 0], [Q[0], Q[1] + 0.3, 0], pk);
      if (kraj !== undefined) {
        const n = Math.max(3, Math.round(Math.hypot(w, h) / 0.36));
        for (let i = 0; i < n; i++) {
          const u = (q: number): V2 => [lp(P[0], Q[0], q), lp(P[1], Q[1], q)],
            p = u(i / n),
            q = u((i + 1) / n),
            m: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.26, 0.01];
          s < 0 ? t3(g, [p[0], p[1], 0.01], m, [q[0], q[1], 0.01], kraj) : t3(g, [q[0], q[1], 0.01], m, [p[0], p[1], 0.01], kraj);
        }
      }
    }
  });
  if (zima)
    trub(
      [
        [A[0], A[1] + 0.12, A[2]],
        [V1[0], V1[1] + 0.12, V1[2]],
        [B[0], B[1] + 0.12, B[2]]
      ],
      0.09,
      '#b9c5ce',
      4
    );
  na(x, y, zf, f);
}
/** Vyřezávaný koník na hřebeni. */
function konik(x: number, y: number, z: number, c: Cl) {
  naStit(x, z - 1, z + 1, () => {
    const P: V2[] = [
      [0.75, -0.3],
      [1.25, -0.3],
      [1.3, 0.2],
      [1.12, 0.62],
      [0.9, 0.78],
      [0.55, 0.56],
      [0.62, 0.42],
      [0.86, 0.46],
      [0.8, 0.1]
    ];
    ext(g, P, 0.14, c, dk(c, 0.7));
  });
}

Object.assign(PAN, {
  // ——— Povolží: bílá a červená cihla do vzoru, plechová střecha ———
  povolzi: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#c9c1b0',
      ce = '#9a4430',
      A = v === 1 ? ce : bi,
      B = v === 1 ? bi : ce,
      kr2 = r.pick(['#4c7060', '#7c3f30', '#5c7284']),
      m = b.floors > 6 ? 2 : 1.3;
    return {
      mat: 'cihla',
      m,
      zed: (_, f, i) => (v === 2 ? (f % 2 ? ce : bi) : i === 1 ? dk(A, 0.94) : A),
      sokl: v === 1 ? '#8f8a7c' : '#7f3a2a',
      matS: v === 1 ? 'kamen' : 'cihla',
      ram: '#cdc8b8',
      tab: 'kriz',
      roz: w => (w >= 6 ? [2, 1.6] : [1, Math.min(w - 1.2, 1.7)]),
      samb: SAMB.cihla(v === 2 ? '#d5cebd' : B, v === 2 ? '#7f3626' : dk(B, 0.86), true),
      par: '#cfc8b6',
      balk: BALK.mriz,
      kam: 'pul',
      kde: (s, f, k) => (v === 1 ? f % 2 === 1 : (f + s + (k & 1)) % 3 !== 0),
      bc: () => '#2f4a44',
      bc2: '#9a9484',
      co: ['pradlo', 'kytky', 'bedny', 'koberec'],
      sch: 'oblouk',
      lemO: v === 2 ? '#d5cebd' : B,
      vchod: 'kokosnik',
      vo: { c: B, c2: A, dv: kr2 },
      patro: (s, f, tw) => {
        // cihelný vlys: řada kosočtverců mezi dvěma pásky
        if (f === 1 || f === b.floors - 1 || (b.floors > 6 && f % 3 === 1)) {
          const y = f === b.floors - 1 && f > 1 ? FH - 0.36 : -0.18;
          kb(0, y - 0.1, tw, y, 0, 0.1, B, { v: true });
          kb(0, y + 0.3, tw, y + 0.4, 0, 0.12, B, { s: vs > 0 });
          pl(0, y, tw, y + 0.3, 0.02, A);
          const n = Math.round(tw / 0.5);
          for (let i = 0; i < n; i++) kos(((i + 0.5) * tw) / n, y + 0.15, 0.36, 0.27, 0.03, i % 2 ? B : dk(B, 0.75));
        }
        // zubaté pilastry na rozhraní sekcí
        if (f)
          for (const x of s ? [0] : [0.28])
            for (let k = 0; k < 6; k++)
              pl(x - (k % 2 ? 0.2 : 0.32), (k * FH) / 6, x + (k % 2 ? 0.2 : 0.32), ((k + 1) * FH) / 6, 0.035, B, 0.95, 1.02, 0.08);
      },
      stit: (W, H, fl) => {
        stitPanel(W, fl, b.ruin, f => (v === 2 ? (f % 2 ? ce : bi) : A), null, v === 1 ? '#8f8a7c' : '#7f3a2a', 1);
        for (let y = 0.31 * m; y < H; y += 0.31 * m) pl(0, y - 0.02, W, y + 0.03 * m, 0.005, A, 0.76);
        // síť kosočtverců přes celou plochu
        const px = 0.34;
        vzor(0.5, FH + 0.5, W - 1, H - FH - 1.2, px, 0.02, (i, j, nx) => {
          const x = Math.abs(i - (nx - 1) / 2),
            q = 5,
            u = (x + j) % (2 * q),
            t = (x - j + 400 * q) % (2 * q),
            s = Math.min(Math.abs(u - q), Math.abs(t - q));
          return s === 0 ? B : u < 1 && t < 1 ? B : (u === 1 || u === 9) && (t === 1 || t === 9) ? (dk(B, 0.8) as any) : null;
        });
        for (const x of [0.28, W - 0.28])
          for (let y = FH, k = 0; y < H; y += FH / 6, k++)
            pl(x - (k % 2 ? 0.2 : 0.28), y, x + (k % 2 ? 0.2 : 0.28), Math.min(H, y + FH / 6), 0.035, B, 0.95, 1.02, 0.08);
        if (H > 9) stitMozaika(W, H - 0.4, 'povolzi', b.seed >>> 5, b.ruin, { ram: B, w: 5.6, pomer: 1.24, px: 0.3, z: 0.04 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        if (b.floors > 6) {
          plocha(x0, x1, 0, D, H, { c: A, h: 1, t: '#8a857a', tvar: 'zuby', kon: [!ot[0], !ot[1]] });
          na(0, H, D + 0.06, () => {
            for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.8) kos(x, 0.36, 0.5, 0.46, 0.01, B);
          });
          nahore(d, H, s0, s1, {
            vetrak: '#8a3f2e',
            anten: 1,
            navic: [(x, y, z) => susak(x, y, z, 4), (x, y, z) => holubnik(x, y, z, '#4c7060'), kramy]
          });
          for (let s = s0; s <= s1; s++) {
            const x = osa(d, s);
            vezik(x - 2, x + 2, D * 0.28, D * 0.28 + 4, H, H + 2.9, A, (w, h) => {
              SAMB.cihla(B, dk(B, 0.86))(w / 2 - 0.55, 0.7, w / 2 + 0.55, 1.9);
              pl(w / 2 - 0.55, 0.7, w / 2 + 0.55, 1.9, 0.02, SKLO, 0.7, 1.5, 0.1, -0.9);
              kb(-0.15, h - 0.3, w + 0.15, h, 0, 0.2, B, { s: true });
            });
            stan(x, D * 0.28 + 2, H + 2.9, 2.35, 2.9, 4, { typ: 'plech', c: kr2 });
            spice(x, H + 5.7, D * 0.28 + 2, 1, '#b0964e', 'kohout');
          }
          return;
        }
        const h = 3.4,
          T = sedlo(x0, x1, 0, D, H, h, {
            typ: 'plech',
            c: kr2,
            pr: 0.45,
            ps: 0.35,
            prk: '#cdc6b4',
            kraj: '#cdc6b4',
            otev: ot,
            der: b.ruin > 0.4 ? b.ruin * 0.8 : 0,
            plachta: b.ruin > 0.3 && r.ch(0.6) ? '#4f6a5a' : undefined
          });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('cihla', 0, D, H, h, A, 1);
            kb(0, H - 0.1, D, H + 0.2, 0, 0.16, B, { s: true });
            for (let k = 0; k < 5; k++)
              for (const s of [-1, 1]) {
                const x = D / 2 + s * (D * 0.4 - k * 0.92);
                kb(x - 0.3, H + 0.2, x + 0.3, H + 0.45 + k * 0.52, 0, 0.09, B);
              }
            kruh(D / 2, H + 1.35, 0.85, 0.04, B, 14);
            kruh(D / 2, H + 1.35, 0.58, 0.05, '#1c2830', 12, 0.58, '#101518', -0.9);
            pl(D / 2 - 0.04, H + 0.8, D / 2 + 0.04, H + 1.9, 0.06, '#cdc8b8');
            pl(D / 2 - 0.55, H + 1.31, D / 2 + 0.55, H + 1.39, 0.06, '#cdc8b8');
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          pricny(x, H, D + 0.2, 2.1, 2.5, T, { typ: 'plech', c: kr2 }, '#cdc6b4', '#cdc6b4', () => {
            trojstit('cihla', -2.1, 2.1, 0, 2.5, A, 1);
            const P = oblouk(0.9, 1.2, 0, 6);
            mn(
              P.concat([
                [0.45, 0],
                [-0.45, 0]
              ] as V2[])
                .map(([a, q]): V2 => [a, q + 0.4])
                .reverse(),
              0.02,
              SKLO,
              0.1,
              -0.9
            );
            lemO(0, 0.4, P, 0.2, 0.04, B, 0.04, dk(B, 0.8));
          });
          for (const k of [0.18, 0.82])
            komin(d.U[s] + d.W[s] * k, H + h * 0.5, D * 0.36, h * 0.7 + 0.6, '#8f4632', { w: 0.95, pruh: '#cfc8b6', kour: r.ch(0.35) ? 0.9 : 0 });
        }
      }
    };
  },
  // ——— Ural: tmavá cihla, beton, rez, žebříky a potrubí ———
  ural: d => {
    const { b, v } = d,
      D = b.D,
      ci = ['#875342', '#775046', '#905c46'][(b.seed >>> 6) % 3],
      be = '#918d83',
      rz = '#8a4a26',
      zd = v === 1 ? be : ci,
      m = b.floors > 6 ? 2.2 : 1.4;
    return {
      mat: v === 1 ? 'hladka' : 'cihla',
      m,
      zed: (s, f, i) => (v === 1 ? (i === 1 ? '#6d6a63' : (s + f) % 4 === 0 ? '#8d8272' : be) : v === 2 && i === 1 ? '#7b786f' : ci),
      sokl: v === 1 ? '#5b4a42' : '#6a675f',
      spara: v === 1 ? '#3d3a35' : undefined,
      ram: v === 1 ? '#6a4030' : '#8f8878',
      tab: 'dvoj',
      samb: SAMB.ocel('#5a3828', zd),
      par: '#5a4a40',
      balk: BALK.zelezo,
      kde: (s, f, k) => (v === 2 ? f > 1 && k % 2 === 0 : (f * 2 + s + k) % 3 !== 0),
      bc: (s, f) => [rz, '#6d4632', '#7f5a34', '#5f5e58'][(s * 2 + f + (b.seed >>> 9)) % 4],
      co: ['bedny', 'pradlo', 'sud', 'pytle', 'antena'],
      sch: v === 1 ? 'pas' : 'okno',
      schC: '#5d5a54',
      vchod: 'ocel',
      vo: { c: '#5a4338', c2: '#9a5a30', dv: '#4a5450' },
      patro: (s, f, tw) => {
        if (!f) return;
        // betonový věnec a ocelové pásy s nýty
        if (v !== 1) {
          kb(0, -0.2, tw, 0.16, 0, 0.09, be, { s: vs > 0 });
          stekance(0, tw, -0.2, 5, '#3f2a20', 1.1);
        } else stekance(0, tw, FH - 0.1, 7, '#5a4030', 2.2);
        for (const x of s ? [0] : [0.22]) {
          kb(x - 0.24, 0, x + 0.24, FH, 0, 0.12, v === 1 ? '#5a4338' : be, { v: true });
          if (v === 1) for (let k = 0; k < 4; k++) kos(x, 0.35 + k * 0.7, 0.16, 0.16, 0.13, '#8a6248');
        }
      },
      navic: () => {
        // požární schodiště na rozhraní sekcí nebo u kraje
        const S = d.W.map((_, s) => s).filter(s => d.top[s] > 2);
        for (const s of S) if ((s + (b.seed >>> 4)) % 2 === 0) pozarni(d.U[s] + d.W[s] * 0.5 + (r.ch(0.5) ? 2.7 : -2.7), 1, d.top[s], '#5d3a28');
        // hlavní řad po fasádě
        const y = 2.98;
        d.W.forEach((w, s) => {
          trub(
            [
              [d.U[s], y, 0.34],
              [d.U[s] + w, y, 0.34]
            ],
            0.2,
            '#7a4a30',
            6
          );
          for (let x = 1.4; x < w; x += 3.2) {
            kb(d.U[s] + x - 0.07, y - 0.5, d.U[s] + x + 0.07, y - 0.18, 0, 0.42, '#3a2c24', { s: false });
            trub(
              [
                [d.U[s] + x + 1.4, y, 0.34],
                [d.U[s] + x + 1.54, y, 0.34]
              ],
              0.27,
              '#4a2e20',
              6
            );
          }
          const X = d.U[s] + (s % 2 ? 0.6 : w - 0.6),
            h = d.top[s] * FH;
          trub(
            [
              [X, y, 0.34],
              [X, h - 0.3, 0.3],
              [X, h + 1.1, 0.3],
              [X, h + 1.4, -0.9]
            ],
            0.15,
            '#6d4634',
            6
          );
          for (let yy = y + 2; yy < h; yy += 2.6)
            trub(
              [
                [X, yy, 0.31],
                [X, yy + 0.16, 0.31]
              ],
              0.22,
              '#3f2a20',
              6
            );
        });
      },
      stit: (W, H, fl) => {
        stitPanel(W, fl, b.ruin, () => zd, v === 1 ? '#3d3a35' : null, v === 1 ? '#5b4a42' : '#6a675f', v === 1 ? 3 : 1);
        if (v !== 1) {
          for (let y = 0.31 * m; y < H; y += 0.31 * m) pl(0, y - 0.02, W, y + 0.03 * m, 0.005, zd, 0.72);
          for (let f = 1; f < fl; f++) kb(0, f * FH - 0.2, W, f * FH + 0.16, 0, 0.09, be, { s: vs > 0 });
        }
        for (const x of [0.25, W - 0.25]) kb(x - 0.25, 0, x + 0.25, H, 0, 0.13, v === 1 ? '#5a4338' : be, { v: true });
        // svislá roura a ventily
        const u = W * (vs > 0 ? 0.16 : 0.84);
        trub(
          [
            [u, 0.2, 0.4],
            [u, H - 0.6, 0.4],
            [u, H + 1.6, 0.4]
          ],
          0.32,
          '#7a4a30',
          7
        );
        for (let y = 1.8; y < H; y += 2.9)
          (trub(
            [
              [u, y, 0.4],
              [u, y + 0.2, 0.4]
            ],
            0.42,
            '#452c20',
            7
          ),
            kb(u - 0.4, y + 0.6, u + 0.4, y + 0.72, 0, 0.42, '#3a2c24', { s: false }));
        na(u, 1.35, 0.86, () => {
          for (let i = 0; i < 6; i++) cara(0, 0, Math.cos((i * PI) / 3) * 0.32, Math.sin((i * PI) / 3) * 0.32, 0.07, 0, '#a8392a');
        });
        if (!stitMozaika(W, H, 'ural', b.seed >>> 5, b.ruin, { ram: '#5a4338', w: 6.2, pomer: v === 1 ? 1.2 : 1.3, z: 0.1 })) return;
        stekance(1, W - 1, H - 0.2, 8, '#3f2a20', 2.6);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const sed = v === 0 && b.floors < 7;
        if (sed) {
          const h = 3.2;
          sedlo(x0, x1, 0, D, H, h, {
            typ: 'eternit',
            c: '#66605a',
            pr: 0.45,
            ps: 0.3,
            prk: '#5a4338',
            otev: ot,
            der: b.ruin > 0.35 ? b.ruin * 0.9 : 0.12,
            plachta: r.ch(0.5) ? '#5a6a4a' : undefined
          });
          if (vs > 0 ? !ot[1] : !ot[0])
            naStit(vs > 0 ? x1 : x0, 0, D, () => {
              trojstit('cihla', 0, D, H, h, ci, 1);
              kb(0, H - 0.16, D, H + 0.16, 0, 0.12, be, { s: true });
              for (const [x, w] of [[D / 2, 0.8]])
                (pl(x - w, H + 0.6, x + w, H + 1.9, 0.02, '#1a1a19'), SAMB.ocel('#5a3828', ci)(x - w, H + 0.6, x + w, H + 1.9));
              for (let i = 0; i < 5; i++) pl(D / 2 - 0.8, H + 0.68 + i * 0.25, D / 2 + 0.8, H + 0.78 + i * 0.25, 0.03, '#5d5a54');
            });
          for (let s = s0; s <= s1; s++)
            for (const k of [0.16, 0.5, 0.84])
              komin(d.U[s] + d.W[s] * k, H + h * 0.45, D * 0.34, h * 0.6 + r.f(1, 2.2), '#5f3f34', {
                w: 1.15,
                d: 0.9,
                hlava: '#4a453e',
                kour: r.ch(0.3) ? 1.1 : 0
              });
        } else {
          plocha(x0, x1, 0, D, H, { c: v === 1 ? '#5a4338' : be, h: 0.75, t: '#6a4a38', deck: '#46433e', kon: [!ot[0], !ot[1]] });
          nahore(d, H, s0, s1, { vetrak: '#5f3f34', hlavic: 4, anten: 1, navic: [kramy, hlidka, (x, y, z) => holubnik(x, y, z, '#6d5a40')] });
          for (let s = s0; s <= s1; s++) {
            const x = osa(d, s);
            if (b.floors > 6) strojovna(x, H, D * 0.4, 4.6, 3.6, 2.8, '#6f6c64', '#5a4338');
            if ((s + (b.seed >>> 7)) % 2 === 0) nadrz(x - 4.4, H + 0.05, D * 0.5, 1.35, 2.2, '#7d5a44', { pas: '#a8542a' });
            // střešní potrubí
            trub(poStrese(d, s, s0, s1, H, H + 0.55, D * 0.72, x + 2.6, x + 4.2, 0.75), 0.17, '#7a4a30', 6);
          }
        }
        // vysoký plechový komín
        const X = vs > 0 ? x1 - 2.4 : x0 + 2.4,
          h = b.floors > 6 ? 8.5 : 7;
        g.push().t(X, H, D * 0.3);
        g.lathe(
          [
            [0.62, 0],
            [0.5, h - 0.4],
            [0.6, h - 0.3],
            [0.6, h]
          ],
          '#6d4836',
          { seg: 10, ao: 0.1 }
        );
        for (const y of [h * 0.35, h * 0.65]) g.at(0, y, 0, g => g.cyl(0.62, 0.64, 0.18, '#3c2a22', { seg: 10, open: true }));
        g.at(0, h * 0.86, 0, g => g.cyl(0.56, 0.56, 0.7, '#b8b2a2', { seg: 10, open: true, ao: 0 }));
        g.pop();
        sanyrak(X, H + h + 0.02, D * 0.3, 0.52);
        for (const a of [0.6, 2.7, 4.8])
          trub(
            [
              [X, H + h * 0.66, D * 0.3],
              [X + Math.cos(a) * 3, H + 0.1, D * 0.3 + Math.sin(a) * 2.6]
            ],
            0.03,
            '#2a2522',
            3
          );
        if (r.ch(0.5)) dym(X, H + h, D * 0.3, 1.5);
      }
    };
  },
  // ——— Západní Sibiř: světlý prefabrikát, modré a oranžové pruhy, luxfery ———
  zsibir: d => {
    const { b, v } = d,
      D = b.D,
      sv = ['#d2d0c4', '#d6cdb8', '#c6cccb'][(b.seed >>> 6) % 3],
      mo = '#3576b2',
      or = '#dc7428',
      z = 0.55;
    return {
      zed: (s, f, i) =>
        v === 2
          ? ((s * 3 + i) * 7 + f * 5) % 11 < 3
            ? mo
            : ((s * 3 + i) * 5 + f * 3) % 13 < 2
              ? or
              : sv
          : v === 1 && (s * 3 + i) % 3 === 0
            ? dk(sv, 0.94)
            : sv,
      sokl: '#6d7073',
      spara: '#6a6c6a',
      ram: '#d0d2cc',
      tab: 'troj',
      par: '#8f9496',
      balk: v === 1 ? BALK.sklo : BALK.pruh,
      bc: (s, f) => (v === 1 ? ((s + f) % 2 ? or : mo) : dk(sv, 1.04)),
      bc2: v ? or : mo,
      bram: '#d0d2cc',
      co: ['pradlo', 'bedny', 'lyze', 'antena'],
      sch: 'luxfer',
      schC: v === 1 ? mo : '#8f9496',
      vchod: 'markyza',
      vo: { c: '#a3a49c', c2: or, dv: '#3d4a52' },
      patro: (_, f, tw, R) => {
        if (!f) return;
        // pás pod okny; u svislé varianty barevné meziokenní pilíře
        if (v === 0) {
          pl(0, 0.08, tw, 0.6, 0.004, mo, 0.94, 1);
          pl(0, 0.6, tw, 0.86, 0.005, or);
        } else if (v === 1)
          for (const q of R)
            if (q.type !== 'schody')
              for (const x of q.b - q.a >= 6 ? [q.a + 3] : [])
                pl(x - 0.42, 0, x + 0.42, FH, 0.012, (R.indexOf(q) + (b.seed >>> 9)) % 2 ? mo : or, 0.96, 1.02);
      },
      navic: () => {
        // žluté plynové trubky: rozvod pod atikou obchází schodišťovou věž, stoupačky po pilířích mezi byty
        const zl = '#e2b02a';
        d.W.forEach((w, s) => {
          const U = d.U[s],
            e = osa(d, s),
            h = d.top[s] * FH - 0.3;
          trub(
            [
              [U, h, 0.15],
              [e - 1.8, h, 0.15],
              [e - 1.8, h, z + 0.16],
              [e + 1.8, h, z + 0.16],
              [e + 1.8, h, 0.15],
              [U + w, h, 0.15]
            ],
            0.13,
            zl,
            4
          );
          runs(patro(b, s, 1), 'F').forEach((q, i, R) => {
            if (i && q.type !== 'schody' && R[i - 1].type !== 'schody')
              trub(
                [
                  [U + q.a, 0.1, 0.13],
                  [U + q.a, h, 0.13]
                ],
                0.1,
                zl,
                4
              );
          });
        });
      },
      stit: (W, H, fl) => {
        const vz = (f: number, i: number): Cl => (v === 2 ? ((i * 7 + f * 5) % 11 < 3 ? mo : (i * 5 + f * 3) % 13 < 2 ? or : sv) : sv);
        stitPanel(W, fl, b.ruin, vz, '#6a6c6a', '#6d7073');
        const n = vs > 0 === (v === 0) ? W * 0.18 : W * 0.82;
        if (v !== 2) {
          pl(n - 1.1, FH, n + 0.5, H, 0.012, mo, 0.95, 1);
          pl(n + 0.5, FH, n + 1.0, H, 0.012, or);
          for (let f = 1; f < fl; f++) okno(n - 0.85, f * FH + 0.95, n + 0.25, f * FH + 2.2, stavOkna(b.ruin), '#d0d2cc', TAB.dvoj, { klid: true });
        }
        const w = 6;
        if (H > 9) {
          const X = v === 2 ? W / 2 : n > W / 2 ? W * 0.36 : W * 0.64;
          g.push().t(X - W / 2, 0, 0);
          stitMozaika(W, H, 'zsibir', b.seed >>> 5, b.ruin, { ram: '#d0d2cc', w, pomer: 1.24 });
          g.pop();
        }
        // velké číslo domu
        g.push().t(n > W / 2 ? 2.2 : W - 2.2, 0.55, 0.02);
        digits(g, b.no, 0.32, or as any);
        g.pop();
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: v === 0 ? mo : '#8f9496', h: 0.75, t: '#c9cbc4', kon: [!ot[0], !ot[1]] });
        nahore(d, H, s0, s1, {
          vetrak: '#8f9496',
          hlavic: 3,
          anten: 1,
          navic: [kramy, hlidka, (x, y, z) => velkyTalir(x, y, z, 0.9), (x, y, z) => sklenik(x, y, z)]
        });
        for (let s = s0; s <= s1; s++) {
          // schodišťová věž pokračuje nad střechu
          const x = osa(d, s),
            h = b.floors > 6 ? 3.4 : 2.6,
            C1 = v === 1 ? mo : '#8f9496';
          vezik(x - 1.57, x + 1.57, D - 3.2, D + z, H - 0.01, H + h, C1, (w, hh, S) => {
            if (S) return pl(0.3, hh - 0.9, w - 0.3, hh - 0.5, 0.01, or);
            pl(0.22, 0, w - 0.22, hh - 0.55, 0.01, '#4a6b74', 0.8, 1.35, 0.1, -0.8);
            for (let i = 0; i <= 5; i++) pl(lp(0.22, w - 0.22, i / 5) - 0.05, 0, lp(0.22, w - 0.22, i / 5) + 0.05, hh - 0.55, 0.02, '#a9b3ae');
            for (let y = 0.5; y < hh - 0.5; y += 0.56) pl(0.22, y - 0.05, w - 0.22, y + 0.05, 0.022, '#a9b3ae');
          });
          kr(x - 1.85, H + h, x + 1.85, H + h + 0.25, D - 3.5, D + z + 0.3, or, '#8a8d8c');
          if (zima)
            na(0, 0, D + z + 0.3, () => (previs(x - 1.85, x + 1.85, H + h + 0.25, 0, 0.13), ledy(x - 1.85, x + 1.85, H + h + 0.02, 0.03, 1.2)));
          cervene(x + 1.1, H + h + 0.25, D - 2.6, 1.6);
        }
        cervene(vs > 0 ? x1 - 0.5 : x0 + 0.5, H + 0.7, D - 0.5, 1.3);
      }
    };
  },
  // ——— Jakutsko: pastelové panely na kůlech ———
  jakut: d => {
    const { b, v } = d,
      D = b.D,
      P = ['#cf8c90', '#d6b45e', '#7aa8c2'],
      c = P[(v + 0) % 3],
      c2 = P[(v + 1 + ((b.seed >>> 6) & 1)) % 3],
      bi = '#d6d6cc',
      hn = '#7a4a34';
    return {
      zed: (s, f, i) => ((s + (f >> 1)) % 3 === 2 && v !== 1 ? c2 : v === 1 && (f + i + s) % 4 === 0 ? c2 : c),
      sokl: dk(c, 0.72),
      spara: dk(c, 0.55),
      ram: bi,
      tab: 'troj',
      roz: w => (w >= 6 ? [2, 1.75] : [1, Math.min(w - 1.1, 1.9)]),
      okno: [0.9, 2.26],
      // trojité okno: dva vystouplé rámy za sebou
      samb: (x0, y0, x1, y1) => {
        if (jemne < 0.3) {
          // velký dům: vnitřní rám jen plochý
          kb(x0 - 0.2, y0 - 0.16, x0, y1 + 0.2, 0, 0.13, bi, { v: true, s: false });
          kb(x1, y0 - 0.16, x1 + 0.2, y1 + 0.2, 0, 0.13, bi, { v: true, s: false });
          kb(x0 - 0.2, y1, x1 + 0.2, y1 + 0.2, 0, 0.13, bi, { s: false });
          return;
        }
        for (const [q, z] of [
          [0.2, 0.09],
          [0.09, 0.17]
        ] as const) {
          kb(x0 - q, y0 - q * 0.8, x0 - q + 0.1, y1 + q, 0, z, bi, { v: true, b: true });
          kb(x1 + q - 0.1, y0 - q * 0.8, x1 + q, y1 + q, 0, z, bi, { v: true, b: true });
          kb(x0 - q, y1 + q - 0.1, x1 + q, y1 + q, 0, z, bi, { s: true });
        }
      },
      par: bi,
      balk: BALK.panel,
      bc: (s, f) => ((s + f) % 2 ? bi : c2),
      co: ['ryby', 'ryby', 'ryby', 'lyze', 'drevo'],
      sch: 'okno',
      vchod: 'tambur',
      vo: { c: '#7d5f40', c2: bi, dv: '#5a3324' },
      patro: (_, f, tw) => {
        if (!f) return;
        // jakutský „lyrový“ ornament mezi patry
        if (f === 1 || f === b.floors - 1 || (b.floors > 6 && f % 3 === 1)) {
          pl(0, -0.3, tw, 0.42, 0.012, bi);
          const n = Math.round(tw / 0.8);
          for (let i = 0; i < n; i++) {
            const x = ((i + 0.5) * tw) / n;
            kos(x, 0.06, 0.5, 0.44, 0.02, i % 2 ? hn : dk(c2, 0.62));
            kos(x, 0.06, 0.2, 0.18, 0.026, bi);
          }
          krajka(0, tw, -0.28, 0.16, 0.4, 0.02, hn);
          krajka(0, tw, 0.4, -0.16, 0.4, 0.02, hn);
        }
      },
      navic: () => {
        // zateplené potrubí u paty domu, stoupačka až na střechu
        const y = -0.62,
          Z = 0.42;
        d.W.forEach((w, s) => {
          const e = osa(d, s),
            a = d.U[s];
          teplovod(
            [
              [a, y, Z],
              [e - 2.1, y, Z]
            ],
            0.23
          );
          teplovod(
            [
              [e + 2.1, y, Z],
              [a + w, y, Z]
            ],
            0.23
          );
          for (let x = a + 1.5; x < a + w; x += 3.1)
            if (Math.abs(x - e) > 2.2) kr(x - 0.12, -(b.y0 ?? 1.2), x + 0.12, y - 0.2, Z - 0.12, Z + 0.12, '#5a4a38');
        });
        const s = vs > 0 ? 0 : d.W.length - 1,
          x = vs > 0 ? d.U[s] + 0.55 : d.U[s] + d.W[s] - 0.55,
          h = d.top[s] * FH;
        teplovod(
          [
            [x, y, Z],
            [x, h - 0.4, 0.36],
            [x, h + 1.2, 0.36],
            [x, h + 1.2, -1.6]
          ],
          0.21
        );
      },
      stit: (W, H, fl) => {
        stitPanel(W, fl, b.ruin, (f, i) => ((f + i) % 5 === 0 ? c2 : c), dk(c, 0.55), dk(c, 0.72));
        for (const x of [0.75, W - 0.75]) {
          pl(x - 0.5, 0.3, x + 0.5, H - 0.3, 0.012, bi);
          for (let y = 1.2, k = 0; y < H - 0.9; y += 1.5, k++) lyra(x, y, 1, 0.02, k % 2 ? hn : dk(c2, 0.6));
        }
        if (stitMozaika(W, H, 'jakut', b.seed >>> 5, b.ruin, { ram: bi, w: 6.4, pomer: 1.3 })) return;
        lyra(W / 2, H / 2, 2, 0.02, hn);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: bi, h: 0.7, t: dk(c2, 0.9), kon: [!ot[0], !ot[1]] });
        na(0, H + 0.12, D + 0.06, () => {
          for (let x = x0 + 0.5; x < x1 - 0.4; x += 1) kos(x, 0.2, 0.62, 0.34, 0, Math.round(x) % 2 ? hn : dk(c, 0.7));
        });
        nahore(d, H, s0, s1, { vetrak: dk(c2, 0.8), hlavic: 4, anten: 2, navic: [(x, y, z) => holubnik(x, y, z, '#7aa8c2'), kramy, rybarna] });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          if (b.floors > 6) strojovna(x, H, D * 0.42, 4.4, 3.4, 2.7, P[(s + v + 2) % 3], bi);
          else komin(x + 1.8, H, D * 0.3, 2.1, '#8a5240', { w: 1.2, kour: r.ch(0.7) ? 1.2 : 0 });
          teplovod(poStrese(d, s, s0, s1, H, H + 0.6, D * 0.62, x - 2.6, x + 2.6, 0.7), 0.2);
          for (const q of [1.6, d.W[s] - 1.6])
            kr(d.U[s] + q - 0.16, H, d.U[s] + q + 0.16, H + 0.44, D * 0.62 - 0.3, D * 0.62 + 0.3, '#5d4a34', '#75603f');
          for (const q of [-2.6, 2.6]) kr(x + q - 0.12, H, x + q + 0.12, H + 1.12, D * 0.62 - 0.12, D * 0.62 + 0.12, '#5d4a34');
        }
      }
    };
  }
} satisfies Record<string, (d: Dum) => Pod>);
/** Lyrový ornament: dvě zavinuté větve na stonku. */
function lyra(x: number, y: number, s: number, z: number, c: Cl) {
  // zavinutá větev: stonek a spirála dovnitř
  const n = s > 1.4 ? 11 : 7,
    P: V2[] = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      if (t < 0.4) return [0.05 + 0.34 * (t / 0.4) ** 1.5, -0.45 + 0.66 * (t / 0.4)] as V2;
      const a = -0.25 + ((t - 0.4) / 0.6) * 4.4,
        R = 0.2 * (1 - ((t - 0.4) / 0.6) * 0.5);
      return [0.195 + Math.cos(a) * R, 0.26 + Math.sin(a) * R] as V2;
    });
  for (const k of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [a, b] = k > 0 ? [P[i], P[i + 1]] : [P[i + 1], P[i]];
      cara(x + k * a[0] * s, y + a[1] * s, x + k * b[0] * s, y + b[1] * s, (0.13 - 0.04 * (i / n)) * s, z + i * 0.0006, c);
    }
  kos(x, y + 0.02 * s, 0.13 * s, 0.4 * s, z + 0.01, c);
  kos(x, y + 0.56 * s, 0.14 * s, 0.26 * s, z + 0.01, c);
}
/** Stojan s rybami na střeše. */
function rybarna(x: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    trub(
      [
        [x + s * 1.6, y, z + 0.5],
        [x + s * 1.6, y + 2.1, z],
        [x + s * 1.6, y, z - 0.5]
      ],
      0.06,
      '#5d4a34',
      4
    );
  }
  trub(
    [
      [x - 1.8, y + 2.05, z],
      [x + 1.8, y + 2.05, z]
    ],
    0.06,
    '#5d4a34',
    4
  );
  na(x, y, z, () => ryby(-1.5, 1.5, 1.98, 0.02));
}
/** Červené výstražné světlo na tyči. */
function cervene(x: number, y: number, z: number, h: number) {
  trub(
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.05,
    '#3a3a3a',
    4
  );
  g.at(x, y + h, z, g => g.sph(0.17, '#a01810', { seg: 7, e: 1.1 }));
  kr(x - 0.12, y + h - 0.16, x + 0.12, y + h - 0.08, z - 0.12, z + 0.12, '#2a2a2a');
}
/** Požární schodiště: plošiny a šikmé žebříky mezi patry f0..fl. */
function pozarni(x: number, f0: number, fl: number, c: Cl) {
  const w = 1.05,
    d = 0.95;
  for (let f = f0; f <= fl; f++) {
    const y = f * FH + (f === fl ? -0.1 : 0.35);
    kb(x - w, y - 0.08, x + w, y, 0.02, d, c, { t: '#7d5a42', s: vs > 0 });
    tycky(x - w, x + w, y + 0.1, y + 0.95, d, c, 0.42, 0.055);
    if (f < fl) {
      const y1 = (f + 1) * FH + (f + 1 === fl ? -0.1 : 0.35),
        s = f % 2 ? 1 : -1,
        a: V3 = [x - s * w * 0.8, y, d * 0.55],
        q: V3 = [x + s * w * 0.8, y1, d * 0.55];
      for (const zz of [d * 0.25, d * 0.85])
        trub(
          [
            [a[0], a[1], zz],
            [q[0], q[1], zz]
          ],
          0.05,
          c,
          4
        );
      const n = 7;
      for (let i = 1; i < n; i++) {
        const t = i / n,
          X = lp(a[0], q[0], t),
          Y = lp(a[1], q[1], t);
        q4(g, [X - 0.13, Y, d * 0.85], [X + 0.13, Y, d * 0.85], [X + 0.13, Y, d * 0.25], [X - 0.13, Y, d * 0.25], '#8a644a');
        pl(X - 0.13, Y - 0.05, X + 0.13, Y, d * 0.85, c);
      }
    }
    for (const s of [-1, 1]) cara(x + s * w * 0.8, y - 0.7, x + s * w * 0.8, y - 0.05, 0.08, 0.03, c);
  }
  // spodní žebřík na zem
  const y = f0 * FH + 0.35;
  for (const s of [-0.22, 0.22]) pl(x + w * 0.4 + s - 0.035, 0.9, x + w * 0.4 + s + 0.035, y, d - 0.05, c);
  for (let q = 1.1; q < y; q += 0.34) pl(x + w * 0.4 - 0.22, q, x + w * 0.4 + 0.22, q + 0.06, d - 0.045, c);
}

Object.assign(PAN, {
  // ——— Dálný východ: bílá a mořská modř, kachličky, sůl a rez ———
  dalny: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#c9ccc6',
      mo = '#1f5f8c',
      sm = '#4f8fae',
      rz = '#7a4426',
      fl = b.floors,
      // vlna přes průčelí: pod ní modrá, nad ní bílá
      vlna = (x: number, y: number) => y < 0.34 * fl * FH + 1.5 * Math.sin(x * 0.42 + b.seed) + 0.6 * Math.sin(x * 0.9),
      off = (b.seed >>> 6) % 2;
    return {
      zed: (s, f, i) => (v === 2 ? ((s * 3 + i + f) % 2 ? bi : (f + s) % 3 ? sm : mo) : v === 1 && (i + s + off) % 3 === 1 ? '#b4c4ca' : bi),
      sokl: '#2a4c62',
      spara: '#7f8a8c',
      ram: '#d4d8d4',
      tab: 'troj',
      par: '#a3a9a8',
      balk: BALK.panel,
      bc: (s, f) => (v === 1 ? bi : (s + f) % 2 ? sm : mo),
      co: ['vitr', 'vitr', 'vitr', 'ryby', 'bedny', 'sud'],
      sch: 'kruh',
      lemO: mo,
      vchod: 'vlna',
      vo: { c: '#b9c0be', c2: mo, dv: '#2f5a70' },
      patro: (s, f, tw, R) => {
        const U = d.U[s];
        if (f && v === 0) {
          // kachlová vlna: rastr 0.56 m, jen kde není okno
          const ok: Otvor[] = R.flatMap((q): Otvor[] =>
            q.type === 'schody'
              ? [[(q.a + q.b) / 2 - 1, 0.5, (q.a + q.b) / 2 + 1, 2.5]]
              : q.b - q.a >= 6
                ? [
                    [q.a + 0.45, 0.8, q.a + 2.55, 2.4],
                    [q.a + 3.45, 0.8, q.a + 5.55, 2.4]
                  ]
                : [[(q.a + q.b) / 2 - 1.2, 0.8, (q.a + q.b) / 2 + 1.2, 2.4]]
          );
          if (f * FH < 0.34 * fl * FH + 2.8)
            vzor(0, 0, tw, FH, 0.56, 0.012, (i, j) => {
              const x = (i + 0.5) * (tw / Math.round(tw / 0.56)),
                y = (j + 0.5) * 0.56;
              if (ok.some(o => x > o[0] - 0.2 && x < o[2] + 0.2 && y > o[1] - 0.2 && y < o[3] + 0.2)) return null;
              const Y = f * FH + y;
              return vlna(U + x, Y) ? (vlna(U + x, Y + 0.6) ? ((i * 7 + j * 3 + f) % 5 ? mo : '#2a6f9c') : sm) : null;
            });
        }
        if (f && v === 1)
          for (const q of R)
            if (q.type !== 'schody' && q.b - q.a >= 6)
              for (const [x, c] of [
                [q.a + 3, mo],
                [q.a + 0.18, sm],
                [q.b - 0.18, sm]
              ] as const)
                pl(x - 0.18, 0, x + 0.18, FH, 0.012, c);
        // rez pod parapety
        for (let i = 0; i < 3; i++) stekance(0.4, tw - 0.4, f ? 0.86 : 2.7, 1, rz, 0.8);
        if (f === fl - 1) {
          vlnovka(0, tw, FH - 0.28, 0.1, 1.6, 0.13, 0.014, mo, U, 7);
          stekance(0, tw, FH, 5, rz, 1.4);
        }
      },
      navic: () => {
        // kulatá okna v kachlích vedle vchodů
        d.doors.forEach(q => {
          for (const s of [-1, 1]) kajuta(q.u + s * 1.62, 1.35, 0.34, sm);
        });
      },
      stit: (W, H, fl2) => {
        stitPanel(W, fl2, b.ruin, (f, i) => (v === 2 ? ((f + i) % 2 ? bi : sm) : bi), '#7f8a8c', '#2a4c62');
        if (v === 0 || H < 9) {
          // vlny přes celý štít a racci nad nimi
          for (let k = 0; k < 6; k++) {
            const y = FH + 0.6 + k * (H * 0.095),
              c = [mo, bi, '#2a6f9c', bi, sm, bi][k];
            vlnovka(0, W, y, 0.42, 4.4, k % 2 ? 0.28 : H * 0.12, 0.012 + (6 - k) * 0.003, c, k * 1.6 + (b.seed % 7), 9);
          }
          pl(0, FH, W, FH + 1, 0.04, mo);
          for (const [x, y, s] of [
            [0.3, 0.8, 1.4],
            [0.68, 0.7, 1],
            [0.52, 0.9, 0.8]
          ])
            for (const [a, e, h, k] of [
              [0, 1, 0, 0.42],
              [0, -1, 0, 0.5]
            ]) {
              const X = W * x,
                Y = H * y;
              s && cara(X + a, Y + h, X + e * s * 0.5, Y + s * k * 0.8, 0.2 * s, 0.03, '#2f4a5c');
              cara(X + e * s * 0.5, Y + s * k * 0.8, X + e * s, Y + s * k * 0.55, 0.15 * s, 0.03, '#2f4a5c');
            }
          kruh(W * 0.8, H * 0.86, 0.85, 0.02, '#c8582e', 14);
        } else stitMozaika(W, H, 'dalny', b.seed >>> 5, b.ruin, { ram: mo, w: 7.4 });
        stekance(0.3, W - 0.3, H - 0.1, 9, rz, 2.4);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: v === 1 ? mo : sm, h: 0.95, t: '#c9ccc6', tvar: 'vlna', deck: '#5a6466', kon: [!ot[0], !ot[1]] });
        nahore(d, H, s0, s1, {
          vetrak: bi,
          hlavic: 3,
          anten: 1,
          navic: [(x, y, z) => susak(x, y, z, 5, 0.5 * vs), rybarna, kramy, (x, y, z) => holubnik(x, y, z, '#4f8fae')]
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          if (b.floors > 6 || s === s0) {
            // strojovna jako lodní nástavba
            kr(x - 2.4, H, x + 2.4, H + 2.7, D * 0.24, D * 0.24 + 3.6, bi, '#8f9896');
            na(x, H, D * 0.24 + 3.61, () => {
              for (const q of [-1.4, 0, 1.4]) kajuta(q, 1.5, 0.36, mo);
              pl(-2.4, 0.1, 2.4, 0.5, 0.01, mo);
            });
            kr(x - 2.65, H + 2.7, x + 2.65, H + 2.92, D * 0.24 - 0.2, D * 0.24 + 3.9, mo, '#8f9896');
          }
        }
        stozar(vs > 0 ? x1 - 1.6 : x0 + 1.6, H, D - 1.6, 5.4);
      }
    };
  },
  // ——— Jih: pastelové omítky, tašky, oblouky, réva ———
  jih: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#cf9080', '#d9bd86', '#cfc8b8'][v],
      li = v === 2 ? '#c9a27a' : '#ddd5c4',
      ok = ['#4c7a68', '#3f6f8a', '#4a7a52'][(b.seed >>> 6) % 3],
      ta = ['#b05a36', '#a04e30', '#b96a40'][(b.seed >>> 8) % 3];
    return {
      zed: (s, f, i) => (i === 1 ? dk(c, 0.93) : (s + (b.seed >>> 4)) % 3 === 0 && b.tpl.length > 1 ? mx(c, li, 0.35) : c),
      sokl: dk(mx(c, '#8a6f58', 0.45), 0.95),
      ram: '#ded8c8',
      tab: 'kriz',
      roz: w => (w >= 6 ? [2, 1.35] : [1, Math.min(w - 1.5, 1.4)]),
      okno: [0.8, 2.3],
      samb: SAMB.pruh(li, 0.13),
      okn: [ok, dk(ok, 0.72)],
      par: li,
      balk: ((x0, x1, o) => (v === 1 ? BALK.reva : BALK.oblouk)(x0, x1, o)) as Balkon,
      bc: () => (v === 1 ? '#2f3b34' : c),
      bc2: li,
      bram: v === 2 ? '#2f3b34' : undefined,
      kde: (s, f, k) => (v === 1 ? (f + s) % 2 === 0 : true),
      co: ['kytky', 'pradlo', 'papriky', 'pradlo'],
      sch: 'oblouk',
      lemO: li,
      vchod: 'loubi',
      vo: { c: li, c2: c, dv: ok },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.14, 0.18, 0.16, li);
        if (f === b.floors - 1) rimsa(0, tw, FH - 0.3, 0.24, 0.26, li, { zub: li, krok: 0.6 });
        if (r.ch(0.3)) oprys(r.f(1, tw - 1), f ? 0.4 : 1.2, r.f(0.8, 1.6), r.f(0.4, 0.6), '#a88468');
      },
      navic: () => {
        // réva šplhající po zdi vedle vchodů
        d.doors.forEach((q, i) => {
          if ((i + (b.seed >>> 5)) % 2 === 0) listi(q.u - 2.9, q.u - 1.7, 0.1, Math.min(b.floors - 1, 3) * FH, 0.05, 0.8);
        });
      },
      stit: (W, H, fl) => {
        const S = fl >= 3 && fl < 7,
          ot: Otvor[] = [];
        for (let f = 1; f < fl; f++) for (const x of S ? [W * 0.5] : [W * 0.27, W * 0.73]) ot.push([x - 0.62, f * FH + 0.8, x + 0.62, f * FH + 2.25]);
        stitPanel(W, fl, b.ruin, () => c, null, dk(mx(c, '#8a6f58', 0.45), 0.95), 1, ot);
        for (const q of ot) {
          okno(...q, stavOkna(b.ruin), '#ded8c8', TAB.kriz, { par: li, klid: true });
          SAMB.pruh(li, 0.13)(...q);
          okenice(...q, ok, dk(ok, 0.72), 0.44, 0.13);
        }
        if (S) venkovni(W, fl, '#a89880', '#2f3b34');
        else stitMozaika(W, H, 'jih', b.seed >>> 5, b.ruin, { ram: li, w: 4.6, pomer: 1.4, px: 0.3 });
        rimsa(0, W, H - 0.3, 0.24, 0.26, li, { zub: li, krok: 0.6 });
        listi(0.2, W * 0.24, 0, H * 0.75, 0.05, 0.75);
        if (r.ch(0.6)) oprys(W * r.f(0.6, 0.8), 1.4, 2, 1.1, '#a88468');
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const kr0: KR = {
          typ: 'taska',
          c: ta,
          m: b.floors > 6 ? 1.2 : 1,
          der: b.ruin > 0.35 ? b.ruin * 0.85 : 0,
          plachta: b.ruin > 0.3 && r.ch(0.6) ? '#3f6f8a' : undefined
        };
        if (b.floors < 7) {
          valba(x0, x1, 0, D, H + 0.05, 2.7, { ...kr0, pr: 0.75, prk: li, otev: ot });
          for (let s = s0; s <= s1; s++) for (const k of [0.25, 0.75]) komin(d.U[s] + d.W[s] * k, H + 1.6, D * 0.36, 1.9, li, { w: 0.8, hlava: ta });
          // altán nad vchodem
          const x = osa(d, s0);
          altan(x, D - 2.2, H, 1.9, 2.9, c, li, { typ: 'taska', c: ta });
        } else {
          plocha(x0, x1, 0, D, H, { c: li, h: 0.9, t: li, deck: '#8a6a50', kon: [!ot[0], !ot[1]] });
          // taškový límec kolem střechy
          krytina([x0 - 0.5, H - 0.4, D + 0.9], [x1 + 0.5, H - 0.4, D + 0.9], [x1 + 0.1, H + 0.75, D - 0.1], [x0 - 0.1, H + 0.75, D - 0.1], {
            ...kr0,
            plachta: undefined,
            der: 0
          });
          naStit(vs > 0 ? x1 : x0, 0, D, () =>
            krytina([-0.9, H - 0.4, 0.6], [D + 0.9, H - 0.4, 0.6], [D, H + 0.75, -0.2], [0, H + 0.75, -0.2], { ...kr0, plachta: undefined, der: 0 })
          );
          q4(g, [x0 - 0.5, H - 0.45, 0], [x1 + 0.5, H - 0.45, 0], [x1 + 0.5, H - 0.45, D + 0.85], [x0 - 0.5, H - 0.45, D + 0.85], '#2a241d');
          nahore(d, H, s0, s1, {
            hlavic: 1,
            anten: 1,
            navic: [(x, y, z) => pergola(x, y, z, 4.4, 3), (x, y, z) => susak(x, y, z, 4), (x, y, z) => pergola(x, y, z, 3.6, 3)],
            kolik: 2
          });
          for (let s = s0; s <= s1; s++) altan(osa(d, s), D * 0.4, H, 2, 2.9, c, li, { typ: 'taska', c: ta });
        }
      }
    };
  },
  // ——— Ukrajina: světlé panely s výšivkou, slunečnice ———
  ukraj: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#cbc5b2', '#c4c2b4', '#d0c4a6'][(b.seed >>> 6) % 3],
      pt = '#d9d4c4',
      R: Record<string, Cl> = v === 1 ? { r: '#a3242a', k: '#1f3a6a' } : { r: '#a8262a', k: '#201c1c' },
      V = [VZOR.hvezda, VZOR.ruze, VZOR.kriz][(b.seed >>> 8) % 3],
      ta = ['#a34d30', '#8f4030', '#7a4a3a'][(b.seed >>> 10) % 3];
    return {
      zed: (_, f, i) => (i === 1 ? dk(c, 0.95) : f % 2 && v === 0 ? dk(c, 1.04) : c),
      sokl: v === 1 ? '#4a6a8c' : '#8a5a42',
      spara: '#8f897a',
      ram: '#ded9ca',
      tab: 'troj',
      par: pt,
      balk: ((x0, x1, o) => {
        const e = o.d ?? 1.1;
        BALK.panel(x0, x1, o);
        // výšivka na zábradlí
        vysivka(x0 + 0.05, 0.14, x1 - x0 - 0.1, 0.82, v === 2 ? VZOR.ruze : VZOR.kriz, R, e + 0.014, { px: 0.102, chyby: b.ruin * 0.12 });
      }) as Balkon,
      bc: () => pt,
      kde: (s, f, k) => (v === 2 ? true : (f + k + s) % 2 === 0),
      co: ['kytky', 'pradlo', 'bedny', 'papriky'],
      sch: 'okno',
      vchod: 'rusnik',
      vo: { c: '#8a6a48', c2: '#b88a4a', dv: v === 1 ? '#3a5f86' : '#7a3a26' },
      patro: (s, f, tw, Q) => {
        if (!f) return;
        const pas = (y: number, h: number, vz: string[], px: number) => {
          pl(0, y, tw, y + h, 0.012, pt);
          vysivka(0, y, tw, h, vz, R, 0.018, { px, chyby: b.ruin * 0.1 });
        };
        if (v === 0 && (f === 1 || f === b.floors - 1 || (b.floors > 6 && f % 3 === 1))) pas(-0.42, 1.08, VZOR.pas, 0.12);
        if (v === 1) {
          // svislé rušníky po stranách schodiště
          // zezadu schodiště není: výšivka běží jen vepředu
          const q = Q.find(q => q.type === 'schody');
          for (const x of q ? [q.a + 0.02, q.b - 0.86] : []) {
            pl(x, 0, x + 0.84, FH, 0.012, pt);
            vysivka(x + 0.06, 0, 0.72, FH, V, R, 0.018, { px: 0.12, chyby: b.ruin * 0.1 });
          }
        }
        if (v === 2 && f === 1) pas(-0.3, 0.62, VZOR.kriz, 0.1);
        if (f === b.floors - 1) rimsa(0, tw, FH - 0.24, 0.2, 0.2, pt);
      },
      navic: () => {
        d.W.forEach((w, s) => {
          for (let x = 0.7; x < w; x += r.f(0.7, 2.6))
            if (Math.abs(d.U[s] + x - osa(d, s)) > 2.6) slunecnicka(d.U[s] + x, r.f(0.35, 0.9), r.f(1.4, 2.3));
        });
      },
      stit: (W, H, fl) => {
        stitPanel(W, fl, b.ruin, () => c, '#8f897a', v === 1 ? '#4a6a8c' : '#8a5a42');
        if (v === 0 && H > 9) {
          // výšivka přes celý štít
          pl(0.7, FH + 0.4, W - 0.7, H - 0.7, 0.012, pt);
          vysivka(0.9, FH + 0.6, W - 1.8, H - FH - 1.5, VZOR.hvezda, R, 0.02, { px: 0.235, chyby: 0.01 + b.ruin * 0.12 });
        } else {
          for (const x of [0.5, W - 1.7]) {
            pl(x, FH, x + 1.2, H - 0.3, 0.012, pt);
            vysivka(x + 0.08, FH, 1.04, H - FH - 0.3, V, R, 0.018, { px: 0.15, chyby: b.ruin * 0.1 });
          }
          stitMozaika(W, H, 'ukraj', b.seed >>> 5, b.ruin, { ram: pt, w: 5.8, pomer: 1.45, px: 0.31 });
        }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K: KR = { typ: 'taska', c: ta, der: b.ruin > 0.35 ? b.ruin * 0.85 : 0, plachta: b.ruin > 0.3 && r.ch(0.6) ? '#4a6a8c' : undefined };
        if (b.floors < 7) {
          const h = 3.7,
            T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.55, ps: 0.45, prk: '#d3ccba', otev: ot });
          if (vs > 0 ? !ot[1] : !ot[0])
            naStit(vs > 0 ? x1 : x0, 0, D, () => {
              trojstit('hladka', 0, D, H, h, pt);
              // stupňovitá výšivka do štítu
              const px = 0.2,
                VZ = VZOR.ruze;
              vzor(0.6, H + 0.1, D - 1.2, h - 0.7, px, 0.012, (i, j, nx, ny) => {
                const m = (nx - 1) / 2,
                  t = Math.abs(i - m) / (m + 1) + (j + 1.6) / ny;
                if (t > 1) return null;
                const q = VZ[(VZ.length * 9 - 1 - j) % VZ.length][Math.abs(Math.round(i - m + 6 + 130)) % 13];
                return R[q] ?? null;
              });
            });
          for (let s = s0; s <= s1; s++) {
            const x = osa(d, s);
            pricny(x, H, D + 0.25, 2.4, 2.6, T, { typ: 'taska', c: ta }, '#d3ccba', undefined, () => {
              trojstit('hladka', -2.4, 2.4, 0, 2.6, pt);
              okno(-0.5, 0.35, 0.5, 1.35, 'dark', '#ded9ca', TAB.kriz, { klid: true, par: pt });
              for (const q of [-1.2, 1.2]) kos(q, 0.62, 0.5, 0.6, 0.02, R.r);
              kos(0, 1.75, 0.4, 0.5, 0.02, R.r);
            });
            for (const k of [0.2, 0.8]) komin(d.U[s] + d.W[s] * k, H + h * 0.5, D * 0.36, h * 0.6 + 0.9, '#a86a4a', { w: 0.9, hlava: pt });
          }
        } else {
          plocha(x0, x1, 0, D, H, { c: pt, h: 1.1, t: ta, kon: [!ot[0], !ot[1]] });
          na(0, H + 0.1, D + 0.06, () => vysivka(x0, 0, x1 - x0, 0.88, VZOR.pas, R, 0, { px: 0.11 }));
          naStit(vs > 0 ? x1 + 0.06 : x0 - 0.06, 0, D, () => vysivka(0, H + 0.1, D, 0.88, VZOR.pas, R, 0, { px: 0.11 }));
          nahore(d, H, s0, s1, {
            vetrak: '#a86a4a',
            anten: 1,
            navic: [(x, y, z) => holubnik(x, y, z, '#5a7fa0'), (x, y, z) => susak(x, y, z, 4), (x, y, z) => sklenik(x, y, z)]
          });
          for (let s = s0; s <= s1; s++) {
            const x = osa(d, s),
              z = D * 0.42;
            vezik(x - 2.1, x + 2.1, z - 2, z + 2, H, H + 2.9, pt, (w, h) => {
              for (const u of [0.1, w - 0.72]) vysivka(u, 0.1, 0.62, h - 0.3, VZOR.kriz, R, 0.012, { px: 0.1 });
              okno(w / 2 - 0.6, 0.8, w / 2 + 0.6, 2, 'dark', '#ded9ca', TAB.kriz, { klid: true });
            });
            stan(x, z, H + 2.9, 2.5, 2.5, 4, { typ: 'taska', c: ta });
            spice(x, H + 5.3, z, 0.9, '#b0964e', 'kohout');
          }
        }
      }
    };
  },
  // ——— Pobaltí: barevné štítové domy, hrázdění, cihla ———
  pobalti: d => {
    const { b, v } = d,
      D = b.D,
      BA = ['#b9824a', '#6f8a86', '#a8604a', '#c2ab74', '#7d8a5c', '#9a7f94', '#c08a78'],
      p = b.seed >>> 6,
      barva = (s: number): Cl => (v === 2 ? '#8f4634' : BA[(s * 2 + p) % BA.length]),
      ka = '#a59c8a',
      tr = '#4a382a',
      ta = ['#8f4a34', '#7d3f30', '#5a5350'][(b.seed >>> 9) % 3],
      m = b.floors > 6 ? 2 : 1.3;
    return {
      mat: v === 2 ? 'cihla' : 'hladka',
      m,
      zed: (s, f) => (v === 1 && f >= 2 && b.floors < 7 ? '#cdc3aa' : v === 1 && b.floors >= 7 && f % 3 === 2 ? '#cdc3aa' : barva(s)),
      sokl: '#7f7a6e',
      matS: 'kamen',
      ram: '#d4cfc0',
      tab: 'sest',
      roz: w => (w >= 6 ? [3, 1.02] : [w > 2.5 ? 2 : 1, Math.min((w - 0.9) / 2, 1.05)]),
      okno: [0.72, 2.3],
      obl: v === 2 ? -0.12 : undefined,
      lemO: v === 2 ? '#c9bfa8' : undefined,
      samb: v === 2 ? undefined : SAMB.pruh(v === 1 ? tr : '#cfc7b4', v === 1 ? 0.1 : 0.14),
      par: ka,
      balk: BALK.mriz,
      bc: () => '#26302c',
      bc2: ka,
      kam: 'stred',
      kde: (s, f, k) => f === 2 && (s + (k & 1) + p) % 2 === 0,
      co: ['kytky', 'pradlo'],
      sch: 'lomene',
      vchod: 'kamenny',
      vo: { c: '#a59c8a', c2: ka, dv: ['#3f5a4c', '#6a3426', '#34495c'][p % 3] },
      patro: (s, f, tw, R) => {
        if (f === 1) rimsa(0, tw, -0.16, 0.22, 0.2, v === 1 ? tr : ka);
        const hr = v === 1 && (b.floors < 7 ? f >= 2 : f % 3 === 2);
        if (hr) {
          // hrázdění: sloupky, příčle a šikmé vzpěry
          kb(0, -0.14, tw, 0.12, 0, 0.12, tr, { s: vs > 0 });
          pl(0, 0.62, tw, 0.76, 0.03, tr);
          pl(0, 2.36, tw, 2.5, 0.03, tr);
          for (const q of R) {
            const w = q.b - q.a,
              n = w >= 6 ? 3 : q.type === 'schody' ? 1 : 2;
            for (let i = 0; i <= n; i++) pl(q.a + (w * i) / n - 0.09, 0, q.a + (w * i) / n + 0.09, FH, 0.04, tr, 0.9, 1.05);
            for (let i = 0; i < n; i++) {
              const a = q.a + (w * i) / n + 0.09,
                e = q.a + (w * (i + 1)) / n - 0.09;
              if ((i + f + s) % 3 === 0) (cara(a, 0.12, e, 0.62, 0.11, 0.026, tr), cara(a, 0.62, e, 0.12, 0.11, 0.028, tr));
              else (i + f) % 2 ? cara(a, 0.12, e, 0.62, 0.12, 0.026, tr) : cara(a, 0.62, e, 0.12, 0.12, 0.026, tr);
            }
          }
        } else if (v === 0 && f > 1) rimsa(0, tw, -0.06, 0.1, 0.08, '#cfc7b4');
        if (v === 2 && f > 1) for (let i = 0; i < tw / 0.5; i++) pl(i * 0.5 + 0.08, -0.2, i * 0.5 + 0.34, 0.08, 0.02, i % 2 ? '#c9bfa8' : '#5f2f26');
        // předěl mezi „domy“
        if (f) for (const x of s ? [0] : []) kb(x - 0.12, 0, x + 0.12, FH, 0, 0.1, v === 2 ? '#c9bfa8' : '#8a8272', { v: true });
        if (f === 1) for (const x of [tw * 0.1, tw * 0.9]) lucerna(x, 0.2, 0);
      },
      stit: (W, H, fl) => {
        const c = barva(vs > 0 ? d.W.length - 1 : 0);
        stitPanel(W, fl, b.ruin, () => c, null, '#7f7a6e', 1);
        if (v === 2) for (let y = 0.31 * m; y < H; y += 0.31 * m) pl(0, y - 0.02, W, y + 0.03 * m, 0.005, c, 0.76);
        // slepé lomené výklenky
        const n = 3;
        for (let i = 0; i < n; i++) {
          const x = (W * (i + 0.5)) / n,
            w = 2.1,
            y0 = FH + 0.8,
            h = H - FH - 1.6 - (i === 1 ? 0 : 1),
            A = oblouk(w, h, 0.25, 8);
          mn(
            A.map(([a, q]): V2 => [x + a, y0 + q])
              .concat([
                [x + w / 2, y0],
                [x - w / 2, y0]
              ] as V2[])
              .reverse(),
            0.012,
            v === 2 ? '#c9bfa8' : dk(c, 0.72)
          );
          lemO(x, y0, A, 0.2, 0.04, v === 2 ? '#6a3428' : '#cfc7b4', 0.04);
          for (const s of [-1, 1])
            pl(x + (s * w) / 2 - (s < 0 ? 0.2 : 0), y0, x + (s * w) / 2 + (s > 0 ? 0.2 : 0), y0 + A[0][1], 0.04, v === 2 ? '#6a3428' : '#cfc7b4');
          for (let f = 1; f < fl; f++)
            if (f * FH + 2.2 < y0 + A[0][1] + 0.4)
              okno(x - 0.5, f * FH + 0.85, x + 0.5, f * FH + 2.2, stavOkna(b.ruin), '#d4cfc0', TAB.sest, { klid: true, par: ka, d: -0.02 });
        }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = b.floors < 7 ? 6.2 : 5.4,
          K: SO = {
            typ: 'taska',
            c: ta,
            pr: 0.35,
            ps: 0,
            prk: '#6a5a48',
            otev: ot,
            m: 1.15,
            der: b.ruin > 0.4 ? b.ruin * 0.8 : 0,
            plachta: b.ruin > 0.3 && r.ch(0.5) ? '#5a6a5c' : undefined
          },
          T = sedlo(x0, x1, 0, D, H, h, K);
        // odstupňovaný krajní štít převyšuje střechu
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => stupne(D, H, h + 0.7, barva(vs > 0 ? s1 : s0), v === 2 ? '#c9bfa8' : '#cfc7b4', 5, true));
        for (let s = s0; s <= s1; s++) {
          const U = d.U[s],
            w = d.W[s],
            c = barva(s);
          // dva štíty do ulice na sekci, pokaždé jiné
          for (const [i, k] of [0.25, 0.75].entries()) {
            const x = U + w * k,
              W = 3.1,
              hh = h * (i === (s + p) % 2 ? 0.86 : 0.74),
              typ = (s * 2 + i + p) % 3;
            g.push().t(x, H, D);
            if (typ === 0) stupne2(W, hh, c, v === 2 ? '#c9bfa8' : '#cfc7b4');
            else if (typ === 1) volut(W, hh, c, v === 2 ? '#c9bfa8' : '#cfc7b4');
            else {
              trojstit('hladka', -W, W, 0, hh, v === 1 ? '#cdc3aa' : c);
              for (const q of [-1.5, 0, 1.5]) pl(q - 0.08, 0, q + 0.08, hh * (1 - Math.abs(q) / W) - 0.1, 0.03, tr);
              for (const y of [0.05, hh * 0.38]) pl(-W * (1 - y / hh) + 0.1, y, W * (1 - y / hh) - 0.1, y + 0.16, 0.034, tr);
              for (const q of [-1, 1]) cara(q * 1.42, 0.2, q * 0.1, hh * 0.38, 0.14, 0.032, tr);
            }
            // okénka a kladka pod hřebenem
            for (const q of typ === 2 ? [-0.75, 0.75] : [-0.8, 0.8])
              okno(q - 0.42, 0.55, q + 0.42, 1.65, stavOkna(b.ruin), '#d4cfc0', TAB.kriz, { klid: true, par: ka });
            pl(-0.5, 2.1, 0.5, 3.1, 0.02, '#3a2c20', 0.8, 1);
            for (const q of [-0.17, 0.17]) pl(q - 0.03, 2.1, q + 0.03, 3.1, 0.03, '#5a4632');
            kladka(0, 3.35, 0);
            g.pop();
            // střecha za štítem
            pricna(x, H, D, W, hh - (typ === 2 ? 0 : 0.35), T, { typ: 'taska', c: ta, m: 1.15 }, typ === 2);
          }
          komin(U + w * 0.5, H + h * 0.55, D * 0.36, h * 0.62, '#8a4a38', { w: 0.95, d: 0.8, kour: r.ch(0.35) ? 0.9 : 0 });
        }
        spice(vs > 0 ? x1 - 0.2 : x0 + 0.2, H + h - 0.1, D / 2, 1.8, '#4a4a44', b.seed & 32 ? 'lod' : 'kohout');
      }
    } as Pod;
  }
} satisfies Record<string, (d: Dum) => Pod>);
/** Stožár se signálními vlajkami. */
function stozar(x: number, y: number, z: number, h: number) {
  trub(
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.075,
    '#c9ccc6',
    5
  );
  trub(
    [
      [x - 1.1, y + h * 0.72, z],
      [x + 1.1, y + h * 0.72, z]
    ],
    0.05,
    '#c9ccc6',
    4
  );
  const V: Cl[] = ['#b8322a', '#d8b03a', '#1f5f8c', '#d4d8d4', '#22303a'];
  for (const s of [-1, 1]) {
    trub(
      [
        [x, y + h - 0.1, z],
        [x + s * 2.4, y + 0.7, z + 0.2]
      ],
      0.022,
      '#2a2a2a',
      3
    );
    na(0, 0, z + 0.12, () => {
      for (let i = 0; i < 5; i++) {
        const t = 0.16 + i * 0.155,
          X = x + s * 2.4 * t,
          Y = lp(y + h - 0.1, y + 0.7, t),
          a = r.pick(V),
          q = r.pick(V);
        pl(X, Y - 0.42, X + 0.5, Y - 0.21, 0, a);
        pl(X, Y - 0.21, X + 0.5, Y, 0, i % 2 ? a : q);
      }
    });
  }
}
/** Venkovní schodiště po štítu: šikmá ramena s podestami. */
function venkovni(W: number, fl: number, c: Cl, zab: Cl) {
  const d = 1.1,
    a = W * 0.14,
    b = W * 0.86,
    n = Math.min(fl - 1, 3);
  for (let f = 0; f < n; f++) {
    const s = f % 2 ? -1 : 1,
      x0 = s > 0 ? a : b,
      x1 = s > 0 ? b - 1.1 : a + 1.1,
      y0 = f * FH,
      y1 = (f + 1) * FH,
      k = 12;
    for (let i = 0; i < k; i++) {
      const u = lp(x0, x1, i / k),
        q = lp(x0, x1, (i + 1) / k),
        y = lp(y0, y1, (i + 1) / k);
      kb(Math.min(u, q), y - 0.36, Math.max(u, q), y, 0, d, c, { s: false, k: 0.75, t: dk(c, 1.1) });
    }
    // podesta
    const p = s > 0 ? [x1, x1 + 1.5] : [x1 - 1.5, x1];
    kb(p[0], y1 - 0.2, p[1], y1, 0, d, c, { s: vs > 0 });
    kb(s > 0 ? p[1] - 0.3 : p[0], y0 + (f ? 0 : 0), s > 0 ? p[1] : p[0] + 0.3, y1 - 0.2, d - 0.3, d, c, { v: true, k: 0.7 });
    tycky(p[0], p[1], y1, y1 + 0.95, d, zab, 0.3);
    trub(
      [
        [x0, y0 + 0.95, d - 0.03],
        [x1, y1 + 0.95, d - 0.03]
      ],
      0.045,
      zab,
      4
    );
    for (let i = 1; i < 7; i++) {
      const X = lp(x0, x1, i / 7),
        Y = lp(y0, y1, i / 7);
      pl(X - 0.03, Y, X + 0.03, Y + 0.95, d - 0.02, zab);
    }
  }
}
/** Dřevěná pergola s révou. */
function pergola(x: number, y: number, z: number, w: number, d: number) {
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      kr(x + (a * w) / 2 - 0.08, y, x + (a * w) / 2 + 0.08, y + 2.2, z + (b * d) / 2 - 0.08, z + (b * d) / 2 + 0.08, '#7d6a50');
  for (const b of [-1, 1]) nos(g, [x - w / 2 - 0.3, y + 2.28, z + (b * d) / 2], [x + w / 2 + 0.3, y + 2.28, z + (b * d) / 2], 0.1, 0.16, '#7d6a50');
  const n = Math.round(w / 0.6);
  for (let i = 0; i <= n; i++)
    nos(g, [x - w / 2 + (w * i) / n, y + 2.4, z - d / 2 - 0.3], [x - w / 2 + (w * i) / n, y + 2.4, z + d / 2 + 0.3], 0.08, 0.1, '#8f7a5c');
  g.push()
    .t(x, y + 2.47, z + d / 2)
    .rx(-PI / 2);
  listi(-w / 2, w / 2, 0, d, 0, 0.7);
  g.pop();
  zarovky(sprohyb(x - w / 2, x + w / 2, y + 2.2, z + d / 2 + 0.12, 7, 0.25));
  kr(x - 0.9, y, x + 0.9, y + 0.7, z - 0.35, z + 0.35, '#6d5034', '#8a6a46');
}
/** Altán na střeše: sloupky, oblouky a taškový stan. */
function altan(x: number, z: number, y: number, R: number, h: number, c: Cl, li: Cl, K: KR) {
  const w = 2 * R;
  kr(x - R, y, x + R, y + 0.9, z - R, z + R, c);
  for (const S of [0, 1]) {
    const f = () => {
      const n = 2,
        W = w / n;
      for (let i = 0; i <= n; i++) kb(Math.max(0, i * W - 0.2), 0.9, Math.min(w, i * W + 0.2), h, -0.3, 0, c, { v: true });
      for (let i = 0; i < n; i++) {
        const A = oblouk(W - 0.4, h - 1.1, 0, 6);
        cipy((i + 0.5) * W, 0.9, h, A, 0, c);
        lemO((i + 0.5) * W, 0.9, A, 0.13, 0.02, li);
      }
      kb(-0.06, 0.86, w + 0.06, 0.98, -0.3, 0.08, li);
      kb(-0.1, h - 0.06, w + 0.1, h + 0.1, 0, 0.14, li, { s: vs > 0 });
    };
    S ? naStit(vs > 0 ? x + R : x - R, z - R, z + R, () => na(0, y, 0, f)) : na(x - R, y, z + R, f);
  }
  // tma uvnitř a zadní sloupky
  kr(x - R + 0.32, y + 0.9, x + R - 0.32, y + h, z - R + 0.32, z + R - 0.32, '#1d1814');
  stan(x, z, y + h + 0.05, R + 0.45, R * 0.95, 4, K);
}
/** Slunečnice u zdi, v zimě suchá. */
function slunecnicka(x: number, z: number, h: number) {
  const s = zima ? '#6d5634' : '#4f6a34',
    k = r.f(-0.15, 0.15);
  trub(
    [
      [x, 0, z],
      [x + k * 0.5, h * 0.6, z],
      [x + k, h, z + 0.08]
    ],
    0.035,
    s,
    3
  );
  for (let i = 0; i < 3; i++) {
    const y = h * (0.3 + i * 0.2),
      q = i % 2 ? 1 : -1;
    t3(
      g,
      [x + k * 0.4, y, z + 0.03],
      q > 0 ? [x + 0.34, y + 0.06, z + 0.1] : [x - 0.02, y + 0.2, z + 0.08],
      q > 0 ? [x + 0.02, y + 0.2, z + 0.08] : [x - 0.34, y + 0.06, z + 0.1],
      s,
      dk(s, 1.3)
    );
  }
  g.push()
    .t(x + k, h, z + 0.12)
    .ry(vs * 0.5)
    .rx(zima ? 0.5 : -0.25);
  const n = 9,
    R = r.f(0.2, 0.3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    t3(
      g,
      [Math.cos(a - 0.3) * R * 0.5, Math.sin(a - 0.3) * R * 0.5, 0],
      [Math.cos(a) * R * 1.25, Math.sin(a) * R * 1.25, 0.03],
      [Math.cos(a + 0.3) * R * 0.5, Math.sin(a + 0.3) * R * 0.5, 0],
      zima ? '#8a6a34' : '#d8a028',
      zima ? '#6d5230' : '#e8b83a'
    );
  }
  kruh(0, 0, R * 0.6, 0.03, zima ? '#2f2218' : '#4a2e1a', 7);
  g.pop();
}
/** Nosník s kladkou a hákem nad zásobovacími dvířky. */
function kladka(x: number, y: number, z: number) {
  nos(g, [x, y, z], [x, y, z + 1.15], 0.16, 0.2, '#4a382a');
  cara(x, y - 0.55, x, y - 0.1, 0.1, z + 0.05, '#4a382a');
  g.push()
    .t(x, y - 0.22, z + 0.95)
    .ry(PI / 2);
  kruh(0, 0, 0.15, 0.05, '#3a3630', 8);
  g.pop();
  trub(
    [
      [x, y - 0.3, z + 0.95],
      [x, y - 1.35, z + 0.95]
    ],
    0.025,
    '#b0a27c',
    3
  );
  trub(
    [
      [x, y - 1.35, z + 0.95],
      [x + 0.12, y - 1.5, z + 0.95],
      [x + 0.02, y - 1.62, z + 0.95]
    ],
    0.035,
    '#2a2723',
    3
  );
}
/** Stupňovitý štít šířky W u paty y a výšky h; oba = převýšit i dozadu. */
function stupne(W: number, y: number, h: number, c: Cl, li: Cl, n: number, okna: boolean) {
  const w = W / (2 * n),
    H = h / n;
  for (let i = 0; i < n; i++) {
    const a = i * w,
      e = W - a,
      yb = y + i * H;
    kb(a, yb, e, yb + H, -0.35, 0.06, c, { v: true, k: 0.94, b: true, s: false });
    for (const [p, q] of [
      [a, a + w],
      [e - w, e]
    ])
      kb(p - 0.07, yb + H, q + (i === n - 1 ? 0 : 0.07), yb + H + 0.15, -0.42, 0.14, li, { b: true, s: vs > 0 });
    if (i === n - 1) kb(W / 2 - 0.4, yb + H, W / 2 + 0.4, yb + H + 0.55, -0.3, 0.1, li, { b: true });
  }
  if (!okna) return;
  for (let i = 0; i < n - 1; i++) {
    const m = W - 2 * (i + 1) * w,
      k = Math.max(1, Math.floor(m / 1.9));
    for (let q = 0; q < k; q++) {
      const x = W / 2 + (q - (k - 1) / 2) * 1.75,
        A = oblouk(0.8, H * 0.78, 0.2, 4);
      mn(
        A.map(([a, t]): V2 => [x + a, y + i * H + 0.1 + t])
          .concat([
            [x + 0.4, y + i * H + 0.1],
            [x - 0.4, y + i * H + 0.1]
          ] as V2[])
          .reverse(),
        0.075,
        (i + q) % 2 ? SKLO : dk(c, 0.6),
        0.1,
        (i + q) % 2 ? -0.8 : 0
      );
      lemO(x, y + i * H + 0.1, A, 0.12, 0.085, li);
    }
  }
}
const stupne2 = (w: number, h: number, c: Cl, li: Cl) => {
  g.push().t(-w, 0, 0);
  stupne(2 * w, 0, h, c, li, 4, false);
  g.pop();
};
/** Barokní štít s volutami. */
function volut(w: number, h: number, c: Cl, li: Cl) {
  const P: V2[] = [
    [w, 0],
    [w, h * 0.12],
    [w * 0.74, h * 0.22],
    [w * 0.66, h * 0.42],
    [w * 0.62, h * 0.52],
    [w * 0.4, h * 0.6],
    [w * 0.36, h * 0.8],
    [w * 0.2, h * 0.96],
    [0, h * 1.02]
  ];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = [P[i], P[i + 1]];
    q4(g, [-a[0], a[1], 0.05], [a[0], a[1], 0.05], [b[0], b[1], 0.05], [-b[0], b[1], 0.05], c);
    for (const s of [-1, 1]) {
      const A: V3 = [s * a[0], a[1], 0.12],
        B: V3 = [s * b[0], b[1], 0.12],
        A2: V3 = [s * (a[0] + 0.02), a[1] + 0.02, -0.35],
        B2: V3 = [s * (b[0] + 0.02), b[1] + 0.02, -0.35];
      s > 0 ? q4(g, A, A2, B2, B, li) : q4(g, B, B2, A2, A, li);
      cara(...((s > 0 ? [b[0], b[1], a[0], a[1]] : [-a[0], a[1], -b[0], b[1]]) as [number, number, number, number]), 0.2, 0.13, li);
    }
  }
  rimsa(-w * 0.7, w * 0.7, h * 0.46, 0.14, 0.18, li);
  kruh(0, h * 0.75, 0.42, 0.06, li, 10);
  kruh(0, h * 0.75, 0.28, 0.07, '#1c2830', 10, 0.28, '#101518', -0.9);
  g.at(0, h * 1.02, -0.1, g => g.sph(0.22, hx(li), { seg: 7 }));
}
/** Střecha za štítem do ulice, zajetá do hlavní střechy. */
function pricna(x: number, y: number, zf: number, w: number, h: number, T: number, k: KR, celo: boolean) {
  const zH = zf - h / T,
    ps = celo ? 0.35 : 0,
    A: V3 = [x - w, y, zf + ps],
    B: V3 = [x + w, y, zf + ps],
    V1: V3 = [x, y + h, zf + ps],
    V2_: V3 = [x, y + h, zH],
    a: V3 = [x - w, y, zf],
    b: V3 = [x + w, y, zf];
  krytina(B, b, V2_, V1, { ...k, der: 0 });
  krytina(a, A, V1, V2_, { ...k, der: 0 });
  q4(g, a, V2_, V1, A, '#2a241d');
  q4(g, V1, V2_, b, B, '#2a241d');
  trub([V2_, V1], 0.11, dk(k.c, 0.95), 4);
  if (celo)
    na(0, 0, zf + ps, () => {
      cara(x - w, y - 0.05, x, y + h - 0.08, 0.26, 0.01, '#6a5a48');
      cara(x, y + h - 0.08, x + w, y - 0.05, 0.26, 0.01, '#6a5a48');
    });
}

Object.assign(PAN, {
  // ——— Kavkaz: tufové kvádry, vyřezávané pavlače, granátová jablka ———
  kavkaz: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#d3a593', '#b08870', '#bfb09a'][v],
      kn = ['#a97c6c', '#7d5f50', '#938676'][v],
      dr = ['#8a5534', '#94603a', '#7a4e34'][(b.seed >>> 6) % 3],
      ta = ['#a05238', '#8f4a34', '#7d4a38'][(b.seed >>> 8) % 3],
      m = b.floors > 6 ? 1.9 : 1.35,
      ploch = v === 1 || b.floors > 6,
      cely = v !== 2;
    return {
      mat: 'kvadry',
      m,
      zed: (s, f, i) => ((f + s) % 4 === 3 ? mx(c, kn, 0.35) : i === 1 ? dk(c, 0.93) : c),
      sokl: kn,
      matS: 'kamen',
      ram: '#5a3a28',
      tab: 'kriz',
      roz: w => (w >= 6 ? [2, 1.5] : [1, Math.min(w - 1.2, 1.6)]),
      okno: [0.72, 2.3],
      obl: v === 0 ? 0 : undefined,
      lemO: v === 0 ? kn : undefined,
      samb: v === 0 ? undefined : SAMB.kamen(v === 1 ? '#d8b8a0' : '#c8937e'),
      par: kn,
      balk: ((x0, x1) =>
        pavlac(x0, x1, 1.2, {
          c: dr,
          c2: v === 2 ? '#c0854e' : '#a8744a',
          pole: 1.45,
          vzor: (b.seed >>> 4) % 3,
          h: 2.42,
          co: ['koberec', 'papriky', 'kytky', 'pradlo']
        })) as Balkon,
      kde: (s, f, k) => !cely && (f + (k & 1) + s) % 2 === 0,
      kam: 'cely',
      sch: 'oblouk',
      vchod: 'klenak',
      vo: { c: v === 0 ? '#b58674' : '#c9a890', c2: dr, dv: '#5a3424' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.18, 0.22, 0.2, kn);
        // pavlač přes celé průčelí
        const ma = cely && f > 0 && (b.floors < 7 ? f % 2 === 1 || v === 0 : f % 3 === 1);
        if (ma)
          pavlac(s ? 0 : 0.1, s < d.W.length - 1 ? tw : tw - 0.1, 1.3, {
            c: dr,
            c2: v === 0 ? '#b9804e' : '#c4945e',
            pole: b.floors > 6 ? 2.7 : 2,
            vzor: ((b.seed >>> 4) + (f > 2 ? 1 : 0)) % 3,
            h: 2.42,
            co: ['koberec', 'papriky', 'kytky', 'pradlo', 'koberec']
          });
        else if (f === b.floors - 1) rimsa(0, tw, FH - 0.36, 0.3, 0.32, kn, { zub: kn, krok: 0.7 });
      },
      stit: (W, H, fl) => {
        zdivo('kamen', 0, W, 0, FH, [], kn, m);
        const ot: Otvor[] = [];
        const okn = fl > 4 ? [0.17, 0.83] : [0.5];
        for (let f = 1; f < fl; f++) for (const k of okn) ot.push([W * k - 0.6, f * FH + 0.72, W * k + 0.6, f * FH + 2.2]);
        zdivo('kvadry', 0, W, FH, H, ot, c, m * 1.15);
        for (const q of ot) {
          okno(...q, stavOkna(b.ruin), '#5a3a28', TAB.kriz, { par: kn, klid: true });
          SAMB.kamen(v === 1 ? '#d8b8a0' : dk(kn, 1.12))(...q);
        }
        // slepý oblouk s mozaikou
        const w = fl > 6 ? 5.6 : 5,
          h = Math.min(H - FH - 1.8, fl > 6 ? 14 : 9),
          A = oblouk(w, h, 0, 10),
          y0 = FH + 0.7,
          x = W / 2;
        if (fl > 4) {
          mn(
            A.map(([a, q]): V2 => [x + a, y0 + q])
              .concat([
                [x + w / 2, y0],
                [x - w / 2, y0]
              ] as V2[])
              .reverse(),
            0.03,
            dk(kn, 0.8)
          );
          g.push().t(0, y0 + 0.35, 0.006);
          mozaika(x - w * 0.39, 0, w * 0.78, h - w * 0.42, MOZA.kavkaz[(b.seed >>> 5) % 2], {
            px: fl > 6 ? 0.32 : 0.26,
            chybi: 0.02 + b.ruin * 0.1,
            z: 0.035
          });
          g.pop();
          lemO(x, y0, A, 0.34, 0.14, dk(kn, 1.15), 0.14, c);
          for (const s of [-1, 1])
            kb(x + (s * w) / 2 - (s < 0 ? 0.34 : 0), y0 - 0.1, x + (s * w) / 2 + (s > 0 ? 0.34 : 0), y0 + A[0][1], 0, 0.14, dk(kn, 1.15));
        }
        rimsa(0, W, FH - 0.18, 0.22, 0.2, kn);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        if (!ploch) {
          valba(x0, x1, 0, D, H + 0.05, 2.5, {
            typ: 'taska',
            c: ta,
            pr: 1.35,
            prk: dr,
            otev: ot,
            der: b.ruin > 0.35 ? b.ruin * 0.85 : 0,
            plachta: b.ruin > 0.3 && r.ch(0.6) ? '#6a5a3a' : undefined
          });
          for (let s = s0; s <= s1; s++)
            for (const k of [0.22, 0.78]) komin(d.U[s] + d.W[s] * k, H + 1.4, D * 0.36, 1.9, c, { w: 0.9, hlava: kn, kour: r.ch(0.3) ? 0.8 : 0 });
        } else {
          plocha(x0, x1, 0, D, H, { c: kn, h: 0.95, t: dk(kn, 1.15), tvar: 'cimburi', deck: '#6a5c50', kon: [!ot[0], !ot[1]] });
          nahore(d, H, s0, s1, {
            hlavic: 1,
            anten: 1,
            navic: [(x, y, z) => susak(x, y, z, 4), (x, y, z) => pergola(x, y, z, 3.6, 3), (x, y, z) => holubnik(x, y, z, '#7a5a40')]
          });
        }
        // kamenná obranná věž
        const vz: number[] = b.floors > 6 ? Array.from({ length: s1 - s0 + 1 }, (_, i) => osa(d, s0 + i)) : [vs > 0 ? x1 - 2.6 : x0 + 2.6];
        for (const x of vz) svanska(x, D * 0.4, H, 1.9, b.floors > 6 ? 4.4 : ploch ? 4.6 : 6.4, c, kn, m);
      }
    };
  },
  // ——— Kazachstán: vybledlý beton, tyrkysové rohy, slunolamy, nádrže ———
  kazach: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#b5a88c', '#bcae94', '#aca28a'][(b.seed >>> 6) % 3],
      ty = '#23898a',
      zl = '#c9962e',
      be = '#cabfa4';
    return {
      zed: (s, f, i) => (v === 2 && (s * 3 + i + f) % 3 === 0 ? '#a3bdb4' : i === 1 ? dk(c, 0.94) : c),
      sokl: '#7f7460',
      spara: '#857a66',
      ram: v === 1 ? ty : '#8f836c',
      tab: 'dvoj',
      par: be,
      balk: v === 2 ? BALK.panel : BALK.slunolam,
      bc: () => (v === 2 ? ty : be),
      bc2: v === 1 ? zl : ty,
      kde: (s, f, k) => (v === 1 ? f % 2 === 1 : (f + s + (k & 1)) % 2 === 0),
      co: ['talir', 'talir', 'koberec', 'pradlo', 'sud'],
      sch: v === 1 ? 'mriz' : 'pas',
      schC: be,
      vchod: 'rohy',
      vo: { c: be, c2: ty, dv: '#2f6f78' },
      patro: (s, f, tw, R) => {
        if (!f) return;
        const pas = (y: number, h: number) => {
          pl(0, y, tw, y + h, 0.012, ty);
          const n = Math.round(tw / (h * 1.55));
          for (let i = 0; i < n; i++) rohy(((i + 0.5) * tw) / n, y + h * 0.44, h * 0.78, 0.02, i % 2 ? be : zl, 0.16);
        };
        if (v !== 1 && (f === 1 || (b.floors > 6 && f % 3 === 1))) pas(-0.42, 1);
        if (v === 0) {
          // svislé betonové lamely přes celou výšku
          for (const q of R)
            if (q.type !== 'schody')
              for (const x of q.b - q.a >= 6 ? [q.a + 0.12, q.a + 3, q.b - 0.12] : [q.a + 0.12, q.b - 0.12])
                kb(x - 0.09, 0, x + 0.09, FH, 0, 0.62, be, { v: f < b.floors - 1, s: false });
        } else if (v === 1) {
          // vodorovné slunolamy nad každým patrem oken
          kb(0, 2.42, tw, 2.54, 0, 0.85, be, { s: vs > 0 });
          for (let x = 0.2; x < tw; x += 1.6) kb(x - 0.05, 2.06, x + 0.05, 2.42, 0, 0.75, be, { v: true, s: false });
          pl(0, 0.05, tw, 0.62, 0.012, f % 2 ? ty : zl, 0.9, 1);
          const n = Math.round(tw / 0.9);
          for (let i = 0; i < n; i++) kos(((i + 0.5) * tw) / n, 0.33, 0.62, 0.4, 0.02, be);
        } else
          for (const q of R)
            if (q.type !== 'schody' && q.b - q.a >= 6)
              (pl(q.a + 2.55, 0.1, q.a + 3.45, FH - 0.1, 0.012, ty),
                rohy(q.a + 3, 1.7, 0.78, 0.02, be, 0.17),
                rohy(q.a + 3, 0.6, 0.6, 0.02, zl, 0.17));
        stekance(0, tw, FH, 2, '#8a7a5e', 1.6);
      },
      stit: (W, H, fl) => {
        stitPanel(W, fl, b.ruin, () => c, '#857a66', '#7f7460');
        if (v !== 1 && H > 9) {
          // koberec s beraními rohy
          const x0 = 1.1,
            x1 = W - 1.1,
            y0 = FH + 0.5,
            y1 = H - 0.8,
            m = W / 2;
          pl(x0, y0, x1, y1, 0.014, ty);
          for (const [q, col, z] of [
            [0.28, be, 0.018],
            [0.44, ty, 0.021]
          ] as const)
            pl(x0 + q, y0 + q, x1 - q, y1 - q, z, col);
          for (let y = y0 + 1.5; y < y1 - 1; y += 2.5) {
            rohy(m, y, 1.7, 0.028, be, 0.2);
            for (const s of [-1, 1]) (kos(m + s * 2.9, y + 0.1, 1.1, 1.5, 0.028, zl), kos(m + s * 2.9, y + 0.1, 0.5, 0.7, 0.034, ty));
          }
          for (let y = y0 + 0.55; y < y1 - 0.4; y += 0.62) for (const x of [x0 + 0.14, x1 - 0.14]) kos(x, y, 0.2, 0.42, 0.03, zl);
        } else stitMozaika(W, H, 'kazach', b.seed >>> 5, b.ruin, { ram: be, w: 7 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: be, h: 0.95, t: ty, deck: '#8f8268', kon: [!ot[0], !ot[1]] });
        const pas = (L: number) => {
          for (let i = 0, n = Math.round(L / 1.5); i < n; i++) rohy(((i + 0.5) * L) / n, H + 0.42, 0.66, 0.012, i % 2 ? ty : zl, 0.17);
        };
        na(x0, 0, D + 0.06, () => pas(x1 - x0));
        naStit(vs > 0 ? x1 + 0.06 : x0 - 0.06, 0, D, () => pas(D));
        nahore(d, H, s0, s1, {
          vetrak: '#a3967a',
          anten: 1,
          navic: [(x, y, z) => velkyTalir(x, y, z, r.f(0.9, 1.4)), kramy, (x, y, z) => susak(x, y, z, 4, 0.35 * vs)],
          kolik: 2
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          nadrz(x + (s % 2 ? -3.6 : 3.6), H + 0.05, D * 0.36, 1.5, 2.1, s % 2 ? '#9fb0a6' : '#b0a284', { nohy: 1.5, pas: ty });
          if (b.floors > 6) jurtaStrecha(x, D * 0.42, H + 0.05, 2.1, be, ty, zl);
          else velkyTalir(x, H + 0.05, D * 0.6, 1.3);
        }
      }
    };
  },
  // ——— Střední Asie: písková cihla, tyrkys, mříže, lomené oblouky ———
  asie: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#c0a070', '#cdbf9e', '#b8946a'][(b.seed >>> 6) % 3],
      bi = '#d8d0b8',
      ty = '#1f8f96',
      mo = '#1f5a94',
      m = b.floors > 6 ? 2.2 : 1.5,
      kach = (x0: number, x1: number, y: number, h: number) => {
        const n = Math.round((x1 - x0) / (h * usp(1, 1.7)));
        for (let i = 0; i < n; i++) {
          const x = lp(x0, x1, (i + 0.5) / n),
            q = (x1 - x0) / n;
          pl(x - q / 2, y, x + q / 2, y + h, 0.02, i % 2 ? ty : mo, 1, 1, 0.1);
          kos(x, y + h / 2, q * 0.72, h * 0.72, 0.026, i % 2 ? bi : ty);
        }
      };
    return {
      mat: 'cihla',
      m,
      zed: (s, f, i) => (i === 1 ? dk(c, 0.95) : (s + f) % 5 === 4 ? bi : c),
      sokl: dk(c, 0.8),
      ram: v === 1 ? ty : '#8a6a48',
      tab: 'kriz',
      roz: w => (w >= 6 ? [v === 1 && !d.vel ? 3 : 2, v === 1 ? (d.vel ? 1.5 : 1.12) : 1.4] : [1, Math.min(w - 1.2, 1.4)]),
      okno: [0.7, 2.36],
      obl: v === 2 ? undefined : 0.2,
      lemO: v === 2 ? undefined : bi,
      samb: v === 2 ? SAMB.kachle(ty, mo, 0.17) : undefined,
      par: bi,
      balk: BALK.pandzara,
      bc: () => bi,
      bc2: ty,
      kam: v === 0 ? 'cely' : 'pul',
      kde: (s, f, k) => (v === 0 ? (f + s + (k & 1)) % 2 === 0 : (f + s + k) % 3 !== 0),
      co: ['koberec', 'pradlo', 'papriky', 'talir'],
      sch: 'mriz',
      schC: bi,
      vchod: 'pestak',
      vo: { c: bi, c2: ty, dv: '#5d3c26' },
      patro: (_, f, tw) => {
        if (f === 1 || (f && v === 2 && !d.vel) || (b.floors > 6 && f % 3 === 1)) kach(0, tw, -0.24, 0.44);
        if (f === b.floors - 1) kach(0, tw, FH - 0.36, 0.34);
      },
      stit: (W, H, fl) => {
        stitPanel(W, fl, b.ruin, () => c, null, dk(c, 0.8), 1);
        for (let y = 0.31 * m; y < H; y += 0.31 * m) pl(0, y - 0.02, W, y + 0.03 * m, 0.005, c, 0.8);
        if (H < 9) return kach(0, W, H - 0.6, 0.5);
        // velký portálový výklenek v kachlovém rámu
        const w = W - 2.4,
          y0 = FH + 0.3,
          h = Math.min(H - y0 - 0.9, w * 2.1),
          x = W / 2,
          A = oblouk(w - 2.2, h - 1.4, 0.24, 10),
          px = 0.36;
        pl(x - w / 2, y0, x + w / 2, y0 + h, 0.012, bi);
        vzor(x - w / 2, y0, w, h, px, 0.02, (i, j, nx, ny) => {
          const o = Math.min(i, nx - 1 - i, ny - 1 - j);
          return o === 0 ? mo : o === 1 ? ((i + j) % 2 ? ty : bi) : null;
        });
        mn(
          A.map(([a, q]): V2 => [x + a, y0 + q])
            .concat([
              [x + w / 2 - 1.1, y0],
              [x - w / 2 + 1.1, y0]
            ] as V2[])
            .reverse(),
          0.03,
          mo
        );
        // hvězdicová mozaika uvnitř oblouku
        const O = MOZA.asie[(b.seed >>> 5) % 2],
          W2 = w - 2.2,
          H2 = h - 1.4;
        g.push();
        vzor(
          x - W2 / 2,
          y0,
          W2,
          H2,
          0.3,
          0.04,
          (i, j, nx, ny) => {
            const X = ((i + 0.5) / nx) * W2 - W2 / 2,
              Y = ((j + 0.5) / ny) * H2;
            // uvnitř oblouku?
            let top = 0;
            for (let k = 0; k < A.length - 1; k++)
              if (X >= A[k][0] && X <= A[k + 1][0]) top = lp(A[k][1], A[k + 1][1], (X - A[k][0]) / (A[k + 1][0] - A[k][0]));
            if (Y > top - 0.12) return null;
            const u = X / (W2 / 2),
              q = (Y - H2 * 0.45) / (W2 / 2);
            let col: Cl | null = null;
            for (let k = O.t.length - 1; k >= 0 && col === null; k--) if (uvnitr(O.t[k], u, q)) col = O.t[k].c;
            return col ?? O.poz(u, q);
          },
          0.1,
          3
        );
        g.pop();
        lemO(x, y0, A, 0.24, 0.08, bi, 0.06, ty);
        for (const s of [-1, 1]) pl(x + s * (W2 / 2) - (s < 0 ? 0.24 : 0), y0, x + s * (W2 / 2) + (s > 0 ? 0.24 : 0), y0 + A[0][1], 0.08, bi);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: bi, h: 1, t: c, tvar: v === 1 ? 'zuby' : 'rovna', deck: '#a88a62', kon: [!ot[0], !ot[1]] });
        na(0, 0, D + 0.06, () => kach(x0, x1, H + 0.12, 0.48));
        naStit(vs > 0 ? x1 + 0.06 : x0 - 0.06, 0, D, () => kach(0, D, H + 0.12, 0.48));
        nahore(d, H, s0, s1, {
          hlavic: 1,
          anten: 1,
          navic: [
            (x, y, z) => topcan(x, y, z, '#8a2c34'),
            (x, y, z) => susak(x, y, z, 4),
            (x, y, z) => topcan(x, y, z, '#2f5f7a'),
            (x, y, z) => velkyTalir(x, y, z, 0.9)
          ],
          kolik: 2
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s),
            z = D * 0.36,
            R = b.floors > 6 ? 1.9 : 1.6;
          tambour(x, z, H, R, 1.7, c, bi, ty, mo);
          kopule(x, z, H + 1.7, R * 1.04, R * 1.5, ty, '#2aa3a4', { n: 20, q: 1.35, zeb: 0.07, spice: '#c9a03a' });
          if (s === s0 || s === s1) {
            const X = s === s0 ? x0 + 1.2 : x1 - 1.2;
            kopule(X, 1.2, H + 0.9, 0.95, 1.3, ty, '#2aa3a4', { n: 12, rad: 5, q: 1.3 });
            kr(X - 1, H, X + 1, H + 0.95, 0.2, 2.2, bi);
          }
        }
      }
    };
  }
} satisfies Record<string, (d: Dum) => Pod>);
/** Kamenná věž se střílnami a předsunutým ochozem, nahoře stan. */
function svanska(x: number, z: number, y: number, R: number, h: number, c: Cl, kn: Cl, m: number) {
  const K = (R2: number, y0: number, y1: number, cc: Cl) => {
    kr(x - R2, y0, x + R2, y1, z - R2, z + R2, dk(cc, 0.9), dk(cc, 0.8));
    na(x - R2, 0, z + R2, () => zdivo('kvadry', 0, 2 * R2, y0, y1, [], cc, m * 0.8));
    naStit(vs > 0 ? x + R2 : x - R2, z - R2, z + R2, () => zdivo('kvadry', 0, 2 * R2, y0, y1, [], cc, m * 0.8));
  };
  K(R, y - 0.1, y + h - 1.5, c);
  // krakorce a ochoz
  const R2 = R + 0.42;
  for (const S of [0, 1]) {
    const f = () => {
      for (let i = 0; i < 5; i++) {
        const u = 0.25 + (i * (2 * R2 - 0.8)) / 4;
        kb(u, y + h - 2, u + 0.3, y + h - 1.5, -0.42, 0, kn, { v: true });
      }
    };
    S ? naStit(vs > 0 ? x + R2 : x - R2, z - R2, z + R2, f) : na(x - R2, 0, z + R2, f);
  }
  K(R2, y + h - 1.5, y + h, mx(c, kn, 0.3));
  q4(g, [x - R2, y + h - 1.5, z - R2], [x + R2, y + h - 1.5, z - R2], [x + R2, y + h - 1.5, z + R2], [x - R2, y + h - 1.5, z + R2], '#2a2420');
  const okna = (w: number) => {
    for (const u of [0.28, 0.72]) {
      const A = oblouk(0.55, 0.95, 0, 4);
      mn(
        A.map(([a, q]): V2 => [w * u + a, y + h - 1.25 + q])
          .concat([
            [w * u + 0.275, y + h - 1.25],
            [w * u - 0.275, y + h - 1.25]
          ] as V2[])
          .reverse(),
        0.045,
        '#120f0d',
        0.02
      );
    }
  };
  na(x - R2, 0, z + R2, () => okna(2 * R2));
  naStit(vs > 0 ? x + R2 : x - R2, z - R2, z + R2, () => okna(2 * R2));
  // střílny sedí na dříku, ten je proti ochozu hlouběji
  const strilny = () => {
    for (let yy = y + 1; yy < y + h - 2.4; yy += 1.5) pl(R - 0.13, yy, R + 0.13, yy + 0.75, 0.045, '#120f0d');
  };
  na(x - R, 0, z + R, strilny);
  naStit(vs > 0 ? x + R : x - R, z - R, z + R, strilny);
  stan(x, z, y + h, R2 + 0.15, 1.7, 4, { typ: 'taska', c: '#8a5a44', m: 0.9 });
}
/** Osmiboký tambur pod kopuli s okny a kachlovým pásem. */
function tambour(x: number, z: number, y: number, R: number, h: number, c: Cl, bi: Cl, ty: Cl, mo: Cl) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = PI / 8 - (i / n) * TAU,
      e = PI / 8 - ((i + 1) / n) * TAU,
      A: V3 = [x + Math.cos(a) * R * 1.08, y, z + Math.sin(a) * R * 1.08],
      B: V3 = [x + Math.cos(e) * R * 1.08, y, z + Math.sin(e) * R * 1.08],
      P = (t: number, H: number, k = 1): V3 => [x + (lp(A[0], B[0], t) - x) * k, y + H, z + (lp(A[2], B[2], t) - z) * k];
    q4(g, P(0, 0), P(1, 0), P(1, h), P(0, h), dk(c, 0.85), undefined, c);
    q4(g, P(0, h - 0.42, 1.02), P(1, h - 0.42, 1.02), P(1, h - 0.08, 1.02), P(0, h - 0.08, 1.02), i % 2 ? ty : mo);
    q4(g, P(0, h - 0.08, 1.06), P(1, h - 0.08, 1.06), P(1, h + 0.04, 1.06), P(0, h + 0.04, 1.06), bi);
    // lomené okénko
    q4(
      g,
      P(0.32, 0.25, 1.015),
      P(0.68, 0.25, 1.015),
      P(0.68, 0.85, 1.015),
      P(0.32, 0.85, 1.015),
      i % 2 ? lc('#14181a') : bi,
      undefined,
      undefined,
      undefined,
      i % 2 ? le() : 0
    );
    t3(g, P(0.32, 0.85, 1.015), P(0.68, 0.85, 1.015), P(0.5, 1.15, 1.015), i % 2 ? lc('#14181a') : bi, undefined, undefined, i % 2 ? le() : 0);
  }
}
/** Světlo z kouřového otvoru jurty nebo čumu. */
function sanyrak(x: number, y: number, z: number, R: number) {
  if (zive)
    for (let i = 0; i < 8; i++)
      t3(
        g,
        [x, y, z],
        [x + Math.cos(-(i / 8) * TAU) * R, y, z + Math.sin(-(i / 8) * TAU) * R],
        [x + Math.cos((-(i + 1) / 8) * TAU) * R, y, z + Math.sin((-(i + 1) / 8) * TAU) * R],
        '#f0b860',
        '#c86a28',
        '#c86a28',
        0.7
      );
}
/** Betonová jurta na střeše: nástavba strojovny s ornamentem. */
function jurtaStrecha(x: number, z: number, y: number, R: number, c: Cl, ty: Cl, zl: Cl) {
  const n = 14,
    pas: [number, number, Cl][] = [
      [0, 0.5, dk(c, 0.85)],
      [0.5, 1.15, ty],
      [1.15, 1.7, c]
    ];
  for (let i = 0; i < n; i++) {
    const a = (-i / n) * TAU,
      e = (-(i + 1) / n) * TAU,
      P = (t: number, h: number, q: number): V3 => [x + Math.cos(t) * q, y + h, z + Math.sin(t) * q];
    for (const [h0, h1, col] of pas) q4(g, P(a, h0, R), P(e, h0, R), P(e, h1, R), P(a, h1, R), col);
    // ornament na pásu
    const m = (a + e) / 2;
    t3(g, P(a, 0.55, R * 1.01), P(e, 0.55, R * 1.01), P(m, 1.1, R * 1.01), i % 2 ? zl : c);
    q4(g, P(a, 1.7, R * 1.06), P(e, 1.7, R * 1.06), P(e, 2.5, R * 0.62), P(a, 2.5, R * 0.62), dk(c, i % 2 ? 0.92 : 1.05));
    q4(g, P(a, 2.5, R * 0.62), P(e, 2.5, R * 0.62), P(e, 2.9, R * 0.2), P(a, 2.9, R * 0.2), i % 2 ? ty : c);
  }
  g.at(x, y + 2.85, z, g => g.cyl(R * 0.2, R * 0.24, 0.25, hx(zl), { seg: 10, top: '#1a1a18' }));
  sanyrak(x, y + 3.11, z, R * 0.17);
}

// ═════════════ stalinky: paláce kraje ═════════════
const ROS = (w: number): [number, number] => (w >= 8 ? [3, 1.4] : w >= 5 ? [2, 1.3] : [1, 1.4]);
/** Kus vysokého řádu v jednom patře: patka v prvním, hlavice v posledním. */
function rad(d: Dum, f: number, X: number[], w: number, c: Cl, typ: 'pul' | 'pil', o: { od?: number; po?: number; hl?: Cl } = {}) {
  const a = o.od ?? 1,
    e = o.po ?? d.b.floors - 1,
    hl = o.hl ?? c,
    v = typ === 'pul' ? w * 0.6 : 0.2;
  if (f < a || f > e) return;
  for (const x of X) {
    const y0 = f === a ? 0.6 : 0,
      y1 = f === e ? FH - 0.95 : FH;
    if (f === a) (kb(x - w * 0.75, 0, x + w * 0.75, 0.4, 0, v + 0.12, hl), kb(x - w * 0.62, 0.4, x + w * 0.62, 0.62, 0, v + 0.05, hl));
    if (typ === 'pil') kb(x - w / 2, y0, x + w / 2, y1, 0, v, c, { v: true, s: false });
    else
      for (let i = 0; i < 5; i++) {
        const p = PI * (1 - i / 5),
          q = PI * (1 - (i + 1) / 5),
          k = dk(c, i % 2 ? 0.92 : 1.03);
        q4(
          g,
          [x + (Math.cos(p) * w) / 2, y0, (Math.sin(p) * w) / 2],
          [x + (Math.cos(q) * w) / 2, y0, (Math.sin(q) * w) / 2],
          [x + (Math.cos(q) * w) / 2, y1, (Math.sin(q) * w) / 2],
          [x + (Math.cos(p) * w) / 2, y1, (Math.sin(p) * w) / 2],
          k
        );
      }
    if (f === e)
      (kb(x - w * 0.6, FH - 0.95, x + w * 0.6, FH - 0.72, 0, v + 0.05, hl), kb(x - w * 0.8, FH - 0.72, x + w * 0.8, FH - 0.5, 0, v + 0.16, hl));
  }
}
/** Souměrný štít nad římsou: P = pravá půlka obrysu odspodu nahoru, líc v rovině z = 0, hřbet o tl vzadu. */
function silueta(x: number, y: number, P: V2[], c: Cl, li: Cl, tl = 0.4, w = 0.2) {
  g.push().t(x, y, 0);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      b = P[i + 1];
    if (b[1] - a[1] > 0.01) {
      q4(g, [-a[0], a[1], 0.04], [a[0], a[1], 0.04], [b[0], b[1], 0.04], [-b[0], b[1], 0.04], c);
      q4(g, [a[0], a[1], -tl], [-a[0], a[1], -tl], [-b[0], b[1], -tl], [b[0], b[1], -tl], dk(c, 0.7));
    }
    for (const s of [-1, 1]) {
      const A: V3 = [s * a[0], a[1], 0.12],
        B: V3 = [s * b[0], b[1], 0.12],
        A2: V3 = [s * a[0], a[1], -tl],
        B2: V3 = [s * b[0], b[1], -tl];
      s > 0 ? q4(g, A, A2, B2, B, li) : q4(g, B, B2, A2, A, li);
      s > 0 ? cara(b[0], b[1], a[0], a[1], w, 0.125, li) : cara(-a[0], a[1], -b[0], b[1], w, 0.125, li);
    }
  }
  g.pop();
}
const kokos = (w: number, h: number): V2[] => [
  [w, 0],
  [w, h * 0.3],
  [w * 0.92, h * 0.5],
  [w * 0.68, h * 0.68],
  [w * 0.36, h * 0.8],
  [w * 0.14, h * 0.9],
  [0, h * 1.08]
];
const baroko = (w: number, h: number): V2[] => [
  [w, 0],
  [w, h * 0.12],
  [w * 0.8, h * 0.2],
  [w * 0.7, h * 0.36],
  [w * 0.66, h * 0.52],
  [w * 0.42, h * 0.58],
  [w * 0.38, h * 0.74],
  [w * 0.26, h * 0.92],
  [0, h]
];
/** Nárožní arkýř: mnohoboká věž na viditelném rohu; cap dostane střed, výšku a poloměr. */
function arkyr(
  d: Dum,
  R: number,
  y1: number,
  o: {
    c: (f: number, i: number) => Cl;
    li: Cl;
    ram?: Cl;
    n?: number;
    y0?: number;
    okna?: 'okno' | 'pas' | 'lomene' | 'kruh' | 'nic';
    rady?: Cl;
    cap: (x: number, z: number, y: number, R: number) => void;
  }
) {
  const { b } = d,
    x = vs > 0 ? b.L : 0,
    z = b.D,
    n = o.n ?? 12,
    y0 = o.y0 ?? FH + 0.05,
    H = b.floors * FH,
    A = (i: number) => PI / n - (i / n) * TAU,
    P = (i: number, q: number, y: number): V3 => [x + Math.cos(A(i)) * q, y, z + Math.sin(A(i)) * q],
    prst = (y: number, h: number, q: number, c: Cl) => {
      for (let i = 0; i < n; i++) {
        q4(g, P(i, q, y), P(i + 1, q, y), P(i + 1, q, y + h), P(i, q, y + h), dk(c, 0.88), undefined, c);
        q4(g, P(i, q, y + h), P(i + 1, q, y + h), P(i + 1, R, y + h), P(i, R, y + h), dk(c, 1.06));
      }
    };
  const Y = [y0];
  for (let f = Math.floor(y0 / FH) + 1; f * FH < y1 - 0.4; f++) Y.push(f * FH);
  Y.push(y1);
  for (let i = 0; i < n; i++) {
    const a = A(i + 0.5),
      u = Math.cos(a) * vs,
      w = Math.sin(a),
      uvnitr0 = u < 0.05 && w < 0.05,
      vidi = u + w > -0.1;
    if (y0 > 0.5 && !uvnitr0) q4(g, P(i, 0.3, y0 - 1.5), P(i + 1, 0.3, y0 - 1.5), P(i + 1, R, y0), P(i, R, y0), dk(o.li, 0.6), undefined, o.li);
    for (let k = 0; k < Y.length - 1; k++) {
      const p = Y[k],
        q = Y[k + 1],
        f = Math.round(p / FH),
        c = o.c(f, i);
      if (uvnitr0 && q <= H + 0.1) continue;
      q4(g, P(i, R, p), P(i + 1, R, p), P(i + 1, R, q), P(i, R, q), dk(c, 0.94), undefined, c);
      if (!vidi || o.okna === 'nic' || q - p < 1.9) continue;
      const W = 2 * R * Math.sin(PI / n),
        T = R * Math.cos(PI / n);
      g.push()
        .t(x + Math.cos(a) * T, p, z + Math.sin(a) * T)
        .ry(-a + PI / 2);
      if (o.rady !== undefined) for (let yy = 0.36; yy < q - p; yy += 0.36) pl(-W / 2, yy - 0.03, W / 2, yy + 0.03, 0.012, o.rady);
      const w2 = Math.min(0.42, W * 0.32),
        h = Math.min(2.3, q - p - 0.35),
        ram = o.ram ?? o.li,
        zle = r.ch(b.ruin * 0.5);
      if (o.okna === 'pas') {
        pl(-W / 2 + 0.05, 0.1, W / 2 - 0.05, q - p - 0.1, 0.012, zle ? '#0b0d0f' : '#4a6b74', 0.75, 1.35, 0.1, zle ? 0 : -0.8);
        for (let yy = 0.55; yy < q - p; yy += 0.56) pl(-W / 2, yy - 0.05, W / 2, yy + 0.05, 0.02, '#a9b3ae');
        pl(-W / 2 - 0.02, 0, -W / 2 + 0.09, q - p, 0.022, '#a9b3ae');
      } else if (o.okna === 'kruh') {
        if (i % 2) kajuta(0, (q - p) * 0.56, Math.min(0.42, W * 0.4), ram);
      } else if (i % 2 === 0 || W > 1) {
        const L = o.okna === 'lomene',
          B = L ? oblouk(w2 * 2, h - 0.75, 0.22, 4) : null;
        if (B) {
          mn(
            B.map(([e, t]): V2 => [e, 0.75 + t])
              .concat([
                [w2, 0.75],
                [-w2, 0.75]
              ] as V2[])
              .reverse(),
            0.02,
            zle ? '#0b0d0f' : SKLO,
            0.1,
            zle ? 0 : -0.9
          );
          lemO(0, 0.75, B, 0.12, 0.03, ram);
          for (const s of [-1, 1]) pl(s * w2 - (s < 0 ? 0.12 : 0), 0.75, s * w2 + (s > 0 ? 0.12 : 0), 0.75 + B[0][1], 0.03, ram);
        } else {
          pl(-w2 - 0.1, 0.72, w2 + 0.1, h + 0.1, 0.012, ram);
          pl(-w2, 0.8, w2, h, 0.02, zle ? '#0b0d0f' : SKLO, 0.6, 1.6, 0.1, zle ? 0 : -0.9);
          pl(-0.035, 0.8, 0.035, h, 0.026, ram);
          pl(-w2, lp(0.8, h, 0.66), w2, lp(0.8, h, 0.66) + 0.07, 0.026, ram);
        }
        kb(-w2 - 0.12, 0.64, w2 + 0.12, 0.74, 0, 0.12, o.li);
      }
      g.pop();
    }
  }
  for (const y of Y.slice(y0 > 0.5 ? 0 : 1, -1)) prst(y - 0.12, 0.24, R + 0.1, o.li);
  prst(y1 - 0.3, 0.34, R + 0.26, o.li);
  o.cap(x, z, y1 + 0.04, R + 0.2);
}
/** Kamenné zábradlí na hraně střechy s pylony. Kreslí se v rovině průčelí. */
function balustra(x0: number, x1: number, y: number, c: Cl, vaza?: (x: number, y: number) => void) {
  const n = Math.max(1, Math.round((x1 - x0) / 4)),
    W = (x1 - x0) / n;
  kb(x0, y, x1, y + 0.14, -0.3, 0.1, c, { s: vs > 0 });
  kb(x0, y + 0.78, x1, y + 0.96, -0.28, 0.08, c, { s: true });
  for (let i = 0; i < n; i++) {
    const m = Math.round(W / 0.46);
    for (let k = 1; k < m; k++) {
      const x = x0 + i * W + (k * W) / m;
      if (r.ch(0.93)) pl(x - 0.08, y + 0.14, x + 0.08, y + 0.78, -0.06, c, 0.8, 0.95);
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = Math.min(x1 - 0.28, Math.max(x0 + 0.28, x0 + i * W));
    kb(x - 0.28, y, x + 0.28, y + 1.08, -0.38, 0.14, c, { b: true });
    vaza?.(x, y + 1.08);
  }
}
const vaza = (c: Cl) => (x: number, y: number) =>
  g.at(x, y, -0.12, g =>
    g.lathe(
      [
        [0.1, 0],
        [0.12, 0.12],
        [0.34, 0.42],
        [0.3, 0.6],
        [0.4, 0.72]
      ],
      hx(c),
      { seg: 7 }
    )
  );
/** Štít z okenních os podle podoby kraje; ne = kde okno vynechat. */
function stitOkna(
  d: Dum,
  P: Pod,
  W: number,
  H: number,
  fl: number,
  K: number[],
  ne?: (f: number, i: number) => boolean,
  w = Math.min(1.5, P.roz?.(5)[1] ?? 1.5) / 2
) {
  const { b } = d,
    mat = P.mat ?? 'hladka',
    m = P.m ?? 1,
    [y0, y1] = P.okno ?? [0.88, 2.32],
    ot: Otvor[] = [],
    F: number[] = [],
    sk = vs > 0 ? d.W.length - 1 : 0;
  for (let f = 1; f < fl; f++) K.forEach((k, i) => ne?.(f, i) || (ot.push([W * k - w, f * FH + y0, W * k + w, f * FH + y1]), F.push(f)));
  if (mat === 'hladka') stitPanel(W, fl, b.ruin, (f, i) => P.zed(sk, f, i), P.spara ?? null, P.sokl, P.spara === undefined ? 1 : 3, ot);
  else for (let f = 1; f < fl; f++) zdivo(mat, 0, W, f * FH, (f + 1) * FH, ot, P.zed(sk, f, 0), m * 1.08);
  if (P.matS || mat !== 'hladka') zdivo(P.matS ?? 'hladka', 0, W, 0, FH, [], P.sokl, m);
  ot.forEach((q, i) => {
    okno(...q, stavOkna(b.ruin), P.ram, TAB[P.tab], { par: P.par, ost: P.ost, klid: true });
    if (P.obl !== undefined) {
      const A = oblouk(q[2] - q[0], q[3] - q[1], P.obl, 6);
      cipy((q[0] + q[2]) / 2, q[1], q[3] + 0.01, A, 0.004, P.zed(sk, F[i], 0));
      if (P.lemO !== undefined) {
        lemO((q[0] + q[2]) / 2, q[1], A, 0.15, 0.045, P.lemO, 0.045);
        for (const k of [q[0] - 0.15, q[2]]) pl(k, q[1], k + 0.15, q[1] + A[0][1], 0.045, P.lemO, 0.9);
      }
    }
    if (P.samb) (P.poPatrech ? (P.samb as (f: number) => Samb)(F[i]) : (P.samb as Samb))(...q);
    if (P.okn) okenice(...q, P.okn[0], P.okn[1], 0.42, 0.14);
  });
}
/** Osy vysokého řádu po stranách schodiště a na rozhraní sekcí (místně v sekci). */
const osy = (d: Dum, s: number, k = 2.2): number[] => {
  const e = osa(d, s) - d.U[s];
  return [e - k, e + k];
};
const kraje2 = (d: Dum, s: number, tw: number, o = 0.34): number[] => [s ? 0 : o, ...(s === d.W.length - 1 ? [tw - o] : [])];
const kryt = (b: Bld, typ: Kryt, c: Cl, m = 1.1): SO => ({
  typ,
  c,
  m,
  der: b.ruin > 0.35 ? b.ruin * 0.85 : 0,
  plachta: b.ruin > 0.3 && r.ch(0.6) ? r.pick(['#4f6a5a', '#3f6f8a', '#6a5a3a']) : undefined
});
const STA: Record<string, (d: Dum) => Pod> = {
  // ——— Sever: okr a tyrkys s bílým štukem, zasklené arkýře, polární hvězda ———
  sever: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#cdd2d0',
      c = ['#bf8a40', '#a9563c', '#3f8784'][v],
      st = ['#2f7f80', '#3f6f78', '#9a4a34'][v];
    const P: Pod = {
      zed: (_, __, i) => (i === 1 ? dk(c, 1.07) : c),
      sokl: '#7d7a72',
      matS: 'kvadry',
      m: 1.6,
      ram: bi,
      tab: 'kriz',
      okno: [0.8, 2.35],
      roz: ROS,
      samb: SAMB.stuk(bi, 'klenak'),
      par: bi,
      balk: BALK.sklo,
      kam: 'okno',
      bram: bi,
      bc: (s, f) => [c, '#2f7f80', '#b9813a', '#a9563c'][(s + f + v) % 4],
      kde: (s, f) => (v === 2 ? (f + s) % 2 === 1 : true),
      co: ['lyze', 'bedny', 'drevo', 'ryby'],
      sch: 'oblouk',
      lemO: bi,
      vchod: 'tambur',
      vo: { c: '#7a5a3a', c2: '#c3b48e', dv: '#4a2c22' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.2, 0.3, 0.3, bi);
        rad(d, f, osy(d, s), 0.6, bi, 'pil');
        rad(d, f, kraje2(d, s, tw), 0.6, bi, 'pil');
        if (f === b.floors - 1) rimsa(0, tw, FH - 0.5, 0.45, 0.55, bi, { zub: bi, krok: 0.75 });
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.13, 0.87]);
        rimsa(0, W, FH - 0.2, 0.3, 0.3, bi);
        if (fl === b.floors) rimsa(0, W, H - 0.5, 0.45, 0.55, bi, { zub: bi, krok: 0.75 });
        stitMozaika(W, H - 0.4, 'sever', b.seed >>> 5, b.ruin, { ram: bi, w: 5.4, pomer: 1.2, px: 0.3 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'plech', st, 1.2),
          T = valba(x0, x1, 0, D, H + 0.05, 3, { ...K, pr: 0.7, prk: bi, otev: ot });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          na(0, 0, D + 0.2, () => {
            silueta(
              x,
              H,
              [
                [3.3, 0],
                [3.3, 0.5],
                [0, 3.1]
              ],
              c,
              bi
            );
            // polární hvězda
            for (let k = 0; k < 8; k++) {
              const a = (k * PI) / 4,
                R = k % 2 ? 0.42 : 0.95;
              t3(
                g,
                [x + Math.cos(a - 0.4) * 0.18, H + 1.25 + Math.sin(a - 0.4) * 0.18, 0.08],
                [x + Math.cos(a) * R, H + 1.25 + Math.sin(a) * R, 0.08],
                [x + Math.cos(a + 0.4) * 0.18, H + 1.25 + Math.sin(a + 0.4) * 0.18, 0.08],
                bi
              );
            }
            kruh(x, H + 1.25, 0.24, 0.09, '#d3a640', 8);
          });
          pricna(x, H, D + 0.2, 3.3, 2.9, T, K, false);
          for (const k of [0.14, 0.3, 0.7, 0.86])
            komin(d.U[s] + d.W[s] * k, H + 1.4, D * 0.34, 2.4, '#8a5a44', { w: 0.8, hlava: bi, kour: r.ch(0.18) ? 0.9 : 0 });
          antena(d.U[s] + d.W[s] * r.f(0.36, 0.64), H + 2.7, D / 2, 3.4);
        }
        if (vs > 0 ? !ot[1] : !ot[0]) {
          arkyr(d, 1.7, H + 2.4, {
            c: () => c,
            li: bi,
            cap: (x, z, y, R) => {
              stan(x, z, y, R, 3.8, 12, { typ: 'plech', c: st, m: 0.8 }, PI / 12);
              spice(x, y + 3.6, z, 1.8, '#c9a03a', 'hvezda');
            }
          });
          if (zima) na(0, 0, D, () => ledopad(vs > 0 ? b.L - 2.6 : 2.6, H, 0.7));
        }
      }
    };
    return P;
  },
  // ——— Střed: sloupy přes čtyři patra, trojúhelníkové štíty, věž s hodinami ———
  stred: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#cdbd98', '#c9a25a', '#a3b08c'][v],
      st = '#d8d2c0',
      sr = ['#5d7a66', '#7a4434', '#5f6a70'][(b.seed >>> 7) % 3],
      zl = '#b89a4a',
      ark = (b.seed >>> 9) % 3 > 0;
    const P: Pod = {
      zed: (_, f, i) => (f === b.floors - 1 ? dk(c, 0.92) : i === 1 ? dk(c, 1.06) : c),
      sokl: '#a59a86',
      matS: 'kvadry',
      m: 1.7,
      ram: '#d0cab8',
      tab: 'stal',
      okno: [0.72, 2.36],
      roz: ROS,
      poPatrech: true,
      samb: ((f: number) => SAMB.stuk(st, f === 1 ? 'troj' : f === 2 ? 'obl' : f === b.floors - 1 ? 'nic' : 'klenak')) as (f: number) => Samb,
      par: st,
      balk: BALK.kuzelky,
      kam: 'okno',
      kde: (s, f, k) => (v === 1 ? f === 2 || f === 3 : f === 1 || (f === 3 && k % 2 === 0)),
      bc: () => st,
      co: ['pradlo', 'kytky', 'bedny'],
      sch: 'oblouk',
      lemO: st,
      vchod: 'portal',
      vo: { c: st, c2: c, dv: '#5a3a28' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.22, 0.32, 0.32, st, { st: true });
        rad(d, f, osy(d, s), 0.85, st, 'pul', { hl: st });
        rad(d, f, kraje2(d, s, tw), 0.7, st, 'pil');
        if (f === b.floors - 1) {
          rimsa(0, tw, FH - 0.5, 0.45, 0.62, st, { zub: st, krok: 0.6, st: true });
          // věnce pod římsou
          for (let x = 1.4; x < tw; x += 2.6)
            if (Math.abs(x - tw / 2) > 2.6) (kruh(x, FH - 0.72, 0.2, 0.03, st, 8), kruh(x, FH - 0.72, 0.1, 0.04, dk(c, 0.7), 6));
        }
        if (r.ch(0.2)) oprys(r.f(1.5, tw - 1.5), r.f(0.2, 0.5), r.f(0.9, 1.8), 0.5);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.18, 0.5, 0.82], (f, i) => i === 1 && f > 1 && fl > 3);
        for (const x of [0, W - 0.62])
          for (let y = FH; y < H - 0.6; y += 0.62)
            kb(
              x + (Math.round(y / 0.62) % 2 ? 0 : x ? 0.16 : 0),
              y + 0.03,
              x + 0.62 - (Math.round(y / 0.62) % 2 || x ? 0 : 0.16),
              y + 0.6,
              0,
              0.09,
              st,
              { v: true }
            );
        rimsa(0, W, FH - 0.22, 0.32, 0.32, st, { st: true });
        if (fl === b.floors) rimsa(0, W, H - 0.5, 0.45, 0.62, st, { zub: st, krok: 0.6, st: true });
        if (fl > 3) {
          // medailon s klasy a hvězdou
          const y = lp(FH * 2, H, 0.45),
            R = 1.7;
          kruh(W / 2, y, R, 0.03, st, 20);
          kruh(W / 2, y, R * 0.82, 0.045, dk(c, 0.78), 20);
          for (const s of [-1, 1])
            for (let i = 0; i < 7; i++) {
              const a = -PI / 2 + s * (0.35 + i * 0.33);
              kos(W / 2 + Math.cos(a) * R * 0.66, y + Math.sin(a) * R * 0.66, 0.24, 0.42, 0.06, zl);
            }
          for (let i = 0; i < 5; i++) {
            const a = PI / 2 + (i * TAU) / 5;
            t3(
              g,
              [W / 2 + Math.cos(a - 0.62) * 0.36, y + Math.sin(a - 0.62) * 0.36, 0.06],
              [W / 2 + Math.cos(a) * 0.95, y + Math.sin(a) * 0.95, 0.06],
              [W / 2 + Math.cos(a + 0.62) * 0.36, y + Math.sin(a + 0.62) * 0.36, 0.06].slice() as V3,
              st
            );
            t3(
              g,
              [W / 2, y, 0.06],
              [W / 2 + Math.cos(a - 0.63) * 0.37, y + Math.sin(a - 0.63) * 0.37, 0.06],
              [W / 2 + Math.cos(a + 0.63) * 0.37, y + Math.sin(a + 0.63) * 0.37, 0.06],
              st
            );
          }
        }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'plech', sr, 1.2);
        valba(x0, x1, 0, D - 0.5, H + 0.05, 2.8, { ...K, pr: 0, prk: st, otev: ot, holy: true });
        na(0, 0, D + 0.35, () =>
          balustra(
            x0,
            x1,
            H,
            st,
            v === 2
              ? vaza(st)
              : (x, y) =>
                  g.at(x, y, -0.12, g =>
                    g.lathe(
                      [
                        [0.2, 0],
                        [0.16, 0.3],
                        [0, 1.1]
                      ],
                      hx(st),
                      { seg: 4 }
                    )
                  )
          )
        );
        const hl = (s0 + s1) >> 1;
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          if (s === hl) {
            // věž s hodinami ve dvou stupních
            const z = D - 2.6;
            vezik(x - 2.5, x + 2.5, z - 2.5, z + 2.5, H - 0.05, H + 4.6, c, (w, h) => {
              for (const u of [0, w - 0.55]) kb(u, 0, u + 0.55, h, 0, 0.12, st, { v: true });
              kb(-0.25, h - 0.4, w + 0.25, h, 0, 0.35, st, { s: true });
              hodiny(w / 2, h * 0.54, 1.35, 0.04);
            });
            for (const a of [-2.3, 2.3]) for (const e of [-2.3, 2.3]) obelisk(x + a, H + 4.6, z + e, 1.6, st);
            vezik(x - 1.5, x + 1.5, z - 1.5, z + 1.5, H + 4.6, H + 7.6, c, (w, h) => {
              for (const u of [0, w - 0.4]) kb(u, 0, u + 0.4, h, 0, 0.12, st, { v: true });
              kb(-0.18, h - 0.3, w + 0.18, h, 0, 0.28, st, { s: true });
              const A = oblouk(1.1, 2, 0, 6);
              mn(
                A.map(([p, q]): V2 => [w / 2 + p, 0.4 + q])
                  .concat([
                    [w / 2 + 0.55, 0.4],
                    [w / 2 - 0.55, 0.4]
                  ] as V2[])
                  .reverse(),
                0.03,
                '#15181a'
              );
              lemO(w / 2, 0.4, A, 0.15, 0.05, st);
            });
            stan(x, z, H + 7.6, 1.8, 3.6, 8, { typ: 'plech', c: sr, m: 0.8 }, PI / 8);
            spice(x, H + 11, z, 1.8, zl, 'hvezda');
          } else
            na(0, 0, D + 0.36, () => {
              silueta(
                x,
                H + 0.05,
                [
                  [3.4, 0],
                  [3.4, 0.4],
                  [0, 2.7]
                ],
                dk(c, 0.95),
                st,
                0.5,
                0.26
              );
              kruh(x, H + 1.15, 0.62, 0.06, st, 12);
              kruh(x, H + 1.15, 0.42, 0.07, '#1c2830', 10, 0.42, '#101518', -0.9);
            });
          for (const k of [0.16, 0.84]) komin(d.U[s] + d.W[s] * k, H + 1.4, D * 0.34, 2.2, '#8a5a44', { w: 0.9, hlava: st });
          for (const k of [0.27, 0.73]) antena(d.U[s] + d.W[s] * k, H + 1.8, D * 0.45, 2.6);
        }
        if (ark && (vs > 0 ? !ot[1] : !ot[0]))
          arkyr(d, 1.8, H + 2.6, {
            c: f => (f % 2 ? c : dk(c, 0.95)),
            li: st,
            cap: (x, z, y, R) => {
              kopule(x, z, y, R, 1.7, sr, dk(sr, 1.2), { n: 16, q: 1, zeb: 0.04 });
              g.at(x, y + 1.6, z, g => g.cyl(0.5, 0.55, 0.8, hx(st), { seg: 8 }));
              stan(x, z, y + 2.4, 0.7, 1.7, 8, { typ: 'plech', c: sr, m: 0.5 }, PI / 8);
              spice(x, y + 4, z, 1.2, zl, 'koule');
            }
          });
      }
    };
    return P;
  },
  // ——— Povolží: červená a bílá cihla, kokošníky, stanová věž ———
  povolzi: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#cbc3b2',
      ce = ['#9a4430', '#a34c32', '#8f4a36'][(b.seed >>> 6) % 3],
      A = v === 1 ? bi : ce,
      B = v === 1 ? ce : bi,
      sr = ['#4c7060', '#7c3f30', '#5c7284'][(b.seed >>> 7) % 3],
      drevo = v === 2;
    const P: Pod = {
      mat: 'cihla',
      m: 1.8,
      zed: (_, f) => (drevo && f === b.floors - 1 ? '#8f7048' : A),
      sokl: drevo ? '#b5aa96' : v === 1 ? '#8f8a7c' : '#a59a86',
      matS: 'kvadry',
      ram: '#d4cdbd',
      tab: 'kriz',
      okno: [0.74, 2.3],
      roz: ROS,
      obl: -0.13,
      samb: SAMB.cihla(B, dk(B, 0.86), true),
      par: B,
      balk: BALK.mriz,
      kam: 'okno',
      bc: () => '#26302c',
      bc2: B,
      kde: (s, f, k) => (f + s + k) % 2 === 0,
      co: ['koberec', 'pradlo', 'bedny', 'kytky'],
      sch: 'oblouk',
      lemO: B,
      vchod: 'kokosnik',
      vo: { c: A, c2: B, dv: '#3f5a4c' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.2, 0.3, 0.28, B, { zub: B, krok: 0.6 });
        const T = f === b.floors - 1;
        if (f && !(drevo && T)) {
          // dýnkové sloupky po stranách schodiště
          const N = d.vel ? 3 : 4;
          for (const x of osy(d, s))
            for (let k = 0; k < N; k++) {
              const y = (k * FH) / N;
              kb(x - 0.24, y + 0.06, x + 0.24, y + FH / N / 2, 0, 0.3, B, { s: vs > 0 && !d.vel });
              kb(x - 0.36, y + FH / N / 2, x + 0.36, y + FH / N, 0, 0.42, k % 2 ? B : dk(B, 0.9), { s: vs > 0 });
            }
          for (const x of kraje2(d, s, tw, 0.3))
            for (let k = 0; k < 6; k++)
              pl(x - (k % 2 ? 0.22 : 0.36), (k * FH) / 6, x + (k % 2 ? 0.22 : 0.36), ((k + 1) * FH) / 6, 0.035, B, 0.95, 1.02, 0.08);
          if (f > 1) {
            // pás kosočtverců mezi patry
            pl(0, -0.24, tw, 0.24, 0.02, B);
            const n = Math.round(tw / usp(0.6, 1));
            for (let i = 0; i < n; i++) kos(((i + 0.5) * tw) / n, 0, (tw / n) * 0.72, 0.36, 0.03, A);
          }
        }
        if (drevo && T) {
          kb(0, -0.16, tw, 0.14, 0, 0.3, '#7d6248', { s: true });
          krajka(0, tw, -0.14, -0.3, 0.46, 0.31, bi);
        }
        if (T) rimsa(0, tw, FH - 0.42, 0.38, 0.5, drevo ? '#7d6248' : B, { zub: drevo ? bi : B, krok: 0.55 });
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.17, 0.83]);
        const h = Math.min(H - FH - 1.8, 7);
        // kobercový vzor z cihel mezi okny
        vzor(W * 0.29, FH + 0.6, W * 0.42, H - FH - 1.4, 0.3, 0.03, (i, j, nx) => {
          const x = Math.abs(i - (nx - 1) / 2),
            u = (x + j) % 8,
            t = (((x - j) % 8) + 8) % 8;
          return u < 1 || t < 1 ? B : (u - 4) ** 2 + (t - 4) ** 2 < 1.5 ? B : null;
        });
        void h;
        rimsa(0, W, FH - 0.2, 0.3, 0.28, B, { zub: B, krok: 0.6 });
        if (fl === b.floors) rimsa(0, W, H - 0.42, 0.38, 0.5, drevo ? '#7d6248' : B, { zub: B, krok: 0.55 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'plech', sr, 1.15),
          T = valba(x0, x1, 0, D, H + 0.05, 4.2, { ...K, pr: 0.65, prk: bi, otev: ot, hb: 5 });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s),
            U = d.U[s];
          for (const [q, w, h] of [
            [x, 3.2, 3.9],
            [U + 3.4, 1.7, 2.1],
            [U + d.W[s] - 3.4, 1.7, 2.1]
          ] as const) {
            na(0, 0, D + 0.25, () => {
              silueta(q, H, kokos(w, h), A, B, 0.45, 0.24);
              silueta(q, H + 0.02, kokos(w * 0.62, h * 0.6), dk(A, 0.82), B, 0, 0.16);
              kruh(q, H + h * 0.28, w * 0.24, 0.16, B, d.vel ? 8 : 12);
              kruh(q, H + h * 0.28, w * 0.15, 0.17, w > 2 ? '#1c2830' : A, d.vel ? 7 : 10, w * 0.15, w > 2 ? '#101518' : A, w > 2 ? -0.9 : 0);
            });
            if (w > 2) pricna(q, H, D + 0.2, w * 0.52, h * 0.62, T, K, false);
          }
          for (const k of [0.32, 0.68]) komin(U + d.W[s] * k, H + 1.8, D * 0.36, 3.2, ce, { w: 1, hlava: bi, pruh: bi, kour: r.ch(0.2) ? 1 : 0 });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 2, H + 3.2, {
            c: (f, i) => (drevo ? ce : (f * 2 + i) % 7 === 0 ? dk(A, 0.9) : A),
            li: B,
            y0: 0,
            okna: 'okno',
            cap: (x, z, y, R) => {
              stan(x, z, y, R + 0.1, 6.4, 12, { typ: 'plech', c: sr, m: 0.8 }, PI / 12);
              for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU + PI / 12;
                g.at(x + Math.cos(a) * R * 0.72, y + 1.5, z + Math.sin(a) * R * 0.72, g => g.box(0.4, 0.7, 0.4, hx(bi)));
              }
              spice(x, y + 6.2, z, 1.5, '#b0964e', 'kohout');
            }
          });
      }
    };
    return P;
  },
  // ——— Ural: tovární palác, ocelové sloupy, světlík, komín ———
  ural: d => {
    const { b, v } = d,
      D = b.D,
      ci = ['#7a4636', '#6a3f34', '#84503c'][v],
      be = '#8a867c',
      rz = '#7a4a30',
      oc = '#5a4338';
    const P: Pod = {
      mat: 'cihla',
      m: 1.8,
      zed: (_, f, i) => ((f + i) % 5 === 0 ? dk(ci, 0.93) : ci),
      sokl: '#6f6b62',
      matS: 'kvadry',
      ram: '#4a4038',
      tab: 'devet',
      okno: [0.62, 2.4],
      roz: w => (w >= 8 ? [3, 1.75] : w >= 5 ? [2, 1.6] : [1, 1.7]),
      obl: v === 1 ? undefined : -0.16,
      lemO: v === 1 ? undefined : be,
      samb: v === 1 ? SAMB.ocel(oc, ci) : undefined,
      par: be,
      balk: BALK.zelezo,
      kam: 'okno',
      bc: () => rz,
      bc2: oc,
      kde: (s, f, k) => (f + k + s) % 3 === 0,
      co: ['bedny', 'sud', 'drevo', 'pradlo'],
      sch: 'pas',
      schC: be,
      vchod: 'ocel',
      vo: { c: oc, c2: '#a8542a', dv: '#3f4a4a' },
      patro: (s, f, tw) => {
        if (f === 1) kb(0, -0.26, tw, 0.2, 0, 0.22, be, { s: vs > 0 });
        // ocelové pilíře s nýty
        for (const x of [...osy(d, s), ...kraje2(d, s, tw)])
          if (f) {
            kb(x - 0.3, 0, x + 0.3, FH, 0, 0.12, oc, { v: true });
            kb(x - 0.09, 0, x + 0.09, FH, 0.12, 0.32, dk(oc, 1.25), { v: true });
            for (let y = 0.25; y < FH; y += 0.5) for (const k of [-0.2, 0.2]) pl(x + k - 0.045, y, x + k + 0.045, y + 0.09, 0.13, '#a07a5c');
          }
        if (f > 1) kb(0, -0.13, tw, 0.13, 0, 0.13, dk(oc, 1.1), { s: vs > 0 });
        if (f === b.floors - 1) {
          rimsa(0, tw, FH - 0.36, 0.34, 0.4, be, { zub: ci, krok: 0.5 });
          stekance(0, tw, FH - 0.4, 6, '#3f2a20', 2.2);
        }
      },
      navic: () => pozarni(osa(d, d.W.length - 1) + (d.W.length > 1 ? 5.2 : -5.2), 1, d.top[d.W.length - 1], rz),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.5], f => f % 2 === 0, 0.85);
        for (const x of [0.3, W * 0.33, W * 0.67, W - 0.3]) kb(x - 0.3, FH, x + 0.3, H, 0, 0.14, x > 1 && x < W - 1 ? oc : be, { v: true });
        // žebřík a potrubí
        for (const x of [W * 0.16, W * 0.84]) {
          trub(
            [
              [x, 0.3, 0.42],
              [x, H - 0.5, 0.42],
              [x, H + 1, 0.42],
              [x, H + 1.3, -1.4]
            ],
            0.27,
            x < W / 2 ? rz : '#8f8a7c',
            6
          );
          for (let y = 1.6; y < H; y += 2.6)
            trub(
              [
                [x, y, 0.42],
                [x, y + 0.2, 0.42]
              ],
              0.36,
              '#3f2a20',
              6
            );
        }
        trub(
          [
            [W * 0.16, FH + 1.2, 0.42],
            [W * 0.84, FH + 1.2, 0.42]
          ],
          0.2,
          rz,
          6
        );
        rimsa(0, W, FH - 0.26, 0.4, 0.22, be);
        if (fl === b.floors) rimsa(0, W, H - 0.36, 0.34, 0.4, be, { zub: ci, krok: 0.5 });
        stekance(0.5, W - 0.5, H - 0.4, 9, '#3f2a20', 3);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, v === 2 ? 'eternit' : 'plech', v === 2 ? '#66605a' : '#6d5444', 1.2),
          h = 3.4,
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.5, ps: 0.1, prk: oc, otev: ot });
        // prosklený světlík podél hřebene
        const a = x0 + 2.4,
          e = x1 - 2.4,
          y = H + h * 0.68,
          m = D / 2,
          q = 1.7;
        kr(a, y, e, y + 1.7, m - q, m + q, dk(oc, 0.9), oc);
        na(0, y, m + q + 0.01, () => {
          pl(a + 0.1, 0.7, e - 0.1, 1.6, 0, '#5d747c', 0.7, 1.4, 0.12, -0.9);
          for (let x = a; x < e; x += 1.1) pl(x, 0.6, x + 0.1, 1.7, 0.01, '#3a302a');
        });
        krytina([a - 0.3, y + 1.6, m + q + 0.35], [e + 0.3, y + 1.6, m + q + 0.35], [e + 0.3, y + 2.5, m], [a - 0.3, y + 2.5, m], {
          typ: 'plech',
          c: '#6d5444',
          m: 1.4
        });
        krytina([e + 0.3, y + 1.6, m - q - 0.35], [a - 0.3, y + 1.6, m - q - 0.35], [a - 0.3, y + 2.5, m], [e + 0.3, y + 2.5, m], {
          typ: 'plech',
          c: '#6d5444',
          m: 1.6
        });
        naStit(vs > 0 ? e + 0.01 : a - 0.01, m - q, m + q, () =>
          mn(
            [
              [0, y],
              [2 * q, y],
              [2 * q, y + 1.65],
              [q, y + 2.5],
              [0, y + 1.65]
            ],
            0,
            dk(oc, 1.15)
          )
        );
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('cihla', 0, D, H, h, ci, 1.4);
            kb(0, H - 0.1, D, H + 0.18, 0, 0.14, be, { s: vs > 0 });
            kruh(D / 2, H + 1.2, 0.95, 0.03, be, 14);
            kruh(D / 2, H + 1.2, 0.72, 0.04, '#1c2226', 12, 0.72, '#0e1214', -0.8);
            for (let k = 0; k < 3; k++)
              cara(
                D / 2 + Math.cos((k * PI) / 3) * 0.72,
                H + 1.2 + Math.sin((k * PI) / 3) * 0.72,
                D / 2 - Math.cos((k * PI) / 3) * 0.72,
                H + 1.2 - Math.sin((k * PI) / 3) * 0.72,
                0.08,
                0.05,
                oc
              );
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          // stupňovitý průmyslový štít s nosníkem jeřábu
          na(0, 0, D + 0.12, () => {
            silueta(
              x,
              H - 0.05,
              [
                [3, 0],
                [3, 1.1],
                [2.1, 1.1],
                [2.1, 2.2],
                [1.1, 2.2],
                [1.1, 3.2],
                [0, 3.2]
              ],
              ci,
              be,
              0.5,
              0.2
            );
            pl(x - 0.75, H + 0.5, x + 0.75, H + 2.3, 0.06, '#1c2226', 0.7, 1.4, 0.1, -0.7);
            for (const k of [-0.8, -0.05, 0.7]) pl(x + k, H + 0.45, x + k + 0.1, H + 2.35, 0.07, oc);
            for (const k of [0.45, 1.05, 1.65, 2.28]) pl(x - 0.8, H + k, x + 0.8, H + k + 0.08, 0.075, oc);
          });
          pricna(x, H, D + 0.1, 2.8, 2.7, T, K, false);
          nos(g, [x, H + 2.75, D - 0.4], [x, H + 2.75, D + 2], 0.24, 0.32, '#a8542a');
          trub(
            [
              [x, H + 2.6, D + 1.7],
              [x, H + 0.8, D + 1.7]
            ],
            0.035,
            '#2a2522',
            3
          );
          kr(x - 0.22, H + 0.4, x + 0.22, H + 0.85, D + 1.5, D + 1.9, '#4a4038');
          for (const k of [0.12, 0.3, 0.7, 0.88]) hlavice(d.U[s] + d.W[s] * k, H + 0.9, D * 0.72, 1.6, '#6d5a4a');
        }
        // tovární komín a nádrž u viditelného konce
        const X = vs > 0 ? x1 - 3.4 : x0 + 3.4,
          V = 10.5;
        g.push().t(X, H + 0.6, D * 0.24);
        g.lathe(
          [
            [1.1, 0],
            [0.8, V - 0.6],
            [0.98, V - 0.45],
            [0.98, V]
          ],
          ci,
          { seg: 12, ao: 0.1 }
        );
        for (let k = 1; k < 5; k++) g.at(0, (V * k) / 5, 0, g => g.cyl(1.09 - k * 0.055, 1.11 - k * 0.055, 0.22, '#3c2a22', { seg: 12, open: true }));
        for (const [q, w] of [
          [0.84, 0.07],
          [0.72, 0.05]
        ])
          g.at(0, V * q, 0, g => g.cyl(1.12 - q * 0.3, 1.14 - q * 0.3, V * w, '#bcb6a6', { seg: 12, open: true, ao: 0 }));
        g.pop();
        sanyrak(X, H + 0.62 + V, D * 0.24, 0.86);
        dym(X, H + 0.6 + V, D * 0.24, 2.2);
      }
    };
    return P;
  },
  // ——— Západní Sibiř: oblé skleněné nároží, modrá žebra, oranžové pásy ———
  zsibir: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#c2c4bc', '#b4c2c8', '#cbc2aa'][v],
      mo = '#3576b2',
      or = '#dc7428',
      bi = '#d0d2cc';
    const P: Pod = {
      zed: (_, f, i) => (i === 1 ? dk(c, 0.95) : f === b.floors - 1 ? dk(c, 1.05) : c),
      sokl: '#4f6470',
      ram: bi,
      tab: 'tri',
      okno: [0.74, 2.3],
      roz: w => (w >= 8 ? [3, 1.9] : w >= 5 ? [2, 1.75] : [1, 2]),
      par: bi,
      balk: BALK.pruh,
      kam: 'okno',
      bc: () => bi,
      bc2: or,
      kde: (s, f, k) => (f + s + k) % 2 === 0,
      co: ['lyze', 'pradlo', 'antena', 'bedny'],
      sch: 'luxfer',
      schC: mo,
      vchod: 'markyza',
      vo: { c: bi, c2: or, dv: '#33566e' },
      patro: (s, f, tw, R) => {
        if (f === 1) kb(0, -0.2, tw, 0.14, 0, 0.5, mo, { s: true });
        if (f)
          for (const q of R)
            if (q.type !== 'schody') {
              const [n] = P.roz!(q.b - q.a);
              for (let i = 0; i <= n; i++) {
                const x = Math.min(tw - 0.12, Math.max(0.12, q.a + ((q.b - q.a) * i) / n));
                kb(x - 0.11, 0, x + 0.11, FH, 0, 0.36, mo, { v: true, s: false });
              }
              pl(q.a, 0.02, q.b, 0.6, 0.012, v === 1 ? or : f % 2 ? or : mo, 0.95, 1.02);
            }
        if (f === b.floors - 1) kb(0, FH - 0.34, tw, FH, 0, 0.46, bi, { s: true });
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.14, 0.86], undefined, 0.8);
        pl(0, FH, W, FH + 0.5, 0.012, mo);
        stitMozaika(W, H - 0.3, 'zsibir', b.seed >>> 5, b.ruin, { ram: or, w: 5.6, pomer: 1.2, px: 0.31 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: mo, h: 0.8, t: bi, kon: [!ot[0], !ot[1]] });
        nahore(d, H, s0, s1, { vetrak: '#8f8a7c', hlavic: 3, anten: 2, navic: [(x, y, z) => velkyTalir(x, y, z, 1.3), kramy] });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          // prosklený pavilon na střeše
          vezik(x - 5, x + 5, D * 0.24, D - 2.4, H, H + 2.9, c, (w, h) => {
            pl(0.25, 0.6, w - 0.25, 2.3, 0.01, '#4a6b74', 0.7, 1.4, 0.1, -0.9);
            for (let q = 0.25; q < w; q += 1.05) pl(q - 0.06, 0.5, q + 0.06, 2.4, 0.02, bi);
            pl(0, h - 0.5, w, h - 0.1, 0.012, or);
          });
          kr(x - 5.4, H + 2.9, x + 5.4, H + 3.12, D * 0.24 - 0.4, D - 1.9, bi, '#8a8d8c');
          vezik(x - 1.6, x + 1.6, D - 3.6, D + 0.55, H, H + 4.6, mo, (w, h, S) => {
            if (S) return pl(0.3, h - 1.3, w - 0.3, h - 0.7, 0.01, or);
            pl(0.25, 0, w - 0.25, h - 0.6, 0.01, '#4a6b74', 0.8, 1.35, 0.1, -0.8);
            for (let i = 0; i <= 5; i++) pl(lp(0.25, w - 0.25, i / 5) - 0.05, 0, lp(0.25, w - 0.25, i / 5) + 0.05, h - 0.6, 0.02, '#a9b3ae');
            for (let y = 0.56; y < h - 0.6; y += 0.6) pl(0.25, y - 0.05, w - 0.25, y + 0.05, 0.022, '#a9b3ae');
          });
          kr(x - 1.9, H + 4.6, x + 1.9, H + 4.85, D - 3.9, D + 0.85, or, '#8a8d8c');
          cervene(x, H + 4.85, D - 1.6, 2.4);
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 2.3, H + 3.4, {
            c: () => mo,
            li: bi,
            n: 16,
            y0: 0,
            okna: 'pas',
            cap: (x, z, y, R) => {
              for (const [q, h, c2] of [
                [R + 0.3, 0.3, or],
                [R - 0.5, 0.9, bi],
                [R - 0.2, 0.22, mo]
              ] as const) {
                g.at(x, y, z, g => g.cyl(q, q, h, hx(c2), { seg: 16, top: '#8a8d8c' }));
                y += h;
              }
              prihrada(x, z, y, 6, 0.55, '#b8b8b0', or, true, false);
            }
          });
      }
    };
    return P;
  },
  // ——— Východní Sibiř: roubený palác s mnoha štíty ———
  vsibir: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#a07c58', '#94805f', '#ab8560'][(b.seed >>> 6) % 3],
      ba = SIBIR[v],
      sv = '#cdc5ae',
      sc = STARA[(b.seed >>> 8) % 3],
      samb = SAMB.vyrez(sv, ba, v, 0.18);
    const P: Pod = {
      mat: 'srub',
      m: 1.75,
      zed: (_, f, i) => (i === 1 ? dk(c, 0.92) : f === 1 ? dk(c, 0.95) : c),
      sokl: '#8a8474',
      matS: 'kamen',
      ram: sv,
      tab: 'sest',
      okno: [0.8, 2.2],
      roz: w => (w >= 8 ? [3, 1.3] : w >= 5 ? [2, 1.2] : [1, 1.3]),
      samb,
      okn: [ba, dk(ba, 0.7)],
      par: sv,
      balk: ((x0, x1) => pavlac(x0, x1, 1.1, { c: '#7d5e40', c2: ba, pole: 1.4, vzor: v, h: 2.35, co: ['drevo', 'pradlo', 'lyze'] })) as Balkon,
      kam: 'cely',
      kde: (s, f, k) => f === 2 && (k + s) % 2 === 0,
      sch: 'okno',
      vchod: 'krylecko',
      vo: { c: '#7a5c3e', c2: ba, dv: '#4a3626' },
      patro: (s, f, tw) => {
        if (f === 1 || f === 3) {
          kb(0, -0.16, tw, 0.14, 0, 0.24, '#7d6248', { s: vs > 0 });
          krajka(0, tw, -0.14, -0.3, 0.46, 0.25, sv);
        }
        // vyřezávané svislé lišty na nároží sekcí
        if (f)
          for (const x of kraje2(d, s, tw, 0.2)) {
            kb(x - 0.26, 0, x + 0.26, FH, 0, 0.24, dk(c, 0.8), { v: true });
            for (let y = 0.35; y < FH; y += 0.7) kos(x, y, 0.34, 0.56, 0.25, Math.round(y / 0.7) % 2 ? sv : ba);
          }
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.2, 0.5, 0.8]);
        for (const x of [0.13, W - 0.13]) for (let y = 0.1; y < H; y += 0.28 * 1.75) kruh(x, y + 0.24, 0.24, 0.15, '#a5845c', 6, 0.24, '#7a5a3a');
        for (const f of [1, 3])
          if (f < fl) {
            kb(0, f * FH - 0.16, W, f * FH + 0.14, 0, 0.24, '#7d6248', { s: vs > 0 });
            krajka(0, W, f * FH - 0.14, -0.3, 0.46, 0.25, sv);
          }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 5.4,
          K = { ...kryt(b, 'prkna', sc, 1.9) },
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.6, ps: 0.8, prk: '#8a6a48', kraj: sv, otev: ot }),
          slunce = (x: number, y: number, R: number) => {
            for (let i = 0; i < 9; i++) {
              const a = PI * (0.05 + (0.9 * i) / 8);
              cara(x + Math.cos(a) * R * 0.38, y + Math.sin(a) * R * 0.38, x + Math.cos(a) * R, y + Math.sin(a) * R, 0.17, 0.06, i % 2 ? sv : ba);
            }
            kruh(x, y, R * 0.36, 0.07, sv, 10);
          };
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('desky', 0, D, H, h, '#80694c', 1.5);
            kb(-0.3, H - 0.14, D + 0.3, H + 0.18, 0, 0.34, '#8a6a48', { s: vs > 0 });
            krajka(0, D, H - 0.12, -0.32, 0.46, 0.35, sv);
            const m = D / 2;
            okno(m - 0.6, H + 0.8, m + 0.6, H + 2.1, 'dark', sv, TAB.sest, { klid: true, par: sv, d: -0.05 });
            samb(m - 0.6, H + 0.8, m + 0.6, H + 2.1);
            slunce(m, H + 2.85, 1.25);
          });
        for (let s = s0; s <= s1; s++) {
          const U = d.U[s],
            x = osa(d, s);
          // tři štíty do ulice, prostřední velký
          for (const [q, w, hh] of [
            [x, 3.1, 4.4],
            [U + 3.6, 2, 2.8],
            [U + d.W[s] - 3.6, 2, 2.8]
          ] as const)
            pricny(q, H, D + 0.3, w, hh, T, { typ: 'prkna', c: sc, m: 1.7 }, '#8a6a48', sv, () => {
              trojstit('desky', -w, w, 0, hh, '#80694c', 1.3);
              okno(-0.55, 0.5, 0.55, 1.65, 'dark', sv, TAB.sest, { klid: true, par: sv, d: -0.05 });
              SAMB.vyrez(sv, ba, 2, 0.14)(-0.55, 0.5, 0.55, 1.65);
              if (w > 3) slunce(0, 2.3, 1.1);
            });
          for (const k of [0.32, 0.68])
            komin(U + d.W[s] * k, H + h * 0.4, D * 0.36, h * 0.82, '#8a5240', { w: 1, d: 0.85, hlava: '#5a4038', kour: r.ch(0.45) ? 1.2 : 0 });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 2.1, H + 2.8, {
            c: f => dk(c, f % 2 ? 1 : 0.93),
            li: '#8a6a48',
            ram: sv,
            n: 8,
            rady: dk(c, 0.62),
            cap: (x, z, y, R) => {
              stan(x, z, y, R + 0.35, 7, 8, { typ: 'prkna', c: sc, m: 1.4 }, PI / 8);
              spice(x, y + 6.8, z, 1.7, '#b89a5a', 'kohout');
            }
          });
        for (const x of [x0 - 0.6, x1 + 0.6]) konik(x, H + h + 0.12, D / 2, '#8a6a48');
      }
    };
    return P;
  },
  // ——— Jakutsko: pastel na kůlech, trojitá okna, kužele uras, ornamentální pásy ———
  jakut: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#c98a86', '#d0a552', '#6f9cb8'][v],
      c2 = ['#6f9cb8', '#c98a86', '#d0a552'][v],
      bi = '#d6d6cc',
      hn = '#7a4a34',
      mo = '#35688c';
    const pasek = (L: number, y: number, z = 0.03) => {
      const n = Math.round(L / 0.8);
      pl(0, y - 0.4, L, y + 0.4, z - 0.012, bi);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * L) / n;
        t3(g, [x - 0.36, y - 0.32, z], [x + 0.36, y - 0.32, z], [x, y + 0.32, z], i % 2 ? hn : mo);
        t3(g, [x - 0.15, y - 0.24, z + 0.006], [x + 0.15, y - 0.24, z + 0.006], [x, y + 0.04, z + 0.006], bi);
      }
    };
    const urasa = (x: number, y: number, z: number, R: number, V: number) => {
      const n = 14,
        pas: [number, number, Cl][] = [
          [0, 0.16, bi],
          [0.16, 0.28, hn],
          [0.28, 0.5, '#cbb68c'],
          [0.5, 0.62, mo],
          [0.62, 0.78, bi],
          [0.78, 0.95, hn]
        ];
      for (const [a, e, k] of pas)
        patch(
          g,
          n,
          1,
          (u, w) => {
            const t = lp(a, e, w),
              q = R * (1 - t) ** 0.88 + 0.1;
            return [x + Math.cos(-u * TAU) * q, y + t * V, z + Math.sin(-u * TAU) * q];
          },
          (_, u) => dk(k, Math.round(u * n) % 2 ? 0.88 : 1.06),
          { wrap: true, j: 0.05 }
        );
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        trub(
          [
            [x + Math.cos(a) * 0.3, y + V * 0.9, z + Math.sin(a) * 0.3],
            [x - Math.cos(a) * 0.45, y + V * 1.14, z - Math.sin(a) * 0.45]
          ],
          0.055,
          '#5d4a34',
          4
        );
      }
      sanyrak(x, y + V * 0.95, z, 0.3);
    };
    const P: Pod = {
      zed: (_, f, i) => (i === 1 ? dk(c, 1.06) : f === b.floors - 1 ? dk(c, 0.94) : c),
      sokl: dk(c, 0.72),
      ram: bi,
      tab: 'tri',
      okno: [0.86, 2.24],
      roz: w => (w >= 8 ? [3, 1.35] : w >= 5 ? [2, 1.3] : [1, 1.4]),
      samb: SAMB.pruh(bi, 0.22),
      par: bi,
      balk: BALK.panel,
      kam: 'okno',
      bc: (s, f) => ((s + f) % 2 ? c2 : bi),
      kde: (s, f, k) => (f + s + k) % 2 === 0,
      co: ['ryby', 'ryby', 'bedny', 'lyze'],
      sch: 'okno',
      vchod: 'tambur',
      vo: { c: '#7d5a3a', c2: '#cbb68c', dv: '#5a3426' },
      patro: (s, f, tw) => {
        if (f === 1) pasek(tw, -0.02);
        rad(d, f, osy(d, s), 0.62, '#8a6a48', 'pul', { hl: bi });
        // zářezy na vázacích sloupech
        if (f)
          for (const x of osy(d, s))
            for (let y = 0.5; y < FH; y += 0.9) kb(x - 0.4, y, x + 0.4, y + 0.24, 0, 0.44, Math.round(y / 0.9) % 2 ? hn : bi, { s: false });
        rad(d, f, kraje2(d, s, tw), 0.6, bi, 'pil');
        if (f === b.floors - 1) {
          rimsa(0, tw, FH - 0.36, 0.32, 0.42, bi);
          krajka(0, tw, FH - 0.36, -0.3, 0.6, 0.05, hn);
        }
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.13, 0.87]);
        pasek(W, FH - 0.02);
        stitMozaika(W, H - 0.3, 'jakut', b.seed >>> 5, b.ruin, { ram: bi, w: 5.6, pomer: 1.2, px: 0.31 });
        if (fl === b.floors) (rimsa(0, W, H - 0.36, 0.32, 0.42, bi), krajka(0, W, H - 0.36, -0.3, 0.6, 0.05, hn));
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'plech', dk(c2, 0.9), 1.2);
        valba(x0, x1, 0, D, H + 0.05, 2.5, { ...K, pr: 0.6, prk: bi, otev: ot });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          kr(x - 2.9, H, x + 2.9, H + 1.3, D - 5.4, D + 0.3, c, bi);
          na(x - 2.9, H + 0.66, D + 0.31, () => pasek(5.8, 0));
          naStit(vs > 0 ? x + 2.91 : x - 2.91, D - 5.4, D + 0.3, () => na(0, H + 0.66, 0, () => pasek(5.7, 0)));
          urasa(x, H + 1.3, D - 2.6, 2.5, 5);
          for (const k of [0.2, 0.8]) komin(d.U[s] + d.W[s] * k, H + 1.2, D * 0.34, 2.3, '#8a5a44', { w: 0.9, hlava: bi, kour: r.ch(0.35) ? 1 : 0 });
          antena(d.U[s] + d.W[s] * 0.32, H + 1.8, D * 0.5, 3);
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 1.8, H + 1.6, { c: f => (f % 2 ? c2 : dk(c2, 0.94)), li: bi, cap: (x, z, y, R) => urasa(x, y, z, R + 0.2, 4.4) });
      }
    };
    return P;
  }
};

/** Portálový štít (ajvan): dva pilíře a překlad kolem osy schodiště, nahoře lomený oblouk vytažený nad římsu. */
function ajvan(
  x: number,
  y0: number,
  H: number,
  vys: number,
  w: number,
  o: {
    c: Cl;
    li: Cl;
    vypln: Cl;
    q?: number;
    pas: (x0: number, x1: number, y0: number, y1: number) => void;
    pole: (A: V2[], yb: number, sir: number) => void;
  }
) {
  const p = 0.6,
    z = 0.34,
    y1 = H + vys,
    s = w - 2 * p,
    A = oblouk(s, 3.1, o.q ?? 0.22, 8),
    yb = y1 - 1.05 - 3.1;
  // zeď nad střechou
  kb(x - w / 2, H - 0.1, x + w / 2, y1, -0.7, 0.02, o.c, { b: true });
  mn(
    A.map(([a, q]): V2 => [x + a, yb + q])
      .concat([
        [x + s / 2, yb],
        [x - s / 2, yb]
      ] as V2[])
      .reverse(),
    0.05,
    o.vypln
  );
  o.pole(A, yb, s);
  cipy(x, yb, y1 - 0.9, A, z, o.c);
  lemO(x, yb, A, 0.16, z + 0.02, o.li, 0.3);
  for (const k of [-1, 1]) {
    const a = k < 0 ? x - w / 2 : x + w / 2 - p;
    kb(a, y0, a + p, y1 - 0.9, 0, z, o.c, { v: true, b: true, s: false });
    na(0, 0, z + 0.012, () => o.pas(a + 0.1, a + p - 0.1, y0 + 0.2, y1 - 1));
  }
  kb(x - w / 2, y1 - 0.9, x + w / 2, y1, -0.7, z, o.c, { b: true, s: true });
  na(0, 0, z + 0.012, () => o.pas(x - w / 2 + 0.12, x + w / 2 - 0.12, y1 - 0.78, y1 - 0.14));
  kb(x - w / 2 - 0.1, y1, x + w / 2 + 0.1, y1 + 0.16, -0.75, z + 0.12, o.li, { b: true });
}
Object.assign(STA, {
  // ——— Dálný východ: bílá, modré sloupy, maják na nároží ———
  dalny: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#ccd0ca',
      mo = '#1f5f8c',
      sm = ['#4f8fae', '#5a9c9c', '#6f8fae'][v],
      rz = '#7a4426';
    const P: Pod = {
      zed: (_, f, i) => (f === b.floors - 1 ? sm : i === 1 ? dk(bi, 0.95) : bi),
      sokl: '#2a4c62',
      matS: 'kvadry',
      m: 1.7,
      ram: '#d8dcd8',
      tab: 'kriz',
      okno: [0.76, 2.32],
      roz: ROS,
      obl: v === 1 ? 0 : undefined,
      lemO: mo,
      samb: v === 1 ? undefined : SAMB.pruh(v ? sm : mo, 0.15),
      par: '#a9afae',
      balk: BALK.mriz,
      kam: 'okno',
      bc: () => mo,
      bc2: bi,
      kde: (s, f, k) => (f + s + k) % 2 === 0,
      co: ['vitr', 'vitr', 'ryby', 'bedny', 'sud'],
      sch: 'kruh',
      vchod: 'vlna',
      vo: { c: '#b9c0be', c2: mo, dv: '#2f5a70' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.2, 0.28, 0.3, bi);
        rad(d, f, osy(d, s), 0.66, sm, 'pul', { hl: bi, po: b.floors - 2 });
        rad(d, f, kraje2(d, s, tw), 0.6, sm, 'pil', { hl: bi, po: b.floors - 2 });
        if (f === b.floors - 1) {
          // vlnový vlys a silná modrá římsa
          pl(0, -0.36, tw, 0.36, 0.02, bi);
          vlnovka(0, tw, -0.06, 0.15, 1.7, 0.2, 0.03, mo, d.U[s], 7);
          vlnovka(0, tw, 0.2, 0.1, 1.7, 0.1, 0.034, sm, d.U[s] + 0.5, 7);
          rimsa(0, tw, FH - 0.36, 0.34, 0.5, bi);
        }
        stekance(0.4, tw - 0.4, f ? 0.8 : 2.7, 4, rz, 0.9);
      },
      navic: () =>
        d.doors.forEach(q => {
          for (const s of [-1, 1]) kajuta(q.u + s * 1.72, 1.4, 0.4, sm);
        }),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.13, 0.87]);
        stitMozaika(W, H - 0.4, 'dalny', b.seed >>> 5, b.ruin, { ram: mo, w: 5.6, pomer: 1.2, px: 0.31 });
        rimsa(0, W, FH - 0.2, 0.28, 0.3, bi);
        if (fl === b.floors) rimsa(0, W, H - 0.36, 0.34, 0.5, bi);
        stekance(0.3, W - 0.3, H - 0.4, 9, rz, 2.4);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const st = v === 2 ? '#7a4a34' : mo,
          T = valba(x0, x1, 0, D, H + 0.05, 3.3, { ...kryt(b, 'plech', st, 1.15), pr: 0.7, prk: bi, otev: ot });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s),
            U = d.U[s];
          na(0, 0, D + 0.3, () => {
            // štít jako příboj
            silueta(
              x,
              H,
              [
                [3.4, 0],
                [3.4, 0.5],
                [2.6, 0.9],
                [2.2, 1.7],
                [1.5, 2.1],
                [1.1, 2.9],
                [0, 3.3]
              ],
              bi,
              mo,
              0.45,
              0.24
            );
            kajuta(x, H + 1.45, 0.75, mo, 0.06);
          });
          pricna(x, H, D + 0.2, 2, 2.1, T, { typ: 'plech', c: st }, false);
          for (const k of [0.17, 0.83])
            vikyr(U + d.W[s] * k, H + 0.55, D - 0.5, T, 1.5, 1.2, 0.6, { zed: bi, ram: bi, kr: { typ: 'plech', c: st }, lem: sm, tvar: 'oblouk' });
          for (const k of [0.33, 0.67]) komin(U + d.W[s] * k, H + 1.6, D * 0.36, 2.6, '#8a5a44', { w: 0.9, hlava: bi });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 2.1, H + 4.6, {
            c: f => (f % 2 ? bi : '#b0392c'),
            li: bi,
            y0: 0,
            okna: 'okno',
            cap: (x, z, y, R) => {
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * TAU,
                  e = ((i + 1) / 14) * TAU;
                t3(g, [x, y, z], [x + Math.cos(e) * R, y, z + Math.sin(e) * R], [x + Math.cos(a) * R, y, z + Math.sin(a) * R], '#8a8d8c');
                kr(x + Math.cos(a) * R - 0.04, y, x + Math.cos(a) * R + 0.04, y + 0.85, z + Math.sin(a) * R - 0.04, z + Math.sin(a) * R + 0.04, bi);
              }
              trub(
                Array.from({ length: 15 }, (_, i): V3 => [x + Math.cos((i / 14) * TAU) * R, y + 0.88, z + Math.sin((i / 14) * TAU) * R]),
                0.05,
                bi,
                3
              );
              patch(
                g,
                10,
                1,
                (u, w) => [x + Math.cos(-u * TAU) * 1.2, y + w * 1.9, z + Math.sin(-u * TAU) * 1.2],
                (_, u) => C(zive ? (Math.round(u * 10) % 2 ? '#f0d494' : '#d8a450') : Math.round(u * 10) % 2 ? '#8a9a9c' : '#5a7078'),
                { wrap: true, e: zive ? 0.9 : -0.9 }
              );
              kopule(x, z, y + 1.9, 1.5, 1.3, mo, '#2a6f9c', { n: 14, rad: 4, q: 1, zeb: 0.03, spice: bi });
            }
          });
        stozar(vs > 0 ? x0 + 2.4 : x1 - 2.4, H + 1.4, D - 2, 5);
      }
    };
    return P;
  },
  // ——— Jih: lázeňský palác, balustráda s vázami, belvedery, venkovní schody ———
  jih: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#d09282', '#dcc08a', '#d2cbbb'][v],
      li = v === 2 ? '#c9a27a' : '#dfd7c6',
      ok = ['#4c7a68', '#3f6f8a', '#4a7a52'][(b.seed >>> 6) % 3],
      ta = ['#b05a36', '#a04e30', '#b96a40'][(b.seed >>> 8) % 3];
    const P: Pod = {
      zed: (_, f, i) => (i === 1 ? dk(c, 0.94) : f === b.floors - 1 ? mx(c, li, 0.3) : c),
      sokl: dk(mx(c, '#8a6f58', 0.35), 0.95),
      matS: 'kvadry',
      m: 1.8,
      ram: '#ded8c8',
      tab: 'kriz',
      okno: [0.62, 2.36],
      roz: ROS,
      obl: v === 1 ? undefined : 0,
      lemO: li,
      samb: v === 1 ? SAMB.pruh(li, 0.14) : undefined,
      okn: v === 1 ? [ok, dk(ok, 0.72)] : undefined,
      par: li,
      balk: v === 1 ? BALK.reva : BALK.kuzelky,
      kam: 'okno',
      bc: () => (v === 1 ? '#2f3b34' : li),
      bc2: li,
      kde: (s, f, k) => (v === 1 ? (f + k) % 2 === 0 : f < b.floors - 1),
      co: ['kytky', 'pradlo', 'papriky'],
      sch: 'oblouk',
      vchod: 'loubi',
      vo: { c: li, c2: c, dv: ok },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.2, 0.28, 0.3, li);
        rad(d, f, osy(d, s), 0.72, li, 'pul', { po: b.floors - 2 });
        rad(d, f, kraje2(d, s, tw), 0.6, li, 'pil', { po: b.floors - 2 });
        if (f === b.floors - 1) {
          rimsa(0, tw, -0.1, 0.22, 0.3, li);
          rimsa(0, tw, FH - 0.42, 0.36, 0.55, li, { zub: li, krok: 0.6 });
        }
        if (r.ch(0.35)) oprys(r.f(1.5, tw - 1.5), r.f(0.3, 0.5), r.f(1, 2), r.f(0.4, 0.7), '#a88468');
      },
      navic: () => d.doors.forEach((q, i) => (i + (b.seed >>> 5)) % 2 || listi(q.u - 3.4, q.u - 2, 0.1, Math.min(b.floors - 1, 3) * FH, 0.4, 0.8)),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.5], f => f > 3);
        venkovni(W, fl, '#b5a68e', '#2f3b34');
        rimsa(0, W, H - 0.42, 0.36, 0.55, li, { zub: li, krok: 0.6 });
        for (const x of [0, W - 0.5]) kb(x, FH, x + 0.5, H - 0.4, 0, 0.12, li, { v: true });
        listi(0.6, W * 0.22, 0, H * 0.7, 0.14, 0.75);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'taska', ta, 1.1);
        valba(x0, x1, 0, D - 0.4, H + 0.05, 2.7, { ...K, pr: 0, prk: li, otev: ot, holy: true });
        na(0, 0, D + 0.32, () => balustra(x0, x1, H, li, vaza(li)));
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          altan(x, D - 2.4, H, 2.4, 3.5, c, li, { typ: 'taska', c: ta });
          for (const k of [0.2, 0.8]) komin(d.U[s] + d.W[s] * k, H + 1.5, D * 0.36, 2, li, { w: 0.85, hlava: ta });
        }
        if (vs > 0 ? !ot[1] : !ot[0]) {
          const x = vs > 0 ? x1 - 2.6 : x0 + 2.6;
          vezik(x - 2.2, x + 2.2, D - 4.6, D - 0.2, H, H + 3, c, (w, h) => {
            for (const u of [0, w - 0.4]) kb(u, 0, u + 0.4, h, 0, 0.1, li, { v: true });
            kruh(w / 2, 1.6, 0.8, 0.02, li, 14);
            kruh(w / 2, 1.6, 0.58, 0.03, '#1c2830', 12, 0.58, '#101518', -0.9);
          });
          altan(x, D - 2.4, H + 3, 2.1, 3.2, c, li, { typ: 'taska', c: ta });
          spice(x, H + 7.9, D - 2.4, 1, '#b0964e', 'kohout');
        }
      }
    };
    return P;
  },
  // ——— Ukrajina: barokní štíty, zelené báně, majolika a výšivka ———
  ukraj: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#d6d0be',
      c = ['#d0c8b2', '#8fa3b0', '#d3b478'][v],
      ze = ['#4f7a5c', '#3f6f86', '#7a4a34'][(b.seed >>> 6) % 3],
      ta = ['#a34d30', '#8f4030'][(b.seed >>> 8) % 2],
      zl = '#b89a4a',
      R: Record<string, Cl> = { r: '#a8262a', k: v === 1 ? '#1f3a6a' : '#201c1c', z: '#c9982e' };
    const P: Pod = {
      zed: (_, f, i) => (i === 1 ? dk(c, 1.05) : f === b.floors - 1 ? dk(c, 0.95) : c),
      sokl: '#8f8674',
      matS: 'kvadry',
      m: 1.7,
      ram: bi,
      tab: 'kriz',
      okno: [0.76, 2.34],
      roz: ROS,
      poPatrech: true,
      samb: ((f: number) => SAMB.stuk(bi, f === 1 ? 'obl' : f === b.floors - 1 ? 'nic' : 'klenak')) as (f: number) => Samb,
      par: bi,
      balk: BALK.kuzelky,
      kam: 'okno',
      bc: () => bi,
      kde: (s, f, k) => (f + s + k) % 2 === 0 && f < b.floors - 1,
      co: ['kytky', 'pradlo', 'papriky'],
      sch: 'oblouk',
      lemO: bi,
      vchod: 'rusnik',
      vo: { c: '#8a6a48', c2: '#b88a4a', dv: '#7a3a26' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.2, 0.28, 0.3, bi);
        rad(d, f, osy(d, s), 0.7, bi, 'pul');
        rad(d, f, kraje2(d, s, tw), 0.6, bi, 'pil');
        if (f === b.floors - 1) {
          // vyšívaný vlys pod korunní římsou
          pl(0, -0.5, tw, 0.5, 0.02, bi);
          vysivka(0, -0.44, tw, 0.88, VZOR.pas, R, 0.03, { px: 0.11, chyby: b.ruin * 0.1 });
          rimsa(0, tw, FH - 0.42, 0.38, 0.55, bi, { zub: bi, krok: 0.6 });
        }
      },
      navic: () =>
        d.W.forEach((w, s) => {
          for (let x = 0.7; x < w; x += r.f(0.8, 3))
            if (Math.abs(d.U[s] + x - osa(d, s)) > 2.8) slunecnicka(d.U[s] + x, r.f(0.35, 0.9), r.f(1.4, 2.3));
        }),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.13, 0.87]);
        rimsa(0, W, FH - 0.2, 0.28, 0.3, bi);
        if (fl === b.floors) rimsa(0, W, H - 0.42, 0.38, 0.55, bi, { zub: bi, krok: 0.6 });
        pl(W * 0.26, FH + 0.5, W * 0.74, H - 0.9, 0.014, bi);
        for (const x of [W * 0.26 + 0.06, W * 0.74 - 0.76])
          vysivka(x, FH + 0.6, 0.7, H - FH - 1.6, VZOR.kriz, R, 0.022, { px: 0.116, chyby: b.ruin * 0.1 });
        stitMozaika(W, H - 0.3, 'ukraj', b.seed >>> 5, b.ruin, { w: 3.9, pomer: 1.5, px: 0.26 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'taska', ta, 1.1),
          T = valba(x0, x1, 0, D, H + 0.05, 4.4, { ...K, pr: 0.7, prk: bi, otev: ot, hb: 5.4 }),
          ban = (x: number, y: number, z: number, k: number) => {
            // hrušková báň na bubnu
            g.at(x, y, z, g =>
              g.lathe(
                [
                  [1, 0],
                  [1, 0.9],
                  [1.12, 1]
                ].map(([a, h]) => [a * k, h * k]) as [number, number][],
                hx(bi),
                { seg: 8, ao: 0.1 }
              )
            );
            g.at(x, y + k, z, g =>
              g.lathe(
                [
                  [1.16, 0],
                  [1.4, 0.35],
                  [1.36, 0.75],
                  [0.9, 1.3],
                  [0.42, 1.75],
                  [0.24, 2.3],
                  [0.34, 2.5],
                  [0.3, 2.75],
                  [0, 3.5]
                ].map(([a, h]) => [a * k, h * k]) as [number, number][],
                hx(ze),
                { seg: 12, ao: 0, e: -0.2 }
              )
            );
            spice(x, y + 4.4 * k, z, 1.1, zl, 'koule');
          };
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          na(0, 0, D + 0.3, () => {
            silueta(x, H, baroko(4, 5.6), c, bi, 0.5, 0.26);
            // vyšívaný znak ve štítu
            vysivka(x - 1.45, H + 0.7, 2.9, 2.1, VZOR.hvezda, R, 0.06, { px: 0.22, chyby: 0.02 });
            kruh(x, H + 3.8, 0.55, 0.06, bi, 12);
            kruh(x, H + 3.8, 0.38, 0.07, '#1c2830', 10, 0.38, '#101518', -0.9);
            for (const k of [-1, 1])
              g.at(x + k * 3.5, H + 0.7, -0.15, g =>
                g.lathe(
                  [
                    [0.22, 0],
                    [0.16, 0.2],
                    [0.34, 0.6],
                    [0.1, 1],
                    [0, 1.35]
                  ],
                  hx(bi),
                  { seg: 7 }
                )
              );
          });
          pricna(x, H, D + 0.2, 2.6, 3.6, T, K, false);
          ban(x, H + 3.4, D / 2, 1.25);
          for (const k of [0.17, 0.83])
            vikyr(d.U[s] + d.W[s] * k, H + 0.6, D - 0.6, T, 1.5, 1.2, 0.7, { zed: c, ram: bi, kr: { typ: 'taska', c: ta }, lem: bi, tvar: 'oblouk' });
          for (const k of [0.32, 0.68]) komin(d.U[s] + d.W[s] * k, H + 1.8, D * 0.34, 3, '#a86a4a', { w: 0.9, hlava: bi });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 1.8, H + 2, { c: f => (f % 2 ? c : dk(c, 1.05)), li: bi, okna: 'lomene', cap: (x, z, y, R) => ban(x, y, z, R * 0.78) });
      }
    };
    return P;
  },
  // ——— Pobaltí: cihlová gotika, slepé oblouky, stupňovité štíty, měděná špice ———
  pobalti: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#8f4634', '#b9824a', '#7d8a78'][v],
      li = ['#c9bfa8', '#d2cab6', '#d6d0be'][v],
      ka = '#a59c8a',
      cih = v === 0,
      kv = '#4f7d70',
      ta = ['#5a4a44', '#8f4a34', '#7d3f30'][(b.seed >>> 9) % 3];
    const P: Pod = {
      mat: cih ? 'cihla' : 'hladka',
      m: 1.8,
      zed: (_, f, i) => (i === 1 ? dk(c, 0.94) : c),
      sokl: '#7f7a6e',
      matS: 'kamen',
      ram: '#d8d2c2',
      tab: 'sest',
      okno: [0.66, 2.36],
      roz: w => (w >= 8 ? [3, 1.2] : w >= 5 ? [2, 1.1] : [1, 1.25]),
      obl: cih ? 0.18 : undefined,
      lemO: cih ? li : undefined,
      samb: cih ? undefined : SAMB.stuk(li, 'nic', 0.15),
      par: ka,
      balk: BALK.mriz,
      kam: 'okno',
      bc: () => '#26302c',
      bc2: ka,
      kde: (s, f, k) => f === 2 && k % 2 === 0,
      co: ['kytky', 'pradlo'],
      sch: 'lomene',
      vchod: 'kamenny',
      vo: { c: ka, c2: ka, dv: ['#3f5a4c', '#6a3426', '#34495c'][(b.seed >>> 6) % 3] },
      patro: (s, f, tw, R) => {
        const T = b.floors - 1;
        if (f === 1) rimsa(0, tw, -0.18, 0.26, 0.24, ka);
        if (f)
          for (const q of R)
            if (q.type !== 'schody') {
              // lizény mezi okny, nahoře spojené lomenými oblouky
              const [n] = P.roz!(q.b - q.a),
                w = (q.b - q.a) / n;
              for (let i = 0; i <= n; i++) {
                const x = Math.min(tw - 0.13, Math.max(0.13, q.a + i * w));
                kb(x - 0.13, 0, x + 0.13, FH - (f === T ? 0.9 : 0), 0, 0.16, cih ? dk(c, 0.92) : li, { v: true, s: false });
              }
            }
        if (f === T) {
          for (let x = 0.65; x < tw; x += 1.3) {
            const A = oblouk(1.1, 0.7, 0.2, 4);
            lemO(x, FH - 1.12, A, 0.13, 0.14, li, 0.12);
          }
          rimsa(0, tw, FH - 0.34, 0.32, 0.36, li);
        }
        if (f === 1) for (const x of osy(d, s, 3)) lucerna(x, 0.2, 0);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.2, 0.5, 0.8], undefined, 0.55);
        rimsa(0, W, FH - 0.18, 0.26, 0.24, ka);
        for (const k of [0.2, 0.5, 0.8]) {
          // slepý oblouk přes všechna patra kolem každé osy
          const h = H - FH - 0.5 - (k === 0.5 ? 0 : 0.9),
            A = oblouk(2.3, h, 0.25, 8);
          lemO(W * k, FH + 0.3, A, 0.2, 0.12, li, 0.12);
          for (const s of [-1, 1])
            kb(W * k + s * 1.15 - (s < 0 ? 0.2 : 0), FH + 0.3, W * k + s * 1.15 + (s > 0 ? 0.2 : 0), FH + 0.3 + A[0][1], 0, 0.12, li, { v: true });
        }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 6.4,
          K = kryt(b, 'taska', ta, 1.15),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.35, ps: 0, prk: '#6a5a48', otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0]) naStit(vs > 0 ? x1 : x0, 0, D, () => stupne(D, H, h + 0.8, c, li, 6, true));
        for (let s = s0; s <= s1; s++) {
          const U = d.U[s],
            x = osa(d, s);
          // velký štít nad vchodem, pokaždé jiný, a dva vikýře
          g.push().t(x, H, D + 0.02);
          (s + v) % 2 ? volut(3.5, h * 0.94, c, li) : stupne2(3.5, h * 0.92, c, li);
          for (const q of [-1.1, 1.1]) okno(q - 0.42, 0.6, q + 0.42, 1.9, stavOkna(b.ruin), '#d8d2c2', TAB.sest, { klid: true, par: ka, d: -0.08 });
          pl(-0.5, 2.5, 0.5, 3.6, 0.09, '#3a2c20', 0.8, 1);
          kladka(0, 3.85, 0.06);
          g.pop();
          pricna(x, H, D, 3.4, h * 0.86, T, { typ: 'taska', c: ta, m: 1.15 }, false);
          for (const k of [0.13, 0.27, 0.73, 0.87])
            vikyr(U + d.W[s] * k, H + 0.9, D - 0.55, T, 1.2, 1.3, 0.85, { zed: c, ram: li, kr: { typ: 'taska', c: ta }, lem: li, tvar: 'sedlo' });
          for (const k of [0.34, 0.66]) komin(U + d.W[s] * k, H + h * 0.5, D * 0.36, h * 0.72, '#8a4a38', { w: 1, d: 0.85, kour: r.ch(0.3) ? 1 : 0 });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 1.6, H + 3.4, {
            c: () => c,
            li,
            n: 8,
            okna: 'lomene',
            cap: (x, z, y, R) => {
              g.at(x, y, z, g =>
                g.lathe(
                  [
                    [R + 0.2, 0],
                    [R - 0.3, 1.1],
                    [0.55, 3.2],
                    [0.22, 6.2],
                    [0, 8.2]
                  ],
                  hx(kv),
                  { seg: 8, ao: 0, e: -0.15 }
                )
              );
              spice(x, y + 8, z, 1, '#b0964e', b.seed & 32 ? 'lod' : 'kohout');
            }
          });
      }
    };
    return P;
  },
  // ——— Kavkaz: tufový palác, velké oblouky přes dvě patra, kamenné kužele ———
  kavkaz: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#d3a593', '#b08870', '#c4b49c'][v],
      kn = ['#a97c6c', '#7d5f50', '#938676'][v],
      sv = dk(c, 1.12),
      dr = '#8a5534';
    const granat = (x: number, y: number, R: number, z: number) => {
      kruh(x, y, R, z, '#9c2a24', 12);
      mn(
        [
          [x - R * 0.4, y + R * 0.85],
          [x + R * 0.4, y + R * 0.85],
          [x + R * 0.55, y + R * 1.5],
          [x, y + R * 1.2],
          [x - R * 0.55, y + R * 1.5]
        ],
        z + 0.01,
        '#9c2a24'
      );
      kruh(x, y - R * 0.05, R * 0.6, z + 0.015, '#ecd0a4', 10);
      for (const [a, q] of [
        [-0.24, 0.1],
        [0.24, 0.1],
        [0, -0.24],
        [0, 0.3]
      ])
        kos(x + a * R, y + q * R, R * 0.36, R * 0.36, z + 0.025, '#c22a34');
    };
    const P: Pod = {
      mat: 'kvadry',
      m: 1.75,
      zed: (_, f, i) => (i === 1 ? mx(c, kn, 0.2) : f === b.floors - 1 ? dk(c, 1.05) : c),
      sokl: kn,
      matS: 'kamen',
      ram: '#5a3a28',
      tab: 'kriz',
      okno: [0.66, 2.3],
      roz: w => (w >= 8 ? [3, 1.35] : w >= 5 ? [2, 1.25] : [1, 1.35]),
      obl: 0,
      lemO: kn,
      par: kn,
      balk: ((x0, x1) =>
        pavlac(x0, x1, 1.25, { c: dr, c2: '#c0854e', pole: 1.35, vzor: (b.seed >>> 4) % 3, h: 2.42, co: ['koberec', 'papriky', 'kytky'] })) as Balkon,
      kam: 'cely',
      kde: (s, f, k) => f === b.floors - 2 && (k + s + v) % 2 === 0,
      sch: 'oblouk',
      vchod: 'klenak',
      vo: { c: sv, c2: dr, dv: '#5a3424' },
      patro: (s, f, tw) => {
        if (f === 1) rimsa(0, tw, -0.2, 0.3, 0.34, kn);
        rad(d, f, osy(d, s), 0.8, sv, 'pul', { hl: kn });
        rad(d, f, kraje2(d, s, tw), 0.7, sv, 'pil', { hl: kn });
        if (f === 1)
          for (const [a, e] of [
            [0.6, 7.2],
            [12.8, 19.4]
          ]) {
            // dvoupatrové slepé oblouky
            const w = (e - a) / 2;
            for (let i = 0; i < 2; i++) {
              const x = a + w * (i + 0.5),
                A = oblouk(w - 0.5, 2 * FH - 0.35, 0, 10);
              lemO(x, 0.1, A, 0.3, 0.2, kn, 0.2, dk(kn, 1.18));
              for (const k of [-1, 1])
                kb(x + (k * (w - 0.5)) / 2 - (k < 0 ? 0.3 : 0), 0.1, x + (k * (w - 0.5)) / 2 + (k > 0 ? 0.3 : 0), 0.1 + A[0][1], 0, 0.2, kn, {
                  v: true,
                  s: false
                });
            }
          }
        if (f === b.floors - 1) {
          // stalaktitová římsa
          for (const [y, h, z] of [
            [FH - 0.5, 0.3, 0.12],
            [FH - 0.36, 0.26, 0.24]
          ] as const)
            krajka(0, tw, y, -h, 0.5, z, kn);
          rimsa(0, tw, FH - 0.36, 0.36, 0.6, kn);
        }
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.13, 0.87]);
        rimsa(0, W, FH - 0.2, 0.3, 0.34, kn);
        if (fl === b.floors) (krajka(0, W, H - 0.5, -0.3, 0.5, 0.12, kn), rimsa(0, W, H - 0.36, 0.36, 0.6, kn));
        const w = 5.4,
          h = Math.min(H - FH - 1.3, 8.4),
          A = oblouk(w, h, 0, 12),
          y0 = FH + 0.5,
          x = W / 2;
        mn(
          A.map(([a, q]): V2 => [x + a, y0 + q])
            .concat([
              [x + w / 2, y0],
              [x - w / 2, y0]
            ] as V2[])
            .reverse(),
          0.03,
          dk(kn, 0.86)
        );
        if (h > 4) mozaika(x - 2.1, y0 + 0.35, 4.2, h - 2.4, MOZA.kavkaz[(b.seed >>> 5) % 2], { px: 0.28, chybi: 0.02 + b.ruin * 0.1, z: 0.045 });
        lemO(x, y0, A, 0.42, 0.2, sv, 0.2, kn);
        for (const s of [-1, 1]) kb(x + (s * w) / 2 - (s < 0 ? 0.42 : 0), y0 - 0.1, x + (s * w) / 2 + (s > 0 ? 0.42 : 0), y0 + A[0][1], 0, 0.2, sv);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'taska', ['#a05238', '#8f4a34', '#7d4a38'][(b.seed >>> 8) % 3], 1.15),
          T = valba(x0, x1, 0, D, H + 0.05, 2.8, { ...K, pr: 0.75, prk: kn, otev: ot }),
          kuzel = (x: number, y: number, z: number, R: number, h: number) => {
            // buben s oblouky a kamenný kužel se žebry
            const n = 12;
            for (let i = 0; i < n; i++) {
              const a = PI / n - (i / n) * TAU,
                e = PI / n - ((i + 1) / n) * TAU,
                p = (t: number, q: number, yy: number): V3 => [x + Math.cos(t) * q, yy, z + Math.sin(t) * q],
                m = (a + e) / 2,
                k = i % 2 ? 0.95 : 1.05;
              q4(g, p(a, R, y), p(e, R, y), p(e, R, y + h * 0.36), p(a, R, y + h * 0.36), dk(c, 0.9), undefined, c);
              t3(g, p(a, R + 0.2, y + h * 0.36), p(e, R + 0.2, y + h * 0.36), [x, y + h, z], dk(kn, k * 0.95), undefined, dk(kn, k * 1.2));
              q4(g, p(a, R + 0.22, y + h * 0.33), p(e, R + 0.22, y + h * 0.33), p(e, R + 0.22, y + h * 0.39), p(a, R + 0.22, y + h * 0.39), sv);
              g.push()
                .t(x + Math.cos(m) * R * Math.cos(PI / n), y, z + Math.sin(m) * R * Math.cos(PI / n))
                .ry(-m + PI / 2);
              const B = oblouk(R * 0.3, h * 0.26, 0, 4);
              mn(
                B.map(([q, t]): V2 => [q, 0.15 + t])
                  .concat([
                    [R * 0.15, 0.15],
                    [-R * 0.15, 0.15]
                  ] as V2[])
                  .reverse(),
                0.02,
                i % 2 ? '#14110f' : kn
              );
              g.pop();
            }
            spice(x, y + h - 0.2, z, 1, '#b0964e');
          };
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          na(0, 0, D + 0.32, () => {
            silueta(
              x,
              H,
              [
                [3.4, 0],
                [3.4, 0.7],
                [0, 3.3]
              ],
              c,
              kn,
              0.5,
              0.28
            );
            granat(x, H + 1.25, 0.72, 0.07);
          });
          pricna(x, H, D + 0.2, 3.2, 2.9, T, K, false);
          kuzel(x, H + 1.6, D * 0.46, 2.1, 6);
          for (const k of [0.15, 0.85]) komin(d.U[s] + d.W[s] * k, H + 1.4, D * 0.36, 2, c, { w: 0.9, hlava: kn, kour: r.ch(0.25) ? 0.9 : 0 });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 1.9, H + 1.6, {
            c: f => (f % 2 ? c : dk(c, 0.93)),
            li: kn,
            y0: 0,
            okna: 'lomene',
            rady: dk(c, 0.72),
            cap: (x, z, y, R) => kuzel(x, y, z, R - 0.35, 5.4)
          });
      }
    };
    return P;
  },
  // ——— Kazachstán: světlý palác s tyrkysem, portály s beraními rohy, jurtová kopule ———
  kazach: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#cbb994', '#c4a884', '#b9b4a0'][v],
      be = '#d6ccb2',
      ty = '#23898a',
      zl = '#c9962e';
    const vlys = (L: number, y: number, h: number, z = 0.02) => {
      pl(0, y, L, y + h, z, ty);
      const n = Math.round(L / (h * 1.5));
      for (let i = 0; i < n; i++) rohy(((i + 0.5) * L) / n, y + h * 0.44, h * 0.8, z + 0.01, i % 2 ? be : zl, 0.17);
    };
    const P: Pod = {
      zed: (_, f, i) => (i === 1 ? dk(c, 0.94) : f === b.floors - 1 ? dk(c, 1.05) : c),
      sokl: '#857a64',
      matS: 'kvadry',
      m: 1.8,
      ram: '#8f836c',
      tab: 'kriz',
      okno: [0.72, 2.32],
      roz: ROS,
      obl: v === 1 ? 0.2 : undefined,
      lemO: v === 1 ? be : undefined,
      samb: v === 1 ? undefined : SAMB.pruh(v ? be : ty, 0.16),
      par: be,
      balk: BALK.slunolam,
      kam: 'okno',
      bc: () => be,
      bc2: ty,
      kde: (s, f, k) => (f + s + k) % 2 === 0,
      co: ['talir', 'koberec', 'pradlo', 'talir'],
      sch: 'mriz',
      schC: be,
      vchod: 'rohy',
      vo: { c: be, c2: ty, dv: '#2f6f78' },
      patro: (s, f, tw) => {
        if (f === 1) (rimsa(0, tw, -0.2, 0.28, 0.32, be), vlys(tw, 0.1, 0.5));
        rad(d, f, kraje2(d, s, tw), 0.6, be, 'pil', { hl: ty });
        if (f === b.floors - 1) {
          rimsa(0, tw, FH - 0.36, 0.36, 0.55, be);
          krajka(0, tw, FH - 0.38, -0.34, 0.62, 0.05, ty);
        } else if (f > 1) pl(0, -0.1, tw, 0.12, 0.012, ty);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.13, 0.87]);
        rimsa(0, W, FH - 0.2, 0.28, 0.32, be);
        if (fl === b.floors) (rimsa(0, W, H - 0.36, 0.36, 0.55, be), krajka(0, W, H - 0.38, -0.34, 0.62, 0.05, ty));
        const x0 = W * 0.26,
          x1 = W * 0.74,
          y0 = FH + 0.5,
          y1 = H - 1;
        if ((b.seed >>> 5) % 2) stitMozaika(W, H - 0.3, 'kazach', b.seed >>> 6, b.ruin, { ram: ty, w: 5.6, pomer: 1.2, px: 0.31 });
        else {
          pl(x0, y0, x1, y1, 0.014, ty);
          pl(x0 + 0.24, y0 + 0.24, x1 - 0.24, y1 - 0.24, 0.018, be);
          pl(x0 + 0.4, y0 + 0.4, x1 - 0.4, y1 - 0.4, 0.022, ty);
          for (let y = y0 + 1.4; y < y1 - 0.9; y += 2.1) {
            rohy(W / 2, y, 1.45, 0.03, be, 0.2);
            for (const s of [-1, 1]) kos(W / 2 + s * 1.9, y, 0.7, 1.2, 0.03, zl);
          }
        }
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: be, h: 0.8, t: ty, deck: '#948668', kon: [!ot[0], !ot[1]] });
        nahore(d, H, s0, s1, {
          hlavic: 1,
          anten: 1,
          navic: [(x, y, z) => velkyTalir(x, y, z, r.f(0.9, 1.4)), (x, y, z) => susak(x, y, z, 4, 0.35 * vs)],
          kolik: 1
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          na(0, 0, D, () =>
            ajvan(x, FH, H, 3, 4.7, {
              c: be,
              li: ty,
              vypln: ty,
              pas: (a, e, p, q) =>
                q - p > e - a
                  ? (() => {
                      for (let y = p + 0.3; y < q - 0.2; y += 0.7) kos((a + e) / 2, y, 0.36, 0.58, 0, Math.round(y / 0.7) % 2 ? ty : zl);
                    })()
                  : (() => {
                      const n = 5;
                      for (let i = 0; i < n; i++) rohy(lp(a, e, (i + 0.5) / n), (p + q) / 2, 0.6, 0, i % 2 ? zl : ty, 0.18);
                    })(),
              pole: (_, yb) => (rohy(x, yb + 1.1, 1.6, 0.07, be, 0.17), kruh(x, yb + 2.3, 0.3, 0.08, zl, 10))
            })
          );
          // jurtová kopule na bubnu
          tambour(x, D * 0.4, H, 2.3, 1.5, c, be, ty, zl);
          kopule(x, D * 0.4, H + 1.5, 2.55, 2.5, ty, be, { n: 16, q: 1.1, zeb: 0.05 });
          g.at(x, H + 3.9, D * 0.4, g => g.cyl(0.55, 0.65, 0.4, hx(zl), { seg: 10, top: '#1a1a18' }));
          nadrz(x + (s % 2 ? -6 : 6), H + 0.05, D * 0.32, 1.35, 1.9, '#9fb0a6', { nohy: 1.4, pas: ty });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 1.9, H + 2.2, {
            c: f => (f % 2 ? c : be),
            li: ty,
            okna: 'lomene',
            ram: be,
            cap: (x, z, y) => jurtaStrecha(x, z, y, 1.95, be, ty, zl)
          });
      }
    };
    return P;
  },
  // ——— Střední Asie: cihlový palác, modré ajvany, báně, kachlové věžičky ———
  asie: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#c2a474', '#d0c3a2', '#ba966c'][v],
      bi = '#dcd4bc',
      ty = '#1f8f96',
      mo = '#1f5a94',
      zl = '#e0b85a';
    const kach = (x0: number, x1: number, y: number, h: number, z = 0.02) => {
      const n = Math.max(1, Math.round((x1 - x0) / (h * usp(1, 1.9))));
      for (let i = 0; i < n; i++) {
        const q = (x1 - x0) / n,
          x = x0 + (i + 0.5) * q;
        pl(x - q / 2, y, x + q / 2, y + h, z, i % 2 ? ty : mo, 1, 1, 0.1);
        kos(x, y + h / 2, q * 0.72, h * 0.72, z + 0.008, i % 2 ? bi : ty);
      }
    };
    const P: Pod = {
      mat: 'cihla',
      m: 2,
      zed: (_, f, i) => (i === 1 ? dk(c, 0.95) : f === b.floors - 1 ? dk(c, 1.04) : c),
      sokl: dk(c, 0.78),
      ram: '#8a6a48',
      tab: 'kriz',
      okno: [0.62, 2.4],
      roz: ROS,
      obl: 0.22,
      lemO: v === 2 ? ty : bi,
      par: bi,
      balk: BALK.pandzara,
      kam: 'okno',
      bc: () => bi,
      bc2: ty,
      kde: (s, f, k) => (f + s + k) % 2 === 0,
      co: ['koberec', 'papriky', 'pradlo'],
      sch: 'lomene',
      vchod: 'pestak',
      vo: { c: bi, c2: ty, dv: '#5d3c26' },
      patro: (s, f, tw) => {
        if (f === 1) (rimsa(0, tw, -0.16, 0.2, 0.26, bi), kach(0, tw, 0.06, 0.4));
        else if (f) kach(0, tw, -0.18, 0.34);
        rad(d, f, kraje2(d, s, tw), 0.6, bi, 'pil', { hl: ty });
        if (f === b.floors - 1) {
          krajka(0, tw, FH - 0.34, -0.36, 0.56, 0.05, mo);
          rimsa(0, tw, FH - 0.34, 0.34, 0.5, bi);
        }
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.12, 0.88]);
        kach(0, W, FH - 0.1, 0.4);
        if (fl === b.floors) (krajka(0, W, H - 0.34, -0.36, 0.56, 0.05, mo), rimsa(0, W, H - 0.34, 0.34, 0.5, bi));
        const w = 5.8,
          y0 = FH + 0.5,
          h = H - y0 - 0.9,
          x = W / 2,
          px = w / Math.round(w / 0.32);
        if (h < 4) return;
        pl(x - w / 2, y0, x + w / 2, y0 + h, 0.014, bi);
        // hvězdicová síť v kachlovém rámu
        vzor(
          x - w / 2,
          y0,
          w,
          h,
          px,
          0.022,
          (i, j, nx, ny) => {
            const o = Math.min(i, nx - 1 - i, j, ny - 1 - j);
            if (o === 0) return mo;
            if (o === 1) return (i + j) % 2 ? ty : bi;
            const a = Math.abs(((i + 1) % 8) - 4),
              q = Math.abs(((j + 1) % 8) - 4),
              m = Math.max(a, q),
              t = a + q;
            return t < 1.5 ? zl : t < 3 && m < 3 ? bi : m === t || a === q ? ty : t > 5 ? mo : null;
          },
          0.1,
          3
        );
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H, { c: bi, h: 0.8, t: c, tvar: 'zuby', deck: '#ab8d64', kon: [!ot[0], !ot[1]] });
        nahore(d, H, s0, s1, {
          hlavic: 1,
          anten: 0,
          navic: [(x, y, z) => topcan(x, y, z, '#8a2c34'), (x, y, z) => susak(x, y, z, 4), (x, y, z) => topcan(x, y, z, '#2f5f7a')],
          kolik: 2
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          na(0, 0, D, () =>
            ajvan(x, FH, H, 3.6, 4.9, {
              c,
              li: bi,
              vypln: mo,
              pas: (a, e, p, q) =>
                q - p > e - a
                  ? (() => {
                      for (let y = p; y < q - 0.35; y += 0.4)
                        (pl(a, y, e, y + 0.4, 0, Math.round(y / 0.4) % 2 ? ty : mo, 1, 1, 0.1), kos((a + e) / 2, y + 0.2, 0.26, 0.3, 0.008, bi));
                    })()
                  : na(0, 0, -0.02, () => kach(a, e, p, q - p)),
              pole: (_, yb, sir) => {
                for (let i = 0; i < 9; i++) {
                  const a = (PI * (i + 0.5)) / 9;
                  t3(
                    g,
                    [x + Math.cos(a - 0.13) * 0.5, yb + 0.7 + Math.sin(a - 0.13) * 0.5, 0.07],
                    [x + Math.cos(a) * sir * 0.42, yb + 0.7 + Math.sin(a) * sir * 0.42, 0.07],
                    [x + Math.cos(a + 0.13) * 0.5, yb + 0.7 + Math.sin(a + 0.13) * 0.5, 0.07],
                    i % 2 ? ty : bi
                  );
                }
                kruh(x, yb + 0.7, 0.5, 0.08, zl, 10);
              }
            })
          );
          for (const k of [-1, 1]) {
            // štíhlé věžičky po stranách portálu
            const X = x + k * 2.6;
            g.at(X, FH, D + 0.2, g => g.cyl(0.24, 0.3, H + 3.2 - FH, hx(c), { seg: 8 }));
            for (let y = FH + 1; y < H + 3; y += 1.5)
              g.at(X, y, D + 0.2, g => g.cyl(0.32, 0.32, 0.3, hx(Math.round(y) % 2 ? ty : mo), { seg: 8, open: true }));
            kopule(X, D + 0.2, H + 3.2, 0.4, 0.75, ty, '#2aa3a4', { n: 10, rad: 4, q: 1.4 });
          }
          tambour(x, D * 0.36, H, 2.3, 2.1, c, bi, ty, mo);
          kopule(x, D * 0.36, H + 2.1, 2.45, 3.7, ty, '#2aa3a4', { n: 24, q: 1.35, zeb: 0.07, spice: '#c9a03a' });
        }
        if (vs > 0 ? !ot[1] : !ot[0])
          arkyr(d, 1.6, H + 3, {
            c: (f, i) => ((f + i) % 2 ? c : dk(c, 0.9)),
            li: bi,
            y0: 0,
            okna: 'lomene',
            ram: ty,
            rady: dk(c, 0.74),
            cap: (x, z, y, R) => {
              tambour(x, z, y, R - 0.6, 1.5, c, bi, ty, mo);
              kopule(x, z, y + 1.5, R - 0.45, 2.2, ty, '#2aa3a4', { n: 16, rad: 6, q: 1.4, zeb: 0.06, spice: '#c9a03a' });
            }
          });
      }
    };
    return P;
  }
} satisfies Record<string, (d: Dum) => Pod>);

// ═════════════ věžáky ═════════════
type Kor = (d: Dum, P: Pod, H: number) => void;
/** Ozdobný svislý pás na štítu věžáku: x = levý okraj, w = šířka. */
const PRUH: Record<string, (d: Dum, x: number, w: number, y0: number, y1: number) => void> = {
  sever: (d, x, w, y0, y1) => {
    const L = ['#b9813a', '#a2492f', '#2f8285', '#c99b35'],
      p = d.b.seed >>> 5;
    vzor(x, y0, w, y1 - y0, w / 4, 0.02, (i, j) => (((i + j) >> 1) % 2 ? L[(p + (j >> 2)) % 4] : '#c9cdca'));
  },
  stred: (_, x, w, y0, y1) => {
    for (const q of [x, x + w - 0.4]) kb(q, y0, q + 0.4, y1, 0, 0.16, '#d8d2c0', { v: true });
    for (let y = y0 + 1.4; y < y1 - 1.6; y += FH * 2) (kruh(x + w / 2, y, 0.62, 0.03, '#d8d2c0', 12), kruh(x + w / 2, y, 0.42, 0.04, '#a88a5a', 10));
  },
  povolzi: (_, x, w, y0, y1) => {
    pl(x, y0, x + w, y1, 0.014, '#c9c1b0');
    for (let y = y0 + 0.9; y < y1 - 0.6; y += 1.8)
      (kos(x + w / 2, y, w * 0.86, 1.7, 0.02, '#9a4430'), kos(x + w / 2, y, w * 0.44, 0.86, 0.026, '#c9c1b0'));
  },
  ural: (_, x, w, y0, y1) => {
    for (const q of [0.3, 0.7]) {
      trub(
        [
          [x + w * q, 0.3, 0.35],
          [x + w * q, y1 + 0.6, 0.35],
          [x + w * q, y1 + 0.9, -1]
        ],
        0.26,
        q < 0.5 ? '#7a4a30' : '#6a665c',
        6
      );
      for (let y = y0; y < y1; y += 3.2)
        trub(
          [
            [x + w * q, y, 0.35],
            [x + w * q, y + 0.2, 0.35]
          ],
          0.35,
          '#3f2a20',
          6
        );
    }
  },
  zsibir: (_, x, w, y0, y1) => {
    pl(x, y0, x + w * 0.62, y1, 0.014, '#3576b2');
    pl(x + w * 0.62, y0, x + w, y1, 0.014, '#dc7428');
    for (let y = y0 + 1.6; y < y1 - 1; y += 3.4) {
      const H: V2[] = Array.from({ length: 6 }, (_, k) => [x + w * 0.5 + Math.cos((k * PI) / 3) * w * 0.4, y + Math.sin((k * PI) / 3) * w * 0.4]);
      mn(H, 0.02, '#d0d2cc');
      kruh(x + w * 0.5, y, w * 0.2, 0.026, '#dc7428', 6);
    }
  },
  vsibir: (_, x, w, y0, y1) => {
    kb(x, y0, x + w, y1, 0, 0.1, '#7d5e40');
    for (let y = y0 + 1.2; y < y1 - 1; y += 2.2)
      (kos(x + w / 2, y, w * 0.8, 1.9, 0.11, '#c9c0a8'),
        kos(x + w / 2, y, w * 0.46, 1.1, 0.116, '#4b8cc4'),
        kruh(x + w / 2, y, w * 0.12, 0.122, '#c9c0a8', 8));
  },
  jakut: (_, x, w, y0, y1) => {
    pl(x, y0, x + w, y1, 0.014, '#d6d6cc');
    for (let y = y0 + 1.3, k = 0; y < y1 - 1; y += 2.5, k++) lyra(x + w / 2, y, w * 0.86, 0.02, k % 2 ? '#7a4a34' : '#35688c');
  },
  dalny: (d, x, w, y0, y1) => {
    pl(x, y0, x + w, y1, 0.014, '#c9ccc6');
    for (let y = y0 + 0.5, k = 0; y < y1 - 0.5; y += 0.95, k++)
      vlnovka(x, x + w, y, 0.2, w * 0.98, 0.42, 0.02, k % 3 ? '#1f5f8c' : '#4f8fae', d.b.seed % 5, 8);
  },
  jih: (_, x, w, y0, y1) => {
    for (let y = y0 + 0.3; y < y1 - 2.5; y += FH) {
      const A = oblouk(w * 0.62, 2.1, 0, 6);
      mn(
        A.map(([a, q]): V2 => [x + w / 2 + a, y + q])
          .concat([
            [x + w * 0.81, y],
            [x + w * 0.19, y]
          ] as V2[])
          .reverse(),
        0.012,
        '#6f4a3c'
      );
      lemO(x + w / 2, y, A, 0.15, 0.05, '#ddd5c4', 0.05);
      tycky(x + w * 0.16, x + w * 0.84, y, y + 0.8, 0.12, '#2f3b34', 0.3);
    }
    listi(x - 0.2, x + w + 0.2, y0, y1 * 0.6, 0.14, 0.5);
  },
  ukraj: (d, x, w, y0, y1) => {
    pl(x - 0.12, y0, x + w + 0.12, y1, 0.014, '#d9d4c4');
    vysivka(x, y0, w, y1 - y0, VZOR.hvezda, { r: '#a8262a', k: '#201c1c' }, 0.02, { px: w / 13, chyby: 0.01 + d.b.ruin * 0.1 });
  },
  pobalti: (_, x, w, y0, y1) => {
    const A = oblouk(w, y1 - y0 - 0.4, 0.3, 8);
    mn(
      A.map(([a, q]): V2 => [x + w / 2 + a, y0 + q])
        .concat([
          [x + w, y0],
          [x, y0]
        ] as V2[])
        .reverse(),
      0.014,
      '#cdc3aa'
    );
    lemO(x + w / 2, y0, A, 0.26, 0.05, '#6a3428', 0.05);
    for (const s of [-0.26, w]) pl(x + s, y0, x + s + 0.26, y0 + A[0][1], 0.05, '#6a3428');
    for (let y = y0 + 1; y < y1 - 4; y += 3) kos(x + w / 2, y + 0.6, w * 0.5, 1.6, 0.02, '#6a3428');
  },
  kavkaz: (_, x, w, y0, y1) => {
    const A = oblouk(w, y1 - y0 - 0.3, 0, 8);
    mn(
      A.map(([a, q]): V2 => [x + w / 2 + a, y0 + q])
        .concat([
          [x + w, y0],
          [x, y0]
        ] as V2[])
        .reverse(),
      0.03,
      '#8a6456'
    );
    lemO(x + w / 2, y0, A, 0.3, 0.12, '#cfa592', 0.12, '#a97c6c');
    for (const s of [-0.3, w]) kb(x + s, y0, x + s + 0.3, y0 + A[0][1], 0, 0.12, '#cfa592', { v: true });
    for (let y = y0 + 1.3; y < y1 - 2.4; y += 2.6) {
      kruh(x + w / 2, y, w * 0.3, 0.04, '#9c2a24', 10);
      mn(
        [
          [x + w / 2 - 0.2, y + w * 0.24],
          [x + w / 2 + 0.2, y + w * 0.24],
          [x + w / 2 + 0.28, y + w * 0.5],
          [x + w / 2, y + w * 0.38],
          [x + w / 2 - 0.28, y + w * 0.5]
        ],
        0.045,
        '#9c2a24'
      );
      kruh(x + w / 2, y, w * 0.17, 0.05, '#ecd0a4', 8);
      for (const [a, q] of [
        [-0.08, 0.05],
        [0.09, 0.03],
        [0, -0.1]
      ])
        kos(x + w / 2 + a * w, y + q * w, 0.13, 0.13, 0.055, '#c22a34');
    }
  },
  kazach: (_, x, w, y0, y1) => {
    pl(x, y0, x + w, y1, 0.014, '#23898a');
    for (let y = y0 + 1.2, k = 0; y < y1 - 0.9; y += 2.3, k++) rohy(x + w / 2, y, w * 0.52, 0.02, k % 2 ? '#c9962e' : '#cabfa4', 0.2);
  },
  asie: (d, x, w, y0, y1) => {
    vzor(x, y0, w, y1 - y0, w / 8, 0.02, (i, j) => {
      const a = Math.abs((i % 8) - 3.5),
        b = Math.abs((j % 8) - 3.5),
        q = a + b;
      return i === 0 || i === 7 ? '#1f5a94' : q < 1.5 ? '#e0b85a' : q < 3 ? '#d8d0b8' : q < 4.5 ? '#1f8f96' : '#1f5a94';
    });
    void d;
  }
};
const KORUNA: Record<string, Kor> = {
  /** Ustoupené technické patro, příhradový stožár, budka hlídky. */
  sever: (d, P, H) => {
    const { L, D } = d.b,
      bi = '#c9cdca',
      A = P.zed(0, 3, 0),
      B = P.zed(0, 4, 2);
    plocha(0, L, 0, D, H, { c: bi, h: 0.8, t: '#8f9290' });
    vezik(2, L - 2, 1.4, D - 1.4, H, H + 3.2, A, (w, h) => {
      for (let x = 0.7; x < w - 0.6; x += 1.5) pl(x, 0.9, x + 0.9, 2.1, 0.01, SKLO, 0.6, 1.5, 0.12, -0.9);
      pl(0, h - 0.55, w, h - 0.1, 0.012, bi);
    });
    plocha(1.8, L - 1.8, 1.2, D - 1.2, H + 3.2, { c: bi, h: 0.45 });
    vezik(L / 2 - 2.6, L / 2 + 2.6, D / 2 - 2, D / 2 + 2, H + 3.2, H + 5.9, B, (w, h) => {
      pl(0.4, 0, 1.3, 2, 0.01, '#4a3a2e');
      for (let i = 0; i < 4; i++) pl(1.8, 0.7 + i * 0.36, w - 0.5, 0.92 + i * 0.36, 0.01, '#1a1a18');
      void h;
    });
    kr(L / 2 - 2.8, H + 5.9, L / 2 + 2.8, H + 6.1, D / 2 - 2.2, D / 2 + 2.2, bi);
    prihrada(L / 2, D / 2, H + 6.1, 8.5, 0.85, '#7a3a2c', '#c9cdca');
    for (const x of [3.2, L - 3.2]) nadrz(x, H + 3.3, D / 2, 0.85, 1.5, '#7d8a8c', { nohy: 0.6 });
    for (let i = 0; i < 4; i++) hlavice(3 + i * 3.1, H + 3.3, 2.4, 1.1);
    holubnik(L - 4.4, H + 3.25, D - 2.6, '#5d7a78');
    if (zima) {
      na(0, 0, D, () => {
        for (const x of [0.3, L - 0.35]) ledopad(x, H + 0.6, 0.7);
      });
      na(0, 0, D - 1.2, () => ledy(2, L - 2, H + 3.2, 0.03, 1.8));
    }
  },
  /** Odstupňovaná „vysotka“ s věžičkami, hodinami a špicí. */
  stred: (d, P, H) => {
    const { L, D } = d.b,
      sede = d.v === 2,
      c = sede ? '#9b978c' : d.v ? '#c9a25a' : '#cdbd98',
      st = sede ? '#b5b0a2' : '#d8d2c0',
      m = L / 2,
      z = D / 2;
    plocha(0, L, 0, D, H, { c: st, h: 1, t: st, tvar: 'zuby' });
    for (const x of [0.9, L - 0.9]) for (const q of [0.9, D - 0.9]) obelisk(x, H, q, 3.4, st);
    const patro = (w: number, dd: number, y: number, h: number, n: number, f?: (W: number, h: number, S: boolean) => void) =>
      vezik(m - w / 2, m + w / 2, z - dd / 2, z + dd / 2, y, y + h, c, (W, hh, S) => {
        const k = S ? Math.max(1, n - 1) : n;
        for (let i = 0; i <= k; i++) kb((W - 0.42) * (i / k), 0, (W - 0.42) * (i / k) + 0.42, hh, 0, 0.16, st, { v: true });
        kb(-0.2, hh - 0.36, W + 0.2, hh, 0, 0.32, st, { s: true });
        for (let i = 0; i < k; i++) {
          const x = (W - 0.42) * ((i + 0.5) / k) + 0.21,
            A = oblouk(0.8, hh - 1.4, 0, 6);
          if (f) continue;
          mn(
            A.map(([a, q]): V2 => [x + a, 0.5 + q])
              .concat([
                [x + 0.4, 0.5],
                [x - 0.4, 0.5]
              ] as V2[])
              .reverse(),
            0.02,
            SKLO,
            0.1,
            -0.8
          );
        }
        f?.(W, hh, S);
      });
    patro(11, 8.2, H, 4.4, 5);
    kr(m - 5.8, H + 4.4, m + 5.8, H + 4.62, z - 4.4, z + 4.4, st, '#8a8375');
    for (const s of [-1, 1]) for (const q of [-1, 1]) obelisk(m + s * 4.9, H + 4.6, z + q * 3.5, 2.6, st);
    patro(6.6, 6, H + 4.6, 4.6, 3, (W, h) => hodiny(W / 2, h * 0.5, 1.35, 0.06));
    kr(m - 3.6, H + 9.2, m + 3.6, H + 9.4, z - 3.3, z + 3.3, st, '#8a8375');
    for (const s of [-1, 1]) for (const q of [-1, 1]) obelisk(m + s * 2.9, H + 9.4, z + q * 2.6, 1.7, st);
    patro(3.8, 3.6, H + 9.4, 3.4, 2);
    const kv = '#5d7a66';
    stan(m, z, H + 12.8, 2.1, 5.4, 8, { typ: 'plech', c: kv, m: 0.9 }, PI / 8);
    spice(m, H + 18, z, 2.4, '#b89a4a', 'hvezda');
    void P;
  },
  /** Cihelná vodárna: hlaveň, věnec a plechový stan. */
  povolzi: (d, P, H) => {
    const { L, D } = d.b,
      bi = '#c9c1b0',
      ce = '#9a4430',
      kv = ['#4c7060', '#7c3f30', '#5c7284'][(d.b.seed >>> 7) % 3];
    plocha(0, L, 0, D, H, { c: bi, h: 1, t: ce, tvar: 'zuby' });
    na(0, H, D + 0.06, () => {
      for (let x = 0.4; x < L - 0.3; x += 0.8) kos(x, 0.36, 0.5, 0.46, 0.01, ce);
    });
    for (const x of [1.5, L - 1.5])
      for (const z of [1.5, D - 1.5]) {
        vezik(x - 1.2, x + 1.2, z - 1.2, z + 1.2, H, H + 2.6, ce, (w, h) => {
          kb(-0.12, h - 0.3, w + 0.12, h, 0, 0.18, bi, { s: true });
          kos(w / 2, h * 0.45, 1, 1.3, 0.02, bi);
        });
        stan(x, z, H + 2.6, 1.45, 2.4, 4, { typ: 'plech', c: kv, m: 0.8 });
      }
    const x = L / 2,
      z = D / 2,
      osm = (R: number, y0: number, y1: number, c: Cl, R2 = R) => {
        for (let i = 0; i < 12; i++) {
          const a = PI / 12 - (i / 12) * TAU,
            e = PI / 12 - ((i + 1) / 12) * TAU,
            p = (t: number, q: number, y: number): V3 => [x + Math.cos(t) * q, y, z + Math.sin(t) * q];
          q4(g, p(a, R, y0), p(e, R, y0), p(e, R2, y1), p(a, R2, y1), dk(c, 0.88), undefined, c);
        }
      };
    osm(3.4, H, H + 4.6, bi);
    for (let k = 0; k < 3; k++) osm(3.45, H + 0.6 + k * 1.4, H + 0.95 + k * 1.4, ce);
    osm(3.4, H + 4.6, H + 5.6, ce, 4.2);
    osm(4.2, H + 5.6, H + 9.2, ce);
    osm(4.26, H + 5.8, H + 6.15, bi);
    osm(4.26, H + 8.7, H + 9.1, bi);
    for (let i = 0; i < 12; i++) {
      const a = PI / 12 - ((i + 0.5) / 12) * TAU,
        R = 4.2 * Math.cos(PI / 12) + 0.03;
      g.push()
        .t(x + Math.cos(a) * R, H + 6.4, z + Math.sin(a) * R)
        .ry(-a + PI / 2);
      const A = oblouk(0.8, 1.7, 0, 5);
      mn(
        A.concat([
          [0.4, 0],
          [-0.4, 0]
        ] as V2[]).reverse(),
        0,
        i % 3 ? lc(SKLO) : '#8a857a',
        0.1,
        i % 3 ? le(-0.8) : 0
      );
      lemO(0, 0, A, 0.18, 0.03, bi);
      g.pop();
    }
    stan(x, z, H + 9.2, 4.5, 4.6, 12, { typ: 'plech', c: kv, m: 1 }, PI / 12);
    spice(x, H + 13.6, z, 1.5, '#b0964e', 'kohout');
    void P;
  },
  /** Kotelna na střeše: komíny, nádrž, jeřábový nosník. */
  ural: (d, _, H) => {
    const { L, D } = d.b,
      rz = '#7a4a30';
    plocha(0, L, 0, D, H, { c: '#5a4338', h: 0.9, t: '#6a4a38', deck: '#46433e' });
    vezik(1.6, L * 0.56, 1.4, D - 2, H, H + 4.2, '#6d4236', (w, h) => {
      for (let i = 0; i < 4; i++) {
        const x = (w * (i + 0.5)) / 4;
        pl(x - 0.5, 0.9, x + 0.5, 3, 0.02, '#1c2226', 0.7, 1.4, 0.1, -0.7);
        for (const q of [-0.5, 0, 0.45]) pl(x + q, 0.9, x + q + 0.07, 3, 0.03, '#5a3828');
        for (const y of [0.9, 1.6, 2.3, 3]) pl(x - 0.5, y, x + 0.52, y + 0.07, 0.03, '#5a3828');
      }
      kb(0, h - 0.4, w, h, 0, 0.14, '#827f76', { s: true });
      for (const q of [0, w - 0.3]) kb(q, 0, q + 0.3, h, 0, 0.12, '#5a4338', { v: true });
    });
    krytina([1.3, H + 4.2, D - 1.7], [L * 0.56 + 0.3, H + 4.2, D - 1.7], [L * 0.56 + 0.3, H + 5.6, 1.1], [1.3, H + 5.6, 1.1], {
      typ: 'plech',
      c: '#6f5a48',
      m: 1
    });
    naStit(vs > 0 ? L * 0.56 : 1.6, 1.4, D - 2, () =>
      t3(g, vs > 0 ? [0, H + 4.2, 0] : [0, H + 4.2, 0], [D - 3.4, H + 4.2, 0], vs > 0 ? [D - 3.4, H + 5.5, 0] : [0, H + 5.5, 0], '#6d4236')
    );
    for (const [x, h] of [
      [3, 13],
      [5.6, 10.5]
    ]) {
      g.push().t(x, H, 2.6);
      g.lathe(
        [
          [0.95, 0],
          [0.7, h - 0.5],
          [0.84, h - 0.4],
          [0.84, h]
        ],
        '#6d4836',
        { seg: 12, ao: 0.1 }
      );
      for (let k = 1; k < 5; k++) g.at(0, (h * k) / 5, 0, g => g.cyl(0.95 - k * 0.05, 0.97 - k * 0.05, 0.2, '#3c2a22', { seg: 12, open: true }));
      g.at(0, h * 0.85, 0, g => g.cyl(0.78, 0.8, h * 0.09, '#b8b2a2', { seg: 12, open: true, ao: 0 }));
      g.pop();
      sanyrak(x, H + h + 0.02, 2.6, 0.74);
      dym(x, H + h, 2.6, x < 4 ? 2 : 1.4);
    }
    nadrz(L * 0.78, H + 0.05, D * 0.36, 2, 3.4, '#7d5a44', { nohy: 2.6, pas: '#a8542a' });
    // nosník s kladkou přes okraj
    nos(g, [L * 0.64, H + 3.2, D - 3.4], [L * 0.64, H + 3.2, D + 2.6], 0.28, 0.36, '#8a4a26');
    for (const z of [D - 3.2, D - 0.8]) kr(L * 0.64 - 0.16, H, L * 0.64 + 0.16, H + 3.05, z - 0.16, z + 0.16, '#5a4338');
    trub(
      [
        [L * 0.64, H + 3.05, D + 2.2],
        [L * 0.64, H - 5.9, D + 2.2]
      ],
      0.04,
      '#2a2522',
      3
    );
    kr(L * 0.64 - 0.6, H - 6.8, L * 0.64 + 0.6, H - 5.9, D + 1.7, D + 2.7, '#6d5638', '#7f6846');
    trub(
      [
        [L * 0.56, H + 1.2, 3],
        [L * 0.7, H + 1.2, 3],
        [L * 0.7, H + 1.2, D * 0.7],
        [L - 0.7, H + 1.2, D * 0.7],
        [L - 0.7, H - 3, D * 0.7]
      ],
      0.24,
      rz,
      6
    );
    for (let i = 0; i < 3; i++) hlavice(L - 2 - i, H, D - 1.6, 1.4, '#6d5a4a');
    hlidka(L - 2.6, H, D - 0.9);
  },
  /** Luxferová hlava s oranžovým prstencem, stožár s červenými světly. */
  zsibir: (d, _, H) => {
    const { L, D } = d.b,
      mo = '#3576b2',
      or = '#dc7428',
      x = osa(d, 0);
    plocha(0, L, 0, D, H, { c: mo, h: 0.9, t: '#c9cbc4' });
    vezik(1.4, L - 1.4, 1.2, D - 2.6, H, H + 3.4, '#b4b3a8', (w, h) => {
      pl(0.3, 0.8, w - 0.3, 2.3, 0.01, SKLO, 0.7, 1.5, 0.1, -0.9);
      for (let q = 0.3; q < w; q += 1.3) pl(q - 0.06, 0.8, q + 0.06, 2.3, 0.02, '#d0d2cc');
      pl(0, h - 0.7, w, h - 0.25, 0.012, or);
    });
    kr(1.1, H + 3.4, L - 1.1, H + 3.65, 0.9, D - 2.3, '#c9cbc4', '#8a8d8c');
    // věž schodiště
    vezik(x - 1.8, x + 1.8, D - 4, D + 0.55, H, H + 7.4, mo, (w, h, S) => {
      if (S) return pl(0.3, h - 1.6, w - 0.3, h - 0.9, 0.01, or);
      pl(0.3, 0, w - 0.3, h - 0.9, 0.01, '#4a6b74', 0.8, 1.35, 0.1, -0.8);
      for (let i = 0; i <= 5; i++) pl(lp(0.3, w - 0.3, i / 5) - 0.06, 0, lp(0.3, w - 0.3, i / 5) + 0.06, h - 0.9, 0.02, '#a9b3ae');
      for (let y = 0.56; y < h - 0.9; y += 0.6) pl(0.3, y - 0.06, w - 0.3, y + 0.06, 0.022, '#a9b3ae');
    });
    kr(x - 2.15, H + 7.4, x + 2.15, H + 7.75, D - 4.35, D + 0.9, or, '#8a8d8c');
    if (zima) na(0, 0, D + 0.9, () => (previs(x - 2.1, x + 2.1, H + 7.75, 0, 0.16), ledy(x - 2.1, x + 2.1, H + 7.42, 0.03, 1.4)));
    prihrada(x, D - 1.9, H + 7.75, 9, 0.7, '#b8b8b0', or, true);
    velkyTalir(L - 3.4, H + 3.65, D * 0.4, 1.7);
    velkyTalir(3.2, H + 3.65, D * 0.34, 1.2);
    for (const q of [0.7, L - 0.7]) cervene(q, H, D - 0.7, 2.3);
  },
  /** Dřevěná strážní věž: předsunuté roubené patro a vysoký stan. */
  vsibir: (d, P, H) => {
    const { L, D } = d.b,
      c = P.zed(0, 2, 0),
      sv = '#c9c0a8',
      ba = SIBIR[d.v],
      o = 0.9,
      h = 3.6,
      sc = STARA[(d.b.seed >>> 8) % 3];
    const stena = (w: number) => {
      const n = Math.round(w / 2.1),
        ot: Otvor[] = Array.from({ length: n }, (_, i) => [(w * (i + 0.5)) / n - 0.45, H + 1.15, (w * (i + 0.5)) / n + 0.45, H + 2.3]);
      for (let i = 0; i <= n * 2; i++) {
        const x = 0.2 + ((w - 0.4) * i) / (n * 2);
        q4(g, [x - 0.12, H - 1.1, -o], [x + 0.12, H - 1.1, -o], [x + 0.12, H, 0], [x - 0.12, H, 0], dk(c, 0.7), undefined, c);
      }
      kb(-0.1, H - 0.12, w + 0.1, H + 0.2, -0.3, 0.12, '#8a6a48', { s: true });
      krajka(0, w, H - 0.1, -0.34, 0.5, 0.13, sv);
      zdivo('srub', 0, w, H + 0.2, H + h, ot, c, 1.5);
      for (const q of ot) {
        okno(...q, r.ch(0.25) ? 'boards' : 'dark', sv, TAB.kriz, { klid: true, par: sv });
        SAMB.vyrez(sv, ba, d.v, 0.14)(...q);
      }
    };
    na(-o, 0, D + o, () => stena(L + 2 * o));
    naStit(vs > 0 ? L + o : -o, -o, D + o, () => stena(D + 2 * o));
    kr(-o, H, L + o, H + h, -o, D + o - 0.02, dk(c, 0.7));
    q4(g, [-o, H, -o], [L + o, H, -o], [L + o, H, D + o], [-o, H, D + o], '#221c16');
    // valba a na ní stan
    valba(-o, L + o, -o, D + o, H + h, 4, { typ: 'prkna', c: sc, m: 1.7, pr: 0.6, prk: '#8a6a48', holy: true, hb: 5 });
    const x = L / 2,
      z = D / 2;
    vezik(x - 2.3, x + 2.3, z - 2.3, z + 2.3, H + h + 2, H + h + 6, c, (w, hh) => {
      zdivo('srub', 0, w, 0, hh, [], c, 1.5);
      for (const q of [0.3, 0.7])
        (pl(w * q - 0.42, 1.9, w * q + 0.42, 3.2, 0.13, lc('#120f0c'), 1, 1, 0.04, le()),
          SAMB.vyrez(sv, ba, 2, 0.12)(w * q - 0.42, 1.9, w * q + 0.42, 3.2));
      krajka(0, w, hh - 0.02, -0.34, 0.45, 0.16, sv);
    });
    stan(x, z, H + h + 6, 2.9, 7.2, 8, { typ: 'prkna', c: sc, m: 1.4 }, PI / 8);
    spice(x, H + h + 13, z, 1.6, '#b89a5a', 'kohout');
    for (const q of [3, L - 3]) komin(q, H + h + 1.4, D * 0.3, 3.6, '#8a5240', { w: 1, d: 0.8, kour: 1.4 });
  },
  /** Pastelová nástavba a plechový kužel letní urasy. */
  jakut: (d, P, H) => {
    const { L, D } = d.b,
      bi = '#d6d6cc',
      c2 = P.bc!(0, 0),
      hn = '#7a4a34',
      mo = '#35688c';
    plocha(0, L, 0, D, H, { c: bi, h: 0.9, t: dk(c2, 0.9) });
    na(0, H + 0.2, D + 0.06, () => {
      for (let x = 0.5; x < L; x += 1) kos(x, 0.24, 0.62, 0.42, 0, Math.round(x) % 2 ? hn : mo);
    });
    vezik(1.8, L - 1.8, 1.4, D - 1.4, H, H + 3, P.zed(0, 1, 0), (w, h) => {
      pl(0, h - 0.8, w, h - 0.1, 0.012, bi);
      krajka(0, w, h - 0.78, 0.4, 0.6, 0.02, hn);
      for (let q = 1; q < w - 0.8; q += 1.9) (pl(q - 0.1, 0.7, q + 1, 1.9, 0.01, bi), pl(q, 0.8, q + 0.9, 1.8, 0.02, SKLO, 0.6, 1.5, 0.1, -0.9));
    });
    kr(1.5, H + 3, L - 1.5, H + 3.22, 1.1, D - 1.1, bi);
    const x = L / 2,
      z = D / 2,
      R = 3.9,
      V = 8.6,
      n = 16,
      pas: [number, number, Cl][] = [
        [0, 0.14, bi],
        [0.14, 0.24, hn],
        [0.24, 0.42, '#c9b48a'],
        [0.42, 0.52, mo],
        [0.52, 0.7, bi],
        [0.7, 0.78, hn],
        [0.78, 0.94, '#c9b48a']
      ];
    for (const [a, b, c] of pas)
      patch(
        g,
        n,
        1,
        (u, v) => {
          const t = lp(a, b, v),
            q = R * (1 - t) ** 0.85 + 0.12,
            w = -u * TAU;
          return [x + Math.cos(w) * q, H + 3.2 + t * V, z + Math.sin(w) * q];
        },
        (_, u) => dk(c, Math.round(u * n) % 2 ? 0.88 : 1.06),
        { wrap: true, j: 0.05 }
      );
    for (let i = 0; i < n; i++) {
      const a = (-(i + 0.5) / n) * TAU,
        P2 = (t: number, da: number): V3 => {
          const q = (R * (1 - t) ** 0.85 + 0.17) * 1.005;
          return [x + Math.cos(a + da) * q, H + 3.2 + t * V, z + Math.sin(a + da) * q];
        };
      t3(g, P2(0.27, 0.13), P2(0.27, -0.13), P2(0.39, 0), i % 2 ? hn : mo);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      trub(
        [
          [x + Math.cos(a) * 0.4, H + 3.2 + V * 0.88, z + Math.sin(a) * 0.4],
          [x - Math.cos(a) * 0.55, H + 3.2 + V * 1.12, z - Math.sin(a) * 0.55]
        ],
        0.06,
        '#5d4a34',
        4
      );
    }
    teplovod(
      [
        [1, H + 0.6, D - 0.8],
        [L * 0.4, H + 0.6, D - 0.8],
        [L * 0.4, H + 1.4, D - 0.8],
        [L * 0.6, H + 1.4, D - 0.8],
        [L * 0.6, H + 0.6, D - 0.8],
        [L - 1, H + 0.6, D - 0.8]
      ],
      0.2
    );
    for (const [q, t] of [
      [2, 0.44],
      [L * 0.4, 1.22],
      [L * 0.6, 1.22],
      [L - 2, 0.44]
    ])
      kr(q - 0.14, H, q + 0.14, H + t, D - 1, D - 0.6, '#5d4a34', '#75603f');
    antena(1.2, H, 1.4, 4.4);
    antena(L - 1.2, H, 2, 3.8);
  },
  /** Maják. */
  dalny: (d, _, H) => {
    const { L, D } = d.b,
      bi = '#c9ccc6',
      mo = '#1f5f8c';
    plocha(0, L, 0, D, H, { c: '#4f8fae', h: 1, t: bi, tvar: 'vlna', deck: '#5a6466' });
    vezik(1.6, L - 1.6, 1.4, D - 2, H, H + 3, bi, w => {
      for (let q = 1.2; q < w - 0.6; q += 1.7) kajuta(q, 1.7, 0.45, mo);
      pl(0, 0.1, w, 0.6, 0.01, mo);
    });
    kr(1.3, H + 3, L - 1.3, H + 3.25, 1.1, D - 1.7, mo, '#8f9896');
    na(0, 0, D - 1.7, () => tycky(1.5, L - 1.5, H + 3.3, H + 4.15, 0, bi, 0.6));
    const x = L / 2,
      z = D * 0.42,
      y = H + 3.2;
    for (let k = 0; k < 5; k++)
      patch(
        g,
        16,
        1,
        (u, v) => {
          const t = (k + v) / 5,
            q = lp(2.5, 1.75, t),
            w = -u * TAU;
          return [x + Math.cos(w) * q, y + t * 7.4, z + Math.sin(w) * q];
        },
        k % 2 ? '#b0392c' : bi,
        { wrap: true, j: 0.03 }
      );
    for (const q of [1.4, 4.4]) na(x, y + q, z + 2.32 - q * 0.09, () => pl(-0.28, 0, 0.28, 0.85, 0, '#1a2228', 0.7, 1.4, 0.1, -0.8));
    g.at(x, y + 7.4, z, g => g.cyl(2.3, 1.9, 0.35, mo, { seg: 16, top: '#8f9896' }));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        P: V3 = [x + Math.cos(a) * 2.2, y + 7.75, z + Math.sin(a) * 2.2];
      kr(P[0] - 0.04, P[1], P[0] + 0.04, P[1] + 0.9, P[2] - 0.04, P[2] + 0.04, bi);
    }
    trub(
      Array.from({ length: 17 }, (_, i): V3 => [x + Math.cos((i / 16) * TAU) * 2.2, y + 8.65, z + Math.sin((i / 16) * TAU) * 2.2]),
      0.05,
      bi,
      3
    );
    // lucerna
    patch(
      g,
      10,
      1,
      (u, v) => [x + Math.cos(-u * TAU) * 1.25, y + 7.75 + v * 1.9, z + Math.sin(-u * TAU) * 1.25],
      (_, u) => C(zive ? (Math.round(u * 10) % 2 ? '#f0d494' : '#d8a450') : Math.round(u * 10) % 2 ? '#8a9a9c' : '#5a7078'),
      { wrap: true, e: zive ? 0.9 : -0.9 }
    );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      trub(
        [
          [x + Math.cos(a) * 1.28, y + 7.75, z + Math.sin(a) * 1.28],
          [x + Math.cos(a) * 1.28, y + 9.65, z + Math.sin(a) * 1.28]
        ],
        0.06,
        mo,
        3
      );
    }
    kopule(x, z, y + 9.65, 1.5, 1.35, mo, '#2a6f9c', { n: 14, rad: 4, q: 1, zeb: 0.03, spice: bi });
    stozar(L - 1.8, H, D - 1.6, 5.4);
    susak(3.4, H, D - 1.4, 4, 0.5 * vs);
  },
  /** Loubí dokola, tašková střecha a belveder. */
  jih: (d, P, H) => {
    const { L, D } = d.b,
      c = P.zed(0, 1, 0),
      li = d.v === 2 ? '#c9a27a' : '#ddd5c4',
      ta = '#b05a36',
      h = 3.3;
    kr(1.4, H, L - 1.4, H + h, 1.4, D - 1.4, dk(c, 0.62));
    const loub = (w: number) => {
      const n = Math.round(w / 2.2),
        W = w / n;
      kb(0, H - 0.2, w, H + 0.95, -0.3, 0.12, c, { s: true });
      kb(0, H + 0.95, w, H + 1.08, -0.34, 0.2, li);
      for (let i = 0; i <= n; i++) kb(Math.max(0, i * W - 0.22), H + 1.08, Math.min(w, i * W + 0.22), H + h, -0.35, 0.04, c, { v: true, s: false });
      for (let i = 0; i < n; i++) {
        const A = oblouk(W - 0.44, h - 1.4, 0, 6);
        cipy((i + 0.5) * W, H + 1.08, H + h, A, 0.04, c);
        lemO((i + 0.5) * W, H + 1.08, A, 0.15, 0.06, li);
      }
    };
    na(0, 0, D, () => loub(L));
    naStit(vs > 0 ? L : 0, 0, D, () => loub(D));
    q4(g, [0, H + 0.05, D], [L, H + 0.05, D], [L, H + 0.05, 0], [0, H + 0.05, 0], '#8a6a50');
    valba(0, L, 0, D, H + h, 2.9, { typ: 'taska', c: ta, pr: 0.8, prk: li, holy: true });
    altan(L / 2, D / 2, H + h + 1.5, 2.1, 3.1, c, li, { typ: 'taska', c: ta });
    spice(L / 2, H + h + 6.5, D / 2, 1.5, '#b0964e', 'kohout');
    na(0, 0, D, () => (listi(0.2, 3.4, H - 5.4, H + 1.1, 0.16, 0.8), listi(L - 2.6, L - 0.2, H - 3.4, H + 1.1, 0.16, 0.8)));
    for (const x of [3, L - 3]) komin(x, H + h + 1.2, D * 0.34, 1.9, li, { w: 0.8, hlava: ta });
  },
  /** Vyšívaný věnec, tašková valba a věžička. */
  ukraj: (d, _, H) => {
    const { L, D } = d.b,
      pt = '#d9d4c4',
      ta = '#a34d30',
      R: Record<string, Cl> = { r: '#a8262a', k: '#201c1c' },
      o = 0.45,
      h = 2.9;
    kr(-o, H, L + o, H + h, -o, D + o - 0.01, dk(pt, 0.9));
    q4(g, [-o, H, -o], [L + o, H, -o], [L + o, H, D + o], [-o, H, D + o], '#2a241d');
    const st = (w: number) => {
      kb(0, H - 0.1, w, H + 0.18, 0, 0.14, ta, { s: true });
      vysivka(0.1, H + 0.3, w - 0.2, 2.35, VZOR.ruze, R, 0.014, { px: 0.18 });
    };
    na(-o, 0, D + o, () => st(L + 2 * o));
    naStit(vs > 0 ? L + o : -o, -o, D + o, () => st(D + 2 * o));
    const T = valba(-o, L + o, -o, D + o, H + h, 4.6, { typ: 'taska', c: ta, pr: 0.6, prk: pt, holy: true, hb: 5 });
    for (const x of [3, L - 3]) vikyr(x, H + h + 0.6, D - 0.2, T, 1.6, 1.3, 0.8, { zed: pt, ram: pt, kr: { typ: 'taska', c: ta }, lem: pt });
    const x = L / 2,
      z = D / 2;
    vezik(x - 2.1, x + 2.1, z - 2.1, z + 2.1, H + h + 2.4, H + h + 7, pt, (w, hh) => {
      for (const u of [0.1, w - 0.8]) vysivka(u, 0.2, 0.7, hh - 0.6, VZOR.kriz, R, 0.012, { px: 0.115 });
      // slunečnice místo hodin
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        t3(
          g,
          [w / 2 + Math.cos(a - 0.24) * 0.6, 3.1 + Math.sin(a - 0.24) * 0.6, 0.02],
          [w / 2 + Math.cos(a) * 1.15, 3.1 + Math.sin(a) * 1.15, 0.02],
          [w / 2 + Math.cos(a + 0.24) * 0.6, 3.1 + Math.sin(a + 0.24) * 0.6, 0.02],
          '#d8a028',
          undefined,
          undefined,
          zive ? 0.3 : 0
        );
      }
      kruh(w / 2, 3.1, 0.68, 0.03, '#5a3820', 12, 0.68, '#3a2414');
      kb(-0.15, hh - 0.3, w + 0.15, hh, 0, 0.25, pt, { s: true });
    });
    stan(x, z, H + h + 7, 2.5, 4.6, 4, { typ: 'taska', c: ta });
    spice(x, H + h + 11.4, z, 1.3, '#b0964e', 'kohout');
  },
  /** Čtyři stupňovité štíty a štíhlá měděná špice. */
  pobalti: (d, P, H) => {
    const { L, D } = d.b,
      c = P.zed(0, 1, 0),
      li = d.v === 2 ? '#c9bfa8' : '#cfc7b4',
      ta = ['#8f4a34', '#7d3f30', '#5a5350'][(d.b.seed >>> 9) % 3],
      h = 6.6;
    const T = sedlo(0, L, 0, D, H, h, { typ: 'taska', c: ta, pr: 0.2, ps: 0, holy: true, m: 1.1 });
    naStit(vs > 0 ? L : 0, 0, D, () => {
      rimsa(0, D, H - 0.3, 0.28, 0.24, li);
      stupne(D, H, h + 0.8, c, li, 6, true);
    });
    for (const k of [0.27, 0.73]) {
      g.push().t(L * k, H, D);
      stupne2(3.6, h * 0.95, c, li);
      for (const q of [-1.1, 0, 1.1]) okno(q - 0.4, 0.6, q + 0.4, 1.8, stavOkna(d.b.ruin), '#d4cfc0', TAB.sest, { klid: true, par: li });
      kladka(0, 4.1, 0.05);
      pl(-0.5, 2.8, 0.5, 3.9, 0.075, '#3a2c20');
      g.pop();
      pricna(L * k, H, D, 3.6, h * 0.9, T, { typ: 'taska', c: ta, m: 1.1 }, false);
    }
    rimsaP(0, L, D, H - 0.3, li);
    // hranolová věž a osmiboká špice
    const x = L / 2,
      z = D / 2;
    vezik(x - 1.9, x + 1.9, z - 1.9, z + 1.9, H + h - 2.6, H + h + 3.4, c, (w, hh) => {
      for (const q of [0.3, 0.7]) {
        const A = oblouk(0.8, 2.4, 0.25, 5);
        mn(
          A.map(([a, t]): V2 => [w * q + a, 2.6 + t])
            .concat([
              [w * q + 0.4, 2.6],
              [w * q - 0.4, 2.6]
            ] as V2[])
            .reverse(),
          0.02,
          lc('#15181a'),
          0.04,
          le()
        );
        lemO(w * q, 2.6, A, 0.14, 0.04, li);
      }
      kb(-0.14, hh - 0.26, w + 0.14, hh, 0, 0.22, li, { s: true });
      kb(-0.1, 2.1, w + 0.1, 2.3, 0, 0.14, li);
    });
    const kv = '#4f7d70';
    stan(x, z, H + h + 3.4, 2, 1.5, 4, { typ: 'plech', c: kv, m: 0.8 });
    g.at(x, H + h + 4.3, z, g =>
      g.lathe(
        [
          [1.15, 0],
          [1.15, 0.9],
          [1.35, 1],
          [0.7, 2.2],
          [0.28, 5.2],
          [0, 8.4]
        ],
        kv,
        { seg: 8, ao: 0, e: -0.15 }
      )
    );
    spice(x, H + h + 12.4, z, 1, '#b0964e', 'lod');
  },
  /** Čtyři kamenné věže na nárožích a nízký stan uprostřed. */
  kavkaz: (d, P, H) => {
    const { L, D } = d.b,
      c = P.zed(0, 1, 0),
      kn = P.sokl;
    plocha(0, L, 0, D, H, { c: kn, h: 1.1, t: dk(kn, 1.15), tvar: 'cimburi', deck: '#6a5c50' });
    const x = L / 2,
      z = D / 2;
    vezik(x - 3.4, x + 3.4, z - 2.6, z + 2.6, H, H + 3.6, c, (w, h) => {
      zdivo('kvadry', 0, w, 0, h, [], c, 1.4);
      const n = Math.round(w / 1.6);
      for (let i = 0; i < n; i++) {
        const u = (w * (i + 0.5)) / n,
          A = oblouk(0.95, 2.1, 0, 6);
        mn(
          A.map(([a, q]): V2 => [u + a, 0.7 + q])
            .concat([
              [u + 0.475, 0.7],
              [u - 0.475, 0.7]
            ] as V2[])
            .reverse(),
          0.04,
          lc('#1d1a18'),
          0.04,
          le()
        );
        lemO(u, 0.7, A, 0.2, 0.08, dk(kn, 1.2));
      }
    });
    // kamenný kužel
    stan(x, z, H + 3.6, 3.3, 5.8, 8, { typ: 'taska', c: '#9a6a56', m: 1.05 }, PI / 8);
    spice(x, H + 9.1, z, 1.3, '#b0964e');
    svanska(vs > 0 ? L - 1.9 : 1.9, D - 2, H, 1.7, 7.4, c, kn, 1.7);
    svanska(vs > 0 ? 1.9 : L - 1.9, D - 2, H, 1.7, 5.6, c, kn, 1.7);
    svanska(vs > 0 ? L - 1.9 : 1.9, 2, H, 1.7, 5.6, c, kn, 1.7);
  },
  /** Velká betonová jurta a vodní nádrže. */
  kazach: (d, _, H) => {
    const { L, D } = d.b,
      be = '#cabfa4',
      ty = '#23898a',
      zl = '#c9962e';
    plocha(0, L, 0, D, H, { c: be, h: 1.2, t: ty, deck: '#8f8268' });
    const pas = (w: number) => {
      for (let i = 0, n = Math.round(w / 1.8); i < n; i++) rohy(((i + 0.5) * w) / n, H + 0.52, 0.82, 0.012, i % 2 ? ty : zl, 0.19);
    };
    na(0, 0, D + 0.06, () => pas(L));
    naStit(vs > 0 ? L + 0.06 : -0.06, 0, D, () => pas(D));
    const x = L / 2,
      z = D * 0.48,
      R = 4.3,
      n = 24;
    const P = (a: number, q: number, y: number): V3 => [x + Math.cos(a) * q, H + y, z + Math.sin(a) * q];
    for (const [y0, y1, c] of [
      [0, 0.7, dk(be, 0.85)],
      [0.7, 2.5, ty],
      [2.5, 3.2, be]
    ] as const)
      patch(g, n, 1, (u, v) => P(-u * TAU, R, lp(y0, y1, v)), c, { wrap: true, j: 0.03 });
    for (let i = 0; i < n / 2; i++) {
      const a = (-(i * 2 + 1) / n) * TAU;
      g.push()
        .t(x + Math.cos(a) * (R + 0.03), H + 1.55, z + Math.sin(a) * (R + 0.03))
        .ry(-a + PI / 2);
      i % 2 ? rohy(0, 0, 0.72, 0, be, 0.19) : (kos(0, 0, 0.9, 1.4, 0, zl), kos(0, 0, 0.42, 0.66, 0.01, ty));
      g.pop();
    }
    // kupole z klínů a šanyrak
    patch(
      g,
      n,
      5,
      (u, v) => {
        const q = Math.cos(((v * PI) / 2) * 0.86);
        return P(-u * TAU, (R + 0.35) * q, 3.2 + Math.sin(((v * PI) / 2) * 0.86) * 3.3);
      },
      (_, u, v) => (Math.round(u * n) % 4 < 2 ? dk(be, lp(0.9, 1.08, v)) : mx(ty, be, v * 0.4)),
      { wrap: true, j: 0.03 }
    );
    g.at(x, H + 6.3, z, g => g.cyl(1.1, 1.25, 0.5, zl, { seg: 14, top: '#1a1a18' }));
    sanyrak(x, H + 6.82, z, 0.95);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI;
      trub(
        [
          [x + Math.cos(a) * 1.05, H + 6.8, z + Math.sin(a) * 1.05],
          [x, H + 7.4, z],
          [x - Math.cos(a) * 1.05, H + 6.8, z - Math.sin(a) * 1.05]
        ],
        0.08,
        '#8a5a34',
        4
      );
    }
    nadrz(vs > 0 ? 1.9 : L - 1.9, H + 0.05, D * 0.3, 1.3, 2.2, '#9fb0a6', { nohy: 2.2, pas: ty });
    velkyTalir(vs > 0 ? L - 1.7 : 1.7, H + 0.05, D - 1.9, 1.25);
    velkyTalir(vs > 0 ? 2 : L - 2, H + 0.05, D - 1.7, 1);
  },
  /** Velká žebrovaná kopule a čtyři nárožní věžičky. */
  asie: (d, P, H) => {
    const { L, D } = d.b,
      c = P.zed(0, 1, 0),
      bi = '#d8d0b8',
      ty = '#1f8f96',
      mo = '#1f5a94';
    plocha(0, L, 0, D, H, { c: bi, h: 1.2, t: c, tvar: 'zuby', deck: '#a88a62' });
    const kach = (w: number) => {
      const n = Math.round(w / 0.66);
      for (let i = 0; i < n; i++)
        (pl((w * i) / n, H + 0.08, (w * (i + 1)) / n, H + 0.74, 0, i % 2 ? ty : mo, 1, 1, 0.1),
          kos((w * (i + 0.5)) / n, H + 0.41, 0.46, 0.46, 0.01, i % 2 ? bi : ty));
    };
    na(0, 0, D + 0.06, () => kach(L));
    naStit(vs > 0 ? L + 0.06 : -0.06, 0, D, () => kach(D));
    const x = L / 2,
      z = D / 2,
      R = 3.7;
    kr(x - 4.3, H, x + 4.3, H + 1.4, z - 4, z + 4, c, bi);
    tambour(x, z, H + 1.4, R, 3.2, c, bi, ty, mo);
    kopule(x, z, H + 4.6, R * 1.05, R * 1.55, ty, '#2aa3a4', { n: 32, rad: 9, q: 1.35, zeb: 0.06, spice: '#c9a03a' });
    for (const a of [1, L - 1])
      for (const b of [1, D - 1]) {
        patch(
          g,
          10,
          6,
          (u, v) => {
            const w = -u * TAU;
            return [a + Math.cos(w) * 0.72, H + v * 5, b + Math.sin(w) * 0.72];
          },
          (_, u, v) =>
            (Math.round(u * 10) + Math.round(v * 6)) % 3 === 0 ? C(ty) : (Math.round(u * 10) + Math.round(v * 6)) % 3 === 1 ? C(bi) : C(c),
          { wrap: true }
        );
        g.at(a, H + 5, b, g => g.cyl(1, 0.75, 0.4, hx(bi), { seg: 10 }));
        kopule(a, b, H + 5.4, 0.8, 1.35, ty, '#2aa3a4', { n: 12, rad: 5, q: 1.4, spice: '#c9a03a' });
      }
    topcan(vs > 0 ? L - 3 : 3, H + 0.05, D - 1.6, '#8a2c34');
  }
};
const rimsaP = (x0: number, x1: number, z: number, y: number, c: Cl) => na(0, 0, z, () => rimsa(x0, x1, y, 0.28, 0.24, c));
/** Kamenný jehlan na nároží. */
function obelisk(x: number, y: number, z: number, h: number, c: Cl) {
  kr(x - 0.45, y, x + 0.45, y + h * 0.3, z - 0.45, z + 0.45, c);
  const q = 0.32,
    y0 = y + h * 0.3,
    t: V3 = [x, y + h, z];
  for (const [a, b] of [
    [
      [-q, q],
      [q, q]
    ],
    [
      [q, q],
      [q, -q]
    ],
    [
      [q, -q],
      [-q, -q]
    ],
    [
      [-q, -q],
      [-q, q]
    ]
  ])
    t3(g, [x + a[0], y0, z + a[1]], [x + b[0], y0, z + b[1]], t, dk(c, 0.9), undefined, c);
  g.at(x, y + h - 0.05, z, g => g.sph(0.14, '#b89a4a', { seg: 5, e: -0.3 }));
}
/** Příhradový stožár; sv = červená světla. */
function prihrada(x: number, z: number, y: number, h: number, w: number, c: Cl, c2: Cl, sv = true, ven = true) {
  const n = Math.round(h / 1.3),
    R = (t: number) => lp(w, 0.12, t),
    ro = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ];
  for (const [a, b] of ro)
    trub(
      [
        [x + a * w, y, z + b * w],
        [x + a * 0.12, y + h, z + b * 0.12]
      ],
      0.065,
      c,
      4
    );
  for (let k = 0; k < n; k++) {
    const t0 = k / n,
      t1 = (k + 1) / n,
      col = k % 2 ? c2 : c;
    for (let i = 0; i < 4; i++) {
      if (i === 2 || i === (vs > 0 ? 3 : 1)) continue;
      const [a, b] = [ro[i], ro[(i + 1) % 4]],
        P = (q: number[], t: number): V3 => [x + q[0] * R(t), y + h * t, z + q[1] * R(t)];
      trub([P(a, t0), P(b, t1)], 0.04, col, 3);
      trub([P(b, t0), P(a, t1)], 0.04, col, 3);
      trub([P(a, t1), P(b, t1)], 0.04, col, 3);
    }
  }
  trub(
    [
      [x, y + h, z],
      [x, y + h + 1.8, z]
    ],
    0.05,
    c2,
    4
  );
  if (sv)
    for (const q of [0.5, 1]) g.at(x, y + h * q + (q === 1 ? 1.8 : 0), z + (q === 1 ? 0 : R(q)), g => g.sph(0.17, '#a01810', { seg: 7, e: 1.1 }));
  // kotevní lana
  for (const s of [-1, 1])
    if (ven || s !== vs)
      trub(
        [
          [x, y + h * 0.8, z],
          [x + s * 5.4, y - 2.6, z + (ven ? 1.2 : -2)]
        ],
        0.022,
        '#22252a',
        3
      );
}
/** Věžák: stejné průčelí jako panelák, štít s okny a svislým pásem, nahoře koruna kraje. */
function vezak(d: Dum, P: Pod) {
  const { b } = d,
    st = b.styl ?? 'sever';
  P.stit = (W, H, fl) => {
    stitOkna(d, P, W, H, fl, [0.16, 0.84], undefined, Math.min(1.7, P.roz?.(6)[1] ?? 1.7) / 2);
    PRUH[st](d, W * 0.5 - 1.25, 2.5, FH + 0.3, H - 0.5);
  };
  // korunu má jen výjimečný dům, ostatní věže končí rovně: ať je na obzoru znát, co je dominanta
  if (b.seed % 3 === 0) P.strecha = (_, __, H) => KORUNA[st](d, P, H);
  panelovy(d, P);
}

// ═════════════ dvoupatrové domy s pavlačí ═════════════
/** Hranice dřeva u zdi, v zimě pod sněhem. */
function hranice(x0: number, x1: number, h: number, z = 0.7) {
  kb(x0, 0, x1, h, 0, z - 0.02, '#4a3826', { k: 0.8 });
  const R = 0.13;
  for (let y = R, k = 0; y < h - 0.04; y += R * 1.75, k++)
    for (let x = x0 + R + (k % 2 ? R : 0); x < x1 - R * 0.6; x += R * 2.05)
      kruh(x, y, R * r.f(0.8, 1.02), z, r.pick(['#a5845c', '#94744e', '#b3946a']), 6, R, '#7d5f3e');
  for (const x of [x0, x1]) kb(x - 0.05, 0, x + 0.05, h + 0.2, 0, z + 0.06, '#5d4830', { v: true, s: false });
  if (zima) previs(x0, x1, h + 0.04, z, 0.13);
  else kb(x0 - 0.08, h + 0.02, x1 + 0.08, h + 0.08, 0, z + 0.12, '#6d5a44');
}
/** Převrácená loďka na špalcích. */
function lodka(x: number, y: number, z: number, L: number, c: Cl, c2: Cl) {
  patch(
    g,
    10,
    5,
    (u, v) => {
      const a = (u - 0.5) * 2,
        w = 0.62 * (1 - Math.abs(a) ** 2.6),
        t = PI * (1 - v);
      return [x + a * L * 0.5, y + 0.12 + Math.sin(t) * 0.62 * (1 - 0.35 * a * a), z - Math.cos(t) * -w];
    },
    (_, u, v) => dk(v > 0.4 && v < 0.62 ? c2 : c, 0.85 + 0.25 * Math.sin(v * PI) + 0.05 * Math.sin(u * 20)),
    { both: true, j: 0.06 }
  );
}
/** Ploché schodiště zboku po štítu do patra a dvířka na pavlač. */
function schodyStit(W: number, c: Cl) {
  venkovni(W, 2, c, dk(c, 0.75));
  const x = W * 0.86 - 0.35;
  pl(x - 0.5, FH, x + 0.5, FH + 2.05, 0.02, '#4a3626', 0.8, 1);
  for (const k of [-0.42, 0, 0.42]) pl(x + k - 0.04, FH, x + k + 0.04, FH + 2.05, 0.03, '#6d5238');
}
/** Nárožní a mezisekční lišty přes obě patra. */
const listy = (d: Dum, s: number, tw: number, c: Cl, w = 0.3) => {
  for (const x of kraje2(d, s, tw, w / 2)) kb(x - w / 2, 0, x + w / 2, FH, 0, 0.12, c, { v: true });
};
const DRE: Record<string, (d: Dum) => Pod> = {
  sever: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#ccd1cf',
      c = ['#a2492f', '#c08a3e', '#2f7f82'][v],
      st = ['#3f6f78', '#7a3f30', '#8a5a34'][v];
    const P: Pod = {
      mat: 'prkna',
      matS: 'prkna',
      m: 1.15,
      zed: (_, __, i) => (i === 1 ? dk(c, 1.08) : c),
      sokl: dk(c, 0.92),
      ram: bi,
      tab: 'kriz',
      okno: [0.86, 2.2],
      roz: w => (w >= 6 ? [2, 1.45] : [1, 1.5]),
      samb: SAMB.pruh(bi, 0.18),
      par: bi,
      balk: BALK.sklo,
      kam: 'okno',
      bram: bi,
      bc: (s, f) => ['#c79a48', '#2f7f82', '#a2492f'][(s + f + v + 1) % 3],
      kde: (s, _, k) => (k + s) % 2 === 0 || v === 1,
      co: ['lyze', 'bedny', 'drevo', 'ryby'],
      sch: 'okno',
      vchod: 'tambur',
      vo: { c: '#7a5a3a', c2: '#c3b48e', dv: '#4a2c22' },
      patro: (s, f, tw) => {
        listy(d, s, tw, bi, 0.36);
        if (f) (kb(0, -0.14, tw, 0.14, 0, 0.14, bi, { s: vs > 0 }), krajka(0, tw, FH - 0.02, -0.3, 0.5, 0.06, bi));
        else pl(0, 0, tw, 0.5, 0.045, '#6d6a62');
      },
      navic: () => {
        d.W.forEach((w, s) => hranice(d.U[s] + (s % 2 ? w - 5 : 1), d.U[s] + (s % 2 ? w - 2.2 : 3.8), r.f(1, 1.5)));
        if (v !== 1) lodka(d.U[0] + d.W[0] - 3, 0, 0.95, 3, '#8a4a32', bi);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.26, 0.74]);
        if (fl > 1) kb(0, FH - 0.14, W, FH + 0.14, 0, 0.14, bi, { s: vs > 0 });
        for (const x of [0.18, W - 0.18]) kb(x - 0.18, 0, x + 0.18, H, 0, 0.12, bi, { v: true });
        hranice(W * 0.36, W * 0.66, 1.5);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 3.7,
          K = kryt(b, 'plech', st, 1.1),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.3, ps: 0.5, prk: bi, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('prkna', 0, D, H, h, dk(c, 1.12), 1.1);
            kb(0, H - 0.12, D, H + 0.14, 0, 0.14, bi, { s: vs > 0 });
            okno(D / 2 - 0.5, H + 0.7, D / 2 + 0.5, H + 1.8, 'dark', bi, TAB.kriz, { klid: true, par: bi, d: -0.05 });
            SAMB.pruh(bi, 0.16)(D / 2 - 0.5, H + 0.7, D / 2 + 0.5, H + 1.8);
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          pricny(x, H, D + 0.2, 2.1, 2.5, T, { typ: 'plech', c: st, m: 0.9 }, bi, undefined, () => {
            trojstit('prkna', -2.1, 2.1, 0, 2.5, dk(c, 1.12), 1.1);
            kruh(0, 0.95, 0.52, 0.06, bi, 12);
            kruh(0, 0.95, 0.36, 0.07, '#1c2830', 10, 0.36, '#101518', -0.9);
          });
          for (const k of [0.18, 0.5, 0.82])
            k === 0.5
              ? antena(d.U[s] + d.W[s] * 0.62, H + h * 0.8, D * 0.45, 2.6)
              : komin(d.U[s] + d.W[s] * k, H + h * 0.45, D * 0.36, h * 0.8, '#8a5a44', { w: 0.8, hlava: bi, kour: r.ch(0.4) ? 1 : 0 });
        }
      }
    };
    return P;
  },
  stred: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#ddd7c6',
      c = ['#c9ab62', '#8fa57e', '#c7b48e'][v],
      st = ['#5d7a66', '#7a4434', '#5f6a70'][(b.seed >>> 7) % 3];
    const P: Pod = {
      mat: 'prkna',
      matS: 'prkna',
      m: 1.15,
      zed: (_, __, i) => (i === 1 ? dk(c, 1.06) : c),
      sokl: dk(c, 0.95),
      ram: bi,
      tab: 'sest',
      okno: [0.74, 2.2],
      roz: w => (w >= 6 ? [2, 1.2] : [1, 1.3]),
      poPatrech: true,
      samb: ((f: number) => (f ? SAMB.vyrez(bi, dk(c, 0.7), v, 0.16) : SAMB.pruh(bi, 0.17))) as (f: number) => Samb,
      okn: v === 1 ? ['#4f7a5c', '#3a5a44'] : undefined,
      par: bi,
      balk: BALK.kuzelky,
      kam: 'okno',
      kde: (s, _, k) => (k + s + v) % 2 === 0,
      bc: () => bi,
      co: ['kytky', 'pradlo', 'kytky'],
      sch: 'oblouk',
      lemO: bi,
      vchod: 'portal',
      vo: { c: bi, c2: c, dv: '#5a3a28' },
      patro: (s, f, tw) => {
        listy(d, s, tw, bi, 0.42);
        rad(d, f, osy(d, s, 2.15), 0.5, bi, 'pul', { od: 0 });
        if (f)
          (kb(0, -0.15, tw, 0.15, 0, 0.18, bi, { s: vs > 0 }),
            krajka(0, tw, -0.13, -0.24, 0.4, 0.19, bi),
            rimsa(0, tw, FH - 0.24, 0.22, 0.34, bi, { zub: bi, krok: 0.5 }));
        else pl(0, 0, tw, 0.45, 0.045, '#8f8a7e');
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.2, 0.5, 0.8]);
        if (fl > 1) kb(0, FH - 0.15, W, FH + 0.15, 0, 0.18, bi, { s: vs > 0 });
        for (const x of [0.21, W - 0.21]) kb(x - 0.21, 0, x + 0.21, H, 0, 0.12, bi, { v: true });
        const q: Otvor = [W * 0.28, 0.74, W * 0.42, 2.1];
        okno(...q, 'dark', bi, TAB.sest, { klid: true, par: bi, d: -0.05 });
        SAMB.pruh(bi, 0.16)(...q);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'plech', st, 1.1),
          T = valba(x0, x1, 0, D, H + 0.05, 3.1, { ...K, pr: 0.4, prk: bi, otev: ot });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          // mezonin se sloupky a trojúhelníkovým štítem
          vezik(x - 2.7, x + 2.7, D - 4.6, D + 0.02, H - 0.05, H + 2.5, c, (w, h, S) => {
            for (let i = 0; i <= (S ? 2 : 3); i++)
              kb(((w - 0.34) * i) / (S ? 2 : 3), 0, ((w - 0.34) * i) / (S ? 2 : 3) + 0.34, h, 0, 0.12, bi, { v: true });
            for (let i = 0; i < (S ? 2 : 3); i++) {
              const u = ((w - 0.34) * (i + 0.5)) / (S ? 2 : 3) + 0.17,
                A = oblouk(0.85, 1.6, 0, 6);
              mn(
                A.map(([p, q]): V2 => [u + p, 0.45 + q])
                  .concat([
                    [u + 0.425, 0.45],
                    [u - 0.425, 0.45]
                  ] as V2[])
                  .reverse(),
                0.03,
                SKLO,
                0.1,
                -0.85
              );
              lemO(u, 0.45, A, 0.13, 0.05, bi);
            }
            kb(-0.15, h - 0.24, w + 0.15, h, 0, 0.26, bi, { s: true });
          });
          sedlo2(x, H + 2.5, D - 4.6, D + 0.02, 2.7, 1.9, { typ: 'plech', c: st, m: 0.9 }, bi, () => {
            trojstit('hladka', -2.7, 2.7, 0, 1.9, bi);
            kruh(0, 0.72, 0.42, 0.03, c, 12);
            kos(0, 0.72, 0.5, 0.5, 0.04, bi);
          });
          for (const k of [0.17, 0.83])
            komin(d.U[s] + d.W[s] * k, H + 1.4, D * 0.36, 2.4, '#8a5a44', { w: 0.8, hlava: bi, kour: r.ch(0.3) ? 0.9 : 0 });
        }
      }
    };
    return P;
  },
  povolzi: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#cfc8b8',
      ce = '#9a4430',
      A = v === 1 ? bi : ce,
      B = v === 1 ? ce : bi,
      c = ['#94744c', '#7f8a5c', '#a5825a'][v],
      ba = ['#4b8cc4', '#c9b25a', '#4f9a6c'][v],
      st = ['#4c7060', '#7c3f30', '#5c7284'][(b.seed >>> 7) % 3];
    const P: Pod = {
      mat: 'desky',
      matS: 'cihla',
      m: 1.3,
      zed: () => c,
      sokl: A,
      ram: bi,
      tab: 'sest',
      okno: [0.78, 2.16],
      roz: w => (w >= 6 ? [2, 1.2] : [1, 1.3]),
      poPatrech: true,
      samb: ((f: number) => (f ? SAMB.vyrez(bi, ba, (v + 1) % 3, 0.18) : SAMB.cihla(B, dk(B, 0.86), true))) as (f: number) => Samb,
      par: bi,
      balk: ((x0, x1) => pavlac(x0, x1, 1.15, { c: '#8a6a44', c2: bi, pole: 1.3, vzor: v, h: 2.35, co: ['koberec', 'pradlo', 'kytky'] })) as Balkon,
      kam: 'pul',
      kde: (s, _, k) => (k + s) % 2 === 0,
      sch: 'okno',
      vchod: 'kokosnik',
      vo: { c: A, c2: B, dv: '#3f5a4c' },
      patro: (s, f, tw) => {
        if (!f) {
          // bílý pás kosočtverců přes cihlové přízemí
          pl(0, 2.42, tw, 2.74, 0.02, B);
          const n = Math.round(tw / 0.56);
          for (let i = 0; i < n; i++) kos(((i + 0.5) * tw) / n, 2.58, 0.4, 0.26, 0.03, A);
          for (const x of kraje2(d, s, tw, 0.3))
            for (let k = 0; k < 6; k++) pl(x - (k % 2 ? 0.2 : 0.32), (k * FH) / 6, x + (k % 2 ? 0.2 : 0.32), ((k + 1) * FH) / 6, 0.035, B);
        } else {
          kb(0, -0.12, tw, 0.18, 0, 0.3, '#7d6248', { s: true });
          krajka(0, tw, -0.1, -0.28, 0.42, 0.31, bi);
          krajka(0, tw, FH - 0.04, -0.32, 0.42, 0.08, bi);
          listy(d, s, tw, '#7d6248', 0.36);
        }
      },
      stit: (W, H, fl) => {
        zdivo('cihla', 0, W, 0, FH, [], A, 1.4);
        const ot: Otvor[] = [0.28, 0.72].map((k): Otvor => [W * k - 0.6, FH + 0.78, W * k + 0.6, FH + 2.16]);
        if (fl > 1) {
          zdivo('desky', 0, W, FH, H, ot, c, 1.3);
          for (const q of ot) (okno(...q, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: bi }), SAMB.vyrez(bi, ba, (v + 1) % 3, 0.18)(...q));
          kb(0, FH - 0.12, W, FH + 0.18, 0, 0.3, '#7d6248', { s: true });
          krajka(0, W, FH - 0.1, -0.28, 0.42, 0.31, bi);
        }
        vzor(0.5, 0.5, W - 1, 1.8, 0.26, 0.02, (i, j) => ((i + j) % 6 === 0 || (((i - j) % 6) + 6) % 6 === 0 ? B : null));
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 3.8,
          K = kryt(b, 'plech', st, 1.1),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.3, ps: 0.55, prk: '#8a6a44', kraj: bi, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('desky', 0, D, H, h, dk(c, 1.12), 1.3);
            kb(0, H - 0.12, D, H + 0.16, 0, 0.26, '#7d6248', { s: vs > 0 });
            okno(D / 2 - 0.45, H + 0.75, D / 2 + 0.45, H + 1.85, 'dark', bi, TAB.kriz, { klid: true, par: bi, d: -0.05 });
            SAMB.vyrez(bi, ba, 2, 0.15)(D / 2 - 0.45, H + 0.75, D / 2 + 0.45, H + 1.85);
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          na(0, 0, D + 0.3, () => {
            silueta(x, H - 0.05, kokos(2.6, 3.2), dk(c, 1.12), bi, 0.45, 0.26);
            silueta(x, H + 0.1, kokos(1.7, 2), ba, bi, 0, 0.16);
            for (let i = 0; i < 7; i++) {
              const a = PI * (0.06 + (0.88 * i) / 6);
              cara(x + Math.cos(a) * 0.35, H + 0.55 + Math.sin(a) * 0.35, x + Math.cos(a) * 1.05, H + 0.55 + Math.sin(a) * 0.95, 0.16, 0.17, bi);
            }
            kruh(x, H + 0.55, 0.34, 0.18, bi, 10);
          });
          pricna(x, H, D + 0.2, 1.4, 1.9, T, K, false);
          for (const k of [0.2, 0.8])
            komin(d.U[s] + d.W[s] * k, H + h * 0.45, D * 0.36, h * 0.8, ce, { w: 0.85, hlava: bi, pruh: bi, kour: r.ch(0.35) ? 1 : 0 });
        }
      }
    };
    return P;
  },
  ural: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#866d58', '#776552', '#946e4e'][v],
      rz = '#8a5436',
      oc = '#5a4338',
      be = '#8a867c';
    const P: Pod = {
      mat: v === 1 ? 'srub' : 'desky',
      matS: 'kamen',
      m: 1.4,
      zed: () => c,
      sokl: '#6f6a60',
      ram: '#9a9282',
      tab: 'kriz',
      okno: [0.8, 2.12],
      roz: w => (w >= 6 ? [2, 1.3] : [1, 1.4]),
      samb: SAMB.ocel(rz, c),
      par: be,
      balk: BALK.zelezo,
      kam: 'okno',
      bc: () => rz,
      bc2: oc,
      kde: (s, _, k) => (k + s) % 2 === 0,
      co: ['bedny', 'sud', 'drevo', 'pradlo'],
      sch: 'okno',
      vchod: 'ocel',
      vo: { c: oc, c2: '#a8542a', dv: '#4a3a30' },
      patro: (s, f, tw) => {
        if (f) (kb(0, -0.16, tw, 0.16, 0, 0.2, dk(oc, 1.1), { s: vs > 0 }), stekance(0, tw, FH, 4, '#3f2a20', 1.6));
        listy(d, s, tw, f ? oc : be, 0.4);
      },
      navic: () => {
        // rezavé potrubí podél zdi se smyčkou nad vchodem
        d.W.forEach((w, s) => {
          const U = d.U[s],
            e = osa(d, s);
          trub(
            [
              [U + 0.2, 2.75, 0.4],
              [e - 1.9, 2.75, 0.4],
              [e - 1.9, 3.7, 0.4],
              [e + 1.9, 3.7, 0.4],
              [e + 1.9, 2.75, 0.4],
              [U + w - 0.2, 2.75, 0.4]
            ],
            0.19,
            rz,
            6
          );
          for (let x = 1.6; x < w - 1; x += 2.6)
            if (Math.abs(U + x - e) > 2.4)
              trub(
                [
                  [U + x, 2.75, 0.4],
                  [U + x + 0.18, 2.75, 0.4]
                ],
                0.27,
                '#3f2a20',
                6
              );
        });
        hranice(1.2, 4, 1.1, 0.75);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.5]);
        // přístavek na uhlí
        kb(W * 0.08, 0, W * 0.4, 1.8, 0, 1.4, dk(c, 0.9), { v: true });
        for (let x = W * 0.08; x < W * 0.4 - 0.1; x += 0.36) pl(x + 0.02, 0, x + 0.3, 1.8, 1.41, dk(c, r.f(0.85, 1.15)));
        q4(g, [W * 0.06, 1.75, 1.6], [W * 0.42, 1.75, 1.6], [W * 0.42, 2.35, 0], [W * 0.06, 2.35, 0], '#6d4a38');
        for (const x of [0.2, W - 0.2]) kb(x - 0.2, 0, x + 0.2, H, 0, 0.12, oc, { v: true });
        trub(
          [
            [W * 0.86, 0.2, 0.3],
            [W * 0.86, H + 1.4, 0.3]
          ],
          0.2,
          '#8f8a7c',
          6
        );
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 3.4,
          K = kryt(b, 'plech', '#74503c', 1.05),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, der: Math.max(K.der ?? 0, 0.1), pr: 0.3, ps: 0.35, prk: oc, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('desky', 0, D, H, h, dk(c, 1.15), 1.5);
            kb(0, H - 0.12, D, H + 0.14, 0, 0.18, oc, { s: vs > 0 });
            pl(D / 2 - 0.6, H + 0.5, D / 2 + 0.6, H + 1.7, 0.05, '#1a1a19');
            for (let i = 0; i < 5; i++) pl(D / 2 - 0.6, H + 0.56 + i * 0.23, D / 2 + 0.6, H + 0.67 + i * 0.23, 0.06, '#6d6458');
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          vikyr(x, H + 0.4, D - 0.35, T, 1.9, 1.3, 0.75, { zed: c, ram: '#9a9282', kr: { typ: 'plech', c: '#74503c' }, lem: oc, tvar: 'pult' });
          for (const k of [0.2, 0.8])
            komin(d.U[s] + d.W[s] * k, H + h * 0.42, D * 0.34, h * 0.7 + 1, '#5f3f34', { w: 1, d: 0.8, hlava: '#4a453e', kour: r.ch(0.4) ? 1.1 : 0 });
          for (const k of [0.34, 0.66]) hlavice(d.U[s] + d.W[s] * k, H + h * 0.5, D * 0.68, 1.7, '#6d5a4a');
        }
      }
    };
    return P;
  },
  zsibir: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#c2c1b4', '#cbbf9c', '#b5c0c2'][v],
      mo = ['#3576b2', '#2f7a8a', '#3a5f9a'][v],
      or = '#dc7428',
      bi = '#d3d5cf';
    const P: Pod = {
      mat: 'desky',
      m: 1.4,
      zed: (_, __, i) => (i === 1 ? or : mo),
      sokl: c,
      ram: bi,
      tab: 'troj',
      okno: [0.86, 2.18],
      roz: w => (w >= 6 ? [2, 1.6] : [1, 1.7]),
      samb: SAMB.pruh(bi, 0.14),
      par: bi,
      balk: BALK.pruh,
      kam: 'pul',
      bc: () => bi,
      bc2: or,
      kde: () => true,
      co: ['lyze', 'pradlo', 'bedny', 'antena'],
      sch: 'okno',
      vchod: 'markyza',
      vo: { c: bi, c2: or, dv: '#33566e' },
      patro: (s, f, tw) => {
        if (f) (kb(0, -0.14, tw, 0.14, 0, 0.14, bi, { s: vs > 0 }), kb(0, FH - 0.2, tw, FH, 0, 0.2, bi, { s: true }));
        else pl(0, 0, tw, 0.5, 0.012, '#5a6a70');
        listy(d, s, tw, bi, 0.26);
      },
      navic: () => {
        // žlutá plynová trubka na sloupcích, nad vchodem obchvat
        d.W.forEach((w, s) => {
          const U = d.U[s],
            e = osa(d, s),
            z = 1.25;
          trub(
            [
              [U, 2.2, z],
              [e - 2.4, 2.2, z],
              [e - 2.4, 3.5, z],
              [e + 2.4, 3.5, z],
              [e + 2.4, 2.2, z],
              [U + w, 2.2, z]
            ],
            0.17,
            '#e0b02a',
            6
          );
          kb(U + 2.4, 1.95, U + 2.9, 2.45, z - 0.25, z + 0.25, or, { s: false });
          for (const x of [1.4, w - 1.4])
            trub(
              [
                [U + x, 0, z],
                [U + x, 2.2, z]
              ],
              0.06,
              '#8a8d8c',
              4
            );
        });
      },
      stit: (W, H, fl) => {
        const ot: Otvor[] = [];
        for (let f = 0; f < fl; f++) for (const k of [0.27, 0.73]) ot.push([W * k - 0.75, f * FH + 0.86, W * k + 0.75, f * FH + 2.18]);
        stitPanel(W, 1, b.ruin, () => c, null, c, 1, ot);
        if (fl > 1) zdivo('desky', 0, W, FH, H, ot, mo, 1.4);
        for (const q of ot) (okno(...q, stavOkna(b.ruin), bi, TAB.troj, { klid: true, par: bi }), SAMB.pruh(bi, 0.14)(...q));
        kb(0, FH - 0.14, W, FH + 0.14, 0, 0.14, bi, { s: vs > 0 });
        pl(W * 0.44, FH, W * 0.56, H, 0.05, or);
        pl(0, 0, W, 0.5, 0.012, '#5a6a70');
        trub(
          [
            [W * 0.94, 2.2, 0.35],
            [W * 0.94, H + 0.4, 0.35]
          ],
          0.11,
          '#cfa52e',
          6
        );
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 3,
          K = kryt(b, 'eternit', '#8a8d8c', 1.1),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.35, ps: 0.5, prk: bi, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('desky', 0, D, H, h, or, 1.4);
            for (let k = 0; k < 6; k++) {
              const a = (k * PI) / 3;
              cara(
                D / 2 + Math.cos(a) * 0.95,
                H + 1.15 + Math.sin(a) * 0.95,
                D / 2 + Math.cos(a + PI / 3) * 0.95,
                H + 1.15 + Math.sin(a + PI / 3) * 0.95,
                0.22,
                0.06,
                bi
              );
            }
            kruh(D / 2, H + 1.15, 0.45, 0.06, mo, 6);
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          vezik(x - 1.7, x + 1.7, D - 3.2, D + 0.25, H - 0.1, H + 2.3, mo, (w, hh, S) => {
            if (S) return;
            pl(0.25, 0.2, w - 0.25, hh - 0.4, 0.01, '#4a6b74', 0.8, 1.35, 0.1, -0.8);
            for (let i = 0; i <= 4; i++) pl(lp(0.25, w - 0.25, i / 4) - 0.05, 0.2, lp(0.25, w - 0.25, i / 4) + 0.05, hh - 0.4, 0.02, '#a9b3ae');
            for (let y = 0.2; y < hh - 0.3; y += 0.5) pl(0.25, y - 0.05, w - 0.25, y + 0.05, 0.022, '#a9b3ae');
          });
          kr(x - 2, H + 2.3, x + 2, H + 2.52, D - 3.5, D + 0.6, or, '#8a8d8c');
          velkyTalir(x + 4.6, H + h * 0.52, D * 0.74, 0.95);
          for (const k of [0.2, 0.86])
            komin(d.U[s] + d.W[s] * k, H + h * 0.42, D * 0.36, h * 0.9, '#8f8a7c', { w: 0.8, hlava: or, kour: r.ch(0.35) ? 0.9 : 0 });
        }
        void T;
      }
    };
    return P;
  },
  vsibir: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#a07c58', '#94805f', '#ab8560'][(b.seed >>> 6) % 3],
      ba = SIBIR[v],
      sv = '#cdc5ae',
      sc = STARA[(b.seed >>> 8) % 3],
      samb = SAMB.vyrez(sv, ba, v, 0.2);
    const P: Pod = {
      mat: 'srub',
      matS: 'srub',
      m: 1.15,
      zed: (_, __, i) => (i === 1 ? dk(c, 0.92) : c),
      sokl: dk(c, 0.86),
      ram: sv,
      tab: 'sest',
      okno: [0.82, 2.14],
      roz: w => (w >= 6 ? [2, 1.15] : [1, 1.25]),
      samb,
      okn: [ba, dk(ba, 0.7)],
      par: sv,
      balk: null,
      sch: 'okno',
      vchod: 'krylecko',
      vo: { c: '#7a5c3e', c2: ba, dv: '#4a3626' },
      patro: (s, f, tw) => {
        if (f) {
          // pavlač přes celé průčelí, někdy jen půl
          const a = v === 2 && !s ? tw * 0.38 : 0,
            e = v === 1 && s === d.W.length - 1 ? tw * 0.62 : tw;
          pavlac(a, e, 1.2, { c: '#8a6845', c2: ba, pole: 1.6, vzor: v, h: 2.36, co: ['drevo', 'pradlo', 'lyze', 'koberec'] });
          krajka(a, e, -0.13, -0.3, 0.46, 1.22, sv);
        }
        for (const x of kraje2(d, s, tw, 0.18)) kb(x - 0.2, 0, x + 0.2, FH, 0, 0.24, dk(c, 0.85), { v: true });
      },
      navic: () => d.W.forEach((w, s) => hranice(d.U[s] + (s % 2 ? 0.6 : w - 4), d.U[s] + (s % 2 ? 3.6 : w - 0.8), r.f(1, 1.4), 0.8)),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.28, 0.72]);
        for (const x of [0.13, W - 0.13]) for (let y = 0.05; y < H; y += 0.28 * 1.15) kruh(x, y + 0.16, 0.16, 0.13, '#a5845c', 6, 0.16, '#7a5a3a');
        kb(0, FH - 0.14, W, FH + 0.12, 0, 0.2, '#7d6248', { s: vs > 0 });
        krajka(0, W, FH - 0.12, -0.28, 0.44, 0.21, sv);
        hranice(W * 0.4, W * 0.62, 1.7, 0.75);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 5.2,
          K = kryt(b, 'prkna', sc, 1.5),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.32, ps: 0.8, prk: '#8a6a48', kraj: sv, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('desky', 0, D, H, h, '#80694c', 1.3);
            kb(-0.2, H - 0.12, D + 0.2, H + 0.16, 0, 0.26, '#8a6a48', { s: vs > 0 });
            krajka(0, D, H - 0.1, -0.3, 0.44, 0.27, sv);
            const m = D / 2;
            okno(m - 0.55, H + 0.8, m + 0.55, H + 2, 'dark', sv, TAB.kriz, { klid: true, par: sv, d: -0.05 });
            samb(m - 0.55, H + 0.8, m + 0.55, H + 2);
            for (let i = 0; i < 9; i++) {
              const a = PI * (0.05 + (0.9 * i) / 8);
              cara(
                m + Math.cos(a) * 0.4,
                H + 2.7 + Math.sin(a) * 0.36,
                m + Math.cos(a) * 1.05,
                H + 2.7 + Math.sin(a) * 0.95,
                0.15,
                0.06,
                i % 2 ? sv : ba
              );
            }
            kruh(m, H + 2.7, 0.36, 0.07, sv, 10);
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          pricny(x, H, D + 0.3, 2.3, 3.3, T, { typ: 'prkna', c: sc, m: 1.3 }, '#8a6a48', sv, () => {
            trojstit('desky', -2.3, 2.3, 0, 3.3, '#80694c', 1.2);
            okno(-0.5, 0.45, 0.5, 1.55, 'dark', sv, TAB.kriz, { klid: true, par: sv, d: -0.05 });
            SAMB.vyrez(sv, ba, 2, 0.14)(-0.5, 0.45, 0.5, 1.55);
          });
          for (const k of [0.2, 0.8])
            komin(d.U[s] + d.W[s] * k, H + h * 0.42, D * 0.34, h * 0.78, '#8a5240', { w: 0.95, d: 0.8, kour: r.ch(0.55) ? 1.2 : 0 });
        }
        for (const x of [x0 - 0.6, x1 + 0.6]) konik(x, H + h + 0.1, D / 2, '#8a6a48');
      }
    };
    return P;
  },
  jakut: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#6f9cb8', '#c98a86', '#d0a552'][v],
      bi = '#d6d6cc',
      hn = '#7a4a34',
      mo = v === 0 ? '#c98a3e' : '#35688c';
    const pasek = (L: number, y: number, z: number) => {
      const n = Math.round(L / 0.7);
      pl(0, y - 0.3, L, y + 0.3, z, bi);
      for (let i = 0; i < n; i++)
        t3(
          g,
          [((i + 0.06) * L) / n, y - 0.24, z + 0.012],
          [((i + 0.94) * L) / n, y - 0.24, z + 0.012],
          [((i + 0.5) * L) / n, y + 0.24, z + 0.012],
          i % 2 ? hn : mo
        );
    };
    const P: Pod = {
      mat: 'srub',
      matS: 'srub',
      m: 1.2,
      zed: (_, __, i) => (i === 1 ? dk(c, 1.06) : c),
      sokl: dk(c, 0.92),
      ram: bi,
      tab: 'tri',
      okno: [0.88, 2.14],
      roz: w => (w >= 6 ? [2, 1.2] : [1, 1.3]),
      samb: SAMB.pruh(bi, 0.22),
      par: bi,
      balk: BALK.panel,
      kam: 'pul',
      bc: (s, f) => ((s + f) % 2 ? hn : bi),
      kde: () => true,
      co: ['ryby', 'ryby', 'bedny', 'lyze'],
      sch: 'okno',
      vchod: 'tambur',
      vo: { c: '#7d5a3a', c2: '#cbb68c', dv: '#5a3426' },
      patro: (s, f, tw) => {
        if (f) pasek(tw, -0.05, 0.13);
        for (const x of kraje2(d, s, tw, 0.24)) kb(x - 0.24, 0, x + 0.24, FH, 0, 0.26, bi, { v: true });
      },
      navic: () => {
        const y = -(b.y0 ?? 0);
        d.W.forEach((w, s) => {
          const e = osa(d, s);
          teplovod(
            [
              [d.U[s], y + 0.5, 0.7],
              [e - 2.6, y + 0.5, 0.7],
              [e - 2.6, y + 0.1, 0.7]
            ],
            0.2
          );
          teplovod(
            [
              [e + 2.6, y + 0.1, 0.7],
              [e + 2.6, y + 0.5, 0.7],
              [d.U[s] + w, y + 0.5, 0.7]
            ],
            0.2
          );
        });
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.27, 0.73]);
        if (fl > 1) pasek(W, FH - 0.05, 0.13);
        for (const x of [0.14, W - 0.14]) for (let y = 0.05; y < H; y += 0.34) kruh(x, y + 0.17, 0.17, 0.13, '#a5845c', 6, 0.17, '#7a5a3a');
        lyra(W / 2, FH + 1.35, 1.5, 0.14, bi);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 2.7,
          K = kryt(b, 'plech', ['#8a5240', '#3f6f86', '#5a7a5c'][v], 1.1),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.35, ps: 0.6, prk: bi, kraj: hn, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('desky', 0, D, H, h, mx(c, bi, 0.3), 1.2);
            pasek(D, H + 0.1, 0.05);
            kruh(D / 2, H + 1.35, 0.62, 0.06, hn, 14);
            kruh(D / 2, H + 1.35, 0.44, 0.07, bi, 14);
            for (let i = 0; i < 8; i++)
              cara(D / 2, H + 1.35, D / 2 + Math.cos((i * PI) / 4) * 0.44, H + 1.35 + Math.sin((i * PI) / 4) * 0.44, 0.09, 0.08, mo);
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          pricny(x, H, D + 0.3, 2.2, 1.9, T, { ...K, der: 0, plachta: undefined }, bi, hn, () => {
            trojstit('desky', -2.2, 2.2, 0, 1.9, mx(c, bi, 0.3), 1.2);
            lyra(0, 0.8, 1.05, 0.06, hn);
          });
          // zkřížené tyče na hřebeni
          for (const k of [0.5])
            for (const q of [-1, 1])
              nos(g, [d.U[s] + d.W[s] * k - q * 0.5, H + h - 0.1, D / 2], [d.U[s] + d.W[s] * k + q * 0.6, H + h + 1.5, D / 2], 0.12, 0.12, '#8a6a48');
          for (const k of [0.2, 0.8])
            komin(d.U[s] + d.W[s] * k, H + h * 0.42, D * 0.34, h * 0.9, '#8a5a44', { w: 0.85, hlava: bi, kour: r.ch(0.6) ? 1.1 : 0 });
          antena(d.U[s] + d.W[s] * 0.36, H + h * 0.8, D * 0.45, 2.8);
        }
      }
    };
    return P;
  }
};
/** Krátké sedlo s hřebenem kolmo na průčelí nad věžičkou: z0 vzadu, z1 vpředu, f kreslí štít. */
function sedlo2(x: number, y: number, z0: number, z1: number, w: number, h: number, k: KR, pk: Cl, f: () => void, o = 0.35) {
  const t = h / w,
    ey = y - o * t,
    zf = z1 + 0.35,
    A: V3 = [x - w - o, ey, zf],
    B: V3 = [x + w + o, ey, zf],
    P: V3 = [x, y + h, zf],
    Q: V3 = [x, y + h, z0 - 0.2],
    a: V3 = [x - w - o, ey, z0 - 0.2],
    e: V3 = [x + w + o, ey, z0 - 0.2];
  krytina(B, e, Q, P, k);
  krytina(a, A, P, Q, k);
  q4(g, a, Q, P, A, '#2a241d');
  q4(g, P, Q, e, B, '#2a241d');
  t3(g, e, a, Q, dk(pk, 0.7));
  trub([Q, P], 0.09, pk, 4);
  na(0, 0, zf, () => {
    cara(A[0], ey - 0.06, x, y + h - 0.08, 0.26, 0, pk);
    cara(x, y + h - 0.08, B[0], ey - 0.06, 0.26, 0, pk);
  });
  if (zima)
    trub(
      [
        [A[0], A[1] + 0.12, A[2]],
        [P[0], P[1] + 0.12, P[2]],
        [B[0], B[1] + 0.12, B[2]]
      ],
      0.09,
      '#b9c5ce',
      4
    );
  na(x, y, z1 + 0.01, f);
}
/** Dvoupatrový dům: polopatro pod střechou, aby okap nezakryl okna, a zbytek jako u panelového domu. */
function drevak(d: Dum, P: Pod) {
  const s = P.strecha,
    Z = 0.45;
  P.strecha = (x0, x1, H, ot, s0, s1) => {
    const c = P.zed(s0, 1, 0),
      t = P.par ?? dk(c, 1.2);
    kr(x0, H - 0.02, x1, H + Z, 0, d.b.D, c, dk(c, 0.6), 0.94);
    na(0, 0, d.b.D, () => kb(x0, H - 0.05, x1, H + 0.09, 0, 0.12, t, { s: vs > 0 }));
    if (vs > 0 ? !ot[1] : !ot[0]) naStit(vs > 0 ? x1 : x0, 0, d.b.D, () => kb(0, H - 0.05, d.b.D, H + 0.09, 0, 0.12, t, { s: vs > 0 }));
    s(x0, x1, H + Z, ot, s0, s1);
  };
  panelovy(d, P);
}
Object.assign(DRE, {
  dalny: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#cfd3cd',
      mo = '#1f5f8c',
      sm = ['#4f8fae', '#5a9c9c', '#6a88a8'][v],
      rz = '#7a4426';
    const P: Pod = {
      mat: 'prkna',
      matS: 'prkna',
      m: 1.15,
      zed: (_, __, i) => (v === 1 ? (i === 1 ? bi : sm) : i === 1 ? sm : bi),
      sokl: v === 1 ? bi : sm,
      ram: v === 1 ? mo : '#dde0dc',
      tab: 'kriz',
      okno: [0.84, 2.18],
      roz: w => (w >= 6 ? [2, 1.35] : [1, 1.4]),
      samb: SAMB.pruh(mo, 0.17),
      par: '#dde0dc',
      balk: null,
      sch: 'kruh',
      lemO: mo,
      vchod: 'vlna',
      vo: { c: '#b9c0be', c2: mo, dv: '#2f5a70' },
      patro: (s, f, tw) => {
        listy(d, s, tw, mo, 0.34);
        if (f) {
          // lodní ochoz s bílým zábradlím, sítěmi a prádlem ve větru
          const e = osa(d, s) - d.U[s];
          for (const [a, q] of [
            [0.1, e - 2.3],
            [e + 2.3, tw - 0.1]
          ] as const) {
            deska(a, q, 1.15, '#8f9896', { h: 0.16 });
            tycky(a, q, 0.05, 0.98, 1.15, '#dde0dc', 0.5, 0.06);
            for (const y of [0.36, 0.66]) kb(a, y, q, y + 0.05, 1.12, 1.17, '#dde0dc', { s: false });
            for (let x = a + 0.1; x <= q; x += (q - a - 0.2) / 2)
              trub(
                [
                  [x, -0.75, 0.05],
                  [x, -0.1, 1.05]
                ],
                0.06,
                mo,
                4
              );
            veci(a + 0.2, q - 0.2, 1.05, { c: bi, st: '', co: ['vitr', 'vitr', 'ryby', 'sud', 'bedny'] } as BO, 1);
            // záchranný kruh
            const x = lp(a, q, r.f(0.3, 0.7));
            kruh(x, 0.5, 0.36, 1.2, '#c8582e', 12);
            kruh(x, 0.5, 0.2, 1.21, dk(bi, 0.6), 10);
            for (let i = 0; i < 4; i++)
              cara(
                x + Math.cos(i * 1.57 + 0.78) * 0.2,
                0.5 + Math.sin(i * 1.57 + 0.78) * 0.2,
                x + Math.cos(i * 1.57 + 0.78) * 0.36,
                0.5 + Math.sin(i * 1.57 + 0.78) * 0.36,
                0.12,
                1.215,
                '#dde0dc'
              );
          }
          vlnovka(0, tw, FH - 0.16, 0.08, 1.4, 0.13, 0.08, mo, d.U[s], 7);
          stekance(0, tw, FH - 0.3, 4, rz, 1.2);
        }
      },
      navic: () => {
        lodka(d.U[0] + 2.8, 0, 0.95, 3.2, bi, mo);
        // síť se plováky na plaňkách
        const x = b.L - 4.6;
        for (const k of [0, 2.6])
          trub(
            [
              [x + k, 0, 0.9],
              [x + k, 2, 0.5]
            ],
            0.05,
            '#7d6a50',
            4
          );
        for (let i = 0; i <= 6; i++)
          (cara(x + (i * 2.6) / 6, 0.3, x + (i * 2.6) / 6, 1.75, 0.04, 0.72, '#5a7a6a'),
            cara(x, 0.3 + i * 0.24, x + 2.6, 0.3 + i * 0.24, 0.04, 0.72, '#5a7a6a'));
        for (let i = 0; i < 6; i++) kruh(x + 0.2 + i * 0.44, 1.75, 0.13, 0.76, i % 2 ? '#c8582e' : '#dde0dc', 7);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.26, 0.74]);
        if (fl > 1) kb(0, FH - 0.12, W, FH + 0.12, 0, 0.14, mo, { s: vs > 0 });
        for (const x of [0.17, W - 0.17]) kb(x - 0.17, 0, x + 0.17, H, 0, 0.12, mo, { v: true });
        kajuta(W / 2, 1.5, 0.5, mo, 0.04);
        stekance(0.3, W - 0.3, H - 0.1, 7, rz, 1.8);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 3,
          st = v === 2 ? '#7a4a34' : mo,
          K = kryt(b, 'plech', st, 1.1),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.35, ps: 0.4, prk: bi, otev: ot });
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            trojstit('prkna', 0, D, H, h, sm, 1.1);
            kajuta(D / 2, H + 1.05, 0.55, mo, 0.05);
            vlnovka(0.6, D - 0.6, H + 0.14, 0.08, 1.3, 0.13, 0.06, bi, 0, 7);
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          // vyhlídka s kulatým oknem
          vezik(x - 1.5, x + 1.5, D - 3, D + 0.06, H - 0.1, H + 3.2, bi, (w, hh) => {
            for (const u of [0, w - 0.24]) kb(u, 0, u + 0.24, hh, 0, 0.1, mo, { v: true });
            kajuta(w / 2, 2, 0.62, mo, 0.02);
          });
          stan(x, D - 1.47, H + 3.2, 1.75, 1.5, 4, { typ: 'plech', c: st, m: 0.8 });
          spice(x, H + 4.6, D - 1.47, 0.9, bi, 'lod');
          for (const k of [0.17, 0.83])
            komin(d.U[s] + d.W[s] * k, H + h * 0.45, D * 0.36, h * 0.8, '#8a5a44', { w: 0.8, hlava: bi, kour: r.ch(0.35) ? 0.9 : 0 });
        }
        void T;
        stozar(vs > 0 ? x1 - 3 : x0 + 3, H + h * 0.8, D * 0.45, 3.6);
      }
    };
    return P;
  },
  jih: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#d3968a', '#dcc28c', '#d6d0c0'][v],
      li = v === 2 ? '#c9a27a' : '#e0d8c8',
      ok = ['#4c7a68', '#3f6f8a', '#4a7a52'][(b.seed >>> 6) % 3],
      ta = ['#b05a36', '#a04e30', '#b96a40'][(b.seed >>> 8) % 3],
      dr = '#7a5638';
    const P: Pod = {
      zed: () => c,
      sokl: dk(c, 0.95),
      ram: '#ded8c8',
      tab: 'kriz',
      okno: [0.76, 2.2],
      roz: w => (w >= 6 ? [2, 1.2] : [1, 1.25]),
      samb: SAMB.pruh(li, 0.13),
      okn: [ok, dk(ok, 0.72)],
      par: li,
      balk: null,
      sch: 'oblouk',
      lemO: li,
      vchod: 'loubi',
      vo: { c: li, c2: c, dv: ok },
      patro: (s, f, tw) => {
        if (f) {
          const e = osa(d, s) - d.U[s],
            L = (s + v) % 2 === 0;
          for (const [a, q] of L ? [[0.1, e - 2.2]] : [[e + 2.2, tw - 0.1]]) {
            pavlac(a, q, 1.25, { c: dr, c2: '#a5784c', pole: 1.6, vzor: 1, h: 2.36, co: ['kytky', 'pradlo', 'papriky', 'kytky'] });
            na(0, 0, 1.3, () => listi(a, lp(a, q, 0.55), -1.6, 2.4, 0, 0.8));
          }
          rimsa(0, tw, -0.12, 0.2, 0.18, li);
        } else {
          pl(0, 0, tw, 0.5, 0.012, dk(mx(c, '#8a6f58', 0.6), 0.9));
          // zazděné arkády
          for (const x of [1.6, tw - 1.6]) lemO(x, 0.5, oblouk(2.3, 2, 0, 8), 0.18, 0.05, li, 0.05);
        }
        if (r.ch(0.5)) oprys(r.f(1.5, tw - 1.5), f ? 0.45 : 0.9, r.f(1, 1.8), r.f(0.5, 0.8), '#a88468');
        for (const x of kraje2(d, s, tw, 0.2)) kb(x - 0.2, 0, x + 0.2, FH, 0, 0.1, li, { v: true });
      },
      navic: () => {
        // truhlíky a amfory u zdi
        d.W.forEach((w, s) => {
          for (const k of [0.18, 0.32, 0.7, 0.86])
            if (r.ch(0.7))
              g.at(d.U[s] + w * k, 0, 0.7, g =>
                g.lathe(
                  [
                    [0.16, 0],
                    [0.32, 0.3],
                    [0.34, 0.55],
                    [0.16, 0.85],
                    [0.22, 0.98]
                  ],
                  hx(r.pick(['#a8603c', '#b8784a', '#8a4a30'])),
                  { seg: 7 }
                )
              );
        });
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.42]);
        schodyStit(W, '#b5a68e');
        listi(0.1, W * 0.2, 0, H * 0.9, 0.06, 0.8);
        for (const x of [0.2, W - 0.2]) kb(x - 0.2, 0, x + 0.2, H, 0, 0.1, li, { v: true });
        oprys(W * 0.72, 1, 1.8, 0.9, '#a88468');
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const K = kryt(b, 'taska', ta, 1),
          h = 2.1;
        valba(x0, x1, 0, D, H, h, { ...K, pr: 0.45, prk: dr, otev: ot });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          altan(x, D - 1.9, H - 0.3, 1.7, 2.6, c, li, { typ: 'taska', c: ta });
          for (const k of [0.2, 0.8]) {
            const X = d.U[s] + d.W[s] * k;
            komin(X, H + 0.9, D * 0.36, 1.6, li, { w: 0.8, hlava: ta });
          }
        }
      }
    };
    return P;
  },
  ukraj: d => {
    const { b, v } = d,
      D = b.D,
      bi = '#dbd6c6',
      c = v === 1 ? '#a9bcc6' : v === 2 ? '#dccf9e' : bi,
      mo = ['#3f6f9c', '#a8322c', '#5a7a4a'][v],
      R: Record<string, Cl> = { r: '#a8262a', k: '#201c1c', z: '#c9982e' };
    const P: Pod = {
      mat: 'hlina',
      zed: () => c,
      sokl: c,
      ram: mo,
      tab: 'kriz',
      okno: [0.86, 2.14],
      roz: w => (w >= 6 ? [2, 1.15] : [1, 1.2]),
      samb: SAMB.pruh(mo, 0.15),
      okn: [mo, dk(mo, 0.7)],
      par: mo,
      balk: null,
      sch: 'okno',
      vchod: 'rusnik',
      vo: { c: '#8a6a48', c2: '#b88a4a', dv: mo },
      patro: (s, f, tw) => {
        if (f) {
          pavlac(0, tw, 1.15, { c: '#8f7048', c2: mo, pole: 1.7, vzor: v, h: 2.34, co: ['kytky', 'papriky', 'pradlo', 'koberec'] });
          na(0, 0, 1.24, () => (pl(0, -0.36, tw, 0.1, 0, bi), vysivka(0, -0.34, tw, 0.42, VZOR.kriz, R, 0.008, { px: 0.1 })));
          pl(0, FH - 0.5, tw, FH - 0.04, 0.02, bi);
          vysivka(0, FH - 0.48, tw, 0.42, VZOR.kriz, R, 0.028, { px: 0.1 });
        } else {
          pl(0, 0, tw, 0.62, 0.02, mo);
          // malované kytky mezi okny
          for (let x = 1; x < tw; x += 2.6)
            if (Math.abs(x - tw / 2) > 2)
              for (let i = 0; i < 5; i++)
                kruh(x + Math.cos(i * 1.257) * 0.16, 1.5 + Math.sin(i * 1.257) * 0.16, 0.1, 0.02, i % 2 ? '#a8262a' : '#c9982e', 6);
        }
      },
      navic: () =>
        d.W.forEach((w, s) => {
          for (let x = 0.7; x < w; x += r.f(0.6, 2.2))
            if (Math.abs(d.U[s] + x - osa(d, s)) > 2.6) slunecnicka(d.U[s] + x, r.f(0.35, 0.8), r.f(1.4, 2.2));
        }),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.26, 0.74]);
        pl(0, 0, W, 0.62, 0.02, mo);
        // rušník uprostřed štítu
        pl(W * 0.5 - 0.62, 0.9, W * 0.5 + 0.62, H - 0.2, 0.012, bi);
        vysivka(W * 0.5 - 0.55, 0.95, 1.1, H - 1.3, VZOR.ruze, R, 0.02, { px: 0.1 });
        pl(0, H - 0.5, W, H - 0.04, 0.02, bi);
        vysivka(0, H - 0.48, W, 0.42, VZOR.kriz, R, 0.028, { px: 0.1 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 4.6,
          sl = ['#b0925a', '#a08450', '#8f7a50'][(b.seed >>> 7) % 3],
          T = valba(x0, x1, 0, D, H, h, {
            typ: 'dosek',
            c: sl,
            pr: 0.42,
            prk: '#7d6440',
            otev: ot,
            hb: 2.2,
            holy: true,
            der: b.ruin > 0.35 ? b.ruin * 0.8 : 0
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          pricny(x, H, D + 0.3, 2.3, 3.1, T, { typ: 'dosek', c: sl }, '#8f7048', undefined, () => {
            trojstit('hladka', -2.3, 2.3, 0, 3.1, bi);
            vzor(-1.6, 0.15, 3.2, 2.2, 0.17, 0.012, (i, j, nx, ny) => {
              const m = (nx - 1) / 2,
                a = Math.abs(i - m);
              if (a / (m + 1) + (j + 1) / ny > 0.98) return null;
              return R[VZOR.ruze[(VZOR.ruze.length * 9 - 1 - j) % VZOR.ruze.length][Math.round(a + 6) % 13]] ?? null;
            });
          });
          for (const k of [0.2, 0.8])
            komin(d.U[s] + d.W[s] * k, H + h * 0.5, D * 0.4, h * 0.62, bi, { w: 0.85, hlava: mo, kour: r.ch(0.4) ? 0.9 : 0 });
        }
        // hnízdo na hřebeni
        const X = lp(x0, x1, 0.62);
        capi(X, H + h + 0.15, D / 2);
      }
    };
    return P;
  },
  pobalti: d => {
    const { b, v } = d,
      D = b.D,
      ka = '#a59c8a',
      tr = '#4a382a',
      vy = ['#d6cdb4', '#cfa56a', '#b8c0a8'][v],
      sk = ['#8f4634', '#a59c8a', '#9a5a44'][v],
      ta = ['#8f4a34', '#7d3f30', '#5a5350'][(b.seed >>> 9) % 3];
    const P: Pod = {
      zed: () => vy,
      sokl: sk,
      matS: v === 1 ? 'kamen' : 'cihla',
      m: 1.2,
      ram: '#dcd6c6',
      tab: 'sest',
      okno: [0.8, 2.16],
      roz: w => (w >= 6 ? [3, 1.02] : [2, 0.98]),
      samb: SAMB.pruh(tr, 0.11),
      par: ka,
      balk: null,
      sch: 'lomene',
      lemO: ka,
      vchod: 'kamenny',
      vo: { c: ka, c2: ka, dv: ['#3f5a4c', '#6a3426', '#34495c'][(b.seed >>> 6) % 3] },
      patro: (s, f, tw, R) => {
        if (f)
          hrazdeni(
            R.map(q => [q.a, q.b, q.b - q.a >= 6 ? 3 : q.type === 'schody' ? 1 : 2]),
            tw,
            tr,
            s
          );
        else {
          kb(0, FH - 0.34, tw, FH - 0.14, 0, 0.24, tr, { s: true });
          for (let x = 0.3; x < tw; x += 0.8) kb(x - 0.1, FH - 0.5, x + 0.1, FH - 0.34, 0, 0.3, dk(tr, 1.2), { s: false });
        }
        if (!f) for (const x of osy(d, s, 1.9)) lucerna(x, 2.1, 0);
      },
      navic: () => d.doors.forEach((q, i) => vyvesni(q.u + (i % 2 ? -3 : 3), 3.1)),
      stit: (W, H, fl) => {
        zdivo(P.matS!, 0, W, 0, FH, [], sk, 1.25);
        if (fl < 2) return;
        const ot: Otvor[] = [0.2, 0.5, 0.8].map((k): Otvor => [W * k - 0.5, FH + 0.8, W * k + 0.5, FH + 2.16]);
        kusy(0, W, FH, H, ot, (a, e, ya, yb) => pl(a, ya, e, yb, 0, vy));
        for (const q of ot) (okno(...q, stavOkna(b.ruin), '#dcd6c6', TAB.sest, { klid: true, par: ka }), SAMB.pruh(tr, 0.11)(...q));
        na(0, FH, 0, () =>
          hrazdeni(
            [
              [0, W * 0.35, 1],
              [W * 0.35, W * 0.65, 1],
              [W * 0.65, W, 1]
            ],
            W,
            tr,
            1
          )
        );
        okno(W * 0.4, 0.8, W * 0.6, 2, 'dark', '#dcd6c6', TAB.tri, { klid: true, par: ka, d: -0.05 });
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        const h = 6,
          K = kryt(b, 'taska', ta, 1),
          T = sedlo(x0, x1, 0, D, H, h, { ...K, pr: 0.3, ps: 0.45, prk: tr, otev: ot }),
          stitek = (w: number, hh: number) => {
            trojstit('hladka', -w, w, 0, hh, vy);
            for (let i = -2; i <= 2; i++) {
              const q = (i * w) / 2.6;
              pl(q - 0.08, 0, q + 0.08, hh * (1 - Math.abs(q) / w) - 0.05, 0.03, tr);
            }
            for (const y of [0.02, hh * 0.36, hh * 0.66]) pl(-w * (1 - y / hh) + 0.08, y, w * (1 - y / hh) - 0.08, y + 0.17, 0.036, tr);
            for (const s of [-1, 1]) cara(s * w * 0.72, 0.15, s * w * 0.36, hh * 0.36, 0.14, 0.033, tr);
            for (const q of w > 3 ? [-0.95, 0.95] : [0])
              okno(q - 0.42, hh * 0.1, q + 0.42, hh * 0.1 + 1.15, stavOkna(b.ruin), '#dcd6c6', TAB.kriz, { klid: true, par: ka, d: -0.07 });
          };
        if (vs > 0 ? !ot[1] : !ot[0])
          naStit(vs > 0 ? x1 : x0, 0, D, () => {
            g.push().t(D / 2, H, 0);
            stitek(D / 2, h);
            pl(-0.45, h * 0.42, 0.45, h * 0.42 + 1, 0.05, '#3a2c20');
            kladka(0, h * 0.72, 0);
            g.pop();
          });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          for (const [k, w, hh] of [
            [0, 3, 4.4],
            [-5.2, 1.7, 2.5],
            [5.2, 1.7, 2.5]
          ] as const)
            pricny(x + k, H, D + 0.15, w, hh, T, { typ: 'taska', c: ta }, tr, undefined, () => stitek(w, hh), 0.35);
          for (const k of [0.32, 0.68])
            komin(d.U[s] + d.W[s] * k, H + h * 0.5, D * 0.38, h * 0.66, '#8a4a38', { w: 0.95, d: 0.8, kour: r.ch(0.4) ? 1 : 0 });
        }
        spice(vs > 0 ? x1 + 0.2 : x0 - 0.2, H + h, D / 2, 1, '#4a4a44', b.seed & 32 ? 'lod' : 'kohout');
      }
    };
    return P;
  },
  kavkaz: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#d3a593', '#b89a80', '#c4a48c'][v],
      kn = ['#a97c6c', '#8a7464', '#8f6f5c'][v],
      dr = ['#3f7f84', '#8a5534', '#d2cbb8'][(b.seed >>> 6) % 3],
      d2 = ['#d2cbb8', '#c0854e', '#3f7f84'][(b.seed >>> 6) % 3],
      ta = ['#a05238', '#8f4a34', '#7d4a38'][(b.seed >>> 8) % 3];
    const P: Pod = {
      mat: 'hladka',
      zed: () => mx(c, '#d9cdb6', 0.35),
      sokl: c,
      matS: 'kvadry',
      m: 1.2,
      ram: dr,
      tab: 'kriz',
      okno: [0.66, 2.24],
      roz: w => (w >= 6 ? [2, 1.35] : [1, 1.4]),
      poPatrech: true,
      samb: ((f: number) => (f ? SAMB.pruh(dr, 0.13) : SAMB.kamen(dk(c, 1.12)))) as (f: number) => Samb,
      par: kn,
      balk: null,
      sch: 'oblouk',
      lemO: dr,
      vchod: 'klenak',
      vo: { c: dk(c, 1.12), c2: '#8a5534', dv: '#5a3424' },
      patro: (s, f, tw) => {
        if (f) {
          // tbiliská pavlač přes celý dům
          pavlac(0, tw, 1.5, {
            c: dr,
            c2: d2,
            pole: 1.45,
            vzor: (b.seed >>> 4) % 3,
            h: 2.42,
            co: ['koberec', 'papriky', 'kytky', 'pradlo', 'koberec']
          });
          krajka(0, tw, -0.13, -0.3, 0.4, 1.53, d2);
          krajka(0, tw, 2.6, 0.24, 0.5, 1.5, d2);
        }
      },
      stit: (W, H, fl) => {
        zdivo('kvadry', 0, W, 0, FH, [], c, 1.25);
        if (fl < 2) return;
        // zasklená veranda (šušabandi) v patře
        pl(0, FH, W, H, 0, mx(c, '#d9cdb6', 0.35));
        kb(0.2, FH + 0.1, W - 0.2, FH + 0.9, 0, 0.5, dr, { s: true });
        na(0, 0, 0.5, () => {
          const n = 7,
            w = (W - 0.4) / n;
          for (let i = 0; i < n; i++) {
            const x = 0.2 + i * w;
            pl(x + 0.07, FH + 0.95, x + w - 0.07, FH + 2.2, 0, SKLO, 0.7, 1.5, 0.12, -0.9);
            pl(x + 0.07, FH + 2.24, x + w - 0.07, FH + 2.6, 0, ['#a8543a', '#3f6f8a', '#c9a03a', '#4f7a5c'][i % 4], 1, 1.1, 0.05, -0.8);
            pl(x + w / 2 - 0.03, FH + 0.95, x + w / 2 + 0.03, FH + 2.2, 0.01, d2);
            kos(x + w / 2, FH + 0.5, w * 0.6, 0.5, 0.02, d2);
          }
          for (let i = 0; i <= n; i++) pl(0.2 + i * w - 0.07, FH + 0.9, 0.2 + i * w + 0.07, FH + 2.66, 0.012, dr);
          for (const y of [0.88, 2.16, 2.6]) pl(0.2, FH + y, W - 0.2, FH + y + 0.09, 0.014, dr);
        });
        kb(0.1, FH + 2.62, W - 0.1, FH + 2.78, 0, 0.62, dr, { s: true });
        bok(vs > 0 ? W - 0.2 : 0.2, FH + 0.9, FH + 2.62, 0, 0.5, dr);
        // oblouk do sklepa
        const A = oblouk(2, 1.9, 0, 8);
        mn(
          A.map(([a, q]): V2 => [W * 0.3 + a, q])
            .concat([
              [W * 0.3 + 1, 0],
              [W * 0.3 - 1, 0]
            ] as V2[])
            .reverse(),
          0.04,
          '#5a3a28'
        );
        lemO(W * 0.3, 0, A, 0.3, 0.09, kn, 0.09, dk(kn, 1.2));
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        valba(x0, x1, 0, D, H, 2.1, { ...kryt(b, 'taska', ta, 1), pr: 0.6, prk: dr, otev: ot });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          // dřevěná vyhlídka na střeše
          kr(x - 1.7, H - 0.2, x + 1.7, H + 1.5, D - 4, D - 0.6, dr, dr);
          for (const S of [0, 1]) {
            const f = () => {
              for (let i = 0; i <= 4; i++)
                kb(Math.min(3.24, (i * 3.4) / 4), H + 1.5, Math.min(3.24, (i * 3.4) / 4) + 0.16, H + 2.9, -0.16, 0, dr, { v: true, b: true });
              for (let i = 0; i < 4; i++) {
                const A = oblouk(0.68, 0.9, 0, 4);
                cipy(((i + 0.5) * 3.4) / 4 + 0.03, H + 2, H + 2.92, A, -0.03, d2);
              }
              for (let i = 0; i < 9; i++) kos(0.2 + (i * 3) / 8, H + 0.85, 0.3, 0.7, 0.012, d2);
            };
            S ? naStit(vs > 0 ? x + 1.7 : x - 1.7, D - 4, D - 0.6, f) : na(x - 1.7, 0, D - 0.6, f);
          }
          kr(x - 1.45, H + 1.5, x + 1.45, H + 2.9, D - 3.75, D - 0.85, '#1a1613');
          stan(x, D - 2.3, H + 2.92, 2.05, 1.7, 4, { typ: 'taska', c: ta });
          for (const k of [0.15, 0.85]) komin(d.U[s] + d.W[s] * k, H + 0.9, D * 0.36, 1.7, c, { w: 0.85, hlava: kn, kour: r.ch(0.3) ? 0.8 : 0 });
        }
      }
    };
    return P;
  },
  kazach: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#cdb68c', '#d6cdb2', '#c09a78'][v],
      be = '#ddd4bb',
      ty = '#23898a',
      zl = '#c9962e',
      dr = '#8a6a48';
    const P: Pod = {
      mat: 'hlina',
      zed: () => c,
      sokl: dk(c, 0.95),
      ram: ty,
      tab: 'kriz',
      okno: [0.82, 2.12],
      roz: w => (w >= 6 ? [2, 1.2] : [1, 1.25]),
      samb: SAMB.pruh(be, 0.17),
      okn: v === 1 ? [ty, dk(ty, 0.7)] : undefined,
      par: be,
      balk: null,
      sch: 'mriz',
      schC: be,
      vchod: 'rohy',
      vo: { c: be, c2: ty, dv: '#2f6f78' },
      patro: (s, f, tw) => {
        if (f) {
          const e = osa(d, s) - d.U[s];
          for (const [a, q] of [
            [0.1, e - 2.2],
            [e + 2.2, tw - 0.1]
          ] as const) {
            pavlac(a, q, 1.2, { c: ty, c2: be, pole: 1.6, vzor: 2, h: 2.3, co: ['koberec', 'talir', 'pradlo', 'koberec'] });
            // rákosové rohože proti slunci
            for (let x = a + 0.2; x < q - 1; x += 1.6)
              if (r.ch(0.4))
                q4(g, [x, 1.2, 1.32], [x + 1.2, 1.2, 1.32], [x + 1.2, 2.35, 1.24], [x, 2.35, 1.24], '#b0925a', '#b0925a', '#c9ab6c', '#c9ab6c');
          }
          pl(0, FH - 0.62, tw, FH - 0.08, 0.02, ty);
          const n = Math.round(tw / 0.8);
          for (let i = 0; i < n; i++) rohy(((i + 0.5) * tw) / n, FH - 0.38, 0.42, 0.03, i % 2 ? be : zl, 0.17);
        } else pl(0, 0, tw, 0.5, 0.02, dk(c, 0.72));
      },
      navic: () => {
        // hliněná pec a sudy s vodou
        const x = d.U[0] + 2.4;
        g.at(x, 0, 0.9, g =>
          g.lathe(
            [
              [0.85, 0],
              [0.82, 0.5],
              [0.5, 1.05],
              [0, 1.25]
            ],
            hx('#b59468'),
            { seg: 9 }
          )
        );
        na(x, 0, 1.76, () =>
          mn(
            oblouk(0.6, 0.62, 0, 4)
              .concat([
                [0.3, 0],
                [-0.3, 0]
              ] as V2[])
              .reverse(),
            0.02,
            '#1c1512'
          )
        );
        kramy(b.L - 3, 0, 0.8);
      },
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.2, 0.8]);
        pl(W * 0.36, 0.7, W * 0.64, H - 0.3, 0.014, ty);
        for (let y = 1.7, k = 0; y < H - 0.9; y += 1.5, k++) rohy(W / 2, y, 1.1, 0.03, k % 2 ? zl : be, 0.2);
        pl(0, 0, W, 0.5, 0.02, dk(c, 0.72));
        if (fl > 1) pl(0, H - 0.62, W, H - 0.08, 0.02, ty);
        talir(W * 0.86, H - 0.4, 0.5, 0.6);
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H - 0.1, { c, h: 0.6, t: be, deck: '#a58c64', kon: [!ot[0], !ot[1]] });
        nahore(d, H - 0.1, s0, s1, {
          hlavic: 1,
          anten: 1,
          navic: [(x, y, z) => topcan(x, y, z, '#8a2c34'), (x, y, z) => susak(x, y, z, 4, 0.35 * vs), (x, y, z) => velkyTalir(x, y, z, 1)],
          kolik: 2
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          jurtaStrecha(x, D * 0.42, H - 0.05, 2.2, be, ty, zl);
          nadrz(d.U[s] + (s % 2 ? 2.4 : d.W[s] - 2.4), H - 0.05, D * 0.34, 1, 1.5, '#9fb0a6', { nohy: 1.5, pas: ty });
        }
      }
    };
    return P;
  },
  asie: d => {
    const { b, v } = d,
      D = b.D,
      c = ['#c9a878', '#d4c7a4', '#b98f66'][v],
      bi = '#dcd4bc',
      ty = '#1f8f96',
      mo = '#1f5a94',
      dr = '#8a5c38';
    const P: Pod = {
      mat: 'hlina',
      zed: () => c,
      sokl: dk(c, 0.96),
      ram: ty,
      tab: 'kriz',
      okno: [0.72, 2.16],
      roz: w => (w >= 6 ? [2, 1.15] : [1, 1.2]),
      obl: v === 1 ? undefined : 0.22,
      lemO: bi,
      samb: v === 1 ? SAMB.kachle(ty, mo, 0.17) : undefined,
      par: bi,
      balk: null,
      sch: 'mriz',
      schC: bi,
      vchod: 'pestak',
      vo: { c: bi, c2: ty, dv: '#5d3c26' },
      patro: (s, f, tw) => {
        const e = osa(d, s) - d.U[s];
        if (f) {
          for (const [a, q] of [
            [0.1, e - 2.2],
            [e + 2.2, tw - 0.1]
          ] as const) {
            // ajvan: ochoz a štíhlé řezané sloupy až pod střechu
            deska(a, q, 1.3, dr, { h: 0.18, t: dk(dr, 1.2) });
            const n = 4;
            for (let i = 0; i < n; i++) {
              const p = lp(a, q, i / n) + 0.08,
                t = lp(a, q, (i + 1) / n) - 0.08;
              kb(p, 0.1, t, 0.78, 1.22, 1.28, i % 2 ? '#a5784c' : dr, { s: false });
              for (let u = 0; u < 3; u++) kos(lp(p, t, (u + 0.5) / 3), 0.44, 0.3, 0.46, 1.29, u % 2 ? ty : bi);
            }
            for (let i = 0; i <= n; i++) {
              const x = Math.min(q - 0.1, Math.max(a + 0.1, lp(a, q, i / n)));
              g.at(x, -FH, 1.2, g =>
                g.lathe(
                  [
                    [0.2, 0],
                    [0.2, 0.3],
                    [0.1, 0.42],
                    [0.15, 1],
                    [0.12, FH + 1.6],
                    [0.09, FH + 1.9],
                    [0.2, FH + 2.2],
                    [0.3, FH + 2.5]
                  ],
                  hx(dr),
                  { seg: 7 }
                )
              );
              kb(x - 0.34, 2.36, x + 0.34, 2.5, 1.04, 1.36, '#a5784c', { s: false });
            }
            kb(a - 0.1, 2.5, q + 0.1, 2.74, 1.06, 1.4, dr, { s: true });
            krajka(a, q, 2.5, -0.18, 0.4, 1.41, ty);
            veci(a + 0.3, q - 0.3, 1.1, { c: dr, st: '', co: ['koberec', 'papriky', 'koberec'] } as BO, 0.9);
          }
        } else {
          pl(0, 0, tw, 0.5, 0.02, dk(c, 0.74));
          const n = Math.round(tw / 0.36);
          for (let i = 0; i < n; i++)
            (pl((i * tw) / n, FH - 0.4, ((i + 1) * tw) / n, FH - 0.08, 0.02, i % 2 ? ty : mo, 1, 1, 0.1),
              kos(((i + 0.5) * tw) / n, FH - 0.24, 0.24, 0.24, 0.028, i % 2 ? bi : ty));
        }
      },
      navic: () => topcan(d.U[0] + d.W[0] - 2.4, 0, 2.38, '#8a2c34', true),
      stit: (W, H, fl) => {
        stitOkna(d, P, W, H, fl, [0.16, 0.84]);
        const A = oblouk(3.4, H - 1.1, 0.24, 10),
          x = W / 2;
        mn(
          A.map(([a, q]): V2 => [x + a, 0.5 + q])
            .concat([
              [x + 1.7, 0.5],
              [x - 1.7, 0.5]
            ] as V2[])
            .reverse(),
          0.03,
          mo
        );
        lemO(x, 0.5, A, 0.22, 0.08, bi, 0.08, ty);
        for (const s of [-1, 1]) pl(x + s * 1.7 - (s < 0 ? 0.22 : 0), 0.5, x + s * 1.7 + (s > 0 ? 0.22 : 0), 0.5 + A[0][1], 0.08, bi);
        for (let y = 1.2, k = 0; y < H - 1.8; y += 0.8, k++)
          for (let i = -1; i <= (k % 2 ? 0 : 1); i++) kos(x + (i + (k % 2 ? 0.5 : 0)) * 0.98, y, 0.62, 0.62, 0.04, (i + k) % 2 ? ty : '#e0b85a');
        pl(0, 0, W, 0.5, 0.02, dk(c, 0.74));
      },
      strecha: (x0, x1, H, ot, s0, s1) => {
        plocha(x0, x1, 0, D, H - 0.1, { c: bi, h: 0.7, t: c, tvar: v === 1 ? 'rovna' : 'zuby', deck: '#b0906a', kon: [!ot[0], !ot[1]] });
        nahore(d, H - 0.1, s0, s1, {
          hlavic: 0,
          anten: 1,
          navic: [(x, y, z) => topcan(x, y, z, '#8a2c34'), (x, y, z) => topcan(x, y, z, '#2f5f7a'), (x, y, z) => susak(x, y, z, 4)],
          kolik: 2
        });
        for (let s = s0; s <= s1; s++) {
          const x = osa(d, s);
          tambour(x, D * 0.4, H - 0.1, 1.8, 1.4, c, bi, ty, mo);
          kopule(x, D * 0.4, H + 1.3, 1.92, 2.7, ty, '#2aa3a4', { n: 20, q: 1.35, zeb: 0.07, spice: '#c9a03a' });
        }
      }
    };
    return P;
  }
} satisfies Record<string, (d: Dum) => Pod>);
/** Hrázdění patra: sloupky, příčle a vzpěry; R = [od, do, počet oken]. */
function hrazdeni(R: [number, number, number][], tw: number, tr: Cl, k0: number) {
  kb(0, -0.14, tw, 0.14, 0, 0.14, tr, { s: vs > 0 });
  pl(0, 0.62, tw, 0.76, 0.03, tr);
  pl(0, 2.34, tw, 2.5, 0.03, tr);
  R.forEach(([a, b, n], j) => {
    for (let i = 0; i <= n; i++) pl(lp(a, b, i / n) - 0.09, 0.1, lp(a, b, i / n) + 0.09, FH, 0.04, tr, 0.9, 1.05);
    for (let i = 0; i < n; i++) {
      const p = lp(a, b, i / n) + 0.09,
        q = lp(a, b, (i + 1) / n) - 0.09;
      if ((i + j + k0) % 3 === 0) (cara(p, 0.14, q, 0.62, 0.11, 0.026, tr), cara(p, 0.62, q, 0.14, 0.11, 0.028, tr));
      else (i + j) % 2 ? cara(p, 0.14, q, 0.62, 0.12, 0.026, tr) : cara(p, 0.62, q, 0.14, 0.12, 0.026, tr);
    }
  });
}
/** Kovaný vývěsní štít na rameni kolmo ke zdi. */
function vyvesni(x: number, y: number, typ = r.int(0, 3)) {
  trub(
    [
      [x, y, 0],
      [x, y, 1.15]
    ],
    0.045,
    '#22262a',
    4
  );
  trub(
    [
      [x, y - 0.5, 0],
      [x, y - 0.12, 0.5],
      [x, y, 0.9]
    ],
    0.035,
    '#22262a',
    4
  );
  const c = ['#7a2f28', '#2f4f5c', '#3f5a44', '#6a4a24'][typ];
  g.push()
    .t(x, y - 0.16, 0.72)
    .ry(vs * 1.1);
  kb(-0.48, -0.86, 0.48, 0, -0.04, 0.04, c, { b: true });
  for (const [a, b, e, f] of [
    [-0.48, -0.86, 0.48, -0.78],
    [-0.48, -0.08, 0.48, 0],
    [-0.48, -0.8, -0.4, 0],
    [0.4, -0.8, 0.48, 0]
  ])
    pl(a, b, e, f, 0.05, '#c9a03a');
  const z = 0.05,
    s = '#d8cfb4';
  if (typ === 0) (kruh(0, -0.44, 0.24, z, s, 10), kruh(0, -0.44, 0.13, z + 0.01, c, 8), pl(-0.07, -0.72, 0.07, -0.2, z + 0.004, s));
  else if (typ === 1)
    (mn(
      [
        [-0.3, -0.42],
        [-0.05, -0.62],
        [0.2, -0.42],
        [-0.05, -0.24]
      ],
      z,
      s
    ),
      mn(
        [
          [0.14, -0.43],
          [0.34, -0.6],
          [0.34, -0.26]
        ],
        z,
        s
      ));
  else if (typ === 2)
    (pl(-0.2, -0.68, 0.12, -0.2, z, s), pl(0.12, -0.56, 0.24, -0.48, z, s), pl(0.12, -0.36, 0.24, -0.28, z, s), pl(0.18, -0.52, 0.25, -0.3, z, s));
  else (kruh(0, -0.44, 0.27, z, s, 12), cara(-0.18, -0.44, 0.18, -0.44, 0.06, z + 0.01, c), cara(0, -0.62, 0, -0.26, 0.06, z + 0.01, c));
  g.pop();
}
/** Čapí hnízdo na hřebeni. */
function capi(x: number, y: number, z: number) {
  g.at(x, y, z, g =>
    g.lathe(
      [
        [0.4, 0],
        [0.72, 0.22],
        [0.66, 0.42],
        [0.3, 0.34]
      ],
      hx('#6d5636'),
      { seg: 9 }
    )
  );
  for (let i = 0; i < 7; i++) {
    const a = r.f(0, TAU);
    trub(
      [
        [x + Math.cos(a) * 0.4, y + 0.22, z + Math.sin(a) * 0.4],
        [x + Math.cos(a + 0.7) * 0.86, y + r.f(0.2, 0.5), z + Math.sin(a + 0.7) * 0.86]
      ],
      0.035,
      '#5a4630',
      3
    );
  }
  if (zima) return;
  // čáp: nohy, tělo, krk, zobák
  trub(
    [
      [x, y + 0.35, z],
      [x, y + 1, z]
    ],
    0.035,
    '#b0402a',
    3
  );
  g.push()
    .t(x, y + 1.18, z)
    .rz(-0.35 * vs)
    .s(1.5, 0.8, 0.8);
  g.sph(0.26, '#d8d8d2', { seg: 8 });
  g.pop();
  trub(
    [
      [x + vs * 0.3, y + 1.25, z],
      [x + vs * 0.46, y + 1.7, z],
      [x + vs * 0.52, y + 1.78, z]
    ],
    0.06,
    '#d8d8d2',
    4
  );
  trub(
    [
      [x + vs * 0.52, y + 1.76, z],
      [x + vs * 0.95, y + 1.62, z]
    ],
    0.035,
    '#b0402a',
    3
  );
  kb(x - vs * 0.5 - 0.16, y + 1.05, x - vs * 0.5 + 0.16, y + 1.24, z - 0.1, z + 0.1, '#1c1c1c');
}

// ═════════════ úzké městské domy ═════════════
// Stojí v řadě vedle sebe, proto nic nepřesahuje do stran. Sousedy odliší barva, tvar štítu a počet pater.
interface Mes {
  /** barvy průčelí */ b: Cl[];
  li: Cl;
  sokl: Cl;
  matS?: Mat;
  mat?: Mat;
  m?: number;
  ram: Cl;
  tab: string;
  okno?: [number, number];
  /** šířka okna */ ww?: number;
  obl?: number;
  lemO?: Cl;
  samb?: (c: Cl, v: number) => Samb;
  okn?: Cl[];
  par?: Cl;
  balk?: Balkon;
  kam?: Pod['kam'];
  bc?: Cl[];
  bc2?: Cl;
  kde?: (f: number, v: number) => boolean;
  co?: string[];
  sch: Pod['sch'];
  schC?: Cl;
  vchod: string;
  vo: (c: Cl, v: number) => Pod['vo'];
  /** tvary štítu a jejich výška */ stity: string[];
  h: number;
  kr: [Kryt, Cl[]];
  /** ozdoby patra; rovina průčelí, y od podlahy patra */ patro?: (d: Dum, f: number, c: Cl, li: Cl) => void;
  /** ozdoba štítu, střed x = 0 */ znak?: (d: Dum, h: number, c: Cl, typ: string) => void;
  /** co stojí na střeše: H = pata štítu, h = jeho výška */ nahore?: (d: Dum, H: number, h: number, c: Cl) => void;
  /** plochá střecha místo sedla */ ploch?: (v: number) => boolean;
  /** řádky zdiva ve štítu */ rady?: boolean;
}
const OBRYS: Record<string, (w: number, h: number) => V2[]> = {
  troj: (w, h) => [
    [w, 0],
    [w, 0.4],
    [0, h]
  ],
  nizky: (w, h) => [
    [w, 0],
    [w, 0.7],
    [0, h * 0.62]
  ],
  mans: (w, h) => [
    [w, 0],
    [w, 0.3],
    [w * 0.8, h * 0.62],
    [0, h]
  ],
  zvon: (w, h) => [
    [w, 0],
    [w, h * 0.14],
    [w * 0.84, h * 0.18],
    [w * 0.72, h * 0.32],
    [w * 0.52, h * 0.46],
    [w * 0.43, h * 0.64],
    [w * 0.42, h * 0.82],
    [w * 0.27, h * 0.95],
    [0, h]
  ],
  krk: (w, h) => [
    [w, 0],
    [w, h * 0.12],
    [w * 0.8, h * 0.14],
    [w * 0.62, h * 0.24],
    [w * 0.52, h * 0.34],
    [w * 0.5, h * 0.74],
    [w * 0.6, h * 0.76],
    [w * 0.6, h * 0.8],
    [0, h]
  ],
  vlna: (w, h) => [
    [w, 0],
    [w, h * 0.16],
    [w * 0.9, h * 0.32],
    [w * 0.7, h * 0.44],
    [w * 0.62, h * 0.66],
    [w * 0.4, h * 0.76],
    [w * 0.28, h * 0.96],
    [0, h]
  ],
  kokos: (w, h) => kokos(w, h * 0.92),
  baroko: (w, h) => baroko(w, h),
  rovny: (w, h) => [
    [w, 0],
    [w, h * 0.42],
    [w * 0.5, h * 0.42],
    [w * 0.5, h * 0.62],
    [0, h * 0.62]
  ],
  ajvan: (w, h) => [
    [w, 0],
    [w, h * 0.56],
    [0, h * 0.56]
  ],
  pila: (w, h) => [
    [w, 0],
    [w, h * 0.66],
    [w * 0.5, h * 0.3],
    [w * 0.5, h * 0.72],
    [0, h * 0.36]
  ]
};
/** Polovina šířky obrysu ve výšce y. */
const sirka = (P: V2[], y: number) => {
  for (let i = P.length - 2; i >= 0; i--)
    if (y >= P[i][1] && y <= P[i + 1][1] && P[i + 1][1] > P[i][1]) return lp(P[i][0], P[i + 1][0], (y - P[i][1]) / (P[i + 1][1] - P[i][1]));
  return 0;
};
/** Sedlová střecha s hřebenem kolmo na ulici, bez přesahu do stran. */
function stresniZ(x0: number, x1: number, z0: number, z1: number, y: number, h: number, K: KR, zad: Cl) {
  const m = (x0 + x1) / 2,
    a: V3 = [x1, y, z1],
    b: V3 = [x1, y, z0],
    c: V3 = [m, y + h, z0],
    d: V3 = [m, y + h, z1],
    e: V3 = [x0, y, z0],
    f: V3 = [x0, y, z1];
  krytina(a, b, c, d, K);
  krytina(e, f, d, c, { ...K, plachta: undefined });
  q4(g, [b[0], y - 0.1, z0], [a[0], y - 0.1, z1], [m, y + h - 0.15, z1], [m, y + h - 0.15, z0], '#241f19');
  q4(g, [f[0], y - 0.1, z1], [e[0], y - 0.1, z0], [m, y + h - 0.15, z0], [m, y + h - 0.15, z1], '#241f19');
  t3(g, b, e, c, dk(zad, 0.8));
  trub([c, d], 0.11, dk(K.c, 0.92), 4);
}
const MES: Record<string, Mes> = {
  sever: {
    b: ['#a2492f', '#c08a3e', '#2f7f82', '#3f6d92', '#cda545', '#8a9a9c'],
    li: '#d0d5d3',
    sokl: '#77736a',
    matS: 'kvadry',
    mat: 'prkna',
    m: 1.15,
    ram: '#d0d5d3',
    tab: 'kriz',
    ww: 1.35,
    samb: () => SAMB.pruh('#d0d5d3', 0.18),
    par: '#d0d5d3',
    balk: BALK.sklo,
    kam: 'okno',
    bc: ['#c79a48', '#2f7f82', '#a2492f', '#d0d5d3'],
    kde: (f, v) => v !== 2 || f === 1,
    co: ['lyze', 'bedny', 'drevo', 'ryby'],
    sch: 'okno',
    vchod: 'tambur',
    vo: () => ({ c: '#7a5a3a', c2: '#c3b48e', dv: '#4a2c22' }),
    stity: ['troj', 'mans', 'schod'],
    h: 5.4,
    kr: ['plech', ['#3f6f78', '#7a3f30', '#5a6a70']],
    rady: true,
    patro: (d, f, _, li) => {
      for (const x of [0.18, 8.82]) kb(x - 0.18, 0, x + 0.18, FH, 0, 0.13, li, { v: true });
      if (f) kb(0, -0.13, 9, 0.13, 0, 0.14, li, { s: vs > 0 });
      if (f === d.b.floors - 1) krajka(0.4, 8.6, FH - 0.02, -0.3, 0.5, 0.06, li);
    },
    znak: (_, h) => {
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4,
          R = k % 2 ? 0.24 : 0.52;
        t3(
          g,
          [Math.cos(a - 0.5) * 0.12, h * 0.66 + Math.sin(a - 0.5) * 0.12, 0.09],
          [Math.cos(a) * R, h * 0.66 + Math.sin(a) * R, 0.09],
          [Math.cos(a + 0.5) * 0.12, h * 0.66 + Math.sin(a + 0.5) * 0.12, 0.09],
          '#d0d5d3'
        );
      }
    }
  },
  stred: {
    b: ['#cdb478', '#a3b08c', '#d0a088', '#a9b9c0', '#d6c9a8', '#bf8f5a'],
    li: '#ddd7c6',
    sokl: '#a59a86',
    matS: 'kvadry',
    m: 1.5,
    ram: '#d6d0be',
    tab: 'stal',
    okno: [0.7, 2.34],
    ww: 1.25,
    samb: (_, v) => SAMB.stuk('#ddd7c6', (['troj', 'obl', 'klenak'] as const)[v]),
    par: '#ddd7c6',
    balk: BALK.kuzelky,
    kam: 'okno',
    bc: ['#ddd7c6'],
    kde: f => f === 1,
    co: ['kytky', 'pradlo'],
    sch: 'oblouk',
    lemO: '#ddd7c6',
    vchod: 'portal',
    vo: c => ({ c: '#ddd7c6', c2: c, dv: '#5a3a28' }),
    stity: ['baroko', 'nizky', 'rovny'],
    h: 5,
    kr: ['plech', ['#5d7a66', '#7a4434', '#5f6a70']],
    patro: (d, f, _, li) => {
      if (f === 1) rimsa(0, 9, -0.2, 0.28, 0.3, li);
      rad(d, f, [0.36, 4.95, 8.64], 0.5, li, d.v === 1 ? 'pul' : 'pil');
      if (f === d.b.floors - 1) rimsa(0, 9, FH - 0.42, 0.38, 0.5, li, { zub: li, krok: 0.5 });
    },
    znak: (_, h, c, typ) => {
      if (typ === 'rovny') return;
      kruh(0, h * (typ === 'nizky' ? 0.26 : 0.68), 0.5, 0.06, '#ddd7c6', 12);
      kruh(0, h * (typ === 'nizky' ? 0.26 : 0.68), 0.33, 0.07, '#1c2830', 10, 0.33, '#101518', -0.9);
      void c;
    },
    nahore: (d, H, h) => {
      if (d.v === 2)
        for (const x of [0.4, 2.4, 6.6, 8.6])
          g.at(x, H + h * (x > 2 && x < 7 ? 0.62 : 0.42) + 0.1, d.b.D - 0.15, g =>
            g.lathe(
              [
                [0.1, 0],
                [0.12, 0.12],
                [0.34, 0.42],
                [0.3, 0.6],
                [0.4, 0.72]
              ],
              hx('#ddd7c6'),
              { seg: 7 }
            )
          );
    }
  },
  povolzi: {
    b: ['#9a4430', '#cbc3b2', '#a5532f', '#c9a878', '#8a3f34'],
    li: '#d0c9b9',
    sokl: '#8f8a7c',
    matS: 'kvadry',
    mat: 'cihla',
    m: 1.3,
    ram: '#d8d2c2',
    tab: 'kriz',
    ww: 1.2,
    obl: -0.14,
    samb: c => SAMB.cihla(c === '#cbc3b2' ? '#9a4430' : '#d0c9b9', c === '#cbc3b2' ? '#84382a' : '#b8b1a0', true),
    par: '#d0c9b9',
    balk: BALK.mriz,
    kam: 'okno',
    bc: ['#26302c'],
    bc2: '#d0c9b9',
    kde: (f, v) => f === 1 + (v % 2),
    co: ['koberec', 'pradlo', 'kytky'],
    sch: 'oblouk',
    lemO: '#d0c9b9',
    vchod: 'kokosnik',
    vo: c => ({ c: c === '#cbc3b2' ? '#9a4430' : c, c2: '#d0c9b9', dv: '#3f5a4c' }),
    stity: ['kokos', 'schod', 'kokos'],
    h: 5,
    kr: ['plech', ['#4c7060', '#7c3f30', '#5c7284']],
    rady: true,
    patro: (d, f, c) => {
      const B: Cl = c === '#cbc3b2' ? '#9a4430' : '#d0c9b9';
      if (f)
        for (const x of [0.28, 5, 8.72])
          for (let k = 0; k < 6; k++) pl(x - (k % 2 ? 0.18 : 0.28), (k * FH) / 6, x + (k % 2 ? 0.18 : 0.28), ((k + 1) * FH) / 6, 0.035, B);
      if (f) {
        pl(0, -0.22, 9, 0.24, 0.02, B);
        for (let i = 0; i < 15; i++) kos((i + 0.5) * 0.6, 0.01, 0.42, 0.34, 0.03, c);
      }
      if (f === d.b.floors - 1) rimsa(0, 9, FH - 0.38, 0.34, 0.42, B, { zub: B, krok: 0.45 });
    },
    znak: (_, h, c, typ) => {
      const B: Cl = c === '#cbc3b2' ? '#9a4430' : '#d0c9b9';
      if (typ === 'kokos') {
        silueta(0, 0.05, kokos(2.9, h * 0.62), dk(c, 0.86), B, 0, 0.2);
        for (let i = 0; i < 9; i++) {
          const a = PI * (0.06 + (0.88 * i) / 8);
          cara(Math.cos(a) * 0.5, h * 0.2 + Math.sin(a) * 0.5, Math.cos(a) * 1.7, h * 0.2 + Math.sin(a) * 1.35, 0.17, 0.14, B);
        }
        kruh(0, h * 0.2, 0.48, 0.15, B, 12);
      } else for (const y of [0.5, 1.6]) for (let x = -2; x <= 2; x += 0.8) kos(x, y + 1.6, 0.5, 0.6, 0.08, B);
    }
  },
  ural: {
    b: ['#6d4236', '#7f4a38', '#5a4c46', '#84563f', '#77716a'],
    li: '#8f8a7f',
    sokl: '#66625a',
    matS: 'kvadry',
    mat: 'cihla',
    m: 1.3,
    ram: '#4a4038',
    tab: 'devet',
    okno: [0.62, 2.36],
    ww: 1.5,
    obl: -0.16,
    lemO: '#8f8a7f',
    par: '#8f8a7f',
    balk: BALK.zelezo,
    kam: 'okno',
    bc: ['#7a4a30'],
    bc2: '#5a4338',
    kde: (f, v) => (f + v) % 2 === 1,
    co: ['bedny', 'sud', 'drevo'],
    sch: 'pas',
    schC: '#8f8a7f',
    vchod: 'ocel',
    vo: () => ({ c: '#5a4338', c2: '#a8542a', dv: '#4a3a30' }),
    stity: ['schod', 'mans', 'troj'],
    h: 4.8,
    kr: ['plech', ['#6d5444', '#74503c', '#5a5550']],
    rady: true,
    patro: (d, f) => {
      const oc = '#5a4338';
      for (const x of [0.26, 5, 8.74])
        if (f) (kb(x - 0.24, 0, x + 0.24, FH, 0, 0.12, oc, { v: true }), kb(x - 0.07, 0, x + 0.07, FH, 0.12, 0.28, dk(oc, 1.3), { v: true }));
      if (f) kb(0, -0.15, 9, 0.15, 0, 0.16, dk(oc, 1.1), { s: vs > 0 });
      if (f === d.b.floors - 1) (rimsa(0, 9, FH - 0.32, 0.3, 0.32, '#8f8a7f', { zub: oc, krok: 0.45 }), stekance(0, 9, FH - 0.3, 5, '#3f2a20', 2));
    },
    znak: (_, h) => {
      kruh(0, h * 0.62, 0.55, 0.06, '#8f8a7f', 12);
      kruh(0, h * 0.62, 0.38, 0.07, '#1c2226', 10, 0.38, '#0e1214', -0.8);
    },
    nahore: (d, H, h) => {
      const { D } = d.b;
      nos(g, [4.5, H + h * 0.42, D - 0.3], [4.5, H + h * 0.42, D + 1.5], 0.2, 0.26, '#a8542a');
      trub(
        [
          [4.5, H + h * 0.4, D + 1.3],
          [4.5, H - 1.6, D + 1.3]
        ],
        0.03,
        '#2a2522',
        3
      );
      kr(4.2, H - 2.3, 4.8, H - 1.6, D + 1.05, D + 1.55, '#6d5638', '#7f6846');
      const X = vs > 0 ? 1.8 : 7.2;
      g.push().t(X, H + 0.6, D * 0.45);
      g.lathe(
        [
          [0.55, 0],
          [0.42, 5.6],
          [0.52, 5.7],
          [0.52, 6]
        ],
        '#6d4836',
        { seg: 9, ao: 0.1 }
      );
      for (const y of [2, 4]) g.at(0, y, 0, g => g.cyl(0.55, 0.56, 0.18, '#3c2a22', { seg: 9, open: true }));
      g.pop();
      sanyrak(X, H + 6.62, D * 0.45, 0.44);
      if (r.ch(0.5)) dym(X, H + 6.6, D * 0.45, 1.3);
    }
  },
  zsibir: {
    b: ['#c2c4bc', '#b4c2c8', '#cfc4a4', '#d0d2cc'],
    li: '#d3d5cf',
    sokl: '#4f6470',
    ram: '#d3d5cf',
    tab: 'tri',
    okno: [0.78, 2.28],
    ww: 1.75,
    par: '#d3d5cf',
    balk: BALK.pruh,
    kam: 'pul',
    bc: ['#d3d5cf'],
    bc2: '#dc7428',
    kde: () => true,
    co: ['lyze', 'pradlo', 'antena'],
    sch: 'luxfer',
    schC: '#3576b2',
    vchod: 'markyza',
    vo: () => ({ c: '#d3d5cf', c2: '#dc7428', dv: '#33566e' }),
    stity: ['pila', 'mans', 'ajvan'],
    h: 4.4,
    kr: ['eternit', ['#8a8d8c', '#6d7a84', '#7d5a48']],
    patro: (d, f, _, li) => {
      const mo = '#3576b2',
        or = '#dc7428';
      if (f) pl(0, 0.02, 9, 0.62, 0.012, (f + d.v) % 2 ? or : mo);
      for (const x of [0.12, 8.88]) kb(x - 0.12, 0, x + 0.12, FH, 0, 0.3, mo, { v: true });
      if (f === d.b.floors - 1) kb(0, FH - 0.32, 9, FH, 0, 0.36, li, { s: true });
    },
    znak: (d, h, _, typ) => {
      const y = typ === 'mans' ? h * 0.42 : h * 0.24;
      for (let k = 0; k < 6; k++) {
        const a = (k * PI) / 3 + PI / 6;
        cara(
          Math.cos(a) * 0.8,
          y + Math.sin(a) * 0.8,
          Math.cos(a + PI / 3) * 0.8,
          y + Math.sin(a + PI / 3) * 0.8,
          0.2,
          0.09,
          d.v % 2 ? '#3576b2' : '#dc7428'
        );
      }
      kruh(0, y, 0.36, 0.09, d.v % 2 ? '#dc7428' : '#3576b2', 6);
    },
    nahore: (d, H, h) => {
      const x = d.doors[0]?.u ?? 7;
      cervene(vs > 0 ? 8.4 : 0.6, H + (d.v === 1 ? 1 : h * 0.6), d.b.D - 0.4, 1.8);
      vezik(x - 1.5, x + 1.5, d.b.D - 3, d.b.D + 0.55, H, H + 2.6, '#3576b2', (w, hh, S) => {
        if (S) return;
        pl(0.2, 0, w - 0.2, hh - 0.4, 0.01, '#4a6b74', 0.8, 1.35, 0.1, -0.8);
        for (let i = 0; i <= 5; i++) pl(lp(0.2, w - 0.2, i / 5) - 0.05, 0, lp(0.2, w - 0.2, i / 5) + 0.05, hh - 0.4, 0.02, '#a9b3ae');
        for (let y = 0.56; y < hh - 0.4; y += 0.56) pl(0.2, y - 0.05, w - 0.2, y + 0.05, 0.022, '#a9b3ae');
      });
      kr(x - 1.75, H + 2.6, x + 1.75, H + 2.8, d.b.D - 3.2, d.b.D + 0.85, '#dc7428', '#8a8d8c');
      velkyTalir(9 - x + (x > 4.5 ? 0.6 : -0.6), H + (d.v === 1 ? 1.4 : 0.1), d.b.D * 0.4, 0.9);
    },
    ploch: v => v !== 1
  },
  vsibir: {
    b: ['#a07c58', '#94805f', '#ab8560', '#8a6a4c', '#7f8a6a'],
    li: '#cdc5ae',
    sokl: '#8a8474',
    matS: 'kamen',
    mat: 'srub',
    m: 1.2,
    ram: '#cdc5ae',
    tab: 'sest',
    okno: [0.8, 2.12],
    ww: 1.05,
    samb: (_, v) => SAMB.vyrez('#cdc5ae', SIBIR[v], v, 0.19),
    okn: SIBIR,
    par: '#cdc5ae',
    balk: ((x0, x1) => pavlac(x0, x1, 1.05, { c: '#8a6845', c2: '#cdc5ae', pole: 1.4, vzor: 0, h: 2.3, co: ['drevo', 'pradlo', 'lyze'] })) as Balkon,
    kam: 'cely',
    kde: (f, v) => f === 1 + (v % 2),
    sch: 'okno',
    vchod: 'krylecko',
    vo: (_, v) => ({ c: '#7a5c3e', c2: SIBIR[v], dv: '#4a3626' }),
    stity: ['dreveny', 'dreveny', 'dreveny'],
    h: 6,
    kr: ['prkna', STARA],
    patro: (_, f, c, li) => {
      if (f) (kb(0, -0.14, 9, 0.12, 0, 0.2, '#7d6248', { s: vs > 0 }), krajka(0, 9, -0.12, -0.28, 0.45, 0.21, li));
      if (f) for (const x of [0.14, 8.86]) for (let y = 0.05; y < FH; y += 0.336) kruh(x, y + 0.17, 0.16, 0.13, '#a5845c', 6, 0.16, '#7a5a3a');
      void c;
    }
  },
  jakut: {
    b: ['#c98a86', '#d0a552', '#6f9cb8', '#8fb0a0', '#c97a5c'],
    li: '#d9d9cf',
    sokl: '#8a7a6a',
    ram: '#d9d9cf',
    tab: 'tri',
    okno: [0.84, 2.2],
    ww: 1.25,
    samb: () => SAMB.pruh('#d9d9cf', 0.22),
    par: '#d9d9cf',
    balk: BALK.panel,
    kam: 'okno',
    bc: ['#d9d9cf', '#7a4a34', '#35688c'],
    kde: (f, v) => (f + v) % 2 === 1,
    co: ['ryby', 'ryby', 'bedny'],
    sch: 'okno',
    vchod: 'tambur',
    vo: () => ({ c: '#7d5a3a', c2: '#cbb68c', dv: '#5a3426' }),
    stity: ['troj', 'mans', 'nizky'],
    h: 5.2,
    kr: ['plech', ['#8a5240', '#3f6f86', '#5a7a5c']],
    patro: (d, f, _, li) => {
      if (f) {
        pl(0, -0.32, 9, 0.32, 0.02, li);
        for (let i = 0; i < 12; i++)
          t3(g, [i * 0.75 + 0.05, -0.26, 0.03], [i * 0.75 + 0.7, -0.26, 0.03], [i * 0.75 + 0.375, 0.26, 0.03], i % 2 ? '#7a4a34' : '#35688c');
      }
      for (const x of [0.24, 8.76]) kb(x - 0.24, 0, x + 0.24, FH, 0, 0.14, li, { v: true });
      if (f === d.b.floors - 1) rimsa(0, 9, FH - 0.28, 0.26, 0.32, li);
    },
    znak: (_, h, __, typ) => lyra(0, h * (typ === 'nizky' ? 0.26 : 0.6), typ === 'nizky' ? 1.2 : 1.5, 0.09, '#7a4a34'),
    nahore: (d, H, h) => {
      for (const q of [-1, 1])
        nos(
          g,
          [4.5 - q * 0.5, H + h * (d.v === 2 ? 0.55 : 0.9), d.b.D - 0.2],
          [4.5 + q * 0.7, H + h * (d.v === 2 ? 0.55 : 0.9) + 1.7, d.b.D - 0.2],
          0.13,
          0.13,
          '#8a6a48'
        );
      antena(6.4, H + 1.4, d.b.D * 0.4, 3.6);
    }
  },
  dalny: {
    b: ['#d3d6d0', '#4f8fae', '#5a9c9c', '#d3d6d0', '#3f6f92', '#b9c9c4'],
    li: '#dde0dc',
    sokl: '#2a4c62',
    mat: 'prkna',
    m: 1.15,
    ram: '#dde0dc',
    tab: 'kriz',
    okno: [0.78, 2.22],
    ww: 1.3,
    samb: c => SAMB.pruh(c === '#d3d6d0' ? '#1f5f8c' : '#dde0dc', 0.17),
    par: '#dde0dc',
    balk: BALK.mriz,
    kam: 'okno',
    bc: ['#1f5f8c'],
    bc2: '#dde0dc',
    kde: (f, v) => (f + v) % 2 === 1,
    co: ['vitr', 'vitr', 'ryby', 'sud'],
    sch: 'kruh',
    lemO: '#1f5f8c',
    vchod: 'vlna',
    vo: () => ({ c: '#b9c0be', c2: '#1f5f8c', dv: '#2f5a70' }),
    stity: ['vlna', 'troj', 'zvon'],
    h: 5,
    kr: ['plech', ['#1f5f8c', '#4f8fae', '#7a4a34']],
    rady: true,
    patro: (d, f, c) => {
      const L: Cl = c === '#d3d6d0' ? '#1f5f8c' : '#dde0dc';
      for (const x of [0.17, 8.83]) kb(x - 0.17, 0, x + 0.17, FH, 0, 0.12, L, { v: true });
      if (f) kb(0, -0.1, 9, 0.1, 0, 0.12, L, { s: vs > 0 });
      if (f === d.b.floors - 1) (vlnovka(0.3, 8.7, FH - 0.22, 0.1, 1.5, 0.15, 0.07, L, 0, 7), stekance(0, 9, FH - 0.3, 4, '#7a4426', 1.6));
    },
    znak: (_, h, c) => kajuta(0, h * 0.62, 0.52, c === '#1f5f8c' ? '#dde0dc' : '#1f5f8c', 0.07),
    nahore: (d, H, h) => {
      const z = d.b.D * 0.42,
        y = H + h * 0.72;
      if (d.v === 2) return stozar(4.5, H + h * 0.7, z, 3.4);
      // kapitánská vyhlídka na hřebeni
      vezik(3.4, 5.6, z - 1.1, z + 1.1, y, y + 2, '#dde0dc', w => {
        pl(0.2, 0.6, w - 0.2, 1.6, 0.01, SKLO, 0.7, 1.5, 0.1, -0.9);
        for (const x of [0.12, w / 2, w - 0.12]) pl(x - 0.06, 0.5, x + 0.06, 1.7, 0.02, '#1f5f8c');
      });
      stan(4.5, z, y + 2, 1.4, 1.1, 4, { typ: 'plech', c: '#1f5f8c', m: 0.6 });
      spice(4.5, y + 3, z, 0.8, '#dde0dc', 'lod');
    }
  },
  jih: {
    b: ['#d3968a', '#dcc28c', '#d6d0c0', '#cf8a5c', '#a9b9a0', '#d8b0a0'],
    li: '#e2dacb',
    sokl: '#b09a80',
    ram: '#e0dacb',
    tab: 'kriz',
    okno: [0.7, 2.28],
    ww: 1.15,
    samb: () => SAMB.pruh('#e2dacb', 0.13),
    okn: ['#4c7a68', '#3f6f8a', '#7a5a3a'],
    par: '#e2dacb',
    balk: BALK.reva,
    kam: 'pul',
    bc: ['#2f3b34'],
    bc2: '#e2dacb',
    kde: (f, v) => (f + v) % 2 === 1,
    co: ['kytky', 'pradlo', 'papriky'],
    sch: 'oblouk',
    lemO: '#e2dacb',
    vchod: 'loubi',
    vo: (c, v) => ({ c: '#e2dacb', c2: c, dv: ['#4c7a68', '#3f6f8a', '#7a5a3a'][v] }),
    stity: ['nizky', 'baroko', 'rovny'],
    h: 4,
    kr: ['taska', ['#b05a36', '#a04e30', '#b96a40']],
    patro: (d, f, c, li) => {
      if (f) rimsa(0, 9, -0.1, 0.18, 0.18, li);
      for (const x of [0.2, 8.8]) kb(x - 0.2, 0, x + 0.2, FH, 0, 0.1, li, { v: true });
      if (f === d.b.floors - 1) rimsa(0, 9, FH - 0.32, 0.28, 0.4, li, { zub: li, krok: 0.55 });
      if (r.ch(0.5)) oprys(r.f(1.5, 7.5), f ? 0.35 : 0.9, r.f(1, 1.8), r.f(0.4, 0.7), '#a88468');
      void c;
    },
    znak: (d, h, _, typ) => {
      if (typ === 'rovny') return;
      kruh(0, h * (typ === 'nizky' ? 0.28 : 0.66), 0.46, 0.06, '#e2dacb', 12);
      kruh(0, h * (typ === 'nizky' ? 0.28 : 0.66), 0.3, 0.07, '#1c2830', 10, 0.3, '#101518', -0.9);
      void d;
    },
    nahore: (d, H, h, c) => {
      if (d.v === 2) {
        altan(4.5, d.b.D * 0.5, H + 0.05, 2.1, 3.3, c, '#e2dacb', { typ: 'taska', c: '#b05a36' });
        pergola(vs > 0 ? 2.2 : 6.8, H + 0.05, d.b.D * 0.24, 3, 3);
      }
      na(0, 0, d.b.D, () => listi(vs > 0 ? 0.2 : 7, vs > 0 ? 2 : 8.8, 0.2, H * 0.8, 0.14, 0.7));
      void h;
    },
    ploch: v => v === 2
  },
  ukraj: {
    b: ['#dbd6c6', '#a9bcc6', '#dccf9e', '#c9a08a', '#b4c0a0'],
    li: '#e0dbcc',
    sokl: '#8f8674',
    ram: '#e0dbcc',
    tab: 'kriz',
    okno: [0.74, 2.24],
    ww: 1.2,
    samb: (_, v) => (v === 1 ? SAMB.stuk('#e0dbcc', 'obl') : SAMB.pruh('#e0dbcc', 0.16)),
    par: '#e0dbcc',
    balk: ((x0, x1, o) => {
      BALK.panel(x0, x1, { ...o, c: '#e0dbcc' });
      vysivka(x0 + 0.05, 0.14, x1 - x0 - 0.1, 0.82, VZOR.ruze, { r: '#a8262a', k: '#201c1c' }, (o.d ?? 1.1) + 0.014, { px: 0.1 });
    }) as Balkon,
    kam: 'okno',
    kde: (f, v) => (f + v) % 2 === 1,
    co: ['kytky', 'pradlo', 'papriky'],
    sch: 'oblouk',
    lemO: '#e0dbcc',
    vchod: 'rusnik',
    vo: (_, v) => ({ c: '#8a6a48', c2: '#b88a4a', dv: ['#7a3a26', '#3a5f86', '#4f6a3a'][v] }),
    stity: ['baroko', 'zvon', 'kokos'],
    h: 5.2,
    kr: ['taska', ['#a34d30', '#8f4030', '#7a4a3a']],
    patro: (d, f, _, li) => {
      const R = { r: d.v === 1 ? '#1f3a6a' : '#a8262a', k: '#201c1c' };
      for (const x of [0.12, 8.18]) (pl(x - 0.06, 0, x + 0.76, FH, 0.012, li), vysivka(x, 0, 0.7, FH, VZOR.kriz, R, 0.02, { px: 0.116 }));
      if (f === d.b.floors - 1) {
        pl(0, FH - 0.36, 9, FH, 0.02, li);
        rimsa(0, 9, FH - 0.24, 0.22, 0.34, li, { zub: li, krok: 0.5 });
      }
      if (!f)
        for (let x = 0.8; x < 8.6; x += r.f(0.7, 1.8)) if (Math.abs(x - (d.doors[0]?.u ?? 7)) > 2.4) slunecnicka(x, r.f(0.35, 0.7), r.f(1.4, 2.1));
    },
    znak: (d, h, _, typ) => {
      const R = { r: d.v === 1 ? '#1f3a6a' : '#a8262a', k: '#201c1c', z: '#c9982e' };
      if (typ === 'kokos') vysivka(-1.3, h * 0.42, 2.6, 1.4, VZOR.hvezda, R, 0.07, { px: 0.2 });
      else vysivka(-1, h * 0.44, 2, h * 0.36, VZOR.hvezda, R, 0.07, { px: 0.154 });
    }
  },
  pobalti: {
    b: ['#b9824a', '#8fa3a0', '#a8604a', '#d0bb84', '#8a9668', '#8f4634', '#c98f7e', '#d6cdb4'],
    li: '#d8d1be',
    sokl: '#7f7a6e',
    matS: 'kamen',
    ram: '#dcd6c6',
    tab: 'sest',
    okno: [0.66, 2.3],
    ww: 1.08,
    samb: (_, v) => SAMB.stuk('#d8d1be', v === 1 ? 'klenak' : 'nic', 0.13),
    par: '#a59c8a',
    balk: BALK.mriz,
    kam: 'okno',
    bc: ['#26302c'],
    bc2: '#a59c8a',
    kde: (f, v) => f === 1 && v === 0,
    co: ['kytky'],
    sch: 'lomene',
    lemO: '#a59c8a',
    vchod: 'kamenny',
    vo: (_, v) => ({ c: '#a59c8a', c2: '#a59c8a', dv: ['#3f5a4c', '#6a3426', '#34495c'][v] }),
    stity: ['schod', 'krk', 'zvon', 'troj', 'baroko'],
    h: 6.6,
    kr: ['taska', ['#8f4a34', '#7d3f30', '#5a5350']],
    patro: (d, f, c, li) => {
      if (d.b.seed % 5 === 3 && f)
        hrazdeni(
          [
            [0.05, 5, 2],
            [5, 8.95, 1]
          ],
          9,
          '#4a382a',
          f
        );
      else {
        if (f) rimsa(0, 9, -0.1, 0.17, 0.16, li);
        for (const x of [0.16, 8.84]) kb(x - 0.16, 0, x + 0.16, FH, 0, 0.1, li, { v: true });
      }
      if (!f) {
        const u = d.doors[0]?.u ?? 7;
        vyvesni(u > 4.5 ? 4.6 : 4.4, 3.2);
        if (d.v === 2) lucerna(u > 4.5 ? 0.6 : 8.4, 2, 0);
      }
      void c;
    },
    znak: (d, h, _, typ) => {
      if (typ === 'troj') return;
      const y = h * 0.44;
      pl(-0.48, y, 0.48, y + 1.05, 0.09, '#3a2c20', 0.8, 1);
      for (const q of [-0.46, 0, 0.4]) pl(q, y, q + 0.07, y + 1.05, 0.1, '#6a5238');
      kladka(0, y + 1.35, 0.06);
      void d;
    },
    nahore: (d, H, h) => {
      spice(4.5, H + h * 0.95, d.b.D - 0.15, h * 0.05 + 1.2, '#4a4a44', (['lod', 'kohout', 'koule'] as const)[d.v]);
    }
  },
  kavkaz: {
    b: ['#d3a593', '#b89a80', '#c4b49c', '#c98f74', '#a98c7a'],
    li: '#e0d2be',
    sokl: '#8f7464',
    matS: 'kamen',
    mat: 'kvadry',
    m: 1.25,
    ram: '#6a4630',
    tab: 'kriz',
    okno: [0.66, 2.24],
    ww: 1.25,
    obl: 0,
    lemO: '#8f7464',
    par: '#8f7464',
    sch: 'oblouk',
    vchod: 'klenak',
    vo: c => ({ c: dk(c, 1.12), c2: '#8a5534', dv: '#5a3424' }),
    stity: ['nizky', 'cimbal', 'troj'],
    h: 4.4,
    kr: ['taska', ['#a05238', '#8f4a34', '#7d4a38']],
    patro: (d, f) => {
      // pavlač přes celou šířku, každý dům jinak barevná
      const k = (d.b.seed >>> 6) % 4,
        c = ['#3f7f84', '#8a5534', '#d2cbb8', '#6f8a5c'][k],
        c2 = ['#d2cbb8', '#c0854e', '#3f7f84', '#d2cbb8'][k];
      if (f && (d.v !== 1 || f % 2)) {
        pavlac(0.15, 8.85, 1.3, { c, c2, pole: 1.35, vzor: (k + f) % 3, h: 2.42, co: ['koberec', 'papriky', 'kytky', 'pradlo'] });
        krajka(0.15, 8.85, -0.13, -0.28, 0.4, 1.33, c2);
      }
      if (f === d.b.floors - 1) rimsa(0, 9, FH - 0.3, 0.28, 0.34, '#8f7464');
    },
    znak: (_, h, __, typ) => {
      const y = typ === 'nizky' ? h * 0.26 : h * 0.34,
        R = 0.5;
      kruh(0, y, R, 0.07, '#9c2a24', 12);
      mn(
        [
          [-0.2, y + 0.42],
          [0.2, y + 0.42],
          [0.28, y + 0.78],
          [0, y + 0.62],
          [-0.28, y + 0.78]
        ],
        0.08,
        '#9c2a24'
      );
      kruh(0, y - 0.02, R * 0.6, 0.085, '#ecd0a4', 10);
      for (const [a, q] of [
        [-0.12, 0.05],
        [0.12, 0.05],
        [0, -0.13]
      ])
        kos(a, y + q, 0.18, 0.18, 0.095, '#c22a34');
    },
    nahore: (d, H, _, c) => {
      if (d.v === 1) svanska(vs > 0 ? 6.6 : 2.4, d.b.D * 0.5, H, 1.6, 5.6, c, '#8f7464', 1.3);
    },
    ploch: v => v === 1
  },
  kazach: {
    b: ['#cdb68c', '#d6cdb2', '#c09a78', '#b9b4a0', '#d0a878'],
    li: '#ddd4bb',
    sokl: '#857a64',
    ram: '#23898a',
    tab: 'kriz',
    okno: [0.74, 2.24],
    ww: 1.2,
    obl: 0.2,
    lemO: '#ddd4bb',
    par: '#ddd4bb',
    balk: BALK.slunolam,
    kam: 'okno',
    bc: ['#ddd4bb'],
    bc2: '#23898a',
    kde: (f, v) => (f + v) % 2 === 1,
    co: ['talir', 'koberec', 'pradlo'],
    sch: 'mriz',
    schC: '#ddd4bb',
    vchod: 'rohy',
    vo: () => ({ c: '#ddd4bb', c2: '#23898a', dv: '#2f6f78' }),
    stity: ['ajvan', 'rovny', 'kokos'],
    h: 4.2,
    kr: ['taska', ['#8f7a5a']],
    patro: (d, f, _, li) => {
      if (f) {
        pl(0, -0.36, 9, 0.36, 0.02, '#23898a');
        for (let i = 0; i < 10; i++) rohy(0.45 + i * 0.9, 0, 0.56, 0.03, i % 2 ? '#c9962e' : li, 0.17);
      }
      for (const x of [0.2, 8.8]) kb(x - 0.2, 0, x + 0.2, FH, 0, 0.12, li, { v: true });
      if (f === d.b.floors - 1) rimsa(0, 9, FH - 0.24, 0.22, 0.34, li);
    },
    znak: (_, h) => rohy(0, h * 0.28, h * 0.42, 0.07, '#23898a', 0.17),
    nahore: (d, H, _, c) => {
      const z = d.b.D * 0.4;
      if (d.v === 0) jurtaStrecha(4.5, z, H + 0.05, 2.6, '#ddd4bb', '#23898a', '#c9962e');
      else if (d.v === 1)
        (tambour(4.5, z, H, 2, 1.4, c, '#ddd4bb', '#23898a', '#c9962e'),
          kopule(4.5, z, H + 1.4, 2.15, 2.3, '#23898a', '#ddd4bb', { n: 14, q: 1.1, zeb: 0.05, spice: '#c9a03a' }));
      else (nadrz(3, H + 0.05, z, 1.3, 2, '#9fb0a6', { nohy: 2, pas: '#23898a' }), velkyTalir(6.6, H + 0.05, z, 1.4));
    },
    ploch: () => true
  },
  asie: {
    b: ['#c9a878', '#d4c7a4', '#b98f66', '#c8b48e'],
    li: '#dfd8c2',
    sokl: '#94744e',
    mat: 'cihla',
    m: 1.5,
    ram: '#8a6a48',
    tab: 'kriz',
    okno: [0.68, 2.3],
    ww: 1.15,
    obl: 0.22,
    lemO: '#dfd8c2',
    par: '#dfd8c2',
    balk: BALK.pandzara,
    kam: 'pul',
    bc: ['#dfd8c2'],
    bc2: '#1f8f96',
    kde: (_, v) => v !== 2,
    co: ['koberec', 'papriky', 'pradlo'],
    sch: 'lomene',
    vchod: 'pestak',
    vo: () => ({ c: '#dfd8c2', c2: '#1f8f96', dv: '#5d3c26' }),
    stity: ['ajvan', 'ajvan', 'rovny'],
    h: 4.6,
    kr: ['taska', ['#8f7a5a']],
    patro: (d, f, _, li) => {
      const ty = '#1f8f96',
        mo = '#1f5a94';
      if (f)
        for (let i = 0; i < 21; i++)
          (pl((i * 9) / 21, -0.22, ((i + 1) * 9) / 21, 0.2, 0.02, i % 2 ? ty : mo, 1, 1, 0.1),
            kos(((i + 0.5) * 9) / 21, -0.01, 0.31, 0.31, 0.03, i % 2 ? li : ty));
      // kachlové pilíře na krajích
      for (const x of [0.25, 8.75]) {
        kb(x - 0.25, 0, x + 0.25, FH, 0, 0.2, li, { v: true });
        for (let y = 0; y < FH - 0.1; y += 0.56)
          (pl(x - 0.18, y + 0.04, x + 0.18, y + 0.52, 0.21, Math.round(y / 0.56) % 2 ? ty : mo, 1, 1, 0.1), kos(x, y + 0.28, 0.24, 0.32, 0.22, li));
      }
      if (f === d.b.floors - 1) krajka(0.5, 8.5, FH - 0.02, -0.34, 0.55, 0.05, mo);
    },
    znak: (_, h) => {
      for (let i = 0; i < 9; i++) {
        const a = (PI * (i + 0.5)) / 9;
        t3(
          g,
          [Math.cos(a - 0.13) * 0.5, 0.5 + Math.sin(a - 0.13) * 0.5, 0.07],
          [Math.cos(a) * h * 0.4, 0.5 + Math.sin(a) * h * 0.4, 0.07],
          [Math.cos(a + 0.13) * 0.5, 0.5 + Math.sin(a + 0.13) * 0.5, 0.07],
          i % 2 ? '#1f8f96' : '#1f5a94'
        );
      }
      kruh(0, 0.5, 0.5, 0.08, '#e0b85a', 10);
    },
    nahore: (d, H, _, c) => {
      const z = d.b.D * 0.38;
      if (d.v < 2) {
        tambour(4.5, z, H, 2.2, 1.7, c, '#dfd8c2', '#1f8f96', '#1f5a94');
        kopule(4.5, z, H + 1.7, 2.35, 3.4, '#1f8f96', '#2aa3a4', { n: 22, q: 1.35, zeb: 0.07, spice: '#c9a03a' });
      } else (topcan(3, H + 0.05, z + 1, '#8a2c34'), topcan(6.6, H + 0.05, z, '#2f5f7a'), susak(4.5, H + 0.05, 1.6, 4));
    },
    ploch: () => true
  }
};
/** Víc sekcí = řada samostatných domů: každý má svou barvu, štít a střechu a může být zřícený zvlášť. */
function mestan(d: Dum) {
  const { b, top, U, W } = d,
    n = W.length;
  if (n < 2) return mestanJeden(d);
  const M = MES[b.styl ?? 'sever'] ?? MES.sever,
    kon = vs > 0 ? n - 1 : 0,
    typ = (q: number) => (M.stity.length > 3 ? M.stity[q % M.stity.length] : M.stity[(q >>> 3) % 3]),
    kryt = (q: number) => (q >>> 7) % M.kr[1].length,
    osud = osudDomu(b);
  let pred = -1;
  W.forEach((L, s) => {
    // sousedé se liší barvou, štítem i střechou; když to nejde všechno, tak aspoň barvou
    let seed = 1;
    for (let i = 0; i < 24; i++) {
      seed = hash(`${b.seed}/${s}/${i}`) % 1e9;
      if (pred < 0) break;
      const barva = (seed >>> 4) % M.b.length !== (pred >>> 4) % M.b.length;
      if (barva && (i > 11 || typ(seed) !== typ(pred)) && (i > 5 || kryt(seed) !== kryt(pred))) break;
    }
    pred = seed;
    const c: Bld = {
        ...b,
        L,
        seed,
        tpl: [b.tpl[s]],
        patra: b.patra && [b.patra[s]],
        top: [top[s]],
        osud: osud?.s === s ? { ...osud, s: 0 } : null,
        stav: b.stav && {
          k: [b.stav.k[s] ?? 0],
          byt: Object.fromEntries(
            Object.entries(b.stav.byt)
              .filter(([k]) => k.startsWith(s + '/'))
              .map(([k, v]) => ['0' + k.slice(k.indexOf('/')), v])
          )
        },
        name: s ? undefined : b.name,
        x: b.dir ? b.x : b.x + U[s],
        z: b.dir ? b.z + b.L - U[s] - L : b.z
      },
      e: Dum = { b: c, wins: [], doors: [], top: [top[s]], U: [0], W: [L], v: (seed >>> 3) % 3, vel: false, clen: s === kon ? 'kraj' : 'uvnitr' };
    na(U[s], 0, 0, () => mestanJeden(e));
    for (const w of e.wins) d.wins.push({ ...w, sec: s });
    for (const q of e.doors) d.doors.push({ sec: s, u: U[s] + q.u });
  });
  W.forEach((_, s) => rez(d, s));
  kuly(d);
}
function mestanJeden(d: Dum) {
  const { b, v } = d,
    M = MES[b.styl ?? 'sever'] ?? MES.sever,
    k = b.seed >>> 4,
    c = M.b[k % M.b.length],
    typ = M.stity.length > 3 ? M.stity[b.seed % M.stity.length] : M.stity[v],
    st = M.kr[1][(b.seed >>> 7) % M.kr[1].length],
    D = b.D,
    w = b.L / 2,
    li = M.li,
    ploch = M.ploch?.(v) ?? false,
    ok = M.okn?.[v];
  const P: Pod = {
    mat: M.mat,
    m: (M.m ?? 1) * (b.floors > 3 ? 1.15 : 1),
    zed: () => c,
    sokl: M.matS ? M.sokl : mx(c, M.sokl, 0.45),
    matS: M.matS,
    ram: M.ram,
    tab: M.tab,
    okno: M.okno,
    roz: q => (q >= 5 ? [2, M.ww ?? 1.25] : [q > 3.4 && !M.okn ? 2 : 1, Math.min(M.ww ?? 1.25, 1.25)]),
    obl: M.obl,
    lemO: M.lemO,
    samb: M.samb?.(c, v),
    okn: ok ? [ok, dk(ok, 0.7)] : undefined,
    par: M.par,
    balk: M.balk ?? null,
    kam: M.kam,
    bc: (_, f) => (M.bc ? M.bc[(k + f) % M.bc.length] : c),
    bc2: M.bc2,
    bram: M.li,
    kde: (_, f) => M.kde?.(f, v) ?? true,
    co: M.co,
    sch: M.sch,
    schC: M.schC,
    vchod: M.vchod,
    vo: M.vo(c, v),
    patro: (_, f) => M.patro?.(d, f, c, li),
    stit: (W, H, fl) => {
      stitOkna(d, P, W, H, fl, [0.3, 0.74], (f, i) => (f * 3 + i + k) % 3 === 0, 0.5);
      // stopa po zbouraném sousedovi: obrys střechy, kachličky, tapety
      if ((k >>> 3) % 2 && fl > 1) {
        const y = H - r.f(1.2, 2.4);
        cara(0, y - 2.2, W / 2, y, 0.16, 0.02, dk(c, 0.55));
        cara(W / 2, y, W, y - 2.2, 0.16, 0.021, dk(c, 0.55));
        for (let i = 0; i < Math.min(3, fl); i++)
          pl(
            r.f(0.2, W * 0.5),
            i * FH + 0.3,
            r.f(W * 0.55, W - 0.2),
            i * FH + FH - 0.3,
            0.004 + i * 0.001,
            r.pick(['#8f9a86', '#b08a7a', '#a59a78', '#7f8f98']),
            0.9,
            1
          );
      }
      for (let i = 0; i < 3; i++) if (r.ch(0.7)) oprys(r.f(1.5, W - 1.5), r.f(1, H - 1), r.f(1, 2.2), r.f(0.6, 1.2), undefined, 0.012);
      if (M.matS) zdivo(M.matS, 0, W, 0, 0.7, [], M.sokl, 1.4);
    },
    strecha: (_, __, H) => {
      const h = M.h * (0.92 + 0.16 * (((k >>> 5) % 8) / 7)),
        K = { ...kryt(b, M.kr[0], st, 1) },
        srub = typ === 'dreveny',
        O = OBRYS[typ]?.(w, h);
      if (ploch) {
        plocha(0, b.L, 0, D, H, {
          c,
          h: 0.7,
          t: li,
          tvar: typ === 'cimbal' ? 'cimburi' : 'rovna',
          deck: b.styl === 'asie' || b.styl === 'kazach' ? '#a88f68' : '#5d5850'
        });
        nahore(d, H, 0, 0, { hlavic: 1, anten: 1 });
      } else if (srub) {
        const T: KR = { ...K, m: 1.5 };
        sedlo2(
          w,
          H,
          0.1,
          D,
          w,
          h,
          T,
          '#8a6a48',
          () => {
            trojstit('desky', -w, w, 0, h, dk(c, 0.92), 1.2);
            kb(-w, -0.1, w, 0.16, 0, 0.26, '#8a6a48', { s: vs > 0 });
            krajka(-w, w, -0.08, -0.3, 0.45, 0.27, li);
            const q = ok ?? '#4b8cc4';
            for (const x of h > 5.4 ? [-1.1, 1.1] : [0])
              (okno(x - 0.5, 0.7, x + 0.5, 1.95, stavOkna(b.ruin), li, TAB.sest, { klid: true, par: li, d: -0.05 }),
                SAMB.vyrez(li, q, v, 0.17)(x - 0.5, 0.7, x + 0.5, 1.95));
            for (let i = 0; i < 9; i++) {
              const a = PI * (0.05 + (0.9 * i) / 8);
              cara(Math.cos(a) * 0.42, h * 0.56 + Math.sin(a) * 0.38, Math.cos(a) * 1.15, h * 0.56 + Math.sin(a) * 1.05, 0.16, 0.06, i % 2 ? li : q);
            }
            kruh(0, h * 0.56, 0.38, 0.07, li, 10);
          },
          0
        );
        // krajka podél štítových prken
        na(w, H, D + 0.36, () => {
          for (const s of [-1, 1])
            for (let i = 0; i < 16; i++) {
              const p = (t: number): V2 => [s * w * (1 - t), h * t - 0.2],
                [a, e] = [p(i / 16), p((i + 1) / 16)],
                m: V3 = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2 - 0.3, 0.01];
              s < 0 ? t3(g, [a[0], a[1], 0.01], m, [e[0], e[1], 0.01], li) : t3(g, [e[0], e[1], 0.01], m, [a[0], a[1], 0.01], li);
            }
        });
        konik(w, H + h + 0.1, D + 0.1, '#8a6a48');
      } else
        stresniZ(
          0,
          b.L,
          0,
          D - 0.3,
          H,
          h * ({ schod: 0.86, krk: 0.8, zvon: 0.72, vlna: 0.76, kokos: 0.7, baroko: 0.68, nizky: 0.5, mans: 0.86, rovny: 0.5 }[typ] ?? 0.9),
          K,
          c
        );
      g.push().t(w, H, D);
      const HR = b.styl === 'pobalti' && b.seed % 5 === 3;
      if (typ === 'schod') stupne2(w, h * 0.96, c, li);
      else if (O) silueta(0, 0, O, HR ? '#d6cdb4' : c, HR ? '#4a382a' : li, 0.36, 0.22);
      if (O || typ === 'schod') {
        const S = (y: number) => (typ === 'schod' ? w * (1 - Math.floor((y / (h * 0.96)) * 4) / 4) : sirka(O!, y));
        if (M.rady)
          for (let y = 0.4; y < h * 0.9; y += M.mat === 'prkna' ? 0.27 : 0.42) {
            const q = S(y + 0.05) - 0.25;
            if (q > 0.3) pl(-q, y, q, y + 0.05, 0.062, c, 0.72);
          }
        if (HR) {
          for (const y of [0.05, h * 0.36, h * 0.64]) pl(-S(y + 0.2) + 0.1, y, S(y + 0.2) - 0.1, y + 0.17, 0.075, '#4a382a');
          for (const x of [-3, -1.5, 0, 1.5, 3]) pl(x - 0.08, 0, x + 0.08, h * (1 - Math.abs(x) / w), 0.07, '#4a382a');
          for (const s of [-1, 1]) cara(s * 2.9, 0.2, s * 1.6, h * 0.36, 0.14, 0.072, '#4a382a');
        }
        // podkrovní okna, kolik se jich vejde
        const nizky = typ === 'nizky' || typ === 'rovny' || typ === 'ajvan' || typ === 'pila';
        if (!(nizky && M.znak && typ !== 'rovny')) {
          const y = 0.5,
            n = S(y + 1.6) > 2.6 ? 3 : S(y + 1.6) > 1.6 ? 2 : 1,
            e = Math.min(1.5, (S(y + 1.6) * 1.7) / n);
          if (!(typ === 'kokos' && b.styl === 'povolzi'))
            for (let i = 0; i < n; i++) {
              const x = (i - (n - 1) / 2) * e,
                hh = nizky ? 1 : 1.35;
              okno(x - 0.42, y, x + 0.42, y + hh, stavOkna(b.ruin), M.ram, TAB.kriz, { klid: true, par: li, d: -0.09 });
              pl(x - 0.54, y + hh, x + 0.54, y + hh + 0.13, 0.11, li);
            }
        }
        M.znak?.(d, h, c, typ);
        if (zima && O)
          for (let i = 0; i < O.length - 1; i++)
            if (O[i][0] - O[i + 1][0] > 0.3)
              for (const s of [-1, 1])
                trub(
                  [
                    [s * O[i][0], O[i][1] + 0.08, -0.1],
                    [s * O[i + 1][0], O[i + 1][1] + 0.08, -0.1]
                  ],
                  0.11,
                  '#b9c5ce',
                  4
                );
      }
      g.pop();
      if (!ploch) {
        const kc: Cl = b.styl === 'jih' || b.styl === 'ukraj' ? li : '#8a5244',
          y = H + h * 0.3;
        for (const [x, z] of [
          [w + vs * 2.1, D * 0.62],
          [w - vs * 2.3, D * 0.34]
        ])
          komin(x, y, z, h * 0.62 + r.f(0.2, 0.9), kc, { w: 0.75, d: 0.75, hlava: dk(li, 0.9), kour: r.ch(0.3) ? 0.9 : 0 });
      }
      M.nahore?.(d, H, h, c);
    }
  };
  panelovy(d, P);
}

// ═════════════ chalupy ═════════════
// Jedno patro: síň s dveřmi a světnice k ulici. Kraj určuje tvar střechy, materiál stěn a co stojí na dvorku.
interface Cha {
  mat: Mat;
  c: Cl;
  m?: number;
  /** výška stěny */ H?: number;
  /** podezdívka: materiál, barva, výška */ podez?: [Mat, Cl, number];
  ram: Cl;
  tab: string;
  okno?: [number, number];
  /** kolik oken má světnice a jak širokých */ roz?: [number, number];
  obl?: number;
  lemO?: Cl;
  samb?: Samb;
  okn?: [Cl, Cl];
  par?: Cl;
  /** dveře a zápraží; cx = střed dveří */ vchod: (cx: number) => void;
  /** lišty a malby na průčelí */ lic?: (cx: number) => void;
  /** okna ve štítu v poměru k hloubce domu */ stitO?: number[];
  stit?: (W: number, H: number) => void;
  strecha: (H: number, cx: number) => void;
  /** dvorek; a..e = místo pod okny světnice */ dvur?: (cx: number, a: number, e: number) => void;
}
/** Vlastní tvar bez rovných stěn: kreslí se celý sám, okna hlásí přes Oknar. */
type Oknar = (x0: number, y0: number, x1: number, y1: number, z?: number, o?: OO) => void;
type Tvarna = (cx: number, a: number, e: number, ok: Oknar) => void;

/** Sedlová stříška nad zápražím: zajede do hlavní střechy (sklon T od výšky H), u štítové stěny skončí na líci. */
function strisk(x: number, w: number, y: number, h: number, d: number, K: KR, pk: Cl, stit: (() => void) | null, H = 99, T = 1) {
  const zz = (Y: number) => -Math.max(0, Y - H) / T,
    A: V3 = [x - w, y, d],
    B: V3 = [x + w, y, d],
    V: V3 = [x, y + h, d],
    Z: V3 = [x, y + h, zz(y + h)],
    a: V3 = [x - w, y, zz(y)],
    e: V3 = [x + w, y, zz(y)],
    k = { ...K, der: 0, plachta: undefined };
  krytina(B, e, Z, V, k);
  krytina(a, A, V, Z, k);
  q4(g, a, Z, V, A, '#2a241d');
  q4(g, V, Z, e, B, '#2a241d');
  trub([Z, V], 0.06, pk, 4);
  na(0, 0, d, () => {
    cara(x - w - 0.05, y - 0.07, x, y + h - 0.07, 0.2, 0.01, pk);
    cara(x, y + h - 0.07, x + w + 0.05, y - 0.07, 0.2, 0.012, pk);
  });
  if (zima)
    trub(
      [
        [x - w, y + 0.1, d],
        [x, y + h + 0.1, d],
        [x + w, y + 0.1, d]
      ],
      0.08,
      '#b9c5ce',
      4
    );
  if (stit) na(x, y, d - 0.12, stit);
}
/** Zápraží: podlážka, sloupky, zábradlí po bocích, trám nahoře. */
function zaprazi(cx: number, w: number, d: number, h: number, c: Cl, c2: Cl, kraj = true) {
  kb(cx - w - 0.15, 0, cx + w + 0.15, 0.13, 0, d, dk(c, 0.8), { t: dk(c, 1.12), s: false });
  for (const s of [-1, 1]) {
    const x = cx + s * w;
    kr(x - 0.09, 0.1, x + 0.09, h, d - 0.2, d - 0.02, c);
    kb(x - 0.14, h - 0.36, x + 0.14, h - 0.16, d - 0.25, d + 0.04, c2, { s: false });
    kb(x - 0.14, 0.94, x + 0.14, 1.1, d - 0.25, d + 0.04, c2, { s: false });
    bok(x, 0.88, 1, 0.05, d - 0.2, c2);
    for (let z = 0.16; z < d - 0.3; z += 0.28) bok(x, 0.13, 0.88, z, z + 0.12, c);
    cara(x, h - 0.6, x - s * 0.52, h - 0.04, 0.13, d - 0.02, c2);
  }
  kb(cx - w - 0.14, h - 0.02, cx + w + 0.14, h + 0.13, d - 0.23, d + 0.02, c, { s: vs > 0 });
  if (kraj) krajka(cx - w, cx + w, h, -0.2, 0.26, d + 0.03, c2);
}
/** Plaňkový plot zahrádky pod okny: přední strana v hloubce d a viditelný bok. */
function palisada(x0: number, x1: number, d: number, c: Cl, o: { h?: number; kvet?: Cl; krok?: number } = {}) {
  const h = o.h ?? 0.86,
    n = Math.max(3, Math.round((x1 - x0) / (o.krok ?? 0.24)));
  for (const y of [0.22, 0.6]) kb(x0, y * h, x1, y * h + 0.08, d - 0.06, d, dk(c, 0.75), { s: false });
  for (let i = 0; i <= n; i++) {
    if (r.ch(0.05)) continue;
    const x = lp(x0, x1, i / n),
      t = h * r.f(0.93, 1.06),
      q = r.f(-0.03, 0.03);
    mn(
      [
        [x - 0.075, 0],
        [x + 0.075, 0],
        [x + 0.075 + q, t - 0.12],
        [x + q, t],
        [x - 0.075 + q, t - 0.12]
      ],
      d + 0.012,
      od(c, 0.14)
    );
  }
  const X = vs > 0 ? x1 : x0;
  for (let z = 0.1; z < d; z += 0.24) bok(X, 0, h * r.f(0.93, 1.03), z, z + 0.14, c);
  // keříky a kytky za plotem
  for (let i = 0; i < 7; i++) {
    const x = r.f(x0 + 0.3, x1 - 0.3),
      z = r.f(0.35, d - 0.25),
      t = r.f(0.5, 1.05),
      s = zima ? '#5a4632' : r.pick(['#4c6430', '#5d7a38', '#3d5328']);
    for (let k = 0; k < 3; k++)
      t3(
        g,
        [x - 0.2 + k * 0.14, 0, z],
        [x + 0.02 + k * 0.14, 0, z + 0.05],
        [x + r.f(-0.3, 0.3), t * r.f(0.7, 1.1), z + r.f(-0.05, 0.15)],
        dk(s, 0.7),
        dk(s, 0.7),
        dk(s, 1.2)
      );
    if (!zima && o.kvet !== undefined) for (let k = 0; k < 2; k++) kos(x + r.f(-0.25, 0.25), t * r.f(0.75, 1.05), 0.17, 0.17, z + 0.17, o.kvet, 0.2);
  }
}
/** Hliněný džbán. */
const dzban = (x: number, y: number, z: number, k = 1, c: Cl = r.pick(['#a8603c', '#b8784a', '#6d4a38', '#c2b08c'])) =>
  g.at(x, y, z, g =>
    g.lathe(
      [
        [0.07 * k, 0],
        [0.18 * k, 0.13 * k],
        [0.19 * k, 0.25 * k],
        [0.09 * k, 0.37 * k],
        [0.13 * k, 0.43 * k]
      ],
      hx(c),
      { seg: 6 }
    )
  );
/** Pletený plot, na kůlech se suší hrnce. */
function tyn(x0: number, x1: number, d: number, h = 0.95) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.85)),
    c = '#80643f';
  pl(x0, 0, x1, h, d - 0.05, '#33281b', 1, 1, 0);
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < n * 2; i++)
      pl(
        lp(x0, x1, i / (n * 2)),
        (k * h) / 5,
        lp(x0, x1, (i + 1) / (n * 2)),
        ((k + 1) * h) / 5 - 0.035,
        d + ((i + k) % 2 ? 0.05 : -0.02),
        od(c, 0.16),
        0.72,
        1.06
      );
  for (let i = 0; i <= n; i++) {
    const x = lp(x0, x1, i / n);
    kb(x - 0.05, 0, x + 0.05, h + 0.24, d - 0.04, d + 0.09, '#6a5236', { s: false });
    if (r.ch(0.5)) dzban(x, h + 0.2, d + 0.02, 1.05);
  }
  bok(vs > 0 ? x1 : x0, 0, h, 0, d, c);
}
/** Suchá zídka ze sbíraného kamene. */
function zidka(x0: number, x1: number, d: number, h: number, c: Cl) {
  na(0, 0, d, () => zdivo('kamen', x0, x1, 0, h, [], c, 1.1));
  q4(g, [x0, h, d], [x1, h, d], [x1, h, d - 0.4], [x0, h, d - 0.4], dk(c, 1.1));
  for (let x = x0; x < x1 - 0.2;) {
    const w = r.f(0.35, 0.7);
    kb(x, h, Math.min(x1, x + w), h + r.f(0.06, 0.2), d - 0.38, d + 0.03, od(c, 0.16), { s: false });
    x += w + 0.04;
  }
  const X = vs > 0 ? x1 : x0;
  bok(X, 0, h, 0, d, c);
}
/** Roubená studna s rumpálem a stříškou. */
function studna(x: number, z: number, c: Cl, K: KR) {
  const R = 0.6;
  for (let k = 0; k < 4; k++)
    kr(x - R - (k % 2) * 0.09, k * 0.2, x + R + (k % 2) * 0.09, k * 0.2 + 0.18, z - R, z + R, od(c, 0.12), k === 3 ? '#14110f' : c);
  for (const s of [-1, 1]) kr(x + s * R - 0.07, 0.78, x + s * R + 0.07, 2, z - 0.07, z + 0.07, dk(c, 0.92));
  trub(
    [
      [x - R - 0.2, 1.32, z],
      [x + R + 0.2, 1.32, z]
    ],
    0.1,
    dk(c, 1.15),
    6
  );
  trub(
    [
      [x, 1.3, z + 0.1],
      [x, 0.95, z + 0.1]
    ],
    0.025,
    '#b0a27c',
    3
  );
  kr(x - 0.13, 0.78, x + 0.13, 1, z - 0.03, z + 0.23, '#6a6f70', '#1a1d1f');
  const a = 0.36,
    P = (sx: number, y: number, dz: number): V3 => [x + sx * (R + a), y, z + dz];
  krytina(P(-1, 1.86, 0.78), P(1, 1.86, 0.78), P(1, 2.55, 0), P(-1, 2.55, 0), K);
  krytina(P(1, 1.86, -0.78), P(-1, 1.86, -0.78), P(-1, 2.55, 0), P(1, 2.55, 0), K);
  rub(P(-1, 1.8, 0.78), P(1, 1.8, 0.78), P(1, 2.49, 0), P(-1, 2.49, 0));
  naStit(x + vs * (R + 0.2), z - 0.7, z + 0.7, () =>
    mn(
      [
        [0.04, 1.9],
        [1.36, 1.9],
        [0.7, 2.5]
      ],
      0,
      dk(c, 0.9)
    )
  );
}
/** Stoh sena kolem kůlu. */
function stoh(x: number, z: number, R: number, h: number, c: Cl = '#a8894a') {
  g.at(x, 0, z, g =>
    g.lathe(
      [
        [R * 0.9, 0],
        [R, h * 0.2],
        [R * 0.9, h * 0.48],
        [R * 0.56, h * 0.78],
        [0.1, h]
      ],
      hx(c),
      { seg: 10, j: 0.14 }
    )
  );
  trub(
    [
      [x, h * 0.9, z],
      [x + 0.05, h + 0.45, z]
    ],
    0.045,
    '#5d4a32',
    4
  );
  for (let i = 0; i < 4; i++) {
    const a = r.f(0, TAU);
    trub(
      [
        [x, h, z],
        [x + Math.cos(a) * R * 0.75, h * 0.5, z + Math.sin(a) * R * 0.75]
      ],
      0.035,
      '#6a5436',
      3
    );
  }
}
/** Saně opřené v závěji. */
function sane(x: number, z: number, c: Cl = '#7d5f3c') {
  na(
    x,
    0,
    z,
    () => {
      for (const s of [-1, 1]) {
        trub(
          [
            [-1, 0.1, s * 0.33],
            [0.75, 0.1, s * 0.33],
            [1.05, 0.2, s * 0.33],
            [1.2, 0.5, s * 0.33]
          ],
          0.055,
          c,
          4
        );
        for (const u of [-0.7, 0, 0.6])
          trub(
            [
              [u, 0.1, s * 0.33],
              [u, 0.44, s * 0.3]
            ],
            0.04,
            c,
            3
          );
      }
      for (let i = 0; i < 3; i++) kr(-0.95, 0.43, 0.85, 0.5, -0.36 + i * 0.26, -0.16 + i * 0.26, od(c, 0.14), dk(c, 1.2));
    },
    r.f(-0.15, 0.15)
  );
}
/** Dřevěný sud s obručemi. */
function kadlub(x: number, z: number, k = 1, c: Cl = '#8a6640') {
  g.at(x, 0, z, g => {
    g.lathe(
      [
        [0.29 * k, 0],
        [0.36 * k, 0.45 * k],
        [0.29 * k, 0.9 * k]
      ],
      hx(c),
      { seg: 9 }
    );
    for (const y of [0.14, 0.66]) g.at(0, y * k, 0, g => g.cyl(0.345 * k, 0.345 * k, 0.07, '#3a3632', { seg: 9, open: true, ao: 0 }));
  });
}
/** Hliněná venkovní pec. */
function pec(x: number, z: number, R: number, c: Cl) {
  g.at(x, 0, z, g =>
    g.lathe(
      [
        [R, 0],
        [R * 0.98, R * 0.55],
        [R * 0.62, R * 1.2],
        [R * 0.2, R * 1.5],
        [R * 0.16, R * 1.9]
      ],
      hx(c),
      { seg: 9 }
    )
  );
  na(
    x,
    0,
    z + R + 0.02,
    () => (
      mn(
        oblouk(R * 1.05, R * 0.85, 0, 5)
          .map(([a, q]): V2 => [a * 1.25, q * 1.2])
          .concat([
            [R * 0.66, 0],
            [-R * 0.66, 0]
          ] as V2[])
          .reverse(),
        -0.02,
        dk(c, 1.2)
      ),
      mn(
        oblouk(R * 1.05, R * 0.85, 0, 5)
          .concat([
            [R * 0.52, 0],
            [-R * 0.52, 0]
          ] as V2[])
          .reverse(),
        0.02,
        '#1a1210'
      )
    )
  );
}
/** Stojan s rybami u zdi. */
function susakRyb(x0: number, x1: number, z: number) {
  for (const x of [x0, x1])
    trub(
      [
        [x, 0, z + 0.4],
        [x, 2.05, z],
        [x, 0, z - 0.3]
      ],
      0.055,
      '#5d4a34',
      4
    );
  ryby(x0 - 0.15, x1 + 0.15, 2, z);
  ryby(x0, x1, 1.25, z + 0.16);
}
/** Vyřezávaný úvazný kůl. */
function serge(x: number, z: number, h: number, c: Cl = '#9a7a4e') {
  g.at(x, 0, z, g =>
    g.lathe(
      [
        [0.15, 0],
        [0.14, h * 0.3],
        [0.23, h * 0.34],
        [0.13, h * 0.4],
        [0.13, h * 0.6],
        [0.24, h * 0.65],
        [0.13, h * 0.72],
        [0.13, h * 0.84],
        [0.27, h * 0.9],
        [0.2, h]
      ],
      hx(c),
      { seg: 7 }
    )
  );
  for (let i = 0; i < 4; i++)
    cara(
      x - 0.06 + i * 0.05,
      h * 0.62,
      x + r.f(-0.15, 0.35),
      h * 0.62 - r.f(0.4, 0.8),
      0.07,
      z + 0.2,
      r.pick(['#b8322a', '#d0ccc0', '#35688c', '#c9a03a'])
    );
}
/** Pultová střecha přístavku: od stěny ve výšce y1 dolů k y0 v hloubce d. */
function pult(x0: number, x1: number, d: number, y1: number, y0: number, K: KR, pk: Cl) {
  const p = 0.2,
    e = y0 - (p * (y1 - y0)) / d,
    A: V3 = [x0 - p, e, d + p],
    B: V3 = [x1 + p, e, d + p],
    E: V3 = [x1 + p, y1, 0],
    F: V3 = [x0 - p, y1, 0],
    dol = (q: V3, k: number): V3 => [q[0], q[1] - k, q[2]];
  krytina(A, B, E, F, { ...K, der: 0, plachta: undefined });
  rub(dol(A, 0.14), dol(B, 0.14), dol(E, 0.14), dol(F, 0.14));
  na(0, 0, d + p, () => {
    pl(x0 - p, e - 0.17, x1 + p, e + 0.04, 0, pk);
    if (zima) (previs(x0 - p, x1 + p, e + 0.07, 0.03, 0.12), ledy(x0 - p, x1 + p, e - 0.14, 0.04, 1.1));
  });
  vs > 0 ? q4(g, dol(B, 0.17), dol(E, 0.17), dol(E, -0.05), dol(B, -0.05), pk) : q4(g, dol(F, 0.17), dol(A, 0.17), dol(A, -0.05), dol(F, -0.05), pk);
}
/** Zasklená veranda na stěně: deštění, drobné tabulky, nahoře barevná skla, pultová střecha. */
function veranda(x0: number, x1: number, d: number, h: number, c: Cl, li: Cl, K: KR) {
  const sklo = (w: number) => {
    zdivo('prkna', 0, w, 0, 0.85, [], c, 1);
    pl(0, 0.85, w, h, 0, li, 0.92, 1);
    const n = Math.max(2, Math.round(w / 0.56)),
      q = (w - 0.12) / n;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const y0 = 0.95 + ((h - 1.05) * k) / 3,
          y1 = 0.95 + ((h - 1.05) * (k + 1)) / 3;
        pl(
          0.06 + i * q + 0.045,
          y0,
          0.06 + (i + 1) * q - 0.045,
          y1 - 0.07,
          0.012,
          k === 2 ? ['#a8543a', '#3f6f8a', '#c9a03a', '#4f7a5c'][(i + (w > 2 ? 0 : 1)) % 4] : '#2c3f4a',
          0.7,
          1.4,
          0.12,
          k === 2 ? -0.7 : -0.95
        );
      }
    kb(0, 0.82, w, 0.94, 0, 0.09, li, { s: false });
  };
  na(x0, 0, d, () => sklo(x1 - x0));
  naStit(vs > 0 ? x1 : x0, 0, d, () => sklo(d));
  pult(x0, x1, d, h + 0.75, h, K, li);
}
/** Stěna s libovolným obrysem: s(y) = polovina šířky ve výšce y; otvory se vyříznou. */
function zedObrys(xm: number, s: (y: number) => number, y0: number, y1: number, dy: number, ot: Otvor[], c: (k: number) => Cl, z = 0) {
  const n = Math.max(1, Math.round((y1 - y0) / dy)),
    Y = [...new Set([...Array.from({ length: n + 1 }, (_, i) => lp(y0, y1, i / n)), ...ot.flatMap(o => [o[1], o[3]])])]
      .filter(y => y >= y0 && y <= y1)
      .sort((a, b) => a - b);
  for (let k = 0; k < Y.length - 1; k++) {
    const [ya, yb] = [Y[k], Y[k + 1]],
      a = s(ya),
      b = s(yb),
      m = Math.min(a, b),
      C2 = c(k);
    if (yb - ya < 0.01) continue;
    if (m > 0.05) rady(xm - m, xm + m, ya, yb, 99, ot, (p, q, u, v) => pl(p, u, q, v, z, C2, 0.93, 1));
    if (a > b + 0.01) {
      t3(g, [xm + m, ya, z], [xm + a, ya, z], [xm + m, yb, z], dk(C2, 0.93), undefined, C2);
      t3(g, [xm - a, ya, z], [xm - m, ya, z], [xm - m, yb, z], dk(C2, 0.93), undefined, C2);
    }
  }
}
/** Lomená (mansardová) střecha s hřebenem podél x; vrací obrys štítu [polovina šířky, výška]. */
function lomena(x0: number, x1: number, z0: number, z1: number, y: number, h: number, o: SO): V2[] {
  const zm = (z0 + z1) / 2,
    w = zm - z0,
    pr = o.pr ?? 0.3,
    ps = o.ps ?? 0.35,
    A = x0 - ps,
    B = x1 + ps,
    O: V2[] = [
      [w, 0],
      [w * 0.72, h * 0.64],
      [0, h]
    ],
    kw = (w * 0.28) / (h * 0.64),
    ey = y - pr / kw / 3,
    pk = o.prk ?? '#6d5a44',
    k2 = { ...o, plachta: undefined },
    P = (x: number, dz: number, Y: number): V3 => [x, y + Y, zm + dz];
  for (const s of [1, -1]) {
    const [a, b] = s > 0 ? [A, B] : [B, A],
      q0 = s * (w + pr),
      q1 = s * O[1][0],
      K = s > 0 ? o : { ...k2, m: (o.m ?? 1) * 1.4 };
    krytina(P(a, q0, ey - y), P(b, q0, ey - y), P(b, q1, O[1][1]), P(a, q1, O[1][1]), K);
    krytina(P(a, q1 + s * 0.12, O[1][1] - 0.03), P(b, q1 + s * 0.12, O[1][1] - 0.03), P(b, 0, h), P(a, 0, h), K);
    rub(P(a, q0, ey - y - 0.16), P(b, q0, ey - y - 0.16), P(b, q1, O[1][1] - 0.16), P(a, q1, O[1][1] - 0.16));
    rub(P(a, q1, O[1][1] - 0.16), P(b, q1, O[1][1] - 0.16), P(b, 0, h - 0.16), P(a, 0, h - 0.16));
  }
  trub([P(A, 0, h + 0.03), P(B, 0, h + 0.03)], 0.09, pk, 5);
  na(0, 0, zm + w + pr, () => {
    pl(A, ey - 0.18, B, ey + 0.05, 0, pk);
    if (o.kraj !== undefined) krajka(A, B, ey - 0.16, -0.2, 0.34, 0.01, o.kraj);
    if (zima) (previs(A, B, ey + 0.09, 0.05, 0.16), ledy(A, B, ey - 0.12, 0.06, 1.3));
  });
  const X = vs > 0 ? B : A;
  naStit(X, z0, z1, () => {
    const L: V2[] = [
      [-pr, ey - 0.1],
      [w - O[1][0], y + O[1][1] - 0.1],
      [w, y + h - 0.08],
      [w + O[1][0], y + O[1][1] - 0.1],
      [2 * w + pr, ey - 0.1]
    ];
    for (let i = 0; i < 4; i++) cara(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], 0.24, 0.01 + i * 0.002, pk);
    if (zima)
      trub(
        L.map(([a, q]): V3 => [a, q + 0.18, 0]),
        0.09,
        '#b9c5ce',
        4
      );
  });
  return O;
}
/** Vyřezávaná krajka podél štítových prken: počátek ve středu paty štítu. */
function krajkaSt(w: number, h: number, c: Cl, n = 15, z = 0.36) {
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const p = (t: number): V2 => [s * w * (1 - t), h * t - 0.2],
        a = p(i / n),
        e = p((i + 1) / n),
        m: V3 = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2 - 0.3, z];
      s < 0 ? t3(g, [a[0], a[1], z], m, [e[0], e[1], z], c) : t3(g, [e[0], e[1], z], m, [a[0], a[1], z], c);
    }
}
/** Konce trámů na nárožích. */
function zhlavi(X: number[], y0: number, y1: number, c: Cl) {
  const n = Math.round((y1 - y0) / 0.28),
    H = (y1 - y0) / n;
  for (const x of X)
    for (let k = 0; k < n; k++) {
      const z = k % 2 ? 0.3 : 0.19;
      kb(x - 0.14, y0 + k * H + 0.02, x + 0.14, y0 + (k + 1) * H - 0.02, 0, z, od(c, 0.14), { v: true, s: false });
      kruh(x, y0 + (k + 0.5) * H, H * 0.42, z + 0.01, '#a98659', 5, H * 0.42, '#7a5c3c');
    }
}
/** Paprsky vycházejícího slunce ve štítu. */
function slunce(y: number, R0: number, R1: number, n: number, c: Cl, c2: Cl, z = 0.06) {
  for (let i = 0; i < n; i++) {
    const a = PI * (0.04 + (0.92 * i) / (n - 1));
    cara(Math.cos(a) * R0, y + Math.sin(a) * R0, Math.cos(a) * R1, y + Math.sin(a) * R1, 0.15, z, i % 2 ? c : c2);
  }
  kruh(0, y, R0 * 0.92, z + 0.012, c, 12);
}
/** Lavička u zdi. */
const lavicka = (x0: number, x1: number, c: Cl) => {
  kb(x0, 0.4, x1, 0.48, 0.12, 0.5, c, { s: false });
  for (const x of [x0 + 0.12, x1 - 0.24]) kb(x, 0, x + 0.12, 0.4, 0.16, 0.44, dk(c, 0.8), { v: true, s: false });
};
/** Okno v bedně před zakřivenou stěnou. */
function kasna(x0: number, y0: number, x1: number, y1: number, hl: number, c: Cl, t = 0.14) {
  kb(x0 - t, y0 - t, x0, y1 + t, -hl, 0, c, { b: true, s: false });
  kb(x1, y0 - t, x1 + t, y1 + t, -hl, 0, c, { b: true, s: false });
  kb(x0, y1, x1, y1 + t, -hl, 0, c, { s: false });
  kb(x0, y0 - t, x1, y0, -hl, 0, c, { s: false });
  kb(x0 - t - 0.08, y1 + t, x1 + t + 0.08, y1 + t + 0.09, -hl, 0.14, dk(c, 1.08), { s: false });
}
/** Půlkruhový barák z vlnitého plechu s osou kolmo na ulici. */
function barak(d: Dum, o: { plech: Cl; pas: Cl; celo: Cl; li: Cl; dv: Cl }): Tvarna {
  const { b } = d,
    { L, D } = b;
  return (cx, a, e, ok) => {
    const R = L / 2,
      yb = 0.95,
      hh = 3.55,
      s = (y: number) => (y <= yb ? R : R * Math.sqrt(Math.max(0, 1 - ((y - yb) / hh) ** 2))),
      B = (t: number, z: number, q = 1): V3 => [R + Math.cos(t) * R * q, yb + Math.sin(t) * hh * q, z],
      nz2_ = 7;
    // plášť: pláty plechu se spoji
    patch(
      g,
      14,
      nz2_,
      (u, v) => B(PI * u, lp(D, 0, v)),
      (_, u, v) =>
        dk(
          mx(o.plech, '#6b3a20', nz2(u * 9 + 3, v * 11 + b.no) > 0.68 ? 0.5 : 0.04),
          (Math.round(v * nz2_) % 2 ? 0.94 : 1.06) * lp(0.85, 1.05, Math.sin(u * PI))
        ),
      { j: 0.05, flip: true }
    );
    patch(
      g,
      8,
      1,
      (u, v) => B(PI * u, lp(D, 0, v), 0.96),
      () => dk('#1c1a18', 1)
    );
    for (let i = 0; i <= nz2_; i++) {
      const z = Math.min(D - 0.02, Math.max(0.14, lp(D, 0, i / nz2_)));
      for (let k = 0; k < 14; k++) {
        const t0 = (PI * k) / 14,
          t1 = (PI * (k + 1)) / 14;
        q4(
          g,
          B(t0, z + 0.07, 1.018),
          B(t0, z - 0.07, 1.018),
          B(t1, z - 0.07, 1.018),
          B(t1, z + 0.07, 1.018),
          i === 3 || i === 4 ? o.pas : dk(o.plech, 0.72)
        );
      }
    }
    // rovné boky pod obloukem
    naStit(vs > 0 ? L : 0, 0, D, () => {
      zdivo('prkna', 0, D, 0, yb, [], o.pas, 1);
      for (let x = 0.5; x < D; x += 1.4) kb(x - 0.07, 0, x + 0.07, yb, 0, 0.09, dk(o.plech, 0.75), { v: true });
      if (zima) zavej(D * 0.5, D * 0.42, 1.2, 1.5);
    });
    vs > 0 ? q4(g, [0, 0, 0], [0, 0, D], [0, yb, D], [0, yb, 0], o.pas) : q4(g, [L, 0, D], [L, 0, 0], [L, yb, 0], [L, yb, D], o.pas);
    na(0, 0, D, () => {
      const ot: Otvor[] = [[cx - 1.05, 0, cx + 1.05, 2.3]],
        W: Otvor[] = [];
      for (let i = 0; i < 3; i++) {
        const x = lp(a, e, (i + 0.5) / 3);
        if (s(2.3) > Math.abs(x - R) + 0.7) W.push([x - 0.5, 0.95, x + 0.5, 2.05]);
      }
      zedObrys(R, s, 0, yb + hh, 0.27, [...ot, ...W], k => (k < 3 ? o.pas : od(o.celo, 0.07)));
      for (const w of W) (ok(...w), SAMB.pruh(o.li, 0.14)(...w));
      const A: V2[] = Array.from({ length: 17 }, (_, i) => [-Math.cos((PI * i) / 16) * (R - 0.12), yb + Math.sin((PI * i) / 16) * (hh - 0.12)]);
      lemO(R, 0, A, 0.26, 0.08, o.li, 0.3);
      for (const x of [0, L - 0.24]) kb(x, 0, x + 0.24, yb, 0, 0.08, o.li, { v: true });
      // půlkruhové okno nahoře
      kruh(R, yb + hh * 0.56, 0.62, 0.03, o.li, 12);
      kruh(R, yb + hh * 0.56, 0.47, 0.04, '#2c3f4a', 12, 0.47, '#141c22', -0.95);
      pl(R - 0.04, yb + hh * 0.56 - 0.47, R + 0.04, yb + hh * 0.56 + 0.47, 0.05, o.li);
      pl(R - 0.47, yb + hh * 0.56 - 0.04, R + 0.47, yb + hh * 0.56 + 0.04, 0.05, o.li);
      VCHOD.tambur(cx, { c: '#7a5a3a', c2: '#c3b48e', dv: o.dv, no: b.no, s: 0 });
    });
    // zadní čelo: shora z něj není nic, z očí by bez něj byl barák tunel; zevnitř tma, ať není dveřmi vidět ven
    pl(0.25, 0, L - 0.25, 2.5, 0.06, '#131110');
    na(
      L,
      0,
      0.02,
      () => {
        const W: Otvor[] = [L * 0.3, L * 0.7].map(x => [x - 0.45, 1, x + 0.45, 1.95]);
        zedObrys(R, s, 0, yb + hh, 0.27, W, k => (k < 3 ? o.pas : od(o.celo, 0.07)));
        for (const w of W) (okno(...w, stavOkna(b.ruin), '#d0ccc0', TAB.kriz, { klid: true }), SAMB.pruh(o.li, 0.14)(...w));
        const A: V2[] = Array.from({ length: 17 }, (_, i) => [-Math.cos((PI * i) / 16) * (R - 0.12), yb + Math.sin((PI * i) / 16) * (hh - 0.12)]);
        lemO(R, 0, A, 0.26, 0.08, o.li, 0.3);
      },
      PI
    );
    // kamna: kouřovod a anténa
    const X = R + vs * R * 0.42,
      Y = yb + hh * 0.86;
    trub(
      [
        [X, Y - 0.2, D * 0.55],
        [X, Y + 1.6, D * 0.55]
      ],
      0.15,
      '#5a5550',
      7
    );
    g.at(X, Y + 1.62, D * 0.55, g => g.cyl(0.02, 0.3, 0.24, '#4a4540', { seg: 7 }));
    dym(X, Y + 1.9, D * 0.55, 1);
    antena(R - vs * 1.6, yb + hh * 0.8, D * 0.3, 3.4);
  };
}
function chalupa(d: Dum) {
  const { b } = d,
    { L, D } = b,
    R = runs(patro(b, 0, 0), 'F'),
    cx = entU(patro(b, 0, 0)),
    S = R.find(q => q.b - q.a >= 5) ?? R[0],
    Q = (CHA[b.styl ?? 'sever'] ?? CHA.sever)(d);
  d.doors.push({ sec: 0, u: cx });
  const ok: Oknar = (x0, y0, x1, y1, z = 0, o = {}) => {
    const st = stavOkna(b.ruin);
    na(0, 0, z, () => okno(x0, y0, x1, y1, st, '#d0ccc0', TAB.kriz, { klid: true, ...o }));
    sviti(d, 0, 0, S, x0, y0, x1, y1, z, false, st);
  };
  const ruin = stT > 1 ? 0 : b.ruin;
  if (typeof Q === 'function') {
    // barák a sudy jsou dokola celé už samy
    if (zadkem) return void (zadkem.hotovo = true);
    Q(cx, S.a, S.b, ok);
    if (stT) na(0, -(b.y0 ?? 0), D, () => uVchodu(cx, stT, 0, L, 2.7));
    kuly(d);
    return;
  }
  if (zadkem) return zadChalupy(d, Q, R);
  const P = Q,
    H = P.H ?? 2.95,
    [oy0, oy1] = P.okno ?? [0.84, 2.04],
    ot: Otvor[] = [[cx - 1.05, 0, cx + 1.05, 2.3]],
    potom: (() => void)[] = [],
    zed = (w: number, o: Otvor[]) => {
      const p = P.podez;
      if (p) {
        zdivo(p[0], 0, w, 0, p[2], o, p[1], P.m ?? 1);
        kusy(0, w, p[2] - 0.05, p[2] + 0.05, o, (a, e, ya, yb) => kb(a, ya, e, yb, 0, 0.08, dk(p[1], 1.1), { s: false }));
      }
      zdivo(P.mat, 0, w, p?.[2] ?? 0, H, o, P.c, P.m ?? 1);
    },
    sklo = (x0: number, x1: number, st: string) => {
      const xm = (x0 + x1) / 2,
        w = x1 - x0;
      okno(x0, oy0, x1, oy1, st, P.ram, TAB[P.tab], { zed: P.c, par: P.par, strop: H });
      if (P.obl !== undefined) {
        const A = oblouk(w, oy1 - oy0, P.obl, 6);
        cipy(xm, oy0, oy1 + 0.01, A, 0.004, P.c);
        if (P.lemO !== undefined) {
          lemO(xm, oy0, A, 0.14, 0.045, P.lemO, 0.045);
          for (const k of [-1, 1])
            pl(
              Math.min(xm + (k * w) / 2, xm + k * (w / 2 + 0.14)),
              oy0,
              Math.max(xm + (k * w) / 2, xm + k * (w / 2 + 0.14)),
              oy0 + A[0][1],
              0.045,
              P.lemO,
              0.9
            );
        }
      }
      P.samb?.(x0, oy0, x1, oy1);
    };
  na(0, 0, D, () => {
    for (const q of R) {
      if (cx > q.a && cx < q.b) continue;
      const w = q.b - q.a,
        [n, ww] = w >= 5 ? (P.roz ?? [2, 1.15]) : [1, hasWindow(q.type) ? Math.min(P.roz?.[1] ?? 1.1, w - 0.8) : 0.5],
        pw = w / n;
      for (let i = 0; i < n; i++) {
        const x = q.a + (i + 0.5) * pw,
          st = stavOkna(b.ruin);
        if (!hasWindow(q.type)) {
          ot.push([x - 0.28, 1.3, x + 0.28, 1.85]);
          potom.push(() => okno(x - 0.28, 1.3, x + 0.28, 1.85, r.ch(0.25) ? 'broken' : 'dark', P.ram, TAB.jedno, { par: P.par, klid: true }));
          continue;
        }
        ot.push([x - ww / 2, oy0, x + ww / 2, oy1]);
        potom.push(() => {
          sklo(x - ww / 2, x + ww / 2, st);
          if (P.okn) okenice(x - ww / 2, oy0, x + ww / 2, oy1, P.okn[0], P.okn[1], Math.min(0.48, (pw - ww) / 2 - 0.1), P.samb ? 0.15 : 0.02);
        });
        sviti(d, 0, 0, q, x - ww / 2, oy0, x + ww / 2, oy1, 0, false, st);
      }
    }
    zed(L, ot);
    P.lic?.(cx);
    potom.forEach(q => q());
    if (b.y0) schody(cx, 1.25, b.y0, 1.75, '#8a7a62');
    P.vchod(cx);
    if (stT) na(0, -(b.y0 ?? 0), 0, () => uVchodu(cx, stT, 0, L, Math.min(2.75, H - 0.2)));
    if (ruin > 0.4) for (let i = 0; i < 2; i++) strely(r.f(S.a + 0.5, S.b - 0.5), r.f(0.6, H - 0.4), 1.6, 0.9, 7);
  });
  naStit(vs > 0 ? L : 0, 0, D, () => {
    const o = (P.stitO ?? [0.3, 0.7]).map((k): Otvor => [D * k - 0.48, oy0, D * k + 0.48, oy1]),
      dira = ruin > 0.62 && r.ch(0.6);
    if (dira) o.splice(0, o.length, [D * 0.3, 0, D * 0.68, 2.55]);
    zed(D, o);
    if (dira) hole(g, r, D * 0.3, 0, D * 0.68, 2.55);
    else for (const q of o) sklo(q[0], q[2], stavOkna(b.ruin));
    P.stit?.(D, H);
  });
  const zc = dk(P.c, 0.8);
  q4(g, [L, 0, 0], [0, 0, 0], [0, H, 0], [L, H, 0], zc);
  vs > 0 ? q4(g, [0, 0, 0], [0, 0, D], [0, H, D], [0, H, 0], zc) : q4(g, [L, 0, D], [L, 0, 0], [L, H, 0], [L, H, D], zc);
  P.strecha(H, cx);
  na(0, 0, D, () => na(0, -(b.y0 ?? 0), 0, () => P.dvur?.(cx, S.a, S.b)));
  kuly(d);
}
/** Chalupa zezadu: holá zeď s obyčejnými okny a štít. */
function zadChalupy(d: Dum, P: Cha, R: Run[]) {
  const { b } = d,
    { L, D } = b,
    H = P.H ?? 2.95,
    [y0, y1] = P.okno ?? [0.84, 2.04],
    stena = (W: number, O: Otvor[]) => {
      const p = P.podez;
      if (p) zdivo(p[0], 0, W, 0, p[2], O, p[1], P.m ?? 1);
      zdivo(P.mat, 0, W, p?.[2] ?? 0, H, O, P.c, P.m ?? 1);
      for (const q of O) {
        okno(q[0], q[1], q[2], q[3], stavOkna(b.ruin), P.ram, TAB[P.tab], { zed: P.c, par: P.par, klid: true });
        P.samb?.(...q);
      }
    };
  na(0, 0, D, () => {
    const O: Otvor[] = [];
    for (const q of R) {
      if (!hasWindow(q.type)) continue;
      const w = q.b - q.a,
        n = w >= 5 ? 2 : 1,
        ww = Math.min(P.roz?.[1] ?? 1.1, w - 0.8) / 2;
      for (let i = 0; i < n; i++) {
        const x = q.a + ((i + 0.5) * w) / n,
          o: Otvor = [x - ww, y0, x + ww, y1];
        O.push(o);
        sviti(d, 0, 0, q, ...o, 0, false, 'dark');
      }
    }
    stena(L, O);
  });
  naStit(vs > 0 ? L : 0, 0, D, () => stena(D, [[D * 0.5 - 0.48, y0, D * 0.5 + 0.48, y1]]));
  kuly(d);
}
const CHA: Record<string, (d: Dum) => Cha | Tvarna> = {
  sever: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#d0d5d3',
      k = (b.seed >>> 6) % 4,
      c = ['#a2492f', '#c08a3e', '#2f7f82', '#3f6d92'][k],
      st = ['#4f7078', '#7a3f30', '#5a6a70'][(b.seed >>> 9) % 3];
    if (v === 1) return barak(d, { plech: '#8d979b', pas: ['#b8602e', '#2f7f82', '#a2492f', '#c79a48'][k], celo: c, li: bi, dv: '#4a2c22' });
    return {
      mat: 'prkna',
      c,
      H: v === 2 ? 3.05 : 2.95,
      podez: ['kamen', '#6f6c64', 0.4],
      ram: bi,
      tab: 'sest',
      roz: [3, 0.98],
      samb: SAMB.pruh(bi, 0.16),
      par: bi,
      vchod: cx => VCHOD.tambur(cx, { c: '#7a5a3a', c2: '#c3b48e', dv: '#4a2c22', no: b.no, s: 0 }),
      lic: () => {
        for (const x of [0.18, L - 0.18]) kb(x - 0.18, 0, x + 0.18, 2.95, 0, 0.12, bi, { v: true });
      },
      stit: (W, H) => {
        for (const x of [0.18, W - 0.18]) kb(x - 0.18, 0, x + 0.18, H, 0, 0.12, bi, { v: true });
        hranice(W * 0.36, W * 0.64, 1.5);
      },
      strecha: H => {
        const K = kryt(b, 'plech', st, 1);
        if (v === 0) {
          const w = L / 2,
            h = 4.5;
          sedlo2(w, H, 0.1, D, w, h, K, bi, () => {
            trojstit('prkna', -w, w, 0, h, dk(c, 1.1));
            kb(-w, -0.12, w, 0.14, 0, 0.16, bi, { s: vs > 0 });
            krajka(-w, w, -0.1, -0.28, 0.42, 0.17, bi);
            for (const x of [-0.95, 0.95])
              (okno(x - 0.42, 0.55, x + 0.42, 1.7, stavOkna(b.ruin), bi, TAB.kriz, { klid: true, par: bi, d: -0.05 }),
                SAMB.pruh(bi, 0.14)(x - 0.42, 0.55, x + 0.42, 1.7));
            slunce(2.35, 0.34, 1.05, 9, bi, dk(c, 0.6));
          });
          na(w, H, D, () => krajkaSt(w, h, bi));
          for (const q of [-1, 1]) nos(g, [w - q * 0.45, H + h - 0.35, D + 0.36], [w + q * 0.62, H + h + 1.1, D + 0.36], 0.13, 0.13, bi);
          komin(w + vs * 1.7, H + h * 0.4, D * 0.5, h * 0.66, '#8a5a44', { w: 0.8, hlava: bi, kour: 1 });
        } else {
          const h = 3.9,
            T = sedlo(0, L, 0, D, H, h, { ...K, pr: 0.32, ps: 0.45, prk: bi });
          naStit(vs > 0 ? L : 0, 0, D, () => {
            trojstit('prkna', 0, D, H, h, dk(c, 1.1));
            kb(0, H - 0.12, D, H + 0.12, 0, 0.13, bi, { s: vs > 0 });
            okno(D / 2 - 0.45, H + 0.6, D / 2 + 0.45, H + 1.75, stavOkna(b.ruin), bi, TAB.kriz, { klid: true, par: bi, d: -0.05 });
            SAMB.pruh(bi, 0.15)(D / 2 - 0.45, H + 0.6, D / 2 + 0.45, H + 1.75);
          });
          const x = d.doors[0].u > L / 2 ? L * 0.36 : L * 0.64;
          pricny(x, H, D + 0.18, 1.8, 2.3, T, { typ: 'plech', c: st, m: 0.9 }, bi, bi, () => {
            trojstit('prkna', -1.8, 1.8, 0, 2.3, dk(c, 1.1));
            kruh(0, 0.85, 0.48, 0.06, bi, 12);
            kruh(0, 0.85, 0.33, 0.07, '#1c2830', 10, 0.33, '#101518', -0.9);
          });
          komin(L - x, H + h * 0.4, D * 0.4, h * 0.85, '#8a5a44', { w: 0.85, hlava: bi, kour: 1 });
          antena(x + 1.2, H + h * 0.75, D * 0.42, 2.4);
        }
      },
      dvur: (_, a, e) => {
        if (v === 2) susakRyb(a + 0.7, e - 0.8, 1);
        else lodka((a + e) / 2 + vs * 0.8, 0, 1, 3.1, ['#d0d5d3', '#8a4a32', '#a2492f', '#c79a48'][k], '#2f5f6a');
      }
    };
  },
  stred: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#ddd7c6',
      k = (b.seed >>> 6) % 4,
      c = ['#c9ab62', '#8fa57e', '#a9b9c0', '#c98f6a'][k],
      ok = ['#4f7a5c', '#3f6f8a', '#8a4434', '#5a6a8a'][(k + (b.seed >>> 9)) % 4],
      st = ['#5d7a66', '#7a4434', '#5f6a70'][(b.seed >>> 11) % 3];
    let T = 0;
    return {
      mat: 'prkna',
      c,
      H: v === 1 ? 2.95 : 3.1,
      podez: ['cihla', '#8a5a48', 0.36],
      ram: bi,
      tab: 'sest',
      roz: [3, 0.9],
      okno: [0.86, 2.0],
      samb: SAMB.vyrez(bi, ok, v, 0.15),
      okn: v === 1 ? [ok, dk(ok, 0.72)] : undefined,
      par: bi,
      vchod: cx => {
        dvere(cx, '#6a4a30', 'kazety', { c2: dk(ok, 1.1) });
        zaprazi(cx, 1.36, 1.35, 2.5, bi, ok);
        strisk(
          cx,
          1.75,
          2.62,
          1.05,
          1.6,
          { typ: 'plech', c: st, m: 0.55 },
          bi,
          () => (
            trojstit('desky', -1.5, 1.5, 0, 0.95, dk(c, 1.05), 0.8),
            g.push().s(0.62, 0.62, 1),
            slunce(0.1, 0.35, 1.15, 7, bi, ok, 0.04),
            g.pop()
          ),
          v === 1 ? 99 : 3.1,
          v === 0 ? 0.68 : 2.6
        );
        cislo(cx + 1.05 + 0.55, 1.6, 0.03, b.no);
      },
      lic: () => {
        for (const x of [0.16, L - 0.16]) kb(x - 0.16, 0, x + 0.16, 3, 0, 0.1, bi, { v: true });
        krajka(0.3, L - 0.3, 2.92, -0.22, 0.36, 0.05, bi);
      },
      stitO: v === 0 ? [] : [0.3, 0.7],
      stit: (W, H) => {
        for (const x of [0.16, W - 0.16]) kb(x - 0.16, 0, x + 0.16, H, 0, 0.1, bi, { v: true });
        if (v === 0) veranda(W * 0.16, W * 0.84, 1.3, 2.35, c, bi, { typ: 'plech', c: st, m: 0.8 });
      },
      strecha: (H, cx) => {
        const K = kryt(b, 'plech', st, 1),
          X = cx > L / 2 ? L * 0.36 : L * 0.64;
        if (v === 1) {
          const w = L / 2,
            h = 3.7;
          sedlo2(w, H, 0.1, D, w, h, K, bi, () => {
            trojstit('desky', -w, w, 0, h, dk(c, 1.06), 1);
            kb(-w, -0.1, w, 0.14, 0, 0.18, bi, { s: vs > 0 });
            krajka(-w, w, -0.08, -0.26, 0.36, 0.19, bi);
            okno(-0.5, 0.55, 0.5, 1.7, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: bi, d: -0.05 });
            SAMB.vyrez(bi, ok, 0, 0.16)(-0.5, 0.55, 0.5, 1.7);
            for (const s of [-1, 1])
              for (const [x, y] of [
                [1.35, 0.7],
                [2.1, 0.45],
                [1.3, 1.3]
              ])
                kos(s * x, y, 0.4, 0.5, 0.05, ok);
          });
          na(w, H, D, () => krajkaSt(w, h, bi));
          konik(w, H + h + 0.1, D + 0.1, bi);
          komin(w - vs * 1.5, H + h * 0.4, D * 0.45, h * 0.72, '#8a5244', { w: 0.75, hlava: bi, kour: 0.9 });
        } else if (v === 0) {
          const h = 2.7;
          T = valba(0, L, 0, D, H, h, { ...K, pr: 0.35, prk: bi, hb: 3 });
          pricny(X, H + 0.02, D + 0.12, 1.75, 2.2, T, { typ: 'plech', c: st, m: 0.8 }, bi, bi, () => {
            trojstit('desky', -1.75, 1.75, 0, 2.2, dk(c, 1.06), 0.9);
            const A = oblouk(1, 1.15, 0, 6);
            mn(
              A.map(([p, q]): V2 => [p, 0.35 + q])
                .concat([
                  [0.5, 0.35],
                  [-0.5, 0.35]
                ] as V2[])
                .reverse(),
              0.05,
              SKLO,
              0.1,
              -0.9
            );
            lemO(0, 0.35, A, 0.14, 0.08, bi, 0.05);
            pl(-0.04, 0.35, 0.04, 1.5, 0.07, bi);
            pl(-0.62, 0.22, 0.62, 0.36, 0.09, bi);
          });
          komin(L - X, H + 0.7, D * 0.4, 2.3, '#8a5244', { w: 0.75, hlava: bi, kour: 0.9 });
          spice(L / 2 + vs * (L / 2 - 3), H + h, D / 2, 0.8, '#5a6a5a', 'kohout');
        } else {
          const O = lomena(0, L, 0, D, H, 4, { ...K, prk: bi, kraj: bi });
          naStit(vs > 0 ? L : 0, 0, D, () => {
            zedObrys(
              D / 2,
              y => sirka(O, y - H),
              H,
              H + 3.95,
              0.24,
              [],
              i => dk(c, i % 2 ? 1.08 : 0.94),
              -0.01
            );
            kb(0, H - 0.1, D, H + 0.12, 0, 0.14, bi, { s: vs > 0 });
            for (const u of [-1.1, 1.1])
              (okno(D / 2 + u - 0.45, H + 0.6, D / 2 + u + 0.45, H + 1.8, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: bi, d: -0.05 }),
                SAMB.vyrez(bi, ok, 1, 0.14)(D / 2 + u - 0.45, H + 0.6, D / 2 + u + 0.45, H + 1.8));
          });
          // balkonek ve vikýři
          na(X, H, D - 0.35, () => {
            kr(-1.3, -0.1, 1.3, 2, -1.6, 0, dk(c, 1.04), bi);
            pl(-0.55, 0.05, 0.55, 1.85, 0.01, bi);
            for (const s of [-1, 1]) pl(s < 0 ? -0.47 : 0.04, 0.12, s < 0 ? -0.04 : 0.47, 1.76, 0.02, SKLO, 0.6, 1.5, 0.1, -0.9);
          });
          na(0, 0, D - 2.2, () =>
            strisk(X, 1.65, H + 1.98, 0.95, 2.35, { typ: 'plech', c: st, m: 0.7 }, bi, () => trojstit('desky', -1.4, 1.4, 0, 0.85, dk(c, 1.05), 0.8))
          );
          komin(L - X, H + 2.4, D * 0.4, 2.6, '#8a5244', { w: 0.75, hlava: bi, kour: 0.9 });
        }
        void T;
      },
      dvur: (_, a, e) => (
        palisada(a + 0.25, e - 0.25, 1.25, v === 1 ? '#c9c3b2' : ok, { kvet: r.pick(['#b8412f', '#c98aa0', '#d2b04a']) }),
        v === 2 && kadlub(vs > 0 ? L - 0.1 : 0.1, 0.5)
      )
    };
  },
  povolzi: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#d6d0c0',
      ci = ['#9a4430', '#a5532f', '#8a3f34'][(b.seed >>> 6) % 3],
      ok = ['#3f7a5a', '#3a6a92', '#a8602c'][(b.seed >>> 8) % 3],
      dr = '#a07448',
      st = ['#4c7060', '#7c3f30', '#5c7284'][(b.seed >>> 10) % 3];
    return {
      mat: v === 0 ? 'cihla' : 'srub',
      c: v === 0 ? ci : dr,
      m: v === 0 ? 1.1 : 1,
      H: 3.05,
      podez: v === 0 ? ['kvadry', '#a59a86', 0.45] : ['cihla', ci, v === 1 ? 0.72 : 0.5],
      ram: bi,
      tab: 'kriz',
      roz: [3, 0.92],
      okno: [0.88, 2.02],
      obl: v === 0 ? -0.14 : undefined,
      samb: v === 0 ? SAMB.cihla(bi, dk(bi, 0.88), true) : SAMB.vyrez(bi, ok, (v + 1) % 3, 0.16),
      okn: v === 1 ? [ok, dk(ok, 0.7)] : undefined,
      par: bi,
      vchod: cx => {
        if (v === 0) return VCHOD.kokosnik(cx, { c: ci, c2: bi, dv: '#3f5a4c', no: b.no, s: 0 });
        dvere(cx, '#5a3a26', 'prkna', { c2: ok });
        zaprazi(cx, 1.36, 1.35, 2.5, dk(dr, 1.05), bi);
        if (v === 1)
          strisk(
            cx,
            1.75,
            2.62,
            1.2,
            1.6,
            { typ: 'prkna', c: '#6d5638', m: 0.7 },
            bi,
            () => (trojstit('desky', -1.5, 1.5, 0, 1.08, dr, 0.8), kruh(0, 0.38, 0.24, 0.05, ok, 8))
          );
        cislo(cx + 1.62, 1.55, 0.1, b.no);
      },
      lic: () => {
        if (v) return zhlavi([0.14, L - 0.14], v === 1 ? 0.78 : 0.56, 3.05, dr);
        for (const x of [0.28, L - 0.28])
          for (let k = 0; k < 6; k++) pl(x - (k % 2 ? 0.18 : 0.28), 0.5 + k * 0.42, x + (k % 2 ? 0.18 : 0.28), 0.5 + (k + 1) * 0.42, 0.035, bi);
        rimsa(0, L, 2.68, 0.32, 0.34, bi, { zub: bi, krok: 0.45 });
      },
      stit: (W, H) => {
        if (v) zhlavi([0.14, W - 0.14], v === 1 ? 0.78 : 0.56, H, dr);
        else {
          rimsa(0, W, 2.68, 0.32, 0.34, bi, { zub: bi, krok: 0.45 });
          for (const x of [0.28, W - 0.28])
            for (let k = 0; k < 6; k++) pl(x - (k % 2 ? 0.18 : 0.28), 0.5 + k * 0.42, x + (k % 2 ? 0.18 : 0.28), 0.5 + (k + 1) * 0.42, 0.035, bi);
        }
      },
      strecha: (H, cx) => {
        const K = kryt(b, 'plech', st, 1),
          X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 0) {
          valba(0, L, 0, D, H, 2.6, { ...K, pr: 0.36, prk: bi, hb: 3 });
          na(X, H - 0.05, D + 0.1, () => {
            silueta(0, 0, kokos(2, 2.3), ci, bi, 0.6, 0.18);
            silueta(0, 0.1, kokos(1.25, 1.45), dk(ci, 0.85), bi, 0, 0.13);
            kruh(0, 0.62, 0.36, 0.12, bi, 12);
            kruh(0, 0.62, 0.24, 0.13, '#1c2830', 10, 0.24, '#101518', -0.9);
          });
          komin(L - X, H + 0.7, D * 0.4, 2.4, ci, { w: 0.85, hlava: bi, kour: 1 });
        } else if (v === 1) {
          const w = L / 2,
            h = 4.1;
          sedlo2(w, H, 0.1, D, w, h, K, bi, () => {
            trojstit('desky', -w, w, 0, h, dk(dr, 1.02), 1);
            kb(-w, -0.1, w, 0.2, 0, 0.2, bi, { s: vs > 0 });
            krajka(-w, w, -0.08, -0.32, 0.44, 0.21, bi);
            slunce(0.24, 0.62, 2.1, 13, bi, ok);
            const A = oblouk(0.9, 0.62, 0, 6);
            mn(
              A.map(([p, q]): V2 => [p, 0.26 + q])
                .concat([
                  [0.45, 0.26],
                  [-0.45, 0.26]
                ] as V2[])
                .reverse(),
              0.09,
              SKLO,
              0.1,
              -0.9
            );
          });
          na(w, H, D, () => krajkaSt(w, h, bi, 17));
          komin(w + vs * 1.6, H + h * 0.4, D * 0.45, h * 0.7, ci, { w: 0.85, hlava: bi, kour: 1 });
        } else {
          // terem: světnička nad zápražím pod vysokým stanem
          const h = 3.2;
          sedlo(0, L, 0, D, H, h, { ...K, pr: 0.32, ps: 0.45, prk: bi, kraj: bi });
          naStit(
            vs > 0 ? L : 0,
            0,
            D,
            () => (
              trojstit('desky', 0, D, H, h, dk(dr, 1.02), 1),
              okno(D / 2 - 0.4, H + 0.5, D / 2 + 0.4, H + 1.5, stavOkna(b.ruin), bi, TAB.kriz, { klid: true, par: bi, d: -0.05 }),
              SAMB.vyrez(bi, ok, 0, 0.14)(D / 2 - 0.4, H + 0.5, D / 2 + 0.4, H + 1.5)
            )
          );
          vezik(cx - 1.5, cx + 1.5, D - 1.9, D + 1.3, 2.6, 5, dr, (w, hh) => {
            zdivo('srub', 0, w, 0.1, hh, [], dr, 0.9);
            kb(-0.05, 0, w + 0.05, 0.16, 0, 0.12, bi, { s: vs > 0 });
            krajka(0, w, 0, -0.24, 0.3, 0.1, bi);
            for (const u of [0.12, w - 0.12]) kb(u - 0.12, 0, u + 0.12, hh, 0, 0.12, bi, { v: true });
            okno(w / 2 - 0.42, 0.75, w / 2 + 0.42, 1.8, 'dark', bi, TAB.kriz, { klid: true, par: bi, d: -0.09 });
            SAMB.vyrez(bi, ok, 1, 0.14)(w / 2 - 0.42, 0.75, w / 2 + 0.42, 1.8);
          });
          stan(cx, D - 0.3, 5, 1.85, 2.7, 4, { ...K, m: 0.8, plachta: undefined });
          spice(cx, 7.6, D - 0.3, 0.8, bi, 'kohout');
          komin(X, H + h * 0.4, D * 0.4, h * 0.85, ci, { w: 0.85, hlava: bi, kour: 1 });
        }
      },
      dvur: (_, a, e) =>
        v === 1 ? palisada(a + 0.25, e - 0.25, 1.25, bi, { kvet: '#c98aa0' }) : (lavicka(a + 0.6, a + 2.4, ok), kadlub(e - 0.5, 0.6))
    };
  },
  ural: d => {
    const { b, v } = d,
      { L, D } = b,
      sr = ['#8c6a4e', '#806854', '#96704e'][(b.seed >>> 6) % 3],
      oc = '#6a4a38',
      re = ['#8a4a2c', '#74503c', '#9a5a30'][(b.seed >>> 8) % 3],
      li = '#a59c88';
    return {
      mat: v === 1 ? 'kvadry' : 'srub',
      c: v === 1 ? '#7f7a70' : sr,
      H: 3.0,
      podez: ['kamen', '#5f5c56', v === 1 ? 0.3 : 0.55],
      ram: li,
      tab: v === 1 ? 'devet' : 'sest',
      roz: v === 1 ? [2, 1.35] : [3, 0.88],
      okno: [0.88, 2.0],
      samb: v === 1 ? SAMB.ocel(oc, '#7f7a70') : SAMB.pruh(li, 0.15),
      par: li,
      vchod: cx => {
        if (v === 1) return VCHOD.ocel(cx, { c: oc, c2: re, dv: '#4a3a30', no: b.no, s: 0 });
        dvere(cx, '#4a3426', 'prkna', { c2: re });
        zaprazi(cx, 1.36, 1.3, 2.46, dk(sr, 1.15), li, false);
        v === 0
          ? strisk(cx, 1.75, 2.56, 0.85, 1.55, { typ: 'plech', c: re, m: 0.6 }, dk(sr, 1.2), () => trojstit('desky', -1.5, 1.5, 0, 0.75, sr, 0.8))
          : pult(cx - 1.55, cx + 1.55, 1.4, 2.95, 2.56, { typ: 'plech', c: re, m: 0.7 }, dk(sr, 1.2));
        cislo(cx + 1.62, 1.55, 0.1, b.no);
      },
      lic: () => v !== 1 && zhlavi([0.14, L - 0.14], 0.6, 3, sr),
      stitO: [],
      stit: W => {
        // uhelna a dřevo pod rezavým plechem
        kr(0.3, 0, W * 0.5, 0.75, 0.1, 1.25, '#4f4236', '#1a1a1c');
        for (let i = 0; i < 12; i++)
          kr(r.f(0.4, W * 0.46), 0.7, r.f(0.55, W * 0.48), r.f(0.85, 1.25), r.f(0.2, 0.5), r.f(0.7, 1.1), r.pick(['#1b1b1e', '#26262a', '#111113']));
        hranice(W * 0.54, W - 0.3, 1.45, 1);
        for (const x of [0.2, W * 0.52, W - 0.2]) kr(x - 0.08, 0, x + 0.08, 2.05, 1.2, 1.36, dk(sr, 1.1));
        pult(0.1, W - 0.1, 1.4, 2.85, 2.05, { typ: 'plech', c: re, m: 0.9 }, dk(sr, 1.2));
      },
      strecha: (H, cx) => {
        const K = kryt(b, v === 1 ? 'eternit' : 'plech', v === 1 ? '#7a7872' : re, 1),
          X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 0) {
          const w = L / 2,
            h = 3.9;
          sedlo2(w, H, 0.1, D, w, h, K, dk(sr, 1.25), () => {
            trojstit('desky', -w, w, 0, h, dk(sr, 1.12), 1.1);
            kb(-w, -0.1, w, 0.14, 0, 0.16, dk(sr, 1.3), { s: vs > 0 });
            okno(-0.45, 0.6, 0.45, 1.6, stavOkna(b.ruin), li, TAB.kriz, { klid: true, par: li, d: -0.05 });
            SAMB.pruh(li, 0.14)(-0.45, 0.6, 0.45, 1.6);
            // plechové záplaty
            for (let i = 0; i < 3; i++) pl(r.f(-2.6, -1), 0.3 + i * 0.4, r.f(-0.9, -0.6), 0.7 + i * 0.4, 0.05, od(re, 0.15));
          });
          komin(w + vs * 1.6, H + h * 0.35, D * 0.45, h * 0.8, '#6d4236', { w: 1, d: 0.9, kour: 1.2 });
        } else {
          const h = v === 1 ? 2.6 : 3.4;
          sedlo(0, L, 0, D, H, h, { ...K, pr: 0.32, ps: 0.4, prk: dk(sr, 1.25) });
          naStit(vs > 0 ? L : 0, 0, D, () => {
            trojstit(v === 1 ? 'kvadry' : 'desky', 0, D, H, h, v === 1 ? '#7f7a70' : dk(sr, 1.12), 1.1);
            okno(D / 2 - 0.45, H + 0.4, D / 2 + 0.45, H + 1.4, stavOkna(b.ruin), li, TAB.kriz, { klid: true, par: li, d: v === 1 ? -0.08 : -0.05 });
          });
          if (v === 1) {
            // hutnický domek: tovární komínek a potrubí přes střechu
            g.push().t(X, H + 0.8, D * 0.38);
            g.lathe(
              [
                [0.62, 0],
                [0.42, 5.2],
                [0.54, 5.3],
                [0.54, 5.7]
              ],
              '#7a4a36',
              { seg: 10, ao: 0.1 }
            );
            for (const y of [1.6, 3.4]) g.at(0, y, 0, g => g.cyl(0.56, 0.58, 0.2, '#3c2a22', { seg: 10, open: true }));
            g.pop();
            dym(X, H + 6.6, D * 0.38, 1.5);
            teplovod(
              [
                [L - X, H - 0.2, D + 0.5],
                [L - X, H + 0.9, D + 0.5],
                [L - X, H + 2.2, D * 0.5]
              ],
              0.2,
              re
            );
          } else komin(X, H + h * 0.4, D * 0.4, h * 0.95, '#6d4236', { w: 1, d: 0.9, kour: 1.2 });
        }
      },
      dvur: (_, a, e) => {
        kramy(a + 0.6, 0, 0.7);
        // kola od důlního vozíku
        for (const x of [e - 1.2, e - 0.75]) {
          const q = x;
          g.push()
            .t(q, 0.42, 0.35 + (q - e + 1.2) * 0.3)
            .rx(-0.18);
          kruh(0, 0, 0.42, 0, '#4a3a32', 12);
          kruh(0, 0, 0.3, 0.015, dk(re, 0.8), 10, 0.3, '#2a201a');
          kruh(0, 0, 0.1, 0.03, '#8a7a68', 6);
          g.pop();
        }
      }
    };
  },
  zsibir: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#d3d5cf',
      mo = '#3576b2',
      or = '#dc7428',
      k = (b.seed >>> 6) % 3;
    /** Žlutá plynová trubka: u domu nahoře, před dveřmi do brány. */
    const plyn = (x0: number, x1: number, z: number) =>
      trub(
        [
          [x0, 0, z],
          [x0, 2.75, z],
          [x1, 2.75, z],
          [x1, 0, z]
        ],
        0.085,
        '#c9a02c',
        6
      );
    if (v === 1)
      return (cx, a, e, ok) => {
        // naftařské sudy: dva ležící válce s kulatými okny
        const R = 2.08,
          yc = 2.42,
          c = [or, mo, '#c9a02c'][k],
          c2 = [mo, or, '#a2492f'][k],
          n = 16;
        for (const zc of [D - R - 0.1, D - 3 * R - 0.02]) {
          patch(
            g,
            n,
            9,
            (u, w) => [w * L, yc + Math.sin(u * TAU) * R, zc + Math.cos(u * TAU) * R],
            (p, _, w) =>
              dk(
                Math.abs(w - 0.5) < 0.06 ? bi : mx(c, '#6b3a20', nz2(p[0] * 0.9 + b.no, p[1] * 1.4 + zc) > 0.7 ? 0.45 : 0.03),
                lp(0.72, 1.08, (p[1] - yc) / R / 2 + 0.5)
              ),
            { wrap: true, flip: true, e: -0.12, j: 0.04 }
          );
          for (const x of [0.06, L * 0.25, L * 0.75, L - 0.06])
            for (let i = 0; i < n; i++) {
              const P = (t: number, dx: number): V3 => [x + dx, yc + Math.sin((t / n) * TAU) * R * 1.03, zc + Math.cos((t / n) * TAU) * R * 1.03];
              q4(g, P(i, -0.1), P(i, 0.1), P(i + 1, 0.1), P(i + 1, -0.1), c2);
            }
          naStit(vs > 0 ? L : 0, zc - R, zc + R, () => {
            kruh(R, yc, R, 0.01, bi, n);
            kruh(R, yc, R * 0.86, 0.02, c, n, R * 0.86, dk(c, 1.1));
            kruh(R, yc + 0.25, 0.62, 0.04, bi, 12);
            kruh(R, yc + 0.25, 0.47, 0.05, '#2c3f4a', 12, 0.47, '#141c22', -0.95);
            pl(R - 0.035, yc - 0.2, R + 0.035, yc + 0.7, 0.06, bi);
            for (const y of [yc - R * 0.62, yc + R * 0.66]) pl(R - 0.9, y - 0.09, R + 0.9, y + 0.09, 0.03, c2);
          });
          // odvrácené dno, vidět je jen z očí
          na(
            vs > 0 ? 0 : L,
            0,
            zc,
            () => {
              kruh(0, yc, R, 0.01, bi, n);
              kruh(0, yc, R * 0.86, 0.02, c, n, R * 0.86, dk(c, 1.1));
              for (const y of [yc - R * 0.62, yc + R * 0.66]) pl(-0.9, y - 0.09, 0.9, y + 0.09, 0.03, c2);
            },
            vs > 0 ? -PI / 2 : PI / 2
          );
          for (const x of [0.9, L / 2, L - 0.9])
            for (const s of [-1, 1]) kr(x - 0.2, 0, x + 0.2, 0.95, zc + s * 0.95 - 0.22, zc + s * 0.95 + 0.22, '#5d574c');
          q4(g, [0, 0.4, zc - 1.2], [L, 0.4, zc - 1.2], [L, 0.4, zc + 1.2], [0, 0.4, zc + 1.2], '#1a1a1a');
        }
        na(0, 0, D, () => {
          for (let i = 0; i < 2; i++) {
            const x = lp(a, e, i ? 0.72 : 0.28);
            kasna(x - 0.55, 1.35, x + 0.55, 2.25, 0.62, c2, 0.16);
            ok(x - 0.55, 1.35, x + 0.55, 2.25, 0, { par: bi });
          }
          // vchodová bedna mezi sudem a ulicí
          kb(cx - 1.32, 0, cx - 1.05, 2.6, -1.5, 0, bi, { b: true });
          kb(cx + 1.05, 0, cx + 1.32, 2.6, -1.5, 0, bi, { b: true });
          kb(cx - 1.05, 2.3, cx + 1.05, 2.6, -1.5, 0, c2, { s: false });
          dvere(cx, c2, 'sklo');
          kb(cx - 1.5, 2.6, cx + 1.5, 2.74, -1.5, 0.75, bi, { s: vs > 0 });
          if (zima) (previs(cx - 1.5, cx + 1.5, 2.76, 0.74, 0.12), ledy(cx - 1.5, cx + 1.5, 2.62, 0.76, 1.2));
          cislo(cx + 1.85, 1.7, -0.3, b.no);
          plyn(a + 0.3, vs > 0 ? L + 0.4 : a + 3, 0.7);
        });
        const X = L * 0.5 + vs * L * 0.3;
        trub(
          [
            [X, yc + R - 0.2, D - R - 0.1],
            [X, yc + R + 1.5, D - R - 0.1]
          ],
          0.15,
          '#5a5550',
          7
        );
        g.at(X, yc + R + 1.5, D - R - 0.1, g => g.cyl(0.02, 0.3, 0.24, '#4a4540', { seg: 7 }));
        dym(X, yc + R + 1.8, D - R - 0.1, 1);
        antena(L * 0.5 - vs * 1.5, yc + R - 0.1, D - 3 * R, 3);
        cervene(L * 0.5 - vs * 3.4, yc + R - 0.1, D - R, 1.3);
      };
    return {
      mat: 'hladka',
      c: [bi, '#b4c2c8', '#cfc4a4'][k],
      H: 3.05,
      podez: ['hladka', v === 2 ? or : mo, 0.45],
      ram: bi,
      tab: 'tri',
      roz: [2, 1.55],
      okno: [0.92, 2.1],
      par: bi,
      vchod: cx => VCHOD.markyza(cx, { c: bi, c2: or, dv: '#33566e', no: b.no, s: 0 }),
      lic: () => {
        const n = Math.round(L / 1.5);
        for (let i = 0; i <= n; i++) pl(Math.max(0, (i * L) / n - 0.05), 0.45, Math.min(L, (i * L) / n + 0.05), 3.05, 0.008, dk(mo, 1.2));
        for (const x of [0.12, L - 0.12]) kb(x - 0.12, 0, x + 0.12, 3.05, 0, 0.12, mo, { v: true });
        // oranžový pruh pod okny
        for (let i = 0; i < n; i++) pl((i * L) / n + 0.1, 0.5, ((i + 1) * L) / n - 0.1, 0.8, 0.012, i % 2 ? or : mo);
      },
      stit: (W, H) => {
        for (const x of [0.12, W - 0.12]) kb(x - 0.12, 0, x + 0.12, H, 0, 0.12, mo, { v: true });
        pl(0, 0.5, W, 0.8, 0.012, or);
        talir(W * 0.5, 2.4, 0.4, 0.62);
        trub(
          [
            [W * 0.5, 2.4, 0],
            [W * 0.5, 2.4, 0.4]
          ],
          0.05,
          '#4a463e',
          4
        );
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 0) {
          const h = 2.9;
          sedlo(0, L, 0, D, H, h, { ...kryt(b, 'eternit', ['#8a8d8c', '#6d7a84', '#8a5a44'][k], 1.1), pr: 0.4, ps: 0.45, prk: or });
          naStit(vs > 0 ? L : 0, 0, D, () => {
            trojstit('desky', 0, D, H, h, mo, 1.1);
            for (let i = 0; i < 6; i++) {
              const a = (i * PI) / 3 + PI / 6;
              cara(
                D / 2 + Math.cos(a) * 0.72,
                H + 1.1 + Math.sin(a) * 0.72,
                D / 2 + Math.cos(a + PI / 3) * 0.72,
                H + 1.1 + Math.sin(a + PI / 3) * 0.72,
                0.16,
                0.06,
                bi
              );
            }
            kruh(D / 2, H + 1.1, 0.3, 0.06, or, 6);
          });
          komin(X, H + h * 0.4, D * 0.4, h * 0.8, '#8a5244', { w: 0.8, hlava: bi, kour: 1 });
          antena(L - X, H + h * 0.8, D * 0.42, 3);
          cervene(vs > 0 ? L - 0.2 : 0.2, H + h, D / 2, 1);
        } else {
          // dvě obytné buňky na sobě
          plocha(0, L, 0, D, H, { c: mo, h: 0.35, t: bi, deck: '#6d7072' });
          const x0 = cx > L / 2 ? 0.2 : L - 6.4,
            x1 = x0 + 6.2;
          vezik(x0, x1, D - 4.4, D - 0.5, H + 0.1, H + 2.7, or, (w, hh, S) => {
            const n = Math.round(w / 0.52);
            for (let i = 0; i < n; i++) pl((i * w) / n, 0.05, ((i + 0.5) * w) / n, hh - 0.2, 0.02, dk(or, 0.84));
            for (const u of [0.1, w - 0.1]) kb(u - 0.1, 0, u + 0.1, hh, 0, 0.06, bi, { v: true });
            for (const y of [0, hh - 0.2]) kb(0, y, w, y + 0.2, 0, 0.07, bi, { s: false });
            for (const u of S ? [0.5] : [0.26, 0.74])
              okno(w * u - 0.6, 0.85, w * u + 0.6, 1.9, stavOkna(b.ruin), bi, TAB.dvoj, { klid: true, par: bi, d: -0.05 });
          });
          kr(x0 - 0.15, H + 2.7, x1 + 0.15, H + 2.86, D - 4.55, D - 0.35, bi, '#8a8d8c');
          trub(
            [
              [x0 + 1, H + 2.8, D - 3.4],
              [x0 + 1, H + 4.4, D - 3.4]
            ],
            0.14,
            '#5a5550',
            7
          );
          dym(x0 + 1, H + 4.6, D - 3.4, 0.9);
          velkyTalir(x1 - 1.3, H + 2.85, D - 2.6, 0.95);
          cervene(vs > 0 ? x1 - 0.3 : x0 + 0.3, H + 2.86, D - 0.8, 1.2);
        }
      },
      dvur: (cx, a, e) => {
        plyn(cx > L / 2 ? a + 0.3 : e - 0.3, cx > L / 2 ? L + 0.25 : -0.25, 0.42);
        kramy(a + 2.4, 0, 0.7);
      }
    };
  },
  vsibir: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#d2cab4',
      k = (b.seed >>> 6) % 4,
      ok = [...SIBIR, '#d0923a'][k],
      sr = ['#94724e', '#7d6248', '#a17c54'][(b.seed >>> 8) % 3],
      pr = STARA[(b.seed >>> 10) % 3];
    return {
      mat: 'srub',
      c: sr,
      H: 3.02,
      podez: ['kamen', '#77736a', 0.32],
      ram: bi,
      tab: 'sest',
      roz: [3, 0.86],
      okno: [0.92, 1.98],
      samb: SAMB.vyrez(bi, ok, v, 0.16),
      okn: [ok, dk(ok, 0.72)],
      par: bi,
      vchod: cx => {
        dvere(cx, '#4a3626', 'prkna', { c2: ok });
        zaprazi(cx, 1.36, 1.4, 2.5, dk(sr, 1.05), bi);
        strisk(
          cx,
          1.8,
          2.6,
          1.35,
          1.7,
          { typ: 'prkna', c: pr, m: 0.7 },
          bi,
          () => (trojstit('desky', -1.5, 1.5, 0, 1.2, sr, 0.8), slunce(0.08, 0.24, 0.78, 7, bi, ok, 0.05)),
          v === 1 ? 99 : 3.02,
          1.28
        );
        cislo(cx + 1.62, 1.55, 0.1, b.no);
      },
      lic: () => zhlavi([0.14, L - 0.14], 0.34, 3.02, sr),
      stitO: v === 0 ? [0.7] : [0.3, 0.7],
      stit: (W, H) => {
        zhlavi([0.14, W - 0.14], 0.34, H, sr);
        if (v === 0) {
          // dřevník pod pultem
          hranice(0.45, W * 0.5, 1.75, 1);
          for (const x of [0.35, W * 0.52]) kr(x - 0.08, 0, x + 0.08, 2.1, 1.1, 1.26, dk(sr, 0.9));
          pult(0.2, W * 0.56, 1.3, 2.75, 2.1, { typ: 'prkna', c: pr, m: 0.8 }, bi);
        } else sane(W * 0.5, 0.8);
      },
      strecha: (H, cx) => {
        const K = kryt(b, 'prkna', pr, 1),
          X = cx > L / 2 ? L * 0.36 : L * 0.64;
        if (v === 1) {
          const w = L / 2,
            h = 5;
          sedlo2(w, H, 0.1, D, w, h, K, bi, () => {
            trojstit('desky', -w, w, 0, h, dk(sr, 0.95), 1);
            kb(-w, -0.1, w, 0.16, 0, 0.24, bi, { s: vs > 0 });
            krajka(-w, w, -0.08, -0.32, 0.42, 0.25, bi);
            for (const x of [-0.95, 0.95])
              (okno(x - 0.4, 0.66, x + 0.4, 1.7, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: bi, d: -0.05 }),
                SAMB.vyrez(bi, ok, 1, 0.15)(x - 0.4, 0.66, x + 0.4, 1.7));
            slunce(2.72, 0.32, 1, 9, bi, ok);
          });
          na(w, H, D, () => krajkaSt(w, h, bi, 18));
          konik(w, H + h + 0.1, D + 0.1, bi);
          komin(w + vs * 1.6, H + h * 0.42, D * 0.45, h * 0.66, '#8a5240', { w: 0.9, d: 0.8, kour: 1.2 });
        } else {
          const h = v === 0 ? 5.1 : 4.4,
            T =
              v === 0
                ? sedlo(0, L, 0, D, H, h, { ...K, pr: 0.3, ps: 0.55, prk: bi, kraj: bi })
                : valba(0, L, 0, D, H, h, { ...K, pr: 0.32, prk: bi, hb: 2.7 });
          if (v === 0) {
            naStit(vs > 0 ? L : 0, 0, D, () => {
              trojstit('desky', 0, D, H, h, dk(sr, 0.95), 1);
              kb(0, H - 0.1, D, H + 0.14, 0, 0.18, bi, { s: vs > 0 });
              okno(D / 2 - 0.45, H + 0.7, D / 2 + 0.45, H + 1.8, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: bi, d: -0.05 });
              SAMB.vyrez(bi, ok, 2, 0.16)(D / 2 - 0.45, H + 0.7, D / 2 + 0.45, H + 1.8);
              na(D / 2, H, 0, () => slunce(2.55, 0.28, 0.85, 7, bi, ok));
            });
            konik(vs > 0 ? L + 0.5 : -0.5, H + h + 0.1, D / 2, '#8a6a48');
          } else {
            // světnička ve střeše
            pricny(X, H, D + 0.15, 1.7, 2.6, T, { typ: 'prkna', c: pr, m: 0.8 }, bi, bi, () => {
              trojstit('desky', -1.7, 1.7, 0, 2.6, dk(sr, 1.05), 1);
              okno(-0.42, 0.5, 0.42, 1.45, 'dark', bi, TAB.sest, { klid: true, par: bi, d: -0.05 });
              SAMB.vyrez(bi, ok, 0, 0.14)(-0.42, 0.5, 0.42, 1.45);
            });
          }
          komin(v === 0 ? X : L - X, H + h * 0.42, D * 0.4, h * 0.74, '#8a5240', { w: 0.95, d: 0.8, kour: 1.2 });
        }
      },
      dvur: (_, a, e) => (v === 2 ? hranice(a + 0.6, a + 2.6, 1.05) : palisada(a + 0.3, e - 0.3, 1.2, v ? ok : '#8a7050'))
    };
  },
  jakut: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#d9d9cf',
      k = (b.seed >>> 6) % 4,
      c = v === 2 ? '#8a6c4c' : ['#c98a86', '#d0a552', '#6f9cb8', '#8fb0a0'][k],
      hn = '#7a4a34',
      mo = '#35688c',
      st = ['#8a5240', '#3f6f86', '#5a7a5c'][(b.seed >>> 9) % 3],
      y = b.y0 ?? 0;
    const pas = (w: number, Y: number) => {
      pl(0, Y, w, Y + 0.46, 0.03, bi);
      const n = Math.round(w / 0.62);
      for (let i = 0; i < n; i++)
        t3(g, [((i + 0.08) * w) / n, Y + 0.05, 0.04], [((i + 0.92) * w) / n, Y + 0.05, 0.04], [((i + 0.5) * w) / n, Y + 0.42, 0.04], i % 2 ? hn : mo);
    };
    return {
      mat: v === 2 ? 'srub' : 'prkna',
      c,
      H: 3.05,
      ram: bi,
      tab: 'tri',
      roz: v === 2 ? [3, 0.86] : [2, 1.2],
      okno: [0.86, 1.98],
      samb: SAMB.pruh(bi, 0.2),
      par: bi,
      vchod: cx => VCHOD.tambur(cx, { c: '#7d5a3a', c2: '#cbb68c', dv: '#5a3426', no: b.no, s: 0 }),
      lic: () => {
        if (v === 2) zhlavi([0.14, L - 0.14], 0, 3.05, c);
        else for (const x of [0.2, L - 0.2]) kb(x - 0.2, 0, x + 0.2, 3.05, 0, 0.12, bi, { v: true });
        pas(L, 2.44);
      },
      stit: (W, H) => {
        if (v === 2) zhlavi([0.14, W - 0.14], 0, H, c);
        else for (const x of [0.2, W - 0.2]) kb(x - 0.2, 0, x + 0.2, H, 0, 0.12, bi, { v: true });
        pas(W, 2.44);
        // zateplená trubka od sousedů
        teplovod(
          [
            [W * 0.86, -y, 0.45],
            [W * 0.86, 0.5, 0.45],
            [W * 0.14, 0.5, 0.45],
            [W * 0.14, -y, 0.45]
          ],
          0.17
        );
      },
      strecha: (H, cx) => {
        const K = kryt(b, 'plech', st, 1),
          X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 0) {
          const w = L / 2,
            h = 4.2;
          sedlo2(w, H, 0.1, D, w, h, K, bi, () => {
            trojstit('prkna', -w, w, 0, h, dk(c, 1.08));
            kb(-w, -0.1, w, 0.12, 0, 0.16, bi, { s: vs > 0 });
            lyra(0, 1.5, 2.3, 0.06, hn);
            for (const x of [-1.75, 1.75])
              (okno(x - 0.36, 0.45, x + 0.36, 1.3, stavOkna(b.ruin), bi, TAB.kriz, { klid: true, par: bi, d: -0.05 }),
                SAMB.pruh(bi, 0.13)(x - 0.36, 0.45, x + 0.36, 1.3));
          });
          for (const q of [-1, 1]) nos(g, [w - q * 0.5, H + h - 0.4, D + 0.36], [w + q * 0.75, H + h + 1.35, D + 0.36], 0.14, 0.14, '#8a6a48');
          komin(w + vs * 1.6, H + h * 0.38, D * 0.45, h * 0.74, '#8a5a44', { w: 0.85, hlava: bi, kour: 1.2 });
        } else if (v === 1) {
          const h = 3.6,
            T = sedlo(0, L, 0, D, H, h, { ...K, pr: 0.32, ps: 0.45, prk: bi });
          naStit(vs > 0 ? L : 0, 0, D, () => (trojstit('prkna', 0, D, H, h, dk(c, 1.08)), lyra(D / 2, H + 1.2, 1.7, 0.05, hn)));
          pricny(
            X,
            H,
            D + 0.15,
            1.8,
            2.3,
            T,
            { typ: 'plech', c: st, m: 0.9 },
            bi,
            undefined,
            () => (trojstit('desky', -1.8, 1.8, 0, 2.3, bi, 1), lyra(0, 0.85, 1.2, 0.05, mo))
          );
          komin(L - X, H + h * 0.4, D * 0.4, h * 0.9, '#8a5a44', { w: 0.85, hlava: bi, kour: 1.2 });
          antena(X, H + h * 0.85, D * 0.42, 2.6);
        } else {
          // srub pod nízkou drnovou střechou, na ní vysoký hliněný komín
          const h = 1.7;
          sedlo(0, L, 0, D, H, h, { ...kryt(b, 'dosek', zima ? '#8d8f86' : '#6f7a48', 1.2), pr: 0.4, ps: 0.55, prk: '#6d5236', holy: true });
          naStit(vs > 0 ? L : 0, 0, D, () => (trojstit('srub', 0, D, H, h, c), lyra(D / 2, H + 0.55, 0.9, 0.12, bi)));
          g.at(X, H + 0.5, D * 0.42, g =>
            g.lathe(
              [
                [0.62, 0],
                [0.5, 1.2],
                [0.42, 2.3],
                [0.5, 2.4]
              ],
              hx('#a59478'),
              { seg: 9 }
            )
          );
          dym(X, H + 3, D * 0.42, 1.3);
          for (const q of [-1, 1])
            nos(
              g,
              [vs > 0 ? L + 0.5 : -0.5, H + h - 0.2, D / 2 - q * 0.4],
              [vs > 0 ? L + 0.5 : -0.5, H + h + 1.2, D / 2 + q * 0.6],
              0.14,
              0.14,
              '#8a6a48'
            );
        }
      },
      dvur: (_, a, e) => {
        const x = vs > 0 ? e - 0.6 : a + 0.6;
        serge(x, 1.7, 3.4);
        serge(x - vs * 1.2, 1.7, 2.8, '#8a6a44');
        na(0, y, 0, () => ryby(a + 0.4, a + 2.4, 2.32, 0.32));
      }
    };
  }
};

/** Malovaná kytka z teček. */
function kvitek(x: number, y: number, s: number, c: Cl, z = 0.02, c2: Cl = '#c9982e') {
  for (let i = 0; i < 5; i++) kruh(x + Math.cos(i * 1.257 + 0.3) * s, y + Math.sin(i * 1.257 + 0.3) * s, s * 0.62, z, c, 6);
  kruh(x, y, s * 0.5, z + 0.006, c2, 6);
}
/** Šňůry paprik a česneku pověšené na zdi. */
function papriky(x0: number, x1: number, y: number, z: number) {
  kb(x0 - 0.1, y, x1 + 0.1, y + 0.05, z - 0.03, z + 0.03, '#4a3c2c', { s: false });
  for (let x = x0; x <= x1; x += 0.24) {
    const n = r.int(4, 7),
      c = r.pick(['#a32a1c', '#8c3418', '#c0682a', '#cfc4a8']);
    for (let i = 0; i < n; i++) kos(x + (i % 2 ? 0.035 : -0.035), y - 0.1 - i * 0.15, 0.15, 0.22, z + 0.03 + i * 0.002, od(c, 0.14));
  }
}
Object.assign(CHA, {
  dalny: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#d3d6d0',
      mo = '#1f5f8c',
      k = (b.seed >>> 6) % 3,
      c = v === 0 ? bi : v === 1 ? ['#4f8fae', '#5a9c9c', '#3f6f92'][k] : bi,
      li = c === bi ? mo : '#dde0dc',
      st = [mo, '#4f8fae', '#7a4a34'][(b.seed >>> 9) % 3];
    return {
      mat: 'prkna',
      c,
      H: 3,
      podez: ['kamen', '#6d7072', 0.42],
      ram: '#dde0dc',
      tab: 'kriz',
      roz: [2, 1.15],
      okno: [0.88, 2.06],
      samb: SAMB.pruh(li, 0.17),
      par: '#dde0dc',
      vchod: cx => VCHOD.vlna(cx, { c: '#b9c0be', c2: mo, dv: '#2f5a70', no: b.no, s: 0 }),
      lic: () => {
        for (const x of [0.17, L - 0.17]) kb(x - 0.17, 0, x + 0.17, 3, 0, 0.12, li, { v: true });
        stekance(0.5, L - 0.5, 2.6, 5, '#7a4426', 1.2);
      },
      stitO: v === 0 ? [0.7] : [],
      stit: (W, H) => {
        for (const x of [0.17, W - 0.17]) kb(x - 0.17, 0, x + 0.17, H, 0, 0.12, li, { v: true });
        stekance(0.5, W - 0.5, H - 0.1, 5, '#7a4426', 1.4);
        if (v === 0) return hranice(0.6, W * 0.45, 1.2);
        for (const u of [0.28, 0.72]) kajuta(W * u, 1.55, 0.48, li, 0.02);
        // síť s plováky na zdi
        for (let i = 0; i <= 5; i++)
          (cara(W * 0.4 + i * 0.3, 0.7, W * 0.4 + i * 0.3, 2.3, 0.04, 0.09, '#7a8a72'),
            cara(W * 0.4, 0.75 + i * 0.3, W * 0.4 + 1.5, 0.75 + i * 0.3, 0.04, 0.09, '#7a8a72'));
        for (let i = 0; i < 5; i++) kruh(W * 0.4 + 0.1 + i * 0.32, 2.3 - Math.sin((i / 4) * PI) * 0.18, 0.13, 0.12, i % 2 ? '#c8582e' : '#dde0dc', 7);
      },
      strecha: (H, cx) => {
        const K = kryt(b, 'plech', st, 1),
          X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 0) {
          const w = L / 2,
            h = 4.4;
          sedlo2(w, H, 0.1, D, w, h, K, li, () => {
            trojstit('prkna', -w, w, 0, h, ['#4f8fae', '#5a9c9c', '#6a88a8'][k]);
            kb(-w, -0.1, w, 0.14, 0, 0.16, '#dde0dc', { s: vs > 0 });
            vlnovka(-w + 0.4, w - 0.4, 0.42, 0.11, 1.3, 0.15, 0.06, '#dde0dc', 0, 7);
            kajuta(0, 1.75, 0.62, '#dde0dc', 0.04);
          });
          na(w, H, D, () => krajkaSt(w, h, '#dde0dc'));
          spice(w, H + h, D + 0.2, 1, '#dde0dc', 'lod');
          komin(w + vs * 1.6, H + h * 0.4, D * 0.45, h * 0.68, '#8a5a44', { w: 0.8, hlava: '#dde0dc', kour: 0.9 });
        } else {
          const h = v === 1 ? 3 : 2.2,
            T = sedlo(0, L, 0, D, H, h, { ...K, pr: 0.35, ps: 0.4, prk: '#dde0dc' });
          naStit(vs > 0 ? L : 0, 0, D, () => {
            trojstit('prkna', 0, D, H, h, ['#5a9c9c', '#6a88a8', '#4f8fae'][k]);
            if (v === 1) kajuta(D / 2, H + 1.05, 0.52, '#dde0dc', 0.05);
            vlnovka(0.7, D - 0.7, H + 0.2, 0.09, 1.3, 0.13, 0.06, '#dde0dc', 0, 7);
          });
          if (v === 1) {
            // vikýř s hodinkovým oknem a stožár s vlajkami
            pricny(
              X,
              H,
              D + 0.15,
              1.7,
              2,
              T,
              { typ: 'plech', c: st, m: 0.9 },
              '#dde0dc',
              undefined,
              () => (trojstit('prkna', -1.7, 1.7, 0, 2, bi), kajuta(0, 0.75, 0.42, mo, 0.05))
            );
            stozar(L - X + 0.4, H + h * 0.8, D * 0.45, 3.4);
          } else {
            // kormidelna z vyřazeného kutru
            const z = D * 0.5,
              x0 = X - 2.1,
              x1 = X + 2.1;
            vezik(x0, x1, z - 1.6, z + 1.9, H + 0.6, H + 3.4, bi, (w, hh) => {
              kb(0, 0, w, 0.7, 0, 0.03, mo, { v: true });
              const n = Math.round(w / 0.95);
              for (let i = 0; i < n; i++)
                (pl(((i + 0.14) * w) / n, 1.35, ((i + 0.86) * w) / n, 2.25, 0.02, '#dde0dc'),
                  pl(((i + 0.2) * w) / n, 1.43, ((i + 0.8) * w) / n, 2.17, 0.03, SKLO, 0.6, 1.6, 0.1, -0.92));
              pl(0, 2.42, w, 2.56, 0.02, '#c8582e');
            });
            kr(x0 - 0.35, H + 3.4, x1 + 0.35, H + 3.56, z - 1.9, z + 2.35, '#dde0dc', '#b9c0be');
            trub(
              [
                [X, H + 3.5, z - 0.4],
                [X, H + 6.4, z - 0.4]
              ],
              0.08,
              '#dde0dc',
              5
            );
            trub(
              [
                [X - 1.1, H + 5.3, z - 0.4],
                [X + 1.1, H + 5.3, z - 0.4]
              ],
              0.05,
              '#dde0dc',
              4
            );
            g.at(X, H + 6.4, z - 0.4, g => g.sph(0.16, '#b8322a', { seg: 7 }));
            for (const s of [-1, 1])
              trub(
                [
                  [X, H + 6.3, z - 0.4],
                  [X + s * 2.1, H + 3.6, z - 0.4]
                ],
                0.022,
                '#2a2a2a',
                3
              );
            velkyTalir(X - vs * 1.2, H + 3.55, z + 0.9, 0.7);
            // záchranný kruh
            na(0, 0, z + 1.92, () => (kruh(X + 1.6 * vs, H + 1.35, 0.34, 0.06, '#c8582e', 12), kruh(X + 1.6 * vs, H + 1.35, 0.18, 0.07, bi, 10)));
          }
          komin(L - X, H + h * 0.4, D * 0.36, h * 0.95, '#8a5a44', { w: 0.8, hlava: '#dde0dc', kour: 0.9 });
        }
      },
      dvur: (_, a, e) => {
        if (v === 1) susakRyb(a + 0.8, e - 0.8, 1);
        else lodka((a + e) / 2, 0, 1.05, 3.4, ['#dde0dc', '#c8582e', '#d8c89a'][k], mo);
        // bóje
        for (let i = 0; i < 3; i++) g.at(e - 0.5 - i * 0.5, 0.24, 0.5 + (i % 2) * 0.35, g => g.sph(0.26, i % 2 ? '#dde0dc' : '#c8582e', { seg: 8 }));
      }
    };
  },
  jih: d => {
    const { b, v } = d,
      { L, D } = b,
      k = (b.seed >>> 6) % 4,
      li = '#e2dacb',
      c = v === 1 ? '#bfae8e' : ['#dbd5c6', '#d8a596', '#dcc28c', '#c9d0c0'][k],
      ok = ['#3f6f8a', '#4c7a68', '#4a7a9a', '#7a5a3a'][(b.seed >>> 8) % 4],
      ta = ['#b05a36', '#a04e30', '#b96a40'][(b.seed >>> 10) % 3],
      dr = '#7a5638',
      T = (m = 1): KR => ({ typ: 'taska', c: ta, m });
    return {
      mat: v === 1 ? 'kamen' : 'hlina',
      c,
      H: 3,
      ram: '#ded8c8',
      tab: 'kriz',
      roz: [2, 1.02],
      okno: [0.84, 2.06],
      obl: v === 1 ? 0 : undefined,
      lemO: v === 1 ? li : undefined,
      samb: v === 1 ? undefined : SAMB.pruh(li, 0.13),
      okn: v === 1 ? undefined : [ok, dk(ok, 0.72)],
      par: li,
      vchod: cx => {
        if (v === 2) {
          // klenuté zápraží
          dvere(cx, ok, 'kazety', { c2: dk(ok, 1.3) });
          const A = oblouk(2, 2.35, 0, 8);
          na(0, 0, 1.5, () => {
            cipy(cx, 0, 3.1, A, 0, c);
            for (const s of [-1, 1]) pl(Math.min(cx + s, cx + s * 1.5), 0, Math.max(cx + s, cx + s * 1.5), 3.1, 0, c, 0.85, 1);
            lemO(cx, 0, A, 0.18, 0.04, li, 0.04);
          });
          bok(cx + vs * 1.5, 0, 3.1, 0, 1.5, c);
          bok(cx - vs, 0, 2.3, 0, 1.5, dk(c, 0.7));
          kb(cx - 1.6, 3.1, cx + 1.6, 3.24, 0, 1.62, li, { s: vs > 0 });
          tycky(cx - 1.55, cx + 1.55, 3.24, 4.05, 1.55, li, 0.26);
          return cislo(cx, 2.55, 1.52, b.no, '#8a4a34', 0.05);
        }
        // nízký oblouk a pergola s révou
        dvere(cx, ok, 'kazety', { c2: dk(ok, 1.3) });
        const A = oblouk(2.1, 2.5, -0.13, 6);
        lemO(cx, 0, A, 0.17, 0.08, li, 0.08);
        for (const s of [-1, 1]) {
          kb(cx + s * 1.14 - 0.1, 0, cx + s * 1.14 + 0.1, A[0][1], 0, 0.08, li);
          kr(cx + s * 1.7 - 0.08, 0, cx + s * 1.7 + 0.08, 2.4, 1.72, 1.88, '#7d6a50');
          nos(g, [cx + s * 1.7, 2.45, 0.35], [cx + s * 1.7, 2.45, 2.1], 0.1, 0.14, '#7d6a50');
        }
        for (let i = 0; i < 4; i++) nos(g, [cx - 2.1, 2.56, 0.62 + i * 0.44], [cx + 2.1, 2.56, 0.62 + i * 0.44], 0.08, 0.1, '#8a765a');
        g.push()
          .t(0, 2.64, 2.1)
          .rx(-PI / 2);
        listi(cx - 2, cx + 2, 0, 1.6, 0, 0.9);
        g.pop();
        listi(cx - 2.1, cx - 1.5, 0.2, 2.6, 1.95, 1);
        cislo(cx + 1.75, 1.7, 0.03, b.no, '#8a4a34', 0.05);
      },
      lic: cx => {
        if (v !== 1) pl(0, 0, L, 0.45, 0.012, dk(mx(c, '#8a6f58', 0.6), 0.92));
        if (v !== 1) oprys(cx > L / 2 ? 1.2 : L - 1.2, 0.6, 1.5, 0.6, '#a88468');
      },
      stitO: v === 1 ? [0.3] : [0.34, 0.72],
      stit: W => {
        if (v !== 1) pl(0, 0, W, 0.45, 0.012, dk(mx(c, '#8a6f58', 0.6), 0.92));
        listi(W * 0.76, W - 0.05, 0, 2.9, 0.06, 0.8);
        // amfory u zdi
        for (let i = 0; i < 3; i++) dzban(0.5 + i * 0.55, 0, 0.5 + (i % 2) * 0.25, 2, ['#a8603c', '#b8784a', '#8a4a30'][i]);
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 2) {
          // terasa s pergolou
          plocha(0, L, 0, D, H, { c, h: 0.75, t: li, deck: '#a08468' });
          pergola(X, H + 0.05, D * 0.6, 4.2, 3.6);
          susak(L - X, H + 0.05, D * 0.36, 2.8, vs * 0.25);
          komin(vs > 0 ? 1.1 : L - 1.1, H, 1.2, 1.7, li, { w: 0.8, hlava: ta, kour: 0.6 });
          for (const x of [0.35, L - 0.35]) dzban(x, H + 0.8, D - 0.12, 1.3, '#a8603c');
        } else if (v === 1) {
          // kamenný dům s vyšším koncem: nízké sedlo a věžička na holuby
          const h = 2.3;
          sedlo(0, L, 0, D, H, h, { ...kryt(b, 'taska', ta, 1), pr: 0.4, ps: 0.25, prk: dr });
          naStit(
            vs > 0 ? L : 0,
            0,
            D,
            () => (trojstit('kamen', 0, D, H, h, c), kruh(D / 2, H + 0.85, 0.42, 0.05, li, 10), kruh(D / 2, H + 0.85, 0.28, 0.06, '#171b1e', 10))
          );
          vezik(X - 1.35, X + 1.35, D * 0.32, D * 0.32 + 2.7, H + 0.5, H + 4, c, (w, hh) => {
            zdivo('kamen', 0, w, 0.6, hh, [], c, 1.1);
            for (const u of [0.3, 0.7]) {
              const A = oblouk(0.62, 1, 0, 6);
              mn(
                A.map(([p, q]): V2 => [w * u + p, hh - 1.5 + q])
                  .concat([
                    [w * u + 0.31, hh - 1.5],
                    [w * u - 0.31, hh - 1.5]
                  ] as V2[])
                  .reverse(),
                0.045,
                '#171412'
              );
              lemO(w * u, hh - 1.5, A, 0.12, 0.07, li, 0.05);
            }
            kb(-0.06, hh - 0.2, w + 0.06, hh, 0, 0.14, li, { s: false });
          });
          stan(X, D * 0.32 + 1.35, H + 4, 1.7, 1.3, 4, T(0.7));
          for (let i = 0; i < 4; i++) holub(X + r.f(-1.6, 1.6), H + 1.6 + i * 0.2, D * 0.7 - i * 0.2);
          komin(L - X, H + 0.8, D * 0.36, 1.9, li, { w: 0.8, hlava: ta, kour: 0.6 });
        } else {
          valba(0, L, 0, D, H, 2.4, { ...kryt(b, 'taska', ta, 1), pr: 0.5, prk: dr, hb: 3 });
          altan(L - X, D * 0.5, H + 0.7, 1.15, 2.2, c, li, T(0.7));
          komin(X, H + 0.8, D * 0.36, 1.9, li, { w: 0.8, hlava: ta, kour: 0.7 });
        }
      },
      dvur: (_, a, e) =>
        v === 1 ? zidka(a + 0.4, e - 0.2, 1.35, 0.75, '#b0a080') : (lavicka(a + 1.9, a + 3.7, ok), dzban(e - 0.5, 0, 0.6, 2.2), kadlub(a + 0.6, 0.6))
    };
  },
  ukraj: d => {
    const { b, v } = d,
      { L, D } = b,
      bi = '#dfdaca',
      c = v === 1 ? '#a9c0cc' : v === 2 ? '#dccf9e' : bi,
      mo = v === 2 ? '#8a3a2c' : '#3f6f9c',
      cv = '#a8262a',
      sl = ['#b0925a', '#a08450', '#947c4c'][(b.seed >>> 6) % 3],
      RU: Record<string, Cl> = { r: cv, k: '#201c1c', z: '#c9982e' };
    const malba = (X: number[]) => {
      // kytky mezi okny a nad nimi, jak si je kdo namaloval
      for (const x of X) {
        kvitek(x, 1.75, 0.15, cv);
        kvitek(x - 0.24, 1.3, 0.11, mo);
        kvitek(x + 0.22, 1.22, 0.11, '#d2a03a', 0.02, cv);
        cara(x, 0.72, x, 1.6, 0.05, 0.016, '#4f6a34');
        for (const s of [-1, 1])
          cara(...((s < 0 ? [x - 0.24, 1.2, x, 0.85] : [x, 0.85, x + 0.22, 1.12]) as [number, number, number, number]), 0.045, 0.016, '#4f6a34');
      }
    };
    return {
      mat: 'hlina',
      c,
      H: 3,
      ram: mo,
      tab: 'kriz',
      roz: [2, 1.02],
      okno: [0.88, 2.02],
      samb: SAMB.pruh(v === 1 ? bi : mo, 0.15),
      okn: [mo, dk(mo, 0.7)],
      par: mo,
      vchod: cx => {
        dvere(cx, mo, 'kazety', { c2: bi });
        zaprazi(cx, 1.36, 1.35, 2.46, '#8a6a48', bi, false);
        for (const s of [-1, 1])
          (pl(cx + s * 1.18 - 0.13, 0.5, cx + s * 1.18 + 0.13, 2.4, 0.012, bi),
            vysivka(cx + s * 1.18 - 0.12, 0.5, 0.24, 1.9, VZOR.kosk ?? VZOR.kriz, RU, 0.02, { px: 0.06 }));
        cislo(cx, 2.36, 0.03, b.no, '#2f4a6a', 0.045);
      },
      lic: cx => {
        pl(0, 0, L, 0.55, 0.02, mo);
        pl(0, 0.55, L, 0.62, 0.022, '#201c1c');
        malba(cx < L / 2 ? [6, L > 10 ? 9 : 8.55].filter(x => x < L - 0.3) : [L - 6, L > 10 ? L - 9 : 0.45].filter(x => x > 0.3));
      },
      stitO: [0.72],
      stit: W => {
        pl(0, 0, W, 0.55, 0.02, mo);
        pl(0, 0.55, W, 0.62, 0.022, '#201c1c');
        // vyšívaný rušník
        pl(W * 0.36 - 0.62, 0.8, W * 0.36 + 0.62, 2.8, 0.012, bi);
        vysivka(W * 0.36 - 0.55, 0.86, 1.1, 1.9, VZOR.ruze, RU, 0.02, { px: 0.085 });
        malba([W * 0.93]);
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.36 : L * 0.64,
          K: KR = { typ: 'dosek', c: sl },
          der = b.ruin > 0.35 ? b.ruin * 0.8 : 0;
        if (v === 1) {
          const w = L / 2,
            h = 5;
          sedlo2(
            w,
            H - 0.1,
            0.1,
            D,
            w,
            h,
            { ...K, der },
            '#8f7048',
            () => {
              trojstit('desky', -w, w, 0, h, '#8f7048', 1);
              kb(-w, -0.1, w, 0.16, 0, 0.18, bi, { s: vs > 0 });
              vysivka(-w + 0.6, 0.22, L - 1.2, 0.5, VZOR.kriz, RU, 0.06, { px: 0.1 });
              okno(-0.45, 1, 0.45, 2, stavOkna(b.ruin), bi, TAB.kriz, { klid: true, par: bi, d: -0.05 });
              SAMB.pruh(bi, 0.14)(-0.45, 1, 0.45, 2);
              slunce(2.6, 0.26, 0.85, 7, bi, '#c9982e');
            },
            0.4
          );
        } else {
          const h = 4.7,
            T = valba(0, L, 0, D, H, h, { ...K, pr: 0.42, prk: '#7d6440', hb: 2.3, holy: true, der });
          // zvednuté obočí nad zápražím
          pricny(
            cx,
            H + 0.1,
            D + 1.3,
            1.75,
            1.9,
            T,
            K,
            '#8f7048',
            undefined,
            () => (trojstit('hladka', -1.75, 1.75, 0, 1.9, bi), vysivka(-0.55, 0.12, 1.1, 0.96, VZOR.hvezda, RU, 0.03, { px: 0.0847 })),
            0.25
          );
        }
        komin(X, H + 2, D * 0.42, 3.3, bi, { w: 0.85, hlava: mo, kour: 0.9 });
        if (v !== 1) capi(L / 2 + (X < L / 2 ? 1.2 : -1.2), H + 4.8, D / 2);
      },
      dvur: (cx, a, e) => {
        if (v !== 1) tyn(a + 0.3, e - 0.1, 1.55, 0.8);
        else kadlub(e - 0.5, 0.6);
        for (let x = a + 0.5; x < e - 0.1; x += r.f(0.5, 1.4)) slunecnicka(x, r.f(0.5, 1), r.f(1.2, 2.1));
        void cx;
      }
    };
  },
  pobalti: d => {
    const { b, v } = d,
      { L, D } = b,
      ka = '#a59c8a',
      tr = '#4a382a',
      k = (b.seed >>> 6) % 3,
      vy = ['#d6cdb4', '#cfa56a', '#b8c0a8'][k],
      br = ['#7a3028', '#3f5f7a', '#5a4030'][k],
      bi = '#dcd6c6',
      ta = ['#8f4a34', '#7d3f30', '#5a5350'][(b.seed >>> 8) % 3];
    return {
      mat: v === 1 ? 'desky' : v === 2 ? 'cihla' : 'hladka',
      c: v === 1 ? br : v === 2 ? ['#8f4634', '#a5583c', '#7d3f34'][k] : vy,
      H: 2.98,
      podez: ['kamen', ka, 0.5],
      ram: bi,
      tab: 'sest',
      roz: v === 1 ? [3, 0.86] : [3, 0.94],
      okno: [0.86, 2.02],
      obl: v === 2 ? -0.16 : undefined,
      lemO: v === 2 ? ka : undefined,
      samb: v === 1 ? SAMB.pruh(bi, 0.15) : v === 0 ? SAMB.pruh(tr, 0.11) : undefined,
      okn: v === 1 ? [k === 1 ? bi : '#3f6f92', k === 1 ? '#a9b9c0' : '#2f5570'] : undefined,
      par: v === 1 ? bi : ka,
      vchod: cx => {
        if (v === 2) return VCHOD.kamenny(cx, { c: ka, c2: ka, dv: ['#3f5a4c', '#6a3426', '#34495c'][k], no: b.no, s: 0 });
        dvere(cx, v === 1 ? '#3f6f92' : '#3f5a4c', 'prkna', { c2: '#2d2a26' });
        zaprazi(cx, 1.36, 1.3, 2.46, v === 1 ? bi : tr, v === 1 ? '#3f6f92' : '#6a5238', false);
        strisk(
          cx,
          1.75,
          2.58,
          1.45,
          1.55,
          { typ: 'taska', c: ta, m: 0.7 },
          v === 1 ? bi : tr,
          () => trojstit('desky', -1.5, 1.5, 0, 1.3, v === 1 ? br : '#6a5238', 0.8),
          v === 1 ? 99 : 2.98,
          1.5
        );
        lucerna(cx + (cx < L / 2 ? 1.7 : -1.7), 1.75, 0);
      },
      lic: () => {
        if (v === 1) for (const x of [0.15, L - 0.15]) kb(x - 0.15, 0.5, x + 0.15, 2.98, 0, 0.1, bi, { v: true });
        else if (v === 2)
          for (const x of [0.25, L - 0.25])
            for (let i = 0; i < 6; i++)
              kb(x - (i % 2 ? 0.16 : 0.25), 0.5 + i * 0.41, x + (i % 2 ? 0.16 : 0.25), 0.5 + (i + 1) * 0.41 - 0.02, 0, 0.06, od(ka, 0.1), {
                v: true
              });
        else {
          // hrázdění
          for (const y of [0.55, 2.78]) pl(0, y - 0.09, L, y + 0.09, 0.03, tr);
          for (let i = 0; i <= Math.round(L / 1.5); i++) {
            const x = Math.min(L - 0.1, Math.max(0.1, (i * L) / Math.round(L / 1.5)));
            if (Math.abs(x - d.doors[0].u) > 1.2) pl(x - 0.09, 0.5, x + 0.09, 2.98, 0.034, tr);
          }
        }
      },
      stitO: [0.3, 0.7],
      stit: (W, H) => {
        if (v === 1) for (const x of [0.15, W - 0.15]) kb(x - 0.15, 0.5, x + 0.15, H, 0, 0.1, bi, { v: true });
        else if (v === 0) {
          for (const y of [0.55, H - 0.12]) pl(0, y - 0.09, W, y + 0.09, 0.03, tr);
          for (const x of [0.1, W * 0.14, W * 0.46, W * 0.54, W * 0.86, W - 0.1]) pl(x - 0.09, 0.5, x + 0.09, H, 0.034, tr);
          for (const s of [-1, 1])
            s < 0 ? cara(0.15, 0.62, W * 0.14, H - 0.2, 0.13, 0.032, tr) : cara(W * 0.86, H - 0.2, W - 0.15, 0.62, 0.13, 0.032, tr);
        } else sane(W * 0.5, 0.8, '#6d5236');
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.34 : L * 0.66,
          w = L / 2;
        if (v === 0) {
          const h = 6,
            T = sedlo(0, L, 0, D, H, h, { ...kryt(b, 'taska', ta, 1), pr: 0.28, ps: 0.4, prk: tr });
          const stitek = (q: number, hh: number) => {
            trojstit('hladka', -q, q, 0, hh, vy);
            for (let i = -2; i <= 2; i++) {
              const p = (i * q) / 2.6;
              pl(p - 0.08, 0, p + 0.08, hh * (1 - Math.abs(p) / q) - 0.05, 0.03, tr);
            }
            for (const y of [0.02, hh * 0.36, hh * 0.66]) pl(-q * (1 - y / hh) + 0.08, y, q * (1 - y / hh) - 0.08, y + 0.17, 0.036, tr);
            for (const s of [-1, 1]) cara(s * q * 0.72, 0.15, s * q * 0.36, hh * 0.36, 0.14, 0.033, tr);
            for (const p of q > 2.4 ? [-0.8, 0.8] : [0])
              okno(p - 0.38, hh * 0.1, p + 0.38, hh * 0.1 + 1.05, stavOkna(b.ruin), bi, TAB.kriz, { klid: true, par: ka, d: -0.07 });
          };
          naStit(vs > 0 ? L : 0, 0, D, () =>
            na(D / 2, H, 0, () => {
              stitek(D / 2, h);
              pl(-0.42, h * 0.42, 0.42, h * 0.42 + 0.95, 0.05, '#3a2c20');
              kladka(0, h * 0.72, 0);
            })
          );
          pricny(X, H, D + 0.12, 1.9, 3, T, { typ: 'taska', c: ta }, tr, undefined, () => stitek(1.9, 3), 0.3);
          komin(L - X, H + h * 0.45, D * 0.4, h * 0.66, '#8a4a38', { w: 0.95, d: 0.8, kour: 1 });
          spice(vs > 0 ? L + 0.2 : -0.2, H + h, D / 2, 0.9, '#4a4a44', 'kohout');
        } else if (v === 1) {
          // rybářský dům: rákos, bílá prkna a zkřížené koňské hlavy
          const h = 5.4;
          sedlo2(
            w,
            H,
            0.1,
            D,
            w,
            h,
            { ...kryt(b, 'dosek', '#8f7d58', 1), plachta: undefined },
            bi,
            () => {
              trojstit('desky', -w, w, 0, h, dk(br, 1.05), 1);
              kb(-w, -0.1, w, 0.14, 0, 0.16, bi, { s: vs > 0 });
              for (const x of [-1, 1])
                (okno(x - 0.42, 0.6, x + 0.42, 1.75, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: bi, d: -0.05 }),
                  SAMB.pruh(bi, 0.14)(x - 0.42, 0.6, x + 0.42, 1.75));
              okno(-0.32, 2.5, 0.32, 3.25, 'dark', bi, TAB.kriz, { klid: true, par: bi, d: -0.05 });
              for (const y of [2.12]) pl(-w * 0.56, y, w * 0.56, y + 0.12, 0.05, bi);
            },
            0.4
          );
          for (const q of [-1, 1]) {
            nos(g, [w - q * 0.35, H + h - 0.4, D + 0.38], [w + q * 0.75, H + h + 0.95, D + 0.38], 0.15, 0.13, bi);
            nos(g, [w + q * 0.72, H + h + 0.88, D + 0.38], [w + q * 1.12, H + h + 0.72, D + 0.38], 0.17, 0.13, bi);
          }
          komin(w + vs * 1.6, H + h * 0.42, D * 0.45, h * 0.62, '#8a4a38', { w: 0.9, d: 0.8, kour: 1 });
        } else {
          // cihlový dům se stupňovitým štítem do ulice
          const h = 5.4,
            cc = ['#8f4634', '#a5583c', '#7d3f34'][k];
          stresniZ(0, L, 0, D - 0.3, H, h * 0.84, kryt(b, 'taska', ta, 1), cc);
          na(w, H, D, () => {
            stupne2(w, h * 0.95, cc, ka);
            for (const [y, n] of [
              [0.45, 3],
              [2.1, 1]
            ] as const)
              for (let i = 0; i < n; i++) {
                const x = (i - (n - 1) / 2) * 1.45,
                  A = oblouk(0.84, 1.2, 0.2, 6);
                okno(x - 0.42, y, x + 0.42, y + 1.2, stavOkna(b.ruin), bi, TAB.sest, { klid: true, par: ka, d: -0.09 });
                cipy(x, y, y + 1.24, A, 0.1, cc);
                lemO(x, y, A, 0.13, 0.12, ka, 0.05);
              }
            kladka(0, 4, 0.06);
          });
          const y = H + h * 0.3;
          for (const s of [-1, 1])
            komin(w + s * vs * 2.1, y, s > 0 ? D * 0.6 : D * 0.35, h * 0.62, '#8a4a38', { w: 0.85, d: 0.75, kour: s > 0 ? 0.9 : 0 });
        }
      },
      dvur: (_, a, e) => {
        if (v === 1) return lodka((a + e) / 2, 0, 1.05, 3.4, '#3a342c', bi);
        if (v === 0) return palisada(a + 0.3, e - 0.2, 1.3, bi, { kvet: '#a8322c' });
        vyvesni(a + 0.3, 2.9);
        kadlub(e - 0.5, 0.6);
        kadlub(e - 1.1, 0.45, 0.8);
      }
    };
  },
  kavkaz: d => {
    const { b, v } = d,
      { L, D } = b,
      k = (b.seed >>> 6) % 3,
      c = v === 1 ? '#8f8a80' : ['#c9a893', '#b89a80', '#c4b49c'][k],
      kn = v === 1 ? '#6d6a64' : '#8f7464',
      dr = ['#8a5534', '#3f7f84', '#6f8a5c'][k],
      d2 = ['#c0854e', '#d2cbb8', '#d2cbb8'][k],
      ta = ['#a05238', '#8f4a34', '#7d4a38'][(b.seed >>> 8) % 3],
      br = '#6a4630';
    return {
      mat: 'kamen',
      c,
      m: 1.1,
      H: 3,
      ram: br,
      tab: 'kriz',
      roz: [2, 1.1],
      okno: [0.84, 2.1],
      obl: 0,
      lemO: dk(c, 1.2),
      par: kn,
      vchod: cx => {
        if (v !== 2) return VCHOD.klenak(cx, { c: dk(c, 1.15), c2: br, dv: '#5a3424', no: b.no, s: 0 });
        dvere(cx, '#5a3424', 'rezba', { c2: '#8a5a38' });
        SAMB.kamen(dk(c, 1.15))(cx - 1.05, 0, cx + 1.05, 2.3);
        cislo(cx, 2.75, 0.06, b.no, '#3a2c28', 0.045);
      },
      stitO: v === 0 ? [0.3] : [0.7],
      stit: (W, H) => {
        // papriky a granátová jablka na šňůrách
        papriky(W * (v === 0 ? 0.52 : 0.14), W * (v === 0 ? 0.66 : 0.3), 2.62, 0.08);
        if (v === 2) {
          // žebřík na střechu
          for (const s of [-0.26, 0.26])
            trub(
              [
                [W * 0.46 + s, 0, 1],
                [W * 0.46 + s, H + 1.1, 0.1]
              ],
              0.06,
              br,
              4
            );
          for (let i = 1; i < 9; i++)
            trub(
              [
                [W * 0.46 - 0.3, (i * (H + 0.9)) / 9, 1 - (0.9 * i) / 9],
                [W * 0.46 + 0.3, (i * (H + 0.9)) / 9, 1 - (0.9 * i) / 9]
              ],
              0.045,
              br,
              4
            );
        }
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 0) {
          // patro s dřevěnou lodžií přes celé průčelí
          const y1 = H + 2.35;
          kr(0, H, L, y1, 0, D - 1.25, dk(c, 1.05), c);
          na(0, H, D - 1.25, () => {
            pl(0, 0, L, 2.35, 0.005, '#d2c4a8', 0.8, 1);
            for (let i = 0; i < 3; i++)
              okno(L * (0.2 + i * 0.3) - 0.5, 0.55, L * (0.2 + i * 0.3) + 0.5, 1.75, stavOkna(b.ruin), br, TAB.kriz, {
                klid: true,
                d: -0.05,
                par: br
              });
          });
          naStit(vs > 0 ? L : 0, 0, D, () =>
            na(0, 0, 0, () => {
              const p = vs < 0 ? 1.25 : 0;
              zdivo('kamen', p, D - (1.25 - p), H, y1, [], c, 1.1);
              okno(D * 0.55 - 0.45, H + 0.6, D * 0.55 + 0.45, H + 1.7, 'dark', br, TAB.kriz, { klid: true, d: -0.08, par: kn });
            })
          );
          na(0, H, D - 1.25, () => {
            pavlac(0, L, 1.4, {
              c: dr,
              c2: d2,
              pole: 1.45,
              vzor: (b.seed >>> 4) % 3,
              h: 2.08,
              co: ['koberec', 'papriky', 'kytky', 'koberec'],
              podper: false
            });
            krajka(0, L, -0.13, -0.28, 0.4, 1.43, d2);
          });
          valba(0, L, 0, D, y1 + 0.1, 1.9, { ...kryt(b, 'taska', ta, 1), pr: 0.55, prk: dr, hb: 3 });
          komin(L - X, y1 + 0.5, D * 0.36, 1.7, c, { w: 0.85, hlava: kn, kour: 0.8 });
        } else if (v === 1) {
          // svanský dům s obrannou věží
          const h = 2.6;
          sedlo(0, L, 0, D, H, h, { ...kryt(b, 'sindel', '#5f5a54', 1.2), pr: 0.35, ps: 0.35, prk: br, holy: true });
          naStit(vs > 0 ? L : 0, 0, D, () => (trojstit('kamen', 0, D, H, h, c), pl(D / 2 - 0.25, H + 0.6, D / 2 + 0.25, H + 1.4, 0.05, '#14110f')));
          svanska(vs > 0 ? L * 0.26 : L * 0.74, 2.2, H - 0.2, 1.55, 7.6, dk(c, 1.12), kn, 1.4);
          komin(vs > 0 ? L * 0.7 : L * 0.3, H + 0.9, D * 0.4, 2.2, c, { w: 0.85, hlava: kn, kour: 0.8 });
        } else {
          // saklja: plochá hliněná střecha, na ní druhé patro a kupka sena
          plocha(0, L, 0, D, H, { c, h: 0.4, t: dk(c, 1.12), deck: '#97805c' });
          for (let x = 0.4; x < L; x += 0.75)
            na(0, H - 0.22, D, () => (kb(x - 0.1, -0.1, x + 0.1, 0.1, 0, 0.42, br, { s: false }), kruh(x, 0, 0.1, 0.43, '#a5784c', 6)));
          const x0 = X < L / 2 ? 0 : L - 5,
            x1 = x0 + 5,
            z1 = D - 2.3;
          vezik(x0, x1, 0, z1, H, H + 2.7, c, (w, hh, S) => {
            zdivo('kamen', 0, w, 0.1, hh, [], c, 1.2);
            for (const u of S ? [0.55] : [0.28, 0.72])
              (okno(w * u - 0.42, 0.75, w * u + 0.42, 1.85, stavOkna(b.ruin), br, TAB.kriz, { klid: true, d: -0.08, par: kn }),
                SAMB.kamen(dk(c, 1.2))(w * u - 0.42, 0.75, w * u + 0.42, 1.85));
          });
          na(0, 0, z1, () => pult(x0 + 0.2, x1 - 0.2, 1.3, H + 2.6, H + 2.25, { typ: 'prkna', c: br, m: 0.8 }, br));
          for (const x of [x0 + 0.35, x1 - 0.35]) kr(x - 0.08, H, x + 0.08, H + 2.25, z1 + 1.1, z1 + 1.26, br);
          plocha(x0, x1, 0, z1, H + 2.7, { c, h: 0.35, t: dk(c, 1.12), deck: '#97805c' });
          na(0, H, 0, () => stoh(X < L / 2 ? L - 1.9 : 1.9, D * 0.4, 1.25, 2.3));
          komin(x0 + 1, H + 2.7, 1.1, 1.3, c, { w: 0.7, hlava: kn, kour: 0.7 });
        }
      },
      dvur: (_, a, e) => {
        if (v === 0) return zidka(a + 0.5, e - 0.2, 1.4, 0.7, c);
        dzban(e - 0.5, 0, 0.55, 2.4, '#a8603c');
        dzban(e - 1.1, 0, 0.45, 1.8, '#8a4a30');
        lavicka(a + 0.6, a + 2.4, br);
      }
    };
  },
  kazach: d => {
    const { b, v } = d,
      { L, D } = b,
      k = (b.seed >>> 6) % 3,
      c = ['#cdb68c', '#d6cdb2', '#c09a78'][k],
      be = '#ddd4bb',
      ty = '#23898a',
      zl = '#c9962e',
      dr = '#8a6a48';
    return {
      mat: 'hlina',
      c,
      H: 3.05,
      ram: ty,
      tab: 'kriz',
      roz: [2, 1.12],
      okno: [0.86, 2.02],
      samb: SAMB.pruh(be, 0.17),
      okn: v === 1 ? [ty, dk(ty, 0.7)] : undefined,
      par: be,
      vchod: cx => {
        dvere(cx, '#2f6f78', 'kazety', { c2: zl });
        SAMB.pruh(be, 0.24)(cx - 1.05, 0, cx + 1.05, 2.3);
        if (v === 2) return VCHOD.rohy(cx, { c: be, c2: ty, dv: '#2f6f78', no: b.no, s: 0 });
        // stín z rákosu na kůlech
        for (const s of [-1, 1]) kr(cx + s * 1.5 - 0.08, 0, cx + s * 1.5 + 0.08, 2.5, 1.5, 1.66, ty);
        pult(cx - 1.75, cx + 1.75, 1.7, 2.92, 2.55, { typ: 'dosek', c: '#b0925a', m: 0.8 }, dr);
        cislo(cx + 1.75, 1.6, 0.03, b.no, dk(ty, 0.7));
      },
      lic: () => {
        pl(0, 0, L, 0.42, 0.02, dk(c, 0.72));
        pl(0, 2.42, L, 2.86, 0.02, ty);
        const n = Math.round(L / 0.82);
        for (let i = 0; i < n; i++) rohy(((i + 0.5) * L) / n, 2.62, 0.4, 0.03, i % 2 ? be : zl, 0.17);
      },
      stitO: [0.72],
      stit: W => {
        pl(0, 0, W, 0.42, 0.02, dk(c, 0.72));
        pl(W * 0.12, 0.62, W * 0.5, 2.75, 0.014, ty);
        for (let i = 0; i < 2; i++) rohy(W * 0.31, 1.25 + i * 0.95, 0.92, 0.03, i ? zl : be, 0.19);
        // kizjak: placky se suší na zdi, hotové cihly leží v hranici
        for (let i = 0; i < 9; i++)
          kruh(W * 0.53 + (i % 3) * 0.33, 2.2 - Math.floor(i / 3) * 0.34 + (i % 2) * 0.05, 0.14, 0.03, od('#7a6244', 0.18), 7);
        for (let y = 0; y < 5; y++)
          for (let i = 0; i < 4; i++)
            if (y < 4 || i % 3)
              kb(
                W * 0.52 + i * 0.36 + (y % 2) * 0.1,
                y * 0.17,
                W * 0.52 + i * 0.36 + (y % 2) * 0.1 + 0.34,
                y * 0.17 + 0.155,
                0.1,
                0.66,
                od('#7a6244', 0.16),
                { s: false }
              );
        talir(W * 0.9, 2.35, 0.5, 0.55);
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 1) {
          const h = 1.9;
          valba(0, L, 0, D, H, h, { ...kryt(b, 'eternit', '#a59c88', 1.1), pr: 0.4, prk: ty, hb: 3, holy: true });
          velkyTalir(L - X, H + h * 0.72, D * 0.42, 0.95);
          komin(X, H + 0.6, D * 0.4, 1.9, be, { w: 0.75, hlava: ty, kour: 0.7 });
        } else {
          plocha(0, L, 0, D, H, { c, h: 0.55, t: be, deck: '#a58c64' });
          if (v === 0) {
            jurtaStrecha(X, D * 0.5, H + 0.05, 2.1, be, ty, zl);
            nadrz(L - X + (X < L / 2 ? 0.8 : -0.8), H + 0.05, D * 0.3, 0.85, 1.3, '#9fb0a6', { nohy: 1.4, pas: ty });
          } else {
            // tošala: hliněná kupole kuchyně
            kopule(X, D * 0.46, H, 2.1, 2.5, dk(c, 1.05), dk(c, 0.94), { n: 12, q: 1.2, zeb: 0.02 });
            g.at(X, H + 2.4, D * 0.46, g => g.cyl(0.3, 0.36, 0.5, hx(ty), { seg: 8, top: '#1a1614' }));
            dym(X, H + 3, D * 0.46, 0.8);
            susak(L - X, H + 0.05, D * 0.36, 2.8, vs * 0.4);
          }
          antena(vs > 0 ? L - 0.8 : 0.8, H + 0.1, 1.2, 2.8);
        }
      },
      dvur: (_, a, e) => {
        pec(a + 1.1, 1, 0.62, '#b59468');
        if (v !== 1) topcan((a + e) / 2 + 0.9, 0, 1.2, '#8a2c34', false);
        else kramy(e - 1.6, 0, 0.7);
      }
    };
  },
  asie: d => {
    const { b, v } = d,
      { L, D } = b,
      k = (b.seed >>> 6) % 3,
      c = ['#c9a878', '#d4c7a4', '#b98f66'][k],
      bi = '#dcd4bc',
      ty = '#1f8f96',
      mo = '#1f5a94',
      dr = '#8a5c38';
    return {
      mat: 'hlina',
      c,
      H: 3.1,
      ram: ty,
      tab: 'kriz',
      roz: [2, 1.05],
      okno: [0.84, 2.1],
      obl: v === 1 ? undefined : 0.22,
      lemO: bi,
      samb: v === 1 ? SAMB.kachle(ty, mo, 0.17) : undefined,
      par: bi,
      vchod: cx => {
        if (v !== 1) return VCHOD.pestak(cx, { c: bi, c2: ty, dv: mo, no: b.no, s: 0 });
        dvere(cx, mo, 'rezba', { c2: ty });
        SAMB.pruh(bi, 0.24)(cx - 1.05, 0, cx + 1.05, 2.3);
        cislo(cx, 2.42, 0.03, b.no, dk(ty, 0.6), 0.04);
      },
      lic: () => {
        pl(0, 0, L, 0.42, 0.02, dk(c, 0.74));
        const n = Math.round(L / 0.36);
        for (let i = 0; i < n; i++)
          (pl((i * L) / n, 2.68, ((i + 1) * L) / n, 2.98, 0.02, i % 2 ? ty : mo, 1, 1, 0.1),
            kos(((i + 0.5) * L) / n, 2.83, 0.22, 0.22, 0.028, i % 2 ? bi : ty));
      },
      stitO: v === 2 ? [] : [0.72],
      stit: (W, H) => {
        pl(0, 0, W, 0.42, 0.02, dk(c, 0.74));
        if (v === 2) {
          // slepé lomené výklenky
          for (const u of [0.22, 0.5, 0.78]) {
            const A = oblouk(1.5, 2, 0.22, 8);
            mn(
              A.map(([p, q]): V2 => [W * u + p, 0.6 + q])
                .concat([
                  [W * u + 0.75, 0.6],
                  [W * u - 0.75, 0.6]
                ] as V2[])
                .reverse(),
              0.015,
              u === 0.5 ? mo : dk(c, 0.8)
            );
            lemO(W * u, 0.6, A, 0.13, 0.05, bi, 0.04);
            if (u === 0.5)
              for (const [p, q] of [
                [0, 1.2],
                [-0.32, 1.65],
                [0.32, 1.65],
                [0, 2.1]
              ])
                kos(W * u + p, q, 0.4, 0.5, 0.025, p ? '#e0b85a' : ty);
          }
        } else {
          pec(W * 0.26, 0.95, 0.66, '#b59468');
          papriky(W * 0.4, W * 0.54, 2.6, 0.08);
        }
        void H;
      },
      strecha: (H, cx) => {
        const X = cx > L / 2 ? L * 0.34 : L * 0.66;
        if (v === 1) {
          // ajvan: plochá střecha vysunutá na štíhlých sloupech
          plocha(0, L, 0, D, H, { c: bi, h: 0.5, t: c, deck: '#b0906a' });
          const x0 = cx < L / 2 ? 3.1 : -0.1,
            x1 = cx < L / 2 ? L + 0.1 : L - 3.1;
          na(0, 0, D, () => {
            for (let i = 0; i < 4; i++) {
              const x = lp(x0 + 0.2, x1 - 0.2, i / 3);
              g.at(x, 0, 1.35, g =>
                g.lathe(
                  [
                    [0.2, 0],
                    [0.2, 0.3],
                    [0.1, 0.42],
                    [0.15, 1],
                    [0.11, 2.6],
                    [0.09, 2.9],
                    [0.2, 3.3],
                    [0.32, 3.75]
                  ],
                  hx(dr),
                  { seg: 7 }
                )
              );
              kb(x - 0.4, 3.6, x + 0.4, 3.76, 1.17, 1.53, '#a5784c', { s: false });
            }
            kb(x0 - 0.1, 3.76, x1 + 0.1, 4, 1.15, 1.55, dr, { s: true });
            krajka(x0, x1, 3.76, -0.2, 0.42, 1.56, ty);
            // trámky a podhled
            for (let i = 0; i < 9; i++) {
              const x = lp(x0 + 0.15, x1 - 0.15, i / 8);
              nos(g, [x, 4.06, 0], [x, 4.06, 1.75], 0.12, 0.14, i % 2 ? '#a5784c' : dr);
            }
            q4(g, [x0 - 0.15, 4.16, 1.8], [x1 + 0.15, 4.16, 1.8], [x1 + 0.15, 4.16, -0.3], [x0 - 0.15, 4.16, -0.3], '#b0906a');
            q4(g, [x0, 4.1, 0], [x1, 4.1, 0], [x1, 4.1, 1.7], [x0, 4.1, 1.7], '#3a2c20');
            kb(x0 - 0.15, 4.0, x1 + 0.15, 4.2, 1.72, 1.82, bi, { s: false });
          });
          topcan(X, H + 0.05, D * 0.36, '#2f5f7a');
        } else {
          plocha(0, L, 0, D, H, { c: bi, h: 0.6, t: c, tvar: 'zuby', deck: '#b0906a' });
          if (v === 0) {
            topcan(X, H + 0.05, D * 0.56, '#8a2c34');
            susak(L - X, H + 0.05, D * 0.32, 2.8, vs * 0.25);
          } else {
            tambour(X, D * 0.45, H, 1.75, 0.95, c, bi, ty, mo);
            kopule(X, D * 0.45, H + 0.95, 1.86, 2.5, ty, '#2aa3a4', { n: 18, q: 1.35, zeb: 0.07, spice: '#c9a03a' });
            kopule(L - X, D * 0.36, H, 1.1, 1.15, dk(c, 1.06), dk(c, 0.96), { n: 10, rad: 5, q: 1.1, zeb: 0.02 });
          }
        }
      },
      dvur: (_, a, e) => {
        topcan((a + e) / 2 + 0.7, 0, v === 1 ? 0.95 : 1.3, '#8a2c34', false);
        dzban(a + 0.5, 0, 0.5, 2, '#a8603c');
        dzban(a + 1, 0, 0.4, 1.5, '#2f7f8a');
      }
    };
  }
} satisfies Record<string, (d: Dum) => Cha | Tvarna>);

// ═════════════ jurty, čumy a boudy ═════════════
// Půdorys 6×6, střed 3,3, dveře uprostřed průčelí. Každý kraj má svoje obydlí na jeden kotel.
/** Plášť otočený kolem středu: profil [poloměr, výška]; barva podle bodu profilu a dílku. */
function plast(P: V2[], n: number, c: (k: number, i: number) => Cl, der = 0) {
  const m = P.length - 1,
    f0 = r.f(0, 50),
    B = (u: number, v: number, q = 1): V3 => {
      const a = -u * TAU,
        k = Math.round(v * m);
      return [3 + Math.cos(a) * P[k][0] * q, P[k][1], 3 + Math.sin(a) * P[k][0] * q];
    },
    dira = (i: number, k: number) => der > 0.35 && nz2(i * 0.6 + f0, k * 0.8 + f0) > 1.02 - der * 0.52;
  patch(
    g,
    n,
    m,
    (u, v) => B(u, v),
    (_, u, v) => C(c(Math.round(v * m), Math.round(u * n) % n)),
    { wrap: true, hole: dira, j: 0.05 }
  );
  patch(
    g,
    10,
    m,
    (u, v) => B(u, v, 0.94),
    () => C('#1c1713'),
    { wrap: true, flip: true }
  );
  if (der <= 0.35) return;
  // pod roztrženou plstí mřížové stěny a krokve
  patch(
    g,
    n,
    m,
    (u, v) => B(u, v, 0.93),
    () => C('#17120f'),
    { wrap: true }
  );
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++)
      if (dira(i, k) && P[k + 1][1] - P[k][1] > 0.2)
        for (const s of [0, 1]) trub([B((i + s) / n, k / m, 0.97), B((i + 1 - s) / n, (k + 1) / m, 0.97)], 0.04, '#8a6a44', 3);
}
/** Zavolá f na rovinkách kolem kruhu, které vidí kamera; před dveřmi vynechá místo. */
function dokola(n: number, R: number, f: (w: number, i: number) => void, volno = 1.4, nat = 0) {
  const w = 2 * R * Math.tan(PI / n);
  for (let i = 0; i < n; i++) {
    const a = ((i + nat) / n) * TAU;
    if (Math.sin(a) * vs + Math.cos(a) < -0.3 || (Math.cos(a) > 0 && Math.abs(Math.sin(a) * R) < volno)) continue;
    g.push().t(3, 0, 3).ry(a).t(0, 0, R);
    f(w, i);
    g.pop();
  }
}
/** Zádveří: bedna s dveřmi před oblou stěnou. */
function zadveri(hl: number, c: Cl, li: Cl, dv: Cl, c2: Cl, typ: 'prkna' | 'kazety' | 'rezba' | 'polstr', h = 2.52) {
  na(0, 0, 6, () => {
    for (const s of [-1, 1]) kb(s < 0 ? 1.7 : 4.05, 0, s < 0 ? 1.95 : 4.3, h, -hl, 0, c, { b: true, s: false });
    kb(1.95, 2.3, 4.05, h, -hl, 0, c, { s: false });
    kb(1.6, h, 4.4, h + 0.12, -hl, 0.22, li, { s: vs > 0 });
    dvere(3, dv, typ, { c2 });
    if (zima) (previs(1.6, 4.4, h + 0.14, 0.2, 0.1), ledy(1.6, 4.4, h + 0.02, 0.22, 1));
  });
}
/** Závěs z kůže nebo plachty přes vchod; škvírou vedle něj je vidět dovnitř. */
function zaves(d: Dum, q: Run, c: Cl, c2: Cl) {
  const x = 3 + vs * 0.72;
  na(0, 0, 6, () => {
    pl(1.95, 0, 4.05, 2.3, -0.2, '#100c0a', 1, 1, 0);
    // chlopeň stažená ke straně
    for (let i = 0; i < 5; i++) {
      const a = 3 - vs * 1.05 + (vs * 1.38 * i) / 5,
        e = 3 - vs * 1.05 + (vs * 1.38 * (i + 1)) / 5;
      const [p, t] = a < e ? [a, e] : [e, a];
      q4(
        g,
        [p, 0.04, 0.02 + (i % 2) * 0.05],
        [t, 0.04, 0.02 + ((i + 1) % 2) * 0.05],
        [t, 2.3, -0.02],
        [p, 2.3, -0.02],
        dk(c, i % 2 ? 0.75 : 0.95),
        undefined,
        dk(c, 0.85)
      );
    }
    for (const y of [0.5, 1.5]) pl(Math.min(3 - vs * 1.0, 3 + vs * 0.3), y, Math.max(3 - vs * 1.0, 3 + vs * 0.3), y + 0.16, 0.08, c2);
  });
  sviti(d, 0, 0, q, x - 0.3, 0.35, x + 0.3, 2.05, 0, false, 'dark');
}
/** Kůly trčící ze špičky stanu. */
const tyce = (y: number, R: number, L: number, n: number, c: Cl) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r.f(-0.2, 0.2),
      l = L * r.f(0.7, 1.15);
    trub(
      [
        [3 - Math.cos(a) * R, y - 0.3, 3 - Math.sin(a) * R],
        [3 + Math.cos(a) * l * 0.55, y + l, 3 + Math.sin(a) * l * 0.55]
      ],
      0.055,
      od(c, 0.14),
      4
    );
  }
};
const JUR: Record<string, (d: Dum, ok: Oknar, q: Run) => void> = {
  // čum ze sobích kůží
  sever: (d, _, q) => {
    const { b, v } = d,
      K = ['#8a725a', '#9a8468', '#7a644e'][v],
      bi = '#d0cabb',
      H = 5.3,
      R = (y: number) => lp(2.9, 0.28, y / H),
      Y = [0, 1.15, 2.3, 2.32, 2.85, 2.87, 4, H],
      f = r.f(0, 30);
    plast(
      Y.map((y): V2 => [R(y) * (1 + 0.03 * Math.sin(y * 3)), y]),
      16,
      (k, i) => (k === 3 || k === 4 ? '#a2382c' : dk(mx(K, i % 3 ? K : '#5f4c3a', 0.55), 0.82 + 0.4 * nz2(i * 0.9 + f, k * 1.1))),
      b.ruin
    );
    // sešité díly a zuby ornamentu
    dokola(
      16,
      1,
      (_, i) => {
        const a = (i / 16) * TAU;
        void a;
        trub(
          [
            [0, 0.05, R(0) - 0.98],
            [0, 2.25, R(2.25) - 0.98]
          ],
          0.03,
          i % 2 ? '#4f3f30' : bi,
          3
        );
        trub(
          [
            [0, 2.9, R(2.9) - 0.98],
            [0, H - 0.3, R(H - 0.3) - 0.98]
          ],
          0.028,
          '#4f3f30',
          3
        );
        t3(g, [-0.32, 2.98, R(2.98) - 0.96], [0.32, 2.98, R(2.98) - 0.96], [0, 3.5, R(3.5) - 0.96], bi);
        kos(0, 2.58, 0.34, 0.36, R(2.58) - 0.955, bi);
      },
      0
    );
    tyce(H, 0.25, 1.5, 9, '#7d6244');
    // vchod z kožešin mezi kůly
    na(0, 0, 6, () => {
      for (const s of [-1, 1]) {
        const x = 3 + s * 1.12;
        s === vs ? bok(x + s * 0.06, 0, 2.4, -1.5, 0, K) : bok(x - s * 0.06, 0, 2.4, -1.5, 0, dk(K, 0.6));
        trub(
          [
            [x, 0, 0.02],
            [x - s * 0.02, 2.4, 0.02]
          ],
          0.08,
          '#7d6244',
          5
        );
      }
      q4(g, [1.85, 2.42, 0.1], [4.15, 2.42, 0.1], [4, 2.72, -1.7], [2, 2.72, -1.7], bi, undefined, K);
      pl(1.85, 2.26, 4.15, 2.44, 0.1, '#a2382c');
      for (let i = 0; i < 9; i++) t3(g, [1.88 + i * 0.25, 2.26, 0.1], [2 + i * 0.25, 2.04, 0.1], [2.12 + i * 0.25, 2.26, 0.1], bi);
    });
    zaves(d, q, dk(K, 1.1), '#a2382c');
    dym(3, H + 0.3, 3, 1.1);
    na(0, 0, 6, () => (sane(3 + vs * 2.1, -0.2), v === 1 && susakRyb(3 - vs * 2.6 - 0.4, 3 - vs * 2.6 + 0.5, 0)));
  },
  // vojenský stan s kamínky
  stred: (d, ok) => {
    const { b, v } = d,
      c = ['#666c4a', '#77745a', '#5c6650'][v],
      c2 = dk(c, 1.22),
      h0 = 1.55,
      h1 = 3.5,
      w = 2.9,
      s = (y: number) => (y < h0 ? w : w * (1 - (y - h0) / (h1 - h0)));
    // střecha s průvěsem a boky
    for (const q of [1, -1])
      for (let i = 0; i < 4; i++) {
        const z0 = 5.95 - (i * 5.9) / 4,
          z1 = 5.95 - ((i + 1) * 5.9) / 4,
          pr = (z: number) => -0.12 * Math.sin((z / 5.95) * PI),
          a: V3 = [3 + q * (w + 0.3), h0 - 0.12, z0],
          e: V3 = [3 + q * (w + 0.3), h0 - 0.12, z1],
          k: V3 = [3, h1 + pr(z1), z1],
          t: V3 = [3, h1 + pr(z0), z0],
          m = (p: V3, u: V3): V3 => [(p[0] + u[0]) / 2, (p[1] + u[1]) / 2 - 0.13, (p[2] + u[2]) / 2],
          A = m(a, t),
          E = m(e, k),
          cc = od(i === b.no % 4 && q === vs ? '#8a8262' : c2, 0.06);
        if (q > 0) (q4(g, a, e, E, A, dk(cc, 0.9)), q4(g, A, E, k, t, cc));
        else (q4(g, e, a, A, E, dk(cc, 0.9)), q4(g, E, A, t, k, cc));
        // spodek kvůli stínu
        q > 0 ? q4(g, t, k, e, a, '#26261c') : q4(g, a, e, k, t, '#26261c');
        const B: V3 = [3 + q * w, 0, z0],
          F: V3 = [3 + q * w, 0, z1],
          G: V3 = [3 + q * w, h0, z1],
          I: V3 = [3 + q * w, h0, z0];
        q > 0 ? q4(g, B, F, G, I, dk(c, 0.7), undefined, c) : q4(g, F, B, I, G, dk(c, 0.7), undefined, c);
        // napínací lana a kolíky
        if (q === vs)
          (trub(
            [
              [3 + q * (w + 0.3), h0 - 0.1, z0 - 0.7],
              [3 + q * (w + 1.35), 0.05, z0 - 0.7]
            ],
            0.022,
            '#b0a88c',
            3
          ),
            kr(3 + q * (w + 1.35) - 0.04, 0, 3 + q * (w + 1.35) + 0.04, 0.24, z0 - 0.74, z0 - 0.66, '#6d5638'));
      }
    na(0, 0, 6, () => {
      const X = 3 + vs * 1.78,
        O: Otvor[] = [
          [1.95, 0, 4.05, 2.3],
          [X - 0.34, 0.75, X + 0.34, 1.4]
        ];
      zedObrys(3, s, 0, h1 - 0.05, 0.4, O, k => od(c, 0.05 + (k % 2) * 0.02));
      ok(X - 0.34, 0.75, X + 0.34, 1.4, 0, { par: null });
      SAMB.pruh(c2, 0.1)(X - 0.34, 0.75, X + 0.34, 1.4);
      dvere(3, '#5a5a40', 'polstr', { c2: '#77745a' });
      for (const k of [-1, 1]) kb(3 + k * 1.13 - 0.08, 0, 3 + k * 1.13 + 0.08, 2.44, 0, 0.1, '#6d5638', { v: true });
      kb(1.8, 2.36, 4.2, 2.5, 0, 0.12, '#6d5638', { s: false });
      // bílé kolo s čísílkem stanu
      kruh(3, 2.98, 0.27, 0.02, '#c9c4b2', 10);
      cislo(3, 2.86, 0.022, b.no % 10, '#c9c4b2', 0.05);
      g.push();
      pytle(0.1, 1.55, 0, 3, 0.1);
      g.pop();
    });
    bokPytle(3 + vs * (w + 0.3), 0, 0.3, 4.6);
    const X = 3 + vs * 1.3;
    trub(
      [
        [X, 2.2, 2.4],
        [X, 4.2, 2.4]
      ],
      0.13,
      '#4a4540',
      7
    );
    g.at(X, 4.2, 2.4, g => g.cyl(0.02, 0.27, 0.22, '#3a3632', { seg: 7 }));
    dym(X, 4.5, 2.4, 0.9);
    trub(
      [
        [3 - vs * 2.4, 0, 5.4],
        [3 - vs * 2.4, 4.6, 5.4]
      ],
      0.045,
      '#6d5638',
      4
    );
    antena(3 - vs * 2.4, 3.2, 5.4, 1.6);
  },
  // kalmycká kibitka s tulipány
  povolzi: (d, ok) =>
    jurtaPlst(d, ok, { c: '#d5cfbf', pas: '#a8262a', zl: '#d2a03a', ob: '#a8262a', dv: '#a8262a', dv2: '#d2a03a', H: 4.1, vz: 0, krk: true }),
  // zemljanka: srubové čelo v zasypané mohyle
  ural: (d, ok) => {
    const { b, v } = d,
      sr = ['#8c6a4e', '#806854', '#96704e'][v],
      re = '#8a4a2c',
      c = zima ? '#8f948c' : ['#5d6040', '#6a6246', '#54583c'][v],
      f = r.f(0, 40);
    const M = (u: number, w: number, q = 1): V3 => {
      const a = -Math.cos(u * PI),
        t = Math.sin(u * PI),
        k = Math.sqrt(Math.max(0, 1 - w ** 2.6));
      return [3 + a * 3.3 * k * q, Math.max(0, t * k * (3.25 + 0.5 * (nz2(a * 2.4 + f, w * 3.2) - 0.5)) * q), lp(5.92, -0.35, w)];
    };
    patch(
      g,
      16,
      10,
      (u, w) => M(u, w),
      (p, u, w) => dk(nz2(p[0] * 1.3 + f, p[2] * 1.3) > 0.62 ? mx(c, '#7a6244', 0.6) : c, 0.7 + 0.5 * nz2(p[0] * 2.3 + f, p[2] * 2.1 + p[1])),
      { j: 0.12 }
    );
    patch(
      g,
      10,
      4,
      (u, w) => M(u, w, 0.92),
      () => C('#1c1814'),
      { flip: true }
    );
    // trsy trávy, kameny a kláda, která drží drn
    for (let i = 0; i < 16; i++) {
      const u = 0.5 + vs * r.f(-0.42, 0.4),
        w = r.f(0.08, 0.72),
        [x, y, z] = M(u, w);
      if (i % 4 === 0) g.at(x, y, z, g => g.rx(r.f(-0.3, 0.3)).cyl(0.02, 0.2, 0.2, hx(od('#8a867c', 0.15)), { seg: 5 }));
      else
        for (const s of [-0.12, 0, 0.12])
          t3(
            g,
            [x + s - 0.07, y - 0.05, z + 0.05],
            [x + s + 0.07, y - 0.05, z - 0.05],
            [x + s * 2, y + r.f(0.25, 0.45), z],
            od(zima ? '#a39a78' : '#7a7a44', 0.2)
          );
    }
    trub(
      [
        [3 + vs * 2.95, 1.35, 5.6],
        [3 + vs * 2.75, 1.55, 2.6]
      ],
      0.13,
      sr,
      5
    );
    na(0, 0, 6, () => {
      const X = 3 + vs * 1.78,
        O: Otvor[] = [
          [1.95, 0, 4.05, 2.3],
          [X - 0.4, 0.85, X + 0.4, 1.6]
        ];
      zdivo('srub', 0.35, 5.65, 0, 2.7, O, sr);
      zhlavi([0.42, 5.58], 0, 2.7, sr);
      ok(X - 0.4, 0.85, X + 0.4, 1.6, 0, { par: '#a59c88' });
      SAMB.pruh('#a59c88', 0.12)(X - 0.4, 0.85, X + 0.4, 1.6);
      dvere(3, '#4a3426', 'prkna', { c2: re });
      kb(1.75, 2.34, 4.25, 2.6, 0, 0.2, dk(sr, 1.15), { s: vs > 0 });
      // kulatiny stropu a prkenná stříška
      for (let i = 0; i < 9; i++)
        (kb(0.5 + i * 0.6 - 0.13, 2.7, 0.5 + i * 0.6 + 0.13, 2.96, -0.5, 0.35, od(sr, 0.12), { s: false }),
          kruh(0.5 + i * 0.6, 2.83, 0.13, 0.36, '#a98659', 6));
      kb(0.2, 2.96, 5.8, 3.05, -0.7, 0.5, dk(sr, 0.9), { s: vs > 0 });
      if (zima) (previs(0.2, 5.8, 3.08, 0.46, 0.13), ledy(0.2, 5.8, 2.96, 0.5, 1.2));
      cislo(4.55, 2.06, 0.1, b.no, '#5a2c22', 0.05);
      // důlní vozík s uhlím
      na(3 - vs * 2.35, 0, 0.75, () => {
        kr(-0.55, 0.32, 0.55, 0.95, -0.4, 0.4, od(re, 0.1), '#17171a');
        for (const s of [-0.32, 0.32]) kruh(s, 0.22, 0.2, 0.43, '#2f2a26', 9);
        for (let i = 0; i < 7; i++)
          kr(r.f(-0.45, 0.2), 0.9, r.f(0.3, 0.5), r.f(1, 1.2), r.f(-0.3, 0), r.f(0.1, 0.35), r.pick(['#1b1b1e', '#26262a']));
      });
    });
    const X = 3 + vs * 1.1;
    trub(
      [
        [X, 2.4, 3],
        [X, 4.3, 3]
      ],
      0.17,
      re,
      7
    );
    g.at(X, 4.3, 3, g => g.cyl(0.02, 0.33, 0.26, '#4a3a32', { seg: 7 }));
    dym(X, 4.6, 3, 1.1);
  },
  // naftařský sud na saních
  zsibir: (d, ok) => {
    const { b, v } = d,
      R = 2.5,
      yc = 2.85,
      bi = '#d3d5cf',
      c = ['#dc7428', '#3576b2', '#c9a02c'][v],
      c2 = ['#3576b2', '#dc7428', '#a2492f'][v],
      n = 18,
      P = (u: number, z: number, q = 1): V3 => [3 + Math.cos(u * TAU) * R * q, yc + Math.sin(u * TAU) * R * q, z];
    for (const [z0, z1, k] of [
      [5.9, 4, c],
      [4, 2, bi],
      [2, 0.1, c]
    ] as [number, number, Cl][])
      patch(
        g,
        n,
        3,
        (u, w) => P(u, lp(z0, z1, w)),
        p => dk(mx(k, '#6b3a20', nz2(p[2] * 1.3 + b.no, p[1] * 1.7) > 0.66 ? 0.5 : 0.04), lp(0.72, 1.08, (p[1] - yc) / R / 2 + 0.5)),
        { wrap: true, flip: true, j: 0.04 }
      );
    patch(
      g,
      10,
      1,
      (u, w) => P(u, lp(5.8, 0.2, w), 0.95),
      () => C('#1a1816'),
      { wrap: true }
    );
    for (const z of [0.2, 2, 4, 5.8])
      patch(
        g,
        n,
        1,
        (u, w) => P(u, lp(z + 0.11, z - 0.11, w), 1.03),
        () => C(c2),
        { wrap: true, flip: true }
      );
    // líha
    for (const s of [-1, 1]) {
      trub(
        [
          [3 + s * 1.3, 0.12, 0],
          [3 + s * 1.3, 0.12, 5.6],
          [3 + s * 1.3, 0.5, 6.35]
        ],
        0.14,
        '#4f4a42',
        5
      );
      for (const z of [0.9, 3, 5]) kr(3 + s * 1.3 - 0.15, 0.1, 3 + s * 1.3 + 0.15, 0.95, z - 0.2, z + 0.2, '#5d574c');
    }
    na(0, 0, 6, () => {
      const X = 3 + vs * 1.62,
        s = (y: number) => Math.sqrt(Math.max(0, (R * 0.985) ** 2 - (y - yc) ** 2)),
        O: Otvor[] = [
          [1.95, 0, 4.05, 2.3],
          [X - 0.4, 1.55, X + 0.4, 2.35]
        ];
      na(0, 0, -0.08, () => {
        zedObrys(3, s, yc - R + 0.05, yc + R - 0.04, 0.3, O, () => c);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            e = ((i + 1) / n) * TAU,
            p = (t: number, q: number): V3 => [3 + Math.cos(t) * R * q, yc + Math.sin(t) * R * q, 0.06];
          if (Math.sin(a) > -0.75 || Math.abs(Math.cos(a)) > 0.5) q4(g, p(a, 0.9), p(a, 1.03), p(e, 1.03), p(e, 0.9), bi);
        }
        kruh(3, yc + 1.35, 0.52, 0.03, bi, 12);
        kruh(3, yc + 1.35, 0.38, 0.04, '#2c3f4a', 12, 0.38, '#141c22', -0.95);
        for (const k of [-1, 1]) cara(3 + k * 0.9, yc + 0.42, 3 + k * 2.1, yc + 0.42, 0.16, 0.02, c2);
        ok(X - 0.4, 1.55, X + 0.4, 2.35, 0, { par: bi });
        SAMB.pruh(bi, 0.12)(X - 0.4, 1.55, X + 0.4, 2.35);
      });
      for (const s2 of [-1, 1]) kb(s2 < 0 ? 1.75 : 4.05, 0, s2 < 0 ? 1.95 : 4.25, 2.5, -0.5, 0, bi, { b: true, s: false });
      dvere(3, c2, 'sklo');
      kb(1.65, 2.32, 4.35, 2.5, -0.3, 0.85, bi, { s: vs > 0 });
      if (zima) (previs(1.65, 4.35, 2.52, 0.84, 0.12), ledy(1.65, 4.35, 2.34, 0.86, 1.2));
      kramy(3 - vs * 2.5 - 0.4, 0, 0.5);
    });
    const X = 3 + vs * 0.9;
    trub(
      [
        [X, yc + R - 0.4, 2.6],
        [X, yc + R + 1.3, 2.6]
      ],
      0.15,
      '#5a5550',
      7
    );
    g.at(X, yc + R + 1.3, 2.6, g => g.cyl(0.02, 0.3, 0.24, '#4a4540', { seg: 7 }));
    dym(X, yc + R + 1.6, 2.6, 1);
    antena(3 - vs * 0.8, yc + R - 0.1, 1.4, 2.6);
    cervene(3, yc + R - 0.1, 5.3, 1.1);
  },
  // osmiboká srubová jurta
  vsibir: (d, ok) => {
    const { b, v } = d,
      bi = '#d2cab4',
      mo = SIBIR[v],
      sr = ['#94724e', '#7d6248', '#a17c54'][(b.seed >>> 7) % 3],
      pr = STARA[(b.seed >>> 9) % 3],
      n = 8,
      R = 2.9,
      H = 2.62;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        w = 2 * R * Math.tan(PI / n) + 0.02;
      g.push().t(3, 0, 3).ry(a).t(0, 0, R);
      if (Math.sin(a) * vs + Math.cos(a) < -0.3) pl(-w / 2, 0, w / 2, H, 0, dk(sr, 0.7));
      else {
        const O: Otvor[] = i ? [] : [[-1.05, 0, 1.05, 2.3]];
        zdivo('srub', -w / 2, w / 2, 0, H, O, sr);
        for (let y = 0; y < 9; y++) if (y % 2) kruh(-w / 2 + 0.02, y * 0.29 + 0.15, 0.13, 0.14, '#a98659', 6);
        if (i) {
          pl(-w / 2, H - 0.5, w / 2, H - 0.06, 0.1, bi);
          for (let k = 0; k < 4; k++) kos(-w / 2 + ((k + 0.5) * w) / 4, H - 0.28, 0.4, 0.34, 0.11, k % 2 ? mo : '#a2492f');
        }
      }
      g.pop();
    }
    na(0, 0, 3 + R, () => {
      dvere(3, '#4a3626', 'rezba', { c2: mo });
      SAMB.vyrez(bi, mo, 0, 0.16)(1.95, 0.12, 4.05, 2.3);
    });
    // okno v bedně na šikmé stěně
    na(0, 0, 5.62, () => kasna(3 + vs * 1.86 - 0.34, 0.98, 3 + vs * 1.86 + 0.34, 1.78, 0.75, bi, 0.13));
    ok(3 + vs * 1.86 - 0.34, 0.98 + 0, 3 + vs * 1.86 + 0.34, 1.78, 5.62 - 6 + 6, { par: bi });
    stan(3, 3, H + 0.02, R + 0.45, 2.1, 8, { typ: 'prkna', c: pr, m: 1 }, PI / 8 + PI / 2);
    // nástavek s dýmníkem
    g.push().t(3, H + 1.75, 3);
    g.cyl(0.62, 0.66, 0.6, hx(sr), { seg: 8 });
    g.pop();
    stan(3, 3, H + 2.35, 0.85, 0.75, 8, { typ: 'prkna', c: pr, m: 0.6 }, PI / 8 + PI / 2);
    dym(3 + vs * 0.4, H + 2.7, 3.3, 1);
    konik(3, H + 3.05, 3.4, bi);
    na(0, 0, 6, () => (serge(3 - vs * 2.5, 0.9, 2.9), hranice(3 + vs * 2.2 - 0.7, 3 + vs * 2.2 + 0.7, 0.6, 0.5)));
  },
  // urasa: březová kůra na vysokých kůlech
  jakut: (d, _, q) => {
    const { b, v } = d,
      K = ['#c2ad8a', '#b59c78', '#cbbb9c'][v],
      hn = '#7a4a34',
      mo = '#35688c',
      Y = [0, 0.95, 0.97, 1.4, 1.42, 2.5, 2.52, 2.95, 2.97, 4.1, 4.12, 4.5, 4.52, 6.2],
      R = (y: number) => 0.3 + 2.58 * (1 - y / 6.25) ** 0.82,
      f = r.f(0, 30);
    plast(
      Y.map((y): V2 => [R(y), y]),
      16,
      (k, i) =>
        [2, 3].includes(k) ? hn : [6, 7].includes(k) ? '#d9d2be' : [10, 11].includes(k) ? mo : dk(K, 0.82 + 0.36 * nz2(i * 1.3 + f, k * 2.1)),
      b.ruin
    );
    dokola(
      16,
      1,
      (_, i) => {
        // stehy na kůře a zuby na světlém pásu
        for (const [y0, y1] of [
          [1.5, 2.4],
          [3.05, 4],
          [4.6, 5.8]
        ])
          trub(
            [
              [0, y0, R(y0) - 0.98],
              [0, y1, R(y1) - 0.98]
            ],
            0.026,
            '#6d5238',
            3
          );
        const w = (R(2.6) * TAU) / 16 / 2;
        t3(g, [-w * 0.9, 2.56, R(2.56) - 0.97], [w * 0.9, 2.56, R(2.56) - 0.97], [0, 2.92, R(2.92) - 0.97], i % 2 ? hn : mo);
        kos(0, 1.19, 0.36, 0.34, R(1.19) - 0.98, i % 2 ? '#d9d2be' : '#c9a03a');
      },
      0
    );
    tyce(6.15, 0.28, 1.1, 8, '#7d6244');
    if (b.y0) na(0, 0, 6, () => schody(3, 1.25, b.y0!, 1.75, '#8a7a62'));
    na(0, 0, 6, () => {
      for (const s of [-1, 1]) {
        const x = 3 + s * 1.05;
        kb(s < 0 ? x - 0.24 : x, 0, s < 0 ? x : x + 0.24, 2.6, -1.7, 0, K, { b: true, s: false });
      }
      kb(1.95, 2.3, 4.05, 2.62, -1.7, 0, K, { s: false });
      q4(g, [1.6, 2.6, 0.18], [4.4, 2.6, 0.18], [4.1, 3.05, -1.9], [1.9, 3.05, -1.9], '#d9d2be', undefined, K);
      pl(1.6, 2.42, 4.4, 2.62, 0.18, hn);
      for (const x of [2.2, 3, 3.8]) kos(x, 2.52, 0.3, 0.16, 0.19, '#d9d2be');
    });
    zaves(d, q, '#9a7a5a', '#d9d2be');
    dym(3, 6.5, 3, 1.1);
    na(0, -(b.y0 ?? 0), 6, () => (serge(3 + vs * 2.4, 1.2, 3.5), serge(3 + vs * 1.9, 1.75, 2.9, '#8a6a44')));
  },
  // jaranga s velrybími žebry
  dalny: (d, _, q) => {
    const { b, v } = d,
      K = ['#8f8068', '#9a8c74', '#7f745f'][v],
      ko = '#d6d2c2',
      f = r.f(0, 30),
      P: V2[] = [
        [2.86, 0],
        [2.9, 0.7],
        [2.82, 1.35],
        [2.5, 2.05],
        [1.95, 2.7],
        [1.2, 3.2],
        [0.35, 3.45]
      ];
    plast(P, 18, (k, i) => dk(nz2(Math.floor(i / 2) * 1.7 + f, k * 0.9 + f) > 0.6 ? '#c2b498' : K, 0.8 + 0.4 * nz2(i * 0.8 + f, k * 1.3)), b.ruin);
    // lana přes kůže a na nich kameny
    dokola(
      18,
      1,
      (_, i) => {
        if (i % 2) return;
        trub(
          P.map(([R, y]): V3 => [0, y + 0.03, R - 0.96]),
          0.035,
          '#4a4034',
          3
        );
        g.at(0, 0.62, 2.02, g => g.rz(r.f(0, 1)).sph(0.21, hx(od('#7a7c7a', 0.16)), { seg: 6 }));
      },
      0.6
    );
    for (const y of [1.35, 2.7]) {
      const R = y < 2 ? 2.86 : 1.99;
      for (let i = 0; i < 18; i++)
        trub(
          [
            [3 + Math.cos((i / 18) * TAU) * R, y, 3 + Math.sin((i / 18) * TAU) * R],
            [3 + Math.cos(((i + 1) / 18) * TAU) * R, y, 3 + Math.sin(((i + 1) / 18) * TAU) * R]
          ],
          0.035,
          '#4a4034',
          3
        );
    }
    na(0, 0, 6, () => {
      for (const s of [-1, 1]) kb(s < 0 ? 1.78 : 4.05, 0, s < 0 ? 1.95 : 4.22, 2.42, -1.3, -0.02, K, { b: true, s: false });
      q4(g, [1.7, 2.36, 0.08], [4.3, 2.36, 0.08], [4, 2.85, -1.5], [2, 2.85, -1.5], '#c2b498', undefined, K);
      pl(1.7, 2.22, 4.3, 2.4, 0.08, dk(K, 0.8));
      // čelistní kosti velryby jako brána
      for (const s of [-1, 1]) {
        const B: V3[] = Array.from({ length: 8 }, (_, i) => {
          const t = i / 7;
          return [3 + s * (1.42 + 0.62 * Math.sin(t * PI * 0.86) - 1.36 * t ** 3), 4.6 * Math.sin(t * PI * 0.5) ** 0.9, 0.42 - 0.3 * t];
        });
        for (let i = 0; i < 7; i++) trub([B[i], B[i + 1]], 0.2 * (1 - i * 0.095), od(ko, 0.06), 6);
      }
      // obratle na sezení
      for (const x of [3 - vs * 2.2, 3 - vs * 2.85])
        (g.at(x, 0, 0.35, g => g.cyl(0.26, 0.28, 0.42, ko, { seg: 8 })), kr(x - 0.42, 0.14, x + 0.42, 0.26, 0.28, 0.42, dk(ko, 0.92)));
    });
    zaves(d, q, '#a08c6c', '#1f5f8c');
    dym(3, 3.6, 3, 1);
    if (v !== 1) na(0, 0, 6, () => lodka(3 + vs * 2.6, 0, -0.1, 2.2, '#a08c6c', '#5a4a38'));
  },
  // pastýřská koliba: bílé kamení a rákosová špička
  jih: (d, ok) => {
    const { b, v } = d,
      c = ['#d3ccba', '#bfae8e', '#d8c3a4'][v],
      sl = ['#a88f58', '#97804e'][(b.seed >>> 7) % 2],
      ok2 = ['#3f6f8a', '#4c7a68', '#7a5a3a'][v],
      n = 12,
      R = 2.72,
      H = 2.2,
      Z = 2.62;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        w = 2 * R * Math.tan(PI / n) + 0.02;
      g.push().t(3, 0, Z).ry(a).t(0, 0, R);
      if (Math.sin(a) * vs + Math.cos(a) < -0.3) pl(-w / 2, 0, w / 2, H, 0, dk(c, 0.7));
      else zdivo(v ? 'kamen' : 'hlina', -w / 2, w / 2, 0, H, [], c, 1);
      g.pop();
    }
    // střecha ve třech stupních
    stan(3, Z, H - 0.05, R + 0.5, 1.9, n, { typ: 'dosek', c: sl, m: 0.95, der: b.ruin > 0.4 ? b.ruin * 0.7 : 0 }, PI / n + PI / 2);
    stan(3, Z, H + 0.95, R * 0.66, 1.7, n, { typ: 'dosek', c: dk(sl, 1.08), m: 0.8 }, PI / n + PI / 2);
    trub(
      [
        [3, H + 2.5, Z],
        [3.05, H + 3.3, Z]
      ],
      0.09,
      '#6a5436',
      5
    );
    zadveri(1.1, c, '#7a5638', ok2, dk(ok2, 1.3), 'kazety', 2.46);
    na(3, 2.5, 5.35, () => pult(-1.3, 1.3, 1.15, 0.62, 0.12, { typ: 'dosek', c: dk(sl, 1.05), m: 0.62 }, '#7a5638'));
    na(0, 0, 5.2, () => kasna(3 + vs * 1.86 - 0.3, 0.9, 3 + vs * 1.86 + 0.3, 1.6, 0.8, '#7a5638', 0.1));
    ok(3 + vs * 1.86 - 0.3, 0.9, 3 + vs * 1.86 + 0.3, 1.6, 5.2, { par: '#7a5638' });
    na(0, 0, 6, () => {
      listi(1.4, 2, 0.1, 2.6, 0.1, 1);
      for (let i = 0; i < 3; i++) dzban(3 - vs * (1.9 + i * 0.45), 0, 0.1 + (i % 2) * 0.35, 1.9 - i * 0.3);
      if (v === 1) pec(3 + vs * 2.5, 0.35, 0.5, '#b59468');
    });
  },
  // kozácký kurin
  ukraj: (d, ok) => {
    const { b, v } = d,
      bi = '#dfdaca',
      c = [bi, '#a9c0cc', '#dccf9e'][v],
      mo = ['#3f6f9c', '#a8322c', '#4f7a4a'][v],
      sl = '#a88b54',
      X = 3 + vs * 1.95,
      cela = (w: number, O: Otvor[]) => {
        zdivo('hlina', 0, w, 0, 2.6, O, c);
        pl(0, 0, w, 0.45, 0.02, mo);
        pl(0, 0.45, w, 0.52, 0.022, '#201c1c');
      };
    na(0.15, 0, 6, () => {
      cela(5.7, [
        [1.8, 0, 3.9, 2.3],
        [X - 0.15 - 0.42, 0.9, X - 0.15 + 0.42, 1.8]
      ]);
      dvere(2.85, mo, 'kazety', { c2: bi });
      SAMB.pruh(mo, 0.18)(1.8, 0, 3.9, 2.3);
      kvitek(X - 0.15, 2.18, 0.13, '#a8262a');
      for (const s of [-1, 1]) kvitek(3 - vs * 1.95 - 0.15 + s * 0.24, 1.2 + s * 0.2, 0.15, s > 0 ? '#a8262a' : '#d2a03a');
      cara(3 - vs * 1.95 - 0.15, 0.6, 3 - vs * 1.95 - 0.15, 1.5, 0.05, 0.016, '#4f6a34');
    });
    ok(X - 0.42, 0.9, X + 0.42, 1.8, 6, { par: mo });
    na(0, 0, 6, () => SAMB.pruh(mo, 0.13)(X - 0.42, 0.9, X + 0.42, 1.8));
    naStit(vs > 0 ? 5.85 : 0.15, 0.3, 6, () => {
      cela(5.7, []);
      pl(2.3, 0.8, 3.4, 2.5, 0.012, bi);
      vysivka(2.35, 0.85, 1, 1.6, VZOR.ruze, { r: '#a8262a', k: '#201c1c', z: '#c9982e' }, 0.02, { px: 0.077 });
    });
    q4(g, [5.85, 0, 0.3], [0.15, 0, 0.3], [0.15, 2.6, 0.3], [5.85, 2.6, 0.3], dk(c, 0.7));
    vs > 0
      ? q4(g, [0.15, 0, 0.3], [0.15, 0, 6], [0.15, 2.6, 6], [0.15, 2.6, 0.3], dk(c, 0.7))
      : q4(g, [5.85, 0, 6], [5.85, 0, 0.3], [5.85, 2.6, 0.3], [5.85, 2.6, 6], dk(c, 0.7));
    stan(3, 3.15, 2.52, 3.2, 4.5, 4, { typ: 'dosek', c: sl, m: 1, der: b.ruin > 0.4 ? b.ruin * 0.75 : 0 });
    for (const s of [-1, 1]) nos(g, [3 - s * 0.35, 6.5, 3.15], [3 + s * 0.4, 7.7, 3.15], 0.1, 0.1, '#6a5436');
    komin(3 - vs * 1.2, 4.2, 2.2, 1.6, bi, { w: 0.65, hlava: mo, kour: 0.8 });
    na(0, 0, 6, () => {
      for (const x of [3 - vs * 2.6, 3 - vs * 2.1, 3 + vs * 2.75]) slunecnicka(x, 0.45, r.f(1.6, 2.4));
      dzban(3 - vs * 1.55, 0, 0.3, 1.7);
    });
  },
  // bouda z převráceného kutru
  pobalti: (d, ok) => {
    const { b, v } = d,
      tr = ['#3a332c', '#4a3428', '#2f3a40'][v],
      bi = '#dcd6c6',
      cc = ['#3f6f92', '#7a3028', '#4f7a5c'][v],
      H = 4.3,
      W = (z: number) => 1 - Math.max(0, (2.6 - z) / 3.4) ** 2.2,
      s = (y: number) => (y < 0.75 ? 2.85 : 2.85 * (1 - ((y - 0.75) / (H - 0.75)) ** 1.7) ** 0.8);
    const B = (q: number, u: number, y: number, o = 0): V3 => {
      const z = lp(5.96, 0.1, u),
        t = (y - 0.7) / (H - 0.7);
      return [3 + q * (s(Math.min(H - 0.001, y)) * W(z) - o), y - (1 - W(z)) * 1.2 * t + 0.25 * Math.max(0, u - 0.6) * t - o, z];
    };
    for (const q of [1, -1]) {
      for (const [y0, y1, n, c] of [
        [0.7, 1.4, 2, cc],
        [1.4, 1.68, 1, bi],
        [1.68, H, 7, tr]
      ] as [number, number, number, Cl][])
        for (let i = 0; i < n; i++) {
          const a = lp(y0, y1, i / n),
            e = lp(y0, y1, (i + 1) / n);
          // planka po plance, každá trochu přesahuje spodní
          patch(
            g,
            9,
            1,
            (u, w) => B(q, u, lp(a, e, w), w ? 0.05 : 0),
            (p, u, w) => dk(c, (w ? 1.12 : 0.74) * (0.88 + 0.24 * nz2(u * 9 + i * 3.1, v * 7 + i))),
            { flip: q < 0, j: 0.06 }
          );
        }
      patch(
        g,
        5,
        4,
        (u, w) => B(q, u, lp(0.7, H - 0.1, w), 0.12),
        () => C('#15120f'),
        { flip: q > 0 }
      );
    }
    // kýl a kormidlo
    const K: V3[] = [5.99, 4.5, 3, 1.5, 0.2].map(z => [3, H - (1 - W(z)) * 1.2 + 0.25 * Math.max(0, (5.96 - z) / 5.86 - 0.6) + 0.08, z]);
    for (let i = 0; i < 4; i++) trub([K[i], K[i + 1]], 0.13, dk(tr, 1.25), 5);
    // kamenná podezdívka
    for (let i = 0; i < 5; i++) {
      const z0 = lp(5.96, 0.6, i / 5),
        z1 = lp(5.96, 0.6, (i + 1) / 5),
        x0 = 2.86 * W(z0),
        x1 = 2.86 * W(z1),
        l = Math.hypot(x0 - x1, z0 - z1);
      // pro pravý bok jde stěna zepředu dozadu, pro levý opačně
      g.push()
        .t(3 + vs * (vs > 0 ? x0 : x1), 0, vs > 0 ? z0 : z1)
        .ry(vs > 0 ? PI / 2 + Math.atan2(x0 - x1, z0 - z1) : -PI / 2 - Math.atan2(x0 - x1, z0 - z1));
      zdivo('kamen', 0, l, 0, 0.8, [], '#a59c8a', 1);
      g.pop();
    }
    na(0, 0, 6, () => {
      const X = 3 + vs * 1.7,
        O: Otvor[] = [
          [1.95, 0, 4.05, 2.3],
          [X - 0.36, 0.95, X + 0.36, 1.75]
        ];
      zedObrys(
        3,
        y => s(y) - 0.03,
        0,
        H - 0.05,
        0.27,
        O,
        k => od(k % 2 ? bi : dk(bi, 0.88), 0.05)
      );
      ok(X - 0.36, 0.95, X + 0.36, 1.75, 0, { par: bi });
      SAMB.pruh(cc, 0.12)(X - 0.36, 0.95, X + 0.36, 1.75);
      dvere(3, cc, 'prkna', { c2: '#2d2a26' });
      SAMB.pruh(cc, 0.15)(1.95, 0, 4.05, 2.3);
      const A: V2[] = Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * 2 - 1,
          y = 0.75 + (H - 0.77) * (1 - Math.abs(t) ** 1.4);
        return [Math.sign(t) * s(Math.min(H - 0.03, y)), y];
      });
      for (let i = 0; i < 12; i++) cara(3 + A[i][0], A[i][1], 3 + A[i + 1][0], A[i + 1][1], 0.2, 0.05 + i * 0.001, tr);
      kajuta(3, 3.05, 0.36, cc, 0.02);
      lucerna(3 - vs * 1.35, 1.9, 0);
      // sítě a sudy
      for (let i = 0; i < 4; i++)
        g.at(3 - vs * (2 + (i % 2) * 0.45), 0.2 + Math.floor(i / 2) * 0.32, 0.35, g => g.sph(0.22, i % 2 ? '#c8582e' : bi, { seg: 7 }));
      kadlub(3 + vs * 2.6, 0.4, 0.9);
    });
    trub(
      [
        [3 + vs * 0.9, 3, 2.6],
        [3 + vs * 0.9, 5, 2.6]
      ],
      0.13,
      '#4a4540',
      7
    );
    g.at(3 + vs * 0.9, 5, 2.6, g => g.cyl(0.02, 0.27, 0.22, '#3a3632', { seg: 7 }));
    dym(3 + vs * 0.9, 5.3, 2.6, 0.9);
  },
  // kamenný úl pastevců
  kavkaz: (d, ok) => {
    const { b, v } = d,
      c = ['#c9a893', '#8f8a80', '#b89a80'][v],
      n = 14,
      H = 4.2,
      m = 11,
      Z = 2.62,
      R = (y: number) => 2.76 * (1 - (y / (H * 1.06)) ** 2.3) ** 0.62;
    for (let k = 0; k < m; k++) {
      const y0 = (k * H) / m,
        y1 = ((k + 1) * H) / m,
        R0 = R(y0),
        R1 = R0 * 0.985,
        R2 = R(y1);
      for (let i = 0; i < n; i++) {
        const o = k % 2 ? 0.5 : 0,
          a = -((i + o) / n) * TAU,
          e = -((i + 1 + o) / n) * TAU,
          P = (t: number, q: number, y: number): V3 => [3 + Math.cos(t) * q, y, Z + Math.sin(t) * q],
          t = (a + e) / 2,
          vid = Math.cos(t) * vs + Math.sin(t) > -0.45,
          cc = mx(dk(c, r.f(0.76, 1.2)), '#7d7a72', r.f(0, 0.3)),
          s = vid ? 0.012 : 0;
        q4(g, P(a - s, R0, y0 + 0.02), P(e + s, R0, y0 + 0.02), P(e + s, R1, y1), P(a - s, R1, y1), dk(cc, 0.86), undefined, cc);
        q4(g, P(a, R1, y1), P(e, R1, y1), P(e, R2 * 0.97, y1), P(a, R2 * 0.97, y1), dk(cc, 1.08));
      }
    }
    na(0, 0, Z - 3, () =>
      plast(
        [
          [2.5, 0],
          [2.4, 1.6],
          [1.85, 2.9],
          [0.55, 4]
        ],
        10,
        () => dk(c, 0.4)
      )
    );
    g.at(3, H - 0.05, Z, g => g.cyl(0.5, 0.62, 0.32, hx(dk(c, 0.85)), { seg: 9, top: '#14110f' }));
    zadveri(1.3, dk(c, 1.08), '#6a4630', '#5a3424', '#8a5a38', 'rezba', 2.6);
    na(0, 0, 5.2, () => kasna(3 + vs * 1.88 - 0.3, 0.9, 3 + vs * 1.88 + 0.3, 1.6, 0.95, dk(c, 1.12), 0.13));
    ok(3 + vs * 1.88 - 0.3, 0.9, 3 + vs * 1.88 + 0.3, 1.6, 5.2, { par: dk(c, 1.12) });
    na(0, 0, 6, () => {
      krajka(1.6, 4.4, 2.6, -0.2, 0.28, 0.23, '#8a5534');
      zidka(vs > 0 ? 0 : 4.5, vs > 0 ? 1.5 : 6, 0.55, 0.6, c);
      dzban(3 + vs * 2.6, 0, 0.35, 2, '#a8603c');
    });
    dym(3, H + 0.4, Z, 0.9);
  },
  kazach: (d, ok) => jurtaPlst(d, ok, { c: '#dcd5c2', pas: '#23898a', zl: '#c9962e', ob: '#a2492f', dv: '#23898a', dv2: '#c9962e', H: 3.6, vz: 1 }),
  asie: (d, ok) => jurtaPlst(d, ok, { c: '#c2b190', pas: '#8a2c34', zl: '#dcd4bc', ob: '#1f5a94', dv: '#1f5a94', dv2: '#c9962e', H: 3.95, vz: 2 })
};
/** Plstěná jurta: rákosová stěna, vyšívaný pás, provazy a kruh na vrcholu. */
function jurtaPlst(d: Dum, ok: Oknar, o: { c: Cl; pas: Cl; zl: Cl; ob: Cl; dv: Cl; dv2: Cl; H: number; vz: number; krk?: boolean }) {
  const { b, v } = d,
    k = v ? (v === 1 ? 0.92 : 1.05) : 1,
    c = dk(o.c, k),
    R = 2.74,
    Z = 2.7,
    h = 1.78,
    n = 20,
    f = r.f(0, 40),
    skvrna = (i: number, q: number) => 0.9 + 0.2 * nz2(i * 0.7 + f, q * 1.7 + f),
    // u asijské jurty je strop vypuklý, jinde rovný kužel
    S: V2[] =
      o.vz === 2
        ? [
            [R * 1.05, h - 0.06],
            [R * 0.93, h + 0.75],
            [R * 0.66, h + 1.5],
            [0.62, o.H - 0.1]
          ]
        : o.krk
          ? [
              [R * 1.05, h - 0.06],
              [R * 0.78, h + 0.72],
              [R * 0.44, h + 1.55],
              [0.55, o.H - 0.1]
            ]
          : [
              [R * 1.05, h - 0.06],
              [R * 0.77, h + 0.62],
              [R * 0.48, h + 1.2],
              [0.7, o.H - 0.1]
            ],
    pa = [0.55, 1.12];
  g.push().t(0, 0, Z - 3);
  plast(
    [
      [R, 0],
      [R, pa[0]],
      [R, pa[0] + 0.01],
      [R, pa[1]],
      [R, pa[1] + 0.01],
      [R, h]
    ],
    n,
    (q, i) => dk(q < 2 ? (o.vz === 2 ? '#a98c58' : dk(c, 0.86)) : q < 4 ? o.pas : c, skvrna(i, q)),
    b.ruin
  );
  plast(S, n, (q, i) => dk(o.vz === 0 && i % 4 === 0 ? mx(c, o.pas, q === 3 ? 0 : 0.35) : c, skvrna(i, q + 5) * 1.04), b.ruin);
  // ornamenty na pásu
  dokola(
    o.vz === 0 ? 14 : 16,
    R * 0.995,
    (w, i) => {
      const m = (pa[0] + pa[1]) / 2;
      if (o.vz === 0) {
        // tulipán
        mn(
          [
            [-0.02, m - 0.24],
            [0.02, m - 0.24],
            [0.02, m - 0.05],
            [-0.02, m - 0.05]
          ],
          0.05,
          o.zl
        );
        mn(
          [
            [-0.16, m - 0.06],
            [0.16, m - 0.06],
            [0.2, m + 0.2],
            [0, m + 0.06],
            [-0.2, m + 0.2]
          ],
          0.052,
          o.zl
        );
        kos(0, m + 0.08, 0.13, 0.3, 0.056, '#d5cfbf');
      } else if (o.vz === 1) rohy(0, m, 0.5, 0.05, i % 2 ? o.zl : c, 0.17);
      else (kos(0, m, w * 0.72, 0.46, 0.05, i % 2 ? o.zl : o.ob), kos(0, m, w * 0.36, 0.24, 0.056, o.pas));
      for (const y of [pa[0], pa[1]]) pl(-w / 2, y - 0.05, w / 2, y + 0.05, 0.055, o.zl);
      // rákosová zástěna nebo svislé prošití
      if (o.vz === 2) for (let q = 0; q < 3; q++) kos(lp(-w / 2, w / 2, (q + 0.5) / 3), 0.28, 0.2, 0.34, 0.045, (q + i) % 2 ? o.pas : '#c9b078');
      pl(-0.025, pa[1] + 0.05, 0.025, h, 0.045, dk(c, 0.7));
    },
    1.35
  );
  // provazy přes strop, na každém druhém cíp nášivky
  dokola(
    o.vz === 0 ? 12 : 14,
    1,
    (_, i) => {
      trub(
        S.map(([q, y]): V3 => [0, y + 0.03, q - 0.985]),
        0.035,
        i % 2 ? o.pas : '#7a6a50',
        3
      );
      const [a, e] = [S[0], S[1]];
      t3(g, [-0.42, a[1] + 0.03, a[0] - 0.96], [0.42, a[1] + 0.03, a[0] - 0.96], [0, e[1] - 0.05, e[0] - 0.92], i % 2 ? o.pas : o.ob);
      if (o.vz === 1) t3(g, [0.26, S[3][1] - 0.05, S[3][0] - 0.9], [-0.26, S[3][1] - 0.05, S[3][0] - 0.9], [0, S[2][1] + 0.1, S[2][0] - 0.92], o.pas);
    },
    0,
    0.5
  );
  // tünduk
  g.push().t(3, o.H - 0.12, 3);
  g.lathe(
    [
      [S[3][0] + 0.06, 0],
      [S[3][0] + 0.02, 0.16],
      [S[3][0] - 0.16, 0.2]
    ],
    hx(o.ob),
    { seg: 14 },
    false
  );
  g.at(0, 0.02, 0, g => g.cyl(S[3][0] - 0.1, S[3][0] - 0.1, 0.05, '#1a1512', { seg: 12 }));
  g.pop();
  for (const s of [0, 1])
    for (const q of [-0.16, 0.16])
      trub(
        [-1, -0.5, 0, 0.5, 1].map((t): V3 => {
          const x = t * S[3][0] * 0.9,
            y = o.H + 0.06 + 0.24 * (1 - t * t);
          return s ? [3 + q, y, 3 + x] : [3 + x, y, 3 + q];
        }),
        0.035,
        dk(o.ob, 1.2),
        3
      );
  // odklopená plachta tündüku
  q4(
    g,
    [3 - vs * 0.75, o.H - 0.02, 3.5],
    [3 - vs * 0.75 + 0.9 * (vs > 0 ? 0.5 : -0.5) + 0.45, o.H + 0.02, 2.4],
    [3 - vs * 1.5, o.H - 0.7, 2.3],
    [3 - vs * 1.55, o.H - 0.72, 3.4],
    dk(c, 0.95)
  );
  g.pop();
  zadveri(1.35, o.ob, o.dv2, o.dv, o.dv2, 'rezba');
  na(0, 0, 6, () => {
    for (const x of [1.82, 4.18]) for (let y = 0.35; y < 2.3; y += 0.42) kos(x, y, 0.17, 0.32, 0.01, o.dv2);
    for (let x = 2.15; x < 4; x += 0.42) kos(x, 2.41, 0.3, 0.15, 0.01, o.dv2);
  });
  // okénko v dřevěném rámu všité do plsti
  na(0, 0, 5.2, () => kasna(3 + vs * 1.86 - 0.32, 0.72, 3 + vs * 1.86 + 0.32, 1.36, 0.9, o.ob, 0.12));
  ok(3 + vs * 1.86 - 0.32, 0.72, 3 + vs * 1.86 + 0.32, 1.36, 5.2, { par: o.dv2 });
  dym(3 + vs * 0.2, o.H + 0.1, Z, 0.8);
  na(0, 0, 6, () => {
    // samovar na špalku, sedlo a kotel
    const x = 3 - vs * 2.15;
    kr(x - 0.28, 0, x + 0.28, 0.42, 0.02, 0.5, '#7a5c3c', '#9a7a52');
    g.at(x, 0.42, 0.26, g =>
      g.lathe(
        [
          [0.1, 0],
          [0.12, 0.1],
          [0.24, 0.2],
          [0.22, 0.5],
          [0.1, 0.58],
          [0.12, 0.72]
        ],
        '#c9a03a',
        { seg: 8, e: -0.5 }
      )
    );
    if (v !== 2)
      g.at(x - vs * 0.7, 0, 0.3, g =>
        g.lathe(
          [
            [0.18, 0],
            [0.36, 0.18],
            [0.38, 0.4],
            [0.33, 0.42]
          ],
          '#26241f',
          { seg: 8 }
        )
      );
  });
}
function jurta(d: Dum) {
  const { b } = d,
    q = runs(patro(b, 0, 0), 'F')[0];
  d.doors.push({ sec: 0, u: entU(patro(b, 0, 0)) });
  /** z = rovina okna v osách domu */
  const ok: Oknar = (x0, y0, x1, y1, z = 0, o = {}) => {
    const st = stavOkna(b.ruin),
      Z = z > 1 ? z : 6;
    na(0, 0, z > 1 ? z : z, () => okno(x0, y0, x1, y1, st, '#d0ccc0', TAB.kriz, { klid: true, ...o }));
    sviti(d, 0, 0, q, x0, y0, x1, y1, Z - 6, false, st);
  };
  (JUR[b.styl ?? 'kazach'] ?? JUR.kazach)(d, ok, q);
  if (stT) na(0, -(b.y0 ?? 0), b.D, () => uVchodu(entU(patro(b, 0, 0)), stT, 0, b.L, 2.3));
  kuly(d);
}

/** Postaví dům. Kdyby vyšel přes rozpočet (samé sekce, bohatý kraj), postaví ho znovu hrubší. */
/** Dlouhé domy, které se do meze napoprvé nevejdou: rovnou začnou hrubší, ať se nestaví dvakrát. */
const HNED: Record<string, number> = {
  p9vsibir: 0.35,
  p9asie: 0.3,
  p5vsibir: 0.3,
  stalinkavsibir: 0.75,
  stalinkaasie: 0.3,
  stalinkapovolzi: 0.5,
  vezasie: 0.75
};
function postav(b: Bld, cold: boolean, mez: number, f: (d: Dum) => void): Skorapka {
  for (
    let u = b.tpl.length > (b.kind === 'vez' ? 2 : 3) ? (HNED[b.kind + b.styl] ?? 0) : 0;
    ;
    u += Math.max(0.3, Math.min(0.9, (g.tris / mez - 1) * 2.5))
  ) {
    const d = zacni(b, cold, u);
    f(d);
    if (g.tris < mez || u > 1.1) return { g, wins: d.wins, doors: d.doors };
  }
}
/** Písek místo sněhu pod zdmi. */
const navate = (b: Bld): Cl | undefined => (b.styl === 'kazach' ? '#b39a6c' : undefined);
const pano = (b: Bld, cold: boolean) =>
  postav(b, cold, 24500, d => {
    const st = b.styl ?? 'sever',
      P = ((b.kind === 'stalinka' ? STA : b.kind === 'drevak' ? DRE : PAN)[st] ?? PAN.sever)(d);
    (b.kind === 'vez' ? vezak : b.kind === 'drevak' ? drevak : panelovy)(d, P);
    uZeme(d, { led: st === 'sever' ? 2 : 0, h: st === 'sever' ? 1.4 : 1, c: navate(b) });
  });
const mesto = (b: Bld, cold: boolean) =>
  postav(b, cold, 24500, d => {
    mestan(d);
    uZeme(d, { h: 0.7, c: navate(b) });
  });
const vesnice = (b: Bld, cold: boolean) =>
  postav(b, cold, 4950, d => {
    (b.kind === 'jurta' ? jurta : chalupa)(d);
    uZeme(d, { h: b.kind === 'jurta' ? 0.6 : b.styl === 'sever' ? 1.5 : 0.9, c: navate(b) });
  });
export const BYDLENI: Partial<Record<BK, (b: Bld, cold: boolean) => Skorapka>> = {
  p5: pano,
  p9: pano,
  vez: pano,
  stalinka: pano,
  drevak: pano,
  mestan: mesto,
  chalupa: vesnice,
  jurta: vesnice
};

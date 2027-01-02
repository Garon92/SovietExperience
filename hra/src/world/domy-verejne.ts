// Veřejné budovy druhé generace: obchody, školy, nemocnice, úřady, továrny, nádraží, chrámy, vchody do podzemí, loď…
//
// Kraj dává barvy, materiál, střechu a ornament (tabulka SLOHY), účel dává tvar a siluetu (jeden stavitel na druh budovy).
// Stavebnice nahoře (plochy, zdivo, okna, šambrány, římsy, vchody, střechy) je stejná jako u bytových domů v domy-bydleni.ts,
// aby úřad a panelák vedle sebe vypadaly jako jedno město.
// Dům stojí místně: x podél délky, y nahoru, z ke průčelí. Kamera vidí průčelí, jeden štít a střechu.
import { GB } from '../render/geo';
import { rng, Rng } from '../core/rng';
import { Bld, BK, digits, FH, hole, Skorapka, toWorld, Win } from './panelak';
import { patro, STOJANY } from './domy';
import { hasWindow, Run, runs } from './plan';
import { entU } from './estate';
import { C, Cl, dk, hx, lp, mx, nz, nz2, patch, PI, pipe, q4, sst, t3, TAU, V2, V3 } from './props-street';
import { napis, nos } from './dominanty';

// ═════════════ rozdělaná stavba ═════════════
/** Kam se kreslí. */ let g: GB;
/** Náhoda domu. */ let r: Rng;
/** Který bok drobností vidí kamera: 1 pravý, −1 levý. */ let vs = 1;
/** Rampouchy, převisy sněhu, závěje. */ let zima = false;
/** Zkáza domu 0…1, pro střechy, kopule a věže. */ let zkaza = 0;
/** Jak moc šetřit: 1 = malý dům se vším, 0 = devět pater se čtyřmi vchody. */ let jemne = 1;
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
const kruh = (x: number, y: number, R: number, z: number, c: Cl, n0 = 10, ry = R, mid: Cl = c, e = 0) => {
  // drobné kotouče na šambránách nejsou z dálky kulatější než šestiúhelník
  const n = R < 0.17 ? Math.min(n0, 6) : R < 0.3 ? Math.min(n0, 8) : n0;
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
      m = ya + H / 2;
    let a = x0;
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
  if (mat === 'srub') {
    rady(x0, x1, y0, y1, 0.28 * m, otv, (a, b, ya, yb) => {
      const t = mx(dk(c, r.f(0.78, 1.18)), '#6f6a60', r.f(0, 0.22)),
        ym = lp(ya, yb, 0.46),
        z = 0.085 * m;
      q4(g, [a, ya, 0], [b, ya, 0], [b, ym, z], [a, ym, z], dk(t, 0.3), dk(t, 0.3), t, t, 0, 0.03);
      q4(g, [a, ym, z], [b, ym, z], [b, yb, 0], [a, yb, 0], dk(t, 1.12), dk(t, 1.12), dk(t, 0.72), dk(t, 0.72), 0, 0.03);
    });
    return;
  }
  if (mat === 'prkna') {
    rady(x0, x1, y0, y1, 0.23 * m, otv, (a, b, ya, yb) => {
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
      h = (hr ? 0.36 : 0.44) * m;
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
  if (mat === 'cihla') rady(x0, x1, y0, y1, 0.31 * m, otv, (a, b, ya) => pl(a, ya - 0.012, b, ya + 0.03 * m, 0.006, c, 0.72));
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
    q4(g, [x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], '#1e1d1a');
  } else q4(g, [x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], dk(os, 0.6), os, os, dk(os, 0.5));
  if (o.par !== null) kb(x0 - 0.07, y0 - 0.07, x1 + 0.07, y0, -d, 0.11, o.par ?? '#8b8d8c', { k: 0.8 });
  else q4(g, [x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d], os);
  if (st === 'boards') return zabedneno(x0, y0, x1, y1, d);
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
  const z = -d + 0.026;
  if (st === 'curtain') {
    const c = od(r.pick(['#8c8268', '#8a4f3c', '#5d6f52', '#a08a58', '#5a6c7c', '#a39c88']), 0.1),
      k = r.f(0.22, 0.46);
    pl(x0 + f, y0 + f, x0 + w * k, y1 - f, z, c, 0.6, 0.95);
    if (r.ch(0.7)) pl(x1 - w * r.f(0.18, 0.4), y0 + f, x1 - f, y1 - f, z, c, 0.6, 0.95);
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
      const n = bohate ? 5 : 3,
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
        // tři půlkulaté lístky, spodek je za římsou
        for (const [u, h] of [
          [-0.66, 0.22],
          [0, 0.34],
          [0.66, 0.22]
        ]) {
          const pul = (R: number, H: number, n: number): V2[] =>
            Array.from({ length: n + 1 }, (_, i) => [m + u * W + Math.cos((i / n) * PI) * R, y + 0.12 + Math.sin((i / n) * PI) * H]);
          mn(pul(W * 0.34, h, 6), z, c);
          mn(pul(W * 0.19, h * 0.62, 4), z + 0.012, c2);
        }
      }
      // krajka pod parapetem
      const n = Math.max(3, Math.round((W * 2) / 0.24)),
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
      const n = Math.max(3, Math.round((y1 - y0) / 0.3)),
        h = (y1 - y0) / n,
        m = Math.max(3, Math.round((x1 - x0 + 2 * w) / 0.3)),
        b = (x1 - x0 + 2 * w) / m;
      for (let k = 0; k < n; k++)
        for (const x of [x0 - w, x1]) pl(x, y0 + k * h, x + w, y0 + (k + 1) * h - 0.015, 0.03, k % 2 ? c : c2, 0.95, 1.03, 0.1);
      for (let i = 0; i < m; i++) pl(x0 - w + i * b, y1, x0 - w + (i + 1) * b - 0.015, y1 + w, 0.03, i % 2 ? c2 : c, 1, 1, 0.1);
    },
  /** Kamenné kvádry kolem okna. */
  kamen:
    (c: Cl): Samb =>
    (x0, y0, x1, y1) => {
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
    kb(-s / 2, -h, s / 2, h, -0.03, 0.02, C2, { k: 0.88 });
    for (const [u, v] of [
      [-h + 0.08, -0.06],
      [0.06, h - 0.08]
    ]) {
      pl(-s / 2 + 0.07, u, s / 2 - 0.07, v, 0.026, c2, 0.8, 0.95);
      for (let y = u + 0.08; y < v - 0.03; y += lp(0.26, 0.13, jemne)) pl(-s / 2 + 0.07, y, s / 2 - 0.07, y + 0.035, 0.032, C2, 0.62);
    }
    g.pop();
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
    const n = Math.max(1, Math.round((x1 - x0) / (o.krok ?? 0.5))),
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
  const n = Math.max(1, Math.round((x1 - x0) / krok)),
    q = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * q;
    h < 0
      ? t3(g, [a, y, z], [a + q / 2, y + h * (i % 2 ? 0.75 : 1), z], [a + q, y, z], c)
      : t3(g, [a, y, z], [a + q, y, z], [a + q / 2, y + h * (i % 2 ? 0.75 : 1), z], c);
  }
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

// ═════════════ balkony, prádlo, led ═════════════
/** Svislá plocha napříč stěnou, obrácená k viditelnému boku. */
const bok = (x: number, y0: number, y1: number, z0: number, z1: number, c: Cl, k0 = 0.68, k1 = 0.84, e = 0) => {
  const a = dk(c, k0),
    b = dk(c, k1);
  vs > 0
    ? q4(g, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], a, a, b, b, e)
    : q4(g, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], a, a, b, b, e);
};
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
/** Zábradlí z tyček. */
function tycky(x0: number, x1: number, y0: number, y1: number, d: number, c: Cl, krok = 0.24, w = 0.05) {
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
    // vnitřní ostění
    bok(vs > 0 ? cx - 1.25 : cx + 1.25, 0, P[0][1], 0, 0.3, o.c, 0.55, 0.65);
  }
};
/** Kovaná lucerna na rameni; svítí až s domem, proto jen sklo. */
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
  g.cyl(0.17, 0.11, 0.34, '#b89a5a', { seg: 6, open: true, e: 0.1, ao: 0.3 });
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
    m = o.m ?? 1,
    der = o.der ?? 0,
    f = r.f(0, 90),
    dira = (x: number, y: number) => der > 0 && nz2(x * 0.42 + f, y * 0.5 + f) > 1.02 - der * 0.62;
  if (der > 0)
    bezSnehu(() => {
      // pod krytinou tma, latě a krokve; sníh na nich neleží, díra musí být černá i v zimě
      q4(g, P(0, 0, -0.16), P(L, 0, -0.16), P(sc, H, -0.16), P(sd, H, -0.16), '#0d0b0a', undefined, undefined, undefined, 0, 0);
      for (let x = 0.5; x < L; x += 1.05 * m) {
        const t = yt(x);
        if (t > 0.4) q4(g, P(x - 0.06, 0, -0.1), P(x + 0.06, 0, -0.1), P(x + 0.06, t, -0.1), P(x - 0.06, t, -0.1), '#4a3826');
      }
      for (let y = 0.3; y < H; y += 0.62 * m)
        q4(g, P(xl(y), y, -0.07), P(xr(y), y, -0.07), P(xr(y), y + 0.07, -0.07), P(xl(y), y + 0.07, -0.07), '#5d4830');
    });
  if (o.typ === 'plech' || o.typ === 'prkna') {
    const pr = o.typ === 'prkna',
      k = Math.max(2, Math.round(L / ((pr ? 0.34 : 0.72) * m))),
      W = L / k;
    for (let i = 0; i < k; i++) {
      const x0 = i * W,
        x1 = x0 + W,
        t0 = yt(x0 + 0.001),
        t1 = yt(x1 - 0.001),
        xm = (x0 + x1) / 2,
        cc = od(o.c, pr ? 0.18 : 0.07),
        h = pr && i % 2 ? 0.045 : 0;
      // pás pod špičkou: roh střechy leží uprostřed plechu
      if ((sd > x0 && sd < x1) || (sc > x0 && sc < x1))
        q4(
          g,
          P(x0, t0, h),
          P(x1, t1, h),
          P(Math.max(x0, Math.min(x1, sc)), H, h),
          P(Math.max(x0, Math.min(x1, sd)), H, h),
          cc,
          cc,
          dk(cc, 1.06),
          dk(cc, 1.06),
          pr ? 0 : -0.15
        );
      let y = 0;
      const T = Math.max(t0, t1);
      while (y < T - 0.05) {
        const y1 = der > 0 ? Math.min(T, y + 1.1 * m) : T;
        if (!dira(xm, (y + y1) / 2)) {
          const rez = pr ? cc : mx(cc, '#6b3a20', r.ch(0.3) ? r.f(0.2, 0.6) : 0.06),
            u = (q: number, t: number) => Math.min(q, t);
          q4(
            g,
            P(x0, u(y, t0), h),
            P(x1, u(y, t1), h),
            P(x1, u(y1, t1), h),
            P(x0, u(y1, t0), h),
            dk(rez, 0.94),
            dk(rez, 0.94),
            dk(cc, 1.06),
            dk(cc, 1.06),
            pr ? 0 : -0.15
          );
          if (!pr) {
            const s = 0.05 * Math.sqrt(m);
            if (t1 > y + 0.1) {
              q4(g, P(x1 - 2 * s, y, 0.012), P(x1, y, 0.09), P(x1, Math.min(y1, t1), 0.09), P(x1 - 2 * s, Math.min(y1, t1), 0.012), dk(cc, 0.62));
              if (x1 < L - 0.1)
                q4(
                  g,
                  P(x1, y, 0.09),
                  P(x1 + 1.6 * s, y, 0.012),
                  P(x1 + 1.6 * s, Math.min(y1, t1), 0.012),
                  P(x1, Math.min(y1, t1), 0.09),
                  dk(cc, 1.35)
                );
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
      for (let x = 0.4; x < L; x += 0.8 * m) {
        const t = yt(x);
        if (t > 0.5)
          q4(
            g,
            P(x - 0.045, 0.02, 0.068),
            P(x + 0.045, 0.02, 0.068),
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
  // opadané kachle: holá hlína na straně ke kameře, při velké zkáze i díra
  for (let k = 0; k < Math.round((zkaza - 0.25) * 9); k++) {
    const i = Math.round((((vs > 0 ? -1 : -3) / 8 + r.f(-0.2, 0.2) + 1) % 1) * n),
      j = r.int(0, m - 2),
      dira = zkaza > 0.7 && k < 2,
      B = (i: number, j: number): V3 => {
        const [R0, H] = PR(j / m),
          a = -(i / n) * TAU,
          w = (((i % n) + n) % n) % 2 ? 1 + zeb : 1;
        return [x + Math.cos(a) * R0 * w * 1.012, y + H + 0.01, z + Math.sin(a) * R0 * w * 1.012];
      },
      f = () =>
        q4(
          g,
          B(i, j),
          B(i + 1, j),
          B(i + 1, j + 1),
          B(i, j + 1),
          dira ? '#0d0b0a' : od('#9a8260', 0.16),
          undefined,
          undefined,
          undefined,
          0,
          dira ? 0 : 0.1
        );
    dira ? bezSnehu(f) : f();
  }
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
        -0.4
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

// ═════════════ kostra domu ═════════════
interface Dum {
  b: Bld;
  wins: Win[];
  doors: { sec: number; u: number }[];
  /** kolik pater zbylo v sekci */ top: number[];
  /** začátek a šířka sekce */ U: number[];
  W: number[];
  /** varianta 0..2 */ v: number;
}
function zacni(b: Bld, cold: boolean): Dum {
  g = new GB(b.seed);
  r = rng(b.seed ^ 0x51a7);
  vs = b.dir ? -1 : 1;
  zima = cold;
  zkaza = b.ruin;
  const W = b.tpl.map(t => t.rows[0].length),
    U = W.map((_, i) => W.slice(0, i).reduce((a, q) => a + q, 0));
  jemne = Math.max(0, Math.min(1, 1.35 - (b.L * b.floors) / 170));
  g.t(0, b.y0 ?? 0, 0);
  return { b, wins: [], doors: [], top: b.top ?? b.tpl.map(() => b.floors), U, W, v: (b.seed >>> 3) % 3 };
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
const stavOkna = (ruin: number) => {
  const k = r();
  return k < ruin * 0.35 ? 'broken' : k < ruin * 0.5 ? 'boards' : k < ruin * 0.62 ? 'burnt' : k < ruin * 0.62 + 0.2 ? 'curtain' : 'dark';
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
/** Vodorovná plocha, na kterou nemá napadat sníh (voda, díra): normála se nakloní ke kameře. */
function bezSnehu(f: () => void) {
  const od0 = g.nor.length;
  f();
  for (let i = od0; i < g.nor.length; i += 3) ((g.nor[i] = 0.64), (g.nor[i + 1] = 0.42), (g.nor[i + 2] = 0.64));
}
/** Kůly, trámy, tma pod domem a potrubí v zateplení. */
function kuly(d: Dum, c: Cl = '#6d6a60') {
  const { b } = d,
    y = b.y0 ?? 0;
  if (!y) return;
  bezSnehu(() =>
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
    )
  );
  q4(g, [0, 0, 0], [b.L, 0, 0], [b.L, 0, b.D], [0, 0, b.D], '#1a1a1a');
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
/** Oprýskaná omítka až na cihlu. */
function oprys(x: number, y: number, w: number, h: number, c: Cl = '#7c4a38', z = 0.014) {
  const n = 7,
    P: V2[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU,
        k = r.f(0.65, 1.05);
      return [x + (Math.cos(a) * w * k) / 2, y + (Math.sin(a) * h * k) / 2];
    });
  mn(
    P.map(([a, b]): V2 => [x + (a - x) * 1.14, y + (b - y) * 1.14]),
    z,
    dk(c, 0.55)
  );
  mn(P, z + 0.004, c, 0.08);
  for (let k = -0.3; k < 0.35; k += 0.3) pl(x - w * 0.3, y + k * h, x + w * 0.3, y + k * h + 0.035, z + 0.007, dk(c, 0.62));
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
// ═════════════ velké kusy ═════════════
/** Štít do ulice: krátká sedlová střecha s hřebenem kolmo na průčelí, zajetá do hlavní střechy se sklonem T. */
function pricny(
  x: number,
  y: number,
  zf: number,
  w: number,
  h: number,
  T: number,
  k: KR,
  pk: Cl,
  kraj: Cl | undefined,
  f: () => void,
  ps = 0.4,
  pred = 0
) {
  const o = 0.35,
    t = h / w,
    ey = y - o * t,
    zH = zf - pred - h / T,
    zE = (yy: number) => zf - pred - Math.max(0, yy - y) / T;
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
/** Lyrový ornament: dvě zavinuté větve na stonku. */
function lyra(x: number, y: number, s: number, z: number, c: Cl) {
  const P: V2[] = [
    [0.06, -0.42],
    [0.16, -0.05],
    [0.42, 0.16],
    [0.44, 0.4],
    [0.24, 0.44],
    [0.2, 0.28]
  ];
  for (const k of [-1, 1])
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = k > 0 ? [P[i], P[i + 1]] : [P[i + 1], P[i]];
      cara(x + k * a[0] * s, y + a[1] * s, x + k * b[0] * s, y + b[1] * s, 0.15 * s, z, c);
    }
  kos(x, y + 0.3 * s, 0.18 * s, 0.34 * s, z + 0.003, c);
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
/** Střecha za štítem do ulice, zajetá do hlavní střechy. */
function pricna(x: number, y: number, zf: number, w: number, h: number, T: number, k: KR, celo: boolean, pred = 0) {
  const zH = zf - pred - h / T,
    ps = celo ? 0.35 : 0,
    A: V3 = [x - w, y, zf + ps],
    B: V3 = [x + w, y, zf + ps],
    V1: V3 = [x, y + h, zf + ps],
    V2_: V3 = [x, y + h, zH],
    a: V3 = [x - w, y, zf - pred],
    b: V3 = [x + w, y, zf - pred];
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
    q4(g, P(0.32, 0.25, 1.015), P(0.68, 0.25, 1.015), P(0.68, 0.85, 1.015), P(0.32, 0.85, 1.015), i % 2 ? '#14181a' : bi);
    t3(g, P(0.32, 0.85, 1.015), P(0.68, 0.85, 1.015), P(0.5, 1.15, 1.015), i % 2 ? '#14181a' : bi);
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
/** Příhradový stožár; sv = červená světla, kot = kam smějí kotevní lana: od x, do x, výška, o kolik dopředu. */
function prihrada(
  x: number,
  z: number,
  y: number,
  h: number,
  w: number,
  c: Cl,
  c2: Cl,
  sv = true,
  kot: [number, number, number?, number?] = [x - 4, x + 4]
) {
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
  for (const q of [Math.max(kot[0], x - 5.4), Math.min(kot[1], x + 5.4)])
    trub(
      [
        [x, y + h * 0.8, z],
        [q, kot[2] ?? y, z + (kot[3] ?? 1.2)]
      ],
      0.022,
      '#22252a',
      3
    );
}

// ═════════════ kraje ═════════════
/** Čím se liší kraj od kraje. Tvar budovy dává až její účel. */
interface Sloh {
  id: string;
  /** varianta 0..2 a další náhoda ze semínka */ v: number;
  p: number;
  /** stěna */ c: Cl;
  /** druhá barva: rizality, věže, pole mezi okny */ c2: Cl;
  /** lemy, sloupy, římsy */ li: Cl;
  /** hlavní ozdoba */ oz: Cl;
  /** druhá ozdoba */ oz2: Cl;
  /** ocel, trámy */ tm: Cl;
  sokl: Cl;
  mat: Mat;
  matS: Mat;
  /** měřítko řad zdiva */ m: number;
  ram: Cl;
  tab: string;
  par: Cl;
  samb: Samb;
  /** tvar nadpraží: 0 půlkruh, >0 lomené, <0 stlačený oblouk */ obl?: number;
  okn?: [Cl, Cl];
  okno: [number, number];
  vchod: string;
  vo: { c: Cl; c2: Cl; dv: Cl };
  /** šikmá krytina */ kr: KR;
  /** čím se zakryje obyčejný kvádr */ nad: 'sedlo' | 'valba' | 'plocha';
  /** výška šikmé střechy na metr půlky hloubky */ sk: number;
  prk: Cl;
  kraj?: Cl;
  plo: PLO;
  komin: Cl;
  sl: 'antika' | 'drevo' | 'ocel' | 'beton' | 'pilir';
  /** oblouky mezi sloupy */ ob?: number;
  /** kopule a věžní střechy */ kop: Cl;
  kop2: Cl;
  spic: 'hvezda' | 'kohout' | 'koule' | 'lod';
  kov: Cl;
  /** zdobný pás na stěně */ pas: (x0: number, x1: number, y: number, h: number) => void;
  /** znamení kraje do štítu */ znak: (x: number, y: number, R: number, z: number) => void;
}
const ZLATO = '#c9a03a',
  VYS: Record<string, Cl> = { r: '#a8262a', k: '#201c1c' };
/** n opakování po délce. */
const krat = (x0: number, x1: number, krok: number, f: (x: number, i: number, w: number, n: number) => void) => {
  const n = Math.max(1, Math.round((x1 - x0) / krok)),
    w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) f(x0 + (i + 0.5) * w, i, w, n);
};
/** Cípatá hvězda: n cípů, poměr vnitřního poloměru q. */
const cipata = (x: number, y: number, R: number, z: number, c: Cl, n = 5, q = 0.42, hl = 0.06, e = 0, c2: Cl = dk(c, 0.72)) => {
  const P = (i: number): V3 => {
    const a = PI / 2 + (i * PI) / n,
      R1 = i % 2 ? R * q : R;
    return [x + Math.cos(a) * R1, y + Math.sin(a) * R1, z];
  };
  for (let i = 0; i < 2 * n; i++) t3(g, [x, y, z + hl], P(i), P(i + 1), c, i % 2 ? c2 : c, i % 2 ? c2 : c, e, 0.02);
};
/** Prstenec v rovině stěny. */
const prsten = (x: number, y: number, R0: number, R1: number, z: number, c: Cl, n = 14, c2: Cl = c, e = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      P = (t: number, R: number): V3 => [x + Math.cos(t) * R, y + Math.sin(t) * R, z];
    q4(g, P(a, R0), P(a, R1), P(b, R1), P(b, R0), i % 2 ? c2 : c, undefined, undefined, undefined, e, 0.04);
  }
};
const SLOHY: Record<string, (v: number, p: number, b: Bld) => Partial<Sloh>> = {
  sever: (v, p) => {
    const L = [
        ['#b9813a', '#a2492f', '#2f8285', '#c99b35'],
        ['#2d7f86', '#c79a38', '#a54c33', '#3b6d8c'],
        ['#c4923a', '#2f7c78', '#b1583a', '#b9813a']
      ][v],
      c = L[p & 3],
      bi = '#c9cdca',
      ty = (p & 3) === (v === 1 ? 0 : v === 2 ? 1 : 2) ? '#a2492f' : '#2f7f80';
    return {
      c,
      c2: L[(p + 1) & 3],
      li: bi,
      oz: ty,
      oz2: '#c99b35',
      tm: '#4f4a44',
      sokl: '#6d6a62',
      ram: '#d4d8d6',
      tab: 'dvoj',
      par: '#9a9d9a',
      samb: SAMB.pruh(bi, 0.12),
      vchod: 'tambur',
      vo: { c: ['#7a5a3a', '#5d6f72', '#8a4a32'][v], c2: '#c3b48e', dv: '#4a2c22' },
      kr: { typ: 'plech', c: '#44707a' },
      plo: { c: bi, h: 0.8, t: '#dfe2e0', deck: '#4f4d48' },
      komin: '#7a4636',
      sl: 'beton',
      kop: '#2f6f92',
      kop2: '#c9cdca',
      spic: 'hvezda',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h, 0.03, bi);
        krat(x0, x1, h * 1.05, (x, i, w) => kos(x, y + h / 2, w * 0.86, h * 0.78, 0.045, [ty, '#a2492f', '#c99b35'][i % 3]));
      },
      znak: (x, y, R, z) => (
        kruh(x, y, R, z, dk(ty, 0.7), 14),
        cipata(x, y, R * 0.96, z + 0.015, bi, 8, 0.36),
        kruh(x, y, R * 0.2, z + 0.09, '#d3a640', 8)
      )
    };
  },
  stred: (v, p) => {
    const li = v === 2 ? '#a5a196' : '#dad4c2',
      c = ['#cdbd98', '#c9a25a', '#98948a'][v],
      cv = '#8a3f2e';
    return {
      c,
      c2: ['#c9a25a', '#cdbd98', '#7d4a3c'][v],
      li,
      oz: v === 2 ? cv : '#5d7a66',
      oz2: '#b89a4a',
      tm: '#3a3a38',
      sokl: v === 2 ? '#57544e' : '#8a8070',
      matS: v === 2 ? 'hladka' : 'kvadry',
      m: 1.5,
      ram: v === 2 ? '#3a3a38' : '#d8d2c2',
      tab: v === 2 ? 'devet' : 'stal',
      par: li,
      samb: v === 2 ? SAMB.nic() : SAMB.stuk(li, 'klenak'),
      vchod: v === 2 ? 'markyza' : 'portal',
      vo: { c: li, c2: v === 2 ? cv : c, dv: v === 2 ? '#2f3a40' : '#5a3622' },
      kr: { typ: 'plech', c: ['#5d7a66', '#7a4434', '#5f6a70'][p % 3] },
      nad: v === 2 ? 'plocha' : 'valba',
      sk: 0.5,
      prk: li,
      plo: { c: li, h: 0.9, t: '#b9b4a6', deck: '#4b4843' },
      komin: '#8a5a48',
      sl: v === 2 ? 'pilir' : 'antika',
      kop: '#5d7a66',
      kop2: '#d8d2c0',
      spic: 'hvezda',
      pas: (x0, x1, y, h) => {
        if (v === 2) {
          pl(x0, y, x1, y + h * 0.62, 0.02, cv);
          pl(x0, y + h * 0.74, x1, y + h, 0.02, li);
          return;
        }
        kb(x0, y + h * 0.84, x1, y + h, 0, 0.12, li);
        kb(x0, y, x1, y + h * 0.12, 0, 0.08, li);
        krat(x0, x1, 1.5, (x, i) => {
          if (i % 2) for (const q of [-0.16, 0, 0.16]) pl(x + q - 0.05, y + h * 0.2, x + q + 0.05, y + h * 0.78, 0.05, li, 0.9);
          else (prsten(x, y + h * 0.49, h * 0.16, h * 0.32, 0.04, li, 8), kruh(x, y + h * 0.49, h * 0.12, 0.05, '#b89a4a', 6));
        });
      },
      znak: (x, y, R, z) => {
        kruh(x, y, R, z, v === 2 ? cv : dk(c, 0.72), 18);
        prsten(x, y, R * 0.8, R, z + 0.03, li, 18, dk(li, 0.86));
        for (const s of [-1, 1])
          for (let i = 0; i < 6; i++) {
            const a = -PI / 2 + s * (0.4 + i * 0.36);
            kos(x + Math.cos(a) * R * 0.68, y + Math.sin(a) * R * 0.68, R * 0.17, R * 0.28, z + 0.04, '#b89a4a');
          }
        cipata(x, y, R * 0.5, z + 0.04, '#b0392c');
      }
    };
  },
  povolzi: (v, p) => {
    const bi = '#cfc7b6',
      ci = '#9a4430',
      c = v === 1 ? bi : ci,
      li = v === 1 ? ci : bi;
    return {
      c,
      c2: li,
      li,
      oz: v === 1 ? '#7f3a2a' : '#d8d0c0',
      oz2: '#3f7a5a',
      tm: '#4a3a30',
      sokl: '#8f8a7c',
      matS: 'kvadry',
      mat: 'cihla',
      m: 1.1,
      ram: '#dad4c4',
      tab: 'kriz',
      par: li,
      samb: SAMB.cihla(li, v === 1 ? '#b0604a' : '#b8ae9a'),
      vchod: 'kokosnik',
      vo: { c: li, c2: c, dv: '#3f5a4a' },
      kr: { typ: 'plech', c: ['#4c7060', '#7c3f30', '#5c7284'][p % 3] },
      nad: 'sedlo',
      sk: 0.66,
      prk: bi,
      kraj: v === 2 ? '#d8d0c0' : undefined,
      plo: { c, h: 0.9, t: li, deck: '#4a4640', tvar: 'zuby' },
      komin: '#8f4632',
      sl: 'pilir',
      ob: 0,
      kop: '#3f7a5a',
      kop2: '#c9a03a',
      spic: 'kohout',
      pas: (x0, x1, y, h) => {
        const n = 5;
        vzor(
          x0,
          y,
          x1 - x0,
          h,
          h / n,
          0.025,
          (i, j) => ((((i % 6) - 3) ** 2) ** 0.5 + Math.abs(j - 2) === 2 ? li : j === 0 || j === n - 1 ? li : i % 6 === 3 && j === 2 ? li : null),
          0.06
        );
      },
      znak: (x, y, R, z) => {
        kruh(x, y, R, z, li, 12);
        kruh(x, y, R * 0.8, z + 0.02, c, 12);
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          kos(x + Math.cos(a) * R * 0.48, y + Math.sin(a) * R * 0.48, R * 0.3, R * 0.3, z + 0.04, i % 2 ? '#3f7a5a' : li);
        }
        kruh(x, y, R * 0.2, z + 0.05, '#c9a03a', 8);
      }
    };
  },
  ural: (v, p) => {
    const c = ['#74463a', '#64443c', '#7e503c'][v],
      be = '#8a867c',
      tm = '#5a4338',
      rz = '#9a5a30';
    return {
      c,
      c2: be,
      li: be,
      oz: rz,
      oz2: '#b0883a',
      tm,
      sokl: '#6a675f',
      mat: 'cihla',
      m: 1.25,
      ram: '#9a9384',
      tab: 'devet',
      par: '#7d786c',
      samb: SAMB.ocel(tm, c),
      vchod: 'ocel',
      vo: { c: tm, c2: rz, dv: '#4a5450' },
      kr: { typ: v === 1 ? 'eternit' : 'plech', c: v === 1 ? '#6d6760' : '#6a4a3a' },
      nad: v === 1 ? 'sedlo' : 'plocha',
      sk: 0.5,
      prk: tm,
      plo: { c: be, h: 0.75, t: '#6a4a38', deck: '#46433e' },
      komin: '#6a3a2e',
      sl: 'ocel',
      kop: '#4f7a68',
      kop2: '#7a4a30',
      spic: 'hvezda',
      pas: (x0, x1, y, h) => {
        kb(x0, y, x1, y + h * 0.24, 0, 0.14, tm);
        pl(x0, y + h * 0.24, x1, y + h * 0.8, 0.03, rz, 0.8, 1, 0.1);
        kb(x0, y + h * 0.8, x1, y + h, 0, 0.14, tm);
        krat(x0, x1, 0.9, (x, i) =>
          i % 2 ? kos(x, y + h * 0.52, 0.16, 0.16, 0.04, dk(tm, 0.8)) : pl(x - 0.06, y + h * 0.2, x + 0.06, y + h * 0.84, 0.06, tm)
        );
        stekance(x0, x1, y, Math.round((x1 - x0) / 3), '#3f2a20', 1.2);
      },
      znak: (x, y, R, z) => {
        // ozubené kolo
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          g.push().t(x, y, z).rz(a);
          pl(-R * 0.11, R * 0.7, R * 0.11, R, 0, tm, 1, 1.2);
          g.pop();
        }
        prsten(x, y, R * 0.52, R * 0.8, z + 0.01, tm, 16, dk(tm, 1.15));
        kruh(x, y, R * 0.52, z, '#2a211c', 12);
        for (let i = 0; i < 3; i++)
          cara(
            x + Math.cos((i * PI) / 3) * R * 0.5,
            y + Math.sin((i * PI) / 3) * R * 0.5,
            x - Math.cos((i * PI) / 3) * R * 0.5,
            y - Math.sin((i * PI) / 3) * R * 0.5,
            R * 0.13,
            z + 0.02,
            tm
          );
        kruh(x, y, R * 0.2, z + 0.03, rz, 8);
      }
    };
  },
  zsibir: (v, p) => {
    const mo = '#2d6496',
      or = '#c96a28',
      li = '#d6d8d2';
    return {
      c: ['#b9b8ad', '#beb5a5', '#aeb2b0'][v],
      c2: v === 1 ? '#7f98a8' : mo,
      li,
      oz: mo,
      oz2: or,
      tm: '#4a5054',
      sokl: '#6d7073',
      ram: li,
      tab: 'troj',
      par: '#c9cbc5',
      samb: SAMB.nic(),
      vchod: 'markyza',
      vo: { c: '#a9aaa2', c2: v ? or : mo, dv: '#3d4a52' },
      kr: { typ: 'plech', c: '#3f6484' },
      plo: { c: li, h: 0.85, t: '#e0e2dc', deck: '#53565a' },
      komin: '#a3a49c',
      sl: 'beton',
      kop: mo,
      kop2: or,
      spic: 'koule',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h * 0.46, 0.02, mo);
        pl(x0, y + h * 0.46, x1, y + h * 0.58, 0.02, li);
        pl(x0, y + h * 0.58, x1, y + h * 0.86, 0.02, or);
      },
      znak: (x, y, R, z) => {
        // slunce nad vrstvami
        kruh(x, y, R, z, li, 16);
        for (const [q, c] of [
          [0.9, mo],
          [0.66, li],
          [0.52, or]
        ] as const)
          kruh(x, y, R * q, z + 0.02 + (0.9 - q) * 0.03, c, 16);
        for (let i = 0; i < 3; i++)
          pl(
            x - R * 0.88 * Math.cos(0.3 + i * 0.36),
            y - R * (0.36 + i * 0.22),
            x + R * 0.88 * Math.cos(0.3 + i * 0.36),
            y - R * (0.26 + i * 0.22),
            z + 0.045,
            i % 2 ? or : li
          );
      }
    };
  },
  vsibir: (v, p) => {
    const c = ['#a47f5a', '#988462', '#ae8862'][v],
      li = '#cfc6ae',
      ac = ['#4b8cc4', '#4f9a6c', '#3f9aa2'][v];
    return {
      c,
      c2: ['#7d5f42', '#7a6648', '#8a6848'][v],
      li,
      oz: ac,
      oz2: '#b5522e',
      tm: '#5a4632',
      sokl: '#7d776a',
      mat: 'srub',
      matS: 'kamen',
      ram: li,
      tab: 'kriz',
      par: li,
      samb: SAMB.vyrez(li, ac, p % 3),
      okn: [ac, dk(ac, 0.7)],
      vchod: 'krylecko',
      vo: { c: '#7a5c3e', c2: ac, dv: '#4a3626' },
      kr: { typ: p % 2 ? 'prkna' : 'sindel', c: ['#5a4a3a', '#4f463c', '#5d5344'][v] },
      nad: 'sedlo',
      sk: 0.95,
      prk: '#8a6a48',
      kraj: li,
      plo: { c: '#7a6448', h: 0.6, t: '#8a6a48', deck: '#4a4038' },
      komin: '#8a5240',
      sl: 'drevo',
      kop: '#5f6f5c',
      kop2: '#8a6a48',
      spic: 'kohout',
      pas: (x0, x1, y, h) => {
        kb(x0, y + h * 0.3, x1, y + h * 0.78, 0, 0.12, li);
        krajka(x0, x1, y + h * 0.31, -h * 0.34, 0.34, 0.12, li);
        krat(x0, x1, 0.8, (x, i) => kos(x, y + h * 0.54, 0.34, h * 0.32, 0.13, i % 2 ? ac : c));
        kb(x0, y + h * 0.78, x1, y + h, 0, 0.2, ac);
      },
      znak: (x, y, R, z) => {
        // vyřezávané slunce
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          cara(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3, x + Math.cos(a) * R, y + Math.sin(a) * R, R * 0.15, z, i % 2 ? ac : li);
        }
        kruh(x, y, R * 0.42, z + 0.015, li, 12);
        kruh(x, y, R * 0.26, z + 0.03, ac, 10);
      }
    };
  },
  jakut: (v, p) => {
    const li = '#dcdcd2',
      hn = '#7a4a34',
      c = ['#cf8c90', '#d6b45e', '#7aa8c2'][v];
    return {
      c,
      c2: ['#d6b45e', '#7aa8c2', '#cf8c90'][v],
      li,
      oz: hn,
      oz2: '#2f6f9a',
      tm: '#5a4030',
      sokl: '#a59f92',
      ram: '#e0e0d6',
      tab: 'tri',
      par: li,
      samb: SAMB.pruh(li, 0.18),
      vchod: 'tambur',
      vo: { c: '#7d5f40', c2: li, dv: '#5a3324' },
      kr: { typ: 'plech', c: '#7a5444' },
      plo: { c: li, h: 0.75, t: hn, deck: '#4f4c48' },
      komin: '#8a5a48',
      sl: 'drevo',
      kop: '#c08a3a',
      kop2: hn,
      spic: 'koule',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h, 0.02, hn);
        pl(x0, y + h * 0.9, x1, y + h, 0.03, li);
        pl(x0, y, x1, y + h * 0.1, 0.03, li);
        krat(x0, x1, h * 1.35, x => lyra(x, y + h * 0.48, h * 0.86, 0.035, li));
      },
      znak: (x, y, R, z) => {
        // sluneční kotouč s lyrami do čtyř stran
        kruh(x, y, R, z, hn, 16);
        prsten(x, y, R * 0.86, R * 0.96, z + 0.01, li, 16);
        for (let i = 0; i < 4; i++) {
          g.push()
            .t(x, y, 0)
            .rz((i * PI) / 2);
          lyra(0, R * 0.46, R * 0.7, z + 0.02, li);
          g.pop();
        }
        kruh(x, y, R * 0.18, z + 0.03, ZLATO, 8);
      }
    };
  },
  dalny: (v, p) => {
    const mo = '#1f5f8c',
      sm = '#4f8fae',
      li = '#d8dcd8';
    return {
      c: ['#cbcec8', '#c3cbcc', '#ced0c6'][v],
      c2: v === 1 ? mo : sm,
      li,
      oz: mo,
      oz2: '#c8582e',
      tm: '#3f4a50',
      sokl: '#2a4c62',
      matS: 'kvadry',
      m: 1.5,
      ram: '#e0e4e0',
      tab: 'dvoj',
      par: li,
      samb: v === 2 ? SAMB.pruh(mo, 0.12) : SAMB.kachle(mo, sm),
      vchod: 'vlna',
      vo: { c: '#b9c0be', c2: mo, dv: '#2f5a70' },
      kr: { typ: 'plech', c: '#2f6f96' },
      plo: { c: v === 1 ? mo : sm, h: 0.95, t: '#d4d8d2', tvar: 'vlna', deck: '#5a6466' },
      komin: '#c9ccc6',
      sl: 'beton',
      kop: mo,
      kop2: li,
      spic: 'lod',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h, 0.012, li);
        vlnovka(x0, x1, y + h * 0.66, h * 0.13, 1.9, h * 0.3, 0.022, sm, 0, 7);
        vlnovka(x0, x1, y + h * 0.3, h * 0.13, 1.9, h * 0.34, 0.026, mo, 0.9, 7);
      },
      znak: (x, y, R, z) => {
        // větrná růžice
        kruh(x, y, R, z, mo, 16);
        prsten(x, y, R * 0.8, R * 0.9, z + 0.01, li, 16);
        cipata(x, y, R * 0.56, z + 0.02, sm, 4, 0.36);
        cipata(x, y, R * 0.8, z + 0.05, li, 4, 0.2, 0.06, 0, '#a9b6bc');
        g.push()
          .t(x, y, z + 0.05)
          .rz(PI / 4);
        cipata(0, 0, R * 0.52, 0, li, 4, 0.2, 0.05, 0, '#a9b6bc');
        g.pop();
        kruh(x, y, R * 0.12, z + 0.13, '#c8582e', 8);
      }
    };
  },
  jih: (v, p) => {
    const c = ['#cf9080', '#d9bd86', '#cfc8b8'][v],
      li = v === 2 ? '#c9a27a' : '#e0d8c8',
      ok = ['#4c7a68', '#3f6f8a', '#4a7a52'][p % 3];
    return {
      c,
      c2: ['#d9bd86', '#cf9080', '#d3a07c'][v],
      li,
      oz: ok,
      oz2: '#c9a03a',
      tm: '#6d5a44',
      sokl: dk(mx(c, '#8a6f58', 0.45), 0.95),
      ram: '#e4dece',
      tab: 'kriz',
      par: li,
      samb: SAMB.pruh(li, 0.13),
      okn: [ok, dk(ok, 0.72)],
      obl: v === 1 ? 0 : undefined,
      vchod: 'loubi',
      vo: { c: li, c2: c, dv: ok },
      kr: { typ: 'taska', c: ['#b05a36', '#a04e30', '#b96a40'][(p >> 2) % 3] },
      nad: 'valba',
      sk: 0.44,
      prk: li,
      plo: { c: li, h: 0.9, t: li, deck: '#8a6a50' },
      komin: li,
      sl: 'antika',
      ob: 0,
      kop: '#5a8a92',
      kop2: '#c9a03a',
      spic: 'kohout',
      pas: (x0, x1, y, h) => {
        kb(x0, y + h * 0.78, x1, y + h, 0, 0.16, li);
        krat(x0, x1, 0.95, (x, i, w) => {
          const A = oblouk(w * 0.76, h * 0.62, 0, 4);
          lemO(x, y + h * 0.08, A, 0.08, 0.04, li);
          if (i % 2) kos(x, y + h * 0.32, 0.2, h * 0.34, 0.05, ok);
        });
        pl(x0, y, x1, y + h * 0.1, 0.04, li);
      },
      znak: (x, y, R, z) => {
        // mušle s hroznem
        kruh(x, y, R, z, li, 16);
        kruh(x, y, R * 0.86, z + 0.015, dk(c, 0.86), 16);
        for (let i = 0; i < 9; i++) {
          const a = PI * (0.06 + (0.88 * i) / 8);
          cara(x, y - R * 0.4, x + Math.cos(a) * R * 0.76, y - R * 0.4 + Math.sin(a) * R * 1.05, R * 0.13, z + 0.03, i % 2 ? li : ZLATO);
        }
        kruh(x, y - R * 0.42, R * 0.2, z + 0.045, li, 8);
      }
    };
  },
  ukraj: (v, p) => {
    const li = '#e0dbcb',
      c = ['#cbc5b2', '#c4c2b4', '#d0c4a6'][p % 3],
      R = v === 1 ? { r: '#a3242a', k: '#1f3a6a' } : VYS;
    return {
      c,
      c2: v === 1 ? '#5a7f9c' : '#c9a05a',
      li,
      oz: '#a8262a',
      oz2: '#c99a34',
      tm: '#4a3220',
      sokl: v === 1 ? '#4a6a8c' : '#8a5a42',
      ram: '#e4dfd0',
      tab: 'troj',
      par: li,
      samb: SAMB.pruh(v === 1 ? '#5a7f9c' : li, 0.14),
      vchod: 'rusnik',
      vo: { c: '#8a6a48', c2: '#b88a4a', dv: v === 1 ? '#3a5f86' : '#7a3a26' },
      kr: { typ: 'taska', c: ['#a34d30', '#8f4030', '#7a4a3a'][(p >> 2) % 3] },
      nad: 'sedlo',
      sk: 0.72,
      prk: '#d3ccba',
      plo: { c: li, h: 1, t: '#a34d30', deck: '#4f4a44' },
      komin: '#a86a4a',
      sl: 'pilir',
      ob: 0,
      kop: '#3f7f62',
      kop2: ZLATO,
      spic: 'kohout',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h, 0.012, li);
        const px = Math.max(h / 9, (x1 - x0) / 120);
        vysivka(x0, y + h * 0.04, x1 - x0, h * 0.92, h / px > 7.5 ? VZOR.pas : VZOR.vyska5, R, 0.022, { px });
      },
      znak: (x, y, R, z) => {
        // slunečnice
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU,
            q = i % 2 ? 1 : 0.88;
          t3(
            g,
            [x + Math.cos(a - 0.24) * R * 0.45, y + Math.sin(a - 0.24) * R * 0.45, z],
            [x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, z + 0.03],
            [x + Math.cos(a + 0.24) * R * 0.45, y + Math.sin(a + 0.24) * R * 0.45, z],
            '#d9a52e',
            '#e8bd48',
            '#c98a22'
          );
        }
        kruh(x, y, R * 0.5, z + 0.03, '#4a2e1a', 12, R * 0.5, '#6a4426');
      }
    };
  },
  pobalti: (v, p) => {
    const BA = ['#b9824a', '#6f8a86', '#a8604a', '#c2ab74', '#7d8a5c', '#9a7f94', '#c08a78'],
      c = v === 2 ? '#934a37' : BA[p % 7],
      li = v === 2 ? '#c9bfa8' : '#d2cab7',
      tr = '#4a382a';
    return {
      c,
      c2: v === 2 ? '#c9bfa8' : BA[(p + 3) % 7],
      li,
      oz: v === 2 ? '#6a3428' : tr,
      oz2: '#3f5a4c',
      tm: tr,
      sokl: '#7f7a6e',
      mat: v === 2 ? 'cihla' : 'hladka',
      matS: 'kamen',
      m: 1.2,
      ram: '#dad5c6',
      tab: 'sest',
      par: '#a59c8a',
      samb: v === 2 ? SAMB.nic() : SAMB.pruh(li, 0.14),
      obl: v === 2 ? 0.14 : undefined,
      vchod: 'kamenny',
      vo: { c: '#a59c8a', c2: '#a59c8a', dv: ['#3f5a4c', '#6a3426', '#34495c'][p % 3] },
      kr: { typ: 'taska', c: ['#8f4a34', '#7d3f30', '#5a5350'][(p >> 3) % 3], m: 1.1 },
      nad: 'sedlo',
      sk: 1.12,
      prk: '#6a5a48',
      plo: { c, h: 1, t: li, deck: '#4a4640', tvar: 'zuby' },
      komin: '#8a4a38',
      sl: 'pilir',
      ob: 0.12,
      kop: '#4f7f6c',
      kop2: '#4a4a44',
      spic: p & 8 ? 'lod' : 'kohout',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h, 0.014, li);
        krat(x0, x1, 0.9, (x, i, w) => {
          const A = oblouk(w * 0.7, h * 0.74, 0.18, 4);
          mn(
            A.map(([a, q]): V2 => [x + a, y + h * 0.1 + q])
              .concat([
                [x + w * 0.35, y + h * 0.1],
                [x - w * 0.35, y + h * 0.1]
              ] as V2[])
              .reverse(),
            0.024,
            v === 2 ? '#6a3428' : dk(c, 0.7)
          );
        });
        kb(x0, y + h, x1, y + h + 0.12, 0, 0.16, li);
      },
      znak: (x, y, R, z) => {
        // růžicové okno
        prsten(x, y, R * 0.8, R, z, li, 16, dk(li, 0.85));
        kruh(x, y, R * 0.82, z - 0.004 + 0.01, '#22303a', 14, R * 0.82, '#31485a', -0.7);
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3;
          cara(x, y, x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8, R * 0.09, z + 0.02, li);
          prsten(x + Math.cos(a + PI / 6) * R * 0.5, y + Math.sin(a + PI / 6) * R * 0.5, R * 0.17, R * 0.25, z + 0.02, li, 7);
        }
        kruh(x, y, R * 0.18, z + 0.03, li, 8);
      }
    };
  },
  kavkaz: (v, p) => {
    const c = ['#d3a593', '#b99078', '#c3b49e'][v],
      ka = ['#a97c6c', '#7d5f50', '#938676'][v],
      dr = ['#8a5534', '#94603a', '#7a4e34'][p % 3],
      li = ['#e0c2b0', '#d8bfa4', '#d8cbb6'][v];
    return {
      c,
      c2: ka,
      li,
      oz: dr,
      oz2: '#9a2f2a',
      tm: '#5a3a28',
      sokl: ka,
      mat: 'kvadry',
      matS: 'kamen',
      m: 1.35,
      ram: '#5a3a28',
      tab: 'kriz',
      par: li,
      samb: SAMB.kamen(li),
      obl: v === 1 ? undefined : -0.16,
      vchod: 'klenak',
      vo: { c: li, c2: dr, dv: '#5a3424' },
      kr: { typ: 'taska', c: ['#a05238', '#8f4a34', '#7d4a38'][(p >> 2) % 3] },
      nad: v === 2 ? 'plocha' : 'valba',
      sk: 0.46,
      prk: dr,
      plo: { c: ka, h: 1, t: li, deck: '#6a5c50', tvar: 'cimburi' },
      komin: ka,
      sl: 'pilir',
      ob: 0,
      kop: mx(ka, '#8a5a44', 0.4),
      kop2: li,
      spic: 'koule',
      pas: (x0, x1, y, h) => {
        kb(x0, y, x1, y + h, 0, 0.06, li, { s: false });
        krat(x0, x1, h * 1.1, (x, i, w) => {
          const q = Math.min(w, h) * 0.4;
          i % 2
            ? (prsten(x, y + h / 2, q * 0.62, q, 0.075, ka, 8), kruh(x, y + h / 2, q * 0.36, 0.08, '#9a2f2a', 6))
            : (kos(x, y + h / 2, q * 1.9, q * 1.9, 0.075, ka), kos(x, y + h / 2, q, q, 0.085, li));
        });
      },
      znak: (x, y, R, z) => {
        // sluneční kolo se zahnutými rameny
        kruh(x, y, R, z, li, 16);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU,
            P = (t: number, q: number): V2 => [x + Math.cos(a + t) * R * q, y + Math.sin(a + t) * R * q];
          const [p0, p1, p2] = [P(0, 0.12), P(0.42, 0.56), P(1, 0.86)];
          cara(...p0, ...p1, R * 0.15, z + 0.02, '#9a2f2a');
          cara(...p1, ...p2, R * 0.12, z + 0.022, '#9a2f2a');
        }
        prsten(x, y, R * 0.9, R, z + 0.02, ka, 16);
        kruh(x, y, R * 0.16, z + 0.03, ZLATO, 8);
      }
    };
  },
  kazach: (v, p) => {
    const li = '#d3c8ae',
      ty = '#23898a',
      zl = '#c9962e';
    return {
      c: ['#b9ac90', '#bfb197', '#b0a68e'][v],
      c2: v === 1 ? '#8fa8a0' : '#c9b48a',
      li,
      oz: ty,
      oz2: zl,
      tm: '#5f5a4c',
      sokl: '#7f7460',
      ram: '#8f836c',
      tab: 'dvoj',
      par: li,
      samb: v === 2 ? SAMB.pruh(ty, 0.1) : SAMB.pruh(li, 0.16),
      vchod: 'rohy',
      vo: { c: li, c2: ty, dv: '#2f6f78' },
      kr: { typ: 'plech', c: '#2f8088' },
      plo: { c: li, h: 0.95, t: ty, deck: '#8f8268', tvar: 'stupne' },
      komin: '#a5977a',
      sl: 'beton',
      ob: 0.18,
      kop: '#2a9496',
      kop2: zl,
      spic: 'koule',
      pas: (x0, x1, y, h) => {
        pl(x0, y, x1, y + h, 0.02, ty);
        pl(x0, y, x1, y + h * 0.09, 0.03, zl);
        pl(x0, y + h * 0.91, x1, y + h, 0.03, zl);
        krat(x0, x1, h * 1.75, x => rohy(x, y + h * 0.52, h * 0.62, 0.035, li, 0.17));
      },
      znak: (x, y, R, z) => {
        // kruh jurty s křížem prutů a rohy do čtyř stran
        kruh(x, y, R, z, ty, 16);
        prsten(x, y, R * 0.84, R * 0.96, z + 0.01, zl, 16);
        for (let i = 0; i < 4; i++) {
          g.push()
            .t(x, y, 0)
            .rz((i * PI) / 2);
          rohy(0, R * 0.42, R * 0.44, z + 0.02, li, 0.2);
          g.pop();
        }
        kruh(x, y, R * 0.22, z + 0.03, zl, 8);
      }
    };
  },
  asie: (v, p) => {
    const li = '#e0d8c0',
      ty = '#1f8f96',
      mo = '#1f5a94';
    return {
      c: ['#c7a675', '#d3c5a4', '#bf9a6e'][v],
      c2: v === 1 ? '#c0a070' : '#d8d0b8',
      li,
      oz: ty,
      oz2: mo,
      tm: '#7a5636',
      sokl: dk(['#c0a070', '#b8a888', '#b8946a'][v], 0.8),
      mat: 'cihla',
      m: 1.5,
      ram: '#8a6a48',
      tab: 'kriz',
      par: li,
      samb: SAMB.kachle(ty, mo, 0.18),
      obl: 0.2,
      vchod: 'pestak',
      vo: { c: ['#c0a070', '#cdbf9e', '#b8946a'][v], c2: ty, dv: '#5d3c26' },
      kr: { typ: 'taska', c: '#2f8f94' },
      plo: { c: ['#c0a070', '#cdbf9e', '#b8946a'][v], h: 0.95, t: li, deck: '#a88a62', tvar: 'zuby' },
      komin: '#a8865c',
      sl: 'drevo',
      ob: 0.2,
      kop: '#2aa3a4',
      kop2: '#1f7f9a',
      spic: 'koule',
      kov: ZLATO,
      pas: (x0, x1, y, h) => {
        const n = h > 0.7 ? 5 : 3;
        vzor(
          x0,
          y,
          x1 - x0,
          h,
          h / n,
          0.02,
          (i, j) =>
            j === 0 || j === n - 1 ? (i % 2 ? ty : mo) : Math.abs((i % 6) - 2.5) + Math.abs(j - (n - 1) / 2) < 1.6 ? li : (i + j) % 2 ? ty : mo,
          0.1,
          2
        );
      },
      znak: (x, y, R, z) => {
        // osmicípá hvězda ze dvou čtverců
        kruh(x, y, R, z, mo, 16);
        for (const [q, c, h] of [
          [0.92, ty, 0.015],
          [0.74, li, 0.03],
          [0.5, mo, 0.045]
        ] as const)
          for (const a of [0, PI / 4]) {
            const P = (i: number): V2 => [x + Math.cos(a + (i * PI) / 2) * R * q, y + Math.sin(a + (i * PI) / 2) * R * q];
            mn([P(0), P(1), P(2), P(3)], z + h, c, 0.02);
          }
        cipata(x, y, R * 0.36, z + 0.06, ZLATO, 8, 0.5, 0.02);
      }
    };
  }
};
VZOR.vyska5 = ['r.k.k.r.', '.r.k.r.k', 'k.r.r.k.', '.r.k.r.k', 'r.k.k.r.'];
function sloh(b: Bld): Sloh {
  const v = (b.seed >>> 3) % 3,
    p = b.seed >>> 6,
    der = b.ruin > 0.4 ? b.ruin * 0.8 : 0,
    S = {
      id: SLOHY[b.styl] ? b.styl : 'sever',
      v,
      p,
      mat: 'hladka',
      matS: 'hladka',
      m: 1,
      okno: [0.85, 2.35],
      nad: 'plocha',
      sk: 0.5,
      prk: '#6d5a44',
      kov: ZLATO,
      tab: 'dvoj',
      ...(SLOHY[b.styl ?? 'sever'] ?? SLOHY.sever)(v, p, b)
    } as Sloh;
  S.kr = { ...S.kr, der, plachta: b.ruin > 0.35 && r.ch(0.6) ? r.pick(['#4f6a5a', '#3f6f8a', '#6a5a3a']) : undefined };
  return S;
}

// ═════════════ nápisy a obrazy ═════════════
// Písmo z tahů v mřížce 4×6: dvojice číslic = bod, x = pod účařím, mezera = nový tah.
const TAH: Record<string, string> = {
  А: '002640 1232',
  Б: '460600404303',
  В: '000636453303 3342413000',
  Г: '000646',
  Д: '0x00404x 1013263630',
  Е: '46060040 0333',
  Ж: '0046 0640 2026',
  З: '0636453313 3342413000',
  И: '06004640',
  Й: '06004640 1737',
  К: '0006 460340',
  Л: '002640',
  М: '0006234640',
  Н: '0006 4046 0343',
  О: '0006464000',
  П: '00064640',
  Р: '0006464303',
  С: '46060040',
  Т: '2026 0646',
  У: '0623 4610',
  Ф: '2026 0545420205',
  Х: '0046 0640',
  Ц: '06004046 404x',
  Ч: '060343 4640',
  Ш: '06004046 2026',
  Ы: '0600303303 4046',
  Ь: '0600404303',
  Э: '0516364541301001 1343',
  Я: '4046060343 2300',
  '0': '0006464000',
  '1': '152620',
  '2': '064643030040',
  '3': '06464000 0343',
  '4': '060343 4640',
  '5': '460603434000',
  '6': '460600404303',
  '7': '064610',
  '8': '0006464000 0343',
  '9': '430306464000'
};
interface PI2 {
  /** svit; zhaslá písmena mají 0 */ e?: number;
  /** tloušťka tahu v dílech výšky/6 */ t?: number;
  /** vystouplá o hl */ hl?: number;
  gap?: number;
  /** jaká část písmen nesvítí */ mrtve?: number;
  /** jaká část písmen spadla */ chybi?: number;
  bok?: Cl;
}
const sirkaP = (s: string, h: number, gap = 1.9) => (s.length * (4 + gap) - gap) * (h / 6);
/** Nápis výšky h, střed v x, účaří v y, v rovině z. Vrátí šířku. */
function pismo(s: string, x: number, y: number, z: number, h: number, c: Cl, o: PI2 = {}) {
  const u = h / 6,
    st = (4 + (o.gap ?? 1.9)) * u,
    w = sirkaP(s, h, o.gap),
    t = (o.t ?? 1.2) * u,
    hl = o.hl ?? 0;
  let X = x - w / 2,
    // nápis musí jít přečíst: krátký svítí celý, z delšího zhasne nebo spadne jen něco
    smi = s.length > 3 ? Math.max(1, Math.floor(s.length / 5)) : 0,
    k0 = 0;
  const cis = (q: string) => (q === 'x' ? -1.1 : +q);
  for (const ch of s) {
    // první písmeno drží vždycky, podle něj se slovo pozná
    const pada = r.ch(o.chybi ?? 0) && k0 > 0 && smi-- > 0,
      zije = o.e !== undefined && !(r.ch(o.mrtve ?? 0) && k0 > 0 && smi-- > 0),
      barva = o.e === undefined ? c : zije ? dk(c, 0.42) : mx(dk(c, 0.6), '#aaa596', 0.6),
      e = zije ? (o.e! * 0.6) / 0.42 : o.e === undefined ? 0 : 0.1,
      B = o.bok ?? dk(c, zije ? 0.35 : 0.55);
    if (!pada)
      for (const F of (TAH[ch] ?? '').split(' '))
        for (let i = 0; i + 3 < F.length; i += 2) {
          const ax = X + cis(F[i]) * u,
            ay = y + cis(F[i + 1]) * u,
            bx = X + cis(F[i + 2]) * u,
            by = y + cis(F[i + 3]) * u,
            L = Math.hypot(bx - ax, by - ay) || 1,
            dx = ((bx - ax) / L) * t * 0.5,
            dy = ((by - ay) / L) * t * 0.5,
            P: V2[] = [
              [ax - dx + dy, ay - dy - dx],
              [bx + dx + dy, by + dy - dx],
              [bx + dx - dy, by + dy + dx],
              [ax - dx - dy, ay - dy + dx]
            ];
          q4(
            g,
            [P[0][0], P[0][1], z],
            [P[1][0], P[1][1], z],
            [P[2][0], P[2][1], z],
            [P[3][0], P[3][1], z],
            barva,
            undefined,
            undefined,
            undefined,
            e,
            0.02
          );
          if (hl > 0)
            for (let k = 0; k < 4; k++) {
              // jen boky, na které je shora a ze strany vidět
              const p = P[k],
                q = P[(k + 1) % 4],
                nx = q[1] - p[1],
                ny = -(q[0] - p[0]);
              if (ny > 0.3 * Math.hypot(nx, ny) || nx * vs > 0.5 * Math.hypot(nx, ny))
                q4(
                  g,
                  [p[0], p[1], z - hl],
                  [q[0], q[1], z - hl],
                  [q[0], q[1], z],
                  [p[0], p[1], z],
                  B,
                  undefined,
                  undefined,
                  undefined,
                  e * 0.35,
                  0.02
                );
            }
        }
    X += st;
    k0++;
  }
  return w;
}
/** Písmena na střeše na ocelové konstrukci. */
function stresniNapis(s: string, x: number, y: number, z: number, h: number, c: Cl, o: PI2 & { noha?: number } = {}) {
  const w = sirkaP(s, h, o.gap),
    n = o.noha ?? 0.7,
    k = Math.max(2, Math.round(w / 2.6)),
    oc = '#3b332c';
  for (let i = 0; i <= k; i++) {
    const X = x - w / 2 + (w * i) / k;
    trub(
      [
        [X, y, z - 0.16],
        [X, y + n + h, z - 0.16]
      ],
      0.055,
      oc,
      4
    );
    trub(
      [
        [X, y, z - 1.1],
        [X, y + n + h * 0.7, z - 0.16]
      ],
      0.04,
      oc,
      3
    );
  }
  for (const q of [n - 0.06, n + h])
    trub(
      [
        [x - w / 2 - 0.2, y + q, z - 0.14],
        [x + w / 2 + 0.2, y + q, z - 0.14]
      ],
      0.045,
      oc,
      4
    );
  // tmavé plechy za písmeny: bez nich nápis na zasněžené střeše ve dne zmizí; ve zkáze pár plechů chybí
  for (let i = 0; i < k; i++)
    if (!r.ch(zkaza * 0.4))
      pl(
        x - w / 2 - 0.2 + ((w + 0.4) * i) / k + 0.015,
        y + n - 0.14,
        x - w / 2 - 0.2 + ((w + 0.4) * (i + 1)) / k - 0.015,
        y + n + h + 0.14,
        z - 0.13,
        od('#262c30', 0.12),
        0.85,
        1.1,
        0.06
      );
  pismo(s, x, y + n, z, h, c, { hl: 0.12, ...o });
  if (zima) previs(x - w / 2, x + w / 2, y + n + h + 0.1, z - 0.05, 0.1);
}
/** Kam s nápisem vedle věže (střed cx, půlka šířky R), aby se vešel mezi věž a kraj střechy a věž ho kameře nezakryla: střed a výška písma. */
function vedleVeze(s: string, h: number, cx: number, R: number, L: number, dal = 0.7): [number, number] {
  const q = cx > L / 2 ? -1 : 1,
    m = q === vs ? 0.5 : 1.5,
    a = q > 0 ? cx + R + m : 0.6,
    e = q > 0 ? L - 0.6 : cx - R - m,
    hh = Math.min(h, (e - a - 0.3) / sirkaP(s, 1)),
    w = sirkaP(s, hh) / 2 + 0.15;
  return [q > 0 ? Math.min(a + dal + w, e - w) : Math.max(e - dal - w, a + w), hh];
}
/** Nápis na desce: rám, pole a písmena. */
function deskaNapis(s: string, x: number, y: number, z: number, h: number, c: Cl, pole: Cl, ram: Cl, o: PI2 & { w?: number } = {}) {
  const w = Math.max(o.w ?? 0, sirkaP(s, h, o.gap) + h * 0.9);
  kb(x - w / 2, y - h * 0.38, x + w / 2, y + h * 1.38, z - 0.14, z, pole, { s: vs > 0 });
  for (const q of [y - h * 0.38, y + h * 1.38 - 0.08]) pl(x - w / 2, q, x + w / 2, q + 0.08, z + 0.012, ram);
  pismo(s, x, y, z + 0.03, h, c, o);
  if (zima) previs(x - w / 2, x + w / 2, y + h * 1.38, z - 0.04, 0.12);
  return w;
}
// ——— obrazy podle účelu, barvy podle kraje ———
const paprO = (x: number, y: number) => ((Math.atan2(y, x) / TAU + 2) * 16) % 1 < 0.5;
const OBRAZY: Record<string, (S: Sloh) => Obraz> = {
  kniha: S => ({
    poz: (x, y) => (paprO(x, y - 0.1) ? S.oz : dk(S.oz, 0.74)),
    t: [
      { c: S.oz2, e: [0, 0.42, 0.44, 0.44] },
      { c: '#b0392c', e: [0, 0.42, 0.3, 0.3] },
      {
        c: '#e4dfd0',
        p: [
          [-0.84, -0.4],
          [-0.02, -0.66],
          [-0.02, 0.06],
          [-0.84, 0.3]
        ]
      },
      {
        c: '#cfc9b8',
        p: [
          [0.02, -0.66],
          [0.84, -0.4],
          [0.84, 0.3],
          [0.02, 0.06]
        ]
      },
      ...[-0.02, -0.2, -0.38].flatMap((y): Tvar[] => [
        { c: '#4a4640', k: [-0.7, y + 0.12, -0.16, y - 0.04, 0.035] },
        { c: '#4a4640', k: [0.16, y - 0.04, 0.7, y + 0.12, 0.035] }
      ]),
      { c: S.tm, k: [-0.86, -0.48, 0, -0.76, 0.05] },
      { c: S.tm, k: [0.86, -0.48, 0, -0.76, 0.05] }
    ]
  }),
  raketa: S => ({
    poz: (x, y) => (y > 0.3 ? '#1f3350' : y > -0.3 ? '#27466a' : '#35607f'),
    t: [
      ...[
        [-0.7, 0.8],
        [0.62, 0.9],
        [-0.3, 1],
        [0.8, 0.2],
        [-0.86, 0.2],
        [0.3, 0.62]
      ].map(([x, y]): Tvar => ({ c: '#e8e2c8', e: [x, y, 0.06, 0.06] })),
      { c: S.oz2, e: [-0.56, 0.5, 0.26, 0.26] },
      { c: '#e4dfd0', e: [-0.56, 0.5, 0.46, 0.09, 0.4] },
      {
        c: '#d9d4c4',
        p: [
          [0.02, -0.5],
          [0.34, -0.62],
          [0.62, 0.42],
          [0.62, 0.74],
          [0.42, 0.5]
        ]
      },
      {
        c: '#b0392c',
        p: [
          [0.4, 0.42],
          [0.63, 0.36],
          [0.68, 0.86]
        ]
      },
      {
        c: '#b0392c',
        p: [
          [0.02, -0.5],
          [-0.16, -0.86],
          [0.1, -0.24]
        ]
      },
      {
        c: '#b0392c',
        p: [
          [0.34, -0.62],
          [0.42, -0.98],
          [0.46, -0.28]
        ]
      },
      { c: '#2f6f92', e: [0.4, 0.06, 0.1, 0.1] },
      {
        c: '#e0922c',
        p: [
          [0.04, -0.56],
          [0.32, -0.66],
          [0.04, -1.2]
        ]
      },
      {
        c: '#f0c860',
        p: [
          [0.1, -0.58],
          [0.26, -0.64],
          [0.1, -0.94]
        ]
      }
    ]
  }),
  had: S => ({
    poz: (x, y) => (Math.hypot(x, y) < 0.92 ? '#e2ddcc' : S.oz),
    t: [
      {
        c: '#2f7a62',
        p: [
          [-0.56, 0.3],
          [0.56, 0.3],
          [0.34, -0.06],
          [0.1, -0.16],
          [-0.1, -0.16],
          [-0.34, -0.06]
        ]
      },
      { c: '#2f7a62', k: [0, -0.1, 0, -0.62, 0.07] },
      {
        c: '#2f7a62',
        p: [
          [-0.34, -0.74],
          [0.34, -0.74],
          [0.12, -0.56],
          [-0.12, -0.56]
        ]
      },
      ...(
        [
          [-0.24, -0.6, 0.26, -0.44],
          [0.26, -0.44, -0.22, -0.26],
          [-0.22, -0.26, 0.24, -0.1],
          [0.24, -0.1, 0.5, 0.16],
          [0.5, 0.16, 0.42, 0.5],
          [0.42, 0.5, 0.12, 0.62],
          [0.12, 0.62, -0.06, 0.48]
        ] as const
      ).map((k): Tvar => ({ c: '#b8862e', k: [...k, 0.062] })),
      { c: '#8a3a24', e: [-0.1, 0.45, 0.1, 0.07] }
    ]
  }),
  atom: S => ({
    poz: (x, y) => (paprO(x, y) ? S.c2 : dk(S.c2, 0.8)),
    t: [
      { c: '#22303a', e: [0, 0, 0.94, 0.94] },
      ...[0.62, -0.62].map((a, i): Tvar => ({
        c: ['#d8d2c0', '#d9a93e'][i],
        f: (x, y) => {
          const X = x * Math.cos(a) + y * Math.sin(a),
            Y = -x * Math.sin(a) + y * Math.cos(a),
            q = Math.hypot(X / 0.84, Y / 0.4);
          return q > 0.8 && q < 1.08;
        }
      })),
      { c: '#c04a2c', e: [0, 0, 0.24, 0.24] },
      ...[
        [0.66, 0.5],
        [-0.66, 0.5],
        [0.1, -0.62]
      ].map(([x, y]): Tvar => ({ c: '#7fd0e0', e: [x, y, 0.13, 0.13] }))
    ]
  }),
  chleb: S => ({
    poz: (x, y) => (y < -0.45 ? S.oz2 : paprO(x, y + 0.5) ? S.oz : dk(S.oz, 0.78)),
    t: [
      ...[-0.72, -0.5, 0.5, 0.72].flatMap((x, i): Tvar[] => [
        { c: '#d8b04a', k: [x * 0.8, -0.9, x, 0.6, 0.035] },
        ...[0, 1, 2, 3].flatMap((k): Tvar[] => [
          { c: k % 2 ? '#e8c868' : '#d0a040', e: [x - 0.08, 0.2 + k * 0.2 + (i % 2) * 0.08, 0.075, 0.13, 0.5] },
          { c: k % 2 ? '#d0a040' : '#e8c868', e: [x + 0.08, 0.2 + k * 0.2 + (i % 2) * 0.08, 0.075, 0.13, -0.5] }
        ])
      ]),
      { c: '#a8642c', e: [0, -0.34, 0.5, 0.3] },
      { c: '#c4803c', e: [0, -0.28, 0.42, 0.2] },
      ...[-0.22, 0, 0.22].map((x): Tvar => ({ c: '#e4c890', k: [x - 0.05, -0.36, x + 0.05, -0.16, 0.035] }))
    ]
  }),
  ovoce: S => ({
    poz: (x, y) => (y < -0.4 ? S.tm : paprO(x, y + 0.4) ? S.oz2 : dk(S.oz2, 0.82)),
    t: [
      {
        c: S.oz,
        p: [
          [-0.8, -0.1],
          [0.8, -0.1],
          [0.5, -0.66],
          [-0.5, -0.66]
        ]
      },
      {
        c: S.li,
        p: [
          [-0.86, -0.12],
          [0.86, -0.12],
          [0.86, 0],
          [-0.86, 0]
        ]
      },
      ...(
        [
          [-0.55, 0.14, '#b0392c'],
          [-0.18, 0.18, '#c8862c'],
          [0.2, 0.16, '#7a9a3c'],
          [0.56, 0.14, '#b0392c'],
          [-0.36, 0.44, '#7a9a3c'],
          [0.02, 0.5, '#b0392c'],
          [0.38, 0.44, '#c8862c']
        ] as const
      ).map(([x, y, c]): Tvar => ({ c, e: [x, y, 0.21, 0.21] })),
      { c: '#5a2a5c', e: [0.02, 0.84, 0.16, 0.2] },
      { c: '#3f6a34', k: [0.02, 1, 0.3, 1.1, 0.05] }
    ]
  }),
  pec: S => ({
    poz: (x, y) => (y < -0.5 ? '#3a2a22' : paprO(x, y + 0.2) ? '#8a3a24' : '#6d2c1e'),
    t: [
      {
        c: S.tm === '#5a4338' ? '#8a867c' : S.li,
        f: (x, y) => {
          const R = Math.hypot(x, y),
            a = Math.atan2(y, x);
          return R < 0.74 + (Math.cos(a * 10) > 0.1 ? 0.18 : 0) && R > 0.46;
        }
      },
      { c: '#2a1c16', e: [0, 0, 0.46, 0.46] },
      {
        c: '#d8702c',
        p: [
          [-0.26, -0.36],
          [0.26, -0.36],
          [0.3, -0.02],
          [0.12, 0.12],
          [0.02, 0.42],
          [-0.12, 0.1],
          [-0.3, 0.02]
        ]
      },
      {
        c: '#f0c050',
        p: [
          [-0.14, -0.36],
          [0.14, -0.36],
          [0.14, -0.1],
          [0, 0.18],
          [-0.14, -0.1]
        ]
      }
    ]
  }),
  vlak: S => ({
    poz: (x, y) => (y < -0.62 ? '#4a4640' : paprO(x, y + 0.6) ? S.oz : dk(S.oz, 0.78)),
    t: [
      { c: '#cfd2cc', e: [0.3, 0.86, 0.36, 0.16] },
      { c: '#dfe2dc', e: [-0.06, 0.74, 0.22, 0.14] },
      { c: '#2a2c2e', e: [0, 0.02, 0.56, 0.56] },
      { c: '#3a3e40', e: [0, 0.02, 0.44, 0.44] },
      {
        c: '#2a2c2e',
        p: [
          [-0.14, 0.4],
          [0.14, 0.4],
          [0.2, 0.76],
          [-0.2, 0.76]
        ]
      },
      {
        c: '#b0392c',
        p: [
          [-0.7, -0.48],
          [0.7, -0.48],
          [0.7, -0.3],
          [-0.7, -0.3]
        ]
      },
      { c: '#e8c868', e: [0, 0.06, 0.13, 0.13] },
      ...[-0.42, 0.42].map((x): Tvar => ({ c: '#e8c868', e: [x, -0.18, 0.1, 0.1] })),
      {
        c: '#b0392c',
        p: [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.8, -0.86],
          [-0.8, -0.86]
        ]
      },
      ...[-0.6, -0.3, 0, 0.3, 0.6].map((x): Tvar => ({ c: '#3a2620', k: [x * 0.8, -0.5, x, -0.86, 0.03] }))
    ]
  }),
  letadlo: S => ({
    // letadlo shora, stoupá v paprscích; souměrné, aby se poznalo z obou stran
    poz: (x, y) => (Math.hypot(x, y + 0.9) < 0.42 ? S.oz2 : paprO(x, y + 0.9) ? '#2f6488' : '#1f4866'),
    t: [
      {
        c: '#efeada',
        p: [
          [-0.88, -0.2],
          [0, 0.34],
          [0.88, -0.2],
          [0.88, -0.36],
          [0, -0.06],
          [-0.88, -0.36]
        ]
      },
      {
        c: '#efeada',
        p: [
          [-0.36, -0.58],
          [0, -0.32],
          [0.36, -0.58],
          [0.36, -0.72],
          [0, -0.58],
          [-0.36, -0.72]
        ]
      },
      {
        c: '#c2402e',
        p: [
          [-0.9, -0.2],
          [-0.64, -0.04],
          [-0.64, -0.26],
          [-0.9, -0.38]
        ]
      },
      {
        c: '#c2402e',
        p: [
          [0.9, -0.2],
          [0.64, -0.04],
          [0.64, -0.26],
          [0.9, -0.38]
        ]
      },
      { c: '#f6f2e4', k: [0, -0.6, 0, 0.56, 0.115] },
      { c: '#1b3850', k: [0, 0.42, 0, 0.52, 0.06] },
      { c: '#c2402e', k: [0, -0.68, 0, -0.44, 0.045] }
    ]
  }),
  masky: S => ({
    poz: (x, y) => (x + y * 0.4 > 0 ? S.oz : dk(S.oz2, 0.8)),
    t: [
      ...[
        [-0.36, 0.14, 0.12, '#e4dfd0'],
        [0.38, -0.1, -0.14, '#cfae5c']
      ].flatMap(([a, b, u, c], i): Tvar[] => {
        const x = a as number,
          y = b as number,
          q = u as number;
        return [
          {
            c: c as Cl,
            p: [
              [x - 0.44, y + 0.44],
              [x + 0.44, y + 0.44],
              [x + 0.4, y - 0.16],
              [x + q, y - 0.6],
              [x - 0.4, y - 0.16]
            ]
          },
          { c: '#2a2420', e: [x - 0.19, y + 0.14, 0.12, 0.07, 0.3] },
          { c: '#2a2420', e: [x + 0.19, y + 0.14, 0.12, 0.07, -0.3] },
          { c: '#8a2f24', f: (X, Y) => ((X - x) / 0.24) ** 2 + ((Y - y + 0.2) / 0.17) ** 2 < 1 && (i ? Y - y + 0.2 > 0.02 : Y - y + 0.2 < 0.0) }
        ];
      }),
      { c: '#b0392c', k: [-0.9, 0.62, -0.62, 0.9, 0.05] },
      { c: '#b0392c', k: [0.86, 0.5, 0.6, 0.86, 0.05] }
    ]
  }),
  noty: S => ({
    poz: (x, y) => (Math.sin(x * 4 + y * 3) > 0 ? S.oz : dk(S.oz, 0.82)),
    t: [
      ...[-0.5, -0.25, 0, 0.25, 0.5].map((y): Tvar => ({ c: S.li, f: (X, Y) => Math.abs(Y - y - Math.sin(X * 2.4) * 0.16) < 0.04 })),
      ...[
        [-0.6, -0.36],
        [-0.1, -0.1],
        [0.42, 0.18]
      ].flatMap(([x, y]): Tvar[] => [
        { c: '#22282c', e: [x, y, 0.17, 0.12, 0.3] },
        { c: '#22282c', k: [x + 0.14, y, x + 0.14, y + 0.62, 0.035] },
        { c: '#22282c', k: [x + 0.14, y + 0.62, x + 0.36, y + 0.4, 0.05] }
      ]),
      { c: S.oz2, e: [0.66, 0.74, 0.2, 0.2] }
    ]
  }),
  film: S => ({
    poz: (x, y) => (paprO(x, y) ? S.oz2 : dk(S.oz2, 0.8)),
    t: [
      { c: '#26282a', e: [0, 0, 0.86, 0.86] },
      { c: S.li, f: (x, y) => Math.abs(Math.hypot(x, y) - 0.8) < 0.05 },
      ...[0, 1, 2, 3, 4].map((i): Tvar => ({ c: S.oz, e: [Math.cos(i * 1.2566 + 0.3) * 0.46, Math.sin(i * 1.2566 + 0.3) * 0.46, 0.2, 0.2] })),
      { c: S.li, e: [0, 0, 0.12, 0.12] }
    ]
  }),
  blesk: S => ({
    poz: (x, y) => (paprO(x, y) ? '#24384a' : '#1c2c3a'),
    t: [
      { c: S.oz, f: (x, y) => Math.abs(Math.hypot(x, y) - 0.84) < 0.07 },
      {
        c: '#e8b83a',
        p: [
          [0.16, 0.86],
          [-0.42, -0.06],
          [-0.06, -0.06],
          [-0.22, -0.86],
          [0.44, 0.16],
          [0.06, 0.16]
        ]
      }
    ]
  }),
  lampa: S => ({
    // hornická lampa v paprscích
    poz: (x, y) => (Math.hypot(x, y) > 0.94 ? S.oz : paprO(x, y) ? '#2a2c34' : '#40362c'),
    t: [
      { c: '#8d7a4a', f: (x, y) => Math.abs(Math.hypot(x, y - 0.5) - 0.3) < 0.055 && y > 0.5 },
      {
        c: '#b99a4a',
        p: [
          [-0.26, 0.36],
          [0.26, 0.36],
          [0.16, 0.56],
          [-0.16, 0.56]
        ]
      },
      {
        c: '#f0b84a',
        p: [
          [-0.24, -0.32],
          [0.24, -0.32],
          [0.24, 0.36],
          [-0.24, 0.36]
        ]
      },
      { c: '#fff0b8', e: [0, 0, 0.11, 0.24] },
      {
        c: '#8a6a34',
        p: [
          [-0.27, -0.32],
          [-0.2, -0.32],
          [-0.2, 0.36],
          [-0.27, 0.36]
        ]
      },
      {
        c: '#8a6a34',
        p: [
          [0.2, -0.32],
          [0.27, -0.32],
          [0.27, 0.36],
          [0.2, 0.36]
        ]
      },
      {
        c: '#b99a4a',
        p: [
          [-0.34, -0.62],
          [0.34, -0.62],
          [0.3, -0.32],
          [-0.3, -0.32]
        ]
      }
    ]
  }),
  sip: S => ({
    // nálepka z bedny: dvě tmavé šipky vzhůru na barevném poli
    poz: (x, y) => (Math.abs(x) > 0.86 || Math.abs(y) > 0.8 ? (Math.floor((x + y + 9) * 4) % 2 ? S.li : '#2a2826') : S.oz2),
    t: [
      ...[-0.42, 0.42].flatMap((x): Tvar[] => [
        {
          c: '#22242a',
          p: [
            [x - 0.37, 0],
            [x + 0.37, 0],
            [x, 0.7]
          ]
        },
        {
          c: '#22242a',
          p: [
            [x - 0.13, -0.4],
            [x + 0.13, -0.4],
            [x + 0.13, 0.05],
            [x - 0.13, 0.05]
          ]
        }
      ]),
      {
        c: '#22242a',
        p: [
          [-0.78, -0.66],
          [0.78, -0.66],
          [0.78, -0.52],
          [-0.78, -0.52]
        ]
      }
    ]
  }),
  holub: S => ({
    poz: (x, y) => (paprO(x, y + 0.8) ? S.oz : dk(S.oz, 0.8)),
    t: [
      { c: S.oz2, e: [0, -0.9, 0.5, 0.5] },
      { c: '#ece7d8', e: [0, 0, 0.4, 0.2, 0.35] },
      {
        c: '#ece7d8',
        p: [
          [-0.12, 0.02],
          [0.2, 0.14],
          [-0.1, 0.86],
          [-0.5, 0.7]
        ]
      },
      {
        c: '#d6d0c0',
        p: [
          [0.02, 0.08],
          [0.26, 0.14],
          [0.5, 0.76],
          [0.14, 0.78]
        ]
      },
      { c: '#ece7d8', e: [0.42, 0.22, 0.14, 0.13] },
      {
        c: '#ece7d8',
        p: [
          [-0.32, -0.1],
          [-0.8, -0.34],
          [-0.76, -0.02],
          [-0.34, 0.06]
        ]
      },
      {
        c: '#c8862c',
        p: [
          [0.54, 0.24],
          [0.72, 0.18],
          [0.54, 0.16]
        ]
      },
      { c: '#4f7a3c', k: [0.6, 0.16, 0.76, -0.1, 0.04] }
    ]
  })
};
/** Mozaika s obrazem podle účelu: střed x, spodek y, šířka a výška. */
const obraz = (
  S: Sloh,
  typ: string,
  x: number,
  y: number,
  w: number,
  h: number,
  ruin: number,
  o: { px?: number; z?: number; ram?: Cl | null } = {}
) =>
  mozaika(x - w / 2, y, w, h, OBRAZY[typ](S), {
    px: o.px ?? Math.min(0.3, Math.max(0.19, w / 24)),
    z: o.z ?? (S.mat === 'srub' ? 0.17 : undefined),
    ram: o.ram === null ? undefined : (o.ram ?? S.li),
    chybi: 0.015 + ruin * 0.1
  });

// ═════════════ stěna s okny ═════════════
Object.assign(TAB, {
  vitr: [
    [0, 0, 0.5, 0.76],
    [0.5, 0, 1, 0.76],
    [0, 0.76, 1, 1]
  ] as Tabule,
  vys: mrizka(2, 4),
  trida: [
    [0, 0, 0.333, 0.7],
    [0.333, 0, 0.667, 0.7],
    [0.667, 0, 1, 0.7],
    [0, 0.7, 0.5, 1],
    [0.5, 0.7, 1, 1]
  ] as Tabule
});
type Typ = 'okno' | 'vitrina' | 'tov' | 'pas' | 'mriz' | 'luxfer' | 'male' | 'slepe' | 'nic';
/** Čím se vyplní úsek stěny: druh, počet, šířka, spodek a vršek od podlahy. */
interface Vyp {
  t: Typ;
  n?: number;
  w?: number;
  y0?: number;
  y1?: number;
  tab?: string;
  /** bez šambrán */ holy?: boolean;
  /** tvar nadpraží, null = rovné */ obl?: number | null;
}
interface Stena {
  ot: Otvor[];
  potom: (() => void)[];
  /** svislice, přes které okno nesmí (kraje rizalitů) */ hrany: number[];
}
/** Krámy ve výloze: pyramidy plechovek, bochníky, cedule. */
function zbozi(x0: number, x1: number, y: number, z: number) {
  for (let x = x0 + 0.1; x < x1 - 0.4;) {
    const k = r(),
      w = r.f(0.4, 0.8);
    if (k < 0.4)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3 - i; j++)
          pl(
            x + (j + i / 2) * 0.17,
            y + i * 0.19,
            x + (j + i / 2) * 0.17 + 0.14,
            y + i * 0.19 + 0.17,
            z,
            r.pick(['#a8482c', '#8a8d7c', '#b8923a', '#4f6a78']),
            0.8,
            1.1
          );
    else if (k < 0.65)
      (pl(x, y, x + w * 0.8, y + 0.28, z, '#7a5a38'),
        kruh(x + w * 0.25, y + 0.36, 0.14, z + 0.004, '#b07a3c', 6, 0.1),
        kruh(x + w * 0.58, y + 0.36, 0.14, z + 0.004, '#a06a30', 6, 0.1));
    else if (k < 0.8) (pl(x, y + 0.5, x + w, y + 1.1, z, '#b9b09a', 0.9, 1), pl(x + 0.08, y + 0.78, x + w - 0.08, y + 0.9, z + 0.004, '#8a2f24'));
    x += w + r.f(0.1, 0.5);
  }
}
/** Vyplní úsek a..b okny. q = místnost, z(x) = o kolik je tam stěna předsazená. */
function vypln(d: Dum, S: Sloh, K: Stena, f: number, q: Run, a: number, b: number, v: Vyp, zed: Cl, z: (x: number) => number) {
  if (v.t === 'nic' || b - a < 0.7) return;
  const W = b - a,
    R = d.b.ruin,
    pis = (x0: number, y0: number, x1: number, y1: number, st: string) =>
      sviti(d, 0, f, q, x0, f * FH + y0, x1, f * FH + y1, z((x0 + x1) / 2), false, st);
  if (v.t === 'slepe') {
    // slepá okna: místnost okno nemá, ale průčelí drží rytmus
    const n = v.n ?? Math.max(1, Math.round(W / 2.7)),
      w = Math.min(v.w ?? 1.45, W / n - 0.85);
    if (w < 0.5) return;
    K.potom.push(() => {
      for (let i = 0; i < n; i++) {
        const x = a + ((i + 0.5) * W) / n;
        if (K.hrany.some(e => Math.abs(e - x) < w / 2 + 0.2)) continue;
        na(0, 0, z(x), () => {
          pl(x - w / 2, S.okno[0], x + w / 2, S.okno[1], 0.012, dk(zed, 0.8), 0.9, 1.05);
          if (i % 2 === 0) S.znak(x, (S.okno[0] + S.okno[1]) / 2, w * 0.32, 0.02);
          else for (const q of [0.3, 0.5, 0.7]) kos(x, lp(S.okno[0], S.okno[1], q), w * 0.3, 0.24, 0.02, q === 0.5 ? S.oz : S.li);
          S.samb(x - w / 2, S.okno[0], x + w / 2, S.okno[1]);
        });
      }
    });
    return;
  }
  if (v.t === 'male') {
    const n = v.n ?? 1;
    for (let i = 0; i < n; i++) {
      const x = a + ((i + 0.5) * W) / n,
        w = (v.w ?? 0.6) / 2,
        y0 = v.y0 ?? 1.55,
        y1 = v.y1 ?? 2.15;
      if (K.hrany.some(e => Math.abs(e - x) < w + 0.15)) continue;
      K.ot.push([x - w, y0, x + w, y1]);
      K.potom.push(() =>
        na(0, 0, z(x), () => okno(x - w, y0, x + w, y1, r.ch(0.25) ? 'broken' : 'dark', S.ram, TAB.jedno, { par: S.par, klid: true }))
      );
    }
    return;
  }
  const krok = { okno: 2.7, vitrina: 2.5, tov: 3.4, pas: 2.4, mriz: 2.4, luxfer: 99, male: 1, slepe: 1, nic: 1 }[v.t],
    n = v.n ?? Math.max(1, Math.round(W / krok)),
    pw = W / n,
    [y0, y1] = [
      v.y0 ?? { okno: S.okno[0], vitrina: 0.34, tov: 0.5, pas: 0.85, mriz: 1.2, luxfer: 0 }[v.t as 'okno'],
      v.y1 ?? { okno: S.okno[1], vitrina: 2.52, tov: 2.6, pas: 2.3, mriz: 2.1, luxfer: FH }[v.t as 'okno']
    ],
    w = Math.min(
      v.w ?? { okno: Math.min(1.55, pw - 0.85), vitrina: pw - 0.24, tov: pw - 0.7, pas: pw - 0.07, mriz: 0.95, luxfer: 2.2 }[v.t as 'okno'],
      pw - 0.06
    );
  if (w < 0.45) return;
  for (let i = 0; i < n; i++) {
    const xm = a + (i + 0.5) * pw,
      x0 = xm - w / 2,
      x1 = xm + w / 2,
      zz = z(xm);
    if (K.hrany.some(e => e > x0 - 0.2 && e < x1 + 0.2)) continue;
    let st = stavOkna(R);
    if (v.t === 'mriz' && st === 'boards' && r.ch(0.5)) st = 'dark';
    K.ot.push([x0, y0, x1, y1]);
    pis(
      x0 + (v.t === 'luxfer' ? 0.1 : 0),
      y0 + (v.t === 'luxfer' ? 0.4 : 0),
      x1 - (v.t === 'luxfer' ? 0.1 : 0),
      y1 - (v.t === 'luxfer' ? 0.4 : 0),
      st
    );
    K.potom.push(() =>
      na(0, 0, zz, () => {
        if (v.t === 'okno' || v.t === 'mriz') {
          const o = v.obl === undefined ? S.obl : (v.obl ?? undefined);
          okno(x0, y0, x1, y1, st, S.ram, TAB[v.tab ?? (v.t === 'mriz' ? 'jedno' : w < 1 ? 'kriz' : S.tab)], {
            zed,
            par: S.par,
            strop: FH,
            klid: v.t === 'mriz'
          });
          if (v.t === 'mriz') {
            for (let k = 0; k < 4; k++)
              pl(lp(x0, x1, (k + 0.5) / 4) - 0.03, y0 - 0.02, lp(x0, x1, (k + 0.5) / 4) + 0.03, y1 + 0.02, 0.03, '#2a2725', 0.9, 1.1);
            for (const y of [lp(y0, y1, 0.3), lp(y0, y1, 0.72)]) pl(x0 - 0.05, y - 0.025, x1 + 0.05, y + 0.025, 0.036, '#2a2725');
          }
          if (v.holy || v.t === 'mriz') return;
          if (o !== undefined) {
            const A = oblouk(w, y1 - y0, o, 6);
            cipy(xm, y0, y1 + 0.01, A, 0.004, zed);
            lemO(xm, y0, A, 0.15, 0.05, S.li, 0.05);
          }
          S.samb(x0, y0, x1, y1);
          if (S.okn && pw - w > 0.75) okenice(x0, y0, x1, y1, S.okn[0], S.okn[1], Math.min(0.48, (pw - w) / 2 - 0.1), 0.15);
        } else if (v.t === 'vitrina') {
          okno(x0, y0, x1, y1, st === 'curtain' ? 'dark' : st, S.ram, TAB.vitr, { d: 0.24, zed, par: S.li, strop: FH, klid: true, f: 0.07 });
          if (st === 'dark') zbozi(x0 + 0.1, x1 - 0.1, y0 + 0.07, -0.21);
        } else if (v.t === 'tov') tovOkno(x0, y0, x1, y1, st, S);
        else if (v.t === 'pas') {
          okno(x0, y0, x1, y1, st, S.ram, TAB.dvoj, { zed, par: null, klid: true, strop: FH });
        } else {
          pl(x0, y0, x1, y1, -0.17, st === 'broken' || st === 'burnt' ? '#0b0d0f' : '#4a6b74', 0.7, 1.35, 0.1, -0.8);
          const nx = 6,
            ny = 5;
          for (let k = 0; k <= nx; k++) pl(lp(x0, x1, k / nx) - 0.045, y0, lp(x0, x1, k / nx) + 0.045, y1, -0.04, '#a9b3ae', 0.85);
          for (let k = 0; k < ny; k++) pl(x0, lp(y0, y1, k / ny) - 0.045, x1, lp(y0, y1, k / ny) + 0.045, -0.035, '#a9b3ae', 0.85);
        }
      })
    );
  }
}
/** Tovární okno: ocelová mřížka tabulek, část vytlučená nebo zalepená. */
function tovOkno(x0: number, y0: number, x1: number, y1: number, st: string, S: Sloh, d = 0.17) {
  const w = x1 - x0,
    h = y1 - y0,
    nx = Math.max(2, Math.round(w / 0.48)),
    ny = Math.max(2, Math.round(h / 0.52)),
    os = '#4a453c',
    zle = st === 'broken' || st === 'burnt';
  if (vs > 0) {
    q4(g, [x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], os, dk(os, 0.6), dk(os, 0.5), os);
    q4(g, [x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], '#1e1d1a');
  } else q4(g, [x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], dk(os, 0.6), os, os, dk(os, 0.5));
  kb(x0 - 0.08, y0 - 0.1, x1 + 0.08, y0, -d, 0.1, S.par, { k: 0.8 });
  if (st === 'boards') {
    pl(x0, y0, x1, y1, -d, '#0c0b0a');
    const n = Math.max(2, Math.round(w / 0.9));
    for (let i = 0; i < n; i++)
      if (r.ch(0.85))
        pl(
          lp(x0, x1, i / n) + 0.02,
          y0 - 0.03,
          lp(x0, x1, (i + 1) / n) - 0.02,
          y0 + h * r.f(0.75, 1.02),
          0.02,
          od(r.pick(['#7d7a70', '#6d4a34', '#8a6a48', '#5f665c']), 0.15),
          0.8,
          1.05
        );
    return;
  }
  pl(x0, y0, x1, y1, -d, zle ? '#0a0b0c' : '#22303a', 0.7, 1.7, 0.08, zle ? 0 : -0.9);
  const k = Math.round(nx * ny * (zle ? 0.4 : 0.28));
  for (let i = 0; i < k; i++) {
    const a = r.int(0, nx - 1),
      b = r.int(0, ny - 1),
      c = zle ? '#33454f' : r.pick(['#0a0b0c', '#3f5560', '#4f6670', '#6d6250', '#2c3c46']);
    pl(
      lp(x0, x1, a / nx),
      lp(y0, y1, b / ny),
      lp(x0, x1, (a + 1) / nx),
      lp(y0, y1, (b + 1) / ny),
      -d + 0.01,
      c,
      0.8,
      1.2,
      0.1,
      c === '#0a0b0c' || c === '#6d6250' ? 0 : -0.8
    );
  }
  for (let i = 0; i <= nx; i++)
    pl(lp(x0, x1, i / nx) - (i % 3 ? 0.022 : 0.04), y0, lp(x0, x1, i / nx) + (i % 3 ? 0.022 : 0.04), y1, -d + 0.025, S.ram, 0.85);
  for (let i = 0; i <= ny; i++) pl(x0, lp(y0, y1, i / ny) - 0.022, x1, lp(y0, y1, i / ny) + 0.022, -d + 0.03, S.ram, 0.85);
}

// ═════════════ kvádr budovy ═════════════
interface BL {
  /** čím vyplnit místnost q v patře f; w = šířka úseku */ kde?: (q: Run, f: number, w: number) => Vyp | undefined;
  /** barva pole stěny */ zed?: (f: number, i: number, q: Run) => Cl;
  mat?: Mat;
  c?: Cl;
  /** předsazené části: od, do, vyložení */ riz?: [number, number, number][];
  /** barva předsazené části */ rizC?: Cl;
  /** vlastní vchod; null = nechat holý otvor */ vchod?: ((cx: number) => void) | null;
  /** volno po stranách vchodu */ okraj?: number;
  /** výška stěn, když je vyšší než patra */ H?: number;
  /** úseky patra bez oken podle místností */ mimo?: (f: number) => [number, number][];
  /** vlastní otvory patra */ navic?: (f: number, K: Stena, R: Run[]) => void;
  /** doplňky patra v rovině průčelí */ patro?: (f: number, R: Run[]) => void;
  /** osy oken na štítu (0..1), prázdné = slepý štít */ okS?: number[];
  okSv?: Vyp;
  /** od kterého patra má štít okna */ okS0?: number;
  /** kreslí na hotový štít */ stit?: (W: number, H: number) => void;
  sokl?: boolean | number;
}
/** Kreslí se právě zadní průčelí (zady.ts). `od` = kolikátým vrcholem začíná. */
let zadkem: { od: number } | null = null;
class Dost extends Error {}
/** Odvrácená strana veřejné budovy stejným slohem jako líc: jen zdi a okna. `b` už je dům otočený o půl kruhu; null = tenhle druh zezadu stavět neumí. */
export function zadekVerejne(b: Bld, cold: boolean): (Skorapka & { od: number }) | null {
  const d = zacni(b, cold),
    Z = (zadkem = { od: 0 });
  try {
    (KDO[b.kind] ?? obecna)(d, sloh(b));
  } catch (e) {
    // dům, který v zadní řadě nenašel, co ke stavbě potřebuje, zůstane zezadu hladký
    return e instanceof Dost ? { g, wins: d.wins, doors: [], od: Z.od } : null;
  } finally {
    zadkem = null;
  }
  return null;
}
/** Zezadu nemá budova výklady, portály ani nápisy, jen obyčejná okna. */
const bezParady = (o: BL): BL => ({
  ...o,
  riz: undefined,
  vchod: null,
  mimo: undefined,
  navic: undefined,
  patro: undefined,
  stit: undefined,
  kde:
    o.kde &&
    ((q, f, w) => {
      const v = o.kde!(q, f, w);
      return v && (v.t === 'okno' || v.t === 'male' || v.t === 'tov') ? v : ({ t: hasWindow(q.type) ? 'okno' : 'nic' } as Vyp);
    })
});
/** Postaví zdi, okna a vchod; střechu si dělá každá budova sama. */
function blok(d: Dum, S: Sloh, o: BL = {}) {
  if (zadkem) {
    zadkem.od = g.nor.length / 3;
    o = bezParady(o);
  }
  const { b } = d,
    D = b.D,
    L = b.L,
    N = b.floors,
    H = o.H ?? N * FH,
    mat = o.mat ?? S.mat,
    c0 = o.c ?? S.c,
    cx = entU(patro(b, 0, 0)),
    riz = (o.riz ?? []).slice().sort((p, q) => p[0] - q[0]),
    z = (x: number) => riz.find(q => x > q[0] && x < q[1])?.[2] ?? 0,
    okraj = o.okraj ?? 2.1,
    hS = o.sokl === false ? 0 : typeof o.sokl === 'number' ? o.sokl : 0.5;
  d.doors.push({ sec: 0, u: cx });
  for (let f = 0; f < N; f++) {
    g.push().t(0, f * FH, D);
    const R = runs(patro(b, 0, f), 'F'),
      K: Stena = { ot: [], potom: [], hrany: riz.flatMap(q => [q[0], q[1]]) },
      mimo = o.mimo?.(f) ?? [],
      useky = (a: number, e: number): [number, number][] =>
        mimo.reduce(
          (U, [p, q]) =>
            U.flatMap(([a, e]): [number, number][] =>
              q <= a || p >= e
                ? [[a, e]]
                : (
                    [
                      [a, p],
                      [q, e]
                    ] as [number, number][]
                  ).filter(u => u[1] - u[0] > 1.1)
            ),
          [[a, e]] as [number, number][]
        ),
      C1 = R.map((q, i) => (o.rizC !== undefined && z((q.a + q.b) / 2) ? o.rizC : (o.zed?.(f, i, q) ?? c0))),
      vrch = f === N - 1 ? H - f * FH : FH;
    if (!f && !zadkem) K.ot.push([cx - 1.05, 0, cx + 1.05, 2.3]);
    R.forEach((q, i) => {
      const v = (w: number) => o.kde?.(q, f, w) ?? ({ t: hasWindow(q.type) ? 'okno' : 'male' } as Vyp);
      if (!f && !zadkem && cx > q.a && cx < q.b) {
        if (hasWindow(q.type) || o.kde)
          for (const [a, e] of [
            [q.a, cx - okraj],
            [cx + okraj, q.b]
          ])
            if (e - a > 1.1) for (const u of useky(a, e)) vypln(d, S, K, f, q, u[0], u[1], v(u[1] - u[0]), C1[i], z);
        return;
      }
      if (b.ruin > 0.35 && f > 0 && !z((q.a + q.b) / 2) && r.ch((b.ruin - 0.25) * 0.16)) {
        K.ot.push([q.a, 0, q.b, FH]);
        K.potom.push(() => {
          hole(g, r, q.a, 0, q.b, FH);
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
                dk(C1[i], r.f(0.6, 0.85))
              );
        });
        return;
      }
      for (const u of useky(q.a, q.b)) vypln(d, S, K, f, q, u[0], u[1], v(u[1] - u[0]), C1[i], z);
    });
    o.navic?.(f, K, R);
    // zdi po polích: řeže se na krajích rizalitů a tam, kde se mění barva
    const X = [...new Set([0, L, ...riz.flatMap(q => [q[0], q[1]]), ...R.filter((q, i) => i && C1[i] !== C1[i - 1]).map(q => q.a)])].sort(
      (p, q) => p - q
    );
    for (let i = 0; i < X.length - 1; i++) {
      const xm = (X[i] + X[i + 1]) / 2,
        c =
          C1[
            Math.max(
              0,
              R.findIndex(q => xm < q.b)
            )
          ];
      na(0, 0, z(xm), () =>
        zdivo(
          mat,
          X[i],
          X[i + 1],
          0,
          vrch,
          K.ot
            .filter(o => o[2] > X[i] + 0.01 && o[0] < X[i + 1] - 0.01)
            .map(([a, y, e, h]): Otvor => [Math.max(a, X[i]), y, Math.min(e, X[i + 1]), h]),
          c,
          S.m
        )
      );
      const q = vs > 0 ? X[i + 1] : X[i],
        z1 = z(xm),
        z2 = z(q + vs * 0.01);
      if (z1 > z2 + 0.01) bok(q, 0, vrch, z2, z1, c);
    }
    o.patro?.(f, R);
    K.potom.forEach(q => q());
    if (!f) {
      if (hS) {
        const vol = [zadkem ? [L + 0.3, L] : [cx - 1.05, cx + 1.05]];
        for (const [a, e] of [
          [0, vol[0][0] - 0.3],
          [vol[0][1] + 0.3, L]
        ]) {
          let p = a;
          for (const t of [...riz.flatMap(q => [q[0], q[1]]).filter(t => t > a + 0.05 && t < e - 0.05), e]) {
            kb(p, 0, t, hS, z((p + t) / 2), z((p + t) / 2) + 0.09, S.sokl, { k: 0.75, s: false });
            p = t;
          }
        }
      }
      if (b.y0 && !zadkem) schody(cx, 1.25, b.y0, 1.75, '#8b8778');
      if (o.vchod !== null) na(0, 0, z(cx), () => (o.vchod ? o.vchod(cx) : VCHOD[S.vchod](cx, { ...S.vo, no: b.no, s: 0 })));
    }
    g.pop();
  }
  // štít
  naStit(vs > 0 ? L : 0, 0, D, () => {
    const K = o.okS ?? [0.27, 0.73],
      v = o.okSv ?? { t: 'okno' },
      w = (v.w ?? 1.4) / 2,
      [y0, y1] = [v.y0 ?? S.okno[0], v.y1 ?? S.okno[1]];
    for (let f = 0; f < N; f++) {
      const ot: Otvor[] = f >= (o.okS0 ?? 0) ? K.map(k => [D * k - w, f * FH + y0, D * k + w, f * FH + y1]) : [],
        c = o.zed?.(f, 0, { type: 'chodba' } as Run) ?? c0;
      zdivo(mat, 0, D, f * FH, f === N - 1 ? H : (f + 1) * FH, ot, c, S.m * 1.08);
      for (const q of ot) {
        if (v.t === 'tov') {
          tovOkno(...q, stavOkna(b.ruin), S);
          continue;
        }
        okno(...q, stavOkna(b.ruin), S.ram, TAB[v.tab ?? (2 * w < 1 ? 'kriz' : S.tab)], { par: S.par, klid: true, zed: c });
        if (S.obl !== undefined && v.obl !== null) {
          const A = oblouk(2 * w, y1 - y0, S.obl, 6);
          cipy((q[0] + q[2]) / 2, q[1], q[3] + 0.01, A, 0.004, c);
          lemO((q[0] + q[2]) / 2, q[1], A, 0.15, 0.05, S.li, 0.05);
        }
        S.samb(...q);
        if (S.okn) okenice(...q, S.okn[0], S.okn[1], 0.42, 0.15);
      }
    }
    if (hS) kb(0, 0, D, hS, 0, 0.09, S.sokl, { k: 0.75, s: false });
    o.stit?.(D, H);
    if (b.ruin > 0.25 && r.ch(b.ruin)) oprys(D * r.f(0.2, 0.8), r.f(0.8, H - 1), r.f(0.9, 2), r.f(0.5, 1.3));
    if (b.ruin > 0.3) strely(D * r.f(0.3, 0.7), r.f(1.2, H * 0.7), 2.4, 1.2, 7);
  });
  if (zadkem) throw new Dost();
  // zadní strany jen kvůli stínům
  const cz = dk(c0, 0.75);
  q4(g, [L, 0, 0], [0, 0, 0], [0, H, 0], [L, H, 0], cz);
  vs > 0 ? q4(g, [0, 0, 0], [0, 0, D], [0, H, D], [0, H, 0], cz) : q4(g, [L, 0, D], [L, 0, 0], [L, H, 0], [L, H, D], cz);
  for (const [a, e, v] of riz) q4(g, [a, H, D + v], [e, H, D + v], [e, H, D], [a, H, D], S.li);
  if (b.ruin > 0.25)
    na(0, 0, D, () => {
      for (let i = 0; i < b.ruin * 6; i++)
        r.ch(0.5) ? oprys(r.f(1, L - 1), r.f(0.4, H - 0.8), r.f(0.7, 1.8), r.f(0.4, 1)) : strely(r.f(1, L - 1), r.f(0.8, H - 0.5), 1.8, 1, 5);
    });
  kuly(d);
  return { H, cx, L, D };
}

// ═════════════ střecha ═════════════
interface KO2 {
  nad?: 'sedlo' | 'valba' | 'plocha';
  /** výška hřebene nad zdí */ h?: number;
  pr?: number;
  /** znamení ve štítu */ znak?: boolean;
  plo?: Partial<PLO>;
  kon?: [boolean, boolean];
  c?: Cl;
}
/** Otočí stavbu o čtvrt kruhu: f kreslí dům délky L podél hloubky (hřeben míří na diváka) a hloubky W. */
function otocene(x0: number, x1: number, z0: number, z1: number, f: (L: number, W: number) => void) {
  const v = vs;
  g.push();
  v > 0 ? g.t(x0, 0, z1).ry(PI / 2) : g.t(x1, 0, z0).ry(-PI / 2);
  vs = -v;
  f(z1 - z0, x1 - x0);
  vs = v;
  g.pop();
}
/** Střecha nad obdélníkem podle kraje; vrátí sklon (0 u ploché) a výšku hřebene. */
function krov(S: Sloh, x0: number, x1: number, z0: number, z1: number, H: number, o: KO2 = {}): { T: number; h: number } {
  const n = o.nad ?? S.nad;
  if (n !== 'plocha' && x1 - x0 < z1 - z0 - 0.3) {
    // hloubka je větší než délka: hřeben dozadu
    let q = { T: 0, h: 0 };
    otocene(x0, x1, z0, z1, (L, W) => (q = krov(S, 0, L, 0, W, H, o)));
    return q;
  }
  const h = o.h ?? S.sk * ((z1 - z0) / 2);
  if (n === 'plocha') {
    plocha(x0, x1, z0, z1, H, { ...S.plo, ...o.plo, kon: o.kon });
    return { T: 0, h: 0 };
  }
  const K: SO = { ...S.kr, pr: o.pr ?? 0.5, ps: 0.4, prk: S.prk, kraj: S.kraj, m: S.kr.m ?? 1.1 };
  if (n === 'valba') return { T: valba(x0, x1, z0, z1, H + 0.05, h, K), h };
  naStit(vs > 0 ? x1 : x0, z0, z1, () => {
    const W = z1 - z0;
    trojstit(S.mat === 'srub' ? 'desky' : S.mat, 0, W, H, h, o.c ?? S.c, S.m * 1.08);
    if (o.znak !== false && h > 2) S.znak(W / 2, H + h * 0.4, Math.min(1.1, h * 0.26), 0.05);
  });
  return { T: sedlo(x0, x1, z0, z1, H + 0.05, h, K), h };
}
/** Co na střechách kraje bývá: x, y, z. */
const KRAMY: Record<string, (S: Sloh) => ((x: number, y: number, z: number) => void)[]> = {
  sever: S => [(x, y, z) => vetrak(x, y, z, S.c2), (x, y, z) => velkyTalir(x, y, z, 1), kramy, hlidka],
  stred: () => [(x, y, z) => vetrak(x, y, z, '#9b978c'), kramy, hlidka, (x, y, z) => holubnik(x, y, z, '#6d7a66')],
  povolzi: () => [(x, y, z) => holubnik(x, y, z, '#4c7060'), kramy],
  ural: S => [(x, y, z) => (vetrak(x, y, z, S.c), hlavice(x + 1.4, y, z, 1.6, '#7a4a30')), (x, y, z) => nadrz(x, y, z, 0.95, 1.5, '#7a4a30'), kramy],
  zsibir: () => [(x, y, z) => vetrak(x, y, z, '#a9adab'), (x, y, z) => velkyTalir(x, y, z, 1.1), kramy],
  vsibir: () => [(x, y, z) => holubnik(x, y, z, '#7a5c3e'), kramy],
  jakut: S => [(x, y, z) => vetrak(x, y, z, S.c2), rybarna2, kramy],
  dalny: () => [(x, y, z) => vetrak(x, y, z, '#4f8fae'), rybarna2, (x, y, z) => susak(x, y, z, 4.4, 0.5 * vs)],
  jih: S => [(x, y, z) => pergola(x, y, z, 4, 2.6), (x, y, z) => susak(x, y, z, 4), kramy],
  ukraj: () => [(x, y, z) => holubnik(x, y, z, '#5a7fa0'), (x, y, z) => susak(x, y, z, 4), (x, y, z) => sklenik(x, y, z)],
  pobalti: () => [(x, y, z) => holubnik(x, y, z, '#5a6a5c'), kramy],
  kavkaz: () => [(x, y, z) => pergola(x, y, z, 3.8, 2.6), (x, y, z) => susak(x, y, z, 4), kramy],
  kazach: () => [(x, y, z) => nadrz(x, y, z, 1, 1.5, '#a59c86', { pas: '#23898a' }), (x, y, z) => velkyTalir(x, y, z, 1.2), kramy],
  asie: () => [(x, y, z) => topcan(x, y, z, '#7a2f3a'), (x, y, z) => susak(x, y, z, 4), (x, y, z) => nadrz(x, y, z, 0.8, 1.2, '#8d8a80')]
};
/** Sušák na ryby. */
function rybarna2(x: number, y: number, z: number) {
  for (const s of [-1, 1])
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
/** Proražená díra v šikmé ploše: střed o, jednotkové směry u a v v rovině (u × v míří ven). */
function diraV(o: V3, u: V3, v: V3, R: number, lem: Cl) {
  const n = 9,
    N: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    B = (a: number, q: number, h: number): V3 => [0, 1, 2].map(k => o[k] + u[k] * Math.cos(a) * q + v[k] * Math.sin(a) * q + N[k] * h) as V3,
    q = Array.from({ length: n }, () => R * r.f(0.62, 1.05)),
    A = (i: number) => ((i % n) / n) * TAU;
  for (let i = 0; i < n; i++)
    q4(
      g,
      B(A(i), q[i] + 0.2, 0.03),
      B(A(i + 1), q[(i + 1) % n] + 0.2, 0.03),
      B(A(i + 1), q[(i + 1) % n], 0.07),
      B(A(i), q[i], 0.07),
      dk(lem, 0.7),
      undefined,
      lem
    );
  bezSnehu(() => {
    for (let i = 0; i < n; i++) t3(g, B(0, 0, 0.08), B(A(i), q[i], 0.08), B(A(i + 1), q[(i + 1) % n], 0.08), '#070809', '#141210', '#141210', 0, 0);
    for (const k of [-0.45, 0.35])
      q4(
        g,
        B(-PI / 2 + k, R * 0.85, 0.09),
        B(-PI / 2 + k + 0.12, R * 0.85, 0.09),
        B(PI / 2 - k, R * 0.8, 0.09),
        B(PI / 2 - k + 0.12, R * 0.8, 0.09),
        '#54402c'
      );
  });
}
/** Propadlý strop na ploché střeše: černá díra, tloušťka panelu na odvrácené straně, trámy a suť. */
function propad(x: number, z: number, y: number, R: number) {
  const n = 11,
    P = Array.from({ length: n }, (_, i): V2 => {
      const a = -(i / n) * TAU,
        q = R * r.f(0.68, 1.05);
      return [x + Math.cos(a) * q * 1.15, z + Math.sin(a) * q * 0.85];
    }),
    ven = P.map(([a, b]): V2 => {
      const k = 1 + r.f(0.12, 0.42) / Math.hypot(a - x, b - z);
      return [x + (a - x) * k, z + (b - z) * k];
    }),
    T = 0.42;
  P.forEach((p, i) => {
    const q = P[(i + 1) % n],
      a = ven[i],
      b = ven[(i + 1) % n];
    q4(g, [a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], [q[0], y + 0.05, q[1]], [p[0], y + 0.05, p[1]], '#6f6a60', undefined, '#a59e90');
  });
  bezSnehu(() => {
    P.forEach((p, i) => {
      const q = P[(i + 1) % n];
      t3(g, [x, y + 0.055, z], [p[0], y + 0.055, p[1]], [q[0], y + 0.055, q[1]], '#070809', '#121110', '#121110', 0, 0);
    });
    P.forEach((p, i) => {
      const q = P[(i + 1) % n],
        k = (u: V2): V3 => [u[0] + vs * T * 0.7, y + 0.06, u[1] + T * 0.7];
      if (((p[0] + q[0]) / 2 - x) * vs + (p[1] + q[1]) / 2 - z < -0.15 * R)
        q4(g, [p[0], y + 0.06, p[1]], [q[0], y + 0.06, q[1]], k(q), k(p), '#8d8576', undefined, '#4c473e');
    });
    for (const [u, w, c] of [
      [-0.42, 1.1, '#6a4c30'],
      [0.12, 0.5, '#7a5a3a'],
      [0.52, 1, '#5a4028']
    ] as const) {
      const a = x + u * R,
        l = R * 0.82 * Math.sqrt(1 - u * u),
        k = r.f(-0.16, 0.16);
      q4(
        g,
        [a - 0.09 + k, y + 0.075, z - l + 2 * l * w],
        [a + 0.09 + k, y + 0.075, z - l + 2 * l * w],
        [a + 0.09, y + 0.075, z - l],
        [a - 0.09, y + 0.075, z - l],
        c
      );
    }
  });
  for (let i = 0; i < 6; i++) {
    const a = r.f(0, TAU),
      q = R * r.f(1.2, 1.5),
      w = r.f(0.16, 0.36);
    na(
      x + Math.cos(a) * q,
      y,
      z + Math.sin(a) * q * 0.8,
      () => kr(-w, 0, w, r.f(0.12, 0.34), -w * 0.7, w * 0.7, r.pick(['#8d8576', '#7a4534', '#9a9284'])),
      r.f(0, 3)
    );
  }
}
/** Rozestaví po střeše větráky, antény, komíny a věci kraje; volno = kam se nesmí. */
function vybav(
  d: Dum,
  S: Sloh,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
  o: { n?: number; anten?: number; kom?: number; volno?: [number, number][]; kour?: number } = {}
) {
  const st = d.b.styl ?? 'sever',
    L = KRAMY[st](S),
    volno = [...(o.volno ?? [])],
    misto = (w: number): number | null => {
      for (let i = 0; i < 9; i++) {
        const x = r.f(x0 + w, x1 - w);
        if (volno.every(([a, b]) => x + w < a || x - w > b)) return (volno.push([x - w, x + w]), x);
      }
      return null;
    },
    zz = () => r.f(lp(z0, z1, 0.32), lp(z0, z1, 0.7));
  for (let i = 0; i < (zkaza > 0.82 ? 2 : zkaza > 0.55 ? 1 : 0); i++) {
    let R = Math.min(r.f(2, 2.9), (z1 - z0) * 0.3),
      x = misto(R * 1.25);
    if (x === null) x = misto((R *= 0.62) * 1.25);
    if (x !== null) propad(x, r.f(lp(z0, z1, 0.42), lp(z0, z1, 0.62)), y + 0.06, R);
  }
  for (let i = 0; i < (o.kom ?? 1); i++) {
    const x = misto(0.6);
    if (x !== null) komin(x, y, lp(z0, z1, 0.28), r.f(1.3, 2.2), S.komin, { w: 0.9, d: 0.7, hlava: S.li, kour: r.ch(o.kour ?? 0.3) ? 0.9 : 0 });
  }
  for (let i = 0; i < (o.n ?? 2); i++) {
    const x = misto(2);
    if (x !== null) r.pick(L)(x, y + 0.05, zz());
  }
  for (let i = 0; i < (o.anten ?? 1); i++) antena(r.f(x0 + 1, x1 - 1), y + 0.05, zz(), r.f(2, 3.6));
  for (let i = 0; i < 2; i++) hlavice(r.f(x0 + 1, x1 - 1), y + 0.05, zz(), r.f(0.6, 1.1));
}

// ═════════════ sloupořadí ═════════════
/** Sloup od y0 do y1 v hloubce z, tloušťka w; tvar podle kraje. */
function sloup(S: Sloh, x: number, y0: number, y1: number, z: number, w: number, c: Cl = S.li, typ = S.sl) {
  const h = y1 - y0,
    R = w / 2;
  if (typ === 'beton') {
    // betonové žebro, nahoru se rozšiřuje a předklání
    const a = R * 0.62,
      b = R * 1.25,
      z0 = z + R * 0.5,
      z1 = z + R * 1.5,
      c1 = dk(c, 0.78);
    q4(g, [x - a, y0, z0], [x + a, y0, z0], [x + b, y1, z1], [x - b, y1, z1], c1, undefined, c);
    vs > 0
      ? q4(g, [x + a, y0, z0], [x + a, y0, z - R], [x + b, y1, z - R], [x + b, y1, z1], dk(c1, 0.8), undefined, dk(c, 0.8))
      : q4(g, [x - a, y0, z - R], [x - a, y0, z0], [x - b, y1, z1], [x - b, y1, z - R], dk(c1, 0.8), undefined, dk(c, 0.8));
    vs > 0 ? q4(g, [x - b, y1, z - R], [x - a, y0, z - R], [x - a, y0, z0], [x - b, y1, z1], dk(c, 0.6)) : 0;
    return;
  }
  if (typ === 'ocel') {
    for (const s of [-1, 1]) kr(x + s * R * 0.8 - R * 0.16, y0, x + s * R * 0.8 + R * 0.16, y1, z - R, z + R, c);
    kr(x - R * 0.7, y0, x + R * 0.7, y1, z - R * 0.2, z + R * 0.2, dk(c, 0.7));
    kr(x - R * 1.3, y0, x + R * 1.3, y0 + 0.16, z - R * 1.3, z + R * 1.3, dk(c, 0.8));
    kr(x - R * 1.4, y1 - 0.18, x + R * 1.4, y1, z - R * 1.2, z + R * 1.2, c);
    return;
  }
  if (typ === 'drevo') {
    kr(x - R * 1.15, y0, x + R * 1.15, y0 + h * 0.1, z - R * 1.15, z + R * 1.15, dk(c, 0.75));
    g.push().t(x, y0 + h * 0.1, z);
    g.lathe(
      [
        [R * 0.8, 0],
        [R * 1.12, h * 0.1],
        [R * 0.7, h * 0.26],
        [R * 0.86, h * 0.32],
        [R * 0.62, h * 0.4],
        [R * 0.58, h * 0.7]
      ],
      hx(c),
      { seg: 7 }
    );
    g.pop();
    kr(x - R * 1.1, y0 + h * 0.8, x + R * 1.1, y0 + h * 0.86, z - R * 1.1, z + R * 1.1, c);
    kr(x - R * 0.75, y0 + h * 0.86, x + R * 0.75, y1, z - R * 0.75, z + R * 0.75, c);
    return;
  }
  if (typ === 'pilir') {
    kr(x - R * 1.2, y0, x + R * 1.2, y0 + Math.min(0.5, h * 0.12), z - R * 1.2, z + R * 1.2, dk(c, 0.8));
    kr(x - R, y0 + Math.min(0.5, h * 0.12), x + R, y1 - 0.24, z - R, z + R, c);
    kr(x - R * 1.25, y1 - 0.24, x + R * 1.25, y1, z - R * 1.25, z + R * 1.25, c, dk(c, 1.08));
    return;
  }
  kr(x - R * 1.3, y0, x + R * 1.3, y0 + 0.24, z - R * 1.3, z + R * 1.3, dk(c, 0.85));
  // dřík s náznakem žlábků, otočený ke kameře
  const n = 7,
    A = (i: number) => PI * 1.06 - (i / n) * PI * 1.12 - (vs > 0 ? 0 : -0.06);
  for (let i = 0; i < n; i++) {
    const a = A(i),
      b = A(i + 1),
      k = dk(c, i % 2 ? 0.9 : 1.04);
    q4(
      g,
      [x + Math.cos(a) * R, y0 + 0.24, z + Math.sin(a) * R],
      [x + Math.cos(b) * R, y0 + 0.24, z + Math.sin(b) * R],
      [x + Math.cos(b) * R * 0.86, y1 - 0.36, z + Math.sin(b) * R * 0.86],
      [x + Math.cos(a) * R * 0.86, y1 - 0.36, z + Math.sin(a) * R * 0.86],
      dk(k, 0.86),
      undefined,
      k
    );
  }
  kr(x - R * 0.98, y1 - 0.36, x + R * 0.98, y1 - 0.2, z - R * 0.98, z + R * 0.98, dk(c, 0.92));
  kr(x - R * 1.3, y1 - 0.2, x + R * 1.3, y1, z - R * 1.3, z + R * 1.3, c, dk(c, 1.08));
}
/** Řada sloupů; kraje s oblouky mezi ně vloží oblouky až k trámu. */
function sloupy(S: Sloh, X: number[], y0: number, y1: number, z: number, w: number, o: { ob?: boolean; c?: Cl; zed?: Cl; typ?: Sloh['sl'] } = {}) {
  const ob = o.ob !== false && S.ob !== undefined,
    c = o.c ?? S.li,
    R = w / 2;
  let yp = y1;
  if (ob && X.length > 1) {
    const s = X[1] - X[0] - w,
      q = S.ob!,
      // paty oblouků tak vysoko, aby pod nimi zbylo na chůzi
      vys = Math.min(q > 0 ? s * Math.sqrt(0.25 + q) : s / 2, (y1 - y0) * 0.42);
    yp = y1 - vys - 0.12;
    for (let i = 0; i < X.length - 1; i++) {
      const a = X[i] + R,
        b = X[i + 1] - R,
        xm = (a + b) / 2,
        W = b - a,
        pl2 = (q > 0 ? W * Math.sqrt(0.25 + q) : W / 2) > vys + 0.02,
        A = oblouk(W, vys, pl2 ? -Math.min(0.5, vys / W) : q, 8);
      na(0, 0, z + R * 0.9, () => {
        cipy(xm, yp, y1, A, 0, o.zed ?? c);
        lemO(xm, yp, A, 0.15, 0.04, c, 0.04);
      });
      // spodní líc oblouku
      for (let k = 0; k < A.length - 1; k++)
        q4(
          g,
          [xm + A[k][0], yp + A[k][1], z - R * 0.9],
          [xm + A[k + 1][0], yp + A[k + 1][1], z - R * 0.9],
          [xm + A[k + 1][0], yp + A[k + 1][1], z + R * 0.9],
          [xm + A[k][0], yp + A[k][1], z + R * 0.9],
          dk(c, 0.5)
        );
    }
  }
  for (const x of X) {
    sloup(S, x, y0, ob ? yp : y1, z, w, c, o.typ ?? S.sl);
    if (ob) kr(x - R, yp, x + R, y1, z - R * 0.9, z + R * 0.9, o.zed ?? c);
  }
}
const rozsir = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => lp(a, b, i / (n - 1)));
/** Lampa na zdi: svítí pořád, ať je vchod vidět i v noci. */
function lampa(x: number, y: number, z: number, c: Cl = '#ffb45a', e = 1) {
  trub(
    [
      [x, y + 0.28, z],
      [x, y + 0.34, z + 0.26],
      [x, y + 0.2, z + 0.36]
    ],
    0.03,
    '#2a2723',
    3
  );
  g.at(x, y + 0.06, z + 0.36, g => g.sph(0.13, hx(dk(c, 0.4)), { seg: 6, e: e / 0.4 }));
}
/** Bedny, sudy a pytle u zdi. */
function hromada(x: number, z: number, n: number, kolem = 1) {
  for (let i = 0; i < n; i++) {
    const X = x + r.f(-kolem, kolem),
      Z = z + r.f(-0.25, 0.25),
      k = r();
    if (k < 0.55) {
      const w = r.f(0.35, 0.6),
        h = r.f(0.4, 0.7);
      kr(X - w, 0, X + w, h, Z - 0.35, Z + 0.35, od('#6d5638', 0.2), '#80663f');
      if (r.ch(0.4)) kr(X - w * 0.7, h, X + w * 0.6, h + 0.42, Z - 0.28, Z + 0.28, od('#7a6244', 0.2), '#8a7048');
    } else g.at(X, 0, Z, g => g.cyl(0.29, 0.29, 0.86, hx(od(r.pick(['#4d6a78', '#7a4a30', '#5d6a48']), 0.15)), { seg: 8, top: '#22282a' }));
  }
}

// ═════════════ věže a čelní štíty ═════════════
/** Rotační plocha s barvou podle bodu; P = [poloměr, výška] v poměru k R a h. */
function bane(x: number, z: number, y: number, R: number, h: number, P: V2[], c: (u: number, v: number) => Cl, n = 14, e = -0.25) {
  const m = P.length - 1;
  patch(
    g,
    n,
    m,
    (u, v) => {
      const [q, t] = P[Math.round(v * m)],
        a = -u * TAU;
      return [x + Math.cos(a) * R * q, y + h * t, z + Math.sin(a) * R * q];
    },
    (_, u, v) => C(c(u, v)),
    { wrap: true, e, j: 0.05 }
  );
}
/** Jako bane, ale po ostrých klínech: c = barva klínu, tw = o kolik otáčky se klíny stočí. */
function klinova(x: number, z: number, y: number, R: number, h: number, P: V2[], n: number, c: (i: number) => Cl, tw = 0, e = -0.4) {
  const m = P.length - 1;
  for (let i = 0; i < n; i++)
    patch(
      g,
      1,
      m,
      (u, v) => {
        const [q, t] = P[Math.round(v * m)],
          a = -((i + u) / n + v * tw) * TAU;
        return [x + Math.cos(a) * R * q, y + h * t, z + Math.sin(a) * R * q];
      },
      (_, u, v) => C(dk(c(i), lp(0.84, 1.14, v))),
      { e, j: 0.04 }
    );
}
const CIBULE: V2[] = [
    [0.62, 0],
    [0.86, 0.07],
    [1, 0.19],
    [1.02, 0.29],
    [0.94, 0.41],
    [0.72, 0.54],
    [0.42, 0.67],
    [0.19, 0.8],
    [0.07, 0.92],
    [0, 1]
  ],
  HRUSKA: V2[] = [
    [1, 0],
    [1.04, 0.06],
    [0.94, 0.16],
    [0.7, 0.27],
    [0.5, 0.36],
    [0.42, 0.43],
    [0.42, 0.55],
    [0.62, 0.58],
    [0.66, 0.65],
    [0.5, 0.75],
    [0.26, 0.86],
    [0.08, 0.94],
    [0, 1]
  ];
/** Potrhané plechy na báni: tmavé díry na straně ke kameře a pod nimi žebra. */
function prodrena(x: number, z: number, y: number, R: number, h: number, P: V2[]) {
  if (zkaza < 0.6 || !r.ch(zkaza * 0.8)) return;
  const B = (a: number, j: number, k = 1.012): V3 => [x + Math.cos(a) * R * P[j][0] * k, y + h * P[j][1], z + Math.sin(a) * R * P[j][0] * k],
    da = 0.24,
    a0 = PI / 2 - vs * (PI / 4) + r.f(-0.5, 0.5),
    m = P.length - 1;
  bezSnehu(() => {
    for (let i = -1; i < 2; i++) {
      const od_ = Math.max(1, Math.round(m * 0.18) + (r.ch(0.5) ? 1 : 0)),
        po = Math.min(m - 2, od_ + (i ? 1 : 2) + (r.ch(0.5) ? 1 : 0)),
        a = a0 - i * da;
      for (let j = od_; j < po; j++) q4(g, B(a, j), B(a - da, j), B(a - da, j + 1), B(a, j + 1), '#0c0b0c', '#141214', undefined, undefined, 0, 0);
    }
    for (let i = -1; i < 3; i++)
      trub(
        Array.from({ length: Math.min(4, m - 1) }, (_, j) => B(a0 - i * da, j + 1, 1.02)),
        R * 0.022,
        '#7a6a52',
        3
      );
  });
}
/** Cibulová báň; vz = jak je zdobená. */
function cibule(
  x: number,
  z: number,
  y: number,
  R: number,
  h: number,
  c: Cl,
  c2: Cl,
  vz: 'hladka' | 'sroub' | 'pruhy' | 'sindel' | 'hvezdy' = 'hladka',
  n = 14,
  P = CIBULE
) {
  if (vz === 'sroub' || vz === 'pruhy') {
    klinova(x, z, y, R, h, P, n, i => (i % 2 ? c : c2), vz === 'sroub' ? 0.42 : 0);
    return prodrena(x, z, y, R, h, P);
  }
  prodrena(x, z, y, R, h, P);
  bane(
    x,
    z,
    y,
    R,
    h,
    P,
    (u, v) => {
      const i = Math.round(u * n),
        j = Math.round(v * (P.length - 1)),
        s = lp(0.82, 1.14, v);
      if (vz === 'sindel') return dk(j % 2 ? c : dk(c, 0.72), s);
      return dk(i % 2 ? dk(c, 0.86) : c, s);
    },
    n,
    vz === 'sindel' ? 0 : -0.45
  );
  if (vz === 'hvezdy')
    for (let i = 0; i < 7; i++) {
      const a = -0.3 + (i / 7) * PI * 1.3 - (vs > 0 ? 0.4 : 0),
        t = i % 2 ? 0.24 : 0.44,
        q = (i % 2 ? 1.02 : 0.92) * R * 1.02;
      g.push()
        .t(x + Math.cos(a) * q, y + h * t, z + Math.sin(a) * q)
        .ry(PI / 2 - a);
      cipata(0, 0, R * 0.17, 0.02, c2, 5, 0.45, 0.02, -0.4, c2);
      g.pop();
    }
}
/** Kříž na makovici. */
function krizek(x: number, y: number, z: number, h: number, c: Cl = ZLATO, sikma = true) {
  g.at(x, y + h * 0.06, z, g => g.sph(h * 0.1, hx(c), { seg: 7, e: -0.4 }));
  const t = h * 0.05;
  g.push()
    .t(x, y + h * 0.1, z)
    .ry(vs * PI * 0.25);
  kr(-t, 0, t, h * 0.9, -t, t, c);
  kr(-h * 0.26, h * 0.58, h * 0.26, h * 0.58 + 2 * t, -t, t, c);
  if (sikma) {
    kr(-h * 0.14, h * 0.76, h * 0.14, h * 0.76 + 1.6 * t, -t, t, c);
    cara(-h * 0.17, h * 0.36, h * 0.17, h * 0.27, 1.8 * t, t, c);
  }
  g.pop();
}
/** Maják: ochoz, prosklená svítící lucerna, čepice. */
function majak(x: number, z: number, y: number, R: number, c: Cl, c2: Cl, sv = true) {
  g.push().t(x, y, z);
  g.cyl(R * 1.35, R * 1.2, 0.2, hx(c2), { seg: 12 });
  g.at(0, 0.2, 0, g => g.cyl(R * 0.72, R * 0.72, R * 1.15, hx(sv ? '#7a5a28' : '#2c3f4a'), { seg: 10, open: true, e: sv ? 1.6 : -0.8, ao: 0 }));
  g.at(0, 0.2 + R * 1.15, 0, g =>
    g.lathe(
      [
        [R * 0.98, 0],
        [R * 0.9, R * 0.2],
        [R * 0.5, R * 0.62],
        [R * 0.14, R * 0.8],
        [0.05, R * 1.3],
        [0, R * 1.32]
      ],
      hx(c),
      { seg: 12, e: -0.3 }
    )
  );
  g.pop();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU,
      q = R * 1.26,
      b = ((i + 1) / 10) * TAU;
    trub(
      [
        [x + Math.cos(a) * q, y + 0.2, z + Math.sin(a) * q],
        [x + Math.cos(a) * q, y + 0.95, z + Math.sin(a) * q],
        [x + Math.cos(b) * q, y + 0.95, z + Math.sin(b) * q]
      ],
      0.03,
      c2,
      3
    );
    if (i % 2)
      trub(
        [
          [x + Math.cos(a) * R * 0.74, y + 0.2, z + Math.sin(a) * R * 0.74],
          [x + Math.cos(a) * R * 0.74, y + 0.2 + R * 1.15, z + Math.sin(a) * R * 0.74]
        ],
        0.035,
        '#2a2c2e',
        3
      );
  }
}
/** Čím končí věž v tom kterém kraji; R = polovina šířky věže, h = zhruba výška. Vrátí nejvyšší bod. */
function hlava(S: Sloh, x: number, z: number, y: number, R: number, h: number): number {
  const id = S.id;
  if (id === 'stred') {
    if (S.v === 2) {
      kr(x - R - 0.2, y, x + R + 0.2, y + 0.3, z - R - 0.2, z + R + 0.2, S.li);
      cervene(x + R * 0.5, y + 0.3, z, h * 0.9);
      kr(x - R * 0.7, y + 0.3, x, y + 1.1, z - R * 0.6, z + R * 0.4, S.c2, S.li);
      return y + h;
    }
    const a = R * 0.66;
    kr(x - R - 0.16, y, x + R + 0.16, y + 0.22, z - R - 0.16, z + R + 0.16, S.li);
    for (const p of [-1, 1]) for (const q of [-1, 1]) obelisk(x + p * R * 0.88, y + 0.22, z + q * R * 0.88, h * 0.24, S.li);
    vezik(
      x - a,
      x + a,
      z - a,
      z + a,
      y + 0.2,
      y + h * 0.34,
      S.c,
      w => (pl(w * 0.3, h * 0.03, w * 0.7, h * 0.25, 0.01, '#1c2226', 0.8, 1.3), kb(-0.1, h * 0.29, w + 0.1, h * 0.34, 0, 0.12, S.li))
    );
    stan(x, z, y + h * 0.34, a * 0.9, h * 0.62, 4, { typ: 'plech', c: S.kop, m: 0.7 });
    spice(x, y + h * 0.92, z, h * 0.22 + 0.3, S.kov, 'hvezda');
    return y + h * 1.25;
  }
  if (id === 'povolzi' || id === 'vsibir') {
    const n = 8;
    kr(x - R - 0.12, y, x + R + 0.12, y + 0.16, z - R - 0.12, z + R + 0.12, S.li);
    stan(x, z, y + 0.16, R + 0.22, h * 0.95, n, { typ: id === 'vsibir' ? 'sindel' : 'plech', c: S.kop, m: 0.7 }, PI / 8);
    cibule(x, z, y + h * 0.92, R * 0.34, h * 0.3, S.kop, S.kop2, id === 'vsibir' ? 'sindel' : 'pruhy', 8);
    spice(x, y + h * 1.18, z, 0.8, S.kov, 'kohout');
    return y + h * 1.18 + 1.2;
  }
  if (id === 'ural') {
    kr(x - R - 0.2, y, x + R + 0.2, y + 0.24, z - R - 0.2, z + R + 0.2, S.tm);
    stan(x, z, y + 0.24, R + 0.1, h * 0.5, 4, { typ: 'plech', c: S.kop, m: 0.8 });
    prihrada(x, z, y + h * 0.42, h * 0.62, R * 0.36, S.tm, S.oz, true, [x - R, x + R, y + 0.26, R]);
    return y + h * 1.04 + 1.8;
  }
  if (id === 'zsibir') {
    // šikmo seříznutá betonová hlava
    const c = dk(S.li, 0.95);
    for (const s of [-1, 1]) {
      const X = x + s * R;
      s === vs &&
        naStit(X, z - R, z + R, () =>
          q4(
            g,
            [0, y, 0.02],
            [2 * R, y, 0.02],
            [2 * R, y + (vs > 0 ? h * 0.7 : h * 0.25), 0.02],
            [0, y + (vs > 0 ? h * 0.25 : h * 0.7), 0.02],
            dk(c, 0.8)
          )
        );
    }
    q4(g, [x - R, y, z + R], [x + R, y, z + R], [x + R, y + h * 0.25, z + R], [x - R, y + h * 0.25, z + R], S.oz2);
    q4(
      g,
      [x - R, y + h * 0.25, z + R],
      [x + R, y + h * 0.25, z + R],
      [x + R, y + h * 0.7, z - R],
      [x - R, y + h * 0.7, z - R],
      S.oz,
      undefined,
      S.oz
    );
    q4(g, [x + R, y, z - R], [x - R, y, z - R], [x - R, y + h * 0.7, z - R], [x + R, y + h * 0.7, z - R], c);
    cervene(x, y + h * 0.5, z - R * 0.4, h * 0.6);
    return y + h * 1.1;
  }
  if (id === 'jakut') {
    // urasa: vysoký kužel z březové kůry
    kr(x - R - 0.14, y, x + R + 0.14, y + 0.18, z - R - 0.14, z + R + 0.14, S.li);
    const P: V2[] = [
      [1.06, 0],
      [0.86, 0.2],
      [0.68, 0.4],
      [0.5, 0.58],
      [0.32, 0.76],
      [0.12, 0.92]
    ];
    bane(x, z, y + 0.18, R * 1.02, h, P, (u, v) => (Math.round(v * 5) % 2 ? '#8a5a3c' : '#d3bd96'), 12, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      trub(
        [
          [x - Math.cos(a) * R * 0.08, y + h * 0.9, z - Math.sin(a) * R * 0.08],
          [x + Math.cos(a) * R * 0.3, y + h * 1.14, z + Math.sin(a) * R * 0.3]
        ],
        0.04,
        '#5a4030',
        3
      );
    }
    return y + h * 1.2;
  }
  if (id === 'dalny') {
    majak(x, z, y, R * 0.86, S.kop, S.li);
    return y + R * 2.4;
  }
  if (id === 'jih') {
    const q = R * 0.86;
    altan(x, z, y, q, q * 1.7, S.c, S.li, S.kr);
    return y + q * 2.7;
  }
  if (id === 'ukraj') {
    kr(x - R - 0.16, y, x + R + 0.16, y + 0.2, z - R - 0.16, z + R + 0.16, S.li);
    cibule(x, z, y + 0.2, R * 1.02, h * 0.95, S.kop, '#5a9a7c', 'hladka', 12, HRUSKA);
    spice(x, y + h * 1.12, z, h * 0.16 + 0.4, ZLATO, 'koule');
    return y + h * 1.3;
  }
  if (id === 'pobalti') {
    for (const p of [-1, 1])
      for (const q of [-1, 1])
        if (p === vs || q > 0) stan(x + p * R * 0.82, z + q * R * 0.82, y, R * 0.2, h * 0.34, 4, { typ: 'plech', c: S.kop, m: 0.6 });
    stan(x, z, y, R + 0.12, h * 1.5, 8, { typ: 'plech', c: S.kop, m: 0.8 }, PI / 8);
    spice(x, y + h * 1.46, z, 1, '#4a4a44', S.spic);
    return y + h * 1.5 + 1.4;
  }
  if (id === 'kavkaz') {
    // kamenný kužel na bubnu s arkádou
    const n = 8;
    kr(x - R - 0.14, y, x + R + 0.14, y + 0.2, z - R - 0.14, z + R + 0.14, S.li);
    for (let i = 0; i < n; i++) {
      const a = PI / 8 - (i / n) * TAU,
        e = a - TAU / n,
        P = (t: number, H: number, k = 1): V3 => [
          x + lp(Math.cos(a), Math.cos(e), t) * R * 1.02 * k,
          y + 0.2 + H,
          z + lp(Math.sin(a), Math.sin(e), t) * R * 1.02 * k
        ];
      q4(g, P(0, 0), P(1, 0), P(1, h * 0.36), P(0, h * 0.36), dk(S.c, 0.85), undefined, S.c);
      q4(g, P(0.3, h * 0.04, 1.02), P(0.7, h * 0.04, 1.02), P(0.7, h * 0.24, 1.02), P(0.3, h * 0.24, 1.02), i % 2 ? '#15110f' : S.c2);
      q4(g, P(0, h * 0.3, 1.05), P(1, h * 0.3, 1.05), P(1, h * 0.38, 1.05), P(0, h * 0.38, 1.05), S.li);
    }
    stan(x, z, y + 0.2 + h * 0.37, R + 0.06, h * 0.72, n, { typ: 'eternit', c: S.kop, m: 0.8 }, PI / 8);
    spice(x, y + h * 1.26, z, 0.4, S.li, 'koule');
    return y + h * 1.4;
  }
  if (id === 'kazach') {
    kr(x - R - 0.14, y, x + R + 0.14, y + 0.24, z - R - 0.14, z + R + 0.14, S.li);
    kopule(x, z, y + 0.24, R * 0.98, h * 0.62, S.kop, '#1c7072', { n: 12, rad: 5, q: 1.1 });
    // kruh jurty na vrcholu
    g.at(x, y + 0.2 + h * 0.6, z, g => g.cyl(R * 0.34, R * 0.4, 0.3, hx(S.oz2), { seg: 10, top: '#2a2418' }));
    spice(x, y + h * 0.62 + 0.3, z, 0.9, S.oz2, 'koule');
    return y + h * 0.62 + 1.6;
  }
  if (id === 'asie') {
    tambour(x, z, y, R * 0.92, h * 0.4, S.c, S.li, S.oz, S.oz2);
    kopule(x, z, y + h * 0.4, R * 1.02, h * 0.62, S.kop, S.kop2, { n: 16, rad: 6, q: 1.45, zeb: 0.07, spice: ZLATO });
    return y + h * 1.02 + 1.6;
  }
  // sever a zbytek: plechový stan s hvězdou
  kr(x - R - 0.14, y, x + R + 0.14, y + 0.2, z - R - 0.14, z + R + 0.14, S.li);
  stan(x, z, y + 0.2, R + 0.12, h * 0.8, 4, { typ: 'plech', c: S.kop, m: 0.8 });
  spice(x, y + h * 0.98, z, 0.9, S.kov, 'hvezda');
  return y + h + 1.2;
}
/** Hranatá věž od y0 do y1 s hlavou kraje; f kreslí na průčelí i štít. */
function vezS(
  S: Sloh,
  x: number,
  z: number,
  y0: number,
  y1: number,
  R: number,
  h: number,
  f?: (w: number, h: number, stit: boolean) => void,
  o: { c?: Cl; lem?: boolean } = {}
) {
  const c = o.c ?? S.c2;
  vezik(x - R, x + R, z - R, z + R, y0, y1, c, (w, H, st) => {
    if (S.mat !== 'hladka') zdivo(S.mat, 0, w, 0, H, [], c, S.m * 1.3);
    if (o.lem !== false) {
      for (const u of [0, w - 0.34]) kb(u, 0, u + 0.34, H, 0, 0.1, S.li, { v: true });
      kb(-0.14, H - 0.3, w + 0.14, H, 0, 0.2, S.li, { s: true });
    }
    na(0, 0, S.mat === 'srub' ? 0.11 * S.m + 0.03 : 0, () => f?.(w, H, st));
  });
  return hlava(S, x, z, y1, R, h);
}
/** Obrys čelního štítu nad římsou, pravá půlka odspodu. */
const CELA: Record<string, (w: number, h: number, v: number) => V2[]> = {
  sever: (w, h) => [
    [w, 0],
    [w, h * 0.5],
    [w * 0.62, h * 0.5],
    [w * 0.62, h * 0.78],
    [w * 0.3, h * 0.78],
    [w * 0.3, h],
    [0, h]
  ],
  stred: (w, h, v) =>
    v === 2
      ? [
          [w, 0],
          [w, h * 0.8],
          [0, h * 0.8]
        ]
      : [
          [w, 0],
          [w, h * 0.22],
          [0, h]
        ],
  povolzi: (w, h) => kokos(w, h * 0.95),
  ural: (w, h) => [
    [w, 0],
    [w, h * 0.42],
    [w * 0.76, h * 0.42],
    [w * 0.76, h * 0.66],
    [w * 0.46, h * 0.66],
    [w * 0.46, h * 0.86],
    [0, h * 0.86]
  ],
  zsibir: (w, h) => [
    [w, 0],
    [w * 1.04, h * 0.84],
    [0, h * 0.84]
  ],
  vsibir: (w, h) => [
    [w, 0],
    [w, h * 0.12],
    [0, h]
  ],
  jakut: (w, h) => [
    [w, 0],
    [w, h * 0.34],
    [w * 0.52, h * 0.86],
    [0, h * 0.86]
  ],
  dalny: (w, h) => Array.from({ length: 8 }, (_, i): V2 => [w * Math.cos((i / 7) * (PI / 2)), h * 0.16 + h * 0.76 * Math.sin((i / 7) * (PI / 2))]),
  jih: (w, h) => baroko(w, h),
  ukraj: (w, h) => [
    [w, 0],
    [w, h * 0.16],
    [w * 0.78, h * 0.3],
    [w * 0.7, h * 0.5],
    [w * 0.4, h * 0.62],
    [w * 0.34, h * 0.84],
    [w * 0.16, h * 0.97],
    [0, h]
  ],
  pobalti: (w, h) => [
    [w, 0],
    [w, h * 0.22],
    [w * 0.75, h * 0.22],
    [w * 0.75, h * 0.48],
    [w * 0.5, h * 0.48],
    [w * 0.5, h * 0.74],
    [w * 0.25, h * 0.74],
    [w * 0.25, h],
    [0, h]
  ],
  kavkaz: (w, h) => [
    [w, 0],
    [w, h * 0.3],
    [w * 0.96, h * 0.3],
    ...Array.from({ length: 6 }, (_, i): V2 => [w * 0.96 * Math.cos((i / 5) * (PI / 2)), h * 0.3 + h * 0.62 * Math.sin((i / 5) * (PI / 2))])
  ],
  kazach: (w, h) => [
    [w, 0],
    [w, h * 0.62],
    [w * 0.7, h * 0.62],
    [w * 0.7, h * 0.8],
    [w * 0.34, h * 0.8],
    [w * 0.34, h * 0.94],
    [0, h * 0.94]
  ],
  asie: (w, h) => [
    [w, 0],
    [w, h * 0.92],
    [0, h * 0.92]
  ]
};
/** Kraje, kde je čelo obyčejný lomený štít s přesahem; nápis musí viset před ním. */
const lomeny = (S: Sloh) => S.id === 'vsibir' || (S.id === 'ukraj' && S.v !== 1) || S.id === 'ural' || (S.id === 'povolzi' && S.v === 0);
/** Čelní štít nad průčelím: x střed, y pata, zf líc, w půlka šířky, h výška, T sklon střechy za ním (0 = plochá). f(výška, o kolik před líc s nápisem) kreslí na líc od [x, y]. */
function celo(
  S: Sloh,
  x: number,
  y: number,
  zf: number,
  w: number,
  h: number,
  T: number,
  f?: (h: number, z: number) => void,
  o: { c?: Cl; tl?: number; /** o kolik je líc před zdí domu */ pred?: number } = {}
) {
  const c = o.c ?? S.c2;
  if (T > 0 && lomeny(S)) {
    pricny(
      x,
      y,
      zf,
      w,
      h,
      T,
      S.kr,
      S.prk,
      S.kraj,
      () => {
        trojstit(S.mat === 'srub' ? 'desky' : S.mat, -w, w, 0, h, c, S.m);
        f?.(h, 0.5);
      },
      0.4,
      o.pred ?? 0
    );
    return;
  }
  const P = CELA[S.id](w, h, S.v);
  na(0, 0, zf, () => silueta(x, y, P, c, S.li, o.tl ?? (T > 0 ? 0.45 : 0.8), 0.2));
  if (T > 0) pricna(x, y, zf - 0.3, w * 0.98, h * 0.86, T, { ...S.kr, plachta: undefined }, false, Math.max(0, (o.pred ?? 0) - 0.3));
  if (S.id === 'asie') {
    // rám z kachlů a lomený výklenek
    na(x, y, zf + 0.06, () => {
      S.pas(-w + 0.12, w - 0.12, h * 0.92 - 0.62, 0.46);
      for (const s of [-1, 1])
        for (let q = 0.1; q < h * 0.92 - 0.8; q += 0.34)
          pl(s * (w - 0.3) - 0.16, q, s * (w - 0.3) + 0.16, q + 0.31, 0.02, Math.round(q / 0.34) % 2 ? S.oz : S.oz2);
    });
    for (const s of [-1, 1])
      (kr(x + s * w - 0.26, y, x + s * w + 0.26, y + h * 1.06, zf - 0.6, zf + 0.1, c),
        kopule(x + s * w, zf - 0.25, y + h * 1.06, 0.36, 0.5, S.kop, S.kop2, { n: 8, rad: 4 }));
  }
  if (S.id === 'kazach')
    for (const s of [-1, 1]) na(x + s * w * 0.84, y + h * 0.3, zf + 0.07, () => rohy(0, 0, Math.min(0.5, w * 0.12), 0, S.oz, 0.2));
  if (S.id === 'kavkaz') g.at(x, y + h * 0.92, zf - 0.2, g => g.sph(0.24, hx(S.li), { seg: 7 }));
  if (S.id === 'povolzi') spice(x, y + h, zf - 0.2, 0.8, S.kov, 'kohout');
  na(x, y, zf + 0.06, () => f?.(h * (S.id === 'zsibir' ? 0.84 : 0.92), 0));
}
/** Vysoký komín s obručemi a pruhy; svítí a kouří. */
function kominV(S: Sloh, x: number, z: number, y: number, h: number, R: number, o: { kour?: number; ocel?: boolean; sv?: boolean } = {}) {
  const oc = o.ocel ?? false,
    c: Cl = oc
      ? S.tm
      : S.id === 'zsibir' || S.id === 'kazach' || S.id === 'dalny'
        ? S.li
        : S.id === 'asie'
          ? S.c
          : S.komin === S.li
            ? '#a3604a'
            : S.komin,
    pr: Cl =
      S.id === 'asie' || S.id === 'kazach' ? S.oz : S.id === 'dalny' ? S.oz : S.id === 'zsibir' ? S.oz2 : S.id === 'povolzi' ? '#cfc7b6' : '#d3cdbf',
    n = Math.max(6, Math.round(h / (oc ? 2.4 : 1.7))),
    seg = 10,
    rr = (t: number) => R * lp(1, oc ? 0.9 : 0.62, t),
    P = (i: number, t: number, k = 1): V3 => {
      const a = -((i + 0.5) / seg) * TAU;
      return [x + Math.cos(a) * rr(t) * k, y + h * t, z + Math.sin(a) * rr(t) * k];
    };
  if (!oc) kr(x - R * 1.35, y, x + R * 1.35, y + h * 0.07, z - R * 1.35, z + R * 1.35, dk(c, 0.85), S.li);
  for (let k = 0; k < n; k++) {
    const t0 = k / n,
      t1 = (k + 1) / n,
      vr = k >= n - 5 && k < n - 1 && (n - 1 - k) % 2 === 1,
      cc = vr ? pr : k === n - 1 ? dk(c, 0.45) : od(c, 0.09);
    for (let i = 0; i < seg; i++) q4(g, P(i, t0), P(i + 1, t0), P(i + 1, t1), P(i, t1), dk(cc, 0.94), undefined, cc, undefined, oc ? -0.2 : 0, 0.05);
    // obruč
    if (k)
      for (let i = 0; i < seg; i++) {
        const a = P(i, t0, 1.04),
          b = P(i + 1, t0, 1.04);
        if (Math.sin(-((i + 1) / seg) * TAU) > -0.75)
          q4(
            g,
            [a[0], a[1] - 0.06, a[2]],
            [b[0], b[1] - 0.06, b[2]],
            [b[0], b[1] + 0.06, b[2]],
            [a[0], a[1] + 0.06, a[2]],
            S.tm === c ? dk(c, 0.7) : '#3f342c'
          );
      }
  }
  g.at(x, y + h, z, g => g.cyl(rr(1) * 1.16, rr(1) * 1.16, 0.3, hx(dk(c, 0.5)), { seg, top: '#0c0b0a' }));
  // žebřík
  const zx = x + vs * rr(0.5) * 0.55;
  for (const s of [-0.18, 0.18])
    nos(g, [zx + s, y + h * 0.1, z + rr(0.1) * 0.95], [zx + s, y + h, z + rr(1) * 0.95], 0.05, 0.05, '#2f2a26', { cap: false });
  for (let q = y + h * 0.12; q < y + h; q += 0.7)
    kr(zx - 0.18, q, zx + 0.18, q + 0.05, z + rr((q - y) / h) * 0.93, z + rr((q - y) / h) * 0.93 + 0.05, '#2f2a26');
  // výstražná světla: podle nich je komín poznat i potmě
  if (o.sv !== false)
    for (const [t, R0] of h > 12
      ? [
          [1, 0.27],
          [0.56, 0.22]
        ]
      : [[1, 0.24]])
      for (const s of [-1, 1]) {
        const q = rr(t) * 1.06,
          Y = y + h * t - (t === 1 ? 0.42 : 0);
        kr(x + s * q - 0.12, Y - R0 - 0.08, x + s * q + 0.12, Y - R0, z + rr(t) * 0.5 - 0.12, z + rr(t) * 0.5 + 0.12, '#2a2622');
        g.at(x + s * q, Y, z + rr(t) * 0.5, g => g.sph(R0, '#b01c12', { seg: 7, e: 2.1 }));
      }
  dym(x, y + h + 0.1, z, o.kour || 1.6, !!o.kour);
}
/** Svítící kříž zdravotníků na sloupku: zelený jako u lékárny. */
function krizZ(x: number, y: number, z: number, R: number, c: Cl, e = 1.1) {
  e *= 0.7;
  const t = R * 0.34,
    k = dk(c, 0.4);
  const P: V2[] = [
    [t, -R],
    [t, -t],
    [R, -t],
    [R, t],
    [t, t],
    [t, R],
    [-t, R],
    [-t, t],
    [-R, t],
    [-R, -t],
    [-t, -t],
    [-t, -R]
  ];
  na(x, y, z, () => {
    pl(-t, -R, t, R, 0.12, k, 1, 1, 0, e / 0.4);
    for (const s of [-1, 1]) pl(s < 0 ? -R : t, -t, s < 0 ? -t : R, t, 0.12, k, 1, 1, 0, e / 0.4);
    for (let i = 0; i < 12; i++) {
      const a = P[i],
        b = P[(i + 1) % 12];
      q4(g, [a[0], a[1], 0.12], [a[0], a[1], -0.12], [b[0], b[1], -0.12], [b[0], b[1], 0.12], dk(c, 0.3), undefined, undefined, undefined, e * 0.6);
    }
    // tmavý rám
    for (const s of [-1, 1]) pl(s * t * 0.5 - 0.02, -R, s * t * 0.5 + 0.02, R, 0.125, dk(c, 0.16));
  });
}
/** Prapor na žerdi. */
function prapor(x: number, y: number, z: number, h: number, c: Cl, c2: Cl) {
  trub(
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.045,
    '#8d8a80',
    4
  );
  g.at(x, y + h, z, g => g.sph(0.09, hx(ZLATO), { seg: 5, e: -0.3 }));
  const n = 5,
    w = h * 0.42,
    k = h * 0.26,
    P = (i: number, t: number): V3 => [
      x + (vs > 0 ? 1 : 0.7) * (i / n) * w,
      y + h - 0.12 - t * k - (i / n) * 0.16,
      z + Math.sin(i * 1.5) * 0.12 + (vs > 0 ? 0 : (i / n) * w * 0.5)
    ];
  for (let i = 0; i < n; i++) {
    for (const [t0, t1, q] of [
      [1, 0.66, c],
      [0.66, 0.33, c2],
      [0.33, 0, c]
    ] as const)
      q4(g, P(i, t0), P(i + 1, t0), P(i + 1, t1), P(i, t1), dk(q, i % 2 ? 0.84 : 1.05));
    q4(g, P(i + 1, 1), P(i, 1), P(i, 0), P(i + 1, 0), dk(c, 0.7));
  }
}
/** Zábradlí z trubek podél lomené čáry. */
function trubky(P: V3[], h: number, c: Cl, krok = 1.4) {
  for (const q of [h, h * 0.52])
    trub(
      P.map(([x, y, z]): V3 => [x, y + q, z]),
      0.035,
      c,
      4
    );
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      b = P[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.max(1, Math.round(L / krok));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const q: V3 = [lp(a[0], b[0], k / n), lp(a[1], b[1], k / n), lp(a[2], b[2], k / n)];
      trub([q, [q[0], q[1] + h, q[2]]], 0.035, c, 3);
    }
  }
}
/** Světlomet na sloupku; svítí do dvora. */
function svetlomet(x: number, y: number, z: number, on = true) {
  trub(
    [
      [x, y, z],
      [x, y + 0.8, z]
    ],
    0.05,
    '#2f2c28',
    4
  );
  g.push()
    .t(x, y + 0.95, z)
    .ry(vs * 0.5)
    .rx(0.5);
  g.push().rx(PI / 2);
  g.cyl(0.32, 0.2, 0.42, '#3a3d3a', { seg: 9 });
  g.pop();
  kruh(0, 0, 0.28, 0.45, on ? '#8a7a50' : '#38454a', 9, 0.28, on ? '#b0a070' : '#4a5a60', on ? 1.7 : -0.8);
  g.pop();
}

// ═════════════ střešní a dvorní kusy veřejných budov ═════════════
const taska = (S: Sloh) => S.nad !== 'plocha' || S.id === 'asie' || S.id === 'kavkaz';
/** Dlouhá stříška podél průčelí ve výšce y (přední hrana), vyložení hl. */
function striska(S: Sloh, x0: number, x1: number, y: number, hl: number, o: { tahla?: boolean; plna?: boolean } = {}) {
  if (!taska(S) || o.plna) {
    kb(x0, y, x1, y + 0.34, 0, hl, S.li, { s: true, t: '#9c9d98' });
    pl(x0, y + 0.06, x1, y + 0.2, hl + 0.012, S.oz);
    krat(x0, x1, 3.4, (x, i, w) => {
      if (i)
        trub(
          [
            [x - w / 2, y + 0.34, hl - 0.15],
            [x - w / 2, y + 0.34 + hl * 0.62, 0.02]
          ],
          0.035,
          S.tm,
          3
        );
    });
    if (zima) (previs(x0, x1, y + 0.34, hl - 0.03, 0.14), ledy(x0, x1, y + 0.02, hl, 1.2));
    return;
  }
  const v = hl * 0.46;
  krytina([x0, y, hl], [x1, y, hl], [x1, y + v, 0], [x0, y + v, 0], { ...S.kr, der: 0, plachta: undefined, m: 0.9 });
  rub([x0, y - 0.14, hl], [x1, y - 0.14, hl], [x1, y + v - 0.14, 0], [x0, y + v - 0.14, 0]);
  pl(x0, y - 0.18, x1, y + 0.05, hl + 0.005, S.prk, 0.85, 1);
  if (S.kraj !== undefined) krajka(x0, x1, y - 0.17, -0.2, 0.3, hl + 0.01, S.kraj);
  const X = vs > 0 ? x1 : x0;
  vs > 0
    ? t3(g, [X, y - 0.14, hl], [X, y + v - 0.14, 0], [X, y + v, 0], S.prk)
    : t3(g, [X, y - 0.14, hl], [X, y + v, 0], [X, y + v - 0.14, 0], S.prk);
  krat(x0, x1, 2.6, (x, i, w) => {
    const q = x - w / 2 + (i ? 0 : 0.2);
    nos(g, [q, y - 0.75, 0.02], [q, y - 0.1, hl * 0.86], 0.1, 0.12, S.tm, { cap: false });
  });
  if (zima) (previs(x0, x1, y + 0.05, hl, 0.15), ledy(x0, x1, y - 0.14, hl, 1.3));
}
/** Skládaná skořepinová střecha: n lomenic kolmo na průčelí, přední hrana pilovitá. */
function skladana(x0: number, x1: number, z0: number, z1: number, y: number, h: number, n: number, c: Cl, lem: Cl, spod: Cl) {
  const w = (x1 - x0) / n,
    tl = 0.22;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w,
      m = a + w / 2,
      e = a + w;
    q4(g, [a, y, z1], [m, y + h, z1], [m, y + h, z0], [a, y, z0], dk(c, 0.94));
    q4(g, [m, y + h, z1], [e, y, z1], [e, y, z0], [m, y + h, z0], dk(c, 1.06));
    q4(g, [a, y - tl, z0], [m, y + h - tl, z0], [m, y + h - tl, z1], [a, y - tl, z1], '#2a2a28');
    q4(g, [m, y + h - tl, z0], [e, y - tl, z0], [e, y - tl, z1], [m, y + h - tl, z1], '#2a2a28');
    q4(g, [a, y - tl, z1 + 0.01], [m, y + h - tl, z1 + 0.01], [m, y + h, z1 + 0.01], [a, y, z1 + 0.01], lem);
    q4(g, [m, y + h - tl, z1 + 0.01], [e, y - tl, z1 + 0.01], [e, y, z1 + 0.01], [m, y + h, z1 + 0.01], lem);
    if (zima)
      (trub(
        [
          [a + 0.05, y + 0.06, z1],
          [m, y + h + 0.06, z1],
          [e - 0.05, y + 0.06, z1]
        ],
        0.08,
        '#b9c5ce',
        4
      ),
        na(0, 0, z1, () => ledy(a - 0.25, a + 0.25, y - tl, 0.02, 1.6)));
    // čelní trojúhelník mezi lomenicí a stěnou
    t3(g, [a, y - tl, z1 - 1.25], [e, y - tl, z1 - 1.25], [m, y + h - tl, z1 - 1.25], spod);
  }
  // zkáza: proražená pole
  const k = Math.hypot(w / 2, h);
  for (let i = 0; i < Math.round((zkaza - 0.3) * 4); i++) {
    const j = r.int(0, n - 1),
      p = r.ch(0.5) ? 1 : -1,
      m = x0 + (j + 0.5) * w;
    // pole klesá od hřebene do strany p
    diraV(
      [m + (p * w) / 4, y + h / 2, r.f(z0 + 2, z1 - 2)],
      [0, 0, 1],
      [(p * w) / 2 / k, -h / k, 0].map(q => q * p) as V3,
      Math.min(k * 0.46, 1.5),
      '#c9c8c0'
    );
  }
}
/** Valená střecha s hřebenem podél x; vrací se šířka žeber podle m. */
function valena(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
  h: number,
  c: Cl,
  o: { m?: number; pr?: number; lem?: Cl; zebra?: Cl; der?: number } = {}
) {
  const zm = (z0 + z1) / 2,
    R = (z1 - z0) / 2 + (o.pr ?? 0.3),
    n = 9,
    k = Math.max(2, Math.round((x1 - x0) / (1.5 * (o.m ?? 1)))),
    A = x0 - (o.pr ?? 0.3),
    B = x1 + (o.pr ?? 0.3),
    P = (i: number): V2 => [zm + Math.cos((i / n) * PI) * R, y + Math.sin((i / n) * PI) * h],
    f = r.f(0, 50),
    der = o.der ?? 0;
  for (let j = 0; j < k; j++) {
    const a = lp(A, B, j / k),
      e = lp(A, B, (j + 1) / k);
    for (let i = 0; i < n; i++) {
      const [p, q] = [P(i), P(i + 1)],
        cc = od(j % 2 ? c : dk(c, 0.92), 0.05);
      if (der && nz2(j * 0.6 + f, i * 0.7 + f) > 1.02 - der * 0.6) {
        bezSnehu(() => {
          q4(
            g,
            [a, p[1] - 0.3, p[0]],
            [e, p[1] - 0.3, p[0]],
            [e, q[1] - 0.3, q[0]],
            [a, q[1] - 0.3, q[0]],
            '#0d0b0a',
            undefined,
            undefined,
            undefined,
            0,
            0
          );
          const m = (a + e) / 2;
          q4(g, [m - 0.06, p[1] - 0.2, p[0]], [m + 0.06, p[1] - 0.2, p[0]], [m + 0.06, q[1] - 0.2, q[0]], [m - 0.06, q[1] - 0.2, q[0]], '#5a4632');
        });
        continue;
      }
      q4(
        g,
        [a, p[1], p[0]],
        [e, p[1], p[0]],
        [e, q[1], q[0]],
        [a, q[1], q[0]],
        mx(cc, '#6b3a20', r.ch(0.2) ? 0.25 : 0),
        undefined,
        cc,
        undefined,
        -0.12
      );
    }
    if (o.zebra !== undefined && j)
      for (let i = 0; i < n; i++) {
        const [p, q] = [P(i), P(i + 1)],
          t = 0.07,
          u = (v: V2): V2 => [zm + (v[0] - zm) * 1.012, y + (v[1] - y) * 1.02];
        const [p2, q2] = [u(p), u(q)];
        q4(g, [a - t, p2[1], p2[0]], [a + t, p2[1], p2[0]], [a + t, q2[1], q2[0]], [a - t, q2[1], q2[0]], o.zebra);
      }
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [P(i), P(i + 1)];
    q4(g, [A, q[1] - 0.12, q[0]], [B, q[1] - 0.12, q[0]], [B, p[1] - 0.12, p[0]], [A, p[1] - 0.12, p[0]], '#1c1916');
  }
  // čelní lem na viditelném konci
  naStit(vs > 0 ? B : A, 0, 0, () => {
    const v = vs < 0 ? 1 : -1; // naStit otáčí strany
    const Q = (i: number, k2: number): V2 => {
      const [zz, yy] = P(i);
      return [(v > 0 ? -1 : 1) * (zm + (zz - zm) * k2), y + (yy - y) * k2];
    };
    for (let i = 0; i < n; i++) {
      const [a, e, e2, a2] = [Q(i, 1), Q(i + 1, 1), Q(i + 1, 0.95), Q(i, 0.95)];
      v > 0
        ? q4(g, [a2[0], a2[1], 0.01], [a[0], a[1], 0.01], [e[0], e[1], 0.01], [e2[0], e2[1], 0.01], o.lem ?? dk(c, 0.7))
        : q4(g, [a[0], a[1], 0.01], [a2[0], a2[1], 0.01], [e2[0], e2[1], 0.01], [e[0], e[1], 0.01], o.lem ?? dk(c, 0.7));
    }
  });
  if (zima) for (const z of [zm + R]) na(0, 0, z, () => (previs(A, B, y + 0.05, 0, 0.16), ledy(A, B, y - 0.02, 0.05, 1.5)));
}
/** Obloukové čelo pod valenou střechou na štítu; kreslí se uvnitř naStit. */
const oblCelo = (x0: number, x1: number, y: number, h: number, c: Cl, z = 0) => {
  const m = (x0 + x1) / 2,
    R = (x1 - x0) / 2,
    n = 10;
  mn(
    Array.from({ length: n + 1 }, (_, i): V2 => [m + Math.cos((i / n) * PI) * R, y + Math.sin((i / n) * PI) * h]),
    z,
    c,
    0.02
  );
};
/** Prosklený střešní světlík se sedlovou stříškou. */
function svetlik(x: number, y: number, z: number, w: number, d: number, c: Cl = '#8f9290', sv = 0) {
  const h = d * 0.42,
    a = x - w / 2,
    b = x + w / 2;
  kr(a, y, b, y + 0.3, z - d / 2, z + d / 2, c);
  const sk: Cl = sv ? '#6a5226' : '#33464f';
  q4(
    g,
    [a, y + 0.3, z + d / 2],
    [b, y + 0.3, z + d / 2],
    [b, y + 0.3 + h, z],
    [a, y + 0.3 + h, z],
    sk,
    undefined,
    sv ? sk : '#5f7780',
    undefined,
    sv ? sv : -0.4
  );
  q4(g, [b, y + 0.3, z - d / 2], [a, y + 0.3, z - d / 2], [a, y + 0.3 + h, z], [b, y + 0.3 + h, z], '#26363e', undefined, undefined, undefined, -0.4);
  for (const [X, s] of [
    [a, -1],
    [b, 1]
  ] as const)
    s > 0
      ? t3(g, [X, y + 0.3, z + d / 2], [X, y + 0.3, z - d / 2], [X, y + 0.3 + h, z], '#2c3d45', undefined, undefined, -0.4)
      : t3(g, [X, y + 0.3, z - d / 2], [X, y + 0.3, z + d / 2], [X, y + 0.3 + h, z], '#2c3d45', undefined, undefined, -0.4);
  const n = Math.max(1, Math.round(w / 0.8));
  for (let i = 0; i <= n; i++)
    trub(
      [
        [lp(a, b, i / n), y + 0.32, z + d / 2 + 0.01],
        [lp(a, b, i / n), y + 0.33 + h, z]
      ],
      0.035,
      c,
      3
    );
  trub(
    [
      [a, y + 0.32 + h, z],
      [b, y + 0.32 + h, z]
    ],
    0.05,
    c,
    4
  );
}
/** Vodorovný kotouč (víko, vrtule) ve výšce y. */
const vodor = (x: number, y: number, z: number, R: number, c: Cl, n = 10, e = 0) => {
  for (let i = 0; i < n; i++)
    t3(
      g,
      [x, y, z],
      [x + Math.cos((-i / n) * TAU) * R, y, z + Math.sin((-i / n) * TAU) * R],
      [x + Math.cos((-(i + 1) / n) * TAU) * R, y, z + Math.sin((-(i + 1) / n) * TAU) * R],
      c,
      undefined,
      undefined,
      e,
      0.02
    );
};
/** Chladicí jednotka s větrákem. */
function chladic(x: number, y: number, z: number, c: Cl = '#8d9190') {
  kr(x - 0.75, y, x + 0.75, y + 0.95, z - 0.55, z + 0.55, c, dk(c, 1.1));
  na(x, y, z + 0.56, () => {
    for (let i = 0; i < 4; i++) pl(-0.62, 0.16 + i * 0.18, 0.62, 0.25 + i * 0.18, 0, '#2b2e2f');
  });
  vodor(x, y + 0.96, z, 0.42, '#24282a', 9);
  for (let i = 0; i < 2; i++)
    nos(
      g,
      [x - Math.cos(i * 1.57 + 0.4) * 0.38, y + 0.98, z - Math.sin(i * 1.57 + 0.4) * 0.38],
      [x + Math.cos(i * 1.57 + 0.4) * 0.38, y + 0.98, z + Math.sin(i * 1.57 + 0.4) * 0.38],
      0.1,
      0.02,
      '#6d7270',
      { cap: false }
    );
}
/** Pruhovaná plachta nad pultem: u stěny ve výšce y, vpředu níž. */
function plachtovina(x0: number, x1: number, y: number, hl: number, c1: Cl, c2: Cl, trhana = 0) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.46)),
    w = (x1 - x0) / n,
    v = hl * 0.5;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w,
      c = i % 2 ? c1 : c2,
      k = Math.sin((i / n) * PI) * 0.1,
      t = r.ch(trhana) ? r.f(0.3, 0.8) : 1,
      Z = hl * t,
      Y = y - v * t - k;
    q4(g, [a, Y, Z], [a + w, Y, Z], [a + w, y, 0], [a, y, 0], c, undefined, dk(c, 0.82));
    q4(g, [a, y - 0.03, 0], [a + w, y - 0.03, 0], [a + w, Y - 0.03, Z], [a, Y - 0.03, Z], dk(c, 0.35));
    t < 1
      ? t3(g, [a, Y, Z], [a + w * r.f(0.3, 0.9), Y - r.f(0.2, 0.5), Z], [a + w, Y, Z], dk(c, 0.8))
      : (pl(a, Y - 0.16, a + w, Y, Z, dk(c, 0.92)), t3(g, [a, Y - 0.16, Z], [a + w / 2, Y - 0.28, Z], [a + w, Y - 0.16, Z], dk(c, 0.85)));
  }
  for (const x of [x0 + 0.06, x1 - 0.06])
    trub(
      [
        [x, 0, hl],
        [x, y - v, hl],
        [x, y, 0.02]
      ],
      0.035,
      '#5a5046',
      3
    );
}
/** Pult s hromádkami zboží. */
function pult(x0: number, x1: number, z: number, hust = 0.8) {
  const c = od('#6d5638', 0.15);
  kr(x0, 0, x1, 0.8, z - 0.38, z + 0.38, c, '#8a7048');
  for (let x = x0 + 0.24; x < x1 - 0.2; x += 0.42)
    if (r.ch(hust)) {
      const q = r.pick(['#8a9a4c', '#b0482c', '#c8923c', '#a8926a', '#6f7f4a', '#7a3a5a', '#c9c2ae']);
      g.at(x, 0.8, z + r.f(-0.1, 0.1), g =>
        g.lathe(
          [
            [0.2, 0],
            [0.16, 0.12],
            [0, 0.2]
          ],
          hx(od(q, 0.12)),
          { seg: 6 }
        )
      );
    }
}
/** Stará budka hlídky s pruhy. */
function budka(x: number, z: number, c: Cl, c2: Cl) {
  kr(x - 0.5, 0, x + 0.5, 2.1, z - 0.5, z + 0.5, c);
  na(x, 0, z + 0.505, () => {
    pl(-0.3, 0.05, 0.3, 1.85, 0, '#15130f');
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        q4(
          g,
          [s * 0.4 - 0.1, 0.1 + i * 0.4, 0.004],
          [s * 0.4 + 0.1, 0.2 + i * 0.4, 0.004],
          [s * 0.4 + 0.1, 0.4 + i * 0.4, 0.004],
          [s * 0.4 - 0.1, 0.3 + i * 0.4, 0.004],
          c2
        );
  });
  naStit(x + vs * 0.505, z - 0.5, z + 0.5, () => {
    for (let i = 0; i < 5; i++) q4(g, [0, 0.05 + i * 0.42, 0], [1, 0.3 + i * 0.42, 0], [1, 0.5 + i * 0.42, 0], [0, 0.25 + i * 0.42, 0], c2);
  });
  stan(x, z, 2.1, 0.62, 0.5, 4, { typ: 'plech', c: c2, m: 0.8 });
}
/** Zeď z pytlů s pískem na zemi; z = líc, n = počet vrstev. */
function pytlovka(x0: number, x1: number, z: number, n = 4, y = 0) {
  for (let i = 0; i < n; i++) {
    const k = Math.max(1, Math.round((x1 - x0) / 0.62)),
      w = (x1 - x0) / k,
      u = i % 2 ? w / 2 : 0;
    for (let j = 0; j < k - (i % 2 ? 1 : 0); j++) {
      const a = x0 + j * w + u + 0.015,
        c = od('#9a8a66', 0.16),
        yy = y + i * 0.2;
      kr(a, yy, a + w - 0.03, yy + 0.19, z - 0.44 + r.f(0, 0.05), z + r.f(-0.05, 0.03), c, dk(c, 1.12), 0.7);
    }
  }
}
/** Hodiny, které v noci svítí. */
function hodinyS(x: number, y: number, R: number, z: number) {
  kruh(x, y, R * 1.18, z, '#3f382e', 14);
  kruh(x, y, R, z + 0.02, dk('#e8d8b0', 0.5), 14, R, dk('#f0e0b8', 0.6), 0.55);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    cara(
      x + Math.cos(a) * R * 0.76,
      y + Math.sin(a) * R * 0.76,
      x + Math.cos(a) * R * 0.94,
      y + Math.sin(a) * R * 0.94,
      R * 0.1,
      z + 0.03,
      '#201c18'
    );
  }
  // všechny hodiny ve městě se zastavily ve stejnou chvíli
  const h = PI / 2 - ((4 + 17 / 60) / 12) * TAU,
    m = PI / 2 - (17 / 60) * TAU;
  cara(x, y, x + Math.cos(h) * R * 0.5, y + Math.sin(h) * R * 0.5, R * 0.14, z + 0.04, '#14110f');
  cara(x, y, x + Math.cos(m) * R * 0.78, y + Math.sin(m) * R * 0.78, R * 0.09, z + 0.045, '#14110f');
}

// ═════════════ stavitelé podle účelu ═════════════
type Stavitel = (d: Dum, S: Sloh) => void;
const KDO: Partial<Record<BK, Stavitel>> = {};
/** Osa vchodu. */
const vstup = (b: Bld) => entU(patro(b, 0, 0));
/** Místnost, do které vede vchod. */
const vRun = (b: Bld): Run => {
  const cx = vstup(b);
  return runs(patro(b, 0, 0), 'F').find(q => cx > q.a && cx < q.b)!;
};

// ═════════════ obchod, tržnice, kino, benzinka ═════════════
KDO.gastronom = (d, S) => {
  const { b } = d,
    mod = S.nad === 'plocha',
    typ = mod && S.id !== 'asie' && S.id !== 'kavkaz' ? (S.p >> 1) % 3 : 0,
    H = mod ? 4 : 3.6,
    nap = b.name ?? 'ТОВАРЫ',
    neon = r.pick(['#ff6a3c', '#ffb04a', '#6fd0ff', '#ff5a5a', '#8fe08a']),
    obr = nap === 'ХЛЕБ' || nap === 'ГАСТРОНОМ' ? 'chleb' : 'ovoce',
    { L, D, cx } = blok(d, S, {
      H,
      kde: () => ({ t: 'vitrina', holy: true }),
      okraj: 1.35,
      sokl: 0.3,
      okS: [],
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        for (const s of [-1, 1]) kb(cx + s * 1.2 - 0.14, 0, cx + s * 1.2 + 0.14, 2.66, 0, 0.16, S.oz);
        kb(cx - 1.34, 2.32, cx + 1.34, 2.66, 0, 0.2, S.oz);
      },
      stit: (W, H2) => {
        const w = 4.6;
        obraz(S, obr, W * 0.4, 0.75, w, H2 - 1.35, b.ruin, { px: 0.24 });
        // zásobovací dveře
        const u = W * 0.84;
        pl(u - 0.75, 0, u + 0.75, 2.2, 0.03, S.tm, 0.8, 1);
        for (let i = 0; i < 5; i++) pl(u - 0.7, 0.2 + i * 0.4, u + 0.7, 0.26 + i * 0.4, 0.036, dk(S.tm, 0.6));
        kb(u - 0.95, 2.3, u + 0.95, 2.42, 0, 0.9, S.tm, { s: true });
      }
    });
  na(0, 0, D, () => {
    if (typ !== 2) striska(S, 0.15, L - 0.15, 2.78, 1.45);
    // co stojí před výlohou
    const u = cx > L / 2 ? 3.2 : L - 3.2;
    hromada(u, 0.75, 4, 1.4);
    hromada(L - u, 0.7, 2, 0.8);
    for (let i = 0; i < 3; i++)
      g.at(L - u + 1.4 + i * 0.42, 0, 0.62 + (i % 2) * 0.2, g =>
        g.lathe(
          [
            [0.15, 0],
            [0.16, 0.4],
            [0.09, 0.5],
            [0.1, 0.6],
            [0, 0.62]
          ],
          '#8d9190',
          { seg: 7, e: -0.4 }
        )
      );
    // cedule s cenami
    kb(u + 2.1, 0.1, u + 2.9, 1.3, 0.9, 0.98, '#2c3a34', { b: true });
    for (let i = 0; i < 4; i++) pl(u + 2.2, 0.35 + i * 0.22, u + 2.2 + r.f(0.3, 0.6), 0.42 + i * 0.22, 0.99, '#c9c4b2');
  });
  const h = nap.length > 7 ? 1.15 : 1.35;
  if (typ === 2) {
    // skládaná střecha a písmena na jejím hřbetu
    na(0, 0, D, () => S.pas(0, L, H - 0.85, 0.7));
    skladana(-0.3, L + 0.3, -0.2, D + 1.5, H, 1.25, 7, '#a9aba4', S.oz, S.li);
    stresniNapis(nap, cx, H + 1, D - 1.4, h + 0.25, neon, { e: 1, mrtve: 0.2, chybi: 0.03 + b.ruin * 0.15 });
    return;
  }
  const { T } = krov(S, 0, L, 0, D, H, { h: mod ? undefined : S.id === 'pobalti' ? 4.6 : Math.min(3.4, S.sk * D * 0.5), plo: { h: 0.75 } });
  if (mod) {
    // vysoká atika s nápisem přes celou šířku
    if (typ === 1) {
      celo(S, cx, H, D + 0.12, 5.6, 2.7, 0, hh => {
        deskaNapis(nap, 0, hh * 0.24, 0.1, h * 0.92, neon, dk(S.tm, 0.6), S.li, { e: 1, mrtve: 0.2 });
      });
      na(0, 0, D + 0.06, () => S.pas(0, L, H - 0.72, 0.6));
    } else {
      kr(0.4, H, L - 0.4, H + 1.95, D - 0.5, D + 0.12, S.c2, S.li);
      na(0, 0, D + 0.13, () => {
        kb(0.3, H + 1.85, L - 0.3, H + 2.05, 0, 0.12, S.li);
        // tmavé pole za písmeny, ať se nápis přečte i ve dne
        deskaNapis(nap, L / 2, H + 0.5, 0.12, h * 0.9, neon, dk(S.tm, 0.6), S.li, { e: 1, mrtve: 0.2 });
        for (const s of [-1, 1]) S.znak(L / 2 + s * (L / 2 - 1.6), H + 0.98, 0.72, 0.02);
      });
      na(0, 0, D + 0.06, () => S.pas(0, L, H - 0.72, 0.6));
      if (zima) na(0, 0, D + 0.13, () => previs(0.4, L - 0.4, H + 2.02, 0.05, 0.16));
    }
    chladic(L * 0.3, H + 0.05, D * 0.42);
    chladic(L * 0.42, H + 0.05, D * 0.42);
    svetlik(L * 0.72, H + 0.05, D * 0.42, 4.6, 2.2);
    vybav(d, S, 1, L - 1, 1, D - 2, H, {
      n: 1,
      kom: 1,
      volno: [
        [L * 0.24, L * 0.48],
        [L * 0.56, L * 0.88]
      ]
    });
  } else {
    na(0, 0, D, () => rimsa(0, L, H - 0.28, 0.22, 0.26, S.li));
    celo(S, cx, H, D + 0.3, S.id === 'pobalti' ? 4.4 : 5, S.id === 'pobalti' ? 4.8 : 3, T, (hh, zz) => {
      const w = sirkaP(nap, 0.95);
      deskaNapis(nap, 0, 0.36, 0.16 + zz, Math.min(0.95, 7.4 / (w / 0.95)), neon, dk(S.tm, 0.7), S.li, { e: 1, mrtve: 0.2 });
      if (hh > 2.2) S.znak(0, 1.62 + (hh - 1.7) * 0.28, Math.min(0.62, (hh - 1.5) * 0.4), 0.06);
    });
    for (const k of [0.16, 0.86]) komin(L * k, H + 0.9, D * 0.4, 2.2, S.komin, { w: 0.85, hlava: S.li, kour: r.ch(0.4) ? 0.9 : 0 });
  }
};
KDO.trznice = (d, S) => {
  const { b } = d,
    Z1 = b.D - 3.3,
    Z0 = 2.6,
    H = 3.3,
    HN = 5.7,
    ku = S.id === 'asie' || S.id === 'kavkaz',
    BAR = r.pick([
      ['#b0392c', '#d8d2c0'],
      ['#3f7a5a', '#d8d2c0'],
      ['#2f6f92', '#d8d2c0'],
      ['#c8862c', '#d8d2c0']
    ]) as [Cl, Cl],
    { L, D, cx } = blok(d, S, {
      H,
      kde: () => ({ t: 'nic' }),
      okS: [],
      vchod: cx => {
        dvere(cx, S.vo.dv, 'kazety', { c2: S.oz });
        const A = oblouk(2.9, 3.05, S.id === 'asie' || S.id === 'pobalti' ? 0.2 : 0, 8);
        lemO(cx, 0, A, 0.34, 0.16, S.li, 0.16, dk(S.li, 0.84));
        for (const s of [-1, 1]) kb(cx + s * 1.62 - 0.17, 0, cx + s * 1.62 + 0.17, A[0][1], 0, 0.16, S.li);
        for (let i = 0; i < A.length - 1; i++)
          if (A[i][1] > 2.28 || A[i + 1][1] > 2.28)
            t3(g, [cx, 2.32, 0.03], [cx + A[i + 1][0], Math.max(2.32, A[i + 1][1]), 0.03], [cx + A[i][0], Math.max(2.32, A[i][1]), 0.03], S.oz);
      },
      stit: W => {
        // příčný řez halou: nízké lodě a vysoký střed
        const u = (z: number) => (vs < 0 ? W - z : z); // naStit obrací strany
        const kus = (z0: number, y0: number, z1: number, y1: number) =>
          mn(
            vs < 0
              ? [
                  [u(z1), H],
                  [u(z0), H],
                  [u(z0), y0],
                  [u(z1), y1]
                ]
              : [
                  [z0, H],
                  [z1, H],
                  [z1, y1],
                  [z0, y0]
                ],
            0,
            S.c
          );
        kus(Z1, 4.25, W, H + 0.02);
        kus(0, H + 0.02, Z0, 4.05);
        const [a, e] = [Math.min(u(Z0), u(Z1)), Math.max(u(Z0), u(Z1))];
        zdivo(S.mat, a, e, H, HN, [], S.c, S.m);
        const A = oblouk(2.6, 2.7, S.obl ?? 0, 8),
          m = (a + e) / 2;
        mn(
          A.map(([p, q]): V2 => [m + p, 2.6 + q])
            .concat([
              [m + 1.3, 2.6],
              [m - 1.3, 2.6]
            ] as V2[])
            .reverse(),
          0.02,
          '#22303a',
          0.05,
          -0.85
        );
        for (let i = 1; i < 4; i++)
          pl(m - 1.3 + i * 0.65 - 0.035, 2.6, m - 1.3 + i * 0.65 + 0.035, 2.6 + A[Math.round((i / 4) * (A.length - 1))][1], 0.03, S.ram);
        for (const y of [3.3, 4]) pl(m - 1.3, y - 0.035, m + 1.3, y + 0.035, 0.03, S.ram);
        lemO(m, 2.6, A, 0.22, 0.07, S.li, 0.06);
        obraz(S, 'ovoce', u(W * 0.86) + 0, 0.7, 2.1, 1.9, b.ruin, { px: 0.21 });
        pl(u(W * 0.18) - 0.7, 0, u(W * 0.18) + 0.7, 2.2, 0.03, S.tm, 0.8, 1);
      }
    }),
    q = runs(patro(b, 0, 0), 'F')[0];
  // stánky pod plachtami
  na(0, 0, D, () => {
    S.pas(0, L, H - 0.42, 0.36);
    for (const [a, e] of [
      [0.3, cx - 2.1],
      [cx + 2.1, L - 0.3]
    ])
      krat(a, e, 3.1, (x, i, w) => {
        if (r.ch(0.08 + b.ruin * 0.2)) return hromada(x, 0.6, 2, 0.8);
        const [c1, c2] = r.ch(0.3) ? ['#8d8060', '#a59878'] : BAR;
        plachtovina(x - w / 2 + 0.12, x + w / 2 - 0.12, 2.8, 1.5, c1, c2, b.ruin * 0.3);
        pult(x - w / 2 + 0.35, x + w / 2 - 0.35, 1.02, 0.85 - b.ruin * 0.5);
      });
  });
  // boční lodě
  const Kt: KR = { ...S.kr, m: 1.05 };
  krytina([-0.35, H, D + 0.42], [L + 0.35, H, D + 0.42], [L + 0.35, 4.32, Z1], [-0.35, 4.32, Z1], Kt);
  rub([-0.35, H - 0.16, D + 0.42], [L + 0.35, H - 0.16, D + 0.42], [L + 0.35, 4.15, Z1], [-0.35, 4.15, Z1]);
  krytina([L + 0.35, H, -0.35], [-0.35, H, -0.35], [-0.35, 4.1, Z0], [L + 0.35, 4.1, Z0], { ...Kt, m: 1.6, plachta: undefined });
  na(0, 0, D + 0.42, () => {
    pl(-0.35, H - 0.18, L + 0.35, H + 0.06, 0, S.prk, 0.85, 1);
    if (zima) (previs(-0.35, L + 0.35, H + 0.06, 0, 0.16), ledy(-0.35, L + 0.35, H - 0.14, 0.02, 1.4));
  });
  const X = vs > 0 ? L + 0.35 : -0.35;
  na(0, 0, 0, () =>
    trub(
      [
        [X, H + 0.02, D + 0.42],
        [X, 4.34, Z1]
      ],
      0.09,
      S.prk,
      4
    )
  );
  // vysoká loď s oknem v každém poli; tady hala v noci svítí
  na(0, 0, Z1, () => {
    const n = 6,
      w = L / n,
      ot: Otvor[] = [],
      Y0 = 4.45,
      Y1 = 5.4;
    for (let i = 0; i < n; i++) ot.push([i * w + 0.55, Y0, (i + 1) * w - 0.55, Y1]);
    kusy(0, L, 4.1, HN, ot, (a, e, ya, yb) => pl(a, ya, e, yb, 0, S.c2, 0.95, 1));
    ot.forEach((o, i) => {
      const st = stavOkna(b.ruin);
      tovOkno(...o, st, S);
      sviti(d, 0, 0, q, ...o, -(D - Z1), false, st);
      if (i) kb(i * w - 0.17, 4.1, i * w + 0.17, HN, 0, 0.14, S.li, { v: true });
    });
    kb(0, HN - 0.2, L, HN, 0, 0.2, S.li, { s: true });
  });
  q4(g, [L, 4, Z0], [0, 4, Z0], [0, HN, Z0], [L, HN, Z0], dk(S.c, 0.7));
  if (ku) {
    plocha(0, L, Z0, Z1, HN, { ...S.plo, h: 0.6 });
    for (let i = 0; i < 3; i++) {
      const x = (L * (i + 0.5)) / 3,
        R = i === 1 ? 2.3 : 1.9;
      if (S.id === 'asie') {
        tambour(x, (Z0 + Z1) / 2, HN + 0.05, R * 0.92, i === 1 ? 1.4 : 1, S.c, S.li, S.oz, S.oz2);
        kopule(x, (Z0 + Z1) / 2, HN + (i === 1 ? 1.45 : 1.05), R, R * 1.05, S.kop, S.kop2, { n: 18, q: 1.4, zeb: 0.06, spice: ZLATO });
      } else {
        vezik(x - R * 0.8, x + R * 0.8, (Z0 + Z1) / 2 - R * 0.8, (Z0 + Z1) / 2 + R * 0.8, HN, HN + 0.9, S.c);
        stan(x, (Z0 + Z1) / 2, HN + 0.9, R, R * 1.1, 8, { typ: 'taska', c: S.kr.c, m: 0.9 }, PI / 8);
        spice(x, HN + 0.9 + R * 1.05, (Z0 + Z1) / 2, 0.5, S.li);
      }
    }
  } else if (S.nad === 'plocha') {
    valena(0, L, Z0, Z1, HN, 2.1, S.kr.c, { zebra: S.li, lem: S.li, der: S.kr.der });
    naStit(vs > 0 ? L : 0, 0, D, () => {
      const f = (z: number) => (vs < 0 ? D - z : z);
      oblCelo(Math.min(f(Z0), f(Z1)), Math.max(f(Z0), f(Z1)), HN, 2, S.c2);
      S.znak((f(Z0) + f(Z1)) / 2, HN + 0.95, 0.72, 0.04);
    });
    svetlik(L / 2, HN + 2.02, (Z0 + Z1) / 2, L * 0.62, 1.5, S.li);
  } else {
    const h = Math.min(4, S.sk * 3.4);
    krov(S, 0, L, Z0, Z1, HN, { h, pr: 0.45 });
    // lucerna na hřebeni
    const zm = (Z0 + Z1) / 2;
    vezik(cx - 1.1, cx + 1.1, zm - 1.1, zm + 1.1, HN + h * 0.62, HN + h + 1.1, S.c2, (w, hh) => {
      for (let i = 0; i < 3; i++) pl(0.25 + i * 0.62, hh - 0.95, 0.72 + i * 0.62, hh - 0.25, 0.02, '#1b1f22', 0.7, 1.2, 0.05, -0.6);
      kb(-0.1, hh - 0.14, w + 0.1, hh, 0, 0.14, S.li);
    });
    hlava(S, cx, zm, HN + h + 1.1, 1.1, 2.2);
  }
  celo(S, cx, H, D + 0.5, 3.6, 2.9, 1.1 / (D - Z1), (hh, zz) => {
    const n = b.name ?? 'РЫНОК';
    zz
      ? deskaNapis(n, 0, 0.3, zz, 0.86, '#ffb04a', dk(S.tm, 0.7), S.li, { e: 1, mrtve: 0.15 })
      : pismo(n, 0, hh > 2.4 ? 0.55 : 0.4, 0.05, 0.98, '#ffb04a', { e: 1, mrtve: 0.15, hl: 0.08 });
    if (S.id !== 'dalny' && S.id !== 'kavkaz') S.znak(0, 0.55 + 0.98 + (hh - 1.6) * 0.36, Math.min(0.42, (hh - 1.5) * 0.34), 0.05);
  });
};

// ═════════════ škola, poliklinika, nemocnice ═════════════
/** Těleso na střeše nebo u zdi: obě viditelné strany z materiálu kraje, lem nahoře, f kreslí na líc. */
function hmota(
  S: Sloh,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  c: Cl,
  f?: (w: number, h: number, stit: boolean) => void,
  o: { lem?: boolean; mat?: Mat; ot?: (w: number, h: number, stit: boolean) => Otvor[] } = {}
) {
  const dz = z1 - z0,
    dx = x1 - x0,
    mat = o.mat ?? S.mat,
    lic = (w: number, st: boolean) => {
      zdivo(mat, 0, w, 0, y1 - y0, o.ot?.(w, y1 - y0, st) ?? [], c, st ? S.m * 1.08 : S.m);
      if (o.lem !== false) kb(-0.08, y1 - y0 - 0.22, w + 0.08, y1 - y0, 0, 0.14, S.li, { s: true });
      // klády jsou vypouklé, ozdoby na nich musí ležet až před nimi
      na(0, 0, mat === 'srub' ? 0.085 * S.m + 0.03 : 0, () => f?.(w, y1 - y0, st));
    };
  na(x0, y0, z1, () => lic(dx, false));
  naStit(vs > 0 ? x1 : x0, z0, z1, () => na(0, y0, 0, () => lic(dz, true)));
  const cz = dk(c, 0.72),
    X = vs > 0 ? x0 : x1;
  q4(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cz);
  vs > 0 ? q4(g, [X, y0, z0], [X, y0, z1], [X, y1, z1], [X, y1, z0], cz) : q4(g, [X, y0, z1], [X, y0, z0], [X, y1, z0], [X, y1, z1], cz);
  q4(g, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], S.plo.deck ?? '#4f4d48');
}
/** Zeměkoule na stojanu s prstencem. */
function globus(x: number, y: number, z: number, R: number, c: Cl, c2: Cl, tm: Cl) {
  const f = r.f(0, 20);
  trub(
    [
      [x, y, z],
      [x, y + R * 0.7, z]
    ],
    R * 0.16,
    tm,
    6
  );
  kr(x - R * 0.7, y, x + R * 0.7, y + R * 0.2, z - R * 0.7, z + R * 0.7, tm);
  patch(
    g,
    14,
    9,
    (u, v) => {
      const a = -u * TAU,
        q = (v - 0.5) * PI;
      return [x + Math.cos(a) * Math.cos(q) * R, y + R * 1.7 + Math.sin(q) * R, z + Math.sin(a) * Math.cos(q) * R];
    },
    (_, u, v) => C(v < 0.1 || v > 0.92 ? '#dfe4e4' : nz2(u * 7 + f, v * 5) > 0.53 ? c2 : c),
    { wrap: true, e: -0.35, j: 0.06 }
  );
  // poledníkový oblouk a rovník
  const O = (k: number, s: number): V3 => [
    x + Math.cos(k) * R * 1.16 * Math.cos(0.4),
    y + R * 1.7 + Math.sin(k) * R * 1.16,
    z + Math.cos(k) * R * 1.16 * Math.sin(0.4) * s
  ];
  trub(
    Array.from({ length: 13 }, (_, i) => O(-PI / 2 + (i / 12) * PI, 1)),
    R * 0.06,
    tm,
    4
  );
  trub(
    Array.from({ length: 15 }, (_, i): V3 => [
      x + Math.cos((i / 14) * TAU) * R * 1.12,
      y + R * 1.7 + Math.sin((i / 14) * TAU) * R * 0.4,
      z + Math.sin((i / 14) * TAU) * R * 1.12
    ]),
    R * 0.05,
    ZLATO,
    3
  );
}
/** Raketa na šikmé stopě: pomník před školou nebo na střeše. */
function raketa(x: number, y: number, z: number, h: number, c: Cl, c2: Cl) {
  const L = 0.3 * h;
  // stopa z plechu se sbíhá k raketě
  for (const s of [-1, 1])
    nos(g, [x - L * 1.1 + s * 0.22, y, z + s * 0.1], [x + s * 0.03, y + h * 0.62, z], 0.16, 0.2, '#a9aeae', { cap: false, e: -0.3 });
  g.push()
    .t(x, y + h * 0.6, z)
    .rz(-0.42);
  g.lathe(
    [
      [0.02, 0],
      [h * 0.05, 0.02],
      [h * 0.062, h * 0.12],
      [h * 0.055, h * 0.24],
      [h * 0.028, h * 0.34],
      [0, h * 0.4]
    ],
    hx(c),
    { seg: 9, e: -0.35 }
  );
  g.pop();
  g.push()
    .t(x, y + h * 0.6, z)
    .rz(-0.42);
  for (let i = 0; i < 4; i++) {
    g.push().ry((i * PI) / 2 + 0.5);
    for (const s of [0, 1])
      s
        ? t3(g, [h * 0.05, h * 0.12, 0], [h * 0.05, 0, 0], [h * 0.14, -h * 0.05, 0], c2)
        : t3(g, [h * 0.05, 0, 0], [h * 0.05, h * 0.12, 0], [h * 0.14, -h * 0.05, 0], c2);
    g.pop();
  }
  g.pop();
}
/** Velké kostky s písmeny a míč: hračky u zdi. */
function kostky(x: number, z: number) {
  const P = [
    ['А', '#b0392c'],
    ['Б', '#2f6f92'],
    ['В', '#c8923c']
  ];
  P.forEach(([ch, c], i) => {
    const X = x + (i === 2 ? 0.5 : i * 1.05),
      Y = i === 2 ? 0.92 : 0;
    g.push()
      .t(X, Y, z)
      .ry(vs * r.f(-0.25, 0.3));
    kr(-0.46, 0, 0.46, 0.92, -0.46, 0.46, c, dk(c, 1.15));
    pismo(ch, 0, 0.2, 0.47, 0.54, '#e4dfd0');
    naStit(vs * 0.465, -0.46, 0.46, () => pismo(ch, 0.46, 0.2, 0.005, 0.54, '#e4dfd0'));
    g.pop();
  });
}
/** Balkon s plnou nebo tyčovou zábranou; na zdi od x0 do x1 na úrovni podlahy y. */
function balkon(S: Sloh, x0: number, x1: number, y: number, hl: number, c: Cl, typ: number) {
  kb(x0, y - 0.18, x1, y, 0, hl, dk(S.li, 0.85), { s: true });
  if (typ === 0) {
    kb(x0, y + 0.08, x1, y + 0.92, hl - 0.1, hl, c, { s: true });
    pl(x0, y + 0.4, x1, y + 0.52, hl + 0.012, S.li);
    bok(vs > 0 ? x1 : x0, y + 0.08, y + 0.92, 0, hl, dk(c, 0.8));
  } else {
    tycky(x0 + 0.03, x1 - 0.03, y + 0.05, y + 0.95, hl - 0.04, S.tm, 0.2);
    for (const q of [0.05, 0.92])
      trub(
        [
          [vs > 0 ? x1 : x0, y + q, 0],
          [vs > 0 ? x1 : x0, y + q, hl - 0.04]
        ],
        0.03,
        S.tm,
        3
      );
  }
  if (zima) (previs(x0, x1, y + 0.95, hl, 0.09), ledy(x0, x1, y - 0.18, hl, 0.9));
}
KDO.skola = (d, S) => {
  const { b } = d,
    N = b.floors,
    typ = (S.p >> 1) % 3,
    ves = [S.oz, S.oz2, S.c2, S.li],
    cx = vstup(b),
    qv = vRun(b),
    H = N * FH + 0.5,
    mod = S.nad === 'plocha',
    { L, D } = blok(d, S, {
      H,
      riz: [[qv.a, qv.b, 1.1]],
      rizC: S.c2,
      kde: (q, f, w) =>
        q.type === 'schody'
          ? { t: 'luxfer', w: 2.3 }
          : q.type === 'trida' || q.type === 'kancelar'
            ? { t: 'okno', n: Math.round(w / 2.65), w: 1.85, y0: 0.75, y1: 2.35, tab: 'trida', obl: null }
            : hasWindow(q.type)
              ? undefined
              : f
                ? { t: 'slepe', n: 2 }
                : { t: 'male', n: 2 },
      patro: (f, R) => {
        // barevné parapety jako pastelky
        if (S.mat === 'srub') return;
        R.forEach(q => {
          if (cx > q.a && cx < q.b) return;
          if (q.type !== 'trida' && q.type !== 'kancelar') return;
          const n = Math.round((q.b - q.a) / 2.65),
            w = (q.b - q.a) / n;
          for (let i = 0; i < n; i++) {
            const x = q.a + (i + 0.5) * w,
              c = ves[(i + f + S.p) % (typ === 1 ? 4 : 2)];
            pl(x - 0.92, 0.14, x + 0.92, 0.62, 0.035, c, 0.92, 1.05, 0.05);
          }
        });
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        const w = 1.75;
        kb(cx - w, 2.5, cx + w, 2.74, 0, 1, S.li, { s: true });
        pl(cx - w, 2.54, cx + w, 2.7, 1.012, S.oz);
        for (const s of [-1, 1]) sloup(S, cx + s * (w - 0.24), 0, 2.5, 0.78, 0.32, S.li, S.sl === 'beton' ? 'pilir' : S.sl);
        for (const s of [-1, 1]) lampa(cx + s * 1.35, 1.9, 0.02);
        if (zima) (previs(cx - w, cx + w, 2.74, 0.98, 0.13), ledy(cx - w, cx + w, 2.5, 1, 1));
      },
      okS: N > 2 ? [] : [0.14, 0.86],
      stit: (W, H2) => {
        const h = Math.min(H2 - 1.5, 6.6),
          w = N > 2 ? 6.2 : 4.6;
        obraz(S, ['kniha', 'raketa', 'atom'][S.p % 3], W / 2, (H2 - h) / 2 + 0.2, w, h, b.ruin);
      }
    });
  na(0, 0, D, () => {
    for (const [a, e] of [
      [0, qv.a],
      [qv.b, L]
    ])
      S.pas(a, e, H - 0.62, 0.55);
    const u = cx > L / 2 ? 2.6 : L - 3.8;
    kostky(u, 0.8);
  });
  const { T } = krov(S, 0, L, 0, D, H, { h: mod ? undefined : S.id === 'vsibir' || S.id === 'pobalti' ? 5 : Math.min(3.8, S.sk * D * 0.5) }),
    // věž nad schodištěm: 0 zvonice kraje, 1 zeměkoule, 2 raketa
    y1 = H + (typ === 0 ? 3.4 : mod ? 1.9 : 3.6),
    zv = D + 1.1,
    Rv = (qv.b - qv.a) / 2;
  hmota(S, cx - Rv, cx + Rv, zv - 2 * Rv, zv, H, y1, S.c2, (w, h, st) => {
    if (typ === 0) hodinyS(w / 2, h * 0.6, 0.95, 0.05);
    else if (!st) S.znak(w / 2, h * 0.5, 0.75, 0.04);
  });
  if (typ === 0) hlava(S, cx, zv - Rv, y1, Rv, 3.6);
  else {
    kr(cx - Rv - 0.15, y1, cx + Rv + 0.15, y1 + 0.2, zv - 2 * Rv - 0.15, zv + 0.15, S.li);
    typ === 1 ? globus(cx, y1 + 0.2, zv - Rv, 1.5, '#3f7a9c', '#8a9a5c', S.tm) : raketa(cx + 0.4, y1 + 0.2, zv - Rv, 5.4, '#c9ccc6', S.oz2);
    if (zima) na(0, 0, zv + 0.15, () => previs(cx - Rv, cx + Rv, y1 + 0.2, 0, 0.13));
  }
  // nápis vedle věže na delší straně
  const s = cx > L / 2 ? -1 : 1,
    xn = cx + s * (Rv + 5.3);
  if (mod) {
    const nap = b.name ?? 'ШКОЛА',
      [x, h] = vedleVeze(nap, 1.35, cx, Rv, L);
    stresniNapis(nap, x, H + (S.plo.h ?? 0.8), D - 0.05, h, S.oz2 === S.li ? S.oz : '#ffb04a', { e: 1, mrtve: 0.15 });
    svetlik(cx - s * (L * 0.2), H + 0.05, D * 0.42, 4, 2.4);
    vybav(d, S, 1, L - 1, 1, D - 2.5, H, {
      n: 2,
      kom: 1,
      kour: 0.6,
      volno: [
        [cx - Rv - 0.6, cx + Rv + 0.6],
        [cx - s * L * 0.2 - 2.4, cx - s * L * 0.2 + 2.4]
      ]
    });
  } else {
    celo(S, xn, H, D + 0.3, 4.2, S.id === 'pobalti' ? 4.2 : 2.7, T, (hh, zz) =>
      deskaNapis(b.name ?? 'ШКОЛА', 0, 0.36, 0.14 + zz, 0.95, '#ffb04a', dk(S.tm, 0.7), S.li, { e: 1, mrtve: 0.15 })
    );
    for (const k of [0.12, 0.88]) komin(L * k, H + 0.8, D * 0.38, 2.6, S.komin, { w: 0.9, hlava: S.li, kour: r.ch(0.5) ? 1 : 0 });
  }
};
KDO.poliklinika = (d, S) => {
  const { b } = d,
    N = b.floors,
    lek = b.name === 'АПТЕКА',
    zel = S.id === 'dalny' || S.id === 'asie' || S.id === 'zsibir' ? '#4fe0c0' : '#58e07a',
    ZE = S.id === 'jih' || S.id === 'stred' || S.id === 'povolzi' ? '#4f8a78' : S.oz,
    cx = vstup(b),
    qv = vRun(b),
    H = N * FH + 0.35,
    mod = S.nad === 'plocha',
    { L, D } = blok(d, S, {
      H,
      riz: [[qv.a, qv.b, 0.9]],
      rizC: S.li,
      zed: (f, i) => (f === 0 && S.mat !== 'srub' ? S.c2 : S.c),
      kde: (q, f) =>
        q.type === 'schody'
          ? { t: 'luxfer', w: 2.6 }
          : f === 0 && hasWindow(q.type)
            ? { t: 'vitrina', holy: true, y0: 0.5 }
            : hasWindow(q.type)
              ? undefined
              : f % 2 === 0
                ? { t: 'male', n: 2 }
                : { t: 'slepe', n: 2 },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        kb(cx - 2.1, 2.46, cx + 2.1, 2.78, 0, 1.2, S.li, { s: true });
        pl(cx - 2.1, 2.52, cx + 2.1, 2.72, 1.212, ZE);
        for (const s of [-1, 1]) sloup(S, cx + s * 1.8, 0, 2.46, 0.94, 0.3, S.li, 'pilir');
        for (const s of [-1, 1]) lampa(cx + s * 1.38, 1.85, 0.02, '#d8f0c8', 0.8);
        if (zima) (previs(cx - 2.1, cx + 2.1, 2.78, 1.18, 0.13), ledy(cx - 2.1, cx + 2.1, 2.46, 1.2, 1));
        // nájezd pro kočárky a vozíky
        const y = 0.42;
        for (const [a, e] of [[1.15, 4.4]]) {
          const s = vs > 0 ? -1 : 1;
          mn(
            s > 0
              ? [
                  [cx + a, 0],
                  [cx + e, 0],
                  [cx + a, y]
                ]
              : [
                  [cx - e, 0],
                  [cx - a, 0],
                  [cx - a, y]
                ],
            1.02,
            dk(S.sokl, 0.85)
          );
          q4(
            g,
            ...((s > 0
              ? [
                  [cx + a, y, 1.02],
                  [cx + e, 0, 1.02],
                  [cx + e, 0, 0.1],
                  [cx + a, y, 0.1]
                ]
              : [
                  [cx - e, 0, 1.02],
                  [cx - a, y, 1.02],
                  [cx - a, y, 0.1],
                  [cx - e, 0, 0.1]
                ]) as [V3, V3, V3, V3]),
            '#8b8778'
          );
          trubky(
            [
              [cx + s * a, y, 1],
              [cx + s * e, 0, 1]
            ],
            0.85,
            '#b9beb8'
          );
        }
      },
      okS: N > 2 ? [] : [0.12, 0.88],
      stit: (W, H2) => {
        const h = Math.min(H2 - 1.4, 7);
        obraz(S, 'had', W / 2, (H2 - h) / 2 + 0.1, Math.min(5.4, h * 0.95), h, b.ruin);
      }
    });
  na(0, 0, D, () => {
    for (const [a, e] of [
      [0, qv.a],
      [qv.b, L]
    ]) {
      S.pas(a, e, H - 0.6, 0.5);
      kb(a, FH - 0.14, e, FH + 0.12, 0, 0.32, S.li, { s: true });
      for (let f = 2; f < N; f++) S.mat !== 'srub' && pl(a, f * FH - 0.1, e, f * FH + 0.06, 0.02, ZE);
    }
    // svítící kříž na konzole u rohu, vidět z ulice i shora
    const x = vs > 0 ? L - 0.9 : 0.9;
    for (const q of [-0.4, 0.4])
      trub(
        [
          [x, FH + 1.3 + q, 0],
          [x, FH + 1.3 + q, 0.62]
        ],
        0.045,
        S.tm,
        4
      );
    krizZ(x, FH + 1.35, 0.7, 0.72, zel, 1);
  });
  const { T } = krov(S, 0, L, 0, D, H, { h: mod ? undefined : S.id === 'vsibir' || S.id === 'pobalti' ? 4.6 : Math.min(3.4, S.sk * D * 0.5) }),
    zv = D + 0.9,
    Rv = (qv.b - qv.a) / 2,
    y1 = H + (mod ? 2.4 : 3.2),
    nap = b.name ?? 'ПОЛИКЛИНИКА';
  hmota(
    S,
    cx - Rv,
    cx + Rv,
    zv - 3.4,
    zv,
    H,
    y1,
    S.li,
    (w, h, st) => {
      if (!st)
        for (let i = 0; i < 5; i++)
          pl(
            0.45 + (i * (w - 0.9)) / 5 + 0.06,
            0.3,
            0.45 + ((i + 1) * (w - 0.9)) / 5 - 0.06,
            h - 0.5,
            0.03,
            i % 2 ? '#4a6b74' : '#3f5c66',
            0.8,
            1.3,
            0.1,
            -0.8
          );
    },
    { mat: S.mat === 'srub' ? 'desky' : 'hladka' }
  );
  kr(cx - Rv - 0.2, y1, cx + Rv + 0.2, y1 + 0.2, zv - 3.6, zv + 0.2, ZE);
  // velký kříž na střeše
  for (const s of [-1, 1])
    trub(
      [
        [cx + s * 0.4, y1 + 0.2, zv - 1.4],
        [cx + s * 0.4, y1 + 1.2, zv - 1.4]
      ],
      0.08,
      S.tm,
      4
    );
  krizZ(cx, y1 + 2.15, zv - 1.4, 1.45, zel, 1);
  if (mod) {
    const [x, h] = vedleVeze(nap, 1.4, cx, Rv, L);
    if (lek) stresniNapis(nap, x, H + 0.8, D - 0.05, h, zel, { e: 1, mrtve: 0.12 });
    else na(0, 0, zv + 0.02, () => deskaNapis(nap, cx, H - 0.35, 0.3, 0.86, zel, '#26332f', S.li, { e: 0.9, mrtve: 0.15 }));
    chladic(L * 0.16, H + 0.05, D * 0.4);
    vybav(d, S, 1, L - 1, 1, D - 2.5, H, {
      n: 1,
      kom: 0,
      volno: [
        [cx - Rv - 0.6, cx + Rv + 0.6],
        [L * 0.1, L * 0.22]
      ]
    });
  } else {
    na(0, 0, zv + 0.02, () => deskaNapis(nap, cx, H - 0.2, 0.34, lek ? 1.05 : 0.86, zel, '#26332f', S.li, { e: 0.9, mrtve: 0.15 }));
    for (const x of [L * 0.18, L * 0.82])
      S.id === 'pobalti' || S.id === 'vsibir'
        ? komin(x, H + 1.4, D * 0.4, 2.4, S.komin, { w: 0.85, hlava: S.li, kour: r.ch(0.5) ? 0.9 : 0 })
        : vikyr(x, H + 0.45, D + 0.1, T, 1.7, 1.15, 0.7, { zed: S.c, ram: S.ram, kr: { ...S.kr, plachta: undefined }, lem: S.li, tvar: 'oblouk' });
  }
  if (b.ruin > 0.3) pytlovka(cx > L / 2 ? 0.6 : L - 5.4, cx > L / 2 ? 5.4 : L - 0.6, D + 1.2, 3);
};
KDO.nemocnice = (d, S) => {
  const { b } = d,
    N = b.floors,
    ti = S.id === 'jih' || S.id === 'stred' || S.id === 'povolzi' || S.id === 'pobalti' ? '#4f8a86' : S.oz,
    bila = mx(S.c, S.li, S.mat === 'hladka' ? 0.55 : 0),
    sv = '#5cf0c8',
    H = N * FH + 0.35,
    mod = S.nad === 'plocha' || N > 3,
    cx = vstup(b),
    typB = S.p % 2,
    { L, D } = blok(d, S, {
      H,
      c: bila,
      zed: f => (f === 0 && S.mat !== 'srub' ? S.c2 : bila),
      okraj: 3.1,
      kde: (q, f, w) =>
        f === 0
          ? hasWindow(q.type)
            ? { t: 'vitrina', holy: true, y0: 0.6, n: Math.round(w / 2.6) }
            : { t: 'male' }
          : q.type === 'operace'
            ? { t: 'pas', y0: 0.7, y1: 2.35, n: 4 }
            : { t: 'okno', n: Math.round(w / 2.4), w: 1.5, obl: S.obl === undefined ? undefined : null },
      patro: (f, R) => {
        if (!f) return;
        for (const q of R)
          if (q.type === 'luzka') {
            balkon(S, q.a + 0.35, q.b - 0.35, 0, 0.95, (f + (q.a > cx ? 1 : 0)) % 2 ? ti : S.li, typB);
            for (const x of [q.a + 0.3, q.b - 0.3]) kb(x - 0.1, 0, x + 0.1, FH - 0.18, 0, 0.95, S.li, { v: true });
          } else if (S.mat !== 'srub') pl(q.a + 0.1, 0.16, q.b - 0.1, 0.42, 0.03, ti, 0.95, 1.05);
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        // zasklené zádveří po stranách
        for (const s of [-1, 1]) {
          const [a, e] = s < 0 ? [cx - 2.9, cx - 1.15] : [cx + 1.15, cx + 2.9];
          pl(a, 0.5, e, 2.4, 0.03, '#3a5058', 0.8, 1.4, 0.1, -0.9);
          for (let i = 0; i <= 2; i++) kb(lp(a, e, i / 2) - 0.05, 0.5, lp(a, e, i / 2) + 0.05, 2.4, 0.02, 0.1, S.ram);
          kb(a, 0, e, 0.5, 0, 0.12, S.sokl);
          lampa(cx + s * 1.5, 2.05, 0.05, '#ff6a4a', 0.9);
        }
        // přístřešek pro sanitky
        kb(cx - 3.6, 2.6, cx + 3.6, 3, 0, 2, S.li, { s: true, t: '#9c9d98' });
        pl(cx - 3.6, 2.66, cx + 3.6, 2.94, 2.012, ti);
        for (const s of [-1, 1]) sloup(S, cx + s * 3.2, 0, 2.6, 1.7, 0.4, S.li, 'pilir');
        if (zima) (previs(cx - 3.6, cx + 3.6, 3, 1.98, 0.16), ledy(cx - 3.6, cx + 3.6, 2.6, 2, 1.3));
      },
      okS: [0.2, 0.8],
      okSv: { t: 'okno', w: 1.2 },
      stit: (W, H2) => {
        const h = Math.min(H2 - 2.4, 6.4);
        obraz(S, 'had', W / 2, (H2 - h) / 2 + 0.4, 5, h, b.ruin);
      }
    });
  na(0, 0, D, () => {
    S.pas(0, L, H - 0.58, 0.5);
    // křížek na stříšce
    krizZ(cx, 3.72, 1.9, 0.62, sv, 1);
    const u = cx > L / 2 ? 3 : L - 3;
    // nosítka a kyslíkové lahve
    kb(u - 1, 0.1, u + 0.9, 0.42, 0.5, 1.1, '#6d6a5a', { t: '#c9c4b2' });
    for (let i = 0; i < 4; i++)
      g.at(u + 1.5 + i * 0.32, 0, 0.45, g =>
        g.lathe(
          [
            [0.13, 0],
            [0.13, 1.15],
            [0.06, 1.3],
            [0.05, 1.42],
            [0, 1.44]
          ],
          hx(i % 2 ? '#3f6f92' : '#5d7a86'),
          { seg: 7, e: -0.2 }
        )
      );
  });
  const nap = b.name ?? 'БОЛЬНИЦА';
  if (mod) {
    plocha(0, L, 0, D, H, { ...S.plo });
    const hs = 2.7;
    // strojovna a schodišťová hlava s křížem
    hmota(S, cx - 3.2, cx + 3.2, 1.6, 7.4, H, H + hs, S.c2, (w, h, st) => {
      if (!st) for (const s of [0.2, 0.8]) pl(w * s - 0.5, 0.7, w * s + 0.5, 1.8, 0.03, '#2a363c', 0.8, 1.3, 0.1, -0.8);
    });
    for (const s of [-1, 1])
      trub(
        [
          [cx + s * 0.7, H + hs, 4.6],
          [cx + s * 0.7, H + hs + 1.4, 4.6]
        ],
        0.1,
        S.tm,
        4
      );
    krizZ(cx, H + hs + 2.55, 4.7, 1.9, sv, 1.05);
    const wn = sirkaP(nap, 1.6) / 2 + 0.7;
    stresniNapis(nap, cx > L / 2 ? wn : L - wn, H + (S.plo.h ?? 0.8), D - 0.1, 1.6, sv, { e: 1, mrtve: 0.16 });
    chladic(L * 0.16, H + 0.05, D * 0.36);
    chladic(L * 0.23, H + 0.05, D * 0.36);
    nadrz(L * 0.86, H + 0.05, D * 0.35, 1.25, 1.8, mx(ti, '#8d9190', 0.4), { pas: S.li });
    vybav(d, S, 1, L - 1, 1, D - 3, H, {
      n: 1,
      kom: 1,
      kour: 0.8,
      volno: [
        [cx - 4, cx + 4],
        [L * 0.1, L * 0.3],
        [L * 0.79, L * 0.93]
      ]
    });
  } else {
    const { T } = krov(S, 0, L, 0, D, H, { h: S.id === 'vsibir' || S.id === 'pobalti' ? 5.2 : Math.min(3.8, S.sk * D * 0.5) });
    celo(S, cx, H, D + 0.25, 4.6, S.id === 'pobalti' ? 4.8 : 3.4, T, (hh, zz) => {
      deskaNapis(nap, 0, 0.34, 0.14 + zz, 0.86, sv, '#26332f', S.li, { e: 1, mrtve: 0.2 });
    });
    for (const s of [-1, 1])
      trub(
        [
          [cx + s * 0.5, H + 2, D * 0.5],
          [cx + s * 0.5, H + 6.4, D * 0.5]
        ],
        0.09,
        S.tm,
        4
      );
    krizZ(cx, H + (S.id === 'pobalti' || S.id === 'vsibir' ? 7.4 : 6.2), D * 0.5, 1.6, sv, 1.05);
    for (const x of [L * 0.14, L * 0.86]) komin(x, H + 0.9, D * 0.38, 2.8, S.komin, { w: 0.95, hlava: S.li, kour: r.ch(0.6) ? 1 : 0 });
  }
};

// ═════════════ úřad, kulturní dům, nádraží ═════════════
/** Trám nad sloupy s ozdobným pásem a nápisem. */
function tram(S: Sloh, x0: number, x1: number, y: number, h: number, z0: number, z1: number, nap?: string, barva: Cl = '#ffb860', pred = 0) {
  kr(x0, y, x1, y + h, z0, z1, S.li);
  q4(g, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], dk(S.li, 0.45));
  na(0, 0, z1, () => {
    kb(x0 - 0.12, y + h - 0.16, x1 + 0.12, y + h, 0, 0.18, S.li, { s: true });
    if (nap) {
      // deska předsazená před římsu, aby ji přesah štítu nezakryl
      const hp = Math.min(1.12, (x1 - x0 - 1.8) / sirkaP(nap, 1)),
        w = sirkaP(nap, hp) / 2 + 0.5,
        m = (x0 + x1) / 2;
      S.pas(x0, x1, y + 0.1, h - 0.3);
      kb(m - w, y - 0.12, m + w, y + hp + 0.24, 0, pred + 0.12, dk(S.tm, 0.75), { s: true, b: true });
      for (const q of [y - 0.12, y + hp + 0.16]) pl(m - w, q, m + w, q + 0.08, pred + 0.13, S.li);
      pismo(nap, m, y + 0.06, pred + 0.15, hp, barva, { e: 1, mrtve: 0.14, hl: 0.03 });
    } else S.pas(x0, x1, y + 0.1, h - 0.3);
  });
  // bok trámu: zapuštěné pole v barvě zdi, ať nevypadá jako holý klín
  naStit(
    vs > 0 ? x1 : x0,
    z0,
    z1,
    () => (
      pl(0.14, y + 0.12, z1 - z0 - 0.14, y + h - 0.26, 0.02, dk(S.c, 0.8)),
      kb(0, y + h - 0.16, z1 - z0 + 0.12, y + h, 0, 0.12, S.li, { s: true })
    )
  );
  if (zima) na(0, 0, z1, () => (previs(x0, x1, y + h, 0.16, 0.14), ledy(x0, x1, y + 0.02, 0, 1.2)));
}
/** Lyra: znak kultury na štít nebo střechu. */
function lyraS(x: number, y: number, z: number, h: number, c: Cl) {
  const P = (s: number): V3[] =>
    [
      [0.1, 0.06],
      [0.34, 0.12],
      [0.42, 0.34],
      [0.26, 0.56],
      [0.24, 0.76],
      [0.4, 0.96]
    ].map(([a, q]): V3 => [x + s * a * h, y + q * h, z]);
  for (const s of [-1, 1]) trub(P(s), h * 0.055, c, 5);
  trub(
    [
      [x - h * 0.3, y + h * 0.84, z],
      [x + h * 0.3, y + h * 0.84, z]
    ],
    h * 0.035,
    c,
    4
  );
  for (const q of [-0.12, -0.04, 0.04, 0.12])
    trub(
      [
        [x + q * h, y + h * 0.1, z],
        [x + q * h, y + h * 0.84, z]
      ],
      h * 0.013,
      c,
      3
    );
  kr(x - h * 0.24, y, x + h * 0.24, y + h * 0.09, z - h * 0.08, z + h * 0.08, c);
}
/** Socha na podstavci: jen silueta postavy s tím, co drží. */
function socha(x: number, y: number, z: number, h: number, c: Cl, typ: number) {
  g.at(x, y, z, g => {
    g.lathe(
      [
        [h * 0.16, 0],
        [h * 0.13, h * 0.2],
        [h * 0.1, h * 0.46],
        [h * 0.13, h * 0.68],
        [h * 0.05, h * 0.8],
        [0, h * 0.81]
      ],
      hx(c),
      { seg: 7 }
    );
    g.at(0, h * 0.88, 0, g => g.sph(h * 0.075, hx(c), { seg: 7 }));
  });
  const R = h * 0.042;
  if (typ === 0) {
    // ruka zvednutá s koulí (hvězdou)
    trub(
      [
        [x + vs * h * 0.1, y + h * 0.7, z],
        [x + vs * h * 0.24, y + h * 0.9, z],
        [x + vs * h * 0.26, y + h * 1.12, z]
      ],
      R,
      c,
      4
    );
    g.at(x + vs * h * 0.26, y + h * 1.18, z, g => g.sph(h * 0.075, hx(ZLATO), { seg: 6, e: -0.4 }));
    trub(
      [
        [x - vs * h * 0.1, y + h * 0.7, z],
        [x - vs * h * 0.18, y + h * 0.44, z + 0.05]
      ],
      R,
      c,
      4
    );
  } else {
    trub(
      [
        [x - h * 0.1, y + h * 0.7, z],
        [x - h * 0.16, y + h * 0.5, z + h * 0.1],
        [x + h * 0.02, y + h * 0.52, z + h * 0.16]
      ],
      R,
      c,
      4
    );
    trub(
      [
        [x + h * 0.1, y + h * 0.7, z],
        [x + h * 0.16, y + h * 0.5, z + h * 0.1],
        [x, y + h * 0.52, z + h * 0.16]
      ],
      R,
      c,
      4
    );
    kr(x - h * 0.13, y + h * 0.5, x + h * 0.13, y + h * 0.68, z + h * 0.14, z + h * 0.18, dk(c, 1.25));
  }
}
/** Vývěska s plakátem: barevné plochy bez písma. */
function vyveska(S: Sloh, x: number, y: number, w: number, h: number, z: number, sv = 0) {
  kb(x - w / 2 - 0.09, y - 0.09, x + w / 2 + 0.09, y + h + 0.09, 0, z, S.tm, { b: true });
  const k = r.int(0, 3),
    c = r.pick(['#a8402c', '#2f6f86', '#c8923c', '#4c7a56']),
    c2 = r.pick(['#e0d8c0', '#d9b04a']);
  pl(x - w / 2, y, x + w / 2, y + h, z + 0.01, c, 0.85, 1.05, 0.05, sv);
  if (k === 0)
    (kruh(x, y + h * 0.6, w * 0.3, z + 0.016, c2, 10),
      mn(
        [
          [x - w * 0.4, y + h * 0.1],
          [x + w * 0.4, y + h * 0.1],
          [x, y + h * 0.55]
        ],
        z + 0.02,
        dk(c, 0.55)
      ));
  else if (k === 1)
    for (let i = 0; i < 4; i++)
      pl(x - w * 0.4, y + h * (0.12 + i * 0.2), x + w * (0.4 - (i % 3) * 0.2), y + h * (0.22 + i * 0.2), z + 0.016, i % 2 ? c2 : '#2a2622');
  else if (k === 2)
    (mn(
      [
        [x - w * 0.42, y + h * 0.2],
        [x + w * 0.1, y + h * 0.2],
        [x + w * 0.42, y + h * 0.9],
        [x - w * 0.1, y + h * 0.9]
      ],
      z + 0.016,
      c2
    ),
      kruh(x + w * 0.2, y + h * 0.3, w * 0.18, z + 0.02, '#2a2622', 8));
  else (cipata(x, y + h * 0.58, w * 0.36, z + 0.016, c2, 8, 0.5), pl(x - w * 0.4, y + h * 0.1, x + w * 0.4, y + h * 0.2, z + 0.016, c2));
}
KDO.urad = (d, S) => {
  const { b } = d,
    posta = b.name === 'ПОЧТА',
    N = b.floors,
    cx = vstup(b),
    typ = (S.p >> 1) % 2,
    mod = S.nad === 'plocha',
    H = N * FH + 0.55,
    P = 6.3,
    kon = typ ? 2 * FH : H,
    ro: [number, number] = vs > 0 ? [b.L - 4.6, b.L] : [0, 4.6],
    hs = Math.abs((ro[0] + ro[1]) / 2 - cx) > P + 2.3 && typ === 1,
    zp = 1.45,
    { L, D } = blok(d, S, {
      H,
      riz: hs ? [[ro[0], ro[1], 0.7]] : [],
      rizC: S.c2,
      kde: (q, f, w) =>
        f === 0 && (q.type === 'prepazky' || q.type === 'cekarna')
          ? { t: 'vitrina', y0: 0.62, n: Math.max(1, Math.round(w / 2.5)), holy: true }
          : q.type === 'zasedacka' || q.type === 'reditel'
            ? { t: 'okno', w: 1.5, y0: 0.4, y1: 2.42, tab: S.tab === 'devet' ? 'devet' : 'vys' }
            : undefined,
      vchod: cx => {
        dvere(cx, S.vo.dv, 'kazety', { c2: ZLATO });
        for (const s of [-1, 1]) (kb(cx + s * 1.3 - 0.2, 0, cx + s * 1.3 + 0.2, 2.55, 0, 0.24, S.li), lucerna(cx + s * 1.3, 1.9, 0.26));
        kb(cx - 1.65, 2.42, cx + 1.65, 2.72, 0, 0.4, S.li, { s: true });
        // schránky
        if (posta)
          for (let i = 0; i < 3; i++)
            (kb(cx + vs * 2.1 + i * 0.52 - 0.2, 0.95, cx + vs * 2.1 + i * 0.52 + 0.2, 1.55, 0, 0.32, '#2f5f92', { t: '#3f74ac', b: true }),
              pl(cx + vs * 2.1 + i * 0.52 - 0.13, 1.4, cx + vs * 2.1 + i * 0.52 + 0.13, 1.45, 0.33, '#10181f'));
      },
      okS: hs ? [0.15, 0.41, 0.835] : [0.2, 0.5, 0.8],
      stit: (W, H2) => {
        S.pas(0, W, H2 - 0.75, 0.62);
        if (hs) return;
      }
    }),
    Zp = D + zp,
    X = [-P + 0.35, -3.9, -1.65, 1.65, 3.9, P - 0.35].map(q => cx + q);
  // sloupy a trám
  sloupy(S, X, 0, kon - (typ ? 0.1 : 0.9), Zp - 0.42, 0.72);
  na(0, 0, D, () => {
    for (const s of [-1, 1]) kb(cx + s * (P - 0.35) - 0.36, 0, cx + s * (P - 0.35) + 0.36, kon - 0.9, 0, 0.16, S.li);
    for (const [a, e] of [
      [0, cx - P],
      [cx + P, L]
    ]) {
      S.pas(a, hs && vs > 0 ? Math.min(e, ro[0]) : e, H - 0.72, 0.6);
      kb(a, FH - 0.12, e, FH + 0.1, 0, 0.16, S.li, { s: true });
    }
  });
  const nap = b.name ?? 'ГОРСОВЕТ';
  if (typ) {
    // terasa nad podloubím
    tram(S, cx - P, cx + P, kon - 0.95, 1.05, D, Zp, nap, undefined, 0.22);
    na(0, 0, Zp, () => balustra(cx - P, cx + P, kon + 0.1, S.li, S.id === 'jih' || S.id === 'stred' ? vaza(S.li) : undefined));
    for (const s of [-1, 1]) prapor(cx + s * (P - 0.6), kon + 0.1, Zp - 0.5, 4.2, s > 0 ? S.oz : S.oz2, S.li);
    na(0, 0, D, () => S.pas(cx - P, cx + P, H - 0.72, 0.6));
  } else tram(S, cx - P, cx + P, H - 0.95, 1.05, D, Zp, nap, undefined, 0.42);
  const { T } = krov(S, 0, L, 0, D, H, {
    h: mod ? undefined : S.id === 'pobalti' || S.id === 'vsibir' ? 5.4 : Math.min(4, S.sk * D * 0.5),
    znak: true
  });
  const hT = 2.1;
  if (!typ) {
    celo(S, cx, H + (T ? 0.1 : 0.1), Zp - 0.1, P, S.id === 'pobalti' ? 5.4 : 3.5, T, hh => S.znak(0, hh * 0.42, hh * 0.27, 0.03), { pred: zp - 0.1 });
    // věž s hodinami za štítem
    const zv = D * 0.52,
      y1 = H + (mod ? 6.6 : 8.2);
    vezS(S, cx, zv, H, y1, hT, 4.4, (w, h, st) => {
      hodinyS(w / 2, h - 1.65, 1.15, 0.06);
      for (const k of [0.3, 0.7]) pl(w * k - 0.24, h - 5, w * k + 0.24, h - 3.4, 0.03, '#1b2126', 0.8, 1.2);
    });
  } else if (hs) {
    const xm = (ro[0] + ro[1]) / 2,
      zv = D + 0.7 - 2.3,
      y1 = H + 4.8;
    vezS(S, xm, zv, H, y1, 2.3, 4.8, (w, h, st) => {
      hodinyS(w / 2, h * 0.52, 1.25, 0.06);
      if (S.mat !== 'srub') S.pas(0.35, w - 0.35, 0.1, 0.6);
    });
  } else {
    const zv = D * 0.5,
      y1 = H + (mod ? 5 : 7);
    vezS(S, cx, zv, H, y1, 2.2, 4.6, (w, h) => hodinyS(w / 2, h - 1.75, 1.2, 0.06));
  }
  if (mod)
    vybav(d, S, 1, L - 1, 1.5, D - 2, H, {
      n: 1,
      kom: 1,
      volno: [
        [cx - 3, cx + 3],
        [ro[0] - 0.4, ro[1] + 0.4]
      ]
    });
  else {
    const s = cx > L / 2 ? -1 : 1;
    for (const k of [P + 2, P + 6]) {
      const x = cx + s * k;
      if (x > 1.4 && x < L - 1.4 && !(hs && x > ro[0] - 1.2 && x < ro[1] + 1.2))
        S.id === 'vsibir'
          ? komin(x, H + 1.6, D * 0.42, 3, S.komin, { w: 0.9, hlava: S.li })
          : vikyr(x, H + 0.5, D + 0.08, T, 1.7, 1.2, 0.8, { zed: S.c, ram: S.ram, kr: { ...S.kr, plachta: undefined }, lem: S.li, tvar: 'oblouk' });
    }
  }
  if (b.ruin > 0.3) pytlovka(cx + (cx > L / 2 ? -P - 4.6 : P + 0.6), cx + (cx > L / 2 ? -P - 0.6 : P + 4.6), D + 1.3, 4);
};
KDO.kulturak = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    mod = S.nad === 'plocha',
    typ = mod && S.id !== 'asie' && S.id !== 'kavkaz' && S.id !== 'pobalti' && S.id !== 'ural' ? S.p % 2 : 0,
    H = b.floors * FH + 1.1,
    zp = 1.9,
    P = 8.6,
    nap = b.name ?? 'КЛУБ',
    obr = S.p % 4 < 2 ? 'masky' : 'noty',
    { L, D } = blok(d, S, {
      H,
      zed: (f, i, q) => (q.type === 'foyer' ? S.c2 : S.c),
      kde: (q, f, w) =>
        q.type === 'foyer'
          ? { t: 'vitrina', y0: 0.3, holy: true }
          : f === 0 && q.type === 'satna'
            ? { t: 'nic' }
            : q.type === 'trida' || q.type === 'hudebna'
              ? { t: 'okno', n: Math.round(w / 2.5), w: 1.55, y0: 0.4, y1: 2.5, tab: 'vys' }
              : undefined,
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        for (const s of [-1, 1]) lucerna(cx + s * 1.32, 1.9, 0.05);
        kb(cx - 1.6, 2.36, cx + 1.6, 2.66, 0, 0.4, S.oz, { s: true });
      },
      okS: [],
      stit: (W, H2) => {
        const h = H2 - 1.5;
        obraz(S, obr, W / 2, 0.7, 6.4, h - 0.2, b.ruin);
        for (const u of [0.1, 0.9]) kb(W * u - 0.3, 0, W * u + 0.3, H2, 0, 0.2, S.li, { v: true });
      }
    }),
    Zp = D + zp,
    x0 = cx - P,
    x1 = cx + P;
  na(0, 0, D, () => {
    for (const [a, e] of [
      [0, x0],
      [x1, L]
    ]) {
      S.pas(a, e, H - 0.75, 0.62);
    }
    for (const q of runs(patro(b, 0, 0), 'F'))
      if (q.type === 'satna') {
        const a = Math.max(0.3, q.a > cx ? x1 : q.a),
          e = Math.min(L - 0.3, q.a > cx ? q.b : x0);
        for (const k of [0.27, 0.73]) vyveska(S, lp(a, e, k), 0.6, 1.35, 1.8, 0.1, 0.22);
      }
  });
  // jevištní věž vzadu je nejvyšší
  const vj = H + (mod ? 4.6 : 6.4);
  hmota(S, cx - 6.4, cx + 6.4, 0.9, 6.9, H, vj, S.c, (w, h, st) => {
    S.pas(0.2, w - 0.2, h - 1.15, 0.8);
    if (S.mat !== 'srub') for (const u of st ? [0.5] : [0.14, 0.38, 0.62, 0.86]) pl(w * u - 0.34, 0.5, w * u + 0.34, h - 1.5, 0.02, dk(S.c, 0.8));
  });
  if (mod) {
    kr(cx - 6.6, vj, cx + 6.6, vj + 0.3, 0.7, 7.1, S.li);
    vetrak(cx - 3, vj + 0.3, 3.4, S.c2, 1.6, 1.3);
    vetrak(cx + 2.4, vj + 0.3, 3.4, S.c2, 1.6, 1.3);
  } else krov(S, cx - 6.4, cx + 6.4, 0.9, 6.9, vj, { h: 2.4, pr: 0.35, nad: 'valba' });
  if (typ === 1) {
    // moderní dům: skládaná střecha nese písmena, pod ní prosklené průčelí
    plocha(0, L, 0, D, H, { ...S.plo, h: 0.5, tvar: 'rovna' });
    const n = 7,
      w = (2 * P) / n;
    skladana(x0, x1, D - 5, Zp + 0.05, H + 0.15, 1.35, n, '#b4b6af', S.oz, S.li);
    for (let i = 0; i <= n; i++)
      if (Math.abs(x0 + i * w - cx) > 1.35) sloup(S, x0 + i * w + (i ? (i === n ? -0.2 : 0) : 0.2), 0, H, Zp - 0.45, 0.46, S.li, 'beton');
    stresniNapis(nap, cx, H + 1, Zp - 1.6, nap.length > 6 ? 1.35 : 2.1, r.pick(['#ff6a3c', '#ffb04a', '#6fd0ff']), { e: 1, mrtve: 0.18, noha: 0.9 });
    lyraS(cx + vs * 5.6, vj + 0.3, 6.4, 2.6, ZLATO);
  } else {
    const n = 8,
      X = rozsir(x0 + 0.5, x1 - 0.5, n),
      A = X.map((x, i) => (i === 3 ? Math.min(x, cx - 1.55) : i === 4 ? Math.max(x, cx + 1.55) : x));
    sloupy(S, A, 0, H - 1.05, Zp - 0.45, 0.82);
    tram(S, x0, x1, H - 1.1, 1.25, D, Zp, nap, undefined, 0.42);
    const { T } = krov(S, 0, L, 0, D, H, { h: mod ? undefined : Math.min(4.2, S.sk * D * 0.5) }),
      h = S.id === 'pobalti' ? 5.4 : 3.7;
    celo(
      S,
      cx,
      H + 0.15,
      Zp - 0.05,
      P,
      h,
      T,
      (hh, zz) => {
        // reliéf ve štítu
        const R = hh * 0.3;
        S.znak(0, hh * 0.4, R, 0.04);
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++)
            if (1.5 + R + i * 1.5 < P * (1 - 0.55)) kos(s * (R + 0.9 + i * 1.1), hh * 0.24, 0.6, hh * 0.24, 0.05, i % 2 ? S.oz : S.oz2);
      },
      { pred: zp - 0.05 }
    );
    if (S.id !== 'vsibir' && S.id !== 'asie') {
      // sochy na krajích trámu, lyra na vrcholu
      const cs = S.id === 'ural' ? '#6a8a7a' : dk(S.li, 0.92);
      for (const s of [-1, 1])
        (kr(cx + s * (P - 0.5) - 0.42, H + 0.15, cx + s * (P - 0.5) + 0.42, H + 0.8, Zp - 0.9, Zp - 0.06, S.li),
          socha(cx + s * (P - 0.5), H + 0.8, Zp - 0.48, 2.1, cs, s > 0 ? 0 : 1));
    }
    lyraS(cx, H + 0.1 + h * (S.id === 'zsibir' ? 0.84 : 0.95), Zp - 0.4, 1.9, ZLATO);
    if (mod) vybav(d, S, 1, L - 1, 1.5, D - 3, H, { n: 0, kom: 0, volno: [[cx - 7, cx + 7]] });
  }
};
/** Hlava řídicí věže: ochoz, kabina ze skla rozevřená nahoru, plochá střecha s radarem, rukávem a červeným světlem. */
function ridici(S: Sloh, x: number, z: number, y: number, R: number, on: boolean) {
  const n = 8,
    B = (i: number, q: number, h: number): V3 => [x + Math.cos(((i + 0.5) / n) * TAU) * R * q, y + h, z + Math.sin(((i + 0.5) / n) * TAU) * R * q],
    // rohy, na které je z kamery vidět, popořadě
    K = Array.from({ length: n }, (_, i) => i + (vs > 0 ? 6 : 0)).filter(
      i => Math.sin(((i + 0.5) / n) * TAU) + vs * Math.cos(((i + 0.5) / n) * TAU) > -0.7
    );
  g.push()
    .t(x, y, z)
    .ry(PI / n);
  g.cyl(R * 1.62, R * 1.4, 0.26, hx(S.li), { seg: n });
  g.at(0, 0.26, 0, g => g.cyl(R * 1.1, R * 1.1, 0.6, hx(S.c2), { seg: n, open: true }));
  g.at(0, 0.86, 0, g => g.cyl(R * 1.36, R * 1.12, 1.5, hx(on ? '#7a5426' : '#2a3c46'), { seg: n, open: true, e: on ? 1.15 : -0.9, ao: 0 }));
  g.at(0, 2.36, 0, g => g.cyl(R * 1.52, R * 1.58, 0.32, hx(S.li), { seg: n, top: hx(S.kr.c) }));
  g.pop();
  for (const i of K) (trub([B(i, 1.13, 0.86), B(i, 1.37, 2.36)], 0.055, S.ram, 4), trub([B(i, 1.11, 0.26), B(i, 1.11, 0.88)], 0.05, S.li, 4));
  trubky(
    K.map(i => B(i, 1.54, 0.26)),
    0.85,
    S.tm,
    9
  );
  if (zima)
    for (let i = 0; i < K.length - 1; i++) {
      const [a, b] = [B(K[i], 1.56, 2.36), B(K[i + 1], 1.56, 2.36)];
      for (let k = 0; k < 3; k++)
        if (r.ch(0.7)) {
          const t = (k + r.f(0.2, 0.8)) / 3;
          g.at(lp(a[0], b[0], t), a[1] - r.f(0.3, 0.6), lp(a[2], b[2], t), g =>
            g.lathe(
              [
                [0, 0],
                [0.05, 0.6]
              ],
              '#b9cdd8',
              { seg: 4, e: -0.6 },
              false
            )
          );
        }
    }
  const Y = y + 2.68;
  // otočný radar
  kr(x - 0.22, Y, x + 0.22, Y + 0.5, z - 0.22, z + 0.22, '#8d9190');
  g.push()
    .t(x, Y + 0.5, z)
    .ry(vs * PI * 0.25 + r.f(-0.3, 0.3));
  g.rx(-0.18);
  kb(-1.25, 0, 1.25, 0.42, -0.1, 0.06, '#d8d4c6', { b: true });
  for (let i = -4; i <= 4; i++) pl(i * 0.27 - 0.02, 0.03, i * 0.27 + 0.02, 0.39, 0.075, '#8a8d88');
  g.pop();
  cervene(x - vs * R * 0.95, Y, z + R * 0.5, 1.5);
  antena(x + vs * R * 0.2, Y, z - R * 0.95, 2.6);
  rukav(x + vs * R * 0.9, Y, z - R * 0.2, 2.4, '#d85a2c');
}
KDO.nadrazi = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    mod = S.nad === 'plocha',
    H = b.floors * FH + 0.45,
    P = 5.7,
    ph = 0.8,
    HH = H + 2.1,
    s = cx > b.L / 2 ? -1 : 1,
    Rv = 1.75,
    xv = cx + s * (P + Rv),
    nap = b.name ?? 'ВОКЗАЛ',
    // stejná budova slouží i letišti: místo hodinové věže má řídicí věž
    let_ = nap === 'АЭРОПОРТ',
    { L, D } = blok(d, S, {
      H,
      riz: [
        [cx - P, cx + P, ph],
        [xv - Rv, xv + Rv, ph + 0.35]
      ],
      rizC: S.c2,
      okraj: 1.9,
      mimo: f => (f ? [[cx - P, cx + P]] : []),
      kde: (q, f, w) => (f === 0 ? { t: 'vitrina', y0: 0.7, holy: true } : undefined),
      navic: (f, K, R) => {
        if (f !== 1) return;
        // tři velká oblouková okna haly
        for (const [i, k] of [-3.4, 0, 3.4].entries()) {
          const x = cx + k,
            w = i === 1 ? 2.7 : 2.3,
            q = R.find(q => x > q.a && x < q.b),
            y0 = 0.25,
            y1 = 2.62;
          if (!q) continue;
          const st = stavOkna(b.ruin);
          K.ot.push([x - w / 2, y0, x + w / 2, y1]);
          sviti(d, 0, f, q, x - w / 2, FH + y0, x + w / 2, FH + y1, ph, false, st);
          K.potom.push(() =>
            na(0, 0, ph, () => {
              okno(x - w / 2, y0, x + w / 2, y1, st, S.ram, mrizka(4, 3), { zed: S.c2, par: S.li, strop: FH, klid: true });
              // slepý oblouk nad oknem s paprsky
              const A = oblouk(w, w / 2, S.obl && S.obl > 0 ? S.obl : 0, 8);
              for (let k = 0; k < A.length - 1; k++)
                t3(
                  g,
                  [x, y1, 0.02],
                  [x + A[k + 1][0], y1 + A[k + 1][1], 0.02],
                  [x + A[k][0], y1 + A[k][1], 0.02],
                  k % 2 ? '#2f4450' : '#3d5561',
                  undefined,
                  undefined,
                  -0.8
                );
              for (const t of [2, 4, 6]) cara(x, y1, x + A[t][0], y1 + A[t][1], 0.07, 0.035, S.ram);
              lemO(x, y1, A, 0.24, 0.1, S.li, 0.09, dk(S.li, 0.86));
              for (const e of [-1, 1]) kb(x + e * (w / 2 + 0.12) - 0.12, y0 - 0.1, x + e * (w / 2 + 0.12) + 0.12, y1, 0, 0.1, S.li);
            })
          );
        }
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        kb(cx - 2.6, 2.46, cx + 2.6, 2.74, 0, 1.2, S.li, { s: true });
        pl(cx - 2.6, 2.51, cx + 2.6, 2.7, 1.212, S.oz);
        for (const e of [-1, 1])
          (trub(
            [
              [cx + e * 2.3, 2.74, 1.1],
              [cx + e * 2.3, 3.7, 0.03]
            ],
            0.04,
            S.tm,
            3
          ),
            lampa(cx + e * 1.45, 1.85, 0.02));
        if (zima) (previs(cx - 2.6, cx + 2.6, 2.74, 1.18, 0.12), ledy(cx - 2.6, cx + 2.6, 2.46, 1.2, 1));
      },
      okS: [],
      stit: (W, H2) => obraz(S, let_ ? 'letadlo' : 'vlak', W / 2, 0.8, 5.6, H2 - 1.7, b.ruin)
    });
  // hala nad křídly: zeď vyšší než patra
  const ZH = D + ph;
  na(0, 0, D, () => {
    for (const [a, e] of [
      [0, Math.min(cx - P, xv - Rv)],
      [Math.max(cx + P, xv + Rv), L]
    ])
      if (e - a > 0.6) S.pas(a, e, H - 0.62, 0.52);
  });
  hmota(S, cx - P, cx + P, 0.4, ZH, H, HH, S.c2, (w, h, st) => {
    if (st) {
      S.pas(0.2, w - 0.2, h - 1.1, 0.7);
      return;
    }
    S.pas(0.2, w - 0.2, h - 0.86, 0.6);
  });
  const kv: KO2 = { h: mod ? undefined : Math.min(4.4, S.sk * (D + ph) * 0.46), pr: 0.4 };
  let T = 0;
  if (mod) valena(cx - P, cx + P, 0.4, ZH, HH, 2.6, S.kr.c, { zebra: S.li, lem: S.li, der: S.kr.der, pr: 0.25 });
  else T = krov(S, cx - P, cx + P, 0.4, ZH, HH, kv).T;
  if (mod) naStit(vs > 0 ? cx + P : cx - P, 0.4, ZH, () => oblCelo(0, D + ph - 0.4, HH, 2.5, S.c));
  // čelo s hodinami nad vchodem
  celo(
    S,
    cx,
    HH,
    ZH + 0.12,
    3.5,
    S.id === 'pobalti' ? 5 : 3.6,
    mod ? 0 : T,
    (hh, zz) => na(0, 0, zz * 0.2, () => hodinyS(0, Math.min(hh * 0.46, 1.6), Math.min(1.2, hh * 0.34), 0.05)),
    { tl: mod ? 1.6 : 0.5, pred: 0.12 }
  );
  // křídla
  const kr1 = s > 0 ? [cx + P, L] : [0, cx - P],
    kr2 = s > 0 ? [0, cx - P] : [cx + P, L];
  for (const [a, e] of [kr1, kr2])
    if (e - a > 0.8) {
      if (mod || e - a < 3) plocha(a, e, 0, D, H, { ...S.plo, h: 0.6, kon: [a === 0, e === L], tvar: e - a < 4 ? 'rovna' : S.plo.tvar });
      else krov(S, a, e, 0, D, H, { h: Math.min(3.2, S.sk * D * 0.42), pr: 0.45, znak: true, nad: S.nad === 'valba' ? 'valba' : S.nad });
    }
  // věž vedle haly
  if (let_) {
    const yv = HH + 3.6;
    vezik(xv - Rv, xv + Rv, D + ph + 0.35 - 2 * Rv, D + ph + 0.35, H, yv, S.c2, (w, h) => {
      if (S.mat !== 'hladka') zdivo(S.mat, 0, w, 0, h, [], S.c2, S.m * 1.3);
      na(0, 0, S.mat === 'srub' ? 0.11 * S.m + 0.03 : 0, () => {
        // letištní šachovnice pod ochozem
        vzor(0, h - 1.75, w, 1.4, 0.7, 0.04, (i, k) => ((i + k) % 2 ? '#c2412c' : '#ded9ca'), 0.06, 1);
        for (const y of [h - 1.83, h - 0.35]) kb(-0.05, y, w + 0.05, y + 0.1, 0, 0.09, S.li, { s: true });
        pl(w / 2 - 0.3, h - 3.4, w / 2 + 0.3, h - 2.3, 0.03, '#1b2126', 0.8, 1.2);
      });
    });
    ridici(S, xv, D + ph + 0.35 - Rv, yv, Rv, b.ruin < 0.6);
  } else
    vezS(S, xv, D + ph + 0.35 - Rv, H, HH + 4.4, Rv, 4.2, (w, h) => {
      hodinyS(w / 2, h - 1.5, 0.98, 0.06);
      pl(w / 2 - 0.22, h - 4.6, w / 2 + 0.22, h - 3.1, 0.03, '#1b2126', 0.8, 1.2);
    });
  // nástupištní přístřešek podél delšího křídla
  const [pa, pe] = s > 0 ? [xv + Rv + 0.25, L - 0.2] : [0.2, xv - Rv - 0.25];
  na(0, 0, D, () => {
    striska(S, pa, pe, 2.72, 1.9);
    for (const x of rozsir(pa + 0.4, pe - 0.4, Math.max(2, Math.round((pe - pa) / 3.6)))) sloup(S, x, 0, 2.72, 1.62, 0.22, S.tm, 'ocel');
    // lavičky a zavazadla
    for (const k of [0.3, 0.68]) {
      const x = lp(pa, pe, k);
      kb(x - 0.85, 0.42, x + 0.85, 0.52, 0.42, 0.9, '#7a5a3a', { s: true });
      kb(x - 0.85, 0.62, x + 0.85, 0.98, 0.38, 0.45, '#7a5a3a', { s: true });
      for (const q of [-0.7, 0.7]) kb(x + q - 0.05, 0, x + q + 0.05, 0.42, 0.44, 0.86, '#3a3a38', { v: true });
    }
    const x = lp(pa, pe, 0.5);
    for (const [q, w, h, c] of [
      [-0.3, 0.6, 0.45, '#6a4026'],
      [0.35, 0.46, 0.62, '#4d5a3f']
    ] as const)
      kb(x + q - w / 2, 0, x + q + w / 2, h, 0.6, 0.9, c, { b: true });
  });
  // věž před průčelím by zakryla krajní písmeno, nápis od ní proto uhne
  const na0 = pa + (s > 0 && vs < 0 ? 1.5 : 0),
    ne0 = pe - (s < 0 && vs > 0 ? 1.5 : 0);
  // na krátké křídlo by se vešla jen drobná písmena, to jde nápis radši na halu pod hodiny
  const hn = Math.min(1.45, (ne0 - na0 - 0.4) / sirkaP(nap, 1));
  if (mod && hn > 1.05) stresniNapis(nap, (na0 + ne0) / 2, H + 0.6, D - 0.1, hn, '#ffb04a', { e: 1, mrtve: 0.15 });
  else na(0, 0, ZH + 0.1, () => deskaNapis(nap, cx, H + 0.62, 0.12, 0.95, '#ffb04a', dk(S.tm, 0.7), S.li, { e: 1, mrtve: 0.15 }));
};

// ═════════════ továrna, sklad, kotelna ═════════════
/** Materiál a barva hospodářské stavby: srub se na halu nehodí, bere prkna. */
const halaMat = (S: Sloh): Mat => (S.mat === 'srub' ? 'desky' : S.mat);
/** Velká posuvná vrata s číslem; pootevřít = kousek zeje. */
function vrata(S: Sloh, x: number, w: number, h: number, z: number, c: Cl, cis: string, o: { posun?: number; kos?: boolean } = {}) {
  const p = o.posun ?? 0,
    a = x - w / 2 + p,
    e = x + w / 2 + p;
  kb(x - w / 2 - 0.3, h, x + w / 2 + Math.abs(p) + 0.3, h + 0.2, z, z + 0.24, S.tm, { s: true });
  for (const s of [-1, 1]) {
    const X0 = s < 0 ? a : (a + e) / 2 + 0.02,
      X1 = s < 0 ? (a + e) / 2 - 0.02 : e;
    for (let i = 0, n = Math.round((X1 - X0) / 0.32); i < n; i++)
      pl(lp(X0, X1, i / n) + 0.012, 0.04, lp(X0, X1, (i + 1) / n) - 0.012, h, z + 0.08, od(c, 0.12), 0.72, 1.02);
    for (const y of [0.14, h * 0.5, h - 0.16]) kb(X0, y - 0.09, X1, y + 0.09, z + 0.08, z + 0.13, S.tm);
    if (o.kos !== false) {
      cara(X0 + 0.08, 0.2, X1 - 0.08, h * 0.5 - 0.1, 0.14, z + 0.135, S.tm);
      cara(X0 + 0.08, h * 0.5 + 0.1, X1 - 0.08, h - 0.2, 0.14, z + 0.135, S.tm);
    }
  }
  if (cis) {
    kruh((a + e) / 2, h * 0.62, Math.min(0.62, h * 0.2), z + 0.15, S.li, 12);
    pismo(cis, (a + e) / 2, h * 0.62 - Math.min(0.42, h * 0.14), z + 0.17, Math.min(0.84, h * 0.28), S.tm, { t: 1.4 });
  }
}
/** Šedová střecha: zuby souběžné s průčelím, prosklené dopředu; okna zubů svítí do krajiny. */
function sedova(d: Dum, S: Sloh, x0: number, x1: number, z0: number, z1: number, y: number, h: number, n: number, q: Run) {
  const w = (z1 - z0) / n,
    ruin = d.b.ruin;
  for (let k = 0; k < n; k++) {
    const zb = z1 - k * w,
      za = zb - w;
    // sklo
    na(0, 0, zb, () => {
      const m = Math.max(2, Math.round((x1 - x0) / 3)),
        s = (x1 - x0) / m,
        ot: Otvor[] = Array.from({ length: m }, (_, i) => [x0 + i * s + 0.22, y + 0.28, x0 + (i + 1) * s - 0.22, y + h - 0.2]);
      kusy(x0, x1, y, y + h, ot, (a, e, ya, yb) => pl(a, ya, e, yb, 0, S.li, 0.86, 1));
      ot.forEach(o => {
        const st = stavOkna(ruin);
        sviti(d, 0, q.b > 0 ? 1 : 0, q, ...o, zb - d.b.D, false, st);
        tovOkno(...o, st, S);
      });
      if (zima) (previs(x0, x1, y + h + 0.06, 0.1, 0.17), ledy(x0, x1, y + h - 0.1, 0.12, 1.4));
    });
    // záda zubu
    krytina([x1 + 0.12, y + 0.02, za], [x0 - 0.12, y + 0.02, za], [x0 - 0.12, y + h + 0.06, zb + 0.14], [x1 + 0.12, y + h + 0.06, zb + 0.14], {
      ...S.kr,
      typ: 'plech',
      plachta: undefined,
      m: 1.5
    });
    q4(g, [x0, y + h - 0.02, zb + 0.14], [x1, y + h - 0.02, zb + 0.14], [x1, y, za], [x0, y, za], '#24211d');
    na(0, 0, zb + 0.14, () => pl(x0 - 0.12, y + h - 0.12, x1 + 0.12, y + h + 0.08, 0, S.tm));
  }
}
/** Zubatý štít pod šedovou střechou; kreslí se uvnitř naStit (hloubka od z0). */
function sedStit(mat: Mat, z0: number, z1: number, D: number, y: number, h: number, n: number, c: Cl, li: Cl, m: number) {
  const f = (z: number) => (vs < 0 ? z : D - z),
    w = (z1 - z0) / n;
  // naStit měří u od přední hrany u pravého boku, od zadní u levého
  for (let k = 0; k < n; k++) {
    const zb = z1 - k * w,
      za = zb - w,
      A = f(za),
      B = f(zb),
      P: V2[] =
        vs < 0
          ? [
              [A, y],
              [B, y],
              [B, y + h]
            ]
          : [
              [B, y],
              [A, y],
              [B, y + h]
            ];
    mn(P, 0, dk(c, 0.98));
    cara(A, y + 0.02, B, y + h - 0.05, 0.2, 0.05, li);
    kb(B - 0.12, y, B + 0.12, y + h + 0.05, 0, 0.08, li, { v: true });
    if (h > 1.4) kruh(lp(A, B, 0.72), y + h * 0.33, h * 0.17, 0.02, '#232a2e', 8);
  }
}
/** Odlučovač prachu: kužel na nohách s potrubím. */
function cyklon(x: number, y: number, z: number, h: number, R: number, c: Cl) {
  for (const [a, b] of [
    [-1, 1],
    [1, 1],
    [1, -1]
  ])
    trub(
      [
        [x + a * R * 0.9, y, z + b * R * 0.9],
        [x + a * R * 0.9, y + h * 0.62, z + b * R * 0.9]
      ],
      0.06,
      '#4a4038',
      4
    );
  g.push().t(x, y + h * 0.16, z);
  g.lathe(
    [
      [R * 0.18, 0],
      [R * 0.95, h * 0.44],
      [R, h * 0.46],
      [R, h * 0.74],
      [R * 0.4, h * 0.8],
      [R * 0.4, h * 0.92],
      [0, h * 0.93]
    ],
    hx(c),
    { seg: 10, e: -0.2 }
  );
  g.pop();
}
/** Hromada (uhlí, písek, obilí): nepravidelný kužel. */
function kupa(x: number, z: number, R: number, h: number, c: Cl, kus = 6) {
  const f = r.f(0, 30);
  bane(
    x,
    z,
    0,
    R,
    h,
    [
      [1, 0],
      [0.82, 0.2],
      [0.56, 0.52],
      [0.3, 0.82],
      [0, 1]
    ],
    (u, v) => dk(c, 0.75 + 0.7 * nz2(u * 9 + f, v * 6 + f)),
    11,
    0
  );
  for (let i = 0; i < kus; i++) {
    const a = r.f(-0.4, PI + 0.4),
      q = R * r.f(0.9, 1.25);
    g.at(x + Math.cos(a) * q, 0.06, z + Math.sin(a) * q * 0.7, g => g.sph(r.f(0.07, 0.15), hx(dk(c, r.f(0.8, 1.5))), { seg: 4 }));
  }
}
KDO.tovarna = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    mat = halaMat(S),
    N = b.floors,
    R1 = runs(patro(b, 0, 1), 'F'),
    qv = R1.find(q => q.type === 'velin') ?? R1[0],
    qp = R1.find(q => q.type === 'hala_pec') ?? R1[1],
    vlevo = qv.a < 1,
    [ha, he] = vlevo ? [qv.b, b.L] : [0, qv.a],
    H = N * FH + 0.5,
    HV = H + 3.1,
    naps = b.name ?? 'ЗАВОД',
    viditVelin = vs > 0 ? !vlevo : vlevo,
    { D } = blok(d, S, {
      H,
      mat,
      riz: [[qv.a, qv.b, 0.5]],
      rizC: S.c2,
      okraj: 2.4,
      kde: (q, f, w) =>
        q.type === 'velin' || q.type === 'satna_p'
          ? { t: 'okno', n: Math.max(1, Math.round(w / 2.4)), w: 1.6, tab: S.tab === 'devet' ? 'devet' : 'dvoj', obl: null }
          : { t: 'tov', n: Math.max(1, Math.round(w / 3)), y0: f ? 0.2 : 0.55, y1: 2.65 },
      patro: () => {
        // ocelové nebo zděné pilíře haly
        krat(ha, he, 3, (x, i, w) => {
          const X = x - w / 2;
          if (i && Math.abs(X - cx) > 1.6) kb(X - 0.2, 0, X + 0.2, FH, 0, 0.2, S.li, { v: true });
        });
      },
      vchod: cx => {
        // vrátka ve velkých vratech
        const w = 2;
        for (const s of [-1, 1]) {
          const [a, e] = s < 0 ? [cx - w, cx - 1.05] : [cx + 1.05, cx + w];
          pl(a, 0, e, 2.62, 0.06, S.oz, 0.75, 1);
          for (let i = 0; i < 4; i++) pl(a, 0.3 + i * 0.6, e, 0.42 + i * 0.6, 0.066, dk(S.oz, 0.6));
        }
        pl(cx - 1.05, 2.3, cx + 1.05, 2.62, 0.06, S.oz);
        dvere(cx, '#3f4648', 'sklo');
        for (const s of [-1, 1]) kb(cx + s * 2.12 - 0.12, 0, cx + s * 2.12 + 0.12, 2.8, 0, 0.26, S.tm);
        kb(cx - 2.3, 2.62, cx + 2.3, 2.82, 0, 0.5, S.tm, { s: true });
        // výstražné pruhy
        for (let i = 0; i < 9; i++) pl(cx - 2.2 + i * 0.49, 2.65, cx - 2.2 + i * 0.49 + 0.25, 2.79, 0.512, '#d0a038');
        lampa(cx - 1.4, 2.9, 0.1);
      },
      okS: viditVelin ? [0.12, 0.88] : [0.17, 0.5, 0.83],
      okSv: viditVelin ? { t: 'okno', w: 1.3, obl: null } : { t: 'tov', w: 2.6, y0: 0.4, y1: 2.55 },
      stit: (W, H2) => {
        if (viditVelin) obraz(S, 'pec', W / 2, 0.8, 7, 6.2, b.ruin, { px: 0.32 });
        else sedStit(mat, 0, W, W, H2, 1.9, 3, S.c, S.li, S.m);
      }
    });
  na(0, 0, D, () => {
    S.pas(ha, he, H - 0.62, 0.5);
    for (const k of [0, 1]) kb(ha, FH - 0.16 + k * 0, he, FH + 0.04, 0, 0.14, S.li);
  });
  // velín: věž o patro výš s nápisem a vodojemem
  const zv = D + 0.5;
  hmota(
    S,
    qv.a,
    qv.b,
    0.2,
    zv,
    H,
    HV,
    S.c2,
    (w, h, st) => {
      if (st) {
        if (viditVelin) S.pas(0.2, w - 0.2, h - 1, 0.66);
        return;
      }
      pl(0.4, 0.5, w - 0.4, h - 0.55, 0.03, dk(S.tm, 0.7));
      for (const q of [0.5, h - 0.65]) pl(0.4, q, w - 0.4, q + 0.1, 0.04, S.li);
      pismo(naps, w / 2, 0.85, 0.08, Math.min(1.35, (w - 1.4) / sirkaP(naps, 1)), '#ff7a3c', { e: 1, mrtve: 0.16, hl: 0.06 });
    },
    { mat }
  );
  if (S.nad === 'plocha') plocha(qv.a, qv.b, 0.2, zv, HV, { ...S.plo, h: 0.6, tvar: 'rovna' });
  else krov(S, qv.a, qv.b, 0.2, zv, HV, { h: 2.6, nad: 'valba', pr: 0.4 });
  const xm = (qv.a + qv.b) / 2;
  if (S.nad === 'plocha') {
    nadrz(xm - 2.4, HV + 0.05, D * 0.45, 1.5, 2.1, mx(S.c2, '#8d9190', 0.35), { nohy: 1.8, pas: S.oz, strecha: S.kop });
    cervene(xm - 2.4, HV + 4.4, D * 0.45, 1.2);
    chladic(xm + 2.4, HV + 0.05, D * 0.4);
  }
  sedova(d, S, ha, he, 0, D, H, 1.9, 3, qp);
  // hřbetní větráky na zubech, potrubí a odlučovač
  for (let i = 0; i < 3; i++) vetrak(lp(ha, he, 0.16 + i * 0.3), H + 0.75, D - 14 / 3 - 2.6 - (i % 2) * 4.6, '#8a8d88', 1, 1.2);
  const sm = vlevo ? 1 : -1,
    kx = vlevo ? he - 3 : ha + 3;
  kominV(S, kx, 2.2, H, 15.5, 1.05, { kour: b.ruin < 0.6 ? 1.9 : 0 });
  kominV(S, kx - sm * 5.4, 2.4, H, 12.5, 0.95, { kour: r.ch(0.4) ? 1.4 : 0 });
  if (S.p & 1) kominV(S, kx - sm * 10.4, 2.4, H, 10.5, 0.55, { ocel: true });
  // potrubí přes průčelí od velínu k druhému konci
  const ty = H + 0.62,
    zt = D + 0.62;
  teplovod(
    [
      [lp(ha, he, vlevo ? 0.02 : 0.98), 1.1 + H * 0.5, D + 0.4],
      [lp(ha, he, vlevo ? 0.04 : 0.96), ty * 0.55 + 0.2, zt],
      [lp(ha, he, vlevo ? 0.96 : 0.04), ty * 0.55 + 0.2, zt],
      [lp(ha, he, vlevo ? 0.97 : 0.03), 0, zt]
    ],
    0.24,
    S.id === 'ural' ? '#8a6a50' : '#9a9d98'
  );
  cyklon(vlevo ? he - 1.5 : ha + 1.5, 0, D + 1, 5.4, 0.72, mx(S.oz2, '#8d9190', 0.5));
  na(0, 0, D, () => {
    const u = lp(ha, he, vlevo ? 0.72 : 0.28);
    hromada(u, 1.1, 5, 1.7);
  });
};
KDO.sklad = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    mat: Mat = S.mat === 'srub' ? 'srub' : S.mat === 'cihla' || S.mat === 'kvadry' ? S.mat : S.p & 2 ? 'desky' : 'prkna',
    c = mat === 'desky' || mat === 'prkna' ? mx(S.c, S.v === 1 ? S.oz : '#8a7a62', 0.35) : S.c,
    H = 4.7,
    R0 = runs(patro(b, 0, 0), 'F'),
    qv = R0.find(q => q.type === 'sklad_v') ?? R0[0],
    // osy vrat: rovnoměrně, kolem vchodu volno
    V = [3.1, 9, 14.9, 21]
      .map(x => (qv.a < 1 ? x : b.L - x))
      .filter(x => Math.abs(x - cx) > 3.4)
      .sort((p, q) => p - q),
    ote = V.findIndex(() => r.ch(0.4)),
    { L, D } = blok(d, S, {
      H,
      mat,
      c,
      sokl: 0.35,
      kde: () => ({ t: 'nic' }),
      navic: (f, K, R) => {
        // nadsvětlíky mezi vraty; tudy je v noci vidět, že uvnitř někdo je
        V.forEach((x, i) => {
          const q = R.find(q => x > q.a && x < q.b)!,
            st = stavOkna(b.ruin),
            w = 2.7;
          K.ot.push([x - w / 2, 3.55, x + w / 2, 4.3]);
          sviti(d, 0, 0, q, x - w / 2, 3.55, x + w / 2, 4.3, 0, false, st);
          K.potom.push(() => tovOkno(x - w / 2, 3.55, x + w / 2, 4.3, st, S));
          if (i === ote) {
            // pootevřená vrata
            K.ot.push([x - 1.5, 0, x - 0.4, 3]);
            sviti(d, 0, 0, q, x - 1.5, 0.95, x - 0.4, 2.95, 0, false, 'dark');
            K.potom.push(() => {
              pl(x - 1.5, 0, x - 0.4, 3, -0.24, '#0f0d0b');
              if (vs > 0) bok(x - 1.5, 0, 3, -0.24, 0, dk(c, 0.5));
            });
          }
        });
        const w = 1.9,
          y0 = 3.45;
        const st = stavOkna(b.ruin),
          q = R.find(q => cx > q.a && cx < q.b)!;
        K.ot.push([cx - w / 2, y0, cx + w / 2, 4.3]);
        sviti(d, 0, 0, q, cx - w / 2, y0, cx + w / 2, 4.3, 0, false, st);
        K.potom.push(() => tovOkno(cx - w / 2, y0, cx + w / 2, 4.3, st, S));
      },
      vchod: cx => {
        dvere(cx, S.oz, 'prkna', { c2: S.li });
        for (const s of [-1, 1]) kb(cx + s * 1.22 - 0.14, 0, cx + s * 1.22 + 0.14, 2.6, 0, 0.18, S.li);
        kb(cx - 1.36, 2.32, cx + 1.36, 2.6, 0, 0.22, S.li);
        kb(cx - 1.6, 2.78, cx + 1.6, 2.92, 0, 1.1, S.kr.c, { s: true });
        for (const s of [-1, 1])
          trub(
            [
              [cx + s * 1.45, 2.1, 0.02],
              [cx + s * 1.45, 2.8, 1]
            ],
            0.05,
            S.tm,
            3
          );
        lampa(cx, 2.42, 0.2);
        if (zima) (previs(cx - 1.6, cx + 1.6, 2.92, 1.08, 0.12), ledy(cx - 1.6, cx + 1.6, 2.78, 1.1, 1));
      },
      okS: [],
      stit: (W, H2) => {
        obraz(S, 'sip', W * 0.5, 0.8, 4.4, 3.2, b.ruin, { px: 0.22 });
        for (const u of [0.02, 0.27, 0.73, 0.98]) kb(W * u - 0.14, 0, W * u + 0.14, H2, 0, 0.14, S.tm, { v: true });
      }
    });
  na(0, 0, D, () => {
    S.pas(0, L, H - 0.36, 0.34);
    V.forEach((x, i) => {
      vrata(S, x, 3, 3, i === ote ? 0.05 : 0.02, [S.oz, S.oz2][i % 2], String(i + 1), { posun: i === ote ? 1.15 : 0 });
      lampa(x, 3.12, 0.06, '#ffb45a', i === ote ? 1 : 0.7);
      // stříška nad vraty
      kb(x - 1.9, 3.42, x + 1.9, 3.5, 0, 0.7, S.kr.c, { s: true });
      if (zima) previs(x - 1.9, x + 1.9, 3.5, 0.68, 0.1);
      // rampa s pneumatikami
      const a = x - 2.3,
        e = x + 2.3;
      kb(a, 0, e, 0.95, 0.02, 1.75, '#7d7a70', { t: '#96938a', k: 0.75, s: false });
      pl(a, 0.78, e, 0.95, 1.76, '#c09a34');
      for (let k = 0; k < 9; k++) if (k % 2) pl(a + (k * (e - a)) / 9, 0.78, a + ((k + 1) * (e - a)) / 9, 0.95, 1.766, '#24221f');
      for (const s of [-1.4, 0, 1.4]) prsten(x + s, 0.42, 0.13, 0.33, 1.8, '#1d1c1a', 9, '#2a2826');
      if (r.ch(0.75)) g.at(x + (i === ote ? 1.4 : r.f(-1.5, 1.5)), 0.95, 0, () => hromadaNa(1.1, r.int(1, 3)));
    });
    // paleta u rohu
    hromada(V[0] > 3.5 ? 1.2 : L - 1.4, 0.7, 2, 0.4);
  });
  const h = S.id === 'vsibir' || S.id === 'pobalti' || S.id === 'ukraj' ? 4.4 : S.id === 'asie' ? 0 : 2.9,
    nap = b.name ?? 'СКЛАД';
  if (h) {
    const { T } = krov(S, 0, L, 0, D, H, { nad: 'sedlo', h, pr: 0.7, c });
    // hřebenové větráky
    for (const k of [0.17, 0.5, 0.83]) {
      const x = L * k;
      kr(x - 1.1, H + h - 0.5, x + 1.1, H + h + 0.75, D / 2 - 0.6, D / 2 + 0.6, dk(S.kr.c, 0.8));
      na(x, 0, D / 2 + 0.605, () => {
        for (let q = 0; q < 4; q++) pl(-0.95, H + h - 0.05 + q * 0.18, 0.95, H + h + 0.05 + q * 0.18, 0, '#1b1a18');
      });
      krytina(
        [x - 1.35, H + h + 0.66, D / 2 + 0.9],
        [x + 1.35, H + h + 0.66, D / 2 + 0.9],
        [x + 1.35, H + h + 1.2, D / 2],
        [x - 1.35, H + h + 1.2, D / 2],
        { ...S.kr, der: 0, plachta: undefined }
      );
      krytina(
        [x + 1.35, H + h + 0.66, D / 2 - 0.9],
        [x - 1.35, H + h + 0.66, D / 2 - 0.9],
        [x - 1.35, H + h + 1.2, D / 2],
        [x + 1.35, H + h + 1.2, D / 2],
        { ...S.kr, der: 0, plachta: undefined }
      );
      naStit(x + vs * 1.3, D / 2 - 0.6, D / 2 + 0.6, () =>
        mn(
          [
            [-0.25, H + h + 0.66],
            [1.45, H + h + 0.66],
            [0.6, H + h + 1.16]
          ],
          0,
          dk(S.kr.c, 0.7)
        )
      );
    }
    stresniNapis(nap, cx > L / 2 ? L * 0.27 : L * 0.73, H + 0.55 - 0.5 * T + 0.25, D - 0.1, 1.45, S.id === 'dalny' ? '#6fd0ff' : '#ffb04a', {
      e: 0.85,
      mrtve: 0.25,
      chybi: b.ruin * 0.12
    });
  } else {
    plocha(0, L, 0, D, H, { ...S.plo });
    for (const k of [0.2, 0.5, 0.8]) kopule(L * k, D / 2, H + 0.05, 1.9, 1.3, S.c2, dk(S.c2, 0.9), { n: 12, rad: 4, q: 1 });
    stresniNapis(nap, cx > L / 2 ? L * 0.27 : L * 0.73, H + (S.plo.h ?? 0.7), D - 0.1, 1.45, '#ffb04a', { e: 0.85, mrtve: 0.25 });
  }
};
/** Bedny a pytle na rampě (počátek uprostřed). */
function hromadaNa(w: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = r.f(-w, w),
      z = r.f(0.5, 1.2),
      q = r.f(0.3, 0.52),
      h = r.f(0.35, 0.65);
    r.ch(0.6)
      ? kr(x - q, 0, x + q, h, z - 0.35, z + 0.35, od('#6d5638', 0.2), '#80663f')
      : g.at(x, 0, z, g =>
          g.lathe(
            [
              [0.3, 0],
              [0.36, 0.14],
              [0.32, 0.34],
              [0.12, 0.46],
              [0, 0.47]
            ],
            hx(od('#a08e66', 0.12)),
            { seg: 7 }
          )
        );
  }
}
KDO.kotelna = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    mat = halaMat(S),
    N = b.floors,
    H = N * FH + 1.7,
    ohen = b.ruin < 0.55,
    qk = runs(patro(b, 0, 0), 'F').find(q => q.type === 'kotle')!,
    vlevo = qk.a < 1,
    { L, D } = blok(d, S, {
      H,
      mat,
      okraj: 1.5,
      kde: (q, f, w) =>
        q.type === 'kotle' ? { t: 'tov', n: Math.max(1, Math.round(w / 2.6)), w: 2, y0: 0.5, y1: 2.7 } : { t: 'okno', n: 1, w: 1.5, obl: null },
      vchod: cx => {
        dvere(cx, S.tm, 'prkna', { c2: '#b98a2c' });
        for (const s of [-1, 1]) kb(cx + s * 1.2 - 0.13, 0, cx + s * 1.2 + 0.13, 2.55, 0, 0.2, S.li);
        kb(cx - 1.7, 2.55, cx + 1.7, 2.72, 0, 1, S.tm, { s: true });
        for (const s of [-1, 1])
          trub(
            [
              [cx + s * 1.5, 1.95, 0.02],
              [cx + s * 1.5, 2.55, 0.9]
            ],
            0.045,
            S.tm,
            3
          );
        lampa(cx, 2.36, 0.2, '#ff9a40', 1);
        if (zima) (previs(cx - 1.7, cx + 1.7, 2.72, 0.98, 0.12), ledy(cx - 1.7, cx + 1.7, 2.55, 1, 1));
      },
      okS: [0.3, 0.7],
      okSv: { t: 'tov', w: 2.2, y0: 0.7, y1: 2.6 },
      stit: (W, H2) => {
        S.pas(0, W, H2 - 0.8, 0.62);
        S.znak(W / 2, H2 - 1.6 > N * FH ? N * FH + 0.35 : H2 - 1.6, 0.62, 0.05);
      }
    });
  na(0, 0, D, () => {
    S.pas(0, L, H - 0.8, 0.62);
    // žhnoucí popelové otvory pod okny kotelny
    for (const x of rozsir(qk.a + 1.1, qk.b - 1.1, 4))
      if (Math.abs(x - cx) > 1.9) {
        kb(x - 0.55, 0.06, x + 0.55, 0.5, 0, 0.16, '#3a332c');
        pl(x - 0.42, 0.14, x + 0.42, 0.42, 0.17, ohen ? '#7a2c0c' : '#0e0c0a', 1, 1, 0.1, ohen ? 1.9 : 0);
        for (let i = 0; i < 4; i++) pl(x - 0.36 + i * 0.22, 0.12, x - 0.3 + i * 0.22, 0.44, 0.18, '#171411');
      }
    // hromada uhlí s lopatou u kanceláře
    const u = vlevo ? L - 1.5 : 1.5;
    kupa(u, 1, 1.35, 1.25, '#25252a');
    nos(g, [u + 0.9 * vs, 0.1, 1.5], [u + 0.5 * vs, 1.35, 0.5], 0.05, 0.05, '#7a5c3a');
  });
  // střecha: lucerna s větracími pásy
  const zm = D * 0.52,
    [la, le] = vlevo ? [1, qk.b - 0.8] : [qk.a + 0.8, L - 1];
  if (S.nad === 'plocha' && S.id !== 'jih') {
    plocha(0, L, 0, D, H, { ...S.plo });
    hmota(
      S,
      la,
      le,
      zm - 1.7,
      zm + 1.7,
      H,
      H + 1.7,
      S.c2,
      (w, h, st) => {
        for (let i = 0, n = st ? 2 : 5; i < n; i++)
          pl((i * w) / n + 0.2, 0.42, ((i + 1) * w) / n - 0.2, h - 0.42, 0.03, ohen ? '#5a2a10' : '#1c2226', 0.8, 1.3, 0.1, ohen ? 0.7 : -0.6);
      },
      { mat: 'hladka' }
    );
    krov({ ...S, id: S.id }, la, le, zm - 1.7, zm + 1.7, H + 1.7, { nad: 'sedlo', h: 0.9, pr: 0.35, znak: false });
  } else {
    const { h } = krov(S, 0, L, 0, D, H, { nad: 'sedlo', h: Math.min(4.2, S.sk * D * 0.42) });
    const yh = H + h;
    hmota(
      S,
      la + 1,
      le - 1,
      zm - 1.2,
      zm + 1.2,
      yh - 1,
      yh + 0.9,
      S.c2,
      (w, hh, st) => {
        for (let i = 0, n = st ? 1 : 4; i < n; i++)
          pl((i * w) / n + 0.2, hh - 0.92, ((i + 1) * w) / n - 0.2, hh - 0.3, 0.03, ohen ? '#5a2a10' : '#1c2226', 0.8, 1.3, 0.1, ohen ? 0.7 : -0.6);
      },
      { mat: 'hladka' }
    );
    krov(S, la + 1, le - 1, zm - 1.2, zm + 1.2, yh + 0.9, { nad: 'sedlo', h: 0.8, pr: 0.35, znak: false });
  }
  // komín 25 metrů nad zemí, u vzdáleného rohu, aby nestínil dvůr
  const kx = vs > 0 ? 2.4 : L - 2.4;
  kominV(S, kx, 2.2, H - 0.1, 25 - H, 1.15, { kour: ohen ? 2.4 : 0 });
  // kouřovod od lucerny ke komínu
  teplovod(
    [
      [lp(la, le, vs > 0 ? 0.3 : 0.7), H + 1, zm - 1.6],
      [kx + vs * 1.6, H + 1, zm - 1.9],
      [kx + vs * 0.6, H + 1.2, 2.6]
    ],
    0.42,
    S.id === 'ural' ? '#8a5a40' : '#8f928e'
  );
  // teplovod ze štítu do země
  const X = vs > 0 ? L : 0;
  teplovod(
    [
      [X - vs * 0.1, 3.1, 2.4],
      [X + vs * 0.75, 3.1, 2.4],
      [X + vs * 0.75, 3.1, D - 1.6],
      [X + vs * 0.75, 0, D - 1.6]
    ],
    0.27,
    '#9a9d98'
  );
  teplovod(
    [
      [X - vs * 0.1, 2.5, 2],
      [X + vs * 0.75, 2.5, 2],
      [X + vs * 0.75, 2.5, D - 2.5],
      [X + vs * 0.75, 0, D - 2.5]
    ],
    0.2,
    '#8a7a62'
  );
  dym(X + vs * 0.75, 3.35, D - 1.7, 0.55);
  nadrz(vlevo ? L - 1.7 : 1.7, H + 0.05 + (S.nad === 'plocha' && S.id !== 'jih' ? 0 : 1.2), D - 2.6, 0.95, 1.3, mx(S.oz, '#8d9190', 0.4), {
    nohy: 0.6,
    pas: S.li
  });
};

// ═════════════ chrámy ═════════════
interface Chram {
  c: Cl;
  li: Cl;
  mat: Mat;
  /** střecha */ st: KR;
  kop: Cl;
  kop2: Cl;
  vz: 'hladka' | 'sroub' | 'pruhy' | 'sindel' | 'hvezdy';
  typ: 'kopule' | 'srub' | 'gotika' | 'kuzel' | 'klasik' | 'hruska';
  obl: number;
  kriz: Cl;
}
const CHRAMY: Record<string, (S: Sloh) => Partial<Chram>> = {
  sever: S => ({ c: '#cfd3d0', li: '#5d8fa8', st: { typ: 'plech', c: '#3f6d80' }, kop: '#2f5f92', kop2: ZLATO, vz: 'hvezdy' }),
  stred: S => ({
    c: ['#dcd6c6', '#d3b070', '#cfc6b0'][S.v],
    li: '#e6e0d0',
    st: { typ: 'plech', c: S.v === 1 ? '#7a4434' : '#5d7a66' },
    kop: '#c99a34',
    kop2: '#e0b850',
    vz: 'hladka'
  }),
  povolzi: S => ({
    c: '#9a4430',
    li: '#d8d0c0',
    mat: 'cihla',
    st: { typ: 'plech', c: '#4c7060' },
    kop: ['#2f7a62', '#2f5f92', '#b0702c'][S.v],
    kop2: ['#d9b04a', '#e0dccf', '#3f7a5a'][S.v],
    vz: S.v === 1 ? 'pruhy' : 'sroub'
  }),
  ural: S => ({
    c: '#74463a',
    li: '#8a867c',
    mat: 'cihla',
    st: { typ: 'plech', c: '#6a4a3a' },
    kop: '#7a4a30',
    kop2: '#4f7a68',
    vz: 'pruhy',
    kriz: '#5a4338'
  }),
  zsibir: S => ({ c: '#d3d5d0', li: '#5f8fb0', st: { typ: 'plech', c: '#3f6484' }, kop: '#3f86a8', kop2: ZLATO, vz: 'hvezdy' }),
  vsibir: S => ({
    c: S.c,
    li: '#8a6a48',
    mat: 'srub',
    st: { typ: 'sindel', c: '#5a4a3a' },
    kop: '#8f8878',
    kop2: '#6d675a',
    vz: 'sindel',
    typ: 'srub',
    kriz: '#c9a03a'
  }),
  jakut: S => ({
    c: '#8fb4c6',
    li: '#e0e2dc',
    mat: 'prkna',
    st: { typ: 'prkna', c: '#7a5444' },
    kop: '#c99a34',
    kop2: '#e0c070',
    vz: 'hladka',
    typ: 'srub'
  }),
  dalny: S => ({ c: '#d3d8d6', li: '#1f5f8c', st: { typ: 'plech', c: '#2f6f96' }, kop: '#1f5f8c', kop2: '#cfd8da', vz: 'pruhy' }),
  jih: S => ({
    c: ['#d9bd86', '#e0d8c8', '#cf9080'][S.v],
    li: '#e6decd',
    st: { typ: 'taska', c: '#b05a36' },
    kop: '#3f7f9c',
    kop2: ZLATO,
    typ: 'klasik'
  }),
  ukraj: S => ({
    c: S.v === 1 ? '#8fb2c8' : '#dcd8ca',
    li: S.v === 1 ? '#e6e2d4' : '#5a7f9c',
    st: { typ: 'plech', c: '#4f8a6c' },
    kop: '#3f7f62',
    kop2: ZLATO,
    typ: 'hruska'
  }),
  pobalti: S => ({
    c: '#934a37',
    li: '#c9bfa8',
    mat: 'cihla',
    st: { typ: 'taska', c: '#7d3f30', m: 1.1 },
    kop: '#4f7a68',
    kop2: '#4f7a68',
    typ: 'gotika',
    obl: 0.3,
    kriz: '#4a4a44'
  }),
  kavkaz: S => ({
    c: S.c,
    li: S.li,
    mat: 'kvadry',
    st: { typ: 'eternit', c: '#8a7a68' },
    kop: '#94826e',
    kop2: '#7a6a58',
    typ: 'kuzel',
    kriz: '#5a4c3e'
  }),
  kazach: S => ({
    c: ['#d9b04a', '#cf8a6a', '#c9d0c4'][S.v],
    li: '#e6e0cc',
    mat: 'prkna',
    st: { typ: 'plech', c: '#2f7a72' },
    kop: ['#2f8a86', '#3f6fa8', '#c8862c'][S.v],
    kop2: ['#e0c050', '#e0dccf', '#2f8a86'][S.v],
    vz: S.v === 2 ? 'sroub' : 'pruhy'
  }),
  asie: S => ({ c: S.c, li: '#d8c49a', mat: S.mat, st: { typ: 'plech', c: '#2f6f7c' }, kop: '#1f8a9c', kop2: '#2f5fa0', vz: 'pruhy' })
};
/** Buben pod kopulí: osm stěn se štíhlými okny, uvnitř hoří svíčky. */
function buben(x: number, z: number, y: number, R: number, h: number, c: Cl, li: Cl, sv: number, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = PI / n - (i / n) * TAU,
      e = a - TAU / n,
      P = (t: number, H: number, k = 1): V3 => [
        x + lp(Math.cos(a), Math.cos(e), t) * R * 1.04 * k,
        y + H,
        z + lp(Math.sin(a), Math.sin(e), t) * R * 1.04 * k
      ];
    q4(g, P(0, 0), P(1, 0), P(1, h), P(0, h), dk(c, 0.86), undefined, c);
    if (R > 0.7) {
      const w = 0.16,
        o: Cl = sv ? '#8a5a20' : '#171b1e';
      q4(
        g,
        P(0.5 - w * 1.5, h * 0.14, 1.012),
        P(0.5 + w * 1.5, h * 0.14, 1.012),
        P(0.5 + w * 1.5, h * 0.74, 1.012),
        P(0.5 - w * 1.5, h * 0.74, 1.012),
        li
      );
      q4(
        g,
        P(0.5 - w, h * 0.18, 1.02),
        P(0.5 + w, h * 0.18, 1.02),
        P(0.5 + w, h * 0.66, 1.02),
        P(0.5 - w, h * 0.66, 1.02),
        o,
        undefined,
        undefined,
        undefined,
        sv
      );
      t3(g, P(0.5 - w, h * 0.66, 1.02), P(0.5 + w, h * 0.66, 1.02), P(0.5, h * 0.76, 1.02), o, undefined, undefined, sv);
    }
    q4(g, P(0, h * 0.84, 1.06), P(1, h * 0.84, 1.06), P(1, h, 1.1), P(0, h, 1.1), li);
    q4(g, P(0, h, 1.1), P(1, h, 1.1), [x, y + h, z], [x, y + h, z], li);
  }
}
/** Zvon. */
function zvon(x: number, y: number, z: number, R: number) {
  g.at(x, y, z, g =>
    g.lathe(
      [
        [R, 0],
        [R * 0.92, R * 0.14],
        [R * 0.66, R * 0.5],
        [R * 0.6, R * 1.1],
        [R * 0.4, R * 1.36],
        [0, R * 1.4]
      ],
      '#8a6a30',
      { seg: 9, e: -0.4 }
    )
  );
}
/** Otevřené zvonové patro: rohové pilíře, oblouky, zvony. */
function zvonice(x: number, z: number, y: number, R: number, h: number, c: Cl, li: Cl, mat: Mat, m: number) {
  const w = 2 * R;
  kr(x - R - 0.1, y, x + R + 0.1, y + 0.24, z - R - 0.1, z + R + 0.1, li);
  for (const s of [0, 1]) {
    const f = () => {
      const o = oblouk(w * 0.5, h * 0.72, 0, 6);
      zdivo(mat, 0, w * 0.25, 0.2, h, [], c, m);
      zdivo(mat, w * 0.75, w, 0.2, h, [], c, m);
      cipy(w / 2, 0.24, h, o, 0, c, 1);
      lemO(w / 2, 0.24, o, 0.14, 0.06, li, 0.05);
      kb(-0.14, h - 0.24, w + 0.14, h, 0, 0.18, li, { s: true });
      kb(w * 0.25, 0.24, w * 0.75, 0.62, -0.12, 0, li);
    };
    s ? naStit(vs > 0 ? x + R : x - R, z - R, z + R, () => na(0, y, 0, f)) : na(x - R, y, z + R, f);
  }
  // tmavá zadní strana a strop
  kr(x - R + 0.3, y + 0.2, x + R - 0.3, y + h, z - R + 0.1, z - R + 0.35, '#1d1916');
  vs > 0
    ? kr(x - R + 0.05, y + 0.2, x - R + 0.3, y + h, z - R, z + R - 0.4, '#1d1916')
    : kr(x + R - 0.3, y + 0.2, x + R - 0.05, y + h, z - R, z + R - 0.4, '#1d1916');
  q4(g, [x - R, y + h - 0.02, z - R], [x + R, y + h - 0.02, z - R], [x + R, y + h - 0.02, z + R], [x - R, y + h - 0.02, z + R], '#1a1714');
  zvon(x, y + h * 0.42, z + R * 0.25, R * 0.36);
  zvon(x + vs * R * 0.5, y + h * 0.5, z - R * 0.2, R * 0.2);
}
/** Portál chrámu: stupňovité oblouky a kované dveře. */
function chrPortal(cx: number, K: Chram) {
  dvere(cx, K.mat === 'srub' ? '#5a4030' : '#4a3426', 'kazety', { c2: K.kriz });
  for (let i = 0; i < 3; i++) {
    const w = 2.5 + i * 0.62,
      A = oblouk(w, 2.42 + (K.obl > 0 ? w * Math.sqrt(0.25 + K.obl) : w / 2), K.obl, 8),
      c = i % 2 ? K.li : dk(K.li, 0.82);
    lemO(cx, 0, A, 0.31, 0.16 + i * 0.1, c, 0.1 + i * 0.1);
    for (const s of [-1, 1]) kb(cx + s * (w / 2 + 0.15) - 0.15, 0, cx + s * (w / 2 + 0.15) + 0.15, A[0][1], 0, 0.16 + i * 0.1, c);
    if (!i)
      for (let k = 0; k < A.length - 1; k++)
        t3(
          g,
          [cx, 2.32, 0.03],
          [cx + A[k + 1][0], Math.max(2.32, A[k + 1][1]), 0.03],
          [cx + A[k][0], Math.max(2.32, A[k][1]), 0.03],
          k % 2 ? '#2f4f7a' : '#27426a'
        );
  }
  if (K.obl >= 0) cipata(cx, 2.86, 0.32, 0.05, K.kriz, 8, 0.4);
  for (const s of [-1, 1]) lucerna(cx + s * 1.34, 1.9, 0.3);
}
KDO.kostel = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    v = Math.floor(S.p / 4) % 3,
    K: Chram = {
      c: S.c,
      li: S.li,
      mat: 'hladka',
      st: S.kr,
      kop: S.kop,
      kop2: S.kop2,
      vz: 'hladka',
      typ: 'kopule',
      obl: 0,
      kriz: ZLATO,
      ...CHRAMY[S.id]?.(S)
    },
    T: Sloh = {
      ...S,
      c: K.c,
      c2: K.c,
      li: K.li,
      mat: K.mat,
      kr: { ...S.kr, ...K.st },
      prk: K.li,
      par: K.li,
      kraj: S.kraj,
      okn: undefined,
      m: S.m * 1.1
    },
    sv = b.ruin < 0.6 ? 0.8 : 0,
    HB = K.typ === 'gotika' ? 6.4 : K.typ === 'kuzel' ? 4.4 : 4.3,
    qs = vRun(b),
    { L, D } = blok(d, T, {
      H: HB,
      riz: K.typ === 'kuzel' || K.typ === 'klasik' ? [] : [[cx - 2.45, cx + 2.45, 0.4]],
      sokl: 0.6,
      kde: () => ({ t: 'nic' }),
      navic: (f, St) => {
        // dvě okna po stranách vchodu, na kostel vysoká
        for (const s of [-1, 1]) {
          const x = cx + s * (K.typ === 'klasik' ? 3.4 : 4.2),
            w = K.typ === 'gotika' ? 1 : 1.15,
            y0 = 1.1,
            y1 = K.typ === 'gotika' ? 4.2 : 2.75,
            st = stavOkna(b.ruin);
          St.ot.push([x - w / 2, y0, x + w / 2, y1]);
          sviti(d, 0, 0, qs, x - w / 2, y0, x + w / 2, y1, 0, false, st);
          St.potom.push(() => kosOkno(x, w, y0, y1, st, K));
        }
      },
      vchod: cx => chrPortal(cx, K),
      okS: [],
      stit: (W, H2) => {
        // boční loď: vysoká okna a opěráky
        const n = K.typ === 'kuzel' ? 5 : 6;
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) * W) / n,
            w = K.typ === 'gotika' ? 1.15 : 1;
          if (K.typ !== 'kuzel' || i !== 2) kosOkno(u, w, 1.1, K.typ === 'gotika' ? 4.3 : 2.75, stavOkna(b.ruin), K, true);
          if (i && K.typ !== 'srub')
            kb((i * W) / n - 0.24, 0, (i * W) / n + 0.24, H2 * 0.86, 0, K.typ === 'gotika' ? 0.7 : 0.26, K.typ === 'gotika' ? dk(K.c, 0.92) : K.li, {
              t: K.li
            });
        }
        if (K.mat !== 'srub') S.pas(0.1, W - 0.1, H2 - 0.6, 0.46);
      }
    });
  if (K.mat !== 'srub')
    na(0, 0, D, () => {
      S.pas(0.1, cx - 2.5, HB - 0.6, 0.46);
      S.pas(cx + 2.5, L - 0.1, HB - 0.6, 0.46);
    });
  CHRTYP[K.typ](d, T, K, { cx, L, D, HB, sv, v });
};
/** Okno kostela: úzké, s obloukem a mříží. */
function kosOkno(x: number, w: number, y0: number, y1: number, st: string, K: Chram, bok2 = false) {
  if (bok2) pl(x - w / 2, y0, x + w / 2, y1, 0.012, st === 'dark' || st === 'curtain' ? '#2a3a48' : '#0b0d0f', 0.7, 1.4, 0.1, -0.8);
  else pl(x - w / 2, y0, x + w / 2, y1, -0.16, st === 'dark' || st === 'curtain' ? '#2a3a48' : '#0b0d0f', 0.7, 1.4, 0.1, -0.8);
  const A = oblouk(w, K.obl > 0 ? w * Math.sqrt(0.25 + K.obl) : w / 2, K.obl, 6),
    z = bok2 ? 0.03 : -0.12;
  for (let k = 0; k < A.length - 1; k++)
    t3(
      g,
      [x, y1, 0.014],
      [x + A[k + 1][0], y1 + A[k + 1][1], 0.014],
      [x + A[k][0], y1 + A[k][1], 0.014],
      ['#3a5f7a', '#7a3a34', '#3f6a54'][k % 3],
      undefined,
      undefined,
      -0.7
    );
  pl(x - 0.03, y0, x + 0.03, y1 + A[3][1], z + 0.01, '#2f2a26');
  for (let y = y0 + 0.4; y < y1; y += 0.42) pl(x - w / 2, y - 0.02, x + w / 2, y + 0.02, z, '#2f2a26');
  lemO(x, y1, A, 0.2, 0.09, K.li, 0.08);
  for (const s of [-1, 1]) kb(x + s * (w / 2 + 0.1) - 0.1, y0 - 0.06, x + s * (w / 2 + 0.1) + 0.1, y1, 0, 0.09, K.li);
  kb(x - w / 2 - 0.26, y0 - 0.2, x + w / 2 + 0.26, y0 - 0.04, 0, 0.18, K.li, { s: true });
  if (st === 'boards') for (const y of [0.25, 0.6]) cara(x - w / 2, lp(y0, y1, y), x + w / 2, lp(y0, y1, y + 0.08), 0.2, 0.05, PRKNA[1]);
}
interface ChO {
  cx: number;
  L: number;
  D: number;
  HB: number;
  sv: number;
  v: number;
}
/** Rozbitá báň: z plechu zbyla jen žebra. */
function zebra(x: number, z: number, y: number, R: number, h: number, c: Cl) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    trub(
      CIBULE.map(([q, t]): V3 => [x + Math.cos(a) * R * q, y + h * t, z + Math.sin(a) * R * q]),
      0.055,
      c,
      3
    );
  }
  for (const [q, t] of [CIBULE[2], CIBULE[4], CIBULE[6]])
    trub(
      Array.from({ length: 13 }, (_, i): V3 => [x + Math.cos((i / 12) * TAU) * R * q, y + h * t, z + Math.sin((i / 12) * TAU) * R * q]),
      0.045,
      c,
      3
    );
}
const CHRTYP: Record<Chram['typ'], (d: Dum, S: Sloh, K: Chram, o: ChO) => void> = {
  /** Pět kopulí nad lodí a zvonice u vchodu. */
  kopule: (d, S, K, { cx, L, D, HB, sv, v }) => {
    const HN = HB + 4.6,
      zn = 6.6,
      R = 4.2,
      ruina = d.b.ruin > 0.55 || (S.id === 'ural' && v > 0);
    krov(S, 0, L, 0, D, HB, { nad: 'valba', h: 2.7, pr: 0.45 });
    // vysoká loď
    hmota(S, cx - R, cx + R, zn - R, zn + R, HB, HN, K.c, (w, h, st) => {
      for (const u of [0.2, 0.5, 0.8]) kosOkno(w * u, 0.75, h - 3, h - 1.75, sv ? 'dark' : 'broken', K, true);
      for (const u of [0, 0.35, 0.65, 1]) kb(Math.max(0, w * u - 0.2), 0, Math.min(w, w * u + 0.2), h, 0, 0.14, K.li, { v: true });
      S.pas(0.2, w - 0.2, h - 0.72, 0.48);
    });
    // kokošníky podél okraje a střecha
    for (const s of [0, 1]) {
      const f = () => {
        for (let i = 0; i < 3; i++) {
          const x = ((i + 0.5) * 2 * R) / 3;
          na(0, 0, 0.02, () =>
            silueta(
              x,
              HN,
              Array.from({ length: 5 }, (_, k): V2 => [Math.cos((k / 8) * PI) * (R / 3 - 0.05), Math.sin((k / 8) * PI) * (R / 3 - 0.05)]),
              K.c,
              K.li,
              0.5,
              0.16
            )
          );
          kruh(x, HN + 0.5, 0.34, 0.09, K.kop, 8);
        }
      };
      s ? naStit(vs > 0 ? cx + R : cx - R, zn - R, zn + R, f) : na(cx - R, 0, zn + R, f);
    }
    stan(cx, zn, HN + 0.1, R - 0.3, 1.5, 4, { ...K.st, der: 0, plachta: undefined });
    // bubny a báně
    const hv = v === 1 ? 3.6 : 2.8;
    buben(cx, zn, HN + 0.7, 1.75, hv, K.c, K.li, sv);
    cibule(cx, zn, HN + 0.7 + hv, 2.25, 4.4, K.kop, K.kop2, K.vz, 16);
    krizek(cx, HN + hv + 4.9, zn, 2, K.kriz);
    for (const [a, q] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1]
    ]) {
      const x = cx + a * 2.9,
        z = zn + q * 2.9;
      buben(x, z, HN + 0.35, 0.82, 1.9, K.c, K.li, sv);
      const zl = ruina && a === vs && q > 0;
      zl ? zebra(x, z, HN + 2.25, 1.1, 2.2, '#4a3a30') : cibule(x, z, HN + 2.25, 1.1, 2.2, K.kop, K.kop2, K.vz === 'hvezdy' ? 'hladka' : K.vz, 12);
      krizek(x, HN + 4.35, z, 1.1, K.kriz);
    }
    // zvonice nad vchodem
    const zt = D + 0.4 - 2.45,
      y1 = HB + 4.2;
    hmota(S, cx - 2.45, cx + 2.45, zt - 2.45, zt + 2.45, HB, y1, K.c, (w, h, st) => {
      for (const u of [0, 1]) kb(Math.max(0, w * u - 0.4), 0, Math.min(w, w * u + 0.4), h, 0, 0.13, K.li, { v: true });
      st ? kosOkno(w / 2, 0.9, 1.4, 2.7, 'dark', K, true) : S.znak(w / 2, h * 0.5, 0.95, 0.04);
    });
    zvonice(cx, zt, y1, 2.05, 3, K.c, K.li, K.mat, S.m);
    if (v === 0) {
      stan(cx, zt, y1 + 3, 2.2, 3.8, 8, { ...K.st, der: 0, plachta: undefined }, PI / 8);
      cibule(cx, zt, y1 + 6.5, 0.72, 1.5, K.kop, K.kop2, 'hladka', 10);
      krizek(cx, y1 + 7.9, zt, 1.5, K.kriz);
    } else {
      stan(cx, zt, y1 + 3, 2.25, 0.95, 4, { ...K.st, der: 0, plachta: undefined });
      buben(cx, zt, y1 + 3.35, 1.2, 1.05, K.c, K.li, 0);
      cibule(cx, zt, y1 + 4.4, 1.7, 3.3, K.kop, K.kop2, K.vz, 14);
      krizek(cx, y1 + 7.5, zt, 1.7, K.kriz);
    }
  },
  /** Dřevěný kostel: stanová věž na osmiúhelníku, šindelové báně, ochoz. */
  srub: (d, S, K, { cx, L, D, HB, sv, v }) => {
    const s: KR = { ...K.st, der: 0, plachta: undefined, m: 0.8 },
      zn = 6.4;
    krov(S, 0, L, 0, D, HB, { nad: 'valba', h: 2.4, pr: 0.9 });
    hmota(S, cx - 4, cx + 4, zn - 4, zn + 4, HB, HB + 3, K.c, (w, h) => {
      for (const u of [0.22, 0.78]) kosOkno(w * u, 0.7, h - 1.7, h - 0.8, sv ? 'dark' : 'broken', K, true);
      kb(-0.1, h - 0.2, w + 0.1, h, 0, 0.3, K.li);
    });
    // převislá stříška pod osmibokem
    stan(cx, zn, HB + 3, 4.5, 1.9, 4, s);
    for (let i = 0; i < 8; i++) {
      const a = PI / 8 - (i / 8) * TAU,
        e = a - TAU / 8,
        P = (t: number, y: number): V3 => [cx + lp(Math.cos(a), Math.cos(e), t) * 3, y, zn + lp(Math.sin(a), Math.sin(e), t) * 3];
      const n = 6;
      for (let k = 0; k < n; k++)
        q4(
          g,
          P(0, HB + 3.4 + k * 0.42),
          P(1, HB + 3.4 + k * 0.42),
          P(1, HB + 3.4 + (k + 1) * 0.42 - 0.04),
          P(0, HB + 3.4 + (k + 1) * 0.42 - 0.04),
          dk(K.c, 0.72),
          undefined,
          K.c
        );
    }
    const y2 = HB + 5.9,
      hs = v === 2 ? 7.5 : 8.6;
    stan(cx, zn, y2, 3.35, hs, 8, s, PI / 8);
    buben(cx, zn, y2 + hs - 1.2, 0.62, 1.1, K.c, K.li, 0);
    cibule(cx, zn, y2 + hs - 0.1, 0.98, 2, K.kop, K.kop2, K.vz, 12);
    krizek(cx, y2 + hs + 1.75, zn, 1.7, K.kriz);
    // čtyři báně na rozích
    for (const [a, q] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1]
    ]) {
      const x = cx + a * 3,
        z = zn + q * 3;
      buben(x, z, HB + 3.5, 0.55, 1.5, K.c, K.li, 0);
      cibule(x, z, HB + 5, 0.85, 1.75, K.kop, K.kop2, K.vz, 10);
      krizek(x, HB + 6.6, z, 0.95, K.kriz);
    }
    // zvonice: srub, otevřené patro na sloupcích, stan
    const zt = D + 0.4 - 2.2,
      y1 = HB + 2.6;
    hmota(S, cx - 2.2, cx + 2.2, zt - 2.2, zt + 2.2, HB, y1, K.c, (w, h, st) => S.znak(w / 2, h * 0.5, 0.8, 0.14));
    kr(cx - 2.5, y1, cx + 2.5, y1 + 0.2, zt - 2.5, zt + 2.5, K.li);
    for (const a of [-1, 0, 1])
      for (const q of [-1, 0, 1]) if (a || q) sloup(S, cx + a * 1.85, y1 + 0.2, y1 + 2.5, zt + q * 1.85, 0.34, K.li, 'drevo');
    for (const [p, q] of [
      [
        [cx - 1.85, zt + 1.85],
        [cx + 1.85, zt + 1.85]
      ],
      [
        [cx + vs * 1.85, zt + 1.85],
        [cx + vs * 1.85, zt - 1.85]
      ]
    ] as const)
      trubky(
        [
          [p[0], y1 + 0.2, p[1]],
          [q[0], y1 + 0.2, q[1]]
        ],
        0.8,
        K.li as string,
        0.6
      );
    zvon(cx, y1 + 1.2, zt, 0.62);
    zvon(cx + vs, y1 + 1.4, zt - 0.4, 0.34);
    stan(cx, zt, y1 + 2.5, 2.35, 4.4, 8, s, PI / 8);
    cibule(cx, zt, y1 + 6.5, 0.7, 1.5, K.kop, K.kop2, K.vz, 10);
    krizek(cx, y1 + 7.9, zt, 1.4, K.kriz);
  },
  /** Gotika: cihlová loď se strmou střechou, západní věž s jehlou. */
  gotika: (d, S, K, { cx, L, D, HB, sv, v }) => {
    const s: KR = { ...K.st, der: S.kr.der, plachta: S.kr.plachta },
      hs = 7.6;
    otocene(0.4, L - 0.4, 0, D - 0.4, (Lz, W) => {
      naStit(vs > 0 ? Lz : 0, 0, W, () => (trojstit('cihla', 0, W, HB, hs, K.c, 1.1), v !== 1 && stupne(W, HB, hs + 0.4, K.c, K.li, 6, false)));
      sedlo(0, Lz, 0, W, HB + 0.05, hs, { ...s, pr: 0.35, ps: 0.05, prk: K.li });
    });
    // boční vikýřky
    // věž
    const zt = D + 0.4 - 2.45,
      y1 = HB + 8.6,
      R = 2.45;
    hmota(S, cx - R, cx + R, zt - R, zt + R, HB, y1, K.c, (w, h, st) => {
      if (!st) {
        // rozeta
        kruh(w / 2, 1.3, 1.25, 0.05, K.li, 14);
        kruh(w / 2, 1.3, 1.02, 0.07, sv ? '#6a4a20' : '#1b2430', 14, 1.02, undefined, sv ? 0.5 : -0.7);
        for (let i = 0; i < 6; i++)
          cara(
            w / 2 + Math.cos((i * PI) / 6) * 1.02,
            1.3 + Math.sin((i * PI) / 6) * 1.02,
            w / 2 - Math.cos((i * PI) / 6) * 1.02,
            1.3 - Math.sin((i * PI) / 6) * 1.02,
            0.07,
            0.08,
            K.li
          );
      }
      // zvonová okna
      for (const u of [0.3, 0.7]) {
        kosOkno(w * u, 0.85, h - 4, h - 1.9, 'broken', K, true);
        for (let q = 0; q < 6; q++) pl(w * u - 0.4, h - 3.9 + q * 0.34, w * u + 0.4, h - 3.74 + q * 0.34, 0.035, '#5a5148');
      }
      if (h > 7) for (const u of [0.5]) pl(w * u - 0.16, h - 6.6, w * u + 0.16, h - 5.2, 0.03, '#14110f');
      for (const q of [2.75, h - 4.7]) kb(-0.1, q, w + 0.1, q + 0.2, 0, 0.16, K.li, { s: true });
      for (const u of [0, 1]) kb(Math.max(-0.12, w * u - 0.5), 0, Math.min(w + 0.12, w * u + 0.5), h - 4.7, 0, 0.32, dk(K.c, 0.94), { t: K.li });
    });
    kr(cx - R - 0.2, y1, cx + R + 0.2, y1 + 0.22, zt - R - 0.2, zt + R + 0.2, K.li);
    const hj = v === 2 ? 8 : 10.5;
    for (const [a, q] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1]
    ]) {
      kr(cx + a * R - 0.4, y1 + 0.2, cx + a * R + 0.4, y1 + 1.4, zt + q * R - 0.4, zt + q * R + 0.4, K.c);
      stan(cx + a * R, zt + q * R, y1 + 1.4, 0.48, 2.3, 4, { typ: 'plech', c: K.kop, m: 0.6 });
    }
    stan(cx, zt, y1 + 0.22, R - 0.1, hj, 8, { typ: 'plech', c: K.kop, m: 0.8 }, PI / 8);
    v === 1 ? krizek(cx, y1 + hj, zt, 1.7, K.kriz, false) : spice(cx, y1 + hj, zt, 1, '#4a4a44', 'kohout');
    // sanktusník nad lodí
    stan(cx, 4.4, HB + hs - 0.5, 0.55, 3.2, 8, { typ: 'plech', c: K.kop, m: 0.6 }, PI / 8);
    krizek(cx, HB + hs + 2.6, 4.4, 1, K.kriz, false);
  },
  /** Kavkaz: kříž ze sedlových lodí, buben a kamenný kužel. */
  kuzel: (d, S, K, { cx, L, D, HB, sv, v }) => {
    const s: KR = { ...K.st, der: 0, plachta: undefined, m: 0.9 },
      zc = D * 0.48,
      HA = HB + 2.7,
      a = 2.9;
    // nízké rohy
    krov(S, 0, L, 0, D, HB, { nad: 'valba', h: 1.7, pr: 0.25 });
    const stit = (w: number, h: number, vchod: boolean) => {
      trojstit(K.mat, 0, w, h, 2.1, K.c, S.m);
      // slepé arkády a kříž ve štítu
      for (const u of [0.2, 0.5, 0.8]) {
        const A = oblouk(w * 0.24, (u === 0.5 ? 1.9 : 1.3) + (w * 0.24) / 2, 0, 6);
        lemO(w * u, h - 2.5, A, 0.13, 0.09, K.li, 0.07);
        for (const e of [-1, 1]) kb(w * u + e * w * 0.12 - 0.07, h - 2.5, w * u + e * w * 0.12 + 0.07, h - 2.5 + A[0][1], 0, 0.09, K.li);
      }
      pl(w / 2 - 0.16, h - 1.9, w / 2 + 0.16, h - 0.5, 0.05, sv ? '#7a5220' : '#120f0d', 1, 1, 0.04, sv * 0.8);
      for (const [p, q, e, f] of [
        [-0.09, 0.45, 0.09, 1.45],
        [-0.36, 0.92, 0.36, 1.1]
      ])
        kb(w / 2 + p, h + q, w / 2 + e, h + f, 0, 0.1, K.li, { b: true });
    };
    // ramena kříže
    hmota(S, cx - a, cx + a, 0.6, D + 0.02, HB, HA, K.c, undefined, { lem: false });
    na(cx - a, 0, D + 0.02, () => stit(2 * a, HA, true));
    otocene(cx - a, cx + a, 0.6, D + 0.02, (Lz, W) => sedlo(0, Lz, 0, W, HA + 0.04, 2.1, { ...s, pr: 0.25, ps: 0.18, prk: K.li, holy: true }));
    hmota(S, 0, L, zc - a, zc + a, HB, HA, K.c, undefined, { lem: false });
    naStit(vs > 0 ? L : 0, zc - a, zc + a, () => na(0, 0, 0.02, () => stit(2 * a, HA, false)));
    sedlo(0, L, zc - a, zc + a, HA + 0.04, 2.1, { ...s, pr: 0.25, ps: 0.18, prk: K.li, holy: true });
    // buben s arkádou a kužel
    const R = 2.5,
      yb = HA + 1.1,
      hb = v === 1 ? 4.6 : 3.8,
      n = 12;
    for (let i = 0; i < n; i++) {
      const u = PI / n - (i / n) * TAU,
        e = u - TAU / n,
        P = (t: number, H: number, k = 1): V3 => [cx + lp(Math.cos(u), Math.cos(e), t) * R * k, yb + H, zc + lp(Math.sin(u), Math.sin(e), t) * R * k];
      q4(g, P(0, 0), P(1, 0), P(1, hb), P(0, hb), dk(K.c, 0.84), undefined, od(K.c, 0.08));
      if (i % 2 === 0) {
        q4(
          g,
          P(0.3, 0.9, 1.012),
          P(0.7, 0.9, 1.012),
          P(0.7, hb - 1, 1.012),
          P(0.3, hb - 1, 1.012),
          sv ? '#7a5220' : '#120f0d',
          undefined,
          undefined,
          undefined,
          sv
        );
      }
      for (const t of [0, 1]) q4(g, P(t - 0.09, 0, 1.03), P(t + 0.09, 0, 1.03), P(t + 0.09, hb - 0.7, 1.03), P(t - 0.09, hb - 0.7, 1.03), K.li);
      q4(g, P(0, hb - 0.75, 1.035), P(1, hb - 0.75, 1.035), P(1, hb, 1.07), P(0, hb, 1.07), K.li, undefined, dk(K.li, 1.05));
      q4(g, P(0, hb, 1.07), P(1, hb, 1.07), [cx, yb + hb, zc], [cx, yb + hb, zc], K.li);
    }
    stan(cx, zc, yb + hb, R + 0.12, 4.4, 12, { ...s, typ: 'eternit', c: K.kop, m: 0.75 }, PI / 12);
    krizek(cx, yb + hb + 4.25, zc, 1.4, K.kriz, false);
    // zvonička nad vchodem
    const zz = D - 1.1;
    for (const [e, q] of [
      [-0.7, 0.5],
      [0.7, 0.5],
      [-0.7, -0.5],
      [0.7, -0.5]
    ])
      kr(cx + e - 0.14, HA + 1.4, cx + e + 0.14, HA + 3.4, zz + q - 0.14, zz + q + 0.14, K.li);
    zvon(cx, HA + 2.3, zz, 0.36);
    kr(cx - 0.95, HA + 3.4, cx + 0.95, HA + 3.6, zz - 0.75, zz + 0.75, K.li);
    stan(cx, zz, HA + 3.6, 0.8, 1.5, 8, { ...s, c: K.kop, m: 0.6 }, PI / 8);
  },
  /** Jižní klasicismus: portikus, velká modrá kopule, dvě zvoničky. */
  klasik: (d, S, K, { cx, L, D, HB, sv, v }) => {
    const HN = HB + 1.9,
      zn = 7.2;
    // zdi o něco vyšší, atika s balustrádou
    hmota(S, 0, L, 0, D, HB, HN, K.c, (w, h) => S.pas(0.1, w - 0.1, h - 1, 0.7));
    plocha(0, L, 0, D, HN, { c: K.li, h: 0.3, t: K.li, deck: '#8a7a66', bezLedu: true });
    // portikus
    const X = [-5, -3.2, -1.55, 1.55, 3.2, 5].map(q => cx + q);
    sloupy({ ...S, ob: undefined }, X, 0, HB + 0.4, D + 1.35, 0.66, { typ: 'antika', c: K.li });
    kr(cx - 5.5, HB + 0.4, cx + 5.5, HB + 1.25, D, D + 1.8, K.li);
    q4(g, [cx - 5.5, HB + 0.4, D], [cx + 5.5, HB + 0.4, D], [cx + 5.5, HB + 0.4, D + 1.8], [cx - 5.5, HB + 0.4, D + 1.8], dk(K.li, 0.45));
    na(0, 0, D + 1.82, () => krat(cx - 5.4, cx + 5.4, 0.55, (x, i) => i % 2 && kb(x - 0.12, HB + 0.72, x + 0.12, HB + 1.2, 0, 0.06, dk(K.li, 0.88))));
    na(0, 0, D + 1.8, () => {
      silueta(
        cx,
        HB + 1.25,
        [
          [5.6, 0],
          [0, 2.3]
        ],
        K.c,
        K.li,
        1.9,
        0.26
      );
      cipata(cx, HB + 2.05, 0.6, 0.06, K.kriz, 16, 0.55, 0.05, -0.3);
    });
    krizek(cx, HB + 3.5, D + 1.4, 1.2, K.kriz);
    // hlavní kopule
    kr(cx - 3.8, HN, cx + 3.8, HN + 0.7, zn - 3.8, zn + 3.8, K.c, K.li);
    buben(cx, zn, HN + 0.7, 3.2, 2.7, K.c, K.li, sv, 12);
    bane(
      cx,
      zn,
      HN + 3.4,
      3.35,
      3.7,
      [
        [1, 0],
        [0.98, 0.16],
        [0.9, 0.38],
        [0.74, 0.6],
        [0.5, 0.79],
        [0.24, 0.91],
        [0.2, 0.94]
      ],
      (u, w) => (Math.round(u * 24) % 3 === 0 ? dk(K.kop2, 0.85) : dk(K.kop, lp(0.8, 1.15, w))),
      24,
      -0.45
    );
    buben(cx, zn, HN + 6.8, 0.75, 1.2, K.li, K.li, 0);
    bane(
      cx,
      zn,
      HN + 8,
      0.95,
      0.9,
      [
        [1, 0],
        [0.86, 0.42],
        [0.5, 0.78],
        [0.1, 1]
      ],
      () => K.kop,
      10,
      -0.45
    );
    krizek(cx, HN + 8.8, zn, 1.6, K.kriz);
    // zvoničky nad průčelím
    for (const s of [-1, 1]) {
      const x = cx + s * 4.4,
        z = D - 1.7;
      kr(x - 1.4, HN, x + 1.4, HN + 0.9, z - 1.4, z + 1.4, K.c, K.li);
      zvonice(x, z, HN + 0.9, 1.15, 2.2, K.c, K.li, 'hladka', 1);
      bane(
        x,
        z,
        HN + 3.1,
        1.32,
        1.5,
        [
          [1, 0],
          [0.92, 0.36],
          [0.6, 0.74],
          [0.16, 0.96],
          [0, 1]
        ],
        (u, w) => dk(K.kop, lp(0.8, 1.15, w)),
        12,
        -0.45
      );
      krizek(x, HN + 4.5, z, 1, K.kriz);
    }
  },
  /** Ukrajinské baroko: hruškové báně, zvlněný štít. */
  hruska: (d, S, K, { cx, L, D, HB, sv, v }) => {
    const HN = HB + 4,
      zn = 6.8;
    krov(S, 0, L, 0, D, HB, { nad: 'valba', h: 2.5, pr: 0.45 });
    hmota(S, cx - 3.9, cx + 3.9, zn - 4.6, zn + 4.6, HB, HN, K.c, (w, h, st) => {
      for (const u of st ? [0.2, 0.5, 0.8] : [0.18, 0.82]) kosOkno(w * u, 0.8, h - 2.5, h - 1.3, sv ? 'dark' : 'broken', K, true);
      for (const u of [0, 1]) kb(Math.max(0, w * u - 0.32), 0, Math.min(w, w * u + 0.32), h, 0, 0.14, K.li, { v: true });
    });
    krov(S, cx - 3.9, cx + 3.9, zn - 4.6, zn + 4.6, HN, { nad: 'valba', h: 1.7, pr: 0.35 });
    buben(cx, zn, HN + 1, 2, 2.6, K.c, K.li, sv);
    cibule(cx, zn, HN + 3.6, 2.25, 5.4, K.kop, dk(K.kop, 0.7), 'hladka', 16, HRUSKA);
    krizek(cx, HN + 8.9, zn, 1.9, K.kriz);
    // zlatá žebra a věnec
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      trub(
        HRUSKA.slice(0, 6).map(([q, t]): V3 => [cx + Math.cos(a) * 2.28 * q, HN + 3.6 + 5.4 * t, zn + Math.sin(a) * 2.28 * q]),
        0.06,
        K.kop2,
        3
      );
    }
    for (const q of [-1, 1]) {
      const z = zn + q * 3.7;
      buben(cx, z, HN + 0.9, 0.95, 1.5, K.c, K.li, sv);
      cibule(cx, z, HN + 2.4, 1.2, 3, K.kop, K.kop2, 'hladka', 12, HRUSKA);
      krizek(cx, HN + 5.3, z, 1.1, K.kriz);
    }
    // průčelí: dvě věžičky a zvlněný štít
    const zt = D + 0.4;
    for (const s of [-1, 1]) {
      const x = cx + s * 4.4,
        z = D - 1.5;
      hmota(
        S,
        x - 1.4,
        x + 1.4,
        z - 1.4,
        z + 1.4,
        HB,
        HB + 3,
        K.c,
        (w, h) => (kosOkno(w / 2, 0.7, 0.9, 1.7, 'dark', K, true), kb(0, 0, 0.24, h, 0, 0.1, K.li), kb(w - 0.24, 0, w, h, 0, 0.1, K.li))
      );
      cibule(x, z, HB + 3, 1.6, 3.8, K.kop, K.kop2, 'hladka', 12, HRUSKA);
      krizek(x, HB + 6.7, z, 1.3, K.kriz);
    }
    na(0, 0, zt, () => {
      silueta(
        cx,
        HB,
        [
          [2.5, 0],
          [2.5, 1.5],
          [2.1, 2.1],
          [1.9, 3],
          [1.2, 3.5],
          [1, 4.4],
          [0.5, 4.9],
          [0, 5]
        ],
        K.c,
        K.li,
        0.9,
        0.24
      );
      kruh(cx, HB + 2.2, 0.75, 0.06, K.li, 12);
      kruh(cx, HB + 2.2, 0.56, 0.08, sv ? '#7a5220' : '#1b2430', 12, 0.56, undefined, sv);
      cipata(cx, HB + 3.7, 0.4, 0.08, K.kriz, 8, 0.45);
    });
    krizek(cx, HB + 5, zt - 0.4, 1.4, K.kriz);
  }
};

// ═════════════ metro, bunkr, medresa ═════════════
/** Velké prostorové písmeno М natočené ke kameře; svítí i v noci. */
function velkeM(x: number, y: number, z: number, h: number, c: Cl, tm: Cl, e = 1) {
  g.push()
    .t(x, y, z)
    .ry(vs * PI * 0.25);
  const w = h * 0.52,
    t = h * 0.115,
    hl = h * 0.12,
    // obrys písmene jako lomené pásy
    P: [V2, V2][] = [
      [
        [-w, 0],
        [-w, h]
      ],
      [
        [-w, h],
        [0, h * 0.3]
      ],
      [
        [0, h * 0.3],
        [w, h]
      ],
      [
        [w, h],
        [w, 0]
      ]
    ],
    b = dk(c, 0.4);
  for (const [a, q] of P) {
    const L = Math.hypot(q[0] - a[0], q[1] - a[1]),
      dx = ((q[0] - a[0]) / L) * t,
      dy = ((q[1] - a[1]) / L) * t,
      K: V2[] = [
        [a[0] - dx + dy, a[1] - dy - dx],
        [q[0] + dx + dy, q[1] + dy - dx],
        [q[0] + dx - dy, q[1] + dy + dx],
        [a[0] - dx - dy, a[1] - dy + dx]
      ];
    q4(g, ...(K.map(([u, v]): V3 => [u, v, hl]) as [V3, V3, V3, V3]), b, undefined, undefined, undefined, (e * 0.62) / 0.4, 0.02);
    for (let i = 0; i < 4; i++) {
      const [p, s] = [K[i], K[(i + 1) % 4]];
      q4(g, [p[0], p[1], -hl], [s[0], s[1], -hl], [s[0], s[1], hl], [p[0], p[1], hl], dk(c, 0.3), undefined, undefined, undefined, e * 0.45, 0.02);
    }
    q4(g, ...(K.map(([u, v]): V3 => [u, v, -hl]).reverse() as [V3, V3, V3, V3]), dk(c, 0.3));
  }
  for (const s of [-1, 1]) kr(s * w - t * 1.3, -h * 0.06, s * w + t * 1.3, 0, -hl * 1.2, hl * 1.2, tm);
  if (zima) for (const s of [-1, 1]) kr(s * w - t * 1.05, h * 1.1, s * w + t * 1.05, h * 1.14, -hl, hl, '#c9d3da');
  g.pop();
}
KDO.metro = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    ku = S.id === 'asie' || S.id === 'kazach' || S.id === 'kavkaz' || S.id === 'jih' || S.id === 'stred' || S.id === 'ukraj',
    typ = S.id === 'zsibir' || S.id === 'ural' ? 1 + (S.p % 2) : ku ? (S.p >> 1) % 2 : (S.p >> 1) % 3,
    cv = S.id === 'dalny' ? '#3fc0ff' : '#ff3a22',
    H = typ === 2 ? 3.7 : 4.1,
    zn = 3.8,
    { L, D } = blok(d, S, {
      H,
      mat: S.mat === 'srub' ? 'desky' : S.mat,
      okraj: 1.35,
      sokl: 0.3,
      kde: () => ({ t: 'vitrina', y0: 0.4, holy: true, n: 1 }),
      vchod: cx => {
        // tmavý vestibul se schody dolů a svítící tabulí
        pl(cx - 1.02, 0, cx + 1.02, 2.3, -0.2, '#1c1a18');
        for (let i = 0; i < 4; i++) pl(cx - 0.98, 0.1 + i * 0.14, cx + 0.98, 0.18 + i * 0.14, -0.19 + i * 0.002, dk('#8a8578', 0.8 - i * 0.16));
        for (const x of [cx - 1.02, cx, cx + 1.02]) kb(x - 0.05, 0, x + 0.05, 2.3, -0.2, 0.02, S.ram);
        pl(cx - 0.9, 1.72, cx + 0.9, 2.08, -0.1, '#2f5f92', 1, 1, 0.02, 0.5);
        for (const s of [-1, 1]) kb(cx + s * 1.24 - 0.2, 0, cx + s * 1.24 + 0.2, 2.62, 0, 0.22, S.li);
      },
      okS: typ === 2 ? [] : [0.24, 0.62],
      okSv: { t: 'okno', w: 1.5, y0: 0.7, y1: 2.5 },
      stit: (W, H2) => {
        S.pas(0.1, W - 0.1, H2 - 0.72, 0.56);
        if (typ === 2) {
          pl(0.4, 0.45, W - 0.4, 2.5, 0.02, '#2c3d48', 0.7, 1.5, 0.08, -0.9);
          for (let i = 0; i <= 5; i++) kb(lp(0.4, W - 0.4, i / 5) - 0.05, 0.45, lp(0.4, W - 0.4, i / 5) + 0.05, 2.5, 0, 0.08, S.ram);
        }
      }
    }),
    nap = b.name ?? 'МЕТРО';
  const tabule = (y: number, z: number, h: number) =>
    na(0, 0, z, () => deskaNapis(nap, cx, y, 0.1, h, cv, dk(S.tm, 0.7), S.li, { e: 1, mrtve: 0.1 }));
  if (typ === 0) {
    // rotunda: sloupy dokola, kopule kraje, písmeno na vrcholu
    sloupy(
      S,
      rozsir(cx - 4.4, cx + 4.4, 5)
        .flatMap((x, i) => (i === 2 ? [] : [x]))
        .map(x => (Math.abs(x - cx) < 2.3 ? cx + Math.sign(x - cx) * 1.75 : x)),
      0,
      H - 0.75,
      D + 0.9,
      0.5
    );
    kr(0, H - 0.75, L, H + 0.2, D, D + 1.3, S.li);
    q4(g, [0, H - 0.75, D], [L, H - 0.75, D], [L, H - 0.75, D + 1.3], [0, H - 0.75, D + 1.3], dk(S.li, 0.45));
    na(0, 0, D + 1.3, () => (S.pas(0.2, cx - 2.6, H - 0.62, 0.6), S.pas(cx + 2.6, L - 0.2, H - 0.62, 0.6)));
    tabule(H - 0.52, D + 1.32, 0.78);
    plocha(0, L, 0, D, H, { ...S.plo, h: 0.45, tvar: 'rovna' });
    const R = 3.3;
    if (S.id === 'asie')
      (tambour(cx, zn, H + 0.1, R * 0.95, 1.5, S.c, S.li, S.oz, S.oz2),
        kopule(cx, zn, H + 1.6, R, 3.1, S.kop, S.kop2, { n: 20, q: 1.35, zeb: 0.05 }));
    else if (S.id === 'kavkaz')
      (buben(cx, zn, H + 0.1, R * 0.95, 1.7, S.c, S.li, 0.6, 12), stan(cx, zn, H + 1.8, R, 2.6, 12, { typ: 'eternit', c: S.kop, m: 0.8 }, PI / 12));
    else {
      buben(cx, zn, H + 0.1, R * 0.95, 1.5, S.c2, S.li, 0.6, 12);
      klinova(
        cx,
        zn,
        H + 1.6,
        R,
        2.3,
        [
          [1, 0],
          [0.97, 0.2],
          [0.87, 0.46],
          [0.68, 0.7],
          [0.42, 0.88],
          [0.2, 0.97],
          [0.18, 1]
        ],
        20,
        i => (i % 2 ? S.kop : dk(S.kop, 0.82))
      );
    }
    const y = H + (S.id === 'asie' ? 4.6 : S.id === 'kavkaz' ? 4.2 : 3.85);
    trub(
      [
        [cx, y - 0.6, zn],
        [cx, y + 0.5, zn]
      ],
      0.14,
      S.tm,
      6
    );
    velkeM(cx, y + 0.5, zn, 2.7, cv, S.tm);
  } else if (typ === 1) {
    // klenba nad eskalátorem: oblouk přes celé průčelí
    const R = 3.9,
      y0 = 1.1,
      A = Array.from({ length: 13 }, (_, i): V2 => [Math.cos((i / 12) * PI) * R, y0 + Math.sin((i / 12) * PI) * R * 1.18]);
    plocha(0, L, 0, D, H, { ...S.plo, h: 0.5, tvar: 'rovna' });
    na(0, 0, D + 0.75, () => {
      // výplň mezi obloukem a zdí nad vchodem
      for (let i = 0; i < 12; i++) {
        const [a, e] = [A[i], A[i + 1]],
          k = 1.17,
          o = (v: V2): V2 => [v[0] * k, y0 + (v[1] - y0) * k];
        const [a2, e2] = [o(a), o(e)];
        q4(g, [cx + a[0], a[1], 0], [cx + a2[0], a2[1], 0], [cx + e2[0], e2[1], 0], [cx + e[0], e[1], 0], i % 2 ? S.li : dk(S.li, 0.88));
        q4(
          g,
          [cx + a2[0], a2[1], 0],
          [cx + a2[0], a2[1], -4.6],
          [cx + e2[0], e2[1], -4.6],
          [cx + e2[0], e2[1], 0],
          i % 3 === 1 ? S.oz : S.kr.c,
          undefined,
          undefined,
          undefined,
          -0.1
        );
        q4(g, [cx + e[0], e[1], 0], [cx + e[0], e[1], -0.75], [cx + a[0], a[1], -0.75], [cx + a[0], a[1], 0], '#3a342c');
        if (Math.min(a[1], e[1]) > 2.5)
          q4(
            g,
            [cx + e[0], 2.62, -0.6],
            [cx + a[0], 2.62, -0.6],
            [cx + a[0], a[1], -0.6],
            [cx + e[0], e[1], -0.6],
            i % 2 ? '#34505e' : '#2a424e',
            undefined,
            undefined,
            undefined,
            -0.9
          );
      }
      for (const s of [-1, 1]) {
        const x = cx + s * R * 1.085;
        kr(x - R * 0.1, 0, x + R * 0.1, y0, -0.75, 0, S.li);
      }
      for (let i = 2; i < 11; i += 2) cara(cx + A[i][0] * 0.05, 2.62, cx + A[i][0], A[i][1], 0.07, -0.55, S.ram);
      kruh(cx, 2.62, 0.7, -0.5, S.oz, 12);
    });
    tabule(H + 0.05 + 0.2, D + 0.78, 0.66);
    velkeM(cx, y0 + R * 1.18 * 1.17 + 0.25, D - 1.4, 2.7, cv, S.tm);
  } else {
    // skleněný pavilon pod letící deskou
    kr(-0.7, H, L + 0.7, H + 0.55, -0.4, D + 1.9, S.li, '#9b9c97');
    q4(g, [-0.7, H, -0.4], [L + 0.7, H, -0.4], [L + 0.7, H, D + 1.9], [-0.7, H, D + 1.9], dk(S.li, 0.5));
    na(0, 0, D + 1.9, () => {
      pl(-0.7, H + 0.1, L + 0.7, H + 0.42, 0.01, S.oz);
      if (zima) (previs(-0.7, L + 0.7, H + 0.55, 0, 0.17), ledy(-0.7, L + 0.7, H, 0, 1.5));
    });
    naStit(vs > 0 ? L + 0.7 : -0.7, -0.4, D + 1.9, () => pl(0, H + 0.1, D + 2.3, H + 0.42, 0.01, S.oz));
    for (const x of [0.2, cx - 1.9, cx + 1.9, L - 0.2]) sloup(S, x, 0, H, D + 1.35, 0.42, S.li, S.sl === 'ocel' ? 'ocel' : 'beton');
    svetlik(cx, H + 0.55, zn, 5, 2.6, S.li, 0.7);
    na(0, 0, D + 1.9, () => deskaNapis(nap, cx, H + 0.66, 0.05, 1, cv, dk(S.tm, 0.7), S.li, { e: 1, mrtve: 0.1 }));
    velkeM(cx, H + 1.95, zn, 3, cv, S.tm);
    for (const s of [-1, 1])
      trub(
        [
          [cx + s * 0.9 * 1.1, H + 0.5, zn - vs * s * 0.9 * 1.1],
          [cx + s * 0.9 * 1.1, H + 2, zn - vs * s * 0.9 * 1.1]
        ],
        0.1,
        S.tm,
        5
      );
  }
  // lampy a zábradlí u vchodu
  na(0, 0, D, () => {
    for (const s of [-1, 1]) lampa(cx + s * 1.6, 2.1, 0.02, '#ffd090', 0.9);
  });
  if (b.ruin > 0.25) pytlovka(vs > 0 ? 0.2 : L - 2.9, vs > 0 ? 2.9 : L - 0.2, D + 1.7, 3);
};
KDO.bunkr = (d, S) => {
  const { b } = d,
    L = b.L,
    D = b.D,
    cx = vstup(b),
    bet = S.id === 'asie' || S.id === 'kazach' ? '#a59a82' : '#8f8e86',
    zem = S.id === 'asie' || S.id === 'kazach' || S.id === 'jih' ? '#8a734e' : S.id === 'kavkaz' ? '#7a6a4c' : '#4f5a3c',
    typ = S.p % 3,
    qs = vRun(b),
    H = 2.75,
    HV = 3.15;
  d.doors.push({ sec: 0, u: cx });
  // zemní val: měkký kopec přes celý půdorys
  const f = r.f(0, 40),
    kopec = (u: number, w: number): number => {
      const a = Math.min(1, Math.max(0, (0.5 - Math.abs(u - 0.5)) * 4.2)),
        q = Math.min(1, Math.max(0, w * 4)) * (w > 0.86 ? 1 - (w - 0.86) * 1.1 : 1);
      return HV * sst(0, 1, a) * sst(0, 1, q) * (0.94 + 0.12 * nz2(u * 4 + f, w * 4));
    };
  patch(
    g,
    14,
    12,
    (u, w) => [lp(-0.5, L + 0.5, u), kopec(u, w), lp(D - 0.42, -0.3, w)],
    (_, u, w) => dk(nz2(u * 9 + f, w * 9) > 0.62 ? '#6d5c40' : zem, 0.7 + 0.6 * nz2(u * 13, w * 13 + f)),
    { j: 0.12 }
  );
  // betonové čelo s křídly
  na(0, 0, D, () => {
    const st = stavOkna(b.ruin),
      sx = cx + (vs > 0 ? 2.35 : -2.35),
      ot: Otvor[] = [
        [cx - 1.05, 0, cx + 1.05, 2.3],
        [sx - 0.62, 1.35, sx + 0.62, 1.75]
      ];
    const x0 = cx - 3.3,
      x1 = cx + 3.3;
    kusy(x0, x1, 0, H, ot, (a, e, ya, yb) => pl(a, ya, e, yb, 0, bet, lp(0.75, 1, ya / H), lp(0.75, 1.02, yb / H), 0.05));
    // střílna: tudy v noci svítí
    sviti(d, 0, 0, qs, sx - 0.62, 1.35, sx + 0.62, 1.75, 0, false, st);
    pl(sx - 0.62, 1.35, sx + 0.62, 1.75, -0.3, '#14181a', 1, 1, 0.05, -0.5);
    for (let i = 0; i < 3; i++) kb(sx - 0.8 - i * 0.08, 1.79 + i * 0.1, sx + 0.8 + i * 0.08, 1.89 + i * 0.1, 0, 0.1 + i * 0.12, bet, { s: true });
    kb(sx - 0.8, 1.2, sx + 0.8, 1.32, 0, 0.18, bet);
    // vodorovné stopy bednění a zatékání
    for (let y = 0.5; y < H; y += 0.55) pl(x0, y - 0.02, x1, y + 0.02, 0.008, dk(bet, 0.78));
    stekance(x0 + 0.2, x1 - 0.2, H - 0.1, 6, '#4a463e', 1.2);
    // ocelový rám a vrata s pruhy, jedno křídlo pootevřené
    for (const s of [-1, 1]) kb(cx + s * 1.27 - 0.22, 0, cx + s * 1.27 + 0.22, 2.55, 0, 0.42, dk(bet, 0.86), { b: true });
    kb(cx - 1.5, 2.3, cx + 1.5, 2.75, 0, 0.55, dk(bet, 0.9), { s: true, b: true });
    for (let i = 0; i < 10; i++)
      q4(
        g,
        [cx - 1.48 + i * 0.296, 2.36, 0.56],
        [cx - 1.48 + (i + 1) * 0.296, 2.36, 0.56],
        [cx - 1.48 + (i + 1) * 0.296, 2.68, 0.56],
        [cx - 1.48 + i * 0.296, 2.68, 0.56],
        i % 2 ? '#201e1a' : '#cf9a2c'
      );
    pl(cx - 1.05, 0, cx + 1.05, 2.3, -0.32, '#0d0c0b');
    pl(cx + 0.1, 0.02, cx + 1.03, 2.28, -0.12, '#5b6350', 0.8, 1.05, 0.05, -0.2);
    for (const y of [0.4, 1.15, 1.9]) kb(cx + 0.1, y - 0.06, cx + 1.03, y + 0.06, -0.12, -0.05, '#434a3a');
    prsten(cx + 0.52, 1.5, 0.16, 0.23, -0.04, '#8a3024', 10);
    for (const a of [0, PI / 2])
      cara(cx + 0.52 - Math.cos(a) * 0.2, 1.5 - Math.sin(a) * 0.2, cx + 0.52 + Math.cos(a) * 0.2, 1.5 + Math.sin(a) * 0.2, 0.05, -0.038, '#8a3024');
    // pootevřené křídlo
    const k = vs > 0 ? -1.05 : -1.05;
    q4(
      g,
      [cx + k, 0.02, 0],
      [cx + k + 0.42, 0.02, 0.82],
      [cx + k + 0.42, 2.26, 0.82],
      [cx + k, 2.26, 0],
      '#5b6350',
      undefined,
      undefined,
      undefined,
      -0.2
    );
    q4(g, [cx + k + 0.42, 0.02, 0.82], [cx + k, 0.02, 0], [cx + k, 2.26, 0], [cx + k + 0.42, 2.26, 0.82], '#3f463a');
    // světlo v chodbě a červená lampa nad vraty
    pl(cx - 0.5, 1.95, cx + 0.05, 2.08, -0.3, '#8a6a30', 1, 1, 0, 1.4);
    g.at(cx, 2.95, 0.3, g => g.sph(0.16, '#7a120c', { seg: 7, e: 1.7 }));
    kr(cx - 0.12, 2.74, cx + 0.12, 2.84, 0.18, 0.42, '#2a2a28');
    // křídla zdí do svahu
    for (const s of [-1, 1]) {
      const a = cx + s * 3.3,
        e = cx + s * 3.95;
      s > 0
        ? mn(
            [
              [a, 0],
              [e, 0],
              [e, 0.5],
              [a, H - 0.3]
            ],
            0,
            dk(bet, 0.92)
          )
        : mn(
            [
              [e, 0],
              [a, 0],
              [a, H - 0.3],
              [e, 0.5]
            ],
            0,
            dk(bet, 0.92)
          );
    }
    kb(x0 - 0.1, H, x1 + 0.1, H + 0.24, -0.6, 0.14, bet, { s: true, b: true, t: dk(bet, 1.08) });
    if (zima) (previs(x0, x1, H + 0.24, 0.12, 0.17), ledy(x0, x1, H, 0.14, 1.6));
    if (typ === 0) S.znak(cx - vs * 2.35, 1.5, 0.52, 0.03);
    else pismo(String(3 + (S.p % 6)), cx - vs * 2.35, 1.05, 0.02, 0.95, '#cfc9b6');
  });
  // zakrytý zadek kvůli stínu
  q4(g, [L, 0, 0.6], [0, 0, 0.6], [0.8, H, 1.2], [L - 0.8, H, 1.2], '#24231f');
  // větrací hřiby, periskop, anténa, poklop
  const na2 = (x: number, z: number, q: (y: number) => void) => q(kopec((x + 0.5) / (L + 1), (D - 0.42 - z) / (D - 0.12)) - 0.15);
  for (const [x, z, R] of [
    [cx - 2.1, 3.6, 0.42],
    [cx + 2, 2.6, 0.34],
    [cx + 0.7, 4.4, 0.3]
  ] as const)
    na2(x, z, y => {
      g.at(x, y, z, g => {
        g.cyl(R * 0.62, R * 0.72, 0.95, hx('#6d6f68'), { seg: 9 });
        g.at(0, 0.95, 0, g =>
          g.lathe(
            [
              [R * 0.5, 0],
              [R * 1.5, 0.02],
              [R * 1.42, 0.2],
              [R * 0.8, 0.42],
              [0, 0.5]
            ],
            hx(typ === 1 ? '#5b6350' : '#7d7f76'),
            { seg: 11, e: -0.2 }
          )
        );
      });
      if (zima) return;
    });
  na2(cx - 0.6, 2.9, y => {
    trub(
      [
        [cx - 0.6, y, 2.9],
        [cx - 0.6, y + 1.7, 2.9]
      ],
      0.1,
      '#4a4f45',
      6
    );
    kr(cx - 0.8, y + 1.6, cx - 0.4, y + 1.95, 2.7, 3.15, '#4a4f45');
    na(cx - 0.6, y, 3.16, () => pl(-0.14, 1.66, 0.14, 1.88, 0, '#9ad0d8', 0.5, 0.7, 0, 0.5));
  });
  na2(cx + vs * 2.6, 4.6, y => {
    antena(cx + vs * 2.6, y, 4.6, 4.6, '#6d6f68');
    cervene(cx + vs * 2.6 + 0.02, y + 1, 4.6, 3.7);
  });
  if (typ !== 1) na2(cx - vs * 2.2, 2, y => velkyTalir(cx - vs * 2.2, y, 2, 1, '#7d806f'));
  // maskovací síť na tyčích
  if (typ === 1) {
    const P = (u: number, w: number): V3 => [
      lp(cx - 2.8, cx + 2.8, u),
      4.1 + 0.35 * Math.sin(u * 9) * Math.sin(w * 7) - Math.sin(u * PI) * 0.35,
      lp(D - 0.6, 1.4, w)
    ];
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 6; k++)
        if (r.ch(0.72)) {
          const c = r.pick(['#4f5a3c', '#6a6342', '#3f4a34', '#7a6a48']);
          q4(g, P(i / 9, k / 6), P((i + 1) / 9, k / 6), P((i + 1) / 9, (k + 1) / 6), P(i / 9, (k + 1) / 6), c);
        }
    for (const [u, w] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0.5, 0]
    ]) {
      const p = P(u, w);
      trub([[p[0], 0.8, p[2]], p], 0.05, '#4a3c2c', 4);
    }
  }
  pytlovka(vs > 0 ? 0 : cx + 1.6, vs > 0 ? cx - 1.6 : L, D + 1.7, 3);
};
/** Lomený portál (ajvan): rám z kachlů, hluboký výklenek, voštinová klenba. */
function ajvan(S: Sloh, w: number, h: number, wo: number, ho: number, hl: number) {
  const A = oblouk(wo, wo * 0.72, 0.27, 10),
    yp = ho - A[5][1];
  // plocha rámu kolem oblouku
  zdivo(S.mat, -w / 2, -wo / 2, 0, h, [], S.c, S.m);
  zdivo(S.mat, wo / 2, w / 2, 0, h, [], S.c, S.m);
  cipy(0, yp, h, A, 0, S.c, 1);
  // výklenek
  for (const s of [-1, 1])
    s < 0
      ? q4(g, [-wo / 2, 0, 0], [-wo / 2, 0, -hl], [-wo / 2, yp, -hl], [-wo / 2, yp, 0], dk(S.c, 0.7), dk(S.c, 0.45), dk(S.c, 0.45), dk(S.c, 0.7))
      : q4(g, [wo / 2, 0, -hl], [wo / 2, 0, 0], [wo / 2, yp, 0], [wo / 2, yp, -hl], dk(S.c, 0.45), dk(S.c, 0.7), dk(S.c, 0.7), dk(S.c, 0.45));
  for (let i = 0; i < A.length - 1; i++) {
    const [a, e] = [A[i], A[i + 1]],
      l = a[0] > e[0] ? 1 : -1;
    const P: [V3, V3, V3, V3] = [
      [a[0], yp + a[1], 0],
      [e[0], yp + e[1], 0],
      [e[0] * 0.55, yp + e[1] * 0.72, -hl],
      [a[0] * 0.55, yp + a[1] * 0.72, -hl]
    ];
    l > 0
      ? q4(g, P[0], P[3], P[2], P[1], i % 2 ? S.oz : S.oz2, undefined, dk(S.oz2, 0.4))
      : q4(g, P[0], P[1], P[2], P[3], i % 2 ? S.oz : S.oz2, undefined, dk(S.oz2, 0.4));
  }
  pl(-wo / 2, 0, wo / 2, yp, -hl, dk(S.c, 0.6), 0.9, 1);
  mn(
    A.map(([x, y]): V2 => [x * 0.98, yp + y * 0.98])
      .concat(
        [
          [-wo / 2, yp],
          [wo / 2, yp]
        ].slice(0, 0) as V2[]
      )
      .reverse(),
    -hl + 0.01,
    dk(S.oz, 0.55)
  );
  lemO(0, yp, A, 0.26, 0.1, S.li, 0.09, S.oz);
  for (const s of [-1, 1])
    for (let q = 0; q < yp - 0.2; q += 0.42)
      pl(s * (wo / 2 + 0.13) - 0.13, q, s * (wo / 2 + 0.13) + 0.13, q + 0.38, 0.05, Math.round(q / 0.42) % 2 ? S.oz : S.li);
  // kachlový rám a pás nápisu z ornamentů
  const u = w / 2 - 0.45;
  for (const s of [-1, 1])
    for (let q = 0.4; q < h - 1; q += 0.5)
      (pl(s * u - 0.24, q, s * u + 0.24, q + 0.46, 0.04, Math.round(q / 0.5) % 2 ? S.oz : S.oz2), kos(s * u, q + 0.23, 0.26, 0.26, 0.05, S.li));
  krat(
    -u - 0.24,
    u + 0.24,
    0.62,
    (x, i, q) => (pl(x - q / 2 + 0.02, h - 0.95, x + q / 2 - 0.02, h - 0.35, 0.04, i % 2 ? S.oz2 : S.oz), kos(x, h - 0.65, 0.34, 0.34, 0.05, S.li))
  );
}
KDO.medresa = (d, S0_) => {
  const { b } = d,
    cx = vstup(b),
    // mimo střední Asii a Kazachstán drží barvu kraje, kachle zůstávají tyrkysové
    S: Sloh =
      S0_.id === 'asie'
        ? S0_
        : {
            ...S0_,
            c: S0_.mat === 'srub' ? '#b59a6c' : S0_.c,
            mat: S0_.mat === 'srub' || S0_.mat === 'hladka' ? 'hlina' : S0_.mat,
            oz: '#1f8a9c',
            oz2: '#2f5fa0',
            li: '#d9c9a0',
            kop: '#1f8a9c',
            kop2: '#5ab0b4',
            obl: 0.27,
            ob: 0.27,
            okn: undefined,
            nad: 'plocha'
          },
    H = 4.2,
    qv = vRun(b),
    { L, D } = blok(d, S, {
      H,
      sokl: 0.3,
      okraj: 3.4,
      riz: [[cx - 3.3, cx + 3.3, 0.0002]],
      kde: () => ({ t: 'nic' }),
      navic: (f, K, R) => {
        // za portálem je výklenek, zeď tu není
        K.ot.push([cx - 1.9, 0, cx + 1.9, H]);
        // cely: lomené výklenky s oknem v každém poli
        for (const [a, e] of [
          [0.2, cx - 3.4],
          [cx + 3.4, b.L - 0.2]
        ])
          krat(a, e, 2.4, (x, i, w) => {
            const q = R.find(q => x > q.a && x < q.b) ?? qv,
              ww = Math.min(1.25, w - 0.9),
              st = stavOkna(b.ruin);
            K.ot.push([x - ww / 2, 0.75, x + ww / 2, 2.2]);
            sviti(d, 0, 0, q, x - ww / 2, 0.75, x + ww / 2, 2.2, 0, false, st);
            K.potom.push(() => {
              okno(x - ww / 2, 0.75, x + ww / 2, 2.2, st, S.ram, mrizka(3, 3), { zed: S.c, par: null, klid: true, strop: H });
              const A = oblouk(w - 0.5, (w - 0.5) * 0.72, 0.27, 8),
                B = oblouk(ww, ww * 0.72, 0.27, 8);
              for (let k = 0; k < B.length - 1; k++)
                t3(g, [x, 2.2, 0.012], [x + B[k + 1][0], 2.2 + B[k + 1][1], 0.012], [x + B[k][0], 2.2 + B[k][1], 0.012], k % 2 ? S.oz : S.oz2);
              lemO(x, 2.2, A, 0.2, 0.12, S.li, 0.1, S.oz);
              for (const s of [-1, 1]) kb(x + s * (w / 2 - 0.15) - 0.12, 0, x + s * (w / 2 - 0.15) + 0.12, 2.2, 0, 0.12, S.li);
            });
          });
      },
      vchod: null,
      okS: [],
      stit: (W, H2) => {
        for (const k of [0.2, 0.5, 0.8]) {
          const A = oblouk(2.2, 1.6, 0.27, 8);
          mn(
            A.map(([x, y]): V2 => [W * k + x, 1.9 + y])
              .concat([
                [W * k + 1.1, 0.5],
                [W * k - 1.1, 0.5]
              ] as V2[])
              .reverse(),
            0.02,
            dk(S.c, 0.78)
          );
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 4; j++) if ((i + j) % 2) kos(W * k + (i - 1) * 0.55, 0.85 + j * 0.45, 0.42, 0.42, 0.03, i % 2 ? S.oz : S.oz2);
          lemO(W * k, 1.9, A, 0.18, 0.08, S.li, 0.07);
        }
        S.pas(0.1, W - 0.1, H2 - 0.55, 0.42);
      }
    });
  na(0, 0, D, () => {
    S.pas(0.1, cx - 3.5, H - 0.55, 0.42);
    S.pas(cx + 3.5, L - 0.1, H - 0.55, 0.42);
  });
  const plo: PLO = { ...S.plo, c: S.c, h: 0.5, tvar: 'cimburi', deck: '#a08a62' };
  plocha(0, cx - 3.3, 0, D, H, { ...plo, kon: [true, false] });
  plocha(cx + 3.3, L, 0, D, H, { ...plo, kon: [false, true] });
  q4(g, [cx - 3.3, H + 0.05, D - 1.7], [cx + 3.3, H + 0.05, D - 1.7], [cx + 3.3, H + 0.05, 0], [cx - 3.3, H + 0.05, 0], '#a08a62');
  // vysoký portál nad vchodem
  const hp = 9.2,
    wp = 6.6;
  kr(cx - wp / 2, H, cx + wp / 2, hp, D - 1.7, D - 1.3, dk(S.c, 0.8), S.c);
  na(cx, 0, D + 0.35, () => {
    ajvan(S, wp, hp, 3.7, 6.9, 1.25);
    // branka na dně výklenku
    na(0, 0, -1.24, () => {
      dvere(0, '#4f3a26', 'rezba', { c2: '#8a6a44' });
      pl(-1.05, 2.4, 1.05, 3.1, 0.03, S.oz2);
      for (let i = 0; i < 5; i++) kos(-0.84 + i * 0.42, 2.75, 0.3, 0.4, 0.04, i % 2 ? S.li : S.oz);
    });
  });
  // boky portálu
  const X = cx + (vs * wp) / 2;
  naStit(X, D - 1.7, D + 0.35, () => zdivo(S.mat, 0, 2.05, 0, hp, [], S.c, S.m));
  q4(g, [cx - wp / 2, hp, D + 0.35], [cx + wp / 2, hp, D + 0.35], [cx + wp / 2, hp, D - 1.7], [cx - wp / 2, hp, D - 1.7], S.li);
  if (zima) na(0, 0, D + 0.35, () => (previs(cx - wp / 2, cx + wp / 2, hp, 0, 0.15), ledy(cx - wp / 2, cx + wp / 2, hp, 0.02, 1.2)));
  for (const s of [-1, 1]) {
    // rohové věžičky portálu
    const x = cx + s * (wp / 2 - 0.05);
    g.at(x, 0, D + 0.2, g => g.cyl(0.34, 0.42, hp + 0.5, hx(S.c), { seg: 8 }));
    for (let i = 0; i < 6; i++) g.at(x, 1.2 + i * 1.4, D + 0.2, g => g.cyl(0.4, 0.4, 0.34, hx(i % 2 ? S.oz : S.oz2), { seg: 8, open: true }));
    kopule(x, D + 0.2, hp + 0.5, 0.48, 0.75, S.kop, S.kop2, { n: 10, rad: 4, q: 1.3 });
  }
  // dvě kopule nad křídly
  for (const [k, R] of [
    [-1, 2.7],
    [1, 2.7]
  ] as const) {
    const x = k < 0 ? Math.max(3.2, cx - 7) : Math.min(L - 3.2, cx + 7);
    tambour(x, 5.6, H + 0.05, R * 0.93, 1.9, S.c, S.li, S.oz, S.oz2);
    kopule(x, 5.6, H + 1.95, R, 3.3, S.kop, S.kop2, { n: 24, rad: 8, q: 1.5, zeb: 0.08, spice: ZLATO });
  }
  // minaret na viditelném rohu
  const mx0 = vs > 0 ? L - 1.15 : 1.15,
    hm = 15.5,
    n = 9;
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n,
      R = (t: number) => lp(1.15, 0.72, t),
      seg = 12;
    for (let k = 0; k < seg; k++) {
      const a = -(k / seg) * TAU,
        e = -((k + 1) / seg) * TAU,
        P = (q: number, t: number): V3 => [mx0 + Math.cos(q) * R(t), hm * t, D - 1.1 + Math.sin(q) * R(t)];
      const vz: Cl = i % 2 ? ((k + i) % 2 ? S.oz : S.li) : od(S.c, 0.08);
      q4(g, P(a, t0), P(e, t0), P(e, t1), P(a, t1), dk(vz, 0.95), undefined, vz);
    }
  }
  g.at(mx0, hm, D - 1.1, g => {
    g.lathe(
      [
        [0.72, 0],
        [1.2, 0.5],
        [1.24, 0.72],
        [0.3, 0.74]
      ],
      hx(S.li),
      { seg: 12 }
    );
    g.at(0, 0.72, 0, g => g.cyl(0.55, 0.6, 1.7, hx('#2a2018'), { seg: 8 }));
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    kr(
      mx0 + Math.cos(a) * 0.95 - 0.1,
      hm + 0.72,
      mx0 + Math.cos(a) * 0.95 + 0.1,
      hm + 2.3,
      D - 1.1 + Math.sin(a) * 0.95 - 0.1,
      D - 1.1 + Math.sin(a) * 0.95 + 0.1,
      S.c
    );
  }
  g.at(mx0, hm + 0.9, D - 1.1, g => g.sph(0.34, '#7a4a18', { seg: 6, e: b.ruin < 0.7 ? 1.6 : 0 }));
  g.at(mx0, hm + 2.3, D - 1.1, g => g.cyl(1.2, 1.16, 0.22, hx(S.li), { seg: 12 }));
  kopule(mx0, D - 1.1, hm + 2.5, 1, 1.4, S.kop, S.kop2, { n: 12, rad: 5, q: 1.4, spice: ZLATO });
};

// ═════════════ kino, hotel, lázně ═════════════
/** Řada žárovek podél čáry; některé nesvítí. */
function zarovky(a: V3, b: V3, krok: number, c: Cl, mrtve = 0.2, R = 0.075) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / krok));
  for (let i = 0; i <= n; i++) {
    const z = !r.ch(mrtve),
      x = lp(a[0], b[0], i / n),
      y = lp(a[1], b[1], i / n),
      zz = lp(a[2], b[2], i / n);
    pl(x - R, y - R, x + R, y + R, zz, z ? dk(c, 0.5) : '#4a463c', 1, 1, 0.02, z ? 1.5 : 0);
  }
}
/** Družice s anténami; symbol, žádná značka. */
function druzice(x: number, y: number, z: number, R: number) {
  g.at(x, y, z, g => g.sph(R, '#b9bfc0', { seg: 14, e: -0.6 }));
  trub(
    Array.from({ length: 15 }, (_, i): V3 => [
      x + Math.cos((i / 14) * TAU) * R * 1.02,
      y + Math.sin((i / 14) * TAU) * R * 0.3,
      z + Math.sin((i / 14) * TAU) * R * 0.97
    ]),
    R * 0.05,
    '#7d8486',
    3
  );
  for (const [a, q] of [
    [-1, 0.5],
    [-1, -0.5],
    [-0.9, 1.1],
    [-0.9, -1.1]
  ] as const) {
    const u: V3 = [a * vs, -0.35 + (Math.abs(q) > 1 ? 0.5 : 0), q],
      L = Math.hypot(...u);
    trub(
      [
        [x + (u[0] / L) * R * 0.9, y + (u[1] / L) * R * 0.9, z + (u[2] / L) * R * 0.9],
        [x + (u[0] / L) * R * 3.4, y + (u[1] / L) * R * 3.4, z + (u[2] / L) * R * 3.4]
      ],
      R * 0.045,
      '#c9ced0',
      3
    );
  }
}
/** Svislý poutač na rohu: písmena pod sebou, čitelná z obou viditelných stran. */
function poutac(S: Sloh, s: string, x: number, y0: number, z: number, h: number, c: Cl, w = 1.5) {
  const n = s.length,
    H = n * h * 1.28 + 0.5;
  kr(x - w / 2, y0, x + w / 2, y0 + H, z - w / 2, z + w / 2, dk(S.tm, 0.6), S.li, 0.9);
  const lic = () => {
    for (let i = 0; i < n; i++) pismo(s[i], w / 2, y0 + H - 0.3 - (i + 1) * h * 1.28 + h * 0.2, 0.03, h, c, { e: 1, mrtve: 0.14, hl: 0.02 });
    for (const u of [0.08, w - 0.08]) zarovky([u, y0 + 0.2, 0.03], [u, y0 + H - 0.2, 0.03], 0.42, '#ffd070', 0.25, 0.05);
    pl(0, y0, w, y0 + 0.1, 0.02, S.oz);
    pl(0, y0 + H - 0.1, w, y0 + H, 0.02, S.oz);
  };
  na(x - w / 2, 0, z + w / 2, lic);
  naStit(x + (vs * w) / 2, z - w / 2, z + w / 2, lic);
  return y0 + H;
}
KDO.kino = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 0.8,
    HS = H + 3.3,
    nap = b.name ?? 'КИНО МИР',
    neon = r.pick(['#ff5a3c', '#ffb04a', '#5ac8ff', '#ff6a9a']),
    qf = vRun(b),
    { L, D } = blok(d, S, {
      H,
      mat: S.mat === 'srub' ? 'desky' : S.mat,
      zed: (f, i, q) => (q.type === 'foyer' ? S.c2 : S.c),
      kde: q => (q.type === 'foyer' ? { t: 'vitrina', y0: 0.35, holy: true } : hasWindow(q.type) ? undefined : { t: 'slepe', n: 1 }),
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        for (const s of [-1, 1]) lampa(cx + s * 1.3, 1.9, 0.02, '#ffd090');
      },
      okS: [],
      stit: (W, H2) => obraz(S, 'film', W * 0.5, 0.8, Math.min(5.4, H2 * 1.1), H2 - 1.6, b.ruin)
    });
  // hlediště: slepá hmota s hranami z neonu
  const zs = D - 3.1;
  hmota(
    S,
    0.5,
    L - 0.5,
    0.3,
    zs,
    H,
    HS,
    S.c,
    (w, h, st) => {
      const n = st ? 5 : 9;
      for (let i = 0; i < n; i++)
        if (S.mat !== 'srub') pl((i * w) / n + 0.16, 0.2, ((i + 1) * w) / n - 0.16, h - 0.5, 0.02, i % 2 ? dk(S.c, 0.78) : dk(S.c, 0.92));
      S.pas(0.1, w - 0.1, h - 0.95, 0.62);
    },
    { mat: S.mat === 'srub' ? 'desky' : S.mat }
  );
  if (S.nad === 'plocha') valena(0.5, L - 0.5, 0.3, zs, HS, 1.5, S.kr.c, { zebra: S.li, lem: S.li, der: S.kr.der, pr: 0.2 });
  else krov(S, 0.5, L - 0.5, 0.3, zs, HS, { nad: S.nad === 'sedlo' ? 'sedlo' : 'valba', h: 3, pr: 0.45 });
  if (S.nad === 'plocha') naStit(vs > 0 ? L - 0.5 : 0.5, 0.3, zs, () => oblCelo(0, zs - 0.3, HS, 1.42, S.c2));
  plocha(0, L, zs, D, H, { ...S.plo, h: 0.5, tvar: 'rovna' });
  // markýza se žárovkami
  const x0 = qf.a - 0.2,
    x1 = qf.b + 0.2,
    ym = FH - 0.05,
    hl = 1.95;
  na(0, 0, D, () => {
    const P: V3[] = [
        [x0, ym, 0],
        [x0 + 1.1, ym, hl],
        [x1 - 1.1, ym, hl],
        [x1, ym, 0]
      ],
      hm = 0.85;
    for (let i = 0; i < 3; i++) {
      const [a, e] = [P[i], P[i + 1]];
      q4(g, a, e, [e[0], ym + hm, e[2]], [a[0], ym + hm, a[2]], dk(S.oz, 0.85), undefined, S.oz);
    }
    q4(g, [x0, ym + hm, 0], [x0 + 1.1, ym + hm, hl], [x1 - 1.1, ym + hm, hl], [x1, ym + hm, 0], S.li);
    q4(g, [x0, ym, 0], [x1, ym, 0], [x1 - 1.1, ym, hl], [x0 + 1.1, ym, hl], '#4a3a20', undefined, undefined, undefined, b.ruin < 0.5 ? 0.6 : 0);
    // bílé pole s písmeny programu a řady žárovek
    pl(x0 + 1.4, ym + 0.16, x1 - 1.4, ym + hm - 0.16, hl + 0.012, '#8a8470', 1, 1, 0.02, 0.45);
    for (let i = 0, x = x0 + 1.7; x < x1 - 2; i++, x += r.f(0.3, 0.42))
      if (i % 6 !== 5) pl(x, ym + 0.28, x + 0.2, ym + hm - 0.3, hl + 0.02, '#1c1a18');
    for (const y of [ym + 0.08, ym + hm - 0.08]) {
      zarovky([x0 + 1.15, y, hl + 0.03], [x1 - 1.15, y, hl + 0.03], 0.36, '#ffd070', 0.22);
    }
    if (zima) (previs(x0 + 1.1, x1 - 1.1, ym + hm, hl, 0.14), ledy(x0 + 1.1, x1 - 1.1, ym, hl, 1));
    // ručně malované plakáty po stranách
    for (const s of [-1, 1]) {
      const x = s < 0 ? qf.a / 2 : (qf.b + L) / 2,
        w = Math.min(2.6, (s < 0 ? qf.a : L - qf.b) - 0.8);
      if (w > 1 && N === 1 && !hasWindow(s < 0 ? runs(patro(b, 0, 0), 'F')[0].type : runs(patro(b, 0, 0), 'F').slice(-1)[0].type))
        vyveska(S, x, 0.5, w, 2, 0.14, 0.4);
    }
    S.pas(0, x0, H - 0.72, 0.6);
    S.pas(x1, L, H - 0.72, 0.6);
  });
  // neon nad markýzou
  const hp = Math.min(1.7, (x1 - x0 - 0.4) / sirkaP(nap, 1));
  stresniNapis(nap, (x0 + x1) / 2, ym + 0.85, D + 1.55, hp, neon, { e: 1, mrtve: 0.16, noha: 0.35 });
  // rohový poutač a socha podle názvu
  const xr = vs > 0 ? L - 1 : 1;
  const yt = poutac(S, 'КИНО', xr, H + 0.2, D - 0.75, 1.15, '#ff5a3c');
  const zs2 = D * 0.42,
    ys = HS + (S.nad === 'plocha' ? 1.5 : 2.6),
    xs = cx - vs * 3.4;
  trub(
    [
      [xs, ys - 0.8, zs2],
      [xs, ys + 1.5, zs2]
    ],
    0.12,
    S.tm,
    5
  );
  if (nap === 'СПУТНИК') druzice(xs, ys + 2.3, zs2, 0.95);
  else if (nap === 'РОДИНА')
    na(
      xs,
      ys + 2.4,
      zs2,
      () => (cipata(0, 0, 1.5, 0.08, ZLATO, 12, 0.5, 0.2, -0.4), g.push().ry(PI), cipata(0, 0, 1.5, 0.08, ZLATO, 12, 0.5, 0.2, -0.4), g.pop()),
      vs * PI * 0.25
    );
  else globus(xs, ys + 0.4, zs2, 1.05, '#3f7a9c', '#8a9a5c', S.tm);
  spice(xr, yt, D - 0.75, 0.6, S.kov, S.spic);
};
KDO.hotel = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 0.5,
    typ = (S.p >> 1) % 3,
    mod = S.nad === 'plocha' || N > 5,
    mat: Mat = S.mat === 'srub' ? 'hladka' : S.mat === 'hladka' ? 'hladka' : S.mat,
    SS: Sloh = { ...S, m: S.m * (N > 5 ? 1.9 : 1.5), samb: N > 5 ? SAMB.nic() : S.samb },
    neon = r.pick(['#ff5a3c', '#5ac8ff', '#ffb04a', '#7ae08a']),
    nap = b.name ?? 'ГОСТИНИЦА',
    { L, D } = blok(d, SS, {
      H,
      mat,
      zed: f => (f === 0 ? S.c2 : S.c),
      kde: (q, f, w) =>
        f === 0
          ? { t: 'vitrina', y0: 0.35, holy: true }
          : { t: 'okno', n: w > 5.4 ? 2 : 1, w: Math.min(2.1, w - 2.2), y0: 0.35, y1: 2.35, tab: N > 5 ? 'dvoj' : S.tab, obl: null },
      patro: (f, R) => {
        if (!f) return;
        R.forEach((q, i) => {
          if (q.b - q.a < 3) return;
          const c = (i + f * (typ === 1 ? 1 : 0)) % 2 ? S.oz : typ === 2 ? S.oz2 : S.li;
          kb(q.a + 0.5, -0.16, q.b - 0.5, 0, 0, 0.95, dk(S.li, 0.85), { s: true });
          kb(q.a + 0.5, 0.06, q.b - 0.5, 0.86, 0.86, 0.95, c, { s: true });
          bok(vs > 0 ? q.b - 0.5 : q.a + 0.5, 0.06, 0.86, 0, 0.95, dk(c, 0.75));
          if (zima && f < 4) ledy(q.a + 0.5, q.b - 0.5, -0.16, 0.95, 0.7);
          if (r.ch(0.18)) pradlo(q.a + 0.7, q.b - 0.8, 1.7, 0.7, 0, 0.6);
        });
        // svislá žebra po celé výšce
        for (const q of R) if (q.a > 0.5) kb(q.a - 0.14, 0, q.a + 0.14, FH, 0, 1, S.li, { v: true });
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        kb(cx - 3.2, 2.55, cx + 3.2, 3.05, 0, 1.95, S.li, { s: true });
        pl(cx - 3.2, 2.62, cx + 3.2, 2.98, 1.962, S.oz);
        zarovky([cx - 3.05, 2.8, 1.98], [cx + 3.05, 2.8, 1.98], 0.42, '#ffd070', 0.2);
        for (const s of [-1, 1])
          (sloup(S, cx + s * 2.8, 0, 2.55, 1.65, 0.36, S.li, S.sl === 'beton' ? 'pilir' : S.sl), lampa(cx + s * 1.36, 1.9, 0.02, '#ffd090'));
        for (const s of [-1, 1])
          (g.at(cx + s * 1.9, 0, 1.2, g =>
            g.lathe(
              [
                [0.3, 0],
                [0.4, 0.5],
                [0.34, 0.55],
                [0, 0.5]
              ],
              hx(S.oz2),
              { seg: 8 }
            )
          ),
            g.at(cx + s * 1.9, 0.85, 1.2, g => g.sph(0.42, '#4a5f3c', { seg: 7 })));
        if (zima) (previs(cx - 3.2, cx + 3.2, 3.05, 1.92, 0.15), ledy(cx - 3.2, cx + 3.2, 2.55, 1.95, 1));
      },
      okS: [0.14, 0.86],
      okSv: { t: 'okno', w: 1.2, obl: null },
      okS0: 1,
      stit: (W, H2) => {
        for (const u of [0.32, 0.68]) kb(W * u - 0.16, 0, W * u + 0.16, H2, 0, 0.14, S.li, { v: true });
        pl(W * 0.33, 0.6, W * 0.67, H2 - 0.7, 0.02, S.c2, 0.85, 1.05);
        // svislý neon přes celý štít
        const s = nap.length > 6 ? 'ОТЕЛЬ' : nap,
          h = Math.min(2, (H2 - 2.4) / (s.length * 1.42));
        pl(W / 2 - h * 0.62, H2 - 1.2 - s.length * h * 1.42, W / 2 + h * 0.62, H2 - 0.8, 0.09, od('#262c30', 0.1), 0.85, 1.1);
        // písmena roztažená do šířky, štít je vidět z boku
        for (let i = 0; i < s.length; i++)
          (g
            .push()
            .t(W / 2, H2 - 1 - (i + 1) * h * 1.42 + h * 0.21, 0)
            .s(1.3, 1, 1),
            pismo(s[i], 0, 0, 0.13, h, neon, { e: 1, mrtve: 0.16, hl: 0.06 }),
            g.pop());
      }
    });
  na(0, 0, D, () => S.pas(0, L, H - 0.56, 0.48));
  if (mod) {
    plocha(0, L, 0, D, H, { ...S.plo, h: Math.min(0.8, S.plo.h ?? 0.8) });
    const w = sirkaP(nap, 2.1);
    if (typ === 0) {
      // rozhledna s kruhovou restaurací
      const x = cx - vs * 6.2,
        z = D * 0.48,
        y = H + 1.6;
      g.at(x, H, z, g => g.cyl(1.5, 1.7, 1.7, hx(S.c2), { seg: 12 }));
      g.at(x, y, z, g => g.cyl(3.6, 2.9, 0.5, hx(S.li), { seg: 18 }));
      g.at(x, y + 0.5, z, g =>
        g.cyl(3.45, 3.45, 1.5, hx(b.ruin < 0.6 ? '#7a5628' : '#2c3f4a'), { seg: 18, open: true, e: b.ruin < 0.6 ? 0.9 : -0.8, ao: 0 })
      );
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        trub(
          [
            [x + Math.cos(a) * 3.48, y + 0.5, z + Math.sin(a) * 3.48],
            [x + Math.cos(a) * 3.48, y + 2, z + Math.sin(a) * 3.48]
          ],
          0.06,
          S.li,
          3
        );
      }
      klinova(
        x,
        z,
        y + 2,
        3.9,
        1.5,
        [
          [1, 0],
          [0.98, 0.16],
          [0.6, 0.5],
          [0.2, 0.75],
          [0.1, 1]
        ],
        18,
        i => (i % 2 ? S.kop : S.li),
        0,
        -0.3
      );
      cervene(x, y + 3.4, z, 1.8);
    } else if (typ === 1) {
      const x = cx - vs * 7;
      hmota(
        S,
        x - 3.4,
        x + 3.4,
        2,
        D - 2.4,
        H,
        H + 2.9,
        S.c2,
        (w, h, st) => {
          for (let i = 0, n = st ? 3 : 4; i < n; i++)
            pl(
              (i * w) / n + 0.18,
              0.7,
              ((i + 1) * w) / n - 0.18,
              2.2,
              0.03,
              b.ruin < 0.6 ? '#6a4a24' : '#2c3f4a',
              0.8,
              1.2,
              0.08,
              b.ruin < 0.6 ? 0.7 : -0.8
            );
        },
        { mat }
      );
      hlava(S, x, D * 0.42, H + 2.9, 1.9, 3.6);
    } else {
      const x = cx - vs * 7.5;
      nadrz(x, H + 0.05, D * 0.42, 1.6, 2.2, mx(S.c2, '#8d9190', 0.3), { pas: S.oz, strecha: S.kop, nohy: 1.6 });
      prihrada(x + vs * 5, D * 0.3, H + 0.05, 6, 0.8, S.tm, S.oz2, true, [0.5, L - 0.5]);
    }
    stresniNapis(nap, Math.max(w / 2 + 0.4, Math.min(L - w / 2 - 0.4, cx + vs * 3)), H + 0.7, D - 0.4, 2.1, neon, {
      e: 1,
      mrtve: 0.2,
      chybi: b.ruin * 0.08,
      noha: 0.9
    });
    vybav(d, S, 1, L - 1, 1, D - 3, H, { n: 1, kom: 1, volno: [[cx - vs * 6.5 - 4.4, cx - vs * 6.5 + 4.4]] });
  } else {
    const { T, h } = krov(S, 0, L, 0, D, H, { h: S.id === 'vsibir' || S.id === 'pobalti' ? 5.6 : Math.min(4, S.sk * D * 0.5) });
    for (const x of [L * 0.14, L * 0.34, L * 0.66, L * 0.86])
      vikyr(x, H + 0.55, D + 0.05, T, 1.9, 1.35, 0.9, { zed: S.c, ram: S.ram, kr: { ...S.kr, plachta: undefined }, lem: S.li });
    stresniNapis(nap, cx, H + h * 0.62, D * 0.5 + D * 0.5 * (1 - 0.62) + 0.4, 2, neon, { e: 1, mrtve: 0.2, noha: 0.6 });
  }
};
/** Palma v kádi. */
function palma(x: number, y: number, z: number, h: number, k = 0.9) {
  g.at(x, y, z, g =>
    g.lathe(
      [
        [0.42, 0],
        [0.5, 0.5],
        [0.42, 0.56],
        [0, 0.5]
      ],
      '#8a6a4a',
      { seg: 8 }
    )
  );
  trub(
    [
      [x, y + 0.5, z],
      [x + 0.08, y + h * 0.6, z],
      [x + 0.02, y + h, z]
    ],
    0.12,
    '#6d5438',
    5
  );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.3,
      c = Math.cos(a) * k,
      s = Math.sin(a) * k;
    const P: V3[] = [
      [x, y + h, z],
      [x + c * 0.7, y + h + 0.42, z + s * 0.7],
      [x + c * 1.45, y + h + 0.1, z + s * 1.45],
      [x + c * 1.8, y + h - 0.6, z + s * 1.8]
    ];
    for (let j = 0; j < 3; j++) {
      const w0 = [0.1, 0.24, 0.18, 0.03][j],
        w1 = [0.1, 0.24, 0.18, 0.03][j + 1],
        [p, q] = [P[j], P[j + 1]];
      const A: V3 = [p[0] - s * w0, p[1], p[2] + c * w0],
        B: V3 = [p[0] + s * w0, p[1], p[2] - c * w0],
        C2: V3 = [q[0] + s * w1, q[1], q[2] - c * w1],
        D2: V3 = [q[0] - s * w1, q[1], q[2] + c * w1];
      const col = dk(i % 2 ? '#4f6a3a' : '#5d7a42', 0.85 + j * 0.1);
      q4(g, A, D2, C2, B, col);
      q4(g, B, C2, D2, A, dk(col, 0.6));
    }
  }
}
KDO.lazne = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 0.5,
    mod = S.nad === 'plocha' || N > 3,
    teplo = b.ruin < 0.65,
    ty = S.id === 'zsibir' || S.id === 'ural' ? '#4f8f92' : S.id === 'dalny' || S.id === 'asie' ? S.oz : '#3f8f8a',
    zp = 1.85,
    SS: Sloh = N > 3 ? { ...S, m: S.m * 1.5, samb: SAMB.nic() } : S,
    { L, D } = blok(d, SS, {
      H,
      c: mx(S.c, S.li, S.mat === 'hladka' ? 0.4 : 0),
      kde: (q, f, w) =>
        f === 0
          ? hasWindow(q.type)
            ? { t: 'vitrina', y0: 0.4, holy: true }
            : { t: 'slepe' }
          : { t: 'okno', n: w > 5.4 ? 2 : 1, w: 1.8, y0: 0.3, y1: 2.4, tab: 'vys', obl: null },
      patro: (f, R) => {
        if (f < 1) return;
        for (const q of R) {
          if (q.b - q.a < 3) continue;
          kb(q.a + 0.25, -0.16, q.b - 0.25, 0, 0, 1, dk(S.li, 0.85), { s: true });
          tycky(q.a + 0.28, q.b - 0.28, 0.05, 0.9, 0.96, f % 2 ? ty : S.li, N > 4 ? 0.37 : 0.28);
          for (const x of [q.a, q.b]) if (x > 0.3 && x < b.L - 0.3) kb(x - 0.2, 0, x + 0.2, FH, 0, 1.04, S.li, { v: true });
          if (zima && f < 4) (previs(q.a + 0.25, q.b - 0.25, 0.92, 0.98, 0.08), ledy(q.a + 0.25, q.b - 0.25, -0.16, 1, 0.8));
        }
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        for (const s of [-1, 1]) lucerna(cx + s * 1.32, 1.9, 0.05);
      },
      okS: [0.16, 0.84],
      okSv: { t: 'okno', w: 1.2, obl: null },
      stit: (W, H2) => {
        const h = Math.min(H2 - 2, 7);
        obraz(S, S.p & 1 ? 'ovoce' : 'had', W / 2, (H2 - h) / 2, 5, h, b.ruin);
      }
    }),
    n = 10,
    X = rozsir(0.45, L - 0.45, n + 1),
    XX = X.map(x => (Math.abs(x - cx) < 1.5 ? cx + (x >= cx ? 1.65 : -1.65) : x)).filter((x, i, a) => !i || x - a[i - 1] > 0.6);
  // kolonáda přes celé průčelí, nad ní terasa
  sloupy(S, XX, 0, FH + 0.15, D + zp - 0.4, 0.5);
  kr(0, FH + 0.15, L, FH + 0.7, D, D + zp, S.li, '#a59f92');
  q4(g, [0, FH + 0.15, D], [L, FH + 0.15, D], [L, FH + 0.15, D + zp], [0, FH + 0.15, D + zp], dk(S.li, 0.45));
  na(0, 0, D + zp, () => {
    S.pas(0.1, L - 0.1, FH + 0.18, 0.46);
    balustra(0, L, FH + 0.7, S.li, S.id === 'jih' || S.id === 'stred' || S.id === 'ukraj' ? vaza(S.li) : undefined);
    if (zima) ledy(0, L, FH + 0.17, 0, 1);
  });
  const nap = b.name ?? 'САНАТОРИЙ';
  na(0, 0, D + zp, () => deskaNapis(nap, cx, FH + 0.78, 0.3, 0.98, '#7fe8d8', '#24403e', S.li, { e: 0.95, mrtve: 0.15 }));
  // střecha s velkou kopulí nad střední částí
  let yk = H;
  if (mod) {
    plocha(0, L, 0, D, H, { ...S.plo });
    vybav(d, S, 1, L - 1, 1, D - 3, H, { n: 1, kom: 1, kour: 0.8, volno: [[cx - 4.6, cx + 4.6]] });
  } else {
    krov(S, 0, L, 0, D, H, { h: Math.min(3.6, S.sk * D * 0.5) });
    yk = H + 1.2;
  }
  const zk = D * 0.5,
    R = 3.7;
  hmota(S, cx - R - 0.3, cx + R + 0.3, zk - R - 0.3, zk + R + 0.3, H, yk + 1.1, S.c2, (w, h) => S.pas(0.1, w - 0.1, h - 0.7, 0.5));
  if (S.id === 'asie')
    (tambour(cx, zk, yk + 1.1, R * 0.92, 1.6, S.c, S.li, S.oz, S.oz2),
      kopule(cx, zk, yk + 2.7, R, 3.6, S.kop, S.kop2, { n: 20, q: 1.4, zeb: 0.07, spice: ZLATO, rad: 6 }));
  else {
    buben(cx, zk, yk + 1.1, R * 0.93, 1.6, S.c, S.li, teplo ? 0.7 : 0, 12);
    if (S.id === 'vsibir' || S.id === 'pobalti' || S.id === 'kavkaz' || S.id === 'povolzi')
      stan(cx, zk, yk + 2.7, R, 3.6, 12, { ...S.kr, plachta: undefined, m: 0.9 }, PI / 12);
    else
      klinova(
        cx,
        zk,
        yk + 2.7,
        R,
        2.9,
        [
          [1, 0],
          [0.98, 0.17],
          [0.9, 0.4],
          [0.73, 0.63],
          [0.5, 0.82],
          [0.24, 0.94],
          [0.2, 0.97]
        ],
        24,
        i => (i % 3 ? S.kop : S.kop2)
      );
    const yl = yk + (S.id === 'vsibir' || S.id === 'pobalti' || S.id === 'kavkaz' || S.id === 'povolzi' ? 6 : 5.4);
    spice(cx, yl, zk, 0.9, S.kov, S.spic);
  }
  // pára z horkého zřídla
  if (teplo)
    for (const x of [cx - vs * 8.4, cx - vs * 9.6]) {
      g.at(x, H, D * 0.4, g => g.cyl(0.42, 0.42, 1.2, hx(ty), { seg: 10, top: '#1a1a18' }));
      dym(x, H + 1.2, D * 0.4, 1.1);
    }
  if (S.id === 'jih' || S.id === 'kavkaz' || S.id === 'asie' || S.id === 'kazach' || S.id === 'ukraj')
    for (const s of [-1, 1])
      for (const k of [3.2, 7.4]) if (cx + s * k > 0.6 && cx + s * k < L - 0.6) palma(cx + s * k, FH + 0.7, D + 1.05, 2.3, 0.62);
  if (S.id !== 'jih' && S.id !== 'kavkaz') for (const s of [-1, 1]) slunecnik(cx + s * 9, FH + 0.7, D + 0.95, 2, ty, S.li);
};
/** Slunečník na terase. */
function slunecnik(x: number, y: number, z: number, h: number, c: Cl, c2: Cl) {
  trub(
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.05,
    '#8d8a80',
    4
  );
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = -(i / n) * TAU,
      e = -((i + 1) / n) * TAU,
      P: V3 = [x + Math.cos(a) * 1.15, y + h - 0.32, z + Math.sin(a) * 1.15],
      Q: V3 = [x + Math.cos(e) * 1.15, y + h - 0.32, z + Math.sin(e) * 1.15];
    t3(g, P, Q, [x, y + h + 0.1, z], i % 2 ? c : c2);
    t3(g, Q, P, [x, y + h, z], '#3a342c');
  }
}

// ═════════════ kasárna, věznice, hangár ═════════════
/** Strážní budka na nohách: ochoz, zasklená kabina, stříška kraje a světlomet. */
function strazni(S: Sloh, x: number, z: number, y: number, h: number, w: number, on: boolean, tk: Cl = S.tm) {
  for (const a of [-1, 1])
    for (const e of [-1, 1])
      trub(
        [
          [x + a * w * 1.15, y, z + e * w * 1.15],
          [x + a * w * 0.85, y + h, z + e * w * 0.85]
        ],
        0.1,
        tk,
        4
      );
  for (const [a, e, i, k] of [
    [-1, 1, 1, 1],
    [vs, 1, vs, -1]
  ] as const)
    (trub(
      [
        [x + a * w * 1.1, y + 0.2, z + e * w * 1.1],
        [x + i * w * 0.9, y + h - 0.2, z + k * w * 0.9]
      ],
      0.055,
      tk,
      3
    ),
      trub(
        [
          [x + i * w * 1.1, y + 0.2, z + k * w * 1.1],
          [x + a * w * 0.9, y + h - 0.2, z + e * w * 0.9]
        ],
        0.055,
        tk,
        3
      ));
  const Y = y + h,
    W = w + 0.55;
  kr(x - W, Y, x + W, Y + 0.16, z - W, z + W, dk(tk, 0.8), '#6d5a44');
  trubky(
    [
      [x - W, Y + 0.16, z + W],
      [x + W, Y + 0.16, z + W],
      [x + vs * W, Y + 0.16, vs > 0 ? z - W : z + W]
    ].slice(0, vs > 0 ? 3 : 2) as V3[],
    0.8,
    S.li,
    1
  );
  if (vs < 0)
    trubky(
      [
        [x - W, Y + 0.16, z - W],
        [x - W, Y + 0.16, z + W]
      ],
      0.8,
      S.li,
      1
    );
  kr(x - w, Y + 0.16, x + w, Y + 1.15, z - w, z + w, S.c2);
  kr(x - w + 0.06, Y + 1.15, x + w - 0.06, Y + 2.05, z - w + 0.06, z + w - 0.06, on ? '#7a5a2a' : '#26363e');
  // rozsvícená skla
  const sk = () => {
    pl(-w + 0.1, 1.17, w - 0.1, 2.03, 0.01, on ? '#7a5426' : '#2a3c46', 0.8, 1.2, 0.05, on ? 1 : -0.9);
    for (const q of [-w + 0.05, 0, w - 0.05]) pl(q - 0.05, 1.15, q + 0.05, 2.05, 0.02, S.ram);
  };
  na(x, Y, z + w - 0.05, sk);
  naStit(x + vs * (w - 0.05), z - w, z + w, () => na(w, Y, 0, sk));
  stan(x, z, Y + 2.05, (w + 0.4) * Math.SQRT2, 1.1, 4, { ...S.kr, der: 0, plachta: undefined, m: 0.8 });
  svetlomet(x - vs * w * 0.2, Y + 0.3, z + W - 0.1, on);
  return Y + 3.15;
}
/** Kotouče ostnatého drátu podél hrany. */
function ostnaty(x0: number, x1: number, y: number, z: number, R = 0.3) {
  const n = Math.round((x1 - x0) / 0.62);
  for (let i = 0; i < n; i++) {
    const x = lp(x0, x1, (i + 0.5) / n),
      P: V3[] = Array.from({ length: 7 }, (_, k): V3 => [
        x + Math.sin((k / 6) * TAU) * R * 0.55,
        y + R + Math.cos((k / 6) * TAU) * R,
        z + Math.sin((k / 6) * TAU) * R * 0.75
      ]);
    trub(P, 0.022, i % 3 ? '#8b8f90' : '#6d5a4c', 3);
  }
  const k = Math.max(1, Math.round((x1 - x0) / 3.4));
  for (let i = 0; i <= k; i++)
    trub(
      [
        [lp(x0, x1, i / k), y - 0.1, z],
        [lp(x0, x1, i / k), y + 0.85, z + 0.2]
      ],
      0.045,
      '#3a3835',
      3
    );
}
KDO.kasarna = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 0.7,
    zel = S.id === 'asie' || S.id === 'kazach' ? '#7d7348' : S.id === 'dalny' ? '#3f5f6a' : '#56663f',
    hv: Cl = S.id === 'sever' || S.id === 'pobalti' ? S.li : '#c8402c',
    P = 3.4,
    { L, D } = blok(d, S, {
      H,
      zed: () => S.c,
      riz: [[cx - P, cx + P, 0.55]],
      rizC: S.c2,
      okraj: 1.6,
      kde: (q, f, w) => (hasWindow(q.type) ? { t: 'okno', n: Math.max(1, Math.round(w / 2.5)), w: 1.35 } : { t: 'slepe' }),
      patro: f => {
        // přísný rytmus: svislé pilíře po celé délce
        krat(0, b.L, 5.6, (x, i, w) => {
          const X = x - w / 2;
          if (i && Math.abs(X - cx) > P + 0.6 && S.mat !== 'srub')
            kb(X - 0.24, 0, X + 0.24, f === N - 1 ? H - f * FH - 0.6 : FH, 0, 0.17, S.li, { v: true });
        });
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'kazety', { c2: S.li });
        for (const s of [-1, 1]) (sloup(S, cx + s * 1.62, 0, 2.62, 0.75, 0.5, S.li), lucerna(cx + s * 1.28, 1.85, 0.05));
        kb(cx - 2.2, 2.62, cx + 2.2, 3.1, 0, 1.2, S.li, { s: true });
        if (zima) (previs(cx - 2.2, cx + 2.2, 3.1, 1.18, 0.14), ledy(cx - 2.2, cx + 2.2, 2.62, 1.2, 1));
      },
      okS: [0.17, 0.83],
      stit: (W, H2) => obraz(S, 'raketa', W / 2, 0.9, 4.2, H2 - 2, b.ruin)
    }),
    zf = D + 0.55;
  na(0, 0, D, () => {
    S.pas(0.1, cx - P, H - 0.68, 0.56);
    S.pas(cx + P, L - 0.1, H - 0.68, 0.56);
  });
  // veliká hvězda na rizalitu: jen tvar z plechu
  const hvezda = (y: number, z: number, R: number) => {
    kruh(cx, y, R * 1.32, z, zel, 18);
    prsten(cx, y, R * 1.22, R * 1.36, z + 0.02, S.li, 18);
    cipata(cx, y, R, z + 0.03, hv, 5, 0.42, 0.24, 0.35, dk(hv, 0.62));
  };
  // střecha
  let T = 0,
    hk = 0;
  if (S.nad === 'plocha') {
    plocha(0, L, 0, D, H, { ...S.plo });
    na(cx, 0, zf, () => {
      const hh = 2.5,
        A: V2[] = [
          [P, 0],
          [P, 0.7],
          [P * 0.62, 0.7],
          [P * 0.62, hh],
          [0, hh]
        ];
      silueta(0, H, A, S.c2, S.li, 0.4, 0.2);
    });
    na(0, 0, zf + 0.06, () => hvezda(H + 0.35, 0, 1.45));
  } else {
    const q = krov(S, 0, L, 0, D, H, { nad: S.nad, h: S.id === 'vsibir' || S.id === 'pobalti' ? 5 : Math.min(3.8, S.sk * D * 0.5) });
    ((T = q.T), (hk = q.h));
    na(0, 0, 0, () => celo(S, cx, H, zf, P * 2 + 0.6, 3.1, T, () => 0, { c: S.c2 }));
    na(0, 0, zf + (lomeny(S) ? 0.62 : 0.14), () => hvezda(H + 0.25, 0, 1.35));
  }
  const nap = b.name ?? 'ЧАСТЬ';
  na(0, 0, zf, () => deskaNapis(nap, cx, 3.14, 1.02, 0.74, '#ffce7a', dk(zel, 0.6), S.li, { e: 0.8, mrtve: 0.12 }));
  // hlídková věž na viditelném rohu a stožár s vlajkou
  const xv = vs > 0 ? L - 1.9 : 1.9,
    on = b.ruin < 0.55;
  const yv = S.nad === 'plocha' ? H + 0.1 : H + 0.2;
  strazni(S, xv, D - 2.1, yv, S.nad === 'plocha' ? 2.5 : 2.9, 0.95, on);
  const xs = cx - vs * 7.6;
  if (S.nad === 'plocha') {
    prihrada(xs, D * 0.35, H + 0.05, 8.5, 0.9, S.tm, S.oz2, true, [0.5, L - 0.5]);
    velkyTalir(cx - vs * 3.4 - 1, H + 0.05, D * 0.42, 1.75, '#9a9c8c');
    kr(xs + vs * 2.2 - 0.8, H, xs + vs * 2.2 + 0.8, H + 1, 2, 3.4, zel, dk(zel, 1.15));
    vybav(d, S, 1, L - 1, 1, D - 3, H, {
      n: 1,
      kom: 1,
      volno: [
        [cx - 8, cx + 8],
        [xv - 2.6, xv + 2.6]
      ]
    });
  } else {
    antena(xs, H + hk - 0.3, D / 2, 5.2);
    cervene(xs + 0.02, H + hk + 1, D / 2, 4.3);
    komin(cx + vs * 5.2, H + hk - 1.1, D / 2 - 0.4, 2.3, S.komin, { w: 1.2, kour: on ? 0.9 : 0 });
  }
  prapor(cx + (vs > 0 ? 2.7 : 2.2), H + (S.nad === 'plocha' ? 0.6 : 0.3), zf + 0.05, 3.9, zel, hv);
  // maskovací pruhy na soklu, budka a pytle u vchodu
  budka(cx - 2.95, D + 1.35, S.li, zel);
  pytlovka(cx + 2.2, cx + 5.4, D + 1.5, 4);
  if (b.ruin > 0.25) pytlovka(cx - 7.6, cx - 4, D + 1.5, 3);
  if (b.ruin > 0.4) ostnaty(cx + 2.3, cx + 5.3, 0.82, D + 1.3);
};
KDO.veznice = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 1.5,
    mat: Mat = S.mat === 'hladka' && S.p & 1 ? 'kvadry' : S.mat === 'srub' ? 'srub' : S.mat,
    c = mx(S.c, S.mat === 'cihla' ? '#5d3428' : '#77746a', 0.38),
    li = mx(S.li, '#8d897c', 0.3),
    R = 1.9,
    on = b.ruin < 0.6,
    P = 2.9,
    { L, D } = blok(
      d,
      { ...S, c, li },
      {
        H,
        mat,
        c,
        riz: [[cx - P, cx + P, 0.6]],
        rizC: mx(S.c2, '#6d6a60', 0.3),
        okraj: 3.1,
        sokl: 0.9,
        kde: (q, f, w) => {
          if (!hasWindow(q.type)) return { t: 'slepe', n: 1, w: 1 };
          return q.type.startsWith('cela')
            ? { t: 'mriz', n: Math.max(1, Math.round(w / 2)), w: 0.85, y0: 1.3, y1: 2.2 }
            : { t: 'mriz', n: Math.max(1, Math.round(w / 2.4)), w: 1.1, y0: 1, y1: 2.25 };
        },
        patro: (f, Q) => {
          // plechové clony před okny cel: světlo jde jen nahoru
          if (f)
            for (const q of Q)
              if (q.type.startsWith('cela'))
                krat(q.a, q.b, 2, (x, i) => {
                  if (Math.abs(x - cx) < P + 0.4 || !r.ch(0.42)) return;
                  q4(
                    g,
                    [x - 0.56, 1.2, 0.08],
                    [x + 0.56, 1.2, 0.08],
                    [x + 0.56, 1.95, 0.42],
                    [x - 0.56, 1.95, 0.42],
                    mx(S.tm, '#7a4a30', 0.4),
                    undefined,
                    dk(S.tm, 1.2)
                  );
                  bok(vs > 0 ? x + 0.56 : x - 0.56, 1.2, 1.95, 0.06, 0.4, dk(S.tm, 0.7));
                });
          kb(0, FH - 0.12, cx - P, FH + 0.1, 0, 0.12, li);
          kb(cx + P, FH - 0.12, b.L, FH + 0.1, 0, 0.12, li);
        },
        vchod: cx => {
          // vrata z ocelových plátů s nýty, nad nimi mříž
          const w = 2.05;
          for (const s of [-1, 1]) {
            const [a, e] = s < 0 ? [cx - w, cx - 1.05] : [cx + 1.05, cx + w];
            pl(a, 0, e, 3.05, 0.05, '#4a5250', 0.7, 1.05, 0.05, -0.2);
            for (let i = 0; i < 5; i++)
              for (const u of [0.22, 0.78])
                kb(lp(a, e, u) - 0.05, 0.35 + i * 0.6, lp(a, e, u) + 0.05, 0.45 + i * 0.6, 0.05, 0.1, '#6d7674', { s: false });
          }
          pl(cx - 1.05, 2.3, cx + 1.05, 3.05, 0.05, '#4a5250', 0.9, 1.05, 0.05, -0.2);
          dvere(cx, '#3a4240', 'prkna', { c2: '#6d7674' });
          pl(cx - 0.42, 1.5, cx - 0.02, 1.66, 0.075, on ? '#8a5a20' : '#141210', 1, 1, 0, on ? 1.2 : 0);
          const A = oblouk(2 * w, 0.9, -0.17, 8);
          mn(A.map(([x, y]): V2 => [cx + x, 3.05 + y]).reverse(), 0.045, '#1a1c1c');
          for (let i = -4; i <= 4; i++)
            pl(
              cx + i * 0.42 - 0.035,
              3.05,
              cx + i * 0.42 + 0.035,
              3.05 + 0.82 * Math.sqrt(Math.max(0, 1 - ((i * 0.42) / w) ** 2)) + 0.05,
              0.06,
              '#8d8f88'
            );
          lemO(cx, 3.05, A, 0.34, 0.14, li, 0.14, S.oz);
          for (const s of [-1, 1])
            (kb(cx + s * (w + 0.2) - 0.2, 0, cx + s * (w + 0.2) + 0.2, 3.1, 0, 0.16, li, { v: true }),
              lampa(cx + s * (w + 0.2), 3.35, 0.16, '#ff9a50', on ? 1 : 0));
        },
        okS: [0.3, 0.5, 0.7],
        okSv: { t: 'okno', w: 0.8, y0: 1.35, y1: 2.15, tab: 'jedno', obl: null },
        stit: (W, H2) => {
          for (let f = 0; f < N; f++)
            for (const k of [0.3, 0.5, 0.7])
              for (let i = 0; i < 3; i++)
                pl(W * k - 0.28 + i * 0.28 - 0.03, f * FH + 1.3, W * k - 0.28 + i * 0.28 + 0.03, f * FH + 2.2, 0.05, '#26241f');
          S.pas(R, W - R, H2 - 1.25, 0.55);
        }
      }
    );
  const zf = D + 0.6;
  na(0, 0, D, () => {
    S.pas(R, cx - P, H - 1.25, 0.55);
    S.pas(cx + P, L - R, H - 1.25, 0.55);
    // vysunutý ochoz na krakorcích
    for (const [a, e] of [
      [R * 0.8, cx - P],
      [cx + P, L - R * 0.8]
    ]) {
      kb(a, H - 0.5, e, H, 0, 0.32, li, { s: true });
      krat(a, e, 1.1, x => kb(x - 0.14, H - 0.85, x + 0.14, H - 0.5, 0, 0.26, li, { s: true }));
    }
  });
  // brána: předsazená věž se světlem a hodinami
  hmota(
    S,
    cx - P,
    cx + P,
    D - 3.4,
    zf,
    H,
    H + 2.6,
    mx(S.c2, '#6d6a60', 0.3),
    (w, h, st) => {
      if (st) {
        pl(w / 2 - 0.5, 0.7, w / 2 + 0.5, 1.7, 0.03, on ? '#6a4a22' : '#22303a', 1, 1, 0.05, on ? 0.8 : -0.8);
        return;
      }
      for (const u of [0.2, 0.8]) {
        pl(w * u - 0.42, 0.7, w * u + 0.42, 1.75, 0.03, on ? '#6a4a22' : '#22303a', 0.9, 1.1, 0.05, on ? 0.8 : -0.8);
        for (let i = -1; i <= 1; i++) pl(w * u + i * 0.24 - 0.03, 0.65, w * u + i * 0.24 + 0.03, 1.8, 0.04, '#26241f');
      }
      hodinyS(w / 2, 1.22, 0.72, 0.06);
    },
    { mat }
  );
  if (S.nad === 'plocha') plocha(cx - P, cx + P, D - 3.4, zf, H + 2.6, { ...S.plo, h: 0.6, tvar: 'cimburi' });
  else krov(S, cx - P, cx + P, D - 3.4, zf, H + 2.6, { nad: 'valba', h: 2.6, pr: 0.4 });
  // siréna nad branou
  g.at(cx, H + (S.nad === 'plocha' ? 3.4 : 5.2), D - 1.4, g => {
    g.cyl(0.08, 0.08, 1.1, '#3a3835', { seg: 5 });
    g.at(0, 1.1, 0, g =>
      g.lathe(
        [
          [0.2, 0],
          [0.55, 0.12],
          [0.2, 0.3],
          [0.55, 0.48],
          [0, 0.62]
        ],
        '#8a3024',
        { seg: 9 }
      )
    );
  });
  // hlavní střecha: s nízkou atikou a drátem
  if (S.nad === 'plocha') {
    plocha(0, L, 0, D, H, { ...S.plo, h: 0.7, tvar: S.plo.tvar === 'cimburi' ? 'cimburi' : 'rovna' });
    vybav(d, S, 3, L - 3, 1, D - 4, H, { n: 2, kom: 2, volno: [[cx - P - 1, cx + P + 1]] });
    ostnaty(R * 1.6, cx - P - 0.3, H + 0.75, D);
    ostnaty(cx + P + 0.3, L - R * 1.6, H + 0.75, D);
  } else {
    // za ochozem začíná střecha
    krov(S, 0, L, 0, D - 0.4, H, { nad: 'valba', h: Math.min(3.6, S.sk * D * 0.5), pr: 0.1 });
    ostnaty(R * 1.6, cx - P - 0.3, H + 0.05, D + 0.12);
    ostnaty(cx + P + 0.3, L - R * 1.6, H + 0.05, D + 0.12);
    for (const s of [-1, 1]) komin(cx + s * 6, H + 2.2, D / 2, 2.2, S.komin, { w: 1.2, kour: s > 0 && on ? 0.8 : 0 });
  }
  // nárožní věže s kuželem kraje, ochozem a světlometem
  const veze: [number, number, number][] = [
    [0.5, D - 0.5, 1],
    [L - 0.5, D - 0.5, 1],
    [vs > 0 ? L - 0.5 : 0.5, 0.9, 0]
  ];
  for (const [x, z, sv] of veze) {
    const hv = H + 2.7,
      n = 12;
    for (let k = 0; k < n; k++) {
      const a = -(k / n) * TAU,
        e = -((k + 1) / n) * TAU,
        T = (q: number, y: number, Q: number): V3 => [x + Math.cos(q) * Q, y, z + Math.sin(q) * Q],
        rady = 9;
      if (Math.sin((a + e) / 2) < -0.7 && Math.cos((a + e) / 2) * vs < 0) continue;
      for (let i = 0; i < rady; i++) {
        const y0 = (hv * i) / rady,
          y1 = (hv * (i + 1)) / rady,
          Q = (y: number) => R * lp(1.16, 1, Math.min(1, y / 2.4));
        q4(g, T(a, y0, Q(y0)), T(e, y0, Q(y0)), T(e, y1, Q(y1)), T(a, y1, Q(y1)), od(dk(c, lp(0.72, 1.02, Math.min(1, y0 / 2.4))), 0.09));
      }
      // rozšířený ochoz se stínem
      const Z = R * 1.28;
      q4(g, T(a, hv, R), T(e, hv, R), T(e, hv + 0.45, Z), T(a, hv + 0.45, Z), dk(li, 0.6));
      q4(g, T(a, hv + 0.45, Z), T(e, hv + 0.45, Z), T(e, hv + 1.1, Z), T(a, hv + 1.1, Z), li);
      // okenní pás hlídky
      q4(
        g,
        T(a, hv + 1.1, R),
        T(e, hv + 1.1, R),
        T(e, hv + 2.2, R),
        T(a, hv + 2.2, R),
        on ? '#7a5426' : '#22303a',
        undefined,
        undefined,
        undefined,
        on ? 0.95 : -0.9
      );
      q4(g, T(a, hv + 1.1, Z), T(e, hv + 1.1, Z), T(e, hv + 1.1, R * 0.9), T(a, hv + 1.1, R * 0.9), dk(li, 1.05));
      trub([T(a, hv + 1.05, R * 1.02), T(a, hv + 2.25, R * 1.02)], 0.07, S.tm, 3);
    }
    for (const yy of [H * 0.35, H * 0.7])
      if (sv)
        na(x, yy, z, () => {
          g.push().ry(vs * PI * 0.25);
          kb(-0.16, 0, 0.16, 1, R - 0.05, R + 0.05, li, { b: true });
          pl(-0.08, 0.1, 0.08, 0.9, R + 0.06, '#15130f');
          g.pop();
        });
    if (S.id === 'asie' || S.id === 'kazach') kopule(x, z, hv + 2.25, R * 1.25, 1.7, S.kop, S.kop2, { n: 14, rad: 5, q: 1.3 });
    else stan(x, z, hv + 2.25, R * 1.42, S.id === 'pobalti' || S.id === 'vsibir' ? 3.6 : 2.5, 12, { ...S.kr, plachta: undefined, m: 0.9 }, PI / 12);
    spice(x, hv + 2.2 + (S.id === 'pobalti' || S.id === 'vsibir' ? 3.5 : S.id === 'asie' || S.id === 'kazach' ? 1.8 : 2.4), z, 0.7, S.kov, 'koule');
    if (sv) svetlomet(x + vs * 0.4, hv + 1.1, z + R * 1.1, on);
  }
};
/** Dvouplošník bez podvozku: starý letoun na podstavci. */
function dvouplosnik(x: number, y: number, z: number, k: number, c: Cl, c2: Cl) {
  g.push()
    .t(x, y, z)
    .ry(vs * 0.5)
    .rx(-0.12)
    .s(k, k, k);
  // trup míří dopředu
  g.push()
    .t(0, 0.9, 0)
    .rx(PI / 2);
  g.lathe(
    [
      [0.1, -3.2],
      [0.32, -2],
      [0.5, -0.2],
      [0.55, 0.9],
      [0.46, 1.35],
      [0.2, 1.5],
      [0, 1.52]
    ],
    hx(c),
    { seg: 9, e: -0.2 }
  );
  g.pop();
  for (const [yy, w] of [
    [0.62, 2.9],
    [1.95, 3.5]
  ]) {
    kr(-w, yy, w, yy + 0.09, -0.25, 0.75, c, dk(c, 1.12));
    for (const s of [-1, 1]) kr(s * (w - 0.5) - 0.35, yy + 0.091, s * (w - 0.5) + 0.35, yy + 0.1, -0.25, 0.75, c2, c2);
  }
  for (const s of [-1, 1])
    for (const zz of [-0.12, 0.62])
      trub(
        [
          [s * 2.1, 0.7, zz],
          [s * 2.3, 1.98, zz]
        ],
        0.035,
        '#4a4640',
        3
      );
  for (const s of [-1, 1])
    trub(
      [
        [s * 0.35, 1.3, 0.3],
        [s * 0.6, 1.98, 0.3]
      ],
      0.035,
      '#4a4640',
      3
    );
  kr(-1.1, 1.05, 1.1, 1.11, -3.1, -2.6, c, dk(c, 1.12));
  kr(-0.035, 1, 0.035, 1.95, -3.15, -2.55, c2);
  kruh(0, 0.9, 0.95, 1.6, '#6d6a62', 12);
  for (const a of [0.6, 0.6 + PI]) cara(0, 0.9, Math.cos(a) * 1.05, 0.9 + Math.sin(a) * 1.05, 0.16, 1.62, '#3a2f24');
  pl(-0.3, 1.32, 0.3, 1.55, 0.72, '#33505e', 1, 1, 0, -0.9);
  g.pop();
  trub(
    [
      [x, y - 1.4 * k, z],
      [x, y + 0.6 * k, z]
    ],
    0.14,
    '#6d6a62',
    5
  );
}
/** Větrný rukáv na stožáru. */
function rukav(x: number, y: number, z: number, h: number, c: Cl) {
  trub(
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.06,
    '#c9ccc6',
    4
  );
  const n = 5;
  for (let i = 0; i < n; i++) {
    const R = (t: number) => lp(0.34, 0.14, t),
      P = (t: number): V3 => [x + t * 2.1 * (vs > 0 ? 1 : 0.9), y + h - 0.1 - t * t * 0.7, z + t * 0.6];
    const [a, e] = [P(i / n), P((i + 1) / n)];
    for (let k = 0; k < 6; k++) {
      const q = (k / 6) * TAU,
        w = ((k + 1) / 6) * TAU,
        U = (p: V3, an: number, t: number): V3 => [p[0], p[1] + Math.sin(an) * R(t), p[2] + Math.cos(an) * R(t)];
      q4(g, U(a, q, i / n), U(e, q, (i + 1) / n), U(e, w, (i + 1) / n), U(a, w, i / n), i % 2 ? '#dcd6c8' : c);
      q4(g, U(a, w, i / n), U(e, w, (i + 1) / n), U(e, q, (i + 1) / n), U(a, q, i / n), dk(i % 2 ? '#dcd6c8' : c, 0.5));
    }
  }
}
KDO.hangar = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    R0 = runs(patro(b, 0, 0), 'F'),
    qh = R0.find(q => cx > q.a && cx < q.b)!,
    qa = R0.find(q => q !== qh)!,
    L = b.L,
    D = b.D,
    w = qh.b - qh.a,
    xm = (qh.a + qh.b) / 2,
    hp = 2.6,
    vz = 5.4,
    mat = halaMat(S),
    HA = 3.5,
    typ = S.p % 3,
    cp: Cl = S.id === 'asie' || S.id === 'kazach' ? '#a8a494' : mx(S.kr.c, '#8f9692', 0.45),
    sach: [Cl, Cl] =
      S.id === 'dalny' || S.id === 'zsibir'
        ? ['#d4d8d4', '#2f6f9c']
        : S.id === 'sever' || S.id === 'jakut'
          ? ['#d8b03a', '#2a2826']
          : ['#d4cfc0', '#b8382a'],
    der = b.ruin > 0.4 ? b.ruin * 0.6 : 0,
    // oblouk: úhel 0 = pravá pata, PI = levá
    O = (a: number, k = 1): V2 => [xm + Math.cos(a) * (w / 2) * k, hp + Math.sin(a) * vz * k],
    n = 14;
  d.doors.push({ sec: 0, u: cx });
  const gw = 6.3,
    gh = 4.6,
    // skleněné pásy nad vraty: tudy hangár v noci svítí
    skla: Otvor[] = [];
  for (let i = 0; i < 6; i++) {
    const a = xm - gw + (i * gw) / 3 + 0.22,
      e = xm - gw + ((i + 1) * gw) / 3 - 0.22;
    skla.push([a, 3.25, e, 4.15]);
  }
  na(0, 0, D, () => {
    // čelo pod obloukem po svislých pruzích, otvor vrat zůstává volný
    const m = 28;
    for (let i = 0; i < m; i++) {
      const x0 = lp(qh.a, qh.b, i / m),
        x1 = lp(qh.a, qh.b, (i + 1) / m),
        Y = (x: number) => hp + vz * Math.sqrt(Math.max(0, 1 - ((x - xm) / (w / 2)) ** 2)),
        dno = Math.abs((x0 + x1) / 2 - xm) < gw ? gh : 0,
        cc = od(i % 2 ? S.c : dk(S.c, 0.92), 0.05);
      q4(g, [x0, dno, 0], [x1, dno, 0], [x1, Y(x1), 0], [x0, Y(x0), 0], dk(cc, 0.86), undefined, cc);
    }
    pl(xm - gw, 0, xm + gw, gh, -0.4, '#14120f');
    // vějíř skel nad vraty
    for (let i = 0; i < 6; i++) {
      const a = xm - 3.9 + i * 1.3,
        y1 = hp + vz * Math.sqrt(1 - ((a + (i < 3 ? 0.1 : 1.2) - xm) / (w / 2)) ** 2) - 0.75;
      const st = stavOkna(b.ruin),
        ot: Otvor = [a + 0.1, gh + 0.55, a + 1.2, Math.min(y1, 7)];
      tovOkno(...ot, st, S, 0.02);
    }
    kb(xm - gw - 0.4, gh, xm + gw + 0.4, gh + 0.36, 0, 0.5, S.tm, { s: true });
    // šest křídel vrat, prostřední pár má vrátka
    skla.forEach((o, i) => {
      const a = xm - gw + (i * gw) / 3 + 0.03,
        e = xm - gw + ((i + 1) * gw) / 3 - 0.03,
        z = i % 2 ? 0.1 : 0.2,
        vr = cx - 1.05 < e && cx + 1.05 > a,
        cc = i % 2 ? S.oz : dk(S.oz, 0.88),
        st = stavOkna(b.ruin),
        ot: Otvor[] = [o];
      if (vr) ot.push([Math.max(a, cx - 1.05), 0, Math.min(e, cx + 1.05), 2.3]);
      na(0, 0, z, () => {
        const k = 6;
        for (let j = 0; j < k; j++)
          kusy(lp(a, e, j / k) + 0.01, lp(a, e, (j + 1) / k) - 0.01, 0.05, gh, ot, (x0, x1, ya, yb) =>
            pl(x0, ya, x1, yb, 0, od(j % 2 ? cc : dk(cc, 0.93), 0.05), lp(0.72, 1, ya / gh), lp(0.72, 1.03, yb / gh), 0.04, -0.08)
          );
        for (const y of [0.16, 2.55, 3.12, gh - 0.14])
          for (const [x0, x1] of vr && y < 2.3
            ? ([
                [a, Math.max(a, cx - 1.05)],
                [Math.min(e, cx + 1.05), e]
              ] as V2[])
            : ([[a, e]] as V2[]))
            if (x1 - x0 > 0.1) pl(x0, y - 0.07, x1, y + 0.07, 0.03, S.tm);
        sviti(d, 0, 0, qh, ...o, z, false, st);
        tovOkno(...o, st, S);
      });
      if (vs > 0 ? i % 2 === 0 : i % 2 === 0) bok(vs > 0 ? e : a, 0, gh, 0, z, dk(cc, 0.7));
    });
    na(0, 0, 0.2, () => dvere(cx, '#3f4a4c', 'sklo'));
    lampa(cx, 2.42, 0.26, '#ffd090', 1);
    // číslo hangáru ve štítu
    const cis = String(1 + (S.p % 9));
    kruh(xm, gh + 1.62, 0.95, 0.06, S.li, 16);
    pismo(cis, xm, gh + 1.02, 0.08, 1.2, S.tm, { t: 1.3 });
    // šachovnicový lem oblouku
    const kk = 22;
    for (let i = 0; i < kk; i++)
      for (const j of [0, 1]) {
        const a = (i / kk) * PI,
          e = ((i + 1) / kk) * PI,
          k0 = j ? 0.985 : 0.915,
          k1 = j ? 1.055 : 0.985,
          [p, q, s, t] = [O(a, k0), O(a, k1), O(e, k1), O(e, k0)];
        q4(g, [p[0], p[1], 0.36], [q[0], q[1], 0.36], [s[0], s[1], 0.36], [t[0], t[1], 0.36], sach[(i + j) % 2]);
      }
    if (zima) {
      ledy(xm - gw, xm + gw, gh, 0.5, 1.5);
      previs(xm - gw - 0.4, xm + gw + 0.4, gh + 0.36, 0.48, 0.14);
    }
  });
  // valená střecha: žebra napříč, vpředu výstražný pruh, za ním číslo
  const m = 9,
    f0 = r.f(0, 40);
  for (let j = 0; j < m; j++) {
    const z0 = lp(D + 0.36, -0.1, j / m),
      z1 = lp(D + 0.36, -0.1, (j + 1) / m);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI,
        e = ((i + 1) / n) * PI,
        [p, q] = [O(a, 1.055), O(e, 1.055)],
        lem = j === 0,
        cc = lem ? sach[i % 2] : od(mx(j % 2 ? cp : dk(cp, 0.9), '#7a4226', r.ch(0.16) ? 0.4 : 0.03), 0.05);
      if (der && !lem && nz2(j * 0.7 + f0, i * 0.8 + f0) > 1.02 - der * 0.6) {
        const [p2, q2] = [O(a, 1), O(e, 1)];
        q4(g, [p2[0], p2[1], z0], [p2[0], p2[1], z1], [q2[0], q2[1], z1], [q2[0], q2[1], z0], '#0d0b0a');
        trub(
          [
            [p2[0], p2[1], (z0 + z1) / 2],
            [q2[0], q2[1], (z0 + z1) / 2]
          ],
          0.07,
          '#4a4038',
          3
        );
        continue;
      }
      q4(g, [p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], dk(cc, 0.95), undefined, cc, undefined, -0.14);
      if (j) {
        const [p2, q2] = [O(a, 1.075), O(e, 1.075)];
        q4(g, [p2[0], p2[1], z0 + 0.07], [p2[0], p2[1], z0 - 0.07], [q2[0], q2[1], z0 - 0.07], [q2[0], q2[1], z0 + 0.07], dk(cp, 0.62));
      }
    }
  }
  // boky pod obloukem
  for (const s of [-1, 1]) {
    const x = s > 0 ? qh.b : qh.a;
    if (s === vs && Math.abs(x - (vs > 0 ? L : 0)) < 0.1) {
      naStit(x, 0, D, () => {
        zdivo(mat, 0, D, 0, hp + 0.1, [], S.c2, S.m);
        kb(0, 0, D, 0.5, 0, 0.09, S.sokl, { k: 0.75, s: false });
        krat(0, D, 2.8, (x, i, q) => {
          kb(x - q / 2 - 0.16, 0, x - q / 2 + 0.16, hp, 0, 0.24, S.li, { v: true });
          pl(x - 0.7, 1.15, x + 0.7, 2.1, 0.02, r.ch(b.ruin * 0.5) ? '#0b0d0f' : '#2a3a44', 0.7, 1.5, 0.1, -0.8);
          for (const t of [-0.35, 0, 0.35]) pl(x + t - 0.03, 1.15, x + t + 0.03, 2.1, 0.03, S.ram);
        });
        kb(0, hp - 0.16, D, hp + 0.12, 0, 0.42, S.tm, { s: true });
        if (zima) (previs(0, D, hp + 0.14, 0.4, 0.18), ledy(0, D, hp - 0.14, 0.42, 1.6));
      });
    } else if (s === vs) {
      // za přístavkem kouká kus oblouku nad jeho střechu
      naStit(x, 0, D, () => pl(0, HA, D, hp + 0.12, 0, S.c2));
    } else
      q4(
        g,
        ...((s > 0
          ? [
              [x, 0, D],
              [x, 0, 0],
              [x, hp, 0],
              [x, hp, D]
            ]
          : [
              [x, 0, 0],
              [x, 0, D],
              [x, hp, D],
              [x, hp, 0]
            ]) as [V3, V3, V3, V3]),
        dk(S.c2, 0.75)
      );
  }
  // zadní čelo: shora z něj bývá jen stín, z očí se dá obejít
  for (let i = 0; i < 28; i++) {
    const x0 = lp(qh.a, qh.b, i / 28),
      x1 = lp(qh.a, qh.b, (i + 1) / 28),
      Y = (x: number) => hp + vz * 1.05 * Math.sqrt(Math.max(0, 1 - ((x - xm) / (w / 2)) ** 2)),
      cc = dk(S.c, i % 2 ? 0.74 : 0.68);
    q4(g, [x1, 0, 0], [x0, 0, 0], [x0, Y(x0), 0], [x1, Y(x1), 0], dk(cc, 0.86), undefined, cc);
  }
  for (const y of [0.5, hp + 0.1])
    q4(g, [qh.b - 0.9, y - 0.1, -0.04], [qh.a + 0.9, y - 0.1, -0.04], [qh.a + 0.9, y + 0.1, -0.04], [qh.b - 0.9, y + 0.1, -0.04], dk(S.tm, 0.8));
  for (let i = -2; i <= 2; i++)
    q4(
      g,
      [xm + i * 2 + 0.75, 3.2, -0.05],
      [xm + i * 2 - 0.75, 3.2, -0.05],
      [xm + i * 2 - 0.75, 4.3, -0.05],
      [xm + i * 2 + 0.75, 4.3, -0.05],
      '#1c262c'
    );
  for (const k of [0.3, 0.65]) {
    const y = hp + vz * 1.05;
    g.at(xm, y - 0.1, D * k, g => {
      g.cyl(0.42, 0.5, 0.5, hx('#7d7f7a'), { seg: 8 });
      g.at(0, 0.5, 0, g =>
        g.lathe(
          [
            [0.7, 0],
            [0.66, 0.16],
            [0, 0.42]
          ],
          hx('#8f928c'),
          { seg: 9, e: -0.2 }
        )
      );
    });
  }
  // ——— přístavek s řídicí věží ———
  const [a0, a1] = [qa.a, qa.b],
    am = (a0 + a1) / 2;
  na(0, 0, D, () => {
    const ot: Otvor[] = [];
    krat(a0 + 0.3, a1 - 0.3, 2.6, (x, i, q) => ot.push([x - 0.8, 0.95, x + 0.8, 2.35]));
    zdivo(mat, a0, a1, 0, HA, ot, S.c, S.m);
    for (const o of ot) {
      const st = stavOkna(b.ruin);
      sviti(d, 0, 0, qa, ...o, 0, false, st);
      okno(...o, st, S.ram, TAB[S.tab], { par: S.par, zed: S.c, strop: HA });
      S.samb(...o);
    }
    kb(a0, 0, a1, 0.4, 0, 0.09, S.sokl, { k: 0.75, s: false });
    S.pas(a0, a1, HA - 0.62, 0.5);
  });
  if (Math.abs((vs > 0 ? a1 : a0) - (vs > 0 ? L : 0)) < 0.1)
    naStit(vs > 0 ? L : 0, 0, D, () => {
      zdivo(mat, 0, D, 0, HA, [], S.c, S.m);
      kb(0, 0, D, 0.4, 0, 0.09, S.sokl, { k: 0.75, s: false });
      obraz(S, 'raketa', D * 0.5, 0.55, 3.2, 2.7, b.ruin, { px: 0.17 });
      S.pas(0.1, D - 0.1, HA - 0.62, 0.5);
    });
  q4(g, [a1, 0, 0], [a0, 0, 0], [a0, HA, 0], [a1, HA, 0], dk(S.c, 0.7));
  plocha(a0, a1, 0, D, HA, { ...S.plo, h: 0.55, kon: [a0 < 1, a1 > L - 1] });
  // věž: osmiúhelník, prosklený vršek
  const xt = am,
    zt = D - 3.4,
    ht = 3.3,
    on = b.ruin < 0.6;
  vezS(
    { ...S, mat },
    xt,
    zt,
    HA,
    HA + ht,
    1.75,
    0,
    (ww, hh, st) => {
      if (!st) pismo(String(10 + (S.p % 80)), ww / 2, 1.05, 0.05, 1.2, S.oz, { hl: 0.03 });
    },
    { c: S.c2, lem: false }
  );
  const yt = HA + ht;
  g.at(xt, yt, zt, g => {
    g.lathe(
      [
        [1.8, 0],
        [2.6, 0.35],
        [2.6, 0.55],
        [1.9, 0.56]
      ],
      hx(S.li),
      { seg: 8 }
    );
    g.at(0, 0.55, 0, g => g.cyl(2.45, 2.05, 1.55, hx(on ? '#7a5628' : '#26363e'), { seg: 8, open: true, e: on ? 1 : -0.9, ao: 0 }));
    g.at(0, 2.1, 0, g =>
      g.lathe(
        [
          [2.75, 0],
          [2.75, 0.24],
          [0.6, 0.6],
          [0, 0.62]
        ],
        hx(S.kr.c),
        { seg: 8, e: -0.1 }
      )
    );
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    trub(
      [
        [xt + Math.cos(a) * 2.07, yt + 0.55, zt + Math.sin(a) * 2.07],
        [xt + Math.cos(a) * 2.47, yt + 2.12, zt + Math.sin(a) * 2.47]
      ],
      0.07,
      S.li,
      3
    );
  }
  velkyTalir(xt - 0.5, yt + 2.65, zt, 0.95, '#b0b2a8');
  cervene(xt + 1, yt + 2.5, zt + 0.4, 2.1);
  rukav(xm, hp + vz * 1.04, 2, 2.9, '#d85a2c');
  if (typ === 0) dvouplosnik(am, HA + 1.9, 3.4, 0.62, mx(S.oz2, '#8d9190', 0.3), S.oz);
  pytlovka(a0 + 0.4, a1 - 0.4, D + 1.3, 2);
};

// ═════════════ šachta a elektrárna ═════════════
/** Loukoťové kolo natočené ke kameře. */
function kolo(x: number, y: number, z: number, R: number, c: Cl, c2: Cl) {
  g.push()
    .t(x, y, z)
    .ry(vs * PI * 0.25);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      e = ((i + 1) / n) * TAU,
      U = (q: number, k: number, zz: number): V3 => [Math.cos(q) * R * k, Math.sin(q) * R * k, zz];
    q4(g, U(a, 0.86, 0.14), U(a, 1, 0.14), U(e, 1, 0.14), U(e, 0.86, 0.14), i % 2 ? c : dk(c, 0.86));
    q4(g, U(a, 1, 0.14), U(a, 1, -0.14), U(e, 1, -0.14), U(e, 1, 0.14), dk(c, 0.7));
    q4(g, U(e, 0.86, 0.14), U(e, 0.86, -0.14), U(a, 0.86, -0.14), U(a, 0.86, 0.14), dk(c, 0.5));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.2;
    cara(Math.cos(a) * R * 0.16, Math.sin(a) * R * 0.16, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88, 0.1, 0.08, c2);
  }
  kruh(0, 0, R * 0.2, 0.18, c2, 10);
  g.pop();
}
/** Důlní vozík s uhlím na kousku kolejí. */
function vozik(x: number, z: number, c: Cl, nalozeny = true) {
  for (const s of [-0.34, 0.34]) kr(x - 1.7, 0.02, x + 1.7, 0.1, z + s - 0.04, z + s + 0.04, '#5a4a40');
  for (let i = -3; i <= 3; i++) kr(x + i * 0.5 - 0.09, 0, x + i * 0.5 + 0.09, 0.04, z - 0.55, z + 0.55, '#3f3022');
  const P = (u: number, y: number, w: number): V3 => [x + u, y, z + w];
  const [a, e, h, l] = [0.6, 0.85, 0.95, 0.3];
  q4(g, P(-a, l, 0.36), P(a, l, 0.36), P(e, h, 0.52), P(-e, h, 0.52), c);
  vs > 0
    ? q4(g, P(a, l, 0.36), P(a, l, -0.36), P(e, h, -0.52), P(e, h, 0.52), dk(c, 0.75))
    : q4(g, P(-a, l, -0.36), P(-a, l, 0.36), P(-e, h, 0.52), P(-e, h, -0.52), dk(c, 0.75));
  q4(g, P(-e, h - 0.03, 0.52), P(e, h - 0.03, 0.52), P(e, h - 0.03, -0.52), P(-e, h - 0.03, -0.52), '#191715');
  for (const s of [-0.42, 0.42]) prsten(x + s, 0.2, 0.05, 0.18, z + 0.42, '#2a2624', 9);
  if (nalozeny)
    for (let i = 0; i < 7; i++)
      g.at(x + r.f(-0.6, 0.6), h + r.f(-0.02, 0.14), z + r.f(-0.3, 0.3), g => g.sph(r.f(0.16, 0.26), hx(dk('#25252a', r.f(0.8, 1.5))), { seg: 5 }));
}
/** Šikmý krytý pás s okénky na nohách. */
function pas3(a: V3, e: V3, w: number, h: number, c: Cl, li: Cl, sv: boolean, zem0: number) {
  const n = Math.max(2, Math.round(Math.hypot(e[0] - a[0], e[1] - a[1]) / 1.4)),
    P = (t: number, dy: number, dz: number): V3 => [lp(a[0], e[0], t), lp(a[1], e[1], t) + dy, lp(a[2], e[2], t) + dz],
    s = e[0] > a[0];
  for (let i = 0; i < n; i++) {
    const [t0, t1] = s ? [i / n, (i + 1) / n] : [(i + 1) / n, i / n],
      cc = i % 2 ? c : dk(c, 0.9);
    q4(g, P(t0, 0, w), P(t1, 0, w), P(t1, h, w), P(t0, h, w), dk(cc, 0.86), undefined, cc);
    q4(g, P(t0, h, w + 0.12), P(t1, h, w + 0.12), P(t1, h + 0.34, 0), P(t0, h + 0.34, 0), li);
    q4(g, P(t1, h, -w - 0.12), P(t0, h, -w - 0.12), P(t0, h + 0.34, 0), P(t1, h + 0.34, 0), dk(li, 0.8));
    q4(g, P(t0, 0, -w), P(t1, 0, -w), P(t1, 0, w), P(t0, 0, w), '#1d1b18');
    const m = lp(t0, t1, 0.25),
      k = lp(t0, t1, 0.75);
    q4(
      g,
      P(m, h * 0.36, w + 0.02),
      P(k, h * 0.36, w + 0.02),
      P(k, h * 0.72, w + 0.02),
      P(m, h * 0.72, w + 0.02),
      sv ? '#6a4a22' : '#22303a',
      undefined,
      undefined,
      undefined,
      sv ? 0.85 : -0.8
    );
  }
  for (const t of [0.3, 0.72])
    for (const q of [-1, 1]) {
      const p = P(t, 0, q * w * 0.9);
      trub([[p[0], zem0, p[2] + q * 0.3], p], 0.08, '#4a4038', 4);
    }
}
KDO.dul = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    mat = halaMat(S),
    H = 3.5,
    on = b.ruin < 0.6,
    xs = (x: number) => (vs > 0 ? x : b.L - x),
    { L, D } = blok(d, S, {
      H,
      mat,
      okraj: 1.7,
      kde: (q, f, w) => ({ t: 'tov', n: Math.max(1, Math.round(w / 2.6)), y0: 0.7, y1: 2.7 }),
      patro: () => {
        for (const x of [0.2, 3.9, b.L - 3.9, b.L - 0.2]) if (Math.abs(x - cx) > 1.8) kb(x - 0.2, 0, x + 0.2, H, 0, 0.2, S.li, { v: true });
      },
      vchod: cx => {
        dvere(cx, S.tm, 'prkna', { c2: '#b98a2c' });
        for (const s of [-1, 1]) kb(cx + s * 1.28 - 0.2, 0, cx + s * 1.28 + 0.2, 2.62, 0, 0.3, S.li);
        kb(cx - 1.75, 2.62, cx + 1.75, 2.86, 0, 1, S.tm, { s: true });
        for (let i = 0; i < 8; i++) pl(cx - 1.75 + i * 0.4375, 2.65, cx - 1.75 + i * 0.4375 + 0.22, 2.83, 1.012, '#d0a038');
        lampa(cx, 2.4, 0.24, '#ffb45a', 1);
      },
      okS: [],
      stit: (W, H2) => {
        S.pas(0, W, H2 - 0.6, 0.48);
        // ústí větracího kanálu s vrtulí
        const x = W * 0.36,
          y = 1.62,
          R = 1.12;
        kb(x - 1.45, 0.2, x + 1.45, 2.95, 0, 0.5, '#8d8b82', { b: true });
        kruh(x, y, R, 0.51, '#121110', 16);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + 0.3;
          q4(
            g,
            [x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, 0.53],
            [x + Math.cos(a - 0.28) * R * 0.95, y + Math.sin(a - 0.28) * R * 0.95, 0.53],
            [x + Math.cos(a + 0.28) * R * 0.95, y + Math.sin(a + 0.28) * R * 0.95, 0.6],
            [x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, 0.6],
            '#7d8280',
            undefined,
            undefined,
            undefined,
            -0.3
          );
        }
        prsten(x, y, R, R + 0.18, 0.56, S.oz2, 16);
        kruh(x, y, 0.24, 0.62, '#3a3a38', 9);
        for (const q of [0.35, 0.7]) prsten(x, y, R * q - 0.02, R * q + 0.02, 0.64, '#3a3a38', 14);
        obraz(S, 'lampa', W * 0.8, 0.45, 2.1, 2.3, b.ruin, { px: 0.15 });
      }
    });
  na(0, 0, D, () => S.pas(0, L, H - 0.6, 0.48));
  plocha(0, L, 0, D, H, { ...S.plo, h: 0.5, tvar: S.plo.tvar === 'cimburi' ? 'cimburi' : 'rovna' });
  // vysoká část nad jámou
  const xa = Math.min(xs(0.4), xs(6.4)),
    xb = Math.max(xs(0.4), xs(6.4)),
    za = 0.4,
    zb = D - 1.5,
    HV = 11.2;
  hmota(
    S,
    xa,
    xb,
    za,
    zb,
    H,
    HV,
    S.c2,
    (w, h, st) => {
      const n = 2;
      for (let i = 0; i < n; i++) {
        const x0 = (w * (i + 0.16)) / n,
          x1 = (w * (i + 0.84)) / n;
        kb(x0 - 0.14, 0.9, x1 + 0.14, 1.02, 0, 0.14, S.li);
        for (const [y0, y1] of [
          [1.1, 3.5],
          [3.8, 5.7]
        ] as const) {
          pl(x0, y0, x1, y1, 0.02, on ? '#6e4a22' : '#22303a', 0.7, 1.2, 0.08, on ? 0.75 : -0.9);
          const k = 4;
          for (let q = 0; q <= k; q++) pl(lp(x0, x1, q / k) - 0.03, y0, lp(x0, x1, q / k) + 0.03, y1, 0.035, S.ram);
          for (let y = y0; y <= y1 + 0.01; y += (y1 - y0) / 4) pl(x0, y - 0.03, x1, y + 0.03, 0.04, S.ram);
        }
        for (const s of [x0 - 0.2, x1 + 0.2]) kb(s - 0.12, 0, s + 0.12, h - 1.1, 0, 0.18, S.li, { v: true });
      }
      S.pas(0.1, w - 0.1, h - 1.05, 0.72);
    },
    { mat }
  );
  let yt = HV;
  if (S.nad === 'plocha') plocha(xa, xb, za, zb, HV, { ...S.plo, h: 0.6 });
  else {
    const q = krov(S, xa, xb, za, zb, HV, { nad: 'valba', h: S.id === 'vsibir' || S.id === 'pobalti' ? 3.6 : 2.6, pr: 0.45 });
    yt = HV + q.h - 0.3;
  }
  // lanové kolo na kozách nad střechou
  const xm = (xa + xb) / 2,
    zm = (za + zb) / 2,
    yk = yt + 2.2;
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const o = s * 0.42;
      trub(
        [
          [xm + o + q * 1.05 * 0.7, yt - 0.2, zm - vs * q * 1.05 * 0.7 + o * vs * 0.2],
          [xm + o * 0.6, yk, zm + o * 0.6 * vs]
        ],
        0.09,
        S.tm,
        4
      );
    }
  kolo(xm, yk, zm, 1.75, S.id === 'ural' ? '#9a4a2a' : S.oz2, S.li);
  cervene(xm + vs * 0.2, yk + 1.6, zm, 1);
  // zásobník na nohách a šikmý pás k němu
  const xz = xs(L - 2.3),
    zz = D * 0.42,
    yz = H + 1.7;
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      trub(
        [
          [xz + s * 1.15, H, zz + q * 1.15],
          [xz + s * 1.05, yz + 0.5, zz + q * 1.05]
        ],
        0.1,
        S.tm,
        4
      );
  g.push()
    .t(xz, yz - 0.7, zz)
    .ry(PI / 4);
  g.lathe(
    [
      [0.35, 0],
      [1.95, 1.5],
      [1.95, 3.1],
      [2.1, 3.12],
      [2.1, 3.3],
      [0, 3.32]
    ],
    hx(mx(S.oz, '#7d7a72', 0.35)),
    { seg: 4, e: -0.12 }
  );
  g.pop();
  na(xz, yz + 0.95, zz + 1.39, () => S.pas(-1.3, 1.3, 0.3, 0.7));
  na(xz + vs * 1.39, yz + 0.95, zz, () => g.push().ry((vs * PI) / 2) && (S.pas(-1.3, 1.3, 0.3, 0.7), g.pop()));
  pas3([vs > 0 ? xb - 0.1 : xa + 0.1, HV - 2.9, zz], [xz - vs * 0.3, yz + 2.35, zz], 0.62, 1.15, S.c, S.kr.c, on, H);
  // nápis na okraji nízké střechy
  const nap = b.name ?? 'ШАХТА';
  stresniNapis(nap, xs(L - 3.8), H + 0.45, D - 0.12, 1.45, '#ffb04a', { e: 1, mrtve: 0.18, chybi: b.ruin * 0.1, noha: 0.35 });
  // komín úpravny, větrák, potrubí
  kominV(S, xs(8.4), 1.3, H, 7.4, 0.42, { ocel: true, kour: on ? 0.8 : 0 });
  na(0, 0, D, () => {
    kupa(xs(L - 1.5), 0.95, 1.3, 1.15, '#25252a', 5);
    vozik(xs(2.5), 1.15, S.id === 'ural' ? '#8a4a2c' : S.oz2);
  });
};
/** Porcelánový izolátor: hromádka talířků. */
function izolator(x: number, y: number, z: number, h: number, c: Cl = '#7a4a34') {
  const n = 4;
  g.at(x, y, z, g =>
    g.lathe(
      [
        [0.06, 0],
        ...Array.from({ length: n }, (_, i): V2[] => [
          [0.17, (h * (i + 0.3)) / n],
          [0.07, (h * (i + 0.75)) / n]
        ]).flat(),
        [0, h]
      ],
      hx(c),
      { seg: 6, e: -0.4 }
    )
  );
}
/** Transformátor s chladicími žebry a průchodkami. */
function trafo(S: Sloh, x: number, z: number, on: boolean) {
  const c = mx(S.oz2, '#7d827e', 0.55);
  kr(x - 1.1, 0, x + 1.1, 0.2, z - 0.7, z + 0.7, '#8a877c');
  kr(x - 0.85, 0.2, x + 0.85, 1.75, z - 0.45, z + 0.45, c, dk(c, 1.12));
  for (let i = 0; i < 7; i++) kr(x - 0.78 + i * 0.24, 0.35, x - 0.7 + i * 0.24, 1.55, z + 0.45, z + 0.72, dk(c, 0.85));
  for (const s of [-0.55, 0, 0.55]) izolator(x + s, 1.75, z, 0.75);
  g.at(x - vs * 0.95, 1.5, z, g => g.cyl(0.24, 0.24, 0.7, hx(dk(c, 1.1)), { seg: 8 }));
  na(x, 0, z + 0.73, () => {
    // výstraha: žlutý trojúhelník s bleskem
    mn(
      [
        [-0.32, 0.75],
        [0.32, 0.75],
        [0, 1.32]
      ],
      0,
      '#d0a038'
    );
    mn(
      [
        [0.02, 1.16],
        [-0.1, 0.94],
        [0, 0.95],
        [-0.04, 0.8],
        [0.12, 0.99],
        [0.02, 0.98]
      ],
      0.012,
      '#1d1b18'
    );
  });
  if (on) g.at(x + 0.28, 2.62, z, g => g.sph(0.07, '#3a6a9a', { seg: 5, e: 2.2 }));
}
KDO.elektrarna = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 2.3,
    mat = halaMat(S),
    nap = b.name ?? 'ТЭЦ',
    // podle čeho se topí, to je vidět na střeše: přivaděče, reaktor, nebo komíny
    voda = nap === 'ГЭС',
    jadro = nap === 'АЭС',
    on = b.ruin < 0.6,
    pil: number[] = [],
    { L, D } = blok(d, S, {
      H,
      mat,
      okraj: 2,
      kde: (q, f, w) => ({ t: 'tov', n: Math.max(1, Math.round(w / 3.1)), w: 2.35, y0: f ? 0.05 : 0.75, y1: f ? 2.7 : 2.72 }),
      patro: (f, R) => {
        for (const q of R) {
          const n = Math.max(1, Math.round((q.b - q.a) / 3.1));
          for (let i = 0; i <= n; i++) {
            const x = lp(q.a, q.b, i / n);
            if (f || Math.abs(x - cx) > 1.9) kb(Math.max(0, x - 0.3), 0, Math.min(b.L, x + 0.3), f ? H - FH - 1.35 : FH, 0, 0.34, S.li, { v: true });
            if (f) pil.push(x);
          }
        }
      },
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        const w = 2;
        for (const s of [-1, 1])
          (kb(cx + s * w - 0.34, 0, cx + s * w + 0.34, 2.75, 0, 0.8, S.li, { b: true }), lampa(cx + s * w, 2.2, 0.82, '#ffd090', on ? 1 : 0));
        kb(cx - w - 0.55, 2.7, cx + w + 0.55, 3.15, 0, 1.15, S.li, { s: true });
        if (zima) (previs(cx - w - 0.55, cx + w + 0.55, 3.15, 1.12, 0.15), ledy(cx - w - 0.55, cx + w + 0.55, 2.7, 1.15, 1));
      },
      okS: [0.12, 0.88],
      okSv: { t: 'tov', w: 1.9, y0: 0.5, y1: 2.6 },
      stit: (W, H2) => {
        obraz(S, 'blesk', W / 2, 0.8, 6, H2 - 2.6, b.ruin, { px: 0.3 });
        S.pas(0.1, W - 0.1, H2 - 1.25, 0.6);
      }
    });
  na(0, 0, D, () => {
    kb(0, H - 1.42, L, H - 1.2, 0, 0.42, S.li, { s: true });
    S.pas(0.1, L - 0.1, H - 1.12, 0.56);
    kb(0, H - 0.3, L, H, 0, 0.34, S.li, { s: true });
  });
  plocha(0, L, 0, D, H, { ...S.plo, h: 0.6 });
  // světlíková nástavba nad turbínami
  const zm = D * 0.44,
    la = 3.2,
    le = L - 3.2,
    hl = 2.2;
  hmota(
    S,
    la,
    le,
    zm - 2.6,
    zm + 2.6,
    H,
    H + hl,
    S.c2,
    (w, h, st) => {
      for (let i = 0, n = st ? 2 : 8; i < n; i++) {
        const a = (i * w) / n + 0.2,
          e = ((i + 1) * w) / n - 0.2;
        pl(a, 0.62, e, h - 0.4, 0.02, on ? '#6e4c24' : '#22303a', 0.8, 1.2, 0.1, on ? 0.75 : -0.9);
        for (let q = 0; q <= 4; q++) pl(lp(a, e, q / 4) - 0.025, 0.62, lp(a, e, q / 4) + 0.025, h - 0.4, 0.03, S.ram);
        pl(a, 1.22, e, 1.27, 0.032, S.ram);
      }
    },
    { mat: 'hladka' }
  );
  if (S.nad === 'plocha') {
    valena(la, le, zm - 2.6, zm + 2.6, H + hl, 1.4, S.kr.c, { zebra: S.li, lem: S.li, der: S.kr.der, pr: 0.25 });
    naStit(vs > 0 ? le : la, zm - 2.6, zm + 2.6, () => oblCelo(0, 5.2, H + hl, 1.3, S.c2));
  } else krov(S, la, le, zm - 2.6, zm + 2.6, H + hl, { nad: 'sedlo', h: 1.9, pr: 0.4, znak: false });
  // veliký nápis z trubic
  const cn = voda ? '#5ad0ff' : jadro ? '#ffd257' : '#ff7a3c',
    hn = 2.5;
  stresniNapis(nap, Math.max(5, Math.min(L - 5, cx)), H + 0.55, D - 0.35, hn, cn, { e: 1.1, mrtve: 0.12, noha: 0.5 });
  const far = vs > 0 ? 1 : -1,
    X = (x: number) => (vs > 0 ? x : L - x);
  if (voda) {
    // jeřáb nad česly a tři přivaděče
    for (const k of [0.26, 0.5, 0.74]) {
      const x = L * k,
        y = H + hl + 1.2;
      trub(
        [
          [x, y + 1.7, 0.2],
          [x, y + 1.5, 1.4],
          [x, H + 1.6, zm - 2.9]
        ],
        0.62,
        mx(S.oz2, '#8d9294', 0.35),
        9
      );
      for (const t of [0.25, 0.75])
        trub(
          [
            [x, lp(y + 1.5, H + 1.6, t) - 0.03, lp(1.4, zm - 2.9, t)],
            [x, lp(y + 1.5, H + 1.6, t + 0.06) - 0.03, lp(1.4, zm - 2.9, t + 0.06)]
          ],
          0.7,
          S.tm,
          9
        );
    }
    const jx = X(5.2),
      jy = H + 6.6,
      jc: Cl = '#d0a038';
    for (const zz of [0.6, D - 1])
      for (const s of [-1, 1])
        trub(
          [
            [jx + s * 1.5, H, zz],
            [jx + s * 0.4, jy, zz]
          ],
          0.13,
          jc,
          4
        );
    for (const s of [-1, 1]) nos(g, [jx + s * 0.4, jy + 0.1, -0.4], [jx + s * 0.4, jy + 0.1, D + 0.9], 0.22, 0.42, jc);
    kr(jx - 0.75, jy + 0.3, jx + 0.75, jy + 1.35, D * 0.5, D * 0.5 + 1.7, S.oz, S.li);
    trub(
      [
        [jx, jy, D * 0.62],
        [jx, jy - 1.9, D * 0.62]
      ],
      0.04,
      '#2a2624',
      3
    );
    kr(jx - 0.22, jy - 2.4, jx + 0.22, jy - 1.9, D * 0.62 - 0.2, D * 0.62 + 0.2, '#2a2624');
    cervene(jx, jy + 1.35, D * 0.56, 1);
  } else if (jadro) {
    // betonový válec s kupolí a jeden vysoký větrací komín, ze kterého se nikdy nekouřilo
    const jx = X(4.7),
      R = 3,
      B = hx(mx(S.li, '#a9a59a', 0.55)),
      L = hx(S.li);
    g.at(jx, H, 4.4, g => {
      g.cyl(R, R, 3.6, B, { seg: 22, j: 0.05 });
      for (const y of [0.9, 2.1, 3.35]) g.at(0, y, 0, g => g.cyl(R + 0.09, R + 0.09, 0.2, L, { seg: 22 }));
      g.at(0, 3.55, 0, g =>
        g
          .push()
          .s(1, 0.42, 1)
          .sph(R - 0.12, B, { seg: 20 })
          .pop()
      );
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2;
        g.at(Math.sin(a) * (R + 0.06), 0, Math.cos(a) * (R + 0.06), g => g.box(0.26, 3.4, 0.26, L, { j: 0.05 }));
      }
    });
    kominV(S, X(10.4), 2, H, 18.5, 1.05, { kour: 0 });
    teplovod(
      [
        [jx + far * R, H + 1.6, 3.4],
        [X(8.6), H + 1.6, 3],
        [X(10.4), H + 1.6, 2.6]
      ],
      0.45,
      '#8f928e'
    );
  } else {
    // dva pruhované komíny a potrubí ke střeše
    const x1 = X(4.4),
      x2 = X(10.2);
    kominV(S, x1, 2, H, 17.5, 1.35, { kour: on ? 2.3 : 0 });
    kominV(S, x2, 2, H, 14.5, 1.15, { kour: on && S.p & 1 ? 1.8 : 0 });
    teplovod(
      [
        [x1, H + 2.4, 2.8],
        [x1 + far * 2.9, H + 2.4, 2.4],
        [x2, H + 2.4, 2.8]
      ],
      0.6,
      '#8f928e'
    );
  }
  // rozvodna na viditelném konci: portál s izolátory a dráty na stožár
  const xe = X(L - 1.6);
  prihrada(xe, 2.2, H + 0.05, 8.2, 0.95, S.tm, S.id === 'zsibir' || S.id === 'dalny' ? '#c8502c' : S.li, true, [0.5, L - 0.5]);
  for (const [yy, w] of [
    [5, 1.9],
    [6.7, 1.45]
  ]) {
    nos(g, [xe - w, H + yy, 2.2], [xe + w, H + yy, 2.2], 0.12, 0.14, S.tm);
    for (const s of [-1, 1]) {
      izolator(xe + s * w, H + yy - 0.75, 2.2, 0.7);
      // prověšené dráty dolů k průchodkám na průčelí
      const a: V3 = [xe + s * w, H + yy - 0.75, 2.2],
        e: V3 = [xe - vs * (3.4 + (s + 1) * 1.1 + (yy > 6 ? 1.1 : 0)), H + 1.25, D - 0.3];
      trub(
        [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [lp(a[0], e[0], t), lp(a[1], e[1], t) - Math.sin(t * PI) * 0.8, lp(a[2], e[2], t)]),
        0.028,
        '#17181a',
        3
      );
      izolator(e[0], H + 0.55, e[2], 0.72);
    }
  }
  // transformátory před průčelím
  na(0, 0, D, () => {
    const T = [3.1, 6.3].map(k => (Math.abs(X(L - k) - cx) > 3.4 ? X(L - k) : X(k)));
    T.forEach((x, i) => {
      trafo(S, x, 1.15, on && i === 0);
      for (const s of [-0.55, 0, 0.55])
        trub(
          [
            [x + s, 2.5, 1.15],
            [x + s * 0.8, 3.6, 0.5],
            [x + s * 0.8, 4.4, 0.36]
          ],
          0.028,
          '#17181a',
          3
        );
      kb(x - 0.7, 4.35, x + 0.7, 4.5, 0.2, 0.42, S.tm, { s: true });
    });
  });
};

// ═════════════ loď ═════════════
/** Obrys paluby: k = poměr délky 0 záď … 1 příď, vrátí polovinu šířky 0..1. Vodoryska se zužuje dřív. */
const lodSirka = (k: number, dole: number) => {
  const p0 = lp(0.72, 0.6, dole),
    zad = k < 0.1 ? lp(lp(0.74, 0.5, dole), 1, Math.sin((k / 0.1) * PI * 0.5)) : 1,
    prid = k > p0 ? 1 - ((k - p0) / (1 - p0)) ** lp(2.3, 1.75, dole) : 1;
  return zad * Math.max(0, prid);
};
KDO.lod = (d, S) => {
  const { b } = d,
    L = b.L,
    D = b.D,
    cx = vstup(b),
    on = b.ruin < 0.65,
    R0 = runs(patro(b, 0, 0), 'F'),
    R1 = runs(patro(b, 0, 1), 'F'),
    qm = R1.find(q => q.type === 'mustek') ?? R1[0],
    qr = R1.find(q => q.type === 'radio') ?? R1[1],
    // příď je tam, kde je volná paluba
    s = qm.a < 1 ? 1 : -1,
    X = (t: number) => (s > 0 ? t : L - t),
    zs = D / 2,
    pul = D / 2,
    HP = FH + 0.05,
    // trup drží barvu kraje, nástavba je světlá
    trup =
      S.id === 'vsibir'
        ? '#3f5a4a'
        : S.id === 'jakut' || S.id === 'zsibir'
          ? '#c0502c'
          : S.id === 'asie' || S.id === 'kazach'
            ? '#6d4a38'
            : S.id === 'stred' || S.id === 'ukraj'
              ? '#2f3f5c'
              : S.id === 'pobalti' || S.id === 'povolzi'
                ? '#7a2f28'
                : S.id === 'kavkaz' || S.id === 'jih'
                  ? '#2f5a6a'
                  : ['#23405c', '#8a3426', '#2c4a42'][S.p % 3],
    bila = mx(S.li, '#e8e2d2', 0.55),
    rez = 0.05 + b.ruin * 0.34 + (S.id === 'asie' || S.id === 'kazach' ? 0.25 : 0),
    zrez = (c: Cl, k = 1) => (r.ch(rez * k) ? mx(c, r.pick(['#7a4226', '#8a5230', '#5a3422']), r.f(0.35, 0.8)) : od(c, 0.05)),
    N = 30,
    // výška boku: ke přídi se zvedá
    HB = (k: number) => HP + 0.62 + (k > 0.6 ? ((k - 0.6) / 0.4) ** 1.7 * 1.75 : 0) + (k < 0.12 ? 0.18 : 0),
    Lx = (k: number, dole: number) => lp(lp(-0.35, 0.7, dole), lp(L + 2.4, L + 0.1, dole), k),
    // bod pláště: strana 1 = k divákovi, v 0 = u ledu, 1 = zábradlí
    B = (k: number, v: number, st: number): V3 => {
      const dole = 1 - Math.min(1, v * 1.02) ** 0.8;
      return [X(Lx(k, dole)), v * HB(k), zs + st * pul * lodSirka(k, dole)];
    },
    q5 = (a: V3, e: V3, c: V3, f: V3, co: Cl, em = 0) =>
      s > 0 ? q4(g, a, e, c, f, co, undefined, dk(co, 1.05), undefined, em) : q4(g, e, a, f, c, co, undefined, dk(co, 1.05), undefined, em);
  d.doors.push({ sec: 0, u: cx });
  // úsek boku, kde je stěna svislá: sem patří okna a dveře
  const kA = 0.13,
    kB = 0.57,
    xA = X(Lx(kA, 0)),
    xB = X(Lx(kB, 0)),
    fa = Math.min(xA, xB),
    fe = Math.max(xA, xB);
  const PASY: [number, number, Cl][] = [
    [0, 0.1, '#8a2f22'],
    [0.1, 0.16, bila],
    [0.16, 0.44, trup],
    [0.44, 0.7, trup],
    [0.7, 0.76, bila],
    [0.76, 1, dk(trup, 1.12)]
  ];
  // plášť na obou stranách; rovný kus průčelí se kreslí zvlášť
  for (let i = 0; i < N; i++) {
    const k0 = i / N,
      k1 = (i + 1) / N,
      rovne = k0 >= kA - 0.001 && k1 <= kB + 0.001;
    for (const st of [1, -1]) {
      for (const [v0, v1, c] of PASY) {
        if (st > 0 && rovne) continue;
        const cc = st > 0 ? zrez(c, v0 < 0.3 ? 1.5 : 1) : dk(c, 0.8);
        st > 0 ? q5(B(k0, v0, 1), B(k1, v0, 1), B(k1, v1, 1), B(k0, v1, 1), cc) : q5(B(k1, v0, -1), B(k0, v0, -1), B(k0, v1, -1), B(k1, v1, -1), cc);
      }
      // vnitřní strana zábradlí
      const y = HP / HB((k0 + k1) / 2);
      st > 0
        ? q5(B(k1, y, 1), B(k0, y, 1), B(k0, 1, 1), B(k1, 1, 1), dk(bila, 0.62))
        : q5(B(k0, y, -1), B(k1, y, -1), B(k1, 1, -1), B(k0, 1, -1), dk(bila, 0.86));
    }
    // paluba z prken
    const vy = (k: number) => HP / HB(k),
      P = (k: number, st: number): V3 => {
        const [x, , z] = B(k, vy(k), st);
        return [x, HP + 0.02, z];
      };
    q5(P(k0, 1), P(k1, 1), P(k1, -1), P(k0, -1), i % 2 ? '#7a6448' : '#6d5940');
    // madlo
    for (const st of [1, -1]) trub([B(k0, 1, st), B(k1, 1, st)], 0.07, st > 0 ? bila : dk(bila, 0.8), 4);
  }
  // rovná záď
  for (const [v0, v1, c] of PASY) {
    const a = B(0, v0, -1),
      e = B(0, v0, 1),
      f = B(0, v1, 1),
      h = B(0, v1, -1);
    s > 0 ? q4(g, a, e, f, h, zrez(c)) : q4(g, e, a, h, f, zrez(c));
  }
  // bok na zemi se stínem: led, písek, nebo v teple bahno; na suchu trup drží podpěry, ať se nesvalí
  const pis = S.id === 'asie' || S.id === 'kazach' || (S.id === 'jih' && !zima) || !zima,
    vo: Cl = S.id !== 'asie' && S.id !== 'kazach' && !zima ? '#4a4032' : pis ? '#6d5a40' : '#16242e',
    kra: Cl = pis ? '#a08a60' : '#a9bcc8';
  bezSnehu(() => {
    for (let i = 0; i < N; i++) {
      const k0 = i / N,
        k1 = (i + 1) / N;
      for (const st of [1, -1]) {
        const W = (k: number, o: number): V3 => {
            const [x, , z] = B(k, 0, st);
            return [x + s * (k - 0.5) * o * 1.2, 0.05, z + st * o * (0.8 + 0.4 * nz2(k * 13, st * 3))];
          },
          [a, e, c, f] = [W(k0, 0), W(k1, 0), W(k1, 1.15), W(k0, 1.15)];
        st > 0 === s > 0 ? q4(g, f, c, e, a, vo) : q4(g, a, e, c, f, vo);
      }
    }
  });
  if (!pis)
    for (let i = 0; i < 26; i++) {
      const k = r.f(0.02, 0.98),
        [x, , z] = B(k, 0, 1),
        o = r.f(0.35, 1.3),
        R = r.f(0.25, 0.6),
        xx = x + s * (k - 0.5) * o,
        n = 5;
      if (Math.abs(xx - cx) < 1.7) continue;
      const P = Array.from({ length: n }, (_, j): V3 => [
        xx + Math.cos((-j / n) * TAU + k * 9) * R * r.f(0.8, 1.3),
        0.12 + r.f(0, 0.16),
        z + o + Math.sin((-j / n) * TAU + k * 9) * R
      ]);
      for (let j = 1; j < n - 1; j++) t3(g, P[0], P[j], P[j + 1], dk(kra, r.f(0.85, 1.1)));
    }
  if (pis)
    for (let i = 0; i < 7; i++) {
      const k = 0.07 + i * 0.145,
        [x, y, z] = B(k, 0.42, 1),
        xx = x + s * (k - 0.5) * 0.4;
      if (Math.abs(xx - cx) < 1.9) continue;
      const zz = z + 1.15 + 0.25 * nz2(k * 9, 3);
      nos(g, [xx, 0, zz], [x, y, z + 0.02], 0.16, 0.18, dk('#6b5236', 0.85 + 0.3 * nz2(k * 17, 1)));
      nos(g, [xx - 0.31, 0.05, zz], [xx + 0.31, 0.05, zz], 0.34, 0.1, '#55432d');
    }
  // ——— rovný bok s kulatými okny a nákladovým otvorem vchodu ———
  na(0, 0, D, () => {
    const ot: Otvor[] = [[cx - 1.05, 0, cx + 1.05, 2.3]],
      kul: [number, string][] = [],
      slepa: number[] = [];
    for (const q of R0) {
      const a = Math.max(q.a, fa + 0.5),
        e = Math.min(q.b, fe - 0.5);
      if (e - a < 1.2) continue;
      const n = Math.max(1, Math.round((e - a) / 1.9));
      // místnost bez okna: poklop s uzavřeným víkem
      if (!hasWindow(q.type)) {
        for (let i = 0; i < n; i++) slepa.push(lp(a, e, (i + 0.5) / n));
        continue;
      }
      for (let i = 0; i < n; i++) {
        const x = lp(a, e, (i + 0.5) / n);
        if (Math.abs(x - cx) < 1.95) continue;
        const st = stavOkna(b.ruin * 0.7);
        ot.push([x - 0.36, 1.12, x + 0.36, 1.84]);
        sviti(d, 0, 0, q, x - 0.36, 1.12, x + 0.36, 1.84, 0, false, st);
        kul.push([x, st]);
      }
    }
    const HH = HB(0.35);
    for (const [v0, v1, c] of PASY)
      for (let i = 0, n = 9; i < n; i++) {
        const a = lp(fa, fe, i / n),
          e = lp(fa, fe, (i + 1) / n);
        kusy(a, e, v0 * HH, v1 * HH, ot, (x0, x1, ya, yb) => pl(x0, ya, x1, yb, 0, zrez(c), 1, 1, 0.03));
      }
    // svary a zatékání rzi
    for (let i = 1; i < 9; i++) pl(lp(fa, fe, i / 9) - 0.02, 0.1, lp(fa, fe, i / 9) + 0.02, HH * 0.98, 0.006, dk(trup, 0.6));
    stekance(fa + 0.5, fe - 0.5, HH * 0.7, 9, '#6b3a22', 1.5);
    for (const [x, st] of kul) {
      pl(x - 0.36, 1.12, x + 0.36, 1.84, -0.12, st === 'broken' || st === 'burnt' ? '#0a0b0c' : '#22333e', 0.7, 1.5, 0.05, -0.9);
      prsten(x, 1.48, 0.34, 0.54, 0.05, bila, 12, dk(bila, 0.8));
      for (let i = 0; i < 6; i++)
        kruh(x + Math.cos((i / 6) * TAU + 0.3) * 0.44, 1.48 + Math.sin((i / 6) * TAU + 0.3) * 0.44, 0.045, 0.06, '#5a4a3a', 4);
    }
    for (const x of slepa)
      if (Math.abs(x - cx) > 1.95)
        (prsten(x, 1.48, 0.3, 0.5, 0.05, bila, 12, dk(bila, 0.8)), kruh(x, 1.48, 0.32, 0.055, dk(trup, 0.75), 10, 0.32, dk(trup, 1.3)));
    // vchod: vykrojené dveře v boku, křídlo odklopené
    pl(cx - 1.05, 0, cx + 1.05, 2.3, -0.3, '#12100e');
    pl(cx - 1.02, 1.7, cx + 1.02, 2.2, -0.28, '#4a3418', 1, 1, 0, on ? 0.7 : 0);
    dvere(cx, '#4a5a60', 'prkna', { c2: bila });
    for (const u of [-1, 1]) kb(cx + u * 1.14 - 0.1, 0, cx + u * 1.14 + 0.1, 2.44, 0, 0.12, bila, { v: true });
    kb(cx - 1.24, 2.3, cx + 1.24, 2.48, 0, 0.5, bila, { s: true });
    lampa(cx, 2.62, 0.2, '#ffd090', on ? 1 : 0);
    // lávka se zábradlím z lan
    const zl = 1.95;
    kb(cx - 0.95, 0.05, cx + 0.95, 0.2, -0.05, zl, '#7d6446', { s: false, b: true, t: '#8d7452' });
    for (let i = 0; i < 6; i++)
      q4(
        g,
        [cx - 0.95, 0.215, 0.25 + i * 0.3],
        [cx + 0.95, 0.215, 0.25 + i * 0.3],
        [cx + 0.95, 0.215, 0.18 + i * 0.3],
        [cx - 0.95, 0.215, 0.18 + i * 0.3],
        '#5a4630'
      );
    for (const u of [-1, 1]) {
      for (const z of [0.15, zl - 0.1])
        trub(
          [
            [cx + u * 1, 0.1, z],
            [cx + u * 1, 1.05, z]
          ],
          0.045,
          '#8d8a80',
          4
        );
      trub(
        [
          [cx + u * 1, 1, 0.15],
          [cx + u * 1, 0.85, zl * 0.5],
          [cx + u * 1, 1, zl - 0.1]
        ],
        0.03,
        '#c9b98a',
        3
      );
    }
    // záchranný kruh vedle dveří, pneumatiky jako odrazníky
    prsten(cx + 1.62, 1.55, 0.16, 0.32, 0.08, '#d86a2c', 12, '#e4dfd2');
    for (const k of [0.12, 0.36, 0.86]) {
      const x = lp(fa, fe, k);
      if (Math.abs(x - cx) > 2.2)
        (prsten(x, 0.62, 0.17, 0.38, 0.16, '#1c1b1a', 11, '#282624'),
          trub(
            [
              [x, 0.95, 0.12],
              [x, HH, 0.06]
            ],
            0.025,
            '#8d7a52',
            3
          ));
    }
    if (zima) {
      ledy(fa, cx - 1.4, HH * 0.98, 0.1, 1.7);
      ledy(cx + 1.4, fe, HH * 0.98, 0.1, 1.7);
      previs(fa, fe, HH + 0.05, 0.02, 0.13);
    }
  });
  // jméno na přídi a na zádi
  const jm = ['ЧАЙКА', 'НЕРПА', 'ВЕТЕР', 'СЕВЕР', 'ЗАРЯ'][S.p % 5],
    kj = 0.745,
    [ax, , az] = B(kj - 0.06, 0.62, 1),
    [ex, , ez] = B(kj + 0.06, 0.62, 1);
  na((ax + ex) / 2, 0, (az + ez) / 2, () => pismo(jm, 0, 2.05, 0.3, 0.62, bila, { t: 1.4 }), Math.atan2(-(ez - az), ex - ax) + (s > 0 ? 0 : PI));
  if (vs > 0 === s < 0) na(X(Lx(0, 0.4)) + vs * 0.02, 0, zs, () => pismo(jm, 0, 1.75, 0.35, 0.62, bila, { t: 1.4 }), (vs * PI) / 2);
  // kotva u přídě
  {
    const [x, y, z] = B(0.86, 0.6, 1);
    na(
      x,
      y,
      z + 0.12,
      () => {
        cara(0, 0.55, 0, -0.5, 0.13, 0, '#2a2826');
        cara(-0.42, -0.22, 0, -0.52, 0.12, 0.01, '#2a2826');
        cara(0.42, -0.22, 0, -0.52, 0.12, 0.01, '#2a2826');
        cara(-0.24, 0.38, 0.24, 0.38, 0.09, 0.01, '#2a2826');
        stekance(-0.2, 0.2, -0.5, 2, '#6b3a22', 0.8);
      },
      s * 0.62
    );
  }
  // ——— nástavba: kormidelna a paluba s radiostanicí ———
  const odst = 0.95,
    zn = D - odst,
    zz0 = odst,
    HR = 5.55,
    HM = 6.15,
    patraN = (q: Run, H: number, c: Cl, velka: boolean, kraj: [number, number]) => {
      const [a, e] = kraj,
        ot: Otvor[] = [],
        n = Math.max(1, Math.round((e - a) / (velka ? 1.35 : 2)));
      for (let i = 0; i < n; i++) {
        const x = lp(a, e, (i + 0.5) / n),
          w = velka ? (e - a) / n / 2 - 0.09 : 0.55;
        ot.push([x - w, HP + (velka ? 0.95 : 0.95), x + w, HP + (velka ? 2.3 : 1.95)]);
      }
      na(0, 0, zn, () => {
        kusy(a, e, HP, H, ot, (x0, x1, ya, yb) => pl(x0, ya, x1, yb, 0, zrez(c, 0.45), 0.96, 1));
        for (const o of ot) {
          const st = stavOkna(b.ruin);
          sviti(d, 0, 1, q, ...o, -odst, false, st);
          okno(...o, st, dk(bila, 0.7), TAB[velka ? 'jedno' : 'kriz'], { par: null, klid: true, zed: c, strop: H });
        }
      });
    };
  const ma = Math.min(X(0.9), X(7.6)),
    me = Math.max(X(0.9), X(7.6)),
    ra = Math.min(X(7.6), X(17.6)),
    re = Math.max(X(7.6), X(17.6));
  patraN(qr, HR, bila, false, [ra, re]);
  patraN(qm, HM, bila, true, [ma, me]);
  // boky a záda nástavby
  const stena = (x: number, H: number, y = HP, okn = false) =>
    naStit(x, zz0, zn, () => {
      const W = zn - zz0;
      pl(0, y, W, H, 0, bila, 0.9, 1);
      S.pas(0.1, W - 0.1, H - 0.52, 0.4);
      if (okn)
        for (let i = 0; i < 5; i++) {
          const u = (W * (i + 0.5)) / 5;
          pl(u - 0.6, y + 0.95, u + 0.6, y + 2.25, 0.02, on ? '#7a5628' : '#22303a', 0.8, 1.2, 0.05, on ? 0.75 : -0.9);
          for (const o of [-0.63, 0.63]) pl(u + o - 0.04, y + 0.9, u + o + 0.04, y + 2.3, 0.03, dk(bila, 0.7));
        }
      else for (const u of [0.3, 0.7]) kajuta(W * u, y + 1.45, 0.4, dk(bila, 0.75), 0);
    });
  // vidět je vždycky konec, který kouká k bližšímu boku
  if (vs > 0 === s > 0) (stena(X(17.6), HR), stena(X(7.6), HM, HR, false));
  else stena(X(0.9), HM, HP, true);
  for (const [a, e, H] of [
    [ma, me, HM],
    [ra, re, HR]
  ])
    q4(g, [e, HP, zz0], [a, HP, zz0], [a, H, zz0], [e, H, zz0], dk(bila, 0.6));
  na(0, 0, zn, () => {
    S.pas(ra, re, HR - 0.5, 0.38);
    kb(ra, HR - 0.08, re, HR + 0.06, -0.1, 0.55, bila, { s: true });
    kb(ma, HM - 0.3, me, HM + 0.02, -0.1, 0.42, trup, { s: true, t: dk(trup, 1.1) });
    if (zima) (previs(ra, re, HR + 0.06, 0.52, 0.14), ledy(ra, re, HR - 0.08, 0.55, 1.5), ledy(ma, me, HM - 0.3, 0.42, 1.5));
  });
  // střechy nástavby
  q4(g, [ra, HR + 0.05, zn], [re, HR + 0.05, zn], [re, HR + 0.05, zz0], [ra, HR + 0.05, zz0], mx('#7d8a86', S.oz2, 0.3));
  q4(
    g,
    [ma - 0.25, HM + 0.03, zn + 0.42],
    [me + 0.25, HM + 0.03, zn + 0.42],
    [me + 0.25, HM + 0.03, zz0 - 0.2],
    [ma - 0.25, HM + 0.03, zz0 - 0.2],
    mx(trup, '#8d9490', 0.45)
  );
  kr(ma - 0.25, HM - 0.12, me + 0.25, HM + 0.02, zz0 - 0.2, zn + 0.4, trup);
  trubky(
    [
      [ra, HR + 0.06, zn + 0.45],
      [re, HR + 0.06, zn + 0.45]
    ],
    0.85,
    bila,
    1.6
  );
  const xk = X(17.6);
  if (vs > 0 === s > 0)
    trubky(
      [
        [xk, HR + 0.06, zz0],
        [xk, HR + 0.06, zn + 0.45]
      ],
      0.85,
      bila,
      1.6
    );
  // křídla můstku až k boku lodi
  kr(X(4.2) - 1.1, HR - 0.1, X(4.2) + 1.1, HR + 0.05, zn, D + 0.05, bila);
  trubky(
    [
      [X(4.2) - 1.1, HR + 0.05, D],
      [X(4.2) + 1.1, HR + 0.05, D]
    ],
    0.8,
    bila,
    1.1
  );
  // ——— komín s pruhy kraje ———
  const xf = X(10.4),
    zf = zs - 0.3,
    hf = 3.4;
  g.push()
    .t(xf, HR, zf)
    .rz(s * 0.1);
  const TR: [number, number, Cl][] = [
    [0, 0.42, trup],
    [0.42, 0.56, bila],
    [0.56, 0.76, S.id === 'jakut' || S.id === 'zsibir' ? '#2f5f92' : S.oz],
    [0.76, 0.86, bila],
    [0.86, 1, '#26231f']
  ];
  const n = 14,
    E = (i: number, t: number): V3 => [Math.cos((-i / n) * TAU) * lp(1.35, 1.15, t), hf * t, Math.sin((-i / n) * TAU) * lp(0.95, 0.8, t)];
  for (const [t0, t1, c] of TR)
    for (let i = 0; i < n; i++) q4(g, E(i, t0), E(i + 1, t0), E(i + 1, t1), E(i, t1), dk(c, 0.9), undefined, c, undefined, -0.12);
  for (let i = 0; i < n; i++) t3(g, [0, hf - 0.12, 0], E(i, 0.985), E(i + 1, 0.985), '#0b0a09');
  na(0, hf * 0.49, 0.92, () => S.znak(0, 0, 0.5, 0.03));
  g.pop();
  if (on) dym(xf - s * 0.36, HR + hf + 0.3, zf, 1.5);
  // odvětrávače s ohnutou hlavou
  for (const [x, z] of [
    [8.6, zn - 1],
    [12.6, zn - 1.2],
    [12.6, zz0 + 1.2]
  ]) {
    trub(
      [
        [X(x), HR, z],
        [X(x), HR + 1, z],
        [X(x) + 0.12 * s, HR + 1.35, z + 0.12],
        [X(x) + 0.35 * s, HR + 1.45, z + 0.35]
      ],
      0.26,
      bila,
      7
    );
    g.push()
      .t(X(x) + 0.37 * s, HR + 1.46, z + 0.38)
      .ry(s * PI * 0.25);
    kruh(0, 0, 0.36, 0.02, '#8a2f22', 9);
    kruh(0, 0, 0.27, 0.03, '#140f0d', 9);
    g.pop();
  }
  // záchranné čluny na ramenech
  for (const [x, z] of [
    [14.8, zn - 0.35],
    [14.8, zz0 + 0.5]
  ]) {
    const w = 0.55,
      l = 1.75;
    patch(
      g,
      9,
      4,
      (u, v) => {
        const a = (u - 0.5) * 2,
          k = Math.sqrt(Math.max(0, 1 - a * a * 0.92)),
          t = PI * v;
        return [X(x) + a * l, HR + 1.25 - Math.sin(t) * 0.55 * k - 0.05 * a * a, z - Math.cos(t) * w * k];
      },
      (_, u, v) => C(v > 0.35 && v < 0.65 ? dk('#d86a2c', 0.8) : '#d86a2c'),
      { both: true, j: 0.05 }
    );
    q4(
      g,
      [X(x) - l * 0.86, HR + 1.22, z + w * 0.72],
      [X(x) + l * 0.86, HR + 1.22, z + w * 0.72],
      [X(x) + l * 0.86, HR + 1.3, z - w * 0.72],
      [X(x) - l * 0.86, HR + 1.3, z - w * 0.72],
      '#c9c0a8'
    );
    for (const u of [-1, 1])
      trub(
        [
          [X(x) + u * 1.15, HR, z - 0.65],
          [X(x) + u * 1.15, HR + 1.8, z - 0.5],
          [X(x) + u * 1.15, HR + 2, z]
        ],
        0.06,
        bila,
        4
      );
  }
  // stožár na kormidelně: radar, světla, antény, signální vlajky
  const xs2 = X(3.4);
  prihrada(xs2, zs, HM + 0.05, 5.4, 0.55, bila, trup, true, [ma + 0.3, me - 0.3]);
  g.push()
    .t(xs2, HM + 3.2, zs)
    .ry(vs * PI * 0.25);
  kb(-1.15, 0, 1.15, 0.26, -0.1, 0.1, '#d8d4c6', { b: true });
  g.pop();
  stozar(X(5.9), HM + 0.05, zs - 0.4, 4.6);
  svetlomet(X(1.8), HM + 0.05, zn - 0.2, on);
  g.at(X(4.2), HR + 0.3, D + 0.1, g => g.sph(0.13, s > 0 ? '#0c6a2c' : '#8a140c', { seg: 6, e: 1.8 }));
  // ——— příďová paluba: jeřábové rameno, jícen, vrátek, zvon ———
  const xj = X(19.2),
    xl = X(21.7);
  kr(xl - 1.45, HP, xl + 1.45, HP + 0.55, zs - 1.45, zs + 1.45, '#5d6a66', '#7d7258');
  for (let i = -2; i <= 2; i++) kr(xl + i * 0.58 - 0.05, HP + 0.55, xl + i * 0.58 + 0.05, HP + 0.62, zs - 1.45, zs + 1.45, '#4a3c2a');
  trub(
    [
      [xj, HP, zs],
      [xj, HP + 6.8, zs]
    ],
    0.15,
    '#d0a038',
    6
  );
  trub(
    [
      [xj, HP + 1.1, zs],
      [xj + s * 5.2, HP + 5, zs + 0.9]
    ],
    0.1,
    '#d0a038',
    5
  );
  trub(
    [
      [xj, HP + 6.7, zs],
      [xj + s * 5.2, HP + 5, zs + 0.9]
    ],
    0.03,
    '#1d1b18',
    3
  );
  trub(
    [
      [xj + s * 5.2, HP + 5, zs + 0.9],
      [xj + s * 5.2, HP + 2.8, zs + 0.9]
    ],
    0.03,
    '#1d1b18',
    3
  );
  kr(xj + s * 5.2 - 0.32, HP + 2.2, xj + s * 5.2 + 0.32, HP + 2.8, zs + 0.58, zs + 1.22, '#7a5c3a');
  trub(
    [
      [xj, HP + 6.7, zs],
      [xs2, HM + 5, zs]
    ],
    0.025,
    '#1d1b18',
    3
  );
  {
    const [x, y] = B(0.99, 1, 1);
    trub(
      [
        [xj, HP + 6.7, zs],
        [x, y, zs]
      ],
      0.025,
      '#1d1b18',
      3
    );
    trub(
      [
        [x - s * 0.2, y - 0.4, zs],
        [x + s * 0.1, y + 1.5, zs]
      ],
      0.05,
      bila,
      4
    );
    prapor(x - s * 0.1, y + 0.4, zs, 2.2, S.oz, S.li);
  }
  g.push()
    .t(X(24.6), HP + 0.45, zs)
    .rx(PI / 2);
  g.cyl(0.36, 0.36, 1.3, hx('#5a4a40'), { seg: 9 });
  g.pop();
  for (const z of [-1, 1]) kr(X(24.6) - 0.35, HP, X(24.6) + 0.35, HP + 0.75, zs + z * 0.8 - 0.1, zs + z * 0.8 + 0.1, '#3a3835');
  for (const [x, z] of [
    [18.6, 2.6],
    [19.9, 6.6],
    [20.1, 2.4]
  ])
    r.ch(0.7) && kr(X(x) - 0.45, HP, X(x) + 0.45, HP + 0.7, z - 0.4, z + 0.4, od('#6d5638', 0.2), '#80663f');
  // sudy na zádi, pokud je na ni vidět
  for (let i = 0; i < 3; i++) g.at(X(0.55), HP, zs - 1.6 + i * 1.3, g => g.cyl(0.3, 0.3, 0.85, hx(['#8a3426', '#3f5a6a', '#6d6a3f'][i]), { seg: 8 }));
};

// ═════════════ laboratoř, benzinka, stodola ═════════════
/** Model atomu: tři dráhy s elektrony kolem jádra; v noci svítí. */
function atomS(x: number, y: number, z: number, R: number, c: Cl, sv: Cl, on: boolean) {
  g.push()
    .t(x, y, z)
    .ry(vs * PI * 0.25);
  for (let k = 0; k < 3; k++) {
    const u = (k * PI) / 3 + PI / 2,
      P = (a: number): V3 => {
        const p = Math.cos(a) * R,
          q = Math.sin(a) * R * 0.36;
        return [p * Math.cos(u) - q * Math.sin(u), p * Math.sin(u) + q * Math.cos(u), Math.sin(a) * 0.25 * R];
      };
    trub(
      Array.from({ length: 19 }, (_, i) => P((i / 18) * TAU)),
      R * 0.045,
      c,
      4
    );
    const [a, b, d] = P(0.6 + k * 2.2);
    g.at(a, b, d, g => g.sph(R * 0.11, hx(dk(sv, 0.45)), { seg: 7, e: on ? 1.6 : 0 }));
  }
  g.sph(R * 0.2, hx(dk(sv, 0.45)), { seg: 9, e: on ? 1.5 : 0 });
  g.pop();
}
/** Hvězdárna: válec, kopule se štěrbinou a dalekohledem. */
function hvezdarna(S: Sloh, x: number, z: number, y: number, R: number, on: boolean) {
  const hv = 1.5,
    n = 24,
    c = S.id === 'asie' || S.id === 'kazach' ? S.kop : S.id === 'zsibir' ? '#c9ccc8' : mx(S.kop, '#c2c6c2', 0.35);
  for (let i = 0; i < n; i++) {
    const a = (-i / n) * TAU,
      e = (-(i + 1) / n) * TAU,
      P = (q: number, k: number, yy: number): V3 => [x + Math.cos(q) * R * k, yy, z + Math.sin(q) * R * k];
    q4(g, P(a, 0.96, y), P(e, 0.96, y), P(e, 0.96, y + hv), P(a, 0.96, y + hv), i % 2 ? S.c2 : dk(S.c2, 0.92));
    if (i % 3 === 1)
      q4(
        g,
        P(a, 0.97, y + 0.45),
        P(e, 0.97, y + 0.45),
        P(e, 0.97, y + 1.15),
        P(a, 0.97, y + 1.15),
        on ? '#7a5628' : '#22303a',
        undefined,
        undefined,
        undefined,
        on ? 0.9 : -0.9
      );
    q4(g, P(a, 1.05, y + hv - 0.12), P(e, 1.05, y + hv - 0.12), P(e, 1.05, y + hv + 0.12), P(a, 1.05, y + hv + 0.12), S.li);
    q4(g, P(a, 1.05, y + hv + 0.12), P(e, 1.05, y + hv + 0.12), P(e, 0.9, y + hv + 0.12), P(a, 0.9, y + hv + 0.12), S.li);
  }
  // štěrbina míří ke kameře a trochu do strany
  const st = vs > 0 ? 0.72 : PI - 0.72,
    m = 8;
  const K = (a: number, t: number, k = 1): V3 => [
    x + Math.cos(a) * Math.cos(t) * R * k,
    y + hv + 0.1 + Math.sin(t) * R * k,
    z + Math.sin(a) * Math.cos(t) * R * k
  ];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = st - ((i + 0.5) / n) * TAU,
        e = st - ((i + 1.5) / n) * TAU,
        t0 = (j / m) * PI * 0.5,
        t1 = ((j + 1) / m) * PI * 0.5;
      if (i === n - 1 && j > 0) {
        // tma uvnitř se světlem
        q4(g, K(a, t0, 0.9), K(e, t0, 0.9), K(e, t1, 0.9), K(a, t1, 0.9), on ? '#3f2f1c' : '#0f1012', undefined, undefined, undefined, on ? 0.7 : 0);
        continue;
      }
      q4(g, K(a, t0), K(e, t0), K(e, t1), K(a, t1), dk(i % 2 ? c : dk(c, 0.88), lp(0.9, 1.12, j / m)), undefined, undefined, undefined, -0.35, 0.03);
    }
  for (const q of [0.5, -0.5])
    trub(
      Array.from({ length: 8 }, (_, j) => K(st - (q / n) * TAU, 0.18 + (j / 7) * (PI / 2 - 0.2), 1.02)),
      0.09,
      S.li,
      4
    );
  // dalekohled
  const a = K(st, 0.75, 0.55),
    e = K(st, 0.75, 1.32);
  trub([a, e], 0.3, '#d6d2c4', 8);
  trub([K(st, 0.75, 1.2), K(st, 0.75, 1.36)], 0.37, S.oz2, 8);
  return y + hv + R;
}
KDO.laborator = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    N = b.floors,
    H = N * FH + 0.6,
    on = b.ruin < 0.6,
    typ = (S.p >> 1) % 3,
    mat: Mat = S.mat === 'srub' ? 'desky' : S.mat,
    P = 2.6,
    pole: Cl[] = typ === 0 ? [S.c2, S.c2] : typ === 1 ? [S.oz, S.li] : [S.c2, S.oz2],
    nap = b.name ?? 'НИИ',
    { L, D } = blok(
      d,
      { ...S, samb: SAMB.nic() },
      {
        H,
        mat,
        riz: [[cx - P, cx + P, 0.7]],
        rizC: S.c2,
        okraj: 2.7,
        kde: (q, f, w) => {
          if (!hasWindow(q.type)) return { t: 'nic' };
          return { t: 'pas', n: Math.max(1, Math.round(w / 2.25)), y0: 0.9, y1: 2.32 };
        },
        navic: (f, K, R) => {
          // místnost bez oken: pás pokračuje jako kachle s molekulami
          for (const q of R)
            if (!hasWindow(q.type)) {
              const a = f || cx < q.a || cx > q.b ? q.a : cx < (q.a + q.b) / 2 ? cx + P + 0.1 : q.a,
                e = f || cx < q.a || cx > q.b ? q.b : cx < (q.a + q.b) / 2 ? q.b : cx - P - 0.1;
              K.potom.push(() => {
                pl(a + 0.05, 0.9, e - 0.05, 2.32, 0.02, dk(S.oz, 0.7));
                krat(a + 0.3, e - 0.3, 1.9, (x, i) => {
                  for (const [u, v] of [
                    [-0.5, -0.2],
                    [0, 0.22],
                    [0.5, -0.2]
                  ])
                    kruh(x + u, 1.62 + v * (i % 2 ? 1 : -1), i % 2 ? 0.2 : 0.17, 0.045, u ? S.li : ZLATO, 8);
                  for (const s of [-1, 1]) cara(x + s * 0.5, 1.62 - 0.2 * (i % 2 ? 1 : -1), x, 1.62 + 0.22 * (i % 2 ? 1 : -1), 0.07, 0.035, S.li);
                });
              });
            }
          // schodiště nad vchodem: svislý prosklený pruh přes všechna patra
          if (f) {
            const q = R.find(q => cx >= q.a && cx <= q.b)!,
              st = stavOkna(b.ruin),
              o: Otvor = [cx - 1.7, 0.12, cx + 1.7, 2.66];
            K.ot.push(o);
            sviti(d, 0, f, q, o[0], o[1] + 0.3, o[2], o[3] - 0.2, 0.7, false, st);
            K.potom.push(() => na(0, 0, 0.7, () => tovOkno(...o, st, S)));
          }
        },
        patro: f => {
          // vodorovné pásy mezi okny
          for (const [a, e] of [
            [0, cx - P],
            [cx + P, b.L]
          ]) {
            pl(a, 2.4, e, FH, 0.03, pole[f % 2]);
            pl(a, 0, e, 0.8, 0.03, pole[f % 2]);
            kb(a, 2.34, e, 2.44, 0, 0.16, S.li);
            kb(a, 0.76, e, 0.86, 0, 0.16, S.li);
            if (zima && f && f < 3) ledy(a, e, 2.36, 0.16, 0.6);
          }
        },
        vchod: cx => {
          dvere(cx, S.vo.dv, 'sklo');
          // tenká skořepina: stříška zdvižená do rohů
          const w = 2.7,
            z1 = 1.5,
            Y = (x: number, z: number) => 2.62 + 0.75 * Math.abs(x / w) ** 1.6 * (0.35 + 0.65 * (z / z1));
          const n = 8;
          for (let i = 0; i < n; i++) {
            const a = lp(-w, w, i / n),
              e = lp(-w, w, (i + 1) / n);
            q4(g, [cx + a, Y(a, z1), z1], [cx + e, Y(e, z1), z1], [cx + e, Y(e, 0) + 0.05, 0], [cx + a, Y(a, 0) + 0.05, 0], S.li);
            q4(g, [cx + a, Y(a, z1) - 0.14, z1], [cx + e, Y(e, z1) - 0.14, z1], [cx + e, Y(e, z1), z1], [cx + a, Y(a, z1), z1], S.oz);
            q4(
              g,
              [cx + e, Y(e, z1) - 0.14, z1],
              [cx + a, Y(a, z1) - 0.14, z1],
              [cx + a, Y(a, 0) - 0.1, 0],
              [cx + e, Y(e, 0) - 0.1, 0],
              dk(S.li, 0.5)
            );
          }
          for (const s of [-1, 1])
            (trub(
              [
                [cx + s * 1.5, 0, 1.12],
                [cx + s * 2.2, Y(2.2, 1.12) - 0.1, 1.12]
              ],
              0.09,
              S.tm,
              5
            ),
              trub(
                [
                  [cx + s * 1.5, 0, 1.12],
                  [cx + s * 1.1, Y(1.1, 1.12) - 0.1, 1.12]
                ],
                0.07,
                S.tm,
                5
              ));
          lampa(cx, 2.42, 0.2, '#ffd090', on ? 1 : 0);
        },
        okS: [0.86],
        okSv: { t: 'okno', w: 1.3, obl: null },
        stit: (W, H2) => {
          const v = Math.min(H2 - 1.8, 7.2);
          obraz(S, 'atom', W * 0.42, (H2 - v) / 2, 5.6, v, b.ruin);
          S.pas(0.1, W - 0.1, H2 - 0.52, 0.42);
        }
      }
    );
  na(0, 0, D, () => {
    S.pas(0, cx - P, H - 0.52, 0.42);
    S.pas(cx + P, L, H - 0.52, 0.42);
  });
  plocha(0, L, 0, D, H, { ...S.plo, h: 0.65 });
  // schodišťová věž o patro výš, na ní atom
  hmota(
    S,
    cx - P,
    cx + P,
    D - 4.2,
    D + 0.7,
    H,
    H + 2.7,
    S.c2,
    (w, h, st) => {
      if (st) {
        pl(0.7, 0.8, w - 0.7, h - 0.8, 0.03, on ? '#7a5628' : '#22303a', 0.8, 1.2, 0.05, on ? 0.8 : -0.9);
        for (let i = 0; i <= 4; i++) pl(lp(0.7, w - 0.7, i / 4) - 0.04, 0.75, lp(0.7, w - 0.7, i / 4) + 0.04, h - 0.75, 0.04, S.ram);
        return;
      }
      if (nap.length > 5) return S.znak(w / 2, h * 0.5, 0.85, 0.05);
      const hh = Math.min(1.35, (w - 0.8) / sirkaP(nap, 1));
      pismo(nap, w / 2, 0.95 + (1.35 - hh) / 2, 0.09, hh, '#6fe0ff', { e: 1, mrtve: 0.14, hl: 0.07 });
    },
    { mat }
  );
  // dlouhý název se na věž nevejde: písmena stojí na střeše vedle ní
  if (nap.length > 5) {
    const [x, h] = vedleVeze(nap, 1.5, cx, P, L);
    stresniNapis(nap, x, H + 0.65, D - 0.1, h, '#6fe0ff', { e: 1, mrtve: 0.14 });
  }
  atomS(
    cx,
    H + 4.75,
    D - 1.6,
    1.75,
    S.id === 'asie' || S.id === 'kazach' ? ZLATO : '#c9ced0',
    S.id === 'dalny' || S.id === 'sever' ? '#ffb04a' : '#6fe0ff',
    on
  );
  trub(
    [
      [cx, H + 2.7, D - 1.6],
      [cx, H + 4.6, D - 1.6]
    ],
    0.13,
    S.tm,
    5
  );
  // hvězdárna na delší straně, talíře na kratší
  const vlevo = cx > L / 2,
    xd = vlevo ? Math.min(6, cx - 7) : Math.max(L - 6, cx + 7),
    xt = vlevo ? (cx + P + L) / 2 + 0.6 : (cx - P) / 2 - 0.4;
  kr(xd - 3.6, H, xd + 3.6, H + 0.7, D * 0.5 - 3.6, D * 0.5 + 3.6, S.c, S.plo.deck ?? '#4f4d48');
  hvezdarna(S, xd, D * 0.5, H + 0.7, 3.3, on);
  velkyTalir(xt, H + 0.05, D * 0.55, 1.7, '#c2c4bc');
  velkyTalir(xt + (vlevo ? 2.7 : -2.7), H + 0.05, D * 0.26, 1.15, '#a9aca2');
  prihrada(xt + (vlevo ? -1 : 1) * 1.6, D * 0.2, H + 0.05, 7.6, 0.7, S.tm, S.oz, true, [0.5, L - 0.5]);
  chladic(vlevo ? cx - 4.4 : cx + 4.4, H + 0.05, D * 0.25);
  // nádrž s kapalným dusíkem u viditelného rohu
  const xn = vs > 0 ? L - 1.2 : 1.2;
  na(0, 0, D, () => {
    kr(xn - 0.95, 0, xn + 0.95, 0.25, 0.2, 1.9, '#8a877c');
    for (const s of [-0.55, 0.55])
      for (const z of [0.6, 1.5])
        trub(
          [
            [xn + s, 0.2, z],
            [xn + s, 0.8, z]
          ],
          0.07,
          S.tm,
          4
        );
    g.at(xn, 0.6, 1.05, g =>
      g.lathe(
        [
          [0.2, 0],
          [0.7, 0.25],
          [0.74, 0.5],
          [0.74, 3],
          [0.66, 3.25],
          [0.2, 3.45],
          [0, 3.46]
        ],
        '#dcdcd2',
        { seg: 12, e: -0.3 }
      )
    );
    g.at(xn, 2.1, 1.05, g => g.cyl(0.755, 0.755, 0.4, hx(S.oz), { seg: 12, open: true }));
    trub(
      [
        [xn, 3.9, 1.05],
        [xn, 4.3, 1.05],
        [xn, 4.3, 0]
      ],
      0.08,
      '#b9bdb8',
      5
    );
    if (on) dym(xn - 0.2, 4.1, 1.05, 0.4);
    na(xn, 0, 1.82, () => g.push().ry(vs * 0.6) && (kos(0, 1.65, 0.62, 0.62, 0.02, '#d0a038'), kos(0, 1.65, 0.42, 0.42, 0.03, '#24221f'), g.pop()));
  });
};
/** Výdejní stojan: skříň, ciferník, hadice s pistolí. */
function stojan(x: number, z: number, c: Cl, li: Cl, on: boolean) {
  kr(x - 0.42, 0.18, x + 0.42, 1.5, z - 0.26, z + 0.26, c);
  kr(x - 0.46, 1.5, x + 0.46, 1.62, z - 0.3, z + 0.3, li);
  na(x, 0, z + 0.27, () => {
    pl(-0.32, 1, 0.32, 1.4, 0, on ? '#8a7038' : '#cfc8b4', 1, 1, 0, on ? 1 : 0);
    for (let i = 0; i < 3; i++) pl(-0.24 + i * 0.18, 1.1, -0.12 + i * 0.18, 1.3, 0.01, '#1c1a18');
    pl(-0.32, 0.3, 0.32, 0.86, 0, dk(c, 0.7));
  });
  kruh(x, 1.95, 0.34, z + 0.061, li, 12);
  kruh(x, 1.95, 0.26, z + 0.07, dk('#ffd070', 0.45), 12, 0.26, dk('#ffd070', 0.5), on ? 1.5 : 0);
  trub(
    [
      [x + vs * 0.44, 1.25, z],
      [x + vs * 0.72, 0.85, z + 0.1],
      [x + vs * 0.66, 0.35, z + 0.18],
      [x + vs * 0.5, 0.7, z + 0.24],
      [x + vs * 0.45, 1.05, z + 0.2]
    ],
    0.045,
    '#1a1918',
    4
  );
}
KDO.benzinka = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    H = 3.3,
    on = b.ruin < 0.65,
    typ = (S.p >> 1) % 3,
    mat: Mat = S.mat === 'srub' ? 'srub' : S.mat === 'cihla' || S.mat === 'kvadry' ? S.mat : 'hladka',
    cz: Cl = S.id === 'dalny' ? '#5ac8ff' : r.pick(['#ff5a3c', '#ffb04a']),
    { L, D } = blok(d, S, {
      H,
      mat,
      okraj: 1.35,
      sokl: 0.35,
      kde: () => ({ t: 'vitrina', y0: 0.55, y1: 2.45, n: 1, holy: true }),
      vchod: cx => {
        dvere(cx, S.vo.dv, 'sklo');
        for (const s of [-1, 1]) lampa(cx + s * 1.3, 2.1, 0.02, '#ffd090', on ? 1 : 0);
      },
      okS: [],
      stit: (W, H2) => {
        S.pas(0, W, H2 - 0.6, 0.48);
        // pneumatiky na hácích a sud
        for (const [u, v] of [
          [0.24, 1.7],
          [0.4, 1.7],
          [0.32, 1.1]
        ] as const)
          (prsten(W * u, v, 0.17, 0.4, 0.14, '#1c1b1a', 11, '#292725'), prsten(W * u, v, 0.14, 0.18, 0.13, '#6d6a62', 9));
        pl(W * 0.55, 0.5, W * 0.92, 2.3, 0.02, S.oz, 0.8, 1);
        for (let i = 0; i < 6; i++) pl(W * 0.55, 0.6 + i * 0.28, W * 0.92, 0.66 + i * 0.28, 0.03, dk(S.oz, 0.65));
      }
    });
  na(0, 0, D, () => S.pas(0, L, H - 0.6, 0.48));
  plocha(0, L, 0, D, H, { ...S.plo, h: 0.5, tvar: S.plo.tvar === 'vlna' ? 'rovna' : S.plo.tvar });
  // stříška nad stojany do čtyř metrů před průčelí
  const z0 = D - 0.4,
    z1 = D + 3.9,
    y = 4.35,
    zp = D + 1.75;
  if (typ === 0) {
    // rovná deska se svítícím lemem
    kr(0, y, L, y + 0.62, z0, z1, S.li, '#9b9c97');
    q4(g, [0, y, z0], [L, y, z0], [L, y, z1], [0, y, z1], on ? '#8d7c58' : dk(S.li, 0.5), undefined, undefined, undefined, on ? 0.5 : 0);
    const lem = (w: number) => {
      pl(0, y + 0.1, w, y + 0.52, 0.02, dk(cz, 0.4), 1, 1, 0.02, on ? 0.75 : 0);
      for (let i = 0; i < w / 0.9; i++) pl(i * 0.9 + 0.36, y + 0.1, i * 0.9 + 0.54, y + 0.52, 0.03, S.li);
    };
    na(0, 0, z1, () => lem(L));
    naStit(vs > 0 ? L : 0, z0, z1, () => lem(z1 - z0));
    for (const x of [1.6, L - 1.6]) sloup(S, x, 0, y, zp, 0.42, S.li, S.sl === 'antika' ? 'antika' : 'beton');
    na(0, 0, z1, () => zima && (previs(0, L, y + 0.64, 0, 0.17), ledy(0, L, y, 0, 1.8)));
  } else if (typ === 1) {
    // dva hřiby
    for (const x of [2.55, L - 2.55]) {
      g.at(x, 0, zp + 0.1, g => {
        g.lathe(
          [
            [0.42, 0],
            [0.24, 0.6],
            [0.22, 2.6],
            [0.5, 3.5],
            [2.25, 4.1],
            [2.45, 4.18],
            [2.45, 4.5],
            [2.2, 4.62],
            [0.4, 4.5],
            [0, 4.48]
          ],
          hx(S.li),
          { seg: 18 }
        );
        g.at(0, 4.17, 0, g => g.cyl(2.49, 2.49, 0.3, hx(dk(cz, 0.4)), { seg: 18, open: true, e: on ? 0.8 : 0, ao: 0 }));
      });
      for (let i = 0; i < 9; i++)
        if (i % 2) {
          const a = (-i / 9) * TAU,
            e = (-(i + 1) / 9) * TAU;
          t3(
            g,
            [x, 4.52, zp + 0.1],
            [x + Math.cos(a) * 2.1, 4.64, zp + 0.1 + Math.sin(a) * 2.1],
            [x + Math.cos(e) * 2.1, 4.64, zp + 0.1 + Math.sin(e) * 2.1],
            S.oz
          );
        }
    }
  } else {
    // motýlí střecha: dvě křídla vzhůru
    const xm = L / 2,
      Y = (x: number) => y - 0.35 + 1.5 * (Math.abs(x - xm) / (L / 2)) ** 1.25,
      n = 10;
    for (let i = 0; i < n; i++) {
      const a = (L * i) / n,
        e = (L * (i + 1)) / n,
        cc = i % 2 ? S.kr.c : dk(S.kr.c, 0.88);
      q4(g, [a, Y(a) + 0.3, z1], [e, Y(e) + 0.3, z1], [e, Y(e) + 0.3, z0], [a, Y(a) + 0.3, z0], cc);
      q4(g, [a, Y(a), z1], [e, Y(e), z1], [e, Y(e) + 0.3, z1], [a, Y(a) + 0.3, z1], dk(cz, 0.4), undefined, undefined, undefined, on ? 0.8 : 0);
      q4(g, [e, Y(e), z1], [a, Y(a), z1], [a, Y(a), z0], [e, Y(e), z0], dk(S.li, 0.5));
    }
    bok(vs > 0 ? L : 0, Y(0), Y(0) + 0.3, z0, z1, cz);
    for (const s of [-1, 1])
      for (const zz of [zp, D + 0.4])
        trub(
          [
            [xm + s * 2.4, 0, zp],
            [xm + s * 3.4, Y(xm + 3.4), zz === zp ? zp + 1 : zz]
          ],
          0.12,
          S.tm,
          5
        );
    if (zima) na(0, 0, z1, () => (ledy(0.2, L * 0.4, Y(L * 0.2), 0, 1.5), ledy(L * 0.6, L - 0.2, Y(L * 0.8), 0, 1.5)));
  }
  // ostrůvek a stojany, u dveří volno
  const barvy: Cl[] = [S.oz, '#c8a03a', S.oz2];
  for (const s of [-1, 1]) {
    const x = cx + s * STOJANY.x;
    kr(x - 1.15, 0, x + 1.15, 0.18, zp - 0.45, zp + 0.25, '#a8a498');
    stojan(x - 0.55, zp - 0.1, barvy[s > 0 ? 0 : 1], S.li, on);
    r.ch(0.85) && stojan(x + 0.55, zp - 0.1, barvy[2], S.li, r.ch(0.7) && on);
  }
  // vysoký poutač na viditelném rohu
  const nap = b.name ?? 'АЗС',
    xp = vs > 0 ? L - 0.85 : 0.85;
  poutac(S, nap, xp, H + 0.2, 1.4, 1.25, cz, 1.6);
  na(0, 0, D, () => {
    const u = vs > 0 ? 0.55 : L - 0.55;
    g.at(u, 0, 0.6, g => g.cyl(0.32, 0.32, 0.9, '#8a3426', { seg: 9 }));
    g.at(u + vs * 0.7, 0, 0.5, g => g.cyl(0.32, 0.32, 0.9, '#3f5a6a', { seg: 9 }));
  });
  nadrz(vs > 0 ? 2.2 : L - 2.2, H + 0.05, 2.4, 0.95, 1.2, mx(S.oz2, '#8d9190', 0.45), { nohy: 0.5, pas: S.li });
};
/** Lomená (mansardová) střecha stodoly s hřebenem podél x; vrátí výšku hřebene. */
function lomena(S: Sloh, x0: number, x1: number, z0: number, z1: number, y: number, h: number, K: KR, c: Cl, stit: (W: number) => void) {
  const pr = 0.75,
    zm = (z0 + z1) / 2,
    W = z1 - z0,
    zk = W * 0.27,
    yk = y + h * 0.62,
    yh = y + h,
    yo = y - 0.35,
    zo = 0.75;
  const A = x0 - pr,
    B = x1 + pr;
  krytina([A, yo, z1 + zo], [B, yo, z1 + zo], [B, yk, z1 - zk], [A, yk, z1 - zk], K);
  krytina([A, yk, z1 - zk], [B, yk, z1 - zk], [B, yh, zm], [A, yh, zm], K);
  krytina([B, yo, z0 - zo], [A, yo, z0 - zo], [A, yk, z0 + zk], [B, yk, z0 + zk], { ...K, der: 0, plachta: undefined });
  krytina([B, yk, z0 + zk], [A, yk, z0 + zk], [A, yh, zm], [B, yh, zm], { ...K, der: 0, plachta: undefined });
  rub([A, yo, z1 + zo], [B, yo, z1 + zo], [B, yk, z1 - zk], [A, yk, z1 - zk]);
  rub([A, yk, z1 - zk], [B, yk, z1 - zk], [B, yh, zm], [A, yh, zm]);
  // hřeben a větrné lišty
  nos(g, [A - 0.05, yh + 0.05, zm], [B + 0.05, yh + 0.05, zm], 0.4, 0.2, dk(K.c, 0.75));
  const X = vs > 0 ? B : A,
    LI: V3[] = [
      [X, yo, z1 + zo],
      [X, yk, z1 - zk],
      [X, yh, zm],
      [X, yk, z0 + zk],
      [X, yo, z0 - zo]
    ];
  for (let i = 0; i < 4; i++) nos(g, LI[i], LI[i + 1], 0.12, 0.3, S.kraj ?? S.li);
  // štít z prken
  naStit(vs > 0 ? x1 : x0, z0, z1, () => {
    const n = Math.round(W / 0.36);
    for (let i = 0; i < n; i++) {
      const a = (W * i) / n,
        e = (W * (i + 1)) / n,
        Y = (u: number) => {
          const q = Math.min(u, W - u);
          return q < zk ? lp(y, yk, q / zk) : lp(yk, yh, (q - zk) / (W / 2 - zk));
        };
      const cc = od(c, 0.12);
      q4(g, [a, y - 0.02, 0], [e, y - 0.02, 0], [e, Y(e), 0], [a, Y(a), 0], dk(cc, 0.86), undefined, cc);
    }
    stit(W);
  });
  return yh;
}
/** Kupka sena, pod plachtou nebo pod sněhem. */
function kupka(x: number, y: number, z: number, R: number, h: number) {
  const f = r.f(0, 30);
  bane(
    x,
    z,
    y,
    R,
    h,
    [
      [0.9, 0],
      [1, 0.2],
      [0.9, 0.5],
      [0.6, 0.8],
      [0.2, 0.97],
      [0, 1]
    ],
    (u, v) => dk('#b0904c', 0.72 + 0.5 * nz2(u * 14 + f, v * 5) + v * 0.12),
    12,
    0
  );
  trub(
    [
      [x, y + h - 0.2, z],
      [x + 0.05, y + h + 0.55, z]
    ],
    0.05,
    '#6d5438',
    4
  );
}
KDO.stodola = (d, S) => {
  const { b } = d,
    cx = vstup(b),
    R0 = runs(patro(b, 0, 0), 'F'),
    qs = R0.find(q => cx > q.a && cx < q.b)!,
    qd = R0.find(q => q !== qs)!,
    hlin = S.id === 'asie' || S.id === 'kazach',
    kam = S.id === 'kavkaz',
    mat: Mat = hlin ? 'hlina' : kam ? 'kamen' : S.mat === 'srub' ? 'srub' : 'prkna',
    drevo = ['#7a5636', '#8a4430', '#6d6250'][S.v],
    c: Cl = hlin
      ? S.c
      : kam
        ? S.c
        : S.id === 'sever' || S.id === 'pobalti' || S.id === 'zsibir'
          ? ['#8a3428', '#7a5636', '#3f6a74'][S.v]
          : S.mat === 'srub'
            ? S.c
            : drevo,
    li: Cl =
      hlin || kam
        ? '#8a6a48'
        : S.id === 'jih' || S.id === 'ukraj' || S.id === 'dalny' || S.id === 'pobalti' || S.id === 'sever'
          ? '#d8d0bc'
          : dk(c, 1.45),
    typK: Kryt =
      S.id === 'ukraj' || (S.id === 'povolzi' && S.v === 1) || (S.id === 'jih' && S.v === 1)
        ? 'dosek'
        : S.id === 'sever' || S.id === 'vsibir' || S.id === 'ural' || S.id === 'jakut'
          ? 'sindel'
          : S.id === 'pobalti' || S.id === 'jih' || kam
            ? 'taska'
            : S.id === 'stred'
              ? 'eternit'
              : 'plech',
    K: KR = {
      ...S.kr,
      typ: typK,
      c:
        typK === 'dosek'
          ? '#b0935a'
          : typK === 'sindel'
            ? '#6d5a48'
            : typK === 'eternit'
              ? '#8d8f8a'
              : typK === 'plech'
                ? mx(S.kr.c, '#8a6048', 0.35)
                : S.kr.c,
      m: typK === 'plech' ? 1.4 : 1.15
    },
    H = 3.3,
    g2 = 2.1,
    on = b.ruin < 0.6,
    { L, D } = blok(
      d,
      { ...S, c, li, samb: SAMB.nic(), okn: undefined },
      {
        H,
        mat,
        c,
        sokl: hlin ? 0.3 : 0.45,
        kde: () => ({ t: 'nic' }),
        navic: (f, Q, R) => {
          // mezery mezi prkny a okénka: v noci tudy svítí lucerna
          for (const q of R)
            krat(q.a + 0.4, q.b - 0.4, q === qd || q.type === qd.type ? 2 : 2.7, x => {
              if (Math.abs(x - cx) < g2 + 0.95) return;
              const st = stavOkna(b.ruin),
                dil = q.type !== 'stodola',
                o: Otvor = dil ? [x - 0.55, 1.05, x + 0.55, 2.1] : [x - 0.42, 1.75, x + 0.42, 2.35];
              Q.ot.push(o);
              sviti(d, 0, 0, q, ...o, 0, false, st);
              Q.potom.push(() => {
                okno(...o, st, li, TAB.kriz, { par: li, zed: c, klid: true });
                for (const [a, y, e, h] of [
                  [o[0] - 0.12, o[1] - 0.12, o[2] + 0.12, o[1]],
                  [o[0] - 0.12, o[3], o[2] + 0.12, o[3] + 0.12],
                  [o[0] - 0.12, o[1], o[0], o[3]],
                  [o[2], o[1], o[2] + 0.12, o[3]]
                ])
                  pl(a, y, e, h, 0.05, li);
              });
            });
          // pruh světla nad vraty
          const st = stavOkna(b.ruin),
            o: Otvor = [cx - g2 + 0.15, 2.72, cx + g2 - 0.15, 3.08];
          Q.ot.push(o);
          sviti(d, 0, 0, qs, ...o, 0, false, st);
          Q.potom.push(() => {
            pl(...o, -0.12, '#1c2226', 0.8, 1.3, 0.05, -0.8);
            for (let i = 0; i <= 8; i++) pl(lp(o[0], o[2], i / 8) - 0.05, 2.72, lp(o[0], o[2], i / 8) + 0.05, 3.08, 0.02, li);
          });
        },
        vchod: cx => {
          // velká vrata s kříži; vrátka uprostřed
          for (const s of [-1, 1]) {
            const [a, e] = s < 0 ? [cx - g2, cx - 1.02] : [cx + 1.02, cx + g2];
            for (let i = 0; i < 4; i++) pl(lp(a, e, i / 4) + 0.01, 0.04, lp(a, e, (i + 1) / 4) - 0.01, 2.6, 0.07, od(dk(c, 0.8), 0.14), 0.75, 1);
            cara(a, 0.12, e, 2.5, 0.16, 0.1, li);
            cara(a, 2.5, e, 0.12, 0.16, 0.105, li);
            for (const x of [a + 0.07, e - 0.07]) pl(x - 0.07, 0.04, x + 0.07, 2.6, 0.11, li);
          }
          dvere(cx, dk(c, 0.72), 'prkna', { c2: li });
          kb(cx - g2 - 0.2, 2.5, cx + g2 + 0.2, 2.7, 0, 0.22, li, { s: true });
          for (const s of [-1, 1]) kb(cx + s * (g2 + 0.1) - 0.12, 0, cx + s * (g2 + 0.1) + 0.12, 2.6, 0, 0.18, li, { v: true });
          lucerna(cx + g2 + 0.45, 2.1, 0.05);
        },
        okS: [],
        stit: W => {
          if (hlin) return obraz(S, 'chleb', W / 2, 0.6, 3.4, 2.4, b.ruin, { px: 0.18 });
          // vrátka pro dobytek a pověšené nářadí
          pl(W * 0.5 - 0.75, 0, W * 0.5 + 0.75, 2.1, 0.05, dk(c, 0.72), 0.8, 1);
          cara(W * 0.5 - 0.7, 0.1, W * 0.5 + 0.7, 2, 0.15, 0.08, li);
          cara(W * 0.5 - 0.7, 2, W * 0.5 + 0.7, 0.1, 0.15, 0.085, li);
          for (const s of [-1, 1]) pl(W * 0.5 + s * 0.82 - 0.09, 0, W * 0.5 + s * 0.82 + 0.09, 2.2, 0.09, li);
          pl(W * 0.5 - 0.95, 2.1, W * 0.5 + 0.95, 2.28, 0.1, li);
        }
      }
    );
  // svislé trámy
  if (!hlin && !kam && mat !== 'srub')
    na(0, 0, D, () => {
      for (const x of [0.12, qd.a < 1 ? qd.b : qd.a, L - 0.12]) pl(x - 0.12, 0.4, x + 0.12, H, 0.06, li);
      pl(0, H - 0.42, L, H - 0.24, 0.05, li);
    });
  const sena = (x: number, z: number, y: number) => kr(x - 0.55, y, x + 0.55, y + 0.62, z - 0.38, z + 0.38, od('#b0904c', 0.12), '#c4a45c');
  if (hlin) {
    // hliněná stodola: rovná střecha s trámy, na ní suší kupky sena; u rohu holubník jako věžička
    plocha(0, L, 0, D, H, { ...S.plo, h: 0.35, tvar: 'rovna' });
    na(0, 0, D, () => {
      for (let x = 0.7; x < L; x += 1.25)
        (g
          .push()
          .t(x, H - 0.32, 0)
          .rx(PI / 2),
          g.cyl(0.11, 0.11, 0.6, '#7a5c3a', { seg: 6 }),
          g.pop());
    });
    for (const [k, R] of [
      [0.2, 2.2],
      [0.46, 2.6],
      [0.72, 2]
    ] as const)
      kupka(vs > 0 ? L * k : L * (1 - k), H + 0.1, D * 0.46, R, R * 1.05);
    const x = vs > 0 ? L - 1.9 : 1.9;
    vezS(
      { ...S, mat: 'hlina' },
      x,
      D * 0.36,
      H,
      H + 3.1,
      1.4,
      0,
      (w, h) => {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) kos(w * (0.2 + i * 0.2), 0.9 + j * 0.5, 0.22, 0.3, 0.03, '#241a12');
      },
      { c: S.c2 }
    );
    kopule(x, D * 0.36, H + 3.1, 1.5, 1.6, S.kop, S.kop2, { n: 14, rad: 5, q: 1.3 });
  } else {
    const h = 5.4,
      yh = lomena(S, 0, L, 0, D, H, h, K, c, W => {
        // vikýř na seno s kladkou a balíkem
        pl(W / 2 - 1, H + 0.9, W / 2 + 1, H + 2.8, 0.05, '#17120e');
        for (const s of [-1, 1])
          (pl(W / 2 + s * 1.5 - 0.48, H + 0.9, W / 2 + s * 1.5 + 0.48, H + 2.8, 0.07, dk(c, 0.75)),
            cara(W / 2 + s * 1.5 - 0.44, H + 0.96, W / 2 + s * 1.5 + 0.44, H + 2.74, 0.13, 0.09, li));
        for (const [a, y, e, q] of [
          [-1.12, 0.78, 1.12, 0.92],
          [-1.12, 2.78, 1.12, 2.94]
        ])
          pl(W / 2 + a, H + y, W / 2 + e, H + q, 0.1, li);
        for (let i = 0; i < 9; i++) kruh(W / 2 + r.f(-0.85, 0.85), H + 1 + r.f(0, 0.5), r.f(0.2, 0.36), 0.08 + i * 0.004, od('#b0904c', 0.2), 6);
        kruh(W / 2, H + 4.15, 0.34, 0.05, '#17120e', 9);
        prsten(W / 2, H + 4.15, 0.34, 0.46, 0.06, li, 10);
        S.znak(W / 2, H + 3.45, 0.34, 0.05);
      });
    // trám s kladkou nad vikýřem
    const X = vs > 0 ? L : 0;
    nos(g, [X - vs * 0.2, H + 3.25, D / 2], [X + vs * 1.35, H + 3.25, D / 2], 0.16, 0.2, '#5d4830');
    trub(
      [
        [X + vs * 1.15, H + 3.2, D / 2],
        [X + vs * 1.15, H + 1.75, D / 2]
      ],
      0.03,
      '#8d7a52',
      3
    );
    sena(X + vs * 1.15, D / 2, H + 1.15);
    // vikýř nad vraty se světlem a větrník nebo čapí hnízdo na hřebeni
    const T = (h * 0.62 + 0.35) / (D * 0.27 + 0.75);
    vikyr(cx, H + 1, D - 0.35, T, 2.4, 1.5, 1.1, { zed: c, ram: li, kr: { ...K, der: 0, plachta: undefined }, lem: li });
    const xs = vs > 0 ? L * 0.24 : L * 0.76;
    if (S.p & 1 || S.id === 'ukraj') {
      // hnízdo na kole
      trub(
        [
          [xs, yh, D / 2],
          [xs, yh + 0.7, D / 2]
        ],
        0.08,
        '#5d4830',
        4
      );
      g.at(xs, yh + 0.65, D / 2, g =>
        g.lathe(
          [
            [0.2, 0],
            [0.95, 0.2],
            [1.05, 0.5],
            [0.7, 0.55],
            [0, 0.4]
          ],
          '#6d5438',
          { seg: 11 }
        )
      );
      for (let i = 0; i < 9; i++)
        trub(
          [
            [xs + Math.cos(i * 0.7) * 0.6, yh + 0.85, D / 2 + Math.sin(i * 0.7) * 0.6],
            [xs + Math.cos(i * 0.7) * 1.35, yh + 1 + (i % 3) * 0.12, D / 2 + Math.sin(i * 0.7) * 1.35]
          ],
          0.03,
          '#4a3826',
          3
        );
    } else spice(xs, yh, D / 2, 1.3, S.kov, 'kohout');
    for (const k of [0.5, 0.82]) {
      const x = vs > 0 ? L * k : L * (1 - k);
      kr(x - 0.55, yh - 0.3, x + 0.55, yh + 0.75, D / 2 - 0.55, D / 2 + 0.55, li);
      stan(x, D / 2, yh + 0.75, 1.05, 0.7, 4, { ...K, der: 0, plachta: undefined, m: 0.7 });
      na(x, 0, D / 2 + 0.56, () => {
        for (let i = 0; i < 3; i++) pl(-0.42, yh + 0.08 + i * 0.2, 0.42, yh + 0.18 + i * 0.2, 0, '#1b1a18');
      });
    }
  }
  // dvůr: balíky, kolo od vozu, hranice dřeva, žebřík
  na(0, 0, D, () => {
    const s = cx > L / 2 ? -1 : 1,
      x = s > 0 ? L - 3 : 3;
    for (const [u, y] of [
      [-1.15, 0],
      [0, 0],
      [1.15, 0],
      [-0.55, 0.62],
      [0.6, 0.62],
      [0, 1.24]
    ])
      if (Math.abs(x + u - cx) > g2 + 0.7) sena(x + u, 0.75, y);
    const w = s > 0 ? cx - g2 - 1.7 : cx + g2 + 1.7;
    if (w > 1 && w < L - 1) {
      prsten(w, 0.72, 0.56, 0.7, 0.3, '#5d4830', 14);
      for (let i = 0; i < 6; i++) cara(w, 0.72, w + Math.cos((i / 6) * TAU) * 0.6, 0.72 + Math.sin((i / 6) * TAU) * 0.6, 0.07, 0.29, '#6d5438');
      kruh(w, 0.72, 0.15, 0.32, '#4a3826', 8);
    }
  });
  if (on && S.p % 3 === 0) kupka(vs > 0 ? -0 + 2.2 : L - 2.2, 0, D + 0.9, 1.1, 1.7);
};

// ═════════════ rejstřík ═════════════
/** Obyčejná veřejná budova: než dostane každý druh svoji podobu. */
const obecna: Stavitel = (d, S) => {
  const { b } = d,
    { H, L, D, cx } = blok(d, S, { stit: (W, H2) => H2 > 5 && obraz(S, 'kniha', W / 2, H2 - 4.6, 4, 4, b.ruin) });
  na(0, 0, D, () => S.pas(0, L, H - 0.75, 0.62));
  krov(S, 0, L, 0, D, H);
  if (S.nad === 'plocha') vybav(d, S, 1, L - 1, 1, D - 1, H);
  if (b.name) stresniNapis(b.name, cx, H + (S.nad === 'plocha' ? 0.6 : 0.4), D - 0.2, 1.2, S.oz2, { e: 1, mrtve: 0.15 });
};
const VSE: BK[] = [
  'gastronom',
  'trznice',
  'skola',
  'poliklinika',
  'kotelna',
  'kino',
  'nemocnice',
  'urad',
  'hotel',
  'lazne',
  'kulturak',
  'tovarna',
  'sklad',
  'stodola',
  'hangar',
  'nadrazi',
  'kasarna',
  'kostel',
  'medresa',
  'metro',
  'bunkr',
  'dul',
  'lod',
  'elektrarna',
  'laborator',
  'veznice',
  'benzinka'
];
const postav = (b: Bld, cold: boolean): Skorapka => {
  const d = zacni(b, cold),
    S = sloh(b);
  (KDO[b.kind] ?? obecna)(d, S);
  uZeme(d, { h: 0.8, c: b.styl === 'kazach' ? '#b39a6c' : undefined });
  return { g, wins: d.wins, doors: d.doors };
};
export const VEREJNE: Partial<Record<BK, (b: Bld, cold: boolean) => Skorapka>> = Object.fromEntries(VSE.map(k => [k, postav]));

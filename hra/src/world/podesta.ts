// Schodiště se společnou podestou: kde se ramena potkají, které dlaždice jsou nad dírou a jak to celé vypadá.
import { GB } from '../render/geo';
import type { P2 } from './level';
import type { Floor, Room } from './interior';
import { FH } from './panelak';

/** Cesta mezi dvěma patry: spodní rameno vede na podestu, horní se z ní vrací. */
export interface Ramena {
  /** rozestup podlah */ H: number;
  /** podesta nad spodní podlahou */ P: number;
  /** kolik je na rameni stupňů a na jaké délce */ nA: number;
  dA: number;
  nB: number;
  dB: number;
}
/** Nad vchodem z ulice a pod podlahou přízemí je podesta tak, aby se pod ní dalo projít. */
const PRUCHOD = 2.24;
/** Ramena mezi patrem `dolni` a patrem nad ním. Obě patra se ptají stejně, takže na sebe navážou. */
export function ramena(dolni: number, len: number): Ramena {
  const H = dolni === 0 ? FH - 0.07 : FH,
    dlouhe = { n: 12, d: len - 0.7 },
    kratke = { n: 3, d: 0.58 };
  if (len >= 3 && dolni === 0) return { H, P: PRUCHOD, nA: dlouhe.n, dA: dlouhe.d, nB: kratke.n, dB: kratke.d };
  if (len >= 3 && dolni === -1) return { H, P: H - PRUCHOD, nA: kratke.n, dA: kratke.d, nB: dlouhe.n, dB: dlouhe.d };
  const d = len >= 3 ? len - 1 : 1.26;
  return { H, P: H / 2, nA: 8, dA: d, nB: 8, dB: d };
}
export interface Podesta {
  R: Room;
  len: number;
  /** šířka schodiště v dlaždicích */ w: number;
  up?: Ramena;
  dn?: Ramena;
  /** rameno, které v pobořené části domu kdysi vedlo dál */ zbytek: boolean;
  /** dlaždice nad mezipodestou: podlaha tu není, jen zábradlí a pohled dolů */ dira: P2[];
  /** dlaždice, kde překáží podesta nebo rameno nad hlavou */ plno: P2[];
  /** dlaždice, nad kterými není strop */ strop: P2[];
  /** u = 0 u ramene dolů, w u ramene nahoru; v = 0 u nástupu, len u zdi */ na: (u: number, v: number) => P2;
  dl: (u: number, v: number) => P2;
}
/** Rozvrhne schodiště. Dveře u horního konce šachty zůstanou přístupné. */
export function planPodesty(
  F: Floor,
  R: Room,
  zpet: boolean,
  len: number,
  o: { dal: boolean; dvere: (x: number, z: number) => boolean }
): Podesta | undefined {
  const s = F.side,
    w = s ? R.z1 - R.z0 : R.x1 - R.x0;
  if (len < 2 || w < 3 || (!F.up && !F.down && !o.dal)) return;
  const k = zpet ? 1 : -1,
    // dlaždice nástupu a směr ke zdi
    v0 = zpet ? (s ? R.x0 : R.z0) + len : (s ? R.x1 : R.z1) - len,
    na = (u: number, v: number): P2 => (s ? [v0 - k * v, R.z1 - u] : [R.x0 + u, v0 - k * v]),
    dl = (u: number, v: number): P2 => {
      const [x, z] = na(u + 0.5, v + 0.5);
      return [Math.floor(x), Math.floor(z)];
    },
    up = F.up ? ramena(F.f, len) : undefined,
    dn = F.down ? ramena(F.f - 1, len) : undefined,
    dira: P2[] = [],
    plno: P2[] = [],
    strop: P2[] = [],
    // podesta pod touhle podlahou je tak blízko, že nad ní podlaha být nemůže
    dole = !!dn && dn.H - dn.P < 2;
  for (let u = 1; u < w; u++) {
    if (u === w - 1 && up) continue;
    if (dole) dira.push(dl(u, len - 1));
    else if (up && up.P < 2) plno.push(dl(u, len - 1));
  }
  // nad posledním ramenem je volno až k zábradlí
  if (dole && !up) for (let v = 0; v < len - 1; v++) if (!o.dvere(...dl(w - 1, v))) dira.push(dl(w - 1, v));
  if (up) {
    if (!dn) {
      if (up.P < 2) plno.push(dl(0, len - 1));
      // pod vracejícím se ramenem se projde, jen kde je dost vysoko
      for (let v = 0; v < len - 1; v++) if (up.P + ((up.dB - v - 1) / up.dB) * (up.H - up.P) < 2.1) plno.push(dl(0, v));
    }
    for (let v = 0; v < len; v++) strop.push(dl(0, v), dl(w - 1, v));
    for (let u = 1; u < w - 1; u++) strop.push(dl(u, len - 1));
  }
  const zbytek = o.dal && !F.up;
  if (zbytek && !dole) plno.push(dl(w - 1, 0));
  return { R, len, w, up, dn, zbytek, dira, plno, strop, na, dl };
}
/** Co ze schodiště vede nahoru a co dolů, po dlaždicích: dlaždice, spodek a vršek nad podlahou. */
export function telaSchodu(S: Podesta, nahoru: boolean): [P2, number, number][] {
  const { up, dn, len, w, dl } = S,
    V: [P2, number, number][] = [];
  if (nahoru && up) {
    for (let v = 0; v < len; v++) {
      V.push([dl(w - 1, v), 0, up.P * Math.min(1, (v + 0.6) / up.dA)]);
      const h = (q: number) => up.P + Math.max(0, 1 - q / up.dB) * (up.H - up.P);
      V.push([dl(0, v), h(v + 1) - 0.2, h(v)]);
    }
    for (let u = 1; u < w - 1; u++) V.push([dl(u, len - 1), up.P - 0.14, up.P + 0.05]);
  } else if (!nahoru && dn) {
    const D = dn.H - dn.P;
    for (let v = 0; v < len; v++) V.push([dl(0, v), -D - 0.1, 0.04 - D * Math.min(1, v / dn.dB) * 0.6]);
    for (const q of S.dira) V.push([q, -D - 0.1, -D * 0.5]);
  }
  return V;
}
const STUPEN = '#77746a',
  HRANA = '#8d897d',
  OMITKA = '#8f8b7d',
  TMA = '#12110e',
  MADLO = '#5a2e22',
  TYC = '#3a3a38';
/** Nakreslí schodiště. `oci` = jen to, co je vidět z očí: horní podesta, rameno nad hlavou a pokračování výš. */
export function kresliPodestu(g: GB, F: Floor, S: Podesta, y: number, oci: boolean, dal: boolean) {
  const { w, len, up, dn, na } = S,
    dira = S.dira.length > 0,
    W = (u: number, v: number, h: number): [number, number, number] => {
      const [x, z] = na(u, v);
      return [x, y + h, z];
    },
    kus = (u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: string, top = HRANA, ao = 0.3) => {
      const [a, b] = na(u0, v0),
        [p, q] = na(u1, v1);
      g.at((a + p) / 2, y + h0, (b + q) / 2, g => g.box(Math.abs(p - a), h1 - h0, Math.abs(q - b), c, { top, ao, bottom: h0 > 0.2 } as any));
    },
    /** plocha vidět z obou stran: [u, v, výška] */ dva = (
      a: number[],
      b: number[],
      c: number[],
      d: number[],
      col: string,
      sh: [number, number, number, number] = [1, 1, 1, 1]
    ) => {
      const Q = [a, b, c, d].map(q => W(q[0], q[1], q[2])),
        p = [0, 1, 2].map(i => Q[1][i] - Q[0][i]),
        r = [0, 1, 2].map(i => Q[3][i] - Q[0][i]),
        n = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]],
        m = Math.hypot(...n) || 1,
        // líc a rub nesmí ležet na sobě: házely by na sebe stín
        [A, B, C, D] = Q.map(q => q.map((x, i) => x + (n[i] / m) * 0.014) as [number, number, number]),
        [K, L, M, N] = Q.map(q => q.map((x, i) => x - (n[i] / m) * 0.014) as [number, number, number]);
      g.quad(A, B, C, D, col, { j: 0.04 }, sh).quad(L, K, N, M, col, { j: 0.04 }, [sh[1], sh[0], sh[3], sh[2]]);
    },
    /** zábradlí podél lomené čáry; výšky jsou podlaha pod ním */ zabradli = (L: number[][]) => {
      g.tube(
        L.map(q => W(q[0], q[1], q[2] + 0.92)),
        0.03,
        MADLO
      );
      for (let i = 1; i < L.length; i++) {
        const [a, b] = [L[i - 1], L[i]],
          n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.34));
        for (let j = i > 1 ? 1 : 0; j <= n; j++) {
          const q = a.map((x, k) => x + ((b[k] - x) * j) / n);
          g.tube([W(q[0], q[1], q[2]), W(q[0], q[1], q[2] + 0.92)], j % 3 ? 0.009 : 0.015, TYC, { seg: 4 });
        }
      }
    },
    /** rameno od v0 (výška h0) k v1 (výška h1); `plne` = zděné až k podlaze */ rameno = (
      u: number,
      v0: number,
      h0: number,
      v1: number,
      h1: number,
      n: number,
      plne: boolean,
      tmavne = 0
    ) => {
      const r = (h1 - h0) / n,
        t = (v1 - v0) / (n - 1);
      for (let i = 0; i < n - 1; i++) {
        const h = h0 + (i + 1) * r,
          a = v0 + i * t,
          b = a + t,
          c = tmavne ? ['#4b4943', '#6a675e'] : [STUPEN, HRANA];
        kus(u + 0.01, u + 0.99, Math.min(a, b), Math.max(a, b), plne ? Math.min(h0, 0) : h - Math.abs(r) - 0.02, h, c[0], c[1], 0.35);
      }
      if (plne) return;
      // spodní strana a bok ramene
      const d = 0.2,
        q = [
          [v0, h0 - d],
          [v1, h1 - d - r]
        ];
      dva([u, q[0][0], q[0][1]], [u + 1, q[0][0], q[0][1]], [u + 1, q[1][0], q[1][1]], [u, q[1][0], q[1][1]], OMITKA, [0.55, 0.55, 0.42, 0.42]);
      for (const p of [u && u - 0.004, u + 1.004])
        dva([p, v0, h0 - d], [p, v1, h1 - d - r], [p, v1, h1 - r + 0.02], [p, v0, h0 + 0.02], STUPEN, [0.6, 0.6, 0.85, 0.85]);
    },
    deska = (u0: number, u1: number, v0: number, v1: number, h: number, plna = false) =>
      kus(u0, u1, v0, v1, plna ? 0 : h - 0.14, h, STUPEN, HRANA, 0.3),
    // co je vidět ze všech pohledů: podesta tam, kde se stejně nedá stát, a nikoho nezakryje
    vsude = !!up && up.P < 2 && !dira && (up.P < 1 || F.zpet || !dn),
    K = len - 1;
  if (up) {
    const { P, nA, dA, nB, dB, H } = up;
    if (!oci) {
      rameno(w - 1, 0, 0, dA, P, nA, true);
      // konec ramene a rohu podesty
      deska(w - 1, w, dA, len, P, !dira);
      zabradli([[w - 0.98, 0.05, 0], [w - 0.98, dA, P - P / nA], ...(P < 2 || !vsude ? [[w - 0.98, K, P]] : [])]);
      if (dira) dva([w - 1, dA, 0], [w, dA, 0], [w, dA, P - 0.14], [w - 1, dA, P - 0.14], STUPEN, [0.4, 0.4, 0.6, 0.6]);
    }
    if (oci !== vsude) {
      // podesta přes celou šířku a rameno, které se z ní vrací o patro výš
      deska(0, w - 1, K, len, P, P < 1);
      if (dB < K) deska(0, 1, dB, K, P);
      zabradli([
        [w - 0.98, K + 0.02, P],
        [1, K + 0.02, P],
        [1, dB, P],
        [1, 0.05, H]
      ]);
      rameno(0, dB, P, 0, H, nB, false);
    }
    if (oci) {
      // hrana podlahy o patro výš a co je nad ní
      const d = FH - 2.62;
      dva([1, 0, H - d], [1, K, H - d], [1, K, H], [1, 0, H], STUPEN, [0.7, 0.7, 0.8, 0.8]);
      dva([1, K, H - d], [w - 1, K, H - d], [w - 1, K, H], [1, K, H], STUPEN, [0.7, 0.7, 0.8, 0.8]);
      dva([w - 1, 0, H - d], [w - 1, K, H - d], [w - 1, K, H], [w - 1, 0, H], STUPEN, [0.7, 0.7, 0.8, 0.8]);
      if (dal) {
        const q = ramena(F.f + 1, len);
        rameno(w - 1, 0, H, q.dA, H + q.P, q.nA, false);
        deska(0, w, K, len, H + q.P);
      }
      zabradli([[1, 0.05, H], [1, K, H], [w - 0.98, K, H], ...(dal ? [] : [[w - 0.98, 0.05, H]])]);
    }
  }
  if (oci) return;
  if (dn) {
    const D = dn.H - dn.P,
      dl = S.dira.some(q => q.join() === S.dl(w - 1, 0).join());
    rameno(0, 0, 0, dn.dB, -D, dn.nB, false);
    // podesta pod námi; v přízemí mizí pod podlahou
    kus(0, dira ? w : 2.3, K, len, -D - 0.14, -D, '#5f5d55', '#77746a', 0.3);
    if (dn.dB < K) kus(0, 1, dn.dB, K, -D - 0.14, -D, '#5f5d55', '#77746a', 0.3);
    const z0: [number, number, number, number] = [0.45, 0.45, 0.85, 0.85];
    // zdi šachty pod úrovní podlahy
    dva([0, 0, -D], [0, len, -D], [0, len, 0], [0, 0, 0], OMITKA, z0);
    dva([0, len, -D], [dira ? w : 2.3, len, -D], [dira ? w : 2.3, len, 0], [0, len, 0], OMITKA, z0);
    // hrana podlahy a tma pod ní
    const hrana = (a: number[], b: number[], dno = -D) => {
      dva([...a, -0.18], [...b, -0.18], [...b, 0], [...a, 0], STUPEN, [0.6, 0.6, 0.9, 0.9]);
      dva([...a, dno], [...b, dno], [...b, -0.18], [...a, -0.18], TMA);
    };
    hrana([1, 0], [1, K], -Math.max(D, 0.3));
    if (dira) {
      hrana([1, K], [w - 1, K]);
      if (!dl) hrana([w - 1, K], [w, K]);
      dva([w, K, -D], [w, len, -D], [w, len, 0], [w, K, 0], OMITKA, z0);
    } else {
      // v přízemí odbočuje podesta pod podlahu
      dva([1, K, -0.18], [1, len, -0.18], [1, len, 0], [1, K, 0], STUPEN, [0.6, 0.6, 0.9, 0.9]);
      dva([2.3, K, -D], [2.3, len, -D], [2.3, len, 0], [2.3, K, 0], TMA);
      dva([1, K, -D], [2.3, K, -D], [2.3, K, 0], [1, K, 0], TMA);
    }
    if (dl) {
      // poslední patro: vpravo je vidět rameno, po kterém se sem přišlo
      rameno(w - 1, 0, -dn.H, dn.dA, -D, dn.nA, false, 1);
      dva([w, 0, -dn.H], [w, K, -dn.H], [w, K, 0], [w, 0, 0], OMITKA, [0.25, 0.25, 0.85, 0.85]);
      hrana([w - 1, 0], [w - 1, K], -dn.H);
      hrana([w - 1, 0], [w, 0], -dn.H);
      if (dn.dA < K) kus(w - 1, w, dn.dA, K, -D - 0.14, -D, '#5f5d55', '#77746a', 0.3);
    }
    // kolem díry se nedá spadnout
    zabradli([
      [1, 0.05, 0],
      [1, dira ? K : len - 0.05, 0],
      ...(dira ? [[dl || !up ? w - 1 : w - 0.98, K, 0]] : []),
      ...(dl
        ? [
            [w - 1, 0.02, 0],
            [w - 0.03, 0.02, 0]
          ]
        : dira && !up
          ? [[w - 0.03, K, 0]]
          : [])
    ]);
  }
  if (S.zbytek) {
    // utržené rameno: dva stupně, ohnuté zábradlí a dráty ven z betonu
    kus(w - 0.99, w - 0.01, 0, 0.29, S.dira.length ? -0.1 : 0, 0.17, STUPEN);
    kus(w - 0.86, w - 0.01, 0.29, 0.58, S.dira.length ? 0.06 : 0, 0.34, STUPEN);
    kus(w - 0.52, w - 0.01, 0.58, 0.8, S.dira.length ? 0.24 : 0, 0.5, STUPEN);
    for (const [u, v, a, b, c] of [
      [w - 0.3, 0.8, 0.3, 0.12, 0.34],
      [w - 0.62, 0.58, 0.34, -0.1, 0.3],
      [w - 0.14, 0.8, 0.26, 0.05, 0.1]
    ])
      g.tube([W(u, v, b + 0.25), W(u + 0.03, v + a * 0.6, b + 0.3), W(u - 0.05, v + a, c)], 0.011, '#5b3a2a', { seg: 4 });
    g.tube([W(w - 0.97, 0.03, 0.92), W(w - 0.95, 0.4, 1.1), W(w - 0.8, 0.72, 1.02), W(w - 0.55, 0.9, 0.62)], 0.028, MADLO);
    g.tube([W(w - 0.97, 0.05, 0), W(w - 0.97, 0.05, 0.92)], 0.015, TYC, { seg: 4 });
    g.tube([W(w - 0.9, 0.42, 0.34), W(w - 0.93, 0.44, 1.09)], 0.013, TYC, { seg: 4 });
    if (!S.dira.length)
      for (let i = 0; i < 9; i++) {
        const a = (i * 0.37) % 1;
        kus(
          w - 0.95 + a * 0.7,
          w - 0.72 + a * 0.7,
          0.62 + ((i * 0.53) % 0.34),
          0.78 + ((i * 0.53) % 0.34),
          0,
          0.06 + ((i * 7) % 5) * 0.03,
          '#6d6a60'
        );
      }
  }
}

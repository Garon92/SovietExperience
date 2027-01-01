// Dům zezadu. Shora je vidět jen líc a jeden štít, zadní strany jsou holé plochy kvůli stínům. Kdo se dívá vlastníma očima, obejde dům dokola:
// zadní průčelí proto nakreslí stejný stavitel jako líc, jen z domu otočeného o půl kruhu. Staví se až ve chvíli, kdy je potřeba.
import * as THREE from 'three';
import type { Bld, Skorapka, Win } from './panelak';
import type { Tpl } from './plan';
import { zadekBydleni, BYDLENI } from './domy-bydleni';
import { zadekVerejne, VEREJNE } from './domy-verejne';
import { GB } from '../render/geo';
import { zadVeze } from './moskva-vez';

/** Okno na kterékoliv straně domu: 0 = na jih, 1 = na východ, 2 = na sever, 3 = na západ. */
export type OknoZ = Omit<Win, 'n'> & { n: 0 | 1 | 2 | 3 };
export interface Zada {
  /** zadní stěny v osách domu */ g: THREE.BufferGeometry;
  wins: OknoZ[];
  /** dům bez holých ploch, které shora nahrazovaly zadní stěny */ bez: THREE.BufferAttribute;
  /** jen ty holé plochy: dál vrhají stín */ stin: THREE.BufferAttribute;
}
/** Půdorys otočený o půl kruhu. Zadní strana nemá vchod: schodiště se v krajní řadě tváří jako sklad. */
const otoc = (t: Tpl): Tpl => {
  const rows = t.rows.map(r => [...r].reverse().join('')).reverse();
  rows[rows.length - 1] = [...rows[rows.length - 1]].map(c => (t.map[c] === 'schody' ? '~' : c)).join('');
  // stavitelé si místnost u vchodu hledají, i když se zezadu žádné dveře nekreslí
  return { ...t, rows, map: { ...t.map, '~': 'sklad' }, osa: rows[0].length / 2 + 0.01 };
};
const zpet = <T>(a: T[] | undefined) => a && [...a].reverse();
/** Tentýž dům z druhé strany. */
export const druhaStrana = (b: Bld): Bld => ({
  ...b,
  name: undefined,
  osud: null,
  tpl: zpet(b.tpl)!.map(otoc),
  patra: zpet(b.patra)?.map(p => p.map(otoc)),
  top: zpet(b.top),
  stav: b.stav && {
    k: zpet(b.stav.k)!,
    byt: Object.fromEntries(
      Object.entries(b.stav.byt).map(([k, v]) => [[b.tpl.length - 1 - +k.split('/')[0], ...k.split('/').slice(1)].join('/'), v])
    )
  }
});
export function zada(b: Bld, zima: boolean, dum: THREE.BufferGeometry): Zada | null {
  const bydli = !!(b.styl && BYDLENI[b.kind]);
  // věž má holé zdi dokola už sama: přidají se na ně jen okna a pilastry
  if (b.vez != null) {
    const I = new Uint32Array(dum.attributes.position.count).map((_, i) => i);
    return { g: zadVeze(b).build(), wins: [], bez: new THREE.BufferAttribute(I, 1), stin: new THREE.BufferAttribute(new Uint32Array(0), 1) };
  }
  if (!bydli && !(b.styl && VEREJNE[b.kind])) return null;
  const { L, D } = b,
    P = dum.attributes.position.array as Float32Array,
    N = dum.attributes.normal.array as Float32Array,
    C = dum.attributes.color.array as Float32Array,
    n = P.length / 9,
    y0 = b.y0 ?? 0,
    // štít, který shora není vidět
    xs = b.dir ? L : 0,
    sx = b.dir ? 1 : -1,
    bez: number[] = [],
    stin: number[] = [],
    barva = [0, 0, 0],
    stit = [0, 0, 0, 0];
  let H = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 9,
      v = [0, 3, 6],
      zad = v.every(k => Math.abs(P[o + k + 2]) < 0.004) && N[o + 2] < -0.3,
      bok = v.every(k => Math.abs(P[o + k] - xs) < 0.004) && N[o] * sx > 0.3;
    (zad || bok ? stin : bez).push(i * 3, i * 3 + 1, i * 3 + 2);
    if (zad) {
      for (const k of v) for (let q = 0; q < 3; q++) barva[q] += C[o + k + q];
      for (const k of v) H = Math.max(H, P[o + k + 1]);
    }
    // jakou barvu má štít nad římsou, který vidět je
    const yy = (P[o + 1] + P[o + 4] + P[o + 7]) / 3;
    if (yy > b.floors * 2.8 + y0 + 0.5 && Math.abs((P[o] + P[o + 3] + P[o + 6]) / 3 - (b.dir ? 0 : L)) < 0.4 && Math.abs(N[o]) > 0.85) {
      for (let q = 0; q < 3; q++) stit[q] += C[o + q];
      stit[3]++;
    }
  }
  if (!stin.length || !H) return null;
  const kolik = (stin.length / 3) * 3,
    c = new THREE.Color(),
    hex = (r: number, g: number, bb: number) => '#' + c.setRGB(Math.min(1, r), Math.min(1, g), Math.min(1, bb)).getHexString(),
    cz = hex((barva[0] / kolik) * 1.3, (barva[1] / kolik) * 1.3, (barva[2] / kolik) * 1.3),
    cs = stit[3] ? hex(stit[0] / stit[3], stit[1] / stit[3], stit[2] / stit[3]) : cz,
    b2 = druhaStrana(b),
    S = bydli ? zadekBydleni(b2, zima, cz, H - y0) : zadekVerejne(b2, zima);
  if (!S) return null;
  const A = S.g.build(),
    od = ((S as Skorapka & { od?: number }).od ?? 0) * 3,
    G = new THREE.BufferGeometry(),
    T = doStrechy(b, P, N, H, xs, sx, cs).build();
  for (const [k, s] of [
    ['position', 3],
    ['normal', 3],
    ['color', 3],
    ['emi', 1]
  ] as const) {
    const a = (A.attributes[k].array as Float32Array).subarray((od / 3) * s),
      t = T.attributes[k].array as Float32Array,
      q = new Float32Array(a.length + t.length);
    q.set(a);
    // otočení o půl kruhu kolem středu domu
    if (k === 'position') for (let i = 0; i < a.length; i += 3) ((q[i] = L - a[i]), (q[i + 2] = D - a[i + 2]));
    if (k === 'normal') for (let i = 0; i < a.length; i += 3) ((q[i] = -a[i]), (q[i + 2] = -a[i + 2]));
    q.set(t, a.length);
    G.setAttribute(k, new THREE.BufferAttribute(q, s));
  }
  G.computeBoundingSphere();
  const [w, h] = b.dir ? [D, L] : [L, D],
    wins = S.wins.map(q => ({ ...q, sec: b.tpl.length - 1 - q.sec, x: 2 * b.x + w - q.x, z: 2 * b.z + h - q.z, n: (q.n + 2) as OknoZ['n'] }));
  const I = (a: number[]) => new THREE.BufferAttribute(new Uint32Array(a), 1);
  return { g: G, wins, bez: I(bez), stin: I(stin) };
}
/** Zeď od římsy až ke střeše: jaký má střecha na kraji obrys, takový má štít. */
function doStrechy(b: Bld, P: Float32Array, N: Float32Array, H: number, xs: number, sx: number, c: string): GB {
  const g = new GB(b.seed),
    { L, D } = b,
    top = b.top ?? b.tpl.map(() => b.floors),
    U = b.tpl.map((_, i) => b.tpl.slice(0, i).reduce((a, t) => a + t.rows[0].length, 0)),
    cela = (x: number) => top[Math.max(0, U.filter(u => u <= x).length - 1)] === b.floors,
    vrch = (x: number, z: number) => {
      let y = H;
      for (let o = 0; o < P.length; o += 9) {
        if (N[o + 1] < 0.15) continue;
        if (Math.max(P[o + 1], P[o + 4], P[o + 7]) < y) continue;
        const [ax, az, bx, bz, cx, cz] = [P[o], P[o + 2], P[o + 3], P[o + 5], P[o + 6], P[o + 8]],
          d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(d) < 1e-6) continue;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d,
          v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
        if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
        y = Math.max(y, u * P[o + 1] + v * P[o + 4] + (1 - u - v) * P[o + 7]);
      }
      return y;
    },
    plocha = (m: number, bod: (t: number, y: number) => [number, number, number], y: (t: number) => number, delka: number, dal: boolean) => {
      const Y = Array.from({ length: m + 1 }, (_, i) => y(Math.min(delka - 0.12, Math.max(0.12, (delka * i) / m))) - 0.1);
      if (Math.max(...Y) < H + 0.25) return;
      for (let i = 0; i < m; i++) {
        const [a, e] = [(delka * i) / m, (delka * (i + 1)) / m],
          [p, q] = [Math.max(H, Y[i]), Math.max(H, Y[i + 1])];
        if (p <= H && q <= H) continue;
        // prkna na svislo, každé trochu jiné
        const s = 0.9 + 0.14 * (((i * 7919) % 13) / 13),
          B = [bod(a, H), bod(e, H), bod(e, q), bod(a, p)];
        if (!dal) B.reverse();
        g.quad(B[0], B[1], B[2], B[3], c, { j: 0.05 }, [s, s, s, s]);
      }
    };
  const n1 = Math.max(8, Math.min(40, Math.round(D / 0.3))),
    n2 = Math.max(8, Math.min(40, Math.round(L / 0.5)));
  if (cela(Math.min(L - 0.1, xs)))
    plocha(
      n1,
      (t, y) => [xs, y, t],
      t => vrch(xs - sx * 0.2, t),
      D,
      sx < 0
    );
  plocha(
    n2,
    (t, y) => [t, y, 0],
    t => (cela(t) ? vrch(t, 0.2) : H),
    L,
    false
  );
  return g;
}

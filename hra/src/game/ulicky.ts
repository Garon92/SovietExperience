// Uličky mezi dvory: když má hráč vchody daleko od sebe, vede mezi jejich dvory pruh, po kterém jde natáhnout dráty, pásy i potrubí.
// Bez něj by druhý dvůr zůstal bez proudu napořád: drát má dosah pár metrů a na cizí zem se sloup postavit nesmí.
import type { City } from '../core/state';
import type { P2 } from '../world/level';
import { podLedem, type Estate } from '../world/estate';
import { obrysyDomu } from '../world/pridane';
import { PROPS, propBox } from '../world/props';
import { naKolejich } from '../world/trat-mesta';

/** O kolik políček na každou stranu od středu ulička sahá. */
const SIRKA = 3,
  /** přes koleje, potok nebo garáž drát přelétne. Nejvýš tolik políček od volné země: šest jich je vcelku 7 m, osm už by na dosah drátu nestačilo */ PRES = 3,
  /** políčko přeletu stojí víc než volné: vede se tudy, jen když to jinudy nejde */ PRELET = 9,
  klic = (x: number, z: number) => z * 1000 + x;
const mapy = new WeakMap<Estate, { domu: number; C: Uint8Array }>();
/** Kudy se dá vést ulička a za kolik: 0 = nijak. Počítá se jen s tím, co ve městě stojí odjakživa, aby se cesta časem nehýbala. */
function cena(E: Estate): Uint8Array {
  const m = mapy.get(E);
  if (m?.domu === E.blds.length) return m.C;
  const { w: W, h: H } = E,
    zavreno = new Uint8Array(W * H),
    plno = (x0: number, z0: number, x1: number, z1: number) => {
      for (let z = Math.max(0, Math.floor(z0)); z < Math.min(H, z1); z++)
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x++) zavreno[z * W + x] = 1;
    };
  for (const q of obrysyDomu(E)) plno(...q);
  for (const p of E.props.slice(0, E.stale ?? E.props.length))
    if (PROPS[p.k].solid) {
      const q = propBox(p);
      plno(q.x, q.z, q.x + q.w, q.z + q.h);
    }
  for (const q of E.heaps) plno(q.x, q.z, q.x + 3, q.z + 3);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (naKolejich(E, x, z) || podLedem(E, x, z)) zavreno[z * W + x] = 1;
  const dal = (od: number): Uint8Array => {
      // vzdálenost od nejbližšího políčka s hodnotou `od`, nejvýš PRES + 1
      const D = new Uint8Array(W * H).fill(PRES + 1);
      let R: number[] = [];
      for (let i = 0; i < D.length; i++) if (zavreno[i] === od) ((D[i] = 0), R.push(i));
      for (let d = 1; d <= PRES; d++) {
        const N: number[] = [];
        for (const i of R)
          for (const [dx, dz] of SMERY) {
            const x = (i % W) + dx,
              z = Math.floor(i / W) + dz;
            if (x >= 0 && z >= 0 && x < W && z < H && D[z * W + x] > d) ((D[z * W + x] = d), N.push(z * W + x));
          }
        R = N;
      }
      return D;
    },
    kVolnu = dal(0),
    keZdi = dal(1),
    C = new Uint8Array(W * H);
  for (let z = 1; z < H - 1; z++)
    for (let x = 1; x < W - 1; x++) {
      const i = z * W + x;
      // středem volna se vede nejlíp, podél zdi hůř a přes překážku jen když to jinudy nejde
      C[i] = !zavreno[i] ? (keZdi[i] > 2 ? 2 : 3) : kVolnu[i] <= PRES ? PRELET : 0;
    }
  mapy.set(E, { domu: E.blds.length, C });
  return C;
}
const SMERY = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
];
/** Souvislé kusy plochy, po kterých se dá vést drát. Přes překážku jen tam, kde je i za ní volná země, na které smí stát sloup. */
function ostrovy(Z: Uint8Array, C: Uint8Array, W: number): { L: Int32Array; n: number[] } {
  const L = new Int32Array(Z.length),
    jde = new Uint8Array(Z.length),
    n = [0];
  let R0: number[] = [];
  for (let i = 0; i < Z.length; i++) if (Z[i] && C[i] && C[i] < PRELET) ((jde[i] = 1), R0.push(i));
  for (let d = 0; d < PRES; d++) {
    const N: number[] = [];
    for (const i of R0)
      for (const [dx, dz] of SMERY) {
        const j = i + dx + dz * W;
        if (Z[j] && C[j] && !jde[j]) ((jde[j] = 1), N.push(j));
      }
    R0 = N;
  }
  for (let s = 0; s < Z.length; s++) {
    if (!jde[s] || L[s]) continue;
    const c = n.length,
      R = [s];
    L[s] = c;
    for (let j = 0; j < R.length; j++)
      for (const [dx, dz] of SMERY) {
        // okraj mapy má cenu nula, přes něj se nepřeteče
        const i = R[j] + dx + dz * W;
        if (jde[i] && !L[i]) ((L[i] = c), R.push(i));
      }
    n.push(R.length);
  }
  return { L, n };
}
/** Nejlevnější cesta z ostrova `od` na kterýkoliv z `kam`. */
function cesta(C: Uint8Array, L: Int32Array, W: number, od: number, kam: Set<number>): number[] | null {
  const D = new Int32Array(C.length).fill(1e9),
    z = new Int32Array(C.length).fill(-1),
    K: number[][] = [[]];
  for (let i = 0; i < L.length; i++) if (L[i] === od) ((D[i] = 0), K[0].push(i));
  for (let d = 0; d < K.length; d++)
    for (const i of K[d] || []) {
      if (D[i] !== d) continue;
      if (kam.has(L[i])) {
        const p = [];
        for (let q = i; q >= 0; q = z[q]) p.push(q);
        return p.reverse();
      }
      for (const [dx, dz] of SMERY) {
        const j = i + dx + dz * W,
          v = d + C[j];
        if (C[j] && v < D[j]) ((D[j] = v), (z[j] = i), (K[v] ||= []).push(j));
      }
    }
  return null;
}
/** Doplní do stavební plochy `Z` uličky, aby se od domova dalo dojít drátem ke každému vchodu. `dvere[0]` je domov. */
export function propojDvory(c: City, E: Estate, Z: Uint8Array, dvere: P2[]) {
  const W = E.w,
    bylo = c.ulicky || [];
  delete c.ulicky;
  if (dvere.length < 2) return;
  const C = cena(E),
    hotove: number[][] = [],
    naMape = (k: number) => Math.floor(k / 1000) * W + (k % 1000),
    poloz = (p: number[]) => {
      for (const k of p)
        for (let b = -SIRKA; b <= SIRKA; b++)
          for (let a = -SIRKA; a <= SIRKA; a++) {
            const x = (k % 1000) + a,
              z = Math.floor(k / 1000) + b;
            if (Math.hypot(a, b) < SIRKA + 0.5 && x > 0 && z > 0 && x < W - 1 && z < E.h - 1 && C[z * W + x]) Z[z * W + x] = 1;
          }
      hotove.push(p);
    };
  // ulička, která už jednou vznikla, zůstane na svém: stojí na ní hráčovy sloupy. Zmizí, až když jeden konec není jeho
  for (const p of bylo) if (p.every(k => C[naMape(k)]) && Z[naMape(p[0])] && Z[naMape(p[p.length - 1])]) poloz(p);
  for (let krok = 0; krok < dvere.length; krok++) {
    const { L, n } = ostrovy(Z, C, W),
      kusy = dvere.map(([ox, oz]) => {
        let v = 0;
        for (let z = Math.max(1, oz - 8); z < Math.min(E.h - 1, oz + 9); z++)
          for (let x = Math.max(1, ox - 8); x < Math.min(W - 1, ox + 9); x++) if (n[L[z * W + x]] > n[v]) v = L[z * W + x];
        return v;
      }),
      jine = new Set(kusy.filter(v => v && v !== kusy[0])),
      p = kusy[0] && jine.size ? cesta(C, L, W, kusy[0], jine) : null;
    if (!p) break;
    poloz(p.map(i => klic(i % W, Math.floor(i / W))));
  }
  if (hotove.length) c.ulicky = hotove;
}

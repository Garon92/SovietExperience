// Průběh jízdy: kde na trati vlak po kolika minutách je. Rozbitý úsek, most i došlé uhlí ho zdrží tam, kde doopravdy jsou, ne po celé cestě.
import { clamp } from './rng';
import type { JizdaV } from './state';

/** Body [minut od výjezdu, podíl kilometrů]. Obojí roste; když vlak na místě stojí, má tam body dva. */
export type Prubeh = [number, number][];
const zaokr = (k: number) => Math.round(k * 1e9) / 1e9;

/**
 * Složí průběh celé cesty.
 * `K` = podíly kilometrů, na kterých úseky začínají a končí (první 0, poslední 1), `D` = kolik dní který úsek trvá,
 * `Z` = zdržení na jednom místě (podíl, dní), `sucho` = odkud dojde palivo a kolik dní sbírání dřeva do cíle přidá.
 */
export function slozPrubeh(K: number[], D: number[], Z: [number, number][] = [], sucho?: [number, number]): Prubeh {
  K = K.map(zaokr);
  Z = Z.map(([k, d]) => [zaokr(k), d]);
  const s = sucho && zaokr(sucho[0]),
    B = [...new Set([...K, ...Z.map(q => q[0]), ...(s != null ? [s] : [])])].filter(k => k >= 0 && k <= 1).sort((a, b) => a - b),
    cas = (k: number, vc: boolean) => {
      let d = 0;
      for (let i = 1; i < K.length; i++) if (k > K[i - 1]) d += D[i - 1] * clamp((k - K[i - 1]) / Math.max(1e-9, K[i] - K[i - 1]), 0, 1);
      for (const [z, q] of Z) if (z < k || (vc && z === k)) d += q;
      if (s != null && k > s) d += (sucho![1] * (k - s)) / Math.max(1e-9, 1 - s);
      return d * 1440;
    },
    o: Prubeh = [];
  for (const k of B) {
    o.push([cas(k, false), k]);
    const t = cas(k, true);
    if (t > o.at(-1)![0]) o.push([t, k]);
  }
  return o;
}
const ROVNE: Prubeh = [
  [0, 0],
  [1, 1]
];
const prub = (j: Pick<JizdaV, 'prub'>): Prubeh => (j.prub && j.prub.length > 1 && j.prub.at(-1)![0] > 0 ? j.prub : ROVNE);
/** Kolik minut průběhu odpovídá podílu kilometrů; `konec` = až po zdržení na tom místě. */
function casNa(P: Prubeh, k: number, konec = false): number {
  let t = 0;
  for (let i = 1; i < P.length; i++) {
    const [ta, ka] = P[i - 1],
      [tb, kb] = P[i];
    if (kb < k - 1e-7) t = tb;
    else if (kb <= k + 1e-7) {
      t = tb;
      if (!konec) break;
    } else {
      if (ka < k - 1e-7) t = ta + ((tb - ta) * (k - ka)) / (kb - ka);
      break;
    }
  }
  return t;
}
/** Jak velkou část jízdy má vlak za sebou podle hodin, 0 až 1. Podle toho přicházejí příhody i příjezd. */
export const casJizdy = (j: JizdaV, t: number) => clamp((t - j.t0) / Math.max(1, j.t1 - j.t0), 0, 1);
/** Kde na trati v tom čase je: 0 na začátku, 1 v cíli, podle ujetých kilometrů. */
export function mistoJizdy(j: JizdaV, t: number): number {
  const P = prub(j),
    m = casJizdy(j, t) * P.at(-1)![0];
  for (let i = 1; i < P.length; i++) {
    const [ta, ka] = P[i - 1],
      [tb, kb] = P[i];
    if (m <= tb) return tb > ta ? ka + ((kb - ka) * (m - ta)) / (tb - ta) : kb;
  }
  return 1;
}
/** Nejkratší jízda: rozjet se a zastavit chvíli trvá, i když je to za rohem. */
export const NEJKRATSI = 0.05 * 1440;
/** Spravovaný úsek, ve kterém se zastaví: podíly, kde začíná a končí, a kolik minut práce na něm je. */
export type Rozdelany = [od: number, po: number, min: number];
/**
 * Kolik minut od výjezdu trvá dojet na podíl `k` a zastavit tam. Práce na úseku, ve kterém to místo leží, se dodělá celá,
 * stejně jako kdyby tam vlak měl namířeno od začátku.
 */
export function minutNa(j: JizdaV, k: number, u?: Rozdelany): number {
  const P = prub(j),
    cela = j.t1 - j.t0,
    f = cela / P.at(-1)![0];
  return Math.max(Math.min(cela, NEJKRATSI), (casNa(P, k, true) + navic(k, u)) * f);
}
const navic = (k: number, u?: Rozdelany) => (u && k < u[1] - 1e-7 ? u[2] * (1 - clamp((k - u[0]) / Math.max(1e-9, u[1] - u[0]), 0, 1)) : 0);
/** Průběh jízdy, která skončí už na podílu `k`: co má vlak za sebou, zůstane, jak bylo, a stojí se tam, kde by se stálo. */
export function zkratPrubeh(j: JizdaV, k: number, t: number, u?: Rozdelany): Prubeh {
  const P = prub(j),
    f = (j.t1 - j.t0) / P.at(-1)![0],
    tu = mistoJizdy(j, t),
    ted = t - j.t0,
    cil = minutNa(j, k, u),
    // práce navíc se rozloží na zbytek rozdělaného úseku; co chybí do nejkratší jízdy, na celý zbytek cesty
    od = Math.max(tu, u && navic(k, u) ? u[0] : tu),
    chybi = cil - casNa(P, k, true) * f,
    o: Prubeh = P.filter(([m, x]) => m * f < ted && x <= tu + 1e-7).map(([m, x]) => [m * f, x]);
  o.push([ted, tu]);
  for (const [m, x] of P) if (m * f > ted && x < k - 1e-7) o.push([m * f + (x > od ? (chybi * (x - od)) / Math.max(1e-9, k - od) : 0), x]);
  if (od > tu && !o.some(q => Math.abs(q[1] - od) < 1e-7)) o.push([casNa(P, od, true) * f, od]);
  const mosty = casNa(P, k, true) * f - casNa(P, k, false) * f;
  if (mosty > 0.5) o.push([Math.max(ted, cil - mosty), k]);
  o.push([Math.max(ted + 1, cil), k]);
  return o.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([m, x]) => [m, Math.min(1, x / k)]);
}
/** Průběh původní cesty, když se vlak rozmyslel a jede dál: je na podílu `k` a do cíle mu to vyjde, jak mělo. */
export function vratPrubeh(j: JizdaV, k: number, t: number): Prubeh {
  const P = prub(j),
    ted = t - j.t0,
    cela = j.t1 - j.t0,
    kk = casNa(P, k),
    f = (cela - ted) / Math.max(1e-6, P.at(-1)![0] - kk);
  return [[0, 0], [ted, k], ...P.filter(([m, x]) => m > kk && x >= k - 1e-7).map(([m, x]): [number, number] => [ted + (m - kk) * f, Math.max(k, x)])];
}

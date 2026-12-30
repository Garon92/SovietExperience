// Kde v přístavu kotví lodě: u mola kolmo na břeh, přídí na vodu. Molo se staví až po všem ostatním, takže městu nic nepřehází.
import { DEF_AUTA } from './auta3d';
import type { Estate } from './estate';
import type { P2 } from './level';
import { propBox } from './props';
import { pridej } from './pridane';
export interface Kotviste {
  /** kudy se na molo vchází: poslední dlaždice souše */ p: P2;
  /** místa po stranách mola: střed trupu, u břehu záď */ stani: { x: number; z: number; ry: number }[];
}
/** Molo: šířka a kolik dílů po osmi metrech vede od břehu. */
const M = 3,
  DILY = 2;
type Q4 = [number, number, number, number];
/** Postaví ve městě u vody molo a řekne, kde se u něj kotví. Na úzké řece se loď přiváže podél břehu. */
export function postavMolo(E: Estate): Kotviste | null {
  const L = E.lvl,
    { w: DL, d: SI } = DEF_AUTA.lod,
    od = E.start;
  if (!od || !E.voda?.length) return null;
  const D = L.dosah(Math.round(od[0]), Math.round(od[1])),
    P = E.spots.filter(s => s.t === 'pristav').sort((a, b) => b.z - a.z)[0],
    cil = P ? P.x : (E.spots.find(s => s.t === 'nadrazi')?.x ?? od[0]),
    veci = E.props.filter(p => !p.off).map(p => propBox(p)),
    /** nestojí tam nic, co už k městu patří */ cisto = (x0: number, z0: number, x1: number, z1: number) =>
      !veci.some(q => q.x < x1 && q.x + q.w > x0 && q.z < z1 && q.z + q.h > z0),
    S: S0 = { L, D, DL, SI, cil, cisto },
    plocha = (q: Q4) => (q[2] - q[0]) * (q[3] - q[1]);
  for (const V of [...E.voda].sort((a, b) => plocha(b) - plocha(a))) {
    const k = V[3] - V[1] > DL && V[2] - V[0] > 40 ? uMola(E, V, S) : V[3] - V[1] > SI + 1 && V[2] - V[0] > DL + 4 ? podelBrehu(V, S) : null;
    if (k) return k;
  }
  return null;
}
/**
 * Kanál v ledu: odtud se pluje celou zimu, takže u mola a kolem lodí zůstává pruh volné vody. V moři míří rovnou ven,
 * v řece vede podél břehu na obě strany, i pod mosty. Chodit se po něm nedá.
 */
export function prorazKanal(E: Estate) {
  const K = E.kot,
    { w: DL, d: SI } = DEF_AUTA.lod;
  if (!K || !E.led || !E.voda) return;
  const B = K.stani.map(s => {
      const [a, b] = Math.abs(Math.sin(s.ry)) > 0.5 ? [SI, DL] : [DL, SI];
      return [s.x - a / 2, s.z - b / 2, s.x + a / 2, s.z + b / 2] as Q4;
    }),
    q: Q4 = [Math.min(...B.map(b => b[0])), Math.min(...B.map(b => b[1])), Math.max(...B.map(b => b[2])), Math.max(...B.map(b => b[3]))],
    X = (q[0] + q[2]) / 2,
    Z = (q[1] + q[3]) / 2,
    V = E.voda.find(v => X > v[0] && X < v[2] && Z > v[1] && Z < v[3]);
  if (!V) return;
  E.kanal =
    V[3] >= E.h - 1
      ? [[q[0] - 4, V[1], q[2] + 4, V[3]]]
      : E.voda
          .filter(v => Math.abs(v[1] - V[1]) < 2 && Math.abs(v[3] - V[3]) < 2)
          .map(v => [v[0], Math.max(V[1], q[1] - 2), v[2], Math.min(V[3], q[3] + 2)] as Q4);
  const L = E.lvl,
    molo = E.props.filter(p => !p.off && (p.k as string) === 'molo').map(p => propBox(p));
  for (const [a, b, c, d] of E.kanal)
    for (let z = Math.floor(b); z < d; z++)
      for (let x = Math.floor(a); x < c; x++)
        if (L.in(x, z) && !molo.some(m => x >= m.x && x < m.x + m.w && z >= m.z && z < m.z + m.h)) L.solid[L.i(x, z)] = L.low[L.i(x, z)] = 1;
}
interface S0 {
  L: Estate['lvl'];
  /** kam se dá dojít */ D: Uint8Array;
  DL: number;
  SI: number;
  cil: number;
  cisto: (x0: number, z0: number, x1: number, z1: number) => boolean;
}
/** Úzká řeka: loď leží u bližšího břehu, bokem k tomu, kdo na něm stojí. */
function podelBrehu(V: Q4, { L, D, DL, SI, cil, cisto }: S0): Kotviste | null {
  const Z = Math.floor(V[3]);
  let naj = -1;
  for (let x = Math.ceil(V[0]) + 1; x + DL < Math.min(V[2], L.w - 4); x++) {
    if (x < 4 || !cisto(x, Z - SI, x + DL, Z)) continue;
    let ok = true;
    for (let i = 4; i < DL - 4 && ok; i++) ok = !!D[L.i(x + i, Z)];
    if (ok && (naj < 0 || Math.abs(x - cil) < Math.abs(naj - cil))) naj = x;
  }
  return naj < 0 ? null : { p: [naj + DL / 2, Z], stani: [{ x: naj + DL / 2, z: Z - SI / 2, ry: 0 }] };
}
/** Moře a velká řeka: molo kolmo od břehu, loď vedle něj zádí k městu. */
function uMola(E: Estate, V: Q4, { L, D, DL, SI, cil, cisto }: S0): Kotviste | null {
  const Z = Math.ceil(V[1]),
    ok = (x: number) => {
      if (x < 5 || x + M > L.w - 5) return false;
      for (let i = 0; i < M; i++) if (!D[L.i(x + i, Z - 1)] || !D[L.i(x + i, Z - 2)]) return false;
      return cisto(x, Z - 1, x + M, Z + DILY * 8);
    },
    trup = (x: number) => x >= 4 && x + SI <= L.w - 4 && cisto(x - 0.5, Z, x + SI + 0.5, Z + DL + 0.5);
  let naj: { x: number; n: number; d: number } | null = null;
  for (let x = 5; x < L.w - 8; x++) {
    if (!ok(x)) continue;
    const n = +trup(x - SI) + +trup(x + M),
      d = Math.abs(x - cil) - (n === 2 ? 25 : 0);
    if (n && (!naj || d < naj.d)) naj = { x, n, d };
  }
  if (!naj) return null;
  const { x } = naj;
  for (let i = 0; i < DILY; i++) {
    pridej(E, 'molo', x + M / 2, Z + 3 + i * 8);
    for (let b = Z - 1 + i * 8; b < Z + 7 + i * 8; b++) for (let a = x; a < x + M; a++) if (L.in(a, b)) L.solid[L.i(a, b)] = L.low[L.i(a, b)] = 0;
  }
  return {
    p: [x + 1, Z - 1],
    // vlevo je loď z mola líp vidět, druhá se přiváže z druhé strany
    stani: [x - SI, x + M].filter(trup).map(a => ({ x: a + SI / 2, z: Z + DL / 2, ry: -Math.PI / 2 }))
  };
}

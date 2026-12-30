// Kde na domě opravdu visí balkony. Zapisuje to ten, kdo dům kreslí, a čte ten, kdo po nich leze.
import type { Bld } from './panelak';
/** strana domu, odkud a kam podél zdi */
type Kus = [number, number, number];
const B = new WeakMap<Bld, Map<string, Kus[]>>();
const klic = (s: number, f: number, byt: number) => s + '/' + f + '/' + byt;
export function pisBalkon(b: Bld, s: number, f: number, byt: number, kus: Kus) {
  let M = B.get(b);
  if (!M) B.set(b, (M = new Map()));
  const k = klic(s, f, byt),
    L = M.get(k) || [];
  if (!L.some(q => q[0] === kus[0] && Math.abs(q[1] - kus[1]) < 0.1)) L.push(kus);
  M.set(k, L);
}
/** Dá se z balkonu jednoho bytu přelézt na balkon druhého? */
export const zBalkonuNaBalkon = (b: Bld, s: number, f: number, od: number, kam: number) =>
  (B.get(b)?.get(klic(s, f, od)) || []).some(p =>
    (B.get(b)!.get(klic(s, f, kam)) || []).some(q => p[0] === q[0] && Math.max(p[1], q[1]) - Math.min(p[2], q[2]) < 3.5)
  );

// Deník: co se stalo a stojí za zapamatování. Krátké řádky, nejvýš sto posledních.
import { S } from '../core/state';
export function zapis(ic: string, t: string) {
  const L = (S.denik ||= []);
  if (L.length && L[L.length - 1][2] === t) return;
  L.push([Math.round(S.t), ic, t]);
  if (L.length > 100) L.splice(0, L.length - 100);
}

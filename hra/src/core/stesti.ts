// Hod kostkou s pamětí: smůla se počítá a kdo má štěstí, smí to zkusit znovu. Šance je vždycky vidět předem.
import { S, dnes, pouzij, stranka } from './state';
import { R } from './rng';
export interface Hod {
  ok: boolean;
  /** zachránilo to štěstí */ znovu?: boolean;
}
/** Kolik hodů navíc hráč ještě dnes má. */
export const zbyva = () => (S.a.ste >= 6 ? 1 : 0) + (S.a.ste >= 8 ? 1 : 0) + (stranka('kostky') ? 1 : 0) - dnes('znovu');
/** Kdo to nemá jisté, má nejvýš tolik: víc ukazovat by byl slib, který kostka nedrží. */
export const STROP = 97;
/** p = šance v %, klic = co se zkouší (třikrát nic, počtvrté to jde líp). */
export function hod(p: number, klic = ''): Hod {
  const M = (S.smula ||= {}),
    k = klic ? M[klic] || 0 : 0,
    q = p >= 100 ? 100 : Math.min(STROP, p + Math.max(0, k - 1) * 9),
    zkus = () => R() * 100 < q;
  let ok = p > 0 && zkus(),
    znovu = false;
  if (!ok && p > 3 && S.a.ste >= 10 && !dnes('jiste')) {
    pouzij('jiste');
    ok = znovu = true;
  } else if (!ok && p > 3 && zbyva() > 0) {
    pouzij('znovu');
    ok = zkus();
    znovu = ok;
  }
  if (klic) {
    if (ok) delete M[klic];
    else M[klic] = k + 1;
  }
  return { ok, znovu };
}

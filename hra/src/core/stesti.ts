// Hod kostkou s pamětí: smůla se počítá a kdo má štěstí, tomu se nezdar jednou za den povede napodruhé. Šance je vždycky vidět předem.
import { S, dnes, pouzij, stranka } from './state';
import { R } from './rng';
export interface Hod {
  ok: boolean;
  /** zachránilo to štěstí */ znovu?: boolean;
}
/** Kolikrát za den štěstí zachrání, co nevyšlo; bez jistoty, tu má až Štěstí 10. */
export const pokusu = () => (S.a.ste >= 6 ? 1 : 0) + (S.a.ste >= 8 ? 1 : 0) + (stranka('kostky') ? 1 : 0);
/** Kolikrát to ještě dnes jde. */
export const zbyva = () => Math.max(0, pokusu() - dnes('znovu'));
/** Štěstí pomohlo: hráč to musí vidět všude stejně, ne jen u zámku. Nastaví rozhraní. */
export const stesti = { rekni: (_jiste: boolean) => {} };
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
    stesti.rekni(true);
  } else if (!ok && p > 3 && zbyva() > 0) {
    // druhý pokus, který nepomohl, se nepočítá: na dnešek zůstává
    ok = znovu = zkus();
    if (ok) {
      pouzij('znovu');
      stesti.rekni(false);
    }
  }
  if (klic) {
    if (ok) delete M[klic];
    else M[klic] = k + 1;
  }
  return { ok, znovu };
}

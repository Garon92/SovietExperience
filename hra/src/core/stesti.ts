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
/** Jistota za Štěstí 10: první nezdar dne se obrátí. */
export const jistota = () => S.a.ste >= 10 && !dnes('jiste');
/** Na kolik to vyjde na první pokus: kdo už několikrát neuspěl, tomu to jde líp. */
const napoprve = (p: number, klic: string) =>
  p >= 100 ? 100 : p <= 0 ? 0 : Math.min(STROP, p + Math.max(0, ((klic && S.smula?.[klic]) || 0) - 1) * 9);
export interface Sance {
  /** na kolik to doopravdy vyjde */ p: number;
  /** z toho na první pokus */ poprve: number;
  /** čím pomůže štěstí */ stesti: '' | 'jiste' | 'znovu';
}
/** Šance, jak ji hráč vidí před volbou: i s druhým pokusem a jistotou, přesně podle toho, co pak udělá kostka. */
export function sance(p: number, klic = ''): Sance {
  const q = napoprve(p, klic),
    s = q >= 100 || p <= 3 ? '' : jistota() ? 'jiste' : zbyva() > 0 ? 'znovu' : '';
  return { p: s === 'jiste' || q >= 100 ? 100 : Math.min(99, Math.round(s ? 100 - (100 - q) ** 2 / 100 : q)), poprve: Math.round(q), stesti: s };
}
/** p = šance v %, klic = co se zkouší (třikrát nic, počtvrté to jde líp). */
export function hod(p: number, klic = ''): Hod {
  const M = (S.smula ||= {}),
    k = klic ? M[klic] || 0 : 0,
    q = napoprve(p, klic),
    zkus = () => R() * 100 < q;
  let ok = p > 0 && zkus(),
    znovu = false;
  if (!ok && p > 3 && jistota()) {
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

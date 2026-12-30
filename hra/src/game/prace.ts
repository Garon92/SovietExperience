// Práce, která trvá: co na ni padne, se odloží stranou, čas uběhne a teprve pak je hotovo.
import type { Hra } from './base';
import type { St } from '../core/state';
import { add, dost, it, vyndejOdkud } from '../core/state';

/** Věci odložené na rozdělanou práci. */
export interface Zaloha {
  /** nic z ní nebylo: každý kus zpátky, kde ležel a jaký byl */ vrat(): void;
  /** je hotovo: co bylo v použité zbrani nabito, zůstane, kde ležela */ spotrebuj(): void;
}
/** Práce, na kterou nic nepadne. */
export const NIC: Zaloha = { vrat() {}, spotrebuj() {} };
/** Víc odložených věcí naráz: vrátí se všechny, nebo žádná. Když jedna chybí, vrátí se hned i ty ostatní. */
export function dohromady(...Z: (Zaloha | null)[]): Zaloha | null {
  const M = Z.filter(z => !!z);
  if (M.length < Z.length) {
    M.forEach(z => z.vrat());
    return null;
  }
  return { vrat: () => M.forEach(z => z.vrat()), spotrebuj: () => M.forEach(z => z.spotrebuj()) };
}
/** Odloží stranou přesně to, co by z těchhle zásob vzalo placení. Když na to není, nesáhne na nic. */
export function stranou(Ls: St[][], c: readonly (readonly [string, number])[]): Zaloha | null {
  if (!dost(Ls, c)) return null;
  const K = c.flatMap(([i, n]) => vyndejOdkud(Ls, i, n));
  return {
    vrat() {
      for (const [L, s] of K.splice(0)) add(L, s);
    },
    spotrebuj() {
      for (const [L, s] of K.splice(0)) {
        const a = it(s).ammo;
        if (a && s.z! > 0) add(L, { i: a, n: s.z! });
      }
    }
  };
}
/**
 * Odpracuje `min` minut. Kdo u toho padl, ten nic nedodělal: všechno se vrátí, a to ještě dřív, než se prohra uloží.
 * Vrátí, jestli je hotovo; výsledek, zkušenosti i to, co se u práce naučil, patří až za ni.
 */
export function odpracuj(G: Hra, min: number, z: Zaloha | null = NIC, o?: Parameters<Hra['pass']>[1]): boolean {
  if (!z) return false;
  if (!(min > 0)) {
    z.spotrebuj();
    return true;
  }
  const pred = G.rozdelano;
  G.rozdelano = () => {
    z.vrat();
    pred?.();
  };
  try {
    G.pass(min, o);
  } finally {
    G.rozdelano = pred;
  }
  if (G.poSmrti()) {
    z.vrat();
    return false;
  }
  z.spotrebuj();
  return true;
}

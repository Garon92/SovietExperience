// Vrak, na který si hráč na dvoře šetří: kolik už čeho má, kdo mu to bere a co si kvůli tomu nechal doma.
import { S, type City } from '../core/state';
import { bezSverenych, type Auto } from './obchod';
import { cenaVraku } from './doprava';
import { domov } from './svet';
import { cil, davek, hotovoD } from './vyzkum';
import { HNOJIVA, vKrabici, type Yard } from './yard';

/** Kolik si z věci jde nechat; u hnojiva i poslední kus, stejně jako ve skleníku. */
export const nechatZ = (i: string) => [0, ...(HNOJIVA.includes(i) ? [1] : []), 5, 10, 20, 30, 50, 100, 200, 500];
/** Vrak, na který se na dvoře šetří. */
export const hlidany = (): Auto | undefined => S.hlid && ((S.auta || []) as Auto[]).find(a => a.id === S.hlid!.a && a.vrak);
/** Opravený nebo odvezený vrak už nic nedrží: co si kvůli němu hráč nechal, to se zase smí brát. */
export function pustHlidany() {
  for (const [m, i, bylo, ted] of S.hlid?.r || []) {
    const M = S.cities[m]?.min;
    // co si hráč mezitím nastavil jinak, to platí
    if (!M || (M[i] || 0) !== ted) continue;
    if (bylo) M[i] = bylo;
    else delete M[i];
  }
  delete S.hlid;
}
/** Hlídat má smysl jen s dvorem, kde se díly vyrobí. */
export const jdeHlidat = () => !!domov() && !!S.cities[domov()]?.yard;
export function hlidej(a: Auto) {
  const byl = S.hlid?.a === a.id;
  pustHlidany();
  if (!byl) S.hlid = { a: a.id };
}
/** Co vrak ještě chce: věc, kolik jí hráč má po ruce a kolik je potřeba. */
export const dilyCile = (a: Auto): { i: string; ma: number; n: number }[] =>
  cenaVraku(a).map(([i, n]) => ({ i, ma: Math.min(n, bezSverenych(i)), n }));
/** Kdo na dvoře tu věc bere: stroj a kolikrát tam je. */
export function kdoBere(Y: Yard, i: string): [string, number][] {
  const M = new Map<string, number>();
  for (const m of Y.y.m) if (m.hp > 0 && Y.rec(m)?.in.some(q => q[0] === i)) M.set(m.k, (M.get(m.k) || 0) + 1);
  return [...M].sort((a, b) => b[1] - a[1]);
}
/** Kolik krabiček by si měl hráč nechat, aby na vrak zbylo. */
export const nechatNa = (i: string, n: number) => nechatZ(i).find(x => x * vKrabici(i) >= n) ?? 500;
/** Nechá doma tolik, kolik vrak chce. Dřívější nastavení se vrátí, až bude hotový. */
export function nechNa(c: City, i: string, n: number) {
  const M = (c.min ||= {}),
    kolik = nechatNa(i, n);
  if (!S.hlid || (M[i] || 0) >= kolik) return;
  const r = (S.hlid.r ||= []),
    z = r.find(x => x[0] === c.id && x[1] === i);
  if (z) z[3] = kolik;
  else r.push([c.id, i, M[i] || 0, kolik]);
  M[i] = kolik;
}
/** Co se právě zkoumá a kolik dávek výkresů na to už padlo. */
export function vyzkumTed(): { id: string; cs: string; ma: number; n: number } | null {
  const u = cil();
  return u ? { id: u.id, cs: u.cs, ma: Math.min(davek(u), hotovoD(u)), n: davek(u) } : null;
}

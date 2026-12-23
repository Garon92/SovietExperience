// Vývoj postavy: dovednosti rostou používáním, na 25, 50, 75 a 100 se vybírá schopnost, na 50 se nabídne cesta.
import { S, um } from '../core/state';
import { CESTY, Cesta, DOV, Dov, dvojice, PRAHY, SCH, STR } from '../data/postava';
/** Kolik bodů dá jeden pokus s obtížností 100 úplnému začátečníkovi. */
const ZISK = 0.42;
/**
 * Dovednost poroste podle obtížnosti (0–100). Stejný úkol (klíč) dokola dává do hodiny čím dál míň.
 * Vrátí, kolik celých bodů přibylo.
 */
export function cvic(d: Dov, obt: number, klic = ''): number {
  const v = S.dov[d] || 0;
  if (v >= 100) return 0;
  let k = 1;
  if (klic) {
    const c = S.cv[klic],
      n = c && S.t - c[0] < 60 ? c[1] : 0;
    k = Math.max(0.1, 1 / (1 + n * 0.8));
    S.cv[klic] = [n ? c![0] : S.t, n + 1];
    if (Object.keys(S.cv).length > 60) for (const x of Object.keys(S.cv)) if (S.t - S.cv[x][0] > 120) delete S.cv[x];
  }
  // co je dávno pod mou úroveň, mě nenaučí skoro nic
  const lehke = obt < v - 15 ? 0.35 : 1,
    n = Math.min(100, v + ZISK * (0.4 + obt / 80) * (1 - v / 110) * k * lehke * (S.cls === 'ucitel' ? 1.1 : 1));
  S.dov[d] = Math.round(n * 1000) / 1000;
  for (const p of PRAHY)
    if (v < p && n >= p && !S.volby.some(x => x[0] === d && x[1] === p) && !dvojice(d, p).some(s => um(s.id))) S.volby.push([d, p]);
  return Math.floor(n) - Math.floor(v);
}
/** Přidá body rovnou: kniha, trenér, dar. */
export function uc(d: Dov, body: number) {
  const v = S.dov[d] || 0,
    n = Math.min(100, v + body);
  S.dov[d] = n;
  for (const p of PRAHY)
    if (v < p && n >= p && !S.volby.some(x => x[0] === d && x[1] === p) && !dvojice(d, p).some(s => um(s.id))) S.volby.push([d, p]);
}
/** Vezme jednu ze dvou schopností. */
export function vezmi(id: string) {
  const s = SCH[id],
    i = S.volby.findIndex(x => x[0] === s.d && x[1] === s.at);
  if (i < 0 || um(id)) return false;
  S.volby.splice(i, 1);
  S.umi.push(id);
  return true;
}
/** Kolik cest smí postava mít a kterou si zrovna může vzít. */
export const cestSmi = () => (S.lvl >= 20 ? 2 : 1);
export const cestaJde = (c: Cesta) => !S.cesty.includes(c.id) && S.cesty.length < cestSmi() && Math.max(S.dov[c.d[0]], S.dov[c.d[1]]) >= 50;
export const cekaCesta = () => CESTY.some(cestaJde);
/** Co všechno si hráč může hned vybrat. */
export const ceka = () => S.volby.length + (cekaCesta() ? 1 : 0) + (S.pts > 0 ? 1 : 0);
/** Nejlepší dovednost: podle ní svět pozná, co je hráč zač. */
export const hlavni = (): Dov => (Object.keys(DOV) as Dov[]).reduce((a, b) => (S.dov[b] > S.dov[a] ? b : a));
export const maStranku = (id: string) => S.str.includes(id) && !!STR[id];

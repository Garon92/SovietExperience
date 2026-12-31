// Vývoj postavy: dovednosti rostou používáním, na 25, 50, 75 a 100 se vybírá schopnost, na 50 se nabídne cesta.
import { S, um } from '../core/state';
import { CESTY, Cesta, DOV, Dov, dvojice, PRAHY, SCH, STROP_VL } from '../data/postava';
/** Kolik bodů dá jeden pokus s obtížností 100 úplnému začátečníkovi. */
const ZISK = 0.42;
/**
 * Dovednost poroste podle obtížnosti (0–100). Stejný úkol (klíč) dokola dává do hodiny čím dál míň.
 * Vrátí, kolik celých bodů přibylo.
 */
export function cvic(d: Dov, obt: number, klic = ''): number {
  const v = S.dov[d] || 0;
  // kdo u práce padl, ten se u ní nic nenaučil
  if (v >= 100 || S.hp <= 0) return 0;
  let krat = 0;
  if (klic) {
    // jedna práce může učit dvě věci najednou a žádná z nich není opakování té druhé
    klic = d + ':' + klic;
    krat = opakovani(klic);
    S.cv[klic] = [krat ? S.cv[klic][0] : S.t, krat + 1];
    if (Object.keys(S.cv).length > 60) for (const x of Object.keys(S.cv)) if (S.t - S.cv[x][0] > 120) delete S.cv[x];
  }
  const n = pokus(d, v, obt, krat);
  S.dov[d] = n;
  prahy(d, v, n);
  return Math.floor(n) - Math.floor(v);
}
/** Pokolikáté se totéž dělá za poslední hodinu. */
export const opakovani = (klic: string) => (S.cv[klic] && S.t - S.cv[klic][0] < 60 ? S.cv[klic][1] : 0);
/** Kam se jedním pokusem dostane ten, kdo má `v` bodů. Jen počítá, nic nezapisuje. */
export function pokus(_: Dov, v: number, obt: number, krat = 0): number {
  if (v >= 100) return v;
  // co je dávno pod mou úroveň, mě nenaučí skoro nic
  const lehke = obt < v - 15 ? 0.35 : 1,
    k = Math.max(0.1, 1 / (1 + krat * 0.8));
  return na3(Math.min(100, v + ZISK * (0.4 + obt / 80) * (1 - v / 110) * k * lehke * (S.cls === 'ucitel' ? 1.1 : 1)));
}
/** Hranice se poznává podle toho, co se opravdu uloží: jinak by ji zaokrouhlení přeskočilo. */
const na3 = (x: number) => Math.round(x * 1000) / 1000;
/** Přidá body rovnou: kniha, trenér, dar. */
export function uc(d: Dov, body: number) {
  // kdo u toho padl, ten se nic nedoučil
  if (S.hp <= 0) return;
  const v = S.dov[d] || 0,
    n = na3(Math.min(100, v + body));
  S.dov[d] = n;
  prahy(d, v, n);
}
/** Volba schopnosti za každou hranici, kterou dovednost překročila. Co už má nebo na co čeká, to se nenabídne podruhé. */
function prahy(d: Dov, v: number, n: number) {
  for (const p of PRAHY)
    if (v < p && n >= p && !S.volby.some(x => x[0] === d && x[1] === p) && !dvojice(d, p).some(s => um(s.id))) S.volby.push([d, p]);
}
/** Starší hra o některé volby přišla zaokrouhlením: co hráč umí a nevybral si, to si vybere teď. */
export function doplnVolby() {
  for (const d of Object.keys(DOV) as Dov[]) prahy(d, 0, S.dov[d] || 0);
}
/** Vezme jednu ze dvou schopností. */
export function vezmi(id: string) {
  const s = SCH[id],
    i = S.volby.findIndex(x => x[0] === s.d && x[1] === s.at);
  if (i < 0 || um(id)) return false;
  S.volby.splice(i, 1);
  S.umi.push(id);
  if (id === 'tezStroj') S.stats.kladivo = 1;
  return true;
}
/** Kolik cest smí postava mít a kterou si zrovna může vzít. */
export const cestSmi = () => (S.lvl >= 20 ? 2 : 1);
export const cestaJde = (c: Cesta) => !S.cesty.includes(c.id) && S.cesty.length < cestSmi() && Math.max(S.dov[c.d[0]], S.dov[c.d[1]]) >= 50;
export const cekaCesta = () => CESTY.some(cestaJde);
/** Kam až jde za úrovně zvednout vlastnost. Kdo má na stropu všechny, toho už nic nedrží. */
export const stropVl = () => (Object.values(S.a).every(x => x >= STROP_VL) ? Infinity : STROP_VL);
/** Čeká na hráče nová úroveň nebo body, které mu zbyly z pasu? */
export const cekaUroven = () => S.pts > 0 || (S.pasB || 0) > 0;
/** Co všechno si hráč může hned vybrat. */
export const ceka = () => S.volby.length + (cekaCesta() ? 1 : 0) + (cekaUroven() ? 1 : 0);
/** Nejlepší dovednost: podle ní svět pozná, co je hráč zač. */
export const hlavni = (): Dov => (Object.keys(DOV) as Dov[]).reduce((a, b) => (S.dov[b] > S.dov[a] ? b : a));

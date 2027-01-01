// Síla míst: daná hned při založení hry, podle pořadí vzdálenosti od začátku. Cestování ji nezvedá.
// Mění ji jen to, co hráč udělá: rozsvícené město je klidné, bez pána se uklidní celý kraj.
import { blahoM, skalaQ, stropQ } from '../data/bohatstvi';
import { S, City, has, mod, weapon, type St, maxHp, propusti, it, neb, blizko } from '../core/state';
import { CITIES, MESTO } from '../data/cities';
import { HLAVNI } from '../data/moc';
import type { Item } from '../data/items';
import { BODNUTI } from '../data/boj';
import { jeMale, jeCast, kMestu, casti, misto, DRUH, Male } from '../data/mista';
import { clamp } from '../core/rng';
import { kmI, IX } from './svaz';
import { zdravy, zivoty } from './parta';

/** Kolikáté nejbližší město a jak je tam zle. Mezi stupni se jde plynule, ať na hranici není schod. */
const PRST: [number, number][] = [
  [0, 1],
  [2, 1],
  [5, 2],
  [20, 3],
  [60, 4],
  [120, 5],
  [200, 6],
  [280, 7],
  [342, 8]
];
/** Malá místa: o kolik je tam hůř nebo líp než ve městě, ke kterému patří. */
const O_MALE = [-1, -1, -0.5, 0, 1, 1.5];
const POR = new Map<string, Record<string, number>>();
/** Kolikáté je město od začátku; 0 je začátek sám. Pořadí, ne kilometry: na Sibiři je všude daleko. */
export function poradi(id: string, zac = zacatek()): number {
  let P = POR.get(zac);
  if (!P) {
    const a = IX[zac] ?? 0;
    P = Object.fromEntries(
      CITIES.map((c, i) => [c.id, i === a ? -1 : kmI(a, i)] as [string, number])
        .sort((x, y) => x[1] - y[1])
        .map((x, i) => [x[0], i])
    );
    POR.set(zac, P);
  }
  return P[kMestu(id)] ?? 342;
}
/** Město, kde hra začala. */
export const zacatek = () => (S.zac ||= Object.values(S.cities).find(c => c.seed === S.seed)?.id || S.city);
/** Uzavřená města: armáda a k tomu jádro nebo vesmír. Nejsou na mapě a hlídají se. */
export const ZAVR = new Set(
  CITIES.filter(c => c.pop <= 2 && c.tags.includes('armada' as any) && (c.tags.includes('jadro' as any) || c.tags.includes('vesmir' as any))).map(
    c => c.id
  )
);
/** Kolikrát víc zdraví a rány má soupeř v místě téhle síly a o kolik tvrdší jsou k tomu jeho rány. */
export const silaD = (D: number) => 1 + (D - 1) * 0.33;
export const tvrdost = (D: number) => clamp((D - 1) / 3, 0, 1);
const pul = (x: number) => Math.round(x * 2) / 2;
/** Síla místa 1 až 9. Platí od první minuty a s počtem cest se nemění. */
export function silaM(id: string, zac = zacatek()): number {
  const m = kMestu(id),
    cast = jeCast(id) ? +id.split('#')[1] - 1 : 0;
  // Moskva je stejně těžká odkudkoliv: okraj 7, střed 9
  if (m === 'moskva') return pul(7 + (cast * 2) / Math.max(1, casti(m).length - 1));
  if (m === zac && !jeMale(id)) return pul(1 + cast * 0.5);
  const p = poradi(m, zac),
    k = PRST.findIndex(x => x[0] >= p),
    [a, b] = [PRST[Math.max(0, k - 1)], PRST[k < 0 ? PRST.length - 1 : k]],
    z = b[0] === a[0] ? b[1] : a[1] + ((p - a[0]) / (b[0] - a[0])) * (b[1] - a[1]),
    hlavni = MESTO[m] && HLAVNI[MESTO[m].kraj] === m;
  return clamp(pul(z + (hlavni || ZAVR.has(m) ? 1 : 0) + cast * 0.5 + (jeMale(id) ? O_MALE[DRUH[(misto(id) as Male).typ]?.neb ?? 2] : 0)), 1, 9);
}

// ——— na co hráč stačí ———
/** Kolik ran přistane za jedno kolo a co udělají, když se držení zbraně počítá podle toho, co má hráč u sebe. */
/** Čím by hráč opravdu udeřil se zbraní, kterou má v ruce: bez jediné rány v zásobníku i v batohu zbývá bajonet nebo pěst (null). */
export function cimUderi(s: St | null | undefined = weapon()): Item | null {
  const d = s && it(s);
  if (!d?.dmg) return null;
  if (!d.ammo || (d.mag ? s!.z || 0 : 0) + has(S.inv, d.ammo) >= (d.use || 1)) return d;
  return d.ef?.bajonet ? ({ ...d, ...BODNUTI } as Item) : null;
}
const PEST = { dmg: [3, 6], ap: 3, rng: 1, hit: 0, ammo: '' };
export function mojeRany(arm: number, uhyb: number): number {
  let n = 0;
  // každá zbraň se počítá, jako by byla v ruce: bonus jedné nepatří ke druhé
  const drzi = S.hold;
  for (const z of ['zbran', 'zbran2'] as const) {
    S.hold = z;
    const s = S.eq[z],
      // prázdná puška bez nábojů je jen klacek: počítá se bajonet, nebo pěst
      d = cimUderi(s) || (z === 'zbran' ? PEST : null);
    if (!d?.dmg) continue;
    const dal = (d.rng || 1) > 2,
      nab = !d.ammo || (s?.z || 0) + S.inv.reduce((a, x) => a + (x.i === d.ammo ? x.n : 0), 0) > 5,
      ch = clamp(72 + (d.hit || 0) + S.a.mrs * 1.5 + S.dov.str * 0.1 - uhyb + (dal ? -4 : 10), 8, 97) / 100,
      ap = mod('ap') - (dal ? 1 : 2.4);
    n = Math.max(
      n,
      (nab ? 1 : 0.15) *
        Math.max(0.6, ap / Math.max(1, d.ap || 4)) *
        ch *
        ((d.dmg[0] + d.dmg[1]) / 2) *
        (1 + mod(d.ammo ? 'gun' : 'melee') / 100) *
        (100 / (100 + Math.max(0, arm - ((d as Item).ef?.prurez || 0)) * 6))
    );
  }
  S.hold = drzi;
  return n;
}
/** Jak vyjde běžná rvačka v místě síly D: 0 je napůl, plus dobře, minus zle. Váhy jsou spočítané ze stovek odehraných soubojů (tools/test/souboje.mjs). */
export function skore(D: number): number {
  const P = S.parta.filter(q => (q.hp ?? 100) > 30 && zdravy(q)),
    rany = mojeRany(4 + D, 6) + P.reduce((a, q) => a + 7 + q.lvl * 2.4, 0),
    zdravi = maxHp() + P.reduce((a, q) => a + zivoty(q) * 0.6, 0);
  return (
    -7.23 + 1.11 * Math.log(Math.max(1, rany)) + 0.96 * Math.log(zdravi) - 2.85 * Math.log(propusti(mod('arm'))) - 0.89 * D + 0.129 * mod('dodge')
  );
}
export type Slovo = 'zvladnes' | 'tesne' | 'jestene';
/** Tři slova na mapě i u hlasu. */
export const slovo = (q: number): Slovo => (q >= 1.7 ? 'zvladnes' : q >= -0.7 ? 'tesne' : 'jestene');
export const SLOVA: Record<Slovo, { cs: string; k: 1 | 0 | -1; t: string }> = {
  zvladnes: { cs: 'zvládneš', k: 1, t: 'Na místní nepřátele stačíš s tím, co máš. Cestu to nepočítá.' },
  tesne: { cs: 'těsně', k: 0, t: 'Boj tam bude o fous. Vezmi obvazy, náboje, nebo někoho s sebou.' },
  jestene: { cs: 'ještě ne', k: -1, t: 'Na místní nepřátele zatím nestačíš. Lepší zbraň a pancíř to změní.' }
};
/** Jaká výbava se v místě najde: ze sta kusů běžných, dobrých, deficitu, importu a ze Západu. Rozhoduje, jak bylo zásobované, ne jak zlé to tam je. */
export const vybavaTam = (id: string): number[] =>
  skalaQ(blahoM(id) * 0.78 - 0.03, stropQ(id), mod('rare'), blizko(S.cities[id]?.danger ?? silaM(id)));
/** Slovo pro místo: síla místa proti tomu, co hráč zrovna má. */
export const slovoM = (id: string): Slovo => slovo(skore(silaTed(id)));
/** Síla místa, jak zrovna je: rozsvícené je klidné, kraj bez pána taky. */
export function silaTed(id: string): number {
  const c = S.cities[id];
  return neb(c || ({ id, danger: silaM(id), kraj: misto(id)?.kraj } as City));
}

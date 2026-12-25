// Norma: každé čtyři dny plán na tři věci, které dvůr umí. Splněná dá prémii a rudý prapor, nesplněnou jde přikrášlit.
import type { Game } from './game';
import { S, dayN, it, stat, clamp } from '../core/state';
import type { Norma } from '../core/state';
import { rng, hash, R } from '../core/rng';
import { ITEMS } from '../data/items';
import { zapis } from './denik';
import { audio } from '../audio/audio';
export const NORMA_DNI = 4;
/** O kolik rychleji jede dvůr za každý splněný plán v řadě. */
export const PRAPOR = { k: 0.03, max: 5 };
const hezky = (n: number) => {
  const k = n < 20 ? 1 : n < 60 ? 5 : n < 300 ? 10 : n < 1500 ? 50 : 100;
  return Math.max(1, Math.round(n / k) * k);
};
/** Kolik věci dvůr udělá za den: podle posledních minut, dvůr se ale občas zastaví. */
export const zaDen = (G: Game): Record<string, number> => {
  const m = G.yard.zaMin(900).m,
    o: Record<string, number> = {};
  for (const i in m) if (ITEMS[i] && m[i] > 0) o[i] = m[i] * 24 * 0.6;
  return o;
};
/** Vypíše nový plán, když má dvůr aspoň tři výrobky. */
export function novaNorma(G: Game): boolean {
  const y = G.yard?.y;
  if (!y || y.norma) return false;
  const D = zaDen(G),
    // suroviny plán zajímají míň než výrobky
    L = Object.entries(D)
      .filter(([, n]) => n * NORMA_DNI >= 2)
      .map(([i, n]) => [i, n, it(i).val] as const)
      .sort((a, b) => b[2] - a[2]);
  if (L.length < 3) return false;
  const r = rng(hash(G.c.seed + '/norma/' + dayN())),
    C: [string, number, number][] = [],
    volne = L.slice(0, 8);
  while (C.length < 3 && volne.length) {
    const [i, n] = volne.splice(Math.floor(r() * r() * volne.length), 1)[0];
    C.push([i, hezky(n * NORMA_DNI * (1.08 + r() * 0.14 + Math.min(0.2, (y.serie || 0) * 0.04))), y.made[i] || 0]);
  }
  y.norma = { od: dayN(), do: dayN() + NORMA_DNI, c: C };
  return true;
}
export const kusuN = (G: Game, c: [string, number, number]) => Math.max(0, (G.yard.y.made[c[0]] || 0) - c[2]);
export const plneni = (G: Game, n: Norma) => n.c.reduce((a, c) => a + Math.min(1, kusuN(G, c) / c[1]), 0) / n.c.length;
/** Prémie: desetina ceny toho, co plán chtěl, a za každý prapor o kus víc. */
export const premie = (G: Game, n: Norma) =>
  Math.round((40 + n.c.reduce((a, [i, k]) => a + it(i).val * k, 0) * 0.1) * (1 + Math.min(PRAPOR.max, G.yard.y.serie || 0) * 0.1));
export const prapor = (G: { yard?: { y: { serie?: number } } }) => 1 + Math.min(PRAPOR.max, G.yard?.y.serie || 0) * PRAPOR.k;
/** Zavolá se každou chvíli: splněný plán se vyplatí hned. */
export function hlidejNormu(G: Game) {
  const y = G.yard?.y,
    n = y?.norma;
  if (!n || !n.c.every(c => kusuN(G, c) >= c[1])) return;
  splneno(G, n, 'Norma splněna');
}
function splneno(G: Game, n: Norma, t: string) {
  const y = G.yard.y,
    p = premie(G, n);
  y.norma = undefined;
  y.serie = (y.serie || 0) + 1;
  S.rub += p;
  stat('norem');
  G.xp(30 + 6 * Math.min(10, y.serie));
  zapis('prapor', t + ', prémie ' + p + ' ₽');
  audio.sfx('potlesk', { vol: 0.7 });
  G.ui.banner(t + '!', `Prémie ${p} ₽ a rudý prapor ${y.serie}×`);
  G.ui.hud();
  G.save();
}
/** Šance, že úřad na přikrášlený výkaz skočí. */
export const sanceVykazu = (G: Game, n: Norma) => Math.round(clamp(plneni(G, n) * 105 - 15 + S.a.vyr * 1.5, 5, 92));
/** Vykáže se sto pět procent. Buď to projde, nebo přijde kontrola. */
export function prikraslit(G: Game): boolean {
  const n = G.yard.y.norma;
  if (!n) return false;
  if (R() * 100 < sanceVykazu(G, n)) {
    splneno(G, n, 'Vykázáno 105 %');
    return true;
  }
  const pok = Math.min(Math.floor(S.rub), Math.round(premie(G, n) * 0.8));
  S.rub -= pok;
  G.yard.y.norma = undefined;
  G.yard.y.serie = 0;
  zapis('prapor', 'Kontrola prošla výkazy, pokuta ' + pok + ' ₽');
  audio.sfx('razitko', { vol: 0.8 });
  G.ui.banner('Kontrola!', `Pokuta ${pok} ₽ a prapor je pryč`);
  G.ui.hud();
  G.save();
  return false;
}
/** Ráno: prošlý plán skončí, nový se vypíše. */
export function denNormy(G: Game, N: string[]) {
  const y = G.yard?.y;
  if (!y) return;
  if (y.norma && dayN() >= y.norma.do) {
    y.norma = undefined;
    if (y.serie) N.push('Norma nesplněna, prapor je pryč');
    else N.push('Norma nesplněna');
    y.serie = 0;
  }
  if (!y.norma && novaNorma(G)) N.push('Nová norma na čtyři dny');
}

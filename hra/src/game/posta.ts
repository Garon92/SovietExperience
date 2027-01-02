// Dopisy, které v tomhle městě nikdo nečeká: mají adresu jinde. Hráč je vezme s sebou a po příjezdu se ukážou na mapě.
import { S, type St, add, take } from '../core/state';
import { R } from '../core/rng';
import { CITIES, MESTO } from '../data/cities';
import { jeVlak } from '../data/mista';
import { audio } from '../audio/audio';
import { kmM } from './doprava';
import { kamy, nakladK } from './obchod';
import { dopis } from './drobnosti';
import { mn } from '../core/rod';
import type { Hra } from './base';

/** Kam dopis patří; prázdné, dokud ho nikdo nečetl. */
export const adresaDopisu = (s: St): string => (s.i === 'dopis' && s.u?.[0]) || '';
/** Kde všude má hráč poštu po ruce: u sebe, ve skladu i ve voze, a když je ve vlaku, tak i ve skladu města, kde stojí. */
const poRuce = (): St[][] => [...new Set(kamy().map(nakladK))];
/** Kolik dopisů tam má hráč odnést. */
export const postaDo = (id: string): number =>
  poRuce()
    .flat()
    .reduce((a, s) => a + (adresaDopisu(s) === id ? s.n : 0), 0);
/** Nejbližší města, kde hráči nepatří půlka domů: tam někdo cizí určitě bydlí. */
function kde(od = S.city): string[] {
  const mych = (id: string) => Object.values(S.cities[id]?.houses || {}).filter(h => h.mine).length;
  // jen opravdová města: v osadě u cesty nemusí bydlet nikdo
  return CITIES.map(c => c.id)
    .filter(id => id !== S.city && id !== 'moskva')
    .map(id => [id, kmM(od, id) + mych(id) * 400] as const)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(q => q[0]);
}
/** Tady už nikdo cizí nebydlí: celá pošta se najednou roztřídí podle měst a jde do batohu. */
export function roztrid(G: Hra): boolean {
  if (jeVlak(S.city)) return (G.ui.toast('Adresa je až ve městě', 'dopis', -1), false);
  let n = 0;
  for (const L of [S.inv, S.store])
    for (const s of L.filter(s => s.i === 'dopis' && (!adresaDopisu(s) || adresaDopisu(s) === S.city))) {
      n += s.n;
      take(L, s, s.n);
    }
  const M = kde(),
    po = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const id = i < M.length ? M[i] : R.pick(M);
    add(S.inv, { i: 'dopis', n: 1, u: [id] });
    po.set(id, (po.get(id) || 0) + 1);
  }
  audio.sfx('paper');
  G.ui.toast(
    `${n > 1 ? 'Dopisy patří jinam' : 'Dopis patří jinam'}: ${[...po].map(([id, k]) => MESTO[id].cs + (n > 1 ? ' ' + k : '')).join(', ')}`,
    'dopis',
    1
  );
  return true;
}
/** Jeden dopis s čitelnou adresou: patří do `id`, a když tam nikdo cizí bydlet nemůže, tak do nejbližšího města. Vrátí, kam. */
export function dopisDo(id: string): string {
  const kam = [id, ...kde(id)].find(x => MESTO[x] && x !== 'moskva' && x !== S.city);
  if (kam) add(S.inv, { i: 'dopis', n: 1, u: [kam] });
  return kam || '';
}
/** Co patří do města `id`, to si hráč vezme k sobě: než tam vyjede, a po příjezdu ještě to, co vezl v nákladu. */
export function vezmiPostu(id: string) {
  for (const L of poRuce())
    if (L !== S.inv)
      for (const s of L.filter(s => adresaDopisu(s) === id)) {
        const x = take(L, s, s.n);
        if (x) add(S.inv, x);
      }
}
/** Vyjíždí se: s hráčem jede pošta pro cíl, a když se cestou jen zastaví, tak i pro město, kam má namířeno dál. */
export function postaNaCestu(kam: string) {
  vezmiPostu(kam);
  if (S.pak?.z === kam) vezmiPostu(S.pak.kam);
}
/** Po příjezdu: z dopisů, které sem patří, jsou adresy na mapě. Vrátí zprávu. */
export function prisla(G: Hra): string {
  let n = 0;
  vezmiPostu(S.city);
  for (const s of S.inv.filter(s => adresaDopisu(s) === S.city))
    while (s.n >= 1) {
      const k = G.volnyByt();
      if (!k) break;
      take(S.inv, s);
      dopis(G, k, true);
      n++;
    }
  return n ? `Pošta: ${mn(n, 'adresa', 'adresy', 'adres')} na mapě` : '';
}

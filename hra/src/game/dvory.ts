// Dvory tam, kde hráč zrovna není: jedou dál podle toho, co uměly, když u nich byl naposledy. O ostatní se stará správce.
import { tempoLidi } from './obyvatele';
import type { Hra } from './base';
import type { City } from '../core/state';
import { S, add, mk, has, it, spend, stat } from '../core/state';
import { R } from '../core/rng';
import { KONTEJNER } from '../data/vyroba';
import { ITEMS } from '../data/items';
import { pridejDavky, cil } from './vyzkum';
import { maDomov, domov } from './svet';
import { zapisDruhy } from './vynosy';
import { denOsad, doTydne, prodejPrebytek } from './osady';
/** Kolik minut práce dvora se vejde do dne, kdy na něj nikdo nedohlíží. */
export const MIN_DEN = 14.4;
/** Kolik minut práce udělá dvůr v cizím městě za den; lidé u strojů pomáhají i bez tebe. */
export const denK = (c: City) => MIN_DEN * (1 + Math.min(0.6, tempoLidi(c)));
const kus = (i: string) => it(i).stack || 1;
/** Kolik krabiček jedné věci se vejde do skladů na dvoře. */
export const kapDvora = (c: City) => (c.yard?.m || []).reduce((a, m) => a + (m.k === 'sklad' && m.hp > 0 ? 60 + KONTEJNER * (m.pr?.ko || 0) : 0), 60);
export const mujSklad = (m: string) => !!S.cities[m] && maDomov(S.cities[m]);
export const skladV = (m: string) => (m === S.city ? S.store : S.cities[m] ? (S.cities[m].sklad ||= []) : null);
/** Kolik kusů si hráč ve městě nechává doma: to se neprodá a řidiči to neodvezou. */
export const necha = (m: string, i: string) => (S.cities[m]?.min?.[i] || 0) * kus(i);
/** Kolik věci jde ze skladu ve městě pryč. */
export const kPrevozu = (m: string, i: string) => Math.max(0, has(skladV(m) || [], i) - necha(m, i));
/** Kolik se ještě vejde do skladu v jiném městě. */
export const volnoV = (m: string, i: string) => {
  const c = S.cities[m],
    L = skladV(m);
  return c && L ? Math.max(0, Math.floor((Math.min(kapDvora(c), c.lim?.[i] ?? Infinity) + 60) * kus(i) - has(L, i))) : 0;
};
/** Hráč odchází z města: zapíše se, co dvůr za minutu dá a vezme. */
export function zapisTok(G: Hra) {
  const c = G.c,
    Y = G.yard;
  zapisDruhy(G);
  if (!Y?.live()) {
    delete c.tok;
    delete c.tokV;
    return;
  }
  const q = Y.zaMin(900);
  // chvilka na dvoře nic neříká, platí starší údaj
  if (q.t < 40 && c.tok) return;
  c.tok = {};
  for (const [i, n] of Object.entries(q.s)) if (ITEMS[i] && Math.abs(n) > 0.02) c.tok[i] = Math.round(n * 100) / 100;
  c.tokV = Math.round(q.v * 100) / 100 || undefined;
}
/** Jeden den dvorů, u kterých hráč není. cesta = hráč je na cestě, počítá se i město, kam jede. */
export function denDvoru(G: Hra, N: string[], cesta = false) {
  const sum = new Map<string, number>();
  let n = 0;
  for (const [id, c] of Object.entries(S.cities)) {
    if ((id === S.city && !cesta) || !c.tok || !c.yard?.m.length) continue;
    const L = skladV(id)!,
      k = denK(c);
    // co dvůr bral ze skladu, tam musí být
    let f = 1;
    for (const [i, t] of Object.entries(c.tok)) if (t < 0) f = Math.min(f, has(L, i) / kus(i) / (-t * k));
    if (f > 0.01) {
      n++;
      for (const [i, t] of Object.entries(c.tok)) {
        const q = Math.floor(Math.abs(t) * k * f + R());
        if (!q) continue;
        if (t < 0) spend([L], i, Math.min(has(L, i), q * kus(i)));
        else {
          const m = Math.max(0, Math.min(q, Math.floor(volnoV(id, i) / kus(i))));
          // co se nevejde, prodá se; rozbitý sklad nikdo nenechá přetéct
          if (q > m) prodejPrebytek(i, q - m);
          if (!m) continue;
          add(L, mk(i, m));
          c.yard.made['>' + i] = (c.yard.made['>' + i] || 0) + m;
          if (id === domov()) sum.set(i, (sum.get(i) || 0) + m);
          else doTydne(i, m);
        }
      }
      if (c.tokV && cil()) pridejDavky(c.tokV * k * f);
    }
  }
  if (sum.size)
    N.push(
      'Doma vyrobili: ' +
        [...sum]
          .sort((a, b) => b[1] * it(b[0]).val - a[1] * it(a[0]).val)
          .slice(0, 4)
          .map(([i, n]) => `+${n} ${it(i).cs.toLowerCase()}`)
          .join(', ')
    );
  if (n) stat('dvoruDni', n);
  denOsad(N);
  void G;
}

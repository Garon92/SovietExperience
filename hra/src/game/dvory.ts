// Dvory v ostatních městech: jedou dál podle toho, co uměly, když tu hráč byl naposledy. Bez obrany je občas někdo vybere.
import type { Hra } from './base';
import type { City } from '../core/state';
import { S, add, mk, has, it, spend, stat, clamp } from '../core/state';
import { R } from '../core/rng';
import { misto } from '../data/mista';
import { STAVBY, Stavba } from '../data/vyroba';
import { ITEMS } from '../data/items';
import { pridejDavky, cil } from './vyzkum';
import { maDomov } from './svet';
import { zapis } from './denik';
/** Kolik minut práce dvora se vejde do dne, kdy na něj nikdo nedohlíží. */
export const MIN_DEN = 14.4;
/** Kolik minut práce udělá dvůr v cizím městě za den; lidé u strojů pomáhají i bez tebe. */
export const denK = (c: City) => MIN_DEN * (1 + Math.min(0.6, c.crew.filter(q => q.job === 'vyrabi').length * 0.15));
const kus = (i: string) => it(i).stack || 1;
/** Kolik krabiček jedné věci se vejde do skladů na dvoře. */
export const kapDvora = (c: City) => 60 + 60 * (c.yard?.m || []).filter(m => m.k === 'sklad' && m.hp > 0).length;
export const mujSklad = (m: string) => !!S.cities[m] && maDomov(S.cities[m]);
export const skladV = (m: string) => (m === S.city ? S.store : S.cities[m] ? (S.cities[m].sklad ||= []) : null);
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
/** Jak je dvůr hlídaný, od 0 do 1. */
const hlidani = (c: City) => {
  const M = c.yard?.m || [];
  return clamp(
    M.filter(m => m.k === 'kulomet' && m.hp > 0).length * 0.22 +
      M.filter(m => m.k === 'plot' || m.k === 'zed').length * 0.006 +
      (M.some(m => m.k === 'sirena') ? 0.1 : 0) +
      c.crew.filter(q => q.job === 'hlida').length * 0.2,
    0,
    1
  );
};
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
          const m = Math.min(q, Math.floor(volnoV(id, i) / kus(i)));
          if (m <= 0) continue;
          add(L, mk(i, m));
          c.yard.made['>' + i] = (c.yard.made['>' + i] || 0) + m;
          sum.set(i, (sum.get(i) || 0) + m);
        }
      }
      if (c.tokV && cil()) pridejDavky(c.tokV * k * f);
    }
    zlodeji(id, c, N);
  }
  if (sum.size)
    N.push(
      'Dvory: ' +
        [...sum]
          .sort((a, b) => b[1] * it(b[0]).val - a[1] * it(a[0]).val)
          .slice(0, 4)
          .map(([i, n]) => `+${n} ${it(i).cs.toLowerCase()}`)
          .join(', ')
    );
  if (n) stat('dvoruDni', n);
  void G;
}
/** Kdo dvůr nehlídá, toho občas vyberou: zmizí část nejcennějšího a pár strojů stojí. */
function zlodeji(id: string, c: City, N: string[]) {
  const stroju = c.yard!.m.filter(m => STAVBY[m.k as Stavba]?.recs).length;
  if (stroju < 5 || (c.klidDo || 0) > Math.floor(S.t / 1440)) return;
  if (!R.ch(clamp((0.02 + stroju * 0.0012) * (1 - hlidani(c)), 0, 0.09))) return;
  const L = skladV(id)!,
    V = [...L].sort((a, b) => it(b).val * b.n - it(a).val * a.n).slice(0, 4);
  for (const s of V) if (!it(s).slot) spend([L], s.i, Math.floor(s.n * R.f(0.15, 0.4)));
  const M = c.yard!.m.filter(m => STAVBY[m.k as Stavba]?.recs && m.hp > 0);
  for (let i = 0; i < Math.min(3, 1 + M.length / 12); i++) {
    const m = R.pick(M);
    if (m) m.hp = 0;
  }
  c.klidDo = Math.floor(S.t / 1440) + 6;
  N.push(`${misto(id)?.cs || ''}: vykradli dvůr`);
  zapis('skull', `Vykradený dvůr: ${misto(id)?.cs || ''}`);
}

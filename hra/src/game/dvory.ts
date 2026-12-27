// Dvory tam, kde hráč zrovna není: jedou dál podle toho, co uměly, když u nich byl naposledy. O ostatní se stará správce.
import { tempoLidi } from './obyvatele';
import type { Hra } from './base';
import type { City } from '../core/state';
import { S, add, mk, has, it, naKopii, obdobi, spend, stat, temp, vitr } from '../core/state';
import { R } from '../core/rng';
import { KONTEJNER, STAVBY } from '../data/vyroba';
import { sezona } from '../world/sezona';
import { ITEMS } from '../data/items';
import { pridejDavky, cil } from './vyzkum';
import { maDomov, domov, postav } from './svet';
import { cisloObd } from './obdobi';
import { Yard, kybl } from './yard';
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
/** Co běží jen někdy v roce: pole, sníh na vodu a kolo na řece. */
const ROK = new Set(['pole', 'kombajn', 'tavic', 'vodni']);
const vTok = (c: City, q: { s: Record<string, number>; v: number }) => {
  c.tok = {};
  for (const [i, n] of Object.entries(q.s)) if (ITEMS[i] && Math.abs(n) > 0.02) c.tok[i] = Math.round(n * 100) / 100;
  c.tokV = Math.round(q.v * 100) / 100 || undefined;
};
/** Hráč odchází z města: zapíše se, co dvůr za minutu dá a vezme. */
export function zapisTok(G: Hra) {
  const c = G.c,
    Y = G.yard;
  zapisDruhy(G);
  if (!Y?.live()) {
    delete c.tok;
    delete c.tokV;
    delete c.tokO;
    return;
  }
  const q = Y.zaMin(900);
  // chvilka na dvoře nic neříká, platí starší údaj
  if (q.t < 40 && c.tok) return;
  vTok(c, q);
  // v první den období je v měření ještě kus toho minulého
  if (cisloObd(S.t - 1440) === cisloObd()) c.tokO = cisloObd();
  else delete c.tokO;
}
/** Jak rychle dvůr jede v tomhle období: chvíli se nechá běžet na kopii hry, podle stejných pravidel, jako když u něj hráč stojí. */
function zkusDvur(G: Hra, id: string, dosly: string[]) {
  return naKopii(s => {
    const c = s.cities[id];
    if (id !== s.city) {
      s.store = c.sklad || [];
      s.city = id;
    }
    s.store = s.store.filter(x => !dosly.includes(x.i));
    const E = postav(c),
      Y = new Yard(c, E),
      o = obdobi(),
      z = sezona(c.kraj || 'sever', o);
    let v = 0;
    for (let h = 0; h < 24; h++) v += vitr(s.t + h * 60) / 24;
    Y.env = { vitr: v, T: temp(), led: !!E.led, snih: z.snih > 0.04, obd: o, spi: !z.rost };
    const k = Object.create(G, { c: { value: c }, yard: { value: Y } }).yspeed?.() ?? 1;
    // napřed se vyprázdní, co zbylo na pásech z minula
    Y.run(70, k);
    Y.kyb.length = 0;
    Y.kyb.push(kybl());
    Y.run(130, k);
    return Y.zaMin(900);
  });
}
/** Změnilo se období: pole zamrzla nebo ožila, sníh slezl, řeka stojí. Dvůr, který na tom závisí, se přeměří. */
function srovnejObdobi(G: Hra, id: string) {
  const c = S.cities[id],
    o = cisloObd();
  if (c.tokO === o) return;
  c.tokO = o;
  const M = c.yard!.m.filter(m => ROK.has(m.k) && m.hp > 0);
  if (!M.length) return;
  // co dávalo jen pole nebo sníh, to bez nich dojde: pak se počítá, jako by to už došlo, a zbytek dvora jede dál
  const jejich = new Set(M.flatMap(m => (m.k === 'vodni' ? [] : m.k === 'tavic' ? ['voda'] : (STAVBY.pole!.recs || []).map(r => r.out)))),
    dosly: string[] = [];
  for (let n = 0; n < 3; n++) {
    try {
      vTok(c, zkusDvur(G, id, dosly));
    } catch (e) {
      // cesta se kvůli tomu nesmí zastavit, dvůr pojede dál podle starého údaje
      console.error('CHYBA přeměření dvora', id, e);
      return;
    }
    const L = skladV(id)!,
      dal = Object.entries(c.tok!).filter(([i, t]) => t < 0 && jejich.has(i) && !dosly.includes(i) && has(L, i) / kus(i) < -t * denK(c) * 3);
    if (!dal.length) break;
    dosly.push(...dal.map(q => q[0]));
  }
}
/** Jeden den dvorů, u kterých hráč není. cesta = hráč je na cestě, počítá se i město, kam jede. */
export function denDvoru(G: Hra, N: string[], cesta = false) {
  const sum = new Map<string, number>();
  let n = 0;
  for (const [id, c] of Object.entries(S.cities)) {
    if ((id === S.city && !cesta) || !c.tok || !c.yard?.m.length) continue;
    srovnejObdobi(G, id);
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
}

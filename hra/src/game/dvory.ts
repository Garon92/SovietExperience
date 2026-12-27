// Dvory tam, kde hráč zrovna není: jedou dál podle toho, co uměly, když u nich byl naposledy. O ostatní se stará správce.
import { tempoLidi } from './obyvatele';
import type { Hra } from './base';
import type { City } from '../core/state';
import { S, add, clamp, mk, has, it, naKopii, obdobi, spend, stat, svoje, temp, vitr } from '../core/state';
import { R } from '../core/rng';
import { KONTEJNER } from '../data/vyroba';
import { sezona } from '../world/sezona';
import { ITEMS } from '../data/items';
import { pridejDavky, cil } from './vyzkum';
import { maDomov, domov, postav } from './svet';
import { cisloObd } from './obdobi';
import { Yard, kybl } from './yard';
import { zapisDruhy } from './vynosy';
import { denOsad, doTydne } from './osady';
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
/** Kolik krabiček si hráč nejvýš nechá ve skladu; bez stropu undefined. */
const limV = (c: City, i: string) => (c.lim?.[i] == null ? undefined : Math.min(kapDvora(c), c.lim[i]));
/** Co dvůr udělá za minutu, dokud má z čeho brát a kam dávat: pohyb skladu, hrubá výroba a výzkum. */
interface Tok {
  s: Record<string, number>;
  m: Record<string, number>;
  v: number;
}
const jen = (q: Record<string, number>) => {
  const o: Record<string, number> = {};
  for (const [i, n] of Object.entries(q)) if (ITEMS[i] && Math.abs(n) > 0.02) o[i] = Math.round(n * 100) / 100;
  return o;
};
const zapis = (c: City, q: Tok) => {
  c.tok = jen(q.s);
  c.tokM = jen(q.m);
  c.tokV = Math.round(q.v * 100) / 100 || undefined;
};
/** Hráč odchází z města: zapíše se, co dvůr za minutu dá a vezme. První den bez něj se to ještě přeměří. */
export function zapisTok(G: Hra) {
  const c = G.c,
    Y = G.yard;
  zapisDruhy(G);
  PAM.delete(c);
  delete c.tokK;
  if (!Y?.live()) {
    delete c.tok;
    delete c.tokM;
    delete c.tokV;
    return;
  }
  const q = Y.zaMin(900);
  // chvilka na dvoře nic neříká, platí starší údaj
  if (q.t < 40 && c.tok) return;
  zapis(c, q);
}
/** Spočítané běhy dvora podle okolností; platí, dokud u něj hráč zase nebyl. */
const PAM = new WeakMap<City, Map<string, Tok>>();
/**
 * Jak dvůr jede, když ve skladu něco došlo nebo je něčeho po strop. Nechá se běžet na kopii hry podle stejných pravidel, jako když
 * u něj hráč stojí, takže se zastaví jen to, co na chybějící věci opravdu závisí. Ostatního má kopie pořád akorát.
 */
function zkusDvur(G: Hra, id: string, doslo: Set<string>, plno: Set<string>): Tok {
  return naKopii(s => {
    const c = s.cities[id];
    if (id !== s.city) {
      s.store = c.sklad || [];
      s.city = id;
    }
    const strop = (i: string) => limV(c, i) ?? kapDvora(c),
      ma = (i: string) => has(s.store, i) / kus(i),
      dej = (i: string, n: number) => {
        s.store = s.store.filter(x => x.i !== i || svoje(x));
        if (n > 0) add(s.store, mk(i, n * kus(i)));
      },
      puvodni = new Set(s.store.map(x => x.i).filter(i => !doslo.has(i) && !plno.has(i) && ma(i) >= 1)),
      srovnej = () => {
        for (const i of new Set([...puvodni, ...s.store.map(x => x.i)])) {
          if (plno.has(i) || doslo.has(i)) continue;
          const k = strop(i),
            n = ma(i);
          if (n > k * 0.7 || (puvodni.has(i) && n < k * 0.3)) dej(i, Math.max(1, Math.round(k / 2)));
        }
      };
    for (const i of doslo) dej(i, 0);
    for (const i of plno) dej(i, strop(i));
    // co došlo, to už není ani ve strojích a na pásech
    for (const m of c.yard!.m) for (const i of doslo) if (m.in) delete m.in[i];
    for (const b of c.yard!.b) b.its = b.its.filter(q => !doslo.has(q[0]));
    const E = postav(c),
      Y = new Yard(c, E),
      o = obdobi(),
      z = sezona(c.kraj || 'sever', o);
    let v = 0;
    for (let h = 0; h < 24; h++) v += vitr(s.t + h * 60) / 24;
    Y.env = { vitr: v, T: temp(), led: !!E.led, snih: z.snih > 0.04, obd: o, spi: !z.rost };
    const rych = Object.create(G, { c: { value: c }, yard: { value: Y } }).yspeed?.() ?? 1,
      bez = (sec: number) => {
        for (let t = 0; t < sec; t += 10) {
          srovnej();
          Y.run(10, rych);
        }
      };
    // napřed se rozběhne, pak se měří. Malý dvůr déle, ať se trefí i pomalé stroje
    bez(80);
    Y.kyb.length = 0;
    Y.kyb.push(kybl());
    bez(clamp(60000 / (c.yard!.m.length + c.yard!.b.length), 130, 600));
    return Y.zaMin(900);
  });
}
/** Nejvýš tolik milisekund denně se smí měřit; obří dvůr dopočítá zbytek až zítra, ať cesta nestojí. */
const NEJDEL = 1500;
let mereno = 0;
function jakJede(G: Hra, id: string, doslo: Set<string>, plno: Set<string>): Tok | null {
  const c = S.cities[id],
    P = PAM.get(c) || PAM.set(c, new Map()).get(c)!,
    k = [cisloObd(), [...doslo].sort(), [...plno].sort()].join('|');
  let q = P.get(k);
  if (!q && c.tokK === k) P.set(k, (q = { s: c.tok || {}, m: c.tokM || {}, v: c.tokV || 0 }));
  if (!q) {
    if (mereno > NEJDEL) return null;
    const t0 = performance.now();
    try {
      q = zkusDvur(G, id, doslo, plno);
    } catch (e) {
      // cesta se kvůli tomu nesmí zastavit, dvůr pojede podle posledního údaje
      console.error('CHYBA přeměření dvora', id, e);
      q = { s: c.tok || {}, m: c.tokM || {}, v: c.tokV || 0 };
    }
    mereno += performance.now() - t0;
    P.set(k, q);
  }
  if (c.tokK !== k) {
    zapis(c, q);
    c.tokK = k;
  }
  return q;
}
/** Co se do skladů nevejde, to správci prodají. Prvních pár rublů denně dají snadno, s hromadou stejných věcí už jdou skoro zadarmo. */
export const PREBYTEK = { dil: 0.3, prvni: 40, dal: 0.25 };
export const zaPrebytek = (x: number) => Math.min(x, PREBYTEK.prvni) + PREBYTEK.dal * Math.max(0, x - PREBYTEK.prvni);
/** Jeden den jednoho dvora: jede, dokud něco nedojde nebo není po strop, a pak jede dál to, čemu to nevadí. `dal` = přibylo do skladu. */
function denJednoho(G: Hra, id: string, dal: (i: string, n: number) => void, pryc: (i: string, n: number) => void) {
  const c = S.cities[id],
    L = skladV(id)!,
    ma = (i: string) => has(L, i) / kus(i),
    d0 = (c.tokK || '').split('|')[1] || '',
    dnes = new Set<string>(),
    doslo = new Set(d0.split(',').filter(i => ITEMS[i] && ma(i) < 2)),
    plnoJe = () => new Set(Object.keys(c.lim || {}).filter(i => ITEMS[i] && ma(i) >= limV(c, i)!)),
    cele = (x: number) => Math.floor(x + R());
  let zb = denK(c);
  for (let n = 0; n < 8 && zb > 0.01; n++) {
    const plno = plnoJe();
    for (const i of dnes) if (limV(c, i) != null && !doslo.has(i)) plno.add(i);
    const q = jakJede(G, id, doslo, plno);
    if (!q) break;
    let t = zb,
      kdo = '';
    if (n < 7)
      for (const [i, v] of Object.entries(q.s)) {
        const l = limV(c, i),
          x = v < -0.02 && !doslo.has(i) ? ma(i) / -v : v > 0.02 && l != null && !plno.has(i) ? (l - ma(i)) / v : Infinity;
        if (x < t) ((t = Math.max(0, x)), (kdo = i));
      }
    for (const [i, v] of Object.entries(q.s)) {
      const x = i === kdo && v < 0 ? ma(i) : cele(Math.abs(v) * t);
      if (!x) continue;
      if (v < 0) {
        spend([L], i, Math.min(has(L, i), x * kus(i)));
        continue;
      }
      const l = limV(c, i),
        m = Math.max(0, Math.min(x, Math.floor(l == null ? volnoV(id, i) / kus(i) : l - ma(i))));
      // co se nevejde, prodá se; rozbitý sklad nikdo nenechá přetéct. Nad vlastní strop se nevyrábí
      if (x > m && l == null) pryc(i, x - m);
      if (!m) continue;
      add(L, mk(i, m));
      c.yard!.made['>' + i] = (c.yard!.made['>' + i] || 0) + m;
      dal(i, m);
    }
    for (const [i, v] of Object.entries(q.m)) {
      const x = ITEMS[i] ? cele(v * t) : 0;
      if (x > 0) c.yard!.made[i] = (c.yard!.made[i] || 0) + x;
    }
    if (q.v && cil()) pridejDavky(q.v * t);
    if (kdo) {
      dnes.add(kdo);
      if (q.s[kdo] < 0) doslo.add(kdo);
    }
    zb -= t;
  }
}
/** Jeden den dvorů, u kterých hráč není. cesta = hráč je na cestě, počítá se i město, kam jede. */
export function denDvoru(G: Hra, N: string[], cesta = false) {
  const sum = new Map<string, number>();
  let n = 0,
    preb = 0;
  mereno = 0;
  for (const [id, c] of Object.entries(S.cities)) {
    if ((id === S.city && !cesta) || !c.tok || !c.yard?.m.length) continue;
    n++;
    denJednoho(
      G,
      id,
      (i, m) => (id === domov() ? sum.set(i, (sum.get(i) || 0) + m) : doTydne(i, m)),
      (i, m) => (preb += it(i).val * kus(i) * PREBYTEK.dil * m)
    );
  }
  // všechny dvory dohromady: čím víc se toho prodává najednou, tím míň za to
  if (preb > 0) {
    const r = Math.round(zaPrebytek(preb) * 10) / 10;
    S.rub = Math.round((S.rub + r) * 10) / 10;
    if (r >= 1) N.push(`Přebytky ze dvorů: +${Math.round(r)} ₽`);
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

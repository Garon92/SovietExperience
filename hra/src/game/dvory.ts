// Dvory tam, kde hráč zrovna není: jedou dál podle toho, co uměly, když u nich byl naposledy. O ostatní se stará správce.
import type { Hra } from './base';
import type { City } from '../core/state';
import { S, add, clamp, kusy, mk, has, it, naKopii, obdobi, spend, stat, svoje, temp, vitr, volne } from '../core/state';
import { R } from '../core/rng';
import { KONTEJNER } from '../data/vyroba';
import { sezona } from '../world/sezona';
import { ITEMS } from '../data/items';
import { cil, davek, dohotov, hotovoD, pridejDavky } from './vyzkum';
import { maDomov, domov, postav } from './svet';
import { cisloObd } from './obdobi';
import { Yard, kybl } from './yard';
import { zapisDruhy } from './vynosy';
import { denOsad, doTydne, prodejPrebytek } from './osady';
/** Kolik minut práce dvora se vejde do dne, kdy na něj nikdo nedohlíží. Lidé u strojů jsou už v rychlosti dvora (`yspeed`). */
export const MIN_DEN = 14.4;
const kus = (i: string) => it(i).stack || 1;
/** Kolik krabiček jedné věci se vejde do skladů na dvoře. */
export const kapDvora = (c: City) => (c.yard?.m || []).reduce((a, m) => a + (m.k === 'sklad' && m.hp > 0 ? 60 + KONTEJNER * (m.pr?.ko || 0) : 0), 60);
export const mujSklad = (m: string) => !!S.cities[m] && maDomov(S.cities[m]);
export const skladV = (m: string) => (m === S.city ? S.store : S.cities[m] ? (S.cities[m].sklad ||= []) : null);
/** Kolik kusů si hráč ve městě nechává doma: to se neprodá a řidiči to neodvezou. */
export const necha = (m: string, i: string) => (S.cities[m]?.min?.[i] || 0) * kus(i);
/** Kolik kusů je doma nad to, co si hráč nechává. */
export const nadZasobu = (m: string, i: string) => has(skladV(m) || [], i) - necha(m, i);
/** Kolik smí řidič naložit: jen obyčejné kusy. Pojmenované a upravené zůstanou doma, do nechaných se ale počítají. Pod nulou = ještě chybí do zásoby. */
export const proRidice = (m: string, i: string) => Math.min(volne(skladV(m) || [], i), nadZasobu(m, i));
/** Kolik věci jde ze skladu ve městě pryč. */
export const kPrevozu = (m: string, i: string) => Math.max(0, proRidice(m, i));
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
  // co mají vozíky a potrubí v sobě právě teď, ne co měly při posledním uložení
  Y?.naloz();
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
        if (n > 0) add(s.store, kusy(i, n * kus(i)));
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
    // ústav jede podle toho, co se zkoumá: jaké výkresy to chce a jak dlouho trvá dávka
    u = c.yard?.m.some(m => m.k === 'ustav' && m.hp > 0) ? cil() : null,
    k = [cisloObd(), [...doslo].sort(), [...plno].sort(), ...(u === null ? [] : [u ? u.b + u.t : '-'])].join('|');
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
/** Jeden den jednoho dvora: jede, dokud něco nedojde nebo není po strop, a pak jede dál to, čemu to nevadí. `dal` = přibylo do skladu. */
function denJednoho(G: Hra, id: string, dal: (i: string, n: number) => void) {
  const c = S.cities[id],
    L = skladV(id)!,
    ma = (i: string) => volne(L, i) / kus(i),
    d0 = (c.tokK || '').split('|')[1] || '',
    dnes = new Set<string>(),
    doslo = new Set(d0.split(',').filter(i => ITEMS[i] && ma(i) < 2)),
    plnoJe = () => new Set(Object.keys(c.lim || {}).filter(i => ITEMS[i] && ma(i) >= limV(c, i)!)),
    cele = (x: number) => Math.floor(x + R());
  let zb = MIN_DEN,
    vyz = 0;
  dohotov();
  for (let n = 0; n < 8 + vyz && zb > 0.01; n++) {
    const plno = plnoJe();
    for (const i of dnes) if (limV(c, i) != null && !doslo.has(i)) plno.add(i);
    const q = jakJede(G, id, doslo, plno);
    if (!q) break;
    let t = zb,
      kdo = '';
    // dokončený výzkum uprostřed dne: dál se jede podle toho, co je na řadě po něm
    const u = q.v > 0 ? cil() : undefined,
      hotov = u ? Math.max(0, davek(u) - hotovoD(u)) / q.v : Infinity;
    if (hotov < t && vyz < 12) ((t = hotov), vyz++);
    if (n < 7 + vyz)
      for (const [i, v] of Object.entries(q.s)) {
        const l = limV(c, i),
          x = v < -0.02 && !doslo.has(i) ? ma(i) / -v : v > 0.02 && l != null && !plno.has(i) ? (l - ma(i)) / v : Infinity;
        if (x < t) ((t = Math.max(0, x)), (kdo = i));
      }
    for (const [i, v] of Object.entries(q.s)) {
      const x = i === kdo && v < 0 ? ma(i) : cele(Math.abs(v) * t);
      if (!x) continue;
      if (v < 0) {
        spend([L], i, Math.min(volne(L, i), x * kus(i)));
        continue;
      }
      const l = limV(c, i),
        m = Math.max(0, Math.min(x, Math.floor(l == null ? volnoV(id, i) / kus(i) : l - ma(i))));
      // co se nevejde, prodá se; rozbitý sklad nikdo nenechá přetéct. Nad vlastní strop se nevyrábí
      if (x > m && l == null) prodejPrebytek(i, (x - m) * kus(i));
      if (!m) continue;
      add(L, mk(i, m));
      c.yard!.made['>' + i] = (c.yard!.made['>' + i] || 0) + m;
      dal(i, m);
    }
    for (const [i, v] of Object.entries(q.m)) {
      const x = ITEMS[i] ? cele(v * t) : 0;
      if (x > 0) c.yard!.made[i] = (c.yard!.made[i] || 0) + x;
    }
    if (u) pridejDavky(t === hotov ? davek(u) - hotovoD(u) : q.v * t);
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
  let n = 0;
  mereno = 0;
  for (const [id, c] of Object.entries(S.cities)) {
    if ((id === S.city && !cesta) || !c.tok || !c.yard?.m.length) continue;
    n++;
    denJednoho(G, id, (i, m) => (id === domov() ? sum.set(i, (sum.get(i) || 0) + m) : doTydne(i, m)));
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

// Dvory tam, kde hráč zrovna není: jedou dál podle toho, co uměly, když u nich byl naposledy. O ostatní se stará správce.
import type { Hra } from './base';
import type { Cidlo, City } from '../core/state';
import { S, add, clamp, kusy, mk, has, it, naKopii, obdobi, spend, stat, svoje, temp, vitr, volne } from '../core/state';
import { R, hash } from '../core/rng';
import { KONTEJNER } from '../data/vyroba';
import { sezona } from '../world/sezona';
import { ITEMS } from '../data/items';
import { cil, davek, dohotov, hotovoD, pridejDavky } from './vyzkum';
import { maDomov, domov, postav } from './svet';
import { cisloObd } from './obdobi';
import { HNOJIVA, Yard, kybl, skl } from './yard';
import { meze, rekne } from './rizeni';
import { tma } from './nebe';
import { zapisDruhy } from './vynosy';
import { denOsad, doTydne, prodejPrebytek } from './osady';
import { normaPryc } from './norma';
import { kdyzSmi, stojiVTme } from './vliv';
import { obecM } from '../data/mista';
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
  /** na co stroje čekaly a ve skladu to nebylo */ ch?: string[];
}
/** Pohyb pod tuhle mez je jen šum měření. Hnojiva ubývá pomalu, i to se ale musí spočítat. */
const MALO = 0.004;
const jen = (q: Record<string, number>) => {
  const o: Record<string, number> = {};
  for (const [i, n] of Object.entries(q)) if (ITEMS[i] && Math.abs(n) > MALO) o[i] = Math.round(n * 1000) / 1000;
  return o;
};
const zapis = (c: City, q: Tok) => {
  c.tok = jen(q.s);
  c.tokM = jen(q.m);
  c.tokV = Math.round(q.v * 100) / 100 || undefined;
  if (q.ch?.length) c.tokC = q.ch;
  else delete c.tokC;
};
/** Běží v tom městě něco, i když u toho hráč není? Stačí i samotná hala ve vchodě. */
export const dvurZije = (c: City) => !!c.yard?.m.length || Object.keys(c.haly || {}).length > 0;
/** Co dvůr za minutu dá a vezme v průměru za celý den. */
export const tokDne = (c?: City): Record<string, number> => c?.tokD || c?.tok || {};
/** Hráč odchází z města: zapíše se, co dvůr za minutu dá a vezme. První den bez něj se to ještě přeměří. */
export function zapisTok(G: Hra) {
  const c = G.c,
    Y = G.yard;
  // co mají vozíky a potrubí v sobě právě teď, ne co měly při posledním uložení
  Y?.naloz();
  zapisDruhy(G);
  PAM.delete(c);
  delete c.tokK;
  delete c.tokC;
  delete c.tokD;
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
function zkusDvur(G: Hra, id: string, doslo: Set<string>, plno: Set<string>, noc: boolean): Tok {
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
    for (const m of c.yard!.m) {
      for (const i of doslo) if (m.in) delete m.in[i];
      if (m.hn && doslo.has(m.hz || HNOJIVA[0])) m.hn = 0;
    }
    for (const b of c.yard!.b) b.its = b.its.filter(q => !doslo.has(q[0]));
    const E = postav(c),
      Y = new Yard(c, E),
      o = obdobi(),
      z = sezona(c.kraj || 'sever', o);
    let v = 0;
    for (let h = 0; h < 24; h++) v += vitr(s.t + h * 60) / 24;
    Y.env = { vitr: v, T: temp(), led: !!E.led, snih: z.snih > 0.04, obd: o, spi: !z.rost };
    Y.night = noc;
    // čidla se dívají na to, co je doma doopravdy. Zásoby v kopii jsou jen na oko, podle nich by stroje stály, nebo jely pořád
    const vidi = new Map(cidla(c).map(q => [q.i || '', skl(q.i || '')]));
    Y.hodnoty.zasoba = i => vidi.get(i) ?? skl(i);
    const ch = new Set<string>(),
      /** kdo na co čeká, a není to: až to někdo doveze, pojede dvůr jinak */ ceka = (i: string) =>
        void (ITEMS[i] && !doslo.has(i) && ma(i) < 1 && ch.add(i));
    // hodiny, kdy se při zatemnění stojí, má na starosti rozdělení dne. Tady se měří, jak dvůr jede, když jet smí
    const rych = kdyzSmi(() => Object.create(G, { c: { value: c }, yard: { value: Y } }).yspeed?.() ?? 1),
      bez = (sec: number) => {
        for (let t = 0; t < sec; t += 10) {
          srovnej();
          Y.run(10, rych);
          for (const m of c.yard!.m) if (m.hp > 0 && Y.rt.get(m)?.st === 'ceka') ceka(Y.rt.get(m)!.miss);
          for (const h of Object.values(c.haly || {})) if (h.st?.startsWith('ceka:')) ceka(h.st.slice(5));
        }
      };
    // napřed se rozběhne, pak se měří. Malý dvůr déle, ať se trefí i pomalé stroje
    bez(80);
    Y.kyb.length = 0;
    Y.kyb.push(kybl());
    bez(clamp(60000 / (c.yard!.m.length + c.yard!.b.length), 130, 600));
    // bez hnojiva se nečeká, jen je z toho méně
    if (c.yard!.m.some(m => (m.k === 'pole' || m.k === 'sklenik') && m.hp > 0) && !HNOJIVA.some(i => ma(i) >= 1)) HNOJIVA.forEach(ceka);
    const { s: pohyb, m, v: vyz } = Y.zaMin(900);
    return { s: jen(pohyb), m: jen(m), v: vyz, ch: [...ch].sort() };
  });
}
/** Všechna čidla ve dvoře: na strojích, v halách i u signálů. */
const vsechnaCidla = (c: City): Cidlo[] => [
  ...(c.yard?.m || []).flatMap(m => m.kdy?.p || []),
  ...Object.values(c.haly || {}).flatMap(h => h.kdy?.p || []),
  ...(c.yard?.sig || []).flatMap(q => q?.p || [])
];
/** Ta, co hlídají zásobu ve skladu. */
const cidla = (c: City) => vsechnaCidla(c).filter(q => q.k === 'z' && ITEMS[q.i || '']);
/** Něco, co záleží na městě, spočítané tak, jako by tam hráč byl. */
function tam<T>(id: string, f: () => T): T {
  const b = S.city;
  S.city = id;
  try {
    return f();
  } finally {
    S.city = b;
  }
}
/** Den ve městě po kusech: [tma, jaká část dne, stojí se kvůli zatemnění]. Rozdělí se, jen když na tom ve dvoře někomu záleží. */
function castiDne(c: City): [boolean, number, boolean][] {
  const nocni = vsechnaCidla(c).some(q => q.k === 'n');
  if (!nocni && !stojiVTme(c.id, 0)) return [[false, 1, false]];
  const o: [boolean, number, boolean][] = [];
  tam(c.id, () => {
    for (let h = 0.25; h < 24; h += 0.5) {
      const n = nocni && tma(h) > 0.45,
        z = stojiVTme(c.id, h),
        p = o[o.length - 1];
      if (p && p[0] === n && p[2] === z) p[1] += 1 / 48;
      else o.push([n, 1 / 48, z]);
    }
  });
  return o;
}
/** Nejvýš tolik milisekund denně se smí měřit; obří dvůr dopočítá zbytek až zítra, ať cesta nestojí. */
const NEJDEL = 1500;
let mereno = 0;
function jakJede(G: Hra, id: string, doslo: Set<string>, plno: Set<string>, noc: boolean): Tok | null {
  const c = S.cities[id],
    P = PAM.get(c) || PAM.set(c, new Map()).get(c)!,
    L = skladV(id)!,
    // ústav jede podle toho, co se zkoumá: jaké výkresy to chce a jak dlouho trvá dávka
    u = c.yard?.m.some(m => m.k === 'ustav' && m.hp > 0) ? cil() : null,
    // co zrovna říkají čidla. Paměť mají stejnou, jako když u nich hráč stojí
    H = { zasoba: (i: string) => Math.floor(has(L, i) / kus(i)), T: tam(id, () => temp()) } as Parameters<typeof rekne>[1],
    rika = vsechnaCidla(c)
      .filter(q => q.k === 'z' || q.k === 't')
      .map(q => +rekne(q, H))
      .join(''),
    k = [
      cisloObd(),
      [...doslo].sort(),
      [...plno].sort(),
      (noc ? 'n' : 'd') + rika + (S.cities[obecM(id)]?.vyhl === 'brigada' ? 'b' : ''),
      ...(u === null ? [] : [u ? u.b + u.t : '-']),
      'd' + otisk(c)
    ].join('|'),
    // co tehdy chybělo a teď je: platilo to za jiných okolností
    plati = (ch?: string[]) => !ch?.some(i => volne(L, i) / kus(i) >= 2);
  let q = P.get(k);
  if (q && !plati(q.ch)) q = undefined;
  if (!q && c.tokK === k && plati(c.tokC)) P.set(k, (q = { s: c.tok || {}, m: c.tokM || {}, v: c.tokV || 0, ch: c.tokC }));
  if (!q) {
    if (mereno > NEJDEL) return null;
    const t0 = performance.now();
    try {
      q = zkusDvur(G, id, doslo, plno, noc);
    } catch (e) {
      // cesta se kvůli tomu nesmí zastavit, dvůr pojede podle posledního údaje
      console.error('CHYBA přeměření dvora', id, e);
      q = { s: c.tok || {}, m: c.tokM || {}, v: c.tokV || 0 };
    }
    mereno += performance.now() - t0;
    P.set(k, q);
    delete c.tokK;
  }
  if (c.tokK !== k) {
    zapis(c, q);
    c.tokK = k;
  }
  return q;
}
/** Co na dvoře stojí a co z toho běhá: když se cokoliv rozbije, spraví nebo zmizí, jede dvůr jinak a musí se přeměřit. */
const otisk = (c: City) => hash((c.yard?.m || []).map(m => `${m.id}${m.k}${m.hp > 0 ? 1 : 0}${m.rec ?? ''}/${m.lv || 0}`).join());
/** Za jak dlouho některé čidlo změní názor a o kolik se do té doby zásoba pohne. */
function prepne(c: City, q: Tok, mimo: Set<string>): { t: number; i: string; x: number } | null {
  let o: { t: number; i: string; x: number } | null = null;
  const L = skladV(c.id)!;
  for (const z of cidla(c)) {
    const i = z.i!,
      v = q.s[i] || 0;
    if (Math.abs(v) <= MALO || mimo.has(i)) continue;
    const h = Math.floor(has(L, i) / kus(i)),
      [n, m] = meze(z),
      pod = (z.o || -1) < 0,
      // kladné = musí přibýt, záporné = musí ubýt
      x = pod ? (z.on ? m - h : n - 1 - h) : z.on ? m - h : n + 1 - h;
    if (x * v <= 0) continue;
    const t = x / v;
    if (!o || t < o.t) o = { t, i, x: Math.abs(x) };
  }
  return o;
}
/** Dva způsoby, jak dvůr jede, promíchané: `w` z prvního, zbytek z druhého. */
function smichej(a: Tok, b: Tok, w: number): Tok {
  const f = (p: Record<string, number>, r: Record<string, number>) => {
    const o: Record<string, number> = {};
    for (const i of new Set([...Object.keys(p), ...Object.keys(r)])) o[i] = (p[i] || 0) * w + (r[i] || 0) * (1 - w);
    return o;
  };
  return { s: f(a.s, b.s), m: f(a.m, b.m), v: a.v * w + b.v * (1 - w) };
}
/** Kolikrát za den smí čidlo přepnout doopravdy; potom už se počítá, že stroj drží zásobu na hranici. */
const PREPNUTI = 4;
/** Jeden den jednoho dvora: jede, dokud něco nedojde, není po strop nebo nepřepne čidlo, a pak jede dál to, čemu to nevadí. `dal` = přibylo do skladu. */
function denJednoho(G: Hra, id: string, dal: (i: string, n: number) => void) {
  const c = S.cities[id],
    L = skladV(id)!,
    ma = (i: string) => volne(L, i) / kus(i),
    d0 = (c.tokK || '').split('|')[1] || '',
    dnes = new Set<string>(),
    doslo = new Set(d0.split(',').filter(i => ITEMS[i] && ma(i) < 2)),
    plnoJe = () => new Set(Object.keys(c.lim || {}).filter(i => ITEMS[i] && ma(i) >= limV(c, i)!)),
    cele = (x: number) => Math.floor(x + R()),
    casti = castiDne(c),
    /** kolikrát které čidlo dnes přepnulo a jak dvůr jel předtím */ krat = new Map<string, number>(),
    den: Record<string, number> = {};
  let vyz = 0,
    prep = 0,
    michano = false,
    posl: { i: string; q: Tok } | null = null;
  dohotov();
  for (const [noc, cast, stoji] of casti) {
    if (stoji) continue;
    let zb = MIN_DEN * cast;
    for (let n = 0; n < 8 + vyz + prep && zb > 0.01; n++) {
      const plno = plnoJe();
      for (const i of dnes) if (limV(c, i) != null && !doslo.has(i)) plno.add(i);
      let q = jakJede(G, id, doslo, plno, noc);
      if (!q) return;
      const mimo = new Set<string>();
      if (posl && (krat.get(posl.i) || 0) >= PREPNUTI) {
        const a = posl.q.s[posl.i] || 0,
          b = q.s[posl.i] || 0;
        // sem a tam přes tutéž hranici: stroj jede tolik, kolik je potřeba, a zásoba stojí
        if (a * b < 0) {
          q = smichej(posl.q, q, b / (b - a));
          q.s[posl.i] = 0;
          michano = true;
        }
        mimo.add(posl.i);
      }
      posl = null;
      let t = zb,
        kdo = '',
        presne = 0;
      // dokončený výzkum uprostřed dne: dál se jede podle toho, co je na řadě po něm
      const u = q.v > 0 ? cil() : undefined,
        hotov = u ? Math.max(0, davek(u) - hotovoD(u)) / q.v : Infinity;
      if (hotov < t && vyz < 12) ((t = hotov), vyz++);
      if (n < 7 + vyz + prep)
        for (const [i, v] of Object.entries(q.s)) {
          const l = limV(c, i),
            x = v < -MALO && !doslo.has(i) ? ma(i) / -v : v > MALO && l != null && !plno.has(i) ? (l - ma(i)) / v : Infinity;
          if (x < t) ((t = Math.max(0, x)), (kdo = i));
        }
      const z = prep < 40 ? prepne(c, q, mimo) : null;
      if (z && z.t < t) {
        ((t = z.t), (kdo = ''), (presne = z.x));
        krat.set(z.i, (krat.get(z.i) || 0) + 1);
        posl = { i: z.i, q };
        prep++;
      }
      for (const [i, v] of Object.entries(q.s)) {
        const x = posl?.i === i ? presne : i === kdo && v < 0 ? ma(i) : cele(Math.abs(v) * t);
        if (!x) continue;
        if (v < 0) {
          den[i] = (den[i] || 0) - Math.min(ma(i), x);
          spend([L], i, Math.min(volne(L, i), x * kus(i)));
          continue;
        }
        den[i] = (den[i] || 0) + x;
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
  // střídá se to během dne: přehled a trasy potřebují celý den, ne jeho poslední kus
  if (michano || casti.length > 1) {
    c.tokD = {};
    for (const [i, x] of Object.entries(den)) if (Math.abs(x) >= 0.5) c.tokD[i] = Math.round((x / MIN_DEN) * 1000) / 1000;
  } else delete c.tokD;
}
/** Jeden den dvorů, u kterých hráč není. cesta = hráč je na cestě, počítá se i město, kam jede. */
export function denDvoru(G: Hra, N: string[], cesta = false) {
  const sum = new Map<string, number>();
  let n = 0;
  mereno = 0;
  for (const [id, c] of Object.entries(S.cities)) {
    if (id === S.city && !cesta) continue;
    if (c.tok && dvurZije(c)) {
      n++;
      denJednoho(G, id, (i, m) => (id === domov() ? sum.set(i, (sum.get(i) || 0) + m) : doTydne(i, m)));
    }
    normaPryc(G, c, N);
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

// Koleje: síť úseků, co stojí oprava a kdo s ní pomůže, osobní vlaky po hotové trati a kde který vlak právě je.
// Opravený úsek zůstane opravený navždy: nikdo na něm nepřepadá, vlaky po něm jezdí samy a sveze se po něm i hráč.
import { volniTu, zdravy } from './parta';
import { S, dayN, stat, volne, it, cityS, prizen, um, clamp, spend, svoje, horsi, St, sviti } from '../core/state';
import { ITEMS } from '../data/items';
import { mn } from '../core/rod';
import { hash } from '../core/rng';
import { misto, kMestu, odVlaku } from '../data/mista';
import { CITIES, MESTO } from '../data/cities';
import { KRAJ } from '../data/kraje';
import { AUT } from '../data/auta';
import TRATE from '../../assets/trate.json';
import { Zast, usekZ, zastM } from '../data/zastavky';
import { IX } from './svaz';
import { Auto, autaTu, plat, poRuce, skladMesta, smena, zHromad, type Kam, bezSverenych } from './obchod';
import { cvic } from './vyvoj';
import { zapis } from './denik';

// ——— síť ———
export type Usek = [string, string, number, number[]];
const US = TRATE as unknown as Usek[],
  /** Klíč úseku. Zastávka leží uprostřed úseku a patří k němu celá. */
  klic = (a: string, b: string): string => {
    const z = zastM(a) || zastM(b);
    return z ? usekZ(z) : IX[a] < IX[b] ? a + '|' + b : b + '|' + a;
  },
  UK: Record<string, Usek> = Object.fromEntries(US.map(u => [klic(u[0], u[1]), u])),
  SOUS: Record<string, string[]> = {};
for (const [a, b] of US) {
  (SOUS[a] ||= []).push(b);
  (SOUS[b] ||= []).push(a);
}
export const naTrati = (id: string) => !!SOUS[id] || !!zastM(id);
export const sousedi = (id: string) => {
  const z = zastM(id);
  return z ? [z.a, z.b] : SOUS[id] || [];
};
export const useky = () => US;
/** Kde na úseku místo leží, 0 až 1 od prvního města klíče. */
export const podilU = (id: string, k: string) => zastM(id)?.p ?? (k.startsWith(id + '|') ? 0 : 1);
/** Úsek mezi dvěma místy vedle sebe. Když je jedno z nich zastávka, je to jen jeho kus. */
export const usek = (a: string, b: string): Usek => {
  const k = klic(a, b),
    u = UK[k];
  if (!u || (!zastM(a) && !zastM(b))) return u;
  return [a, b, u[2] * Math.abs(podilU(a, k) - podilU(b, k)), []];
};
export const trate = () => (S.trate ||= []);
export const klicTrati = klic;
export const opraveno = (a: string, b: string) => trate().includes(klic(a, b));
/** Vede z města aspoň jeden hotový úsek? */
/** Stojí na trati mezi dvěma místy zátaras nebo závěj? Kdo jede jen k ní, ten projede. */
export function zatarM(a: string, b: string) {
  if (!S.zatar?.length) return;
  const k = klic(a, b),
    x = S.zatar.find(q => q.k === k),
    p = x && zastM(x.z)?.p;
  if (!x || p == null) return;
  const u = podilU(a, k),
    v = podilU(b, k);
  return p > Math.min(u, v) && p < Math.max(u, v) ? x : undefined;
}
/** Co na té cestě leží přes trať, a jen na kusu, který se doopravdy jede. `cil` = i to, co leží přesně tam, kde se zastaví. */
export const naCesteZ = (L: string[], cil = false) =>
  (S.zatar || []).filter(x =>
    L.some((m, i) => {
      if (!i || klic(L[i - 1], m) !== x.k) return false;
      const p = zastM(x.z)?.p,
        v = podilU(m, x.k);
      return p != null && ((p - podilU(L[i - 1], x.k)) * (v - p) > 0 || (cil && i === L.length - 1 && p === v));
    })
  );
export const prujezdno = (a: string, b: string) => opraveno(a, b) && !zatarM(a, b);
export const jezdiVlaky = (id: string) => sousedi(id).some(v => prujezdno(id, v));
export interface PoKoleji {
  km: number;
  /** kolik z toho je rozbitých */ roz: number;
  L: string[];
}
/** Nejrychlejší cesta po kolejích. jenHotove = jen po opravených úsecích; k = kolikrát pomaleji se jede po rozbité trati. */
export function poKolejich(a: string, b: string, jenHotove = true, k = 1.6, pres = false): PoKoleji | null {
  const za = zastM(a),
    zb = zastM(b);
  if (!za && !zb) return mezi(a, b, jenHotove, k, pres);
  if (a === b) return { km: 0, roz: 0, L: [a] };
  // zastávka je uprostřed úseku: jede se z ní na jeden nebo druhý konec, a co je na stejném úseku, tam rovnou
  let nej: PoKoleji | null = null,
    nejV = 1e9;
  const zkus = (L: string[], c: PoKoleji | null) => {
    if (!c) return;
    let { km, roz } = c;
    const T = [...L.slice(0, L.indexOf('*')), ...c.L, ...L.slice(L.indexOf('*') + 1)];
    for (const [x, y] of [za ? [T[0], T[1]] : null, zb ? [T[T.length - 2], T[T.length - 1]] : null].filter(Boolean) as [string, string][]) {
      const q = usek(x, y)[2],
        ok = opraveno(x, y);
      if ((jenHotove && !ok) || (!pres && zatarM(x, y))) return;
      km += q;
      if (!ok) roz += q;
    }
    const v = km + roz * (k - 1);
    if (v < nejV) ((nejV = v), (nej = { km: Math.round(km), roz: Math.round(roz), L: T }));
  };
  if (za && zb && usekZ(za) === usekZ(zb)) {
    const ok = opraveno(a, b),
      q = Math.round(usek(a, b)[2]);
    if ((ok || !jenHotove) && (pres || !zatarM(a, b))) return { km: q, roz: ok ? 0 : q, L: [a, b] };
    return null;
  }
  for (const x of za ? [za.a, za.b] : [a])
    for (const y of zb ? [zb.a, zb.b] : [b]) {
      if (za && zb && x === y) zkus([a, '*', b], { km: 0, roz: 0, L: [x] });
      else if (x === y) zkus([...(za ? [a] : []), '*', ...(zb ? [b] : [])], { km: 0, roz: 0, L: [x] });
      else zkus([...(za ? [a] : []), '*', ...(zb ? [b] : [])], mezi(x, y, jenHotove, k, pres));
    }
  return nej;
}
/** Totéž mezi dvěma městy. */
function mezi(a: string, b: string, jenHotove: boolean, k: number, pres: boolean): PoKoleji | null {
  if (!SOUS[a] || !SOUS[b]) return null;
  const D: Record<string, number> = { [a]: 0 },
    F: Record<string, string> = {},
    Q = new Set([a]),
    hot = new Set<string>(),
    HO = new Set(trate());
  while (Q.size) {
    let u = '',
      m = 1e9;
    for (const q of Q) if (D[q] < m) ((m = D[q]), (u = q));
    Q.delete(u);
    hot.add(u);
    if (u === b) {
      const L = [b];
      while (L[0] !== a) L.unshift(F[L[0]]);
      let km = 0,
        roz = 0;
      for (let i = 1; i < L.length; i++) {
        const q = usek(L[i - 1], L[i])[2];
        km += q;
        if (!HO.has(klic(L[i - 1], L[i]))) roz += q;
      }
      return { km: Math.round(km), roz: Math.round(roz), L };
    }
    for (const v of SOUS[u]) {
      if (hot.has(v)) continue;
      const ok = HO.has(klic(u, v));
      if ((jenHotove && !ok) || (!pres && S.zatar?.length && zatarM(u, v))) continue;
      const w = D[u] + usek(u, v)[2] * (ok ? 1 : k);
      if (w < (D[v] ?? 1e9)) {
        D[v] = w;
        F[v] = u;
        Q.add(v);
      }
    }
  }
  return null;
}
/** Rozbité úseky na cestě, od nejbližšího. */
export const rozbiteNa = (L: string[]): [string, string][] =>
  L.slice(1)
    .map((b, i) => klic(L[i], b))
    .filter((q, i, A) => A.indexOf(q) === i && !trate().includes(q))
    .map(q => q.split('|') as [string, string]);

// ——— oprava ———
export interface Pomoc {
  ic: string;
  cs: string;
  t: string;
  /** jakou část materiálu přinesou */ mat: number;
  lidi: number;
}
/** Kdo na úseku přiloží ruku k dílu. */
export function pomocnici(a: string, b: string): Pomoc[] {
  const L: Pomoc[] = [],
    // kdo sotva stojí, ten s kolejnicí nehne
    p = S.parta.filter(zdravy).length;
  if (p) L.push({ ic: 'people', cs: mn(p, 'parťák', 'parťáci', 'parťáků'), t: 'Kdo z party je na nohou.', mat: 0, lidi: p });
  for (const m of [a, b])
    if (sviti(m)) L.push({ ic: 'bulb', cs: misto(m)!.cs, t: 'Město svítí. Lidé přijdou sami a pražce přinesou.', mat: 0.2, lidi: 3 });
  if (prizen('odbory') >= 1) L.push({ ic: 'odbory', cs: 'Odbory', t: 'Pošlou četu i materiál.', mat: 0.33, lidi: 2 });
  return L;
}
/** Kolik toho je na trať po ruce. Kolejnice z válcovny dá tolik co pět kusů oceli. */
export const naTrat = (i: string) => bezSverenych(i) + (i === 'ocel' ? bezSverenych('kolej') * 5 : 0);
export interface CenaUseku {
  km: number;
  co: [string, number][];
  /** za kolik dní to zvládne četa sama */ dni: number;
  /** kolik dní to přidá, když se spravuje cestou */ sam: number;
  pom: Pomoc[];
}
/** Co stojí oprava úseku a jak dlouho trvá. */
export function cenaUseku(a: string, b: string): CenaUseku {
  const km = usek(a, b)[2],
    pom = pomocnici(a, b),
    k = pom.reduce((q, p) => q * (1 - p.mat), 1),
    lidi = pom.reduce((q, p) => q + p.lidi, 0);
  return {
    km,
    pom,
    dni: Math.max(1, Math.ceil(km / (95 + 40 * lidi))),
    sam: km / ((um('mecDilna') ? 260 : 200) + 60 * lidi),
    co: [
      ['ocel', Math.ceil((km / 20) * k)],
      ['prkna', Math.ceil((km / 11) * k)],
      ['hrebiky', Math.ceil((km / 11) * k)]
    ]
  };
}
/** Odkud se bere materiál, v tomhle pořadí: sklad, batoh, auta. Ve vlaku jeho náklad, sklad města za oknem a batoh až nakonec. */
export const mistaM = (): [Kam, St[]][] => {
  const m = skladMesta();
  return m
    ? [['sklad', S.store], ['mesto', m], ['batoh', S.inv]] // prettier-ignore
    : [['sklad', S.store], ['batoh', S.inv], ...autaTu().map(a => [a.id, a.nak] as [Kam, St[]])]; // prettier-ignore
};
export const zKterych = (): St[][] => mistaM().map(q => q[1]);
/** Která výbava padne na práci: nejhorší kusy ze všeho po ruce, ať leží kdekoliv. */
export const kteraVystroj = (i: string, n: number): [Kam, St[], St][] =>
  mistaM()
    .flatMap(([k, l]) => l.filter(s => s.i === i && !svoje(s)).map(s => [k, l, s] as [Kam, St[], St]))
    .sort((a, b) => horsi(a[2], b[2]))
    .slice(0, n);
/** Odkud se těch `n` kusů opravdu vezme: místo a kolik z něj. */
export function odkud(i: string, n: number): [Kam, number][] {
  const o: [Kam, number][] = [];
  if (ITEMS[i]?.slot) {
    for (const [k] of kteraVystroj(i, n)) {
      const q = o.find(x => x[0] === k);
      if (q) q[1]++;
      else o.push([k, 1]);
    }
    return o;
  }
  const M = mistaM();
  for (const [l, m] of zHromad(
    M.map(q => q[1]),
    i,
    n
  ))
    o.push([M.find(q => q[1] === l)![0], m]);
  return o;
}
/** Z ruky do ruky, ve stejném pořadí. */
export function zMist(i: string, n: number) {
  // výbava není zboží na kila: vybírá se kus po kuse ze všech míst najednou
  if (ITEMS[i]?.slot) return void spend(zKterych(), i, n);
  for (const [l, m] of zHromad(zKterych(), i, n)) spend([l], i, m);
}
/** Rozpisy víc úseků sečtené do jednoho. */
export function sectiRozpis(R: [string, number][][]): [string, number][] {
  const co = new Map<string, number>();
  for (const r of R) for (const [i, n] of r) co.set(i, (co.get(i) || 0) + n);
  return [...co];
}
/** Zaplatí víc úseků najednou: co z kolejnice zbude na jednom, to se položí na dalším. Stojí to přesně tolik, kolik říká plán. Vrátí, co se vzalo. */
export const zaplatUseky = (U: [string, string][]) => zaplatRozpis(sectiRozpis(U.map(([a, b]) => cenaUseku(a, b).co)));
/** Kolejnice, které rozpis chce samy za sebe, už nenahradí ocel. */
const kolejiNaOcel = (co: [string, number][], ma = bezSverenych) => Math.max(0, ma('kolej') - (co.find(q => q[0] === 'kolej')?.[1] || 0));
/** Rozpis stavby u trati: věc, kolik jí chce a kolik jí na to je po ruce. */
export const rozpis = (co: [string, number][]): [string, number, number][] =>
  co.map(([i, n]) => [i, n, bezSverenych(i) + (i === 'ocel' ? kolejiNaOcel(co) * 5 : 0)]);
/** Čím se rozpis zaplatí, když je po ruce `ma`: ocel napřed kolejnicemi, které zbývají, pak kusy. */
export function cimZaplatit(co: [string, number][], ma: (i: string) => number): [string, number][] {
  const o: [string, number][] = [];
  for (const [i, n] of co) {
    let zb = n;
    if (i === 'ocel') {
      const vol = kolejiNaOcel(co, ma);
      let k = Math.min(vol, Math.floor(zb / 5));
      zb -= k * 5;
      if (zb > ma('ocel') && vol > k) {
        k++;
        zb = 0;
      }
      if (k) o.push(['kolej', k]);
    }
    if (zb) o.push([i, zb]);
  }
  return sectiRozpis([o]);
}
/** Vezme materiál podle rozpisu. Vrátí, čím se doopravdy platilo. */
export function zaplatRozpis(co: [string, number][]): [string, number][] {
  const L = cimZaplatit(co, bezSverenych);
  for (const [i, n] of L) zMist(i, n);
  return L;
}
/** Který materiál na úsek chybí; prázdné = je všechno. */
export const chybiNa = (a: string, b: string): [string, number][] =>
  cenaUseku(a, b)
    .co.map(([i, n]) => [i, n - naTrat(i)] as [string, number])
    .filter(q => q[1] > 0);
/** Kdo nemá koho poslat, najme železničáře. Vlastní lidé jdou zadarmo; kde rubly neberou, tam se nikdo najmout nedá. */
export const mzda = (a: string, b: string) => (cetaLidi(a, b) ? 0 : Math.max(20, Math.round((usek(a, b)[2] * 1.2) / 10) * 10));
/** Proč na úsek četu poslat nejde; prázdné = jde to. */
export function nejdeCeta(a: string, b: string): string {
  if (opraveno(a, b)) return 'Už jezdí';
  if (naPraci(a, b)) return 'Už se na ní dělá';
  const ch = chybiNa(a, b)[0];
  if (ch) return `Chybí ${it(ch[0]).cs.toLowerCase()} ${ch[1]}×`;
  const m = mzda(a, b);
  return m && smena() ? 'Nemáš koho poslat. Vlak si trať spraví cestou' : m > S.rub ? 'Nemáš na mzdu' : '';
}
/** Kolik dní zbývá četě na úseku: hotovo je vždycky o půlnoci. */
export const cetaZa = (p: { do: number }) => Math.max(0, p.do - 1 - S.t / 1440);
/** Kolik lidí jde na trať poslat z místa, kde hráč stojí: parta, lidé doma nebo ze svítícího města na konci úseku. Kdo sedí ve vlaku, tomu lidi z města pod ním nezmizí. */
export const cetaLidi = (a: string, b: string) =>
  (S.vlak?.j ? 0 : volniTu(S.cities[odVlaku(S.city)] || cityS())) + pomocnici(a, b).reduce((q, p) => q + p.lidi, 0);
/** Na úseku už dělá četa: materiál má zaplacený, podruhé ho nikdo dávat nebude. */
export const naPraci = (a: string, b: string) => (S.prace || []).find(p => p.typ === 'trat' && p.k === klic(a, b));
/** Pošle na úsek četu. Jde to jen tam, kde je koho poslat; jinak si ho hráč spraví cestou. */
export function opravUsek(a: string, b: string): string {
  return nejdeCeta(a, b) || opravUseky([[a, b]]);
}
/** Kudy se odsud dá po trati: z každé strany celá linka až k nejbližší výhybce nebo na konec kolejí. */
export function smery(m: string): string[][] {
  return sousedi(m).map(b => {
    const L = [m, b];
    while (L.length < 9) {
      const [od, tu] = L.slice(-2),
        dal = sousedi(tu).filter(x => klic(tu, x) !== klic(od, tu));
      if (dal.length !== 1 || L.includes(dal[0])) break;
      L.push(dal[0]);
    }
    return L;
  });
}
/** Celá trať dopředu: na čem se dělá, co nikdo nespravuje a co by to všechno dohromady stálo. */
export interface CelaTrat {
  /** všechny úseky linky */ n: number;
  /** rozbité, na kterých nikdo nedělá */ U: [string, string][];
  /** na těch dělá četa; kdy bude poslední hotový */ prace: { a: string; b: string; do: number; od?: number }[];
  /** kolik kilometrů je rozbitých */ km: number;
  /** na kolik prvních úseků je teď materiál i mzda */ na: number;
}
export function celaTrat(L: string[]): CelaTrat {
  const o: CelaTrat = { n: 0, U: [], prace: [], km: 0, na: 0 },
    byl = new Set<string>();
  for (let i = 1; i < L.length; i++) {
    const [a, b] = klic(L[i - 1], L[i]).split('|'),
      k = klic(a, b);
    if (byl.has(k)) continue;
    byl.add(k);
    o.n++;
    if (opraveno(a, b)) continue;
    const p = naPraci(a, b);
    o.km += usek(a, b)[2];
    if (p) o.prace.push({ a, b, do: p.do, od: p.od });
    else o.U.push([a, b]);
  }
  o.na = naKolikUseku(o.U);
  return o;
}
/** Co chtějí úseky dohromady. Čety pracují vedle sebe, takže je hotovo, až skončí ta nejpomalejší. */
export function cenaVice(U: [string, string][]): { co: [string, number][]; dni: number; mzda: number } {
  const M = new Map<string, number>();
  let dni = 0,
    m = 0;
  for (const [a, b] of U) {
    const c = cenaUseku(a, b);
    for (const [i, n] of c.co) M.set(i, (M.get(i) || 0) + n);
    dni = Math.max(dni, c.dni);
    m += mzda(a, b);
  }
  return { co: [...M], dni, mzda: m };
}
/** Co na úseky dohromady chybí: krátká věta, nebo nic. */
export function chybiVice(U: [string, string][]): string {
  const c = cenaVice(U),
    ch = c.co.map(([i, n]) => [i, n - naTrat(i)] as const).filter(q => q[1] > 0);
  if (ch.length) return 'chybí ' + ch.map(([i, n]) => `${it(i).cs.toLowerCase()} ${n}×`).join(', ');
  return c.mzda && smena() ? 'nemáš koho poslat' : c.mzda > S.rub ? 'nemáš na mzdu' : '';
}
/** Na kolik úseků od začátku je teď po ruce materiál i mzda. */
function naKolikUseku(U: [string, string][]): number {
  for (let n = U.length; n > 0; n--) {
    const c = cenaVice(U.slice(0, n));
    if (c.co.every(([i, k]) => naTrat(i) >= k) && (!c.mzda || (!smena() && c.mzda <= S.rub))) return n;
  }
  return 0;
}
/** Pošle čety na víc úseků najednou. Vrátí 'ok', nebo proč to nejde: buď vyrazí všechny za cenu z karty, nebo se nestane nic. */
export function opravUseky(U: [string, string][]): string {
  U = U.filter(([a, b], i) => !opraveno(a, b) && !naPraci(a, b) && U.findIndex(q => klic(...q) === klic(a, b)) === i);
  if (!U.length) return 'Už jezdí';
  if (naKolikUseku(U) < U.length) return U.map(u => nejdeCeta(...u)).find(Boolean) || 'Na všechny úseky to nestačí';
  const { mzda: m, co } = cenaVice(U),
    P = U.map(([a, b]) => ({ typ: 'trat' as const, k: klic(a, b), do: dayN() + cenaUseku(a, b).dni, od: dayN() }));
  if (!plat(m)) return 'Nemáš na mzdu';
  zaplatRozpis(co);
  (S.prace ||= []).push(...P);
  for (const _ of U) cvic('mec', 60, 'trat');
  return 'ok';
}
/** Úsek je hotový, jednou provždy. Vrátí zprávu. */
export function hotovyUsek(k: string): string {
  const [a, b] = k.split('|');
  if (!trate().includes(k)) {
    trate().push(k);
    stat('trate');
    zapis('kolej', `Koleje ${misto(a)!.cs} – ${misto(b)!.cs}`);
  }
  S.prace = (S.prace || []).filter(p => p.k !== k);
  return `Koleje ${misto(a)!.cs} – ${misto(b)!.cs} jsou hotové. Jezdí tam vlaky`;
}

// ——— stará pára: v každém kraji stojí jedna v depu ———
/** Město, kde v depu stojí parní lokomotiva kraje. Kde to je, řeknou železničáři, jakmile po trati něco jezdí. */
export const depo = (kraj: string) => jednou('p', kraj, depoZ);
/** Kde který stroj stojí, se za hru nemění: hledá se jednou, ne při každém překreslení mapy. */
const DEPA = new Map<string, string | undefined>();
function jednou(t: string, kraj: string, f: (k: string) => string | undefined): string | undefined {
  const k = `${t}/${S.seed}/${kraj}`;
  if (!DEPA.has(k)) DEPA.set(k, f(kraj));
  return DEPA.get(k);
}
function depoZ(kraj: string): string | undefined {
  const z = KRAJ[kraj]?.start,
    L = CITIES.filter(c => c.kraj === kraj && naTrati(c.id) && c.id !== z)
      // zátaras ani závěj depo nepřestěhuje: měří se trať, ne to, co na ní zrovna leží
      .map(c => [c.id, z ? (poKolejich(z, c.id, false, 1, true)?.km ?? 1e5) : 0] as const)
      .sort((a, b) => a[1] - b[1] || IX[a[0]] - IX[b[0]]);
  return L.length ? L[hash('depo' + S.seed + kraj) % Math.min(3, L.length)][0] : undefined;
}
/** Město, kde v kraji stojí odstavený diesel: v jiném depu než stará pára. V malém kraji žádný není. */
export const depoD = (kraj: string) => jednou('d', kraj, depoDZ);
function depoDZ(kraj: string): string | undefined {
  const z = KRAJ[kraj]?.start,
    p = depo(kraj),
    L = CITIES.filter(c => c.kraj === kraj && naTrati(c.id) && c.id !== z && c.id !== p).sort((a, b) => b.pop - a.pop || IX[a.id] - IX[b.id]);
  return L.length > 1 ? L[hash('diesel' + S.seed + kraj) % Math.min(3, L.length)].id : undefined;
}
/** Kraje na trati: po prvním opraveném úseku se proslechne, kde stojí jejich pára. Vrátí zprávy. */
export function rekniDepo(k: string): string[] {
  const N: string[] = [];
  for (const m of k.split('|')) {
    const kr = MESTO[m]?.kraj,
      d = kr && depo(kr);
    if (!d || S.depa?.includes(d) || S.cities[d]) continue;
    (S.depa ||= []).push(d);
    N.push(`Železničáři říkají, že v depu stojí stará pára: ${misto(d)!.cs}`);
  }
  return N;
}

/** Na nádraží se o staré páře ví: železničáři řeknou, ve kterém depu v kraji stojí. */
export function ptejSeNaDepo() {
  const m = kMestu(S.city),
    d = MESTO[m] && depo(MESTO[m].kraj);
  if (d && d !== m && !S.depa?.includes(d) && !S.cities[d]) (S.depa ||= []).push(d);
}

// ——— osobní vlaky ———
/** Vlak, který nepatří nikomu. V nabídce dopravy vypadá jako auto, ale nic se v něm nedá nechat. */
const SPOJ1: Auto = { id: 'spoj', t: 'spoj', kde: '', st: 100, nak: [], up: [] };
export const SPOJ = (): Auto => ((SPOJ1.kde = S.city), (SPOJ1.nak = []), (SPOJ1.zs = S.zs), SPOJ1);
/** Vlak, který hráči nepatří: osobní nebo expres. */
export const jeSpoj = (a?: Auto | null) => a?.t === 'spoj' || a?.t === 'expres';
/** Jízdenka pro hráče a partu. Kde se platí věcmi, vozí zadarmo. */
export const jizdne = (km: number, expres = false) => (smena() ? 0 : Math.max(1, Math.round(km * (expres ? 0.07 : 0.045) * (1 + S.parta.length))));
/** Co se do osobního vlaku vejde s sebou: kolo, sáně a ruční drezína. */
export const doVagonu = () => autaTu().filter(a => ['kolo', 'sane', 'sobi', 'drezina'].includes(a.t));
/** Co s hráčem osobním vlakem opravdu pojede: všechno, dokud neřekl, že to má zůstat tady. */
export const veVoze = () => (S.zavaz === 0 ? [] : doVagonu());

/** O kolik rychleji vlak jede, když se nepočítá čekání: kilometry za den v katalogu jsou i s ním. */
export const JIZDA = 1.3;
const KM = (AUT.spoj.km * JIZDA) / 1440,
  STOJI = 34;
export interface VlakTed {
  /** odkud a kam právě jede */ a: string;
  b: string;
  /** kde na úseku je, 0 až 1 */ t: number;
  kind: 'osobni' | 'nakladni' | 'muj' | 'expres';
  /** stojí v nádraží v b */ stoji?: boolean;
}
interface Spoj {
  k: string;
  nakl: boolean;
  /** minut jízdy */ T: number;
  /** posun jízdního řádu */ f: number;
}
let klicS = '',
  /** ze kterých tratí se jízdní řád počítal: jiná načtená hra má jiné, i když jich je stejně */ tratiS: string[] | null = null,
  SP: Spoj[] = [];
/** Po kolika hodinách má na nádraží něco přijet: na dlouhém úseku se otáčí víc vlaků za sebou. */
const PO = 300;
/** Vlaky, které jezdí samy: na každém opraveném úseku jeden až čtyři osobní, někde i nákladní. */
function spoje(): Spoj[] {
  const T = trate(),
    k = S.seed + '/' + T.length + '/' + (S.zatar || []).map(z => z.k).join();
  if (k === klicS && T === tratiS) return SP;
  klicS = k;
  tratiS = T;
  SP = [];
  for (const u of T) {
    const q = UK[u];
    if (!q || S.zatar?.some(z => z.k === u)) continue;
    const h = hash(u + S.seed),
      P = 2 * (q[2] / KM + STOJI),
      n = clamp(Math.round(P / PO), 1, 4);
    for (let i = 0; i < n; i++) SP.push({ k: u, nakl: false, T: q[2] / KM, f: (h % 9973) + (i * P) / n });
    if (h % 3 === 0 && T.length > 2) SP.push({ k: u, nakl: true, T: (q[2] / KM) * 1.7, f: (h >> 5) % 9973 });
  }
  return SP;
}
/** Kde je vlak na svém úseku: tam, stojí, zpátky, stojí. */
function faze(s: Spoj, t: number): { t: number; tam: boolean; stoji: boolean; /** minut do další změny */ zb: number } {
  const P = 2 * (s.T + STOJI),
    x = (((t + s.f) % P) + P) % P;
  if (x < s.T) return { t: x / s.T, tam: true, stoji: false, zb: s.T - x };
  if (x < s.T + STOJI) return { t: 1, tam: true, stoji: true, zb: s.T + STOJI - x };
  if (x < 2 * s.T + STOJI) return { t: (x - s.T - STOJI) / s.T, tam: false, stoji: false, zb: 2 * s.T + STOJI - x };
  return { t: 1, tam: false, stoji: true, zb: P - x };
}
/** Všechny vlaky v Svazu v čase t (herní minuty): osobní, nákladní i ty na tvých trasách. */
export function vlakyTed(t = S.t): VlakTed[] {
  const L: VlakTed[] = [];
  for (const s of spoje()) {
    const [a, b] = s.k.split('|'),
      f = faze(s, t);
    L.push({ a: f.tam ? a : b, b: f.tam ? b : a, t: f.t, kind: s.nakl ? 'nakladni' : 'osobni', stoji: f.stoji || undefined });
  }
  for (const x of (S.trasy || []) as { auto: string; a: string; b: string; p: number; smer: 1 | -1; jede?: 1 }[]) {
    const v = ((S.auta || []) as Auto[]).find(q => q.id === x.auto);
    if (!v || AUT[v.t].kudy !== 'koleje') continue;
    const c = poKolejich(x.a, x.b);
    if (!c) continue;
    let zb = x.p * c.km;
    for (let i = 1; i < c.L.length; i++) {
      const km = usek(c.L[i - 1], c.L[i])[2];
      if (zb <= km || i === c.L.length - 1) {
        const p = clamp(zb / km);
        L.push(x.smer > 0 ? { a: c.L[i - 1], b: c.L[i], t: p, kind: 'muj', stoji: !x.jede || undefined } : { a: c.L[i], b: c.L[i - 1], t: 1 - p, kind: 'muj', stoji: !x.jede || undefined }); // prettier-ignore
        break;
      }
      zb -= km;
    }
  }
  return L;
}
export interface Prijezd {
  k: string;
  /** odkud jede, a kam se vrátí */ z: string;
  nakl: boolean;
  /** stojí tu ještě tolik minut; 0 = není tu */ stoji: number;
  /** přijede za tolik minut; 0 = už je tu */ za: number;
}
/** Ze kterého konce posledního úseku se po cestě L přijelo: tam se ten vlak zase vrátí. */
export function odkudVlak(L?: string[]): string {
  if (!L || L.length < 2) return '';
  const [x, y] = L.slice(-2),
    k = klic(x, y),
    [a, b] = k.split('|');
  return podilU(x, k) < podilU(y, k) ? a : b;
}
/** Kam míří osobní vlak, který teď stojí u nástupiště; prázdné = nestojí. Ví to nádraží, a to se sem hlásí samo. */
export function stojici(): string {
  return (stojici as { zeptej?: () => string }).zeptej?.() || '';
}
/** Za kolik minut ten vlak u nástupiště odjede. */
const stojiciDo = (): number => Math.max(0, (stojici as { kdy?: () => number }).kdy?.() || 0);
/** Za kolik minut odsud po trati k odjede osobní vlak směrem na z. Totéž číslo je na tabuli, na jízdence i v cestě. null = žádný. */
export function odjezdZa(k: string, z: string): number | null {
  if (stojici() === z) return stojiciDo();
  const nav = navicVlak(),
    p = podilU(S.city, k),
    L = spoje()
      .filter(s => s.k === k && !s.nakl)
      .map(s => {
        const P = 2 * (s.T + STOJI),
          tam = z === k.split('|')[1],
          // z konců se odjíždí, když se dostojí; malou zastávkou vlak projede podle toho, kde na úseku leží
          x = tam ? p * s.T : s.T + STOJI + (1 - p) * s.T;
        return (((x - S.t - s.f) % P) + P) % P;
      });
  if (nav?.z === z && !nav.nakl) L.push(nav.za + STOJI);
  return L.length ? Math.min(...L) : null;
}
/** Vlak navíc, který v jízdním řádu není: kdo do města zrovna přišel, tomu přijede brzo. Ví o něm nádraží. */
export function navicVlak(): { z: string; za: number; nakl: boolean } | null {
  return (stojici as { navic?: () => { z: string; za: number; nakl: boolean } | null }).navic?.() || null;
}
/** Jízdní řád nádraží: co stojí u nástupiště a co kdy přijede, od nejbližšího. */
export function jizdniRad(id: string, t = S.t): Prijezd[] {
  const m = kMestu(id);
  return spoje()
    .filter(s => s.k.split('|').includes(m))
    .map(s => {
      const [a, b] = s.k.split('|'),
        f = faze(s, t),
        /** konec, kde vlak je nebo kam míří */ cil = f.tam ? b : a,
        z = m === a ? b : a;
      if (cil === m) return { k: s.k, z, nakl: s.nakl, stoji: f.stoji ? f.zb : 0, za: f.stoji ? 0 : f.zb };
      return { k: s.k, z, nakl: s.nakl, stoji: 0, za: f.zb + (f.stoji ? 0 : STOJI) + s.T };
    })
    .sort((x, y) => x.za - y.za || y.stoji - x.stoji);
}

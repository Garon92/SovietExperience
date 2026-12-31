// Co si vzít na cestu s sebou: co kdo po hráči chce a kolik toho poveze, co na něj čeká v cíli a co se naloží jedním klikem.
import { S, jeZam, kg, maxKg, svoje, vahaKs, volne, zRuky } from '../core/state';
import type { St } from '../core/state';
import { objem } from '../data/zbozi';
import { autaTu, autoJm, kamy, nakladK, nespaleno, presunVec, skladMesta, vlakSklad, volnoNa } from './obchod';
import type { Auto, Kam } from './obchod';
import { naVlaku } from './souprava';
import { jeSpoj } from './koleje';

const bydlim = (id: string) => (S.cities[id]?.base.b ?? -1) >= 0;

export interface Chteji {
  i: string;
  /** kolik jich potřebují */ n: number;
  /** kolik jich v cíli bude: v batohu, v autě a co už tam leží */ ma: number;
  /** kolik z toho už leží v cíli */ tam?: number;
  /** kolik jich leží doma ve skladu */ sklad: number;
  /** má jich dost, ale zamčené */ zam?: 1;
  /** dává se to z ruky do ruky: zamčené se na to nebere */ dar?: 1;
  /** ve kterém voze to leží, když to nemá hráč u sebe */ kde?: string;
  /** stačí i něco jiného: celý výčet slovy */ nebo?: string;
  /** veze to jiný vůz než ten, který má většinu: jedním autem to nedojede */ jinde?: string;
}
/** Sklad, ze kterého se tu dá brát: doma ten pod okny, ve vlaku ten, který je za oknem. Náklad vlaku sám se sebou se nepřekládá. */
const zdrojK = (): Kam | '' => (naVlaku() ? (skladMesta() ? 'mesto' : '') : kamy().includes('sklad') ? 'sklad' : '');
/** Kolik kusů se z toho na tohle smí vzít. */
const smi = (L: St[], i: string, dar?: unknown) => (dar ? zRuky([L], i) : volne(L, i));
/** Kolik toho leží v cíli a bude tam po ruce: ve skladu, když tam hráč bydlí, a v autech, která tam nechal. */
export const vCili = (kam: string, i: string): number =>
  kam === S.city ? 0 : (bydlim(kam) ? volne(S.cities[kam]?.sklad || [], i) : 0) + autaTu(kam).reduce((n, a) => n + volne(a.nak, i), 0);
/**
 * Kolik z toho hráč poveze a kolik mu leží doma. `auto` = čím pojede; bez něj se vybere ten vůz, který jich veze nejvíc,
 * a co leží v jiném, to se nepočítá. `kam` = kam se jede, když se i tam dá brát z vlastního.
 */
export function coMam(L: [string, number][], auto?: Auto | null, darem: (i: string) => boolean = () => false, kam = ''): Chteji[] {
  const V = vlakSklad(),
    A: (Auto | null)[] = auto === undefined ? (V ? [V] : [null, ...autaTu()]) : [auto],
    z = zdrojK(),
    doma = z ? nakladK(z) : S.cities[S.dom || '']?.sklad || [],
    veze = (a: Auto | null) => (a ? [S.inv, a.nak] : [S.inv]),
    kolik = (a: Auto | null, i: string) => veze(a).reduce((x, N) => x + smi(N, i, darem(i)), 0),
    // napřed kolik druhů má celých, potom jak velkou část z ostatních
    plno = (a: Auto | null) => L.reduce((x, [i, n]) => x + (kolik(a, i) >= n ? 1000 : Math.min(1, kolik(a, i) / n)), 0),
    a = A.reduce((p, q) => (plno(q) > plno(p) ? q : p), A[0]);
  return L.map(([i, n]) => {
    const dar = darem(i) ? (1 as const) : undefined,
      veznu = kolik(a, i),
      tam = kam ? vCili(kam, i) : 0,
      o: Chteji = { i, n, ma: veznu + tam, sklad: smi(doma, i, dar) };
    if (tam) o.tam = tam;
    if (dar) o.dar = 1;
    if (dar && o.ma < n && veze(a).reduce((x, N) => x + volne(N, i), 0) >= n) o.zam = 1;
    if (auto === undefined && !V && a && smi(S.inv, i, dar) < Math.min(o.ma, n)) o.kde = autoJm(a);
    if (o.ma < n) {
      const b = A.find(b => b && b !== a && kolik(b, i) > veznu);
      if (b) o.jinde = autoJm(b);
    }
    return o;
  });
}
/** Má to celé, ale rozdělené: jedním vozem to nedojede. */
export const veDvou = (L: Chteji[]) => L.some(q => q.jinde) && L.every(q => q.ma >= q.n || q.jinde);
/** Víc oprav z jedné hromady: co spotřebuje první, na druhou už nezbude. Vrátí, co z toho vyjde na každou, a dohromady. */
export function rozdel(K: [string, number][][], auto?: Auto | null, kam = ''): { L: Chteji[][]; vse: Chteji[] } {
  const M = new Map<string, number>();
  for (const L of K) for (const [i, n] of L) M.set(i, (M.get(i) || 0) + n);
  const vse = coMam([...M], auto, undefined, kam),
    zb = new Map(vse.map(q => [q.i, q.ma]));
  return {
    vse,
    L: K.map(L =>
      L.map(([i, n]) => {
        const q = vse.find(x => x.i === i)!,
          ma = Math.min(n, zb.get(i)!);
        zb.set(i, zb.get(i)! - ma);
        return { ...q, n, ma };
      })
    )
  };
}
export interface Nakl {
  /** co se kam dá */ L: { i: string; dar?: 1; kam: Kam; n: number }[];
  /** kolik kusů celkem */ n: number;
  /** kolik kusů, které ve skladu jsou, se nikam nevejde */ zbude: number;
  /** kolik bude batoh vážit */ kg: number;
}
/** Rozmyslí, co z chybějícího se kam vejde: nejdřív do auta, zbytek do batohu. `lehce` = jen tolik, aby hráč nezpomalil. */
export function coVzit(L: Chteji[], auto?: Auto | null, lehce = false): Nakl {
  const z = zdrojK(),
    o: Nakl = { L: [], n: 0, zbude: 0, kg: kg() };
  if (!z) return o;
  const a = auto && !jeSpoj(auto) ? auto : null,
    kamA: Kam = a ? (a.nak === S.store ? 'sklad' : a.id) : '',
    strop = maxKg() * (lehce ? 1 : 1.25);
  let v = 0;
  for (const q of L) {
    let zb = Math.min(Math.max(0, q.n - q.ma), smi(nakladK(z), q.i, q.dar));
    if (a && kamA !== z && zb > 0) {
      const m = Math.min(zb, Math.max(0, Math.floor((volnoNa(a, q.i) - (S.vlak ? nespaleno(q.i) : 0) - v) / objem(q.i) + 1e-6)));
      if (m > 0) (o.L.push({ i: q.i, dar: q.dar, kam: kamA, n: m }), (v += m * objem(q.i)), (zb -= m), (o.n += m));
    }
    if (zb > 0) {
      const w = vahaKs(q.i),
        m = Math.min(zb, w ? Math.max(0, Math.floor((strop - o.kg) / w + 1e-6)) : zb);
      if (m > 0) (o.L.push({ i: q.i, dar: q.dar, kam: 'batoh', n: m }), (o.kg += m * w), (zb -= m), (o.n += m));
    }
    o.zbude += zb;
  }
  return o;
}
/** Dá se teď něco z toho vzít ze skladu? I když se to nevejde: tlačítko pak řekne proč. */
export const jdeVzit = (L: Chteji[]) => {
  const z = zdrojK();
  return !!z && L.some(q => q.ma < q.n && smi(nakladK(z), q.i, q.dar) > 0);
};
/** Vezme ze skladu, co ještě chybí. Vrátí, kolik kusů se vešlo. */
export function vezmiSebou(L: Chteji[], auto?: Auto | null, lehce = false): number {
  const z = zdrojK();
  let n = 0;
  if (!z) return 0;
  for (const q of coVzit(L, auto, lehce).L) {
    let zb = q.n;
    for (const s of nakladK(z).filter(s => s.i === q.i && !svoje(s) && !(q.dar && jeZam(s)))) {
      if (zb < 1) break;
      const m = presunVec(z, q.kam, s, Math.min(zb, s.n));
      zb -= m;
      n += m;
    }
  }
  return n;
}

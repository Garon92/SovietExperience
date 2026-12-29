// Náklad: odkud se dá do vlaku nebo auta nakládat, na jak dlouho mu stačí zásoby a co se doma vyloží jedním klikem.
import { S, cityS, it, jeZam, mod, svoje, um, volne, type St } from '../core/state';
import { AUT } from '../data/auta';
import { nejV } from '../data/vagony';
import { odVlaku } from '../data/mista';
import { spalNaKm } from './doprava';
import { kamy, nakladK, presunVec, skladMesta, type Auto, type Kam } from './obchod';
import { maDomov } from './svet';

/** Pod jakým jménem místa má vlak nebo auto svůj náklad: když je hráč uvnitř, je to jeho sklad. */
export const nakK = (a: Auto): Kam => (S.vlak && a.nak === S.store ? 'sklad' : a.id);
/** Je to vozidlo zrovna tam, kde hráč? Jen tehdy se do něj dá nakládat. */
export const jeTu = (a: Auto) => a.nak === S.store || (a.kde === odVlaku(S.city) && !a.trasa && !a.vrak);
/** Odkud a kam se s nákladem dá: sklad, batoh a ostatní vozidla, co tu stojí. */
export function vedleN(a: Auto): Kam[] {
  const K = kamy().filter(k => k !== nakK(a) && nakladK(k) !== a.nak);
  return [...K.filter(k => k === 'sklad' || k === 'mesto'), ...K.filter(k => k !== 'sklad' && k !== 'mesto')];
}
/** Sklad, do kterého se tu dá vyložit; prázdné = hráč tu nebydlí. */
export const skladTu = (a: Auto): Kam | '' =>
  a.nak === S.store ? (skladMesta() ? 'mesto' : '') : maDomov(cityS()) && a.kde === S.city ? 'sklad' : '';
/** Čím se topí nebo jezdí, i s tím, co palivo zastoupí. */
const palivaV = (a: Auto): string[] => {
  const i = AUT[a.t].pali?.[0];
  return i === 'uhli' ? ['uhli', 'drevo'] : i ? [i] : [];
};
/** Co je na cestu a doma se nevykládá: palivo do stroje, jídlo a co má hráč zamčené. */
export const naCestuV = (a: Auto, s: St) => !!it(s).food || palivaV(a).includes(s.i) || jeZam(s) || svoje(s);
/** Vyloží do skladu všechno, nebo jen to, co není na cestu. Vrátí, kolik kusů. */
export function vyloz(a: Auto, vse = false): number {
  const kam = skladTu(a);
  if (!kam || S.vlak?.j) return 0;
  let n = 0;
  for (const s of [...a.nak]) if (vse || !naCestuV(a, s)) n += presunVec(nakK(a), kam, s, s.n);
  return n;
}
/** Kolik kusů by se vyložilo. */
export const kVylozeniN = (a: Auto) => (skladTu(a) ? a.nak.reduce((n, s) => n + (naCestuV(a, s) ? 0 : s.n), 0) : 0);

// ——— zásoby na cestu ———
export type Zasoba = 'pal' | 'jidlo' | 'trat';
/** Materiál na sto kilometrů rozbité trati tak, jak by ho chtěl skutečný úsek. */
export const NA_TRAT: [string, number][] = [
  ['ocel', 5],
  ['prkna', 9.1],
  ['hrebiky', 9.1]
];
/** Kolik porcí za den sní hráč s partou. */
export const porciZaDen = (a?: Auto) =>
  (2 * (1 + S.parta.length) * (1 + mod('eat') / 100) * (um('varCesta') ? 0.5 : 1)) / (1 + nejV(a?.vag, 'syti') / 100);
/** Na jak dlouho stačí, co vlak veze: palivo a trať v kilometrech, jídlo ve dnech. */
export function vydrzi(a: Auto, z: Zasoba): number {
  if (z === 'pal') {
    const p = AUT[a.t].pali;
    if (!p) return Infinity;
    const n = volne(a.nak, p[0]) + (p[0] === 'kanystr' ? a.nad || 0 : 0) + (p[0] === 'uhli' ? volne(a.nak, 'drevo') / 3 : 0);
    return n / Math.max(1e-6, spalNaKm(a));
  }
  if (z === 'jidlo') return a.nak.reduce((n, s) => n + (it(s).food && !jeZam(s) ? s.n : 0), 0) / porciZaDen(a);
  // kolejnice vydá za pět ocelí
  return Math.min(...NA_TRAT.map(([i, n]) => (volne(a.nak, i) + (i === 'ocel' ? volne(a.nak, 'kolej') * 5 : 0)) / n)) * 100;
}
/** Odkud se doplňuje: ze skladu a z ostatních vozidel. Do batohu se sahá, jen když nic jiného není. */
const zdrojeD = (a: Auto): Kam[] => {
  const K = vedleN(a),
    bez = K.filter(k => k !== 'batoh');
  return bez.length ? bez : K;
};
/** Co se jedním doplněním přidá a kolik toho je mimo vlak po ruce. */
export function davkaZ(a: Auto, z: Zasoba): [i: string, chce: number, je: number][] {
  const mimo = (i: string) => zdrojeD(a).reduce((n, k) => n + volne(nakladK(k), i), 0);
  if (z === 'pal') {
    const p = AUT[a.t].pali;
    if (!p) return [];
    const n = Math.max(1, Math.ceil(500 * spalNaKm(a)));
    return [[p[0], n, mimo(p[0])]];
  }
  if (z === 'trat') return NA_TRAT.map(([i, n]) => [i, Math.ceil(n), mimo(i)]);
  const n = Math.ceil(3 * porciZaDen(a));
  return [['', n, zdrojeD(a).reduce((q, k) => q + nakladK(k).reduce((x, s) => x + (it(s).food && !jeZam(s) ? s.n : 0), 0), 0)]];
}
/** Doplní do vlaku jednu dávku ze skladu a z ostatních míst. Vrátí, kolik kusů přibylo. */
export function dopln(a: Auto, z: Zasoba): number {
  let m = 0;
  const kam = nakK(a),
    K = zdrojeD(a);
  for (const [i, n] of davkaZ(a, z)) {
    let zb = n;
    for (const k of K) {
      // jídlo od nejlevnějšího, ať dobré věci zůstanou doma
      const L = nakladK(k)
        .filter(s => (i ? s.i === i && !svoje(s) : !!it(s).food && !jeZam(s)))
        .sort((x, y) => it(x).val - it(y).val);
      for (const s of L) if (zb > 0) zb -= presunVec(k, kam, s, zb);
    }
    m += n - zb;
  }
  return m;
}

// Věci u sebe, ve skladu a v autech: kam se dají přendat a jak se batoh srovná jedním tlačítkem.
import type { Hra } from './base';
import type { St } from '../core/state';
import { drzi, preloz, vlastnich } from './dvory';
import { S, add, horsi, it, kg, maxKg, nahravka, nosit, vahaKs, vahaS, val, radsiNe } from '../core/state';
import { JM } from '../data/pojmenovane';
import { autaTu, nakladK, nespaleno, objem, vejde, volnoNa, type Auto, type Kam } from './obchod';

/** Hráč stojí na dvoře u skladu: je to tentýž sklad jako doma, takže se z něj dá brát i do něj dávat. */
export function uSkladu(G: Hra): boolean {
  const Y = G.yard;
  if (G.floor || !Y || !G.me) return false;
  return Y.y.m.some(m => {
    if (m.k !== 'sklad' || m.hp <= 0) return false;
    const [x, z] = Y.mid(m);
    return Math.hypot(x - G.me.px, z - G.me.pz) < 4.5;
  });
}
/** Kam jde z batohu přendávat: doma sklad a auta před domem, venku auto nebo sklad, u kterého hráč stojí. */
export function vedle(G: Hra, auto?: string): Kam[] {
  const A = autaTu();
  if (G.isHome()) return ['sklad', ...A.map(a => a.id)];
  if (G.floor) return [];
  return [
    ...(uSkladu(G) ? ['sklad'] : []),
    ...A.filter(a => {
      const v = G.vozy?.L.get(a.id);
      return a.id === auto || (!!v && Math.hypot(v.x - G.me.x, v.z - G.me.z) < 14);
    }).map(a => a.id)
  ];
}
/** Co se uklízí, i když o tom hráč nic neřekl: materiál, cennosti a výbava, kterou nemá na sobě. */
const uklidit = (s: St) => !!it(s).slot || ['material', 'cennost'].includes(it(s).cat);
/** Pojmenovaná věc, která působí, jen když ji má hráč u sebe. Samovar hřeje i ze skladu. */
const uSebe = (s: St) => !!s.jm && !!JM[s.jm]?.kapsa && s.jm !== 'carsky';
/** Běžná zásoba, u které se dá říct, kolik jí nosit. Pojmenovaný kus a vzácná nahrávka jsou památky a po čem bývá zle, to nikdo nosit nechce. */
export const jeZasoba = (s: St) => !s.jm && !radsiNe(s) && !nahravka(s);
/** Kolik svých jich hráč nese. Památka není zásoba: nepočítá se a nikam se neuklízí. Co veze někomu jinému, to taky není jeho. */
export const kusu = (i: string) => Math.max(0, S.inv.reduce((a, s) => a + (s.i === i && jeZasoba(s) ? s.n : 0), 0) - naPrevoz(i));
/** Kolik jich v batohu veze někomu jinému. */
export const naPrevoz = (i: string) => drzi(S.inv, i);
/** Jak srovnání batohu dopadlo: kolik kusů odešlo a přibylo, co se do vozu nevešlo, co nikde není a co by hráč už neunesl. */
export interface Srovnani {
  dal: number;
  vzal: number;
  plno: number;
  chybi: [string, number][];
  tezke: [string, number][];
}
/**
 * Srovná batoh se skladem nebo s vozem: co má nosit, doplní; co přebývá, uklidí. Co se nevejde, zůstane v batohu.
 * Samo nikdy nepřetíží: doplňuje se, jen co hráč unese, a lehké věci jdou napřed. `odkud` = z čeho všeho se doplňuje, popořadě.
 */
export function srovnej(kamK: Kam = 'sklad', odkud: Kam[] = [kamK]): Srovnani {
  const D = nakladK(kamK);
  let dal = 0,
    vzal = 0,
    plno = 0;
  const chybi: [string, number][] = [],
    tezke: [string, number][] = [],
    dej = (z: St[], kam: St[], s: St, n: number) => {
      if (n > 0 && kam === D) {
        const m = Math.min(n, vejde(kamK, s.i));
        plno += n - m;
        n = m;
      }
      return (n > 0 && preloz(z, kam, s, n)?.n) || 0;
    };
  // horší kusy jdou pryč první, lepší se první berou; ze stejných zbraní patří k hráči ta nabitá
  const uklid = () => {
    plno = 0;
    for (const s of [...S.inv].sort((a, b) => val(a) / a.n - val(b) / b.n || horsi(a, b))) {
      const n = nosit(s.i);
      // po čem bývá zle, to se do nošených porcí nepočítá a samo se nestěhuje
      if (uSebe(s) || nahravka(s) || (n && !jeZasoba(s))) continue;
      if (n) dal += dej(S.inv, D, s, Math.min(s.n, kusu(s.i) - n));
      else if (uklidit(s)) dal += dej(S.inv, D, s, s.n);
    }
  };
  uklid();
  const zatez = ([i, n]: [string, number]) => Math.max(0, n - kusu(i)) * vahaKs(i);
  for (const [i, n] of Object.entries(S.nosit || {}).sort((a, b) => zatez(a) - zatez(b))) {
    let tiha = 0;
    for (const Z of new Set(odkud.map(nakladK)))
      for (const s of Z.filter(s => s.i === i && jeZasoba(s)).sort((a, b) => val(b) / b.n - val(a) / a.n || horsi(b, a))) {
        const chci = Math.max(0, Math.min(Math.floor(vlastnich(Z)(s)), n - kusu(i) - tiha)),
          m = Math.min(chci, unese(s));
        tiha += chci - m;
        vzal += dej(Z, S.inv, s, m);
      }
    if (tiha) tezke.push([i, tiha]);
    if (kusu(i) + tiha < n) chybi.push([i, n - kusu(i) - tiha]);
  }
  // co si hráč vzal, udělalo ve voze místo: co se napřed nevešlo, může jít teď
  if (plno) uklid();
  return { dal, vzal, plno, chybi, tezke };
}
/** Co z batohu odejde, když ho hráč vyprázdní celý: všechno kromě památek, které působí jen z kapsy. */
export const kVylozeni = (L: St[] = S.inv) => L.filter(s => !uSebe(s));
/** Vyprázdní batoh do skladu nebo do vozu, nebo přeloží jeden vůz do druhého. Bere se v pořadí, v jakém to hráč vidí; co se nevejde, zůstane, kde je. */
export function vyloz(kam: Kam, L: St[] = S.inv, z: Kam = 'batoh'): { dal: number; plno: number } {
  let dal = 0,
    plno = 0;
  const Z = nakladK(z);
  if (Z === nakladK(kam)) return { dal, plno };
  for (const s of z === 'batoh' ? kVylozeni([...L]) : [...L]) {
    const n = s.n,
      // co si hráč naloží ze skladu sám, to je napřed náklad, který má odvézt
      x = preloz(Z, nakladK(kam), s, Math.min(n, vejde(kam, s.i, s)), true);
    dal += x ? x.n : 0;
    plno += n - (x ? x.n : 0);
  }
  return { dal, plno };
}
/** Kolik kusů by `vyloz` opravdu přesunul. */
export const kolikVyloz = (kam: Kam, L: St[] = S.inv, z: Kam = 'batoh') => coVyloz(kam, L, z).reduce((a, q) => a + q[1], 0);
/** Co přesně by `vyloz` přesunul: totéž pořadí a totéž ubývající místo, jen na kopii nákladu. */
export function coVyloz(kam: Kam, L: St[] = S.inv, z: Kam = 'batoh'): [St, number][] {
  const V = z === 'batoh' ? kVylozeni(L) : L,
    A = (S.auta || []) as Auto[],
    jede = S.vlak ? A.find(x => x.nak === S.store && (kam === 'sklad' || kam === x.id)) : undefined,
    a = jede || A.find(x => x.id === kam);
  if (nakladK(z) === nakladK(kam)) return [];
  if (!a) return V.map((s): [St, number] => [s, Math.min(s.n, vejde(kam, s.i, s))]).filter(q => q[1] > 0);
  const na: Auto = { ...a, nak: a.nak.map(s => ({ ...s })) },
    o: [St, number][] = [];
  for (const s of V) {
    const m = Math.min(s.n, Math.max(0, Math.floor((volnoNa(na, s.i) - (jede ? nespaleno(s.i) : 0)) / objem(s.i) + 1e-6)));
    if (m < 1) continue;
    o.push([s, m]);
    add(na.nak, { ...s, n: m });
  }
  return o;
}
/** Kolik kusů z hromádky hráč unese, aniž by se loudal. */
const unese = (s: St, zb = maxKg() - kg()) => {
  const v = vahaS(s);
  return v ? Math.min(s.n, Math.max(0, Math.floor(zb / v + 1e-9))) : s.n;
};
/** Co z nákladu hráč unese, aniž by se loudal: kolik kterého kusu. */
export function uneseZ(L: St[]): [St, number][] {
  let zb = maxKg() - kg();
  return L.map(s => {
    const n = unese(s, zb);
    zb -= n * vahaS(s);
    return [s, n];
  });
}
/** Kus, kterého je nula, nikde neleží: prázdné kopie po starších verzích zmizí, než je někdo vezme do ruky. */
export function bezNul() {
  const Z: St[][] = [S.inv, S.store, ...((S.auta || []) as { nak: St[] }[]).map(a => a.nak), S.kram?.Z || []];
  for (const c of Object.values(S.cities)) Z.push(c.sklad || [], ...Object.values(c.boxes || {}));
  for (const L of Z) for (let i = L.length - 1; i >= 0; i--) if (!(L[i].n > 0)) L.splice(i, 1);
}
/** Zapamatuje si, co už hráč držel v ruce. */
export function poznej() {
  const Z = new Set(S.znam || []),
    n = Z.size;
  for (const L of [S.inv, S.store, Object.values(S.eq) as St[]]) for (const s of L) if (s) Z.add(s.i);
  for (const a of S.auta || []) for (const s of (a.nak || []) as St[]) Z.add(s.i);
  if (Z.size !== n) S.znam = [...Z];
}

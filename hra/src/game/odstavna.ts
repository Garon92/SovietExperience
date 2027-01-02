// Vlastní vagony, které zrovna nejedou: stojí na nádraží, kde je hráč odpojil, a dokud se nepřipojí, nic nedávají.
// Platí pro ně totéž co pro odpojenou lokomotivu. Sestava je uložené složení vlaku, které se dá jedním kliknutím zase postavit.
import { S } from '../core/state';
import { mn } from '../core/rod';
import { nejV, soucetV, TAH, VAG, vykupVagonu } from '../data/vagony';
import { jeMale, odVlaku } from '../data/mista';
import { naterV, sNaterem } from '../data/nater';
import { kapacita, vyplat, zabira, type Auto } from './obchod';
import { mistVeVlaku } from './parta';
import { bezVagonu, odpoj, presun, pripoj, vagTah, volnoVag } from './souprava';

export interface Odst {
  /** druh vagonu */ v: string;
  /** město, kde stojí */ kde: string;
  /** nátěr, se kterým odjel z vlaku */ n?: string;
}
/** Kolik sestav se dá mít uložených. */
export const MAX_SESTAV = 6;
export const odstavene = (kde?: string): Odst[] => ((S.odst || []) as Odst[]).filter(o => !kde || o.kde === kde);
/** Vlastní vlaky, ke kterým se tu dají vagony připojit, od nejsilnějšího. */
const vlakyTady = (): Auto[] =>
  ((S.auta || []) as Auto[]).filter(a => TAH[a.t] && a.kde === S.city && !a.vrak && !a.trasa).sort((a, b) => TAH[b.t] - TAH[a.t]);
export const vlakTady = (): Auto | undefined => vlakyTady()[0];
/** Proč vlak tenhle vagon nepřipojí: krátce na dlaždici a celou větou v kartě. Prázdné = připojí. */
export function nejdeVagon(a: Auto, id: string): [string, string] | null {
  const V = a.vag || [],
    v = VAG[id];
  if (id !== 'sluzba' && !V.includes('sluzba')) return ['až po služebním', 'Napřed služební vůz: bez něj se ve vlaku bydlet nedá.'];
  if (V.filter(x => x === id).length >= v.max)
    return v.max > 1 ? ['víc už ne', `Víc než ${v.max} jich ve vlaku být nemůže.`] : ['už ho máš', 'Jeden stačí, druhý by nic nepřidal.'];
  if (!volnoVag(a)) return ['neutáhne', 'Víc vagonů neutáhne. Pomůže další lokomotiva, nebo lepší kola a spřáhla ve Výbavě.'];
  return null;
}
/** Který z vlaků, co tu stojí, tenhle vagon vezme: ten nejsilnější z nich. */
export const vlakPro = (v: string): Auto | undefined => vlakyTady().find(a => !nejdeVagon(a, v));
/** Proč odstavený vagon nejde prodat. Lokomotivu k tomu hráč nepotřebuje: depo si ho odtáhne samo. */
export const nejdeProdatOdst = (o: Odst): string =>
  S.vlak?.j ? 'Vlak jede' : o.kde !== odVlaku(S.city) ? 'Stojí jinde' : jeMale(o.kde) ? 'Depo mají jen ve městech' : '';
/** Prodá odstavený vagon depu. Vrátí, kolik za něj dali; 0 = nejde to. */
export function prodejOdstaveny(o: Odst): number {
  if (nejdeProdatOdst(o) || !odstavene().includes(o)) return 0;
  S.odst = (S.odst as Odst[]).filter(x => x !== o);
  const c = vykupVagonu(o.v);
  vyplat(c);
  return c;
}
/** O kolik beden by se náklad do vlaku nevešel. */
const navic = (a: Auto) => Math.max(0, Math.ceil(zabira(a) - kapacita(a) - 0.01));
/** Kolik beden je potřeba vyložit, než půjde vagon odpojit. */
export const vylozPred = (a: Auto, i: number) => navic(bezVagonu(a, i));
/** Odpojí vagon a nechá ho stát tady. Vrátí, kde který teď je; −1 = je odstavený. */
export function odstav(a: Auto, i: number): number[] {
  const n = naterV(a.up, i);
  ((S.odst ||= []) as Odst[]).push({ v: a.vag![i], kde: a.kde, ...(n ? { n } : {}) });
  return odpoj(a, i);
}
/** Výbava vlaku, když bude na místě `i` vagon s vlastním nátěrem: stejně v náhledu i po připojení. */
export const upOdst = (up: string[], i: number, n?: string): string[] => (n && n !== naterV(up, '') ? sNaterem(up, i, n) : up);
/** Připojí odstavený vagon na konec vlaku, i s nátěrem, který měl. Vrátí jeho místo. */
export function pripojOdstaveny(a: Auto, o: Odst): number {
  S.odst = (S.odst as Odst[]).filter(x => x !== o);
  pripoj(a, o.v);
  const i = a.vag!.length - 1;
  a.up = upOdst(a.up, i, o.n);
  return i;
}
/** Vezme z `L` jeden kus od každého, co je v `V`; vrátí, co v `L` chybělo. */
const vezmi = (L: string[], V: string[]) => V.filter(v => (L.includes(v) ? (L.splice(L.indexOf(v), 1), false) : true));

// ——— sestavy ———
export const sestavy = (): string[][] => (S.sest ||= []);
const stejne = (A: string[], B: string[]) => A.length === B.length && A.every((v, i) => v === B[i]);
/** Kolikátá uložená sestava je zrovna zapřažená; −1 = žádná. */
export const jeSestava = (a: Auto) => sestavy().findIndex(s => stejne(s, a.vag || []));
/** Proč se sestava nedá uložit; prázdné = dá. */
export const nejdeUlozit = (a: Auto) =>
  (a.vag?.length || 0) < 2 ? 'Napřed připoj aspoň dva vagony' : jeSestava(a) >= 0 ? 'Tahle už uložená je' : sestavy().length >= MAX_SESTAV ? 'Víc než šest jich mít nejde, nějakou smaž' : ''; // prettier-ignore
export function ulozSestavu(a: Auto): boolean {
  if (nejdeUlozit(a)) return false;
  sestavy().push([...a.vag!]);
  return true;
}
export interface PlanSestavy {
  /** čeho je málo: nestojí to tady ani to není ve vlaku */ chybi: string[];
  /** kolik beden by se nevešlo */ vyloz: number;
  /** víc, než vlak utáhne */ tezka: boolean;
}
/** Vagony zachráněné na trati: čekají na připojení zadarmo, v kterémkoliv depu. */
const zachranene = (): string[] => (S.vagNaz ||= []);
/** Co by se stalo, kdyby se vlak přestavěl na tuhle sestavu. */
export function planSestavy(a: Auto, V: string[]): PlanSestavy {
  return {
    chybi: vezmi([...(a.vag || []), ...odstavene(a.kde).map(o => o.v), ...(S.vagNaz || [])], V),
    vyloz: navic({ ...a, vag: V }),
    tezka: V.length > vagTah(a)
  };
}
/** Přestaví vlak: co v sestavě není, zůstane stát tady, co chybí, se připojí, a pak se vagony srovnají do pořadí. */
export function postavSestavu(a: Auto, V: string[]): boolean {
  const p = planSestavy(a, V);
  if (p.chybi.length || p.vyloz || p.tezka) return false;
  const zbyva = [...V],
    ven = (a.vag || []).flatMap((v, i) => (vezmi(zbyva, [v]).length ? [i] : []));
  for (const i of ven.reverse()) odstav(a, i);
  for (const v of zbyva) {
    // napřed ten, který tu stojí: má svůj nátěr. Zachráněný z trati až potom, a jen jednou
    const o = odstavene(a.kde).find(o => o.v === v);
    if (o) pripojOdstaveny(a, o);
    else {
      zachranene().splice(zachranene().indexOf(v), 1);
      pripoj(a, v);
    }
  }
  V.forEach((v, i) => {
    if (a.vag![i] !== v) presun(a, a.vag!.indexOf(v, i), i);
  });
  return true;
}
/** Čím se sestava liší od toho, co jede teď: krátce, jen to, co hráč na cestě pozná. */
export function rozdil(a: Auto, V: string[]): string[] {
  const M = a.vag || [],
    jinde = mistVeVlaku(a),
    lidi = (L: string[]) => Math.max(jinde, soucetV(L, 'parta')),
    R: [o: number, one: string, few: string, many: string][] = [
      [Math.round(kapacita({ ...a, vag: V }) - kapacita(a)), 'bedna', 'bedny', 'beden'],
      [lidi(V) - lidi(M), 'člověk v partě', 'lidé v partě', 'lidí v partě'],
      [soucetV(V, 'cest') - soucetV(M, 'cest'), 'cestující', 'cestující', 'cestujících'],
      [soucetV(V, 'zel') - soucetV(M, 'zel'), 'zelenina denně', 'zeleniny denně', 'zeleniny denně'],
      [nejV(V, 'odp') - nejV(M, 'odp'), 'odpočinek za hodinu', 'odpočinku za hodinu', 'odpočinku za hodinu'],
      [soucetV(V, 'nadrz') - soucetV(M, 'nadrz'), 'bedna na tekutiny', 'bedny na tekutiny', 'beden na tekutiny']
    ];
  return R.filter(([n]) => n).map(([n, ...t]) => (n > 0 ? '+' : '−') + mn(Math.abs(n), ...t));
}
/** Které vozy odjedou na kolej a které se připojí. */
export function vymenaVozu(a: Auto, V: string[]): { pryc: string[]; sem: string[] } {
  const bez = (A: string[], B: string[]) => {
    const Z = [...B];
    return A.filter(v => (Z.includes(v) ? (Z.splice(Z.indexOf(v), 1), false) : true));
  };
  return { pryc: bez(a.vag || [], V), sem: bez(V, a.vag || []) };
}
/** Co přestavba na tuhle sestavu udělá. „Jen jiné pořadí“ je to, jen když žádný vůz neodejde ani nepřibude. */
export function coZmeni(a: Auto, V: string[]): string {
  const R = rozdil(a, V),
    { pryc, sem } = vymenaVozu(a, V);
  return (
    R.join(' · ') ||
    (pryc.length && sem.length
      ? `${vypisVag(pryc)} → ${vypisVag(sem)}`
      : pryc.length
        ? `bez: ${vypisVag(pryc)}`
        : sem.length
          ? `navíc ${vypisVag(sem)}`
          : 'jen jiné pořadí')
  );
}
export const jmenoVag = (v: string) => VAG[v]?.cs || v;
/** Vagony slovy: „Skleník, 2× Nákladní vůz“. */
export const vypisVag = (V: string[]) =>
  [...new Set(V)].map(v => (V.filter(x => x === v).length > 1 ? V.filter(x => x === v).length + '× ' : '') + jmenoVag(v)).join(', ');

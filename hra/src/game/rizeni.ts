// Řízení dvora: čidla, signály z velínu a kdo dostane proud první. Jen počítání, okna jsou v ui/rizeni.ts.
import type { Cidlo, Rizeni, Signal } from '../core/state';
import { it } from '../core/state';
/** Co čidla právě vidí. */
export interface Hodnoty {
  zasoba(i: string): number;
  /** akumulátory dohromady, v procentech */ aku: number;
  noc: boolean;
  najezd: boolean;
  T: number;
  kour: number;
  signal(s: number): boolean;
}
/** Kolik signálů velín umí. */ export const SIGNALU = 6;
/** Kolik čidel unese jeden stroj nebo signál. */ export const CIDEL = 3;
/** Barvy signálů: jak se jmenují, jak vypadají v okně a jak svítí na dvoře. */
export const SIGNALY: { cs: string; c: string; hex: number }[] = [
  { cs: 'červený', c: '#e8502f', hex: 0xe8502f },
  { cs: 'žlutý', c: '#e9ab33', hex: 0xe9ab33 },
  { cs: 'zelený', c: '#7fbf5c', hex: 0x7fbf5c },
  { cs: 'modrý', c: '#5fa8dc', hex: 0x5fa8dc },
  { cs: 'bílý', c: '#e8e2d2', hex: 0xe8e2d2 },
  { cs: 'fialový', c: '#b487dc', hex: 0xb487dc }
];
/** Čidla, která měří číslo a mají hranici. */
export const CISLO = new Set(['z', 'a', 't', 'k']);
/** O kolik se musí hodnota vrátit, aby stroj na hranici neblikal: u zásob dvacetina, jinde pár dílků. */
const vule = (c: Cidlo) => (c.k === 'z' ? Math.max(1, Math.round((c.n || 0) * 0.05)) : c.k === 't' ? 1 : 3);
/** Obě hranice čidla: kde sepne a kde zase pustí. */
export function meze(c: Cidlo): [number, number] {
  const n = c.n || 0,
    pod = (c.o || -1) < 0,
    // zásob ani kouře není míň než nic a akumulátor se nenabije nad sto: na hranici za krajem by čidlo čekalo navždy
    kraj = (m: number) => (c.k === 't' ? m : Math.max(0, c.k === 'a' ? Math.min(100, m) : m));
  // druhá hranice platí, jen když dává smysl
  return [n, kraj(c.m != null && (pod ? c.m > n : c.m < n) ? c.m : pod ? n + vule(c) : n - vule(c))];
}
/** Řekne čidlo ano? Pamatuje si, že už jednou řeklo, a pustí až na druhé hranici. */
export function rekne(c: Cidlo, H: Hodnoty): boolean {
  if (c.k === 'n') return H.noc !== !!c.ne;
  if (c.k === 'r') return H.najezd !== !!c.ne;
  if (c.k === 's') return H.signal(c.s || 0) !== !!c.ne;
  const v = c.k === 'z' ? H.zasoba(c.i || '') : c.k === 'a' ? H.aku : c.k === 't' ? H.T : H.kour,
    pod = (c.o || -1) < 0,
    [n, m] = meze(c),
    ano = pod ? v < (c.on ? m : n) : v > (c.on ? m : n);
  if (ano) c.on = 1;
  else delete c.on;
  return ano;
}
/** Má to běžet? Bez čidel pořád. Čidla se čtou všechna, ať si každé pamatuje svoje. */
export function bezi(q: Rizeni | undefined, H: Hodnoty): boolean {
  if (!q?.p.length) return true;
  let vse = true,
    jedno = false;
  for (const c of q.p) {
    const a = rekne(c, H);
    vse &&= a;
    jedno ||= a;
  }
  return q.a ? jedno : vse;
}
/** Přepočítá signály a vrátí ty, které se právě rozsvítily. Signál, který čeká na jiný, ho vidí o krok později. */
export function rozsvit(L: Signal[], H: Hodnoty): number[] {
  const nove: number[] = [],
    ted = L.map(q => !!q?.p.length && bezi(q, H));
  L.forEach((q, i) => {
    if (!q) return;
    if (ted[i] && !q.on) nove.push(i);
    if (ted[i]) q.on = 1;
    else delete q.on;
  });
  return nove;
}
/** Opis bez paměti: pro kopii, šablonu a krok zpět. */
export const opisR = (q?: Rizeni): Rizeni | undefined => q && { p: q.p.map(c => ({ ...c, on: undefined })), a: q.a };
/** Na kterou barvu se čeká, když si hráč přidá signál: napřed na tu, která už něco hlídá. Sama na sebe nikdy. */
export function vychoziSignal(L: Signal[] = [], bez = -1, kolik = SIGNALY.length): number {
  const jde = [...Array(kolik).keys()].filter(n => n !== bez);
  return jde.find(n => L[n]?.p.length) ?? jde[0] ?? 0;
}
/** Výchozí nastavení čidla, když si ho hráč přidá. */
export function noveCidlo(k: Cidlo['k'], i = '', s = 0): Cidlo {
  if (k === 'z') return { k, i, o: -1, n: 50 };
  if (k === 'a') return { k, o: -1, n: 20 };
  if (k === 't') return { k, o: -1, n: -15 };
  if (k === 'k') return { k, o: -1, n: 30 };
  return k === 's' ? { k, s } : { k };
}
/** Kroky, po kterých se hranice mění. */
const KROKY: Record<string, number[]> = {
  z: [0, 1, 2, 5, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000],
  a: [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95],
  t: [-40, -35, -30, -25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25],
  k: [5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 150]
};
/** Posune hranici o krok; druhá hranice se drží na správné straně první. */
export function posun(c: Cidlo, kde: 'n' | 'm', o: 1 | -1) {
  const L = KROKY[c.k],
    ted = (kde === 'n' ? c.n : c.m) ?? 0,
    dal = o > 0 ? L.find(x => x > ted) : [...L].reverse().find(x => x < ted);
  if (dal == null) return;
  const pod = (c.o || -1) < 0;
  if (kde === 'm') {
    if (pod ? dal > c.n! : dal < c.n!) c.m = dal;
    return;
  }
  c.n = dal;
  if (c.m == null || (pod ? c.m > dal : c.m < dal)) return;
  const m = pod ? L.find(x => x > dal) : [...L].reverse().find(x => x < dal);
  c.m = m;
}
/** Zapne nebo zruší druhou hranici. */
export function druha(c: Cidlo) {
  if (c.m != null) return void delete c.m;
  const L = KROKY[c.k],
    n = c.n || 0;
  c.m = (c.o || -1) < 0 ? (L.find(x => x >= n * 2 && x > n) ?? L[L.length - 1]) : ([...L].reverse().find(x => x <= n / 2 && x < n) ?? L[0]);
  if (c.m === n) delete c.m;
}
/** Kdo proud dostane: 0 první, 1 běžně, 2 co zbude. Při nájezdu napřed obrana a velín. */
export function trida(pt: 1 | -1 | undefined, obrana: boolean, velin: boolean, bojuje: boolean): 0 | 1 | 2 {
  if (velin) return 0;
  if (bojuje) return obrana ? 0 : pt === 1 ? 1 : 2;
  return pt === 1 ? 0 : pt === -1 ? 2 : 1;
}
const JEDN: Partial<Record<Cidlo['k'], string>> = { z: ' ks', a: ' %', t: '°' };
/** Hranice s jednotkou. */
export const cis = (c: Cidlo, n: number) => String(n).replace('-', '−') + (JEDN[c.k] || '');
/** Jedno čidlo slovy. */
export function slovy(c: Cidlo): string {
  if (c.k === 'n') return c.ne ? 've dne' : 'v noci';
  if (c.k === 'r') return c.ne ? 'v klidu' : 'při nájezdu';
  if (c.k === 's') return `${c.ne ? 'nesvítí' : 'svítí'} ${SIGNALY[c.s || 0].cs}`;
  const co = c.k === 'z' ? it(c.i!).cs.toLowerCase() : c.k === 'a' ? 'akumulátory' : c.k === 't' ? 'teplota' : 'kouř';
  return `${co} ${(c.o || -1) < 0 ? 'pod' : 'nad'} ${cis(c, c.n || 0)}${c.m != null ? ' až do ' + cis(c, c.m) : ''}`;
}
export const slovyR = (q: Rizeni) => q.p.map(slovy).join(q.a ? ' nebo ' : ' a ');

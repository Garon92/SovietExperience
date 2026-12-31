// Byt si pamatuje: trofej po každém pánovi, zbraň, která si odsloužila své, a koutek každého, kdo s hráčem chodí.
// Co je na kusu nábytku zvláštního, nese si sebou i do ruky a do komory.
import { BIDA, LUXUS, podobaN } from '../data/bohatstvi';
import type { Hra } from './base';
import type { City, Crew, St } from '../core/state';
import { S, add, dayN, it, take } from '../core/state';
import { hash } from '../core/rng';
import { SEFOVE } from '../data/nepratele';
import { CTVRTI_M } from '../data/moskva';
import { obrys, type Put } from '../world/interior';
import type { Kus } from './zarid';
import { stupZbrane } from './dojem';
import { UPR } from '../data/dilna';
import { QN } from '../data/items';
/** Paměť kusu. */
export interface Pamet {
  /** která trofej, jaká zbraň, čí věci */ txt?: string;
  /** čí je koutek: jméno a id */ od?: string;
  kdo?: string;
  /** zbraň, která na zdi visí */ vec?: St;
  /** den, od kterého to tu je */ den?: number;
}
/** Trofej, zbraň nebo něčí kout, ne jen hezčí gauč. */
const jePam = (p: Pamet) => p.txt != null && !podobaN(p.txt);
export const pametKusu = (p: Pamet): Pamet => ({
  ...(p.txt != null ? { txt: p.txt } : {}),
  ...(p.od ? { od: p.od, kdo: p.kdo } : {}),
  ...(p.vec ? { vec: p.vec } : {}),
  ...(p.den ? { den: p.den } : {})
});
/** Co na trofeji je, bez jména pána. */
const CO: Record<string, string> = {
  sever: 'Hornická lampa',
  stred: 'Zlatý klíč',
  povolzi: 'Kotva',
  ural: 'Slévačská naběračka',
  zsibir: 'Vrtná hlava',
  vsibir: 'Medvědí drápy',
  jakut: 'Ledový krystal',
  dalny: 'Perla',
  jih: 'Šavle',
  ukraj: 'Olověná skříňka',
  pobalti: 'Jantar',
  kavkaz: 'Okovaný roh',
  kazach: 'Přilba skafandru',
  asie: 'Turban',
  moskva: 'Žeton z metra'
};
const vezT = (t?: string) => (/^m\d$/.test(t || '') ? CTVRTI_M[+t![1]] : null);
/** Jak se kus jmenuje, když je něčím zvláštní. */
export function jmenoPameti(k: string, p: Pamet): string {
  if (k === 'trofej') return vezT(p.txt)?.vez || CO[p.txt || ''] || 'Trofej';
  if (k === 'zbran_zed' && p.vec) return it(p.vec).cs;
  if (k === 'koutek' && p.od) return 'Koutek: ' + p.od;
  if (k === 'mapa_svaz') return 'Světelná mapa';
  return '';
}
const kdeJe = (id?: string) => S.parta.some(q => q.id === id) || Object.values(S.cities).some(c => c.crew?.some(q => q.id === id));
/** Jedna věta k tomu. */
export function vetaPameti(k: string, p: Pamet): string {
  if (p.txt === LUXUS) return 'Drahý kus.';
  if (p.txt === BIDA) return 'Otlučený kus.';
  if (k === 'trofej') return vezT(p.txt) ? `${vezT(p.txt)!.cs}. Zase svítí.` : SEFOVE[p.txt || ''] ? `${SEFOVE[p.txt!].cs} už nevládne.` : '';
  if (k === 'zbran_zed') return 'Odsloužila si své.';
  if (k === 'mapa_svaz') return 'Svítí kraje, odkud už doma něco máš.';
  // kdo odešel nebo padl, po tom kout zůstane
  if (k === 'koutek') return kdeJe(p.kdo) ? 'Tady je doma.' : 'Nikdo na to od té doby nesáhl.';
  return '';
}
/** Všechno, co se kdy uzavřelo: kraje a moskevské věže. */
const uzavrene = (): string[] => [
  ...Object.keys(S.moc?.sef || {}).filter(k => SEFOVE[k]),
  ...Object.entries(S.mos?.pan || {})
    .filter(([, q]) => (q as { s?: number })?.s === 3)
    .map(([i]) => 'm' + i)
];
/** Trofeje, které na hráče čekají: přinesl si je a teď je má v komoře. Vrátí názvy nových. */
export function dorovnejTrofeje(c: City): string[] {
  const T = (S.trof ||= {}),
    N: string[] = [];
  for (const k of uzavrene())
    if (!T[k]) {
      T[k] = dayN();
      (c.komora ||= []).unshift({ k: 'trofej', seed: 1, txt: k, den: dayN() });
      N.push(jmenoPameti('trofej', { txt: k }));
    }
  return N;
}
/** Co si kdo postaví na bedýnku, podle toho, co umí. */
const PODLE: Partial<Record<string, number>> = { mec: 0, zam: 0, lec: 1, che: 1, rec: 2, vel: 3, tic: 3, var: 4, obc: 6, riz: 6 };
const vkus = (q: Crew): string => {
  const d = Object.entries(q.dov || {}).sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]?.[0],
    h = hash(q.id + 'kout');
  return String(d && PODLE[d] != null && h % 3 ? PODLE[d] : h % 8);
};
/** Od kterého dne kdo s hráčem chodí. Kdo se vrátí domů, začíná příště znovu. */
export function sledujDruzinu() {
  const K = (S.kout ||= {});
  for (const id of Object.keys(K)) if (K[id] <= 0 && !S.parta.some(q => q.id === id)) delete K[id];
  for (const q of S.parta) K[q.id] ??= -dayN();
}
/** Kdo s hráčem chodí aspoň dva dny, ten si doma udělá svůj kout. Jeden za příchod, ať je čeho si všimnout. */
export function zabydli(G: Hra): string {
  const c = G.c,
    F = G.floor;
  if (!F) return '';
  sledujDruzinu();
  const K = S.kout!,
    byt = (r: { flat: number }) => [F.b.id, F.sec, F.f, r.flat].join('/');
  for (const q of S.parta) {
    if (K[q.id] > 0 || dayN() + K[q.id] < 2 || q.vyp) continue;
    const R = F.rooms
      .filter(r => c.own.includes(byt(r)) && c.puts[byt(r)] && !['koupelna', 'schody', 'kuchyn', 'predsin'].includes(r.type))
      // nejradši tam, kde se spí
      .sort((a, b) => +(b.type === 'loznice') - +(a.type === 'loznice') || b.cells.length - a.cells.length);
    for (const r of R) {
      const seed = 1 + (hash(q.id) % 7),
        p: Put | null = F.place(r, 'koutek', { walls: 'NW', seed }) || F.place(r, 'koutek', { seed });
      if (!p) continue;
      Object.assign(p, { txt: vkus(q), od: q.name, kdo: q.id, den: dayN() });
      c.puts[byt(r)].push({ ...p });
      K[q.id] = dayN();
      q.mood = Math.min(3, q.mood + 0.6);
      return q.name;
    }
    return '';
  }
  return '';
}
/** Stojí doma jeho kout? */
export const maKout = (c: City, q: Crew) => c.own.some(k => (c.puts[k] || []).some(p => p.k === 'koutek' && p.kdo === q.id));
/** Zbraně, které jde pověsit: z batohu i ze skladu, nejlepší napřed. */
export const zbraneNaZed = (): St[] =>
  [...S.store, ...S.inv]
    .filter(s => it(s).cat === 'zbran' && it(s).look && !it(s).stack)
    .sort((a, b) => +!!b.jm - +!!a.jm || (b.q || 0) - (a.q || 0) || (it(b).val || 0) - (it(a).val || 0));
export const txtZbrane = (s: St) => {
  const z = stupZbrane(s)!;
  return [it(s).look, z.q, z.kr || '', z.jm || '', ...(z.up ? [z.up.join('+')] : [])].join('|');
};
/** Podle čeho se dvě stejné zbraně rozeznají: jakost, stav, náboje v zásobníku a úpravy. */
export const popisZbrane = (s: St): [string, string, (1 | -1)?][] => {
  const d = it(s),
    o: [string, string, (1 | -1)?][] = [
      ['jakost', QN[s.q || 0]],
      ['stav', `${100 - Math.round(s.o || 0)} %`]
    ];
  if (d.mag) o.push(['nábojů', `${s.z || 0} z ${d.mag}`]);
  if (s.up?.length) o.push(['úpravy', s.up.map(u => UPR[u].cs.toLowerCase()).join(', '), 1]);
  return o;
};
/** Vezme zbraň z batohu nebo skladu, aby mohla na zeď. */
export function sundejZeSkladu(s: St): St | null {
  const L = S.store.includes(s) ? S.store : S.inv.includes(s) ? S.inv : null;
  if (!L) return null;
  const v = { ...s, n: 1 };
  take(L, s, 1);
  return v;
}
export const vratZbran = (s: St) => add(S.store, s);
/**
 * Zbraň, trofej nebo mapu z vlastní zdi šlo do verze 2.24.15 ze schodiště „odnést domů“: ze zdi zmizela a v komoře zbyl jen holý kus.
 * Skutečná věc zůstala v záznamu bytu, tak se vrátí na místo a holý kus z komory zmizí. Volá se při načtení.
 */
export function vratSkryte() {
  for (const c of Object.values(S.cities))
    for (const k of c.own || [])
      for (const p of c.puts?.[k] || []) {
        const o = obrys(p),
          id = `${k.slice(0, k.lastIndexOf('/'))}:${p.k}${o.x},${o.z}`;
        if (!jePam(p) || !c.gone?.[id]) continue;
        delete c.gone[id];
        const i = (c.komora || []).findIndex(q => q.k === p.k && q.txt == null);
        if (i >= 0) c.komora!.splice(i, 1);
      }
}
/** Sbalí ze starého domova všechno, co se nenechává: ze zdí, z pokojů i z komory. */
export function pamatky(c: City): Kus[] {
  const L: Kus[] = [];
  for (const k of c.own)
    if (c.puts[k]) {
      L.push(...c.puts[k].filter(p => jePam(p)).map(p => ({ k: p.k as string, seed: p.seed, ...pametKusu(p) })));
      c.puts[k] = c.puts[k].filter(p => !jePam(p));
    }
  const K = (c.komora || []).filter(q => jePam(q));
  if (K.length) c.komora = c.komora!.filter(q => !jePam(q));
  return [...L, ...K];
}

// Stanice stojí na jednom místě: kamna hřejí a ponk slouží jen na patře, kde opravdu jsou. Jinam se dají přestěhovat.
import type { Game } from './game';
import type { City } from '../core/state';
import { S, has, spend, temp } from '../core/state';
import { STATIONS } from '../data/rules';
import { maRys } from './lide';
import { teploK } from './pravidla';
import { adresa } from './adresa';
import { topiMesto } from './krajove';
import { topiVanice } from './vanice';

const vec = (id: string) => STATIONS.find(s => s.id === id)!.prop;
/** Klíč bytu, kde stanice stojí. Starší hry to zapsané nemají, najde se podle nábytku. */
export function kdeStoji(c: City, id: string): string | undefined {
  if (!c.stations[id]) return;
  const L = (c.stan ||= {}),
    p = vec(id),
    b = c.base;
  if (L[id] && c.own.includes(L[id])) return L[id];
  // stanice se do bytu staví nakonec: šicí stroj na konci seznamu je spíš ta moje než ten po babičce
  const K = Object.keys(c.puts)
    .filter(k => c.own.includes(k) && c.puts[k].some(q => q.k === p))
    .sort((a, d) => c.puts[d].findLastIndex(q => q.k === p) - c.puts[a].findLastIndex(q => q.k === p));
  return (L[id] = K[0] || [b.b, b.sec, b.floor, b.flat].join('/'));
}
/** Stupeň stanice, když ji má hráč po ruce: je doma a stojí na stejném patře. Ústřední topení hřeje celý vchod. */
export function tady(G: Game, id: string): number {
  const l = G.c.stations[id] || 0,
    F = G.floor;
  if (!l || !F || !G.isHome()) return 0;
  const [b, s, f] = kdeStoji(G.c, id)!.split('/').map(Number);
  return b === F.b.id && s === F.sec && (f === F.f || (id === 'kamna' && l > 2)) ? l : 0;
}
export const kdeCs = (G: Game, id: string) => adresa(G, kdeStoji(G.c, id) || '', false);
/** Je tenhle kus nábytku postavená stanice? Ta se nerozebírá, ale stěhuje. */
export function jeStanice(c: City, k: string, b: { kind: any; x: number; z: number; w: number; d: number }): string {
  for (const s of STATIONS) {
    if (s.prop !== b.kind || kdeStoji(c, s.id) !== k) continue;
    const p = (c.puts[k] || []).findLast(q => q.k === s.prop);
    if (p && Math.abs(p.x - b.x - b.w / 2) < 0.1 && Math.abs(p.z - b.z - b.d / 2) < 0.1) return s.id;
  }
  return '';
}
// ——— kamna ———
/** Kolik minut vydrží jeden kus v kamnech. */
export const HORI: Record<string, number> = { uhli: 240, vorkut: 480, drevo: 150 };
export const paliva = () => Object.keys(HORI).map(i => [i, has(S.store, i) + has(S.inv, i)] as [string, number]);
/** Je venku tak, že se vyplatí topit? */
export const jeTreba = (G: Game) => temp() + teploK(G) < 14;
/** Do kterého času kamna hoří. */
export const hori = (G: Game) => (G.c.topi || 0) > S.t;
/** Přiloží jeden kus. Uhlí má přednost, když je ho dost; otužilec v partě hlídá, aby se zbytečně netopilo. */
function priloz(G: Game, /** jen odhad: ubírá se z tohohle seznamu, ne z domova */ nanecisto?: [string, number][]): number {
  const P = (nanecisto || paliva()).filter(x => x[1] > 0),
    k = P.find(x => x[0] !== 'drevo' && x[1] >= 10) || P.find(x => x[0] === 'drevo') || P[0],
    i = k?.[0];
  if (!i) return 0;
  if (nanecisto) k[1]--;
  else spend([S.store, S.inv], i, 1);
  return HORI[i] * hlidaKamna(G);
}
/** Hlídat je může jen ten, kdo je doma: z výpravy ani ze zajetí na kamna nikdo nedohlédne. */
const hlidaKamna = (G: Game) => ([...G.c.crew, ...S.parta].some(q => !q.vyp && maRys(q, 'otuzily')) ? 2 : 1);
/** Kolik minut vydrží jeden kus právě teď: s tím, kdo kamna hlídá, a s vánicí, která to z nich vytahuje komínem. */
export const vydrzi = (G: Game, i: string) => (HORI[i] * hlidaKamna(G)) / topiVanice(G.c);
/** Dokud je někdo doma a je zima, přikládá se samo. Volá se, když uplyne čas. */
export function topeni(G: Game, min: number, nanecisto?: [string, number][]) {
  const c = G.c;
  if (!tady(G, 'kamna') || !jeTreba(G) || topiMesto(c)) return;
  let t = Math.max(c.topi || 0, S.t - min);
  for (let i = 0; i < 40 && t < S.t; i++) {
    const d = priloz(G, nanecisto);
    if (!d) break;
    // ve velké vánici to z kamen vytahuje komín
    t += d / topiVanice(c);
  }
  c.topi = t;
}
/** Rozdělá oheň, když nehoří. Vrátí, jestli je na čem vařit a u čeho se ohřát. */
export function zatop(G: Game): boolean {
  if (!tady(G, 'kamna')) return false;
  if (hori(G)) return true;
  const d = priloz(G);
  // jedna dávka vydrží stejně, ať ji přiloží kdokoliv: ve velké vánici to z kamen vytahuje komín
  if (d) G.c.topi = S.t + d / topiVanice(G.c);
  return !!d;
}
/** Co doma hřeje právě teď: kamna podle stupně, nebo radiátor z teplárny. Nula = nic. */
export const hreje = (G: Game) => Math.max(hori(G) ? tady(G, 'kamna') : 0, G.floor && G.isHome() && topiMesto(G.c) ? 3 : 0);
/** Dá se tu vařit? Buď hoří, nebo je čím zatopit. */
export const jdeTopit = (G: Game) => !!tady(G, 'kamna') && (hori(G) || paliva().some(x => x[1] > 0));
// ——— generátor ———
/** Kolik dní vydrží kanystr. */
export const NADRZ = 4;
/** Nový den: generátor si vezme benzín z toho, co je po ruce (doma i z batohu, na dálku jen ze skladu). Vrátí, jestli běží. */
export function dolej(c: City, z = [S.store, S.inv]): boolean {
  if (!c.stations.generator) return false;
  let b = c.benz ?? 0;
  if (b < 1 && spend(z, 'kanystr', 1)) b = NADRZ;
  // půlka = dnes ještě dojede na to, co je v nádrži; nula = stojí
  c.benz = b < 1 ? 0 : b - 1 || 0.5;
  return b >= 1;
}
/** O kolik proud pomáhá: 1 = generátor nemám, nebo stojí. */
export const proud = (c: City) => (c.benz === 0 ? 1 : 1 + [0, 0.25, 0.5, 1][c.stations.generator || 0]);

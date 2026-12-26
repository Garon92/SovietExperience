// Vlak jako domov: vagony, nastupování a vystupování. Vlak je vlastní malé místo, které jede s hráčem.
import type { Game } from './game';
import type { City } from '../core/state';
import { S, dayN, zavesVlak } from '../core/state';
import { AUT } from '../data/auta';
import { jeVlak, odVlaku, VLAK, misto } from '../data/mista';
import { MUSTEK, TAH, VAG, VAG_L, zacatek } from '../data/vagony';
import { stupen } from '../data/tuning';
import { PROPS } from '../world/props';
import { VLAK_X, VLAK_Z } from '../world/souprava';
import { hash } from '../core/rng';
import type { Auto } from './obchod';
import type { P2 } from '../world/level';

/** Klíč jediného „bytu“ ve vlaku. */
export const BYT_V = '0/0/0/1';
/** Vlak, ve kterém hráč zrovna je. */
export const vlakJa = (): Auto | undefined => (S.vlak && jeVlak(S.city) ? (S.auta as Auto[] | undefined)?.find(a => a.id === S.vlak!.a) : undefined);
export const naVlaku = () => !!S?.vlak && jeVlak(S.city);
/** Kdy se vlak cestou příště zastaví; 0 = už nikde. */
export const zastavka = () => {
  const j = naVlaku() ? S.vlak!.j : undefined,
    u = j?.ud[0];
  // stojící vlak na trati: probudí toho, kdo v něm spí, dřív než dojdou až k němu
  if (!j) return S?.vst && odVlaku(S.city) === S.vst.id ? Math.max(S.t + 1, S.vst.v - (S.vst.h ? 0 : 25)) : 0;
  return u ? j.t0 + (j.t1 - j.t0) * u[0] : 0;
};
/** Jede právě teď? */
export const jedeVlak = () => (naVlaku() ? S.vlak!.j : undefined);
export const maVagon = (id: string, a = vlakJa()) => !!a?.vag?.includes(id);
/** Kolik vagonů ještě utáhne. */
export const vagTah = (a: Auto) => (TAH[a.t] || 0) + (TAH[a.t] ? stupen(a.up, 'tah') : 0);
export const volnoVag = (a: Auto) => Math.max(0, vagTah(a) - (a.vag?.length || 0));
/** Proč se nedá nastoupit; prázdné = dá. */
export function nejdeNastoupit(a: Auto): string {
  if (!a.vag?.length) return 'Nejdřív služební vůz';
  if (a.trasa) return 'Vlak jezdí na trase';
  if (a.vrak) return 'Vlak ještě nejede';
  return '';
}
/** Věci jednoho vagonu na jejich místech. */
function veciVagonu(id: string, i: number, seed: number) {
  const x0 = VLAK_X + zacatek(i);
  return VAG[id].veci.map(([k, x, z, ry = 0, on], n) => {
    const d = (PROPS as any)[k],
      sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d;
    return { k, x: x0 + x + w / 2, z: VLAK_Z + z + h / 2, ry, seed: hash([seed, id, i, n].join('/')) % 1e9, on: !!on, room: 0 };
  });
}
/** Dobuduje, co v zápisu vlaku ještě není: nové vagony, zařízení a stanice. */
export function zarid(a: Auto) {
  const c = a.ves!,
    V = a.vag || [],
    P = (c.puts[BYT_V] ||= []) as any[];
  for (let i = a.vyb || 0; i < V.length; i++) P.push(...veciVagonu(V[i], i, c.seed));
  a.vyb = V.length;
  const st: Record<string, number> = {};
  for (const v of V) for (const [k, n] of Object.entries(VAG[v].st || {})) st[k] = Math.max(st[k] || 0, n);
  c.stations = st;
  c.stan = Object.fromEntries(Object.keys(st).map(k => [k, BYT_V]));
}
/** Záznam vlaku jako místa. Vzniká napoprvé a pak jezdí s hráčem. */
function zaznam(a: Auto, mesto: string): City {
  const m = misto(mesto)!,
    id = mesto + VLAK;
  if (!a.ves) {
    const seed = (hash(a.id + S.seed) % 1e6) + 17;
    a.ves = {
      id,
      seed: seed === S.seed ? seed + 1 : seed,
      danger: 0,
      biome: 'les',
      gen: 2,
      kraj: m.kraj,
      vel: 1,
      base: { b: -1, sec: 0, floor: 0, flat: 1 },
      own: [BYT_V],
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: dayN(),
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {}
    };
  }
  a.ves!.id = id;
  a.ves!.kraj = m.kraj;
  zarid(a);
  return a.ves!;
}
/** Vlak se právě přesunul k jinému městu: všechno kromě vlaku samotného platí podle něj. */
export function vlakU(a: Auto, mesto: string) {
  if (jeVlak(S.city)) delete S.cities[S.city];
  zaznam(a, mesto);
  S.city = mesto + VLAK;
  zavesVlak(S);
}
/** Přestaví vlak na místě: přibyl nebo ubyl vagon. */
export function prestavVlak(G: Game) {
  const a = vlakJa();
  if (!a) return;
  zarid(a);
  S.kde = undefined;
  const m: P2 = [G.me.x, G.me.z];
  G.load();
  const F = G.floor;
  if (F && F.lvl.in(...m) && F.lvl.free(...m)) G.me.at(m[0], m[1], F.y);
  G.look2();
}
/** Připojí vagon na konec. */
export function pripoj(a: Auto, id: string) {
  (a.vag ||= []).push(id);
  if (a.ves) zarid(a);
}
/** Odpojí vagon: co stojí za ním, se posune dopředu. */
export function odpoj(a: Auto, i: number) {
  const x0 = VLAK_X + zacatek(i),
    krok = VAG_L + MUSTEK;
  a.vag!.splice(i, 1);
  if (!a.ves) return;
  const P = a.ves.puts[BYT_V] as any[] | undefined;
  if (P) a.ves.puts[BYT_V] = P.filter(p => p.x < x0 || p.x >= x0 + VAG_L).map(p => (p.x < x0 ? p : { ...p, x: p.x - krok }));
  a.vyb = Math.min(a.vyb || 0, (a.vyb || 0) > i ? (a.vyb || 0) - 1 : a.vyb || 0);
  a.ves.doors = {};
  zarid(a);
}
export const jmenoVlaku = (a: Auto) => a.jm || AUT[a.t].cs;
export const uMesta = () => odVlaku(S.city);

// Kdo při nájezdu kde stojí: na věži, u brány, nebo v okně domu. Ptá se sem živý nájezd, výpočet obrany i karta v Partě,
// takže všechny tři říkají totéž.
import type { City, Crew, Mach } from '../core/state';
import { VEZ, zbranV } from '../data/vyroba';
import { silaN } from './vyzkum';
import { FH, Win } from '../world/panelak';
import type { Bld } from '../world/panelak';
import { hlidkuji } from './domov';
import { hlidaci } from './obyvatele';
import { ITEMS } from '../data/items';
import { silaHlidky } from './strelba';

export type Misto = 'vez' | 'brana' | 'okno' | 'zaloha';
export interface Hlidka {
  q: Crew;
  kde: Misto;
  /** kolikátý na tom místě je */ i: number;
}
/** Kolik lidí se vejde k bráně a kolik nejvýš do oken. */
export const UBRANY = 4,
  VOKNECH = 8;
/** Jak se odkud střílí: dostřel, jistota rány, za kolik vteřin je další. */
export const STANOVISTE: Record<Exclude<Misto, 'zaloha'>, { dost: number; tref: number; cad: [number, number] }> = {
  vez: { dost: VEZ.dost, tref: 0.66, cad: [VEZ.cad * 0.85, VEZ.cad * 1.2] },
  brana: { dost: 11, tref: 0.5, cad: [1, 1.5] },
  okno: { dost: 12, tref: 0.56, cad: [1.3, 1.9] }
};
/** Dostřel a tempo na určitém místě: vylepšená věž dostřelí dál a Palba ji zrychlí. Podle téhož se střílí při nájezdu. */
export const stanovisteV = (kde: Exclude<Misto, 'zaloha'>, vez?: Mach) => {
  const s = STANOVISTE[kde],
    p = kde === 'vez' && vez ? 1 + silaN('n_palba') : 1;
  return { ...s, dost: s.dost * (kde === 'vez' && vez ? zbranV(vez).dost : 1), cad: s.cad.map(x => x / p) as [number, number] };
};
const strelec = (q: Crew) => {
  const d = q.eq?.zbran && ITEMS[q.eq.zbran.i];
  return (d && d.ammo && !d.hod ? silaHlidky(d) : 0.95) * (1 + q.lvl * 0.05);
};
/**
 * Rozestaví všechny, kdo hlídají. Kdo má určeno kde, jde tam; na věž jinak nejlepší střelec a ostatní napůl do oken a k bráně.
 * Kdo se nevejde, ten zůstane v záloze, dokud se někde neuvolní místo.
 */
export function rozestav(c: City, vezi: number, oken = VOKNECH): Hlidka[] {
  const L = [...hlidkuji(c), ...hlidaci(c)],
    mist = { vez: vezi, brana: UBRANY, okno: Math.min(VOKNECH, oken), zaloha: 1e9 },
    ma = { vez: 0, brana: 0, okno: 0, zaloha: 0 },
    o = new Map<Crew, Hlidka>(),
    dej = (q: Crew, kde: Misto) => ma[kde] < mist[kde] && !!o.set(q, { q, kde, i: ma[kde]++ });
  for (const q of L) if (q.stoji) dej(q, q.stoji);
  const volni = () => L.filter(q => !o.has(q));
  for (const q of volni()
    .filter(q => !q.stoji)
    .sort((a, b) => strelec(b) - strelec(a)))
    if (!dej(q, 'vez')) break;
  for (const q of volni()) {
    const P: Misto[] = ma.okno <= ma.brana ? ['okno', 'brana'] : ['brana', 'okno'];
    if (!P.some(k => dej(q, k)) && !dej(q, 'vez')) dej(q, 'zaloha');
  }
  return L.map(q => o.get(q)!);
}
export const MISTA: Record<Misto, [string, string, string]> = {
  vez: ['Věž', 'na věži', 'Dostřelí nejdál a trefí nejčastěji.'],
  brana: ['Brána', 'u brány', 'Střílí nejrychleji, ale stojí na zemi a přes zeď nevidí.'],
  okno: ['Okno', 'v okně', 'Vidí přes ploty a stroje na celý dvůr.'],
  zaloha: ['Záloha', 'v záloze', 'Všude je plno, při nájezdu bude v domě. Postav další věž, nebo někomu dej jinou práci.']
};
/** Kolik lidí kde stojí, pro bublinu: jen místa, kde někdo je. */
export const poctyHlidky = (L: Hlidka[]): [string, number][] =>
  (['vez', 'brana', 'okno', 'zaloha'] as Misto[]).map(k => [MISTA[k][1], L.filter(h => h.kde === k).length] as [string, number]).filter(q => q[1]);
/** Okna, ze kterých jde střílet: jen z bytů, kde bydlíš ty nebo tvoji lidé, a nejvýš z pátého patra. Nejdřív ta, odkud je dobře vidět na dvůr. */
export function oknaDomu(W: Win[], sec: number, mujByt: (w: Win) => boolean, brana: [number, number]): Win[] {
  const L = W.filter(w => w.sec === sec && w.floor < 5 && !w.bal && w.h >= 0.9 && w.w >= 0.6 && mujByt(w)),
    cena = (w: Win) => Math.abs(w.floor - 1.4) * 2 + Math.hypot(w.x - brana[0], w.z - brana[1]) * 0.15,
    o: Win[] = [];
  // dva sousedi v okně o metr vedle by vypadali jako dvojčata
  for (const w of L.sort((a, b) => cena(a) - cena(b))) {
    if (o.length >= VOKNECH) break;
    if (!o.some(q => q.floor === w.floor && Math.hypot(q.x - w.x, q.z - w.z) < 1.3)) o.push(w);
  }
  return o;
}
/** Vidí z věže na zem? Plot, stroj i strom přestřelí, dům vyšší než dráha střely ne. */
export function zVeze(x0: number, z0: number, x: number, z: number, dum: (x: number, z: number) => Bld | undefined): boolean {
  const n = Math.ceil(Math.hypot(x - x0, z - z0) * 2);
  for (let k = 1; k < n; k++) {
    const t = k / n,
      B = dum(Math.floor(x0 + (x - x0) * t), Math.floor(z0 + (z - z0) * t));
    if (B && (B.vyska ?? B.floors * FH + 1) > HLAVEN_VEZE + (1.1 - HLAVEN_VEZE) * t) return false;
  }
  return true;
}
/** Jak vysoko má hlídač na věži hlaveň. */
export const HLAVEN_VEZE = 5.4;
/** Vidí z okna na zem? Jen před dům, a co stojí v cestě vyšší než výstřel, to ho zastaví. */
export function zOkna(
  w: Win,
  x: number,
  z: number,
  vlastni: Bld,
  L: { in(x: number, z: number): boolean; i(x: number, z: number): number; solid: ArrayLike<any>; low: ArrayLike<any> },
  dum: (x: number, z: number) => Bld | undefined
): boolean {
  if ((w.n ? x - w.x : z - w.z) < 0.4) return false;
  const n = Math.ceil(Math.hypot(x - w.x, z - w.z) * 2);
  for (let k = 1; k < n; k++) {
    const t = k / n,
      a = Math.floor(w.x + (x - w.x) * t),
      b = Math.floor(w.z + (z - w.z) * t);
    if (!L.in(a, b) || !L.solid[L.i(a, b)] || L.low[L.i(a, b)]) continue;
    const B = dum(a, b);
    if (B === vlastni) continue;
    if ((B ? (B.vyska ?? B.floors * FH + 1) : 2.4) > w.y + (1.1 - w.y) * t) return false;
  }
  return true;
}

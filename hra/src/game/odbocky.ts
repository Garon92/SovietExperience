// Odbočky: malé místo, které hráč ještě nezná a které leží skoro po cestě. Na kartě cesty ho ukáže starý atlas, u silnice k němu vede směrovka.
// Zastavit se dá jen dobrovolně a předem, nikdy se to neplete do jízdy. Kdo projede, tomu místo zůstane na mapě.
import { S, add, clamp, it, kg, maxKg, take, um, volne } from '../core/state';
import { hash } from '../core/rng';
import { AUT } from '../data/auta';
import { CITIES, dLon } from '../data/cities';
import { DRUH, NA_SMEROVCE, jeMale, kMestu, misto, okoli, type Male } from '../data/mista';
import { azbuka } from '../data/tuning';
import { objem } from '../data/zbozi';
import type { Hra } from './base';
import { zna } from './cestuj';
import { jeSpoj, kusu, minutCesty, naJidlo, planCesty, type Cesta } from './doprava';
import { zKterych } from './koleje';
import { vlastnich } from './dvory';
import { kmM } from './vzdalenosti';
import { nadNechane, volnoNa } from './obchod';

/** O kolik si hráč zastávkou nanejvýš zajede. */
export const ZAJIZDKA = { km: 20, min: 90, pal: 0.3 };
export interface Odbocka {
  id: string;
  m: Male;
  /** na kterém podílu cesty se odbočuje */ k: number;
  /** o kolik je to dál a déle */ km: number;
  min: number;
  /** cesta sem a odsud do původního cíle */ tam: Cesta;
  dal: Cesta;
}
const usek = (a: string, b: string) => [kMestu(a), kMestu(b)].sort().join('|');
/** Vzdušná čára ve stupních: jen na hrubé síto, pro které by skutečná cesta byla zbytečně drahá. */
const cara = (a: { lon: number; lat: number }, b: { lon: number; lat: number }) =>
  Math.hypot(dLon(a.lon, b.lon) * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180), a.lat - b.lat) * 111.2;
/** Malá místa skoro po cestě, v pořadí, které je pro tuhle dvojici měst pořád stejné. */
function kandidati(od: string, kam: string): Male[] {
  const A = misto(od),
    B = misto(kam);
  if (!A || !B) return [];
  const d = cara(A, B),
    vzd = (m: { lon: number; lat: number }) => cara(A, m) + cara(m, B) - d,
    u = usek(od, kam);
  return CITIES.filter(c => vzd(c) < 130)
    .flatMap(c => okoli(c.id))
    .filter(m => {
      if (m.id === od || m.id === kam || zna(m.id) || vzd(m) * 1.25 > ZAJIZDKA.km + 4) return false;
      const k = cara(A, m) / Math.max(1, cara(A, m) + cara(m, B));
      return k > 0.22 && k < 0.78;
    })
    .sort((a, b) => hash(u + a.id + S.seed) - hash(u + b.id + S.seed));
}
/** Jede se po zemi, po svých nebo vlastním vozem, a hráč tudy ještě nejel? Jen tak je co objevit. */
export const jdeOdbocit = (c: Cesta, od = S.city): boolean =>
  !c.ne &&
  !c.voda &&
  c.km > 60 &&
  !jeMale(c.kam) &&
  !jeSpoj(c.auto) &&
  (!c.auto || AUT[c.auto.t].kudy === 'silnice') &&
  kMestu(od) !== kMestu(c.kam) &&
  !S.pout?.includes(usek(od, c.kam));
/** Která odbočka patří k téhle cestě. */
export function odbocka(G: Hra, c: Cesta, od = S.city): Odbocka | null {
  if (!jdeOdbocit(c, od)) return null;
  for (const m of kandidati(od, c.kam).slice(0, 8)) {
    const a = kmM(od, m.id),
      b = kmM(m.id, c.kam);
    if (a + b - kmM(od, c.kam) > ZAJIZDKA.km * (um('rizTeren') ? 1.25 : 1)) continue;
    const tam = planCesty(G, m.id, c.auto, od),
      dal = planCesty(G, c.kam, c.auto, m.id),
      km = tam.km + dal.km - c.km,
      min = minutCesty(tam) + minutCesty(dal) - minutCesty(c);
    if (tam.ne || dal.ne || tam.voda || dal.voda || km > ZAJIZDKA.km || min > ZAJIZDKA.min) continue;
    if (c.pal && (tam.pal?.[1] || 0) + (dal.pal?.[1] || 0) - c.pal[1] > Math.max(ZAJIZDKA.pal, c.pal[1] * 0.05)) continue;
    return { id: m.id, m, k: clamp(a / (a + b), 0.2, 0.8), km: Math.max(0, km), min: Math.max(0, min), tam, dal };
  }
  return null;
}
/** Co se na zbytek cesty vezme s sebou: z domova ani z jiných vozů se od zastávky už nic nevytáhne. */
export interface NaDalsi {
  L: [odkud: any[], kus: any, n: number][];
  /** totéž po druzích, ať to jde vypsat */ V: [string, number][];
  ne?: string;
}
export function naDalsi(o: Odbocka): NaDalsi {
  const a = o.tam.auto,
    moje = [S.inv, ...(a ? [a.nak] : [])],
    jinde = [...new Set(zKterych())].filter(l => !moje.includes(l)),
    L: NaDalsi['L'] = [],
    V = new Map<string, number>();
  let misto = a ? volnoNa(a, '') : maxKg() - kg(),
    chybi = '';
  const vaha = (i: string) => (a ? objem(i) : it(i).kg || 0.01),
    vezmi = (l: any[], s: any, n: number): number => {
      const v = Math.min(n, Math.floor(misto / vaha(s.i) + 1e-6));
      if (v <= 0) return 0;
      L.push([l, s, v]);
      V.set(s.i, (V.get(s.i) || 0) + v);
      misto -= v * vaha(s.i);
      return v;
    };
  // palivo: první úsek se zaplatí napřed z domova, druhý už jen z toho, co jede s hráčem
  const i = o.tam.pal?.[0];
  if (i) {
    let zb = (o.tam.pal?.[1] || 0) + (o.dal.pal?.[1] || 0) - (i === 'kanystr' ? a?.nad || 0 : 0) - moje.reduce((n, l) => n + volne(l, i), 0);
    for (const l of jinde)
      for (const s of l.filter(s => s.i === i)) {
        if (zb <= 1e-6) break;
        zb -= vezmi(l, s, Math.min(Math.ceil(zb - 1e-6), s.n, Math.max(0, Math.floor(nadNechane(l, i)))));
      }
    if (zb > 1e-6) chybi = 'Na cestu dál by nezbylo palivo';
  }
  // jídlo: od nejlevnějšího, stejně jako se na cestě jí
  let zb = o.tam.jidlo + o.dal.jidlo - moje.reduce((n, l) => n + porci(l), 0);
  for (const [l, s, n] of jinde
    .flatMap(l => {
      const v = vlastnich(l);
      return l.filter(s => naJidlo(s) && v(s) > 0).map(s => [l, s, v(s)] as [any[], any, number]);
    })
    .sort((x, y) => it(x[1]).val - it(y[1]).val)) {
    if (zb <= 0) break;
    zb -= vezmi(l, s, Math.min(zb, n));
  }
  if (zb > 0 && o.tam.jidlo + o.dal.jidlo <= o.tam.mam) chybi ||= a ? 'Jídlo na cestu dál se do vozu nevejde' : 'Jídlo na cestu dál neuneseš';
  return { L, V: [...V], ne: chybi || undefined };
}
const porci = (l: any[]) => {
  const v = vlastnich(l);
  return kusu(l.filter(s => naJidlo(s)).map(s => ({ ...s, n: Math.max(0, v(s)) })));
};
/** Hráč se rozhodl cestou zastavit: naloží se i na zbytek cesty a mapa si pamatuje, kam se jede dál. */
export function zastavCestou(o: Odbocka): string {
  const N = naDalsi(o);
  if (N.ne) return N.ne;
  const kam = o.tam.auto?.nak || S.inv;
  for (const [l, s, n] of N.L) add(kam, take(l, s, n)!);
  S.pak = { z: o.id, kam: o.dal.kam };
  return '';
}
/** Kam měl hráč původně namířeno, když se tu jen zastavil. */
export const pakKam = (): string | undefined => (S.pak && S.pak.z === S.city && misto(S.pak.kam) ? S.pak.kam : undefined);
/** Co je na směrovce, která k místu vede. */
export const naSmerovce = (id: string): string => {
  const m = misto(id);
  return m && jeMale(id) ? NA_SMEROVCE[(m as Male).typ] || azbuka(m.cs) : '';
};
/** Jak se místu říká, dokud ho hráč neviděl. */
export const druhOdb = (o: Odbocka) => DRUH[o.m.typ];

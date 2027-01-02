// Výpravy: parta vyrazí bez hráče, za den dva se vrátí s nákladem, zprávou, nebo s obvazem na hlavě.
import type { Hra } from './base';
import { naladaV } from './vliv';
import { S, Crew, City, zKrabic, um, cesta, dayN, stat, clamp, it, take, cityS, pribude, kapsa, pancirKusu } from '../core/state';
import { maRys } from './lide';
import { ITEMS } from '../data/items';
import { misto } from '../data/mista';
import { JOBS } from '../data/rules';
import { R } from '../core/rng';
import type { Dov } from '../data/postava';
import { jinaPrace, platny, porceLidi, porciVeSkladu, proLidi, uciSe } from './domov';
import { svych } from './dvory';
import { roste, ulehl } from './parta';
import { objevU, zbyvaMist } from './cestuj';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { denHlidek } from './tma';
export interface Vyprava {
  id: string;
  typ: TypV;
  /** kdo šel */ kdo: string[];
  /** kde hledají. Vracejí se domů, i když se mezitím domov přestěhoval */ m: string;
  /** den návratu */ do: number;
}
export type TypV = 'sber' | 'lov' | 'pruzkum' | 'karty';
export const VYPRAVY: Record<TypV, { cs: string; ic: string; t: string; dni: number; dov: Dov; neb: number; co: string; W: Record<string, number> }> =
  {
    sber: {
      cs: 'Sběr',
      ic: 'crate',
      t: 'Materiál z rozbitých domů.',
      dni: 1,
      dov: 'tez',
      neb: 9,
      co: 'materiál',
      W: { srot: 9, prkna: 7, drat: 5, soucastky: 5, latka: 4, sklo: 3, cu: 3, trubka: 2, kabel: 1.4, elektronka: 1, aku: 0.5 }
    },
    lov: {
      cs: 'Lov',
      ic: 'wolf',
      t: 'Maso, kůže a ryby.',
      dni: 1,
      dov: 'str',
      neb: 12,
      co: 'jídlo',
      W: { maso: 9, ryba: 6, kuze: 4, kozesina: 1.6, houby: 3, bylinky: 3 }
    },
    pruzkum: {
      cs: 'Průzkum',
      ic: 'kompas',
      t: 'Najdou nové místo v okolí.',
      dni: 2,
      dov: 'tic',
      neb: 12,
      co: 'malé místo',
      W: { mapa: 1, dalekohled: 0.4, naboje9: 4, tusonka: 4, zapalky: 3, cigarety: 3 }
    },
    karty: { cs: 'Přivýdělek', ic: 'coin', t: 'Práce u cizích, rubly na dlaň.', dni: 2, dov: 'obc', neb: 4, co: 'rubly', W: {} }
  };
export const vypravy = (): Vyprava[] => (S.vypravy ||= []);
/** Kolik výprav smí být venku naráz. */
export const kolikVyprav = () => (um('velVyprava') ? 1 : 0) + (um('velOddily') ? 2 : 0) + (cesta('nacelnik') ? 1 : 0);
/** Co výpravě přidá to, co má člověk v ruce a na sobě: lepší zbraň a pancíř pomůžou víc než kudla. */
export function vyzbroj(q: Crew): number {
  const z = q.eq?.zbran && it(q.eq.zbran),
    rana = z?.dmg ? (((z.dmg[0] + z.dmg[1]) / 2 / (z.ap || 4)) * (100 + (z.hit || 0))) / 100 : 0,
    zbroj = Object.values(q.eq || {}).reduce((a, s) => a + (s ? pancirKusu(s) : 0), 0);
  return (z ? 0.35 + clamp((rana - 2.5) * 0.11 + (z.rng! > 2 ? 0.1 : 0), 0, 0.85) : 0) + Math.min(0.6, zbroj / 50);
}
/** Nebezpečí v procentech: víc lidí, zkušenější a líp vyzbrojená parta to srazí. */
export function nebezpeci(c: City, t: TypV, L: Crew[], /** jak by to bylo s holýma rukama */ bezVybavy = false): number {
  const V = VYPRAVY[t],
    sila = L.reduce((a, q) => a + 0.5 + q.lvl * 0.07 + (q.dov?.[V.dov] || 0) / 90 + (bezVybavy ? 0 : vyzbroj(q)), 0);
  return Math.round(clamp((V.neb + c.danger * 5) / Math.max(0.6, sila * 0.8), 2, 70));
}
/** Komu hráč slíbil odvoz, ten se nikam nerozejde: jede s ním, jakmile hráč vyrazí. */
export const slibena = (id: string) => !!S.vezu?.some(v => v.id === id);
/** Kolik jídla si vezmou s sebou. Střídmý sní půlku a kuchař ušetří třetinu, stejně jako doma. */
export const jidloVypravy = (t: TypV, L: Crew[]): number => Math.max(1, Math.ceil(porceLidi(L) * VYPRAVY[t].dni - 1e-6));
export function vysli(G: Hra, t: TypV, L: Crew[]): string {
  srovnejVypravy();
  if (vypravy().length >= kolikVyprav()) return 'Už jsou venku';
  if (!L.length || L.length > 3) return 'Pošli jednoho až tři';
  if (L.some(q => !platny(q))) return 'Někdo stůně';
  const s = L.find(q => slibena(q.id));
  if (s) return `${s.name.split(' ')[0]} čeká, až ${s.f ? 'ji' : 'ho'} odvezeš`;
  const jidla = jidloVypravy(t, L),
    f = proLidi().sort((a, b) => it(a).val - it(b).val);
  if (porciVeSkladu() < jidla) return `Na cestu chtějí ${jidla}× jídlo`;
  let n = jidla;
  for (const s of f) {
    const k = Math.min(n, s.n, svych(S.store, s.i));
    take(S.store, s, k);
    if ((n -= k) <= 0) break;
  }
  // dvě výpravy vyslané ve stejné minutě se nesmí splést
  let id = 'v' + Math.floor(S.t);
  while (vypravy().some(x => x.id === id)) id += 'b';
  const v: Vyprava = { id, typ: t, kdo: L.map(q => q.id), m: S.city, do: dayN() + VYPRAVY[t].dni };
  for (const q of L) q.vyp = v.id;
  vypravy().push(v);
  stat('vyprav');
  cvic('vel', 45, 'vyprava' + t);
  G.save();
  return '';
}
/** Za kolik minut se výprava vrátí: dochází o půlnoci, do které jí zbývají dny. Platí i pro tu, která teprve vyrazí. */
export const doNavratu = (v: { do: number }) => Math.max(1, (v.do - dayN()) * 1440 - (S.t % 1440));
/** Kdy by se vrátila výprava vyslaná právě teď. */
export const navratPo = (t: TypV) => doNavratu({ do: dayN() + VYPRAVY[t].dni });
const vsichni = () => [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)];
/** Kdo z výpravy ještě žije, ať je teď doma kdekoliv. */
export const clenove = (v: Vyprava) => vsichni().filter(q => q.vyp === v.id && v.kdo.includes(q.id));
/** Kdo je zapsaný na výpravě, která už neexistuje, ten je doma: jinak by nesměl pracovat ani jít s hráčem. */
export function srovnejVypravy() {
  for (const q of vsichni()) if (/^v\d/.test(q.vyp || '') && !vypravy().some(v => v.id === q.vyp && v.kdo.includes(q.id))) delete q.vyp;
  // z výpravy, ve které už nikdo není, se nikdo nevrátí a nezabírá místo další
  S.vypravy = vypravy().filter(v => clenove(v).length);
}
/** Ráno: kdo má dneska dojít, dojde. */
export function denVyprav(G: Hra, N: string[]) {
  let doma = false;
  denHlidek(G, N);
  for (const v of [...vypravy()]) {
    if (v.do > dayN()) continue;
    S.vypravy = vypravy().filter(x => x !== v);
    const L = clenove(v),
      // domů je tam, kde teď bydlí
      kam = Object.values(S.cities).find(x => x.crew.some(q => L.includes(q))) || cityS(),
      c = S.cities[v.m] || kam;
    if (!L.length) continue;
    for (const q of L) delete q.vyp;
    if (kam.id === S.city) doma = true;
    const V = VYPRAVY[v.typ],
      sk = kam.id === S.city ? S.store : (kam.sklad ||= []),
      um0 = Math.max(...L.map(q => q.dov?.[V.dov] || 0)),
      zle = R() * 100 < nebezpeci(c, v.typ, L),
      k = (zle ? 0.35 : 1) * (1 + um0 / 90) * (0.6 + L.length * 0.55) * (1 + c.danger * 0.08),
      jm = L.map(q => q.name.split(' ')[0]).join(L.length === 2 ? ' a ' : ', '),
      sum = new Map<string, number>();
    if (v.typ === 'karty') {
      const r = Math.round(k * V.dni * R.f(26, 44));
      kapsa(r);
      N.push(`${jm}: z práce ${r} ₽`);
    } else {
      const b = Math.round(k * V.dni * (v.typ === 'pruzkum' ? 2 : 6) * R.f(0.8, 1.25));
      for (let i = 0; i < b; i++) {
        const w = R.w(V.W);
        sum.set(w, (sum.get(w) || 0) + 1);
      }
      for (const [i, n] of sum) pribude(sk, i, n, 20);
      const vec = [...sum].sort((a, b) => ITEMS[b[0]].val * b[1] - ITEMS[a[0]].val * a[1]);
      N.push(
        `${jm} se vrátil${L.length > 1 ? (L.every(q => q.f) ? 'y' : 'i') : L[0].f ? 'a' : ''}: ` +
          (vec.map(([i, n]) => `${zKrabic(i, n)}× ${ITEMS[i].cs.toLowerCase()}`).join(', ') || 'nic')
      );
      if (v.typ === 'pruzkum') {
        const zbylo = zbyvaMist(v.m),
          o = objevU(v.m, zle ? 0 : 1 + (um0 > 55 ? 1 : 0));
        for (const x of o) N.push(`Na mapě přibylo: ${misto(x.id)!.cs}`);
        if (!o.length) N.push(zbylo ? 'Nové místo tentokrát nenašli' : 'Nové místo už v okolí není');
      }
    }
    for (const q of L) {
      q.mood = clamp(q.mood + (zle ? -0.5 * naladaV() : 0.35), -3, 3);
      if (q.dov) q.dov[V.dov] = Math.min(100, (q.dov[V.dov] || 0) + 2.4 * uciSe(q));
      if (jinaPrace(q)) N.push(`${q.name.split(' ')[0]} teď doma ${JOBS[q.job][0].toLowerCase()}, jde ${q.f ? 'jí' : 'mu'} to líp`);
    }
    if (zle) {
      const q = R.pick(L),
        cely = maRys(q as any, 'hrdina');
      if (!cely) ulehl(G as any, q, um('lecHoji') ? 720 : 2160);
      N.push(`${q.name} ${q.f ? 'přišla' : 'přišel'} ${cely ? 'bez škrábnutí' : 's obvazem'}`);
    }
    // i s tím, co se za ty dny naučil cestou; doma se mu mezitím nic nepočítá
    roste(G as any, L, 18 + V.dni * 19);
    zapis('map', `Výprava: ${V.cs.toLowerCase()}, ${jm}`);
  }
  srovnejVypravy();
  // kdo se vrátil, ten je doma i vidět, ne až po příštím načtení
  if (doma && G.floor) G.oblecParty();
}

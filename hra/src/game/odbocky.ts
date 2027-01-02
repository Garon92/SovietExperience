// Odbočky: malé místo, které hráč ještě nezná a které leží skoro po cestě. Na kartě cesty ho ukáže starý atlas, u silnice k němu vede směrovka.
// Zastavit se dá jen dobrovolně a předem, nikdy se to neplete do jízdy. Kdo projede, tomu místo zůstane na mapě.
import { S, add, clamp, it, jeZam, kg, maxKg, take, um, volne } from '../core/state';
import { hash } from '../core/rng';
import { AUT } from '../data/auta';
import { CITIES, dLon } from '../data/cities';
import { DRUH, NA_SMEROVCE, jeMale, kMestu, misto, okoli, type Male } from '../data/mista';
import { azbuka } from '../data/tuning';
import { objem } from '../data/zbozi';
import type { Hra } from './base';
import { zna } from './cestuj';
import { cimTopi, jeSpoj, kusu, minutCesty, naJidlo, nedojede, planCesty, type Cesta } from './doprava';
import { zKterych } from './koleje';
import { vlastnich } from './dvory';
import { kmM } from './vzdalenosti';
import { nadNechane, vlastni, volnoNa } from './obchod';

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
  /** obě dohromady, bez pobytu: tohle ukáže karta, když se hráč rozhodne zastavit */ cela: Cesta;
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
/** Cesta se zastávkou jako jedna: kilometry, čas, palivo i jídlo jsou součet obou úseků. */
function spojeno(c: Cesta, tam: Cesta, dal: Cesta): Cesta {
  const pal: Cesta['pal'] = tam.pal && dal.pal ? [tam.pal[0], Math.round((tam.pal[1] + dal.pal[1]) * 10) / 10, tam.pal[2]] : c.pal,
    // co sežere spřežení na druhém úseku, to už nikdo nesní
    krm = dal.pal && it(dal.pal[0]).food ? dal.pal[1] : 0;
  return {
    ...c,
    km: tam.km + dal.km,
    den: (minutCesty(tam) + minutCesty(dal)) / 1440,
    zk: undefined,
    pal,
    jidlo: tam.jidlo + dal.jidlo,
    mam: Math.max(0, tam.mam - krm),
    mraz: Math.min(tam.mraz, dal.mraz),
    zima: Math.max(tam.zima, dal.zima)
  };
}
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
    return { id: m.id, m, k: clamp(a / (a + b), 0.2, 0.8), km: Math.max(0, km), min: Math.max(0, min), tam, dal, cela: spojeno(c, tam, dal) };
  }
  return null;
}
/** Co nabídne karta cesty. Kdo už jednou zastavil a jede dál tam, kam měl namířeno, ten jede v klidu: další místo mu jen ukáže směrovka. */
export const nabidniOdb = (G: Hra, c: Cesta): Odbocka | null => (c.kam === pakKam() ? null : odbocka(G, c));
/** Čím se dá topit místo pravého paliva: pálenkou v autě, když ji hráč umí, a dřevem místo uhlí. */
const nahrazka = (i: string): string => (i === 'kanystr' ? (um('varPalenka') ? 'vodka' : '') : i === 'uhli' ? 'drevo' : '');
/** Čím se zaplatí oba úseky za sebou, když je po ruce `ma`: druhý už jen z toho, co zbylo po prvním, i s tím, co zůstalo v nádrži. */
function naDvakrat(i: string, o: Odbocka, nad: number, ma: (x: string) => number): [string, number][] {
  const A = cimTopi(i, o.tam.pal?.[1] || 0, ma, nad),
    B = cimTopi(i, o.dal.pal?.[1] || 0, x => ma(x) - A.co.reduce((n, [y, k]) => n + (y === x ? k : 0), 0), A.nad);
  return [...A.co, ...B.co];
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
    V = new Map<string, number>(),
    /** kolik z které hromádky už jde s sebou: dvakrát se táž věc nenabídne */ vzato = new Map<any, number>(),
    zbyva = (s: any) => s.n - (vzato.get(s) || 0);
  let misto = a ? volnoNa(a, '') : maxKg() - kg(),
    chybi = '';
  const vaha = (i: string) => (a ? objem(i) : it(i).kg || 0.01),
    vezmi = (l: any[], s: any, n: number): number => {
      const v = Math.min(n, zbyva(s), Math.floor(misto / vaha(s.i) + 1e-6));
      if (v <= 0) return 0;
      L.push([l, s, v]);
      vzato.set(s, (vzato.get(s) || 0) + v);
      V.set(s.i, (V.get(s.i) || 0) + v);
      misto -= v * vaha(s.i);
      return v;
    };
  // palivo: první úsek se zaplatí napřed z domova, druhý už jen z toho, co jede s hráčem
  const i = o.tam.pal?.[0],
    /** táhnou zvířata: krmení je zároveň jídlo a nesmí se počítat dvakrát */ krmi = !!i && !!it(i).food,
    krmeni = krmi ? (o.tam.pal?.[1] || 0) + (o.dal.pal?.[1] || 0) : 0;
  if (i) {
    // co patří zákazníkovi, to se cestou nespálí, dokud to hráč nedovolí
    const sSebou = (x: string) => moje.reduce((n, l) => n + (S.topSv ? volne(l, x) : vlastni(l, x)), 0) + (V.get(x) || 0),
      nad = i === 'kanystr' ? a?.nad || 0 : 0,
      dolozit = (x: string, kolik: number) => {
        for (const l of jinde)
          for (const s of l.filter(s => s.i === x && !(krmi && jeZam(s)))) {
            if (kolik <= 1e-6) return;
            kolik -= vezmi(l, s, Math.min(Math.ceil(kolik - 1e-6), s.n, Math.max(0, Math.floor(nadNechane(l, x)))));
          }
      },
      treba = (o.tam.pal?.[1] || 0) + (o.dal.pal?.[1] || 0) - nad;
    dolozit(i, treba - sSebou(i));
    if (treba - sSebou(i) > 1e-6) {
      // zbytek nahradí to, čím se dá topit taky. Platí se po celých kusech a každý úsek zvlášť
      const N = nahrazka(i),
        kolik = N ? naDvakrat(i, o, nad, x => (x === N ? 1e9 : sSebou(x))).reduce((n, [x, k]) => n + (x === N ? k : 0), 0) : 0;
      if (N) dolozit(N, kolik - sSebou(N));
      if (!N || sSebou(N) < kolik - 1e-6) chybi = krmi ? 'Na cestu dál by nezbylo krmení' : 'Na cestu dál by nezbylo palivo';
    }
  }
  // jídlo: od nejlevnějšího, stejně jako se na cestě jí. Co je pro zvířata, to lidem nezbude
  const nalozene = krmi ? V.get(i!) || 0 : 0;
  let zb = o.tam.jidlo + o.dal.jidlo - Math.max(0, moje.reduce((n, l) => n + porci(l), 0) + nalozene - krmeni);
  for (const [l, s, n] of jinde
    .flatMap(l => {
      const v = vlastnich(l);
      return l.filter(s => naJidlo(s) && v(s) > 0).map(s => [l, s, v(s)] as [any[], any, number]);
    })
    .sort((x, y) => it(x[1]).val - it(y[1]).val)) {
    if (zb <= 0) break;
    zb -= vezmi(l, s, Math.min(zb, n - (vzato.get(s) || 0)));
  }
  if (zb > 0 && o.cela.jidlo <= o.cela.mam) chybi ||= a ? 'Jídlo na cestu dál se do vozu nevejde' : 'Jídlo na cestu dál neuneseš';
  return { L, V: [...V], ne: chybi || nedojede(o.cela) || undefined };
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
  const p = o.dal.pal;
  S.pak = { z: o.id, kam: o.dal.kam, ...(p && it(p[0]).food ? { krm: [p[0], p[1]] as [string, number] } : {}) };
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

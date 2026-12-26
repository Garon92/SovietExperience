// Postaví město ze zápisu: stará města starým generátorem, ať se uložená hra nezmění, nová stavebnicí svého kraje.
import { upV } from '../data/tuning';
import { postavZac } from './zacatky';
import { svatebniDvur } from './vztahy';
import { postavKram } from './kram';
import { postavUlici } from './mojeulice';
import type { City, St } from '../core/state';
import { S, obdobi, sviti } from '../core/state';
import { makeEstate, Estate } from '../world/estate';
import { makeMesto } from '../world/mesto2';
import { zeme } from '../world/stavebnice';
import { sezona } from '../world/sezona';
import { VYSTAVISTE } from '../data/moskva';
import { vystO } from './vystava-stav';
import { postavVlak } from '../world/souprava';
import { misto, jeVlak, jeMale, kMestu, obecM, casti, domuCasti, povahaCasti, hlasMista, Male } from '../data/mista';
import { MESTO } from '../data/cities';
import { HLAVNI, SIDLO } from '../data/moc';
import { SPRAVCI } from '../data/spravci';
import { dopln, Stav } from '../world/pridane';
import { rampaTxt } from '../data/raketa';
import { polozLoziska } from '../world/loziska';
import { cisla, hlavniZ } from './moc';
import { naTrati } from './doprava';
import { klicHlasu } from './hlasy';
import { velikost } from './mesto';
import { silaM } from './sila';
import { hash } from '../core/rng';
import { dominanty } from '../world/pohmista';
import { oblec, postavDary, ohenUHlasu } from './kulisy';
import { oblecObdobi } from './obdobi';
import { klicZavati, zavej } from './zavate';
import { polozKonec } from './slidy';
import { postavPodzemi } from './podzemi';
import { klicOkoli, oblecDomov } from './okoli';
import { drzMista, postavPristav } from './pristav';
import { divM } from './divy';
/** Má tu hráč kde bydlet? */
export const maDomov = (c: City) => c.base.b >= 0;
/** Kam chodí dodávky a odměny: do skladu doma, ať je hráč kdekoliv. */
export function skladDoma(): St[] {
  const m = domovMesto();
  return m === S.city ? S.store : (S.cities[m].sklad ||= []);
}
/** Město, kam se hráč vrací; kdo nikde nebydlí, toho zastihnou tady. */
export const domovMesto = (): string => domov() || S.city;
/** Hlavní domov: kam se vozí dárky z cest a kde na hráče čekají. Kdo si nevybral, má ho tam, kde začal bydlet. */
export function domov(): string {
  if (S.dom && S.cities[S.dom] && maDomov(S.cities[S.dom])) return S.dom;
  const c = Object.values(S.cities).find(maDomov);
  return c ? (S.dom = c.id) : '';
}
export const jeDomov = (c: City) => c.id === domov();
/** Byt tu hráč má, ale nebydlí v něm: osada, kterou vede správce. */
export const jeOsada = (c: City) => maDomov(c) && !jeDomov(c);
/** Město, kde hra začala: mají tu dílnu, haldy a Sousedku. */
export const prvni = (c: City) => c.seed === S.seed;
/** Kolik trafostanic má čtvrť: město z víc částí jednu v každé, větší město dvě, městečko jednu. */
export const trafVeCtvrti = (id: string) =>
  jeMale(id) || kMestu(id) === 'moskva' ? 0 : casti(id).length > 1 ? 1 : (MESTO[kMestu(id)]?.n || 4) >= 14 ? 2 : 1;
export function postav(c: City, first = prvni(c)): Estate {
  if (jeVlak(c.id)) {
    const a = (S.auta || []).find(a => a.ves === c);
    return postavVlak(c.seed, c.kraj || 'stred', obdobi(), a?.vag || ['sluzba'], a ? upV(a) : []);
  }
  const E = zaklad(c, first);
  dominanty(E, c.id, first, () => zaMlada(c.id, c, first));
  dopln(E, {
    trafa: trafVeCtvrti(c.id),
    opravene: c.trafo || 0,
    sviti: !!S && sviti(c.id),
    tma: zatemneno(c.id),
    nove: c.nove,
    svicky: c.svicky,
    stav: stavM(c.id)
  });
  E.stale = E.props.length;
  if (c.sef === undefined && c.kraj && SIDLO[c.kraj] && HLAVNI[c.kraj] === c.id) c.sef = sidlo(E, c.kraj);
  // kde stojí hráčovy domy, tam se nesmí usadit nic, co se po městě rozmisťuje každý den znovu
  const pust = S && drzMista(c, E);
  if (S) postavUlici(c, E);
  if (c.prolog) postavZac(c, E);
  polozLoziska(c, E);
  postavPodzemi(c, E);
  postavDary(c, E);
  oblec(c, E);
  oblecObdobi(c, E);
  ohenUHlasu(c, E);
  if (pust) {
    pust();
    postavPristav(c, E);
  }
  postavKram(c, E);
  svatebniDvur(c, E);
  oblecDomov(c, E);
  zavej(c, E);
  if (S?.sl?.c === c.id) polozKonec(E, true);
  // na rampě je tolik rakety, kolik se tam přivezlo dílů
  for (const p of E.props) if ((p.k as string) === 'rampa') p.txt = rampaTxt(p.on ? S?.moc?.rak?.dano.dil_rak || 0 : 0);
  return E;
}
/** Platí ve městě vyhláška o zatemnění? */
export const zatemneno = (id: string) => !jeMale(id) && !!S && hlavniZ(id)?.vyhl === 'tma';
/** Pět čísel rozsvíceného města; nerozsvícené nic neukazuje. */
export const stavM = (id: string): Stav | undefined => {
  if (!S || !sviti(id) || jeMale(id)) return;
  const h = hlavniZ(id);
  return h ? cisla(h) : undefined;
};
/** Budova, ve které sídlí pán kraje: podle kraje, jinak první, která má správce, jinak nejvyšší dům. */
function sidlo(E: Estate, kraj: string): string {
  const L = E.blds.filter(b => SPRAVCI[b.kind]),
    b =
      SIDLO[kraj].map(k => L.find(q => q.kind === k)).find(Boolean) ||
      L[0] ||
      E.blds.filter(b => b.id !== E.home?.b).sort((a, q) => q.floors - a.floors)[0];
  return b ? b.id + '/0' : '';
}
/** Semínko města: z něj vyjde pokaždé stejné, i když tam hráč ještě nebyl. */
export const seminko = (id: string) => S.cities[id]?.seed ?? (hash(id + S.seed) % 1e6) + 11;
/** Město, ve kterém hráč ještě nebyl, tak, jak bude stát, až tam dojede. */
function nevidene(id: string): City {
  const m = misto(id)!;
  return { id, seed: seminko(id), danger: silaM(id), gen: 2, kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as City;
}
/** Totéž město v létě. Ulice i domy stojí na stejných místech; opraví a uklidí je až fotograf. Nová hra staví první město dřív, než má uloženou hru: proto si ho může přinést sama. */
export function zaMlada(id: string, c = S.cities[id] || nevidene(id), first = prvni(c)): Estate {
  const E = zaklad(c, first, 2);
  dominanty(E, id, first);
  return E;
}
function zaklad(c: City, first: boolean, obd = S ? obdobi() : 0): Estate {
  const ruin = 0.22 + c.danger * 0.07;
  if (c.gen !== 2) {
    const E = makeEstate(c.seed, { biome: c.biome, first, ruin });
    // rozvržení je staré, zem a stromy už podle kraje a ročního období
    if (c.kraj) {
      E.kraj = c.kraj;
      E.obd = obd;
      E.biome = zeme(c.kraj, obd);
      E.led = sezona(c.kraj, obd).led;
    }
    return E;
  }
  const m = misto(c.id);
  return makeMesto(c.seed, {
    kraj: c.kraj!,
    vel: c.vel || 2,
    n: domuCasti(c.id),
    povaha: povahaCasti(c.id),
    typ: m && jeMale(c.id) ? (m as Male).typ : undefined,
    tags: m?.tags || [],
    jm: (m as { ru?: string } | undefined)?.ru?.toUpperCase(),
    cast: c.cast,
    // střed města na železnici má podél kraje trať; jiné části jen svoje vlečky
    trat: jeMale(c.id) || (naTrati(kMestu(c.id)) && c.cast) ? undefined : naTrati(kMestu(c.id)),
    ruin: Math.min(0.75, ruin),
    obd,
    prvni: first,
    po: !!S?.hl?.h[hlasMista(c.id) || ''] || !!S?.zast?.[c.id],
    zatar: S?.zatar?.find(q => q.z === c.id)?.t,
    vyst: c.id === VYSTAVISTE ? vystO() : undefined,
    // první město vzniká dřív než uložená hra; jeho semínko je semínko celého světa
    div: divM(c.id, domuCasti(c.id), first ? c.seed : undefined)
  });
}
/** Roztál sníh, spadlo listí, nebo přijel či odjel někdo, za kým se sem jezdí? Pak je potřeba město překreslit. */
export const jineObdobi = (E: Estate) =>
  (E.obd != null && E.obd !== obdobi()) ||
  (E.hl != null && E.hl !== klicHlasu(S.city)) ||
  (E.okoli != null && E.okoli !== klicOkoli(S.cities[S.city])) ||
  (E.oprava != null && E.zt !== klicZast(S.city)) ||
  (E.van ?? 0) !== klicZavati(S.cities[S.city]);
const klicZast = (id: string) => (S.zast?.[id] ? 1 : 0) + (S.zatar?.find(q => q.z === id)?.t || '');

// Postaví město ze zápisu: stará města starým generátorem, ať se uložená hra nezmění, nová stavebnicí svého kraje.
import { upV } from '../data/tuning';
import { postavZac } from './zacatky';
import { svatebniDvur } from './vztahy';
import { obrysKramu, postavKram } from './kram';
import { postavUlici } from './mojeulice';
import type { City, St } from '../core/state';
import { S, obdobi, sviti } from '../core/state';
import { makeEstate, Estate } from '../world/estate';
import { makeMesto } from '../world/mesto2';
import { zeme } from '../world/stavebnice';
import { lezi, sezona } from '../world/sezona';
import { propBox, STAVI } from '../world/props';
import { STROJE, type StrojKind } from '../world/stroje';
import { VYSTAVISTE } from '../data/moskva';
import { vystO } from './vystava-stav';
import { postavVlak } from '../world/souprava';
import { misto, jeVlak, jeMale, kMestu, obecM, casti, domuCasti, povahaCasti, hlasMista, Male } from '../data/mista';
import { MESTO, vodaMesta } from '../data/cities';
import { vrakZ, zastM } from '../data/zastavky';
import { HLAVNI, SIDLO } from '../data/moc';
import { SPRAVCI } from '../data/spravci';
import { dopln, nastenkaKTrhu, Stav } from '../world/pridane';
import { rampaTxt } from '../data/raketa';
import { polozLoziska } from '../world/loziska';
import { cisla, hlavniZ } from './moc';
import { naTrati, pristav, vyplouva } from './doprava';
import { postavMolo, prorazKanal } from '../world/kotviste';
import { klicHlasu, konecU } from './hlasy';
import { velikost } from './mesto';
import { silaM, ZAVR } from './sila';
import { hash } from '../core/rng';
import { dominanty } from '../world/pohmista';
import { oblec, postavDary, ohenUHlasu } from './kulisy';
import { oblecObdobi } from './obdobi';
import { klicZavati, zavej } from './zavate';
import { polozKonec, polozStare } from './slidy';
import { postavPodzemi } from './podzemi';
import { klicOkoli, oblecDomov } from './okoli';
import { drzMista, postavPristav } from './pristav';
import { divM } from './divy';
import { CTVRTI_M } from '../data/moskva';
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
/** Jak se říká cestě do vlastního bytu: domů se jde jen tam, kde je domov. */
export const doBytu = (c: City) => (jeOsada(c) ? 'Do bytu' : 'Domů');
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
  const dostavuje = c.kraj === 'moskva' && c.hust === undefined;
  if (dostavuje) {
    c.hust = husta(c) ? 1 : 0;
    // město, které hráč zná, se dostavuje kolem jeho věcí
    if (c.hust && c.seen) c.zab = mistaHrace(c);
  }
  const E = zakladSVybavou(c, first);
  if (dostavuje && c.hust && c.seen) prevedPoradi(c, zakladSVybavou({ ...c, hust: 0 }, first), E);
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
  if (pristav(c.id)) {
    E.kot = postavMolo(E);
    if (vyplouva(c.id)) prorazKanal(E);
  }
  nastenkaKTrhu(E);
  polozStare(E, c.id);
  if (S?.sl?.c === c.id) polozKonec(E, true);
  // na rampě je tolik rakety, kolik se tam přivezlo dílů
  for (const p of E.props) if ((p.k as string) === 'rampa' && !STAVI.test(p.txt || '')) p.txt = rampaTxt(p.on ? S?.moc?.rak?.dano.dil_rak || 0 : 0);
  if ((E.obd ?? obdobi()) === 0) zavriLetni(E);
  // z rodiny sněhuláků zbydou v teple klobouky na zemi: přes ty se dá projít
  if (!lezi(sezona(c.kraj || 'stred', E.obd ?? obdobi()).snih))
    for (const p of E.props)
      if (p.k === 'snehulaci' && !p.off) {
        const { x, z, w, h } = propBox(p);
        for (let j = Math.floor(z); j < z + h; j++)
          for (let i = Math.floor(x); i < x + w; i++) if (E.lvl.in(i, j)) E.lvl.solid[E.lvl.i(i, j)] = E.lvl.low[E.lvl.i(i, j)] = 0;
      }
  return E;
}
/** Co se prodává jen v létě, má přes zimu staženou okenici a nesvítí, ať to do města přišlo odkudkoliv. */
function zavriLetni(E: Estate) {
  const L = new Set(E.props.filter(p => p.k === 'stanek_melouny' && !p.off));
  for (const p of L) ((p.txt = 'zima'), (p.on = false));
  if (L.size) E.lamps = E.lamps.filter(l => !L.has(l.od as (typeof E.props)[0]));
}
/** Platí ve městě vyhláška o zatemnění? */
export const zatemneno = (id: string) => !jeMale(id) && !!S && hlavniZ(id)?.vyhl === 'tma';
/** Je město v noci vidět zdálky, z věže, z vlaku i z družice? Zatemněné nevidí nikdo a Moskvu prozradí kterýkoli maják. */
export const jeVidet = (id: string) => (sviti(id) || (id === 'moskva' && Object.keys(S.mos?.maj || {}).length > 0)) && !zatemneno(id);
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
/** Políčka, která zabírají hráčovy stroje, pásy, potrubí a krám. Mapa města o nich neví, ta má jen domy a věci na ulici. */
function naDvore(c: City, E: Estate, bezKramu = false): Set<number> {
  const S0 = new Set<number>(),
    L = E.lvl,
    dej = (x: number, z: number) => L.in(x, z) && S0.add(L.i(x, z));
  for (const m of c.yard?.m || []) {
    const d = STROJE[m.k as StrojKind],
      [w, h] = !d ? [2, 2] : m.r % 2 ? [d.d, d.w] : [d.w, d.d];
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) dej(m.x + x, m.z + z);
  }
  for (const b of c.yard?.b || []) dej(b.x, b.z);
  for (const k of c.yard?.tr || []) dej(k % 1000, Math.floor(k / 1000));
  const q = bezKramu ? undefined : obrysKramu(c);
  if (q) for (let z = q.z; z < q.z + q.h; z++) for (let x = q.x; x < q.x + q.w; x++) dej(Math.floor(x), Math.floor(z));
  return S0;
}
/** Město, jak stojí vždycky: domy, ulice, to, čím je známé, a trafostanice. Podle pořadí v něm se pamatuje, co zmizelo. */
function zakladSVybavou(c: City, first: boolean): Estate {
  const E = zaklad(c, first);
  E.dvur = bezKramu => naDvore(c, E, bezKramu);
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
  return E;
}
/** Dostavěná čtvrť má věci v jiném pořadí: co hráč odnesl, vybral nebo zapálil, se najde podle místa a zapíše znovu. */
export function prevedPoradi(c: City, stare: Estate, nove: Estate) {
  const kde = new Map<string, number>(),
    znak = (p: Estate['props'][0]) => `${p.k}|${p.x.toFixed(1)}|${p.z.toFixed(1)}`;
  nove.props.slice(0, nove.stale).forEach((p, i) => kde.set(znak(p), i));
  const klic = (k: string): string | undefined => {
      const q = /^(p|v:)(\d+)(.*)$/.exec(k);
      if (!q) return k;
      const p = stare.props[+q[2]],
        i = p && kde.get(znak(p));
      // co ustoupilo novému domu, na to už se ptát nikdo nebude
      return i === undefined ? undefined : q[1] + i + q[3];
    },
    zapis = <T>(o: Record<string, T> | undefined) =>
      o && (Object.fromEntries(Object.entries(o).flatMap(([k, v]) => (klic(k) ? [[klic(k)!, v]] : []))) as Record<string, T>);
  if (c.gone) c.gone = zapis(c.gone);
  if (c.venku) c.venku = zapis(c.venku);
  if (c.roz) c.roz = c.roz.map(klic).filter(Boolean) as string[];
  if (c.vruceU?.g) c.vruceU.g = klic(c.vruceU.g);
}
/** Dostaví se čtvrť Moskvy? Kdo si v ní už postavil vlastní domy, tomu zůstane, jak ji zná. */
const husta = (c: City): boolean =>
  c.kraj === 'moskva' && (c.cast ?? 0) < CTVRTI_M.length && (c.hust ?? (c.pristav?.length || c.ctvrte?.length ? 0 : 1)) === 1;
/** Políčka, na kterých hráč něco má: stroje, pásy, potrubí, pasti, hromádky a on sám. */
function mistaHrace(c: City): NonNullable<City['zab']> {
  const L: NonNullable<City['zab']> = [],
    dej = (x: number, z: number, r = 2) => L.push([Math.floor(x) - r, Math.floor(z) - r, Math.floor(x) + r + 1, Math.floor(z) + r + 1]);
  for (const m of c.yard?.m || []) dej(m.x + 2, m.z + 2, 5);
  for (const b of c.yard?.b || []) dej(b.x, b.z);
  for (const k of c.yard?.tr || []) dej(k % 1000, Math.floor(k / 1000));
  for (const p of c.pasti || []) if (p.moje) dej(p.x, p.z);
  for (const [, x, z] of c.loz || []) dej(x + 1, z + 1, 3);
  for (const k of Object.keys(c.boxes || {})) {
    const q = k.startsWith('pytel|ulice|') ? k.split('|')[2].split(',') : k.startsWith('u@') && c.odl?.includes(k) ? k.split('@').slice(2) : [];
    if (+q[0] >= 0 && +q[1] >= 0) dej(+q[0], +q[1]);
  }
  if (c.svm) dej(...c.svm, 4);
  if (S?.kde?.m === c.id && S.kde.b === undefined) dej(S.kde.x, S.kde.z, 3);
  return L;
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
  const E = makeMesto(c.seed, {
    kraj: c.kraj!,
    vel: c.vel || 2,
    n: domuCasti(c.id),
    povaha: povahaCasti(c.id),
    zavrene: ZAVR.has(c.id),
    typ: m && jeMale(c.id) ? (m as Male).typ : undefined,
    tags: m?.tags || [],
    jm: (m as { ru?: string } | undefined)?.ru?.toUpperCase(),
    cast: c.cast,
    // střed města na železnici má podél kraje trať; jiné části jen svoje vlečky
    trat: jeMale(c.id) || (naTrati(kMestu(c.id)) && c.cast) ? undefined : naTrati(kMestu(c.id)),
    most: vodaMesta(kMestu(c.id)) === 'reka',
    ruin: Math.min(0.75, ruin),
    obd,
    prvni: first,
    po: !!S?.hl?.h[hlasMista(c.id) || ''] || !!S?.zast?.[c.id],
    konec: konecU(c.id),
    zatar: S?.zatar?.find(q => q.z === c.id)?.t,
    vuz: zastM(c.id)?.typ === 'z_vrak' ? vrakZ(c.id) : undefined,
    vyst: c.id === VYSTAVISTE ? vystO() : undefined,
    // první město vzniká dřív než uložená hra; jeho semínko je semínko celého světa
    div: divM(c.id, domuCasti(c.id), first ? c.seed : undefined),
    husto: husta(c),
    zab: c.zab
  });
  if (!jeMale(c.id)) E.cele = misto(kMestu(c.id))?.n;
  return E;
}
/** Roztál sníh, spadlo listí, nebo přijel či odjel někdo, za kým se sem jezdí? Pak je potřeba město překreslit. */
export const jineObdobi = (E: Estate) =>
  (E.obd != null && E.obd !== obdobi()) ||
  (E.hl != null && E.hl !== klicHlasu(S.city)) ||
  (E.okoli != null && E.okoli !== klicOkoli(S.cities[S.city])) ||
  (E.oprava != null && E.zt !== klicZast(S.city)) ||
  (E.van ?? 0) !== klicZavati(S.cities[S.city]);
const klicZast = (id: string) => (S.zast?.[id] ? 1 : 0) + (S.zatar?.find(q => q.z === id)?.t || '');

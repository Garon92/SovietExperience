// Vlak jako domov: vagony, nastupování a vystupování. Vlak je vlastní malé místo, které jede s hráčem.
import type { Game } from './game';
import type { City } from '../core/state';
import { S, add, dayN, it, mk, zavesVlak, type St } from '../core/state';
import { AUT, NEJEDE } from '../data/auta';
import { jeVlak, odVlaku, VLAK, misto } from '../data/mista';
import { MAX_LOK, MAX_VAGONU, MUSTEK, nejV, TAH, TAH_NAVIC, VAG, VAG_L, zacatek } from '../data/vagony';
import { SLOTY, STUP, stupen, VELIKOST } from '../data/tuning';
import { presunNater } from '../data/nater';
import { PROPS } from '../world/props';
import { VLAK_X, VLAK_Z } from '../world/souprava';
import { hash } from '../core/rng';
import { prelozeno, type Auto } from './obchod';
import { prepisOdl } from './odlozene';
import { prejmenujZasilky } from './dvory';
import type { P2 } from '../world/level';

/** Klíč jediného „bytu“ ve vlaku. */
export const BYT_V = '0/0/0/1';
/** Vlak, ve kterém hráč zrovna je. */
export const vlakJa = (): Auto | undefined => (S.vlak && jeVlak(S.city) ? (S.auta as Auto[] | undefined)?.find(a => a.id === S.vlak!.a) : undefined);
export const naVlaku = () => !!S?.vlak && jeVlak(S.city);
/** Kdy se vlak příště zastaví: u další příhody, nebo v cíli. 0 = stojí a nikdo k němu nejde. */
export const zastavka = () => {
  const j = naVlaku() ? S.vlak!.j : undefined,
    u = j?.ud[0];
  // stojící vlak na trati: probudí toho, kdo v něm spí, dřív než dojdou až k němu
  if (!j) return S?.vst && odVlaku(S.city) === S.vst.id ? Math.max(S.t + 1, S.vst.v - (S.vst.h ? 0 : 25)) : 0;
  return u ? j.t0 + (j.t1 - j.t0) * u[0] : j.t1;
};
/** Jede právě teď? */
export const jedeVlak = () => (naVlaku() ? S.vlak!.j : undefined);
export const maVagon = (id: string, a = vlakJa()) => !!a?.vag?.includes(id);
/** Kolikrát víc zasytí jídlo, když ho podává kuchař v jídelním voze. */
export const sytiV = () => 1 + nejV(vlakJa()?.vag, 'syti') / 100;
/** Kolik vagonů ještě utáhne. */
export const vagTah = (a: Auto) =>
  TAH[a.t]
    ? Math.min(MAX_VAGONU, TAH[a.t] + stupen(a.up, 'tah') + (a.lok || []).reduce((n, l) => n + (l.st < NEJEDE ? 0 : TAH_NAVIC[l.t] || 0), 0))
    : 0;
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
  vratZaKoncem(a);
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
/**
 * Vagony se přeskupily: `kam` říká, kde stojí který dřív. Co leželo na zemi, co je v zásuvkách a kde jsou nastražené pasti,
 * to jede s vagonem. Z odpojeného vagonu se všechno přenese na hromádku do zbytku vlaku.
 */
function posunVeci(a: Auto, kam: number[]) {
  const c = a.ves!,
    krok = VAG_L + MUSTEK,
    patro = BYT_V.split('/').slice(0, 3).join('/'),
    /** kde teď leží, co bylo na x; null = jeho vagon je pryč */ X = (x: number): number | null => {
      const i = Math.floor((x - VLAK_X - MUSTEK) / krok),
        n = kam[i];
      return n === undefined ? x : n < 0 ? null : x + (n - i) * krok;
    },
    klic = (k: string): string | null => {
      const q = k.split('|');
      if (q[0] === 'pytel') {
        if (q[1] !== patro || q[2][0] === '?') return k;
        const [x, z] = q[2].split(',').map(Number),
          n = X(x);
        // otazník: přesné volné místo se najde, až tam hráč přijde
        return n === null ? ['pytel', patro, '?1', q[3]].join('|') : ['pytel', q[1], n + ',' + z, ...q.slice(3)].join('|');
      }
      const m = k.startsWith(patro + ':') && /^(.*?)(-?\d+),(-?\d+)$/.exec(k);
      if (!m) return k;
      const n = X(+m[2]);
      return n === null ? null : m[1] + n + ',' + m[3];
    },
    bylo = c.boxes,
    zbylo: St[] = [];
  c.boxes = {};
  for (const [k, L] of Object.entries(bylo)) {
    const n = klic(k);
    if (n === null) zbylo.push(...L);
    else if (c.boxes[n]) for (const s of L) add(c.boxes[n], s);
    else c.boxes[n] = L;
  }
  if (c.gone) c.gone = Object.fromEntries(Object.entries(c.gone).flatMap(([k, v]) => (klic(k) ? [[klic(k), v]] : [])));
  if (c.odl) c.odl = [...new Set(c.odl.flatMap(k => klic(k) || []))];
  prepisOdl(c, klic);
  if (c.pasti)
    c.pasti = c.pasti.filter(p => {
      if (p.k !== patro) return true;
      const n = X(p.x);
      if (n === null) return (zbylo.push(mk(p.t, 1)), false);
      p.x = n;
      return true;
    });
  if (zbylo.length) {
    const h = ['pytel', patro, '?1', 'Tvoje věci'].join('|');
    for (const s of zbylo) add((c.boxes[h] ||= []), s);
  }
  vratZaKoncem(a);
}
/** Bez vagonu není kam vlézt: co v něm hráč nechal, jde do nákladu, ať to nezůstane tam, kam nikdo nemůže. */
function vysypVagony(a: Auto) {
  const V = veStroji({ ...a, nak: [] });
  if (a.ves) {
    a.ves.boxes = {};
    a.ves.pasti = undefined;
  }
  for (const s of V) add(a.nak, s);
}
/** Co leželo na můstku za posledním vagonem, nebo ve starších hrách zůstalo za koncem kratšího vlaku, to se vrátí na dosah. */
function vratZaKoncem(a: Auto) {
  const c = a.ves!,
    konec = VLAK_X + zacatek(a.vag?.length || 0) - MUSTEK,
    patro = BYT_V.split('/').slice(0, 3).join('/');
  if ((c.pasti || []).some(p => p.k === patro && p.x >= konec)) {
    // do nákladu nesmí: plný vlak by kvůli jedné pasti nevyjel
    const h = ['pytel', patro, '?1', 'Tvoje věci'].join('|');
    for (const p of c.pasti!) if (p.k === patro && p.x >= konec) add((c.boxes[h] ||= []), mk(p.t, 1));
    c.pasti = c.pasti!.filter(p => p.k !== patro || p.x < konec);
  }
  for (const k of Object.keys(c.boxes)) {
    const q = k.split('|');
    if (q[0] !== 'pytel' || q[1] !== patro || !(+q[2].split(',')[0] >= konec)) continue;
    const h = ['pytel', patro, '?1', q[3]].join('|'),
      L = c.boxes[k];
    delete c.boxes[k];
    for (const s of L) add((c.boxes[h] ||= []), s);
  }
}
/** Přesune vagon na jiné místo v soupravě i se vším, co v něm stojí a leží. Vrátí, kde který teď je. */
export function presun(a: Auto, z: number, na: number): number[] {
  const V = a.vag || [];
  na = Math.max(0, Math.min(V.length - 1, na));
  if (z === na || !V[z]) return V.map((_, i) => i);
  if (a.ves) zarid(a);
  const P = V.map((_, i) => i);
  P.splice(na, 0, ...P.splice(z, 1));
  /** kde vagon stál → kde stojí teď */ const kam = V.map((_, i) => P.indexOf(i));
  a.vag = P.map(i => V[i]);
  a.up = presunNater(a.up, kam);
  if (!a.ves) return kam;
  const krok = VAG_L + MUSTEK,
    L = a.ves.puts[BYT_V] as any[] | undefined;
  if (L)
    a.ves.puts[BYT_V] = L.map(p => {
      const i = Math.floor((p.x - VLAK_X - MUSTEK) / krok);
      return kam[i] === undefined || kam[i] === i ? p : { ...p, x: p.x + (kam[i] - i) * krok };
    });
  posunVeci(a, kam);
  a.ves.doors = {};
  return kam;
}

// ——— lokomotivy navíc ———
/** Proč se další lokomotiva nedá připojit; prázdné = dá. */
export const nejdeLok = (a: Auto): string =>
  !TAH[a.t] ? 'Tenhle stroj další neutáhne' : (a.lok?.length || 0) >= MAX_LOK - 1 ? `Víc než ${MAX_LOK} lokomotivy do soupravy nejdou` : '';
/** Vlastní stroje, co stojí na stejném nádraží a dají se připojit. */
export const volneLok = (a: Auto): Auto[] =>
  ((S.auta || []) as Auto[]).filter(x => x !== a && x.kde === a.kde && TAH_NAVIC[x.t] && !x.trasa && !x.vrak && !x.vag?.length && !x.lok?.length);
/** Co stroj veze a co zbylo tam, kde se v něm bydlelo. */
const veStroji = (x: Auto): St[] => [...x.nak, ...uvnitr(x)];
/** Co hráč nechal ležet nebo líčené ve vagonech; náklad se nepočítá. */
export const uvnitr = (x: Auto): St[] => [...Object.values(x.ves?.boxes || {}).flat(), ...(x.ves?.pasti || []).map(p => mk(p.t, 1))];
/** Proč se stroj nedá prodat: s ním by zmizelo i to, co v něm hráč má. Prázdné = dá. */
export const nejdeProdat = (x: Auto): string =>
  x.nak.length
    ? 'Napřed vylož náklad'
    : uvnitr(x).length
      ? `Napřed si z vagonů odnes: ${it(uvnitr(x)[0]).cs.toLowerCase()}${uvnitr(x).length > 1 ? ' a další věci' : ''}`
      : '';
/** Proč se zrovna tenhle stroj připojit nedá, i když na další místo je; prázdné = dá. Co veze, to se přeloží do vlaku. */
export const nejdePripojit = (a: Auto, x: Auto): string => {
  const V = veStroji(x);
  return V.length && prelozeno({ ...a, nak: [...a.nak, ...V] }) ? 'Co veze, to se do vlaku nevejde. Napřed ji vylož' : '';
};
/** Připojí stroj, který hráč má: z jeho seznamu zmizí a jede s vlakem. Co vezl, je v nákladu vlaku; vrátí, kolik kusů. */
export function pripojLok(a: Auto, x: Auto): number {
  const V = veStroji(x);
  for (const s of V) add(a.nak, s);
  prejmenujZasilky(x.id, a.id);
  // co měl vozit vždycky, to má teď vozit vlak; o čem už vlak rozhodl sám, to platí
  if (x.mit) a.mit = { ...x.mit, ...a.mit };
  (a.lok ||= []).push({ t: x.t, st: x.st, up: x.up, jm: x.jm, bp: x.bp, ...(x.nad ? { nad: x.nad } : {}), ...(x.vl ? { vl: x.vl } : {}) });
  S.auta = (S.auta as Auto[]).filter(q => q !== x) as typeof S.auta;
  return V.reduce((n, s) => n + s.n, 0);
}
/** Odpojí stroj: zase stojí v depu sám. Prázdné = povedlo se. */
export function odpojLok(a: Auto, i: number, id: string): string {
  const L = a.lok![i],
    bez = { ...a, lok: a.lok!.filter((_, k) => k !== i) } as Auto;
  if ((a.vag?.length || 0) > vagTah(bez)) return 'Zbytek by tolik vagonů neutáhl';
  a.lok = bez.lok!.length ? bez.lok : undefined;
  (S.auta as Auto[]).push({
    id,
    t: L.t,
    kde: a.kde,
    st: L.st,
    nak: [],
    up: L.up || [],
    ...(L.jm ? { jm: L.jm } : {}),
    ...(L.bp ? { bp: 1 as const } : {}),
    ...(L.nad ? { nad: L.nad } : {}),
    ...(L.vl ? { vl: L.vl } : {})
  });
  // stroj v čele zůstal sám: co na něm bylo jeho a vlak to nemá lepší, to se zase používá
  if (!a.lok && a.vl) {
    const maji = (a.vl.up || []).filter(u => STUP[u]),
      nove = maji.filter(u => STUP[u].n > stupen(a.up, STUP[u].s.id));
    a.up = [...a.up, ...nove];
    const zbylo = (a.vl.up || []).filter(u => !nove.includes(u));
    const { jm, vl } = a.vl;
    a.vl = jm || vl || zbylo.length ? { ...(jm ? { jm } : {}), up: zbylo, ...(vl ? { vl } : {}) } : undefined;
  }
  return '';
}
/**
 * Přeložit výbavu na větší stroj: doplatí se tři pětiny toho, oč by tam každý stupeň vyšel dráž. Na menší nic.
 * Věrnost prvnímu stroji se vyplatí, ale turbína přes drezínu není zadarmo.
 */
export function cenaVymeny(a: Auto, t: string): number {
  const r = (VELIKOST[t]?.[0] || 1) - (VELIKOST[a.t]?.[0] || 1);
  if (r <= 0) return 0;
  const dily = SLOTY.reduce((n, s) => n + s.L.slice(0, stupen(a.up, s.id)).reduce((q, d) => q + d.rub, 0), 0);
  return Math.round((r * (1500 + dily * 0.6)) / 10) * 10;
}
/** Stroj číslo i se postaví do čela jako hlavní; ten dosavadní jede dál jako druhý. */
export function doCela(a: Auto, i: number): string {
  const L = a.lok![i],
    // výbava a jméno vlaku zůstávají vlaku; co je stroje samotného, i jeho stav, to si nese s sebou
    druhy = { t: a.t, st: a.st, ...a.vl, ...(L.zad ? { zad: 1 as const } : {}), ...(a.bp ? { bp: a.bp } : {}), ...(a.nad ? { nad: a.nad } : {}) },
    lok = a.lok!.map((q, k) => (k === i ? druhy : q));
  if ((a.vag?.length || 0) > vagTah({ ...a, t: L.t, st: L.st, lok } as Auto)) return 'Tolik vagonů by v čele neutáhl';
  a.lok = lok;
  a.vl =
    L.jm || L.up?.length || L.vl
      ? { ...(L.jm ? { jm: L.jm } : {}), ...(L.up?.length ? { up: L.up } : {}), ...(L.vl ? { vl: L.vl } : {}) }
      : undefined;
  a.t = L.t;
  a.st = L.st;
  if (L.bp) a.bp = 1;
  else delete a.bp;
  if (L.nad) a.nad = L.nad;
  else delete a.nad;
  return '';
}
/** Jak bude vlak vypadat bez vagonu `i`, i s tím, co se z posledního vagonu vrátí do nákladu. Jen na zkoušku, nic se nemění. */
export function bezVagonu(a: Auto, i: number): Auto {
  const vag = (a.vag || []).filter((_, k) => k !== i),
    nak = a.nak.map(s => ({ ...s }));
  if (!vag.length) for (const s of veStroji({ ...a, nak: [] })) add(nak, { ...s });
  return { ...a, vag, nak } as Auto;
}
/** Odpojí vagon: co stojí za ním, se posune dopředu. Vrátí, kde který teď je; −1 = je pryč. */
export function odpoj(a: Auto, i: number): number[] {
  const x0 = VLAK_X + zacatek(i),
    krok = VAG_L + MUSTEK,
    kam = a.vag!.map((_, k) => (k === i ? -1 : k > i ? k - 1 : k));
  a.up = presunNater(a.up, kam);
  a.vag!.splice(i, 1);
  if (!a.ves) return kam;
  const P = a.ves.puts[BYT_V] as any[] | undefined;
  if (P) a.ves.puts[BYT_V] = P.filter(p => p.x < x0 || p.x >= x0 + VAG_L).map(p => (p.x < x0 ? p : { ...p, x: p.x - krok }));
  a.vyb = Math.min(a.vyb || 0, (a.vyb || 0) > i ? (a.vyb || 0) - 1 : a.vyb || 0);
  posunVeci(a, kam);
  a.ves.doors = {};
  zarid(a);
  if (!a.vag!.length) vysypVagony(a);
  return kam;
}
export const jmenoVlaku = (a: Auto) => a.jm || AUT[a.t].cs;
export const uMesta = () => odVlaku(S.city);

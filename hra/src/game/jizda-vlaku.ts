// Nastoupit, jet a vystoupit: vlak je po celou cestu domov, ve kterém se dá spát, vařit i bojovat.
import { PO, dodelej, klidne } from '../core/pokouskach';
import type { Hra } from './base';
import { upV } from '../data/tuning';
import { zahoukej } from './houkani';
import type { P2 } from '../world/level';
import { S, add, clamp, dayN, mk, stat, kapsa } from '../core/state';
import { cvic } from './vyvoj';
import type { JizdaV } from '../core/state';
import { R } from '../core/rng';
import { casJizdy, minutNa, mistoJizdy, vratPrubeh, zkratPrubeh, type Rozdelany } from '../core/prubeh';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { kMestu, misto, odVlaku } from '../data/mista';
import { nasedli, vUkolech } from './ukoly';
import { bezSverenych, vejde, type Auto } from './obchod';
import { jedeVlak, maVagon, nejdeNastoupit, vlakJa, vlakU, zastavka } from './souprava';
import { stanice, tikObraz, vlakVen } from './vlak-obraz';
import { tikPasazeri } from './spolucestujici';
import { zapisTok, zapisZasilky } from './dvory';
import { postaNaCestu, prisla } from './posta';
import { druzinaSem } from './parta';
import { zacatek } from '../data/vagony';
import { VLAK_X, VLAK_Z } from '../world/souprava';
import { dorazilPo, dozenPo, nove } from './cestuj';
import { nocNaCeste, nocPo } from './nebe';
import { dohorelo, odjelH, prijelH } from './hlasy';
import {
  cimTopi,
  odjezdi,
  opraveno,
  palivoNa,
  planCesty,
  podilyCesty,
  pribal,
  prijelK,
  uklidiCestou,
  spalPalivo,
  vrakyTu,
  zaCestujici,
  zastNaCeste
} from './doprava';
import type { Cesta } from './doprava';
import { cenaUseku, cimZaplatit, hotovyUsek, klicTrati, naPraci, rekniDepo, sectiRozpis, trate, zaplatUseky, zMist } from './koleje';
import { vrakZ } from '../data/zastavky';
import { jeZast, opravenaZ, uklidZatar, zastM } from './zastavky';
import { uklidilCs } from './tuning';
import { naCeste, vyber } from './rezie';
import { porucha, prepadeni } from './prepad';
import { uOdstavne } from './nadrazi';
import { zacniStat } from './stojan';
import { kolik } from '../ui/cesta';
import { lista } from '../ui/vlak-lista';
import { ukazSoupravu, venku, zpatkyDovnitr } from './vlak-pohled';
import { doplnVuz, vyloz } from './naklad';
import { zmer } from './moc';
import { ohlas } from './vzpominky';
import { postavDo, prevezmiUrodu, zapisJidlo } from './paluba';

/** Nastoupí do vlaku, který stojí ve městě. Město zůstane, jak bylo. */
export function nastup(G: Hra, a: Auto, pak?: () => void): boolean {
  if (nejdeNastoupit(a) || a.kde !== S.city || G.lock) return false;
  const mesto = S.city;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.7 });
  G.fade(() => {
    G.lock = false;
    const c = G.c;
    if (!G.floor) G.packSeen();
    zapisTok(G);
    zmer(G);
    zapisZasilky();
    c.left = S.t;
    c.sklad = S.store;
    S.vlak = { a: a.id };
    vlakU(a, mesto);
    S.kde = undefined;
    G.load();
    dovnitr(G);
    const zral = prevezmiUrodu(a);
    if (zral) G.ui.toast('Ve skleníku mezitím dozrálo: ' + zral, 'plant', 1);
    stat('vevlaku');
    G.save();
    pak?.();
  });
  return true;
}
/** Z můstku rovnou ke kamnům, parta s ním. */
function dovnitr(G: Hra) {
  postavDo(G, 0);
}
/** Kde se u vlaku stojí: kousek od jeho lokomotivy. */
function uVlaku(G: Hra, a: Auto): { p: P2; ry: number } | null {
  const v = G.vozy?.L.get(a.id),
    L = G.city.lvl;
  if (v)
    for (let r = 2; r < 9; r++)
      for (let k = 0; k < 24; k++) {
        const u = (k / 24) * Math.PI * 2 + 0.8,
          p: P2 = [Math.round(v.x + Math.cos(u) * r), Math.round(v.z + Math.sin(u) * r)];
        if (L.in(...p) && L.free(...p)) return { p, ry: Math.atan2(v.x - p[0], v.z - p[1]) + Math.PI };
      }
  return uOdstavne(G.city);
}
/** Vystoupí tam, kde vlak stojí. Za jízdy to nejde. */
export function vystup(G: Hra): boolean {
  const a = vlakJa();
  if (!a || G.lock) return false;
  if (S.vlak!.j) {
    G.ui.toast('Vlak jede. Vystoupíš, až zastaví', 'train');
    return false;
  }
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.7 });
  void G.fade(async () => {
    await naPeron(G, a);
    G.lock = false;
  });
  return true;
}
async function naPeron(G: Hra, a: Auto) {
  dodelej();
  const mesto = odVlaku(S.city),
    { km = 0, rozh } = S.vlak!,
    nov = !S.cities[mesto],
    od = S.vlak!.od || mesto;
  delete S.cities[S.city];
  S.vlak = undefined;
  if (nov) S.cities[mesto] = nove(mesto);
  S.city = mesto;
  if (km) prijelH();
  zapisZasilky();
  const n = S.cities[mesto];
  S.store = n.sklad || [];
  delete n.sklad;
  S.kde = undefined;
  G.load();
  vrakyTu();
  const p = uVlaku(G, a);
  if (p) G.naUlici(p.p, p.ry);
  if (p && rozh === mesto) (G.view.reveal(p.p[0], p.p[1], 46), G.packSeen());
  const posta = km ? prisla(G) : '';
  if (posta) G.vzkazy.push(posta);
  G.vzkazy.push(...ohlas(G));
  if (km) await klidne(dorazilPo(G, { km, auto: a }, od, dayN(), nov));
  else {
    const N = await klidne(dozenPo(G));
    if (N.length) G.ui.news(N, 'Mezitím');
  }
  G.save();
}
/** Kolik herních minut uběhne za vteřinu, když vlak jede. */
export const TEMPO = [2, 8, 30];
export const tempo = () => TEMPO[S.vlak?.tempo ?? 1];
/** Co se cestou stane a kdy. Kdo vlak přepadne, čeká na tmu, pokud se nějaká cestou naskytne. */
function udalosti(c: Cesta): [number, string][] {
  const [max, n] = kolik(c),
    L: string[] = [],
    noc = nocNaCeste(c.den);
  if (R.ch(c.neb / 100)) L.push('prepad');
  if (c.por && R.ch(c.por / 100)) L.push('porucha');
  L.length = Math.min(L.length, max);
  while (L.length < n) L.push('pribeh');
  R.shuf(L);
  const vNoci = noc + R.f(0, 0.04),
    o = L.map((t, i): [number, string] => {
      const k = clamp((i + R.f(0.25, 0.85)) / L.length, 0.12, 0.9);
      return [t === 'prepad' && noc >= 0 ? (nocPo(c.den, vNoci) ? vNoci : noc) : k, t];
    }).sort((a, b) => a[0] - b[0]),
    // kdo čeká ve tmě, čeká na svém místě: ostatní se rozestoupí kolem něj, ať na něj nevyjde až ráno
    p = noc >= 0 ? o.findIndex(q => q[1] === 'prepad') : -1;
  for (let i = p + 1; i < o.length; i++) if (i) o[i][0] = Math.min(0.95, Math.max(o[i][0], o[i - 1][0] + 0.07));
  for (let i = p - 1; i >= 0; i--) o[i][0] = Math.max(0.01, Math.min(o[i][0], o[i + 1][0] - 0.07));
  return o;
}
/** Vlak se rozjede i s hráčem uvnitř. Vrátí 'ok', nebo proč to nejde. */
export function rozjed(G: Hra, c: Cesta): string {
  const a = vlakJa();
  if (!a || c.auto !== a) return 'Nejsi ve vlaku';
  if (S.vlak!.j) return 'Vlak už jede';
  if (c.ne) return c.ne;
  if (c.pal && c.pal[2] < c.pal[1]) return 'Málo paliva';
  const od = odVlaku(S.city);
  pribal(c);
  // koleje, které se spraví cestou: materiál jede s vlakem a úsek je hotový, až ho má vlak za sebou
  const U = c.oprava?.U || [],
    opr = U.map(([x, y], i) => ({ k: klicTrati(x, y), co: cenaUseku(x, y).co, min: c.oprava!.dniU[i] * 1440 }));
  // kde dělá četa, tam vlak počká: materiál je zaplacený a úsek je pak hotový
  for (const q of c.ceta || []) opr.push({ k: q.k, co: [], min: q.dni * 1440 });
  const mat = U.length ? { co: zaplatUseky(U), ocel: bezSverenych('ocel') } : undefined,
    vz = c.pal ? spalPalivo(c.pal[0], c.pal[1], a) : undefined;
  // pošta a svěřený náklad: co má jet, jede, a co zůstalo ve skladu, to se hlídá tam
  postaNaCestu(c.kam);
  zapisZasilky();
  // hlasy města zůstanou za vlakem
  if (!S.vlak!.km) odjelH();
  dohorelo();
  S.vlak!.od ||= od;
  nasedli(c.kam, a, od);
  S.vlak!.j = {
    od,
    kam: c.kam,
    t0: S.t,
    t1: S.t + Math.max(10, Math.round(c.den * 1440)),
    km: c.km,
    pres: c.pres && c.pres.length > 1 ? c.pres : [od, c.kam],
    prub: c.prub,
    ud: udalosti(c),
    cest: zaCestujici(c),
    pal: c.pal ? [c.pal[0], c.pal[1]] : undefined,
    vz,
    mat,
    vc: 1,
    uz: (a.dal?.kam === c.kam && a.dal.km) || undefined,
    uc: (a.dal?.kam === c.kam && a.dal.uc) || undefined,
    ...(opr.length ? { opr } : {})
  };
  delete a.dal;
  delete S.vst;
  zahoukej({ ...a, up: upV(a) }, 0.5);
  audio.sfx('steam', { vol: 0.3 });
  G.ui.hud();
  G.save();
  ukazSoupravu(G as any);
  return 'ok';
}
/** Kde na trati zrovna je: 0 na začátku, 1 v cíli, podle kilometrů. */
export const kdeJede = (j: JizdaV) => mistoJizdy(j, S.t);
/** Jak velkou část jízdy má za sebou podle hodin. Podle toho přicházejí příhody (`j.ud`) i příjezd. */
export const kdyJede = (j: JizdaV) => casJizdy(j, S.t);
/** U kterého města po cestě je vlak nejblíž. */
function nejbliz(j: JizdaV): string {
  const K = podilyCesty(j.pres),
    x = kdeJede(j),
    mesto = (m: string) => (jeZast(m) && m !== odVlaku(S.city) ? kMestu(m) : m);
  for (let i = 1; i < K.length; i++) if (x <= K[i]) return mesto(x < (K[i - 1] + K[i]) / 2 ? j.pres[i - 1] : j.pres[i]);
  return mesto(j.kam);
}
/** Zastávky, které vlak na cestě mine, a kde: 0 na začátku, 1 v cíli. */
export const cestouZ = (j: Pick<JizdaV, 'pres'>): { id: string; k: number }[] =>
  zastNaCeste(j.pres)
    .filter(q => q.z.id !== j.pres[0] && q.z.id !== j.pres.at(-1))
    .map(q => ({ id: q.z.id, k: q.k }));
/** Které spravované úseky má vlak za sebou nebo pod koly, když zastaví na podílu `k`. */
function spravi(j: Pick<JizdaV, 'pres' | 'opr'>, k: number) {
  const K = podilyCesty(j.pres);
  return (j.opr || []).filter(o => j.pres.some((m, i) => i && klicTrati(j.pres[i - 1], m) === o.k && K[i - 1] < k - 1e-6));
}
/** Úsek, ve kterém podíl `k` leží, když se na něm cestou pracuje nebo čeká na četu. */
function rozdelany(j: JizdaV, k: number): Rozdelany | undefined {
  const K = podilyCesty(j.pres),
    i = K.findIndex((x, n) => n > 0 && x > k + 1e-6),
    o = i > 0 && j.opr?.find(q => q.k === klicTrati(j.pres[i - 1], j.pres[i]));
  return o ? [K[i - 1], K[i], o.min] : undefined;
}
/** Za jak dlouho by tam zastavil. Započatý úsek se dodělá celý, stejně jako kdyby tam měl namířeno od začátku. */
const zaJak = (j: JizdaV, k: number) => Math.max(1, minutNa(j, k, rozdelany(j, k)) - (S.t - j.t0));
/** Kterou zastávku vlak mine jako další; na zabrzdění musí zbýt pár minut. */
export function pristi(j: JizdaV): { id: string; za: number; k: number } | undefined {
  // k zastávce, u které se má zastavit, vede celá zbylá jízda: k je pak podíl téhle zkrácené cesty
  if (j.puv) return j.t1 - S.t > 6 ? { id: j.kam, k: 1, za: j.t1 - S.t } : undefined;
  const tu = kdeJede(j);
  for (const q of cestouZ(j)) {
    const za = q.k > tu + 1e-6 ? zaJak(j, q.k) : 0;
    if (za > 6) return { ...q, za };
  }
}
/** Vlak má zastavit u zastávky, kterou by jinak minul. Podruhé se to zase zruší. */
export function zabrzdi(G: Hra) {
  const j = jedeVlak();
  if (!j) return;
  if (j.puv) {
    const { puv } = j,
      // kilometry jsou zaokrouhlené, vlak by se s každým rozmyšlením o kousek posunul
      k = Math.min(0.999, kdeJede(j) * (puv.kz ?? j.km / Math.max(1, puv.km)));
    delete j.puv;
    delete j.opr;
    Object.assign(j, puv);
    delete (j as { kz?: number }).kz;
    j.t1 = Math.max(S.t + 1, j.t1);
    j.prub = vratPrubeh(j, k, S.t);
    j.ud = puv.ud.filter(q => q[0] > kdyJede(j));
  } else {
    const q = pristi(j);
    if (!q) return;
    const { od, ...puv } = j,
      a = vlakJa()!,
      cela = j.t1 - j.t0,
      i = podilyCesty(j.pres).findIndex((x, n) => n > 0 && x > q.k + 1e-6),
      opr = spravi(j, q.k),
      prub = zkratPrubeh(j, q.k, S.t, rozdelany(j, q.k)),
      min = minutNa(j, q.k, rozdelany(j, q.k));
    j.puv = { ...JSON.parse(JSON.stringify(puv)), kz: q.k };
    j.prub = prub;
    if (j.opr) j.opr = opr;
    j.pres = [...j.pres.slice(0, i), q.id];
    j.kam = q.id;
    j.km = Math.max(1, Math.round(puv.km * q.k));
    // kolik by spálil rovnou sem: vodárna, ke které nedojel, mu nic neušetřila
    if (puv.pal) j.pal = [puv.pal[0], Math.min(palivoNa(a, od, q.id, j.km, j.pres)?.n ?? puv.pal[1], puv.pal[1])];
    j.t1 = Math.max(S.t + 1, j.t0 + min);
    j.ud = j.ud.filter(u => u[0] * cela < min - 6).map(u => [(u[0] * cela) / (j.t1 - j.t0), u[1]]);
    j.cest = undefined;
  }
  G.ui.hud();
  G.save();
}
/** Kde se objeví ten, kdo do vlaku vleze: mezi vagony, pár kroků od hráče a na očích. */
export function nalodeni(G: Hra, n: number): P2[] {
  const m = G.me,
    L: [P2, number][] = [];
  for (let x = m.x - 11; x <= m.x + 11; x++)
    for (let z = m.z - 4; z <= m.z + 4; z++) {
      const d = Math.abs(x - m.x);
      if (d < 3 || !G.lvl.in(x, z) || !G.lvl.free(x, z) || G.occu(x, z) || !G.lvl.los([m.x, m.z], [x, z])) continue;
      // co nejdál od hráče a z obou stran
      L.push([[x, z], -d + (x < m.x ? 0.5 : 0) + R.f(0, 0.4)]);
    }
  L.sort((a, b) => a[1] - b[1]);
  const o: P2[] = [];
  for (const [p] of L) if (o.length < n && !o.some(q => q[0] === p[0] && q[1] === p[1])) o.push(p);
  return o;
}
/** Zdržení na trati: posune se celá jízda. Když se má cestou zastavit, zpozdí se i cesta, na kterou se vlak pak vrátí. */
export function zdrz(j: JizdaV, min: number) {
  for (const q of [j, j.puv])
    if (q) {
      q.t0 += min;
      q.t1 += min;
    }
}
/** Zkratka: do cíle je o `m` minut blíž a vlak zůstane, kde je, na téhle i na původní cestě. */
export function zkrat(j: JizdaV, m: number) {
  if (j.t1 <= S.t || m <= 0) return;
  for (const q of [j, j.puv])
    if (q) {
      const k = clamp((S.t - q.t0) / Math.max(1, q.t1 - q.t0), 0, 0.999);
      q.t1 -= m;
      q.t0 = S.t - (k / (1 - k)) * (q.t1 - S.t);
    }
}
/** Kde vlak stojí, když se na trati něco řeší: hodiny běží dál, ale on se nehne. */
let stal: { j: JizdaV; /** podíl času jízdy */ k: number } | null = null;
let zbyva = 0,
  /** právě se řeší, co vlak zastavilo */ resi = false,
  mesto = '',
  /** zastávka, která už se za oknem mihla */ minul = '';
async function zastav(G: Hra, a: Auto, j: JizdaV) {
  resi = true;
  const [, typ] = j.ud.shift()!;
  try {
    const c = planCesty(G, j.kam, a, j.od, false);
    // zkratka přiblíží příjezd, vlak při tom na trati stojí, kde je
    naCeste(
      c,
      min => {
        const m = Math.max(0, Math.min(min, j.t1 - S.t - 10));
        zkrat(j, m);
        return m;
      },
      min => zdrz(j, min),
      j.od,
      clamp((S.t - j.t0) / Math.max(1, j.t1 - j.t0), 0, 1)
    );
    if (typ === 'prepad') {
      audio.sfx('horn', { vol: 0.4 });
      if (maVagon('radio', a)) G.ui.toast('Vysílačka je slyšela dřív, než přišli', 'radio', 1);
    }
    const v = typ === 'prepad' ? prepadeni(G, c) : typ === 'porucha' ? porucha(G, c) : vyber(G, 'cesta');
    if (v) await G.ui.situace(v as any, 'cesta');
    G.ui.hud();
  } finally {
    naCeste(null);
    resi = false;
  }
  G.save();
}
/** Fréza na čele a dělo na voze: závěje a zátarasy, které už vlak minul, jsou pryč. */
function uklidTrat(G: Hra, a: Auto, j: JizdaV, k: number) {
  if (!S.zatar?.length) return;
  const L = uklidiCestou(a, j.pres);
  if (!L.length) return;
  for (const q of [{ id: j.pres[0], k: 0 }, ...cestouZ(j), { id: j.kam, k: 1 }]) {
    const z = L.find(z => z.z === q.id);
    if (q.k > k || !z) continue;
    uklidZatar(q.id);
    if (z.t === 'zavej') audio.sfx('steam', { vol: 0.5, rate: 0.7 });
    else {
      audio.sfx('delo');
      G.e.shake = Math.max(G.e.shake, 0.6);
    }
    G.ui.toast(uklidilCs(z, misto(q.id)!.cs), z.t === 'zavej' ? 'zavej' : 'hlaven', 1);
    G.xp(40);
  }
  // co zapadlo na úseku, jehož zastávku vlak nemíjí
  if (k >= 1) for (const z of uklidiCestou(a, j.pres)) uklidZatar(z.z);
}
/** Cestující vystoupili v cíli a zaplatili, ať hráč jel uvnitř, nebo přes mapu. */
export function zaplatili([n, rub]: [number, number, number?]): string {
  kapsa(rub);
  stat('cestujicich', n);
  audio.sfx('trade', { vol: 0.5 });
  return `Cestující zaplatili ${rub} ₽`;
}
/** Co z `dal` zbude, když se spotřebuje `bere`. */
const zbytek = (dal: [string, number][], bere: [string, number][]): [string, number][] =>
  dal.map(([i, n]): [string, number] => [i, n - (bere.find(q => q[0] === i)?.[1] || 0)]).filter(q => q[1] > 0);
const kolikJe = (L: [string, number][], i: string) => L.reduce((n, q) => n + (q[0] === i ? q[1] : 0), 0);
/** Do vlaku, a co by se tam nevešlo, to je v batohu. */
function doNakladu(L: [string, number][]) {
  for (const [i, n] of L) {
    const v = Math.min(n, vejde('sklad', i));
    if (v) add(S.store, mk(i, v));
    if (n - v) add(S.inv, mk(i, n - v));
  }
}
/** Palivo se platí na celou cestu předem. Kdo zastavil dřív, má ho spáleno přesně tolik, jako kdyby jel rovnou sem, a zbytek dostane zpátky v tom, čím platil. */
function vratPalivo(a: Auto, j: JizdaV) {
  const p = j.puv!;
  if (!p.pal || !j.pal) return;
  // hra uložená dřív, než se psalo, čím se platilo: samé to pravé palivo
  const vz = p.vz || { co: [[p.pal[0], Math.floor(p.pal[1])]] as [string, number][], nad: [0, 0] as [number, number] },
    s = cimTopi(j.pal[0], j.pal[1], i => kolikJe(vz.co, i), vz.nad[0]);
  doNakladu(zbytek(vz.co, s.co));
  // co mezitím z nádrže někdo odčerpal nebo do ní nalil, zůstane tak
  if (j.pal[0] === 'kanystr') a.nad = Math.max(0, Math.round(((a.nad || 0) + s.nad - vz.nad[1]) * 10) / 10);
}
/** Kam vlak nedojel, tam se nic nespravilo: co na to jelo s ním, zůstane, a v tom, co to bylo. */
function vratMaterial(j: JizdaV) {
  const m = j.puv?.mat;
  if (!m) return;
  // volná ocel, co byla po ruce při odjezdu, se mohla cestou spotřebovat: platí jen ta, která tu ještě je
  const volna = Math.min(m.ocel, bezSverenych('ocel')),
    s = cimZaplatit(sectiRozpis((j.opr || []).map(o => o.co)), i => kolikJe(m.co, i) + (i === 'ocel' ? volna : 0));
  doNakladu(zbytek(m.co, s));
  // na kratší kus se nevyplatí načínat kolejnici: pár kusů oceli navíc se vezme z nákladu
  const navic = kolikJe(s, 'ocel') - kolikJe(m.co, 'ocel');
  if (navic > 0) zMist('ocel', navic);
}
/** Vlak zastavil v cíli. */
export function dojel(G: Hra, a: Auto, j: JizdaV) {
  dodelej();
  const V = S.vlak!,
    dvoj = [kMestu(j.od), kMestu(j.kam)].sort();
  a.kde = j.kam;
  prijelK(a, j.pres);
  V.km = (V.km || 0) + j.km;
  // co vlak opravdu ujel, teprve teď; jízda z dřívější verze to má připsané od výjezdu
  let uc = j.uc;
  if (j.vc) {
    uc = odjezdi({ auto: a, kam: j.kam, km: j.km }, j.od, j.uz, j.uc);
    stat('km', j.km);
  }
  if (j.puv) {
    // kam měl dojet, na to nezapomene
    a.dal = { kam: j.puv.kam, cest: j.puv.cest, km: (j.uz || 0) + j.km, uc };
  }
  if (j.cest) G.ui.toast(zaplatili(j.cest), 'coin', 1);
  const spraveno = (j.opr || []).filter(o => !trate().includes(o.k)),
    zpravy = spraveno.map(({ k }) => {
      G.xp(90);
      cvic('mec', 60, 'trat');
      return [hotovyUsek(k), ...rekniDepo(k)];
    });
  delete V.j;
  // až teď: palivo a kolejnice na cestu si ve vlaku držely místo samy
  if (j.puv) (vratPalivo(a, j), vratMaterial(j));
  if (zpravy.length > 1) G.ui.toast(`Cestou jsou spravené ${mn(zpravy.length, 'úsek', 'úseky', 'úseků')} kolejí. Jezdí tam vlaky`, 'kolej', 1);
  for (const L of zpravy) for (const t of zpravy.length > 1 ? L.slice(1) : L) G.ui.toast(t, 'kolej', 1);
  zacniStat(j.kam);
  if (dvoj[0] !== dvoj[1] && !(S.pout ||= []).includes(dvoj.join('|'))) S.pout.push(dvoj.join('|'));
  vlakU(a, j.kam);
  // koho hráč veze sem, ten vystoupí hned, i když hráč zůstane ve vlaku
  vUkolech.mesto(G, j.kam);
  mesto = '';
  uklidTrat(G, a, j, 1);
  // kdo to tak chce, tomu se doma náklad sám vyloží
  const vyl = a.vyl ? vyloz(a) : 0;
  if (vyl) G.ui.toast(`Vyloženo do skladu ${vyl}×`, 'sklad', 1);
  const dopl = doplnVuz(a);
  if (dopl) G.ui.toast(dopl, 'crate', 1);
  audio.sfx('steam', { vol: 0.4 });
  G.ui.banner(misto(j.kam)!.cs, jeZast(j.kam) ? 'Vlak stojí na trati. Venku je ticho' : 'Vlak stojí ve stanici');
  G.ui.hud();
  G.save();
}
/** Každý snímek: vlak jede, čas běží. */
export function tikVlak(G: Hra, dt: number) {
  const j = jedeVlak(),
    a = vlakJa(),
    V = vlakVen();
  tikPasazeri(G, dt);
  if (!j || !a) {
    lista(G, null);
    return tikObraz(G, dt, 0);
  }
  const k = kdeJede(j),
    /** podíl času: podle něj chodí příhody i příjezd */ cas = kdyJede(j),
    u = j.ud[0],
    /** hráč je volný, nic se nečte ani neřeší */ volno = G.mode === 'volno' && !G.lock && !G.ui.cur && !resi && !G.ui.zar?.on,
    boj = G.mode === 'boj' || !!G.F || G.hrozi() != null,
    stoji = resi || boj || (!!u && cas >= u[0]);
  if (!stoji) stal = null;
  else if (stal?.j !== j) stal = { j, k: cas };
  else {
    const min = S.t - (j.t0 + stal.k * (j.t1 - j.t0));
    if (min > 0.01) zdrz(j, min);
  }
  // kdo se dívá zvenku, vrátí se dovnitř dřív, než se něco stane
  if (venku() && (stoji || cas >= 1)) zpatkyDovnitr();
  if (cas >= 1 && !stoji && V) {
    // nástupiště se blíží: dojede k němu a zastaví přesně
    if (V.cil == null) {
      const z = zastM(j.kam);
      // zastávka, u které měl jen projet, už před vlakem stojí
      if (z && minul === z.id && V.peron && V.peron.s - V.s > 40) V.cil = V.peron.s;
      else V.nastupiste(95, z?.typ, !!z && opravenaZ(z.id), false, stanice(j.kam), z && vrakZ(z.id));
      audio.sfx('brzdy', { vol: 0.4 });
    }
    tikObraz(G, dt, 1);
    lista(G, j);
    if (volno && V.v < 0.02 && V.cil != null && V.cil - V.s < 0.5) {
      V.cil = null;
      dojel(G, a, j);
    }
    return;
  }
  tikObraz(G, dt, stoji ? 0 : 1);
  if (u && cas >= u[0] && volno && !boj && (V?.v ?? 0) < 0.25) void zastav(G, a, j);
  else if (volno && !stoji && (V?.v ?? 9) > 4 && !PO.g) {
    zbyva += Math.min(dt, 0.1) * tempo();
    // po minutách, ale nikdy přes to, co vlak zastaví, ani přes cíl
    const kroku = Math.min(zbyva, Math.max(0.01, (u ? j.t0 + (j.t1 - j.t0) * u[0] : j.t1) - S.t + 0.01));
    if (zbyva >= 0.25) {
      zbyva = 0;
      G.pass(kroku, { flow: true });
    }
    // zastávka, kolem které se jen projede
    const z = V && !V.peron && cestouZ(j).find(q => q.k > k && minutNa(j, q.k) - (S.t - j.t0) < (tempo() * 40) / 15);
    if (z && z.id !== minul && z.id !== j.kam) {
      minul = z.id;
      V!.nastupiste(135, zastM(z.id)!.typ, opravenaZ(z.id), true, undefined, vrakZ(z.id));
    }
    uklidTrat(G, a, j, k);
    const m = nejbliz(j);
    if (m !== mesto) {
      mesto = m;
      if (odVlaku(S.city) !== m) vlakU(a, m);
      V?.zmenKraj(misto(m)!.kraj);
    }
  }
  lista(G, j);
}
/** Dojede rovnou k příští zastávce: hráč si lehne a cestu prospí. Co přitom snědl, to se dozví. */
export function dojed(G: Hra) {
  const j = jedeVlak();
  if (!j || G.lock || G.mode !== 'volno' || resi) return;
  const h = ((zastavka() || j.t1) - S.t) / 60;
  if (h <= 0.02) return;
  G.lock = true;
  void G.fade(async () => {
    G.lock = false;
    const nrg = S.nrg,
      Z = zapisJidlo(),
      [, proc] = await G.pockejKlidne(h, true);
    if (proc && kdyJede(j) < 1 && !(j.ud[0] && kdyJede(j) >= j.ud[0][0])) G.ui.toast(proc[0].toUpperCase() + proc.slice(1), 'clock', -1);
    if (!G.poSmrti()) {
      const co = Z();
      if (co) G.ui.toast('Cestou snědeno: ' + co, 'food');
      if (S.nrg - nrg >= 5) G.ui.toast(`Odpočinek ${Math.round(nrg)} → ${Math.round(S.nrg)}`, 'moon', 1);
    }
    const m = nejbliz(j),
      a = vlakJa()!;
    if (odVlaku(S.city) !== m) vlakU(a, m);
    G.look2();
    G.ui.hud();
  });
}

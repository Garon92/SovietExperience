// POZOR, PROZRAZUJE: co se ve městě změní, když v něm hráč někomu pomůže, a co mu za to lidé řeknou
// Město si pamatuje, co v něm hráč udělal. Za každý splněný úkol se někde natrvalo rozsvítí okno, ke dveřím vede vyšlapaná cestička
// a ve dne před nimi občas někdo stojí. Čím víc takových oken, tím víc lidí venku a míň těch, co čekají za rohem.
import type { Game } from './game';
import type { Hra } from './base';
import { dayN, type City, type Job } from '../core/state';
import { hash, rng } from '../core/rng';
import { makeNpc } from './people';
import { bytyPatra, obytny } from '../world/domy';
import { adresa } from './adresa';
import { proNavrat } from './obyvatele';
import { pribylo } from './moc';
import { ohlas, oNem, otevreno, predCim, zapamatuj } from './vzpominky';
import type { Estate } from '../world/estate';
import type { P2 } from '../world/level';
/** Splněný úkol: byt, ve kterém se od té doby svítí, druh a den. */
export type Dobro = [byt: string, druh: string, den: number];
const NEJVIC = 14,
  CO_RIKAJI: Record<string, string[]> = {
    dopis: ['Ten dopis se tu četl nahlas. Třikrát.', 'Od toho dopisu se v tom okně svítí.', 'Pošta. Že se toho ještě dožijeme.'],
    oprav: ['Slyšíš? Výtah. Jezdíme s ním jen tak.', 'Babička byla poprvé po letech venku. Díky tobě.', 'Že to někdo opraví, tomu tu nevěřil nikdo.'],
    oprav2: ['O pár domů dál jezdí výtah. Chodíme se tam vozit.', 'Že to někdo opraví, tomu tu nevěřil nikdo.'],
    zabij: ['Děti už zase smějí za roh.', 'V noci je ticho. Konečně to správné.', 'Dneska v noci nikdo nehlídal. Poprvé.'],
    byt: ['Našlo se to. Nikdo tomu nevěřil.', 'Leží to na stole. Jen se na to díváme.', 'Díky. Víc se k tomu říct nedá.'],
    sezen: ['Vystačí to dlouho. Víš to vůbec?', 'Bylo toho přesně tolik, kolik jsme potřebovali.', 'Rozdělili jsme to. I těm, co nechtěli nic.'],
    parta: ['Přespolní sem už nechodí. Víme proč.', 'Můžeme zase nechávat odemčeno. Skoro.', 'Od té doby se tu zdraví i ti, co nemluvili.']
  },
  NA_VLAK = [
    'Vlak prý jede. Říkali to i včera.',
    'Mám starý lístek. Bude platit?',
    'Kamkoliv. Hlavně ať to jede.',
    'Čekám na jednoho. Má přijet už třetím rokem.'
  ],
  U_STANKU = ['Jsem na řadě. Ale jestli spěcháš, běž.', 'Všechno zdražilo. I to, co nikdo nechce.', 'Nic nepotřebuju. Jen je hezké, že se prodává.'];
const e2 = (b: string) => b.split('/').slice(0, 2).join('/');
/** Svítí se v bytě proto, že tam hráč někomu pomohl? */
export const svitiZaDobro = (c: City, k: string) => !!c.dobro?.some(q => q[0] === k);
/** Jak moc hráče město zná: 0 až 1. */
export const znamyVe = (c: City) => Math.min(1, (c.dobro?.length || 0) / 10);
/** Prázdný byt kousek od místa, kde se úkol odevzdal: do něj se někdo vrátí. `vchod` = jen do tohohle, tam se teď dá zase bydlet. */
function kamSeVrati(G: Game, id: string, vchod = ''): string | null {
  const c = G.c,
    // světlo má být vidět z ulice: byt musí mít na fasádě okno
    okna = G.view?.okna?.(),
    r = rng(hash(c.seed + '/dobro/' + id)),
    // nejbližší vchody napřed, ale ne vždycky ten úplně první: ať se světla rozlezou do ulic
    V = G.city.entries
      // kde už se za hráče svítí, tam se druhé okno nerozsvítí; v domě s opraveným výtahem ale ano, jinde by ho nebylo slyšet
      .filter(e => obytny(G.city.blds[e.b]) && (vchod ? vchod === e.b + '/' + e.sec : !c.dobro?.some(q => e2(q[0]) === e.b + '/' + e.sec)))
      .map(e => ({ e, d: Math.hypot(e.out[0] - G.me.x, e.out[1] - G.me.z) + r.f(0, 45) }))
      .sort((a, b) => a.d - b.d);
  /** tvůj vlastní volný byt: až když v okolí žádný jiný není */
  let tvuj: string | null = null;
  for (const { e } of V.slice(0, 40)) {
    const B = G.city.blds[e.b],
      top = B.top?.[e.sec] ?? B.floors,
      P = Math.min(3, top),
      od = r.int(0, Math.max(0, P - 1)),
      // napřed nízko, kde je světlo nejlíp vidět, u opraveného výtahu klidně až nahoře
      F = Array.from({ length: P }, (_, i) => (od + i) % P).concat(vchod ? Array.from({ length: Math.max(0, top - P) }, (_, i) => P + i) : []);
    for (const [f, n] of F.flatMap(f => bytyPatra(B, e.sec, f).map(n => [f, n]))) {
      const k = [e.b, e.sec, f, n].join('/');
      if (okna && !okna.has(k)) continue;
      // kam už se hráč díval, tam bylo prázdno: nikdo se tam za jeho zády nezjeví
      if (c.own.includes(k) || c.dead[k] || c.doors[k] || G.occZaklad(e.b, e.sec, f, n) !== 'nic') continue;
      const q = proNavrat(G as any, k);
      if (!q) return k;
      if (q === 'tvuj') tvuj ??= k;
    }
  }
  return tvuj;
}
/** Úkol je splněný: město si to zapíše. */
export function zapisDobro(H: Hra, j: Job) {
  const G = H as unknown as Game,
    c = G.c;
  if (G.city.vlastni) return;
  const druh = j.i === 'dopis' ? 'dopis' : j.k,
    k = (druh === 'dopis' && j.key) || (druh === 'oprav' && j.key && kamSeVrati(G, j.id, j.key)) || kamSeVrati(G, j.id);
  if (!k || svitiZaDobro(c, k) || !G.city.blds[+k.split('/')[0]]) return;
  // v opraveném domě už nebylo volno: bydlí jinde a výtahem se chodí jen vozit
  const co = druh === 'oprav' && e2(k) !== j.key ? 'oprav2' : druh;
  (c.dobro ||= []).push([k, co, dayN()]);
  if (c.dobro.length > NEJVIC) c.dobro.shift();
  if (!c.dobB?.includes(k)) (c.dobB ||= []).push(k);
  // bydlí tam odteď někdo natrvalo, stejně jako adresát dopisu
  (c.adr ||= {})[k] ??= 'adr-' + k;
  zapamatuj(G, k, j, co);
  G.lit();
  ohlas(H);
  // poprvé v každém městě se řekne, co se stalo: podruhé už to hráč pozná z ulice
  // a komu na oknech záleží, u toho se to připíše hned
  const F = pribylo('okna');
  if (c.dobro.length === 1 || F.length) G.ui.toast(['Večer se tu rozsvítí: ' + adresa(G, k, false), ...F].join(' · '), 'window', 1);
}
/** Cestičky ke dveřím, kde se zase žije. */
export function cestyKDobru(c: City, E: Estate, cesticka: (E: Estate, a: P2, b: P2) => void) {
  if (!c.dobro?.length || E.vlastni) return;
  const T = E.spots.find(s => s.t === 'trh') || E.spots.find(s => s.t === 'barel'),
    cil: P2 | null = T ? [T.x, T.z] : E.start ? [Math.round(E.start[0]), Math.round(E.start[1])] : null;
  if (!cil) return;
  for (const k of new Set(c.dobro.map(q => e2(q[0])))) {
    const e = E.entries.find(q => q.b + '/' + q.sec === k);
    if (e && Math.hypot(e.out[0] - cil[0], e.out[1] - cil[1]) < 220) cesticka(E, e.out, cil);
  }
}
/** Kdo z těch, kterým hráč pomohl, dnes stojí venku. Volá se ve dne a za klidu; `put` najde volné místo. */
export function vdecni(
  G: Game,
  k: (k: string) => ReturnType<typeof rng>,
  put: (s: { x: number; z: number }, q: number, k: string) => P2,
  mimo?: (x: number, z: number) => boolean
) {
  const c = G.c,
    byli = new Set<string>();
  for (const [byt, druh, den] of predCim(c)) {
    const e = G.city.entries.find(q => q.b + '/' + q.sec === e2(byt)),
      id = 'dk:' + e2(byt),
      r = k('dobro' + byt);
    // první den po pomoci tam stojí jistě, potom čím dál řidčeji
    if (
      !e ||
      byli.has(id) ||
      c.dead[id] ||
      G.street.some(u => u.id === id) ||
      !r.ch(dayN() - den < 2 ? 1 : otevreno(c.vzp?.[byt]) ? 0.8 : dayN() - den < 12 ? 0.55 : 0.25)
    )
      continue;
    byli.add(id);
    const p = put({ x: e.out[0], z: e.out[1] }, 3, id);
    if (mimo?.(p[0], p[1])) continue;
    const n = makeNpc(id, hash(id + c.seed));
    n.line = oNem(G, byt, r, n.f) || r.pick(CO_RIKAJI[druh] || CO_RIKAJI.sezen);
    G.npc(n, p, G.street, 0);
  }
}
/** U živého stánku někdo nakupuje. */
export function zakaznik(G: Game, r: ReturnType<typeof rng>, trh: { x: number; z: number }, id: string, p: P2) {
  if (!r.ch(0.6)) return;
  const n = makeNpc(id, hash(id + G.c.seed));
  n.line = r.pick(U_STANKU);
  const u = G.npc(n, p, G.street, 0);
  u.ry = u.tr = Math.atan2(trh.x - p[0], trh.z - p[1]);
}
/** Na nástupišti se čeká na vlak, když do města jezdí. */
export function cekaNaVlak(G: Game, r: ReturnType<typeof rng>, M: P2[], sm: string) {
  const n = Math.min(M.length, r.int(1, 3));
  for (let i = 0; i < n; i++) {
    const id = `ck${sm}:${i}`,
      p = M[(i * 5 + 1) % M.length];
    if (G.c.met[id] || G.c.dead[id] || G.street.some(u => u.id === id || (u.x === p[0] && u.z === p[1]))) continue;
    const q = makeNpc(id, hash(id + G.c.seed));
    q.line = r.pick(NA_VLAK);
    const u = G.npc(q, p, G.street, 0);
    if (r.ch(0.75)) u.a.setLook({ pack: 'krosna' });
  }
}

// Kdo s kým: lidé, kteří s hráčem jdou nebo s ním bydlí, se časem spřátelí, pohádají i vezmou.
// Každý den se dvojice o kousek posune podle povahy a toho, co spolu zažila. Občas se mezi nimi něco stane a hráč do toho může mluvit.
import { maVec } from './mojeulice';
import type { Hra } from './base';
import type { Unit } from './units';
import { S, add, cityS, clamp, dayN, hour, mk, obdobi, storm, stat, type City, type Crew } from '../core/state';
import { sezona } from '../world/sezona';
import { hash, R, type Rng } from '../core/rng';
import type { P2 } from '../world/level';
import { mn } from '../core/rod';
import { SCENY, STAV_V, VYKRIK, type Scena, type StavV, type Zmena } from '../data/vztahy';
import { RYS } from '../data/lide';
import type { Estate } from '../world/estate';
import { najdiMisto, pridej } from '../world/pridane';
import { maRys, odhal, sklon, veta, vekSk } from './lide';
import { naladaDolu, naladaV } from './vliv';
import { domu, jakDlouho, lezi, odnesRanu, srovnejDruzinu, ulehl } from './parta';
import { smir } from './domov';
import { odejdeOd } from './druh';
import { domov } from './svet';
import { odVlaku } from '../data/mista';
import { zapis } from './denik';
import { audio } from '../audio/audio';

export interface Vztah {
  /** −100 nesnesou se, 100 dali by za sebe život */ v: number;
  t?: 'par' | 'man';
  /** od kterého dne jsou spolu */ od?: number;
  /** den svatby */ sv?: number;
  dite?: string;
  /** co spolu zažili: [co, den], nejnovější první */ h?: [string, number][];
  /** scény, které už byly: id → den */ b?: Record<string, number>;
}
const klic = (a: Crew, b: Crew) => [a.id, b.id].sort().join('|');
const V = () => (S.vzt ||= {});
export const vztah = (a: Crew, b: Crew): Vztah => V()[klic(a, b)] || { v: zaklad(a, b) };
const pis = (a: Crew, b: Crew): Vztah => (V()[klic(a, b)] ||= { v: zaklad(a, b) });
/** Jak si sednou, než spolu cokoli zažijí. Stejná dvojice pokaždé stejně. */
export function chemie(a: Crew, b: Crew): { c: number; z: [string, number][] } {
  const z: [string, number][] = [],
    P = (t: string, v: number) => Math.round(v) && z.push([t, Math.round(v)]),
    sp = (a.rysy || []).filter(r => b.rysy?.includes(r));
  P('první dojem', (hash(klic(a, b)) % 57) - 31);
  for (const r of sp) P(RYS[r]?.cs[a.f ? 1 : 0] || r, 12);
  if (smir(a, b) || smir(b, a)) P('povahy se bijí', -32);
  if (a.kraj && a.kraj === b.kraj) P('ze stejného kraje', 9);
  if (a.vek && b.vek && Math.abs(a.vek - b.vek) < 7) P('stejně staří', 6);
  P('družnost', (sklon(a.rysy, 'druz') + sklon(b.rysy, 'druz')) * 0.2);
  return {
    c: clamp(
      z.reduce((x, q) => x + q[1], 0),
      -55,
      55
    ),
    z
  };
}
const zaklad = (a: Crew, b: Crew) => Math.round(chemie(a, b).c * 0.45);
export function stavV(a: Crew, b: Crew): StavV {
  const q = vztah(a, b);
  return q.t === 'man' ? 'manzele' : q.t === 'par' ? 'par' : q.v >= 45 ? 'pratele' : q.v <= -48 ? 'nepratele' : q.v <= -20 ? 'spor' : 'znami';
}
/** Mohli by se do sebe zamilovat? Oba dospělí, věkem si blízcí a nikdo z nich nikoho nemá. */
export function mohliBy(a: Crew, b: Crew): boolean {
  const A = a.vek ?? 30,
    B = b.vek ?? 30;
  if (A < 20 || B < 20 || Math.abs(A - B) > 14 || (a.f === b.f && hash('l' + klic(a, b)) % 9 > 0)) return false;
  return !pribuzni(a, b) && volny(a, b) && volny(b, a) && hash('m' + klic(a, b)) % 10 < 6;
}
/** Patří do jedné rodiny? */
const pribuzni = (a: Crew, b: Crew) => !!S.lide?.[a.id]?.rod?.includes('rodina:' + b.id) || !!S.lide?.[b.id]?.rod?.includes('rodina:' + a.id);
/** Nikoho nemá: u hráče ani mezi lidmi venku. */
const volny = (a: Crew, b: Crew) => !protejsek(a) && !maVenku(a.id, b.id);
/** Všichni, kdo k hráči patří: parta i lidé doma. */
export const vsichni = (): Crew[] => [...S.parta, ...(S.cities[domov()]?.crew || []).filter(q => !S.parta.includes(q))];
export function protejsek(a: Crew): Crew | undefined {
  for (const k in S.vzt || {}) {
    if (!S.vzt![k].t) continue;
    const [x, y] = k.split('|');
    if (x !== a.id && y !== a.id) continue;
    // po kom tu zbyl jen zápis, ten nikomu nepřekáží
    const q = vsichni().find(q => q.id === (x === a.id ? y : x));
    if (q) return q;
  }
}
/** Manžel nebo manželka: ti dva od hráče odejdou jen spolu. */
export const manzel = (a: Crew): Crew | undefined => {
  const b = protejsek(a);
  return b && stavV(a, b) === 'manzele' ? b : undefined;
};
export function posun(a: Crew, b: Crew, d: number, co = '') {
  const q = pis(a, b);
  q.v = clamp(q.v + d * (d > 0 && q.v > 60 ? 0.6 : 1), -100, 100);
  if (co) {
    (q.h ||= []).unshift([co, dayN()]);
    q.h.length = Math.min(q.h.length, 5);
  }
}
/** Dvojice ze seznamu, každá jednou. */
export const dvojice = (L: Crew[]): [Crew, Crew][] => L.flatMap((a, i) => L.slice(i + 1).map(b => [a, b] as [Crew, Crew]));

// ——— v boji ———
/** O kolik líp nebo hůř parťák míří a uhýbá podle toho, kdo stojí vedle něj. */
export function vedle(u: Unit, L: Unit[]): { n: number; kdo?: Unit; st?: StavV } {
  let o: { n: number; kdo?: Unit; st?: StavV } = { n: 0 };
  if (!u.crew) return o;
  for (const x of L) {
    if (x === u || !x.crew || x.st === 'mrtvy' || x.dist(u) > 2.3) continue;
    const st = stavV(u.crew, x.crew),
      n = ({ nepratele: -14, spor: -8, znami: 0, pratele: 8, par: 11, manzele: 15 } as const)[st];
    if (Math.abs(n) > Math.abs(o.n)) o = { n, kdo: x, st };
  }
  return o;
}
export const vykrik = (co: keyof typeof VYKRIK) => R.pick(VYKRIK[co]);
/** Kdo za padlého zuří: partner, nebo hodně dobrý přítel. */
export const zuri = (u: Unit, padl: Unit) =>
  !!u.crew && !!padl.crew && (['par', 'manzele'].includes(stavV(u.crew, padl.crew)) || vztah(u.crew, padl.crew).v >= 70);
/** Boj sbližuje. Kdo spolu vyhrál, ten si věří víc. */
export function poBojiV(L: Crew[], lezeli: Crew[]) {
  for (const [a, b] of dvojice(L)) {
    const zach = lezeli.includes(a) !== lezeli.includes(b);
    posun(
      a,
      b,
      zach ? 7 : 2.4,
      zach ? 'vynesl z boje'.replace('vynesl', (lezeli.includes(a) ? b : a).f ? 'vynesla' : 'vynesl') : R.ch(0.3) ? 'bok po boku v boji' : ''
    );
  }
}

// ——— doma a v práci ———
/** Jak se mu dělá podle toho, kdo je kolem. Kdo je pryč, ten nikomu nepomáhá ani nevadí. */
export function duchV(q: Crew, L: Crew[]): number {
  let k = 0;
  for (const x of L)
    if (x !== q && !x.vyp) k += ({ nepratele: -0.12, spor: -0.06, znami: 0, pratele: 0.05, par: 0.08, manzele: 0.1 } as const)[stavV(q, x)];
  return clamp(1 + k, 0.75, 1.25);
}
/** Ráno: každá dvojice se o kousek posune a dvojicím, které se mají rády nebo nesnesou, se podle toho změní nálada. */
export function denVztahu(G: Hra) {
  if (!S.parta.length && !vsichni().length) return;
  sparuj();
  const skup = [S.parta, (S.cities[domov()]?.crew || []).filter(q => !q.vyp)],
    tanci = maVec(S.cities[domov()], 'tanecni') ? 6 : 0;
  skup.forEach((L, i) => {
    for (const [a, b] of dvojice(L)) {
      const q = pis(a, b),
        // kde se večer tančí, tam si lidé padnou do oka snáz
        cil = chemie(a, b).c * 2.2 + (i ? tanci : 9) + (a.mood + b.mood) * 1.8 + (q.t ? 14 : 0);
      q.v = clamp(q.v + (cil - q.v) * (i ? 0.022 : 0.04) + R.f(-2, 2.2), -100, 100);
      const st = stavV(a, b),
        n = ({ nepratele: -0.16, spor: -0.07, znami: 0, pratele: 0.05, par: 0.12, manzele: 0.14 } as const)[st];
      // co drží náladu při hladu a na cestě, to ji drží i při hádkách
      if (n) for (const x of [a, b]) x.mood = clamp(x.mood + (n < 0 ? n * naladaV() : n), -3, 3);
      if (st === 'manzele') for (const x of [a, b]) x.ver = clamp((x.ver ?? 50) + 0.5, 0, 100);
      if (q.t === 'par' && q.v < 5) rozchod(a, b);
    }
  });
  // koho hráč odvedl od jeho protějšku, tomu je smutno
  for (const a of S.parta) {
    const b = protejsek(a);
    if (b && !S.parta.includes(b)) a.mood = clamp(a.mood - 0.12 * naladaV(), -3, 3);
  }
  // na lidi, kteří odešli, se časem zapomene
  if (dayN() % 9 === 0) {
    const L = new Set([...Object.values(S.cities).flatMap(c => c.crew), ...S.parta].map(q => q.id));
    for (const k in S.vzt) {
      const I = k.split('|');
      // manželé, kteří odešli spolu, se spolu i vrátí
      if (!I.every(i => L.has(i)) && !(S.vzt[k].t && ziji(I[0], I[1]))) delete S.vzt[k];
    }
  }
  void G;
}
/** Kdo se dal dohromady ještě venku, zůstane dvojicí i u hráče, ať přišli v jakémkoli pořadí. */
export function sparuj() {
  const L = vsichni();
  // kdo si mezitím venku našel někoho jiného, ten už s tím původním není
  for (const [k, q] of Object.entries(S.vzt || {})) {
    if (!q.t) continue;
    const [a, b] = k.split('|');
    if (!ziji(a, b) && L.some(c => c.id === a || c.id === b) && (maVenku(a, b) || maVenku(b, a))) {
      delete q.t;
      delete q.sv;
    }
  }
  for (const a of L)
    for (const r of S.lide?.[a.id]?.rod || []) {
      const b = r.startsWith('par:') && L.find(q => q.id === r.slice(4));
      if (!b || b === a || protejsek(a) || protejsek(b)) continue;
      const q = pis(a, b);
      q.t = 'par';
      q.od = dayN();
      q.v = Math.max(q.v, 62);
    }
}
/** Pár, který od hráče odchází: jeden o druhém ví i jako známí venku. */
export function spoluVenku(a: Crew, b: Crew) {
  const c = S.lide[a.id];
  if (c && !c.rod?.includes('par:' + b.id)) (c.rod ||= []).push('par:' + b.id);
}
/** Co se člověk u hráče naučil, to umí, i když odejde. */
export function naucene(q: Crew) {
  const k = S.lide[q.id];
  if (!k) return;
  k.lvl = q.lvl;
  k.xp = q.xp;
  k.dov = { ...k.dov, ...q.dov };
  // co o něm hráč ví, to se rozloučením nezapomene
  for (const x of q.zn || []) odhal(k, x);
  // rána se rozloučením nezahojí
  k.zran = lezi(q) ? q.zran : undefined;
  odnesRanu(q);
}
/** Má někoho venku: živého a jiného než `krome`. */
const maVenku = (id: string, krome?: string) =>
  !!S.lide?.[id]?.rod?.some(r => r.startsWith('par:') && r.slice(4) !== krome && S.lide[r.slice(4)] && !S.lide[r.slice(4)].mrtvy);
function rozchod(a: Crew, b: Crew) {
  // rozešli se doopravdy: ani to, co mezi nimi bylo dřív, už neplatí
  for (const [x, y] of [
    [a, b],
    [b, a]
  ]) {
    const c = S.lide?.[x.id];
    if (c?.rod) c.rod = c.rod.filter(r => r !== 'par:' + y.id);
  }
  const q = pis(a, b);
  delete q.t;
  delete q.sv;
  q.v = Math.min(q.v, 8);
  for (const x of [a, b]) x.mood = clamp(x.mood + naladaDolu(-1), -3, 3);
  zapis('broken', `${jm(a)} a ${jm(b)} už nejsou spolu`);
}
const jm = (q: Crew) => q.name.split(' ')[0];

// ——— chvíle mezi dvěma ———
let kdy = 0;
/** Dvojice, u které se teď může něco stát, a co. */
export function vyberScenu(G: Hra, jen?: Scena['kdy']): { s: Scena; a: Crew; b: Crew } | null {
  const doma = G.c.id === domov(),
    H = doma ? G.c.crew.filter(q => !q.vyp && !lezi(q)) : [],
    P = S.parta.filter(q => !q.vyp && !lezi(q)),
    snih = sezona(G.c.kraj || 'sever', obdobi()).snih > 0.2,
    D: { s: Scena; a: Crew; b: Crew; w: number }[] = [],
    zkus = (a: Crew, b: Crew, kde: 'doma' | 'parta', dal = false) => {
      const st = stavV(a, b),
        q = vztah(a, b);
      for (const s of SCENY) {
        if (!s.stav.includes(st) || !!s.dal !== dal || s.kdy !== jen) continue;
        if (s.kde && s.kde !== (doma ? 'doma' : kde)) continue;
        if (s.od != null && q.v < s.od) continue;
        if (s.do != null && q.v > s.do) continue;
        if (s.laska && !mohliBy(a, b)) continue;
        if (s.smir && !smir(a, b) && !smir(b, a)) continue;
        if (s.snih && !snih) continue;
        // co se stalo jednou, to se hned tak nestane jiným
        const g0 = s.skup ? SCENY.reduce((m, x) => (x.skup === s.skup ? Math.max(m, S.vztB?.[x.id] ?? -1) : m), -1) : S.vztB?.[s.id],
          roky = Math.abs((a.vek ?? 30) - (b.vek ?? 30));
        if (s.let && (roky < s.let[0] || roky > s.let[1])) continue;
        // svatba má slíbený den a na cizí se nečeká; každá rodina se rozrůstá po svém, jen ne dvě v jednom týdnu
        if (
          g0 != null &&
          g0 >= 0 &&
          s.kdy !== 'svatba' &&
          (s.skup || s.id === 'dopis2' || dayN() - g0 < (s.laska || s.dal || s.kdy === 'dite' ? 4 : 24))
        )
          continue;
        const prv = s.rys ? [a, b].find(q => maRys(q, s.rys!)) : null;
        if (s.rys && !prv) continue;
        if (s.kdy === 'svatba' && !(q.sv && dayN() >= q.sv && hour() >= 14 && hour() < 21 && !G.floor?.b.vez)) continue;
        if (s.kdy === 'dite' && !(q.od && dayN() - q.od >= 9 && !q.dite && a.f !== b.f && Math.max(a.vek ?? 30, b.vek ?? 30) < 46)) continue;
        // jeden z nich nejspíš odejde, a s ním i jeho protějšek: ten ale musí být doma, ne na výpravě nebo v zajetí
        if (s.id === 'jaaneboon' && [a, b].some(x => manzel(x)?.vyp)) continue;
        if (s.id === 'prsten' && (q.sv || dayN() - (q.od ?? dayN()) < 5)) continue;
        const b0 = q.b?.[s.id];
        if (b0 != null && (s.jednou || dayN() - b0 < 16)) continue;
        // kdo je v textu první, se střídá
        const [x, y] =
          s.let && roky > 6
            ? (a.vek ?? 30) < (b.vek ?? 30)
              ? [a, b]
              : [b, a]
            : prv
              ? prv === a
                ? [a, b]
                : [b, a]
              : dal || R.ch(0.5)
                ? [a, b]
                : [b, a];
        // kdo k sobě něco cítí, dobrého i zlého, tomu se děje víc
        D.push({ s, a: x, b: y, w: s.w * (kde === 'parta' ? 1.4 : 1) * (0.25 + (q.v / 32) ** 2 + (q.t ? 1.5 : 0)) });
      }
    };
  for (const [a, b] of dvojice(P)) zkus(a, b, 'parta');
  for (const [a, b] of dvojice(H)) zkus(a, b, 'doma');
  if (doma) for (const a of P) for (const b of H) zkus(a, b, 'doma');
  else
    for (const a of P) {
      const b = protejsek(a);
      // stýská se jen po tom, kdo opravdu čeká doma: ne po tom, kdo se belhá s partou nebo je sám na cestě
      if (b && !b.vyp && !S.parta.includes(b)) zkus(a, b, 'parta', true);
    }
  if (!D.length) return null;
  const i = R.w(Object.fromEntries(D.map((d, i) => [i, d.w])));
  return D[+i];
}
/** Pustí scénu do okna příhody a její následky připíše dvojici. */
export function pustScenu(G: Hra, x: { s: Scena; a: Crew; b: Crew }) {
  const { s, a, b } = x;
  const o = s.o.map(v => {
    const F = (f: (typeof v)['ok']) => {
      const { v: _v, z, par, rozchod: _r, svatba, pryc, ver1, ver2, lezi: _l, rys, domu, dite, ...fx } = f;
      return {
        ...fx,
        fce: () => nasledky(G, s, a, b, f),
        // prsten se dodělával přes půlnoc a už ho není komu dát: slib neplatí a materiál zůstane hráči
        ...(svatba && {
          jinak: () => {
            const chybi = odesli(a, b);
            if (!chybi) return;
            for (const [i, n] of v.da || []) add(G.isHome() ? S.store : S.inv, mk(i, n));
            return { t: 'Prsten je hotový. Jenže už ho není komu dát.', fce: () => `${chybi}. Materiál máš zpátky` };
          }
        })
      };
    };
    return {
      cs: v.cs,
      ic: v.ic,
      p: v.p ?? 100,
      m: v.m as any,
      ...(v.da ? { da: v.da, dar: v.dar } : {}),
      ...(v.jid ? { jid: v.jid } : {}),
      ok: F(v.ok),
      ...(v.no ? { no: F(v.no) } : {})
    };
  });
  G.spust(
    {
      s: { id: 'vz_' + s.id, kde: ['parta'], ic: s.ic, t: R.pick(s.t), o, plati: () => [a, b].every(q => vsichni().includes(q) && !q.vyp) },
      k: { q: a, q2: b },
      // stalo se to, až když hráč rozhodl: kdo hru zavřel nad otázkou, dostane ji znovu
      probehla: () => {
        (pis(a, b).b ||= {})[s.id] = dayN();
        (S.vztB ||= {})[s.id] = dayN();
        stat('vztahy');
      }
    },
    'parta',
    200,
    true
  );
}
/** Smrt pár ukončí. Co mezi nimi bylo, zůstane. */
export function konecParu(id: string) {
  for (const [k, q] of Object.entries(S.vzt || {}))
    if (q.t && k.split('|').includes(id)) {
      delete q.t;
      delete q.sv;
    }
}
/** Vědí o sobě i venku a oba žijí. */
const ziji = (a: string, b: string) =>
  [
    [a, b],
    [b, a]
  ].every(([x, y]) => S.lide?.[x] && !S.lide[x].mrtvy && S.lide[x].rod?.includes('par:' + y));
/** Dvě lásky najednou a páry s někým, kdo už tu není, po sobě nechaly starší verze. Zůstane ta nejsilnější. */
export function srovnejPary() {
  const u = new Set([...S.parta, ...Object.values(S.cities).flatMap(c => c.crew || [])].map(q => q.id)),
    ma = new Set<string>();
  for (const [k, q] of Object.entries(S.vzt || {})
    .filter(x => x[1].t)
    .sort((a, b) => +(b[1].t === 'man') - +(a[1].t === 'man') || +!!b[1].sv - +!!a[1].sv || b[1].v - a[1].v)) {
    const [a, b] = k.split('|'),
      n = +u.has(a) + +u.has(b);
    // oba jsou pryč: to už je jejich věc
    if (!n) continue;
    // jeden je zpátky a druhý ještě venku, ale pořád jsou spolu: přijde taky a vztah na něj čeká
    if (n < 2 && ziji(a, b) && !ma.has(a) && !ma.has(b)) {
      ma.add(a).add(b);
      continue;
    }
    if (n < 2 || ma.has(a) || ma.has(b)) {
      delete q.t;
      delete q.sv;
    } else (ma.add(a), ma.add(b));
  }
  sparuj();
}
/** Dítě, kterému starší hra nestihla dát jméno: otázka přijde znovu. Kdo jméno má, toho se to netýká. */
export function srovnejDeti() {
  for (const q of Object.values(S.vzt || {}))
    if (q.b?.dite != null && !q.dite) {
      delete q.b.dite;
      if (S.vztB) delete S.vztB.dite;
    }
}
/** Kdo z dvojice tu už není. Prázdné = jsou tu oba. */
const odesli = (a: Crew, b: Crew): string => {
  const L = [a, b].filter(q => !vsichni().includes(q));
  return L.length > 1 ? `${jm(a)} a ${jm(b)} mezitím odešli` : L.length ? `${jm(L[0])} mezitím ${L[0].f ? 'odešla' : 'odešel'}` : '';
};
/** Kdo z rvačky vyšel nejhůř, ten si jde lehnout: z party domů jako po každém jiném zranění. */
function polozi(G: Hra, x: Crew, hodin: number): string {
  if (S.parta.includes(x)) return ulehl(G as any, x, hodin * 60);
  x.zran = Math.max(x.zran || 0, S.t + hodin * 60);
  return `${jm(x)} ${jakDlouho(x)} poleží`;
}
function nasledky(G: Hra, s: Scena, a: Crew, b: Crew, f: Zmena): string | void {
  // než se to stalo, mohla uplynout půlnoc a jeden z nich se mohl sbalit: mezi dvěma, kde jeden chybí, se už nic nestane
  const chybi = odesli(a, b);
  if (chybi) return chybi;
  const q = pis(a, b),
    v0 = q.v,
    pred = stavV(a, b);
  if (f.v || f.z) posun(a, b, f.v || 0, f.z);
  if (f.ver1) a.ver = clamp((a.ver ?? 50) + f.ver1, 0, 100);
  if (f.ver2) b.ver = clamp((b.ver ?? 50) + f.ver2, 0, 100);
  if (f.rys) for (const x of [a, b]) for (const r of x.rysy || []) if (!(x.zn ||= []).includes(r) && R.ch(0.7)) x.zn.push(r);
  if (f.par && !protejsek(a) && !protejsek(b)) {
    q.t = 'par';
    q.od = dayN();
    q.v = Math.max(q.v, 62);
    zapis('love', `${jm(a)} a ${jm(b)} jsou spolu`);
  }
  if (f.rozchod) rozchod(a, b);
  if (f.svatba) {
    q.sv = dayN() + f.svatba;
    zapis('prsten', `${jm(a)} a ${jm(b)} budou mít svatbu`);
    return `Svatba bude za ${mn(f.svatba, 'den', 'dny', 'dní')} odpoledne u vás na dvoře`;
  }
  if (f.pryc) {
    const x = f.pryc === 1 ? a : b;
    const { L, nechali } = odejdeOd(G, x);
    srovnejDruzinu(G);
    G.domaci();
    return (
      (L.length > 1 ? `${L.map(jm).join(' a ')} odešli spolu` : `${x.name} ${x.f ? 'odešla' : 'odešel'}`) +
      (nechali ? `. Zůstalo ti: ${nechali}` : '')
    );
  }
  if (f.domu) domu(G as any, a);
  if (f.dite) {
    q.dite = f.dite;
    const c = S.cities[domov()];
    if (c) {
      c.lidi = (c.lidi || 0) + 1;
      // miminko v domě bydlí a jí, ale nájem ani směnu nemá
      c.deti = (c.deti || 0) + 1;
      c.lidiMax = Math.max(c.lidiMax || 0, c.lidi);
      c.lidiOd ??= dayN();
    }
    zapis('baby', `${jm(a)} a ${jm(b)} mají dítě: ${f.dite}`);
    stat('deti');
    G.xp(200);
    return 'V domě je o jednoho víc';
  }
  if (s.kdy === 'svatba') {
    q.t = 'man';
    q.od = dayN();
    delete q.sv;
    q.v = Math.max(q.v, 88);
    const c = cityS();
    c.svatba = dayN() + 4;
    delete c.svm;
    zapis('prsten', `${jm(a)} a ${jm(b)} mají svatbu`);
    stat('svatby');
    G.xp(150);
    svatba(a, b);
    return;
  }
  if (f.lezi) return polozi(G, f.lezi[0] === 1 ? a : b, f.lezi[1]);
  const po = stavV(a, b);
  if (po !== pred) return `${jm(a)} a ${jm(b)}: ${STAV_V[po].cs}`;
  // říká se, co se doopravdy pohnulo: u dobrých přátel přibývá pomaleji a výš než naplno to nejde
  const d = Math.round(q.v) - Math.round(v0);
  if (f.v)
    return `${jm(a)} a ${jm(b)}: ${d ? `vztah ${d > 0 ? '+' : '−'}${Math.abs(d)}` : f.v > 0 ? 'blíž už k sobě mít nemůžou' : 'vztah se nezměnil'}`;
}
/** Odejde navždy, a s ním i ten, s kým má svatbu. Kdo je na cestě nebo ho drží pán, ten odejít nemůže. Vrátí, kdo všechno šel. */
export function odejde(x: Crew, vz = -20): Crew[] {
  const m = manzel(x),
    L = m && !m.vyp ? [x, m] : [x];
  // kdo odejde sám, ten tu nikoho nemá; kdo odejdou spolu, ti spolu zůstanou i venku a nikoho dalšího si nehledají
  if (L.length < 2) konecParu(x.id);
  else for (const [q, p] of [L, [m!, x]]) spoluVenku(q, p);
  // kdo byl jinde, ten tam zůstane: hráče na ulici v jeho městě nepotká
  const kde = new Map(L.map(q => [q, Object.values(S.cities).find(c => c.crew.includes(q))?.id || S.city]));
  // rodiče si dítě berou s sebou
  const D = S.cities[domov()];
  if (D?.deti && L.length > 1 && vztah(L[0], L[1]).dite) {
    D.deti--;
    D.lidi = Math.max(0, (D.lidi || 0) - 1);
  }
  S.parta = S.parta.filter(q => !L.includes(q));
  for (const c of Object.values(S.cities)) c.crew = c.crew.filter(q => !L.includes(q));
  for (const q of L) {
    zapis('exit', q.name + (q.f ? ' odešla' : ' odešel'));
    const k = S.lide[q.id];
    if (!k) continue;
    k.vz = clamp(k.vz + vz, -100, 100);
    k.mesto = odVlaku(kde.get(q)!);
    naucene(q);
  }
  return L;
}
/** Je tu dvojice, mezi kterou se může něco stát? Komu ten druhý chybí doma, tomu stačí být na cestě s hráčem. */
const mluvi = (G: Hra) => S.parta.length + G.c.crew.length > 1 || S.parta.some(a => protejsek(a));
/** Podívá se, jestli se mezi lidmi něco nestane. Nejvýš jednou za den a půl; svatba a narození nečekají. */
export function vztahTik(G: Hra, dt: number) {
  if ((kdy -= dt) > 0) return;
  kdy = 4;
  if (G.mode !== 'volno' || G.lock || G.ui.cur || G.rd || (G as any).hrozi?.()) return;
  if (S.slavi) return obrad(G);
  if (!mluvi(G)) return;
  const sv = Object.values(S.vzt || {}).some(q => q.sv || (q.t === 'man' && !q.dite));
  if (sv && G.c.id === domov())
    for (const k of ['svatba', 'dite'] as const) {
      const x = vyberScenu(G, k);
      if (x) return pustScenu(G, x);
    }
  const m = (S.vztT ||= S.t + 600);
  if (S.t < m || G.me.path.length || storm() > 0.8) return;
  S.vztT = S.t + R.f(1900, 3900);
  const x = vyberScenu(G);
  if (x) pustScenu(G, x);
}

// ——— svatba na dvoře ———
/** Prostřený stůl, girlandy a lucerny před domem. Stojí tam ještě pár dní po svatbě. */
export function svatebniDvur(c: City, E: Estate) {
  if (!c.svatba || c.svatba < dayN() || !c.base) return;
  const en = E.entries.find(e => e.b === c.base!.b && e.sec === c.base!.sec);
  if (!en) return;
  const [x, z] = en.out,
    // před stolem se tančí: kolem má být volno a žádná hromada suti
    plno = (X: number, Z: number) => {
      let n = 0;
      for (let a = -4; a <= 4; a += 2)
        for (let b = 0; b <= 8; b += 2)
          if (!E.lvl.free(Math.floor(X + a), Math.floor(Z + b)) || E.heaps.some(h => Math.hypot(h.x + 2 - X - a, h.z + 2 - Z - b) < 2.6)) n++;
      return n > 1;
    },
    s =
      // stůl už jednou stál: je pořád na svém, i když se město mezitím postavilo znovu
      (c.svm && najdiMisto(E, 'svatba', c.svm[0], c.svm[1], { max: 2 })) ||
      najdiMisto(E, 'svatba', x, z + 7, { max: 30, vyhni: plno }) ||
      najdiMisto(E, 'svatba', x, z + 8, { max: 46, vyhni: plno }) ||
      najdiMisto(E, 'svatba', x, z + 8, { max: 26 });
  if (!s) return;
  pridej(E, 'svatba', s[0], s[1], 0, { on: true });
  c.svm = [s[0], s[1]];
  for (const [k, dx, dz] of [
    ['girlanda', 0, -4],
    ['girlanda', 0, 4],
    ['gramofon', 5, 0],
    ['lucerna', -5, 3],
    ['lucerna', 5, 4],
    ['lavicka', -5, -1]
  ] as [string, number, number][]) {
    const p = najdiMisto(E, k, s[0] + dx, s[1] + dz, { max: 7 });
    if (p) pridej(E, k, p[0], p[1], 0, { on: true });
  }
}
/** Kde se na svatbě stojí: střed parketu, hráč a hosté. Všechno na volných dlaždicích, ať je dvůr sebeplnější. `[x, z]` = stůl. */
export function mistaSvatby(E: Estate, [x, z]: P2, n: number, r: Rng): { par: P2; hrac: P2; hoste: P2[] } | null {
  const L = E.lvl,
    volno = (X: number, Z: number) => L.in(Math.floor(X), Math.floor(Z)) && L.free(Math.floor(X), Math.floor(Z)),
    kolem = (X: number, Z: number, R0: number) => {
      let k = 0;
      for (let a = -R0; a <= R0; a++) for (let b = -R0; b <= R0; b++) if (volno(X + a, Z + b)) k++;
      return k;
    };
  let par: P2 | null = null,
    nej = -1e9;
  for (let b = -9; b <= 12; b++)
    for (let a = -10; a <= 10; a++) {
      const X = x + a,
        Z = z + 4.2 + b;
      if (kolem(X, Z, 1) < 9) continue;
      // nejradši hned před stolem, ale radši o kus dál než v hromadě uhlí
      const k = kolem(X, Z, 3) - Math.hypot(a, b) * 2.4 - (b < -2 ? 8 : 0);
      if (k > nej) ((nej = k), (par = [X, Z]));
    }
  if (!par) return null;
  const [px, pz] = par as P2,
    hoste: P2[] = [];
  for (let i = 0; i < n; i++) {
    const u = Math.PI * (0.08 + (0.84 * i) / Math.max(1, n - 1)) + r.f(-0.05, 0.05),
      R1 = 3.5 + (i % 2) * 0.9 + r.f(0, 0.3);
    // kdo by stál v překážce, přistoupí blíž; kdo se nevejde ani tak, stojí doma u okna
    for (let k = R1; k > 1.5; k -= 0.4) {
      const q: P2 = [px + Math.cos(u) * k, pz + 0.2 + Math.sin(u) * k * 0.82];
      if (!volno(...q) || hoste.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 0.7)) continue;
      hoste.push(q);
      break;
    }
  }
  const H = [
    [-3, 1],
    [3, 1],
    [-2, 1],
    [2, 1],
    [-2, 0],
    [2, 0],
    [-1, 1],
    [1, 1]
  ].map(([a, b]) => [Math.floor(px) + a, Math.floor(pz) + b] as P2);
  const hrac = H.find(q => volno(...q) && !hoste.some(h => Math.hypot(h[0] - q[0] - 0.5, h[1] - q[1] - 0.5) < 0.7)) || H.find(q => volno(...q))!;
  return { par: par as P2, hrac, hoste };
}
let svFilm: ((a: Crew, b: Crew) => void) | null = null;
/** Slavnost umí předvést až obrazovka hry (game/svatba.ts), pravidla ji jen zavolají. */
export const jakSlavi = (f: (a: Crew, b: Crew) => void) => (svFilm = f);
/** Kolik minut se na svatbě tančí. */
export const TANCI = 210;
/** Začíná se za soumraku: kolik minut do něj zbývá. */
export const doSoumraku = () => Math.max(0, Math.round((17.5 - hour()) * 60));
function svatba(a: Crew, b: Crew) {
  audio.sfx('zvon', { vol: 0.5 });
  // večer patří k téhle hře, ne k oknu prohlížeče: kdo ji zavře nebo načte jinou, o nic nepřijde a nikomu jinému se čas nepohne
  S.slavi = { a: a.id, b: b.id, m: S.city, do: S.t + doSoumraku() + TANCI };
  kdy = 0.9;
}
/** Svatba, která čeká, až se zavřou okna: začne, nebo se dotančí ten kus, který po načtení chybí. */
function obrad(G: Hra) {
  const o = S.slavi!,
    [a, b] = [o.a, o.b].map(id => vsichni().find(q => q.id === id));
  if (svFilm && a && b && S.city === o.m && S.t < o.do) svFilm(a, b);
  else dotanceno(G);
}
/** Zbytek večera uběhne celému domu, a právě jednou. */
export function dotanceno(G: Hra) {
  const z = S.slavi ? S.slavi.do - S.t : 0;
  // komu se svatba stala osudnou, tomu se večer nedotančí
  if (z > 0 && !G.poSmrti()) G.pass(z);
  delete S.slavi;
}
/** Kdy svatba bude, nebo na co se čeká. */
export function kdySvatba(q: Vztah, a: Crew, b: Crew): string {
  if (!q.sv) return '';
  if (q.sv > dayN()) return `za ${mn(q.sv - dayN(), 'den', 'dny', 'dní')} odpoledne`;
  const x = [a, b].find(c => c.vyp),
    y = [a, b].find(c => lezi(c));
  if (x) return `počká, až se ${jm(x)} vrátí`;
  if (y) return `počká, až se ${jm(y)} uzdraví`;
  if (S.city !== domov()) return 'počká, až budeš doma';
  return hour() >= 21 ? 'zítra odpoledne' : 'dnes odpoledne';
}
/** Kolik je komu let, slovy pro nástěnku. */
export const vekV = (q: Crew) => (q.vek ? ['mladí', 'dospělí', 'zralí', 'staří'][vekSk(q.vek)] : '');
export { maRys, veta };

// Krajové věci doma: kdy je hráč poprvé držel, co se tím otevřelo a co z nich má celé město (teplo, čaj, kabáty, dohled rádia, čisté nebe).
import { denPohlednic } from './pohlednice';
import { zije } from './obyvatele';
import type { Goal, Hra } from './base';
import type { City, Mach } from '../core/state';
import type { Rec, Stavba } from '../data/vyroba';
import { S, add, boureCeka, cityS, clamp, dayN, has, mk, obdobi, spend, stat, tempV, velkaDne, volne, vyjasni } from '../core/state';
import { DILA, DILO, KRAJOVE, KRAJOVA, JEN_Z, type Dilo } from '../data/krajove';
import { KRAJ } from '../data/kraje';
import { STAVBY } from '../data/vyroba';
import { ITEMS } from '../data/items';
import { poKoleji } from '../data/auta';
import { maVyz } from './vyzkum';
import { rid } from './yard';
import { SIGNALY, slovyR } from './rizeni';
import { maDomov } from './svet';
import { skladV } from './dvory';
import { zapis } from './denik';
import { autaTu, bezSverenych, type Auto } from './obchod';
import { naTrati, NEDODELAL, novaIdA } from './doprava';
import { zKterych } from './koleje';
import { odpracuj, stranou } from './prace';
import { audio } from '../audio/audio';
import { R } from '../core/rng';
import { mn } from '../core/rod';
type Z = import('../core/state').St[];
// ——— co hráč zná ———
const maKraj = (kraj: string) => S.krj?.[kraj] != null;
/** Kraj, jehož věc stroj nebo uzel výzkumu chce; '' = obyčejný. */
const krajUzlu = (v?: string) => (v?.startsWith('k_') ? v.slice(2) : '');
/** Stroj z cizího kraje, o kterém hráč ještě nic neví: v nabídce by jen překážel. */
export const neznamy = (k: Stavba) => {
  const v = STAVBY[k]?.v,
    kr = krajUzlu(v);
  return !!kr && !maKraj(kr) && !maVyz(v!);
};
/** Odkud věc je, krátce: „jen Sever: vorkutská halda“. */
export const kdeKraj = (i: string) => {
  const k = KRAJOVA[JEN_Z[i] || ''];
  return k ? `jen ${KRAJ[k.kraj].cs}: ${k.kde}` : '';
};
/** Drží hráč nějakou krajovou věc poprvé? Otevře se větev výzkumu a řekne se, co z ní doma bude. */
export function objevy(G: Hra) {
  if (G.mode !== 'volno' || !S.store) return;
  for (const k of KRAJOVE) {
    if (maKraj(k.kraj) || !([S.inv, S.store, ...autaTu().map(a => a.nak)] as Z[]).some(L => has(L, k.vec) > 0)) continue;
    poznal(k.kraj);
    stat('krajovych');
    G.xp(60);
    zapis('vyzkum', `${ITEMS[k.vec].cs}: ${KRAJ[k.kraj].cs}`);
    audio.sfx('objev', { vol: 0.8 });
    G.ui.banner(ITEMS[k.vec].cs, 'Doma z toho bude: ' + k.doma);
    // dvě novinky naráz by se přepsaly, druhá počká na příští uložení
    return;
  }
}
export const poznal = (kraj: string) => void ((S.krj ||= {})[kraj] ??= dayN());
/** Kdo v kraji začíná, má jeho věc od prvního dne: zásoby, znalost i to, co po předchozích lidech zbylo na ulici. */
export function zacatekKraje(c: City) {
  const k = KRAJOVA[c.kraj || ''];
  if (!k) return;
  for (const [i, n] of k.start) add(S.store, mk(i, n));
  for (const u of k.umi) if (!S.vyz.includes(u)) S.vyz.push(u);
  poznal(k.kraj);
  // rozbitý stroj po předchozích lidech je nastavený na to, co se dělá jen tady
  const m = c.yard?.m.find(m => m.kv),
    L = (m && STAVBY[k.vrak]?.recs) || [],
    zdejsi = (r: Rec) => r.out === k.vec || r.in.some(q => q[0] === k.vec),
    r = L.length && !zdejsi(L[0]) && L.find(zdejsi);
  if (m && r) m.co = rid(r);
  if (!k.auto) return;
  const d = DILO[k.auto];
  ((S.auta ||= []) as Auto[]).push({
    id: novaIdA(),
    t: k.auto,
    kde: c.id,
    st: 5,
    nak: [],
    up: [],
    vrak: 1,
    // letadlo před domem jednou poletí, ale chce věci ze tří dalších krajů
    ...(k.auto === 'an2' ? { dil: [[k.vec, 1], ...d.dil] as [string, number][], bp: 1 as const } : {})
  });
}
/** Druhý vrak na dvoře: v každém kraji jiný, a kdo ho spraví, má na začátek něco, co jinde nemají. */
export function ukolVraku(G: Hra): [string, Goal][] {
  const k = KRAJOVA[G.c.kraj || ''],
    D = k && STAVBY[k.vrak],
    m = k && G.yard?.y.m.find(m => m.k === k.vrak);
  if (!D) return [];
  const chybi = m ? G.chybiNa('vrak') : [];
  return [
    [
      'srot',
      {
        id: 'vrak',
        cs: 'Oprav druhý starý stroj',
        ic: 'oprava',
        n: 1,
        have: () => (m && m.hp > 0 ? 1 : 0),
        mimo: !m,
        xp: 80,
        h:
          `${D.cs.toLowerCase()}: ` +
          (chybi.length ? 'chybí ' + chybi.map(([i, n]) => `${n}× ${ITEMS[i].cs.toLowerCase()}`).join(', ') : 'díly už máš')
      }
    ]
  ];
}
// ——— co se staví doma od podvozku ———
/** Co by tu šlo založit: jen doma, jen co hráč umí, a vlak jen u trati. */
export const dilaTu = (c: City | undefined = cityS()): Dilo[] =>
  c && maDomov(c) ? DILA.filter(d => maVyz(d.v) && (!poKoleji(d.t) || naTrati(c.id))) : [];
/** Kolik minut zabere založit kostru. */
export const KOSTRA_MIN = 180;
/** Založí kostru: stojí venku a postupně se do ní dodělá zbytek jako do vraku. */
export function zalozDilo(G: Hra, d: Dilo): string {
  for (const [i, n] of d.kos) if (bezSverenych(i) < n) return `Chybí ${ITEMS[i].cs.toLowerCase()}`;
  if (!odpracuj(G, KOSTRA_MIN, stranou(zKterych(), d.kos))) return NEDODELAL;
  ((S.auta ||= []) as Auto[]).push({
    id: novaIdA(),
    t: d.t,
    kde: S.city,
    st: 5,
    nak: [],
    up: [...(d.up || [])],
    vrak: 1,
    bp: 1,
    dil: d.dil.map(q => [...q] as [string, number])
  });
  stat('dila');
  zapis('hammer', `${d.cs}: kostra stojí`);
  return 'ok';
}
// ——— co mají lidé ———
/** Co krajové stroje dělají městu. U cizího dvora platí, jak se od něj odešlo. */
interface KrVliv {
  /** čím topí teplárna */ t?: string;
  /** co se nalévá v čajovně */ c?: 'caj' | 'vino' | 'bylinky';
  /** stožár vysílá */ s?: 1;
}
/** Přepočítá vliv dvora, na kterém hráč právě je. */
export function zapisKr(G: Hra) {
  const Y = G.yard,
    c = G.c;
  if (!Y) return;
  const o: KrVliv = {};
  for (const m of Y.y.m) {
    if (m.k !== 'teplarna' && m.k !== 'cajovna' && m.k !== 'stozar') continue;
    if (m.hp <= 0 || m.po || Y.rt.get(m)?.st !== 'jede') continue;
    if (m.k === 'stozar') o.s = 1;
    else {
      const i = Y.rec(m)?.in[0]?.[0];
      if (m.k === 'teplarna') o.t = i;
      else o.c = i as KrVliv['c'];
    }
  }
  if (o.t || o.c || o.s) c.krs = o;
  else delete c.krs;
}
const palivo = (c: City, i?: string) => {
  if (!i) return false;
  if (c.id === S.city) return true;
  const L = skladV(c.id);
  return !L || (c.tok?.[i] || 0) >= 0 || has(L, i) > 0;
};
/** Topí městu teplárna? Pak jsou byty teplé a kamna není třeba přikládat. */
export const topiMesto = (c: City | undefined = cityS()) => !!c?.krs && palivo(c, c.krs.t);
/** Co se dnes v čajovně nalévá. */
export const nalevaSe = (c: City | undefined = cityS()) => (c?.krs && palivo(c, c.krs.c) ? c.krs.c : undefined);
/** O kolik kilometrů dál slyší rádio se stožárem. */
export const STOZAR_KM = 1100;
/** O kolik kilometrů dál rádio slyší: doma stožár naplno, jinde aspoň převádí. */
export const stozarKm = () => (cityS()?.krs?.s ? STOZAR_KM : Object.values(S.cities).some(c => c.krs?.s && maDomov(c)) ? 450 : 0);
/** Kolik lidí v městě má teplý kabát: 0 až 1. */
export const kabatu = (c: City | undefined = cityS()) => {
  return c?.kab ? clamp(c.kab / Math.max(1, zije(c)), 0, 1) : 0;
};
/** V mrazu jde práce oblečeným líp od ruky. */
export const kabatyV = (T: number) => (T < 0 ? 1 + 0.15 * kabatu() : 1);
const NALADA: Record<string, [number, number]> = { caj: [0.28, 1], vino: [0.5, 0.6], bylinky: [0.1, 0.3] };
/** Každý den: kabáty lidem, dobrá nálada od čaje a z tepla. */
export function denKrajove(_G: Hra, N: string[]) {
  denPohlednic(N);
  const zima = obdobi() === 0 || obdobi() === 3;
  for (const c of Object.values(S.cities)) {
    const lidi = zije(c);
    if (!maDomov(c) || !lidi) continue;
    const L = skladV(c.id);
    // přes léto visí na věšáku; na podzim se ukáže, kolik jich dožralo moly
    if (obdobi() === 2) c.vesak = 1;
    else if (c.vesak && zima) {
      delete c.vesak;
      const pryc = Math.min(Math.round((c.kab || 0) / 4), (c.kab || 0) - 1);
      if (pryc > 0) ((c.kab! -= pryc), N.push(`Moli přes léto sežrali ${mn(pryc, 'zimník', 'zimníky', 'zimníků')}`));
    }
    // kdo odešel, odešel v kabátě
    if (c.kab) c.kab = Math.min(c.kab, lidi);
    if (zima && L) {
      const pred = c.kab || 0;
      // po pár za den, každému jeden: na ulici je to vidět, jak přibývají
      for (let n = 0; n < Math.max(2, lidi / 12) && (c.kab || 0) < lidi; n++) {
        const i = ['kabat', 'vatnik'].find(i => volne(L, i) > 0);
        if (!i || !spend([L], i, 1)) break;
        c.kab = (c.kab || 0) + 1;
      }
      if (!pred && c.kab) N.push('Lidé si ze skladu vzali první teplé kabáty. Každému stačí jeden na víc zim');
    }
    // v kontejnerech z přístavu vždycky něco zapadne do rohu
    if (L && c.yard?.m.some(m => m.k === 'prekladiste' && m.hp > 0) && R.ch(0.3)) {
      const i = R.w({ kava: 5, cokolada: 3, kazeta: 2, cigarety: 3, dziny: 1 }),
        n = i === 'dziny' || i === 'kazeta' ? 1 : R.int(1, 3);
      add(L, mk(i, n));
      N.push(`Na dně kontejneru se našlo: ${ITEMS[i].cs.toLowerCase()}${n > 1 ? ` ${n}×` : ''}`);
    }
    const q = NALADA[nalevaSe(c) || ''],
      teplo = zima && topiMesto(c) ? 0.14 : 0,
      kab = zima ? kabatu(c) * 0.12 : 0;
    if (!q && !teplo && !kab) continue;
    for (const x of c.crew) {
      // koho drží pán, kdo je na výpravě nebo na trase, ten doma nesedí
      if (x.vyp) continue;
      x.mood = Math.min(3, x.mood + (q?.[0] || 0) + teplo + kab);
      if (q) x.ver = clamp((x.ver ?? 50) + q[1], 0, 100);
    }
  }
}
// ——— rampa a elektrolýza ———
/** Sonda vyletěla: den se vyjasní a na tři dny dopředu je vidět, co přijde. */
export function sondaLeti(G: Hra) {
  vyjasni(1440);
  S.sonda = dayN() + 3;
  stat('sond');
  G.xp(20);
}
function startSondy(G: Hra, m: Mach) {
  sondaLeti(G);
  G.yv?.sonda(...G.yard.mid(m), m.r);
  audio.sfx('sonda', { vol: 1 });
  G.ui.toast('Sonda letí, nebe se vyjasní', 'radar', 1);
}
interface Den3 {
  /** za kolik dní */ d: number;
  /** nejvyšší a nejnižší teplota */ od: number;
  do: number;
  /** od kolika hodin řádí vánice, −1 = klid */ boure: number;
  /** je to ta velká, co trvá dny */ velka: boolean;
}
/** Předpověď na tři dny, dokud platí poslední sonda. */
export const predpoved = (): Den3[] =>
  (S.sonda || 0) < dayN()
    ? []
    : [1, 2, 3]
        .filter(d => dayN() + d <= S.sonda!)
        .map(d => {
          const t0 = (dayN() + d - 1) * 1440,
            velka = velkaDne(dayN() + d),
            // nejnižší a nejvyšší, jaká ten den opravdu bude, i s tím, co ubere vánice
            T = Array.from({ length: 25 }, (_, h) => tempV(cityS()!, Math.min(t0 + 1439, t0 + h * 60)));
          return { d, od: Math.min(...T), do: Math.max(...T), boure: velka < 0 ? boureCeka(dayN() + d) : velka, velka: velka >= 0 };
        });
/** Co se na dvoře stalo a stojí za řeč. */
/** Signál, který má dát vědět, se rozsvítil. */
export function hlasSignal(G: Hra, s: number) {
  const q = G.yard.y.sig?.[s];
  if (G.sleeping || !q) return;
  audio.sfx('miss', { vol: 0.4 });
  G.ui.toast(`Svítí ${SIGNALY[s].cs}: ${slovyR(q)}`, 'bulb', 0);
}
export function hlasDvora(G: Hra, m: Mach, co: 'lazen' | 'start') {
  if (co === 'start') return startSondy(G, m);
  if (G.sleeping) return;
  audio.sfx('miss', { vol: 0.6 });
  G.ui.toast('Lázeň ztuhla, chyběl proud', 'hlinik', -1);
}

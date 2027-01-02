// Nový domov. Jedno pravidlo: co bylo doma, zůstane doma a je z toho osada se správcem. Nový domov začíná s tím a s těmi,
// které si hráč přivezl, a dá se kdykoliv vrátit zpátky.
import { dorovnejMapu } from './dalsikraj';
import type { Hra } from './base';
import type { City, St } from '../core/state';
import { S, stat, sviti, dayN } from '../core/state';
import { NABIDKA } from '../data/cesta';
import type { Sit } from '../data/situace';
import type { Lozisko } from '../data/vyroba';
import { misto, kMestu, jeMale, hlasMista, jeVlak } from '../data/mista';
import { VYSTAVISTE } from '../data/moskva';
import { bytyPatra, jeDum, obytny } from '../world/domy';
import { naKolejich } from '../world/trat-mesta';
import type { Estate } from '../world/estate';
import type { P2 } from '../world/level';
import { autaTu, naplneno } from './obchod';
import { naTrati } from './koleje';
import { Yard, mistoProRypadlo } from './yard';
import { uklidit } from './mojeulice';
import { propBox } from '../world/props';
import { domov, maDomov, postav } from './svet';
import { staneSeDomovem } from './osady';
import { prepocti, mista, V_MARINGOTCE } from './obyvatele';
import { zVagonu } from './vagon';
import { naVlaku } from './souprava';
import { remesloK } from '../data/remesla';
import { zapis } from './denik';
import { kramDoma } from './kram';

// ——— dá se tam bydlet ———
const BYD = new Map<string, boolean>();
/** Je v tom místě byt nebo domek, kde by se dalo začít? */
export function daSeBydlet(id: string): boolean {
  const c = S.cities[id];
  if (!c || hlasMista(id) || id === VYSTAVISTE) return false;
  // ve městě se bydlet dá vždycky (hlídá to test:slibdomova); stavět kvůli tomu celé město by okno zdrželo
  if (maDomov(c) || !jeMale(id)) return true;
  const k = c.seed + id;
  if (!BYD.has(k)) BYD.set(k, bydliste(postav(c)).length > 0);
  return BYD.get(k)!;
}
const bydliste = (E: Estate) =>
  E.entries.filter(e => E.blds[e.b] && (obytny(E.blds[e.b]) || jeDum(E.blds[e.b])) && bytyPatra(E.blds[e.b], e.sec, 0).length);
/** Hra tak, jak by vypadala v jiném městě: stačí na otázky, kdo tam kde bydlí. Dům se staví dlouho, poslední se pamatuje. */
let jinde: { c: City; seed: number; E: Estate } | null = null;
function odtud(G: Hra, c: City): Hra {
  if (c.id === S.city) return G;
  if (jinde?.c !== c || jinde.seed !== c.seed) jinde = { c, seed: c.seed, E: postav(c) };
  return Object.create(G, { c: { value: c }, city: { value: jinde.E } });
}
/** Prázdný byt, do kterého by se v tom místě dalo opravdu nastěhovat. */
export function bytV(G: Hra, id: string): City['base'] | null {
  const c = S.cities[id];
  if (!c || !daSeBydlet(id)) return null;
  if (maDomov(c)) return c.base;
  const H = odtud(G, c);
  for (const e of bydliste(H.city)) {
    const b = volnyByt(H, e.b, e.sec);
    if (b) return b;
  }
  return null;
}
// ——— bydlet tady ———
/** Proč se domov nedá mít hned tady; '' = jde. Nic se nepoveze, tak stačí být na místě a mít tu zabydlený byt. */
export function tadyNe(G: Hra): string {
  const d = domov();
  if (!d || !S.cities[d]) return 'Nejdřív musíš někde bydlet';
  if (naVlaku()) return 'Nejdřív vystup z vlaku';
  const c = S.cities[S.city];
  if (!c || c.id === d) return 'Tady už bydlíš';
  if (S.uvod) return 'Napřed se zabydli doma';
  if (!daSeBydlet(c.id)) return 'Není tu kde bydlet';
  if (G.rd) return 'Na dvoře se bojuje';
  return maDomov(c) ? '' : 'Nejdřív tu zabydli prázdný byt';
}
const skladM = (c: City) => (c.id === S.city ? S.store : (c.sklad ||= []));
/** Kolik beden v nákladu je; null = opravdu nic. O prázdnu rozhodují věci, a ne objem: jedna puška je třetina bedny. */
export const bedenV = (L: St[]): number | null => (L.some(s => s.n > 0) ? naplneno(L) : null);
/** Co v tom městě už je: lidé z party, obyvatelé, stroje na dvoře a sklad. */
export function maMesto(id: string) {
  const c = S.cities[id];
  return {
    kdo: c?.crew.map(q => q.name.split(' ')[0]) || [],
    lidi: c?.lidi || 0,
    stroju: c?.yard?.m.length || 0,
    beden: c ? bedenV(skladM(c)) : null
  };
}
/** Co všechno by ve starém domově zůstalo. */
export const zustane = () => ({ ...maMesto(domov()), kram: !!S.kram });
/** Co si hráč do nového domova přivezl: kdo přijel s ním a co stojí naložené před domem. Co už v městě je, řekne `maMesto`. */
export const prijelo = () => ({ kdo: S.parta.map(q => q.name.split(' ')[0]), vozy: autaTu().map(a => ({ a, beden: bedenV(a.nak) })) });
/**
 * Domov je odteď tady, hned a zadarmo: s hráčem je jen ten, koho si přivezl. Nic se nestěhuje a nic se neztratí,
 * ze starého domova je osada i s těmi, kdo v něm zůstali.
 */
export function zacniTady(G: Hra): boolean {
  if (tadyNe(G)) return false;
  const n = G.c;
  staneSeDomovem(n);
  const dluhy = kramDoma();
  if (dluhy) G.ui.toast(`Dlužníci v krámu zaplatili: +${dluhy} ₽`, 'coin', 1);
  // první dny je na novém místě klid
  n.klidDo = Math.max(n.klidDo || 0, dayN() + 4);
  G.yard.setZone();
  dorovnejMapu(n);
  prepocti(G);
  G.yv.relight = true;
  stat('stehovani');
  zapis('home', `Nový domov: ${misto(n.id)!.cs}`);
  return true;
}

/** Který byt vybrat: kus rovného dvora pro stroje, haldy na dosah, byty pro lidi a k nádraží kousek. */
export function vyberByt(G: Hra): City['base'] | null {
  const E = G.city,
    L = E.lvl,
    s0: P2 = E.start || [E.w / 2, E.h / 2],
    nad: P2 = E.trat ? (([a, s]: P2) => (E.trat!.svisle ? [s, a] : [a, s]) as P2)([(E.trat.an[0] + E.trat.an[1]) / 2, E.trat.nast[0]]) : s0,
    V: { s: number; b: City['base'] }[] = [];
  for (const e of bydliste(E)) {
    const B = E.blds[e.b],
      pater = Math.min(B.top?.[e.sec] ?? B.floors, 9),
      [ox, oz] = e.out;
    let rovno = 0,
      bytu = 0;
    for (let z = oz - 32; z <= oz + 32; z += 3)
      for (let x = ox - 32; x <= ox + 32; x += 3)
        if (Math.hypot(x - ox, z - oz) < 33 && L.in(x, z) && !L.solid[L.i(x, z)] && !naKolejich(E, x, z)) rovno += 9;
    for (let f = 0; f < pater; f++) bytu += bytyPatra(B, e.sec, f).length;
    const byt = volnyByt(G, e.b, e.sec);
    if (!byt) continue;
    V.push({
      s:
        Math.min(1, rovno / 700) * 30 +
        Math.min(4, new Set(G.haldyU(e.b, e.sec, true).map(h => h.k)).size) * 9 +
        Math.min(1, bytu / 4) * 14 -
        Math.hypot(ox - nad[0], oz - nad[1]) / 9,
      b: byt
    });
  }
  return V.sort((a, b) => b.s - a.s)[0]?.b || null;
}
/** Je byt pořád prázdný? */
const jeVolny = (G: Hra, { b, sec, floor, flat }: City['base']) =>
  !['domovnik', 'lide'].includes(G.occZaklad(b, sec, floor, flat)) && !G.c.adr?.[`${b}/${sec}/${floor}/${flat}`];
/** Kde by se bydlelo: byt, ve kterém hráč stojí, jinak ten, který tu už má, nebo ten s nejlepším dvorem. */
export function novyByt(G: Hra, id: string, byt?: City['base']): City['base'] | null {
  const c = S.cities[id];
  if (!c) return null;
  const H = odtud(G, c);
  if (byt && jeVolny(H, byt)) return byt;
  return (!maDomov(c) && vyberByt(H)) || bytV(G, id);
}
export interface Okolo {
  /** na kolika polích kolem domova jde stavět, i po úklidu */ pole: number;
  /** ložiska, ke kterým dosáhne rypadlo, a kolik jich je */ haldy: [Lozisko, number][];
  /** v kolika domech se dá bydlet */ domu: number;
}
let okolo: { k: string; c: City; o: Okolo }[] = [];
/** Co by bylo kolem domova v bytě `b`: počítá se ze stejné ulice a stejnými pravidly, podle kterých se pak staví. */
export function okoloDomu(G: Hra, id: string, b: City['base']): Okolo {
  const c = S.cities[id],
    moje = Object.keys(c.houses).filter(k => c.houses[k].mine),
    k = [id, c.seed, b.b, b.sec, moje, dayN()].join();
  const bylo = okolo.find(q => q.k === k && q.c === c);
  if (bylo) return bylo.o;
  const H = odtud(G, c),
    E = H.city,
    // dvůr nanečisto: nic na něm nestojí a nic se z něj neuloží
    Y = new Yard({ ...c, base: b, yard: { m: [], b: [], n: 1, wave: 0, made: {} } } as City, E),
    // co se před stavbou uklidí, nepřekáží
    veci = new Set<number>(),
    haldy = new Map<Lozisko, number>();
  if (H === G && G.base0) Y.pevne = G.base0[0];
  for (const p of E.props) {
    if (p.off || !uklidit(p)) continue;
    const q = propBox(p);
    for (let z = q.z; z < q.z + q.h; z++) for (let x = q.x; x < q.x + q.w; x++) veci.add(z * E.w + x);
  }
  let pole = 0;
  for (let z = 1; z < E.h - 1; z++)
    for (let x = 1; x < E.w - 1; x++) if (Y.inZone(x, z) && !Y.why('pas', x, z, 0, undefined, (a, b) => veci.has(b * E.w + a))) pole++;
  // rypadlo smí stát napůl u jednoho vchodu a napůl u druhého: ložisko se posuzuje na celém dvoře, jako když se pak staví
  for (const h of E.heaps) if (mistoProRypadlo(E, h, (x, z) => Y.inZone(x, z))) haldy.set(h.k as Lozisko, (haldy.get(h.k as Lozisko) || 0) + 1);
  const o: Okolo = { pole, haldy: [...haldy].sort((a, b) => b[1] - a[1]), domu: new Set(bydliste(E).map(e => e.b)).size };
  okolo = [{ k, c, o }, ...okolo].slice(0, 8);
  return o;
}
/** Prázdný byt ve vchodě, co nejblíž k zemi, ale ať pod ním ještě někdo může bydlet. */
function volnyByt(G: Hra, b: number, sec: number): City['base'] | null {
  const B = G.city.blds[b],
    p = Math.min(B.top?.[sec] ?? B.floors, 9),
    F = [...Array(p).keys()].sort((x, y) => Math.abs(x - Math.min(2, p - 2)) - Math.abs(y - Math.min(2, p - 2)));
  for (const zly of [false, true])
    for (const f of F)
      for (const n of bytyPatra(B, sec, f)) {
        const o = G.occZaklad(b, sec, f, n);
        if ((o === 'nic' || (zly && o !== 'domovnik' && o !== 'lide')) && !G.c.adr?.[`${b}/${sec}/${f}/${n}`]) return { b, sec, floor: f, flat: n };
      }
  return null;
}

// ——— po stěhování ———
/** Nechá v místě jen tolik maringotek, kolik je jich potřeba. Vrátí, jestli odjela i poslední. */
function srovnejMaringotky(c: City): boolean {
  if (!c.vag) return false;
  const treba = Math.max(0, Math.ceil(((c.lidi || 0) - mista({ ...c, vag: 0 })) / V_MARINGOTCE));
  if (treba >= c.vag) return false;
  c.vag = treba || undefined;
  return !treba;
}
/** Maringotky se vyprazdňují, jak přibývá opravených domů, doma i v osadě. Volá se jednou za den. */
export function denStehovani(N: string[]) {
  for (const c of Object.values(S.cities)) {
    const n = zVagonu(c),
      doma = c.id === domov();
    if (n && doma) N.push(c.vagon!.n ? 'Část lidí z vagonu už bydlí v domě' : 'Vagon je prázdný. Lidé z vlaku už bydlí v domě');
    if (srovnejMaringotky(c) && doma) N.push('Z maringotek se všichni nastěhovali do bytů');
  }
}
/** Kolika strojům na domácím dvoře by to v tom městě šlo líp než teď: kvůli řemeslu, kterým město žije. */
export function zrychli(id: string): number {
  const d = S.cities[domov()];
  return (d?.yard?.m || []).filter(m => m.hp > 0 && remesloK(id, m.k) > remesloK(d.id, m.k) + 1e-6).length;
}
/** Dá se tam bydlet? „jde“ = hráč tam už byl, „napred“ = ať se tam napřed podívá, prázdné = tady se o domově nemluví. */
export function sem(id: string): 'jde' | 'napred' | '' {
  const d = domov();
  if (!d || id === d || S.uvod || hlasMista(id) || id === VYSTAVISTE || jeVlak(id)) return '';
  if (S.cities[id]) return daSeBydlet(id) ? 'jde' : '';
  return jeMale(id) ? '' : 'napred';
}
/** Je to místo pro domov lepší než tohle? Větší město, nádraží, když doma žádné není, nebo řemeslo, které znají lidé tam. */
export function lepsi(id: string): 'dvur' | 'trat' | 'remeslo' | '' {
  const c = S.cities[id],
    d = S.cities[domov()];
  if (!c || !d || id === d.id || jeMale(id) || hlasMista(id)) return '';
  if (jeMale(d.id) || (d.vel || 1) < (c.vel || 1)) return 'dvur';
  if (naTrati(kMestu(id)) && !naTrati(kMestu(d.id))) return 'trat';
  // kvůli dvěma strojům se nestěhuje
  return zrychli(id) >= 3 ? 'remeslo' : '';
}
/** Totéž pár slovy pro kartu na mapě. */
export const procSem = (id: string) => ({ dvur: 'větší město, víc domů', trat: 'leží na trati', remeslo: 'rychlejší dvůr', '': '' })[lepsi(id)];
/** V lepším městě hráči jednou nabídnou, ať se přistěhuje. Vrátí situaci, nebo nic. */
export function nabidka(G: Hra): { s: Sit; k: Record<string, never> } | null {
  const l = lepsi(S.city),
    bylo = (S.nabK ||= []);
  // napřed musí být doma co milovat, a než se sem přijde podruhé, ví už hráč sám
  if (!l || S.uvod || dayN() < 9 || bylo.includes(S.city) || bylo.length >= 3 || !(sviti(kMestu(S.city)) || S.moc.osady[S.city])) return null;
  if (S.nabD && dayN() - S.nabD < 12) return null;
  if (!bytV(G, S.city)) return null;
  bylo.push(S.city);
  S.nabD = dayN();
  const kam = S.city;
  return { s: NABIDKA(l, () => void setTimeout(() => G.ui.novyDomov(kam), 400)), k: {} };
}

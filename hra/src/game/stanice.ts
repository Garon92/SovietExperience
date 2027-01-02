// Stanice stojí na jednom místě: kamna hřejí a ponk slouží jen na patře, kde opravdu jsou. Jinam se dají přestěhovat.
import type { Game } from './game';
import type { City, St } from '../core/state';
import { obrys, type Put } from '../world/interior';
import { obytny } from '../world/domy';
import { S, has, spend, temp, um, volne, kPraci } from '../core/state';
import { STATIONS } from '../data/rules';
import { maRys } from './lide';
import { teploK } from './pravidla';
import { adresa } from './adresa';
import { topiMesto } from './krajove';
import { topiVanice } from './vanice';
import { naVlaku, vlakJa } from './souprava';
import { teploVoze } from './sila-vlaku';
import { drzi } from './dvory';

const vec = (id: string) => STATIONS.find(s => s.id === id)!.prop;
/** Klíč bytu, kde stanice stojí. Starší hry to zapsané nemají, najde se podle nábytku. */
export function kdeStoji(c: City, id: string): string | undefined {
  if (!c.stations[id]) return;
  const L = (c.stan ||= {}),
    p = vec(id),
    b = c.base;
  if (L[id] && c.own.includes(L[id])) return L[id];
  // stanice se do bytu staví nakonec: šicí stroj na konci seznamu je spíš ta moje než ten po babičce
  const K = Object.keys(c.puts)
    .filter(k => c.own.includes(k) && c.puts[k].some(q => q.k === p))
    .sort((a, d) => c.puts[d].findLastIndex(q => q.k === p) - c.puts[a].findLastIndex(q => q.k === p));
  return (L[id] = K[0] || [b.b, b.sec, b.floor, b.flat].join('/'));
}
/** Stupeň stanice, když ji má hráč po ruce: je doma a stojí na stejném patře. Ústřední topení hřeje celý vchod. */
export function tady(G: Game, id: string): number {
  const l = G.c.stations[id] || 0,
    F = G.floor;
  if (!l || !F || !G.isHome()) return 0;
  const [b, s, f] = kdeStoji(G.c, id)!.split('/').map(Number);
  return b === F.b.id && s === F.sec && (f === F.f || (id === 'kamna' && l > 2)) ? l : 0;
}
/** Kolikátý stupeň je na tomhle kusu nábytku vidět. Vylepšuje se jen ta stanice, kterou hráč postavil, ne stejný kus po sousedech. */
export function stupenKusu(c: City, k: string, p: Pick<Put, 'k' | 'x' | 'z'>): number {
  const s = STATIONS.find(s => s.prop === p.k),
    l = (s && c.stations[s.id]) || 0;
  if (l < 2 || kdeStoji(c, s!.id) !== k) return 0;
  const q = c.puts[k]?.findLast(q => q.k === p.k);
  return q && Math.abs(q.x - p.x) < 0.1 && Math.abs(q.z - p.z) < 0.1 ? l : 0;
}
/** Ve kterém bytě daného patra stanice opravdu stojí. Nula = stojí jinde. Ve vlaku patří ke všem vozům. */
export function stojiV(c: City, id: string, b: number, s: number, f: number): number | undefined {
  if (naVlaku()) return;
  const [B, Q, P, n] = (kdeStoji(c, id) || '').split('/').map(Number);
  return B === b && Q === s && P === f ? n : 0;
}
/** Totéž pro patro, na kterém hráč je. */
export const vByte = (G: Game, id: string): number | undefined => (G.floor ? stojiV(G.c, id, G.floor.b.id, G.floor.sec, G.floor.f) : undefined);
/** Kus, který je tou stanicí, když stojí na patře, kde hráč je. Stejný kus po sousedech to není. */
export function kusStanice(G: Game, id: string): Put | undefined {
  const n = vByte(G, id),
    F = G.floor,
    L = F?.puts.filter(p => p.k === vec(id) && (n === undefined || F.rooms[p.room]?.flat === n)) || [],
    q = n && G.c.puts[kdeStoji(G.c, id)!]?.findLast(q => q.k === vec(id));
  return (q && L.find(p => Math.abs(p.x - q.x) < 0.1 && Math.abs(p.z - q.z) < 0.1)) || L[L.length - 1];
}
/** Stojí ta stanice přímo v bytě, kde hráč je? */
export const vTomhle = (G: Game, id: string): boolean => {
  const n = vByte(G, id);
  return n === undefined || (n > 0 && G.room()?.flat === n);
};
export const kdeCs = (G: Game, id: string) => adresa(G, kdeStoji(G.c, id) || '', false);
/** Je tenhle kus nábytku postavená stanice? Ta se nerozebírá, ale stěhuje. */
export function jeStanice(c: City, k: string, b: { kind: any; x: number; z: number; w: number; d: number }): string {
  for (const s of STATIONS) {
    if (s.prop !== b.kind || kdeStoji(c, s.id) !== k) continue;
    const p = (c.puts[k] || []).findLast(q => q.k === s.prop);
    if (p && Math.abs(p.x - b.x - b.w / 2) < 0.1 && Math.abs(p.z - b.z - b.d / 2) < 0.1) return s.id;
  }
  return '';
}
/** Je to stanice s prázdnými zásuvkami? Opravený kus po někom cizím má svoje zásuvky dál, dokud se do nich hráč nepodívá. */
export const prazdnaStanice = (c: City, k: string, b: { kind: any; x: number; z: number; w: number; d: number }): boolean =>
  !!jeStanice(c, k, b) && !c.puts[k]?.findLast(q => q.k === b.kind)?.plny;
/** Pod jakým klíčem jsou zásuvky kusu, který stojí v tomhle bytě. */
export const klicZasuvek = (byt: string, p: Put) => {
  const o = obrys(p);
  return `${byt.split('/').slice(0, 3).join('/')}:${p.k}${o.x},${o.z}`;
};
/** Vezme kus z bytu i s tím, co má v zásuvkách. `plny` = ještě se do nich nikdo nepodíval. */
export function vemKus(c: City, byt: string, i: number): { p: Put; obsah?: St[]; plny?: 1 } {
  const p = c.puts[byt].splice(i, 1)[0],
    id = klicZasuvek(byt, p),
    obsah = c.boxes[id];
  delete c.boxes[id];
  return obsah ? { p, obsah } : { p, plny: p.plny };
}
/** Starší hry: stanice opravená z rozbitého kusu zůstala zapsaná jako rozbitá. */
export function srovnejVybavu(c: City) {
  for (const s of STATIONS) {
    const k = kdeStoji(c, s.id),
      p = k && c.puts[k]?.findLast(q => q.k === s.prop);
    if (p) delete p.broken;
  }
}
/**
 * Co leželo v zásuvkách, které už na patře nejsou: byt se při stěhování zařídil znovu, nebo se odvezla stanice.
 * Jinak by to zůstalo ve hře, ale nedalo se k tomu dostat. Vrátí, co se našlo.
 */
export function bezZasuvek(c: City, patro: string, boxy: { id: string }[]): St[] {
  const o: St[] = [];
  for (const k of Object.keys(c.boxes)) {
    if (!k.startsWith(patro + ':') || !c.boxes[k].length || boxy.some(b => b.id === k)) continue;
    o.push(...c.boxes[k]);
    delete c.boxes[k];
  }
  return o;
}
// ——— kamna ———
/** Kolik minut vydrží jeden kus v kamnech. */
export const HORI: Record<string, number> = { uhli: 240, vorkut: 480, drevo: 150 };
/** Čím se dá topit. Na svěřený náklad se samo nesáhne; `vse` = zatápí hráč sám a nic jiného už nemá. */
export const paliva = (vse = false) =>
  Object.keys(HORI).map(i => {
    const n = has(S.store, i) + has(S.inv, i);
    return [i, vse ? n : Math.max(0, n - drzi(S.store, i) - drzi(S.inv, i))] as [string, number];
  });
/** Zbylo k topení už jen to, co hráč veze na zakázku? */
export const jenZasilka = () => !paliva().some(q => q[1] > 0) && paliva(true).some(q => q[1] > 0);
const priRuce = () => paliva(jenZasilka());
/** Je taková zima, že se vyplatí topit? Ve vlaku se do kamen přikládá, jen když nestačí kotel a topení vagonů. */
export const jeTreba = (G: Game) => {
  const t = temp() + teploK(G);
  return (naVlaku() ? teploVoze(vlakJa(), t, !!S.vlak!.j) : t) < 14;
};
/** Do kterého času kamna hoří. */
export const hori = (G: Game) => (G.c.topi || 0) > S.t;
/** Co se přiloží jako další: uhlí má přednost, když je ho dost, jinak dřevo. */
export const dalsiPal = (P: [string, number][]): [string, number] | undefined => {
  const M = P.filter(x => x[1] > 0);
  return M.find(x => x[0] !== 'drevo' && x[1] >= 10) || M.find(x => x[0] === 'drevo') || M[0];
};
/** Přiloží jeden kus. Otužilec v partě hlídá, aby se zbytečně netopilo. */
function priloz(
  G: Game,
  /** jen odhad: ubírá se z tohohle seznamu, ne z domova */ nanecisto?: [string, number][],
  P0 = nanecisto || paliva()
): number {
  const k = dalsiPal(P0),
    i = k?.[0];
  if (!k || !i) return 0;
  if (nanecisto) k[1]--;
  else spend([S.store, S.inv], i, 1, undefined, jenZasilka() ? undefined : L => kPraci(L, i));
  return HORI[i] * hlidaKamna(G.c) * tahKamen(G.c);
}
/** Lepší kamna drží žár: z téhož uhlí topí od druhého stupně o třetinu déle. */
export const tahKamen = (c: City) => ((c.stations.kamna || 0) > 1 ? 4 / 3 : 1);
/** Hlídat je může jen ten, kdo je doma: z výpravy ani ze zajetí na kamna nikdo nedohlédne. */
export const hlidaKamna = (c: City) => ([...c.crew, ...(c.id === S.city ? S.parta : [])].some(q => !q.vyp && maRys(q, 'otuzily')) ? 2 : 1);
/** Kolik minut vydrží jeden kus právě teď: s tím, kdo kamna hlídá, a s vánicí, která to z nich vytahuje komínem. */
export const vydrzi = (G: Game, i: string) => (HORI[i] * hlidaKamna(G.c) * tahKamen(G.c)) / topiVanice(G.c);
/** Dokud je někdo doma a je zima, přikládá se samo. Volá se, když uplyne čas. */
export function topeni(G: Game, min: number, nanecisto?: [string, number][]) {
  const c = G.c;
  if (!tady(G, 'kamna') || !jeTreba(G) || topiMesto(c)) return;
  let t = Math.max(c.topi || 0, S.t - min);
  for (let i = 0; i < 40 && t < S.t; i++) {
    const d = priloz(G, nanecisto);
    if (!d) break;
    // ve velké vánici to z kamen vytahuje komín
    t += d / topiVanice(c);
  }
  c.topi = t;
}
/** Rozdělá oheň, když nehoří. Vrátí, jestli je na čem vařit a u čeho se ohřát. `nanecisto` = přikládá se jen z vypsaných zásob. */
export function zatop(G: Game, nanecisto?: [string, number][]): boolean {
  if (!tady(G, 'kamna')) return false;
  if (hori(G)) return true;
  const cizi = !nanecisto && jenZasilka(),
    d = priloz(G, nanecisto, nanecisto || priRuce());
  if (cizi && d) G.ui.toast('Topíš nákladem na zakázku', 'fire', -1);
  // jedna dávka vydrží stejně, ať ji přiloží kdokoliv: ve velké vánici to z kamen vytahuje komín
  if (d) G.c.topi = S.t + d / topiVanice(G.c);
  return !!d;
}
/** Co doma hřeje právě teď: kamna podle stupně, nebo radiátor z teplárny. Nula = nic. */
export const hreje = (G: Game) => Math.max(hori(G) ? tady(G, 'kamna') : 0, G.floor && G.isHome() && topiMesto(G.c) ? 3 : 0);
/** Kolik stupňů je díky radiátorům tam, kde hráč zrovna je: v bytě teplo, na schodech se aspoň nemrzne. Nula = netopí se tu. */
export function radiatory(G: Game): number {
  const F = G.floor;
  if (!F || F.f < 0 || naVlaku() || !obytny(F.b)) return 0;
  // teplárna topí v celém městě, vlastní kamna na třetím stupni jen ve svém vchodě
  const [b, s] = (kdeStoji(G.c, 'kamna') || '').split('/').map(Number),
    moje = (G.c.stations.kamna || 0) > 2 && b === F.b.id && s === F.sec && hori(G);
  if (!moje && !topiMesto(G.c)) return 0;
  return G.room()?.flat ? 21 : 16;
}
/** Dá se tu vařit? Buď hoří, nebo je čím zatopit. */
export const jdeTopit = (G: Game, nanecisto?: [string, number][]) =>
  !!tady(G, 'kamna') && (hori(G) || (nanecisto || paliva(true)).some(x => x[1] > 0));
/** Na kolik vaření po sobě vystačí kamna i s tím, co se do nich ještě dá přiložit. Počítá to stejně, jako se pak přikládá. */
export function kolikVareni(G: Game, max: number, min = 20): number {
  if (!tady(G, 'kamna')) return 0;
  const P = priRuce(),
    v = topiVanice(G.c),
    samo = jeTreba(G) && !topiMesto(G.c);
  let h = Math.max(0, (G.c.topi || 0) - S.t),
    n = 0;
  for (; n < max; n++) {
    if (h <= 0) h = priloz(G, P) / v;
    if (h <= 0) break;
    h -= min;
    // když je zima, přiloží se samo, sotva dohoří
    for (let d = 1; samo && h < 0 && d;) h += (d = priloz(G, P)) / v;
  }
  return n;
}
// ——— generátor ———
/** Kolik lahví pálenky dá tolik co kanystr. */
export const LAHVI = 5;
/** Smí generátor pálit i pálenku? Jen kdo to umí a sám to dovolil: jinak by mu přes noc zmizela z police. */
export const lihem = () => !!S.lihem && um('varPalenka');
/** Kolik dní vydrží kanystr. */
export const NADRZ = 4;
/** Nový den: generátor si vezme benzín z toho, co je po ruce (doma i z batohu, na dálku jen ze skladu). Vrátí, jestli běží. */
export function dolej(c: City, z = [S.store, S.inv]): boolean {
  if (!c.stations.generator) return false;
  let b = c.benz ?? 0;
  if (b < 1 && (spend(z, 'kanystr', 1) || (lihem() && spend(z, 'vodka', LAHVI)))) b = NADRZ;
  c.benz = poDni(b);
  return b >= 1;
}
/** Co zbude v nádrži na dnešek: půlka = ještě dojede na to, co v ní je; nula = stojí. */
const poDni = (b: number) => (b < 1 ? 0 : b - 1 || 0.5);
/** Totéž dopředu: o kolik bude proud pomáhat zítra ráno, až se o půlnoci dolije. Nic při tom neubude. */
export function proudRano(c: City, z = [S.store, S.inv]): number {
  const b = c.benz ?? 0;
  return proud({
    ...c,
    benz: poDni(b < 1 && (z.some(l => volne(l, 'kanystr') >= 1) || (lihem() && z.reduce((a, l) => a + volne(l, 'vodka'), 0) >= LAHVI)) ? NADRZ : b)
  });
}
/** O kolik proud pomáhá: 1 = generátor nemám, nebo stojí. */
export const proud = (c: City) => (c.benz === 0 ? 1 : 1 + [0, 0.25, 0.5, 1][c.stations.generator || 0]);

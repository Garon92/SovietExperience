// Zařízení bytu: zvednout kus nábytku, postavit ho jinam, uklidit do komory, vyrobit nový nebo si ho přinést z cizího bytu.
// Kde co stojí, je v City.puts; stanice je v seznamu vždycky poslední svého druhu, viz stanice.ts.
import type { Hra } from './base';
import type { City, St } from '../core/state';
import { S, add, clamp, dayN } from '../core/state';
import { LUXUS } from '../data/bohatstvi';
import { pametKusu, vratZbran, sundejZeSkladu, type Pamet } from './pamet';
import { audio } from '../audio/audio';
import type { Box } from '../world/level';
import { STATIONS } from '../data/rules';
import { PEVNE, STUPNE_UTULNA, UTULNE, cenaKusu } from '../data/nabytek';
import { PROPS, type PropKind } from '../world/props';
import { obrys, type Floor, type Put } from '../world/interior';
import { jeStanice, kdeStoji } from './stanice';
import { maDomov } from './svet';
import { jeLuzko } from './cinnost';
import { SPACI } from './obyvatele';
import { odpracuj, stranou } from './prace';
type G = Hra;
/** Kus uložený v komoře. */
export interface Kus extends Pamet {
  k: string;
  seed: number;
  broken?: boolean;
  /** ještě do něj nikdo nesáhl */ plny?: 1;
}
/** Kus v ruce: odkud je a co je v něm. */
export interface VRuce extends Pamet {
  k: PropKind;
  seed: number;
  on?: boolean;
  broken?: boolean;
  /** stanice, kterou ten kus je */ stan?: string;
  /** kde stál, než ho hráč zvedl */ odkud?: { byt: string; p: Put; i: number; id: string };
  /** ze kterého místa komory je */ komora?: number;
  /** vyrábí se teprve teď */ novy?: boolean;
  /** zbraň, která kvůli tomu opustí batoh nebo sklad */ zbr?: St;
  obsah?: St[];
  plny?: boolean;
}
const KLIC = (b: number, s: number, f: number, n: number) => [b, s, f, n].join('/');
/** Vlastní byty na patře, kde hráč stojí. */
export function mojeByty(G: G): string[] {
  const F = G.floor;
  return F ? F.flats.map(q => KLIC(F.b.id, F.sec, F.f, q.n)).filter(k => G.c.own.includes(k)) : [];
}
/** Stojí hráč ve vlastním bytě, takže má co zařizovat? */
export const jdeZaridit = (G: G) => {
  const F = G.floor;
  return !!F && G.mode !== 'boj' && !G.lock && mojeByty(G).includes(KLIC(F.b.id, F.sec, F.f, G.room()?.flat || 0));
};
const byt = (G: G, p: { room: number }) => {
  const F = G.floor!;
  return KLIC(F.b.id, F.sec, F.f, F.rooms[p.room].flat);
};
/** Seznamy nábytku musí být zapsané, než se s čím hýbe; a u každé stanice, ve kterém je bytě. */
export function priprav(G: G) {
  const F = G.floor!;
  for (const k of mojeByty(G)) G.c.puts[k] ||= F.puts.filter(q => byt(G, q) === k).map(q => ({ ...q }));
  for (const s of STATIONS) kdeStoji(G.c, s.id);
}
const stejny = (a: Put, b: Put) => a.k === b.k && Math.abs(a.x - b.x) < 0.1 && Math.abs(a.z - b.z) < 0.1;
const cislo = (G: G, p: Put) => {
  const o = obrys(p);
  return `${G.lvl.id}:${p.k}${o.x},${o.z}`;
};
export const stanicePutu = (G: G, p: Put) => jeStanice(G.c, byt(G, p), { kind: p.k, ...obrys(p) });
/** Kus nábytku pod paprskem myši: `a` je bod na podlaze, `b` o metr výš. Bere se ten, který je nejblíž k oku. */
export function podMysi(G: G, a: { x: number; z: number }, b: { x: number; z: number }): Put | null {
  const F = G.floor!,
    M = new Set(mojeByty(G));
  let naj: Put | null = null,
    nej = -1;
  for (const p of F.puts) {
    if (PEVNE.has(p.k) || !M.has(byt(G, p))) continue;
    const o = obrys(p),
      h = Math.max(0.05, Math.min(PROPS[p.k].h, 2.3)),
      // u zdi visí jen tenká věc: klikat jde na celou zeď nad jejím místem
      [x1, z1] = [o.x + o.w, o.z + o.d];
    // výška, ve které paprsek kvádrem prochází
    let od = 0,
      po = h;
    for (const [s, d, q, r] of [
      [a.x, b.x - a.x, o.x, x1],
      [a.z, b.z - a.z, o.z, z1]
    ]) {
      if (Math.abs(d) < 1e-6) {
        if (s < q || s > r) po = -1;
        continue;
      }
      const t0 = (q - s) / d,
        t1 = (r - s) / d;
      od = Math.max(od, Math.min(t0, t1));
      po = Math.min(po, Math.max(t0, t1));
    }
    if (po < od) continue;
    // koberec se bere, jen když na něm nic nestojí
    const v = h < 0.15 ? 0 : po;
    if (v > nej) [nej, naj] = [v, p];
  }
  return naj;
}
/** Zvedne kus ze země. */
export function zvedni(G: G, p: Put): VRuce | null {
  const c = G.c,
    k = byt(G, p),
    L = c.puts[k] || [],
    i = L.findIndex(q => stejny(q, p));
  if (i < 0) return null;
  const stan = stanicePutu(G, p) || undefined,
    id = cislo(G, p),
    v: VRuce = { k: p.k, seed: p.seed, on: L[i].on, broken: p.broken, stan, odkud: { byt: k, p: { ...L[i] }, i, id }, ...pametKusu(L[i]) };
  if ((PROPS[p.k] as { box?: string }).box) {
    v.obsah = c.boxes[id];
    // vlastní stanice je prázdná i bez zápisu, jen opravená po někom cizím má zásuvky pořád plné
    v.plny = !c.boxes[id] && (!stan || !!v.odkud!.p.plny);
    delete c.boxes[id];
  }
  L.splice(i, 1);
  c.vruce = v;
  G.rebuild();
  return v;
}
function zapisMisto(c: City, v: VRuce, k: string, p: Put, id: string, i = 0) {
  const L = (c.puts[k] ||= []);
  // stanice je v seznamu poslední svého druhu, obyčejný kus nesmí skončit až za ní
  if (v.stan) {
    L.push(p);
    (c.stan ||= {})[v.stan] = k;
  } else L.splice(i, 0, p);
  if (c.gone) delete c.gone[id];
  if ((PROPS[p.k] as { box?: string }).box) {
    if (v.obsah) c.boxes[id] = v.obsah;
    else if (v.plny) {
      delete c.boxes[id];
      if (v.stan) p.plny = 1;
    } else c.boxes[id] = [];
  }
  delete c.vruce;
}
/** Kolik minut zabere vyrobit nový kus nábytku. Přenést hotový netrvá nic. */
export const VYROBA_KUSU = 20;
/** Kolikátý stupeň má kus v ruce: postavená stanice si svoje vylepšení nese s sebou. */
export const stupenVRuce = (c: City, v: VRuce) => (v.stan && (c.stations[v.stan] || 0) > 1 ? c.stations[v.stan] : 0);
/** Postaví kus z ruky na místo, které už prošlo přes Floor.smi. */
export function poloz(G: G, v: VRuce, x: number, z: number, ry: number): boolean {
  const F = G.floor!,
    d = PROPS[v.k],
    sw = Math.abs(Math.round(Math.sin(ry))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d,
    R = F.room(x, z);
  if (!R) return false;
  if (v.novy) {
    // napřed se to stluče, a teprve hotové to stojí
    if (!odpracuj(G as never, VYROBA_KUSU, stranou([S.store, S.inv], cenaKusu(v.k)))) return false;
  }
  if (v.zbr) {
    if (!sundejZeSkladu(v.zbr)) return false;
    delete v.zbr;
  }
  if (v.komora != null) G.c.komora?.splice(v.komora, 1);
  const p: Put = { k: v.k, x: x + w / 2, z: z + h / 2, ry, seed: v.seed, on: v.on, broken: v.broken, room: R.id, ...pametKusu(v) };
  if (v.vec && !v.odkud) p.den = dayN();
  zapisMisto(G.c, v, KLIC(F.b.id, F.sec, F.f, R.flat), p, cislo(G, p));
  G.rebuild();
  return true;
}
/** Vrátí kus, kde stál. */
export function vratNaMisto(c: City, v: VRuce) {
  if (v.odkud) zapisMisto(c, v, v.odkud.byt, v.odkud.p, v.odkud.id, v.odkud.i);
}
/** Stanice, rádio a svíčka musí někde stát. */
export const doKomoryNe = (v: { k: string; stan?: string }) =>
  v.stan
    ? 'Tohle potřebuješ, musí to někde stát'
    : v.k === 'prijimac'
      ? 'Bez rádia by tu bylo ticho'
      : v.k === 'svicka'
        ? 'Svíčka zůstane v okně'
        : '';
/** Uklidí kus z ruky do komory. Co v něm bylo, jde do skladu. */
export function doKomory(G: G, v: VRuce) {
  if (v.novy || v.komora != null) return;
  for (const s of v.obsah || []) add(S.store, s);
  delete G.c.vruce;
  // zbraň ze zdi patří do skladu, ne mezi nábytek
  if (v.vec) return void vratZbran(v.vec);
  (G.c.komora ||= []).unshift({ k: v.k, seed: v.seed, broken: v.broken, ...(v.plny ? { plny: 1 as const } : {}), ...pametKusu(v) });
}
export const zKomory = (G: G, i: number): VRuce | null => {
  const q = G.c.komora?.[i];
  return q ? { k: q.k as PropKind, seed: q.seed, broken: q.broken, on: q.k !== 'televize', komora: i, plny: !!q.plny, ...pametKusu(q) } : null;
};
/** Televize doma: zapne se, nebo vypne. Bez proudu zůstane tmavá. */
/** Zapne nebo vypne jednu televizi; ostatní na patře se nezmění. */
export function prepniTelevizi(G: G, on: boolean, p: { x: number; z: number; room: number }) {
  if (on && G.floor?.o.bezProudu) return G.ui.toast('Nejde do ní proud', 'tv', -1);
  const F = G.floor!,
    q = G.c.puts[[F.b.id, F.sec, F.f, F.rooms[p.room].flat].join('/')]?.find(q => q.k === 'televize' && Math.hypot(q.x - p.x, q.z - p.z) < 0.1);
  if (!q) return;
  q.zap = on ? 1 : 0;
  audio.sfx(on ? 'light_on' : 'clank', { vol: 0.5 });
  G.rebuild();
  G.save();
}
// ——— útulno ———
/** Body útulna domova: každý druh nábytku se počítá jednou, ať je pestro, a ne plno. */
export function bodyUtulna(c: City): number {
  return bodyZ(doma(c));
}
const doma = (c: City) => c.own.flatMap(k => (c.puts[k] || []).filter(p => !p.broken).map(p => p.k + (p.txt === LUXUS ? '+' : '')));
/** Co by domovu přidal další takový kus. Kus, který už stojí, se počítá s tím, že by zmizel. */
export function pridaUtulna(c: City, k: string, stoji = false, txt?: string): number {
  if (txt === LUXUS) k += '+';
  const P = doma(c),
    i = stoji ? P.indexOf(k) : -1,
    bez = i < 0 ? P : P.filter((_, j) => j !== i);
  return bodyZ([...bez, k]) - bodyZ(bez);
}
function bodyZ(P: string[]): number {
  const dalsi = (k: string) => Math.max(0, P.filter(q => q === k).length - 1);
  // každá další trofej a každý další kout jsou jiné, ty se počítají i navíc
  // drahý kus přidá o bod víc než obyčejný stejného druhu
  const D = new Set(P.map(k => k.replace('+', ''))),
    lux = [...new Set(P)].filter(k => k.endsWith('+') && UTULNE[k.slice(0, -1)]).length;
  return [...D].reduce((a, k) => a + (UTULNE[k] || 0), 0) + lux + Math.min(8, dalsi('trofej')) + Math.min(5, dalsi('koutek'));
}
export const utulno = (c: City): number => STUPNE_UTULNA.filter(([n]) => bodyUtulna(c) >= n).length - 1;
// ——— z cizího bytu domů ———
/** Doma je útulno: ráno se to pozná na hráči. */
export const zUtulna = (G: G) => (G.isHome() ? utulno(G.c) : 0);
/** Kusy na dosah, které jde odnést domů, od toho, který tam přidá nejvíc útulna. Skříň musí být napřed prázdná. */
export function kOdneseni(G: G): Box[] {
  const F = G.floor;
  if (!F || F.o?.zije || G.me.moving || G.isHome() || !maDomov(G.c)) return [];
  const d = (b: Box) => Math.hypot(b.x + b.w / 2 - G.me.px, b.z + b.d / 2 - G.me.pz) - (b.w + b.d - 2) * 0.25,
    moje = mojeByty(G);
  return (
    [...G.lvl.boxes.filter(b => G.opened(b) && G.empty(b)), ...F.nabytek()]
      // co stojí u hráče doma, to si domů neodnáší, ani když na to vidí ze schodů
      .filter(b => !moje.includes(byt(G, { room: b.room! })))
      .filter(b => UTULNE[b.kind as string] && !PEVNE.has(b.kind as string) && G.visRooms.has(b.room!) && d(b) < 1.8)
      .filter(b => !F.puts.find(p => p.k === b.kind && Math.abs(p.x - b.x - b.w / 2) < 0.1 && Math.abs(p.z - b.z - b.d / 2) < 0.1)?.broken)
      .map(b => [b, pridaUtulna(G.c, b.kind as string, false, podobaB(G, b)), d(b)] as const)
      .sort((a, b) => b[1] - a[1] || a[2] - b[2])
      .map(q => q[0])
  );
}
/** Drahý nebo otlučený kus: tahle podoba jde s ním. */
export const podobaB = (G: G, b: Box) =>
  G.floor?.puts.find(p => p.k === b.kind && Math.abs(p.x - b.x - b.w / 2) < 0.1 && Math.abs(p.z - b.z - b.d / 2) < 0.1)?.txt;
export const minutOdnest = (b: Box) => 15 + b.w * b.d * 10;
/** Odnese kus z cizího bytu domů do komory. */
export function odnes(G: G, b: Box) {
  G.act(G.boxTiles(b), true, async () => {
    G.me.face(b.x + (b.w - 1) / 2, b.z + (b.d - 1) / 2);
    G.lock = true;
    G.me.play('search');
    audio.sfx('search');
    const ok = await G.ui.busy(1400, 'Odnáším domů');
    G.lock = false;
    G.me.play('idle');
    if (!ok || G.mode !== 'volno' || mojeByty(G).includes(byt(G, { room: b.room! }))) return;
    const p = G.floor!.puts.find(q => q.k === b.kind && Math.abs(q.x - b.x - b.w / 2) < 0.1 && Math.abs(q.z - b.z - b.d / 2) < 0.1);
    if (!odpracuj(G as never, minutOdnest(b))) return;
    S.nrg = clamp(S.nrg - 3 - b.w * b.d, 0, 100);
    G.calm(G.rule('ticho') ? -10 : -4, 'Stěhuješ jim nábytek', 'presun');
    G.svedek(1.3);
    (G.c.gone ||= {})[b.id] = 1;
    // co na sobě kus nese, to jede s ním a na starém místě po něm nic nezbude
    (G.c.komora ||= []).unshift({ k: b.kind as string, seed: p?.seed || 1, ...(p && pametKusu(p)) });
    if (p?.txt != null) for (const k in G.c.puts) G.c.puts[k] = G.c.puts[k].filter(q => q !== p);
    G.rebuild();
    G.ui.toast(`${b.cs}: doma v komoře. Postavíš klávesou Z`, 'gauc', 1);
    G.ui.hud();
    G.save();
  });
}
// ——— nový domov ———
/** V novém domově nesmí chybět kde spát ani přijímač, bez něj by byl hráč v novém městě hluchý. Teprve potom přijde lampa. */
export function zaridDomov(F: Floor, n: number, c: City) {
  const R = F.rooms.filter(q => q.flat === n && !['koupelna', 'spiz', 'lodzie', 'schody'].includes(q.type)),
    // v čem se dá spát, to má přednost; v kuchyni nebo v předsíni až z nouze
    rada = (T: string[]) =>
      R.slice().sort((a, b) => (T.indexOf(a.type) + 1 || 99) - (T.indexOf(b.type) + 1 || 99) || b.cells.length - a.cells.length),
    ma = (co: (k: string) => boolean) => F.puts.some(p => F.rooms[p.room].flat === n && co(p.k)),
    pred = F.puts;
  if (!ma(jeLuzko))
    F.vmestnej(rada(['loznice', 'pokoj', 'detsky', 'garsonka', 'obyvak', 'svetnice']), 'postel') || F.vmestnej(rada(SPACI), 'lehatko_jurta');
  if (!ma(k => k === 'prijimac')) F.vmestnej(rada(SPACI), 'prijimac', { on: true });
  // co kvůli tomu muselo stranou, počká v komoře
  for (const p of pred) if (!F.puts.includes(p) && !['postel', 'prijimac'].includes(p.k)) (c.komora ||= []).unshift({ k: p.k, seed: p.seed });
  for (const r of rada(SPACI)) if (F.place(r, 'lampa', { on: true })) break;
}
// ——— palandy ———
/** Každý stupeň je jedna opravdová palanda, `navic` se přidají k nim. Co se nevejde, počká v komoře. Vrátí, jestli se v bytě něco změnilo. */
export function dorovnejPalandy(G: G, navic = 0): boolean {
  const c = G.c,
    F = G.floor,
    n = c.stations.palanda || 0;
  if (!F || (n < 2 && !navic)) return false;
  const k = kdeStoji(c, 'palanda')!;
  let je =
      c.own.reduce((a, q) => a + (c.puts[q] || []).filter(p => p.k === 'palanda').length, 0) + (c.komora || []).filter(q => q.k === 'palanda').length,
    zmena = false;
  const cil = Math.max(n, je + navic);
  if (je >= cil || !k.startsWith(`${F.b.id}/${F.sec}/${F.f}/`) || !c.puts[k]) return false;
  const R = F.rooms
    .filter(r => KLIC(F.b.id, F.sec, F.f, r.flat) === k && !['koupelna', 'schody', 'kuchyn', 'predsin'].includes(r.type))
    .sort((a, b) => +(b.type === 'loznice') - +(a.type === 'loznice') || b.cells.length - a.cells.length);
  for (; je < cil; je++) {
    const seed = 100 + (je % 10);
    let p: Put | null = null;
    for (const r of R) if ((p = F.place(r, 'palanda', { walls: 'NW', seed }) || F.place(r, 'palanda', { seed }))) break;
    if (p) {
      c.boxes[cislo(G, p)] = [];
      c.puts[k].unshift({ ...p });
      zmena = true;
    } else (c.komora ||= []).unshift({ k: 'palanda', seed });
  }
  return zmena;
}

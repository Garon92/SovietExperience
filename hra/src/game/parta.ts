// Parťáci v terénu: jdou za hráčem přes dveře, schody i do boje. Kdo padne, stůně doma, nebo už nevstane.
import { maRys, uHrace } from './lide';
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { addStroj } from '../world/stroje';
import type { Game } from './game';
import { Unit } from './units';
import type { P2 } from '../world/level';
import { S, Crew, City, St, mod, um, cesta, clamp, cityS, stat, stranka, dar, it, take, jeZam, hojeniV, dayN } from '../core/state';
import { mn } from '../core/rod';
import { ITEMS } from '../data/items';
import { soucetV } from '../data/vagony';
import { cvic } from './vyvoj';
import { ucniV, naladaV } from './vliv';
import { R } from '../core/rng';
import { podobaParty } from './podoba';
import { domov } from './svet';
import { nadosah } from './druh';
import { kdyVstane } from './domov';
import { sledujDruzinu } from './pamet';
import { volnoJmen } from './obyvatele';
import { zapis } from './denik';
import { poSmrti } from './ukoly';
import { audio } from '../audio/audio';
import { vlastnich } from './dvory';
/** Co na sebe parťák vezme. Zbytek výstroje nosí jen hráč. */
export const NOSI_PARTA = ['zbran', 'hlava', 'telo', 'vesta'];
/** O kolik víc jich smí být díky kasárenským vozům; platí, dokud je hráč má, ať stojí kdekoliv. */
export const mistVeVlaku = (/** tuhle soupravu nepočítat */ bez?: { id: string }) =>
  (S.auta || []).reduce((n: number, a: any) => Math.max(n, a.vrak || a.id === bez?.id ? 0 : soucetV(a.vag, 'parta')), 0);
/** Kolik lidí jde ven s hráčem. */
export const kolikParty = () =>
  1 + (um('velDruhy') ? 1 : 0) + (um('velCeta') ? 4 : 0) + (cesta('nacelnik') ? 1 : 0) + (dar('partak') ? 1 : 0) + mistVeVlaku();
/** Kolik akcí má parťák na tah. */
export const akceDruha = (q: Pick<Crew, 'lvl'>) => 7 + Math.floor(q.lvl / 2) + (um('velCeta') ? 1 : 0);
/** Dál než sem parťák nestřílí, ať zbraň dostřelí kamkoliv. */
export const DOHLED_DRUHA = 14;
/** Kam až s tou zbraní střílí. */
export const dostrelDruha = (d: { rng?: number }) => Math.min(DOHLED_DRUHA, d.rng || 0);
/** Jak dobře trefuje, než se do toho započte soupeř a vzdálenost. */
export const trefaDruha = (q: Crew, dal: boolean) =>
  58 +
  q.lvl * 5 +
  (q.dov?.[dal ? 'str' : 'tez'] || 0) * 0.15 +
  (dal && maRys(q, 'strelec') ? 14 : 0) +
  mod('veleni') * 0.2 +
  // komu je s hráčem dobře, ten se soustředí
  Math.max(0, q.mood || 0) * 2;
/** Co zbrani přidaly samotné úpravy. Jakost a druh zbraně se parťákům počítá jinak, jen na ráně. */
export const zUprav = (s: St | undefined, k: 'hit' | 'crit') => (s?.up?.length ? (it(s)[k] || 0) - (it({ ...s, up: [] })[k] || 0) : 0);
/** Slouží ta úprava i parťákovi? Tlumič, zásobník, bajonet, svítilna ani kapsy mu k ničemu nejsou: náboje má vlastní a nosí hráč. */
export function slouziDruhu(s: St, id: string): boolean {
  const bez = (s.up || []).filter(u => u !== id),
    [a, b] = [it({ ...s, up: bez }), it({ ...s, up: [...bez, id] })],
    ef = (d: typeof a) => ['krvaci', 'omracen', 'lept', 'prurez'].map(k => d.ef?.[k] || 0),
    co = (d: typeof a) => [d.dmg, d.ap, d.arm, d.hit, d.crit, dostrelDruha(d), ef(d)];
  return String(co(a)) !== String(co(b));
}
export const zivoty = (q: Crew) =>
  Math.round((46 + q.lvl * 11 + (q.dov?.tez || 0) * 0.3) * (1 + mod('veleni') / 100) * (maRys(q, 'hrdina') ? 1.25 : 1));
/** Zkušenosti potřebné na další úroveň. */
export const naUroven = (l: number) => 50 + l * l * 35;
/** Stojí na nohou a není pryč. `zran` je čas, do kdy leží, ne ano a ne. */
export const lezi = (q: Crew) => (q.zran || 0) > S.t;
export const zdravy = (q: Crew) => !lezi(q) && !q.vyp;
/** Kde je ten, kdo doma zrovna není. Prázdné = nikde takhle není. */
export const kdePryc = (q: Crew): string =>
  !q.vyp
    ? ''
    : ({ pan: 'je v zajetí', cesta: 'se veze s tebou', trasa: 'řídí vůz na trase', hlidka: 'drží světlo v jiném městě' }[q.vyp] ?? 'je na výpravě');
/** Kolik parťáků je ve městě doopravdy k ruce: kdo je na výpravě, v zajetí nebo leží, ten vlaku ani trati nepomůže. */
export const volniTu = (c?: { crew: Crew[] }) => (c?.crew || []).filter(zdravy).length;
/** Kolik má životů a kolik jich může mít. Kdo stojí ve světě, toho zná svět, ostatní jejich karta. */
export function stavZdravi(G: Game, q: Crew): [number, number] {
  const u = G.druzi.find(x => x.crew === q),
    m = Math.max(1, Math.round(strop(q, u)));
  return [lezi(q) ? 0 : clamp(Math.ceil(u ? u.hp : q.hp || m), 1, m), m];
}
/** Den bez ošetření vrátí tolik z plného zdraví. */
const DEN_HOJENI = 0.4;
/** Kdo odchází potlučený, ten si ránu nese s sebou: na kartě člověka zůstane, jak na tom byl a kdy. */
export function odnesRanu(q: Crew) {
  const k = S.lide?.[q.id];
  if (k) k.rana = q.hp && !lezi(q) && q.hp < zivoty(q) ? [q.hp / zivoty(q), S.t] : undefined;
}
/** S jakým zdravím se vrátí: co se mezitím nezahojilo, to má pořád. Prázdné = je celý. */
export function zbylaRana(q: Crew): number | undefined {
  const r = S.lide?.[q.id]?.rana,
    k = r ? r[0] + ((S.t - r[1]) / 1440) * DEN_HOJENI : 1;
  return k < 1 ? Math.max(1, Math.round(zivoty(q) * k)) : undefined;
}
/** Kolik životů může mít právě teď: povýšení i lepší velení platí hned, ne až s dalším patrem. */
const strop = (q: Crew, u?: Unit) => (u?.docasny ? u.max : zivoty(q));
/** Přidá životy; kdo je celý, nemá na kartě nic. */
export function pridejZdravi(G: Game, q: Crew, k: number) {
  const u = G.druzi.find(x => x.crew === q);
  if (u) {
    u.max = strop(q, u);
    u.hp = clamp(u.hp + k, 1, Math.max(u.hp, u.max));
  }
  const m = zivoty(q),
    h = u ? u.hp : (q.hp || m) + k;
  q.hp = h >= m ? undefined : Math.max(1, h);
}
/** Rány se hojí i jim: ve spánku rychle, za chůze pomalu. Stejně jako hráči. */
export function hojeni(G: Game, min: number, spi: boolean, k = 1) {
  for (const q of S.parta)
    if (!lezi(q) && (q.hp || G.druzi?.some(u => u.crew === q))) pridejZdravi(G, q, (min * (spi ? 0.06 : 0.018) * k * zivoty(q)) / 100);
}
/** O kolik minut za den zkrátí léčení ošetřovna, na které ležící leží. */
export const naLuzku = (c: City) => ((c.stations.lekar || 0) > 2 ? 1e6 : (c.stations.lekar || 0) * 480);
/** Den doma: rány se zacelí, ošetřovna zvedá ležící. Vrátí, kdo zase vstal. */
export function denZdravi(G: Game, c: City): Crew[] {
  const V: Crew[] = [];
  for (const q of c.crew) {
    // ošetřovna pomůže jen tomu, kdo v ní je; jinde se rány hojí samy
    const l = q.vyp ? 0 : c.stations.lekar || 0;
    if (q.hp) pridejZdravi(G, q, zivoty(q) * (DEN_HOJENI + l * 0.3));
    if (!q.zran) continue;
    if (lezi(q)) {
      q.zran -= q.vyp ? 0 : naLuzku(c);
      if (lezi(q)) continue;
      q.hp = undefined;
    }
    // kdo vstal už dřív, ten si nechá, co se mu od té doby stalo: hojí se to jako každá jiná rána
    q.zran = undefined;
    V.push(q);
  }
  return V;
}
/** Kolik uleví jeden lék druhému člověku. */
const ulevi = (i: string) => Math.round((ITEMS[i].hp || 0) * hojeniV());
const LEKY = ['zelenka', 'obvaz', 'penicilin', 'lekarnicka'];
/** Čím se dá ošetřovat, od nejslabšího. Co je zamčené, zůstane; ke svěřenému se sáhne, jen když na dosah není nic vlastního. */
function leky(z: St[][]): { L: St[]; cizi: boolean } {
  const V = z
      .flatMap(l => {
        const v = vlastnich(l);
        return l.filter(s => LEKY.includes(s.i) && !jeZam(s)).map(s => ({ s, moje: v(s) >= 1 }));
      })
      .sort((a, b) => ulevi(a.s.i) - ulevi(b.s.i) || it(a.s).val - it(b.s).val),
    M = V.filter(q => q.moje);
  return { L: (M.length ? M : V).map(q => q.s), cizi: !M.length && V.length > 0 };
}
/** Čím ho ošetřit: nejmenší lék, který ránu pokryje, jinak ten nejsilnější. */
const lekPro = (chybi: number, L: St[]): St | undefined => L.find(s => ulevi(s.i) >= chybi) || L[L.length - 1];
/** Odkud se bere: u sebe, a kde je sklad na dosah, i z něj. V boji není čas pro ně běžet přes dvůr. */
export const kdeLeky = (G: Game) => (G.isHome() || (G.mode !== 'boj' && nadosah(G as any)) ? [S.inv, S.store] : [S.inv]);
/** Co by ošetření udělalo: komu ležícímu ubere hodiny v posteli, komu na nohou přidá životy. Nic, když mu nic není. */
export interface Osetreni {
  s?: St;
  hp: number;
  /** o kolik hodin dřív opravdu vstane, i s ošetřovnou a doktorem */ hod: number;
  /** o kolik hodin se zkrátí léčení */ kratsi: number;
  /** proč by to nepomohlo */ zbyt?: string;
  /** lék patří zákazníkovi a v zásilce bude chybět */ cizi?: boolean;
}
export function osetreni(G: Game, q: Crew): Osetreni | null {
  const [h, m] = stavZdravi(G, q),
    l = lezi(q);
  if (!l && h >= m) return null;
  const { L, cizi } = leky(kdeLeky(G));
  if (!l) {
    const s = lekPro(m - h, L);
    return { s, hp: Math.min(m - h, s ? ulevi(s.i) : 0), hod: 0, kratsi: 0, cizi };
  }
  // ležící: ošetřovna i doktor pomáhají o půlnoci, tak se počítá, kdy opravdu vstane. Bere se nejmenší lék, který ušetří nejvíc
  const bez = kdyVstane(q),
    zbyva = Math.ceil((q.zran! - S.t) / 60);
  let o: Osetreni = { hp: 0, hod: 0, kratsi: 0 };
  for (const s of L) {
    const kratsi = Math.min(zbyva, Math.round(ulevi(s.i) * 0.6)),
      hod = Math.max(0, Math.round((bez - Math.max(S.t, kdyVstane(q, q.zran! - kratsi * 60))) / 60));
    if (!o.s || hod > o.hod) o = { s, hp: 0, hod, kratsi, cizi };
  }
  if (o.s && !o.hod) o.zbyt = bez === dayN() * 1440 ? 'o půlnoci vstane i bez toho' : 'vstane stejně brzy i bez toho';
  return o;
}
/** Ošetří parťáka. Vrátí, co to udělalo, nebo nic. */
export function osetri(G: Game, q: Crew): string {
  const o = osetreni(G, q);
  if (!o?.s || o.zbyt) return '';
  const z = kdeLeky(G).find(L => L.includes(o.s!))!;
  take(z, o.s);
  if (o.kratsi) q.zran! -= o.kratsi * 60;
  else pridejZdravi(G, q, o.hp);
  cvic('lec', 40, 'osetrit' + q.id);
  audio.sfx('heal');
  return o.hod ? (lezi(q) ? `poleží o ${mn(o.hod, 'hodinu', 'hodiny', 'hodin')} míň` : 'je zase na nohou') : `+${o.hp} životů`;
}
/** Odejde od hráče domů, i z cizího města. Kde není kam, zůstane s ním a vrátí ne. */
export function domu(G: Game, q: Crew): boolean {
  const c = S.cities[domov()];
  if (!c || !S.parta.includes(q)) return false;
  for (const u of G.druzi.filter(u => u.crew === q)) pustDruha(G, u);
  S.parta = S.parta.filter(x => x !== q);
  c.crew.push(q);
  cestujeDal(q);
  return true;
}
/** Kdo z party zrovna jede do svého města, ten místo uvolní, ale vystoupí až tam: doma zatím nepracuje ani nejí. */
function cestujeDal(q: Crew) {
  if ((S.vezu || []).some(v => v.id === q.id && v.jede)) q.vyp = 'cesta';
}
/** Jak dlouho zraněný ještě poleží, i s ošetřovnou a doktorem doma. */
export const jakDlouho = (q: Crew) => {
  const d = (kdyVstane(q) - S.t) / 1440;
  return d < 0.4 ? 'pár hodin' : d < 1 ? 'půl dne' : d > 1 && d < 2 ? 'den a půl' : mn(Math.round(d), 'den', 'dny', 'dní');
};
/** Kdo padl, jde se domů vyležet. Kdo domov nemá, belhá se dál s hráčem a nebojuje. Vrátí, jak to s ním bude. */
export function ulehl(G: Game, q: Crew, min: number): string {
  const doma = !!domov();
  q.zran = Math.max(q.zran || 0, S.t + min);
  q.hp = undefined;
  domu(G, q);
  q.hp = undefined;
  const jak = jakDlouho(q);
  return `${q.name.split(' ')[0]} ${doma ? `jde domů, ${jak} poleží` : `se ${jak} jen belhá, bojovat nemůže`}`;
}
let KUL: THREE.BufferGeometry | null = null;
export function druhSem(G: Game, q: Crew, p: P2, kulomet = false): Unit {
  const u = new Unit('d:' + q.id, podobaParty(q), p[0], p[1], G.lvl.y, 'druh');
  u.crew = q;
  u.name = q.name;
  u.max = kulomet ? 70 : zivoty(q);
  u.hp = clamp(q.hp || u.max, 1, u.max);
  u.spd = 3.9;
  u.st = 'klid';
  if (kulomet) {
    for (const c of u.a.root.children) c.visible = false;
    if (!KUL) {
      const g = new GB(9);
      g.at(-0.5, 0, -0.5, g => addStroj(g, 'kulomet', 5, { on: true }), 0);
      KUL = g.build();
    }
    const m = new THREE.Mesh(KUL, wmat({ grunge: 0.6 }));
    m.scale.setScalar(0.72);
    m.castShadow = true;
    u.a.root.add(m);
    (u as any).kulomet = true;
  }
  G.e.scene.add(u.a.root);
  G.units.push(u);
  G.druzi.push(u);
  return u;
}
export function pustDruha(G: Game, u: Unit) {
  if (u.crew) u.crew.hp = Math.max(1, Math.round(u.hp));
  // kdo už k hráči nepatří, ten odchází s tím, co má doopravdy
  if (u.crew && !u.docasny && !uHrace(u.crew.id)) odnesRanu(u.crew);
  G.druzi = G.druzi.filter(x => x !== u);
  G.units = G.units.filter(x => x !== u);
  G.street = G.floor ? G.street.filter(x => x !== u) : G.units;
  u.dispose();
}
/** Kdo už do party nepatří, ten vedle hráče ani nejde, ani za něj nebojuje. Pomocníci na jeden boj zůstanou. */
export function srovnejDruzinu(G: Game) {
  for (const u of [...(G.druzi || [])]) if (u.crew && !u.docasny && !S.parta.includes(u.crew)) pustDruha(G, u);
}
/** Před změnou patra nebo ulice: parta zmizí ze světa a její zdraví se uloží. */
export function druzinaPryc(G: Game) {
  for (const u of [...G.druzi]) pustDruha(G, u);
}
const volno = (G: Game, x: number, z: number): P2 | null => {
  for (let r = 1; r < 6; r++)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const X = x + a,
          Z = z + b;
        if (!G.lvl.free(X, Z) || G.occu(X, Z)) continue;
        const p = G.lvl.mine(() => G.lvl.path([x, z], [X, Z], { shut: true, max: 200 }));
        if (p && p.length <= r + 2) return [X, Z];
      }
  return null;
};
/** Po příchodu: kdo jde s hráčem, stojí hned vedle něj. Raněný jen bez domova, kde by si lehl. */
export function druzinaSem(G: Game) {
  for (const q of S.parta) {
    if (q.vyp || G.druzi?.some(u => u.crew === q)) continue;
    // koho si hráč vzal od práce na dvoře nebo z čajovny, ten vyjde odtamtud a nestojí tam podruhé
    const byl = G.units.find(u => u.crew === q || (u.npc?.hired && u.id === q.id));
    if (byl) {
      G.units = G.units.filter(u => u !== byl);
      if (!G.floor) G.street = G.units;
      byl.dispose();
    }
    const p = byl && G.lvl.free(byl.x, byl.z) ? ([byl.x, byl.z] as P2) : volno(G, G.me.x, G.me.z);
    if (p) druhSem(G, q, p).ry = G.me.ry;
  }
}
/** Mimo boj jdou za hráčem a drží se kousek od něj. */
export function zaMnou(G: Game, u: Unit) {
  const m = G.me,
    d = u.dist(m);
  if ((u as any).kulomet) return;
  // kdo zaostal, doběhne, i když hráč už stojí
  u.run = m.run || (!m.pliz && d > 5);
  u.pliz = m.pliz;
  // raněný nestačí
  u.spd = u.crew && lezi(u.crew) ? 2.4 : u.run ? 6 : m.pliz ? 2.3 : 3.9;
  const cil = m.path.length ? m.path[Math.min(2, m.path.length - 1)] : ([m.x, m.z] as P2);
  if (d > 16 && !u.vis) {
    const p = volno(G, m.x, m.z);
    if (p) u.at(p[0], p[1]);
    return;
  }
  if (d <= 2 + G.druzi.indexOf(u) * 0.6) return;
  // vlastními zábranami projde i ten, kdo jde s hráčem
  const p = G.lvl.mine(() =>
    G.lvl.path([u.x, u.z], cil, {
      near: true,
      shut: true,
      max: 2600,
      busy: (x, z) => G.units.some(o => o !== u && o.st !== 'mrtvy' && !o.path.length && o.x === x && o.z === z)
    })
  );
  if (!p || p.length < 2) return;
  const e = G.floor && G.lvl.doorAt(u.x, u.z, Math.sign(p[0][0] - u.x), Math.sign(p[0][1] - u.z));
  if (e && !e.open && !e.brick) {
    G.floor!.setDoor(e, true);
    G.c.doors[e.id] = 1;
  }
  u.goto(p.slice(0, -1).slice(0, 7));
}
/** Který z lidí hráče to je: jde s ním, pracuje kolem domu, sedí doma, nebo stojí na hlídce. Voják, cizí a odvlečený ne. */
export const mujClovek = (u?: Unit | null): Crew | undefined =>
  !u || u.docasny ? undefined : u.crew || (u.npc?.hired ? [...S.parta, ...cityS().crew].find(q => q.id === u.id || 'h' + q.id === u.id) : undefined);
/** Patří pořád ke hráči: jde s ním, nebo u něj bydlí. */
export const jeMuj = (q: Crew) => S.parta.includes(q) || Object.values(S.cities).some(c => c.crew?.includes(q));
/** Vezme někoho ze základny ven, nebo ho pošle domů. */
export function vem(q: Crew): boolean {
  if (S.parta.includes(q)) {
    const d = S.cities[domov()];
    if (!d) return false;
    S.parta = S.parta.filter(x => x !== q);
    if (!d.crew.includes(q)) d.crew.push(q);
    sledujDruzinu();
    cestujeDal(q);
    return true;
  }
  // kdo mezitím odešel, toho už zpátky nikdo nezavolá
  if (S.parta.length >= kolikParty() || !zdravy(q) || !jeMuj(q)) return false;
  // z vlaku, který stojí doma, se volá na lidi z domu, ne z vagonu
  for (const c of Object.values(S.cities)) if (c.crew?.includes(q)) c.crew = c.crew.filter(x => x !== q);
  S.parta.push(q);
  sledujDruzinu();
  return true;
}
/** Někdo z party už nevstane. */
export function ztrata(G: Game, q: Crew, proc: string) {
  S.parta = S.parta.filter(x => x !== q);
  for (const c of Object.values(S.cities)) c.crew = c.crew.filter(x => x !== q);
  if (S.lide[q.id]) S.lide[q.id].mrtvy = 1;
  poSmrti(q.id);
  for (const x of [...S.parta, ...cityS().crew.filter(q => !q.vyp)]) {
    x.mood -= naladaV();
    if (x.ver != null) x.ver = clamp(x.ver - (proc === 'boj' ? 3 : 1), 0, 100);
  }
  const eq = Object.values(q.eq || {}).filter(Boolean) as any[];
  if (eq.length) G.drop(G.me.x, G.me.z, eq, 'Věci: ' + q.name, true);
  zapis('hrob', q.name + (q.f ? ' už nevstala' : ' už nevstal'));
  stat('ztraty');
  audio.sfx('death', { vol: 0.6 });
  setTimeout(() => G.ui.banner(q.name, q.f ? 'Už nevstala' : 'Už nevstal'), 700);
}
/** Zkušenosti pro partu; s učitelem se učí dvakrát rychleji. */
export function roste(G: Game, L: Crew[], n: number) {
  for (const q of L) {
    q.xp = (q.xp || 0) + n * (S.cls === 'ucitel' ? 2 : 1) * ucniV();
    while (q.lvl < 12 && q.xp >= naUroven(q.lvl)) {
      q.xp -= naUroven(q.lvl);
      q.lvl++;
      const u = G.druzi.find(x => x.crew === q);
      if (u) u.max = strop(q, u);
      G.ui.toast(q.name + (q.f ? ' je lepší: ' : ' je lepší: ') + q.lvl + '. úroveň', 'star', 1);
    }
  }
}
/** Kam s novým parťákem: jde rovnou s hráčem, nebo počká doma. Prázdné = parta je plná a další už jen mezi obyvatele.
 * `za` = kdo mu uvolní místo: kus za kus se vymění vždycky, i když je lidí víc, než kolik jich hráč uživí. */
export function kamNovy(za?: { q: Crew; jak: 'domu' | 'pryc' }): 'doma' | 'parta' | '' {
  if (volnoJmen() < 1 && za?.jak !== 'pryc') return '';
  return S.parta.length < kolikParty() || (za && S.parta.includes(za.q)) ? 'parta' : domov() ? 'doma' : '';
}
/** Odejde z místa po svých a zmizí. Kdo se právě přidal k partě, ten zůstane stát jako parťák. */
export function zmizi(G: Game, u: Unit) {
  const q = u.npc && S.parta.find(x => x.id === u.npc!.c?.id);
  if (q && !G.druzi.some(d => d.crew === q)) {
    G.units = G.units.filter(x => x !== u);
    G.street = G.floor ? G.street.filter(x => x !== u) : G.units;
    u.dispose();
    druhSem(G, q, [u.x, u.z]).face(G.me.x, G.me.z);
    G.sense();
    return;
  }
  u.side = 'npc';
  u.st = 'klid';
  u.foe = undefined;
  u.moving = true;
  let b: P2 | null = null,
    bd = 0;
  for (let i = 0; i < 40; i++) {
    const x = u.x + R.int(-9, 9),
      z = u.z + R.int(-9, 9),
      d = Math.hypot(x - G.me.x, z - G.me.z);
    if (G.lvl.free(x, z) && d > bd) {
      bd = d;
      b = [x, z];
    }
  }
  const p = b && G.lvl.path([u.x, u.z], b, { shut: true, busy: G.occu, max: 1500 });
  u.spd = 4;
  if (p) u.goto(p);
  const kde = G.units;
  setTimeout(() => {
    if (G.units !== kde && G.street !== kde) return;
    G.units = G.units.filter(x => x !== u);
    if (!G.floor) G.street = G.units;
    else G.street = G.street.filter(x => x !== u);
    u.dispose();
  }, 2600);
}
export { stranka };

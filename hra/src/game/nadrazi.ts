// Nádraží: po opravené trati vlaky opravdu přijíždějí. Vlak zahouká, dojede ke kraji nástupiště, vystoupí lidé a po půlhodině zase odjede.
// Odkud a kdy, určuje jízdní řád (koleje.ts) a hodiny hry; kdo se přijde podívat, tomu do hodiny něco přijede vždycky.
import { strana } from '../core/strana';
import type { Game } from './game';
import type { Unit } from './units';
import type { Estate, Trat } from '../world/estate';
import type { P2 } from '../world/level';
import { S, stat, clamp, sviti } from '../core/state';
import { hash, R } from '../core/rng';
import { dLon } from '../data/cities';
import { misto, kMestu } from '../data/mista';
import { audio } from '../audio/audio';
import { Souprava, chystejVlak } from '../world/vlaky';
import { SPD } from './units';
import { makeNpc } from './people';
import { stojici, jizdniRad, jezdiVlaky, naTrati, sousedi, prujezdno } from './koleje';
import { jeZast, stavi } from './zastavky';
import { expresV } from './expres';
/** Místo na trati, u kterého hráč je: město, nebo zastávka mezi městy. */
const uTrati = () => (jeZast(S.city) ? S.city : kMestu(S.city));
import { zapis } from './denik';
import { jeNapeti } from './neklid';
import { ceka, zabran } from './pockej';

const STOJI = 34,
  RYCHLE = 14,
  BRZDI = 1.15,
  ROZJEZD = 0.85,
  /** jak daleko za krajem města vlak vzniká a mizí */ POLE = 58;
interface Dalsi {
  at: number;
  z: string;
  nakl: boolean;
  mimo?: 1;
  /** expres: kam jede, jestli tu staví a kdy odjíždí */ ex?: { kam: string; jen: boolean; odj: number };
}
interface Stanice {
  E: Estate;
  T: Trat;
  s: Souprava | null;
  st: 'nic' | 'prijizdi' | 'stoji' | 'odjizdi' | 'projizdi';
  /** kde má zastavit čelo */ cil: number;
  /** kdy odjede (herní čas) a jak dlouho už stojí doopravdy */ odj: number;
  stal: number;
  /** co přijede příště; mimo = v jízdním řádu není */ dalsi: Dalsi | null;
  /** konečná expresu, který tu je */ ex?: string;
  /** vlak navíc, který právě přijíždí */ mimo: boolean;
  /** kdy má podle tabule odjet ten, co přijíždí */ rad: number;
  /** odkud je ten, co tu je */ z: string;
  /** hráči se tu už něco ukázalo mimo jízdní řád; takový vlak přijede, i když hodiny stojí */ navic: boolean;
  ceka: number;
  klap: number;
  /** kolikrát už který přejezd odzvonil a kdy smí znovu */ cink: Record<number, [n: number, t: number]>;
  /** o záběru na tenhle vlak už se rozhodlo */ videt: boolean;
  /** 1 = zahoukal na hráče, 2 = brzdí */ varoval: number;
  dl: number[];
  lide: { u: Unit; cil: P2 }[];
  uhnul: Set<string>;
}
let N: Stanice | null = null,
  tT = 0;
const nova = (E: Estate, T: Trat): Stanice => ({
  E,
  T,
  s: null,
  st: 'nic',
  cil: 0,
  odj: 0,
  stal: 0,
  dalsi: null,
  mimo: false,
  rad: 0,
  z: '',
  navic: false,
  ceka: 0,
  klap: 0,
  cink: {},
  videt: false,
  varoval: 0,
  dl: [],
  lide: [],
  uhnul: new Set()
});
/** Vlak u nástupiště, když tam nějaký osobní stojí: odkud je a kdy odjede. */
export const uNastupiste = (): { z: string; odj: number } | null => (N?.st === 'stoji' && N.s?.druh === 'osobni' ? { z: N.z, odj: N.odj } : null);
/** Expres u nástupiště: kam jede a kdy odjede. */
export const uExpresu = (): { kam: string; odj: number } | null => (N?.st === 'stoji' && N.ex ? { kam: N.ex, odj: N.odj } : null);
Object.assign(stojici, {
  zeptej: () => uNastupiste()?.z || '',
  kdy: () => (uNastupiste()?.odj || 0) - S.t,
  navic: () => {
    if (!N || jeZast(S.city)) return null;
    if (N.st === 'prijizdi' && N.mimo && !N.ex) return { z: N.z, za: 0, nakl: N.s?.druh !== 'osobni' };
    return N.dalsi?.mimo && !N.dalsi.ex ? { z: N.dalsi.z, za: Math.max(0, N.dalsi.at - S.t), nakl: N.dalsi.nakl } : null;
  }
});
/** Lampy vlaku, který je právě ve městě. Patří k lampám ulice. */
export const lampyVlaku = (E: Estate) => (N?.s && N.E === E ? [...N.s.lampy, ...vystrahy(N)] : []);
/** Přejezdy, ke kterým se vlak blíží nebo přes ně zrovna jede. */
const zavrene = (n: Stanice) => {
  const s = n.s;
  if (!s || n.st === 'stoji' || s.v < 0.3) return [];
  return n.T.pr
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => (q[s.kam > 0 ? 1 : 0] - s.konec) * s.kam > -2 && (q[s.kam > 0 ? 0 : 1] - s.napred) * s.kam < 42);
};
/** Na kříži se střídají dvě červená světla, dokud vlak nepřejede. */
function vystrahy(n: Stanice) {
  const T = n.T,
    k = Math.floor(performance.now() / 480) % 2 ? 0.2 : -0.2;
  return zavrene(n).flatMap(({ q }) =>
    n.E.props
      .filter(p => (p.k as string) === 'kriz_prejezd' && !p.off && (T.svisle ? p.z : p.x) > q[0] - 4 && (T.svisle ? p.z : p.x) < q[1] + 4)
      .map(p => {
        const [c, d] = [Math.cos(p.ry), Math.sin(p.ry)];
        return { x: p.x + k * c + 0.16 * d, y: 2, z: p.z - k * d + 0.16 * c, color: 0xff3a1e, int: 5, dist: 7 };
      })
  );
}
/** Zvuk z místa na trati: čím dál od hráče, tím slabší a víc ze strany. */
function zvuk(G: Game, jm: Parameters<typeof audio.sfx>[0], x: number, z: number, vol: number, R0 = 110, rate = 1) {
  const d = Math.hypot(x - G.me.px, z - G.me.pz),
    v = vol * Math.pow(clamp(1 - d / R0), 1.5) * (G.floor ? 0.35 : 1);
  if (v > 0.015) audio.sfx(jm, { vol: v, pan: clamp(strana(x - G.me.px, z - G.me.pz) / 40, -0.8, 0.8), rate });
}
/** Bod na trati jako místo ve městě. */
const naMape = (T: Trat, a: number, s = T.hl): P2 => (T.svisle ? [s, a] : [a, s]);
const uvolni = (n: Stanice) => {
  for (const i of n.dl) n.E.lvl.solid[i] = 0;
  n.dl = [];
};
function uklid(G: Game) {
  if (!N) return;
  uvolni(N);
  N.s?.dispose();
  if (N.s && (!G.e.oko || G.e.zOci) && !G.e.reziser) G.e.kuzely = [];
  N = null;
  G.outLamps();
}
/** Dlaždice, které stojící vlak zabírá. */
function zaber(n: Stanice) {
  const s = n.s!,
    L = n.E.lvl,
    [a, b] = [Math.min(s.a, s.konec), Math.max(s.a, s.konec)];
  n.dl = [];
  for (let u = Math.floor(a); u <= b; u++)
    for (const q of [-1, 0, 1]) {
      const [x, z] = n.T.svisle ? [Math.floor(n.T.hl + q), u] : [u, Math.floor(n.T.hl + q)];
      if (L.in(x, z) && !L.solid[L.i(x, z)]) {
        L.solid[L.i(x, z)] = 1;
        n.dl.push(L.i(x, z));
      }
    }
}
/** Které dveře vlaku jsou u nástupiště. Když souprava kouká ven, tak ty nejblíž k němu. */
function dvereTu(n: Stanice): number[] {
  const D = n.s!.dvere,
    ven = (a: number) => Math.max(n.T.an[0] - a, 0, a - n.T.an[1]),
    L = D.filter(a => ven(a) < 1);
  return L.length
    ? L
    : D.slice()
        .sort((a, b) => ven(a) - ven(b))
        .slice(0, 1);
}
/** Kdo stál tam, kde teď stojí vlak, ten uhne vedle. */
function uhni(G: Game, n: Stanice) {
  const B = new Set(n.dl);
  for (const u of [G.me, ...G.street]) {
    if (u.st === 'mrtvy' || (u === G.me && G.floor) || !B.has(n.E.lvl.i(u.x, u.z))) continue;
    const v = vedle(n, u);
    if (!v) continue;
    u.path = [];
    u.at(v[0], v[1]);
  }
}
/** Mřížka města se počítala znovu: stojící vlak v ní zase stojí. */
export const usadVlak = (E: Estate) => {
  if (N?.E === E && N.st === 'stoji' && N.s) zaber(N);
};
/** Kde má čelo zastavit, aby vozy stály u nástupiště. */
const zastav = (T: Trat, smer: number, delka: number) => {
  const m = (T.an[0] + T.an[1]) / 2 + (smer * delka) / 2;
  // kde trať končí, tam vlak nepřejede
  return smer > 0 ? (T.ven[1] ? m : Math.min(m, T.a[1] - 1.5)) : T.ven[0] ? m : Math.max(m, T.a[0] + 1.5);
};
/** Kterým směrem přijede: z konce, který míří k tomu městu; když do polí vede jen jeden, tak z něj. */
function odkud(T: Trat, z: string): 1 | -1 {
  if (!(T.ven[0] && T.ven[1])) return T.ven[0] ? 1 : -1;
  const a = misto(uTrati()),
    b = misto(z);
  if (!a || !b) return 1;
  // na plánu města je východ vpravo a jih dole, stejně jako na mapě
  return (T.svisle ? a.lat - b.lat : dLon(a.lon, b.lon)) > 0 ? -1 : 1;
}
const noc = (G: Game) => clamp(Math.max(G.night(), 0.12));
function poslat(G: Game, z: string, nakl: boolean, stojici = false, odj = 0, ex?: Dalsi['ex']) {
  const n = N!,
    T = n.T,
    smer = odkud(T, z);
  n.s?.dispose();
  const s = new Souprava(G.e, T, ex ? 'expres' : nakl ? 'nakladni' : 'osobni', smer, G.city.biome.snow);
  n.ex = ex?.kam;
  n.videt = false;
  n.s = s;
  n.z = z;
  n.stal = 0;
  n.varoval = 0;
  n.cink = {};
  n.uhnul.clear();
  n.cil = zastav(T, smer, s.delka);
  s.do(G.view.root);
  if (stojici) {
    s.a = n.cil;
    n.st = 'stoji';
    n.odj = odj;
    zaber(n);
    uhni(G, n);
  } else {
    s.a = smer > 0 ? T.a[0] - POLE : T.a[1] + POLE;
    s.v = RYCHLE;
    // nákladní projíždí, když má kudy ven
    n.st = (ex ? ex.jen : nakl || !stavi(S.city)) && T.ven[0] && T.ven[1] ? 'projizdi' : 'prijizdi';
    const [x, , q] = s.bod(s.a);
    zvuk(G, ex ? 'expres' : 'houkani', x, q, ex ? 1 : 0.9, ex ? 420 : 340);
  }
  s.tik(0, noc(G), 0);
  G.outLamps();
}
/** Hráč uklidil zátaras, za kterým čekal expres: ten teď projede kolem něj. */
let PUST = '';
export const pustExpres = () => void (PUST = S.city);
/** Co přijede příště. Kdo sem zrovna přišel, tomu se napoprvé něco ukáže brzo, i kdyby jízdní řád chtěl až večer. */
function planuj(n: Stanice) {
  const m = uTrati(),
    q = (jeZast(S.city) ? [] : jizdniRad(m)).find(q => !q.stoji && q.za > 4);
  // expres má přednost: kvůli němu se na nástupiště chodí
  const V = expresV(m),
    x = V.find(x => x.za > 4);
  if (PUST === S.city && V[0]) {
    PUST = '';
    n.navic = true;
    n.ceka = 7;
    return void (n.dalsi = { mimo: 1, at: S.t + 25, z: V[0].z, nakl: false, ex: { kam: V[0].kam, jen: true, odj: S.t + 25 } });
  }
  if (x && x.za < 100 && x.za < (q?.za ?? 1e9) + STOJI)
    n.dalsi = { at: S.t + x.za, z: x.z, nakl: false, ex: { kam: x.kam, jen: x.jen, odj: S.t + x.odj } };
  else if (q && (q.za < 80 || n.navic)) n.dalsi = { at: S.t + q.za, z: q.z, nakl: q.nakl };
  else {
    n.navic = true;
    n.ceka = R.f(9, 22);
    n.dalsi = { mimo: 1, at: S.t + R.f(30, 60), z: R.pick(sousedi(m).filter(v => prujezdno(m, v))), nakl: !!S.stats.vlakPrvni && R.ch(0.35) };
  }
}
/** Jak daleko před čelem jedoucího vlaku kdo na koleji stojí; záporné = už vedle něj nebo pod ním. */
const naKoleji = (n: Stanice, u: { px: number; pz: number }): number | null => {
  const s = n.s!,
    [p, q] = n.T.svisle ? [u.pz, u.px] : [u.px, u.pz];
  if (Math.abs(q - n.T.hl) > 1.75) return null;
  const d = (p - s.napred) * s.kam;
  return d < -s.delka - 0.5 || d > 34 ? null : d;
};
/** Nejbližší volné místo vedle koleje, na té straně, kde kdo stojí. */
function vedle(n: Stanice, u: { px: number; pz: number }): P2 | null {
  const L = n.E.lvl,
    q0 = n.T.svisle ? u.px : u.pz,
    p0 = Math.floor(n.T.svisle ? u.pz : u.px);
  for (const s of q0 < n.T.hl ? [-2, 2] : [2, -2])
    for (const k of [0, 1, -1, 2, -2, 3, -3]) {
      const c = Math.floor(n.T.hl + s),
        [x, z] = n.T.svisle ? [c, p0 + k] : [p0 + k, c];
      if (L.in(x, z) && L.free(x, z)) return [x, z];
    }
  return null;
}
/** Lidé vystoupí a jdou do města, každý jinam. */
function vystup(G: Game, n: Stanice) {
  const L = n.E.lvl,
    kolik = 2 + Math.floor(R() * 2) + (sviti(kMestu(S.city)) ? 1 : 0),
    V = R.shuf(n.E.entries.filter(e => Math.hypot(e.out[0] - G.me.px, e.out[1] - G.me.pz) < 120));
  const D = dvereTu(n);
  for (let i = 0; i < kolik && V.length; i++) {
    const a = D[i % D.length] + Math.floor(i / D.length),
      c = n.T.nast[0] + 0.7,
      [x, z] = (n.T.svisle ? [c, a] : [a, c]).map(Math.floor) as P2;
    if (!L.in(x, z) || !L.free(x, z) || G.street.some(u => u.x === x && u.z === z) || (G.me.x === x && G.me.z === z)) continue;
    const id = `vl${Math.floor(S.t)}:${i}`,
      cil = V[i % V.length].out,
      p = L.path([x, z], cil);
    if (!p) continue;
    const u = G.npc(makeNpc(id, hash(id + S.seed)), [x, z], G.street, 0);
    u.spd = 1.45;
    u.ry = u.tr = n.T.svisle ? Math.PI / 2 : 0;
    n.lide.push({ u, cil });
    // chvilku se rozhlédnou, pak vyrazí
    setTimeout(() => G.street.includes(u) && !u.path.length && u.goto(p), 900 + i * 700);
  }
}
/** Kdo jde domů a uklidí se, až dojde: i ve městě, kde vlaky nejezdí. */
const HOSTE: { u: Unit; cil: P2 }[] = [];
/** Přistěhovaní s ranci na zádech: rozejdou se od místa, kde vystoupili, rovnou domů. */
export function prisli(G: Game, kolik: number, odkud: P2, domu: P2) {
  const E = G.city,
    L = E.lvl,
    n = N?.E === E ? N : null;
  let k = 0;
  for (let i = 0; i < 90 && k < kolik; i++) {
    const s = i * 0.9,
      x = Math.floor(odkud[0] + (n?.T.svisle ? (i % 2) * 1.4 : ((i % 2 ? -1 : 1) * s) / 2)),
      z = Math.floor(odkud[1] + (n && !n.T.svisle ? (i % 2) * 1.4 : ((i % 2 ? -1 : 1) * s) / 2));
    if (!L.in(x, z) || !L.free(x, z) || G.street.some(u => u.x === x && u.z === z) || (G.me.x === x && G.me.z === z)) continue;
    const p = L.path([x, z], domu, { near: true, max: 40000 });
    if (!p) continue;
    const id = `st${Math.floor(S.t)}:${k}`,
      u = G.npc(makeNpc(id, hash(id + S.seed)), [x, z], G.street, 0);
    u.a.setLook({ pack: 'krosna' });
    u.spd = 1.35 + R.f(0, 0.3);
    u.ry = u.tr = Math.atan2(domu[0] - x, domu[1] - z) + R.f(-0.9, 0.9);
    HOSTE.push({ u, cil: domu });
    setTimeout(() => G.street.includes(u) && !u.path.length && u.goto(p.slice()), 2600 + k * 650);
    k++;
  }
}
/** Vyplatí se jednou: po záběru, nebo po načtení, když se hra během něj zavřela. */
function odmena(G: Game) {
  if (!S.stats.vlakXp) return;
  delete S.stats.vlakXp;
  G.xp(60);
}
/** První vlak ve hře: hra na chvíli ustoupí a kamera se k němu otočí. */
function prvni(G: Game, n: Stanice) {
  // první expres je větší událost než první osobní vlak, tak ukáže obojí
  const klic = n.ex ? 'expresPrvni' : 'vlakPrvni';
  if (S.stats[klic]) return;
  stat(klic);
  zapis('train', `${n.ex ? 'První expres' : 'První vlak'}: ${misto(kMestu(S.city))!.cs}`);
  if (G.floor || G.mode !== 'volno' || G.scena || G.lock || G.ui.cur || G.rd || jeNapeti()) {
    G.xp(60);
    return void G.ui.toast(n.ex ? `Projíždí expres. Konečná: ${misto(n.ex)!.cs}` : 'Na nádraží zahoukal první vlak', 'train', 1);
  }
  const [x, , z] = n.s!.bod((n.T.an[0] + n.T.an[1]) / 2),
    E = G.city,
    el = document.createElement('div');
  let t = 0;
  stat('vlakXp');
  // nájezd ani boj na vlak nečekají
  const hlida = setInterval(() => (G.rd || G.mode !== 'volno') && konec(), 250);
  const konec = () => {
    clearInterval(hlida);
    clearTimeout(t);
    removeEventListener('keydown', kl, true);
    el.remove();
    document.body.classList.remove('scena');
    G.lock = false;
    if (G.city === E) G.scena = null;
    // kdo zrovna někam šel, jde dál
    dal();
    // odměna až po chvilce s vlakem: nová úroveň by mu skočila do cesty
    odmena(G);
  };
  function kl(e: Event) {
    e.stopPropagation();
    e.preventDefault();
    konec();
  }
  el.style.cssText = 'position:fixed;inset:0;z-index:61;cursor:pointer';
  el.onpointerdown = kl;
  document.body.append(el);
  addEventListener('keydown', kl, true);
  document.body.classList.add('scena');
  G.lock = true;
  const dal = G.zadrz();
  G.scena = { x, z, ppm: G.basePpm() * 0.8 };
  // ve městě, kde hráč u nádraží nebyl, by viděl jen mlhu
  G.view.reveal(x, z, 26);
  if (n.ex) G.ui.banner('Expres', 'Konečná: ' + misto(n.ex)!.cs);
  else G.ui.banner('První vlak', misto(n.z)!.cs + ' – ' + misto(kMestu(S.city))!.cs);
  t = window.setTimeout(konec, 13000 / SPD.k);
}
/** Volá se každý snímek. */
export function nadrazi(G: Game, dt: number) {
  // hra se zavřela uprostřed záběru: odměna na hráče počkala
  if (S.stats.vlakXp && !G.scena && !G.lock && !G.ui.cur && G.mode === 'volno') odmena(G);
  if (SPD.sim) return;
  const E = G.city;
  if (HOSTE.length) odesli(G, HOSTE);
  if (N && N.E !== E) uklid(G);
  if ((tT -= dt) <= 0) {
    tT = 0.7;
    if (!jezdiVlaky(uTrati())) return;
    if (E.trat && !N) {
      N = nova(E, E.trat);
      const ted = (jeZast(S.city) ? [] : jizdniRad(S.city)).find(q => q.stoji > 5 && !q.nakl);
      const ex = expresV(uTrati()).find(x => !x.za && x.odj > 4);
      if (ex) poslat(G, ex.z, false, true, S.t + ex.odj, { kam: ex.kam, jen: false, odj: S.t + ex.odj });
      else if (ted) poslat(G, ted.z, false, true, S.t + ted.stoji);
      else planuj(N);
    }
    if (N?.dalsi) chystejVlak(N.T, N.dalsi.ex ? 'expres' : N.dalsi.nakl ? 'nakladni' : 'osobni', odkud(N.T, N.dalsi.z));
  }
  const n = N;
  if (!n) return;
  odesli(G, n.lide);
  if (n.st !== 'nic') return jed(G, n, dt);
  // na nástupišti se čeká doopravdy: když hodiny stojí, přijede vlak za pár vteřin.
  // Do ticha před nájezdem a do nájezdu ale nepřijede: počká za městem, až bude po všem
  const klid = G.mode !== 'boj' && !G.scena && !G.rd && !jeNapeti();
  if (
    klid &&
    n.dalsi &&
    n.ceka > 0 &&
    Math.hypot(G.me.px - naMape(n.T, (n.T.an[0] + n.T.an[1]) / 2)[0], G.me.pz - naMape(n.T, (n.T.an[0] + n.T.an[1]) / 2)[1]) < 46 &&
    (n.ceka -= dt) <= 0
  )
    n.dalsi.at = S.t;
  if (klid && n.dalsi && S.t >= n.dalsi.at) {
    const d = n.dalsi;
    n.dalsi = null;
    // mezitím se spalo nebo čekalo: ten vlak už tu byl a je pryč
    if (S.t - d.at > STOJI) planuj(n);
    else {
      n.mimo = !!d.mimo;
      n.rad = d.ex?.odj ?? d.at + STOJI;
      poslat(G, d.z, d.nakl, false, 0, d.ex);
    }
  }
}
/** Kdo je jedoucímu vlaku v cestě: lidé odskočí, před hráčem vlak zahouká a zastaví. Vrátí volnou dráhu. */
function volnaDraha(G: Game, n: Stanice): number {
  const s = n.s!;
  let volno = 1e9;
  for (const u of [G.me, ...G.street]) {
    if (u.st === 'mrtvy' || (u === G.me && G.floor)) continue;
    const d = naKoleji(n, u);
    if (d === null) continue;
    if (d <= 0.6) {
      // skrz jedoucí vůz se neprojde: krok stranou
      const v = s.v > 0.2 && vedle(n, u);
      if (v) {
        u.path = [];
        if (u === G.me) G.goalAct = null;
        u.at(v[0], v[1]);
      }
    } else if (u === G.me) {
      volno = Math.min(volno, d - 3);
      if (d < 26 && n.varoval !== 1) {
        n.varoval = 1;
        zvuk(G, 'houkani', G.me.px, G.me.pz, 0.9, 200, 1.05);
      }
    } else if (!n.uhnul.has(u.id)) {
      n.uhnul.add(u.id);
      const v = vedle(n, u);
      if (v) u.goto(G.city.lvl.path([u.x, u.z], v) || [v]);
    }
  }
  return volno;
}
/** Každý přejezd cinká sám za sebe, když se k němu vlak blíží; ne když už přejel jiný. */
function prejezd(G: Game, n: Stanice, dt: number) {
  for (const { q, i } of zavrene(n)) {
    const c = (n.cink[i] ||= [0, 0]);
    if (c[0] > 1 || (c[1] -= dt) > 0) continue;
    c[1] = 3;
    c[0]++;
    const [x, , z] = n.s!.bod((q[0] + q[1]) / 2);
    zvuk(G, 'prejezd', x, z, 0.6, 70);
  }
}
function jed(G: Game, n: Stanice, dt: number) {
  const s = n.s!,
    e = G.e,
    tma = noc(G),
    [x, , z] = s.bod(s.a - s.smer * 14);
  if (n.st === 'stoji') {
    n.stal += dt;
    // kdo zrovna mluví nebo obchoduje, tomu vlak neujede: vyjede až chvilku potom
    if (zabran(G as any)) n.stal = Math.min(n.stal, 5);
    if ((S.t >= n.odj && n.stal > 12) || n.stal > 150) {
      n.st = 'odjizdi';
      n.varoval = 0;
      n.uhnul.clear();
      // z konečné se couvá zpátky, odkud přijel
      s.zpet = !(s.smer > 0 ? n.T.ven[1] : n.T.ven[0]);
      uvolni(n);
      zvuk(G, 'vlak', x, z, 0.8, 170);
    }
  } else {
    const volno = volnaDraha(G, n),
      zb = n.st === 'prijizdi' ? (n.cil - s.a) * s.smer : 1e9,
      chce = Math.min(
        n.st === 'projizdi' ? (n.ex ? 13 : 9.5) : n.st === 'odjizdi' ? (s.zpet ? 9 : 16) : RYCHLE,
        Math.sqrt(2 * BRZDI * Math.max(0, zb)),
        Math.sqrt(2 * 2.6 * Math.max(0, volno))
      );
    s.v = chce < s.v ? Math.max(chce, s.v - 3.4 * dt) : Math.min(chce, s.v + ROZJEZD * dt);
    s.a += s.kam * s.v * dt;
    // klapot na spojích: čím rychleji, tím hustší
    if ((n.klap -= s.v * dt) <= 0 && s.v > 0.6) {
      n.klap = 6.2;
      zvuk(G, 'koleje', x, z, 0.5, 75, 0.9 + Math.random() * 0.15);
    }
    prejezd(G, n, dt);
    // expres většinou jen projede: i tak stojí za to se ohlédnout
    if (n.ex && n.st === 'projizdi' && !n.videt && Math.abs((n.T.an[0] + n.T.an[1]) / 2 - s.a) < 82) {
      n.videt = true;
      zvuk(G, 'expres', x, z, 0.8, 260);
      prvni(G, n);
    }
    if (n.st === 'prijizdi') {
      if (zb < 78 && !n.videt) {
        n.videt = true;
        if (s.druh !== 'nakladni') prvni(G, n);
      }
      if (zb < 34 && n.varoval < 2) {
        n.varoval = 2;
        zvuk(G, 'brzdy', x, z, 0.7, 120);
      }
      if (zb < 0.12 && s.v < 0.5) {
        s.v = 0;
        n.st = 'stoji';
        n.stal = 0;
        // odjede, kdy slibuje tabule; když ho něco zdrželo, chvíli tu přesto postojí
        n.odj = Math.max(S.t + 12, n.rad);
        zaber(n);
        uhni(G, n);
        zvuk(G, 'steam', x, z, 0.5, 70, 0.8);
        if (s.druh !== 'nakladni') (vystup(G, n), nastup(G, n));
      }
    } else if (s.kam > 0 ? Math.min(s.a, s.konec) > n.T.a[1] + POLE : Math.max(s.a, s.konec) < n.T.a[0] - POLE) {
      s.dispose();
      n.s = null;
      n.st = 'nic';
      if ((!e.oko || e.zOci) && !e.reziser) e.kuzely = [];
      G.outLamps();
      return planuj(n);
    }
  }
  s.tik(dt, tma, n.st === 'stoji' ? 0.45 : 1);
  if ((!e.oko || e.zOci) && !e.reziser) e.kuzely = n.st === 'stoji' || G.floor ? [] : [s.kuzel(tma)];
}
/** Kdo došel ke dveřím, ten zašel dovnitř. Kdo mezitím změnil stranu nebo se přidal k hráči, ten zůstane. */
function odesli(G: Game, L: Stanice['lide']) {
  if (G.floor) return;
  for (const c of L.slice()) {
    const { u, cil } = c;
    if (ceka(u)) continue;
    if (!G.street.includes(u) || u.st === 'mrtvy' || u.crew) L.splice(L.indexOf(c), 1);
    else if (!u.path.length && Math.max(Math.abs(u.x - cil[0]), Math.abs(u.z - cil[1])) < 2) {
      G.street.splice(G.street.indexOf(u), 1);
      u.dispose();
      L.splice(L.indexOf(c), 1);
    }
  }
}
/** Další vlak přijede hned, ne až podle jízdního řádu. Vrátí, jestli je co poslat. */
export function hnedVlak(): boolean {
  if (N?.st !== 'nic' || !N.dalsi) return false;
  N.dalsi.at = S.t;
  return true;
}
/** Hráč právě přijel vlakem: souprava stojí u nástupiště a on vedle ní. Vrátí, kam ho postavit. */
export function vystupTady(G: Game, z: string, expres = false): { p: P2; ry: number } | null {
  const T = G.city.trat;
  if (!T || SPD.sim) return null;
  uklid(G);
  N = nova(G.city, T);
  N.navic = true;
  // odjede, kdy má v jízdním řádu
  const x = expres ? expresV(uTrati()).sort((a, b) => a.za - b.za)[0] : undefined;
  // když se trať mezitím zasypala, jízdní řád je prázdný, ale přijelo se pořád expresem
  const odj = x ? (x.za ? 12 : x.odj) : 14;
  if (expres) poslat(G, z, false, true, S.t + odj, { kam: x?.kam || kMestu(S.city), jen: false, odj: S.t + (x?.odj ?? odj) });
  else poslat(G, z, false, true, S.t + (jizdniRad(uTrati()).find(q => q.stoji && !q.nakl && q.z === z)?.stoji || 14));
  const L = G.city.lvl,
    a = dvereTu(N)[0],
    c = T.nast[0] + 1.6;
  for (let k = 0; k < 24; k++) {
    const p = (T.svisle ? [c, a + (k % 2 ? -k : k)] : [a + (k % 2 ? -k : k), c]).map(Math.floor) as P2;
    if (L.in(...p) && L.free(...p)) return { p, ry: T.svisle ? Math.PI / 2 : 0 };
  }
  return null;
}
/** Kde se vystupuje, tam nikdo nečíhá: vlak, světla a tolik lidí naráz každého odeženou. Kdo patří k sobě, zůstane spolu. */
export function vyklid(G: Game, M: P2[], r: number) {
  const L = G.city.lvl,
    blizko = (x: number, z: number) => M.some(m => Math.hypot(x - m[0], z - m[1]) < r),
    volno = (x: number, z: number, u: Unit) => L.in(x, z) && L.free(x, z) && !blizko(x, z) && !G.street.some(o => o !== u && o.x === x && o.z === z),
    kam = new Map<string, P2>();
  for (const u of G.street) {
    if (u.side !== 'zly' || u.st === 'mrtvy' || u.raid || u.rec || !blizko(u.x, u.z)) continue;
    const tlupa = u.id.replace(/:[^:]*$/, '');
    for (let i = 0; i < 40; i++) {
      const s = kam.get(tlupa),
        a = R.f(0, Math.PI * 2),
        d = s ? R.f(1, 4) : r + R.f(5, 26),
        x = Math.round((s || M[0])[0] + Math.cos(a) * d),
        z = Math.round((s || M[0])[1] + Math.sin(a) * d);
      if (!volno(x, z, u)) continue;
      if (!s) kam.set(tlupa, [x, z]);
      u.path = [];
      u.honi = 0;
      u.at(x, z);
      break;
    }
  }
}
/** Místo vedle odstavné koleje, kde hráč vystoupí z vlastního vlaku nebo drezíny. */
export function uOdstavne(E: Estate): { p: P2; ry: number } | null {
  const T = E.trat;
  if (!T) return null;
  const L = E.lvl,
    m = T.str;
  for (let k = 0; k < 40; k++)
    // mezi kolejemi je před svým vozem vidět, z druhé strany by ho schoval; když tam něco stojí, tak na nástupišti
    for (const c of [T.od + 2.2, T.nast[0] + 1.4]) {
      const a = m + (k % 2 ? -k : k),
        p = (T.svisle ? [c, a] : [a, c]).map(Math.floor) as P2;
      if (L.in(...p) && L.free(...p)) return { p, ry: T.svisle ? 0 : Math.PI / 2 };
    }
  return null;
}
const okoli = (E: Estate, x: number, z: number, r = 2): P2[] => {
  const L: P2[] = [];
  for (let a = -r; a <= r; a++)
    for (let b = -r; b <= r; b++) {
      const p: P2 = [Math.floor(x) + a, Math.floor(z) + b];
      if (E.lvl.in(...p) && E.lvl.free(...p)) L.push(p);
    }
  return L;
};
/** Leží dlaždice na dlažbě nástupiště? Vedle ní už jezdí vlak, nebo roste tráva. */
export const jeNastupiste = (T: Trat, p: P2) => {
  const [a, s] = T.svisle ? [p[1] + 0.5, p[0] + 0.5] : [p[0] + 0.5, p[1] + 0.5];
  return s > T.nast[0] && s < T.nast[1] && a > T.an[0] && a < T.an[1];
};
/** Kde lidé čekají na vlak: volná místa na nástupišti u čekárny. */
export function naNastupisti(E: Estate): P2[] {
  const p = uCekarny(E);
  return p ? okoli(E, p[0], p[1], 6).filter(q => jeNastupiste(E.trat!, q) && (q[0] !== p[0] || q[1] !== p[1])) : [];
}
/** Vlak stojí: kdo na něj čekal, dojde k vagonu a nastoupí. */
function nastup(G: Game, n: Stanice) {
  const D = dvereTu(n),
    L = n.E.lvl,
    c = n.T.nast[0] + 0.7;
  G.street
    .filter(u => u.id.startsWith('ck') && !u.crew && u.st !== 'mrtvy')
    .forEach((u, i) => {
      const a = D[i % D.length],
        cil = (n.T.svisle ? [c, a] : [a, c]).map(Math.floor) as P2,
        p = L.path([u.x, u.z], cil, { near: true });
      if (!p) return;
      G.c.met[u.id] = 1;
      n.lide.push({ u, cil });
      setTimeout(() => G.street.includes(u) && !u.path.length && u.goto(p), 1200 + i * 900);
    });
}
/** Kde se na nádraží stojí: volné místo na nástupišti u čekárny. null = město nádraží nemá. */
export function uCekarny(E: Estate): P2 | null {
  const T = E.trat;
  if (!T || T.holo || jeZast(S.city) || !naTrati(kMestu(S.city))) return null;
  const [x, z] = T.svisle ? [T.nast[1] - 1.4, T.an[0] + 3.5] : [T.an[0] + 3.5, T.nast[1] - 1.4];
  return okoli(E, x, z, 3).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0] || null;
}
/** Co stojí na kartonu ve staré nádražní budově: odbavuje se jinde („tam“), nebo už nikde. '' = tahle budova slouží, jak má. */
export function kartonKasy(E: Estate, b: { kind: string; name?: string }): 'ТАМ' | 'ЗАКРЫТА' | '' {
  if (b.kind !== 'nadrazi' || E.vlastni || jeZast(S.city) || (b.name && !b.name.includes('ВОКЗАЛ'))) return '';
  const M = kMestu(S.city);
  return uCekarny(E) || (S.city !== M && M !== 'moskva' && naTrati(M)) ? 'ТАМ' : 'ЗАКРЫТА';
}
/** Zajíždějí sem vlaky, nebo je trať na všechny strany rozbitá? */
export const zajizdi = () => jezdiVlaky(uTrati());
/** Značky nad nádražím: čekárna s jízdním řádem a stojící vlak. */
export function znackyNadrazi(G: Game, D: (x: number, z: number) => number) {
  const E = G.city,
    T = E.trat,
    o: { k: string; p: [number, number, number]; ic: string; c: string; l: string; f: (r?: boolean) => void }[] = [];
  if (!T || G.floor || !naTrati(uTrati())) return o;
  const zast = jeZast(S.city);
  const na = (a: number, s: number): P2 => (T.svisle ? [s, a] : [a, s]),
    [bx, bz] = na(T.an[0] + 3.5, T.nast[1] - 1.4);
  if (!zast && D(bx, bz) < 20)
    o.push({ k: 'nadr', p: [bx, 4.1, bz], ic: 'train', c: 'p l', l: 'Nádraží', f: r => G.act(okoli(E, bx, bz), false, () => G.ui.nadrazi(), r) });
  if (N?.E === E && (uNastupiste() || uExpresu())) {
    const s = N.s!,
      kde = T.svisle ? G.me.pz : G.me.px,
      // nastupuje se dveřmi, ne lokomotivou: těmi, které má hráč nejblíž
      [x, z] = na(dvereTu(N).sort((a, b) => Math.abs(a - kde) - Math.abs(b - kde))[0], T.nast[0] + 0.8);
    if (D(x, z) < 22)
      o.push({
        k: 'vlak',
        p: [x, 3.2, z],
        ic: 'walk',
        c: 'p l',
        l: uExpresu() ? 'Expres' : 'Nastoupit',
        f: r => G.act(okoli(E, x, z), false, () => (zast ? G.ui.jizdenky() : G.ui.nadrazi(true)), r)
      });
  }
  return o;
}

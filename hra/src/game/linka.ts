// Linka 13: první autobus, který ve městě zase jede. Hráč uklidí cestu, složí vůz a od té doby přijíždí v šest ráno a v šest večer.
// Kudy jede, hledá world/linka.ts; kdo na něj čeká, kdo vystoupí a co se děje, když na něj nastoupí hráč, je tady.
import { strana } from '../core/strana';
import type { Game } from './game';
import type { Hra } from './base';
import type { Unit } from './units';
import type { Estate, Prop } from '../world/estate';
import type { P2 } from '../world/level';
import { S, clamp, it, sviti } from '../core/state';
import type { City } from '../core/state';
import { hash, R, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { Autobus, DVERE_BUSU, chystejBus } from '../world/autobus';
import { jeZastavka, podVozem, pozice, predZast, trasaMesta, trasaU, type Trasa } from '../world/linka';
import { PROPS } from '../world/props';
import { SPD } from './units';
import { makeNpc } from './people';
import { jeNapeti } from './neklid';
import { zabran } from './pockej';
import { zapis } from './denik';
import { dvereU } from './mojeulice';
import { rozpis, zaplatRozpis } from './koleje';
import { uCekarny } from './nadrazi';

/** Kolik lidí musí ve městě bydlet, aby měl autobus koho vozit a kdo by ho řídil. */
export const LIDI_LINKY = 25;
/** Jak dlouho trvá, než se vůz složí a seřídí. */
export const PRACE_LINKY = 240;
const RYCHLE = 9.5,
  /** tolik minut před šestou se lidé schází */ PRED = 30,
  /** tolik minut po šesté se ještě vyplatí vyjet */ PO = 22,
  STOJI = 24;

interface Jizda {
  /** hráč sedí uvnitř: co se stane, až vůz zmizí za městem */ konec: () => void;
}
interface Linka {
  E: Estate;
  T: Trasa | null;
  /** zastávky se změnily, když byl vůz zrovna na cestě: tahle trasa platí od příští jízdy */ dal?: Trasa | null;
  /** v cestě něco stojí a náhradní trasa se už hledala */ hledal?: 1;
  s: Autobus | null;
  st: 'nic' | 'jede' | 'stoji' | 'odjizdi';
  stal: number;
  /** která šestá už je vyřízená */ jelo: number;
  /** lidé na zastávce už pro tuhle šestou přišli */ prisli: number;
  hned: boolean;
  motor: number;
  troubil: number;
  dl: number[];
  lide: { u: Unit; cil: P2; bus?: 1 }[];
  /** kdy komu řekl, ať uhne, a jak dlouho už kvůli lidem stojí */ uhnul: Map<string, number>;
  /** kolik vteřin už jezdí */ cas: number;
  cekal: number;
  cekalNa: number;
  jizda: Jizda | null;
  kuzel: unknown;
}
let N: Linka | null = null,
  tT = 0;

/** Pořadové číslo šesté (ranní i večerní se počítají zvlášť); mění se půl hodiny předem. */
const sesta = () => Math.floor((S.t - 360 + PRED) / 720);
/** Kolik minut je do šesté (záporné) nebo po ní. */
const odSeste = () => ((((S.t - 360 + PRED) % 720) + 720) % 720) - PRED;

/** Vrak autobusu, ze kterého se dá nový vůz složit levněji. Dárek z cest ani kulisa příběhu to není. */
export const vrakBusu = (E: Estate): number => E.props.findIndex(p => (p.k as string) === 'autobus' && !p.off && !p.dar && !p.hl && !p.sl && !p.sta);
/** Z čeho se vůz složí. Kde stojí starý autobus, tam se bere z něj. */
export const cenaLinky = (E: Estate): [string, number][] =>
  vrakBusu(E) >= 0
    ? [
        ['soucastky', 14],
        ['guma', 4],
        ['sklo', 6],
        ['zarovka', 4]
      ]
    : [
        ['soucastky', 24],
        ['ocel', 12],
        ['guma', 8],
        ['sklo', 10],
        ['zarovka', 4]
      ];
/** Zastávka, u které linka staví; když ji někdo odnesl, tak nejbližší jiná, ke které se dá dojet. */
function zastavkaL(c: City, E: Estate): Prop | undefined {
  const z = c.linka?.z;
  return z && E.props.find(p => jeZastavka(p) && Math.hypot(p.x - z[0], p.z - z[1]) < 0.6);
}
/** Staví linka u téhle zastávky? Když k té vybrané cesta zarostla, staví jinde, a platí to, kde opravdu staví. */
export const staviTu = (c: City, p: { x: number; z: number }): boolean => {
  const T = N && N.E.props.includes(p as Prop) ? pristi(N) : null,
    z = c.linka && (T ? T.z : c.linka.z);
  return !!z && Math.hypot(p.x - z[0], p.z - z[1]) < 0.6;
};
/** Kudy pojede příště: o tom mluví zastávky i navigace, i když vůz zrovna dojíždí po staré trase. */
const pristi = (n: Linka) => (n.dal !== undefined ? n.dal : n.T);
/** Zastávka se přestěhovala, otočila, přibyla nebo zmizela: příští autobus i všechny ukazatele se řídí tím, co stojí teď. Jízda navíc z toho není. */
export function zmenaZastavek(G: { c: City; city: Estate; solids?(): void }, odkud?: { x: number; z: number }, kam?: { x: number; z: number }) {
  const l = G.c.linka;
  if (!l) return;
  if (odkud && kam && Math.hypot(odkud.x - l.z[0], odkud.z - l.z[1]) < 0.6) l.z = [kam.x, kam.z];
  if (N?.E !== G.city) return void zapisStav(G as never, trasaL(G.c, G.city));
  prepocti(G as never, N);
}
/** Má linka kudy jet? Dokud nemá, nikoho do města neláká, a hráč se to dozví hned, ne až marným čekáním na zastávce. */
function zapisStav(G: Hra, T: Trasa | null) {
  const l = G.c.linka;
  if (!l) return;
  const jede = !!T && !T.pr.length;
  if (jede === !l.ne) return;
  if (jede) delete l.ne;
  else l.ne = 1;
  G.ui?.toast(jede ? 'Třináctka má zase kudy jet' : 'Třináctka teď nemá kudy jet', 'bus', jede ? 1 : -1);
}
function prepocti(G: Hra, n: Linka) {
  const T = trasaL(G.c, G.city);
  zapisStav(G, T);
  if (n.st !== 'nic') return void (n.dal = T);
  n.T = T;
  delete n.dal;
  delete n.hledal;
  (G as unknown as Partial<Game>).solids?.();
}
function trasaL(c: City, E: Estate): Trasa | null {
  if (!c.linka) return null;
  const p = zastavkaL(c, E),
    // autobus, který zrovna stojí u zastávky, sám sobě nepřekáží
    D = N?.E === E ? N.dl : [];
  for (const i of D) E.lvl.solid[i] = 0;
  const T = (p && trasaU(E, p)) || trasaMesta(E, c.linka.z);
  for (const i of D) E.lvl.solid[i] = 1;
  return T;
}
/** Co v cestě leží a hráč to musí odklidit, lidsky: „2 vraky a kontejner“. */
export function vCeste(E: Estate, T: Trasa): string {
  const n: Record<string, number> = {};
  for (const i of T.pr) n[PROPS[E.props[i].k].cs.toLowerCase()] = (n[PROPS[E.props[i].k].cs.toLowerCase()] || 0) + 1;
  return Object.entries(n)
    .map(([k, v]) => (v > 1 ? `${v}× ${k}` : k))
    .join(', ');
}
/** Patří políčko trase? Neparkuje se na něm. */
export const naTrase = (E: Estate, x: number, z: number): boolean => N?.E === E && !!N.T && policka(N.T, E).has(E.lvl.i(x, z));
const POLE = new WeakMap<Trasa, Set<number>>();
function policka(T: Trasa, E: Estate): Set<number> {
  let o = POLE.get(T);
  if (!o) {
    o = new Set();
    for (let s = T.od - 8; s <= T.do + 8; s += 2) for (const i of podVozem(E, pozice(T, s), 0.4)) o.add(i);
    POLE.set(T, o);
  }
  return o;
}
/** Stojí zastávka trasy pořád na svém místě, stejně natočená? */
const stojiZ = ({ T, E }: Linka) =>
  !!T && E.props.some(p => jeZastavka(p) && Math.hypot(p.x - T.z[0], p.z - T.z[1]) < 0.1 && Math.cos(p.ry - T.z[2]) > 0.9);
/** Je celá trasa volná? */
const volna = (n: Linka) => !!n.T && ![...policka(n.T, n.E)].some(i => n.E.lvl.solid[i] && !n.E.lvl.vozy?.has(i) && !n.dl.includes(i));
/** Proč dnes nejede; prázdné = jede. */
export function procNejede(G: Game): string {
  if (!N || N.E !== G.city || !G.c.linka) return '';
  const T = volna(N) ? N.T : trasaL(G.c, G.city);
  if (!T) return 'Nejede: k žádné zastávce se od silnice nedostane';
  return T.pr.length ? `Nejede, v cestě stojí: ${vCeste(G.city, T)}` : '';
}
/** Jezdí tu autobus? Kdo na něj čeká do šesti, ten se dočká. */
export const jezdiTu = (G: Game) => !!G.c.linka && N?.E === G.city && !procNejede(G);
/** Kde linka opravdu staví. */
export const kdeStavi = (G: { c: City; city: Estate }): P2 | null => {
  const T = G.c.linka ? (N?.E === G.city ? pristi(N) : trasaL(G.c, G.city)) : null;
  return T && [T.z[0], T.z[1]];
};

/** Co ještě chybí, než linka vyjede: prázdné = nic. */
export function chybiLince(c: City, E: Estate, T: Trasa | null): string {
  if (!T) return 'Autobus se sem nedostane';
  if ((c.lidi || 0) < LIDI_LINKY) return `Lidí zatím ${c.lidi || 0} z ${LIDI_LINKY}`;
  if (T.pr.length) return 'Něco stojí v cestě';
  return rozpis(cenaLinky(E)).some(([, n, ma]) => ma < n) ? 'Chybí materiál' : '';
}
/** Linka vyjela: zaplatí se, starý vrak je pryč a první jízda přijede hned. */
export function obnovLinku(G: Hra, p: Prop): boolean {
  const E = G.city,
    T = trasaU(E, p);
  if (!T || chybiLince(G.c, E, T)) return false;
  const v = vrakBusu(E),
    r = makeNpc('ridic13', hash('ridic13' + S.seed + G.c.id));
  zaplatRozpis(cenaLinky(E));
  if (v >= 0) {
    // co ve vraku leželo, to se nesešrotuje s ním
    const L = G.vysyp(E.props[v]);
    if (L.length) G.ui.toast(`Z vraku do skladu: ${L.map(([i, n]) => `${it(i).cs} ${n}×`).join(', ')}`, 'bag', 1);
    G.dropProp(v);
  }
  G.c.linka = { d: Math.floor(S.t / 1440), z: [p.x, p.z], jm: r.name };
  zapis('bus', `Třináctka zase jezdí. Řídí ji ${r.name}`);
  G.xp(Math.round(160 * (1 + S.lvl * 0.1)));
  prelozeno(G);
  return true;
}
/** Linka bude stavět tady. */
export function prelozLinku(G: Hra, p: Prop) {
  if (!G.c.linka) return;
  G.c.linka.z = [p.x, p.z];
  zapisStav(G, trasaL(G.c, G.city));
  prelozeno(G);
}
function prelozeno(G: Hra) {
  uklidL(G);
  N = nova(G.city, trasaL(G.c, G.city));
  N.jelo = N.prisli = sesta();
  N.hned = true;
  // kdo parkoval v cestě, ten přeparkuje
  (G as unknown as Game).solids();
}
const nova = (E: Estate, T: Trasa | null): Linka => ({
  E,
  T,
  s: null,
  st: 'nic',
  stal: 0,
  jelo: -1,
  prisli: -1,
  hned: false,
  motor: 0,
  troubil: 0,
  dl: [],
  lide: [],
  uhnul: new Map(),
  cas: 0,
  cekal: 0,
  cekalNa: 0,
  jizda: null,
  kuzel: null
});
const uvolni = (n: Linka) => {
  for (const i of n.dl) n.E.lvl.solid[i] = 0;
  n.dl = [];
};
function uklidL(G: { e: Game['e']; outLamps(): void }) {
  if (!N) return;
  uvolni(N);
  N.s?.dispose();
  if (N.kuzel) G.e.kuzely = G.e.kuzely.filter(k => k !== N!.kuzel);
  N = null;
  G.outLamps();
}
export const lampyLinky = (E: Estate) => (N?.s && N.E === E ? N.s.lampy : []);
/** Mřížka města se počítala znovu: stojící autobus v ní zase stojí. */
export const usadBus = (E: Estate) => {
  if (N?.E === E && N.st === 'stoji' && N.s) zaber(N);
};
function zaber(n: Linka) {
  const L = n.E.lvl;
  n.dl = podVozem(n.E, n.s!).filter(i => !L.solid[i]);
  for (const i of n.dl) L.solid[i] = 1;
}
function zvuk(G: Game, jm: Parameters<typeof audio.sfx>[0], x: number, z: number, vol: number, R0 = 60, rate = 1) {
  const d = Math.hypot(x - G.me.px, z - G.me.pz),
    v = vol * Math.pow(clamp(1 - d / R0), 1.5) * (G.floor ? 0.35 : 1);
  if (v > 0.015) audio.sfx(jm, { vol: v, pan: clamp(strana(x - G.me.px, z - G.me.pz) / 40, -0.8, 0.8), rate });
}
const noc = (G: Game) => clamp(Math.max(G.night(), 0.1));
/** Autobus u zastávky, do kterého se dá nastoupit: kde má dveře. */
export function uZastavky(G: Game): [number, number, number] | null {
  return N?.st === 'stoji' && N.E === G.city && N.s && !N.jizda && !G.floor ? N.s.bod(DVERE_BUSU[0], 2.9, 1.5) : null;
}
/** Volná políčka před dveřmi. */
export function predDvermi(G: Game): P2[] {
  if (!N?.s) return [];
  const L = N.E.lvl,
    o: P2[] = [];
  for (const a of DVERE_BUSU)
    for (const n of [1.9, 2.7])
      for (const k of [0, 1, -1]) {
        const [x, , z] = N.s.bod(a + k, 0, n),
          p: P2 = [Math.floor(x), Math.floor(z)];
        if (L.in(...p) && L.free(...p) && !o.some(q => q[0] === p[0] && q[1] === p[1])) o.push(p);
      }
  return o;
}
const obsazeno = (G: Game, x: number, z: number) => (G.me.x === x && G.me.z === z) || G.street.some(u => u.st !== 'mrtvy' && u.x === x && u.z === z);
/** Před šestou se na zastávce sejdou lidé, kteří pojedou. */
function cekajici(G: Game, n: Linka) {
  const c = G.c,
    L = n.E.lvl,
    T = n.T!,
    [nx, nz] = predZast({ ry: T.z[2] }),
    r = rng(hash('bus' + sesta() + S.seed)),
    M: P2[] = [];
  for (let a = -4; a <= 4; a++)
    for (const k of [1, 2]) {
      const p: P2 = [Math.floor(T.z[0] + nx * k - nz * a), Math.floor(T.z[1] + nz * k + nx * a)];
      if (L.in(...p) && L.free(...p) && !policka(T, n.E).has(L.i(...p)) && !obsazeno(G, ...p)) M.push(p);
    }
  const kolik = Math.min(1 + Math.floor(r.f(0, 3)) + ((c.lidi || 0) > 60 ? 1 : 0), M.length);
  r.shuf(M)
    .slice(0, kolik)
    .forEach((p, i) => {
      const id = `bz${sesta()}:${i}`;
      if (c.met[id] || c.dead[id] || G.street.some(u => u.id === id)) return;
      const u = G.npc(makeNpc(id, hash(id + S.seed)), p, G.street, 0);
      u.ry = u.tr = Math.atan2(nx, nz) + r.f(-0.5, 0.5);
      n.lide.push({ u, cil: p, bus: 1 });
    });
}
/** Dveře se otevřou: kdo čekal, nastoupí, a kdo přijel, jde domů. */
function vymena(G: Game, n: Linka) {
  const L = n.E.lvl,
    D = predDvermi(G),
    dom = R.shuf(n.E.entries.filter(e => Math.hypot(e.out[0] - G.me.px, e.out[1] - G.me.pz) < 120));
  if (!D.length) return;
  n.lide.forEach((c, i) => {
    if (!c.bus || !G.street.includes(c.u) || c.u.crew || c.u.st === 'mrtvy') return;
    c.cil = D[i % D.length];
    const p = L.path([c.u.x, c.u.z], c.cil, { near: true });
    setTimeout(() => G.street.includes(c.u) && !c.u.path.length && p && c.u.goto(p), 700 + i * 800);
  });
  const kolik = 1 + Math.floor(R() * 2) + (sviti(S.city) ? 1 : 0);
  for (let i = 0; i < kolik && dom.length; i++) {
    const od = D.find(p => !obsazeno(G, ...p)),
      cil = dom[i % dom.length].out,
      p = od && L.path(od, cil);
    if (!p) continue;
    const id = `bv${Math.floor(S.t)}:${i}`,
      u = G.npc(makeNpc(id, hash(id + S.seed)), od, G.street, 0);
    u.spd = 1.4;
    u.ry = u.tr = (n.s!.ry || 0) + Math.PI;
    n.lide.push({ u, cil });
    setTimeout(() => G.street.includes(u) && !u.path.length && u.goto(p), 1000 + i * 700);
  }
}
/** Kdo došel, kam šel, ten zajde dovnitř: do domu, nebo do autobusu. */
function odesli(G: Game, n: Linka) {
  if (G.floor) return;
  for (const c of n.lide.slice()) {
    const { u, cil } = c;
    if (!G.street.includes(u) || u.st === 'mrtvy' || u.crew) n.lide.splice(n.lide.indexOf(c), 1);
    else if (
      c.bus
        ? n.st === 'stoji' && !u.path.length && Math.max(Math.abs(u.x - cil[0]), Math.abs(u.z - cil[1])) < 2 && n.stal > 1
        : !u.path.length && Math.max(Math.abs(u.x - cil[0]), Math.abs(u.z - cil[1])) < 2
    ) {
      if (c.bus) G.c.met[u.id] = 1;
      G.street.splice(G.street.indexOf(u), 1);
      u.dispose();
      n.lide.splice(n.lide.indexOf(c), 1);
    }
  }
}
/** Kde na čáře před vozem kdo stojí; záporné = je u něj nebo pod ním. */
function predVozem(n: Linka, u: { px: number; pz: number }, r = 1.75): number | null {
  const s = n.s!,
    [c, q] = [Math.cos(s.ry), -Math.sin(s.ry)],
    [dx, dz] = [u.px - s.x, u.pz - s.z],
    a = dx * c + dz * q,
    v = -dx * q + dz * c;
  if (Math.abs(a) < 5.2 && Math.abs(v) < r) return -1;
  for (let i = Math.ceil(s.predek); i < Math.min(s.T.b.length, s.predek + 56); i += 2)
    if (Math.hypot(s.T.b[i][0] - u.px, s.T.b[i][1] - u.pz) < r) return (i - s.predek) / 2;
  return null;
}
function vedle(n: Linka, u: { px: number; pz: number; x: number; z: number }): P2 | null {
  const L = n.E.lvl,
    X = policka(n.T!, n.E),
    // dost daleko od čáry, po které jede střed vozu
    stranou = (p: P2) => !n.T!.b.some(q => Math.abs(q[0] - p[0] - 0.5) < 1.8 && Math.hypot(q[0] - p[0] - 0.5, q[1] - p[1] - 0.5) < 1.8);
  let nej: P2 | null = null,
    nd = 1e9;
  for (let a = -5; a <= 5; a++)
    for (let b = -5; b <= 5; b++) {
      const p: P2 = [u.x + a, u.z + b],
        d = Math.hypot(a, b);
      if (d < nd && L.in(...p) && L.free(...p) && !X.has(L.i(...p)) && stranou(p)) ((nej = p), (nd = d));
    }
  return nej;
}
function volnaDraha(G: Game, n: Linka, dt: number): number {
  let volno = 1e9,
    lide = false;
  for (const u of [G.me, ...G.street, ...G.druzi]) {
    if (u.st === 'mrtvy' || (u === G.me && (G.floor || n.jizda))) continue;
    // kdo stojí na kraji chodníku, ten v cestě není
    const d = predVozem(n, u, u === G.me ? 1.45 : 1.6);
    if (d === null) continue;
    if (d < 0) {
      const v = n.s!.v > 0.2 && vedle(n, u);
      if (v) {
        u.path = [];
        if (u === G.me) G.goalAct = null;
        u.at(v[0], v[1]);
      }
    } else if (u === G.me) {
      // hráči se zatroubí, a když stojí dál, obejde ho řidič tím, že ho pošle na chodník: linka se o nikoho nezasekne
      if (d < 4) n.cekalNa += dt;
      if (n.cekalNa > 3.5 || (G.lock && d < 9)) {
        const v = vedle(n, u);
        n.cekalNa = 0;
        if (v) {
          G.goalAct = null;
          if (G.lock) ((u.path = []), u.at(v[0], v[1]));
          else u.goto(G.city.lvl.path([u.x, u.z], v) || [v]);
        }
      }
      volno = Math.min(volno, d - 2);
      if (d < 18 && n.troubil <= 0) {
        n.troubil = 6;
        zvuk(G, 'houkani', n.s!.x, n.s!.z, 0.35, 90, 1.9);
      }
    } else {
      // lidé odskočí včas; na koho volání nestačí, na toho se chvilku počká a pak ho řidič odstrčí stranou
      if (n.cekal < 2.5) volno = Math.min(volno, d - 1.5);
      lide ||= d < 4;
      if (n.cas - (n.uhnul.get(u.id) ?? -9) > 1.8) {
        n.uhnul.set(u.id, n.cas);
        const v = vedle(n, u);
        if (v) u.goto(G.city.lvl.path([u.x, u.z], v) || [v]);
      }
    }
  }
  n.cekal = lide ? n.cekal + dt : Math.max(0, n.cekal - dt * 0.5);
  return volno;
}
function vyjed(G: Game, n: Linka) {
  n.s?.dispose();
  n.s = new Autobus(n.T!, G.city.biome.snow);
  n.s.s = n.T!.od - 24;
  n.s.v = RYCHLE * 0.8;
  n.st = 'jede';
  n.stal = 0;
  n.uhnul.clear();
  n.s.do(G.view.root);
  n.s.tik(0, noc(G));
  G.outLamps();
}
function jed(G: Game, n: Linka, dt: number) {
  const s = n.s!,
    T = n.T!,
    e = G.e,
    tma = noc(G);
  n.cas += dt;
  n.troubil -= dt;
  if (n.st === 'stoji') {
    n.stal += dt;
    if (zabran(G as any) || G.ui.cur === 'linka') n.stal = Math.min(n.stal, 6);
    if (n.stal > STOJI || n.jizda) {
      n.st = 'odjizdi';
      n.uhnul.clear();
      uvolni(n);
      zvuk(G, 'steam', s.x, s.z, 0.25, 40, 1.5);
    }
  } else {
    const zb = n.st === 'jede' ? (T.stoj - s.s) / 2 : 1e9,
      // do zatáčky se přibrzdí podle toho, jak moc se čára před vozem láme
      q = pozice(T, s.s + 12),
      lom = Math.abs(Math.atan2(Math.sin(q.ry - s.ry), Math.cos(q.ry - s.ry))),
      chce = Math.min(
        RYCHLE * clamp(1 - lom * 1.1, 0.42, 1),
        Math.sqrt(2 * 1.5 * Math.max(0, zb)),
        Math.sqrt(2 * 3.4 * Math.max(0, volnaDraha(G, n, dt)))
      );
    s.v = chce < s.v ? Math.max(chce, s.v - 4.2 * dt) : Math.min(chce, s.v + 1.25 * dt);
    if (n.st === 'jede' && zb < 9 && zb > 0 && n.stal === 0) {
      n.stal = 0.01;
      zvuk(G, 'brzdy', s.x, s.z, 0.25, 50, 1.5);
    }
    if (n.st === 'jede' && zb < 0.1) {
      s.v = 0;
      n.st = 'stoji';
      n.stal = 0;
      zaber(n);
      for (const u of [G.me, ...G.street]) {
        if (u.st === 'mrtvy' || (u === G.me && G.floor) || !n.dl.includes(n.E.lvl.i(u.x, u.z))) continue;
        const v = vedle(n, u);
        if (v) ((u.path = []), u.at(v[0], v[1]));
      }
      zvuk(G, 'steam', s.x, s.z, 0.35, 45, 1.3);
      if (!n.jizda) vymena(G, n);
    } else if (n.st === 'odjizdi' && s.s >= T.b.length - 2) {
      s.dispose();
      n.s = null;
      n.st = 'nic';
      if (n.kuzel) e.kuzely = e.kuzely.filter(k => k !== n.kuzel);
      n.kuzel = null;
      G.outLamps();
      n.jizda?.konec();
      return;
    }
  }
  if ((n.motor -= dt) <= 0) {
    n.motor = 1.5;
    zvuk(G, 'motor', s.x, s.z, n.st === 'stoji' ? 0.16 : 0.34, 62, 0.62 + 0.03 * s.v);
  }
  s.tik(dt, tma);
  if (n.jizda && G.scena) Object.assign(G.scena, { x: s.x, z: s.z });
  if ((!e.oko || e.zOci) && !e.reziser) {
    const k = n.st === 'stoji' || G.floor ? null : s.kuzel(tma);
    e.kuzely = [...e.kuzely.filter(x => x !== n.kuzel), ...(k ? [k] : [])];
    n.kuzel = k;
  }
}
/** Hra na chvíli ustoupí a kamera se dívá na autobus. Klepnutím nebo klávesou se to přeskočí. */
function divej(G: Game, ms: number, pryc: () => void): () => void {
  const el = document.createElement('div'),
    E = G.city,
    dal = G.zadrz();
  let t = 0,
    hotovo = false;
  const hlida = setInterval(() => (G.rd || G.mode !== 'volno') && konec(), 250),
    kl = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      konec();
    },
    konec = () => {
      if (hotovo) return;
      hotovo = true;
      clearInterval(hlida);
      clearTimeout(t);
      removeEventListener('keydown', kl, true);
      el.remove();
      document.body.classList.remove('scena');
      G.lock = false;
      if (G.city === E) G.scena = null;
      dal();
      pryc();
    };
  el.style.cssText = 'position:fixed;inset:0;z-index:61;cursor:pointer';
  el.onpointerdown = kl;
  document.body.append(el);
  addEventListener('keydown', kl, true);
  document.body.classList.add('scena');
  G.lock = true;
  if (ms) t = window.setTimeout(konec, ms / SPD.k);
  return konec;
}
/** Poprvé po letech přijíždí: kamera na to počká. */
function prvniJizda(G: Game, n: Linka) {
  if (G.floor || G.mode !== 'volno' || G.scena || G.lock || G.ui.cur || G.rd || jeNapeti()) return;
  const [x, z] = n.T!.b[n.T!.stoj];
  divej(G, 15000, () => {});
  // kdo stál v silnici, ten ustoupí na chodník dřív, než přijede
  for (const u of [G.me, ...G.druzi]) {
    const v = vedle(n, u);
    if (v && (v[0] !== u.x || v[1] !== u.z)) ((u.path = []), u.at(v[0], v[1]));
  }
  G.scena = { x, z, ppm: G.basePpm() * 0.8 };
  G.view.reveal(x, z, 24);
  G.ui.banner('Linka 13', 'Řídí ' + G.c.linka!.jm);
}
/** Co dá půlhodina u okna. Na lístku stojí „aspoň 70“ tepla, a to platí i v mrazu. */
export function kolecko(G: { pass(min: number, o: never): void }) {
  G.pass(30, { rest: true } as never);
  S.nrg = clamp(S.nrg + 6, 0, 100);
  S.warm = Math.max(70, S.warm);
}
/** Hráč nastoupí a veze se kolem města. Cestou si odpočine, ohřeje se a něco zaslechne. */
export function projedSe(G: Game) {
  const n = N;
  if (!n?.s || n.st !== 'stoji' || G.lock || G.mode !== 'volno') return;
  const E = G.city,
    m = G.me;
  let konec = () => {};
  // hráč i parťáci sedí uvnitř
  const jedou = [m, ...G.druzi];
  for (const u of jedou) u.skryt = true;
  n.jizda = { konec: () => konec() };
  G.scena = { x: n.s.x, z: n.s.z, ppm: G.basePpm() * 0.82, y: 1.2 };
  konec = divej(G, 0, () => {
    n.jizda = null;
    void G.fade(() => {
      for (const u of jedou) u.skryt = false;
      if (G.city !== E || G.floor) return;
      // bez nájezdu se jelo celé kolo, s ním se vystoupilo hned na první zastávce
      if (!G.rd) {
        kolecko(G);
        G.ui.toast((G as unknown as Hra).drb(false), 'bus', 1);
      }
      const q = vedle(n, { px: 0, pz: 0, x: Math.floor(n.T!.z[0]), z: Math.floor(n.T!.z[1]) });
      if (q) m.at(...q);
      // vrátil se s ním zase na zastávku; za chvilku odjede
      if (N === n) {
        if (!n.s) {
          n.s = new Autobus(n.T!, G.city.biome.snow);
          n.s.do(G.view.root);
        }
        n.s.s = n.T!.stoj;
        n.s.v = 0;
        n.s.tik(0, noc(G));
        n.st = 'stoji';
        n.stal = STOJI - 7;
        zaber(n);
        G.outLamps();
      }
      G.ui.hud();
      G.save();
    });
  });
}
/** Kam se dá autobusem dojet: domů, na nádraží a k domům, kam lidé chodí. */
export function kamBusem(G: Game): { cs: string; ic: string; p: P2 }[] {
  const E = G.city,
    o: { cs: string; ic: string; p: P2 }[] = [],
    daleko = (p: P2) => Math.hypot(p[0] - G.me.px, p[1] - G.me.pz) > 42,
    d = dvereU(G.c, E),
    k = uCekarny(E);
  if (d && daleko([d[0], d[1]])) o.push({ cs: 'Domů', ic: 'home', p: [d[0], d[1]] });
  if (k && daleko(k)) o.push({ cs: 'Na nádraží', ic: 'train', p: k });
  return o;
}
export function vystupU(G: Game, p: P2) {
  const n = N;
  if (!n?.s || n.st !== 'stoji' || G.lock || G.mode !== 'volno') return;
  const L = G.city.lvl,
    [x0, z0] = p.map(Math.floor);
  void G.fade(() => {
    G.pass(6);
    let kam: P2 | null = null;
    for (let r = 0; r < 6 && !kam; r++)
      for (let a = -r; a <= r && !kam; a++)
        for (let b = -r; b <= r && !kam; b++)
          if (L.in(x0 + a, z0 + b) && L.free(x0 + a, z0 + b) && !obsazeno(G, x0 + a, z0 + b)) kam = [x0 + a, z0 + b];
    if (kam) G.me.at(...kam);
    n.stal = STOJI;
    G.ui.hud();
  });
}
/** Volá se každý snímek. */
export function tikLinka(G: Game, dt: number) {
  if (SPD.sim) return;
  const E = G.city,
    c = G.c;
  if (N && (N.E !== E || !c.linka)) uklidL(G);
  if (!c.linka) return;
  if (!N) {
    N = nova(E, trasaL(c, E));
    zapisStav(G as unknown as Hra, N.T);
    // kdo přišel až po šesté, tomu už ujel
    if (odSeste() > 4) N.jelo = N.prisli = sesta();
    if (N.T) G.solids();
  }
  const n = N;
  if (n.st !== 'nic') {
    // v boji se čeká: vůz stojí, kde je
    if (G.mode !== 'boj') jed(G, n, dt);
    if (N) odesli(G, n);
    return;
  }
  if ((tT -= dt) > 0) return;
  tT = 0.6;
  odesli(G, n);
  // co se změnilo, dokud byl vůz na cestě nebo bez vědomí linky: zastávka zmizela, nebo do silnice někdo něco postavil
  if (n.dal !== undefined || (!n.hledal && !(stojiZ(n) && volna(n)))) {
    prepocti(G as never, n);
    if (!volna(n)) n.hledal = 1;
  } else if (n.hledal && volna(n)) prepocti(G as never, n);
  // kdo se nedočkal, jde domů
  if (n.jelo === sesta() && odSeste() > PO)
    for (const q of n.lide)
      if (q.bus) {
        const d = E.entries.filter(x => Math.hypot(x.out[0] - q.u.x, x.out[1] - q.u.z) < 90)[0];
        delete q.bus;
        if (d) ((q.cil = d.out), q.u.goto(E.lvl.path([q.u.x, q.u.z], d.out) || []));
      }
  const klid = G.mode !== 'boj' && !G.scena && !G.rd && !jeNapeti() && !G.lock;
  if (!klid) return;
  const s = odSeste();
  if (n.T && s < 0 && n.prisli !== sesta() && !G.floor) {
    chystejBus();
    n.prisli = sesta();
    if (Math.hypot(n.T.z[0] - G.me.px, n.T.z[1] - G.me.pz) > 13) cekajici(G, n);
  }
  if (!n.hned && (n.jelo === sesta() || s < 0 || s > PO)) return;
  n.jelo = sesta();
  if (!volna(n)) {
    n.T = trasaL(c, E);
    if (!n.T || n.T.pr.length) return void (n.hned = false);
  }
  const prvni = n.hned;
  n.hned = false;
  vyjed(G, n);
  if (prvni) prvniJizda(G, n);
}
/** Další autobus přijede hned (pro zkoušky). */
export const hnedBus = () => N && ((N.hned = true), (N.jelo = -1));
export const stavBusu = () => N && { st: N.st, s: N.s?.s, v: N.s?.v, T: N.T, lide: N.lide.length };

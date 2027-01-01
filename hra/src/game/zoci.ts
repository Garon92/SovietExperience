/** Pohled z očí: hráč chodí a rozhlíží se vlastníma očima. Boj, stavění a scény se dívají dál shora a pak se pohled sám vrátí. */
import { clamp, lerp } from '../core/rng';
import { volby } from '../core/volby';
import type { Mood, Oko } from '../render/engine';
import { WU } from '../render/materials';
import type { P2 } from '../world/level';
import { nebe } from '../world/jeviste';
import { naladaVenku } from './nebe';
import type { Game } from './game';

const BILA = WU.uMask.value;
/** Výška očí: vestoje a v podřepu. */
const OCI = 1.64,
  OCI_DREP = 1.02,
  /** jak daleko nahoru a dolů se dá podívat */ SKLON = 1.36,
  /** jak dlouho trvá mrknutí, při kterém se pohled vymění */ MRK = 0.1;
/** Stav pohledu. Kam se hráč dívá, se pamatuje, i když je zrovna vidět shora. */
export const Z = {
  /** právě se dívá z očí */ on: false,
  /** natočení jako u postavy (0 = podél +z) a sklon hlavy */ yaw: 0.8,
  pit: -0.04,
  /** zavřená víčka 0–1 */ vicka: 0,
  /** vteřiny od posledního pohnutí hlavou */ klid: 9,
  /** svislý úhel záběru */ f: 64,
  /** jde se klávesami: hlava se sama neotáčí */ rucne: false
};
const o: Oko = { p: [0, 0, 0], l: [0, 0, 1], f: 64, near: 0.07, far: 620, vlocky: 1.3, box: 40 };
let p: [number, number] = [0, 0],
  q: [number, number] = [0, 0],
  vyska = OCI,
  krok = 0,
  sila = 0,
  lvl: unknown = null,
  /** kam se postava natočila naposledy a kam se za ní otáčí hlava */ tr = 0,
  mir: number | null = null,
  venku: Mood | null = null,
  venkuT = 0,
  /** vteřiny, po které je obraz ještě čerstvě po scéně */ poScene = 0;

/** Smí se teď dívat z očí? Shora patří boj, stavění, zařizování a všechno, co si bere kameru samo. */
export function smiZOci(G: Game): boolean {
  const e = G.e,
    ui = G.ui as unknown as { st?: { on: boolean }; zar?: { on: boolean }; ulc?: { on: boolean } };
  return (
    volby.shora === 2 &&
    (G.mode === 'volno' || (G.mode === 'okno' && Z.on)) &&
    !G.cam &&
    !G.scena &&
    !e.film &&
    !e.reziser &&
    (!e.oko || e.oko === o) &&
    !ui.st?.on &&
    !ui.zar?.on &&
    !ui.ulc?.on
  );
}
/** Hlava se otočí. Kladné dx = doprava, kladné dy = dolů (jak se hýbe myš). */
export function otoc(dx: number, dy: number, k = 0.0023) {
  Z.yaw = uhel(Z.yaw - dx * k);
  Z.pit = clamp(Z.pit - dy * k, -SKLON, SKLON);
  Z.klid = 0;
}
const uhel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** o kolik metrů je hráč stranou přímky, po které chce jít */
let chyba = 0;
const SMERY: P2[] = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1]
];
/** Kam klávesy míří: dopředu je tam, kam se hráč dívá. */
function kamMiri(u: number, r: number): [number, number] {
  const s = Math.sin(Z.yaw),
    c = Math.cos(Z.yaw),
    l = Math.hypot(u, r) || 1;
  return [(u * s - r * c) / l, (u * c + r * s) / l];
}
/**
 * Klávesy na kroky v mřížce. Mřížka umí osm směrů, tak se hlídá, o kolik je hráč stranou, a příští krok ho vrátí:
 * celá cesta pak vede po přímce. Vrací i náhradní směr podél zdi.
 */
export function smerZOci(u: number, r: number): [P2, P2 | null] {
  const [x, z] = kamMiri(u, r),
    // zpátky ani kolmo se kvůli dorovnání nejde
    L = SMERY.map(q => ({ q, cos: (q[0] * x + q[1] * z) / Math.hypot(...q), bok: Math.abs(chyba + q[0] * z - q[1] * x) }))
      .filter(o => o.cos > 0.68)
      .sort((a, b) => a.bok - a.cos * 0.2 - (b.bok - b.cos * 0.2));
  return [L[0].q, L[1]?.q || null];
}
/** Krok se povedl: o kolik je teď hráč stranou. Kdo klouzal podél zdi, ten se už nevrací. */
export function krokZOci([a, b]: P2, u: number, r: number) {
  const [x, z] = kamMiri(u, r);
  chyba = clamp(chyba + a * z - b * x, -0.8, 0.8);
}
/** Hráč přestal jít: příště se začíná od nuly. */
export const stujZOci = () => void (chyba = 0);

/** Vrátí světu, co si pohled z očí půjčil. Volá se sám; ručně jen před fotkou, která má kameru vlastní. */
export function zavriOci(G: Game) {
  if (G.e.oko === o) G.e.oko = null;
  G.e.zOci = false;
  if (!Z.on && WU.uMask.value !== BILA) return;
  Z.on = false;
  if (G.view && WU.uMask.value === BILA) G.view.maska();
  const F = G.floor;
  WU.uRez.value.set(...(!F || F.f < 0 ? ([0, 0, -1, -1] as [number, number, number, number]) : F.pudorys()));
  F?.zOci(false);
  G.view?.vlastniOci(false);
  G.ring.visible = true;
}
function otevri(G: Game) {
  const me = G.me;
  Z.on = true;
  naMisto(G);
  vyska = me.pliz ? OCI_DREP : OCI;
  venkuT = 0;
}
/** Kolik metrů je z místa daným směrem volno, nejvýš devět. */
function volno(G: Game, x: number, z: number, yaw: number): number {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  let d = 0;
  while (d < 9 && G.lvl.volnyPohled(x, z, x + s * (d + 0.5), z + c * (d + 0.5), 0, 0)) d += 0.5;
  return d;
}
/** Kam se podívat po příchodu: dopředu, a kdo by stál nosem ke zdi, ten nejblíž tam, kde je kus místa. */
export function kamKoukat(G: Game, x: number, z: number, tr: number): number {
  if (volno(G, x, z, tr) >= 1.8) return tr;
  let kam = tr,
    nej = -1;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      k = Math.min(volno(G, x, z, a), 6) + Math.cos(a - tr) * 0.9;
    if (k > nej + 0.01) ((nej = k), (kam = a));
  }
  return uhel(kam);
}
/** Oči rovnou u postavy a dopředu, kam je natočená. */
function naMisto(G: Game) {
  const me = G.me;
  tr = me.tr;
  Z.yaw = kamKoukat(G, me.px, me.pz, me.tr);
  Z.pit = -0.04;
  mir = null;
  p = [me.px, me.pz];
  q = [me.px, me.pz];
  lvl = G.lvl;
  stujZOci();
}
/** Jednou za snímek, až když hra srovnala kameru po svém. */
export function tikZOci(G: Game, dt: number) {
  const e = G.e,
    me = G.me,
    cizi = !!e.oko && e.oko !== o,
    chce = smiZOci(G);
  // mrknutí: pohled se vymění, když jsou oči zavřené; ve tmě přechodu se mrkat nemusí
  if (cizi || e.film || e.reziser) {
    Z.vicka = 0;
    poScene = 0.6;
    if (Z.on) zavriOci(G);
    return;
  }
  poScene -= dt;
  if (chce !== Z.on) {
    // po scéně se oči rovnou otevřou, pohled shora se mezi nimi nemihne
    Z.vicka = chce && poScene > 0 ? 1 : Math.min(1, Z.vicka + dt / MRK);
    if (Z.vicka < 1 && e.fade.value < 0.95) return void (Z.on && drz(G, dt));
    if (chce) otevri(G);
    else {
      zavriOci(G);
      // kamera shora začíná rovnou nad hráčem, nepřijíždí odjinud
      e.target.copy(e.goal);
      e.ppm = e.ppmGoal;
    }
  } else if (Z.vicka > 0) Z.vicka = Math.max(0, Z.vicka - dt / (MRK * 2));
  if (!Z.on) return;
  // nové místo: po schodech, do dveří, ze dveří
  if (lvl !== G.lvl || Math.hypot(me.px - q[0], me.pz - q[1]) > 2.5) naMisto(G);
  drz(G, dt);
}
function drz(G: Game, dt: number) {
  const e = G.e,
    me = G.me,
    F = G.floor;
  Z.klid += dt;
  // hlava jde plynule, i když nohy šlapou po mřížce
  const k = 1 - Math.exp(-dt * 15);
  q = [lerp(q[0], me.px, k), lerp(q[1], me.pz, k)];
  p = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  vyska = lerp(vyska, me.pliz ? OCI_DREP : OCI, 1 - Math.exp(-dt * 8));
  const jde = me.path.length > 0;
  sila = lerp(sila, jde ? (me.run ? 1.5 : 1) : 0, 1 - Math.exp(-dt * 7));
  if (jde) krok += dt * (me.run ? 11.5 : 8.2);
  // za kliknutím se jde samo: hlava se točí po cestě a na místě k tomu, kvůli čemu se přišlo. Kdo se sám rozhlíží, tomu se do toho nemluví
  if (me.tr !== tr) {
    tr = me.tr;
    mir = Z.rucne ? null : tr;
  }
  if (Z.klid < 0.35) mir = null;
  if (mir !== null) {
    const d = uhel(mir - Z.yaw),
      t = 1 - Math.exp(-dt * (jde ? 3.4 : 6));
    Z.yaw = uhel(Z.yaw + d * t);
    Z.pit = lerp(Z.pit, -0.07, t * 0.6);
    if (Math.abs(d) < 0.02 && !jde) mir = null;
  }
  // postava se dívá tam, kam hráč: šipka na mapce, hozený kámen i to, kam stojí po návratu kamery
  me.ry = Z.yaw;
  if (!jde && mir === null) me.tr = tr = Z.yaw;
  const cp = Math.cos(Z.pit),
    fx = Math.sin(Z.yaw) * cp,
    fy = Math.sin(Z.pit),
    fz = Math.cos(Z.yaw) * cp,
    y = me.y + vyska + Math.abs(Math.sin(krok)) * 0.028 * sila - 0.014 * sila,
    b = Math.sin(krok) * 0.012 * sila;
  o.p[0] = p[0] - Math.cos(Z.yaw) * b;
  o.p[1] = y;
  o.p[2] = p[1] + Math.sin(Z.yaw) * b;
  o.l[0] = o.p[0] + fx * 5;
  o.l[1] = o.p[1] + fy * 5;
  o.l[2] = o.p[2] + fz * 5;
  // na výšku by z pokoje byl vidět jen proužek
  o.f = e.w < e.h ? 78 : Z.f;
  o.opar = F ? 400 : 30;
  o.dal = F ? 500 : 230;
  Object.assign(o, nebe());
  if ((venkuT -= dt) <= 0 || !venku) {
    venkuT = 0.5;
    venku = F && F.f >= 0 ? naladaVenku() : null;
  }
  o.venku = venku || undefined;
  e.oko = o;
  e.zOci = true;
  // před očima se nic nerozestupuje ani neřeže a tma neprobádaných míst je jen skutečná tma
  WU.uP.value.set(0, -999, 0);
  WU.uCutR.value = WU.uStav.value = 0;
  WU.uRez.value.set(0, 0, -1, -1);
  for (const b of WU.uBoj.value) b.set(0, -999, 0, 0);
  if (WU.uMask.value !== BILA) {
    WU.uMask.value = BILA;
    WU.uMaskInfo.value.set(-1e4, -1e4, 1 / 2e4, 1 / 2e4);
  }
  F?.zOci(true);
  // dokud jsou oči zavřené, staví se víc najednou: po otevření už nic před očima nepřibývá
  G.view?.vlastniOci(true, o.p[0], o.p[2], Z.vicka > 0.95 ? 120 : 3);
  e.offset.set(0, 0);
  e.goal.set(o.p[0] + Math.sin(Z.yaw) * (F ? 2 : 12), me.y + 0.6, o.p[2] + Math.cos(Z.yaw) * (F ? 2 : 12));
  e.target.copy(e.goal);
  e.ppm = e.ppmGoal = e.h / (F ? 26 : 42);
  me.a.root.visible = false;
  G.ring.visible = false;
  baterka(G, fx, fy, fz);
  // světlo, které shora drželo postavu viditelnou, drží z očí viditelné to, co je na dosah
  // a jde zpoza ramene: v očích by zeď na dosah ruky přesvítilo
  G.aura.x = o.p[0] - Math.sin(Z.yaw) * 1.1;
  G.aura.y = y + 0.6;
  G.aura.z = o.p[2] - Math.cos(Z.yaw) * 1.1;
  G.aura.int *= !F ? 0.4 : F.f < 0 ? 1 : 0.6;
  e.srovnejOko();
}
/** Baterka v ruce svítí tam, kam se hráč dívá. */
function baterka(G: Game, fx: number, fy: number, fz: number) {
  const t = G.e.torch,
    F = G.floor,
    L = G.lvl,
    // v pravé ruce kousek pod očima
    x = o.p[0] - Math.cos(Z.yaw) * 0.2,
    z = o.p[2] + Math.sin(Z.yaw) * 0.2,
    y = o.p[1] - 0.26;
  t.position.set(x, y, z);
  t.target.position.set(o.p[0] + fx * 9, o.p[1] + fy * 9, o.p[2] + fz * 9);
  t.distance = 20;
  if (!F || t.intensity < 0.5) return;
  const a: P2 = [G.me.x, G.me.z],
    s = Math.sin(Z.yaw),
    c = Math.cos(Z.yaw);
  let r = 1;
  while (r < 20 && L.los(a, [Math.floor(o.p[0] + s * r), Math.floor(o.p[2] + c * r)], true)) r++;
  // kužel ve vzduchu končí u zdi, na zemi nebo na stropě
  const v = Math.abs(fy) < 0.02 ? 99 : (fy < 0 ? y - G.me.y : 2.62 - (y - G.me.y)) / Math.abs(fy);
  G.e.torchStop = Math.max(0.05, Math.min(r - 0.5, v));
}

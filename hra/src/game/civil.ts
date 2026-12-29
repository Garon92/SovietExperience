// Obyčejní lidé, když jde do tuhého: kdo tě má rád, zůstane a pomůže. Ostatní utečou do nejbližšího vchodu a vylezou, až je klid.
import type { Game } from './game';
import type { Unit } from './units';
import type { P2 } from '../world/level';
import { S, mk, clamp, type Clovek, type Crew } from '../core/state';
import { R, hash } from '../core/rng';
import { maRys } from './lide';

const KRIK = ['Do domu!', 'Utíkejte!', 'Já nic neviděl!', 'Rychle pryč!', 'Schovejte se!'],
  KRIK_F = ['Do domu!', 'Utíkejte!', 'Já nic neviděla!', 'Rychle pryč!', 'Schovejte se!'],
  POMOC = ['Jsem s tebou!', 'Vydrž!', 'Na našeho nesahejte!'],
  ZBRANE = ['pacidlo', 'sekera', 'pistole', 'brokovnice'];
/** Od tohohle vztahu se člověk v okolí přidá na tvou stranu. */ export const POMUZE = 45;
/** Postaví se tenhle člověk v nouzi za hráče? Děti a zbabělí ne, ať ho mají rádi sebevíc. */
export const pomuze = (c: Clovek) => Math.round(c.vz) >= POMUZE && !schovaSe(c);
const schovaSe = (c: Clovek) => c.vek < 16 || maRys(c, 'zbabely');
/** Co o tom hráč může vědět: dokud nezná celou povahu, je to jen odhad. */
export const vNouzi = (c: Clovek): 'ano' | 'asi' | 'ne' | 'od' =>
  c.vek < 16 || (c.zn.includes('zbabely') && maRys(c, 'zbabely'))
    ? 'ne'
    : Math.round(c.vz) < POMUZE
      ? 'od'
      : c.rysy.some(r => !c.zn.includes(r))
        ? 'asi'
        : 'ano';
export interface Schovany {
  u: Unit;
  /** kam se vrátí */ x: number;
  z: number;
  /** za kolik sekund klidu vyleze */ t: number;
}
const venkuNa = (u: Unit) => !!u.npc && u.side === 'npc' && !u.crew && u.st !== 'mrtvy' && !u.kryt && !u.npc.beaten;
/** Rozběhne lidi v okolí do vchodů. Vrátí ty, kdo zůstanou stát při hráči. */
export function rozprchni(G: Game, x: number, z: number, r: number): Unit[] {
  const P: Unit[] = [];
  if (G.floor) return P;
  let n = 0;
  const E = G.city.entries.map(e => e.out);
  for (const u of G.units) {
    const d = Math.hypot(u.x - x, u.z - z);
    if (!venkuNa(u) || d > r) continue;
    const c = u.npc!.c;
    if (c && pomuze(c)) {
      P.push(u);
      continue;
    }
    // vchod blízko, ale ne skrz rvačku
    const V = E.map(e => [e, Math.hypot(e[0] - u.x, e[1] - u.z) + Math.max(0, d + 4 - Math.hypot(e[0] - x, e[1] - z)) * 1.5] as [P2, number])
      .sort((a, b) => a[1] - b[1])
      .slice(0, 4);
    let p: P2[] | null = null;
    for (const [e] of V) if ((p = G.lvl.path([u.x, u.z], e, { near: true, busy: G.occu, max: 5000 }))) break;
    if (!p?.length) continue;
    u.kryt = [u.x, u.z];
    u.run = u.moving = true;
    u.spd = 3.4;
    u.goto(p);
    if (u.vis && n < 3) {
      const k = R.pick(u.npc!.f ? KRIK_F : KRIK);
      setTimeout(() => u.kryt && G.ui.float(u.head, k, '#ffd9a0'), n++ * 420);
    }
  }
  return P.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}
function schovej(G: Game, u: Unit, x: number, z: number, t: number) {
  u.a.root.visible = false;
  G.units = G.units.filter(q => q !== u);
  G.street = G.floor ? G.street.filter(q => q !== u) : G.units;
  G.schovani.push({ u, x, z, t });
}
/** Kdo doběhl, zmizí za dveřmi. Když je klid, zase vyleze a vrátí se, kde byl. */
export function civilTick(G: Game, dt: number) {
  if (!G.floor) for (const u of [...G.units]) if (u.kryt && !u.path.length) schovej(G, u, u.kryt[0], u.kryt[1], R.f(9, 20));
  if (!G.schovani.length || G.mode !== 'volno' || G.floor || G.rd) return;
  for (const o of [...G.schovani]) {
    if ((o.t -= dt) > 0) continue;
    const u = o.u,
      dvoji = G.units.some(q => q.id === u.id);
    if (!dvoji && (G.occu(u.x, u.z) || !G.lvl.free(u.x, u.z))) {
      o.t = 3;
      continue;
    }
    G.schovani = G.schovani.filter(q => q !== o);
    if (dvoji) {
      u.dispose();
      continue;
    }
    u.kryt = undefined;
    u.run = false;
    u.spd = 1.5;
    u.a.root.visible = true;
    G.units.push(u);
    const p = (u.x !== o.x || u.z !== o.z) && G.lvl.path([u.x, u.z], [o.x, o.z], { busy: G.occu, max: 5000 });
    if (p) u.goto(p);
    else u.klidne();
  }
}
/** Ulice se vyměnila: kdo byl schovaný, zůstal doma. */
export function rozpustSchovane(G: Game) {
  for (const o of G.schovani) o.u.dispose();
  G.schovani = [];
}
/** Kamarád se přidá do boje: na chvíli z něj je parťák, po boji stojí zase tam, kde stál. */
export function pridejSe(G: Game, u: Unit): Unit {
  const c = u.npc!.c!,
    q: Crew = {
      id: 'k' + c.id,
      name: c.name,
      f: c.f,
      por: c.por,
      job: 'hlida',
      lvl: clamp(Math.round(((c.lvl || 1) + 1 + S.lvl / 5) / 2), 1, 9),
      mood: 3,
      kraj: c.kraj,
      eq: { zbran: mk(ZBRANE[hash(c.id) % ZBRANE.length]) }
    };
  schovej(G, u, u.x, u.z, 0.5);
  const m = G.druhSem(q, [u.x, u.z]);
  m.docasny = true;
  m.face(G.me.x, G.me.z);
  G.ui.float(m.head, R.pick(POMOC), '#c7e08f', true);
  return m;
}
/** Kamarád při nájezdu: zůstane, kde je, a střílí. */
export function najezdPomoc(G: Game, u: Unit): Unit {
  u.docasny = true;
  u.side = 'druh';
  u.ruka = u.a.look.hand;
  u.a.setLook({ hand: 'brokovnice' });
  u.k = 1 + Math.floor(S.lvl / 6);
  u.t = R();
  G.ui.float(u.head, R.pick(POMOC), '#c7e08f', true);
  return u;
}
export function najezdKonec(u: Unit) {
  u.docasny = false;
  u.side = 'npc';
  u.st = 'klid';
  u.k = 1;
  u.a.setLook({ hand: u.ruka ?? null });
  u.play('idle');
}

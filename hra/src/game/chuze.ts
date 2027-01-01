/** Plynulá chůze klávesami: postava jde, kam hráč drží, a zastaví ji až to, co tam opravdu stojí. Platí stejně v každém pohledu. */
import { E_SHUT, type P2 } from '../world/level';
import { Telesa } from '../world/teleso';
import type { Game } from './game';
import { vHloucku } from './hloucek';
import { kamKlavesami, uprahu, type KamKrok } from './klavesami';
import { vDome } from './provoz';
import { tempo, type Unit } from './units';

/** Jak široký je hráč a jak blízko se dostane k druhému člověku. */
export const TELO = 0.21,
  LIDE = 0.42;
/** Po téhle dráze se počítá krok: čas, síly i hluk. Dřív to byl krok z dlaždice na dlaždici. */
const KROK = 0.95;
let T: Telesa | null = null,
  tF: unknown = null,
  tV = '',
  tT = 0;
/** Překážky místa, kde hráč je. Nábytek se dá přestavět a strom skácet, proto se občas přečtou znovu. */
export function telesa(G: Game, hned = false): Telesa {
  const L = G.lvl,
    F = G.floor,
    v = F ? 'f' + F.puts.length : 'u' + G.city.props.length,
    ted = performance.now();
  if (!T || T.L !== L || tF !== F || tV !== v || (hned && F)) {
    T = new Telesa(L, F ? { floor: F } : { city: G.city }, d => L.edge(d.x, d.z, d.side === 'W' ? -1 : 0, d.side === 'N' ? -1 : 0) === E_SHUT);
    tF = F;
    tV = v;
    tT = ted;
  } else if (hned || ted - tT > 900) {
    T.znovu();
    tT = ted;
  }
  return T;
}
/** Všichni, do koho se dá vrazit: lidé z domu i hlouček na ulici. */
function* lide(G: Game): Generator<Unit> {
  for (const u of G.units) if (u !== G.me && u.st !== 'mrtvy' && !u.skryt) yield u;
  if (G.floor) for (const p of vDome()) p.st === 'tu' && !p.m.sedi && (yield p.u);
  else for (const q of vHloucku()) !q.k.uvnitr && (yield q.u);
}
/** kdo hráči zrovna stojí v cestě, jak dlouho na něj tlačí a kým už se smí protáhnout */
let kdo: Unit | null = null,
  tlaci = 0,
  /** metry od posledního kroku */ usel = 0,
  ceka = false;
const pusti = new WeakMap<Unit, number>();
/** Kolem člověka se jde obloukem. Kdo nemá kam uhnout, kolem toho se hráč nakonec protáhne. */
function kolemLidi(G: Game, x: number, z: number, vx: number, vz: number, dt: number): P2 {
  const me = G.me,
    ted = performance.now();
  for (const u of lide(G)) {
    if (Math.abs(u.px - x) > 1 || Math.abs(u.pz - z) > 1 || Math.abs(u.y - me.y) > 1.2 || (pusti.get(u) || 0) > ted) continue;
    const dx = x - u.px,
      dz = z - u.pz,
      d = Math.hypot(dx, dz),
      // kdo sedí nebo leží, je celý na svém nábytku
      r = u.st === 'sedi' || u.dy > 0.05 ? 0.3 : LIDE;
    // kdo od něj odchází, toho nic nedrží
    if (d >= r || d >= Math.hypot(me.px - u.px, me.pz - u.pz) - 1e-6) continue;
    const k = d > 1e-4 ? r / d : 0;
    x = k ? u.px + dx * k : me.px;
    z = k ? u.pz + dz * k : me.pz;
    if (u.side === 'zly') continue;
    if (kdo !== u) ((kdo = u), (tlaci = 0));
    const bylo = tlaci;
    tlaci += dt;
    if (bylo <= 0.08 && tlaci > 0.08 && !u.path.length) {
      const c: P2[] = [[u.x, u.z]];
      for (let i = 1; i < 4; i++) c.push([Math.floor(me.px + vx * i), Math.floor(me.pz + vz * i)]);
      G.aside(c);
    }
    if (tlaci > 0.55) ((tlaci = 0), pusti.set(u, ted + 1400));
  }
  return [x, z];
}
/** Hráč přešel na jinou dlaždici: hra ví, kde je, a po kusu cesty to počítá jako krok. */
function bunka(G: Game) {
  const me = G.me,
    x = Math.floor(me.px),
    z = Math.floor(me.pz);
  if ((x !== me.x || z !== me.z) && G.lvl.mine(() => G.lvl.free(x, z))) {
    me.x = x;
    me.z = z;
    me.path = [[x, z]];
    ceka = true;
    G.look2();
  }
  if (ceka && usel >= KROK) {
    ceka = false;
    usel = 0;
    G.krokHrace(me);
  }
}
/** Dvě osy, po kterých se dá o něco opřít: [dx, dz, jak moc tam hráč míří, kolik mu zbývá na kraj dlaždice]. */
function strany(G: Game, vx: number, vz: number): [number, number, number, number][] {
  const me = G.me;
  return [
    [Math.sign(vx), 0, Math.abs(vx), vx > 0 ? me.x + 1 - me.px : me.px - me.x],
    [0, Math.sign(vz), Math.abs(vz), vz > 0 ? me.z + 1 - me.pz : me.pz - me.z]
  ];
}
/** Posune hráče o kus cesty a řekne, jakou část z ní opravdu ušel. */
function posun(G: Game, vx: number, vz: number, dt: number): number {
  const me = G.me,
    K = telesa(G),
    d = me.spd * dt * tempo(),
    n = Math.max(1, Math.ceil(d / 0.07)),
    s = d / n,
    [x0, z0] = [me.px, me.pz],
    mode = G.mode,
    L = G.lvl;
  for (let i = 0; i < n; i++) {
    // dveře, do kterých hráč jde a smí, se před ním otevřou
    if (G.floor) for (const [a, b, v, k] of strany(G, vx, vz)) if (v > 0.5 && k < 0.62) G.otevriPred(me.x, me.z, a, b);
    let [x, z] = K.ven(me.px + vx * s, me.pz + vz * s, TELO);
    // podél zdi se klouže stejně rychle, jako se jde
    const l = Math.hypot(x - me.px, z - me.pz);
    if (l > s * 0.25 && l < s * 0.98) [x, z] = K.ven(x + ((x - me.px) / l) * (s - l), z + ((z - me.pz) / l) * (s - l), TELO);
    const [a, b] = kolemLidi(G, x, z, vx, vz, dt / n);
    if (a !== x || b !== z) [x, z] = K.volno(a, b, TELO - 0.01) ? [a, b] : [me.px, me.pz];
    // mezi dvě věci, kam se nevejde, se nenacpe. Kdo už v něčem stojí, ten musí mít jak ven
    if (!K.volno(x, z, TELO - 0.02) && K.volno(me.px, me.pz, TELO - 0.02)) break;
    usel += Math.hypot(x - me.px, z - me.pz);
    me.px = x;
    me.pz = z;
    bunka(G);
    if (G.mode !== mode || G.lvl !== L || G.lock || !me.volne) break;
  }
  return d ? ((me.px - x0) * vx + (me.pz - z0) * vz) / d : 1;
}
/** Vchod, schody, cesta ven a cizí dveře, o které se hráč zrovna opřel. `kus` = jaká část kroku se povedla. */
function opreno(G: Game, vx: number, vz: number, kus: number, mez: number): KamKrok | null {
  if (kus > mez) return null;
  const me = G.me;
  for (const [a, b, v, d] of strany(G, vx, vz).sort((p, q) => q[2] - p[2])) {
    if (v < 0.5 || d > TELO + 0.16) continue;
    const k = uprahu(G, me.x, me.z, a, b);
    // na cizí dveře se neklepe, když kolem nich jen někdo projde podél zdi
    if (k && (k.co !== 'dvere' || (kus < 0.3 && !k.d.open))) return k;
    if (G.floor || G.rd) continue;
    // do vchodu se vejde i kousek vedle jeho prostředku
    const en = G.city.entries.find(
      e => (e.side === 'N' ? b < 0 : a < 0) && Math.hypot(e.out[0] + 0.5 - me.px, e.out[1] + 0.5 - me.pz) < 0.95 && hned(G, e.out)
    );
    if (en) return { co: 'vchod', en };
  }
  return null;
}
/** Stojí hráč hned u toho místa, ne za zdí? */
const hned = (G: Game, [x, z]: P2) =>
  (G.me.x === x && G.me.z === z) || G.lvl.mine(() => G.lvl.step(G.me.x, G.me.z, Math.sign(x - G.me.x), Math.sign(z - G.me.z)));
export interface Povel {
  /** kam se jde, po zemi; délka 1 */ v: [number, number];
  run: boolean;
  /** klávesy jako směr po dlaždicích: z nadhledu se k blízkým dveřím ukročí samo */ mriz?: P2;
  /** stisk je nový: smí se vejít do domu a na schody */ novy: boolean;
}
let beh = false,
  behT = 0,
  /** kam hráč zrovna ukračuje ke dveřím a při kterých klávesách: dokončí to, ať u nich nepřešlapuje */ ukrok: { kam: P2; m: string } | null = null;
/** Ukročí doprostřed dlaždice. false = už tam je, nebo to nejde. */
function dojdi(G: Game, [x, z]: P2, dt: number): boolean {
  const me = G.me,
    dx = x + 0.5 - me.px,
    dz = z + 0.5 - me.pz,
    l = Math.hypot(dx, dz);
  if (l < 0.04) return false;
  me.tr = Math.atan2(dx, dz);
  me.stoji = false;
  // poslední kousek přesně, ať se nepřejde
  return posun(G, dx / l, dz / l, Math.min(dt, l / (me.spd * tempo()))) > 0.06;
}
/** Jeden snímek chůze. Vrátí, do čeho hráč vešel. */
export function jdiVolne(G: Game, p: Povel, dt: number): KamKrok | null {
  const me = G.me;
  if (!me.volne) {
    // klávesy přeberou nohy uprostřed cesty za kliknutím
    me.goto([[me.x, me.z]]);
    me.volne = true;
    usel = 0;
    ceka = false;
    behT = 0;
    ukrok = null;
    telesa(G, true);
  }
  G.goalAct = null;
  me.path = [[me.x, me.z]];
  if (p.run !== beh || (behT -= dt) <= 0) {
    beh = p.run;
    behT = 0.4;
    const bylo = me.run;
    G.rozbehni(p.run);
    if (bylo !== me.run && me.moving) me.play(me.run ? 'run' : 'walk');
  }
  const volno = (x: number, z: number) => !G.occu(x, z);
  if (p.mriz) {
    const [a, b] = p.mriz,
      m = a + ',' + b;
    if (ukrok && ukrok.m !== m) ukrok = null;
    // šikmo podél zdi se do dveří vejde, i když na ně hráč nemíří přesně
    if (!ukrok && a && b) {
      const q = kamKlavesami(G, p.mriz, volno, p.novy);
      if (q?.co === 'krok' && (q.kam[0] === me.x || q.kam[1] === me.z) && G.lvl.doorAt(me.x, me.z, q.kam[0] - me.x, q.kam[1] - me.z))
        ukrok = { kam: q.kam, m };
    }
    if (ukrok && dojdi(G, ukrok.kam, dt)) return null;
    ukrok = null;
  }
  const [vx, vz] = p.v;
  me.tr = Math.atan2(vx, vz);
  const kus = posun(G, vx, vz, dt);
  if (!me.volne) return null;
  // z nadhledu se jde ke zdem vždycky šikmo: do dveří se vejde, až když to dál nejde
  const k = opreno(G, vx, vz, kus, p.mriz ? 0.3 : 0.6);
  if (k) {
    me.stoji = kus < 0.06;
    return p.novy ? k : null;
  }
  if (kus < 0.12 && p.mriz) {
    // rovně je zeď: když jsou dveře kousek stranou, ukročí k nim
    const q = kamKlavesami(G, p.mriz, volno, p.novy);
    if (q?.co === 'krok') {
      ukrok = { kam: q.kam, m: p.mriz.join() };
      me.stoji = false;
      return null;
    } else if (q) return q;
  }
  // kdo jen tlačí do zdi, ten nešlape na místě
  me.stoji = kus < 0.06;
  return null;
}
/** Hráč pustil klávesy nebo mu nohy vzalo něco jiného. */
export function stujVolne(G: Game) {
  const me = G.me;
  if (!me?.volne) return;
  me.volne = me.stoji = false;
  me.path = [];
  // kdo se zastavil za prahem, ten už tam je
  if (ceka && G.mode === 'volno' && !G.lock) ((ceka = false), (usel = 0), G.krokHrace(me));
}
/** Před bojem si hráč stoupne doprostřed své dlaždice, a když na ní někdo je, tak vedle. */
export function naSvuj(G: Game) {
  const me = G.me,
    L = G.lvl,
    obsazeno = (x: number, z: number) => G.units.some(u => u !== me && u.st !== 'mrtvy' && u.x === x && u.z === z);
  me.goto([]);
  if (obsazeno(me.x, me.z)) {
    const Q: P2[] = [[me.x, me.z]],
      bylo = new Set([Q[0].join()]);
    for (let i = 0; i < Q.length && i < 60; i++) {
      const [x, z] = Q[i];
      if (i && !obsazeno(x, z)) {
        me.x = x;
        me.z = z;
        break;
      }
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ])
        if (!bylo.has(x + a + ',' + (z + b)) && L.mine(() => L.step(x, z, a, b))) {
          bylo.add(x + a + ',' + (z + b));
          Q.push([x + a, z + b]);
        }
    }
  }
  me.stred = true;
}
/** Cesta za kliknutím začíná tam, kde hráč opravdu stojí: když by první krok vedl skrz roh, srovná se nejdřív doprostřed. */
export function odMista(G: Game, p: P2[]): P2[] {
  const me = G.me,
    dx = me.x + 0.5 - me.px,
    dz = me.z + 0.5 - me.pz;
  if (!p.length || Math.hypot(dx, dz) < 0.05) return p;
  const K = telesa(G, true),
    X = p[0][0] + 0.5 - me.px,
    Z = p[0][1] + 0.5 - me.pz,
    n = Math.ceil(Math.hypot(X, Z) / 0.12);
  for (let i = 1; i < n; i++) if (!K.volno(me.px + (X * i) / n, me.pz + (Z * i) / n, TELO - 0.06)) return [[me.x, me.z], ...p];
  return p;
}

// Parťáci v terénu: jdou za hráčem přes dveře, schody i do boje. Kdo padne, stůně doma, nebo už nevstane.
import { maRys } from './lide';
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { addStroj } from '../world/stroje';
import type { Game } from './game';
import { Unit } from './units';
import type { P2 } from '../world/level';
import { S, Crew, mod, um, cesta, clamp, cityS, stat, stranka, dar } from '../core/state';
import { ucniV, naladaV } from './vliv';
import { R } from '../core/rng';
import { podobaParty } from './podoba';
import { zapis } from './denik';
import { audio } from '../audio/audio';
/** Kolik lidí jde ven s hráčem. */
export const kolikParty = () => (um('velCeta') ? 5 : um('velDruhy') ? 2 : 1) + (cesta('nacelnik') ? 1 : 0) + (dar('partak') ? 1 : 0);
export const zivoty = (q: Crew) =>
  Math.round((46 + q.lvl * 11 + (q.dov?.tez || 0) * 0.3) * (1 + mod('veleni') / 320) * (maRys(q, 'hrdina') ? 1.25 : 1));
/** Zkušenosti potřebné na další úroveň. */
export const naUroven = (l: number) => 50 + l * l * 35;
const zdravy = (q: Crew) => !(q.zran && q.zran > S.t) && !q.vyp;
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
  G.druzi = G.druzi.filter(x => x !== u);
  G.units = G.units.filter(x => x !== u);
  G.street = G.floor ? G.street.filter(x => x !== u) : G.units;
  u.dispose();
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
        const p = G.lvl.path([x, z], [X, Z], { shut: true, max: 200 });
        if (p && p.length <= r + 2) return [X, Z];
      }
  return null;
};
/** Po příchodu: kdo je zdravý, stojí hned vedle hráče. */
export function druzinaSem(G: Game) {
  for (const q of S.parta) {
    if (!zdravy(q) || G.druzi.some(u => u.crew === q)) continue;
    const p = volno(G, G.me.x, G.me.z);
    if (p) druhSem(G, q, p).ry = G.me.ry;
  }
}
/** Mimo boj jdou za hráčem a drží se kousek od něj. */
export function zaMnou(G: Game, u: Unit) {
  const m = G.me,
    d = u.dist(m);
  if ((u as any).kulomet) return;
  u.run = m.run;
  u.spd = m.run ? 6 : 3.9;
  const cil = m.path.length ? m.path[Math.min(2, m.path.length - 1)] : ([m.x, m.z] as P2);
  if (d > 16 && !u.vis) {
    const p = volno(G, m.x, m.z);
    if (p) u.at(p[0], p[1]);
    return;
  }
  if (d <= 2 + G.druzi.indexOf(u) * 0.6) return;
  const p = G.lvl.path([u.x, u.z], cil, {
    near: true,
    shut: true,
    max: 2600,
    busy: (x, z) => G.units.some(o => o !== u && o.st !== 'mrtvy' && !o.path.length && o.x === x && o.z === z)
  });
  if (!p || p.length < 2) return;
  const e = G.floor && G.lvl.doorAt(u.x, u.z, Math.sign(p[0][0] - u.x), Math.sign(p[0][1] - u.z));
  if (e && !e.open && !e.brick) G.floor!.setDoor(e, true);
  u.goto(p.slice(0, -1).slice(0, 7));
}
/** Vezme někoho ze základny ven, nebo ho pošle domů. */
export function vem(q: Crew): boolean {
  const c = cityS();
  if (S.parta.includes(q)) {
    S.parta = S.parta.filter(x => x !== q);
    if (!c.crew.includes(q)) c.crew.push(q);
    return true;
  }
  if (S.parta.length >= kolikParty() || !zdravy(q)) return false;
  c.crew = c.crew.filter(x => x !== q);
  S.parta.push(q);
  return true;
}
/** Někdo z party už nevstane. */
export function ztrata(G: Game, q: Crew, proc: string) {
  S.parta = S.parta.filter(x => x !== q);
  for (const c of Object.values(S.cities)) c.crew = c.crew.filter(x => x !== q);
  if (S.lide[q.id]) S.lide[q.id].mrtvy = 1;
  for (const x of [...S.parta, ...cityS().crew]) {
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
      G.ui.toast(q.name + (q.f ? ' je lepší: ' : ' je lepší: ') + q.lvl + '. úroveň', 'star', 1);
    }
  }
}
/** Odejde z místa po svých a zmizí. */
export function zmizi(G: Game, u: Unit) {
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

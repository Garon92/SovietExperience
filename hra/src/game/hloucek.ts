// POZOR, PROZRAZUJE: kdo je u hlasu z rádia ještě kromě toho, kdo volal. Děti v lavicích, ten druhý z dvojice, sousedé u ohně.
// Nejsou to postavy ze hry: nebojují, neobchodují a v boji zmizí.
import type { Hra } from './base';
import type { P2 } from '../world/level';
import type { Anim, Look } from '../render/actors';
import { S, type City } from '../core/state';
import { hash, rng } from '../core/rng';
import { propBox } from '../world/props';
import { TRIDA } from '../world/props-dvory';
import { zacni } from './cinnost';
import { soused } from './sousede';
import { hlasMista } from '../data/mista';
import { hlasTady, vel, zleS } from './hlasy';
import { zenaHlasu } from './uhlasu';
import { SPD, Unit } from './units';

/** Věci, které mají vlastní místa k sezení: kde a jak vysoko, v souřadnicích věci. */
const MISTA: Record<string, { L: [number, number][]; ry: number; y: number }> = { trida_plachta: { L: TRIDA, ry: Math.PI, y: 0 } };
export interface Kdo {
  id: string;
  p: P2;
  x: number;
  z: number;
  ry: number;
  a: Anim;
  dy: number;
  look: Look;
  /** sedí uvnitř věci, nikomu nepřekáží */ uvnitr?: boolean;
}
const uid = (id: string) => 'hl:' + id;
/** Hlas, u kterého tu teď někdo je: i ten, kdo už nevolá. Kde to dopadlo špatně, tam není nikdo. */
function kdoTu(): ReturnType<typeof vel> {
  const t = hlasTady();
  if (t) return t.v;
  const v = vel(S.hl?.po?.m === S.city ? S.hl.po.id : hlasMista(S.city) || '');
  return v && !zleS(v.id) ? v : undefined;
}
/** Podoba: stejný člověk pokaždé stejně. `zena` se najde, šaty se jen neobléknou obráceně. */
function podobaU(c: City, id: string, dite: boolean, zena?: boolean): Look {
  let l = soused(c, id, dite);
  for (let i = 0; zena != null && !!l.female !== zena && i < 40; i++) l = soused(c, id + '~' + i, dite);
  return { ...l, nese: undefined, pack: false };
}
/** Svatební: ona v bílém a se závojem, on v nejlepším, co má. */
export const svatebni = (zena: boolean): Partial<Look> =>
  zena
    ? { body: 'chalat', legs: 'boty', head: 'satek', face: 'oblicej', nese: undefined, pack: false, col: { body: '#f0ede4', head: '#f6f4ee' } }
    : { body: 'kabat', legs: 'boty', head: 'nic', nese: undefined, pack: false, col: { body: '#26252b' } };
/** Kdo všechno je u hlasu s tím, kdo volal, a kde. */
export function kolemHlasu(G: Hra): Kdo[] {
  const v = kdoTu(),
    sp = v?.maly?.spolu,
    s = G.city.spots.find(q => (q.t as string) === 'hlas');
  if (!v || !sp?.n || !s) return [];
  const c = G.c,
    E = G.city,
    r = rng(hash(v.id + '/spolu/' + S.seed)),
    o: Kdo[] = [],
    // stejná věc na druhém konci města k hlasu nepatří
    u =
      sp.u &&
      E.props
        .filter(p => p.k === sp.u && !p.off && Math.hypot(p.x - s.x, p.z - s.z) < (MISTA[p.k] ? 9 : 6))
        .sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0],
    volal = G.street.find(q => q.id === uid(v.id)),
    obs = (x: number, z: number) =>
      !E.lvl.free(x, z) ||
      (x === s.x && z === s.z) ||
      o.some(q => q.p[0] === x && q.p[1] === z) ||
      G.street.some(q => q.st !== 'mrtvy' && q.x === x && q.z === z) ||
      (!!G.me && G.me.x === x && G.me.z === z),
    /** nejbližší volné místo, odkud se dá dojít k hlasu */ u1 = (x: number, z: number, od: number, po: number): P2 | null => {
      const M: P2[] = [],
        o1 = Math.ceil(po);
      for (let a = -o1; a <= o1; a++)
        for (let b = -o1; b <= o1; b++) {
          const d = Math.hypot(a, b);
          if (d >= od && d <= po && !obs(x + a, z + b)) M.push([x + a, z + b]);
        }
      return r.shuf(M).find(p => E.lvl.path(p, [s.x, s.z], { near: true, shut: true, max: 4000 })) || null;
    },
    look = (i: number) => {
      const zena = sp.par ? !zenaHlasu(v) : undefined,
        l = podobaU(c, `${v.id}/${i}/${c.seed}`, !!sp.dite, zena);
      if (!sp.par) return l;
      const q = svatebni(!!zena);
      return { ...l, ...q, col: { ...l.col, ...q.col } } as Look;
    };
  const M = sp.u && MISTA[sp.u];
  if (u && M) {
    const co = Math.cos(u.ry),
      si = Math.sin(u.ry);
    M.L.slice(0, sp.n).forEach(([a, b], i) => {
      // sedí každý trochu jinak, ať to není šik
      const da = a + r.f(-0.1, 0.1),
        x = u.x + da * co + b * si,
        z = u.z - da * si + b * co;
      o.push({
        id: `${v.id}:s${i}`,
        p: [Math.floor(x), Math.floor(z)],
        x,
        z,
        ry: u.ry + M.ry + r.f(-0.3, 0.3),
        a: 'sit',
        dy: M.y,
        look: look(i),
        uvnitr: true
      });
    });
    return o;
  }
  for (let i = 0; i < sp.n; i++) {
    const B = u && propBox(u),
      kx = B ? B.x + Math.floor(B.w / 2) : sp.par && volal ? volal.x : s.x,
      kz = B ? B.z + Math.floor(B.h / 2) : sp.par && volal ? volal.z : s.z,
      p = (sp.par && u1(kx, kz, 1, 1.5)) || u1(kx, kz, 1, 2.3) || u1(kx, kz, 1, 5);
    if (!p) continue;
    o.push({
      id: `${v.id}:s${i}`,
      p,
      x: p[0] + 0.5,
      z: p[1] + 0.5,
      // dvojice se dívá na toho, kdo přichází, ostatní na toho, kdo volal
      ry: sp.par && volal ? volal.ry + r.f(-0.25, 0.25) : Math.atan2(kx - p[0], kz - p[1]) + r.f(-0.5, 0.5),
      a: sp.a || 'idle',
      dy: 0,
      look: look(i)
    });
  }
  return o;
}
let L: { k: Kdo; u: Unit }[] = [],
  klic = '',
  mesto: unknown = null,
  kontrola = 0;
export function rozpustHloucek() {
  for (const q of L) {
    q.u.a.root.removeFromParent();
    q.u.dispose();
  }
  L = [];
  klic = '';
}
/** Stojí tu někdo z nich? */
export const hloucekStoji = (x: number, z: number) => L.some(q => !q.k.uvnitr && q.k.p[0] === x && q.k.p[1] === z);
/** Kolik jich je na scéně: pro zkoušku. */
export const vHloucku = () => L;
/** Každý snímek venku. Uvnitř, na cestě a při střelbě tu nikdo není. */
export function hloucekTick(G: Hra, dt: number) {
  if (G.floor || (G as any).rd || G.mode === 'boj' || !G.me || SPD.sim) {
    if (L.length) rozpustHloucek();
    return;
  }
  if ((kontrola -= dt) < 0 || mesto !== G.city) {
    kontrola = 1.5;
    const v = kdoTu(),
      k = v?.maly?.spolu?.n && G.city.spots.some(q => (q.t as string) === 'hlas') ? S.city + '/' + v.id : '';
    if (k !== klic || mesto !== G.city) {
      rozpustHloucek();
      klic = k;
      mesto = G.city;
      if (k)
        for (const q of kolemHlasu(G)) {
          const u = new Unit('hk' + q.id, q.look, q.p[0], q.p[1], 0, 'npc');
          G.e.scene.add(u.a.root);
          zacni(u, q.a, q.ry, q.x, q.z, q.dy);
          L.push({ k: q, u });
        }
    }
  }
  for (const { u } of L) {
    u.vis = Math.hypot(u.px - G.me.px, u.pz - G.me.pz) < 46;
    u.tick(dt);
  }
}
